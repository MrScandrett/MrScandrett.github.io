import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../workers/site/worker.js";
import www from "../workers/www/worker.js";

const FILES = {
  "/index.html": "home",
  "/404.html": "lost",
  "/tutorial/index.html": "tutorial",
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
  const job = flow.slice(flow.indexOf("\n  cloudflare:"));
  assert.match(job, /vars\.CLOUDFLARE_PUBLISH == 'on' && github\.event_name != 'pull_request' &&\s+github\.ref == 'refs\/heads\/main'/);
  assert.match(job, /needs: \[build, quality, unit-tests, dist, a11y\]/);
  // The key reaches two steps only, and no other job.
  assert.equal(flow.split("secrets.CLOUDFLARE_API_TOKEN").length - 1, 2);
  assert.equal(job.split("secrets.CLOUDFLARE_API_TOKEN").length - 1, 2);
  // A publishing tool that holds the key must not change by itself.
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.match(scripts["publish:cloudflare"], /wrangler@\d+\.\d+\.\d+ /);
});
