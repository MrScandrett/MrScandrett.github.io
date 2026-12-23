import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import '../assets/js/lessons/rocks-and-soil-core.js';

const { normalizeTexture, textureClass, weatheringStep } = globalThis.RocksSoilCore;
const read = relative => fs.readFileSync(new URL('../' + relative, import.meta.url), 'utf8');
const html = read('lessons/earth-science/rocks-and-soil.html');

test('USDA classes include all 12 and correctly handle reference mixtures', () => {
  const cases = [
    [90, 5, 5, 'Sand'], [80, 12, 8, 'Loamy Sand'],
    [65, 30, 5, 'Sandy Loam'], [40, 40, 20, 'Loam'],
    [35, 55, 10, 'Silt Loam'], [5, 90, 5, 'Silt'],
    [55, 20, 25, 'Sandy Clay Loam'], [30, 35, 35, 'Clay Loam'],
    [10, 55, 35, 'Silty Clay Loam'], [50, 10, 40, 'Sandy Clay'],
    [5, 50, 45, 'Silty Clay'], [20, 20, 60, 'Clay'],
    [49, 16, 35, 'Sandy Clay'], [52, 28, 20, 'Loam'],
    [0, 100, 0, 'Silt'], [100, 0, 0, 'Sand'], [0, 0, 100, 'Clay'],
    [85, 15, 0, 'Loamy Sand'], [70, 30, 0, 'Sandy Loam']
  ];
  for (const [a, b, c, expected] of cases) assert.equal(textureClass(a, b, c), expected, `${a}/${b}/${c}`);
  const classes = new Set();
  for (let a = 0; a <= 100; a++) for (let b = 0; b <= 100 - a; b++) {
    classes.add(textureClass(a, b, 100 - a - b));
  }
  assert.equal(classes.size, 12);
});

test('integer texture display preserves the sum for all slider values', () => {
  for (let n = 0; n <= 100; n++) {
    const mix = normalizeTexture([n, (100-n)*.37, (100-n)*.63]);
    assert.equal(mix.reduce((a,b) => a+b), 100);
    assert.ok(mix.every(v => Number.isInteger(v) && v >= 0));
  }
  assert.deepEqual(normalizeTexture([33.3, 33.3, 33.4]), [33, 33, 34]);
});

test('illustrative rock accounting conserves original material and stops at depletion', () => {
  for (const rock of ['granite','limestone','basalt','sandstone']) {
    for (const agent of ['freeze-thaw','acid-rain','oxidation','thermal','root']) {
      let state = { remaining:100, loose:0, dissolved:0, cycles:0 };
      for (let i = 0; i < 15; i++) {
        state = weatheringStep(state, rock, agent);
        assert.equal(state.remaining + state.loose + state.dissolved, 100);
        assert.ok(state.remaining >= 0);
      }
      assert.equal(state.remaining, 0);
      assert.deepEqual(weatheringStep(state, rock, agent), state);
      assert.equal(state.dissolved, rock === 'limestone' && agent === 'acid-rain' ? 100 : 0);
    }
  }
});

function mount() {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url:'https://classroom.example/lessons/earth-science/rocks-and-soil.html' });
  const w = dom.window;
  const noop = () => {};
  const ctx = new Proxy({}, { get: (target, key) => {
    if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop: noop });
    return target[key] ?? noop;
  } });
  w.HTMLCanvasElement.prototype.getContext = () => ctx;
  w.HTMLCanvasElement.prototype.getBoundingClientRect = function () {return {width:460,height:400,left:0,top:0};};
  let frame;
  w.SimKit = { frame: Object.assign((selector, cb) => { frame = cb; return 1; }, {cancel:noop}) };
  let timers = [];
  w.setTimeout = cb => { timers.push(cb); return timers.length; };
  w.clearTimeout = id => { timers[id-1] = noop; };
  w.IntersectionObserver = class { observe() {} disconnect() {} };
  for (const script of ['rocks-and-soil-core.js','rocks-and-soil-visuals.js','rocks-and-soil.js','rocks-and-soil-water.js','rock-specimens-data.js','rock-specimens-ui.js']) {
    w.eval(read('assets/js/lessons/' + script));
  }
  const el = id => w.document.getElementById(id);
  const set = (id, value, event='input') => {el(id).value=value;el(id).dispatchEvent(new w.Event(event,{bubbles:true}));};
  const flush = () => {const scheduled = timers;timers=[];scheduled.forEach(cb => cb());};
  return {dom,w,el,set,flush,frame:()=>frame()};
}

test('formation-to-field stations appear in order and every navigation target exists', () => {
  const {dom,w} = mount();
  try {
    const ids = [...w.document.querySelectorAll('.rs-section')].map(el => el.id);
    assert.deepEqual(ids,['specimens','weathering','horizons','texture','stokes','percolation','diagnostic','synthesis']);
    for(const a of w.document.querySelectorAll('.rs-page a[href^="#"]')) assert.ok(w.document.querySelector(a.getAttribute('href')));
    assert.ok(w.document.querySelector('figure[data-zoomable] img'));
    assert.ok(w.document.querySelector('figure[data-zoomable] figcaption'));
  } finally { dom.window.close(); }
});

test('all six stations retain their interactive controls; completed quiz can restart', () => {
  const {dom,w,el,set,flush,frame} = mount();
  try {
    set('rockSelect','limestone','change'); set('agentSelect','acid-rain','change');
    el('startWeatheringBtn').click(); frame();
    assert.equal(el('hudIntegrity').textContent,'68%');
    assert.equal(el('hudSoil').textContent,'32%');
    for(let i=0;i<3;i++) { el('startWeatheringBtn').click();frame(); }
    assert.equal(el('hudIntegrity').textContent,'0%');
    assert.ok(el('startWeatheringBtn').disabled);
    el('resetWeatheringBtn').click(); assert.equal(el('hudIntegrity').textContent,'100%');
    w.document.querySelector('[data-h="R"]').click(); assert.match(el('hDetailTitle').textContent,/Bedrock/);
    w.document.querySelector('[data-texture="20,20,60"]').click(); assert.equal(el('soilClassTitle').textContent,'Clay');
    set('sandSlider',33);
    const total = ['sandVal','siltVal','clayVal'].reduce((sum,id) => sum+parseInt(el(id).textContent),0);
    assert.equal(total,100);
    el('shakeJarBtn').click();flush();assert.equal(w.document.querySelector('.sample-jar').dataset.stage,'4');
    el('resetJarBtn').click();assert.equal(w.document.querySelector('.sample-jar').dataset.stage,'0');
    el('pourWaterBtn').click();flush();assert.match(el('drainStatus').textContent,/90 mL.*50 mL.*15 mL/);
    for (const ans of ['clay','sand','clay-loam','silt-loam']) {
      w.document.querySelector(`.quiz-opt[data-ans="${ans}"]`).click();
      el('nextSampleBtn').click();
    }
    assert.equal(el('quizScore').textContent,'Score: 0 / 4');
    assert.match(el('sampleName').textContent,/Sample #1/);
  } finally { dom.window.close(); }
});


test('local exhibits are zoomable, credited where needed, and material files exist', () => {
  const {dom,w} = mount();
  try {
    const figures = [...w.document.querySelectorAll('.rs-page figure')];
    assert.equal(figures.length, 7);
    for (const figure of figures) {
      assert.ok(figure.hasAttribute('data-zoomable'));
      assert.ok(figure.querySelector('figcaption')?.textContent.trim());
      const img = figure.querySelector('img');
      assert.ok(img.alt);
      const file = fileURLToPath(new URL(img.getAttribute('src'), new URL('../lessons/earth-science/rocks-and-soil.html', import.meta.url)));
      assert.ok(fs.existsSync(file));
      if (figure.matches('.rs-field-photo,.rs-hero-photo')) {
        assert.match(figure.querySelector('.rs-credit').textContent, /USGS.*Public domain/);
      }
    }
    const materialDir = fileURLToPath(new URL('../assets/images/lessons/rocks-and-soil/materials/', import.meta.url));
    const files = fs.readdirSync(materialDir).filter(f => f.endsWith('.webp'));
    assert.equal(files.length, 13);
    for (const file of files) {
      const bytes = fs.readFileSync(path.join(materialDir,file));
      assert.equal(bytes.subarray(0,4).toString(),'RIFF');
      assert.equal(bytes.subarray(8,12).toString(),'WEBP');
    }
  } finally { dom.window.close(); }
});

test('optional USDA photos load on demand and gracefully handle a failed photo', () => {
  const {dom,w,el} = mount();
  try {
    const details=el('rsProfilePhotos'), grid=el('rsProfilePhotoGrid');
    assert.equal(grid.childElementCount,0);
    details.open=true;
    details.dispatchEvent(new w.Event('toggle'));
    assert.equal(grid.childElementCount,2);
    const [a,b]=grid.querySelectorAll('img');
    assert.match(a.src,/upload.wikimedia.org/);
    assert.equal(a.closest('figure').hasAttribute('data-zoomable'),false);
    a.dispatchEvent(new w.Event('load'));
    assert.ok(a.closest('figure').hasAttribute('data-zoomable'));
    assert.equal(a.tabIndex,0);
    b.dispatchEvent(new w.Event('error'));
    assert.ok(b.hidden);
    assert.equal(b.closest('figure').querySelector('.rs-photo-unavailable').hidden,false);
    assert.equal(b.closest('figure').hasAttribute('data-zoomable'),false);
    details.dispatchEvent(new w.Event('toggle'));
    assert.equal(grid.childElementCount,2);
  } finally { dom.window.close(); }
});

test('specimen cabinet presents all rock and mineral models, with differentiated properties', () => {
  const {dom,w,el,set} = mount();
  try {
    const {specimens} = w.RockSpecimens;
    assert.equal(specimens.length,14);
    assert.equal(specimens.filter(s=>s.mohs).length,6);
    assert.deepEqual([...el('rsSpecimenSelect').options].map(o=>o.value),Array.from(specimens,s=>s.id));
    el('rsSpecimenNext').click(); assert.equal(el('rsSpecimenName').textContent,'Basalt');
    el('rsSpecimenPrev').click(); assert.equal(el('rsSpecimenName').textContent,'Granite');
    el('rsSpecimenPrev').click(); assert.equal(el('rsSpecimenName').textContent,'Hematite');
    for (const spec of specimens) {
      set('rsSpecimenSelect',spec.id,'change');
      assert.equal(el('rsSpecimenName').textContent,spec.name);
      assert.equal(el('rsSpecimenFormula').hidden,!spec.formula);
      assert.equal(el('rsSpecimenExperiment').hidden,!spec.lab);
      assert.equal(el('rsSpecimenHardness').textContent,spec.hardness);
    }
    set('rsSpecimenSelect','limestone','change');
    el('rsSpecimenExperiment').click();
    assert.equal(el('rockSelect').value,'limestone');
    assert.equal(el('agentSelect').value,'acid-rain');
    assert.equal(el('hudIntegrity').textContent,'100%');
  } finally { dom.window.close(); }
});

test('scratch comparison handles both directions, ranges and identical minerals', () => {
  const {dom,el,set} = mount();
  try {
    assert.match(el('rsScratchResult').textContent,/Quartz should scratch calcite/);
    set('rsScratchA','calcite','change');set('rsScratchB','quartz','change');
    assert.match(el('rsScratchResult').textContent,/Quartz should scratch calcite/);
    set('rsScratchA','olivine','change');assert.match(el('rsScratchResult').textContent,/inconclusive/);
    set('rsScratchA','quartz','change');assert.match(el('rsScratchResult').textContent,/Same reference mineral/);
  } finally {dom.window.close();}
});
