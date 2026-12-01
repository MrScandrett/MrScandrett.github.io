/* Rescue-drone rig: pure, DOM-free model for
 * lessons/engineering/mechanical-and-civil-design/engineering-design-process-studio.html
 *
 * Students design the kit that turns a stock quadcopter into a rescue-supply drone:
 * battery, a truss that hangs under it (material + wall thickness), a release, padding
 * and/or a parachute for the pack, and the height it releases from. The same numbers are
 * worked twice:
 *   model(design, round)    the paper model: every part at its catalogue mass.
 *   test(design, round)     the flight test: the rig as built, with the fasteners, wiring
 *                           and glue the drawing left out (BUILD_OVERHEAD, wiring, bolts).
 * A design that passes on paper with no margin fails on the test stand. That is the point.
 *
 * Physics (SI units inside, grams and minutes only for display):
 *   thrust-to-weight     T/W = (motors × thrust each) / (total mass)       (both in kgf)
 *   hover power          P = (m g)^1.5 / √(2 ρ A) / η  + avionics          (momentum theory)
 *                        Forward flight at 12 m/s is treated as hover power: for small
 *                        multirotors the two are within ~10 %, and the lesson says so.
 *   mission energy       loaded legs (climb, fly out, hover to release) at the loaded power,
 *                        then the return legs at the lighter power once the pack is gone.
 *                        Headwind on the way out, tailwind home (the worst case).
 *   battery left         1 − energy used / battery energy  (lithium packs should land ≥ 25 %)
 *   drop test            the loaded rig dropped 2 m onto rock: E = (rig + pack) g h.
 *                        A truss member's strength in bending grows with wall thickness²,
 *                        its mass with thickness, so capacity = C₂ (t/2)², mass = M₂ (t/2).
 *                        Safety factor = capacity / E.
 *   free fall            v = √(2 g h),  t = √(2 h / g)
 *   parachute            opens after DEPLOY_DROP m of free fall, then falls at terminal
 *                        speed v_t = √(2 m g / (ρ C_d A)); drift = wind × time in the air.
 *                        A dense pack with no canopy barely drifts (FREE_DRIFT × wind × t).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DroneRigModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const G = 9.81;
  const RHO = 1.225;               // air density at sea level, kg/m³

  /* The stock drone everyone starts from: a 13-inch-prop quadcopter. */
  const DRONE = {
    airframe: 1500,                // g, without battery: arms, motors, props, flight controller
    motors: 4,
    thrustEach: 1700,              // g of thrust per motor at full throttle
    propDiameter: 0.33,            // m (13 in)
    efficiency: 0.55,              // figure of merit × motor × speed-controller efficiency
    avionics: 15,                  // W for the flight controller, radio and GPS
    cruise: 14,                    // m/s airspeed
    climbTime: 40,                 // s to climb out and descend home (split between the legs)
    hoverAtDrop: 60                // s hovering over the hiker to line up and release
  };
  const PROP_AREA = DRONE.motors * Math.PI * Math.pow(DRONE.propDiameter / 2, 2);

  const BATTERIES = [
    { id: 'b4000', label: '4S 4000 mAh', wh: 59.2, mass: 410, cost: 55 },
    { id: 'b6000', label: '4S 6000 mAh', wh: 88.8, mass: 600, cost: 80 },
    { id: 'b8000', label: '4S 8000 mAh', wh: 118.4, mass: 800, cost: 110 }
  ];

  /* Truss materials, at a 2 mm wall. mass2 in g, capacity2 in J of impact energy before
   * something cracks or bends for good, cost in $. Typical values for a small hobby truss. */
  const MATERIALS = [
    { id: 'carbon', label: 'Carbon-fibre tube', mass2: 170, capacity2: 34, cost: 70,
      note: 'Lightest and stiff. Expensive, and it shatters rather than bends.' },
    { id: 'aluminium', label: 'Aluminium 6061', mass2: 290, capacity2: 40, cost: 28,
      note: 'Heavier, but it bends before it breaks and costs little.' },
    { id: 'petg', label: 'Printed PETG', mass2: 230, capacity2: 20, cost: 10,
      note: 'Tough for a print and cheap. Weak along the layer lines.' },
    { id: 'pla', label: 'Printed PLA', mass2: 220, capacity2: 11, cost: 8,
      note: 'Easy to print, but brittle: it snaps on impact.' },
    { id: 'plywood', label: 'Birch plywood', mass2: 250, capacity2: 16, cost: 6,
      note: 'Cheapest. Fine until it gets wet.' }
  ];
  const THICKNESS = { min: 1, max: 3, step: 0.25 };

  const RELEASES = [
    { id: 'servo', label: 'Servo hook latch', mass: 45, cost: 15, remote: true, holdsUnpowered: true,
      reliability: 0.99, power: 2, note: 'A hobby servo swings a hook open. Holds the load mechanically.' },
    { id: 'solenoid', label: 'Solenoid pin-pull', mass: 70, cost: 18, remote: true, holdsUnpowered: true,
      reliability: 0.97, power: 0, note: 'A spring pushes a pin through the strap; a pulse of current pulls it out.' },
    { id: 'magnet', label: 'Electromagnet', mass: 110, cost: 25, remote: true, holdsUnpowered: false,
      reliability: 0.995, power: 12, note: 'Very reliable release, but it must stay powered the whole way to hold on.' },
    { id: 'burn', label: 'Burn wire', mass: 15, cost: 4, remote: true, holdsUnpowered: true,
      reliability: 0.9, power: 0, note: 'Hot nichrome cuts a nylon cord. Featherweight, but wind and rain cool the wire.' },
    { id: 'manual', label: 'Spring + manual pin', mass: 20, cost: 5, remote: false, holdsUnpowered: true,
      reliability: 0.999, power: 0, note: 'Lightest that always works, if someone is standing next to it.' }
  ];

  const PROTECTION = {
    foam: { label: 'Foam shell', mass: 90, cost: 12 },
    chute: { label: 'Parachute', mass: 70, cost: 20, cd: 1.5, area: 0.35 }
  };
  const PACK_RATING = { bare: 7, foam: 13 };   // m/s impact the pack contents survive
  const DEPLOY_DROP = 4;                        // m of free fall before a canopy is open
  const FREE_DRIFT = 0.1;                       // a dense falling pack drifts at ~10 % of the wind
  const HEIGHT = { min: 2, max: 30, step: 1 };

  /* What the drawing leaves out, added when the prototype is built. */
  const BUILD = { overhead: 0.06, bolts: 15, wiring: 25 };

  const LIMITS = { twr: 2.0, batteryLeft: 0.25, safetyFactor: 1.5, reliability: 0.95,
    clearance: 8, landing: 10, dropTestHeight: 2 };

  /* The brief grows as field reports come in. Each round keeps everything from the last. */
  const ROUNDS = [
    { id: 1, title: 'First brief', distance: 1500, wind: 2, payload: 500, budget: 170,
      report: 'A hiker with a twisted ankle is waiting on a ridge 1.5 km from the trailhead. No vehicle can reach it. Get a 500 g pack to them: water, a first-aid kit and a foil blanket.' },
    { id: 2, title: 'Field report: farther, and a radio', distance: 3000, wind: 2, payload: 650, budget: 170,
      report: 'Rangers have a better fix on the hiker: 2.5 km out, not 1.5. Their phone is dead, so the pack must also carry a 150 g handheld radio. Same budget.' },
    { id: 3, title: 'Weather: wind on the ridge', distance: 3000, wind: 6, payload: 650, budget: 190,
      report: 'The forecast changed. Wind on the ridge is 7 m/s, blowing straight at you on the way out. The rangers found another $20 for parts.' }
  ];

  const byId = (list, id) => list.find((x) => x.id === id) || null;

  function defaultDesign() {
    return { battery: 'b6000', material: 'petg', thickness: 2, release: 'servo', foam: false, chute: false, height: 8 };
  }

  function clampDesign(d) {
    const base = defaultDesign();
    const out = Object.assign({}, base, d || {});
    if (!byId(BATTERIES, out.battery)) out.battery = base.battery;
    if (!byId(MATERIALS, out.material)) out.material = base.material;
    if (!byId(RELEASES, out.release)) out.release = base.release;
    const snap = (v, r) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return null;
      return Math.min(r.max, Math.max(r.min, Math.round(n / r.step) * r.step));
    };
    out.thickness = snap(out.thickness, THICKNESS) ?? base.thickness;
    out.height = snap(out.height, HEIGHT) ?? base.height;
    out.foam = !!out.foam;
    out.chute = !!out.chute;
    return out;
  }

  function roundFor(r) {
    if (typeof r === 'object' && r) return r;
    return ROUNDS[Math.min(ROUNDS.length, Math.max(1, Number(r) || 1)) - 1];
  }

  /** Parts list. built=false is the drawing, built=true the prototype on the bench. */
  function parts(design, built) {
    const d = clampDesign(design);
    const bat = byId(BATTERIES, d.battery);
    const mat = byId(MATERIALS, d.material);
    const rel = byId(RELEASES, d.release);
    const list = [
      { id: 'battery', label: bat.label + ' battery', mass: bat.mass, cost: bat.cost, rig: false },
      { id: 'truss', label: mat.label + ' truss, ' + Number(d.thickness.toFixed(2)) + ' mm wall',
        mass: mat.mass2 * d.thickness / 2, cost: mat.cost, rig: true },
      { id: 'release', label: rel.label, mass: rel.mass, cost: rel.cost, rig: true }
    ];
    if (d.foam) list.push({ id: 'foam', label: PROTECTION.foam.label, mass: PROTECTION.foam.mass, cost: PROTECTION.foam.cost, rig: false, pack: true });
    if (d.chute) list.push({ id: 'chute', label: PROTECTION.chute.label, mass: PROTECTION.chute.mass, cost: PROTECTION.chute.cost, rig: false, pack: true });
    if (built) {
      const rigMass = list.filter((p) => p.rig).reduce((s, p) => s + p.mass, 0);
      list.push({ id: 'overhead', label: 'Glue, zip ties, trim (' + Math.round(BUILD.overhead * 100) + ' % of the rig)', mass: rigMass * BUILD.overhead, cost: 0, rig: true, hidden: true });
      list.push({ id: 'bolts', label: 'Bolts and inserts', mass: BUILD.bolts, cost: 0, rig: true, hidden: true });
      if (rel.power > 0 || rel.id === 'solenoid' || rel.id === 'burn') {
        list.push({ id: 'wiring', label: 'Release wiring and connector', mass: BUILD.wiring, cost: 0, rig: true, hidden: true });
      }
    }
    return list;
  }

  function hoverPower(massG, extraW) {
    const w = (massG / 1000) * G;
    return Math.pow(w, 1.5) / Math.sqrt(2 * RHO * PROP_AREA) / DRONE.efficiency + DRONE.avionics + (extraW || 0);
  }

  function freeFall(h) {
    return { speed: Math.sqrt(2 * G * h), time: Math.sqrt(2 * h / G) };
  }

  function terminalSpeed(massG) {
    const m = massG / 1000;
    return Math.sqrt((2 * m * G) / (RHO * PROTECTION.chute.cd * PROTECTION.chute.area));
  }

  /** How the pack falls from height h (m) with the given mass (g) in wind (m/s). */
  function packFall(h, packMassG, chute, wind) {
    if (!chute || h <= DEPLOY_DROP) {
      const f = freeFall(h);
      return { speed: f.speed, time: f.time, drift: FREE_DRIFT * wind * f.time, opened: false };
    }
    const pre = freeFall(DEPLOY_DROP);
    const vt = terminalSpeed(packMassG);
    const time = pre.time + (h - DEPLOY_DROP) / vt;
    return { speed: vt, time, drift: wind * time, opened: true, terminal: vt };
  }

  /** Every number the checks need. built=false: paper model; true: as built. */
  function evaluate(design, round, built) {
    const d = clampDesign(design);
    const r = roundFor(round);
    const bat = byId(BATTERIES, d.battery);
    const mat = byId(MATERIALS, d.material);
    const rel = byId(RELEASES, d.release);
    const list = parts(d, built);
    const rigMass = list.filter((p) => p.rig).reduce((s, p) => s + p.mass, 0);
    const packExtras = list.filter((p) => p.pack).reduce((s, p) => s + p.mass, 0);
    const packMass = r.payload + packExtras;
    const loaded = DRONE.airframe + bat.mass + rigMass + packMass;
    const empty = loaded - packMass;
    const cost = list.reduce((s, p) => s + p.cost, 0);

    const thrust = DRONE.motors * DRONE.thrustEach;
    const twr = thrust / loaded;

    const pLoaded = hoverPower(loaded, rel.power);
    const pEmpty = hoverPower(empty, 0);
    const outTime = r.distance / Math.max(1, DRONE.cruise - r.wind);
    const backTime = r.distance / (DRONE.cruise + r.wind);
    const loadedTime = DRONE.climbTime / 2 + outTime + DRONE.hoverAtDrop;
    const emptyTime = backTime + DRONE.climbTime / 2;
    const energyJ = pLoaded * loadedTime + pEmpty * emptyTime;
    const batteryJ = bat.wh * 3600;
    const batteryLeft = 1 - energyJ / batteryJ;

    const dropEnergy = ((rigMass + packMass) / 1000) * G * LIMITS.dropTestHeight;
    const capacity = mat.capacity2 * Math.pow(d.thickness / 2, 2);
    const safetyFactor = capacity / dropEnergy;

    const fall = packFall(d.height, packMass, d.chute, r.wind);
    const packRating = d.foam ? PACK_RATING.foam : PACK_RATING.bare;

    return {
      design: d, round: r, built: !!built, parts: list,
      mass: { rig: rigMass, pack: packMass, loaded, empty, battery: bat.mass },
      cost, thrust, twr,
      power: { loaded: pLoaded, empty: pEmpty },
      time: { out: outTime, back: backTime, loaded: loadedTime, empty: emptyTime, total: loadedTime + emptyTime },
      energy: { used: energyJ, battery: batteryJ }, batteryLeft,
      drop: { energy: dropEnergy, capacity, safetyFactor },
      fall, packRating, release: rel, material: mat, battery: bat
    };
  }

  /** The brief as checks. value/limit are display numbers; margin > 0 means passing with room. */
  function checks(ev) {
    const r = ev.round;
    const rel = ev.release;
    const list = [
      { id: 'twr', label: 'Thrust-to-weight', need: '≥ ' + LIMITS.twr.toFixed(1),
        value: ev.twr, shown: ev.twr.toFixed(2), pass: ev.twr >= LIMITS.twr, margin: ev.twr / LIMITS.twr - 1,
        why: 'Below 2:1 the drone has too little spare thrust to hold its position in a gust.' },
      { id: 'battery', label: 'Battery left on landing', need: '≥ ' + Math.round(LIMITS.batteryLeft * 100) + ' %',
        value: ev.batteryLeft, shown: Math.round(ev.batteryLeft * 100) + ' %', pass: ev.batteryLeft >= LIMITS.batteryLeft,
        margin: ev.batteryLeft - LIMITS.batteryLeft,
        why: 'Draining a lithium pack below a quarter risks a voltage sag and a fall out of the sky on the way home.' },
      { id: 'drop', label: '2 m drop test, safety factor', need: '≥ ' + LIMITS.safetyFactor.toFixed(1),
        value: ev.drop.safetyFactor, shown: ev.drop.safetyFactor.toFixed(2), pass: ev.drop.safetyFactor >= LIMITS.safetyFactor,
        margin: ev.drop.safetyFactor / LIMITS.safetyFactor - 1,
        why: 'The loaded rig must survive a hard landing on rock with half again the strength it strictly needs.' },
      { id: 'remote', label: 'Releases by radio', need: 'yes', value: rel.remote, shown: rel.remote ? 'yes' : 'no',
        pass: rel.remote, margin: rel.remote ? 1 : -1,
        why: 'The drone never lands near the hiker, so nobody is there to pull a pin.' },
      { id: 'failsafe', label: 'Holds the pack if power fails', need: 'yes', value: rel.holdsUnpowered,
        shown: rel.holdsUnpowered ? 'yes' : 'no', pass: rel.holdsUnpowered, margin: rel.holdsUnpowered ? 1 : -1,
        why: 'A pack that drops when a wire comes loose could land on a trail, a road or a person.' },
      { id: 'reliability', label: 'Release reliability', need: '≥ ' + Math.round(LIMITS.reliability * 100) + ' %',
        value: rel.reliability, shown: (rel.reliability * 100).toFixed(1).replace(/\.0$/, '') + ' %',
        pass: rel.reliability >= LIMITS.reliability, margin: (1 - LIMITS.reliability) / Math.max(1e-6, 1 - rel.reliability) - 1,
        why: 'One failed release means another full flight while the hiker waits.' },
      { id: 'clearance', label: 'Release height', need: '≥ ' + LIMITS.clearance + ' m',
        value: ev.design.height, shown: ev.design.height + ' m', pass: ev.design.height >= LIMITS.clearance,
        margin: ev.design.height / LIMITS.clearance - 1,
        why: 'Lower than this, rotor wash blasts grit at the hiker and the props come close to rocks and trees.' },
      { id: 'impact', label: 'Pack lands at', need: '≤ ' + ev.packRating + ' m/s',
        value: ev.fall.speed, shown: ev.fall.speed.toFixed(1) + ' m/s', pass: ev.fall.speed <= ev.packRating,
        margin: 1 - ev.fall.speed / ev.packRating,
        why: 'Faster than this and the radio or the water bottle breaks. Foam raises the limit; a parachute lowers the speed.' },
      { id: 'landing', label: 'Lands from the hiker', need: '≤ ' + LIMITS.landing + ' m',
        value: ev.fall.drift, shown: ev.fall.drift.toFixed(1) + ' m', pass: ev.fall.drift <= LIMITS.landing,
        margin: 1 - ev.fall.drift / LIMITS.landing,
        why: 'Wind carries anything that falls slowly. A hiker with a twisted ankle cannot walk far to fetch it.' },
      { id: 'budget', label: 'Cost', need: '≤ $' + r.budget, value: ev.cost, shown: '$' + Math.round(ev.cost),
        pass: ev.cost <= r.budget, margin: 1 - ev.cost / r.budget,
        why: 'The rangers bought the drone. This is all they have for the kit that goes on it.' }
    ];
    return list;
  }

  function model(design, round) {
    const ev = evaluate(design, round, false);
    const c = checks(ev);
    return Object.assign(ev, { checks: c, pass: c.every((x) => x.pass) });
  }

  function test(design, round) {
    const ev = evaluate(design, round, true);
    const c = checks(ev);
    return Object.assign(ev, { checks: c, pass: c.every((x) => x.pass) });
  }

  /** Every design in the catalogue (heights every 1 m). For tests and the teacher note. */
  function* allDesigns() {
    for (const b of BATTERIES) for (const m of MATERIALS) for (const rel of RELEASES)
      for (let t = THICKNESS.min; t <= THICKNESS.max + 1e-9; t += THICKNESS.step)
        for (const foam of [false, true]) for (const chute of [false, true])
          for (let h = HEIGHT.min; h <= HEIGHT.max; h += HEIGHT.step)
            yield { battery: b.id, material: m.id, thickness: t, release: rel.id, foam, chute, height: h };
  }

  /* ---- Decision matrix: score saved prototypes 1–5 on each criterion, weight, total. ---- */
  const CRITERIA = [
    { id: 'cost', label: 'Low cost', better: 'low', get: (t) => t.cost },
    { id: 'mass', label: 'Light rig', better: 'low', get: (t) => t.mass.rig + t.mass.pack - t.round.payload },
    { id: 'reserve', label: 'Battery reserve', better: 'high', get: (t) => t.batteryLeft },
    { id: 'strength', label: 'Drop strength', better: 'high', get: (t) => t.drop.safetyFactor },
    { id: 'accuracy', label: 'Lands close', better: 'low', get: (t) => t.fall.drift }
  ];

  /** Scores each tested design 1 (worst of the set) to 5 (best of the set) per criterion. */
  function decisionMatrix(tested, weights) {
    const rows = tested.map(() => ({ scores: {}, total: 0 }));
    for (const c of CRITERIA) {
      const vals = tested.map((t) => c.get(t));
      const lo = Math.min(...vals);
      const hi = Math.max(...vals);
      tested.forEach((t, i) => {
        let s = 3;
        if (hi - lo > 1e-9) {
          const f = (vals[i] - lo) / (hi - lo);
          s = 1 + 4 * (c.better === 'high' ? f : 1 - f);
        }
        rows[i].scores[c.id] = Math.round(s * 10) / 10;
      });
    }
    const w = weights || {};
    const wSum = CRITERIA.reduce((s, c) => s + (Number(w[c.id]) || 0), 0);
    rows.forEach((row) => {
      row.total = wSum > 0
        ? CRITERIA.reduce((s, c) => s + row.scores[c.id] * (Number(w[c.id]) || 0), 0) / wSum
        : 0;
    });
    return rows;
  }

  return {
    G, RHO, DRONE, PROP_AREA, BATTERIES, MATERIALS, THICKNESS, RELEASES, PROTECTION, PACK_RATING,
    DEPLOY_DROP, FREE_DRIFT, HEIGHT, BUILD, LIMITS, ROUNDS, CRITERIA,
    defaultDesign, clampDesign, roundFor, parts, hoverPower, freeFall, terminalSpeed, packFall,
    evaluate, checks, model, test, allDesigns, decisionMatrix
  };
});
