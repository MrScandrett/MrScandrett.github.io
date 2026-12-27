import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import JSZip from 'jszip';
import {readFile} from 'node:fs/promises';
const zip = await JSZip.loadAsync(await readFile('downloads/model-studio.zip'));
const browser = await chromium.launch({ executablePath: findChromium(),args:['--enable-unsafe-swiftshader'] });
const origin = 'http://127.0.0.1:48731';
try {
  const page = await browser.newPage();
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if(url.origin !== origin) return route.abort();
    const entry = zip.file('Model Studio/studio'+url.pathname);
    if(!entry) return route.fulfill({status:404});
    const types = {html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',wasm:'application/wasm',json:'application/json'};
    await route.fulfill({body:await entry.async('nodebuffer'),contentType:types[url.pathname.split('.').pop()] || 'application/octet-stream'});
  });
  const errors = new Set();
  page.on('pageerror', e => errors.add(e.message));
  page.on('response', r => {if(r.status() >= 400 && ['document','script','stylesheet','fetch'].includes(r.request().resourceType())) errors.add(r.url())});
  await page.goto(origin+'/model-studio.html');
  const urls = await page.locator('.ms-grid a').evaluateAll(a=>a.map(x=>x.href));
  if (urls.length < 28) throw Error('Missing studios');
  for(const url of urls) {
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(400);
    console.log(url.split('/').pop(),await page.locator('canvas:visible').count(), ...errors);
    if(errors.size) process.exitCode=1;
    errors.clear();
  }
} finally { await browser.close(); }
