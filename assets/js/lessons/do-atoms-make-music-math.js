(function (root) {
  'use strict';

  var H_PLANCK = 6.62607015e-34;
  var C_LIGHT = 2.99792458e8;
  var EV_TO_J = 1.602176634e-19;
  var RYDBERG_H = 1.09677583e7;

  var NOTE_NAMES_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  var NOTE_NAMES_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

  function wavelengthNmToFreqHz(nm) {
    if (!(nm > 0) || !isFinite(nm)) return 0;
    return C_LIGHT / (nm * 1e-9);
  }

  function freqHzToPeriodSec(hz) {
    if (!(hz > 0) || !isFinite(hz)) return 0;
    return 1 / hz;
  }

  function photonEnergyJ(hz) {
    if (!(hz > 0) || !isFinite(hz)) return 0;
    return H_PLANCK * hz;
  }

  function photonEnergyEv(hz) {
    return photonEnergyJ(hz) / EV_TO_J;
  }

  function balmerWavelengthNm(nUpper) {
    var n = Number(nUpper);
    if (!(n >= 3) || !isFinite(n)) return 0;
    var invLambdaM = RYDBERG_H * (0.25 - 1 / (n * n));
    return (1 / invLambdaM) * 1e9;
  }

  function freqToPitchInfo(hz) {
    if (!(hz > 0) || !isFinite(hz)) {
      return { midi: 69, noteName: 'A4', sharpName: 'A4', flatName: 'A4', octave: 4, cents: 0, exactHz: 440 };
    }
    var exactMidi = 69 + 12 * Math.log2(hz / 440);
    var midi = Math.round(exactMidi);
    var cents = Math.round((exactMidi - midi) * 100);
    var pc = ((midi % 12) + 12) % 12;
    var octave = Math.floor(midi / 12) - 1;
    var sharpName = NOTE_NAMES_SHARP[pc] + octave;
    var flatName = NOTE_NAMES_FLAT[pc] + octave;
    var exactHz = 440 * Math.pow(2, (midi - 69) / 12);
    return {
      midi: midi,
      noteName: sharpName,
      sharpName: sharpName,
      flatName: flatName,
      octave: octave,
      cents: cents,
      exactHz: exactHz
    };
  }

  function ratioToCents(ratio) {
    if (!(ratio > 0) || !isFinite(ratio)) return 0;
    return 1200 * Math.log2(ratio);
  }

  /**
   * Shift a physical frequency by an integer number of octaves (powers of 2)
   * so it lands comfortably in [targetLowHz, targetHighHz].
   */
  function sonifyToAudible(freqHz, targetLowHz, targetHighHz) {
    var f = Number(freqHz);
    if (!(f > 0) || !isFinite(f)) {
      return { originalHz: 0, audibleHz: 0, octaves: 0, scaleFactor: 1, pitch: freqToPitchInfo(440) };
    }
    var low = targetLowHz > 0 ? targetLowHz : 220;
    var high = targetHighHz > low ? targetHighHz : 880;
    var octaves = 0;
    var audible = f;

    while (audible > high && octaves < 80) {
      audible /= 2;
      octaves += 1;
    }
    while (audible < low && octaves > -80) {
      audible *= 2;
      octaves -= 1;
    }

    return {
      originalHz: f,
      audibleHz: audible,
      octaves: octaves,
      scaleFactor: Math.pow(2, octaves),
      pitch: freqToPitchInfo(audible)
    };
  }

  /**
   * Shift an entire array of frequencies by the SAME integer octave power so
   * internal frequency ratios (e.g. Balmer H-delta / H-alpha = 1.60) stay exact.
   */
  function sonifyGroup(freqsHz, anchorLowHz) {
    var list = Array.isArray(freqsHz) ? freqsHz.filter(function (v) { return v > 0 && isFinite(v); }) : [];
    if (!list.length) return { octaves: 0, scaleFactor: 1, audibleHz: [], pitches: [] };

    var low = anchorLowHz > 0 ? anchorLowHz : 260;
    var minFreq = Math.min.apply(null, list);
    var octaves = 0;
    var shiftedMin = minFreq;

    while (shiftedMin > low * 1.999999 && octaves < 80) {
      shiftedMin /= 2;
      octaves += 1;
    }
    while (shiftedMin < low && octaves > -80) {
      shiftedMin *= 2;
      octaves -= 1;
    }

    var factor = Math.pow(2, octaves);
    var audibleHz = list.map(function (f) { return f / factor; });
    // Guard against ultrasonic top lines when spectra span >2 octaves
    var maxAudible = Math.max.apply(null, audibleHz);
    while (maxAudible > 1760 && octaves < 80) {
      octaves += 1;
      factor = Math.pow(2, octaves);
      audibleHz = list.map(function (f) { return f / factor; });
      maxAudible = Math.max.apply(null, audibleHz);
    }

    return {
      octaves: octaves,
      scaleFactor: factor,
      audibleHz: audibleHz,
      pitches: audibleHz.map(freqToPitchInfo)
    };
  }

  /**
   * Bruton-style visible wavelength (380-750 nm) to sRGB approximation.
   */
  function wavelengthToRgb(nm) {
    var w = Number(nm);
    var r = 0;
    var g = 0;
    var b = 0;
    var factor = 0;

    if (w >= 380 && w < 440) {
      r = -(w - 440) / (440 - 380);
      g = 0;
      b = 1;
    } else if (w >= 440 && w < 490) {
      r = 0;
      g = (w - 440) / (490 - 440);
      b = 1;
    } else if (w >= 490 && w < 510) {
      r = 0;
      g = 1;
      b = -(w - 510) / (510 - 490);
    } else if (w >= 510 && w < 580) {
      r = (w - 510) / (580 - 510);
      g = 1;
      b = 0;
    } else if (w >= 580 && w < 645) {
      r = 1;
      g = -(w - 645) / (645 - 580);
      b = 0;
    } else if (w >= 645 && w <= 750) {
      r = 1;
      g = 0;
      b = 0;
    }

    if (w >= 380 && w < 420) {
      factor = 0.35 + 0.65 * (w - 380) / (420 - 380);
    } else if (w >= 420 && w <= 700) {
      factor = 1;
    } else if (w > 700 && w <= 750) {
      factor = 0.35 + 0.65 * (750 - w) / (750 - 700);
    } else {
      factor = 0;
    }

    var gamma = 0.82;
    var rr = factor ? Math.round(255 * Math.pow(Math.max(0, r * factor), gamma)) : 0;
    var gg = factor ? Math.round(255 * Math.pow(Math.max(0, g * factor), gamma)) : 0;
    var bb = factor ? Math.round(255 * Math.pow(Math.max(0, b * factor), gamma)) : 0;
    return {
      r: rr,
      g: gg,
      b: bb,
      css: 'rgb(' + rr + ', ' + gg + ', ' + bb + ')'
    };
  }

  function springFreqRatio(stiffnessScale, massScale) {
    var k = Math.max(0.05, Number(stiffnessScale) || 1);
    var m = Math.max(0.05, Number(massScale) || 1);
    return Math.sqrt(k / m);
  }

  function resonanceResponse(driverHz, naturalHz, dampingRatio) {
    var f0 = naturalHz > 0 ? naturalHz : 440;
    var zeta = Math.max(0.005, Number(dampingRatio) || 0.08);
    var r = Math.max(0, Number(driverHz) || 0) / f0;
    var denom = Math.sqrt(Math.pow(1 - r * r, 2) + Math.pow(2 * zeta * r, 2));
    var rawGain = denom > 0 ? 1 / denom : 0;
    var qFactor = 1 / (2 * zeta);
    var normalized = Math.min(1, rawGain / qFactor);
    var phaseLagRad = Math.atan2(2 * zeta * r, 1 - r * r);
    return {
      ratio: r,
      rawGain: rawGain,
      normalized: normalized,
      qFactor: qFactor,
      phaseLagRad: phaseLagRad
    };
  }

  function thermalState(tempK) {
    var k = Math.max(1, Math.min(2000, Number(tempK) || 300));
    var phase = k < 180 ? 'solid' : (k < 480 ? 'liquid' : 'gas');
    var celsius = k - 273.15;
    var rmsFactor = Math.sqrt(k / 300);
    var coherence = phase === 'solid'
      ? Math.max(0.45, 1 - (k / 240) * 0.5)
      : (phase === 'liquid' ? Math.max(0.15, 0.55 - ((k - 180) / 300) * 0.4) : Math.max(0.02, 0.15 - ((k - 480) / 800) * 0.13));
    return {
      kelvin: k,
      celsius: celsius,
      phase: phase,
      rmsFactor: rmsFactor,
      coherence: coherence
    };
  }

  /**
   * Shift a physical frequency by an arbitrary signed integer or real octave count:
   * f_shifted = f * 2^octaves.
   */
  function shiftByOctaves(freqHz, octaves) {
    var f = Number(freqHz);
    var oct = Number(octaves);
    if (!(f > 0) || !isFinite(f) || !isFinite(oct)) return 0;
    return f * Math.pow(2, oct);
  }

  /**
   * Electron plasma oscillation frequency: f_p ≈ 8980 * sqrt(n_e) Hz
   * where n_e is electron number density in cm^-3.
   */
  function plasmaFrequencyHz(electronDensityCm3) {
    var ne = Number(electronDensityCm3);
    if (!(ne > 0) || !isFinite(ne)) return 0;
    return 8980 * Math.sqrt(ne);
  }

  /**
   * Binary black hole gravitational-wave inspiral chirp scaling inversely with
   * total mass M (solar masses), calibrated to LIGO GW150914 (M = 65 M_sun).
   */
  function gwChirpParams(totalMassSolar) {
    var m = Number(totalMassSolar);
    if (!(m > 0) || !isFinite(m)) {
      return { totalMassSolar: 0, iscoHz: 0, peakHz: 0, startHz: 0, durationSec: 0 };
    }
    var iscoHz = 4397 / m;
    var peakHz = 16250 / m;
    var startHz = Math.max(20, peakHz / 7.14);
    var durationSec = Math.max(0.25, Math.min(1.6, 0.9 * (65 / m)));
    return {
      totalMassSolar: m,
      iscoHz: iscoHz,
      peakHz: peakHz,
      startHz: startHz,
      durationSec: durationSec
    };
  }

  /**
   * Convert an orbital period in Earth days into orbital frequency in Hz.
   */
  function orbitalFreqHz(periodDays) {
    var d = Number(periodDays);
    if (!(d > 0) || !isFinite(d)) return 0;
    return 1 / (d * 86400);
  }

  var ELEMENTS = {
    hydrogen: {
      id: 'hydrogen',
      symbol: 'H',
      name: 'Hydrogen',
      summary: 'Four crisp Balmer lines in visible light. Dividing all four wavelengths into sound preserves a near-just minor sixth (Hδ/Hα = 8:5).',
      lines: [
        { id: 'h-alpha', label: 'Hα (3→2)', nm: 656.3, intensity: 1.0, nUpper: 3, nLower: 2 },
        { id: 'h-beta', label: 'Hβ (4→2)', nm: 486.1, intensity: 0.72, nUpper: 4, nLower: 2 },
        { id: 'h-gamma', label: 'Hγ (5→2)', nm: 434.0, intensity: 0.52, nUpper: 5, nLower: 2 },
        { id: 'h-delta', label: 'Hδ (6→2)', nm: 410.2, intensity: 0.38, nUpper: 6, nLower: 2 }
      ]
    },
    helium: {
      id: 'helium',
      symbol: 'He',
      name: 'Helium',
      summary: 'First discovered in the Sun’s Fraunhofer spectrum (1868) before it was ever isolated on Earth—rich amber D3 plus teal and violet lines.',
      lines: [
        { id: 'he-red', label: '667.8 nm', nm: 667.8, intensity: 0.68, nUpper: 3, nLower: 2 },
        { id: 'he-yellow', label: 'D3 587.6 nm', nm: 587.6, intensity: 1.0, nUpper: 3, nLower: 2 },
        { id: 'he-green', label: '501.6 nm', nm: 501.6, intensity: 0.62, nUpper: 3, nLower: 2 },
        { id: 'he-blue', label: '447.1 nm', nm: 447.1, intensity: 0.78, nUpper: 4, nLower: 2 }
      ]
    },
    sodium: {
      id: 'sodium',
      symbol: 'Na',
      name: 'Sodium',
      summary: 'Famous yellow D-doublet (589.6 nm & 589.0 nm). Two lines only 0.6 nm apart produce clear acoustic beating when shifted into sound!',
      lines: [
        { id: 'na-d1', label: 'D1 (589.6 nm)', nm: 589.6, intensity: 0.85, nUpper: 3, nLower: 2 },
        { id: 'na-d2', label: 'D2 (589.0 nm)', nm: 589.0, intensity: 1.0, nUpper: 3, nLower: 2 }
      ]
    },
    neon: {
      id: 'neon',
      symbol: 'Ne',
      name: 'Neon',
      summary: 'Packed red-orange transitions give neon signs their unmistakable warm glow—and a dense, shimmering five-note chord.',
      lines: [
        { id: 'ne-1', label: '703.2 nm', nm: 703.2, intensity: 0.72, nUpper: 3, nLower: 2 },
        { id: 'ne-2', label: '650.7 nm', nm: 650.7, intensity: 0.86, nUpper: 3, nLower: 2 },
        { id: 'ne-3', label: '640.2 nm', nm: 640.2, intensity: 1.0, nUpper: 3, nLower: 2 },
        { id: 'ne-4', label: '614.3 nm', nm: 614.3, intensity: 0.82, nUpper: 3, nLower: 2 },
        { id: 'ne-5', label: '585.2 nm', nm: 585.2, intensity: 0.78, nUpper: 3, nLower: 2 }
      ]
    },
    mercury: {
      id: 'mercury',
      symbol: 'Hg',
      name: 'Mercury',
      summary: 'Used to calibrate spectrometers and fluorescent lamps: crisp green (546.1 nm), indigo (435.8 nm), and violet lines.',
      lines: [
        { id: 'hg-y1', label: '579.1 nm', nm: 579.1, intensity: 0.68, nUpper: 4, nLower: 2 },
        { id: 'hg-y2', label: '577.0 nm', nm: 577.0, intensity: 0.65, nUpper: 4, nLower: 2 },
        { id: 'hg-g', label: '546.1 nm', nm: 546.1, intensity: 1.0, nUpper: 3, nLower: 2 },
        { id: 'hg-b', label: '435.8 nm', nm: 435.8, intensity: 0.92, nUpper: 4, nLower: 2 },
        { id: 'hg-v', label: '404.7 nm', nm: 404.7, intensity: 0.74, nUpper: 5, nLower: 2 }
      ]
    }
  };

  var MOLECULES = {
    co2: {
      id: 'co2',
      formula: 'CO₂',
      name: 'Carbon Dioxide',
      geometry: 'linear',
      atoms: ['O', 'C', 'O'],
      summary: 'Linear O=C=O molecule. Its bend and asymmetric stretch shift electric charge and trap outgoing Earth infrared radiation.',
      modes: [
        {
          id: 'asym-stretch',
          label: 'Asymmetric Stretch',
          freqHz: 7.0e13,
          wavenumberCm: 2349,
          irActive: true,
          note: 'C moves one way while both O atoms move opposite—strong dipole swing absorbs 4.28 µm IR light (greenhouse effect).'
        },
        {
          id: 'bend',
          label: 'Bending Mode',
          freqHz: 2.0e13,
          wavenumberCm: 667,
          irActive: true,
          note: 'Up-and-down scissoring bends the linear spine and creates an oscillating transverse dipole at 15 µm.'
        },
        {
          id: 'sym-stretch',
          label: 'Symmetric Stretch',
          freqHz: 4.0e13,
          wavenumberCm: 1333,
          irActive: false,
          note: 'Both O atoms pull outward equally around stationary C—net dipole change stays zero, so infrared light passes straight through!'
        }
      ]
    },
    h2o: {
      id: 'h2o',
      formula: 'H₂O',
      name: 'Water Vapor',
      geometry: 'bent',
      atoms: ['H', 'O', 'H'],
      summary: 'Bent 104.5° H–O–H geometry breaks symmetry so ALL three vibrational modes shift the dipole and absorb infrared light.',
      modes: [
        {
          id: 'bend',
          label: 'Bending Mode',
          freqHz: 4.78e13,
          wavenumberCm: 1595,
          irActive: true,
          note: 'H–O–H bond angle opens and closes like scissors at 47.8 THz (6.27 µm).'
        },
        {
          id: 'sym-stretch',
          label: 'Symmetric Stretch',
          freqHz: 1.096e14,
          wavenumberCm: 3657,
          irActive: true,
          note: 'Light hydrogen atoms zip fast against heavy oxygen—both O–H bonds lengthen together.'
        },
        {
          id: 'asym-stretch',
          label: 'Asymmetric Stretch',
          freqHz: 1.126e14,
          wavenumberCm: 3756,
          irActive: true,
          note: 'One O–H bond stretches while the other compresses, oscillating above 112 THz.'
        }
      ]
    },
    o2: {
      id: 'o2',
      formula: 'O₂',
      name: 'Oxygen Gas',
      geometry: 'diatomic',
      atoms: ['O', 'O'],
      summary: 'Two identical oxygen atoms share charge symmetrically, so stretching the O=O bond creates no electric dipole—transparent to IR!',
      modes: [
        {
          id: 'sym-stretch',
          label: 'Bond Stretch',
          freqHz: 4.66e13,
          wavenumberCm: 1556,
          irActive: false,
          note: 'Homonuclear symmetry means O₂ vibrates at 46.6 THz mechanically, yet cannot absorb or emit dipole IR photons.'
        }
      ]
    }
  };

  var COSMIC_SOURCES = {
    perseus: {
      id: 'perseus',
      name: 'Perseus Black Hole',
      shortLabel: 'Black Hole (Perseus)',
      medium: 'Hot galaxy-cluster plasma (sound)',
      translation: 'Octave-shifted (+57 octaves)',
      baseFreqHz: 3.234e-15,
      periodLabel: '9.8 Myr',
      wavelengthLy: 30000,
      shiftOctaves: 57,
      paramLabel: 'Cavity Scale',
      paramMin: 0.5,
      paramMax: 2.0,
      paramStep: 0.05,
      paramDefault: 1.0,
      note: 'Real acoustic pressure waves ripple through hot intracluster plasma around the Perseus Cluster black hole—57 octaves below middle B♭.'
    },
    pulsar: {
      id: 'pulsar',
      name: 'Spinning Pulsar',
      shortLabel: 'Pulsar',
      medium: 'Magnetized neutron star EM beam',
      translation: '1:1 real-time EM → audio (0 octaves)',
      shiftOctaves: 0,
      paramLabel: 'Spin Rate (Hz)',
      paramMin: 10,
      paramMax: 750,
      paramStep: 0.5,
      paramDefault: 30.2,
      presets: [
        { id: 'vela', name: 'Vela Pulsar', hz: 11.19, note: '11.2 rotations/s: heard as a sub-audible rhythmic drumroll.' },
        { id: 'crab', name: 'Crab Pulsar', hz: 30.2, note: '30.2 rotations/s: ticks fuse right across the threshold of human pitch (~B0).' },
        { id: 'msp', name: 'PSR J1748−2446ad', hz: 716.0, note: '716 rotations/s: fastest known millisecond pulsar sings a crisp F♯5 pitch!' }
      ],
      note: 'A city-sized neutron star sweeps radio/X-ray beams like a lighthouse. Fast millisecond pulsars spin inside the human hearing range.'
    },
    ligo: {
      id: 'ligo',
      name: 'Gravitational Wave (LIGO)',
      shortLabel: 'Gravity Wave (LIGO)',
      medium: 'Spacetime curvature strain',
      translation: '1:1 real-time strain → audio (0 octaves)',
      shiftOctaves: 0,
      defaultMassSolar: 65,
      paramLabel: 'Total Binary Mass (M☉)',
      paramMin: 20,
      paramMax: 100,
      paramStep: 1,
      paramDefault: 65,
      note: 'GW150914 (36 + 29 M☉) swept spacetime itself from 35 Hz to 250 Hz in 0.2 s—a true cosmic chirp inside human hearing.'
    },
    trappist: {
      id: 'trappist',
      name: 'TRAPPIST-1 Orbits',
      shortLabel: 'TRAPPIST-1 Orbits',
      medium: 'Gravitational orbital resonance',
      translation: 'Octave-shifted (+27 octaves)',
      shiftOctaves: 27,
      paramLabel: 'Octave Shift',
      paramMin: 25,
      paramMax: 29,
      paramStep: 1,
      paramDefault: 27,
      planets: [
        { id: 'b', name: 'TRAPPIST-1b', periodDays: 1.511, ratioLabel: '8:5', color: '#fb7185' },
        { id: 'c', name: 'TRAPPIST-1c', periodDays: 2.422, ratioLabel: '5:3', color: '#f97316' },
        { id: 'd', name: 'TRAPPIST-1d', periodDays: 4.049, ratioLabel: '3:2', color: '#facc15' },
        { id: 'e', name: 'TRAPPIST-1e', periodDays: 6.101, ratioLabel: '3:2', color: '#4ade80' },
        { id: 'f', name: 'TRAPPIST-1f', periodDays: 9.207, ratioLabel: '4:3', color: '#38bdf8' },
        { id: 'g', name: 'TRAPPIST-1g', periodDays: 12.352, ratioLabel: '3:2', color: '#818cf8' },
        { id: 'h', name: 'TRAPPIST-1h', periodDays: 18.770, ratioLabel: 'Chain', color: '#c084fc' }
      ],
      note: 'Seven Earth-sized worlds orbit in a near-integer resonance chain (8:5, 5:3, 3:2, 3:2, 4:3, 3:2)—forming a gravitational chord.'
    },
    plasma: {
      id: 'plasma',
      name: 'Interstellar Plasma (Voyager)',
      shortLabel: 'Plasma (Voyager)',
      medium: 'Interstellar electron plasma (EM)',
      translation: '1:1 real-time antenna → audio (0 octaves)',
      shiftOctaves: 0,
      paramLabel: 'Electron Density nₑ (cm⁻³)',
      paramMin: 0.005,
      paramMax: 0.15,
      paramStep: 0.005,
      paramDefault: 0.08,
      note: 'Beyond the heliopause at 122 AU, Voyager 1’s plasma antenna picked up 2–3 kHz electron oscillations—audible pitch without air.'
    }
  };

  var FREQUENCY_LADDER = [
    { id: 'perseus', name: 'Perseus black hole wave', freqHz: 3.234e-15, displayFreq: '3.23 × 10⁻¹⁵ Hz', period: '9.8 Myr', medium: 'Hot galaxy-cluster plasma', perception: 'slow', perceptionLabel: '57 octaves below audible B♭', note: 'Real acoustic pressure ripples spanning 30,000 light-years in the Perseus Cluster.' },
    { id: 'seasons', name: 'Earth’s seasons', freqHz: 3.17e-8, displayFreq: '3.17 × 10⁻⁸ Hz', period: '1 year', medium: 'Earth orbital tilt', perception: 'slow', perceptionLabel: 'Too slow (calendar scale)', note: 'One full orbital cycle every 365.25 days.' },
    { id: 'trappist-b', name: 'TRAPPIST-1b orbit', freqHz: orbitalFreqHz(1.511), displayFreq: '7.66 × 10⁻⁶ Hz', period: '1.51 days', medium: 'Gravitational orbital resonance', perception: 'slow', perceptionLabel: 'Orbital rhythm (+27 octaves → audio)', note: 'Innermost world in a 7-planet near-integer resonance chain.' },
    { id: 'sun-p', name: 'Sun 5-min oscillation', freqHz: 3.33e-3, displayFreq: '3.33 × 10⁻³ Hz', period: '5.0 min', medium: 'Solar interior plasma p-modes', perception: 'slow', perceptionLabel: 'Helioseismic acoustic waves', note: 'Trapped pressure waves make the Sun ring like a giant resonant bell.' },
    { id: 'pendulum', name: 'Pendulum', freqHz: 0.5, displayFreq: '0.5 Hz', period: '2.0 s', medium: 'Mechanical gravity swing', perception: 'slow', perceptionLabel: 'Visible motion (sub-audible)', note: 'A 1-meter grandfather pendulum ticks once per half-cycle.' },
    { id: 'heartbeat', name: 'Heartbeat', freqHz: 1.2, displayFreq: '1.2 Hz', period: '0.83 s', medium: 'Biological pump', perception: 'slow', perceptionLabel: 'Felt pulse (~72 BPM)', note: 'Still far below the 20 Hz threshold of human pitch.' },
    { id: 'crab-pulsar', name: 'Crab Pulsar', freqHz: 30.2, displayFreq: '30.2 Hz', period: '33.1 ms', medium: 'Spinning neutron star EM beam', perception: 'audible', perceptionLabel: '1:1 audible threshold (~B0)', note: 'Fast spinning neutron stars pulse directly inside human hearing.' },
    { id: 'ligo-chirp', name: 'LIGO GW150914 chirp', freqHz: 150, displayFreq: '35–250 Hz', period: '4–29 ms', medium: 'Spacetime curvature wave', perception: 'audible', perceptionLabel: '1:1 audible spacetime chirp', note: 'Merging black holes stretch and squeeze space right in the bass-to-tenor range.' },
    { id: 'guitar', name: 'Guitar string (A3)', freqHz: 220, displayFreq: '220 Hz', period: '4.55 ms', medium: 'Transverse string → air', perception: 'audible', perceptionLabel: 'Audible music (20 Hz–20 kHz)', note: 'Standing waves on tensioned wire drive air pressure waves.' },
    { id: 'voyager-plasma', name: 'Voyager plasma hum', freqHz: 2540, displayFreq: '2.54 kHz', period: '0.39 ms', medium: 'Interstellar electron plasma', perception: 'audible', perceptionLabel: '1:1 EM plasma wave (122 AU)', note: 'Electron density nₑ ≈ 0.08 cm⁻³ rings at 2.54 kHz beyond the heliopause.' },
    { id: 'ultrasound', name: 'Ultrasonic sound', freqHz: 4.0e4, displayFreq: '40 kHz', period: '25 µs', medium: 'High-frequency air / tissue', perception: 'instrument', perceptionLabel: 'Needs detector (above 20 kHz)', note: 'Bats, sonar, and medical imaging use pressure waves above human hearing.' },
    { id: 'radio', name: 'Radio waves (FM)', freqHz: 1.0e8, displayFreq: '100 MHz', period: '10 ns', medium: 'Electromagnetic field', perception: 'instrument', perceptionLabel: 'Needs antenna', note: 'Oscillating electric and magnetic fields travel at light speed.' },
    { id: 'wifi', name: 'Microwave / Wi-Fi', freqHz: 2.45e9, displayFreq: '2.45 GHz', period: '0.41 ns', medium: 'Electromagnetic field', perception: 'instrument', perceptionLabel: 'Needs RF receiver', note: 'GHz oscillations carry data packets and spin polar water molecules.' },
    { id: 'ir-bond', name: 'CO₂ molecular bond', freqHz: 7.0e13, displayFreq: '7.0 × 10¹³ Hz', period: '14.3 fs', medium: 'Chemical bond + IR photon', perception: 'instrument', perceptionLabel: 'Infrared spectrometer (heat)', note: '159 billion times faster than concert A4 (440 Hz).' },
    { id: 'visible', name: 'Visible light (Hα)', freqHz: 4.57e14, displayFreq: '4.57 × 10¹⁴ Hz', period: '2.19 fs', medium: 'Atomic electron transition', perception: 'visible', perceptionLabel: 'Visible color (400–790 THz)', note: 'Human cone cells detect these electromagnetic frequencies as color.' },
    { id: 'xray', name: 'X-rays', freqHz: 3.0e18, displayFreq: '3.0 × 10¹⁸ Hz', period: '0.33 as', medium: 'Inner-shell EM radiation', perception: 'instrument', perceptionLabel: 'Needs X-ray sensor', note: 'High-energy photons probe crystal lattices, supernova remnants, and bones.' }
  ];

  var api = {
    H_PLANCK: H_PLANCK,
    C_LIGHT: C_LIGHT,
    EV_TO_J: EV_TO_J,
    RYDBERG_H: RYDBERG_H,
    wavelengthNmToFreqHz: wavelengthNmToFreqHz,
    freqHzToPeriodSec: freqHzToPeriodSec,
    photonEnergyJ: photonEnergyJ,
    photonEnergyEv: photonEnergyEv,
    balmerWavelengthNm: balmerWavelengthNm,
    freqToPitchInfo: freqToPitchInfo,
    ratioToCents: ratioToCents,
    sonifyToAudible: sonifyToAudible,
    sonifyGroup: sonifyGroup,
    wavelengthToRgb: wavelengthToRgb,
    springFreqRatio: springFreqRatio,
    resonanceResponse: resonanceResponse,
    thermalState: thermalState,
    shiftByOctaves: shiftByOctaves,
    plasmaFrequencyHz: plasmaFrequencyHz,
    gwChirpParams: gwChirpParams,
    orbitalFreqHz: orbitalFreqHz,
    ELEMENTS: ELEMENTS,
    MOLECULES: MOLECULES,
    COSMIC_SOURCES: COSMIC_SOURCES,
    FREQUENCY_LADDER: FREQUENCY_LADDER
  };

  root.AtomsMusicMath = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
