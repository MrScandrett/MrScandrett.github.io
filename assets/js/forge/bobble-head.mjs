/* bobble-head.mjs — Forge's custom bobble head.
 *
 * Two prints: a Body (base with a name, torso, arms, neck) and a Head (shape, face, topper).
 * The head bobs one of two ways:
 *
 *   pivot   The neck ends in a cone point and the head has a cone-topped hole up its middle, so
 *           the head balances on the point. It is a pendulum: it only settles back upright if
 *           its centre of mass hangs BELOW the point. build() measures the real head (topper
 *           and engraved face included) and says whether it balances and how fast it wobbles.
 *   spring  A ballpoint-pen spring pushed into a socket in the neck and one in the head.
 *
 * Everything is shaped to print without supports: the head is cut flat where its sides reach
 * 45°, the hole's roof is a 40° cone, toppers lean no more than 45°, and the face is engraved
 * (its hole ceilings are short bridges). Front is −Y, the way Forge's camera looks.
 */

import { supportedText, textOutline } from './outlines.mjs';

const round = (v, places = 1) => Number(Number(v).toFixed(places));
const DEG = Math.PI / 180;
const G = 9810;                      // mm/s²
const HOLE_ROOF = 40 * DEG;          // half-angle of the cone the head balances in (≤ 45° prints)
const POINT = 14 * DEG;              // half-angle of the neck's point (narrower, so the head can rock)
const TIP = 0.8;                     // the point is cut flat at this radius (two nozzle widths)
const ENGRAVE = 1.2;                 // face depth

function poly(CS, pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; s += ax * by - bx * ay; }
  return CS.ofPolygons([s < 0 ? [...pts].reverse() : pts]);
}
/* (radius, height) profile spun round Z. */
const spin = (CS, pts, seg = 96) => poly(CS, pts).revolve(seg);

function roundedRect(CS, w, d, r) {
  const rr = Math.min(r, w / 2 - 0.05, d / 2 - 0.05);
  return CS.square([w - 2 * rr, d - 2 * rr], true).offset(rr, 'Round', 2, 64);
}

/* An ellipsoid with semi-axes a (x), b (y), c (z), cut flat where its sides lean past 45°, so it
   prints standing on the cut. Built with its flat bottom at z = z0. */
function printableEgg(M, a, b, c, z0) {
  const A = Math.max(a, b);
  const cut = (c * c) / Math.sqrt(A * A + c * c);           // depth of the 45° line below the centre
  const zc = z0 + cut;
  const egg = M.sphere(1, 96).scale([a, b, c]).translate([0, 0, zc]);
  const keep = M.cube([4 * A + 10, 4 * A + 10, 2 * c + 10], true).translate([0, 0, z0 + c + 5]);
  const k = Math.sqrt(1 - (cut * cut) / (c * c));
  return { solid: egg.intersect(keep), zc, top: zc + c, bottom: [a * k, b * k] };
}

/* Volume, centre and second moments of a closed solid, from its triangles (tetrahedra to the origin). */
export function massProps(manifold) {
  const { numProp, vertProperties: v, triVerts: t } = manifold.getMesh();
  let V = 0;
  const m1 = [0, 0, 0];
  const m2 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < t.length; i += 3) {
    const p = [0, 1, 2].map((k) => [v[t[i + k] * numProp], v[t[i + k] * numProp + 1], v[t[i + k] * numProp + 2]]);
    const [a, b, c] = p;
    const d6 = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    V += d6 / 6;
    const s = [a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]];
    for (let r = 0; r < 3; r++) {
      m1[r] += (d6 / 24) * s[r];
      for (let q = 0; q < 3; q++) m2[r][q] += (d6 / 120) * (a[r] * a[q] + b[r] * b[q] + c[r] * c[q] + s[r] * s[q]);
    }
  }
  return { volume: V, center: m1.map((x) => x / V), m2 };
}

/* How far the head can tip (degrees) before it touches the neck or the shoulders. The head is
   tipped about `pivot` (a height on the axis); equivalently the neck is tipped the other way
   inside the head. `neck` is the neck's (radius, height) outline, `room(z)` the hole's radius at
   height z inside the head (−1 = solid), `rim` the head's widest bottom half-width. */
function tiltLimit({ pivot, neck, room, headBottom, rim, shoulder }) {
  const pts = [];
  for (let i = 0; i + 1 < neck.length; i++) {
    const [r0, z0] = neck[i], [r1, z1] = neck[i + 1];
    for (let s = 0; s <= 24; s++) pts.push([r0 + ((r1 - r0) * s) / 24, z0 + ((z1 - z0) * s) / 24]);
  }
  const clear = (deg) => {
    const c = Math.cos(deg * DEG), sn = Math.sin(deg * DEG);
    for (const [r, z] of pts) {
      for (const x of [r, -r]) {
        const dz = z - pivot;
        const xr = x * c - dz * sn, zr = pivot + x * sn + dz * c;     // neck point, tipped the other way
        if (zr < headBottom) continue;
        if (Math.abs(xr) > room(zr) + 1e-6) return false;
      }
    }
    // the rim of the head dips as it tips; it must stay above the shoulders
    return pivot + (headBottom - pivot) * c - rim * sn >= shoulder + 0.3;
  };
  let deg = 0;
  while (deg < 45 && clear(deg + 0.25)) deg += 0.25;
  return deg;
}

/* Raised name, centred on the origin in X/Y, `height` tall. */
function nameSolid(ctx, text, size, height) {
  const { contours, width } = textOutline(ctx.font, text, size);
  if (!contours.length) return null;
  const section = ctx.CrossSection.ofPolygons(contours, 'EvenOdd').offset(0.02, 'Round', 2, 8).simplify(0.005).translate([-width / 2, -size / 2]);
  return { solid: section.extrude(height), width };
}

const SHAPES = [
  { value: 'round', label: 'Round' },
  { value: 'egg', label: 'Egg (tall)' },
  { value: 'wide', label: 'Wide' },
  { value: 'blocky', label: 'Blocky' },
];
const TOPPERS = [
  { value: 'none', label: 'Nothing (paint it on)' },
  { value: 'cat', label: 'Cat ears' },
  { value: 'spikes', label: 'Spiky hair' },
  { value: 'bun', label: 'Top knot' },
  { value: 'crown', label: 'Crown' },
  { value: 'party', label: 'Party hat' },
];
const FACES = [
  { value: 'smile', label: 'Smile' },
  { value: 'surprised', label: 'Surprised' },
  { value: 'wink', label: 'Wink' },
  { value: 'none', label: 'Blank (paint or draw one)' },
];

export const bobbleHead = {
  id: 'bobble-head',
  name: 'Bobble head',
  group: 'Fidgets',
  blurb: 'Design your own bobble head: head shape, face, hair or hat, and your name on the base. It balances on a point, so Forge checks the head\'s centre of mass to make sure it bobs instead of falling off.',
  lesson: { href: 'lessons/physics/mechanics/pendulum.html', label: 'Pendulums' },
  params: [
    { id: 'name', label: 'Name on the base', type: 'text', default: 'BOBBLE', maxLength: 14 },
    { id: 'shape', label: 'Head shape', type: 'select', default: 'round', options: SHAPES },
    { id: 'head', label: 'Head width', type: 'range', min: 30, max: 60, step: 1, default: 42, unit: 'mm' },
    { id: 'face', label: 'Face', type: 'select', default: 'smile', options: FACES, help: 'Engraved, so it prints without supports. Fill it with a paint pen.' },
    { id: 'topper', label: 'Hair or hat', type: 'select', default: 'cat', options: TOPPERS, help: 'Anything up top raises the head\'s centre of mass. Watch the BALANCE check.' },
    { id: 'body', label: 'Body height', type: 'range', min: 20, max: 60, step: 1, default: 32, unit: 'mm' },
    { id: 'arms', label: 'Arms', type: 'toggle', default: true },
    { id: 'mount', label: 'How it bobs', type: 'select', default: 'pivot', options: [
      { value: 'pivot', label: 'Balances on a point (nothing else to buy)' },
      { value: 'spring', label: 'Pen spring (springier)' },
    ] },
    { id: 'point', label: 'Balance point height', type: 'range', min: 35, max: 85, step: 1, default: 65, unit: '%', showIf: (p) => p.mount === 'pivot', help: 'How far up inside the head the neck\'s point reaches. Higher puts the point further above the centre of mass: steadier, quicker wobble.' },
    { id: 'neck', label: 'Neck gap', type: 'range', min: 2, max: 10, step: 0.5, default: 4, unit: 'mm', showIf: (p) => p.mount === 'pivot', help: 'Visible neck under the head. More gap lets it tip further.' },
    { id: 'springD', label: 'Spring diameter', type: 'range', min: 3, max: 7, step: 0.1, default: 4.5, unit: 'mm', showIf: (p) => p.mount === 'spring', help: 'Measure the spring from a clicky pen with calipers.' },
    { id: 'springL', label: 'Spring length', type: 'range', min: 12, max: 40, step: 0.5, default: 22, unit: 'mm', showIf: (p) => p.mount === 'spring' },
  ],
  build(ctx, p) {
    const { Manifold: M, CrossSection: CS } = ctx;
    const { clearance, nozzle } = ctx.settings;
    const verdicts = [];
    const pivotMount = p.mount === 'pivot';

    /* ── body ─────────────────────────────────────────────────────────── */
    const baseH = 5;
    const h = p.body;
    const rs = Math.max(9, p.head * 0.3);                 // shoulder radius
    const rw = rs * 0.8;                                   // waist radius
    const deep = 0.78;                                     // torso is flattened front to back
    const z0 = baseH, z1 = z0 + 0.78 * h, z2 = z0 + h;     // waist, shoulders, top of shoulders
    const rn = Math.min(5, Math.max(3.2, p.head * 0.09));  // neck
    const profile = [[0, z0 - 0.01], [rw, z0 - 0.01]];
    for (let i = 0; i <= 10; i++) {
      const t = (i / 10) * (Math.PI / 2);
      profile.push([rn + (rs - rn) * Math.cos(t), z1 + (z2 - z1) * Math.sin(t)]);
    }
    profile.push([0, z2]);
    let body = spin(CS, profile).scale([1, deep, 1]);
    const armR = Math.max(2.4, rs * 0.22);
    if (p.arms) {
      const arm = (side) => M.hull([
        M.sphere(armR, 32).translate([side * (rs - armR * 0.45), 0, z1 - armR * 0.2]),
        M.sphere(armR * 0.95, 32).translate([side * (rw + armR * 0.3), -rw * deep * 0.3, z0 + 0.32 * h]),
      ]);
      body = body.add(arm(1)).add(arm(-1));
    }

    // base, with the name raised in front of the figure
    const name = p.name.trim();
    const textSize = Math.min(8, Math.max(5, p.head * 0.17));
    const figureW = 2 * (rs + (p.arms ? armR * 1.4 : 0)) + 6;
    const t = name ? nameSolid(ctx, name, textSize, 1.2) : null;
    const baseW = Math.max(figureW, Math.min(150, t ? t.width + 10 : 0), p.head * 0.9);
    const frontRoom = t ? textSize + 5 : 3;
    const backY = rs * deep + 3, frontY = -(rs * deep + frontRoom);
    const baseD = backY - frontY;
    const base = roundedRect(CS, baseW, baseD, 5).extrude(baseH).translate([0, (backY + frontY) / 2, 0]);
    body = body.add(base);
    if (t) {
      const fit = Math.min(1, (baseW - 8) / t.width);
      body = body.add(t.solid.scale([fit, fit, 1]).translate([0, -(rs * deep + 1 + textSize / 2), baseH - 0.01]));
      if (!supportedText(ctx.font, name)) verdicts.push({ tone: 'warn', tag: 'NAME', text: 'Some characters are not in the font and print as "?". Stick to letters, numbers and punctuation.' });
      if (fit < 0.75) verdicts.push({ tone: 'warn', tag: 'LONG NAME', text: `The name was shrunk to ${round(textSize * fit)} mm tall to fit the base. A shorter name prints crisper.` });
    }

    /* ── head ─────────────────────────────────────────────────────────── */
    const R = p.head / 2;
    const springHole = p.springD / 2 + clearance;
    const stub = Math.max(rn, springHole + 1.6);           // spring mode: neck collar round the socket
    const stubTop = z2 + 3;
    const socket = 7;
    const springGap = p.springL - 2 * socket;
    const zhb = pivotMount ? z2 + p.neck : stubTop + Math.max(1, springGap);

    let head, zc, top, bottom, frontAt;
    if (p.shape === 'blocky') {
      const w = 2 * R, d = 1.8 * R, hh = 1.85 * R, r = 0.32 * R;
      const corners = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) corners.push(M.sphere(r, 32).translate([sx * (w / 2 - r), sy * (d / 2 - r), zhb + hh - r]));
      head = M.hull([...corners, roundedRect(CS, w, d, r).extrude(0.01).translate([0, 0, zhb])]);
      zc = zhb + hh * 0.5; top = zhb + hh; bottom = [w / 2, d / 2];
      frontAt = () => -d / 2;
    } else {
      const [a, b, c] = p.shape === 'egg' ? [0.85 * R, 0.85 * R, 1.12 * R] : p.shape === 'wide' ? [R, 0.84 * R, 0.82 * R] : [R, 0.94 * R, R];
      const egg = printableEgg(M, a, b, c, zhb);
      head = egg.solid; zc = egg.zc; top = egg.top; bottom = egg.bottom;
      frontAt = (x, z) => -b * Math.sqrt(Math.max(0, 1 - (x * x) / (a * a) - ((z - zc) * (z - zc)) / (c * c)));
    }
    const halfW = p.shape === 'blocky' ? R : p.shape === 'egg' ? 0.85 * R : R;
    const surfaceAt = (x) => (p.shape === 'blocky' ? top : zc + (top - zc) * Math.sqrt(Math.max(0, 1 - (x * x) / (halfW * halfW))));

    // hair or hat
    const add = [];
    if (p.topper === 'cat') {
      for (const s of [-1, 1]) {
        const x = s * 0.55 * halfW, z = surfaceAt(x * 1.1);
        add.push(M.cylinder(0.55 * R, 0.3 * R, 0.6, 32).scale([1, 0.5, 1]).rotate([0, s * 15, 0]).translate([x, 0, z - 0.2 * R]));
      }
    } else if (p.topper === 'spikes') {
      add.push(M.cylinder(0.55 * R, 0.2 * R, 0.4, 24).translate([0, 0, top - 0.18 * R]));
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * 2 * Math.PI + Math.PI / 2;
        const x = 0.42 * halfW * Math.cos(ang), y = 0.38 * halfW * Math.sin(ang);
        const z = surfaceAt(Math.hypot(x, y)) - 0.16 * R;
        const lean = 22, dir = Math.atan2(y, x) / DEG;
        add.push(M.cylinder(0.45 * R, 0.17 * R, 0.4, 24).rotate([0, lean, 0]).rotate([0, 0, dir]).translate([x, y, z]));
      }
    } else if (p.topper === 'bun') {
      const knot = printableEgg(M, 0.32 * R, 0.32 * R, 0.28 * R, top - 0.12 * R);
      add.push(knot.solid);
    } else if (p.topper === 'crown') {
      const rc = 0.5 * halfW, zb = surfaceAt(rc + 1) - 1.5, hc = 0.42 * R;
      let crown = M.cylinder(hc + 1.5, rc + 0.8, rc + 0.8, 64).subtract(M.cylinder(hc + 4, rc - 1.2, rc - 1.2, 64).translate([0, 0, -1])).translate([0, 0, zb]);
      const notches = [];
      for (let k = 0; k < 5; k++) {
        const ang = ((k + 0.5) / 5) * 360 + 90;
        notches.push(M.cylinder(hc, 0, hc * Math.tan(35 * DEG), 4).rotate([0, 0, 45]).scale([1, 1.6, 1]).translate([rc, 0, zb + 1.5 + hc * 0.45]).rotate([0, 0, ang]));
      }
      add.push(crown.subtract(M.union(notches)));
    } else if (p.topper === 'party') {
      add.push(M.cylinder(0.85 * R, 0.4 * R, 0.5, 48).translate([0, 0, top - 0.15 * R]));
    }
    if (add.length) head = head.add(M.union(add));

    // face, engraved into the front
    const eyeZ = zc + 0.14 * (top - zc), eyeX = 0.34 * halfW, eyeR = Math.max(1.2, 0.07 * R);
    const toFace = (section, x, z, depth = ENGRAVE) => {
      const y = frontAt(x, z);
      return section.extrude(depth + 6).rotate([90, 0, 0]).translate([0, y + depth, 0]);
    };
    const cuts = [];
    if (p.face !== 'none') {
      const eye = (x) => toFace(CS.circle(eyeR, 32).translate([x, eyeZ]), x, eyeZ);
      const shut = (x) => toFace(CS.difference([CS.circle(eyeR * 1.5, 32), CS.circle(eyeR * 0.75, 32), CS.square([eyeR * 4, eyeR * 2]).translate([-eyeR * 2, -eyeR * 2])]).translate([x, eyeZ - eyeR * 0.4]), x, eyeZ);
      cuts.push(eye(-eyeX), p.face === 'wink' ? shut(eyeX) : eye(eyeX));
      const mouthZ = zc - 0.3 * (top - zc);
      if (p.face === 'surprised') cuts.push(toFace(CS.circle(eyeR * 1.3, 32).translate([0, mouthZ]), 0, mouthZ));
      else {
        const r1 = 0.3 * halfW, r0 = r1 - Math.max(1.2, 0.06 * R);
        const arc = CS.difference([CS.circle(r1, 64), CS.circle(r0, 64), CS.square([3 * r1, 3 * r1]).translate([-1.5 * r1, -r1 * 0.45])]);
        cuts.push(toFace(arc.translate([0, mouthZ + r1 * 0.75]), 0, mouthZ, ENGRAVE + 0.3));
      }
    }
    if (cuts.length) head = head.subtract(M.union(cuts));

    /* ── how it bobs ──────────────────────────────────────────────────── */
    const rim = Math.max(...bottom);
    const narrow = Math.min(...bottom);
    let neckOutline, pivot, room, demo;
    const stats = [];
    if (pivotMount) {
      const rc = Math.min(narrow - Math.max(2.4, 3 * nozzle), rn + 6);
      const headH = top - zhb;
      let zA = zhb + (p.point / 100) * headH;
      zA = Math.min(zA, top - 4);
      // the hole: a 40° cone roof that opens into a straight bore of radius rc
      const roofBase = zA - (rc - TIP) / Math.tan(HOLE_ROOF);
      const hole = spin(CS, [[0, zhb - 1], [rc, zhb - 1], [rc, roofBase], [0, zA]]);
      head = head.subtract(hole);
      if (rc < rn + 1) verdicts.push({ tone: 'bad', tag: 'NECK HOLE', text: `The ${p.shape} head is only ${round(2 * narrow)} mm across at the bottom, which leaves no room for the hole the neck sits in. Make the head wider or pick a rounder shape.` });

      // the neck's point, seated on the cone roof with one clearance of air
      const zT = zA - TIP / Math.tan(HOLE_ROOF) - clearance / Math.sin(HOLE_ROOF);
      const rJ = Math.min(rn, TIP + (zT - (z2 - 1)) * Math.tan(POINT));
      const zJ = zT - (rJ - TIP) / Math.tan(POINT);
      neckOutline = [[rJ, z2 - 1], [rJ, zJ], [TIP, zT]];
      body = body.add(spin(CS, [[0, z2 - 1], ...neckOutline, [0, zT]], 64));
      pivot = zT;
      room = (z) => (z >= zA ? -1 : Math.min(rc, roofBase <= z ? (zA - z) * Math.tan(HOLE_ROOF) : rc));

      // Is it a pendulum or a pencil balanced on its tip?
      const mp = massProps(head);
      const below = pivot - mp.center[2];
      if (below <= 0.3) {
        verdicts.push({ tone: 'bad', tag: 'TOPPLES', text: `The head's centre of mass is ${round(Math.abs(below))} mm ${below < 0 ? 'above' : 'level with'} the balance point, so it falls off instead of bobbing (like a pencil on its tip). Raise "Balance point height", or pick a lighter topper.` });
      } else {
        // small-swing pendulum about the point: f = √(m g d / I) / 2π, the same for any density
        const [, cy, cz] = mp.center;
        const I = mp.m2[1][1] + mp.m2[2][2] - 2 * pivot * cz * mp.volume + pivot * pivot * mp.volume;
        const f = Math.sqrt((mp.volume * G * below) / I) / (2 * Math.PI);
        verdicts.push({ tone: below < 1.5 ? 'warn' : 'ok', tag: 'BALANCE', text: `The head's centre of mass hangs ${round(below)} mm below the point it balances on, so it always swings back upright. It is a pendulum: it wobbles about ${round(f)} times a second.${below < 1.5 ? ' That is barely below: a little paint or glue on top could tip it over.' : ''}` });
        stats.push({ label: 'Centre of mass', value: `${round(below)} mm below the point` }, { label: 'Wobble', value: `≈ ${round(f)} per second` });
        if (Math.abs(cy) > 0.6) verdicts.push({ tone: 'warn', tag: 'LEANS', text: `The head is ${round(Math.abs(cy))} mm heavier to the ${cy < 0 ? 'front' : 'back'}, so it rests tipped slightly ${cy < 0 ? 'forward' : 'back'}.` });
      }
    } else {
      const headSocket = M.cylinder(socket + 1, springHole, springHole, 32).translate([0, 0, zhb - 1]);
      head = head.subtract(headSocket);
      body = body.add(M.cylinder(stubTop - z2 + 1, stub, stub, 48).translate([0, 0, z2 - 1]))
        .subtract(M.cylinder(socket + 1, springHole, springHole, 32).translate([0, 0, stubTop - socket]));
      neckOutline = [[stub, z2 - 1], [stub, stubTop]];
      pivot = stubTop + Math.max(1, springGap) / 2;
      room = () => -1;
      if (springGap < 3) verdicts.push({ tone: 'bad', tag: 'SPRING', text: `A ${p.springL} mm spring sunk ${socket} mm into each socket leaves ${round(Math.max(0, springGap))} mm showing, too little to bob. Use a longer spring (at least ${2 * socket + 3} mm).` });
      else verdicts.push({ tone: 'ok', tag: 'SPRING', text: `Push the ${p.springD} mm pen spring ${socket} mm into the neck and ${socket} mm into the head (a dot of glue in each socket holds it). ${round(springGap)} mm of spring shows between them.` });
      if (springHole < 1.5) verdicts.push({ tone: 'warn', tag: 'SMALL SOCKET', text: 'A socket this narrow may print closed. Drill it out, or measure the spring again.' });
      stats.push({ label: 'Spring showing', value: `${round(Math.max(0, springGap))} mm` });
    }

    const limit = tiltLimit({ pivot, neck: neckOutline, room, headBottom: zhb, rim, shoulder: z2 });
    const amp = round(Math.max(1, Math.min(limit * 0.85, 18)), 1);
    if (limit < 4) verdicts.push({ tone: 'warn', tag: 'STIFF', text: `The head can only tip ${round(limit)}° before it ${pivotMount ? 'touches the neck or shoulders' : 'hits the shoulders'}. Raise the neck gap${pivotMount ? ' or the balance point' : ' or use a longer spring'} so it bobs more.` });
    else stats.push({ label: 'Tips up to', value: `${round(limit)}°` });
    demo = {
      mode: 'spin', turns: 6, input: 'Flick the head',
      note: pivotMount
        ? 'The head rocks round on the neck\'s point. It never spins on it: the hole is a cone, and the point only touches its roof.'
        : 'The spring lets the head wobble every way. Real springs bounce up and down too.',
      pose: (u) => [[['z', -360 * u, [0, 0, pivot]], ['x', amp, [0, 0, pivot]], ['z', 360 * u, [0, 0, pivot]]], []],
    };

    if (pivotMount) verdicts.push({ tone: 'ok', tag: 'HOW IT PRINTS', text: 'The head stands on its flat bottom, cut exactly where its sides would lean past 45°, and the hole up its middle has a 40° cone roof. Print with supports OFF: support inside the hole would ruin the balance point.' });
    verdicts.push({ tone: 'ok', tag: 'TWO COLOURS', text: 'Head and body are separate prints, so print them in different colours. Fill the engraved face with a paint pen.' });

    return {
      bodies: [{ name: 'Head', manifold: head }, { name: 'Body', manifold: body }],
      demo,
      verdicts,
      stats,
    };
  },
};
