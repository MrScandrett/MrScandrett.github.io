import { NAT, EPS, mod, spellAt, respell, keyPc } from "./pitches.mjs";
import { Q, chordTones, mapQuality, formatDisplayQuality } from "./chords.mjs";
import { permuteChords } from "./voicing.mjs";

/* ================================================================ jazz reharmonization
   The "More jazz color" toggles. Every rule listens to the tune (permuteChords through `fits`): a new chord is used
   only when no held or accented melody note sits a half step above one of its tones. Source chords are never changed in place. */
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
function recolor(c, rawQ) {
  return { ...c, q: mapQuality(rawQ), display: rawQ === '6/9' ? '6/9' : formatDisplayQuality(rawQ) };
}
// A chord whose root is `semis` above `from`, spelled `letters` letter names higher.
function rootAbove(from, letters, semis) {
  let p = spellAt(from.l + letters, NAT[from.l] + from.a + 12 + semis);
  if (Math.abs(p.a) > 1) p = respell(p.midi, p.a < 0);         // B♭♭9 reads better as A9
  return { l: p.l, a: p.a };
}
function build(c, root, q, start, dur) { return { ...recolor(c, q), root, bass: null, start, dur }; }

// A bar (or two) of plain I becomes I–ii7 (| iii7–VI7♭9).
function walkUp(chords, t, events) {
  if (t.key.minor || t.scoreBars) return chords;
  const M = t.M, first = t.meter[1] === 8 ? M / 2 : M === 3 ? 1 : M / 2;
  const tonicBar = c => c && !c.bass && isMajor(c.q) && pcOf(c) === keyPc(t.key) &&
    Math.abs(c.dur - M) < EPS && Math.abs(mod(c.start + EPS, M) - EPS) < 2 * EPS;
  const out = [];
  for (let i = 0; i < chords.length; i++) {
    const c = chords[i], next = chords[i + 1];
    if (!tonicBar(c) || !next) { out.push(c); continue; }        // the last chord stays home
    const walked = [{ ...c, dur: first }, build(c, rootAbove(c.root, 1, 2), 'm7', c.start + first, M - first)];
    if (!fits(walked[1], events, beatUnit(t))) { out.push(c); continue; }
    out.push(...walked);
    const after = chords[i + 2];
    if (!tonicBar(next) || !after) continue;
    const iii = rootAbove(c.root, 2, 4), toTwo = mod(pcOf(after) - pcOf(c), 12) === 2;
    const answer = toTwo
      ? [build(next, iii, 'm7', next.start, first), build(next, rootAbove(c.root, 5, 9), '7b9', next.start + first, M - first)]
      : [build(next, iii, 'm7', next.start, M)];
    if (answer.every(x => fits(x, events, beatUnit(t)))) { out.push(...answer); i++; }
  }
  return out;
}

// Borrow the last beat of a chord for one that leads by half step into the next.
function connect(chords, t, events, settings) {
  const unit = beatUnit(t), out = [];
  chords.forEach((c, i) => {
    const next = chords[i + 1];
    if (!next || c.bass || c.dur < 2 * unit - EPS || sameRoot(c, next)) { out.push(c); return; }
    const start = c.start + c.dur - unit, gap = mod(pcOf(next) - pcOf(c), 12);
    let link = null;
    // In major, borrow iv from parallel minor over the dominant pedal before I.
    if (settings.theoryBorrow && !t.key.minor && isDominant(c.q) &&
        pcOf(next) === keyPc(t.key) && isMajor(next.q) && gap === 5) {
      link = { ...build(c, rootAbove(next.root, 3, 5), 'm', start, unit), bass: c.root };
    } else if (settings.theorySecondary && (gap !== 5 || isMajor(c.q)) && pcOf(next) !== keyPc(t.key) &&
        (isMinor(next.q) || isMajor(next.q) || isDominant(next.q)) && !next.q.includes('b5')) {
      const quality = settings.theoryNinths ? (isMinor(next.q) ? '7b9' : '9') : '7';
      link = [quality, '7', '7#5'].map(q => build(c, rootAbove(next.root, 4, 7), q, start, unit))
        .find(candidate => fits(candidate, events, unit));
    } else if (settings.theoryPassing && gap === 2 && (isMajor(c.q) || isMinor(c.q))) {
      link = build(c, rootAbove(c.root, 0, 1), 'dim7', start, unit);
    } else if (settings.theorySlide && gap !== 11 && (isDominant(next.q) || isMinor(next.q))) {
      const links = ['9', '7', '7#5'].map(q => build(c, rootAbove(next.root, 1, 1), q, start, unit));
      link = links.find(x => fits(x, events, beatUnit(t)));
    }
    if (link && fits(link, events, unit)) out.push({ ...c, dur: c.dur - unit }, link);
    else out.push(c);
  });
  return out;
}

function color(chords, t, events, settings) {
  const tonic = keyPc(t.key), scale = t.key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  return chords.map((c, i) => {
    const pc = pcOf(c), next = chords[i + 1], inKey = iv => scale.includes(mod(pc + iv - tonic, 12));
    const falls = next && mod(pc - pcOf(next), 12) === 7;
    const tryQ = (now, ...choices) => choices.map(q => recolor(now, q)).find(x => fits(x, events, beatUnit(t))) || now;
    let now = c;
    if (settings.theoryColor) {
      if (isMajor(c.q) && inKey(2)) {
        // A tune resting on the root rubs against a major 7th, so use 6/9 there.
        const onRoot = melodyUnder(c, events, 0.5).includes(pc);
        if (onRoot || !inKey(11)) { if (inKey(9) && !(mod(pc - tonic, 12) === 7)) now = tryQ(c, '6/9'); }
        else now = tryQ(c, 'maj9', '6/9');
      } else if ((c.q === 'm' || c.q === 'm7') && inKey(10)) now = inKey(2) ? tryQ(c, 'm9', 'm7') : tryQ(c, 'm7');
      else if (c.q === '7' || c.q === '9') now = falls && isMinor(next.q) ? tryQ(c, '7b9') : tryQ(c, '13', '9');
    }
    if (settings.theoryFlatNine && ['7', '9', '13'].includes(now.q) && (falls || mod(pc - tonic, 12) === 7)) {
      now = tryQ(now, now.q === '13' ? '13b9' : '7b9');
    }
    return now;
  });
}

function harmonize(t, settings) {
  const events = t.events || [];
  let out = t.chords;
  if (settings.theoryWalk) out = walkUp(out, t, events);
  out = permuteChords(out, t.key, settings, (c, was) => {
    if (fits(c, events, beatUnit(t))) return true;
    if (!was || chordTones(c).some(x => Math.abs(x.a) > 2)) return false;
    const before = clashes(was, events, beatUnit(t));          // an added tone may keep a clash, never add one
    return clashes(c, events, beatUnit(t)).every(m => before.includes(m));
  });
  if (settings.theoryPassing || settings.theorySlide || settings.theorySecondary || settings.theoryBorrow) out = connect(out, t, events, settings);
  if (settings.theoryColor || settings.theoryFlatNine) out = color(out, t, events, settings);
  return out;
}

export const HARMONY_FLAGS = ['theorySevenths', 'theoryNinths', 'theoryApproach', 'theoryTritone',
  'theoryColor', 'theoryFlatNine', 'theoryWalk', 'theoryPassing', 'theorySlide', 'theorySecondary', 'theoryBorrow'];
export { harmonize, fits, beatUnit };
