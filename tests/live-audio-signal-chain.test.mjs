import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const M = require('../assets/js/lessons/live-audio-signal-chain-model.js');

const near = (actual, expected, tol, msg) =>
  assert.ok(Math.abs(actual - expected) <= tol, `${msg}: expected ${expected}±${tol}, got ${actual}`);

test('dBu, dBFS, and Vrms conversions match studio reference (−18 dBFS = +4 dBu ≈ 1.228 V)', () => {
  assert.equal(M.dbfsToDbu(-18), 4);
  assert.equal(M.dbfsToDbu(0), 22);
  near(M.dbuToVrms(0), 0.7746, 0.001, '0 dBu');
  near(M.dbuToVrms(4), 1.2276, 0.002, '+4 dBu');
  near(M.vrmsToDbu(1.2276), 4, 0.01, '1.228 V -> +4 dBu');
  assert.equal(M.formatVoltage(0.0025), '2.5 mV');
  assert.equal(M.formatVoltage(1.228), '1.23 V');
});

test('condenser mic requires +48 V phantom power and has higher sensitivity than dynamic mic', () => {
  const noPhantom = M.computeGainChain({
    sourceLevel: 50,
    micType: 'condenser',
    phantomOn: false,
    preampGain: 28
  });
  assert.equal(noPhantom.micPowered, false);
  assert.equal(noPhantom.preDb, -Infinity);
  assert.equal(noPhantom.stageStates.mic.state, 'dead');
  assert.equal(noPhantom.verdict.code, 'no_phantom');

  const withPhantom = M.computeGainChain({
    sourceLevel: 50,
    micType: 'condenser',
    phantomOn: true,
    preampGain: 28
  });
  const dyn = M.computeGainChain({
    sourceLevel: 50,
    micType: 'dynamic',
    phantomOn: false,
    preampGain: 28
  });
  assert.equal(withPhantom.micPowered, true);
  near(withPhantom.preDb - dyn.preDb, 8, 1e-6, 'condenser +8 dB sensitivity');
});

test('−20 dB pad tames belting input before preamp clipping', () => {
  const hot = M.computeGainChain({
    sourceLevel: 94,
    micType: 'condenser',
    phantomOn: true,
    padOn: false,
    preampGain: 24
  });
  assert.equal(hot.preClipped, true);

  const padded = M.computeGainChain({
    sourceLevel: 94,
    micType: 'condenser',
    phantomOn: true,
    padOn: true,
    preampGain: 24
  });
  assert.equal(padded.preClipped, false);
  near(hot.preDb - padded.preDb, 20, 1e-6, '20 dB pad attenuation');
});

test('fader attenuation cannot fix a clipped preamp (clipPropagated stays true)', () => {
  const res = M.computeGainChain({
    sourceLevel: 85,
    micType: 'dynamic',
    preampGain: 48,
    channelFader: -18,
    masterFader: 0
  });
  assert.equal(res.preClipped, true);
  assert.equal(res.masterClipped, false);
  assert.ok(res.masterOutDb <= -12);
  assert.equal(res.clipPropagated, true);
  assert.equal(res.verdict.code, 'clip_propagated');
  assert.equal(res.stageStates.preamp.state, 'clipped');
  assert.equal(res.stageStates.speaker.state, 'damaged');
});

test('channel mute stops downstream stages while keeping upstream preamp live', () => {
  const muted = M.computeGainChain({
    sourceLevel: 55,
    micType: 'dynamic',
    preampGain: 26,
    channelMuted: true,
    channelFader: 0,
    masterFader: 0
  });
  assert.ok(muted.preDb > -30 && muted.preDb < 0);
  assert.equal(muted.chDb, -Infinity);
  assert.equal(muted.masterOutDb, -Infinity);
  assert.equal(muted.stageStates.preamp.state, 'nominal');
  assert.equal(muted.stageStates.fader.state, 'muted');
  assert.equal(muted.stageStates.master.state, 'dead');
  assert.equal(muted.verdict.code, 'muted');
});

test('starving preamp gain and compensating with faders degrades SNR vs unity staging', () => {
  const starved = M.computeGainChain({
    sourceLevel: 40,
    micType: 'dynamic',
    preampGain: 6,
    channelFader: 10,
    masterFader: 10
  });
  const staged = M.computeGainChain({
    sourceLevel: 40,
    micType: 'dynamic',
    preampGain: 32,
    channelFader: 0,
    masterFader: 0
  });
  assert.equal(starved.verdict.code, 'starved');
  assert.ok(staged.snrDb > starved.snrDb + 12, `expected staged SNR (${staged.snrDb}) >> starved (${starved.snrDb})`);
});

test('balanced XLR and DI box reject 60 Hz EMI via CMRR vs long unbalanced TS runs', () => {
  const unbal = M.computeBalancedLine({
    cableMode: 'unbalanced',
    diBox: false,
    lengthM: 35,
    interference: 85
  });
  const bal = M.computeBalancedLine({
    cableMode: 'balanced',
    diBox: false,
    lengthM: 35,
    interference: 85
  });
  const di = M.computeBalancedLine({
    cableMode: 'unbalanced',
    diBox: true,
    lengthM: 35,
    interference: 85
  });
  assert.equal(unbal.cmrrDb, 0);
  assert.equal(bal.cmrrDb, 48);
  assert.equal(di.isBalanced, true);
  near(unbal.residualHumDb - bal.residualHumDb, 48, 1e-6, 'CMRR cancellation');
  assert.ok(bal.humLinear < unbal.humLinear * 0.01);
});

test('signal level patch evaluator separates matches, mismatches, and hardware danger', () => {
  assert.equal(M.evaluatePatch('mic', 'preamp').status, 'match');
  assert.equal(M.evaluatePatch('guitar', 'hiz').status, 'match');
  assert.equal(M.evaluatePatch('line', 'line-in').status, 'match');
  assert.equal(M.evaluatePatch('amp', 'speaker').status, 'match');

  assert.equal(M.evaluatePatch('mic', 'line-in').status, 'warn');
  assert.equal(M.evaluatePatch('guitar', 'preamp').status, 'warn');
  assert.equal(M.evaluatePatch('line', 'preamp').status, 'danger');
  assert.equal(M.evaluatePatch('amp', 'preamp').status, 'danger');
});

test('soundcheck mission checks succeed on target solutions and reject incomplete states', () => {
  const m1 = M.MISSIONS.find(m => m.id === 'm1');
  const m2 = M.MISSIONS.find(m => m.id === 'm2');
  const m3 = M.MISSIONS.find(m => m.id === 'm3');
  const m4 = M.MISSIONS.find(m => m.id === 'm4');
  const m5 = M.MISSIONS.find(m => m.id === 'm5');
  const m6 = M.MISSIONS.find(m => m.id === 'm6');

  const cleanDyn = M.computeGainChain({ sourceLevel: 50, micType: 'dynamic', preampGain: 30, channelFader: 0, masterFader: 0 });
  assert.equal(m1.check({ gain: cleanDyn }).done, true);

  const condUnsafe = M.computeGainChain({ sourceLevel: 52, micType: 'condenser', phantomOn: true, preampGain: 22 });
  assert.equal(m2.check({ gain: condUnsafe, safePhantomUsed: false }).done, false);
  assert.equal(m2.check({ gain: condUnsafe, safePhantomUsed: true }).done, true);

  const beltingClean = M.computeGainChain({ sourceLevel: 92, micType: 'condenser', phantomOn: true, padOn: true, preampGain: 22 });
  assert.equal(m3.check({ gain: beltingClean }).done, true);

  assert.equal(m4.check({ gain: cleanDyn, sawClipPropagated: false }).done, false);
  assert.equal(m4.check({ gain: cleanDyn, sawClipPropagated: true }).done, true);

  const balSolved = M.computeBalancedLine({ cableMode: 'unbalanced', diBox: true, lengthM: 35, interference: 85 });
  assert.equal(m5.check({ balanced: balSolved }).done, true);

  assert.equal(m6.check({ faultsSolved: 2 }).done, false);
  assert.equal(m6.check({ faultsSolved: 3 }).done, true);
});
