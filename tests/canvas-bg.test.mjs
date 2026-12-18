import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/js/canvas-bg.js', import.meta.url), 'utf8');

test('ambient backgrounds adapt, recover and respect motion settings', () => {
  const noop = () => {};
  const events = {};
  const radii = new Set();
  let frame, now = 0, fills = 0, reduced = false;
  const gradient = () => ({ addColorStop: noop });
  let saves = 0, curves = 0, prefs = {};
  function finite(...args) { assert.ok(args.every(Number.isFinite)); }
  const ctx = {
    save() { saves++; }, restore() { assert.ok(--saves >= 0); },
    clip: noop, transform: finite, drawImage() { fills++; }, ellipse: finite,
    createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData(image) { assert.ok(new Set(image.data).size > 16); },
    translate: finite, rotate: finite, scale: finite,
    quadraticCurveTo: finite, bezierCurveTo(...args) { finite(...args); curves++; },
    clearRect: noop, setTransform: noop, beginPath: noop, closePath: noop,
    moveTo: noop, lineTo: noop, stroke: noop,
    fill() { fills++; }, fillRect() { fills++; },
    createLinearGradient: gradient, createRadialGradient: gradient,
    arc(x, y, r) { assert.ok(Number.isFinite(x + y)); radii.add(r); }
  };
  const style = { setProperty: noop };
  const canvas = { style, dataset: {}, getContext: () => ctx };
  const document = {
    head: { appendChild: noop },
    createElement: () => ({ getContext: () => ctx }),
    documentElement: { style, dataset: {}, hasAttribute: () => false },
    body: { style }, getElementById: () => canvas, addEventListener: noop
  };
  const window = {
    innerWidth: 1920, innerHeight: 1080, devicePixelRatio: 2,
    addEventListener(name, fn) { events[name] = fn; },
    matchMedia: () => ({ matches: reduced, addEventListener: noop })
  };
  vm.runInNewContext(source, {
    Image: class { set src(value) { this.naturalWidth = this.naturalHeight = 32; this.onload(); } },
    window, document, navigator: { hardwareConcurrency: 8 },
    localStorage: { getItem: key => key === 'classroomos-canvas-bg' ? JSON.stringify(prefs) : null }, setTimeout: noop, clearTimeout: noop,
    requestAnimationFrame(fn) { frame = fn; return 1; },
    cancelAnimationFrame() { frame = null; }
  });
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
    const before = fills;
    frame(now += 16);
    assert.ok(fills > before);
  }
  for (let i = 0; i < 390; i++) frame(now += 16);
  assert.equal(canvas.width, fullWidth);
  const defaults = { cosmos: 'orbit', naturalist: 'herbarium', renaissance: 'drafting',
    day: 'daylight', night: 'starlight',
    vaporwave: 'harbor', goldfish: 'goldfish', mandelbrot: 'mandelbrot', lavalamp: 'lavalamp',
    sakura: 'petals', topaz: 'hive', emerald: 'canopy', diamond: 'prism', bark: 'study', cobblestone: 'cloister' };
  for (const width of [1920, 375]) {
    window.innerWidth = width;
    window.innerHeight = width === 375 ? 812 : 1080;
    if (width === 375) {
      vm.runInNewContext(readFileSync(new URL('../assets/js/theme-registry.js', import.meta.url), 'utf8'), { window });
    }
    for (const [theme, bg] of Object.entries(defaults)) {
      document.documentElement.dataset.theme = theme;
      events['classroomos:lightingchange']();
      assert.equal(api.get(), bg);
      const before = fills;
      frame(now += 50);
      frame(now += 34);
      assert.ok(fills > before);
      assert.equal(saves, 0);
    }
  }
  assert.ok(curves > 0);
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
