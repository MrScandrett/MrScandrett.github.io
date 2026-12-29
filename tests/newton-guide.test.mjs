import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => readFileSync(path, 'utf8');
const base = 'lessons/physics/mechanics/newtons-laws';
test('Newton investigations and delivery use the live physics loop', () => {
  const { window: w } = new JSDOM(read(base + '.html'), { runScripts: 'outside-only' });
  const el = selector => w.document.querySelector(selector);
  const ctx = new Proxy({}, { get: () => () => ctx });
  let frame;
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.SimKit = {
    canvas2d: () => ({ ctx, width: 720, height: 360 }),
    theme: { colors: () => ({}) }, stage: () => ({}), loop: fn => { frame = fn; }
  };
  w.eval(read(base + '-lab.js'));
  w.eval(read('assets/js/lessons/newton-guide.js'));
  function trial() {
    el('#ng-options button').click();
    for (let i = 0; i < 200 && el('.ng-running'); i++) frame(0.05);
    assert.ok(el('#ng-result').textContent);
  }
  for (const level of [0, 1, 2]) {
    el('#ng-route button').click();
    el('#ng-level').selectedIndex = level;
    el('#ng-level').dispatchEvent(new w.Event('change'));
    for (let i = 0; i < 4; i++) {
      trial();
      el('#ng-steps .primary').click();
    }
    for (const force of [100, 180, 150]) {
      const input = el('#ng-options input');
      input.value = force;
      input.dispatchEvent(new w.Event('input'));
      trial();
      assert.equal(w.NewtonLab.state().push.lanes[0].v.toFixed(1), (force / 25).toFixed(1));
      assert.equal(!!el('#ng-steps .primary'), force === 150);
      if (force !== 150) el('#ng-steps button').click();
    }
    el('#ng-steps .primary').click();
    assert.ok(el('#ng-guide').hidden);
  }
  el('#ng-mission').click();
  assert.ok(el('#ng-options input'));
  el('[data-ng-scenario="skate-cart"]').click();
  assert.ok(el('#ng-guide').hidden);
  assert.equal(w.NewtonLab.state().S.mode, 'skate');
  w.close();
});
