import { normalizeSymbolKey } from "./symbols.mjs";
import { fmtNum } from "./format.mjs";
import { reLine, stokesState, makeStokesTokens } from "./stokes.mjs";
import { registerFormulas } from "./definitions.mjs";
import { plainItalics } from "./tokens.mjs";
import { sliderTitle } from "./calculator.mjs";

function dragLine(s) {
  return 'F_d = ' + (6 * Math.PI * s.eta * (s.r * 1e-3) * s.v * 1000).toFixed(2) + ' mN';
}

// Relative to the starting set-up (m1 = m2 = 2, r = 1.5).
function gravLine(s) {
  return 'F = ' + (((s.m1 * s.m2) / (s.r * s.r)) / (4 / 2.25)).toFixed(2) + ' × the starting force';
}

function snellLine(s) {
  var sin2 = (s.n1 * Math.sin(s.deg * Math.PI / 180)) / s.n2;
  return sin2 > 1
    ? 'All the light reflects back (total internal reflection)'
    : 'θ_2 = ' + (Math.asin(sin2) * 180 / Math.PI).toFixed(1) + '°';
}

var DRAG_FORCE = { symbol: 'F_d', title: 'Drag force', role: 'The result', colorRole: 'lhs', meaning: 'The force of the fluid holding the sphere back, in newtons. It always points against the motion.', equationRole: 'It grows in step with η, r and v: double any one of them and the drag doubles.', visualType: 'stokes-drag', caption: 'Slow, smooth flow slides around the sphere and leaves no wake.' };

var FORMULA_CATALOG = {
  'stokes-vt': {
    id: 'stokes-vt',
    title: "Stokes' Law Terminal Velocity",
    summary: 'Balances gravity, Archimedes buoyancy, and creeping-flow drag for a sphere moving through a viscous fluid.',
    defaultToken: 'r^2',
    initSim: stokesState,
    tokens: makeStokesTokens('vt')
  },
  'stokes-eta': {
    id: 'stokes-eta',
    title: 'Falling-Sphere Viscometry (Rearranged)',
    summary: 'Solves dynamic viscosity η directly from the sphere size, densities, and timed terminal velocity vₜ.',
    defaultToken: 'v_t',
    initSim: stokesState,
    tokens: makeStokesTokens('eta')
  },
  'stokes-drag': {
    id: 'stokes-drag',
    title: "Stokes' drag law",
    summary: 'The drag force on a small sphere moving slowly through a thick fluid.',
    defaultToken: 'η',
    roleLabels: { drive: 'Raises the drag' },
    initSim: function () { return { r: 2.0, eta: 1.4, v: 0.05 }; },
    tokens: {
      F_d: DRAG_FORCE,
      F: DRAG_FORCE,
      '=': { symbol: '=', title: 'Equals', role: 'Balance', colorRole: 'op', meaning: 'Says the drag force is exactly the size given by the right-hand side.', equationRole: 'This only holds for slow, smooth flow, when the Reynolds number is well below 1.', visualType: 'stokes-drag', caption: 'Slow, smooth flow slides around the sphere and leaves no wake.' },
      '6': { symbol: '6', title: 'The 6 in 6π', role: 'Fixed number', colorRole: 'const', meaning: 'A plain number that comes out of the maths for flow around a sphere.', equationRole: 'It is 2 + 4. Pressure on the front and back gives 2π, and fluid rubbing along the surface gives 4π, so two thirds of the drag is rubbing.', visualType: 'stokes-drag', caption: 'Pressure (2π) plus surface rubbing (4π) makes 6π.' },
      π: { symbol: 'π', title: 'Pi', role: 'Fixed number', colorRole: 'const', meaning: 'About 3.14159: the distance around a circle divided by the distance across it.', equationRole: 'It appears because the sphere is round. Adding up the pull of the fluid over a round surface always brings in π.', visualType: 'stokes-drag', caption: 'Round shapes bring π into the answer.' },
      η: { symbol: 'η', title: 'Viscosity', role: 'Raises the drag', colorRole: 'drive', meaning: 'How thick or “sticky” the fluid is, in pascal-seconds. Water is about 0.001 and honey about 10 Pa·s.', equationRole: 'Double the viscosity and the drag doubles at the same speed.', visualType: 'stokes-viscosity', caption: 'Thicker fluid drags harder on the sphere.', whatIf: { param: 'eta', label: 'Change the viscosity η', min: 0.05, max: 12.0, step: 0.05, format: function (v) { return v.toFixed(2) + ' Pa·s'; }, summary: dragLine } },
      r: { symbol: 'r', title: 'Sphere radius', role: 'Size of the sphere', colorRole: 'geo', meaning: 'The distance from the centre of the sphere to its surface, in metres.', equationRole: 'Double the radius and the drag doubles. The surface grows with r², but the fluid shears more gently around a bigger sphere, and together that leaves just r.', visualType: 'stokes-radius', caption: 'A bigger sphere pushes more fluid aside.', whatIf: { param: 'r', label: 'Change the sphere radius r', min: 0.5, max: 6.0, step: 0.1, format: function (v) { return v.toFixed(1) + ' mm'; }, summary: dragLine } },
      v: { symbol: 'v', title: 'Speed', role: 'Raises the drag', colorRole: 'drive', meaning: 'How fast the sphere moves through the fluid, in metres per second.', equationRole: 'Double the speed and the drag doubles. Fast drag, like air on a car, is different: it grows with v², so doubling the speed makes it four times as big.', visualType: 'stokes-drag', caption: 'Faster motion means more drag, in direct proportion.', whatIf: { param: 'v', label: 'Change the speed v', min: 0.01, max: 0.5, step: 0.01, format: function (val) { return val.toFixed(2) + ' m/s'; }, summary: dragLine } }
    }
  },
  'navier-stokes': {
    id: 'navier-stokes',
    title: 'Navier–Stokes equation',
    summary: 'Newton’s second law (F = ma) for a small parcel of fluid. The left side is its mass times its acceleration. The right side adds up the forces on it: pressure, viscosity and outside forces.',
    defaultToken: 'μ',
    roleLabels: { lhs: 'Mass × acceleration', geo: 'Velocity of the flow', drive: 'Pressure push', resist: 'Viscous friction', const: 'Outside forces' },
    initSim: function () { return { rho: 998, v: 0.8, L: 0.04, mu: 0.05 }; },
    tokens: {
      ρ: { symbol: 'ρ', title: 'Density', role: 'Mass of the fluid', colorRole: 'lhs', meaning: 'How much mass is in each cubic metre of the fluid. It plays the part of m in F = ma.', equationRole: 'It multiplies the whole acceleration bracket. A denser fluid is harder to speed up, slow down or turn.', visualType: 'fluid-ns-3d', caption: 'Each parcel of fluid carries momentum in proportion to its density.', whatIf: { param: 'rho', label: 'Change the density ρ', min: 400, max: 2000, step: 20, format: function (v) { return Math.round(v) + ' kg/m³'; }, summary: reLine } },
      '∂v': { symbol: '∂v', title: 'Change in velocity', role: 'Acceleration', colorRole: 'lhs', meaning: 'A small change in the velocity of the fluid at one fixed spot.', equationRole: 'Divided by ∂t, it gives how quickly the flow at that spot is speeding up or slowing down. In a steady flow it is zero.', visualType: 'fluid-ns-3d', caption: 'Watch one spot: is the flow there changing?' },
      '∂u': { symbol: '∂u', title: 'Change in velocity', role: 'Acceleration', colorRole: 'lhs', meaning: 'A small change in fluid velocity u at one fixed spot, in m/s.', equationRole: 'Divided by ∂t, it gives how quickly flow at that pixel or cell speeds up or slows down.' },
      u: { symbol: 'u', title: 'Flow velocity', role: 'Speed and direction of the flow', colorRole: 'geo', meaning: 'Fluid speed and direction at each point in the grid, in m/s.', equationRole: 'Carries itself forward in u·∇u to create swirls and eddies.' },
      '∂t': { symbol: '∂t', title: 'Change in time', role: 'Acceleration', colorRole: 'lhs', meaning: 'A tiny step forward in time.', equationRole: 'It divides the change in velocity, so ∂v/∂t is a rate: velocity change per second at one spot.', visualType: 'fluid-ns-3d', caption: 'Watch one spot: is the flow there changing?' },
      v: { symbol: 'v', title: 'Velocity', role: 'Speed and direction of the flow', colorRole: 'geo', meaning: 'How fast the fluid is moving, and in which direction, at every point. It is measured in metres per second.', equationRole: 'It appears in nearly every term. In v · ∇v it multiplies its own rate of change, which is what makes the equation so hard to solve and makes turbulence possible.', visualType: 'fluid-ns-3d', caption: 'Slow flow moves in smooth layers. Fast flow breaks into eddies.', whatIf: { param: 'v', label: 'Change the flow speed v', min: 0.1, max: 4.0, step: 0.1, format: function (v) { return v.toFixed(1) + ' m/s'; }, summary: reLine } },
      '∇v': { symbol: '∇v', title: 'Velocity gradient', role: 'How the flow differs from place to place', colorRole: 'geo', meaning: 'How much the velocity differs between neighbouring points.', equationRole: 'With v it makes v · ∇v: the acceleration a parcel feels just by moving to a place where the flow is different, like water speeding up in a narrowing pipe.', visualType: 'fluid-ns-3d', caption: 'The flow changes fastest near the walls and around bends.' },
      '∇p': { symbol: '∇p', title: 'Pressure gradient', role: 'Pressure push', colorRole: 'drive', meaning: 'How quickly pressure changes from place to place, in pascals per metre.', equationRole: 'The minus sign in front means fluid is pushed from high pressure toward low pressure.', visualType: 'fluid-ns-3d', caption: 'Higher pressure upstream pushes the fluid along the pipe.' },
      μ: { symbol: 'μ', title: 'Viscosity', role: 'Viscous friction', colorRole: 'resist', meaning: 'How thick or “sticky” the fluid is, in pascal-seconds. It measures friction inside the fluid.', equationRole: 'It sets the size of the friction term μ∇²v. High viscosity smooths the flow and keeps it in layers. Low viscosity lets it break into turbulence.', visualType: 'fluid-ns-3d', caption: 'Viscosity evens out the difference between the fast middle and the slow edges.', whatIf: { param: 'mu', label: 'Change the viscosity μ', min: 0.002, max: 0.5, step: 0.005, format: function (v) { return v.toFixed(3) + ' Pa·s'; }, summary: reLine } },
      '∇^2v': { symbol: '∇²v', title: 'Laplacian of velocity', role: 'Viscous friction', colorRole: 'resist', meaning: 'Compares the velocity at a point with the average of its neighbours.', equationRole: 'Where a parcel moves faster or slower than its neighbours, friction pulls it back toward their average. This is how viscosity smooths a flow.', visualType: 'fluid-ns-3d', caption: 'This term measures how sharply the speed profile across the pipe curves.' },
      f: { symbol: 'f', title: 'Outside forces', role: 'Outside forces', colorRole: 'const', meaning: 'Forces that act on the whole body of the fluid from outside, such as gravity.', equationRole: 'It is added to the pressure and friction terms to give the total force on the parcel.', visualType: 'fluid-ns-3d', caption: 'Gravity pulls on every bit of the fluid equally.' }
    }
  },
  'reynolds-number': {
    id: 'reynolds-number',
    title: 'Reynolds number',
    summary: 'One number that predicts whether a flow stays smooth (below about 2300 in a pipe) or turns turbulent (above about 4000).',
    defaultToken: 'Re',
    roleLabels: { lhs: 'The result', drive: 'Raises Re', resist: 'Lowers Re', geo: 'Size of the flow' },
    initSim: function () { return { rho: 998, v: 0.5, L: 0.04, mu: 0.001 }; },
    tokens: {
      Re: { symbol: 'Re', title: 'Reynolds number', role: 'The result', colorRole: 'lhs', meaning: 'A number with no units. It compares how strongly a fluid keeps moving (inertia) with how strongly friction slows it (viscosity).', equationRole: 'Low Re: friction wins and the flow is smooth. High Re: inertia wins and the flow breaks into eddies.', visualType: 'fluid-ns-3d', caption: 'The same number works for pipes, swimming fish and aircraft wings.' },
      ρ: { symbol: 'ρ', title: 'Density', role: 'Raises Re', colorRole: 'drive', meaning: 'How much mass is in each cubic metre of the fluid.', equationRole: 'It is on top. A denser fluid carries more momentum, so it is harder for friction to calm it.', visualType: 'fluid-ns-3d', caption: 'Denser fluid, more momentum, higher Re.', whatIf: { param: 'rho', label: 'Change the density ρ', min: 1.2, max: 1500, step: 20, format: function (v) { return Math.round(v) + ' kg/m³'; }, summary: reLine } },
      v: { symbol: 'v', title: 'Flow speed', role: 'Raises Re', colorRole: 'drive', meaning: 'The average speed of the fluid, in metres per second.', equationRole: 'It is on top. Speed the flow up enough and it tips from smooth to turbulent.', visualType: 'fluid-ns-3d', caption: 'Speeding up the flow turns smooth layers into swirling eddies.', whatIf: { param: 'v', label: 'Change the flow speed v', min: 0.01, max: 2.5, step: 0.02, format: function (v) { return v.toFixed(2) + ' m/s'; }, summary: reLine } },
      L: { symbol: 'L', title: 'Length scale', role: 'Size of the flow', colorRole: 'geo', meaning: 'A typical size for the flow, in metres: the width of the pipe, or of the object the fluid moves around.', equationRole: 'It is on top. Flow in a hair-thin tube stays smooth even when it is fast, while a wide river is turbulent even when it is slow.', visualType: 'fluid-ns-3d', caption: 'A bigger space gives eddies room to grow.', whatIf: { param: 'L', label: 'Change the length L', min: 0.002, max: 0.25, step: 0.004, format: function (v) { return (v * 1000).toFixed(0) + ' mm'; }, summary: reLine } },
      μ: { symbol: 'μ', title: 'Viscosity', role: 'Lowers Re', colorRole: 'resist', meaning: 'How thick or “sticky” the fluid is, in pascal-seconds.', equationRole: 'It is on the bottom. A thick fluid such as syrup damps out eddies and keeps Re low.', visualType: 'fluid-ns-3d', caption: 'Friction inside the fluid stops eddies from forming.', whatIf: { param: 'mu', label: 'Change the viscosity μ', min: 0.001, max: 0.5, step: 0.005, format: function (v) { return v.toFixed(3) + ' Pa·s'; }, summary: reLine } }
    }
  },
  'gravitation': {
    id: 'gravitation',
    title: "Newton's law of gravitation",
    summary: 'Any two masses pull on each other. The pull grows with both masses and falls off with the square of the distance between them.',
    defaultToken: 'r^2',
    roleLabels: { drive: 'Raises the force', resist: 'Lowers the force' },
    initSim: function () { return { m1: 2, m2: 2, r: 1.5 }; },
    tokens: {
      F: { symbol: 'F', title: 'Gravitational force', role: 'The result', colorRole: 'lhs', meaning: 'The pull between the two masses, in newtons. Each one pulls on the other equally, along the line between their centres.', equationRole: 'Bigger masses on top make it stronger. A bigger distance on the bottom makes it weaker.', visualType: 'inverse-square-3d', caption: 'Both masses feel the same size of pull, toward each other.' },
      G: { symbol: 'G', title: 'Gravitational constant', role: 'Fixed number', colorRole: 'const', meaning: 'A fixed number, 6.674 × 10⁻¹¹ N·m²/kg², the same everywhere in the universe.', equationRole: 'It is tiny, which is why you only notice gravity when at least one of the masses is as big as a planet.', visualType: 'inverse-square-3d', caption: 'G sets how strong gravity is everywhere.' },
      m_1: { symbol: 'm_1', title: 'First mass', role: 'Raises the force', colorRole: 'drive', meaning: 'The mass of the first object, in kilograms.', equationRole: 'Double this mass and the force doubles.', visualType: 'inverse-square-3d', caption: 'More mass, more pull.', whatIf: { param: 'm1', label: 'Change the first mass m_1', min: 1, max: 8, step: 0.5, format: function (v) { return (v / 2).toFixed(2) + ' × the start'; }, summary: gravLine } },
      m_2: { symbol: 'm_2', title: 'Second mass', role: 'Raises the force', colorRole: 'drive', meaning: 'The mass of the second object, in kilograms.', equationRole: 'Double this mass and the force doubles.', visualType: 'inverse-square-3d', caption: 'More mass, more pull.', whatIf: { param: 'm2', label: 'Change the second mass m_2', min: 1, max: 8, step: 0.5, format: function (v) { return (v / 2).toFixed(2) + ' × the start'; }, summary: gravLine } },
      'r^2': { symbol: 'r²', title: 'Distance squared', role: 'Lowers the force', colorRole: 'resist', meaning: 'The distance between the centres of the two masses, multiplied by itself.', equationRole: 'Gravity spreads out over a sphere whose area grows with r². Move twice as far away and the pull drops to a quarter.', visualType: 'inverse-square-3d', caption: 'At twice the distance, the same pull is spread over a sphere four times as big.', whatIf: { param: 'r', label: 'Change the distance r', min: 0.7, max: 4.0, step: 0.1, format: function (v) { return (v / 1.5).toFixed(2) + ' × the start'; }, summary: gravLine } }
    }
  },
  'snells-law': {
    id: 'snells-law',
    title: "Snell's law of refraction",
    summary: 'Light bends when it crosses from one material into another. This law links the two angles to how much each material slows light.',
    defaultToken: 'n_2',
    roleLabels: { drive: 'First material', geo: 'Angle in', resist: 'Second material', lhs: 'Angle out' },
    initSim: function () { return { n1: 1.0, n2: 1.5, deg: 38 }; },
    tokens: {
      n_1: { symbol: 'n_1', title: 'Index of the first material', role: 'First material', colorRole: 'drive', meaning: 'How much the first material slows light. Air is about 1.00 and water 1.33.', equationRole: 'If the first material slows light more than the second, the ray bends away from the normal as it leaves, and at a steep enough angle it cannot get out at all.', visualType: 'wave-optics-3d', caption: 'Light travels at c / n_1 before it reaches the boundary.', whatIf: { param: 'n1', label: 'Change the first index n_1', min: 1.0, max: 2.0, step: 0.05, format: function (v) { return v.toFixed(2); }, summary: snellLine } },
      sin: { symbol: 'sin', title: 'Sine', role: 'Function', colorRole: 'op', meaning: 'A function that turns an angle into a number: 0 for 0°, rising to 1 for 90°.', equationRole: 'Snell’s law compares the sines of the angles, not the angles themselves, so doubling one angle does not double the other.', visualType: 'wave-optics-3d', caption: 'Angles are measured from the dashed normal line.' },
      θ_1: { symbol: 'θ_1', title: 'Angle of incidence', role: 'Angle in', colorRole: 'geo', meaning: 'The angle between the incoming ray and the normal, a line at right angles to the surface. It is not measured from the surface itself.', equationRole: 'A bigger angle in gives a bigger angle out. Going from a slower material into a faster one, a big enough angle makes all the light reflect back (total internal reflection).', visualType: 'wave-optics-3d', caption: 'Angles are measured from the dashed normal line.', whatIf: { param: 'deg', label: 'Change the angle θ_1', min: 5, max: 80, step: 1, format: function (v) { return v + '°'; }, summary: snellLine } },
      n_2: { symbol: 'n_2', title: 'Index of the second material', role: 'Second material', colorRole: 'resist', meaning: 'How much the second material slows light. Glass is about 1.52 and diamond 2.42.', equationRole: 'The more the second material slows light, the more the ray bends toward the normal.', visualType: 'wave-optics-3d', caption: 'A higher n_2 pulls the ray closer to the normal.', whatIf: { param: 'n2', label: 'Change the second index n_2', min: 1.0, max: 2.4, step: 0.05, format: function (v) { return v.toFixed(2); }, summary: snellLine } },
      θ_2: { symbol: 'θ_2', title: 'Angle of refraction', role: 'Angle out', colorRole: 'lhs', meaning: 'The angle between the bent ray and the normal, inside the second material.', equationRole: 'You find it from sin θ_2 = (n_1 / n_2) × sin θ_1.', visualType: 'wave-optics-3d', caption: 'The direction of the ray inside the second material.' }
    }
  }
};

/* ------------------------------------------------------------------------
   Physics pack: hand-written explanations for the formulas lessons use most.
   Each entry has real numbers behind it: f(state) works the formula out, the
   sliders change one quantity in its own units, and the graph is that same
   calculation drawn for every slider value.
   Token fields: t title, c colour role, is "What it is", does "What it does
   in the formula", s [state key, min, max, step, unit], role (optional).
   ------------------------------------------------------------------------ */
var PHYSICS_MATCH = {};
function physics(def) {
  // Entries without a named output (y) still need a readable key: "Raises the result".
  if (!def.y) def.y = 'the result';
  var tokens = {};
  var vars = [], seenParam = {};
  Object.keys(def.tokens).forEach(function (key) {
    var t = def.tokens[key];
    var bare = key.replace(/\^[0-9]$/, '');
    var meta = {
      symbol: t.sym || key.replace(/\^2$/, '²').replace(/\^3$/, '³'),
      title: t.t,
      role: t.role || (t.c === 'lhs' ? 'The result' : t.c === 'drive' ? 'Raises ' + def.y : t.c === 'resist' ? 'Lowers ' + def.y : t.c === 'const' ? 'Fixed number' : t.c === 'op' ? 'Function' : 'Part of the formula'),
      colorRole: t.c,
      meaning: t.is,
      equationRole: t.does,
      visualType: 'none',
      caption: ''
    };
    if (t.s && def.f) {
      var unit = t.s[4] || '';
      meta.visualType = 'role-calc';
      meta.calcParam = t.s[0];
      if (!seenParam[t.s[0]]) {
        seenParam[t.s[0]] = 1;
        vars.push({ param: t.s[0], sym: t.x || bare, title: sliderTitle(t.t), min: t.s[1], max: t.s[2], step: t.s[3], unit: unit, nudge: t.nudge || 0 });
      }
      meta.caption = 'The graph is this formula worked out for every slider value, with the other quantities held still.';
      meta.plot = { param: t.s[0], min: t.s[1], max: t.s[2], f: def.f, x: t.x || bare, xu: unit, y: def.out[0], yu: def.out[1] };
      meta.whatIf = {
        param: t.s[0], label: 'Change ' + (t.x || bare), min: t.s[1], max: t.s[2], step: t.s[3],
        format: function (v) { return fmtNum(v) + (unit ? ' ' + unit : ''); },
        summary: def.line
      };
    }
    tokens[key] = meta;
  });
  FORMULA_CATALOG[def.id] = {
    id: def.id,
    title: def.title,
    summary: def.summary || '',
    defaultToken: def.first,
    roleLabels: def.labels || { drive: 'Raises ' + def.y, resist: 'Lowers ' + def.y },
    initSim: function () { var o = {}; Object.keys(def.init || {}).forEach(function (k) { o[k] = def.init[k]; }); return o; },
    // The lab model: every adjustable quantity, the formula as a function, and its pictures.
    calc: def.f && vars.length ? { vars: vars, f: def.f, out: def.out, line: def.line, scenes: def.scenes || [] } : null,
    tokens: tokens
  };
  (def.match || []).forEach(function (m) {
    PHYSICS_MATCH[m] = def.id;
    var normM = matchPhysicsKey(m);
    if (normM) PHYSICS_MATCH[normM] = def.id;
  });
}
function matchPhysicsKey(norm) {
  var clean = plainItalics(String(norm || '')).replace(/^[A-Za-z][A-Za-z ]{0,28}:\s*/, '');
  return normalizeSymbolKey(clean).replace(/[·⋅×\*\s]/g, '').replace(/[÷⁄]/g, '/').replace(/-/g, '−');
}

function matchPhysics(norm) {
  return PHYSICS_MATCH[matchPhysicsKey(norm)] || null;
}


registerFormulas({ physics, FORMULA_CATALOG, PHYSICS_MATCH });

export { FORMULA_CATALOG, physics, matchPhysics };
