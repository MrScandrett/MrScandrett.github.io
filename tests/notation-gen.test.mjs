import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.window = globalThis;
for (const f of ['music-notation', 'lessons/notation-gen']) (0, eval)(readFileSync('assets/js/' + f + '.js', 'utf8'));
const G = globalThis.NotationGen, M = globalThis.MusicNotation;
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const each = (kind, fn) => G.SETS.forEach((set, i) => { if (set.kind === kind) for (let n = 0; n < 300; n++) fn(G.make(i, { random: seeded(n * 71 + i) }), set, i); });

test('tenor clef puts Middle C on the fourth line, with its own key signatures', () => {
  const c = M.clefs.tenor, letters = list => list.map(s => G.letter(c.bottom + s)).join('');
  assert.equal(c.bottom + 6, 28);
  assert.equal(letters(c.sharp), 'FCGDAEB');
  assert.equal(letters(c.flat), 'BEADGCF');
  assert.ok([...c.sharp, ...c.flat].every(s => s >= 0 && s <= 8));
});

test('lines stay near the staff and never sit still', () => each('read', (p, set) => {
  assert.equal(p.notes.length, G.LENGTH);
  p.notes.forEach((n, i) => {
    const step = n.d - M.clefs[n.clef].bottom;
    assert.ok(step >= -4 && step <= 10, set.title + ' ' + step);
    if (i && p.notes[i - 1].clef === n.clef) assert.notEqual(n.d, p.notes[i - 1].d, set.title);
    assert.ok(G.answers(p.set).includes(G.answer(p, i)));
    assert.ok(G.clue(p, i) && !/undefined/.test(G.clue(p, i)), set.title);
  });
  if (set.style === 'change') assert.equal(new Set(p.notes.map(n => n.clef)).size, 2);
  if (set.style === 'grand') assert.equal(new Set(p.notes.map(n => n.clef)).size, 2);
  assert.doesNotMatch(G.svg(p, { at: 2, names: new Map([[0, 'C']]), marks: new Map([[0, 'good']]) }), /NaN|undefined/);
}));

test('clues lead to the right letter', () => each('read', (p, set) => {
  if (set.style === 'landmarks') return;
  p.notes.forEach((n, i) => {
    const m = /(up|down) a (\d|octave)\w* from (.+)\.$/.exec(G.clue(p, i));
    if (!m) return;
    const from = m[3].length === 1 ? p.notes[i - 1].d : G.LANDMARKS.find(l => l.name === m[3]).d;
    assert.equal(from + (m[1] === 'up' ? 1 : -1) * (m[2] === 'octave' ? 7 : m[2] - 1), n.d, G.clue(p, i));
  });
}));

test('accidentals follow the rules, worked out here a second way', () => {
  const rules = new Set();
  each('mark', (p, set) => {
    if (set.style !== 'accidental') return;
    rules.add(p.rule);
    const t = p.notes[p.target];
    // Look back through the bar for the nearest sign on this exact line or space; failing that, the signature.
    let a = G.keyOf(t.d, p.key);
    for (let i = p.target; i >= 0 && p.notes[i].bar === t.bar; i--) if (p.notes[i].d === t.d && p.notes[i].sign !== undefined) { a = p.notes[i].sign; break; }
    assert.equal(p.correct, String(a), p.rule);
    assert.equal(t.sign, undefined, 'the answer is not printed on the note');
    if (p.rule === 'carry') assert.notEqual(a, 0);
    if (p.rule === 'barline' || p.rule === 'octave' || p.rule === 'cancel') assert.equal(a, 0);
    if (p.rule === 'key' || p.rule === 'return') assert.equal(a, Math.sign(p.key));
    if (p.rule !== 'key') assert.equal(p.notes.filter(n => n.sign !== undefined).length, 1);
    assert.equal(p.notes.length, 8);
    assert.doesNotMatch(p.why + G.svg(p, { at: p.target }), /undefined|NaN/);
  });
  assert.deepEqual([...rules].sort(), ['barline','cancel','carry','key','octave','return']);
});

test('signs have one right answer and distinct choices', () => each('mark', p => {
  assert.equal(p.choices.filter(c => c.id === p.correct).length, 1);
  assert.equal(new Set(p.choices.map(c => c.label)).size, p.choices.length);
  assert.ok(p.why && p.prompt);
  if (p.form === 'order') {
    const level = id => G.DYNAMICS.find(d => d.id === id).level, all = p.choices.map(c => level(c.id));
    assert.equal(level(p.correct), /loudest/.test(p.prompt) ? Math.max(...all) : Math.min(...all));
  }
  for (const c of p.choices) if (c.sign) assert.doesNotMatch(G.signSvg(c.sign), /NaN|undefined/);
}));

test('a performance sounds like its marking', () => {
  const play = id => G.performance({ form: 'hear', style: 'x', sign: id, notes: [30,31,32,31].map(d => ({ d, a: 0 })) });
  const v = id => play(id).map(n => n.velocity);
  assert.deepEqual(v('cresc'), [...v('cresc')].sort((a, b) => a - b));
  assert.deepEqual(v('dim'), [...v('dim')].sort((a, b) => b - a));
  assert.ok(v('ff')[0] > 3 * v('pp')[0]);
  assert.ok(play('staccato')[0].length * 3 < play('slur')[0].length);
  assert.ok(play('fermata').at(-1).length > 2 * play('fermata')[0].length);
  assert.equal(play('mf')[0].midi, 64);
});

test('the picture description never gives the answer away', () => each('read', (p, set, i) => {
  assert.doesNotMatch(G.svg(p, { at: 0 }).match(/aria-label="([^"]*)"/)[1], /\b[A-G]\b|Middle C/);
}));
