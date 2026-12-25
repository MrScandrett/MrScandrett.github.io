/* drum-workspace.js: one workspace for the drum lesson. Adds the four rooms (Learn, Practice, Compose, Studio)
 * to the toolbar and runs the settings sidebar: presets, undo and redo, reset, saved beats and autosave.
 * The rules are in drum-workspace-core.js (tested, no DOM). The beat itself lives in drums.js and is read and
 * changed only through DrumLab.builder.get() / .put(). The sidebar's markup is in drums.html: a control is
 * <input data-dw-set="key">, and data-dw-in="compose practice" says which rooms show it.
 */
(function () {
  'use strict';
  const STORE = 'classroomos:drum-workspace:v1', BEATS = 'classroomos:drum-beats:v1';
  const ROOMS = [
    { id: 'learn', label: 'Learn', about: 'Your first sounds', opens: 'first-sound' },
    { id: 'practice', label: 'Practice', about: 'Exercises from Beginner to Expert', opens: 'exercise-lab' },
    { id: 'compose', label: 'Compose', about: 'Build a beat', opens: 'build' },
    { id: 'studio', label: 'Studio', about: 'Place microphones and mix the kit', opens: 'mics' },
  ];
  // Drawn, not typed: some skins' fonts have no arrows.
  const ICONS = {
    undo: '<path d="M9 5 4 10l5 5M4 10h9.5a5.5 5.5 0 0 1 0 11H9"/>',
    redo: '<path d="m15 5 5 5-5 5M20 10h-9.5a5.5 5.5 0 0 0 0 11H15"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
  };
  const SIDE_BY_SIDE = 800;      // px of workspace: narrower than this, Settings opens as a sheet over the page

  function init() {
    const app = document.querySelector('[data-drum-workspace]'), panel = document.getElementById('drSettings');
    const Core = window.DrumWorkspaceCore, Lab = window.DrumLab, builder = Lab && Lab.builder;
    if (!app || !panel || !Core || !builder || !window.DrumStudio || app.dataset.dwReady) return;
    app.dataset.dwReady = '1';
    const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
    const btn = (cls, text) => { const b = el('button', cls, text); b.type = 'button'; return b; };
    const $ = selector => panel.querySelector(selector), all = selector => [...panel.querySelectorAll(selector)];
    const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
    const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } };

    /* ---------- the controls ---------- */
    const controls = Object.fromEntries(all('[data-dw-set]').map(n => [n.dataset.dwSet, n]));
    Core.METERS.forEach(m => controls.meter.add(new Option(m, m)));
    const Rhythm = window.RhythmEngine;
    Object.entries(Rhythm.FEELS).forEach(([id, feel]) => controls.feel.add(new Option(feel.label, id)));
    const G = window.GrooveSheetCore;
    G.COUNT_MODES.forEach(m => controls.count.add(new Option(m === 'auto' ? 'Auto (fits the beat)' : G.MODE_NAMES[m] + ': ' + G.MODE_SAMPLE[m], m)));

    let placing = false;         // true while we put values in place ourselves, so nothing is recorded twice
    let kitBefore = '';
    const studio = window.DrumStudio.mount($('[data-dw-sound]'), Object.keys(Core.LANE_NAMES).filter(lane => lane !== 'pedal'), (lane, options) => Lab.audition(lane, 0.85, options), {
      compact: true,
      onChange() {
        if (placing) return;
        const kit = studio.changes().kit;
        changed(kit !== kitBefore ? 'Drum kit' : '');
      },
    });
    Lab.setSounds({ options: studio.options, changed: () => { const s = studio.changes(); return s.kit !== 'studio' || Object.keys(s.lanes).length > 0; } });

    const undoBar = el('div', 'dw-undo'), said = el('span', 'dw-said');
    said.setAttribute('role', 'status');
    [['undo', 'Undo'], ['redo', 'Redo']].forEach(([id, word]) => {
      const b = btn('dw-icon');
      b.setAttribute('data-dw-' + id, '');
      b.setAttribute('aria-label', word);
      undoBar.append(b);
    });
    undoBar.append(said);
    builder.bar.append(undoBar);
    Object.entries(ICONS).forEach(([id, path]) => app.querySelectorAll('[data-dw-' + id + ']').forEach(b => {
      b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
    }));

    /* ---------- state in, state out ---------- */
    const collect = () => ({ ...builder.get(), volume: Number(controls.volume.value), size: controls.size.value, sound: studio.changes() });
    function place(next) {
      placing = true;
      const forBuilder = Object.fromEntries(Object.entries(next).filter(([k]) => !['volume', 'size', 'sound'].includes(k)));
      if (Object.keys(forBuilder).length) builder.put(forBuilder);
      if (next.volume !== undefined) { controls.volume.value = next.volume; controls.volume.dispatchEvent(new Event('input', { bubbles: true })); }
      if (next.size !== undefined) { controls.size.value = next.size; document.body.classList.toggle('dr-large', next.size === 'large'); }
      if (next.sound) studio.set(next.sound);
      placing = false;
    }

    const saved = read(STORE) || {};
    // A volume left at zero would make the next visit look broken.
    (saved.history && Array.isArray(saved.history.list) ? saved.history.list : []).forEach(e => { if (e && e.state && e.state.volume < 20) e.state.volume = 20; });
    const linked = builder.root.hasAttribute('data-from-link') ? builder.get() : null;
    const history = Core.createHistory({ ...Core.DEFAULTS, sound: studio.changes() }, { saved: saved.history });
    const nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    // The kit is shared with Music Lab, so whatever was chosen last, there or here, is the one to keep.
    const sound = studio.changes();
    place({ ...history.current(), sound });
    history.commit(collect(), 'Sounds from Music Lab');
    // A homework link brings its own beat. Reloading that page keeps the student's changes to it.
    if (linked && !(saved.link === location.hash && /reload|back_forward/.test(nav.type || ''))) {
      place(Object.fromEntries(Core.BEAT.map(k => [k, linked[k]])));
      history.commit(collect(), 'Open the homework beat');
    }

    let timer = 0;
    let wantOpen = saved.open === true;
    function keep() {
      clearTimeout(timer); timer = 0;
      write(STORE, { v: 1, history: history.save(), open: wantOpen, link: linked ? location.hash : '' });
    }
    const keepSoon = () => { clearTimeout(timer); timer = setTimeout(keep, 300); };
    window.addEventListener('pagehide', () => { if (timer) keep(); });

    /* ---------- drawing ---------- */
    let sayTimer = 0;
    function say(text) {
      const at = [said, $('[data-dw-said]')].find(n => n.offsetParent) || said;
      clearTimeout(sayTimer);
      [said, $('[data-dw-said]')].forEach(n => { n.textContent = n === at ? text : ''; });
      sayTimer = setTimeout(() => { at.textContent = ''; }, 6000);
    }
    function paint() {
      const now = collect();
      kitBefore = now.sound.kit;
      Object.entries(controls).forEach(([key, node]) => { if (node.type === 'checkbox') node.checked = now[key]; else node.value = now[key]; });
      const eighths = /\/8$/.test(now.meter);
      controls.swing.disabled = eighths;
      controls.swingAmount.disabled = controls.swingUnit.disabled = eighths || !now.swing;
      const share = Rhythm.longShare(now.swingAmount), long = Math.round(share * 100);
      all('[data-dw-out]').forEach(o => { o.textContent = (o.dataset.dwOut === 'swingAmount' ? long : now[o.dataset.dwOut]) + '%'; controls[o.dataset.dwOut].setAttribute('aria-valuetext', o.textContent); });
      $('[data-dw-swing-note]').textContent = eighths ? 'Swing needs a time signature that ends in 4.'
        : now.swing && now.swingAmount ? 'Long and short notes are ' + long + '% and ' + (100 - long) + '% of each pair, or ' + (share / (1 - share)).toFixed(1).replace('.0', '') + ' to 1' +
          (now.swingAmount === 100 ? ': the triplet feel.' : now.swingAmount === 150 ? ': a dotted rhythm.' : '.') + ' Triplets and other tuplets stay as written.'
        : 'Straight: both notes of a pair are the same length.';
      $('[data-dw-feel-note]').textContent = Rhythm.FEELS[now.feel].about + (now.feel === 'exact' ? '' : ' The notation does not change.');
      ['undo', 'redo'].forEach(which => {
        const label = history[which + 'Label'](), word = which === 'undo' ? 'Undo' : 'Redo';
        app.querySelectorAll('[data-dw-' + which + ']').forEach(b => {
          b.setAttribute('aria-disabled', String(!label));      // not `disabled`: that would drop keyboard focus mid-undo
          b.setAttribute('aria-label', label ? word + ': ' + label : word);
          b.title = label ? word + ': ' + label : 'Nothing to ' + which;
        });
      });
      const on = Core.presetOf(now);
      all('[data-dw-preset]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dwPreset === on)));
      const n = Core.changedSettings(now).length;
      $('[data-dw-reset="settings"]').textContent = n ? 'Reset settings (' + n + ' changed)' : 'Reset settings';
    }
    function changed(label) {
      if (placing) return;
      history.commit(collect(), label);
      paint();
      keepSoon();
    }
    function apply(next, label) { place(next); changed(label); }
    builder.onChange = changed;

    /* ---------- presets, undo, reset ---------- */
    Object.entries(Core.PRESETS).forEach(([id, preset]) => {
      const b = btn('dw-preset');
      b.dataset.dwPreset = id;
      b.append(el('strong', '', preset.label), el('small', '', preset.about));
      b.addEventListener('click', () => { apply(Core.presetSettings(id), preset.label + ' preset'); say(preset.label + ' is on.'); });
      $('[data-dw-presets]').append(b);
    });
    function step(which) {
      const done = history[which]();
      if (!done) { say('Nothing to ' + which + '.'); return; }
      place(done.state);
      paint();
      keepSoon();
      say((which === 'undo' ? 'Undone: ' : 'Redone: ') + done.label);
    }
    const RESETS = {
      settings: () => { apply(Core.resetSettings(), 'Reset settings'); say('Settings reset. Your beat is still here.'); },
      beat: () => { apply(Core.clearBeat(), 'Clear the beat'); say('Beat cleared. Undo brings it back.'); },
      all: () => { apply(Core.startOver(), 'Start over'); say('Everything is back to the start. Undo brings it back.'); },
    };
    app.addEventListener('click', event => {
      if (event.target.closest('[data-dw-undo]')) step('undo');
      else if (event.target.closest('[data-dw-redo]')) step('redo');
      else if (event.target.closest('[data-dw-close]')) show(false);
      else { const reset = event.target.closest('[data-dw-reset]'); if (reset) RESETS[reset.dataset.dwReset](); }
    });
    panel.addEventListener('input', event => {
      const key = event.target.dataset.dwSet;
      if (!key || placing) return;
      const value = event.target.type === 'checkbox' ? event.target.checked : event.target.type === 'range' ? Number(event.target.value) : event.target.value;
      // A beat in a new meter is no longer the beat it was named after.
      apply(key === 'meter' ? { meter: value, name: '' } : { [key]: value });
    });
    document.addEventListener('keydown', event => {
      const key = event.key.toLowerCase(), at = event.target;
      if (event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey) || (key !== 'z' && key !== 'y') || (key === 'y' && event.shiftKey)) return;
      if (room !== 'compose' && !isOpen) return;                  // elsewhere it would change a beat nobody can see
      if (at !== document.body && !app.contains(at)) return;
      // Typing has its own undo.
      if (at.isContentEditable || at.closest('textarea, input:not([type=checkbox], [type=radio], [type=range])')) return;
      event.preventDefault();
      step(key === 'y' || event.shiftKey ? 'redo' : 'undo');
    });

    /* ---------- saved beats ---------- */
    let beats = Core.cleanSaved(read(BEATS));
    function paintBeats() {
      $('[data-dw-beats-none]').hidden = beats.length > 0;
      $('[data-dw-beats]').replaceChildren(...beats.map(b => {
        const li = el('li'), open = btn('dw-beat'), drop = btn('dw-icon', '✕');
        open.append(el('strong', '', b.name), el('small', '', b.state.meter + ' · ' + b.state.tempo + ' BPM'));
        open.addEventListener('click', () => { apply(b.state, 'Open “' + b.name + '”'); say('Opened “' + b.name + '”.'); });
        drop.setAttribute('aria-label', 'Delete ' + b.name);
        drop.addEventListener('click', () => {
          if (drop.dataset.sure !== '1') { drop.dataset.sure = '1'; drop.textContent = 'Delete?'; drop.setAttribute('aria-label', 'Really delete ' + b.name + '?'); return; }
          const next = beats.filter(x => x !== b);
          if (!write(BEATS, next)) { say('Could not delete it in this browser.'); return; }
          beats = next;
          paintBeats();
          ($('[data-dw-beats] button') || $('[data-dw-save] input')).focus();
          say('Deleted “' + b.name + '”.');
        });
        drop.addEventListener('blur', () => { drop.dataset.sure = ''; drop.textContent = '✕'; drop.setAttribute('aria-label', 'Delete ' + b.name); });
        li.append(open, drop);
        return li;
      }));
    }
    $('[data-dw-save]').addEventListener('submit', event => {
      event.preventDefault();
      const field = event.target.querySelector('input'), name = field.value.trim() || builder.get().name;
      if (!name) { field.focus(); say('Type a name first.'); return; }
      const done = Core.saveBeat(beats, collect(), name, Date.now());
      if (!done) { say('That’s ' + Core.MAX_SAVED + ' beats. Delete one to save another.'); return; }
      if (!write(BEATS, done.list)) { say('Could not save. This browser’s storage is full or blocked.'); return; }
      beats = done.list;
      field.value = '';
      apply({ name: beats[0].name }, 'Name the beat');
      paintBeats();
      say((done.replaced ? 'Updated “' : 'Saved “') + beats[0].name + '”.');
    });

    /* ---------- rooms ---------- */
    const toolbar = app.querySelector('.iw-navigation');
    const rooms = el('div', 'dw-rooms');
    rooms.setAttribute('role', 'group');
    rooms.setAttribute('aria-label', 'Drum workspace');
    const go = id => document.dispatchEvent(new CustomEvent('instrument-reveal', { detail: id }));
    ROOMS.filter(r => document.getElementById(r.opens) && app.contains(document.getElementById(r.opens))).forEach(r => {
      const b = btn('dw-room', r.label);
      b.dataset.dwRoom = r.id;
      b.title = r.about;
      b.addEventListener('click', () => go(r.opens));
      rooms.append(b);
    });
    const gear = btn('dw-gear', '⚙ ');
    gear.append(el('span', 'dw-long', 'Drum settings'), el('span', 'dw-short', 'Settings'));
    gear.setAttribute('aria-label', 'Drum settings');
    gear.setAttribute('aria-controls', panel.id);
    if (toolbar) {
      const back = toolbar.querySelector('.iw-back'), stop = toolbar.querySelector('[aria-label="Stop sound"]');
      if (back) back.after(rooms); else toolbar.prepend(rooms);
      if (stop) stop.replaceChildren('Stop', el('span', 'dw-wide', ' sound'));
      if (stop) stop.after(gear); else toolbar.append(gear);
    }
    let room = '';
    function enter(view) {
      const found = ROOMS.find(r => view && view.querySelector('#' + r.opens));
      room = found ? found.id : view && view.querySelector('.dr-sheet-wrap') ? 'compose' : '';
      app.dataset.dwRoom = room || 'home';
      rooms.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.dwRoom === room)));
      all('[data-dw-in]').forEach(n => { n.hidden = !n.dataset.dwIn.split(' ').includes(room); });
      const useful = ['practice', 'compose', 'studio'].includes(room);
      gear.hidden = !useful;
      if (!useful && isOpen) show(false, { keepWish: true });
      else if (useful && !isOpen && wantOpen && !narrow()) show(true);
    }
    app.addEventListener('instrument-view', event => enter(event.detail));

    /* ---------- the sidebar: beside the work when there is room, a sheet over it when there isn't ---------- */
    let isOpen = false;
    const sheet = el('dialog', 'dw-sheet');
    sheet.setAttribute('aria-labelledby', 'drSettingsTitle');
    const home = document.createComment('drum settings');
    panel.before(home);
    app.append(sheet);
    const narrow = () => app.clientWidth < SIDE_BY_SIDE;
    function dock() {
      const over = isOpen && narrow();
      if (over && !sheet.open) { sheet.append(panel); sheet.showModal(); }
      if (!over && sheet.open) sheet.close();
      if (!over && panel.parentElement === sheet) home.after(panel);
      panel.hidden = !isOpen;
      app.dataset.dwOpen = String(isOpen && !over);
      gear.setAttribute('aria-expanded', String(isOpen));
    }
    function show(open, opts) {
      isOpen = open;
      if (!narrow() && !(opts && opts.keepWish)) { wantOpen = open; keepSoon(); }
      const hadFocus = panel.contains(document.activeElement);
      dock();
      if (!open && hadFocus && !gear.hidden) gear.focus({ preventScroll: true });
    }
    gear.addEventListener('click', () => show(!isOpen));
    sheet.addEventListener('cancel', event => { event.preventDefault(); show(false); });      // Escape
    sheet.addEventListener('click', event => { if (event.target === sheet) show(false); });   // the dimmed page behind
    // The sidebar and the exercise list stick just under the toolbar, which is one row or two and only sticks when wide.
    const bar = app.querySelector('.creation-app-toolbar');
    function measure() {
      const at = bar && getComputedStyle(bar);
      if (bar) app.style.setProperty('--dw-bar', at.position === 'sticky' ? (parseFloat(at.top) || 0) + bar.offsetHeight + 'px' : '0px');
      if (isOpen) dock();
    }
    measure();
    if (window.ResizeObserver) { const watch = new ResizeObserver(measure); watch.observe(app); if (bar) watch.observe(bar); }

    paintBeats();
    paint();
    enter(app.querySelector('.iw-panel:not([hidden])'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
