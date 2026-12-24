/* How easy the Fake Book settings are to use, measured on the real page (node serve-local.js must be running).
     npm run audit:fake-book-settings                 the table
     npm run audit:fake-book-settings -- --check      fails if a success criterion is missed
     --out=report.json   --only=phone,ipad   --show   (names every control behind a number)   --browser=webkit   (Safari's engine)
   For every control in Settings: how many presses it takes to reach by browsing (Settings, tab, section, page, fold), and
   whether searching for its name finds it. Then what doesn't fit, at normal and at double text size, and how many presses
   it takes to get back to the original arrangement from the music. */
import { writeFileSync } from 'node:fs';
import { chromium, webkit } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import { GUIDE } from '../../src/fake-book/settings-guide.mjs';

const arg = name => process.argv.find(a => a.startsWith('--' + name + '='))?.split('=')[1];
const flag = name => process.argv.includes('--' + name);
const url = (process.env.FAKE_BOOK_URL || 'http://localhost:8080') + '/lessons/music/theory/fake-book.html#tune=twinkle';
const SIZES = { phone: [390, 844], phoneWide: [844, 390], small: [320, 640], ipad: [820, 1180], ipadWide: [1180, 820], desk: [1280, 800] };
// Browsing may take one press more than searching: Settings, tab, section, then a page or a fold.
const LIMITS = { browse: 4, restore: 2, overflow: 0, clipped: 0, clippedBig: 0 };

// Runs in the page.
async function measure({ big }) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s), $$ = (s, n = document) => [...n.querySelectorAll(s)];
  const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  if (big) document.documentElement.style.fontSize = '200%';
  const dock = $('#fbTools'), body = $('#fbTools .fb-drawer-body');
  const CONTROL = 'input:not([type=hidden]), select, textarea, button, summary';
  const shown = n => { const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(n).visibility !== 'hidden'; };
  const name = n => (n.getAttribute('aria-label') || n.closest('label')?.innerText || n.innerText || n.id || n.outerHTML.slice(0, 60)).trim().split('\n')[0].slice(0, 50);
  $('[data-fb-tools]').click(); await wait(300);
  $$('[data-view]').at(-1).click(); await wait(100);           // every setting showing
  const report = { controls: 0, deepest: 0, presses: {}, deep: [], clipped: [], stranded: [], small: [], pages: {} };
  for (const tab of $$('[data-fb-dock-tab]')) {
    const id = tab.dataset.fbDockTab, fold = $('[data-singer-expand]'), folded = new Set();
    tab.click(); await wait(120); await frame();
    if (id === 'band' && fold && $('#fbSingerControls').hidden) {
      fold.click(); await wait(150); await frame();
      for (const n of $$(CONTROL, $('#fbSingerControls'))) folded.add(n);
    }
    const stacked = $('#fakebook').classList.contains('fb-scrolls'), step = body.getBoundingClientRect().width + 16;
    const left = n => n.getBoundingClientRect().left - body.getBoundingClientRect().left + body.scrollLeft;
    const pageOf = n => stacked ? 0 : Math.max(0, Math.floor((left(n) + 2) / step));
    report.pages[id] = stacked ? 1 : Math.round((body.scrollWidth + 16) / step);
    const jumps = $$('[data-section-go]').filter(shown).map(b => pageOf(document.getElementById(b.dataset.sectionGo)));
    for (const h of $$('h2, h3', body)) {                       // a heading at the foot of a page, its settings on the next
      const next = h.nextElementSibling;
      if (shown(h) && next && shown(next) && pageOf(next) > pageOf(h)) report.stranded.push(id + ': ' + name(h));
    }
    for (const n of $$(CONTROL, body)) {
      const box = n.matches('[type=radio],[type=checkbox]') ? n.closest('label') || n : n;
      if (!shown(box) || n.closest('[data-guide-bar],[data-fb-sections]')) continue;
      const page = pageOf(box), turns = Math.min(page, ...jumps.filter(j => j <= page).map(j => 1 + page - j));
      const presses = 2 + turns + (folded.has(n) ? 1 : 0);
      report.controls++;
      report.presses[presses] = (report.presses[presses] || 0) + 1;
      report.deepest = Math.max(report.deepest, presses);
      if (presses > 4) report.deep.push(id + ': ' + name(n) + ' ' + presses);
      const r = box.getBoundingClientRect(), width = body.getBoundingClientRect().width, x = left(box) - page * step;
      const spills = n.matches('button,summary') && n.scrollWidth > n.clientWidth + 2;
      if (spills || x < -2 || x + r.width > width + 3) report.clipped.push(id + ': ' + name(n));
      if (r.height < 43.5) report.small.push(id + ': ' + name(n) + ' ' + Math.round(r.height));
    }
  }
  for (const n of $$('.fb-tools-head button, .fb-dock-tab, [data-guide-bar] button, [data-fb-sections] button', dock)) {
    if (!shown(n)) continue;
    const r = n.getBoundingClientRect(), d = dock.getBoundingClientRect(), row = [...document.querySelectorAll('[data-section-list], .fb-dock-rail')].some(r => r.contains(n) && getComputedStyle(r).overflowX === 'auto');   // a row that scrolls
    if (n.scrollWidth > n.clientWidth + 2 || (!row && (r.right > d.right + 1 || r.left < d.left - 1))) report.clipped.push('frame: ' + name(n));
  }
  report.overflow = Math.max(0, document.documentElement.scrollWidth - innerWidth);
  return report;
}

// Every setting the guide knows, searched for by its own name: is it in the list?
async function searching(list) {
  const field = document.querySelector('[data-find]'), lost = [];
  const type = text => { field.value = text; field.dispatchEvent(new Event('input', { bubbles: true })); };
  for (const e of list) {
    type(e.name);
    if (!document.querySelector('[data-find-go="' + e.id + '"]')) lost.push(e.name);
  }
  type('');
  return { asked: list.length, lost };
}

// Presses from the music to the original arrangement, after changing the key on another tab.
async function restoring() {
  const wait = ms => new Promise(r => setTimeout(r, ms)), $ = s => document.querySelector(s), key = $('[data-fb-key]');
  const visible = () => [...document.querySelectorAll('[data-reset-scope="tune"]')].filter(n => n.offsetParent && n.getBoundingClientRect().width > 0);
  $('[data-fb-dock-tab="part"]').click(); await wait(50);
  key.selectedIndex = 3; key.dispatchEvent(new Event('change', { bubbles: true })); await wait(100);
  $('[data-fb-tools-close]').click(); await wait(150);
  if (visible().length) return 1;
  $('[data-fb-tools]').click(); await wait(200);
  if (visible().length) return 2;
  $('[data-fb-dock-tab="start"]').click(); await wait(300);
  const body = $('#fbTools .fb-drawer-body'), r = visible()[0].getBoundingClientRect(), b = body.getBoundingClientRect();
  const pages = $('#fakebook').classList.contains('fb-scrolls') ? 0 : Math.max(0, Math.floor((r.left - b.left + 2) / (b.width + 16)));
  return 3 + pages;
}

const browser = arg('browser') === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: findChromium() }), result = {};
try {
  const jobs = Object.entries(SIZES).filter(([id]) => !arg('only') || arg('only').split(',').includes(id)).flatMap(([id, size]) => [[id, size, false], [id, size, true]]);
  const run = async ([id, [width, height], big]) => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: id !== 'desk', isMobile: id === 'phone' || id === 'small' });
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForFunction(() => window.FakeBook?.state().view);
    await page.waitForTimeout(400);
    const report = await page.evaluate(measure, { big });
    if (!big && id === 'desk') report.search = await page.evaluate(searching, GUIDE.map(({ id, name }) => ({ id, name })));
    if (!big) report.restore = await page.evaluate(restoring);
    await context.close();
    (result[id] ||= {})[big ? 'big' : 'normal'] = report;
  };
  await Promise.all(Array.from({ length: 2 }, async () => { while (jobs.length) await run(jobs.shift()); }));
} finally { await browser.close(); }

const faults = [], cell = (value, width) => String(value).padEnd(width);
console.log('size       controls  most presses  restore  overflow  clipped  clipped at 200%  under 44px  pages per tab');
for (const id of Object.keys(SIZES).filter(k => result[k])) {
  const { normal: n, big: b } = result[id];
  console.log(cell(id, 11) + cell(n.controls, 10) + cell(n.deepest, 14) + cell(n.restore, 9) + cell(n.overflow, 10) + cell(n.clipped.length, 9) +
    cell(b.clipped.length, 17) + cell(n.small.length, 12) + Object.values(n.pages).join(' '));
  for (const [what, value, limit] of [['most presses', n.deepest, LIMITS.browse], ['restore', n.restore, LIMITS.restore], ['overflow', Math.max(n.overflow, b.overflow), LIMITS.overflow],
    ['clipped', n.clipped.length, LIMITS.clipped], ['clipped at 200%', b.clipped.length, LIMITS.clippedBig], ['stranded headings', n.stranded.length + b.stranded.length, 0]]) if (value > limit) faults.push(id + ': ' + what + ' ' + value + ' (limit ' + limit + ')');
  if (flag('show')) for (const [k, list] of [['deep', n.deep], ['stranded', n.stranded], ['clipped', n.clipped], ['clipped at 200%', b.clipped], ['under 44px', n.small]]) if (list.length) console.log('  ' + k + ': ' + [...new Set(list)].join(' | '));
}
const search = result.desk?.normal.search;
if (search) {
  console.log('search: ' + (search.asked - search.lost.length) + ' of ' + search.asked + ' settings found by name' + (search.lost.length ? '; missing ' + search.lost.join(', ') : ''));
  if (search.lost.length) faults.push('search misses ' + search.lost.length);
}
if (arg('out')) writeFileSync(arg('out'), JSON.stringify(result, null, 1));
if (flag('check')) {
  for (const f of faults) console.error('✗ ' + f);
  if (!faults.length) console.log('✓ every success criterion met');
  process.exitCode = faults.length ? 1 : 0;
}
