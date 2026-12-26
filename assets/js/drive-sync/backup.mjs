// Local-only project backups: no Google API, identity, settings or browser permissions.
// The same packed record format is used by Drive, including typed arrays and binary attachments.
import { TOOLS, toolForDb, toolForKey } from "./tools.mjs";
import { fromBase64, sha, toBase64, unpack } from "./work.mjs";

export const FORMAT = "classroomos-workspace";
export const MAX_BACKUP_BYTES = 96 * 1024 * 1024;
const object = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const hash = (value) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const portableKey = (key) => typeof key === "string" || Number.isFinite(key) || (Array.isArray(key) && key.every(portableKey));
const keyPath = (value) => value === null || typeof value === "string" || (Array.isArray(value) && value.every((v) => typeof v === "string"));
export const idOf = (db, store, key) => `db|${JSON.stringify([db, store, key])}`;

/** Only items explicitly owned by the same registered tool can come back into the browser. */
export function ownsItem(id, toolId) {
  if (typeof id !== "string") return false;
  if (id.startsWith("ls|")) return toolForKey(id.slice(3))?.id === toolId;
  if (!id.startsWith("db|")) return false;
  try {
    const [db, store, key] = JSON.parse(id.slice(3));
    return typeof store === "string" && portableKey(key) && id === idOf(db, store, key) && toolForDb(db)?.id === toolId;
  } catch { return false; }
}
export function validShape(name, shape, toolId) {
  if (toolForDb(name)?.id !== toolId || !object(shape) || shape.name !== name ||
      !Number.isSafeInteger(shape.version) || shape.version < 1 || shape.version > 1024 || !Array.isArray(shape.stores) || shape.stores.length > 128 ||
      new Set(shape.stores.map((store) => store?.name)).size !== shape.stores.length) return false;
  return shape.stores.every((store) => object(store) && typeof store.name === "string" &&
    keyPath(store.keyPath) && typeof store.autoIncrement === "boolean" && Array.isArray(store.indexes) &&
    store.indexes.every((i) => object(i) && typeof i.name === "string" && keyPath(i.keyPath) && i.keyPath !== null &&
      typeof i.unique === "boolean" && typeof i.multiEntry === "boolean"));
}

/** Check the metadata digest without downloading a large external binary part. */
export async function checkDescriptor(record) {
  if (!object(record) || !hash(record.h) || !Object.hasOwn(record, "j")) throw new Error("Damaged workspace record");
  if (record.p !== undefined && !hash(record.p)) throw new Error("Damaged binary attachment");
  if (record.b !== undefined && typeof record.b !== "string") throw new Error("Damaged binary attachment");
  const inline = record.b ? fromBase64(record.b) : undefined;
  const binaryHash = record.p || (inline?.length ? await sha(inline) : "");
  if (await sha(JSON.stringify(record.j) + binaryHash) !== record.h) throw new Error("Damaged workspace record");
  return inline;
}

/** Verify the content hash before passing an imported or downloaded record to a tool. */
export async function checkedValue(record, bytes) {
  const inline = await checkDescriptor(record);
  bytes ??= inline;
  if (record.p && !bytes) throw new Error("Missing binary attachment");
  if (record.p && await sha(bytes) !== record.p) throw new Error("Damaged binary attachment");
  return unpack(record, bytes);
}

/** Convert the browser snapshot to a portable JSON document. Large binary attachments travel inline. */
export function makeBackup(snapshot, selected = "all", now = Date.now()) {
  const tools = {};
  let skipped = 0;
  for (const tool of TOOLS) {
    if (selected !== "all" && selected !== tool.id) continue;
    const local = snapshot[tool.id];
    if (!local) continue;
    skipped += local.stuck || 0;
    const items = Object.fromEntries(Object.entries(local.items).map(([id, { bytes, ...record }]) =>
      [id, bytes ? { ...record, b: toBase64(bytes) } : record]));
    if (Object.keys(items).length) tools[tool.id] = { items, shapes: local.shapes };
  }
  return { format: FORMAT, v: 1, created: now, tools, skipped };
}

export async function readBackup(text) {
  if (typeof text !== "string" || text.length > MAX_BACKUP_BYTES) throw new Error("This backup is too large. Export one workspace at a time.");
  let backup;
  try { backup = JSON.parse(text); } catch { throw new Error("This isn't a ClassroomOS workspace backup."); }
  if (backup?.format !== FORMAT || backup.v !== 1 || !object(backup.tools)) throw new Error("This isn't a supported ClassroomOS workspace backup.");
  const tools = {};
  for (const [toolId, group] of Object.entries(backup.tools)) {
    if (!TOOLS.some((t) => t.id === toolId) || !object(group?.items) || !object(group?.shapes)) throw new Error("This backup contains an unknown workspace.");
    const shapes = {};
    for (const [name, shape] of Object.entries(group.shapes)) {
      if (!validShape(name, shape, toolId)) throw new Error("This backup contains an invalid database description.");
      shapes[name] = shape;
    }
    const items = {};
    for (const [id, record] of Object.entries(group.items)) {
      if (!ownsItem(id, toolId)) throw new Error("This backup contains settings or an item outside its workspace.");
      if (id.startsWith("db|")) {
        const [db, store] = JSON.parse(id.slice(3));
        if (!shapes[db]?.stores.some((s) => s.name === store)) throw new Error("This backup is missing a database description.");
      }
      const value = await checkedValue(record);
      if (id.startsWith("ls|") && typeof value !== "string") throw new Error("Invalid saved text in this backup.");
      items[id] = { hash: record.h, value };
    }
    tools[toolId] = { items, shapes };
  }
  return { tools, created: Number(backup.created) || 0, skipped: Math.max(0, Number(backup.skipped) || 0) };
}

/** Restore only missing items. Keep all existing work, even when the file contains a different version. */
export function planBackup(backup, local) {
  const groups = {};
  for (const [toolId, group] of Object.entries(backup.tools)) {
    const plan = { add: [], same: [], conflict: [] };
    for (const [id, incoming] of Object.entries(group.items)) {
      const current = local[toolId]?.items[id];
      plan[!current ? "add" : current.h === incoming.hash ? "same" : "conflict"].push(id);
    }
    groups[toolId] = plan;
  }
  return groups;
}
