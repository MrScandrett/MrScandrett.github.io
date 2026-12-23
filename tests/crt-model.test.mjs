import test from 'node:test';
import assert from 'node:assert/strict';
import CRT from '../assets/js/lessons/crt-model.js';

test('electronSpeed computes classical and relativistic kinematics accurately', () => {
  const low = CRT.electronSpeed(1000);
  // sqrt(2 * 1.6021766e-19 * 1000 / 9.1093837e-31) ≈ 1.8755e7 m/s
  assert.ok(Math.abs(low.vClassical - 1.8755e7) / 1.8755e7 < 0.002);
  assert.equal(low.isRelativistic, false);
  assert.ok(low.vRel < low.vClassical);

  const high = CRT.electronSpeed(25000);
  assert.equal(high.isRelativistic, true);
  assert.ok(high.vRel < high.vClassical);
  assert.ok(high.vRel < CRT.C_LIGHT);
  assert.ok(high.beta > 0.28 && high.beta < 0.32);
});

test('positive Vdef deflects electrons upward and negative Vdef downward', () => {
  const up = CRT.traceBeam({ Va: 5000, Vdef: 120, B_mT: 0 });
  const down = CRT.traceBeam({ Va: 5000, Vdef: -120, B_mT: 0 });

  assert.equal(up.hitType, 'screen');
  assert.equal(down.hitType, 'screen');
  assert.ok(up.yScreen > 0.004);
  assert.ok(down.yScreen < -0.004);
  assert.ok(Math.abs(up.yScreen + down.yScreen) < 1e-6);
});

test('pure electric deflection matches y = E*L*(L/2 + D)/(2*Va) and scales as 1/Va', () => {
  const b1 = CRT.traceBeam({ Va: 5000, Vdef: 100, B_mT: 0, relativistic: false });
  const b2 = CRT.traceBeam({ Va: 10000, Vdef: 100, B_mT: 0, relativistic: false });

  const relErr1 = Math.abs(b1.yScreen - b1.yScreenAnalytic) / Math.abs(b1.yScreenAnalytic);
  const relErr2 = Math.abs(b2.yScreen - b2.yScreenAnalytic) / Math.abs(b2.yScreenAnalytic);

  assert.ok(relErr1 < 0.02, `expected analytic match within 2%, got ${relErr1}`);
  assert.ok(relErr2 < 0.02, `expected analytic match within 2%, got ${relErr2}`);
  assert.ok(Math.abs(b1.yScreen / b2.yScreen - 2) < 0.02, 'doubling Va should halve deflection');
});

test('e/m cancels out in pure electric deflection (proton and electron follow identical path)', () => {
  const elec = CRT.traceBeam({
    Va: 4000, Vdef: 80, B_mT: 0,
    mass: CRT.E_MASS, charge: -CRT.E_CHARGE, relativistic: false
  });
  const negProton = CRT.traceBeam({
    Va: 4000, Vdef: 80, B_mT: 0,
    mass: CRT.PROTON_MASS, charge: -CRT.E_CHARGE, relativistic: false
  });

  assert.ok(Math.abs(elec.yScreen - negProton.yScreen) < 1e-6);
});

test('positive magnetic field deflects electrons downward and balances positive electric field', () => {
  const magOnly = CRT.traceBeam({ Va: 5000, Vdef: 0, B_mT: 0.3, relativistic: false });
  assert.ok(magOnly.yScreen < -0.004);

  const Vdef = 150;
  const E = Vdef / CRT.DEFAULT_GEOM.d; // 7500 V/m
  const v = CRT.electronSpeed(5000).vClassical;
  const B_mT = (E / v) * 1000;

  const balanced = CRT.traceBeam({ Va: 5000, Vdef, B_mT, relativistic: false });
  assert.equal(balanced.hitType, 'screen');
  assert.equal(balanced.balanced, true);
  assert.ok(Math.abs(balanced.yScreen) < 0.0005);
});

test('Thomson two-step measurement recovers e/m within 2% for electrons and protons', () => {
  const Va = 3000;
  const Vdef = 110;
  const d = CRT.DEFAULT_GEOM.d;
  const E = Vdef / d;
  const elecSpeed = CRT.electronSpeed(Va).vRel;
  const B_elec_mT = (E / elecSpeed) * 1000;

  const elecElectricOnly = CRT.traceBeam({ Va, Vdef, B_mT: 0 });
  const elecEst = CRT.thomsonEstimate({
    E,
    B: B_elec_mT * 1e-3,
    yE: elecElectricOnly.yScreen
  });
  assert.ok(Math.abs(elecEst.percentError) < 2.0, `electron e/m error too high: ${elecEst.percentError}%`);

  const protonSpeed = CRT.electronSpeed(Va, { mass: CRT.PROTON_MASS, charge: CRT.E_CHARGE }).vRel;
  const B_prot_mT = (E / protonSpeed) * 1000;
  const protElectricOnly = CRT.traceBeam({
    Va, Vdef: -Vdef, B_mT: 0,
    mass: CRT.PROTON_MASS, charge: CRT.E_CHARGE
  });
  const protEst = CRT.thomsonEstimate({
    E,
    B: B_prot_mT * 1e-3,
    yE: protElectricOnly.yScreen,
    accepted: CRT.E_CHARGE / CRT.PROTON_MASS
  });
  assert.ok(Math.abs(protEst.percentError) < 2.0, `proton e/m error too high: ${protEst.percentError}%`);
});

test('extreme deflection voltage collides with deflection plates', () => {
  const hitTop = CRT.traceBeam({ Va: 1000, Vdef: 500, B_mT: 0 });
  const hitBot = CRT.traceBeam({ Va: 1000, Vdef: -500, B_mT: 0 });
  assert.equal(hitTop.hitType, 'top-plate');
  assert.equal(hitBot.hitType, 'bottom-plate');
  assert.ok(hitTop.hitX < CRT.DEFAULT_GEOM.L);
});

test('signal helpers produce bounded finite outputs', () => {
  for (const type of ['sine', 'square', 'triangle', 'chord']) {
    for (let p = 0; p < Math.PI * 2; p += 0.5) {
      const v = CRT.sampleWave(type, p);
      assert.ok(Number.isFinite(v) && v >= -1.01 && v <= 1.01);
    }
  }
  const lis = CRT.lissajousPoint(1.23, 3, 2, Math.PI / 2);
  assert.ok(Math.abs(lis.x) <= 1 && Math.abs(lis.y) <= 1);

  for (const pat of ['bars', 'smiley', 'checker']) {
    const c = CRT.rasterSample(0.42, 0.37, pat);
    assert.ok(c.r >= 0 && c.r <= 1 && c.g >= 0 && c.g <= 1 && c.b >= 0 && c.b <= 1);
  }
});
