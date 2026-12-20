import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { workshops } from '../assets/js/bible-passage-workshop-data.mjs';

const root = new URL('../', import.meta.url);
const read = relative => fs.readFileSync(new URL(relative, root), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(read('assets/js/bible-pathway-data.js'), sandbox);
const pathway = sandbox.window.BiblePathway;
const hubMarkup = read('lessons/bible-studies/bible-foundations-pathway.html');

test('each published lesson has one distinct, loadable two-passage workshop', () => {
  assert.equal(Object.keys(workshops).length, pathway.lessons.length);
  const titles = new Set();
  for (const lesson of pathway.lessons) {
    const workshop = workshops[lesson.id];
    assert.ok(workshop, lesson.id);
    assert.ok(!titles.has(workshop.title), workshop.title);
    titles.add(workshop.title);
    assert.equal(workshop.passages.length, 2);
    assert.equal(workshop.observations.length, 2);
    assert.ok(workshop.question && workshop.model && workshop.extend);
    const html = read('lessons/bible-studies/' + lesson.href);
    assert.match(html, /bible-quicklink\.js/);
    assert.match(html, /photo-lightbox\.js/);
    for (const [book, chapter, start, end] of workshop.passages) {
      const range = JSON.parse(read('assets/data/bible/bsb/' + book + '.json'))[chapter-1]?.slice(start-1,end);
      assert.ok(range?.length === end-start+1 && range.every(verse => typeof verse === 'string' && verse.trim()), lesson.id + ': ' + book + ' ' + chapter);
    }
  }
});

let importCount = 0;
const storageKey = 'bible-pathway-workshops:v1';
async function mount(filename, markup, saved = null) {
  const dom = new JSDOM(markup, {url: 'https://classroom.example/lessons/bible-studies/' + filename});
  const {window} = dom;
  window.BiblePathway = pathway;
  if (saved) window.localStorage.setItem(storageKey, saved);
  Object.assign(globalThis, {window, document:window.document, location:window.location, localStorage:window.localStorage});
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => ({ok:true, json: async () => JSON.parse(fs.readFileSync(url, 'utf8'))});
  try {
    await import('../assets/js/bible-passage-workshop.mjs?test=' + (++importCount));
    await new Promise(resolve => setTimeout(resolve, 15));
  } finally {
    globalThis.fetch = originalFetch;
  }
  return dom;
}
const lessonMarkup = '<main><section><h1>Lesson</h1></section><nav class="bpl-learning-flow"></nav><section class="bpn"></section></main>';

test('the workshop renders both passages, requires evidence and a response, and restores progress', async () => {
  let dom = await mount('genesis.html', lessonMarkup);
  let d = dom.window.document;
  assert.equal(d.querySelectorAll('.bpw-passage').length, 2);
  assert.equal(d.querySelectorAll('.bpw-verse').length, 9);
  assert.equal(d.querySelector('.bpw-done').disabled, true);
  assert.equal(d.querySelector('#scripture-workshop').nextElementSibling.className, 'bpn');
  const mark = i => d.querySelectorAll('.bpw-passage')[i].querySelector('.bpw-verse-button').click();
  mark(0); mark(1);
  assert.equal(d.querySelector('.bpw-done').disabled, true);
  const area = d.querySelector('#bpw-response');
  area.value = 'Both passages connect human dignity to the image of God.';
  area.dispatchEvent(new dom.window.Event('input', {bubbles:true}));
  assert.equal(d.querySelector('.bpw-done').disabled, false);
  d.querySelector('.bpw-done').click();
  assert.equal(d.querySelector('.bpw-done').disabled, true);
  const saved = dom.window.localStorage.getItem(storageKey);
  assert.equal(JSON.parse(saved).genesis.complete,true);
  dom.window.close();
  dom = await mount('genesis.html', lessonMarkup, saved);
  d = dom.window.document;
  assert.equal(d.querySelectorAll('.bpw-verse-button[aria-pressed="true"]').length, 2);
  assert.equal(d.querySelector('#bpw-response').value, area.value);
  assert.equal(d.querySelector('.bpw-reopen').hidden, false);
  d.querySelector('.bpw-reopen').click();
  assert.equal(d.querySelector('.bpw-done').disabled,false);
  d.querySelector('.bpw-reset').click();
  assert.equal(d.querySelectorAll('.bpw-verse-button[aria-pressed="true"]').length,0);
  assert.equal(d.querySelector('.bpw-done').disabled,true);
  dom.window.close();
});

test('the hub counts only completed studies and resumes an unfinished draft', async () => {
  const saved = JSON.stringify({
    genesis: {selected:[[26],[5]],response:'A comparison.',complete:true,updated:1},
    exodus: {selected:[[3],[]],response:'Draft',complete:false,updated:2},
    'holy-week': {selected:[[],[]],response:'Incomplete',complete:true,updated:3}
  });
  const dom = await mount('bible-foundations-pathway.html', hubMarkup, saved);
  const d = dom.window.document;
  assert.equal(d.querySelector('#bfp-study-progress progress').value,1);
  assert.equal(d.querySelectorAll('.bpw-stage').length,6);
  // Invalid completion is treated as an in-progress draft, never as a completed study.
  assert.match(d.querySelector('.bpw-hub .bpw-done').textContent,/Resume: Holy Week/);
  assert.match(d.querySelector('.bpw-hub .bpw-done').getAttribute('href'),/holy-week\.html#scripture-workshop/);
  assert.match(d.querySelector('.bpw-stage').textContent,/1 \/ 4 studies/);
  dom.window.close();
});
