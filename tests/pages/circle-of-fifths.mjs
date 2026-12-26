import {chromium} from 'playwright';
import {findChromium} from '../../lib/find-chromium.mjs';
import assert from 'node:assert/strict';
const SITE = process.env.SITE_URL || 'http://127.0.0.1:8080';
const browser=await chromium.launch({executablePath:findChromium(),headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1050}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
// Start serve-local.js first; pass its origin to use a different port.
await page.goto((process.argv[2] || SITE)+'/lessons/music/theory/circle-of-fifths.html');
await page.locator('#diagram-summary').waitFor({state:'attached'});
await page.locator('#tap-sound').uncheck();
const result=await page.evaluate(()=>{
 const pitch=n=>({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[n[0]]+(n.includes('♯')?1:n.includes('♭')?-1:0)+12)%12;
 let checked=0;
 for(let key=0;key<13;key++){
  if(key===12)document.querySelector('#switch-spelling').click();
  else document.querySelectorAll('.wheel-tonic')[key===12?6:key===6?11:key===11?6:key].dispatchEvent(new MouseEvent('click',{bubbles:true}));
  for(let d=0;d<7;d++){
   const select=document.querySelector('#diagram-chord');select.value=d;select.dispatchEvent(new Event('change'));
   const summary=document.querySelector('#diagram-summary').textContent;
   const expected=summary.split(' · ').at(-1).split(' – ').map(pitch).sort((a,b)=>a-b);
   const text=document.querySelector('#guitar-frets').textContent.split(': ')[1].split('. ')[0];
   const frets=text.split(' · ').map(f=>f==='×'?-1:Number(f));
   const got=[...new Set(frets.flatMap((f,i)=>f<0?[]:[([40,45,50,55,59,64][i]+f)%12]))].sort((a,b)=>a-b);
   if(JSON.stringify(got)!==JSON.stringify(expected))throw new Error(summary+' guitar mismatch '+text);
   const labels=[...document.querySelectorAll('#chord-piano text')].filter(t=>!['R','3','5'].includes(t.textContent)).map(t=>pitch(t.textContent)).sort((a,b)=>a-b);
   if(JSON.stringify(labels)!==JSON.stringify(expected))throw new Error(summary+' piano mismatch');
   for(const dot of document.querySelectorAll('#chord-guitar circle'))if(+dot.getAttribute('cy')>194)throw new Error('Off-grid fret');
   checked++;
  }
 }
 return checked;
});
assert.equal(result,91);
// The three steps share the space beside the wheel; only the open one is shown.
assert.equal(await page.locator('.stage-panel:visible').count(),1);
await page.locator('#tab-read').press('ArrowRight');
assert.equal(await page.locator('#tab-hear').getAttribute('aria-selected'),'true');
await page.locator('#hear-guitar-chord').click();
await page.waitForFunction(()=>document.querySelector('#audio-status').textContent.startsWith('Playing:'));
await page.locator('#stop-audio').click();
await page.locator('#hear-piano-chord').click();
await page.waitForFunction(()=>document.querySelector('#audio-status').textContent.startsWith('Playing:'));
await page.locator('#stop-audio').click();
await page.locator('#progression').selectOption('home');
await page.locator('#fifths-tempo').fill('160');
await page.locator('#play-progression').click();
await page.waitForFunction(()=>document.querySelector('#diagram-chord').value==='3');
await page.locator('#stop-audio').click();
await page.locator('#chord-path button').nth(2).click();
assert.equal(await page.locator('#diagram-chord').inputValue(),'4');
await page.locator('#stop-audio').click();
await page.setViewportSize({width:390,height:844});
assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
const cell=name=>page.locator('#fifths-circle').getByRole('button',{name,exact:true});
async function tap(name){
 // Centre the wheel: the header and sound bar are sticky, so a cell at the edge of the screen can sit under them.
 await page.locator('#fifths-circle').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
 const bounds=await cell(name).locator('text').first().boundingBox();
 await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
 assert.equal(await page.locator('#key-detail h2').textContent(),name);
}
await tap('A minor');
await page.locator('#toggle-modes').click();
assert.equal(await page.locator('.wheel-cell').count(),84);
assert(await page.locator('#mode-inspector').isVisible());
for(const name of ['C Ionian','D Dorian','E Phrygian','F Lydian','G Mixolydian','A Aeolian','B Locrian'])await tap(name);
await cell('B Locrian').press('ArrowRight');
assert.equal(await page.locator('#mode-name').textContent(),'F♯ Locrian');
await page.locator('#toggle-modes').click();
assert.equal(await page.locator('.wheel-cell').count(),24);
// On a phone the key's details follow the wheel, before the steps.
const top=async sel=>(await page.locator(sel).boundingBox()).y;
assert(await top('#fifths-circle')<await top('#key-detail')&&await top('#key-detail')<await top('.stage-tabs'));
// Each prompt opens the step that shows its result, and the sound bar stays on screen.
await page.locator('#discover-home').click();
assert(await page.locator('#stage-hear').isVisible());
await page.locator('#stop-audio').click();
await page.locator('#discover-minor').click();
assert(await page.locator('#stage-read').isVisible());
await page.waitForTimeout(700);
const bar=await page.locator('.fifths-transport').boundingBox();
assert(bar.y>0&&bar.y+bar.height<=844);
assert.deepEqual(errors,[]);
console.log('PASS: 91 key/chord combinations, exact guitar pitches, piano tones, fret bounds, instrument playback, progression sync, lesson steps, sound bar, and mobile layout.');
await browser.close();
