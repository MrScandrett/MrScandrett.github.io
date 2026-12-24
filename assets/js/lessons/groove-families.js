/* groove-families.js: "One groove, many ways" in the drum lesson's Beats chapter (#groove-families).
 * The patterns are groove-families-data.js; notation and sound are the lesson's own (DrumLab.renderStaff and createPlayer).
 * Three collections share one picker, player and printer: famous grooves (eight versions a page), exercise pages
 * (drum-drills-data.js, twelve a page) and the 40 rudiments (drum-rudiments-data.js). Each page prints on one letter sheet into #drFamilyPrint; so does blank paper.
 */
(function () {
  'use strict';
  function init() {
    const host = document.getElementById('groove-families'), printRoot = document.getElementById('drFamilyPrint');
    const F = window.GrooveFamilies, D = window.DrumDrills, U = window.DrumRudiments, Lab = window.DrumLab, G = window.GrooveSheetCore;
    if (!host || !printRoot || !F || !D || !U || !Lab || !Lab.createPlayer || host.dataset.ready) return;
    host.dataset.ready = '1';
    const el = (tag, cls, text, parent) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      if (parent) parent.append(n);
      return n;
    };
    const btn = (cls, text, parent) => { const b = el('button', cls, text, parent); b.type = 'button'; return b; };
    const PREFIX = 'groove-family-';
    // A set is what "page 3 of 27" and "Print all" count; a shelf is a labelled row of buttons.
    const setOf = f => (f.rudiments ? U : f.drills ? D : { PAGES: F.FAMILIES }).PAGES;
    const SHELVES = [{ label: 'Famous grooves', pages: F.FAMILIES }, ...D.GROUPS.map(g => ({ label: g.label, pages: g.ids.map(id => D.PAGES.find(p => p.id === id)) })), { label: 'The 40 rudiments', pages: U.PAGES }];
    const ALL = SHELVES.flatMap(s => s.pages);
    const forPlayer = (v, n) => ({ ...v, name: v.n ? v.name : n + '. ' + v.name, desc: v.from ? v.from + '. ' + v.desc : v.desc, tip: 'Technique: ' + F.TECHNIQUES[v.tech].label.toLowerCase() + '. ' + F.TECHNIQUES[v.tech].about });
    let family = F.FAMILIES[0];

    /* ---------- on screen ---------- */
    const familyBtns = SHELVES.flatMap(set => {
      el('p', 'gf-set', set.label, host);
      const choose = el('div', 'dr-picker gf-families', null, host);
      choose.setAttribute('role', 'group');
      choose.setAttribute('aria-label', set.label);
      return set.pages.map(f => {
        const b = btn('dr-pick', f.short, choose);
        b.id = PREFIX + f.id;               // so #groove-family-funk, the page's QR code, opens here
        b.addEventListener('click', () => show(f));
        return b;
      });
    });
    const about = el('div', 'gf-about', null, host);
    const versions = el('div', 'dr-picker gf-versions', null, host);
    versions.setAttribute('role', 'group');
    versions.setAttribute('aria-label', 'Choose a version');
    const playerHost = el('div', 'dr-player', null, host);
    const player = Lab.createPlayer(playerHost, { patterns: [forPlayer(family.versions[0], 1)] });
    const actions = el('div', 'gf-actions', null, host);
    const printOne = btn('dr-mini dr-mini-primary', 'Print this page', actions);
    const printAll = btn('dr-mini', '', actions);
    const toSheet = btn('dr-mini', '', actions);
    const printBlank = btn('dr-mini', 'Print blank drum paper', actions);
    el('span', null, null, actions).setAttribute('data-print-ink-toggle', '');
    const said = el('p', 'gf-said', null, host);
    said.setAttribute('role', 'status');

    function pick(i) {
      [...versions.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
      player.load(forPlayer(family.versions[i], i + 1));
    }
    function show(f) {
      family = f;
      familyBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(ALL[i] === f)));
      about.textContent = '';
      el('h4', null, f.title, about);
      el('p', null, f.about, about);
      promise(f, el('p', null, null, about));
      if (f.goal) { const g = el('p', null, null, about); el('b', null, 'You have it when: ', g); g.append(f.goal); }
      versions.textContent = '';
      f.versions.forEach((v, i) => btn('dr-pick', v.n && !f.rudiments ? String(v.n) : v.n ? v.name : (i + 1) + '. ' + v.name, versions).addEventListener('click', () => pick(i)));
      printAll.textContent = f.rudiments ? 'Print all 40 rudiments (' + U.PAGES.length + ' pages)' : f.drills ? 'Print all ' + D.PAGES.length + ' exercise pages' : 'Print all ' + F.FAMILIES.length + ' groove pages and the technique finder';
      toSheet.textContent = 'Add these ' + f.versions.length + ' to the homework sheet';
      said.textContent = '';
      pick(0);
    }
    function promise(f, p) {
      el('b', null, 'Stays the same: ', p);
      p.append(f.stays + ' ');
      el('b', null, 'Changes: ', p);
      p.append(f.changes);
    }
    toSheet.addEventListener('click', () => {
      let storage = null;
      try { storage = window.localStorage; } catch (e) { /* blocked: the store says so below */ }
      const store = G.createStore(storage);
      family.versions.forEach(v => store.addPattern({ ...v, title: v.name, note: v.desc, ladder: F.tempoSteps(v.tempo) }));
      window.dispatchEvent(new Event('groove-sheet-changed'));
      said.textContent = store.persistent ? 'Added ' + family.versions.length + ' to the homework sheet, where you can edit, reorder and remove them.' : 'This browser blocks storage, so they could not be saved.';
    });

    /* ---------- on paper ---------- */
    const KEY = '✕ above the staff = cymbal, ○ = open hi-hat, ( ) = ghost note, > = accent, bottom space = bass drum.';
    /* Only the signs a page really uses, so the key stays one line. */
    function keyFor(f) {
      const some = test => f.versions.some(test), out = [KEY];
      if (some(v => v.tracks.pedal)) out.push('✕ below the staff = hi-hat foot.');
      if (some(v => v.sticking)) out.push('R = right hand, L = left hand.');
      if (some(v => v.footing)) out.push('R = right foot, L = left foot.');
      if (some(v => v.grace)) out.push('Small notes = played softly just before the main note.');
      if (some(v => v.buzz)) out.push('z on a stem = let the stick buzz.');
      return out.join(' ');
    }
    function head(kicker, title, right) {
      const h = el('header', 'dr-fl-head'), band = el('div', 'dr-fl-band', null, h);
      el('span', 'dr-fl-rungno', kicker, band);
      el('h2', null, title, band);
      if (right) el('span', 'dr-fl-span', right, band);
      return h;
    }
    function qr(f) {
      const box = el('figure', 'gf-qr');
      try { box.innerHTML = window.QR.toSvg(window.QR.encode(Lab.pageUrl() + '#' + PREFIX + f.id, 'M'), { border: 1, label: 'QR code: hear this page' }); } catch (e) { return null; }
      el('figcaption', null, 'Scan to hear it', box);
      return box;
    }
    /* One empty bar of 4/4 with the count (or the triplets of the shuffle page) to write a new version on. */
    function blankStaff(f) {
      const parts = f.versions[0].splits ? ['', 'trip', 'let'] : ['', 'e', '&', 'a'], W = 560, X = 40, step = (W - X - 10) / (4 * parts.length);
      let s = '<svg viewBox="0 0 ' + W + ' 88" role="img" aria-label="Empty bar to write in">';
      for (let l = 0; l < 5; l++) s += '<path d="M4 ' + (16 + l * 11) + 'H' + (W - 4) + '" stroke="#000"/>';
      s += '<path d="M10 27V49M15 27V49" stroke="#000" stroke-width="3"/><path d="M' + (X - 12) + ' 16V60M' + (W - 4) + ' 16V60" stroke="#000" stroke-width="1.5"/>';
      for (let k = 0; k < 4 * parts.length; k++) {
        const sub = k % parts.length;
        s += '<text x="' + (X + k * step + 6) + '" y="82" text-anchor="middle" font-size="' + (sub ? 12 : 15) + '" font-weight="' + (sub ? 400 : 700) + '">' + (sub ? parts[sub].replace('&', '&amp;') : k / parts.length + 1) + '</text>';
      }
      return s + '</svg>';
    }
    /* One page is always one sheet of paper. Swing, brackets and sticking make a staff taller, so the staves of a tall page
       are drawn a little narrower. `room` is the height in inches they may take together, each row counting its taller one. */
    function fitStaves(grid, room) {
      const COLUMN = 3.1, tall = [...grid.querySelectorAll('.dr-staff')].map(s => s.viewBox.baseVal.height / s.viewBox.baseVal.width);
      const rows = tall.reduce((sum, h, i) => sum + (i % 2 ? 0 : Math.max(h, tall[i + 1] || 0)), 0) * COLUMN;
      grid.style.setProperty('--gf-staff', Math.min(100, Math.round(100 * room / rows)) + '%');
    }
    function pageFor(f) {
      const sheet = el('section', 'dr-fl-sheet gf-sheet' + (f.drills ? ' gf-drills' : ''));
      sheet.append(head('Page ' + (setOf(f).indexOf(f) + 1) + ' of ' + setOf(f).length, f.title, f.drills ? (f.rudiments ? 'Numbers ' : 'Exercises ') + f.versions[0].n + '–' + f.versions[f.versions.length - 1].n : ''));
      const top = el('div', 'gf-top', null, sheet), words = el('div', null, null, top);
      const who = el('p', 'dr-fl-who', null, words);
      ['Name', 'Date'].forEach(t => el('span', null, t, who));
      el('p', 'dr-fl-rule', f.about, words);
      promise(f, el('p', 'dr-fl-rule', null, words));
      if (f.goal) { const g = el('p', 'dr-fl-rule', null, words); el('b', null, 'You have it when: ', g); g.append(f.goal); }
      el('p', 'dr-fl-howto', 'Count out loud. Play each one four times in a row, then tick the tempo.', words);
      const code = qr(f);
      if (code) top.append(code);
      const grid = el('ol', 'dr-fl-grid', null, sheet);
      f.versions.forEach((v, i) => {
        const li = el('li', 'dr-fl-ex', null, grid);
        el('span', 'dr-fl-num', String(v.n || i + 1), li);
        const body = el('div', 'dr-fl-body', null, li);
        if (!f.drills) {
          const line = el('p', 'gf-name', null, body);
          el('b', null, v.name, line);
          el('span', null, F.TECHNIQUES[v.tech].label, line);
          el('p', 'gf-from', v.from, body);
        }
        const view = Lab.renderStaff(v, { crop: true });
        view.svg.setAttribute('aria-label', 'Drum notation for ' + v.name);
        body.append(view.svg);
        const under = el('div', 'gf-under', null, body);
        el('p', 'dr-fl-cap', v.desc, under);
        const tempos = el('p', 'dr-fl-tempos', null, under);
        F.tempoSteps(v.tempo).forEach(bpm => { const s = el('span', null, null, tempos); el('i', null, null, s); s.append(String(bpm)); });
        tempos.append('BPM');
      });
      fitStaves(grid, f.drills ? 5.6 : 3.7);
      if (f.drills) {
        el('p', 'dr-fl-foot', keyFor(f), sheet);
        return sheet;
      }
      const foot = el('div', 'gf-end', null, sheet), mix = el('div', null, null, foot);
      el('h3', null, 'Put them together', mix);
      const list = el('ul', null, null, mix);
      f.mix.forEach(t => el('li', null, t, list));
      const own = el('div', null, null, foot);
      el('h3', null, '9. Write your own version', own);
      own.insertAdjacentHTML('beforeend', blankStaff(f));
      el('p', 'dr-fl-foot', KEY + ' These are simplified one-bar study versions, not transcriptions.', sheet);
      return sheet;
    }
    /* Drum manuscript: ten empty staves, four beats marked lightly under each. */
    function blankPage() {
      const sheet = el('section', 'dr-fl-sheet gf-sheet gf-blank');
      sheet.append(head('Drum paper', 'My own grooves'));
      const who = el('p', 'dr-fl-who', null, sheet);
      ['Name', 'Date'].forEach(t => el('span', null, t, who));
      for (let i = 0; i < 10; i++) sheet.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 700 78" aria-hidden="true">' + [0, 1, 2, 3, 4].map(l => '<path d="M2 ' + (14 + l * 9) + 'H698" stroke="#000" stroke-width=".8"/>').join('') +
        '<path d="M9 23V41M14 23V41" stroke="#000" stroke-width="3"/><path d="M360 14V50M698 14V50" stroke="#000"/>' +
        [0, 1].map(b => [0, 1, 2, 3].map(k => '<text x="' + (34 + b * 338 + k * 80) + '" y="70" font-size="10" text-anchor="middle">' + (k + 1) + '</text>').join('')).join('') + '</svg>');
      el('p', 'dr-fl-foot', KEY, sheet);
      return sheet;
    }
    function finderPage() {
      const sheet = el('section', 'dr-fl-sheet gf-sheet gf-finder');
      sheet.append(head('One groove, many ways', 'Technique finder'));
      el('p', 'dr-fl-rule', 'Pick a technique and practice it inside real grooves. The numbers match the versions on each page.', sheet);
      const table = el('table', null, null, sheet), row = el('tr', null, null, el('thead', null, null, table));
      ['Technique', 'Where to practice it'].forEach(t => { el('th', null, t, row).scope = 'col'; });
      const body = el('tbody', null, null, table);
      F.techniqueFinder().forEach(t => {
        const tr = el('tr', null, null, body), th = el('th', null, null, tr);
        th.scope = 'row';
        el('b', null, t.label, th);
        el('span', null, t.about, th);
        const ul = el('ul', null, null, el('td', null, null, tr));
        t.uses.forEach(u => { const li = el('li', null, null, ul); el('b', null, 'Page ' + u.page + ', no. ' + u.n, li); li.append(' ' + u.name + ' (' + u.family.short + ')'); });
      });
      return sheet;
    }
    function print(sheets) {
      player.stop();
      printRoot.replaceChildren(...sheets);
      document.body.classList.add('dr-printing-family');
      window.print();
    }
    window.addEventListener('afterprint', () => { document.body.classList.remove('dr-printing-family'); printRoot.textContent = ''; });
    printOne.addEventListener('click', () => print([pageFor(family)]));
    printAll.addEventListener('click', () => print(family.drills ? setOf(family).map(pageFor) : [finderPage(), ...F.FAMILIES.map(pageFor)]));
    printBlank.addEventListener('click', () => print([blankPage()]));

    const linked = () => ALL.find(f => location.hash === '#' + PREFIX + f.id);
    window.addEventListener('hashchange', () => { const f = linked(); if (f) show(f); });
    show(linked() || family);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
