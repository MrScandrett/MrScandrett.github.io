#!/usr/bin/env node
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { scoreTitles, scorePreview } = require("./lib/score-assets.cjs");
const { passwordMatches } = require("./portal/safety");

const root = __dirname;
const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || "127.0.0.1";
const editorPassword = process.env.ADMIN_PASS || "";
const maxSaveBytes = 2 * 1024 * 1024;
const editableExtension = /\.(html|css|js|mjs|json|md)$/i;
const imageExtension = /\.(png|jpe?g|gif|svg|webp|avif)$/i;
const ignoredEditorDirectories = new Set(["node_modules", ".git", "apps", "dist", ".vscode"]);
const loopbackOnly = /^(?:127\.|localhost$|::1$)/i.test(host);
const loopbackNames = new Set(["localhost", "127.0.0.1", "[::1]"]);
const loopbackOrigin = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

// Git internals, dotfiles, and students' unreviewed uploads: never served, listed or saved.
function isPrivatePath(relativePath) {
  const parts = relativePath.toLowerCase().split(/[\\/]/).filter(Boolean);
  if (parts.some((part) => part.startsWith(".") && part !== ".well-known")) return true;
  return parts[0] === "portal" && ["pending", "uploads", "work"].includes(parts[1]);
}

// A web page can point a hostname of its own at 127.0.0.1 (DNS rebinding) to read this server as
// if it were same-origin. The Host header gives that away. Bind HOST to a LAN address to serve others.
function hostAllowed(hostHeader) {
  return !loopbackOnly || loopbackNames.has(String(hostHeader || "").replace(/:\d+$/, "").toLowerCase());
}

// Local tools on other ports may read the site. So may "null": OSeditor and the lesson previews run
// in sandboxed frames, which have no origin of their own. Other websites get no CORS grant.
function corsHeadersFor(origin) {
  if (origin !== "null" && !loopbackOrigin.test(origin || "")) return { Vary: "Origin" };
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,HEAD,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Range",
    Vary: "Origin",
  };
}

function findFiles(dir, pattern) {
  let results = [];
  try {
    const list = fs.readdirSync(dir, { withFileTypes: true });
    list.forEach((entry) => {
      const file = entry.name;
      const absolutePath = path.join(dir, file);
      if (entry.isSymbolicLink() || isPrivatePath(path.relative(root, absolutePath))) return;
      if (entry.isDirectory()) {
        if (!ignoredEditorDirectories.has(file)) {
          results = results.concat(findFiles(absolutePath, pattern));
        }
      } else if (entry.isFile() && pattern.test(file)) {
        results.push(`/${path.relative(root, absolutePath).replace(/\\/g, "/")}`);
      }
    });
  } catch (error) {
    console.error(`Could not index ${dir}:`, error.message);
  }
  return results;
}

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".wasm": "application/wasm",
};

http
  .createServer((req, res) => {
    if (!hostAllowed(req.headers.host)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Forbidden host");
      return;
    }

    const corsHeaders = corsHeadersFor(req.headers.origin);

    if (req.method === "OPTIONS") {
      res.writeHead(204, corsHeaders);
      res.end();
      return;
    }

    let urlPath;
    try {
      urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
    } catch {
      urlPath = "\0";
    }
    if (urlPath.includes("\0")) {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Bad request");
      return;
    }
    const normalized = path.normalize(urlPath).replace(/^([.][.][/\\])+/, "");
    let filePath = path.join(root, normalized);
    if (urlPath === "/") filePath = path.join(root, "index.html");

    // OSeditor is intentionally a local-development tool. Saving is disabled
    // unless ADMIN_PASS is explicitly set when the server starts.
    if (urlPath === "/api/editor-config" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ saveEnabled: Boolean(editorPassword) }));
      return;
    }

    // build:dist publishes each piece of the score library on its own; mirror that here so the
    // score engine fetches the same URLs in development (see loadScore in score-engine.js).
    const scoreMatch = req.method === "GET" && /^\/data\/scores\/([a-z0-9-]+)(\.preview)?\.json$/.exec(urlPath);
    if (scoreMatch) {
      try {
        const library = JSON.parse(fs.readFileSync(path.join(root, "data", "score-library.json"), "utf8"));
        const id = scoreMatch[1];
        const source = library.scores[id];
        const score = id === "index" ? scoreTitles(library.scores) : source && scoreMatch[2] ? scorePreview(source) : source;
        res.writeHead(score ? 200 : 404, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(score ? JSON.stringify(score) : "{}");
      } catch (error) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end(String(error.message || error));
      }
      return;
    }

    if (urlPath === "/api/files" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify(findFiles(root, editableExtension).sort()));
      return;
    }

    if (urlPath === "/api/assets" && req.method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
      res.end(JSON.stringify(findFiles(root, imageExtension).sort()));
      return;
    }

    if (urlPath === "/api/save" && req.method === "POST") {
      if (!editorPassword) {
        res.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Server saving is disabled. Restart with ADMIN_PASS set.");
        return;
      }

      const requestOrigin = req.headers.origin;
      if (requestOrigin) {
        let sameOrigin = false;
        try {
          sameOrigin = new URL(requestOrigin).host === req.headers.host;
        } catch {
          sameOrigin = false;
        }
        if (!sameOrigin) {
          res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Cross-origin saves are forbidden");
          return;
        }
      }

      let body = "";
      let tooLarge = false;
      req.on("data", (chunk) => {
        if (tooLarge) return;
        body += chunk.toString();
        if (Buffer.byteLength(body) > maxSaveBytes) {
          tooLarge = true;
          res.writeHead(413, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("File is too large to save.");
          req.destroy();
        }
      });
      req.on("end", () => {
        if (tooLarge) return;
        try {
          const data = JSON.parse(body);
          if (typeof data.password !== "string" || !passwordMatches(data.password, editorPassword)) {
            res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("Forbidden: Incorrect Password");
            return;
          }

          if (typeof data.path !== "string" || typeof data.content !== "string" || !editableExtension.test(data.path)) {
            res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("Invalid file data");
            return;
          }

          const requestedPath = data.path.replace(/^[/\\]+/, "");
          const targetPath = path.resolve(root, requestedPath);
          const rootPrefix = `${fs.realpathSync(root)}${path.sep}`;
          let realTarget;
          try {
            realTarget = fs.realpathSync(targetPath);
          } catch {
            res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("File does not exist");
            return;
          }

          if (!realTarget.startsWith(rootPrefix) || !fs.statSync(realTarget).isFile()) {
            res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("Forbidden path");
            return;
          }

          const relativeParts = path.relative(root, realTarget).split(path.sep);
          if (relativeParts.some((part) => ignoredEditorDirectories.has(part)) || isPrivatePath(path.relative(root, realTarget))) {
            res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
            res.end("This generated or private path is read-only");
            return;
          }

          fs.writeFileSync(realTarget, data.content, "utf8");
          res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
          res.end("Saved");
        } catch (error) {
          console.error("OSeditor save failed:", error.message);
          res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
          res.end("Invalid save request");
        }
      });
      return;
    }

    // Web Studio submissions: OSeditor imports a student's .webstudio.json into
    // student-projects/<Name>/<slug>/ (dryRun previews it), then builds apps/<slug>/.
    // Same rules as /api/save: ADMIN_PASS must be set, the password must match, and
    // the request must come from this server's own pages.
    if ((urlPath === "/api/import-submission" || urlPath === "/api/build-app") && req.method === "POST") {
      const sendJson = (status, value) => {
        res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(JSON.stringify(value));
      };
      if (!editorPassword) return sendJson(503, { error: "Server writing is disabled. Restart with ADMIN_PASS set." });
      if (req.headers.origin) {
        let sameOrigin = false;
        try { sameOrigin = new URL(req.headers.origin).host === req.headers.host; } catch { sameOrigin = false; }
        if (!sameOrigin) return sendJson(403, { error: "Cross-origin requests are forbidden." });
      }
      const chunks = [];
      let size = 0;
      let tooLarge = false;
      req.on("data", (chunk) => {
        if (tooLarge) return;
        size += chunk.length;
        if (size > 16 * 1024 * 1024) {
          tooLarge = true;
          sendJson(413, { error: "The submission is too large (16 MB maximum)." });
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", async () => {
        if (tooLarge) return;
        let data;
        try { data = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return sendJson(400, { error: "Invalid request." }); }
        if (typeof data.password !== "string" || !passwordMatches(data.password, editorPassword)) return sendJson(403, { error: "Incorrect password." });
        if (urlPath === "/api/build-app") {
          if (typeof data.slug !== "string" || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(data.slug)) return sendJson(400, { error: "Invalid project slug." });
          const { spawn } = require("child_process");
          const child = spawn(process.execPath, ["build-showcase.js", `--only=${data.slug}`], { cwd: root });
          let log = "";
          child.stdout.on("data", (part) => { log = (log + part).slice(-6000); });
          child.stderr.on("data", (part) => { log = (log + part).slice(-6000); });
          child.on("close", (code) => sendJson(code === 0 ? 200 : 500, code === 0 ? { ok: true, url: `/apps/${data.slug}/`, log } : { error: `The build failed (exit ${code}).`, log }));
          return;
        }
        try {
          const { readSubmission, planImport, writeImport } = await import("./lib/studio-submission.mjs");
          if (typeof data.submission !== "string") return sendJson(400, { error: "No submission file was sent." });
          const plan = planImport(readSubmission(data.submission), root, { program: data.program });
          const summary = { slug: plan.slug, student: plan.student, title: plan.title, description: plan.description, dir: plan.relDir, entry: plan.entry, files: plan.files.map(([rel]) => rel) };
          if (data.dryRun) {
            const exists = fs.existsSync(plan.dir);
            return sendJson(200, { ...summary, exists });
          }
          const result = await writeImport(plan, root, { replace: data.replace === true });
          return sendJson(200, { ...summary, ...result, ok: true });
        } catch (error) {
          return sendJson(error.code === "EEXIST" ? 409 : 400, { error: error.message });
        }
      });
      return;
    }

    if (urlPath.startsWith("/api/")) {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, POST, OPTIONS" });
      res.end("Method not allowed");
      return;
    }

    if (!filePath.startsWith(root) || isPrivatePath(path.relative(root, filePath))) {
      res.writeHead(403, corsHeaders);
      res.end("Forbidden");
      return;
    }

    fs.stat(filePath, (err, stat) => {
      if (err) {
        res.writeHead(404, corsHeaders);
        res.end("Not Found");
        return;
      }

      if (stat.isDirectory()) {
        const indexFile = path.join(filePath, "index.html");
        fs.readFile(indexFile, (indexErr, data) => {
          if (indexErr) {
            res.writeHead(404, corsHeaders);
            res.end("Not Found");
            return;
          }
          res.writeHead(200, { ...corsHeaders, "Content-Type": mime[".html"] });
          res.end(data);
        });
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      // Browsers skip ahead in audio and video by asking for part of the file.
      const part = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
      const from = part ? Number(part[1]) : 0, to = part && part[2] ? Math.min(Number(part[2]), stat.size - 1) : stat.size - 1;
      if (part && from <= to) {
        res.writeHead(206, { ...corsHeaders, "Content-Type": mime[ext] || "application/octet-stream", "Accept-Ranges": "bytes", "Content-Range": `bytes ${from}-${to}/${stat.size}`, "Content-Length": to - from + 1 });
        fs.createReadStream(filePath, { start: from, end: to }).on("error", () => res.destroy()).pipe(res);
        return;
      }
      res.writeHead(200, { ...corsHeaders, "Content-Type": mime[ext] || "application/octet-stream", "Accept-Ranges": "bytes" });
      fs.createReadStream(filePath).on("error", () => res.destroy()).pipe(res);
    });
  })
  .listen(port, host, () => {
    console.log(`Local server running at http://${host}:${port}`);
    if (!editorPassword) console.log("OSeditor server saving is disabled; set ADMIN_PASS to enable it.");
  });
