/* brick-print-templates.mjs — Watertight 3D-printable brick kit templates.
 *
 * Pure DOM-free geometry & packaging module (Z-up, millimetres) built on fab-io.mjs.
 * Every part produces closed 2-manifold triangle soup (`edgeReport(soup).watertight === true`
 * and `signedVolume(soup) > 0`). Top studs and underside coupling tubes embed 0.12 mm
 * into the body shell so there are zero coplanar touching faces and every slicer unions cleanly.
 */

import {
  DEFAULT_PRINTER,
  PRINTERS,
  bounds,
  edgeReport,
  printerFit,
  signedVolume,
  write3mf,
  writeBinaryStl,
  writeGlb,
  writeZip,
} from '../fab-io.mjs';
import { COLOR_MAP, PART_MAP, SYSTEM_SPECS } from './brick-catalog.mjs';
import {
  bagPlanToHtmlBooklet,
  bagPlanToMarkdown,
  getPartFootprint,
  normalizeRotation,
  partsListToCsv,
} from './brick-model.mjs';

export const PRINT_PRINTERS = Object.freeze({
  'makerbot-sketch-large': PRINTERS['makerbot-sketch-large'],
  'standard-220': {
    name: 'Standard 220 × 220 mm',
    build: { x: 220, y: 220, z: 220 },
    nozzle: 0.4,
    material: 'PLA',
  },
  'mini-180': {
    name: 'Mini 180 × 180 mm',
    build: { x: 180, y: 180, z: 180 },
    nozzle: 0.4,
    material: 'PLA',
  },
});

const EMBED = 0.12; // mm overlap into roof/ceiling so studs & tubes never sit coplanar

function pushTri(out, ax, ay, az, bx, by, bz, cx, cy, cz) {
  out.push(ax, ay, az, bx, by, bz, cx, cy, cz);
}

function pushQuad(out, ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) {
  pushTri(out, ax, ay, az, bx, by, bz, cx, cy, cz);
  pushTri(out, ax, ay, az, cx, cy, cz, dx, dy, dz);
}

/* Closed axis-aligned box with outward CCW winding. */
function appendClosedBox(out, x0, y0, z0, x1, y1, z1) {
  // Bottom (-Z)
  pushQuad(out, x0, y0, z0, x0, y1, z0, x1, y1, z0, x1, y0, z0);
  // Top (+Z)
  pushQuad(out, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
  // Front (-Y)
  pushQuad(out, x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
  // Back (+Y)
  pushQuad(out, x1, y1, z0, x0, y1, z0, x0, y1, z1, x1, y1, z1);
  // Left (-X)
  pushQuad(out, x0, y1, z0, x0, y0, z0, x0, y0, z1, x0, y1, z1);
  // Right (+X)
  pushQuad(out, x1, y0, z0, x1, y1, z0, x1, y1, z1, x1, y0, z1);
}

function circleRing(cx, cy, r, segments) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

/* Closed cylinder with optional top chamfer (stud lead-in). */
function appendClosedCylinder(out, cx, cy, z0, z1, r, segments = 24, chamfer = 0) {
  const ch = Math.max(0, Math.min(chamfer, (z1 - z0) * 0.4, r * 0.4));
  const ring = circleRing(cx, cy, r, segments);
  const zTop = ch > 0 ? z1 - ch : z1;
  const topRing = ch > 0 ? circleRing(cx, cy, r - ch, segments) : ring;

  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[j];
    const [tx0, ty0] = topRing[i];
    const [tx1, ty1] = topRing[j];

    // Bottom cap (-Z)
    pushTri(out, cx, cy, z0, x1, y1, z0, x0, y0, z0);
    // Side wall
    pushQuad(out, x0, y0, z0, x1, y1, z0, x1, y1, zTop, x0, y0, zTop);
    if (ch > 0) {
      pushQuad(out, x0, y0, zTop, x1, y1, zTop, tx1, ty1, z1, tx0, ty0, z1);
    }
    // Top cap (+Z)
    pushTri(out, cx, cy, z1, tx0, ty0, z1, tx1, ty1, z1);
  }
}

/* Single closed manifold hollow tube (outer cylinder + inner cylinder + top/bottom annuli). */
function appendHollowTube(out, cx, cy, z0, z1, rOut, rIn, segments = 24) {
  const outer = circleRing(cx, cy, rOut, segments);
  const inner = circleRing(cx, cy, rIn, segments);
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    const [ox0, oy0] = outer[i];
    const [ox1, oy1] = outer[j];
    const [ix0, iy0] = inner[i];
    const [ix1, iy1] = inner[j];
    // Outer wall
    pushQuad(out, ox0, oy0, z0, ox1, oy1, z0, ox1, oy1, z1, ox0, oy0, z1);
    // Inner wall (faces inward)
    pushQuad(out, ix1, iy1, z0, ix0, iy0, z0, ix0, iy0, z1, ix1, iy1, z1);
    // Bottom annulus (-Z)
    pushQuad(out, ox0, oy0, z0, ix0, iy0, z0, ix1, iy1, z0, ox1, oy1, z0);
    // Top annulus (+Z)
    pushQuad(out, ox0, oy0, z1, ox1, oy1, z1, ix1, iy1, z1, ix0, iy0, z1);
  }
}

/* Ear-clipping triangulator for simple CCW 2D polygons in XY. Returns array of [idx0, idx1, idx2]. */
function triangulateCCW(poly) {
  const n = poly.length;
  if (n < 3) return [];
  if (n === 3) return [[0, 1, 2]];
  const indices = poly.map((_, i) => i);
  const tris = [];
  const cross2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inTri = (p, a, b, c) =>
    cross2(a, b, p) >= -1e-9 && cross2(b, c, p) >= -1e-9 && cross2(c, a, p) >= -1e-9;

  let guard = 0;
  while (indices.length > 3 && guard < n * n * 2) {
    guard++;
    let clipped = false;
    for (let i = 0; i < indices.length; i++) {
      const iPrev = indices[(i - 1 + indices.length) % indices.length];
      const iCurr = indices[i];
      const iNext = indices[(i + 1) % indices.length];
      const a = poly[iPrev];
      const b = poly[iCurr];
      const c = poly[iNext];
      if (cross2(a, b, c) <= 1e-9) continue;
      let containsOther = false;
      for (let j = 0; j < indices.length; j++) {
        const idx = indices[j];
        if (idx === iPrev || idx === iCurr || idx === iNext) continue;
        if (inTri(poly[idx], a, b, c)) {
          containsOther = true;
          break;
        }
      }
      if (!containsOther) {
        tris.push([iPrev, iCurr, iNext]);
        indices.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }
  if (indices.length === 3) tris.push([indices[0], indices[1], indices[2]]);
  return tris;
}

/* Closed solid prism from a CCW 2D XY polygon across [z0, z1]. */
function appendClosedPolygonPrism(out, poly, z0, z1) {
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[j];
    pushQuad(out, x0, y0, z0, x1, y1, z0, x1, y1, z1, x0, y0, z1);
  }
  const tris = triangulateCCW(poly);
  for (const [a, b, c] of tris) {
    pushTri(out, poly[a][0], poly[a][1], z1, poly[b][0], poly[b][1], z1, poly[c][0], poly[c][1], z1);
    pushTri(out, poly[a][0], poly[a][1], z0, poly[c][0], poly[c][1], z0, poly[b][0], poly[b][1], z0);
  }
}

/* Single closed hollow brick shell: matching CCW outerPoly & innerPoly, hollow cavity up to z1 - roofThick. */
function appendHollowPrism(out, outerPoly, innerPoly, z0, z1, roofThick) {
  const n = outerPoly.length;
  const zCeil = z1 - roofThick;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [ox0, oy0] = outerPoly[i];
    const [ox1, oy1] = outerPoly[j];
    const [ix0, iy0] = innerPoly[i];
    const [ix1, iy1] = innerPoly[j];
    // Outer wall
    pushQuad(out, ox0, oy0, z0, ox1, oy1, z0, ox1, oy1, z1, ox0, oy0, z1);
    // Inner cavity wall
    pushQuad(out, ix1, iy1, z0, ix0, iy0, z0, ix0, iy0, zCeil, ix1, iy1, zCeil);
    // Bottom rim annulus (-Z)
    pushQuad(out, ox0, oy0, z0, ix0, iy0, z0, ix1, iy1, z0, ox1, oy1, z0);
  }
  // Top deck (+Z)
  for (const [a, b, c] of triangulateCCW(outerPoly)) {
    pushTri(out, outerPoly[a][0], outerPoly[a][1], z1, outerPoly[b][0], outerPoly[b][1], z1, outerPoly[c][0], outerPoly[c][1], z1);
  }
  // Inner ceiling (-Z)
  for (const [a, b, c] of triangulateCCW(innerPoly)) {
    pushTri(out, innerPoly[a][0], innerPoly[a][1], zCeil, innerPoly[c][0], innerPoly[c][1], zCeil, innerPoly[b][0], innerPoly[b][1], zCeil);
  }
}

/* Closed prism extruded along Y across [y0, y1] from a CCW polygon in XZ (X right, Z up).
   Outward normal on front (y0) is -Y, back (y1) is +Y. */
function appendExtrudedXZ(out, polyXZ, y0, y1, skipEdges = null) {
  const n = polyXZ.length;
  for (let i = 0; i < n; i++) {
    if (skipEdges && skipEdges.has(i)) continue;
    const j = (i + 1) % n;
    const [x0, z0] = polyXZ[i];
    const [x1, z1] = polyXZ[j];
    pushQuad(out, x0, y0, z0, x0, y1, z0, x1, y1, z1, x1, y0, z1);
  }
  const tris = triangulateCCW(polyXZ);
  for (const [a, b, c] of tris) {
    // Front (-Y): CCW in (X, Z) gives -Y when wound (a, b, c) since +X cross +Z = -Y!
    pushTri(out, polyXZ[a][0], y0, polyXZ[a][1], polyXZ[b][0], y0, polyXZ[b][1], polyXZ[c][0], y0, polyXZ[c][1]);
    // Back (+Y)
    pushTri(out, polyXZ[a][0], y1, polyXZ[a][1], polyXZ[c][0], y1, polyXZ[c][1], polyXZ[b][0], y1, polyXZ[b][1]);
  }
}

/* Closed prism extruded along X across [x0, x1] from a CCW polygon in YZ (Y right, Z up). */
function appendExtrudedYZ(out, polyYZ, x0, x1, skipEdges = null) {
  const n = polyYZ.length;
  for (let i = 0; i < n; i++) {
    if (skipEdges && skipEdges.has(i)) continue;
    const j = (i + 1) % n;
    const [y0, z0] = polyYZ[i];
    const [y1, z1] = polyYZ[j];
    pushQuad(out, x0, y0, z0, x0, y1, z1, x1, y1, z1, x1, y0, z0);
  }
  const tris = triangulateCCW(polyYZ);
  for (const [a, b, c] of tris) {
    // -X face
    pushTri(out, x0, polyYZ[a][0], polyYZ[a][1], x0, polyYZ[c][0], polyYZ[c][1], x0, polyYZ[b][0], polyYZ[b][1]);
    // +X face
    pushTri(out, x1, polyYZ[a][0], polyYZ[a][1], x1, polyYZ[b][0], polyYZ[b][1], x1, polyYZ[c][0], polyYZ[c][1]);
  }
}

/* Hollow shell extruded along X from matching CCW outerYZ & innerYZ profiles open along bottom edge 0->1 at z=0. */
function appendHollowExtrudedYZ(out, outerYZ, innerYZ, x0, x1, wall) {
  const n = outerYZ.length;
  for (let i = 1; i < n; i++) {
    const j = (i + 1) % n;
    const [y0, z0] = outerYZ[i];
    const [y1, z1] = outerYZ[j];
    pushQuad(out, x0, y0, z0, x0, y1, z1, x1, y1, z1, x1, y0, z0);
  }
  for (const [a, b, c] of triangulateCCW(outerYZ)) {
    pushTri(out, x0, outerYZ[a][0], outerYZ[a][1], x0, outerYZ[c][0], outerYZ[c][1], x0, outerYZ[b][0], outerYZ[b][1]);
    pushTri(out, x1, outerYZ[a][0], outerYZ[a][1], x1, outerYZ[b][0], outerYZ[b][1], x1, outerYZ[c][0], outerYZ[c][1]);
  }

  const m = innerYZ.length;
  const xi0 = x0 + wall;
  const xi1 = x1 - wall;
  for (let i = 1; i < m; i++) {
    const j = (i + 1) % m;
    const [y0, z0] = innerYZ[i];
    const [y1, z1] = innerYZ[j];
    pushQuad(out, xi0, y0, z0, xi1, y0, z0, xi1, y1, z1, xi0, y1, z1);
  }
  for (const [a, b, c] of triangulateCCW(innerYZ)) {
    pushTri(out, xi0, innerYZ[a][0], innerYZ[a][1], xi0, innerYZ[b][0], innerYZ[b][1], xi0, innerYZ[c][0], innerYZ[c][1]);
    pushTri(out, xi1, innerYZ[a][0], innerYZ[a][1], xi1, innerYZ[c][0], innerYZ[c][1], xi1, innerYZ[b][0], innerYZ[b][1]);
  }

  // Bottom rim annulus at z = 0 (4 mitered quads facing -Z)
  const O = [
    [x0, outerYZ[0][0]],
    [x1, outerYZ[0][0]],
    [x1, outerYZ[1][0]],
    [x0, outerYZ[1][0]],
  ];
  const I = [
    [xi0, innerYZ[0][0]],
    [xi1, innerYZ[0][0]],
    [xi1, innerYZ[1][0]],
    [xi0, innerYZ[1][0]],
  ];
  for (let k = 0; k < 4; k++) {
    const nxt = (k + 1) % 4;
    pushQuad(out, O[k][0], O[k][1], 0, I[k][0], I[k][1], 0, I[nxt][0], I[nxt][1], 0, O[nxt][0], O[nxt][1], 0);
  }
}

/* Recessed rectangular underside stud pocket replacing a flat bottom face at z0. */
function appendBottomPocketRect(out, rx0, rx1, ry0, ry1, z0, wall, depth, xSplits = null) {
  const zTop = z0 + depth;
  if (!xSplits || xSplits.length <= 2) {
    const O = [
      [rx0, ry0],
      [rx1, ry0],
      [rx1, ry1],
      [rx0, ry1],
    ];
    const I = [
      [rx0 + wall, ry0 + wall],
      [rx1 - wall, ry0 + wall],
      [rx1 - wall, ry1 - wall],
      [rx0 + wall, ry1 - wall],
    ];
    for (let k = 0; k < 4; k++) {
      const nxt = (k + 1) % 4;
      pushQuad(out, O[k][0], O[k][1], z0, I[k][0], I[k][1], z0, I[nxt][0], I[nxt][1], z0, O[nxt][0], O[nxt][1], z0);
      pushQuad(out, I[nxt][0], I[nxt][1], z0, I[k][0], I[k][1], z0, I[k][0], I[k][1], zTop, I[nxt][0], I[nxt][1], zTop);
    }
    pushQuad(out, I[0][0], I[0][1], zTop, I[3][0], I[3][1], zTop, I[2][0], I[2][1], zTop, I[1][0], I[1][1], zTop);
    return;
  }

  const ix = xSplits.map((v, idx) =>
    idx === 0 ? v + wall : idx === xSplits.length - 1 ? v - wall : v
  );
  const iy0 = ry0 + wall;
  const iy1 = ry1 - wall;
  // Left & Right rim + walls
  pushQuad(out, rx0, ry0, z0, rx0, ry1, z0, ix[0], iy1, z0, ix[0], iy0, z0);
  pushQuad(out, rx1, ry1, z0, rx1, ry0, z0, ix[ix.length - 1], iy0, z0, ix[ix.length - 1], iy1, z0);
  pushQuad(out, ix[0], iy0, z0, ix[0], iy1, z0, ix[0], iy1, zTop, ix[0], iy0, zTop);
  pushQuad(out, ix[ix.length - 1], iy1, z0, ix[ix.length - 1], iy0, z0, ix[ix.length - 1], iy0, zTop, ix[ix.length - 1], iy1, zTop);

  // Split front, back, and ceiling across columns so every xSplits vertex matches 1-to-1
  for (let c = 0; c < xSplits.length - 1; c++) {
    pushQuad(out, xSplits[c], ry0, z0, ix[c], iy0, z0, ix[c + 1], iy0, z0, xSplits[c + 1], ry0, z0);
    pushQuad(out, xSplits[c + 1], ry1, z0, ix[c + 1], iy1, z0, ix[c], iy1, z0, xSplits[c], ry1, z0);
    pushQuad(out, ix[c + 1], iy0, z0, ix[c], iy0, z0, ix[c], iy0, zTop, ix[c + 1], iy0, zTop);
    pushQuad(out, ix[c], iy1, z0, ix[c + 1], iy1, z0, ix[c + 1], iy1, zTop, ix[c], iy1, zTop);
    pushQuad(out, ix[c], iy0, zTop, ix[c], iy1, zTop, ix[c + 1], iy1, zTop, ix[c + 1], iy0, zTop);
  }
}

/* Single closed rectangular frame extruded along Y across [y0, y1] with a rectangular window cutout. */
function appendFrameExtrudedY(out, outerXZ, innerXZ, y0, y1, skipOuterBottom = false) {
  const n = outerXZ.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [ox0, oz0] = outerXZ[i];
    const [ox1, oz1] = outerXZ[j];
    const [ix0, iz0] = innerXZ[i];
    const [ix1, iz1] = innerXZ[j];
    // Outer wall (outward)
    if (!(skipOuterBottom && i === 0)) {
      pushQuad(out, ox0, y0, oz0, ox0, y1, oz0, ox1, y1, oz1, ox1, y0, oz1);
    }
    // Inner hole wall (inward toward cutout)
    pushQuad(out, ix0, y0, iz0, ix1, y0, iz1, ix1, y1, iz1, ix0, y1, iz0);
    // Front face strip (-Y)
    pushQuad(out, ox0, y0, oz0, ox1, y0, oz1, ix1, y0, iz1, ix0, y0, iz0);
    // Back face strip (+Y)
    pushQuad(out, ox0, y1, oz0, ix0, y1, iz0, ix1, y1, iz1, ox1, y1, oz1);
  }
}

/* Single closed manifold rectangular block extruded along Y across [y0, y1] with N circular holes in XZ. */
function appendTechnicBeamY(out, w, h, y0, y1, holesX, cz, rHole, segments = 24, hollowWall = 0, pocketDepth = 0) {
  const xMin = -w / 2;
  const xMax = w / 2;
  const zMin = 0;
  const zMax = h;
  const segQuarter = segments / 4; // 6 when segments = 24
  if (segments % 4 !== 0) throw new Error('segments must be a multiple of 4');

  // Split X into columns around each hole so every column edge cancels internally
  const splits = [xMin];
  for (let i = 0; i < holesX.length - 1; i++) {
    splits.push((holesX[i] + holesX[i + 1]) / 2);
  }
  splits.push(xMax);

  // Outer perimeter walls (CCW in XZ: bottom -> right -> top -> left)
  if (hollowWall > 0 && pocketDepth > 0) {
    appendBottomPocketRect(out, xMin, xMax, y0, y1, zMin, hollowWall, pocketDepth, splits);
  } else {
    for (let c = 0; c < splits.length - 1; c++) {
      pushQuad(out, splits[c], y0, zMin, splits[c], y1, zMin, splits[c + 1], y1, zMin, splits[c + 1], y0, zMin);
    }
  }
  pushQuad(out, xMax, y0, zMin, xMax, y1, zMin, xMax, y1, zMax, xMax, y0, zMax);
  for (let c = splits.length - 1; c > 0; c--) {
    pushQuad(out, splits[c], y0, zMax, splits[c], y1, zMax, splits[c - 1], y1, zMax, splits[c - 1], y0, zMax);
  }
  pushQuad(out, xMin, y0, zMax, xMin, y1, zMax, xMin, y1, zMin, xMin, y0, zMin);

  // Front (-Y) and back (+Y) face helper: enforce CCW in XZ for front (-Y), CW in XZ for back (+Y)
  const pushFaceTri = (ax, az, bx, bz, cx, czp) => {
    const cross = (bx - ax) * (czp - az) - (bz - az) * (cx - ax);
    if (cross >= 0) {
      pushTri(out, ax, y0, az, bx, y0, bz, cx, y0, czp);
      pushTri(out, ax, y1, az, cx, y1, czp, bx, y1, bz);
    } else {
      pushTri(out, ax, y0, az, cx, y0, czp, bx, y0, bz);
      pushTri(out, ax, y1, az, bx, y1, bz, cx, y1, czp);
    }
  };

  for (let c = 0; c < holesX.length; c++) {
    const cx = holesX[c];
    const L = splits[c];
    const R = splits[c + 1];
    // Circle vertices offset by -45 deg so k=0..q is Right, q..2q is Top, 2q..3q is Left, 3q..4q is Bottom
    const ring = [];
    for (let k = 0; k < segments; k++) {
      const a = -Math.PI / 4 + (k / segments) * Math.PI * 2;
      ring.push([cx + Math.cos(a) * rHole, cz + Math.sin(a) * rHole]);
    }
    // Inner bore wall (normals pointing toward hole axis)
    for (let k = 0; k < segments; k++) {
      const n = (k + 1) % segments;
      const [hx0, hz0] = ring[k];
      const [hx1, hz1] = ring[n];
      pushQuad(out, hx0, y0, hz0, hx1, y0, hz1, hx1, y1, hz1, hx0, y1, hz0);
    }

    const q = segQuarter;
    // Right quadrant (R, zMin) -> (R, zMax), k = 0..q
    const kR = Math.floor(q / 2);
    for (let k = 0; k < kR; k++) pushFaceTri(R, zMin, ring[k][0], ring[k][1], ring[k + 1][0], ring[k + 1][1]);
    pushFaceTri(R, zMin, ring[kR][0], ring[kR][1], R, zMax);
    for (let k = kR; k < q; k++) pushFaceTri(R, zMax, ring[k][0], ring[k][1], ring[k + 1][0], ring[k + 1][1]);

    // Top quadrant (R, zMax) -> (L, zMax), k = q..2q
    const kT = q + Math.floor(q / 2);
    for (let k = q; k < kT; k++) pushFaceTri(R, zMax, ring[k][0], ring[k][1], ring[k + 1][0], ring[k + 1][1]);
    pushFaceTri(R, zMax, ring[kT][0], ring[kT][1], L, zMax);
    for (let k = kT; k < 2 * q; k++) pushFaceTri(L, zMax, ring[k][0], ring[k][1], ring[k + 1][0], ring[k + 1][1]);

    // Left quadrant (L, zMax) -> (L, zMin), k = 2q..3q
    const kL = 2 * q + Math.floor(q / 2);
    for (let k = 2 * q; k < kL; k++) pushFaceTri(L, zMax, ring[k][0], ring[k][1], ring[k + 1][0], ring[k + 1][1]);
    pushFaceTri(L, zMax, ring[kL][0], ring[kL][1], L, zMin);
    for (let k = kL; k < 3 * q; k++) pushFaceTri(L, zMin, ring[k][0], ring[k][1], ring[k + 1][0], ring[k + 1][1]);

    // Bottom quadrant (L, zMin) -> (R, zMin), k = 3q..4q
    const kB = 3 * q + Math.floor(q / 2);
    for (let k = 3 * q; k < kB; k++) {
      const n = (k + 1) % segments;
      pushFaceTri(L, zMin, ring[k][0], ring[k][1], ring[n][0], ring[n][1]);
    }
    pushFaceTri(L, zMin, ring[kB][0], ring[kB][1], R, zMin);
    for (let k = kB; k < 4 * q; k++) {
      const n = (k + 1) % segments;
      pushFaceTri(R, zMin, ring[k][0], ring[k][1], ring[n][0], ring[n][1]);
    }
  }
}

/* Hollow 1x1 cylinder (round-1x1): revolved closed 2D profile with recessed clutch bore at bottom. */
function appendHollowRoundBrick(out, rOut, rIn, h, roofThick, segments = 28) {
  const zCeil = h - roofThick;
  const outer = circleRing(0, 0, rOut, segments);
  const inner = circleRing(0, 0, rIn, segments);
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    const [ox0, oy0] = outer[i];
    const [ox1, oy1] = outer[j];
    const [ix0, iy0] = inner[i];
    const [ix1, iy1] = inner[j];
    // Outer wall
    pushQuad(out, ox0, oy0, 0, ox1, oy1, 0, ox1, oy1, h, ox0, oy0, h);
    // Inner bore wall
    pushQuad(out, ix1, iy1, 0, ix0, iy0, 0, ix0, iy0, zCeil, ix1, iy1, zCeil);
    // Bottom annulus
    pushQuad(out, ox0, oy0, 0, ix0, iy0, 0, ix1, iy1, 0, ox1, oy1, 0);
    // Top cap (+Z)
    pushTri(out, 0, 0, h, ox0, oy0, h, ox1, oy1, h);
    // Inner ceiling (-Z)
    pushTri(out, 0, 0, zCeil, ix1, iy1, zCeil, ix0, iy0, zCeil);
  }
}

function studCenterXY(part, dx, dz, scale = 1) {
  const P = SYSTEM_SPECS.studPitch * scale;
  const x = (dx - (part.studsX - 1) / 2) * P;
  // +Y in Z-up corresponds to dz = 0 (back row), -Y corresponds to dz = studsZ - 1 (front)
  const y = ((part.studsZ - 1) / 2 - dz) * P;
  return [x, y];
}

/* Build a watertight Z-up mm triangle soup for any catalog part, centered at XY = 0, resting on Z = 0. */
export function buildBrickPrintSoup(partId, opts = {}) {
  const part = PART_MAP[partId];
  if (!part) throw new Error(`Unknown brick part: ${partId}`);

  const clearance = Number.isFinite(opts.clearance) ? Math.max(0.02, Math.min(0.4, opts.clearance)) : 0.15;
  const scale = Number.isFinite(opts.scale) ? Math.max(0.5, Math.min(3, opts.scale)) : 1;
  const underside = opts.underside === 'solid' ? 'solid' : 'hollow';

  const P = SYSTEM_SPECS.studPitch * scale;
  const wallGap = SYSTEM_SPECS.wallClearance * scale;
  const fitGap = clearance * 0.5;
  const wall = Math.max(1.0 * scale, (SYSTEM_SPECS.wallThickness - fitGap) * scale);
  const roof = SYSTEM_SPECS.roofThickness * scale;
  const W = part.studsX * P - 2 * wallGap;
  const D = part.studsZ * P - 2 * wallGap;
  const H = part.plates * SYSTEM_SPECS.plateHeight * scale;
  const studR = (SYSTEM_SPECS.studDiameter * scale) / 2;
  const studH = SYSTEM_SPECS.studHeight * scale;
  const chamfer = 0.2 * scale;
  const tubeROut = (SYSTEM_SPECS.tubeOuterDiameter * scale) / 2 - fitGap * scale;
  const tubeRIn = (SYSTEM_SPECS.tubeInnerDiameter * scale) / 2 + fitGap * scale;
  const pinR = Math.max(1.0 * scale, (1.59 - fitGap) * scale);

  const out = [];

  if (part.shape === 'round' || part.shape === 'roundTile') {
    if (underside === 'hollow') {
      if (part.studsX >= 2 && part.studsZ >= 2) {
        appendHollowRoundBrick(out, W / 2, W / 2 - wall, H, roof, 28);
        if (H - roof > 0.8 * scale) {
          appendHollowTube(out, 0, 0, 0, H - roof + EMBED, tubeROut, tubeRIn, 20);
        }
      } else {
        appendHollowRoundBrick(out, W / 2, studR + fitGap * scale, H, roof, 28);
      }
    } else {
      appendClosedCylinder(out, 0, 0, 0, H, W / 2, 28, 0);
    }
  } else if (part.shape === 'corner') {
    // Fix orientation so dz=0 (+Y) is the 2-wide arm and dz=1 (-Y) has 1 stud on left (-X):
    // Cells are [0,0], [1,0], [0,1]. So +Y has [-W/2..+W/2], -Y has [-W/2..-W/2+P].
    const outerCorner = [
      [-W / 2, -D / 2],
      [-W / 2 + P - wallGap, -D / 2],
      [-W / 2 + P - wallGap, D / 2 - P + wallGap],
      [W / 2, D / 2 - P + wallGap],
      [W / 2, D / 2],
      [-W / 2, D / 2],
    ];
    if (underside === 'hollow') {
      const innerCorner = [
        [-W / 2 + wall, -D / 2 + wall],
        [-W / 2 + P - wallGap - wall, -D / 2 + wall],
        [-W / 2 + P - wallGap - wall, D / 2 - P + wallGap - wall],
        [W / 2 - wall, D / 2 - P + wallGap - wall],
        [W / 2 - wall, D / 2 - wall],
        [-W / 2 + wall, D / 2 - wall],
      ];
      appendHollowPrism(out, outerCorner, innerCorner, 0, H, roof);
    } else {
      appendClosedPolygonPrism(out, outerCorner, 0, H);
    }
  } else if (part.shape === 'slope' || part.shape === 'cheese') {
    const isCheese = part.shape === 'cheese';
    const lip = (isCheese ? 1.6 : 1.8) * scale;
    const yFront = -D / 2;
    const yBack = D / 2;
    const yRidge = isCheese ? yBack - 1.4 * scale : yBack - P + wallGap;
    const outerYZ = [
      [yFront, 0],
      [yBack, 0],
      [yBack, H],
      [yRidge, H],
      [yFront, lip],
    ];
    if (underside === 'hollow') {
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
        [yIn0, 0],
        [yIn1, 0],
      ];
      if (yTopIn < yIn1 - 0.1 * scale) {
        innerYZ.push([yIn1, zCeil], [yTopIn, zCeil]);
      } else {
        innerYZ.push([yIn1, Math.min(zCeil, zSlopeAt(yIn1))]);
      }
      innerYZ.push([yIn0, Math.max(0.4 * scale, zSlopeAt(yIn0))]);
      appendHollowExtrudedYZ(out, outerYZ, innerYZ, -W / 2, W / 2, wall);
    } else {
      appendExtrudedYZ(out, outerYZ, -W / 2, W / 2);
    }
  } else if (part.shape === 'invSlope') {
    const lip = 1.8 * scale;
    const backBottom = D / 2 - P + wallGap;
    const outerYZ = [
      [backBottom, 0],
      [D / 2, 0],
      [D / 2, H],
      [-D / 2, H],
      [-D / 2, H - lip],
    ];
    if (underside === 'hollow') {
      appendExtrudedYZ(out, outerYZ, -W / 2, W / 2, new Set([0]));
      appendBottomPocketRect(out, -W / 2, W / 2, backBottom, D / 2, 0, wall, Math.min(2.4 * scale, H - roof));
    } else {
      appendExtrudedYZ(out, outerYZ, -W / 2, W / 2);
    }
  } else if (part.shape === 'arch') {
    const pillar = P - wallGap;
    const archR = W / 2 - pillar;
    const archCenterZ = H - 2.4 * scale - archR;
    const polyXZ = [
      [-W / 2, 0],
      [-W / 2 + pillar, 0],
    ];
    const segs = 16;
    const zSpring = Math.max(1.2 * scale, archCenterZ);
    if (zSpring > 0.2) polyXZ.push([-W / 2 + pillar, zSpring]);
    for (let i = 1; i < segs; i++) {
      const a = Math.PI - (i / segs) * Math.PI;
      polyXZ.push([Math.cos(a) * archR, zSpring + Math.sin(a) * Math.min(archR, H - 2.2 * scale - zSpring)]);
    }
    if (zSpring > 0.2) polyXZ.push([W / 2 - pillar, zSpring]);
    polyXZ.push([W / 2 - pillar, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]);
    if (underside === 'hollow') {
      appendExtrudedXZ(out, polyXZ, -D / 2, D / 2, new Set([0, polyXZ.length - 4]));
      const pDepth = Math.min(2.2 * scale, H - roof);
      appendBottomPocketRect(out, -W / 2, -W / 2 + pillar, -D / 2, D / 2, 0, wall, pDepth);
      appendBottomPocketRect(out, W / 2 - pillar, W / 2, -D / 2, D / 2, 0, wall, pDepth);
    } else {
      appendExtrudedXZ(out, polyXZ, -D / 2, D / 2);
    }
  } else if (part.shape === 'window') {
    const frameW = 2.6 * scale;
    const outerXZ = [
      [-W / 2, 0],
      [W / 2, 0],
      [W / 2, H],
      [-W / 2, H],
    ];
    const innerXZ = [
      [-W / 2 + frameW, frameW],
      [W / 2 - frameW, frameW],
      [W / 2 - frameW, H - frameW],
      [-W / 2 + frameW, H - frameW],
    ];
    if (underside === 'hollow') {
      appendFrameExtrudedY(out, outerXZ, innerXZ, -D / 2, D / 2, true);
      appendBottomPocketRect(out, -W / 2, W / 2, -D / 2, D / 2, 0, wall, 2.2 * scale);
    } else {
      appendFrameExtrudedY(out, outerXZ, innerXZ, -D / 2, D / 2, false);
    }
  } else if (part.shape === 'technic') {
    const holesX = [];
    for (let i = 0; i < part.studsX - 1; i++) {
      holesX.push((i - (part.studsX - 2) / 2) * P);
    }
    const rPin = (SYSTEM_SPECS.pinHoleDiameter * scale + clearance * 0.6) / 2;
    const holeCz = 5.8 * scale;
    appendTechnicBeamY(
      out,
      W,
      H,
      -D / 2,
      D / 2,
      holesX,
      holeCz,
      rPin,
      24,
      underside === 'hollow' ? wall : 0,
      underside === 'hollow' ? 2.2 * scale : 0
    );
  } else {
    // Standard rectangular brick, plate, or tile
    const outerRect = [
      [-W / 2, -D / 2],
      [W / 2, -D / 2],
      [W / 2, D / 2],
      [-W / 2, D / 2],
    ];
    if (underside === 'hollow') {
      const innerRect = [
        [-W / 2 + wall, -D / 2 + wall],
        [W / 2 - wall, -D / 2 + wall],
        [W / 2 - wall, D / 2 - wall],
        [-W / 2 + wall, D / 2 - wall],
      ];
      appendHollowPrism(out, outerRect, innerRect, 0, H, roof);

      // Underside coupling tubes for 2xN parts (N >= 2)
      if (part.studsX >= 2 && part.studsZ >= 2 && H - roof > 0.8 * scale) {
        const zTubeTop = H - roof + EMBED;
        for (let ix = 0; ix < part.studsX - 1; ix++) {
          for (let iz = 0; iz < part.studsZ - 1; iz++) {
            const tx = (ix - (part.studsX - 2) / 2) * P;
            const ty = ((part.studsZ - 2) / 2 - iz) * P;
            appendHollowTube(out, tx, ty, 0, zTubeTop, tubeROut, tubeRIn, 16);
          }
        }
      } else if (((part.studsX === 1 && part.studsZ >= 2) || (part.studsZ === 1 && part.studsX >= 2)) && H - roof > 0.8 * scale) {
        // 1xN underside center clutch pins between studs
        const zPinTop = H - roof + EMBED;
        if (part.studsX >= 2) {
          for (let ix = 0; ix < part.studsX - 1; ix++) {
            const px = (ix - (part.studsX - 2) / 2) * P;
            appendClosedCylinder(out, px, 0, 0, zPinTop, pinR, 14, 0);
          }
        } else {
          for (let iz = 0; iz < part.studsZ - 1; iz++) {
            const py = ((part.studsZ - 2) / 2 - iz) * P;
            appendClosedCylinder(out, 0, py, 0, zPinTop, pinR, 14, 0);
          }
        }
      }
    } else {
      appendClosedBox(out, -W / 2, -D / 2, 0, W / 2, D / 2, H);
    }
  }

  // Top studs (embedded EMBED mm inside roof so there are zero coplanar faces)
  if (part.hasStuds) {
    const studCells = part.cells
      ? part.cells
      : part.shape === 'slope'
      ? Array.from({ length: part.studsX }, (_, dx) => [dx, 0])
      : Array.from({ length: part.studsX * part.studsZ }, (_, i) => [i % part.studsX, Math.floor(i / part.studsX)]);

    for (const [dx, dz] of studCells) {
      const [sx, sy] = studCenterXY(part, dx, dz, scale);
      appendClosedCylinder(out, sx, sy, H - EMBED, H + studH, studR, 16, chamfer);
    }
  }

  return Float32Array.from(out);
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

/* Calibration strip: 1x 2x4 base plate + 3x 1x2 test caps at clearance -0.05, 0, +0.05 mm. */
export function buildCalibrationTemplate(opts = {}) {
  const baseClearance = Number.isFinite(opts.clearance) ? opts.clearance : 0.15;
  const scale = Number.isFinite(opts.scale) ? opts.scale : 1;
  const underside = opts.underside === 'solid' ? 'solid' : 'hollow';
  const printer = PRINT_PRINTERS[opts.printerKey] || DEFAULT_PRINTER;

  const baseSoup = buildBrickPrintSoup('plate-2x4', { clearance: baseClearance, scale, underside });
  const baseB = bounds(baseSoup);

  const offsets = [
    { delta: -0.05, label: 'Tight' },
    { delta: 0, label: 'Nominal' },
    { delta: 0.05, label: 'Loose' },
  ];

  const bodies = [
    { name: 'Calibration Base Plate 2x4', color: '#a0a5a9', positions: transformSoup(baseSoup, { dx: 0, dy: 12 * scale, dz: 0 }) },
  ];
  const placements = [
    { partId: 'plate-2x4', name: 'Base 2×4', colorHex: '#a0a5a9', cx: 0, cy: 12 * scale, w: baseB.size[0], d: baseB.size[1], note: 'Reference' },
  ];

  offsets.forEach((entry, idx) => {
    const c = Math.max(0.03, Number((baseClearance + entry.delta).toFixed(3)));
    const capSoup = buildBrickPrintSoup('brick-1x2', { clearance: c, scale, underside });
    const capB = bounds(capSoup);
    const x = (idx - 1) * 24 * scale;
    const y = -12 * scale;
    bodies.push({
      name: `Test Cap ${entry.label} (${c}mm)`,
      color: idx === 0 ? '#c91a09' : idx === 1 ? '#237841' : '#0055bf',
      positions: transformSoup(capSoup, { dx: x, dy: y, dz: 0 }),
    });
    placements.push({
      partId: 'brick-1x2',
      name: `${entry.label} (${c} mm)`,
      colorHex: idx === 0 ? '#c91a09' : idx === 1 ? '#237841' : '#0055bf',
      cx: x,
      cy: y,
      w: capB.size[0],
      d: capB.size[1],
      note: `${c} mm`,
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
  const printer = PRINT_PRINTERS[opts.printerKey] || DEFAULT_PRINTER;
  const clearance = Number.isFinite(opts.clearance) ? opts.clearance : 0.15;
  const scale = Number.isFinite(opts.scale) ? opts.scale : 1;
  const underside = opts.underside === 'solid' ? 'solid' : 'hollow';
  const spacing = Number.isFinite(opts.spacingMm) ? opts.spacingMm : 4.0;
  const margin = 10; // keep 10 mm inside bed perimeter (gives room for sprue frame too)
  const usableW = printer.build.x - margin * 2;
  const usableD = printer.build.y - margin * 2;

  const soupCache = new Map();
  const getPartSoup = (partId) => {
    if (!soupCache.has(partId)) {
      const soup = buildBrickPrintSoup(partId, { clearance, scale, underside });
      soupCache.set(partId, { soup, bounds: bounds(soup) });
    }
    return soupCache.get(partId);
  };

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
    const { bounds: pb } = getPartSoup(brick.partId);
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
      x0,
      y0,
      massG: part.massG * scale * scale * scale,
    });
    current.cursorX += w + spacing;
    current.rowH = Math.max(current.rowH, d);
    current.maxX = Math.max(current.maxX, x0 + w);
    current.maxY = Math.max(current.maxY, y0 + d);
  }

  if (current.placements.length) plates.push(current);

  return {
    printer,
    clearance,
    scale,
    underside,
    plates: plates.map((pl, idx) => {
      // Center packed region on (0, 0) for the print bed
      const offX = -pl.maxX / 2;
      const offY = -pl.maxY / 2;
      const centered = pl.placements.map((item) => ({
        ...item,
        cx: item.x0 + item.w / 2 + offX,
        cy: item.y0 + item.d / 2 + offY,
      }));
      const estMassG = Number(centered.reduce((s, p) => s + p.massG, 0).toFixed(1));
      const estMinutes = Math.max(4, Math.round(estMassG * 2.4 + centered.length * 1.1));
      const estFilamentM = Number((estMassG / 2.98).toFixed(2));
      const usedArea = centered.reduce((s, p) => s + p.w * p.d, 0);
      const bedArea = Math.max(1, printer.build.x * printer.build.y);
      const bedUtilizationPct = Number(((usedArea / bedArea) * 100).toFixed(1));
      const fit = printerFit([pl.maxX, pl.maxY, Math.max(...centered.map((p) => p.h), 0)], printer);
      return {
        index: idx + 1,
        placements: centered,
        widthMm: Number(pl.maxX.toFixed(1)),
        depthMm: Number(pl.maxY.toFixed(1)),
        estMassG,
        estMinutes,
        estFilamentM,
        bedUtilizationPct,
        fit,
      };
    }),
  };
}

export function buildPlateBodies(plate, opts = {}) {
  const clearance = Number.isFinite(opts.clearance) ? opts.clearance : 0.15;
  const scale = Number.isFinite(opts.scale) ? opts.scale : 1;
  const underside = opts.underside === 'solid' ? 'solid' : 'hollow';
  const cache = new Map();
  const bodies = [];
  for (const item of plate.placements) {
    if (!cache.has(item.partId)) {
      cache.set(item.partId, buildBrickPrintSoup(item.partId, { clearance, scale, underside }));
    }
    const base = cache.get(item.partId);
    bodies.push({
      name: `${item.name} (${item.colorName})`,
      color: item.colorHex,
      positions: transformSoup(base, { dx: item.cx, dy: item.cy, dz: 0 }),
    });
  }
  return bodies;
}

/* Model-kit sprue sheet: wraps a packed plate inside a rectangular runner frame with row spines and break-away gates. */
export function buildSprueKit(plate, opts = {}) {
  const printer = PRINT_PRINTERS[opts.printerKey] || DEFAULT_PRINTER;
  const brickBodies = buildPlateBodies(plate, opts);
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

  // Group placements into horizontal rows by y0 (packing cursor) and add clean spacing for runner bars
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

  const outerFrame = [
    [fx0, fy0],
    [fx1, fy0],
    [fx1, fy1],
    [fx0, fy1],
  ];
  const innerFrame = [
    [fx0 + railW, fy0 + railW],
    [fx1 - railW, fy0 + railW],
    [fx1 - railW, fy1 - railW],
    [fx0 + railW, fy1 - railW],
  ];

  const sprueOut = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const [ox0, oy0] = outerFrame[i];
    const [ox1, oy1] = outerFrame[j];
    const [ix0, iy0] = innerFrame[i];
    const [ix1, iy1] = innerFrame[j];
    pushQuad(sprueOut, ox0, oy0, 0, ox1, oy1, 0, ox1, oy1, railH, ox0, oy0, railH);
    pushQuad(sprueOut, ix1, iy1, 0, ix0, iy0, 0, ix0, iy0, railH, ix1, iy1, railH);
    pushQuad(sprueOut, ox0, oy0, 0, ix0, iy0, 0, ix1, iy1, 0, ox1, oy1, 0);
    pushQuad(sprueOut, ox0, oy0, railH, ox1, oy1, railH, ix1, iy1, railH, ix0, iy0, railH);
  }

  const rails = [
    { x0: fx0, y0: fy0, x1: fx1, y1: fy0 + railW },
    { x0: fx0, y0: fy1 - railW, x1: fx1, y1: fy1 },
    { x0: fx0, y0: fy0, x1: fx0 + railW, y1: fy1 },
    { x0: fx1 - railW, y0: fy0, x1: fx1, y1: fy1 },
  ];

  const innerBot = fy0 + railW;
  const innerTop = fy1 - railW;
  const gates = [];

  // Add horizontal spine runners between rows so every brick connects straight to an adjacent bar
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
      // Embed spine 0.3 mm into left & right frame rails, slightly elevated (z=0.02) or z=0 with non-coplanar ends
      appendClosedBox(sprueOut, fx0 + railW - 0.3, sy0, 0, fx1 - railW + 0.3, sy1, railH);
      rails.push({ x0: fx0 + railW, y0: sy0, x1: fx1 - railW, y1: sy1 });
      rowTargetRailY.set(r, { yTarget: sy1, dir: -1 });
    }
    // If last row is close to top rail, connect it upward only if it has its own row > 1
    if (rowGroups.length > 2) {
      rowTargetRailY.set(rowGroups.length - 1, { yTarget: innerTop, dir: 1 });
    }
  }

  rowGroups.forEach((row, rIdx) => {
    const target = rowTargetRailY.get(rIdx);
    for (const p of row.items) {
      const gx0 = p.cx - gateW / 2;
      const gx1 = p.cx + gateW / 2;
      let gy0, gy1;
      if (target.dir < 0) {
        gy0 = target.yTarget - 0.3;
        gy1 = p.cy - p.d / 2 + 0.3;
      } else {
        gy0 = p.cy + p.d / 2 - 0.3;
        gy1 = target.yTarget + 0.3;
      }
      if (gy1 <= gy0 + 0.4) continue;
      appendClosedBox(sprueOut, gx0, gy0, 0, gx1, gy1, gateH);
      gates.push({ x0: gx0, y0: gy0, x1: gx1, y1: gy1 });
    }
  });

  const bodies = [
    { name: 'Sprue Runner Frame', color: '#6c6e68', positions: Float32Array.from(sprueOut) },
    ...brickBodies,
  ];
  const soup = mergeSoups(bodies);
  const frameBounds = bounds(soup);
  const fit = printerFit(frameBounds.size, printer);

  return {
    soup,
    bodies,
    frameBounds,
    gateCount: gates.length,
    rails,
    gates,
    fit,
  };
}

/* Full assembled display model in Z-up mm, one named body per brick. */
export function buildAssembledModelBodies(bricks, opts = {}) {
  const clearance = Number.isFinite(opts.clearance) ? opts.clearance : 0.15;
  const scale = Number.isFinite(opts.scale) ? opts.scale : 1;
  const underside = opts.underside === 'solid' ? 'solid' : 'hollow';
  const P = SYSTEM_SPECS.studPitch * scale;
  const pH = SYSTEM_SPECS.plateHeight * scale;
  const cache = new Map();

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

  const bodies = [];
  for (const brick of bricks) {
    if (!cache.has(brick.partId)) {
      cache.set(brick.partId, buildBrickPrintSoup(brick.partId, { clearance, scale, underside }));
    }
    const base = cache.get(brick.partId);
    const { spanX, spanZ } = getPartFootprint(brick.partId, brick.rot);
    const cx = (brick.x + spanX / 2) * P - midX;
    // Map grid Z -> -Y in Z-up
    const cy = -((brick.z + spanZ / 2) * P - midZ);
    const cz = brick.y * pH;
    const part = PART_MAP[brick.partId];
    const col = COLOR_MAP[brick.colorId] || { hex: '#a0a5a9', name: brick.colorId };
    bodies.push({
      name: `${part.name} #${brick.id}`,
      color: col.hex,
      positions: transformSoup(base, { dx: cx, dy: cy, dz: cz, rotDeg: brick.rot }),
    });
  }
  return bodies;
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
    const packed = packPrintPlates(bag.bricks, opts);
    for (const plate of packed.plates) {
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
  }

  files.push({ name: 'parts-list.csv', data: partsListToCsv(bom) });
  files.push({ name: 'bagging-and-build-guide.md', data: bagPlanToMarkdown(project, bom, bagPlan) });
  files.push({ name: 'assembly-booklet.html', data: bagPlanToHtmlBooklet(project, bom, bagPlan) });
  files.push({
    name: 'project.brickkit.json',
    data: JSON.stringify({ name: project.name, bricks: project.bricks }, null, 2),
  });

  return {
    bytes: writeZip(files),
    fileList: files.map((f) => f.name),
  };
}

export function inspectMeshDiagnostics(soup, printer = DEFAULT_PRINTER) {
  if (!soup || !soup.length) {
    return { triangles: 0, watertight: true, volumeMm3: 0, sizeMm: [0, 0, 0], fits: true };
  }
  const rep = edgeReport(soup);
  const b = bounds(soup);
  const fit = printerFit(b.size, printer);
  const vol = signedVolume(soup);
  return {
    triangles: soup.length / 9,
    watertight: rep.watertight,
    openEdges: rep.openEdges,
    overusedEdges: rep.overusedEdges,
    flippedEdges: rep.flippedEdges,
    volumeMm3: Number(vol.toFixed(1)),
    sizeMm: b.size.map((v) => Number(v.toFixed(1))),
    fits: fit.fits,
  };
}
