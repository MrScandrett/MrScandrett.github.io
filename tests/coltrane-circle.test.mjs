import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

async function loadColtrane() {
  const code = await readFile(new URL('../assets/js/lessons/coltrane-circle.js', import.meta.url), 'utf8');
  const sandbox = { console };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: 'assets/js/lessons/coltrane-circle.js' });
  const C = sandbox.ColtraneCircle;
  // Normalize VM-realm arrays/objects to host realm prototypes for deepStrictEqual.
  return {
    ...C,
    buildPattern: (...args) => JSON.parse(JSON.stringify(C.buildPattern(...args)))
  };
}

test('all 14 patterns build cleanly across every starting node 0..59 with valid nodes and MIDI', async () => {
  const C = await loadColtrane();
  assert.equal(C.PATTERNS.length, 14);
  for (const meta of C.PATTERNS) {
    for (let start = 0; start < 60; start++) {
      const phrase = C.buildPattern(meta.id, start, { swing: meta.defaultSwing, backing: true });
      assert.ok(phrase.steps.length >= 6, `${meta.id} has steps`);
      assert.ok(phrase.totalBeats > 0, `${meta.id} has positive totalBeats`);
      for (const n of phrase.traceNodes) {
        assert.ok(Number.isInteger(n) && n >= 0 && n < 60, `${meta.id} trace node in 0..59: ${n}`);
      }
      for (const s of phrase.steps) {
        assert.ok(Number.isInteger(s.node) && s.node >= 0 && s.node < 60, `${meta.id} step node in 0..59: ${s.node}`);
        assert.ok(Number.isFinite(s.midi) && s.midi >= 30 && s.midi <= 96, `${meta.id} step midi in range: ${s.midi}`);
        assert.ok(Number.isFinite(s.beat) && s.beat >= 0 && s.beat < phrase.totalBeats, `${meta.id} step beat within totalBeats`);
      }
      for (const c of phrase.compEvents) {
        for (const m of c.midi) {
          assert.ok(Number.isFinite(m) && m >= 30 && m <= 96, `${meta.id} comp midi in range: ${m}`);
        }
      }
      for (const b of phrase.bassEvents) {
        assert.ok(Number.isFinite(b.midi) && b.midi >= 30 && b.midi <= 59, `${meta.id} bass midi inside contrabass range: ${b.midi}`);
      }
    }
  }
});

test('Giant Steps forms a 120° equilateral triangle (B–G–E♭ from B) and +5 V7→I resolutions', async () => {
  const C = await loadColtrane();
  const bNode = C.boldNode(11);
  assert.equal(bNode, 35);
  const phrase = C.buildPattern('giant-steps', bNode, { swing: true, backing: true });
  const tri = phrase.geometry.polygons[0].nodes;
  assert.deepEqual(tri, [35, 55, 15, 35]);
  assert.deepEqual(tri.slice(0, 3).map(n => C.labelOf(n)), ['B', 'G', 'E♭']);
  // Verify hexagram trace alternates +15 (V7) and +5 (I)
  assert.deepEqual(phrase.traceNodes, [35, 50, 55, 10, 15, 30, 35]);
});

test('Bebop Dominant places all 4 V7 chord tones on strong beats 0, 1, 2, 3', async () => {
  const C = await loadColtrane();
  const phrase = C.buildPattern('bebop-dom', 0, { swing: false, backing: true });
  const bar1 = phrase.steps.slice(0, 8);
  assert.equal(new Set(bar1.map(s => s.midi % 12)).size, 8);
  const downbeats = bar1.filter(s => Number.isInteger(s.beat)).map(s => s.midi % 12);
  assert.deepEqual(downbeats, [0, 10, 7, 4]);
});

test('Tritone Substitution places V7 and ♭II7 180° apart with identical tritone guide tones', async () => {
  const C = await loadColtrane();
  const phrase = C.buildPattern('tritone-sub', 0, { swing: true, backing: true });
  const [v7Node, b2Node] = phrase.geometry.axes[0];
  assert.equal(C.wrap(b2Node - v7Node), 30);
  const v7Guide = new Set([C.pitchOf(v7Node) + 4, C.pitchOf(v7Node) + 10].map(x => x % 12));
  const b2Guide = new Set([C.pitchOf(b2Node) + 4, C.pitchOf(b2Node) + 10].map(x => x % 12));
  assert.deepEqual(v7Guide, b2Guide);
});

test('Diminished 90° Square spans +15 corners and Half-Whole octatonic pitch classes', async () => {
  const C = await loadColtrane();
  const phrase = C.buildPattern('diminished', 0, { swing: false, backing: true });
  assert.deepEqual(phrase.geometry.polygons[0].nodes, [0, 15, 30, 45, 0]);
  const bar1Pcs = phrase.steps.slice(0, 8).map(s => s.midi % 12);
  assert.deepEqual(bar1Pcs, [0, 1, 3, 4, 6, 7, 9, 10]);
});

test('Hexagram interlocks opposite-parity 120° triangles in 3–1 symmetry', async () => {
  const C = await loadColtrane();
  const phrase = C.buildPattern('hexagram', 0, { swing: false, backing: true });
  const outer = phrase.geometry.polygons[0].nodes.slice(0, 3);
  const inner = phrase.geometry.polygons[1].nodes.slice(0, 3);
  assert.ok(outer.every(n => n % 2 === 0));
  assert.ok(inner.every(n => n % 2 === 1));
  assert.deepEqual(phrase.traceNodes.slice(0, 6).map(n => n % 12), [0, 3, 4, 7, 8, 11]);
});

test('Slonimsky Tritone Mirror forms 3 antipodal 180° pairs across the tritone', async () => {
  const C = await loadColtrane();
  const phrase = C.buildPattern('slonimsky', 0, { swing: false, backing: true });
  assert.equal(phrase.geometry.axes.length, 3);
  for (const [a, b] of phrase.geometry.axes) {
    assert.equal(C.wrap(b - a), 30);
  }
});

test('All-Interval Wedge hits all 12 pitch classes and all 11 directed intervals once, ending 180° opposite', async () => {
  const C = await loadColtrane();
  const phrase = C.buildPattern('all-interval', 0, { swing: false, backing: true });
  const pcs = phrase.steps.map(s => ((s.midi % 12) + 12) % 12);
  assert.equal(pcs.length, 12);
  assert.equal(new Set(pcs).size, 12);
  const intervals = [];
  for (let i = 1; i < pcs.length; i++) {
    intervals.push((pcs[i] - pcs[i - 1] + 12) % 12);
  }
  assert.equal(new Set(intervals).size, 11);
  assert.ok(!intervals.includes(0));
  assert.equal(C.wrap(phrase.steps[11].node - phrase.steps[0].node), 30);
});

test('swingBeat shifts off-beat eighth notes to 0.64 and preserves downbeats', async () => {
  const C = await loadColtrane();
  assert.equal(C.swingBeat(0, true), 0);
  assert.equal(C.swingBeat(1, true), 1);
  assert.equal(C.swingBeat(0.5, true), 0.64);
  assert.equal(C.swingBeat(2.5, true), 2.64);
  assert.equal(C.swingBeat(0.5, false), 0.5);
});
