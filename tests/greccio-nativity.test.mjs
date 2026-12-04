// Greccio 1223 scene data (assets/js/lessons/greccio-nativity-data.mjs), used by the 3D
// walk-through on lessons/bible-studies/birth-of-jesus-nativity.html.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { STATIONS, TIMES, LAYERS, PATH, BOUNDS, CAVE, clampToBounds, insideCave, stationsFor } from '../assets/js/lessons/greccio-nativity-data.mjs';

test('every station is complete, unique and on a known layer', () => {
  const ids = new Set();
  for (const st of STATIONS) {
    assert.ok(!ids.has(st.id), `duplicate station ${st.id}`);
    ids.add(st.id);
    assert.ok(LAYERS[st.layer], `${st.id}: unknown layer ${st.layer}`);
    assert.ok(st.title && st.text.length >= 1, `${st.id}: needs a title and text`);
    assert.ok(st.source && st.source.length > 5, `${st.id}: every stop names its source`);
    for (const key of ['view', 'look', 'target']) assert.ok(st[key].every(Number.isFinite), `${st.id}.${key}`);
    assert.equal(st.view.length, 2);
    assert.equal(st.look.length, 3);
    assert.equal(st.target.length, 3);
  }
});

test('every stop stands somewhere you can walk', () => {
  for (const st of STATIONS) {
    const [x, z] = st.view;
    assert.deepEqual(clampToBounds(x, z), [x, z], `${st.id} view is outside the walkable area`);
    if (z < CAVE.center[2]) assert.ok(insideCave(x, z), `${st.id} view is inside the rock`);
  }
});

test('Greccio 1223 is the default; vision and later figures only when switched on', () => {
  const base = stationsFor({ vision: false, later: false });
  assert.ok(base.length >= 6);
  assert.ok(base.every(s => s.layer === '1223'));
  // What Celano does not report must never be on the 1223 layer.
  for (const id of ['holy-family', 'shepherds', 'magi']) assert.equal(STATIONS.find(s => s.id === id).layer, 'later');
  assert.equal(STATIONS.find(s => s.id === 'vision').layer, 'vision');
  assert.equal(stationsFor({ vision: true, later: true }).length, STATIONS.length);
});

test('times of night and the path are well formed', () => {
  for (const [key, t] of Object.entries(TIMES)) {
    assert.ok(t.label && t.note, key);
    for (const c of [...t.sky, t.fog]) assert.match(c, /^#[0-9a-f]{6}$/i, key);
    for (const n of ['fogDensity', 'ambient', 'moon', 'flames', 'stars']) assert.ok(Number.isFinite(t[n]) && t[n] >= 0, `${key}.${n}`);
  }
  assert.ok(PATH.length >= 3);
  assert.ok(BOUNDS.minX < BOUNDS.maxX && BOUNDS.minZ < BOUNDS.maxZ);
});

test('the lesson page mounts the scene with a text version and no inline script', () => {
  const html = readFileSync(new URL('../lessons/bible-studies/birth-of-jesus-nativity.html', import.meta.url), 'utf8');
  assert.match(html, /data-greccio-sim/);
  assert.match(html, /data-gn-text\b/);
  assert.match(html, /greccio-nativity\.mjs/);
  assert.match(html, /sim-kit\.js/);
  assert.doesNotMatch(html, /<script>(?!\s*<\/script>)/);
});
