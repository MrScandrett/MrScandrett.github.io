import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const html = fs.readFileSync(new URL('../lessons/humanities/tragedy-of-the-commons.html', import.meta.url), 'utf8');
const script = fs.readFileSync(new URL('../assets/js/lessons/commons-simulation.js', import.meta.url), 'utf8');

function game(width = 700, height = 280) {
  const dom = new JSDOM(html, { runScripts: 'outside-only' });
  const { window } = dom;
  const noop = () => {};
  let frameCallback;
  let badgeDraws = [];
  let trace = null;
  const ctx = new Proxy({}, { get: (target, key) => {
    if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop: noop });
    if (['moveTo', 'lineTo', 'quadraticCurveTo', 'ellipse', 'translate', 'scale'].includes(key)) {
      return (...args) => { if (trace) trace.push([key, ...args]); };
    }
    if (key === 'getImageData') return () => ({ data: [255, 255, 255, 255] });
    if (key === 'fillText') return (text, x, y) => { if (typeof text === 'number' && text >= 1 && text <= 5) badgeDraws.push([text, x, y]); };
    return target[key] ?? noop;
  } });
  window.HTMLCanvasElement.prototype.getContext = () => ctx;
  window.matchMedia = () => ({ matches: true, addEventListener: noop });
  window.SimKit = {
    canvas2d(canvas, opts) {
      const resize = () => { canvas.width = width; canvas.height = opts.height || height; opts.onResize(ctx, canvas.width, canvas.height); };
      resize();
      return { resize };
    },
    theme: { colors: () => ({ bg: '#fff', text: '#111' }), onChange: noop },
    loop: (callback) => { frameCallback = callback; return { pause: noop, resume: noop }; }
  };
  window.eval(script);
  const el = id => window.document.getElementById(id);
  const text = id => el(id).textContent;
  const set = (id, value, event = 'input') => {
    el(id).value = value;
    el(id).dispatchEvent(new window.Event(event, { bubbles: true }));
  };
  const play = () => el('advanceBtn').click();
  const finish = () => { for (let i = 0; i < 10 && !el('advanceBtn').disabled; i++) play(); };
  const frame = (dt = 0.05) => { badgeDraws = []; frameCallback(dt); return badgeDraws; };
  const geometry = (dt = 0.05) => {
    trace = [];
    const badges = frame(dt), operations = trace;
    trace = null;
    return { badges, operations };
  };
  return { dom, el, text, set, play, finish, frame, geometry };
}

test('open access forecasts grazing, collapse ends play, restart reproduces the trial', () => {
  const { dom, el, text, set, play, finish } = game();
  try {
    const seed = text('commons-seed');
    set('f1Slider', 10);
    assert.equal(text('f1Label'), '10');
    assert.equal(text('commons-forecast-income'), '100');
    assert.equal(text('commons-forecast-grazing'), '21–26 sheep');
    assert.equal(text('commons-forecast-health'), '74–79');
    assert.equal(text('f1Herd'), '3', 'planned herd does not change current pasture');
    play();
    const first = [text('f5Herd'), text('healthPct'), text('f1Wealth')];
    finish();
    assert.equal(text('commons-ending-title'), 'The commons has collapsed');
    assert.ok(el('advanceBtn').disabled && el('f1Slider').disabled);
    assert.match(el('commons-compare-results').textContent, /Collapsed/);
    el('resetBtn').click();
    assert.equal(text('commons-seed'), seed);
    set('f1Slider', 10);
    play();
    assert.deepEqual([text('f5Herd'), text('healthPct'), text('f1Wealth')], first);
  } finally { dom.window.close(); }
});

test('fixed quotas and council limits cap every herd, record ten-season outcomes', () => {
  const { dom, el, text, set, play, finish } = game();
  try {
    const seed = text('commons-seed');
    set('commons-rule', 'quota', 'change');
    assert.equal(el('f1Slider').max, '3');
    finish();
    assert.match(text('commons-season'), /10 \/ 10/);
    assert.equal(text('commons-ending-title'), 'A thriving village!');
    assert.equal(el('commons-ending').dataset.result, 'win');
    set('commons-rule', 'council', 'change');
    assert.equal(text('commons-seed'), seed);
    assert.equal(el('commons-council').hidden, false);
    set('commons-quota', 0);
    assert.equal(text('f1Label'), '0');
    assert.equal(text('commons-forecast-grazing'), '0 sheep');
    play();
    for (let i = 1; i <= 5; i++) assert.equal(text('f' + i + 'Herd'), '0');
    assert.equal(text('healthPct'), '100');
    el('resetBtn').click();
    assert.equal(text('f1Label'), '3', 'restart resets the herd and limit after a zero quota');
    finish();
    assert.equal(text('commons-ending-title'), 'A thriving village!');
    assert.equal(el('commons-compare-results').querySelectorAll('tr').length, 3);
    assert.match(el('commons-compare-results').rows[1].textContent, /All goals met/);
    assert.match(el('commons-compare-results').rows[2].textContent, /All goals met/);
    el('newTrialBtn').click();
    assert.notEqual(text('commons-seed'), seed);
    assert.equal(text('commons-season'), 'Season 0 / 10');
  } finally { dom.window.close(); }
});

test('council can preserve the pasture but fail the income targets', () => {
  const { dom, el, text, set, finish } = game();
  try {
    set('commons-rule', 'council', 'change');
    set('commons-quota', 0);
    finish();
    assert.equal(text('healthPct'), '100');
    assert.equal(text('commons-ending-title'), 'The village survived — but at a cost');
    assert.match(text('commons-ending-detail'), /your income, village income/);
    assert.equal(el('commons-ending').dataset.result, 'loss');
  } finally { dom.window.close(); }
});

test('flock animates inside the pasture, preserves counts, and respects motion pause', () => {
  const { dom, el, text, set, play, frame } = game();
  try {
    const initial = frame();
    assert.equal(initial.length, 15);
    for (let owner = 1; owner <= 5; owner++) assert.equal(initial.filter(a => a[0] === owner).length, 3);
    assert.deepEqual(frame(), initial, 'reduced-motion starts with stationary livestock');
    el('motionBtn').click();
    let moving = initial;
    for (let i = 0; i < 150; i++) moving = frame();
    assert.notDeepEqual(moving, initial, 'livestock change position over time');
    assert.equal(text('healthPct'), '100', 'movement is visual only');
    assert.equal(text('f1Wealth'), '0 income');
    assert.equal(moving.length, 15);
    assert.ok(moving.every(([, x, y]) => Number.isFinite(x) && Number.isFinite(y) && x > 0 && x < 700 && y > 0 && y < 280));
    el('motionBtn').click();
    const stopped = frame();
    assert.deepEqual(frame(), stopped, 'pause freezes flock and pose');
    set('f1Slider', 10);
    play();
    const grown = frame();
    assert.equal(grown.filter(a => a[0] === 1).length, 10, 'new arrivals match the actual herd');
    assert.equal(grown.length, Number(text('commons-total')));
    el('resetBtn').click();
    assert.deepEqual(frame(), initial, 'restart restores the deterministic starting flock');
  } finally { dom.window.close(); }
});

test('village progression follows cumulative income and resets without changing the economics', () => {
  const { dom, el, text, set, play, frame } = game();
  try {
    for (let i = 1; i <= 5; i++) assert.equal(text('f' + i + 'Farm'), 'Cottage');
    set('f1Slider', 10);
    play();
    assert.equal(text('f1Wealth'), '100 income');
    assert.equal(text('f1Farm'), 'Garden & shed');
    assert.equal(text('f3Farm'), 'Cottage');
    play();
    assert.equal(text('f1Farm'), 'Storehouse');
    play();
    play();
    assert.equal(text('f1Farm'), 'Supply cart');
    assert.equal(text('f3Farm'), 'Garden & shed');
    assert.equal(frame().length, Number(text('commons-total')), 'farm markers are distinct from sheep tags');
    assert.match(el('pastureCanvas').getAttribute('aria-label'), /five numbered farmsteads/);
    el('resetBtn').click();
    for (let i = 1; i <= 5; i++) assert.equal(text('f' + i + 'Farm'), 'Cottage');
  } finally { dom.window.close(); }
});

test('ecology condition tracks degradation and recovery without changing regeneration', () => {
  const { dom, el, text, set, play } = game();
  try {
    assert.equal(text('commons-condition'), 'Full grass cover');
    assert.match(text('commons-ecology-note'), /protects the soil/);
    set('commons-rule', 'council', 'change');
    set('commons-quota', 5);
    set('f1Slider', 5);
    play();
    play();
    play();
    play();
    const healthBefore = Number(el('healthMeter').getAttribute('aria-valuenow'));
    assert.ok(healthBefore < 80 && healthBefore > 0);
    assert.match(text('commons-condition'), /Thinning|Overgrazed|depleted/);
    assert.match(el('pastureCanvas').getAttribute('aria-label'), /soil|erosion/);
    set('commons-quota', 0);
    play();
    const healthAfter = Number(el('healthMeter').getAttribute('aria-valuenow'));
    assert.ok(Math.abs(healthAfter - (healthBefore + .6 * healthBefore * (1 - healthBefore / 100))) < .12);
    assert.equal(text('commons-condition'), 'Regrowth returning');
    assert.match(text('commons-ecology-note'), /Fresh shoots/);
    assert.equal(text('commons-total'), '0');
    assert.equal(el('advanceBtn').disabled, false);
    // Exhausting the resource still terminates the trial rather than allowing
    // the decorative soil or grass renderer to invent new growth.
    set('commons-rule', 'open', 'change');
    set('f1Slider', 10);
    for(let i=0;i<10&&!el('advanceBtn').disabled;i++) play();
    assert.equal(text('commons-condition'), 'Pasture collapsed');
    assert.match(text('commons-ecology-note'), /cannot regenerate from zero/);
    el('resetBtn').click();
    assert.equal(text('commons-condition'), 'Full grass cover');
  } finally { dom.window.close(); }
});

test('calendar and weather follow the same eleven scene states in every mode', () => {
  const { dom, el, text, set, play, frame } = game();
  try {
    const expected = [
      ['Early spring', 'clear'],
      ['Spring', 'rain'],
      ['Late spring', 'cloudy'],
      ['Early summer', 'clear'],
      ['Midsummer', 'golden'],
      ['Late summer', 'rain'],
      ['Early autumn', 'golden'],
      ['Autumn', 'rain'],
      ['Late autumn', 'mist'],
      ['Early winter', 'frost'],
      ['Winter', 'snow']
    ];
    const weather = () => [text('commons-weather').split(' · ')[0], el('commons-weather').dataset.weather];
    const seed = text('commons-seed');
    set('commons-rule', 'council', 'change');
    set('commons-quota', 0);
    for (let i = 0; i <= 10; i++) {
      assert.deepEqual(weather(), expected[i]);
      assert.match(el('pastureCanvas').getAttribute('aria-label'), /Weather does not affect the model/);
      assert.equal(text('healthPct'), '100', 'weather does not alter regeneration or consumption');
      assert.equal(text('f1Wealth'), '0 income');
      frame(); // every weather state also renders under reduced motion
      if (i < 10) play();
    }
    assert.equal(el('advanceBtn').disabled, true);
    set('commons-rule', 'quota', 'change');
    assert.equal(text('commons-seed'), seed);
    for (let i = 0; i <= 10; i++) {
      assert.deepEqual(weather(), expected[i]);
      if (i < 10) play();
    }
    assert.equal(text('commons-ending-title'), 'A thriving village!');
    el('resetBtn').click();
    assert.deepEqual(weather(), expected[0]);
  } finally { dom.window.close(); }
});

test('cinematic scene remains deterministic when paused and renders at small and large widths', () => {
  for (const [width, height] of [[320, 230], [1240, 340]]) {
    const { dom, el, text, set, play, geometry } = game(width, height);
    try {
      const initial = geometry();
      assert.equal(initial.badges.length, 15);
      assert.ok(initial.operations.every(([, ...args]) => args.every(Number.isFinite)), 'all drawing coordinates must be finite');
      assert.deepEqual(geometry(), initial, 'reduced-motion freezes the whole scene');
      set('commons-rule', 'council', 'change');
      set('commons-quota', 0);
      play(); // spring rain, no sheep; only decorative motion remains
      const rainy = geometry();
      assert.equal(rainy.badges.length, 0);
      assert.deepEqual(geometry(), rainy);
      el('motionBtn').click();
      let animated = rainy;
      for (let i = 0; i < 24; i++) animated = geometry();
      assert.notDeepEqual(animated.operations, rainy.operations, 'ambient scene moves without livestock');
      assert.equal(text('healthPct'), '100');
      assert.equal(text('commons-total'), '0');
      el('motionBtn').click();
      const frozen = geometry();
      assert.deepEqual(geometry(), frozen, 'pause freezes all environmental animation');
      assert.deepEqual(frozen.badges, []);
      el('resetBtn').click();
      assert.deepEqual(geometry(), initial, 'restart restores the initial scene exactly');
    } finally { dom.window.close(); }
  }
});
