/* Moving a student's saved work from the old address to the new one.
   Browsers keep each address's storage separate, so the old address's page (workers/old-address/) and
   move-in.html talk through postMessage: move-in asks for one thing at a time and the old page answers.
   Nothing goes to a server and nothing is deleted from the old address. Shared by both pages. */

export const OLD_SITE = 'https://mrscandrett.github.io';
export const NEW_SITE = 'https://mrscandrett.fun';
export const APP = 'classroomos-move';
export const MOVED_KEY = 'classroomos:moved-to-new-site';
export const MEMORY_KEY = 'classroomos:memory:v1';

// A file waiting ten minutes to be passed between tools, and permission to a file on this computer
// (which a browser never lets another address use).
export const SKIP_DBS = new Set(['classroomos-handoff', 'visit-desk', 'classroomos-drive']);
// Only for browsers too old to list their databases.
export const KNOWN_DBS = [
  'classroomos-music-lab-daw', 'classroomos-web-studio', 'classroomos-comic-studio', 'classroomos-creative-portfolio',
  'classroomos-asset-bench', 'classroomos-brick-rally-scan', 'classroomos-clay-drafts', 'classroomos-data-studio',
  'classroomos-game-studio', 'classroomos-layerlab', 'classroomos-office', 'classroomos-production-binder',
  'classroomos-reader', 'classroomos-show-cue-desk', 'fakebook-imports', 'fakebook-pdf',
  'classroomos-workbench', 'classroomos-forge', 'classroomos-pcb-maker',
];

const NAMES = [
  [/^classroomos:memory/, 'My Stuff'], [/^reader|classroomos-reader|^comics:/, 'Library books'], [/^bible/, 'Bible reader'],
  [/^fakebook/, 'Fake Book'], [/music-lab|music-daw/, 'Music Lab'], [/web-studio|first-site/, 'Web Studio'],
  [/comic/, 'Comic Studio'], [/creative-portfolio/, 'Creative Portfolio'], [/workbench/, 'Workbench'], [/forge/, 'Forge'],
  [/game-studio|rosetta/, 'Game Studio'], [/asset-(bench|studio)|pixel-courier/, 'Game art'], [/brick-rally/, 'Brick Rally'],
  [/clay|marble/, 'Sculpture'], [/data-studio|power-paws|music-lessons/, 'Data Lab'], [/office/, 'Documents'],
  [/layer-?lab/, 'Layer Lab'], [/production|show-cue|lighting-lab|dmx/, 'Stage and show tools'], [/pivot|2d-/, 'Animation'],
  [/puzzles/, 'Daily puzzles'], [/drum|groove/, 'Drums'], [/^stb-|music-path|score|harmony|chord/, 'Music practice'],
  [/circuit|nxt|arduino/, 'Robotics and circuits'],
];
export const nameOf = (id) => NAMES.find(([re]) => re.test(id))?.[1] || 'Other saved work';

// How the site looks and sounds. When both addresses have one, the new address's choice stays without asking.
const SETTING = /^classroomos[-:](theme|skin|canvas-bg|environment|lighting|reduced?-|vr-mode|print-ink|sphere-motion|text|font|contrast|focus$|kawaii|range|site-mode)/;
export const isSetting = (key) => SETTING.test(key);

/** The same page on the new site. Anything that isn't a plain path on it becomes the homepage. */
export function samePage({ pathname = '/', search = '', hash = '' } = {}, site = NEW_SITE) {
  const params = new URLSearchParams(search);
  params.delete('move');
  const query = params.toString();
  return `${site}/${String(pathname).replace(/^[/\\]+/, '')}${query ? `?${query}` : ''}${hash}`;
}
export function safePath(to, origin) {
  try {
    const url = new URL(String(to || '/'), origin);
    if (url.origin !== origin || /^\/move-in(\.html)?$/.test(url.pathname)) return '/';
    return url.pathname + url.search + url.hash;
  } catch { return '/'; }
}

/** My Stuff is merged by its own importer, which wants its backup format. */
export function memoryBackup(raw) {
  try {
    const memory = JSON.parse(String(raw).replaceAll(`${OLD_SITE}/`, `${NEW_SITE}/`));
    return memory && typeof memory === 'object' ? JSON.stringify({ format: 'classroomos-my-stuff', v: 1, memory, books: {} }) : null;
  } catch { return null; }
}

/** What to do with each localStorage entry: add, ask, merge, or leave alone. */
export function planLocal(incoming, here) {
  const plan = { add: [], ask: [], merge: [], same: 0 };
  for (const [key, value] of Object.entries(incoming)) {
    if (key === MOVED_KEY || typeof value !== 'string') continue;
    const mine = here(key);
    if (mine === null) plan.add.push(key);
    else if (mine === value) plan.same++;
    else if (key === MEMORY_KEY) plan.merge.push(key);
    else if (isSetting(key)) plan.same++;
    else plan.ask.push(key);
  }
  return plan;
}

/** File handles can't be sent to another address; trying would lose the answer altogether. */
export function hasHandle(value, seen = new Set()) {
  if (!value || typeof value !== 'object' || seen.has(value)) return false;
  if (globalThis.FileSystemHandle && value instanceof FileSystemHandle) return true;
  if (ArrayBuffer.isView(value) || value instanceof ArrayBuffer || (globalThis.Blob && value instanceof Blob)) return false;
  seen.add(value);
  const parts = value instanceof Map ? [...value.keys(), ...value.values()] : value instanceof Set ? [...value] : Object.values(value);
  return parts.some((part) => hasHandle(part, seen));
}

const bytesOf = (v) => (ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : new Uint8Array(v));
export async function sameValue(a, b) {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const kind = Object.prototype.toString.call(a);
  if (kind !== Object.prototype.toString.call(b)) return false;
  if (a instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof Blob) return a.size === b.size && a.type === b.type && sameValue(await a.arrayBuffer(), await b.arrayBuffer());
  if (a instanceof ArrayBuffer || ArrayBuffer.isView(a)) {
    const x = bytesOf(a), y = bytesOf(b);
    return x.length === y.length && x.every((n, i) => n === y[i]);
  }
  if (a instanceof Map || a instanceof Set) return sameValue([...a], [...b]);
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const k of keys) if (!Object.hasOwn(b, k) || !(await sameValue(a[k], b[k]))) return false;
  return true;
}

/* ── IndexedDB ─────────────────────────────────────────────────────── */

export const request = (req) => new Promise((ok, fail) => { req.onsuccess = () => ok(req.result); req.onerror = () => fail(req.error); });

/** Opens a database that already exists; null when it doesn't (and never creates it). */
export function openExisting(name) {
  return new Promise((ok, fail) => {
    const req = indexedDB.open(name);
    let missing = false;
    req.onupgradeneeded = () => { missing = true; req.transaction.abort(); };
    req.onsuccess = () => ok(req.result);
    req.onerror = (event) => { event.preventDefault(); if (missing) ok(null); else fail(req.error); };
  });
}

/** Opens `shape` for writing, creating what's missing only when it's new here or older than the copy arriving. */
export async function openLike(shape) {
  const here = await openExisting(shape.name);
  if (here && here.version >= shape.version) return { db: here, created: false };
  here?.close();
  const db = await new Promise((ok, fail) => {
    const req = indexedDB.open(shape.name, shape.version);
    req.onupgradeneeded = () => {
      for (const s of shape.stores) {
        if (req.result.objectStoreNames.contains(s.name)) continue;
        const store = req.result.createObjectStore(s.name, { keyPath: s.keyPath, autoIncrement: s.autoIncrement });
        for (const i of s.indexes) store.createIndex(i.name, i.keyPath, { unique: i.unique, multiEntry: i.multiEntry });
      }
    };
    req.onblocked = () => fail(new Error('Close your other ClassroomOS tabs, then try again.'));
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
  return { db, created: !here };
}

export async function describeDatabases() {
  if (!globalThis.indexedDB) return [];
  const names = indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : KNOWN_DBS;
  const found = [];
  for (const name of names) {
    if (!name || SKIP_DBS.has(name)) continue;
    const db = await openExisting(name).catch(() => null);
    if (!db) continue;
    const shape = { name, version: db.version, stores: [] };
    if (db.objectStoreNames.length) {
      const tx = db.transaction([...db.objectStoreNames]);
      for (const s of [...db.objectStoreNames].map((n) => tx.objectStore(n))) {
        shape.stores.push({
          name: s.name, keyPath: s.keyPath, autoIncrement: s.autoIncrement, keys: await request(s.getAllKeys()),
          indexes: [...s.indexNames].map((n) => s.index(n)).map((i) => ({ name: i.name, keyPath: i.keyPath, unique: i.unique, multiEntry: i.multiEntry })),
        });
      }
    }
    db.close();
    if (shape.stores.some((s) => s.keys.length)) found.push(shape);
  }
  return found;
}
