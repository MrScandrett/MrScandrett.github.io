import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/line-array-model.js');

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (±${tol})`);

test('one omni source falls 6 dB per doubling of distance (inverse square)', () => {
  const src = [{ x: 0, y: 5, aim: 0, kind: 'sub', amp: 1000 }];
  for (const r of [2, 4, 8, 16]) {
    const d = M.splAt(src, r, 5, 63) - M.splAt(src, 2 * r, 5, 63);
    near(d, 6.02, 0.05, `drop from ${r} m to ${2 * r} m`);
  }
});

test('a tall straight line falls about 3 dB per doubling inside its near field, 6 dB beyond it', () => {
  const built = M.build({ system: 'flown', boxes: 16, trim: 12, tilt: 0, curve: 'straight', splay: 0 });
  const drop = M.dropOff(built, 4000);
  assert.ok(drop.nearField > 100, 'a 6.7 m line at 4 kHz stays a line for over 100 m');
  const near4to32 = (drop.perDoubling[1].loss + drop.perDoubling[2].loss + drop.perDoubling[3].loss) / 3;
  near(near4to32, 3, 1.2, 'mean loss per doubling, 4 → 32 m');
  // One box from the same hang behaves like a point source by 8 m.
  const i8 = drop.d.findIndex((d) => d >= 8), i16 = drop.d.findIndex((d) => d >= 16);
  near(drop.one[i8] - drop.one[i16], 6, 0.6, 'one box, 8 → 16 m');
  // A short line at low frequency is already in its far field.
  const short = M.dropOff(M.build({ system: 'ground', boxes: 2, trim: 1.4, tilt: 0, curve: 'straight', splay: 0 }), 250);
  near(short.perDoubling[4].loss, 6, 0.6, 'two small boxes at 250 Hz, 32 → 64 m');
});

test('near-field rule of thumb d = f·H²/(2c)', () => {
  near(M.nearField(4, 1000), 23.3, 0.1, '4 m line at 1 kHz');
  assert.ok(M.nearField(4, 4000) > M.nearField(4, 1000), 'higher frequency, longer near field');
});

test('air absorption grows with frequency', () => {
  assert.ok(M.airDbPerM(63) < M.airDbPerM(1000));
  assert.ok(M.airDbPerM(1000) < M.airDbPerM(4000));
  near(M.airDbPerM(4000), 0.0283, 1e-6, '4 kHz table value');
});

test('splay angles: straight is zero, arc is even, J grows downward and respects the 10° limit', () => {
  assert.deepEqual(M.splays(6, 'straight', 30), [0, 0, 0, 0, 0]);
  assert.deepEqual(M.splays(5, 'arc', 12), [3, 3, 3, 3]);
  const j = M.splays(10, 'j', 30);
  assert.equal(j.length, 9);
  for (let i = 1; i < j.length; i++) assert.ok(j[i] >= j[i - 1], 'J curve never gets flatter going down');
  near(j.reduce((a, b) => a + b, 0), 30, 1, 'J total');
  for (const a of M.splays(6, 'j', 80)) assert.ok(a <= M.MAX_SPLAY);
  assert.deepEqual(M.splays(1, 'j', 20), []);
});

test('a flown hang hangs from its trim height and every box hinges on the one above', () => {
  const b = M.build({ system: 'flown', boxes: 8, trim: 10, tilt: -2, curve: 'j', splay: 24 });
  const boxes = b.cabinets.filter((c) => c.kind === 'box');
  assert.equal(boxes.length, 8);
  near(boxes[0].fy, 10, 1e-9, 'top of the hang');
  for (let i = 1; i < boxes.length; i++) {
    const p = boxes[i - 1];
    near(boxes[i].fx, p.fx + Math.sin(p.aim) * p.h, 1e-9, `box ${i} x`);
    near(boxes[i].fy, p.fy - Math.cos(p.aim) * p.h, 1e-9, `box ${i} y`);
    assert.ok(boxes[i].aim <= p.aim, 'each box aims at or below the one above');
  }
});

test('a ground stack sits on its subs', () => {
  const b = M.build({ system: 'ground', boxes: 4, trim: 1.4, tilt: 6, curve: 'arc', splay: 9 });
  const lowest = Math.min(...b.cabinets.filter((c) => c.kind === 'box').flatMap((c) => {
    const back = Math.sin(c.aim) * c.d, fall = Math.cos(c.aim) * c.h;
    return [c.fy, c.fy - fall, c.fy - back, c.fy - fall - back];
  }));
  near(lowest, 1.4, 1e-9, 'bottom of the stack');
});

test('the column beats a single box for evenness in the coffee house and keeps sound off the ceiling', () => {
  const v = M.VENUES.cafe;
  const point = M.build({ system: 'point', trim: 2.4, tilt: 0 });
  const column = M.build({ system: 'column', boxes: 3, tilt: -2 });
  const ap = M.audience(point.sources, v, 1000), ac = M.audience(column.sources, v, 1000);
  assert.ok(M.ceilingHit(column.sources, v, 1000, ac) < M.ceilingHit(point.sources, v, 1000, ap) - 6);
});

test('each mission has a system that passes and a wrong-sized one that fails', () => {
  const pass = {
    m1: { system: 'column', boxes: 3, tilt: -2 },
    m2: { system: 'column', boxes: 3, tilt: 0 },
    m3: { system: 'flown', boxes: 10, trim: 13, tilt: -8, curve: 'j', splay: 54 },
    m4: { system: 'flown', boxes: 10, trim: 6, tilt: -2, curve: 'j', splay: 0 }
  };
  const fail = {
    m1: { system: 'point', trim: 2.4, tilt: 0 },
    m2: { system: 'point', trim: 2.4, tilt: 0 },
    m3: { system: 'ground', boxes: 8, trim: 1.4, tilt: 12, curve: 'j', splay: 4 },
    m4: { system: 'ground', boxes: 8, trim: 1.4, tilt: -1, curve: 'j', splay: 0 }
  };
  for (const id of Object.keys(M.MISSIONS)) {
    assert.equal(M.checkMission(id, pass[id]).pass, true, `${id} should pass`);
    assert.equal(M.checkMission(id, fail[id]).pass, false, `${id} should fail`);
  }
});

test('auto-splay finds a more even flown hang than a straight one', () => {
  const v = M.VENUES.theatre;
  const cfg = { system: 'flown', boxes: 10, trim: 12 };
  const auto = M.autoSplay(cfg, v);
  const straight = M.audience(M.build({ ...cfg, tilt: 0, curve: 'straight', splay: 0 }).sources, v, 1000).stats.spread;
  const tuned = M.audience(M.build({ ...cfg, tilt: auto.tilt, curve: 'j', splay: auto.splay }).sources, v, 1000).stats.spread;
  assert.ok(tuned < straight - 3, `tuned ${tuned.toFixed(1)} vs straight ${straight.toFixed(1)}`);
  assert.equal(M.autoSplay({ system: 'column', boxes: 2 }, v), null);
});

test('flown trim never goes above the roof', () => {
  for (const v of Object.values(M.VENUES)) {
    const [lo, hi] = M.trimRange('flown', v);
    assert.ok(hi <= v.height - 1 && lo <= hi, v.label);
  }
});

test('grid field matches point-by-point SPL', () => {
  const b = M.build({ system: 'flown', boxes: 6, trim: 8, tilt: -3, curve: 'arc', splay: 15 });
  const grid = { x0: 0, x1: 30, y0: 0, y1: 10, cols: 6, rows: 2 };
  const f = M.field(b.sources, 1000, grid);
  near(f[1 * 6 + 2], M.splAt(b.sources, 12.5, 2.5, 1000), 1e-3, 'cell (2,1)');
});

test('frontFill boosts front-row SPL in the theatre and adds 16 kg weight', () => {
  const baseCfg = { system: 'flown', boxes: 10, trim: 12, tilt: -2, curve: 'straight', splay: 0, venue: 'theatre' };
  const withoutFill = M.build(baseCfg);
  const withFill = M.build({ ...baseCfg, frontFill: true });
  assert.equal(withFill.weight, withoutFill.weight + 16);
  assert.equal(withFill.hasFrontFill, true);
  const a0 = M.audience(withoutFill.sources, M.VENUES.theatre, 1000, 30);
  const a1 = M.audience(withFill.sources, M.VENUES.theatre, 1000, 30);
  assert.ok(a1.stats.front > a0.stats.front + 1, `front fill should lift front row (${a1.stats.front.toFixed(1)} vs ${a0.stats.front.toFixed(1)})`);
});

test('delay adds a time-aligned delay tower in the festival field, lifts back-row SPL, and adds 140 kg weight', () => {
  const baseCfg = { system: 'flown', boxes: 10, trim: 14, tilt: -5, curve: 'j', splay: 34, venue: 'festival' };
  const withoutDelay = M.build(baseCfg);
  const withDelay = M.build({ ...baseCfg, delay: true });
  assert.equal(withDelay.weight, withoutDelay.weight + 140);
  assert.ok(withDelay.delayInfo, 'delayInfo returned for festival');
  near(withDelay.delayInfo.ms, withDelay.delayInfo.dist / M.C * 1000, 1e-6, 'delay ms matches acoustic path');
  const a0 = M.audience(withoutDelay.sources, M.VENUES.festival, 1000, 48);
  const a1 = M.audience(withDelay.sources, M.VENUES.festival, 1000, 48);
  assert.ok(a1.stats.back > a0.stats.back + 1, `delay tower should lift back row (${a1.stats.back.toFixed(1)} vs ${a0.stats.back.toFixed(1)})`);
});

test('splBandsAt returns finite dB values for all four bands', () => {
  const b = M.build({ system: 'flown', boxes: 10, trim: 12, tilt: -7, curve: 'j', splay: 44, venue: 'theatre' });
  const bands = M.splBandsAt(b.sources, 18, 3);
  for (const k of [63, 250, 1000, 4000]) {
    assert.ok(Number.isFinite(bands[k]) && bands[k] > 40, `band ${k} finite: ${bands[k]}`);
  }
});
