function flowRegime(re) {
  return re > 4000 ? 'turbulent' : re > 2300 ? 'in between' : 'smooth (laminar)';
}

function reLine(s) {
  var re = (s.rho * s.v * s.L) / s.mu;
  return 'Re = ' + Math.round(re) + ', flow is ' + flowRegime(re);
}

function formatSpeed(v) {
  var av = Math.abs(v);
  var sign = v < 0 ? '-' : '';
  if (av === 0) return '0.00 m/s';
  if (av < 0.001) return sign + (av * 1000).toFixed(3) + ' mm/s';
  if (av < 0.1) return sign + (av * 100).toFixed(2) + ' cm/s';
  return sign + av.toFixed(3) + ' m/s';
}

function computeStokes(st) {
  var rM = st.r * 1e-3;
  var dRho = st.rhoS - st.rhoF;
  var vt = (2 * rM * rM * dRho * st.g) / (9 * st.eta);
  var vol = (4 / 3) * Math.PI * Math.pow(rM, 3);
  var weightN = vol * st.rhoS * st.g;
  var buoyN = vol * st.rhoF * st.g;
  var dragN = 6 * Math.PI * st.eta * rM * Math.abs(vt);
  return {
    vt: vt,
    dRho: dRho,
    weightN: weightN,
    buoyN: buoyN,
    dragN: dragN,
    rM: rM,
    reynolds: (st.rhoF * Math.abs(vt) * (2 * rM)) / Math.max(st.eta, 1e-6)
  };
}

function stokesState() {
  return { r: 2.0, rhoS: 2500, rhoF: 1260, g: 9.81, eta: 1.4 };
}

function makeStokesTokens(mode) {
  var isEta = mode === 'eta';
  var calcLine = function (st) {
    var res = computeStokes(st);
    var line = isEta
      ? 'With η = ' + st.eta.toFixed(2) + ' Pa·s, v_t = ' + formatSpeed(res.vt)
      : 'v_t = ' + formatSpeed(res.vt);
    if (res.dRho < 0) line += ' (negative, so the sphere rises)';
    if (res.reynolds > 1) line += '. Re = ' + res.reynolds.toFixed(1) + ' is above 1, so Stokes’ law is only a rough guide here';
    return line;
  };
  var twoNinths = 'Where 2/9 comes from: the sphere-volume factor 4/3 divided by the drag factor 6.';

  return {
    v_t: {
      symbol: 'v_t',
      title: 'Terminal velocity',
      role: isEta ? 'What you measure' : 'The result',
      colorRole: isEta ? 'resist' : 'lhs',
      meaning: 'The steady speed the sphere settles into. At that speed, buoyancy plus drag pushing up exactly cancel its weight, so it stops speeding up.',
      equationRole: isEta
        ? 'You time the fall to get v_t. It sits on the bottom of the fraction, so a slower fall means a thicker fluid: half the speed, twice the viscosity.'
        : 'This is what the formula works out. It grows with r², with the density difference and with g, and it shrinks as the fluid gets thicker (larger η).',
      visualType: 'stokes-equilibrium',
      caption: 'Weight pulls down. Buoyancy and drag push up. When the arrows balance, the speed stays constant.',
      whatIf: {
        param: 'r',
        label: 'Change the sphere radius r',
        min: 0.5,
        max: 5.0,
        step: 0.1,
        format: function (v) { return v.toFixed(1) + ' mm'; },
        summary: calcLine
      }
    },
    '=': {
      symbol: '=',
      title: 'Equals: the forces balance',
      role: 'Balance',
      colorRole: 'op',
      meaning: 'Says the two sides are the same size. Here that comes from weight = buoyancy + drag, which is true once the sphere has stopped accelerating.',
      equationRole: 'Start from (4/3)πr³(ρ_s − ρ_f)g = 6πηr·v_t and solve for ' + (isEta ? 'η' : 'v_t') + '. Everything on the right is what you need to know to get the left.',
      visualType: 'stokes-equilibrium',
      caption: 'The speed climbs, then levels off where the forces balance.'
    },
    '2': {
      symbol: '2',
      title: 'The 2 in 2/9',
      role: 'Fixed number',
      colorRole: 'const',
      meaning: 'A plain number with no units. It never changes, whatever sphere or fluid you use.',
      equationRole: 'It is left over from the geometry of a sphere. The volume has a 4/3 in it, Stokes’ drag has a 6, and (4/3) ÷ 6 = 2/9.',
      visualType: 'stokes-geometry',
      caption: twoNinths
    },
    'r^2': {
      symbol: 'r²',
      title: 'Radius squared',
      role: 'Size of the sphere',
      colorRole: 'geo',
      meaning: 'The sphere’s radius (half its width) multiplied by itself. Weight grows with r³ but drag only with r, so r² is what is left.',
      equationRole: isEta
        ? 'Because r is squared, a small error in measuring it matters a lot: 10% off in r means about 21% off in η.'
        : 'Double the radius and the sphere falls four times as fast (2² = 4). Halve it and it falls at a quarter of the speed.',
      visualType: 'stokes-radius',
      caption: 'A bigger sphere gains weight faster than it gains drag, so it falls faster.',
      whatIf: {
        param: 'r',
        label: 'Change the sphere radius r',
        min: 0.5,
        max: 6.0,
        step: 0.1,
        format: function (v) { return v.toFixed(1) + ' mm'; },
        summary: calcLine
      }
    },
    r: {
      symbol: 'r',
      title: 'Sphere radius',
      role: 'Size of the sphere',
      colorRole: 'geo',
      meaning: 'The distance from the centre of the sphere to its surface, in metres.',
      equationRole: 'It is squared in the terminal velocity formula, but appears only once in the drag force F_d = 6πηrv.',
      visualType: 'stokes-radius',
      caption: 'A bigger sphere is heavier and also gives the fluid more surface to drag on.'
    },
    '(': {
      symbol: '(',
      title: 'Opening bracket',
      role: 'Grouping',
      colorRole: 'op',
      meaning: 'Brackets mean “work this out first”. Here they hold the density difference ρ_s − ρ_f.',
      equationRole: 'With the brackets, 2r² and g multiply the whole difference. Without them only ρ_f would be multiplied by g, and the answer would be wrong.',
      visualType: 'stokes-buoyancy',
      caption: 'The bracket turns two densities into one number: how much denser the sphere is than the fluid.'
    },
    ')': {
      symbol: ')',
      title: 'Closing bracket',
      role: 'Grouping',
      colorRole: 'op',
      meaning: 'Ends the group that began at the opening bracket.',
      equationRole: 'Treat (ρ_s − ρ_f) as a single number, often written Δρ, before multiplying by g and dividing.',
      visualType: 'stokes-buoyancy',
      caption: 'The bracket turns two densities into one number: how much denser the sphere is than the fluid.'
    },
    'ρ_s': {
      symbol: 'ρ_s',
      title: 'Density of the sphere',
      role: 'Pulls it down',
      colorRole: 'drive',
      meaning: 'How much mass is packed into each cubic metre of the sphere. Nylon is about 1150, glass 2500 and steel 7800 kg/m³.',
      equationRole: 'A denser sphere is heavier for its size, so it sinks faster. If ρ_s drops below the density of the fluid, the sphere floats up instead.',
      visualType: 'stokes-density-sphere',
      caption: 'Same size, more mass: the weight arrow grows.',
      whatIf: {
        param: 'rhoS',
        label: 'Change the sphere density ρ_s',
        min: 700,
        max: 8000,
        step: 50,
        format: function (v) { return Math.round(v) + ' kg/m³'; },
        summary: calcLine
      }
    },
    '−': {
      symbol: '−',
      title: 'Minus: buoyancy takes some weight away',
      role: 'Subtraction',
      colorRole: 'op',
      meaning: 'Subtracts the density of the fluid from the density of the sphere. The fluid holds the sphere up a little, and this is where that shows up.',
      equationRole: 'The sign of the answer gives the direction. Sphere denser than the fluid: it sinks. Equal: it hangs still. Less dense: it rises.',
      visualType: 'stokes-buoyancy',
      caption: 'If the sphere is denser than the fluid it sinks. If it is less dense, it rises.',
      whatIf: {
        param: 'rhoS',
        label: 'Sink or float? Change ρ_s',
        min: 500,
        max: 3000,
        step: 50,
        format: function (v, st) { return Math.round(v) + ' vs fluid ' + Math.round(st.rhoF) + ' kg/m³'; },
        summary: calcLine
      }
    },
    'ρ_f': {
      symbol: 'ρ_f',
      title: 'Density of the fluid',
      role: 'Holds it up',
      colorRole: 'resist',
      meaning: 'How much mass is in each cubic metre of the fluid. Oil is about 880, water 998, glycerol 1260 and honey 1400 kg/m³.',
      equationRole: 'It is subtracted, following Archimedes’ principle: a denser fluid pushes up harder on the sphere, so the sphere falls more slowly.',
      visualType: 'stokes-buoyancy',
      caption: 'Buoyancy equals the weight of the fluid the sphere pushes aside.',
      whatIf: {
        param: 'rhoF',
        label: 'Change the fluid density ρ_f',
        min: 600,
        max: 2500,
        step: 20,
        format: function (v) { return Math.round(v) + ' kg/m³'; },
        summary: calcLine
      }
    },
    g: {
      symbol: 'g',
      title: 'Gravity',
      role: 'Pulls it down',
      colorRole: 'drive',
      meaning: 'How strongly gravity accelerates things: about 9.8 m/s² on Earth and 1.6 m/s² on the Moon.',
      equationRole: 'The fall speed is directly proportional to g. With no gravity nothing settles at all, not even a steel ball.',
      visualType: 'stokes-gravity',
      caption: 'Stronger gravity stretches weight and buoyancy together, and the gap between them grows.',
      whatIf: {
        param: 'g',
        label: 'Change gravity g',
        min: 0.0,
        max: 25.0,
        step: 0.2,
        format: function (v) { return v.toFixed(1) + ' m/s²'; },
        summary: calcLine
      }
    },
    '/': {
      symbol: '÷',
      title: 'Divided by',
      role: 'Division',
      colorRole: 'op',
      meaning: 'Splits the formula into a top and a bottom. The top is what drives the sphere down. The bottom is what holds it back.',
      equationRole: 'Anything on top makes the answer bigger when it grows. Anything on the bottom makes the answer smaller when it grows.',
      visualType: 'stokes-ratio',
      caption: 'More push on top means faster. More resistance on the bottom means slower.'
    },
    '9': {
      symbol: '9',
      title: 'The 9 in 2/9',
      role: 'Fixed number',
      colorRole: 'const',
      meaning: 'The other half of the fixed fraction 2/9. Like the 2, it has no units and never changes.',
      equationRole: 'It comes from Stokes’ drag law, F_d = 6πηrv. Dividing the sphere-volume factor 4/3 by that 6 gives 4/18, which simplifies to 2/9.',
      visualType: 'stokes-geometry',
      caption: twoNinths
    },
    η: {
      symbol: 'η',
      title: 'Viscosity',
      role: isEta ? 'The result' : 'Slows it down',
      colorRole: isEta ? 'lhs' : 'resist',
      meaning: 'How thick or “sticky” the fluid is, in pascal-seconds. Water is about 0.001, oil 0.1, glycerol 1.4 and honey 10 Pa·s.',
      equationRole: isEta
        ? 'This is what a falling-ball viscometer finds. Measure the sphere, time its fall, and the formula gives the viscosity of the fluid.'
        : 'It sits on the bottom of the fraction, so thicker fluid means a slower fall. Double the viscosity and the speed halves.',
      visualType: 'stokes-viscosity',
      caption: 'Thicker fluid drags harder on the sphere, so it settles at a lower speed.',
      whatIf: {
        param: 'eta',
        label: 'Change the viscosity η',
        min: 0.05,
        max: 12.0,
        step: 0.05,
        format: function (v) { return v.toFixed(2) + ' Pa·s'; },
        summary: calcLine
      }
    }
  };
}

export { reLine, stokesState, makeStokesTokens, flowRegime, formatSpeed, computeStokes };
