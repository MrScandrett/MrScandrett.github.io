// Musical architecture: the keys, chords, cadences and sections of a piece, worked out from its notes. Pure; needs an analysed model.
// Keys and chords are the best fit over time (Viterbi): a chord or key has to earn a change, so passing notes don't make one.
// Where the notes don't settle it (one bare line, a chromatic wash) the answer is null, and the map shows a gap.
import { barIndexOf, barNumber } from './model.mjs';
import { homeNote } from './listening.mjs';

const NEAR = 0.02, LETTERS = 'CDEFGAB', PC = [0, 2, 4, 5, 7, 9, 11], FIFTH = [0, 2, 4, -1, 1, 3, 5];
const mod = (n, m = 12) => ((n % m) + m) % m;
// Place on the line of fifths: C 0, G 1, D 2 … F -1, B♭ -2. It keeps C♯ and D♭ apart, as the page does.
const fifthOf = p => FIFTH[p.l] + 7 * p.a;
export function fifthName(f) {
  const letter = 'FCGDAEB'[mod(f + 1, 7)], a = Math.floor((f + 1) / 7);
  return letter + (a < 0 ? '♭'.repeat(-a) : '♯'.repeat(a));
}
const spell = pc => mod(pc * 7 + 5) - 5;   // the plainest name for a pitch class

// ── The notes, beat by beat ───────────────────────────────────────────────
// One slice per beat: how much each pitch class sounds in it, and the lowest note.
export function beatSlices(model) {
  const { num, den } = model.ts, starts = model.barStart;
  const slices = [], barSlices = [];
  for (let bi = 0; bi < model.count; bi++) {
    const len = model.staves[0].bars[bi].length, ts = model.barMeta?.[bi]?.ts || model.staves[0].bars[bi].ts || { num, den };
    const beat = ts.den >= 8 && ts.num % 3 === 0 ? 12 / ts.den : 4 / Math.max(4, ts.den);
    const n = Math.max(1, Math.round(len / beat)), list = [];
    for (let k = 0; k < n; k++) { list.push(slices.length); slices.push({ t: starts[bi] + len * k / n, end: starts[bi] + len * (k + 1) / n, bar: bi, k, n, w: new Float64Array(12), names: {}, low: null, bass: new Float64Array(12), total: 0 }); }
    barSlices.push(list);
  }
  model.staves.forEach(st => {
    const shift = st.soundingTranspose || 0;
    st.bars.forEach((bar, bi) => bar.events.forEach(ev => {
      if (ev.kind !== 'note' || !ev.pitches || !ev.pitches.length || ev.hidden && !ev.pitches) return;
      const from = ev.abs, to = ev.abs + ev.dur;
      for (let i = barSlices[bi][0]; i < slices.length && slices[i].t < to - NEAR; i++) {
        const s = slices[i], over = Math.min(to, s.end) - Math.max(from, s.t); if (over <= NEAR) continue;
        // A note struck on the beat says more about the harmony than one passing through it.
        const share = over / (s.end - s.t), weight = share * (Math.abs(from - s.t) < NEAR ? 1.35 : 1);
        ev.pitches.forEach(p => {
          const midi = p.midi + shift, pc = mod(midi), f = fifthOf(p);
          s.w[pc] += weight; (s.names[pc] ||= {})[f] = (s.names[pc][f] || 0) + weight;
          (s.sounding ||= []).push([midi, share, from <= s.t + NEAR]);
        });
      }
    }));
  });
  slices.forEach(s => {
    // Ten instruments doubling a note make it louder, not ten times more important.
    let sum = 0; for (let i = 0; i < 12; i++) { s.w[i] = s.w[i] ? Math.log2(1 + 2 * s.w[i]) : 0; sum += s.w[i]; }
    s.total = sum; if (sum) for (let i = 0; i < 12; i++) s.w[i] /= sum;
    if (s.sounding) {
      const low = Math.min(...s.sounding.map(x => x[0])); s.low = low;
      s.sounding.forEach(([midi, share, on]) => { if (midi <= low + 7) s.bass[mod(midi)] = Math.max(s.bass[mod(midi)], (midi === low ? 1 : 0.35) * (on ? 1 : 0.6) * Math.min(1, 0.4 + share)); });
    }
  });
  return slices;
}

// ── Keys ──────────────────────────────────────────────────────────────────
// How often each degree turns up in tonal music, major and minor (rounded from published counts, D. Temperley 2007).
const MAJOR = [0.748, 0.06, 0.488, 0.082, 0.67, 0.46, 0.096, 0.715, 0.104, 0.366, 0.057, 0.4];
const MINOR = [0.712, 0.084, 0.474, 0.618, 0.049, 0.46, 0.105, 0.747, 0.404, 0.067, 0.133, 0.33];
const PROFILE = [MAJOR, MINOR].map(p => { const sum = p.reduce((a, b) => a + b); return p.map(v => Math.log(v / sum)); });
const SIGNATURE = (tonic, minor) => minor ? tonic - 3 : tonic;   // sharps in the key signature, for a tonic on the line of fifths
// 24 keys: 0-11 major by pitch class, 12-23 minor.
const keyParts = k => ({ pc: k % 12, minor: k >= 12 });
const wrap = n => { const x = mod(n, 12); return x > 6 ? x - 12 : x; };
const apart = (a, b) => { const A = keyParts(a), B = keyParts(b), sig = k => wrap(mod(k.pc * 7) - (k.minor ? 3 : 0)); return Math.abs(wrap(sig(A) - sig(B))) + (A.minor !== B.minor ? 0.5 : 0); };
const APART = Array.from({ length: 24 }, (_, a) => Array.from({ length: 24 }, (_, b) => apart(a, b)));

export function parseKeyName(text) {
  const h = homeNote({ score: { keyName: text } }); if (!h) return null;
  return { pc: h.midi, minor: /minor/i.test(text.split(/→|\/|\(/)[0]) };
}

export function findKeys(model, slices) {
  const home = parseKeyName(model.score.keyName || ''), homeState = home ? home.pc + (home.minor ? 12 : 0) : -1;
  const cost = slices.map(s => {
    const out = new Float64Array(24); if (!s.total) return out;
    const sig = model.barMeta?.[s.bar]?.key, size = s.end - s.t;
    for (let k = 0; k < 24; k++) {
      const { pc, minor } = keyParts(k), prof = PROFILE[minor ? 1 : 0]; let v = 0;
      for (let i = 0; i < 12; i++) if (s.w[i]) v += s.w[i] * prof[mod(i - pc)];
      v = v * 2.2 + 0.12 * s.bass[pc] + 0.06 * s.bass[mod(pc + 7)];
      if (typeof sig === 'number' && mod(sig, 12) === mod(pc * 7 - (minor ? 3 : 0), 12)) v += 0.08;
      if (k === homeState) v += 0.05;
      out[k] = v * size;
    }
    return out;
  });
  const path = viterbi(slices.length, 24, (i, k) => cost[i][k], (a, b, i) => 2.5 + 0.6 * APART[a][b] - (slices[i].k === 0 ? 0.6 : 0), k => (k === homeState ? 2.5 : 0), k => (k === homeState ? 1.5 : 0));
  // Runs of one key, named by the spelling the page uses for its tonic.
  const runs = [];
  path.forEach((k, i) => { const last = runs[runs.length - 1]; if (last && last.k === k) last.b = i; else runs.push({ k, a: i, b: i }); });
  // A blink of another key (under three beats) is a chord, not a key: it joins the longer neighbour.
  for (let i = 0; i < runs.length; i++) {
    const r = runs[i], long = x => (x ? slices[x.b].end - slices[x.a].t : -1); if (runs.length < 2 || long(r) >= 3 - NEAR) continue;
    const l = runs[i - 1], n = runs[i + 1];
    if (long(l) >= long(n)) l.b = r.b; else n.a = r.a;
    runs.splice(i, 1); i = Math.max(-1, i - 2);
    for (let j = 1; j < runs.length; j++) if (runs[j].k === runs[j - 1].k) { runs[j - 1].b = runs[j].b; runs.splice(j, 1); j--; }
  }
  return runs.map(r => nameKey(r, slices, model, home));
}
function nameKey(r, slices, model, home) {
  const { pc, minor } = keyParts(r.k), votes = {};
  for (let i = r.a; i <= r.b; i++) for (let j = 0; j < 12; j++) for (const f in slices[i].names[j] || {}) {
    // Every note votes for the spelling whose scale it belongs to.
    [-12, 0, 12].forEach(o => { const t = spell(pc) + o, sig = SIGNATURE(t, minor), at = +f - sig; if (Math.abs(sig) <= 7 && at >= -1 && at <= 5) votes[t] = (votes[t] || 0) + slices[i].names[j][f]; });
  }
  const sigAt = model.barMeta?.[slices[r.a].bar]?.key || 0;
  const said = Object.keys(votes).sort((x, y) => votes[y] - votes[x] || Math.abs(x - sigAt) - Math.abs(y - sigAt))[0], tonic = said == null ? spell(pc) : +said;
  // How well the notes fit: the share that belongs to the scale (raised sixth and seventh allowed in minor).
  let inside = 0, all = 0;
  const scale = minor ? [0, 2, 3, 5, 7, 8, 9, 10, 11] : [0, 2, 4, 5, 7, 9, 11];
  for (let i = r.a; i <= r.b; i++) if (slices[i].total) for (let j = 0; j < 12; j++) { all += slices[i].w[j]; if (scale.includes(mod(j - pc))) inside += slices[i].w[j]; }
  return { state: r.k, a: r.a, b: r.b, from: slices[r.a].t, to: slices[r.b].end, bar: slices[r.a].bar, lastBar: slices[r.b].bar, pc, minor, fifths: tonic, signature: SIGNATURE(tonic, minor),
    name: fifthName(tonic) + (minor ? ' minor' : ' major'), short: fifthName(tonic) + (minor ? 'm' : ''), fit: all ? inside / all : 0, home: !!home && home.pc === pc && home.minor === minor };
}

function viterbi(n, states, emit, move, start, stop) {
  let was = Array.from({ length: states }, (_, k) => emit(0, k) + (start ? start(k) : 0)); const back = [];
  for (let i = 1; i < n; i++) {
    const now = new Array(states), from = new Int16Array(states);
    for (let k = 0; k < states; k++) {
      let best = was[k], at = k;
      for (let j = 0; j < states; j++) if (j !== k) { const v = was[j] - move(j, k, i); if (v > best) { best = v; at = j; } }
      now[k] = best + emit(i, k); from[k] = at;
    }
    was = now; back.push(from);
  }
  if (stop) was = was.map((v, k) => v + stop(k));
  let k = was.indexOf(Math.max(...was)); const path = [k];
  for (let i = back.length - 1; i >= 0; i--) { k = back[i][k]; path.unshift(k); }
  return path;
}

// ── Chords ────────────────────────────────────────────────────────────────
// [name after the root, notes above the root, which of them must be there]
const KINDS = [['', [0, 4, 7]], ['m', [0, 3, 7]], ['°', [0, 3, 6]], ['+', [0, 4, 8]], ['7', [0, 4, 7, 10]], ['maj7', [0, 4, 7, 11]], ['m7', [0, 3, 7, 10]], ['ø7', [0, 3, 6, 10]], ['°7', [0, 3, 6, 9]]];
const COST = [0, 0, 0.12, 0.22, 0.03, 0.12, 0.08, 0.08, 0.05], UNCLEAR = KINDS.length * 12;
// Chords that are often borrowed from another key (dominants, and the diminished seventh that acts as one); the rest must belong.
const BORROWED = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export function findChords(model, slices, keys) {
  const n = slices.length, keyAt = new Array(n); keys.forEach(k => { for (let i = k.a; i <= k.b; i++) keyAt[i] = k; });
  const emit = (i, c) => {
    const s = slices[i]; if (!s.total) return c === UNCLEAR ? 0.3 : 0;
    if (c === UNCLEAR) return 0.26;
    const root = c % 12, q = (c / 12) | 0, notes = KINDS[q][1]; let v = 0, diatonic = 0;
    const key = keyAt[i], scale = key.minor ? [0, 2, 3, 5, 7, 8, 10, 11] : [0, 2, 4, 5, 7, 9, 11];
    notes.forEach((d, j) => {
      const w = s.w[mod(root + d)]; v += w;
      if (w < 0.02) v -= [0.16, 0.13, q === 2 || q === 3 || q > 6 ? 0.22 : 0.03, 0.2][j];
      if (scale.includes(mod(root + d - key.pc))) diatonic++;
    });
    return 1.7 * v - 0.6 - COST[q] + 0.28 * s.bass[root] + 0.08 * Math.max(s.bass[mod(root + notes[1])], s.bass[mod(root + notes[2])]) + 0.22 * (diatonic / notes.length) - 0.12 - (diatonic < notes.length && !BORROWED[q] ? 0.15 : 0);
  };
  // Any chord may follow any other at the same cost, so only the best one before needs remembering.
  let was = Array.from({ length: UNCLEAR + 1 }, (_, c) => emit(0, c)); const back = [];
  for (let i = 1; i < n; i++) {
    const top = was.indexOf(Math.max(...was)), s = slices[i], price = s.k === 0 ? 0.3 : s.n % 2 === 0 && s.k === s.n / 2 ? 0.4 : 0.52, from = new Int16Array(UNCLEAR + 1);
    was = was.map((v, c) => { const jump = was[top] - price; from[c] = jump > v ? top : c; return Math.max(v, jump) + emit(i, c); }); back.push(from);
  }
  let c = was.indexOf(Math.max(...was)); const path = [c];
  for (let i = n - 2; i >= 0; i--) { c = back[i][c]; path.unshift(c); }
  const out = [];
  path.forEach((c, i) => { const last = out[out.length - 1]; if (last && last.c === c && last.key === keyAt[i]) last.b = i; else out.push({ c, a: i, b: i, key: keyAt[i] }); });
  const chords = out.map(r => {
    const base = { from: slices[r.a].t, to: slices[r.b].end, bar: slices[r.a].bar, key: r.key, name: null };
    if (r.c === UNCLEAR) return base;
    const root = r.c % 12, q = (r.c / 12) | 0, heard = new Float64Array(12), names = {}; let low = null, lowName = null;
    for (let i = r.a; i <= r.b; i++) {
      const s = slices[i]; for (let j = 0; j < 12; j++) { heard[j] += s.w[j]; for (const f in s.names[j] || {}) { (names[j] ||= {})[f] = (names[j][f] || 0) + s.names[j][f]; } }
      if (s.low != null && KINDS[q][1].includes(mod(s.low - root)) && (low == null || s.low < low)) low = s.low;
    }
    // Without its root and third a chord is a guess.
    if (!heard[root] || !heard[mod(root + KINDS[q][1][1])]) return base;
    const said = pc => { const o = names[pc]; return o ? +Object.keys(o).sort((a, b) => o[b] - o[a])[0] : spell(pc); };
    const lowPc = low == null ? root : mod(low);
    const chord = { ...base, root, kind: KINDS[q][0], fifths: said(root), bass: lowPc, said };
    return chord;
  });
  chords.forEach((ch, i) => {
    if (!ch.kind && ch.kind !== '') return;
    // A diminished seventh is the same four notes from any of them: name it from the one that leads on, to the next chord, home or V.
    if (ch.kind === '°7') {
      const next = chords[i + 1], four = [0, 3, 6, 9].map(d => mod(ch.root + d)), lead = [next && next.root != null ? next.root + 11 : -1, ch.key.pc + 11, ch.key.pc + 6].map(n => (n < 0 ? n : mod(n))).find(n => four.includes(n));
      if (lead != null) { ch.root = lead; ch.fifths = ch.said(lead); }
    }
    ch.bassName = ch.bass === ch.root ? null : fifthName(ch.said(ch.bass)); ch.name = fifthName(ch.fifths) + ch.kind; delete ch.said;
  });
  chords.forEach((ch, i) => Object.assign(ch, numeral(ch, chords[i + 1])));
  return chords;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
// Degree of the scale by fifths above the tonic, with the accidental that sets it apart from the scale.
function degree(f, minor) {
  const step = mod(4 * f, 7), usual = minor ? [0, 2, -3, -1, 1, -4, -2][step] : [0, 2, 4, -1, 1, 3, 5][step], a = Math.round((f - usual) / 7);
  return { step, a, sign: a < 0 ? '♭'.repeat(-a) : '♯'.repeat(a) };
}
const isMajor = k => k === '' || k === '7' || k === 'maj7' || k === '+', isDim = k => k[0] === '°' || k[0] === 'ø';
// The Roman numeral in the key of the moment, and what the chord does there: home, away or pull.
function numeral(ch, next) {
  if (!ch.name) return { roman: null, role: null };
  const { key } = ch, far = f => { const x = degree(f, key.minor); return Math.abs(x.a) > 1; };
  // Where the page changes from flats to sharps mid-chord, count the root in the spelling of the key: E major's F♭ is its I.
  const above = ch.fifths - key.fifths, d = degree(!far(above) ? above : !far(above - 12) ? above - 12 : above + 12, key.minor), big = isMajor(ch.kind), tail = { '': '', m: '', '7': '7', m7: '7', maj7: 'maj7' }[ch.kind] ?? ch.kind;
  // The leading-note chord of a minor key is built on its raised seventh; that is normal, so no accidental is shown.
  const lead = key.minor && d.step === 6 && d.a === 1;
  const text = (lead ? '' : d.sign) + (big ? ROMAN[d.step] : ROMAN[d.step].toLowerCase()) + tail;
  const plain = d.a === 0 || lead, dim = isDim(ch.kind);
  const usual = key.minor ? { 0: 'm', 1: 'd', 2: 'M', 3: 'm', 4: 'M', 5: 'M', 6: lead ? 'd' : 'M' } : { 0: 'M', 1: 'm', 2: 'm', 3: 'M', 4: 'M', 5: 'm', 6: 'd' };
  const q = dim ? 'd' : big ? 'M' : 'm', normal = plain && usual[d.step] === q && !(ch.kind === '7' && d.step !== 4 && !(key.minor && d.step === 6 && !lead));
  if (normal || plain && d.step === 4) return { roman: text, role: [0, 2, 5].includes(d.step) ? (d.step === 0 ? 'home' : 'away') : [1, 3].includes(d.step) ? 'away' : key.minor && d.step === 6 && !lead ? 'away' : d.step === 4 && !big ? 'away' : 'pull' };
  // A dominant borrowed from the chord it leads to: V7 of something.
  if (next && next.name && next.key === key && (big && ch.kind !== '+' && ch.kind !== 'maj7' && mod(ch.root - next.root) === 7 || dim && mod(next.root - ch.root) === 1)) {
    const to = degree(next.fifths - key.fifths, key.minor);
    if (to.a === 0 && to.step !== 0) return { roman: (big ? 'V' + tail : 'vii' + ch.kind) + '/' + (isMajor(next.kind) ? ROMAN[to.step] : ROMAN[to.step].toLowerCase()), role: 'pull' };
  }
  return { roman: text, role: dim ? 'pull' : 'colour' };
}

// ── Cadences ──────────────────────────────────────────────────────────────
// How each phrase closes, by its last two chords. Nothing is said unless both are clear and in one key.
export const CADENCES = {
  full: { name: 'Full close', text: 'V to I: it arrives home, like a full stop' },
  half: { name: 'Half close', text: 'it stops on V, like a comma or a question' },
  surprise: { name: 'Surprise close', text: 'V goes somewhere other than home' },
  plagal: { name: 'Plagal close', text: 'IV to I, the “Amen” ending' }
};
export function findCadences(phrases, chords) {
  return phrases.map(f => {
    const last = f.notes[f.notes.length - 1], at = chords.findLastIndex(c => c.from <= last.t + NEAR); if (at < 1) return null;
    let i = at;
    // A last chord that settles under a held note is the real ending.
    while (i + 1 < chords.length && chords[i + 1].from < Math.min(last.end, f.to) - NEAR) i++;
    const end = chords[i], was = chords[i - 1]; if (!end.name || !was.name || was.from < f.from - NEAR) return null;
    const step = c => mod(c.root - end.key.pc), root = c => c.bass === c.root, make = kind => ({ kind, phrase: f.n, t: end.from, bar: end.bar, key: end.key, chords: [was, end] });
    const tonic = step(end) === 0 && isMajor(end.kind) === !end.key.minor && end.kind !== '7', five = c => step(c) === 7 && (c.kind === '' || c.kind === '7');
    if (tonic && root(end) && five(was)) return make('full');
    if (five(end) && end.kind === '' && root(end)) return make('half');
    if (five(was) && root(was) && step(end) === (end.key.minor ? 8 : 9) && isMajor(end.kind) === end.key.minor) return make('surprise');
    if (tonic && root(end) && root(was) && step(was) === 5) return make('plagal');
    return null;
  }).filter(Boolean);
}

// ── Form ──────────────────────────────────────────────────────────────────
const VARIATION = /^(?:var|v\s?\d)/i;
const plain = label => String(label).replace(/[′″‴'’²³\s.]+$/g, '').replace(/^([A-S])\d$/, '$1');
// What one bar holds, for comparing bars: [onset, midi] of every attack, and its length.
function barNotes(model) {
  const out = Array.from({ length: model.count }, () => []);
  model.staves.forEach(st => st.bars.forEach((bar, bi) => bar.events.forEach(ev => {
    if (ev.kind === 'note' && ev.pitches && ev.pitches.length) ev.pitches.forEach(p => out[bi].push([Math.round((ev.abs - model.barStart[bi]) * 24), p.midi + (st.soundingTranspose || 0)]));
  })));
  return out.map(list => new Set(list.map(([t, m]) => t * 1000 + m)));
}
function overlap(a, b, shift) {
  if (!a.size || !b.size || a.size < b.size * 0.6 || b.size < a.size * 0.6) return 0; let same = 0; a.forEach(x => { if (b.has(x + shift)) same++; }); return same / (a.size + b.size - same);
}
// Bars of section k matched, in order, with bars of section j; `shift` semitones apart. Returns pairs [bar in j, bar in k].
function match(notes, j, k, shift) {
  const n = j.b - j.a + 1, m = k.b - k.a + 1, D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1)), W = [];
  for (let x = 1; x <= n; x++) { W[x] = []; for (let y = 1; y <= m; y++) { const o = overlap(notes[j.a + x - 1], notes[k.a + y - 1], shift); W[x][y] = o >= 0.6 ? o : 0; D[x][y] = Math.max(D[x - 1][y], D[x][y - 1], W[x][y] ? D[x - 1][y - 1] + W[x][y] : 0); } }
  const pairs = []; let x = n, y = m;
  while (x && y) { if (D[x][y] === D[x - 1][y]) x--; else if (D[x][y] === D[x][y - 1]) y--; else { pairs.unshift([j.a + x - 1, k.a + y - 1]); x--; y--; } }
  return pairs;
}
// How far a variation keeps the theme's harmony: in each bar, do most of its notes belong to the chord the theme has there?
// Major and minor thirds both count, since a variation may change mode. `turn` lines it up with the wrong bars on purpose,
// to learn how often a match would happen by luck. theme and s: { a, b, tonic, slices, chords }.
function fits(theme, s, turn = 0) {
  const n = theme.b - theme.a + 1, list = [];
  for (let i = 0; i < n; i++) {
    const mine = s.slices.filter(x => x.bar === s.a + i), first = theme.slices.find(y => y.bar === theme.a + (i + turn) % n); let inside = 0, all = 0;
    mine.forEach((x, k) => {
      const t = first.t + (k + 0.5) / mine.length * (first.end - first.t) * first.n, c = theme.chords.find(y => y.from <= t && y.to > t);
      if (!c || !c.name || !x.total) return;
      [0, 3, 4, 7].concat(c.kind.includes('7') ? 10 : []).forEach(d => { inside += x.w[mod(c.root + d + s.tonic - theme.tonic)]; }); all++;
    });
    list.push(all ? inside / all >= 0.55 : null);
  }
  const known = list.filter(x => x != null).length, bars = list.filter(Boolean).length;
  return { list, known, bars, share: known ? bars / known : 0 };
}
export function sectionsOf(model, slices, keys, chords) {
  const raw = (model.score.sections || []).map(s => ({ label: s.label, name: s.name || 'Section ' + s.label, a: barIndexOf(model, s.bar) })).filter(s => s.a >= 0).sort((x, y) => x.a - y.a);
  if (!raw.length) return [];
  if (raw[0].a > 0 && raw[0].a <= 1 && model.pickup) raw[0].a = 0;
  const notes = barNotes(model), end = b => model.barStart[b] + model.staves[0].bars[b].length, attacks = (s) => { let n = 0; for (let b = s.a; b <= s.b; b++) n += new Set(Array.from(notes[b], x => (x / 1000) | 0)).size; return n; };
  const list = raw.map((s, i) => {
    const b = raw[i + 1] ? raw[i + 1].a - 1 : model.count - 1, from = model.barStart[s.a], to = end(Math.max(s.a, b));
    // The key it spends most time in.
    const time = new Map(); keys.forEach(k => { const over = Math.min(k.to, to) - Math.max(k.from, from); if (over > NEAR) { const id = k.name, o = time.get(id) || { k, over: 0 }; o.over += over; time.set(id, o); } });
    const main = [...time.values()].sort((x, y) => y.over - x.over)[0];
    return { ...s, n: i, b: Math.max(s.a, b), from, to, key: main ? main.k : null, tonic: main ? main.k.pc : 0, base: VARIATION.test(s.label) ? 'Var' : plain(s.label) };
  }).filter((s, i, all) => !all[i + 1] || all[i + 1].a > s.a);
  list.forEach((s, i) => { s.n = i; s.pace = attacks(s) / (s.to - s.from); });
  const theme = list.find(s => /^(theme|th|tema)$/i.test(s.label)), variations = theme ? list.filter(s => VARIATION.test(s.label)) : [];
  list.forEach((s, i) => {
    let best = null;
    for (let j = 0; j < i; j++) {
      const o = list[j], shifts = new Set([0, wrap(s.tonic - o.tonic), wrap(s.tonic - o.tonic) + 12, wrap(s.tonic - o.tonic) - 12]);
      shifts.forEach(shift => { const pairs = match(notes, o, s, shift); if (pairs.length && (!best || pairs.length > best.pairs.length)) best = { with: o, pairs, shift }; });
    }
    const bars = s.b - s.a + 1;
    if (best && best.pairs.length / bars >= 0.3 && best.pairs.length >= 2) s.like = { n: best.with.n, bars: best.pairs.length, of: bars, shift: best.shift, pairs: best.pairs };
    if (variations.includes(s)) s.theme = compare({ ...theme, slices, chords }, { ...s, slices, chords });
  });
  // Sections share a colour when the page gives them one letter, or when most of their bars are the same music.
  const groups = {}; let next = 0;
  list.forEach(s => {
    const key = /^\d+$|^[IVX]+$/.test(s.base) ? null : s.base;
    if (key && groups[key] != null) s.hue = groups[key];
    else if (!key && s.like && s.like.bars / s.like.of >= 0.5) s.hue = list[s.like.n].hue;
    else s.hue = next++;
    if (key) groups[key] = s.hue;
  });
  return list;
}
// A variation beside its theme: what stayed and what changed, all of it counted.
export function compare(theme, s) {
  const out = { n: theme.n, facts: [], bars: null }, len = theme.b - theme.a + 1, mine = s.b - s.a + 1, near = x => (x >= 1.75 ? Math.round(x * 2) / 2 : x);
  if (mine >= len) {
    const h = fits(theme, s), luck = [1, 2, 3, 5].filter(t => t < len).map(t => fits(theme, s, t).share), chance = luck.reduce((x, y) => x + y, 0) / (luck.length || 1);
    if (h.known >= Math.max(3, len / 2) && h.share >= 0.6 && h.share >= chance + 0.2) {
      out.bars = h.list; out.facts.push('The theme’s chords still fit ' + (h.bars === h.known ? (h.known === len && mine === len ? 'every bar.' : 'all ' + h.known + ' bars that can be compared.') : h.bars + ' of the ' + h.known + ' bars that can be compared.'));
    }
  }
  if (mine === len) out.facts.push('It is exactly as long as the theme: ' + len + ' bars.');
  const more = s.pace / theme.pace;
  if (more >= 1.2) out.facts.push(more >= 1.75 ? 'About ' + String(near(more)) + ' times as many notes to the beat.' : 'Somewhat more notes to the beat.'); else if (more <= 0.8) out.facts.push('Fewer notes to the beat.');
  if (s.key && theme.key && s.key.minor !== theme.key.minor) out.facts.push('It changes from ' + (theme.key.minor ? 'minor to major' : 'major to minor') + '.');
  return out;
}
// A name for the shape, only where the printed letters settle it.
export function formOf(sections, complete = true) {
  if (sections.length < 2) return null;
  const letters = sections.map(s => s.base), pattern = sections.map(s => s.label).join(' '), core = letters.filter(l => !/^(in|intro|introduction|co|coda|tr|transition)$/i.test(l)).join('');
  const has = re => letters.some(l => re.test(l)), form = (name, text) => ({ pattern, name, text });
  if (!complete) return { pattern, name: null, text: null };
  if (has(/^dev$/i) && has(/^(rec|recap|rc)$/i)) return form('Sonata form', 'Themes are set out, taken apart, then brought back.');
  if (has(/^(theme|th|tema)$/i) && letters.filter(l => l === 'Var').length >= 2 && !letters.includes('B')) return form('Theme and variations', 'One theme, dressed differently each time.');
  if (/^[A-Z]+$/.test(core) && letters.every(l => l.length === 1 || /^(in|intro|introduction|co|coda|tr|transition)$/i.test(l))) {
    const runs = core.replace(/(.)\1+/g, '$1');
    if (/^A(?:[B-Z]A){2,}$/.test(runs) && new Set(runs).size > 2) return form('Rondo', 'The A section keeps returning, with something new between.');
    if (core === 'AABA') return form('A A B A song form', 'A tune twice, a bridge, then the tune again.');
    if (/^ABA$/.test(runs)) return form('Three-part form (A B A)', 'An opening, a contrast, then the opening again.');
    if (/^(AB|AABB)$/.test(core)) return form('Two-part form (A B)', 'Two halves, one after the other.');
  }
  return { pattern, name: null, text: null };
}

// A whole score taken as one section, for a variation printed as a score of its own.
export function wholeOf(model, a) {
  const attacks = barNotes(model).reduce((n, bar) => n + new Set(Array.from(bar, x => (x / 1000) | 0)).size, 0), home = a.keys.reduce((x, y) => (y.to - y.from > x.to - x.from ? y : x));
  return { n: 0, a: 0, b: model.count - 1, key: home, tonic: home.pc, slices: a.slices, chords: a.chords, pace: attacks / (model.barStart[model.count - 1] + model.staves[0].bars[model.count - 1].length) };
}

// The keys alone, which is enough to say whether a phrase has come home.
export function keysOf(model) {
  const slices = beatSlices(model); return slices.some(s => s.total) ? { slices, keys: findKeys(model, slices) } : null;
}
// Steps round the circle of fifths from home: positive is sharper (brighter), negative flatter.
export const stepsFrom = (key, home) => wrap(key.signature - home.signature);

// A key held for four bars, or twelve beats, is somewhere the piece lives for a while, not a place it passes through.
const settled = model => { const all = model.staves[0].bars.map(b => b.length).sort((x, y) => x - y); return Math.min(12, 4 * all[all.length >> 1]); };
export function architectureOf(model, phrases = [], found = keysOf(model)) {
  if (!found) return null;
  const { slices, keys } = found, chords = findChords(model, slices, keys), sections = sectionsOf(model, slices, keys, chords);
  keys.forEach(k => { k.settled = k.to - k.from >= settled(model) - NEAR || keys.length === 1; });
  return { slices, keys, home: keys.find(k => k.home) || keys[0], chords, sections, cadences: findCadences(phrases, chords), form: formOf(sections, model.score.complete !== false && !model.score.excerpt) };
}
