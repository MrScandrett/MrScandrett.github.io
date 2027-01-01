// Serves dist/ on Cloudflare the way GitHub Pages does. Cloudflare answers every request that
// names a real file by itself; this only runs for the rest: folder addresses, pages asked for without
// .html, missing pages, and
// audio and video, which need partial answers, and the verse of the day (`run_worker_first` in
// wrangler.jsonc), plus the versioned public catalog API.

import { classLink } from "./class-links.mjs";
import { publicAsset } from "./public-assets.mjs";
import { todaysVerse } from "./verse.mjs";
import { assetLoader, serveApi } from "./api.mjs";
import { isTqApiPath, serveTqApi } from "./twenty-questions.mjs";
import { isApiPath } from "../../assets/js/classroom-api/catalog.mjs";

function assetRequest(request, pathname) {
  const url = new URL(request.url);
  url.pathname = pathname;
  url.search = "";
  return new Request(url, { method: request.method, headers: request.headers });
}

const MEDIA = /\.(?:mp3|mp4|wav)$/i;

// iPhones and iPads won't play a file from a server that ignores Range, and Cloudflare's static
// files always come back whole. Files are at most 25 MiB, so cutting one in memory is fine.
async function serveMedia(request, env) {
  const whole = await env.ASSETS.fetch(request);
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") || "");
  const headers = new Headers(whole.headers);
  headers.set("Accept-Ranges", "bytes");
  const ifRange = request.headers.get("If-Range");
  const stale = ifRange && ifRange !== whole.headers.get("ETag");
  if (whole.status !== 200 || request.method !== "GET" || !range || (!range[1] && !range[2]) || stale) {
    return new Response(whole.body, { status: whole.status, headers });
  }
  const body = await whole.arrayBuffer();
  const size = body.byteLength;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(body.slice(start, end + 1), { status: 206, headers });
}

const VERSE = "/assets/data/votd.json";

// Cloudflare remembers the answer for an hour, so Our Manna isn't asked for every visitor. If it is
// slow or down, the verse from the last publish is shown.
async function serveVerse(request, env) {
  const published = await env.ASSETS.fetch(request);
  let verse;
  try {
    verse = await todaysVerse({
      signal: AbortSignal.timeout(2500),
      cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 3600, "300-599": 0 } },
    });
  } catch (error) {
    console.warn(`Verse of the day: ${error.message}`);
    return published;
  }
  const headers = new Headers(published.headers);
  for (const name of ["ETag", "Content-Length", "Content-Encoding"]) headers.delete(name);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-cache");
  return new Response(request.method === "HEAD" ? null : JSON.stringify(verse), { headers });
}

async function handleRequest(request, env) {
  const url = new URL(request.url);
  const reading = request.method === "GET" || request.method === "HEAD";

  // The microphone, camera and offline copy only work over https.
  if (reading && url.protocol === "http:" && url.hostname === "mrscandrett.fun") {
    return new Response(null, {
      status: 301,
      headers: { Location: `https://mrscandrett.fun${url.pathname}${url.search}` },
    });
  }

  if (isTqApiPath(url.pathname)) return serveTqApi(request, env);
  if (isApiPath(url.pathname)) return serveApi(request, assetLoader(env.ASSETS, url.origin));
  if (!reading) return new Response("Method not allowed\n", { status: 405, headers: { Allow: "GET, HEAD" } });

  if (env.CLASS_LINKS && url.pathname.startsWith("/class/")) {
    return classLink(request, env.CLASS_LINKS, assetLoader(env.ASSETS, url.origin));
  }

  if (url.pathname === VERSE) return serveVerse(request, env);

  if (env.PUBLIC_FILES) {
    const asset = await publicAsset(request, env, url.pathname);
    if (asset) return asset;
    if (env.PUBLIC_FILES[url.pathname] && !MEDIA.test(url.pathname)) {
      const fallback = await env.ASSETS.fetch(request);
      if (fallback.status !== 404) return fallback;
    }
  }

  if (MEDIA.test(url.pathname)) {
    const media = await serveMedia(request, env);
    if (media.status !== 404) return media;
  }

  if (url.pathname.endsWith("/")) {
    const index = await env.ASSETS.fetch(assetRequest(request, `${url.pathname}index.html`));
    if (index.status !== 404) return index;
  } else {
    // /tutorial -> /tutorial/, so the page's relative links resolve.
    const index = await env.ASSETS.fetch(
      new Request(new URL(`${url.pathname}/index.html`, url.origin), { method: "HEAD" }),
    );
    if (index.ok) {
      // Stay on this host: a path such as //elsewhere.example must not become a link off the site.
      const target = `/${url.pathname.replace(/^\/+/, "")}/${url.search}`;
      return new Response(null, { status: 301, headers: { Location: target } });
    }
  }

  // /vr/exhibition -> /vr/exhibition.html. Forwarded rather than shown here, because saved work is
  // kept under each page's .html address. One leading slash, so the link stays on this host.
  const page = `/${url.pathname.replace(/^\/+|\/+$/g, "")}.html`;
  if (page !== "/.html" && !/\.html?\/*$/i.test(url.pathname)) {
    const found = await env.ASSETS.fetch(new Request(new URL(page, url.origin), { method: "HEAD" }));
    if (found.ok) return new Response(null, { status: 301, headers: { Location: `${page}${url.search}` } });
  }

  // 404.html also forwards lessons that have moved, so it has to be the page that is shown.
  const lost = await env.ASSETS.fetch(new Request(new URL("/404.html", url.origin), { method: request.method }));
  return new Response(lost.body, { status: 404, headers: lost.headers });
}

export default {
  async fetch(request, env) {
    const response = await handleRequest(request, env);
    // Static assets get this from staging's _headers. Apply it to the Worker paths too.
    if (env.DEPLOYMENT_ENV !== "staging") return response;
    const headers = new Headers(response.headers);
    headers.set("X-Robots-Tag", "noindex, nofollow");
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};
