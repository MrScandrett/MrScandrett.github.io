// Subject spines: data/subject-spines.json is the shelf order of steam-lessons.html, and
// assets/js/subject-spine.js finds each lesson's place in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { buildSpines } from '../scripts/build/build-subject-spines.mjs';

const html = fs.readFileSync('steam-lessons.html', 'utf8');
const data = JSON.parse(fs.readFileSync('data/subject-spines.json', 'utf8'));
const sandbox = {};
vm.runInNewContext(fs.readFileSync('assets/js/subject-spine.js', 'utf8'), { window: sandbox, globalThis: sandbox });
const { locate } = sandbox.ClassroomOSSpine;

test('data/subject-spines.json matches the shelves (run node scripts/build/build-subject-spines.mjs)', () => {
  assert.equal(JSON.stringify(data), JSON.stringify(buildSpines(html)));
});

test('every spine page exists and appears once per subject', () => {
  for (const [page] of data.pages) assert.ok(fs.existsSync(page), `${page} is on a shelf but missing on disk`);
  for (const subject of data.subjects) {
    const seen = new Set();
    for (const chapter of subject.chapters) {
      assert.ok(chapter.steps.length, `${subject.id}: empty chapter ${chapter.title}`);
      for (const [index] of chapter.steps) {
        assert.ok(!seen.has(index), `${subject.id}: ${data.pages[index][0]} listed twice`);
        seen.add(index);
      }
    }
  }
});

test('mathematics is left to its own pathway bar', () => {
  assert.ok(!data.subjects.some((subject) => subject.id === 'module-math'));
});

test('a lesson on two shelves uses the shelf of its own folder', () => {
  const physics = locate(data, 'lessons/physics/waves-and-sound/physics-of-music.html');
  assert.equal(physics.subject.id, 'module-physics');
  assert.ok(physics.also.some((subject) => subject.id === 'module-music'));
});

test('previous and next follow the shelf and cross chapters', () => {
  const physics = data.subjects.find((subject) => subject.id === 'module-physics');
  const first = data.pages[physics.chapters[0].steps[0][0]][0];
  const start = locate(data, first);
  assert.equal(start.prev, null);
  assert.equal(start.position, 1);
  const lastOfFirst = data.pages[physics.chapters[0].steps.at(-1)[0]][0];
  const edge = locate(data, lastOfFirst);
  assert.equal(edge.next.chapter, 1, 'the last lesson of a chapter leads into the next chapter');
  assert.equal(locate(data, 'lessons/not-a-lesson.html'), null);
});

test('every live non-math lesson on a shelf gets a spine', () => {
  const { lessons } = JSON.parse(fs.readFileSync('data/lessons.json', 'utf8'));
  const onShelf = new Set(data.pages.map(([page]) => page));
  const missing = lessons
    .filter((lesson) => lesson.status === 'live' && lesson.primaryModule !== 'Mathematics' && html.includes(`href="${lesson.url}"`))
    .filter((lesson) => !onShelf.has(lesson.url) && !/^lessons\/mathematics\//.test(lesson.url))
    .map((lesson) => lesson.url);
  assert.deepEqual(missing, []);
});
