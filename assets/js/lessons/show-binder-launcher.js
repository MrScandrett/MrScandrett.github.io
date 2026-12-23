// Show Binder launcher: the "open a production" screen that sits in front of the four
// production desks (Stage Plotting, Cue Sheets, Projection Mapping, Show Cue Desk).
// The Script Reader is the fifth desk: the script every other desk's cues point back to.
// Mounts on [data-show-binder-launcher]; data-variant="compact" gives the hub's short form.
// Productions live in this browser: a small registry in localStorage plus the revisions
// the desks attach in IndexedDB (show-production.js), which are counted here per desk.
(() => {
  'use strict';
  const script = document.currentScript;
  const base = new URL('../../../lessons/technical-elements/', script.src);
  const lessonUrl = new URL('stagecraft/show-binder.html', base);
  const KEY = 'classroomos:show-binder:v1';

  const DESKS = [
    { key: 'script', name: 'Script Reader', icon: '📖', path: 'stagecraft/script-reader.html',
      job: 'What they say', blurb: 'The script itself: highlight, note and mark cues, then send them to the other desks.' },
    { key: 'stage', name: 'Stage Plotting', icon: '📐', path: 'stagecraft/stage-plotting.html',
      job: 'Where', blurb: 'Ground plan, scenery positions, spike marks and sightlines.' },
    { key: 'sheet', name: 'Cue Sheets', icon: '📋', path: 'stagecraft/theatre-cue-sheets.html',
      job: 'When', blurb: 'Every cue in script order: the stage manager’s prompt book.' },
    { key: 'map', name: 'Projection Mapping', icon: '🎞️', path: 'stagecraft/projection-mapping.html',
      job: 'What they see', blurb: 'Video pinned to scenery, masks and projection cues.' },
    { key: 'audio', name: 'Show Cue Desk', icon: '🔊', path: 'audio-engineering/show-cue-desk.html',
      job: 'What they hear', blurb: 'Sound cues in order, standby notes and show mode.' }
  ];

  // Backwards plan from opening night. `from` = days before opening this phase starts.
  const PHASES = [
    { from: Infinity, label: 'Planning', title: 'Choose the show and build the team', focus: ['sheet'], tasks: [
      'Confirm performance rights and the production budget',
      'Name the stage manager and the head of each department',
      'Write the running order of scenes into this binder',
      'Put tech week, dress rehearsals and opening on the calendar'] },
    { from: 56, label: 'Phase 01', title: 'Script breakdown & ground plan', focus: ['script', 'stage', 'sheet'], tasks: [
      'Break down every scene for entrances, props, scenery and changes',
      'Draw the ground plan to scale with sightlines checked',
      'Rough in a cue sheet: one line for every moment something changes',
      'Agree on the scene names every desk will use'] },
    { from: 35, label: 'Phase 02', title: 'Light plot & projection', focus: ['map', 'stage'], tasks: [
      'Hang and focus plan agreed with the director',
      'Map projection surfaces against the real scenery positions',
      'Mask actors’ playing areas out of the projector beam',
      'Add lighting and projection cues to the cue sheet'] },
    { from: 21, label: 'Phase 03', title: 'Sound, mics & console prep', focus: ['audio', 'sheet'], tasks: [
      'Collect every sound file and name each cue clearly',
      'Write standby notes: the exact line or action that triggers each cue',
      'Set levels in the real room, not on headphones',
      'Label mics and plan battery changes'] },
    { from: 7, label: 'Phase 04', title: 'Tech week', focus: ['sheet', 'audio', 'map'], tasks: [
      'Paper tech: read every cue aloud with every department',
      'Dry tech: run cues with no actors on stage',
      'Cue-to-cue: jump between cues with the cast, fix timing',
      'Attach the final revision of every desk to this binder'] },
    { from: 0, label: 'Phase 05', title: 'Performance', focus: ['sheet', 'audio'], tasks: [
      'Pre-show checks on every desk, every night',
      'Stage manager calls Standby and GO from the prompt book',
      'Write a show report after each performance',
      'Download the production packet as a backup'] },
    { from: -3, label: 'Strike', title: 'Strike & archive', focus: ['sheet'], tasks: [
      'Strike safely: last in, first out, nobody works alone',
      'Return borrowed equipment and wipe rented mic packs',
      'Download the production packet for next year’s team',
      'Hold a debrief: what would we do earlier next time?'] }
  ];

  const KINDS = ['Musical', 'Play', 'Concert', 'Dance', 'Showcase / revue', 'Film or broadcast'];
  const norm = v => String(v || '').trim().toLowerCase();
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || '{}');
      const productions = Array.isArray(raw.productions) ? raw.productions.filter(p => p && typeof p.title === 'string' && p.title.trim()) : [];
      return { productions, last: typeof raw.last === 'string' ? raw.last : '' };
    } catch { return { productions: [], last: '' }; }
  }
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
  }
  const findProduction = (state, title) => state.productions.find(p => norm(p.title) === norm(title));

  function daysUntil(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null;
    const [y, m, d] = iso.split('-').map(Number);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return Math.round((new Date(y, m - 1, d) - today) / 86400000);
  }
  function phaseFor(days) {
    if (days === null) return 0;
    let index = 0;
    PHASES.forEach((p, i) => { if (days <= p.from) index = i; });
    return index;
  }
  function countdown(days) {
    if (days === null) return 'No opening date yet';
    if (days > 1) return days + ' days to opening';
    if (days === 1) return 'Opening tomorrow';
    if (days === 0) return 'Opening night!';
    return 'Opened ' + (-days) + ' day' + (days === -1 ? '' : 's') + ' ago';
  }
  function deskUrl(desk, title, moment) {
    const url = new URL(desk.path, base);
    if (title) url.searchParams.set('production', title);
    if (moment) url.searchParams.set('moment', moment);
    return url.href;
  }

  // Revisions attached from the desks, counted per desk for one production.
  async function revisionRows(title) {
    const sp = window.showProduction;
    if (!sp || !sp.database) return null;
    const db = await sp.database();
    const rows = await new Promise((resolve, reject) => {
      const req = db.transaction('metadata').objectStore('metadata').index('production').getAll(norm(title));
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    return rows;
  }
  async function revisionCounts(title) {
    const rows = await revisionRows(title);
    if (!rows) return null;
    const counts = { total: rows.length, latest: '' };
    for (const r of rows) {
      counts[r.tool] = (counts[r.tool] || 0) + 1;
      if (r.date > counts.latest) counts.latest = r.date;
    }
    return counts;
  }
  async function storedNames() {
    try { return window.showProduction ? await window.showProduction.productionNames() : []; } catch { return []; }
  }

  async function mount(root) {
    const compact = root.dataset.variant === 'compact';
    const state = load();
    // Productions that only exist as attached revisions (made from a desk) join the list.
    for (const name of await storedNames()) {
      if (!findProduction(state, name)) state.productions.push({ title: name, kind: '', created: '', opened: '' });
    }
    state.productions.sort((a, b) => String(b.opened || b.created).localeCompare(String(a.opened || a.created)) || a.title.localeCompare(b.title));
    save(state);
    if (compact) return renderCompact(root, state);
    renderFull(root, state);
  }

  function titlebar(subtitle) {
    return `<div class="sbl-titlebar"><span class="sbl-lights" aria-hidden="true"><i></i><i></i><i></i></span>
      <strong>Show Binder</strong><span class="sbl-sub">${esc(subtitle)}</span></div>`;
  }

  function renderCompact(root, state) {
    const recent = state.productions.slice(0, 4);
    const link = title => { const u = new URL(lessonUrl); u.searchParams.set('production', title); return u.href; };
    root.innerHTML = `<div class="sbl-app sbl-compact">${titlebar('Production manager')}
      <div class="sbl-compact-body">
        <p class="sbl-lede">Open the production your class is working on. Every desk (stage plot, cue sheet, projection and sound) opens on that show.</p>
        <div class="sbl-chips" role="list">
          ${recent.map(p => `<a role="listitem" class="sbl-chip" href="${esc(link(p.title))}"><strong>${esc(p.title)}</strong><span>${esc(p.opening ? countdown(daysUntil(p.opening)) : (p.kind || 'Production'))}</span></a>`).join('')}
          <a role="listitem" class="sbl-chip sbl-chip-new" href="${esc(lessonUrl.href)}#new"><strong>＋ New production</strong><span>Students or teachers</span></a>
        </div>
        <p class="sbl-compact-foot"><a href="${esc(lessonUrl.href)}">Open Show Binder and its tutorial →</a></p>
      </div></div>`;
  }

  function renderFull(root, state) {
    const params = new URLSearchParams(location.search);
    let selected = params.get('production') ? findProduction(state, params.get('production')) : null;
    let view = location.hash === '#new' ? 'new' : selected ? 'dash' : 'welcome';
    let editing = null;
    let moment = params.get('moment') || '';

    root.innerHTML = `<div class="sbl-app">${titlebar('Production manager')}
      <div class="sbl-body">
        <aside class="sbl-side" aria-label="Productions">
          <button type="button" class="sbl-new" data-home>▦ All projects</button><h2 class="sbl-side-title">Productions</h2>
          <ul class="sbl-list" role="list"></ul>
          <button type="button" class="sbl-new" data-new>＋ New production</button>
          <p class="sbl-note">Saved in this browser. Download a production packet from any desk’s binder to keep a copy.</p>
        </aside>
        <section class="sbl-main" aria-live="polite"></section>
      </div></div>`;
    const list = root.querySelector('.sbl-list');
    const main = root.querySelector('.sbl-main');
    root.querySelector('[data-new]').onclick = () => { editing = null; view = 'new'; draw(); main.querySelector('input')?.focus(); };

    root.querySelector('[data-home]').onclick = () => {
      const url = new URL(location.href);
      url.searchParams.delete('production'); url.searchParams.delete('moment'); url.hash = '';
      history.replaceState(null,'',url);
      selected = null; view = 'welcome'; draw(); main.querySelector('h2').focus();
    };

    function select(p) {
      selected = p; view = 'dash'; moment = '';
      state.last = p.title; save(state);
      const url = new URL(location.href);
      url.searchParams.set('production', p.title); url.searchParams.delete('moment'); url.hash = '';
      history.replaceState(null, '', url);
      draw();
    }

    function drawList() {
      list.replaceChildren(...state.productions.map(p => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sbl-item';
        if (selected && p === selected && view === 'dash') b.setAttribute('aria-current', 'true');
        const days = daysUntil(p.opening);
        b.innerHTML = `<strong>${esc(p.title)}</strong><span>${esc([p.kind, p.opening ? countdown(days) : ''].filter(Boolean).join(' · ') || 'Production')}</span>`;
        b.onclick = () => select(p);
        li.append(b);
        return li;
      }));
      if (!state.productions.length) {
        const li = document.createElement('li');
        li.className = 'sbl-empty';
        li.textContent = 'No productions yet.';
        list.append(li);
      }
    }

    function drawForm() {
      const p = editing || {};
      main.innerHTML = `<form class="sbl-form" novalidate>
        <h2>${editing ? 'Edit production' : 'Start a new production'}</h2>
        <p>Give the show a title everyone will type the same way. Every desk files its work under this name.</p>
        <div class="sbl-fields">
          <label>Production title<input name="title" required maxlength="120" autocomplete="off" placeholder="e.g. Spring Musical 2027" value="${esc(p.title || '')}"></label>
          <label>Kind of show<select name="kind">${KINDS.map(k => `<option${k === p.kind ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
          <label>Opening night<input name="opening" type="date" value="${esc(p.opening || '')}"></label>
          <label>Venue<input name="venue" maxlength="80" autocomplete="off" placeholder="School auditorium" value="${esc(p.venue || '')}"></label>
          <label>Stage manager<input name="sm" maxlength="80" autocomplete="off" placeholder="Who calls the show?" value="${esc(p.sm || '')}"></label>
          <label class="sbl-wide">Running order <small>(one scene or moment per line, in show order)</small>
            <textarea name="scenes" rows="5" placeholder="Act I · Sc 1 · Overture&#10;Act I · Sc 2 · The market&#10;Act I · Sc 3 · The storm">${esc((p.scenes || []).join('\n'))}</textarea></label>
        </div>
        <p class="sbl-error" role="alert"></p>
        <div class="sbl-actions">
          <button class="te-button primary" type="submit">${editing ? 'Save changes' : 'Create and open'}</button>
          ${state.productions.length ? '<button class="te-button" type="button" data-cancel>Cancel</button>' : ''}
          ${editing ? '' : '<button class="te-button" type="button" data-sample>Fill in a sample show</button>'}
        </div></form>`;
      const form = main.querySelector('form');
      form.querySelector('[data-cancel]')?.addEventListener('click', () => { view = selected ? 'dash' : 'welcome'; draw(); });
      form.querySelector('[data-sample]')?.addEventListener('click', () => {
        const d = new Date(); d.setDate(d.getDate() + 42);
        form.title.value = 'The Lighthouse Keeper';
        form.kind.value = 'Musical';
        form.opening.value = d.toISOString().slice(0, 10);
        form.venue.value = 'School auditorium';
        form.scenes.value = ['Act I · Sc 1 · Overture', 'Act I · Sc 2 · The harbour market', 'Act I · Sc 3 · The storm', 'Act I · Sc 4 · Lamp goes dark', 'Act II · Sc 1 · Morning after', 'Act II · Sc 2 · Finale'].join('\n');
      });
      form.onsubmit = e => {
        e.preventDefault();
        const title = form.title.value.trim();
        const error = form.querySelector('.sbl-error');
        if (!title) { error.textContent = 'Give the production a title.'; form.title.focus(); return; }
        const clash = findProduction(state, title);
        if (clash && clash !== editing) { error.textContent = 'A production with that title is already in this binder. Open it from the list.'; form.title.focus(); return; }
        const record = editing || { created: new Date().toISOString(), checks: {} };
        if (editing && norm(editing.title) !== norm(title) && editing.hasRevisions) {
          error.textContent = 'This production already has attached revisions filed under its title, so the title can’t change. Edit the other details.';
          return;
        }
        Object.assign(record, {
          title, kind: form.kind.value, opening: form.opening.value, venue: form.venue.value.trim(), sm: form.sm.value.trim(),
          scenes: form.scenes.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean).slice(0, 80)
        });
        if (!editing) state.productions.unshift(record);
        editing = null;
        if (!save(state)) { error.textContent = 'This browser would not save the production (storage is full or blocked).'; return; }
        select(record);
      };
    }

    function drawWelcome() {
      main.innerHTML = `<h2 tabindex="-1">Production projects</h2><div class="sbl-project-grid">
        <button class="sbl-project sbl-create" type="button"><span aria-hidden="true">＋</span><strong>New production</strong></button></div>`;
      const grid = main.querySelector('.sbl-project-grid');
      grid.firstElementChild.onclick = () => root.querySelector('[data-new]').click();
      for (const project of state.productions) {
        const folder = document.createElement('details');
        folder.className = 'sbl-project';
        folder.innerHTML = `<summary><span class="sbl-folder" aria-hidden="true"></span>
          <strong>${esc(project.title)}</strong><small>${esc(project.kind || 'Production folder')}</small></summary>
          <div class="sbl-folder-body"><button type="button" class="te-button">Open production</button><div data-documents></div></div>`;
        folder.querySelector('button').onclick = () => select(project);
        const tree = folder.querySelector('[data-documents]');
        folder.ontoggle = async () => {
          if (!folder.open) return;
          tree.textContent = 'Loading documents…';
          try {
            const rows = await revisionRows(project.title);
            if (!rows) throw Error();
            tree.replaceChildren();
            const scenes = new Map();
            for (const scene of project.scenes || []) scenes.set(norm(scene),{name:scene,files:[]});
            for (const row of rows.sort((a,b)=>b.date.localeCompare(a.date))) {
              const key = norm(row.moment);
              if (!scenes.has(key)) scenes.set(key,{name:row.moment,files:[]});
              scenes.get(key).files.push(row);
            }
            if (!scenes.size) tree.textContent = 'No scenes or attached documents yet.';
            for (const {name,files} of scenes.values()) {
              const branch = document.createElement('details');
              branch.innerHTML = `<summary>${esc(name)} · ${files.length}</summary>`;
              if (!files.length) branch.append('No documents attached yet.');
              for (const row of files) {
                const desk = DESKS.find(d => d.key === row.tool);
                if (!desk) continue;
                const url = new URL(deskUrl(desk,project.title,row.moment));
                url.searchParams.set('binder','1'); url.searchParams.set('revision',row.uid);
                const file = document.createElement('a');
                file.className = 'sbl-file'; file.href = url.href;
                file.innerHTML = `<span class="sbl-paper" aria-hidden="true"><b>${desk.icon}</b>${esc(row.reference || desk.name)}</span>
                  <span><strong>${esc(row.name)}</strong><small>${esc(desk.name)} · ${esc(new Date(row.date).toLocaleString())}</small></span>`;
                branch.append(file);
              }
              tree.append(branch);
            }
          } catch { tree.textContent = 'Could not read attached documents from this browser.'; }
        };
        grid.append(folder);
      }
    }

    async function drawDash() {
      const p = selected;
      const days = daysUntil(p.opening);
      const phaseIndex = phaseFor(days);
      const phase = PHASES[phaseIndex];
      p.checks = p.checks && typeof p.checks === 'object' ? p.checks : {};
      const scenes = Array.isArray(p.scenes) ? p.scenes : [];
      if (moment && !scenes.includes(moment)) moment = '';
      const meta = [p.kind, p.venue, p.opening ? new Date(p.opening + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '', p.sm ? 'SM: ' + p.sm : ''].filter(Boolean);
      main.innerHTML = `<div class="sbl-dash">
        <header class="sbl-dash-head">
          <div><p class="sbl-eyebrow">${esc(phase.label)} · ${esc(countdown(days))}</p>
          <h2>${esc(p.title)}</h2>
          <p class="sbl-meta">${meta.map(esc).join(' · ') || 'Add the venue and opening night so the binder can plan backwards.'}</p></div>
          <div class="sbl-head-actions"><button class="te-button" type="button" data-edit>Edit details</button></div>
        </header>
        <div class="sbl-moment">
          <label>Working on<select data-moment><option value="">Whole show</option>${scenes.map(s => `<option${s === moment ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
          <span>${scenes.length ? 'Each desk opens on this scene, so revisions file under the same name.' : 'Add a running order (Edit details) so every desk uses the same scene names.'}</span>
        </div>
        <ul class="sbl-desks" role="list"></ul>
        <section class="sbl-phase" aria-labelledby="sbl-phase-h">
          <div class="sbl-phase-bar" role="img" aria-label="Production timeline: ${esc(phase.label)} of ${PHASES.length} stages">
            ${PHASES.map((ph, i) => `<span class="${i < phaseIndex ? 'done' : i === phaseIndex ? 'now' : ''}" title="${esc(ph.label + ': ' + ph.title)}"></span>`).join('')}
          </div>
          <h3 id="sbl-phase-h">${esc(phase.label)}: ${esc(phase.title)}</h3>
          <div class="sbl-phase-pick"><label>Checklist for<select data-phase>${PHASES.map((ph, i) => `<option value="${i}"${i === phaseIndex ? ' selected' : ''}>${esc(ph.label + ' · ' + ph.title)}</option>`).join('')}</select></label></div>
          <ul class="sbl-tasks" role="list"></ul>
        </section>
        <p class="sbl-revs" role="status"></p>
        <div class="sbl-foot">
          <button class="te-button" type="button" data-remove>Remove from this list</button>
        </div>
      </div>`;

      const desks = main.querySelector('.sbl-desks');
      const drawDesks = counts => {
        desks.replaceChildren(...DESKS.map(d => {
          const li = document.createElement('li');
          li.className = 'sbl-desk' + (phase.focus.includes(d.key) ? ' is-focus' : '');
          const n = counts ? (counts[d.key] || 0) : null;
          li.innerHTML = `<a href="${esc(deskUrl(d, p.title, moment))}" target="_blank" rel="noopener" aria-label="Open ${esc(d.name)} for ${esc(p.title)} (new tab)">
            <span class="sbl-icon" aria-hidden="true">${d.icon}</span>
            <span class="sbl-desk-job">${esc(d.job)}</span>
            <strong>${esc(d.name)}</strong>
            <small>${esc(d.blurb)}</small>
            <span class="sbl-desk-foot">${n === null ? '' : n ? n + ' revision' + (n === 1 ? '' : 's') + ' attached' : 'No revisions yet'}${phase.focus.includes(d.key) ? ' · Focus now' : ''}</span></a>`;
          return li;
        }));
      };
      drawDesks(null);

      const tasks = main.querySelector('.sbl-tasks');
      const drawTasks = i => {
        const done = Array.isArray(p.checks[i]) ? p.checks[i] : [];
        tasks.replaceChildren(...PHASES[i].tasks.map((t, j) => {
          const li = document.createElement('li');
          const id = 'sbl-t-' + i + '-' + j;
          li.innerHTML = `<input type="checkbox" id="${id}"${done[j] ? ' checked' : ''}><label for="${id}">${esc(t)}</label>`;
          li.querySelector('input').onchange = e => {
            const arr = Array.isArray(p.checks[i]) ? p.checks[i] : [];
            arr[j] = e.target.checked; p.checks[i] = arr; save(state);
          };
          return li;
        }));
      };
      drawTasks(phaseIndex);
      main.querySelector('[data-phase]').onchange = e => drawTasks(Number(e.target.value));
      main.querySelector('[data-moment]').onchange = e => {
        moment = e.target.value;
        const url = new URL(location.href);
        if (moment) url.searchParams.set('moment', moment); else url.searchParams.delete('moment');
        history.replaceState(null, '', url);
        main.querySelectorAll('.sbl-desk a').forEach((a, k) => { a.href = deskUrl(DESKS[k], p.title, moment); });
      };
      main.querySelector('[data-edit]').onclick = () => { editing = p; view = 'new'; draw(); };
      const status = main.querySelector('.sbl-revs');
      main.querySelector('[data-remove]').onclick = () => {
        if (p.hasRevisions) {
          status.textContent = 'This production has attached revisions, so it stays in the binder. Download its packet from a desk before clearing browser data.';
          return;
        }
        if (!confirm('Remove “' + p.title + '” from this browser’s production list? Desk drafts saved under it stay in the desks.')) return;
        state.productions.splice(state.productions.indexOf(p), 1);
        if (norm(state.last) === norm(p.title)) state.last = '';
        save(state); selected = null; view = state.productions.length ? 'welcome' : 'new'; draw();
      };
      for (const a of main.querySelectorAll('.sbl-desk a')) a.addEventListener('click', () => { p.opened = new Date().toISOString(); save(state); });

      try {
        const counts = await revisionCounts(p.title);
        if (selected !== p || view !== 'dash') return;
        p.hasRevisions = !!(counts && counts.total);
        drawDesks(counts);
        status.textContent = counts && counts.total
          ? counts.total + ' revision' + (counts.total === 1 ? '' : 's') + ' attached across the desks · last on ' + new Date(counts.latest).toLocaleString()
          : 'No revisions attached yet. In a desk, open its Show binder button and choose Attach current revision.';
      } catch {
        status.textContent = 'Browser storage is unavailable here, so revision counts can’t be shown. The desks still open.';
      }
    }

    function draw() {
      drawList();
      if (view === 'new') drawForm();
      else if (view === 'dash' && selected) drawDash();
      else drawWelcome();
    }
    draw();
    window.addEventListener('focus', () => { if (view === 'dash' && selected) drawDash(); });
  }

  const start = () => document.querySelectorAll('[data-show-binder-launcher]').forEach(el => mount(el).catch(() => {
    el.textContent = 'The Show Binder could not start in this browser.';
  }));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.ShowBinderLauncher = { DESKS, PHASES, phaseFor, daysUntil };
})();
