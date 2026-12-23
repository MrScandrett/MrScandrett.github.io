import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

test('Appearance Studio controls the active canvas and preserves other theme picks', t => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
  const {window:w} = new JSDOM(read('index.html'), {url:'https://example.org/index.html', runScripts:'outside-only', pretendToBeVisual:true});
  t.after(() => w.close());
  const doc = w.document;
  const q = selector => doc.querySelector(selector);
  w.matchMedia = () => ({matches:false, addEventListener() {}, addListener() {}});
  w.ResizeObserver = class {observe() {} disconnect() {}};
  w.IntersectionObserver = w.ResizeObserver;
  let copies = 0;
  w.HTMLCanvasElement.prototype.getContext = () => ({
    setTransform(){}, clearRect(){}, drawImage(){ copies++; }
  });
  doc.documentElement.dataset.theme = 'day';
  // Pin the light: on Auto this test would follow the clock and fail after dark.
  w.localStorage.setItem('classroomos-lighting-mode', 'manual');
  w.localStorage.setItem('classroomos-lighting-phase', 'day');
  w.localStorage.setItem('classroomos-canvas-bg', JSON.stringify({night:'mesh'}));
  w.eval(read('assets/js/nav-mobile.js'));
  w.eval(read('assets/js/canvas-bg.js'));
  doc.dispatchEvent(new w.Event('DOMContentLoaded'));
  q('.nav-settings-toggle').click();
  q('[data-tab=background]').click();
  const engine = w.ClassroomOSCanvasBg;
  const input = (selector,value) => {
    const field = q('.appearance-studio ' + selector);
    field.value = value;
    field.dispatchEvent(new w.Event('input',{bubbles:true}));
  };
  q('[data-canvas-bg=particles]').click();
  assert.equal(engine.get(),'particles');
  input('input[type=range]',35);
  assert.equal(engine.environment().intensity,35);
  assert.equal(q('.appearance-studio output').textContent,'35%');
  const auto = q('.appearance-studio [data-auto]');
  assert.equal(auto.checked, false);
  auto.click();
  assert.equal(engine.environment().intensity, null);
  assert.equal(auto.checked, true);
  input('select','still');
  assert.equal(engine.environment().motion,'still');
  assert.ok(copies > 0);
  q('.appearance-studio [data-reset]').click();
  assert.equal(engine.environment().intensity,null);
  assert.equal(engine.get(),'particles');
  q('.appearance-studio [data-follow]').click();
  assert.equal(engine.get(),'daylight');
  assert.deepEqual(JSON.parse(w.localStorage.getItem('classroomos-canvas-bg')),{night:'mesh'});
  engine.stop();
});

test('Focus and projection pause only decoration and restore the saved background', t => {
  const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const {window:w} = new JSDOM('<header class="site-header"><nav class="site-nav"></nav></header><main><canvas id="lesson"></canvas></main>', {
    url:'https://example.org/lessons/music/instruments/piano.html?present=1#practice', runScripts:'outside-only', pretendToBeVisual:true
  });
  t.after(() => w.close());
  const doc = w.document;
  const q = selector => doc.querySelector(selector);
  w.matchMedia = () => ({matches:false, addEventListener(){}, addListener(){}});
  w.ResizeObserver = w.IntersectionObserver = class { observe(){} disconnect(){} };
  w.HTMLCanvasElement.prototype.getContext = function () {
    assert.notEqual(this.id, 'lesson');
    return { setTransform(){}, clearRect(){}, drawImage(){} };
  };
  w.innerWidth = 390;
  w.devicePixelRatio = 3;
  w.eval(read('assets/js/theme-registry.js'));
  w.eval(read('assets/js/nav-mobile.js'));
  w.eval(read('assets/js/canvas-bg.js'));
  doc.dispatchEvent(new w.Event('DOMContentLoaded'));
  const engine = w.ClassroomOSCanvasBg;
  const registry = w.ClassroomOSThemeRegistry;
  assert.ok(registry.isPresentation());
  q('.nav-focus-checkbox').click();
  assert.ok(doc.documentElement.hasAttribute('data-classroom-focus'));
  registry.setPresentation(false);
  assert.equal(w.location.hash, '#practice');
  assert.equal(w.location.search, '');
  assert.ok(!registry.isPresentation());
  assert.equal(q('#site-canvas-bg'), null);
  q('.nav-focus-checkbox').click();
  const canvas = q('#site-canvas-bg');
  assert.equal(canvas.width,390);
  assert.ok(Math.abs(Number(canvas.style.opacity) - 0.042) < 0.001);
  engine.configure({intensity:67});
  q('.nav-focus-checkbox').click();
  q('.nav-focus-checkbox').click();
  assert.equal(canvas.style.opacity,'0.67');
  assert.equal(w.localStorage.getItem('classroomos-focus'),'off');
  assert.ok(!q('#lesson').hidden);
  engine.stop();
});
