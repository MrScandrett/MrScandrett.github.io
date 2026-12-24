const pa11y = require('pa11y');
const puppeteer = require('puppeteer');
const SITE = process.env.SITE_URL || 'http://127.0.0.1:8080';
const base = process.env.WEB_BLOCKS_URL || SITE;
// Lessons live in module folders now; most of these are in web-design/.
const FOLDER = { 'build-your-student-page': 'computer-science/foundations', 'webxr-gallery': 'computer-science/graphics-and-games' };
const lesson = (slug) => `${base}/lessons/${FOLDER[slug] || 'web-design'}/${slug}.html`;
(async () => {
  const { findChromium } = await import('../../lib/find-chromium.mjs');
  const browser = await puppeteer.launch({ executablePath: findChromium(['PUPPETEER_EXECUTABLE_PATH']), headless: true, args: ['--no-sandbox'] });
  let failures = 0;
  try {
    for (const slug of ['web-html', 'build-your-student-page']) {
      for (const viewport of [{ width: 1440, height: 1000 }, { width: 375, height: 900 }]) {
        const result = await pa11y(lesson(slug), { browser, rootElement: '#website-blocks', viewport, actions: ['wait for element [data-wb-app] to be visible'], wait: 500, timeout: 30000 });
        failures += result.issues.length;
        console.log(`${slug} at ${viewport.width}px: ${result.issues.length} accessibility issues`);
        if (result.issues.length) console.log(JSON.stringify(result.issues, null, 2));
      }
    }
  } finally { await browser.close(); }
  if (failures) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
