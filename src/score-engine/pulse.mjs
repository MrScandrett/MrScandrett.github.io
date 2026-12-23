// The beat you clap, count in with and practise to. Pure; needs an analysed model.
const NEAR = 0.02, TOO_FAST = 0.24;   // seconds: quicker beats than this are felt a bar at a time

// ── The beat ──────────────────────────────────────────────────────────────
// What you would clap: the beat in quarter notes and how many to a bar. 6/8 is felt in two, 3/8 in three.
export function pulseOf(ts) {
  const beat = 4 / ts.den * (ts.num > 3 && ts.num % 3 === 0 && ts.den >= 4 ? 3 : 1);
  return { beat, count: Math.round(ts.num * 4 / ts.den / beat) };
}
// Where a moment falls: the bar, and which clap of it. An opening pickup counts from the end of a bar.
export function clapAt(model, t) {
  let bi = 0; while (bi + 1 < model.count && model.barStart[bi + 1] <= t + NEAR) bi++;
  const ts = model.barMeta[bi].ts, p = pulseOf(ts), late = bi === 0 && model.pickup ? ts.len - model.pickup : 0, at = (t - model.barStart[bi] + late) / p.beat;
  return { bar: bi, n: Math.max(0, Math.min(p.count - 1, Math.floor(at + NEAR))), count: p.count, beat: p.beat, off: (at - Math.round(at)) * p.beat };
}

// The clicks before a passage: one whole bar (two in short meters), then the beats of the bar it starts in, so a pickup comes in
// where it should. `before` is quarter notes until the first note, `spb` seconds per quarter note.
export function countInAt(model, written, spb) {
  const c = clapAt(model, written), ts = model.barMeta[c.bar].ts, late = c.bar === 0 && model.pickup ? ts.len - model.pickup : 0;
  let unit = c.beat, count = c.count, at = (written - model.barStart[c.bar] + late) / unit, lead = count < 3 ? count * 2 : count;
  if (unit * spb < TOO_FAST) { at = at / count; unit *= count; count = lead = 4; }
  const out = [];
  for (let k = -lead; k < at - NEAR; k++) out.push({ n: ((k % count) + count) % count + 1, strong: (k % count) === 0, before: (at - k) * unit });
  return out;
}

// Every beat of the performance, repeats included, in performance beats.
export function pulsesOf(model) {
  return model.order.flatMap((bi, pos) => {
    const ts = model.barMeta[bi].ts, p = pulseOf(ts), len = model.staves[0].bars[bi].length, late = bi === 0 && model.pickup ? ts.len - model.pickup : 0, out = [];
    for (let k = 0; k * p.beat - late < len - NEAR; k++) if (k * p.beat - late > -NEAR) out.push({ at: model.perfStart[pos] + k * p.beat - late, strong: k % p.count === 0, unit: p.beat });
    return out;
  });
}
export const felt = (pulse, spb) => pulse.strong || pulse.unit * spb >= TOO_FAST;
