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

// Caching proxy for live ADS-B traffic and airport METARs so local classes share upstream quotas.
// Tail numbers (r) and ICAO hex addresses are stripped before returning to match lesson privacy rules.
const FLIGHT_CACHE_TTL_MS = 15 * 1000;
const METAR_CACHE_TTL_MS = 5 * 60 * 1000;
const flightCache = new Map();
const metarCache = new Map();
const AIRLINE_CALLSIGN_RE = /^[A-Z]{3}\d[0-9A-Z]{0,3}$/;
function sanitizeFlightRecord(rec) {
  if (!rec || typeof rec.lat !== "number" || typeof rec.lon !== "number") return null;
  const rawCs = String(rec.flight != null ? rec.flight : rec.cs || "").trim().toUpperCase();
  const cs = AIRLINE_CALLSIGN_RE.test(rawCs) ? rawCs : "";
  const ground = rec.alt_baro === "ground" || rec.alt === 0;
  const out = {
    cs,
    type: String(rec.t || rec.type || "").slice(0, 4),
    lat: Math.round(rec.lat * 10000) / 10000,
    lon: Math.round(rec.lon * 10000) / 10000,
    alt: ground ? 0 : Math.round(Number.isFinite(rec.alt_baro) ? rec.alt_baro : (Number.isFinite(rec.alt) ? rec.alt : 0)),
    gs: Math.round(Number.isFinite(rec.gs) ? rec.gs : 0),
    trk: Math.round(Number.isFinite(rec.track) ? rec.track : (Number.isFinite(rec.trk) ? rec.trk : 0)),
    vs: ground ? 0 : Math.round(Number.isFinite(rec.baro_rate) ? rec.baro_rate : (Number.isFinite(rec.vs) ? rec.vs : 0)),
    sq: String(rec.squawk || rec.sq || ""),
  };
  if (Number.isFinite(rec.alt_geom)) out.alt_geom = Math.round(rec.alt_geom);
  if (Number.isFinite(rec.nav_altitude_mcp)) out.nav_altitude_mcp = Math.round(rec.nav_altitude_mcp);
  if (Number.isFinite(rec.nav_qnh)) out.nav_qnh = Math.round(rec.nav_qnh * 10) / 10;
  if (Number.isFinite(rec.nav_heading)) out.nav_heading = Math.round(rec.nav_heading);
  if (rec.category) out.category = String(rec.category).slice(0, 4);
  if (rec.emergency && rec.emergency !== "none") out.emergency = String(rec.emergency);
  if (Number.isFinite(rec.seen_pos)) out.seen_pos = Math.round(rec.seen_pos * 10) / 10;
  if (typeof rec.type === "string" && rec.type) out.src_type = rec.type;
  if (Array.isArray(rec.mlat) && rec.mlat.length) out.mlat = rec.mlat;
  if (Number.isFinite(rec.rssi)) out.rssi = Math.round(rec.rssi * 10) / 10;
  return out;
}
function normalizeOpenSkyStates(states) {
  const FT_PER_M = 3.28084, KT_PER_MS = 1.943844;
  const out = [];
  for (const s of states || []) {
    if (!Array.isArray(s) || typeof s[5] !== "number" || typeof s[6] !== "number") continue;
    const rawCs = String(s[1] || "").trim().toUpperCase();
    const ground = s[8] === true;
    out.push({
      cs: AIRLINE_CALLSIGN_RE.test(rawCs) ? rawCs : "",
      type: "",
      lat: Math.round(s[6] * 10000) / 10000,
      lon: Math.round(s[5] * 10000) / 10000,
      alt: ground ? 0 : Math.round((Number.isFinite(s[7]) ? s[7] : 0) * FT_PER_M),
      gs: Math.round((Number.isFinite(s[9]) ? s[9] : 0) * KT_PER_MS),
      trk: Math.round(Number.isFinite(s[10]) ? s[10] : 0),
      vs: ground ? 0 : Math.round((Number.isFinite(s[11]) ? s[11] : 0) * FT_PER_M * 60),
      sq: String(s[14] || ""),
      src_type: "adsb_opensky",
    });
  }
  return out;
}
async function fetchWithTimeout(url, timeoutMs = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: ctrl.signal, headers: { "User-Agent": "ClassroomOS-FlightTracker/1.0" } });
  } finally {
    clearTimeout(timer);
  }
}
async function fetchLiveFlights(lat, lon, nm) {
  const bucketKey = `${lat.toFixed(1)}:${lon.toFixed(1)}:${nm}`;
  const now = Date.now();
  const hit = flightCache.get(bucketKey);
  if (hit && now - hit.at < FLIGHT_CACHE_TTL_MS) return { ...hit.payload, cached: true };

  const providers = [
    {
      name: "adsb.lol",
      license: "ODbL 1.0 (© adsb.lol contributors)",
      url: `https://api.adsb.lol/v2/lat/${lat.toFixed(4)}/lon/${lon.toFixed(4)}/dist/${nm}`,
      parse: (json) => (json.ac || json.aircraft || []).map(sanitizeFlightRecord).filter(Boolean),
    },
    {
      name: "adsb.fi",
      license: "ODbL 1.0 (© adsb.fi contributors)",
      url: `https://opendata.adsb.fi/api/v2/lat/${lat.toFixed(4)}/lon/${lon.toFixed(4)}/dist/${nm}`,
      parse: (json) => (json.aircraft || json.ac || []).map(sanitizeFlightRecord).filter(Boolean),
    },
    {
      name: "opensky-network.org",
      license: "OpenSky Network Terms of Use",
      url: (() => {
        const dLat = nm / 60;
        const dLon = nm / (60 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
        return `https://opensky-network.org/api/states/all?lamin=${(lat - dLat).toFixed(3)}&lomin=${(lon - dLon).toFixed(3)}&lamax=${(lat + dLat).toFixed(3)}&lomax=${(lon + dLon).toFixed(3)}`;
      })(),
      parse: (json) => normalizeOpenSkyStates(json.states),
    },
  ];

  const errors = [];
  for (const p of providers) {
    try {
      const r = await fetchWithTimeout(p.url, 8000);
      if (!r.ok) { errors.push(`${p.name}: HTTP ${r.status}`); continue; }
      const json = await r.json();
      const aircraft = p.parse(json);
      const payload = {
        source: p.name,
        license: p.license,
        capturedAt: new Date().toISOString(),
        center: [lat, lon],
        radiusNm: nm,
        aircraft,
      };
      flightCache.set(bucketKey, { at: now, payload });
      return { ...payload, cached: false };
    } catch (err) {
      errors.push(`${p.name}: ${err.message}`);
    }
  }
  throw new Error(errors.join("; ") || "No ADS-B provider reachable");
}
async function fetchMetar(icao) {
  const now = Date.now();
  const hit = metarCache.get(icao);
  if (hit && now - hit.at < METAR_CACHE_TTL_MS) return hit.payload;
  const r = await fetchWithTimeout(`https://aviationweather.gov/api/data/metar?ids=${encodeURIComponent(icao)}&format=json`, 7000);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const data = await r.json();
  const payload = { source: "aviationweather.gov", fetchedAt: new Date().toISOString(), data };
  metarCache.set(icao, { at: now, payload });
  return payload;
}

// Git internals, dotfiles, and students' unreviewed uploads: never served, listed or saved.
function isPrivatePath(relativePath) {
  const parts = relativePath.toLowerCase().split(/[\\/]/).filter(Boolean);
  if (parts.some((part) => part.startsWith(".") && part !== ".well-known")) return true;
  if (parts[0] === "workers" || parts[0] === "output") return true;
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

    // Only the public versioned API shares the Worker contract; local editor endpoints stay local.
    const rawPath = (req.url || "/").split("?")[0];
    if (rawPath === "/api" || rawPath === "/api/" || /^\/api\/v\d+(?:\/|$)/.test(rawPath)) {
      (async () => {
        const { serveApi } = await import("./workers/site/api.mjs");
        const { publicCatalog, SOURCES } = await import("./assets/js/classroom-api/catalog.mjs");
        const request = new Request("http://localhost" + req.url, { method: req.method });
        const response = await serveApi(request, async kind =>
          publicCatalog(kind, JSON.parse(await fs.promises.readFile(path.join(root, SOURCES[kind]), "utf8"))));
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(Buffer.from(await response.arrayBuffer()));
      })().catch(() => {
        if (!res.headersSent) res.writeHead(503, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ apiVersion: "v1", error: { code: "catalog_unavailable", message: "The public catalog is temporarily unavailable." } }));
      });
      return;
    }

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

    if (urlPath === "/api/flights" && req.method === "GET") {
      const qs = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`).searchParams;
      const lat = Number(qs.get("lat"));
      const lon = Number(qs.get("lon"));
      const nmRaw = Number(qs.get("nm"));
      const nm = Number.isFinite(nmRaw) ? Math.max(5, Math.min(250, Math.round(nmRaw))) : 60;
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -85 || lat > 85 || lon < -180 || lon > 180) {
        res.writeHead(400, { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ error: "Invalid lat/lon query parameters." }));
        return;
      }
      fetchLiveFlights(lat, lon, nm)
        .then((payload) => {
          res.writeHead(200, { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
          res.end(JSON.stringify(payload));
        })
        .catch((err) => {
          res.writeHead(502, { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
          res.end(JSON.stringify({ error: err.message }));
        });
      return;
    }

    if (urlPath === "/api/metar" && req.method === "GET") {
      const qs = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`).searchParams;
      const icao = String(qs.get("ids") || "").trim().toUpperCase();
      if (!/^[A-Z0-9]{4}$/.test(icao)) {
        res.writeHead(400, { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ error: "Expected a 4-character ICAO airport code." }));
        return;
      }
      fetchMetar(icao)
        .then((payload) => {
          res.writeHead(200, { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
          res.end(JSON.stringify(payload));
        })
        .catch((err) => {
          res.writeHead(502, { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
          res.end(JSON.stringify({ error: err.message }));
        });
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
