// Turning saved work into text that can be stored in a Drive file, and deciding which copy to keep.
// No page, storage or network code here.

const enc = new TextEncoder();
export async function sha(data) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", typeof data === "string" ? enc.encode(data) : data));
  return [...hash].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const toBase64 = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768)); return btoa(s); };
export const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

const VIEWS = Object.fromEntries([Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array, BigInt64Array, BigUint64Array, DataView].map((T) => [T.name, T]));
const SMALL = 48 * 1024;

/** A saved value → { j, b } (its bytes inside) or { j, bytes, p } (its bytes to store as a file named p).
    Throws for things that can't leave this computer, such as permission to open a file. */
export async function pack(value) {
  const chunks = [];
  let size = 0;
  const put = (bytes) => { const at = size; chunks.push(bytes); size += bytes.length; return [at, bytes.length]; };
  const walk = async (v) => {
    if (v === null || typeof v === "string" || typeof v === "boolean") return v;
    if (v === undefined) return { $: "undefined" };
    if (typeof v === "number") return Number.isFinite(v) && !Object.is(v, -0) ? v : { $: "number", v: Object.is(v, -0) ? "-0" : String(v) };
    if (typeof v === "bigint") return { $: "bigint", v: String(v) };
    if (Array.isArray(v)) { const out = []; for (const item of v) out.push(await walk(item)); return out; }
    if (v instanceof Date) return { $: "date", v: v.getTime() };
    if (v instanceof Blob) {
      const at = put(new Uint8Array(await v.arrayBuffer()));
      return globalThis.File && v instanceof File ? { $: "file", at, type: v.type, name: v.name, time: v.lastModified } : { $: "blob", at, type: v.type };
    }
    if (v instanceof ArrayBuffer) return { $: "buffer", at: put(new Uint8Array(v)) };
    if (ArrayBuffer.isView(v) && VIEWS[v.constructor.name]) return { $: "view", at: put(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)), kind: v.constructor.name };
    if (v instanceof Map) return { $: "map", v: await walk([...v]) };
    if (v instanceof Set) return { $: "set", v: await walk([...v]) };
    if (Object.prototype.toString.call(v) !== "[object Object]") throw new Error(`can't copy ${Object.prototype.toString.call(v)}`);
    const out = [];
    for (const key of Object.keys(v)) out.push([key, await walk(v[key])]);
    return "$" in v || "__proto__" in Object.fromEntries(out.filter(([k]) => k === "__proto__")) ? { $: "object", v: out } : Object.fromEntries(out);
  };
  const j = await walk(value);
  if (!size) return { j, h: await sha(JSON.stringify(j)) };
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.length; }
  const p = await sha(bytes);
  const h = await sha(JSON.stringify(j) + p);
  return size <= SMALL ? { j, h, b: toBase64(bytes) } : { j, h, p, bytes };
}

/** The other way round. `bytes` is needed when the record has a `p`. */
export function unpack(record, bytes = record.b ? fromBase64(record.b) : new Uint8Array()) {
  const cut = ([at, length]) => {
    if (!(Number.isSafeInteger(at) && Number.isSafeInteger(length) && at >= 0 && length >= 0 && at + length <= bytes.length)) throw new Error("damaged record");
    return bytes.slice(at, at + length);
  };
  const walk = (v) => {
    if (v === null || typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map(walk);
    switch (v.$) {
      case undefined: return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
      case "undefined": return undefined;
      case "number": return Number(v.v);
      case "bigint": return BigInt(v.v);
      case "date": return new Date(v.v);
      case "blob": return new Blob([cut(v.at)], { type: v.type });
      case "file": return new File([cut(v.at)], v.name, { type: v.type, lastModified: v.time });
      case "buffer": return cut(v.at).buffer;
      case "view": return new VIEWS[v.kind](cut(v.at).buffer);
      case "map": return new Map(walk(v.v));
      case "set": return new Set(walk(v.v));
      case "object": return Object.fromEntries(v.v.map(([k, x]) => [k, walk(x)]));
      default: throw new Error("unknown record");
    }
  };
  return walk(record.j);
}

/** What to do with one saved item.
      here   its hash on this device, or null
      cloud  { n, h } or { n, d: 1 } (deleted) in Drive, or undefined
      last   { n, h } when this device and the Drive last agreed (h null = absent), or undefined
    n counts saves to Drive. It only goes up, which shows when one device's save wiped out another's. */
export function decide(here, cloud, last) {
  const there = cloud && !cloud.d ? cloud.h : null;
  const before = last?.h ?? null;
  const n = cloud?.n || 0, lastN = last?.n || 0;
  if (here === there) return "same";
  if (n < lastN) return "send"; // our save was lost: put it back
  if (n === lastN && lastN && there !== before) return here === null ? "bring" : there === null ? "send" : "clash"; // two saves at the same moment
  if (here === before) return "bring";
  if (there === before) return "send";
  if (here === null) return "bring"; // deleted on one side, changed on the other: keep the work
  if (there === null) return "send";
  return "clash";
}

const read = (text) => { try { return JSON.parse(text); } catch { return null; } };
const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);
/** Some small records can be combined without asking. Returns the new text, or null to ask. */
export function combine(key, here, there) {
  const a = read(here), b = read(there);
  if (/^reader:pos:/.test(key)) return isObject(a) && isObject(b) ? ((b.at || 0) > (a.at || 0) ? there : here) : null;
  if (key === "library:reading-history" && isObject(a) && isObject(b)) {
    const out = { ...a };
    for (const [id, item] of Object.entries(b)) if (!out[id] || (item?.at || 0) > (out[id].at || 0)) out[id] = item;
    return JSON.stringify(out);
  }
  if (/^library:(?:want-to-read|liked|finished)$/.test(key) && Array.isArray(a) && Array.isArray(b)) return JSON.stringify([...new Set([...a, ...b])]);
  return null;
}
