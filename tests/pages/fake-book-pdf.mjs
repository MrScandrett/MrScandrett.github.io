import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const SITE = process.env.SITE_URL || 'http://127.0.0.1:8080';
// Minimal original three-page PDF: a contents page and two numbered song pages.
const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 5 0 R 7 0 R] /Count 3 >>'];
for(let i=0;i<3;i++) {
 const stream=`BT /F1 20 Tf 70 700 Td (${['Contents: Test Song ... 1','Test Song - printed page 1','Second song - printed page 2'][i]}) Tj ET`;
 objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 9 0 R >> >> /Contents ${4+i*2} 0 R >>`,`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
}
objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
let data='%PDF-1.4\n', offsets=[0]; objects.forEach((o,i)=>{offsets.push(data.length);data+=`${i+1} 0 obj\n${o}\nendobj\n`;});
const xref=data.length; data+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
fs.writeFileSync('/tmp/fake-book-test.pdf',data);
let server;
if (process.env.FAKE_BOOK_TEST_START_SERVER) {
  const url = new URL(process.env.FAKE_BOOK_TEST_URL || SITE);
  server = spawn(process.execPath, [fileURLToPath(new URL('../../serve-local.js', import.meta.url))], { env: { ...process.env, PORT: url.port, HOST: url.hostname }, stdio: ['ignore', 'pipe', 'pipe'] });
  process.on('exit', () => server.kill());
  await new Promise((resolve, reject) => { server.stdout.on('data', b => { if (b.toString().includes('Local server running')) resolve(); }); server.on('error', reject); server.on('exit', code => reject(new Error('Test server exited: ' + code))); });
}
const browser=await chromium.launch({executablePath:findChromium(),headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}), errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{ if (m.type()==='warning' || m.type()==='error') console.log(m.type(), m.text()); });
await page.goto((process.env.FAKE_BOOK_TEST_URL || SITE) + '/lessons/music/theory/fake-book.html');
await page.waitForSelector('#fakebook.is-ready');
await page.locator('[data-pdf-desk] summary').first().click();
await page.locator('[data-pdf-file]').setInputFiles('/tmp/fake-book-test.pdf');
await page.waitForFunction(()=>document.querySelector('[data-pdf-status]').textContent.includes('3 pages'));
await page.locator('[data-pdf-page]').fill('2'); await page.locator('[data-pdf-page]').dispatchEvent('change');

await page.locator('.fb-pdf-source details summary').first().click();
await page.locator('[data-pdf-anchor]').click();
await page.locator('[data-pdf-toc]').fill('Test Song ... 1\nSecond song ... 2'); await page.locator('[data-pdf-index]').click();
assert.match(await page.locator('[data-pdf-songs]').textContent(),/PDF 2/);
await page.locator('[data-pdf-songs] button').first().click();
await page.locator('[data-pdf-notes]').fill('rh ');
await page.locator('[data-pdf-duration]').selectOption('h');
await page.locator('[data-pdf-rest]').click();
assert.match(await page.locator('[data-pdf-beats]').textContent(),/rhythm fits/);
await page.locator('[data-pdf-notes]').fill('');
await page.locator('[data-pdf-note]').click();
assert.match(await page.locator('[data-pdf-notes]').inputValue(),/C4h/);
await page.locator('[data-pdf-notes]').fill('C4q D4q E4h'); await page.locator('[data-pdf-chords]').fill('Dm7:2 G7:2');
await page.locator('[data-pdf-source-note]').fill('Practice fixture; check source corrections.');
await page.locator('[data-pdf-bar-section]').fill('A');

await page.locator('[data-coach-x]').fill('5');
await page.locator('[data-coach-y]').fill('8');
await page.locator('[data-coach-w]').fill('60');
await page.locator('[data-coach-h]').fill('15');
await page.locator('[data-coach-bounds]').click();
assert.equal(await page.locator('[data-coach-overlay] [data-measure="0"]').count(), 1);
assert.equal(await page.locator('[data-coach-overlay] [data-measure="0"] .fb-coach-handle').count(), 4);

await page.locator('[data-coach-top]').fill('25');
await page.locator('[data-coach-bottom]').fill('65');
await page.locator('[data-coach-calibrate]').click();
assert.match(await page.locator('[data-coach-status]').textContent(), /Staff calibration saved/);

await page.locator('[data-pdf-duration]').selectOption('h');
const cropBox = await page.locator('[data-coach-crop]').boundingBox();
assert.ok(cropBox && cropBox.width > 10 && cropBox.height > 10);
await page.mouse.click(cropBox.x + cropBox.width * 0.5, cropBox.y + cropBox.height * 0.65);
assert.match(await page.locator('[data-coach-status]').textContent(), /Added/);

await page.locator('[data-pdf-notes]').fill('C4q D4q E4h');
assert.equal(await page.locator('[data-coach-notes] button').count(), 3);
await page.locator('[data-coach-notes] button').first().click();
assert.equal(await page.locator('[data-coach-token]').inputValue(), 'C4q');

await page.locator('[data-coach-review]').click();
assert.match(await page.locator('[data-coach-status]').textContent(), /Reviewed example saved/);
assert.match(await page.locator('[data-coach-count]').textContent(), /1 reviewed examples/);
assert.ok(await page.locator('[data-coach-overlay] rect.is-reviewed').count() >= 1);

await page.locator('[data-pdf-load]').click();
assert.deepEqual(await page.evaluate(()=>FakeBook.state().tune.raw.sectionsByBar),{'1':'A'});
assert.match(await page.locator('[data-pdf-editor-status]').textContent(),/Saved to/);
assert.equal(await page.evaluate(()=>FakeBook.state().tune.raw.title),'Test Song');
await page.locator('[data-fb-play]').click();
await page.waitForFunction(()=>FakeBook.state().playing);
await page.locator('[data-fb-play]').click();
assert.equal(await page.evaluate(()=>FakeBook.state().playing),false);

await page.locator('[data-pdf-copy-bar]').click();
await page.locator('[data-coach-x]').fill('5');
await page.locator('[data-coach-y]').fill('8');
await page.locator('[data-coach-w]').fill('60');
await page.locator('[data-coach-h]').fill('15');
await page.locator('[data-coach-bounds]').click();
await page.locator('[data-coach-match]').click();
assert.match(await page.locator('[data-coach-proposal-label]').textContent(), /Reviewed example/);
await page.locator('[data-coach-accept]').click();
assert.match(await page.locator('[data-coach-status]').textContent(), /Suggestion applied/);
assert.equal(await page.locator('[data-pdf-notes]').inputValue(), 'C4q D4q E4h');

await page.locator('[data-pdf-load]').click();
assert.equal(await page.evaluate(()=>FakeBook.state().tune.raw.bars),2);
assert.equal(await page.evaluate(async()=>(await FakeBook.savedImports()).filter(t=>t.title==='Test Song').length),1);
await page.locator('[data-pdf-delete-bar]').click();
await page.locator('[data-pdf-notes]').fill('C4q'); await page.locator('[data-pdf-load]').click();
assert.match(await page.locator('[data-pdf-editor-status]').textContent(),/needs 4/);
await page.locator('[data-pdf-notes]').fill('C4q D4q E4h'); await page.locator('[data-pdf-load]').click();
await page.locator('[data-pdf-page]').fill('1'); await page.locator('[data-pdf-page]').dispatchEvent('change');
await page.locator('[data-pdf-extract]').click(); await page.waitForFunction(()=>document.querySelector('[data-pdf-status]').textContent.includes('Text extracted'));
assert.match(await page.locator('[data-pdf-toc]').inputValue(),/Test Song/);
await page.locator('[data-pdf-zoom]').selectOption('2');
await page.waitForTimeout(400);
await page.locator('[data-pdf-desk]').screenshot({path:'/tmp/fake-book-pdf-desktop.png'});
await page.locator('.fb-pdf-editor details summary').last().click();
const downloadPromise=page.waitForEvent('download');
await page.locator('[data-pdf-export]').click();
const download=await downloadPromise; await download.saveAs('/tmp/fake-book-workspace.json');
await page.locator('[data-pdf-restore]').setInputFiles('/tmp/fake-book-workspace.json');
await page.waitForFunction(()=>document.querySelector('[data-pdf-status]').textContent.includes('Workspace restored'));
await page.reload(); await page.waitForSelector('#fakebook.is-ready');
await page.locator('[data-pdf-desk] summary').first().click(); await page.locator('[data-pdf-resume]').click();
await page.waitForFunction(()=>document.querySelector('[data-pdf-status]').textContent.includes('3 pages'));

await page.locator('[data-pdf-drafts]').selectOption({label:'Test Song'});
assert.equal(await page.locator('[data-pdf-notes]').inputValue(),'C4q D4q E4h');
await page.setViewportSize({width:390,height:844}); await page.waitForTimeout(500);
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
await page.locator('[data-pdf-page]').scrollIntoViewIfNeeded();
await page.waitForTimeout(300);
await page.screenshot({path:'/tmp/fake-book-pdf-mobile.png'});
const ink=await page.locator('[data-pdf-canvas]').evaluate(c=>{const a=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;let dark=0;for(let i=0;i<a.length;i+=4)if(a[i]<100&&a[i+1]<100&&a[i+2]<100)dark++;return dark;}); assert.ok(ink>50,'PDF contains rendered ink');
await page.setViewportSize({width:1440,height:1000});
await page.locator('[data-pdf-page]').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
await page.screenshot({path:'/tmp/fake-book-pdf-desktop.png'});
if (process.argv[2]) {
  await page.locator('[data-pdf-file]').setInputFiles(process.argv[2]);
  await page.waitForFunction(()=>document.querySelector('[data-pdf-status]').textContent.includes('512 pages')).catch(async e => { console.error(await page.locator('[data-pdf-status]').textContent()); throw e; });
  assert.equal(await page.locator('[data-pdf-template]').isVisible(),true);
  await page.locator('[data-pdf-template-apply]').click();
  assert.equal(await page.locator('[data-pdf-page]').inputValue(),'14');
  await page.locator('[data-pdf-songs] button').filter({hasText:'A Family Joy'}).click();
  assert.equal(await page.locator('[data-pdf-page]').inputValue(),'17');
  await page.locator('[data-pdf-song-next]').click();
  assert.equal(await page.locator('[data-pdf-page]').inputValue(),'18');
  await page.locator('[data-pdf-section]').selectOption('additions');
  await page.locator('[data-pdf-songs] button').filter({hasText:'Alfie'}).click();
  assert.equal(await page.locator('[data-pdf-page]').inputValue(),'498');
  await page.locator('[data-pdf-songs] button').filter({hasText:'Valse Hot'}).click();
  assert.equal(await page.locator('[data-pdf-page]').inputValue(),'510');
  await page.locator('[data-pdf-section]').selectOption('main');
  await page.locator('[data-pdf-songs] button').filter({hasText:'A Fine Romance'}).click();
  assert.equal(await page.locator('[data-pdf-page]').inputValue(),'16');
  await page.locator('[data-pdf-focus]').click(); assert.equal(await page.locator('[data-pdf-focus-close]').isVisible(),true);
  await page.waitForTimeout(250);
  await page.waitForFunction(()=>document.querySelector('[data-pdf-canvas]').dataset.renderedPage==='16');
  await page.locator('.fb-pdf-editor details summary').last().click(); await page.locator('[data-pdf-restore]').focus(); await page.keyboard.press('Tab'); assert.equal(await page.locator('[data-pdf-focus-close]').evaluate(b=>b===document.activeElement),true);
  await page.locator('.fb-pdf-editor').evaluate(e=>e.scrollTop=350);
  assert.ok(await page.locator('[data-pdf-canvas]').evaluate(c=>{const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let ink=0;for(let i=0;i<a.length;i+=4)if(a[i]<100&&a[i+1]<100&&a[i+2]<100)ink++;return ink;})>500);
  await page.screenshot({path:'/tmp/fake-book-realbook-desktop.png'});
  await page.setViewportSize({width:390,height:844}); await page.waitForTimeout(400); await page.waitForFunction(()=>document.querySelector('[data-pdf-canvas]').dataset.renderedPage==='16');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.screenshot({path:'/tmp/fake-book-realbook-mobile.png'}); await page.keyboard.press('Escape'); assert.equal(await page.locator('[data-pdf-focus-close]').isVisible(),false);
}
assert.deepEqual(errors,[]);
console.log(JSON.stringify({errors,canvas:await page.locator('[data-pdf-canvas]').evaluate(c=>({width:c.width,height:c.height})),persistedDraft:true}));
await browser.close(); if (server) server.kill();
