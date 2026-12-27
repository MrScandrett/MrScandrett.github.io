// Keeps every project tool's saved work the same on each device signed in to one Google Drive.
//
// A tool (tools.mjs) is one file in Drive holding its saved items, each with a counter and a hash.
// An item is a localStorage key or one database record. Large recordings and pictures are separate
// files named by their contents, so they are sent once. This device remembers what it last agreed
// with Drive (`base`), so it can tell "changed here" from "changed there". When both changed, nothing
// is touched until the student chooses, and the copy not chosen is kept in Drive as an earlier copy.
import * as drive from "./google-drive.mjs";
import { describeDatabases, openExisting, openLike, request } from "../site-move/move-core.mjs";
import { TOOLS, toolForDb, toolForKey } from "./tools.mjs";
import { combine, decide, pack } from "./work.mjs";
import { checkDescriptor, checkedValue, makeBackup, ownsItem, planBackup, readBackup, validShape, MAX_BACKUP_BYTES } from "./backup.mjs";

const PING = "classroomos:drive:ping", PONG = "classroomos:drive:pong";
const codeOf = (err) => (typeof err?.code === "string" ? err.code : err?.name === "QuotaExceededError" ? "space" : "drive");
const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const connection = () => { try { return JSON.parse(localStorage.getItem("classroomos:drive"))?.connection || ""; } catch { return ""; } };

/* ── What this device remembers ─────────────────────── */

const memory = (() => {
  const run = (mode, fn) => new Promise((resolve, reject) => {
    const open = indexedDB.open("classroomos-drive", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("base");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("base", mode);
      const req = fn(tx.objectStore("base"));
      tx.oncomplete = () => { open.result.close(); resolve(req.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); reject(tx.error); };
    };
  });
  return { get: (account) => run("readonly", (s) => s.get(account)), put: (account, base) => run("readwrite", (s) => s.put(base, account)) };
})();

/* ── This device's work ─────────────────────────────── */

const idOf = (db, store, key) => `db|${JSON.stringify([db, store, key])}`;
const addressOf = (id) => { const [db, store, key] = JSON.parse(id.slice(3)); return { db, store, key }; };
const portable = (key) => typeof key === "string" || Number.isFinite(key) || (Array.isArray(key) && key.every(portable));

/** { [toolId]: { items: { id: record }, shapes, stuck } } for the tools asked about, or all of them. */
async function collect(only) {
  const found = {};
  const tool = (t) => (found[t.id] ||= { items: {}, shapes: {}, stuck: 0 });
  const wanted = (t) => t && (!only || only.includes(t.id));
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key === null) continue;
    const t = toolForKey(key), value = localStorage.getItem(key);
    if (wanted(t) && value !== null) tool(t).items[`ls|${key}`] = await pack(value);
  }
  if (only && !TOOLS.some((t) => only.includes(t.id) && t.dbs)) return found;
  for (const shape of await describeDatabases()) {
    const t = toolForDb(shape.name);
    if (!wanted(t)) continue;
    const { stores } = shape;
    tool(t).shapes[shape.name] = { ...shape, stores: stores.map(({ keys, ...store }) => store) };
    const db = await openExisting(shape.name);
    if (!db) continue;
    try {
      for (const store of stores) for (const key of store.keys) {
        if (!portable(key)) { tool(t).stuck++; continue; }
        const value = await request(db.transaction(store.name).objectStore(store.name).get(key));
        if (value === undefined) continue;
        try { tool(t).items[idOf(shape.name, store.name, key)] = await pack(value); } catch { tool(t).stuck++; }
      }
    } finally { db.close(); }
  }
  return found;
}

async function readItem(id) {
  if (id.startsWith("ls|")) { const text = localStorage.getItem(id.slice(3)); return text === null ? null : pack(text); }
  const { db: name, store, key } = addressOf(id);
  const db = await openExisting(name);
  if (!db) return null;
  try {
    if (!db.objectStoreNames.contains(store)) return null;
    const value = await request(db.transaction(store).objectStore(store).get(key));
    return value === undefined ? null : await pack(value);
  } finally { db.close(); }
}
/** `value` undefined deletes the item. */
async function writeItem(id, value, shapes) {
  if (id.startsWith("ls|")) {
    const key = id.slice(3);
    if (value === undefined) localStorage.removeItem(key); else localStorage.setItem(key, String(value));
    return;
  }
  const { db: name, store, key } = addressOf(id);
  const db = value === undefined ? await openExisting(name) : (await openLike(shapes[name])).db;
  if (!db) return;
  try {
    if (!db.objectStoreNames.contains(store)) { if (value === undefined) return; throw new drive.DriveError("version"); }
    const tx = db.transaction(store, "readwrite");
    const box = tx.objectStore(store);
    const done = new Promise((ok, fail) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => fail(new drive.DriveError("space")); });
    if (value === undefined) box.delete(key); else if (box.keyPath === null) box.put(value, key); else box.put(value);
    await done;
  } finally { db.close(); }
}

/** A local backup never replaces an item or upgrades an existing database. IndexedDB.add
 * is atomic even if a tool saves just after the preview was made. */
async function addItem(id, value, shapes) {
  if (id.startsWith("ls|")) {
    const key = id.slice(3);
    if (localStorage.getItem(key) !== null) return false;
    localStorage.setItem(key, String(value));
    return true;
  }
  const { db: name, store, key } = addressOf(id);
  const existing = await openExisting(name);
  const db = existing || (await openLike(shapes[name])).db;
  try {
    if (!db.objectStoreNames.contains(store)) throw new Error("This tool's database has a different shape.");
    const tx = db.transaction(store, "readwrite");
    const box = tx.objectStore(store);
    if (box.keyPath !== null) {
      const field = (path) => path === "" ? value : path.split(".").reduce((v, k) => v?.[k], value);
      const inline = Array.isArray(box.keyPath) ? box.keyPath.map(field) : field(box.keyPath);
      if (indexedDB.cmp(inline, key) !== 0) { tx.abort(); throw new Error("The backup record's key does not match."); }
    }
    return await new Promise((resolve, reject) => {
      let duplicate = false;
      tx.oncomplete = () => resolve(!duplicate);
      tx.onerror = tx.onabort = () => reject(tx.error || new Error("Could not store this item"));
      const req = box.keyPath === null ? box.add(value, key) : box.add(value);
      req.onerror = (event) => {
        if (req.error?.name === "ConstraintError") {
          duplicate = true;
          event.preventDefault();
          event.stopPropagation();
        }
      };
    });
  } finally { db.close(); }
}

/* ── Drive's side ───────────────────────────────────── */

// The files are the student's own, but one could be damaged, so odd entries are dropped.
function cleanFile(raw, toolId) {
  if (raw?.v !== 1 || raw.tool !== toolId || !isObject(raw.items) || !isObject(raw.shapes)) throw new drive.DriveError("damaged");
  const out = { items: {}, shapes: {} };
  for (const [name, shape] of Object.entries(raw.shapes)) {
    if (!validShape(name, shape, toolId)) throw new drive.DriveError("damaged");
    out.shapes[name] = shape;
  }
  for (const [id, r] of Object.entries(raw.items)) {
    if (!ownsItem(id, toolId) || !isObject(r) || !Number.isSafeInteger(r.n) || r.n < 1) throw new drive.DriveError("damaged");
    if (r.d === 1) out.items[id] = { n: r.n, d: 1 };
    else if (typeof r.h === "string" && /^[a-f0-9]{64}$/.test(r.h) && Object.hasOwn(r, "j")) {
      if (id.startsWith("db|")) {
        const { db, store } = addressOf(id);
        if (!out.shapes[db]?.stores.some((s) => s.name === store)) throw new drive.DriveError("damaged");
      }
      out.items[id] = r;
    } else throw new drive.DriveError("damaged");
  }
  return out;
}
const readJson = async (id) => { try { return JSON.parse(await (await drive.readFile(id)).text()); } catch (err) { if (err instanceof SyntaxError) return null; throw err; } };
const jsonBlob = (value) => new Blob([JSON.stringify(value)], { type: "application/json" });
const joinShapes = (a, b) => { const out = { ...a }; for (const [name, s] of Object.entries(b)) if (!out[name] || s.version > out[name].version) out[name] = s; return out; };
const deviceName = () => (/iPhone|iPad|Android|CrOS|Windows|Mac/.exec(navigator.userAgent)?.[0] || "device").replace("CrOS", "Chromebook");

/** Ask other open tabs of this site what they're showing. A tool that is open would save over what arrives. */
function openElsewhere() {
  return new Promise((resolve) => {
    const paths = [];
    const hear = (e) => { if (e.key === PONG && e.newValue) try { paths.push(String(JSON.parse(e.newValue)[0])); } catch { /* not ours */ } };
    addEventListener("storage", hear);
    localStorage.setItem(PING, String(Math.random()));
    setTimeout(() => { removeEventListener("storage", hear); localStorage.removeItem(PING); localStorage.removeItem(PONG); resolve(paths); }, 400);
  });
}

/* ── The engine ─────────────────────────────────────── */

export function createProjects({ account, toolsForPage, root = "/", onChange = () => {} }) {
  let view = {}; // toolId → { here, there, state, copies, stuck }
  let status = "idle", detail = "", at = 0, asking = null;
  let running = Promise.resolve();
  let viewedConnection = "";
  const report = (next, text = "") => { status = next; detail = text; onChange(); };
  const who = () => { const id = account(); if (!id) throw new drive.DriveError("signin"); return id; };
  const load = async (id) => { const base = await memory.get(id); return base?.connection === connection() ? base : null; };
  const reset = () => { view = {}; at = 0; asking = null; viewedConnection = connection(); };
  const ensureView = () => { if (viewedConnection !== connection()) reset(); };

  /** Only what is in this browser: works without an account. */
  async function look() {
    ensureView();
    const local = await collect();
    for (const t of TOOLS) view[t.id] = { there: 0, copies: [], state: "here", ...view[t.id], ...(view[t.id]?.state === "synced" ? { state: "unchecked" } : {}), here: Object.keys(local[t.id]?.items || {}).length, stuck: local[t.id]?.stuck || 0 };
    onChange();
  }

  /** mode "full" goes both ways. "send" only copies this device's changes up; it never changes this device. */
  async function pass({ mode = "full", only = null, choices = {} }) {
    ensureView();
    const me = who(), currentConnection = connection();
    const still = () => { if (account() !== me || connection() !== currentConnection || !drive.token()) throw new drive.DriveError("signin"); };
    still();
    let base = await load(me);
    const local = await collect(only);
    if (!base) {
      if (mode === "send") return;
      const names = TOOLS.filter((t) => Object.keys(local[t.id]?.items || {}).length).map((t) => t.id);
      if (names.length && choices.first === undefined) { asking = names; return; }
      base = { tools: {}, left: {}, at: 0, connection: currentConnection };
      // "Not mine": later edits can still contain the earlier student’s work. Only an explicit choice unlocks it.
      if (choices.first === "leave") for (const id of names) for (const item of Object.keys(local[id].items)) base.left[item] = "*";
      // History changes on every page, so for My Stuff "not mine" lasts until they choose.
      if (choices.first === "leave") base.left["ls|classroomos:memory:v1"] = "*";
      await memory.put(me, base);
    }
    asking = null;
    const leftOut = (item, h) => base.left[item] === h || base.left[item] === "*";
    const last = (id) => (base.tools[id] ||= {});
    if (mode === "send") {
      const changed = only.filter((id) => Object.entries(local[id]?.items || {}).some(([item, r]) => r.h !== last(id)[item]?.h && !leftOut(item, r.h))
        || Object.entries(last(id)).some(([item, b]) => b.h && Object.keys(local[id]?.items || {}).length && !local[id].items[item]));
      if (!changed.length) return;
      only = changed;
    }

    const listing = await drive.listFiles();
    const files = {};
    for (const f of listing.tools) (files[f.appProperties.tool] ||= []).push(f);
    const packs = new Map(listing.packs.map((f) => [f.appProperties.pack, f.id]));
    const tools = TOOLS.filter((t) => (!only || only.includes(t.id)) && (local[t.id] || files[t.id]));
    const cloud = {};
    await Promise.all(tools.map(async (t) => {
      // Concurrent first uploads can create multiple files. Never silently discard a distinct version.
      if ((files[t.id] || []).length > 1) throw new drive.DriveError("duplicates");
      cloud[t.id] = { items: {}, shapes: {} };
      for (const f of files[t.id] || []) { // more than one only if two devices began at the same moment
        const one = cleanFile(await readJson(f.id), t.id);
        for (const [id, r] of Object.entries(one.items)) {
          if (!r.d) {
            try { await checkDescriptor(r); } catch { throw new drive.DriveError("damaged"); }
            if (r.p && !packs.has(r.p)) throw new drive.DriveError("missing");
          }
          cloud[t.id].items[id] = r;
        }
        cloud[t.id].shapes = joinShapes(cloud[t.id].shapes, one.shapes);
      }
    }));
    still();

    const folder = async () => {
      if (!listing.workFolder) {
        listing.folder ||= await drive.makeFolder();
        listing.workFolder = await drive.makeFolder("Projects (do not edit)", "work-folder", listing.folder);
      }
      return listing.workFolder;
    };
    /** The record as Drive keeps it, after making sure its large part is there. */
    const stored = async (r) => {
      const { bytes, ...rest } = r;
      if (r.p && !packs.has(r.p)) packs.set(r.p, await drive.addFile({ folder: await folder(), name: `${r.p.slice(0, 16)}.data`, blob: new Blob([bytes], { type: "application/octet-stream" }), type: "pack", properties: { pack: r.p } }));
      return rest;
    };
    const valueOf = async (r) => {
      if (!r.p) { try { return await checkedValue(r); } catch { throw new drive.DriveError("damaged"); } }
      if (r.bytes) { try { return await checkedValue(r, r.bytes); } catch { throw new drive.DriveError("damaged"); } }
      if (!packs.has(r.p)) throw new drive.DriveError("missing");
      const bytes = new Uint8Array(await (await drive.readFile(packs.get(r.p))).arrayBuffer());
      try { return await checkedValue(r, bytes); } catch { throw new drive.DriveError("damaged"); }
    };
    const keepCopy = async (t, items, shapes, from) => {
      const kept = {};
      for (const [id, r] of Object.entries(items)) if (!r.d) kept[id] = await stored(r);
      if (!Object.keys(kept).length) return;
      const blob = jsonBlob({ v: 1, tool: t.id, from, at: Date.now(), items: Object.fromEntries(Object.entries(kept).map(([id, r]) => [id, { n: 1, ...r }])), shapes });
      const id = await drive.addFile({ folder: await folder(), name: `${t.name} (earlier copy).json`, blob, type: "copy", properties: { tool: t.id, from } });
      listing.copies.push({ id, createdTime: new Date().toISOString(), appProperties: { tool: t.id, from } });
    };

    let open = null;
    const problems = [];
    for (const t of tools) {
      const here = local[t.id] || { items: {}, shapes: {}, stuck: 0 };
      const there = cloud[t.id];
      const agreed = last(t.id);
      // Everything gone at once means the browser was cleared, or a database wouldn't open: not a decision to delete.
      const cleared = !Object.keys(here.items).length;
      const goneDbs = new Set(Object.keys(agreed).filter((id) => id.startsWith("db|")).map((id) => addressOf(id).db).filter((name) => !here.shapes[name]));
      // Likewise a file missing from Drive was tidied away by hand: put it back rather than empty this device.
      const fileGone = !files[t.id];
      const plan = { bring: [], send: [], clash: [], left: [] };
      const next = {};
      const foreign = new Set(); // someone else's work, being replaced: don't copy it into this Drive
      for (const id of new Set([...Object.keys(here.items), ...Object.keys(there.items), ...Object.keys(agreed)])) {
        const mine = here.items[id], theirs = there.items[id];
        let was = agreed[id];
        // Failed to serialize a record? Never infer a deletion from a partial scan.
        if (!mine && id.startsWith("db|") && here.stuck) continue;
        if (!mine && was?.h && (cleared || (id.startsWith("db|") && goneDbs.has(addressOf(id).db)))) was = undefined;
        if (fileGone) was = undefined;
        if (mine && leftOut(id, mine.h)) {
          const replace = choices[t.id] === "drive" && theirs && !theirs.d;
          if (!replace && choices[t.id] !== "here") { plan.left.push(id); continue; }
          if (replace) { foreign.add(id); plan.bring.push(id); continue; }
          delete base.left[id];
        }
        const move = decide(mine?.h ?? null, theirs, was);
        if (move === "same") { if (mine || theirs) next[id] = { n: theirs?.n || was?.n || 0, h: mine?.h ?? null }; } else plan[move].push(id);
      }

      // Small records that can simply be combined.
      if (mode === "full") for (const id of [...plan.clash]) {
        if (!id.startsWith("ls|")) continue;
        const key = id.slice(3);
        const incoming = await valueOf(there.items[id]);
        still();
        let text = null;
        if (key === "classroomos:memory:v1" && window.ClassroomOSMemory) {
          const result = window.ClassroomOSMemory.importBackup(JSON.stringify({ format: "classroomos-my-stuff", v: 1, memory: JSON.parse(incoming), books: {} }));
          if (result.ok) text = localStorage.getItem(key);
        } else {
          text = combine(key, here.items[id].j, incoming);
          if (text !== null) localStorage.setItem(key, text);
        }
        if (text === null) continue;
        here.items[id] = await pack(text);
        plan.clash.splice(plan.clash.indexOf(id), 1);
        plan.send.push(id);
      }

      let state = plan.left.length ? "left" : "synced";
      const choice = choices[t.id];
      if (plan.clash.length && !choice) state = "clash";
      try {
        if (mode === "full" && choice && plan.clash.length) {
          report("working", `Keeping a copy of ${t.name}…`);
          const losing = choice === "drive" ? here : there;
          await keepCopy(t, Object.fromEntries(Object.entries(losing.items).filter(([id]) => !foreign.has(id) && !plan.left.includes(id))), losing.shapes, choice === "drive" ? deviceName() : "Drive");
          plan[choice === "drive" ? "bring" : "send"].push(...plan.clash);
          plan.clash = [];
        }

        if (mode === "full" && plan.bring.length) {
          open ||= await openElsewhere();
          still();
          if (open.some((path) => toolsForPage(path.replace(root, "")).includes(t.id))) state = "open";
          else {
            report("working", `Bringing ${t.name} here…`);
            for (const id of plan.bring) {
              const theirs = there.items[id];
              const value = theirs && !theirs.d ? await valueOf(theirs) : undefined;
              still();
              // Downloading takes a while: if the student changed it meanwhile, leave it for the next sync.
              const now = await readItem(id);
              if ((now?.h ?? null) !== (here.items[id]?.h ?? null)) continue;
              await writeItem(id, value, joinShapes(there.shapes, here.shapes));
              if (foreign.has(id)) delete base.left[id];
              if (value === undefined) delete here.items[id]; else here.items[id] = theirs;
              next[id] = { n: theirs?.n || 0, h: value === undefined ? null : theirs.h };
              if (id === "ls|classroomos:memory:v1") dispatchEvent(new StorageEvent("storage", { key: "classroomos:memory:v1" }));
            }
          }
        }

        if (plan.send.length) {
          report("working", `Saving ${t.name} to your Drive…`);
          const items = { ...there.items };
          for (const id of plan.send) {
            const n = Math.max(there.items[id]?.n || 0, agreed[id]?.n || 0) + 1;
            const mine = here.items[id];
            items[id] = mine ? { n, ...await stored(mine) } : { n, d: 1 };
            next[id] = { n, h: mine?.h ?? null };
          }
          still();
          const blob = jsonBlob({ v: 1, tool: t.id, items, shapes: joinShapes(there.shapes, here.shapes) });
          const file = files[t.id]?.[0];
          if (file) {
            if (await drive.contentsOf(file.id) !== file.md5Checksum) throw new drive.DriveError("again");
            await drive.replaceFile(file.id, blob);
          } else await drive.addFile({ folder: await folder(), name: `${t.name}.json`, blob, type: "tool", properties: { tool: t.id } });
          there.items = items;
        }
      } catch (err) {
        if (["signin", "offline", "again"].includes(err.code)) throw err;
        console.warn("[drive]", t.id, err);
        problems.push(codeOf(err));
        state = "trouble";
        // Work that did arrive is remembered; work that didn't get sent must be tried again.
        for (const id of plan.send) delete next[id];
      }
      // Anything not settled keeps its old memory, so the next sync sees the same question.
      base.tools[t.id] = { ...agreed, ...next };
      await memory.put(me, base);
      view[t.id] = {
        here: Object.keys(here.items).length, there: Object.values(there.items).filter((r) => !r.d).length, stuck: here.stuck, state,
        copies: listing.copies.filter((f) => f.appProperties.tool === t.id).sort((a, b) => (a.createdTime < b.createdTime ? 1 : -1)).map((f) => ({ id: f.id, at: Date.parse(f.createdTime), from: f.appProperties.from || "" })),
      };
    }

    if (mode === "full" && !only) {
      for (const t of TOOLS) if (!tools.includes(t)) view[t.id] = { here: 0, there: 0, copies: [], state: "synced", stuck: 0 };
      // Keep recovery files and binary parts until a user deliberately removes them in Drive.
      // A slower device may still reference an upload that another device has not seen yet.
    }
    base.at = Date.now();
    at = base.at;
    still();
    await memory.put(me, base);
    if (problems.length) throw new drive.DriveError(problems[0]);
  }

  /** Resolves true when it finished. Never rejects; see `status`. Runs one at a time, across tabs too. */
  function run(options = {}) {
    running = running.then(async () => {
      if (!account() || !drive.token()) { report("signin"); return false; }
      report("working", "Checking your projects…");
      const work = async () => {
        for (let tries = 0; ; tries++) {
          try { return await pass(options); } catch (err) { if (err.code !== "again" || tries >= 3) throw err; }
        }
      };
      try {
        await (navigator.locks ? navigator.locks.request("classroomos-drive-projects", work) : work());
        report("idle");
        return true;
      } catch (err) {
        if (!err.code) console.warn("[drive]", err);
        report(codeOf(err));
        return false;
      }
    });
    return running;
  }

  return {
    get view() { return view; }, get status() { return status; }, get detail() { return detail; }, get at() { return at; }, get asking() { return asking; },
    look, run, reset,
    async exportBackup(selected = "all") {
      const snapshot = await collect(selected === "all" ? null : [selected]);
      const backup = makeBackup(snapshot, selected);
      const blob = jsonBlob(backup);
      if (blob.size > MAX_BACKUP_BYTES) throw new Error("This backup is too large. Export one workspace at a time.");
      return { blob, count: Object.values(backup.tools).reduce((n, group) => n + Object.keys(group.items).length, 0), skipped: backup.skipped };
    },
    async previewBackup(file) {
      if (file.size > MAX_BACKUP_BYTES) throw new Error("This backup is too large. Export one workspace at a time.");
      const backup = await readBackup(await file.text());
      return { backup, plan: planBackup(backup, await collect()) };
    },
    async restoreBackup(backup) {
      if (account() || connection()) throw new Error("Turn off Google Drive sync before restoring a local backup.");
      const open = await openElsewhere();
      const result = { added: 0, same: 0, conflicts: 0, open: 0, failed: 0 };
      for (const [toolId, group] of Object.entries(backup.tools)) {
        if (open.some((path) => toolsForPage(path.replace(root, "")).includes(toolId))) { result.open += Object.keys(group.items).length; continue; }
        for (const [id, incoming] of Object.entries(group.items)) {
          if (account() || connection()) throw new Error("Sync was turned on. Stop and review the restored work.");
          try {
            const current = await readItem(id);
            if (current) { result[current.h === incoming.hash ? "same" : "conflicts"]++; continue; }
            if (await addItem(id, incoming.value, group.shapes)) result.added++;
            else result.conflicts++;
          } catch { result.failed++; }
        }
      }
      await look();
      return result;
    },
    /** First time on a device that already has work: is it this student's? "mine" or "leave". */
    first: (answer) => run({ choices: { first: answer } }),
    /** Both sides changed: keep "here" or "drive". The other becomes an earlier copy. */
    choose: (toolId, side) => run({ choices: { [toolId]: side } }),
    async previewCopy(toolId, copyId) {
      const me = who(), connected = connection();
      const check = () => {
        if (!connected || account() !== me || connection() !== connected || !drive.token()) throw new drive.DriveError("signin");
      };
      check();
      const listing = await drive.listFiles();
      const file = listing.copies.find(f => f.id === copyId && f.appProperties.tool === toolId);
      if (!file) throw new drive.DriveError("missing");
      check();
      const group = cleanFile(await readJson(copyId), toolId);
      const packs = new Map(listing.packs.map(f => [f.appProperties.pack, f.id]));
      const sites = [];
      let size = 0;
      for (const [id, record] of Object.entries(group.items)) {
        check();
        if (record.d) throw new drive.DriveError("damaged");
        if (record.p) {
          if (!packs.has(record.p)) throw new drive.DriveError("missing");
          const blob = await drive.readFile(packs.get(record.p));
          size += blob.size;
          if (size > MAX_BACKUP_BYTES) throw new Error("Too large");
          record.bytes = new Uint8Array(await blob.arrayBuffer());
        }
        const value = await checkedValue(record, record.bytes);
        if (toolId === "web-studio" && id.startsWith("db|") && addressOf(id).store === "projects") sites.push(value);
      }
      check();
      const backup = jsonBlob(makeBackup({ [toolId]: group }, toolId, Date.parse(file.createdTime)));
      return { sites, total: Object.keys(group.items).length, backup: backup.size <= MAX_BACKUP_BYTES ? backup : null, check };
    },
    /** Put an earlier copy back. What is here now becomes an earlier copy first, so this can be undone. */
    async restore(toolId, copyId) {
      if (!(await run({ only: [toolId] })) || view[toolId]?.state !== "synced") return false;
      const me = who(), connected = connection();
      try {
        const listing = await drive.listFiles();
        if (!listing.copies.some((f) => f.id === copyId && f.appProperties.tool === toolId)) throw new drive.DriveError("missing");
        const copy = await readJson(copyId);
        const { items, shapes } = cleanFile(copy, toolId);
        if (!Object.keys(items).length) throw new drive.DriveError("damaged");
        const open = await openElsewhere();
        if (open.some((path) => toolsForPage(path.replace(root, "")).includes(toolId))) throw new drive.DriveError("open");
        const tool = TOOLS.find((t) => t.id === toolId);
        const packs = new Map(listing.packs.map((f) => [f.appProperties.pack, f.id]));
        const values = {};
        for (const [id, r] of Object.entries(items)) {
          if (r.p && !packs.has(r.p)) throw new drive.DriveError("missing");
          const bytes = r.p ? new Uint8Array(await (await drive.readFile(packs.get(r.p))).arrayBuffer()) : undefined;
          try { values[id] = await checkedValue(r, bytes); } catch { throw new drive.DriveError("damaged"); }
        }
        // Everything here was just synced, so its large parts are already in Drive.
        const now = (await collect([toolId]))[toolId];
        const baseline = await load(me);
        if (!baseline || Object.entries(now?.items || {}).some(([id, r]) => baseline.tools[toolId]?.[id]?.h !== r.h)) throw new drive.DriveError("again");
        if (now) {
          const kept = Object.fromEntries(Object.entries(now.items).map(([id, { bytes, ...r }]) => [id, { n: 1, ...r }]));
          await drive.addFile({ folder: listing.workFolder, name: `${tool.name} (earlier copy).json`, type: "copy", properties: { tool: toolId, from: deviceName() },
            blob: jsonBlob({ v: 1, tool: toolId, from: deviceName(), at: Date.now(), items: kept, shapes: now.shapes }) });
        }
        for (const [id, value] of Object.entries(values)) {
          if (account() !== me || connection() !== connected || !drive.token()) throw new drive.DriveError("signin");
          if (((await readItem(id))?.h ?? null) !== (now?.items[id]?.h ?? null)) throw new drive.DriveError("again");
          await writeItem(id, value, shapes);
        }
      } catch (err) { report(codeOf(err)); return false; }
      return run();
    },
    /** For a shared computer: take away the work that is safely in Drive, and nothing else. */
    async clearDevice() {
      if (!(await run()) || asking) return false;
      const me = who(), connected = connection(), base = await load(me);
      if (!base || Object.values(view).some((v) => ["clash", "open", "trouble"].includes(v.state))) return false;
      if ((await openElsewhere()).some((path) => toolsForPage(path.replace(root, "")).length)) { report("open"); return false; }
      const local = await collect();
      try {
        // Prove the actual remote records and binary attachments are intact before deleting anything.
        // A remembered local hash alone is not a backup.
        const listing = await drive.listFiles(), packs = new Map(listing.packs.map((f) => [f.appProperties.pack, f.id]));
        const verified = [];
        const still = () => { if (account() !== me || connection() !== connected || !drive.token()) throw new drive.DriveError("signin"); };
        for (const [toolId, { items, shapes }] of Object.entries(local)) {
          if (view[toolId]?.state !== "synced") continue;
          const candidates = Object.entries(items).filter(([id, r]) => base.tools[toolId]?.[id]?.h === r.h);
          if (!candidates.length) continue;
          const files = listing.tools.filter((f) => f.appProperties.tool === toolId);
          if (files.length !== 1) throw new drive.DriveError("again");
          const remote = cleanFile(await readJson(files[0].id), toolId);
          for (const [id, r] of candidates) {
            const current = remote.items[id];
            if (!current || current.d || current.h !== r.h) throw new drive.DriveError("again");
            const bytes = current.p && packs.has(current.p) ? new Uint8Array(await (await drive.readFile(packs.get(current.p))).arrayBuffer()) : undefined;
            try { await checkedValue(current, bytes); } catch { throw new drive.DriveError("damaged"); }
            verified.push({ toolId, id, hash: r.h, shapes });
          }
          if (await drive.contentsOf(files[0].id) !== files[0].md5Checksum) throw new drive.DriveError("again");
        }
        still();
        if ((await openElsewhere()).some((path) => toolsForPage(path.replace(root, "")).length)) throw new drive.DriveError("open");
        for (const { toolId, id, hash, shapes } of verified) {
          still();
          if ((await readItem(id))?.h !== hash) continue;
          await writeItem(id, undefined, shapes);
          delete base.tools[toolId][id];
        }
        await memory.put(me, base);
        return true;
      } catch (err) { report(codeOf(err)); return false; }
    },
  };
}
