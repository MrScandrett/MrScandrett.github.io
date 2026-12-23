import { NAT, EPS, mod, spellAt } from "./pitches.mjs";
import { chordTones, mapQuality, formatDisplayQuality, plainRoot } from "./chords.mjs";

/* ================================================================ does a new chord suit the tune?
   Shared by the harmony toggles (reharm.mjs) and the whole-tune reharmonizer (reharm-plan.mjs). */
const pcOf = c => mod(NAT[c.root.l] + c.root.a, 12);
const isMinor = q => /^m(?!aj)/.test(q);
const isDominant = q => /^(7|9|13)/.test(q) && !/sus/.test(q);
const isMajor = q => ['', '6', 'maj7', 'maj9', '6add9'].includes(q);
const sameRoot = (a, b) => pcOf(a) === pcOf(b);

// Melody pitch classes sounding under a chord for at least `least` beats in all (repeated notes add up).
function melodyUnder(c, events, least) {
  const beats = new Map();
  events.forEach(e => {
    const overlap = e.p ? Math.min(e.start + e.dur, c.start + c.dur) - Math.max(e.start, c.start) : 0;
    if (overlap > EPS) beats.set(mod(e.p.midi, 12), (beats.get(mod(e.p.midi, 12)) || 0) + overlap);
  });
  return [...beats].filter(([, n]) => n >= least - EPS).map(([pc]) => pc);
}
// Shorter notes that still count: on the beat, or off it without stepping on to the next note as a passing note does.
function accentsUnder(c, events, unit) {
  return events.filter((e, i) => {
    if (!e.p || Math.min(e.start + e.dur, c.start + c.dur) - Math.max(e.start, c.start) < unit / 2 - EPS) return false;
    const onBeat = Math.abs(e.start / unit - Math.round(e.start / unit)) < EPS, next = events[i + 1];
    const step = next && next.p ? Math.abs(next.p.midi - e.p.midi) : 0;
    return onBeat || step < 1 || step > 2;
  }).map(e => mod(e.p.midi, 12));
}
const beatUnit = t => t.meter[1] === 8 ? 1.5 : 1;
// Melody pitch classes a half step above a tone of the chord, without being chord tones themselves.
function clashes(c, events, unit = 1) {
  const tones = chordTones(c).map(t => t.pc);
  if (c.bass) tones.push(mod(NAT[c.bass.l]+c.bass.a,12));
  return [...melodyUnder(c, events, 1), ...accentsUnder(c, events, unit)]
    .filter(m => !tones.includes(m) && tones.includes(mod(m - 1, 12)));
}
function fits(c, events, unit = 1) {
  return chordTones(c).every(t => Math.abs(t.a) <= 2) &&       // else no readable spelling
    !clashes(c, events, unit).length;
}
const COLORS = new Map();                                        // reading a quality is slow, and the plan asks thousands of times
function recolor(c, rawQ) {
  if (!COLORS.has(rawQ)) COLORS.set(rawQ, { q: mapQuality(rawQ), display: formatDisplayQuality(rawQ) });
  return { ...c, ...COLORS.get(rawQ) };
}
// A chord whose root is `semis` above `from`, spelled `letters` letter names higher.
function rootAbove(from, letters, semis) {
  const strict = from.was || from;
  return plainRoot(spellAt(strict.l + letters, NAT[strict.l] + strict.a + 12 + semis));   // B𝄫9 reads better as A9
}
function build(c, root, q, start, dur) { return { ...recolor(c, q), root, bass: null, start, dur }; }

export { pcOf, isMinor, isDominant, isMajor, sameRoot, melodyUnder, accentsUnder, beatUnit, clashes, fits, recolor, rootAbove, build };
