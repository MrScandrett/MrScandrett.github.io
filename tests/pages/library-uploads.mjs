// The library's "Your Uploaded Books" row: hidden with no uploads, then every upload at every grade, linking to the reader.
// SHOTS=<folder> also saves screenshots.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const BASE = process.env.SITE_URL || 'http://127.0.0.1:8080';
const browser = await chromium.launch({ executablePath: findChromium() });
try {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const row = page.locator('section[aria-label="Your Uploaded Books"]');

  await page.goto(BASE + '/library.html');
  await page.locator('.ls-shelf').first().waitFor();
  await page.waitForTimeout(800);
  assert.equal(await row.count(), 0, 'no row without uploads');

  // One real upload through the reader, then enough saved records to pass the 14-book limit of other rows.
  await page.goto(BASE + '/reader.html');
  await page.locator('#rdPick').waitFor();
  await page.locator('#rdFileInput').setInputFiles({ name: 'my_own_story.txt', mimeType: 'text/plain', buffer: Buffer.from('Chapter 1\n\n' + 'The lamp turned slowly. '.repeat(400)) });
  await page.waitForURL(/file=/);
  await page.locator('#rdPage').waitFor();
  await page.waitForTimeout(800);
  await page.evaluate(async () => {
    const { myFiles } = await import('/assets/js/reader-files.mjs');
    for (let i = 0; i < 16; i++) await myFiles.save({ id: 'fake' + i, kind: i % 2 ? 'pdf' : 'epub', name: `b${i}.epub`, title: `Unread book ${i}`, author: 'A. Writer', size: 9, added: i + 1, opened: i + 1 }, new Blob(['x']));
    localStorage.setItem('classroomos:drive', JSON.stringify({ account: 'a', files: { faraway: 'f1' }, library: { books: { faraway: { title: 'Only in Drive', kind: 'epub', added: 1 } } } }));
  });

  await page.goto(BASE + '/library.html');
  await row.waitFor();
  assert.equal(await row.locator('.ls-book').count(), 18, 'every upload, read or not, here or in Drive');
  assert.match(await row.locator('.ls-book').first().textContent(), /my own story/i, 'latest first');
  assert.equal(await row.locator('.ls-upload').getAttribute('href'), 'reader.html');

  const grades = await page.locator('[data-grade]').evaluateAll((all) => all.map((b) => { b.click(); return [document.documentElement.dataset.libraryGrade, document.querySelectorAll('section[aria-label="Your Uploaded Books"] .ls-book').length]; }));
  assert.ok(grades.length > 2);
  for (const [grade, count] of grades) assert.equal(count, 18, `grade ${grade}`);

  for (const width of [1280, 600, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await row.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `no sideways scroll at ${width}`);
    assert.ok((await row.locator('.ls-shelf-title').boundingBox()).height < 80, `title stays readable at ${width}`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/uploads-${width}.png` });
  }

  await row.locator('.ls-book').first().click();
  await page.waitForURL(/reader\.html\?file=/);
  await page.locator('#rdPage').waitFor();
  assert.deepEqual(errors, []);
  console.log('library uploads: ok', JSON.stringify(grades));
} finally {
  await browser.close();
}
