// Lesson reading text is set in --font-read (IBM Plex Sans); headings and controls keep --font-sans (Classroom Chicago).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const walk = (dir, ext) => readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(`${dir}/${e.name}`, ext) : e.name.endsWith(ext) ? [`${dir}/${e.name}`] : []);

test('lesson pages are marked and their paragraphs use the reading font', () => {
  assert.match(read('assets/js/theme-registry.js'), /setAttribute\("data-lesson-page"/);
  const css = read('assets/css/classroom-home.css');
  assert.match(css, /--font-read:\s*var\(--skin-font-body, "IBM Plex Sans"/);
  assert.match(css, /html\[data-lesson-page\] body\) :where\(p, li, [^{]*\{\s*--font-sans: var\(--font-read\)/);
  assert.match(css, /button:not\(\.cos-glossary-term\)[^{]*\{\s*--font-sans: var\(--font-ui\)/, 'glossary words follow their sentence');
});

test('a lesson that picks its own font also sets it for reading text', () => {
  // Without --font-read beside it, the paragraphs in that block would go back to IBM Plex Sans.
  const files = [...walk('assets/css/lessons', '.css'), ...walk('lessons', '.html'), 'assets/css/pages/pledge.css', 'assets/js/lessons/trail-engine.js'];
  for (const file of files) {
    for (const [, body] of read(file).matchAll(/\{([^{}]*--font-sans\s*:[^{}]*)\}/g)) {
      assert.match(body, /--font-read\s*:/, `${relative(ROOT, join(ROOT, file))}: add "--font-read: var(--font-sans); --font-ui: var(--font-sans);" beside --font-sans`);
    }
  }
});
