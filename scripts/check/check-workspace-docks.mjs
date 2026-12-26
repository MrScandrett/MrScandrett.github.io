import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

import { bindSheetPinch } from '../../assets/js/lessons/sheet-pinch.mjs';

const sheet = new EventTarget();
sheet.setPointerCapture = () => {};
let changes = [], actions = 0;
bindSheetPinch(sheet, () => true, (...args) => changes.push(args), () => {});
sheet.addEventListener('pointerdown', () => actions++);
function touch(type, pointerId, clientX) {
  sheet.dispatchEvent(Object.assign(new Event('pointer' + type), {
    pointerId, clientX, clientY:0, pointerType:'touch', isPrimary:pointerId === 1
  }));
}
touch('down',1,10);
touch('down',2,30);
touch('move',2,50);
assert.equal(changes[0][2],2);
assert.equal(changes[0][1].x,30);
touch('cancel',2,50);
touch('move',1,15);
touch('up',1,15);
touch('down',1,10);
assert.equal(actions,2);
assert.equal(changes.length,1);

const files = [
  'technical-elements/stagecraft/projection-mapping',
  'engineering/arduino-and-electronics/electronic-schematics',
  'technical-elements/stagecraft/stage-plotting',
  '3d-design/sculpture/pottery', '3d-design/sculpture/clay-sculpture',
  ...['text-adventure-builder','trail-game-builder','inside-classic-snake','roguelike-builder']
    .map(name => 'computer-science/graphics-and-games/' + name),
  '3d-design/cad-and-printing/cad-camera-controls'
];
for (const file of files) {
  const {window: w} = new JSDOM(readFileSync('lessons/' + file + '.html', 'utf8'), {
    url: 'https://example.test/lessons/' + file + '.html', runScripts: 'outside-only', pretendToBeVisual: true
  });
  try {
    const d = w.document;
    const queries = [];
    w.matchMedia = query => {
      const mq = Object.assign(new w.EventTarget(), {matches:query.includes('max-width')});
      queries.push(mq);
      return mq;
    };
    w.visualViewport = Object.assign(new w.EventTarget(), {height:700,offsetTop:0,scale:1});
    w.scrollTo = () => {};
    w.ResizeObserver = class { observe() {} };
    const script = d.querySelector('script[src$="/creation-app.js"]');
    Object.defineProperty(d, 'currentScript', {value:script});
    w.eval(readFileSync('assets/js/creation-app.js','utf8'));
    if (file.endsWith('camera-controls')) {
      const host = d.querySelector('[data-design3d-workshop]');
      host.innerHTML = '<div class="d3w-layout"><div class="d3w-stage"></div><div class="d3w-controls"></div></div>';
      for (let i=0; i<2; i++) host.dispatchEvent(new w.Event('workspace:ready',{bubbles:true}));
    }
    const grid = d.querySelector('[data-touch-active]');
    assert.ok(grid,file);
    assert.equal(grid.querySelectorAll('.creation-dock').length,1);
    const buttons = [...grid.querySelectorAll('.creation-dock button')];
    const panels = buttons.map(button => d.getElementById(button.getAttribute('aria-controls')));
    assert.ok(panels.every(p => p.hasAttribute('data-touch-folded')));
    if (file.endsWith('pottery')) {
      const swipe = (y) => {
        buttons[0].dispatchEvent(Object.assign(new w.Event('touchstart',{bubbles:true}),{touches:[{clientX:5,clientY:100}]}));
        buttons[0].dispatchEvent(Object.assign(new w.Event('touchend',{bubbles:true,cancelable:true}),{changedTouches:[{clientX:5,clientY:y}]}));
      };
      swipe(50);
      assert.equal(buttons[0].getAttribute('aria-expanded'),'true');
      swipe(150);
      assert.equal(buttons[0].getAttribute('aria-expanded'),'false');
      const app = grid.closest('[data-creation-app]');
      const full = app.querySelector('.creation-app-fullscreen');
      full.click();
      w.visualViewport.height = 380;
      w.visualViewport.dispatchEvent(new w.Event('resize'));
      await new Promise(resolve => w.requestAnimationFrame(resolve));
      assert.equal(app.style.getPropertyValue('--workspace-height'),'380px');
      full.click();
      assert.equal(app.style.getPropertyValue('--workspace-height'),'');
    }
    const setMedia = (index,matches) => {
      queries[index].matches = matches;
      queries[index].dispatchEvent(new w.Event('change'));
    };
    setMedia(1,true);
    if (!file.endsWith('pottery')) assert.ok(grid.hasAttribute('data-touch-split'));
    setMedia(1,false);
    buttons[0].click();
    const input = d.createElement('input');
    panels[0].append(input);
    input.value = 'draft';
    if (buttons.length > 1) {
      buttons[1].click();
      assert.ok(panels[0].hasAttribute('data-touch-folded'));
      input.dispatchEvent(new w.Event('workspace:reveal',{bubbles:true}));
      assert.ok(panels[1].hasAttribute('data-touch-folded'));
    }
    setMedia(0,false);
    assert.ok(!grid.hasAttribute('data-touch-active'));
    setMedia(0,true);
    assert.equal(buttons[0].getAttribute('aria-expanded'),'true');
    assert.equal(input.value,'draft');
    input.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
    assert.equal(d.activeElement,buttons[0]);
    assert.equal(buttons[0].getAttribute('aria-expanded'),'false');
  } finally { w.close(); }
}
console.log('Workspace dock tests passed for ' + files.length + ' layouts.');
