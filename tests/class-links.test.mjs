import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../workers/site/worker.js";
import { validateQueue } from "../workers/site/class-links.mjs";

const db = new DatabaseSync(":memory:");
db.exec(readFileSync("workers/site/migrations/0001_class_links.sql", "utf8"));
db.exec(readFileSync("workers/site/migrations/0002_schedule.sql", "utf8"));
const save = db.prepare("INSERT INTO class_links(slug,title,lessons,published,expires_at) VALUES(?,?,?,?,?)");
const ids = ["robot-movement","robot-sensors"];
const live = new Set(ids);
const env = {
  CLASS_LINKS: { prepare: sql => ({ bind: (...args) => ({ first: () => db.prepare(sql).get(...args) }) }) },
  ASSETS: { fetch: () => Response.json(JSON.parse(readFileSync("data/lessons.json","utf8"))) }
};
const ask = (slug, method="GET", bindings=env) => worker.fetch(new Request("https://mrscandrett.fun/class/"+slug,{method}),bindings);
test("teacher links preserve order, escape title and ignore query overrides", async () => {
  save.run("robots","Move & sense",JSON.stringify(ids),1,null);
  const res = await ask("robots?queue=other");
  assert.equal(res.status,302);
  assert.equal(res.headers.get("cache-control"),"no-store");
  const dest = new URL(res.headers.get("location"),"https://mrscandrett.fun");
  assert.equal(dest.origin+dest.pathname,"https://mrscandrett.fun/index.html");
  assert.equal(dest.searchParams.get("queue"),ids.join(","));
  assert.equal(dest.searchParams.get("qtitle"),"Move & sense");
  assert.equal((await ask("robots","POST")).status,405);
  db.exec("UPDATE class_links SET published=0 WHERE slug='robots'");
  assert.equal((await ask("robots")).status,404);
});
test("a retired lesson is skipped, and the rest of the class still opens", async () => {
  save.run("mixed","Mixed",JSON.stringify([ids[0],"retired-lesson",ids[1]]),1,null);
  save.run("all-gone","Gone",'["retired-lesson"]',1,null);
  const dest = new URL((await ask("mixed")).headers.get("location"),"https://mrscandrett.fun");
  assert.equal(dest.searchParams.get("queue"),ids.join(","));
  assert.equal((await ask("all-gone")).status,404);
});
test("expired, malformed, unknown and internal links fail closed", async () => {
  save.run("old","Old",JSON.stringify(ids),1,100);
  save.run("internal","Hidden",'["life-sciences/animalia/explorer"]',1,null);
  for(const slug of ["old","internal","missing","a/b","%27"]) assert.equal((await ask(slug)).status,404);
  assert.equal((await ask("missing","HEAD",{...env, CLASS_LINKS:{}})).status,503);
  assert.throws(()=>save.run("empty","Empty","[]",1,null));
  assert.equal(validateQueue("Test",ids,live),true);
  for(const items of [[],[ids[0],ids[0]],["build"],Array(13).fill(ids[0])]) assert.equal(validateQueue("Test",items,live),false);
});
