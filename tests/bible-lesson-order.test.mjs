// One lesson order for the Bible pathway: codes, shelf tiles, hub cards and the previous/next
// boxes all follow the `lessons` list in assets/js/bible-pathway-data.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
import { buildSpines } from '../scripts/build/build-subject-spines.mjs';

const read = (file) => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const sandbox = { window: {} };
vm.runInNewContext(read('assets/js/bible-pathway-data.js'), sandbox);
const { lessons, stages, routes } = sandbox.window.BiblePathway;
const plain = (list) => Array.from(list);
const hrefs = plain(lessons.map((lesson) => lesson.href));
const hub = 'bible-foundations-pathway.html';

test('codes count up A, B, C within each stage, in lesson order', () => {
  const seen = {};
  for (const lesson of lessons) {
    const number = stages[lesson.stage].number;
    seen[number] = (seen[number] || 0) + 1;
    assert.equal(lesson.code, number + String.fromCharCode(64 + seen[number]), lesson.id);
  }
  assert.deepEqual(plain(lessons.map((l) => stages[l.stage].number)), plain(lessons.map((l) => stages[l.stage].number)).sort());
});

test('each core route keeps its order inside the lesson order', () => {
  for (const [id, route] of Object.entries(routes)) {
    const places = plain(route.items).map((item) => lessons.findIndex((lesson) => lesson.id === item));
    assert.deepEqual(places, [...places].sort((a, b) => a - b), id);
  }
});

test('the shelf, its spine and the hub cards follow the lesson order', () => {
  const spines = buildSpines(read('steam-lessons.html'));
  const bible = spines.subjects.find((subject) => subject.id === 'module-bible');
  const shelf = bible.chapters.flatMap((chapter) => chapter.steps.map(([page]) => spines.pages[page][0].split('/').pop()));
  assert.deepEqual(shelf, [hub, ...hrefs]);
  const cards = [...read('lessons/bible-studies/' + hub).matchAll(/class="bfp-open-lesson" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cards, hrefs);
});

test('codes printed on lesson pages match', () => {
  const template = read('assets/js/bible-pathway-lesson.js');
  for (const lesson of lessons) {
    const inTemplate = template.match(new RegExp("id: '" + lesson.id + "', code: '(\\w+)'"));
    if (inTemplate) assert.equal(inTemplate[1], lesson.code, lesson.id);
    const inPage = read('lessons/bible-studies/' + lesson.href).match(/data-code="(\w+)"|Lesson ([1-6][A-Z])\b/);
    if (inPage) assert.equal(inPage[1] || inPage[2], lesson.code, lesson.id);
  }
});

test('the pathway box walks the same order and offers the core route past optional lessons', () => {
  lessons.forEach((lesson, i) => {
    const dom = new JSDOM('<main></main><script id="s"></script>', {
      url: 'https://classroom.example/lessons/bible-studies/' + lesson.href, runScripts: 'outside-only'
    });
    Object.defineProperty(dom.window.document, 'currentScript', { value: { src: 'https://classroom.example/assets/js/bible-pathway-nav.js' } });
    dom.window.eval(read('assets/js/bible-pathway-data.js'));
    dom.window.eval(read('assets/js/bible-pathway-nav.js'));
    const find = (sel) => dom.window.document.querySelector(sel)?.getAttribute('href') ?? undefined;
    assert.equal(find('.bpn-previous'), hrefs[i - 1], lesson.id);
    assert.equal(find('.bpn-next'), hrefs[i + 1], lesson.id);
    assert.equal(dom.window.document.querySelectorAll('.bpn-related div:empty').length, 0, lesson.id);
    if (lesson.id === 'genesis') assert.equal(find('.bpn-core a'), 'exodus.html');
    dom.window.close();
  });
});
