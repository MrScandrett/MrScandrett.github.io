import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('lessons/physics/investigation/fair-test-lab.html');
const model = read('assets/js/lessons/fair-test-model.js');
const js = read('assets/js/lessons/fair-test-lab.js');
(0, eval)(model);
const M = globalThis.FairTestModel;

const seeded = seed => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const trials = (s, n, rng) => Array.from({ length: n }, () => M.drop(s, rng));
const withChange = change => ({ ...M.START, ...change });

test('physics: wings slow it, clips speed it, height adds time, color does nothing', () => {
  const t = change => M.trueTime(withChange(change));
  for (const [id, sign] of [['wing', 1], ['clips', -1], ['height', 1]]) {
    const times = M.variable(id).values.map(v => t({ [id]: v }));
    for (let i = 1; i < times.length; i++) assert.ok((times[i] - times[i - 1]) * sign > 0, id);
  }
  assert.equal(t({ colour: 'red' }), t({ colour: 'white' }));
  assert.ok(t({}) > 1.2 && t({}) < 3.5, 'a believable time');
  assert.ok(Math.abs(M.fallen(M.START, t({})) - 1) < 1e-9);
  assert.ok(M.fallen(M.START, t({}) / 2) < 0.5, 'it starts from rest');
});

test('evidence: a real effect is found, and luck rarely passes for one', () => {
  const rng = seeded(7);
  const rate = (b, n) => {
    let hits = 0;
    for (let i = 0; i < 2000; i++) hits += M.compare(trials(M.START, n, rng), trials(b, n, rng)).clear;
    return hits / 2000;
  };
  assert.ok(rate(withChange({ wing: 14 }), 5) > 0.95);
  for (const n of [3, 5, 10]) {
    const falseAlarms = rate(withChange({ colour: 'blue' }), n);
    assert.ok(falseAlarms > 0.01 && falseAlarms < 0.07, `${n} trials: ${falseAlarms}`);
  }
});

test('claims are judged on the student\'s evidence', () => {
  const long = [2.5, 2.6, 2.55], short = [1.5, 1.6, 1.55];
  const wing = withChange({ wing: 6 }), red = withChange({ colour: 'red' });
  const code = (q, b, ta, tb, claim) => M.judge(q, M.START, b, ta, tb, claim).code;
  assert.equal(code('wing', wing, [], [], 'A'), 'nodata');
  assert.equal(code('wing', M.START, long, short, 'A'), 'same');
  assert.equal(code('wing', withChange({ wing: 6, clips: 3 }), long, short, 'A'), 'unfair');
  assert.equal(code('wing', red, long, short, 'A'), 'wrong');
  assert.equal(code('wing', wing, [2.5], [1.5], 'A'), 'few');
  assert.equal(code('wing', wing, long, short, 'A'), 'supported');
  assert.equal(code('wing', wing, long, short, 'B'), 'backwards');
  assert.equal(code('wing', wing, long, short, 'none'), 'missed');
  assert.equal(code('colour', red, long, [2.6, 2.5, 2.52], 'A'), 'overlap');
  assert.equal(code('colour', red, long, [2.6, 2.5, 2.52], 'none'), 'fewnull');
  const many = [2.5, 2.6, 2.4, 2.5, 2.6, 2.4, 2.5, 2.5];
  assert.equal(code('colour', red, many, [...many].reverse(), 'none'), 'null');
});

test('spot the flaw: every flaw appears once', () => {
  assert.deepEqual(M.CASES.map(c => c.flaw).sort(), Object.keys(M.FLAWS).sort());
});

test('page: plan, drop, claim, and a changed plan clears old data', () => {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  dom.window.eval(model);
  dom.window.eval(js);
  const doc = dom.window.document;
  const get = id => doc.getElementById(id);
  const set = (id, value) => { get(id).value = value; get(id).dispatchEvent(new dom.window.Event('change')); };
  set('ft-b-wing', '14');
  assert.match(get('ft-plan-status').textContent, /wing length/);
  get('ft-drop5').click();
  assert.equal(get('ft-dots-a').querySelectorAll('.ft-dot').length, 5);
  doc.querySelector('[data-claim="B"]').click();
  assert.equal(get('ft-verdict').dataset.tone, 'good');
  set('ft-b-clips', '4');
  assert.equal(get('ft-dots-a').children.length, 0);
  get('ft-drop').click();
  doc.querySelector('[data-claim="A"]').click();
  assert.match(get('ft-verdict').textContent, /Not a fair test/);
  set('ft-case-0', 'two');
  assert.equal(get('ft-answer-0').dataset.tone, 'good');
});
