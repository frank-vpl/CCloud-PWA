// Only small catalog thumbnails on fixed origins are eligible. No general HTTP/media proxy.
export function thumbnail(value: string) {
  try {
    const u = new URL(value);
    if (
      u.protocol !== "https:" ||
      u.port ||
      u.username ||
      u.password ||
      u.search ||
      u.hash
    )
      return false;
    if (
      ![
        "server-hi-speed-iran.info",
        "hostinnegar.com",
        "windowsdiba.info",
      ].includes(u.hostname)
    )
      return false;
    return /^\/uploads\/cache\/(?:poster|cover|country|episode)_thumb\/uploads\/(?:png|jpe?g|webp)\/[\da-f]{20,64}\.(?:png|jpe?g|webp)$/i.test(
      u.pathname,
    );
  } catch {
    return false;
  }
}
export const artPath = (v: string) =>
  thumbnail(v) ? "/api/art?src=" + encodeURIComponent(v) : v;

export async function thumbnailResponse(req: Request) {
  const src = new URL(req.url).searchParams.get("src") || "";
  if (!thumbnail(src)) return new Response(null, { status: 400 });
  const max = 2500000;
  try {
    const r = await fetch(src, {
      redirect: "error",
      signal: AbortSignal.timeout(10500),
      cache: "no-store",
    });
    const type = r.headers.get("content-type")?.split(";")[0] || "";
    if (
      !r.ok ||
      !r.body ||
      !/^image\/(?:png|jpeg|webp)$/i.test(type) ||
      Number(r.headers.get("content-length")) > max
    ) {
      await r.body?.cancel();
      return new Response(null, { status: 502 });
    }
    const reader = r.body.getReader(),
      chunks: Array<Uint8Array> = [];
    let total = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      total += part.value.byteLength;
      if (total > max) {
        await reader.cancel();
        return new Response(null, { status: 502 });
      }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return new Response(bytes, {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=604800, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
