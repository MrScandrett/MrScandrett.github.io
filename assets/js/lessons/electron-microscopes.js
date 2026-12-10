(function () {
  'use strict';

  var H = 6.62607015e-34;
  var ME = 9.1093837015e-31;
  var QE = 1.602176634e-19;
  var C = 2.99792458e8;

  var SPECIMENS = {
    pollen: {
      id: 'pollen',
      name: 'Pollen Grain (Asteraceae)',
      fovNm: 40000,
      featureNm: 1400,
      scaleBarLabel: '10 \u00B5m',
      scaleBarFrac: 0.25,
      bio: true,
      idealMode: 'sem',
      notes: {
        light: 'Optical brightfield sees the overall ~30 \u00B5m outline and golden exine wall, though surface spines blur together due to shallow depth of field.',
        sem: 'SEM shines here: secondary electrons trace 3D echinate spines and micro-pores with huge depth of field. Toggle "Uncoated Insulator" to see charging distortion.',
        tem: 'A whole 30 \u00B5m pollen grain is far too thick for 100\u2013300 kV electrons to pass through, leaving an opaque silhouette except along its thinnest rim.'
      }
    },
    mitochondrion: {
      id: 'mitochondrion',
      name: 'Mitochondrion (70 nm Thin Section)',
      fovNm: 2000,
      featureNm: 28,
      scaleBarLabel: '500 nm',
      scaleBarFrac: 0.25,
      bio: true,
      idealMode: 'tem',
      notes: {
        light: 'At 28 nm spacing, mitochondrial cristae are ~9\u00D7 smaller than the 244 nm optical diffraction limit\u2014only a blurry oval is visible.',
        sem: 'A flat resin-embedded section has almost no surface height relief, so SEM shows only faint contours instead of the stained internal membranes.',
        tem: 'Transmitted electrons pass through the 70 nm heavy-metal-stained slice, sharply resolving the double membrane, folded cristae, and 20 nm ribosomes.'
      }
    },
    phage: {
      id: 'phage',
      name: 'Bacteriophage T4 Viruses',
      fovNm: 400,
      featureNm: 12,
      scaleBarLabel: '100 nm',
      scaleBarFrac: 0.25,
      bio: true,
      idealMode: 'tem',
      notes: {
        light: 'At ~100 nm wide, T4 viruses sit well below the visible-light diffraction barrier (~244 nm) and vanish into diffuse haze.',
        sem: 'SEM detects surface bumps for the viral capsids, but typical probe widths blur the delicate 6 nm tail fibers.',
        tem: 'Negative-stained TEM resolves the faceted icosahedral capsid, banded contractile tail sheath, baseplate, and individual spider-like tail fibers.'
      }
    },
    gold: {
      id: 'gold',
      name: 'Gold Crystal Lattice (Au [110])',
      fovNm: 4.0,
      featureNm: 0.235,
      scaleBarLabel: '1 nm',
      scaleBarFrac: 0.25,
      bio: false,
      idealMode: 'tem',
      notes: {
        light: 'Visible light (500 nm) is more than 2,000\u00D7 larger than the 0.235 nm gold atomic spacing\u2014zero crystal structure can be resolved.',
        sem: 'Even a sharp ~1.5 nm SEM beam averages across dozens of gold atoms at once, showing only a smooth metallic foil.',
        tem: 'Above ~150\u2013300 kV with optimal focus and high vacuum, HRTEM resolves individual columns of gold atoms, a crystal twin boundary, and a lattice dislocation.'
      }
    }
  };

  var LANDMARKS = {
    hair: {
      title: 'Human Hair (~80 \u00B5m / 80,000 nm)',
      sizeText: '80 \u00B5m (8.0 \u00D7 10\u207B\u2075 m)',
      instruments: 'Unaided Eye (barely) \u00B7 Optical Light \u00B7 SEM',
      detail: 'Near the threshold of unaided human vision (~50\u2013100 \u00B5m). An optical microscope reveals its translucent shaft, while SEM reveals overlapping cuticle scales in crisp 3D relief.',
      specimen: null
    },
    pollen: {
      title: 'Pollen Grain (~30 \u00B5m / 30,000 nm)',
      sizeText: '30 \u00B5m (3.0 \u00D7 10\u207B\u2075 m)',
      instruments: 'Optical Light \u00B7 SEM',
      detail: 'Too small for the unaided eye. Light microscopy sees its silhouette, while SEM captures the 3D geometry of spines and pores across the entire curved grain.',
      specimen: 'pollen',
      mode: 'sem',
      kv: 20
    },
    rbc: {
      title: 'Red Blood Cell (~8 \u00B5m / 8,000 nm)',
      sizeText: '8 \u00B5m (8.0 \u00D7 10\u207B\u2076 m)',
      instruments: 'Optical Light \u00B7 SEM \u00B7 TEM (thin slice)',
      detail: 'A classic optical microscopy subject. SEM highlights its smooth biconcave disk geometry, whereas TEM shows the uniform hemoglobin-packed interior.',
      specimen: null
    },
    mitochondrion: {
      title: 'Mitochondrion (~1 \u00B5m / 1,000 nm, cristae ~28 nm)',
      sizeText: '1 \u00B5m long, 28 nm cristae (10\u207B\u2076 m)',
      instruments: 'Light (outer blob only) \u00B7 TEM (internal cristae)',
      detail: 'The whole organelle sits near the optical limit, while its folded inner cristae (~20\u201330 nm) require TEM to resolve cleanly.',
      specimen: 'mitochondrion',
      mode: 'tem',
      kv: 120
    },
    optical: {
      title: 'Visible Light Diffraction Limit (~200\u2013250 nm)',
      sizeText: '200 nm (2.0 \u00D7 10\u207B\u2077 m)',
      instruments: 'Boundary between Optical Light and Electron Microscopy',
      detail: 'Abbe\u2019s diffraction limit (d \u2248 \u03BB / 2NA) prevents conventional 500 nm light microscopes from separating features closer than ~200 nm.',
      specimen: null
    },
    phage: {
      title: 'Bacteriophage T4 Virus (~100 nm)',
      sizeText: '100 nm wide, 6 nm fibers (10\u207B\u2077 m)',
      instruments: 'SEM (capsid bump) \u00B7 TEM / Cryo-EM (full structure)',
      detail: 'Smaller than the wavelength of visible light. Negative-stained TEM and Cryo-EM reveal its icosahedral head, tail sheath, and 6 nm landing-gear fibers.',
      specimen: 'phage',
      mode: 'tem',
      kv: 120
    },
    ribosome: {
      title: '70S Ribosome (~25 nm)',
      sizeText: '25 nm (2.5 \u00D7 10\u207B\u2078 m)',
      instruments: 'TEM \u00B7 Cryo-EM',
      detail: 'Macromolecular protein-RNA machine. Flash-freezing thousands of ribosomes in vitreous ice lets Cryo-EM reconstruct their 3D structure at near-atomic detail.',
      specimen: null
    },
    atom: {
      title: 'Gold Atomic Lattice Spacing (0.235 nm / 235 pm)',
      sizeText: '0.235 nm (2.35 \u00D7 10\u207B\u00B9\u2070 m)',
      instruments: 'High-Resolution TEM (200\u2013300 kV)',
      detail: 'At 200\u2013300 kV, electron de Broglie wavelengths shrink to ~2 pm, letting aberration-corrected TEM resolve columns of individual gold atoms.',
      specimen: 'gold',
      mode: 'tem',
      kv: 300
    }
  };

  function computeElectronPhysics(kv) {
    var V = Math.max(1, kv) * 1000;
    var eV = QE * V;
    var restEnergy = ME * C * C;
    var lambdaNrNm = (H / Math.sqrt(2 * ME * eV)) * 1e9;
    var lambdaRelNm = (H / Math.sqrt(2 * ME * eV * (1 + eV / (2 * restEnergy)))) * 1e9;
    var gamma = 1 + eV / restEnergy;
    var beta = Math.sqrt(Math.max(0, 1 - 1 / (gamma * gamma)));
    return {
      kv: kv,
      lambdaNrNm: lambdaNrNm,
      lambdaRelNm: lambdaRelNm,
      lambdaNrPm: lambdaNrNm * 1000,
      lambdaRelPm: lambdaRelNm * 1000,
      gamma: gamma,
      beta: beta,
      ratioToLight: 500 / lambdaRelNm
    };
  }

  function computeEffectiveResolutionNm(state) {
    var phys = computeElectronPhysics(state.kv);
    var defocus = Math.abs(state.focus);
    var vacGap = Math.max(0, 98 - state.vacuum);
    var d0Nm;
    var dNm;
    var transmission = 1;

    if (state.mode === 'light') {
      d0Nm = 244;
      dNm = d0Nm + defocus * 14;
    } else if (state.mode === 'sem') {
      d0Nm = 1.4 + 45 / Math.max(5, state.kv) + Math.max(0, state.kv - 40) * 0.04;
      dNm = d0Nm + defocus * 2.2 + vacGap * vacGap * 0.08;
      transmission = Math.max(0.06, Math.exp(-Math.pow(vacGap / 36, 2.2)));
    } else {
      var Cs = 0.5e-3;
      var lambdaM = phys.lambdaRelNm * 1e-9;
      d0Nm = 0.65 * Math.pow(Cs * Math.pow(lambdaM, 3), 0.25) * 1e9;
      dNm = d0Nm + defocus * 0.09 + vacGap * vacGap * 0.025;
      transmission = Math.max(0.06, Math.exp(-Math.pow(vacGap / 36, 2.2)));
    }

    return {
      d0Nm: d0Nm,
      dNm: dNm,
      transmission: transmission,
      phys: phys
    };
  }

  function formatLengthNm(nm) {
    if (nm >= 1000) return (nm / 1000).toFixed(2) + ' \u00B5m';
    if (nm >= 10) return nm.toFixed(1) + ' nm';
    if (nm >= 1) return nm.toFixed(2) + ' nm';
    return (nm * 1000).toFixed(0) + ' pm (' + nm.toFixed(3) + ' nm)';
  }

  function formatVacuumPa(vacPct) {
    var exp = 5 - (vacPct / 100) * 11;
    var rounded = Math.round(exp);
    var supMap = { '-': '\u207B', '0': '\u2070', '1': '\u00B9', '2': '\u00B2', '3': '\u00B3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
    var str = String(rounded).split('').map(function (ch) { return supMap[ch] || ch; }).join('');
    return '10' + str + ' Pa';
  }

  function seeded(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  /* ── Procedural Specimen Renderers (360×360 cached offscreen canvases) ── */
  var specimenCache = {};

  function getSpecimenCanvas(specId, mode) {
    var key = specId + ':' + mode;
    if (specimenCache[key]) return specimenCache[key];

    var c = document.createElement('canvas');
    c.width = 360;
    c.height = 360;
    var g = c.getContext('2d');

    if (specId === 'pollen') drawPollen(g, mode);
    else if (specId === 'mitochondrion') drawMitochondrion(g, mode);
    else if (specId === 'phage') drawPhage(g, mode);
    else drawGoldLattice(g, mode);

    specimenCache[key] = c;
    return c;
  }

  function drawPollen(g, mode) {
    var w = 360, h = 360, cx = 180, cy = 180;
    if (mode === 'light') {
      var bg = g.createRadialGradient(cx, cy, 30, cx, cy, 240);
      bg.addColorStop(0, '#f8faf2');
      bg.addColorStop(1, '#dce3d1');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);

      g.fillStyle = 'rgba(180, 140, 42, 0.25)';
      for (var s = 0; s < 24; s++) {
        var ang = (s / 24) * Math.PI * 2;
        var sx = cx + Math.cos(ang) * 98;
        var sy = cy + Math.sin(ang) * 98;
        g.beginPath();
        g.moveTo(cx + Math.cos(ang - 0.08) * 84, cy + Math.sin(ang - 0.08) * 84);
        g.lineTo(sx, sy);
        g.lineTo(cx + Math.cos(ang + 0.08) * 84, cy + Math.sin(ang + 0.08) * 84);
        g.closePath();
        g.fill();
      }
      var body = g.createRadialGradient(cx - 24, cy - 24, 15, cx, cy, 92);
      body.addColorStop(0, '#fde68a');
      body.addColorStop(0.7, '#d97706');
      body.addColorStop(1, '#78350f');
      g.fillStyle = body;
      g.beginPath();
      g.arc(cx, cy, 86, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(120, 53, 15, 0.6)';
      g.lineWidth = 4;
      g.stroke();
      return;
    }

    if (mode === 'tem') {
      g.fillStyle = '#d4d8dd';
      g.fillRect(0, 0, w, h);
      for (var i = 0; i < 160; i++) {
        g.fillStyle = i % 2 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.04)';
        g.fillRect(seeded(i) * w, seeded(i + 9) * h, 14, 14);
      }
      g.fillStyle = '#0b0e12';
      g.beginPath();
      g.arc(cx, cy, 92, 0, Math.PI * 2);
      g.fill();
      for (var j = 0; j < 26; j++) {
        var a = (j / 26) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(a - 0.09) * 86, cy + Math.sin(a - 0.09) * 86);
        g.lineTo(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112);
        g.lineTo(cx + Math.cos(a + 0.09) * 86, cy + Math.sin(a + 0.09) * 86);
        g.closePath();
        g.fill();
      }
      g.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(cx, cy, 93, 0, Math.PI * 2);
      g.stroke();
      return;
    }

    // SEM 3D surface topography
    var stage = g.createRadialGradient(cx, cy, 40, cx, cy, 250);
    stage.addColorStop(0, '#1e252c');
    stage.addColorStop(1, '#090c10');
    g.fillStyle = stage;
    g.fillRect(0, 0, w, h);

    // Subtle carbon tape grain
    for (var t = 0; t < 400; t++) {
      g.fillStyle = t % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.08)';
      g.fillRect(seeded(t * 3) * w, seeded(t * 5) * h, 2, 2);
    }

    // Cast shadow
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.beginPath();
    g.ellipse(cx + 18, cy + 28, 96, 88, 0, 0, Math.PI * 2);
    g.fill();

    // Rim spines around perimeter
    for (var k = 0; k < 28; k++) {
      var angle = (k / 28) * Math.PI * 2;
      var lightDot = Math.cos(angle + Math.PI * 0.75);
      var shade = Math.round(135 + lightDot * 95);
      g.fillStyle = 'rgb(' + shade + ',' + shade + ',' + Math.min(255, shade + 6) + ')';
      g.beginPath();
      g.moveTo(cx + Math.cos(angle - 0.11) * 84, cy + Math.sin(angle - 0.11) * 84);
      g.lineTo(cx + Math.cos(angle) * 116, cy + Math.sin(angle) * 116);
      g.lineTo(cx + Math.cos(angle + 0.11) * 84, cy + Math.sin(angle + 0.11) * 84);
      g.closePath();
      g.fill();
    }

    // Spherical exine shell with SE edge brightness
    var sphere = g.createRadialGradient(cx - 28, cy - 28, 12, cx, cy, 96);
    sphere.addColorStop(0, '#dbe2ea');
    sphere.addColorStop(0.55, '#8e9aa7');
    sphere.addColorStop(0.86, '#48525e');
    sphere.addColorStop(0.97, '#c7d2de');
    sphere.addColorStop(1, '#313942');
    g.fillStyle = sphere;
    g.beginPath();
    g.arc(cx, cy, 90, 0, Math.PI * 2);
    g.fill();

    // Micro-pores across shell
    for (var p = 0; p < 120; p++) {
      var r = 10 + Math.sqrt(seeded(p + 1)) * 75;
      var th = seeded(p + 200) * Math.PI * 2;
      var px = cx + Math.cos(th) * r;
      var py = cy + Math.sin(th) * r;
      g.fillStyle = 'rgba(15, 20, 26, 0.45)';
      g.beginPath();
      g.arc(px, py, 1.5 + seeded(p + 500) * 1.4, 0, Math.PI * 2);
      g.fill();
    }

    // Front-facing spines for 3D depth
    for (var f = 0; f < 34; f++) {
      var fr = 12 + Math.sqrt(seeded(f + 77)) * 74;
      var fth = seeded(f + 333) * Math.PI * 2;
      var fx = cx + Math.cos(fth) * fr;
      var fy = cy + Math.sin(fth) * fr;
      var nx = (fx - cx) / 90;
      var ny = (fy - cy) / 90;
      var tipX = fx + nx * 24;
      var tipY = fy + ny * 24;
      var lum = Math.round(165 - (nx + ny) * 35);
      var sg = g.createLinearGradient(fx, fy, tipX, tipY);
      sg.addColorStop(0, 'rgb(' + (lum - 35) + ',' + (lum - 35) + ',' + (lum - 30) + ')');
      sg.addColorStop(1, 'rgb(' + Math.min(250, lum + 55) + ',' + Math.min(250, lum + 55) + ',' + Math.min(255, lum + 60) + ')');
      g.fillStyle = sg;
      g.beginPath();
      g.moveTo(fx - ny * 7 - nx * 2, fy + nx * 7 - ny * 2);
      g.lineTo(tipX, tipY);
      g.lineTo(fx + ny * 7 - nx * 2, fy - nx * 7 - ny * 2);
      g.closePath();
      g.fill();
    }
  }

  function drawMitochondrion(g, mode) {
    var w = 360, h = 360, cx = 180, cy = 180;
    if (mode === 'light') {
      g.fillStyle = '#f1e8f2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(190, 120, 165, 0.42)';
      g.beginPath();
      g.ellipse(cx, cy, 108, 60, -0.22, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = 'rgba(130, 60, 110, 0.5)';
      g.lineWidth = 3;
      g.stroke();
      return;
    }

    if (mode === 'sem') {
      g.fillStyle = '#3b424c';
      g.fillRect(0, 0, w, h);
      for (var s = 0; s < 250; s++) {
        g.fillStyle = s % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
        g.fillRect(seeded(s) * w, seeded(s + 91) * h, 4, 2);
      }
      g.strokeStyle = 'rgba(203, 213, 225, 0.35)';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(cx, cy, 106, 58, -0.22, 0, Math.PI * 2);
      g.stroke();
      return;
    }

    // TEM 70 nm stained thin section
    g.fillStyle = '#cfd5dc';
    g.fillRect(0, 0, w, h);
    for (var m = 0; m < 450; m++) {
      g.fillStyle = m % 3 === 0 ? 'rgba(30,41,59,0.08)' : 'rgba(255,255,255,0.06)';
      g.beginPath();
      g.arc(seeded(m * 2) * w, seeded(m * 7) * h, 1.4, 0, Math.PI * 2);
      g.fill();
    }

    // Cytoplasmic ribosomes (~20 nm dark dots)
    g.fillStyle = '#2b3440';
    for (var r = 0; r < 65; r++) {
      var rx = seeded(r + 41) * w;
      var ry = seeded(r + 89) * h;
      g.beginPath();
      g.arc(rx, ry, 2.2, 0, Math.PI * 2);
      g.fill();
    }

    g.save();
    g.translate(cx, cy);
    g.rotate(-0.22);

    // Outer membrane
    g.fillStyle = '#8b95a3';
    g.strokeStyle = '#1f2937';
    g.lineWidth = 4.5;
    g.beginPath();
    g.ellipse(0, 0, 118, 66, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Inner matrix
    g.fillStyle = '#a3adb9';
    g.strokeStyle = '#293443';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(0, 0, 109, 57, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    // Lamellar cristae folds
    g.strokeStyle = '#1e2733';
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    var xs = [-84, -62, -40, -18, 4, 26, 48, 70, 90];
    xs.forEach(function (x, idx) {
      var hLim = 54 * Math.sqrt(Math.max(0.1, 1 - (x / 109) * (x / 109)));
      var fromTop = idx % 2 === 0;
      var y0 = fromTop ? -hLim : hLim;
      var y1 = fromTop ? hLim * 0.32 : -hLim * 0.32;
      g.fillStyle = '#dde3ea';
      g.beginPath();
      g.roundRect(x - 4, Math.min(y0, y1), 8, Math.abs(y1 - y0), 4);
      g.fill();
      g.stroke();
    });

    // Dark matrix granules
    g.fillStyle = '#111827';
    [[-50, -14], [-10, 16], [34, -10], [64, 12], [-72, 10]].forEach(function (pt) {
      g.beginPath();
      g.arc(pt[0], pt[1], 4.2, 0, Math.PI * 2);
      g.fill();
    });

    g.restore();
  }

  function drawPhage(g, mode) {
    var w = 360, h = 360;
    if (mode === 'light') {
      g.fillStyle = '#eef2f5';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(100, 116, 139, 0.28)';
      [[110, 140], [235, 195], [160, 265]].forEach(function (p) {
        g.beginPath();
        g.arc(p[0], p[1], 24, 0, Math.PI * 2);
        g.fill();
      });
      return;
    }

    if (mode === 'sem') {
      g.fillStyle = '#1b222a';
      g.fillRect(0, 0, w, h);
      [[115, 135, -0.3], [235, 185, 0.4], [155, 255, 0.1]].forEach(function (p) {
        g.save();
        g.translate(p[0], p[1]);
        g.rotate(p[2]);
        var grad = g.createRadialGradient(-8, -10, 4, 0, 0, 34);
        grad.addColorStop(0, '#e2e8f0');
        grad.addColorStop(1, '#475569');
        g.fillStyle = grad;
        g.beginPath();
        g.ellipse(0, -18, 22, 27, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#94a3b8';
        g.fillRect(-6, 9, 12, 34);
        g.restore();
      });
      return;
    }

    // TEM negative-stain carbon grid
    g.fillStyle = '#9aa3ad';
    g.fillRect(0, 0, w, h);
    for (var n = 0; n < 500; n++) {
      g.fillStyle = n % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
      g.fillRect(seeded(n * 3) * w, seeded(n * 11) * h, 2, 2);
    }

    var phages = [
      { x: 118, y: 122, rot: -0.35, scale: 1.05 },
      { x: 244, y: 175, rot: 0.42, scale: 0.98 },
      { x: 145, y: 262, rot: -0.1, scale: 0.92 }
    ];

    phages.forEach(function (ph) {
      g.save();
      g.translate(ph.x, ph.y);
      g.rotate(ph.rot);
      g.scale(ph.scale, ph.scale);

      // Dark negative stain puddle around phage
      g.fillStyle = 'rgba(20, 26, 33, 0.34)';
      g.beginPath();
      g.ellipse(0, 12, 42, 68, 0, 0, Math.PI * 2);
      g.fill();

      // Spider-like tail fibers (6 nm)
      g.strokeStyle = '#e5ebf1';
      g.lineWidth = 2.2;
      g.lineCap = 'round';
      [-1, 1].forEach(function (side) {
        [0, 1, 2].forEach(function (idx) {
          g.beginPath();
          g.moveTo(side * 8, 42);
          g.lineTo(side * (20 + idx * 7), 50 + idx * 5);
          g.lineTo(side * (28 + idx * 9), 70 - idx * 4);
          g.stroke();
        });
      });

      // Hexagonal baseplate
      g.fillStyle = '#f1f5f9';
      g.strokeStyle = '#1e293b';
      g.lineWidth = 1.6;
      g.fillRect(-10, 39, 20, 6);
      g.strokeRect(-10, 39, 20, 6);

      // Banded contractile tail sheath
      for (var b = 0; b < 7; b++) {
        g.fillStyle = b % 2 ? '#cbd5e1' : '#f8fafc';
        g.fillRect(-6, 7 + b * 4.5, 12, 4);
      }
      g.strokeRect(-6, 7, 12, 32);

      // Collar
      g.fillStyle = '#e2e8f0';
      g.fillRect(-8, 3, 16, 4);

      // Faceted icosahedral capsid head
      g.fillStyle = '#edf2f7';
      g.strokeStyle = '#1f2937';
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(0, -48);
      g.lineTo(24, -30);
      g.lineTo(24, -10);
      g.lineTo(0, 4);
      g.lineTo(-24, -10);
      g.lineTo(-24, -30);
      g.closePath();
      g.fill();
      g.stroke();

      // Facet lines
      g.strokeStyle = 'rgba(51, 65, 85, 0.55)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(0, -48);
      g.lineTo(0, 4);
      g.moveTo(-24, -30);
      g.lineTo(24, -10);
      g.moveTo(24, -30);
      g.lineTo(-24, -10);
      g.stroke();

      g.restore();
    });
  }

  function drawGoldLattice(g, mode) {
    var w = 360, h = 360;
    if (mode === 'light') {
      g.fillStyle = '#cbd5e1';
      g.fillRect(0, 0, w, h);
      return;
    }

    if (mode === 'sem') {
      var foil = g.createLinearGradient(0, 0, w, h);
      foil.addColorStop(0, '#5a6470');
      foil.addColorStop(0.5, '#727d8a');
      foil.addColorStop(1, '#4c5560');
      g.fillStyle = foil;
      g.fillRect(0, 0, w, h);
      for (var i = 0; i < 300; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
        g.fillRect(seeded(i) * w, seeded(i + 15) * h, 3, 3);
      }
      return;
    }

    // HRTEM Gold [110] atomic column lattice (fov = 4 nm => 1 nm = 90 px => 0.235 nm ≈ 21.15 px)
    g.fillStyle = '#090d11';
    g.fillRect(0, 0, w, h);

    var spacing = 21.2;
    var rowSpacing = 18.4;

    for (var row = -3; row < 24; row++) {
      for (var col = -3; col < 22; col++) {
        var bx = col * spacing + (row % 2 ? spacing * 0.5 : 0);
        var by = row * rowSpacing;

        // Twin boundary along diagonal x + 0.55 y = 265
        var inRightDomain = bx + 0.55 * by > 275;
        var ax = bx;
        var ay = by;
        if (inRightDomain) {
          ax = bx + Math.sin(row * 0.4) * 1.5 + 3;
          ay = by - (bx - 210) * 0.28;
        }
        // Edge dislocation near (135, 175): skip half-plane below
        if (!inRightDomain && col === 6 && row > 9) continue;
        if (!inRightDomain && col > 6 && row > 9) ax -= spacing * 0.45;

        if (ax < -16 || ax > w + 16 || ay < -16 || ay > h + 16) continue;

        var atomGrad = g.createRadialGradient(ax, ay, 0.5, ax, ay, 8.2);
        atomGrad.addColorStop(0, '#fefce8');
        atomGrad.addColorStop(0.35, '#e2e8f0');
        atomGrad.addColorStop(0.75, 'rgba(148, 163, 184, 0.22)');
        atomGrad.addColorStop(1, 'rgba(9, 13, 17, 0)');
        g.fillStyle = atomGrad;
        g.beginPath();
        g.arc(ax, ay, 8.2, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  /* ── Main App Boot ── */
  function init() {
    var canvas = document.getElementById('em-canvas');
    if (!canvas || !window.SimKit) return;

    var state = {
      mode: 'sem',
      specimen: 'pollen',
      kv: 30,
      focus: 0,
      vacuum: 99,
      charging: false,
      bioDamage: false,
      time: 0
    };

    var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Controls
    var modeBtns = document.querySelectorAll('[data-em-mode]');
    var specimenSel = document.getElementById('em-specimen');
    var autoFocusBtn = document.getElementById('em-autofocus');
    var voltageInput = document.getElementById('em-voltage');
    var focusInput = document.getElementById('em-focus');
    var vacuumInput = document.getElementById('em-vacuum');
    var chargingInput = document.getElementById('em-charging');
    var bioDamageInput = document.getElementById('em-biodamage');

    var voltageOut = document.getElementById('em-voltage-out');
    var focusOut = document.getElementById('em-focus-out');
    var vacuumOut = document.getElementById('em-vacuum-out');
    var specNoteEl = document.getElementById('em-specimen-note');

    // Telemetry outputs (main + sidebar mirror)
    var telLambda = document.getElementById('em-tel-lambda');
    var telLambdaSub = document.getElementById('em-tel-lambda-sub');
    var telSpeed = document.getElementById('em-tel-speed');
    var telSpeedSub = document.getElementById('em-tel-speed-sub');
    var telRes = document.getElementById('em-tel-res');
    var telResStatus = document.getElementById('em-tel-res-status');
    var telVac = document.getElementById('em-tel-vac');
    var telVacSub = document.getElementById('em-tel-vac-sub');
    var sideTelemetry = document.getElementById('em-side-telemetry');

    var view = null;
    view = window.SimKit.canvas2d(canvas, {
      onResize: function () { if (view) render(); }
    });

    function syncControlsUI() {
      modeBtns.forEach(function (btn) {
        var active = btn.getAttribute('data-em-mode') === state.mode;
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.classList.toggle('is-active', active);
      });
      if (specimenSel && specimenSel.value !== state.specimen) specimenSel.value = state.specimen;
      if (voltageInput) {
        voltageInput.value = String(state.kv);
        voltageInput.disabled = state.mode === 'light';
      }
      if (focusInput) focusInput.value = String(state.focus);
      if (vacuumInput) {
        vacuumInput.value = String(state.vacuum);
        vacuumInput.disabled = state.mode === 'light';
      }
      if (chargingInput) {
        chargingInput.checked = state.charging;
        chargingInput.disabled = state.mode !== 'sem';
      }
      if (bioDamageInput) {
        bioDamageInput.checked = state.bioDamage;
        bioDamageInput.disabled = state.mode === 'light';
      }

      if (voltageOut) {
        voltageOut.textContent = state.mode === 'light' ? 'N/A (500 nm light)' : state.kv + ' kV';
      }
      if (focusOut) {
        if (state.focus === 0) focusOut.textContent = '0 (Optimal)';
        else focusOut.textContent = (state.focus > 0 ? '+' : '') + state.focus + (state.focus > 0 ? ' (Over-focused)' : ' (Under-focused)');
      }
      if (vacuumOut) {
        vacuumOut.textContent = state.mode === 'light' ? 'Ambient air (OK for photons)' : state.vacuum + '% (' + formatVacuumPa(state.vacuum) + ')';
      }

      var spec = SPECIMENS[state.specimen];
      if (specNoteEl && spec) {
        specNoteEl.textContent = spec.notes[state.mode];
      }

      updateTelemetry();
    }

    function updateTelemetry() {
      var res = computeEffectiveResolutionNm(state);
      var spec = SPECIMENS[state.specimen];

      if (state.mode === 'light') {
        if (telLambda) telLambda.textContent = '500 nm';
        if (telLambdaSub) telLambdaSub.textContent = 'Green visible photons (baseline 1\u00D7)';
        if (telSpeed) telSpeed.textContent = '100% c';
        if (telSpeedSub) telSpeedSub.textContent = 'Photons travel at speed of light';
        if (telVac) telVac.textContent = '10\u2075 Pa · 100%';
        if (telVacSub) telVacSub.textContent = 'Photons pass freely through air';
      } else {
        var pm = res.phys.lambdaRelPm;
        if (telLambda) telLambda.textContent = pm >= 10 ? pm.toFixed(1) + ' pm' : pm.toFixed(2) + ' pm';
        if (telLambdaSub) telLambdaSub.textContent = Math.round(res.phys.ratioToLight).toLocaleString() + '\u00D7 shorter than 500 nm light';
        if (telSpeed) telSpeed.textContent = (res.phys.beta * 100).toFixed(1) + '% c';
        if (telSpeedSub) telSpeedSub.textContent = 'Relativistic \u03B3 = ' + res.phys.gamma.toFixed(3);
        if (telVac) telVac.textContent = formatVacuumPa(state.vacuum) + ' \u00B7 ' + Math.round(res.transmission * 100) + '%';
        if (telVacSub) telVacSub.textContent = res.transmission > 0.9 ? 'Mean free path > column length' : 'Air collisions scatter beam!';
      }

      var statusText;
      var statusClass;
      if (res.dNm <= spec.featureNm) {
        statusText = 'Resolvable (target ' + formatLengthNm(spec.featureNm) + ')';
        statusClass = 'is-good';
      } else if (res.dNm <= spec.featureNm * 1.6) {
        statusText = 'Marginal (target ' + formatLengthNm(spec.featureNm) + ')';
        statusClass = 'is-warn';
      } else {
        statusText = 'Unresolvable (target ' + formatLengthNm(spec.featureNm) + ')';
        statusClass = 'is-bad';
      }

      if (telRes) telRes.textContent = formatLengthNm(res.dNm);
      if (telResStatus) {
        telResStatus.textContent = statusText;
        telResStatus.className = 'em-tel-sub ' + statusClass;
      }

      if (sideTelemetry) {
        var lamTxt = state.mode === 'light' ? '500 nm' : res.phys.lambdaRelPm.toFixed(2) + ' pm';
        sideTelemetry.innerHTML =
          '<div><strong>Mode:</strong> ' + state.mode.toUpperCase() + ' \u00B7 ' + spec.name + '</div>' +
          '<div><strong>Wavelength \u03BB:</strong> ' + lamTxt + '</div>' +
          '<div><strong>Resolution d:</strong> ' + formatLengthNm(res.dNm) + '</div>' +
          '<div><strong>Status:</strong> ' + statusText + '</div>';
      }
    }

    function drawColumnPane(ctx, x, y, w, h, res) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      var bg = ctx.createLinearGradient(x, y, x, y + h);
      bg.addColorStop(0, '#071117');
      bg.addColorStop(1, '#0b1822');
      ctx.fillStyle = bg;
      ctx.fillRect(x, y, w, h);

      // Subtle technical grid
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.08)';
      ctx.lineWidth = 1;
      for (var gx = x + 20; gx < x + w; gx += 28) {
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx, y + h); ctx.stroke();
      }
      for (var gy = y + 20; gy < y + h; gy += 28) {
        ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + w, gy); ctx.stroke();
      }

      var cx = x + w * 0.5;
      var colHalf = Math.min(w * 0.36, 98);
      var sourceY = y + 36;
      var condenserY = y + h * 0.34;
      var objectiveY = y + h * 0.55;
      var stageY = y + h * 0.77;
      var detectorY = y + h - 26;

      // Vacuum chamber walls
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - colHalf, y + 18, colHalf * 2, h - 32);

      // Gas molecules when vacuum is imperfect
      var airCount = state.mode === 'light' ? 14 : Math.round((100 - state.vacuum) * 0.65);
      for (var m = 0; m < airCount; m++) {
        var mx = cx - colHalf + 10 + seeded(m * 13 + 7) * (colHalf * 2 - 20);
        var my = y + 48 + ((seeded(m * 19 + 3) * (h - 90) + state.time * 18 * (0.4 + seeded(m))) % (h - 90));
        ctx.fillStyle = state.mode === 'light' ? 'rgba(148, 163, 184, 0.24)' : 'rgba(251, 146, 60, 0.72)';
        ctx.beginPath();
        ctx.arc(mx, my, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Source emitter / lamp
      ctx.fillStyle = state.mode === 'light' ? '#fef08a' : '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(cx - 32, sourceY - 14, 64, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.mode === 'light' ? 'LAMP' : 'E-GUN', cx, sourceY - 2);

      // Anode plate
      if (state.mode !== 'light') {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(cx - colHalf + 12, sourceY + 18, colHalf - 22, 5);
        ctx.fillRect(cx + 10, sourceY + 18, colHalf - 22, 5);
      }

      // Beam envelope & focus crossover
      var focusShift = state.focus * 2.2;
      var focusY = stageY - focusShift;
      var waist = state.mode === 'light' ? 12 : Math.max(2.5, 10 - (state.kv / 300) * 6);
      var spreadAtStage = Math.max(waist, Math.abs(focusY - stageY) * 0.35 + waist);

      var beamGrad = ctx.createLinearGradient(0, sourceY, 0, detectorY);
      if (state.mode === 'light') {
        beamGrad.addColorStop(0, 'rgba(134, 239, 172, 0.52)');
        beamGrad.addColorStop(1, 'rgba(74, 222, 128, 0.14)');
      } else {
        beamGrad.addColorStop(0, 'rgba(56, 189, 248, 0.65)');
        beamGrad.addColorStop(1, 'rgba(20, 184, 166, 0.12)');
      }

      var scanOffset = state.mode === 'sem' ? Math.sin(state.time * 2.6) * 20 : 0;

      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(cx - 8, sourceY + 4);
      ctx.lineTo(cx - 28, condenserY);
      ctx.lineTo(cx - 18, objectiveY);
      ctx.lineTo(cx + scanOffset - spreadAtStage, stageY);
      ctx.lineTo(cx + scanOffset + spreadAtStage, stageY);
      ctx.lineTo(cx + 18, objectiveY);
      ctx.lineTo(cx + 28, condenserY);
      ctx.lineTo(cx + 8, sourceY + 4);
      ctx.closePath();
      ctx.fill();

      // Transmitted beam in TEM / Light
      if (state.mode !== 'sem') {
        ctx.fillStyle = state.mode === 'light' ? 'rgba(134, 239, 172, 0.22)' : 'rgba(45, 212, 191, 0.28)';
        ctx.beginPath();
        ctx.moveTo(cx - spreadAtStage, stageY + 4);
        ctx.lineTo(cx - 38, detectorY);
        ctx.lineTo(cx + 38, detectorY);
        ctx.lineTo(cx + spreadAtStage, stageY + 4);
        ctx.closePath();
        ctx.fill();
      }

      // Animated electron / photon pulses + vacuum scattering sparks
      var particleCount = 12;
      var speed = state.mode === 'light' ? 140 : 65 + res.phys.beta * 140;
      for (var p = 0; p < particleCount; p++) {
        var frac = ((p / particleCount) + (state.time * speed) / h) % 1;
        var py = sourceY + 12 + frac * ((state.mode === 'sem' ? stageY : detectorY) - sourceY - 16);
        var px = cx + (p % 2 === 0 ? -1 : 1) * (4 + Math.sin(p * 1.7) * 6);
        if (py > stageY - 40 && state.mode === 'sem') px += scanOffset * ((py - (stageY - 40)) / 40);

        var scattered = state.mode !== 'light' && seeded(p + Math.floor(state.time * 2)) > res.transmission;
        if (scattered && py > sourceY + 35) {
          px += (p % 2 === 0 ? -1 : 1) * ((py - sourceY) * 0.22);
          ctx.fillStyle = '#fb7185';
        } else {
          ctx.fillStyle = state.mode === 'light' ? '#bbf7d0' : '#67e8f9';
        }
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lenses: Glass lenses in Light mode, Magnetic coils in SEM/TEM
      [condenserY, objectiveY].forEach(function (ly, idx) {
        if (state.mode === 'light') {
          ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(cx, ly, 42 - idx * 6, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          [-1, 1].forEach(function (side) {
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(cx + side * 34 - 16, ly - 8, 32, 16, 4);
            ctx.fill();
            ctx.stroke();
          });
        }
      });

      // SE Detector in SEM mode
      if (state.mode === 'sem') {
        ctx.fillStyle = '#0f766e';
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx + colHalf - 24, stageY - 42, 18, 22, 4);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(103, 232, 249, 0.7)';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(cx + scanOffset, stageY - 2);
        ctx.lineTo(cx + colHalf - 22, stageY - 31);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Specimen stage bar
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(cx - colHalf + 18, stageY, colHalf * 2 - 36, 7);

      // TEM / Light detector screen
      if (state.mode !== 'sem') {
        ctx.fillStyle = '#064e3b';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - 56, detectorY, 112, 10, 5);
        ctx.fill();
        ctx.stroke();
      }

      // Labels
      ctx.fillStyle = 'rgba(226, 232, 240, 0.86)';
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('COLUMN OPTICS', x + 12, y + 18);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.fillText(state.mode === 'light' ? 'Glass Lenses' : 'Magnetic Coils', x + 12, objectiveY + 22);
      ctx.fillText('Specimen', x + 12, stageY - 6);
      if (state.mode === 'sem') ctx.fillText('SE Detector', cx + colHalf - 62, stageY - 48);
      else ctx.fillText('Detector', cx - 22, detectorY - 5);

      ctx.restore();
    }

    function drawMicrographPane(ctx, x, y, w, h, res) {
      var spec = SPECIMENS[state.specimen];
      var srcCanvas = getSpecimenCanvas(state.specimen, state.mode);

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 12);
      ctx.clip();

      var vpX = x + 8, vpY = y + 8, vpW = w - 16, vpH = h - 16;
      var nmPerPx = spec.fovNm / Math.min(vpW, vpH);
      var blurPx = Math.min(24, Math.max(0, (res.dNm / nmPerPx) * 0.55));

      ctx.fillStyle = '#090d11';
      ctx.fillRect(vpX, vpY, vpW, vpH);

      // Draw specimen scaled to cover square viewport cleanly
      var drawSize = Math.max(vpW, vpH);
      var dx = vpX + (vpW - drawSize) * 0.5;
      var dy = vpY + (vpH - drawSize) * 0.5;

      if (blurPx > 0.35) ctx.filter = 'blur(' + blurPx.toFixed(1) + 'px)';
      ctx.drawImage(srcCanvas, dx, dy, drawSize, drawSize);
      ctx.filter = 'none';

      // Vacuum scattering signal degradation
      if (state.mode !== 'light' && res.transmission < 0.94) {
        var fade = (1 - res.transmission) * 0.78;
        ctx.fillStyle = 'rgba(10, 15, 22, ' + fade.toFixed(2) + ')';
        ctx.fillRect(vpX, vpY, vpW, vpH);
        var noiseDots = Math.round((1 - res.transmission) * 650);
        for (var n = 0; n < noiseDots; n++) {
          ctx.fillStyle = n % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.35)';
          ctx.fillRect(
            vpX + seeded(n * 7 + Math.floor(state.time * 4)) * vpW,
            vpY + seeded(n * 13 + Math.floor(state.time * 4)) * vpH,
            2, 2
          );
        }
      }

      // Uncoated SEM charging artifact
      if (state.charging && state.mode === 'sem') {
        for (var c = 0; c < 11; c++) {
          var sy = vpY + ((seeded(c * 29) * vpH + state.time * 24) % vpH);
          var sg = ctx.createLinearGradient(vpX, sy, vpX + vpW, sy);
          sg.addColorStop(0, 'rgba(255,255,255,0)');
          sg.addColorStop(0.35, 'rgba(255,255,255,0.75)');
          sg.addColorStop(0.7, 'rgba(255,255,255,0.25)');
          sg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sg;
          ctx.fillRect(vpX, sy, vpW, 3 + (c % 3) * 2);
        }
        var glare = ctx.createRadialGradient(vpX + vpW * 0.48, vpY + vpH * 0.46, 8, vpX + vpW * 0.48, vpY + vpH * 0.46, 95);
        glare.addColorStop(0, 'rgba(255,255,255,0.72)');
        glare.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = glare;
        ctx.fillRect(vpX, vpY, vpW, vpH);
      }

      // High-kV biological beam damage effect
      if (state.bioDamage && spec.bio && state.mode !== 'light' && state.kv >= 150) {
        var severity = Math.min(1, (state.kv - 120) / 180);
        var burn = ctx.createRadialGradient(vpX + vpW * 0.5, vpY + vpH * 0.5, 12, vpX + vpW * 0.5, vpY + vpH * 0.5, vpW * 0.36);
        burn.addColorStop(0, 'rgba(249, 115, 22, ' + (0.28 * severity).toFixed(2) + ')');
        burn.addColorStop(0.6, 'rgba(15, 23, 42, ' + (0.45 * severity).toFixed(2) + ')');
        burn.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = burn;
        ctx.fillRect(vpX, vpY, vpW, vpH);
      }

      // Animated SEM raster scan line
      if (state.mode === 'sem' && !prefersReduced) {
        var scanY = vpY + ((state.time * 82) % vpH);
        ctx.fillStyle = 'rgba(103, 232, 249, 0.45)';
        ctx.fillRect(vpX, scanY, vpW, 1.5);
      }

      // Status pill (top-left)
      var badge = 'OPTIMAL FOCUS';
      var badgeBg = 'rgba(15, 118, 110, 0.88)';
      if (state.mode !== 'light' && res.transmission < 0.72) {
        badge = 'VACUUM SCATTER';
        badgeBg = 'rgba(180, 83, 9, 0.9)';
      } else if (state.charging && state.mode === 'sem') {
        badge = 'CHARGING ARTIFACT';
        badgeBg = 'rgba(190, 18, 60, 0.9)';
      } else if (state.bioDamage && spec.bio && state.mode !== 'light' && state.kv >= 150) {
        badge = 'BEAM DAMAGE RISK';
        badgeBg = 'rgba(194, 65, 12, 0.92)';
      } else if (Math.abs(state.focus) > 2) {
        badge = state.focus > 0 ? 'OVER-FOCUSED' : 'UNDER-FOCUSED';
        badgeBg = 'rgba(180, 83, 9, 0.88)';
      } else if (res.dNm > spec.featureNm * 1.6) {
        badge = state.mode === 'light' ? 'DIFFRACTION LIMITED' : 'BELOW PROBE LIMIT';
        badgeBg = 'rgba(51, 65, 85, 0.9)';
      }

      ctx.fillStyle = 'rgba(7, 16, 19, 0.78)';
      ctx.beginPath();
      ctx.roundRect(vpX + 10, vpY + 10, Math.min(vpW - 20, 260), 26, 8);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 11px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(state.mode.toUpperCase() + ' \u00B7 ' + spec.name, vpX + 18, vpY + 27);

      ctx.fillStyle = badgeBg;
      ctx.beginPath();
      ctx.roundRect(vpX + 10, vpY + 42, 152, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px Inter, sans-serif';
      ctx.fillText(badge, vpX + 18, vpY + 57);

      // Calibrated scale bar (bottom-right)
      var barPx = Math.round(Math.min(vpW, vpH) * spec.scaleBarFrac);
      var barX = vpX + vpW - barPx - 16;
      var barY = vpY + vpH - 22;
      ctx.fillStyle = 'rgba(7, 16, 19, 0.78)';
      ctx.beginPath();
      ctx.roundRect(barX - 10, barY - 22, barPx + 20, 32, 7);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(barX, barY, barPx, 3.5);
      ctx.font = '800 11px JetBrains Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(spec.scaleBarLabel, barX + barPx * 0.5, barY - 6);

      ctx.restore();
    }

    function render() {
      if (!view) return;
      var w = view.width;
      var h = view.height;
      if (!w || !h) return;
      var ctx = view.ctx;
      var res = computeEffectiveResolutionNm(state);

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#061114';
      ctx.fillRect(0, 0, w, h);

      if (w < 620) {
        var topH = Math.round(h * 0.44);
        drawColumnPane(ctx, 0, 0, w, topH, res);
        drawMicrographPane(ctx, 0, topH, w, h - topH, res);
      } else {
        var leftW = Math.round(w * 0.42);
        drawColumnPane(ctx, 0, 0, leftW, h, res);
        drawMicrographPane(ctx, leftW, 0, w - leftW, h, res);
      }
    }

    // Bind simulator controls
    modeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.mode = btn.getAttribute('data-em-mode');
        syncControlsUI();
        render();
      });
    });

    if (specimenSel) {
      specimenSel.addEventListener('change', function () {
        state.specimen = specimenSel.value;
        syncControlsUI();
        render();
      });
    }

    if (autoFocusBtn) {
      autoFocusBtn.addEventListener('click', function () {
        state.focus = 0;
        syncControlsUI();
        render();
      });
    }

    if (voltageInput) {
      voltageInput.addEventListener('input', function () {
        state.kv = Number(voltageInput.value);
        syncControlsUI();
        render();
      });
    }

    if (focusInput) {
      focusInput.addEventListener('input', function () {
        state.focus = Number(focusInput.value);
        syncControlsUI();
        render();
      });
    }

    if (vacuumInput) {
      vacuumInput.addEventListener('input', function () {
        state.vacuum = Number(vacuumInput.value);
        syncControlsUI();
        render();
      });
    }

    if (chargingInput) {
      chargingInput.addEventListener('change', function () {
        state.charging = chargingInput.checked;
        syncControlsUI();
        render();
      });
    }

    if (bioDamageInput) {
      bioDamageInput.addEventListener('change', function () {
        state.bioDamage = bioDamageInput.checked;
        syncControlsUI();
        render();
      });
    }

    function applyPreset(opts) {
      if (opts.mode) state.mode = opts.mode;
      if (opts.specimen) state.specimen = opts.specimen;
      if (opts.kv != null) state.kv = Number(opts.kv);
      if (opts.focus != null) state.focus = Number(opts.focus);
      if (opts.vacuum != null) state.vacuum = Number(opts.vacuum);
      if (opts.charging != null) state.charging = Boolean(opts.charging);
      if (opts.bioDamage != null) state.bioDamage = Boolean(opts.bioDamage);
      syncControlsUI();
      render();
    }

    document.querySelectorAll('.em-preset-btn, [data-em-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyPreset({
          mode: btn.dataset.m || btn.dataset.mode,
          specimen: btn.dataset.s || btn.dataset.specimen,
          kv: btn.dataset.v != null ? Number(btn.dataset.v) : undefined,
          focus: btn.dataset.f != null ? Number(btn.dataset.f) : undefined,
          vacuum: btn.dataset.vac != null ? Number(btn.dataset.vac) : 99,
          charging: btn.dataset.charge === '1',
          bioDamage: btn.dataset.bio === '1'
        });
        if (btn.hasAttribute('data-scroll-sim')) {
          canvas.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
        }
      });
    });

    /* ── Interactive Scale Explorer ── */
    var scaleTitle = document.getElementById('em-scale-title');
    var scaleMeta = document.getElementById('em-scale-meta');
    var scaleDesc = document.getElementById('em-scale-desc');
    var scaleLoadBtn = document.getElementById('em-scale-load');
    var activeLandmark = null;

    document.querySelectorAll('[data-em-landmark]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-em-landmark');
        var data = LANDMARKS[id];
        if (!data) return;
        activeLandmark = data;
        document.querySelectorAll('[data-em-landmark]').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
          b.classList.toggle('is-active', b === btn);
        });
        if (scaleTitle) scaleTitle.textContent = data.title;
        if (scaleMeta) scaleMeta.textContent = data.sizeText + '  \u2022  ' + data.instruments;
        if (scaleDesc) scaleDesc.textContent = data.detail;
        if (scaleLoadBtn) {
          scaleLoadBtn.hidden = !data.specimen;
        }
      });
    });

    if (scaleLoadBtn) {
      scaleLoadBtn.addEventListener('click', function () {
        if (!activeLandmark || !activeLandmark.specimen) return;
        applyPreset({
          mode: activeLandmark.mode || 'tem',
          specimen: activeLandmark.specimen,
          kv: activeLandmark.kv || 120,
          focus: 0,
          vacuum: 99,
          charging: false,
          bioDamage: false
        });
        canvas.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
      });
    }

    /* ── Live Relativistic de Broglie Calculator ── */
    var calcRange = document.getElementById('em-calc-kv');
    var calcKvOut = document.getElementById('em-calc-kv-out');
    var calcNrOut = document.getElementById('em-calc-nr');
    var calcRelOut = document.getElementById('em-calc-rel');
    var calcBetaOut = document.getElementById('em-calc-beta');
    var calcRatioOut = document.getElementById('em-calc-ratio');

    function updateCalculator(kv) {
      var phys = computeElectronPhysics(kv);
      var shiftPct = ((phys.lambdaNrPm - phys.lambdaRelPm) / phys.lambdaNrPm) * 100;
      if (calcKvOut) calcKvOut.textContent = kv + ' kV (' + (kv * 1000).toLocaleString() + ' V)';
      if (calcNrOut) calcNrOut.textContent = phys.lambdaNrPm.toFixed(2) + ' pm';
      if (calcRelOut) calcRelOut.textContent = phys.lambdaRelPm.toFixed(2) + ' pm (\u2212' + shiftPct.toFixed(1) + '%)';
      if (calcBetaOut) calcBetaOut.textContent = (phys.beta * 100).toFixed(1) + '% of c';
      if (calcRatioOut) calcRatioOut.textContent = Math.round(phys.ratioToLight).toLocaleString() + '\u00D7 shorter';
    }

    if (calcRange) {
      calcRange.addEventListener('input', function () {
        updateCalculator(Number(calcRange.value));
      });
      document.querySelectorAll('[data-calc-kv]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var kv = Number(btn.getAttribute('data-calc-kv'));
          calcRange.value = String(kv);
          updateCalculator(kv);
        });
      });
      updateCalculator(Number(calcRange.value));
    }

    /* ── Quick Check MCQs + Score Tracker ── */
    var scoreEl = document.getElementById('em-quiz-score');
    var questions = Array.prototype.slice.call(document.querySelectorAll('.em-question'));

    function updateQuizScore() {
      var correct = questions.filter(function (q) { return q.dataset.solved === '1'; }).length;
      if (scoreEl) scoreEl.textContent = 'Score: ' + correct + ' / ' + questions.length;
    }

    questions.forEach(function (q) {
      var buttons = q.querySelectorAll('.em-options button');
      var feedback = q.querySelector('.em-feedback');
      buttons.forEach(function (button) {
        button.addEventListener('click', function () {
          buttons.forEach(function (b) { b.classList.remove('is-selected', 'is-right', 'is-wrong'); });
          var ok = button.dataset.answer === 'right';
          button.classList.add('is-selected', ok ? 'is-right' : 'is-wrong');
          q.dataset.solved = ok ? '1' : '0';
          if (feedback) {
            feedback.className = 'em-feedback ' + (ok ? 'ok' : 'err');
            feedback.textContent = button.dataset.explain || (ok ? 'Correct!' : 'Not quite\u2014check the hint in the lesson.');
          }
          updateQuizScore();
        });
      });
    });
    updateQuizScore();

    /* ── Quantitative Practice Problems ── */
    document.querySelectorAll('[data-em-problem]').forEach(function (problem) {
      var input = problem.querySelector('input');
      var checkBtn = problem.querySelector('[data-em-check]');
      var hintBtn = problem.querySelector('[data-em-hint-btn]');
      var hintBox = problem.querySelector('.em-hint');
      var feedback = problem.querySelector('.em-feedback');
      var min = Number(problem.dataset.min);
      var max = Number(problem.dataset.max);
      var okMsg = problem.dataset.ok || 'Correct!';

      function parseNumeric(raw) {
        var clean = String(raw || '').trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, '');
        if (/k$/.test(clean)) return parseFloat(clean.slice(0, -1)) * 1000;
        return parseFloat(clean);
      }

      if (hintBtn && hintBox) {
        hintBtn.addEventListener('click', function () {
          var open = hintBox.style.display === 'block';
          hintBox.style.display = open ? 'none' : 'block';
          hintBtn.textContent = open ? 'Show Hint' : 'Hide Hint';
        });
      }

      if (checkBtn && input && feedback) {
        checkBtn.addEventListener('click', function () {
          var val = parseNumeric(input.value);
          if (!Number.isFinite(val)) {
            feedback.className = 'em-feedback err';
            feedback.textContent = 'Enter a number to check your calculation.';
            return;
          }
          if (val >= min && val <= max) {
            problem.dataset.solved = '1';
            feedback.className = 'em-feedback ok';
            feedback.textContent = okMsg;
          } else {
            problem.dataset.solved = '0';
            feedback.className = 'em-feedback err';
            feedback.textContent = 'Not quite (' + val + '). Try the formula step in the hint.';
          }
          updateQuizScore();
        });
      }
    });

    /* ── Initial Render & Animation Loop ── */
    syncControlsUI();
    render();

    if (!prefersReduced) {
      window.SimKit.loop(function (dt) {
        state.time += dt;
        render();
      }, { el: canvas, maxDt: 0.05 });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
