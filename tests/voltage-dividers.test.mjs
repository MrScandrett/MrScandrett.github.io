import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('assets/js/lessons/voltage-dividers-kirchhoff.js', 'utf8');

function loadDividerLab() {
  const svg = {
    textContent: '',
    children: [],
    setAttribute() {},
    appendChild(n) { this.children.push(n); },
  };
  const nodes = {
    'div-svg': svg,
    'div-response': { textContent: '', setAttribute() {}, appendChild() {} },
    'div-response-note': { textContent: '' },
    'div-budget': { textContent: '', append() {} },
    'div-coach': { dataset: {}, innerHTML: '' },
    'div-vout-label': { innerHTML: '' },
    'div-vout': { textContent: '' },
    'div-vout0': { textContent: '' },
    'div-adc': { textContent: '' },
    'div-i': { textContent: '' },
    'div-p-div': { textContent: '' },
    'div-p-load': { textContent: '' },
    'div-score': { textContent: '' },
    'div-r1-label': { textContent: '' },
    'div-rload-wrap': { hidden: true },
    'div-mode': { addEventListener() {}, querySelectorAll: () => [] },
    'div-vin': { value: '5', min: '1', max: '12', step: '0.1', addEventListener() {} },
    'div-r1': { value: '24', addEventListener() {} },
    'div-r2': { value: '24', addEventListener() {} },
    'div-rload': { value: '12', addEventListener() {} },
    'div-light': { value: '60', addEventListener() {} },
    'div-knob': { value: '50', addEventListener() {} },
    'div-swap': { addEventListener() {}, setAttribute() {} },
    'div-load': { addEventListener() {}, setAttribute() {}, textContent: '' },
  };
  const EELab = {
    fmt(v, unit) {
      if (unit === 'W') return v < 1e-3 ? (v * 1e6).toFixed(0) + ' µW' : v < 1 ? (v * 1e3).toFixed(1) + ' mW' : v.toFixed(2) + ' W';
      if (unit === 'A') return v < 1e-3 ? (v * 1e6).toFixed(0) + ' µA' : v < 1 ? (v * 1e3).toFixed(1) + ' mA' : v.toFixed(2) + ' A';
      if (unit === 'V') return v.toFixed(2) + ' V';
      return v + ' ' + unit;
    },
    tabs() {},
    slider(el, cb) { if (el) cb(Number(el.value || 0)); },
  };
  const win = {
    matchMedia: () => ({ matches: false, addEventListener() {} }),
  };
  const doc = {
    getElementById: (id) => nodes[id] || null,
    querySelectorAll: () => [],
    createElementNS: (_ns, tag) => ({ tagName: tag, style: { setProperty() {} }, setAttribute() {}, appendChild() {}, textContent: '' }),
    createElement: (tag) => ({ tagName: tag, className: '', style: {}, setAttribute() {}, append() {}, appendChild() {}, textContent: '' }),
  };
  vm.runInNewContext(SOURCE, { window: win, globalThis: win, document: doc, EELab });
  return win.DividerLab;
}

const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

test('DividerLab separates divider heat loss from load power and preserves unloaded Vout', () => {
  const lab = loadDividerLab();
  lab.state.mode = 'fixed';
  lab.state.vin = 5;
  lab.state.r1 = 100000;
  lab.state.r2 = 100000;

  lab.state.load = false;
  const unloaded = lab.solve();
  assert.ok(near(unloaded.vout, 2.5));
  assert.ok(near(unloaded.vout0, 2.5));
  assert.equal(unloaded.pLoad, 0);
  assert.ok(near(unloaded.pDivider, unloaded.p));

  lab.state.load = true;
  lab.state.rl = 1000;
  const loaded = lab.solve();
  assert.ok(near(loaded.vout0, 2.5), 'unloaded voltage stays 2.5 V for side-by-side comparison');
  assert.ok(loaded.vout < 0.06, `loaded output sags (${loaded.vout})`);
  assert.ok(near(loaded.pDivider + loaded.pLoad, loaded.p, 1e-10), 'divider heat + load power equals total supply power');
  assert.ok(loaded.efficiency < 0.02, 'heavily loaded 100k divider wastes >98% of power');

  // Stiff divider: 100 Ω + 100 Ω driving a 1 kΩ load
  lab.state.r1 = 100;
  lab.state.r2 = 100;
  const stiff = lab.solve();
  assert.ok((stiff.vout0 - stiff.vout) / stiff.vout0 <= 0.1, 'stiff divider holds within 10%');
  assert.ok(near(stiff.pDivider + stiff.pLoad, stiff.p, 1e-9));
});
