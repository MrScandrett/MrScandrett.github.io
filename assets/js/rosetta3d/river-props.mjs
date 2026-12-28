/* rosetta3d/river-props.mjs: the models of River Crossing, built from simple shapes into the props.mjs format (pure: no Three.js).
 * Each function returns { asset, size, at }: the baked model, its size in metres, and its centre measured from the model's own
 * origin (on the ground, in the middle; animals look along +Z). */
import { checkProp } from './props.mjs';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((n) => n / l); };
const plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);

function sculptor() {
  const xyz = [], tint = []; let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function tri(a, b, c, color, vary = 0.07) {
    const k = 1 - vary + chance() * vary * 2; xyz.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) tint.push(...color.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))));
  }
  const quad = (a, b, c, d, color, vary) => { tri(a, b, c, color, vary); tri(a, c, d, color, vary); };
  /* A round shape. `lean` tips its top forwards (+Z) by that many metres. */
  function ball([x, y, z], [rx, ry, rz], hex, { around = 9, up = 6, lean = 0, vary } = {}) {
    const color = rgb(hex), at = (i, j) => { const a = i / around * Math.PI * 2, b = j / up * Math.PI, s = Math.sin(b), t = -Math.cos(b); return [x + Math.cos(a) * s * rx, y + t * ry, z + Math.sin(a) * s * rz + lean * t]; };
    for (let i = 0; i < around; i++) for (let j = 0; j < up; j++) {
      if (j < up - 1) tri(at(i, j), at(i, j + 1), at(i + 1, j + 1), color, vary);
      if (j > 0) tri(at(i, j), at(i + 1, j + 1), at(i + 1, j), color, vary);
    }
  }
  /* A tapered rod from one point to another; a radius of 0 makes a point. */
  function rod(p, q, r0, r1, hex, { around = 7, vary } = {}) {
    const color = rgb(hex), d = unit(plus(q, p, -1)), u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(d, u);
    const at = (o, r, i) => { const a = i / around * Math.PI * 2; return o.map((n, k) => n + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * r); };
    for (let i = 0; i < around; i++) {
      const a = at(p, r0, i), b = at(p, r0, i + 1), c = at(q, r1, i + 1), e = at(q, r1, i);
      if (r0) { tri(a, b, c, color, vary); tri(p, b, a, color, vary); }
      if (r1) { tri(a, c, e, color, vary); tri(q, e, c, color, vary); } else if (!r0) continue;
    }
    if (!r0) for (let i = 0; i < around; i++) tri(p, at(q, r1, i + 1), at(q, r1, i), color, vary);
  }
  function box([x, y, z], [w, h, d], hex, vary = 0.05) {
    const color = rgb(hex), c = (i, j, k) => [x + (i - 0.5) * w, y + (j - 0.5) * h, z + (k - 0.5) * d];
    quad(c(0, 1, 0), c(0, 1, 1), c(1, 1, 1), c(1, 1, 0), color, vary); quad(c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1), color, vary);
    quad(c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1), color, vary); quad(c(0, 0, 0), c(0, 1, 0), c(1, 1, 0), c(1, 0, 0), color, vary);
    quad(c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1), color, vary); quad(c(0, 0, 0), c(0, 0, 1), c(0, 1, 1), c(0, 1, 0), color, vary);
  }
  function bake(name) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    xyz.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
    const size = hi.map((v, i) => Math.max(0.01, v - lo[i])), longest = Math.max(...size); let text = '';
    for (let i = 0; i < xyz.length; i += 3) {
      for (let k = 0; k < 3; k++) { const n = Math.round(65535 * Math.min(1, (xyz[i + k] - lo[k]) / size[k])); text += String.fromCharCode(n >> 8, n & 255); }
      text += String.fromCharCode(tint[i], tint[i + 1], tint[i + 2]);
    }
    return { asset: checkProp({ name, ratio: size.map((n) => n / longest), data: btoa(text) }), size, at: lo.map((v, i) => v + size[i] / 2) };
  }
  return { tri, quad, ball, rod, box, bake };
}

export function wolf() {
  const s = sculptor(), fur = '#6b7687', dark = '#4a5363', pale = '#d9d3c8';
  s.ball([0, 0.62, -0.12], [0.21, 0.23, 0.5], fur); s.ball([0, 0.66, 0.24], [0.25, 0.29, 0.3], fur); s.ball([0, 0.57, 0.36], [0.17, 0.2, 0.2], pale);
  s.rod([0, 0.72, 0.36], [0, 0.98, 0.58], 0.21, 0.14, fur); s.ball([0, 0.8, 0.3], [0.2, 0.18, 0.22], dark);
  s.ball([0, 1.02, 0.62], [0.17, 0.16, 0.19], fur); s.ball([0, 0.95, 0.72], [0.12, 0.09, 0.13], pale);
  s.rod([0, 0.98, 0.72], [0, 0.94, 0.96], 0.1, 0.055, fur); s.rod([0, 0.93, 0.72], [0, 0.9, 0.93], 0.075, 0.045, pale); s.ball([0, 0.96, 0.97], [0.042, 0.035, 0.035], '#1c1a20');
  for (const x of [-1, 1]) {
    s.rod([x * 0.1, 1.1, 0.58], [x * 0.14, 1.33, 0.56], 0.075, 0, dark, { around: 4 }); s.rod([x * 0.1, 1.11, 0.605], [x * 0.135, 1.27, 0.59], 0.042, 0, '#c79f94', { around: 4 });
    s.ball([x * 0.085, 1.06, 0.775], [0.027, 0.022, 0.02], '#f2b233', { around: 6, up: 4 }); s.ball([x * 0.085, 1.06, 0.793], [0.012, 0.016, 0.008], '#17141a', { around: 5, up: 4 });
    for (const z of [0.3, -0.42]) { s.rod([x * 0.13, 0.58, z], [x * 0.13, 0.28, z - (z < 0 ? 0.06 : 0)], z < 0 ? 0.115 : 0.085, 0.05, fur); s.rod([x * 0.13, 0.3, z - (z < 0 ? 0.06 : 0)], [x * 0.13, 0.05, z], 0.05, 0.043, dark); s.ball([x * 0.13, 0.04, z + 0.04], [0.06, 0.04, 0.085], dark, { around: 6, up: 4 }); }
  }
  s.rod([0, 0.66, -0.55], [0, 0.46, -0.8], 0.06, 0.115, fur); s.rod([0, 0.46, -0.8], [0, 0.22, -0.9], 0.115, 0, dark);
  return s.bake('Wolf');
}
export function goat() {
  const s = sculptor(), wool = '#f2e8d2', shade = '#d9c7a4', horn = '#a98a5c', hoof = '#4b3a2e';
  s.ball([0, 0.64, -0.08], [0.25, 0.26, 0.46], wool); s.ball([0, 0.52, -0.05], [0.21, 0.17, 0.38], shade);
  s.rod([0, 0.74, 0.26], [0, 1.03, 0.46], 0.17, 0.11, wool); s.ball([0, 1.08, 0.5], [0.13, 0.14, 0.15], wool); s.rod([0, 1.06, 0.55], [0, 0.95, 0.77], 0.115, 0.07, wool); s.ball([0, 0.94, 0.78], [0.068, 0.055, 0.045], '#dba594');
  s.rod([0, 0.9, 0.68], [0, 0.68, 0.7], 0.045, 0, shade);
  for (const x of [-1, 1]) {
    s.rod([x * 0.06, 1.18, 0.46], [x * 0.1, 1.36, 0.36], 0.042, 0.032, horn); s.rod([x * 0.1, 1.36, 0.36], [x * 0.17, 1.42, 0.18], 0.032, 0, horn);
    s.rod([x * 0.11, 1.1, 0.46], [x * 0.33, 1.02, 0.45], 0.05, 0, shade, { around: 4 });
    s.ball([x * 0.095, 1.08, 0.61], [0.024, 0.026, 0.024], '#2a2024', { around: 6, up: 4 });
    for (const z of [0.2, -0.36]) { s.rod([x * 0.14, 0.56, z], [x * 0.14, 0.1, z], 0.075, 0.042, wool); s.rod([x * 0.14, 0.11, z], [x * 0.14, 0, z], 0.045, 0.055, hoof); }
  }
  s.rod([0, 0.78, -0.48], [0, 0.95, -0.62], 0.06, 0, wool); s.ball([0, 0.72, 0.38], [0.05, 0.06, 0.05], '#d9a62e', { around: 6, up: 4 });   // a little bell at the neck
  return s.bake('Goat');
}
export function cabbages() {
  const s = sculptor(), wood = '#a9743f';
  for (let i = 0; i < 3; i++) for (const z of [-1, 1]) s.box([0, 0.12 + i * 0.17, z * 0.34], [0.94, 0.13, 0.05], wood, 0.12);
  for (let i = 0; i < 3; i++) for (const x of [-1, 1]) s.box([x * 0.45, 0.12 + i * 0.17, 0], [0.05, 0.13, 0.66], wood, 0.12);
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.box([x * 0.44, 0.27, z * 0.33], [0.09, 0.54, 0.09], '#7d5228');
  s.box([0, 0.05, 0], [0.9, 0.05, 0.66], '#7d5228');
  [[-0.24, 0.5, -0.14], [0.22, 0.5, -0.12], [-0.02, 0.51, 0.15], [0, 0.76, -0.02]].forEach(([x, y, z], n) => {
    s.ball([x, y, z], [0.18, 0.17, 0.18], n % 2 ? '#a9cf62' : '#9cc656', { around: 8 });
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + n, out = (r, h) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], w = [-Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12]; const p = out(0.11, -0.13), q = out(0.25, 0.07), l = plus(out(0.21, -0.03), w), r = plus(out(0.21, -0.03), w, -1); s.tri(p, l, q, [92, 146, 62], 0.15); s.tri(p, q, r, [104, 158, 68], 0.15); }
  });
  return s.bake('Crate of cabbages');
}
/* Boards with a flat top. They run across, along X; `deep` is along Z. */
export function boards(name, wide, tall, deep, hex = '#b98a55') {
  const s = sculptor(), n = Math.round(deep / 0.3), each = deep / n;
  s.box([0, tall / 2 - 0.05, 0], [wide - 0.1, tall - 0.1, deep - 0.04], '#5d4029');
  for (let i = 0; i < n; i++) s.box([0, tall - 0.04, -deep / 2 + each * (i + 0.5)], [wide, 0.08, each - 0.025], hex, 0.14);
  return s.bake(name);
}
export function hull(wide, tall, deep) {
  const s = sculptor(), w = wide / 2, d = deep / 2, dark = rgb('#6f4526'), rim = rgb('#93592d'), n = Math.round(deep / 0.33);
  // A flat ferry with a sloping bow at each end, so it never has to turn round.
  for (const z of [-1, 1]) { const top = [[-w, tall - 0.08, z * d], [w, tall - 0.08, z * d]], low = [[-w, 0, z * (d - 0.7)], [w, 0, z * (d - 0.7)]]; if (z > 0) s.quad(low[0], low[1], top[1], top[0], rim); else s.quad(low[1], low[0], top[0], top[1], rim); }
  for (const x of [-1, 1]) { const p = [[x * w, 0, -(d - 0.7)], [x * w, 0, d - 0.7], [x * w, tall - 0.08, d], [x * w, tall - 0.08, -d]]; if (x > 0) s.quad(p[1], p[0], p[3], p[2], dark); else s.quad(p[0], p[1], p[2], p[3], dark); }
  s.quad([-w, tall - 0.09, -d], [-w, tall - 0.09, d], [w, tall - 0.09, d], [w, tall - 0.09, -d], dark);
  for (let i = 0; i < n; i++) s.box([0, tall - 0.04, -d + deep / n * (i + 0.5)], [wide, 0.08, deep / n - 0.025], '#c08e58', 0.14);
  return s.bake('Ferry deck');
}
export function rail(long) {
  const s = sculptor(), n = Math.round(long / 1.2);
  for (let i = 0; i <= n; i++) s.rod([0, 0, (i / n - 0.5) * (long - 0.12)], [0, 0.92, (i / n - 0.5) * (long - 0.12)], 0.055, 0.05, '#7a4d2a');
  for (const y of [0.5, 0.88]) s.rod([0, y, -long / 2], [0, y, long / 2], 0.045, 0.045, '#a06b3b');
  return s.bake('Rail');
}
export function bellPost() {
  const s = sculptor(), gold = '#d8a437';
  s.box([0, 0.05, 0], [0.5, 0.1, 0.5], '#6f4526'); s.rod([0, 0.1, 0], [0, 1.42, 0], 0.075, 0.06, '#8a5831'); s.rod([0, 1.38, 0], [0.42, 1.38, 0], 0.045, 0.04, '#8a5831'); s.rod([0, 1.1, 0], [0.26, 1.38, 0], 0.03, 0.03, '#8a5831');
  s.rod([0.32, 1.38, 0], [0.32, 1.28, 0], 0.02, 0.02, '#5b6068'); s.rod([0.32, 1.28, 0], [0.32, 1.08, 0], 0.07, 0.12, gold, { around: 10 }); s.rod([0.32, 1.08, 0], [0.32, 1.03, 0], 0.12, 0.165, gold, { around: 10 }); s.ball([0.32, 1.0, 0], [0.04, 0.05, 0.04], '#7f5b1c'); s.rod([0.32, 0.98, 0], [0.32, 0.68, 0], 0.014, 0.014, '#e8d6ae'); s.ball([0.32, 0.66, 0], [0.03, 0.045, 0.03], '#b5402f');
  return s.bake('Ferry bell');
}
export function lampPost(tall = 2) {
  const s = sculptor(); s.rod([0, 0, 0], [0, tall, 0], 0.07, 0.05, '#5e4028'); s.rod([0, tall - 0.08, 0], [0, tall + 0.03, 0], 0.17, 0.15, '#3c3a40', { around: 6 });
  return s.bake('Lamp post');
}
export function lampCap() { const s = sculptor(); s.rod([0, 0, 0], [0, 0.16, 0], 0.22, 0, '#3c3a40', { around: 6 }); return s.bake('Lamp cap'); }
export function rope(long) { const s = sculptor(); s.rod([0, 0, -long / 2], [0, 0, long / 2], 0.028, 0.028, '#d2b483', { around: 5 }); return s.bake('Ferry rope'); }
export function cottage() {
  const s = sculptor(), wall = '#efe2c4', beam = '#6b4529', thatch = '#c39a4e', W = 2.6, D = 2.1, H = 2.5;
  s.box([0, 0.12, 0], [W * 2 + 0.3, 0.24, D * 2 + 0.3], '#8f8a80'); s.box([0, H / 2 + 0.2, 0], [W * 2, H, D * 2], wall, 0.03);
  for (const x of [-W, -0.95, 0.95, W]) for (const z of [-D, D]) s.box([x, H / 2 + 0.2, z], [0.17, H, 0.14], beam); for (const z of [-D, D]) for (const y of [0.35, 1.5, H + 0.15]) s.box([0, y, z * 1.005], [W * 2 + 0.1, 0.14, 0.13], beam);
  for (const x of [-W, W]) for (const z of [-D, 0, D]) s.box([x, H / 2 + 0.2, z], [0.14, H, 0.16], beam);
  s.box([0, 1.13, D + 0.06], [1, 1.9, 0.12], '#4d6f63'); s.ball([0.34, 1.1, D + 0.15], [0.05, 0.05, 0.05], '#d8a437', { around: 6, up: 4 });
  for (const x of [-1.75, 1.75]) { s.box([x, 1.55, D + 0.05], [0.95, 0.85, 0.12], '#7a5233'); s.box([x, 1.55, D + 0.1], [0.78, 0.68, 0.1], '#ffd98a', 0.02); s.box([x, 1.55, D + 0.13], [0.06, 0.7, 0.1], beam); s.box([x, 1.55, D + 0.13], [0.8, 0.06, 0.1], beam); s.box([x, 1.05, D + 0.2], [1, 0.18, 0.26], '#8a5831'); for (let i = -2; i <= 2; i++) s.ball([x + i * 0.19, 1.2, D + 0.22], [0.1, 0.09, 0.1], i % 2 ? '#d5566a' : '#f0c94f', { around: 6, up: 4 }); }
  const e = H + 0.05, top = H + 2.1, X = W + 0.45, Z = D + 0.55, color = rgb(thatch);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) for (const z of [-1, 1]) { const x0 = -X + X * 2 * i / 6, x1 = -X + X * 2 * (i + 1) / 6, at = (x, k) => [x, e + (top - e) * k + 0.12, z * Z * (1 - k)], a = at(x0, j / 5), b = at(x1, j / 5), c = at(x1, (j + 1) / 5), d = at(x0, (j + 1) / 5); if (z > 0) s.quad(a, b, c, d, color, 0.12); else s.quad(b, a, d, c, color, 0.12); }
  for (const x of [-1, 1]) { const p = [x * W, H + 0.2, -D], q = [x * W, H + 0.2, D], r = [x * W, top - 0.2, 0]; if (x > 0) s.tri(p, r, q, rgb(wall), 0.03); else s.tri(p, q, r, rgb(wall), 0.03); }
  s.rod([-X, top + 0.1, 0], [X, top + 0.1, 0], 0.15, 0.15, '#a47d3a'); s.box([1.5, top - 0.1, -0.5], [0.6, 1.7, 0.6], '#8f8a80', 0.1);
  return s.bake('Cottage');
}
export function reeds() {
  const s = sculptor();
  for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.09 * Math.sqrt(i) + 0.03, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.9 + (i * 7 % 5) * 0.13, bend = [x * 1.6, h, z * 1.6]; s.rod([x, 0, z], bend, 0.018, 0.008, i % 2 ? '#7f9a45' : '#98ab54', { around: 3 }); if (i % 3 === 0) s.rod(plus(bend, [0, -0.05, 0]), plus(bend, [0, 0.17, 0]), 0.034, 0.03, '#6b4226', { around: 5 }); }
  return s.bake('Reeds');
}
export function duck() {
  const s = sculptor(), body = '#8c6f55';
  s.ball([0, 0.1, 0], [0.13, 0.1, 0.22], body); s.rod([0, 0.13, -0.17], [0, 0.23, -0.3], 0.07, 0, '#efe9dc'); s.ball([0, 0.14, 0.14], [0.09, 0.09, 0.09], '#6e4634'); s.rod([0, 0.15, 0.15], [0, 0.29, 0.18], 0.05, 0.045, '#f2efe6'); s.ball([0, 0.33, 0.2], [0.07, 0.07, 0.08], '#2f7a57'); s.rod([0, 0.32, 0.26], [0, 0.305, 0.36], 0.035, 0.022, '#e3a62f', { around: 5 });
  for (const x of [-1, 1]) { s.ball([x * 0.11, 0.13, -0.03], [0.04, 0.07, 0.17], '#b6a48e', { around: 6 }); s.ball([x * 0.055, 0.35, 0.25], [0.012, 0.014, 0.012], '#111111', { around: 5, up: 4 }); }
  return s.bake('Duck');
}
