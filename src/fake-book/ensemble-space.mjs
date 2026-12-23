import { NAT, mod, EPS } from './pitches.mjs';
import { toneInfo } from './chords.mjs';
import { clearLowIntervals } from './voicing.mjs';

/* Room for everybody: which notes of a chord the band's piano or guitar really plays, so it stays out of the way of the
   tune, the singers, the bass and each other. Pure.

   One rule keeps the sheet honest: the band plays the shape on the sheet, or that shape an octave away, or fewer of its
   notes. It never invents a note the diagram doesn't show.

   A line is one part that is heard: [{ start, end, midi, who }], who = 'tune' | 'voices' | 'guitar'. */

// What crowding costs. Leaving out a 3rd costs more than one rub with a passing note, so a chord keeps its meaning.
export const CROWD = {
  over: 1.7, overStep: .1,            // a chord note above the tune hides it
  half: 5, whole: 1.6, ninth: 2.5,    // rubs with a line: a half step, a whole step, a half step plus an octave
  same: .5,                           // the very same key as the tune
  belowBass: 6, nearBass: .5,         // under the bass, or within a 5th above it
  mud: 3, low: .35,                   // close notes down low, and how far below C3
  high: 1.5,                          // above C6
  octave: 1.6, jump: .8, hop: 5,      // the shape moved; the next chord in another octave; the same chord hopping about
  drop: .15, flicker: .35, thin: 1.1, // each note left out; coming and going under one chord; only two notes left
};
const LOW_TUNE = 57;                  // below A3 the tune is under the chords, not over them
const MOST = 26;                      // candidates kept for each chord
export const rootOf = c => mod(NAT[c.root.l] + c.root.a, 12);
const bassOf = c => c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : rootOf(c);

// How much a chord loses without this tone.
export function worth(c, midi, { bass = true, size = 4 } = {}) {
  const t = toneInfo(c.q, midi - rootOf(c));
  if (!t) return 2.5;
  if (t.role === 'root') return !bass ? 6 : c.bass && bassOf(c) !== rootOf(c) ? 2.5 : size > 3 ? .2 : 1.4;
  if (t.role === 'third') return 7;
  if (t.role === 'seventh') return 5;
  if (t.degree === 5 && !t.alter) return size > 3 ? .3 : .9;
  return t.degree === 5 ? 3 : [2, 4].includes(t.degree) && size <= 4 ? 5 : 2.5;      // a sus note stands in for the 3rd
}

const under = (list, from, to) => list.filter(x => x.start < to - EPS && x.end > from + EPS);

// What one note costs against the parts around it: [{ cost, why }].
function clash(note, lines, from, to) {
  const out = [];
  for (const x of lines) {
    const share = (Math.min(to, x.end) - Math.max(from, x.start)) / Math.max(to - from, EPS), w = x.start <= from + EPS ? .35 + .65 * share : share;
    const d = note - x.midi, add = (cost, why) => out.push({ cost: cost * w, why, who: x.who });
    if (Math.abs(d) === 1) add(CROWD.half, 'rub'); else if (Math.abs(d) === 2) add(CROWD.whole, 'rub'); else if (d === -13) add(CROWD.ninth, 'rub');
    if (d === 0) add(CROWD.same, 'same');
    if (x.who !== 'tune') continue;
    if (x.midi >= LOW_TUNE ? d > 0 : d < 0) add(CROWD.over + CROWD.overStep * Math.min(12, Math.abs(d)), 'over');
  }
  return out;
}
function lowEnd(notes, bass) {
  let cost = 0;
  if (bass !== null) for (const n of notes) cost += n <= bass ? CROWD.belowBass : Math.max(0, 7 - (n - bass)) * CROWD.nearBass;
  if (!clearLowIntervals(notes)) cost += CROWD.mud;
  return cost + Math.max(0, 48 - notes[0]) * CROWD.low + (notes.at(-1) > 84 ? CROWD.high * (notes.at(-1) - 84) / 3 : 0);
}

const SUBSETS = new Map();
function subsets(n) {
  if (!SUBSETS.has(n)) SUBSETS.set(n, Array.from({ length: 1 << n }, (_, m) => m).filter(m => {
    let k = 0; for (let x = m; x; x &= x - 1) k++;
    return k >= Math.min(2, n) && k >= n - 4;
  }).map(m => Array.from({ length: n }, (_, i) => i).filter(i => m >> i & 1)));
  return SUBSETS.get(n);
}

/* Goes through the chord hits in order and picks how each is played, as one route, so the hand doesn't hop about.
   events: any band events; only those `mine(e)` accepts are changed. bass: what the bass plays, [{ start, end, midi }].
   Each changed event gets fresh `ms` and `room: { left: [{ midi, why, who }], octave }`. */
export function makeRoom(events, { chords, lines = [], bass = [], mine = e => e.kind === 'pno' && !e.cover, hasBass = true }) {
  const hits = events.filter(e => mine(e) && e.ms.length && chords[e.ci]).sort((a, b) => a.t - b.t);
  if (!hits.length) return events;
  const columns = hits.map(e => {
    const c = chords[e.ci], full = [...e.ms].sort((a, b) => a - b), to = e.t + Math.max(e.dur, .25);
    const heard = under(lines, e.t, to), low = under(bass, e.t, Math.min(to, e.t + .5))[0], tuneHas = new Set(heard.filter(x => x.who !== 'guitar' && x.start <= e.t + EPS).map(x => mod(x.midi, 12)));
    const pcs = full.map(n => mod(n, 12)), size = new Set(pcs).size, value = full.map(n => Math.min(tuneHas.has(mod(n, 12)) ? .5 : 99, worth(c, n, { bass: hasBass, size })));
    const forms = [];
    for (const octave of [0, -12, 12]) {
      const notes = full.map(n => n + octave), costs = notes.map(n => clash(n, heard, e.t, to));
      const each = costs.map(list => list.reduce((s, x) => s + x.cost, 0));
      for (const kept of subsets(full.length)) {
        const ms = kept.map(i => notes[i]), have = new Set(kept.map(i => pcs[i]));
        let cost = (octave ? CROWD.octave : 0) + (full.length - kept.length) * CROWD.drop + (kept.length < 3 && full.length > 2 ? CROWD.thin : 0);
        for (const i of kept) cost += each[i];
        const missing = new Set();
        pcs.forEach((pc, i) => { if (!have.has(pc) && !missing.has(pc)) { missing.add(pc); cost += value[i]; } });
        forms.push({ ms, kept, octave, costs, cost: cost + lowEnd(ms, low ? low.midi : null) });
      }
    }
    return forms.sort((a, b) => a.cost - b.cost).slice(0, MOST);
  });
  const step = (a, b, same) => (a.octave !== b.octave ? (same ? CROWD.hop : CROWD.jump) : 0) + (same && a.kept.join() !== b.kept.join() ? CROWD.flicker : 0);
  let best = columns[0].map(f => f.cost); const from = [null];
  for (let i = 1; i < columns.length; i++) {
    const same = hits[i].ci === hits[i - 1].ci, back = [], next = [];
    columns[i].forEach((f, k) => {
      let at = 0, low = Infinity;
      columns[i - 1].forEach((g, j) => { const v = best[j] + step(g, f, same); if (v < low) { low = v; at = j; } });
      back[k] = at; next[k] = low + f.cost;
    });
    from.push(back); best = next;
  }
  let k = best.indexOf(Math.min(...best));
  const chosen = new Map();
  for (let i = columns.length - 1; i >= 0; i--) { chosen.set(hits[i], columns[i][k]); if (i) k = from[i][k]; }
  return events.map(e => {
    const f = chosen.get(e);
    if (!f) return e;
    const low = under(bass, e.t, Math.min(e.t + Math.max(e.dur, .25), e.t + .5))[0], deep = notes => lowEnd(notes, low ? low.midi : null);
    const full = [...e.ms].sort((a, b) => a - b), left = [];
    full.forEach((n, i) => {
      if (f.kept.includes(i)) return;
      const why = [...f.costs[i]].sort((a, b) => b.cost - a.cost)[0];
      // Nothing above it to blame: it sat too low, or it is out to match the hit before.
      const has = under(lines, e.t, e.t + EPS * 2).find(x => x.who !== 'guitar' && mod(x.midi - n, 12) === 0);
      if (has) { left.push({ midi: n + f.octave, why: 'same', who: has.who }); return; }
      const blamed = why && why.cost > .4;
      left.push({ midi: n + f.octave, who: blamed ? why.who : null, why: blamed ? why.why : deep([...f.ms, n + f.octave].sort((a, b) => a - b)) > deep(f.ms) ? 'low' : 'steady' });
    });
    return left.length || f.octave ? { ...e, ms: f.ms, room: { left, octave: f.octave } } : e;
  });
}

/* A tune played down where the bass lives (cello, trombone, a low singer): the bass moves down an octave for those bars.
   Whole bars move, so a walking line keeps its steps. */
export function lowerBass(events, lines, meter) {
  const tune = lines.filter(x => x.who !== 'guitar'), bars = new Map();
  if (!tune.some(x => x.midi < 60)) return events;
  for (const e of events) if (e.kind === 'bass') { const b = Math.floor((e.t + EPS) / meter); bars.set(b, [...(bars.get(b) || []), e]); }
  const list = [...bars.keys()].sort((a, b) => a - b);
  let costs = [0, Infinity]; const back = [];
  list.forEach((b, i) => {
    const row = bars.get(b), here = [0, -12].map(o => {
      if (o && row.some(e => e.m + o < 28)) return Infinity;
      return (o ? .6 : 0) + row.reduce((s, e) => s + under(tune, e.t, e.t + e.dur).reduce((n, x) => n + (x.midi - (e.m + o) < 7 ? 1 : 0), 0), 0);
    });
    const from = here.map((_, o) => { const other = 1 - o; return costs[o] <= costs[other] + 1.5 ? o : other; });
    if (!i) from[1] = 1;
    costs = here.map((h, o) => h + (i ? Math.min(costs[o], costs[1 - o] + 1.5) : 0)); back.push(from);
  });
  let o = costs[1] < costs[0] ? 1 : 0; const down = new Set();
  for (let i = list.length - 1; i >= 0; i--) { if (o) down.add(list[i]); o = back[i][o]; }
  return down.size ? events.map(e => e.kind === 'bass' && down.has(Math.floor((e.t + EPS) / meter)) ? { ...e, m: e.m - 12, moved: true } : e) : events;
}
