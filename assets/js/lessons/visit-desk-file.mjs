/* Keeps a copy of the records in a real file on the computer, using the File System Access API
   (Chrome and Edge on a computer). The file's handle is remembered in IndexedDB; after a restart the
   browser may want a click before it can be written again, which is the 'ask' state.
   Nothing is written between choosing a file and ready(), so a newer file can't be overwritten unseen. */
const DB = 'visit-desk', STORE = 'handles';
function db(mode, act) {
  return new Promise((ok, fail) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore(STORE);
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction(STORE, mode), q = act(tx.objectStore(STORE));
      tx.oncomplete = () => { open.result.close(); ok(q.result); };
      tx.onerror = tx.onabort = () => { open.result.close(); fail(tx.error); };
    };
  });
}
export function createFileKeeper({ id: KEY, name, onChange }) {
  const TYPES = [{ description: `${name} records`, accept: { 'application/json': ['.json'] } }];
  const supported = typeof window.showSaveFilePicker === 'function';
  let handle = null, state = 'off', writing = null, waiting = null;
  const set = next => { if (state !== next) { state = next; onChange(); } };
  const read = async () => (await handle.getFile()).text();
  async function choose(picker) {
    try { handle = await picker(); } catch { return false; } // closed the dialog
    await db('readwrite', s => s.put(handle, KEY)).catch(() => {});
    return true;
  }
  /** One write at a time; changes made meanwhile collapse into the newest. */
  async function drain() {
    while (waiting !== null && handle && state === 'on') {
      const body = waiting;
      waiting = null;
      try { const out = await handle.createWritable(); await out.write(body); await out.close(); }
      catch { set('error'); }
    }
    writing = null;
  }
  return {
    supported,
    get state() { return state; },
    get name() { return handle?.name ?? ''; },
    async create(name) { return choose(() => window.showSaveFilePicker({ suggestedName: name, types: TYPES })); },
    /** The chosen file's text, or null when nothing was chosen. */
    async open() {
      if (!await choose(async () => (await window.showOpenFilePicker({ types: TYPES }))[0])) return null;
      if (await handle.requestPermission({ mode: 'readwrite' }) !== 'granted') { set('ask'); return null; }
      return read().catch(() => { set('error'); return null; });
    },
    async restore() {
      if (!supported) return null;
      try {
        handle = await db('readonly', s => s.get(KEY)) ?? null;
        if (!handle) return null;
        if (await handle.queryPermission({ mode: 'readwrite' }) !== 'granted') { set('ask'); return null; }
        return await read();
      } catch { if (handle) set('error'); return null; }
    },
    async resume() {
      try {
        if (await handle.requestPermission({ mode: 'readwrite' }) !== 'granted') return null;
        return await read();
      } catch { set('error'); return null; }
    },
    ready() { state = 'on'; },
    write(book) { if (state !== 'on') return; waiting = JSON.stringify(book); writing ??= drain(); },
    forget() { handle = null; state = 'off'; waiting = null; db('readwrite', s => s.delete(KEY)).catch(() => {}); }
  };
}
