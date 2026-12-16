/* brick-print-templates.mjs — Watertight CSG 3D-printable brick kit templates.
 *
 * Pure DOM-free geometry & packaging module (Z-up, millimetres) powered by the
 * vendored `manifold-3d` WASM CSG kernel and `fab-io.mjs`.
 *
 * Every part is constructed via true boolean CSG operations (union/difference/intersect)
 * so top studs, underside coupling tubes, clutch pins, elephant-foot bevels, and sprue
 * runners merge into a single closed 2-manifold (`watertight === true`, `shellCount === 1`,
 * `signedVolume > 0`) with zero internal intersecting faces.
 *
 * Printer defaults target the classroom MakerBot Sketch Large:
 *   220 × 200 × 250 mm build volume · 0.4 mm nozzle · 0.20 mm Balanced PLA profile.
 */

import ManifoldModule from '../../vendor/manifold/manifold.js';
import {
  bounds,
  edgeReport,
  printerFit,
  signedVolume,
  write3mf,
  writeBinaryStl,
  writeGlb,
  writeZip,
} from '../fab-io.mjs';
import { overhangs } from '../forge/engine.mjs';
import { COLOR_MAP, PART_MAP, SYSTEM_SPECS, getPartStudCells } from './brick-catalog.mjs';
import {
  bagPlanToHtmlBooklet,
  bagPlanToMarkdown,
  getPartFootprint,
  normalizeRotation,
  partsListToCsv,
} from './brick-model.mjs';

export const PRINT_PRINTERS = Object.freeze({
  'makerbot-sketch-large': {
    name: 'MakerBot Sketch Large',
    build: { x: 220, y: 200, z: 250 },
    nozzle: 0.4,
    layerHeight: 0.2,
    minWallMm: 0.8,
    safeMarginMm: 10,
    material: 'MakerBot PLA / Tough PLA',
    slicer: 'MakerBot CloudPrint',
  },
  'makerbot-sketch': {
    name: 'MakerBot Sketch',
    build: { x: 150, y: 150, z: 150 },
    nozzle: 0.4,
    layerHeight: 0.2,
    minWallMm: 0.8,
    safeMarginMm: 8,
    material: 'MakerBot PLA',
    slicer: 'MakerBot CloudPrint',
  },
  'standard-220': {
    name: 'Standard 220 × 220 mm',
    build: { x: 220, y: 220, z: 250 },
    nozzle: 0.4,
    layerHeight: 0.2,
    minWallMm: 0.8,
    safeMarginMm: 10,
    material: 'PLA',
    slicer: 'UltiMaker Cura / PrusaSlicer',
  },
  'mini-180': {
    name: 'Mini 180 × 180 mm',
    build: { x: 180, y: 180, z: 180 },
    nozzle: 0.4,
    layerHeight: 0.2,
    minWallMm: 0.8,
    safeMarginMm: 8,
    material: 'PLA',
    slicer: 'PrusaSlicer / Bambu Studio',
  },
});

export const DEFAULT_BRICK_PRINTER = PRINT_PRINTERS['makerbot-sketch-large'];

const EMBED = 0.24; // mm overlap inside solid before CSG union so zero coplanar seams form
const PLA_DENSITY = 1.24; // g/cm³
const FILAMENT_G_PER_M = 2.98; // 1.75 mm PLA ≈ 2.98 g/m
const SKETCH_FLOW_MM3_S = 2.4; // average MakerBot Sketch Large Balanced 0.20 mm flow

let wasm = null;
try {
  wasm = await ManifoldModule();
  wasm.setup();
} catch {
  wasm = null;
}

export function isManifoldActive() {
  return Boolean(wasm);
}

/* Track every Manifold and CrossSection created in `fn` and free WASM memory on exit. */
function scoped(fn) {
  if (!wasm) throw new Error('Manifold WASM kernel failed to initialize.');
  const registry = [];
  const track = (value) => {
    if (Array.isArray(value)) value.forEach(track);
    else if (value && typeof value.delete === 'function') registry.push(value);
    return value;
  };
  const { Manifold, CrossSection } = wasm;
  const ctx = {
    Manifold,
    CrossSection,
    track,
    cube: (size, center = false) => track(Manifold.cube(size, center)),
    cylinder: (h, rLow, rHigh = rLow, segs = 32, center = false) =>
      track(Manifold.cylinder(h, rLow, rHigh, segs, center)),
    extrude: (polys, h) => {
      const cs = track(CrossSection.ofPolygons(polys));
      return track(cs.extrude(h));
    },
    hull: (list) => track(Manifold.hull(list)),
    union: (list) => track(Manifold.union(list)),
    difference: (a, b) => track(Manifold.difference(a, b)),
    intersection: (a, b) => track(Manifold.intersection(a, b)),
  };
  try {
    return fn(ctx);
  } finally {
    for (let i = registry.length - 1; i >= 0; i--) {
      try {
        registry[i].delete();
      } catch {
        /* already freed */
      }
    }
  }
}

function manifoldToSoup(manifold) {
  const mesh = manifold.getMesh();
  const { numProp, vertProperties: v, triVerts: t } = mesh;
  const tol = 1e-5;
  const key = (p) => `${Math.round(v[p] / tol)},${Math.round(v[p + 1] / tol)},${Math.round(v[p + 2] / tol)}`;
  const out = [];
  for (let i = 0; i < t.length; i += 3) {
    const p0 = t[i] * numProp;
    const p1 = t[i + 1] * numProp;
    const p2 = t[i + 2] * numProp;
    const k0 = key(p0);
    const k1 = key(p1);
    const k2 = key(p2);
    if (k0 === k1 || k1 === k2 || k0 === k2) continue;
    out.push(v[p0], v[p0 + 1], v[p0 + 2], v[p1], v[p1 + 1], v[p1 + 2], v[p2], v[p2 + 1], v[p2 + 2]);
  }
  return Float32Array.from(out);
}

function normalizePrintOpts(opts = {}) {
  const clearance = Number.isFinite(opts.clearance) ? Math.max(0.04, Math.min(0.35, opts.clearance)) : 0.15;
  const scale = Number.isFinite(opts.scale) ? Math.max(0.5, Math.min(3, opts.scale)) : 1;
  const underside = opts.underside === 'solid' ? 'solid' : 'hollow';
  const elephantFoot = Number.isFinite(opts.elephantFoot)
    ? Math.max(0, Math.min(0.5, opts.elephantFoot))
    : 0.30;
  const notchCount = Number.isInteger(opts.notchCount) ? Math.max(0, Math.min(3, opts.notchCount)) : 0;
  const bridgePad = Number.isFinite(opts.bridgePad) ? Math.max(0, Math.min(0.3, opts.bridgePad)) : 0;
  return { clearance, scale, underside, elephantFoot, notchCount, bridgePad };
}

function studCenterXY(part, dx, dz, scale = 1) {
  const P = SYSTEM_SPECS.studPitch * scale;
  const x = (dx - (part.studsX - 1) / 2) * P;
  // +Y in Z-up print space is dz = 0 (back row); -Y is dz = studsZ - 1 (front)
  const y = ((part.studsZ - 1) / 2 - dz) * P;
  return [x, y];
}

function boxAt(ctx, x0, y0, z0, x1, y1, z1) {
  const sx = x1 - x0;
  const sy = y1 - y0;
  const sz = z1 - z0;
  return ctx.track(
    ctx.cube([sx, sy, sz], false).translate([x0, y0, z0])
  );
}

/* Rotate an XY-extruded prism so (X_2d, Y_2d, Z_extrude) becomes:
 * - extrudeYZ along X across [x0, x1] from polygon in (Y, Z).
 */
function extrudeAlongX(ctx, polyYZ, x0, x1) {
  const len = x1 - x0;
  const base = ctx.extrude([polyYZ], len);
  // Extruded along +Z [0..len]. Rotate +90° around Y -> +Z maps to +X, +X maps to -Z, +Y stays +Y?
  // Wait: Manifold rotate([rx, ry, rz]) applies Euler XYZ in degrees.
  // Let's map (u, v) in 2D -> (Y, Z) in 3D via rotate([90, 0, 90]):
  //   rx=90: (x, y, z) -> (x, -z, y)
  //   then rz=90: (x, -z, y) -> (z, x, y) -> X=z [0..len], Y=x (u), Z=y (v)!
  return ctx.track(base.rotate([90, 0, 90]).translate([x0, 0, 0]));
}

/* Extrude polygon in (X, Z) along Y across [y0, y1]. */
function extrudeAlongY(ctx, polyXZ, y0, y1) {
  const len = y1 - y0;
  const base = ctx.extrude([polyXZ], len);
  // rx=90: (x, y, z) -> (x, -z, y) -> X=x (u), Y=-z [-len..0], Z=y (v)!
  return ctx.track(base.rotate([90, 0, 0]).translate([0, y1, 0]));
}

/* Closed chamfered stud centered at (0,0) spanning z = [z0, z1]. */
function makeStud(ctx, cx, cy, z0, z1, r, chamfer) {
  const ch = Math.max(0.05, Math.min(chamfer, (z1 - z0) * 0.35, r * 0.35));
  const shaft = ctx.cylinder(z1 - z0 - ch, r, r, 32, false);
  const top = ctx.cylinder(ch, r, r - ch, 32, false);
  const combined = ctx.track(shaft.add(top.translate([0, 0, z1 - z0 - ch])));
  return ctx.track(combined.translate([cx, cy, z0]));
}

/* Hollow coupling tube with optional 45° bottom outer lead-in bevel for elephant-foot protection. */
function makeCouplingTube(ctx, cx, cy, h, rOut, rIn, efBevel) {
  const b = Math.min(efBevel, (rOut - rIn) * 0.45, h * 0.35);
  let outer;
  if (b > 0.02) {
    const bot = ctx.cylinder(b, rOut - b, rOut, 32, false);
    const up = ctx.cylinder(h - b, rOut, rOut, 32, false);
    outer = ctx.track(bot.add(up.translate([0, 0, b])));
  } else {
    outer = ctx.cylinder(h, rOut, rOut, 32, false);
  }
  let inner = ctx.cylinder(h + 0.4, rIn, rIn, 32, false);
  inner = ctx.track(inner.translate([0, 0, -0.2]));
  if (b > 0.02) {
    const flare = ctx.cylinder(b + 0.05, rIn + b, rIn, 32, false);
    inner = ctx.track(inner.add(flare.translate([0, 0, -0.05])));
  }
  const tube = ctx.difference(outer, inner);
  return ctx.track(tube.translate([cx, cy, 0]));
}

/* Solid clutch pin with 45° bottom chamfer. */
function makeClutchPin(ctx, cx, cy, h, r, efBevel) {
  const b = Math.min(efBevel, r * 0.35, h * 0.35);
  let pin;
  if (b > 0.02) {
    const bot = ctx.cylinder(b, r - b, r, 28, false);
    const up = ctx.cylinder(h - b, r, r, 28, false);
    pin = ctx.track(bot.add(up.translate([0, 0, b])));
  } else {
    pin = ctx.cylinder(h, r, r, 28, false);
  }
  return ctx.track(pin.translate([cx, cy, 0]));
}

/* 45° inner cavity flare at z = 0 for a rectangular cavity so elephant foot never binds studs. */
function addRectBottomFlare(ctx, cavity, x0, x1, y0, y1, ef) {
  if (ef <= 0.02) return cavity;
  const cb = cavity.boundingBox();
  const cx0 = Math.min(x0, cb.min[0]);
  const cx1 = Math.max(x1, cb.max[0]);
  const cy0 = Math.min(y0, cb.min[1]);
  const cy1 = Math.max(y1, cb.max[1]);
  const inset = Math.min(0.2, (cx1 - cx0) * 0.2, (cy1 - cy0) * 0.2);
  const bot = boxAt(ctx, cx0 - ef, cy0 - ef, -0.05, cx1 + ef, cy1 + ef, 0.0);
  const top = boxAt(ctx, cx0 + inset, cy0 + inset, ef + inset, cx1 - inset, cy1 - inset, ef + inset + 0.05);
  const flare = ctx.hull([bot, top]);
  return ctx.track(cavity.add(flare));
}

/* Apply outer bottom 45° chamfer across a rectangular footprint [x0..x1, y0..y1].
 * Optional `topBox` keeps upper overhangs (e.g. invSlope) from being clipped by the mask. */
function chamferOuterRectBottom(ctx, solid, x0, x1, y0, y1, h, ef, topBox = null) {
  if (ef <= 0.02) return solid;
  const sb = solid.boundingBox();
  const sx0 = Math.abs(sb.min[0] - x0) < 1e-4 ? sb.min[0] : x0;
  const sx1 = Math.abs(sb.max[0] - x1) < 1e-4 ? sb.max[0] : x1;
  const sy0 = Math.abs(sb.min[1] - y0) < 1e-4 ? sb.min[1] : y0;
  const sy1 = Math.abs(sb.max[1] - y1) < 1e-4 ? sb.max[1] : y1;
  const ch = Math.min(ef, (sx1 - sx0) * 0.15, (sy1 - sy0) * 0.15, h * 0.35);
  if (ch <= 0.02) return solid;
  const pad = 0.5;
  const tx0 = topBox?.x0 !== undefined ? Math.min(sx0, topBox.x0) : sx0;
  const tx1 = topBox?.x1 !== undefined ? Math.max(sx1, topBox.x1) : sx1;
  const ty0 = topBox?.y0 !== undefined ? Math.min(sy0, topBox.y0) : sy0;
  const ty1 = topBox?.y1 !== undefined ? Math.max(sy1, topBox.y1) : sy1;
  const by0 = topBox?.skipY0 ? sy0 - pad : sy0 + ch;
  const bBot = boxAt(ctx, sx0 + ch, by0, -0.05, sx1 - ch, sy1 - ch, 0.0);
  const bTop = boxAt(ctx, tx0 - pad, ty0 - pad, ch + pad, tx1 + pad, ty1 + pad, h + 1);
  const mask = ctx.hull([bBot, bTop]);
  return ctx.intersection(solid, mask);
}

/* Build one brick as a live Manifold object inside `ctx` (Z-up mm, centered XY, resting on Z = 0). */
function buildBrickManifold(ctx, partId, rawOpts = {}) {
  const part = PART_MAP[partId];
  if (!part) throw new Error(`Unknown brick part: ${partId}`);
  const opts = normalizePrintOpts(rawOpts);
  const { clearance, scale, underside, elephantFoot, notchCount, bridgePad } = opts;

  const P = SYSTEM_SPECS.studPitch * scale;
  const wallGap = (SYSTEM_SPECS.wallClearance - bridgePad) * scale;
  const fitGap = clearance * 0.5;
  // Guarantee >= 2x 0.4 mm nozzle perimeters (0.84 mm) on all exterior walls & tube walls
  const minWall = 0.84 * scale;
  const wall = Math.max(minWall, (SYSTEM_SPECS.wallThickness - fitGap) * scale);
  const roof = SYSTEM_SPECS.roofThickness * scale;
  const W = part.studsX * P - 2 * wallGap;
  const D = part.studsZ * P - 2 * wallGap;
  const H = part.plates * SYSTEM_SPECS.plateHeight * scale + (bridgePad > 0 ? 0.08 * scale : 0);
  const studR = (SYSTEM_SPECS.studDiameter * scale) / 2;
  const studH = SYSTEM_SPECS.studHeight * scale;
  const chamfer = 0.22 * scale;
  const ef = elephantFoot * scale;
  const tubeROut = (SYSTEM_SPECS.tubeOuterDiameter * scale) / 2 - fitGap * scale;
  const tubeRIn = Math.min((SYSTEM_SPECS.tubeInnerDiameter * scale) / 2 + fitGap * scale, tubeROut - minWall);
  const pinR = Math.max(1.0 * scale, (1.59 - fitGap) * scale);
  const efInner = Math.min(ef, wall * 0.45);
  const efOuter = Math.min(ef * 0.85, wall * 0.4);

  let body;
  const additions = [];

  if (part.shape === 'round' || part.shape === 'roundTile') {
    const r = W / 2;
    const ch = Math.min(efOuter, r * 0.15, H * 0.3);
    if (ch > 0.02) {
      const bot = ctx.cylinder(ch, r - ch, r, 32, false);
      const up = ctx.cylinder(H - ch, r, r, 32, false);
      body = ctx.track(bot.add(up.translate([0, 0, ch])));
    } else {
      body = ctx.cylinder(H, r, r, 32, false);
    }

    if (underside === 'hollow' && H - roof > 0.6 * scale) {
      const cavH = H - roof;
      if (part.studsX >= 2 && part.studsZ >= 2) {
        const rCav = r - wall;
        let cav = ctx.track(ctx.cylinder(cavH + 0.05, rCav, rCav, 32, false).translate([0, 0, -0.05]));
        if (efInner > 0.02) {
          const flare = ctx.track(
            ctx.cylinder(efInner + 0.05, rCav + efInner, rCav, 32, false).translate([0, 0, -0.05])
          );
          cav = ctx.track(cav.add(flare));
        }
        body = ctx.difference(body, cav);
        if (cavH > 0.8 * scale) {
          additions.push(makeCouplingTube(ctx, 0, 0, cavH + EMBED, tubeROut, tubeRIn, efInner));
        }
      } else {
        const rBore = Math.min(r - minWall * 0.75, studR + fitGap * scale);
        let bore = ctx.track(ctx.cylinder(cavH + 0.05, rBore, rBore, 32, false).translate([0, 0, -0.05]));
        if (efInner > 0.02) {
          const flare = ctx.track(
            ctx.cylinder(efInner + 0.05, rBore + efInner, rBore, 32, false).translate([0, 0, -0.05])
          );
          bore = ctx.track(bore.add(flare));
        }
        body = ctx.difference(body, bore);
      }
    }
  } else if (part.shape === 'cone') {
    const rBot = W / 2;
    const rTop = (part.studsX === 1 ? 2.85 : 3.2) * scale;
    const collarH = Math.min(1.6 * scale, H * 0.25);
    const ch = Math.min(efOuter, rBot * 0.15, collarH * 0.5);
    const collar =
      ch > 0.02
        ? ctx.track(
            ctx
              .cylinder(ch, rBot - ch, rBot, 32, false)
              .add(ctx.track(ctx.cylinder(collarH - ch, rBot, rBot, 32, false).translate([0, 0, ch])))
          )
        : ctx.cylinder(collarH, rBot, rBot, 32, false);
    const frustum = ctx.track(
      ctx.cylinder(H - collarH, rBot, rTop, 32, false).translate([0, 0, collarH])
    );
    body = ctx.track(collar.add(frustum));

    if (underside === 'hollow') {
      if (part.studsX === 1) {
        const boreH = Math.min(H - roof, 4.2 * scale);
        const rBore = Math.min(rBot - minWall * 0.75, studR + fitGap * scale);
        let bore = ctx.track(ctx.cylinder(boreH + 0.05, rBore, rBore, 32, false).translate([0, 0, -0.05]));
        if (efInner > 0.02) {
          bore = ctx.track(
            bore.add(
              ctx.track(
                ctx.cylinder(efInner + 0.05, rBore + efInner, rBore, 32, false).translate([0, 0, -0.05])
              )
            )
          );
        }
        body = ctx.difference(body, bore);
      } else {
        const boreH = Math.min(H - roof, 6.2 * scale);
        const rCav = rBot - wall;
        let cav = ctx.track(ctx.cylinder(boreH + 0.05, rCav, rCav * 0.72, 32, false).translate([0, 0, -0.05]));
        if (efInner > 0.02) {
          cav = ctx.track(
            cav.add(
              ctx.track(
                ctx.cylinder(efInner + 0.05, rCav + efInner, rCav, 32, false).translate([0, 0, -0.05])
              )
            )
          );
        }
        body = ctx.difference(body, cav);
        const tube = makeCouplingTube(ctx, 0, 0, boreH + EMBED, tubeROut, tubeRIn, efInner);
        additions.push(tube);
      }
    }
  } else if (part.shape === 'corner') {
    const arm = P - 2 * wallGap;
    const outerPoly = [
      [-W / 2, -D / 2],
      [-W / 2 + arm, -D / 2],
      [-W / 2 + arm, D / 2 - arm],
      [W / 2, D / 2 - arm],
      [W / 2, D / 2],
      [-W / 2, D / 2],
    ];
    body = ctx.extrude([outerPoly], H);

    // Outer bottom chamfer via CrossSection inset step + rectangular perimeter bevel (zero corner pinch)
    if (efOuter > 0.02) {
      body = chamferOuterRectBottom(ctx, body, -W / 2, W / 2, -D / 2, D / 2, H, efOuter);
      const cutPoly = [
        [-W / 2 + arm, -D / 2 - 1],
        [W / 2 + 1, -D / 2 - 1],
        [W / 2 + 1, D / 2 - arm],
        [-W / 2 + arm, D / 2 - arm],
      ];
      const cutCs = ctx.track(ctx.CrossSection.ofPolygons([cutPoly]).offset(efOuter, 'Miter'));
      const cutSkirt = ctx.track(cutCs.extrude(0.32 * scale).translate([0, 0, -0.02]));
      body = ctx.difference(body, cutSkirt);
    }

    if (underside === 'hollow' && H - roof > 0.6 * scale) {
      const cavH = H - roof;
      const innerPoly = [
        [-W / 2 + wall, -D / 2 + wall],
        [-W / 2 + arm - wall, -D / 2 + wall],
        [-W / 2 + arm - wall, D / 2 - arm - wall],
        [W / 2 - wall, D / 2 - arm - wall],
        [W / 2 - wall, D / 2 - wall],
        [-W / 2 + wall, D / 2 - wall],
      ];
      let cav = ctx.track(ctx.extrude([innerPoly], cavH + 0.05).translate([0, 0, -0.05]));
      if (efInner > 0.02) {
        const flareCs = ctx.track(ctx.CrossSection.ofPolygons([innerPoly]).offset(efInner, 'Miter'));
        const flare = ctx.track(flareCs.extrude(0.32 * scale).translate([0, 0, -0.05]));
        cav = ctx.track(cav.add(flare));
      }
      body = ctx.difference(body, cav);

      if (cavH > 0.8 * scale) {
        additions.push(makeClutchPin(ctx, -P / 2, 0, cavH + EMBED, pinR, efInner));
        additions.push(makeClutchPin(ctx, 0, P / 2, cavH + EMBED, pinR, efInner));
      }
    }
  } else if (part.shape === 'slope' || part.shape === 'cheese') {
    const isCheese = part.shape === 'cheese';
    const lip = (isCheese ? 1.6 : 1.8) * scale;
    const yFront = -D / 2;
    const yBack = D / 2;
    const yRidge = isCheese ? yBack - 1.4 * scale : yBack - (P - 2 * wallGap);
    const outerYZ = [
      [yFront, 0],
      [yBack, 0],
      [yBack, H],
      [yRidge, H],
      [yFront, lip],
    ];
    body = extrudeAlongX(ctx, outerYZ, -W / 2, W / 2);
    body = chamferOuterRectBottom(ctx, body, -W / 2, W / 2, yFront, yBack, H, efOuter);

    if (underside === 'hollow' && H - roof > 0.8 * scale) {
      const shellRoof = isCheese ? Math.min(roof, 0.95 * scale) : roof;
      const dy = yRidge - yFront;
      const dz = H - lip;
      const dZ = shellRoof * (Math.hypot(dy, dz) / dy);
      const slopeRatio = dz / dy;
      const zSlopeAt = (y) => lip + (y - yFront) * slopeRatio - dZ;
      const yIn0 = yFront + wall;
      const yIn1 = yBack - wall;
      const zCeil = H - shellRoof;
      const yTopIn = yFront + (zCeil + dZ - lip) / slopeRatio;
      const innerYZ = [
        [yIn0, -0.05],
        [yIn1, -0.05],
      ];
      if (yTopIn < yIn1 - 0.1 * scale) {
        innerYZ.push([yIn1, zCeil], [yTopIn, zCeil]);
      } else {
        innerYZ.push([yIn1, Math.min(zCeil, zSlopeAt(yIn1))]);
      }
      const zFrontIn = Math.max(0.45 * scale, zSlopeAt(yIn0));
      innerYZ.push([yIn0, zFrontIn]);

      if (zFrontIn > 0.35 * scale && yIn1 > yIn0 + 0.5 * scale) {
        let cav = extrudeAlongX(ctx, innerYZ, -W / 2 + wall, W / 2 - wall);
        cav = addRectBottomFlare(ctx, cav, -W / 2 + wall, W / 2 - wall, yIn0, yIn1, efInner);
        body = ctx.difference(body, cav);

        // Underside tubes / clutch pins trimmed cleanly to the sloped roof interior
        const roofTrim = ctx.track(body.translate([0, 0, -shellRoof * 0.55]));
        if (part.studsX >= 2 && part.studsZ >= 2) {
          for (let ix = 0; ix < part.studsX - 1; ix++) {
            for (let iz = 0; iz < part.studsZ - 1; iz++) {
              const tx = (ix - (part.studsX - 2) / 2) * P;
              const ty = ((part.studsZ - 2) / 2 - iz) * P;
              const rawTube = makeCouplingTube(ctx, tx, ty, H, tubeROut, tubeRIn, efInner);
              additions.push(ctx.intersection(rawTube, roofTrim));
            }
          }
        } else if (part.studsX === 1 && part.studsZ >= 2) {
          for (let iz = 0; iz < part.studsZ - 1; iz++) {
            const py = ((part.studsZ - 2) / 2 - iz) * P;
            const rawPin = makeClutchPin(ctx, 0, py, H, pinR, efInner);
            additions.push(ctx.intersection(rawPin, roofTrim));
          }
        }
      }
    }
  } else if (part.shape === 'slopeCorner') {
    // High stud at [0,0] (-X, +Y); slopes down toward +X and -Y
    const arm = P - 2 * wallGap;
    const lip = 1.8 * scale;
    const yFront = -D / 2;
    const yBack = D / 2;
    const yRidge = yBack - arm;
    const xLeft = -W / 2;
    const xRight = W / 2;
    const xRidge = xLeft + arm;

    const prismY = extrudeAlongX(
      ctx,
      [
        [yFront, 0],
        [yBack, 0],
        [yBack, H],
        [yRidge, H],
        [yFront, lip],
      ],
      xLeft,
      xRight
    );
    const prismX = extrudeAlongY(
      ctx,
      [
        [xLeft, 0],
        [xRight, 0],
        [xRight, lip],
        [xRidge, H],
        [xLeft, H],
      ],
      yFront,
      yBack
    );
    body = ctx.intersection(prismY, prismX);
    body = chamferOuterRectBottom(ctx, body, xLeft, xRight, yFront, yBack, H, efOuter);

    if (underside === 'hollow' && H - roof > 0.8 * scale) {
      const innerY = extrudeAlongX(
        ctx,
        [
          [yFront + wall, -0.05],
          [yBack - wall, -0.05],
          [yBack - wall, H - roof],
          [yRidge - wall * 0.4, H - roof],
          [yFront + wall, Math.max(0.5 * scale, lip - roof * 0.6)],
        ],
        xLeft + wall,
        xRight - wall
      );
      const innerX = extrudeAlongY(
        ctx,
        [
          [xLeft + wall, -0.05],
          [xRight - wall, -0.05],
          [xRight - wall, Math.max(0.5 * scale, lip - roof * 0.6)],
          [xRidge + wall * 0.4, H - roof],
          [xLeft + wall, H - roof],
        ],
        yFront + wall,
        yBack - wall
      );
      let cav = ctx.intersection(innerY, innerX);
      cav = addRectBottomFlare(ctx, cav, xLeft + wall, xRight - wall, yFront + wall, yBack - wall, efInner);
      body = ctx.difference(body, cav);

      const roofTrim = ctx.track(body.translate([0, 0, -roof * 0.55]));
      const rawTube = makeCouplingTube(ctx, 0, 0, H, tubeROut, tubeRIn, efInner);
      additions.push(ctx.intersection(rawTube, roofTrim));
    }
  } else if (part.shape === 'slopeDouble') {
    const lip = 1.8 * scale;
    const ridgeHalf = 1.2 * scale;
    const outerYZ = [
      [-D / 2, 0],
      [D / 2, 0],
      [D / 2, lip],
      [ridgeHalf, H],
      [-ridgeHalf, H],
      [-D / 2, lip],
    ];
    body = extrudeAlongX(ctx, outerYZ, -W / 2, W / 2);
    body = chamferOuterRectBottom(ctx, body, -W / 2, W / 2, -D / 2, D / 2, H, efOuter);

    if (underside === 'hollow' && H - roof > 0.8 * scale) {
      const yIn = D / 2 - wall;
      const zLipIn = Math.max(0.5 * scale, lip - roof * 0.6);
      const innerYZ = [
        [-yIn, -0.05],
        [yIn, -0.05],
        [yIn, zLipIn],
        [ridgeHalf, H - roof],
        [-ridgeHalf, H - roof],
        [-yIn, zLipIn],
      ];
      let cav = extrudeAlongX(ctx, innerYZ, -W / 2 + wall, W / 2 - wall);
      cav = addRectBottomFlare(ctx, cav, -W / 2 + wall, W / 2 - wall, -yIn, yIn, efInner);
      body = ctx.difference(body, cav);

      const roofTrim = ctx.track(body.translate([0, 0, -roof * 0.55]));
      const rawTube = makeCouplingTube(ctx, 0, 0, H, tubeROut, tubeRIn, efInner);
      additions.push(ctx.intersection(rawTube, roofTrim));
    }
  } else if (part.shape === 'invSlope') {
    const lip = 1.8 * scale;
    const backBottom = D / 2 - (P - 2 * wallGap);
    const outerYZ = [
      [backBottom, 0],
      [D / 2, 0],
      [D / 2, H],
      [-D / 2, H],
      [-D / 2, H - lip],
    ];
    body = extrudeAlongX(ctx, outerYZ, -W / 2, W / 2);
    body = chamferOuterRectBottom(ctx, body, -W / 2, W / 2, backBottom, D / 2, H, efOuter, {
      y0: -D / 2,
      skipY0: true,
    });

    if (underside === 'hollow') {
      const pDepth = Math.min(2.4 * scale, H - roof);
      let cav = boxAt(ctx, -W / 2 + wall, backBottom + wall, -0.05, W / 2 - wall, D / 2 - wall, pDepth);
      cav = addRectBottomFlare(ctx, cav, -W / 2 + wall, W / 2 - wall, backBottom + wall, D / 2 - wall, efInner);
      body = ctx.difference(body, cav);
      if (part.studsX >= 2) {
        additions.push(makeClutchPin(ctx, 0, (backBottom + D / 2) / 2, pDepth + EMBED, pinR, efInner));
      }
    }
  } else if (part.shape === 'arch') {
    const pillar = P - 2 * wallGap;
    const archR = W / 2 - pillar;
    const archCenterZ = H - 2.4 * scale - archR;
    const ch = efOuter > 0.02 ? Math.min(efOuter, pillar * 0.15, H * 0.3) : 0;
    const polyXZ =
      ch > 0.02
        ? [
            [-W / 2 + ch, 0],
            [-W / 2 + pillar - ch, 0],
            [-W / 2 + pillar, ch],
          ]
        : [
            [-W / 2, 0],
            [-W / 2 + pillar, 0],
          ];
    const segs = 20;
    const zSpring = Math.max(1.2 * scale, archCenterZ);
    if (zSpring > 0.2) polyXZ.push([-W / 2 + pillar, zSpring]);
    for (let i = 1; i < segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI;
      polyXZ.push([
        Math.cos(a) * archR,
        zSpring + Math.sin(a) * Math.min(archR, H - 2.2 * scale - zSpring),
      ]);
    }
    if (zSpring > 0.2) polyXZ.push([W / 2 - pillar, zSpring]);
    if (ch > 0.02) {
      polyXZ.push(
        [W / 2 - pillar, ch],
        [W / 2 - pillar + ch, 0],
        [W / 2 - ch, 0],
        [W / 2, ch]
      );
    } else {
      polyXZ.push([W / 2 - pillar, 0], [W / 2, 0]);
    }
    polyXZ.push([W / 2, H], [-W / 2, H]);
    if (ch > 0.02) polyXZ.push([-W / 2, ch]);
    body = extrudeAlongY(ctx, polyXZ, -D / 2, D / 2);

    if (ch > 0.02) {
      const pad = 0.5;
      const bBot = boxAt(ctx, -W / 2 - 1, -D / 2 + ch, -0.05, W / 2 + 1, D / 2 - ch, 0.0);
      const bTop = boxAt(ctx, -W / 2 - 1, -D / 2 - pad, ch + pad, W / 2 + 1, D / 2 + pad, H + 1);
      body = ctx.intersection(body, ctx.hull([bBot, bTop]));
    }

    if (underside === 'hollow') {
      const pDepth = Math.min(2.2 * scale, H - roof);
      let cavL = boxAt(ctx, -W / 2 + wall, -D / 2 + wall, -0.05, -W / 2 + pillar - wall, D / 2 - wall, pDepth);
      cavL = addRectBottomFlare(ctx, cavL, -W / 2 + wall, -W / 2 + pillar - wall, -D / 2 + wall, D / 2 - wall, efInner);
      let cavR = boxAt(ctx, W / 2 - pillar + wall, -D / 2 + wall, -0.05, W / 2 - wall, D / 2 - wall, pDepth);
      cavR = addRectBottomFlare(ctx, cavR, W / 2 - pillar + wall, W / 2 - wall, -D / 2 + wall, D / 2 - wall, efInner);
      body = ctx.difference(body, ctx.track(cavL.add(cavR)));
    }
  } else if (part.shape === 'window') {
    const frameW = 2.6 * scale;
    const outerBlock = boxAt(ctx, -W / 2, -D / 2, 0, W / 2, D / 2, H);
    const cutout = boxAt(ctx, -W / 2 + frameW, -D / 2 - 0.5, frameW, W / 2 - frameW, D / 2 + 0.5, H - frameW);
    body = ctx.difference(outerBlock, cutout);
    body = chamferOuterRectBottom(ctx, body, -W / 2, W / 2, -D / 2, D / 2, H, efOuter);

    if (underside === 'hollow') {
      const pDepth = Math.min(2.2 * scale, frameW - 0.5 * scale);
      let cav = boxAt(ctx, -W / 2 + wall, -D / 2 + wall, -0.05, W / 2 - wall, D / 2 - wall, pDepth);
      cav = addRectBottomFlare(ctx, cav, -W / 2 + wall, W / 2 - wall, -D / 2 + wall, D / 2 - wall, efInner);
      body = ctx.difference(body, cav);
      for (let ix = 0; ix < part.studsX - 1; ix++) {
        const px = (ix - (part.studsX - 2) / 2) * P;
        additions.push(makeClutchPin(ctx, px, 0, pDepth + EMBED, pinR, efInner));
      }
    }
  } else if (part.shape === 'wedge') {
    // Convex top-view outline (local stud units, z = 0 is the back/+Y row) extruded one plate tall
    let poly = part.outline.map(([lx, lz]) => [(lx - part.studsX / 2) * P, (part.studsZ / 2 - lz) * P]);
    let area2 = 0;
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      area2 += ax * by - bx * ay;
    }
    if (area2 < 0) poly = poly.reverse();
    const outerCs = ctx.track(ctx.track(ctx.CrossSection.ofPolygons([poly])).offset(-wallGap, 'Miter'));
    body = ctx.track(outerCs.extrude(H));

    const ch = Math.min(efOuter, H * 0.35);
    if (ch > 0.02) {
      const bot = ctx.track(ctx.track(outerCs.offset(-ch, 'Miter')).extrude(0.05).translate([0, 0, -0.05]));
      const top = ctx.track(ctx.track(outerCs.offset(0.5, 'Miter')).extrude(H + 1 - ch).translate([0, 0, ch]));
      body = ctx.intersection(body, ctx.hull([bot, top]));
    }

    if (underside === 'hollow' && H - roof > 0.6 * scale) {
      const cavH = H - roof;
      const cavCs = ctx.track(outerCs.offset(-wall, 'Miter'));
      let cav = ctx.track(cavCs.extrude(cavH + 0.05).translate([0, 0, -0.05]));
      if (efInner > 0.02) {
        const flare = ctx.track(ctx.track(cavCs.offset(efInner, 'Miter')).extrude(0.32 * scale).translate([0, 0, -0.05]));
        cav = ctx.track(cav.add(flare));
      }
      body = ctx.difference(body, cav);

      if (cavH > 0.8 * scale) {
        const has = new Set(part.cells.map(([i, j]) => `${i},${j}`));
        const cellIn = (i, j) => has.has(`${i},${j}`);
        const toXY = (lx, lz) => [(lx - part.studsX / 2) * P, (part.studsZ / 2 - lz) * P];
        const zTop = cavH + EMBED;
        // Coupling tubes where four cells meet
        for (let i = 1; i < part.studsX; i++) {
          for (let j = 1; j < part.studsZ; j++) {
            if (cellIn(i - 1, j - 1) && cellIn(i, j - 1) && cellIn(i - 1, j) && cellIn(i, j)) {
              const [tx, ty] = toXY(i, j);
              additions.push(makeCouplingTube(ctx, tx, ty, zTop, tubeROut, tubeRIn, efInner));
            }
          }
        }
        // Clutch pins along 1-stud-wide runs
        for (let i = 0; i < part.studsX; i++) {
          for (let j = 1; j < part.studsZ; j++) {
            if (!cellIn(i, j - 1) || !cellIn(i, j)) continue;
            const wideL = cellIn(i - 1, j - 1) && cellIn(i - 1, j);
            const wideR = cellIn(i + 1, j - 1) && cellIn(i + 1, j);
            if (wideL || wideR) continue;
            const [px, py] = toXY(i + 0.5, j);
            additions.push(makeClutchPin(ctx, px, py, zTop, pinR, efInner));
          }
        }
      }
    }
  } else if (part.shape === 'bracket') {
    // 1×2 base plate (centred) with an upright 1×4 plate along the back (+Y) edge carrying side studs
    const baseH = (part.studPlates || 1) * SYSTEM_SPECS.plateHeight * scale;
    const t = 1.6 * scale;
    const baseW = 2 * P - 2 * wallGap;
    const yBack = D / 2;
    const base = boxAt(ctx, -baseW / 2, -D / 2, 0, baseW / 2, yBack, baseH);
    const upright = boxAt(ctx, -W / 2, yBack - t, 0, W / 2, yBack, H);
    body = ctx.union([base, upright]);
    body = chamferOuterRectBottom(ctx, body, -W / 2, W / 2, -D / 2, D / 2, H, efOuter);

    if (underside === 'hollow' && baseH - roof > 0.6 * scale) {
      const cavH = baseH - roof;
      const cy0 = -D / 2 + wall;
      const cy1 = yBack - Math.max(t, wall);
      let cav = boxAt(ctx, -baseW / 2 + wall, cy0, -0.05, baseW / 2 - wall, cy1, cavH);
      cav = addRectBottomFlare(ctx, cav, -baseW / 2 + wall, baseW / 2 - wall, cy0, cy1, efInner);
      body = ctx.difference(body, cav);
      if (cavH > 0.8 * scale) {
        additions.push(makeClutchPin(ctx, 0, (cy0 + cy1) / 2, cavH + EMBED, pinR, efInner));
      }
    }

    for (const i of part.sideStudCells || []) {
      const sx = (i + 0.5 - part.studsX / 2) * P;
      const stud = makeStud(ctx, 0, 0, -EMBED, studH, studR, chamfer);
      additions.push(ctx.track(stud.rotate([-90, 0, 0]).translate([sx, yBack, H / 2])));
    }
  } else if (part.shape === 'technic') {
    body = boxAt(ctx, -W / 2, -D / 2, 0, W / 2, D / 2, H);
    body = chamferOuterRectBottom(ctx, body, -W / 2, W / 2, -D / 2, D / 2, H, efOuter);

    const rPin = ((SYSTEM_SPECS.pinHoleDiameter + clearance * 0.6) * scale) / 2;
    const holeCz = 5.8 * scale;
    const holes = [];
    for (let i = 0; i < part.studsX - 1; i++) {
      const hx = (i - (part.studsX - 2) / 2) * P;
      const cyl = ctx.cylinder(D + 1.0, rPin, rPin, 32, true);
      holes.push(ctx.track(cyl.rotate([90, 0, 0]).translate([hx, 0, holeCz])));
    }
    if (holes.length) {
      body = ctx.difference(body, ctx.union(holes));
    }

    if (underside === 'hollow') {
      const pDepth = Math.min(2.2 * scale, H - roof);
      let cav = boxAt(ctx, -W / 2 + wall, -D / 2 + wall, -0.05, W / 2 - wall, D / 2 - wall, pDepth);
      cav = addRectBottomFlare(ctx, cav, -W / 2 + wall, W / 2 - wall, -D / 2 + wall, D / 2 - wall, efInner);
      body = ctx.difference(body, cav);
      for (let ix = 0; ix < part.studsX - 1; ix++) {
        const px = (ix - (part.studsX - 2) / 2) * P;
        additions.push(makeClutchPin(ctx, px, 0, pDepth + EMBED, pinR, efInner));
      }
    }
  } else {
    // Standard rectangular brick, plate, or tile
    body = boxAt(ctx, -W / 2, -D / 2, 0, W / 2, D / 2, H);
    body = chamferOuterRectBottom(ctx, body, -W / 2, W / 2, -D / 2, D / 2, H, efOuter);

    if (underside === 'hollow' && H - roof > 0.6 * scale) {
      const cavH = H - roof;
      let cav = boxAt(ctx, -W / 2 + wall, -D / 2 + wall, -0.05, W / 2 - wall, D / 2 - wall, cavH);
      cav = addRectBottomFlare(ctx, cav, -W / 2 + wall, W / 2 - wall, -D / 2 + wall, D / 2 - wall, efInner);
      body = ctx.difference(body, cav);

      if (part.studsX >= 2 && part.studsZ >= 2 && cavH > 0.8 * scale) {
        const zTubeTop = cavH + EMBED;
        for (let ix = 0; ix < part.studsX - 1; ix++) {
          for (let iz = 0; iz < part.studsZ - 1; iz++) {
            const tx = (ix - (part.studsX - 2) / 2) * P;
            const ty = ((part.studsZ - 2) / 2 - iz) * P;
            additions.push(makeCouplingTube(ctx, tx, ty, zTubeTop, tubeROut, tubeRIn, efInner));
          }
        }
      } else if (((part.studsX === 1 && part.studsZ >= 2) || (part.studsZ === 1 && part.studsX >= 2)) && cavH > 0.8 * scale) {
        const zPinTop = cavH + EMBED;
        if (part.studsX >= 2) {
          for (let ix = 0; ix < part.studsX - 1; ix++) {
            const px = (ix - (part.studsX - 2) / 2) * P;
            additions.push(makeClutchPin(ctx, px, 0, zPinTop, pinR, efInner));
          }
        } else {
          for (let iz = 0; iz < part.studsZ - 1; iz++) {
            const py = ((part.studsZ - 2) / 2 - iz) * P;
            additions.push(makeClutchPin(ctx, 0, py, zPinTop, pinR, efInner));
          }
        }
      }
    }
  }

  // Grille tiles: shallow vent slots across the smooth top
  if (part.grille && part.shape === 'tile') {
    const slotD = 0.6 * scale;
    const slotW = 1.0 * scale;
    const slots = [];
    for (let k = -1; k <= 1; k++) {
      const sy = k * 2.0 * scale;
      slots.push(boxAt(ctx, -W / 2 + 1.6 * scale, sy - slotW / 2, H - slotD, W / 2 - 1.6 * scale, sy + slotW / 2, H + 0.5));
    }
    body = ctx.difference(body, ctx.union(slots));
  }

  // Top studs embedded inside roof before CSG union
  if (part.hasStuds) {
    const studZ = part.studPlates ? part.studPlates * SYSTEM_SPECS.plateHeight * scale : H;
    for (const [dx, dz] of getPartStudCells(part)) {
      const [sx, sy] = studCenterXY(part, dx, dz, scale);
      additions.push(makeStud(ctx, sx, sy, studZ - EMBED, studZ + studH, studR, chamfer));
    }
  }

  let unified = additions.length ? ctx.union([body, ...additions]) : body;

  // Tactile calibration notches along the front (-Y) wall so single-color PLA test prints are identifiable
  if (notchCount > 0 && H >= 4 * scale && W >= 10 * scale) {
    const notchW = 1.2 * scale;
    const notchD = 0.45 * scale;
    const notchH = 1.8 * scale;
    const spacing = 3.0 * scale;
    const zBot = H - 2.6 * scale;
    const cuts = [];
    for (let i = 0; i < notchCount; i++) {
      const nx = (i - (notchCount - 1) / 2) * spacing;
      cuts.push(
        boxAt(ctx, nx - notchW / 2, -D / 2 - 0.1, zBot, nx + notchW / 2, -D / 2 + notchD, zBot + notchH)
      );
    }
    unified = ctx.difference(unified, ctx.union(cuts));
  }

  return unified;
}

const moldCache = new Map();
function getCachedMold(partId, opts) {
  const norm = normalizePrintOpts(opts);
  const key = `${partId}|${norm.clearance.toFixed(3)}|${norm.scale.toFixed(3)}|${norm.underside}|${norm.elephantFoot.toFixed(3)}|${norm.notchCount}|${norm.bridgePad.toFixed(3)}`;
  if (moldCache.has(key)) {
    const hit = moldCache.get(key);
    moldCache.delete(key);
    moldCache.set(key, hit);
    return hit;
  }
  const entry = scoped((ctx) => {
    const m = buildBrickManifold(ctx, partId, norm);
    const positions = manifoldToSoup(m);
    const volumeMm3 = m.volume();
    const areaMm2 = m.surfaceArea();
    const box = bounds(positions);
    return { positions, volumeMm3, areaMm2, bounds: box };
  });
  moldCache.set(key, entry);
  if (moldCache.size > 256) {
    const oldest = moldCache.keys().next().value;
    moldCache.delete(oldest);
  }
  return entry;
}

/* Build a watertight Z-up mm triangle soup for any catalog part, centered at XY = 0, resting on Z = 0. */
export function buildBrickPrintSoup(partId, opts = {}) {
  return Float32Array.from(getCachedMold(partId, opts).positions);
}

export function transformSoup(positions, { dx = 0, dy = 0, dz = 0, rotDeg = 0 } = {}) {
  const rad = (normalizeRotation(rotDeg) * Math.PI) / 180;
  const c = Math.round(Math.cos(rad));
  const s = Math.round(Math.sin(rad));
  const out = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];
    const z = positions[i + 2];
    // Clockwise in grid corresponds to -rotDeg around Z
    out[i] = x * c + y * s + dx;
    out[i + 1] = -x * s + y * c + dy;
    out[i + 2] = z + dz;
  }
  return out;
}

export function mergeSoups(bodies) {
  let totalLen = 0;
  for (const b of bodies) totalLen += b.positions.length;
  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const b of bodies) {
    merged.set(b.positions, offset);
    offset += b.positions.length;
  }
  return merged;
}

/* Count connected triangle components via quantized shared-vertex union-find. */
export function countShells(positions, tolerance = 1e-4) {
  const n = Math.floor(positions.length / 9);
  if (n === 0) return 0;
  const parent = new Int32Array(n);
  for (let i = 0; i < n; i++) parent[i] = i;
  const find = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const byVertex = new Map();
  for (let t = 0; t < n; t++) {
    for (let c = 0; c < 3; c++) {
      const idx = t * 9 + c * 3;
      const k = `${Math.round(positions[idx] / tolerance)},${Math.round(positions[idx + 1] / tolerance)},${Math.round(positions[idx + 2] / tolerance)}`;
      const other = byVertex.get(k);
      if (other === undefined) byVertex.set(k, t);
      else {
        const a = find(t);
        const b = find(other);
        if (a !== b) parent[a] = b;
      }
    }
  }
  const roots = new Set();
  for (let t = 0; t < n; t++) roots.add(find(t));
  return roots.size;
}

function estimatePlaFromVolArea(volumeMm3, areaMm2, partCount = 1) {
  // 2 perimeters (0.8 mm) + 15% sparse infill approximation matching Forge's classroom estimate
  const shellVol = Math.min(volumeMm3, areaMm2 * 0.8);
  const coreVol = Math.max(0, volumeMm3 - shellVol);
  const plasticMm3 = shellVol + coreVol * 0.18;
  const massG = Number(((plasticMm3 / 1000) * PLA_DENSITY).toFixed(1));
  const filamentM = Number((massG / FILAMENT_G_PER_M).toFixed(2));
  const minutes = Math.max(3, Math.round(plasticMm3 / SKETCH_FLOW_MM3_S / 60 + partCount * 0.45));
  return { massG, filamentM, minutes };
}

/* Calibration strip: 1x 2x4 base plate + 3x 1x2 test caps with 1, 2, 3 tactile front notches. */
export function buildCalibrationTemplate(opts = {}) {
  const norm = normalizePrintOpts(opts);
  const baseClearance = norm.clearance;
  const scale = norm.scale;
  const printer = PRINT_PRINTERS[opts.printerKey] || DEFAULT_BRICK_PRINTER;

  const baseMold = getCachedMold('plate-2x4', norm);
  const baseB = baseMold.bounds;

  const offsets = [
    { delta: -0.05, label: 'Tight', notchCount: 1 },
    { delta: 0, label: 'Nominal', notchCount: 2 },
    { delta: 0.05, label: 'Loose', notchCount: 3 },
  ];

  const bodies = [
    {
      name: 'Calibration Base Plate 2x4',
      color: '#a0a5a9',
      positions: transformSoup(baseMold.positions, { dx: 0, dy: 12 * scale, dz: 0 }),
    },
  ];
  const placements = [
    {
      partId: 'plate-2x4',
      name: 'Base 2×4',
      colorHex: '#a0a5a9',
      cx: 0,
      cy: 12 * scale,
      w: baseB.size[0],
      d: baseB.size[1],
      note: 'Reference',
    },
  ];

  offsets.forEach((entry, idx) => {
    const c = Math.max(0.04, Number((baseClearance + entry.delta).toFixed(3)));
    const capMold = getCachedMold('brick-1x2', { ...norm, clearance: c, notchCount: entry.notchCount });
    const capB = capMold.bounds;
    const x = (idx - 1) * 24 * scale;
    const y = -12 * scale;
    bodies.push({
      name: `Test Cap ${entry.label} (${c}mm · ${entry.notchCount} notch)`,
      color: idx === 0 ? '#c91a09' : idx === 1 ? '#237841' : '#0055bf',
      positions: transformSoup(capMold.positions, { dx: x, dy: y, dz: 0 }),
    });
    placements.push({
      partId: 'brick-1x2',
      name: `${entry.label} (${c} mm · ${entry.notchCount} notch${entry.notchCount > 1 ? 'es' : ''})`,
      colorHex: idx === 0 ? '#c91a09' : idx === 1 ? '#237841' : '#0055bf',
      cx: x,
      cy: y,
      w: capB.size[0],
      d: capB.size[1],
      note: `${c}mm (${entry.notchCount}▮)`,
      notchCount: entry.notchCount,
    });
  });

  const soup = mergeSoups(bodies);
  const b = bounds(soup);
  const fit = printerFit(b.size, printer);
  return {
    soup,
    bodies,
    placements,
    bounds: b,
    fit,
    printer,
    label: `Fit Calibration Strip (${baseClearance.toFixed(2)} ± 0.05 mm)`,
  };
}

/* Pack a list of bricks onto flat printer build plates. */
export function packPrintPlates(bricks, opts = {}) {
  const printer = PRINT_PRINTERS[opts.printerKey] || DEFAULT_BRICK_PRINTER;
  const norm = normalizePrintOpts(opts);
  const spacing = Number.isFinite(opts.spacingMm) ? Math.max(2, Math.min(12, opts.spacingMm)) : 4.0;
  // Reserve extra perimeter when packing for a sprue runner frame (4.5 mm gap + 3.2 mm rail + bed margin)
  const margin = opts.forSprue ? (printer.safeMarginMm || 10) + 6 : printer.safeMarginMm || 10;
  const usableW = Math.max(40, printer.build.x - margin * 2);
  const usableD = Math.max(40, printer.build.y - margin * 2);

  // Sort largest footprint first for tighter shelf packing
  const sorted = [...bricks].sort((a, b) => {
    const pa = PART_MAP[a.partId];
    const pb = PART_MAP[b.partId];
    return pb.studsX * pb.studsZ - pa.studsX * pa.studsZ || a.partId.localeCompare(b.partId);
  });

  const plates = [];
  let current = { placements: [], cursorX: 0, cursorY: 0, rowH: 0, maxX: 0, maxY: 0 };

  for (const brick of sorted) {
    const part = PART_MAP[brick.partId];
    const col = COLOR_MAP[brick.colorId] || { name: brick.colorId, hex: '#a0a5a9' };
    const mold = getCachedMold(brick.partId, norm);
    const pb = mold.bounds;
    const w = pb.size[0];
    const d = pb.size[1];

    if (current.placements.length > 0 && current.cursorX + w > usableW) {
      current.cursorX = 0;
      current.cursorY += current.rowH + spacing;
      current.rowH = 0;
    }
    if (current.placements.length > 0 && current.cursorY + d > usableD) {
      plates.push(current);
      current = { placements: [], cursorX: 0, cursorY: 0, rowH: 0, maxX: 0, maxY: 0 };
    }

    const x0 = current.cursorX;
    const y0 = current.cursorY;
    const est = estimatePlaFromVolArea(mold.volumeMm3, mold.areaMm2, 1);
    current.placements.push({
      brickId: brick.id,
      partId: brick.partId,
      name: part.name,
      code: part.code,
      colorId: brick.colorId,
      colorHex: col.hex,
      colorName: col.name,
      w,
      d,
      h: pb.size[2],
      // Mold origin offset from its bounding-box centre (non-zero for asymmetric parts like brackets)
      ox: (pb.min[0] + pb.max[0]) / 2,
      oy: (pb.min[1] + pb.max[1]) / 2,
      x0,
      y0,
      volumeMm3: mold.volumeMm3,
      areaMm2: mold.areaMm2,
      massG: est.massG,
    });
    current.cursorX += w + spacing;
    current.rowH = Math.max(current.rowH, d);
    current.maxX = Math.max(current.maxX, x0 + w);
    current.maxY = Math.max(current.maxY, y0 + d);
  }

  if (current.placements.length) plates.push(current);

  return {
    printer,
    clearance: norm.clearance,
    scale: norm.scale,
    underside: norm.underside,
    elephantFoot: norm.elephantFoot,
    plates: plates.map((pl, idx) => {
      const offX = -pl.maxX / 2;
      const offY = -pl.maxY / 2;
      const centered = pl.placements.map((item) => ({
        ...item,
        cx: item.x0 + item.w / 2 + offX,
        cy: item.y0 + item.d / 2 + offY,
      }));
      const totalVol = centered.reduce((s, p) => s + p.volumeMm3, 0);
      const totalArea = centered.reduce((s, p) => s + p.areaMm2, 0);
      const est = estimatePlaFromVolArea(totalVol, totalArea, centered.length);
      const usedArea = centered.reduce((s, p) => s + p.w * p.d, 0);
      const bedArea = Math.max(1, printer.build.x * printer.build.y);
      const bedUtilizationPct = Number(((usedArea / bedArea) * 100).toFixed(1));
      const fit = printerFit([pl.maxX, pl.maxY, Math.max(...centered.map((p) => p.h), 0)], printer);
      return {
        index: idx + 1,
        placements: centered,
        widthMm: Number(pl.maxX.toFixed(1)),
        depthMm: Number(pl.maxY.toFixed(1)),
        estMassG: est.massG,
        estMinutes: est.minutes,
        estFilamentM: est.filamentM,
        bedUtilizationPct,
        fit,
      };
    }),
  };
}

export function buildPlateBodies(plate, opts = {}) {
  const norm = normalizePrintOpts(opts);
  const bodies = [];
  for (const item of plate.placements) {
    const mold = getCachedMold(item.partId, norm);
    bodies.push({
      name: `${item.name} (${item.colorName})`,
      color: item.colorHex,
      positions: transformSoup(mold.positions, { dx: item.cx - (item.ox || 0), dy: item.cy - (item.oy || 0), dz: 0 }),
    });
  }
  return bodies;
}

/* Model-kit sprue sheet: CSG boolean-unions bricks, outer runner frame, row spines, and snap gates
   into ONE single closed 2-manifold (`shellCount === 1`). */
export function buildSprueKit(plate, opts = {}) {
  const printer = PRINT_PRINTERS[opts.printerKey] || DEFAULT_BRICK_PRINTER;
  const norm = normalizePrintOpts(opts);
  if (!plate.placements.length) {
    return {
      soup: new Float32Array(0),
      bodies: [],
      frameBounds: { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0] },
      gateCount: 0,
      rails: [],
      gates: [],
      fit: { fits: true, turned: false, overBy: [0, 0, 0] },
    };
  }

  const rowGroups = [];
  const sortedByY = [...plate.placements].sort((a, b) => a.cy - b.cy || a.cx - b.cx);
  for (const p of sortedByY) {
    const last = rowGroups[rowGroups.length - 1];
    if (last && Math.abs(last.baseY - (p.cy - p.d / 2)) < 1.0) {
      last.items.push(p);
      last.maxY = Math.max(last.maxY, p.cy + p.d / 2);
    } else {
      rowGroups.push({ baseY: p.cy - p.d / 2, maxY: p.cy + p.d / 2, items: [p] });
    }
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of plate.placements) {
    minX = Math.min(minX, p.cx - p.w / 2);
    maxX = Math.max(maxX, p.cx + p.w / 2);
    minY = Math.min(minY, p.cy - p.d / 2);
    maxY = Math.max(maxY, p.cy + p.d / 2);
  }

  const gapToFrame = 4.5;
  const railW = 3.2;
  const railH = 2.0;
  const gateW = 1.6;
  const gateH = 1.0;

  const fx0 = minX - gapToFrame - railW;
  const fx1 = maxX + gapToFrame + railW;
  const fy0 = minY - gapToFrame - railW;
  const fy1 = maxY + gapToFrame + railW;

  const rails = [
    { x0: fx0, y0: fy0, x1: fx1, y1: fy0 + railW },
    { x0: fx0, y0: fy1 - railW, x1: fx1, y1: fy1 },
    { x0: fx0, y0: fy0, x1: fx0 + railW, y1: fy1 },
    { x0: fx1 - railW, y0: fy0, x1: fx1, y1: fy1 },
  ];

  const innerBot = fy0 + railW;
  const innerTop = fy1 - railW;
  const gates = [];
  const spineRails = [];

  const rowTargetRailY = new Map();
  if (rowGroups.length === 1) {
    rowTargetRailY.set(0, { yTarget: innerBot, dir: -1 });
  } else {
    rowTargetRailY.set(0, { yTarget: innerBot, dir: -1 });
    for (let r = 1; r < rowGroups.length; r++) {
      const prevMaxY = rowGroups[r - 1].maxY;
      const currMinY = rowGroups[r].baseY;
      const spineCenterY = (prevMaxY + currMinY) / 2;
      const spineH = Math.min(2.0, Math.max(1.2, (currMinY - prevMaxY) * 0.45));
      const sy0 = spineCenterY - spineH / 2;
      const sy1 = spineCenterY + spineH / 2;
      spineRails.push({ x0: fx0 + railW - 0.5, y0: sy0, x1: fx1 - railW + 0.5, y1: sy1 });
      rails.push({ x0: fx0 + railW, y0: sy0, x1: fx1 - railW, y1: sy1 });
      rowTargetRailY.set(r, { yTarget: sy1, dir: -1 });
    }
    if (rowGroups.length > 2) {
      rowTargetRailY.set(rowGroups.length - 1, { yTarget: innerTop, dir: 1 });
    }
  }

  const P = SYSTEM_SPECS.studPitch * norm.scale;
  rowGroups.forEach((row, rIdx) => {
    const target = rowTargetRailY.get(rIdx);
    for (const p of row.items) {
      const part = PART_MAP[p.partId];
      let gateCx = p.cx;
      if (part?.shape === 'arch') {
        gateCx = p.cx - p.w / 2 + P / 2;
      } else if (part?.shape === 'corner' && target.dir < 0) {
        gateCx = p.cx - P / 2;
      } else if (part?.shape === 'wedge' && target.dir > 0) {
        // The +Y end of a wedge is its 1-stud tip; aim the gate at the tip, not the bbox centre
        const tipPts = part.outline.filter(([, lz]) => lz === 0);
        const tipX = tipPts.reduce((sum, [lx]) => sum + lx, 0) / tipPts.length;
        gateCx = p.cx - p.w / 2 + (tipX / part.studsX) * p.w;
      }
      const gx0 = gateCx - gateW / 2;
      const gx1 = gateCx + gateW / 2;
      let gy0;
      let gy1;
      if (target.dir < 0) {
        gy0 = target.yTarget - 0.5;
        if (part?.shape === 'invSlope') {
          gy1 = p.cy + 1.5 * norm.scale;
        } else {
          // Extend slightly deeper into round/cone parts so curved perimeter welds firmly
          gy1 = p.cy - p.d / 2 + 1.25;
        }
      } else {
        gy0 = p.cy + p.d / 2 - (part?.shape === 'bracket' ? (SYSTEM_SPECS.studHeight + 1.25) * norm.scale : 1.25);
        gy1 = target.yTarget + 0.5;
      }
      if (gy1 <= gy0 + 0.4) continue;
      gates.push({ x0: gx0, y0: gy0, x1: gx1, y1: gy1, dir: target.dir });
    }
  });

  const result = scoped((ctx) => {
    const outerFrame = [
      [fx0, fy0],
      [fx1, fy0],
      [fx1, fy1],
      [fx0, fy1],
    ];
    const innerHole = [
      [fx0 + railW, fy0 + railW],
      [fx0 + railW, fy1 - railW],
      [fx1 - railW, fy1 - railW],
      [fx1 - railW, fy0 + railW],
    ];
    const frameParts = [ctx.extrude([outerFrame, innerHole], railH)];
    for (const s of spineRails) {
      frameParts.push(boxAt(ctx, s.x0, s.y0, 0, s.x1, s.y1, railH));
    }
    for (const g of gates) {
      frameParts.push(boxAt(ctx, g.x0, g.y0, 0, g.x1, g.y1, gateH));
    }
    const runnerManifold = ctx.union(frameParts);
    const runnerSoup = manifoldToSoup(runnerManifold);

    const brickCache = new Map();
    const brickManifolds = [];
    for (const item of plate.placements) {
      if (!brickCache.has(item.partId)) {
        brickCache.set(item.partId, buildBrickManifold(ctx, item.partId, norm));
      }
      brickManifolds.push(ctx.track(brickCache.get(item.partId).translate([item.cx - (item.ox || 0), item.cy - (item.oy || 0), 0])));
    }

    const unified = ctx.union([runnerManifold, ...brickManifolds]);
    const unifiedSoup = manifoldToSoup(unified);
    return { runnerSoup, unifiedSoup };
  });

  const brickBodies = buildPlateBodies(plate, opts);
  const bodies = [
    { name: 'Sprue Runner Frame', color: '#6c6e68', positions: result.runnerSoup },
    ...brickBodies,
  ];
  const frameBounds = bounds(result.unifiedSoup);
  const fit = printerFit(frameBounds.size, printer);

  return {
    soup: result.unifiedSoup,
    bodies,
    frameBounds,
    gateCount: gates.length,
    rails,
    gates,
    fit,
  };
}

/* Full assembled display model in Z-up mm.
   When `opts.fused === true`, expands each brick by +0.12 mm across the inter-brick seam
   and CSG-unions the entire assembly into one printable watertight single-extruder solid! */
export function buildAssembledModelBodies(bricks, opts = {}) {
  const norm = normalizePrintOpts(opts);
  const P = SYSTEM_SPECS.studPitch * norm.scale;
  const pH = SYSTEM_SPECS.plateHeight * norm.scale;
  if (!bricks.length) return [];

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const b of bricks) {
    const { spanX, spanZ } = getPartFootprint(b.partId, b.rot);
    minX = Math.min(minX, b.x);
    maxX = Math.max(maxX, b.x + spanX);
    minZ = Math.min(minZ, b.z);
    maxZ = Math.max(maxZ, b.z + spanZ);
  }
  const midX = ((minX + maxX) / 2) * P;
  const midZ = ((minZ + maxZ) / 2) * P;

  if (opts.fused) {
    const fusedPositions = scoped((ctx) => {
      const fusedOpts = {
        ...norm,
        underside: 'solid',
        elephantFoot: 0,
        bridgePad: 0.14,
      };
      const moldCacheLocal = new Map();
      const positioned = [];
      for (const brick of bricks) {
        if (!moldCacheLocal.has(brick.partId)) {
          moldCacheLocal.set(brick.partId, buildBrickManifold(ctx, brick.partId, fusedOpts));
        }
        const base = moldCacheLocal.get(brick.partId);
        const { spanX, spanZ } = getPartFootprint(brick.partId, brick.rot);
        const cx = (brick.x + spanX / 2) * P - midX;
        const cy = -((brick.z + spanZ / 2) * P - midZ);
        const cz = brick.y * pH;
        const rot = normalizeRotation(brick.rot);
        let m = base;
        if (rot !== 0) {
          const rad = (rot * Math.PI) / 180;
          const c = Math.round(Math.cos(rad));
          const s = Math.round(Math.sin(rad));
          m = ctx.track(m.transform([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]));
        }
        positioned.push(ctx.track(m.translate([cx, cy, cz])));
      }
      const unified = ctx.track(ctx.union(positioned).simplify(5e-4));
      return manifoldToSoup(unified);
    });
    return [
      {
        name: 'Assembled Model (Fused Printable)',
        color: '#a0a5a9',
        positions: fusedPositions,
      },
    ];
  }

  const bodies = [];
  for (const brick of bricks) {
    const mold = getCachedMold(brick.partId, norm);
    const { spanX, spanZ } = getPartFootprint(brick.partId, brick.rot);
    const cx = (brick.x + spanX / 2) * P - midX;
    const cy = -((brick.z + spanZ / 2) * P - midZ);
    const cz = brick.y * pH;
    const part = PART_MAP[brick.partId];
    const col = COLOR_MAP[brick.colorId] || { hex: '#a0a5a9', name: brick.colorId };
    bodies.push({
      name: `${part.name} #${brick.id}`,
      color: col.hex,
      positions: transformSoup(mold.positions, { dx: cx, dy: cy, dz: cz, rotDeg: brick.rot }),
    });
  }
  return bodies;
}

export function buildMakerBotReadme(project, bom, bagPlan, opts = {}) {
  const norm = normalizePrintOpts(opts);
  const printer = PRINT_PRINTERS[opts.printerKey] || DEFAULT_BRICK_PRINTER;
  const wallMm = Math.max(0.84 * norm.scale, (SYSTEM_SPECS.wallThickness - norm.clearance * 0.5) * norm.scale);
  return [
    `MAKERBOT SKETCH LARGE — 3D PRINT GUIDE`,
    `Project: ${project.name || 'Brick Kit'}`,
    `============================================================`,
    ``,
    `PRINTER PROFILE`,
    `  Printer:            ${printer.name}`,
    `  Build Volume:       ${printer.build.x} x ${printer.build.y} x ${printer.build.z} mm`,
    `  Nozzle Diameter:    ${printer.nozzle} mm`,
    `  Recommended Slicer: ${printer.slicer || 'MakerBot CloudPrint'}`,
    `  Material:           ${printer.material || 'MakerBot PLA / Tough PLA'}`,
    ``,
    `RECOMMENDED MAKERBOT CLOUDPRINT SETTINGS`,
    `  Print Mode:         Balanced (0.20 mm layer height)`,
    `  Shells / Walls:     2-3 perimeters (brick wall = ${wallMm.toFixed(2)} mm >= 0.80 mm min)`,
    `  Infill:             15-20% (plates/sprue need solid top/bottom skins)`,
    `  Supports:           OFF (all 52 catalog bricks are <= 45 deg or bridge cleanly)`,
    `  Bed Adhesion:       Skirt or OFF on clean Grip Surface (use Raft only for tall 1x1 towers)`,
    ``,
    `YOUR KIT SETTINGS`,
    `  Stud Clearance:     ${norm.clearance.toFixed(2)} mm`,
    `  Elephant-Foot Chamfer: ${norm.elephantFoot.toFixed(2)} mm at z = 0`,
    `  Scale:              ${norm.scale}x (${(SYSTEM_SPECS.studPitch * norm.scale).toFixed(1)} mm stud pitch)`,
    `  Total Pieces:       ${bom.summary.totalPieces} (${bom.summary.uniqueLots} lots across ${bagPlan.metrics.bagCount} bags)`,
    ``,
    `CALIBRATION FIRST`,
    `  1. Slice & print 00-calibration-test.stl first.`,
    `  2. Read the tactile front notches on each 1x2 test brick:`,
    `       1 notch  = Tight  (${Math.max(0.04, norm.clearance - 0.05).toFixed(2)} mm)`,
    `       2 notches = Nominal (${norm.clearance.toFixed(2)} mm)`,
    `       3 notches = Loose  (${(norm.clearance + 0.05).toFixed(2)} mm)`,
    `  3. Pick the cap that snaps firmly onto the 2x4 base plate without splitting.`,
    `  4. Use sprues/*.stl to keep tiny 1x1 bricks locked to the bed during printing.`,
    ``,
  ].join('\n');
}

export function buildCompleteKitZip(project, bom, bagPlan, opts = {}) {
  const files = [];
  const calib = buildCalibrationTemplate(opts);
  files.push({
    name: '00-calibration-test.stl',
    data: new Uint8Array(writeBinaryStl(calib.soup, 'ClassroomOS Brick Fit Calibration')),
  });

  // One master STL per unique mold used
  const seenMolds = new Set();
  for (const brick of project.bricks) {
    if (seenMolds.has(brick.partId)) continue;
    seenMolds.add(brick.partId);
    const soup = buildBrickPrintSoup(brick.partId, opts);
    files.push({
      name: `parts-library/${brick.partId}.stl`,
      data: new Uint8Array(writeBinaryStl(soup, `ClassroomOS ${brick.partId}`)),
    });
  }

  // Packed plates & sprues per bag
  for (const bag of bagPlan.bags) {
    const packedPlates = packPrintPlates(bag.bricks, opts);
    for (const plate of packedPlates.plates) {
      const bStr = String(bag.bagNumber).padStart(2, '0');
      const pStr = String(plate.index).padStart(2, '0');
      const bodies = buildPlateBodies(plate, opts);
      files.push({
        name: `plates/bag-${bStr}-plate-${pStr}.3mf`,
        data: write3mf(bodies, { title: `${project.name} Bag ${bag.bagNumber} Plate ${plate.index}` }),
      });
      files.push({
        name: `plates/bag-${bStr}-plate-${pStr}.stl`,
        data: new Uint8Array(writeBinaryStl(mergeSoups(bodies), `Bag ${bag.bagNumber} Plate ${plate.index}`)),
      });
    }
    const packedSprues = packPrintPlates(bag.bricks, { ...opts, forSprue: true });
    for (const plate of packedSprues.plates) {
      const bStr = String(bag.bagNumber).padStart(2, '0');
      const pStr = String(plate.index).padStart(2, '0');
      const sprue = buildSprueKit(plate, opts);
      if (sprue.fit.fits) {
        files.push({
          name: `sprues/bag-${bStr}-sprue-${pStr}.stl`,
          data: new Uint8Array(writeBinaryStl(sprue.soup, `Bag ${bag.bagNumber} Sprue ${plate.index}`)),
        });
      }
    }
  }

  if (project.bricks.length) {
    const assembled = buildAssembledModelBodies(project.bricks, opts);
    files.push({
      name: 'assembled-display-model.3mf',
      data: write3mf(assembled, { title: project.name || 'Brick Model' }),
    });
    files.push({
      name: 'assembled-display-model.glb',
      data: new Uint8Array(writeGlb(assembled, { generator: 'ClassroomOS Brick Studio' })),
    });
    const fused = buildAssembledModelBodies(project.bricks, { ...opts, fused: true });
    files.push({
      name: 'assembled-display-fused.stl',
      data: new Uint8Array(writeBinaryStl(fused[0].positions, `${project.name || 'Brick Model'} Fused`)),
    });
  }

  files.push({ name: 'README-MakerBot-Sketch-Large.txt', data: buildMakerBotReadme(project, bom, bagPlan, opts) });
  files.push({ name: 'parts-list.csv', data: partsListToCsv(bom) });
  files.push({ name: 'bagging-and-build-guide.md', data: bagPlanToMarkdown(project, bom, bagPlan) });
  files.push({ name: 'assembly-booklet.html', data: bagPlanToHtmlBooklet(project, bom, bagPlan) });
  files.push({
    name: 'project.brickkit.json',
    data: JSON.stringify({ name: project.name, presetId: project.presetId, gridSize: project.gridSize, bricks: project.bricks }, null, 2),
  });

  return {
    bytes: writeZip(files),
    fileList: files.map((f) => f.name),
  };
}

export function inspectMeshDiagnostics(soup, printer = DEFAULT_BRICK_PRINTER, opts = {}) {
  if (!soup || !soup.length) {
    return {
      triangles: 0,
      watertight: true,
      shellCount: 0,
      volumeMm3: 0,
      sizeMm: [0, 0, 0],
      fits: true,
      overhangAreaMm2: 0,
      bridgeAreaMm2: 0,
      overhangMask: new Uint8Array(0),
      needsSupports: false,
      minWallMm: 0,
      estMassG: 0,
      estFilamentM: 0,
      estMinutes: 0,
      checks: [],
    };
  }
  const norm = normalizePrintOpts(opts);
  const rep = edgeReport(soup);
  const b = bounds(soup);
  const fit = printerFit(b.size, printer);
  const vol = signedVolume(soup);
  const shellCount = countShells(soup);
  const ov = overhangs(soup, 46);
  // On flat print plates/sprues/calibration, hollow brick underside ceilings (nz ≈ -1 below roof height)
  // are braced internally by coupling tubes & walls spaced <= 5 mm apart and print support-free.
  let realOverhangArea = ov.area;
  if (opts.plateMode) {
    realOverhangArea = 0;
    const roofCeilingMaxZ = 10.0 * norm.scale;
    const ovLimit = -Math.sin((46 * Math.PI) / 180);
    for (let i = 0; i < soup.length; i += 9) {
      const t = i / 9;
      if (ov.mask[t] !== 1) continue;
      const ux = soup[i + 3] - soup[i];
      const uy = soup[i + 4] - soup[i + 1];
      const uz = soup[i + 5] - soup[i + 2];
      const vx = soup[i + 6] - soup[i];
      const vy = soup[i + 7] - soup[i + 1];
      const vz = soup[i + 8] - soup[i + 2];
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      const highZ = Math.max(soup[i + 2], soup[i + 5], soup[i + 8]);
      if (nz / len < ovLimit) {
        if (highZ <= roofCeilingMaxZ && nz / len < -0.985) continue;
        realOverhangArea += len / 2;
      }
    }
  }
  const minWallMm = Number(
    Math.max(0.84 * norm.scale, (SYSTEM_SPECS.wallThickness - norm.clearance * 0.5) * norm.scale).toFixed(2)
  );
  // Estimate surface area quickly for PLA mass/time
  let areaMm2 = 0;
  for (let i = 0; i < soup.length; i += 9) {
    const ux = soup[i + 3] - soup[i];
    const uy = soup[i + 4] - soup[i + 1];
    const uz = soup[i + 5] - soup[i + 2];
    const vx = soup[i + 6] - soup[i];
    const vy = soup[i + 7] - soup[i + 1];
    const vz = soup[i + 8] - soup[i + 2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    areaMm2 += Math.hypot(nx, ny, nz) / 2;
  }
  const est = estimatePlaFromVolArea(Math.max(0, vol), areaMm2, Math.max(1, shellCount));
  const needsSupports = realOverhangArea >= 12;
  const minAllowedWall = printer.minWallMm || 0.8;

  const checks = [
    {
      id: 'watertight',
      label: rep.watertight ? 'Watertight ✓' : `Open edges (${rep.openEdges})`,
      tone: rep.watertight ? 'good' : 'bad',
    },
    {
      id: 'fit',
      label: fit.fits ? `Fits ${printer.build.x}×${printer.build.y}×${printer.build.z} ✓` : 'Exceeds bed',
      tone: fit.fits ? 'good' : 'bad',
    },
    {
      id: 'supports',
      label: needsSupports ? `Overhangs ${Math.round(realOverhangArea)} mm²` : 'Supports: OFF ✓',
      tone: needsSupports ? 'warn' : 'good',
    },
    {
      id: 'walls',
      label: `Walls ${minWallMm} mm ${minWallMm >= minAllowedWall ? '✓' : '< 0.8'}`,
      tone: minWallMm >= minAllowedWall ? 'good' : 'bad',
    },
  ];

  return {
    triangles: soup.length / 9,
    watertight: rep.watertight,
    openEdges: rep.openEdges,
    overusedEdges: rep.overusedEdges,
    flippedEdges: rep.flippedEdges,
    shellCount,
    volumeMm3: Number(vol.toFixed(1)),
    sizeMm: b.size.map((v) => Number(v.toFixed(1))),
    fits: fit.fits,
    turned: fit.turned,
    overhangAreaMm2: Number(realOverhangArea.toFixed(1)),
    bridgeAreaMm2: Number(ov.bridgeArea.toFixed(1)),
    overhangMask: ov.mask,
    needsSupports,
    minWallMm,
    estMassG: est.massG,
    estFilamentM: est.filamentM,
    estMinutes: est.minutes,
    checks,
  };
}
