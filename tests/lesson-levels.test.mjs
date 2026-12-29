import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const scriptSrc = fs.readFileSync('assets/js/lesson-levels.js', 'utf8');

function mount(html, url = 'http://127.0.0.1:8080/lesson.html') {
  const dom = new JSDOM(html, { url, runScripts: 'outside-only' });
  const win = dom.window;
  const ctx = vm.createContext(win);
  vm.runInContext(scriptSrc, ctx);
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'));
  return { win, doc: win.document, L: win.LessonLevels };
}

test('LessonLevels exposes the 4 ordered comprehension tiers', () => {
  const { L } = mount('<main data-lesson-levels></main>');
  assert.deepEqual(Array.from(L.LEVELS, (l) => l.id), ['discover', 'explore', 'understand', 'engineer']);
  assert.equal(L.atLeast('understand', 'explore'), true);
  assert.equal(L.atLeast('explore', 'understand'), false);
  assert.equal(L.atLeast('engineer', 'engineer'), true);
  assert.equal(L.isValid('master'), false);
});

test('builds accessible bar and filters data-min-level / data-only-level elements', () => {
  const { doc, L } = mount(`
    <main data-lesson-levels data-default-level="discover">
      <div class="llv-bar" data-llv-bar></div>
      <p id="p-disc" data-only-level="discover explore">Simple analogy</p>
      <p id="p-expl" data-min-level="explore">Guided experiment</p>
      <p id="p-und" data-min-level="understand">Vocabulary</p>
      <p id="p-eng" data-min-level="engineer">Integral formula</p>
      <button id="unlock" data-level-set="engineer">Unlock Engineer</button>
    </main>
  `);

  assert.equal(L.get(), 'discover');
  assert.equal(doc.querySelectorAll('[data-llv-pick]').length, 4);
  assert.equal(doc.getElementById('p-disc').hidden, false);
  assert.equal(doc.getElementById('p-expl').hidden, true);
  assert.equal(doc.getElementById('p-und').hidden, true);
  assert.equal(doc.getElementById('p-eng').hidden, true);
  assert.equal(doc.querySelector('[data-llv-pick="discover"]').getAttribute('aria-pressed'), 'true');

  // Switch via bar button
  doc.querySelector('[data-llv-pick="understand"]').click();
  assert.equal(L.get(), 'understand');
  assert.equal(doc.getElementById('p-disc').hidden, true);
  assert.equal(doc.getElementById('p-expl').hidden, false);
  assert.equal(doc.getElementById('p-und').hidden, false);
  assert.equal(doc.getElementById('p-eng').hidden, true);
  assert.equal(doc.defaultView.localStorage.getItem(L.STORAGE_KEY), 'understand');

  // Switch via unlock CTA button
  const seen = [];
  L.onChange((d) => seen.push(d.level));
  doc.getElementById('unlock').click();
  assert.equal(L.get(), 'engineer');
  assert.deepEqual(seen, ['engineer']);
  assert.equal(doc.getElementById('p-eng').hidden, false);
});

test('URL ?level= overrides default and localStorage', () => {
  const { L } = mount(
    '<main data-lesson-levels data-default-level="discover"><div data-llv-bar></div></main>',
    'http://127.0.0.1:8080/lesson.html?level=explore'
  );
  assert.equal(L.get(), 'explore');
});

test('ignores unknown level values safely', () => {
  const { L } = mount(
    '<main data-lesson-levels data-default-level="understand"><div data-llv-bar></div></main>',
    'http://127.0.0.1:8080/lesson.html?level=bogus'
  );
  assert.equal(L.get(), 'understand');
  L.set('bogus');
  assert.equal(L.get(), 'understand');
});
