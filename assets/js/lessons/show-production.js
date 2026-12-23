// A desk's draft belongs to the production in its URL for the life of the tab.
(() => {
  const title = (new URLSearchParams(location.search).get('production') || '').trim();
  let db;
  const normalize = value => value.trim().toLowerCase();
  function database() {
    if (db) return db;
    db = new Promise((resolve,reject) => {
      const req = indexedDB.open('classroomos-production-binder',2);
      req.onupgradeneeded = () => {
        const meta = req.result.createObjectStore('metadata',{keyPath:'uid'});
        meta.createIndex('production','production');
        meta.createIndex('scene',['production','scene']);
        const files = req.result.createObjectStore('files');
        if (!req.result.objectStoreNames.contains('revisions')) return;
        const cursor = req.transaction.objectStore('revisions').openCursor();
        cursor.onsuccess = () => {
          const row = cursor.result;
          if (!row) { req.result.deleteObjectStore('revisions'); return; }
          const {id,file,...r} = row.value;
          const uid = crypto.randomUUID();
          meta.add({...r,uid,production:normalize(r.show),scene:normalize(r.moment)});
          files.add(file,uid);
          row.continue();
        };
      };
      req.onsuccess = () => {
        req.result.onversionchange = () => { req.result.close(); db = null; };
        resolve(req.result);
      };
      req.onerror = () => { db = null; reject(req.error); };
    });
    return db;
  }
  async function productionNames() {
    const connection = await database();
    return new Promise((resolve,reject) => {
      const names = [];
      const req = connection.transaction('metadata').objectStore('metadata').index('production').openCursor(null,'nextunique');
      req.onsuccess = () => {
        if (!req.result) { resolve(names); return; }
        names.push(req.result.value.show); req.result.continue();
      };
      req.onerror = () => reject(req.error);
    });
  }
  // A production opened from a desk joins the Show Binder's production list.
  if (title) {
    try {
      const key = 'classroomos:show-binder:v1';
      const state = JSON.parse(localStorage.getItem(key) || '{}');
      const list = Array.isArray(state.productions) ? state.productions : [];
      let entry = list.find(p => p && normalize(String(p.title || '')) === normalize(title));
      if (!entry) { entry = {title,kind:'',created:new Date().toISOString(),checks:{}}; list.unshift(entry); }
      entry.opened = new Date().toISOString();
      localStorage.setItem(key, JSON.stringify({...state, productions:list, last:entry.title}));
    } catch {}
  }
  window.showProduction = {
    database, productionNames,
    title,
    draftKey(base) { return title ? base + ':production:' + title.toLowerCase() : base; }
  };
})();
