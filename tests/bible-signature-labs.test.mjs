import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {journeys, acts, cities, feasts, eras} from '../assets/js/bible-lab-data.mjs';

const read = path => fs.readFileSync(new URL('../'+path, import.meta.url),'utf8');
let sequence = 0;
async function mount(id, map = false) {
  const dom = new JSDOM('<main data-bible-lesson="'+id+'"><nav class="bpl-learning-flow"></nav></main>', {
    url: 'https://classroom.example/lessons/bible-studies/'+id+'.html', runScripts:'outside-only'
  });
  const {window} = dom;
  window.matchMedia = () => ({matches:false});
  Object.assign(globalThis,{window,document:window.document,Option:window.Option});
  if (map) {
    window.eval(read('assets/vendor/d3-geo-runtime.min.js'));
    Object.defineProperty(window.document,'currentScript',{configurable:true,value:{src:'https://classroom.example/assets/js/earth-engine.js'}});
    window.eval(read('assets/js/earth-engine.js'));
    window.eval(read('assets/geodata/world/world-data.js'));
  }
  await import('../assets/js/bible-signature-labs.mjs?test='+(++sequence));
  await Promise.resolve();
  return dom;
}
const pick = (d,label,index) => {
  const select=d.querySelector('select[aria-label="'+label+'"]');
  assert.ok(select,label);
  select.value=String(index);
  select.dispatchEvent(new d.defaultView.Event('change',{bubbles:true}));
};
const text = d => d.querySelector('#bible-signature-lab').textContent;
test('the routes use finite places and distinguish the prisoner voyage from three missionary journeys',()=>{
  assert.equal(journeys.length,4);
  assert.match(journeys[3].title,/Rome.*custody/);
  assert.equal(journeys[3].steps.at(-1).path.at(-1),'Rome');
  for (const route of [...journeys,acts]) {
    for (const name of [route.start,...route.steps.flatMap(s=>[...(s.from?[s.from]:[]),...s.path])]) {
      assert.ok(cities[name]?.length===2 && cities[name].every(Number.isFinite),name);
    }
  }
});
test('Paul map switches journey, zooms the active leg and selects the final Rome stop',async()=>{
  const dom=await mount('pauls-missionary-journeys',true);
  const d=dom.window.document;
  assert.ok(d.querySelector('.bible-lab-land').getAttribute('d').length>100);
  pick(d,'Journey',3);
  assert.match(text(d),/Fair Havens/);
  assert.equal(d.querySelector('select[aria-label="Travel leg"]').options.length,3);
  pick(d,'Travel leg',2);
  assert.match(d.querySelector('.bible-lab-detail h3').textContent,/Rome/);
  assert.equal(d.querySelectorAll('.bible-route-stops li').length,5);
  const overview = d.querySelector('.bible-lab-route.is-active').getAttribute('points');
  pick(d,'Map view',1);
  assert.notEqual(d.querySelector('.bible-lab-route.is-active').getAttribute('points'),overview);
  assert.equal(d.querySelectorAll('.bible-lab-route').length,1);
  assert.ok(d.querySelector('.bible-lab-land').getAttribute('d').length>100);
  dom.window.close();
});
test('Acts begins at Jerusalem and limits the growing network to visited stops',async()=>{
  const dom=await mount('acts-jerusalem-to-nations',true);
  const d=dom.window.document;
  assert.equal(d.querySelectorAll('.bible-route-stops li').length,1);
  assert.equal(d.querySelectorAll('.bible-lab-route').length,0);
  pick(d,'Story stop',acts.steps.length-1);
  assert.match(d.querySelector('.bible-lab-detail h3').textContent,/Rome/);
  assert.ok(d.querySelectorAll('.bible-lab-route').length>1);
  dom.window.close();
});
test('the comparative timeline keeps the two kingdom falls distinct and allows a new comparison',async()=>{
  const dom=await mount('kingdoms-prophets-exile');
  const d=dom.window.document;
  assert.match(d.querySelector('.bible-era-interval').textContent,/136 years.*Assyria.*Babylon/);
  pick(d,'Turning point',eras.length-1);
  assert.equal(d.querySelector('.bible-lab-output h3').textContent,eras.at(-1).title);
  pick(d,'Second moment',3);
  assert.match(d.querySelector('.bible-era-interval').textContent,/Choose different/);
  dom.window.close();
});
test('the calendar shows all seven feast entries, correct month counts, and keyboard focus survives a choice',async()=>{
  const dom=await mount('feasts-of-israel');
  const d=dom.window.document;
  assert.equal(d.querySelectorAll('.bible-calendar-events button').length,feasts.length);
  assert.deepEqual([...d.querySelectorAll('.bible-calendar-count')].map(e=>e.textContent),['3','1','3']);
  d.querySelector('[data-feast-index="5"]').click();
  assert.match(d.querySelector('.bible-lab-detail h3').textContent,/Day of Atonement/);
  assert.equal(d.activeElement.dataset.feastIndex,'5');
  assert.equal(d.querySelector('.bible-calendar-center').textContent,'Tishrei');
  dom.window.close();
});
test('parable story ending remains hidden until prediction then updates on a new prediction',async()=>{
  const oldFetch=globalThis.fetch;
  globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(url,'utf8'))});
  let dom;
  try{
    dom=await mount('jesus-parables-lab');
    const d=dom.window.document;
    assert.match(d.querySelector('.bible-parable-ending').textContent,/Predict/);
    const choices=d.querySelectorAll('.bible-lab-prediction input');
    choices[1].click();
    const reveal=d.querySelector('.bible-lab-prediction button');
    assert.equal(reveal.disabled,false);
    reveal.click();
    assert.match(d.querySelector('.bible-parable-ending').textContent,/Samaritan/);
    assert.ok(d.querySelector('figure[data-zoomable] img'));
    choices[0].click();
    assert.match(d.querySelector('.bible-parable-ending').textContent,/Predict/);
    pick(d,'Parable',2);
    d.querySelector('.bible-lab-prediction input').click();
    d.querySelector('.bible-lab-prediction button').click();
    assert.equal(d.querySelectorAll('.bible-wage-coin').length,2);
    await new Promise(r=>setTimeout(r,10));
  }finally{globalThis.fetch=oldFetch;dom?.window.close();}
});
