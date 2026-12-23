import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const C = require('../assets/js/lessons/scatter-correlation-core.js');
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

test('least-squares line and r match a hand-worked example', () => {
  // x 1,2,3  y 2,3,7: mean (2, 4), Sxy = 5, Sxx = 2 → m = 2.5, b = −1
  const s = C.stats([[1, 2], [2, 3], [3, 7]]);
  assert.ok(near(s.m, 2.5));
  assert.ok(near(s.b, -1));
  assert.ok(near(s.r, 5 / Math.sqrt(2 * 14)));
  assert.ok(near(s.sse, 1.5));
  assert.equal(C.equation(s.m, s.b), 'ŷ = 2.50x − 1.00');
});

test('perfect lines give r = ±1 and zero error; flat or single data is safe', () => {
  assert.ok(near(C.stats([[1, 2], [2, 4], [3, 6]]).r, 1));
  assert.ok(near(C.stats([[1, 6], [2, 4], [3, 2]]).r, -1));
  assert.ok(near(C.stats([[1, 2], [2, 4], [3, 6]]).sse, 0));
  const flat = C.stats([[1, 5], [2, 5], [3, 5]]);
  assert.equal(flat.r, 0);
  assert.equal(flat.m, 0);
  const one = C.stats([[4, 4]]);
  assert.equal(one.valid, false);
  assert.equal(C.stats([]).n, 0);
  const vertical = C.stats([[3, 1], [3, 5]]);
  assert.equal(vertical.valid, false);
});

test('the least-squares line beats any nudged line', () => {
  const pts = C.PRESETS.study.points;
  const s = C.stats(pts);
  for (const [dm, db] of [[0.05, 0], [-0.05, 0], [0, 0.2], [0, -0.2], [0.1, -0.4]]) {
    assert.ok(C.sseForLine(pts, s.m + dm, s.b + db) > s.sse);
  }
  const res = C.residuals(pts, s.m, s.b);
  assert.ok(near(res.reduce((a, v) => a + v, 0), 0, 1e-9), 'residuals sum to zero');
});

test('presets tell the stories the page claims', () => {
  const r = (k) => C.stats(C.PRESETS[k].points).r;
  assert.ok(r('study') > 0.9, 'study is strong positive');
  assert.ok(r('phone') < -0.9, 'phone is strong negative');
  assert.ok(Math.abs(r('none')) < 0.1, 'birthday is no correlation');
  assert.ok(Math.abs(r('curve')) < 0.3, 'the ball arc has a weak r despite a perfect pattern');
  assert.ok(r('outlier') < 0, 'one outlier flips the slope negative');
  const withoutOutlier = C.PRESETS.outlier.points.slice(0, -1);
  assert.ok(C.stats(withoutOutlier).r > 0.95, 'without it the data are strongly positive');
  for (const p of Object.values(C.PRESETS)) {
    for (const [x, y] of p.points) assert.ok(x >= 0 && x <= 10 && y >= 0 && y <= 10, p.label + ' stays on the grid');
  }
});

test('makeCorrelated hits the requested r exactly and is deterministic', () => {
  for (const target of [-0.95, -0.5, 0, 0.3, 0.88]) {
    const pts = C.makeCorrelated(42, 30, target);
    assert.equal(pts.length, 30);
    assert.ok(near(C.stats(pts).r, target, 1e-9), `r ${target}`);
    for (const [x, y] of pts) assert.ok(x >= 0.6 - 1e-9 && x <= 9.4 + 1e-9 && y >= 0.6 - 1e-9 && y <= 9.4 + 1e-9);
  }
  assert.deepEqual(C.makeCorrelated(7, 20, 0.4), C.makeCorrelated(7, 20, 0.4));
});

test('guess rounds stay in range and score by closeness', () => {
  for (let s = 1; s < 40; s++) {
    const g = C.guessRound(s);
    assert.ok(g.r >= -0.95 - 1e-9 && g.r <= 0.95 + 1e-9);
    assert.ok(g.points.length >= 25 && g.points.length <= 40);
  }
  assert.equal(C.guessScore(0.5, 0.52), 3);
  assert.equal(C.guessScore(0.4, 0.52), 2);
  assert.equal(C.guessScore(0.3, 0.52), 1);
  assert.equal(C.guessScore(-0.5, 0.52), 0);
});

test('the ice-cream link is real but vanishes once heat is taken away', () => {
  const weeks = C.confounderWeeks();
  assert.equal(weeks.length, 36);
  const raw = C.stats(C.weeksToPoints(weeks)).r;
  const ctl = C.controlForHeat(weeks);
  assert.ok(raw > 0.8, 'ice cream and rescues look strongly linked: ' + raw);
  assert.ok(Math.abs(ctl.r) < 0.1, 'leftovers are unlinked: ' + ctl.r);
  assert.ok(ctl.iceVsTemp > 0.8 && ctl.rescuesVsTemp > 0.8, 'heat drives both');
  assert.ok(weeks.every((w) => ['cool', 'warm', 'hot'].includes(w.band)));
});

test('truncated axis and extrapolation numbers match the practice answers', () => {
  const ax = C.axisExaggeration(48, 52, 46);
  assert.ok(near(ax.drawnRatio, 3));
  assert.ok(near(ax.realRatio, 52 / 48));
  assert.ok(near(C.axisExaggeration(48, 52, 0).drawnRatio, 52 / 48));
  assert.ok(isFinite(C.axisExaggeration(48, 52, 60).drawnRatio), 'axis above the small bar is clamped');
  const ex = C.extrapolation(30);
  assert.equal(ex.inside, false);
  assert.ok(ex.heightCm > 240, 'line predicts an impossible adult height');
  assert.equal(C.extrapolation(7).inside, true);
  assert.ok(Math.abs(C.extrapolation(7).heightCm - 121) < 3);
});

test('missions detect each goal', () => {
  const study = C.PRESETS.study.points;
  const s = C.stats(study);
  assert.equal(C.evaluateMissions(study, null).strongPos, true);
  assert.equal(C.evaluateMissions(C.PRESETS.phone.points, null).strongNeg, true);
  assert.equal(C.evaluateMissions(C.PRESETS.none.points, null).noCorr, true);
  assert.equal(C.evaluateMissions(study, { m: s.m, b: s.b + 0.05 }).eyeFit, true);
  assert.equal(C.evaluateMissions(study, { m: 0, b: 5 }).eyeFit, false);
  assert.equal(C.evaluateMissions(study, null).eyeFit, false);
});

test('practice answers on the page agree with the maths', () => {
  const html = readFileSync(new URL('../lessons/mathematics/statistics-and-probability/scatter-plots-correlation.html', import.meta.url), 'utf8');
  const answers = [...html.matchAll(/data-answer="([^"]+)"/g)].map((m) => Number(m[1]));
  assert.ok(answers.length >= 6);
  assert.ok(answers.includes(2.5), 'slope of (1,2),(2,3),(3,7)');
  assert.ok(answers.includes(3), 'truncated-axis ratio');
  assert.ok(answers.includes(0.64), 'r = 0.8 → r² = 0.64');
});
