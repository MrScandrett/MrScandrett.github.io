/* Forge's orientation sanity checks.
 *   1. Layer direction: engine.mjs slenderPosts() finds thin upright posts, which snap
 *      between layers. The universal joint's first fork (1.5 mm prongs, 0.8 mm beside the
 *      pin hole) broke exactly that way; no default part may ship with such a post unless
 *      the check is answered by a strengthNote.
 *   2. Way down: every part that prints as separate pieces is laid out the way Print Prep
 *      ranks best for supports (threaded parts excepted: their 30° threads are designed to
 *      print standing up, which the support estimate does not know). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import Module from '../assets/vendor/manifold/manifold.js';
import { createEngine, resolveParams, slenderPosts } from '../assets/js/forge/engine.mjs';
import { PARTS } from '../assets/js/forge/parts.mjs';
import { analyze, rankOrientations } from '../assets/js/print-orient.mjs';

const font = JSON.parse(await readFile(new URL('../assets/vendor/fonts/droid-sans-bold.typeface.json', import.meta.url), 'utf8'));
const engine = await createEngine(Module, { font });
globalThis.FidgetRings = createRequire(import.meta.url)('../assets/js/lessons/fidget-rings.js');

/* Parts whose slender posts are known and acceptable, with why. */
const KNOWN_POSTS = {
  spiral: 'the sleeve\'s fingers above the collar flex by design; the part has its own FINGERS checks',
  'universal-joint': 'the kit forks\' 2.3 mm prongs were printed and tested; its strengthNote and Cura profile print them solid',
};

test('slenderPosts finds a thin prong, and ignores walls, rings and stout posts', () => {
  engine.scoped(({ Manifold: M }) => {
    const prong = slenderPosts(M.union([M.cube([20, 20, 4]), M.cube([1.5, 5, 12]).translate([5, 5, 4])]));
    assert.equal(prong.length, 1);
    assert.ok(Math.abs(prong[0].width - 1.5) < 0.1 && Math.abs(prong[0].height - 12) < 0.5, JSON.stringify(prong));
    assert.equal(prong[0].fromBed, false);
    assert.deepEqual(slenderPosts(M.cube([4, 4, 20])), [], 'a 4 mm square post is stout enough');
    assert.deepEqual(slenderPosts(M.cube([40, 1.2, 20])), [], 'a long thin wall is a wall');
    const tube = M.cylinder(20, 4, 4, 48).subtract(M.cylinder(22, 3, 3, 48).translate([0, 0, -1]));
    assert.deepEqual(slenderPosts(tube), [], 'a tube braces itself');
    assert.deepEqual(slenderPosts(M.cube([1, 3, 2.5])), [], 'a short nub is decoration');
    const pin = slenderPosts(M.cylinder(15, 0.8, 0.8, 32));
    assert.equal(pin.length, 1);
    assert.equal(pin[0].fromBed, true);
  });
});

for (const part of PARTS) {
  test(`${part.name}: no slender upright posts${KNOWN_POSTS[part.id] ? ' (known: ' + KNOWN_POSTS[part.id] + ')' : ''}`, () => {
    const r = engine.run(part, resolveParams(part, {}));
    assert.equal(r.error, undefined, r.error);
    const posts = r.bodies.flatMap((b) => (b.posts || []).map((p) => `${b.name}: ${p.width} mm × ${p.height} mm`));
    const warned = r.verdicts.some((v) => v.tag === 'LAYER DIRECTION' || v.tag === 'LAYERS');
    assert.equal(warned, posts.length > 0, 'a LAYER DIRECTION check (or the part\'s own LAYERS note) exactly when posts are found');
    if (!KNOWN_POSTS[part.id]) assert.deepEqual(posts, []);
  });
}

const THREADED = new Set(['worm', 'leadscrew']);
test('separate-piece parts are laid out the way that needs the least support', async () => {
  for (const part of PARTS) {
    if (THREADED.has(part.id)) continue;
    const r = engine.run(part, resolveParams(part, {}));
    if (r.layout.nested) continue;                   // print-in-place: the pieces' pose is the design
    for (const b of r.bodies) {
      const here = analyze(b.positions, { cells: 72 }).supportVolume;
      const best = (await rankOrientations(b.positions)).results[0].supportVolume;
      assert.ok(here - best <= Math.max(50, 0.5 * here), `${part.id} / ${b.name}: ${Math.round(here)} mm³ of support as laid out, ${Math.round(best)} mm³ lying another way`);
    }
  }
});

test('universal joint: the kit forks are answered, and stay far stouter than the fork that snapped', () => {
  const part = PARTS.find((p) => p.id === 'universal-joint');
  const r = engine.run(part, { style: 'kit' });
  const yoke = r.bodies.find((b) => b.name === 'Input yoke');
  // the first fork broke with 0.8 mm beside the pin hole; this one keeps 1.5 mm there and 2.3 mm through the prong
  assert.ok(yoke.posts.every((p) => p.width >= 1.5), JSON.stringify(yoke.posts));
  assert.ok(r.verdicts.some((v) => v.tag === 'LAYERS'), 'the strength note explains the solid print');
  assert.equal(r.cura.values.infill_sparse_density, 100);
  assert.ok(!r.verdicts.some((v) => v.tone === 'bad'), JSON.stringify(r.verdicts));
  const pip = engine.run(part, { style: 'pip' });
  assert.ok(pip.bodies.every((b) => b.posts.length === 0), 'lying on its side, the print-in-place forks have no upright posts');
  assert.ok(!pip.verdicts.some((v) => v.tone === 'bad' || v.tag === 'NEEDS SUPPORTS'), JSON.stringify(pip.verdicts));
});
