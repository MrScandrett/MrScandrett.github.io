import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('lessons/language-literature/baloney-detection-kit.html');
const model = read('assets/js/lessons/online-check-model.js');
const js = read('assets/js/lessons/online-check.js');
(0, eval)(model);
const M = globalThis.OnlineCheckModel;

function page(hash = '') {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/lesson' + hash });
  dom.window.eval(model);
  dom.window.eval(js);
  const doc = dom.window.document;
  const press = (act, id) => doc.querySelector(`#online-check [data-act="${act}"]${id ? `[data-id="${id}"]` : ''}`).click();
  return { doc, press, host: doc.getElementById('online-check'), step: () => doc.querySelector('.oc-step').textContent };
}

test('every case is complete, fictional, and settled by a check it has', () => {
  assert.equal(new Set(M.CASES.map(c => c.id)).size, M.CASES.length);
  for (const c of M.CASES) {
    assert.match(c.site, /^[a-z-]+\.example\//, c.id);
    assert.ok(M.VERDICTS.some(v => v.id === c.answer), c.id);
    for (const k of M.CHECKS) assert.ok(c.found[k.id].length, `${c.id}/${k.id}`);
    assert.ok(c.found[c.decisive] && c.why && c.habit, c.id);
  }
});

test('the answers are mixed, so "always say fake" fails', () => {
  for (const v of M.VERDICTS) assert.ok(M.CASES.some(c => c.answer === v.id), v.id);
  assert.ok(M.CASES.filter(c => c.answer === 'fake').length < M.CASES.length / 2);
});

test('feedback separates being wrong from being sure and wrong', () => {
  const chick = M.byId('chick');
  assert.equal(M.feedback(chick, 'fake', 'high').right, true);
  assert.notEqual(M.feedback(chick, 'real', 'high').note, M.feedback(chick, 'real', 'low').note);
  assert.match(M.feedback(M.byId('boom'), 'fake', 'high').title, /Too soon/);
});

test('the page: gut call, two checks, then a decision', () => {
  const { doc, press, step } = page();
  assert.ok(doc.querySelector('.oc-tab[data-id="origin"]').disabled, 'checks wait for the gut call');
  press('gut', 'fake');
  press('tab', 'source');
  assert.equal(doc.querySelector('[data-act="verdict"]'), null);
  press('tab', 'origin');
  assert.ok(doc.querySelector('[aria-label*="Ocean Tunnel"]'), 'the uncropped photo');
  press('verdict', 'misleading');
  assert.ok(doc.querySelector('[data-act="finish"]').disabled, 'confidence is required');
  press('sure', 'mid');
  press('finish');
  assert.match(step(), /You got it/);
  press('next');
  assert.equal(doc.querySelector('.oc-case[aria-pressed="true"]').dataset.id, 'octopus');
});

test('finishing every post compares gut calls with checked answers', () => {
  const { press, step } = page();
  M.CASES.forEach((c, i) => {
    press('gut', 'fake');
    press('tab', 'source'); press('tab', 'compare');
    press('verdict', c.answer); press('sure', 'high'); press('finish');
    if (i < M.CASES.length - 1) press('next');
  });
  const gut = M.CASES.filter(c => c.answer === 'fake').length;
  assert.match(step(), new RegExp(`gut was right on ${gut}\\. After checking, you were right on ${M.CASES.length}`));
});

test('modes switch, and #online opens the online half', () => {
  const plain = page();
  assert.equal(plain.host.hidden, true);
  plain.doc.querySelector('[data-bdk-mode="online"]').click();
  assert.equal(plain.host.hidden, false);
  assert.equal(page('#online').host.hidden, false);
});
