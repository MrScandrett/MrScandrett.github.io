import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// A phone browser only folds its address bar and toolbar away when the document scrolls. Lessons used to lock the
// page and scroll .ll-sim, which left those bars on screen for the whole lesson.
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const css = read('assets/css/lesson-layout.css').replace(/\/\*[\s\S]*?\*\//g, '');

test('the page lock leaves phones out, either way up', () => {
  const lock = css.match(/@media ([^{]+)\{\s*html:has\(\.ll-viewport\),\s*html:has\(\.ll-viewport\) body \{[^}]*overflow: hidden/);
  assert.ok(lock, 'the lock sits in a media query');
  for (const part of lock[1].split(',')) assert.match(part, /min-width: 681px/);
  assert.match(lock[1], /min-height: 501px/);
  assert.equal(css.match(/html:has\(\.ll-viewport\) body/g).length, 1, 'no second, unconditional lock');
});

test('on phones the lesson column is not a scroller, and the drawer sticks to the bottom', () => {
  assert.match(css, /\.ll-viewport:not\(\[data-ll-fit\]\) \.ll-sim \{[^}]*overflow: visible;[^}]*overflow-x: clip/);
  assert.match(css, /\.ll-viewport:not\(\[data-ll-fit\]\) \.ll-panel[^{]*\{[^}]*position: sticky;\s*bottom: 0/);
});

test('the header follows whichever one is scrolling', () => {
  const nav = read('assets/js/nav-mobile.js');
  assert.match(nav, /function findScroller\(\)/);
  assert.match(nav, /window\.addEventListener\("scroll", onScroll/);
});
