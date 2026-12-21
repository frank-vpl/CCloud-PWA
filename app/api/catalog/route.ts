import { parsePage, type Page } from "../../../lib/model";
import { readQuery, pathFor, type Query } from "../../../lib/request";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const standard = "https://server-hi-speed-iran.info/api";
const mirrors = ["https://hostinnegar.com/api", "https://windowsdiba.info/api"];
const upstream = process.env.CCLOUD_API_ROOT?.trim().replace(/\/+$/, "");
const privateClient = process.env.CCLOUD_CLIENT_KEY?.trim();
// Public client identifier from Android Catalog.kt. This module is only imported on the server.
const client = privateClient || "4F5A9C3D9A86FA54EACEDDD635185";
const roots = upstream
  ? [upstream]
  : [
      standard,
      ...(privateClient || process.env.CCLOUD_MIRRORS === "0" ? [] : mirrors),
    ];
const waiting = new Map<string, Promise<Page>>();
const cache = new Map<string, { expires: number; data: Page; bytes: number }>();
const cap = 16_000_000;
let used = 0;
async function boundedJSON(response: Response) {
  if (
    !response.ok ||
    !response.body ||
    Number(response.headers.get("content-length")) > cap
  ) {
    await response.body?.cancel();
    throw Error("upstream");
  }
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let text = "",
    bytes = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    bytes += part.value.byteLength;
    if (bytes > cap) {
      await reader.cancel();
      throw Error("limit");
    }
    text += decoder.decode(part.value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
type BotFilm = {
  id: number;
  serie: boolean;
  title: string;
  name: string;
  story: string;
  director: string;
  cast: string;
  countries: string;
  genres: string[];
  duration: string;
  score: number;
  year: number;
  cover: string;
  image: string;
  links: { url: string; label: string; trailer?: boolean }[];
};
// The bot's most-downloaded list, served by the bot itself on loopback.
async function loadPopular(page: number): Promise<Page> {
  const response = await fetch(
    (process.env.CCLOUD_BOT_URL || "http://127.0.0.1:48081") +
      "/internal/popular?page=" +
      page,
    {
      cache: "no-store",
      signal: AbortSignal.timeout(10500),
    },
  );
  if (!response.ok) throw Error("popular unavailable");
  const data = (await response.json()) as { films: BotFilm[]; more: boolean };
  return {
    films: data.films.map((f) => ({
      id: f.id,
      type: f.serie ? ("serie" as const) : ("movie" as const),
      title: f.title,
      description: [
        f.name && f.name !== f.title ? "نام فارسی: " + f.name : "",
        f.director ? "کارگردان: " + f.director : "",
        f.cast ? "ستارگان: " + f.cast : "",
        f.story ? "خلاصه داستان: " + f.story : "",
      ]
        .filter(Boolean)
        .join("\n"),
      duration: f.duration || "",
      year: f.year || 0,
      imdb: f.score || 0,
      rating: 0,
      image: f.image || "",
      cover: f.cover || "",
      genres: (f.genres || []).map((title, i) => ({
        id: i + 1,
        title,
        image: "",
      })),
      country: f.countries ? [{ id: 1, title: f.countries, image: "" }] : [],
      sources: (f.links || [])
        .filter((l) => !l.trailer)
        .map((l, i) => ({
          id: i + 1,
          quality: l.label || "",
          type: "",
          url: l.url,
        })),
    })),
    tags: [],
    seasons: [],
    more: !!data.more,
  };
}
async function load(q: Query) {
  if (q.view === "popular") return loadPopular(q.page || 0);
  for (const root of roots) {
    try {
      const url = new URL(root);
      if (
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        url.protocol !== "https:"
      )
        continue;
      const response = await fetch(root + "/" + pathFor(q, client), {
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(10500),
        headers: {
          Accept: "application/json",
          "User-Agent": "CCloud-iOS/2.2.9",
        },
      });
      return parsePage(q.view, await boundedJSON(response));
    } catch {
      /* Only try the next configured catalog. Never forward a custom key to a mirror. */
    }
  }
  throw Error("catalog unavailable");
}
function remember(k: string, data: Page) {
  const bytes = new TextEncoder().encode(JSON.stringify(data)).length;
  if (bytes > 4_000_000) return;
  while (used + bytes > 20_000_000 || cache.size >= 64) {
    const oldest = cache.keys().next().value;
    if (!oldest) break;
    used -= cache.get(oldest)!.bytes;
    cache.delete(oldest);
  }
  cache.set(k, { expires: Date.now() + 120000, data, bytes });
  used += bytes;
}
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const sessions = new Map<string, number>();
async function loggedIn(req: Request) {
  const match = (req.headers.get("cookie") || "").match(
    /(?:^|;\s*)__Host-ccpwa=([0-9a-f]{64})/,
  );
  if (!match) return false;
  const sid = match[1];
  if ((sessions.get(sid) || 0) > Date.now()) return true;
  try {
    const response = await fetch(
      (process.env.CCLOUD_BOT_URL || "http://127.0.0.1:48081") +
        "/internal/session?sid=" +
        sid,
      {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) return false;
    sessions.set(sid, Date.now() + 60000);
    return true;
  } catch {
    return false;
  }
}
export async function GET(req: Request) {
  if (!(await loggedIn(req)))
    return Response.json({ error: "login" }, { status: 401, headers });
  const params = new URL(req.url).searchParams;
  const query = readQuery(params);
  if (!query)
    return Response.json({ error: "invalid" }, { status: 400, headers });
  const k = JSON.stringify(query);
  const hit = cache.get(k);
  if (hit) {
    if (hit.expires > Date.now() && params.get("refresh") !== "1")
      return Response.json(hit.data, { headers });
    used -= hit.bytes;
    cache.delete(k);
  }
  let pending = waiting.get(k);
  if (!pending) {
    if (waiting.size >= 24)
      return Response.json({ error: "busy" }, { status: 503, headers });
    pending = load(query)
      .then((data) => {
        if (
          query.view !== "search" &&
          (data.films.length || data.seasons.length || data.tags.length)
        )
          remember(k, data);
        return data;
      })
      .finally(() => waiting.delete(k));
    waiting.set(k, pending);
  }
  try {
    return Response.json(await pending, { headers });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502, headers });
  }
}
