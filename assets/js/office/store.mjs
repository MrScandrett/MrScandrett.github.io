/* store.mjs — OfficeOS files, kept in this browser (IndexedDB, not localStorage:
 * a report or a deck with photos is easily bigger than localStorage holds).
 *
 * Project folders, trash and recovery copies share the same transaction boundary. */

const DB = 'classroomos-office';
const STORE = 'files';

function open() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(new Error('This browser cannot keep files. Use "Save a copy" before you leave.')); return; }
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Could not open browser storage.'));
  });
}

async function run(mode, fn) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Browser storage is full.'));
    });
  } finally {
    db.close();
  }
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const records = () => run('readonly', s => s.getAll());
export async function getFile(id) {
  const file = await run('readonly', s => s.get(id));
  return file?.deleted ? undefined : file;
}
export async function listFiles(kind) {
  return (await records()).filter(f => !f.deleted && f.kind !== 'folder' && (!kind || f.kind === kind))
    .sort((a,b) => b.updated - a.updated);
}

// Read and modify inside one transaction so an editor cannot undo a move or trash action.
function change(id, edit) {
  return run('readwrite', store => {
    const read = store.get(id);
    read.onsuccess = () => {
      const next = edit(read.result);
      if (next === null) store.delete(id);
      else if (next) store.put(next);
      else store.transaction.abort();
    };
    return read;
  });
}
export async function putFile(file) {
  const { previous, ...current } = file;
  const snapshot = structuredClone(current);
  await change(file.id, old => {
    if (old?.deleted || (!old && snapshot.saved)) return;
    snapshot.saved = true;
    if (old) {
      if (old.updated > snapshot.updated) return;
      snapshot.folder = old.folder;
      snapshot.starred = old.starred;
      snapshot.previous = old.previous;
      if (!old.previous || snapshot.updated - old.previous.at > 60000) {
        snapshot.previous = { at: snapshot.updated, updated: old.updated, title: old.title, data: old.data };
      }
    }
    return snapshot;
  });
  file.saved = true;
}
export const updateFile = (id, fields) => change(id, file => file && { ...file, ...fields });
export const deleteFile = id => updateFile(id, { deleted: Date.now() });
export const purge = id => change(id, file => file?.deleted ? null : undefined);
export function addRecords(items) {
  return run('readwrite', store => {
    let last;
    for (const item of items) last = store.add(item);
    return last;
  });
}

// Import the old single workspace once. Keep the source intact as a fallback.
export async function migrateStudio() {
  if (!globalThis.indexedDB || localStorage.getItem('office:studio-imported')) return;
  const legacy = await new Promise((resolve, reject) => {
    const req = indexedDB.open('classroomos-data-studio', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('work');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result;
      const read = db.transaction('work').objectStore('work').get('last');
      read.onsuccess = () => resolve(read.result);
      read.onerror = () => reject(read.error);
      db.close();
    };
  });
  if (legacy?.project) {
    await change('studio-import', old => old || { id:'studio-import', kind:'book', title:'My Data Studio project',
      updated:Date.now(), saved:true, data:legacy });
  }
  localStorage.setItem('office:studio-imported', '1');
}
