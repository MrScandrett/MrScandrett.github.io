import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const core = require('../assets/js/lessons/game-theory-core.js');

test('solve2x2 identifies equilibria, dominance, mixed strategies, and Pareto cells across all presets', () => {
  // Prisoner's Dilemma: strict dominance on Hold back (index 1), single NE (1,1), 3 Pareto cells
  const pd = core.solve2x2(core.PRESETS.pd.matrix);
  assert.equal(pd.rowDom, 1);
  assert.equal(pd.colDom, 1);
  assert.deepEqual(pd.pureNE, [[1, 1]]);
  assert.equal(pd.mixed, null);
  assert.deepEqual(pd.pareto, [[0, 0], [0, 1], [1, 0]]);

  // Stag Hunt: 2 pure NE (0,0) and (1,1), mixed NE, only (0,0) Pareto
  const stag = core.solve2x2(core.PRESETS.stag.matrix);
  assert.equal(stag.rowDom, null);
  assert.deepEqual(stag.pureNE, [[0, 0], [1, 1]]);
  assert.ok(stag.mixed);
  assert.ok(Math.abs(stag.mixed.p - 2 / 3) < 1e-9);
  assert.ok(Math.abs(stag.mixed.q - 2 / 3) < 1e-9);
  assert.deepEqual(stag.pareto, [[0, 0]]);

  // Coordination: 2 pure NE, 50/50 mixed NE
  const coord = core.solve2x2(core.PRESETS.coord.matrix);
  assert.deepEqual(coord.pureNE, [[0, 0], [1, 1]]);
  assert.ok(coord.mixed);
  assert.ok(Math.abs(coord.mixed.p - 0.5) < 1e-9);
  assert.ok(Math.abs(coord.mixed.q - 0.5) < 1e-9);

  // Hawk-Dove: 2 asymmetric pure NE (0,1) and (1,0), plus interior mixed NE
  const chicken = core.solve2x2(core.PRESETS.chicken.matrix);
  assert.deepEqual(chicken.pureNE, [[0, 1], [1, 0]]);
  assert.ok(chicken.mixed);
  assert.ok(chicken.mixed.p > 0 && chicken.mixed.p < 1);

  // Zero-Sum Penalty Kick: 0 pure NE, 50/50 mixed NE with expected payoff 0
  const zero = core.solve2x2(core.PRESETS.zero.matrix);
  assert.deepEqual(zero.pureNE, []);
  assert.ok(zero.mixed);
  assert.ok(Math.abs(zero.mixed.p - 0.5) < 1e-9);
  assert.ok(Math.abs(zero.mixed.q - 0.5) < 1e-9);
  assert.ok(Math.abs(zero.mixed.euRow) < 1e-9);
});

test('solve2x2 detects weak dominance and inspectCell computes unilateral deviation gains', () => {
  const weakMatrix = [
    [[2, 2], [1, 1]],
    [[2, 0], [0, 0]]
  ];
  const solved = core.solve2x2(weakMatrix);
  assert.equal(solved.rowDom, null);
  assert.equal(solved.rowWeakDom, 0);

  const cell00 = core.inspectCell(core.PRESETS.pd.matrix, 0, 0);
  assert.equal(cell00.isNash, false);
  assert.equal(cell00.isPareto, true);
  assert.equal(cell00.rowGain, 2); // 5 - 3
  assert.equal(cell00.colGain, 2);

  const cell11 = core.inspectCell(core.PRESETS.pd.matrix, 1, 1);
  assert.equal(cell11.isNash, true);
  assert.equal(cell11.isPareto, false);
  assert.equal(cell11.rowGain, -1); // 0 - 1
});

test('expectedPayoffsVsMix computes exact indifference at Stag Hunt q*', () => {
  const ev = core.expectedPayoffsVsMix(core.PRESETS.stag.matrix, 2 / 3);
  assert.ok(Math.abs(ev.row0 - ev.row1) < 1e-9);
});

test('STRATEGIES and strategyNextHint behave accurately across all 8 repeated-game strategies', () => {
  assert.equal(core.STRATEGIES.mirror.choose([], []), 'help');
  assert.equal(core.STRATEGIES.mirror.choose(['help'], ['hold']), 'hold');
  assert.equal(core.STRATEGIES.stft.choose([], []), 'hold');
  assert.equal(core.STRATEGIES.stft.choose(['hold'], ['help']), 'help');
  assert.equal(core.STRATEGIES.tf2t.choose(['help'], ['hold']), 'help');
  assert.equal(core.STRATEGIES.tf2t.choose(['help', 'help'], ['hold', 'hold']), 'hold');
  assert.equal(core.STRATEGIES.grim.choose(['help', 'help'], ['hold', 'help']), 'hold');
  assert.equal(core.STRATEGIES.pavlov.choose(['help'], ['hold']), 'hold');
  assert.equal(core.STRATEGIES.pavlov.choose(['hold'], ['hold']), 'help');

  const rng = core.seededRng(42);
  const flips = Array.from({ length: 10 }, () => core.STRATEGIES.random.choose([], [], rng));
  assert.ok(flips.includes('help') && flips.includes('hold'));

  assert.match(core.strategyNextHint('grim', ['help'], ['hold']), /locked/i);
  assert.match(core.strategyNextHint('tf2t', ['help'], ['hold']), /forgive/i);
});

test('Axelrod tournament reveals Axelrod Paradox and replicator evolution preserves unit share sum', () => {
  const keys = ['mirror', 'tf2t', 'grim', 'pavlov', 'help', 'hold'];
  const M = core.buildPayoffMatrix(keys, 20, 0);
  const summary = core.summarizeRoundRobin(keys, M);

  assert.equal(summary.rows.length, keys.length);
  // In a nice-heavy field, nice strategies tie each other (3.0) and lose to Hold Back on round 1,
  // yet still outscore Hold Back overall (0 individual wins -> paradoxDetected === true).
  assert.equal(summary.paradoxDetected, true);
  assert.equal(summary.rows[0].wins, 0);
  assert.ok(summary.rows[0].score > summary.rows.find(r => r.key === 'hold').score);

  const evo = core.runEvolution(M, keys, 25);
  assert.equal(evo.history.length, 26);
  for (const gen of evo.history) {
    const sum = gen.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-9);
  }
});

test('getSequentialModel flips SPNE when commitments, fairness, or reputation stakes apply', () => {
  assert.equal(core.getSequentialModel('entry', false).spneBranch, 'enter-share');
  assert.equal(core.getSequentialModel('entry', true).spneBranch, 'out');

  assert.equal(core.getSequentialModel('ultimatum', false).spneBranch, '91-acc');
  assert.equal(core.getSequentialModel('ultimatum', true).spneBranch, '73-acc');

  assert.equal(core.getSequentialModel('trust', false).spneBranch, 'keep');
  assert.equal(core.getSequentialModel('trust', true).spneBranch, 'invest-split');
});

test('simulateAuction proves truth-telling is optimal in Vickrey and shading is optimal in First-Price', () => {
  const vickreyTrue = core.simulateAuction({ rule: 'second', trueValue: 100, bid: 100 });
  const vickreyShade = core.simulateAuction({ rule: 'second', trueValue: 100, bid: 75 });
  const vickreyOver = core.simulateAuction({ rule: 'second', trueValue: 100, bid: 120 });

  assert.equal(vickreyTrue.optimalBid, 100);
  assert.equal(vickreyTrue.overpayCount, 0);
  assert.ok(vickreyTrue.avgSurplus > vickreyShade.avgSurplus);
  assert.ok(vickreyTrue.avgSurplus > vickreyOver.avgSurplus);

  const firstTrue = core.simulateAuction({ rule: 'first', trueValue: 100, bid: 100 });
  assert.ok(firstTrue.optimalBid < 100);
  assert.ok(firstTrue.optimalSurplus > firstTrue.avgSurplus);
});

test('Gale-Shapley converges to a blocking-pair-free stable matching and resists Maya lying', () => {
  const { studentPrefs, clubPrefs } = core.DEFAULT_MATCHING_CASE;
  const truthful = core.runGaleShapley(studentPrefs, clubPrefs);

  assert.equal(truthful.steps.length, 4);
  assert.equal(truthful.blockingPairs.length, 0);
  assert.equal(new Set(Object.values(truthful.matching)).size, 3);
  assert.equal(truthful.matching.Maya, 'Debate');
  assert.equal(truthful.matching.Priya, 'Robotics');
  assert.equal(truthful.matching.Noah, 'Studio');

  // If Maya lies by putting Debate first (or Studio first), she cannot beat Debate (her rank-1 achievable match).
  const liePrefs = structuredClone(studentPrefs);
  liePrefs.Maya = ['Studio', 'Robotics', 'Debate'];
  const lied = core.runGaleShapley(liePrefs, clubPrefs);
  const mayaTrueRank = studentPrefs.Maya.indexOf(truthful.matching.Maya);
  const mayaLieRank = studentPrefs.Maya.indexOf(lied.matching.Maya);
  assert.ok(mayaLieRank >= mayaTrueRank);
});
