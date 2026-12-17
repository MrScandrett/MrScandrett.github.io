import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const URL = 'http://127.0.0.1:8080/lessons/earth-science/climate-simulator.html?lab';
const CAMPAIGN_URL = 'http://127.0.0.1:8080/lessons/earth-science/climate-simulator.html';

test('climate simulator renders WebGL globe, open desktop panel, probe, energy mode, tipping points, IR lab, and 2100 chart cleanly', async () => {
  const browser = await chromium.launch({
    executablePath: findChromium(),
    headless: true,
  });

  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`); });
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));

    await page.goto(URL, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#earth-canvas', { state: 'visible' });

    // No raw LaTeX leaked into rendered copy
    const bodyText = await page.evaluate(() => document.body.innerText);
    assert.ok(!bodyText.includes('$F ='), 'Found raw LaTeX $F = in body text');
    assert.ok(!bodyText.includes('\\sigma'), 'Found raw \\sigma in body text');
    assert.ok(!bodyText.includes('\\text{'), 'Found raw \\text{ in body text');

    // Desktop sidebar is open automatically on load and globe HUD fits in first view
    await page.waitForSelector('#out-temp', { state: 'visible' });
    const hudBox = await page.locator('.globe-hud').boundingBox();
    const hudBottom = hudBox ? hudBox.y + hudBox.height : Infinity;
    assert.ok(hudBox && hudBottom <= 720, `Expected .globe-hud inside 720px first view, got bottom=${hudBottom}`);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      true,
      'Desktop 1280x720 horizontal overflow detected'
    );

    // Pin Baseline & compare against Volcanic Pulse preset and Aerosols slider
    await page.click('#btn-pin-baseline');
    assert.equal(await page.getAttribute('#btn-pin-baseline', 'aria-pressed'), 'true');
    await page.click('[data-preset="pinatubo"]');
    const pinTemp = await page.textContent('#out-temp');
    const pinDelta = await page.textContent('#delta-temp');
    assert.ok(pinDelta.includes('vs pin: -'), `Expected negative cooling delta vs pinned Today, got ${pinDelta} (temp=${pinTemp})`);
    await page.click('#btn-pin-baseline');

    // Test Ice Age and Business-as-usual presets
    await page.click('[data-preset="iceage"]');
    const iceTemp = await page.textContent('#out-temp');
    assert.ok(iceTemp.startsWith('-'), `Expected negative Ice Age temp, got ${iceTemp}`);

    await page.click('[data-preset="bau"]');
    const bauTemp = await page.textContent('#out-temp');
    assert.ok(parseFloat(bauTemp) >= 3.8, `Expected BAU temp >= 3.8, got ${bauTemp}`);

    // Tipping Points update and click
    const crossedCount = await page.locator('.tipping-pill.crossed').count();
    assert.equal(crossedCount, 6, `Expected 6 crossed tipping points under BAU, got ${crossedCount}`);
    await page.click('.tipping-pill[data-tip-id="greenland"]');
    assert.ok((await page.textContent('#tipping-note')).includes('Greenland Ice Sheet'));

    // Live Energy Budget & Forcing Attribution bars
    const ebImbalance = await page.textContent('#eb-imbalance');
    assert.ok(ebImbalance.includes('+') && ebImbalance.includes('W/m²'), `Unexpected EB imbalance: ${ebImbalance}`);
    assert.equal(await page.locator('#eb-forcing-bars .eb-f-row').count(), 6);

    // Energy mode & legend
    await page.click('.mode-tab[data-mode="energy"]');
    assert.ok((await page.textContent('#mode-badge')).includes('Energy Balance'));
    await page.waitForSelector('#energy-legend.visible');

    // Switch to Heat Map mode and test Globe HUD controls (Spin, Lighting, Labels, Grid, Fullscreen)
    await page.click('.mode-tab[data-mode="temperature"]');
    assert.ok((await page.textContent('#mode-badge')).includes('Heat Map'));

    await page.click('#btn-spin');
    assert.equal(await page.getAttribute('#btn-spin', 'aria-pressed'), 'false');
    await page.click('#btn-lighting');
    assert.equal(await page.getAttribute('#btn-lighting', 'aria-pressed'), 'true');
    await page.click('#btn-labels');
    assert.equal(await page.getAttribute('#btn-labels', 'aria-pressed'), 'false');
    await page.click('#btn-labels');
    await page.click('#btn-grid');
    assert.equal(await page.getAttribute('#btn-grid', 'aria-pressed'), 'true');
    await page.click('#btn-fullscreen');
    await page.waitForSelector('#btn-fullscreen[aria-pressed="true"]');
    assert.equal(await page.getAttribute('#btn-fullscreen', 'aria-pressed'), 'true');
    await page.click('#btn-fullscreen');
    await page.waitForSelector('#btn-fullscreen[aria-pressed="false"]');
    assert.equal(await page.getAttribute('#btn-fullscreen', 'aria-pressed'), 'false');

    // Click-to-Probe Tropics then Arctic & verify dual-probe comparison
    const canvasBox = await page.locator('#earth-canvas').boundingBox();
    assert.ok(canvasBox && canvasBox.width > 100);

    await page.click('[data-cam="tropics"]');
    await page.waitForTimeout(800);
    await page.mouse.click(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
    await page.waitForSelector('#probe-card:not([hidden])');
    const tropicsCoords = await page.textContent('#probe-coords');
    assert.match(tropicsCoords, /\d+\.\d+°[NS], \d+\.\d+°[EW]/);

    await page.click('[data-cam="arctic"]');
    await page.waitForTimeout(900);
    await page.mouse.click(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
    const arcticCoords = await page.textContent('#probe-coords');
    assert.ok(arcticCoords.includes('°N'), `Expected Arctic °N probe, got ${arcticCoords}`);
    const arcticLat = parseFloat(arcticCoords);
    assert.ok(arcticLat >= 60, `Expected Arctic lat >= 60°N, got ${arcticCoords}`);
    await page.waitForSelector('#probe-compare:not([hidden])');
    assert.ok((await page.textContent('#probe-compare')).includes('Arctic vs. Tropics'));

    // Enable Coupled Feedback Drift while warming > +1.8°C
    await page.click('#feedback-toggle');
    assert.equal(await page.getAttribute('#feedback-toggle', 'aria-pressed'), 'true');
    await page.waitForTimeout(300);

    // Missions tab tracks progress (>= 3 completed: snowball-earth, arctic-amp, tipping-drift)
    await page.click('.ll-tab[data-pane="cs-pane-missions"]');
    const badge = await page.textContent('#mission-badge');
    const completed = parseInt(badge.split('/')[0], 10);
    assert.ok(completed >= 3, `Expected >= 3 completed missions, got ${badge}`);

    // IR Molecule Lab interaction
    await page.locator('#ir-molecule-lab').scrollIntoViewIfNeeded();
    await page.click('[data-mol="N2"]');
    assert.ok((await page.textContent('#mol-readout')).includes('Transparent to IR'));
    await page.click('[data-mol="CH4"]');
    assert.ok((await page.textContent('#mol-readout')).includes('Methane'));

    // 2100 comparison chart metric switching & hover readout
    await page.click('[data-climate-metric="sea"]');
    assert.ok((await page.textContent('#climate-p3-status')).includes('m'));
    await page.click('[data-climate-metric="ph"]');
    assert.ok((await page.textContent('#climate-p3-status')).includes('pH'));
    await page.click('[data-climate-metric="temp"]');
    const chart = page.locator('#climate-p3-chart');
    await chart.scrollIntoViewIfNeeded();
    const chartBox = await chart.boundingBox();
    await page.mouse.move(chartBox.x + chartBox.width * 0.5, chartBox.y + chartBox.height * 0.5);
    const hoverText = await page.textContent('#climate-p3-hover');
    assert.ok(hoverText.includes('Year 20'), `Expected year hover text, got: ${hoverText}`);

    // Mobile viewport overflow check
    const mobilePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    mobilePage.on('console', msg => { if (msg.type() === 'error') errors.push(`mobile console.error: ${msg.text()}`); });
    mobilePage.on('pageerror', err => errors.push(`mobile pageerror: ${err.message}`));
    await mobilePage.goto(URL, { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForTimeout(300);
    assert.equal(
      await mobilePage.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      true,
      'Mobile horizontal overflow detected'
    );

    assert.deepEqual(errors, [], `Browser errors: ${errors.join(' | ')}`);
  } finally {
    await browser.close();
  }
});

test('Mother Earth campaign, surface layers, play again, and sandbox deforest work cleanly', async () => {
  const browser = await chromium.launch({
    executablePath: findChromium(),
    headless: true,
  });

  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('console', msg => { if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`); });
    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`));

    await page.goto(CAMPAIGN_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#site-apply', { state: 'visible' });

    // #site-apply is unobstructed by floating music launcher
    const applyHit = await page.evaluate(() => {
      const apply = document.getElementById('site-apply');
      const r = apply.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit?.id || hit?.className || null;
    });
    assert.equal(applyHit, 'site-apply', `Expected #site-apply to be clickable, hit ${applyHit}`);

    // Switching to Pollution disables #obs-clouds with "Clouds hidden"; Living Earth restores "Clouds on"
    await page.click('.earth-rail .instrument-bank[aria-label="Earth surface"] button:has-text("Pollution")');
    await page.waitForFunction(() => document.getElementById('obs-clouds')?.textContent === 'Clouds hidden');
    assert.equal(await page.isDisabled('#obs-clouds'), true);
    await page.click('.earth-rail .instrument-bank[aria-label="Earth surface"] button:has-text("Living Earth")');
    await page.waitForFunction(() => document.getElementById('obs-clouds')?.textContent === 'Clouds on');
    assert.equal(await page.isDisabled('#obs-clouds'), false);

    // Probe globe, complete all 6 turns, and verify Play again hides probe card cleanly
    const box = await page.locator('#earth-canvas').boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForSelector('#probe-card:not([hidden])');

    for (let t = 0; t < 6; t++) {
      await page.click('#council button.commit');
      await page.click('#council button.skip-time');
      await page.click('#council button[data-response="0"]');
      await page.click('#council button.skip-time');
    }
    assert.equal(await page.textContent('#council .commit'), 'Play again');
    await page.click('#council .commit');
    await page.waitForFunction(() => document.querySelector('#council .era')?.textContent?.includes('TURN 1 / 6'));
    assert.equal(await page.isHidden('#probe-card'), true);

    // ?world=sandbox: dragging Forest loss slider updates probed land vegetation immediately
    await page.goto(`${CAMPAIGN_URL}?world=sandbox`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.station-nav button[data-view="atlas"]', { state: 'visible' });
    await page.click('.station-nav button[data-view="atlas"]');
    const mapBox = await page.locator('#atlas-map').boundingBox();
    await page.mouse.click(mapBox.x + mapBox.width * 0.54, mapBox.y + mapBox.height * 0.23);
    await page.waitForFunction(() => (document.getElementById('map-reading')?.textContent || '').includes('Vegetation'));
    const beforeVeg = parseInt((await page.textContent('#map-reading')).match(/Vegetation (\d+)%/)?.[1] || '0', 10);
    await page.locator('#council input[data-world="deforest"]').fill('95');
    await page.locator('#council input[data-world="deforest"]').dispatchEvent('input');
    await page.waitForFunction((prev) => {
      const m = (document.getElementById('map-reading')?.textContent || '').match(/Vegetation (\d+)%/);
      return m && parseInt(m[1], 10) < prev;
    }, beforeVeg);

    assert.deepEqual(errors, [], `Browser errors: ${errors.join(' | ')}`);
  } finally {
    await browser.close();
  }
});
