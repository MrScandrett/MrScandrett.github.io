/* Pale Blue Dot — Scale of the Universe simulation & lesson interactions.
 * Depends on assets/js/sim-kit.js and assets/js/lessons/pale-blue-dot-math.js. */
(function () {
  'use strict';

  var M = window.PbdMath;
  if (!M) return;

  var canvas = document.getElementById('pbd-canvas');
  var slider = document.getElementById('pbd-slider');
  var scaleValueEl = document.getElementById('pbd-scale-value');
  var milestoneEl = document.getElementById('pbd-milestone');
  var wrap = document.getElementById('pbd-wrap');
  var modelLayer = document.getElementById('pbd-planet-layer');
  var journeyBtn = document.getElementById('pbd-journey-btn');
  var spinBtn = document.getElementById('pbd-spin-btn');
  var viewportEl = document.getElementById('pbd-viewport');
  if (!canvas || !slider || !wrap) return;

  var ctx = canvas.getContext('2d');
  var prefersReducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var KM = M.KM;
  var AU = M.AU;
  var LY = M.LY;
  var D2R = M.D2R;
  var NOW = new Date();
  var INTRO_END_M = 2e7;
  var TEX_BASE = '../../assets/textures/solar-system/';

  /* ── Ephemerides for today's Solar System & Sky ── */
  var PLANETS = M.PLANETS.map(function (p) {
    return Object.assign({}, p, { pos: M.helioXY(p, NOW) });
  });
  var PLUTO = Object.assign({}, M.PLUTO, { pos: M.helioXY(M.PLUTO, NOW) });
  var EARTH_POS = PLANETS[2].pos;
  var JUPITER = PLANETS[4];
  var MOON_INFO = M.moonHelioAndPhase(EARTH_POS, NOW);
  var MOON_POS = MOON_INFO.pos;
  var JWST_POS = M.jwstPos(EARTH_POS);
  var VOYAGER_POS = M.voyager.helioXY(NOW);
  var SUBSOLAR = M.subsolarLonLat(NOW);

  function planetOn(name, y, m, d) {
    var p = PLANETS.find(function (item) { return item.name === name; });
    return M.helioXY(p, Date.UTC(y, m - 1, d));
  }

  var YEARS_SINCE_2025 = (NOW - Date.UTC(2025, 0, 1)) / 3.15576e10;
  function probeAt(ra, dec, au2025, auPerYr) {
    return M.skyXY(ra, dec, (au2025 + auPerYr * YEARS_SINCE_2025) * AU);
  }

  var VOYAGER2_POS = probeAt(301.0, -57.5, 138.5, 3.22);
  var PROBES = [
    { name: 'Voyager 2', pos: VOYAGER2_POS },
    { name: 'New Horizons', pos: probeAt(292.5, -20.2, 60.6, 2.89) },
    { name: 'Pioneer 10 (silent)', pos: probeAt(78.3, 26.0, 136.5, 2.54) },
    { name: 'Pioneer 11 (silent)', pos: probeAt(283.0, -8.5, 116.5, 2.36) }
  ];

  var SATURN_V1 = planetOn('Saturn', 1980, 11, 12);
  var V1_PHOTO_T = (Date.UTC(1990, 1, 14) - Date.UTC(1980, 10, 12)) / (NOW - Date.UTC(1980, 10, 12));
  var V1_PHOTO_POS = [
    SATURN_V1[0] + (VOYAGER_POS[0] - SATURN_V1[0]) * V1_PHOTO_T,
    SATURN_V1[1] + (VOYAGER_POS[1] - SATURN_V1[1]) * V1_PHOTO_T
  ];
  var V1_PATH = M.buildCurvedPath([
    planetOn('Earth', 1977, 9, 5),
    planetOn('Jupiter', 1979, 3, 5),
    SATURN_V1,
    V1_PHOTO_POS,
    VOYAGER_POS
  ], 14);
  var V2_PATH = M.buildCurvedPath([
    planetOn('Earth', 1977, 8, 20),
    planetOn('Jupiter', 1979, 7, 9),
    planetOn('Saturn', 1981, 8, 26),
    planetOn('Uranus', 1986, 1, 24),
    planetOn('Neptune', 1989, 8, 25),
    VOYAGER2_POS
  ], 14);

  /* Heliosphere: Voyager 1/2 measured nose (~121 AU), modeled tail */
  var HELIO_NOSE = 255.4 * D2R;
  function helioShape(noseAu, tailStretch) {
    var pts = [];
    for (var i = 0; i <= 96; i++) {
      var t = (i / 96) * Math.PI * 2;
      var off = (1 - Math.cos(t)) / 2;
      var r = noseAu * AU * (1 + tailStretch * Math.pow(off, 1.5));
      pts.push([r * Math.cos(HELIO_NOSE + t), r * Math.sin(HELIO_NOSE + t)]);
    }
    return pts;
  }
  var HELIOPAUSE = helioShape(121, 1.6);
  var TERMINATION_SHOCK = helioShape(94, 0.8);

  /* Nearby stars & nebulae */
  var STARS_NEAR = [
    ['Proxima Centauri', 217.43, -62.68, 4.24, '#ff8a66', true],
    ['Alpha Centauri', 219.90, -60.83, 4.37, '#fff1cf', true],
    ["Barnard's Star", 269.45, 4.69, 5.96, '#ff9a78', true],
    ['Wolf 359', 164.12, 7.01, 7.86, '#ff8a66'],
    ['Lalande 21185', 165.83, 35.97, 8.31, '#ffab80'],
    ['Sirius', 101.29, -16.72, 8.60, '#d4e2ff', true],
    ['Luyten 726-8', 24.76, -17.95, 8.79, '#ff8a66'],
    ['Ross 154', 282.46, -23.84, 9.70, '#ff8a66'],
    ['Epsilon Eridani', 53.23, -9.46, 10.5, '#ffd9a0'],
    ['61 Cygni', 316.73, 38.75, 11.4, '#ffc68f'],
    ['Procyon', 114.83, 5.22, 11.5, '#fff4e4', true],
    ['Tau Ceti', 26.02, -15.94, 11.9, '#ffe9b8'],
    ['Epsilon Indi', 330.84, -56.79, 11.9, '#ffc68f'],
    ['Altair', 297.70, 8.87, 16.7, '#f2f5ff', true],
    ['Fomalhaut', 344.41, -29.62, 25.1, '#e8eeff'],
    ['Vega', 279.23, 38.78, 25.0, '#dde8ff', true],
    ['Pollux', 116.33, 28.03, 33.8, '#ffd08a'],
    ['Arcturus', 213.92, 19.18, 36.7, '#ffd08a', true],
    ['Capella', 79.17, 45.99, 42.9, '#fff0c0', true],
    ['Aldebaran', 68.98, 16.51, 65.3, '#ffad6b', true],
    ['Regulus', 152.09, 11.97, 79.3, '#d8e4ff'],
    ['Hyades', 66.75, 15.87, 153, '#ffe0b0'],
    ['Spica', 201.30, -11.16, 250, '#c8d8ff'],
    ['Canopus', 95.99, -52.70, 310, '#f6f2ff', true],
    ['Polaris', 37.95, 89.26, 433, '#fff3d8', true],
    ['Pleiades', 56.75, 24.12, 444, '#bcd4ff', true],
    ['Betelgeuse', 88.79, 7.41, 550, '#ff9a5c', true],
    ['Antares', 247.35, -26.43, 550, '#ff7a50', true],
    ['Rigel', 78.63, -8.20, 860, '#cfe0ff', true],
    ['Orion Nebula', 83.82, -5.39, 1344, '#ff9ec8', true],
    ['Deneb', 310.36, 45.28, 2600, '#e6eeff', true],
    ['Lagoon Nebula', 270.90, -24.38, 4100, '#ff8fb8'],
    ['Eagle Nebula', 274.70, -13.80, 5700, '#ff9ec0'],
    ['Crab Nebula', 83.63, 22.01, 6500, '#a8e0ff', true],
    ['Carina Nebula', 161.26, -59.87, 7500, '#ffa0c8'],
    ['Omega Centauri', 201.70, -47.48, 17090, '#ffe6b0', true],
    ['M13 star cluster', 250.42, 36.46, 22200, '#ffe6b0']
  ].map(function (row) {
    return { name: row[0], color: row[4], major: !!row[5], ly: row[3], pos: M.skyXY(row[1], row[2], row[3] * LY) };
  });

  var GALACTIC_CENTER = M.skyXY(266.42, -29.01, 26000 * LY);
  var MILKY_WAY_D = 100000 * LY;
  var GALAXIES = [
    { name: 'Large Magellanic Cloud', pos: M.skyXY(80.89, -69.76, 163000 * LY), d: 32000 * LY, ratio: 0.7, angle: 0.4, color: [200, 210, 255], kind: 'irregular' },
    { name: 'Small Magellanic Cloud', pos: M.skyXY(13.19, -72.83, 200000 * LY), d: 19000 * LY, ratio: 0.6, angle: 1.1, color: [200, 210, 255], kind: 'irregular' },
    { name: 'Sagittarius Dwarf', pos: M.skyXY(283.8, -30.5, 70000 * LY), d: 10000 * LY, ratio: 0.4, angle: 1.2, color: [210, 205, 235], dwarf: true },
    { name: 'Leo I', pos: M.skyXY(152.1, 12.3, 820000 * LY), d: 2000 * LY, ratio: 0.8, angle: 0, color: [210, 205, 235], dwarf: true },
    { name: 'NGC 6822', pos: M.skyXY(296.2, -14.8, 1.6e6 * LY), d: 7000 * LY, ratio: 0.7, angle: 0.3, color: [200, 210, 245], dwarf: true },
    { name: 'IC 1613', pos: M.skyXY(16.2, 2.1, 2.4e6 * LY), d: 12000 * LY, ratio: 0.9, angle: 0, color: [200, 210, 245], dwarf: true },
    { name: 'WLM', pos: M.skyXY(0.49, -15.46, 3.0e6 * LY), d: 8000 * LY, ratio: 0.4, angle: 1.4, color: [200, 210, 245], dwarf: true },
    { name: 'M32', pos: M.skyXY(10.67, 40.87, 2.49e6 * LY), d: 6500 * LY, ratio: 0.8, angle: 0, color: [240, 220, 200], dwarf: true },
    { name: 'M110', pos: M.skyXY(10.09, 41.69, 2.69e6 * LY), d: 17000 * LY, ratio: 0.5, angle: 0.9, color: [240, 220, 200], dwarf: true },
    { name: 'Andromeda', pos: M.skyXY(10.68, 41.27, 2.5e6 * LY), d: 150000 * LY, ratio: 0.32, angle: 0.66, color: [225, 210, 255], major: true, kind: 'spiral' },
    { name: 'Triangulum', pos: M.skyXY(23.46, 30.66, 2.73e6 * LY), d: 60000 * LY, ratio: 0.7, angle: 0.4, color: [190, 210, 255], kind: 'spiral' }
  ];
  var ANDROMEDA = GALAXIES.find(function (g) { return g.name === 'Andromeda'; });
  var LOCAL_GROUP = {
    pos: [(GALACTIC_CENTER[0] + ANDROMEDA.pos[0]) / 2, (GALACTIC_CENTER[1] + ANDROMEDA.pos[1]) / 2],
    r: 5e6 * LY
  };

  /* Deterministic galaxy cluster distributions */
  var clusterRand = M.mulberry32(771234);
  var CLUSTERS = [
    ['M81 Group', 148.9, 69.07, 11.7, 2.5, 10],
    ['Centaurus A Group', 201.4, -43.0, 12.0, 3, 12],
    ['Sculptor Group', 11.9, -25.3, 11.4, 3, 10],
    ['Virgo Cluster', 187.7, 12.4, 54, 15, 80, true],
    ['Fornax Cluster', 54.6, -35.5, 62, 6, 40],
    ['Hydra Cluster', 159.2, -27.5, 158, 10, 50],
    ['Centaurus Cluster', 192.2, -41.3, 170, 10, 55],
    ['Norma Cluster (Great Attractor)', 243.6, -60.9, 220, 12, 60, true],
    ['Perseus Cluster', 49.95, 41.5, 240, 15, 70],
    ['Coma Cluster', 194.95, 27.98, 321, 20, 100, true],
    ['Shapley Supercluster', 202.0, -31.0, 650, 90, 160, true]
  ].map(function (row) {
    var members = [];
    for (var i = 0; i < row[5]; i++) {
      var rr = Math.pow(clusterRand(), 1.6) * 0.5;
      var a = clusterRand() * Math.PI * 2;
      members.push([rr * Math.cos(a), rr * Math.sin(a), 0.7 + clusterRand() * 0.9]);
    }
    return {
      name: row[0],
      major: !!row[6],
      dist: row[3] * 1e6 * LY,
      d: row[4] * 1e6 * LY,
      pos: M.skyXY(row[1], row[2], row[3] * 1e6 * LY),
      members: members
    };
  });

  var LANIAKEA = { pos: M.skyXY(243.6, -60.9, 200e6 * LY), r: 260e6 * LY };
  var OBSERVABLE_R = 46.5e9 * LY;
  var WEB_TILE_M = 1.2e9 * LY;

  /* ── Milestones & Speech ranges ── */
  var INTRO_STAGE_FILES = [
    /* desk → city are one continuous world drawn by pale-blue-dot-intro.js (no file) */
    ['Your Desk', null, 1.5],
    ['Your Classroom', null, 10],
    ['Your School', null, 200],
    ['Your Neighborhood', null, 1500],
    ['Your Town', null, 8e3],
    ['Your City', null, 5e4],
    ['Example: New York State', 'scene-state.svg', 6e5],
    ['Example: United States', 'scene-country.svg', 4.5e6],
    ['Example: North America', 'scene-continent.svg', 9e6]
  ];
  var INTRO_FACTS = [
    'This is the exact spot the whole universe is about to zoom out from.',
    'Thirty desks like yours, in one room.',
    'Hundreds of desks like yours, under one roof.',
    'Your school is one building among thousands of homes.',
    "Everyone you'll meet this year lives somewhere inside this view.",
    'Tens of thousands of desks like yours are out there right now.',
    'Reference example: New York State and New York City, using real Natural Earth boundaries.',
    'Reference example: the United States, with New York highlighted. Alaska and Hawaii are shown as insets.',
    'Reference example: North America, with the United States highlighted. Natural Earth v5.1.2, 50m; public domain.'
  ];
  var MILESTONES = INTRO_STAGE_FILES.map(function (item, i) {
    return {
      from: item[2],
      to: i + 1 < INTRO_STAGE_FILES.length ? INTRO_STAGE_FILES[i + 1][2] : INTRO_END_M,
      label: item[0],
      fact: INTRO_FACTS[i]
    };
  }).concat([
    { from: 2e7, to: 2e9, label: 'Earth and the Moon', fact: 'The Moon is about 30 Earths away. Every person who ever lived is on the bigger dot.' },
    { from: 2e9, to: 1.2e12, label: 'The Inner Solar System', fact: 'Sunlight takes 8 minutes and 20 seconds to reach Earth.' },
    { from: 1.2e12, to: 9e12, label: 'The Outer Planets', fact: 'Neptune orbits 30 times farther from the Sun than Earth does. Every planet is now smaller than a pixel.' },
    { from: 9e12, to: 5e13, label: 'Voyager 1 — The Pale Blue Dot', fact: 'Voyager 1 took the photo from about 40.5 AU. Today it is past 170 AU, still flying outward.' },
    { from: 5e13, to: 5e16, label: 'Beyond the Planets', fact: "The Oort Cloud of icy bodies may reach more than a light-year out. Voyager won't enter it for about 300 years." },
    { from: 5e16, to: 3e18, label: 'The Nearest Stars', fact: "Proxima Centauri is 4.24 light-years away. At Voyager's speed, the trip would take about 75,000 years." },
    { from: 3e18, to: 1e22, label: 'The Milky Way', fact: 'The Sun is one of 100 to 400 billion stars here, about 26,000 light-years from the center.' },
    { from: 1e22, to: 8e23, label: 'The Local Group', fact: 'Andromeda is 2.5 million light-years away. The light we see from it left before modern humans existed.' },
    { from: 8e23, to: 3e24, label: 'Galaxy Clusters', fact: 'The Virgo Cluster holds more than a thousand galaxies, 54 million light-years away. Our Local Group sits on its outskirts.' },
    { from: 3e24, to: 3e26, label: 'The Cosmic Web', fact: 'Galaxies gather along thin filaments around huge, nearly empty voids. The Milky Way is far too small to see.' },
    { from: 3e26, to: 1e28, label: 'The Observable Universe', fact: 'The universe is 13.8 billion years old, yet this sphere is 93 billion light-years across because space expanded while the oldest light travelled to us.' }
  ]);

  var PBD_ZONE = { flareIn: 3e12, flareFull: 9e12, flareHold: 6e13, flareOut: 2e14 };
  var SPEECH_RANGES = [
    { id: 'pbd-sl-1', from: 6e12, to: 3e14 },
    { id: 'pbd-sl-2', from: 9e12, to: 3e14 },
    { id: 'pbd-sl-3', from: 1.2e13, to: 3e14 },
    { id: 'pbd-sl-4', from: 1.6e13, to: 3e14 }
  ];

  /* ── Deterministic particle fields (Kirkwood gaps, Hildas, Trojans, Kuiper, Oort, CMB) ── */
  var fieldRand = M.mulberry32(19900214);
  function gauss() {
    return (fieldRand() + fieldRand() + fieldRand() - 1.5) / 1.5;
  }

  var STARS = [];
  for (var si = 0; si < 300; si++) {
    STARS.push({
      x: fieldRand(),
      y: fieldRand(),
      z: fieldRand() * 4 + 1,
      r: fieldRand() * 1.15 + 0.25,
      a: fieldRand() * 0.55 + 0.25,
      twinkle: fieldRand() * Math.PI * 2
    });
  }

  var OORT = [];
  for (var oi = 0; oi < 1200; oi++) {
    var or = Math.pow(10, Math.log10(2000) + fieldRand() * (Math.log10(100000) - Math.log10(2000))) * AU;
    var ot = fieldRand() * Math.PI * 2;
    OORT.push([or * Math.cos(ot), or * Math.sin(ot), fieldRand()]);
  }

  /* Asteroid belt with Kirkwood resonance gaps (2.50, 2.82, 2.95, 3.28 AU) + Trojans + Hildas */
  var KIRKWOOD_GAPS = [2.50, 2.82, 2.95, 3.28];
  var ASTEROIDS = [];
  for (var ai = 0; ai < 2400; ai++) {
    var aa = 2.7 + gauss() * 0.44;
    if (KIRKWOOD_GAPS.some(function (g) { return Math.abs(aa - g) < 0.038; })) continue;
    var ar = aa * (1 + gauss() * 0.075) * AU;
    var at = fieldRand() * Math.PI * 2;
    ASTEROIDS.push([ar * Math.cos(at), ar * Math.sin(at), fieldRand()]);
  }
  var jupLon = Math.atan2(JUPITER.pos[1], JUPITER.pos[0]);
  for (var ti = 0; ti < 600; ti++) {
    var side = ti % 2 ? 1 : -1;
    var tt = jupLon + side * (Math.PI / 3) + gauss() * 0.30;
    var tr = (5.2 + gauss() * 0.28) * AU;
    ASTEROIDS.push([tr * Math.cos(tt), tr * Math.sin(tt), fieldRand()]);
  }
  /* Hilda 3:2 family tracing the rounded triangle opposite Jupiter */
  for (var hi = 0; hi < 320; hi++) {
    var ht = fieldRand() * Math.PI * 2;
    var tri = 1 + 0.16 * Math.cos(3 * (ht - jupLon - Math.PI));
    var hr = 3.97 * tri * (1 + gauss() * 0.04) * AU;
    ASTEROIDS.push([hr * Math.cos(ht), hr * Math.sin(ht), fieldRand()]);
  }

  var KUIPER = [];
  for (var ki = 0; ki < 2000; ki++) {
    var kind = fieldRand();
    var kau = kind < 0.6 ? 44 + gauss() * 3.1
      : kind < 0.82 ? 39.4 * (1 + gauss() * 0.22)
      : 32 + Math.pow(fieldRand(), 2) * 70;
    var kt = fieldRand() * Math.PI * 2;
    KUIPER.push([kau * AU * Math.cos(kt), kau * AU * Math.sin(kt), fieldRand()]);
  }

  var CMB_GROUPS = [];
  (function () {
    var spots = [];
    for (var i = 0; i < 720; i++) {
      var hot = fieldRand() < 0.5;
      spots.push({
        a: fieldRand() * Math.PI * 2,
        r: 0.962 + fieldRand() * 0.034,
        s: 0.004 + fieldRand() * 0.009,
        c: hot ? (fieldRand() < 0.5 ? '255,120,70' : '255,170,90') : '100,130,255',
        o: [0.08, 0.13, 0.18][Math.floor(fieldRand() * 3)]
      });
    }
    spots.forEach(function (sp) {
      var g = CMB_GROUPS.find(function (q) { return q.c === sp.c && q.o === sp.o; });
      if (!g) { g = { c: sp.c, o: sp.o, spots: [] }; CMB_GROUPS.push(g); }
      g.spots.push(sp);
    });
  })();

  /* ── Lazy Procedural Art (<15 ms each, built only when zoomed to that scale) ── */
  var galaxyArt = null;
  var galaxySmall = null;
  var webArt = null;
  var cmbImg = null;
  var cmbRing = null;
  var cmbLoading = false;

  var MW_ART_N = 1024;
  var MW_K = 1 / Math.tan(13 * D2R);
  var MW_BAR = Math.PI / 2 + 0.7;
  var MW_ARMS = [
    { name: 'Perseus Arm', rSun: 30, major: true, from: 11.5, to: 52, labelAt: 34 },
    { name: 'Scutum–Centaurus Arm', rSun: 13.5, major: true, from: 11.5, to: 52, labelAt: 16 },
    { name: 'Sagittarius–Carina Arm', rSun: 20, major: false, from: 13, to: 48, labelAt: 18.5 },
    { name: 'Norma–Outer Arm', rSun: 9.5, major: false, from: 9, to: 50, labelAt: 42 },
    { name: 'Orion Spur', rSun: 26, spur: true, from: 22.5, to: 29.5 }
  ];

  function mwArmXY(arm, rK, offK) {
    var theta = Math.PI / 2 - MW_K * Math.log(rK / arm.rSun);
    var px = ((rK + (offK || 0)) / 100) * MW_ART_N;
    return [MW_ART_N / 2 + px * Math.cos(theta), MW_ART_N / 2 + px * Math.sin(theta)];
  }

  function mwToCanvas(pt, gx, gy, mwPx, rot) {
    var k = mwPx / MW_ART_N;
    var vx = (pt[0] - MW_ART_N / 2) * k;
    var vy = (pt[1] - MW_ART_N / 2) * k;
    return [gx + vx * Math.cos(rot) - vy * Math.sin(rot), gy + vx * Math.sin(rot) + vy * Math.cos(rot)];
  }

  function getGalaxyArt() {
    if (galaxyArt) return galaxyArt;
    var N = MW_ART_N;
    var c = document.createElement('canvas');
    c.width = c.height = N;
    var g = c.getContext('2d');
    var img = g.createImageData(N, N);
    var d = img.data;
    var m = N / 2;
    var kpx = N / 100;
    var rnd = M.mulberry32(26000);
    var gs = function () { return (rnd() + rnd() + rnd() - 1.5) / 1.5; };

    function addPx(ix, iy, r, gr, b, a) {
      if (ix < 0 || ix >= N || iy < 0 || iy >= N) return;
      var idx = (iy * N + ix) << 2;
      d[idx] = Math.min(255, d[idx] + r * a);
      d[idx + 1] = Math.min(255, d[idx + 1] + gr * a);
      d[idx + 2] = Math.min(255, d[idx + 2] + b * a);
      d[idx + 3] = Math.min(255, d[idx + 3] + 255 * a);
    }

    /* Exponential disk of old stars */
    for (var i = 0; i < 28000; i++) {
      var rr = Math.min(-Math.log(Math.max(1e-5, rnd())) * 11 * kpx, m * 0.98);
      var tt = rnd() * Math.PI * 2;
      var x = (m + rr * Math.cos(tt)) | 0;
      var y = (m + rr * Math.sin(tt)) | 0;
      addPx(x, y, 255, 228, 195, 0.24);
    }

    /* Spiral arms + inner dust attenuation */
    MW_ARMS.forEach(function (arm) {
      var count = arm.spur ? 3500 : arm.major ? 16000 : 10000;
      var widthAt = function (k) { return (arm.spur ? 0.55 : arm.major ? 1.15 : 0.9) + 0.03 * k; };
      for (var j = 0; j < count; j++) {
        var k = arm.from + (arm.to - arm.from) * Math.pow(rnd(), arm.spur ? 1 : 1.25);
        var taper = Math.min(1, (k - arm.from) / (arm.spur ? 2 : 3), (arm.to - k) / (arm.spur ? 2 : 9));
        if (rnd() >= taper) continue;
        var w = widthAt(k);
        var pt = mwArmXY(arm, k, gs() * w);
        var px = pt[0] | 0;
        var py = pt[1] | 0;
        var blueBoost = rnd() < 0.16;
        if (blueBoost) addPx(px, py, 165, 202, 255, 0.8);
        else addPx(px, py, 215, 226, 255, 0.45);
      }
      var dustN = arm.spur ? 300 : 2400;
      for (var dj = 0; dj < dustN; dj++) {
        var dk = arm.from + (arm.to - arm.from) * rnd();
        var dw = widthAt(dk);
        var dpt = mwArmXY(arm, dk, -0.75 * dw + gs() * 0.28);
        var dx = dpt[0] | 0;
        var dy = dpt[1] | 0;
        for (var oy = -1; oy <= 1; oy++) {
          for (var ox = -1; ox <= 1; ox++) {
            var sx = dx + ox;
            var sy = dy + oy;
            if (sx < 0 || sx >= N || sy < 0 || sy >= N) continue;
            var didx = (sy * N + sx) << 2;
            d[didx] = (d[didx] * 0.78) | 0;
            d[didx + 1] = (d[didx + 1] * 0.78) | 0;
            d[didx + 2] = (d[didx + 2] * 0.78) | 0;
          }
        }
      }
    });

    g.putImageData(img, 0, 0);

    /* Smooth soft core, central bar, H-II knots, and Sagittarius A* */
    var disk = g.createRadialGradient(m, m, 0, m, m, m);
    disk.addColorStop(0, 'rgba(255,228,185,0.45)');
    disk.addColorStop(0.14, 'rgba(245,218,190,0.18)');
    disk.addColorStop(0.45, 'rgba(180,198,240,0.06)');
    disk.addColorStop(1, 'rgba(160,180,240,0)');
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = disk;
    g.fillRect(0, 0, N, N);

    g.save();
    g.translate(m, m);
    g.rotate(MW_BAR);
    g.scale(1, 0.36);
    var bar = g.createRadialGradient(0, 0, 0, 0, 0, 12.5 * kpx);
    bar.addColorStop(0, 'rgba(255,232,175,0.9)');
    bar.addColorStop(0.55, 'rgba(255,205,140,0.35)');
    bar.addColorStop(1, 'rgba(255,190,130,0)');
    g.fillStyle = bar;
    g.fillRect(-13 * kpx, -13 * kpx, 26 * kpx, 26 * kpx);
    g.restore();

    MW_ARMS.forEach(function (arm) {
      var knots = arm.spur ? 16 : arm.major ? 90 : 55;
      for (var n = 0; n < knots; n++) {
        var kk = arm.from + (arm.to - arm.from) * rnd();
        var w = (arm.spur ? 0.55 : arm.major ? 1.1 : 0.85) + 0.03 * kk;
        var pt = mwArmXY(arm, kk, gs() * 0.4 * w);
        var r = 2 + rnd() * 3.5;
        var gr = g.createRadialGradient(pt[0], pt[1], 0, pt[0], pt[1], r);
        if (rnd() < 0.55) {
          gr.addColorStop(0, 'rgba(255,115,175,0.45)');
          gr.addColorStop(1, 'rgba(255,115,175,0)');
        } else {
          gr.addColorStop(0, 'rgba(190,218,255,0.75)');
          gr.addColorStop(1, 'rgba(190,218,255,0)');
        }
        g.fillStyle = gr;
        g.fillRect(pt[0] - r, pt[1] - r, r * 2, r * 2);
      }
    });

    galaxyArt = c;
    return c;
  }

  /* Small copy of the Milky Way art for drawing galaxies a few dozen pixels wide
     (scaling the 1024 px original down that far shimmers). */
  function getGalaxySmall() {
    if (galaxySmall) return galaxySmall;
    var c = document.createElement('canvas');
    c.width = c.height = 160;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(getGalaxyArt(), 0, 0, 160, 160);
    galaxySmall = c;
    return c;
  }

  /* Periodic cosmic-web tile: a Voronoi skeleton (dark matter gathers on cell edges, galaxies
     pile up where edges meet). Each filament gets its own strength so some are bright highways
     and some faint threads, galaxies are sprinkled where the web is dense, and the result is
     softened so it reads as glowing gas rather than a wire mesh. */
  function getWebArt() {
    if (webArt) return webArt;
    var G = 320;
    var GRID = 5;
    var cellSize = G / GRID;
    var rnd = M.mulberry32(93000);
    var cells = Array.from({ length: GRID * GRID }, function () { return []; });
    for (var i = 0; i < 70; i++) {
      var sx = rnd() * G;
      var sy = rnd() * G;
      var cx = Math.floor(sx / cellSize) % GRID;
      var cy = Math.floor(sy / cellSize) % GRID;
      cells[cy * GRID + cx].push([sx, sy, 0.25 + 0.75 * rnd()]);
    }

    var small = document.createElement('canvas');
    small.width = small.height = G;
    var sg = small.getContext('2d');
    var img = sg.createImageData(G, G);
    var d = img.data;
    var dens = new Float32Array(G * G);

    for (var y = 0; y < G; y++) {
      var cy0 = Math.floor(y / cellSize);
      for (var x = 0; x < G; x++) {
        var cx0 = Math.floor(x / cellSize);
        var d1 = 1e9, d2 = 1e9, d3 = 1e9, w1 = 0, w2 = 0;
        for (var oy = -1; oy <= 1; oy++) {
          var ny = (cy0 + oy + GRID) % GRID;
          for (var ox = -1; ox <= 1; ox++) {
            var nx = (cx0 + ox + GRID) % GRID;
            var bucket = cells[ny * GRID + nx];
            for (var k = 0; k < bucket.length; k++) {
              var s = bucket[k];
              var dx = Math.abs(x - s[0]);
              if (dx > G * 0.5) dx = G - dx;
              var dy = Math.abs(y - s[1]);
              if (dy > G * 0.5) dy = G - dy;
              var dist2 = dx * dx + dy * dy;
              if (dist2 < d1) { d3 = d2; d2 = d1; w2 = w1; d1 = dist2; w1 = s[2]; }
              else if (dist2 < d2) { d3 = d2; d2 = dist2; w2 = s[2]; }
              else if (dist2 < d3) { d3 = dist2; }
            }
          }
        }
        var r1 = Math.sqrt(d1);
        var edge = Math.sqrt(d2) - r1;
        var knot = Math.sqrt(d3) - r1;
        var strand = Math.sqrt(w1 * w2);
        var fil = Math.exp(-edge / 2.6) * strand;
        var haze = Math.exp(-edge / 10) * 0.22 * strand;
        var node = Math.exp(-knot / 4.2);
        var lum = Math.min(1, fil * 0.6 + haze + node * 0.85);
        var warm = node / (node + fil + haze + 1e-6);
        dens[y * G + x] = lum;
        var idx = (y * G + x) << 2;
        d[idx] = Math.round(140 + 115 * warm);
        d[idx + 1] = Math.round(150 + 80 * warm);
        d[idx + 2] = Math.round(255 - 60 * warm);
        d[idx + 3] = Math.round(Math.pow(lum, 1.35) * 175);
      }
    }
    sg.putImageData(img, 0, 0);

    var OUT = 640;
    var k2 = OUT / G;
    var out = document.createElement('canvas');
    out.width = out.height = OUT;
    var og = out.getContext('2d');
    og.imageSmoothingEnabled = true;
    og.imageSmoothingQuality = 'high';
    if ('filter' in og) og.filter = 'blur(1.6px)';
    /* Draw the tile with its neighbours so the blur wraps and the pattern stays seamless. */
    for (var ty = -1; ty <= 1; ty++) {
      for (var tx = -1; tx <= 1; tx++) og.drawImage(small, tx * OUT, ty * OUT, OUT, OUT);
    }
    if ('filter' in og) og.filter = 'none';
    og.globalAlpha = 0.6;
    og.drawImage(small, 0, 0, OUT, OUT);
    og.globalAlpha = 1;

    /* Galaxies: points that crowd into the knots and line the filaments. */
    for (var p = 0; p < 9000; p++) {
      var px = rnd() * G;
      var py = rnd() * G;
      var rho = dens[(py | 0) * G + (px | 0)];
      if (rnd() > rho * rho) continue;
      var big = rnd() < 0.08;
      og.fillStyle = big ? 'rgba(255,238,215,0.9)' : 'rgba(225,230,255,' + (0.35 + 0.5 * rho) + ')';
      var sz = big ? 1.8 : 1;
      og.fillRect(px * k2 - sz / 2, py * k2 - sz / 2, sz, sz);
    }
    webArt = out;
    return out;
  }

  function ensureCmbImage() {
    if (cmbImg || cmbLoading) return;
    cmbLoading = true;
    var im = new Image();
    im.onload = function () {
      cmbImg = im;
      whenIdle(getCmbRing);
      scheduleDraw();
    };
    im.onerror = function () {
      cmbLoading = false;
    };
    im.src = '../../assets/images/cmb-planck-esa.jpg';
  }

  /* Build the big textures in idle time as the view approaches their scale, so zooming out
     doesn't hitch on a Chromebook the first time (the cosmic web is ~300 ms at 4× throttle). */
  function whenIdle(fn) {
    if (window.requestIdleCallback) window.requestIdleCallback(function () { fn(); }, { timeout: 2000 });
    else setTimeout(fn, 200);
  }
  var prewarmed = {};
  function prewarm(viewM) {
    if (viewM > 1.5e23 && !prewarmed.web) { prewarmed.web = true; whenIdle(getWebArt); }
    if (viewM > 5e24) ensureCmbImage();
  }

  /* Planck's all-sky map is an oval (Mollweide) picture of the whole sky. Wrap its middle band
     around the edge of the sphere: angle around the ring walks across the map, depth into the
     ring walks across latitude. The walk goes there and back (0 → 1 → 0) so there is no seam. */
  var CMB_RING_INNER = 0.86;
  function getCmbRing() {
    if (cmbRing) return cmbRing;
    if (!cmbImg || !cmbImg.naturalWidth) return null;
    var sw = 640;
    var sh = 320;
    var src = document.createElement('canvas');
    src.width = sw;
    src.height = sh;
    var sctx = src.getContext('2d');
    sctx.drawImage(cmbImg, 0, 0, sw, sh);
    var sd;
    try { sd = sctx.getImageData(0, 0, sw, sh).data; } catch (e) { return null; }

    var S = 900;
    var R = S / 2;
    var ring = document.createElement('canvas');
    ring.width = ring.height = S;
    var rg = ring.getContext('2d');
    var img = rg.createImageData(S, S);
    var d = img.data;
    var smooth = function (a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var dx = x + 0.5 - R;
        var dy = y + 0.5 - R;
        var rr = Math.sqrt(dx * dx + dy * dy) / R;
        if (rr < CMB_RING_INNER || rr > 1) continue;
        var t = (rr - CMB_RING_INNER) / (1 - CMB_RING_INNER);
        var u = (Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1;
        var tri = 1 - Math.abs(2 * u - 1);
        var v = 0.5 + (t - 0.5) * 0.6;
        var lat = (v - 0.5) * 2;
        var halfW = Math.sqrt(Math.max(0, 1 - lat * lat));
        var mx = 0.5 + (tri * 2 - 1) * 0.46 * halfW;
        var si = ((Math.min(sh - 1, (v * sh) | 0)) * sw + Math.min(sw - 1, (mx * sw) | 0)) << 2;
        var a = smooth(0, 0.45, t) * (1 - 0.35 * smooth(0.85, 1, t));
        var di = (y * S + x) << 2;
        d[di] = sd[si];
        d[di + 1] = sd[si + 1];
        d[di + 2] = sd[si + 2];
        d[di + 3] = Math.round(255 * a);
      }
    }
    rg.putImageData(img, 0, 0);
    cmbRing = ring;
    return ring;
  }

  /* ── Lazy Intro Stage SVG Loader ── */
  var INTRO_STAGES = INTRO_STAGE_FILES.map(function (row) {
    return { name: row[0], file: row[1], width: row[2], bg: '#0a0e18', img: null, requested: false };
  });

  function ensureIntroStage(idx) {
    for (var offset = 0; offset <= 2; offset++) {
      var i = idx + offset;
      if (i < 0 || i >= INTRO_STAGES.length) continue;
      var st = INTRO_STAGES[i];
      if (st.requested || !st.file) continue;
      st.requested = true;
      var img = new Image();
      img.onload = function () { scheduleDraw(); };
      img.src = '../../assets/images/pale-blue-dot/' + st.file;
      st.img = img;
    }
  }

  function withZoom(c2d, W, H, scaleVal, fn) {
    c2d.save();
    c2d.translate(W / 2, H / 2);
    c2d.scale(scaleVal, scaleVal);
    c2d.translate(-W / 2, -H / 2);
    fn();
    c2d.restore();
  }

  /* Where the drawn world hands over to the reference maps (New York State onward). */
  var MAP_FADE_IN = 1.5e5;
  var FIRST_MAP = 6;

  function drawIntroScene(c2d, W, H, viewM) {
    var n = INTRO_STAGES.length;
    if (window.PbdIntro && viewM < INTRO_STAGES[FIRST_MAP].width) {
      window.PbdIntro.prepare(viewM * 2.5);
      window.PbdIntro.draw(c2d, W, H, viewM);
      if (viewM > MAP_FADE_IN / 3) ensureIntroStage(FIRST_MAP);
      var mapAlpha = M.fade(viewM, MAP_FADE_IN, INTRO_STAGES[FIRST_MAP].width * 0.75);
      var mapStage = INTRO_STAGES[FIRST_MAP];
      if (mapAlpha > 0 && mapStage.img && mapStage.img.complete && mapStage.img.naturalWidth) {
        c2d.save();
        c2d.globalAlpha = mapAlpha;
        c2d.fillStyle = mapStage.bg;
        c2d.fillRect(0, 0, W, H);
        withZoom(c2d, W, H, 1.5, function () { c2d.drawImage(mapStage.img, 0, 0, W, H); });
        c2d.restore();
      }
      drawHereMarker(c2d, W, H, viewM);
      return;
    }
    var idx = 0;
    while (idx < n - 1 && viewM >= INTRO_STAGES[idx + 1].width) idx++;
    ensureIntroStage(idx);

    var lo = INTRO_STAGES[idx].width;
    var hi = idx + 1 < n ? INTRO_STAGES[idx + 1].width : INTRO_END_M;
    var f = M.fade(viewM, lo, hi);
    var stage = INTRO_STAGES[idx];

    c2d.fillStyle = stage.bg;
    c2d.fillRect(0, 0, W, H);
    var zoomScale = 1.5 - 0.5 * f;
    if (stage.img && stage.img.complete && stage.img.naturalWidth) {
      withZoom(c2d, W, H, zoomScale, function () { c2d.drawImage(stage.img, 0, 0, W, H); });
    }

    if (f > 0.7 && idx < n - 1) {
      var next = INTRO_STAGES[idx + 1];
      var t = (f - 0.7) / 0.3;
      if (next.img && next.img.complete && next.img.naturalWidth) {
        c2d.save();
        c2d.globalAlpha = t;
        withZoom(c2d, W, H, 1.5, function () { c2d.drawImage(next.img, 0, 0, W, H); });
        c2d.restore();
      }
    }

    drawHereMarker(c2d, W, H, viewM);
  }

  /* "You are here": hidden while the desk itself fills the view, then a small bright
     dot in a ring, so it marks the spot without covering the picture. */
  function drawHereMarker(c2d, W, H, viewM) {
    var a = M.fade(viewM, 3, 9);
    if (a <= 0) return;
    var cx = W / 2;
    var cy = H / 2;
    var glow = c2d.createRadialGradient(cx, cy, 0, cx, cy, 16);
    glow.addColorStop(0, 'rgba(255,214,120,' + (0.55 * a) + ')');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    c2d.fillStyle = glow;
    c2d.beginPath();
    c2d.arc(cx, cy, 16, 0, Math.PI * 2);
    c2d.fill();
    c2d.strokeStyle = 'rgba(30,24,10,' + (0.55 * a) + ')';
    c2d.lineWidth = 3.5;
    c2d.beginPath();
    c2d.arc(cx, cy, 8, 0, Math.PI * 2);
    c2d.stroke();
    c2d.strokeStyle = 'rgba(255,224,150,' + a + ')';
    c2d.lineWidth = 1.8;
    c2d.stroke();
    c2d.fillStyle = 'rgba(255,232,170,' + a + ')';
    c2d.beginPath();
    c2d.arc(cx, cy, 2.6, 0, Math.PI * 2);
    c2d.fill();
  }

  /* ── Dependency-Free WebGL 1 Ray-Traced Earth Globe (+ 2D Shaded Fallback) ── */
  var earthRenderer = null;
  var earthRendererFailed = false;
  var spinAngle = 0.8;
  var spinPaused = prefersReducedMotion;

  function createEarthRenderer() {
    if (earthRenderer || earthRendererFailed || !modelLayer) return earthRenderer;
    var glCanvas = document.createElement('canvas');
    var gl = glCanvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    var isSoftware = false;
    if (gl) {
      var dbg = gl.getExtension('WEBGL_debug_renderer_info');
      var ren = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
      isSoftware = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(ren));
    }
    if (!gl || isSoftware) {
      /* Lightweight 2D shaded texture fallback for headless/software environments */
      var dayImg = new Image();
      var ready = false;
      dayImg.onload = function () { ready = true; scheduleDraw(); };
      dayImg.src = TEX_BASE + 'earth-day-1k.webp';
      earthRenderer = {
        mode: '2d',
        isReady: function () { return ready; },
        resize: function () {},
        hide: function () { modelLayer.style.display = 'none'; },
        render: function () {},
        drawFallback: function (c2d, x, y, rPx) {
          if (!ready) return false;
          c2d.save();
          c2d.beginPath();
          c2d.arc(x, y, rPx, 0, Math.PI * 2);
          c2d.clip();
          var shift = ((spinAngle / (Math.PI * 2)) % 1 + 1) % 1;
          var texW = rPx * 4;
          var x0 = x - rPx - shift * texW * 0.5;
          c2d.drawImage(dayImg, x0, y - rPx, texW, rPx * 2);
          c2d.drawImage(dayImg, x0 + texW, y - rPx, texW, rPx * 2);
          /* Solar terminator shading from Sun's direction */
          var sunAng = Math.atan2(-EARTH_POS[1], -EARTH_POS[0]);
          var lx = Math.cos(sunAng);
          var ly = -Math.sin(sunAng);
          var shade = c2d.createRadialGradient(x + lx * rPx * 0.55, y + ly * rPx * 0.55, rPx * 0.15, x - lx * rPx * 0.25, y - ly * rPx * 0.25, rPx * 1.45);
          shade.addColorStop(0, 'rgba(255,255,255,0)');
          shade.addColorStop(0.58, 'rgba(20,30,60,0.22)');
          shade.addColorStop(1, 'rgba(2,5,18,0.88)');
          c2d.fillStyle = shade;
          c2d.fillRect(x - rPx - 2, y - rPx - 2, rPx * 2 + 4, rPx * 2 + 4);
          c2d.restore();
          /* Rayleigh blue limb crescent */
          var limb = c2d.createRadialGradient(x, y, rPx * 0.9, x, y, rPx * 1.12);
          limb.addColorStop(0, 'rgba(80,160,255,0)');
          limb.addColorStop(0.55, 'rgba(100,180,255,0.34)');
          limb.addColorStop(1, 'rgba(80,160,255,0)');
          c2d.fillStyle = limb;
          c2d.beginPath();
          c2d.arc(x, y, rPx * 1.12, 0, Math.PI * 2);
          c2d.fill();
          return true;
        }
      };
      return earthRenderer;
    }

    var derivs = gl.getExtension('OES_standard_derivatives');
    var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    var PREC = hp && hp.precision > 0 ? 'precision highp float;\n' : 'precision mediump float;\n';
    var DERIV = derivs ? '#extension GL_OES_standard_derivatives : enable\n#define HAS_D 1\n' : '';

    var vsSrc = 'attribute vec2 aP; varying vec2 vP; void main(){ vP = aP; gl_Position = vec4(aP, 0.0, 1.0); }';
    var fsSrc = DERIV + PREC + [
      'varying vec2 vP;',
      'uniform vec3 uSun;',
      'uniform float uSpin;',
      'uniform sampler2D uDay, uNight, uCloud;',
      'const float PI = 3.14159265;',
      'vec3 lin(vec3 c){ return c * c; }',
      'void main(){',
      '  vec2 p = vP * 1.12;',
      '  float r2 = dot(p, p);',
      '  if (r2 > 1.18) { gl_FragColor = vec4(0.0); return; }',
      '  if (r2 >= 1.0) {',
      '    float r = sqrt(r2);',
      '    float h = (r - 1.0) / 0.18;',
      '    float dens = exp(-h * 4.5);',
      '    vec3 limbN = vec3(p / r, 0.0);',
      '    float sunT = smoothstep(-0.35, 0.35, dot(limbN, uSun));',
      '    vec3 ac = mix(vec3(1.0, 0.45, 0.2), vec3(0.32, 0.62, 1.0), smoothstep(-0.15, 0.45, dot(limbN, uSun)));',
      '    float a = dens * sunT * 0.72;',
      '    gl_FragColor = vec4(ac * a, a);',
      '    return;',
      '  }',
      '  float z = sqrt(max(0.0, 1.0 - r2));',
      '  vec3 n = vec3(p.x, p.y, z);',
      '  /* Rotate around axial tilt (23.44 deg) + spin */',
      '  float tilt = 0.409;',
      '  float ct = cos(tilt), st = sin(tilt);',
      '  vec3 nT = vec3(n.x, n.y * ct - n.z * st, n.y * st + n.z * ct);',
      '  float cs = cos(uSpin), ss = sin(uSpin);',
      '  vec3 b = vec3(nT.x * cs + nT.z * ss, nT.y, -nT.x * ss + nT.z * cs);',
      '  float u = atan(b.z, b.x) / (2.0 * PI) + 0.5;',
      '  float v = 0.5 - asin(clamp(b.y, -1.0, 1.0)) / PI;',
      '#ifdef HAS_D',
      '  float u2 = fract(u + 0.5) - 0.5;',
      '  u = fwidth(u) <= fwidth(u2) + 1e-6 ? u : u2;',
      '#endif',
      '  vec3 alb = lin(texture2D(uDay, vec2(u, v)).rgb);',
      '  vec3 nightC = lin(texture2D(uNight, vec2(u, v)).rgb);',
      '  float cloud = texture2D(uCloud, vec2(fract(u + 0.02), v)).r;',
      '  float ndl = dot(n, uSun);',
      '  float lit = smoothstep(-0.04, 0.22, ndl) * max(ndl, 0.0) * 0.55 + max(ndl, 0.0) * 0.55;',
      '  float ocean = smoothstep(0.005, 0.035, alb.b - max(alb.r, alb.g)) * (1.0 - cloud);',
      '  vec3 hvec = normalize(uSun + vec3(0.0, 0.0, 1.0));',
      '  vec3 col = alb * lit;',
      '  col += vec3(1.0, 0.92, 0.78) * pow(max(dot(n, hvec), 0.0), 80.0) * ocean * 1.4;',
      '  col = mix(col, vec3(0.95) * lit, cloud * 0.88);',
      '  float dark = 1.0 - smoothstep(-0.18, 0.04, ndl);',
      '  col += nightC * vec3(1.0, 0.76, 0.45) * dark * (1.0 - cloud * 0.82) * 1.55;',
      '  float mu = max(n.z, 0.0);',
      '  float haze = clamp(0.04 + 0.82 * pow(1.0 - mu, 3.0), 0.0, 1.0);',
      '  float dusk = smoothstep(-0.14, 0.04, ndl) * (1.0 - smoothstep(0.04, 0.42, ndl));',
      '  vec3 ac = mix(vec3(0.28, 0.56, 1.0), vec3(1.0, 0.44, 0.18), dusk * 0.65);',
      '  col = mix(col, ac, haze * smoothstep(-0.2, 0.35, ndl) * 0.52);',
      '  gl_FragColor = vec4(sqrt(1.0 - exp(-col * 1.35)), 1.0);',
      '}'
    ].join('\n');

    function compile(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    }

    var prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (err) {
      earthRendererFailed = true;
      return null;
    }

    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var locP = gl.getAttribLocation(prog, 'aP');
    gl.enableVertexAttribArray(locP);
    gl.vertexAttribPointer(locP, 2, gl.FLOAT, false, 0, 0);

    var loadedCount = 0;
    function loadTex(unit, file) {
      var tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([16, 32, 64, 255]));
      var im = new Image();
      im.onload = function () {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        loadedCount++;
        scheduleDraw();
      };
      im.src = TEX_BASE + file;
      return tex;
    }

    loadTex(0, 'earth-day-1k.webp');
    loadTex(1, 'earth-night-1k.webp');
    loadTex(2, 'earth-clouds-1k.webp');
    gl.uniform1i(gl.getUniformLocation(prog, 'uDay'), 0);
    gl.uniform1i(gl.getUniformLocation(prog, 'uNight'), 1);
    gl.uniform1i(gl.getUniformLocation(prog, 'uCloud'), 2);
    var uSun = gl.getUniformLocation(prog, 'uSun');
    var uSpin = gl.getUniformLocation(prog, 'uSpin');

    modelLayer.innerHTML = '';
    modelLayer.appendChild(glCanvas);

    var cssW = 0;
    var cssH = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    earthRenderer = {
      mode: 'webgl',
      isReady: function () { return loadedCount >= 2; },
      resize: function (w, h) {
        cssW = w;
        cssH = h;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        glCanvas.width = Math.max(1, Math.round(w * dpr));
        glCanvas.height = Math.max(1, Math.round(h * dpr));
      },
      hide: function () {
        if (modelLayer.style.display !== 'none') modelLayer.style.display = 'none';
      },
      render: function (x, y, diamPx) {
        if (loadedCount < 2 || !cssW || !cssH) return false;
        if (modelLayer.style.display !== 'block') modelLayer.style.display = 'block';
        var boxPx = Math.round(diamPx * 1.12 * dpr);
        var cx = Math.round(x * dpr);
        var cy = Math.round((cssH - y) * dpr);
        var left = cx - (boxPx >> 1);
        var bottom = cy - (boxPx >> 1);

        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(0, 0, glCanvas.width, glCanvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        /* Real ecliptic Sun direction mapped into Earth camera view */
        var sunAng = Math.atan2(-EARTH_POS[1], -EARTH_POS[0]);
        var sx = Math.cos(sunAng);
        var sy = Math.sin(sunAng);
        var sz = Math.sin(SUBSOLAR[1]) * 0.65 + 0.35;
        var sl = Math.hypot(sx, sy, sz) || 1;
        gl.uniform3f(uSun, sx / sl, sy / sl, sz / sl);
        gl.uniform1f(uSpin, spinAngle);

        gl.viewport(left, bottom, boxPx, boxPx);
        gl.scissor(Math.max(0, left), Math.max(0, bottom), boxPx, boxPx);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.SCISSOR_TEST);
        return true;
      }
    };
    return earthRenderer;
  }

  /* ── Glow sprite cache for stars ── */
  var glowSprites = new Map();
  function glowSprite(color) {
    if (glowSprites.has(color)) return glowSprites.get(color);
    var c = document.createElement('canvas');
    c.width = c.height = 20;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(10, 10, 0, 10, 10, 10);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 20, 20);
    glowSprites.set(color, c);
    return c;
  }

  function dotField(c2d, points, ox, oy, scaleVal, alpha, rgb, size, lo, hi) {
    if (alpha <= 0.01) return;
    var W2 = W;
    var H2 = H;
    for (var lvl = 0; lvl < 4; lvl++) {
      c2d.beginPath();
      for (var i = 0; i < points.length; i++) {
        var pt = points[i];
        if (Math.min(3, Math.floor(pt[2] * 4)) !== lvl) continue;
        var px = ox + pt[0] * scaleVal;
        var py = oy - pt[1] * scaleVal;
        if (px < -2 || px > W2 + 2 || py < -2 || py > H2 + 2) continue;
        c2d.rect(px - size / 2, py - size / 2, size, size);
      }
      c2d.fillStyle = 'rgba(' + rgb + ',' + ((lo + ((hi - lo) * (lvl + 0.5)) / 4) * alpha) + ')';
      c2d.fill();
    }
  }

  /* ── Cached DOM Refs & Render State ── */
  var uiCache = {
    scaleText: '',
    scaleTitle: '',
    panelScale: '',
    panelMs: '',
    msText: '',
    ctxText: '',
    panelLight: '',
    panelAng: '',
    panelFlux: '',
    immersive: null
  };
  var panelScaleEl = document.getElementById('pbd-scale-value-panel');
  var panelMsEl = document.getElementById('pbd-milestone-panel');
  var panelLightEl = document.getElementById('pbd-light-panel');
  var panelAngEl = document.getElementById('pbd-ang-panel');
  var panelFluxEl = document.getElementById('pbd-flux-panel');
  var contextEl = document.getElementById('pbd-context');
  var citeEl = document.getElementById('pbd-speech-cite');
  var jumpButtons = Array.prototype.slice.call(document.querySelectorAll('.pbd-jump-btn[data-jump-m]'));

  var W = 0;
  var H = 0;
  var frame = 0;
  var lastViewM = 1.5;
  var earthModelActive = false;
  var flareActive = false;

  function resize() {
    W = Math.max(300, wrap.clientWidth);
    H = Math.max(280, Math.min(500, wrap.clientHeight || Math.round(W * 0.5)));
    /* Draw at the screen's pixel density (capped at 2×) so the scenes stay sharp on
       Retina laptops and projectors; everything below still works in CSS pixels. */
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    if (earthRenderer) earthRenderer.resize(W, H);
    draw();
  }

  function draw() {
    if (!W || !H) return;
    var s = parseFloat(slider.value);
    var viewM = M.sliderToMeters(s);
    lastViewM = viewM;
    frame++;
    if (!spinPaused) spinAngle += 0.0042;

    var scale = W / viewM;
    var cx0 = W / 2;
    var cy0 = H / 2;
    var toX = function (p) { return cx0 + (p[0] - EARTH_POS[0]) * scale; };
    var toY = function (p) { return cy0 - (p[1] - EARTH_POS[1]) * scale; };
    var onCanvas = function (x, y, pad) { return x > -pad && x < W + pad && y > -pad && y < H + pad; };
    var notes = new Set();
    var earthBoost = 0;
    earthModelActive = false;
    flareActive = false;

    var placed = [];
    function label(text, x, y, alpha, color) {
      if (alpha <= 0.02) return;
      ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
      var w = ctx.measureText(text).width;
      var box = [x - w / 2 - 3, y - 12, x + w / 2 + 3, y + 3];
      if (box[0] < 2 || box[2] > W - 2 || box[1] < 2 || box[3] > H - 40) return;
      if (placed.some(function (b) { return box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]; })) return;
      placed.push(box);
      ctx.fillStyle = color || ('rgba(185,210,255,' + alpha + ')');
      ctx.globalAlpha = color ? alpha : 1;
      ctx.textAlign = 'center';
      ctx.fillText(text, x, y);
      ctx.globalAlpha = 1;
    }

    function dot(x, y, trueR, color, minR) {
      var r = trueR * scale;
      var drawR = Math.max(r, minR || 1.5);
      if (drawR > r * 1.5) notes.add('dots');
      ctx.beginPath();
      ctx.arc(x, y, drawR, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      return r;
    }

    if (viewM < INTRO_END_M) {
      drawIntroScene(ctx, W, H, viewM);
      if (earthRenderer) earthRenderer.hide();
    } else {
      if (viewM >= 5e6 && !earthRenderer && !earthRendererFailed) {
        createEarthRenderer();
        if (earthRenderer) earthRenderer.resize(W, H);
      }

      var bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#000008');
      bgGrad.addColorStop(1, '#020512');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      /* Distant starfield */
      var skyAlpha = M.fade(viewM, 3e16, 3e15);
      if (skyAlpha > 0) {
        var zoomEffect = Math.min(1, M.fade(viewM, INTRO_END_M, 3e15)) * 0.6;
        for (var i = 0; i < STARS.length; i++) {
          var st = STARS[i];
          var sx = st.x * W + (st.x - 0.5) * zoomEffect * st.z * W * 0.085;
          var sy = st.y * H + (st.y - 0.5) * zoomEffect * st.z * H * 0.085;
          if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
          ctx.beginPath();
          ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(205, 220, 255, ' + (st.a * skyAlpha) + ')';
          ctx.fill();
        }
      }

      prewarm(viewM);

      /* Cosmic Web */
      var webAlpha = M.fade(viewM, 1.5e24, 8e24);
      var obsPx = OBSERVABLE_R * scale;
      if (webAlpha > 0) {
        var wArt = getWebArt();
        /* Below ~170 px a real cell is too small to read, so the texture stops shrinking:
           the pattern is typical, not a survey map (the note under the view says so). */
        var tilePx = Math.max(WEB_TILE_M * scale, 170);
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx0, cy0, obsPx, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalCompositeOperation = 'lighter';
        /* One pattern layer: a second copy at another scale hid the repeat better but cost
           ~17 ms a frame at 4× CPU throttle, which the journey animation can't spare. */
        var pat = ctx.createPattern(wArt, 'repeat');
        if (pat) {
          if (pat.setTransform) {
            pat.setTransform(new DOMMatrix().translate(cx0, cy0).scale(tilePx / wArt.width));
          }
          ctx.globalAlpha = webAlpha * 0.78;
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, W, H);
        }
        /* Looking outward is looking back in time: the web thins toward the edge, through the
           first galaxies and the dark ages, to the glowing wall of the CMB. */
        if (obsPx < Math.hypot(W, H)) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
          var back = ctx.createRadialGradient(cx0, cy0, obsPx * 0.5, cx0, cy0, obsPx * 0.9);
          back.addColorStop(0, 'rgba(1,3,12,0)');
          back.addColorStop(1, 'rgba(1,3,12,0.97)');
          ctx.fillStyle = back;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
        notes.add('web');
      }

      /* Milky Way */
      var mwPx = MILKY_WAY_D * scale;
      var mwAlpha = Math.min(M.fade(viewM, 3e19, 3e20), M.fade(viewM, 3e24, 3e23));
      if (mwAlpha > 0) {
        var gx = toX(GALACTIC_CENTER);
        var gy = toY(GALACTIC_CENTER);
        var rot = Math.atan2(cy0 - gy, cx0 - gx) - Math.PI / 2;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (mwPx < 180) {
          /* From far away a galaxy is mostly its glow: give the small Milky Way a bulge and halo. */
          var glowR = Math.max(mwPx * 0.6, 5);
          var mwGlow = ctx.createRadialGradient(gx, gy, 0, gx, gy, glowR);
          mwGlow.addColorStop(0, 'rgba(255,236,205,' + (0.85 * mwAlpha) + ')');
          mwGlow.addColorStop(0.22, 'rgba(235,215,240,' + (0.32 * mwAlpha) + ')');
          mwGlow.addColorStop(1, 'rgba(170,185,255,0)');
          ctx.fillStyle = mwGlow;
          ctx.beginPath();
          ctx.arc(gx, gy, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        if (mwPx > 3) {
          ctx.globalAlpha = mwAlpha;
          ctx.translate(gx, gy);
          ctx.rotate(rot);
          ctx.drawImage(mwPx > 200 ? getGalaxyArt() : getGalaxySmall(), -mwPx / 2, -mwPx / 2, mwPx, mwPx);
        }
        ctx.restore();
        var partsAlpha = mwAlpha * M.fade(viewM, 2.5e21, 9e20);
        if (partsAlpha > 0) {
          MW_ARMS.forEach(function (arm) {
            if (!arm.labelAt) return;
            var pt = mwToCanvas(mwArmXY(arm, arm.labelAt), gx, gy, mwPx, rot);
            label(arm.name, pt[0], pt[1], partsAlpha * 0.85, 'rgb(205,215,255)');
          });
          if (onCanvas(gx, gy, 0)) {
            label('Sagittarius A*: black hole, 4 million Suns', gx, gy + 18, partsAlpha * 0.9, 'rgb(255,226,180)');
          }
        }
        label('Milky Way', gx, gy - Math.max(mwPx * 0.5, 4) - 6, mwAlpha * M.fade(viewM, 1e24, 1e23));
        notes.add('galaxy');
      }

      /* Local Group */
      var lgRingAlpha = Math.min(M.fade(viewM, 3e22, 1.2e23), M.fade(viewM, 3e24, 8e23));
      if (lgRingAlpha > 0) {
        var lgx = toX(LOCAL_GROUP.pos);
        var lgy = toY(LOCAL_GROUP.pos);
        var lgr = LOCAL_GROUP.r * scale;
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(150,175,255,' + (0.4 * lgRingAlpha) + ')';
        ctx.beginPath();
        ctx.arc(lgx, lgy, lgr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        label('Local Group: 80+ galaxies', lgx, lgy - lgr - 8, lgRingAlpha);
      }

      var lgAlpha = Math.min(M.fade(viewM, 4e20, 4e21), M.fade(viewM, 3e25, 3e24));
      if (lgAlpha > 0) {
        GALAXIES.forEach(function (gal, gi) {
          var x = toX(gal.pos);
          var y = toY(gal.pos);
          if (!onCanvas(x, y, 200)) return;
          var trueRx = (gal.d * scale) / 2;
          var rx = Math.max(trueRx, gal.dwarf ? 1.6 : 2.6);
          var ry = Math.max(rx * gal.ratio, 1);
          if (rx > trueRx * 1.5) notes.add('dots');
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.translate(x, y);
          ctx.rotate(gal.angle);
          ctx.scale(1, ry / rx);
          /* Glow in the galaxy's own frame (it was built in screen space before the translate,
             which left it hundreds of pixels away and every galaxy invisible). */
          var haloR = rx * (gal.dwarf ? 1.4 : 1.25);
          var g = ctx.createRadialGradient(0, 0, 0, 0, 0, haloR);
          g.addColorStop(0, 'rgba(' + gal.color + ',' + (0.95 * lgAlpha) + ')');
          g.addColorStop(0.3, 'rgba(' + gal.color + ',' + (0.38 * lgAlpha) + ')');
          g.addColorStop(1, 'rgba(' + gal.color + ',0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, haloR, 0, Math.PI * 2);
          ctx.fill();
          if (gal.kind === 'spiral' && rx > 5) {
            /* Spirals reuse the Milky Way artwork, tilted by their axis ratio. */
            ctx.globalAlpha = lgAlpha * 0.9;
            ctx.rotate(gi * 1.7);
            ctx.drawImage(rx > 100 ? getGalaxyArt() : getGalaxySmall(), -rx, -rx, rx * 2, rx * 2);
          } else if (gal.kind === 'irregular' && rx > 3) {
            /* Irregulars are lumpy: a few star-forming knots off centre. */
            var kr = M.mulberry32(500 + gi);
            for (var kn = 0; kn < 6; kn++) {
              var ka = kr() * Math.PI * 2;
              var kd = kr() * rx * 0.65;
              var ks = rx * (0.18 + kr() * 0.22);
              var kx = Math.cos(ka) * kd;
              var ky = Math.sin(ka) * kd;
              var kg = ctx.createRadialGradient(kx, ky, 0, kx, ky, ks);
              var pink = kn % 3 === 0;
              kg.addColorStop(0, (pink ? 'rgba(255,150,200,' : 'rgba(215,225,255,') + (0.5 * lgAlpha) + ')');
              kg.addColorStop(1, 'rgba(215,225,255,0)');
              ctx.fillStyle = kg;
              ctx.beginPath();
              ctx.arc(kx, ky, ks, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
          var show = lgAlpha * (gal.major ? M.fade(viewM, 1e24, 3e23) : M.fade(viewM, 3e22, 3e21));
          label(gal.name, x, y - Math.max(ry, 3) - 6, show);
        });
      }

      /* Galaxy Groups and Clusters */
      CLUSTERS.forEach(function (cl) {
        var a = Math.min(M.fade(viewM, cl.dist * 0.25, cl.dist), M.fade(viewM, cl.dist * 60, cl.dist * 15));
        if (a <= 0) return;
        var x = toX(cl.pos);
        var y = toY(cl.pos);
        var cr = (cl.d * scale) / 2;
        if (!onCanvas(x, y, cr + 10)) return;
        var haze = ctx.createRadialGradient(x, y, 0, x, y, Math.max(cr, 3));
        haze.addColorStop(0, 'rgba(200,190,255,' + (0.24 * a) + ')');
        haze.addColorStop(1, 'rgba(200,190,255,0)');
        ctx.fillStyle = haze;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(cr, 3), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(235,222,255,' + (0.78 * a) + ')';
        cl.members.forEach(function (mem) {
          ctx.fillRect(x + mem[0] * cl.d * scale - mem[2] / 2, y + mem[1] * cl.d * scale - mem[2] / 2, mem[2], mem[2]);
        });
        if (cr < 2) notes.add('dots');
        if (viewM < cl.dist * (cl.major ? 14 : 5)) label(cl.name, x, y - Math.max(cr, 3) - 6, a);
      });

      /* Laniakea Supercluster */
      var lanAlpha = Math.min(M.fade(viewM, 1.2e24, 5e24), M.fade(viewM, 1.2e26, 3e25));
      if (lanAlpha > 0) {
        var lnx = toX(LANIAKEA.pos);
        var lny = toY(LANIAKEA.pos);
        var lnr = LANIAKEA.r * scale;
        ctx.save();
        ctx.beginPath();
        for (var li = 0; li <= 120; li++) {
          var lt = (li / 120) * Math.PI * 2;
          var lrr = lnr * (1 + 0.14 * Math.sin(3 * lt + 1) + 0.08 * Math.sin(5 * lt + 2.3) + 0.05 * Math.sin(9 * lt));
          var lpx = lnx + lrr * Math.cos(lt);
          var lpy = lny + lrr * Math.sin(lt);
          if (li) ctx.lineTo(lpx, lpy); else ctx.moveTo(lpx, lpy);
        }
        ctx.fillStyle = 'rgba(120,150,255,' + (0.06 * lanAlpha) + ')';
        ctx.fill();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = 'rgba(150,180,255,' + (0.55 * lanAlpha) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        label('Laniakea Supercluster: our home', lnx, lny - lnr * 1.15 - 8, lanAlpha, 'rgb(190,205,255)');
        notes.add('laniakea');
      }

      /* Nearby Stars + Local Bubble (~300 ly cavity) */
      var bubbleAlpha = Math.min(M.fade(viewM, 8e17, 3e18), M.fade(viewM, 6e19, 2e19));
      if (bubbleAlpha > 0) {
        var bRad = 150 * LY * scale;
        if (bRad > 18 && bRad < W * 2.5) {
          ctx.save();
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = 'rgba(130,190,255,' + (0.25 * bubbleAlpha) + ')';
          ctx.beginPath();
          ctx.arc(cx0, cy0, bRad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          label('Local Bubble (~300 ly cavity)', cx0, cy0 - bRad - 6, bubbleAlpha * 0.8);
        }
      }

      if (viewM > 3e15 && viewM < 3e22) {
        STARS_NEAR.forEach(function (st) {
          var d = st.ly * LY;
          var starAlpha = Math.min(M.fade(viewM, d * 0.12, d * 0.5), M.fade(viewM, d * 90, d * 25));
          if (starAlpha <= 0) return;
          var x = toX(st.pos);
          var y = toY(st.pos);
          if (!onCanvas(x, y, 6)) return;
          ctx.globalAlpha = starAlpha;
          ctx.drawImage(glowSprite(st.color), x - 5, y - 5, 10, 10);
          dot(x, y, 0, st.color, 1.4);
          ctx.globalAlpha = 1;
          var distPx = Math.hypot(x - cx0, y - cy0);
          if (distPx > 16 && viewM < d * (st.major ? 30 : 10)) label(st.name, x, y - 9, starAlpha * 0.9);
        });
      }

      /* Heliosphere */
      var helioAlpha = Math.min(M.fade(viewM, 5e13, 2.5e14), M.fade(viewM, 1.5e16, 3e15));
      if (helioAlpha > 0) {
        var hsx = toX([0, 0]);
        var hsy = toY([0, 0]);
        var trace = function (pts) {
          ctx.beginPath();
          pts.forEach(function (pt, idx) {
            var px = hsx + pt[0] * scale;
            var py = hsy - pt[1] * scale;
            if (idx) ctx.lineTo(px, py); else ctx.moveTo(px, py);
          });
          ctx.closePath();
        };
        var hpR = 121 * AU * scale;
        var hg = ctx.createRadialGradient(hsx, hsy, hpR * 0.4, hsx, hsy, hpR * 2.2);
        hg.addColorStop(0, 'rgba(90,150,255,' + (0.03 * helioAlpha) + ')');
        hg.addColorStop(1, 'rgba(90,150,255,' + (0.12 * helioAlpha) + ')');
        trace(HELIOPAUSE);
        ctx.fillStyle = hg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,185,255,' + (0.5 * helioAlpha) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.save();
        ctx.setLineDash([3, 4]);
        trace(TERMINATION_SHOCK);
        ctx.strokeStyle = 'rgba(150,200,255,' + (0.32 * helioAlpha) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
        notes.add('helio');
        if (hpR > 55) {
          var nx = hsx + Math.cos(HELIO_NOSE) * hpR;
          var ny = hsy - Math.sin(HELIO_NOSE) * hpR;
          label("Heliopause: the Sun's wind ends here", nx, ny + (ny > hsy ? 22 : -10), helioAlpha, 'rgb(170,205,255)');
          var tx = hsx - Math.cos(HELIO_NOSE) * hpR * 2.6;
          var ty = hsy + Math.sin(HELIO_NOSE) * hpR * 2.6;
          label('Heliotail', tx, ty, helioAlpha * 0.8, 'rgb(150,185,240)');
          var tsR = 94 * AU * scale;
          var tsx = hsx + Math.cos(HELIO_NOSE + 0.5) * tsR;
          var tsy = hsy - Math.sin(HELIO_NOSE + 0.5) * tsR;
          if (tsR > 110) label('Termination shock', tsx, tsy + (tsy > hsy ? 16 : -6), helioAlpha * 0.75, 'rgb(160,195,245)');
        }
      }

      /* Oort Cloud */
      var oortAlpha = Math.min(M.fade(viewM, 3e14, 3e15), M.fade(viewM, 1e18, 1e17));
      if (oortAlpha > 0) {
        var osx = toX([0, 0]);
        var osy = toY([0, 0]);
        dotField(ctx, OORT, osx, osy, scale, oortAlpha, '170,205,255', 1.6, 0.35, 0.85);
        label('Oort Cloud (predicted)', osx, osy - 30000 * AU * scale, oortAlpha * M.fade(viewM, 3e17, 3e16));
      }

      var sunX = toX([0, 0]);
      var sunY = toY([0, 0]);
      var flareAlpha = Math.min(M.fade(viewM, PBD_ZONE.flareIn, PBD_ZONE.flareFull), M.fade(viewM, PBD_ZONE.flareOut, PBD_ZONE.flareHold));
      flareActive = flareAlpha > 0.25;
      var calm = 1 - 0.65 * flareAlpha;

      /* Planetary orbits */
      var orbitAlpha = M.fade(viewM, 3e14, 3e13);
      if (orbitAlpha > 0) {
        PLANETS.concat([PLUTO]).forEach(function (p) {
          var aPx = p.a * AU * scale;
          if (aPx < 4 || aPx > W * 4) return;
          var bPx = aPx * Math.sqrt(1 - p.e * p.e);
          var w = p.w * D2R;
          var ex = sunX - Math.cos(w) * p.e * aPx;
          var ey = sunY + Math.sin(w) * p.e * aPx;
          ctx.save();
          if (p === PLUTO) ctx.setLineDash([2, 4]);
          ctx.beginPath();
          ctx.ellipse(ex, ey, aPx, bPx, -w, 0, Math.PI * 2);
          ctx.strokeStyle = p.name === 'Earth'
            ? 'rgba(110,170,255,' + (0.45 * orbitAlpha) + ')'
            : 'rgba(120,140,200,' + ((p === PLUTO ? 0.3 * calm : 0.22) * orbitAlpha) + ')';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();
        });
      }

      /* Asteroid Belt (with Kirkwood Gaps, Hildas, Trojans) & Kuiper Belt */
      var beltCalm = 1 - 0.9 * flareAlpha;
      var astAlpha = Math.min(M.fade(viewM, 1.5e11, 6e11), M.fade(viewM, 3e13, 7e12)) * beltCalm;
      dotField(ctx, ASTEROIDS, sunX, sunY, scale, astAlpha * 0.85, '215,195,165', 1.3, 0.3, 0.85);
      if (astAlpha > 0.3 && viewM > 4e11 && viewM < 5e12 && flareAlpha < 0.3) {
        label('Asteroid Belt (with Kirkwood gaps)', sunX, sunY - 2.7 * AU * scale - 4, astAlpha, 'rgb(220,200,170)');
        var jl = jupLon + Math.PI / 3;
        if (viewM > 1e12) label('Trojans', sunX + Math.cos(jl) * 5.2 * AU * scale, sunY - Math.sin(jl) * 5.2 * AU * scale - 8, astAlpha * 0.8, 'rgb(220,200,170)');
      }

      var kbAlpha = Math.min(M.fade(viewM, 1.5e12, 6e12), M.fade(viewM, 3e15, 6e14)) * beltCalm;
      dotField(ctx, KUIPER, sunX, sunY, scale, kbAlpha * 0.7, '170,195,235', 1.3, 0.3, 0.85);
      if (kbAlpha > 0.25 && 46 * AU * scale > 45 && flareAlpha < 0.3) {
        label('Kuiper Belt: icy worlds', sunX, sunY + 46 * AU * scale + 14, kbAlpha, 'rgb(175,200,240)');
      }

      /* Voyager 1 NAC multi-spectral scattered-light reconstruction */
      if (flareAlpha > 0) {
        notes.add('flare');
        ctx.save();
        var toEarth = Math.atan2(cy0 - sunY, cx0 - sunX);
        var bands = [
          { angle: -0.05, spreadFrac: 0.085, rgb: '215,195,165', bright: 0.24, len: W * 1.45 },
          { angle: 0.06, spreadFrac: 0.055, rgb: '175,205,230', bright: 0.28, len: W * 1.32 },
          { angle: 0.28, spreadFrac: 0.048, rgb: '210,175,140', bright: 0.16, len: W * 1.05 },
          { angle: -0.38, spreadFrac: 0.042, rgb: '190,210,240', bright: 0.13, len: W * 0.9 }
        ];
        for (var bi = 0; bi < 7; bi++) {
          bands.push({
            angle: -0.26 + bi * 0.08 + Math.sin(bi * 12.9) * 0.025,
            spreadFrac: 0.0055,
            rgb: bi % 2 ? '210,225,250' : '240,215,175',
            bright: 0.09 + 0.05 * Math.abs(Math.sin(bi * 4.1)),
            len: W * (0.85 + 0.45 * Math.abs(Math.sin(bi * 7.3)))
          });
        }
        var LAYERS = [[1.8, 0.28], [1.15, 0.36], [0.6, 0.46]];
        bands.forEach(function (band) {
          var layers = band.spreadFrac < 0.01 ? [[1, 1]] : LAYERS;
          var a = toEarth + band.angle - 0.04;
          var dx = Math.cos(a);
          var dy = Math.sin(a);
          var px = -dy;
          var py = dx;
          var ex = sunX + dx * band.len;
          var ey = sunY + dy * band.len;
          layers.forEach(function (lay) {
            var halfW = band.len * band.spreadFrac * lay[0];
            var b = band.bright * lay[1] * flareAlpha;
            var grad = ctx.createLinearGradient(sunX, sunY, ex, ey);
            grad.addColorStop(0, 'rgba(' + band.rgb + ',' + b + ')');
            grad.addColorStop(0.22, 'rgba(' + band.rgb + ',' + (b * 0.72) + ')');
            grad.addColorStop(0.58, 'rgba(' + band.rgb + ',' + (b * 0.30) + ')');
            grad.addColorStop(1, 'rgba(' + band.rgb + ',0)');
            ctx.beginPath();
            ctx.moveTo(sunX + px, sunY + py);
            ctx.lineTo(sunX - px, sunY - py);
            ctx.lineTo(ex - px * halfW, ey - py * halfW);
            ctx.lineTo(ex + px * halfW, ey + py * halfW);
            ctx.closePath();
            ctx.fillStyle = grad;
            ctx.fill();
          });
        });
        var glowR = Math.min(64, W * 0.065);
        var sunGlow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, glowR);
        sunGlow.addColorStop(0, 'rgba(255,252,235,' + (0.68 * flareAlpha) + ')');
        sunGlow.addColorStop(0.3, 'rgba(255,235,185,' + (0.34 * flareAlpha) + ')');
        sunGlow.addColorStop(1, 'rgba(255,200,100,0)');
        ctx.beginPath();
        ctx.arc(sunX, sunY, glowR, 0, Math.PI * 2);
        ctx.fillStyle = sunGlow;
        ctx.fill();
        ctx.restore();
      }

      /* Photometric Sun */
      var solarAlpha = M.fade(viewM, 3e17, 3e16);
      if (solarAlpha > 0 && onCanvas(sunX, sunY, 85)) {
        var sunR = M.SUN_R * scale;
        var glareR = Math.max(12, Math.min(82, sunR * 9));
        var glare = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, glareR);
        glare.addColorStop(0, 'rgba(255,235,185,' + (0.28 * solarAlpha * calm) + ')');
        glare.addColorStop(0.35, 'rgba(255,212,140,' + (0.1 * solarAlpha * calm) + ')');
        glare.addColorStop(1, 'rgba(255,190,100,0)');
        ctx.fillStyle = glare;
        ctx.beginPath();
        ctx.arc(sunX, sunY, glareR, 0, Math.PI * 2);
        ctx.fill();
        var haloR = Math.max(sunR * 2.2, 6);
        var halo = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, haloR);
        halo.addColorStop(0, 'rgba(255,244,185,' + (0.78 * solarAlpha) + ')');
        halo.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = solarAlpha;
        dot(sunX, sunY, M.SUN_R, '#fff4b8', 2.2);
        ctx.globalAlpha = 1;
        if (Math.hypot(sunX - cx0, sunY - cy0) > 18 && viewM < 3e14) label('Sun', sunX, sunY - Math.max(sunR, 6) - 8, solarAlpha);
      }

      /* Curved Voyager & deep-space probe paths */
      var vgrAlpha = Math.min(M.fade(viewM, 2e11, 2e12), M.fade(viewM, 3e15, 3e14));
      if (vgrAlpha > 0) {
        var pathAlpha = vgrAlpha * M.fade(viewM, 1.5e12, 6e12);
        var drawPath = function (pts, rgb, a) {
          if (a <= 0.01) return;
          ctx.save();
          ctx.setLineDash([3, 4]);
          ctx.strokeStyle = 'rgba(' + rgb + ',' + a + ')';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          pts.forEach(function (p, idx) {
            if (idx) ctx.lineTo(toX(p), toY(p)); else ctx.moveTo(toX(p), toY(p));
          });
          ctx.stroke();
          ctx.restore();
        };
        drawPath(V2_PATH, '150,170,220', 0.34 * pathAlpha * calm);
        drawPath(V1_PATH, '140,185,255', 0.6 * pathAlpha);
        var cross = function (x, y, a, size) {
          ctx.strokeStyle = 'rgba(140,180,255,' + a + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x - size, y);
          ctx.lineTo(x + size, y);
          ctx.moveTo(x, y - size);
          ctx.lineTo(x, y + size);
          ctx.stroke();
        };
        var ppx = toX(V1_PHOTO_POS);
        var ppy = toY(V1_PHOTO_POS);
        if (pathAlpha > 0 && onCanvas(ppx, ppy, 6) && Math.hypot(ppx - sunX, ppy - sunY) > 30) {
          ctx.strokeStyle = 'rgba(255,214,120,' + (0.9 * pathAlpha) + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(ppx, ppy, 4, 0, Math.PI * 2);
          ctx.stroke();
          label('Photo taken here, Feb 14 1990', ppx, ppy - 9, pathAlpha, 'rgb(255,220,150)');
        }
        var vx = toX(VOYAGER_POS);
        var vy = toY(VOYAGER_POS);
        if (onCanvas(vx, vy, 6)) {
          cross(vx, vy, vgrAlpha, 5);
          if (Math.hypot(vx - sunX, vy - sunY) > 25) label('Voyager 1 (today)', vx, vy - 10, vgrAlpha);
        }
        var probeAlpha = vgrAlpha * M.fade(viewM, 4e12, 1.5e13) * calm;
        if (probeAlpha > 0.01) {
          notes.add('probes');
          PROBES.forEach(function (pr) {
            var x = toX(pr.pos);
            var y = toY(pr.pos);
            if (!onCanvas(x, y, 6)) return;
            cross(x, y, probeAlpha * 0.8, 3.5);
            if (viewM < 2e14) label(pr.name, x, y - 8, probeAlpha * 0.85);
          });
        }
      }

      /* ISS & GEO orbital rings around Earth */
      var earthPx = M.EARTH_R * 2 * scale;
      if (earthPx > 50 && earthPx < W * 2.2) {
        var issR = (M.EARTH_R + 408e3) * scale;
        var geoR = (M.EARTH_R + 35786e3) * scale;
        if (issR > earthPx * 0.515 && issR < W * 1.4) {
          ctx.save();
          ctx.setLineDash([2, 3]);
          ctx.strokeStyle = 'rgba(130,220,255,0.45)';
          ctx.beginPath();
          ctx.arc(cx0, cy0, issR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          if (issR - earthPx * 0.5 > 8) label('ISS orbit (408 km)', cx0, cy0 - issR - 6, 0.8, 'rgb(155,225,255)');
        }
        if (geoR > 18 && geoR < W * 1.4) {
          ctx.save();
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = 'rgba(255,214,130,0.34)';
          ctx.beginPath();
          ctx.arc(cx0, cy0, geoR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          label('Geostationary orbit (35,786 km)', cx0, cy0 - geoR - 6, 0.78, 'rgb(255,222,155)');
        }
      }

      /* Planets, Moon (with solar phase), and Earth */
      var bodies = PLANETS.map(function (p) { return { name: p.name, pos: p.pos, r: p.r, color: p.color, a: p.a }; })
        .concat([
          { name: 'Moon', pos: MOON_POS, r: M.MOON_R, color: '#cbd2dc', a: 0 },
          { name: 'Pluto', pos: PLUTO.pos, r: PLUTO.r, color: PLUTO.color, a: PLUTO.a }
        ]);
      var bodyAlpha = M.fade(viewM, 3e14, 3e13);
      var renderedWebglEarth = false;

      bodies.forEach(function (b) {
        var x = toX(b.pos);
        var y = toY(b.pos);
        var isEarth = b.name === 'Earth';
        if (!onCanvas(x, y, 300)) return;
        if (!isEarth && bodyAlpha <= 0) return;
        var trueD = b.r * 2 * scale;

        if (isEarth && trueD >= 18 && earthRenderer) {
          if (earthRenderer.mode === 'webgl' && earthRenderer.isReady()) {
            renderedWebglEarth = earthRenderer.render(x, y, trueD);
            earthModelActive = renderedWebglEarth;
          } else if (earthRenderer.mode === '2d' && earthRenderer.isReady()) {
            renderedWebglEarth = earthRenderer.drawFallback(ctx, x, y, trueD / 2);
            earthModelActive = renderedWebglEarth;
          }
        }

        if (isEarth && flareAlpha > 0.25 && trueD < 2) {
          notes.add('earth');
          earthBoost = 2.7 / Math.max(trueD, 1e-9);
          var dotAlpha = Math.min(1, (flareAlpha - 0.25) * 2.2);
          var flicker = prefersReducedMotion ? 1 : (0.86 + 0.14 * Math.sin(frame * 0.11 + 0.7) * Math.sin(frame * 0.074 + 1.3));
          var bloom = ctx.createRadialGradient(x, y, 0, x, y, 5.5);
          bloom.addColorStop(0, 'rgba(110,180,255,' + (0.34 * dotAlpha * flicker) + ')');
          bloom.addColorStop(0.45, 'rgba(80,145,255,' + (0.16 * dotAlpha) + ')');
          bloom.addColorStop(1, 'rgba(60,110,255,0)');
          ctx.fillStyle = bloom;
          ctx.beginPath();
          ctx.arc(x, y, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(140,200,255,' + (0.75 * dotAlpha * flicker) + ')';
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(210,234,255,' + (0.98 * dotAlpha * flicker) + ')';
          ctx.beginPath();
          ctx.arc(x, y, 1.35, 0, Math.PI * 2);
          ctx.fill();
        } else if (!(isEarth && renderedWebglEarth)) {
          ctx.globalAlpha = isEarth ? Math.max(bodyAlpha, M.fade(viewM, 3e17, 3e16)) : bodyAlpha;
          var r = dot(x, y, b.r, b.color, 1.5);
          if (isEarth && r > 4) {
            var atm = ctx.createRadialGradient(x, y, r * 0.7, x, y, r * 1.14);
            atm.addColorStop(0, 'rgba(80,160,255,0)');
            atm.addColorStop(1, 'rgba(90,175,255,0.28)');
            ctx.fillStyle = atm;
            ctx.beginPath();
            ctx.arc(x, y, r * 1.14, 0, Math.PI * 2);
            ctx.fill();
          } else if (b.name === 'Moon' && r > 3.5) {
            /* Shade the unlit lunar hemisphere opposite the Sun */
            var ux = Math.cos(MOON_INFO.sunAngleRad);
            var uy = -Math.sin(MOON_INFO.sunAngleRad);
            var mShade = ctx.createRadialGradient(x + ux * r * 0.55, y + uy * r * 0.55, r * 0.1, x - ux * r * 0.3, y - uy * r * 0.3, r * 1.35);
            mShade.addColorStop(0, 'rgba(0,0,0,0)');
            mShade.addColorStop(0.6, 'rgba(10,14,24,0.45)');
            mShade.addColorStop(1, 'rgba(2,5,14,0.88)');
            ctx.fillStyle = mShade;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        var sep = b.name === 'Moon' ? MOON_INFO.distM * scale : b.a * AU * scale;
        var lab = isEarth ? (trueD > 6 || (viewM >= 2e9 && viewM < 3e14)) : (trueD > 6 || sep > 22);
        if (lab && viewM < 3e14) label(b.name, x, y - Math.max(trueD / 2, 4) - 8, isEarth ? 1 : bodyAlpha);
      });

      if (!renderedWebglEarth && earthRenderer) earthRenderer.hide();

      /* Moon's orbit & James Webb Space Telescope */
      var moonOrbitPx = MOON_INFO.distM * scale;
      var moonOrbitAlpha = Math.min(M.fade(viewM, 2.5e8, 9e8), M.fade(viewM, 1.5e11, 3e10));
      if (moonOrbitAlpha > 0 && moonOrbitPx > 6) {
        ctx.strokeStyle = 'rgba(190,200,220,' + (0.28 * moonOrbitAlpha) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx0, cy0, moonOrbitPx, 0, Math.PI * 2);
        ctx.stroke();
      }
      var jwstAlpha = Math.min(M.fade(viewM, 1.2e9, 3e9), M.fade(viewM, 3e11, 8e10));
      if (jwstAlpha > 0) {
        var jx = toX(JWST_POS);
        var jy = toY(JWST_POS);
        if (onCanvas(jx, jy, 4)) {
          ctx.fillStyle = 'rgba(255,215,120,' + jwstAlpha + ')';
          ctx.save();
          ctx.translate(jx, jy);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-2, -2, 4, 4);
          ctx.restore();
          label(viewM < 2e10 ? 'James Webb Space Telescope (at L2)' : 'Webb telescope', jx, jy + 16, jwstAlpha, 'rgb(255,220,150)');
        }
      }

      /* Which way is the Sun? */
      var sunPtrAlpha = Math.min(M.fade(viewM, 2.5e7, 1e8), M.fade(viewM, 1e12, 4e11));
      if (sunPtrAlpha > 0 && !onCanvas(sunX, sunY, 0)) {
        var ang = Math.atan2(sunY - cy0, sunX - cx0);
        var ux = Math.cos(ang);
        var uy = Math.sin(ang);
        var m = 22;
        var t = Math.min((W / 2 - m) / Math.abs(ux || 1e-9), (H / 2 - m - 26) / Math.abs(uy || 1e-9));
        var ax = cx0 + ux * t;
        var ay = cy0 + uy * t;
        ctx.fillStyle = 'rgba(255,220,120,' + (0.9 * sunPtrAlpha) + ')';
        ctx.beginPath();
        ctx.moveTo(ax + ux * 9, ay + uy * 9);
        ctx.lineTo(ax - ux * 4 - uy * 6, ay - uy * 4 + ux * 6);
        ctx.lineTo(ax - ux * 4 + uy * 6, ay - uy * 4 - ux * 6);
        ctx.closePath();
        ctx.fill();
        var dSun = Math.hypot(EARTH_POS[0], EARTH_POS[1]);
        var tx = Math.max(130, Math.min(W - 130, ax - ux * 22));
        var ty = Math.max(20, Math.min(H - 66, ay - uy * 22));
        label('Sun this way: ' + M.formatDistance(dSun), tx, ty + 4, sunPtrAlpha, 'rgb(255,224,150)');
        label('its light takes ' + M.formatLightTime(dSun), tx, ty + 19, sunPtrAlpha * 0.8, 'rgb(255,224,150)');
      }

      /* You are here */
      var hereAlpha = M.fade(viewM, 3e15, 3e16);
      if (hereAlpha > 0) {
        ctx.strokeStyle = 'rgba(255,214,120,' + (0.9 * hereAlpha) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx0, cy0, 7, 0, Math.PI * 2);
        ctx.stroke();
        placed.push([cx0 - 40, cy0 + 9, cx0 + 40, cy0 + 24]);
        ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255,224,160,' + (0.9 * hereAlpha) + ')';
        ctx.fillText('You are here', cx0, cy0 + 21);
      }

      /* Edge of the observable universe (Planck CMB horizon) */
      if (obsPx > 25 && obsPx < W * 3) {
        if (viewM > 1e25) ensureCmbImage();
        var edgeAlpha = M.fade(viewM, 1.5e26, 4e26);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, W, H);
        ctx.arc(cx0, cy0, obsPx, 0, Math.PI * 2, true);
        ctx.fillStyle = 'rgba(0,0,0,' + (0.92 * edgeAlpha) + ')';
        ctx.fill('evenodd');

        var cmbArt = cmbImg && cmbImg.complete && edgeAlpha > 0.05 ? getCmbRing() : null;
        if (cmbArt) {
          ctx.save();
          ctx.globalAlpha = 0.92 * edgeAlpha;
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(cmbArt, cx0 - obsPx, cy0 - obsPx, obsPx * 2, obsPx * 2);
          ctx.restore();
        }

        /* Soft glow just outside the wall, so the edge reads as light, not a cut-out. */
        var ring = ctx.createRadialGradient(cx0, cy0, obsPx * 0.97, cx0, cy0, obsPx * 1.05);
        ring.addColorStop(0, 'rgba(255,150,90,0)');
        ring.addColorStop(0.35, 'rgba(255,165,105,' + ((cmbArt ? 0.22 : 0.48) * edgeAlpha) + ')');
        ring.addColorStop(1, 'rgba(255,150,90,0)');
        ctx.fillStyle = ring;
        ctx.beginPath();
        ctx.arc(cx0, cy0, obsPx * 1.05, 0, Math.PI * 2);
        ctx.fill();

        if (!cmbImg) {
          ctx.globalCompositeOperation = 'lighter';
          CMB_GROUPS.forEach(function (grp) {
            ctx.beginPath();
            grp.spots.forEach(function (sp) {
              var r = obsPx * sp.r;
              var x = cx0 + r * Math.cos(sp.a);
              var y = cy0 + r * Math.sin(sp.a);
              if (!onCanvas(x, y, 20)) return;
              var sr = Math.max(1, obsPx * sp.s);
              ctx.moveTo(x + sr, y);
              ctx.arc(x, y, sr, 0, Math.PI * 2);
            });
            ctx.fillStyle = 'rgba(' + grp.c + ',' + (grp.o * edgeAlpha) + ')';
            ctx.fill();
          });
        }
        ctx.restore();
        if (edgeAlpha > 0.3) {
          var topY = cy0 - obsPx - 10 > 20 ? cy0 - obsPx - 10 : Math.max(cy0 - obsPx + 30, 24);
          label('Glowing edge: cosmic microwave background (ESA Planck horizon)', cx0, topY, edgeAlpha);
          var bx = W - 150;
          var by = 34;
          if (Math.hypot(bx - cx0, by - cy0) > obsPx + 40) {
            label('Out here: more universe,', bx, by, edgeAlpha * 0.85);
            label("but its light hasn't reached us yet", bx, by + 16, edgeAlpha * 0.85);
          }
        }
      }
    }

    /* Scale bar */
    var barM = M.niceBar(viewM / 7);
    var barPx = barM * scale;
    var barX = 24;
    var barY = H - 28;
    ctx.strokeStyle = 'rgba(110,155,245,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(barX, barY);
    ctx.lineTo(barX + barPx, barY);
    ctx.moveTo(barX, barY - 4);
    ctx.lineTo(barX, barY + 4);
    ctx.moveTo(barX + barPx, barY - 4);
    ctx.lineTo(barX + barPx, barY + 4);
    ctx.stroke();
    ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = 'rgba(145,185,255,0.92)';
    ctx.textAlign = 'left';
    ctx.fillText(M.formatDistance(barM), barX, barY - 8);

    /* What is / isn't to scale */
    var NOTE_TEXT = {
      earth: 'Earth drawn ' + Math.max(100, Math.round(earthBoost / 100) * 100) + '× too big so you can see it',
      flare: 'Light streaks: simulated Voyager camera lens flare',
      dots: 'Dots mark positions; real sizes are smaller than a pixel',
      galaxy: "Milky Way: artist's map, seen from above",
      web: 'Cosmic web: typical Worley filament pattern, not a survey map',
      helio: 'Heliosphere: nose distance measured, tail shape modeled',
      probes: 'Spacecraft paths curved between planetary flybys',
      laniakea: 'Laniakea outline smoothed'
    };
    var noteLines = ['earth', 'flare', 'helio', 'probes', 'dots', 'galaxy', 'web', 'laniakea']
      .filter(function (k) { return notes.has(k); })
      .slice(0, 2)
      .map(function (k) { return NOTE_TEXT[k]; });
    ctx.textAlign = 'right';
    ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = 'rgba(170,195,240,0.78)';
    noteLines.forEach(function (t, idx) {
      ctx.fillText(t, W - 16, H - 14 - (noteLines.length - 1 - idx) * 15);
    });

    /* Update UI only when values change */
    var widthText = M.formatDistance(viewM) + ' across';
    var lightText = M.formatLightTime(viewM);
    var fullScaleText = widthText + ' · light crosses it in ' + lightText;
    if (uiCache.scaleText !== fullScaleText) {
      uiCache.scaleText = fullScaleText;
      scaleValueEl.textContent = fullScaleText;
      slider.setAttribute('aria-valuetext', widthText);
    }
    var pwrTitle = 'About ' + M.powerOfTen(viewM);
    if (uiCache.scaleTitle !== pwrTitle) {
      uiCache.scaleTitle = pwrTitle;
      scaleValueEl.title = pwrTitle;
    }

    var ms = MILESTONES.find(function (item) { return viewM >= item.from && viewM < item.to; });
    var msLabel = ms ? ms.label : '';
    if (uiCache.msText !== msLabel) {
      uiCache.msText = msLabel;
      milestoneEl.textContent = msLabel;
      if (panelMsEl) panelMsEl.textContent = msLabel;
    }

    var factText = ms && ms.fact ? ms.fact : '';
    if (contextEl && uiCache.ctxText !== factText) {
      uiCache.ctxText = factText;
      contextEl.textContent = factText;
    }

    var panelScaleText = widthText + ' (' + M.powerOfTen(viewM) + ')';
    if (panelScaleEl && uiCache.panelScale !== panelScaleText) {
      uiCache.panelScale = panelScaleText;
      panelScaleEl.textContent = panelScaleText;
    }
    if (panelLightEl && uiCache.panelLight !== lightText) {
      uiCache.panelLight = lightText;
      panelLightEl.textContent = lightText;
    }
    var angRad = M.angularDiameterRad(M.EARTH_D_KM * KM, Math.max(viewM * 0.5, M.EARTH_R * 1.1));
    var angText = M.formatAngle(angRad);
    if (panelAngEl && uiCache.panelAng !== angText) {
      uiCache.panelAng = angText;
      panelAngEl.textContent = angText;
    }
    var viewAu = (viewM * 0.5) / AU;
    var fluxText = viewM < 1e9 ? '1,361 W/m² (Earth orbit)' : viewAu <= 1e5 ? M.formatIrradiance(M.solarIrradianceWm2(viewAu)) : 'Starlight (~10⁻⁶ W/m²)';
    if (panelFluxEl && uiCache.panelFlux !== fluxText) {
      uiCache.panelFlux = fluxText;
      panelFluxEl.textContent = fluxText;
    }

    if (journeyBtn && !journeyActive) {
      var lbl = journeyLabel();
      if (journeyBtn.textContent !== lbl) journeyBtn.textContent = lbl;
    }

    var imm = viewM >= PBD_ZONE.flareIn && viewM <= 3e14;
    if (viewportEl && uiCache.immersive !== imm) {
      uiCache.immersive = imm;
      viewportEl.classList.toggle('pbd-immersive', imm);
    }

    SPEECH_RANGES.forEach(function (sr) {
      var el = document.getElementById(sr.id);
      if (el) el.classList.toggle('visible', viewM >= sr.from && viewM <= sr.to);
    });
    if (citeEl) {
      citeEl.classList.toggle('visible', viewM >= SPEECH_RANGES[3].from && viewM <= SPEECH_RANGES[3].to);
    }

    /* Highlight nearest quick-jump button */
    var bestIdx = -1;
    var bestDist = Infinity;
    jumpButtons.forEach(function (btn, idx) {
      var jm = parseFloat(btn.dataset.jumpM);
      var d = Math.abs(Math.log10(viewM) - Math.log10(jm));
      if (d < bestDist) { bestDist = d; bestIdx = idx; }
    });
    jumpButtons.forEach(function (btn, idx) {
      btn.setAttribute('aria-pressed', String(idx === bestIdx && bestDist < 1.2));
    });
  }

  /* ── Single Visibility-Gated, Render-on-Demand Animation Loop ── */
  var isOnScreen = true;
  var rafId = null;
  var journeyActive = false;
  var jumpAnim = null;
  var LEG1_END = M.metersToSlider(1.8e13);
  var LEG1_DURATION = 34000;
  var LEG2_DURATION = 28000;
  var journeyState = null;

  function needsContinuousAnim() {
    if (!isOnScreen || document.hidden) return false;
    if (journeyActive || jumpAnim) return true;
    if (lastViewM >= INTRO_END_M && !prefersReducedMotion && !spinPaused && (earthModelActive || flareActive)) {
      return true;
    }
    return false;
  }

  function tick(now) {
    rafId = null;
    if (journeyState) {
      var progress = Math.min(1, (now - journeyState.start) / journeyState.duration);
      var frac = journeyState.leg2
        ? (progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress)
        : (progress < 0.7
            ? (function (s) { return (s < 0.5 ? 2 * s * s : -1 + (4 - 2 * s) * s) * 0.86; })(progress / 0.7)
            : 0.86 + ((progress - 0.7) / 0.3) * 0.14);
      slider.value = (journeyState.from + (journeyState.to - journeyState.from) * frac).toFixed(2);
      if (progress >= 1) {
        journeyState = null;
        setJourneyState(false);
      }
    } else if (jumpAnim) {
      var jp = Math.min(1, (now - jumpAnim.start) / jumpAnim.duration);
      var je = jp < 0.5 ? 2 * jp * jp : -1 + (4 - 2 * jp) * jp;
      slider.value = (jumpAnim.from + (jumpAnim.to - jumpAnim.from) * je).toFixed(2);
      if (jp >= 1) jumpAnim = null;
    }

    draw();
    if (needsContinuousAnim()) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function scheduleDraw() {
    if (!isOnScreen || document.hidden) return;
    if (rafId === null) rafId = requestAnimationFrame(tick);
  }

  function journeyLabel() {
    var val = parseFloat(slider.value);
    return val >= LEG1_END - 0.5 && val < 99.5
      ? 'Continue to the Edge of the Universe'
      : 'Start Journey';
  }

  function setJourneyState(active) {
    journeyActive = active;
    if (!journeyBtn) return;
    journeyBtn.classList.toggle('is-running', active);
    journeyBtn.textContent = active ? 'Journey In Progress…' : journeyLabel();
  }

  function stopJourney() {
    journeyState = null;
    jumpAnim = null;
    setJourneyState(false);
  }

  function startJourney() {
    stopJourney();
    var leg2 = journeyLabel() !== 'Start Journey';
    var from = leg2 ? parseFloat(slider.value) : 0;
    var to = leg2 ? 100 : LEG1_END;
    var duration = leg2 ? LEG2_DURATION : LEG1_DURATION;
    if (prefersReducedMotion) {
      slider.value = to.toFixed(2);
      setJourneyState(false);
      scheduleDraw();
      return;
    }
    setJourneyState(true);
    slider.value = from;
    journeyState = { from: from, to: to, duration: duration, leg2: leg2, start: performance.now() };
    scheduleDraw();
  }

  function jumpToMeters(targetM) {
    stopJourney();
    var to = M.metersToSlider(targetM);
    var from = parseFloat(slider.value);
    if (prefersReducedMotion || Math.abs(to - from) < 0.2) {
      slider.value = to.toFixed(2);
      scheduleDraw();
      return;
    }
    jumpAnim = { from: from, to: to, start: performance.now(), duration: Math.min(1100, 350 + Math.abs(to - from) * 14) };
    scheduleDraw();
  }

  function nudge(delta) {
    stopJourney();
    slider.value = Math.max(0, Math.min(100, parseFloat(slider.value) + delta)).toFixed(2);
    scheduleDraw();
  }

  /* ── Listeners ── */
  slider.addEventListener('input', function () {
    stopJourney();
    scheduleDraw();
  });

  wrap.addEventListener('wheel', function (e) {
    e.preventDefault();
    nudge(e.deltaY > 0 ? 1.5 : -1.5);
  }, { passive: false });

  if (journeyBtn) {
    journeyBtn.addEventListener('click', function () {
      if (journeyActive) stopJourney();
      else startJourney();
    });
  }

  if (spinBtn) {
    spinBtn.setAttribute('aria-pressed', String(spinPaused));
    spinBtn.textContent = spinPaused ? 'Resume Earth Spin' : 'Pause Earth Spin';
    spinBtn.addEventListener('click', function () {
      spinPaused = !spinPaused;
      spinBtn.setAttribute('aria-pressed', String(spinPaused));
      spinBtn.textContent = spinPaused ? 'Resume Earth Spin' : 'Pause Earth Spin';
      scheduleDraw();
    });
  }

  jumpButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      jumpToMeters(parseFloat(btn.dataset.jumpM));
    });
  });

  wrap.addEventListener('keydown', function (e) {
    var steps = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 };
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      nudge(e.key === 'Home' ? -100 : 100);
    } else if (steps[e.key]) {
      e.preventDefault();
      nudge(steps[e.key]);
    }
  });

  wrap.style.touchAction = 'pan-y';
  var dragX = null;
  wrap.addEventListener('pointerdown', function (e) {
    dragX = e.clientX;
    try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
  });
  wrap.addEventListener('pointermove', function (e) {
    if (dragX === null) return;
    var dx = e.clientX - dragX;
    if (Math.abs(dx) < 2) return;
    dragX = e.clientX;
    nudge((-dx / Math.max(wrap.clientWidth, 1)) * 40);
  });
  ['pointerup', 'pointercancel'].forEach(function (t) {
    wrap.addEventListener(t, function () { dragX = null; });
  });

  if (window.SimKit && window.SimKit.onScreen) {
    window.SimKit.onScreen(wrap, function (on) {
      isOnScreen = on;
      if (!on && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (on && needsContinuousAnim()) {
        scheduleDraw();
      }
    });
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && needsContinuousAnim()) {
      scheduleDraw();
    }
  });

  window.addEventListener('resize', resize);
  requestAnimationFrame(function () { resize(); });

  /* ── Photo Find-Earth Toggle ── */
  var photo = document.getElementById('pbd-photo-wrap');
  var findBtn = document.getElementById('pbd-find-btn');
  if (photo && findBtn) {
    findBtn.addEventListener('click', function () {
      var on = !photo.classList.contains('is-found');
      photo.classList.toggle('is-found', on);
      findBtn.setAttribute('aria-pressed', String(on));
      findBtn.textContent = on ? 'Hide the marker' : 'Show me Earth';
    });
  }

  /* ── Live Voyager 1 Telemetry (updates only when visible) ── */
  var byId = function (id) { return document.getElementById(id); };
  function updateNow() {
    if (!byId('pbd-now-km')) return;
    var now = new Date();
    var km = M.voyager.earthKm(now);
    var relKms = M.voyager.earthRelSpeedKms(now);
    byId('pbd-now-km').textContent = (km / 1e9).toFixed(4);
    byId('pbd-now-au').textContent = (km / M.AU_KM).toFixed(2);
    byId('pbd-now-light').textContent = M.formatLightClock(km);
    byId('pbd-now-since').textContent = '×' + (km / M.AU_KM / 40.5).toFixed(2);

    var relEl = byId('pbd-now-rel');
    if (relEl) {
      var sign = relKms >= 0 ? '+' : '';
      relEl.textContent = sign + relKms.toFixed(1) + ' km/s';
    }
    var aboutKm = byId('pbd-about-km');
    var aboutLight = byId('pbd-about-light');
    if (aboutKm) aboutKm.textContent = (km / 1e9).toFixed(1);
    if (aboutLight) aboutLight.textContent = M.formatLightClock(km).replace(/ \d+ s$/, '');

    var ms = M.voyager.MILESTONE - now;
    var when = new Date(M.voyager.MILESTONE).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' });
    var note = byId('pbd-now-milestone');
    if (!note) return;
    var html;
    if (ms > 0) {
      var days = Math.floor(ms / 864e5);
      var hrs = Math.floor((ms % 864e5) / 36e5);
      html = '<strong>Coming up:</strong> on ' + when + ', Voyager 1 becomes the first human-made object one full <span data-glossary="light-day">light-day</span> from Earth. A radio message sent then takes 24 hours to arrive, and the answer takes another 24 hours to come back. That is <strong>' + days + ' days, ' + hrs + ' hours</strong> from now.';
    } else {
      html = '<strong>Record:</strong> since ' + when + ', Voyager 1 has been more than one <span data-glossary="light-day">light-day</span> from Earth, the first human-made object ever to get that far. A question sent to it today gets an answer back in about two days.';
    }
    if (note.dataset.html !== html) {
      note.dataset.html = html;
      note.innerHTML = html;
      if (window.ClassroomOSGlossary) window.ClassroomOSGlossary.refresh(note);
    }
  }

  document.addEventListener('classroomos:glossaryready', function () {
    var note = byId('pbd-now-milestone');
    if (note && window.ClassroomOSGlossary) window.ClassroomOSGlossary.refresh(note);
  });

  if (byId('pbd-now-km')) {
    updateNow();
    var liveTimer = null;
    if (window.SimKit && window.SimKit.onScreen) {
      window.SimKit.onScreen('#pbd-now', function (visible) {
        if (visible && !liveTimer) {
          updateNow();
          liveTimer = setInterval(updateNow, 1000);
        } else if (!visible && liveTimer) {
          clearInterval(liveTimer);
          liveTimer = null;
        }
      });
    } else {
      liveTimer = setInterval(updateNow, 1000);
    }
  }

  /* ── Shrink the Solar System Scale Model ── */
  var scaleBody = byId('pbd-scale-body');
  var scaleTable = byId('pbd-scale-table');
  var earthMm = 2;

  function renderScale() {
    if (!scaleBody) return;
    var predict = document.querySelector('.pbd-predict');
    var activeBtn = document.querySelector('.pbd-chip[data-earth-mm][aria-pressed="true"]');
    if (predict && activeBtn) {
      predict.innerHTML = '<strong>Predict first:</strong> with Earth as a ' +
        activeBtn.textContent.replace(/ \(.*\)/, '').toLowerCase() +
        ' on your desk, how far away is Voyager 1? Across the room? Across town? Write your guess down, then reveal the table.';
    }
    var rows = M.scaleModelRows(earthMm, M.voyager.earthKm(new Date()));
    scaleBody.innerHTML = rows.map(function (r) {
      var hint = r.hint ? '<span class="pbd-hint">' + r.hint + '</span>' : '';
      var walk = r.walkText ? '<span class="pbd-hint">' + r.walkText + '</span>' : '';
      return '<tr><td>' + r.name + hint + '</td><td>' + r.sizeText + '</td><td>' + r.distText + walk + '</td></tr>';
    }).join('');
  }

  document.querySelectorAll('.pbd-chip[data-earth-mm]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.pbd-chip[data-earth-mm]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      earthMm = parseFloat(btn.dataset.earthMm);
      renderScale();
    });
  });

  var revealBtn = byId('pbd-scale-reveal');
  if (revealBtn && scaleTable) {
    revealBtn.addEventListener('click', function () {
      var hidden = scaleTable.classList.toggle('is-hidden');
      revealBtn.textContent = hidden ? 'Reveal the distances' : 'Hide the distances';
    });
  }
  if (scaleBody) renderScale();

  /* ── Quantitative Worked Example Interactive Distance Explorer ── */
  var calcDistSlider = byId('pbd-calc-au');
  var calcDistLabel = byId('pbd-calc-au-val');
  var calcTargetLabel = byId('pbd-calc-target-val');
  var calcStep1 = byId('pbd-calc-step1');
  var calcStep2 = byId('pbd-calc-step2');
  var calcStep3 = byId('pbd-calc-step3');
  var calcStep4 = byId('pbd-calc-step4');
  var calcDiamKm = M.EARTH_D_KM;

  function updateCalc() {
    if (!calcDistSlider || !calcStep1) return;
    var distAu = parseFloat(calcDistSlider.value);
    var distM = distAu * AU;
    var diamM = calcDiamKm * KM;
    var theta = M.angularDiameterRad(diamM, distM);
    var pxWidth = M.voyagerPixelWidth(diamM, distM);
    var flux = M.solarIrradianceWm2(distAu);
    var delaySec = M.lightTravelSeconds(distM);
    var delayText = M.formatLightTime(distM);

    if (calcDistLabel) calcDistLabel.textContent = distAu.toFixed(1) + ' AU (' + (distM / 1e12).toFixed(2) + ' trillion m)';
    if (calcTargetLabel) calcTargetLabel.textContent = calcDiamKm.toLocaleString('en-US') + ' km diameter';
    calcStep1.textContent = M.formatAngle(theta) + ' (' + theta.toExponential(2) + ' rad)';
    calcStep2.textContent = (pxWidth >= 10 ? pxWidth.toFixed(1) : pxWidth.toFixed(3)) + ' px width';
    calcStep3.textContent = delayText + ' (' + Math.round(delaySec).toLocaleString('en-US') + ' s)';
    calcStep4.textContent = M.formatIrradiance(flux);
  }

  document.querySelectorAll('.pbd-chip[data-calc-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.pbd-chip[data-calc-preset]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      var preset = btn.dataset.calcPreset;
      if (preset === 'pbd1990') {
        calcDiamKm = M.EARTH_D_KM;
        calcDistSlider.value = '40.5';
      } else if (preset === 'voyager-now') {
        calcDiamKm = M.EARTH_D_KM;
        calcDistSlider.value = (M.voyager.earthKm(new Date()) / M.AU_KM).toFixed(1);
      } else if (preset === 'jupiter1990') {
        calcDiamKm = 139820;
        calcDistSlider.value = '40.5';
      } else if (preset === 'neptune') {
        calcDiamKm = M.EARTH_D_KM;
        calcDistSlider.value = '30.1';
      }
      updateCalc();
    });
  });

  if (calcDistSlider) {
    calcDistSlider.addEventListener('input', updateCalc);
    updateCalc();
  }

  /* ── Check Your Understanding Interactive Quiz ── */
  document.querySelectorAll('.pbd-check-card').forEach(function (card) {
    var answer = card.dataset.answer;
    var okMsg = card.dataset.ok;
    var errMsg = card.dataset.err;
    var fb = card.querySelector('.pbd-check-feedback');
    var buttons = card.querySelectorAll('.pbd-chip[data-choice]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        var right = btn.dataset.choice === answer;
        if (fb) {
          fb.textContent = right ? okMsg : errMsg;
          fb.className = 'pbd-check-feedback ' + (right ? 'is-ok' : 'is-err');
        }
      });
    });
  });
})();
