/* cutpaper.mjs: kiri-e designs as windows to cut from one dark sheet, and how a cut is followed (pure). The sheet is 400 × 500. */
const TAU = Math.PI * 2, W = 400, H = 500;
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * TAU, i / n));
const circle = (x, y, r) => ring(48, (a) => [x + Math.cos(a) * r, y + Math.sin(a) * r]);
const line = (pts, n = 10) => { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; };
/* A band between two curves, from x0 to x1. */
const band = (x0, x1, top, bottom, n = 26) => [...Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, top(x)]; }), ...Array.from({ length: n + 1 }, (_, i) => { const x = x1 + (x0 - x1) * i / n; return [x, bottom(x)]; })];
/* A seven-fingered maple leaf: long fingers, deep gaps. */
const maple = (x, y, size, turn) => {
  const fingers = [[0, 1], [0.7, 0.93], [1.4, 0.74], [2.15, 0.46]], half = [], polar = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];
  fingers.forEach(([a, r], i) => {
    const at = (along, off) => [Math.sin(a) * along * r + Math.cos(a) * off, Math.cos(a) * along * r - Math.sin(a) * off], edge = [[0.42, 0.105], [0.55, 0.125], [0.72, 0.09], [0.87, 0.04]];
    if (i) half.push(polar((a + fingers[i - 1][0]) / 2, 0.3), ...edge.map(([k, w]) => at(k, -w * (0.5 + 0.5 * r))));
    half.push(at(1, 0), ...[...edge].reverse().map(([k, w]) => at(k, w * (0.5 + 0.5 * r))));
  });
  half.push(polar(2.75, 0.16), [0.022, -0.2], [0.022, -0.42]);   // the stalk
  const c = Math.cos(turn), d = Math.sin(turn);
  return line([...half, ...half.slice(1).reverse().map(([u, v]) => [-u, v])].map(([u, v]) => [x + (u * c + v * d) * size, y - (v * c - u * d) * size]), 3);
};
const blossom = (x, y, size, turn = 0) => ring(80, (a) => { const k = ((a / TAU * 5) % 1), r = size * (0.52 + 0.48 * Math.sin(k * Math.PI) ** 0.6) * (Math.abs(k - 0.5) < 0.05 ? 0.9 : 1); return [x + Math.sin(a + turn) * r, y - Math.cos(a + turn) * r]; });

const fuji = (x) => 196 + 150 * Math.min(1, Math.abs(x - 200) / 178) ** 0.82 - (Math.abs(x - 200) < 16 ? 0 : 3);
const snow = (x) => 266 + 15 * Math.sin(x / 9) * Math.max(0, 1 - ((x - 200) / 66) ** 2) - 0.12 * Math.abs(x - 200);
const wave = (y, a, l, p) => (x) => y + a * Math.sin(x / l + p);
const scale = (x, y, r0, r1) => { const A0 = Math.PI * 1.08, A1 = Math.PI * 1.92, n = 16; return [...Array.from({ length: n + 1 }, (_, i) => { const a = A0 + (A1 - A0) * i / n; return [x + Math.cos(a) * r1, y + Math.sin(a) * r1]; }), ...Array.from({ length: n + 1 }, (_, i) => { const a = A1 + (A0 - A1) * i / n; return [x + Math.cos(a) * r0, y + Math.sin(a) * r0]; })]; };

export const DESIGNS = {
  fuji: { name: 'Fuji at dusk', jp: '富士', windows: [
    ['the sun', circle(292, 104, 38)],
    ['a long cloud', band(36, 226, (x) => 96 - 13 * Math.sin((x - 36) / 190 * Math.PI) - 5 * Math.sin(x / 15), (x) => 102 + 5 * Math.sin((x - 36) / 190 * Math.PI))],
    ['a low cloud', band(196, 364, (x) => 176 - 11 * Math.sin((x - 196) / 168 * Math.PI) - 4 * Math.sin(x / 13), (x) => 182 + 4 * Math.sin((x - 196) / 168 * Math.PI))],
    ['the snow cap', band(140, 260, fuji, (x) => Math.max(fuji(x) + 1, snow(x)), 40)],
    ['the mountain', band(40, 360, (x) => Math.max(fuji(x) + 11, Math.abs(x - 200) < 62 ? snow(x) + 11 : 0), () => 366, 54)],
    ['the far water', band(36, 364, wave(384, 4, 21, 0), wave(403, 4, 21, 1), 40)], ['the near water', band(36, 364, wave(417, 5, 25, 2), wave(437, 5, 25, 3), 40)], ['the shore', band(36, 364, wave(451, 5, 30, 4), () => 470, 40)],
  ] },
  momiji: { name: 'Maple on the stream', jp: '紅葉', windows: [
    ['a large leaf', maple(136, 138, 96, -0.35)], ['a small leaf', maple(300, 92, 58, 0.5)], ['a turning leaf', maple(292, 232, 70, 2.5)], ['a fallen leaf', maple(112, 292, 54, 1.3)],
    ['the first ripple', band(36, 364, wave(344, 9, 30, 0), wave(362, 8, 32, 0.5), 44)], ['the second ripple', band(36, 364, wave(378, 9, 34, 1.3), wave(398, 8, 34, 1.9), 44)], ['the third ripple', band(36, 364, wave(414, 9, 38, 2.6), wave(436, 8, 36, 3.2), 44)],
  ] },
  sakura: { name: 'Moon, blossom and waves', jp: '花月', windows: [
    ['the moon', circle(262, 134, 78)], ['a large blossom', blossom(110, 120, 56, 0.2)], ['a blossom', blossom(92, 236, 40, 0.8)], ['a small blossom', blossom(186, 246, 30, 1.9)], ['a petal flower', blossom(300, 262, 34, 0.5)],
    ...[[92, 418], [200, 418], [308, 418]].flatMap(([x, y], i) => [[`wave ${i + 1}, outer ring`, scale(x, y, 37, 50)], [`wave ${i + 1}, inner ring`, scale(x, y, 13, 27)]]),
    ['the sea line', band(40, 360, () => 436, () => 462)],
  ] },
};
for (const d of Object.values(DESIGNS)) d.windows = d.windows.map(([name, points]) => ({ name, points }));

export const PAPERS = [['#d8432e', 'vermilion'], ['#e9a23b', 'kerria gold'], ['#f3c6c8', 'cherry pink'], ['#8fae5d', 'young leaf'], ['#2f6f8f', 'indigo water'], ['#f4ead2', 'plain washi'], ['#7d5a86', 'wisteria'], ['#3f4f8c', 'bellflower blue']];

/* The outline as evenly spaced dots, and a knife that marks the dots it passes near. */
export function dotsOf(points, gap = 6) {
  const out = []; let carry = 0;
  points.forEach((a, i) => { const b = points[(i + 1) % points.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let t = gap - carry; if (l < 1e-9) return; while (t <= l) { out.push([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]); t += gap; } carry = l - (t - gap); });
  return out;
}
export const startCut = (window) => { const dots = dotsOf(window.points); return { dots, cut: new Uint8Array(dots.length), done: 0 }; };
export function cutAlong(state, a, b, reach = 13) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  state.dots.forEach(([x, y], i) => { if (state.cut[i]) return; const t = l2 ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0; if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) <= reach) { state.cut[i] = 1; state.done++; } });
  return state.done / state.dots.length;
}
export const inside = (points, x, y) => { let hit = false; for (let i = 0, j = points.length - 1; i < points.length; j = i++) { const [ax, ay] = points[i], [bx, by] = points[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) hit = !hit; } return hit; };
export const path = (points) => `M${points.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
/* A page to cut for real: 200 mm wide outlines on white. */
export const template = (d) => `<svg xmlns="http://www.w3.org/2000/svg" width="160mm" height="200mm" viewBox="0 0 ${W} ${H}"><rect x="6" y="6" width="${W - 12}" height="${H - 12}" fill="none" stroke="#000" stroke-width="1.5"/>${d.windows.map((w) => `<path d="${path(w.points)}" fill="#e4e4e4" stroke="#000" stroke-width="1"/>`).join('')}</svg>`;
export { W, H };
