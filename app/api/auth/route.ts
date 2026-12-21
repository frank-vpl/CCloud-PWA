export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Login with the one-time code from the Telegram bot (@CCloudTV_bot).
// The bot verifies the code and keeps the session; the cookie lives 30 days.
const BOT = (process.env.CCLOUD_BOT_URL || "http://127.0.0.1:48081") + "";
const COOKIE = "__Host-ccpwa";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
function sidOf(req: Request) {
  const cookie = req.headers.get("cookie") || "";
  const match = cookie.match(
    new RegExp("(?:^|;\\s*)" + COOKIE + "=([0-9a-f]{64})"),
  );
  return match ? match[1] : "";
}
export async function GET(req: Request) {
  const sid = sidOf(req);
  if (!sid) return Response.json({ error: "login" }, { status: 401, headers });
  try {
    const response = await fetch(BOT + "/internal/session?sid=" + sid, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok)
      return Response.json({ error: "login" }, { status: 401, headers });
    return Response.json(await response.json(), { headers });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502, headers });
  }
}
export async function POST(req: Request) {
  let code = "";
  try {
    code = String((await req.json())?.code || "").trim();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400, headers });
  }
  if (!/^[0-9a-f]{20}$/.test(code))
    return Response.json({ error: "invalid" }, { status: 401, headers });
  try {
    const response = await fetch(BOT + "/internal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok)
      return Response.json({ error: "invalid" }, { status: 401, headers });
    const data = await response.json();
    return Response.json(
      {
        uid: data.uid,
        until: data.until,
        username: data.username,
        name: data.name,
        admin: data.admin,
      },
      {
        headers: {
          ...headers,
          "Set-Cookie":
            COOKIE +
            "=" +
            data.sid +
            "; Path=/; Max-Age=" +
            30 * 86400 +
            "; HttpOnly; Secure; SameSite=Lax",
        },
      },
    );
  } catch {
    return Response.json({ error: "unavailable" }, { status: 502, headers });
  }
}
export async function DELETE(req: Request) {
  const sid = sidOf(req);
  if (sid) {
    try {
      await fetch(BOT + "/internal/session?sid=" + sid, {
        method: "DELETE",
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
    } catch {}
  }
  return Response.json(
    { ok: true },
    {
      headers: {
        ...headers,
        "Set-Cookie":
          COOKIE + "=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
      },
    },
  );
}
