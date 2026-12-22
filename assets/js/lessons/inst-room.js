// The trainer's instrument room: read music and answer on the instrument itself. inst-gen.js writes, checks and draws it.
(() => {
  'use strict';
  const $ = id => document.getElementById('in' + id), G = window.InstrumentGen;
  const lab = $('Lab'), kind = $('Kind'), set = $('Set'), board = $('Board');
  const DRUMS = new URL('../drum-engine.js', document.currentScript?.src || document.baseURI).href;
  const LAST = 'classroomos:instrument-room:v1';
  for (const [id, name] of Object.entries(G.INSTRUMENTS)) kind.append(new Option(name, id));
  let piece = null, at = 0, marks, names, tab, slipped, hit, down, done = false, tries = 0;
  let voices = [], playing = 0, drumsReady = null;
  const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  const say = (text, tone = '') => { $('Result').textContent = text; $('Result').className = tone; };
  const S = () => G.SETS[piece.set];

  /* ---------- Sound ---------- */
  const VOICE = { piano:'piano', guitar:'pluck', ukulele:'pluck', violin:'violin', sax:'sax', voice:'piano' };
  function hush() {
    playing++;
    const now = window.AudioKit?.peek?.()?.currentTime || 0;
    for (const v of voices.splice(0)) try { v.kill(now); } catch { /* already over */ }
  }
  function loadDrums() {
    if (window.DrumEngine) return Promise.resolve();
    return drumsReady ||= new Promise((ok, fail) => document.head.append(el('script', { src: DRUMS, onload: ok, onerror() { drumsReady = null; this.remove(); fail(); } })));
  }
  // notes: [{ midi | hits, at }] in seconds from now.
  async function play(notes) {
    const ctx = window.AudioKit?.context();
    if (!ctx || !window.MusicSynth) return false;
    hush();
    const mine = playing, instrument = VOICE[piece.inst], drum = piece.inst === 'drums';
    try { await (drum ? loadDrums() : window.MusicSynth.prepare?.(ctx, [{ instrument, pitches: notes.map(n => n.midi) }])); } catch { return false; }
    if (mine !== playing || !lab.open) return false;
    if (!drum) for (const n of notes) {
      const v = window.AudioKit.note({ instrument, midi: n.midi, delay: n.at + .04, duration: n.length || .7, velocity: .65 });
      if (v) voices.push(v);
    } else {
      // Queued drum hits can't be called back, so each one is sent as it falls due.
      const zero = performance.now();
      for (const n of notes) setTimeout(() => { if (mine === playing) n.hits.forEach(h => window.AudioKit.drums().hit(h, undefined, .45)); }, n.at * 1000 - (performance.now() - zero));
    }
    return true;
  }
  const heard = (c, at = 0) => piece.inst === 'drums' ? { hits: c.hits, at } : { midi: c.sound, at };
  const hear = c => play([heard(c)]);

  /* ---------- An exercise ---------- */
  function start() {
    hush();
    piece = G.make(+set.value);
    lab.scrollTop = 0;
    at = tries = 0; done = false; slipped = false;
    marks = new Map(); names = new Map(); tab = new Map(); hit = new Set(); down = new Set();
    say('');
    $('Help').textContent = S().tip;
    const pick = piece.surface === 'pick';
    $('Prompt').textContent = pick ? piece.prompt : piece.part ? 'You sing ' + piece.part + '. Name each of your notes at the arrow.' :
      { keys:'Press the key for the note at the arrow.', neck:'Play the note at the arrow.', kit:'Hit what is written at the arrow.', horn:'Finger the note at the arrow, then press Check.',
        names: S().source === 'tab' ? 'Name the note at the arrow.' : 'Name the syllable at the arrow.' }[piece.surface];
    $('New').textContent = pick ? 'Next question' : 'New line';
    $('Hint').hidden = pick;
    $('Play').hidden = pick;
    build();
    draw();
  }
  function draw() {
    const box = $('Score');
    box.hidden = piece.surface === 'pick' && !piece.picture && !piece.columns;
    if (!box.hidden) box.innerHTML = piece.picture || G.svg(piece, { at: done || piece.surface === 'pick' ? null : at, marks, names, tab });
    const svg = box.firstElementChild, arrow = svg?.querySelector('.nt-arrow');
    if (arrow && box.scrollWidth > box.clientWidth) box.scrollLeft = arrow.dataset.x / svg.viewBox.baseVal.width * svg.clientWidth - box.clientWidth / 2;
    clear();
  }
  // On a short screen the instrument floats over the music: scroll until the staff is clear of it.
  function clear() {
    if ($('Score').hidden) return;
    const covered = $('Score').getBoundingClientRect().bottom - board.parentElement.getBoundingClientRect().top;
    if (covered > 0) lab.scrollTop += covered + 4;
  }
  const button = (props, reply) => el('button', { type: 'button', ...props, onclick() { reply(this); } });

  /* ---------- The instruments ---------- */
  function build() {
    board.className = 'is-' + piece.surface;
    board.replaceChildren(...({ keys, neck, horn, kit, names: words, pick: choices })[piece.surface]());
    board.scrollLeft = (board.scrollWidth - board.clientWidth) / 2;
  }
  function keys() {
    const [from, to] = S().span, row = el('div', { className: 'in-keys' });
    let white = 0;
    for (let m = from; m <= to; m++) {
      const black = [1,3,6,8,10].includes(m % 12), octave = m / 12 - 1, c = m % 12 === 0;
      const b = button({ className: black ? 'is-black' : '', ariaLabel: (black ? 'Black key ' : 'White key ') + (black ? '' : ++white) + (c ? (m === 60 ? ', middle C' : ', C') : ''),
        textContent: c && (S().labels || m === 60) ? 'C' + octave : '' }, self => reply(m, self, G.spell(m, piece.key < 0)));
      if (black) { b.style.setProperty('--at', white); b.ariaLabel = 'Black key right of white key ' + white; }
      row.append(b);
    }
    row.style.setProperty('--n', white);
    return [row];
  }
  function neck() {
    const N = G.NECKS[piece.inst], [from, to] = S().frets, grid = el('div', { className: 'in-neck' }), open = from === 0;
    // A violin has no frets: tapes mark where the fingers fall.
    const tapes = S().third ? { 5: 1, 7: 2, 9: 3, 10: 4 } : { 0: 'open', 2: 1, 4: 2, 5: 3, 7: 4 };
    grid.style.setProperty('--n', to - from + 1);
    grid.append(el('span'));
    for (let f = from; f <= to; f++) grid.append(el('span', { className: 'in-fret', textContent: N.fingers ? tapes[f] ?? '' : f || 'open' }));
    N.strings.forEach((midi, s) => {
      grid.append(el('span', { className: 'in-string', textContent: N.names[s].replace(/^(high|low) /, '') }));
      for (let f = from; f <= to; f++) {
        const place = !f ? 'open' : N.fingers ? f + (f > 1 ? ' half steps' : ' half step') + ' up' : 'fret ' + f;
        const b = button({ ariaLabel: N.names[s] + ' string, ' + place, className: (open && !f ? 'is-open' : '') + (N.fingers && tapes[f] ? ' is-tape' : '') }, self => reply([s, f], self, G.spell(midi + f, piece.key < 0)));
        b.style.setProperty('--thick', 1 + s * .5 + 'px');
        grid.append(b);
      }
    });
    if (N.fingers) grid.classList.add('is-fretless');
    return [grid];
  }
  const HORN = [['Left hand', ['octave','L1','bis','L2','L3','Gsharp']], ['Right hand', ['R1','R2','R3','Eflat','lowC','sideBflat']]];
  const SHORT = { octave:'Octave', L1:'1', L2:'2', L3:'3', bis:'Bis', Gsharp:'G♯', R1:'1', R2:'2', R3:'3', Eflat:'E♭', lowC:'Low C', sideBflat:'Side B♭' };
  function horn() {
    const names = Object.fromEntries(window.SaxFingerings.keys.map(k => [k.id, k.label]));
    const hands = HORN.map(([title, ids]) => el('div', { className: 'in-hand', role: 'group', ariaLabel: title }, el('span', { textContent: title }), ...ids.map(id => {
      const b = button({ textContent: SHORT[id], ariaLabel: names[id], className: /^[LR]\d$/.test(id) ? 'is-main' : '' }, self => {
        if (down.delete(id) === false) down.add(id);
        self.setAttribute('aria-pressed', String(down.has(id)));
      });
      b.setAttribute('aria-pressed', 'false');
      b.dataset.key = id;
      return b;
    })));
    return [...hands, button({ id: 'inCheck', textContent: 'Check' }, self => { if (!done) reply([...down], self, 'that fingering'); })];
  }
  function kit() {
    return ['crash','hat','ride','tomHi','tomMid','snare','tomLo','kick'].map(id => { const b = button({ textContent: G.KIT[id].name }, self => reply(id, self, 'the ' + G.KIT[id].name.toLowerCase())); b.dataset.drum = id; return b; });
  }
  function words() {
    return G.answers(piece).map(w => { const b = button({ textContent: w }, self => reply(w, self, w)); b.dataset.answer = w; return b; });
  }
  function choices() {
    return piece.choices.map(c => {
      const b = button({}, self => choose(c.id, self));
      if (c.svg) b.innerHTML = c.svg; else b.textContent = c.label;
      b.dataset.answer = c.id;
      return b;
    });
  }

  /* ---------- Answers ---------- */
  function reply(value, button, played) {
    if (done) return;
    const c = piece.columns[at], right = G.judge(piece, at, value);
    if (piece.surface === 'kit' && hit.has(value)) return;
    if (!right) {
      slipped = true;
      if (++tries > 2) return say(G.clue(piece, at), 'is-wrong');
      const wrong = piece.surface === 'keys' ? { midi: value } : piece.surface === 'neck' ? { midi: G.NECKS[piece.inst].strings[value[0]] + value[1] } : piece.surface === 'kit' ? { hits: [value] } : null;
      if (wrong) play([{ ...wrong, at: 0 }]);
      if (piece.surface === 'horn') return say('Not yet. This note is ' + G.nameOf(c) + '. Check which keys are down.', 'is-wrong');
      return say(piece.surface === 'names' ? 'Not ' + played + '. Look again.' : piece.surface === 'kit' ? 'That is ' + played + '. Check how high the note sits.' : 'You played ' + played + '. Read the note again.', 'is-wrong');
    }
    if (piece.surface === 'kit') {
      hit.add(value);
      button.classList.add('is-hit');
      play([{ hits: [value], at: 0 }]);
      if (hit.size < c.hits.length) return say('Yes. Something else is on that stem too.', 'is-right');
    } else hear(c);
    marks.set(at, slipped ? 'bad' : 'good');
    names.set(at, G.label(piece, at));
    if (piece.surface === 'neck' && piece.tab) tab.set(at, value);
    at++; tries = 0; slipped = false; hit.clear();
    board.querySelectorAll('.is-hit').forEach(b => b.classList.remove('is-hit'));
    say(piece.surface === 'horn' && at < piece.columns.length ? 'Yes, ' + G.nameOf(c) + '. Change only the keys you need for the next note.' : '', 'is-right');
    if (at === piece.columns.length) finish();
    draw();
  }
  function finish() {
    done = true;
    const total = piece.columns.length, clean = [...marks.values()].filter(m => m === 'good').length;
    record(clean, total);
    $('Hint').hidden = true;
    say(clean + ' of ' + total + ' right the first time. ' + (clean === total ? 'Clean line. Press Listen to hear it.' : 'The red notes are the ones to look at again.'), clean === total ? 'is-right' : '');
    $('New').focus({ preventScroll: true });
  }
  function choose(id, button) {
    if (done) return;
    const right = id === piece.correct;
    if (!tries++) record(Number(right), 1);
    button.className = right ? 'nt-right' : 'nt-wrong';
    if (!right) { button.disabled = true; return say('Not that one. ' + (tries > 1 ? S().tip : 'Try again.'), 'is-wrong'); }
    done = true;
    say('Correct. ' + piece.why, 'is-right');
    if (piece.sounds) $('Play').hidden = false;
    board.querySelectorAll('button').forEach(b => { b.disabled = b !== button; });
    $('New').focus({ preventScroll: true });
  }
  const record = (hits, total) => window.SheetMusicTrainer?.recordActivity('inst', hits, total, 'inst:' + piece.set);

  /* ---------- Wiring ---------- */
  function list(which) {
    kind.value = G.SETS[which].inst;
    set.replaceChildren(...G.SETS.map((s, i) => [s, i]).filter(([s]) => s.inst === kind.value).map(([s, i]) => new Option(s.title, i)));
    set.value = String(which);
  }
  function show(which) {
    let last = null;
    try { last = localStorage.getItem(LAST); } catch { /* storage blocked: start with the piano */ }
    list(which ?? Math.max(0, G.SETS.findIndex(s => s.inst === last)));
    if (!lab.open) lab.showModal();
    start();
  }
  window.InstrumentRoom = { open: show };
  $('Open').onclick = () => show();
  kind.onchange = () => {
    try { localStorage.setItem(LAST, kind.value); } catch { /* remembered for this visit only */ }
    list(G.SETS.findIndex(s => s.inst === kind.value));
    start();
  };
  set.onchange = $('New').onclick = start;
  $('Hint').onclick = () => { if (!done) { slipped = true; say(G.clue(piece, at)); clear(); } };   // a note found after a hint isn't a first try
  $('Play').onclick = async () => {
    const gap = S().groove ? .3 : .55;
    const notes = piece.surface === 'pick' ? piece.sounds.map((midi, i) => ({ midi, at: i * .06, length: 1.6 })) : piece.columns.map((c, i) => ({ ...heard(c, i * gap), length: gap * .95 }));
    if (!await play(notes)) say('Audio is unavailable in this browser.');
  };
  lab.onclose = hush;
  document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
})();
