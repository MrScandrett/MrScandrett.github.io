/* instrument-stations.js: every instrument lesson as a board of stations.
 *
 * The lesson below the instrument studio used to be one long scroll of chapters, folds and
 * reference boxes. This turns it into stations: a board with one short card per section, grouped by
 * the shared pathway stages (Meet, Set up, Read, Build, Play, Check, Reference). A student opens one
 * station at a time; the rest of the page steps aside. Each open station shows what is inside it, its
 * neighbours, the stations and studio tools that teach the same ideas (instrument-stations-core.js),
 * and adds itself to a printable worksheet (instrument-worksheet.js).
 *
 * A station is any section outside the studio with data-stage, data-route-label, data-reference-label
 * or data-station, plus #technique-lab, #performer-guide and the lesson-resource panes. data-station-label
 * names one; otherwise data-stage-label, data-route-label, data-reference-label, then its h2.
 * Sections move into the station viewer while open and go back to their place when closed, so ids,
 * listeners and links keep working: #reading still opens Reading, and #stage-read the Read stage.
 *
 * A sticky rail on every view lists every station by number (‹ › step, arrow keys walk it), the Ideas
 * cross-reference, the Worksheet, and the note names / colors switch every staff on the page follows.
 * Each move is a browser history entry, so Back and Forward step through the stations a student visited.
 *
 * window.InstrumentStations: { instrument, stations, tools, open(id), show(view), points(id), registerView(name, el) }
 */
(() => {
  'use strict';

  function init() {
    const Core = window.InstrumentStationsCore;
    const main = document.querySelector('main');
    if (!Core || !main || document.getElementById('stations')) return;
    const app = main.querySelector('[data-creation-app]');
    const file = (location.pathname.match(/instruments\/([\w-]+)\.html/) || [])[1] || '';
    const inst = { 'violin-fingerboard': 'violin' }[file] || file || 'piano';
    const instName = { piano: 'Piano', guitar: 'Guitar', violin: 'Violin', saxophone: 'Saxophone', drums: 'Drums', ukulele: 'Ukulele', kalimba: 'Kalimba' }[inst] || 'Instrument';
    const STAGE = {};
    Core.STAGES.forEach(s => { STAGE[s.id] = s; });

    const el = (tag, cls, text, parent) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      if (parent) parent.append(n);
      return n;
    };
    const button = (cls, text, parent, label) => {
      const b = el('button', cls, text, parent);
      b.type = 'button';
      if (label) b.setAttribute('aria-label', label);
      return b;
    };
    const inStudio = n => !!(app && app.contains(n));

    /* ------------------------------------------------------------- find the stations */
    const SEL = 'section[data-stage], section[data-route-label], section[data-reference-label], section[data-station], #technique-lab, #performer-guide, details[id^="pane-"]';
    let found = [...main.querySelectorAll(SEL)].filter(n => !inStudio(n) && !n.matches('.music-resources, #instrument-pathway, [hidden]'));
    found = found.filter(n => !found.some(o => o !== n && o.contains(n)));
    if (!found.length) return;

    const text = n => (n ? n.textContent : '').replace(/\s+/g, ' ').trim();
    function labelOf(n) {
      const d = n.dataset;
      if (d.stationLabel || d.stageLabel || d.routeLabel || d.referenceLabel) return d.stationLabel || d.stageLabel || d.routeLabel || d.referenceLabel;
      if (n.id === 'performer-guide') return 'Take-home page';
      if (n.tagName === 'DETAILS') return text(n.querySelector(':scope > summary')).replace(/^\W+\s*/u, '');
      return text(n.querySelector('h2')) || n.id;
    }
    function summaryOf(n) {
      if (n.dataset.stageSummary) return n.dataset.stageSummary;
      // Skip tags, kickers and captions: the first real sentence of the section.
      const ps = [...n.querySelectorAll('p')]
        .filter(p => !p.closest('summary, button, figcaption, .ip-sign, [class*="kicker"], [class*="eyebrow"], [class*="tag"]') && !/kicker|eyebrow|tag|label|hint|credit/i.test(p.className))
        .map(text).filter(t => t.length > 40 && !/^\p{Extended_Pictographic}/u.test(t));
      const items = [...n.querySelectorAll('li')].map(text).filter(t => t.length > 20);
      const out = Core.brief(ps[0] || items[0] || text(n.querySelector('h2')), 96);
      return out.toLowerCase() === labelOf(n).toLowerCase() ? '' : out;
    }
    let lastStage = 'build';
    const stations = found.map((n, i) => {
      let stage = n.dataset.stage;
      if (n.dataset.referenceLabel || n.id === 'performer-guide' || n.tagName === 'DETAILS') stage = 'reference';
      if (!STAGE[stage]) stage = lastStage;
      if (stage !== 'reference') lastStage = stage;
      if (!n.id) n.id = 'station-' + (i + 1);
      const prev = n.previousElementSibling, next = n.nextElementSibling;
      const s = {
        id: n.id, el: n, label: labelOf(n), stage, summary: summaryOf(n),
        heading: text(n.querySelector('h2')), text: text(n),
        sign: prev && prev.classList.contains('ip-sign') && !prev.classList.contains('ip-finish') ? prev : null,
        finish: next && next.classList.contains('ip-finish') ? next : null
      };
      s.concepts = Core.tag(s);
      return s;
    });
    // Board order is the pathway's, then reference; numbering follows the board.
    const ORDER = Core.STAGES.map(s => s.id);
    stations.sort((a, b) => ORDER.indexOf(a.stage) - ORDER.indexOf(b.stage) || found.indexOf(a.el) - found.indexOf(b.el));
    stations.forEach((s, i) => { s.num = i + 1; });
    const byId = new Map(stations.map(s => [s.id, s]));

    // Studio tools (the instrument home's activities) are cross-reference targets too.
    const tools = app ? [...app.querySelectorAll('.iw-panel[aria-label]')]
      .filter(p => !/^(instrument home|sound & display)$|help$/i.test(p.getAttribute('aria-label')))
      .map(p => {
        const label = p.getAttribute('aria-label');
        const t = { id: 'tool:' + p.id, label, tool: true, panel: p, heading: label, text: text(p).slice(0, 4000) };
        t.concepts = Core.tag(t);
        return t;
      }) : [];
    const everything = stations.concat(tools);

    /* ------------------------------------------------------------- put the old page away */
    const containers = new Set();
    stations.forEach(s => {
      for (let p = s.el.parentElement; p && p !== main; p = p.parentElement) containers.add(p);
    });
    main.querySelectorAll(':scope > nav.music-route, :scope > nav.ll-lesson-steps, :scope > nav.sax-steps').forEach(n => containers.add(n));
    // A stage signpost with no station after it (its stage lives in the studio) is noise here.
    main.querySelectorAll(':scope > .ip-sign').forEach(sign => {
      if (!stations.some(s => s.sign === sign || s.finish === sign)) containers.add(sign);
    });
    const hide = n => { n.setAttribute('hidden', 'until-found'); };
    function stow() {
      containers.forEach(hide);
      stations.forEach(s => { if (s !== current) partsOf(s).forEach(hide); });
    }
    const partsOf = s => [s.sign, s.el, s.finish].filter(Boolean);
    const pitched = inst !== 'drums';

    /* ------------------------------------------------------------- head + rail */
    const root = el('section', 'ist');
    root.id = 'stations';
    root.setAttribute('aria-labelledby', 'istTitle');
    const anchor = main.querySelector(':scope > #instrument-pathway') || (app && app.parentElement === main ? app : null);
    if (anchor) anchor.after(root); else main.append(root);

    // The rail sticks just under the site header (when the header itself sticks).
    function stickTop() {
      const h = document.querySelector('.site-header');
      const pos = h ? getComputedStyle(h).position : '';
      root.style.setProperty('--iw-sticky-top', h && (pos === 'sticky' || pos === 'fixed') ? h.offsetHeight + 'px' : '0px');
    }
    stickTop();
    window.addEventListener('resize', stickTop);

    const head = el('div', 'ist-head', null, root);
    const titleWrap = el('div', 'ist-title', null, head);
    el('h2', null, instName + ' stations', titleWrap).id = 'istTitle';
    el('p', 'ist-lede', 'Pick a station. The bar below follows you: jump to any station by number, step with ‹ ›, or use your browser’s Back button.', titleWrap);

    // One sticky bar on every view: all stations by number, step, Ideas, Worksheet, and the note display.
    const rail = el('nav', 'ist-rail', null, root);
    rail.setAttribute('aria-label', instName + ' stations');
    const homeBtn = button('ist-btn ist-home', '☰ All stations', rail);
    const jump = el('select', 'ist-jump ist-btn', null, rail);
    jump.setAttribute('aria-label', 'Jump to station');
    jump.add(new Option('Jump to station…', ''));
    for (const stage of Core.STAGES) {
      const members = stations.filter(s => s.stage === stage.id);
      if (!members.length) continue;
      const group = el('optgroup', '', null, jump);
      group.label = stage.name;
      members.forEach(s => group.append(new Option(s.num + '. ' + s.label, s.id)));
    }
    jump.addEventListener('change', () => { if (jump.value) open(jump.value); });
    const dots = el('ol', 'ist-dots', null, rail);
    let lastStageDot = '';
    const dotFor = new Map();
    stations.forEach(s => {
      const li = el('li', 'ist-dot-row', null, dots);
      if (s.stage !== lastStageDot) {
        lastStageDot = s.stage;
        li.classList.add('is-stage-start');
        el('span', 'ist-dot-stage', STAGE[s.stage].icon, li).title = STAGE[s.stage].name;
      }
      const b = button('ist-dot', null, li, s.num + '. ' + s.label);
      b.tabIndex = dotFor.size ? -1 : 0;
      b.dataset.station = s.id;
      b.title = STAGE[s.stage].name + ' · ' + s.label;
      el('span', 'ist-dot-num', String(s.num), b).setAttribute('aria-hidden', 'true');
      el('span', 'ist-dot-label', s.label, b).setAttribute('aria-hidden', 'true');
      b.addEventListener('click', () => open(s.id));
      dotFor.set(s.id, b);
    });
    // Arrow keys walk the numbers; Enter opens.
    dots.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const all = [...dots.querySelectorAll('.ist-dot')], i = all.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const n = all[Math.max(0, Math.min(all.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)))];
      all[i].tabIndex = -1;
      n.tabIndex = 0;
      n.focus();
      n.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    const stepWrap = el('span', 'ist-step', null, rail);
    const prevBtn = button('ist-btn ist-arrow', '‹', stepWrap, 'Previous station');
    const nextBtn = button('ist-btn ist-arrow', '›', stepWrap, 'Next station');
    const tabs = el('span', 'ist-tabs', null, rail);
    const xrefBtn = button('ist-btn ist-tab', '🔗 Ideas', tabs);
    xrefBtn.title = 'Cross-reference: every idea and where it is taught';
    const sheetBtn = button('ist-btn ist-tab', '🖨 Worksheet', tabs);
    const sheetCount = el('span', 'ist-count', '', sheetBtn);
    let namesBtn = null, colorsBtn = null;
    const MN = window.MusicNotation;
    if (pitched && MN && MN.setPreferences) {
      const notation = el('span', 'ist-notation', null, rail);
      notation.setAttribute('role', 'group');
      notation.setAttribute('aria-label', 'Notes on every staff');
      namesBtn = button('ist-toggle', 'A B C', notation);
      namesBtn.title = 'Note names: print the letter inside every note on this page’s staffs';
      namesBtn.setAttribute('aria-label', 'Note names');
      colorsBtn = button('ist-toggle is-colors', 'Colors', notation);
      colorsBtn.title = 'Note colors: C red, D orange, E yellow, F green, G teal, A blue, B violet';
      colorsBtn.setAttribute('aria-label', 'Note colors');
      const sync = () => {
        const p = MN.preferences || {};
        namesBtn.setAttribute('aria-pressed', String(!!p.pitchNames));
        colorsBtn.setAttribute('aria-pressed', String(!!p.noteColors));
      };
      namesBtn.addEventListener('click', () => MN.setPreferences({ pitchNames: !(MN.preferences || {}).pitchNames }));
      colorsBtn.addEventListener('click', () => MN.setPreferences({ noteColors: !(MN.preferences || {}).noteColors }));
      if (MN.onPreferencesChange) MN.onPreferencesChange(sync);
      sync();
    }

    /* ------------------------------------------------------------- board */
    const onSheet = new Set();
    const board = el('div', 'ist-board', null, root);
    const addButtons = [];
    const groups = Core.STAGES.map(st => ({ st, list: stations.filter(s => s.stage === st.id) })).filter(g => g.list.length);
    groups.forEach(g => {
      const box = el('div', 'ist-group', null, board);
      box.dataset.stage = g.st.id;
      const h = el('h3', 'ist-group-name', null, box);
      el('span', 'ist-group-icon', g.st.icon, h).setAttribute('aria-hidden', 'true');
      h.append(g.st.name);
      const ol = el('ol', 'ist-cards', null, box);
      g.list.forEach(s => {
        const li = el('li', 'ist-card-row', null, ol);
        const card = button('ist-card', null, li);
        card.dataset.station = s.id;
        el('span', 'ist-num', String(s.num), card).setAttribute('aria-hidden', 'true');
        const copy = el('span', 'ist-card-copy', null, card);
        el('strong', null, s.label, copy);
        if (s.summary) el('span', 'ist-card-sum', s.summary, copy);
        card.addEventListener('click', () => open(s.id));
        const add = button('ist-add', '＋', li);
        add.dataset.station = s.id;
        add.addEventListener('click', () => toggleSheet(s, add));
        addButtons.push(add);
      });
    });

    /* ------------------------------------------------------------- station viewer */
    const view = el('div', 'ist-view', null, root);
    view.hidden = true;
    const vhead = el('div', 'ist-station-head', null, view);
    const where = el('h2', 'ist-where', null, vhead);
    where.tabIndex = -1;
    const whereIcon = el('span', 'ist-where-icon', '', where);
    whereIcon.setAttribute('aria-hidden', 'true');
    const whereText = el('span', 'ist-where-text', 'Station', where);
    const addBtn = button('ist-btn ist-sheet-toggle', '＋ Worksheet', vhead);
    addButtons.push(addBtn);
    const inside = el('nav', 'ist-inside', null, view);
    inside.setAttribute('aria-label', 'In this station');
    const visual = el('div', 'ist-visual', null, view);
    const body = el('div', 'ist-body', null, view);
    const links = el('aside', 'ist-links', null, view);
    links.setAttribute('aria-label', 'Connections');
    const foot = el('div', 'ist-foot', null, view);
    const footPrev = button('ist-foot-btn', '‹ Previous station', foot);
    const footNext = button('ist-foot-btn is-next', 'Next station ›', foot);
    footPrev.hidden = footNext.hidden = true;

    /* ------------------------------------------------------------- cross-reference */
    const xref = el('div', 'ist-xref', null, root);
    xref.hidden = true;
    const xhead = el('div', 'ist-xhead', null, xref);
    el('h2', 'ist-xtitle', 'Ideas: every idea, and every station and tool that teaches it', xhead);
    const xfind = el('input', 'ist-find', null, xhead);
    xfind.type = 'search';
    xfind.placeholder = 'Find an idea…';
    xfind.setAttribute('aria-label', 'Find an idea');
    const table = el('div', 'ist-xtable', null, xref);
    const rows = Core.index(everything).map(row => {
      const r = el('div', 'ist-xrow', null, table);
      r.id = 'concept-' + row.concept.id;
      r.dataset.concept = row.concept.id;
      el('p', 'ist-xname', row.concept.label, r);
      const chips = el('div', 'ist-chips', null, r);
      row.ids.forEach(id => chipFor(everything.find(x => x.id === id), chips));
      return { r, words: (row.concept.label + ' ' + row.concept.re).toLowerCase() };
    });
    xfind.addEventListener('input', () => {
      const q = xfind.value.trim().toLowerCase();
      rows.forEach(({ r, words }) => { r.hidden = !!q && !words.includes(q) && !r.textContent.toLowerCase().includes(q); });
    });

    function chipFor(item, parent) {
      if (!item) return null;
      const b = button('ist-chip' + (item.tool ? ' is-tool' : ''), null, parent);
      el('span', 'ist-chip-icon', item.tool ? '🛠' : STAGE[item.stage].icon, b).setAttribute('aria-hidden', 'true');
      b.append(item.tool ? item.label : item.num + '. ' + item.label);
      b.title = item.tool ? 'Studio tool' : STAGE[item.stage].name + ' · station ' + item.num;
      b.addEventListener('click', () => (item.tool ? openTool(item) : open(item.id)));
      return b;
    }
    function openTool(t) {
      document.dispatchEvent(new CustomEvent('instrument-reveal', { detail: t.panel.id }));
      app.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    /* ------------------------------------------------------------- views and history */
    // Every move (open a station, Ideas, Worksheet, All stations) is a browser history entry, so the
    // Back and Forward buttons (and a phone's back swipe) step through what the student looked at.
    const views = { board, view, xref };
    const HASH = { board: '#stations', xref: '#ideas', worksheet: '#worksheet' };
    let shown = 'board';
    function show(name) {
      if (name !== 'station' && current) close();
      shown = name;
      Object.keys(views).forEach(k => { views[k].hidden = k !== (name === 'station' ? 'view' : name); });
      head.hidden = name !== 'board';
      root.dataset.view = name;
      jump.value = name === 'station' && current ? current.id : '';
      xrefBtn.setAttribute('aria-pressed', String(name === 'xref'));
      sheetBtn.setAttribute('aria-pressed', String(name === 'worksheet'));
      homeBtn.setAttribute('aria-pressed', String(name === 'board'));
      if (name !== 'station') dots.querySelectorAll('[aria-current]').forEach(d => d.removeAttribute('aria-current'));
      syncStep();
    }
    function record(hash, state, how) {
      if (how === 'none') return;
      if (how === 'replace' || location.hash === hash) history.replaceState(state, '', hash);
      else history.pushState(state, '', hash);
    }
    function go(name, how = 'push') {
      show(name);
      record(HASH[name], { ist: name }, how);
      scrollToRoot();
    }
    function scrollToRoot() {
      const top = root.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * 0.6) root.scrollIntoView({ block: 'start' });
    }
    homeBtn.addEventListener('click', () => { go('board'); focusCard(); });
    xrefBtn.addEventListener('click', () => { if (shown === 'xref') return go('board'); go('xref'); xfind.focus({ preventScroll: true }); });
    sheetBtn.addEventListener('click', () => (shown === 'worksheet' ? go('board') : go('worksheet')));
    function focusCard() {
      const card = last && board.querySelector('.ist-card[data-station="' + CSS.escape(last) + '"]');
      if (card) card.focus({ preventScroll: true });
    }

    /* ------------------------------------------------------------- open / close */
    let current = null, last = null, holders = [];
    function close() {
      if (!current) return;
      holders.forEach(([ph, node]) => { ph.replaceWith(node); hide(node); });
      holders = [];
      current = null;
    }
    function open(id, opts = {}) {
      const s = byId.get(id);
      if (!s) return;
      if (current !== s) {
        close();
        // Chapters a lesson script initialises on toggle still get their toggle.
        for (let p = s.el.parentElement; p && p !== main; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
        partsOf(s).forEach(node => {
          const ph = document.createComment('station ' + s.id);
          node.replaceWith(ph);
          holders.push([ph, node]);
          node.removeAttribute('hidden');
          body.append(node);
        });
        expand(s.el);
        current = s;
        last = s.id;
        render(s);
      }
      show('station');
      containers.forEach(hide);
      record('#' + s.id, { ist: 'station', id: s.id }, opts.history || 'push');
      if (opts.scroll !== false) scrollToRoot();
      if (opts.focus !== false) where.focus({ preventScroll: true });
      window.dispatchEvent(new Event('resize'));
    }
    // Drum chapters and lesson-resource panes fold themselves; a station is already one thing.
    function expand(n) {
      if (n.tagName === 'DETAILS') n.open = true;
      if (n.classList.contains('dr-chapter')) {
        n.classList.remove('is-collapsed');
        const c = n.querySelector('.section-content');
        if (c) { c.hidden = false; c.inert = false; }
      }
    }
    function syncStep() {
      const i = current ? stations.indexOf(current) : -1;
      prevBtn.disabled = i <= 0;
      nextBtn.disabled = i < 0 || i >= stations.length - 1;
      prevBtn.title = i > 0 ? 'Previous: ' + stations[i - 1].label : '';
      nextBtn.title = i >= 0 && i < stations.length - 1 ? 'Next: ' + stations[i + 1].label : '';
    }
    function render(s) {
      const i = stations.indexOf(s), prev = stations[i - 1], next = stations[i + 1];
      visual.replaceChildren(window.instrumentVisualGuide(s, inst));
      whereIcon.textContent = STAGE[s.stage].icon;
      whereText.textContent = '';
      el('span', 'ist-where-stage', STAGE[s.stage].name + ' · station ' + s.num + ' of ' + stations.length, whereText);
      el('span', 'ist-where-name', s.label, whereText);
      dots.querySelectorAll('[aria-current]').forEach(d => d.removeAttribute('aria-current'));
      const dot = dotFor.get(s.id);
      if (dot) {
        dotFor.forEach(b => { b.tabIndex = b === dot ? 0 : -1; });
        dot.setAttribute('aria-current', 'step');
        const r = dot.getBoundingClientRect(), box = dots.getBoundingClientRect();
        if (r.left < box.left || r.right > box.right) dots.scrollLeft += r.left - box.left - box.width / 2 + r.width / 2;
      }
      footPrev.hidden = !prev;
      footNext.hidden = !next;
      footPrev.textContent = prev ? '‹ ' + prev.num + '. ' + prev.label : '';
      footNext.textContent = next ? next.num + '. ' + next.label + ' ›' : '';
      syncAdds();
      // In this station: its own sub-headings, one tap each.
      inside.textContent = '';
      const subs = [...s.el.querySelectorAll('h3')].filter(h => text(h) && !h.closest('.ip-sign, [hidden], button, summary'));
      inside.hidden = subs.length < 2;
      if (subs.length >= 2) {
        el('span', 'ist-inside-label', 'In this station', inside);
        subs.slice(0, 12).forEach(h => {
          const b = button('ist-jump', text(h).replace(/\s*\(.*$/, '').slice(0, 42), inside);
          b.addEventListener('click', () => {
            for (let p = h.parentElement; p && p !== body; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
            h.scrollIntoView({ block: 'start', behavior: 'smooth' });
          });
        });
      }
      // Connects to: stations and tools teaching the same ideas, then the ideas themselves.
      links.textContent = '';
      const rel = Core.related(everything, s.id, 6);
      const box1 = el('div', 'ist-links-box', null, links);
      el('h3', null, 'Connects to', box1);
      const c1 = el('div', 'ist-chips', null, box1);
      if (rel.length) rel.forEach(r => {
        const chip = chipFor(r.station, c1);
        chip.title += ' · shares: ' + r.shared.map(c => Core.concept(c).label.toLowerCase()).join(', ');
      });
      else el('p', 'ist-none', 'This station stands on its own.', c1);
      if (s.concepts.length) {
        const box2 = el('div', 'ist-links-box', null, links);
        el('h3', null, 'Ideas in this station', box2);
        const c2 = el('div', 'ist-chips', null, box2);
        s.concepts.forEach(cid => {
          const b = button('ist-chip is-idea', Core.concept(cid).label, c2);
          b.title = 'See every station and tool with this idea';
          b.addEventListener('click', () => showConcept(cid));
        });
      }
    }
    function showConcept(cid) {
      go('xref');
      xfind.value = '';
      rows.forEach(({ r }) => { r.hidden = false; r.classList.toggle('is-lit', r.dataset.concept === cid); });
      const row = document.getElementById('concept-' + cid);
      if (row) { row.scrollIntoView({ block: 'center' }); }
    }
    const step = d => {
      const i = stations.indexOf(current);
      const s = stations[i + d];
      if (s) open(s.id);
    };
    prevBtn.addEventListener('click', () => step(-1));
    nextBtn.addEventListener('click', () => step(1));
    footPrev.addEventListener('click', () => step(-1));
    footNext.addEventListener('click', () => step(1));
    addBtn.addEventListener('click', () => current && toggleSheet(current, addBtn));

    /* ------------------------------------------------------------- worksheet hand-off */
    // ＋ adds a station's notes to the worksheet; on a station already there it shows ✓ and takes it off.
    function toggleSheet(s, from) {
      const type = onSheet.has(s.id) ? 'instrument-worksheet-remove' : 'instrument-worksheet-add';
      document.dispatchEvent(new CustomEvent(type, { detail: { item: { t: 'station', id: s.id }, from } }));
    }
    function syncAdds() {
      addButtons.forEach(b => {
        const s = b === addBtn ? current : byId.get(b.dataset.station);
        if (!s) return;
        const on = onSheet.has(s.id);
        b.classList.toggle('is-on', on);
        if (b === addBtn) b.textContent = on ? '✓ On worksheet' : '＋ Worksheet';
        else b.textContent = on ? '✓' : '＋';
        b.setAttribute('aria-label', (on ? 'Take ' + s.label + ' off the worksheet' : 'Add ' + s.label + ' to the worksheet'));
        b.title = on ? 'On the worksheet: press to take it off' : 'Add to the worksheet';
      });
    }
    document.addEventListener('instrument-worksheet-count', e => {
      const d = typeof e.detail === 'number' ? { count: e.detail, stations: [] } : (e.detail || {});
      const n = d.count || 0;
      onSheet.clear();
      (d.stations || []).forEach(id => onSheet.add(id));
      sheetCount.textContent = n ? ' ' + n : '';
      sheetBtn.setAttribute('aria-label', 'Worksheet' + (n ? ', ' + n + ' items' : ''));
      syncAdds();
    });

    /* Key points for a station worksheet: its sub-headings with their first sentence, else its list
       items, else its first paragraphs. */
    function points(id) {
      const s = byId.get(id);
      if (!s) return [];
      const out = [];
      const hs = [...s.el.querySelectorAll('h3')].filter(h => text(h) && !h.closest('.ip-sign, button'));
      hs.forEach(h => {
        let n = h.nextElementSibling;
        while (n && !text(n)) n = n.nextElementSibling;
        out.push({ title: text(h), text: n && !/^H\d$/.test(n.tagName) ? Core.brief(text(n), 150) : '' });
      });
      if (!out.length) [...s.el.querySelectorAll('li')].filter(li => !li.querySelector('li') && text(li).length > 20).slice(0, 6)
        .forEach(li => out.push({ title: '', text: Core.brief(text(li), 160) }));
      if (!out.length) [...s.el.querySelectorAll('p')].map(text).filter(t => t.length > 40).slice(0, 4)
        .forEach(t => out.push({ title: '', text: Core.brief(t, 160) }));
      return out.slice(0, 6);
    }

    /* ------------------------------------------------------------- links, history and find-in-page */
    function stationFor(target) {
      if (!target || inStudio(target) || root.contains(target) && !body.contains(target)) return null;
      return stations.find(s => partsOf(s).some(p => p === target || p.contains(target)))
        || stations.find(s => target.contains(s.el)) || null;
    }
    function reveal(hash, how = 'replace') {
      if (!hash || hash === '#') return false;
      let id;
      try { id = decodeURIComponent(hash.slice(1)); } catch (e) { return false; }
      if (id === 'stations') { show('board'); return true; }
      if (id === 'ideas') { show('xref'); return true; }
      if (id === 'worksheet') { show('worksheet'); return true; }
      const target = document.getElementById(id);
      const s = stationFor(target);
      if (!s) return false;
      open(s.id, { history: how, scroll: false, focus: false });
      for (let p = target.parentElement; p && p !== body; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
      requestAnimationFrame(() => (target === s.el ? root : target).scrollIntoView({ block: 'start' }));
      return true;
    }
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || !a.hash || a.closest('.iws-paper')) return;
      const before = location.hash;
      if (reveal(a.hash, 'none')) {
        e.preventDefault();
        if (before !== a.hash) history.pushState({ ist: 'link' }, '', a.hash);
      }
    }, true);
    let popping = false;
    window.addEventListener('popstate', e => {
      popping = true;
      setTimeout(() => { popping = false; }, 0);
      const st = e.state;
      if (st && st.ist === 'station') open(st.id, { history: 'none', focus: false });
      else if (st && views[st.ist]) { show(st.ist); scrollToRoot(); }
      else if (!reveal(location.hash, 'none')) { show('board'); }
    });
    window.addEventListener('hashchange', () => { if (!popping) reveal(location.hash); });
    stations.forEach(s => partsOf(s).forEach(p => p.addEventListener('beforematch', () => open(s.id, { history: 'replace', scroll: false, focus: false }))));

    /* ------------------------------------------------------------- printing the lesson */
    // The page's own Print still prints the whole lesson: every station goes back in place for it.
    let printedAll = false;
    window.addEventListener('classroomos:print-prepare', () => {
      if (document.body.classList.contains('iws-printing') || current) return;
      printedAll = true;
      containers.forEach(n => n.removeAttribute('hidden'));
      stations.forEach(s => partsOf(s).forEach(p => p.removeAttribute('hidden')));
      stations.forEach(s => { expand(s.el); for (let p = s.el.parentElement; p && p !== main; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; });
      root.hidden = true;
    });
    window.addEventListener('afterprint', () => {
      if (!printedAll) return;
      printedAll = false;
      root.hidden = false;
      stow();
    });

    /* ------------------------------------------------------------- public */
    window.InstrumentStations = {
      instrument: inst, instrumentName: instName, stations, tools, open, points, root, reveal, rail,
      show(name) { go(name); },
      stage: id => STAGE[id],
      registerView(name, node) { views[name] = node; root.append(node); node.hidden = shown !== name; }
    };
    stow();
    show('board');
    if (location.hash && !/^#worksheet=/.test(location.hash)) reveal(location.hash);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
