// Four ways to read one score, by grade: what each shows, and listening questions made from the notes. Pure; needs an analysed model.
// A question is asked only when its answer was measured and every wrong choice is certainly wrong. Unclear passages are never asked about.
import { barNumber } from './model.mjs';
import { pulseOf, clapAt } from './pulse.mjs';
import { noteName, homeNote, likeness, shapeFrom, topLine, voiceLines } from './listening.mjs';
import { CADENCES } from './architecture.mjs';

export { pulseOf, clapAt };
const NEAR = 0.02;
export const LEVELS = [
  { id: 'k2', label: 'K–2', about: 'Listen, clap and follow the shape of the tune.' },
  { id: 'g35', label: '3–5', about: 'Colored notes with letter names, and a simple version of each phrase.' },
  { id: 'g68', label: '6–8', about: 'Standard notation, with rhythm, intervals, harmony and form.' },
  { id: 'g912', label: '9–12', about: 'The full score, with every part, chord and key.' }
];

// ── The line to follow ────────────────────────────────────────────────────
// The melody where parts.mjs is sure of it (a singer, a marked passage, one clear tune); otherwise whatever sounds highest.
// Phrases keep their places; each gets the notes to follow, what to call them, and `top`, the highest line as it was.
export function followTune(model, phrases, parts = null) {
  const lines = voiceLines(model), top = topLine(lines);
  // The highest sound drops to the bass wherever the right hand rests. Those dips are not part of the tune, so a line that is mostly on one staff stays there.
  const steady = f => {
    const n = model.staves.map((_, i) => f.notes.filter(x => x.staff === i).length), main = n.indexOf(Math.max(...n)), kept = f.notes.filter(x => x.staff === main);
    const g = { ...f, top: f.notes, word: 'top line' }; if (kept.length < f.notes.length && kept.length >= 4 && kept.length >= f.notes.length * 0.6) { g.notes = kept; g.shape = shapeFrom(g); } return g;
  };
  const join = list => { const has = t => list.some(f => t > f.from - NEAR && t < f.to - NEAR); return list.flatMap(f => f.notes).concat(top.filter(n => !has(n.t))).sort((a, b) => a.t - b.t); };
  if (!parts || !parts.clear) { const list = phrases.map(steady); return { line: join(list), word: () => 'top line', phrases: list }; }
  const tune = [];
  lines.flatMap(l => l.notes).filter(n => parts.eventRoles(n.events[0]).has('tune')).sort((a, b) => a.t - b.t || b.midi - a.midi).forEach(n => {
    const was = tune[tune.length - 1]; if (was && Math.abs(was.t - n.t) < NEAR) return; if (was && was.end > n.t) tune[tune.length - 1] = { ...was, end: n.t }; tune.push(n);
  });
  const sung = new Set(tune.map(n => n.bar)), rest = join(phrases.map(steady)).filter(n => !sung.has(n.bar)), line = tune.concat(rest).sort((a, b) => a.t - b.t);
  return { line, word: bi => (sung.has(bi) ? 'melody' : 'top line'), phrases: phrases.map(f => {
    const notes = tune.filter(n => n.t > f.from - NEAR && n.t < f.to - NEAR); if (notes.length < 4) return steady(f);
    const g = { ...f, notes, top: f.notes, word: 'melody' }; g.shape = shapeFrom(g); return g;
  }) };
}

// ── K–2: the shape of the tune ────────────────────────────────────────────
// Each note of a phrase as { x, w, y } from 0 to 1, y rising with pitch.
export function shapeOf(phrase) {
  const lo = Math.min(...phrase.notes.map(n => n.midi)), hi = Math.max(...phrase.notes.map(n => n.midi)), wide = Math.max(7, hi - lo), len = phrase.to - phrase.from;
  return phrase.notes.map(n => ({ x: (n.t - phrase.from) / len, w: Math.max(0, Math.min(n.end, phrase.to) - n.t) / len, y: (n.midi - lo + (wide - hi + lo) / 2) / wide }));
}
export const SHAPES = {
  up: 'The tune climbs. It ends higher than it started.', down: 'The tune comes down. It ends lower than it started.',
  arch: 'The tune climbs up, then comes back down, like a hill.', level: 'The tune stays close to home, on just a few notes.', wave: 'The tune goes up and down, like waves.'
};

// ── 3–5: a simple version ─────────────────────────────────────────────────
const WHOLE = { 0.5: '8', 1: '4', 1.5: '4.', 2: '2', 3: '2.', 4: '1', 6: '1.' };
const LETTERS = 'CDEFGAB', spell = p => LETTERS[p.l] + (['bb', 'b', '', '#', '##'][p.a + 2]) + p.o;
// The tune with its decoration taken off: the note sounding on each beat, up to eight whole bars. Null where bars are irregular.
export function simpleOf(model, phrase, most = 8) {
  const first = Math.max(phrase.first, model.pickup ? 1 : 0), ts = model.barMeta[first]?.ts, bars = [], played = []; if (!ts) return null;
  const { beat, count } = pulseOf(ts), notes = phrase.notes;
  for (let b = first; b < model.count && bars.length < most && model.barStart[b] < phrase.to - NEAR; b++) {
    const start = model.barStart[b], meta = model.barMeta[b].ts;
    if (meta.num !== ts.num || meta.den !== ts.den || Math.abs(model.staves[0].bars[b].length - ts.len) > NEAR) { if (bars.length) break; return null; }
    const run = [];
    for (let k = 0; k < count; k++) {
      const t = start + k * beat, n = t > phrase.to - NEAR ? null : notes.find(x => x.t <= t + NEAR && x.end > t + NEAR) || null, was = run[run.length - 1];
      if (was && was.n === n && WHOLE[(was.k + 1) * beat]) was.k++; else run.push({ n, k: 1, t });
    }
    bars.push(run.map(r => (r.n ? spell(r.n.p) : 'r') + '/' + WHOLE[r.k * beat]).join(' '));
    run.forEach(r => { if (r.n) played.push({ t: r.t, end: r.t + r.k * beat, n: r.n }); });
  }
  if (played.length < 3 || new Set(played.map(x => x.n.midi)).size < 3) return null;   // one note over and over is no simpler to follow
  const mean = played.reduce((s, x) => s + x.n.p.diatonic, 0) / played.length, last = first + bars.length - 1;
  return { from: model.barStart[first], to: model.barStart[last] + ts.len, first, last, notes: played, removed: notes.length - played.length,
    score: { id: 'simple', title: 'Simple version', key: model.barMeta[first].key ?? model.key, time: ts.num + '/' + ts.den, staves: [{ clef: mean < 28 ? 'bass' : 'treble', notes: bars.join(' | ') }] } };
}

// ── 6–8: one bar, looked at closely ───────────────────────────────────────
const VALUES = { 4: 'whole note', 3: 'dotted half note', 2: 'half note', 1.5: 'dotted quarter note', 1: 'quarter note', 0.75: 'dotted eighth note', 0.5: 'eighth note', 0.25: 'sixteenth note' };
const NTH = ['repeated note', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'octave', 'ninth', 'tenth'];
export const valueOf = n => (n.ids.length === 1 && !n.events[0].tuplet ? VALUES[n.end - n.t] || null : null);
export const intervalOf = (a, b) => NTH[Math.abs(b.d - a.d)] || null;
// Where an attack falls, counted aloud: "1", "2 &", "3 e". Compound time counts its eighth notes, 1 to 6.
export function countOf(model, n) {
  const c = clapAt(model, n.t), ts = model.barMeta[c.bar].ts, unit = c.beat % 1.5 ? c.beat : 4 / ts.den;
  const at = (n.t - model.barStart[c.bar] + (c.bar === 0 && model.pickup ? ts.len - model.pickup : 0)) / unit, k = Math.floor(at + NEAR), word = { 0: '', 3: ' e', 6: ' &', 9: ' a' }[Math.round((at - k) * 12)];
  return word == null ? null : k + 1 + word;
}
// The top line of one bar: each note's letter, length, count and the step from the note before.
export function closeUp(model, top, bi) {
  const at = top.findIndex(n => n.bar === bi); if (at < 0) return [];
  const out = []; for (let i = at; i < top.length && top[i].bar === bi; i++) {
    const n = top[i], was = i > at ? top[i - 1] : null, gap = was && (intervalOf(was, n) || 'big leap');
    out.push({ t: n.t, name: noteName(n.p), value: valueOf(n) || (n.events[0].tuplet ? 'triplet or other group' : 'held or tied note'), count: countOf(model, n), step: gap && (n.d === was.d ? 'same' : (n.d > was.d ? 'up a ' : 'down a ') + gap).replace('a octave', 'an octave') });
  }
  return out;
}

// ── Questions ─────────────────────────────────────────────────────────────
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const DYNAMICS = { pp: 'Very quietly', p: 'Quietly', mp: 'Fairly quietly', mf: 'Fairly loudly', f: 'Loudly', ff: 'Very loudly' };
const CHANGES = ['upside down', 'twice as slow', 'twice as fast', 'one leap changed'];
const FORMS = ['Sonata form', 'Theme and variations', 'Rondo', 'Three-part form (A B A)', 'Two-part form (A B)'];
const COUNT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];

// found: { phrases, motifs, map } from phrasesOf, findMotifs and architectureOf (map may be null).
// Each maker returns every question it could ask; { kind, ask, options, right, why, clips: [{ label, from, to, notes? }], bar }.
// A clip with `notes` is the top line alone.
export function questionsFor(model, found, level) {
  const { phrases = [], motifs = [], map = null } = found, out = [], score = model.score;
  const name = bi => { const n = barNumber(model, bi); return n === 0 ? 'the pickup' : 'bar ' + n; };
  const end = bi => model.barStart[bi] + model.staves[0].bars[bi].length;
  const alone = (f, label = 'Hear the ' + (f.word || 'top line')) => ({ label, from: f.from, to: f.to, notes: f.notes }), full = (f, label = 'Hear it in the music') => ({ label, from: f.from, to: f.to });
  const add = (kind, bar, ask, right, wrong, why, clips) => { const options = [right, ...new Set(wrong)].filter((x, i) => x != null && (i === 0 || x !== right)); if (options.length > 1) out.push({ kind, bar, ask, right, options, why, clips }); };
  const line = f => f.word || 'top line', where = f => f.label.replace(/^Bars/, 'bars').replace(/^Bar/, 'bar').replace(/^Pickup/, 'the pickup'), short = phrases.filter(f => f.notes.length >= 4 && f.notes.length <= 40);
  const regular = model.barMeta.every(m => m.ts.num === model.ts.num && m.ts.den === model.ts.den);

  // "From C to E" has to name one move: false when the same two letters also come together in that bar at another distance.
  const only = (f, a, b) => f.notes.every((n, i) => !i || n.bar !== a.bar || f.notes[i - 1].bar !== a.bar || noteName(f.notes[i - 1].p) !== noteName(a.p) || noteName(n.p) !== noteName(b.p) || Math.abs(n.d - f.notes[i - 1].d) === Math.abs(b.d - a.d));

  // The same pitches at the same places. A tune that comes back in minor is neither the same nor different, so it is not asked about.
  const exact = (f, g) => f.notes.length === g.notes.length && f.notes.every((n, i) => n.midi === g.notes[i].midi && Math.abs(n.t - f.notes[0].t - g.notes[i].t + g.notes[0].t) < NEAR);

  if (level === 'k2') {
    short.forEach(f => {
      // Only plain shapes: a climb that peaks early, or a hill that ends far from where it began, could fairly be called two things.
      const at = n => (n.t - f.from) / (f.to - f.from), hi = f.notes.reduce((x, y) => (y.midi >= x.midi ? y : x)), lo = f.notes.reduce((x, y) => (y.midi <= x.midi ? y : x)), turn = Math.abs(f.notes[f.notes.length - 1].midi - f.notes[0].midi);
      const clear = { up: at(hi) > 0.6 && at(lo) < 0.4, down: at(lo) > 0.6 && at(hi) < 0.4, arch: turn <= 4, level: true }[f.shape];
      const pic = { arch: 'Up, then down', up: 'Going up', down: 'Going down', level: 'Staying about the same' };
      if (clear && f.notes.length <= 24) add('shape', f.first, 'Listen. What does the tune do?', pic[f.shape], f.shape === 'level' ? ['Going up', 'Going down'] : ['Going up', 'Going down', 'Up, then down'], SHAPES[f.shape], [alone(f, 'Hear the tune'), full(f)]);
      const a = f.notes[0], z = f.notes[f.notes.length - 1];
      if (Math.abs(z.midi - a.midi) >= 5) add('ends', f.first, 'Does the tune end higher or lower than it started?', z.midi > a.midi ? 'Higher' : 'Lower', ['Higher', 'Lower'], z.midi > a.midi ? 'The last note is higher than the first note.' : 'The last note is lower than the first note.', [alone(f, 'Hear the tune'), full(f)]);
    });
    short.forEach((f, i) => short.slice(i + 1).forEach(g => {
      const pair = [alone(f, 'Hear the first tune'), alone(g, 'Hear the second tune')], pace = x => x.notes.length / (x.to - x.from), like = f.notes.length <= 24 && g.notes.length <= 24 ? likeness(g, f, model.ts.len, 1) : null;
      if (exact(f, g)) add('same', g.first, 'Are these two tunes the same or different?', 'The same', ['Different'], 'The tune came back, note for note.', pair);
      else if (like && like.tune < 0.2 && like.rhythm < 0.45 && like.kept < 0.5) add('same', g.first, 'Are these two tunes the same or different?', 'Different', ['The same'], 'The second tune has different notes and a different rhythm.', pair);
      const r = pace(g) / pace(f);
      if (r >= 2 || r <= 0.5) add('busy', g.first, 'Which tune has more quick notes?', r > 1 ? 'The second' : 'The first', ['The first', 'The second'], 'It has about ' + (Math.round(Math.max(r, 1 / r)) === 2 ? 'twice' : (COUNT[Math.round(Math.max(r, 1 / r))] || 'many') + ' times') + ' as many notes.', pair);
    }));
    if (regular && phrases.length && [2, 3, 4].includes(model.ts.num) && model.ts.den === 4) {
      const three = model.ts.num === 3; add('count', phrases[0].first, 'Clap along. How do we count this music?', three ? '1, 2, 3' : model.ts.num === 2 ? '1, 2' : '1, 2, 3, 4', three ? ['1, 2, 3, 4'] : ['1, 2, 3'], 'There are ' + COUNT[model.ts.num] + ' beats in every bar.', [full(phrases[0], 'Hear the beginning')]);
    }
  }

  if (level === 'g35') {
    short.forEach(f => {
      const hi = f.notes.reduce((a, b) => (b.midi > a.midi ? b : a)), others = [...new Set(f.notes.map(n => noteName(n.p)))].filter(x => x !== noteName(hi.p)).slice(0, 3);
      if (others.length > 1) add('highest', hi.bar, 'Look at ' + where(f) + '. What is the letter name of the highest note?', noteName(hi.p), others, 'The ' + line(f) + ' reaches ' + noteName(hi.p) + hi.p.o + ' in ' + name(hi.bar) + '.', [alone(f), full(f)]);
      if (f.close) add('close', f.lastBar, 'Listen to the end of ' + where(f) + '. Does it sound finished?', f.close === 'home' ? 'Yes, it comes home' : 'No, it stops like a question', ['Yes, it comes home', 'No, it stops like a question'], f.says[f.says.length - 1], [full(f, 'Hear the phrase'), alone(f)]);
      if ((f.kind === 'same' || f.kind === 'moved') && f.like) add('return', f.first, 'Phrase ' + f.n + ' (' + where(f) + ') brings back an earlier phrase. Which one?', 'Phrase ' + f.like, phrases.filter(g => g.n < f.n && g.n !== f.like && !['same', 'moved', 'varied', 'starts'].includes(g.kind)).slice(0, 3).map(g => 'Phrase ' + g.n), f.says[0], [alone(f, 'Hear phrase ' + f.n), alone(phrases[f.like - 1], 'Hear phrase ' + f.like)]);
      for (let i = 1; i < f.notes.length; i++) {
        const a = f.notes[i - 1], b = f.notes[i], d = Math.abs(b.d - a.d); if (a.bar !== b.bar || d === 7 || d === 0 && a.midi !== b.midi || b.t - a.end > NEAR || b.t - a.t < 0.45 || !only(f, a, b)) continue;
        add('step', a.bar, 'In ' + name(a.bar) + ', the ' + line(f) + ' goes from ' + noteName(a.p) + ' to ' + noteName(b.p) + '. Is that a step, a skip or the same note?', d === 0 ? 'The same note' : d === 1 ? 'A step' : 'A skip', ['A step', 'A skip', 'The same note'], d === 0 ? 'The letter does not change.' : d === 1 ? 'The next letter along is a step.' : 'It jumps over at least one letter, so it is a skip.', [{ label: 'Hear the two notes', from: a.t, to: b.end, notes: [a, b] }, { label: 'Hear the bar', from: model.barStart[a.bar], to: end(a.bar) }]); break;
      }
    });
    if (regular && [2, 3, 4].includes(model.ts.num) && model.ts.den === 4) add('meter', 0, 'The time signature is ' + model.ts.num + '/' + model.ts.den + '. How many beats are in each full bar?', String(model.ts.num), ['2', '3', '4'], 'The top number tells you: ' + COUNT[model.ts.num] + ' quarter-note beats in a bar.', phrases.length ? [full(phrases[0], 'Hear the beginning')] : []);
    (score.dynamics || []).slice(0, 1).forEach(line => [...line.matchAll(/(\d+):([\d.]+)=(pp|p|mp|mf|f|ff)(?=\s|$)/g)].forEach(m => {
      const bi = +m[1] - 1; if (bi >= model.count) return;
      add('dynamic', bi, 'Find the mark ' + m[3] + ' in ' + name(bi) + '. How should it be played?', DYNAMICS[m[3]], m[3].includes('p') ? ['Loudly', 'Faster'] : ['Quietly', 'Slower'], m[3] + ' is Italian shorthand for ' + { pp: 'pianissimo', p: 'piano', mp: 'mezzo-piano', mf: 'mezzo-forte', f: 'forte', ff: 'fortissimo' }[m[3]] + '. It is about loudness, not speed.', [{ label: 'Hear it', from: model.barStart[bi], to: end(Math.min(model.count - 1, bi + 1)) }]);
    }));
  }

  if (level === 'g68') {
    short.forEach(f => {
      let asked = 0;
      for (let i = 1; i < f.notes.length && asked < 2; i++) {
        const a = f.notes[i - 1], b = f.notes[i], d = Math.abs(b.d - a.d); if (a.bar !== b.bar || d < 2 || d > 7 || b.t - a.end > NEAR || b.t - a.t < 0.45 || !only(f, a, b)) continue;
        asked++; add('interval', a.bar, 'In ' + name(a.bar) + ', the ' + line(f) + ' moves from ' + noteName(a.p) + ' ' + (b.d > a.d ? 'up' : 'down') + ' to ' + noteName(b.p) + '. What interval is that?', cap(NTH[d]), [NTH[d - 1], NTH[d + 1], d > 3 ? NTH[d - 2] : NTH[d + 2]].filter(x => x && x !== 'repeated note').map(cap), 'Count every letter, both ends included: ' + letters(a, b) + ' is ' + (d + 1) + '.', [{ label: 'Hear the two notes', from: a.t, to: b.end, notes: [a, b] }, { label: 'Hear the bar', from: model.barStart[a.bar], to: end(a.bar) }]);
      }
      const v = f.notes.find((n, i) => i && valueOf(n) && countOf(model, n) && f.notes.filter(m => m.bar === n.bar && noteName(m.p) === noteName(n.p)).length === 1);
      if (v) {
        add('value', v.bar, 'In ' + name(v.bar) + ', how long is the ' + noteName(v.p) + ' in the ' + line(f) + '?', cap(valueOf(v)), ['Quarter note', 'Eighth note', 'Half note', 'Dotted quarter note'].slice(0, 4), 'It is written as a ' + valueOf(v) + ', on ' + countOf(model, v) + '.', [{ label: 'Hear the bar', from: model.barStart[v.bar], to: end(v.bar) }]);
        const c = countOf(model, v), ts = model.barMeta[v.bar].ts, p = pulseOf(ts), counts = p.beat % 1.5 ? p.count : ts.num; add('on', v.bar, 'In ' + name(v.bar) + ', where does the ' + noteName(v.p) + ' of the ' + line(f) + ' begin?', 'On ' + c, [...Array(counts).keys()].map(k => 'On ' + (k + 1)).concat(counts < 4 ? ['On 2 &', 'On 1 &'] : []).filter(x => x !== 'On ' + c).slice(0, 3), 'Count the bar aloud: it lands on ' + c + '.', [{ label: 'Hear the bar', from: model.barStart[v.bar], to: end(v.bar) }]);
      }
    });
    const key = relative(model); if (key && phrases.length) add('key', 0, 'The key signature has ' + key.signature + '. Which key is this piece in?', key.name, [key.other, key.parallel], key.other + ' shares the signature, but this music treats ' + homeNote(model).name + ' as home.', [full(phrases[0], 'Hear the beginning'), full(phrases[phrases.length - 1], 'Hear the ending')]);
    if (map?.form?.name) add('form', 0, 'The sections of this piece are marked ' + map.form.pattern + '. What is that plan called?', map.form.name, FORMS.filter(x => x !== map.form.name), map.form.text, []);
  }

  if (level === 'g68' || level === 'g912') {
    (map?.cadences || []).forEach(c => {
      if (level === 'g68' && c.kind !== 'full' && c.kind !== 'half') return; const f = phrases[c.phrase - 1], opt = level === 'g68' ? ['full', 'half'] : Object.keys(CADENCES);
      add('cadence', c.bar, 'How does phrase ' + c.phrase + ' (' + where(f) + ') end?', CADENCES[c.kind].name, opt.map(k => CADENCES[k].name), 'The last two chords are ' + c.chords.map(x => x.name).join(' and ') + ': ' + CADENCES[c.kind].text + '.', [{ label: 'Hear the ending', from: Math.max(f.from, c.t - model.ts.len), to: f.to }, full(f, 'Hear the phrase')]);
    });
    motifs.forEach(m => m.places.slice(1).forEach(p => {
      const odd = CHANGES.find(x => p.change.startsWith(x)); if (level === 'g68' ? odd || !/^(an octave )?(higher|lower)$/.test(p.change) : !odd) return;
      if (m.places.some(x => x !== p && x.bar === p.bar)) return;   // two answers in one bar
      const first = m.places[0], clips = [{ label: 'Hear it first', from: first.t, to: first.end, notes: first.notes }, { label: 'Hear it in ' + name(p.bar), from: p.t, to: p.end, notes: p.notes }];
      add('idea', p.bar, 'Idea ' + m.name + ' comes back in ' + name(p.bar) + '. What has changed?', odd ? cap(odd) : p.by > 0 ? 'It is higher' : 'It is lower', odd ? CHANGES.filter(x => x !== odd).map(cap) : ['It is higher', 'It is lower', 'Nothing has changed'], odd ? { 'upside down': 'Every step up has become a step down, and the other way round.', 'twice as slow': 'Each note lasts twice as long.', 'twice as fast': 'Each note lasts half as long.', 'one leap changed': 'The rhythm and direction are the same, but one leap is wider or narrower.' }[odd] : 'The same steps and rhythm start on a ' + (p.by > 0 ? 'higher' : 'lower') + ' note.', clips);
    }));
  }

  if (level === 'g912' && map) {
    const names = [...new Set(map.chords.filter(c => c.name).map(c => c.name))], long = pulseOf(model.ts).beat;
    map.chords.forEach(c => {
      if (!c.name || c.bassName || !['', 'm', '7'].includes(c.kind) || c.to - c.from < 2 * long - NEAR || c.from > model.barStart[c.bar] + NEAR) return;
      const near = names.filter(x => x !== c.name && x.replace(/(maj7|m7|m|7|°7|ø7|°|\+)$/, '') !== c.name.replace(/(maj7|m7|m|7|°7|ø7|°|\+)$/, '')).slice(0, 12), i = c.bar % Math.max(1, near.length - 2);
      add('chord', c.bar, 'Which chord opens ' + name(c.bar) + '?', c.name, near.slice(i, i + 3), 'In ' + c.key.name + ' it is ' + c.roman + '.', [{ label: 'Hear the bar', from: model.barStart[c.bar], to: end(c.bar) }]);
    });
    map.keys.filter(k => !k.home && k.settled && k.to - k.from >= Math.max(8 * long, 3 * model.ts.len) - NEAR).forEach(k => {
      const mid = model.barStart.findLastIndex(b => b <= (k.from + k.to) / 2 + NEAR);
      add('key', mid, 'What key has the music reached by ' + name(mid) + '?', k.name, [...new Set([map.home.name, ...map.keys.map(x => x.name)])].filter(x => x !== k.name).slice(0, 3), 'It leaves ' + map.home.name + ' and settles in ' + k.name + ' around ' + name(model.barStart.findLastIndex(b => b <= k.from + NEAR)) + '.', [{ label: 'Hear the arrival', from: Math.max(0, k.from - model.ts.len), to: Math.min(k.to, k.from + 2 * model.ts.len) }]);
    });
    if (model.staves.length > 2) phrases.forEach(f => {
      const time = model.staves.map(() => 0), high = f.top || f.notes; high.forEach(n => { time[n.staff] += n.end - n.t; });
      const total = time.reduce((a, b) => a + b, 0), lead = time.indexOf(Math.max(...time)), label = i => model.staves[i].label; if (time[lead] < total * 0.8 || !label(lead)) return;
      // Two parts in unison would both be right, so doubled lines are left out.
      const active = model.staves.map((st, i) => i).filter(i => i !== lead && label(i) && label(i) !== label(lead) && busy(model, i, f)), pitch = new Map(high.map(n => [Math.round(n.t * 48), n.midi]));
      if (active.some(i => doubles(model, i, { ...f, notes: high }, pitch))) return;
      add('part', f.first, 'Which part has the top line in ' + where(f) + '?', label(lead), active.map(label).slice(0, 3), label(lead) + ' plays the highest notes for ' + (time[lead] >= total - NEAR ? 'the whole phrase' : 'most of the phrase') + '.', [full(f, 'Hear the phrase'), { label: 'Hear the top line', from: f.from, to: f.to, notes: high }]);
    });
  }
  return out;

  function letters(a, b) { const s = []; for (let d = a.d; b.d > a.d ? d <= b.d : d >= b.d; d += b.d > a.d ? 1 : -1) s.push(LETTERS[((d % 7) + 7) % 7]); return s.join(' '); }
}
const cap = s => s && s[0].toUpperCase() + s.slice(1);
const busy = (model, i, f) => model.staves[i].bars.some(b => b.events.some(e => e.kind === 'note' && e.abs > f.from - NEAR && e.abs < f.to));
function doubles(model, i, f, pitch) {
  let same = 0; model.staves[i].bars.forEach(b => b.events.forEach(e => { if (e.kind === 'note' && e.pitches && e.abs > f.from - NEAR && e.abs < f.to) { const m = pitch.get(Math.round(e.abs * 48)); if (m != null && e.pitches.some(p => (p.midi - m) % 12 === 0)) same++; } })); return same >= f.notes.length * 0.5;
}
// The printed key beside the one that shares its signature and the one that shares its home note.
function relative(model) {
  const m = /^([A-G][♭♯]?)\s*(?:-?(flat|sharp))?\s*(major|minor)/i.exec(model.score.keyName || ''), k = model.barMeta[0].key ?? model.key; if (!m || !Number.isInteger(k) || Math.abs(k) > 7 || !k && k !== 0) return null;
  const F = ['F♭', 'C♭', 'G♭', 'D♭', 'A♭', 'E♭', 'B♭', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'A♯'], minor = /minor/i.test(m[3]), major = F[k + 8], low = F[k + 11], home = homeNote(model).name;
  if (!major || !low || home !== (minor ? low : major)) return null;
  return { name: home + (minor ? ' minor' : ' major'), other: minor ? major + ' major' : low + ' minor', parallel: home + (minor ? ' major' : ' minor'), signature: k === 0 ? 'no sharps or flats' : COUNT[Math.abs(k)] + (k > 0 ? ' sharp' : ' flat') + (Math.abs(k) > 1 ? 's' : '') };
}

// The questions for a level. A short piece may leave little to ask in grades 9–12, so the 6–8 questions make up the round.
export function bankFor(model, found, level) {
  const own = questionsFor(model, found, level); return level === 'g912' && own.length < 5 ? own.concat(questionsFor(model, found, 'g68').filter(q => !own.some(o => o.ask === q.ask))) : own;
}

// A round of questions: different kinds first, then spread through the piece. Options are shuffled, yes/no style pairs stay in order.
export function roundOf(all, seed, size = 5) {
  const next = rng(seed), kinds = {}; all.forEach(q => (kinds[q.kind] ||= []).push(q));
  const mix = list => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const piles = mix(Object.values(kinds)).map(list => { const byAnswer = {}; mix(list).forEach(q => (byAnswer[q.right] ||= []).push(q)); return mix(Object.values(byAnswer)); }), picked = [], used = new Set();
  // Within a kind, answers take turns, so "the same" is not always right.
  for (let turn = 0; picked.length < size && turn < 12; turn++) for (const pile of piles) {
    const group = pile[turn % pile.length], q = group.find(x => !used.has(x)); if (!q || picked.length >= size) continue; used.add(q); picked.push(q);
  }
  return picked.map(q => ({ ...q, options: mix([q.right, ...mix(q.options.filter(x => x !== q.right)).slice(0, 3)]) }));
}
