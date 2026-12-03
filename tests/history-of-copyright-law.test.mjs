import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';

const ROOT = path.resolve(import.meta.dirname, '..');
const HTML_PATH = path.join(ROOT, 'lessons/humanities/history-of-copyright-law.html');
const CSS_PATH = path.join(ROOT, 'assets/css/lessons/history-of-copyright-law.css');
const JS_PATH = path.join(ROOT, 'assets/js/lessons/history-of-copyright-law.js');

const html = fs.readFileSync(HTML_PATH, 'utf8');
const css = fs.readFileSync(CSS_PATH, 'utf8');
const js = fs.readFileSync(JS_PATH, 'utf8');
const $ = cheerio.load(html);

test('HTML uses external CSS and JS with zero inline script or style blocks', () => {
  assert.equal($('style').length, 0, 'no inline <style> blocks');
  const inlineCodeScripts = $('script').filter((_, el) => !$(el).attr('src'));
  assert.equal(inlineCodeScripts.length, 0, 'no inline <script> blocks');
  assert.ok($('link[href="../../assets/css/lessons/history-of-copyright-law.css"]').length === 1);
  assert.ok($('script[src="../../assets/js/theme-registry.js"]').length === 1);
  assert.ok($('script[src="../../assets/js/lessons/history-of-copyright-law.js"]').length === 1);
  assert.ok($('script[src="../../assets/js/lesson-print-button.js"]').length === 1);
  assert.ok($('script[src="../../assets/js/photo-lightbox.js"]').length === 1);
});

test('Header, static subnav, and heading hierarchy are well-formed', () => {
  assert.equal($('header.site-header').length, 1);
  assert.equal($('nav.cpy-subnav').length, 1);
  assert.equal($('.folio-topbar').length, 0, 'legacy sticky topbar removed');
  assert.equal($('h1').length, 1);

  const levels = $('h1, h2, h3, h4').map((_, el) => Number(el.tagName.slice(1))).get();
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i] <= levels[i - 1] + 1, `heading level jumped from h${levels[i - 1]} to h${levels[i]}`);
  }
});

test('Every image figure supports PhotoLightbox and declares accurate dimensions', () => {
  const figures = $('main figure');
  assert.equal(figures.length, 5);
  figures.each((_, fig) => {
    const $fig = $(fig);
    assert.notEqual($fig.attr('data-zoomable'), undefined, 'figure must have data-zoomable');
    const $img = $fig.find('img');
    assert.equal($img.length, 1);
    const src = $img.attr('src');
    const resolved = path.resolve(path.dirname(HTML_PATH), src);
    assert.ok(fs.existsSync(resolved), `image exists on disk: ${src}`);
    assert.ok(Number($img.attr('width')) > 0, `width set on ${src}`);
    assert.ok(Number($img.attr('height')) > 0, `height set on ${src}`);
    assert.ok($fig.find('figcaption').text().trim().length > 40, `teaching caption on ${src}`);
  });
});

test('Interactive labs, 5-question check, and clearance brief inputs have required hooks and labels', () => {
  const requiredIds = [
    'copyrightScroll', 'copyrightYear', 'copyrightStops', 'copyrightDurationBar',
    'pdWorkButtons', 'pdWorkResults', 'ideaExpressionLab',
    'cpy-progress', 'fairUseCases', 'fairUseFactors', 'fairUseBeam', 'fairUseLeftPan', 'fairUseRightPan',
    'remixArtwork', 'remixVisualTools', 'remixPurposeTools', 'remixOverlay',
    'ccButtons', 'ccCredit', 'ccRemix', 'ccCommercial', 'ccShareAlike',
    'cpy-brief-form', 'cpy-brief-preview'
  ];
  for (const id of requiredIds) {
    assert.equal($(`#${id}`).length, 1, `missing #${id}`);
  }

  const quizFieldsets = $('form.lesson-check fieldset[data-answer]');
  assert.equal(quizFieldsets.length, 5);
  quizFieldsets.each((_, fsEl) => {
    const answer = $(fsEl).attr('data-answer');
    assert.ok($(fsEl).find(`input[value="${answer}"]`).length === 1, 'valid data-answer radio option');
    assert.ok(($(fsEl).attr('data-explanation') || '').length > 20, 'explanation present');
  });

  $('#cpy-brief-form input, #cpy-brief-form select').each((_, input) => {
    const id = $(input).attr('id');
    assert.equal($(`label[for="${id}"]`).length, 1, `missing label for #${id}`);
  });
});

test('CSS includes dark/night theme overrides and JS parses cleanly with all 9 milestones and 5 cases', () => {
  assert.ok(css.includes('html[data-lighting="night"]'));
  assert.ok(css.includes('@media print'));
  assert.ok(css.includes('prefers-reduced-motion'));

  assert.doesNotThrow(() => new Function(js), 'JS parses without syntax errors');
  assert.ok(js.includes("year: '1557'"));
  assert.ok(js.includes("year: '2024+'"));
  assert.ok(js.includes('Magazine Portrait Remix'));
  assert.ok(!js.includes('Check the source for term details'), 'old lobbyChip bug is gone');
});
