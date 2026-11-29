/* Forge's bobble head balances on a point, so it is a pendulum: it only bobs if the head's
   centre of mass hangs below that point. The part measures its own head to say so. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Module from '../assets/vendor/manifold/manifold.js';
import { createEngine, resolveParams } from '../assets/js/forge/engine.mjs';
import { makeAsset } from '../assets/js/workbench/assets.mjs';
import { newSculpture } from '../assets/js/sculpture/clay-core.mjs';
import { clayGeometry, printableClay } from '../assets/js/sculpture/clay-mesh.mjs';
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
    for (const topper of ['none', 'cat', 'spikes', 'bun', 'crown', 'party', 'bear', 'bunny']) {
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

test('every face engraves cleanly on every head shape, with and without feet', () => {
  for (const shape of ['round', 'egg', 'wide', 'blocky']) {
    for (const face of ['smile', 'happy', 'grin', 'cool', 'surprised', 'wink', 'none']) {
      const r = engine.run(part, { shape, face, feet: face === 'none' ? false : true });
      assert.equal(r.error, undefined, `${shape}/${face}: ${r.error}`);
      assert.ok(tags(r).includes('BALANCE') && !tags(r).includes('NEEDS SUPPORTS'), `${shape}/${face}: ${tags(r)}`);
    }
  }
});

test('feet poke out in front of the torso, and the name moves forward to make room', () => {
  const body = (feet) => engine.run(part, { feet }).bodies.find((b) => b.name === 'Body');
  const on = body(true), off = body(false);
  assert.ok(on.volume - off.volume > 400, `feet add only ${Math.round(on.volume - off.volume)} mm³: are they hidden in the torso?`);
  assert.ok(!tags(engine.run(part, { feet: true })).includes('NEEDS SUPPORTS'));
});

test('a toppling head is told the lowest balance point that fixes it, and that setting balances', () => {
  const fix = engine.run(part, { point: 35 }).verdicts.find((v) => v.tag === 'TOPPLES').fix;
  assert.ok(fix > 35 && fix <= 85, `fix ${fix}`);
  assert.ok(tags(engine.run(part, { point: fix })).includes('BALANCE'));
  // one notch lower is not yet safe: it still topples, or balances only barely
  const lower = engine.run(part, { point: fix - 1 }).verdicts.find((v) => v.tag === 'TOPPLES' || v.tag === 'BALANCE');
  assert.notEqual(lower.tone, 'ok', lower.text);
});

test('a hat raises the centre of mass: the point sits less far above it', () => {
  const below = (topper) => Number(engine.run(part, { topper }).stats.find((s) => s.label === 'Centre of mass').value.split(' ')[0]);
  assert.ok(below('party') < below('none'), 'party hat should raise the centre of mass');
});

test('a pen spring shorter than its two sockets is refused', () => {
  const r = engine.run(part, { mount: 'spring', springL: 14 });
  assert.equal(r.verdicts.find((v) => v.tag === 'SPRING').tone, 'bad');
});

/* A head sculpted in Clay Studio, the way “Make a bobble head” sends it (a closed STL soup in mm). */
function clayAsset(preset) {
  const geometry = clayGeometry(newSculpture(preset).field);
  const asset = makeAsset(printableClay(geometry, 60), { name: `clay ${preset}` });
  geometry.dispose();
  return asset;
}

test('a Clay Studio head blank becomes a bobble head that balances, prints without supports and wobbles free', () => {
  const asset = clayAsset('head');
  const assets = new Map([[asset.id, asset]]);
  const params = { shape: 'custom', sculpt: asset.id };
  for (const mount of ['pivot', 'spring']) {
    const r = engine.run(part, { ...params, mount }, {}, { assets });
    assert.equal(r.error, undefined, r.error);
    const t = tags(r);
    assert.ok(t.includes('YOUR SCULPTURE'), `${mount}: ${t}`);
    if (mount === 'pivot') assert.ok(t.includes('BALANCE'), t.join());
    assert.ok(!t.includes('NEEDS SUPPORTS') && !t.includes('HOLE BREAKS OUT') && !t.includes('NECK HOLE'), `${mount}: ${t}`);
    const d = engine.demoCheck(part, { ...params, mount }, {}, 8, { assets });
    assert.equal(d.worst, null, d.worst && `${d.worst.a} hits ${d.worst.b}`);
  }
});

test('a bust is cut off at the neck: whole, its shoulders stop it tipping and need supports; cut, it bobs', () => {
  const asset = clayAsset('bust');
  const assets = new Map([[asset.id, asset]]);
  const whole = tags(engine.run(part, { shape: 'custom', sculpt: asset.id }, {}, { assets }));
  assert.ok(whole.includes('STIFF') && whole.includes('NEEDS SUPPORTS'), whole.join());
  const cut = tags(engine.run(part, { shape: 'custom', sculpt: asset.id, cut: 25 }, {}, { assets }));
  assert.ok(cut.includes('BALANCE') && !cut.includes('STIFF') && !cut.includes('NEEDS SUPPORTS'), cut.join());
});

test('the hole goes up through the sculpture\'s centre of mass, so a lopsided head still hangs level', () => {
  const asset = clayAsset('head');
  // shift the whole model sideways: Forge must re-centre on its centre of mass, not its bounding box
  const moved = makeAsset(Float32Array.from(printableClay(clayGeometry(newSculpture('head').field), 60), (v, i) => (i % 3 === 0 ? v + 37 : v)), { name: 'moved' });
  const assets = new Map([[asset.id, asset], [moved.id, moved]]);
  const below = (id) => engine.run(part, { shape: 'custom', sculpt: id }, {}, { assets }).stats.find((s) => s.label === 'Centre of mass').value;
  assert.equal(below(moved.id), below(asset.id));
  assert.ok(!tags(engine.run(part, { shape: 'custom', sculpt: moved.id }, {}, { assets })).includes('LEANS'));
});

test('without its model a sculpted head falls back to a round one and says so; an open mesh is refused', () => {
  const r = engine.run(part, { shape: 'custom', sculpt: 'm12345678' });
  assert.equal(r.error, undefined);
  assert.ok(tags(r).includes('NO MODEL YET'));
  // one face of a cube is missing
  const open = makeAsset(new Float32Array([0, 0, 0, 10, 0, 0, 10, 10, 0, 0, 0, 0, 10, 10, 0, 0, 10, 0, 0, 0, 10, 10, 10, 10, 10, 0, 10]), { name: 'open' });
  const bad = engine.run(part, { shape: 'custom', sculpt: open.id }, {}, { assets: new Map([[open.id, open]]) });
  assert.equal(bad.verdicts.find((v) => v.tag === 'MODEL')?.tone, 'bad');
});

test('model params keep only a well-formed asset id', () => {
  assert.equal(resolveParams(part, { sculpt: 'm1a2b3c4d' }).sculpt, 'm1a2b3c4d');
  assert.equal(resolveParams(part, { sculpt: '../../etc' }).sculpt, '');
  assert.equal(resolveParams(part, { sculpt: 42 }).sculpt, '');
});
