import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOOTPRINTS,
  PRESET_ORDER,
  buildRoutedSegment,
  buildZipBytes,
  clonePreset,
  computeConnectivity,
  estimateBoardCost,
  exportBoardSVG,
  generateBOM,
  generateBOMCSV,
  generateCentroidCSV,
  generateManufacturingFiles,
  getAllPads,
  ipc2221MaxCurrent,
  ipc2221TraceCalc,
  parseProject,
  runDRC,
  serializeProject,
} from '../assets/js/lessons/pcb-maker-engine.js';

test('all shipped finished startup presets pass DRC with zero errors and warnings', () => {
  for (const key of ['smart_plant', 'led_badge', 'macro_synth', 'power_module', 'blank']) {
    const drc = runDRC(clonePreset(key));
    assert.equal(drc.errors, 0, `${key} had DRC errors: ${JSON.stringify(drc.issues)}`);
    assert.equal(drc.warnings, 0, `${key} had DRC warnings: ${JSON.stringify(drc.issues)}`);
  }
});

test('challenge_route preset starts with unrouted airwires and clears once routed', () => {
  const proj = clonePreset('challenge_route');
  const drc = runDRC(proj);
  assert.ok(drc.errors > 0, 'challenge preset should have unrouted nets');
  assert.ok(drc.connectivity.ratsnest.length > 0, 'ratsnest should contain airwires');
  assert.ok(PRESET_ORDER.includes('challenge_route'));
});

test('DRC detects crossing short circuits on same copper layer', () => {
  const proj = clonePreset('blank');
  proj.traces.push(
    { id: 't1', layer: 'F.Cu', width: 0.4, net: 'NET_A', points: [{ x: 10, y: 20 }, { x: 40, y: 20 }] },
    { id: 't2', layer: 'F.Cu', width: 0.4, net: 'NET_B', points: [{ x: 25, y: 10 }, { x: 25, y: 30 }] },
  );
  const drc = runDRC(proj);
  assert.ok(drc.issues.some((i) => i.code === 'CLEARANCE' && i.severity === 'error'));
});

test('separate copper layers do not short when crossing', () => {
  const proj = clonePreset('blank');
  proj.traces.push(
    { id: 't1', layer: 'F.Cu', width: 0.4, net: 'NET_A', points: [{ x: 10, y: 20 }, { x: 40, y: 20 }] },
    { id: 't2', layer: 'B.Cu', width: 0.4, net: 'NET_B', points: [{ x: 25, y: 10 }, { x: 25, y: 30 }] },
  );
  const drc = runDRC(proj);
  assert.ok(!drc.issues.some((i) => i.code === 'CLEARANCE'));
});

test('buildRoutedSegment produces 45-degree chamfered corner points', () => {
  const pts = buildRoutedSegment({ x: 0, y: 0 }, { x: 10, y: 4 }, '45', false);
  assert.equal(pts.length, 3);
  assert.deepEqual(pts[0], { x: 0, y: 0 });
  assert.deepEqual(pts[1], { x: 4, y: 4 });
  assert.deepEqual(pts[2], { x: 10, y: 4 });
});

test('sw_tact internal bridges connect pins 1-2 and 3-4 automatically', () => {
  const proj = clonePreset('blank');
  proj.components.push({
    id: 'sw1', ref: 'SW1', type: 'sw_tact', value: 'BTN', x: 30, y: 20, rot: 0, side: 'F',
    padNets: { '1': 'KEY', '2': 'KEY', '3': 'GND', '4': 'GND' },
  });
  const conn = computeConnectivity(proj);
  const keyNet = conn.nets.find((n) => n.name === 'KEY');
  assert.ok(keyNet?.routed, 'SW1 pins 1 and 2 should be internally connected');
});

test('IPC-2221 calculator scales monotonically with current and copper weight', () => {
  const w1 = ipc2221TraceCalc({ currentAmps: 0.5, copperOz: 1 });
  const w2 = ipc2221TraceCalc({ currentAmps: 2.0, copperOz: 1 });
  const w2oz = ipc2221TraceCalc({ currentAmps: 2.0, copperOz: 2 });
  assert.ok(w2.minWidthMm > w1.minWidthMm);
  assert.ok(w2oz.minWidthMm < w2.minWidthMm);
  assert.ok(ipc2221MaxCurrent({ widthMm: 1.0, copperOz: 1 }) > ipc2221MaxCurrent({ widthMm: 0.3, copperOz: 1 }));
});

test('BOM, unit economics, Gerber, Excellon, CSV, SVG, and ZIP exports are valid', () => {
  const proj = clonePreset('smart_plant');
  const bom = generateBOM(proj);
  assert.ok(bom.length >= 6);
  const econ = estimateBoardCost(proj);
  assert.equal(econ.tiers.length, 3);
  assert.ok(econ.tiers[2].unitTotal < econ.tiers[0].unitTotal, 'volume production should be cheaper per unit than prototype');

  const pkg = generateManufacturingFiles(proj);
  const keys = Object.keys(pkg.files);
  assert.ok(keys.some((k) => k.endsWith('-F_Cu.gtl')));
  assert.ok(keys.some((k) => k.endsWith('-B_Cu.gbl')));
  assert.ok(keys.some((k) => k.endsWith('-Edge_Cuts.gm1')));
  assert.ok(keys.some((k) => k.endsWith('-PTH.drl')));
  assert.ok(pkg.files[`${pkg.slug}-F_Cu.gtl`].includes('%FSLAX44Y44*%'));
  assert.ok(pkg.files[`${pkg.slug}-F_Cu.gtl`].includes('M02*'));
  assert.ok(pkg.files[`${pkg.slug}-PTH.drl`].includes('M48'));
  assert.ok(pkg.files[`${pkg.slug}-PTH.drl`].includes('M30'));

  const zipBytes = buildZipBytes(pkg.files);
  // ZIP local file header magic bytes PK\x03\x04
  assert.equal(zipBytes[0], 0x50);
  assert.equal(zipBytes[1], 0x4b);
  assert.equal(zipBytes[2], 0x03);
  assert.equal(zipBytes[3], 0x04);

  assert.ok(generateBOMCSV(proj).startsWith('Ref,Value,Footprint,Mount,Qty'));
  assert.ok(generateCentroidCSV(proj).startsWith('Designator,Mid X (mm)'));
  assert.ok(exportBoardSVG(proj).includes('<svg'));
});

test('JSON serialize/parse round-trips cleanly and footprint library is well-formed', () => {
  const proj = clonePreset('macro_synth');
  const round = parseProject(serializeProject(proj));
  assert.equal(round.board.title, proj.board.title);
  assert.equal(round.components.length, proj.components.length);
  assert.equal(round.traces.length, proj.traces.length);
  assert.ok(getAllPads(round).length > 20);
  for (const fp of Object.values(FOOTPRINTS)) {
    assert.ok(fp.bodyW > 0 && fp.bodyH > 0 && fp.pads.length > 0);
  }
});

test('a saved project opens exactly as it was, including parts at 0 and square corners', () => {
  for (const key of PRESET_ORDER) {
    const project = clonePreset(key);
    if (project.components[0]) Object.assign(project.components[0], { x: 0, y: 0 });
    project.board.cornerRadius = 0;
    const once = serializeProject(parseProject(serializeProject(project)));
    const again = JSON.parse(once);
    assert.deepEqual(again.components.map((c) => [c.id, c.x, c.y, c.rot, c.side]), project.components.map((c) => [c.id, c.x, c.y, c.rot || 0, c.side || 'F']), key);
    assert.equal(again.board.cornerRadius, 0);
    assert.equal(serializeProject(parseProject(once)), once);
  }
  const older = clonePreset('blank');
  delete older.board.cornerRadius;
  assert.equal(parseProject(serializeProject(older)).board.cornerRadius, 2);
});
