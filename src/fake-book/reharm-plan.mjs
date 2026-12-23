import { LETTERS, ACC, EPS, mod, keyPc } from "./pitches.mjs";
import { chordTones, chordName, shiftChord, Q } from "./chords.mjs";
import { pcOf, melodyUnder, accentsUnder, beatUnit, fits, rootAbove, build } from "./harmony-fit.mjs";

/* ================================================================ reharmonizing a whole tune
   candidates() lists every chord that could stand in for (or lead out of) one chord, each with a reason a student can
   read. planReharm() picks one per chord as a single route through the tune, so a chord that leads somewhere always
   gets there. suggest() offers the same list for one chord. Pure: nothing here touches the page. */
export const LEVELS = {
  off: { label: 'Off', about: 'The tune’s own chords.' },
  gentle: { label: 'Gentle', depth: 1, share: .25, about: 'Swaps a few chords for close relatives and adds simple bass steps.' },
  colorful: { label: 'Colorful', depth: 2, share: .42, about: 'Adds secondary dominants, passing chords and chords borrowed from the parallel key.' },
  bold: { label: 'Bold', depth: 3, share: .62, about: 'Adds tritone substitutions, surprise landings and ii–V chains.' },
};
export const TAKES = 6;                       // how many versions "Another version" steps through

const has = (c, iv) => Q[c.q].iv.some(x => mod(x, 12) === iv);
function family(c) {
  if (has(c, 4)) return has(c, 10) ? 'dom' : has(c, 7) ? 'maj' : 'other';
  if (has(c, 3)) return has(c, 7) ? 'min' : has(c, 10) ? 'half' : has(c, 6) ? 'dim' : 'min';
  return 'other';
}
// Melody notes each family can carry, in semitones above its root, whether or not the chord names them.
const CARRIES = { maj: [0, 2, 4, 6, 7, 9, 11], min: [0, 2, 3, 5, 7, 9, 10], dom: [0, 1, 2, 3, 4, 6, 7, 8, 9, 10], half: [0, 2, 3, 5, 6, 8, 10],
  dim: [0, 2, 3, 5, 6, 8, 9, 11], other: [] };
const DIATONIC = { major: { 0: 'maj', 2: 'min', 4: 'min', 5: 'maj', 7: 'maj', 9: 'min' }, minor: { 0: 'min', 2: 'half', 3: 'maj', 5: 'min', 8: 'maj' } };

// How well a chord holds the tune up: null when a held or accented note doesn't belong, else 0 to 1.
function support(c, t, unit) {
  if (!fits(c, t.events, unit)) return null;
  const root = pcOf(c), fam = CARRIES[family(c)], tones = chordTones(c).map(x => x.pc);
  const heard = [...melodyUnder(c, t.events, 1), ...accentsUnder(c, t.events, unit)];
  if (heard.some(m => !tones.includes(m) && !fam.includes(mod(m - root, 12)))) return null;
  return heard.length ? heard.reduce((n, m) => n + (tones.includes(m) ? 1 : .45), 0) / heard.length : .7;
}
// A written bass line stays, so its notes must be in the new chord.
function overBass(c, bass, unit) {
  const tones = chordTones(c).map(x => x.pc);
  return bass.every(e => {
    const n = Math.min(e.start + e.dur, c.start + c.dur) - Math.max(e.start, c.start);
    return n < unit - EPS || !e.pcs.length || tones.includes(e.pcs[0]);
  });
}

const ends = c => ({ pc: pcOf(c), fam: family(c), bass: !!c.bass });

/* Everything that could happen to chord i, given the chord it moves on to. A candidate:
   { kind, depth, gain, parts: [chords], aim: { pc, fam } | null }. With an aim, it is only right if that chord follows. */
function candidates(chart, i, next, { t: tune, unit, least = unit, bass = [] }) {
  const c = chart[i], a = tune.events.findIndex(e => e.start + e.dur > c.start + EPS), b = tune.events.findLastIndex(e => e.start < c.start + c.dur - EPS);
  const t = { key: tune.key, events: a < 0 || b < a ? [] : tune.events.slice(a, b + 2) };      // one note past the end: is the last one passing?
  const key = t.key, K = keyPc(key), minor = key.minor, scale = DIATONIC[minor ? 'minor' : 'major'];
  if (c.bass) return [];
  const pc = pcOf(c), deg = mod(pc - K, 12), fam = family(c), rich = Q[c.q].iv.length > 3, last = i === chart.length - 1;
  const opening = i === 0 && deg === 0, end = c.start + c.dur;
  const diatonic = scale[deg] === fam, tonicNext = next && pcOf(next) === K;
  const falls = next && mod(pc - pcOf(next), 12) === 7;
  const dominant = fam === 'dom' || (fam === 'maj' && deg === 7);
  const M7 = rich ? 'maj7' : '', m7 = rich ? 'm7' : 'm', out = [];
  const nf = next && family(next), aim = next && { pc: pcOf(next), fam: nf };
  const at = (root, q, start, dur) => build(c, root, q, start, dur);
  const add = (kind, depth, gain, parts, aimed = null) => {
    if (opening && !parts[0].kept) return;                       // the first thing heard is the tune's own home chord
    let sum = 0, total = 0;
    for (const p of parts) {
      if (p.dur < least - EPS) return;
      const s = p.kept ? .8 : support(p, t, unit);
      if (s === null || (!p.kept && bass.length && !overBass(p, bass, unit))) return;
      if (!p.kept) { sum += s * p.dur; total += p.dur; }
    }
    const held = total ? sum / total : .7;
    if (held < .45) return;
    out.push({ kind, depth, gain: gain * (.55 + .6 * held), aim: aimed, parts: parts.map(({ kept, ...p }) => p), in: ends(parts[0]), out: ends(parts[parts.length - 1]) });
  };
  const keep = dur => ({ ...c, dur, kept: true });
  // Where a chord may hand over: halfway, or with one beat left. Always on a beat.
  const cuts = [...new Set([c.dur / 2, unit, c.dur - unit].map(x => Math.round(x * 1e6) / 1e6))]
    .filter(x => x >= least - EPS && c.dur - x >= least - EPS && x <= c.dur / 2 + EPS && Math.abs((end - x) / unit - Math.round((end - x) / unit)) < EPS);
  const link = (kind, depth, gain, root, qs, target = aim, slash = null) => cuts.forEach((x, n) => {
    for (const q of qs) {
      const before = out.length;
      add(kind, depth, gain - n * .05, [keep(c.dur - x), { ...(slash ? { ...c, bass: slash, start: end - x, dur: x } : at(root, q, end - x, x)) }], target);
      if (out.length > before) break;
    }
  });

  /* ---- the same job, another chord */
  if (diatonic && !dominant && !last) {
    const relatives = fam === 'maj' ? [[5, 9, 'min', deg === 7 ? 0 : 1], [2, 4, 'min', .55]] : fam === 'min' ? [[2, 3, 'maj', .8], [5, 8, 'maj', .65]] : [];
    for (const [letters, semis, to, gain] of relatives) {
      const d = mod(deg + semis, 12);
      if (scale[d] !== to || d === 7 || !gain) continue;
      const root = rootAbove(c.root, letters, semis), q = to === 'min' ? m7 : M7;
      if (!opening) add('relative', 1, gain, [at(root, q, c.start, c.dur)]);
      cuts.slice(0, 1).forEach(x => add('join', 1, gain * .9, [keep(c.dur - x), at(root, q, end - x, x)]));
    }
    if (minor && deg === 5 && !opening) add('relative', 1, .9, [at(rootAbove(c.root, 5, 9), 'm7b5', c.start, c.dur)]);
  }
  /* ---- a ii in front of a V */
  if (dominant && next && (falls || deg === 7)) {
    const two = nf === 'min' && falls ? 'm7b5' : m7, half = c.dur / 2;
    add('two', 1, 1.05, [at(rootAbove(c.root, 4, 7), two, c.start, half), { ...keep(half), start: c.start + half }], aim);
  }
  /* ---- the chord stays and the bass walks to the next one */
  if (next && !next.bass && (fam === 'maj' || fam === 'min') && !dominant) {
    const gap = mod(pcOf(next) - pc, 12), third = chordTones(c)[1];
    if (gap === 5 && fam === 'maj') link('bass', 1, .85, null, [null], aim, { l: third.l, a: third.a });
    if (diatonic && (gap === 9 || gap === 8)) {
      const down = [1, 2].map(n => mod(deg - n, 12)).find(d => (minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).includes(d));
      const step = rootAbove(c.root, 6, mod(down - deg, 12));
      link('bass', 1, .9, null, [null], aim, { l: step.l, a: step.a });
    }
  }
  if (next && !next.bass && !['other', 'dim', 'half'].includes(nf)) {
    /* ---- the next chord's own V */
    const five = rootAbove(next.root, 4, 7), fivePc = pcOf({ root: five });
    if (fivePc !== pc || !dominant) {
      if (tonicNext) { if (!dominant && !(minor && deg === 2)) link('home', 1, .75, five, ['7']); }
      else link('secondary', 2, 1, five, ['7']);
    }
    const two = rootAbove(next.root, 1, 2), twoQ = nf === 'min' ? 'm7b5' : m7;
    if (!dominant && !tonicNext && pcOf({ root: two }) !== pc) {
      const q = c.dur / 4;
      add('chain', 2, 1.1, [keep(c.dur / 2), at(two, twoQ, c.start + 2 * q, q), at(five, '7', c.start + 3 * q, q)], aim);
      if (!opening && chart[i - 1] && pcOf(chart[i - 1]) === pc)
        add('chain', 3, 1.1, [at(two, twoQ, c.start, c.dur / 2), at(five, '7', c.start + c.dur / 2, c.dur / 2)], aim);
    }
    /* ---- the dominant a tritone away */
    const flat = rootAbove(next.root, 1, 1);
    if (dominant && falls) {
      add('tritone', 3, 1.1, [at(flat, '7', c.start, c.dur)], aim);
      link('tritone', 3, 1, flat, ['7']);
    } else if (!dominant && mod(pcOf(next) - pc, 12) !== 11) link('slide', 3, .8, flat, ['7']);
  }
  /* ---- passing diminished chords */
  if (next && !next.bass && (fam === 'maj' || fam === 'min')) {
    const gap = mod(pcOf(next) - pc, 12);
    if (gap === 2 && ['maj', 'min', 'dom'].includes(nf)) link('dimUp', 2, 1.2, rootAbove(c.root, 0, 1), ['dim7']);
    if (gap === 10 && fam === 'min' && nf === 'min') link('dimDown', 2, 1.2, rootAbove(c.root, 0, -1), ['dim7']);
    if (!minor && deg === 5 && fam === 'maj' && tonicNext && nf === 'maj') link('dimFour', 2, 1, rootAbove(c.root, 0, 1), ['dim7']);
  }
  /* ---- chords borrowed from the parallel key */
  if (!minor) {
    if (deg === 5 && fam === 'maj' && tonicNext) {
      link('minorFour', 2, 1.2, c.root, [m7 === 'm7' ? 'm6' : 'm', 'm']);
      add('minorFour', 2, .85, [at(c.root, m7 === 'm7' ? 'm6' : 'm', c.start, c.dur)], aim);
    }
    if (deg === 2 && fam === 'min' && next && mod(pcOf(next) - K, 12) === 7) add('minorTwo', 2, 1.15, [at(c.root, 'm7b5', c.start, c.dur)], aim);
    if (dominant && tonicNext && nf === 'maj' && deg === 7) {
      const home = next.root, flat7 = rootAbove(home, 6, 10), four = rootAbove(home, 3, 5);
      add('backdoor', 2, 1.2, [at(four, m7, c.start, c.dur / 2), at(flat7, '7', c.start + c.dur / 2, c.dur / 2)], aim);
      add('backdoor', 2, .95, [at(flat7, '7', c.start, c.dur)], aim);
      add('climb', 3, 1.3, [at(rootAbove(home, 5, 8), '', c.start, c.dur / 2), at(flat7, '', c.start + c.dur / 2, c.dur / 2)], aim);
    }
    const prev = chart[i - 1];
    if (deg === 0 && fam === 'maj' && !last && i < chart.length - 2 && prev && mod(pcOf(prev) - K, 12) === 7 && !opening)
      add('surprise', 3, 1, [at(rootAbove(c.root, 5, 8), M7, c.start, c.dur)]);
  } else {
    if (last && deg === 0 && fam === 'min') add('picardy', 2, 1.1, [at(c.root, '', c.start, c.dur)]);
    if (deg === 5 && fam === 'min' && next && mod(pcOf(next) - K, 12) !== 7 && !opening) add('dorianFour', 2, .8, [at(c.root, rich ? '7' : '', c.start, c.dur)]);
    if (deg === 5 && fam === 'min' && next && mod(pcOf(next) - K, 12) === 7) add('flatTwo', 3, 1, [at(rootAbove(c.root, 5, 8), M7, c.start, c.dur)], aim);
  }
  return out;
}

/* ================================================================ one route through the tune */
const LEAP = [0, .1, .1, .25, .25, 0, .7];                       // how the roots move: steps and fifths are smoothest
const wobble = (i, kind, take) => {                              // the same "random" choice every time a version is asked for
  let h = 2166136261 ^ (take * 7919 + i * 104729);
  for (const ch of kind) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const cache = new WeakMap();

export function planReharm(t, settings, { locked = null, bass = null } = {}) {
  const level = LEVELS[settings.reharm];
  if (!level || !level.depth || !t.chords.length) return { chords: t.chords, changes: [] };
  const take = Number(settings.reharmTake) || 0, sig = [settings.reharm, take, bass ? 'bass' : ''].join('|');
  if (!cache.has(t)) cache.set(t, new Map());
  const kept = cache.get(t);
  if (!kept.has(sig)) kept.set(sig, plan(t, level, take, bass || []));
  return settle(t.chords, kept.get(sig), locked || {});
}
/* The student's own bars win, and the rest of the plan stays as it was. Only a chord that was leading into something no
   longer there goes back to the original; that is checked from the end, because the chord before it may have led there. */
function settle(chart, path, locked) {
  const chords = [], changes = [], mine = Object.entries(locked).filter(([, list]) => list.length);
  for (let i = chart.length - 1; i >= 0; i--) {
    const c = chart[i];
    if (locked[c.bar]) continue;
    const later = mine.map(([, list]) => list[0]).filter(x => x.start > c.start).sort((a, b) => a.start - b.start)[0];
    const next = later && (!chords[0] || later.start < chords[0].start) ? later : chords[0] || null;
    let x = path[i];
    if (x.aim && !(next && !next.bass && pcOf(next) === x.aim.pc && family(next) === x.aim.fam)) x = { kind: null, parts: [c] };
    chords.unshift(...x.parts);
    if (x.kind) changes.unshift({ bar: c.bar, kind: x.kind, old: c, parts: x.parts, next });
  }
  return { chords, changes };
}

// The best candidate for every chord, taken together.
function plan(t, level, take, bass) {
  const chart = t.chords;
  const tune = { ...t, events: t.events || [] }, unit = beatUnit(t);
  // Gentle never asks for a chord on every beat, except in three, where a bar only splits 2 + 1.
  const ctx = { t: tune, unit, least: level.depth === 1 && t.M >= 4 ? 2 : unit, bass };
  // The first time a bar is heard it says what the tune is; when it comes back it has more room to change.
  const heard = new Set(), again = chart.map(c => {
    const id = chordName(c) + '|' + tune.events.filter(e => e.start >= c.start - EPS && e.start < c.start + c.dur - EPS).map(e => (e.p ? e.p.midi : 'r') + ':' + (e.start - c.start).toFixed(2)).join();
    const back = heard.has(id); heard.add(id); return back;
  });
  const plain = chart.map(c => ({ kind: null, depth: 0, gain: 0, parts: [c], aim: null, in: ends(c), out: ends(c) }));
  // First what could stand in place of each chord, so that the chords before it can lead there too.
  const near = i => i + 1 < chart.length ? chart[i + 1] : null;
  const allowed = list => list.filter(x => x.depth <= level.depth);
  const first = chart.map((c, i) => allowed(candidates(chart, i, near(i), ctx)));
  const options = chart.map((c, i) => {
    const found = [plain[i], ...first[i]], seen = new Set();
    for (const x of first[i + 1] || []) {
      const head = x.parts[0];
      if (!['relative', 'minorTwo', 'surprise', 'flatTwo', 'dorianFour'].includes(x.kind) || seen.has(chordName(head))) continue;
      seen.add(chordName(head));
      found.push(...allowed(candidates(chart, i, head, ctx)).filter(y => y.aim));
    }
    const calm = c.start < t.M - EPS ? .6 : 1, still = i && pcOf(chart[i - 1]) === pcOf(c);
    return found.map(x => x.kind ? { ...x, gain: x.gain * calm * (again[i] ? 1.25 : .95) * (still ? 1.35 : 1) * 
      // Equal bars would all change or all stay, so later ones weigh a little more; another version shuffles the weights.
      (1 + .1 * i / chart.length + .06 * wobble(i, x.kind, 0)) * (take ? .45 + 1.1 * wobble(i, x.kind + x.parts.length, take) : 1) } : x);
  });
  const moves = (a, b, i) => {
    const from = a.out, to = b.in;
    if (a.aim && (to.pc !== a.aim.pc || to.fam !== a.aim.fam || to.bass)) return Infinity;
    if (!a.kind && !b.kind) return 0;
    const was = mod(plain[i].in.pc - plain[i - 1].in.pc, 12), now = mod(to.pc - from.pc, 12);
    let cost = LEAP[Math.min(now, 12 - now)];
    if (now === 0 && was !== 0) cost += 1.4;                     // a swap must not flatten a change the tune had
    if (from.fam === 'dom' && !a.aim && now !== was && ![5, 11, 2, 1].includes(now)) cost += 1.2;
    if (a.kind && a.kind === b.kind) cost += .35;
    return cost;
  };
  const worn = {};                                               // ideas used too often so far are worth less
  const worth = (x, price) => x.kind ? x.gain * (worn[KIND[x.kind]] || 1) - price : 0;
  const route = price => {
    let best = options[0].map(x => ({ score: worth(x, price), back: null, x }));
    for (let i = 1; i < options.length; i++) best = options[i].map(x => {
      let top = null;
      for (const a of best) {
        const score = a.score - moves(a.x, x, i);
        if (!top || score > top.score + 1e-9) top = { score, back: a };
      }
      return { score: top.score + worth(x, price), back: top.back, x };
    });
    let at = best.filter(b => !b.x.aim).reduce((a, b) => b.score > a.score + 1e-9 ? b : a), path = [];
    for (; at; at = at.back) path.unshift(at.x);
    return path;
  };
  const bars = new Set(chart.map(c => c.bar)).size;
  const share = path => new Set(path.flatMap((x, i) => x.kind ? [chart[i].bar] : [])).size / bars;
  // What a change costs is set so that about the level's share of bars change, never more.
  const afford = () => {
    let low = 0, high = 3, path = route(0);
    if (share(path) <= level.share) return path;
    path = plain;
    for (let n = 0; n < 9; n++) {
      const mid = (low + high) / 2, tried = route(mid);
      if (share(tried) > level.share) low = mid; else { high = mid; path = tried; }
    }
    return path;
  };
  let path = afford();
  for (let round = 0; round < 2; round++) {
    const used = path.filter(x => x.kind), count = {};
    used.forEach(x => { count[KIND[x.kind]] = (count[KIND[x.kind]] || 0) + 1; });
    const often = Object.keys(count).filter(k => used.length > 3 && count[k] / used.length > .4);
    if (!often.length) break;
    often.forEach(k => { worn[k] = (worn[k] || 1) * .8; });
    path = afford();
  }
  return path;
}

/* What could happen to chord i of a chart, best first: for the "Other chords that fit" list. `t` needs key, meter, M and
   events in the chart's key. */
export function suggest(t, chart, i, { bass = [], most = 6 } = {}) {
  if (!chart[i] || !chart[i].dur) return [];
  const tune = { ...t, events: t.events || [] }, seen = new Set(), kinds = {};
  return candidates(chart, i, chart[i + 1] || null, { t: tune, unit: beatUnit(t), bass }).sort((a, b) => b.gain - a.gain)
    .filter(x => {
      const id = x.parts.map(chordName).join(' ');
      if (seen.has(id) || (kinds[x.kind] = (kinds[x.kind] || 0) + 1) > (x.kind === 'relative' ? 2 : 1)) return false;
      return seen.add(id);
    }).slice(0, most).map(x => ({ kind: x.kind, depth: x.depth, old: chart[i], parts: x.parts, next: chart[i + 1] || null }));
}

/* ================================================================ why it works, in plain words */
const note = p => LETTERS[p.l] + ACC[p.a];
const and = list => list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
export const KIND = { relative: 'Relative chord', join: 'Relative chord', two: 'ii–V', bass: 'Passing bass note', home: 'Dominant', secondary: 'Secondary dominant',
  chain: 'ii–V to the next chord', tritone: 'Tritone substitution', slide: 'Tritone substitution', dimUp: 'Passing chord', dimDown: 'Passing chord', dimFour: 'Passing chord',
  minorFour: 'Borrowed chord', minorTwo: 'Borrowed chord', backdoor: 'Borrowed chord', climb: 'Borrowed chords', surprise: 'Borrowed chord', picardy: 'Borrowed chord',
  dorianFour: 'Borrowed chord', flatTwo: 'Borrowed chord' };
export function moveChange(change, from, to) {
  const go = c => c && shiftChord(c, from, to);
  return { ...change, old: go(change.old), parts: change.parts.map(go), next: go(change.next) };
}
// `key` is the key the change is written in; `names` gives the chord as the sheet prints it, if other settings enriched it.
export function whyChange({ kind, old, parts, next }, key, names = chordName) {
  const made = parts[parts.length - 1], n = names(made), o = names(old), to = next ? names(next) : '';
  const shared = (a, b) => and(chordTones(a).filter(x => chordTones(b).some(y => y.pc === x.pc)).map(note));
  const third = c => note(chordTones(c)[1]), other = note(key) + (key.minor ? ' major' : ' minor');
  const outside = c => chordTones(c).filter(x => !(key.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11]).includes(mod(x.pc - keyPc(key), 12))).map(note);
  switch (kind) {
    case 'relative': return n + ' and ' + o + ' share ' + shared(old, made) + ', so ' + n + ' can do the same job. It sounds ' + (family(made) === 'maj' ? 'brighter.' : 'darker.');
    case 'join': return n + ' takes over halfway. It shares ' + shared(old, made) + ' with ' + o + ', so the bar moves but the tune still fits.';
    case 'two': return names(parts[0]) + ' gets ready for ' + n + '. Together they are a ii–V, the most common move in jazz.';
    case 'bass': return 'The chord stays. Only the bass moves, to ' + note(made.bass) + ', one step from ' + (next ? note(next.root) : 'the next chord') + '.';
    case 'home': return n + ' is the V of ' + to + ', the home chord. Its ' + third(made) + ' wants to rise to ' + note(next.root) + '.';
    case 'secondary': return n + ' is the V of ' + to + '. Its ' + third(made) + ' pulls up a half step to ' + note(next.root) + '.';
    case 'chain': return names(parts[parts.length - 2]) + '–' + n + ' is a ii–V that leads to ' + to + ', as if ' + to + ' were home.';
    case 'tritone': return n + ' shares ' + and(chordTones(made).filter((x, i) => i === 1 || i === 3).map(note)) + ' with the usual dominant, and its bass slides down a half step to ' + note(next.root) + '.';
    case 'slide': return n + ' sits a half step above ' + to + ', so everything slides down into it.';
    case 'dimUp': return n + ' fills the gap. The bass climbs by half steps: ' + [old.root, made.root, next.root].map(note).join('–') + '.';
    case 'dimDown': return n + ' fills the gap. The bass falls by half steps: ' + [old.root, made.root, next.root].map(note).join('–') + '.';
    case 'dimFour': return 'The bass climbs from ' + note(old.root) + ' to ' + note(made.root) + ', reaching for the 5th of ' + to + '.';
    case 'minorFour': return n + ' is borrowed from ' + other + '. Listen for ' + outside(made)[0] + ' falling a half step.';
    case 'minorTwo': return n + ' is borrowed from ' + other + '. Its ' + outside(made)[0] + ' makes the way home sound darker.';
    case 'backdoor': return n + ' is borrowed from ' + other + '. It steps up to ' + to + ' instead of falling a fifth. Players call it the backdoor.';
    case 'climb': return names(parts[0]) + ' and ' + n + ' are borrowed from ' + other + '. The bass climbs by whole steps to ' + note(next.root) + '.';
    case 'surprise': return 'The ear expects ' + o + '. ' + n + ', borrowed from ' + other + ', keeps ' + shared(old, made) + ' and puts off the ending.';
    case 'picardy': return 'The last chord turns major. Its ' + third(made) + ' is borrowed from ' + other + '. This ending is called a Picardy third.';
    case 'dorianFour': return n + ' is major here, borrowed from ' + other + '. Its ' + third(made) + ' brightens the tune.';
    case 'flatTwo': return n + ' is built a half step above home. Its ' + note(made.root) + ' leans toward ' + to + '. It is called a Neapolitan chord.';
  }
  return '';
}
