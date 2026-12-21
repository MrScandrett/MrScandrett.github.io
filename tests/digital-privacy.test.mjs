import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(new URL('../lessons/computer-science/security/digital-privacy.html', import.meta.url), 'utf8');
const js = fs.readFileSync(new URL('../assets/js/lessons/digital-privacy.js', import.meta.url), 'utf8');
function page() {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url:'https://example.test/lesson' });
  dom.window.eval(js);
  const doc = dom.window.document;
  const get = id => doc.getElementById(id);
  const click = id => get(id).click();
  return { dom, doc, get, click };
}
test('password examples have the requested length and ideal randomness', () => {
  const { dom, get, click } = page();
  assert.match(get('dp-example').textContent, /^[A-Za-z0-9_-]{20}$/);
  get('dp-length').value = '32';
  get('dp-length').dispatchEvent(new dom.window.Event('input'));
  assert.match(get('dp-example').textContent, /^[A-Za-z0-9_-]{32}$/);
  assert.equal(get('dp-bits').textContent, '192 bits');
  const old = get('dp-example').textContent;
  click('dp-generate');
  assert.notEqual(get('dp-example').textContent, old);
  dom.window.close();
});
test('vault illustrates direct reuse exposure and reset', () => {
  const { dom, doc, get, click } = page();
  click('dp-tab-vault'); assert.equal(get('dp-vault').hidden, false);
  click('dp-leak');
  assert.equal(doc.querySelectorAll('.dp-account[data-exposed=true]').length, 6);
  doc.querySelector('input[value=unique]').click();
  assert.equal(doc.querySelectorAll('.dp-account[data-exposed=true]').length, 1);
  click('dp-restore');
  assert.equal(doc.querySelectorAll('.dp-account[data-exposed=true]').length, 0);
  dom.window.close();
});
test('all eight spam decisions work and restart resets score', () => {
  const { dom, get, click } = page();
  click('dp-tab-inbox');
  const correct = [0, 2, 1, 3, 0, 1, 2, 3];
  correct.forEach(index => {
    get('dp-message-options').querySelectorAll('button')[index].click();
    assert.match(get('dp-message-feedback').textContent, /Good decision/);
    click('dp-message-next');
  });
  assert.equal(get('dp-message-title').textContent, '8 of 8 correct');
  click('dp-message-reset');
  assert.equal(get('dp-message-score').textContent, '0 / 8 correct');
  get('dp-message-options').querySelectorAll('button')[1].click();
  assert.match(get('dp-message-feedback').textContent, /Not quite/);
  assert.equal(get('dp-message-score').textContent, '0 / 8 correct');
  dom.window.close();
});
test('permissions and privacy checklist update without persistence', () => {
  const { dom, doc, get, click } = page();
  click('dp-tab-data');
  doc.querySelectorAll('#dp-permissions input').forEach(input => input.click());
  assert.match(get('dp-permission-result').textContent, /Nice!/);
  click('dp-permission-reset');
  assert.match(get('dp-permission-result').textContent, /5 unnecessary/);
  click('dp-tab-plan');
  doc.querySelectorAll('#dp-checklist input').forEach(input => input.click());
  assert.equal(get('dp-plan-count').textContent, '10 of 10 complete');
  assert.equal(get('dp-plan-progress').value, 10);
  assert.equal(dom.window.localStorage.length, 0);
  click('dp-plan-reset');
  assert.equal(get('dp-plan-progress').value, 0);
  dom.window.close();
});
test('tab keyboard navigation and print action', () => {
  const { dom, get, click } = page();
  get('dp-tab-password').dispatchEvent(new dom.window.KeyboardEvent('keydown', { key:'ArrowRight', bubbles:true }));
  assert.equal(get('dp-tab-vault').getAttribute('aria-selected'), 'true');
  assert.equal(get('dp-password').hidden, true);
  get('dp-tab-vault').dispatchEvent(new dom.window.KeyboardEvent('keydown', { key:'End', bubbles:true }));
  assert.equal(get('dp-plan').hidden, false);
  let called = false;
  dom.window.print = () => { called = true; };
  click('dp-print');
  assert.equal(called, true);
  assert.equal(dom.window.document.body.classList.contains('dp-print-plan'), true);
  dom.window.dispatchEvent(new dom.window.Event('afterprint'));
  assert.equal(dom.window.document.body.classList.contains('dp-print-plan'), false);
  dom.window.close();
});
