/* What each "I play" instrument can reach, and how to make a tune fit it. Pure.
   Ranges are written MIDI (what the player reads), at three levels: `start` is about the first year, `easy` what most
   players find comfortable, `full` the whole instrument in normal use. `under` is how many half steps the real instrument
   sounds below the written note (negative = above). `center` is where a tune should
   sit, when that isn't the middle of the staff. */
export const INSTRUMENTS = {
  recorder: { name: 'recorder', family: 'wind', chart: 'recorder', under: -12, start: [60, 74], easy: [60, 79], full: [60, 81], sharps: [-1, 2], air: .8, center: 68 },
  flute: { name: 'flute', family: 'wind', chart: 'flute', under: 0, start: [65, 82], easy: [62, 89], full: [60, 91], sharps: [-3, 2], air: .75 },
  clarinet: { name: 'clarinet', family: 'wind', chart: 'clarinet', under: 2, start: [52, 69], easy: [52, 84], full: [52, 91], sharps: [-1, 1], air: 1.1, gap: 70 },
  alto: { name: 'alto sax', family: 'wind', chart: 'sax', under: 9, start: [62, 79], easy: [60, 84], full: [58, 89], sharps: [-1, 3], air: 1 },
  tenor: { name: 'tenor sax', family: 'wind', chart: 'sax', under: 14, start: [62, 79], easy: [60, 84], full: [58, 89], sharps: [-1, 3], air: .9 },
  trumpet: { name: 'trumpet', family: 'wind', chart: 'trumpet', under: 2, start: [60, 74], easy: [57, 79], full: [54, 84], sharps: [-2, 2], air: 1 },
  horn: { name: 'French horn', family: 'wind', chart: 'horn', under: 7, start: [60, 74], easy: [55, 79], full: [48, 84], sharps: [-2, 1], air: 1 },
  trombone: { name: 'trombone', family: 'wind', chart: 'trombone', under: 0, start: [46, 60], easy: [41, 65], full: [40, 70], sharps: [-4, 0], air: .85, center: 56 },
  violin: { name: 'violin', family: 'bow', under: 0, start: [55, 83], easy: [55, 88], full: [55, 93], sharps: [0, 3] },
  cello: { name: 'cello', family: 'bow', chart: 'cello', under: 0, start: [36, 62], easy: [36, 69], full: [36, 76], sharps: [-1, 2], center: 53 },
  bass: { name: 'bass', family: 'pluck', chart: 'bass', under: 12, start: [40, 59], easy: [40, 64], full: [40, 67], sharps: [-2, 3] },
  bells: { name: 'bells', family: 'mallet', under: 0, start: [60, 79], easy: [55, 84], full: [55, 84], sharps: [-2, 2] },
};
export const LEVELS = { start: 'first-year notes', easy: 'comfortable notes', full: 'the whole instrument' };
export const profileOf = id => Object.hasOwn(INSTRUMENTS, id) ? INSTRUMENTS[id] : null;
export const rangeOf = (id, level) => { const p = profileOf(id); return p ? p[level] || p.full : null; };

/* Octaves to move each note so the whole tune fits `range`, changing octave where a listener minds least: in a rest, after
   a long note, or where the tune was leaping that way anyway. notes: [{ start, dur, midi }] in order. A tune that already
   fits comes back untouched. */
export function fitPhrases(notes, range) {
  if (!range || notes.every(n => n.midi >= range[0] && n.midi <= range[1])) return notes.map(() => 0);
  const moves = [0, -1, 1, -2, 2];
  let costs = null;
  const from = [];
  notes.forEach((n, i) => {
    const prev = notes[i - 1], rest = prev ? n.start - prev.start - prev.dur : 0;
    const seam = !prev || rest > .24 ? .7 : prev.dur >= 2 ? 1.2 : prev.dur >= 1 ? 2.6 : 4.5;
    const back = [], next = moves.map((k, j) => {
      const m = n.midi + 12 * k, out = Math.max(0, range[0] - m, m - range[1]);
      const own = (out ? 60 + out : 0) + Math.abs(k) * .12;
      if (!costs) return own;
      let low = Infinity;
      costs.forEach((c, h) => {
        let step = 0;
        if (h !== j) {
          const was = Math.abs(n.midi - prev.midi), now = Math.abs(m - prev.midi - 12 * moves[h]);
          step = seam * Math.abs(moves[h] - k) + Math.max(0, now - Math.max(was, 7)) * .25;
        }
        if (c + step < low) { low = c + step; back[j] = h; }
      });
      return low + own;
    });
    from.push(back); costs = next;
  });
  const out = [];
  let j = costs.indexOf(Math.min(...costs));
  for (let i = notes.length - 1; i >= 0; i--) { out[i] = moves[j]; j = from[i][j]; }
  return out;
}

/* How hard a tune is for this instrument in one key: 0 is easy. notes are written pitches, sharps the written signature. */
export function difficulty(id, notes, sharps, level = 'full') {
  const p = profileOf(id);
  if (!p || !notes.length) return 0;
  const beyond = (m, r) => m < r[0] || m > r[1];
  let sum = 0;
  notes.forEach((n, i) => {
    sum += beyond(n.midi, p[level] || p.full) ? 6 : beyond(n.midi, p.easy) ? 2.2 : beyond(n.midi, p.start) ? .7 : 0;
    const prev = notes[i - 1];
    if (p.gap && prev && n.start - prev.start < 1 && (prev.midi <= p.gap) !== (n.midi <= p.gap)) sum += .8;    // over the clarinet's break
  });
  const [flat, sharp] = p.sharps, off = Math.max(0, flat - sharps, sharps - sharp);
  return sum / notes.length + off * .35 + Math.abs(sharps - (flat + sharp) / 2) * .03;
}
/* options: [{ key, notes, sharps, moved }] for every key; returns the easiest, or null when `now` is about as easy. */
export function easiestKey(id, options, now, level) {
  const cost = o => difficulty(id, o.notes, o.sharps, level) + (o.moved || 0) * 3 + (o.away || 0) * .02;
  const here = options.find(o => o.key === now), best = options.reduce((a, b) => cost(b) < cost(a) - 1e-9 ? b : a);
  return here && cost(here) - cost(best) < .12 ? null : best;
}

/* A whole tune placed for one instrument: the octave nearest `center`, then phrase moves if it still doesn't fit. */
export function placeTune(notes, center, range) {
  let sum = 0, beats = 0, lo = Infinity, hi = -Infinity;
  for (const n of notes) { sum += n.midi * n.dur; beats += n.dur; lo = Math.min(lo, n.midi); hi = Math.max(hi, n.midi); }
  if (!beats) return { notes, moved: 0 };
  const low = Math.ceil((range[0] - lo) / 12), high = Math.floor((range[1] - hi) / 12), want = Math.round((center - sum / beats) / 12);
  const k = low > high ? Math.round(((range[0] + range[1]) / 2 - (lo + hi) / 2) / 12) : Math.max(low, Math.min(high, want));
  const whole = notes.map(n => ({ ...n, midi: n.midi + 12 * k })), moves = fitPhrases(whole, range);
  return { notes: whole.map((n, i) => ({ ...n, midi: n.midi + 12 * moves[i] })), moved: movedCount(moves) / notes.length };
}
// Notes in a different octave from most of the tune.
export function movedCount(moves) {
  const count = {};
  moves.forEach(k => { count[k] = (count[k] || 0) + 1; });
  return moves.length ? moves.length - Math.max(...Object.values(count)) : 0;
}
