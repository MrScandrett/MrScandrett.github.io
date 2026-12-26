// Only paths selected from the published build may resolve to R2 keys.
export const types = { glb: "model/gltf-binary", pdf: "application/pdf", mp3: "audio/mpeg", mp4: "video/mp4", wav: "audio/wav" };
export const eligible = path => /^\/assets\/(models|media|audio|scores)\/(?:[\w-]+\/)*[\w-]+\.(glb|pdf|mp3|mp4|wav)$/.test(path);
export const maxBytes = 8 * 1024 * 1024;
export function objectKey(hash) { return "public/v1/" + hash; }

export async function publicAsset(request, env, path) {
  const entry = env.PUBLIC_FILES?.[path];
  if (!entry || !env.PUBLIC_MEDIA || !eligible(path) || !/^[a-f0-9]{64}$/.test(entry.hash) ||
      !Number.isSafeInteger(entry.size) || entry.size < 1 || entry.size > maxBytes) return null;
  const { hash, size } = entry;
  const head = request.method === "HEAD";
  const etag = '"' + hash + '"';
  const headers = new Headers({
    "Content-Type": types[path.split(".").pop()], "Accept-Ranges": "bytes",
    "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=300", ETag: etag, "X-ClassroomOS-Source": "r2",
  });
  try {
    const key = objectKey(hash);
    const file = head ? await env.PUBLIC_MEDIA.head(key) : await env.PUBLIC_MEDIA.get(key);
    if (!file || file.size !== size) return null;
    let bytes;
    if (!head) {
      // Bounded pilot: verify bytes before sending even a partial response.
      bytes = await file.arrayBuffer();
      if (bytes.byteLength !== size) return null;
      const digest = await crypto.subtle.digest("SHA-256", bytes);
      if (Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("") !== hash) return null;
    }
    const match = request.headers.get("If-None-Match");
    if (match === "*" || match?.split(",").some(tag => tag.trim().replace(/^W\//, "") === etag))
      return new Response(null, { status: 304, headers });
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") || "");
    const condition = request.headers.get("If-Range");
    if (!head && range && (range[1] || range[2]) && (!condition || condition === etag)) {
      const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      if (start > end) {
        headers.set("Content-Range", "bytes */" + size);
        headers.set("Cache-Control", "no-store");
        return new Response(null, { status: 416, headers });
      }
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
      headers.set("Content-Length", end - start + 1);
      return new Response(bytes.slice(start, end + 1), { status: 206, headers });
    }
    headers.set("Content-Length", size);
    return new Response(head ? null : bytes, { headers });
  } catch { return null; } // Binding outage: continue through the ordinary static route.
}
