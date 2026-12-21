export const dynamic = "force-dynamic";
export const runtime = "nodejs";
// Windows VLC does not register a vlc:// protocol handler, but it does own
// the .m3u file association. Handing the browser a tiny playlist file opens
// the stream in VLC on Windows (and anywhere else .m3u is associated).
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("u") || "";
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return new Response("invalid", { status: 400 });
  }
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password
  )
    return new Response("invalid", { status: 400 });
  const body = "#EXTM3U\n#EXTINF:-1,CCloud\n" + url.href + "\n";
  return new Response(body, {
    headers: {
      "Content-Type": "audio/x-mpegurl",
      "Content-Disposition": 'attachment; filename="ccloud.m3u"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
