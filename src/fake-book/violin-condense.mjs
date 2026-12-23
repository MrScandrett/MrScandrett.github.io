/* One treble staff for one violin, out of a melody and a bass line (a violin and cello duet, a piano's two hands).
   Pure: no DOM. Sounding pitch throughout.
     - A bass note in a melody rest is written into the line.
     - A bass note that starts with a melody note becomes the lower note of a double stop, on the next string down.
     - Anything else is left out and named: under a held note, or out of the hand's reach.
   The melody is never moved, shortened or covered. */
import { placeBass } from './tab-arrange.mjs';

const G = 55, EPS = 1e-6;
const pc = n => ((n % 12) + 12) % 12;

// Every way to hold `low` on the string below a melody note: the melody's own fingerings, by key ('position-string').
function grips(lead, low, mv, positions) {
  const keys = [];
  for (const pos of positions) for (let s = 1; s < 4; s++) {
    const top = mv.violinInPosition(lead, pos, s), under = top && mv.violinInPosition(low, pos, s - 1);
    // One finger can stop both strings only straight across.
    if (under && !(under.finger && under.finger === top.finger && under.off !== top.off)) keys.push(pos + '-' + s);
  }
  return keys;
}

/* events: the melody [{ start, dur, src, p }] in time order, rests as p: null.
   bass: [{ start, dur, p, bar }], move(p, midi) → the same note at another octave, position: 'auto' | 1–7.
   Returns { events, missing: [{ start, bar, why: 'held' | 'reach' }], total }. An event can carry
   under: { p, keys } (a double stop and the melody fingerings that allow it) or voice: 'bass'. */
export function condense(events, bass, mv, move, position = 'auto') {
  const positions = Number(position) ? [Number(position)] : [1, 2, 3];
  const lead = events.filter(e => e.p), missing = [], under = new Map(), fills = [];
  const at = new Map(lead.map(e => [e.start.toFixed(3), e]));
  const sounding = start => lead.find(e => e.start < start - EPS && e.start + e.dur > start + EPS);
  const free = [];
  bass.forEach(n => {
    const top = at.get(n.start.toFixed(3));
    if (top && pc(top.p.midi) === pc(n.p.midi)) return;                 // the melody already plays this note
    if (!top && sounding(n.start)) missing.push({ start: n.start, bar: n.bar, why: 'held' });
    else free.push(n);
  });
  const placed = placeBass(free.map(n => ({ start: n.start, midi: n.p.midi, bar: n.bar })),
    start => at.get(start.toFixed(3))?.p.midi ?? null,
    (a, b) => a !== b && grips(a, b, mv, positions).length > 0, 'auto', { low: G, shifts: [0, 12, 24] });
  placed.forEach(({ start, m }, i) => {
    const n = free[i], top = at.get(start.toFixed(3));
    if (m === null) { missing.push({ start, bar: n.bar, why: 'reach' }); return; }
    const p = move(n.p, m);
    if (top) { under.set(top, { p, bar: n.bar, keys: grips(top.p.midi, m, mv, positions) }); return; }
    const next = Math.min(...lead.filter(e => e.start > start + EPS).map(e => e.start), free[i + 1]?.start ?? Infinity);
    fills.push({ start, dur: Math.min(n.dur, next - start), src: -1, p, voice: 'bass' });
  });
  const out = [];
  events.forEach(e => {
    if (e.p) { out.push(under.has(e) ? { ...e, under: under.get(e) } : e); return; }
    // What is left of a rest once the bass notes are in it. A note may ring past the rest it starts in only up to the next melody note.
    let t = e.start;
    const end = e.start + e.dur;
    for (const f of fills) {
      if (f.start + f.dur <= t + EPS || f.start >= end - EPS) continue;
      if (f.start > t + EPS) out.push({ ...e, start: t, dur: f.start - t });
      if (f.start >= e.start - EPS) out.push(f);
      t = f.start + f.dur;
    }
    if (t < end - EPS) out.push({ ...e, start: t, dur: end - t });
  });
  return { events: out, missing: missing.sort((a, b) => a.start - b.start), total: bass.length };
}

// Once the melody's fingerings are settled, set the lower note of each double stop under them.
export function pairStops(guide, events, plan, mv) {
  guide.style = 'both';
  guide.pairs = 0;
  guide.missing = plan.missing.slice();
  guide.total = plan.total;
  guide.steps.forEach(step => {
    const e = events[step.index], lead = step.spot;
    if (!e.under) return;
    const n = lead && lead.s && mv.violinInPosition(e.under.p.midi, lead.pos, lead.s - 1);
    if (!n || (n.finger && n.finger === lead.finger && n.off !== lead.off)) { guide.missing.push({ start: e.start, bar: e.under.bar, why: 'reach' }); return; }
    step.lower = { ...n, p: e.under.p };
    guide.pairs++;
  });
  guide.missing.sort((a, b) => a.start - b.start);
}
