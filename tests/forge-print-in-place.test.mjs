/* Print-in-place parts (layout 'nested'): pieces printed inside each other must never share
   material (they would print fused) and each must be one connected solid (a stray island prints
   loose or floats in mid-air). Its own file, so these extra builds get their own wasm heap. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import Module from '../assets/vendor/manifold/manifold.js';
import { createEngine, resolveParams, DEFAULT_SETTINGS } from '../assets/js/forge/engine.mjs';
import { PARTS } from '../assets/js/forge/parts.mjs';
import { DEFAULT_PRINTER } from '../assets/js/fab-io.mjs';

const font = JSON.parse(await readFile(new URL('../assets/vendor/fonts/droid-sans-bold.typeface.json', import.meta.url), 'utf8'));
const engine = await createEngine(Module, { font });
globalThis.FidgetRings = createRequire(import.meta.url)('../assets/js/lessons/fidget-rings.js');

/* Defaults, every range at its min and at its max, and every select option. */
function variants(part) {
  const base = resolveParams(part, {});
  const out = [['defaults', base]];
  for (const spec of part.params) {
    if (spec.type === 'range') {
      out.push([`${spec.id}=min`, { ...base, [spec.id]: spec.min }]);
      out.push([`${spec.id}=max`, { ...base, [spec.id]: spec.max }]);
    } else if (spec.type === 'select') {
      for (const o of spec.options) out.push([`${spec.id}=${o.value}`, { ...base, [spec.id]: o.value }]);
    } else if (spec.type === 'toggle') {
      out.push([`${spec.id}=${!base[spec.id]}`, { ...base, [spec.id]: !base[spec.id] }]);
    }
  }
  return out;
}

/* Builds a part and hands its raw manifolds to fn (freed afterwards). */
function withSolids(part, params, fn) {
  return engine.scoped((ctx) => {
    const built = part.build({ ...ctx, settings: DEFAULT_SETTINGS, printer: DEFAULT_PRINTER, assets: new Map() }, params);
    return fn(built.bodies.map((b) => b.manifold), built);
  });
}

for (const part of PARTS.filter((p) => engine.run(p, {}).layout?.nested)) {
  test(`${part.name}: print-in-place pieces are separate, single solids`, () => {
    for (const [label, params] of variants(part)) {
      withSolids(part, params, (solids, built) => {
        if (built.layout !== 'nested') return;   // e.g. the spinner on a real bearing prints apart
        solids.forEach((m, i) => assert.equal(m.decompose().length, 1, `${label}: ${built.bodies[i].name} is in several pieces`));
        // a part may knowingly fuse at an extreme setting, as long as it tells the student so
        if (built.verdicts?.some((v) => v.tone === 'bad' && v.tag === 'FUSED')) return;
        for (let i = 0; i < solids.length; i++) {
          for (let j = i + 1; j < solids.length; j++) {
            const v = solids[i].intersect(solids[j]).volume();
            assert.ok(v < 1e-3, `${label}: ${built.bodies[i].name} and ${built.bodies[j].name} overlap by ${v.toFixed(2)} mm³`);
          }
        }
      });
    }
  });
}

test('rolling creature: prints on its back, and stands on all four wheels with its belly off the ground', () => {
  const part = PARTS.find((p) => p.id === 'rolling-tool');
  for (const [label, params] of variants(part)) {
    withSolids(part, params, (solids) => {
      const box = (m) => m.boundingBox();
      const [chassis, ...wheels] = solids;
      assert.equal(wheels.length, 4, label);
      const bed = Math.min(...solids.map((m) => box(m).min[2]));
      const ground = Math.max(...solids.map((m) => box(m).max[2]));  // printed upside down
      assert.ok(Math.abs(box(chassis).min[2] - bed) < 1e-6, `${label}: the chassis must lie on the bed`);
      for (const w of wheels) {
        assert.ok(box(w).min[2] - bed >= params.gap - 1e-6, `${label}: a wheel touches the bed`);
        assert.ok(Math.abs(box(w).max[2] - ground) < 1e-6, `${label}: a wheel does not reach the ground`);
      }
      assert.ok(ground - box(chassis).max[2] >= 2 - 1e-6, `${label}: the belly drags on the ground`);
    });
  }
});

test('universal joint, print in place: forks and spider are separate single solids at every bend', () => {
  const part = PARTS.find((p) => p.id === 'universal-joint');
  for (const bend of [0, 30]) {
    withSolids(part, { ...resolveParams(part, {}), style: 'pip', bend }, (solids, built) => {
      assert.equal(built.layout, 'nested');
      solids.forEach((m, i) => assert.equal(m.decompose().length, 1, `${built.bodies[i].name} is in several pieces`));
      for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
        const v = solids[i].intersect(solids[j]).volume();
        assert.ok(v < 1e-3, `${built.bodies[i].name} and ${built.bodies[j].name} overlap by ${v.toFixed(2)} mm³`);
      }
    });
  }
});
