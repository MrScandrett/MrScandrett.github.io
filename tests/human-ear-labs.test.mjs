import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

test('hearing investigations respond to case, exposure, medium and pitch changes', async t => {
  const page = new JSDOM(readFileSync(new URL('../lessons/life-sciences/human-ear-anatomy.html', import.meta.url),'utf8'));
  globalThis.document = page.window.document;
  t.after(() => { delete globalThis.document; page.window.close(); });
  await import('../assets/js/lessons/hearing-labs.mjs');
  const el = name => document.getElementById('hearing-' + name);
  const change = (name, value) => {
    el(name).value = value;
    el(name).dispatchEvent(new page.window.Event('input',{bubbles:true}));
  };
  for (const button of document.querySelectorAll('.hearing-menu button')) {
    button.click();
    assert.equal(document.querySelectorAll('#fl-sec-hearing > div[id]:not([hidden])').length,1);
    assert.equal(document.getElementById(button.getAttribute('aria-controls')).hidden,false);
  }
  change('case','Middle-ear fluid');
  assert.match(el('result').textContent,/Air missed.*Bone detected/);
  change('pitch',4000);
  change('case','High-frequency hair cell damage');
  assert.match(el('result').textContent,/Air missed.*Bone missed/);
  change('pitch',8000);
  assert.match(el('result').textContent,/untested/);
  assert.equal(el('dose').value,50);
  change('db',94);
  assert.equal(el('dose').value,100);
  change('distance',100);
  assert.match(el('arrival').textContent,/291.55 ms.*66.67 ms/);
  change('sweep',1000);
  assert.match(el('match').textContent,/for Bat$/);
  change('angle',90);
  assert.match(el('delay').textContent,/Right first.*524.8/);
  change('medium',1500);
  change('angle',-90);
  assert.match(el('delay').textContent,/Left first.*120.0/);
  change('angle',0);
  assert.match(el('delay').textContent,/Simultaneous/);
  change('gap',10);
  assert.equal(el('status').textContent,'10 ms gap');
});
