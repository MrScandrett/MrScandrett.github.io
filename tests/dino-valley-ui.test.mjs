import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const project = new URL('../student-projects/Mr. Scandrett/dino-valley/', import.meta.url);
const load = (file) => import(new URL(`src/${file}`, project));
const model = await load('hud-model.js');
const html = readFileSync(new URL('index.html', project), 'utf8');

test('the pack reports gains, losses and found gear', () => {
  const start = { wood: 0, amber: 0, ferns: 4, eggs: 0, yoke: false, reins: false };
  const end = { ...start, wood: 3, ferns: 2, yoke: true };
  assert.deepEqual(model.packChanges(start, end), [
    { key: 'wood', by: 3 },
    { key: 'ferns', by: -2 },
    { key: 'yoke', by: 1 },
  ]);
  assert.deepEqual(model.packChanges(start, start), []);
});

test('the water bowl grows with a walking rex and ignores a still one', () => {
  assert.equal(model.tremor(100, false), 0);
  assert.equal(model.tremor(500, true), 0);
  assert.equal(model.tremor(Infinity, true), 0);
  assert.ok(model.tremor(60, true) > model.tremor(150, true));
  assert.equal(model.tremor(0, true), 1);
  assert.equal(model.tremorLabel(0), 'Still water');
  assert.equal(model.tremorLabel(1), 'It is close!');
});

test('the sky names each part of the day', () => {
  assert.deepEqual([0, 0.25, 0.45, 0.5, 0.99].map(model.timeOfDay), ['morning', 'midday', 'evening', 'night', 'night']);
});

test('the bone ring presses one key straight and two on a diagonal', () => {
  assert.deepEqual(model.stickKeys(0.1, 0.1), []);
  assert.deepEqual(model.stickKeys(0, -1), ['KeyW']);
  assert.deepEqual(model.stickKeys(1, 0), ['KeyD']);
  assert.deepEqual(model.stickKeys(0.7, -0.7), ['KeyW', 'KeyD']);
  assert.deepEqual(model.stickKeys(-0.7, 0.7), ['KeyS', 'KeyA']);
});

test('every species has a tablet, and a tamed triceratops goes by its name', () => {
  for (const kind of Object.keys(model.FIELD_GUIDE)) {
    const card = model.describeCreature({ kind, trust: 41.6, frill: 'Moss', calling: 0 });
    assert.ok(card.name && card.note && card.action, kind);
  }
  assert.equal(model.describeCreature({ kind: 'triceratops', trust: 41.6, frill: 'Moss' }).trust, 42);
  assert.equal(model.describeCreature({ kind: 'triceratops', tamed: true }, 'Rocky').name, 'Rocky');
});

test('costs on the building stones match what the game charges', () => {
  const rules = readFileSync(new URL('src/game.js', project), 'utf8');
  const [, camp] = rules.match(/camp: \{ wood: (\d+) \}/);
  const [, wood, amber] = rules.match(/corral: \{ wood: (\d+), amber: (\d+) \}/);
  const shown = [...html.matchAll(/data-cost="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(shown, [`wood:${camp}`, `wood:${wood}`, `amber:${amber}`]);
  assert.ok(model.covers('wood:20', { wood: 20 }));
  assert.ok(!model.covers('wood:20', { wood: 19 }));
});

test('every id the scripts look up, and every icon used, is in the page', () => {
  const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
  for (const file of ['main.js', 'hud.js', 'touch-pad.js']) {
    const source = readFileSync(new URL(`src/${file}`, project), 'utf8');
    for (const [, id] of source.matchAll(/(?:getElementById|byId)\('([^']+)'\)/g)) assert.ok(ids.has(id), `${file}: #${id}`);
  }
  for (const [, id] of html.matchAll(/<use href="#([^"]+)"/g)) assert.ok(ids.has(id), `icon #${id}`);
});
