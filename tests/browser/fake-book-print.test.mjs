// An imported score's "Original score" view prints over as many letter pages as it needs, never squeezed onto one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

for (const [screen, width] of [['laptop', 1440], ['phone', 390]]) test(`a 68-bar imported score prints at full width with every system whole, from a ${screen}`, async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    const page = await browser.newPage({ viewport: { width, height: 1000 } });
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => { window.print = () => { window.printed = true; }; });
    await page.goto('http://127.0.0.1:8080/lessons/music/theory/fake-book.html');
    await page.waitForSelector('#fakebook.is-ready');
    await page.locator('[data-fb-import-file]').setInputFiles('tests/fixtures/scores/crazy-jane.musicxml');
    await page.waitForSelector('.fb-arrangement-pages .staffline[data-system]');
    const onScreen = () => page.locator('.fb-arrangement-pages svg[role=img]').first().getAttribute('viewBox');
    const before = await onScreen();
    await page.evaluate(() => { document.querySelector('[data-fb-print]').click(); document.querySelector('[data-handouts] [name=single]').click(); });
    await page.waitForFunction(() => window.printed);
    assert.equal((await onScreen()).split(' ')[2], before.split(' ')[2], 'the score on screen is as wide as it was');
    await page.emulateMedia({ media: 'print' });
    await page.setViewportSize({ width: 694, height: 915 });
    const pages = await page.evaluate(() => [...document.querySelectorAll('.fb-print-page')].map((sheet) => {
      const svg = sheet.querySelector('.fb-print-score > svg'), frame = svg.getBoundingClientRect();
      const parts = [...svg.children].map((node) => node.getBoundingClientRect());
      const lines = [...svg.querySelectorAll('.staffline')];
      return {
        label: sheet.querySelector('.fb-print-pg').textContent, staves: lines.length,
        systems: [...new Set(lines.map((node) => node.dataset.system))],
        width: Math.max(...parts.map((r) => r.right)) - Math.min(...parts.map((r) => r.left)),
        cut: parts.filter((r) => r.top < frame.top - 1 || r.bottom > frame.bottom + 1 || r.right > frame.right + 1).length,
      };
    }));
    assert.ok(pages.length > 2 && pages.length < 8, `${pages.length} pages`);
    pages.forEach((sheet, i) => {
      assert.equal(sheet.label, `Page ${i + 1} of ${pages.length}`);
      assert.equal(sheet.cut, 0, `page ${i + 1} cuts nothing`);
      assert.ok(sheet.width > 640, `page ${i + 1} music is ${Math.round(sheet.width)}px wide`);
    });
    const systems = pages.flatMap((sheet) => sheet.systems);
    assert.deepEqual(systems, systems.map((_, i) => String(i)), 'every system is printed once, in order');
    assert.equal(pages.reduce((sum, sheet) => sum + sheet.staves, 0), systems.length * 3, 'with its voice and both piano staves');
    const pdf = (await page.pdf({ format: 'Letter', preferCSSPageSize: true })).toString('latin1');
    assert.equal(pdf.match(/\/Type\s*\/Page\b/g).length, pages.length, 'one sheet of paper for each page');
  } finally { await browser.close(); }
});
