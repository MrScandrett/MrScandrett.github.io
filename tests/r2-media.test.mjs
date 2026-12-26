import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "../workers/site/worker.js";
import { eligible } from "../workers/site/public-assets.mjs";

const path = "/assets/audio/demo.mp3", model = "/assets/models/earth.glb";
const bytes = "0123456789";
const entry = { hash: createHash("sha256").update(bytes).digest("hex"), size: bytes.length };
const object = (value) => ({ size: value.length, arrayBuffer: async () => new TextEncoder().encode(value).buffer });
const bucket = {
  get: async key => { assert.equal(key, "public/v1/" + entry.hash); return object(bytes); },
  head: async () => ({ size: bytes.length }),
};
const env = {
  PUBLIC_FILES: { [path]: entry, [model]: entry },
  PUBLIC_MEDIA: bucket,
  ASSETS: { fetch: async req => new Response([path,model].includes(new URL(req.url).pathname) ? "local-copy" : "missing",
    { status: [path,model].includes(new URL(req.url).pathname) ? 200 : 404 }) },
};
const ask = (url, headers = {}, bindings = env, method = "GET") =>
  worker.fetch(new Request("https://mrscandrett.fun" + url, { headers, method }), bindings);

test("public assets preserve URL, MIME, staging noindex, HEAD and ETag", async () => {
  const res = await ask(model + "?v=2", {}, { ...env, DEPLOYMENT_ENV: "staging" });
  assert.equal(res.headers.get("X-ClassroomOS-Source"), "r2");
  assert.equal(res.headers.get("Content-Type"), "model/gltf-binary");
  assert.equal(res.headers.get("X-Robots-Tag"), "noindex, nofollow");
  assert.equal(await res.text(), bytes);
  assert.equal((await ask(model, { "If-None-Match": res.headers.get("etag") })).status, 304);
  const head = await ask(path, {}, env, "HEAD");
  assert.equal(head.headers.get("content-length"), "10");
  assert.equal(await head.text(), "");
});
test("media seeking covers bounded, open, suffix, invalid and stale ranges", async () => {
  for (const [range, expected] of [["0-3","0123"],["8-","89"],["-3","789"],["8-100","89"]]) {
    const res = await ask(path, { Range: "bytes=" + range });
    assert.equal(res.status, 206);
    assert.equal(await res.text(), expected);
  }
  assert.equal((await ask(path, { Range: "bytes=10-" })).status, 416);
  assert.equal((await ask(path, { Range: "bytes=0-1", "If-Range": '"old"' })).status, 200);
});
test("missing, unavailable, truncated or corrupted R2 uses the original static asset", async () => {
  for (const store of [undefined, {get: async () => null}, {get: async () => { throw Error("offline"); }},
    {get: async () => object("short")}, {get: async () => object("xxxxxxxxxx")}]) {
    const bindings = { ...env, PUBLIC_MEDIA: store };
    assert.equal(await (await ask(model, {}, bindings)).text(), "local-copy");
    assert.equal(await (await ask(path, {Range:"bytes=0-2"}, bindings)).text(), "loc");
  }
});
test("unlisted and private paths and mutations never reach R2", async () => {
  let reads = 0;
  const bindings = { ...env, PUBLIC_MEDIA: { get: async () => { reads++; } } };
  for (const name of ["/private/file.pdf","/assets/models/../secret.glb","/assets/audio/a.js","/assets/audio/%2fsecret.mp3"]) assert.equal(eligible(name), false);
  assert.equal((await ask("/assets/audio/unknown.mp3", {}, bindings)).status, 404);
  assert.equal((await ask(path, {}, bindings, "PUT")).status, 405);
  assert.equal(reads, 0);
});
