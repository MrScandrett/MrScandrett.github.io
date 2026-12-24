/* Solo guitar: the tune and its chords on one instrument (chord melody). Pure.
   A grip goes under the tune where the chord changes and on each downbeat; between grips the tune is played with whatever
   fingers are free while the rest of the grip rings, or the hand lets go and moves. One route is planned through the whole
   tune, so the string and finger of every melody note already allow for the grip that comes next. */
import { OPEN, holdGrip, changeCost, spareFinger, sounding } from './guitar-hand.mjs';
import { areaCost, pc, toneOrder } from './guitar-grips.mjs';

const EPS = 1e-6, LAST = 15;
const on = f => typeof f === 'number';
const WRITTEN = 12;                                          // guitar music is written an octave above its sound

/* Every way worth trying to put `top` (sounding pitch) over a chord: { frets, hand, top: string index, own }. */
const memo = new Map();
export function gripsUnder(chord, top, size = 4) {
  const key = [chord.rootPC, chord.bassPC, chord.type.intervals, top, size].join('|');
  if (!memo.has(key)) { if (memo.size > 3000) memo.clear(); memo.set(key, search(chord, top, size)); }
  return memo.get(key);
}
function search(chord, top, size) {
  const root = chord.rootPC, ivs = chord.type.intervals, low = chord.bassPC ?? root;
  const tones = new Set([...ivs.map(i => pc(root + i)), low]), { must } = toneOrder(ivs), [third, ...rest] = must.map(i => pc(root + i));
  const found = new Map();
  for (let s = 5; s >= 1; s--) {
    const f = top - OPEN[s];
    if (f < 0 || f > LAST) continue;
    const frets = Array(6).fill(null);
    frets[s] = f;
    for (let from = f ? Math.max(1, f - 3) : 1; from <= (f || 4); from++) (function down(t, last, count, holes) {
      if (count === 5 || t < 0) { add(frets, s); return; }
      add(frets, s);
      if (holes < 2) { frets[t] = null; down(t - 1, last, count, holes + 1); }
      for (const g of from <= 4 ? [0, from, from + 1, from + 2, from + 3] : [from, from + 1, from + 2, from + 3]) {
        const n = OPEN[t] + g;
        if (n >= last || !tones.has(pc(n))) continue;
        frets[t] = g; down(t - 1, n, count + 1, holes); frets[t] = null;
      }
    })(s - 1, top, 1, 0);
  }
  function add(frets, s) {
    const id = frets.map(f => on(f) ? f : 'x').join();
    if (found.has(id)) return;
    found.set(id, null);
    const notes = sounding(frets), count = notes.length, first = frets.findIndex(on), holes = s - first + 1 - count;
    if (count > 4 && holes) return;                            // a thumb and three fingers pluck four strings; five are strummed
    const have = new Set(notes.map(pc)), bass = pc(notes[0]);
    if (have.size < count - 1) return;
    let own = [3.6, 1.9, 0, 0, 0][count - 1] + .3 * Math.abs(count - size) + .15 * holes + [0, 1.4, .8, .4, .1, 0][s];
    own += have.has(third) ? 0 : 1.5;
    own += rest.filter(t => !have.has(t)).length * 1.5;
    own += count === 1 ? 0 : bass === low ? 0 : chord.bassPC != null ? 1.4 : bass === pc(root + 7) ? .8 : 1.4;
    own += count - have.size ? .3 : 0;
    if (notes.at(-1) - notes.at(-2) === 1) own += .8;          // a half step under the tune
    if (notes[1] < 52 && notes[1] - notes[0] < 6) own += .8;   // mud
    if (frets.includes(0) && Math.max(...frets) > 5) own += .8;
    if (own > 6) return;
    const hand = holdGrip(frets);
    if (hand) found.set(id, { frets: frets.slice(), hand, top: s, own: own + hand.cost * .5 });
  }
  const homes = {};
  return [...found.values()].filter(Boolean).sort((a, b) => a.own - b.own)
    .filter(g => (homes[g.hand.home] = (homes[g.hand.home] || 0) + 1) <= 5).slice(0, 26);
}

// One note alone, with each finger that could take it.
const single = new Map();
export function singles(midi) {
  if (!single.has(midi)) single.set(midi, OPEN.flatMap((open, s) => {
    const f = midi - open;
    if (f < 0 || f > LAST + 2) return [];
    return (f ? [1, 2, 3, 4] : [0]).filter(k => f - k + 1 >= 1 || !f).map(k => {
      const frets = Array(6).fill(null), fingers = Array(6).fill(null);
      frets[s] = f; fingers[s] = k;
      return { frets, top: s, own: [1.5, 1, .5, .2, 0, 0][s] + (k === 4 ? .1 : 0) + Math.max(0, f - 12) * .1, hand: { fingers, barres: [], home: f ? f - k + 1 : null, cost: 0 } };
    });
  }));
  return single.get(midi);
}
// The part of a grip that can go on ringing once its melody note moves on.
const without = new WeakMap();
function heldPart(g) {
  if (!without.has(g)) {
    const frets = g.frets.slice(), fingers = g.hand.fingers.slice();
    if (g.hasTop !== false) { frets[g.top] = null; fingers[g.top] = null; }
    without.set(g, { frets, hand: { ...g.hand, fingers } });
  }
  return without.get(g);
}

/* Octaves (in semitones) to move the written tune so it lies on the upper strings with room for chords underneath. */
export function soloShift(melody) {
  let best = 0, low = Infinity;
  for (let k = -36; melody.length && k <= 36; k += 12) {
    const cost = melody.reduce((sum, n) => {
      const m = n.midi + k - WRITTEN;
      return sum + Math.max(0, 58 - m) * .5 + Math.max(0, m - 70) * .4 + (m < 40 || m > 81 ? 20 : 0);
    }, 0) + Math.abs(k) * .001;
    if (cost < low) { low = cost; best = k; }
  }
  return best;
}

/* melody: [{ start, mel (written pitch), dur }], chords: [{ start, dur, rootPC, bassPC, type }], bars: downbeats, in beats.
   Returns onsets for the tab: { start, mel, ms, extra, grip: [[string, fret]…], fingers: { string: finger }, hold }.
   `hold` is when the hand lets go of what was struck.
   `under(chord, top, size)` offers the grips for a note; guitar-greats.mjs passes its own. */
export function arrangeSolo({ melody, chords, bars = [], position = 'auto', pulse = 1, under = gripsUnder }) {
  const area = position === 'auto' || position == null ? 'auto' : Number(position), near = g => area === 'auto' ? Math.max(0, (g.hand.home || 0) - 3) * .07 : areaCost(g, area);
  const chordAt = b => chords.find(c => b >= c.start - EPS && b < c.start + c.dur - EPS) || null;
  const noteAt = b => melody.find(n => Math.abs(n.start - b) < EPS) || null;
  const lasting = b => melody.find(n => n.start < b - EPS && n.start + (n.dur ?? 0) > b + EPS) || null;
  const times = new Map();
  const add = (start, struck) => { const k = start.toFixed(3); times.set(k, { start, struck: struck || !!times.get(k)?.struck }); };
  melody.forEach(n => add(n.start, false));
  chords.forEach(c => add(c.start, true));
  bars.forEach(b => { if (chordAt(b)) add(b, true); });
  const slots = [...times.values()].sort((a, b) => a.start - b.start).map(t => {
    const chord = chordAt(t.start), note = noteAt(t.start), held = note ? null : lasting(t.start);
    return { ...t, chord, note, held };
  }).filter(t => t.note || t.chord);
  slots.forEach((t, i) => { t.gap = i ? t.start - slots[i - 1].start : 4; t.next = i + 1 < slots.length ? slots[i + 1].start - t.start : 4; });

  // States: a grip just struck, a melody note over a grip still held, or a melody note by itself.
  let layer = [{ cost: 0, shape: null, back: null }];
  for (const t of slots) {
    const hurry = t.gap >= 1 ? 1 : t.gap >= .5 ? 1.4 : 1.9, next = [];
    const step = shape => {
      let low = Infinity, back = null;
      for (const from of layer) {
        let cost = from.cost + (from.shape ? changeCost(from.shape, shape) * hurry : 0);
        // A note that is still sounding has to stay under its finger.
        if (t.held && from.shape && shape.frets[from.shape.top] !== from.shape.frets[from.shape.top]) cost += 2;
        if (cost < low) { low = cost; back = from; }
      }
      return { low, back };
    };
    const midi = (t.note || t.held)?.mel;
    if (t.struck && t.chord) {
      const size = t.next >= 1 ? 4 : 3;
      let grips;
      if (midi !== undefined) grips = under(t.chord, midi - WRITTEN, size);
      else {
        // Nothing sounding above: a plain grip in the range the tune comes back in.
        const after = melody.find(n => n.start > t.start), around = after ? after.mel - WRITTEN : 64;
        const tones = (under === gripsUnder ? t.chord.type.intervals : t.chord.jazz?.rootless ?? t.chord.type.intervals).map(i => pc(t.chord.rootPC + i));
        grips = [];
        for (let m = Math.min(67, around); m > Math.min(67, around) - 8; m--) if (tones.includes(pc(m))) grips.push(...under(t.chord, m, size).slice(0, 10).map(g => ({ ...g, hasTop: false })));
      }
      for (const g of grips) { const { low, back } = step(g); next.push({ cost: low + g.own + near(g), shape: g, grip: g, back, t }); }
    }
    if (t.note && !(t.struck && next.length)) {
      for (const from of layer) {
        if (!from.grip) continue;
        const part = heldPart(from.grip), top = Math.max(-1, ...sounding(part.frets));
        if (top < 0) continue;
        for (let s = 1; s < 6; s++) {
          const f = midi - WRITTEN - OPEN[s];
          if (f < 0 || f > LAST || on(part.frets[s])) continue;
          const finger = spareFinger(part, s, f);
          if (finger < 0) continue;
          const frets = part.frets.slice(), fingers = part.hand.fingers.slice();
          frets[s] = f; fingers[s] = finger;
          const shape = { frets, top: s, hand: { ...part.hand, fingers } };
          const reach = f && part.hand.home ? .15 * Math.abs(f - part.hand.home + 1 - finger) : 0;
          next.push({ cost: from.cost + .1 + reach + (midi - WRITTEN < top ? .5 : 0) + (finger === 4 ? .05 : 0), shape, grip: from.grip, back: from, t, over: true });
        }
      }
      const left = remaining(t.start), alone = [];
      for (const g of singles(midi - WRITTEN)) {
        const { low, back } = step(g);
        alone.push({ cost: low + g.own + near(g) + (back.grip ? .3 + .3 * Math.min(4, left) : 0), shape: g, grip: null, back, t });
      }
      next.push(...alone.sort((a, b) => a.cost - b.cost).slice(0, 10));
    }
    if (next.length) layer = next.sort((a, b) => a.cost - b.cost).slice(0, 48);
    else t.skipped = true;                                    // off the neck
  }
  function remaining(start) { const s = slots.find(x => x.struck && x.start > start + EPS); return s ? s.start - start : 2; }

  const path = [];
  for (let p = layer.reduce((a, b) => b.cost < a.cost ? b : a); p.back; p = p.back) path.unshift(p);
  const last = Math.max(0, ...chords.map(c => c.start + c.dur), ...melody.map(n => n.start + (n.dur || 0)));
  const events = [];
  path.forEach((p, i) => {
    let end = i + 1;
    while (end < path.length && path[end].over) end++;
    const until = end < path.length ? path[end].t.start : last, { frets, hand, top } = p.shape;
    const strings = p.over || !p.grip ? [top] : frets.flatMap((f, s) => on(f) && !(p.t.held && s === top) ? [s] : []);
    if (!strings.length) return;
    events.push({ ...event(p.t.start, p.t.note ? p.t.note.mel : null, strings, frets, hand, until), ...(p.grip && !p.over && p.shape.idea ? { idea: p.shape.idea } : {}) });
    // A long note over a grip: the inner strings answer on the next strong beat, with nothing to move.
    if (p.grip && !p.over && pulse) {
      const stop = i + 1 < path.length ? path[i + 1].t.start : until, at = p.t.start + pulse;
      const inner = strings.filter(s => s !== Math.min(...strings) && !(p.grip.hasTop !== false && s === top));
      if (inner.length && at < stop - .5 + EPS && stop - at >= Math.min(1, pulse) - EPS) events.push(event(at, null, inner, frets, hand, until));
    }
  });
  return events;
}
export function event(start, mel, strings, frets, hand, hold) {
  const notes = strings.map(s => ({ s, m: OPEN[s] + frets[s] + WRITTEN })).sort((a, b) => a.m - b.m).map(x => x.m);
  const under = notes.filter(m => m !== mel);
  return {
    start, mel, hold, free: mel === null, ms: mel === null ? under.slice(0, 1) : [mel, ...under.slice(0, under.length > 1 || under[0] < 64 ? 1 : 0)],
    extra: mel === null ? under.slice(1) : under.slice(under.length > 1 || under[0] < 64 ? 1 : 0),
    grip: strings.map(s => [6 - s, frets[s]]).sort((a, b) => a[0] - b[0]),
    fingers: Object.fromEntries(strings.map(s => [6 - s, hand.fingers[s]])),
  };
}
