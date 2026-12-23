// Adds the printed slurs, pedal marks and dynamics of a LilyPond source to scores already in the library.
//
//   node scripts/score-import/add-marks.mjs [--dry-run] [--min=85] SCORE_ID=path/to/source.events …
//
// The .events file comes from dump.ly (see import.sh). The source is lined up with the library score by its
// notes, and a mark is kept only when its first and last notes are both found, so nothing is guessed.
// A score with less than --min percent of its notes in the source is skipped.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const ROOT = new URL('../../', import.meta.url), require = createRequire(import.meta.url);
require('../../assets/js/music-notation.js');
require('../../assets/js/score-engine.js');
const engine = globalThis.ScoreEngine, LIBRARY = new URL('data/score-library.json', ROOT);
const args = process.argv.slice(2), dry = args.includes('--dry-run');
const least = Number((args.find(a => a.startsWith('--min=')) || '--min=85').slice(6)) / 100;
let text = readFileSync(LIBRARY, 'utf8');
const library = JSON.parse(text).scores;
const fraction = s => { const [a, b] = s.split('/'); return a / (b || 1); };
const LETTERS = [0, 2, 4, 5, 7, 9, 11], tick = t => Math.round(t * 96);

// One file can hold several pieces: each starts again at moment 0.
export function readEvents(source) {
  const pieces = []; let piece = null, last = Infinity;
  for (const line of source.split('\n')) {
    const c = line.split('\t');
    if (c.length < 7) continue;
    const at = fraction(c[3]) * 4, grace = fraction(c[4]) !== 0;
    if (!Number.isFinite(at)) continue;
    if (!piece || (at < last - 4 && (at < 0.001 || at < last - 40))) pieces.push(piece = { notes: [], marks: [], levels: [] });
    last = at;
    if (c[0] === 'note') piece.notes.push({ at, grace, staff: c[5], voice: c[6], midi: 12 * (+c[9] + 5) + LETTERS[+c[7]] + Math.round(fraction(c[8]) * 2) });
    else if (['dyn', 'cresc', 'dim'].includes(c[0])) {
      // "hidden": in the source for its MIDI file, not printed. It still ends a hairpin.
      const hidden = c[c.length - 1] === 'hidden';
      if ((c[0] !== 'dyn' || /^[pmfsrz]{1,5}$/.test(c[7]))) piece.levels.push({ kind: c[0], hidden, at, grace: fraction(c[4]), staff: c[5], voice: c[6], ...(c[0] === 'dyn' ? { text: c[7] } : { start: +c[7] < 0, word: c[8] === 'text' }) });
    }
    else if (['slur', 'phrase', 'ped'].includes(c[0])) piece.marks.push({ kind: c[0], at, grace: fraction(c[4]), staff: c[5], voice: c[6], start: +c[7] < 0, id: c[9] || '' });
  }
  return pieces;
}

// A set of variations may be one score per variation: put them on one line, far apart, for the matcher to pick from.
function joined(pieces) {
  const move = (list, i) => list.map(x => ({ ...x, at: x.at + i * 100000, voice: i + '/' + x.voice }));
  return { notes: pieces.flatMap((p, i) => move(p.notes, i)), marks: pieces.flatMap((p, i) => move(p.marks, i)), levels: pieces.flatMap((p, i) => move(p.levels, i)) };
}

// Finds where each measure sits in the source: `shift` is library time minus source time. Repeats may be written
// out in one and not the other, so the shift may change from one measure to the next, at a price. Guitar music
// can also be written an octave from where the library puts it (`octave`).
const JUMP = 6;
export function align(model, notes) {
  const theirs = new Set(notes.filter(n => !n.grace).map(n => tick(n.at) + ':' + n.midi)), starts = new Map();
  notes.forEach(n => { if (!n.grace) (starts.get(n.midi) || starts.set(n.midi, []).get(n.midi)).push(tick(n.at)); });
  const bars = model.barStart.slice(0, model.count).map((_, bi) => model.staves.flatMap(st => st.bars[bi].events.filter(e => e.kind === 'note').flatMap(e => e.pitches.map(p => ({ at: tick(e.abs), midi: p.midi })))));
  const count = bars.reduce((n, b) => n + b.length, 0);
  let best = { cover: 0 };
  for (const octave of [0, 12, -12]) {
    const votes = new Map();
    bars.flat().forEach(n => (starts.get(n.midi + octave) || []).forEach(at => votes.set(n.at - at, (votes.get(n.at - at) || 0) + 1)));
    const shifts = [...votes].sort((x, y) => y[1] - x[1]).slice(0, 40).map(v => v[0]);
    if (!shifts.length) continue;
    let cost = shifts.map(() => 0); const back = [];
    const missed = bars.map(bar => shifts.map(s => bar.filter(n => !theirs.has(n.at - s + ':' + (n.midi + octave))).length));
    missed.forEach(miss => {
      const low = cost.indexOf(Math.min(...cost)), from = cost.map((c, i) => (c <= cost[low] + JUMP ? i : low));
      back.push(from);
      cost = cost.map((c, i) => Math.min(c, cost[low] + JUMP) + miss[i]);
    });
    let at = cost.indexOf(Math.min(...cost)), lost = 0; const path = [];
    for (let bi = bars.length - 1; bi >= 0; bi--) { path[bi] = shifts[at] / 96; lost += missed[bi][at]; at = back[bi][at]; }
    const cover = 1 - lost / count;
    if (cover > best.cover + 0.02) best = { cover, octave, runs: path.reduce((runs, shift, bi) => {
      const last = runs[runs.length - 1], end = model.barStart[bi] + model.staves[0].bars[bi].length;
      if (last && last.shift === shift) last.to = end; else runs.push({ shift, from: model.barStart[bi], to: end });
      return runs;
    }, []) };
  }
  return best;
}

export function marksFor(model, piece, fit) {
  const events = new Map();
  model.staves.forEach((st, si) => st.bars.forEach(b => b.events.forEach(e => {
    if (e.kind !== 'note') return;
    const key = tick(e.abs); (events.get(key) || events.set(key, []).get(key)).push({ e, si });
  })));
  const theirs = new Map();
  piece.notes.forEach(n => { if (n.grace) return; const key = n.voice + tick(n.at); (theirs.get(key) || theirs.set(key, []).get(key)).push(n.midi); });
  const find = (mark, shift, si) => {
    const pitches = theirs.get(mark.voice + tick(mark.at)) || [];
    return (events.get(tick(mark.at + shift)) || []).find(x => (si == null || x.si === si) && x.e.pitches.some(p => pitches.includes(p.midi + fit.octave)));
  };
  const place = at => {
    let bar = model.barStart.findIndex((s, i) => at < s + model.staves[0].bars[i].length - 0.004);
    if (bar < 0) bar = model.count - 1;
    return (bar + 1) + ':' + +Math.max(0, at - model.barStart[bar]).toFixed(3);
  };
  const slurs = model.staves.map(st => st.voices.map(() => new Map())), pedal = new Map(), open = new Map(), pairs = [];
  let lost = 0, seen = 0;
  piece.marks.slice().sort((a, b) => a.at - b.at || a.grace - b.grace || a.start - b.start).forEach(mark => {
    const key = mark.kind + (mark.kind === 'ped' ? '' : mark.voice + mark.id);   // one pedal, whichever staff prints it
    if (mark.start) { if (!(mark.kind === 'ped' && open.has(key))) open.set(key, mark); return; }
    const from = open.get(key);
    open.delete(key);
    if (!from) return;
    // A slur ending on a grace note before the beat ends, for us, on the main note before that.
    const to = mark.grace < 0 && mark.kind !== 'ped' ? { ...mark, at: Math.max(from.at, ...piece.notes.filter(n => !n.grace && n.voice === mark.voice && n.at < mark.at - 0.01).map(n => n.at)) } : mark;
    if (to.at - from.at >= 0.01) pairs.push([from, to]);      // not a slur from a grace note to its own main note
  });
  fit.runs.forEach(({ shift, from: begin, to: end }) => pairs.forEach(([from, to]) => {
    const on = from.at + shift, off = to.at + shift;
    if (on < begin - 0.004 || on > end - 0.004) return;                  // in another section, or outside an excerpt
    if (from.kind === 'ped') {
      const up = Math.min(end, off), bar = model.barStart.findIndex((s, i) => Math.abs(s + model.staves[0].bars[i].length - up) < 0.004);
      pedal.set(tick(on), [on, place(on) + '-' + (up === end ? (bar + 1) + ':' + +model.staves[0].bars[bar].length.toFixed(3) : place(up))]);
      return;
    }
    if (off > end + 0.004) return;
    seen++;
    const a = find(from, shift), z = a && find(to, shift, a.si);
    if (!a || !z || z.e.abs <= a.e.abs) { lost++; return; }
    slurs[a.si][a.e.voice].set(a.e.abs + ':' + z.e.abs, [a.e.abs, place(a.e.abs) + '-' + place(z.e.abs)]);
  }));
  // Each staff of the source belongs with the library staff that holds most of its notes.
  const home = new Map();
  fit.runs.forEach(({ shift, from: begin, to: end }) => piece.notes.forEach(n => {
    const on = n.at + shift;
    if (n.grace || on < begin - 0.004 || on > end - 0.004) return;
    (events.get(tick(on)) || []).forEach(({ e, si }) => {
      if (!e.pitches.some(p => p.midi + fit.octave === n.midi)) return;
      const votes = home.get(n.staff) || home.set(n.staff, model.staves.map(() => 0)).get(n.staff); votes[si]++;
    });
  }));
  // A line of dynamics with no notes of its own is printed between a pianist's hands.
  const staffOf = name => { const votes = home.get(name); return votes ? votes.indexOf(Math.max(...votes)) : model.staves.findIndex(st => /piano/i.test(st.instrument || model.score.instrument || '')); };
  const wedges = [], growing = new Map();
  const close = (key, at) => { const from = growing.get(key); growing.delete(key); if (from && at - from.at > 0.05) wedges.push([from, at]); };
  (piece.levels || []).slice().sort((a, b) => a.at - b.at || a.grace - b.grace || (a.start ? 1 : 0) - (b.start ? 1 : 0)).forEach(level => {
    const key = level.staff + level.voice;
    close(key, level.at);                     // a hairpin runs until it is closed, or the next mark
    if (level.start && !level.hidden) growing.set(key, level);
  });
  const dynamics = model.staves.map(() => new Map());
  const printed = (si, on) => model.staves[si].bars.some((b, bi) => b.events.some(e => e.dyn && Math.abs(model.barStart[bi] + e.start - on) < 0.01));
  fit.runs.forEach(({ shift, from: begin, to: end }) => {
    (piece.levels || []).forEach(level => {
      const on = level.at + shift, si = staffOf(level.staff);
      if (level.kind !== 'dyn' || level.hidden || si < 0 || on < begin - 0.004 || on > end - 0.004 || printed(si, on)) return;
      dynamics[si].set(tick(on), [on, place(on) + '=' + level.text]);
    });
    wedges.forEach(([from, at]) => {
      const on = from.at + shift, off = Math.min(end, at + shift), si = staffOf(from.staff);
      if (si < 0 || on < begin - 0.004 || on > end - 0.004 || off - on < 0.05) return;
      const until = off > model.total - 0.004 ? model.count + ':' + +model.staves[0].bars[model.count - 1].length.toFixed(3) : place(off);
      dynamics[si].set(tick(on) + '-', [on, place(on) + '-' + until + (from.word ? from.kind : from.kind === 'cresc' ? '<' : '>')]);
    });
  });
  return { dynamics: dynamics.map(m => [...m.values()].sort((x, y) => x[0] - y[0]).map(x => x[1]).join(' ')), slurs: slurs.map(v => v.map(m => [...m.values()].sort((x, y) => x[0] - y[0]).map(x => x[1]).join(' '))), pedal: [...pedal.values()].sort((x, y) => x[0] - y[0]).map(x => x[1]).join(' '), lost, seen };
}

// The library keeps its own layout, so marks are written into its text beside the notes they belong to.
function write(id, marks) {
  const begin = text.indexOf('\n    ' + JSON.stringify(id) + ': {'), end = text.indexOf('\n    }', begin);
  let body = text.slice(begin, end), from = 0;
  library[id].staves.forEach((staff, si) => (staff.voices || [staff]).forEach((voice, vi) => {
    const line = '"notes": ' + JSON.stringify(voice.notes), at = body.indexOf(line, from);
    if (at < 0) throw new Error(id + ': notes not found in the file');
    from = at + line.length;
    if (!marks.slurs[si][vi] || voice.slurs || library[id].expressions?.slurs) return;
    const added = ',' + body.slice(body.lastIndexOf('\n', at), at) + '"slurs": ' + JSON.stringify(marks.slurs[si][vi]);
    body = body.slice(0, from) + added + body.slice(from); from += added.length;
  }));
  if (marks.dynamics.some(Boolean) && !library[id].dynamics) {
    const list = marks.dynamics.slice(0, marks.dynamics.findLastIndex(Boolean) + 1);
    body = body.replace('\n      "staves":', () => '\n      "dynamics": [\n' + list.map(l => '        ' + JSON.stringify(l)).join(',\n') + '\n      ],\n      "staves":');
  }
  if (marks.pedal && !library[id].pedal) body = body.replace('\n      "staves":', () => '\n      "pedal": ' + JSON.stringify(marks.pedal) + ',\n      "staves":');
  text = text.slice(0, begin) + body + text.slice(end);
}

function main() {
  for (const pair of args.filter(a => a.includes('=') && !a.startsWith('--'))) {
    const id = pair.slice(0, pair.indexOf('=')), file = pair.slice(id.length + 1);
    if (!library[id]) throw new Error('no score called ' + id);
    const model = engine.prepare({ ...library[id], id }); engine.analyse(model);
    let best = { cover: 0 };
    const pieces = readEvents(readFileSync(file, 'latin1')), attempt = piece => { const fit = align(model, piece.notes); if (fit.cover > best.cover) best = { ...fit, piece }; };
    pieces.forEach(attempt);
    if (best.cover < 0.85 && pieces.length > 1) attempt(joined(pieces));
    if (best.cover < least) { console.log(`${id}: only ${Math.round(best.cover * 100)}% of its notes are in the source, skipped`); continue; }
    const marks = marksFor(model, best.piece, best), count = marks.slurs.flat().reduce((n, s) => n + (s ? s.split(' ').length : 0), 0);
    console.log(`${id}: notes ${Math.round(best.cover * 100)}%${best.runs.length > 1 ? ' in ' + best.runs.length + ' sections' : ''}${best.octave ? ', an octave apart' : ''}, ${count} slurs (${marks.lost} of ${marks.seen} without both notes), ${marks.pedal ? marks.pedal.split(' ').length : 0} pedal marks, ${marks.dynamics.join(' ').split(' ').filter(Boolean).length} dynamics`);
    if (!dry && (count || marks.pedal || marks.dynamics.some(Boolean))) write(id, marks);
  }
  if (!dry) { JSON.parse(text); writeFileSync(LIBRARY, text); }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
