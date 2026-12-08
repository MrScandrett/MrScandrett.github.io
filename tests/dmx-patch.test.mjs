import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const D = require('../assets/js/lessons/dmx-patch.js');

test('footprints come from the fixture mode', () => {
  assert.equal(D.footprint('dimmer', '1ch'), 1);
  assert.equal(D.footprint('par', '3ch'), 3);
  assert.equal(D.footprint('par', '8ch'), 8);
  assert.equal(D.footprint('mover', 'extended'), 16);
  assert.equal(D.footprint('mover', 'nope'), 0);
  for (const [type, p] of Object.entries(D.PROFILES)) {
    for (const [mode, m] of Object.entries(p.modes)) {
      assert.ok(m.channels.length > 0, `${type}/${mode} has channels`);
      assert.match(m.name, new RegExp('^' + m.channels.length + ' ch'), `${type}/${mode} name states its footprint`);
    }
  }
});

test('the Pirates rig is a clean patch', () => {
  const r = D.analyze(D.PIRATES_RIG);
  assert.deepEqual(r.issues, []);
  assert.ok(r.ok);
  const used = D.PIRATES_RIG.reduce((n, f) => n + D.footprint(f.type, f.mode), 0);
  assert.equal(r.usage[1], used);
});

test('the broken rig shows exactly its four faults', () => {
  const r = D.analyze(D.BROKEN_RIG);
  const kinds = r.issues.map(i => i.kind).sort();
  assert.deepEqual(kinds, ['overlap', 'overlap', 'range', 'unpatched']);
  const movers = r.issues.find(i => i.kind === 'overlap' && i.fixtures.includes(14));
  assert.deepEqual(movers.channels, [110, 116]);
  const sides = r.issues.find(i => i.kind === 'overlap' && i.fixtures.includes(9));
  assert.deepEqual(sides.channels, [24, 25]);
  const off = r.issues.find(i => i.kind === 'range');
  assert.match(off.message, /509/, 'suggests the last start that fits');
  assert.equal(r.fixtures[15].status, 'warn');
  assert.equal(r.fixtures[0].status, 'ok');
  assert.ok(!r.ok);
});

test('identical fixtures on one address are a double, not a fault', () => {
  const r = D.analyze([
    { label: 'A', type: 'par', mode: '5ch', universe: 1, address: 21 },
    { label: 'B', type: 'par', mode: '5ch', universe: 1, address: 21 },
  ]);
  assert.equal(r.issues.length, 1);
  assert.equal(r.issues[0].kind, 'double');
  assert.ok(r.ok);
  const mixed = D.analyze([
    { label: 'A', type: 'par', mode: '5ch', universe: 1, address: 21 },
    { label: 'B', type: 'par', mode: '3ch', universe: 1, address: 21 },
  ]);
  assert.equal(mixed.issues[0].kind, 'overlap', 'a different mode on the same address is a fault');
});

test('universes are separate address spaces', () => {
  const r = D.analyze([
    { type: 'mover', mode: 'basic', universe: 1, address: 1 },
    { type: 'mover', mode: 'basic', universe: 2, address: 1 },
  ]);
  assert.deepEqual(r.issues, []);
});

test('addresses must be whole numbers from 1 to 512', () => {
  for (const address of [0, 513, 2.5, -4]) {
    const r = D.analyze([{ type: 'dimmer', mode: '1ch', universe: 1, address }]);
    assert.equal(r.issues[0].kind, 'range', `address ${address}`);
  }
  assert.deepEqual(D.analyze([{ type: 'dimmer', mode: '1ch', universe: 1, address: 512 }]).issues, []);
  assert.equal(D.analyze([{ type: 'par', mode: '3ch', universe: 1, address: 511 }]).issues[0].kind, 'range');
  assert.deepEqual(D.analyze([{ type: 'par', mode: '3ch', universe: 1, address: 510 }]).issues, []);
});

test('channel map and whoIs answer "what does channel N do?"', () => {
  assert.deepEqual(D.whoIs(D.PIRATES_RIG, 1, 106).map(o => o.param), ['Dimmer']);
  assert.deepEqual(D.whoIs(D.PIRATES_RIG, 1, 103).map(o => [o.index, o.param, o.offset]), [[13, 'Tilt', 3]]);
  assert.deepEqual(D.whoIs(D.PIRATES_RIG, 1, 300), []);
  const clash = D.whoIs(D.BROKEN_RIG, 1, 112).map(o => o.param);
  assert.deepEqual(clash, ['Prism', 'Tilt'], 'both movers answer 112');
});

test('autoPatch packs in order, aligns, and never splits a fixture', () => {
  const unpatched = D.PIRATES_RIG.map(f => ({ ...f, address: null }));
  const packed = D.autoPatch(unpatched);
  assert.equal(packed[0].address, 1);
  assert.equal(packed[6].address, 7, 'ERS follows the six dimmers');
  assert.ok(D.analyze(packed).ok);

  const tidy = D.autoPatch(unpatched, { align: 10 });
  assert.deepEqual(tidy.slice(0, 3).map(f => f.address), [1, 11, 21]);
  assert.ok(tidy.every(f => f.address % 10 === 1));
  assert.ok(D.analyze(tidy).ok);

  const movers = Array.from({ length: 40 }, () => ({ type: 'mover', mode: 'extended' }));
  const big = D.autoPatch(movers);
  assert.equal(big[31].universe, 1);
  assert.equal(big[31].address, 497);
  assert.equal(big[32].universe, 2, '33rd 16-ch mover starts universe 2');
  assert.equal(big[32].address, 1);
  assert.ok(D.analyze(big).ok);
  assert.equal(unpatched[0].address, null, 'autoPatch does not mutate its input');
});

test('nextFree finds the first gap that fits', () => {
  assert.equal(D.nextFree(D.PIRATES_RIG, 1, 1), 7);
  assert.equal(D.nextFree(D.PIRATES_RIG, 1, 16), 53);
  assert.equal(D.nextFree(D.PIRATES_RIG, 1, 16, 1, 10), 61);
  assert.equal(D.nextFree([{ type: 'dimmer', mode: '1ch', universe: 1, address: 512 }], 1, 2, 511), null);
});

test('DIP switches are binary place value', () => {
  assert.deepEqual(D.toDip(1), [true, false, false, false, false, false, false, false, false]);
  assert.deepEqual(D.toDip(37).map(Number), [1, 0, 1, 0, 0, 1, 0, 0, 0]);
  assert.equal(D.fromDip(D.toDip(37)), 37);
  for (let a = 1; a < 512; a++) assert.equal(D.fromDip(D.toDip(a)), a);
  assert.equal(D.toDip(0), null);
  assert.equal(D.toDip(512), null, 'nine switches top out at 511');
});

test('DMX refresh rate follows the slot count', () => {
  const full = D.frameTiming(512);
  assert.equal(full.us, 176 + 12 + 513 * 44);
  assert.ok(full.hz > 43 && full.hz < 45);
  const short = D.frameTiming(24);
  assert.ok(short.hz > 700, 'a short universe refreshes much faster');
  const min = D.frameTiming(512, { breakUs: 88, mabUs: 8 });
  assert.ok(min.hz > full.hz);
});

test('checkLine knows the data-line rules', () => {
  assert.ok(D.checkLine({ devices: 12, terminated: true, cable: 'dmx' }).ok);
  const kinds = D.checkLine({ devices: 40, terminated: false, cable: 'mic', split: 'y', lengthM: 400 }).issues.map(i => i.kind);
  assert.deepEqual(kinds.sort(), ['cable', 'length', 'loads', 'split', 'terminator']);
});

test('MULTI_UNIVERSE_RIG and DOUBLED_RIG analyze cleanly', () => {
  const multi = D.analyze(D.MULTI_UNIVERSE_RIG);
  assert.ok(multi.ok, 'multi-universe rig should have no faults');
  assert.ok(multi.usage[2] > 0, 'multi-universe rig spills cleanly into universe 2');

  const doubled = D.analyze(D.DOUBLED_RIG);
  assert.ok(doubled.ok, 'intentional double is not a fault');
  assert.equal(doubled.issues[0].kind, 'double');
});

test('decodeFixture decodes all fixture profiles and handles unpatched or off-end truncation', () => {
  const bufs = { 1: D.createUniverseBuffer() };
  const dim = { label: 'FOH warm', type: 'dimmer', mode: '1ch', universe: 1, address: 1 };
  D.writeFixtureParam(bufs, dim, 0, 255);
  assert.equal(D.decodeFixture(dim, bufs).intensity, 1);

  const par3 = { label: 'Par 3', type: 'par', mode: '3ch', universe: 1, address: 5 };
  D.writeFixtureParam(bufs, par3, 0, 200);
  D.writeFixtureParam(bufs, par3, 2, 100);
  assert.deepEqual(D.decodeFixture(par3, bufs).rgb, [200, 0, 100]);

  const ers = { label: 'ERS', type: 'ers', mode: 'hsi', universe: 1, address: 10 };
  D.writeFixtureParam(bufs, ers, 0, 255);
  assert.equal(D.decodeFixture(ers, bufs).active, true);

  const cyc12 = { label: 'Cyc 12', type: 'cyc', mode: '12ch', universe: 1, address: 20 };
  D.writeFixtureParam(bufs, cyc12, 8, 220);
  const decCyc = D.decodeFixture(cyc12, bufs);
  assert.equal(decCyc.cells.length, 3);
  assert.equal(decCyc.cells[2][0], 220);

  const mover = { label: 'M1', type: 'mover', mode: 'extended', universe: 1, address: 50 };
  D.writeFixtureParam(bufs, mover, 5, 255);
  D.writeFixtureParam(bufs, mover, 8, 200);
  const decMov = D.decodeFixture(mover, bufs);
  assert.ok(decMov.active);

  const hazer = { label: 'Haze', type: 'hazer', mode: '2ch', universe: 1, address: 80 };
  D.writeFixtureParam(bufs, hazer, 0, 128);
  assert.ok(D.decodeFixture(hazer, bufs).haze > 0.49);

  assert.equal(D.decodeFixture({ type: 'hazer', mode: '2ch', universe: 1, address: null }, bufs).unpatched, true);
  assert.equal(D.decodeFixture({ type: 'cyc', mode: '4ch', universe: 1, address: 510 }, bufs).truncated, true);
});

test('applyPresetLook test-sl-wash demonstrates SL/SR overlap collision on BROKEN_RIG', () => {
  const bufs = D.applyPresetLook(D.BROKEN_RIG, 'test-sl-wash');
  const srDecoded = D.decodeFixture(D.BROKEN_RIG[8], bufs);
  assert.ok(srDecoded.rgb[2] > 200, 'SL dimmer overwrote SR blue channel at 24');
  const cols = D.detectBufferCollisions(D.BROKEN_RIG, bufs);
  assert.deepEqual(cols.map(c => c.channel), [24, 25]);
});

test('applyPresetLook test-mover-color triggers active mover collision on BROKEN_RIG', () => {
  const bufs = D.applyPresetLook(D.BROKEN_RIG, 'test-mover-color');
  const cols = D.detectBufferCollisions(D.BROKEN_RIG, bufs);
  assert.ok(cols.some(c => c.channel >= 110 && c.channel <= 116));
  const m2 = D.decodeFixture(D.BROKEN_RIG[14], bufs);
  assert.ok(m2.active && m2.pan > 0.5, 'Mover 1 channels hijacked Mover 2');
});

test('dipHintSteps decomposes binary place values and toCsv formats patch sheet', () => {
  const steps = D.dipHintSteps(37);
  const sum = steps.filter(s => s.on).reduce((acc, s) => acc + s.weight, 0);
  assert.equal(sum, 37);
  const csv = D.toCsv(D.PIRATES_RIG.slice(0, 2), { production: 'Pirates', names: 'Stage Crew', revision: 'Rev 1' });
  assert.match(csv, /^Production,Pirates/);
  assert.match(csv, /FOH area 1 warm/);
});
