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
