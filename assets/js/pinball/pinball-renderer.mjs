/* Phases 1–2 — dimensional, top-down materials and mechanical assemblies. Board-space geometry is
   always the geometry in pinball-core; depth and shadows do not affect collisions.
   The fixed cabinet is cached. Only moving parts and their light response redraw. */
import { W, H, BALL_R, GRID, FRAME, PLUNGER, PART_TYPES, FLIPPER_REST, flipperGeom } from './pinball-core.mjs';

const TAU = Math.PI * 2;
const ink = '#10151b';
const white = '#f7f1df';
// Use literal RGB for Canvas gradients: CSS color-mix() support differs across
// older classroom browsers and invalid gradient colors abort the whole frame.
function rgb(value) {
  const s = String(value).trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  if (/^#[0-9a-f]{3}$/i.test(s)) return [1, 2, 3].map(i => parseInt(s[i] + s[i], 16));
  const match = /^rgba?\(\s*(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)/i.exec(s);
  return match ? match.slice(1, 4).map(n => Math.max(0, Math.min(255, Number(n)))) : [76, 165, 184];
}
const tint = (a, b, pct) => {
  const x = rgb(a), y = rgb(b), k = pct / 100;
  return '#' + x.map((n, i) => Math.round(n * k + y[i] * (1 - k)).toString(16).padStart(2, '0')).join('');
};
const metalStops = [[0, '#e8e9e6'], [.18, '#a1b1b9'], [.42, '#51636d'], [.58, '#dce4e5'], [1, '#53616a']];
const gradient = (ctx, x1, y1, x2, y2, stops) => {
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  for (const [pos, color] of stops) g.addColorStop(pos, color);
  return g;
};
const radial = (ctx, x, y, r, stops, dx = -.28, dy = -.35) => {
  const g = ctx.createRadialGradient(x + r * dx, y + r * dy, 0, x, y, r);
  for (const [pos, color] of stops) g.addColorStop(pos, color);
  return g;
};
const circle = (ctx, x, y, r, fill) => {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.fill();
};
const strokeCircle = (ctx, x, y, r, color, width = 1) => {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); ctx.stroke();
};
const stroke = (ctx, x, y, x2, y2, width, color) => {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
};
const rect = (ctx, x, y, w, h, fill) => { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); };
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
}

// Mechanical details share a consistent upper-left key light. These are painted
// onto the existing collision surfaces, never new or enlarged colliders.
function arcStroke(ctx, x, y, r, start, end, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, r, start, end); ctx.stroke();
}
function fastener(ctx, x, y, r, angle = -.45) {
  circle(ctx, x, y, r, '#26333a');
  circle(ctx, x, y, r * .79, '#aebec2');
  arcStroke(ctx, x, y, r * .65, Math.PI, Math.PI * 1.8, '#f2f2e3', r * .22);
  const dx = Math.cos(angle) * r * .53, dy = Math.sin(angle) * r * .53;
  stroke(ctx, x - dx, y - dy, x + dx, y + dy, r * .3, '#394950');
}
function hexNut(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + Math.PI / 6;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fillStyle = '#bac7c8'; ctx.fill();
  circle(ctx, x, y, r * .52, '#495b63');
  arcStroke(ctx, x, y, r * .42, Math.PI, Math.PI * 1.9, '#e0ebdf', r * .14);
}
// Keep a stable, readable physical palette even in light site themes. The site
// accent colors the lacquer and each mechanism without turning it into neon.
function materials(accent) {
  return {
    fieldTop: tint('#24363f', accent, 83), fieldMid: tint('#162b35', accent, 87),
    fieldBottom: tint('#0c1a25', accent, 92), edge: tint('#846445', accent, 93),
    rail: tint('#a9c4cd', accent, 88),
    bumper: tint('#df6b42', accent, 84), target: tint('#eeb85a', accent, 88),
    flipper: tint('#eee1bc', accent, 93), sling: tint('#79c0ae', accent, 90),
    rollover: tint('#65bdcb', accent, 85), post: '#c3cdd0',
  };
}
function fieldPath(ctx) {
  ctx.beginPath(); ctx.moveTo(30, H); ctx.lineTo(30, 300);
  for (const s of FRAME.slice(4)) ctx.lineTo(s[2], s[3]);
  ctx.lineTo(570, H); ctx.closePath();
}
function framePath(ctx) {
  ctx.beginPath();
  for (const s of FRAME.slice(0, 4)) { ctx.moveTo(s[0], s[1]); ctx.lineTo(s[2], s[3]); }
  ctx.moveTo(FRAME[4][0], FRAME[4][1]);
  for (const s of FRAME.slice(4)) ctx.lineTo(s[2], s[3]);
}
function cabinet(ctx, m, build, skin) {
  ctx.save();
  // Wood-toned cabinet walls, satin finish. Everything outside the arch is
  // cabinet material, not additional collision geometry.
  rect(ctx, 0, 0, W, H, gradient(ctx, 0, 0, W, 0, [[0, '#35251f'], [.025, m.edge], [.075, '#382d29'], [.5, '#211b1a'], [.925, '#382d29'], [.975, m.edge], [1, '#171416']]));
  ctx.lineWidth = .7;
  for (let i = 0; i < 28; i++) {
    const x = 2 + i * 1.02;
    ctx.strokeStyle = i % 3 === 0 ? '#d5a77a29' : '#080a0c33';
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 1, 280, x - 2, 570, x + 1, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W - x, 0); ctx.bezierCurveTo(W - x - 1, 280, W - x + 2, 570, W - x - 1, H); ctx.stroke();
  }
  // Recessed lacquered floor under the hardware. Clip all surface detail so
  // decorative texture never becomes an apparent extra wall.
  fieldPath(ctx); ctx.save(); ctx.clip();
  rect(ctx, 0, 0, W, H, gradient(ctx, 0, 14, W * .25, H, [[0, m.fieldTop], [.4, m.fieldMid], [1, m.fieldBottom]]));
  const illumination = radial(ctx, 260, 235, 620, [[0, '#d9ebf015'], [.7, '#d9ebf005'], [1, '#00000020']], 0, 0);
  rect(ctx, 0, 0, W, H, illumination);
  // Fine deterministic surface stipple: static, subtle and cheap after caching.
  let seed = 0x1361;
  for (let i = 0; i < 4200; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const x = seed % W;
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const y = seed % H;
    rect(ctx, x, y, 1.2, .8, i % 2 ? '#ffffff0b' : '#00000018');
  }
  // Subtle screen-printed lines and launch-channel inset; these are artwork,
  // not part of the collision map. The build grid stays readable above them.
  if (skin !== 'terminal' && skin !== 'notebook') {
    ctx.strokeStyle = '#a7c1d01c'; ctx.lineWidth = 1.1;
    for (const r of [188, 204, 220]) { ctx.beginPath(); ctx.arc(300, 300, r, Math.PI, TAU); ctx.stroke(); }
  }
  rect(ctx, 541, 345, 26, H - 345, gradient(ctx, 541, 0, 567, 0, [[0, '#00000060'], [.2, '#455b6233'], [.5, '#8faab233'], [.8, '#2b414642'], [1, '#00000070']]));
  rect(ctx, 190, 852, 190, 48, gradient(ctx, 0, 852, 0, H, [[0, '#00000000'], [1, '#000000a0']]));
  // Soft vignette and cabinet lip, without obscuring the board boundaries.
  rect(ctx, 0, 0, 80, H, gradient(ctx, 30, 0, 80, 0, [[0, '#00000070'], [1, '#00000000']]));
  rect(ctx, 520, 0, 80, H, gradient(ctx, 520, 0, 570, 0, [[0, '#00000000'], [1, '#00000070']]));
  if (build) {
    const gap = GRID * (skin === 'terminal' ? 2 : 3);
    ctx.fillStyle = '#e2f0f34d';
    for (let x = gap; x < W; x += gap) for (let y = gap; y < H; y += gap) ctx.fillRect(x - .8, y - .8, 1.6, 1.6);
  }
  ctx.restore();
  // Top arch and fixed rails: hard edges, dark sidewalls and bright metal face.
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.save(); ctx.translate(2, 4); ctx.strokeStyle = '#00000076'; ctx.lineWidth = 12; framePath(ctx); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = '#1a242b'; ctx.lineWidth = 8; framePath(ctx); ctx.stroke();
  ctx.strokeStyle = '#a5b3b6'; ctx.lineWidth = 6; framePath(ctx); ctx.stroke();
  ctx.strokeStyle = '#dce4df'; ctx.lineWidth = 1.3; ctx.save(); ctx.translate(-1, -1); framePath(ctx); ctx.stroke(); ctx.restore();
  // Narrow satin cabinet trim, outside the collision frame.
  rect(ctx, 3, 0, 7, H, gradient(ctx, 3, 0, 10, 0, [[0, '#42382f'], [.35, '#c6b18b'], [.6, '#7f705c'], [1, '#1f2323']]));
  rect(ctx, 590, 0, 7, H, gradient(ctx, 590, 0, 597, 0, [[0, '#242828'], [.4, '#7f705c'], [.65, '#c6b18b'], [1, '#42382f']]));
  // The fixed side trims are screwed into the cabinet outside the playfield.
  for (let y = 62; y < H; y += 112) {
    fastener(ctx, 15, y, 3.3, -.6);
    fastener(ctx, W - 15, y, 3.3, .6);
  }
  ctx.restore();
}

function segmentShape(ctx, p, m, flash, lit) {
  const dx = p.x2 - p.x, dy = p.y2 - p.y, len = Math.hypot(dx, dy);
  if (!(len > 0)) return;
  const r = p.type === 'wall' ? 3 : p.type === 'sling' ? 5 : 4;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const at = (t, offset = 0) => [p.x + dx * t + nx * offset, p.y + dy * t + ny * offset];
  const along = (start, end, offset, width, color) => stroke(ctx, ...at(start, offset), ...at(end, offset), width, color);
  const cross = (stops) => gradient(ctx, p.x - nx * r, p.y - ny * r, p.x + nx * r, p.y + ny * r, stops);
  const angle = Math.atan2(dy, dx);

  // Wall: folded steel rail with a machined channel and countersunk bolts.
  if (p.type === 'wall') {
    along(0, 1, 0, r * 2, '#26333b');
    along(0, 1, 0, r * 1.68, cross(metalStops));
    along(.015, .985, -r * .46, r * .28, '#eef3e9');
    along(.015, .985, r * .45, r * .2, '#455760');
    if (len > 15) {
      fastener(ctx, ...at(.045), r * .62, angle + Math.PI / 4);
      fastener(ctx, ...at(.955), r * .62, angle + Math.PI / 4);
    }
    return;
  }
  // The real sling is a rubber band tensioned around posts. The simulator's
  // simplified straight active edge stays straight: no false triangular collision.
  if (p.type === 'sling') {
    along(0, 1, 0, r * 2, '#10191b');
    along(0, 1, 0, r * 1.78, cross([[0, '#b2d7cd'], [.25, m.sling], [.52, '#274b49'], [1, '#142a2d']]));
    along(.06, .94, -r * .51, r * .20, '#e0f0cf');
    along(.06, .94, r * .50, r * .24, '#132527');
    if (len > 20) {
      // The central strike blade remains entirely inside the contact band.
      along(.34, .66, 0, r * .62, flash ? '#f3ffcf' : '#9bb6b6');
      along(.38, .62, -r * .10, r * .19, '#edf3de');
      fastener(ctx, ...at(0), r * .82, angle);
      fastener(ctx, ...at(1), r * .82, angle);
    }
    return;
  }
  // Stand-up target: molded, amber impact face fitted to a metal bracket.
  along(0, 1, 0, r * 2, '#4b3a2a');
  along(0, 1, 0, r * 1.78, cross([[0, '#fff3bc'], [.24, lit || flash ? '#ffe59b' : m.target], [.68, m.target], [1, '#785130']]));
  along(.04, .96, r * .48, r * .34, '#a2865d');
  along(.04, .96, -r * .43, r * .24, lit || flash ? '#fffde5' : '#fff0c0');
  if (len > 22) {
    fastener(ctx, ...at(.06), r * .48, angle + Math.PI / 4);
    fastener(ctx, ...at(.94), r * .48, angle + Math.PI / 4);
    if (lit || flash) along(.23, .77, 0, r * .64, '#fff4b7');
    else along(.23, .77, 0, r * .22, '#9b682f');
  }
}
function bumper(ctx, p, m, flash) {
  const { x, y, r } = p;
  // Outer rubber skirt is the exact physical radius. The nested assembly is
  // the steel kick ring, recessed collar, molded translucent lamp cap and bolts.
  circle(ctx, x, y, r, radial(ctx, x, y, r, [[0, '#5a6668'], [.76, '#393f3e'], [.9, '#161f21'], [1, '#101619']]));
  arcStroke(ctx, x, y, r * .94, Math.PI * .86, Math.PI * 1.62, '#8a9894', r * .055);
  circle(ctx, x, y, r * .89, radial(ctx, x, y, r * .89, [[0, '#e8ebe2'], [.52, '#889da3'], [.72, '#455a66'], [.86, '#d6e2e0'], [1, '#58666a']]));
  // A chrome strike ring catches two distinct reflections on its upper rim.
  arcStroke(ctx, x, y, r * .82, Math.PI * .92, Math.PI * 1.68, '#f5f3dc', r * .045);
  arcStroke(ctx, x, y, r * .82, -.12, Math.PI * .35, '#a4b8be', r * .036);
  circle(ctx, x, y, r * .73, '#2b3031');
  // Compress the visible cap very slightly on contact, not its collision ring.
  const capR = r * (.66 - flash * .035);
  circle(ctx, x, y, capR, radial(ctx, x, y, capR, [[0, flash ? '#fff5c0' : '#ffd8a3'], [.27, flash ? '#ffc35b' : m.bumper], [.72, m.bumper], [1, '#6d2a22']]));
  // The milky acrylic dome has molded concentric details and a warm lamp center.
  strokeCircle(ctx, x, y, capR * .83, '#ffdcb095', r * .04);
  circle(ctx, x, y, capR * .42, radial(ctx, x, y, capR * .42, [[0, flash ? '#fffdf0' : '#f9e1aa'], [.55, '#d5a875'], [1, '#8f553c']]));
  ellipse(ctx, x - capR * .16, y - capR * .34, capR * .40, capR * .105, '#fff4d7aa');
  // Two screw heads on the metal collar, clear of the moving cap.
  for (const side of [-1, 1]) fastener(ctx, x + side * r * .77, y, r * .092, side * .65);
}
function rollover(ctx, p, m, flash) {
  const { x, y, r } = p;
  // This is an inlaid switch, not a raised obstacle: metal bezel, translucent
  // insert, then a thin spring-wire actuator sitting across the center.
  circle(ctx, x, y, r, '#0b1519');
  circle(ctx, x, y, r * .91, radial(ctx, x, y, r * .91, [[0, '#a2b1b8'], [.72, '#a6b9ba'], [.9, '#dbe3d9'], [1, '#36494f']]));
  circle(ctx, x, y, r * .78, radial(ctx, x, y, r * .78, [[0, flash ? '#f3ffe3' : m.rollover], [.59, flash ? '#9aebd8' : '#367b87'], [1, '#1f4b56']]));
  strokeCircle(ctx, x, y, r * .66, '#d3f4ef77', r * .065);
  // Recess and wire indicate a pass-through rollover switch. The wire settles
  // on activation; the sensor's simulated circle is unchanged.
  ellipse(ctx, x, y, r * .29, r * .61, '#142e38a0');
  const shift = flash * r * .09;
  ctx.beginPath(); ctx.moveTo(x - r * .16, y + r * .50);
  ctx.bezierCurveTo(x - r * .49, y - r * .13 + shift, x + r * .49, y - r * .56 + shift, x + r * .16, y + r * .50);
  ctx.strokeStyle = flash ? '#fff8c9' : '#d3e5df'; ctx.lineWidth = r * .10; ctx.lineCap = 'round'; ctx.stroke();
}
function post(ctx, p) {
  const { x, y, r } = p;
  // The protective rubber sleeve sits around a threaded metal mounting post.
  circle(ctx, x, y, r, radial(ctx, x, y, r, [[0, '#718183'], [.64, '#465456'], [.85, '#242f33'], [1, '#111b1e']]));
  circle(ctx, x, y, r * .73, radial(ctx, x, y, r * .73, [[0, '#f0f3e8'], [.62, '#aabbbd'], [1, '#516770']]));
  hexNut(ctx, x, y, r * .56);
  fastener(ctx, x, y, r * .30, .35);
}
function flipperPath(ctx, g, k = 1) {
  const angle = Math.atan2(g.y2 - g.y1, g.x2 - g.x1), a = angle + Math.PI / 2;
  ctx.beginPath(); ctx.arc(g.x1, g.y1, g.r1 * k, a, a + Math.PI);
  ctx.arc(g.x2, g.y2, g.r2 * k, a + Math.PI, a + TAU); ctx.closePath();
}
function flipper(ctx, g, m) {
  const dx = g.x2 - g.x1, dy = g.y2 - g.y1;
  const a = Math.atan2(dy, dx), nx = -Math.sin(a), ny = Math.cos(a);
  const at = (t, offset = 0) => [g.x1 + dx * t + nx * offset, g.y1 + dy * t + ny * offset];
  // Dark red replaceable rubber sleeve, separately beveled nylon bat. The
  // full outer path is the physical tapered rod used by the physics engine.
  flipperPath(ctx, g); ctx.fillStyle = gradient(ctx, g.x1 - nx * g.r1, g.y1 - ny * g.r1, g.x1 + nx * g.r1, g.y1 + ny * g.r1,
    [[0, '#ce5848'], [.28, '#9c362f'], [.7, '#641d24'], [1, '#2c1820']]); ctx.fill();
  flipperPath(ctx, g, .79); ctx.fillStyle = '#523a31'; ctx.fill();
  flipperPath(ctx, g, .72);
  ctx.fillStyle = gradient(ctx, g.x1 - nx * 10, g.y1 - ny * 10, g.x1 + nx * 10, g.y1 + ny * 10,
    [[0, '#fff9e6'], [.25, m.flipper], [.68, '#d1be94'], [1, '#887650']]); ctx.fill();
  // Tapered molded rib, lightly inset into the nylon and following the swing.
  stroke(ctx, ...at(.22, -2), ...at(.88, -1), 1.3, '#fffbe3');
  stroke(ctx, ...at(.25, 2), ...at(.85, 1), 1, '#ad9974');
  circle(ctx, g.x1, g.y1, g.r1 * .52, '#4b4539');
  circle(ctx, g.x1, g.y1, g.r1 * .44, radial(ctx, g.x1, g.y1, g.r1 * .44, [[0, '#faf9e9'], [.55, '#8d9da1'], [1, '#45575c']]));
  hexNut(ctx, g.x1, g.y1, g.r1 * .32);
}
function shadow(ctx, p, geom) {
  if (p.type === 'rollover') return; // flush in the board, no raised shadow
  if (geom) {
    ctx.save(); ctx.translate(3, 5); flipperPath(ctx, geom, 1.12); ctx.fillStyle = '#00000061'; ctx.fill(); ctx.restore(); return;
  }
  if (PART_TYPES[p.type].kind === 'circle') {
    const lift = p.type === 'bumper' ? 5 : 2;
    ellipse(ctx, p.x + lift * .75, p.y + lift, p.r + lift, p.r + lift * .6, '#00000043');
    ellipse(ctx, p.x + 1.4, p.y + lift * .6, p.r + 1.2, p.r + 1.4, '#00000077');
  } else {
    const r = p.type === 'wall' ? 3 : p.type === 'sling' ? 5 : 4;
    stroke(ctx, p.x + 2.4, p.y + 4, p.x2 + 2.4, p.y2 + 4, r * 2 + 4, '#00000040');
    stroke(ctx, p.x + 1.2, p.y + 1.7, p.x2 + 1.2, p.y2 + 1.7, r * 2 + 1, '#00000070');
  }
}
function plunger(ctx, charge) {
  const x = PLUNGER.x, y = PLUNGER.y + BALL_R;
  const pull = Math.max(0, Math.min(1, charge)), end = H - 2, head = y - 2 + pull * 6;
  // Brass bushing, steel shaft and progressively compressed coil. All moving
  // hardware fits beneath the actual launch position, inside the existing lane.
  rect(ctx, x - 12, y, 24, H - y, gradient(ctx, x - 12, 0, x + 12, 0, [[0, '#333c3d'], [.25, '#817f6a'], [.5, '#313d3e'], [.78, '#877e63'], [1, '#253236']]));
  rect(ctx, x - 4, head, 8, Math.max(1, end - head), gradient(ctx, x - 4, 0, x + 4, 0, metalStops));
  const coilEnd = end - 1, pitch = (coilEnd - head) / 5;
  for (let i = 0; i < 5; i++) {
    const sy = head + i * pitch;
    stroke(ctx, x - 6, sy + .7, x + 6, sy + pitch * .45 + .7, 1.8, '#354448');
    stroke(ctx, x - 6, sy, x + 6, sy + pitch * .45, 1.15, '#d0dcda');
  }
  rect(ctx, x - 9, head - 2, 18, 3.5, gradient(ctx, x - 9, 0, x + 9, 0, metalStops));
  rect(ctx, x - 8, end - 1.3, 16, 2, '#aa9468');
}

// A deliberately magnified, horizontal view for the launch readout. It shows
// the same charge value as the lane animation, not a second spring simulation.
function plungerPreview(ctx, charge, width, height) {
  const pull = Math.min(1, Math.max(0, charge));
  ctx.save(); ctx.setTransform(width / 320, 0, 0, height / 84, 0, 0);
  rect(ctx, 0, 0, 320, 84, gradient(ctx, 0, 0, 320, 84, [[0, '#243c47'], [1, '#0f1e28']]));
  const y = 42, head = 72 + pull * 70, stop = 260, start = head + 12;
  ellipse(ctx, 52, 65, 19, 4, '#00000055');
  circle(ctx, 48, y, 16, radial(ctx, 48, y, 16, [[0, '#ffffff'], [.37, '#bac9cb'], [.65, '#445c69'], [.84, '#cfdbd8'], [1, '#35444d']]));
  rect(ctx, 265, 17, 17, 50, '#1c282d');
  rect(ctx, 268, 19, 12, 46, gradient(ctx, 268, 0, 280, 0, metalStops));
  fastener(ctx, 274, 24, 3.6); fastener(ctx, 274, 60, 3.6, .6);
  // Shaft stays axial while the rear mounting plate stays fixed.
  stroke(ctx, head, y, 300, y, 8, '#13252e');
  stroke(ctx, head, y, 300, y, 5.5, gradient(ctx, 0, y - 4, 0, y + 4, metalStops));
  const coil = (offset, color, weight) => {
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const k = i / 96, x = start + (stop - start) * k, yy = y + Math.sin(k * TAU * 7) * 12 + offset;
      if (i === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.lineCap = 'round'; ctx.stroke();
  };
  coil(2, '#09131b', 4.8); coil(0, '#9cafb4', 3.6); coil(-.9, '#f0f5e6', 1.2);
  rect(ctx, head - 5, y - 14, 10, 28, gradient(ctx, head - 5, 0, head + 5, 0, metalStops));
  rect(ctx, head - 7, y - 10, 3, 20, '#774840');
  rect(ctx, 300, y - 10, 10, 20, gradient(ctx, 300, 0, 310, 0, [[0, '#453738'], [.5, '#a75b4d'], [1, '#352e30']]));
  ctx.restore();
}

function drawPhysicalPart(ctx, p, m, geom, flash, lit) {
  if (geom) flipper(ctx, geom, m);
  else if (p.type === 'bumper') bumper(ctx, p, m, flash);
  else if (p.type === 'rollover') rollover(ctx, p, m, flash);
  else if (p.type === 'post') post(ctx, p);
  else segmentShape(ctx, p, m, flash, lit);
}

// These canonical close-ups illustrate each mechanism independent of its chosen
// size. The real board uses exactly the saved geometry; the preview is not a
// scaled collision diagram or a change to the saved part.
const PREVIEW_PARTS = {
  wall: { type: 'wall', x: -39, y: 0, x2: 39, y2: 0 },
  sling: { type: 'sling', x: -37, y: 0, x2: 37, y2: 0 },
  target: { type: 'target', x: -23, y: 0, x2: 23, y2: 0 },
  bumper: { type: 'bumper', x: 0, y: 0, r: 26 },
  rollover: { type: 'rollover', x: 0, y: 0, r: 14 },
  post: { type: 'post', x: 0, y: 0, r: 8 },
  flipper: { type: 'flipper', x: -42.5, y: 0, side: 'left', len: 85 },
};
function mechanismPreview(ctx, type, m, width, height) {
  const p = PREVIEW_PARTS[type];
  if (!p || !(width > 0 && height > 0)) return;
  const g = type === 'flipper' ? flipperGeom(p, 0) : null;
  const bounds = g ? [105, 31] : p.r ? [p.r * 2 + 10, p.r * 2 + 10] : [Math.abs(p.x2 - p.x) + 15, 24];
  const scale = Math.min(width * .80 / bounds[0], height * .84 / bounds[1]);
  ctx.save();
  rect(ctx, 0, 0, width, height, gradient(ctx, 0, 0, width, height, [[0, m.fieldTop], [1, m.fieldBottom]]));
  ctx.setTransform(scale, 0, 0, scale, width / 2, height / 2);
  shadow(ctx, p, g); drawPhysicalPart(ctx, p, m, g, 0, false);
  ctx.restore();
}

export function createPinballRenderer(ctx, makeCanvas = () => ctx.canvas.ownerDocument.createElement('canvas')) {
  let m = materials('#4ca5b8'), accent = '#4ca5b8', skin = 'glass', cached = null, cacheKey = '';
  function setAppearance(nextAccent, nextSkin) {
    if (nextAccent === accent && nextSkin === skin) return;
    accent = nextAccent || '#4ca5b8'; skin = nextSkin || 'glass'; m = materials(accent); cacheKey = '';
  }
  function drawBoard(build, scale) {
    const w = Math.max(1, Math.round(W * scale)), h = Math.max(1, Math.round(H * scale));
    const key = `${w}|${h}|${build}|${accent}|${skin}`;
    if (key !== cacheKey) {
      cached ||= makeCanvas(); cached.width = w; cached.height = h;
      const back = cached.getContext('2d'); back.setTransform(w / W, 0, 0, h / H, 0, 0);
      cabinet(back, m, build, skin); cacheKey = key;
    }
    ctx.drawImage(cached, 0, 0, W, H);
  }
  function drawParts(parts, game) {
    const flippers = new Map(game?.flippers.map(f => [f.id, f.a]) || []);
    const geometries = parts.map(p => p.type === 'flipper' ? flipperGeom(p, flippers.get(p.id) ?? FLIPPER_REST) : null);
    // Shadows behind every part first, then surface faces. A flush sensor never
    // appears to cast a raised shadow; editor handles remain a separate pass.
    parts.forEach((p, i) => shadow(ctx, p, geometries[i]));
    parts.forEach((p, i) => {
      const f = Math.min(1, (game?.flash[p.id] || 0) / .18);
      drawPhysicalPart(ctx, p, m, geometries[i], f, !!game?.lit[p.id]);
    });
  }
  function drawBall(b) {
    const { x, y } = b, r = BALL_R;
    ellipse(ctx, x + 2.5, y + 4, r * 1.14, r * .95, '#00000085');
    circle(ctx, x, y, r, radial(ctx, x, y, r, [[0, '#ffffff'], [.25, '#e0ebec'], [.43, '#7f949f'], [.62, '#354652'], [.77, '#c5d2d4'], [1, '#34434d']]));
    ellipse(ctx, x - r * .27, y - r * .35, r * .31, r * .15, '#fffffff2');
    strokeCircle(ctx, x, y, r * .92, '#dfebed88', .65);
  }
  return { setAppearance, drawBoard, drawParts, drawBall, drawPlunger: charge => plunger(ctx, charge),
    drawMechanismPreview: (previewCtx, type, width, height) => mechanismPreview(previewCtx, type, m, width, height),
    drawPlungerPreview: (previewCtx, charge, width, height) => plungerPreview(previewCtx, charge, width, height), partColor: type => m[type] || white, overlayText: white };
}
