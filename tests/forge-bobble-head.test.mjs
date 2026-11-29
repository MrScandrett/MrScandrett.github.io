/* Forge's bobble head balances on a point, so it is a pendulum: it only bobs if the head's
   centre of mass hangs below that point. The part measures its own head to say so. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Module from '../assets/vendor/manifold/manifold.js';
import { createEngine } from '../assets/js/forge/engine.mjs';
import { partById } from '../assets/js/forge/parts.mjs';
import { massProps } from '../assets/js/forge/bobble-head.mjs';

const font = JSON.parse(await readFile(new URL('../assets/vendor/fonts/droid-sans-bold.typeface.json', import.meta.url), 'utf8'));
const engine = await createEngine(Module, { font });
const part = partById('bobble-head');
const tags = (r) => r.verdicts.map((v) => v.tag);

test('massProps measures a sphere: volume, centre and moment of inertia', () => {
  const r = engine.scoped(({ Manifold }) => massProps(Manifold.sphere(10, 128).translate([1, 2, 3])));
  const V = (4 / 3) * Math.PI * 1000;
  assert.ok(Math.abs(r.volume / V - 1) < 0.01, `volume ${r.volume}`);
  r.center.forEach((c, i) => assert.ok(Math.abs(c - [1, 2, 3][i]) < 0.01, `centre ${r.center}`));
  // about its own centre a solid sphere has ∫x² dV = V r² / 5
  const xx = r.m2[0][0] - r.volume * 1;
  assert.ok(Math.abs(xx / ((V * 100) / 5) - 1) < 0.02, `second moment ${xx}`);
});

test('every head shape and topper balances at the default balance point', () => {
  for (const shape of ['round', 'egg', 'wide', 'blocky']) {
    for (const topper of ['none', 'cat', 'spikes', 'bun', 'crown', 'party']) {
      const r = engine.run(part, { shape, topper });
      assert.equal(r.error, undefined, `${shape}/${topper}: ${r.error}`);
      assert.ok(tags(r).includes('BALANCE'), `${shape}/${topper}: ${tags(r)}`);
      assert.ok(!tags(r).includes('NEEDS SUPPORTS'), `${shape}/${topper} needs supports`);
    }
  }
});

test('a low balance point puts the centre of mass above it, and the head topples', () => {
  const r = engine.run(part, { point: 35 });
  assert.ok(tags(r).includes('TOPPLES'), tags(r).join());
});

test('a hat raises the centre of mass: the point sits less far above it', () => {
  const below = (topper) => Number(engine.run(part, { topper }).stats.find((s) => s.label === 'Centre of mass').value.split(' ')[0]);
  assert.ok(below('party') < below('none'), 'party hat should raise the centre of mass');
});

test('a pen spring shorter than its two sockets is refused', () => {
  const r = engine.run(part, { mount: 'spring', springL: 14 });
  assert.equal(r.verdicts.find((v) => v.tag === 'SPRING').tone, 'bad');
});
