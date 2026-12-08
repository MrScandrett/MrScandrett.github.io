/**
 * Pure physics, mission phase, orbital trajectory, lunar descent, rocket equation,
 * and Apollo Guidance Computer (AGC) models for the Apollo 11 lesson.
 * Zero DOM dependencies so every calculation can be unit-tested in Node.
 */

export const MISSION_PHASES = [
  {
    id: 'launch',
    index: 0,
    title: 'Saturn V Liftoff & Earth Orbit',
    shortTitle: '1. Liftoff',
    met: '00:00 → 00:12',
    speedMph: 17400,
    distanceLabel: '115 mi altitude',
    lawLabel: "Newton's 2nd & 3rd Laws + Staging",
    stageStack: ['S-IC', 'S-II', 'S-IVB', 'CSM', 'LM'],
    tProgress: 0.04,
    burn: true,
    summary:
      'Five F-1 engines produce 7.5 million lb of thrust to lift 6.2 million lb off Pad 39A, burning ~15 tons of propellant per second in Stage 1 to place 310,000 lb into a 115-mile Earth parking orbit.'
  },
  {
    id: 'tli',
    index: 1,
    title: 'Trans-Lunar Injection & Docking',
    shortTitle: '2. TLI Burn',
    met: '02:44 → 03:25',
    speedMph: 24200,
    distanceLabel: '200 → 3,000 mi',
    lawLabel: 'Tsiolkovsky Δv = vₑ ln(m₀/m_f)',
    stageStack: ['S-IVB', 'CSM', 'LM'],
    tProgress: 0.14,
    burn: true,
    summary:
      'After systems check in orbit, the S-IVB third stage reignites for 5 min 47 s to accelerate ~100,000 lb of spacecraft to 24,200 mph, then the Command/Service Module turns around to extract Eagle.'
  },
  {
    id: 'coast',
    index: 2,
    title: '76-Hour Translunar Coast',
    shortTitle: '3. Coast',
    met: '03:30 → 75:50',
    speedMph: 2200,
    distanceLabel: '120,000 → 238,855 mi',
    lawLabel: "Newton's 1st Law & Gravity",
    stageStack: ['CSM', 'LM'],
    tProgress: 0.34,
    burn: false,
    summary:
      'Main engines stay off for three days. Earth’s gravity steadily slows the spacecraft from 24,200 mph down to ~2,000 mph until the Moon’s gravity pulls harder than Earth’s.'
  },
  {
    id: 'loi',
    index: 3,
    title: 'Lunar Orbit Insertion',
    shortTitle: '4. Lunar Orbit',
    met: '75:50 → 76:00',
    speedMph: 3650,
    distanceLabel: '69 mi above Moon',
    lawLabel: 'Circular Orbit v = √(GM/r)',
    stageStack: ['CSM', 'LM'],
    tProgress: 0.50,
    burn: true,
    summary:
      'Behind the Moon out of radio contact, the Service Propulsion System fires retrograde for 6 minutes so lunar gravity captures Apollo 11 into a ~69-mile orbit at ~3,650 mph.'
  },
  {
    id: 'descent',
    index: 4,
    title: 'Powered Descent & 1202 Alarm',
    shortTitle: '5. Descent',
    met: '102:33 → 102:45',
    speedMph: 3700,
    distanceLabel: '50,000 ft → 0 ft',
    lawLabel: 'Vacuum Braking + Priority Scheduling',
    stageStack: ['LM'],
    tProgress: 0.62,
    burn: true,
    summary:
      'With zero air on the Moon, parachutes are useless. Eagle slows from 3,700 mph to 0 on engine thrust alone, survives 1202 computer overload alarms, and skims over West Crater boulders with ~25 s of fuel left.'
  },
  {
    id: 'eva',
    index: 5,
    title: 'Tranquility Base Moonwalk',
    shortTitle: '6. Moonwalk',
    met: '109:24 → 111:39',
    speedMph: 0,
    distanceLabel: '238,855 mi from Earth',
    lawLabel: '1/6 g Free-Fall & Vacuum Physics',
    stageStack: ['LM'],
    tProgress: 0.66,
    burn: false,
    summary:
      'Armstrong and Aldrin walk in 1/6 Earth gravity and collect 21.55 kg (47.5 lb) of lunar basalt while Michael Collins orbits solo overhead in Command Module Columbia.'
  },
  {
    id: 'ascent',
    index: 6,
    title: 'Lunar Ascent & Rendezvous',
    shortTitle: '7. Ascent',
    met: '124:22 → 128:03',
    speedMph: 3650,
    distanceLabel: '0 → 69 mi lunar orbit',
    lawLabel: 'Orbital Rendezvous (John Houbolt LOR)',
    stageStack: ['LM Ascent', 'CSM'],
    tProgress: 0.78,
    burn: true,
    summary:
      'A single hypergolic engine with no backup ignites off the descent stage, launching Armstrong and Aldrin back to 3,650 mph lunar orbit to dock with Columbia.'
  },
  {
    id: 'reentry',
    index: 7,
    title: 'Earth Reentry & Splashdown',
    shortTitle: '8. Reentry',
    met: '135:23 → 195:18',
    speedMph: 25000,
    distanceLabel: '400,000 ft → Pacific',
    lawLabel: '2° Reentry Corridor & Heat Shield',
    stageStack: ['CM'],
    tProgress: 0.96,
    burn: false,
    summary:
      'Columbia hits Earth’s atmosphere at ~25,000 mph inside a ~2° corridor. Its ablative heat shield absorbs ~5,000 °F (about half the Sun’s 9,940 °F surface) before three parachutes slow splashdown to 20 mph.'
  }
];

export const TLI_PRESETS = {
  apollo: {
    id: 'apollo',
    label: 'Apollo 11 Lead (39°)',
    leadAngleDeg: 39,
    speedFactor: 1.0
  },
  directAim: {
    id: 'directAim',
    label: 'Aim Right at Moon (0°)',
    leadAngleDeg: 0,
    speedFactor: 1.0
  },
  underBurn: {
    id: 'underBurn',
    label: 'Under-Burn (94%)',
    leadAngleDeg: 39,
    speedFactor: 0.94
  },
  overBurn: {
    id: 'overBurn',
    label: 'Over-Burn (107%)',
    leadAngleDeg: 39,
    speedFactor: 1.07
  }
};

// Dimensionless Earth-Moon scale:
// R_M = 1.0, mu_E = 1.0, mu_M = 0.0123, omega_M = sqrt(1.0123) ≈ 1.00613
// 1 lunar orbit = 2*pi / omega_M = 655.728 hours => 1 unit = 104.996 hours
const MU_EARTH = 1.0;
const MU_MOON = 0.0123;
const R_MOON = 1.0;
const OMEGA_MOON = Math.sqrt(MU_EARTH + MU_MOON);
const HOURS_PER_TIME_UNIT = 655.728 / ((2 * Math.PI) / OMEGA_MOON);
const R_PARKING = 0.075;
// Calibrated fast-transfer TLI speed from R_PARKING so transit to R_MOON takes ~74–76 h.
const V_NOMINAL = 5.028;
// True anomaly sweep from perigee R_PARKING to r = 1.0 at V_NOMINAL is ~2.845 rad.
const NOMINAL_SWEEP_RAD = 2.845;
const CAPTURE_RADIUS = 0.085;
const IMPACT_RADIUS = 0.014;

function gravAccel(x, y, t) {
  const rE2 = x * x + y * y;
  const rE = Math.sqrt(rE2);
  const rE3 = rE2 * rE + 1e-9;

  const moonAngle = OMEGA_MOON * t;
  const mx = R_MOON * Math.cos(moonAngle);
  const my = R_MOON * Math.sin(moonAngle);

  const dxM = x - mx;
  const dyM = y - my;
  const rM2 = dxM * dxM + dyM * dyM;
  const rM = Math.sqrt(rM2);
  const rM3 = rM2 * rM + 1e-9;

  const ax = -MU_EARTH * x / rE3 - MU_MOON * dxM / rM3;
  const ay = -MU_EARTH * y / rE3 - MU_MOON * dyM / rM3;
  return { ax, ay, mx, my, rE, rM, moonAngle };
}

function rk4Step(state, dt) {
  const { x, y, vx, vy, t } = state;

  const k1a = gravAccel(x, y, t);
  const k1x = vx;
  const k1y = vy;

  const k2x = vx + 0.5 * dt * k1a.ax;
  const k2y = vy + 0.5 * dt * k1a.ay;
  const k2a = gravAccel(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y, t + 0.5 * dt);

  const k3x = vx + 0.5 * dt * k2a.ax;
  const k3y = vy + 0.5 * dt * k2a.ay;
  const k3a = gravAccel(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y, t + 0.5 * dt);

  const k4x = vx + dt * k3a.ax;
  const k4y = vy + dt * k3a.ay;
  const k4a = gravAccel(x + dt * k3x, y + dt * k3y, t + dt);

  return {
    x: x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y: y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
    vx: vx + (dt / 6) * (k1a.ax + 2 * k2a.ax + 2 * k3a.ax + k4a.ax),
    vy: vy + (dt / 6) * (k1a.ay + 2 * k2a.ay + 2 * k3a.ay + k4a.ay),
    t: t + dt
  };
}

/**
 * Integrates a translunar injection trajectory in Earth-Moon space using RK4.
 * Moon starts at angle 0 (1, 0) and orbits counterclockwise.
 * `leadAngleDeg` aims the unperturbed lunar-orbit crossing point `leadAngleDeg` ahead of (1, 0).
 */
export function simulateTranslunarShot({ leadAngleDeg = 41, speedFactor = 1.0, steps = 480 } = {}) {
  const leadRad = (leadAngleDeg * Math.PI) / 180;
  // Departure point in Earth parking orbit so unperturbed nominal crossing points toward `leadRad`
  const depAngle = leadRad - NOMINAL_SWEEP_RAD;
  const v0 = V_NOMINAL * speedFactor;

  let state = {
    x: R_PARKING * Math.cos(depAngle),
    y: R_PARKING * Math.sin(depAngle),
    vx: -v0 * Math.sin(depAngle),
    vy: v0 * Math.cos(depAngle),
    t: 0
  };

  const dt = 0.0032;
  const points = [];
  let minMoonDist = Infinity;
  let minMoonIndex = 0;
  let maxRadius = R_PARKING;
  let crossedMoonOrbit = false;
  let crossingAngleDiff = 0;
  let closestMoonPos = { x: R_MOON, y: 0 };
  let impactIndex = -1;

  for (let i = 0; i <= steps; i++) {
    const info = gravAccel(state.x, state.y, state.t);
    const pt = {
      x: state.x,
      y: state.y,
      mx: info.mx,
      my: info.my,
      t: state.t,
      hours: state.t * HOURS_PER_TIME_UNIT,
      rE: info.rE,
      rM: info.rM
    };
    points.push(pt);

    if (info.rE > maxRadius) maxRadius = info.rE;
    if (info.rM < minMoonDist) {
      minMoonDist = info.rM;
      minMoonIndex = i;
      closestMoonPos = { x: info.mx, y: info.my };
    }

    if (!crossedMoonOrbit && info.rE >= R_MOON * 0.985) {
      crossedMoonOrbit = true;
      const craftAngle = Math.atan2(state.y, state.x);
      let diff = craftAngle - info.moonAngle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      crossingAngleDiff = diff;
    }

    if (info.rM <= IMPACT_RADIUS) {
      impactIndex = i;
      break;
    }

    // Stop if trajectory loops back close to Earth after peaking or flies far beyond Moon
    if (i > 40 && (info.rE < R_PARKING * 0.85 || info.rE > 1.75)) {
      break;
    }

    state = rk4Step(state, dt);
  }

  const closestPt = points[minMoonIndex] || points[points.length - 1];
  const minDistMiles = Math.round(minMoonDist * 238855);
  const flightHours = Number(closestPt.hours.toFixed(1));

  let outcome;
  let summary;
  if (impactIndex >= 0) {
    outcome = 'impact';
    summary = `Direct impact! Trajectory hits the lunar surface at ${flightHours} hrs without a braking burn.`;
  } else if (minMoonDist <= CAPTURE_RADIUS) {
    outcome = 'capture';
    summary = `Lunar capture corridor! Arrives at ${flightHours} hrs within ${minDistMiles.toLocaleString()} mi of the Moon — ready for LOI burn.`;
  } else if (maxRadius < R_MOON * 0.93) {
    outcome = 'short';
    summary = `Under-burn! Peak distance reached only ${Math.round(maxRadius * 238855).toLocaleString()} mi before falling back toward Earth.`;
  } else if (crossedMoonOrbit && maxRadius > 1.48 && speedFactor >= 1.04) {
    outcome = 'escape';
    summary = `Over-burn! Spacecraft shoots past lunar orbit too fast (${minDistMiles.toLocaleString()} mi miss) into deep space.`;
  } else if (crossedMoonOrbit && crossingAngleDiff < 0) {
    outcome = 'behind';
    summary = `Missed behind the Moon by ${minDistMiles.toLocaleString()} mi — the Moon moved ahead while the spacecraft was in transit.`;
  } else {
    outcome = 'ahead';
    summary = `Missed ahead of the Moon by ${minDistMiles.toLocaleString()} mi — arrived at lunar orbit before the Moon got there.`;
  }

  return {
    leadAngleDeg,
    speedFactor,
    aimAngleRad: leadRad,
    points,
    moonStart: { x: R_MOON, y: 0 },
    moonAtClosest: closestMoonPos,
    closestPoint: closestPt,
    minMoonDist,
    minDistMiles,
    flightHours,
    maxRadius,
    outcome,
    summary
  };
}

// ── Lunar Descent Simulation & 1202 AGC Executive ────────────────────────────

export const G_MOON = 1.62; // m/s^2
export const MAX_DESCENT_ACCEL = 4.2; // m/s^2 (hover ≈ 38.6% throttle)
export const TERRAIN_WIDTH = 320;
export const LANDING_PAD = { xMin: 196, xMax: 274, elevation: 18 };
export const BOULDER_ZONE = { xMin: 92, xMax: 174 };

export function terrainHeight(x) {
  const clamped = Math.max(0, Math.min(TERRAIN_WIDTH, x));
  if (clamped >= LANDING_PAD.xMin && clamped <= LANDING_PAD.xMax) {
    return LANDING_PAD.elevation;
  }
  if (clamped >= BOULDER_ZONE.xMin && clamped <= BOULDER_ZONE.xMax) {
    // West Crater rim and boulder field
    const u = (clamped - BOULDER_ZONE.xMin) / (BOULDER_ZONE.xMax - BOULDER_ZONE.xMin);
    const craterDip = Math.sin(u * Math.PI) * 10;
    const rocks = Math.abs(Math.sin(clamped * 0.45)) * 7;
    return 18 - craterDip + rocks + 6;
  }
  if (clamped < BOULDER_ZONE.xMin) {
    return 24 + Math.sin(clamped * 0.09) * 5;
  }
  return 20 + Math.sin(clamped * 0.12) * 6;
}

export function isFlatLandingPad(x) {
  return x >= LANDING_PAD.xMin + 6 && x <= LANDING_PAD.xMax - 6;
}

export function getAgcSchedulerState(radarSlew, alarmCleared = false) {
  const jobs = [
    { name: 'Descent Guidance Loop', priority: 'HIGH (P63/P64)', cpuPct: 34, status: 'KEPT' },
    { name: 'DPS Throttle & Engine', priority: 'HIGH', cpuPct: 22, status: 'KEPT' },
    { name: 'Attitude RCS & IMU', priority: 'HIGH', cpuPct: 20, status: 'KEPT' },
    {
      name: 'Rendezvous Radar Slew',
      priority: 'LOW (Cycle Steal)',
      cpuPct: radarSlew ? 28 : 0,
      status: radarSlew ? 'SHED' : 'IDLE'
    },
    {
      name: 'Telemetry Downlink Buffer',
      priority: 'LOW',
      cpuPct: 11,
      status: radarSlew ? 'SHED' : 'KEPT'
    }
  ];
  const baseLoad = 76;
  const extraLoad = radarSlew ? 39 : 0;
  const totalDemandPct = baseLoad + extraLoad;
  const alarmCode = radarSlew && !alarmCleared ? '1202' : null;
  const activeCpuPct = radarSlew ? 76 : 87;

  return {
    totalDemandPct,
    activeCpuPct,
    overloaded: radarSlew,
    alarmCode,
    jobs
  };
}

export function createDescentState(opts = {}) {
  return {
    x: opts.x ?? 68,
    y: opts.y ?? 148,
    vx: opts.vx ?? 8.2,
    vy: opts.vy ?? -5.5,
    angle: opts.angle ?? 0, // degrees; 0 = upright, + = tilted right
    throttle: opts.throttle ?? 0.42, // 0..1
    fuelSec: opts.fuelSec ?? 105,
    time: 0,
    autopilot: Boolean(opts.autopilot),
    radarSlew: Boolean(opts.radarSlew),
    alarmCleared: false,
    alarmCode: opts.radarSlew ? '1202' : null,
    status: 'flying', // 'flying' | 'landed' | 'crashed'
    reason: '',
    onPad: false
  };
}

export function stepDescent(state, controls = {}, dt = 0.05) {
  if (state.status !== 'flying') return state;

  const next = { ...state };
  const clampedDt = Math.min(Math.max(dt, 0.001), 0.1);
  next.time += clampedDt;

  let throttle = controls.throttle != null ? controls.throttle : next.throttle;
  let rotateCmd = controls.rotate ?? 0; // -1 left, +1 right

  if (next.autopilot) {
    // Autopilot demonstrates Armstrong's pitch-over past West Crater to Tranquility Base
    const targetX = (LANDING_PAD.xMin + LANDING_PAD.xMax) * 0.5;
    const alt = Math.max(0, next.y - terrainHeight(next.x));
    const dx = targetX - next.x;
    const desiredVx = Math.max(-9, Math.min(9, dx * 0.14));
    const vxErr = desiredVx - next.vx;
    const desiredAngle = Math.max(-22, Math.min(22, vxErr * 3.8));
    const angleDiff = desiredAngle - next.angle;
    rotateCmd = Math.max(-1, Math.min(1, angleDiff * 0.18));

    const desiredVy = alt > 50 ? -4.5 : alt > 18 ? -2.2 : -1.05;
    const vyErr = desiredVy - next.vy;
    const cosA = Math.max(0.4, Math.cos((next.angle * Math.PI) / 180));
    const neededAccel = (G_MOON + vyErr * 1.45) / cosA;
    throttle = Math.max(0, Math.min(1, neededAccel / MAX_DESCENT_ACCEL));
  } else {
    if (controls.thrustUp) throttle = Math.min(1, throttle + clampedDt * 0.9);
    if (controls.thrustDown) throttle = Math.max(0, throttle - clampedDt * 0.9);
    if (controls.fullBurn) throttle = Math.max(throttle, 0.85);
  }

  // Rotate craft with RCS
  next.angle = Math.max(-55, Math.min(55, next.angle + rotateCmd * 48 * clampedDt));

  // Fuel consumption
  if (next.fuelSec <= 0) {
    throttle = 0;
    next.fuelSec = 0;
  } else {
    next.fuelSec = Math.max(0, next.fuelSec - throttle * clampedDt);
  }
  next.throttle = throttle;

  const rad = (next.angle * Math.PI) / 180;
  const thrustAccel = next.fuelSec > 0 ? throttle * MAX_DESCENT_ACCEL : 0;
  const ax = thrustAccel * Math.sin(rad);
  const ay = thrustAccel * Math.cos(rad) - G_MOON;

  next.vx += ax * clampedDt;
  next.vy += ay * clampedDt;
  next.x = Math.max(8, Math.min(TERRAIN_WIDTH - 8, next.x + next.vx * clampedDt));
  next.y += next.vy * clampedDt;

  // Update AGC alarm status
  if (next.radarSlew && !next.alarmCleared) {
    next.alarmCode = '1202';
  } else if (!next.radarSlew) {
    next.alarmCode = null;
  }

  const ground = terrainHeight(next.x);
  if (next.y <= ground) {
    next.y = ground;
    const flat = isFlatLandingPad(next.x);
    const vOk = Math.abs(next.vy) <= 2.6;
    const hOk = Math.abs(next.vx) <= 2.2;
    const aOk = Math.abs(next.angle) <= 14;
    next.onPad = flat;

    if (flat && vOk && hOk && aOk) {
      next.status = 'landed';
      next.reason = 'Touchdown on Tranquility Base! "The Eagle has landed."';
    } else if (!flat) {
      next.status = 'crashed';
      next.reason =
        next.x >= BOULDER_ZONE.xMin && next.x <= BOULDER_ZONE.xMax
          ? 'Struck the West Crater boulder field! Pitch forward to clear the rocks.'
          : 'Missed the flat Tranquility Base landing zone.';
    } else if (!vOk) {
      next.status = 'crashed';
      next.reason = `Vertical speed (${Math.abs(next.vy).toFixed(1)} m/s) exceeded structural limit (2.6 m/s).`;
    } else if (!hOk) {
      next.status = 'crashed';
      next.reason = `Horizontal drift (${Math.abs(next.vx).toFixed(1)} m/s) tipped a landing leg.`;
    } else {
      next.status = 'crashed';
      next.reason = `Tilt angle (${Math.round(next.angle)}°) was too steep for safe touchdown.`;
    }
    next.throttle = 0;
  }

  return next;
}

// ── Tsiolkovsky Rocket Equation & Saturn V Staging ───────────────────────────

export const TARGET_APOLLO_DELTA_V = 12400; // m/s (~9,300 LEO + ~3,100 TLI)

/**
 * Computes ideal velocity change Δv = v_e * ln(m0 / mf).
 */
export function computeRocketEquation({ exhaustVelocityMs, wetMassKg, dryMassKg }) {
  if (!(exhaustVelocityMs > 0) || !(wetMassKg > dryMassKg) || !(dryMassKg > 0)) {
    return { deltaVMs: 0, massRatio: 1, propellantMassKg: 0, propellantFraction: 0 };
  }
  const massRatio = wetMassKg / dryMassKg;
  const deltaVMs = exhaustVelocityMs * Math.log(massRatio);
  const propellantMassKg = wetMassKg - dryMassKg;
  return {
    deltaVMs,
    massRatio,
    propellantMassKg,
    propellantFraction: propellantMassKg / wetMassKg
  };
}

/**
 * Compares lifting the Apollo spacecraft with a single giant stage vs. Saturn V's three stages.
 */
export function computeSaturnVComparison({ payloadKg = 45000, mode = 'three-stage', exhaustFactor = 1.0 } = {}) {
  const safePayload = Math.max(15000, Math.min(80000, payloadKg));
  const ef = Math.max(0.75, Math.min(1.2, exhaustFactor));

  if (mode === 'single') {
    // Single-stage vehicle with 9% structural tank/engine mass fraction + Apollo payload
    const propellantKg = 2570000;
    const structureKg = 250000;
    const wetMassKg = propellantKg + structureKg + safePayload;
    const dryMassKg = structureKg + safePayload;
    const ve = 3150 * ef;
    const res = computeRocketEquation({ exhaustVelocityMs: ve, wetMassKg, dryMassKg });
    const stages = [
      {
        name: 'Single Giant Stage',
        fuelType: 'Kerosene/LOX + Structure carried all the way',
        veMs: Math.round(ve),
        wetMassKg,
        dryMassKg,
        deltaVMs: Math.round(res.deltaVMs)
      }
    ];
    return {
      mode,
      stages,
      totalDeltaVMs: Math.round(res.deltaVMs),
      targetDeltaVMs: TARGET_APOLLO_DELTA_V,
      reachesMoon: res.deltaVMs >= TARGET_APOLLO_DELTA_V,
      liftoffMassKg: wetMassKg,
      propellantFractionPct: Number(((propellantKg / wetMassKg) * 100).toFixed(1)),
      payloadFractionPct: Number(((safePayload / wetMassKg) * 100).toFixed(2)),
      verdict:
        res.deltaVMs >= TARGET_APOLLO_DELTA_V
          ? 'Reaches TLI threshold (only with extreme hypothetical exhaust velocity).'
          : `Falls ${Math.round(TARGET_APOLLO_DELTA_V - res.deltaVMs).toLocaleString()} m/s short! Hauling empty tanks the whole way ruins the mass ratio.`
    };
  }

  // Authentic Saturn V 3-stage stack (S-IC + S-II + S-IVB)
  const s4bDry = 13500;
  const s4bProp = 109000;
  const s2Dry = 40100;
  const s2Prop = 456000;
  const s1Dry = 131000;
  const s1Prop = 2160000;

  const s1Wet = s1Prop + s1Dry + s2Prop + s2Dry + s4bProp + s4bDry + safePayload;
  const s1Burnout = s1Wet - s1Prop;
  const s2Wet = s2Prop + s2Dry + s4bProp + s4bDry + safePayload;
  const s2Burnout = s2Wet - s2Prop;
  const s4bWet = s4bProp + s4bDry + safePayload;
  const s4bBurnout = s4bWet - s4bProp;

  const dv1 = computeRocketEquation({ exhaustVelocityMs: 2780 * ef, wetMassKg: s1Wet, dryMassKg: s1Burnout });
  const dv2 = computeRocketEquation({ exhaustVelocityMs: 4130 * ef, wetMassKg: s2Wet, dryMassKg: s2Burnout });
  const dv3 = computeRocketEquation({ exhaustVelocityMs: 4130 * ef, wetMassKg: s4bWet, dryMassKg: s4bBurnout });

  const totalDeltaVMs = Math.round(dv1.deltaVMs + dv2.deltaVMs + dv3.deltaVMs);
  const totalProp = s1Prop + s2Prop + s4bProp;

  const stages = [
    {
      name: 'Stage 1 (S-IC)',
      fuelType: 'RP-1 Kerosene + LOX (5× F-1)',
      veMs: Math.round(2780 * ef),
      wetMassKg: s1Wet,
      dryMassKg: s1Burnout,
      deltaVMs: Math.round(dv1.deltaVMs)
    },
    {
      name: 'Stage 2 (S-II)',
      fuelType: 'Liquid H₂ + LOX (5× J-2)',
      veMs: Math.round(4130 * ef),
      wetMassKg: s2Wet,
      dryMassKg: s2Burnout,
      deltaVMs: Math.round(dv2.deltaVMs)
    },
    {
      name: 'Stage 3 (S-IVB)',
      fuelType: 'Liquid H₂ + LOX (1× J-2, restarts for TLI)',
      veMs: Math.round(4130 * ef),
      wetMassKg: s4bWet,
      dryMassKg: s4bBurnout,
      deltaVMs: Math.round(dv3.deltaVMs)
    }
  ];

  return {
    mode: 'three-stage',
    stages,
    totalDeltaVMs,
    targetDeltaVMs: TARGET_APOLLO_DELTA_V,
    reachesMoon: totalDeltaVMs >= TARGET_APOLLO_DELTA_V,
    liftoffMassKg: s1Wet,
    propellantFractionPct: Number(((totalProp / s1Wet) * 100).toFixed(1)),
    payloadFractionPct: Number(((safePayload / s1Wet) * 100).toFixed(2)),
    verdict:
      totalDeltaVMs >= TARGET_APOLLO_DELTA_V
        ? `Mission GO (+${(totalDeltaVMs - TARGET_APOLLO_DELTA_V).toLocaleString()} m/s margin)! Dropping empty stages shrinks m_f so the upper stages hit Moon speed.`
        : `Payload too heavy — drops ${(TARGET_APOLLO_DELTA_V - totalDeltaVMs).toLocaleString()} m/s below the lunar injection threshold.`
  };
}

// ── Apollo Guidance Computer (AGC) & Core Rope Memory ────────────────────────

export const AGC_SPECS = {
  clockMHz: 2.048,
  erasableWords: 2048,
  wordBits: 16, // 15 data bits + 1 parity bit
  ramBytes: 4096, // 2048 * 2 bytes
  romWords: 36864,
  romBytes: 73728, // ~72 KB
  weightLb: 70,
  powerWatts: 55,
  icCount: 4100,
  phoneRamKB: 6000000,
  phoneRamRatio: 1500000 // 6,000,000 KB / 4 KB = 1.5 million×
};

const CORE_ROPE_NOTES = {
  0: 'NOP / Idle zero word — wire skips all 8 cores.',
  192: 'TC (Transfer Control) — jump to landing subroutine.',
  101: 'VERB 06 NOUN 68 — display range & altitude to landing site.',
  255: 'All cores threaded — maximum 8-bit byte (0xFF).'
};

/**
 * Decodes an array of 8 bits (0 = bypass core, 1 = thread through core).
 */
export function decodeCoreRopeBits(bits) {
  const clean = Array.from({ length: 8 }, (_, idx) => (bits && bits[idx] ? 1 : 0));
  const binary = clean.join('');
  const decimal = Number.parseInt(binary, 2);
  const hex = '0x' + decimal.toString(16).toUpperCase().padStart(2, '0');
  const note =
    CORE_ROPE_NOTES[decimal] ||
    (clean.filter(Boolean).length >= 5
      ? 'Dense instruction pattern — copper sense wire threads most ferrite rings.'
      : 'Sparse instruction pattern — copper sense wire bypasses most ferrite rings.');
  return { bits: clean, binary, decimal, hex, note };
}
