#!/usr/bin/env node
// Renders the 3D pictures of the site's tools: <id>.webp and <id>-turn.webp (the frames it turns through under the pointer). The Model Studio
// hub's go to assets/images/model-studio/ with hero.webp, and the home page's other tools to assets/images/tools/. Run after changing model-studio-art/:  npm run build:model-studio-art [-- id id …]
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { findChromium } from '../../lib/find-chromium.mjs';

const OUT = fileURLToPath(new URL('../../assets/images/', import.meta.url));
const BIG = new Set(['workbench', 'character', 'city']); // the tiles that take more than one place
const FRAMES = 9;
const HERO = [['city', -2.65, -1.3, 1.35, -0.5], ['brick', 2.6, -1.0, 1.3, -0.4], ['pottery', -1.15, -0.2, 1.2, 0], ['character', 1.05, 0.2, 1.3, -0.25], ['forge', -2.5, 1.1, 0.85, 0.35], ['clay', 0.0, 1.5, 0.8, -0.5], ['props', 2.35, 1.15, 0.85, -0.45]];

const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL('model-studio-art/render.js', import.meta.url))], bundle: true, format: 'iife', write: false });
for (const folder of ['model-studio', 'tools']) await mkdir(OUT + folder, { recursive: true });
const browser = await chromium.launch({ executablePath: findChromium(), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => { throw e; });
  await page.setContent('<!doctype html>');
  await page.addScriptTag({ content: outputFiles[0].text });
  const save = async (name, data, quality) => { const image = sharp(Buffer.from(data.split(',')[1], 'base64')); if (name.endsWith('hero.webp')) image.trim().resize({ width: 1500, height: 640, fit: 'contain', background: '#0000' }); const file = await image.webp({ quality, alphaQuality: 85, effort: 6 }).toBuffer(); await writeFile(OUT + name, file); return file.length; };
  const only = process.argv.slice(2), ids = (await page.evaluate(() => window.ids)).filter((id) => !only.length || only.includes(id));
  const tools = new Set(await page.evaluate(() => window.tools)), folder = (id) => tools.has(id) ? 'tools/' : 'model-studio/';
  const saving = []; // encoded while the next one renders
  for (const id of ids) {
    saving.push(save(`${folder(id)}${id}.webp`, await page.evaluate(([i, s]) => window.picture(i, s, 1), [id, BIG.has(id) ? 880 : 440]), 84));
    saving.push(save(`${folder(id)}${id}-turn.webp`, await page.evaluate(([i, s, f]) => window.picture(i, s, f), [id, BIG.has(id) ? 640 : 360, FRAMES]), 74));
  }
  if (!only.length || only.includes('hero')) saving.push(save('model-studio/hero.webp', await page.evaluate((cast) => window.group(cast, 2200, 1100), HERO), 86));
  console.log(`${ids.length} models, ${Math.round((await Promise.all(saving)).reduce((a, b) => a + b, 0) / 1024)} KB`);
} finally { await browser.close(); }
