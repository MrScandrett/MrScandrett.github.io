import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const read = relative => fs.readFileSync(new URL('../' + relative, import.meta.url), 'utf8');
const html = read('lessons/bible-studies/bible-foundations-pathway.html');
const pathData = read('assets/js/bible-pathway-data.js');
const hubScript = read('assets/js/lessons/bible-foundations-pathway.js');

function mount(hash = '') {
  const dom = new JSDOM(html, {
    url: 'https://classroom.example/lessons/bible-studies/bible-foundations-pathway.html' + hash,
    runScripts: 'outside-only'
  });
  dom.window.HTMLElement.prototype.scrollIntoView = function () {};
  dom.window.eval(pathData);
  dom.window.eval(hubScript);
  return dom;
}

test('the hub presents six closed stages and every lesson once in the main pathway', () => {
  const dom = mount();
  const d = dom.window.document;
  const { lessons, routes } = dom.window.BiblePathway;
  assert.equal(d.querySelectorAll('.bfp-hub-stage').length, 6);
  assert.equal(d.querySelectorAll('.bfp-hub-stage[open], .bfp-resource[open]').length, 0);
  const links = [...d.querySelectorAll('.bfp-hub-lesson')];
  assert.equal(links.length, lessons.length);
  assert.equal(new Set(links.map(a => a.getAttribute('href'))).size, lessons.length);
  assert.equal(d.querySelector('.bfp-hub-start').getAttribute('href'), 'world-of-the-bible.html');
  for (const route of ['world-core', 'presence-core', 'israel-core', 'jesus-core', 'church-core', 'wisdom-core']) {
    const expected = Array.from(routes[route].items).map(id => lessons.find(lesson => lesson.id === id).href);
    const stage = lessons.find(lesson => lesson.id === routes[route].items[0]).stage;
    const actual = [...d.querySelectorAll('#bfp-stage-' + stage + ' .bfp-hub-lesson-group:first-child a')]
      .map(a => a.getAttribute('href'));
    assert.deepEqual(actual.slice(0, expected.length), expected);
  }
  assert.equal(d.querySelectorAll('#bfp-stage-jesus .bfp-hub-lesson-group:last-child a').length, 2);
  assert.ok([...d.querySelectorAll('figure')].every(figure => figure.hasAttribute('data-zoomable') && figure.querySelector('img') && figure.querySelector('figcaption')));
  dom.window.close();
});

test('search reveals matches in place, restores open stages, and combines with grade routes', () => {
  const dom = mount();
  const d = dom.window.document;
  const search = d.querySelector('#bfp-search');
  const grade = d.querySelector('#bfp-age-select');
  const status = d.querySelector('#bfp-board-status');
  const query = value => {
    search.value = value;
    search.dispatchEvent(new dom.window.Event('input'));
  };
  const select = value => {
    grade.value = value;
    grade.dispatchEvent(new dom.window.Event('change'));
  };
  d.querySelector('#bfp-stage-world').open = true;
  query('Samaritan');
  assert.deepEqual([...d.querySelectorAll('.bfp-hub-stage:not([hidden])')].map(stage => stage.dataset.stage), ['jesus']);
  assert.equal(d.querySelector('#bfp-stage-jesus').open, true);
  assert.match(status.textContent, /1 lesson matches/);
  query('');
  assert.equal(d.querySelector('#bfp-stage-world').open, true);
  assert.equal(d.querySelector('#bfp-stage-jesus').open, false);
  assert.equal(status.hidden, true);
  select('elementary');
  const ids = dom.window.BiblePathway.agePaths.elementary.items;
  const visible = [...d.querySelectorAll('.bfp-hub-lesson-list li:not([hidden]) a')];
  assert.equal(visible.length, ids.length);
  assert.equal(d.querySelector('#bfp-stage-israel').hidden, true);
  query('Samaritan');
  assert.match(status.textContent, /No matching lessons/);
  assert.equal(d.querySelectorAll('.bfp-hub-stage:not([hidden])').length, 0);
  select('all');
  assert.match(status.textContent, /1 lesson matches/);
  query('');
  assert.equal(d.querySelectorAll('.bfp-hub-stage:not([hidden])').length, 6);
  dom.window.close();
});

test('deep links open only the requested stage or resource', () => {
  for (const [hash, selector] of [
    ['#bfp-stage-israel', '#bfp-stage-israel'],
    ['#bfp-timeline', '#bfp-story-resource'],
    ['#bfp-study-progress', '#bfp-notebook-resource'],
    ['#bible-lessons', '#bfp-teaching-resource'],
    ['#foundation-grid', '#bfp-lesson-details']
  ]) {
    const dom = mount(hash);
    assert.equal(dom.window.document.querySelector(selector).open, true, hash);
    dom.window.close();
  }
});
