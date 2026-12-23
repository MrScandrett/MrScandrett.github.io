/* rosetta3d/character-store.mjs: keeps the last playtest character in this browser, so a reload keeps it.
 * IndexedDB because a GLB is megabytes. Nothing is uploaded. Every call survives blocked storage. */
const run = (mode, fn) => new Promise((resolve) => {
  try {
    const req = indexedDB.open('classroomos-game-studio', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('character');
    req.onerror = () => resolve(null);
    req.onsuccess = () => {
      const db = req.result, tx = db.transaction('character', mode), out = fn(tx.objectStore('character'));
      const done = (value) => { db.close(); resolve(value); };
      tx.oncomplete = () => done(out?.result ?? null);
      tx.onerror = tx.onabort = () => done(null);
    };
  } catch { resolve(null); }
});
export const saveCharacter = (record) => run('readwrite', (s) => s.put(record, 'last'));
export const clearCharacter = () => run('readwrite', (s) => s.delete('last'));
export async function loadSavedCharacter() {
  const hit = await run('readonly', (s) => s.get('last'));
  return hit?.bytes instanceof Uint8Array ? hit : null;
}
