import { mod, near, EPS } from './pitches.mjs';
import { toneInfo } from './chords.mjs';
import { voiceChords } from './voicing.mjs';
import { rootOf, makeRoom, lowerBass } from './ensemble-space.mjs';
import { bandBars } from './band.mjs';
import { arrange } from './ensemble.mjs';
import { perform, articulate } from './performance.mjs';

/* The whole band, one part made with the others in mind. Pure: events in the tune's own beats.
   Who is in the band (sitOut), what the others do about an empty chair, piano and guitar sharing the chords, how the
   band grows from one time through to the next, and room for the tune (ensemble-space.mjs). */
export const PLAYERS_IN_BAND = ['chords', 'bass', 'drums'];
export const SHAPES = {
  steady: { label: 'Steady', about: 'The band plays at the same strength all the way.' },
  build: { label: 'Build up', about: 'The band starts small and adds more each time around. With Loop off, it grows from the start of the tune to the end.' },
};
export const sitting = list => new Set((Array.isArray(list) ? list : []).filter(x => PLAYERS_IN_BAND.includes(x)));

/* ---------------------------------------------------------------- piano and guitar together
   They split the job: one keeps the time, the other holds or answers. [beat, length] of the guitar's strums. */
const STRUMS = {
  swing: [[0, .42], [1, .42], [2, .42], [3, .42]], jazzwaltz: [[0, .42], [1, .42], [2, .42]],
  rock: [[0, .9], [1, .4], [1.5, .9], [2.5, .4], [3, .4], [3.5, .4]], twobeat: [[1, .45], [3, .45]], waltz: [[1, .6], [2, .6]], jig: [[1, .4], [1.5, .9], [2.5, .4]],
};
const HOLDS = ['rock', 'twobeat', 'waltz', 'jig'];
// Small three-note shapes in the middle of the guitar.
export function guitarShapes(chords, key) {
  return voiceChords(chords, 'shellSmooth', [], { key }).map(ms => {
    const mean = ms.reduce((a, b) => a + b, 0) / ms.length, k = 12 * Math.round((57 - mean) / 12);
    return ms.map(m => m + (ms[0] + k < 48 ? k + 12 : k));
  });
}
function addGuitar(events, { style, meter, from, to, chords, shapes, held }) {
  const out = [], at = t => { let i = 0; while (i + 1 < chords.length && chords[i + 1].start <= t + EPS) i++; return i; };
  const hit = (t, dur, vel) => {
    if (held !== null && t > held + EPS) return;
    const ci = at(t), c = chords[ci], end = Math.min(c.start + c.dur, to * meter);
    out.push({ kind: 'pno', player: 'guitar', t, ci, ms: shapes[ci], dur: near(t, held ?? -1) ? end - t : Math.min(dur, end - t), vel });
  };
  if (STRUMS[style]) for (let bar = from; bar <= to; bar++) for (const [beat, dur] of STRUMS[style]) if (beat < meter - EPS) hit((bar - 1) * meter + beat, dur, beat % 2 === 1 ? .46 : .38);
  for (const c of chords) if (c.start >= (from - 1) * meter - EPS && c.start < to * meter - EPS && !out.some(e => near(e.t, c.start)) && !HOLDS.includes(style)) hit(c.start, style === 'ballad' ? c.dur : .8, .4);
  const piano = events.filter(e => e.kind === 'pno'), rest = events.filter(e => e.kind !== 'pno');
  const first = e => near(e.t, chords[e.ci].start), keep = [];
  for (const e of piano) {
    const c = chords[e.ci], end = Math.min(c.start + c.dur, to * meter);
    if (e.reply || (held !== null && near(e.t, held))) keep.push(e);
    else if (style === 'ballad') { if (first(e)) keep.push(c.dur >= 4 - EPS && held === null ? { ...e, t: e.t + 2, dur: Math.max(.1, end - e.t - 2), answer: true } : e); }
    else if (HOLDS.includes(style)) { if (first(e)) keep.push({ ...e, dur: Math.max(e.dur, (end - e.t) * .95), vel: e.vel * .85 }); }
    else if (style === 'bossa') { if (first(e)) keep.push({ ...e, dur: Math.max(e.dur, Math.min(2, end - e.t) * .9) }); }
    else if (first(e) || (e.t % 1) > EPS) keep.push(e);                   // swing: the guitar has the beats, the piano the pushes
  }
  if (style === 'bossa') for (const e of piano) if (!first(e)) out.push({ ...e, player: 'guitar', ms: shapes[e.ci] });
  return [...rest, ...keep, ...out];
}

/* ---------------------------------------------------------------- an empty chair
   The band covers for whoever is missing, unless that is the part the student has taken. */
function cover(events, { out, mine, style, meter, chords, comp, lines }) {
  const need = who => out.has(who) && mine !== who, extra = [];
  if (need('bass') && !out.has('chords')) {
    // The left hand takes the low notes on the strong beats.
    const guitar = comp === 'guitar', floor = guitar ? 40 : 36, ceiling = guitar ? 52 : 48;
    const strong = events.filter(e => e.kind === 'bass').sort((a, b) => a.t - b.t).filter(e => {
      const beat = mod(e.t, meter), new_ = chords.some(c => near(c.start, e.t));
      return near(beat, 0) || near(beat, meter) || new_ || (meter === 4 && near(beat, 2) && style !== 'swing') || (style === 'jig' && near(beat, 1.5));
    });
    strong.forEach((e, i) => {
      let m = e.m; while (m > ceiling) m -= 12; while (m < floor) m += 12;
      const c = chords.findLast(x => x.start <= e.t + EPS) || chords[0], end = Math.min(strong[i + 1]?.t ?? Infinity, c.start + c.dur);
      extra.push({ kind: 'pno', hand: 'left', cover: 'bass', ci: chords.indexOf(c), t: e.t, ms: [m], dur: Math.max(e.dur, (end - e.t) * .9), vel: .55, player: guitar ? 'guitar' : 'piano' });
    });
  }
  if (need('chords') && !out.has('bass')) {
    // Two notes say major or minor: the bass adds the 3rd above its first note of a chord.
    for (const c of chords) {
      const e = events.find(x => x.kind === 'bass' && near(x.t, c.start));
      if (!e || c.dur < 1 - EPS) continue;
      const semis = Array.from({ length: 12 }, (_, i) => i).find(i => toneInfo(c.q, i)?.role === 'third') ?? [5, 2].find(i => toneInfo(c.q, i));
      if (semis === undefined) continue;
      const free = m => m >= 50 && m <= 64 && (m - e.m >= 7 || (e.m >= 48 && m - e.m >= 3)) && !lines.some(x => x.start <= e.t + EPS && x.end > e.t + EPS && Math.abs(x.midi - m) <= 1);
      const m = Array.from({ length: 65 }, (_, i) => i).find(i => mod(i - rootOf(c) - semis, 12) === 0 && free(i));
      if (m === undefined) continue;
      extra.push({ kind: 'bass', cover: 'chords', t: e.t, m, dur: Math.min(1.8, c.dur * .9), vel: .5 });
    }
  }
  if (need('drums') && !out.has('chords') && ['swing', 'jazzwaltz'].includes(style)) {
    // Short soft chords where the hi-hat would close.
    const busy = events.filter(e => e.kind === 'pno'), from = Math.min(...events.map(e => e.t)), to = Math.max(...events.map(e => e.t));
    for (let bar = Math.floor((from + EPS) / meter); bar * meter <= to; bar++) for (const beat of meter === 4 ? [1, 3] : [1]) {
      const t = bar * meter + beat, near_ = busy.find(e => e.t <= t + EPS && e.t + e.dur > t - .1);
      if (t < from - EPS || t > to + EPS || near_ || busy.some(e => Math.abs(e.t - t) < .3)) continue;
      const c = chords.findLast(x => x.start <= t + EPS), model = c && busy.find(e => chords[e.ci] === c && e.player !== 'guitar');
      if (model) extra.push({ ...model, t, dur: .28, vel: .34, time: true, reply: false });
    }
  }
  return extra;
}

/* ---------------------------------------------------------------- the whole band grows together */
export function strengthAt(bar, { shape, loop, pass, bars }) {
  if (shape !== 'build') return 1;
  if (loop) return Math.min(2, pass);
  return bars < 6 ? 1 : Math.min(2, Math.floor(3 * Math.floor((bar - 1) / 4) * 4 / bars));    // changes on a new phrase
}
function grow(events, o) {
  if (o.shape !== 'build') return events;
  const { style, meter, chords, sections } = o, jazz = ['swing', 'jazzwaltz'].includes(style), out = [];
  const starts = t => chords.some(c => near(c.start, t));
  for (const e of events) {
    const bar = 1 + Math.floor((e.t + EPS) / meter), level = strengthAt(bar, o), beat = e.t - (bar - 1) * meter;
    if (level === 1) { out.push(e); continue; }
    if (level === 2) { out.push({ ...e, vel: Math.min(1, e.vel * 1.12) }); continue; }
    // The quiet start: a bass "in two", chords only where they change, no fills.
    if (e.fill || e.reply || e.name === 'crash') continue;
    if (e.kind === 'pno' && !e.cover && !e.answer && !starts(e.t) && !near(beat, 0) && !(style === 'waltz' || style === 'jig' || style === 'twobeat')) continue;
    if (e.kind === 'bass' && !starts(e.t) && !near(beat, 0) && !(meter === 4 && near(beat, 2)) && !(style === 'jig' && near(beat, 1.5))) continue;
    if (e.kind === 'drum' && (beat % 1) > EPS && style !== 'jig') continue;
    out.push({ ...e, vel: e.vel * (e.kind === 'drum' ? .62 : .84) });
  }
  // A bass note that lost its neighbours rings until the next one.
  const line = out.filter(e => e.kind === 'bass').sort((a, b) => a.t - b.t), longer = new Map();
  line.forEach((e, i) => {
    const bar = 1 + Math.floor((e.t + EPS) / meter), next = line[i + 1];
    if (strengthAt(bar, o) || !next) return;
    const c = chords.findLast(x => x.start <= e.t + EPS), end = Math.min(next.t, c ? c.start + c.dur : next.t);
    if (end - e.t > e.dur && end - e.t <= meter + EPS) longer.set(e, (end - e.t) * .92);
  });
  const result = out.map(e => longer.has(e) ? { ...e, dur: longer.get(e) } : e);
  // At full strength the drummer marks each new section and, in swing, talks back between the beats.
  if (!o.out.has('drums')) for (let bar = o.from; bar <= o.to; bar++) if (strengthAt(bar, o) === 2) {
    const b0 = (bar - 1) * meter;
    if (sections?.[bar] && !result.some(e => e.name === 'crash' && near(e.t, b0))) result.push({ kind: 'drum', name: 'crash', t: b0, vel: .34 });
    if (jazz && bar % 2 === 0) result.push({ kind: 'drum', name: 'snare', t: b0 + meter - 1.5, vel: .26 });
  }
  return result;
}

/* ---------------------------------------------------------------- the band
   lines: what is heard over the band. written: a bass line from the score, [{ start, end, midi }], when it is played.
   live: false for the MIDI file and drum exercises, which keep the plain pattern (still with room for the tune). */
export function playBand(o) {
  const { style, meter, from, to, chords, voicings, lines = [], written = null, comp = 'piano', live = true, adaptive = true, humanize = 0, pass = 0, bars, loop } = o;
  if (!chords.length) return [];
  const out = sitting(o.sitOut), low = (from - 1) * meter;
  let events = perform(bandBars(style, chords, voicings, meter, from, to), style, meter, live ? humanize : 0, pass, live);
  if (live && adaptive) events = arrange(events, { style, meter, from, to, bars, loop, pass, sections: o.sections, melody: o.melody, chords, voicings, pickup: o.pickup });
  const held = live && adaptive && !loop && to === bars ? Math.max((bars - 1) * meter, chords[lastIn(chords, to * meter)].start) : null;
  if (comp === 'both') events = addGuitar(events, { style, meter, from, to, chords, shapes: o.shapes || guitarShapes(chords, o.key), held });
  if (live) events = grow(events, { ...o, out });
  const heard = lines.filter(x => x.end > low - EPS);
  if (written && !out.has('bass')) events = events.filter(e => e.kind !== 'bass');
  else if (adaptive) events = lowerBass(events, heard, meter);
  const chair = e => e.kind === 'pno' ? 'chords' : e.kind === 'drum' ? 'drums' : 'bass';
  events = [...events.filter(e => !out.has(chair(e))), ...(adaptive ? cover(events, { out, mine: o.mine, style, meter, chords, comp, lines: heard }) : [])];
  if (adaptive) {
    const bass = (written && !out.has('bass') ? written : events.filter(e => e.kind === 'bass' || e.cover === 'bass').map(e => ({ start: e.t, end: e.t + e.dur, midi: e.m ?? e.ms[0] }))).sort((a, b) => a.start - b.start);
    const hasBass = bass.length > 0;
    if (comp === 'both') events = makeRoom(events, { chords, lines: heard, bass, hasBass, mine: e => e.kind === 'pno' && !e.cover && e.player === 'guitar' });
    const guitar = comp !== 'both' ? [] : events.filter(e => e.kind === 'pno' && e.player === 'guitar').flatMap(e => e.ms.map(midi => ({ start: e.t, end: e.t + e.dur, midi, who: 'guitar' })));
    events = makeRoom(events, { chords, lines: [...heard, ...guitar], bass, hasBass, mine: e => e.kind === 'pno' && !e.cover && !(comp === 'both' && e.player === 'guitar') });
    // A little softer while the tune moves, a little fuller while it rests.
    if (live) events = events.map(e => e.kind !== 'pno' || e.cover ? e : { ...e, vel: e.vel * (heard.some(x => x.who === 'tune' && x.start < e.t + .5 && x.end > e.t + EPS) ? .93 : 1.07) });
  }
  return live ? articulate(events, humanize, style, comp === 'guitar' ? 'guitar' : 'piano') : events;
}
function lastIn(chords, end) { let i = 0; while (i + 1 < chords.length && chords[i + 1].start < end - EPS) i++; return i; }
