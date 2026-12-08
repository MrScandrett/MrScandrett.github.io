/* DMX Lighting & Addressing lab: page wiring. Pure DMX maths live in dmx-patch.js (DmxPatch). */
(function () {
  'use strict';
  const D = window.DmxPatch;
  if (!D) return;
  const $ = (id) => document.getElementById(id);
  const KEY = 'classroomos-dmx-patch-v1';
  const TYPES = Object.keys(D.PROFILES);
  const STATUS_MARK = { ok: '✓', note: 'ℹ', warn: '!', error: '✕' };
  const STATUS_WORD = { ok: 'Patched', note: 'Doubled', warn: 'Check', error: 'Fault' };
  const LOOK_NAMES = {
    opening: 'Act I Opening',
    ruth: 'Ruth’s Solo',
    moonlight: 'Moonlight + Haze',
    'test-sl-wash': 'Test SL Wash',
    'test-mover-color': 'Test Mover 1',
    blackout: 'Blackout',
  };

  const clone = (rig) => rig.map((f) => Object.assign({}, f));
  let state = { version: 1, patch: clone(D.PIRATES_RIG), meta: {}, universe: 1, selected: 13 };
  let activeTab = 'patch';
  let consoleMode = 'fixture';
  let rawStart = 1;
  let activeLook = 'opening';
  let challengeMode = '';
  let undoStack = [];
  let dipStreak = 0;

  function validState(s) {
    return s && s.version === 1 && Array.isArray(s.patch) && s.patch.length <= 200 &&
      s.patch.every((f) => f && typeof f === 'object' && D.PROFILES[f.type] && D.PROFILES[f.type].modes[f.mode] &&
        (f.address === null || f.address === undefined || Number.isFinite(f.address)) && typeof (f.label || '') === 'string');
  }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (validState(saved)) state = Object.assign(state, saved);
  } catch (e) { /* private window: the lab still works */ }

  let buffers = D.applyPresetLook(state.patch, activeLook);

  let saveTimer = 0;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        $('save-status').textContent = 'Your patch saves on this browser and device.';
      } catch (e) {
        $('save-status').textContent = 'This browser cannot save your patch. Print or export before you leave.';
      }
    }, 250);
  }

  function pushUndo() {
    undoStack.push(clone(state.patch));
    if (undoStack.length > 30) undoStack.shift();
    $('undo-patch').disabled = undoStack.length === 0;
  }

  const node = (tag, props, text) => {
    const n = document.createElement(tag);
    if (props) Object.keys(props).forEach((k) => { if (k === 'class') n.className = props[k]; else n.setAttribute(k, props[k]); });
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const colorOf = (f) => (D.PROFILES[f.type] || {}).color || '#888';
  const nameOf = (f, i) => (f && f.label) || ('Fixture ' + (i + 1));
  const toInt = (v) => { const s = String(v).trim(); if (s === '') return null; const n = Number(s); return Number.isFinite(n) ? n : null; };
  const td = (child) => { const c = node('td'); c.appendChild(child); return c; };

  /* ── tabs ── */
  const TAB_IDS = ['patch', 'stage', 'dip', 'line'];
  function setTab(id) {
    if (!TAB_IDS.includes(id)) id = 'patch';
    activeTab = id;
    TAB_IDS.forEach((t) => {
      const btn = $('tab-' + t);
      const panel = $('panel-' + t);
      const on = t === id;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    });
    if (id === 'stage') {
      requestAnimationFrame(() => {
        if (stageCanvas) stageCanvas.resize();
        if (barCanvas) barCanvas.resize();
        renderConsole();
        drawBarMonitor();
      });
    } else if (id === 'dip') {
      populateDipFixtures();
    } else if (id === 'line') {
      drawLine();
      drawRate();
    }
  }
  const tabBar = document.querySelector('#patch-lab [role="tablist"]');
  TAB_IDS.forEach((t) => {
    $('tab-' + t).addEventListener('click', () => setTab(t));
  });
  if (tabBar) {
    tabBar.addEventListener('keydown', (e) => {
      const idx = TAB_IDS.indexOf(activeTab);
      if (idx < 0) return;
      let next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % TAB_IDS.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + TAB_IDS.length) % TAB_IDS.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = TAB_IDS.length - 1;
      if (next >= 0) {
        e.preventDefault();
        setTab(TAB_IDS[next]);
        $('tab-' + TAB_IDS[next]).focus();
      }
    });
  }

  /* ── universe map: 512 cells built once ── */
  const map = $('dmx-map');
  const cells = [];
  for (let a = 1; a <= D.UNIVERSE_SIZE; a++) {
    const c = node('div', { class: 'dmx-cell' + (a % 10 === 1 ? ' tens' : ''), 'data-n': String(a), title: 'Channel ' + a });
    c.addEventListener('click', () => {
      $('lookup-address').value = a;
      const owners = D.whoIs(state.patch, state.universe, a);
      if (owners.length) {
        state.selected = owners[0].index;
        refresh();
        const tr = rows.querySelector('tr[data-i="' + state.selected + '"]');
        if (tr) tr.scrollIntoView({ block: 'nearest' });
      } else {
        lookup();
      }
    });
    map.appendChild(c);
    cells.push(c);
  }

  /* ── patch table ── */
  const rows = $('patch-rows');
  function renderRows() {
    rows.textContent = '';
    state.patch.forEach((f, i) => {
      const tr = node('tr', { 'data-i': String(i) });
      const num = node('td');
      const sw = node('span', { class: 'dmx-swatch', 'aria-hidden': 'true' });
      sw.style.setProperty('--c', colorOf(f));
      num.append(sw, document.createTextNode(String(i + 1)));
      tr.appendChild(num);

      const label = node('input', { 'data-f': 'label', 'aria-label': 'Fixture ' + (i + 1) + ' name', maxlength: '60' });
      label.value = f.label || '';
      tr.appendChild(td(label));

      const type = node('select', { 'data-f': 'type', 'aria-label': 'Fixture ' + (i + 1) + ' type' });
      TYPES.forEach((t) => { const o = node('option', { value: t }, D.PROFILES[t].short); if (t === f.type) o.selected = true; type.appendChild(o); });
      tr.appendChild(td(type));

      const mode = node('select', { 'data-f': 'mode', 'aria-label': 'Fixture ' + (i + 1) + ' mode' });
      Object.keys(D.PROFILES[f.type].modes).forEach((m) => { const o = node('option', { value: m }, D.PROFILES[f.type].modes[m].name); if (m === f.mode) o.selected = true; mode.appendChild(o); });
      tr.appendChild(td(mode));

      const uni = node('input', { 'data-f': 'universe', type: 'number', min: '1', max: '8', step: '1', inputmode: 'numeric', 'aria-label': 'Fixture ' + (i + 1) + ' universe' });
      uni.value = f.universe || 1;
      tr.appendChild(td(uni));

      const addr = node('input', { 'data-f': 'address', type: 'number', min: '1', max: '512', step: '1', inputmode: 'numeric', placeholder: '—', 'aria-label': 'Fixture ' + (i + 1) + ' start address' });
      addr.value = f.address === null || f.address === undefined ? '' : f.address;
      tr.appendChild(td(addr));

      tr.appendChild(node('td', { class: 'dmx-uses' }));

      const last = node('td', { class: 'dmx-row-actions' });
      const st = node('span', { class: 'dmx-status' });
      st.append(node('b', { 'aria-hidden': 'true' }), node('span', { class: 'visually-hidden' }));
      const fixBtn = node('button', { type: 'button', class: 'dmx-fix-btn', hidden: '', title: 'Move to next clean address' }, 'Fix');
      fixBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const others = state.patch.filter((_, idx) => idx !== i);
        const size = D.footprint(f.type, f.mode);
        const align = Number($('auto-align').value) || 1;
        let targetUni = f.universe || 1;
        let next = D.nextFree(others, targetUni, size, 1, align);
        if (!next) {
          targetUni += 1;
          next = D.nextFree(others, targetUni, size, 1, 1);
        }
        if (next) {
          pushUndo();
          f.universe = targetUni;
          f.address = next;
          state.selected = i;
          state.universe = targetUni;
          renderRows();
          reapplyLook();
          refresh();
        }
      });
      const dupBtn = node('button', { type: 'button', class: 'dmx-dup', 'aria-label': 'Duplicate ' + nameOf(f, i), title: 'Duplicate fixture' }, '⧉');
      dupBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        pushUndo();
        const copy = Object.assign({}, f);
        copy.label = (f.label || 'Fixture') + ' copy';
        const size = D.footprint(copy.type, copy.mode);
        const align = Number($('auto-align').value) || 1;
        copy.address = D.nextFree(state.patch, copy.universe || 1, size, (f.address || 1) + size, align) ||
          D.nextFree(state.patch, copy.universe || 1, size, 1, align);
        state.patch.splice(i + 1, 0, copy);
        state.selected = i + 1;
        renderRows();
        reapplyLook();
        refresh();
      });
      const rm = node('button', { type: 'button', class: 'dmx-remove', 'aria-label': 'Remove ' + nameOf(f, i), title: 'Remove fixture' }, '✕');
      rm.addEventListener('click', (e) => {
        e.stopPropagation();
        pushUndo();
        state.patch.splice(i, 1);
        state.selected = state.patch.length ? Math.min(i, state.patch.length - 1) : -1;
        renderRows();
        reapplyLook();
        refresh();
      });
      last.append(st, fixBtn, dupBtn, rm);
      tr.appendChild(last);

      tr.addEventListener('focusin', () => { if (state.selected !== i) { state.selected = i; refresh(); } });
      tr.addEventListener('click', () => { if (state.selected !== i) { state.selected = i; refresh(); } });
      rows.appendChild(tr);
    });
  }

  let inputUndoArmed = true;
  rows.addEventListener('focusin', (e) => {
    if (e.target.matches('input, select')) inputUndoArmed = true;
  });
  rows.addEventListener('input', (e) => {
    const tr = e.target.closest('tr');
    if (!tr) return;
    const f = state.patch[Number(tr.dataset.i)];
    const field = e.target.dataset.f;
    if (!['label', 'universe', 'address'].includes(field)) return;
    if (inputUndoArmed) { pushUndo(); inputUndoArmed = false; }
    if (field === 'label') f.label = e.target.value;
    else if (field === 'universe') f.universe = Math.max(1, Math.min(8, Math.floor(toInt(e.target.value) || 1)));
    else if (field === 'address') f.address = toInt(e.target.value);
    reapplyLook();
    refresh();
  });
  rows.addEventListener('change', (e) => {
    const tr = e.target.closest('tr');
    if (!tr) return;
    const i = Number(tr.dataset.i);
    const f = state.patch[i];
    if (e.target.dataset.f === 'type') {
      pushUndo();
      f.type = e.target.value;
      f.mode = D.firstMode(f.type);
      renderRows();
      reapplyLook();
      refresh();
      const sel = rows.querySelector('tr[data-i="' + i + '"] select[data-f="type"]');
      if (sel) sel.focus();
    } else if (e.target.dataset.f === 'mode') {
      pushUndo();
      f.mode = e.target.value;
      reapplyLook();
      refresh();
    }
  });

  function reapplyLook() {
    if (activeLook) buffers = D.applyPresetLook(state.patch, activeLook);
  }

  /* ── selected fixture channel strip ── */
  function renderSelectedStrip(r) {
    const strip = $('dmx-sel-strip');
    strip.textContent = '';
    const f = state.selected >= 0 ? state.patch[state.selected] : null;
    if (!f) {
      strip.appendChild(node('span', { class: 'dmx-hint' }, 'Select a fixture row or map cell to inspect its channels.'));
      return;
    }
    const u = f.universe || 1;
    const chNames = D.channels(f.type, f.mode);
    const chMap = D.channelMap(state.patch, u);
    const buf = buffers[u] || D.createUniverseBuffer();
    const head = node('div', { class: 'dmx-sel-head' });
    head.appendChild(node('strong', null, nameOf(f, state.selected)));
    const links = node('span', { class: 'dmx-sel-links' });
    const stageBtn = node('button', { type: 'button', class: 'dmx-link-btn' }, 'Stage faders →');
    stageBtn.addEventListener('click', () => { setTab('stage'); });
    const dipBtn = node('button', { type: 'button', class: 'dmx-link-btn' }, 'DIP →');
    dipBtn.addEventListener('click', () => {
      if (Number.isInteger(f.address) && f.address >= 1 && f.address <= 511) {
        target = null;
        $('dip-check').hidden = true;
        $('dip-hint-btn').hidden = true;
        $('dip-hint-box').hidden = true;
        $('dip-address').value = f.address;
        setDip(f.address);
        showDip();
      }
      setTab('dip');
      if (Number.isInteger(f.address) && f.address <= 511) $('dip-fixture-pick').value = String(state.selected);
    });
    links.append(stageBtn, dipBtn);
    head.appendChild(links);
    strip.appendChild(head);

    const chips = node('div', { class: 'dmx-sel-chips' });
    if (!Number.isInteger(f.address)) {
      chips.appendChild(node('span', { class: 'dmx-ch-chip warn' }, 'Unpatched (' + chNames.length + ' ch needed)'));
    } else {
      chNames.forEach((param, k) => {
        const slot = f.address + k;
        const offEnd = slot > D.UNIVERSE_SIZE;
        const owners = !offEnd && slot >= 1 ? (chMap[slot - 1] || []) : [];
        const distinct = new Set(owners.map((o) => o.index));
        const doubled = distinct.size > 1 && owners.every((o) => {
          const g = state.patch[o.index];
          return g.type === f.type && g.mode === f.mode && g.address === f.address;
        });
        const clash = distinct.size > 1 && !doubled;
        const val = !offEnd && slot >= 1 ? buf[slot - 1] : 0;
        const chip = node('span', { class: 'dmx-ch-chip' + (offEnd || clash ? ' bad' : doubled ? ' note' : '') });
        chip.textContent = slot + ' ' + param + (val ? ' · ' + val : '');
        chips.appendChild(chip);
      });
    }
    strip.appendChild(chips);
    if (r && r.fixtures[state.selected] && r.fixtures[state.selected].notes.length) {
      strip.appendChild(node('div', { class: 'dmx-sel-note' }, r.fixtures[state.selected].notes.join(' · ')));
    }
  }

  /* ── refresh computed state ── */
  function refresh() {
    const r = D.analyze(state.patch);

    rows.querySelectorAll('tr').forEach((tr) => {
      const i = Number(tr.dataset.i);
      const f = state.patch[i];
      if (!f) return;
      const s = D.span(f);
      const fx = r.fixtures[i];
      tr.classList.toggle('sel', i === state.selected);
      tr.querySelector('.dmx-uses').textContent = s ? s.start + '–' + s.end + ' (' + s.size + ')' : D.footprint(f.type, f.mode) + ' ch';
      const st = tr.querySelector('.dmx-status');
      st.dataset.s = fx.status;
      st.querySelector('b').textContent = STATUS_MARK[fx.status];
      st.querySelector('span').textContent = STATUS_WORD[fx.status];
      st.title = fx.notes.join('; ');
      const fixBtn = tr.querySelector('.dmx-fix-btn');
      if (fixBtn) fixBtn.hidden = !(fx.status === 'error' || fx.status === 'warn');
    });

    /* universe picker */
    const used = new Set([1]);
    state.patch.forEach((f) => used.add(f.universe || 1));
    const pick = $('map-universe');
    const want = Array.from(used).sort((a, b) => a - b);
    if (pick.options.length !== want.length || want.some((u, k) => Number(pick.options[k].value) !== u)) {
      pick.textContent = '';
      want.forEach((u) => pick.appendChild(node('option', { value: String(u) }, String(u))));
    }
    if (!used.has(state.universe)) state.universe = 1;
    pick.value = String(state.universe);

    /* universe map */
    const chMap = D.channelMap(state.patch, state.universe);
    const sel = state.selected >= 0 && state.patch[state.selected] ? D.span(state.patch[state.selected]) : null;
    const buf = buffers[state.universe] || D.createUniverseBuffer();
    chMap.forEach((owners, k) => {
      const c = cells[k];
      const a = k + 1;
      c.className = 'dmx-cell' + (a % 10 === 1 ? ' tens' : '');
      c.style.removeProperty('--c');
      if (!owners) { c.title = 'Channel ' + a + ': free'; return; }
      const distinct = new Set(owners.map((o) => o.index));
      const doubled = distinct.size > 1 && owners.every((o) => {
        const f = state.patch[o.index], g = state.patch[owners[0].index];
        return f.type === g.type && f.mode === g.mode && f.address === g.address;
      });
      c.classList.add('used');
      if (distinct.size > 1 && !doubled) c.classList.add('clash');
      else {
        c.style.setProperty('--c', colorOf(state.patch[owners[0].index]));
        if (doubled) c.classList.add('doubled');
      }
      if (owners.some((o) => o.offset === 1)) c.classList.add('start');
      if (sel && sel.universe === state.universe && a >= sel.start && a <= sel.end) c.classList.add('sel');
      if (buf[k] > 0) c.classList.add('live');
      c.title = 'Channel ' + a + ': ' + owners.map((o) => nameOf(state.patch[o.index], o.index) + ' · ' + o.param).join(' + ') +
        (buf[k] ? ' (DMX ' + buf[k] + ')' : '');
    });

    const n = r.usage[state.universe] || 0;
    $('map-usage').textContent = n + ' / 512 used (' + (512 - n) + ' free)';
    $('map-usage-bar').style.width = ((n / 512) * 100).toFixed(1) + '%';
    map.setAttribute('aria-label', 'Universe ' + state.universe + ' map: ' + n + ' of 512 channels used' +
      (r.issues.some((x) => x.kind === 'overlap' && x.universe === state.universe) ? ', with overlapping channels shown striped red' : ''));

    /* legend */
    const leg = $('dmx-legend');
    leg.textContent = '';
    TYPES.filter((t) => state.patch.some((f) => f.type === t)).forEach((t) => {
      const s = node('span'); const i = node('i'); i.style.setProperty('--c', D.PROFILES[t].color);
      s.append(i, document.createTextNode(D.PROFILES[t].short)); leg.appendChild(s);
    });
    if (r.issues.some((x) => x.kind === 'overlap')) {
      const s = node('span'); const i = node('i'); i.style.background = 'repeating-linear-gradient(45deg,#ff766c 0 3px,#7a1f1a 3px 6px)';
      s.append(i, document.createTextNode('Overlap')); leg.appendChild(s);
    }
    if (r.issues.some((x) => x.kind === 'double')) {
      const s = node('span'); const i = node('i', { class: 'dmx-leg-double' });
      s.append(i, document.createTextNode('Doubled')); leg.appendChild(s);
    }

    /* fault-finder challenge banner */
    const faults = r.issues.filter((x) => x.level !== 'note');
    const banner = $('fault-banner');
    if (challengeMode === 'broken') {
      banner.hidden = false;
      const fixed = Math.max(0, 4 - faults.length);
      banner.className = 'dmx-fault-banner ' + (faults.length === 0 ? 'done' : 'active');
      banner.textContent = faults.length === 0
        ? '✓ Rushed load-in cleared! All 4 faults fixed — ready for focus call.'
        : 'Rushed load-in drill: ' + fixed + ' of 4 faults fixed (' + faults.length + ' remaining). Click any fault below or click Fix.';
    } else {
      banner.hidden = true;
    }

    /* issues box (clickable faults) */
    const box = $('patch-issues');
    box.textContent = '';
    box.className = 'te-readout ' + (faults.length ? 'bad' : 'good');
    if (!state.patch.length) {
      box.className = 'te-readout';
      box.textContent = 'No fixtures yet. Load the Pirates rig or add a fixture.';
    } else if (!r.issues.length) {
      box.textContent = 'Clean patch: every fixture has its own channels and fits inside its universe. Ready for focus call.';
    } else {
      box.appendChild(node('strong', null, faults.length ? faults.length + (faults.length === 1 ? ' fault' : ' faults') + ' to fix before focus call:' : 'No faults. One thing to know:'));
      const ul = node('ul');
      r.issues.forEach((x) => {
        const li = node('li');
        const btn = node('button', { type: 'button', class: 'dmx-issue-btn' },
          (x.level === 'note' ? 'ℹ ' : x.level === 'warn' ? '! ' : '✕ ') + x.message);
        btn.addEventListener('click', () => {
          if (x.fixtures && x.fixtures.length) {
            state.selected = x.fixtures[0];
            if (x.universe) state.universe = x.universe;
            refresh();
            const tr = rows.querySelector('tr[data-i="' + state.selected + '"]');
            if (tr) {
              tr.scrollIntoView({ block: 'nearest' });
              const addrIn = tr.querySelector('input[data-f="address"]');
              if (addrIn) addrIn.focus();
            }
          }
        });
        li.appendChild(btn);
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }

    const score = $('dmx-score');
    score.dataset.state = state.patch.length ? (faults.length ? 'bad' : 'ok') : '';
    score.textContent = state.patch.length ? (faults.length ? faults.length + (faults.length === 1 ? ' fault' : ' faults') : 'Patch clean ✓') : '';

    renderSelectedStrip(r);
    lookup();
    renderSheet();
    if (activeTab === 'stage') {
      renderConsole();
      drawBarMonitor();
    } else if (activeTab === 'dip') {
      populateDipFixtures();
    }
    save();
  }

  function lookup() {
    const a = toInt($('lookup-address').value);
    const out = $('lookup-result');
    cells.forEach((c) => c.classList.remove('look'));
    if (!Number.isInteger(a) || a < 1 || a > 512) { out.textContent = 'Pick a channel from 1 to 512.'; return; }
    cells[a - 1].classList.add('look');
    const buf = buffers[state.universe] || D.createUniverseBuffer();
    const val = buf[a - 1];
    const owners = D.whoIs(state.patch, state.universe, a);
    if (!owners.length) {
      out.textContent = 'U' + state.universe + ' ch ' + a + ': free (DMX ' + val + ').';
      return;
    }
    out.textContent = 'U' + state.universe + ' ch ' + a + ' (DMX ' + val + '): ' + owners.map((o) => {
      const f = state.patch[o.index];
      return nameOf(f, o.index) + ' → ' + o.param + ' (' + o.offset + '/' + D.footprint(f.type, f.mode) + ')';
    }).join(' AND ') + (owners.length > 1 && new Set(owners.map((o) => o.param)).size > 1 ? ' — collision!' : '.');
  }
  $('lookup-address').addEventListener('input', lookup);
  $('map-universe').addEventListener('change', (e) => { state.universe = Number(e.target.value) || 1; refresh(); });

  /* ── Live Stage & Console ── */
  const stageFrame = $('stage-frame');
  const stageCanvasEl = $('dmx-stage-canvas');
  const barCanvasEl = $('dmx-bar-canvas');
  let stageCanvas = null;
  let barCanvas = null;
  let stageTime = 0;

  if (window.SimKit && stageCanvasEl && barCanvasEl) {
    stageCanvas = window.SimKit.canvas2d(stageCanvasEl, { box: stageFrame });
    barCanvas = window.SimKit.canvas2d(barCanvasEl, { box: barCanvasEl.parentElement, height: 28 });
    window.SimKit.loop((dt) => {
      stageTime += dt;
      drawStage();
    }, { el: stageCanvasEl, maxDt: 0.05 });
  }

  function fixtureStagePos(f, idx, list, w, h) {
    const lbl = (f.label || '').toLowerCase();
    const byType = list.filter((x) => x.type === f.type);
    const ti = byType.indexOf(f);
    const total = Math.max(1, byType.length);
    if (f.type === 'cyc') {
      const x = w * (0.2 + ((ti + 0.5) / total) * 0.6);
      return { x, y: h * 0.42, tx: x, ty: h * 0.16 };
    }
    if (f.type === 'par') {
      const isLeft = /\bsl\b|stage.?left|\bl\b/.test(lbl) || (!/\bsr\b|stage.?right/.test(lbl) && ti % 2 === 1);
      const x = isLeft ? w * 0.87 : w * 0.13;
      const targetX = isLeft ? w * 0.62 : w * 0.38;
      return { x, y: h * 0.48 + (ti % 3) * 14, tx: targetX, ty: h * 0.78 };
    }
    if (f.type === 'ers') {
      const x = lbl.includes('ruth') || lbl.includes('dsc') ? w * 0.5 : (lbl.includes('arch') ? w * 0.64 : w * (0.35 + ((ti + 0.5) / total) * 0.3));
      return { x: w * (0.38 + ((ti + 0.5) / total) * 0.24), y: h * 0.08, tx: x, ty: h * 0.78 };
    }
    if (f.type === 'mover') {
      const x = w * (0.32 + ((ti + 0.5) / total) * 0.36);
      return { x, y: h * 0.13, tx: x, ty: h * 0.74 };
    }
    if (f.type === 'hazer') {
      return { x: w * 0.16, y: h * 0.72, tx: w * 0.5, ty: h * 0.66 };
    }
    /* dimmer / FOH */
    let areaX = w * (0.24 + ((ti + 0.5) / total) * 0.52);
    if (lbl.includes('dsr') || lbl.includes('area 1')) areaX = w * 0.3;
    else if (lbl.includes('dsc') || lbl.includes('area 2')) areaX = w * 0.5;
    else if (lbl.includes('dsl') || lbl.includes('area 3')) areaX = w * 0.7;
    return { x: areaX, y: h * 0.06, tx: areaX, ty: h * 0.79 };
  }

  function drawStage() {
    if (!stageCanvas) return;
    const ctx = stageCanvas.ctx;
    const w = stageCanvas.width;
    const h = stageCanvas.height;
    if (w < 10 || h < 10) return;

    ctx.clearRect(0, 0, w, h);

    /* backdrop + theatre frame */
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#070b12');
    sky.addColorStop(0.62, '#0d1522');
    sky.addColorStop(1, '#090d14');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    /* cyc drop rectangle */
    const cycX = w * 0.16, cycY = h * 0.17, cycW = w * 0.68, cycH = h * 0.43;
    ctx.fillStyle = '#0c131d';
    ctx.fillRect(cycX, cycY, cycW, cycH);

    const collisions = D.detectBufferCollisions(state.patch, buffers);
    const collidingFixtures = new Set();
    collisions.forEach((c) => c.owners.forEach((o) => collidingFixtures.add(o.index)));

    /* decode every fixture once per frame */
    const decoded = state.patch.map((f) => D.decodeFixture(f, buffers));

    /* 1. Cyc strips wash onto the upstage drop */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cycFixtures = state.patch.map((f, i) => ({ f, i, d: decoded[i] })).filter((x) => x.f.type === 'cyc' && x.d.active);
    cycFixtures.forEach((item, idx) => {
      const cellsList = item.d.cells || [item.d.rgb];
      const zoneW = cycW / Math.max(1, cycFixtures.length);
      const zx = cycX + idx * zoneW;
      const cellW = zoneW / cellsList.length;
      cellsList.forEach((c, ci) => {
        const lum = Math.max(c[0], c[1], c[2]) / 255;
        if (lum < 0.02) return;
        const grad = ctx.createLinearGradient(0, cycY + cycH, 0, cycY);
        grad.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${(0.75 * lum).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},${(0.18 * lum).toFixed(3)})`);
        ctx.fillStyle = grad;
        ctx.fillRect(zx + ci * cellW - 4, cycY, cellW + 8, cycH);
      });
    });
    ctx.restore();

    /* rocky shore silhouette (Pirates Act I scenery) */
    ctx.fillStyle = '#070a10';
    ctx.beginPath();
    ctx.moveTo(cycX, cycY + cycH);
    ctx.lineTo(cycX, cycY + cycH * 0.68);
    ctx.lineTo(cycX + cycW * 0.14, cycY + cycH * 0.56);
    ctx.lineTo(cycX + cycW * 0.28, cycY + cycH * 0.72);
    ctx.lineTo(cycX + cycW * 0.45, cycY + cycH * 0.78);
    ctx.lineTo(cycX + cycW * 0.62, cycY + cycH * 0.64);
    ctx.lineTo(cycX + cycW * 0.78, cycY + cycH * 0.48);
    ctx.lineTo(cycX + cycW * 0.9, cycY + cycH * 0.66);
    ctx.lineTo(cycX + cycW, cycY + cycH * 0.58);
    ctx.lineTo(cycX + cycW, cycY + cycH);
    ctx.closePath();
    ctx.fill();

    /* stage deck */
    const deckY = cycY + cycH;
    const deckGrad = ctx.createLinearGradient(0, deckY, 0, h);
    deckGrad.addColorStop(0, '#131a24');
    deckGrad.addColorStop(1, '#0c1018');
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(cycX, deckY);
    ctx.lineTo(cycX + cycW, deckY);
    ctx.lineTo(w * 0.96, h);
    ctx.lineTo(w * 0.04, h);
    ctx.closePath();
    ctx.fill();

    /* deck planks */
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (let k = 1; k <= 5; k++) {
      const t = k / 6;
      const y = deckY + (h - deckY) * t;
      const lx = cycX - (cycX - w * 0.04) * t;
      const rx = cycX + cycW + (w * 0.96 - (cycX + cycW)) * t;
      ctx.beginPath(); ctx.moveTo(lx, y); ctx.lineTo(rx, y); ctx.stroke();
    }

    /* overhead truss battens */
    ctx.strokeStyle = '#2d3b4e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.065); ctx.lineTo(w * 0.86, h * 0.065);
    ctx.moveTo(w * 0.22, h * 0.13); ctx.lineTo(w * 0.78, h * 0.13);
    ctx.stroke();

    /* performer silhouettes (DSR, DSC, DSL) */
    [0.31, 0.5, 0.69].forEach((px, pi) => {
      const x = w * px;
      const y = h * 0.78;
      ctx.fillStyle = '#18212e';
      ctx.beginPath(); ctx.arc(x, y - 34, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.roundRect(x - 8, y - 25, 16, 26, 5); ctx.fill();
      ctx.fillStyle = 'rgba(200,212,226,0.35)';
      ctx.font = '600 9px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(['DSR', 'DSC', 'DSL'][pi], x, y + 12);
    });

    /* 2. Additive light beams & pools */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    state.patch.forEach((f, i) => {
      const d = decoded[i];
      if (!d.active || f.type === 'cyc' || f.type === 'hazer') return;
      if (d.strobe > 0.08 && Math.sin(stageTime * (8 + d.strobe * 28)) < 0) return;

      const pos = fixtureStagePos(f, i, state.patch, w, h);
      const [r, g, b] = d.rgb;
      const alpha = Math.min(0.65, d.intensity * 0.55);

      let tx = pos.tx;
      let ty = pos.ty;
      let spread = 44;

      if (f.type === 'mover') {
        tx = w * (0.15 + d.pan * 0.7);
        ty = h * (0.48 + d.tilt * 0.42);
        spread = 22 + d.zoom * 42;
      } else if (f.type === 'ers') {
        spread = 34;
      } else if (f.type === 'par') {
        spread = 58;
      } else if (f.type === 'dimmer') {
        spread = 48;
      }

      const beams = f.type === 'mover' && d.prism ? [-28, 0, 28] : [0];
      beams.forEach((dx) => {
        const bx = tx + dx;
        const beamGrad = ctx.createLinearGradient(pos.x, pos.y, bx, ty);
        beamGrad.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.8).toFixed(3)})`);
        beamGrad.addColorStop(1, `rgba(${r},${g},${b},0.03)`);
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(pos.x - 5, pos.y);
        ctx.lineTo(pos.x + 5, pos.y);
        ctx.lineTo(bx + spread, ty);
        ctx.lineTo(bx - spread, ty);
        ctx.closePath();
        ctx.fill();

        const poolGrad = ctx.createRadialGradient(bx, ty, 2, bx, ty, spread * 1.1);
        poolGrad.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.95).toFixed(3)})`);
        poolGrad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = poolGrad;
        ctx.beginPath();
        ctx.ellipse(bx, ty, spread * 1.05, spread * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();

        /* gobo breakup dots inside mover pool */
        if (f.type === 'mover' && d.gobo > 0) {
          ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.45).toFixed(3)})`;
          const count = 4 + d.gobo;
          for (let gIdx = 0; gIdx < count; gIdx++) {
            const ang = (gIdx / count) * Math.PI * 2 + stageTime * d.goboRot * 2.5;
            ctx.beginPath();
            ctx.arc(bx + Math.cos(ang) * spread * 0.42, ty + Math.sin(ang) * spread * 0.14, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      });
    });
    ctx.restore();

    /* 3. Hazer atmospheric puffs */
    state.patch.forEach((f, i) => {
      if (f.type !== 'hazer') return;
      const d = decoded[i];
      if (!d.active) return;
      for (let p = 0; p < 7; p++) {
        const prog = ((stageTime * (0.06 + d.fan * 0.18) + p / 7) % 1);
        const hx = w * (0.14 + prog * 0.72);
        const hy = h * (0.68 - Math.sin(prog * Math.PI) * 0.14 + (p % 3 - 1) * 0.04);
        const rad = 28 + prog * 45;
        const hazeGrad = ctx.createRadialGradient(hx, hy, 4, hx, hy, rad);
        hazeGrad.addColorStop(0, `rgba(190,225,242,${(d.haze * 0.16 * (1 - prog * 0.4)).toFixed(3)})`);
        hazeGrad.addColorStop(1, 'rgba(190,225,242,0)');
        ctx.fillStyle = hazeGrad;
        ctx.beginPath();
        ctx.arc(hx, hy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    /* 4. Fixture hardware nodes + collision / selection indicators */
    state.patch.forEach((f, i) => {
      const pos = fixtureStagePos(f, i, state.patch, w, h);
      const d = decoded[i];
      const isSel = i === state.selected;
      const isClash = collidingFixtures.has(i);
      ctx.fillStyle = d.active ? `rgb(${d.rgb[0]},${d.rgb[1]},${d.rgb[2]})` : '#344558';
      ctx.strokeStyle = isClash ? '#ff6b57' : isSel ? '#f4c86d' : '#0b121b';
      ctx.lineWidth = isClash || isSel ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, f.type === 'mover' ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isClash) {
        ctx.fillStyle = '#ff9b92';
        ctx.font = '700 10px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('!', pos.x, pos.y - 10);
      }
    });

    /* update floating collision banner */
    const colBanner = $('stage-collision-banner');
    if (collisions.length) {
      colBanner.hidden = false;
      const chRange = collisions.length === 1
        ? 'Ch ' + collisions[0].channel
        : 'Ch ' + collisions[0].channel + '–' + collisions[collisions.length - 1].channel;
      const names = Array.from(new Set(collisions[0].owners.map((o) => o.label))).join(' + ');
      colBanner.textContent = '⚠ DMX COLLISION (' + chRange + '): ' + names;
    } else {
      colBanner.hidden = true;
    }
    $('stage-look-badge').textContent = 'Look: ' + (LOOK_NAMES[activeLook] || 'Custom');
  }

  function drawBarMonitor() {
    if (!barCanvas) return;
    const ctx = barCanvas.ctx;
    const w = barCanvas.width;
    const h = barCanvas.height;
    if (w < 10 || h < 5) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#070b11';
    ctx.fillRect(0, 0, w, h);

    $('stage-uni-label').textContent = String(state.universe);
    const buf = buffers[state.universe] || D.createUniverseBuffer();
    const chMap = D.channelMap(state.patch, state.universe);
    const colSet = new Set(D.detectBufferCollisions(state.patch, buffers).filter((c) => c.universe === state.universe).map((c) => c.channel));
    const slotW = w / 512;
    for (let k = 0; k < 512; k++) {
      const v = buf[k];
      if (!v) continue;
      const barH = Math.max(2, (v / 255) * (h - 2));
      if (colSet.has(k + 1)) ctx.fillStyle = '#ff6b57';
      else if (chMap[k] && chMap[k].length) ctx.fillStyle = colorOf(state.patch[chMap[k][0].index]);
      else ctx.fillStyle = '#6a7d93';
      ctx.fillRect(k * slotW, h - barH, Math.max(1, slotW), barH);
    }
  }

  function renderConsole() {
    const sel = $('stage-fixture-select');
    const prevIdx = state.selected >= 0 && state.selected < state.patch.length ? state.selected : 0;
    sel.textContent = '';
    state.patch.forEach((f, i) => {
      const s = D.span(f);
      const opt = node('option', { value: String(i) }, (i + 1) + '. ' + nameOf(f, i) + (s ? ' (U' + s.universe + ' · ' + s.start + ')' : ' (unpatched)'));
      if (i === prevIdx) opt.selected = true;
      sel.appendChild(opt);
    });
    if (!state.patch.length) sel.appendChild(node('option', { value: '-1' }, 'No fixtures in patch'));

    const faders = $('console-faders');
    faders.textContent = '';
    const chMapByUni = {};
    const getMap = (u) => (chMapByUni[u] = chMapByUni[u] || D.channelMap(state.patch, u));

    if (consoleMode === 'fixture') {
      const idx = Number(sel.value);
      const f = idx >= 0 ? state.patch[idx] : null;
      if (!f) {
        faders.appendChild(node('p', { class: 'dmx-hint' }, 'Add or load fixtures to control them on the console.'));
        updateStageReadout();
        return;
      }
      state.selected = idx;
      const u = f.universe || 1;
      const buf = buffers[u] || (buffers[u] = D.createUniverseBuffer());
      const names = D.channels(f.type, f.mode);
      const mapU = getMap(u);

      names.forEach((param, k) => {
        const slot = Number.isInteger(f.address) ? f.address + k : null;
        const offEnd = slot !== null && slot > D.UNIVERSE_SIZE;
        const owners = slot && !offEnd ? (mapU[slot - 1] || []) : [];
        const distinct = new Set(owners.map((o) => o.index));
        const doubled = distinct.size > 1 && owners.every((o) => {
          const g = state.patch[o.index];
          return g.type === f.type && g.mode === f.mode && g.address === f.address;
        });
        const clash = distinct.size > 1 && !doubled;
        const val = slot && !offEnd ? buf[slot - 1] : 0;

        const row = node('div', { class: 'dmx-fader-row' + (clash || offEnd ? ' bad' : '') });
        const meta = node('div', { class: 'dmx-fader-meta' });
        meta.appendChild(node('span', { class: 'dmx-fader-ch' }, slot ? 'Ch ' + slot : '—'));
        meta.appendChild(node('strong', null, param));
        if (clash) meta.appendChild(node('span', { class: 'dmx-badge bad' }, 'CLASH'));
        else if (offEnd) meta.appendChild(node('span', { class: 'dmx-badge bad' }, 'OFF-END'));
        else if (!slot) meta.appendChild(node('span', { class: 'dmx-badge warn' }, 'UNPATCHED'));
        else if (doubled) meta.appendChild(node('span', { class: 'dmx-badge note' }, 'DOUBLED'));

        const slider = node('input', {
          type: 'range', min: '0', max: '255', step: '1', value: String(val),
          'aria-label': nameOf(f, idx) + ' ' + param,
        });
        if (!slot || offEnd) slider.disabled = true;
        const out = node('output', null, String(val));
        slider.addEventListener('input', () => {
          const v = Number(slider.value);
          out.textContent = String(v);
          D.writeFixtureParam(buffers, f, k, v);
          activeLook = '';
          document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
          drawBarMonitor();
          updateStageReadout();
        });
        row.append(meta, slider, out);
        faders.appendChild(row);
      });
    } else {
      const u = state.universe;
      const buf = buffers[u] || (buffers[u] = D.createUniverseBuffer());
      const mapU = getMap(u);
      for (let off = 0; off < 8; off++) {
        const ch = rawStart + off;
        if (ch > D.UNIVERSE_SIZE) break;
        const owners = mapU[ch - 1] || [];
        const val = buf[ch - 1];
        const distinct = new Set(owners.map((o) => o.index));
        const doubled = distinct.size > 1 && owners.every((o) => {
          const g = state.patch[o.index], h = state.patch[owners[0].index];
          return g.type === h.type && g.mode === h.mode && g.address === h.address;
        });
        const clash = distinct.size > 1 && !doubled;

        const row = node('div', { class: 'dmx-fader-row' + (clash ? ' bad' : '') });
        const meta = node('div', { class: 'dmx-fader-meta' });
        meta.appendChild(node('span', { class: 'dmx-fader-ch' }, 'U' + u + ' · ' + ch));
        const ownerDesc = owners.length
          ? owners.map((o) => nameOf(state.patch[o.index], o.index) + ': ' + o.param).join(' + ')
          : 'Unpatched channel';
        meta.appendChild(node('strong', null, ownerDesc));
        if (clash) meta.appendChild(node('span', { class: 'dmx-badge bad' }, 'CLASH'));

        const slider = node('input', { type: 'range', min: '0', max: '255', step: '1', value: String(val), 'aria-label': 'DMX Channel ' + ch });
        const out = node('output', null, String(val));
        slider.addEventListener('input', () => {
          const v = Number(slider.value);
          out.textContent = String(v);
          buf[ch - 1] = v;
          activeLook = '';
          document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
          drawBarMonitor();
          updateStageReadout();
        });
        row.append(meta, slider, out);
        faders.appendChild(row);
      }
    }
    updateStageReadout();
  }

  function updateStageReadout() {
    const out = $('stage-readout');
    const collisions = D.detectBufferCollisions(state.patch, buffers);
    if (collisions.length) {
      out.className = 'te-readout dmx-stage-readout bad';
      const first = collisions[0];
      out.textContent = 'Collision active on Universe ' + first.universe + ', Ch ' + first.channel + ' (DMX ' + first.value + '): ' +
        first.owners.map((o) => o.label + ' [' + o.param + ']').join(' vs ') + '. Fix overlapping addresses in Patch & Universe.';
      return;
    }
    const r = D.analyze(state.patch);
    const trunc = state.patch.filter((f) => { const s = D.span(f); return s && s.end > D.UNIVERSE_SIZE; });
    if (trunc.length) {
      out.className = 'te-readout dmx-stage-readout warn';
      out.textContent = nameOf(trunc[0], state.patch.indexOf(trunc[0])) + ' runs past channel 512, so its missing channels stay at 0.';
      return;
    }
    out.className = 'te-readout dmx-stage-readout ' + (r.ok ? 'good' : 'warn');
    out.textContent = r.ok
      ? 'Clean DMX output. Drag any fader or switch looks to test how the 512-channel buffer drives every light.'
      : 'Patch has warnings/faults. Try "Test SL Wash" or "Test Mover 1" to see overlaps on stage, then fix them in Patch & Universe.';
  }

  document.querySelectorAll('[data-look]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeLook = btn.dataset.look;
      document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      buffers = D.applyPresetLook(state.patch, activeLook);
      renderConsole();
      drawBarMonitor();
      refresh();
    });
  });

  $('mode-fixture').addEventListener('click', () => {
    consoleMode = 'fixture';
    $('mode-fixture').setAttribute('aria-pressed', 'true');
    $('mode-raw').setAttribute('aria-pressed', 'false');
    $('console-fixture-picker').hidden = false;
    $('console-raw-picker').hidden = true;
    renderConsole();
  });
  $('mode-raw').addEventListener('click', () => {
    consoleMode = 'raw';
    $('mode-fixture').setAttribute('aria-pressed', 'false');
    $('mode-raw').setAttribute('aria-pressed', 'true');
    $('console-fixture-picker').hidden = true;
    $('console-raw-picker').hidden = false;
    renderConsole();
  });
  $('stage-fixture-select').addEventListener('change', (e) => {
    state.selected = Number(e.target.value);
    renderConsole();
    refresh();
  });
  $('raw-start').addEventListener('input', () => {
    const v = toInt($('raw-start').value);
    if (Number.isInteger(v)) {
      rawStart = Math.max(1, Math.min(505, v));
      renderConsole();
    }
  });
  $('raw-prev').addEventListener('click', () => {
    rawStart = Math.max(1, rawStart - 8);
    $('raw-start').value = String(rawStart);
    renderConsole();
  });
  $('raw-next').addEventListener('click', () => {
    rawStart = Math.min(505, rawStart + 8);
    $('raw-start').value = String(rawStart);
    renderConsole();
  });

  /* ── patch sheet & exports ── */
  function renderSheet() {
    const body = $('sheet-rows');
    body.textContent = '';
    state.patch.forEach((f, i) => {
      const s = D.span(f);
      const p = D.PROFILES[f.type];
      const dip = Number.isInteger(f.address) ? D.toDip(f.address) : null;
      const on = dip ? dip.map((b, k) => (b ? k + 1 : 0)).filter(Boolean).join(', ') : '—';
      const tr = node('tr');
      [String(i + 1), nameOf(f, i), p.short + ' · ' + p.modes[f.mode].name, String(f.universe || 1),
        s ? String(s.start) : '—', s ? s.start + '–' + s.end : '—', on].forEach((t) => tr.appendChild(node('td', null, t)));
      body.appendChild(tr);
    });
    if (!state.patch.length) { const tr = node('tr'); tr.appendChild(node('td', { colspan: '7' }, 'No fixtures yet.')); body.appendChild(tr); }
  }
  ['production', 'names', 'revision'].forEach((k) => {
    const el = $('meta-' + k);
    el.value = (state.meta && state.meta[k]) || '';
    el.addEventListener('input', () => { state.meta = state.meta || {}; state.meta[k] = el.value; save(); });
  });
  $('print-sheet').addEventListener('click', () => window.print());

  function downloadBlob(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportCsvNow() {
    downloadBlob('dmx-patch-sheet.csv', D.toCsv(state.patch, state.meta), 'text/csv;charset=utf-8');
  }
  $('export-csv').addEventListener('click', () => { $('more-menu').open = false; exportCsvNow(); });
  $('sheet-csv').addEventListener('click', exportCsvNow);
  $('export-json').addEventListener('click', () => {
    $('more-menu').open = false;
    downloadBlob('dmx-patch.json', JSON.stringify(state, null, 2), 'application/json');
  });
  $('import-json').addEventListener('click', () => {
    $('more-menu').open = false;
    $('import-json-file').click();
  });
  $('import-json-file').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!validState(parsed)) { window.alert('That file is not a valid DMX patch backup.'); return; }
      pushUndo();
      state = Object.assign({ version: 1, meta: {}, universe: 1, selected: 0 }, parsed);
      challengeMode = '';
      renderRows();
      reapplyLook();
      refresh();
    } catch {
      window.alert('Could not read that JSON file.');
    }
    e.target.value = '';
  });

  /* ── toolbar & undo ── */
  function load(rig, modeName) {
    pushUndo();
    state.patch = clone(rig);
    state.selected = rig.length ? 0 : -1;
    state.universe = 1;
    challengeMode = modeName || '';
    activeLook = activeLook || 'opening';
    renderRows();
    reapplyLook();
    refresh();
  }
  $('load-pirates').addEventListener('click', () => load(D.PIRATES_RIG, ''));
  $('load-broken').addEventListener('click', () => load(D.BROKEN_RIG, 'broken'));
  $('load-multi').addEventListener('click', () => { $('more-menu').open = false; load(D.MULTI_UNIVERSE_RIG, ''); });
  $('load-doubled').addEventListener('click', () => { $('more-menu').open = false; load(D.DOUBLED_RIG, ''); });

  $('add-fixture').addEventListener('click', () => {
    pushUndo();
    const f = { label: '', type: 'par', mode: '5ch', universe: state.universe };
    const align = Number($('auto-align').value) || 10;
    f.address = D.nextFree(state.patch, state.universe, D.footprint(f.type, f.mode), 1, align);
    state.patch.push(f);
    state.selected = state.patch.length - 1;
    renderRows();
    reapplyLook();
    refresh();
    const input = rows.querySelector('tr:last-child input[data-f="label"]');
    if (input) input.focus();
  });
  $('auto-patch').addEventListener('click', () => {
    pushUndo();
    state.patch = D.autoPatch(state.patch, { align: Number($('auto-align').value) || 1 });
    renderRows();
    reapplyLook();
    refresh();
  });
  $('clear-patch').addEventListener('click', () => {
    $('more-menu').open = false;
    if (state.patch.length && !window.confirm('Remove every fixture from the patch?')) return;
    pushUndo();
    state.patch = [];
    state.selected = -1;
    challengeMode = '';
    renderRows();
    reapplyLook();
    refresh();
  });

  function doUndo() {
    if (!undoStack.length) return;
    state.patch = undoStack.pop();
    $('undo-patch').disabled = undoStack.length === 0;
    state.selected = state.patch.length ? Math.min(Math.max(0, state.selected), state.patch.length - 1) : -1;
    renderRows();
    reapplyLook();
    refresh();
  }
  $('undo-patch').addEventListener('click', doUndo);
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (undoStack.length) {
        e.preventDefault();
        doUndo();
      }
    }
  });

  /* ── DIP switches ── */
  const bank = $('dip-bank');
  const dipButtons = [];
  for (let n = 0; n < D.DIP_SWITCHES; n++) {
    const w = Math.pow(2, n);
    const b = node('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': 'Switch ' + (n + 1) + ', worth ' + w });
    b.append(
      node('span', { class: 'on' }, 'ON'),
      node('span', { class: 'slot' }),
      node('span', { class: 'snum' }, '#' + (n + 1)),
      node('span', { class: 'wt' }, String(w))
    );
    b.addEventListener('click', () => {
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      if (target === null) $('dip-address').value = readDip() || '';
      showDip();
    });
    bank.appendChild(b);
    dipButtons.push(b);
  }
  let target = null;
  let challengeScored = false;
  function readDip() { return D.fromDip(dipButtons.map((b) => b.getAttribute('aria-pressed') === 'true')); }
  function setDip(a) { const bits = D.toDip(a); dipButtons.forEach((b, n) => b.setAttribute('aria-pressed', bits && bits[n] ? 'true' : 'false')); }
  function showDip() {
    const v = readDip();
    const parts = dipButtons.map((b, n) => (b.getAttribute('aria-pressed') === 'true' ? Math.pow(2, n) : 0)).filter(Boolean);
    const bitsStr = dipButtons.map((b) => (b.getAttribute('aria-pressed') === 'true' ? '1' : '0')).reverse().join('');
    $('dip-binary').textContent = bitsStr + '₂';
    const sum = $('dip-sum');
    sum.textContent = (parts.length ? parts.join(' + ') : '0') + ' = ' + v + (v === 0 ? ' (0 is not a DMX address)' : '');
    if (target !== null) {
      sum.appendChild(document.createTextNode(' · Target ' + target + ' '));
      const matched = v === target;
      sum.appendChild(node('span', { class: matched ? 'good' : 'bad' }, matched ? '✓ set!' : (v < target ? '(too low)' : '(too high)')));
      if (matched && !challengeScored) {
        challengeScored = true;
        dipStreak += 1;
        $('dip-streak').textContent = 'Streak: ' + dipStreak;
      }
    }
  }
  function populateDipFixtures() {
    const pick = $('dip-fixture-pick');
    const prev = pick.value;
    pick.textContent = '';
    pick.appendChild(node('option', { value: '' }, 'Custom address'));
    state.patch.forEach((f, i) => {
      if (Number.isInteger(f.address) && f.address >= 1 && f.address <= 511) {
        pick.appendChild(node('option', { value: String(i) }, (i + 1) + '. ' + nameOf(f, i) + ' → ' + f.address));
      }
    });
    if (prev && pick.querySelector('option[value="' + prev + '"]')) pick.value = prev;
  }
  $('dip-fixture-pick').addEventListener('change', (e) => {
    if (e.target.value === '') return;
    const f = state.patch[Number(e.target.value)];
    if (!f || !Number.isInteger(f.address)) return;
    target = null;
    $('dip-check').hidden = true;
    $('dip-hint-btn').hidden = true;
    $('dip-hint-box').hidden = true;
    $('dip-address').value = String(f.address);
    setDip(f.address);
    showDip();
  });
  $('dip-address').addEventListener('input', () => {
    target = null;
    $('dip-check').hidden = true;
    $('dip-hint-btn').hidden = true;
    $('dip-hint-box').hidden = true;
    $('dip-fixture-pick').value = '';
    const a = toInt($('dip-address').value);
    if (Number.isInteger(a) && a >= 1 && a <= 511) setDip(a);
    showDip();
  });
  document.querySelectorAll('[data-dip-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = Number(btn.dataset.dipPreset);
      target = null;
      $('dip-check').hidden = true;
      $('dip-hint-btn').hidden = true;
      $('dip-hint-box').hidden = true;
      $('dip-fixture-pick').value = '';
      $('dip-address').value = String(a);
      setDip(a);
      showDip();
    });
  });
  $('dip-challenge').addEventListener('click', () => {
    const fromRig = state.patch.filter((f) => Number.isInteger(f.address) && f.address < 512 && f.address > 1);
    const pickRig = fromRig.length && Math.random() < 0.6;
    const f = pickRig ? fromRig[Math.floor(Math.random() * fromRig.length)] : null;
    target = f ? f.address : 2 + Math.floor(Math.random() * 509);
    challengeScored = false;
    setDip(0);
    $('dip-address').value = '';
    $('dip-fixture-pick').value = '';
    $('dip-check').hidden = false;
    $('dip-hint-btn').hidden = false;
    $('dip-hint-box').hidden = true;
    $('dip-binary').textContent = '000000000₂';
    $('dip-sum').textContent = 'Set the switches for ' + (f ? nameOf(f, state.patch.indexOf(f)) + ' at ' : 'address ') + target + '.';
  });
  $('dip-hint-btn').addEventListener('click', () => {
    if (target === null) return;
    const box = $('dip-hint-box');
    box.hidden = false;
    const steps = D.dipHintSteps(target).filter((s) => s.on);
    box.textContent = 'Subtract largest binary weights: ' + steps.map((s) => '#' + s.switchNum + ' (' + s.weight + ')').join(' + ') + ' = ' + target + '.';
  });
  $('dip-check').addEventListener('click', showDip);

  /* ── data line & packet diagram ── */
  const svgNS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, text) {
    const n = document.createElementNS(svgNS, tag);
    Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function drawLine() {
    const line = {
      devices: Number($('line-devices').value),
      terminated: $('line-term').checked,
      cable: $('line-cable').value,
      split: $('line-split').value,
      lengthM: Number($('line-length').value),
    };
    $('line-devices-out').textContent = line.devices;
    $('line-length-out').textContent = line.lengthM + ' m';
    const svg = $('line-svg');
    Array.from(svg.childNodes).forEach((c) => { if (c.nodeName !== 'title') svg.removeChild(c); });
    const cableColor = line.cable === 'mic' ? '#ffcc66' : '#59c8d8';
    const check = D.checkLine(Object.assign({}, line, {
      devices: line.split === 'opto' ? Math.ceil(line.devices / 2) : line.devices,
    }));

    svg.appendChild(el('rect', { x: 10, y: 58, width: 70, height: 46, rx: 6, fill: '#1f2f44', stroke: '#6a7d93' }));
    svg.appendChild(el('text', { x: 45, y: 78, 'text-anchor': 'middle' }, 'Console'));
    svg.appendChild(el('text', { x: 45, y: 94, 'text-anchor': 'middle' }, 'DMX OUT'));

    const branches = line.split === 'none' ? [81] : [42, 122];
    const perBranch = line.split === 'none' ? [line.devices] : [Math.ceil(line.devices / 2), Math.floor(line.devices / 2)];
    if (line.split !== 'none') {
      const bx = 108;
      svg.appendChild(el('path', { d: 'M80 81 H' + bx, stroke: cableColor, 'stroke-width': 3, fill: 'none' }));
      if (line.split === 'opto') {
        svg.appendChild(el('rect', { x: bx, y: 56, width: 42, height: 50, rx: 5, fill: '#1e4a33', stroke: '#66d28a' }));
        svg.appendChild(el('text', { x: bx + 21, y: 85, 'text-anchor': 'middle' }, 'Opto'));
      } else {
        svg.appendChild(el('circle', { cx: bx + 21, cy: 81, r: 8, fill: '#ff766c' }));
        svg.appendChild(el('text', { x: bx + 21, y: 112, 'text-anchor': 'middle', fill: '#ff9b92' }, 'Y-split'));
      }
    }

    const totalBadLoad = line.split !== 'opto' && line.devices > 32;
    branches.forEach((y, bi) => {
      const count = perBranch[bi];
      const shown = Math.min(count, 10);
      const x0 = line.split === 'none' ? 80 : 150;
      const step = (575 - x0) / (shown + 1.2);
      const endX = x0 + step * shown + 14;
      svg.appendChild(el('path', {
        d: 'M' + x0 + ' 81 ' + (line.split === 'none' ? '' : 'V' + y) + ' H' + endX,
        stroke: cableColor, 'stroke-width': 3, fill: 'none',
        'stroke-dasharray': line.cable === 'mic' ? '6 4' : 'none',
      }));

      for (let k = 0; k < shown; k++) {
        const x = x0 + step * (k + 1);
        const over = totalBadLoad && k >= 7;
        svg.appendChild(el('rect', {
          x: x - 10, y: y - 10, width: 20, height: 20, rx: 4,
          fill: over ? '#7a1f1a' : '#ff8aa8', stroke: over ? '#ff9b92' : '#0b121b',
        }));
      }
      if (count > shown) {
        svg.appendChild(el('text', { x: endX - step / 2, y: y - 16, 'text-anchor': 'middle' }, '+' + (count - shown)));
      }
      if (line.terminated) {
        svg.appendChild(el('rect', { x: endX, y: y - 7, width: 24, height: 14, rx: 3, fill: '#66d28a' }));
        svg.appendChild(el('text', { x: endX + 12, y: y + 23, 'text-anchor': 'middle' }, '120 Ω'));
      } else {
        svg.appendChild(el('path', {
          d: 'M' + (endX + 4) + ' ' + (y - 6) + ' L' + (endX - 12) + ' ' + y + ' L' + (endX + 4) + ' ' + (y + 6),
          stroke: '#ff766c', 'stroke-width': 2.2, fill: 'none',
        }));
        svg.appendChild(el('text', { x: endX + 10, y: y + 4, fill: '#ffcc66' }, '⟲ bounce'));
      }
    });

    svg.appendChild(el('text', { x: 320, y: 158, 'text-anchor': 'middle' },
      line.devices + ' fixtures · ' + line.lengthM + ' m · ' + (line.cable === 'mic' ? 'mic cable' : '110 Ω DMX')));

    const out = $('line-verdict');
    out.textContent = '';
    out.className = 'te-readout ' + (check.ok ? 'good' : check.issues.some((i) => i.level === 'error') ? 'bad' : 'warn');
    if (check.ok) {
      out.textContent = 'Solid line. ' + (line.split === 'opto' ? 'The opto-splitter isolates each branch with its own 32-device limit. ' : '') + 'Every fixture sees a clean RS-485 square wave.';
    } else {
      check.issues.forEach((i) => { out.appendChild(node('p', null, (i.level === 'error' ? '✕ ' : '! ') + i.message)); });
    }
  }
  ['line-devices', 'line-cable', 'line-split', 'line-length', 'line-term'].forEach((id) => $(id).addEventListener('input', drawLine));
  ['line-cable', 'line-split', 'line-term'].forEach((id) => $(id).addEventListener('change', drawLine));

  function drawRate() {
    const n = Number($('rate-slots').value);
    const brk = Number($('rate-break').value);
    $('rate-slots-out').textContent = String(n);
    $('rate-break-out').textContent = brk + ' µs';
    const t = D.frameTiming(n, { breakUs: brk, mabUs: 12 });

    const svg = $('packet-svg');
    if (svg) {
      Array.from(svg.childNodes).forEach((c) => { if (c.nodeName !== 'title') svg.removeChild(c); });
      const slotEndX = 240 + Math.round((n / 512) * 380);
      /* RS-485 waveform: idle high -> Break low -> MAB high -> Start Code + slots */
      svg.appendChild(el('path', {
        d: `M10 22 H45 V54 H125 V22 H152 V54 H168 V22 H182 V54 H196 V22 H${slotEndX}`,
        stroke: '#59c8d8', 'stroke-width': 2.2, fill: 'none',
      }));
      /* slot blocks */
      svg.appendChild(el('rect', { x: 152, y: 24, width: 44, height: 28, fill: 'rgba(244,200,109,0.22)', stroke: '#f4c86d' }));
      svg.appendChild(el('text', { x: 174, y: 42, 'text-anchor': 'middle', fill: '#f4c86d' }, 'SC 0'));
      svg.appendChild(el('rect', { x: 200, y: 24, width: slotEndX - 200, height: 28, fill: 'rgba(89,200,216,0.16)', stroke: '#59c8d8' }));
      svg.appendChild(el('text', { x: 200 + (slotEndX - 200) / 2, y: 42, 'text-anchor': 'middle', fill: '#dce2ea' },
        'Slots 1–' + n + ' (' + (n * 44) + ' µs)'));
      svg.appendChild(el('text', { x: 85, y: 69, 'text-anchor': 'middle', fill: '#ff8aa8' }, 'Break ' + brk + ' µs'));
      svg.appendChild(el('text', { x: 138, y: 14, 'text-anchor': 'middle', fill: '#66d28a' }, 'MAB'));
      svg.appendChild(el('text', { x: 420, y: 69, 'text-anchor': 'middle', fill: '#c2ccd6' },
        (t.us / 1000).toFixed(2) + ' ms/frame · ' + t.hz.toFixed(1) + ' Hz'));
    }

    $('rate-out').textContent = '1 packet = ' + (t.us / 1000).toFixed(2) + ' ms (' + brk + ' µs break + 12 µs mark + ' + (n + 1) +
      ' × 44 µs) → ' + t.hz.toFixed(1) + ' refreshes/sec.';
  }
  $('rate-slots').addEventListener('input', drawRate);
  $('rate-break').addEventListener('input', drawRate);

  /* ── Troubleshooting interactive jump buttons ── */
  document.querySelectorAll('[data-demo-fault]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.demoFault;
      $('patch-lab').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (kind === 'sl-wash') {
        load(D.BROKEN_RIG, 'broken');
        activeLook = 'test-sl-wash';
        document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.look === activeLook ? 'true' : 'false'));
        buffers = D.applyPresetLook(state.patch, activeLook);
        state.selected = 9;
        setTab('stage');
      } else if (kind === 'mover-color') {
        load(D.BROKEN_RIG, 'broken');
        activeLook = 'test-mover-color';
        document.querySelectorAll('[data-look]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.look === activeLook ? 'true' : 'false'));
        buffers = D.applyPresetLook(state.patch, activeLook);
        state.selected = 13;
        setTab('stage');
      } else if (kind === 'line-unterminated') {
        $('line-devices').value = '12';
        $('line-cable').value = 'mic';
        $('line-split').value = 'none';
        $('line-term').checked = false;
        setTab('line');
      } else if (kind === 'line-y') {
        $('line-devices').value = '16';
        $('line-cable').value = 'dmx';
        $('line-split').value = 'y';
        $('line-term').checked = true;
        setTab('line');
      }
    });
  });

  /* ── go ── */
  renderRows();
  refresh();
  setDip(37);
  showDip();
  drawLine();
  drawRate();
})();
