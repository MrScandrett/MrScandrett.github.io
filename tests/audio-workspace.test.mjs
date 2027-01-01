import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { mountDock } from '../assets/js/workspace-ribbon.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const audio = 'lessons/technical-elements/audio-engineering/';
for (const page of ['music-lab.html', audio + 'digital-mixing-console.html']) {
  test(page + ' loads the built studio and switches views from the keyboard', async t => {
    const { window } = new JSDOM(read(page), { url:'https://example.org/' + page, runScripts:'outside-only' });
    t.after(() => window.close());
    // Test the DOM and command routing without starting playback or fetching audio.
    Object.assign(window, {
      fetch:async () => ({ ok:false }), matchMedia:() => ({ matches:false, addEventListener() {} }),
      ResizeObserver:class { observe() {} }, requestAnimationFrame:() => 1, cancelAnimationFrame() {},
      TextDecoder, TextEncoder, structuredClone
    });
    window.HTMLCanvasElement.prototype.getContext = () => new Proxy({ measureText:() => ({ width:2 }), createLinearGradient:() => ({ addColorStop() {} }) },
      { get:(object, key) => object[key] || (() => {}) });
    for (const script of window.document.scripts) {
      if (/\/(music-daw|music-channel-experiences|audio-effects|music-patch-routing|audio-kit|music-synth)/.test(script.src))
        window.eval(read('assets/js/' + script.src.split('/').pop()));
    }
    await new Promise(resolve => setImmediate(resolve));
    const root = window.document.querySelector('#trackStudio');
    const views = [...root.querySelectorAll('.daw-views button')];
    assert.equal(views.length, page === 'music-lab.html' ? 4 : 3);
    views[0].dispatchEvent(new window.KeyboardEvent('keydown', { key:'ArrowLeft', bubbles:true }));
    assert.equal(root.dataset.view, 'instrument');
    assert.equal(window.document.activeElement, views.at(-1));
    views.at(-1).dispatchEvent(new window.KeyboardEvent('keydown', { code:'Digit1', key:'!', shiftKey:true, bubbles:true }));
    assert.equal(root.dataset.view, 'tracks');
    assert.ok(root.querySelector('.daw-transport [data-ref="meter"]'));
    assert.ok(root.querySelector('.daw-command-strip [data-act="save-copy"]'));
    if (page === 'music-lab.html') {
      const button = root.querySelector('.daw-sound-toggle');
      mountDock(button);
      button.click();
      assert.ok(root.querySelector('#daw-sounds[data-dock-closed]'));
      assert.ok(!root.querySelector('[data-act="record"]').closest('[data-dock-closed]'));
    }
  });
}

for (const name of ['audio-mixer-signal-flow','recording-studio-sessions','eq-problem-frequency','audio-compression']) {
  test(name + ' keeps listening controls outside optional panels', () => {
    const { window } = new JSDOM(read(audio + name + '.html'));
    const doc = window.document;
    const rack = doc.querySelector('.audio-rack-toggle');
    if (rack) {
      mountDock(rack);
      rack.click();
      assert.ok(doc.querySelector('.te-wb-split > [data-dock-closed]'));
      assert.ok(!doc.querySelector('#play,#eq-local-loop-btn').closest('[data-dock-closed]'));
    } else {
      assert.ok(doc.querySelector('.audio-view-bar :is(#tone-btn,#rs-audio-kill)'));
      for (const tab of doc.querySelectorAll('.audio-view-bar [role=tab]')) {
        assert.equal(doc.getElementById(tab.getAttribute('aria-controls')).getAttribute('aria-labelledby'), tab.id);
      }
    }
    window.close();
  });
}
