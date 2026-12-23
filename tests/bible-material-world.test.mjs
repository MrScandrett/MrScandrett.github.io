import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {objects,exhibits,scenes,sceneLessons} from '../assets/js/bible-material-world-data.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
let count=0;
async function mount(id) {
  const dom=new JSDOM('<main data-bible-lesson="'+id+'"><nav class="bpl-learning-flow"></nav><section id="bible-signature-lab"></section></main>',{url:'https://classroom.example/lessons/bible-studies/'+id+'.html'});
  const {window}=dom;
  // Do not allocate WebGL in jsdom; interactive plan and rendering controls are
  // separately checked in a real browser. Defer the lazy model loader.
  class Observer {observe(){} disconnect(){}}
  Object.assign(globalThis,{window,document:window.document,Option:window.Option,IntersectionObserver:Observer});
  await import('../assets/js/bible-material-world.mjs?test='+ ++count);
  return dom;
}
const pick=(d,label,i)=>{const control=d.querySelector('select[aria-label="'+label+'"]');control.value=String(i);control.dispatchEvent(new d.defaultView.Event('change',{bubbles:true}));};
test('all installed material-world modules refer to known lessons and licensed local photos',()=>{
  const all={...exhibits,...sceneLessons};
  assert.equal(Object.keys(all).length,13);
  for (const id of Object.keys(all)){
    const html=read('lessons/bible-studies/'+id+'.html');
    assert.match(html,/bible-material-world\.mjs/);
    assert.match(html,/bible-material-world\.css/);
    assert.match(html,/photo-lightbox\.js/);
  }
  for(const [key,v] of Object.entries(objects)){
    assert.ok(fs.existsSync(new URL('../assets/images/lessons/bible-pathway/'+v.photo.file,import.meta.url)),key);
    assert.ok(v.photo.credit&&v.photo.license&&v.photo.url&&v.photo.alt&&v.ref&&v.limit);
    assert.ok(v.options[v.answer]);
  }
  for(const list of Object.values(exhibits))for(const item of list)assert.ok(objects[item]);
  for(const scene of Object.values(scenes)){
    assert.equal(scene.stations.length,5);
    for(const station of scene.stations)assert.ok(station.target.every(Number.isFinite)&&station.distance>0&&station.ref);
  }
});
test('artifact lab checks interpretations, tracks coverage and supports photo enlargement',async()=>{
  const dom=await mount('world-of-the-bible'),d=dom.window.document;
  const lab=d.querySelector('#bible-artifact-lab');
  assert.ok(lab);
  assert.ok(lab.querySelector('figure[data-zoomable] img'));
  assert.match(lab.querySelector('.bmw-kind').textContent,/Site photograph/);
  let check=lab.querySelector('.bmw-question button');
  assert.equal(check.disabled,true);
  lab.querySelector('.bmw-choice input').click();
  check.click();
  assert.match(lab.querySelector('.bmw-feedback').textContent,/Reconsider.*Best-supported/);
  assert.match(lab.querySelector('.bmw-coverage').textContent,/1 of 4/);
  pick(d,'Artifact',3);
  assert.match(lab.querySelector('.bmw-kind').textContent,/replica/);
  assert.equal(lab.querySelector('.bmw-question button').disabled,true);
  lab.querySelectorAll('.bmw-choice input')[1].click();
  lab.querySelector('.bmw-question button').click();
  assert.match(lab.querySelector('.bmw-feedback').textContent,/Evidence-supported/);
  assert.match(lab.querySelector('.bmw-coverage').textContent,/2 of 4/);
  assert.ok(lab.querySelectorAll('figcaption a').length===2);
  dom.window.close();
});
test('temple environment includes accurate plan dimensions and guided inspection without WebGL',async()=>{
  const dom=await mount('temple-and-gods-presence'),d=dom.window.document;
  const lab=d.querySelector('#bible-material-world');
  assert.ok(lab&&d.querySelector('#bible-artifact-lab'));
  const plan=lab.querySelector('.bmw-model-fallback');
  assert.equal(plan.hidden,true);
  lab.querySelector('.bmw-model-toolbar button:last-child').click();
  assert.equal(plan.hidden,false);
  assert.match(plan.textContent,/60 × 20 cubits/);
  assert.match(plan.textContent,/Inner room20 × 20Main hall40 × 20/);
  pick(d,'Inspect',3);
  assert.match(lab.querySelector('.bmw-model-detail h3').textContent,/Inner room/);
  assert.match(lab.querySelector('.bmw-model-detail').textContent,/20 cubits/);
  assert.equal(d.querySelector('.bmw-canvas').hidden,true);
  assert.equal(d.querySelector('.bmw-tools').hidden,true);
  assert.match(lab.querySelector('.bmw-model-note').textContent,/not an excavation/);
  dom.window.close();
});
test('Galilean house inspection guides read roof and lamp passages and keeps all plan zones visible',async()=>{
  const dom=await mount('world-of-jesus'),d=dom.window.document;
  const lab=d.querySelector('#bible-material-world');
  lab.querySelector('.bmw-model-toolbar button:last-child').click();
  pick(d,'Inspect',1);
  assert.match(lab.querySelector('.bmw-model-detail').textContent,/Mark 2:1–12/);
  pick(d,'Inspect',3);
  assert.match(lab.querySelector('.bmw-model-detail').textContent,/Luke 15:8–10/);
  assert.equal(lab.querySelectorAll('.bmw-house-rooms .bmw-room').length,4);
  assert.match(lab.querySelector('.bmw-model-note').textContent,/illustrative composite/);
  dom.window.close();
});
