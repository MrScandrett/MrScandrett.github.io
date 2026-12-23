/* Autosave for the Stage Mapper: pure (storage is passed in), so it is tested without a browser.
 *
 * Three keys under one name:
 *   <key>           the show itself, { show, liveCue, credit }   (small; always tried first)
 *   <key>:media     the pictures, [{ id, name, data }]            (large; may not fit)
 *   <key>:history   up to `keep` older snapshots of the show, newest last
 *
 * Nothing here throws. write() says what happened, so the page can tell the operator
 * instead of silently losing work when the browser's storage is full or blocked. */

export function createAutosave({ storage, key, keep = 8, minGapMs = 30000, now = () => Date.now() }) {
  const HIST = `${key}:history`, MEDIA = `${key}:media`;
  let lastMediaKey = null;

  const get = (k) => { try { return storage.getItem(k); } catch { return null; } };
  const set = (k, v) => { try { storage.setItem(k, v); return true; } catch { return false; } };
  const del = (k) => { try { storage.removeItem(k); } catch { /* blocked */ } };
  const parse = (s, d) => { try { const v = JSON.parse(s); return v ?? d; } catch { return d; } };

  const loadHistory = () => {
    const h = parse(get(HIST), []);
    return Array.isArray(h) ? h.filter((e) => e && typeof e.t === 'number' && typeof e.json === 'string') : [];
  };

  function pushHistory(json) {
    let h = loadHistory();
    const last = h[h.length - 1];
    if (last && (last.json === json || now() - last.t < minGapMs)) return;
    h.push({ t: now(), json });
    h = h.slice(-keep);
    // History is the first thing to give up when space runs short: halve it until it fits.
    while (h.length && !set(HIST, JSON.stringify(h))) h = h.slice(Math.ceil(h.length / 2));
    if (!h.length) del(HIST);
  }

  return {
    /* payload = { show, liveCue, credit }. media is a function returning [{ id, name, data }];
       it only runs when mediaKey (e.g. the picture ids joined) differs from the last write, so
       big data URLs aren't re-serialised on every nudge of a corner. */
    write(payload, media = () => [], mediaKey = '') {
      const json = JSON.stringify(payload);
      let ok = set(key, json);
      if (!ok) { del(HIST); ok = set(key, json); }   // free the history's space and retry once
      if (!ok) return { ok: false, mediaSaved: false };
      pushHistory(json);
      let mediaSaved = true;
      if (mediaKey !== lastMediaKey) {
        const list = media();
        if (!list.length) { del(MEDIA); lastMediaKey = mediaKey; }
        else if (set(MEDIA, JSON.stringify(list))) lastMediaKey = mediaKey;
        else mediaSaved = false;   // keep whatever was stored before; report it
      }
      return { ok: true, mediaSaved };
    },
    read() {
      const s = get(key);
      return s ? parse(s, null) : null;
    },
    readMedia() {
      const m = parse(get(MEDIA), []);
      return Array.isArray(m) ? m : [];
    },
    /* Newest first: [{ t, data }] with data = { show, liveCue, credit }. */
    history() {
      return loadHistory().map((e) => ({ t: e.t, data: parse(e.json, null) })).filter((e) => e.data?.show).reverse();
    },
    clear() { del(key); del(MEDIA); del(HIST); lastMediaKey = null; },
  };
}
