// data/lessons.json may only use the grade bands, lesson types and learning paths listed in
// data/lesson-vocabulary.json, so shelves, filters, search and paths can trust them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (file) => JSON.parse(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
const { lessons } = read('data/lessons.json');
const vocab = read('data/lesson-vocabulary.json');
const bandOrder = vocab.gradeBands.map((band) => band.id);
const types = new Set(vocab.lessonTypes.map((type) => type.id));
const paths = new Set(vocab.learningPaths.map((path) => path.title));
const live = lessons.filter((lesson) => lesson.status === 'live');

const report = (problems) => assert.deepEqual(problems, [], `\n${problems.join('\n')}\n`);

test('no lesson uses the old free-form gradeBand field', () => {
  report(lessons.filter((lesson) => 'gradeBand' in lesson).map((lesson) => `${lesson.id}: use "grades": [...] instead of gradeBand`));
});

test('grades are one or more adjacent bands from the vocabulary, youngest first', () => {
  const problems = [];
  for (const lesson of live) {
    const grades = lesson.grades;
    if (!Array.isArray(grades) || !grades.length) { problems.push(`${lesson.id}: missing grades`); continue; }
    const index = grades.map((band) => bandOrder.indexOf(band));
    if (index.includes(-1)) problems.push(`${lesson.id}: unknown band in ${JSON.stringify(grades)} (use ${bandOrder.join(', ')})`);
    else if (index.some((value, i) => i && value !== index[i - 1] + 1)) problems.push(`${lesson.id}: bands ${JSON.stringify(grades)} must be adjacent and in order`);
  }
  report(problems);
});

test('lessonType is one of the vocabulary types', () => {
  report(live.filter((lesson) => !types.has(lesson.lessonType))
    .map((lesson) => `${lesson.id}: lessonType "${lesson.lessonType}" (use ${[...types].join(', ')})`));
});

test('every live lesson is on at least one known learning path', () => {
  const problems = [];
  for (const lesson of live) {
    const list = lesson.learningPaths || [];
    if (!list.length) problems.push(`${lesson.id}: no learningPaths`);
    for (const path of list) if (!paths.has(path)) problems.push(`${lesson.id}: unknown path "${path}" (add it to data/lesson-vocabulary.json or pick an existing one)`);
    if (new Set(list).size !== list.length) problems.push(`${lesson.id}: duplicate path`);
  }
  report(problems);
});

test('every path with a page exists on paths.html', () => {
  const html = fs.readFileSync(new URL('../paths.html', import.meta.url), 'utf8');
  report(vocab.learningPaths.filter((path) => path.page && !html.includes(`id: '${path.page}'`))
    .map((path) => `${path.title}: paths.html has no section "${path.page}"`));
});

test('every lesson in a path page sequence exists and carries that path', () => {
  const html = fs.readFileSync(new URL('../paths.html', import.meta.url), 'utf8');
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const problems = [];
  for (const [, page, list] of html.matchAll(/id: '([a-z0-9-]+)',\s*title: '[^']+'(?:(?!id: ')[\s\S])*?sequence: \[([\s\S]*?)\]/g)) {
    const path = vocab.learningPaths.find((item) => item.page === page);
    for (const [, id] of list.matchAll(/'([^']+)'/g)) {
      const lesson = byId.get(id);
      if (!lesson) problems.push(`paths.html ${page}: no lesson "${id}" in data/lessons.json`);
      else if (path && !lesson.learningPaths.includes(path.title)) problems.push(`${id}: is a step of ${path.title} on paths.html but its learningPaths leave it out`);
    }
  }
  report(problems);
});
