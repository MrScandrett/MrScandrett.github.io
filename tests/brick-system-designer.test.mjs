import test from 'node:test';
import assert from 'node:assert/strict';

import { COLORS, PARTS, STARTER_KITS } from '../assets/js/brick-studio/brick-catalog.mjs';
import {
  analyzeLotEfficiency,
  bagPlanToHtmlBooklet,
  buildPartsList,
  canPlace,
  createProject,
  findLandingY,
  findLandingYFromSurface,
  getPartFootprint,
  mirrorBrickPlacement,
  occupiedCells,
  parseProject,
  partsListToCsv,
  planKitBags,
  serializeProject,
  supportReport,
} from '../assets/js/brick-studio/brick-model.mjs';
import {
  buildAssembledModelBodies,
  buildBrickPrintSoup,
  buildCalibrationTemplate,
  buildCompleteKitZip,
  buildPlateBodies,
  buildSprueKit,
  packPrintPlates,
} from '../assets/js/brick-studio/brick-print-templates.mjs';
import { bounds, edgeReport, readBinaryStl, signedVolume, write3mf, writeBinaryStl, writeGlb } from '../assets/js/fab-io.mjs';

test('all starter kits are collision-free and structurally grounded', () => {
  for (const kitId of Object.keys(STARTER_KITS)) {
    const project = createProject(kitId);
    const built = [];
    for (const brick of project.bricks) {
      const check = canPlace(built, brick, project.gridSize);
      assert.equal(check.ok, true, `${kitId}: brick ${brick.partId} failed placement: ${check.reason}`);
      built.push(brick);
    }
    const sup = supportReport(project.bricks);
    assert.equal(sup.floatingIds.length, 0, `${kitId}: expected 0 floating bricks`);
    assert.equal(sup.warnings.length, 0, `${kitId}: unexpected support warnings: ${sup.warnings.join('; ')}`);
  }
});

test('footprint rotation and L-corner occupancy behave accurately', () => {
  const f0 = getPartFootprint('brick-2x4', 0);
  assert.equal(f0.spanX, 4);
  assert.equal(f0.spanZ, 2);
  assert.equal(f0.cells.length, 8);

  const f90 = getPartFootprint('brick-2x4', 90);
  assert.equal(f90.spanX, 2);
  assert.equal(f90.spanZ, 4);

  const corner0 = getPartFootprint('corner-2x2', 0);
  assert.equal(corner0.cells.length, 3);
  const cornerBricks = occupiedCells({ id: 1, partId: 'corner-2x2', colorId: 'red', x: 2, y: 0, z: 3, rot: 0 });
  assert.equal(cornerBricks.length, 9); // 3 studs x 3 plates
});

test('findLandingY stacks cleanly and supportReport catches floating bricks', () => {
  const bricks = [
    { id: 1, partId: 'plate-2x4', colorId: 'lbg', x: 4, y: 0, z: 4, rot: 0 },
  ];
  const y1 = findLandingY(bricks, 'brick-2x2', 4, 4, 0);
  assert.equal(y1, 1);

  const yFloor = findLandingY(bricks, 'brick-2x2', 0, 0, 0);
  assert.equal(yFloor, 0);

  const withFloating = [
    ...bricks,
    { id: 2, partId: 'brick-2x2', colorId: 'red', x: 0, y: 4, z: 0, rot: 0 },
  ];
  const sup = supportReport(withFloating);
  assert.deepEqual(sup.floatingIds, [2]);
});

test('project serialization round-trips without losing brick data', () => {
  const orig = createProject('rover');
  const json = serializeProject(orig);
  const parsed = parseProject(json);
  assert.equal(parsed.name, orig.name);
  assert.equal(parsed.bricks.length, orig.bricks.length);
  assert.deepEqual(
    parsed.bricks.map((b) => [b.partId, b.colorId, b.x, b.y, b.z, b.rot]),
    orig.bricks.map((b) => [b.partId, b.colorId, b.x, b.y, b.z, b.rot])
  );
});

test('BOM aggregates lots, masses, and outputs valid CSV', () => {
  const proj = createProject('lighthouse');
  const plan = planKitBags(proj.bricks, { strategy: 'phase', targetPerBag: 12 });
  const bom = buildPartsList(proj.bricks, { bagMap: plan.bagByBrickId });
  assert.equal(bom.summary.totalPieces, proj.bricks.length);
  assert.ok(bom.summary.uniqueLots > 0 && bom.summary.uniqueLots <= bom.summary.totalPieces);
  assert.ok(bom.summary.totalMassG > 0);

  const csv = partsListToCsv(bom);
  const lines = csv.trim().split('\n');
  assert.equal(lines.length, bom.items.length + 1);
  assert.ok(lines[0].startsWith('Part Code,Part Name,Category'));
});

test('kit bagging covers every brick once and phase strategy has zero order conflicts', () => {
  const proj = createProject('lighthouse');
  for (const strategy of ['phase', 'color', 'type']) {
    const plan = planKitBags(proj.bricks, { strategy, targetPerBag: 12 });
    const seen = new Set();
    for (const bag of plan.bags) {
      for (const step of bag.steps) {
        for (const id of step.brickIds) {
          assert.equal(seen.has(id), false, `${strategy}: duplicate brick id ${id}`);
          seen.add(id);
        }
      }
    }
    assert.equal(seen.size, proj.bricks.length, `${strategy}: every brick must be assigned`);
    if (strategy === 'phase') {
      assert.equal(plan.metrics.dependencyViolations, 0);
    }
  }
});

test('every catalog brick builds a watertight outward-wound Z-up mesh on Z = 0', () => {
  for (const part of PARTS) {
    for (const underside of ['hollow', 'solid']) {
      const soup = buildBrickPrintSoup(part.id, { clearance: 0.15, scale: 1, underside });
      const rep = edgeReport(soup);
      assert.equal(rep.watertight, true, `${part.id} (${underside}) not watertight: ${JSON.stringify(rep)}`);
      assert.ok(signedVolume(soup) > 0, `${part.id} (${underside}) must have positive signed volume`);
      const b = bounds(soup);
      assert.ok(Math.abs(b.min[2]) < 1e-4, `${part.id} (${underside}) must rest on Z = 0, got ${b.min[2]}`);
    }
  }
});

test('calibration strip, packed plates, sprue kit, assembled model, and complete ZIP export cleanly', () => {
  const calib = buildCalibrationTemplate({ clearance: 0.15 });
  assert.equal(edgeReport(calib.soup).watertight, true);
  assert.equal(calib.fit.fits, true);

  const proj = createProject('cottage');
  const packed = packPrintPlates(proj.bricks, { printerKey: 'makerbot-sketch-large' });
  assert.ok(packed.plates.length >= 1);
  const plateBodies = buildPlateBodies(packed.plates[0], {});
  assert.equal(plateBodies.length, packed.plates[0].placements.length);

  const sprue = buildSprueKit(packed.plates[0], { printerKey: 'makerbot-sketch-large' });
  assert.equal(edgeReport(sprue.soup).watertight, true);
  assert.equal(sprue.gateCount, packed.plates[0].placements.length);

  const stlBuf = writeBinaryStl(sprue.soup, 'Sprue Test');
  const back = readBinaryStl(stlBuf);
  assert.equal(back.length, sprue.soup.length);

  const assembled = buildAssembledModelBodies(proj.bricks, {});
  const mf = write3mf(assembled, { title: proj.name });
  assert.equal(mf[0], 0x50);
  assert.equal(mf[1], 0x4b);

  const glb = new Uint8Array(writeGlb(assembled));
  assert.equal(String.fromCharCode(glb[0], glb[1], glb[2], glb[3]), 'glTF');

  const plan = planKitBags(proj.bricks, { strategy: 'phase' });
  const bom = buildPartsList(proj.bricks, { bagMap: plan.bagByBrickId });
  const zip = buildCompleteKitZip(proj, bom, plan, {});
  assert.equal(zip.bytes[0], 0x50);
  assert.equal(zip.bytes[1], 0x4b);
  assert.ok(zip.fileList.includes('00-calibration-test.stl'));
  assert.ok(zip.fileList.includes('parts-list.csv'));
  assert.ok(zip.fileList.includes('bagging-and-build-guide.md'));
  assert.ok(zip.fileList.includes('assembly-booklet.html'));
  assert.ok(zip.fileList.includes('assembled-display-model.3mf'));
});

test('expanded catalog and clearance sensitivity behave accurately', () => {
  assert.equal(PARTS.length, 36);
  assert.equal(COLORS.length, 18);
  assert.ok(STARTER_KITS.starfighter);

  const tight = buildBrickPrintSoup('brick-1x2', { clearance: 0.1, underside: 'hollow' });
  const loose = buildBrickPrintSoup('brick-1x2', { clearance: 0.2, underside: 'hollow' });
  assert.equal(edgeReport(tight).watertight, true);
  assert.equal(edgeReport(loose).watertight, true);
  // Larger clearance narrows the walls & center clutch pin, reducing solid volume
  assert.ok(signedVolume(tight) > signedVolume(loose), 'hollow brick volume must respond to clearance');

  const packed = packPrintPlates(createProject('starfighter').bricks, { printerKey: 'makerbot-sketch-large' });
  assert.ok(packed.plates[0].bedUtilizationPct > 0 && packed.plates[0].bedUtilizationPct < 100);
  assert.ok(packed.plates[0].estFilamentM > 0);
});

test('mirrorBrickPlacement and findLandingYFromSurface support symmetry and overhang building', () => {
  const sym = mirrorBrickPlacement({ partId: 'brick-2x4', colorId: 'red', x: 2, y: 0, z: 4, rot: 0 });
  assert.equal(sym.brick.x, 10);
  assert.equal(sym.brick.rot, 0);
  assert.equal(sym.overlapsPrimary, false);

  const centerOverlap = mirrorBrickPlacement({ partId: 'brick-2x4', colorId: 'red', x: 6, y: 0, z: 4, rot: 0 });
  assert.equal(centerOverlap.overlapsPrimary, true);

  const slope90 = mirrorBrickPlacement({ partId: 'slope-1x2', colorId: 'azure', x: 3, y: 2, z: 7, rot: 90 });
  assert.equal(slope90.brick.x, 11);
  assert.equal(slope90.brick.rot, 270);

  const corner0 = mirrorBrickPlacement({ partId: 'corner-2x2', colorId: 'white', x: 1, y: 0, z: 5, rot: 0 });
  assert.equal(corner0.brick.rot, 90);
  const corner180 = mirrorBrickPlacement({ partId: 'corner-2x2', colorId: 'white', x: 1, y: 0, z: 5, rot: 180 });
  assert.equal(corner180.brick.rot, 270);

  // Place a brick on top of a floor plate under an elevated overhang bridge without jumping to the roof
  const overhangScene = [
    { id: 1, partId: 'plate-4x4', colorId: 'tan', x: 6, y: 0, z: 6, rot: 0 },
    { id: 2, partId: 'brick-1x1', colorId: 'brown', x: 6, y: 1, z: 6, rot: 0 },
    { id: 3, partId: 'plate-4x4', colorId: 'tan', x: 6, y: 4, z: 6, rot: 0 },
  ];
  assert.equal(findLandingY(overhangScene, 'plate-1x2', 7, 6, 0), 5);
  const yUnderBridge = findLandingYFromSurface(overhangScene, 'plate-1x2', 7, 6, 0, 1);
  assert.equal(yUnderBridge, 1, 'should land under overhang bridge at y=1 instead of jumping to roof y=5');
});

test('analyzeLotEfficiency and bagPlanToHtmlBooklet output valid metrics and HTML', () => {
  const proj = createProject('starfighter');
  const plan = planKitBags(proj.bricks, { strategy: 'phase', targetPerBag: 12 });
  const bom = buildPartsList(proj.bricks, { bagMap: plan.bagByBrickId });
  const eff = analyzeLotEfficiency(bom);
  assert.equal(eff.totalLots, bom.summary.uniqueLots);
  assert.ok(eff.colorBreakdown.length > 0);
  const pctSum = eff.colorBreakdown.reduce((s, c) => s + c.percent, 0);
  assert.ok(pctSum > 99 && pctSum <= 101);

  const html = bagPlanToHtmlBooklet(proj, bom, plan);
  assert.ok(html.includes('<!doctype html>'));
  assert.ok(html.includes('Micro Starfighter'));
  assert.ok(html.includes('<svg'));
  assert.ok(html.includes('window.print()'));
});
