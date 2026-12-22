import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.window = globalThis;
(0, eval)(readFileSync('assets/js/lessons/bell-games.js', 'utf8'));
const G = globalThis.BellGames;
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
const each = (test, fn) => G.GAMES.forEach((game, i) => { if (test(game)) for (let n = 0; n < 200; n++) fn(G.make(i, { random: seeded(n * 71 + i), level: n % 4 }), game, i); });

test('every listening question has one right picture and something to hear', () => each(g => g.kind === 'choose', (q, g) => {
  assert.equal(q.choices.filter(c => c.id === q.correct).length, 1, g.title);
  assert.equal(new Set(q.choices.map(c => c.id)).size, q.choices.length);
  assert.ok(q.sounds.length > 1 && q.why && q.choices.every(c => c.label));
}));

test('the sounds match the answers', () => {
  each(g => g.title === 'High or low', q => assert.equal(q.correct, q.sounds[0].midi > 65 ? 'high' : 'low'));
  each(g => g.title === 'Loud or soft', q => assert.equal(q.correct, q.sounds[0].velocity > .5 ? 'loud' : 'soft'));
  each(g => g.title === 'Fast or slow', q => assert.equal(q.correct, q.sounds[1].at < .4 ? 'fast' : 'slow'));
  each(g => g.title === 'Up, down or level', q => {
    const step = q.sounds.at(-1).midi - q.sounds[0].midi;
    assert.equal(q.correct, step > 0 ? 'up' : step < 0 ? 'down' : 'level');
  });
  each(g => g.title === 'Same or different', q => {
    const [a, b] = [q.sounds.slice(0, 3), q.sounds.slice(3)].map(s => s.map(x => x.midi).join());
    assert.equal(q.correct, a === b ? 'same' : 'different');
  });
  each(g => g.title === 'Which bell?', q => { assert.equal(q.sounds[1].midi, G.BELLS[q.correct].midi); assert.ok(q.bells.includes(q.correct)); });
  each(g => g.title === 'What comes next?', q => {
    [...q.shown, q.correct].forEach((b, i) => assert.equal(b, q.unit[i % q.unit.length]));
    assert.ok(q.shown.length >= 2 * q.unit.length && new Set(q.unit).size > 1);
  });
});

test('tunes stay on the bells shown and get longer with practice', () => {
  each(g => g.kind === 'copy' || g.kind === 'read', q => {
    assert.ok(q.tune.every(b => q.bells.includes(b)) && new Set(q.tune).size > 1);
    assert.deepEqual(q.sounds.map(s => s.bell), q.tune);
  });
  assert.equal(G.make(6, { level: 0 }).tune.length, 2);
  assert.equal(G.make(6, { level: 9 }).tune.length, 5);
  each(g => g.title === 'Copy with your ears', q => assert.equal(q.tune[0], 0));
});

test('colors fade one stage at a time', () => {
  const tune = [2, 3, 2, 4], show = stage => G.aids(stage, tune).map(a => (a.color ? 'c' : '-') + (a.name ? 'n' : '-')).join(' ');
  assert.equal(show(1), 'cn cn cn cn');
  assert.equal(show(2), 'c- c- -- c-');
  assert.equal(show(3), '-n -- -- --');
});

test('taps are judged by pattern, at any speed', () => {
  each(g => g.kind === 'tap', q => {
    const goal = G.attacks(q.row);
    assert.equal(q.row.reduce((n, k) => n + G.PICTURES[k].beats, 0), 4);
    for (const beat of [.35, .6, 1.1]) assert.ok(G.judge(q.row, goal.map((g, i) => 5 + g * beat + (i % 2 ? .08 : -.08) * beat)).ok, q.row.join(''));
    assert.ok(!G.judge(q.row, goal.slice(1)).ok);
    assert.ok(!G.judge(q.row, [...goal, 9]).ok);
  });
  assert.ok(!G.judge(['q','q','e','q'], [0, 1, 2, 3, 4]).ok, 'even taps are not a rhythm with ladybugs');
});
