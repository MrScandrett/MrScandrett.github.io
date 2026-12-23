/* Script Reader: the Show Binder's e-reader for scripts.
 *
 * Read the production's script on paper-style pages, highlight lines, write notes, and mark
 * cues in the margin the way a stage manager marks a prompt book. Select text and right-click
 * (or use the bar that appears over a selection, for touch screens) to send it to another desk
 * as a note or a cue: Cue Sheets, Stage Plotting, Projection Mapping and the Show Cue Desk each
 * show what was sent in their Show binder dialog and add it to their own document.
 *
 * Storage: one localStorage record per production (ScriptReaderCore.storageKey), holding the
 * script text and every annotation. The desks write back only `accepted[desk]` dates.
 * Maths, parsing and validation live in script-reader-core.js (tests/script-reader.test.mjs).
 */
(() => {
  'use strict';
  const Core = window.ScriptReaderCore;
  const app = document.querySelector('[data-script-reader]');
  if (!Core || !app) return;

  const $ = sel => app.querySelector(sel);
  const production = (window.showProduction && window.showProduction.title) || '';
  const KEY = Core.storageKey(production);
  const PREFS = 'classroomos:script-reader:prefs';
  const SAMPLE = new URL('../../../data/scripts/the-lighthouse-keeper.txt', document.currentScript.src).href;
  const DESK_KEYS = Object.keys(Core.DESKS);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => new Date().toISOString();
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/[^\w-]/g, '');

  const els = {
    pages: $('.sr-pages'), scenes: $('.sr-scenes ol'), list: $('.sr-list'), status: $('#sr-status'),
    pageNow: $('[data-page-now]'), find: $('#sr-find'), findCount: $('[data-find-count]'),
    file: $('#script-file'), production: $('[data-production]'), empty: $('.sr-empty'),
    menu: document.querySelector('.sr-menu'), bubble: document.querySelector('.sr-bubble'),
    compose: document.querySelector('.sr-compose'), paste: document.querySelector('.sr-paste'),
    filter: $('[data-filter]'), counts: $('[data-counts]'), running: $('[data-running-order]')
  };

  let record = null;            // { version, production, source, text, annotations, lastPage, updated }
  let parsed = { lines: [], pages: 0, scenes: [] };
  let lineEls = [];
  let pending = null;           // the selection the menu / composer acts on: { start, end, quote }
  let editing = null;           // the annotation being edited in the composer
  let currentPage = 1;

  // ------------------------------------------------------------------ storage

  function load() {
    try { return Core.cleanRecord(JSON.parse(localStorage.getItem(KEY))); } catch { return null; }
  }
  let saveTimer = 0;
  function save(message) {
    if (!record) return;
    record.updated = now();
    record.production = production;
    clearTimeout(saveTimer);
    try {
      localStorage.setItem(KEY, JSON.stringify(record));
      if (message) say(message);
    } catch {
      say('This browser would not save the script (storage full or blocked). Attach it to the binder or download it before you leave.');
    }
  }
  const saveSoon = () => { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(), 600); };
  function say(text) { els.status.textContent = text; }

  const prefs = (() => { try { return JSON.parse(localStorage.getItem(PREFS)) || {}; } catch { return {}; } })();
  function savePrefs() { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch {} }
  function applyPrefs() {
    const size = Math.min(1.6, Math.max(0.8, Number(prefs.size) || 1));
    app.style.setProperty('--sr-scale', size);
    app.dataset.paper = prefs.booth ? 'booth' : 'day';
    app.dataset.flags = prefs.margin === false ? 'off' : 'on';
    $('[data-booth]').setAttribute('aria-pressed', String(!!prefs.booth));
    $('[data-margin]').setAttribute('aria-pressed', String(prefs.margin !== false));
  }

  // ------------------------------------------------------------------ drawing the script

  const annsOnLine = i => record.annotations.filter(a => !a.lost && a.start.line <= i && a.end.line >= i);
  const byId = id => record && record.annotations.find(a => a.id === id);

  function draw() {
    parsed = record ? Core.parseScript(record.text) : { lines: [], pages: 0, scenes: [] };
    els.empty.hidden = !!record;
    els.pages.hidden = !record;
    app.classList.toggle('has-script', !!record);
    lineEls = [];
    const frag = document.createDocumentFragment();
    let page = null;
    parsed.lines.forEach((line, i) => {
      if (!page || Number(page.dataset.page) !== line.page) {
        page = document.createElement('article');
        page.className = 'sr-page';
        page.dataset.page = line.page;
        page.setAttribute('aria-label', 'Page ' + line.page);
        const num = document.createElement('div');
        num.className = 'sr-page-num';
        num.setAttribute('aria-hidden', 'true');
        num.textContent = line.page + '.';
        page.append(num);
        frag.append(page);
      }
      const row = document.createElement('div');
      row.className = 'sr-line k-' + line.kind;
      row.dataset.line = i;
      row.innerHTML = '<span class="sr-flag" aria-hidden="true"></span><span class="sr-text"></span>';
      page.append(row);
      lineEls[i] = row;
    });
    els.pages.replaceChildren(frag);
    parsed.lines.forEach((_, i) => drawLine(i));
    drawFlags();
    drawScenes();
    drawList();
    observePages();
    els.production.textContent = production || 'Unassigned draft';
  }

  // One line: its text split into runs, each run wrapped in a mark for the annotations over it.
  function drawLine(i) {
    const line = parsed.lines[i], row = lineEls[i];
    if (!line || !row) return;
    const text = row.querySelector('.sr-text');
    const anns = annsOnLine(i);
    const cuts = line.speakerEnd ? anns.concat([{ id: '__speaker', start: { line: i, offset: 0 }, end: { line: i, offset: line.speakerEnd } }]) : anns;
    const runs = Core.segmentsForLine(i, line.text.length, cuts);
    const frag = document.createDocumentFragment();
    for (const run of runs) {
      const piece = line.text.slice(run.from, run.to);
      const ids = run.ids.filter(id => id !== '__speaker');
      let node = document.createTextNode(piece);
      if (ids.length) {
        const top = ids.map(byId).filter(Boolean).sort((a, b) => (a.kind === 'cue') - (b.kind === 'cue') || a.created.localeCompare(b.created)).pop();
        const mark = document.createElement('mark');
        mark.className = 'sr-mark c-' + top.color + ' k-' + top.kind + (ids.length > 1 ? ' is-stacked' : '');
        mark.dataset.ids = ids.join(' ');
        mark.append(node);
        node = mark;
      }
      if (run.ids.includes('__speaker')) { const b = document.createElement('b'); b.append(node); node = b; }
      frag.append(node);
    }
    text.replaceChildren(frag);
  }

  // Margin flags, as a stage manager writes them: "SB LX 3" a line ahead, "LX 3 GO" at the
  // trigger, ✎ beside a note. Several cues on one line read as one call: "LX 3 + SND 2 GO".
  // On paper the hover text isn't there, so under each marked line a print-only note spells
  // out what the flags mean: each cue's action and trigger, each note's text.
  function drawFlags() {
    for (const row of lineEls) {
      if (!row) continue;
      row.querySelector('.sr-flag').textContent = '';
      row.querySelector('.sr-annot')?.remove();
    }
    const go = new Map(), sb = new Map(), notes = new Map();
    const push = (map, key, val) => { if (!map.has(key)) map.set(key, []); map.get(key).push(val); };
    for (const a of record ? record.annotations : []) {
      if (a.lost) continue;
      if (a.kind === 'cue') {
        push(go, a.start.line, a);
        const s = Core.standbyLineFor(parsed.lines, a.start.line);
        if (s >= 0) push(sb, s, a);
      } else if (a.kind === 'note') push(notes, a.start.line, a);
    }
    const keys = new Set([...go.keys(), ...sb.keys(), ...notes.keys()]);
    for (const i of keys) {
      const flag = lineEls[i] && lineEls[i].querySelector('.sr-flag');
      if (!flag) continue;
      const label = list => list.map(a => Core.cueLabel(a.cue)).join(' + ');
      if (sb.has(i)) flag.append(chip('sb', 'SB ' + label(sb.get(i)), sb.get(i)[0]));
      if (go.has(i)) flag.append(chip('go', label(go.get(i)) + ' GO', go.get(i)[0]));
      if (notes.has(i)) flag.append(chip('note', '✎' + (notes.get(i).length > 1 ? notes.get(i).length : ''), notes.get(i)[0]));
      const said = [
        ...(go.get(i) || []).map(a => [Core.cueLabel(a.cue) + ' GO', [a.cue.action, a.cue.trigger && 'on “' + a.cue.trigger + '”'].filter(Boolean).join(' · ')]),
        ...(notes.get(i) || []).filter(a => a.note).map(a => ['✎', a.note])
      ];
      if (said.length) {
        const annot = document.createElement('span');
        annot.className = 'sr-annot';
        annot.setAttribute('aria-hidden', 'true');   // the notes list already says this on screen
        for (const [head, body] of said) {
          const p = document.createElement('span');
          p.innerHTML = `<b>${esc(head)}</b> ${esc(body)}`;
          annot.append(p);
        }
        lineEls[i].append(annot);
      }
    }
  }
  function chip(kind, text, ann) {
    const s = document.createElement('span');
    s.className = 'sr-chip ' + kind;
    s.textContent = text;
    s.dataset.id = ann.id;
    s.title = ann.kind === 'cue' ? (ann.cue.action || Core.cueLabel(ann.cue)) : ann.note;
    return s;
  }

  function drawScenes() {
    els.scenes.replaceChildren(...parsed.scenes.map(s => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<span>${esc(s.title)}</span><small>p. ${s.page}</small>`;
      b.onclick = () => goToLine(s.line);
      li.append(b);
      return li;
    }));
    if (!parsed.scenes.length) els.scenes.innerHTML = '<li class="sr-muted">No scene headings found. Lines starting “Act”, “Scene”, “INT.” or “EXT.” become scenes.</li>';
    els.running.hidden = !production || !parsed.scenes.length;
  }

  // ------------------------------------------------------------------ the notes & cues list

  function locationOf(a) {
    const line = parsed.lines[a.start.line];
    if (!line || a.lost) return 'Lost its line';
    const scene = parsed.scenes[line.scene];
    return 'p. ' + line.page + (scene ? ' · ' + scene.title : '');
  }

  function drawList() {
    const filter = els.filter.value;
    const all = record ? record.annotations.slice().sort((a, b) => (!!a.lost - !!b.lost) || Core.compare(a.start, b.start)) : [];
    const shown = all.filter(a => filter === 'all' || (filter === 'sent' ? a.desks.length : filter === 'lost' ? a.lost : a.kind === filter));
    const n = k => all.filter(a => a.kind === k).length;
    els.counts.textContent = all.length ? `${n('cue')} cues · ${n('note')} notes · ${n('highlight')} highlights` : '';
    els.list.replaceChildren(...shown.map(a => {
      const li = document.createElement('li');
      li.className = 'sr-item k-' + a.kind + ' c-' + a.color + (a.lost ? ' is-lost' : '');
      const head = a.kind === 'cue' ? Core.cueLabel(a.cue) : a.kind === 'note' ? 'Note' : 'Highlight';
      const body = a.kind === 'cue' ? a.cue.action : a.note;
      const desks = a.desks.map(d => {
        const done = a.accepted[d];
        return `<span class="sr-desk${done ? ' is-done' : ''}" title="${done ? 'Added ' + esc(new Date(done).toLocaleString()) : 'Waiting in that desk’s Show binder'}">${esc(Core.DESKS[d])}${done ? ' ✓' : ''}</span>`;
      }).join('');
      li.innerHTML = `<button type="button" class="sr-item-go" data-go="${esc(a.id)}">
          <span class="sr-item-head"><strong>${esc(head)}</strong><small>${esc(locationOf(a))}</small></span>
          <q>${esc(a.quote)}</q>${body ? `<span class="sr-item-body">${esc(body)}</span>` : ''}</button>
        ${desks ? `<span class="sr-item-desks">${desks}</span>` : ''}
        <span class="sr-item-actions"><button type="button" data-edit="${esc(a.id)}">Edit</button><button type="button" data-delete="${esc(a.id)}">Delete</button></span>`;
      return li;
    }));
    if (!shown.length) {
      const li = document.createElement('li');
      li.className = 'sr-muted';
      li.textContent = !all.length ? 'Select words in the script, then right-click (or use the bar above the selection) to highlight, add a note or mark a cue.' : 'Nothing in this view.';
      els.list.append(li);
    }
  }

  els.list.addEventListener('click', e => {
    const go = e.target.closest('[data-go]'), edit = e.target.closest('[data-edit]'), del = e.target.closest('[data-delete]');
    if (go) { const a = byId(go.dataset.go); if (a && !a.lost) flash(a); }
    if (edit) openCompose(null, byId(edit.dataset.edit));
    if (del) remove(byId(del.dataset.delete));
  });
  els.filter.addEventListener('change', drawList);

  // ------------------------------------------------------------------ navigation

  // Scroll only the pages pane (scrollIntoView would also move the lesson page around it).
  function scrollPane(el, where, smooth) {
    const pane = els.pages;
    const top = el.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop;
    const target = where === 'center' ? top - pane.clientHeight / 2 + el.offsetHeight / 2 : top - 12;
    pane.scrollTo({ top: Math.max(0, target), behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
  }
  function goToLine(i, smooth = true) {
    if (lineEls[i]) scrollPane(lineEls[i], 'center', smooth);
  }
  function goToPage(n) {
    const page = els.pages.querySelector(`.sr-page[data-page="${n}"]`);
    if (page) scrollPane(page, 'start', false);
  }
  function flash(a) {
    goToLine(a.start.line);
    const marks = els.pages.querySelectorAll('mark[data-ids]');
    for (const m of marks) if (m.dataset.ids.split(' ').includes(a.id)) {
      m.classList.remove('is-flash'); void m.offsetWidth; m.classList.add('is-flash');
    }
  }
  let observer = null;
  function observePages() {
    observer?.disconnect();
    const pageCount = parsed.pages;
    const update = n => {
      currentPage = n;
      els.pageNow.textContent = pageCount ? `p. ${n} of ${pageCount}` : '';
      if (record && record.lastPage !== n) { record.lastPage = n; saveSoon(); }
    };
    update(Math.min(record ? record.lastPage : 1, pageCount) || 1);
    if (!pageCount || !('IntersectionObserver' in window)) return;
    const visible = new Map();
    observer = new IntersectionObserver(entries => {
      for (const e of entries) visible.set(Number(e.target.dataset.page), e.intersectionRatio);
      let best = 0, ratio = 0;
      for (const [n, r] of visible) if (r > ratio) { best = n; ratio = r; }
      if (best) update(best);
    }, { root: els.pages, threshold: [0, 0.25, 0.5, 0.75, 1] });
    els.pages.querySelectorAll('.sr-page').forEach(p => observer.observe(p));
  }
  $('[data-prev]').onclick = () => goToPage(Math.max(1, currentPage - 1));
  $('[data-next]').onclick = () => goToPage(Math.min(parsed.pages, currentPage + 1));
  els.pages.addEventListener('keydown', e => {
    if (e.target !== els.pages) return;
    if (e.key === 'PageDown' || e.key === 'ArrowRight') { e.preventDefault(); goToPage(Math.min(parsed.pages, currentPage + 1)); }
    if (e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); goToPage(Math.max(1, currentPage - 1)); }
  });

  // ------------------------------------------------------------------ find

  let matches = [], matchAt = -1;
  function find(step) {
    const q = els.find.value.trim().toLowerCase();
    const hl = window.CSS && CSS.highlights;
    if (hl) hl.delete('sr-find');
    matches = [];
    if (q.length >= 2) {
      parsed.lines.forEach((line, i) => {
        const t = line.text.toLowerCase();
        for (let at = t.indexOf(q); at >= 0; at = t.indexOf(q, at + q.length)) matches.push({ line: i, from: at, to: at + q.length });
      });
    }
    if (!matches.length) { els.findCount.textContent = q.length >= 2 ? 'None' : ''; matchAt = -1; return; }
    matchAt = step === 0 ? Math.max(0, matches.findIndex(m => (parsed.lines[m.line] || {}).page >= currentPage)) : (matchAt + step + matches.length) % matches.length;
    els.findCount.textContent = `${matchAt + 1} of ${matches.length}`;
    if (hl && typeof Highlight === 'function') {
      const ranges = matches.slice(0, 2000).map(m => domRange(m.line, m.from, m.to)).filter(Boolean);
      hl.set('sr-find', new Highlight(...ranges));
      const cur = domRange(matches[matchAt].line, matches[matchAt].from, matches[matchAt].to);
      if (cur) hl.set('sr-find-now', new Highlight(cur));
    }
    goToLine(matches[matchAt].line, false);
  }
  els.find.addEventListener('input', () => find(0));
  els.find.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); find(e.shiftKey ? -1 : 1); } });
  $('[data-find-next]').onclick = () => find(1);

  // A DOM Range over characters [from, to) of one line's text.
  function domRange(i, from, to) {
    const text = lineEls[i] && lineEls[i].querySelector('.sr-text');
    if (!text) return null;
    const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let pos = 0, started = false;
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const len = n.data.length;
      if (!started && from <= pos + len) { range.setStart(n, from - pos); started = true; }
      if (started && to <= pos + len) { range.setEnd(n, to - pos); return range; }
      pos += len;
    }
    return null;
  }

  // ------------------------------------------------------------------ selection → script position

  function offsetIn(row, node, offset) {
    const text = row.querySelector('.sr-text');
    if (!text.contains(node)) {
      // The point is in the margin flag (before the text) or past the end.
      return row.querySelector('.sr-flag').contains(node) ? 0 : text.textContent.length;
    }
    const r = document.createRange();
    r.setStart(text, 0);
    r.setEnd(node, offset);
    return r.toString().length;
  }
  function selectionRange() {
    const sel = getSelection();
    if (!record || !sel || sel.isCollapsed || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    if (!els.pages.contains(range.commonAncestorContainer)) return null;
    const rowOf = node => (node.nodeType === 1 ? node : node.parentElement).closest('.sr-line');
    let startRow = rowOf(range.startContainer), endRow = rowOf(range.endContainer);
    let start, end;
    if (startRow) start = { line: Number(startRow.dataset.line), offset: offsetIn(startRow, range.startContainer, range.startOffset) };
    if (endRow) end = { line: Number(endRow.dataset.line), offset: offsetIn(endRow, range.endContainer, range.endOffset) };
    if (!start || !end) {
      // The selection starts or ends between lines (a page edge): use the lines it touches.
      const touched = lineEls.filter(r => r && range.intersectsNode(r));
      if (!touched.length) return null;
      start ||= { line: Number(touched[0].dataset.line), offset: 0 };
      end ||= { line: Number(touched.at(-1).dataset.line), offset: parsed.lines[Number(touched.at(-1).dataset.line)].text.length };
    }
    return Core.normalizeRange(parsed.lines, start, end);
  }

  // ------------------------------------------------------------------ annotate

  function create(kind, range, extra) {
    const a = Core.cleanAnnotation(Object.assign({
      id: newId(), kind, start: range.start, end: range.end, quote: range.quote,
      color: prefs.color || 'yellow', created: now(), desks: [], accepted: {}
    }, extra));
    if (!a) return null;
    if (a.desks.length) a.sent = now();
    record.annotations.push(a);
    redraw(a);
    return a;
  }
  function redraw(a) {
    for (let i = a.start.line; i <= a.end.line; i++) drawLine(i);
    drawFlags();
    drawList();
    save();
  }
  function remove(a) {
    if (!a) return;
    const waiting = a.desks.filter(d => !a.accepted[d]);
    if (waiting.length && !confirm(`Delete this ${a.kind}? It is still waiting in ${waiting.map(d => Core.DESKS[d]).join(', ')}.`)) return;
    record.annotations.splice(record.annotations.indexOf(a), 1);
    if (a.lost) { drawList(); save(); } else redraw(a);
    say('Deleted. Anything a desk already added stays in that desk.');
  }
  function highlight(range, color) {
    prefs.color = color; savePrefs();
    // Re-colour a highlight that covers exactly this text instead of stacking another.
    const same = record.annotations.find(a => a.kind === 'highlight' && !a.lost && Core.compare(a.start, range.start) === 0 && Core.compare(a.end, range.end) === 0);
    if (same) { same.color = color; redraw(same); return same; }
    return create('highlight', range, { color });
  }

  // ------------------------------------------------------------------ the right-click menu

  function hideMenu() { els.menu.hidden = true; }
  function placeAt(el, x, y) {
    el.hidden = false;
    const r = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
    el.style.left = Math.max(8, Math.min(x, vw - r.width - 8)) + 'px';
    el.style.top = Math.max(8, Math.min(y, vh - r.height - 8)) + 'px';
  }
  function openMenu(x, y, range, target) {
    pending = range;
    const ann = !range && target ? byId(target) : null;
    if (!range && !ann) return false;
    hideBubble();
    const quote = range ? range.quote : ann.quote;
    const short = quote.length > 48 ? quote.slice(0, 45).trimEnd() + '…' : quote;
    const items = [];
    if (range) {
      items.push(`<div class="sr-menu-quote">“${esc(short)}”</div>`);
      items.push(`<div class="sr-menu-row" role="group" aria-label="Highlight">${Core.COLORS.map(c => `<button type="button" role="menuitem" class="sr-swatch c-${c}" data-act="hl" data-color="${c}" aria-label="Highlight ${c}"></button>`).join('')}</div>`);
      items.push(`<button type="button" role="menuitem" data-act="note">✎ Add note…</button>`);
      items.push(`<button type="button" role="menuitem" data-act="cue"><b class="sr-go">GO</b> Mark a cue here…</button>`);
      items.push(`<div class="sr-menu-label">Send as a note to</div>`);
      for (const d of DESK_KEYS) items.push(`<button type="button" role="menuitem" data-act="send" data-desk="${d}">→ ${esc(Core.DESKS[d])}</button>`);
      items.push(`<button type="button" role="menuitem" data-act="send" data-desk="all">→ Every desk</button>`);
      items.push(`<hr><button type="button" role="menuitem" data-act="copy">Copy with page reference</button>`);
      items.push(`<button type="button" role="menuitem" data-act="find">Find “${esc(short.slice(0, 24))}” in the script</button>`);
    } else {
      items.push(`<div class="sr-menu-quote">${esc(ann.kind === 'cue' ? Core.cueLabel(ann.cue) : ann.kind === 'note' ? 'Note' : 'Highlight')} · “${esc(short)}”</div>`);
      items.push(`<div class="sr-menu-row" role="group" aria-label="Colour">${Core.COLORS.map(c => `<button type="button" role="menuitem" class="sr-swatch c-${c}" data-act="recolor" data-color="${c}" aria-label="Colour ${c}"></button>`).join('')}</div>`);
      items.push(`<button type="button" role="menuitem" data-act="edit">${ann.kind === 'highlight' ? 'Add a note or send it…' : 'Edit…'}</button>`);
      items.push(`<button type="button" role="menuitem" data-act="delete">Delete ${esc(ann.kind)}</button>`);
    }
    els.menu.innerHTML = items.join('');
    els.menu.dataset.ann = ann ? ann.id : '';
    placeAt(els.menu, x, y);
    els.menu.querySelector('button').focus({ preventScroll: true });
    return true;
  }

  els.pages.addEventListener('contextmenu', e => {
    const range = selectionRange();
    const mark = e.target.closest('mark[data-ids], .sr-chip');
    const target = mark ? (mark.dataset.id || mark.dataset.ids.split(' ').pop()) : null;
    // With no selection and no annotation under the pointer, the browser's own menu stays.
    if (openMenu(e.clientX, e.clientY, range, target)) e.preventDefault();
  });
  // Keyboard: the Menu key or Shift+F10 opens it at the selection.
  document.addEventListener('keydown', e => {
    if (!(e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10'))) return;
    const range = selectionRange();
    if (!range) return;
    e.preventDefault();
    const r = getSelection().getRangeAt(0).getBoundingClientRect();
    openMenu(r.left, r.bottom + 6, range, null);
  });

  els.menu.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const ann = byId(els.menu.dataset.ann);
    const range = pending;
    hideMenu();
    act(b.dataset.act, range, ann, b.dataset);
  });
  els.menu.addEventListener('keydown', e => {
    const buttons = [...els.menu.querySelectorAll('button')];
    const i = buttons.indexOf(document.activeElement);
    if (e.key === 'Escape') { hideMenu(); els.pages.focus({ preventScroll: true }); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); buttons[(i + 1) % buttons.length].focus(); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); buttons[(i - 1 + buttons.length) % buttons.length].focus(); }
    e.stopPropagation();
  });
  document.addEventListener('pointerdown', e => {
    if (!els.menu.hidden && !els.menu.contains(e.target)) hideMenu();
  });
  window.addEventListener('scroll', hideMenu, true);

  async function act(what, range, ann, data) {
    if (what === 'hl') { highlight(range, data.color); clearSelection(); say('Highlighted.'); }
    else if (what === 'note') openCompose(range, null, { kind: 'note' });
    else if (what === 'cue') openCompose(range, null, { kind: 'cue' });
    else if (what === 'send') openCompose(range, null, { kind: 'note', desks: data.desk === 'all' ? DESK_KEYS : [data.desk] });
    else if (what === 'copy') {
      const who = Core.speakerOf(parsed.lines, range.start.line);
      const text = `${locationFor(range.start.line)} — ${who ? who + ': ' : ''}“${range.quote}”`;
      try { await navigator.clipboard.writeText(text); say('Copied: ' + text); } catch { say(text); }
    } else if (what === 'find') { els.find.value = range.quote.slice(0, 60); find(0); els.find.focus(); }
    else if (what === 'recolor' && ann) { ann.color = data.color; redraw(ann); }
    else if (what === 'edit' && ann) openCompose(null, ann);
    else if (what === 'delete' && ann) remove(ann);
  }
  function locationFor(i) {
    const line = parsed.lines[i];
    const scene = line && parsed.scenes[line.scene];
    return 'p. ' + (line ? line.page : '?') + (scene ? ' · ' + scene.title : '');
  }
  function clearSelection() { getSelection().removeAllRanges(); hideBubble(); }

  // ------------------------------------------------------------------ the selection bar (touch, and a hint for mouse users)

  function hideBubble() { els.bubble.hidden = true; }
  let bubbleTimer = 0;
  document.addEventListener('selectionchange', () => {
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      const range = selectionRange();
      if (!range || !els.menu.hidden) { hideBubble(); return; }
      const r = getSelection().getRangeAt(0).getBoundingClientRect();
      pending = range;
      els.bubble.hidden = false;
      const b = els.bubble.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      els.bubble.style.left = Math.max(8, Math.min(r.left + r.width / 2 - b.width / 2, vw - b.width - 8)) + 'px';
      els.bubble.style.top = (r.top > b.height + 16 ? r.top - b.height - 8 : r.bottom + 8) + 'px';
    }, 180);
  });
  els.bubble.addEventListener('pointerdown', e => e.preventDefault());   // keep the selection
  els.bubble.addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const range = pending || selectionRange();
    if (!range) return;
    if (b.dataset.act === 'more') { const r = els.bubble.getBoundingClientRect(); openMenu(r.left, r.bottom + 4, range, null); return; }
    hideBubble();
    act(b.dataset.act, range, null, { color: prefs.color || 'yellow' });
  });

  // ------------------------------------------------------------------ the composer (note / cue)

  const form = els.compose.querySelector('form');
  function setKind(kind) {
    form.kind.value = kind;
    els.compose.dataset.kind = kind;
    els.compose.querySelector('h2').textContent = editing ? (kind === 'cue' ? 'Edit cue' : 'Edit note') : (kind === 'cue' ? 'Mark a cue' : 'Note on this line');
  }
  function openCompose(range, ann, opts = {}) {
    editing = ann || null;
    const a = ann || {};
    const r = ann ? { start: ann.start, end: ann.end, quote: ann.quote } : range;
    if (!r) return;
    pending = r;
    const kind = opts.kind || (a.kind === 'cue' ? 'cue' : 'note');
    setKind(kind);
    els.compose.querySelector('[data-quote]').textContent = `${locationFor(r.start.line)} — “${r.quote}”`;
    form.note.value = a.note || '';
    const dept = a.cue ? a.cue.dept : (prefs.dept || 'LX');
    form.dept.value = dept;
    form.number.value = a.cue ? a.cue.number : Core.nextCueNumber(record.annotations, dept, r.start);
    form.action.value = a.cue ? a.cue.action : '';
    const sbIndex = Core.standbyLineFor(parsed.lines, r.start.line);
    form.standby.placeholder = sbIndex >= 0 ? parsed.lines[sbIndex].text.trim().slice(0, 120) : 'Self-cued';
    form.standby.value = a.cue && typeof a.cue.standby === 'string' ? a.cue.standby : '';
    const who = Core.speakerOf(parsed.lines, r.start.line);
    form.trigger.placeholder = (who ? who + ': ' : '') + 'on “' + (r.quote.length > 50 ? r.quote.slice(0, 47) + '…' : r.quote) + '”';
    form.trigger.value = a.cue ? a.cue.trigger : '';
    const desks = ann ? ann.desks : opts.desks || (kind === 'cue' ? Core.department(dept).desks : []);
    for (const d of DESK_KEYS) {
      const box = form.querySelector(`[name="desk"][value="${d}"]`);
      box.checked = desks.includes(d);
      const done = ann && ann.accepted[d];
      box.closest('label').querySelector('small').textContent = done ? 'added ' + new Date(done).toLocaleDateString() : '';
    }
    form.querySelector('[data-delete]').hidden = !ann;
    hideBubble();
    els.compose.showModal();
    (kind === 'cue' ? (ann ? form.action : form.dept) : form.note).focus();
  }
  form.addEventListener('change', e => {
    if (e.target.name === 'kind') setKind(e.target.value);
    if (e.target.name === 'dept') {
      prefs.dept = form.dept.value; savePrefs();
      if (!editing || editing.kind !== 'cue' || editing.cue.dept !== form.dept.value) form.number.value = Core.nextCueNumber(record.annotations.filter(a => a !== editing), form.dept.value, pending.start);
      // Default desks follow the department until the student changes them.
      if (!editing) for (const d of DESK_KEYS) form.querySelector(`[name="desk"][value="${d}"]`).checked = Core.department(form.dept.value).desks.includes(d);
    }
  });
  form.querySelector('[data-cancel]').onclick = () => els.compose.close();
  form.querySelector('[data-delete]').onclick = () => { const a = editing; els.compose.close(); remove(a); };
  els.compose.addEventListener('keydown', e => e.stopPropagation());
  form.addEventListener('submit', e => {
    e.preventDefault();
    const kind = form.kind.value;
    const desks = [...form.querySelectorAll('[name="desk"]:checked')].map(b => b.value);
    const fields = { note: form.note.value.trim(), desks };
    if (kind === 'cue') {
      fields.cue = { dept: form.dept.value, number: form.number.value.trim() || '1', action: form.action.value.trim(), trigger: form.trigger.value.trim() };
      if (form.standby.value.trim()) fields.cue.standby = form.standby.value.trim();
      const clash = record.annotations.find(a => a !== editing && a.kind === 'cue' && a.cue.dept === fields.cue.dept && a.cue.number === fields.cue.number);
      if (clash && !confirm(`${Core.cueLabel(fields.cue)} is already marked on ${locationOf(clash)}. Use the same number twice?`)) { form.number.focus(); return; }
    }
    let a = editing;
    if (a) {
      const wasSent = a.desks.slice();
      Object.assign(a, { kind, note: fields.note, desks });
      if (kind === 'cue') a.cue = fields.cue; else delete a.cue;
      if (desks.some(d => !wasSent.includes(d))) a.sent = now();
      // An edited item goes back into the desks' inboxes so they see the change.
      if (desks.length) a.accepted = Object.fromEntries(Object.entries(a.accepted).filter(([d]) => desks.includes(d)));
      Object.assign(a, Core.cleanAnnotation(a));
      redraw(a);
    } else {
      a = create(kind, pending, fields);
    }
    els.compose.close();
    clearSelection();
    if (!a) return;
    const where = desks.map(d => Core.DESKS[d]).join(', ');
    say((kind === 'cue' ? Core.cueLabel(a.cue) + ' marked' : 'Note saved') + (where ? '. Sent to ' + where + ': open that desk’s Show binder to add it.' : '.'));
  });

  // ------------------------------------------------------------------ loading a script

  function replaceScript(text, source) {
    const clean = Core.normalizeText(text);
    if (!clean.trim()) { say('That file has no text in it. A scanned PDF needs to be typed or run through OCR first.'); return; }
    const old = record ? record.annotations : [];
    if (record && old.length && !confirm(`Replace “${record.source || 'this script'}” with “${source}”? Your ${old.length} notes, highlights and cues will look for their lines in the new version.`)) return;
    const next = Core.parseScript(clean);
    let lost = 0;
    for (const a of old) {
      const moved = Core.resolveAnchor(next.lines, a);
      if (moved) { a.start = moved.start; a.end = moved.end; a.lost = false; } else { a.lost = true; lost++; }
    }
    record = { version: 1, production, source: String(source).slice(0, 200), text: clean, annotations: old, lastPage: 1, updated: now() };
    save();
    draw();
    els.pages.scrollTop = 0;
    say(`Opened “${record.source}”: ${parsed.pages} pages, ${parsed.scenes.length} scenes.` + (old.length ? ` ${old.length - lost} of ${old.length} marks found their lines${lost ? `; ${lost} lost theirs (filter: Lost their line)` : ''}.` : ''));
  }

  const VENDOR = new URL('../../vendor/pdfjs/', document.currentScript.src).href;
  async function pdfText(file) {
    const pdfjs = await import(VENDOR + 'pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = VENDOR + 'pdf.worker.min.mjs';
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), cMapUrl: VENDOR + 'cmaps/', cMapPacked: true, standardFontDataUrl: VENDOR + 'standard_fonts/', wasmUrl: VENDOR + 'wasm/', isEvalSupported: false, fontExtraProperties: true });
    const pdf = await task.promise;
    const pages = [];
    const italic = new Map();   // pdf.js font id → is it an italic face?
    // Fonts reach this thread while a page's drawing instructions load; fontExtraProperties keeps
    // their bytes, which say whether the face is italic (published plays set stage directions in
    // italics with no brackets).
    const fontIsItalic = (page, id) => new Promise(resolve => {
      const done = font => resolve(!!font && (!!font.italic || Core.fontDataIsItalic(font.data)));
      const timer = setTimeout(() => done(null), 1500);
      try { page.commonObjs.get(id, font => { clearTimeout(timer); done(font); }); } catch { clearTimeout(timer); done(null); }
    });
    for (let n = 1; n <= Math.min(pdf.numPages, 400); n++) {
      say(`Reading PDF page ${n} of ${pdf.numPages}…`);
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      const fonts = [...new Set(content.items.map(it => it.fontName).filter(id => id && !italic.has(id)))];
      if (fonts.length) {
        try { await page.getOperatorList(); } catch { /* no font details: read it as plain text */ }
        for (const id of fonts) italic.set(id, await fontIsItalic(page, id));
      }
      pages.push(content.items.map(it => ({
        str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || it.height,
        // A slanted text matrix is italic drawn from an upright font.
        italic: !!italic.get(it.fontName) || (Math.abs(it.transform[2]) > 0.05 * Math.abs(it.transform[3]) && !it.transform[1])
      })));
      page.cleanup();
    }
    task.destroy();   // frees the worker and the fonts kept for the italic check
    return Core.pdfPagesToText(pages);
  }

  els.file.addEventListener('change', async () => {
    const file = els.file.files[0];
    els.file.value = '';
    if (!file) return;
    try {
      if (file.size > 40e6) throw Error('That file is too big for the reader (40 MB at most).');
      if (/\.json$/i.test(file.name)) {
        const data = JSON.parse(await file.text());
        if (data.format !== 'show-script') throw Error('That JSON isn’t a script from the Script Reader.');
        const restored = Core.cleanRecord(data);
        if (!restored) throw Error('That script file is damaged.');
        if (record && record.annotations.length && !confirm('Open this saved copy instead of the script here? Notes and cues here are replaced by the copy’s.')) return;
        record = restored; save(); draw();
        say(`Opened the saved copy of “${record.source}” with ${record.annotations.length} marks.`);
      } else if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
        replaceScript(await pdfText(file), file.name);
      } else if (/\.(docx?|pages|odt|rtf)$/i.test(file.name)) {
        throw Error('Save the script as PDF or plain text (.txt) first, then open that.');
      } else {
        replaceScript(await file.text(), file.name);
      }
    } catch (err) {
      say(err.message || 'Could not open that file.');
    }
  });
  $('[data-open-file]').onclick = () => els.file.click();
  app.querySelectorAll('[data-open-sample]').forEach(b => b.onclick = async () => {
    try {
      const res = await fetch(SAMPLE);
      if (!res.ok) throw Error();
      replaceScript(await res.text(), 'The Lighthouse Keeper (practice script)');
    } catch { say('Could not load the practice script.'); }
  });
  app.querySelectorAll('[data-open-paste]').forEach(b => b.onclick = () => { els.paste.showModal(); els.paste.querySelector('textarea').focus(); });
  app.querySelectorAll('[data-open-choose]').forEach(b => b.onclick = () => els.file.click());
  els.paste.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target;
    els.paste.close();
    replaceScript(f.text.value, f.title.value.trim() || 'Pasted script');
    f.text.value = '';
  });
  els.paste.querySelector('[data-cancel]').onclick = () => els.paste.close();
  els.paste.addEventListener('keydown', e => e.stopPropagation());
  $('[data-download]').onclick = () => {
    if (!record) return;
    const blob = new Blob([JSON.stringify(Object.assign({ format: 'show-script' }, record))], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (record.source || 'script').replace(/\.[a-z]{2,8}$/i, '').replace(/[^\w-]+/g, '-').slice(0, 50) + '.showscript.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  $('[data-print]').onclick = () => window.print();

  // The script's scene headings become the production's running order in the Show Binder,
  // so every desk files its work under the same scene names.
  els.running.onclick = () => {
    try {
      const key = 'classroomos:show-binder:v1';
      const state = JSON.parse(localStorage.getItem(key) || '{}');
      const list = Array.isArray(state.productions) ? state.productions : [];
      const entry = list.find(p => p && String(p.title || '').trim().toLowerCase() === production.toLowerCase());
      if (!entry) throw Error();
      const scenes = parsed.scenes.map(s => s.title).filter(t => !/^(?:INTERMISSION|INTERVAL)$/i.test(t)).slice(0, 80);
      const had = Array.isArray(entry.scenes) ? entry.scenes.length : 0;
      if (had && !confirm(`Replace the binder’s running order (${had} scenes) with the ${scenes.length} scenes from this script?`)) return;
      entry.scenes = scenes;
      localStorage.setItem(key, JSON.stringify(Object.assign(state, { productions: list })));
      say(`The Show Binder’s running order is now this script’s ${scenes.length} scenes.`);
    } catch { say('Open this production from the Show Binder first, then try again.'); }
  };

  // ------------------------------------------------------------------ view controls

  $('[data-size-down]').onclick = () => { prefs.size = Math.max(0.8, (Number(prefs.size) || 1) - 0.1); savePrefs(); applyPrefs(); };
  $('[data-size-up]').onclick = () => { prefs.size = Math.min(1.6, (Number(prefs.size) || 1) + 0.1); savePrefs(); applyPrefs(); };
  $('[data-booth]').onclick = () => { prefs.booth = !prefs.booth; savePrefs(); applyPrefs(); };
  $('[data-margin]').onclick = () => { prefs.margin = prefs.margin === false; savePrefs(); applyPrefs(); };

  // ------------------------------------------------------------------ the binder

  // Attach a revision: the script and every mark, as one file the reader can open again.
  window.captureShowDocument = () => {
    if (!record) throw Error('Open a script first.');
    const marks = record.annotations.filter(a => !a.lost);
    const cues = marks.filter(a => a.kind === 'cue').length;
    return {
      file: new Blob([JSON.stringify(Object.assign({ format: 'show-script' }, record))], { type: 'application/json' }),
      name: 'script.showscript.json',
      reference: [record.source, parsed.pages + ' pages', cues + ' cues', (marks.length - cues) + ' notes and highlights', 'reading p. ' + currentPage].join(' · ')
    };
  };

  // A desk added something: pick up its "accepted" dates without disturbing what's open here.
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !record) return;
    let other;
    try { other = Core.cleanRecord(JSON.parse(e.newValue)); } catch { return; }
    if (!other) return;
    for (const a of record.annotations) {
      const b = other.annotations.find(x => x.id === a.id);
      if (b) a.accepted = Object.assign({}, a.accepted, b.accepted);
    }
    drawList();
  });

  // ------------------------------------------------------------------ start

  applyPrefs();
  record = load();
  draw();
  const params = new URLSearchParams(location.search);
  const moment = (params.get('moment') || '').trim().toLowerCase();
  const sceneHit = moment && parsed.scenes.find(s => s.title.toLowerCase() === moment);
  if (sceneHit) goToLine(sceneHit.line, false);
  else if (record && record.lastPage > 1) goToPage(record.lastPage);
  const focusId = params.get('mark');
  if (focusId && byId(focusId)) setTimeout(() => flash(byId(focusId)), 300);
  if (record) say(`“${record.source}” · ${parsed.pages} pages · ${record.annotations.length} marks. Select words and right-click to mark them.`);
})();
