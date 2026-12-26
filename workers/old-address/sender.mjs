// The page at the old address. Built into one self-contained file by scripts/build/build-old-address.mjs.
import { APP, NEW_SITE, MOVED_KEY, samePage, hasHandle, request, openExisting, describeDatabases } from '../../assets/js/site-move/move-core.mjs';

const $ = (id) => document.getElementById(id);
const target = samePage(location);
let other = null, watching = 0;

// The old site kept offline copies of its pages. Drop them, or this browser could keep showing them.
async function dropOldSite() {
  for (const reg of (await navigator.serviceWorker?.getRegistrations?.()) || []) await reg.unregister();
  if (globalThis.caches) for (const name of await caches.keys()) if (name.startsWith('classroomos-')) await caches.delete(name);
}

function savedText() {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k !== MOVED_KEY) out[k] = localStorage.getItem(k); }
  return out;
}

async function anythingSaved() {
  try { if (Object.keys(savedText()).length) return true; } catch { return false; } // storage is switched off
  return (await describeDatabases().catch(() => [])).length > 0;
}

function say(text, busy = false) {
  $('status').textContent = text;
  $('move').disabled = busy;
}

async function record({ db: name, store, key }) {
  const db = await openExisting(name);
  if (!db) return { skip: true };
  try {
    const value = await request(db.transaction(store).objectStore(store).get(key));
    return value === undefined || hasHandle(value) ? { skip: true } : { value };
  } finally { db.close(); }
}

async function answer(message) {
  const send = (body) => other.postMessage({ app: APP, ...body }, NEW_SITE);
  if (message.type === 'ready') {
    say('Copying your work to the new site. Keep both tabs open.', true);
    send({ type: 'manifest', local: savedText(), dbs: await describeDatabases() });
  } else if (message.type === 'get') {
    let body = { skip: true };
    try { body = await record(message); } catch { /* unreadable: say so rather than stall */ }
    try { send({ type: 'record', id: message.id, ...body }); } catch { send({ type: 'record', id: message.id, skip: true }); }
  } else if (message.type === 'done') {
    clearInterval(watching);
    try { localStorage.setItem(MOVED_KEY, new Date().toISOString()); } catch { /* full: the page simply asks again */ }
    $('ask').hidden = true;
    $('finished').hidden = false;
    $('finished-title').focus();
  } else if (message.type === 'undone') {
    localStorage.removeItem(MOVED_KEY);
    $('finished').hidden = true;
    $('ask').hidden = false;
    say('The move was undone. Your work is still here.');
  }
}

addEventListener('message', (event) => {
  if (event.origin !== NEW_SITE || !other || event.source !== other || event.data?.app !== APP) return;
  answer(event.data).catch(() => say('Something went wrong reading your work. Nothing was lost. Please try again.'));
});

$('move').addEventListener('click', () => {
  const to = target.slice(NEW_SITE.length);
  other = window.open(`${NEW_SITE}/move-in.html?to=${encodeURIComponent(to)}`, '_blank');
  if (!other) { say('Your browser blocked the new tab. Allow pop-ups for this page, then press the button again.'); return; }
  say('Opening the new site…', true);
  clearInterval(watching);
  watching = setInterval(() => {
    if (!other.closed) return;
    clearInterval(watching);
    say('The new site was closed before it finished. Nothing was lost. You can try again.');
  }, 1000);
});

for (const link of document.querySelectorAll('[data-go]')) link.href = target;

(async () => {
  dropOldSite().catch(() => {});
  let moved = false;
  try { moved = !!localStorage.getItem(MOVED_KEY); } catch { /* storage is switched off */ }
  const asked = new URLSearchParams(location.search).has('move');
  if (!asked && (moved || !(await anythingSaved()))) { location.replace(target); return; }
  document.body.classList.remove('is-checking');
})();
