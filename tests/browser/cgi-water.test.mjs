import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const BASE_URL = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const LESSON_URL = `${BASE_URL}/lessons/computer-science/graphics-and-games/cgi-water.html`;

test('CGI Water lazy loads, matches 60/120 Hz wave speed, throttles sun PMREM, pauses off-screen/idle, and supports present mode + phone layout', async () => {
  const executablePath = findChromium(['PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH', 'PUPPETEER_EXECUTABLE_PATH']);
  const browser = await chromium.launch({
    ...(executablePath ? { executablePath } : {}),
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  });

  try {
    // 1. Desktop flow: lazy load, pipeline, practice, ocean, 60/120 Hz, sun slider, idle, offscreen, present mode
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await context.newPage();

    await page.addInitScript(() => {
      try {
        localStorage.setItem('classroomos-canvas-bg', JSON.stringify({ day: 'none', night: 'none' }));
      } catch {}
      window.__simRafCalls = 0;
      const origRaf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => {
        const stack = new Error().stack || '';
        if (stack.includes('sim-kit') || stack.includes('cgi-water')) {
          window.__simRafCalls += 1;
        }
        return origRaf(cb);
      };
    });

    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(LESSON_URL, { waitUntil: 'load' });
    await page.waitForTimeout(400);

    // WebGL ocean must NOT initialize while scrolled at top of page
    const loadedAtTop = await page.evaluate(() => window.__cgiWaterOcean?.isLoaded());
    assert.equal(loadedAtTop, false, '3D ocean should stay unloaded at top of page');

    // Grade toggle
    await page.click('.cgi-grade-btn[data-grade="1"]');
    assert.equal(await page.locator('[data-grade-only="1"]').first().isVisible(), true);
    await page.click('.cgi-grade-btn[data-grade="3"]');
    assert.equal(await page.locator('[data-grade-only="3"]').first().isVisible(), true);

    // Practice problems via addEventListener
    await page.fill('#cgi-ans-1', '5');
    await page.click('[data-cgi-check="1"]');
    assert.equal(await page.locator('#cgi-fb-1').textContent(), '✓ Correct!');

    await page.fill('#cgi-ans-2', '10');
    await page.click('[data-cgi-check="2"]');
    assert.equal(await page.locator('#cgi-fb-2').textContent(), '↑ Too low.');
    assert.equal(await page.locator('#cgi-hint-2').isVisible(), true);

    await page.fill('#cgi-ans-3', '10');
    await page.click('[data-cgi-check="3"]');
    assert.equal(await page.locator('#cgi-fb-3').textContent(), '✓ Correct!');

    // Phase 3 pipeline pause stops rAF
    await page.locator('#water-pipeline').scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await page.click('#water-p3-motion');
    const p3Running = await page.evaluate(() => window.__cgiWaterPipeline.isRunning());
    assert.equal(p3Running, false);

    // Scroll to 3D ocean: lazy load triggers and renders
    await page.locator('#cgi-canvas').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => window.__cgiWaterOcean?.isLoaded() === true, null, { timeout: 15000 });
    const initialStats = await page.evaluate(() => window.__cgiWaterOcean.getStats());
    assert.equal(initialStats.pmremBakeCount, 1, 'initial PMREM baked once lazily');
    assert.ok(initialStats.renderCount >= 1);

    // Sun slider: input events alone do NOT immediately re-bake PMREM; change disposes old RT and re-bakes once
    await page.click('#cgi-play-btn'); // pause waves
    await page.click('#cgi-autorotate-btn'); // turn auto-rotate off
    await page.waitForTimeout(200);

    const beforeSun = await page.evaluate(() => window.__cgiWaterOcean.getStats());
    await page.evaluate(() => {
      const s = document.getElementById('cgi-sun');
      for (const v of [30, 26, 22, 18, 14]) {
        s.value = String(v);
        s.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    await page.waitForTimeout(60);
    const duringInput = await page.evaluate(() => window.__cgiWaterOcean.getStats());
    assert.equal(
      duringInput.pmremBakeCount,
      beforeSun.pmremBakeCount,
      'sun input events must not re-bake PMREM on every step'
    );

    await page.evaluate(() => {
      const s = document.getElementById('cgi-sun');
      s.value = '14';
      s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.waitForTimeout(100);
    const afterChange = await page.evaluate(() => window.__cgiWaterOcean.getStats());
    assert.equal(afterChange.pmremBakeCount, beforeSun.pmremBakeCount + 1);
    assert.equal(afterChange.pmremDisposeCount, beforeSun.pmremDisposeCount + 1);

    // Idle stop: when paused, auto-rotate off, and still camera, 0 rAF callbacks fire
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      window.__simRafCalls = 0;
    });
    await page.waitForTimeout(500);
    const idleRafs = await page.evaluate(() => window.__simRafCalls);
    assert.equal(idleRafs, 0, 'idle ocean should schedule 0 rAFs');

    // Wave speed equivalence between simulated 60 Hz and 120 Hz steps
    const waveEq = await page.evaluate(async () => {
      await window.__cgiWaterOcean.setFixedState({
        time: 0,
        waveSpeed: 1.5,
        wavesPlaying: true,
        autoRotate: false,
      });
      for (let i = 0; i < 60; i += 1) window.__cgiWaterOcean.stepWithDt(1 / 60);
      const t60 = window.__cgiWaterOcean.getStats().time;

      await window.__cgiWaterOcean.setFixedState({
        time: 0,
        waveSpeed: 1.5,
        wavesPlaying: true,
        autoRotate: false,
      });
      for (let i = 0; i < 120; i += 1) window.__cgiWaterOcean.stepWithDt(1 / 120);
      const t120 = window.__cgiWaterOcean.getStats().time;
      return { t60, t120 };
    });
    assert.ok(Math.abs(waveEq.t60 - waveEq.t120) < 1e-6, `60Hz (${waveEq.t60}) vs 120Hz (${waveEq.t120})`);

    // Resume waves, then scroll all sims off-screen and verify 0 rAFs
    await page.click('#cgi-play-btn');
    await page.evaluate(() => {
      const sim = document.querySelector('.ll-sim');
      sim.scrollTop = sim.scrollHeight;
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      window.__simRafCalls = 0;
    });
    await page.waitForTimeout(500);
    const offscreenRafs = await page.evaluate(() => window.__simRafCalls);
    assert.equal(offscreenRafs, 0, 'off-screen ocean and pipeline must schedule 0 rAFs');

    // Present mode + pointer drag on canvas
    await page.locator('#cgi-canvas').scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    const spBtn = page.locator('.cgi-sim-wrap .sp-btn');
    if (await spBtn.count()) {
      await spBtn.click();
      await page.waitForTimeout(300);
      const box = await page.locator('#cgi-canvas').boundingBox();
      assert.ok(box && box.width > 200 && box.height > 150);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2 + 20, { steps: 4 });
      await page.mouse.up();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }

    assert.deepEqual(errors, [], `unexpected console/page errors: ${errors.join('; ')}`);
    await context.close();

    // 2. Reduced motion context
    const rmContext = await browser.newContext({
      viewport: { width: 1366, height: 768 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmContext.newPage();
    await rmPage.goto(LESSON_URL, { waitUntil: 'load' });
    await rmPage.waitForTimeout(300);
    assert.equal(await rmPage.evaluate(() => window.__cgiWaterPipeline.isRunning()), false);
    assert.equal(await rmPage.locator('#water-p3-motion').getAttribute('aria-pressed'), 'false');
    assert.match(await rmPage.locator('#water-p3-status').textContent(), /paused/i);
    assert.equal(await rmPage.locator('#cgi-play-btn').getAttribute('aria-pressed'), 'false');
    assert.match(await rmPage.locator('#cgi-ocean-status').textContent(), /Paused \(reduced motion\)/);
    await rmContext.close();

    // 3. Phone width 390x844
    const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const phonePage = await phoneContext.newPage();
    await phonePage.goto(LESSON_URL, { waitUntil: 'load' });
    await phonePage.waitForTimeout(300);
    const overflow = await phonePage.evaluate(() => {
      const sim = document.querySelector('.ll-sim');
      return {
        docOverflow: document.documentElement.scrollWidth > window.innerWidth,
        simOverflow: sim ? sim.scrollWidth > sim.clientWidth + 2 : false,
      };
    });
    assert.equal(overflow.docOverflow, false, 'no horizontal document overflow at 390px');
    assert.equal(overflow.simOverflow, false, 'no horizontal sim column overflow at 390px');
    await phoneContext.close();
  } finally {
    await browser.close();
  }
});
