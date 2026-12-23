// Brick Rally driving model (pure). Arcade physics with honest parts: the engine pushes
// along the car's nose, tyres kill sideways sliding at a rate set by grip, air drag grows
// with speed², grass is slow, and the brick wall stops you. Fixed 60 Hz steps.

import { locate, pointAt, angleDiff } from './track.mjs';

export const DT = 1 / 60;

export function newCar(slot, stats) {
  return {
    x: slot.x, z: slot.z, h: slot.h, vx: 0, vz: 0, steer: 0,
    i: -1, lateral: 0, s: 0, lap: 0, half: false, prog: 0,
    wheelSpin: 0, offroad: false, bump: 0, stats,
    boost: 0, boostPower: 0, drifting: false, driftDir: 0, driftCharge: 0,
    braking: false, slip: 0, pitch: 0, wrongWay: false,
    justBoosted: false, justDrifted: 0, boostCd: 0,
  };
}

/**
 * Advance one car by dt. input = { throttle: -1…1, steer: -1…1 (+ = right), drift?: boolean }.
 * Lap counting: a lap counts when the car crosses the line having passed half-way.
 */
export function stepCar(car, input, track, dt = DT) {
  const st = car.stats;
  car.justBoosted = false;
  car.justDrifted = 0;
  if (car.boost > 0) car.boost = Math.max(0, car.boost - dt);
  if (car.boost <= 0) car.boostPower = 0;
  if (car.boostCd > 0) car.boostCd = Math.max(0, car.boostCd - dt);

  const fx = Math.sin(car.h), fz = Math.cos(car.h);
  const rx = Math.cos(car.h), rz = -Math.sin(car.h);
  let vF = car.vx * fx + car.vz * fz;
  let vR = car.vx * rx + car.vz * rz;
  const prevVF = vF;

  const boostMult = car.boost > 0 ? 1 + 0.34 * (car.boostPower || 1) : 1;
  const top = st.topSpeed * (car.offroad ? 0.55 : 1) * boostMult;
  const thr = Math.max(-1, Math.min(1, input.throttle || 0));
  if (thr > 0) vF += thr * st.accel * (car.boost > 0 ? 1.55 : 1) * (1 - Math.max(0, vF) / top) * dt * 1.6;
  else if (thr < 0) vF += thr * (vF > 0.5 ? st.accel * 1.6 : st.accel * 0.6) * dt; // brake, then reverse
  if (car.boost > 0 && thr >= 0) vF += st.accel * 0.45 * (1 - Math.max(0, vF) / top) * dt;
  if (vF < -top * 0.35) vF = -top * 0.35;
  // rolling resistance + air drag
  vF -= vF * (car.offroad ? 1.4 : 0.25) * dt + 0.0009 * vF * Math.abs(vF) * dt * 10;
  if (!thr && !car.boost && Math.abs(vF) < 0.3) vF = 0;

  // steering: smooth the wheel, turn rate peaks at mid speed and fades when very fast
  const want = Math.max(-1, Math.min(1, input.steer || 0));
  car.steer += (want - car.steer) * Math.min(1, dt * 10);

  // drift & mini-turbo charge
  const wantDrift = !!input.drift;
  if (wantDrift && vF > 14 && (car.drifting || (!car.offroad && Math.abs(car.steer) > 0.22))) {
    if (!car.drifting) {
      car.drifting = true;
      car.driftDir = Math.sign(car.steer) || 1;
    }
    if (!car.offroad) {
      car.driftCharge = Math.min(1.8, (car.driftCharge || 0) + dt * (0.75 + 0.55 * Math.abs(car.steer)));
    }
  } else if (car.drifting) {
    if (car.driftCharge >= 1.35) {
      car.boost = Math.max(car.boost, 1.05);
      car.boostPower = 1.0;
      car.justDrifted = 2;
    } else if (car.driftCharge >= 0.65) {
      car.boost = Math.max(car.boost, 0.65);
      car.boostPower = 0.72;
      car.justDrifted = 1;
    }
    car.drifting = false;
    car.driftDir = 0;
    car.driftCharge = 0;
  }

  // tyres: sideways slip decays at a rate set by grip (lower on grass or while drifting)
  const gripScale = car.offroad ? 1.6 : car.drifting ? 1.85 : 3.2;
  vR *= Math.exp(-st.grip * gripScale * dt);

  const sp = Math.abs(vF);
  const turn = 2.6 * Math.min(1, sp / 8) / (1 + sp / 55) * (car.drifting ? 1.22 : 1);
  const steerEff = car.drifting ? car.steer * 0.75 + car.driftDir * 0.35 : car.steer;
  car.h -= steerEff * turn * Math.sign(vF || 1) * dt;
  const nfx = Math.sin(car.h), nfz = Math.cos(car.h), nrx = Math.cos(car.h), nrz = -Math.sin(car.h);
  car.vx = nfx * vF + nrx * vR;
  car.vz = nfz * vF + nrz * vR;
  car.x += car.vx * dt;
  car.z += car.vz * dt;
  car.wheelSpin += vF * dt / 0.45;
  car.braking = thr < -0.1 && vF > 1;
  car.slip = Math.abs(vR);
  const targetPitch = Math.max(-0.06, Math.min(0.06, (vF - prevVF) * 0.04));
  car.pitch += (targetPitch - car.pitch) * Math.min(1, dt * 12);
  if (car.bump > 0) car.bump = Math.max(0, car.bump - dt * 3);
  trackContact(car, track);

  // boost pads
  if (track.boosts?.length && car.boostCd <= 0) {
    for (const pad of track.boosts) {
      if (Math.hypot(car.x - pad.x, car.z - pad.z) < 2.9) {
        car.boost = Math.max(car.boost, 1.05);
        car.boostPower = 1.0;
        car.boostCd = 0.5;
        car.justBoosted = true;
        break;
      }
    }
  }

  // wrong-way check
  if (car.i >= 0) {
    const dot = nfx * track.tx[car.i] + nfz * track.tz[car.i];
    car.wrongWay = vF > 3.5 && dot < -0.45;
  } else {
    car.wrongWay = false;
  }
}

export function trackContact(car, track) {
  const prevS = car.s, prevI = car.i;
  const loc = locate(track, car.x, car.z, car.i);
  car.i = loc.i; car.lateral = loc.lateral; car.s = loc.s;
  car.offroad = Math.abs(loc.lateral) > track.half + 0.4;
  const limit = track.wall - 0.9;
  if (Math.abs(loc.lateral) > limit) {
    // push back inside the wall and remove the velocity heading into it
    const nx = track.tz[loc.i] * Math.sign(loc.lateral), nz = -track.tx[loc.i] * Math.sign(loc.lateral);
    const over = Math.abs(loc.lateral) - limit;
    car.x -= nx * over; car.z -= nz * over;
    const into = car.vx * nx + car.vz * nz;
    if (into > 0) {
      car.vx -= nx * into * 1.4; car.vz -= nz * into * 1.4;
      car.vx *= 0.8; car.vz *= 0.8;
      car.bump = Math.min(1, into / 12);
    }
    car.lateral = Math.sign(loc.lateral) * limit;
  }
  if (prevI < 0) return;
  // laps: s wraps from ~length to ~0 going forward
  const L = track.length;
  if (car.s > L * 0.4 && car.s < L * 0.6) car.half = true;
  if (prevS > L * 0.75 && car.s < L * 0.25 && car.half) { car.lap++; car.half = false; }
  else if (prevS < L * 0.25 && car.s > L * 0.75 && car.lap > 0 && !car.half) { car.lap--; car.half = true; } // reversed over the line
  car.prog = car.lap * L + car.s + (car.s > L * 0.75 && !car.half ? -L : 0);
}

/** Bounce two cars apart (both move when both are local; pass mine=false for a remote car). */
export function collideCars(a, b, moveB = true) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = 2.6;
  if (d >= min || d < 1e-6) return false;
  const nx = dx / d, nz = dz / d, push = (min - d) / (moveB ? 2 : 1);
  a.x -= nx * push; a.z -= nz * push;
  if (moveB) { b.x += nx * push; b.z += nz * push; }
  const rel = (a.vx - (b.vx || 0)) * nx + (a.vz - (b.vz || 0)) * nz;
  if (rel > 0) {
    a.vx -= nx * rel * 0.7; a.vz -= nz * rel * 0.7;
    if (moveB) { b.vx += nx * rel * 0.7; b.vz += nz * rel * 0.7; }
    a.bump = Math.min(1, rel / 10);
  }
  return true;
}

// ---------------------------------------------------------------------------------------
// Bots. They look ahead along the centre line (with their own lane offset), aim at it, and
// brake when the curve ahead is sharper than their speed allows. `skill` 0.8 … 1.

export function botInput(car, track, skill = 0.9, lane = 0, others = null) {
  const sp = Math.hypot(car.vx, car.vz);
  let targetLane = lane;
  if (others?.length) {
    for (const o of others) {
      if (o === car) continue;
      let ds = o.s - car.s;
      if (ds < 0) ds += track.length;
      if (ds > 1 && ds < 11 && Math.abs(o.lateral - targetLane) < 3.2) {
        const shift = o.lateral >= targetLane ? -3.4 : 3.4;
        const maxLane = Math.max(1, track.half - 2.2);
        targetLane = Math.max(-maxLane, Math.min(maxLane, targetLane + shift));
        break;
      }
    }
  }
  const ahead = pointAt(track, car.s + 7 + sp * 0.45);
  const tx = ahead.x + ahead.tz * targetLane, tz = ahead.z - ahead.tx * targetLane;
  const want = Math.atan2(tx - car.x, tz - car.z);
  const err = angleDiff(want, car.h);
  // look further for braking
  let bend = 0;
  for (let k = 8; k <= 40; k += 4) bend = Math.max(bend, track.curv[pointAt(track, car.s + k + sp * 0.3).i]);
  const safe = (12 + 30 / (1 + bend * 22)) * (0.75 + skill * 0.35);
  const throttle = sp > safe ? -0.6 : sp > safe * 0.92 ? 0.2 : 1;
  return { throttle, steer: Math.max(-1, Math.min(1, -err * 2.4)) };
}

/** Mild aerodynamic slipstream assist when drafting closely behind another car. */
export function applySlipstream(cars, track, dt = DT) {
  if (!cars || cars.length < 2) return;
  for (const a of cars) {
    if (!a || a.offroad) continue;
    const sp = Math.hypot(a.vx, a.vz);
    if (sp < 18) continue;
    for (const b of cars) {
      if (!b || b === a) continue;
      let ds = b.s - a.s;
      if (ds < 0) ds += track.length;
      if (ds > 3.5 && ds < 14 && Math.abs(b.lateral - a.lateral) < 2.4) {
        a.vx += Math.sin(a.h) * 3.2 * dt;
        a.vz += Math.cos(a.h) * 3.2 * dt;
        break;
      }
    }
  }
}

/** Rank cars by progress (finished cars first, by finish time). */
export function standings(cars) {
  return [...cars].sort((a, b) => {
    if (a.finishTime != null || b.finishTime != null) {
      if (a.finishTime == null) return 1;
      if (b.finishTime == null) return -1;
      return a.finishTime - b.finishTime;
    }
    return (b.car?.prog ?? 0) - (a.car?.prog ?? 0);
  });
}
