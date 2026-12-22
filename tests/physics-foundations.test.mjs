import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const PAGES = {
  'light-and-shadows': 'waves-and-sound', 'sound-and-vibration': 'waves-and-sound',
  'hot-and-cold': 'modern-and-thermal', 'falling-and-gravity': 'mechanics'
};
const dom = new JSDOM('', { runScripts: 'outside-only' });
dom.window.eval(read('assets/js/lessons/light-and-shadows.js'));
const { geometry } = dom.window.LightShadows;
const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`);

test('shadow bench: umbra narrows, penumbra widens, and the cone ends where the umbra does', () => {
  const at = d => geometry(40, 28, 170, d);
  assert.ok(at(200).inner < at(100).inner && at(200).outer > at(100).outer);
  near(at(at(0).cone).inner, 0, 1e-9);
  assert.equal(at(250).view, 'Total eclipse');
  assert.equal(at(420).view, 'Ring (annular)');
  // Practice problem 4: a point light makes a 10 cm disc's shadow 30 cm wide at three times the distance.
  near(geometry(0, 5, 50, 100).outer * 2, 30, 1e-9);
  near(geometry(0, 5, 50, 100).penumbra, 0, 1e-9);
  // Practice problem 3: ball nearer the light, screen fixed, softer edge.
  assert.ok(geometry(40, 28, 120, 300).penumbra > geometry(40, 28, 220, 200).penumbra);
});

test('the Moon: total at perigee, ring at apogee, never a ring if it were 20% bigger', () => {
  const eclipse = (moon, d) => geometry(696340, moon, 149.6e6, d).view;
  near(geometry(696340, 1737, 149.6e6, 1).cone, 374106, 5);
  assert.equal(eclipse(1737, 363300), 'Total eclipse');
  assert.equal(eclipse(1737, 405500), 'Ring (annular)');
  assert.equal(eclipse(1737 * 1.2, 405500), 'Total eclipse');
});

test('falling lab: terminal speeds agree with the lesson table', () => {
  const js = read('assets/js/lessons/falling-and-gravity.js');
  const speed = key => {
    const [, m, cd, area] = js.match(new RegExp(`${key}: \\{[\\s\\S]*?mass: ([\\d.]+)[\\s\\S]*?cd: ([\\d.]+)[\\s\\S]*?area: ([\\d.]+)`)).map(Number);
    return Math.sqrt(2 * m * 9.81 / (1.225 * cd * area));
  };
  near(speed('skydiver'), 54, 1);
  near(speed('feather'), 2, 0.3);
  assert.ok(speed('parachute') > 5 && speed('parachute') < 6);
});

test('pages: public, no raw LaTeX, every script id exists', () => {
  for (const [name, folder] of Object.entries(PAGES)) {
    const html = read(`lessons/physics/${folder}/${name}.html`);
    assert.ok(!/noindex|\\\(|\\text|\\frac/.test(html), name);
    const doc = new JSDOM(html).window.document;
    const js = read(`assets/js/lessons/${name}.js`);
    for (const [, id] of js.matchAll(/getElementById\('([\w-]+)'\)/g)) {
      if (!id.endsWith('-')) assert.ok(doc.getElementById(id), `${name}: #${id}`);
    }
  }
});
