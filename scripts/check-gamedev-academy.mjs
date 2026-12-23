import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync('steam-lessons.html', 'utf8');
const plan = JSON.parse(fs.readFileSync('data/compendium-plan.json', 'utf8'));
const gamePlan = plan.volumes.flatMap(volume => volume.modules).find(module => module.id === 'game-development');
const expectedIds = ['gamedev-discover', 'gamedev-builders', 'gamedev-program', 'gamedev-specialize', 'gamedev-engineer', 'gamedev-publish'];
const canonical = new Set(gamePlan.units.flatMap(unit => unit.lessons));
const source = new JSDOM(html).window.document;
const module = source.getElementById('module-gamedev');
const builderUrls = gamePlan.units[1].lessons;

// Verify the static shelf and curated shortcuts before the DOM enhancement.
const tiles = [...module.querySelectorAll('a.tile')];
assert.equal(tiles.length, 39, '39 unique lesson and companion tiles');
assert.equal(new Set(tiles.map(tile => tile.getAttribute('href'))).size, 39);
assert.equal(canonical.size, 35, '35 canonical lessons');
assert.deepEqual([...module.querySelectorAll('[data-catalog-anchor]')].map(el => el.id), expectedIds);
assert.deepEqual([...module.querySelectorAll('.gamedev-progression-steps a')].map(el => el.getAttribute('href').slice(1)), expectedIds);
assert.deepEqual([...module.querySelectorAll('a.gamedev-builder-tile')].map(el => el.getAttribute('href')), builderUrls);
assert.equal(builderUrls.length, 5);
const tutorialBase = 'lessons/computer-science/graphics-and-games/game-tutorials/';
const tutorialOrder = ['clicker', 'quiz', 'cyoa', 'maze', 'catch', 'pong', 'flappy', 'shooter', 'rhythm'];
const tutorialUrls = tutorialOrder.map(slug => tutorialBase + slug + '.html');
const tutorialTiles = [...module.querySelectorAll('a.gamedev-tutorial-tile')];
assert.deepEqual(tutorialTiles.map(tile => tile.getAttribute('href')), tutorialUrls, 'beginner progression follows the intended mechanics sequence');
assert.deepEqual(gamePlan.units[2].lessons.slice(0,9), tutorialUrls, 'tutorials precede blank-file code work');
assert.equal(module.querySelectorAll('.gamedev-tutorial-group').length, 3);
const registry = JSON.parse(fs.readFileSync('data/lessons.json', 'utf8'));
for (const [i, url] of tutorialUrls.entries()) {
  const entry = registry.lessons.find(lesson => lesson.url === url);
  assert.equal(entry?.status, 'live', url + ' is searchable');
  assert.equal(entry?.lessonType, 'project');
  assert.deepEqual(entry.grades, i < 6 ? ['3-5','6-8','9-12'] : ['6-8','9-12']);
  assert.equal(tutorialTiles[i].dataset.catalogGrade, i < 6 ? '3-12' : '6-12');
  assert.ok(!plan.supportingPages.some(page => page.url === url), 'no duplicate appendix classification');
}
for (const link of module.querySelectorAll('a[href]')) {
  const href = link.getAttribute('href');
  if (href.startsWith('#')) assert.ok(source.getElementById(href.slice(1)), href);
  else assert.ok(fs.existsSync(href.split(/[?#]/)[0]), href);
}

// Reuse the real chapter grouping and shelf scripts. JSDOM checks interaction
// and history behavior, not actual browser sizing or CSS rendering.
const start = html.indexOf('    // Turn each existing chapter/grade cluster into a semantic pathway.');
const end = html.indexOf('    // Prefer a relevant local image', start);
assert.ok(start >= 0 && end > start);
const grouping = html.slice(start, end);
const setup = (hash = '') => {
  const markup = '<!doctype html><html><body><div id="catalog-browser"><button id="catalog-directory-button">Directory</button><div id="catalog-browser-actions"></div><button id="catalog-previous-button">Previous</button><button id="catalog-next-button">Next</button><span id="catalog-browser-status"></span></div><div id="catalog-module-directory"></div>' + module.outerHTML + '</body></html>';
  const { window: w } = new JSDOM(markup, {
    url: 'https://classroom.example/steam-lessons.html' + hash,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  w.scrollTo = () => {};
  w.performance.getEntriesByType = () => [];
  // DOM-only visibility model for the catalog's filters.
  w.HTMLElement.prototype.getClientRects = function () {
    return this.closest('[hidden], .grade-hidden, .lesson-hidden, .shelf-miss') ? [] : [{}];
  };
  w.matchMedia = () => ({ matches: true });
  w.eval(grouping);
  w.eval(fs.readFileSync('assets/js/search-rank.js', 'utf8'));
  w.eval(fs.readFileSync('assets/js/pages/steam-module-index.js', 'utf8'));
  w.eval(fs.readFileSync('assets/js/pages/steam-module-browser.js', 'utf8'));
  return w;
};
const frame = ms => new Promise(resolve => setTimeout(resolve, ms));
{
  const w = setup('#gamedev-builders');
  try {
    const d = w.document;
    const active = d.querySelector('.catalog-active-module');
    assert.equal(active?.id, 'module-gamedev', 'chapter permalink opens the correct subject');
    assert.equal(w.location.hash, '#gamedev-builders', 'chapter permalink survives refresh');
    const chapters = [...active.querySelectorAll('.lesson-pathway')];
    assert.equal(chapters.length, 6);
    for (let i = 0; i < chapters.length; i++) {
      const actual = [...chapters[i].querySelectorAll('a.tile')]
        .map(tile => tile.getAttribute('href').split('#')[0]).filter(url => canonical.has(url));
      assert.deepEqual(actual, gamePlan.units[i].lessons, 'chapter ' + (i+1) + ' order matches compendium');
    }
    const map = active.querySelector('.gamedev-progression');
    const engineering = map.querySelector('[href="#gamedev-engineer"]');
    const historyLength = w.history.length;
    engineering.click();
    assert.equal(w.location.hash, '#gamedev-engineer');
    assert.equal(w.history.length, historyLength, 'chapter jump keeps one shelf history entry');
    assert.equal(d.activeElement, d.querySelector('#gamedev-engineer strong'), 'jump focuses chapter heading');
    // Simulate the grade filter and verify both shortcuts to the library disable.
    const builderTiles = [...active.querySelectorAll('.gamedev-builder-tile')];
    builderTiles.forEach(tile => tile.classList.add('grade-hidden'));
    await frame(180);
    active.querySelectorAll('a[data-catalog-jump][href="#gamedev-builders"]').forEach(link => {
      assert.equal(link.getAttribute('aria-disabled'), 'true', 'filtered chapter links are unavailable');
      link.click();
      assert.equal(w.location.hash, '#gamedev-engineer', 'disabled link does not navigate');
    });
    builderTiles.forEach(tile => tile.classList.remove('grade-hidden'));
    await frame(180);
    assert.equal(map.querySelector('[href="#gamedev-builders"]').getAttribute('aria-disabled'), 'false');
    // Existing shelf search remains compatible with the library's canonical tiles.
    const search = active.querySelector('.shelf-find input');
    search.value = 'pinball';
    search.dispatchEvent(new w.Event('input', { bubbles: true }));
    await frame(350);
    assert.equal(builderTiles.filter(tile => !tile.classList.contains('shelf-miss')).length, 1);
    assert.equal(map.querySelector('[href="#gamedev-builders"]').getAttribute('aria-disabled'), 'false');
    assert.equal(engineering.getAttribute('aria-disabled'), 'true');
    // A tutorial keyword opens the relevant programming chapter only.
    search.value = 'rhythm tap';
    search.dispatchEvent(new w.Event('input', { bubbles: true }));
    await frame(350);
    const arcade = [...active.querySelectorAll('.gamedev-tutorial-tile')];
    assert.equal(arcade.filter(tile => !tile.classList.contains('shelf-miss')).length, 1);
    assert.ok(!arcade.find(tile => tile.getAttribute('href').endsWith('/rhythm.html')).classList.contains('shelf-miss'));
    assert.equal(map.querySelector('[href="#gamedev-program"]').getAttribute('aria-disabled'), 'false');
    assert.equal(map.querySelector('[href="#gamedev-builders"]').getAttribute('aria-disabled'), 'true');
  } finally { w.close(); }
}
{
  const w = setup();
  try {
    const d = w.document;
    assert.ok(d.body.classList.contains('catalog-directory-view'));
    d.querySelector('[data-module-target="module-gamedev"]').click();
    assert.equal(w.location.hash, '#module-gamedev');
    const historyLength = w.history.length;
    d.querySelector('.gamedev-quick-grid [href="#gamedev-builders"]').click();
    assert.equal(w.location.hash, '#gamedev-builders');
    assert.equal(w.history.length, historyLength);
    d.getElementById('catalog-directory-button').click();
    await frame(200);
    assert.ok(d.body.classList.contains('catalog-directory-view'), 'Back returns to the subject directory');
  } finally { w.close(); }
}
// The shared tutorial pager must follow precisely the same curriculum.
for (const [i, slug] of tutorialOrder.entries()) {
  const { window: w } = new JSDOM('<nav data-gt-series></nav><nav data-gt-pager></nav>', {
    url: 'https://classroom.example/' + tutorialBase + slug + '.html',
    runScripts: 'outside-only',
  });
  try {
    w.eval(fs.readFileSync('assets/js/game-tutorial-kit.js', 'utf8'));
    assert.deepEqual(Array.from(w.GameTutorial.SERIES, item => item.slug), tutorialOrder);
    w.GameTutorial.mountSeries(slug);
    const d = w.document;
    assert.deepEqual([...d.querySelectorAll('.gt-chip')].map(chip => chip.getAttribute('href')), tutorialOrder.map(s => s+'.html'));
    assert.equal(d.querySelector('.gt-chip[aria-current="page"]').getAttribute('href'), slug+'.html');
    assert.match(d.querySelector('[data-gt-series]').textContent, new RegExp('Tutorial ' + (i+1) + ' of 9'));
    assert.equal(new URL(d.querySelector('.gt-series-label a').href).pathname, '/steam-lessons.html');
    assert.equal(new URL(d.querySelector('.gt-series-label a').href).hash, '#gamedev-program');
    const [prev, next] = [...d.querySelectorAll('[data-gt-pager] a')].map(a => a.getAttribute('href'));
    assert.equal(prev, i ? tutorialOrder[i-1]+'.html' : '../game-design-thinking.html');
    assert.equal(next, i < tutorialOrder.length-1 ? tutorialOrder[i+1]+'.html' : '../from-scratch-browser-game.html');
  } finally { w.close(); }
}
console.log('Game Development Academy: 39 unique tiles, 6 chapters, 5 builders, 9 ordered tutorials, valid local links, keyboard focus, filtering, deep links, tutorial pager and Back navigation passed.');
