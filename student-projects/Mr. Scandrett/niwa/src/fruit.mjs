/* fruit.mjs: fruit grown in molds, katawaku saibai (pure). What grows, what shape it takes and what it sells for.
 * The same outlines make the fruit you see and the molds you can print (prints.mjs), so a mold always matches its fruit. */
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/* `days` to ripen, `round` what it sells for grown without a mold, `size` in metres (a little larger than life), `long` its length against its width. */
export const CROPS = {
  suika: { name: 'Watermelon', jp: '西瓜', cost: 6, days: 5, round: 16, size: 0.25, long: 1, flesh: '#e0485a', rind: '#2f6b33' },
  kyuri: { name: 'Cucumber', jp: '胡瓜', cost: 2, days: 2, round: 5, size: 0.085, long: 3.2, flesh: '#d9ecb0', rind: '#3c7434' },
  meron: { name: 'Melon', jp: 'メロン', cost: 5, days: 4, round: 13, size: 0.2, long: 1, flesh: '#f2b65c', rind: '#9db36e' },
};
export const SHAPES = {
  square: { name: 'Square', jp: '四角', times: 3, print: 'moldSquare' }, heart: { name: 'Heart', jp: 'ハート型', times: 2.6, print: 'moldHeart' }, star: { name: 'Star', jp: '星型', times: 2.8, print: 'moldStar' },
};
export const BEDS = 3, SPOOL = 3, SPOOL_COST = 15, MOST_FRUIT = 40, SETS = 0.3, TOO_BIG = 0.65;   // molds a spool prints; the fruit appears at 30% and outgrows an open mold at 65%
export const fruitPrice = ({ crop, shape }) => (crop === 'suika' && shape === 'square' ? 70 : Math.round(CROPS[crop].round * (shape ? SHAPES[shape].times : 1)));
export const fruitName = ({ crop, shape }) => (shape ? `${SHAPES[shape].name} ${CROPS[crop].name.toLowerCase()}` : CROPS[crop].name);
export const growth = (bed, day) => clamp((day - bed.planted) / CROPS[bed.crop].days);
export const canClamp = (bed, day) => { const g = growth(bed, day); return !bed.mold && g >= SETS && g <= TOO_BIG; };
/* How far the fruit has filled its mold, 0 to 1. */
export const filled = (bed, day) => (bed.mold ? ease(0.4, 0.95, growth(bed, day)) : 0);

const HEART = Array.from({ length: 360 }, (_, i) => { const t = i / 360 * TAU, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5; return [(Math.atan2(y, x) + TAU) % TAU, Math.hypot(x, y) / 16.5]; }).sort((a, b) => a[0] - b[0]);
/* The outline of a shape: how far out it reaches at angle `a` (0 is right, a quarter turn is up). About 1 at its widest. */
export function outline(shape, a) {
  const at = ((a % TAU) + TAU) % TAU;
  if (shape === 'square') return (Math.abs(Math.cos(at)) ** 9 + Math.abs(Math.sin(at)) ** 9) ** (-1 / 9);
  if (shape === 'star') return 0.72 + 0.28 * (0.5 + 0.5 * Math.cos(5 * (at - Math.PI / 2))) ** 1.25;
  if (shape === 'heart') { let i = HEART.findIndex(([q]) => q > at); if (i < 0) i = 0; const b = HEART[i], p = HEART[(i + HEART.length - 1) % HEART.length], gap = ((b[0] - p[0]) + TAU) % TAU || 1; return p[1] + (b[1] - p[1]) * ((((at - p[0]) + TAU) % TAU) / gap); }
  return 1;
}
export const ring = (shape, n = 120, r = 1) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = outline(shape, a) * r; return [Math.cos(a) * k, Math.sin(a) * k]; });
/* A place on the skin. `a` goes round the outline, `p` from the front (0) to the back (pi); `t` is how far it has filled the mold. */
export function skin(crop, shape, t, a, p) {
  const long = CROPS[crop].long, s = Math.sin(p), c = Math.cos(p), flat = (v, e) => Math.sign(v) * Math.abs(v) ** e, k = shape ? t : 0;
  const plump = [Math.cos(a) * s, Math.sin(a) * s * (long > 1 ? 1 : 0.96), c * long]; if (!k) return plump;
  const r = outline(shape, a) * flat(s, 0.28) * 0.94, cut = [Math.cos(a) * r, Math.sin(a) * r, flat(c, 0.28) * long * (long > 1 ? 0.92 : 0.86)]; return plump.map((v, i) => v + (cut[i] - v) * k);
}
