// The rules for combining one library from several devices. No storage, network or page code here.
//
// A library is { v: 1, books: { [id]: book } }. A book is
//   { kind, name, size, title, author, added, opened,
//     up       when it was copied to Drive (0 = never)
//     removed  when it was taken out of Drive (0 = never)
//     pos      the reading place; the one moved to most recently wins
//     marks    bookmarks, notes: highlights; both sides' are kept
//     gone }   { "m:<at>" | "n:<at>": when } for deleted bookmarks and highlights, so that a
//              device that still has one doesn't bring it back
// Combining is safe to repeat and gives the same answer in any order.

const KINDS = ["epub", "pdf", "txt"];
const COLORS = ["yellow", "blue", "green", "pink"];
const num = (n) => (Number.isFinite(n) && n >= 0 ? n : 0);
const text = (s, max) => (typeof s === "string" ? s.slice(0, max) : "");
const isObject = (v) => !!v && typeof v === "object" && !Array.isArray(v);

export const isBookId = (id) => /^[a-z0-9]{8,40}$/.test(id);
export const emptyLibrary = () => ({ v: 1, books: {} });
export const movedAt = (pos) => (pos ? num(pos.moved ?? pos.at) : -1);

// The file in Drive can be edited by hand or damaged, so everything read from it is rebuilt.
function plain(item) {
  const out = {};
  for (const key of Object.keys(item).sort().slice(0, 20)) {
    if (key === "__proto__") continue;
    const v = item[key];
    if (typeof v === "string") out[key] = v.slice(0, 4000);
    else if (typeof v === "boolean" || Number.isFinite(v)) out[key] = v;
  }
  return out;
}
function cleanPos(pos) {
  if (!isObject(pos)) return null;
  const out = plain(pos);
  const whole = (n) => Number.isInteger(n) && n >= 0;
  if (!whole(out.i) && !whole(out.page)) return null;
  if ("b" in out && !whole(out.b)) delete out.b;
  out.p = Math.min(1, num(out.p));
  return out;
}
const cleanMarks = (list) => (Array.isArray(list) ? list : []).filter((m) => isObject(m) && num(m.at)).map(plain);
const cleanNotes = (list) => cleanMarks(list)
  .filter((n) => typeof n.quote === "string" && n.quote && (n.scope === "epub" || n.scope === "pdf"))
  .map((n) => ({ ...n, prefix: text(n.prefix, 200), suffix: text(n.suffix, 200), note: text(n.note, 4000), color: COLORS.includes(n.color) ? n.color : "yellow" }));

export function cleanBook(book) {
  const b = isObject(book) ? book : {};
  const gone = {};
  for (const [key, at] of Object.entries(isObject(b.gone) ? b.gone : {})) if (/^[mn]:\d+$/.test(key) && num(at)) gone[key] = at;
  return {
    kind: KINDS.includes(b.kind) ? b.kind : "epub",
    name: text(b.name, 300), size: num(b.size), title: text(b.title, 300), author: text(b.author, 300),
    added: num(b.added), opened: num(b.opened), up: num(b.up), removed: num(b.removed),
    pos: cleanPos(b.pos), marks: cleanMarks(b.marks), notes: cleanNotes(b.notes), gone,
  };
}
export function cleanLibrary(raw) {
  const out = emptyLibrary();
  if (isObject(raw) && isObject(raw.books)) {
    for (const id of Object.keys(raw.books)) if (isBookId(id)) out.books[id] = cleanBook(raw.books[id]);
  }
  return out;
}

const sorted = (object) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
const later = (a, b, when) => (when(a) !== when(b) ? (when(a) > when(b) ? a : b) : JSON.stringify(a) > JSON.stringify(b) ? a : b);

function union(a, b, prefix, gone) {
  const byTime = new Map();
  for (const item of [...a, ...b]) {
    const key = prefix + item.at;
    if (!gone[key]) byTime.set(key, byTime.has(key) ? later(byTime.get(key), item, () => 0) : item);
  }
  return [...byTime.values()].sort((x, y) => x.at - y.at);
}

export function mergeBook(a, b) {
  if (!a || !b) return cleanBook(a || b);
  a = cleanBook(a); b = cleanBook(b);
  const gone = { ...a.gone };
  for (const [key, at] of Object.entries(b.gone)) gone[key] = Math.max(at, gone[key] || 0);
  // Title and author come from inside the book, so the copy opened last knows them best.
  const named = later(a, b, (x) => (x.title ? x.opened + 1 : 0));
  return {
    kind: named.kind, name: named.name, size: named.size, title: named.title, author: named.author,
    added: Math.min(a.added || Infinity, b.added || Infinity) === Infinity ? 0 : Math.min(a.added || Infinity, b.added || Infinity),
    opened: Math.max(a.opened, b.opened), up: Math.max(a.up, b.up), removed: Math.max(a.removed, b.removed),
    pos: later(a.pos, b.pos, movedAt),
    marks: union(a.marks, b.marks, "m:", gone), notes: union(a.notes, b.notes, "n:", gone), gone: sorted(gone),
  };
}
export function mergeLibraries(...libraries) {
  const books = {};
  for (const library of libraries) {
    for (const [id, book] of Object.entries(library?.books || {})) books[id] = mergeBook(books[id], book);
  }
  return { v: 1, books: sorted(books) };
}

/** What was deleted here since the last sync. A list that is missing altogether (null) says nothing. */
export function deletedSince(last, marks, notes, now) {
  const gone = {};
  const check = (before, list, prefix) => {
    if (!Array.isArray(list)) return;
    const have = new Set(list.map((x) => x?.at));
    for (const item of before || []) if (!have.has(item.at)) gone[prefix + item.at] = now;
  };
  check(last?.marks, marks, "m:");
  check(last?.notes, notes, "n:");
  return gone;
}
export const sameLibrary = (a, b) => JSON.stringify(mergeLibraries(a)) === JSON.stringify(mergeLibraries(b));

/** A book goes to Drive once. After that it returns only if someone chooses the file again. */
export const needsUpload = (wanted, book, inDrive) => !inDrive && num(wanted) > Math.max(num(book?.up), num(book?.removed));

/** Opening a book without moving isn't progress: the save keeps the time of the place it opened at,
    so a phone opening an old place can't beat newer reading on a laptop. */
export function stampPlace(next, openedAt, now) {
  const start = openedAt || { i: 0, b: 0, page: 1, moved: 0 };
  const still = next.page != null ? next.page === (start.page ?? 1) : next.i === start.i && Math.abs(next.b - (start.b || 0)) <= 1;
  return { ...next, at: now, moved: still ? Math.max(0, movedAt(start)) : now };
}
