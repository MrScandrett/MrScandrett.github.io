// Parse the HTML so exported examples embedded in scripts aren't counted as extra viewports.
import {globSync, readFileSync} from 'node:fs';
import {load} from 'cheerio';
import assert from 'node:assert/strict';

const files = globSync('lessons/**/*.html');
assert.ok(files.length);
const failures = [];
let images = 0, lazy = 0, tables = 0, sliders = 0;
for (const file of files) {
  const $ = load(readFileSync(file,'utf8'));
  const viewport = $('head meta[name="viewport"]');
  const settings = Object.fromEntries((viewport.attr('content') || '').toLowerCase()
    .split(/[,;]/).map(part => part.trim().split(/\s*=\s*/)));
  if (viewport.length !== 1 || settings.width !== 'device-width' ||
      Number(settings['initial-scale']) !== 1 || /^(no|0)$/.test(settings['user-scalable']) ||
      Number(settings['maximum-scale']) < 2) failures.push(file);
  images += $('img[src]').length;
  lazy += $('img[src][loading="lazy"]').length;
  tables += $('main table,.ll-sim table').length;
  sliders += $('input[type=range]').length;
}
console.log(`Audited ${files.length} lessons, ${tables} tables, ${sliders} sliders, ${lazy}/${images} images marked lazy.`);
assert.deepEqual(failures, [], 'Check viewport width, scale and pinch zoom: ' + failures.join(', '));
