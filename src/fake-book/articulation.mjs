/* How to play the notes: slurs, short notes, bowing and breaths for a single-line instrument. Pure.
   These are suggestions in a style, not the composer's marks, and the page says so. */
const EPS = 1e-6;
export const ARTICULATION = {
  off: { label: 'None', tip: 'No articulation marks.' },
  smooth: { label: 'Smooth', tip: 'Slur each small group: tongue or change bow only on its first note, and keep the air or bow moving.' },
  classical: { label: 'Slur two, two short', tip: 'In a group of four quick notes, slur the first two and play the last two short.' },
  swing: { label: 'Swing', tip: 'Tongue the note between the beats and slur it into the beat. End a run with a short note.' },
  separate: { label: 'Separate', tip: 'Tongue or bow every note, with a little space between them.' },
};

/* notes: [{ start, dur, midi, wordEnd? }] in order, without rests.
   opts: { style, family: 'wind'|'bow'|…, beat (1, or 1.5 in 6/8), bar (beats in a bar), breaths: Set of indices after which to breathe }
   Returns [{ slur: 'start'|'in'|'end'|undefined, short, bow, bowMark, length }] beside the notes. `length` is the share of the note that sounds. */
export function articulateLine(notes, { style = 'off', family = 'wind', beat = 1, bar = 4, breaths = new Set() } = {}) {
  const marks = notes.map(() => ({ length: 1 }));
  if (style === 'off' || !Object.hasOwn(ARTICULATION, style)) return marks;
  const joined = i => {                                          // may note i be slurred to the next one?
    const a = notes[i], b = notes[i + 1];
    return !!b && Math.abs(a.start + a.dur - b.start) < EPS && a.midi !== b.midi && !breaths.has(i) && Math.abs(a.midi - b.midi) <= (family === 'bow' ? 7 : 9);
  };
  const slur = (from, to) => { if (to <= from) return; for (let i = from; i <= to; i++) marks[i].slur = i === from ? 'start' : i === to ? 'end' : 'in'; };
  const quick = n => n.dur <= beat / 2 + EPS, inBeat = n => ((n.start % beat) + beat) % beat;
  // Notes that start in the same stretch of `size` beats, broken wherever they can't be joined.
  const groups = (size, fits) => {
    let from = 0;
    for (let i = 0; i < notes.length; i++) {
      const next = notes[i + 1], same = next && Math.floor(notes[i].start / size + EPS) === Math.floor(next.start / size + EPS);
      if (!same || !joined(i) || !fits(notes[i]) || !fits(next)) { slurGroup(from, i); from = i + 1; }
    }
  };
  let slurGroup = slur;
  if (style === 'smooth') {
    const size = beat === 1.5 ? 1.5 : bar === 3 ? 3 : 2;
    groups(size, n => n.dur <= size - .25 + EPS);
  } else if (style === 'classical') {
    slurGroup = (from, to) => {
      const count = to - from + 1;
      if (count < 2 || !quick(notes[from])) return;
      slur(from, from + 1);
      for (let i = from + 2; i <= to; i++) marks[i].short = true;
    };
    groups(beat === 1.5 ? 1.5 : 2, quick);
  } else if (style === 'swing') {
    notes.forEach((n, i) => {
      const off = quick(n) && inBeat(n) > EPS, next = notes[i + 1];
      if (off && joined(i) && inBeat(next) < EPS) { if (!marks[i].slur) slur(i, i + 1); }
      // The last note of a run, off the beat with space after it, is short.
      if (off && (!next || next.start - n.start - n.dur > EPS)) marks[i].short = true;
    });
  }
  marks.forEach((m, i) => {
    m.length = m.short ? .5 : m.slur === 'start' || m.slur === 'in' ? 1.02 : style === 'separate' ? .82 : .93;
    if (breaths.has(i)) m.length = Math.min(m.length, .86);
  });
  if (family === 'bow') bowing(notes, marks, bar);
  return marks;
}

/* Bow directions: one stroke for each slur, changing every stroke. The bar should start on a down bow, so where the count
   comes out wrong two short strokes go the same way (a hooked bow), or the bow is lifted in a rest. */
function bowing(notes, marks, bar) {
  const strokes = [];
  notes.forEach((n, i) => { if (marks[i].slur !== 'in' && marks[i].slur !== 'end') strokes.push(i); });
  let layer = ['d', 'u'].map(dir => ({ dir, cost: 0, back: null }));
  const at = i => ((notes[i].start % bar) + bar) % bar;
  strokes.forEach((i, k) => {
    const own = dir => at(i) < EPS ? (dir === 'u' ? .7 : 0) : notes[i].start < 0 || (k + 1 < strokes.length && at(strokes[k + 1]) < EPS) ? (dir === 'd' ? .25 : 0) : 0;
    const prev = strokes[k - 1], gap = k ? notes[i].start - notes[i - 1].start - notes[i - 1].dur : 1;
    layer = ['d', 'u'].map(dir => {
      let low = Infinity, back = null;
      for (const a of layer) {
        const c = a.cost + (k && a.dir === dir ? (gap > .24 ? 0 : notes[i].start - notes[prev].start <= .5 ? 2.5 : 1) : 0);
        if (c < low) { low = c; back = a; }
      }
      return { i, dir, cost: low + own(dir), back: k ? back : null };
    });
  });
  const out = [];
  for (let p = layer.reduce((a, b) => b.cost < a.cost ? b : a); p && p.i !== undefined; p = p.back) out.unshift(p);
  out.forEach((p, k) => {
    marks[p.i].bow = p.dir;
    // Print one at the start of each bar, and wherever the bow does not simply turn round.
    marks[p.i].bowMark = !k || out[k - 1].dir === p.dir || at(p.i) < EPS;
  });
}

/* Where to breathe: [index] of the notes to breathe after. seconds = a comfortable breath; spb = seconds per beat.
   Best in a rest, then after a long note at the end of a phrase; never inside a word if there is another way. */
export function planBreaths(notes, { seconds = 7, spb = .6, bar = 4 } = {}) {
  const n = notes.length;
  if (!n) return [];
  const end = i => notes[i].start + notes[i].dur;
  const place = i => {
    const next = notes[i + 1], rest = next ? next.start - end(i) : 9;
    if (rest >= .45) return { cost: 0, rest: true };
    const bars = end(i) / bar, atBar = Math.abs(bars - Math.round(bars)) < EPS, phrase = atBar && Math.round(bars) % 4 === 0 ? -.7 : atBar && Math.round(bars) % 2 === 0 ? -.35 : 0;
    return { cost: 1.6 + phrase + (notes[i].dur >= 2 ? 0 : notes[i].dur >= 1 ? .7 : 2.4) + (notes[i].wordEnd === false ? 4 : 0) };
  };
  const best = [];
  for (let i = 0; i < n; i++) {
    const here = place(i);
    let low = Infinity, back = -1;
    for (let j = i; j >= 0; j--) {
      const span = (end(i) - notes[j].start) * spb, over = Math.max(0, span - seconds), prev = j ? best[j - 1] : { cost: 0 };
      const cost = prev.cost + here.cost + over * 3 + (span < seconds * .3 && !here.rest ? 1 : 0);
      if (cost < low) { low = cost; back = j - 1; }
      if (over > 8 || (j && place(j - 1).rest && over > 0)) break;
      if (j && place(j - 1).rest) break;                        // everyone breathes in a rest
    }
    best.push({ cost: low, back, rest: here.rest });
  }
  const out = [];
  for (let i = n - 1; i >= 0; i = best[i].back) if (i < n - 1) out.unshift(i);
  return out;
}
