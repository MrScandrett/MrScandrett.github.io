// move-in.html: receives saved work from the old address. See move-core.mjs for the whole plan.
import { APP, OLD_SITE, MEMORY_KEY, nameOf, safePath, planLocal, memoryBackup, sameValue, request, openExisting, openLike } from './move-core.mjs';

const $ = (id) => document.getElementById(id);
const next = safePath(new URLSearchParams(location.search).get('to'), location.origin);
const oldPage = window.opener;
const waiting = new Map();
let asked = 0, started = false;

const send = (body) => oldPage.postMessage({ app: APP, ...body }, OLD_SITE);

function show(title, text, { list = [], actions = [], progress = null } = {}) {
  const changed = $('move-title').textContent !== title;
  $('move-title').textContent = title;
  $('move-text').textContent = text;
  $('move-list').hidden = !list.length;
  $('move-list').replaceChildren(...list.map((t) => Object.assign(document.createElement('li'), { textContent: t })));
  $('move-progress').hidden = progress === null;
  if (progress !== null) $('move-progress').value = progress;
  $('move-actions').replaceChildren(...actions.map(({ label, main, href, run }) => {
    const el = document.createElement(href ? 'a' : 'button');
    el.className = main ? 'button button-primary' : 'button';
    el.textContent = label;
    if (href) el.href = href; else { el.type = 'button'; el.addEventListener('click', run); }
    return el;
  }));
  if (changed) $('move-title').focus();
}
const carryOn = (main = true) => ({ label: next === '/' ? 'Go to the homepage' : 'Go to your page', main, href: next });

/** One saved item from the old page. It can be large, so the wait is long, but not forever. */
function fetchRecord(db, store, key) {
  const id = ++asked;
  return new Promise((ok, fail) => {
    const timer = setTimeout(() => { waiting.delete(id); fail(new Error('The old site stopped answering. Keep its tab open and try again.')); }, 60000);
    waiting.set(id, (reply) => { clearTimeout(timer); waiting.delete(id); ok(reply); });
    send({ type: 'get', id, db, store, key });
  });
}

async function look(manifest) {
  const local = planLocal(manifest.local, (k) => localStorage.getItem(k));
  const records = { add: [], ask: [], skipped: 0 };
  for (const shape of manifest.dbs) {
    const here = await openExisting(shape.name);
    for (const store of shape.stores) {
      const has = here?.objectStoreNames.contains(store.name);
      for (const key of store.keys) {
        const item = { shape, store, key };
        const mine = has ? await request(here.transaction(store.name).objectStore(store.name).get(key)) : undefined;
        if (mine === undefined) { records.add.push(item); continue; }
        const reply = await fetchRecord(shape.name, store.name, key);
        if (reply.skip) records.skipped++;
        else if (!(await sameValue(mine, reply.value))) records.ask.push(item);
      }
    }
    here?.close();
  }
  return { local, records };
}

const loadMyStuff = () => window.ClassroomOSMemory ? Promise.resolve() : new Promise((ok, fail) => {
  document.head.append(Object.assign(document.createElement('script'), { src: 'assets/js/visitor-memory.js', onload: ok, onerror: () => fail(new Error('Part of the site didn’t load. Check your connection and try again.')) }));
});

/** Copies everything, or puts it all back and throws. Returns how to undo it. */
async function bring(manifest, plan, useOld) {
  const undo = [];
  const items = [...plan.records.add, ...(useOld ? plan.records.ask : [])];
  const text = [...plan.local.add, ...(useOld ? plan.local.ask : [])];
  let skipped = plan.records.skipped, moved = 0;
  const putBack = async () => { for (const step of undo.reverse()) await step(); };
  const keep = (key) => {
    const before = localStorage.getItem(key);
    undo.push(() => (before === null ? localStorage.removeItem(key) : localStorage.setItem(key, before)));
  };
  try {
    for (const shape of manifest.dbs) {
      const mine = items.filter((i) => i.shape === shape);
      if (!mine.length) continue;
      const { db, created } = await openLike(shape);
      try {
        if (created) undo.push(() => request(indexedDB.deleteDatabase(shape.name)));
        for (const { store, key } of mine) {
          const reply = db.objectStoreNames.contains(store.name) ? await fetchRecord(shape.name, store.name, key) : { skip: true };
          if (reply.skip) { skipped++; continue; }
          const tx = db.transaction(store.name, 'readwrite');
          const box = tx.objectStore(store.name);
          const before = await request(box.get(key));
          const done = new Promise((ok, fail) => { tx.oncomplete = ok; tx.onerror = tx.onabort = () => fail(tx.error || new Error('This browser is out of space.')); });
          if (box.keyPath === null) box.put(reply.value, key); else box.put(reply.value);
          await done;
          if (!created) undo.push(async () => {
            const back = await openExisting(shape.name);
            const box2 = back.transaction(store.name, 'readwrite').objectStore(store.name);
            await request(before === undefined ? box2.delete(key) : box2.keyPath === null ? box2.put(before, key) : box2.put(before));
            back.close();
          });
          moved++;
          show('Bringing your work over', 'Keep both tabs open until this finishes.', { progress: moved / items.length });
        }
      } finally { db.close(); }
    }
    for (const key of text) { keep(key); localStorage.setItem(key, manifest.local[key]); moved++; }
    if (plan.local.merge.length) {
      const backup = memoryBackup(manifest.local[MEMORY_KEY]);
      if (backup) {
        await loadMyStuff();
        keep(MEMORY_KEY);
        const result = window.ClassroomOSMemory.importBackup(backup);
        if (!result.ok) throw new Error(result.why);
        moved++;
      }
    }
  } catch (error) {
    await putBack().catch(() => {});
    throw error?.name === 'QuotaExceededError' ? new Error('This browser is out of space.') : error;
  }
  return { moved, skipped, putBack };
}

const failed = (error) => {
  show('Your work didn’t move', `${error?.message || 'Something went wrong.'} Nothing was lost: it is all still at the old address.`, {
    actions: [{ label: 'Try again', main: true, run: () => location.reload() }, carryOn(false)],
  });
};

async function finish(manifest, plan, useOld) {
  show('Bringing your work over', 'Keep both tabs open until this finishes.', { progress: 0 });
  const result = await bring(manifest, plan, useOld);
  send({ type: 'done' });
  const left = result.skipped ? ` ${result.skipped === 1 ? 'One item' : `${result.skipped} items`} couldn’t be copied, but ${result.skipped === 1 ? 'it is' : 'they are'} still at the old address.` : '';
  show(result.moved ? 'Your work is here' : 'Everything was already here', `${result.moved ? 'Everything this browser saved at the old address is ready to use.' : 'There was nothing new to copy.'}${left}`, {
    actions: [carryOn(), ...(result.moved ? [{ label: 'Undo the move', run: async () => {
      try { await result.putBack(); send({ type: 'undone' }); } catch (error) { failed(error); return; }
      show('The move was undone', 'This site is back to how it was, and your work is still at the old address.', { actions: [carryOn()] });
    } }] : [])],
  });
}

async function start(manifest) {
  show('Bringing your work over', 'Checking what this browser has saved…');
  const plan = await look(manifest);
  const clashes = [...new Set([...plan.local.ask, ...plan.records.ask.map((i) => i.shape.name)].map(nameOf))].sort();
  if (!clashes.length) return finish(manifest, plan, false);
  show('Which work do you want to keep?', 'These have different work saved at each address. Everything else comes over either way.', {
    list: clashes,
    actions: [
      { label: 'Use my work from the old site', main: true, run: () => finish(manifest, plan, true).catch(failed) },
      { label: 'Keep what’s here', run: () => finish(manifest, plan, false).catch(failed) },
    ],
  });
}

addEventListener('message', (event) => {
  if (event.origin !== OLD_SITE || !oldPage || event.source !== oldPage || event.data?.app !== APP) return;
  if (event.data.type === 'record') waiting.get(event.data.id)?.(event.data);
  else if (event.data.type === 'manifest' && !started) { started = true; start(event.data).catch(failed); }
});

if (oldPage) {
  send({ type: 'ready' });
  setTimeout(() => { if (!started) failed(new Error('The old site didn’t answer.')); }, 20000);
} else {
  show('Move your work from the old site', 'Work you saved at mrscandrett.github.io stays in this browser until you bring it here. Start from the old address, on the same computer and in the same browser you used before.', {
    actions: [{ label: 'Open the old site', main: true, href: `${OLD_SITE}/?move` }, carryOn(false)],
  });
}
