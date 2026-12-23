import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountRibbon } from '../assets/js/workspace-ribbon.mjs';
import { JSDOM } from 'jsdom';

for (const name of ['writer', 'slides', 'data-studio']) {
  test(name + ' ribbon navigation, practice and persistence', async () => {
    const html = readFileSync(new URL('../lessons/computer-science/office/' + name + '.html', import.meta.url), 'utf8');
    const { window } = new JSDOM(html, { url:'https://example.org/' });
    const { document } = window;
    const root = document.querySelector('[data-ribbon]');
    const app = root.closest('[data-creation-primary]');
    const original = root.cloneNode(true);
    mountRibbon(root);
    const active = () => root.querySelector('[data-panel]:not([hidden])')?.dataset.panel;
    assert.equal(active(), 'Home');
    const choices = [...root.querySelectorAll('.ribbon-choices button')];
    for (const item of choices) {
      item.click();
      assert.equal(active(), item.textContent);
      assert.equal(root.querySelectorAll('[data-panel]:not([hidden])').length, 1);
    }
    choices.at(-1).dispatchEvent(new window.KeyboardEvent('keydown', { key:'ArrowRight', bubbles:true }));
    assert.equal(document.activeElement, choices[0]);
    if (name === 'writer') {
      choices.at(-1).click();
      app.dataset.level = 'Beginner';
      await Promise.resolve();
      assert.equal(active(), 'Home');
      assert.ok(choices.at(-1).hidden);
    }
    root.querySelector('.ribbon-fold').click();
    assert.equal(active(), undefined);
    root.querySelector('[data-panel="Home"] select').dispatchEvent(new window.Event('workspace:reveal', { bubbles:true }));
    assert.equal(active(), 'Home');
    root.replaceWith(original);
    mountRibbon(original);
    assert.equal(original.querySelector('.ribbon-fold').getAttribute('aria-expanded'), 'false');
    original.querySelector('.ribbon-fold').click();
    assert.equal(original.querySelector('[data-panel]:not([hidden])').dataset.panel, 'Home');
    window.close();
  });
}

for (const [name,label] of [['writer','Outline'],['slides','Notes'],['data-studio','Actions']]) {
  test(name + ' phone disclosure and independent desktop ribbon', () => {
    const html = readFileSync(new URL('../lessons/computer-science/office/' + name + '.html', import.meta.url), 'utf8');
    const { window } = new JSDOM(html, {url:'https://example.org/'});
    const media = Object.assign(new window.EventTarget(), {matches:true});
    window.matchMedia = () => media;
    const doc = window.document;
    const root = doc.querySelector('[data-ribbon]');
    mountRibbon(root);
    const fold = root.querySelector('.ribbon-fold');
    assert.equal(fold.getAttribute('aria-expanded'),'false');
    const toggle = doc.querySelector('.office-disclosure');
    assert.equal(toggle.textContent,label);
    const target = doc.getElementById(toggle.getAttribute('aria-controls').split(' ')[0]);
    toggle.click();
    assert.equal(toggle.getAttribute('aria-expanded'),'true');
    target.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));
    assert.equal(toggle.getAttribute('aria-expanded'),'false');
    target.dispatchEvent(new window.Event('workspace:reveal',{bubbles:true}));
    assert.equal(toggle.getAttribute('aria-expanded'),'true');
    fold.click();
    fold.click();
    media.matches = false;
    media.dispatchEvent(new window.Event('change'));
    assert.equal(fold.getAttribute('aria-expanded'),'true');
    media.matches = true;
    media.dispatchEvent(new window.Event('change'));
    assert.equal(fold.getAttribute('aria-expanded'),'false');
    window.close();
  });
}
