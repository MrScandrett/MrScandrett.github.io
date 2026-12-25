/* instrument-worksheet.js: build a custom printable worksheet on any instrument lesson.
 *
 * Lives in the stations area (instrument-stations.js) as its own view. A student or teacher adds
 * scales in any key (engraved, with the instrument's own diagram), practice patterns, triads in a key,
 * exercises (name the notes, intervals, build chords, chord shapes, Hanon, grooves, rudiments, counting),
 * station notes with questions, a practice log and blank manuscript, then prints it on letter paper.
 * The music comes from instrument-worksheet-core.js; each item is plain data, so the sheet is saved per
 * instrument in this browser and travels as a link (#worksheet=…) and a QR code on the printout.
 *
 * The paper is the print: a letter page drawn at print size (scaled to fit), cut into pages the way the
 * printer will cut it. In Print preview every piece (a staff, a diagram, a hint, a question, the Name
 * line, the QR code) can be removed, and every line of words rewritten; edits are kept per item as
 * { hide: [part], text: { part: words } } and print exactly as shown. Every change can be undone.
 */
(() => {
  'use strict';

  function init() {
    const S = window.InstrumentStations, W = window.InstrumentWorksheetCore, MN = window.MusicNotation;
    if (!S || !W || document.getElementById('worksheet')) return;
    const inst = S.instrument;
    const P = W.PROFILES[inst] || W.PROFILES.piano;
    const pitched = P.pitched && !!MN;
    const STORE = 'classroomos:worksheet:v1:' + (S.sheetKey || inst);
    const H = window.HanonSheet;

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
    const select = (parent, label, options, value) => {
      const wrap = el('label', 'iws-field', null, parent);
      el('span', null, label, wrap);
      const s = el('select', null, null, wrap);
      options.forEach(([v, t]) => s.add(new Option(t, v)));
      if (value != null) s.value = value;
      return s;
    };
    const seed = () => 1 + Math.floor(Math.random() * 99998);
    const html = (cls, markup, parent) => { const d = el('div', cls, null, parent); d.innerHTML = markup; return d; };

    /* ------------------------------------------------------------- the sheet */
    function load() {
      try { const s = W.cleanSheet(JSON.parse(localStorage.getItem(STORE) || 'null')); if (s) return s; } catch (e) { /* ignore */ }
      return { title: '', answers: false, items: [] };
    }
    let sheet = load();
    // Undo / redo: a snapshot of the sheet before every change.
    const past = [], future = [];
    const snap = () => JSON.stringify(sheet);
    function save() {
      try {
        localStorage.setItem(STORE, JSON.stringify(sheet));
        saveWarning.hidden = true;
      } catch {
        saveWarning.hidden = false;
      }
      document.dispatchEvent(new CustomEvent('instrument-worksheet-count', {
        detail: { count: sheet.items.length, stations: sheet.items.filter(i => i.t === 'station').map(i => i.id) }
      }));
    }
    function change(fn) {
      past.push(snap());
      if (past.length > 80) past.shift();
      future.length = 0;
      fn();
      save();
      render();
    }
    function travel(from, to) {
      if (!from.length) return false;
      to.push(snap());
      sheet = W.cleanSheet(JSON.parse(from.pop())) || sheet;
      save();
      render();
      return true;
    }
    const undo = () => travel(past, future);
    const redo = () => travel(future, past);
    function add(item, from) {
      const clean = W.cleanItem(item);
      if (!clean) return false;
      if (sheet.items.length >= W.LIMIT) { toast('A worksheet holds ' + W.LIMIT + ' items. Print this one, then start another.'); return false; }
      change(() => sheet.items.push(clean));
      toast('Added “' + titleOf(clean) + '” · ' + sheet.items.length + ' on the worksheet', { undo: true, open: true });
      if (from) { from.classList.add('is-added'); setTimeout(() => from.classList.remove('is-added'), 1200); }
      return true;
    }
    function removeAt(i) {
      const it = sheet.items[i];
      if (!it) return;
      change(() => sheet.items.splice(i, 1));
      toast('Took “' + titleOf(it) + '” off the worksheet', { undo: true });
    }
    function removeMatching(item) {
      const i = sheet.items.map(x => x.t === item.t && x.id === item.id).lastIndexOf(true);
      if (i >= 0) removeAt(i);
    }

    /* ------------------------------------------------------------- the view */
    const view = el('div', 'iws');
    view.id = 'worksheet';
    view.setAttribute('aria-labelledby', 'iwsTitle');
    view.dataset.mode = 'build';
    el('h2', 'iws-sr', S.instrumentName + ' worksheet builder', view).id = 'iwsTitle';

    const layout = el('div', 'iws-layout', null, view);
    const controls = el('div', 'iws-controls', null, layout);
    controls.setAttribute('aria-label', 'Add to the worksheet');
    const paperWrap = el('div', 'iws-paper-wrap', null, layout);

    const topics = el('div', 'iws-topics', null, controls);
    topics.setAttribute('role', 'group');
    topics.setAttribute('aria-label', 'Worksheet concepts');
    function group(title, hint) {
      const g = el('fieldset', 'iws-group', null, controls);
      const pick = button('iws-topic', title, topics);
      g.hidden = topics.children.length > 1;
      pick.setAttribute('aria-pressed', String(!g.hidden));
      pick.addEventListener('click', () => {
        for (const panel of controls.querySelectorAll('fieldset')) panel.hidden = panel !== g;
        for (const b of topics.children) b.setAttribute('aria-pressed', String(b === pick));
      });
      el('legend', 'iws-sr', title, g);
      if (hint) el('p', 'iws-hint', hint, g);
      return g;
    }
    const tonicOptions = W.TONICS.map(t => [t, t]);
    const scaleOptions = W.SCALES.map(s => [s.id, s.name]);

    if (pitched) {
      const g = group('Scales', P.naturalsOnly ? 'A 17-key kalimba is tuned to C major: keys with sharps or flats need retuned tines.' : 'Engraved on the staff, with the ' + P.name.toLowerCase() + ' diagram underneath.');
      const row = el('div', 'iws-row', null, g);
      const key = select(row, 'Key', tonicOptions, 'C');
      const scale = select(row, 'Scale', scaleOptions, 'major');
      const row2 = el('div', 'iws-row', null, g);
      const oct = select(row2, 'Octaves', [['1', '1'], ['2', '2']], '1');
      const dir = select(row2, 'Direction', [['up', 'Up'], ['updown', 'Up and down']], 'updown');
      const names = select(row2, 'Note names', [['show', 'Printed'], ['blank', 'Write them in']], 'show');
      const addScale = button('iws-add', '＋ Add scale', g);
      addScale.addEventListener('click', () => add({ t: 'scale', key: key.value, scale: scale.value, oct: +oct.value, dir: dir.value, names: names.value }, addScale));
      const patterns = group('Patterns', 'Choose a scale and turn it into a sequence.');
      const row3 = el('div', 'iws-row', null, patterns);
      const patternKey = select(row3, 'Key', tonicOptions, 'C');
      const patternScale = select(row3, 'Scale', scaleOptions, 'major');
      const pat = select(row3, 'Pattern', [['thirds', 'In thirds'], ['threes', 'Groups of 3'], ['fours', 'Groups of 4']], 'thirds');
      const addPat = button('iws-add', '＋ Add pattern', row3);
      addPat.onclick = () => add({ t: 'pattern', key: patternKey.value, scale: patternScale.value, kind: pat.value }, addPat);

      const chords = group('Chords', 'Choose a chord and its bass note. Play the notes separately on melody instruments.');
      const chordRow = el('div', 'iws-row', null, chords);
      const root = select(chordRow, 'Root', tonicOptions, 'C');
      const quality = select(chordRow, 'Chord type', W.CHORDS.map(c => [c.id, c.name]), 'major');
      const inversion = select(chordRow, 'Inversion', [], '');
      const summary = el('output', 'iws-pitches', null, chords);
      const addChord = button('iws-add', '＋ Add chord', chords);
      function updateChord() {
        const notes = W.spellChord(root.value, quality.value, +inversion.value, P);
        summary.textContent = notes ? notes.map(W.nameOf).join(' · ') : 'Choose an enharmonic root.';
        addChord.disabled = !notes;
      }
      quality.onchange = () => {
        const type = W.CHORDS.find(c => c.id === quality.value);
        inversion.replaceChildren(...type.semis.map((_,i) => new Option(['Root position','First','Second','Third','Fourth'][i], i)));
        updateChord();
      };
      root.onchange = inversion.onchange = updateChord;
      quality.onchange();
      addChord.onclick = () => add({ t:'chord', key:root.value, quality:quality.value, inv:+inversion.value }, addChord);
      const triadRow = el('div', 'iws-row', null, chords);
      const triadKey = select(triadRow, 'Major key', tonicOptions, 'C');
      const addTri = button('iws-add is-small', '＋ All seven triads', triadRow);
      addTri.onclick = () => add({ t:'triads', key:triadKey.value, names:'show' }, addTri);

      const e = group('Exercises', 'New questions every time you add one. “Show answers” fills in an answer key.');
      const clefRow = el('div', 'iws-row', null, e);
      const clef = P.twoHands ? select(clefRow, 'Clef', [['treble', 'Treble'], ['bass', 'Bass']], 'treble') : null;
      const ex = el('div', 'iws-buttons', null, e);
      const exBtn = (label, make) => { const b = button('iws-add is-small', label, ex); b.addEventListener('click', () => add(make(), b)); };
      const c = () => (clef ? clef.value : 'treble');
      exBtn('＋ Name the notes', () => ({ t: 'name-notes', clef: c(), n: 12, seed: seed() }));
      exBtn('＋ Name the sharps & flats', () => ({ t: 'name-notes', clef: c(), n: 12, acc: true, seed: seed() }));
      exBtn('＋ Intervals', () => ({ t: 'intervals', clef: c(), n: 8, seed: seed() }));
      exBtn('＋ Build chords', () => ({ t: 'build-chords', clef: c(), n: 6, seed: seed() }));
      if (P.chords) {
        exBtn('＋ Chord shapes', () => ({ t: 'chords', names: 'show' }));
        exBtn('＋ Name the chord shapes', () => ({ t: 'chords', names: 'blank' }));
      }
      if (inst === 'piano' && H) {
        const hrow = el('div', 'iws-row', null, group('Hanon'));
        const hn = select(hrow, 'Hanon No.', H.DATA.map(d => [String(d.n), String(d.n)]), '1');
        const hk = select(hrow, 'Key', H.KEYS.map(k => [k.id, k.label]), 'C');
        const hb = button('iws-add is-small', '＋ Hanon', hrow);
        hb.addEventListener('click', () => add({ t: 'hanon', n: +hn.value, key: hk.value }, hb));
      }
    }
    // The Drums lesson's own beats, rudiments and fills, engraved the way the lesson shows them.
    const Lab = inst === 'drums' ? window.DrumLab : null;
    const DRILLS = [['beats', 'Beats'], ['rudiments', 'Rudiments'], ['fills', 'Fills']];
    const drillOf = it => (Lab && Lab.SETS[it.set] && Lab.SETS[it.set][it.n]) || null;
    const TECHS = Lab && window.DrumTechniques ? window.DrumTechniques.TECHNIQUES : [];
    const beatOf = it => (Lab && window.GrooveSheetCore ? window.GrooveSheetCore.parseHash('#' + it.code) : null);
    if (Lab) {
      const g = group('From this lesson', 'In drum notation, as the lesson shows it. Every player on the page also has a ＋ Add to worksheet button, and so does Build a beat.');
      const row = el('div', 'iws-row', null, g);
      const wrap = el('label', 'iws-field is-wide', null, row);
      el('span', null, 'Pattern', wrap);
      const sel = el('select', null, null, wrap);
      DRILLS.forEach(([set, label]) => {
        const og = el('optgroup', null, null, sel);
        og.label = label;
        Lab.SETS[set].forEach((p, n) => og.append(new Option(p.name, set + ':' + n)));
      });
      const tg = el('optgroup', null, null, sel);
      tg.label = 'Techniques';
      TECHS.forEach((t, i) => tg.append(new Option(t.title, 'technique:' + (i + 1))));
      const b = button('iws-add is-small', '＋ Pattern', row);
      b.addEventListener('click', () => { const [set, n] = sel.value.split(':'); add(set === 'technique' ? { t: set, n: +n } : { t: 'drill', set, n: +n }, b); });
    }
    if (inst === 'drums') {
      const g = group('Grooves & rudiments', 'Drum grids print with the counts on top.');
      const r1 = el('div', 'iws-row', null, g);
      const gr = select(r1, 'Groove', W.GROOVES.map(x => [x.id, x.name]), 'rock');
      const gb = button('iws-add is-small', '＋ Groove', r1);
      gb.addEventListener('click', () => add({ t: 'groove', id: gr.value }, gb));
      const r2 = el('div', 'iws-row', null, g);
      const ru = select(r2, 'Rudiment', W.RUDIMENTS.map(x => [x.id, x.name]), 'paradiddle');
      const rb = button('iws-add is-small', '＋ Rudiment', r2);
      rb.addEventListener('click', () => add({ t: 'rudiment', id: ru.value }, rb));
      const cb = button('iws-add is-small', '＋ Count the rhythm', g);
      cb.addEventListener('click', () => add({ t: 'count', n: 4, seed: seed() }, cb));
    }
    {
      const g = group('Concept notes', 'Key points from a station, with questions to answer.');
      const row = el('div', 'iws-row', null, g);
      const st = el('label', 'iws-field is-wide', null, row);
      el('span', null, 'Station', st);
      const sel = el('select', null, null, st);
      W && S.stations.length && [...new Set(S.stations.map(s => s.stage))].forEach(stage => {
        const og = el('optgroup', null, null, sel);
        og.label = S.stage(stage).name;
        S.stations.filter(s => s.stage === stage).forEach(s => og.append(new Option(s.num + '. ' + s.label, s.id)));
      });
      const sb = button('iws-add is-small', '＋ Station notes', row);
      sb.addEventListener('click', () => add({ t: 'station', id: sel.value }, sb));
    }
    {
      const g = group('Practice & blank pages');
      const row = el('div', 'iws-row', null, g);
      const lb = button('iws-add is-small', '＋ Practice log', row);
      lb.addEventListener('click', () => add({ t: 'log' }, lb));
      const kinds = [['lines', 'Writing lines']];
      if (pitched) kinds.unshift(['staff', 'Blank staves']);
      if (P.diagram === 'frets') kinds.push(['tab', 'Blank tab'], ['boxes', 'Blank chord boxes']);
      if (inst === 'piano') kinds.push(['keys', 'Blank keyboards']);
      if (inst === 'drums') kinds.unshift(['grid', 'Blank drum grids']);
      const row2 = el('div', 'iws-row', null, g);
      const bk = select(row2, 'Blank page', kinds, kinds[0][0]);
      const bb = button('iws-add is-small', '＋ Add', row2);
      bb.addEventListener('click', () => add({ t: 'blank', kind: bk.value }, bb));
    }

    // Sheet bar: Build / Print preview, undo, print, link; then the title and answer key.
    const sbar = el('div', 'iws-sheet-bar', null, paperWrap);
    const modes = el('div', 'iws-modes', null, sbar);
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'Worksheet mode');
    const buildBtn = button('iws-mode', '🛠 Build', modes);
    const previewBtn = button('iws-mode', '👁 Print preview', modes);
    previewBtn.title = 'See the pages exactly as they print. Click any words to change them; ✕ takes a piece off.';
    const undoBtn = button('ist-btn iws-icon-btn', '↶', sbar, 'Undo');
    undoBtn.title = 'Undo (Ctrl+Z)';
    const redoBtn = button('ist-btn iws-icon-btn', '↷', sbar, 'Redo');
    redoBtn.title = 'Redo (Ctrl+Shift+Z)';
    const pagesOut = el('span', 'iws-pages', null, sbar);
    pagesOut.setAttribute('aria-live', 'polite');
    const printBtn = button('ist-btn ist-btn-main', '🖨 Print', sbar);
    const paperSize=window.MusicPaper?.mount(printBtn);
    const linkBtn = button('ist-btn', '🔗 Copy link', sbar);
    const clearBtn = button('ist-btn', 'Start over', sbar);

    const saveWarning = el('p', 'iws-save-warning', 'Saved for this session only. Use Copy link or Print to keep your worksheet.', paperWrap);
    saveWarning.setAttribute('role', 'status');
    saveWarning.hidden = true;

    const sbar2 = el('div', 'iws-sheet-bar is-second', null, paperWrap);
    const titleField = el('label', 'iws-field is-title', null, sbar2);
    el('span', null, 'Title', titleField);
    const titleIn = el('input', null, null, titleField);
    titleIn.maxLength = 80;
    titleIn.placeholder = S.instrumentName + ' worksheet';
    let titleSnap = null;
    titleIn.addEventListener('focus', () => { titleSnap = snap(); });
    titleIn.addEventListener('input', () => {
      if (titleSnap) { past.push(titleSnap); future.length = 0; titleSnap = null; }
      sheet.title = titleIn.value;
      save();
      paperTitle.textContent = sheet.title || titleIn.placeholder;
      syncUndo();
    });
    const ansLabel = el('label', 'iws-check', null, sbar2);
    const ans = el('input', null, null, ansLabel);
    ans.type = 'checkbox';
    ansLabel.append(' Answer key');
    ans.addEventListener('change', () => change(() => { sheet.answers = ans.checked; }));
    let notesLabel = null;
    if (pitched && MN.setPreferences) {
      notesLabel = el('span', 'iws-notes-pref', null, sbar2);
      const mk = (label, key, title) => {
        const l = el('label', 'iws-check', null, notesLabel), i = el('input', null, null, l);
        i.type = 'checkbox';
        l.append(' ' + label);
        l.title = title;
        i.addEventListener('change', () => MN.setPreferences({ [key]: i.checked }));
        return i;
      };
      const nIn = mk('Note names', 'pitchNames', 'Letter names inside the notes of scales, patterns, chords and Hanon (never on the quizzes)');
      const cIn = mk('Note colors', 'noteColors', 'Color each note by its letter: C red, D orange, E yellow, F green, G teal, A blue, B violet');
      const sync = () => { nIn.checked = !!(MN.preferences || {}).pitchNames; cIn.checked = !!(MN.preferences || {}).noteColors; };
      sync();
      if (MN.onPreferencesChange) MN.onPreferencesChange(() => { sync(); render(); });
    }
    const restoreSheet = button('ist-btn iws-restore', '↺ Put the header and footer back', sbar2);

    const help = el('p', 'iws-preview-help', null, paperWrap);
    help.innerHTML = '<strong>Print preview.</strong> This is exactly what prints, page by page. Click any words to change them. Point at a piece and press <b>✕</b> (or select it and press Delete) to leave it off. <b>↶</b> undoes.';

    // The page is drawn at print size (8.5 in wide, 0.5 in margins) and scaled to fit, so what
    // breaks onto page 2 here is what breaks onto page 2 on paper.
    const stage = el('div', 'iws-stage', null, paperWrap);
    const paper = el('article', 'iws-paper', null, stage);
    paper.setAttribute('aria-label', 'Worksheet preview');
    paper.setAttribute('data-night-keep', '');
    paper.setAttribute('data-skin-keep', '');
    paper.setAttribute('data-present', 'off');
    paper.setAttribute('data-no-glossary', '');
    const ph = el('header', 'iws-paper-head', null, paper);
    const paperTitle = el('h1', 'iws-paper-title', '', ph);
    const keyLabel = el('strong', 'iws-key-label', 'Answer key', ph);
    const who = el('p', 'iws-who', null, ph);
    who.innerHTML = '<span>Name <i></i></span><span>Date <i></i></span>';
    const items = el('div', 'iws-items', null, paper);
    const pfoot = el('footer', 'iws-paper-foot', null, paper);
    const partX = button('iws-part-x iws-noprint', '✕', stage, 'Leave this piece off the page');
    partX.hidden = true;

    const status = el('div', 'iws-toast');
    status.setAttribute('role', 'status');
    document.body.append(status);
    let toastTimer = 0;
    function toast(msg, opts = {}) {
      status.textContent = '';
      el('span', null, msg, status);
      if (opts.undo) {
        const u = button('iws-toast-go', '↶ Undo', status);
        u.addEventListener('click', () => { undo(); status.classList.remove('is-on'); });
      }
      if (opts.open && view.hidden) {
        const go = button('iws-toast-go is-quiet', 'Open worksheet', status);
        go.addEventListener('click', () => { S.show('worksheet'); status.classList.remove('is-on'); });
      }
      status.classList.add('is-on');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => status.classList.remove('is-on'), opts.undo ? 6000 : 3600);
    }

    /* ------------------------------------------------------------- items */
    const scaleName = id => (W.SCALES.find(s => s.id === id) || W.SCALES[0]).name;
    function titleOf(it) {
      switch (it.t) {
        case 'chord': return it.key + ' ' + W.CHORDS.find(c => c.id === it.quality).name + ' · ' + ['root position','first inversion','second inversion','third inversion','fourth inversion'][it.inv];
        case 'scale': return it.key + ' ' + scaleName(it.scale).toLowerCase() + ' scale' + ((it.oct || 1) > 1 ? ', ' + it.oct + ' octaves' : '');
        case 'pattern': return it.key + ' ' + scaleName(it.scale).toLowerCase() + ' ' + { thirds: 'in thirds', threes: 'in groups of 3', fours: 'in groups of 4' }[it.kind || 'thirds'];
        case 'triads': return 'The seven chords of ' + it.key + ' major';
        case 'name-notes': return (it.steps ? 'Flashcard review · ' + it.clef + ' clef' : 'Name the notes' + (it.acc ? ', with sharps and flats' : '') + (P.twoHands ? ' · ' + (it.clef || 'treble') + ' clef' : ''));
        case 'intervals': return 'Name the intervals';
        case 'build-chords': return 'Build the chords';
        case 'chords': return it.names === 'blank' ? 'Name the chord shapes' : P.name + ' chord shapes';
        case 'hanon': return 'Hanon No. ' + (it.n || 1) + (H ? ' in ' + H.keyById(it.key || 'C').label : '');
        case 'groove': return (W.GROOVES.find(g => g.id === it.id) || W.GROOVES[0]).name;
        case 'rudiment': return (W.RUDIMENTS.find(g => g.id === it.id) || W.RUDIMENTS[0]).name;
        case 'drill': { const p = drillOf(it); return p ? p.name : 'Drum pattern'; }
        case 'technique': return TECHS[it.n - 1] ? TECHS[it.n - 1].title : 'Technique';
        case 'beat': return it.name || 'My beat';
        case 'count': return 'Count the rhythm';
        case 'station': { const s = S.stations.find(x => x.id === it.id); return s ? s.label : 'Station'; }
        case 'log': return 'Practice log';
        case 'blank': return { staff: 'Manuscript', tab: 'Tab paper', boxes: 'Chord boxes', keys: 'Keyboards', grid: 'Drum grids', lines: 'Notes' }[it.kind] || 'Notes';
      }
      return '';
    }
    const ans_ = () => sheet.answers;
    const staffRows = (cols, opts, per) => W.chunk(cols, per || 15).map(c => W.staffSvg(c, MN, opts).svg).join('');
    const shiftW = p => (P.written ? W.transposeOctaves(p, P.written / 12) : p);
    function hintP(parent, text) { el('p', 'iws-hint-p', text, parent); }
    function lines(parent, n) { const box = el('div', 'iws-lines', null, parent); for (let i = 0; i < n; i++) el('span', null, null, box); }
    function tickRow(parent, bpm) {
      const p = el('p', 'iws-ticks', null, parent);
      p.innerHTML = 'Goal tempo ' + (bpm ? '<b>' + Number(bpm) + '</b>' : '<i class="iws-blank-in"></i>') + ' BPM · Tick a box each day you play it: <span>☐ ☐ ☐ ☐ ☐ ☐ ☐</span>';
    }

    function diagram(notes, parent, hideNames, chordRoot) {
      const up = notes, degree = i => chordRoot ? W.nameOf(up[i]) : String((i % (up.length - 1 || 1)) + 1);
      const tonicPc = ((up[0].midi % 12) + 12) % 12;
      const isRoot = p => chordRoot ? W.nameOf(p) === chordRoot : ((p.midi % 12) + 12) % 12 === tonicPc;
      if (P.diagram === 'keys') {
        html('iws-fig', W.keyboardSvg(up.map((p, i) => ({ midi: p.midi, label: degree(i), root: isRoot(p) })), { label: 'Keyboard: ' + up.map(W.nameOf).join(' ') }), parent);
      } else if (P.diagram === 'frets' || P.diagram === 'violin') {
        const pl = W.placeOnStrings(up.map(p => p.midi), P);
        if (!pl) { hintP(parent, 'This sequence does not fit in one hand position on the ' + P.name.toLowerCase() + '. Try one octave.'); return; }
        const marks = pl.map((m, i) => ({ s: m.s, f: m.f, root: isRoot(up[i]), label: P.fretless ? W.violinFinger(m.f) : degree(i) }));
        html('iws-fig', W.fretboardSvg(P, marks, { label: P.name + ' fingering for ' + up.map(W.nameOf).join(' ') }), parent);
        hintP(parent, P.fretless ? 'Numbers are fingers (0 = open string). Filled circles are the home note.' : chordRoot ? 'Play one position at a time. Filled circles mark the root.' : 'Numbers are scale steps; filled circles are the home note.');
      } else if (P.diagram === 'sax') {
        html('iws-fig', W.saxSvg(up, window.SaxFingerings && window.SaxFingerings.byMidi, { label: 'Saxophone fingerings', hideNames }), parent);
        hintP(parent, 'Filled = press. Small top circle: octave key (left thumb). Extra keys are named underneath.');
      } else if (P.diagram === 'kalimba') {
        const off = up.filter(p => p.a);
        html('iws-fig', W.kalimbaSvg(up.filter(p => !p.a && W.KALIMBA.indexOf(p.midi) !== -1).map((p) => ({ midi: p.midi, label: degree(up.indexOf(p)), root: isRoot(p) })), { label: 'Kalimba tines' }), parent);
        if (off.length) hintP(parent, off.map(W.nameOf).join(', ') + ' are not on a C kalimba: retune a tine, or pick C, G or F to start.');
      }
    }

    function drumStaff(p, parent) {
      el('div', 'iws-fig iws-drumstaff', null, parent).append(Lab.renderStaff(p, { crop: true }).svg);
      tickRow(parent, p.tempo || 100);
    }

    const RENDER = {
      chord(it, box) {
        const notes = W.spellChord(it.key, it.quality, it.inv, P);
        const cols = notes.map(p => ({ notes:[shiftW(p)], text:W.nameOf(p) }));
        if (P.twoHands) cols.push({ notes:notes.map(shiftW), text:'Together' });
        hintP(box, 'Start on ' + W.nameOf(notes[0]) + '. Play each note in order, then come back down.');
        html('iws-fig', staffRows(cols, { clef:P.clef, clef8:P.clef8, names:'show' }), box);
        diagram(notes, box, false, it.key);
        tickRow(box);
      },
      scale(it, box) {
        const notes = W.spellScale(it.key, it.scale, it.oct || 1, P);
        if (!notes) { hintP(box, 'That key needs triple sharps or flats. Try the same notes with another name (D♭ instead of C♯).'); return; }
        if (notes.some(p => p.midi < P.range[0] || p.midi > P.range[1])) hintP(box, 'Some notes are outside the ' + P.name.toLowerCase() + '’s range: play the part that fits, or choose one octave.');
        if (P.writtenNote) hintP(box, P.writtenNote);
        const seq = it.dir === 'up' ? notes : W.upAndDown(notes);
        const names = ans_() ? 'show' : it.names;
        const top = notes.length - 1;
        const bars = it.dir === 'up' ? [] : [top];
        const cols = (list) => W.scaleColumns(list, { names, written: P.written });
        const row = (label, clef, list) => {
          if (label) el('p', 'iws-staff-label', label, box);
          const per = list.length <= 17 ? 17 : Math.ceil(list.length / Math.ceil(list.length / 15));
          html('iws-fig', W.chunk(cols(list), per).map((c, k) => W.staffSvg(c, MN, { clef, clef8: P.clef8, names, answers: ans_(), bars: bars.map(b => b - k * per), label: titleOf(it) }).svg).join(''), box);
        };
        if (P.twoHands) {
          row('Right hand', 'treble', seq);
          const down = it.oct > 1 ? 2 : 1;
          row('Left hand (' + (down > 1 ? 'two octaves' : 'an octave') + ' lower)', 'bass', seq.map(p => W.transposeOctaves(p, -down)));
        } else row('', P.clef, seq);
        diagram(notes, box, names === 'blank');
        tickRow(box);
      },
      pattern(it, box) {
        const notes = W.spellScale(it.key, it.scale, 1, P);
        if (!notes) { hintP(box, 'That key needs triple sharps or flats. Try another name for it.'); return; }
        const seq = W.scalePattern(notes, it.kind || 'thirds');
        hintP(box, 'Play it slowly and evenly, then back down. Say the note names as you go.');
        html('iws-fig', staffRows(seq.map(p => ({ notes: [shiftW(p)], text: W.nameOf(p) })), { clef: P.clef, clef8: P.clef8, names: 'show', gap: 30 }, 16), box);
        tickRow(box);
      },
      triads(it, box) {
        const tri = W.diatonicTriads(it.key, P);
        if (!tri) { hintP(box, 'That key needs triple sharps or flats. Try another name for it.'); return; }
        hintP(box, 'Stack every other note of the scale. Capital numerals are major, small ones minor, ° diminished.');
        const blank = it.names === 'blank' && !ans_();
        const cols = tri.map(t => ({ notes: t.notes.map(shiftW), over: t.numeral, text: t.name, blank: it.names === 'blank' }));
        html('iws-fig', W.staffSvg(cols, MN, { clef: P.clef, clef8: P.clef8, names: 'show', answers: !blank, gap: 50, boxW: 40, label: titleOf(it) }).svg, box);
      },
      'name-notes'(it, box) {
        const clef = it.clef || 'treble';
        hintP(box, 'Write the letter name of each note in its box.');
        const ps = it.steps ? it.steps.map(step => W.reviewPitch(clef, step)) : W.noteQuiz(it.seed || 1, clef, it.n || 12, it.acc);
        html('iws-fig', staffRows(ps.map(p => ({ notes: [p], text: W.nameOf(p), blank: true })), { clef, answers: ans_(), gap: 40, boxW: 30, plain: true }, 12), box);
      },
      intervals(it, box) {
        const clef = it.clef || 'treble';
        hintP(box, 'Count the letters from the bottom note to the top (both included), then name the size: 2nd, 3rd … octave. Bonus: major, minor or perfect?');
        const qs = W.intervalQuiz(it.seed || 1, clef, it.n || 8);
        html('iws-fig', staffRows(qs.map(q => ({ notes: q.notes, text: q.answer, blank: true })), { clef, answers: ans_(), gap: 66, boxW: 60, plain: true }, 8), box);
      },
      'build-chords'(it, box) {
        const clef = it.clef || 'treble';
        hintP(box, 'Draw the three notes of each chord (root, 3rd, 5th) on the staff, then write their names.');
        const qs = W.chordQuiz(it.seed || 1, clef, it.n || 6);
        html('iws-fig', staffRows(qs.map(q => ({ notes: ans_() ? q.notes : [], over: q.prompt, text: q.answer, blank: true })), { clef, answers: ans_(), gap: 92, boxW: 84, plain: true }, 6), box);
      },
      chords(it, box) {
        const shapes = W.CHORD_SHAPES[inst] || [];
        const set = it.set && it.set.length ? shapes.filter(s => it.set.includes(s[0])) : shapes.slice(0, 8);
        const blank = it.names === 'blank' && !ans_();
        hintP(box, blank ? 'Write the chord name above each box. × = don’t play that string, ○ = open string.' : '× = don’t play that string, ○ = open string, dots = fingers.');
        html('iws-boxes', set.map(([name, shape]) => W.chordBoxSvg(P, name, shape, { blank })).join(''), box);
      },
      hanon(it, box) {
        if (!H) return;
        const lay = H.layout(it.n || 1, it.key || 'C');
        const r = H.engrave(lay, MN, { fingers: it.fingers !== false });
        if (it.tempo >= 30 && it.tempo <= 160) hintP(box, '♩ = ' + it.tempo);
        hintP(box, 'Right hand stems up, left hand stems down, an octave apart. Keep climbing the scale, then come back down.');
        html('iws-fig iws-hanon', '<svg viewBox="' + r.viewBox + '" role="img" aria-label="' + W.esc(H.describe(lay)) + '">' + r.svg + '</svg>', box);
        tickRow(box);
      },
      groove(it, box) {
        const g = W.GROOVES.find(x => x.id === it.id) || W.GROOVES[0];
        hintP(box, '× = hit, ○ = open hi-hat. Count out loud: 1 & 2 & 3 & 4 &.');
        html('iws-fig', W.grooveSvg(g.rows, { label: g.name }), box);
        tickRow(box);
      },
      rudiment(it, box) {
        const r = W.RUDIMENTS.find(x => x.id === it.id) || W.RUDIMENTS[0];
        hintP(box, 'R = right hand, L = left hand. Start slow, keep every stroke the same height, then speed up.');
        html('iws-fig', W.grooveSvg({ Sticking: r.sticking }, { label: r.name + ': ' + r.sticking, hideCounts: r.sticking.length !== 8 }), box);
        tickRow(box);
      },
      drill(it, box) {
        const p = drillOf(it);
        if (!p) { hintP(box, 'This pattern is not in the lesson any more.'); return; }
        if (p.desc) hintP(box, p.desc);
        drumStaff(p, box);
      },
      // The article's own words (its first bold line, the Practice line and the check), then every exercise in notation.
      technique(it, box) {
        const t = TECHS[it.n - 1], from = document.getElementById('dr-technique-' + it.n);
        if (!t || !from) { hintP(box, 'This technique is not in the lesson any more.'); return; }
        const paras = [...from.children].filter(n => /^(P|UL)$/.test(n.tagName) && !n.matches('.dr-tech-key') && !/^Practice it:/.test(n.textContent.trim()));
        paras.forEach(n => (n.tagName === 'UL' ? [...n.children] : [n]).forEach(q => { if (!/^Ready to move on/.test(q.textContent.trim())) hintP(box, q.textContent.replace(/\s+/g, ' ').trim()); }));
        const art = window.DrumTechniqueArt && window.DrumTechniqueArt.ART[it.n];
        if (art) {
          const row = el('div', 'iws-art', null, box);
          art.cards.forEach(c => {
            const one = el('div', null, null, row);
            html('iws-fig', c.svg, one);
            el('p', 'iws-staff-label', c.title, one);
          });
        }
        const pair = el('div', 'iws-techs', null, box);
        t.patterns.forEach(p => {
          const one = el('div', null, null, pair);
          el('p', 'iws-staff-label', p.name, one);
          el('div', 'iws-fig iws-drumstaff', null, one).append(Lab.renderStaff(p, { crop: true }).svg);
        });
        const ready = paras.find(n => /^Ready to move on/.test(n.textContent.trim()));
        if (ready) hintP(box, ready.textContent.replace(/\s+/g, ' ').replace(/ Then try the .*| Work up through .*/, '').trim());
        tickRow(box, t.patterns[0].tempo);
      },
      beat(it, box) {
        const p = beatOf(it);
        if (!p) { hintP(box, 'This beat could not be read.'); return; }
        drumStaff(p, box);
      },
      count(it, box) {
        hintP(box, 'Write the count (1, &, 2, &…) under every note. Then clap it while you count.');
        W.countQuiz(it.seed || 1, it.n || 4).forEach((cells, b) => {
          html('iws-fig', W.grooveSvg({ ['Bar ' + (b + 1)]: cells.map(h => (h ? '●' : '.')).join('') }, { writeRow: cells.map((h, i) => (h ? W.COUNTS[i] : '')), answers: ans_(), label: 'Rhythm bar ' + (b + 1) }), box);
        });
      },
      station(it, box) {
        const s = S.stations.find(x => x.id === it.id);
        if (!s) { hintP(box, 'This station is not on this page.'); return; }
        const st = S.stage(s.stage);
        el('p', 'iws-kicker', st.icon + ' ' + st.name + ' · station ' + s.num, box);
        if (s.summary) el('p', 'iws-summary', s.summary, box);
        const pts = S.points(s.id);
        if (pts.length) {
          const ul = el('ul', 'iws-points', null, box);
          pts.forEach(p => {
            const li = el('li', null, null, ul);
            if (p.title) el('strong', null, p.title + (p.text ? ': ' : ''), li);
            if (p.text) li.append(p.text);
          });
        }
        if (s.concepts.length) el('p', 'iws-words', 'Ideas: ' + s.concepts.map(c => window.InstrumentStationsCore.concept(c).label).join(' · '), box);
        const q = el('ol', 'iws-questions', null, box);
        const ask = (text, n) => { const li = el('li', null, null, q); el('span', 'iws-q', text, li); lines(li, n); };
        ask('Explain ' + (pts[0] && pts[0].title ? '“' + pts[0].title + '”' : 'this station') + ' in your own words, as if to a friend who has never played.', 3);
        ask('Show it: play, point to or draw one example from this station. What did you notice?', 2);
        ask('One question I still have:', 1);
      },
      log(it, box) {
        const t = el('table', 'iws-log', null, box);
        t.innerHTML = '<thead><tr><th>Day</th><th>What I practised</th><th>Minutes</th><th>How it went</th></tr></thead>';
        const tb = el('tbody', null, null, t);
        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(d => { tb.insertAdjacentHTML('beforeend', '<tr><td>' + d + '</td><td></td><td></td><td>☹ ☐ · ☺ ☐</td></tr>'); });
      },
      blank(it, box) {
        const kind = it.kind || 'lines';
        if (kind === 'lines') { lines(box, 12); return; }
        if (kind === 'staff') { html('iws-fig iws-manuscript', Array.from({ length: 7 }, () => W.staffSvg([], MN, { clef: P.clef, clef8: P.clef8, minWidth: 600, label: 'Blank staff' }).svg).join(''), box); return; }
        if (kind === 'tab') {
          const n = P.tuning ? P.tuning.length : 6;
          const one = '<svg class="iws-tabpaper" viewBox="0 0 620 ' + (n * 12 + 10) + '" role="img" aria-label="Blank tab staff">' + Array.from({ length: n }, (_, i) => '<line class="iws-line" x1="0" x2="620" y1="' + (6 + i * 12) + '" y2="' + (6 + i * 12) + '"/>').join('') + '<text class="iws-tab-t" x="6" y="' + (n * 6 + 9) + '">TAB</text></svg>';
          html('iws-fig iws-manuscript', one.repeat(7), box);
          return;
        }
        if (kind === 'boxes') { html('iws-boxes', Array.from({ length: 12 }, () => W.chordBoxSvg(P, '', '', { blank: true, empty: true })).join(''), box); return; }
        if (kind === 'keys') { html('iws-fig iws-manuscript', Array.from({ length: 4 }, () => W.keyboardSvg([], { from: 48, to: 83, label: 'Blank keyboard' })).join(''), box); return; }
        if (kind === 'grid') { html('iws-fig iws-manuscript', Array.from({ length: 5 }, () => W.grooveSvg({ 'Hi-hat': '........', Snare: '........', Kick: '........' }, { label: 'Blank drum grid' })).join(''), box); }
      }
    };

    /* ------------------------------------------------------------- pieces you can edit */
    // Every piece an item draws, in drawing order: its key is that order, so the same item always
    // gives the same keys (a new seed or answer key clears that item's edits).
    const PARTS = '.iws-hint-p, .iws-staff-label, .iws-fig > svg, .iws-boxes > svg, .iws-ticks, .iws-kicker, .iws-summary, .iws-points > li, .iws-words, .iws-questions > li, .iws-log, .iws-lines';
    const WORDS = '.iws-hint-p, .iws-staff-label, .iws-kicker, .iws-summary, .iws-points > li, .iws-words, .iws-q, .iws-item-name, .iws-paper-title';
    const partsIn = box => [...box.querySelectorAll(PARTS)].filter(n => !(n.matches('.iws-lines') && n.closest('li')));
    const editing = () => view.dataset.mode === 'preview';
    function applyEdits(box, it, name) {
      const parts = partsIn(box);
      parts.forEach((n, k) => { n.dataset.part = String(k); });
      name.dataset.part = 'title';
      const nodeFor = k => (k === 'title' ? name : parts[+k]);
      box.querySelectorAll(WORDS).forEach(n => { n.dataset.orig = n.textContent; });
      Object.entries(it.text || {}).forEach(([k, t]) => {
        let n = nodeFor(k);
        if (n && n.matches('.iws-questions > li')) n = n.querySelector('.iws-q');
        if (n && n.matches(WORDS)) { n.textContent = t; n.classList.add('is-edited'); }
      });
      (it.hide || []).forEach(k => { const n = nodeFor(k); if (n && k !== 'title') n.remove(); });
    }
    function wordsTarget(n) { return n.matches('.iws-questions > li') ? n.querySelector('.iws-q') : n; }

    function render() {
      titleIn.value = sheet.title;
      paperTitle.textContent = sheet.title || titleIn.placeholder;
      paperTitle.dataset.orig = paperTitle.textContent;
      ans.checked = sheet.answers;
      keyLabel.hidden = !sheet.answers;
      items.textContent = '';
      if (!sheet.items.length) {
        const empty = el('div', 'iws-empty iws-noprint', null, items);
        el('p', null, 'This worksheet is empty.', empty);
        el('p', null, (pitched ? 'Add a scale, an exercise' : 'Add a pattern, a rhythm') + ' or a station from the controls. Each station also has a ＋ button.', empty);
      }
      sheet.items.forEach((it, i) => {
        const box = el('section', 'iws-item', null, items);
        box.dataset.type = it.t;
        box.dataset.index = String(i);
        const h = el('div', 'iws-item-head', null, box);
        const h2 = el('h2', 'iws-item-title', null, h);
        el('span', 'iws-item-num', (i + 1) + '. ', h2);
        const name = el('span', 'iws-item-name', titleOf(it), h2);
        const ctl = el('div', 'iws-item-ctl iws-noprint', null, h);
        const move = d => { const j = i + d; if (j < 0 || j >= sheet.items.length) return; change(() => { [sheet.items[i], sheet.items[j]] = [sheet.items[j], sheet.items[i]]; }); };
        const up = button('iws-mini', '↑', ctl, 'Move up'); up.disabled = !i; up.addEventListener('click', () => move(-1));
        const dn = button('iws-mini', '↓', ctl, 'Move down'); dn.disabled = i === sheet.items.length - 1; dn.addEventListener('click', () => move(1));
        if (it.steps && document.getElementById('pcFlashcards')) {
          const practice = button('iws-mini is-wide', 'Practice', ctl, 'Practice these ' + it.clef + ' notes');
          practice.onclick = () => {
            if (S.reveal('#pcFlashcards', 'push')) {
              document.dispatchEvent(new CustomEvent('piano-review-notes', { detail: it }));
            }
          };
        }
        if ('seed' in it && !it.steps) {
          const rs = button('iws-mini', '🔀', ctl, 'New questions');
          rs.title = 'New questions';
          rs.addEventListener('click', () => change(() => { it.seed = seed(); delete it.hide; delete it.text; }));
        }
        const edits = (it.hide || []).length + Object.keys(it.text || {}).length;
        if (edits) {
          const back = button('iws-mini is-wide', '↺ ' + edits, ctl, 'Put back the ' + edits + ' piece' + (edits > 1 ? 's' : '') + ' you removed or changed');
          back.title = 'Put back what you removed or changed in this item';
          back.addEventListener('click', () => change(() => { delete it.hide; delete it.text; }));
        }
        const rm = button('iws-mini is-remove', '✕', ctl, 'Take ' + titleOf(it) + ' off the worksheet');
        rm.title = 'Take this item off the worksheet';
        rm.addEventListener('click', () => removeAt(i));
        try { RENDER[it.t](it, box); } catch (e) { hintP(box, 'This item could not be drawn.'); }
        applyEdits(box, it, name);
      });
      // Footer: where the sheet came from, and a QR code that opens it again.
      pfoot.textContent = '';
      el('p', null, S.instrumentName + ' lesson · ' + lessonUrl().replace(/^https?:\/\/(www\.)?/, ''), pfoot).dataset.part = 'foot';
      // A long sheet's link outgrows a small QR code; then the code opens the lesson instead.
      if (window.QR && sheet.items.length) {
        const url = shareUrl();
        let qr = null, what = 'this worksheet';
        try { qr = window.QR.encode(url, 'L'); } catch (e) {
          try { qr = window.QR.encode(url.replace(/#.*$/, '#stations'), 'M'); what = 'this lesson'; } catch (e2) { qr = null; }
        }
        if (qr) {
          const q = el('div', 'iws-qr', null, pfoot);
          q.dataset.part = 'qr';
          q.innerHTML = window.QR.toSvg(qr, { border: 4, label: 'QR code: open ' + what });
          el('span', null, 'Scan to open ' + what, q);
        }
      }
      who.dataset.part = 'who';
      const gone = new Set(sheet.hide || []);
      who.hidden = gone.has('who');
      pfoot.querySelectorAll('[data-part]').forEach(n => { n.hidden = gone.has(n.dataset.part); });
      pfoot.hidden = gone.has('foot') && (gone.has('qr') || !pfoot.querySelector('.iws-qr'));
      restoreSheet.hidden = !gone.size;
      setEditable();
      paginate();
      syncUndo();
    }
    function syncUndo() {
      undoBtn.disabled = !past.length;
      redoBtn.disabled = !future.length;
    }
    function setEditable() {
      const on = editing();
      paper.querySelectorAll(WORDS).forEach(n => {
        if (on) { n.contentEditable = 'true'; n.spellcheck = true; n.setAttribute('role', 'textbox'); n.setAttribute('aria-label', 'Edit: ' + n.textContent.slice(0, 40)); }
        else { n.removeAttribute('contenteditable'); n.removeAttribute('role'); n.removeAttribute('aria-label'); }
      });
      paper.querySelectorAll('[data-part]').forEach(n => {
        if (on && !n.matches(WORDS) && n.dataset.part !== 'title') n.tabIndex = 0;
        else n.removeAttribute('tabindex');
      });
      if (!on) partX.hidden = true;
    }

    /* ------------------------------------------------------------- pages */
    // Letter, 0.5 in margins: 7.5 × 10 in of content = 720 × 960 CSS px. Walk the blocks top to bottom
    // like the printer: a block that would cross the bottom and fits on one page starts the next page
    // (print gets break-before for it); a taller one runs on and gets a dashed "page ends" line.
    const MARGIN = 48;
    paperSize?.addEventListener('change',paginate);
    function paginate() {
      const a4=paperSize?.value==='A4';
      const PAGE_H=a4?1026:960;
      paper.style.width=a4?'210mm':'8.5in';
      paper.querySelectorAll('.iws-pagegap, .iws-pageline').forEach(n => n.remove());
      paper.querySelectorAll('[data-page-break]').forEach(n => n.removeAttribute('data-page-break'));
      const blocks = [ph, ...items.children, pfoot].filter(n => !n.hidden && n.offsetParent !== null);
      let pageTop = MARGIN, page = 1;
      const gap = (before, fill) => {
        page++;
        const g = el('div', 'iws-pagegap iws-noprint');
        g.style.height = (fill + MARGIN + 28 + MARGIN) + 'px';
        g.style.setProperty('--fill', fill + 'px');
        el('span', null, 'Page ' + page, g);
        g.setAttribute('aria-hidden', 'true');
        before.before(g);
        return g;
      };
      blocks.forEach(b => {
        const top = b.offsetTop, h = b.offsetHeight;
        if (top + h - pageTop <= PAGE_H) return;
        if (h <= PAGE_H && top > pageTop) {
          gap(b, Math.max(0, pageTop + PAGE_H - top));
          b.dataset.pageBreak = String(page);
          pageTop = b.offsetTop;
          return;
        }
        while (b.offsetTop + h - pageTop > PAGE_H) {
          const line = el('div', 'iws-pageline iws-noprint', null, paper);
          line.setAttribute('aria-hidden', 'true');
          line.style.top = (pageTop + PAGE_H) + 'px';
          page++;
          el('span', null, 'Page ' + page, line);
          pageTop += PAGE_H;
        }
      });
      // The last page is drawn as a whole sheet.
      paper.style.minHeight = (pageTop + PAGE_H + MARGIN) + 'px';
      pagesOut.textContent = sheet.items.length ? page + (page > 1 ? ' pages' : ' page') : '';
      paper.dataset.pages = String(page);
      fit();
    }
    function fit() {
      const avail = stage.clientWidth;
      if (!avail) return;
      const k = Math.min(1, avail / paper.offsetWidth);
      paper.style.transform = k < 1 ? 'scale(' + k.toFixed(4) + ')' : '';
      paper.style.marginLeft = k < 1 ? '0' : Math.max(0, (avail - paper.offsetWidth) / 2) + 'px';
      stage.style.height = Math.ceil(paper.offsetHeight * k) + 'px';
      stage.dataset.scale = String(k);
    }
    if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(stage);

    /* ------------------------------------------------------------- editing in the preview */
    let aimed = null;
    function aim(n) {
      aimed = n;
      if (!n || !editing()) { partX.hidden = true; return; }
      const r = n.getBoundingClientRect(), s = stage.getBoundingClientRect();
      partX.hidden = false;
      partX.style.left = Math.min(s.width - 30, r.right - s.left - 4) + 'px';
      partX.style.top = Math.max(0, r.top - s.top - 10) + 'px';
      partX.setAttribute('aria-label', 'Leave this piece off the page: ' + (n.textContent || n.getAttribute('aria-label') || 'drawing').trim().slice(0, 50));
    }
    paper.addEventListener('pointerover', e => {
      if (!editing()) return;
      const n = e.target.closest('[data-part]');
      if (n && n.dataset.part !== 'title' && paper.contains(n)) aim(n);
    });
    stage.addEventListener('pointerleave', () => { if (document.activeElement !== partX) aim(null); });
    paper.addEventListener('focusin', e => {
      const n = e.target.closest('[data-part]');
      if (n && n.dataset.part !== 'title') aim(n);
    });
    function hidePart(n) {
      if (!n) return;
      const key = n.dataset.part, box = n.closest('.iws-item');
      if (box) {
        const it = sheet.items[+box.dataset.index];
        if (!it) return;
        change(() => { it.hide = (it.hide || []).concat(key); });
      } else if (/^(who|foot|qr)$/.test(key)) change(() => { sheet.hide = (sheet.hide || []).concat(key); });
      aim(null);
      toast('Left that piece off the page', { undo: true });
    }
    partX.addEventListener('click', () => hidePart(aimed));
    paper.addEventListener('keydown', e => {
      const n = e.target;
      if (n.isContentEditable) {
        if (e.key === 'Enter') { e.preventDefault(); n.blur(); }
        if (e.key === 'Escape') { n.textContent = n.dataset.lastText || n.textContent; n.blur(); }
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && n.dataset && n.dataset.part && editing()) { e.preventDefault(); hidePart(n); }
    });
    paper.addEventListener('focusin', e => { if (e.target.isContentEditable) e.target.dataset.lastText = e.target.textContent; });
    paper.addEventListener('paste', e => {
      if (!e.target.isContentEditable) return;
      e.preventDefault();
      document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain').replace(/\s+/g, ' '));
    });
    paper.addEventListener('focusout', e => {
      const n = e.target;
      if (!n.isContentEditable) return;
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (t === (n.dataset.lastText || '').replace(/\s+/g, ' ').trim()) return;
      if (n === paperTitle) {
        change(() => { sheet.title = t === titleIn.placeholder ? '' : t.slice(0, 80); });
        return;
      }
      const host = n.matches('.iws-q') ? n.closest('li') : n;
      const box = n.closest('.iws-item'), key = host.dataset.part;
      const it = box && sheet.items[+box.dataset.index];
      if (!it || !key) return;
      change(() => {
        const text = Object.assign({}, it.text);
        if (!t) { it.hide = (it.hide || []).concat(key); delete text[key]; }
        else if (t === (n.dataset.orig || '').replace(/\s+/g, ' ').trim()) delete text[key];
        else text[key] = t.slice(0, 400);
        if (Object.keys(text).length) it.text = text; else delete it.text;
      });
    });
    restoreSheet.addEventListener('click', () => change(() => { delete sheet.hide; }));

    function setMode(m) {
      view.dataset.mode = m;
      buildBtn.setAttribute('aria-pressed', String(m === 'build'));
      previewBtn.setAttribute('aria-pressed', String(m === 'preview'));
      help.hidden = m !== 'preview';
      setEditable();
      requestAnimationFrame(fit);
    }
    buildBtn.addEventListener('click', () => setMode('build'));
    previewBtn.addEventListener('click', () => { setMode('preview'); stage.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    undoBtn.addEventListener('click', undo);
    redoBtn.addEventListener('click', redo);
    document.addEventListener('keydown', e => {
      if (view.hidden || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z') return;
      const t = e.target;
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
    });

    /* ------------------------------------------------------------- link, print, start over */
    function lessonUrl() {
      const h = location.hostname, local = !h || h === 'localhost' || h === '127.0.0.1' || location.protocol === 'file:';
      return local ? 'https://mrscandrett.github.io' + location.pathname.replace(/^.*?(\/lessons\/)/, '$1') : location.origin + location.pathname;
    }
    function shareUrl() {
      return lessonUrl() + '#worksheet=' + W.encodeSheet(sheet);
    }
    linkBtn.addEventListener('click', async () => {
      const url = shareUrl();
      try { await navigator.clipboard.writeText(url); toast('Link copied: it opens this worksheet, edits and all, on any device.'); }
      catch (e) { window.prompt('Copy this link', url); }
    });
    clearBtn.addEventListener('click', () => {
      if (!sheet.items.length) return;
      change(() => { sheet = { title: '', answers: false, items: [] }; });
      toast('Cleared the worksheet', { undo: true });
    });
    let printRoot = null;
    function printPaper(solo) {
      if (!sheet.items.length) { toast('Add something to the worksheet first.'); return; }
      if (document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();
      paginate();
      printRoot = el('div', 'iws-print-root', null, document.body);
      printRoot.setAttribute('aria-hidden', 'true');
      const copy = paper.cloneNode(true);
      copy.querySelectorAll('.iws-noprint, [hidden]').forEach(n => n.remove());
      copy.querySelectorAll('[contenteditable], [tabindex], [role="textbox"]').forEach(n => { n.removeAttribute('contenteditable'); n.removeAttribute('tabindex'); n.removeAttribute('role'); n.removeAttribute('aria-label'); });
      if (solo) copy.querySelectorAll('.iws-item-num').forEach(n => n.remove());
      copy.removeAttribute('style');
      printRoot.append(copy);
      document.body.classList.add('iws-printing');
      const sizeRule=el('style',null,null,printRoot);
      sizeRule.textContent='@page iws-sheet {size:'+(paperSize?.value || 'letter')+' portrait;margin:.5in}';
      window.print();
    }
    printBtn.addEventListener('click', () => printPaper(false));
    /* Print one item by itself, leaving the student's own worksheet as it was. */
    function printOnly(item, title) {
      const clean = W.cleanItem(item), kept = sheet;
      if (!clean) return;
      sheet = { title: title || '', answers: false, items: [clean] };
      try { render(); printPaper(true); } finally { sheet = kept; render(); }
    }
    window.addEventListener('afterprint', () => {
      if (!document.body.classList.contains('iws-printing')) return;
      document.body.classList.remove('iws-printing');
      if (printRoot) { printRoot.remove(); printRoot = null; }
    });

    /* ------------------------------------------------------------- wiring */
    document.addEventListener('instrument-worksheet-add', e => add(e.detail.item, e.detail.from));
    document.addEventListener('instrument-worksheet-remove', e => removeMatching(e.detail.item));
    S.registerView('worksheet', view);
    new MutationObserver(() => { if (!view.hidden) requestAnimationFrame(() => paginate()); }).observe(view, { attributes: true, attributeFilter: ['hidden'] });
    function fromHash() {
      const m = /^#worksheet(-add)?=([\w-]+)/.exec(location.hash);
      if (!m) return;
      const got = W.decodeSheet(m[2]);
      if (!got) return;
      if (m[1]) {                       // "Add to worksheet" in the Practice Room: keep what is already here
        // Reloading or pressing Back must not add it twice.
        history.replaceState(history.state, '', '#worksheet');
        addMany(got.items);
        S.show('worksheet');
        return;
      }
      if (sheet.items.length) past.push(snap());
      sheet = got;
      save();
      render();
      S.show('worksheet');
      setMode('preview');
    }
    window.addEventListener('hashchange', fromHash);
    setMode('build');
    render();
    save();
    fromHash();
    function addMany(items) {
      const clean = items.map(W.cleanItem).filter(Boolean);
      if (!clean.length || clean.length + sheet.items.length > W.LIMIT) {
        toast('Not enough room. A worksheet holds ' + W.LIMIT + ' items.');
        return false;
      }
      change(() => sheet.items.push(...clean));
      toast('Added ' + clean.length + ' to the worksheet', { undo:true, open:true });
      return true;
    }
    if (inst === 'piano' && !S.sheetKey?.includes(':')) {
      const teacher = document.querySelector('.pno-shell .pr-entry a[href$="#teacher=piano"]');
      if (teacher) {
        teacher.textContent = 'Plan a daily assignment in Practice Room →';
        controls.append(teacher);
      }
      let previous;
      try { previous = JSON.parse(localStorage.getItem('pcPracticeList')); } catch {}
      if (Array.isArray(previous) && previous.length) {
        const restore = button('iws-add', 'Import saved piano list', controls);
        restore.onclick = () => {
          if (addMany(previous.map(W.pianoItem).filter(Boolean))) restore.hidden = true;
        };
      }
    }
    if (Lab) {
      // One place to make a printout: the Practice Room's day-by-day planner is a link from here,
      // and a list saved with the old "practice list" can be brought in.
      const teacher = document.querySelector('.dr-shell .pr-entry a[href$="#teacher=drums"]');
      if (teacher) {
        teacher.textContent = 'Plan a daily assignment in Practice Room →';
        controls.append(teacher);
      }
      const OLD = 'drPracticeList';
      let previous;
      try { previous = JSON.parse(localStorage.getItem(OLD)); } catch { /* ignore */ }
      if (Array.isArray(previous)) previous = previous.map(p => p && { t: 'drill', set: p.set, n: p.index }).filter(p => p && drillOf(p));
      if (previous && previous.length) {
        const restore = button('iws-add', 'Bring in my old practice list (' + previous.length + ')', controls);
        restore.onclick = () => {
          if (!addMany(previous)) return;
          restore.hidden = true;
          try { localStorage.removeItem(OLD); } catch { /* ignore */ }
        };
      }
    }
    window.InstrumentWorksheet = { printOnly, addMany, add, undo, redo, setMode, get sheet() { return sheet; }, render, paginate };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
