// Books a reader opened from their own files, kept in this browser. Used by reader.mjs and Drive sync.

// Imported books live in IndexedDB: "meta" (small, listed on the shelf) and
// "blobs" (the file itself, read only when the book is opened).
export const myFiles = (() => {
  let opening = null;
  const db = () => (opening ||= new Promise((resolve, reject) => {
    const req = indexedDB.open("classroomos-reader", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("meta", { keyPath: "id" });
      req.result.createObjectStore("blobs");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("database blocked"));
  }));
  async function run(stores, mode, fn) {
    const t = (await db()).transaction(stores, mode);
    const req = fn(t);
    return new Promise((resolve, reject) => {
      t.oncomplete = () => resolve(req?.result);
      t.onerror = t.onabort = () => reject(t.error || new Error("transaction failed"));
    });
  }
  return {
    list: () => run("meta", "readonly", (t) => t.objectStore("meta").getAll()),
    meta: (id) => run("meta", "readonly", (t) => t.objectStore("meta").get(id)),
    blob: (id) => run("blobs", "readonly", (t) => t.objectStore("blobs").get(id)),
    save: (meta, blob) => run(["meta", "blobs"], "readwrite", (t) => {
      if (blob) t.objectStore("blobs").put(blob, meta.id);
      return t.objectStore("meta").put(meta);
    }),
    touch: async (id, changes) => {
      const meta = await myFiles.meta(id);
      if (meta) await run("meta", "readwrite", (t) => t.objectStore("meta").put({ ...meta, ...changes }));
    },
    remove: (id) => run(["meta", "blobs"], "readwrite", (t) => {
      t.objectStore("blobs").delete(id);
      return t.objectStore("meta").delete(id);
    }),
  };
})();

// The file's own bytes name it, so opening the same book again finds your place.
export async function fileId(bytes) {
  try {
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    return [...hash.slice(0, 12)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
}
