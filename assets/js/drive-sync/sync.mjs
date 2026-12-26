// Keeps the reader's own books, and the place, bookmarks and highlights in them, the same on every
// device signed in to one Google Drive. The account it remembers is the whole site's: projects.mjs uses it
// for every other tool. Loaded only when config.mjs has a client ID.
//
// Only books that belong to the signed-in account are touched (`acct` on the book's record), so on
// a shared computer one student's books never go to another student's Drive.
import * as drive from "./google-drive.mjs";
import { cleanLibrary, emptyLibrary, deletedSince, isBookId, mergeLibraries, movedAt, needsUpload, sameLibrary } from "./merge.mjs";

const KEY = "classroomos:drive"; // { account, email, at, library, files: { bookId: driveFileId } }
const WAIT = 20000; // while reading, save to Drive at most this often
const local = (part, id) => `reader:${part}:local:${id}`;
const parse = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

// What projects.mjs remembers about this device. Someone else may use the browser next, so it starts fresh.
const forgetProjects = () => { try { indexedDB.deleteDatabase("classroomos-drive"); } catch { /* storage blocked */ } };

export function createSync({ clientId, books, fileId, onChange = () => {}, onApplied = () => {} }) {
  let state = load();
  let status = "idle"; // idle | working | an error code from DriveError
  let detail = "";
  let running = null;
  let again = false;
  let timer = 0;
  let settled = null;

  function load() {
    const saved = parse(KEY);
    if (!saved || typeof saved.account !== "string" || !saved.account) return null;
    const files = {};
    for (const [id, file] of Object.entries(saved.files || {})) if (isBookId(id) && typeof file === "string") files[id] = file;
    return { account: saved.account, connection: typeof saved.connection === "string" ? saved.connection : "", email: String(saved.email || ""), at: Number(saved.at) || 0, library: cleanLibrary(saved.library), files };
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const sameConnection = () => { const active = load(); return state && active?.account === state.account && active.connection === state.connection; };
  function report(next, text = "") { status = next; detail = text; onChange(); }

  const mine = async () => (await books.list()).filter((m) => state && m.acct === state.account);

  function hereNow(metas) {
    const library = emptyLibrary();
    const now = Date.now();
    for (const m of metas) {
      const marks = parse(local("marks", m.id));
      const notes = parse(local("annotations", m.id));
      library.books[m.id] = {
        kind: m.kind, name: m.name, size: m.size, title: m.title, author: m.author, added: m.added, opened: m.opened,
        pos: parse(local("pos", m.id)), marks, notes, gone: deletedSince(state.library.books[m.id], marks, notes, now),
      };
    }
    return library;
  }

  /** Put the combined places and notes on this device. Returns what changed, for an open book. */
  function apply(metas, library) {
    const changes = {};
    for (const { id } of metas) {
      const book = library.books[id];
      const put = (part, value) => {
        const next = JSON.stringify(value);
        if (JSON.stringify(cleanPart(part, id)) === next) return false;
        localStorage.setItem(local(part, id), next);
        return true;
      };
      const before = parse(local("pos", id));
      const place = book.pos && movedAt(book.pos) > movedAt(before) && put("pos", book.pos);
      const marks = put("marks", book.marks);
      const notes = put("annotations", book.notes);
      if (place || marks || notes) changes[id] = { place: place ? book.pos : null, notes: marks || notes };
    }
    return changes;
  }
  // The same tidy form the merge uses, so a difference in key order isn't taken for a change.
  function cleanPart(part, id) {
    const raw = parse(local(part, id));
    if (raw === null) return part === "pos" ? null : [];
    const book = cleanLibrary({ books: { [id]: { [part === "annotations" ? "notes" : part]: raw } } }).books[id];
    return part === "pos" ? book.pos : part === "marks" ? book.marks : book.notes;
  }

  async function readPlaces(ids) {
    const found = [];
    for (const id of ids) {
      const text = await (await drive.readFile(id)).text();
      try {
        const raw = JSON.parse(text);
        if (raw?.v !== 1 || !raw.books || typeof raw.books !== "object" || Array.isArray(raw.books)) throw new Error("Invalid reading places");
        found.push(cleanLibrary(raw));
      } catch { throw new drive.DriveError("damaged"); }
    }
    return mergeLibraries(...found);
  }

  async function pass() {
    const account = state.account, connection = state.connection;
    const stillMe = () => { const active = load(); if (state?.account !== account || active?.account !== account || active.connection !== connection || !drive.token()) throw new drive.DriveError("signin"); };
    stillMe();
    const listing = await drive.listFiles();
    const cloud = await readPlaces(listing.states);
    stillMe();
    const files = {};
    for (const f of listing.books) if (isBookId(f.appProperties.book) && !files[f.appProperties.book]) files[f.appProperties.book] = f.id;

    // Combine and save. Nothing in here waits, so a page turned meanwhile can't be lost.
    const settle = (metas) => {
      stillMe();
      const library = mergeLibraries(state.library, cloud, copied, hereNow(metas));
      const changes = apply(metas, library);
      state = { ...state, library, files: { ...files } };
      save();
      if (Object.keys(changes).length) onApplied(changes);
      return library;
    };

    let folder = listing.folder;
    const known = mergeLibraries(state.library, cloud);
    const copied = emptyLibrary();
    // A file that is in Drive counts as copied, even if the list of places was lost.
    for (const f of listing.books) {
      const id = f.appProperties.book;
      if (isBookId(id) && !known.books[id]?.up) {
        const added = Date.parse(f.createdTime) || 1;
        copied.books[id] = { kind: f.appProperties.kind, name: f.name, title: f.name.replace(/\.[^.]+$/, ""), size: Number(f.size), added, up: added };
      }
    }
    settle(await mine()); // before any slow copying, so a book being opened has its newest place
    settled?.();
    const waiting = (await mine()).filter((m) => needsUpload(m.imported ?? m.added, known.books[m.id], !!files[m.id]));
    if (!folder && (waiting.length || !listing.states.length)) folder = await drive.makeFolder();
    let trouble = null;
    for (const [i, m] of waiting.entries()) {
      report("working", `Copying “${m.title || m.name}” to your Drive${waiting.length > 1 ? ` (${i + 1} of ${waiting.length})` : ""}…`);
      const blob = await books.blob(m.id);
      stillMe();
      if (!blob) continue;
      try {
        files[m.id] = await drive.addFile({ folder, name: m.name, blob, type: "book", properties: { book: m.id, kind: m.kind } });
      } catch (err) {
        // A full Drive can still take the small file of places.
        if (err.code !== "full") throw err;
        trouble = err;
        break;
      }
      copied.books[m.id] = { ...hereNow([m]).books[m.id], pos: null, marks: [], notes: [], gone: {}, up: Date.now() };
    }

    const library = settle(await mine());
    if (!listing.states.length || !sameLibrary(library, cloud)) {
      const blob = new Blob([JSON.stringify(library)], { type: "application/json" });
      if (listing.states.length) {
        await drive.replaceFile(listing.states[0], blob);
        // Keep concurrent source copies intact. Every read merges them with their deletion markers.
      } else {
        await drive.addFile({ folder: folder || await drive.makeFolder(), name: "Reading places (do not edit).json", blob, type: "places" });
      }
    }
    stillMe();
    state = { ...state, at: Date.now() };
    save();
    if (trouble) throw trouble;
  }

  const locked = (work) => (navigator.locks ? navigator.locks.request("classroomos-drive-books", async () => { state = load(); return state ? work() : undefined; }) : work());

  /** Resolves to true when this device and the Drive agree. Never rejects; see `status`. */
  function sync() {
    clearTimeout(timer);
    timer = 0;
    if (!state || !drive.token()) { report("signin"); return Promise.resolve(false); }
    if (running) { again = true; return running; }
    running = (async () => {
      try {
        report("working", "Syncing…");
        do { again = false; await locked(pass); } while (again && state);
        report("idle");
        return !!state;
      } catch (err) {
        const code = err?.code && typeof err.code === "string" ? err.code : "drive";
        if (!["signin", "offline"].includes(code)) console.warn("[drive]", err);
        report(code);
        return false;
      } finally { running = null; }
    })();
    return running;
  }

  addEventListener("storage", (e) => { if (e.key === KEY && !running) { state = load(); onChange(); } });

  return {
    get state() { return state; },
    get status() { return status; },
    get detail() { return detail; },
    get signedIn() { return !!state && !!drive.token(state) && !!drive.token(); },
    ready: drive.loadGoogle,
    sync,

    /** Straight from a click. Signs in, or signs in again, then syncs. */
    async connect() {
      try {
        const auth = await drive.signIn(clientId, state?.email);
        const who = await drive.whoAmI(auth);
        // Re-read the shared account after the sign-in window closes. Older tabs must not
        // silently start sending with their previous user's token.
        state = load();
        if (state?.account !== who.account) forgetProjects();
        if (state?.account !== who.account) state = { ...who, connection: crypto.randomUUID(), at: 0, library: emptyLibrary(), files: {} };
        else { state.email = who.email; state.connection ||= crypto.randomUUID(); }
        save();
        drive.bindToken(auth, state);
      } catch (err) {
        drive.forgetToken();
        report(err.code || "drive");
        return false;
      }
      return sync();
    },
    /** Forget the account on this device. Nothing in Drive changes and downloaded books stay. */
    disconnect() {
      clearTimeout(timer);
      drive.forgetToken();
      forgetProjects();
      state = null;
      try { localStorage.removeItem(KEY); } catch { /* storage blocked */ }
      report("idle");
    },

    /** Books on this device that aren't tied to this account, so haven't been copied. */
    async strangers() { return state ? (await books.list()).filter((m) => m.acct !== state.account) : []; },
    async adopt() {
      if (!sameConnection() || !drive.token()) return false;
      for (const m of await this.strangers()) { if (!sameConnection() || !drive.token()) return false; await books.touch(m.id, { acct: state.account, imported: Date.now() }); }
      return sync();
    },
    /** Books in the Drive that aren't on this device yet. */
    async elsewhere() {
      if (!state) return [];
      const here = new Set((await books.list()).map((m) => m.id));
      return Object.keys(state.files).filter((id) => !here.has(id) && state.library.books[id]).map((id) => ({ id, ...state.library.books[id] }));
    },
    has: (id) => !!state?.files[id],

    // A Drive file ID is not proof that the book or its reading places survived.
    // Only clear a local book when both copies hash to its content-based ID and
    // the remote reading state includes everything currently on this device.
    async verifiedCopy(id) {
      const account = state?.account, connection = state?.connection;
      const still = () => sameConnection() && account === state?.account && connection === state?.connection && !!drive.token();
      if (!still() || !/^[0-9a-f]{24}$/.test(id)) return false;
      try {
        const meta = (await mine()).find(m => m.id === id);
        if (!meta || !still()) return false;
        const listing = await drive.listFiles();
        const candidates = listing.books.filter(f => f.appProperties?.book === id);
        if (candidates.length !== 1 || candidates[0].id !== state.files[id]) return false;
        const remoteBytes = await (await drive.readFile(candidates[0].id)).arrayBuffer();
        const localBlob = await books.blob(id);
        if (!localBlob || await fileId(new Uint8Array(remoteBytes)) !== id ||
            await fileId(new Uint8Array(await localBlob.arrayBuffer())) !== id) return false;
        const places = await readPlaces(listing.states);
        if (!places.books[id] || !still()) return false;
        const remote = cleanLibrary({ books: { [id]: places.books[id] } });
        return sameLibrary(remote, mergeLibraries(remote, hereNow([meta])));
      } catch { return false; }
    },

    async download(id) {
      const active = load();
      if (!state || state.account !== active?.account || state.connection !== active.connection || !drive.token()) throw new drive.DriveError("signin");
      const book = state?.library.books[id];
      const file = state?.files[id];
      if (!book || !file) throw new drive.DriveError("missing");
      const blob = await drive.readFile(file);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      // A book's id is made from its contents, so this proves it arrived whole and is the right one.
      if (/^[0-9a-f]{24}$/.test(id) && await fileId(bytes) !== id) throw new drive.DriveError("damaged");
      if (!drive.token() || load()?.connection !== active.connection) throw new drive.DriveError("signin");
      const type = { epub: "application/epub+zip", pdf: "application/pdf", txt: "text/plain" }[book.kind];
      const meta = { id, kind: book.kind, name: book.name, size: bytes.length, title: book.title, author: book.author, added: book.added, opened: Date.now(), imported: 0, acct: state.account };
      await books.save(meta, new Blob([bytes], { type }));
      apply([meta], state.library);
    },
    async removeFromDrive(id) {
      try {
        if (!state || !drive.token(state) || !drive.token()) throw new drive.DriveError("signin");
        if (state?.files[id]) await drive.trashFile(state.files[id]).catch((err) => { if (err.code !== "missing") throw err; });
      } catch (err) { report(err.code || "drive"); return false; }
      if (!sameConnection() || !drive.token()) return false;
      delete state.files[id];
      if (state.library.books[id]) state.library.books[id].removed = Date.now();
      save();
      return sync();
    },
    /** Before a book leaves this device: keep what hasn't been synced yet. */
    async remember(id) {
      const meta = (await mine()).find((m) => m.id === id);
      if (!meta || !sameConnection()) return;
      state.library = mergeLibraries(state.library, hereNow([meta]));
      save();
    },
    /** A book came back to this device: put its notes back first, or they would look deleted. */
    restore(meta) { if (sameConnection() && state?.library.books[meta.id]) apply([meta], state.library); },

    /** Sync, but resolve as soon as the places are known (or after `limit`), before books are copied. */
    pull(limit) {
      return Promise.race([
        new Promise((ok) => { settled = ok; }),
        sync(),
        new Promise((ok) => setTimeout(ok, limit)),
      ]);
    },

    /** Something changed while reading. Saved to Drive soon, or at once when the page is hidden. */
    changed() { if (state && drive.token() && !timer) timer = setTimeout(sync, WAIT); },
    flush() { if (timer) sync(); },
  };
}
