// Keep metadata in keys so displaying history never reads the character models.
function transaction(mode, action) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('classroomos-game3d-snapshots', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('versions');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      try {
        const tx = db.transaction('versions', mode);
        tx.onabort = () => reject(tx.error);
        const result = action(tx.objectStore('versions'));
        tx.oncomplete = () => resolve(result.result);
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}

export function saveSnapshot(name, blob) {
  const key = [Date.now(), crypto.randomUUID(), name, blob.size];
  return transaction('readwrite', store => store.add(blob, key));
}
export async function listSnapshots() {
  return (await transaction('readonly', store => store.getAllKeys())).reverse();
}
export const readSnapshot = key => transaction('readonly', store => store.get(key));
export const removeSnapshot = key => transaction('readwrite', store => store.delete(key));
