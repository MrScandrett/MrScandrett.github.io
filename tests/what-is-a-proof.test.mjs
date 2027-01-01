import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as C from '../assets/js/lessons/what-is-a-proof-core.mjs';
import { PROOFS, FAKE, CAREFUL } from '../assets/js/lessons/what-is-a-proof-data.mjs';

test('the Lab 1 pattern is prime for 0 to 39 and breaks at 40', () => {
  for (let n = 0; n < 40; n++) assert.ok(C.isPrime(C.pattern(n)), `n = ${n}`);
  assert.equal(C.pattern(40), 1681);
  assert.equal(C.smallestFactor(1681), 41);
  assert.equal(C.isPrime(1), false);
});

test('every recorded proof can be walked to the end with no goals left', () => {
  assert.equal(PROOFS.length, 4);
  for (const proof of PROOFS) {
    const s = C.createSession(proof);
    assert.equal(s.goals.length, 1);
    while (!s.done) {
      assert.ok(s.goals.length, `${proof.id} still has something to show`);
      assert.equal(s.choose(0).kind, 'forward');
    }
    assert.deepEqual(s.goals, []);
    assert.equal(s.moves.length, proof.steps.length);
    for (const move of s.moves) assert.ok(proof.source.includes(move.lean.split('\n')[0]), `${proof.id} source has ${move.lean}`);
    assert.doesNotMatch(proof.source, /sorry/);
  }
});

test('wrong moves never advance: Lean rejected them, or they leave a goal to take back', () => {
  for (const proof of PROOFS) proof.steps.forEach((choices, step) => choices.slice(1).forEach((move, k) => {
    const s = C.createSession(proof);
    for (let i = 0; i < step; i++) s.choose(0);
    const before = s.goals, { kind } = s.choose(k + 1);
    assert.equal(s.step, step);
    if (kind === 'rejected') { assert.ok(move.error); assert.equal(s.goals, before); return; }
    assert.equal(kind, 'detour');
    assert.ok(s.goals.length, `${proof.id}: "${move.say}" is offered as a dead end but finishes the proof`);
    assert.equal(s.choose(0), null, 'a detour has to be taken back first');
    s.undo();
    assert.equal(s.goals, before);
  }));
});

test('new facts are marked, and undo and restart go back', () => {
  const s = C.createSession(PROOFS[0]);
  assert.deepEqual(s.fresh, []);
  s.choose(0);
  assert.ok(s.fresh.includes('hj : a = 2 * j'));
  s.undo();
  assert.equal(s.step, 0);
  s.choose(0); s.choose(0); s.restart();
  assert.equal(s.goals, PROOFS[0].start);
});

test('choices are mixed up, and the right one is not always first', () => {
  const first = PROOFS.flatMap((p) => p.steps.map((c, i) => {
    const order = C.choiceOrder(p.id, i, c.length);
    assert.deepEqual([...order].sort(), [0, 1, 2]);
    assert.deepEqual(order, C.choiceOrder(p.id, i, c.length));
    return order.indexOf(0);
  }));
  for (const place of [0, 1, 2]) assert.ok(first.filter((x) => x === place).length >= 3, `right answer is rarely in place ${place}: ${first}`);
});

test('the 2 = 1 proof breaks at the division by a − b and nowhere else', () => {
  assert.deepEqual(FAKE.flatMap((f, i) => (f.error ? [i + 1] : [])), [5]);
  assert.match(FAKE[4].error, /⊢ a - b ≠ 0$/);
  assert.match(CAREFUL.sorry.reply, /warning: declaration uses `sorry`/);
  assert.equal(CAREFUL.typo.reply, '');
});

const hasLean = /lean4:v4\.37\.1\b/.test(spawnSync('elan', ['toolchain', 'list'], { encoding: 'utf8' }).stdout || '');
test('the recording matches what Lean says today', { skip: !hasLean && 'Lean 4.37.1 is not installed here' }, () => {
  const run = spawnSync(process.execPath, ['scripts/build/build-proof-lesson.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
});
