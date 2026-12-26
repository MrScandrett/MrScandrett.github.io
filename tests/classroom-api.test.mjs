import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../workers/site/worker.js";
import { publicCatalog, routeCatalog, SOURCES } from "../assets/js/classroom-api/catalog.mjs";
import { createClassroomApi, ClassroomApiError } from "../assets/js/classroom-api/client.mjs";
import { serveApi } from "../workers/site/api.mjs";

const sources = Object.fromEntries(Object.entries(SOURCES).map(([kind, file]) =>
  [kind, JSON.parse(readFileSync(new URL("../" + file, import.meta.url), "utf8"))]));
const catalogs = Object.fromEntries(Object.entries(sources).map(([kind, data]) => [kind, publicCatalog(kind, data)]));
const origin = "https://mrscandrett.fun";
const record = ({ id = "lesson", status = "live", ...extra } = {}) => ({ id, title: "A lesson", status, primaryModule: "Music", url: "lessons/lesson.html", ...extra });
const calls = [];
const env = { ASSETS: { async fetch(request) {
  calls.push(request);
  const kind = Object.keys(SOURCES).find(key => "/" + SOURCES[key] === new URL(request.url).pathname);
  return kind ? Response.json(sources[kind]) : new Response("not found", { status: 404 });
} } };
const ask = (path, init, bindings = env) => worker.fetch(new Request(origin + path, init), bindings);
const json = async (path, init) => (await ask(path, init)).json();

test("every live lesson and generated app is representable; internal lessons and student metadata are excluded", () => {
  assert.equal(catalogs.lessons.length, sources.lessons.lessons.filter(x => x.status === "live").length);
  assert.equal(catalogs.projects.length, sources.projects.length);
  for (const row of catalogs.projects) {
    assert.deepEqual(Object.keys(row).sort(), ["category", "slug", "tags", "tech", "title", "url"]);
    assert.equal(row.url, "apps/" + row.slug + "/");
  }
  assert.deepEqual(publicCatalog("lessons", { lessons: [record({ secret: "private" }), record({ id: "draft", status: "internal" })] }).map(x => x.id), ["lesson"]);
  assert.throws(() => publicCatalog("lessons", { lessons: [record({ url: "https://external.example" })] }));
  assert.throws(() => publicCatalog("lessons", { lessons: [record(), record()] }));
  assert.throws(() => publicCatalog("projects", [{ slug: "x", name: "x", url: "./apps/../" }]));
});

test("discovery, health, HEAD, redirects and errors have a versioned JSON contract", async () => {
  const root = await json("/api");
  assert.equal(root.apiVersion, "v1");
  assert.equal(root.data.endpoints.length, 6);
  assert.deepEqual((await json("/api/v1/health")).data, { status: "ok", access: "read-only" });
  const res = await ask("/api/v1/health", { method: "HEAD" });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "");
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  const redirect = await worker.fetch(new Request("http://mrscandrett.fun/api/v1/lessons?limit=1"), env);
  assert.equal(redirect.headers.get("Location"), origin + "/api/v1/lessons?limit=1");
  for (const path of ["/api/v2/lessons", "/api/files", "/api/v1/private", "/api/v1/lessons/nonexistent", "/api/v1/lessons/life-sciences%2Fanimalia%2Fexplorer"]) {
    const missing = await ask(path);
    assert.equal(missing.status, 404, path);
    assert.equal((await missing.json()).error.code, "not_found", path);
  }
  for (const method of ["POST", "PUT", "DELETE", "OPTIONS"]) {
    const denied = await ask("/api/v1/lessons", { method });
    assert.equal(denied.status, 405);
    assert.equal(denied.headers.get("Allow"), "GET, HEAD");
    assert.equal(denied.headers.get("Access-Control-Allow-Origin"), null);
    assert.equal((await denied.json()).error.code, "method_not_allowed");
  }
});

test("pagination, grade, module and whole-word/prefix search work against real curriculum", async () => {
  const a = await json("/api/v1/lessons?limit=2&offset=0");
  const b = await json("/api/v1/lessons?limit=2&offset=2");
  assert.deepEqual(a.meta, { total: catalogs.lessons.length, offset: 0, limit: 2, nextOffset: 2 });
  assert.equal(a.data.length, 2);
  assert.notEqual(a.data[1].id, b.data[0].id);
  const tail = await json("/api/v1/lessons?limit=100&offset=10000");
  assert.deepEqual(tail.data, []);
  assert.equal(tail.meta.nextOffset, null);
  const music = await json("/api/v1/lessons?module=Music&grade=6-8&q=chord&limit=100");
  assert.ok(music.data.length > 0);
  assert.ok(music.data.every(x => x.grades.includes("6-8") && [x.primaryModule, ...x.alsoAppearsIn].includes("Music")));
  const modules = (await json("/api/v1/modules")).data;
  assert.equal(modules.find(x => x.name === "Music").lessonCount,
    catalogs.lessons.filter(x => [x.primaryModule, ...x.alsoAppearsIn].includes("Music")).length);
  const full = await json("/api/v1/lessons/life-sciences%2Fanimalia");
  assert.equal(full.data.id, "life-sciences/animalia");
  const projects = await json("/api/v1/projects?limit=100");
  assert.equal(projects.meta.total, catalogs.projects.length);
  const p = projects.data[0];
  assert.deepEqual((await json("/api/v1/projects/" + p.slug)).data, p);
});

test("invalid queries do not read catalogs; no arbitrary asset fetch or credential forwarding", async () => {
  const never = async () => { assert.fail("Invalid query read assets"); };
  for (const suffix of ["?limit=0", "?limit=101", "?offset=-1", "?offset=10001", "?grade=K", "?limit=1&limit=2", "?file=../../.env", "?q=" + "a".repeat(161)]) {
    const result = await routeCatalog(new URL(origin + "/api/v1/lessons" + suffix), "GET", never);
    assert.equal(result.status, 400, suffix);
  }
  const freshCalls = [];
  const fresh = { ASSETS: { async fetch(request) { freshCalls.push(request); return Response.json(sources.lessons); } } };
  const response = await ask("/api/v1/lessons?q=robot&limit=1", {
    headers: { Authorization: "Bearer private", Cookie: "secret=private" },
  }, fresh);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Robots-Tag"), "noindex");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(response.headers.get("Cache-Control"), "public, max-age=60");
  assert.equal(freshCalls.length, 1);
  assert.equal(freshCalls[0].url, origin + "/" + SOURCES.lessons);
  assert.equal(freshCalls[0].headers.get("Authorization"), null);
  assert.equal(freshCalls[0].headers.get("Cookie"), null);
});

test("unavailable or malformed source returns generic retryable 503, never exposes internals", async () => {
  let tries = 0;
  const broken = { ASSETS: { async fetch() {
    if (++tries === 1) throw new Error("secret internal storage location");
    return Response.json(sources.lessons);
  } } };
  const first = await ask("/api/v1/lessons?limit=1", {}, broken);
  assert.equal(first.status, 503);
  assert.equal(first.headers.get("Cache-Control"), "no-store");
  assert.doesNotMatch(await first.text(), /secret internal/);
  assert.equal((await ask("/api/v1/lessons?limit=1", {}, broken)).status, 200);
  const malformed = await serveApi(new Request(origin + "/api/v1/projects"), async () => publicCatalog("projects", {}));
  assert.equal(malformed.status, 503);
});

test("browser client uses API when available and an equivalent static fallback otherwise", async () => {
  const api = createClassroomApi({ base: origin + "/", fetcher: (url, init) => worker.fetch(new Request(url, init), env) });
  const fetched = [];
  const fallback = createClassroomApi({ base: origin + "/repo/", fetcher: async (url, init) => {
    fetched.push(url.pathname);
    assert.equal(init.credentials, "omit");
    const kind = Object.keys(SOURCES).find(key => "/repo/" + SOURCES[key] === url.pathname);
    return kind ? Response.json(sources[kind]) : new Response("static 404", { status: 404 });
  } });
  const query = { q: "robot", grade: "6-8", limit: 3 };
  const [live, offline] = await Promise.all([api.lessons(query), fallback.lessons(query)]);
  assert.equal(live.source, "api");
  assert.equal(offline.source, "static");
  assert.deepEqual(live.data, offline.data);
  assert.deepEqual(live.meta, offline.meta);
  assert.equal((await fallback.lesson("life-sciences/animalia")).data.id, "life-sciences/animalia");
  assert.equal(fetched.filter(x => x.endsWith(SOURCES.lessons)).length, 1);
  assert.equal((await fallback.health()).data.status, "fallback");
  await assert.rejects(() => api.lessons({ limit: 500 }), err => err instanceof ClassroomApiError && err.status === 400);
  await assert.rejects(() => fallback.lesson("non-existent"), err => err.status === 404);
});
