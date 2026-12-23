// How printed ornaments sound. realise() is pure: it turns one ornamented note into a list of
// { step: -1|0|1, dur } (lower neighbour, written note, upper neighbour; seconds) filling the note.
//
//   tr     trill                     prall  short shake with the upper neighbour (plain zigzag)
//   mord   mordent, lower neighbour  pprall longer shake (long zigzag)
//   turn   upper, main, lower, main  pmord  shake closing with a mordent    dprall  shake opened by a turn
//
// Baroque and Classical trills begin on the upper note, on the beat (C.P.E. Bach, Leopold Mozart, Bach's own
// table for Wilhelm Friedemann); from Beethoven on they begin on the written note.
const UPPER_FIRST = /Bach|Handel|Vivaldi|Mozart|Petzold|Pachelbel|Haydn|Corelli|Purcell|Scarlatti|Rameau|Couperin|Telemann/i;
const BAROQUE = /Bach|Handel|Vivaldi|Petzold|Pachelbel|Corelli|Purcell|Scarlatti|Rameau|Couperin|Telemann/i;
const FASTEST = 0.045;   // seconds: quicker than this the notes blur, so the ornament gets simpler instead

export const ORNAMENTS = ['tr', 'mord', 'prall', 'pprall', 'pmord', 'dprall', 'turn'];

export function ornamentStyle(composer) {
  return { upperFirst: UPPER_FIRST.test(composer || ''), baroque: BAROQUE.test(composer || '') };
}

// Notes of `steps` at a set speed, the last one held for whatever time is left.
function figure(steps, seconds, speed, share) {
  const step = Math.min(speed, seconds * share / steps.length);
  if (step < FASTEST) return null;
  return steps.map((s, i) => ({ step: s, dur: i < steps.length - 1 ? step : seconds - step * (steps.length - 1) }));
}

function shake(seconds, speed, upperFirst, opening, closing) {
  // Alternate to fill the time, always ending on the written note (or on the closing figure).
  let count = Math.round(seconds / speed) - opening.length - closing.length;
  if (count % 2 !== (upperFirst || opening.length ? 0 : 1)) count--;
  if (count < 2) return null;
  const steps = opening.slice();
  for (let i = 0; i < count; i++) steps.push((i % 2 === 0) === (upperFirst || opening.length > 0) ? 1 : 0);
  steps.push(...closing);
  return steps.map(step => ({ step, dur: seconds / steps.length }));
}

export function realise(kind, seconds, style, closes) {
  const short = () => figure([0, 1, 0], seconds, 0.075, 0.8);
  let notes = null;
  if (kind === 'tr') notes = shake(seconds, style.baroque ? 0.095 : 0.085, style.upperFirst, [], closes && seconds >= 0.55 ? [-1, 0] : []) || figure([1, 0, 1, 0], seconds, 0.09, 1) || short();
  else if (kind === 'mord') notes = figure([0, -1, 0], seconds, 0.075, 0.8);
  else if (kind === 'prall') notes = (style.baroque && figure([1, 0, 1, 0], seconds, 0.075, 0.8)) || short();
  else if (kind === 'pprall') notes = figure(style.upperFirst ? [1, 0, 1, 0, 1, 0] : [0, 1, 0, 1, 0], seconds, 0.08, 0.9) || short();
  else if (kind === 'pmord') notes = figure([1, 0, 1, 0, -1, 0], seconds, 0.08, 0.9) || short();
  else if (kind === 'dprall') notes = figure([1, 0, -1, 0, 1, 0, 1, 0], seconds, 0.08, 0.9) || short();
  else if (kind === 'turn') notes = figure([1, 0, -1, 0], seconds, 0.1, 0.9);
  return notes || [{ step: 0, dur: seconds }];
}
