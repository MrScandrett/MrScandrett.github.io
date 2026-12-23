import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SOURCE = fs.readFileSync('assets/js/class-queue.js', 'utf8');

function loadQueue() {
  const win = {
    location: { href: 'https://mrscandrett.github.io/index.html', search: '' },
    document: { readyState: 'loading', addEventListener() {} },
  };
  vm.runInNewContext(SOURCE, { window: win, globalThis: win, URL, URLSearchParams });
  return win.ClassroomOSQueue;
}

const Q = loadQueue();

test('parseQueueParams validates tokens, enforces max 12 items, deduplicates, and rejects unsafe strings', () => {
  const p = Q.parseQueueParams('?queue=intro,../evil,http://bad,javascript:alert(1),intro,step-2&qtitle=Friday%20Lab');
  assert.deepEqual(Array.from(p.tokens), ['intro', 'step-2']);
  assert.equal(p.title, 'Friday Lab');
  assert.equal(p.build, false);

  const build = Q.parseQueueParams('?queue=build');
  assert.equal(build.build, true);

  const many = Q.parseQueueParams('?queue=' + Array.from({ length: 20 }, (_, i) => `l${i}`).join(','));
  assert.equal(many.tokens.length, 12);
});

test('resolveQueueItems resolves by lesson id, exact url, and file stem while filtering non-live entries', () => {
  const catalog = [
    { id: 'anatomy-of-a-computer', title: 'Anatomy of a Computer', icon: '🖥️', url: 'lessons/computer-science/foundations/anatomy-of-a-computer.html', status: 'live', primaryModule: 'Computer Science', grades: ['6-8'] },
    { id: 'draft-lesson', title: 'Draft', icon: '🚧', url: 'lessons/draft.html', status: 'draft' },
    { id: 'binary-bits-and-logic', title: 'Binary, Bits & Logic Gates', icon: '0️⃣', url: 'lessons/computer-science/foundations/binary-bits-and-logic.html', status: 'live', primaryModule: 'Computer Science', grades: ['K-2', '3-5', '6-8'] },
  ];

  const resolved = Q.resolveQueueItems(
    ['anatomy-of-a-computer', 'draft-lesson', 'lessons/computer-science/foundations/binary-bits-and-logic.html'],
    catalog
  );
  assert.equal(resolved.length, 2);
  assert.equal(resolved[0].id, 'anatomy-of-a-computer');
  assert.equal(resolved[1].id, 'binary-bits-and-logic');
});

test('buildQueueUrl creates clean shareable URL with optional custom title', () => {
  const url = Q.buildQueueUrl(
    [{ id: 'a' }, { id: 'b' }],
    'Lab Day',
    'https://mrscandrett.github.io/'
  );
  assert.equal(url, 'https://mrscandrett.github.io/index.html?queue=a%2Cb&qtitle=Lab+Day');
});
