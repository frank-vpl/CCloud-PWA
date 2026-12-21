"use client";

import { useEffect, useRef, useState } from "react";
import { key, unique, type Film, type Page } from "./model";
import { retryDelays, type Query } from "./request";
export type State =
  "loading" | "retrying" | "ready" | "error" | "empty" | "invalid";
export type Result = { data?: Page; state: State; retry: () => void };
const cache = new Map<string, { time: number; page: Page }>();
const inflight = new Map<string, Promise<Page>>();
function request(k: string, refresh: boolean) {
  const cached = cache.get(k);
  if (!refresh && cached && Date.now() - cached.time < 120000)
    return Promise.resolve(cached.page);
  const pending = inflight.get(k);
  if (pending) return pending;
  const p = (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 36000);
    try {
      const response = await fetch(
        "/api/catalog?" + k + (refresh ? "&refresh=1" : ""),
        {
          signal: controller.signal,
          cache: "no-store",
        },
      );
      if (!response.ok)
        throw Error(response.status === 400 ? "invalid" : "network");
      const data: Page = await response.json();
      if (!Array.isArray(data.films)) throw Error("response");
      if (data.films.length || data.seasons.length || data.tags.length) {
        cache.delete(k);
        cache.set(k, { time: Date.now(), page: data });
        if (cache.size > 24) cache.delete(cache.keys().next().value!);
      }
      return data;
    } finally {
      clearTimeout(timer);
      inflight.delete(k);
    }
  })();
  inflight.set(k, p);
  return p;
}
export function useCatalog(query: Query | null, revision = 0): Result {
  const path = query
    ? new URLSearchParams(
        Object.entries(query).map(([k, v]) => [k, String(v)]),
      ).toString()
    : "";
  const [stamp, setStamp] = useState(0);
  const [result, set] = useState<{ path: string; data?: Page; state: State }>({
    path: "",
    state: "empty",
  });
  const prev = useRef({ revision, stamp });
  useEffect(() => {
    if (!path) return;
    let done = false,
      timer: ReturnType<typeof setTimeout>;
    const force =
      prev.current.revision !== revision || prev.current.stamp !== stamp;
    prev.current = { revision, stamp };
    const attempt = async (n: number) => {
      set((s) => ({
        path,
        state: n ? "retrying" : "loading",
        data: path === s.path ? s.data : undefined,
      }));
      try {
        const data = await request(path, force);
        if (!done) set({ path, state: "ready", data });
      } catch (e) {
        if (done) return;
        if (e instanceof Error && e.message === "invalid")
          return set({ path, state: "invalid" });
        if (n === retryDelays.length || !navigator.onLine)
          return set((s) => ({ ...s, state: "error" }));
        set((s) => ({ ...s, state: "retrying" }));
        timer = setTimeout(() => attempt(n + 1), retryDelays[n]);
      }
    };
    attempt(0);
    return () => {
      done = true;
      clearTimeout(timer);
    };
  }, [path, revision, stamp]);
  if (!path) return { state: "empty", retry: () => {} };
  return {
    ...(result.path === path ? result : { state: "loading" as const }),
    retry: () => setStamp((x) => x + 1),
  };
}
// The parent keys this hook by filter. A page is appended once and never replaces earlier rows.
export function usePages(query: Query, revision: number) {
  const [cursor, setCursor] = useState(0);
  const [items, setItems] = useState<Film[]>([]);
  const [more, setMore] = useState(false);
  const tail = useRef<HTMLDivElement>(null);
  const result = useCatalog({ ...query, page: cursor }, revision);
  const last = useRef(-1);
  const repeats = useRef(0);
  const seen = useRef(new Set<string>());
  useEffect(() => {
    if (!result.data || result.state !== "ready" || last.current === cursor)
      return;
    last.current = cursor;
    const fresh = result.data.films.filter((f) => !seen.current.has(key(f)));
    fresh.forEach((f) => seen.current.add(key(f)));
    repeats.current = fresh.length ? 0 : repeats.current + 1;
    setItems((old) => unique([...old, ...fresh], key));
    setMore(result.data.more && repeats.current < 3 && cursor < 99999);
  }, [cursor, result.data, result.state]);
  useEffect(() => {
    const target = tail.current;
    if (!more || !target || result.state !== "ready") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setMore(false);
          setCursor(cursor + 1);
        }
      },
      { rootMargin: "540px" },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [more, cursor, result.state]);
  return { result, items, tail };
}

export type Visit = {
  id: string;
  film: Film;
  label: string;
  at: number;
  season: number;
  episode: number;
};
export type Library = { saved: Film[]; recent: Visit[]; downloads: Visit[] };
export type Prefs = {
  theme: "dark" | "light" | "system";
  quality: string;
  history: boolean;
};
export const initialPrefs: Prefs = {
  theme: "dark",
  quality: "",
  history: true,
};
const empty: Library = { saved: [], recent: [], downloads: [] };
function openStore() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("ccloud-ios", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("lists");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
}
export function useLibrary() {
  const [data, set] = useState(empty);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const storage = useRef<IDBDatabase | null>(null);
  useEffect(() => {
    let stopped = false;
    const fail = () => {
      if (!stopped) {
        setError(true);
        setReady(true);
      }
    };
    openStore()
      .then((db) => {
        if (stopped) {
          db.close();
          return;
        }
        storage.current = db;
        const req = db.transaction("lists").objectStore("lists").get("library");
        req.onsuccess = () => {
          if (!stopped) {
            set(req.result || empty);
            setReady(true);
          }
        };
        req.onerror = fail;
      })
      .catch(fail);
    return () => {
      stopped = true;
      storage.current?.close();
      storage.current = null;
    };
  }, []);
  useEffect(() => {
    if (!ready || !storage.current || error) return;
    try {
      const tx = storage.current.transaction("lists", "readwrite");
      tx.onabort = () => setError(true);
      tx.objectStore("lists").put(data, "library");
    } catch {
      setError(true);
    }
  }, [data, ready, error]);
  return { data, set, ready, error };
}
