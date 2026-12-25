// The maths behind Gabriel's Horn (no DOM): y = 1/x^p for x >= 1, spun around the x-axis.
// "Area" is always the curved wall only, never the open mouth or the cut end.
// Tests: node --test tests/horn-math.test.mjs

const { PI, sqrt, log, exp, asinh, LN10 } = Math;

export const FULL_VOLUME = PI;
/** NBA court, 94 ft × 50 ft, in square metres. */
export const COURT_M2 = 94 * 50 * 0.3048 ** 2;

export const radius = (x, p = 1) => x ** -p;

/** Volume from x = 1 to x = b. */
export function volume(b, p = 1) {
  const k = 2 * p - 1;
  return Math.abs(k) < 1e-9 ? PI * log(b) : PI * (1 - b ** -k) / k;
}

/** Volume of the endless horn; Infinity when p <= 1/2. */
export const volumeLimit = (p = 1) => (p > 0.5 ? PI / (2 * p - 1) : Infinity);

/** Curved area from x = 1 to x = b. Exact for p = 1, Simpson's rule in ln x otherwise. */
export function area(b, p = 1) {
  if (b <= 1) return 0;
  if (p === 1) {
    // substitute u = x²: the antiderivative is asinh(u) − √(1 + 1/u²)
    const F = (x) => asinh(x * x) - sqrt(1 + x ** -4);
    return PI * (F(b) - F(1));
  }
  const L = log(b), n = 400, h = L / n;
  const f = (u) => exp((1 - p) * u) * sqrt(1 + p * p * exp(-2 * (p + 1) * u));
  let s = f(0) + f(L);
  for (let i = 1; i < n; i++) s += f(i * h) * (i % 2 ? 4 : 2);
  return 2 * PI * s * h / 3;
}

/** Whether the endless horn's wall has a finite area. */
export const areaIsFinite = (p = 1) => p > 1;

// For large b, area(b) = 2π ln b + this constant.
const TAIL = PI * (log(2) - 1 - asinh(1) + sqrt(2));

/** log10 of the end point b whose horn has this much curved area (the length can be too big for a number). */
export function log10LengthForArea(target) {
  const far = (target - TAIL) / (2 * PI * LN10);
  if (far > 3) return far;
  let lo = 0, hi = 4;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (area(10 ** m) < target) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

/** Paint in a coat t thick (measured straight out from the axis) on the OUTSIDE, from 1 to b. */
export const outsideCoat = (t, b) => PI * (2 * t * log(b) + t * t * (b - 1));

/** Paint in a coat t thick on the INSIDE, from 1 to b. Past x = 1/t the horn is narrower than the coat, so it is simply full. */
export function insideCoat(t, b) {
  const fullFrom = 1 / t;
  const e = Math.min(b, fullFrom);
  const ring = PI * (2 * t * log(e) - t * t * (e - 1));
  return ring + (b > fullFrom ? PI * (1 / fullFrom - 1 / b) : 0);
}
export const insideCoatLimit = (t) => PI * (2 * t * log(1 / t) + t * t);
