export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// The bot's received-titles history, shown inside the PWA history tab.
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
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
  at: number;
  links: { url: string; label: string; trailer?: boolean }[];
};
export async function GET(req: Request) {
  const match = (req.headers.get("cookie") || "").match(
    /(?:^|;\s*)__Host-ccpwa=([0-9a-f]{64})/,
  );
  if (!match)
    return Response.json({ error: "login" }, { status: 401, headers });
  try {
    const response = await fetch(
      (process.env.CCLOUD_BOT_URL || "http://127.0.0.1:48081") +
        "/internal/history?sid=" +
        match[1],
      {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok)
      return Response.json({ error: "login" }, { status: 401, headers });
    const data = (await response.json()) as { films: BotFilm[] };
    return Response.json(
      {
        films: data.films.map((f) => ({
          at: f.at * 1000,
          film: {
            id: f.id,
            type: f.serie ? "serie" : "movie",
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
            country: f.countries
              ? [{ id: 1, title: f.countries, image: "" }]
              : [],
            sources: (f.links || [])
              .filter((l) => !l.trailer)
              .map((l, i) => ({
                id: i + 1,
                quality: l.label || "",
                type: "",
                url: l.url,
              })),
          },
        })),
      },
      { headers },
    );
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502, headers });
  }
}

export async function POST(req: Request) {
  const match = (req.headers.get("cookie") || "").match(
    /(?:^|;\s*)__Host-ccpwa=([0-9a-f]{64})/,
  );
  if (!match)
    return Response.json({ error: "login" }, { status: 401, headers });
  let payload: { film?: string; clear?: boolean } = {};
  try {
    payload = await req.json();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400, headers });
  }
  if (!payload.clear && !/^[ms][1-9]\d{0,15}$/.test(String(payload.film || "")))
    return Response.json({ error: "invalid" }, { status: 400, headers });
  try {
    const response = await fetch(
      (process.env.CCLOUD_BOT_URL || "http://127.0.0.1:48081") +
        "/internal/history",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sid: match[1],
          film: payload.film,
          clear: !!payload.clear,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    return Response.json(await response.json(), {
      status: response.status,
      headers,
    });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502, headers });
  }
}
