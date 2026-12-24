// A tune for two hands (pure): block chords, two-hand ballad, stride and Bill Evans's trio style. See "Fake Book: piano arrangements" in .claude/rules/fake-book.md.
//
// arrangePiano() returns what each hand does, in concert pitch, as MIDI numbers, lowest first:
//   byNote   Map(tune event → notes played with it, the tune last): drawn as one chord on the tune's stem
//   inner    [{ start, dur, ci, notes }]: right-hand notes with a rhythm of their own, under the tune
//   left     [{ start, dur, ci, notes }]: the left-hand staff
//   attacks  everything but the tune, for playback: [{ start, end, ci, hand, notes }]
//   voicings the notes that open each chord, for the chord explorer
//   solo     true when the left hand is the bass, so the band's bass player rests
// The tune itself is never changed, and nothing is ever played above it.
import { NAT, mod } from './pitches.mjs';
import { Q } from './chords.mjs';
import { at, rootPc, colors, enrich, rootlessForms } from './piano-styles.mjs';
import { clearLowIntervals, tendencies, transition, cheapest, voiceChords } from './voicing.mjs';

const EPS = 1e-6;
export const HAND = 12;                                  // an octave: the widest stretch asked of either hand
const bassPc = c => c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : rootPc(c);
const pool = c => [...new Set(Q[c.q].iv.map(n => mod(rootPc(c) + n, 12)))];
// What makes a chord itself: the 3rd (or the 4th standing in for it), the 7th or 6th, and any altered or added tone it names.
function essentials(c) {
  const root = rootPc(c), third = at(c, 3) ?? at(c, 4) ?? at(c, 2), top = at(c, 7) ?? at(c, 6), out = new Map();
  if (third !== null) out.set(mod(root + third, 12), 6);
  if (top !== null) out.set(mod(root + top, 12), 4);
  Q[c.q].iv.forEach((n, i) => {
    const altered = (Q[c.q].lo[i] === 4 && n !== 7) || n > 12;
    if (altered && !out.has(mod(root + n, 12))) out.set(mod(root + n, 12), 3);
  });
  return out;
}
const missing = (c, notes) => [...essentials(c)].reduce((sum, [pc, cost]) => sum + (notes.some(n => mod(n, 12) === pc) ? 0 : cost), 0);

// Every set of `sizes` notes from these pitch classes between lo and hi that one hand can hold.
function grips(pcs, lo, hi, sizes, span = HAND) {
  const notes = [], out = [];
  for (let n = lo; n <= hi; n++) if (pcs.includes(mod(n, 12))) notes.push(n);
  (function add(from, grip) {
    if (sizes.includes(grip.length)) out.push(grip);
    if (grip.length >= Math.max(...sizes)) return;
    for (let i = from; i < notes.length; i++) {
      if (grip.length && notes[i] - grip[0] > span) break;
      if (!grip.some(n => mod(n - notes[i], 12) === 0)) add(i + 1, [...grip, notes[i]]);
    }
  })(0, []);
  return out;
}
const overlap = (a, b) => Math.min(a.start + a.dur, b.start + b.dur) - Math.max(a.start, b.start);
const under = (tune, start, end) => tune.filter(e => e.start < end - EPS && e.start + e.dur > start + EPS);
// Lead each hand by the smallest total movement. Layers: [{ ci, options: [{ notes, own }] }]. The dozen best shapes for
// each spot are plenty, and keep a long stride tune quick to plan.
function lead(chords, layers, weight = 1) {
  if (!layers.length) return [];
  return cheapest(layers.map(l => l.options.sort((a, b) => a.own - b.own).slice(0, 12)), (p, i) => {
    const tends = layers[p].ci === layers[i].ci ? [] : tendencies(chords[layers[p].ci], chords[layers[i].ci]);
    return (a, b) => transition('smooth', tends, a.notes, b.notes) * weight * (i ? 1 : .5);
  }).map(v => v.notes);
}
const barsOf = ({ M, bars, pickup = 0, scoreBars }) => scoreBars ? scoreBars.filter(b => b.bar > 0).map(b => ({ start: b.start, len: b.len }))
  : Array.from({ length: bars }, (_, i) => ({ start: i * M, len: M }));
const chordIndex = (chords, t) => { let ci = -1; chords.forEach((c, i) => { if (c.start <= t + EPS && c.start + c.dur > t + EPS) ci = i; }); return ci; };

/* ---------------------------------------------------------------- block chords */
// The chord a tune note belongs to: the one it sounds against longest, so a note pushed ahead of the beat takes the chord it leans into.
function ruling(chords, e) {
  let best = -1, most = EPS;
  chords.forEach((c, ci) => { const o = overlap(c, e); if (o > most) { most = o; best = ci; } });
  return best;
}
function crossed(chords, e, beat) { return chords.filter(c => overlap(c, e) >= beat - EPS).length > 1; }
function blockGrip(c, e, next, ctx, force) {
  const top = e.p.midi, pc = mod(top - rootPc(c), 12), named = pool(c);
  if (e.dur < .5 - EPS && !force) return { notes: [] };
  const inChord = named.includes(mod(top, 12)), color = [2, 9, pc === 5 && at(c, 3) === 3 ? 5 : 9].includes(pc);
  const steps = next && Math.abs(next.p.midi - top) <= 2 && next.p.midi !== top;
  if (!inChord && !color && e.dur <= ctx.beat / 2 + EPS && steps && clearLowIntervals([top - 12, top - 9, top - 6, top - 3])) return { notes: [top - 9, top - 6, top - 3], passing: true };
  let pcs = named;
  // A major 7th a half step under the tune's root grinds, so the 6th takes its place.
  const swap = pc === 0 && at(c, 7) === 11;
  if (swap) pcs = [...pcs.filter(n => n !== mod(rootPc(c) + 11, 12)), mod(rootPc(c) + 9, 12)];
  const full = Math.min(3, pcs.filter(n => n !== mod(top, 12)).length);
  let best = [], least = Infinity;
  for (const notes of grips(pcs.filter(n => n !== mod(top, 12)), Math.max(50, top - 11), top - 2, [1, 2, 3])) {
    if (!clearLowIntervals(top >= 48 ? [top - 12, ...notes, top] : [...notes, top])) continue;
    const all = [...notes, top], gaps = all.slice(1).map((n, i) => n - all[i]);
    const cost = missing(c, swap ? [...all, top - 1] : all) + (full - notes.length) * 2 + gaps.reduce((s, g) => s + Math.max(0, g - 5) * .5 + (g === 1 ? 1 : 0), 0);
    if (cost < least) { least = cost; best = notes; }
  }
  return { notes: best };
}
function block(chords, tune, ctx) {
  const byNote = new Map(), inner = [], left = [], passing = new Set();
  tune.forEach((e, i) => {
    const ci = ruling(chords, e), low = e.p.midi - 12;
    if (low >= 36) left.push({ start: e.start, dur: e.dur, ci, notes: [low] });
    if (ci < 0) return;
    if (crossed(chords, e, ctx.beat)) {
      chords.forEach((c, k) => {
        const start = Math.max(c.start, e.start), end = Math.min(c.start + c.dur, e.start + e.dur);
        const { notes } = end - start > .5 - EPS ? blockGrip(c, { ...e, dur: end - start }, null, ctx) : { notes: [] };
        if (notes.length) inner.push({ start, dur: end - start, ci: k, notes });
      });
      return;
    }
    const grip = blockGrip(chords[ci], e, tune[i + 1], ctx);
    if (grip.passing) passing.add(e);
    byNote.set(e, [...grip.notes, e.p.midi]);
  });
  // Every chord is heard at least once: on its longest note if they are all quick, by itself if the tune rests through it.
  chords.forEach((c, ci) => {
    const mine = tune.filter(e => ruling(chords, e) === ci);
    if (mine.some(e => !byNote.has(e) || byNote.get(e).length > 1) || inner.some(h => h.ci === ci)) return;
    if (mine.length) {
      const e = mine.reduce((a, b) => (b.dur > a.dur + EPS ? b : a));
      byNote.set(e, [...blockGrip(c, e, null, ctx, true).notes, e.p.midi]);
    } else if (!under(tune, c.start, c.start + c.dur).length) inner.push({ start: c.start, dur: c.dur, ci, notes: ctx.spare()[ci] });
  });
  inner.sort((a, b) => a.start - b.start);
  return { byNote, inner, left, passing };
}

/* ---------------------------------------------------------------- two-hand ballad */
// One left-hand shape per chord, struck again at each bar line: the bass note with a 5th, 7th or octave over it.
function balladLeft(chords, tune, bars) {
  const hits = [];
  chords.forEach((c, ci) => {
    const cuts = [c.start, ...bars.map(b => b.start).filter(t => t > c.start + EPS && t < c.start + c.dur - EPS)];
    cuts.forEach((start, k) => hits.push({ ci, start, dur: (cuts[k + 1] ?? c.start + c.dur) - start }));
  });
  const layers = hits.map(h => {
    const c = chords[h.ci], over = under(tune, h.start, h.start + h.dur).map(e => e.p.midi), low = Math.min(...over, 99), options = [];
    const seventh = at(c, 7) ?? at(c, 6), room = low >= 62 && Math.max(...over, 0) - low <= 4;   // else the right hand can't fill in much
    for (let b = 33; b <= 53; b++) {
      if (mod(b, 12) !== bassPc(c)) continue;
      const above = grips(pool(c), b + (b < 48 ? 5 : 3), b + HAND, [0, 1, 2]);
      above.push([b + 12]);
      for (const more of above) {
        const notes = [b, ...more];
        if (!clearLowIntervals(notes) || notes.at(-1) >= low - 2 || (more[0] - b < 7 && b < 41)) continue;
        const has7 = seventh !== null && more.some(n => mod(n - rootPc(c) - seventh, 12) === 0);
        const shape = !more.length ? 5 : more.length === 2 ? (room ? 2 : -missing(c, []) / 4) : more[0] === b + 12 ? 2 : has7 ? 0 : mod(more[0] - rootPc(c), 12) === at(c, 5) ? .3 : 1.5;
        options.push({ notes, own: shape + (room ? 0 : missing(c, notes) * .4) + Math.abs(b - 42) * .1 });
      }
    }
    // A tune this low leaves no room for a shape, so the bass note stands alone.
    if (!options.length) { let b = 33 + mod(bassPc(c) - 33, 12); if (b >= low - 2) b -= 12; options.push({ notes: [b], own: 0 }); }
    return { ci: h.ci, options };
  });
  const led = lead(chords, layers, .4);                    // a bass line may leap; which notes it holds matters more
  return hits.map((h, i) => ({ ...h, notes: led[i] }));
}
// The rest of the chord, in the right hand under the tune, held until the chord changes or the tune needs the hand back.
function balladInner(chords, tune, left, beat) {
  const spots = [];
  for (const h of left) {
    const c = chords[h.ci], end = h.start + h.dur, floor = Math.max(50, h.notes.at(-1) + 1);
    let from = h.start;
    while (from < end - EPS) {
      const cuts = [...new Set(under(tune, from, end).flatMap(e => [e.start, e.start + e.dur]).filter(t => t > from + EPS && t < end - EPS)), end].sort((a, b) => a - b);
      let options = [], until = cuts[0], least = Infinity;
      // Hold as long as the hand can, but not at the price of the chord's 3rd, 7th or altered tone.
      for (const cut of cuts.slice().reverse()) {
        if (cut - from < Math.min(beat, end - from) - EPS) break;
        const over = under(tune, from, cut).map(e => e.p.midi), hi = Math.min(...over, 74) - 2, lo = Math.max(floor, over.length ? Math.max(...over) - HAND : 55);
        const found = grips(pool(c), lo, hi, [1, 2, 3], over.length ? HAND : 10).filter(n => clearLowIntervals([...h.notes, ...n])).map(notes => {
          const all = [...h.notes, ...notes, ...under(tune, from, from + EPS * 2).map(e => e.p.midi)];
          const rubs = notes.some(n => over.some(m => mod(m - n, 12) === 1 && m - n > 12)) || notes.some(n => h.notes.some(b => n - b > 12 && mod(n - b, 12) === 1));
          return { notes, lost: missing(c, all), own: missing(c, all) * 2 + [0, 1.5, 0, .4][notes.length] + (rubs ? 2 : 0) + notes.filter(n => mod(n - bassPc(c), 12) === 0).length * .8 };
        });
        const lost = Math.min(...found.map(f => f.lost));
        if (lost < least) { least = lost; options = found; until = cut; }
      }
      if (options.length) spots.push({ ci: h.ci, start: from, dur: until - from, options });
      // Start the hand again only on a beat, never on a stray offbeat.
      from = until;
      if (from < end - EPS && Math.abs((from - h.start) / beat - Math.round((from - h.start) / beat)) > EPS) from = Math.min(end, h.start + Math.ceil((from - h.start) / beat - EPS) * beat);
    }
  }
  const led = lead(chords, spots, .35);                    // measured on the library: fuller chords for no more movement
  return spots.map(({ ci, start, dur }, i) => ({ ci, start, dur, notes: led[i] }));
}

/* ---------------------------------------------------------------- stride */
export const LEAP = 27;                                   // from the low note up to the bottom of the next chord
function strideLeft(chords, tune, bars, beat, M) {
  const hits = [], low = k => (M === 3 && beat === 1 ? k % 3 : k % 2) === 0;
  for (const b of bars) for (let k = 0; k * beat < b.len - EPS; k++) {
    const start = b.start + k * beat, ci = chordIndex(chords, start);
    if (ci >= 0) hits.push({ ci, start, dur: Math.min(beat, b.len - k * beat), low: low(k), first: k === 0 });
  }
  // A chord that comes and goes between beats still gets its turn.
  chords.forEach((c, ci) => {
    if (hits.some(h => h.ci === ci)) return;
    const before = hits.filter(h => h.start < c.start).at(-1);
    if (before) before.dur = Math.min(before.dur, c.start - before.start);
    hits.push({ ci, start: c.start, dur: Math.min(c.dur, beat), low: false });
  });
  hits.sort((a, b) => a.start - b.start);
  hits.forEach((h, i) => {
    if (hits[i + 1]) h.dur = Math.min(h.dur, hits[i + 1].start - h.start);
    // A chord with a single beat to itself is played whole; a lone bass note would leave its quality unheard.
    if (h.low && hits[i - 1]?.ci !== h.ci && hits[i + 1]?.ci !== h.ci) h.low = false;
  });
  let last = 38;
  const near = pc => { let best = 0; for (let n = 31; n <= 43; n++) if (mod(n, 12) === pc && (!best || Math.abs(n - last) < Math.abs(best - last))) best = n; return last = best; };
  const mids = [];
  hits.forEach((h, i) => {
    const c = chords[h.ci], heard = i && hits[i - 1].ci === h.ci;
    if (h.low) {
      const fifth = heard && !h.first && !c.bass ? at(c, 5) : null;
      h.notes = [near(fifth === null ? bassPc(c) : mod(rootPc(c) + fifth, 12))];
      return;
    }
    const over = Math.min(...under(tune, h.start, h.start + h.dur).map(e => e.p.midi), 72), pcs = pool(c), size = Math.min(3, pcs.length);
    const bass = hits.slice(0, i).filter(x => x.low).at(-1)?.notes[0];
    const options = grips(pcs, 48, 67, size === 3 ? [3, 4] : [size]).filter(clearLowIntervals).filter(n => bass === undefined || n[0] - bass <= LEAP).map(notes => ({
      notes, own: missing(c, notes) * 1.5 + Math.abs(notes[0] - 53) * .1 + (notes.length === 4 ? .6 : 0) + Math.max(0, notes.at(-1) - over + 1) * .7
        + (heard || notes.some(n => mod(n, 12) === bassPc(c)) ? 0 : 3)
    }));
    h.mid = mids.length;
    mids.push({ ci: h.ci, options });
  });
  const led = lead(chords, mids);
  hits.forEach(h => { if (h.mid !== undefined) h.notes = led[h.mid]; });
  return hits.map(({ ci, start, dur, notes, low }) => ({ ci, start, dur, notes, low }));
}
// On notes long enough to ring, the right hand adds one chord tone a 3rd to an octave under the tune.
function duet(chords, tune, left, beat) {
  const byNote = new Map();
  for (const e of tune) {
    const top = e.p.midi, sounding = chords.filter(c => overlap(c, e) > EPS), floor = Math.max(52, ...left.filter(h => !h.low && overlap(h, e) > EPS).map(h => h.notes.at(-1))) + 1;
    let best = null, least = Infinity;
    if (e.dur >= beat - EPS && sounding.length) for (let n = Math.max(floor, top - HAND); n <= top - 3; n++) {
      if (!sounding.every(c => pool(c).includes(mod(n, 12)))) continue;
      const gap = top - n, cost = ({ 3: 0, 4: 0, 8: 0, 9: 0, 5: 2, 7: 2.5, 6: 2, 10: 1.5, 12: 1 })[gap] ?? 9;
      if (cost < Math.min(least, 9)) { least = cost; best = n; }
    }
    byNote.set(e, best === null ? [top] : [best, top]);
  }
  return byNote;
}

/* ---------------------------------------------------------------- Bill Evans, with a bass player */
// Left hand: rootless chords in the middle of the keyboard, the 3rd or 7th on the bottom, led by small steps. Right hand: the
// tune, with a chord tone or two under notes long enough to ring. Where a dominant leads home, the left hand keeps only the
// 3rd and 7th and the right hand puts a plain triad on top, which brings in the altered notes.
function evans(chords, tune, bars, beat, key) {
  const about = i => ({ key, next: chords[i + 1], over: under(tune, chords[i].start, chords[i].start + chords[i].dur) });
  const rich = chords.map((c, i) => enrich(c, about(i))), byNote = new Map(tune.map(e => [e, [e.p.midi]])), hits = [];
  rich.forEach((c, ci) => {
    const cuts = [c.start, ...bars.map(b => b.start).filter(t => t > c.start + EPS && t < c.start + c.dur - EPS)];
    cuts.forEach((start, k) => hits.push({ ci, start, dur: (cuts[k + 1] ?? c.start + c.dur) - start, first: k === 0 }));
  });
  const shell = c => [at(c, 3) ?? at(c, 4) ?? at(c, 2) ?? at(c, 11), at(c, 7) ?? at(c, 6)].filter(n => n !== null).map(n => mod(rootPc(c) + n, 12));
  const place = (pcs, low, high) => { const out = []; for (let b = 48; b <= 62; b++) if (pcs.includes(mod(b, 12))) { const notes = pcs.map(p => b + mod(p - b, 12)).sort((x, y) => x - y); if (notes.at(-1) < high && notes[0] >= low && clearLowIntervals(notes)) out.push(notes); } return out; };
  const layers = hits.map(h => {
    const c = rich[h.ci], root = rootPc(c), next = rich[h.ci + 1], over = under(tune, h.start, h.start + h.dur), roof = Math.min(...over.map(e => e.p.midi), 76) - 1, options = [];
    const add = (pcs, own) => place([...new Set(pcs)], 48, roof).forEach(notes => options.push({ notes, own: own + Math.max(0, 52 - notes[0]) * .5 + Math.max(0, notes[0] - 58) * .3 }));
    const e = tune.find(x => Math.abs(x.start - h.start) < EPS);
    if (e && e.dur >= beat - EPS && e.dur <= h.dur + EPS && next && at(c, 3) === 4 && at(c, 7) === 10 && at(c, 5) === 7 && Q[c.q].iv.length === 4 && mod(root - rootPc(next), 12) === 7) {
      const top = e.p.midi, triads = (at(next, 3) === 3 ? [8] : [9, 2]).map(n => [0, 4, 7].map(x => mod(root + n + x, 12)));
      for (const triad of triads) {
        if (!triad.includes(mod(top, 12)) || h.up) continue;
        const notes = triad.map(p => top - mod(top - p, 12)).sort((x, y) => x - y), lefts = place(shell(c), 48, notes[0]);
        if (!lefts.length) continue;
        h.up = notes; byNote.set(e, notes);
        lefts.forEach(n => options.push({ notes: n, own: Math.max(0, 52 - n[0]) * .5 }));
      }
      if (h.up) return { ci: h.ci, options };
    }
    const forms = rootlessForms(c, about(h.ci)) || [pool(c)];
    forms.forEach(form => add(form.map(n => mod(root + n, 12)), 0));
    if (!rootlessForms(c, about(h.ci))) { options.length = 0; add(pool(c), 0); }
    if (options.length < 2) add(shell(c), 3);
    // A tune this low leaves no room for a chord, so the 3rd or 7th goes in by itself, wherever it fits.
    if (!options.length) for (const p of shell(c).length ? shell(c) : [root]) { let n = 48 + mod(p, 12); while (n >= roof) n -= 12; options.push({ notes: [n], own: 0 }); }
    return { ci: h.ci, options };
  });
  const led = lead(rich, layers);
  const left = hits.map(({ ci, start, dur }, i) => ({ ci, start, dur, notes: led[i] }));
  for (const e of tune) {
    const top = e.p.midi, sounding = rich.filter(c => overlap(c, e) > EPS);
    if (byNote.get(e).length > 1 || e.dur < beat - EPS || !sounding.length) continue;
    const lh = left.filter(h => overlap(h, e) > EPS).flatMap(h => h.notes), floor = Math.max(55, ...lh.map(n => n + 1));
    const shared = pool(sounding[0]).filter(p => p !== mod(top, 12) && sounding.every(c => pool(c).includes(p)));
    let best = [], least = 9;
    for (const notes of grips(shared, Math.max(floor, top - HAND), top - 3, e.dur >= 2 * beat - EPS ? [1, 2] : [1])) {
      if ([...notes, top].some(n => lh.some(m => mod(n - m, 12) === 1 && n - m > 12))) continue;
      const cost = (notes.length === 2 ? 0 : 1) + Math.abs(top - notes[0] - (notes.length === 2 ? 9 : 6)) * .4 + notes.filter(n => lh.some(m => mod(n - m, 12) === 0)).length * .5;
      if (cost < least) { least = cost; best = notes; }
    }
    byNote.set(e, [...best, top]);
  }
  return { byNote, inner: [], left };
}

/* ---------------------------------------------------------------- the whole tune */
// t: { M, bars, pickup, scoreBars?, meter }. events: the tune's notes and rests at concert pitch, in `key`.
export function arrangePiano(style, chords, events, t, key = t.key) {
  const beat = t.meter[1] === 8 && t.meter[0] % 3 === 0 ? 1.5 : 1, tune = events.filter(e => e.p), bars = barsOf(t);
  let plain;                                              // planned only if a chord gets nothing from the tune
  const spare = () => plain ??= voiceChords(chords, 'smooth', [], { melody: events }), ctx = { beat, spare };
  let part;
  if (style === 'block') part = block(chords, tune, ctx);
  else if (style === 'spread') {
    const left = balladLeft(chords, tune, bars);
    part = { left, inner: balladInner(chords, tune, left, beat), byNote: new Map() };
  } else if (style === 'evans') part = evans(chords, tune, bars, beat, key);
  else {
    const left = strideLeft(chords, tune, bars, beat, t.M);
    part = { left, inner: [], byNote: duet(chords, tune, left, beat) };
  }
  const attacks = [...part.left.map(h => ({ ...h, hand: 'left' })), ...part.inner.map(h => ({ ...h, hand: 'right' })),
    ...[...part.byNote].filter(([, notes]) => notes.length > 1).map(([e, notes]) => ({ start: e.start, dur: e.dur, ci: ruling(chords, e), hand: 'right', notes: notes.slice(0, -1) }))]
    .map(({ start, dur, ci, hand, notes }) => ({ start, end: start + dur, ci, hand, notes })).sort((a, b) => a.start - b.start);
  const voicings = chords.map((c, ci) => {
    const mine = attacks.filter(a => a.ci === ci && a.start < c.start + c.dur - EPS), first = {};
    for (const a of mine) first[a.hand] ??= a;
    const start = Math.min(...mine.map(a => a.start)), notes = Object.values(first).filter(a => a.start < start + beat * 1 + EPS).flatMap(a => a.notes);
    // Stride plays a chord in two moves: the low note, then the middle of the keyboard.
    if (style === 'stride') { const mid = mine.find(a => a.hand === 'left' && a.notes.length > 1); if (mid) notes.push(...mid.notes); }
    const over = tune.find(e => e.start <= start + EPS && e.start + e.dur > start + EPS);
    if (over && notes.length) notes.push(over.p.midi);
    return notes.length ? [...new Set(notes)].sort((a, b) => a - b) : spare()[ci];
  });
  return { style, solo: style !== 'block' && style !== 'evans', ...part, attacks, voicings };
}
// Everything both hands hold at one moment, the tune included.
export function handsAt(part, events, time) {
  const on = part.attacks.filter(a => a.start <= time + EPS && a.end > time + EPS).flatMap(a => a.notes);
  const e = events.find(x => x.p && x.start <= time + EPS && x.start + x.dur > time + EPS);
  return [...new Set(e ? [...on, e.p.midi] : on)].sort((a, b) => a - b);
}
