import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/js/canvas-bg.js', import.meta.url), 'utf8');
const scenes = readFileSync(new URL('../assets/js/canvas-bg-scenes.js', import.meta.url), 'utf8');

test('ambient backgrounds adapt, recover and respect motion settings', () => {
  const noop = () => {};
  const events = {};
  const radii = new Set();
  let sceneLoads = 0, frame, now = 0, fills = 0, strokes = 0, reduced = false;
  const gradient = () => ({ addColorStop: noop });
  const atlasHours = [];
  let dialLabels = 0, saves = 0, curves = 0, prefs = {};
  function finite(...args) { assert.ok(args.every(Number.isFinite)); }
  const ctx = {
    save() { saves++; }, restore() { assert.ok(--saves >= 0); },
    clip: noop, transform: finite, drawImage() { fills++; }, ellipse: finite,
    createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
    getImageData(x, y, w, h) { return { data: Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => (i * 37) % 256) }; },
    putImageData(image) { assert.ok(new Set(image.data).size > 16); },
    translate: finite, rotate: finite, scale: finite,
    quadraticCurveTo: finite, bezierCurveTo(...args) { finite(...args); curves++; },
    clearRect: noop, setTransform: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, stroke() { strokes++; },
    fillText(label) { if (label === 'VU') dialLabels++; if (/^\d+h$/.test(label)) atlasHours.push(label); },
    fill() { fills++; }, fillRect() { fills++; },
    createLinearGradient: gradient, createRadialGradient: gradient,
    arcTo(...args) { assert.ok(args.every(Number.isFinite)); },
    arc(x, y, r) { assert.ok(Number.isFinite(x + y)); radii.add(r); }
  };
  const style = { setProperty: noop };
  const canvas = { style, dataset: {}, getContext: () => ctx };
  const document = {
    // Scripts load at once here: the scenes file runs, the WebGL renderers stay missing (their 2-D stand-ins draw).
    head: { appendChild(node) {
      if (!/canvas-bg-scenes\.js$/.test(node.src || '')) return;
      sceneLoads++;
      vm.runInNewContext(scenes, sandbox);
      node.onload();
    } },
    createElement: () => ({ getContext: () => ctx }),
    documentElement: { style, dataset: {}, hasAttribute: () => false,
      removeAttribute(name) { if (name === 'data-texture-motion') delete this.dataset.textureMotion; } },
    body: { style }, getElementById: () => canvas, addEventListener: noop
  };
  const window = {
    innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 2,
    addEventListener(name, fn) { events[name] = fn; },
    matchMedia: () => ({ matches: reduced, addEventListener: noop })
  };
  const sandbox = {
    Image: class { set src(value) { this.naturalWidth = this.naturalHeight = 32; this.onload(); } },
    window, document, navigator: { hardwareConcurrency: 8 },
    localStorage: { getItem: key => key === 'classroomos-canvas-bg' ? JSON.stringify(prefs) : null }, setTimeout: noop, clearTimeout: noop,
    requestAnimationFrame(fn) { frame = timestamp => { frame = null; fn(timestamp); }; return 1; },
    cancelAnimationFrame() { frame = null; }
  };
  vm.runInNewContext(source, sandbox);
  const api = window.ClassroomOSCanvasBg;
  assert.equal(api.get(), "daylight");
  api.set("particles");
  frame(now += 16);
  assert.equal(radii.size, 3);
  const fullWidth = canvas.width;
  assert.ok(fullWidth < 1920 * 1.5);
  events.pointermove({ type: 'pointermove', clientX: 900, clientY: 600 });
  for (let i = 0; i < 35; i++) frame(now += 40);
  assert.ok(canvas.width < fullWidth);
  for (const mode of ['mesh', 'aurora']) {
    api.set(mode);
    const before = fills, lines = strokes;
    frame(now += 16);
    assert.ok(fills > before || strokes > lines, api.get());
  }
  for (let i = 0; i < 390; i++) frame(now += 16);
  assert.equal(canvas.width, fullWidth);
  assert.equal(sceneLoads, 0, 'a theme without a scene must not download the scenes file');
  const defaults = { cosmos: 'orbit', naturalist: 'herbarium', renaissance: 'drafting',
    blueprint: 'schematic',
    oceanic: 'abyss', 'oceanic-day': 'abyss',
    cathedral: 'rosewindow',
    'cathedral-day': 'rosewindow',
    analog: 'meters',
    planetarium: 'atlas',
    autumn: 'maples',
    snowfall: 'flurries',
    day: 'daylight', night: 'starlight',
    vaporwave: 'harbor', goldfish: 'goldfish', mandelbrot: 'mandelbrot', lavalamp: 'lavalamp',
    sakura: 'petals', topaz: 'hive', emerald: 'facets', diamond: 'prism', bark: 'ivy', cobblestone: 'cloister' };
  for (const width of [1920, 375]) {
    window.innerWidth = width;
    window.innerHeight = width === 375 ? 812 : 1080;
    if (width === 375) {
      vm.runInNewContext(readFileSync(new URL('../assets/js/theme-registry.js', import.meta.url), 'utf8'), { window });
    }
    for (const [theme, bg] of Object.entries(defaults)) {
      atlasHours.length = 0;
      const previousLabels = dialLabels;
      document.documentElement.dataset.theme = theme;
      events['classroomos:lightingchange']();
      assert.equal(api.get(), bg);
      const before = fills, lines = strokes;
      frame(now += 50);
      // Ivy and Cloister are still pictures: one frame, then the loop stops.
      if (bg === 'ivy' || bg === 'cloister') assert.equal(frame, null, `${bg} should draw once`);
      else frame(now += 34);
      if (bg === 'atlas') {
        assert.deepEqual(atlasHours, Array.from({length: 24}, (_, i) => i + 'h'),
          'engrave the complete right ascension scale once across frames');
      }
      if (bg === 'meters') {
        assert.equal(dialLabels - previousLabels, 2, 'engrave both meters once across frames');
      }
      assert.ok(fills > before || strokes > lines, api.get());
      assert.equal(saves, 0);
    }
  }
  assert.equal(sceneLoads, 1, 'the scenes file loads once');
  assert.ok(curves > 0);
  document.documentElement.dataset.theme = 'emerald';
  events['classroomos:lightingchange']();
  api.configure({motion: 'still', intensity: 36, interactive: false});
  frame(now += 50);
  assert.equal(frame, null);
  assert.equal(canvas.style.opacity, '0.36');
  api.configure({motion: 'still', intensity: 50});
  assert.equal(frame, null, 'changing opacity must not advance a frozen scene');
  api.configure({motion: 'gentle', intensity: 0});
  assert.equal(frame, null);
  api.configure({motion: 'gentle', intensity: 150, economy: true});
  assert.equal(canvas.style.opacity, '1');
  frame(now += 60);
  assert.equal(typeof frame, 'function');
  api.configure({});
  assert.equal(canvas.style.opacity, '');
  prefs = { emerald: 'particles', bark: 'none' };
  document.documentElement.dataset.theme = 'emerald';
  events['classroomos:lightingchange']();
  assert.equal(api.get(), 'particles');
  document.documentElement.dataset.theme = 'bark';
  events['classroomos:lightingchange']();
  assert.equal(api.get(), 'none');
  assert.equal(frame, null);
  reduced = true;
  api.set('particles');
  assert.equal(frame, null);
});
