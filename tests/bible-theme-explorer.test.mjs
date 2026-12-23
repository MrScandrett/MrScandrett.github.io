import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {JSDOM} from 'jsdom';
import {themes,connections,lessonThreads,relationshipTypes} from '../assets/js/bible-theme-data.mjs';

const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const sandbox={window:{}};
vm.runInNewContext(read('assets/js/bible-pathway-data.js'),sandbox);
const pathway=sandbox.window.BiblePathway;
let sequence=0;
const hub='bible-foundations-pathway.html';
const markup='<main><details id="bfp-themes-resource"><summary>Themes</summary><section id="bfp-theme-explorer" class="bte"></section></details></main>';
async function mount(filename,body,urlSuffix=''){
  const dom=new JSDOM(body,{url:'https://classroom.example/lessons/bible-studies/'+filename+urlSuffix});
  const {window}=dom;
  window.BiblePathway=pathway;
  Object.assign(globalThis,{window,document:window.document,location:window.location,Option:window.Option,requestAnimationFrame:cb=>{ /* deterministic DOM tests do not scroll */ }});
  const originalFetch=globalThis.fetch;
  const requested=[];
  globalThis.fetch=async url=>{requested.push(String(url));return {ok:true,json:async()=>JSON.parse(fs.readFileSync(url,'utf8'))}};
  try{
    await import('../assets/js/bible-theme-explorer.mjs?test='+ ++sequence);
    await new Promise(r=>setTimeout(r,10));
  }finally{ /* event handlers still need the mocked fetch until cleanup */ }
  return {dom,requested,cleanup(){globalThis.fetch=originalFetch;dom.window.close();}};
}
const pick=(d,name,value)=>{const select=d.querySelector('select[aria-label="'+name+'"]');assert.ok(select,name);select.value=value;select.dispatchEvent(new d.defaultView.Event('change',{bubbles:true}));};
const sleep=()=>new Promise(r=>setTimeout(r,10));
const clickText=(d,label)=>{const b=[...d.querySelectorAll('button')].find(x=>x.textContent===label);assert.ok(b,label);b.click();};
test('all published lessons have valid, specific theme anchors and all 91 passage ranges exist locally',()=>{
  const expected=new Set(pathway.lessons.map(l=>l.id));
  assert.equal(Object.keys(lessonThreads).length,expected.size);
  assert.deepEqual(new Set(Object.keys(lessonThreads)),expected);
  for(const [id,entries] of Object.entries(lessonThreads)){
    assert.ok(entries.length>=1,id);
    for(const [theme,stop,target] of entries){
      assert.ok(themes[theme]?.stops.some(s=>s.id===stop),id+' '+theme+':'+stop);
      if(target){assert.ok(themes[theme]?.stops.some(s=>s.id===target));assert.notEqual(stop,target);}
    }
  }
  const books=new Map(),validate=p=>{
    const [book,ch,first,last]=p;
    if(!books.has(book))books.set(book,JSON.parse(read('assets/data/bible/bsb/'+book+'.json')));
    const v=books.get(book)[ch-1]?.slice(first-1,last);
    assert.equal(v?.length,last-first+1,p.join(':'));
    assert.ok(v.every(s=>typeof s==='string'&&s.trim()),p.join(':'));
  };
  assert.equal(Object.keys(themes).length,9);
  for(const [id,t] of Object.entries(themes)){
    assert.equal(new Set(t.stops.map(s=>s.id)).size,t.stops.length);
    for(const s of t.stops){validate(s.passage);assert.ok(expected.has(s.lesson));if(id==='covenant')assert.ok(s.covenant?.sign&&s.covenant?.recipient);}
  }
  assert.equal(new Set(connections.map(c=>c.id)).size,connections.length);
  for(const c of connections){
    validate(c.earlier);validate(c.later);assert.ok(relationshipTypes[c.type]&&c.model&&c.limit&&c.contextA&&c.contextB);
    for(const id of c.lessons)assert.ok(expected.has(id),id);
  }
  assert.match(read('lessons/bible-studies/'+hub),/id="bfp-theme-explorer"/);
  assert.match(read('assets/js/bible-quicklink.js'),/bible-theme-explorer\.mjs/);
});
test('collapsed hub does not fetch Scripture before opening; opening creates the covenant comparison',async()=>{
  const x=await mount(hub,markup);
  try{
    const d=x.dom.window.document,resource=d.querySelector('details');
    assert.equal(x.requested.length,0);
    resource.open=true;resource.dispatchEvent(new x.dom.window.Event('toggle'));
    await sleep();
    assert.equal(d.querySelectorAll('.bte-node').length,themes.covenant.stops.length);
    assert.equal(d.querySelectorAll('.bte-passage').length,2);
    assert.equal(d.querySelectorAll('.bte-covenant-row').length,5);
    assert.equal(d.querySelector('select[aria-label="Passage A"]').value,'jeremiah');
    assert.equal(d.querySelector('select[aria-label="Passage B"]').value,'hebrews');
    assert.match(d.querySelector('.bte-covenant-table').textContent,/Israel and.*Judah/);
    assert.ok(d.querySelectorAll('.bte-verse').length>=12);
  }finally{x.cleanup();}
});
test('deep-linked timeline opens resource, reads two passages, marks evidence, swaps and changes themes',async()=>{
  const x=await mount(hub,markup,'?theme=presence&from=temple&to=city#bfp-theme-explorer');
  try{
    const d=x.dom.window.document;
    assert.equal(d.querySelector('details').open,true);
    assert.equal(d.querySelector('select[aria-label="Theme"]').value,'presence');
    assert.equal(d.querySelector('select[aria-label="Passage A"]').value,'temple');
    assert.equal(d.querySelector('select[aria-label="Passage B"]').value,'city');
    assert.equal(d.querySelectorAll('.bte-node[aria-pressed=true]').length,2);
    const verse=d.querySelector('.bte-verse-number');verse.click();
    assert.equal(verse.getAttribute('aria-pressed'),'true');
    assert.match(d.querySelector('.bte-verse-evidence').textContent,/Marked verses: 27/);
    clickText(d,'⇄ Swap');
    assert.equal(d.querySelector('select[aria-label="Passage A"]').value,'city');
    assert.equal(d.querySelector('select[aria-label="Passage B"]').value,'temple');
    d.querySelector('[data-stop="eden"]').click();
    assert.equal(d.querySelector('select[aria-label="Passage B"]').value,'eden');
    pick(d,'Passage A','eden'); // Same selection swaps rather than comparing a passage to itself.
    assert.equal(d.querySelector('select[aria-label="Passage B"]').value,'city');
    pick(d,'Theme','mission');
    await sleep();
    assert.equal(d.querySelectorAll('.bte-node').length,themes.mission.stops.length);
    assert.match(d.querySelector('.bte-insight').textContent,/Explicit citation.*context|Explicit citation.*erase/s);
    assert.ok(d.querySelector('.bte-insight a').href.includes('pair=light-nations'));
    assert.equal(d.querySelectorAll('.bte-covenant-table').length,0);
  }finally{x.cleanup();}
});
test('prophecy deep link supports reading classification, filtering, navigation and state across modes',async()=>{
  const x=await mount(hub,markup,'?pair=out-of-egypt#bfp-theme-explorer');
  try{
    const d=x.dom.window.document;
    assert.equal(d.querySelector('details').open,true);
    assert.equal(d.querySelector('select[aria-label="Study pair"]').value,'out-of-egypt');
    assert.match(d.querySelector('.bte-passage:nth-child(1)').textContent,/Hosea 11:1–4/);
    assert.equal(d.querySelector('.bte-answer').hidden,true);
    clickText(d,'Typological reuse');
    assert.equal(d.querySelector('.bte-answer').hidden,false);
    assert.match(d.querySelector('.bte-answer').textContent,/Strong reading.*Typological reuse.*retrospective/s);
    clickText(d,'Thematic timeline');
    assert.ok(d.querySelector('select[aria-label="Theme"]'));
    clickText(d,'Prophecy & connections');
    assert.equal(d.querySelector('select[aria-label="Study pair"]').value,'out-of-egypt');
    assert.equal(d.querySelector('.bte-answer').hidden,false);
    pick(d,'Connection type','echo');
    assert.equal(d.querySelector('select[aria-label="Study pair"]').value,'son-of-man');
    assert.equal(d.querySelector('.bte-answer').hidden,true);
    clickText(d,'Read the model explanation');
    assert.match(d.querySelector('.bte-answer').textContent,/Psalm 110/);
  }finally{x.cleanup();}
});
test('published lesson links open exact comparisons, including recently added Nativity and Lord’s Prayer pages',async()=>{
  for(const id of ['jeremiah','birth-of-jesus-nativity','good-samaritan','lords-prayer','how-the-bible-reached-us','feasts-of-israel','lamentations','psalms']){
    const x=await mount(id+'.html','<main><nav class="bpl-learning-flow"></nav><section id="scripture-workshop"></section><nav class="bpn"></nav></main>');
    try{
      const d=x.dom.window.document,section=d.querySelector('#bible-theme-threads');
      assert.ok(section,id);
      assert.equal(section.previousElementSibling.id,'scripture-workshop');
      assert.equal(section.querySelectorAll('.bte-thread').length,lessonThreads[id].length);
      const comparisons=new Set();
      for(const a of section.querySelectorAll('.bte-thread')){
        const url=new URL(a.href);assert.equal(url.hash,'#bfp-theme-explorer');assert.ok(themes[url.searchParams.get('theme')].stops.some(s=>s.id===url.searchParams.get('from')));assert.notEqual(url.searchParams.get('from'),url.searchParams.get('to'));
        const key=url.searchParams.get('theme')+':'+[url.searchParams.get('from'),url.searchParams.get('to')].sort().join(':');assert.ok(!comparisons.has(key),id+' duplicate '+key);comparisons.add(key);
      }
      assert.ok(d.querySelector('.bpl-learning-flow a[href="#bible-theme-threads"]'));
      assert.equal(x.requested.length,0);
    }finally{x.cleanup();}
  }
});
