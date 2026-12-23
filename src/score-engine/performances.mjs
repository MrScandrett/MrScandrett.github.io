// Real recordings beside the computer's performance. Pure: `score.recordings` says when each bar starts in a recording (worked out by
// scripts/score-import/align-recording.mjs); this turns that into places in the score, pace, and a few plain facts about the timing.
import { pulseOf } from './pulse.mjs';
import { clockOf } from './model.mjs';
const NEAR = 1e-6;

// "0-5 0-17" → every bar in the order it is played.
export const barsOf = order => order.split(' ').flatMap(run => { const [a, b = a] = run.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
export const orderText = bars => { const runs = []; bars.forEach(b => { const r = runs.at(-1); if (r && b === r[1] + 1) r[1] = b; else runs.push([b, b]); }); return runs.map(([a, b]) => a === b ? a : a + '-' + b).join(' '); };

// Seconds in the recording ↔ printed beats in the score.
export function placesOf(model, rec) {
  const order = barsOf(rec.order), at = rec.bars, len = i => model.staves[0].bars[order[i]].length, unsure = new Set(rec.unsure || []);
  const where = t => { let lo = 0, hi = order.length; while (lo < hi) { const mid = (lo + hi) >>> 1; if (at[mid] <= t + NEAR) lo = mid + 1; else hi = mid; } return Math.max(0, lo - 1); };
  return {
    order, at, unsure, start: at[0], end: at.at(-1), length: at.at(-1) - at[0], where,
    beatAt(t) { const i = where(t), along = Math.max(0, Math.min(0.999, (t - at[i]) / (at[i + 1] - at[i]))); return model.barStart[order[i]] + len(i) * along; },
    // A bar played twice: the time through nearest to `near`. A bar the players leave out: the next one they do play.
    timeAt(beat, near = 0) {
      let bar = model.barStart.findLastIndex(b => b <= beat + NEAR); let into = beat - model.barStart[Math.max(0, bar)];
      if (!order.includes(bar)) { const next = [...order].filter(b => b > bar).sort((a, b) => a - b)[0]; bar = next ?? order.at(-1); into = 0; }
      let best = -1; order.forEach((b, i) => { if (b === bar && (best < 0 || Math.abs(at[i] - near) < Math.abs(at[best] - near))) best = i; });
      return at[best] + (at[best + 1] - at[best]) * Math.min(0.999, into / len(best));
    }
  };
}

// The computer's own performance in the same shape.
export function ownPlaces(model, steady = false) {
  const clock = clockOf(model, steady), bars = model.order.map((_, i) => clock.secondsAt(model.perfStart[i])); bars.push(clock.total);
  return placesOf(model, { order: orderText(model.order), bars });
}

// Pace, in the beats you would clap, over stretches of a few bars: [{ from, to, beat, bpm }] in printed bars, first time through only.
// One bar line can be out by a fraction of a second, so nothing is said about a stretch shorter than about six seconds.
export function paceOf(model, places, stretch) {
  const { order, at, unsure } = places, out = [], seen = new Set();
  let i = 0; const whole = pulseOf(model.barMeta[0].ts).beat, last = order.length;
  while (i < last) {
    if (seen.has(order[i])) { i++; continue; }
    let j = i + 1; while (j < last && order[j] === order[j - 1] + 1 && !seen.has(order[j]) && j - i < stretch) j++;
    // End on bar lines that are certain, where there are any.
    let a = i, b = j; while (a < b - 1 && unsure.has(a)) a++; while (b > a + 1 && b < last && unsure.has(b)) b--;
    const beats = model.barStart[order[b - 1]] + model.staves[0].bars[order[b - 1]].length - model.barStart[order[a]], sec = at[b] - at[a];
    for (let k = i; k < j; k++) seen.add(order[k]);
    // The last note is held as long as the players like, and how long it rings can't be told from the page.
    if (sec > 0 && !(b === last && b - a < 2) && b - a >= Math.min(2, stretch)) out.push({ from: order[i], to: order[j - 1], shaky: order.slice(i, j + 1).some((_, k) => unsure.has(i + k)), beat: (model.barStart[order[i]] + model.barStart[order[j - 1]] + model.staves[0].bars[order[j - 1]].length) / 2, bpm: beats / whole / sec * 60, final: b === last });
    i = j;
  }
  return out.sort((x, y) => x.from - y.from);
}
export function stretchFor(model, places) { const bar = places.length / places.order.length; return Math.max(2, Math.min(8, Math.ceil(6 / bar), Math.max(2, Math.floor(model.count / 3)))); }

const middle = list => { const s = [...list].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
export function summaryOf(model, places, pace) {
  const body = pace.filter(p => !p.final), used = body.length ? body : pace, typical = middle(used.map(p => p.bpm)), spread = middle(used.map(p => Math.abs(p.bpm / typical - 1)));
  // A passage with a bar line in doubt is never named as the fastest or slowest.
  const firm = used.filter(p => !p.shaky), by = (firm.length > 2 ? firm : []).sort((a, b) => a.bpm - b.bpm);
  return { length: places.length, bpm: typical, spread, slow: by[0], fast: by.at(-1), final: pace.find(p => p.final) || null };
}

const sameOrder = (a, b) => a.join() === b.join();
// Plain statements about timing, each measured. name(from, to) names bars.
export function compareTiming(model, mine, theirs, who, name) {
  const out = [], a = mine.summary, b = theirs.summary, pct = Math.round((b.bpm / a.bpm - 1) * 100);
  out.push(Math.abs(pct) < 5 ? who + ' takes nearly the same speed as the computer: about ' + Math.round(b.bpm) + ' beats a minute.' : who + ' plays ' + (pct > 0 ? 'faster' : 'slower') + ' than the computer: about ' + Math.round(b.bpm) + ' beats a minute against ' + Math.round(a.bpm) + '.');
  if (theirs.pace.length > 3) {
    const more = b.spread - a.spread;
    if (more > 0.03) out.push('The speed bends more than the computer’s: often ' + Math.round(b.spread * 100) + '% or more away from its usual pace.');
    else if (b.spread < 0.03) out.push('The speed is very steady from phrase to phrase.');
    if (b.slow && b.fast && b.fast.bpm / b.slow.bpm > 1.15) out.push('It moves fastest in ' + name(b.fast.from, b.fast.to) + ' and slowest in ' + name(b.slow.from, b.slow.to) + '.');
  }
  if (!sameOrder(mine.places.order, theirs.places.order)) {
    const gone = [...new Set(model.order)].filter(x => !theirs.places.order.includes(x)).length, fewer = theirs.places.order.length < mine.places.order.length;
    const last = Math.max(...theirs.places.order), full = Math.max(...mine.places.order);
    if (gone && gone === full - last) out.push('The recording stops after ' + name(last, last) + ', before the end of the piece.');
    else out.push(fewer ? (gone ? 'Some bars are left out: ' : 'Not every repeat is played: ') + theirs.places.order.length + ' bars are heard, where the printed page asks for ' + mine.places.order.length + '.' : 'The repeats are played in a different order from the printed page.');
  }
  return out;
}
export const minutes = s => { const n = Math.round(s); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
