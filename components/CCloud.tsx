"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  Clapperboard,
  Globe2,
  MonitorPlay,
  Download,
  Heart,
  History,
  Home as House,
  Link2,
  RotateCw,
  Search,
  Settings as Cog,
} from "lucide-react";
import {
  describe,
  isMovie,
  key,
  nameOf,
  platformOf,
  playerInstalls,
  downloadManagerInstalls,
  sourceName,
  trailer,
  unique,
  type Film,
} from "../lib/model";
import {
  initialPrefs,
  useLibrary,
  useCatalog,
  type Prefs,
} from "../lib/client";
import {
  Store,
  Bolt,
  Copy,
  titles,
  type Selection,
  type Shell,
  type Tab,
  type Layer,
  useShell,
  ConfirmDialog,
  PlayerInstallList,
} from "./shared";
import Home from "./Home";
import { Detail, Overlay } from "./Media";
import { Browse, SearchView } from "./Browse";
import { Favorites, Records, Settings } from "./Library";

type Screen = { tab: Tab; detail?: Selection; layer?: Layer };
const root: Screen = { tab: "home" };
const bottom = [
  ["home", House],
  ["search", Search],
  ["favorites", Heart],
  ["downloads", Download],
  ["settings", Cog],
] as const;
const top: Tab[] = ["home", "movies", "series", "countries", "favorites"];
const feeds: Tab[] = ["home", "movies", "series", "countries", "search"];
function Bar({ film }: { film?: Film }) {
  const { tab, go, back, reload, open } = useShell();
  const home = !film && tab === "home";
  const tools = [
    ["search", Search, "جست‌وجو", () => go("search")],
    ["history", History, "تاریخچه", () => go("history")],
    ["refresh", RotateCw, "بازخوانی", reload],
    ["link", Link2, "پخش لینک مستقیم", () => open({ type: "direct" })],
    ["downloads", Download, "دانلودها", () => go("downloads")],
    ["settings", Cog, "تنظیمات", () => go("settings")],
  ] as const;
  const [spinning, spin] = useState(false);
  return (
    <header
      className={"bar" + (home ? " onHome" : "") + (film ? " onDetail" : "")}
    >
      <button
        className="brand"
        aria-label="سی‌کلاد، خانه"
        onClick={() => go("home")}
        dir="ltr"
      >
        <Bolt />
        CCloud
      </button>
      <nav className="topNav" aria-label="منوی اصلی">
        {top.map((t) => (
          <button
            key={t}
            aria-current={tab === t && !film ? "page" : undefined}
            onClick={() => go(t)}
          >
            {titles[t]}
          </button>
        ))}
      </nav>
      {!home && (
        <div className="smallTitle">
          <button className="iconbutton" aria-label="بازگشت" onClick={back}>
            <ArrowRight />
          </button>
          <b dir="auto">{film ? nameOf(film) : titles[tab]}</b>
        </div>
      )}
      <div className="barTools">
        {film && (
          <Copy
            text={describe(film)}
            label="کپی مشخصات"
            toast={
              "متن " + (film.type === "movie" ? "فیلم" : "سریال") + " کپی شد"
            }
          />
        )}
        {tools.map(([id, Icon, label, click]) => {
          if (
            (id === "refresh" && !feeds.includes(tab)) ||
            (film && id === "refresh")
          )
            return null;
          return (
            <button
              key={id}
              className={"iconbutton tool-" + id}
              aria-label={label}
              title={label}
              aria-current={!film && id === tab ? "page" : undefined}
              onClick={() => {
                if (id === "refresh") {
                  spin(true);
                  setTimeout(() => spin(false), 800);
                }
                click();
              }}
            >
              <Icon className={id === "refresh" && spinning ? "spin" : ""} />
            </button>
          );
        })}
      </div>
    </header>
  );
}
const side = [
  ["home", House],
  ["movies", Clapperboard],
  ["series", MonitorPlay],
  ["countries", Globe2],
  ["search", Search],
  ["favorites", Heart],
  ["history", History],
  ["downloads", Download],
  ["settings", Cog],
] as const;
function SideNav() {
  const { tab, go } = useShell();
  return (
    <aside className="sideNav" aria-label="منوی اصلی">
      <button
        className="sideBrand"
        aria-label="سی‌کلاد، خانه"
        onClick={() => go("home")}
        dir="ltr"
      >
        <Bolt />
        CCloud
      </button>
      <nav>
        {side.map(([t, Icon]) => (
          <button
            key={t}
            aria-current={tab === t ? "page" : undefined}
            className={tab === t ? "active" : ""}
            onClick={() => go(t)}
          >
            <Icon size={21} />
            {titles[t]}
          </button>
        ))}
      </nav>
    </aside>
  );
}
function Bottom() {
  const { tab, go } = useShell();
  return (
    <nav className="bottomNav" aria-label="منوی اصلی گوشی">
      {bottom.map(([t, Icon]) => (
        <button
          key={t}
          aria-current={tab === t ? "page" : undefined}
          onClick={() => go(t)}
        >
          <Icon />
          {titles[t]}
        </button>
      ))}
    </nav>
  );
}
function Body({ tab }: { tab: Tab }) {
  if (tab === "home") return <Home />;
  return (
    <main className="innerPage">
      <h1 className="pageTitle">{titles[tab]}</h1>
      {tab === "movies" || tab === "series" || tab === "countries" ? (
        <Browse view={tab} />
      ) : tab === "search" ? (
        <SearchView />
      ) : tab === "favorites" ? (
        <Favorites />
      ) : tab === "settings" ? (
        <Settings />
      ) : (
        <Records downloads={tab === "downloads"} />
      )}
    </main>
  );
}
function Login({ done }: { done: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      if (!response.ok) throw Error("invalid");
      done();
    } catch {
      setError("کد ورود اشتباه است یا مهلتش تمام شده. از ربات کد جدید بگیر.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="loginPage">
      <div className="loginBackdrop" aria-hidden="true">
        {[2696, 2709, 14853, 23981, 25961].map((id) => (
          <img key={id} src={"/images/" + id + "-wide.webp"} alt="" />
        ))}
      </div>
      <section className="loginCard">
        <div className="loginBrand" dir="ltr">
          <Bolt />
          <span>CCloud</span>
        </div>
        <h1>ورود به سی‌کلاد</h1>
        <p className="loginText">
          فیلم و سریال با زیرنویس فارسی، همه‌جا همراهت.
          <br />
          در ربات تلگرام «کد ورود» را بزن و کد را اینجا وارد کن؛ ورودت ۳۰ روز
          روی همین دستگاه می‌ماند.
        </p>
        <a
          className="loginBot"
          href="https://t.me/CCloudTV_bot?start=shop_code"
          target="_blank"
          rel="noreferrer"
        >
          باز کردن ربات تلگرام و دریافت کد
        </a>
        <div className="loginDivider">
          <span>کد را گرفتی؟</span>
        </div>
        <form onSubmit={submit}>
          <input
            id="login-code"
            className="loginField"
            dir="ltr"
            autoComplete="one-time-code"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="none"
            placeholder="••••••••••••••••••••"
            aria-label="کد ورود ربات"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          {error && (
            <p role="alert" className="loginError">
              {error}
            </p>
          )}
          <button
            className="loginSubmit"
            type="submit"
            disabled={busy || code.trim().length < 20}
          >
            {busy ? "در حال بررسی…" : "ورود و شروع تماشا"}
          </button>
        </form>
        <p className="loginHint">کد یک‌بارمصرف است و ۱۰ دقیقه اعتبار دارد.</p>
      </section>
    </main>
  );
}
export default function CCloud() {
  const [page, show] = useState<Screen>(root);
  const { tab, detail, layer } = page;
  const [revision, setRevision] = useState(0);
  const { data, set: setData, error, ready } = useLibrary();
  const [pendingSave, resolveSave] = useState<Film | null>(null);
  const resolved = useCatalog(
    pendingSave
      ? {
          view: "search",
          q: pendingSave.title.split("(")[0].trim().slice(0, 140),
        }
      : null,
  );
  useEffect(() => {
    if (!pendingSave || !resolved.data || resolved.state !== "ready") return;
    const complete = resolved.data.films.find(
      (f) => key(f) === key(pendingSave),
    );
    if (complete?.sources.length)
      setData((old) => ({
        ...old,
        saved: old.saved.map((f) =>
          key(f) === key(complete) ? { ...f, sources: complete.sources } : f,
        ),
      }));
    resolveSave(null);
  }, [pendingSave, resolved.data, resolved.state, setData]);
  const [auth, setAuth] = useState<"checking" | "in" | "out">("checking");
  useEffect(() => {
    fetch("/api/auth", { cache: "no-store" })
      .then((r) => setAuth(r.ok ? "in" : "out"))
      .catch(() => setAuth("out"));
  }, []);

  const favPending = useRef(0);
  useEffect(() => {
    if (auth !== "in" || !ready) return;
    // The bot API is the single source of truth: favorites and history on the
    // site are replaced by the bot's lists, so deletions made in the bot (or
    // on another device) disappear here too, and nothing local-only lingers.
    let alive = true;
    const sync = async () => {
      try {
        const [history, favorites] = await Promise.all([
          fetch("/api/history", { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null,
          ),
          fetch("/api/favorites", { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null,
          ),
        ]);
        if (!alive || (!history && !favorites)) return;
        setData((old) => {
          let recent = old.recent;
          if (history?.films) {
            const local = new Map(old.recent.map((v) => [key(v.film), v]));
            recent = history.films
              .map((b: { at: number; film: Film }) => {
                const mine = local.get(key(b.film));
                return mine && mine.at >= b.at
                  ? mine
                  : {
                      id: "bot:" + key(b.film),
                      film: b.film,
                      label: "از ربات تلگرام",
                      at: b.at,
                      season: -1,
                      episode: -1,
                    };
              })
              .sort((a: { at: number }, b: { at: number }) => b.at - a.at)
              .slice(0, 80);
          }
          const saved =
            favorites?.films && Date.now() - favPending.current > 4000
              ? favorites.films
              : old.saved;
          return { ...old, recent, saved };
        });
      } catch {
        /* offline: keep the local copy until the next sync */
      }
    };
    sync();
    const timer = setInterval(sync, 60000);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", sync);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", sync);
    };
  }, [auth, ready, setData]);
  const [prefs, setPrefs] = useState<Prefs>(initialPrefs);
  const [mounted, setMounted] = useState(false);
  const [toast, setToast] = useState("");
  const [need, setNeed] = useState("");
  useEffect(() => {
    const n = new URLSearchParams(location.search).get("need");
    if (n) setNeed(n);
  }, []);
  const [copyFail, setCopyFail] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const say = useCallback((text: string) => {
    setToast(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 2200);
  }, []);
  const stack = useRef<
    { page: Screen; scroll: number; focused?: HTMLElement }[]
  >([{ page: root, scroll: 0 }]);
  const at = useRef(0);
  const push = (p: Screen) => {
    const i = at.current;
    const focused = document.activeElement;
    stack.current[i] = {
      page,
      scroll: window.scrollY,
      focused: focused instanceof HTMLElement ? focused : undefined,
    };
    stack.current.splice(i + 1, Infinity, {
      page: p,
      scroll: p.layer ? window.scrollY : 0,
    });
    history.pushState({ ...history.state, ccloud: ++at.current }, "");
    show(p);
    if (!p.layer) window.scrollTo(0, 0);
  };
  const go = (dest: Tab) => {
    if (!detail && !layer && tab === dest) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    push({ tab: dest });
  };
  const back = () => {
    if (at.current) history.back();
    else if (tab !== "home") go("home");
  };
  const select = (sel: Selection) => push({ tab, detail: sel });
  const open = (item: Layer) => push({ ...page, layer: item });
  useEffect(() => {
    setMounted(true);
    try {
      const p = JSON.parse(localStorage.getItem("ccloud.prefs") || "null");
      if (p && ["light", "dark", "system"].includes(p.theme))
        setPrefs({ ...initialPrefs, ...p });
    } catch {}
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch(() => {});
    const old = history.scrollRestoration;
    history.scrollRestoration = "manual";
    history.replaceState({ ...history.state, ccloud: 0 }, "");
    window.scrollTo(0, 0);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      document.querySelectorAll(".rail").forEach((el) => {
        el.scrollLeft = 0;
      });
    });
    const pop = (e: PopStateEvent) => {
      const n = e.state?.ccloud ?? 0;
      const item = stack.current[n];
      if (!item) return;
      stack.current[at.current].scroll = window.scrollY;
      at.current = n;
      show(item.page);
      requestAnimationFrame(() => {
        window.scrollTo(0, item.scroll);
        if (!item.page.layer) item.focused?.focus({ preventScroll: true });
      });
    };
    const scroll = () =>
      document.documentElement.classList.toggle(
        "scrolled",
        window.scrollY > 24,
      );
    window.addEventListener("popstate", pop);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("scroll", scroll);
      history.scrollRestoration = old;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("ccloud.prefs", JSON.stringify(prefs));
    } catch {}
    const scheme = matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      document.documentElement.dataset.theme =
        prefs.theme === "system"
          ? scheme.matches
            ? "light"
            : "dark"
          : prefs.theme;
    };
    apply();
    scheme.addEventListener("change", apply);
    return () => scheme.removeEventListener("change", apply);
  }, [prefs, mounted]);
  useEffect(() => {
    function pressed(e: KeyboardEvent) {
      if (
        layer ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key === "Escape") back();
      if (e.key === "/") {
        e.preventDefault();
        go("search");
      }
    }
    window.addEventListener("keydown", pressed);
    return () => window.removeEventListener("keydown", pressed);
  });
  const liked = (film: Film) => data.saved.some((s) => key(s) === key(film));
  function toggle(film: Film) {
    if (!ready) {
      say("در حال خواندن فهرست…");
      return;
    }
    const remove = liked(film);
    favPending.current = Date.now();
    if (!remove && isMovie(film) && !film.sources.length) resolveSave(film);
    setData((old) => ({
      ...old,
      saved: remove
        ? old.saved.filter((f) => key(f) !== key(film))
        : [film, ...old.saved],
    }));
    fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        film: film.botKey || (film.type === "movie" ? "m" : "s") + film.id,
        add: !remove,
        title: film.title,
      }),
    })
      .then((r) => r.json())
      .then(async (d) => {
        if (d?.full) {
          setData((old) => ({
            ...old,
            saved: old.saved.filter((f) => key(f) !== key(film)),
          }));
          say("ظرفیت علاقه‌مندی‌های ربات پر است؛ در ربات ظرفیت را افزایش بده.");
          favPending.current = 0;
          return;
        }
        // Confirm against the bot right away so the favorites page and the
        // bot always show the same list.
        const fresh = await fetch("/api/favorites", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null);
        if (fresh?.films) setData((old) => ({ ...old, saved: fresh.films }));
        favPending.current = 0;
      })
      .catch(() => {
        favPending.current = 0;
      });
    say(remove ? "از فهرست من حذف شد" : "به فهرست من اضافه شد");
  }
  async function copy(value: string) {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(value);
      else {
        const el = document.createElement("textarea");
        el.value = value;
        el.dir = "auto";
        (document.querySelector("dialog[open]") || document.body).appendChild(
          el,
        );
        el.select();
        const ok = document.execCommand("copy");
        el.remove();
        if (!ok) throw Error("clipboard");
      }
      say("کپی شد");
    } catch {
      setCopyFail(value);
      throw Error("copy");
    }
  }
  const record: Shell["record"] = (action, sel, label, source) => {
    if (trailer(source)) return;
    const { film, season = -1, episode = -1 } = sel;
    const group = action === "stream" ? "recent" : "downloads";
    const id =
      key(film) +
      ":" +
      season +
      ":" +
      episode +
      ":" +
      (action === "download" ? source.id + "-" + source.quality : "");
    const note = [isMovie(film) ? "" : label, sourceName(source)]
      .filter(Boolean)
      .join(" · ");
    const visit = { id, film, label: note, at: Date.now(), season, episode };
    setData((old) => ({
      ...old,
      [group]: unique([visit, ...old[group]], (x) => x.id).slice(0, 80),
    }));
  };
  const shell: Shell = {
    tab,
    go,
    select,
    back,
    open,
    revision,
    reload: () => setRevision((v) => v + 1),
    data,
    setData,
    toggle,
    liked,
    prefs,
    setPrefs,
    say,
    toast,
    copy,
    record,
  };
  const copyDialog = copyFail ? (
    <ConfirmDialog
      icon="📋"
      title="کپی خودکار نشد"
      text={copyFail}
      okLabel="بستن"
      cancelLabel="بستن"
      onCancel={() => setCopyFail("")}
      onOk={() => setCopyFail("")}
    />
  ) : null;
  if (auth === "checking")
    return (
      <main
        className="innerPage"
        style={{ textAlign: "center", paddingTop: 96 }}
      >
        <Bolt />
        <p className="muted">در حال بررسی ورود…</p>
      </main>
    );
  if (auth === "out") return <Login done={() => setAuth("in")} />;
  return (
    <Store.Provider value={shell}>
      {copyDialog}
      <div
        className={
          "screen" +
          (detail ? " inDetail" : "") +
          (tab === "home" && !detail ? " landing" : "")
        }
      >
        <Bar film={detail?.film} />
        {error && (
          <div className="storageError" role="alert">
            ذخیره‌سازی دستگاه در دسترس نیست. از فهرستت خروجی بگیر.
          </div>
        )}
        <div hidden={!!detail}>
          <Body tab={tab} />
        </div>
        {detail && <Detail sel={detail} key={key(detail.film)} />}
        {!detail && <Bottom />}
        <SideNav />
        {layer && <Overlay layer={layer} close={back} />}
        {need && (
          <div
            className="confirmBackdrop"
            role="presentation"
            onClick={() => setNeed("")}
          >
            <div
              className="confirmCard"
              role="dialog"
              aria-modal="true"
              aria-label={"نصب " + need}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="confirmIcon" aria-hidden="true">
                📥
              </div>
              <h3>{need} روی گوشی‌ات نصب نیست</h3>
              <p>از یکی از این راه‌ها نصبش کن:</p>
              <PlayerInstallList
                players={[
                  ...playerInstalls(platformOf(navigator.userAgent)),
                  ...downloadManagerInstalls(platformOf(navigator.userAgent)),
                ].filter((x) => x.name === need)}
              />
              <div className="confirmActions">
                <button className="confirmStay" onClick={() => setNeed("")}>
                  برگرد
                </button>
              </div>
            </div>
          </div>
        )}
        {toast && !layer && (
          <div className="toast" role="status">
            <Check size={18} />
            {toast}
          </div>
        )}
      </div>
    </Store.Provider>
  );
}
