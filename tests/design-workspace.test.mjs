import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const source = read('assets/js/design-workspace.js');
const home = new JSDOM(read('design-studio.html'));
const paths = [...home.window.document.querySelectorAll('.ds-card')].map(a => a.getAttribute('href'));
assert.equal(paths.length, 9);
for (const path of paths) test('Design controls: ' + path, () => {
  const {window} = new JSDOM(read(path), {url:'https://example.org/' + path, runScripts:'outside-only'});
  try {
    const doc = window.document;
    const script = doc.querySelector('script[src$="/design-workspace.js"]');
    assert.equal(new URL(script.src).pathname, '/assets/js/design-workspace.js');
    Object.defineProperty(doc, 'currentScript', {value:script});
    const app = doc.querySelector('[data-creation-app]');
    if (app) app.insertAdjacentHTML('afterbegin', '<div class="creation-app-toolbar"><button>Full screen</button></div>');
    window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    window.HTMLDialogElement.prototype.close = function () { this.open = false; };
    window.eval(source);
    const bar = doc.querySelector('.ds-strip');
    assert.equal(bar.querySelector('a').pathname || new URL(bar.querySelector('a').href).pathname, '/design-studio.html');
    if (app) assert(bar.classList.contains('creation-app-toolbar'));
    bar.querySelector('[data-guide]').click();
    assert(bar.querySelector('dialog.ds-helper').open);
    bar.querySelector('[data-size]').click();
    assert(bar.classList.contains('ds-large'));
    bar.querySelector('[data-reset]').click();
    assert(!bar.classList.contains('ds-large'));
    const target = doc.createElement('button');
    target.textContent = 'Delete test item';
    target.getClientRects = () => [{}];
    target.scrollIntoView = () => {};
    let clicked = false;
    target.onclick = () => { clicked = true; };
    (app || doc.querySelector('[data-perspective-city], #piv-studio-root, [data-px-lab]')).append(target);
    bar.querySelector('[data-find]').click();
    bar.querySelector('.ds-matches button').click();
    assert.equal(doc.activeElement, target);
    assert(!clicked);
  } finally { window.close(); }
});
