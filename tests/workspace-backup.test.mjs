import test from "node:test";
import assert from "node:assert/strict";
import { checkedValue, idOf, makeBackup, ownsItem, planBackup, readBackup } from "../assets/js/drive-sync/backup.mjs";
import { pack } from "../assets/js/drive-sync/work.mjs";
import { toolForKey } from "../assets/js/drive-sync/tools.mjs";

const db = "classroomos-music-lab-daw";
const shape = { name: db, version: 1, stores: [{ name: "kv", keyPath: null, autoIncrement: false, indexes: [] }] };
const songId = idOf(db, "kv", "song");
const tuneId = "ls|fakebook:v1";
async function fixture() {
  const track = new Int16Array(100_000).fill(42);
  const local = {
    "music-lab": { items: { [songId]: await pack({ title: "Original student recording", track }) }, shapes: { [db]: shape }, stuck: 1 },
    "fake-book": { items: { [tuneId]: await pack('{"arrangement":"draft"}') }, shapes: {}, stuck: 0 },
  };
  return { local, track, file: makeBackup(local, "all", 100) };
}
const parse = (backup) => readBackup(JSON.stringify(backup));

test("portable workspace backup round trips text and media bytes, without credentials or an account", async () => {
  const { local, track, file } = await fixture();
  assert.equal(file.skipped, 1);
  assert.equal(file.created, 100);
  assert.ok(file.tools["music-lab"].items[songId].b);
  assert.ok(!file.tools["music-lab"].items[songId].bytes);
  const restored = await parse(file);
  assert.deepEqual(restored.tools["music-lab"].items[songId].value.track, track);
  assert.equal(restored.tools["fake-book"].items[tuneId].value, '{"arrangement":"draft"}');
  assert.deepEqual(planBackup(restored, local)["music-lab"].same, [songId]);
  const selected = makeBackup(local, "fake-book");
  assert.deepEqual(Object.keys(selected.tools), ["fake-book"]);
  assert.equal(selected.skipped, 0);
});

test("restoration preview adds missing items, identifies identical items, and preserves newer local work", async () => {
  const { local, file } = await fixture();
  const restored = await parse(file);
  const altered = { "fake-book": { items: { [tuneId]: await pack('{"arrangement":"newer"}') } } };
  const plan = planBackup(restored, altered);
  assert.deepEqual(plan["fake-book"], { add: [], same: [], conflict: [tuneId] });
  assert.deepEqual(plan["music-lab"].add, [songId]);
  assert.deepEqual(planBackup(restored, local)["fake-book"].same, [tuneId]);
});

test("an edited hash, payload, attachment, wrong tool or unknown storage key is rejected", async () => {
  const { file } = await fixture();
  let bad = structuredClone(file);
  bad.tools["fake-book"].items[tuneId].j = "different";
  await assert.rejects(parse(bad), /Damaged workspace record/);
  bad = structuredClone(file);
  bad.tools["music-lab"].items[songId].b = "AAAA";
  await assert.rejects(parse(bad), /Damaged binary attachment/);
  bad = structuredClone(file);
  bad.tools["fake-book"].items["ls|classroomos:drive:token"] = bad.tools["fake-book"].items[tuneId];
  await assert.rejects(parse(bad), /outside its workspace/);
  bad = structuredClone(file);
  bad.tools["music-lab"].shapes[db].version = 100000000;
  await assert.rejects(parse(bad), /invalid database description/);
  bad = structuredClone(file);
  delete bad.tools["music-lab"].shapes[db];
  await assert.rejects(parse(bad), /missing a database description/);
  assert.equal(ownsItem(songId, "web-studio"), false);
  assert.equal(ownsItem("ls|classroomos-theme", "lessons"), false);
  for (const key of ["classroomos:workshop:api-key", "classroomos:lesson:password", "classroomos:auth-token", "classroomos:drive"]) assert.equal(toolForKey(key), null);
});

test("both inline and external Drive records verify their content before unpacking", async () => {
  const small = await pack(new Uint8Array([1, 2, 3]));
  assert.deepEqual(await checkedValue(small), new Uint8Array([1, 2, 3]));
  await assert.rejects(checkedValue({ ...small, b: "AQIE" }), /Damaged workspace record/);
  const large = await pack(new Uint8Array(100000).fill(4));
  assert.deepEqual(await checkedValue(large, large.bytes), new Uint8Array(100000).fill(4));
  await assert.rejects(checkedValue(large), /Missing binary attachment/);
  await assert.rejects(checkedValue(large, new Uint8Array(100000)), /Damaged binary attachment/);
});
