// Wi-Fi & Bluetooth lesson: radio maths (assets/js/lessons/wifi-radio-core.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../assets/js/lessons/wifi-radio-core.mjs';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: expected ${b} ± ${tol}, got ${a}`);

test('channel centres and wavelengths match the standards', () => {
  assert.equal(R.channelCenterMHz('2.4', 1), 2412);
  assert.equal(R.channelCenterMHz('2.4', 6), 2437);
  assert.equal(R.channelCenterMHz('2.4', 11), 2462);
  assert.equal(R.channelCenterMHz('2.4', 14), 2484);
  assert.equal(R.channelCenterMHz('5', 36), 5180);
  assert.equal(R.channelCenterMHz('6', 1), 5955);
  near(R.wavelength(2.437) * 100, 12.3, 0.05, '2.4 GHz wavelength in cm');
  near(R.wavelength(5.5) * 100, 5.45, 0.05, '5 GHz wavelength in cm');
});

test('1, 6 and 11 are the only non-overlapping trio in 2.4 GHz', () => {
  assert.equal(R.channelOverlap('2.4', 1, 6), 0);
  assert.equal(R.channelOverlap('2.4', 6, 11), 0);
  assert.equal(R.channelOverlap('2.4', 1, 1), 1);
  near(R.channelOverlap('2.4', 1, 3), 0.5, 1e-9, 'two channels apart');
  near(R.channelOverlap('2.4', 1, 2), 0.75, 1e-9, 'neighbouring channel');
  assert.equal(R.channelOverlap('5', 36, 40), 0, '5 GHz 20 MHz channels sit side by side');
});

test('free-space path loss: textbook value and the inverse-square law', () => {
  near(R.fspl(1, 2437), 40.2, 0.1, 'FSPL at 1 m, 2.437 GHz');
  near(R.fspl(2, 2437) - R.fspl(1, 2437), 6.02, 0.01, 'doubling distance costs 6 dB in free space');
  near(R.fspl(1, 5500) - R.fspl(1, 2437), 7.07, 0.05, 'higher frequency loses more over the same distance');
});

test('walls: the straight line counts each wall it crosses once', () => {
  const walls = [
    { x1: 5, y1: 0, x2: 5, y2: 10, material: 'brick' },
    { x1: 8, y1: 0, x2: 8, y2: 10, material: 'drywall' },
    { x1: 0, y1: 20, x2: 10, y2: 20, material: 'concrete' }
  ];
  assert.equal(R.wallLoss({ x: 1, y: 5 }, { x: 4, y: 5 }, walls, '2.4'), 0);
  assert.equal(R.wallLoss({ x: 1, y: 5 }, { x: 6, y: 5 }, walls, '2.4'), 8);
  assert.equal(R.wallLoss({ x: 1, y: 5 }, { x: 9, y: 5 }, walls, '2.4'), 11);
  assert.equal(R.wallLoss({ x: 1, y: 5 }, { x: 9, y: 5 }, walls, '5'), 18, '5 GHz loses more in the same walls');
  assert.ok(R.segmentsCross({ x: 0, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }, { x: 2, y: 0 }));
  assert.ok(!R.segmentsCross({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }));
});

test('signal strength falls with distance and walls, and 2.4 GHz reaches further', () => {
  const r = { x: 0, y: 0 };
  const near1 = R.rssiAt(r, { x: 2, y: 0 }, { band: '2.4' });
  const far1 = R.rssiAt(r, { x: 12, y: 0 }, { band: '2.4' });
  assert.ok(near1 > far1);
  const wall = [{ x1: 6, y1: -5, x2: 6, y2: 5, material: 'concrete' }];
  near(R.rssiAt(r, { x: 12, y: 0 }, { band: '2.4', walls: wall }), far1 - 15, 1e-9, 'concrete costs 15 dB');
  assert.ok(R.rssiAt(r, { x: 12, y: 0 }, { band: '2.4', walls: wall }) > R.rssiAt(r, { x: 12, y: 0 }, { band: '5', walls: wall }));
  assert.equal(R.signalLabel(-45).bars, 4);
  assert.equal(R.signalLabel(-70).bars, 2);
  assert.equal(R.signalLabel(-92).bars, 0);
});

test('rate climbs with SNR and stops at the top MCS', () => {
  assert.equal(R.rateForSnr(0).mcs, -1);
  assert.equal(R.rateForSnr(5).mbps, 17.2);
  assert.equal(R.rateForSnr(60).mbps, R.MAX_MBPS);
  let last = 0;
  for (let s = 0; s <= 40; s++) { const m = R.rateForSnr(s).mbps; assert.ok(m >= last); last = m; }
});

test('coverage grid: more routers or fewer walls never shrink coverage', () => {
  const walls = [{ x1: 10, y1: 0, x2: 10, y2: 10, material: 'concrete' }];
  const one = { w: 20, h: 10, walls, routers: [{ x: 3, y: 5 }] };
  const g1 = R.coverageGrid(one, { band: '5', cell: 0.5 });
  assert.equal(g1.cols, 40); assert.equal(g1.rows, 20);
  const g2 = R.coverageGrid({ ...one, routers: [{ x: 3, y: 5 }, { x: 17, y: 5 }] }, { band: '5', cell: 0.5 });
  const g0 = R.coverageGrid({ ...one, walls: [] }, { band: '5', cell: 0.5 });
  for (let i = 0; i < g1.data.length; i++) {
    assert.ok(g2.data[i] >= g1.data[i] - 1e-6);
    assert.ok(g0.data[i] >= g1.data[i] - 1e-6);
  }
  assert.ok(R.coverageShare(g2) > R.coverageShare(g1));
});

// Four flats in a 2 × 2 block with brick between them, each router serving one client.
const BLOCK_WALLS = [
  { x1: 10, y1: 0, x2: 10, y2: 16, material: 'brick' },
  { x1: 0, y1: 8, x2: 20, y2: 8, material: 'brick' }
];
const flats = (chs) => [
  { x: 3, y: 3, client: { x: 8, y: 6 } }, { x: 17, y: 3, client: { x: 12, y: 6 } },
  { x: 3, y: 13, client: { x: 7, y: 10 } }, { x: 17, y: 13, client: { x: 12, y: 10 } }
].map((r, i) => ({ ...r, ch: chs[i] }));
const score = (chs, band = '2.4') => R.neighbourhoodScore(flats(chs), { band, walls: BLOCK_WALLS });

test('neighbours: 1/6/11 beats sharing one channel, and sharing beats overlapping', () => {
  const same = score([1, 1, 1, 1]);
  const spread = score([1, 6, 11, 1]);
  const overlap = score([1, 2, 3, 4]);
  assert.ok(spread > same * 2, `1/6/11 ${spread} vs all on 1 ${same}`);
  assert.ok(overlap < same, `overlapping ${overlap} should be worse than polite sharing ${same}`);
  const rep = R.neighbourReport(flats([1, 1, 1, 1]), { band: '2.4', walls: BLOCK_WALLS });
  for (const r of rep) assert.equal(r.interferers.length, 0, 'same-channel neighbours this close take turns rather than talk over each other');
  assert.ok(score([36, 40, 44, 48], '5') > score([1, 6, 11, 1]), '5 GHz has room for four channels');
});

test('suggestChannels finds a plan at least as good as 1/6/11 by hand', () => {
  const plan = R.suggestChannels(flats([1, 1, 1, 1]), { walls: BLOCK_WALLS });
  assert.ok(plan.every((c) => [1, 6, 11].includes(c)));
  assert.ok(score(plan) >= score([1, 6, 11, 1]) - 1e-9);
});

test('CSMA/CA: more stations collide more; RTS makes collisions cheap', () => {
  const frac = (n) => { const s = R.csmaSimulate({ stations: n, slots: 30000, seed: 3 }); return s.collisions / (s.successes + s.collisions); };
  assert.ok(frac(2) < frac(10));
  assert.ok(frac(10) < frac(30));
  const one = R.csmaSimulate({ stations: 1, slots: 5000 });
  assert.equal(one.collisions, 0, 'one station never collides');
  const eff = (n, rts) => R.csmaSimulate({ stations: n, slots: 40000, seed: 2, rts }).efficiency;
  assert.ok(eff(30, true) > eff(30, false), 'in a crowd, short RTS collisions waste less air');
  assert.ok(eff(3, true) < eff(3, false), 'with few stations, RTS is just overhead');
  const a = R.csmaSimulate({ stations: 3, slots: 2000, seed: 9 });
  const b = R.csmaSimulate({ stations: 3, slots: 2000, seed: 9 });
  assert.deepEqual(a.events, b.events, 'same seed, same run');
  for (const e of a.events) assert.equal(e.ok, e.who.length === 1);
  const fair = R.csmaSimulate({ stations: 4, slots: 60000, seed: 5 }).perStation;
  const mean = fair.reduce((x, y) => x + y) / fair.length;
  for (const c of fair) assert.ok(Math.abs(c - mean) / mean < 0.15, 'everyone gets roughly a fair share');
});

test('Bluetooth channels: 79 classic, 40 LE with advertising in the Wi-Fi gaps', () => {
  assert.equal(R.btClassicMHz(0), 2402);
  assert.equal(R.btClassicMHz(78), 2480);
  const le = Array.from({ length: 40 }, (_, i) => R.bleMHz(i));
  assert.equal(new Set(le).size, 40);
  assert.deepEqual([...le].sort((a, b) => a - b), Array.from({ length: 40 }, (_, i) => 2402 + 2 * i));
  for (const ch of R.BLE_ADVERTISING) assert.ok(!R.insideWifi(R.bleMHz(ch), [1, 6, 11]), `adv channel ${ch} clear of 1/6/11`);
});

test('adaptive hopping steers around busy Wi-Fi', () => {
  const busy = [6];
  const plain = R.classicHops(2000).map(R.btClassicMHz);
  const share = R.hopsHit(plain, busy) / plain.length;
  near(share, 19 / 79, 0.04, 'without AFH about a quarter of hops land in channel 6');
  const used = R.afhMap('classic', busy);
  assert.equal(used.length, 60);
  assert.equal(R.hopsHit(R.classicHops(2000, { used }).map(R.btClassicMHz), busy), 0);
  const leUsed = R.afhMap('le', [1, 6, 11]);
  assert.ok(leUsed.length >= 2);
  assert.equal(R.hopsHit(R.bleHops(500, { used: leUsed }).map(R.bleMHz), [1, 6, 11]), 0);
  assert.equal(R.afhMap('classic', [1, 3, 5, 7, 9, 11]).length, 79, 'too few left: the map falls back to all channels');
});

test('BLE channel selection #1 visits every channel when nothing is blocked', () => {
  const hops = R.bleHops(37, { hopIncrement: 5 });
  assert.equal(new Set(hops).size, 37, '37 is prime, so any hop increment walks all 37');
  assert.deepEqual(hops.slice(0, 3), [5, 10, 15]);
});

test('BLE battery life: sleeping between check-ins is what makes it "low energy"', () => {
  const always = R.bleBatteryDays({ intervalMs: 2 });
  near(always.dutyPercent, 100, 1e-9, 'radio always on');
  near(always.days, 225 / 6 / 24, 1e-6, 'a coin cell lasts about a day and a half with the radio on');
  const second = R.bleBatteryDays({ intervalMs: 1000 });
  near(second.averageUa, 14, 0.01, '2 ms of 6 mA per second plus sleep current');
  assert.ok(second.days > 365, 'once a second: over a year');
  assert.ok(R.bleBatteryDays({ intervalMs: 100 }).days < second.days);
});
