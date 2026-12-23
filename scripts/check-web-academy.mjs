import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync('steam-lessons.html', 'utf8');
const plan = JSON.parse(fs.readFileSync('data/compendium-plan.json', 'utf8'));
const registry = JSON.parse(fs.readFileSync('data/lessons.json', 'utf8'));
const webPlan = plan.volumes.flatMap(v => v.modules).find(m => m.id === 'web-design');
const canonical = new Set(webPlan.units.flatMap(unit => unit.lessons));
const doc = new JSDOM(html).window.document;
const shelf = doc.getElementById('module-web');
const stages = ['web-connect','web-protect','web-build','web-publish','web-extend','web-history'];
const tiles = [...shelf.querySelectorAll('a.tile')];
const urls = tiles.map(tile => tile.getAttribute('href'));
assert.equal(urls.length, 33);
assert.equal(new Set(urls).size, urls.length, 'no duplicate lesson tiles');
assert.deepEqual([...shelf.querySelectorAll('[data-catalog-anchor]')].map(el => el.id), stages);
assert.deepEqual([...shelf.querySelectorAll('.web-learning-path a[data-catalog-jump]')].map(el => el.hash.slice(1)), stages);
assert.equal(shelf.querySelectorAll('.web-core-steps li').length, 4);
assert.equal(webPlan.units.length, stages.length);
assert.ok(urls.indexOf('lessons/computer-science/security/digital-privacy.html') < urls.indexOf('lessons/web-design/web-studio.html'));
assert.ok(urls.indexOf('lessons/web-design/web-local-server.html') < urls.indexOf('lessons/web-design/web-publish.html'));
assert.ok(urls.indexOf('lessons/web-design/web-flash-history.html') > urls.indexOf('lessons/web-design/web-publish.html'));
const guide = 'lessons/web-design/web-vscode-guide.html';
assert.ok(canonical.has(guide));
assert.equal(registry.lessons.find(l => l.url === guide)?.status, 'live');
assert.ok(!plan.supportingPages.some(p => p.url === guide));
for (const a of shelf.querySelectorAll('a[href]')) {
  const href = a.getAttribute('href');
  if (href.startsWith('#')) assert.ok(doc.getElementById(href.slice(1)), href);
  else assert.ok(fs.existsSync(href.split(/[?#]/)[0]), href);
}

// Use the same grouping and navigation scripts that run on the actual shelf.
const start = html.indexOf('    // Turn each existing chapter/grade cluster into a semantic pathway.');
const end = html.indexOf('    // Prefer a relevant local image', start);
assert.ok(start >= 0 && end > start);
const {window: w} = new JSDOM('<!doctype html><html><body><div id="catalog-browser"><button id="catalog-directory-button">Directory</button><div id="catalog-browser-actions"></div><button id="catalog-previous-button">Previous</button><button id="catalog-next-button">Next</button><span id="catalog-browser-status"></span></div><div id="catalog-module-directory"></div>' + shelf.outerHTML + '</body></html>', {
  url: 'https://classroom.example/steam-lessons.html#web-build',
  runScripts: 'outside-only', pretendToBeVisual: true
});
w.scrollTo = () => {};
w.performance.getEntriesByType = () => [];
w.HTMLElement.prototype.getClientRects = function () {
  return this.closest('[hidden], .grade-hidden, .lesson-hidden, .shelf-miss') ? [] : [{}];
};
w.matchMedia = () => ({ matches: true });
const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
try {
  w.eval(html.slice(start,end));
  for (const script of ['assets/js/search-rank.js','assets/js/pages/steam-module-index.js','assets/js/pages/steam-module-browser.js']) {
    w.eval(fs.readFileSync(script,'utf8'));
  }
  const d = w.document;
  const active = d.querySelector('.catalog-active-module');
  assert.equal(active?.id, 'module-web', 'chapter deep-link opens the Web module');
  assert.equal(w.location.hash, '#web-build');
  const chapters = [...active.querySelectorAll('.lesson-pathway')];
  assert.equal(chapters.length, 6);
  chapters.forEach((chapter,i) => {
    const actual = [...chapter.querySelectorAll('a.tile')].map(a => a.getAttribute('href')).filter(url => canonical.has(url));
    assert.deepEqual(actual, webPlan.units[i].lessons, 'chapter order matches compendium');
  });
  const path = active.querySelector('.web-learning-path');
  const publish = path.querySelector('[href="#web-publish"]');
  const historyLength = w.history.length;
  publish.click();
  assert.equal(w.location.hash, '#web-publish');
  assert.equal(w.history.length, historyLength, 'chapter jumps replace the shelf history entry');
  assert.equal(d.activeElement, d.querySelector('#web-publish strong'));
  const search = active.querySelector('.shelf-find input');
  search.value = 'Visual Studio Code';
  search.dispatchEvent(new w.Event('input',{bubbles:true}));
  await delay(350);
  assert.ok(!active.querySelector('a.tile[href="'+guide+'"]').classList.contains('shelf-miss'), 'VS Code guide is searchable');
  assert.equal(path.querySelector('[href="#web-build"]').getAttribute('aria-disabled'), 'false');
  assert.equal(publish.getAttribute('aria-disabled'), 'true', 'filtered chapter jump is disabled');
  publish.click();
  assert.equal(w.location.hash, '#web-publish');
  search.value = '';
  search.dispatchEvent(new w.Event('input',{bubbles:true}));
  await delay(350);
  assert.equal(publish.getAttribute('aria-disabled'), 'false');
  const connect = path.querySelector('[href="#web-connect"]');
  connect.click();
  assert.equal(w.location.hash, '#web-connect');
  const connectTiles = [...chapters[0].querySelectorAll('a.tile')];
  connectTiles.forEach(tile => tile.classList.add('grade-hidden'));
  await delay(180);
  assert.equal(connect.getAttribute('aria-disabled'), 'true');
  const protect = path.querySelector('[href="#web-protect"]');
  protect.click();
  assert.equal(w.location.hash, '#web-protect');
  connect.click();
  assert.equal(w.location.hash, '#web-protect', 'grade-filtered link cannot navigate');
} finally {
  w.close();
}
console.log('Web academy: six chapters, 33 unique lesson tiles, canonical order, deep links, search and grade filters passed.');
