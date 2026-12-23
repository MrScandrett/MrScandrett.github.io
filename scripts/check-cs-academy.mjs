import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';
const html = fs.readFileSync('steam-lessons.html','utf8');
const plan=JSON.parse(fs.readFileSync('data/compendium-plan.json','utf8')).volumes.flatMap(v=>v.modules).find(m=>m.id==='computer-science');
const registry=JSON.parse(fs.readFileSync('data/lessons.json','utf8')).lessons;
const doc=new JSDOM(html).window.document;
const shelf=doc.querySelector('#module-cs');
const stages=['cs-foundations','cs-programming','cs-data','cs-algorithms','cs-simulation','cs-office','cs-history'];
const tiles=[...shelf.querySelectorAll('a.tile')];
const urls=tiles.map(a=>a.getAttribute('href'));
assert.equal(urls.length,28);
assert.equal(new Set(urls).size,urls.length);
assert.deepEqual(urls,plan.units.flatMap(u=>u.lessons),'canonical lesson order');
assert.deepEqual([...shelf.querySelectorAll('[data-catalog-anchor]')].map(a=>a.id),stages);
assert.deepEqual([...shelf.querySelectorAll('a[data-catalog-jump]')].map(a=>a.hash.slice(1)),stages);
assert.equal(shelf.querySelectorAll('.cs-core-steps li').length,4);
for (const tile of tiles) {
  const url=tile.getAttribute('href');
  const lesson=registry.find(l=>l.url===url);
  assert.equal(lesson?.status,'live',url);
  assert.equal(tile.dataset.catalogGrade,lesson.grades[0].split('-')[0]+'-'+lesson.grades.at(-1).split('-').at(-1),url+' grade range');
}
for (const a of shelf.querySelectorAll('a[href]')) {
  const href=a.getAttribute('href');
  assert.ok(href.startsWith('#')?doc.getElementById(href.slice(1)):fs.existsSync(href),href);
}
// Exercise the actual catalog DOM grouping, jump navigation and search.
const start=html.indexOf('    // Turn each existing chapter/grade cluster into a semantic pathway.');
const end=html.indexOf('    // Prefer a relevant local image',start);
assert.ok(start>=0&&end>start);
const markup='<div id="catalog-browser"><button id="catalog-directory-button">Directory</button><div id="catalog-browser-actions"></div><button id="catalog-previous-button">Previous</button><button id="catalog-next-button">Next</button><span id="catalog-browser-status"></span></div><div id="catalog-module-directory"></div>'+shelf.outerHTML;
const {window:w}=new JSDOM(markup,{url:'https://classroom.example/steam-lessons.html#cs-data',runScripts:'outside-only',pretendToBeVisual:true});
w.scrollTo=()=>{};
w.performance.getEntriesByType=()=>[];
w.HTMLElement.prototype.getClientRects=function(){return this.closest('[hidden], .grade-hidden, .lesson-hidden, .shelf-miss')?[]:[{}];};
w.matchMedia=()=>({matches:true});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try {
  w.eval(html.slice(start,end));
  for(const script of ['assets/js/search-rank.js','assets/js/pages/steam-module-index.js','assets/js/pages/steam-module-browser.js']){
    w.eval(fs.readFileSync(script,'utf8'));
  }
  const d=w.document,active=d.querySelector('.catalog-active-module');
  assert.equal(active?.id,'module-cs');
  assert.equal(w.location.hash,'#cs-data');
  const chapters=[...active.querySelectorAll('.lesson-pathway')];
  assert.equal(chapters.length,stages.length);
  chapters.forEach((chapter,i)=>assert.deepEqual([...chapter.querySelectorAll('a.tile')].map(a=>a.getAttribute('href')),plan.units[i].lessons));
  const map=active.querySelector('.cs-core');
  const data=map.querySelector('[href="#cs-data"]');
  const algo=map.querySelector('[href="#cs-algorithms"]');
  const historyLength=w.history.length;
  algo.click();
  assert.equal(w.location.hash,'#cs-algorithms');
  assert.equal(w.history.length,historyLength);
  assert.equal(d.activeElement,d.querySelector('#cs-algorithms strong'));
  const search=active.querySelector('.shelf-find input');
  search.value='minimum spanning tree';
  search.dispatchEvent(new w.Event('input',{bubbles:true}));
  await delay(350);
  assert.equal(algo.getAttribute('aria-disabled'),'false');
  assert.equal(data.getAttribute('aria-disabled'),'true');
  data.click();
  assert.equal(w.location.hash,'#cs-algorithms');
  search.value='';
  search.dispatchEvent(new w.Event('input',{bubbles:true}));
  await delay(350);
  assert.equal(data.getAttribute('aria-disabled'),'false');
  // No grade-eligible data lessons -> no jump into an empty chapter.
  chapters[2].querySelectorAll('a.tile').forEach(t=>t.classList.add('grade-hidden'));
  await delay(180);
  assert.equal(data.getAttribute('aria-disabled'),'true');
} finally{w.close();}
console.log('CS academy: 28 canonical lessons, seven chapters, grade metadata, links, chapter navigation and search passed.');
