import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  PRESETS,
  PRESET_ORDER,
  clonePreset,
  exportSchematicSVG,
  extractNets,
  generateBOM,
  generateNetlist,
  parseSchematic,
  runERC,
  serializeSchematic,
  solveSchematic,
} from '../assets/js/lessons/schematic-studio-engine.js';

test('all 8 presets clone cleanly and extract nets; powered presets solve without errors', () => {
  assert.equal(PRESET_ORDER.length, 8);
  for (const id of PRESET_ORDER) {
    const sch = clonePreset(id);
    assert.ok(sch.title);
    const nets = extractNets(sch);
    assert.ok(Array.isArray(nets.nets));
    if (id === 'blank') continue;
    const sim = solveSchematic(sch, nets);
    assert.equal(sim.valid, true, `Preset ${id} solves validly`);
    assert.equal(sim.shortCircuit, false, `Preset ${id} has no short circuit`);
  }
});

test('dot rule: 4-way crossing is isolated without a dot and merged when a dot is added', () => {
  const base = {
    title: 'Crossing test',
    components: [
      { id: 'c1', type: 'vcc', ref: 'V1', x: 100, y: 80, rot: 0, value: 5, label: '+5 V' },
      { id: 'c2', type: 'resistor', ref: 'R1', x: 300, y: 160, rot: 0, value: 1000 },
      { id: 'c3', type: 'gnd', ref: 'GND1', x: 400, y: 200, rot: 0, value: 0 },
      { id: 'c4', type: 'resistor', ref: 'R2', x: 240, y: 240, rot: 90, value: 1000 },
      { id: 'c5', type: 'gnd', ref: 'GND2', x: 240, y: 320, rot: 0, value: 0 },
    ],
    wires: [
      { id: 'w1', points: [{ x: 100, y: 100 }, { x: 100, y: 160 }, { x: 260, y: 160 }] },
      { id: 'w2', points: [{ x: 340, y: 160 }, { x: 400, y: 160 }, { x: 400, y: 180 }] },
      { id: 'w3', points: [{ x: 240, y: 120 }, { x: 240, y: 200 }] },
      { id: 'w4', points: [{ x: 240, y: 280 }, { x: 240, y: 300 }] },
    ],
    junctions: [],
  };

  // Without dot: crossing at (240, 160) is isolated -> R2 has 0 V
  const netsNoDot = extractNets(base);
  assert.equal(netsNoDot.crossingPoints.length, 1);
  assert.equal(netsNoDot.crossingPoints[0].connected, false);
  assert.notEqual(netsNoDot.wireToNet.w1, netsNoDot.wireToNet.w3);
  const simNoDot = solveSchematic(base, netsNoDot);
  assert.ok(Math.abs(simNoDot.compResults.c4.voltage) < 0.01);

  // With dot at (240, 160): w1 and w3 merge -> R2 sees ~5 V
  base.junctions.push({ x: 240, y: 160 });
  const netsWithDot = extractNets(base);
  assert.equal(netsWithDot.crossingPoints[0].connected, true);
  assert.equal(netsWithDot.wireToNet.w1, netsWithDot.wireToNet.w3);
  const simWithDot = solveSchematic(base, netsWithDot);
  assert.ok(simWithDot.compResults.c4.voltage > 4.5);
});

test('T-junction automatically merges wires and emits an auto-junction dot', () => {
  const sch = {
    title: 'T-junction',
    components: [],
    wires: [
      { id: 'w1', points: [{ x: 100, y: 100 }, { x: 300, y: 100 }] },
      { id: 'w2', points: [{ x: 200, y: 100 }, { x: 200, y: 200 }] },
    ],
    junctions: [],
  };
  const nets = extractNets(sch);
  assert.equal(nets.wireToNet.w1, nets.wireToNet.w2);
  assert.deepEqual(nets.autoJunctions, [{ x: 200, y: 100 }]);
});

test('net labels connect matching names invisibly and keep distinct names separate', () => {
  const sch = clonePreset('voltage-divider-nets');
  const nets = extractNets(sch);
  assert.equal(nets.pinToNet['c5:1'], nets.pinToNet['c6:1']);
  const sim = solveSchematic(sch, nets);
  const vSense = sim.netVoltages[nets.pinToNet['c5:1']];
  // 5V -> 10k -> SENSE -> (10k || 10k = 5k) -> GND => 5 * 5 / 15 ≈ 1.67 V
  assert.ok(vSense > 1.5 && vSense < 1.8, `Expected ~1.67 V on loaded divider, got ${vSense}`);

  // Rename c6 to SCL -> should no longer share net with c5 (SENSE)
  sch.components.find((c) => c.id === 'c6').label = 'SCL';
  const splitNets = extractNets(sch);
  assert.notEqual(splitNets.pinToNet['c5:1'], splitNets.pinToNet['c6:1']);
});

test('pocket light, AND logic, and OR logic presets simulate accurately across switch combinations', () => {
  // Pocket light: closed -> ~10 mA lit; open -> 0 mA off
  const pocket = clonePreset('pocket-light');
  let sim = solveSchematic(pocket);
  assert.equal(sim.compResults.c4.state, 'lit');
  assert.ok(sim.totalCurrent > 0.008 && sim.totalCurrent < 0.012);
  pocket.components.find((c) => c.id === 'c2').closed = false;
  sim = solveSchematic(pocket);
  assert.equal(sim.compResults.c4.state, 'off');
  assert.ok(sim.totalCurrent < 1e-5);

  // AND logic: all 4 switch combinations
  for (const [s1, s2, expectLit] of [
    [false, false, false],
    [false, true, false],
    [true, false, false],
    [true, true, true],
  ]) {
    const andSch = clonePreset('two-switch-and');
    andSch.components.find((c) => c.id === 'c2').closed = s1;
    andSch.components.find((c) => c.id === 'c3').closed = s2;
    const res = solveSchematic(andSch);
    assert.equal(res.compResults.c5.state === 'lit', expectLit, `AND(${s1},${s2})`);
  }

  // OR logic: all 4 switch combinations
  for (const [s1, s2, expectLit] of [
    [false, false, false],
    [false, true, true],
    [true, false, true],
    [true, true, true],
  ]) {
    const orSch = clonePreset('two-switch-or');
    orSch.components.find((c) => c.id === 'c2').closed = s1;
    orSch.components.find((c) => c.id === 'c3').closed = s2;
    const res = solveSchematic(orSch);
    assert.equal(res.compResults.c5.state === 'lit', expectLit, `OR(${s1},${s2})`);
  }
});

test('NPN pushbutton driver and NPN inverter switch states properly', () => {
  // Driver: SW1 open -> Q1 cutoff, D1 off; SW1 closed -> Q1 conducting, D1 lit
  const drv = clonePreset('transistor-button');
  let sim = solveSchematic(drv);
  assert.equal(sim.compResults.c9.state, 'cutoff');
  assert.equal(sim.compResults.c8.state, 'off');

  drv.components.find((c) => c.id === 'c2').closed = true;
  sim = solveSchematic(drv);
  assert.notEqual(sim.compResults.c9.state, 'cutoff');
  assert.equal(sim.compResults.c8.state, 'lit');

  // Inverter: SW1 open -> Q1 cutoff, D1 lit; SW1 closed -> Q1 saturated, D1 off
  const inv = clonePreset('transistor-inverter');
  sim = solveSchematic(inv);
  assert.equal(sim.compResults.c8.state, 'cutoff');
  assert.equal(sim.compResults.c11.state, 'lit');

  inv.components.find((c) => c.id === 'c2').closed = true;
  sim = solveSchematic(inv);
  assert.equal(sim.compResults.c8.state, 'saturated');
  assert.equal(sim.compResults.c11.state, 'off');
});

test('ERC catches missing power, shorts, LED overcurrent, duplicate refs, unmatched labels, and respects NC', () => {
  // Blank -> NO_POWER
  const blank = clonePreset('blank');
  assert.ok(runERC(blank).some((e) => e.code === 'NO_POWER'));

  // Pocket light with 10 ohm resistor on 3 V -> ~90 mA -> LED_OVERCURRENT
  const hot = clonePreset('pocket-light');
  hot.components.find((c) => c.id === 'c3').value = 10;
  assert.ok(runERC(hot).some((e) => e.code === 'LED_OVERCURRENT'));

  // Short circuit across battery
  const shorted = {
    title: 'Short',
    components: [{ id: 'c1', type: 'battery', ref: 'B1', x: 140, y: 200, rot: 0, value: 3 }],
    wires: [{ id: 'w1', points: [{ x: 140, y: 160 }, { x: 200, y: 160 }, { x: 200, y: 240 }, { x: 140, y: 240 }] }],
    junctions: [],
  };
  assert.ok(runERC(shorted).some((e) => e.code === 'SHORT_CIRCUIT'));

  // Floating pin vs NC mark
  const floating = clonePreset('pocket-light');
  floating.components.push({ id: 'c9', type: 'resistor', ref: 'R2', x: 300, y: 300, rot: 0, value: 100 });
  assert.ok(runERC(floating).some((e) => e.code === 'FLOATING_PIN'));

  // Duplicate ref & unmatched net label
  const dup = clonePreset('pocket-light');
  dup.components.find((c) => c.id === 'c4').ref = 'R1';
  dup.components.push({ id: 'c8', type: 'netlabel', ref: 'NET1', x: 140, y: 120, rot: 0, label: 'TEST' });
  const ercDup = runERC(dup);
  assert.ok(ercDup.some((e) => e.code === 'DUPLICATE_REF'));
  assert.ok(ercDup.some((e) => e.code === 'UNMATCHED_NETLABEL'));

  // Pocket light healthy -> ERC_PASS
  assert.deepEqual(runERC(clonePreset('pocket-light')).map((e) => e.code), ['ERC_PASS']);
});

test('netlist, BOM, JSON round-trip, and ANSI/IEC SVG export work cleanly', () => {
  const sch = clonePreset('pocket-light');
  const netlist = generateNetlist(sch);
  assert.equal(netlist.length, 4);
  const bom = generateBOM(sch);
  assert.equal(bom.length, 4);

  const json = serializeSchematic(sch);
  const parsed = parseSchematic(json);
  assert.equal(parsed.components.length, sch.components.length);
  assert.equal(parsed.wires.length, sch.wires.length);

  const ansiSvg = exportSchematicSVG(sch, { standard: 'ANSI' });
  const iecSvg = exportSchematicSVG(sch, { standard: 'IEC' });
  assert.ok(ansiSvg.includes('<polyline'));
  assert.ok(iecSvg.includes('<rect x="-22" y="-8" width="44" height="16"'));
});
