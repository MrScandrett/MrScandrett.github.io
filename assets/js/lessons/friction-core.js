/* Friction and efficiency: pure, DOM-free model for
 * lessons/engineering/mechanical-and-civil-design/friction-and-efficiency.html
 *
 * A block of mass m sits on a ramp of length L tilted at angle θ.
 *   normal force        N = m g cos θ
 *   pull of gravity     down the slope  m g sin θ
 *   static friction     up to μs N (it only pushes as hard as it has to)
 *   kinetic friction    μk N, always against the motion
 *   friction angle      tan ρ = μs  (the steepest ramp it can rest on)
 *
 * Two things can happen in the sim (step(state, dt)):
 *   'pull'  a rope drags the block UP at a steady speed. Pull = m g (sin θ + μk cos θ).
 *           work in = pull × distance, work out = m g × height gained, heat = μk N × distance,
 *           efficiency η = sin θ / (sin θ + μk cos θ) = tan θ / (tan θ + μk)
 *   'slide' let go: it stays put while tan θ ≤ μs (it self-locks), otherwise it slides down with
 *           a = g (sin θ − μk cos θ); the height energy it gives up becomes motion plus heat.
 * The pulley is a block and tackle with n supporting strands where each sheave passes on a
 * fraction e of the rope tension:  η = e (1 − eⁿ) / (n (1 − e)).
 * The screw is the ramp wrapped round a rod and pushed sideways (Mechanical Drives):
 *   η = tan λ / tan(λ + ρ), self-locking when λ ≤ ρ.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.FrictionLab = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const G = 9.8;
  const DEG = Math.PI / 180;
  const RAMP_LENGTH = 2;      // metres
  const PULL_SPEED = 0.4;     // m/s, a slow steady pull
  const KINETIC_RATIO = 0.75; // this model's μk = ¾ μs (real pairs run from about ½ to almost 1)

  /* Typical classroom values: real surfaces vary with dirt, wear and moisture. */
  const SURFACES = [
    { id: 'ice', label: 'Ice on ice', mu: 0.1 },
    { id: 'greased', label: 'Greased steel on steel', mu: 0.15 },
    { id: 'ski', label: 'Waxed ski on snow', mu: 0.2 },
    { id: 'wood', label: 'Wood on wood', mu: 0.4 },
    { id: 'steel', label: 'Dry steel on steel', mu: 0.6 },
    { id: 'rubber', label: 'Rubber on dry concrete', mu: 1.0 }
  ];

  const kineticMu = (muS) => muS * KINETIC_RATIO;
  /** μ from the angle where something just starts to slide (degrees in). */
  const muFromAngle = (deg) => Math.tan(deg * DEG);
  /** The friction angle ρ in degrees: the steepest ramp a block can rest on. */
  const frictionAngle = (mu) => Math.atan(mu) / DEG;

  /** Forces on a block resting on the ramp (newtons). */
  function forces(p) {
    const th = p.angle * DEG;
    const weight = p.mass * G;
    const normal = weight * Math.cos(th);
    const downhill = weight * Math.sin(th);
    const maxStatic = p.muS * normal;
    // a tiny tolerance so "exactly at the friction angle" counts as holding
    const holds = downhill <= maxStatic + 1e-9;
    return { weight, normal, downhill, maxStatic, holds, kinetic: kineticMu(p.muS) * normal };
  }

  /** Steady pull up the ramp (rope parallel to the slope). */
  function pullForce(p) {
    const th = p.angle * DEG;
    return p.mass * G * (Math.sin(th) + kineticMu(p.muS) * Math.cos(th));
  }

  /** Efficiency of dragging a load up a ramp at angle θ (degrees) with kinetic μ. */
  function rampEfficiency(angleDeg, muK) {
    const th = angleDeg * DEG;
    const s = Math.sin(th);
    if (s <= 0) return 0;
    return s / (s + muK * Math.cos(th));
  }

  /** Efficiency of a screw thread (the ramp pushed sideways) with lead angle λ. */
  function screwEfficiency(leadDeg, mu) {
    const l = leadDeg * DEG;
    const r = Math.atan(mu);
    if (l <= 0) return 0;
    if (l + r >= Math.PI / 2) return 0;
    return Math.tan(l) / Math.tan(l + r);
  }

  const selfLocks = (angleDeg, mu) => angleDeg <= frictionAngle(mu) + 1e-9;

  /** Block and tackle: n supporting strands, each sheave passes on fraction e of the tension. */
  function pulley(p) {
    const n = Math.max(1, Math.round(p.strands));
    const e = Math.min(1, Math.max(0.01, p.sheave));
    const eff = e >= 1 ? 1 : e * (1 - Math.pow(e, n)) / (n * (1 - e));
    const load = p.mass * G;
    const lift = p.lift == null ? 1 : p.lift;
    const ideal = load / n;
    const effort = ideal / eff;
    const workOut = load * lift;
    const workIn = effort * n * lift; // you pull n metres of rope for each metre lifted
    return { strands: n, efficiency: eff, load, ideal, effort, rope: n * lift, workIn, workOut, heat: workIn - workOut };
  }

  /* ───────── the ramp sim ───────── */

  function createState(p) {
    return { mode: 'rest', s: RAMP_LENGTH * 0.8, v: 0, start: RAMP_LENGTH * 0.8, workIn: 0, workOut: 0, heat: 0, lost: 0, done: false, slid: false };
  }

  function resetEnergy(st) {
    st.workIn = 0; st.workOut = 0; st.heat = 0; st.lost = 0; st.v = 0; st.done = false; st.slid = false;
  }

  function startPull(st) {
    st.mode = 'pull'; st.s = 0; st.start = 0; resetEnergy(st);
    return st;
  }

  function letGo(st) {
    st.mode = 'slide'; st.start = st.s; resetEnergy(st);
    return st;
  }

  /** Move the sim on by dt seconds. p = { angle, muS, mass }. */
  function step(st, p, dt) {
    if (!(dt > 0)) return st;
    const f = forces(p);
    const th = p.angle * DEG;
    const muK = kineticMu(p.muS);
    if (st.mode === 'pull') {
      if (st.s >= RAMP_LENGTH) { st.s = RAMP_LENGTH; st.v = 0; st.done = true; st.mode = 'rest'; return st; }
      const ds = Math.min(PULL_SPEED * dt, RAMP_LENGTH - st.s);
      st.s += ds; st.v = PULL_SPEED;
      st.workIn += pullForce(p) * ds;
      st.workOut += f.weight * Math.sin(th) * ds;
      st.heat += f.kinetic * ds;
      if (st.s >= RAMP_LENGTH - 1e-12) { st.s = RAMP_LENGTH; st.v = 0; st.done = true; st.mode = 'rest'; }
      return st;
    }
    if (st.mode === 'slide' || st.mode === 'rest') {
      // a resting block starts sliding by itself if you tilt the ramp past the friction angle
      if (st.v === 0 && f.holds) return st;
      if (st.mode === 'rest' && st.s <= 0) return st; // resting against the stop at the bottom
      if (st.mode === 'rest') { st.mode = 'slide'; st.start = st.s; resetEnergy(st); }
      if (st.s <= 0) { st.s = 0; st.v = 0; st.done = true; st.mode = 'rest'; return st; }
      st.slid = true;
      const a = G * (Math.sin(th) - muK * Math.cos(th));
      // semi-implicit Euler is fine for a constant force; clamp at the bottom stop.
      // a < 0 only happens if someone raises μ or lowers the ramp mid-slide: the block brakes to a stop.
      const v = Math.max(0, st.v + a * dt);
      let ds = v * dt;
      if (ds > st.s) ds = st.s;
      st.s -= ds; st.v = v;
      st.lost += f.weight * Math.sin(th) * ds;
      st.heat += f.kinetic * ds;
      if (st.s <= 0 || (st.v === 0 && a <= 0)) {
        if (st.s <= 0) st.s = 0;
        st.done = true; st.mode = 'rest'; st.vEnd = st.v; st.v = 0;
      }
      return st;
    }
    return st;
  }

  /** Kinetic energy left in the moving block (J). */
  const kinetic = (st, p) => 0.5 * p.mass * st.v * st.v;

  /** Closed-form totals for a whole trip, used by the tests and the readout's "full trip" line. */
  function pullTrip(p) {
    const th = p.angle * DEG;
    const f = forces(p);
    const workIn = pullForce(p) * RAMP_LENGTH;
    const workOut = f.weight * Math.sin(th) * RAMP_LENGTH;
    return { workIn, workOut, heat: f.kinetic * RAMP_LENGTH, efficiency: workIn > 0 ? workOut / workIn : 0 };
  }

  return {
    G, DEG, RAMP_LENGTH, PULL_SPEED, KINETIC_RATIO, SURFACES,
    kineticMu, muFromAngle, frictionAngle, forces, pullForce, rampEfficiency, screwEfficiency, selfLocks, pulley,
    createState, startPull, letGo, step, kinetic, pullTrip
  };
});
