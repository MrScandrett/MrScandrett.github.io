import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { compareToBaseline, SIZES, QUICK_SIZES, QUICK_PAGES } from '../lib/layout-rules.mjs';

const source = readFileSync(new URL('../assets/js/layout-guard.js', import.meta.url), 'utf8');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36';

function page(body, userAgent) {
  const dom = new JSDOM(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body>${body}`, {
    runScripts: 'outside-only', pretendToBeVisual: true,
  });
  if (userAgent) Object.defineProperty(dom.window.navigator, 'userAgent', { value: userAgent });
  dom.window.eval(source);
  return dom.window;
}
const { place } = page('').ClassroomOSLayoutGuard;
const screen = { left: 0, top: 0, width: 390, height: 844 };
const box = (left, top, width, height) => ({ left, top, width, height });

test('a menu that fits is not touched', () => {
  assert.equal(place(box(20, 60, 300, 400), screen), null);
});

test('every placed menu ends up on screen', () => {
  for (const v of [screen, { left: 0, top: 0, width: 844, height: 390 }, { left: 0, top: 0, width: 320, height: 250 }]) {
    for (let left = -400; left <= 900; left += 130) for (let top = -200; top <= 900; top += 110) {
      for (const [w, h] of [[200, 120], [360, 600], [1200, 2000]]) {
        const to = place(box(left, top, w, h), v) || { x: 0, y: 0, maxWidth: 0, maxHeight: 0 };
        const width = to.maxWidth || w, height = to.maxHeight || h;
        const where = `${left},${top} ${w}×${h} in ${v.width}×${v.height}`;
        assert.ok(left + to.x >= 0 && left + to.x + width <= v.width, `sideways: ${where}`);
        assert.ok(top + to.y >= 0 && top + to.y + height <= v.height, `up and down: ${where}`);
      }
    }
  }
});

test('a dropdown <details> closes on Escape or an outside press; an unfolding one does not', async () => {
  const w = page(`<details id="menu"><summary>File</summary><div style="position:absolute"><button id="in">Save</button></div></details>
    <details id="stay" data-menu-stay><summary>Help</summary><div style="position:absolute">Text</div></details>
    <details id="fold"><summary>More</summary><div>Reading</div></details><p id="out">Page</p>`);
  const d = w.document;
  const get = (id) => d.getElementById(id);
  const open = async () => { for (const id of ['menu', 'stay', 'fold']) get(id).open = true; await new Promise((r) => setTimeout(r, 40)); };
  const press = (el) => el.dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
  await open();
  press(get('in'));
  assert.equal(get('menu').open, true, 'a press inside keeps it open');
  press(get('out'));
  assert.deepEqual(['menu', 'stay', 'fold'].map((id) => get(id).open), [false, true, true]);
  await open();
  get('in').focus();
  get('in').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(get('menu').open, false);
  assert.equal(d.activeElement, d.querySelector('#menu summary'), 'focus returns to the button');
  assert.equal(get('fold').open, true);
});

test('only iPhones and iPads get maximum-scale: Android would lose pinch zoom', () => {
  const meta = (ua) => page('', ua).document.querySelector('meta[name=viewport]').content;
  assert.match(meta(IPHONE), /maximum-scale=1/);
  assert.doesNotMatch(meta(ANDROID), /maximum-scale/);
});

test('the layout baseline is a ratchet', () => {
  const issue = { rule: 'cut-control', el: 'a', size: 'phone-320' };
  assert.equal(compareToBaseline({ 'a.html': [issue] }, { 'a.html': { 'cut-control': 1 } }).length, 0);
  assert.equal(compareToBaseline({ 'a.html': [issue, issue] }, { 'a.html': { 'cut-control': 1 } })[0].now, 2);
  assert.equal(compareToBaseline({ 'new.html': [issue] }, {}).length, 1, 'a page with no entry allows none');
});

test('the quick set names real sizes and real pages', () => {
  for (const name of QUICK_SIZES) assert.ok(SIZES.some((s) => s.name === name), name);
  for (const page of QUICK_PAGES) assert.ok(readFileSync(new URL(`../${page}`, import.meta.url)).length, page);
});

test('a row that scrolls sideways says which end has more', async () => {
  const w = page('<main><div class="x-toolbar" style="overflow-x:auto"><button>A</button></div><div class="y-tabs" style="overflow-x:auto"><button>B</button></div></main>');
  const [long, short] = [w.document.querySelector('.x-toolbar'), w.document.querySelector('.y-tabs')];
  const size = (el, scrollWidth) => { for (const [k, v] of Object.entries({ scrollWidth, clientWidth: 300, clientHeight: 44 })) Object.defineProperty(el, k, { value: v }); };
  size(long, 700); size(short, 300);
  await new Promise((r) => setTimeout(r, 1200));
  assert.equal(long.getAttribute('data-more'), 'end');
  assert.equal(short.hasAttribute('data-more'), false);
  for (const [x, more] of [[120, 'both'], [400, 'start'], [0, 'end']]) {
    long.scrollLeft = x;
    long.dispatchEvent(new w.Event('scroll'));
    assert.equal(long.getAttribute('data-more'), more, `scrolled to ${x}`);
  }
});

test('SimKit.canvas2d never feeds a box its own height', () => {
  const w = new JSDOM('<!doctype html><div><canvas></canvas><input></div>', { runScripts: 'outside-only' }).window;
  const [div, canvas] = [w.document.querySelector('div'), w.document.querySelector('canvas')];
  const height = () => (canvas.style.height ? parseFloat(canvas.style.height) : 270); // 270 from the stylesheet
  for (const k of ['offsetHeight', 'clientHeight']) Object.defineProperty(canvas, k, { get: height });
  Object.defineProperty(div, 'clientHeight', { get: () => height() + 80 }); // the canvas and a row of sliders
  Object.defineProperty(div, 'clientWidth', { get: () => 600 });
  canvas.getContext = () => ({ setTransform() {} });
  let resize;
  w.ResizeObserver = class { constructor(fn) { resize = fn; } observe() {} };
  w.matchMedia = () => ({ matches: false, addEventListener() {} });
  w.eval(readFileSync(new URL('../assets/js/sim-kit.js', import.meta.url), 'utf8'));
  w.SimKit.canvas2d(canvas, {});
  for (let i = 0; i < 5; i++) resize();
  assert.equal(height(), 270);
});

// The habit behind most of the sideways scrolling this site has had, and its one-line cure.
test('lesson CSS avoids the patterns that break small screens', () => {
  const root = new URL('../', import.meta.url);
  const files = ['assets/css', 'lessons'].flatMap((dir) => readdirSync(new URL(dir, root), { recursive: true })
    .filter((f) => /\.(css|html)$/.test(f)).map((f) => `${dir}/${f}`));
  const bad = [];
  for (const file of files) {
    const text = readFileSync(new URL(file, root), 'utf8');
    const css = file.endsWith('.css') ? text : [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    for (const m of css.matchAll(/repeat\(\s*auto-fi[tl]l?\s*,\s*minmax\(\s*(\d+)px/g)) {
      if (+m[1] >= 260) bad.push(`${file}: minmax(${m[1]}px, …) is wider than a small phone's column; write minmax(min(${m[1]}px, 100%), …)`);
    }
  }
  assert.deepEqual(bad, []);
});
