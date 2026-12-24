import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { EXTRA_QUICK, MEASURES, RATCHET, compareConsistency, countCss, median } from '../lib/consistency-rules.mjs';

const at = (path) => new URL(`../${path}`, import.meta.url);

test('the consistency baseline is a ratchet', () => {
  const base = { 'a.html': { blueLinks: 2, smallText: 10 } };
  assert.deepEqual(compareConsistency({ 'a.html': { blueLinks: 2, smallText: 11 } }, base), [], 'the same, within slack');
  assert.deepEqual(compareConsistency({ 'a.html': { blueLinks: 0 } }, base), [], 'better');
  const [worse] = compareConsistency({ 'a.html': { blueLinks: 3 } }, base);
  assert.equal(worse.was, 2);
  assert.equal(worse.now, 3);
  assert.equal(compareConsistency({ 'a.html': { extraMenus: 1 } }, base).length, 1, 'a measure with no entry allows none');
});

test('a new page may be typical but may not have a plain fault', () => {
  assert.deepEqual(compareConsistency({ 'new.html': { buttonLooks: 12, textSizes: 14 } }, {}), []);
  assert.equal(compareConsistency({ 'new.html': { blueLinks: 1 } }, {})[0].isNew, true);
});

test('page length and menu position are reported, never enforced', () => {
  assert.deepEqual(compareConsistency({ 'a.html': { screens: 90, menuX: 5 } }, { 'a.html': {} }), []);
});

test('the baseline names real pages and known measures', () => {
  const base = JSON.parse(readFileSync(at('docs/consistency-baseline.json'), 'utf8'));
  assert.ok(Object.keys(base).length > 600);
  for (const [page, row] of Object.entries(base)) {
    assert.ok(existsSync(at(page)), `${page} is gone: remove its line`);
    for (const key of Object.keys(row)) assert.ok(RATCHET.includes(key), `${page}: ${key}`);
  }
  for (const page of EXTRA_QUICK) assert.ok(existsSync(at(page)), page);
  for (const key of RATCHET) assert.equal(typeof MEASURES[key].fresh, 'number', key);
});

test('CSS values are counted from declarations, not comments or longer names', () => {
  const n = countCss(['/* font-size: 9px */ .a-btn{font-size:1rem;color:#fff} .b{font-size:1rem;--my-font-size:3px;border-radius:var(--radius)} .button-x{font-size:2rem;padding:var(--space-2)}']);
  assert.equal(n['different font-size values'], 2);
  assert.equal(n['button class names'], 2);
  assert.equal(n['literal hex colours'], 1);
  assert.equal(n['uses of --space-*'], 1);
  assert.equal(n['uses of --radius*'], 1);
  assert.equal(median([5, 1, 3]), 3);
});
