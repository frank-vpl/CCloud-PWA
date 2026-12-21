export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Records a playback/download in the bot, sharing history and the free limit.
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
export async function POST(req: Request) {
  const match = (req.headers.get("cookie") || "").match(
    /(?:^|;\s*)__Host-ccpwa=([0-9a-f]{64})/,
  );
  if (!match)
    return Response.json({ error: "login" }, { status: 401, headers });
  let film = "";
  try {
    film = String((await req.json())?.film || "");
  } catch {
    return Response.json({ error: "invalid" }, { status: 400, headers });
  }
  if (!/^[ms][1-9]\d{0,15}$/.test(film))
    return Response.json({ error: "invalid" }, { status: 400, headers });
  try {
    const response = await fetch(
      (process.env.CCLOUD_BOT_URL || "http://127.0.0.1:48081") +
        "/internal/record",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sid: match[1], film }),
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
