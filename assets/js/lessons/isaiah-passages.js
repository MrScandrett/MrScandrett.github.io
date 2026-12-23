/* Inline Scripture for the Isaiah lesson. Text comes from assets/data/bible/ (BSB, KJV, ASV; public domain),
   the same files the class Bible reader uses. Any element with data-passage="1:16-18; 6:1-8" is filled in. */
(() => {
  'use strict';
  const DATA = '../../assets/data/bible/';
  const BOOK = 'isaiah';
  const TRANSLATIONS = [
    ['bsb', 'BSB', 'Berean Standard Bible (2023)'],
    ['kjv', 'KJV', 'King James Version (1769)'],
    ['asv', 'ASV', 'American Standard Version (1901)']
  ];
  const cache = new Map();
  const targets = new Set();
  let tr = 'bsb';
  try {
    const saved = JSON.parse(localStorage.getItem('bible:progress:v1') || 'null');
    if (saved && TRANSLATIONS.some(t => t[0] === saved.tr)) tr = saved.tr;
  } catch (_) { /* no saved preference */ }

  const load = code => {
    if (!cache.has(code)) {
      const p = fetch(`${DATA}${code}/${BOOK}.json`).then(r => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      });
      p.catch(() => cache.delete(code));
      cache.set(code, p);
    }
    return cache.get(code);
  };

  // "1:16–18; 6:1–8" -> [{ch:1, from:16, to:18}, ...]
  const parse = spec => String(spec || '').split(';').map(part => {
    const m = part.trim().match(/^(\d+):(\d+)(?:\s*[–-]\s*(\d+))?$/);
    if (m) return { ch: +m[1], from: +m[2], to: +(m[3] || m[2]) };
    const chOnly = part.trim().match(/^(\d+)$/);
    if (chOnly) return { ch: +chOnly[1], from: 1, to: 12 };
    return null;
  }).filter(Boolean);

  const label = s => `Isaiah ${s.ch}:${s.from}${s.to > s.from ? '–' + s.to : ''}`;
  const readerHref = s => `../../bible.html#/read/${BOOK}/${s.ch}/${s.from}${s.to > s.from ? '-' + s.to : ''}`;

  async function render(el) {
    const segments = parse(el.dataset.passage || '');
    el.classList.add('isa-passage');
    el.replaceChildren();
    let book;
    try {
      book = await load(tr);
    } catch (_) {
      const p = document.createElement('p');
      p.textContent = 'The passage text could not load. ';
      const a = document.createElement('a');
      a.href = readerHref(segments[0] || { ch: 1, from: 1, to: 1 });
      a.textContent = 'Open it in the Bible reader →';
      p.append(a);
      el.append(p);
      return;
    }
    segments.forEach(s => {
      const wrap = document.createElement('div');
      wrap.className = 'isa-passage-seg';
      const head = document.createElement('p');
      head.className = 'isa-passage-head';
      const name = document.createElement('strong');
      name.textContent = label(s);
      const open = document.createElement('a');
      open.href = readerHref(s);
      open.className = 'isa-passage-open';
      open.textContent = 'Read in the Bible reader →';
      open.setAttribute('aria-label', `Read ${label(s)} in the Bible reader`);
      head.append(name, open);
      const body = document.createElement('p');
      body.className = 'isa-verses';
      const chapter = book[s.ch - 1] || [];
      const end = Math.min(s.to, chapter.length);
      for (let v = s.from; v <= end; v++) {
        const sup = document.createElement('sup');
        sup.textContent = v;
        body.append(sup, document.createTextNode(`${chapter[v - 1]} `));
      }
      wrap.append(head, body);
      el.append(wrap);
    });
    const t = TRANSLATIONS.find(x => x[0] === tr);
    const credit = document.createElement('p');
    credit.className = 'isa-passage-credit';
    credit.textContent = `${t[2]}. Public domain.`;
    el.append(credit);
  }

  async function renderCompare(container, spec) {
    const segments = parse(spec);
    container.replaceChildren();
    let loaded;
    try {
      loaded = await Promise.all(TRANSLATIONS.map(([code]) => load(code)));
    } catch (_) {
      const p = document.createElement('p');
      p.textContent = 'Could not load translations right now. Try opening the passage in the Bible reader.';
      container.append(p);
      return;
    }
    TRANSLATIONS.forEach(([code, short, fullName], idx) => {
      const card = document.createElement('article');
      card.className = `isa-tr-card isa-tr-card--${code}`;
      const h = document.createElement('h4');
      const badge = document.createElement('span');
      badge.className = 'isa-tr-badge';
      badge.textContent = short;
      h.append(badge, document.createTextNode(` ${fullName}`));
      card.append(h);
      const book = loaded[idx];
      segments.forEach(s => {
        const p = document.createElement('p');
        p.className = 'isa-verses';
        const chapter = book[s.ch - 1] || [];
        const end = Math.min(s.to, chapter.length);
        for (let v = s.from; v <= end; v++) {
          const sup = document.createElement('sup');
          sup.textContent = v;
          p.append(sup, document.createTextNode(`${chapter[v - 1]} `));
        }
        card.append(p);
      });
      container.append(card);
    });
  }

  function mount(el, spec) {
    if (spec) el.dataset.passage = spec;
    targets.add(el);
    return render(el);
  }

  function setTranslation(code) {
    tr = code;
    document.querySelectorAll('.isa-tr-select').forEach(s => { s.value = code; });
    targets.forEach(el => {
      if (el.isConnected && (el.closest('details') ? el.closest('details').open : true)) {
        render(el);
      }
    });
  }

  // Fill in details blocks the first time they open (or after a translation change).
  document.addEventListener('toggle', e => {
    const d = e.target;
    if (!(d instanceof HTMLDetailsElement) || !d.open) return;
    d.querySelectorAll('[data-passage]').forEach(el => {
      targets.add(el);
      render(el);
    });
  }, true);

  document.querySelectorAll('.isa-tr-select').forEach(select => {
    TRANSLATIONS.forEach(([code, short, name]) => {
      const o = document.createElement('option');
      o.value = code;
      o.textContent = `${short} · ${name}`;
      select.append(o);
    });
    select.value = tr;
    select.addEventListener('change', () => setTranslation(select.value));
  });

  document.querySelectorAll('[data-passage]').forEach(el => {
    if (!el.closest('details')) mount(el);
  });

  window.IsaiahPassages = { mount, renderCompare, setTranslation };
})();
