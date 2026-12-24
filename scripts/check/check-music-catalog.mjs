#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { sep } from 'node:path';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const base = process.env.MUSIC_TEST_URL || 'http://localhost:8080/';
// Every page under lessons/music/, so a new lesson is checked without being listed here.
const lessons = (await readdir('lessons/music', { recursive: true }))
  .filter((file) => file.endsWith('.html'))
  .map((file) => `lessons/music/${file.split(sep).join('/')}`)
  .sort();
const sizes = [{ width: 1440, height: 1000 }, { width: 390, height: 844 }, { width: 844, height: 390 }];
const browser = await chromium.launch({ executablePath: findChromium(), args: ['--disable-dev-shm-usage'] });
let checked = 0;

try {
  for (const size of sizes) {
    const context = await browser.newContext({ viewport: size, reducedMotion: 'reduce', hasTouch: size.width !== 1440 });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    for (const lesson of lessons) {
      const errors = [];
      page.removeAllListeners('pageerror');
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(base + lesson, { waitUntil: 'domcontentloaded' });
      const scoreCount = await page.locator('figure[data-score]').count();
      if (scoreCount) {
        const firstDetails = page.locator('figure[data-score]').first().locator('xpath=ancestor::details[1]');
        if (await firstDetails.count() && await firstDetails.getAttribute('open') === null) {
          await firstDetails.locator(':scope > summary').click();
        }
        const spotlight = page.locator('.composer-cover').first();
        if (await spotlight.count()) await spotlight.click();
        const figure = page.locator('figure[data-score]').first();
        await figure.locator('.se-note-list-toggle').waitFor({ state: 'attached' });
        const settings = figure.locator('details.se-settings');
        if (await settings.count() && await settings.getAttribute('open') === null) {
          await settings.locator(':scope > summary').click();
        }
        // Composer pages keep score settings in a dialog (⚙ Settings) split into panes behind
        // an icon rail; the note list toggle lives in the Notation pane.
        const toggle = figure.locator('.se-note-list-toggle');
        if (!(await toggle.isVisible())) {
          const settingsBtn = figure.locator('.se-settings-button');
          const toolsBtn = figure.locator('.se-tools-button');
          if (await settingsBtn.count() && !(await settingsBtn.isVisible()) && await toolsBtn.count() && await toolsBtn.isVisible()) {
            await toolsBtn.click();
          }
          const dialog = figure.locator('dialog.se-settings');
          if (await dialog.count() && !(await dialog.evaluate((node) => node.open))) await settingsBtn.click();
          const paneId = await toggle.evaluate((node) => node.closest('[id^="se-pane-"]')?.id || '');
          if (paneId && !(await toggle.isVisible())) await page.locator(`.se-rail-btn[aria-controls="${paneId}"]`).click();
        }
        await toggle.click();
        await page.evaluate(() => window.MusicNotation.setPreferences({ pitchNames: true, noteColors: true }));
        await page.waitForTimeout(100);
        assert.ok(await figure.locator('.se-pitch-label').count(), `${lesson}: pitch labels did not render`);
        assert.ok(await figure.locator('[class*="se-pitch-"]').count(), `${lesson}: note colors did not render`);
        const notes = figure.locator('.se-note-list button');
        assert.ok(await notes.count() > 1, `${lesson}: note list is empty`);
        assert.match(await notes.first().getAttribute('aria-label'), /note|rest/);
        assert.match(await notes.first().getAttribute('aria-label'), /bar|pickup/);
        await notes.first().focus();
        await notes.first().press('ArrowDown');
        assert.equal(await page.evaluate(() => document.activeElement?.closest('.se-note-list') !== null), true, `${lesson}: note list keyboard navigation failed`);
      }
      const integrity = await page.evaluate(() => ({
        zoomFigures: document.querySelectorAll('figure[data-zoomable]').length,
        lightboxScript: [...document.scripts].some((script) => script.src.includes('photo-lightbox.js')),
        familyScript: [...document.scripts].some((script) => script.src.includes('music-family.js')),
        overflow: document.documentElement.scrollWidth - innerWidth,
      }));
      assert.equal(integrity.familyScript, true, `${lesson}: missing music-family.js navigation strip`);
      if (integrity.zoomFigures) assert.equal(integrity.lightboxScript, true, `${lesson}: zoomable figures lack lightbox script`);
      assert.ok(integrity.overflow <= 1, `${lesson}: horizontal overflow ${integrity.overflow}px at ${size.width}x${size.height}`);
      assert.deepEqual(errors, [], `${lesson}: browser errors`);
      checked++;
    }
    console.log(`${size.width}x${size.height}: ${lessons.length} music lessons passed`);
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(`Music catalog QA passed: ${checked} lesson/viewport cases.`);
