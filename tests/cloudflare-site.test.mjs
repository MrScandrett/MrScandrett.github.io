import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../workers/site/worker.js";
import www from "../workers/www/worker.js";

const FILES = {
  "/index.html": "home",
  "/404.html": "lost",
  "/tutorial/index.html": "tutorial",
  "/vr/exhibition.html": "exhibition",
  "/sound.mp3": "0123456789",
};
const env = {
  ASSETS: {
    async fetch(request) {
      const body = FILES[new URL(request.url).pathname];
      return body === undefined
        ? new Response(null, { status: 404 })
        : new Response(request.method === "HEAD" ? null : body, { headers: { ETag: '"v1"' } });
    },
  },
};
const ask = (path, init) => worker.fetch(new Request(`https://mrscandrett.fun${path}`, init), env);
const range = (value, extra) => ask("/sound.mp3", { headers: { Range: value, ...extra } });

test("folder addresses open their index page", async () => {
  assert.equal(await (await ask("/")).text(), "home");
  assert.equal(await (await ask("/tutorial/")).text(), "tutorial");
  const bare = await ask("/tutorial?a=1");
  assert.equal(bare.status, 301);
  assert.equal(bare.headers.get("Location"), "/tutorial/?a=1");
});

test("a page address works without .html", async () => {
  for (const path of ["/vr/exhibition", "/vr/exhibition/", "//vr/exhibition"]) {
    const reply = await ask(`${path}?a=1`);
    assert.equal(reply.status, 301, path);
    assert.equal(reply.headers.get("Location"), "/vr/exhibition.html?a=1", path);
  }
  for (const path of ["/vr/nope", "/vr/exhibition.html/", "//"]) assert.equal((await ask(path)).status, 404, path);
});

test("a redirect never leaves the site", async () => {
  const everything = { ASSETS: { fetch: async () => new Response("x") } };
  const reply = await worker.fetch(new Request("https://mrscandrett.fun//evil.example/a"), everything);
  assert.equal(reply.headers.get("Location"), "/evil.example/a/");
});

test("http and www both end up at https://mrscandrett.fun", async () => {
  const insecure = await worker.fetch(new Request("http://mrscandrett.fun/tutorial/?a=1"), env);
  assert.equal(insecure.status, 301);
  assert.equal(insecure.headers.get("Location"), "https://mrscandrett.fun/tutorial/?a=1");
  for (const path of ["/", "/library.html?a=1", "//evil.example/a"]) {
    const reply = www.fetch(new Request(`https://www.mrscandrett.fun${path}`));
    assert.equal(reply.status, 301);
    assert.equal(new URL(reply.headers.get("Location")).host, "mrscandrett.fun", path);
    assert.ok(reply.headers.get("Location").endsWith(path));
  }
});

test("missing pages show 404.html with a 404 status", async () => {
  for (const path of ["/nope.html", "/lessons/", "/nope.mp3"]) {
    const reply = await ask(path);
    assert.equal(reply.status, 404, path);
    assert.equal(await reply.text(), "lost", path);
  }
});

test("audio can be asked for in parts", async () => {
  for (const [asked, text, where] of [
    ["bytes=0-1", "01", "bytes 0-1/10"],
    ["bytes=7-", "789", "bytes 7-9/10"],
    ["bytes=-2", "89", "bytes 8-9/10"],
    ["bytes=5-99", "56789", "bytes 5-9/10"],
  ]) {
    const reply = await range(asked);
    assert.equal(reply.status, 206, asked);
    assert.equal(reply.headers.get("Content-Range"), where);
    assert.equal(await reply.text(), text);
  }
  assert.equal((await range("bytes=10-")).status, 416);
  assert.equal((await range("bytes=0-1", { "If-Range": '"old"' })).status, 200);
  assert.equal((await ask("/sound.mp3")).status, 200);
});

test("the config keeps .html addresses", () => {
  const config = readFileSync(new URL("../workers/site/wrangler.jsonc", import.meta.url), "utf8");
  assert.match(config, /"html_handling": "none"/);
});

const VERSE = "/assets/data/votd.json";
async function verseWith(answer) {
  const real = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async (url, options) => { asked.push([String(url), options]); return answer(); };
  try {
    const reply = await worker.fetch(new Request(`https://mrscandrett.fun${VERSE}`), {
      ASSETS: { fetch: async () => new Response('{"reference":"published"}', { headers: { ETag: '"old"', "X-Robots-Tag": "noindex" } }) },
    });
    return { reply, body: await reply.json(), asked };
  } finally {
    globalThis.fetch = real;
  }
}

test("the verse of the day is today's, without publishing", async () => {
  const { reply, body, asked } = await verseWith(() =>
    Response.json({ verse: { details: { text: " Be kind. ", reference: "Ephesians 4:32", version: { abbreviation: "NIV" } } } }));
  assert.equal(body.reference, "Ephesians 4:32 (NIV)");
  assert.equal(body.text, "Be kind.");
  assert.equal(reply.headers.get("ETag"), null, "the published file's tag must not label a newer verse");
  assert.equal(reply.headers.get("X-Robots-Tag"), "noindex");
  assert.equal(asked.length, 1);
  assert.equal(asked[0][1].cf.cacheTtlByStatus["200-299"], 3600);
});

test("the published verse is shown when Our Manna is down, slow or odd", async () => {
  for (const answer of [
    () => new Response("busy", { status: 503 }),
    () => Response.json({ verse: {} }),
    () => new Response("<html>"),
    () => { throw new DOMException("slow", "TimeoutError"); },
  ]) assert.equal((await verseWith(answer)).body.reference, "published");
});

test("the offline copy never holds the verse back", () => {
  const build = readFileSync(new URL("../scripts/build/build-dist.mjs", import.meta.url), "utf8");
  assert.match(build, /SW_ALWAYS_FRESH = new Set\(\["assets\/data\/votd\.json"\]\)/);
  const config = readFileSync(new URL("../workers/site/wrangler.jsonc", import.meta.url), "utf8");
  assert.ok(config.includes(`"${VERSE}"`));
});

test("automatic publishing stays off until it is switched on, and waits for every check", () => {
  const flow = readFileSync(new URL("../.github/workflows/deploy.yml", import.meta.url), "utf8");
  const job = flow.slice(flow.indexOf("\n  cloudflare:"), flow.indexOf("\n  desk:"));
  const desk = flow.slice(flow.indexOf("\n  desk:"));
  assert.match(job, /vars\.CLOUDFLARE_PUBLISH == 'on' && github\.event_name != 'pull_request' &&\s+github\.ref == 'refs\/heads\/main'/);
  assert.match(job, /needs: \[build, quality, unit-tests, dist, a11y\]/);
  // Class links and the desk follow a successful site release, so the same switch and checks cover them.
  assert.match(desk, /^\n  desk:\n    needs: \[cloudflare\]\n/);
  assert.doesNotMatch(desk, /\bif:/);
  // The key reaches two steps here and the one that publishes the desk, and no other job.
  assert.equal(flow.split("secrets.CLOUDFLARE_API_TOKEN").length - 1, 3);
  assert.equal(desk.split("secrets.CLOUDFLARE_API_TOKEN").length - 1, 1);
  assert.equal(job.split("secrets.CLOUDFLARE_API_TOKEN").length - 1, 2);
  // A publishing tool that holds the key must not change by itself.
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.match(scripts["publish:cloudflare"], /wrangler@\d+\.\d+\.\d+ /);
  assert.doesNotMatch(scripts["publish:desk"], /wrangler@(?!\d+\.\d+\.\d+ )/);
  // Without --keep-vars a deploy drops settings made in Cloudflare, which could lock the owner out.
  assert.equal(scripts["publish:desk"].split(" && ").every((step) => step.includes("--keep-vars")), true);
});

test("production and staging are isolated, and only staging blocks indexing", async () => {
  const production = readFileSync(new URL("../workers/site/wrangler.jsonc", import.meta.url), "utf8");
  const staging = readFileSync(new URL("../workers/site/wrangler.staging.jsonc", import.meta.url), "utf8");
  const headers = readFileSync(new URL("../workers/site/_headers", import.meta.url), "utf8");
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.match(production, /"workers_dev": false/);
  assert.match(production, /"pattern": "mrscandrett.fun"/);
  assert.match(staging, /"name": "classroomos-site-staging"/);
  assert.match(staging, /"routes": \[\]/);
  assert.match(staging, /"directory": "..\/..\/output\/cloudflare-staging"/);
  assert.match(staging, /"DEPLOYMENT_ENV": "staging"/);
  assert.doesNotMatch(headers, /^\s*X-Robots-Tag:.*noindex/im);
  assert.match(scripts["publish:cloudflare-staging"], /--staging.*--config workers\/site\/wrangler\.staging\.jsonc/);
  assert.doesNotMatch(scripts["publish:cloudflare"], /--staging/);
  for (const pathname of ["/", "/tutorial", "/missing.html", "/sound.mp3"]) {
    const req = new Request("https://example-staging.workers.dev" + pathname);
    assert.equal((await worker.fetch(req, { ...env, DEPLOYMENT_ENV: "staging" })).headers.get("X-Robots-Tag"), "noindex, nofollow");
    assert.equal((await worker.fetch(req, env)).headers.get("X-Robots-Tag"), null);
  }
});

test("production discovery and homepage use the canonical origin, not the legacy address", async () => {
  const { SITE_ORIGIN } = await import("../scripts/tooling/site-origin.mjs");
  assert.equal(SITE_ORIGIN, "https://mrscandrett.fun");
  const build = readFileSync(new URL("../scripts/build/build-dist.mjs", import.meta.url), "utf8");
  const check = readFileSync(new URL("../scripts/check/check-dist.mjs", import.meta.url), "utf8");
  const home = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(build, /import \{ SITE_ORIGIN \} from/);
  assert.match(check, /import \{ SITE_ORIGIN \} from/);
  assert.ok(home.includes(`<link rel="canonical" href="${SITE_ORIGIN}/"`));
  assert.ok(home.includes(`<meta property="og:url" content="${SITE_ORIGIN}/"`));
});

test("live smoke check catches incorrect routes, indexing, and media handling", async () => {
  const { checkCloudflareRoutes } = await import("../scripts/tooling/cloudflare-smoke.mjs");
  const site = "https://mrscandrett.fun";
  const media = { path: "sound.mp3", bytes: Buffer.from("0123") };
  function mock({ staging = false, broken = false } = {}) {
    return async (url, init) => {
      const parsed = new URL(url);
      assert.equal(init.redirect, "manual");
      if (parsed.protocol === "http:" || parsed.hostname === "www.mrscandrett.fun") return new Response(null, { status: 301, headers: { Location: site + parsed.pathname + parsed.search } });
      if (parsed.pathname === "/") return new Response(`<link rel="canonical" href="${site}/">`, { headers: staging || broken ? { "X-Robots-Tag": "noindex" } : {} });
      if (parsed.pathname === "/tutorial") return new Response(null, { status: 301, headers: { Location: broken ? "//evil.example/" : "/tutorial/?check=1" } });
      if (parsed.pathname === "/library") return new Response(null, { status: broken ? 404 : 301, headers: { Location: "/library.html?check=1" } });
      if (parsed.pathname === "/api/v1/health") return Response.json({ apiVersion: "v1", data: { status: "ok", access: "read-only" } }, { headers: { "Cache-Control": "no-store" } });
      if (parsed.pathname === "/api/v1/lessons") return Response.json({ apiVersion: "v1", data: [{ id: "test", url: "lessons/test.html" }], meta: { total: 1, limit: 1 } });
      if (parsed.pathname === "/sound.mp3") return new Response("0123", { status: broken ? 200 : 206, headers: { "Content-Range": "bytes 0-3/10" } });
      return new Response("missing", { status: broken ? 200 : 404 });
    };
  }
  assert.deepEqual(await checkCloudflareRoutes({ site, media, request: mock() }), []);
  assert.deepEqual(await checkCloudflareRoutes({ site: "https://example-staging.workers.dev", staging: true, media, request: mock({ staging: true }) }), []);
  assert.equal((await checkCloudflareRoutes({ site, media, request: mock({ broken: true }) })).length, 5);
});
