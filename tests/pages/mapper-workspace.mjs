import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { installWorkspace } from '../../assets/js/lessons/projection-mapper/workspace.mjs';

const html = readFileSync(new URL('../../lessons/technical-elements/stagecraft/projection-mapping.html', import.meta.url), 'utf8');
const { window } = new JSDOM(html, { url: 'https://localhost/' });
Object.assign(globalThis, {
  document: window.document, Event: window.Event, CustomEvent: window.CustomEvent, Option: window.Option, localStorage: window.localStorage,
  ResizeObserver: class { observe() {} }, requestAnimationFrame: fn => fn()
});
const get = selector => document.querySelector(selector);
const root = get('#mapper');
const original = root.innerHTML;
function start() {
  root.innerHTML = original;
  Object.defineProperty(get('.pm-main'), 'clientWidth', { value: 1180 });
  return installWorkspace(root, () => {}, () => {});
}
function choose(name) {
  const select = get('#pm-workspace');
  select.value = name;
  select.dispatchEvent(new window.Event('change'));
  assert.equal(select.value, name);
  for (const dock of root.querySelectorAll('.pm-panel')) {
    const tabs = dock.querySelectorAll('[data-rtab]');
    assert.equal(dock.querySelectorAll('.pm-tabpanel:not([hidden])').length, Number(!!tabs.length));
    for (const tab of tabs) {
      const panel = dock.querySelector('#' + tab.getAttribute('aria-controls'));
      assert.equal(!panel.hidden, tab.getAttribute('aria-selected') === 'true');
    }
  }
}
const activate = start();
const stage = get('#pm-stage');
for (const name of ['Beginner','Design','Animation','Rehearsal','Showtime','Calibration']) choose(name);
assert.equal(get('#pm-right').hidden, true);
activate('sources');
assert.equal(get('#pm-right').hidden, false);
choose('Mapping');
assert.ok(get('#pm-right #pm-tab-inspector:not([hidden])'));
get('#pm-right .pm-move-tab').click();
assert.ok(get('#pm-left #pm-tab-inspector:not([hidden])'));
get('#pm-tab-btn-inspector').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight' }));
assert.equal(document.activeElement.id, 'pm-tab-btn-surfaces');
Object.defineProperty(get('#pm-left'), 'offsetWidth', { value: 225 });
get('.pm-divider').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight' }));
assert.equal(get('.pm-divider').getAttribute('aria-valuenow'), '235');
get('[data-side="right"]').click();
get('#pm-layout-save').click();
get('#pm-layout-reset').click();
assert.equal(get('#pm-workspace').value, 'Beginner');
assert.equal(stage, get('#pm-stage'));
start();
choose('Saved');
assert.equal(get('#pm-right').hidden, true);
assert.equal(get('.pm-divider').getAttribute('aria-valuenow'), '235');
assert.ok(get('#pm-left #pm-tab-btn-cues'));
start();
assert.equal(get('#pm-right').hidden, true);
console.log('Mapper workspace checks passed');
