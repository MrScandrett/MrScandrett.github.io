// The consistency audit's measuring code, on a small page where every right answer is known.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { installConsistency } from '../../lib/consistency-rules.mjs';

let browser;
before(async () => { browser = await chromium.launch({ executablePath: findChromium() }); });
after(() => browser.close());

async function measure(body) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
  await page.setContent(`<!doctype html><style>*{margin:0} body{font-size:16px;background:#fff} button{min-height:40px;min-width:60px;border:0;background:#eee}</style>${body}`);
  await page.evaluate(installConsistency());
  const found = await page.evaluate(() => { const o = window.__measureOpening(); return { ...window.__measureConsistency(), titleY: o.titleY, late: o.late, simFirst: o.simFirst }; });
  await page.close();
  return found;
}

test('links: only visible ones left in the browser default count', async () => {
  const m = await measure('<main><p><a href="#a">plain</a> <a href="#b" style="color:#036">styled</a> <a href="#c" hidden>hidden</a></p></main>');
  assert.equal(m.blueLinks, 1);
});

test('text: sizes and small print, leaving out drawings and the site footer', async () => {
  const m = await measure('<main><p>0123456789</p><p style="font-size:10px">0123456789</p><svg><text font-size="5">tiny</text></svg></main><footer class="site-footer" style="font-size:8px">footer</footer>');
  assert.equal(m.textSizes, 2);
  assert.equal(m.smallText, 50);
});

test('buttons: looks are counted once each, small targets are found', async () => {
  const m = await measure('<main><button>A</button><button>B</button><button style="background:#036">C</button><button style="min-height:0;height:16px">D</button><button style="min-height:0;height:16px">E</button></main>');
  assert.equal(m.buttonLooks, 2);
  assert.equal(m.smallControls, 1);
});

test('choices: a group filled alike is a fault, a clear choice and a plain one are not', async () => {
  const group = (on, off) => `<div><button aria-pressed="true" style="background:${on}">One</button><button aria-pressed="false" style="background:${off}">Two</button></div>`;
  assert.equal((await measure(`<main>${group('#06c', '#06c')}</main>`)).sameChoices, 1);
  assert.equal((await measure(`<main>${group('#06c', '#eee')}${group('#eee', '#eee')}</main>`)).sameChoices, 0);
  assert.equal((await measure('<main><div><button aria-pressed="true" style="background:#06c">Spin</button><button style="background:#06c">Reset</button></div></main>')).sameChoices, 0, 'a plain button beside a switch');
});

test('menus: a second Home / Lessons bar counts, a breadcrumb does not', async () => {
  const nav = (cls) => `<nav class="${cls}"><a href="#h">Home</a> <a href="#l">Lessons</a></nav>`;
  assert.equal((await measure(`<header class="site-header">${nav('site-nav')}</header><main>${nav('top')}${nav('ll-breadcrumb')}</main>`)).extraMenus, 1);
});

test('openings: a title under a sim is told apart from a title pushed down by empty space', async () => {
  const sim = await measure('<main><canvas width="800" height="900"></canvas><h1>Title</h1></main>');
  assert.deepEqual([sim.late, sim.simFirst], [true, true]);
  const gap = await measure('<main><div style="height:900px"></div><h1>Title</h1></main>');
  assert.deepEqual([gap.late, gap.simFirst], [true, false]);
  assert.equal((await measure('<main><h1>Title</h1><canvas width="800" height="300"></canvas></main>')).simFirst, false);
});
