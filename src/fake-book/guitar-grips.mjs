/* Guitar grips and the route through them: CAGED shapes, drop 2, drop 3, and whichever grips fake-book-guitar-voice.js
   finds for the older styles. Pure. A chord is { rootPC, bassPC, type: { suffix, intervals }, start?, dur?, melody? }. */
import { OPEN, holdGrip, changeCost, sounding, span } from './guitar-hand.mjs';

export const pc = n => ((n % 12) + 12) % 12;
const on = f => typeof f === 'number';
export const FORMS = ['C', 'A', 'G', 'E', 'D'];
export const AREAS = [0, 3, 5, 7, 9];                       // where the index finger works: 0 is open position
export const STYLES = {
  smooth: 'Shapes that keep the hand as still as possible.',
  common: 'Notes that two chords share stay where they are.',
  low: 'Shapes near the headstock, with open strings.',
  caged: 'The five shapes C, A, G, E and D, moved up the neck and joined so that your hand stays in one area. Each diagram names its shape.',
  shell: 'Only the root, 3rd and 7th: two or three fingers for any jazz chord.',
  drop2: 'Four notes on four neighboring strings, the modern jazz sound. A bass player covers the root when a 9th or 13th takes its place.',
  drop3: 'A bass note, a skipped string, then three notes on top. Good for playing alone or in a duo.',
};

/* Which notes a chord can't do without, and which go first when fingers run out. */
export function toneOrder(ivs) {
  const has = list => list.find(i => ivs.includes(i));
  const third = has([4, 3]) ?? has([5, 17, 2, 14]), seventh = has([10, 11]) ?? has([9, 21]);
  const altered = ivs.filter(i => [13, 15, 18, 20].includes(i) || ([6, 8].includes(i) && !ivs.includes(7)));
  const must = [...new Set([third, seventh, ...altered])].filter(i => i !== undefined);
  const color = ivs.filter(i => i > 12 && !must.includes(i)).reverse();
  return { must, color, all: [...new Set([...must, ...color, ...ivs.filter(i => i && i !== 7), 0, ...ivs.filter(i => i === 7)])] };
}
const relative = (frets, root) => new Set(sounding(frets).map(n => pc(n - root)));

function grip(frets, extra = 0) {
  const hand = holdGrip(frets);
  return hand && { frets, notes: sounding(frets), hand, position: hand.home || 0, own: hand.cost * .5 + extra };
}

/* ---- CAGED ---- */
/* The form a grip belongs to, from its lowest root: with the rest of the shape above that fret it is E, A or D (root on
   string 6, 5 or 4); reaching back below it, G or C. null when the lowest note isn't the root. */
export function cagedForm(frets, rootPC) {
  const s = frets.findIndex(on);
  if (s < 0 || s > 2 || pc(OPEN[s] + frets[s]) !== rootPC) return null;
  const rest = frets.slice(s + 1).filter(on).map(f => f - frets[s]);
  if (!rest.length) return null;
  const back = rest.filter(d => d < 0).length > rest.filter(d => d > 0).length;
  return s === 0 ? back ? 'G' : 'E' : s === 1 ? back ? 'C' : 'A' : back ? 'E' : 'D';    // F as xx3211 is the top of the E shape
}
const memo = new Map();
const remember = (key, make) => { if (!memo.has(key)) { if (memo.size > 1500) memo.clear(); memo.set(key, make()); } return memo.get(key); };

export function cagedGrips(chord) {
  return remember(['caged', chord.rootPC, chord.bassPC, chord.type.intervals].join('|'), () => {
    const root = chord.rootPC, ivs = chord.type.intervals, order = toneOrder(ivs), found = [];
    const tones = new Set(ivs.map(pc)), low = chord.bassPC ?? root, slash = low !== root;
    const must = order.must.map(pc), plain = new Set([7, 2].filter(t => !must.includes(t)));
    for (const s of [0, 1, 2]) for (let f = pc(low - OPEN[s]); f <= 12; f += 12) for (let from = Math.max(0, f - 3); from <= f; from++) {
      const frets = Array(6).fill(null);
      frets[s] = f;
      (function up(t) {
        if (t === 6) { add(frets.slice(), s, from); return; }
        for (let g = from; g <= from + 3; g++) {
          if (g < 0 || !tones.has(pc(OPEN[t] + g - root))) continue;
          frets[t] = g; up(t + 1);
        }
        frets[t] = null;
        // Only the thinnest string may be left out, or two for a small shape.
        if (t >= 4) add(frets.slice(), s, from);
      })(s + 1);
    }
    function add(frets, s, from) {
      const rel = relative(frets, root), count = frets.filter(on).length;
      if (count < 4 || !must.every(t => rel.has(t))) return;
      const missing = [...tones].filter(t => !rel.has(t));
      if (missing.some(t => !plain.has(t) && !(t === 0 && slash))) return;
      if (from > 0 && frets.includes(0)) return;
      const form = slash ? null : cagedForm(frets, root);
      if (!slash && !form) return;
      // The top of the shape carries its name: a doubled root, and all the strings it normally has.
      const thirds = frets.filter((x, i) => on(x) && [3, 4].includes(pc(OPEN[i] + x - root))).length;
      const g = grip(frets, missing.length * .8 + (6 - s - count) * .6 + Math.max(0, thirds - 1) * .25 + (s === 2 && form === 'E' ? 1.3 : 0));   // the top of an E shape only when the whole one is too hard
      if (g) found.push({ ...g, form });
    }
    return thin(found, g => g.form + ':' + g.position, 2);
  });
}

/* ---- Drop voicings ---- */
/* Four voices, lowest first in close position. A 9th or 13th sends the root to the bass player; a triad doubles its lowest note. */
export function fourVoices(chord) {
  const ivs = chord.type.intervals, { all } = toneOrder(ivs);
  let four = ivs.length > 4 ? all.filter(i => i !== 0 || ivs.length < 5).slice(0, 4) : ivs.slice();
  if (four.length < 4 && ivs.length > 4) four = all.slice(0, 4);
  return [...new Set(four.map(pc))].sort((a, b) => a - b);
}
const SETS = { drop2: [[1, 2, 3, 4], [2, 3, 4, 5]], drop3: [[0, 2, 3, 4], [1, 3, 4, 5]] };
export function dropGrips(chord, kind) {
  return remember([kind, chord.rootPC, chord.type.intervals].join('|'), () => {
    const voices = fourVoices(chord), found = [], n = voices.length;
    for (let inv = 0; inv < n; inv++) {
      const close = [0, 1, 2, 3].map(i => voices[(inv + i) % n] + 12 * Math.floor((inv + i) / n));
      const drop = kind === 'drop2' ? 2 : 1, shape = close.map((v, i) => i === drop ? v - 12 : v).sort((a, b) => a - b);
      for (const strings of SETS[kind]) for (let base = 24; base <= 72; base += 12) {
        const frets = Array(6).fill(null);
        shape.forEach((v, i) => { frets[strings[i]] = v + base + chord.rootPC - OPEN[strings[i]]; });
        if (frets.some(f => f !== null && (f < 0 || f > 14)) || (frets.includes(0) && Math.max(...frets) > 4)) continue;
        const rootless = !voices.includes(0), lowest = pc(shape[0]);
        const g = grip(frets, kind === 'drop3' && !rootless && lowest !== 0 ? .3 : 0);
        if (g) found.push({ ...g, rootless });
      }
    }
    return found;
  });
}
// The best few of each kind, so the route stays quick.
function thin(list, key, keep) {
  const count = {}, seen = new Set();
  return list.sort((a, b) => a.own - b.own).filter(g => {
    const id = g.frets.join(), k = key(g);
    if (seen.has(id)) return false;
    seen.add(id);
    return (count[k] = (count[k] || 0) + 1) <= keep;
  });
}

/* ---- The route ---- */
/* The grips for a style. `GV` is fake-book-guitar-voice.js and `GT` the guitar lesson's theory library: they know the older
   styles' shapes. A shape no hand can hold is left out, unless nothing else is left. */
export function gripsFor(chord, mode, { GV, GT } = {}) {
  let list = [], missed = false;
  if (chord.melody != null && GV) {
    list = GV.melodyCandidates(chord, chord.melody, GT);
    missed = !list.length;
  }
  if (!list.length) list = mode === 'caged' ? cagedGrips(chord) : mode === 'drop2' || mode === 'drop3' ? dropGrips(chord, mode) : [];
  if (!list.length) {
    list = GV ? GV.candidates(chord, ['caged', 'drop2', 'drop3'].includes(mode) ? 'smooth' : mode, GT) : [];
    // The search above favors small shapes, so the full ones every guitarist learns first are added.
    if (mode !== 'shell') list = [...list, ...cagedGrips(chord).map(g => ({ frets: g.frets, notes: g.notes, position: g.position }))];
  }
  const held = list.map(c => {
    if (c.hand) return missed ? { ...c, melodyMissed: true } : c;
    const frets = c.frets.map(f => on(f) ? f : null), g = grip(frets, chord.melody != null && !missed ? c.local || 0 : thinness(frets, chord, mode));
    return g && { ...c, ...g, frets, ...(missed ? { melodyMissed: true } : {}) };
  });
  return held.filter(Boolean);
}
// A shape that sounds thin or gets in its own way: strings muted inside it, few notes, the wrong note underneath, mud down low.
function thinness(frets, chord, mode) {
  const first = frets.findIndex(on), last = frets.findLastIndex(on), notes = sounding(frets), count = notes.length;
  const holes = last - first + 1 - count, low = chord.bassPC ?? chord.rootPC;
  const shell = mode === 'shell';
  const mud = (notes[1] < 52 && notes[1] - notes[0] < 6 ? .8 : 0) + (frets.includes(0) && Math.max(...frets) > 5 ? 1.5 : 0);
  return mud + (shell ? .3 * holes + (pc(notes[0]) === low ? 0 : 1.6) : 1.4 * holes + Math.max(0, 4 - count) + .2 * (5 - last) + (pc(notes[0]) === low ? 0 : 1.6));
}
const shared = (a, b) => a.notes.filter(n => !b.notes.includes(n) && b.notes.some(m => pc(m) === pc(n))).length;
// How far the voices move, counted from the top down.
function voices(a, b) {
  let sum = 0;
  for (let i = 1; i <= Math.min(a.notes.length, b.notes.length); i++) sum += Math.min(7, Math.abs(a.notes.at(-i) - b.notes.at(-i)));
  return sum;
}
export function gripStep(a, b, mode) {
  let cost = changeCost(a, b) + .06 * voices(a, b);
  if (mode === 'common') cost += 1.5 * shared(a, b);
  if (a.shift !== undefined && b.shift !== undefined && a.shift !== b.shift) cost += 8;       // the tune keeps its octave
  return cost;
}
export const areaCost = (g, area) => {
  const home = g.hand.home ?? 1;
  return .05 * area + (area === 0 ? Math.max(0, home - 2) * .9 : Math.max(0, Math.abs(home - area) - 1) * .9 + (g.frets.includes(0) ? 1.5 : 0));
};
/* One grip per chord, chosen as a whole so that every change is as easy as it can be. A chord nothing fits gets null.
   area: 'auto', or the fret to stay near (0 is open position). CAGED always stays in one area; 'auto' tries each. */
export function planGrips(chords, mode, { area = 'auto', GV, GT } = {}) {
  if (!chords.length || mode === 'manual') return [];
  if (mode === 'tab') mode = 'smooth';
  const layers = chords.map(c => gripsFor(c, mode, { GV, GT }));
  if (mode === 'caged' && area === 'auto') {
    return AREAS.map(a => route(layers, mode, a)).reduce((best, r) => r.cost < best.cost ? r : best).grips;
  }
  return route(layers, mode, area).grips;
}
function route(layers, mode, area) {
  const grips = Array(layers.length).fill(null);
  let total = 0, start = 0;
  const open = mode === 'drop2' || mode === 'drop3' ? 3 : 0;                                   // these are shapes to move along the neck
  const own = g => g.own + (open && area !== 0 && g.frets.includes(0) ? open : 0) + (area !== 'auto' ? areaCost(g, area) : Math.max(0, (g.hand.home || 0) - 2) * (mode === 'low' ? .6 : .04));
  while (start < layers.length) {
    if (!layers[start].length) { start++; continue; }
    let costs = layers[start].map(own), end = start + 1;
    const back = [null];
    for (; end < layers.length && layers[end].length; end++) {
      const came = [];
      costs = layers[end].map((g, i) => {
        let low = Infinity;
        layers[end - 1].forEach((h, j) => { const sum = costs[j] + gripStep(h, g, mode); if (sum < low) { low = sum; came[i] = j; } });
        return low + own(g);
      });
      back.push(came);
    }
    let k = costs.indexOf(Math.min(...costs));
    total += costs[k];
    for (let i = end - 1; i >= start; i--) { grips[i] = layers[i][k]; if (i > start) k = back[i - start][k]; }
    start = end;
  }
  return { grips, cost: total };
}
// The hand's work over a route, for comparing one with another.
export function effort(grips) {
  const list = grips.filter(Boolean).map(g => g.hand ? g : { ...g, hand: holdGrip(g.frets) }).filter(g => g.hand);
  let change = 0, shift = 0;
  list.slice(1).forEach((g, i) => { change += changeCost(list[i], g); shift += Math.abs((g.hand.home ?? list[i].hand.home ?? 0) - (list[i].hand.home ?? g.hand.home ?? 0)); });
  const n = Math.max(1, list.length - 1);
  return { change: change / n, shift: shift / n, hold: list.reduce((sum, g) => sum + g.hand.cost, 0) / Math.max(1, list.length), wide: list.filter(g => span(g.frets) > 3).length };
}
