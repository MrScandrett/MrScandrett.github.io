import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('XOR needs nonlinear hidden units and edits pause training', () => {
  const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
  const {window} = new JSDOM(read('lessons/computer-science/artificial-intelligence/neural-network-studio.html'), {runScripts:'outside-only', url:'https://example.test/?mode=research'});
  let tick;
  window.setInterval = callback => { tick = callback; return 1; };
  window.clearInterval = () => { tick = null; };
  window.eval(read('assets/js/neural-network-studio.js'));
  const get = id => window.document.getElementById(id);
  const train = () => {
    get('train').click();
    for (let i=0;i<40;i++) tick();
    assert.equal(get('epoch').textContent,'200');
  };
  train();
  assert.equal(get('accuracy').textContent,'100%');
  const slider = get('weights').querySelector('input');
  slider.value = '2';
  slider.dispatchEvent(new window.Event('input'));
  assert.equal(tick,null);
  assert.equal(get('weights').querySelector('output').textContent,'2.00');
  for (const depth of [0,2]) {
    get('depth').value = depth;
    get('activation').value = 'Linear';
    get('reset').click();
    train();
    assert.notEqual(get('accuracy').textContent,'100%');
  }
  window.close();
});
