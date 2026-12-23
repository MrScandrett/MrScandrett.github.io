/* Wave types: the physics behind the Types of Waves lesson, with no DOM.
 *
 *   WaveTypes.displace('rayleigh', x, depth, t, { A, lambda, f })  → { dx, dy }
 *   WaveTypes.arrivals(800)            → { p, s, love, rayleigh } seconds after the quake
 *   WaveTypes.distanceFromLag(30)      → km from an S − P gap in seconds
 *   WaveTypes.emBand(5e-7)             → the visible-light entry of EM_BANDS
 *
 * Conventions: x along the direction of travel (m), depth measured down from the
 * surface (m, 0 = surface), dy positive UP. A wave travels toward +x.
 * Tests: node --test tests/wave-types-model.test.mjs
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WaveTypes = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var TAU = Math.PI * 2;
  var C = 299792458; // m/s
  var HC_EV_M = 1.239841984e-6; // Planck's constant × c in eV·m

  /* Rayleigh waves in a Poisson solid (Lamé λ = μ, so Vp = √3·Vs). The motion is
     the classic textbook solution: horizontal u and vertical w amplitudes decay
     with two exponentials of depth, and u changes sign about 0.19 λ down, so the
     ellipse is retrograde (backward at the top) near the surface and prograde deeper. */
  var RAY = { a: 0.8475, b: 0.3933, uB: 0.5773, wB: 1.4679 };
  var RAY_W0 = -RAY.a + RAY.wB; // vertical amplitude at the surface, for normalising

  function rayleighShape(kz) {
    var ea = Math.exp(-RAY.a * kz);
    var eb = Math.exp(-RAY.b * kz);
    return { u: (ea - RAY.uB * eb) / RAY_W0, w: (-RAY.a * ea + RAY.wB * eb) / RAY_W0 };
  }

  /* Displacement of the particle whose rest position is (x, depth) at time t.
     kinds: transverse, longitudinal, water (deep-water surface wave), rayleigh.
     opts.env (optional, 0..1): this particle's share of a pulse; omit for a steady wave. */
  function displace(kind, x, depth, t, opts) {
    var A = opts.A, k = TAU / opts.lambda, w = TAU * opts.f;
    var theta = k * x - w * t;
    var env = opts.env == null ? 1 : opts.env;
    var s = Math.sin(theta), c = Math.cos(theta);
    var d = Math.max(0, depth || 0);
    switch (kind) {
      case 'transverse':
        return { dx: 0, dy: A * env * c };
      case 'longitudinal':
        // Displacement toward +x is greatest where the pressure is passing zero;
        // compressions sit where dx/dx is most negative (particles crowd together).
        return { dx: A * env * c, dy: 0 };
      case 'water': {
        // Deep-water (Stokes, linear) wave: circles that shrink as e^(−kd).
        // Surface height η = A cos θ, so at a crest (θ = 0) the particle moves forward.
        var g = Math.exp(-k * d) * A * env;
        return { dx: -g * s, dy: g * c };
      }
      case 'rayleigh': {
        var r = rayleighShape(k * d);
        // At a crest the surface particle moves BACKWARD: retrograde ellipse.
        return { dx: A * env * r.u * s, dy: A * env * r.w * c };
      }
      case 'love': {
        // Love surface wave: horizontal shear transverse to travel, decaying with depth.
        var gl = Math.exp(-0.75 * k * d) * A * env;
        return { dx: 0, dy: 0, dz: gl * c };
      }
      default:
        throw new Error('Unknown wave kind: ' + kind);
    }
  }

  /* Electromagnetic wave: orthogonal E and B fields oscillating in phase. */
  function emField(x, t, opts) {
    var A = opts.A, k = TAU / opts.lambda, w = TAU * opts.f;
    var env = opts.env == null ? 1 : opts.env;
    var val = A * env * Math.cos(k * x - w * t);
    return { E: val, B: val };
  }

  /* Which way a particle circles, judged at the crest (θ = 0, dy > 0): forward
     motion there is prograde, backward is retrograde, none is a straight line. */
  function orbitSense(kind, depth, opts) {
    if (kind === 'transverse' || kind === 'longitudinal' || kind === 'love') return 'line';
    var dt = 1e-4 / opts.f;
    var a = displace(kind, 0, depth, 0, opts), b = displace(kind, 0, depth, dt, opts);
    var vx = (b.dx - a.dx) / dt;
    return vx > 0 ? 'prograde' : 'retrograde';
  }

  /* Seismic waves: typical continental-crust speeds (km/s). Real speeds change with
     depth and rock; surface waves are also dispersive (speed depends on period). */
  var SEISMIC = {
    p: { name: 'P-wave', speed: 6.0, motion: 'longitudinal', through: 'solids, liquids and gases' },
    s: { name: 'S-wave', speed: 3.5, motion: 'transverse', through: 'solids only' },
    love: { name: 'Love wave', speed: 3.2, motion: 'surface · side to side', through: 'along the surface' },
    rayleigh: { name: 'Rayleigh wave', speed: 2.9, motion: 'surface · rolling', through: 'along the surface' }
  };

  function arrivals(km) {
    return {
      p: km / SEISMIC.p.speed,
      s: km / SEISMIC.s.speed,
      love: km / SEISMIC.love.speed,
      rayleigh: km / SEISMIC.rayleigh.speed
    };
  }

  // Each second of S − P gap means this many km to the quake.
  var KM_PER_LAG_SECOND = 1 / (1 / SEISMIC.s.speed - 1 / SEISMIC.p.speed);
  function distanceFromLag(seconds) { return seconds * KM_PER_LAG_SECOND; }

  /* The electromagnetic spectrum, by wavelength in metres (vacuum). Band edges
     are conventions, not physics: neighbouring bands overlap in practice. */
  var EM_BANDS = [
    { id: 'gamma', name: 'Gamma rays', min: 0, max: 1e-11, color: '#7c3aed', example: 'Released by atomic nuclei; used to sterilise medical tools', size: 'smaller than an atom' },
    { id: 'xray', name: 'X-rays', min: 1e-11, max: 1e-8, color: '#6366f1', example: 'Pass through soft tissue but not bone, so they show a skeleton', size: 'about the size of an atom' },
    { id: 'uv', name: 'Ultraviolet', min: 1e-8, max: 3.8e-7, color: '#a855f7', example: 'Causes sunburn; makes some minerals and highlighters glow', size: 'about a virus' },
    { id: 'visible', name: 'Visible light', min: 3.8e-7, max: 7.5e-7, color: '#22c55e', example: 'The narrow slice your eyes can see, violet to red', size: 'about a bacterium' },
    { id: 'ir', name: 'Infrared', min: 7.5e-7, max: 1e-3, color: '#ef4444', example: 'Felt as heat; TV remotes and thermal cameras use it', size: 'a speck of dust to a pinhead' },
    { id: 'microwave', name: 'Microwaves', min: 1e-3, max: 0.3, color: '#f59e0b', example: 'Wi-Fi, phones, radar and microwave ovens', size: 'a grain of sand to a ruler' },
    { id: 'radio', name: 'Radio waves', min: 0.3, max: Infinity, color: '#0ea5e9', example: 'FM and AM radio, TV broadcasts, talking to spacecraft', size: 'a person to a mountain' }
  ];

  function emBand(lambda) {
    for (var i = 0; i < EM_BANDS.length; i++) {
      if (lambda >= EM_BANDS[i].min && lambda < EM_BANDS[i].max) return EM_BANDS[i];
    }
    return EM_BANDS[EM_BANDS.length - 1];
  }

  /* Visible wavelength (m) → an approximate sRGB colour, for drawing the rainbow. */
  function visibleColor(lambda) {
    var nm = lambda * 1e9, r = 0, g = 0, b = 0;
    if (nm < 380 || nm > 750) return null;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
    else { r = 1; }
    var fade = nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (750 - nm) / 50 : 1;
    function ch(v) { return Math.round(255 * Math.pow(v * fade, 0.8)); }
    return 'rgb(' + ch(r) + ',' + ch(g) + ',' + ch(b) + ')';
  }

  /* Plain-English number formatting for wavelengths and frequencies. */
  function formatLength(m) {
    var units = [[1e3, 'km'], [1, 'm'], [1e-2, 'cm'], [1e-3, 'mm'], [1e-6, 'µm'], [1e-9, 'nm'], [1e-12, 'pm']];
    for (var i = 0; i < units.length; i++) {
      if (m >= units[i][0] * 0.999) return sig(m / units[i][0]) + ' ' + units[i][1];
    }
    return sig(m / 1e-12) + ' pm';
  }
  function formatFrequency(hz) {
    var units = [[1e18, 'EHz'], [1e15, 'PHz'], [1e12, 'THz'], [1e9, 'GHz'], [1e6, 'MHz'], [1e3, 'kHz'], [1, 'Hz']];
    for (var i = 0; i < units.length; i++) {
      if (hz >= units[i][0] * 0.999) return sig(hz / units[i][0]) + ' ' + units[i][1];
    }
    return sig(hz) + ' Hz';
  }
  function sig(v) {
    if (v >= 100) return String(Math.round(v));
    if (v >= 10) return (Math.round(v * 10) / 10).toString();
    return (Math.round(v * 100) / 100).toString();
  }

  /* Photon energy & hazard classification across the EM spectrum. */
  function photonEnergyEv(lambda) {
    return HC_EV_M / lambda;
  }
  function formatEnergy(ev) {
    var units = [[1e6, 'MeV'], [1e3, 'keV'], [1, 'eV'], [1e-3, 'meV'], [1e-6, 'µeV'], [1e-9, 'neV']];
    for (var i = 0; i < units.length; i++) {
      if (ev >= units[i][0] * 0.999) return sig(ev / units[i][0]) + ' ' + units[i][1];
    }
    return sig(ev / 1e-9) + ' neV';
  }
  function ionizingClass(lambda) {
    if (lambda <= 1.24e-7) return 'ionizing';
    if (lambda < 3.8e-7) return 'uv-hazard';
    return 'non-ionizing';
  }

  var EM_LANDMARKS = [
    { id: 'fm-radio', label: 'FM Radio (3 m)', lambda: 3 },
    { id: 'wifi', label: 'Wi-Fi (12.2 cm)', lambda: 0.122 },
    { id: 'body-ir', label: 'Body Heat (10 µm)', lambda: 1e-5 },
    { id: 'green-light', label: 'Green Light (532 nm)', lambda: 5.32e-7 },
    { id: 'sunburn-uv', label: 'Sunburn UV (300 nm)', lambda: 3e-7 },
    { id: 'dental-xray', label: 'Dental X-ray (0.1 nm)', lambda: 1e-10 },
    { id: 'gamma', label: 'Gamma (0.5 pm)', lambda: 5e-13 }
  ];

  /* Earth interior dimensions (km) and seismic shadow zones. */
  var EARTH_LAYERS = { radius: 6371, outerCore: 3480, innerCore: 1221 };

  function shadowZoneAt(deg) {
    var a = Math.abs(deg % 360);
    if (a > 180) a = 360 - a;
    if (a < 104) {
      return {
        zone: 'direct',
        p: true,
        s: true,
        label: 'Direct P and S waves',
        detail: 'Both waves travel through the solid mantle and arrive at this station.'
      };
    }
    if (a <= 140) {
      return {
        zone: 'shadow',
        p: false,
        s: false,
        label: 'P-wave & S-wave shadow zone',
        detail: 'The liquid outer core blocks S-waves completely and refracts P-waves inward, skipping 104°–140°.'
      };
    }
    return {
      zone: 'p-only',
      p: true,
      s: false,
      label: 'S-wave shadow (P-waves only)',
      detail: 'P-waves refract through the core and re-emerge here, while S-waves never cross the liquid outer core.'
    };
  }

  /* Wave speeds in real media (m/s). */
  var MEDIUM_SPEEDS = [
    { id: 'sound-air', label: 'Sound in air (20 °C)', speed: 343, kind: 'mechanical' },
    { id: 'sound-water', label: 'Sound in seawater', speed: 1480, kind: 'mechanical' },
    { id: 'rayleigh', label: 'Earthquake Rayleigh', speed: 2900, kind: 'mechanical' },
    { id: 's-wave', label: 'Earthquake S-wave', speed: 3500, kind: 'mechanical' },
    { id: 'sound-steel', label: 'Sound in steel', speed: 5900, kind: 'mechanical' },
    { id: 'p-wave', label: 'Earthquake P-wave', speed: 6000, kind: 'mechanical' },
    { id: 'light-vacuum', label: 'Light in vacuum', speed: C, kind: 'electromagnetic' }
  ];

  /* The sorting activity: each wave, its right answers, and non-spoiler hints. */
  var SORT_ITEMS = [
    { id: 'sound', label: 'Sound in air', medium: 'mechanical', motion: 'longitudinal',
      hintMedium: 'Ask yourself: can sound travel through outer space where there is no air?',
      hintMotion: 'A speaker cone pushes and pulls air molecules forward and back along the path.',
      why: 'Air molecules push and pull along the direction the sound travels. No air, no sound: space is silent.' },
    { id: 'light', label: 'Sunlight', medium: 'electromagnetic', motion: 'transverse',
      hintMedium: 'Sunlight crosses empty space between the Sun and Earth.',
      hintMotion: 'Electric and magnetic fields always vibrate perpendicular to the direction light travels.',
      why: 'Electric and magnetic fields wiggle across the direction of travel. It crosses 150 million km of empty space to reach us.' },
    { id: 'rope', label: 'A shaken rope', medium: 'mechanical', motion: 'transverse',
      hintMedium: 'Without the physical rope atoms pulling on each other, no pulse could travel.',
      hintMotion: 'You shake your hand up and down while the hump travels sideways along the rope.',
      why: 'Your hand moves up and down; the bump runs along the rope.' },
    { id: 'pond', label: 'Ripples on a pond', medium: 'mechanical', motion: 'surface',
      hintMedium: 'Water molecules pass the motion from neighbour to neighbour.',
      hintMotion: 'Look at the duck question or Water surface mode: surface water moves in loops!',
      why: 'Water near the top moves in small circles, a mix of up-down and forward-back.' },
    { id: 'radio', label: 'FM radio broadcast', medium: 'electromagnetic', motion: 'transverse',
      hintMedium: 'Radio waves travel from spacecraft in deep space to antennas on Earth.',
      hintMotion: 'All electromagnetic waves oscillate perpendicular to their travel direction.',
      why: 'Radio is light your eyes cannot see, with wavelengths of about 3 m.' },
    { id: 'pwave', label: 'Earthquake P-wave', medium: 'mechanical', motion: 'longitudinal',
      hintMedium: 'Rock inside the Earth carries this shaking.',
      hintMotion: 'P stands for primary (push-pull): rock is squeezed and stretched along the travel line.',
      why: 'The first shaking to arrive: rock is squeezed and stretched along the path, like sound in stone.' },
    { id: 'swave', label: 'Earthquake S-wave', medium: 'mechanical', motion: 'transverse',
      hintMedium: 'It shakes solid rock through the Earth.',
      hintMotion: 'S stands for secondary (shear): particles shake side to side across the travel line.',
      why: 'Rock is sheared side to side. Liquids cannot be sheared, so S-waves stop at the liquid outer core.' },
    { id: 'string', label: 'A plucked guitar string', medium: 'mechanical', motion: 'transverse',
      hintMedium: 'The metal or nylon string itself is the medium vibrating here.',
      hintMotion: 'You pull the string sideways, while the wave runs up and down the length of the string.',
      why: 'The string swings sideways while the wave runs along it. (The sound it then makes in the air is longitudinal.)' },
    { id: 'ultrasound', label: 'Ultrasound scan', medium: 'mechanical', motion: 'longitudinal',
      hintMedium: 'Ultrasound is high-frequency sound, which is why doctors use gel to remove air gaps.',
      hintMotion: 'Like all sound in fluids and soft tissue, it travels as pressure compressions.',
      why: 'Sound too high for us to hear, pushed through gel and tissue. It needs that medium, which is why the gel is there.' },
    { id: 'xray', label: 'X-ray at the dentist', medium: 'electromagnetic', motion: 'transverse',
      hintMedium: 'X-rays sit at the high-energy end of the electromagnetic spectrum.',
      hintMotion: 'Every wave on the EM spectrum has perpendicular oscillating E and B fields.',
      why: 'High-energy light with wavelengths about the size of an atom.' }
  ];

  function checkSort(id, medium, motion) {
    var item = SORT_ITEMS.find(function (it) { return it.id === id; });
    if (!item) return null;
    return { medium: medium === item.medium, motion: motion === item.motion, item: item };
  }

  return {
    C: C,
    HC_EV_M: HC_EV_M,
    displace: displace,
    emField: emField,
    orbitSense: orbitSense,
    rayleighShape: rayleighShape,
    SEISMIC: SEISMIC,
    arrivals: arrivals,
    KM_PER_LAG_SECOND: KM_PER_LAG_SECOND,
    distanceFromLag: distanceFromLag,
    EM_BANDS: EM_BANDS,
    EM_LANDMARKS: EM_LANDMARKS,
    emBand: emBand,
    visibleColor: visibleColor,
    formatLength: formatLength,
    formatFrequency: formatFrequency,
    photonEnergyEv: photonEnergyEv,
    formatEnergy: formatEnergy,
    ionizingClass: ionizingClass,
    EARTH_LAYERS: EARTH_LAYERS,
    shadowZoneAt: shadowZoneAt,
    MEDIUM_SPEEDS: MEDIUM_SPEEDS,
    SORT_ITEMS: SORT_ITEMS,
    checkSort: checkSort
  };
}));
