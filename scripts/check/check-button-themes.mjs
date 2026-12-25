// Run against serve-local.js; exercise the actual cascade after skin switches.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
const base = process.env.THEME_QA_URL || 'http://127.0.0.1:8080';
const nav = await fs.readFile('assets/js/nav-mobile.js', 'utf8');
const options = nav.slice(nav.indexOf('var CANVAS_OPTIONS'), nav.indexOf('];', nav.indexOf('var CANVAS_OPTIONS')));
const backgrounds = [...options.matchAll(/id:\s*"([a-z-]+)"/g)].map(m => m[1]);
const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
let checks = 0;
const only = name => process.argv.find(arg => arg.startsWith(`--${name}=`))?.split('=')[1].split(',');

async function openHome(width) {
  const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
  await context.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(90000); // the animated backgrounds are slow to draw without a GPU
  await page.goto(`${base}/index.html`, { waitUntil: 'domcontentloaded' });
  await page.locator('.nav-settings-toggle').click();
  await page.locator('[data-tab="skin"]').click();
  await page.waitForFunction(() => window.ClassroomOSSkins && window.ClassroomOSCanvasBg && window.ClassroomOSThemeLighting);
  await page.keyboard.press('Escape');
  await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
  return page;
}

async function checkSkin(width, skin, themes) {
  const page = await openHome(width);
  const link = page.locator('.home-start-class');
  for (const theme of themes) {
    // Set the theme itself: a day and night pair share one chip in Settings.
    await page.evaluate(({ skin, theme }) => {
      ClassroomOSSkins.set(skin);
      ClassroomOSThemeLighting.setTheme(theme);
    }, { skin, theme });
    await page.waitForFunction(([s, t]) => document.documentElement.dataset.skin === s && document.documentElement.dataset.theme === t, [skin, theme], { polling: 200, timeout: 90000 });
    await page.waitForTimeout(600);
    const label = `${width}/${skin}/${theme}`;
    for (const background of backgrounds) {
      await page.evaluate(bg => ClassroomOSCanvasBg.set(bg), background);
      await link.evaluate(el => el.scrollIntoView({ block: 'nearest', behavior: 'instant' }));
      assert.equal(await link.evaluate(el => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.left >= 0 && r.right <= innerWidth;
      }), true, `${label}/${background}: launch fits`);
      checks++;
    }
    for (const state of ['normal', 'hover', 'focus']) {
      await page.mouse.move(0, 0);
      await link.evaluate(el => el.blur());
      if (state === 'hover') await link.hover();
      if (state === 'focus') await link.focus();
      await page.evaluate(() => window.ClassroomOSContrastGuard?.runNow());
      const violations = await page.evaluate(async () => (await axe.run({ include: [['button, [role="button"], [role="tab"], [data-skin-surface="control"], .btn, .button, .home-launch-card']] }, { runOnly: ['color-contrast'] })).violations.flatMap(v => v.nodes.map(n => ({ target: n.target, summary: n.failureSummary }))));
      if (violations.length) failures.push(`${label}/${state}: text contrast\n${violations.map(v => `  ${v.target}: ${v.summary.split('\n')[1]}`).join('\n')}`);
    }
  }
  await page.context().close();
}

// Each width and skin is its own page, a few at a time. --skin=, --theme= and --width= narrow the run.
const failures = [];
try {
  const page = await openHome(1440);
  const { skins, themes } = await page.evaluate(() => ({ skins: ClassroomOSSkins.IDS, themes: ClassroomOSThemeRegistry.IDS }));
  await page.context().close();
  const useSkins = process.argv.includes('--glass-only') ? ['glass'] : only('skin') || skins;
  const jobs = (only('width')?.map(Number) || [1440, 390]).flatMap(width => useSkins.map(skin => [width, skin]));
  await Promise.all(Array.from({ length: 2 }, async () => {
    for (let job; (job = jobs.shift());) {
      await checkSkin(...job, only('theme') || themes);
      console.log(`checked ${job.join('px ')}`);
    }
  }));
  assert.equal(failures.length, 0, `\n${failures.join('\n')}`);
  console.log(`PASS ${checks} button appearance combinations`);
} finally { await browser.close(); }
