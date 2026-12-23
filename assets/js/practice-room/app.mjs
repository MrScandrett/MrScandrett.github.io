import { music, roots, drumSets, worksheetItem, focusCard } from './concepts.mjs';
import { practiceStaff } from './staff.mjs';
import { instrumentIcon } from './instruments.mjs';
/* Practice Room page: student sessions + teacher sheet builder.
 * Logic lives in core.mjs (tested); cards in cards.mjs. Everything stays in this browser:
 * one localStorage key, and sheets travel inside the link / QR code. Text from a link is only
 * ever rendered with textContent. */
import { CARDS, INSTRUMENTS, KINDS, MOVES, cardsFor } from './cards.mjs';
import { blankSheet, encodeSheet, decodeSheet, resolveItem, autoPlan, shareMinutes, dayKey, streak, weekOf, chunkStages, ladderStep, cardMidi, noteToMidi, CHORDS, UKULELE_CHORDS, kindOf, LIMITS } from './core.mjs';

const $ = (id) => document.getElementById(id);
const instOf = (id) => INSTRUMENTS.find((i) => i.id === id) || INSTRUMENTS[0];
const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIMES = [5, 10, 15, 20];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k in n && typeof v !== 'string') n[k] = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid);
  return n;
}
const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  for (const kid of kids.flat()) if (kid != null) n.append(kid);
  return n;
};
const pretty = (note) => note.replace(/#/g, '♯').replace(/b(?=\d)/, '♭').replace(/-?\d$/, '');

/* ---------- saved progress ---------- */
const KEY = 'classroomos:practice-room:v1';
const store = (() => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { s = {}; }
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  return {
    goal: [5,10,15,20,30].includes(s.goal) ? s.goal : 10,
    resume: s.resume || null,
    days: obj(s.days), stars: Number(s.stars) || 0, inst: instOf(s.inst).id, mins: TIMES.includes(s.mins) ? s.mins : 10,
    assigned: typeof s.assigned === 'string' ? s.assigned : '', done: obj(s.done),
    draft: typeof s.draft === 'string' ? s.draft : '', saved: Array.isArray(s.saved) ? s.saved.filter((x) => x && typeof x.code === 'string').slice(0, 50) : []
  };
})();
function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: still works this visit */ } }
const practicedDays = () => Object.fromEntries(Object.entries(store.days).filter(([, sec]) => sec >= 60));

/* ---------- sound (Web Audio, made here; nothing loads from outside) ---------- */
const audio = {
  ctx: null, nodes: [], timers: [], metro: null,
  get() { if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  out() { const c = this.get(); if (!this.master) { this.master = c.createGain(); this.master.gain.value = 0.5; this.master.connect(c.destination); } return this.master; },
  tone(midi, t, dur, vol = 0.35, sustain = false) {
    const c = this.get(); const f = 440 * 2 ** ((midi - 69) / 12);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); if (sustain) g.gain.setValueAtTime(vol * 0.8, t + dur * 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.out());
    for (const [type, mult, v] of [['triangle', 1, 1], ['sine', 2, 0.25]]) { const o = c.createOscillator(); o.type = type; o.frequency.value = f * mult; const og = c.createGain(); og.gain.value = v; o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.05); this.track(o); }
  },
  noise(t, dur, freq, vol) {
    const c = this.get(); const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
    const s = c.createBufferSource(); s.buffer = buf; const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = freq; const g = c.createGain(); g.gain.value = vol;
    s.connect(f).connect(g).connect(this.out()); s.start(t); this.track(s);
  },
  drum(kind, t, ghost) {
    const v = ghost ? 0.3 : 1;
    if (kind === 'kick') { const c = this.get(); const o = c.createOscillator(); const g = c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.15); g.gain.setValueAtTime(0.9 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g).connect(this.out()); o.start(t); o.stop(t + 0.32); this.track(o); }
    else if (kind === 'snare') { this.noise(t, 0.18, 1200, 0.6 * v); this.tone(50, t, 0.08, 0.15 * v); }
    else this.noise(t, 0.05, 7000, 0.35 * v);
  },
  click(t, accent, track = false) { const c = this.get(); const o = c.createOscillator(); const g = c.createGain(); o.frequency.value = accent ? 1600 : 1000; g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05); o.connect(g).connect(this.out()); o.start(t); o.stop(t + 0.06); if (track) this.track(o); },
  later(fn, t) { const id = setTimeout(() => {
    this.timers = this.timers.filter(timer => timer !== id);
    fn();
  }, Math.max(0, (t - this.get().currentTime) * 1000));
  this.timers.push(id); },
  track(node) {
    this.nodes.push(node);
    node.onended = () => {
      const index = this.nodes.indexOf(node);
      if (index >= 0) this.nodes.splice(index, 1);
    };
  },
  stop() { this.nodes.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } }); this.nodes = []; this.timers.forEach(clearTimeout); this.timers = []; },
  metronome(on, bpmFn, onBeat) {
    clearInterval(this.metro?.id); this.metro = null;
    if (!on) return;
    const c = this.get(); const m = { next: c.currentTime + 0.1, beat: 0 };
    m.id = setInterval(() => { while (m.next < c.currentTime + 0.12) { this.click(m.next, m.beat % 4 === 0); const b = m.beat; this.later(() => onBeat?.(b), m.next); m.next += 60 / bpmFn(); m.beat++; } }, 25);
    this.metro = m;
  }
};

/** Plays a card's notes / beat / chords. onStep(i) highlights; onEnd() when finished. */
function listen(card, bpm, range, onStep, onEnd, start) {
  let t = start; const beat = 60 / bpm;
  if (card.grid) {
    const step = beat / 4; const rows = Object.entries(card.grid);
    for (let bar = 0; bar < 2; bar++) for (let s = 0; s < 16; s++) {
      for (const [kind, row] of rows) if (row[s] !== '-') audio.drum(kind, t, row[s] === 'g');
      audio.later(() => onStep(s), t); t += step;
    }
  } else if (card.chords) {
    card.chords.forEach((name, i) => {
      const voicing = (card.inst === 'ukulele' ? UKULELE_CHORDS : CHORDS)[name];
      const strokes = card.strokes || ['↓', '', '↓', '', '↓', '', '↓', ''];
      audio.later(() => onStep(i), t);
      strokes.forEach((stroke) => {
        if (stroke) {
          const strings = stroke === '↑' ? voicing.slice().reverse() : voicing;
          strings.forEach((n, j) => audio.tone(noteToMidi(n), t + j * 0.012, beat * 0.8, 0.12));
        }
        t += beat / 2;
      });
    });
  } else {
    const midi = cardMidi(card); const [from, to] = range || [0, midi.length];
    for (let i = from; i < to; i++) {
      const duration = beat * (card.beats?.[i] ?? card.beatsPerNote ?? 1);
      audio.tone(midi[i], t, duration * 0.98, 0.35, true);
      audio.later(() => onStep(i), t);
      t += duration;
    }
  }
  // Queue the next pass before this one ends to preserve the beat across loops.
  audio.later(() => onEnd(t), t - 0.08);
}

/* ---------- pictures of what to play ---------- */
function picture(card, { small = false } = {}) {
  const box = el('div', { class: 'pr-pic' + (small ? ' pr-pic-small' : '') });
  if (card.keys) {
    const midi = card.keys.map(noteToMidi);
    const lo = Math.min(...midi) - (Math.min(...midi) % 12);
    const hi = Math.max(lo + 11, Math.max(...midi) + (11 - (Math.max(...midi) % 12)));
    const black = (m) => [1, 3, 6, 8, 10].includes(m % 12);
    const whites = []; for (let m = lo; m <= hi; m++) if (!black(m)) whites.push(m);
    const W = 26, H = 96, xOf = new Map();
    whites.forEach((m, i) => xOf.set(m, i * W + W / 2));
    for (let m = lo; m <= hi; m++) if (black(m)) xOf.set(m, xOf.get(m - 1) + W / 2);
    const finger = new Map(); midi.forEach((m, i) => { if (!finger.has(m)) finger.set(m, card.fingers[i] || '•'); });
    const keys = svg('svg', { viewBox: `0 0 ${whites.length * W} ${H + 2}`, class: 'pr-keys', role: 'img', 'aria-label': 'Keyboard: ' + card.keys.map(pretty).join(' ') });
    whites.forEach((m, i) => keys.append(svg('rect', { x: i * W + 0.5, y: 0.5, width: W - 1, height: H, rx: 3, class: 'pr-key-w', 'data-m': m })));
    for (let m = lo; m <= hi; m++) if (black(m)) keys.append(svg('rect', { x: xOf.get(m) - 8, y: 0.5, width: 16, height: H * 0.6, rx: 2, class: 'pr-key-b', 'data-m': m }));
    for (const [m, f] of finger) {
      const y = black(m) ? H * 0.6 - 13 : H - 15;
      keys.append(svg('circle', { cx: xOf.get(m), cy: y, r: 10, class: 'pr-dot', 'data-m': m }), svg('text', { x: xOf.get(m), y: y + 4.5, class: 'pr-dot-t' }, f));
      if (m === 60) keys.append(svg('text', { x: xOf.get(m), y: H - 34, class: 'pr-c4' }, 'C'));
    }
    box.append(keys);
  }
  if (!small && card.tab) {
    const frets = Math.max(4, ...card.tab.map(pair => pair[1]));
    const neck = svg('svg', { class: 'pr-neck', viewBox: `0 0 ${72 + frets * 46} 108`, role: 'img', 'aria-label': 'Guitar fretboard, high E at top. Tap a note on the staff to see its position.' });
    const end = 48 + frets * 46;
    neck.append(svg('rect', { x: 48, y: 18, width: end - 48, height: 85, fill: '#79513b' }));
    for (let f = 0; f <= frets; f++) {
      const x = 48 + 46 * f;
      neck.append(svg('path', { d: `M${x} 18v85`, stroke: '#dcccb7', 'stroke-width': f ? 2 : 6 }),
        svg('text', { x: x - 23, y: 13, fill: 'currentColor', 'font-size': 13 }, f ? String(f) : '0'));
    }
    [...'eBGDAE'].forEach((letter, i) => {
      const y = 25 + i * 14;
      neck.append(svg('text', { x: 2, y: y + 4, fill: 'currentColor', 'font-size': 12 }, letter),
        svg('path', { d: `M48 ${y}H${end}`, stroke: '#f1debb', 'stroke-width': 1 + i * .38 }));
    });
    card.tab.forEach(([string, fret], i) => neck.append(svg('circle', { 'data-i': i, cx: 26 + fret * 46, cy: 25 + (string - 1) * 14, r: 6 })));
    box.append(neck);
  }
  if (!small && card.inst === 'sax' && card.notes && !card.item) {
    const keys = { G4: '123', A4: '12', B4: '1', C5: '2', D5: '123456', E5: '12345', 'F#5': '1235', G5: '123' };
    const chart = el('div', { class: 'pr-sax' });
    card.notes.forEach(({ note }, i) => {
      const held = keys[note] || '';
      chart.append(el('div', { 'data-i': i }, note.endsWith('5') && note !== 'C5' ? 'Octave · ' : '',
        ...['Left', 'Right'].map((hand, h) => el('span', {}, hand + ' ',
          [1,2,3].map(k => held.includes(String(k + 3*h)) ? '●' : '○').join(' ')))));
    });
    box.append(chart);
  }
  if (card.tab) {
    const W = 30, gap = 13, n = card.tab.length;
    const tab = svg('svg', { viewBox: `0 0 ${n * W + 40} ${gap * 5 + 40}`, class: 'pr-tab', role: 'img', 'aria-label': 'Guitar tab: ' + card.tab.map(([s, f]) => `string ${s} fret ${f}`).join(', ') });
    ['e', 'B', 'G', 'D', 'A', 'E'].forEach((name, i) => tab.append(svg('line', { x1: 22, x2: n * W + 36, y1: 24 + i * gap, y2: 24 + i * gap, class: 'pr-tab-l' }), svg('text', { x: 8, y: 28 + i * gap, class: 'pr-tab-n' }, name)));
    card.tab.forEach(([s, f], i) => {
      const x = 40 + i * W, y = 24 + (s - 1) * gap;
      tab.append(svg('g', { 'data-i': i, class: 'pr-tab-note' }, svg('rect', { x: x - 9, y: y - 8, width: 18, height: 16, rx: 4 }), svg('text', { x, y: y + 4.5 }, String(f))));
      if (card.fingers[i] && card.fingers[i] !== '0') tab.append(svg('text', { x, y: 12, class: 'pr-tab-f' }, card.fingers[i]));
    });
    box.append(tab);
  }
  if (card.keys || card.notes) {
    const list = card.keys ? card.keys.map((note, i) => ({ note, label: card.fingers[i] ? 'finger ' + card.fingers[i] : '' })) : card.notes;
    box.append(el('ol', { class: 'pr-notes', 'aria-label': 'Notes in order' }, list.map((x, i) => el('li', { 'data-i': i }, el('b', { text: pretty(x.note) }), x.label ? el('small', { text: x.label }) : null))));
  }
  if (card.grid) {
    const names = { hat: 'Hi-hat', snare: 'Snare', kick: 'Kick' };
    const counts = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];
    const table = el('table', { class: 'pr-grid' }, el('caption', { class: 'pr-sr', text: 'Drum pattern, 16 steps' }),
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', text: '' }), counts.map((c, s) => el('th', { scope: 'col', class: s % 4 === 0 ? 'pr-beat' : '', 'data-s': s, text: c })))),
      el('tbody', {}, Object.entries(card.grid).map(([kind, row]) => el('tr', {}, el('th', { scope: 'row', text: names[kind] || kind }),
        row.split('').map((v, s) => el('td', { 'data-s': s, class: v === 'x' ? 'hit' : v === 'g' ? 'ghost' : '', 'aria-label': v === '-' ? 'rest' : v === 'g' ? 'quiet hit' : 'hit' }, v === '-' ? '' : '●')))),
      card.stick ? el('tr', { class: 'pr-stick' }, el('th', { scope: 'row', text: 'Hands' }), counts.map((_, s) => el('td', { 'data-s': s, text: s % 2 ? '' : card.stick.split(' ')[s / 2] || '' }))) : null));
    box.append(table);
  }
  if (card.chords) {
    box.append(el('ol', { class: 'pr-chords', 'aria-label': 'Chords' }, card.chords.map((c, i) => el('li', { 'data-i': i, text: c }))), el('p', { class: 'pr-strum', text: 'Strum: ' + card.strum }));
  }
  return box;
}

function scoreLink(card, tempo) {
  if (!card.tune) return null;
  const key = { sax: 'Bb', violin: 'A' }[card.inst] || 'C';
  const first = cardMidi(card)[0] + (card.inst === 'sax' ? 9 : 0);
  const params = new URLSearchParams({ tune: card.tune, bars: card.bars, key,
    part: card.inst === 'sax' ? 'eb' : 'concert', first, tempo });
  return el('a', { href: 'lessons/music/theory/fake-book.html#' + params, target: '_blank', rel: 'noopener' },
    card.bars === 1 ? 'Open measure 1 in the Fake Book' : 'Open measures 1–' + card.bars + ' in the Fake Book');
}

function highlight(box, i, card) {
  box.querySelectorAll('.on').forEach((n) => n.classList.remove('on'));
  if (i < 0) return;
  if (card.grid) box.querySelectorAll(`[data-s="${i}"]`).forEach((n) => n.classList.add('on'));
  else box.querySelectorAll(`[data-i="${i}"]`).forEach((n) => n.classList.add('on'));
  if (card.keys) box.querySelectorAll(`[data-m="${noteToMidi(card.keys[i])}"]`).forEach((n) => n.classList.add('on'));
}
function showRange(box, range) {
  box.querySelectorAll('[data-i]').forEach((n) => n.classList.toggle('dim', !!range && (n.dataset.i < range[0] || n.dataset.i >= range[1])));
}

/* ---------- student: home ---------- */
let assigned = null; // decoded sheet from the teacher

function radioRow(host, items, current, onPick, cls = '') {
  host.replaceChildren(...items.map((it) => el('button', { type: 'button', role: 'radio', class: cls, 'aria-checked': String(it.id === current), onclick: () => {
    onPick(it.id);
    host.querySelector('[aria-checked="true"]')?.focus({ preventScroll: true });
  } }, it.label)));
}

const studentFocus = {}, teacherFocus = {};
function focusPicker(host, state, inst, refresh) {
  const drums = inst === 'drums';
  const types = drums ? [['grooves','Grooves'],['rudiments','Rudiments']] : [['scale','Scales'],['chord','Chords']];
  const teacher = state === teacherFocus;
  const options = [['daily',teacher ? 'Library' : 'Daily mix'], ...(inst === 'any' ? [] : types)];
  if (state.inst !== inst) Object.assign(state, { inst, mode:'daily', pc:0, type:'major', variation:0 });
  const controls = el('div', { class:'pr-concept-tabs', role:'group', 'aria-label':'Practice focus' });
  function update(field,value) {
    state[field] = value;
    if (field === 'mode') {
      state.type = drums ? drumSets[value]?.[0] : 'major';
      state.pc = 0;
    }
    if (field !== 'variation') state.variation = 0;
    refresh();
    host.querySelector('[data-control="' + field + '"]' + (field === 'mode' ? '[aria-pressed=true]' : ''))?.focus({preventScroll:true});
  }
  options.forEach(([id,label]) => controls.append(el('button', { type:'button', 'data-control':'mode',
    'aria-pressed':String(state.mode === id), text:label, onclick:() => update('mode',id) })));
  const fields = el('div',{class:'pr-choices'});
  function choice(field,label,values) {
    const select = el('select', { 'data-control':field, onchange:e => update(field,e.target.value) },
      values.map(([value,text]) => el('option',{value:String(value),text})));
    select.value = state[field];
    fields.append(el('label',{},label,select));
  }
  if (state.mode !== 'daily') {
    if (drums) choice('type','Exercise',drumSets[state.mode].map(id => [id,resolveItem({id}).title]));
    else {
      const chord = state.mode === 'chord';
      choice('pc',chord ? 'Root' : 'Key',roots.map((key,i) => [i,key]));
      choice('type',chord ? 'Chord type' : 'Scale',(chord ? music.CHORDS : music.SCALES).map(t => [t.id,t.name]));
      const variations = chord ? ['Root position','First','Second','Third','Fourth'].slice(0,music.CHORDS.find(c => c.id === state.type).semis.length) : ['Up','Up and down'];
      choice('variation',chord ? 'Inversion' : 'Direction',variations.map((v,i) => [i,v]));
    }
  }
  const card = focusCard(state,inst);
  const item = worksheetItem(card);
  const lesson = instOf(inst).lesson;
  host.replaceChildren(controls,fields);
  if (state.mode !== 'daily') {
    host.append(el('p',{class:'pr-focus-description',text:card ? card.do : inst === 'kalimba' ?
      'This needs retuned tines. Try C major or A natural minor.' : 'Try a different key or inversion for this instrument.'}));
  }
  if (lesson) host.append(el('a',{class:'pr-worksheet-link', href:lesson + (item ?
    '#worksheet-add=' + music.encodeSheet({items:[item]}) : '#worksheet'),
    text:item ? 'Add to worksheet →' : 'Open ' + instOf(inst).name + ' worksheet →'}));
  return card;
}

function renderHome() {
  const days = practicedDays();
  $('pr-streak').textContent = streak(days);
  $('pr-stars').textContent = store.stars;
  $('pr-today').textContent = Math.floor((store.days[dayKey()] || 0) / 60);
  const today = dayKey();
  const seconds = store.days[today] || 0;
  const percent = Math.min(100, Math.floor(seconds / (store.goal * 60) * 100));
  const name = assigned?.student ? ', ' + assigned.student : '';
  $('pr-greeting').textContent = (Object.keys(store.days).length ? 'Welcome back' : 'Welcome') + name + '!';
  $('pr-goal').value = store.goal;
  $('pr-goal-ring').style.setProperty('--progress', percent + '%');
  $('pr-goal-ring').textContent = percent + '%';
  $('pr-goal-status').textContent = percent === 100 ? 'Daily goal reached!' : clock(store.goal * 60 - seconds) + ' left to reach your goal';
  $('pr-week').replaceChildren(...weekOf().map((d, i) => {
    const sec = store.days[d] || 0;
    const label = DAY_NAMES[i] + ' · ' + d + ' · ' + clock(sec) + ' practiced';
    return el('li', { class: (days[d] ? 'did' : '') + (d === today ? ' now' : ''),
      title: label, 'aria-label': label, 'aria-current': d === today ? 'date' : null },
      el('span', { text: DAY_NAMES[i].slice(0,3) }),
      el('b', { text: days[d] ? '✓' : Number(d.slice(-2)) }));
  }));
  const saved = store.resume;
  const previous = resumePlan(saved);
  const resume = $('pr-resume');
  resume.hidden = !previous;
  if (previous) {
    resume.replaceChildren(el('strong', { text: '▶ Continue practice' }),
      el('span', { text: (saved.sheet ? 'Assigned sheet' : instOf(saved.inst).name) + ' · ' +
        (saved.i + 1) + ' of ' + previous.length + ' · ' + previous[saved.i].title }));
    resume.onclick = () => startSession(previous, !!saved.sheet, saved);
  }
  const focus = focusPicker($('pr-focus-picker'), studentFocus, store.inst, renderHome);
  const plan = studentFocus.mode === 'daily' ? autoPlan(store.inst, store.mins, today)
    : focus ? [{ ...focus, min:store.mins }] : [];
  $('pr-go').disabled = !plan.length;
  $('pr-plan').replaceChildren(...plan.map((card, index) => el('li', { class: 'k-' + card.kind },
    el('span', { 'aria-hidden': 'true', text: index + 1 }),
    el('div', {}, el('small', { text: kindOf(card.kind).name }), card.title),
    el('span', { text: card.min + ' min' }))));
  $('pr-go').textContent = `▶  Start ${store.mins} min practice`;
  radioRow($('pr-insts'), INSTRUMENTS.map((i) => ({ id: i.id, label: [instrumentIcon(i.id), el('span', { text: i.name })] })), store.inst, (id) => { store.inst = id; persist(); renderHome(); }, 'pr-inst');
  radioRow($('pr-times'), TIMES.map((m) => ({ id: m, label: m + ' min' })), store.mins, (m) => { store.mins = m; persist(); renderHome(); }, 'pr-time');
  const preferred = excerpts.find(card => card.inst === store.inst);
  if (preferred && excerpts.find(card => card.id === $('pr-song').value)?.inst !== store.inst) $('pr-song').value = preferred.id;
  const box = $('pr-assigned');
  box.hidden = !assigned;
  if (assigned) {
    const done = store.done[store.assigned] || {};
    const week = weekOf();
    box.replaceChildren(
      el('div', { class: 'pr-assigned-head' }, el('span', { class: 'pr-emoji', 'aria-hidden': 'true', text: '📋' }), el('div', {},
        el('h2', { text: assigned.student ? `${assigned.student}'s practice sheet` : 'Your practice sheet' }),
        el('p', { text: `${instOf(assigned.inst).emoji} ${instOf(assigned.inst).name} · ${assigned.minutes} min · ${assigned.days.map((d) => DAY_NAMES[d]).join(' ')}` }))),
      assigned.msg ? el('blockquote', { text: '“' + assigned.msg + '”' }) : null,
      el('ol', { class: 'pr-assigned-list' }, assigned.items.map(resolveItem).filter(Boolean).map((c) => el('li', {}, el('span', { 'aria-hidden': 'true', text: kindOf(c.kind).emoji }), ' ', c.title))),
      el('ol', { class: 'pr-week pr-week-small', 'aria-label': 'Assigned days this week' }, week.map((d, i) => el('li', { class: (done[d] ? 'did' : '') + (assigned.days.includes(i) ? ' due' : ' off') }, el('span', { text: DAY_LETTERS[i] }), el('b', { text: done[d] ? '✓' : '' })))),
      el('div', { class: 'pr-assigned-go' }, el('button', { type: 'button', class: 'pr-go', onclick: () => startSession(shareMinutes(assigned.items.map(resolveItem).filter(Boolean), assigned.minutes), true) }, 'Start my sheet ▶'),
        el('button', { type: 'button', class: 'pr-quiet', onclick: () => { if (confirm('Remove this sheet from this device?')) { store.assigned = ''; assigned = null; persist(); renderHome(); } } }, 'Remove sheet')));
  }
  $('pr-moves').replaceChildren(...Object.values(MOVES).map((m) => el('div', { class: 'pr-move' }, el('span', { class: 'pr-emoji', 'aria-hidden': 'true', text: m.emoji }), el('div', {}, el('b', { text: m.name }), el('p', { text: m.how }), el('small', { text: m.why })))));
}

/* ---------- student: session ---------- */
const S = { plan: [], i: 0, secs: 0, cardSecs: 0, tick: null, stars: 0, fromSheet: false, metro: false, bpm: 60, move: null };

$('pr-goal').onchange = e => {
  store.goal = Number(e.target.value);
  persist();
  renderHome();
};

const excerpts = CARDS.filter(card => card.tune);
$('pr-song').replaceChildren(...excerpts.map(card => el('option', {
  value: card.id, text: instOf(card.inst).name + ' · ' + card.title
})));
$('pr-songs').onsubmit = e => {
  e.preventDefault();
  const song = excerpts.find(card => card.id === $('pr-song').value);
  if (song) startSession([song], false, null, song);
};

function resumePlan(saved) {
  if (!saved || !Number.isInteger(saved.i) || !TIMES.includes(saved.mins) ||
      !INSTRUMENTS.some(i => i.id === saved.inst) || !/^\d{4}-\d{2}-\d{2}$/.test(saved.date)) return null;
  if (saved.sheet && (!assigned || saved.sheet !== store.assigned)) return null;
  if (saved.focus) {
    const card = resolveItem({id:saved.focus});
    return card && card.inst === saved.inst && saved.i === 0 ? [{ ...card, min:saved.mins }] : null;
  }
  if (saved.excerpt) {
    const song = excerpts.find(card => card.id === saved.excerpt);
    return song && saved.i === 0 ? [song] : null;
  }
  const plan = saved.sheet ? shareMinutes(assigned.items.map(resolveItem).filter(Boolean), assigned.minutes)
    : autoPlan(saved.inst, saved.mins, saved.date);
  return plan[saved.i]?.title === saved.title && plan[saved.i] ? plan : null;
}

function checkpoint() {
  store.resume = { ...S.origin, i: S.i, title: S.plan[S.i].title, secs: S.secs,
    cardSecs: S.cardSecs, stars: S.stars, bpm: S.bpm, ...S.move?.progress?.(), ...S.reading?.(), won: S.won };
  persist();
}

function startSession(plan, fromSheet = false, saved = null, song = null) {
  if (!plan.length) return;
  const origin = saved ? { inst: saved.inst, mins: saved.mins, date: saved.date, sheet: saved.sheet, excerpt: saved.excerpt, focus:saved.focus } : { focus: !fromSheet && !song && plan.length === 1 ? plan[0].id : null, excerpt: song?.id, inst: song?.inst || store.inst, mins: store.mins, date: dayKey(), sheet: fromSheet ? store.assigned : '' };
  Object.assign(S, { plan, origin, i: saved?.i || 0, secs: saved?.secs || 0, stars: saved?.stars || 0, fromSheet });
  $('pr-clock').textContent = clock(S.secs);
  show('pr-session');
  clearInterval(S.tick);
  S.tick = setInterval(() => {
    if (document.hidden || $('pr-student').hidden) return;
    S.secs++; S.cardSecs++;
    store.days[dayKey()] = (store.days[dayKey()] || 0) + 1;
    if (S.secs % 10 === 0) checkpoint();
    $('pr-clock').textContent = clock(S.secs);
    S.move?.tick?.();
  }, 1000);
  renderCard(saved);
}
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function show(id) {
  if (id !== 'pr-session') exitFocus();
  for (const s of ['pr-home', 'pr-session', 'pr-done']) $(s).hidden = s !== id;
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
}

function renderCard(saved = null) {
  if (room.classList.contains('pr-focus')) room.scrollTop = 0;
  else if (!room.hidden && room.getBoundingClientRect().top < 0) window.scrollTo(0, 0);
  audio.stop(); audio.metronome(false);
  const card = S.plan[S.i];
  S.won = !!saved?.won; S.cardSecs = saved?.cardSecs || 0; S.bpm = saved?.bpm || card.tempo || 60; S.metro = false;
  const kind = kindOf(card.kind); const move = MOVES[card.move];
  $('pr-steps').replaceChildren(...S.plan.map((c, i) => el('li', { class: i < S.i ? 'did' : i === S.i ? 'now' : '', 'aria-current': i === S.i ? 'step' : null, title: c.title }, el('span', { 'aria-hidden': 'true', text: kindOf(c.kind).emoji }), el('span', { class: 'pr-sr', text: `Step ${i + 1}: ${c.title}${i < S.i ? ' (done)' : ''}` }))));

  const pic = card.keys || card.tab || card.notes || card.grid || card.chords ? picture(card) : null;
  const goalBtn = el('button', { type: 'button', class: 'pr-next', onclick: next }, S.i === S.plan.length - 1 ? 'Finish 🎉' : 'Next ➜');
  const tempoOut = el('output', { class: 'pr-bpm', text: S.bpm });
  const setBpm = (v) => { S.bpm = Math.max(30, Math.min(220, v)); tempoOut.textContent = S.bpm; S.move?.onTempo?.();
    if (link) link.href = scoreLink(card, S.bpm).href;
    if (playing) play(false); };
  const metroBtn = el('button', { type: 'button', class: 'pr-tool', 'aria-pressed': 'false', onclick: () => { stop(); S.metro = !S.metro; metroBtn.setAttribute('aria-pressed', String(S.metro)); audio.metronome(S.metro, () => S.bpm, (b) => { beatDot.dataset.b = b % 4; beatDot.classList.remove('pulse'); void beatDot.offsetWidth; beatDot.classList.add('pulse'); }); } }, '🥢 Beat');
  const beatDot = el('span', { class: 'pr-beatdot', 'aria-hidden': 'true' });
  const link = scoreLink(card, S.bpm);
  let playing = false;
  let loop = !!saved?.loop;
  let count = !!saved?.count;
  const staff = practiceStaff(card, el, saved, () => {
    stop();
    showRange(pic, staff.range() || S.move?.range?.());
  }, i => {
    stop();
    mark(i);
    audio.tone(cardMidi(card)[i], audio.get().currentTime, .55, .32, true);
  });
  S.reading = () => ({ ...staff?.settings(), loop, count });
  const listenBtn = pic && !card.notes?.every(x => !noteToMidi(x.note))
    ? el('button', { type: 'button', class: 'pr-tool pr-listen', onclick: () => playing ? stop() : play(true) }, '▶ Play') : null;
  function toggle(label, initial, change) {
    return el('button', { type: 'button', class: 'pr-tool', 'aria-pressed': String(initial), onclick: e => {
      const enabled = e.currentTarget.getAttribute('aria-pressed') !== 'true';
      e.currentTarget.setAttribute('aria-pressed', String(enabled));
      change(enabled);
    } }, label);
  }
  function mark(i) {
    staff?.mark(i);
    if (pic) highlight(pic, i, card);
  }
  function stop() {
    playing = false;
    audio.stop();
    if (listenBtn) listenBtn.textContent = '▶ Play';
    mark(-1);
  }
  function play(first) {
    stop();
    if (S.metro) metroBtn.click();
    playing = true;
    listenBtn.textContent = '■ Stop';
    let t = audio.get().currentTime + .09;
    if (first && count) {
      for (let beat = 1; beat <= 4; beat++) {
        audio.click(t, beat === 1, true);
        audio.later(() => { listenBtn.textContent = '■ ' + beat + ' / 4'; }, t);
        t += 60 / S.bpm;
      }
      audio.later(() => { listenBtn.textContent = '■ Stop'; }, t);
    }
    function pass(start) {
      const range = staff?.range() || S.move?.range?.();
      listen(card, S.bpm, range, mark, end => {
        if (!loop || document.hidden || !playing) return audio.later(stop, end);
        pass(Math.max(end, audio.get().currentTime));
      }, start);
    }
    pass(t);
  }

  const moveBox = el('div', { class: 'pr-movebox' });
  const tools = el('div', { class: 'pr-tools' }, listenBtn,
    listenBtn && toggle('Loop', loop, v => { loop = v; }),
    listenBtn && toggle('Count in', count, v => { count = v; }),
    metroBtn, beatDot,
    el('span', { class: 'pr-tempo' }, el('button', { type: 'button', class: 'pr-tool pr-sq', 'aria-label': 'Slower', onclick: () => setBpm(S.bpm - 4) }, '−'), el('span', {}, '♩ = ', tempoOut), el('button', { type: 'button', class: 'pr-tool pr-sq', 'aria-label': 'Faster', onclick: () => setBpm(S.bpm + 4) }, '+')));

  $('pr-card').replaceChildren(
    el('div', { class: `pr-card-head k-${card.kind}` }, el('span', { class: 'pr-kind' }, kind.emoji + ' ' + kind.name), el('span', { class: 'pr-of', text: `${S.i + 1} of ${S.plan.length} · about ${card.min} min` })),
    el('h2', { class: 'pr-title', tabindex: '-1', text: card.title }),
    el('p', { class: 'pr-do', text: card.do }),
    staff?.root, tools, pic, link, moveBox,
    el('p', { class: 'pr-why' }, el('span', { 'aria-hidden': 'true', text: move.emoji + ' ' }), el('b', { text: move.name + ': ' }), move.why),
    el('div', { class: 'pr-card-foot' }, S.i > 0 ? el('button', { type: 'button', class: 'pr-quiet', onclick: () => { S.i--; renderCard(); } }, '← Back') : el('span'), goalBtn));

  S.move = makeMove(card, moveBox, pic, setBpm, () => { goalBtn.classList.add('ready'); }, saved);
  if (staff?.range()) showRange(pic, staff.range());
  if (S.won) goalBtn.classList.add('ready');
  checkpoint();
  $('pr-card').querySelector('.pr-title').focus({ preventScroll: true });
}

function earnStar(box) {
  S.stars++; store.stars++; persist();
  const pop = el('div', { class: 'pr-starpop', 'aria-live': 'polite', text: '⭐ +1 star!' });
  box.append(pop);
  if (!reduceMotion) setTimeout(() => pop.remove(), 1800);
}

function cleanSlip(onClean, onSlip) {
  return el('div', { class: 'pr-cs' },
    el('button', { type: 'button', class: 'pr-clean', onclick: onClean }, '✓ Clean'),
    el('button', { type: 'button', class: 'pr-slip', onclick: onSlip }, '✗ Slip'));
}

function makeMove(card, box, pic, setBpm, reached, saved) {
  const win = () => { if (S.won) return; S.won = true; earnStar(box); reached(); };
  if (card.move === 'streak') {
    let n = saved?.n || 0; const dots = el('div', { class: 'pr-dots', role: 'img' }); const say = el('p', { class: 'pr-say' });
    const draw = (msg) => { dots.replaceChildren(...Array.from({ length: 5 }, (_, i) => el('span', { class: i < n ? 'on' : '' }))); dots.setAttribute('aria-label', `${n} of 5 in a row`); say.textContent = msg; };
    draw('Play it. Was it clean?');
    box.append(dots, say, cleanSlip(() => { if (n < 5) n++; draw(n >= 5 ? 'Five in a row! Your hands know it. 🎉' : ['', 'One!', 'Two in a row!', 'Three! Stay calm.', 'Four… one more!'][n]); if (n >= 5) win(); }, () => { n = 0; draw('Back to zero. Slow down a little and try again.'); }));
    return { progress: () => ({ n }) };
  }
  if (card.move === 'ladder') {
    const start = card.tempo, goal = card.goal || card.tempo + 20;
    const bar = el('div', { class: 'pr-ladder' }, el('span')); const say = el('p', { class: 'pr-say' });
    const draw = (msg) => { bar.firstChild.style.width = `${Math.round(((S.bpm - start) / (goal - start)) * 100)}%`; say.textContent = msg || `♩ = ${S.bpm} · goal ${goal}`; };
    draw('Turn on 🥢 Beat. Play once at this speed.');
    box.append(el('div', { class: 'pr-ladder-ends' }, el('span', { text: '🐢 ' + start }), el('span', { text: goal + ' 🐇' })), bar, say,
      cleanSlip(() => { setBpm(ladderStep(S.bpm, true, start, goal)); draw(S.bpm >= goal ? 'You reached the goal tempo! 🎉' : `Faster: ♩ = ${S.bpm}. Again!`); if (S.bpm >= goal) win(); },
        () => { setBpm(ladderStep(S.bpm, false, start, goal)); draw(`A bit slower: ♩ = ${S.bpm}. You've got this.`); }));
    return { onTempo: () => { bar.firstChild.style.width = `${Math.max(0, Math.min(100, Math.round(((S.bpm - start) / (goal - start)) * 100)))}%`; } };
  }
  if (card.move === 'chunk') {
    const total = (card.keys || card.tab || card.notes).length;
    const stages = chunkStages(total); let st = saved?.st || 0, n = saved?.n || 0;
    const chips = el('ol', { class: 'pr-chunks' }); const dots = el('div', { class: 'pr-dots pr-dots-sm', role: 'img' }); const say = el('p', { class: 'pr-say' });
    const draw = (msg) => {
      chips.replaceChildren(...stages.map((s, i) => el('li', { class: i < st ? 'did' : i === st ? 'now' : '', text: i === stages.length - 1 && stages.length > 1 ? 'All together' : `Part ${i + 1}` })));
      const s = stages[Math.min(st, stages.length - 1)];
      dots.replaceChildren(...Array.from({ length: s.need }, (_, i) => el('span', { class: i < n ? 'on' : '' }))); dots.setAttribute('aria-label', `${n} of ${s.need} clean`);
      if (pic) showRange(pic, st < stages.length ? [s.from, s.to] : null);
      say.textContent = msg;
    };
    draw(st >= stages.length ? 'All parts complete!' : `Play the bright notes ${stages[st].need - n} more times clean.`);
    box.append(chips, dots, say, cleanSlip(() => {
      if (st >= stages.length) return;
      n++;
      if (n >= stages[st].need) { st++; n = 0; if (st >= stages.length) { draw('All the pieces are glued together! 🎉'); win(); return; } draw(st === stages.length - 1 ? 'Now glue them together: the whole thing!' : `Part ${st + 1}: the next few notes.`); }
      else draw('Nice! Again.');
    }, () => { n = 0; draw('No problem. Slower, and try that part again.'); }));
    return { progress: () => ({ st, n }), range: () => (st < stages.length ? [stages[st].from, stages[st].to] : null) };
  }
  // timer
  const goal = card.min * 60; const ring = el('div', { class: 'pr-ring', role: 'timer', 'aria-label': 'Time left' }, el('b'));
  const draw = () => { const left = Math.max(0, goal - S.cardSecs); ring.style.setProperty('--p', `${Math.min(100, (S.cardSecs / goal) * 100)}%`); ring.firstChild.textContent = left ? clock(left) : '✓'; };
  draw(); box.append(ring, el('p', { class: 'pr-say', text: 'The timer runs while you play. Keep going!' }));
  return { tick: () => { draw(); if (S.cardSecs >= goal) win(); } };
}

function next() {
  audio.stop(); audio.metronome(false);
  if (S.i < S.plan.length - 1) { S.i++; renderCard(); return; }
  finish();
}

function finish() {
  clearInterval(S.tick); audio.stop(); audio.metronome(false);
  store.resume = null;
  store.stars++; S.stars++;
  if (S.fromSheet && store.assigned) { store.done[store.assigned] = { ...(store.done[store.assigned] || {}), [dayKey()]: true }; }
  persist();
  const days = practicedDays();
  const burst = reduceMotion ? null : el('div', { class: 'pr-burst', 'aria-hidden': 'true' }, Array.from({ length: 18 }, (_, i) => el('span', { style: `--a:${i * 20}deg;--d:${(i % 3) * 0.08}s`, text: ['⭐', '🎵', '✨'][i % 3] })));
  $('pr-done').replaceChildren(burst,
    el('p', { class: 'pr-big', 'aria-hidden': 'true', text: '🎉' }),
    el('h2', { text: 'You practiced!' }),
    el('div', { class: 'pr-stats' },
      el('span', { class: 'pr-stat' }, el('b', { text: Math.max(1, Math.round(S.secs / 60)) }), el('span', { text: '⏱️ minutes' })),
      el('span', { class: 'pr-stat' }, el('b', { text: S.stars }), el('span', { text: '⭐ stars earned' })),
      el('span', { class: 'pr-stat' }, el('b', { text: streak(days) }), el('span', { text: '🔥 day streak' }))),
    el('p', { class: 'pr-say', text: S.secs < 60 ? 'Quick one! Practice at least a minute to count toward your streak.' : 'Little and often beats long and rare. See you tomorrow!' }),
    el('div', { class: 'pr-done-go' }, el('button', { type: 'button', class: 'pr-go', onclick: () => { renderHome(); show('pr-home'); } }, 'Done')));
  show('pr-done');
  $('pr-done').focus();
}

$('pr-go').addEventListener('click', () => {
  const focus = focusCard(studentFocus,store.inst);
  if (focus) startSession([{ ...focus, min:store.mins }]);
  else if (studentFocus.mode === 'daily') startSession(autoPlan(store.inst,store.mins,dayKey()));
});
const room = $('pr-session');
const full = $('pr-full');
function focusMode(active) {
  room.classList.toggle('pr-focus', active);
  full.textContent = active ? 'Exit full screen' : 'Full screen';
  full.setAttribute('aria-pressed', String(active));
}
function exitFocus() {
  if (document.fullscreenElement === room) document.exitFullscreen().catch(() => {});
  focusMode(false);
}
full.onclick = async () => {
  if (room.classList.contains('pr-focus')) return exitFocus();
  focusMode(true);
  try { await room.requestFullscreen?.(); } catch { /* Keep the viewport layout on mobile. */ }
};
document.addEventListener('fullscreenchange', () => focusMode(document.fullscreenElement === room));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && room.classList.contains('pr-focus')) exitFocus();
});
room.addEventListener('click', () => { if (!room.hidden) checkpoint(); });
function saveProgress() {
  if (!room.hidden) checkpoint();
  else persist();
}
document.addEventListener('visibilitychange', () => { if (document.hidden && !room.hidden) checkpoint(); });
$('pr-quit').addEventListener('click', () => { clearInterval(S.tick); audio.stop(); audio.metronome(false); checkpoint(); renderHome(); show('pr-home'); });

/* ---------- teacher ---------- */
let sheet = decodeSheet(store.draft) || blankSheet(store.inst === 'any' ? 'piano' : store.inst);
let kindFilter = 'all';
const saveDraft = () => { store.draft = encodeSheet(sheet); persist(); };
const sheetUrl = () => `${location.origin}${location.pathname}#sheet=${encodeSheet(sheet)}`;

function toast(msg) { const t = $('t-toast'); t.textContent = msg; clearTimeout(toast.id); toast.id = setTimeout(() => { t.textContent = ''; }, 3500); }

function renderTeacher() {
  $('t-student').value = sheet.student; $('t-msg').value = sheet.msg;
  radioRow($('t-insts'), INSTRUMENTS.map((i) => ({ id: i.id, label: `${i.emoji} ${i.name.replace(' or voice', '')}` })), sheet.inst, (id) => { sheet.inst = id; saveDraft(); renderTeacher(); }, 'pr-chip');
  radioRow($('t-mins'), [5, 10, 15, 20, 30].map((m) => ({ id: m, label: m + ' min/day' })), sheet.minutes, (m) => { sheet.minutes = m; saveDraft(); renderTeacher(); }, 'pr-chip');
  $('t-days').replaceChildren(...DAY_NAMES.map((name, d) => el('button', { type: 'button', class: 'pr-day', 'aria-pressed': String(sheet.days.includes(d)), 'aria-label': name, onclick: () => { sheet.days = sheet.days.includes(d) ? sheet.days.filter((x) => x !== d) : [...sheet.days, d].sort(); if (!sheet.days.length) sheet.days = [d]; saveDraft(); renderTeacher(); } }, DAY_LETTERS[d])));
  radioRow($('t-kinds'), [{ id: 'all', label: 'All' }, ...KINDS.map((k) => ({ id: k.id, label: `${k.emoji} ${k.name}` }))], kindFilter, (id) => { kindFilter = id; renderTeacher(); }, 'pr-chip pr-chip-sm');

  const inSheet = new Set(sheet.items.map((i) => i.id));
  const focus = focusPicker($('t-focus-picker'), teacherFocus, sheet.inst, renderTeacher);
  $('t-kinds').hidden = teacherFocus.mode !== 'daily';
  const cards = teacherFocus.mode !== 'daily' ? (focus ? [focus] : []) : cardsFor(sheet.inst).filter((c) => kindFilter === 'all' || c.kind === kindFilter)
    .sort((a, b) => KINDS.findIndex((k) => k.id === a.kind) - KINDS.findIndex((k) => k.id === b.kind) || (a.inst === 'any') - (b.inst === 'any'));
  $('t-library').replaceChildren(...cards.map((c) => {
    const on = inSheet.has(c.id);
    return el('button', { type: 'button', class: `pr-lib k-${c.kind}` + (on ? ' added' : ''), 'aria-pressed': String(on), onclick: () => {
      if (on) sheet.items = sheet.items.filter((i) => i.id !== c.id);
      else if (sheet.items.length >= LIMITS.items) { toast(`A sheet holds up to ${LIMITS.items} cards.`); return; }
      else sheet.items.push({ id: c.id });
      saveDraft(); renderTeacher();
    } },
    el('span', { class: 'pr-lib-top' }, el('span', { text: kindOf(c.kind).emoji + ' ' + kindOf(c.kind).name }), el('span', { class: 'pr-lib-add', text: on ? '✓ Added' : '+ Add' })),
    el('b', { text: c.title }), el('span', { class: 'pr-lib-do', text: c.do }),
    c.keys || c.tab || c.grid || c.chords || c.notes ? picture(c, { small: true }) : null,
    el('span', { class: 'pr-lib-move', text: `${MOVES[c.move].emoji} ${MOVES[c.move].name} · ${c.min} min` }));
  }));
  renderSheet();
  $('t-saved-count').textContent = store.saved.length;
  $('t-saved').replaceChildren(...store.saved.map((s, idx) => el('li', {},
    el('span', { text: `${s.label} · ${s.when}` }),
    el('button', { type: 'button', class: 'pr-quiet', onclick: () => { const d = decodeSheet(s.code); if (d) { sheet = d; saveDraft(); renderTeacher(); toast('Opened.'); } } }, 'Open'),
    el('button', { type: 'button', class: 'pr-quiet', 'aria-label': 'Delete ' + s.label, onclick: () => { store.saved.splice(idx, 1); persist(); renderTeacher(); } }, '✕'))));
}

function renderSheet() {
  const inst = instOf(sheet.inst);
  const items = sheet.items.map((it) => ({ it, card: resolveItem(it) })).filter((x) => x.card);
  const timed = shareMinutes(items.map((x) => x.card), sheet.minutes);
  const host = $('t-sheet');
  const rows = items.map(({ it, card }, idx) => {
    const k = kindOf(card.kind); const move = MOVES[card.move];
    const tempoCtl = card.tempo && !card.own ? el('span', { class: 'pr-sheet-tempo' },
      el('button', { type: 'button', class: 'pr-noprint', 'aria-label': 'Slower', onclick: () => { it.tempo = Math.max(30, (it.tempo || card.tempo) - 4); saveDraft(); renderSheet(); } }, '−'),
      el('span', { text: `♩ = ${card.tempo}` }),
      el('button', { type: 'button', class: 'pr-noprint', 'aria-label': 'Faster', onclick: () => { it.tempo = Math.min(220, (it.tempo || card.tempo) + 4); saveDraft(); renderSheet(); } }, '+')) : null;
    const move1 = (dir) => { const j = idx + dir; if (j < 0 || j >= sheet.items.length) return; [sheet.items[idx], sheet.items[j]] = [sheet.items[j], sheet.items[idx]]; saveDraft(); renderTeacher(); };
    return el('li', { class: `pr-sheet-row k-${card.kind}` },
      el('div', { class: 'pr-sheet-num', text: String(idx + 1) }),
      el('div', { class: 'pr-sheet-body' },
        el('div', { class: 'pr-sheet-title' }, el('span', { class: 'pr-sheet-kind', text: k.emoji + ' ' + k.name }), el('b', { text: card.title }), el('span', { class: 'pr-sheet-min', text: `${timed[idx].min} min` })),
        el('p', { text: card.do }), scoreLink(card, card.tempo),
        card.keys || card.tab || card.grid || card.chords || card.notes ? picture(card, { small: true }) : null,
        el('p', { class: 'pr-sheet-move' }, el('span', { text: `${move.emoji} ${move.name}: ${move.how}` }), tempoCtl)),
      el('div', { class: 'pr-sheet-days', 'aria-label': 'Check off each day' }, sheet.days.map((d) => el('span', {}, el('i', { text: DAY_LETTERS[d] }), el('span', { class: 'pr-box' })))),
      el('div', { class: 'pr-sheet-ctl pr-noprint' },
        el('button', { type: 'button', 'aria-label': 'Move up', disabled: idx === 0, onclick: () => move1(-1) }, '↑'),
        el('button', { type: 'button', 'aria-label': 'Move down', disabled: idx === items.length - 1, onclick: () => move1(1) }, '↓'),
        el('button', { type: 'button', 'aria-label': 'Remove ' + card.title, onclick: () => { sheet.items.splice(idx, 1); saveDraft(); renderTeacher(); } }, '✕')));
  });

  let qr = null;
  if (items.length && window.QR) {
    for (const level of ['M', 'L']) { try { const code = window.QR.encode(sheetUrl(), level); qr = el('div', { class: 'pr-qr' }); qr.innerHTML = window.QR.toSvg(code); break; } catch { /* too long at this level */ } }
  }
  host.replaceChildren(
    el('header', { class: 'pr-sheet-head' },
      el('div', {}, el('p', { class: 'pr-sheet-eyebrow', text: 'Weekly practice plan' }), el('h2', { text: sheet.student ? `${sheet.student}` : 'Student: ____________' }),
        el('p', { text: `${inst.emoji} ${inst.name} · ${sheet.minutes} minutes a day · ${sheet.days.map((d) => DAY_NAMES[d]).join(', ')}` }),
        sheet.msg ? el('p', { class: 'pr-sheet-msg', text: '“' + sheet.msg + '”' }) : null),
      qr ? el('div', { class: 'pr-qr-wrap' }, qr, el('small', { text: 'Scan to practice with sound, beat and stars' })) : null),
    items.length ? el('ol', { class: 'pr-sheet-list' }, rows) : el('p', { class: 'pr-empty', text: 'Choose cards to build a weekly plan. Four or five is plenty.' }),
    items.length ? el('footer', { class: 'pr-sheet-foot' }, el('span', { text: '✓ Clean = no stops, no slips.   Tick a box each day you practice.' }), el('span', { text: 'Practice Room · ClassroomOS' })) : null);
}

function remember() {
  if (!sheet.items.length) return;
  const code = encodeSheet(sheet);
  store.saved = [{ code, label: `${sheet.student || 'Untitled'} · ${instOf(sheet.inst).name}`, when: dayKey() }, ...store.saved.filter((s) => s.code !== code)].slice(0, 50);
  persist(); renderTeacher();
}

$('t-student').addEventListener('input', (e) => { sheet.student = e.target.value.slice(0, LIMITS.name); saveDraft(); renderSheet(); });
$('t-msg').addEventListener('input', (e) => { sheet.msg = e.target.value.slice(0, LIMITS.msg); saveDraft(); renderSheet(); });
$('t-own').addEventListener('submit', (e) => {
  e.preventDefault();
  const title = $('t-own-title').value.trim();
  if (!title) return;
  if (sheet.items.length >= LIMITS.items) { toast(`A sheet holds up to ${LIMITS.items} cards.`); return; }
  sheet.items.push({ id: 'own', title: title.slice(0, LIMITS.title), do: $('t-own-do').value.trim().slice(0, LIMITS.do) });
  $('t-own-title').value = ''; $('t-own-do').value = '';
  saveDraft(); renderTeacher();
});
$('t-print').addEventListener('click', () => { if (!sheet.items.length) { toast('Add a card first.'); return; } remember(); window.print(); });
$('t-link').addEventListener('click', async () => {
  if (!sheet.items.length) { toast('Add a card first.'); return; }
  remember();
  try { await navigator.clipboard.writeText(sheetUrl()); toast('Link copied. Paste it into Classroom, email or a message.'); }
  catch { prompt('Copy this link for your student:', sheetUrl()); }
});
$('t-try').addEventListener('click', () => {
  if (!sheet.items.length) { toast('Add a card first.'); return; }
  setMode('student');
  startSession(shareMinutes(sheet.items.map(resolveItem).filter(Boolean), sheet.minutes));
});
$('t-new').addEventListener('click', () => { if (sheet.items.length && !confirm('Start a new, empty sheet? (Print or copy the link first if you need this one.)')) return; sheet = blankSheet(sheet.inst); saveDraft(); renderTeacher(); });

/* ---------- modes and links ---------- */
function setMode(mode) {
  const teacher = mode === 'teacher';
  $('pr-tab-student').setAttribute('aria-selected', String(!teacher));
  $('pr-tab-teacher').setAttribute('aria-selected', String(teacher));
  $('pr-student').hidden = teacher; $('pr-teacher').hidden = !teacher;
  if (teacher && !room.hidden) $('pr-quit').click();
  if (teacher) { audio.stop(); audio.metronome(false); renderTeacher(); } else renderHome();
}
$('pr-tab-student').addEventListener('click', () => setMode('student'));
$('pr-tab-teacher').addEventListener('click', () => setMode('teacher'));
document.querySelector('.pr-mode').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  const teacher = $('pr-tab-student').getAttribute('aria-selected') === 'true';
  setMode(teacher ? 'teacher' : 'student'); $(teacher ? 'pr-tab-teacher' : 'pr-tab-student').focus();
});

function readHash() {
  const [, key = '', value = ''] = /^#(\w+)=(.*)$/.exec(location.hash) || [];
  if (key === 'sheet') {
    const s = decodeSheet(value);
    if (s && s.items.length) { store.assigned = value; persist(); }
    history.replaceState(null, '', location.pathname);
  } else if (key === 'start' && INSTRUMENTS.some((i) => i.id === value)) { store.inst = value; persist(); }
  else if (key === 'teacher' && INSTRUMENTS.some((i) => i.id === value)) {
    if (!sheet.items.length) { sheet.inst = value; saveDraft(); }
    return 'teacher';
  }
  return 'student';
}

function route() {
  const focusGo = location.hash.startsWith('#start=');
  if (!room.hidden) checkpoint();
  const mode = readHash();
  assigned = store.assigned ? decodeSheet(store.assigned) : null;
  if (assigned && !assigned.items.length) assigned = null;
  if (!$('pr-session').hidden) { clearInterval(S.tick); audio.stop(); audio.metronome(false); persist(); }
  show('pr-home');
  setMode(mode);
  if (focusGo) $('pr-go').focus();
}
route();
addEventListener('hashchange', () => { if (location.hash) route(); });
addEventListener('pagehide', saveProgress);
