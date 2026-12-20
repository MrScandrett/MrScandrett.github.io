// A tiny static file server for browser checks: GET only, one folder, a free port, byte ranges for media.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".wasm": "application/wasm", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf",
  ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".webm": "video/webm", ".vtt": "text/vtt",
};

export async function serveStatic(root) {
  const base = path.resolve(root);
  const server = http.createServer((req, res) => {
    let file;
    try { file = path.join(base, decodeURIComponent(new URL(req.url, "http://x").pathname)); }
    catch { res.writeHead(400).end(); return; }
    if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
    try { if (fs.statSync(file).isDirectory()) file = path.join(file, "index.html"); } catch { /* 404 below */ }
    let size;
    try { size = fs.statSync(file).size; } catch { res.writeHead(404).end("Not found"); return; }
    const head = { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Accept-Ranges": "bytes" };
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    const start = range ? Number(range[1]) : 0;
    const end = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (range && start >= size) { res.writeHead(416, { "Content-Range": `bytes */${size}` }).end(); return; }
    if (range) head["Content-Range"] = `bytes ${start}-${end}/${size}`;
    head["Content-Length"] = size ? end - start + 1 : 0;
    res.writeHead(range ? 206 : 200, head);
    if (req.method === "HEAD" || !size) { res.end(); return; }
    fs.createReadStream(file, { start, end }).on("error", () => res.destroy()).pipe(res);
  });
  await new Promise((ok, no) => server.once("error", no).listen(0, "127.0.0.1", ok));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((ok) => { server.close(ok); server.closeAllConnections(); }),
  };
}
