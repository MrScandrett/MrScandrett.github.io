import {
  KEYFRAME_AGES,
  MISSIONS,
  SPEED_PRESETS,
  QUIZ_QUESTIONS,
  MAJOR_PLATE_METADATA,
  BOUNDARY_REGIMES,
  BONUS_CHALLENGE_QUESTIONS,
  getGeologicPeriod,
  getNarrativeFrame,
  getContinentLabels,
  getFossilMarkers,
  getTectonicEvents,
  getContinentVelocityVectors,
  classifyPaleolatitude,
  computeSeafloorMetrics,
  parsonsSclaterDepthKm,
  computeDriftDistance,
  computeHotspotSpeed,
  evaluateMissions,
  gradeQuiz
} from './pangaea-model.mjs';

(function () {
  'use strict';

  const EarthEngine = window.EarthEngine;
  const d3 = window.d3;
  const SimKit = window.SimKit;
  if (!EarthEngine || !d3 || !SimKit) return;

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const geoCache = Object.create(null);
  const pbData = { plates: null, boundaries: null, orogens: null, loading: null };

  const SPHERE = { type: 'Sphere' };
  const graticule = d3.geoGraticule().step([30, 30])();
  const fineGraticule = d3.geoGraticule().step([15, 15])();
  const equatorLine = {
    type: 'LineString',
    coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 0])
  };
  const tropicN = {
    type: 'LineString',
    coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 23.5])
  };
  const tropicS = {
    type: 'LineString',
    coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, -23.5])
  };

  function makeLatBand(latMin, latMax) {
    const top = Array.from({ length: 73 }, (_, i) => [-180 + i * 5, latMax]);
    const bot = Array.from({ length: 73 }, (_, i) => [180 - i * 5, latMin]);
    return { type: 'Polygon', coordinates: [[...top, ...bot, top[0]]] };
  }

  const CLIMATE_BANDS = [
    { name: 'Equatorial / Tropical', poly: makeLatBand(-23.5, 23.5), fill: 'rgba(34, 197, 94, 0.14)' },
    { name: 'Subtropical Arid (N)', poly: makeLatBand(23.5, 35), fill: 'rgba(251, 191, 36, 0.16)' },
    { name: 'Subtropical Arid (S)', poly: makeLatBand(-35, -23.5), fill: 'rgba(251, 191, 36, 0.16)' },
    { name: 'Temperate (N)', poly: makeLatBand(35, 60), fill: 'rgba(56, 189, 248, 0.10)' },
    { name: 'Temperate (S)', poly: makeLatBand(-60, -35), fill: 'rgba(56, 189, 248, 0.10)' },
    { name: 'Polar (N)', poly: makeLatBand(60, 89.5), fill: 'rgba(226, 232, 240, 0.16)' },
    { name: 'Polar (S)', poly: makeLatBand(-89.5, -60), fill: 'rgba(226, 232, 240, 0.16)' }
  ];

  // Deterministic subtle starfield for 3D Globe view
  const STARS = Array.from({ length: 90 }, (_, i) => {
    const s1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const s3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    return {
      x: s1 - Math.floor(s1),
      y: s2 - Math.floor(s2),
      r: 0.55 + (s3 - Math.floor(s3)) * 1.15,
      a: 0.25 + (s3 - Math.floor(s3)) * 0.55
    };
  });

  const state = {
    time: 240,
    playing: false,
    loop: false,
    speed: 1,
    rafId: null,
    lastFrameTs: 0,
    projectionMode: 'flat', // 'flat' | 'globe' | 'south-polar' | 'north-polar' | 'robinson' | 'peters'
    centerLon: 10,
    centerLat: -10,
    showLabels: true,
    showFossils: false,
    showTectonics: false,
    showModernOutline: false,
    compareAge: null, // null | 0 | 120 | 240
    showPlates: false,
    showVectors: false,
    showClimate: false,
    probe: null,
    missions: {
      sawPangaeaFossils: false,
      comparedAncientWithModern: false,
      visitedGlobeSouth: false,
      probedAncientCrust: false
    }
  };

  // ── DOM References ──
  const mapCanvas = document.getElementById('driftMap');
  const mapLoadingEl = document.getElementById('mapLoading');
  const playButton = document.getElementById('playButton');
  const stepBackBtn = document.getElementById('stepBackBtn');
  const stepFwdBtn = document.getElementById('stepFwdBtn');
  const speedBtn = document.getElementById('speedBtn');
  const loopBtn = document.getElementById('loopBtn');
  const resetButton = document.getElementById('resetButton');
  const slider = document.getElementById('timeSlider');
  const keyframeButtons = Array.from(document.querySelectorAll('.pd-keyframe-button'));
  const periodButtons = Array.from(document.querySelectorAll('.pd-period-seg'));

  const projButtons = Array.from(document.querySelectorAll('[data-proj]'));
  const camGroup = document.getElementById('camGroup');
  const camButtons = Array.from(document.querySelectorAll('[data-cam]'));
  const toggleLabelsBtn = document.getElementById('toggleLabelsBtn');
  const toggleFossilsBtn = document.getElementById('toggleFossilsBtn');
  const toggleTectonicsBtn = document.getElementById('toggleTectonicsBtn');
  const toggleOutlineBtn = document.getElementById('toggleOutlineBtn');
  const togglePlatesBtn = document.getElementById('togglePlatesBtn');
  const toggleVectorsBtn = document.getElementById('toggleVectorsBtn');
  const toggleClimateBtn = document.getElementById('toggleClimateBtn');
  const compareSelect = document.getElementById('compareSelect');
  const exploreModernPlatesBtn = document.getElementById('exploreModernPlatesBtn');

  const timeBadge = document.getElementById('timeBadge');
  const periodBadge = document.getElementById('periodBadge');
  const outlineBadge = document.getElementById('outlineBadge');
  const hoverReadout = document.getElementById('hoverReadout');
  const fossilLegend = document.getElementById('fossilLegend');
  const platesLegend = document.getElementById('platesLegend');
  const probeCard = document.getElementById('probeCard');
  const probeClose = document.getElementById('probeClose');
  const probeCoordsEl = document.getElementById('probeCoords');
  const probeSurfaceEl = document.getElementById('probeSurface');
  const probeBeltEl = document.getElementById('probeBelt');
  const probePlateEl = document.getElementById('probePlate');
  const probeNoteEl = document.getElementById('probeNote');

  const narrativeTitle = document.getElementById('narrativeTitle');
  const stageSummary = document.getElementById('stageSummary');
  const periodCalloutTitle = document.getElementById('periodCalloutTitle');
  const periodCalloutDesc = document.getElementById('periodCalloutDesc');
  const timeLabel = document.getElementById('timeLabel');

  const readoutTime = document.getElementById('readoutTime');
  const readoutStage = document.getElementById('readoutStage');
  const readoutOcean = document.getElementById('readoutOcean');
  const readoutMotion = document.getElementById('readoutMotion');
  const atlanticWidthVal = document.getElementById('atlanticWidthVal');
  const atlanticWidthFill = document.getElementById('atlanticWidthFill');
  const indiaLatVal = document.getElementById('indiaLatVal');
  const indiaLatFill = document.getElementById('indiaLatFill');
  const guideTitle = document.getElementById('guideTitle');
  const guideList = document.getElementById('guideList');
  const guideNote = document.getElementById('guideNote');
  const missionBadge = document.getElementById('missionBadge');
  const missionListEl = document.getElementById('missionList');

  let activeMapRequest = 0;
  let lastRenderedAge = null;
  let mapSize = { width: 1000, height: 600 };
  let ctx = null;
  const mapStage = SimKit.canvas2d(mapCanvas, {
    onResize: (c, w, h) => {
      ctx = c;
      mapSize = { width: w, height: h };
      if (lastRenderedAge !== null && geoCache[lastRenderedAge]) {
        drawMapFrame(lastRenderedAge);
      }
    }
  });
  ctx = mapStage.ctx;

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function formatCoords(lon, lat) {
    const ns = lat >= 0 ? 'N' : 'S';
    const ew = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(1)}°${ns}, ${Math.abs(lon).toFixed(1)}°${ew}`;
  }

  function getActiveProjection() {
    const w = mapSize.width || 1000;
    const h = mapSize.height || 600;
    switch (state.projectionMode) {
      case 'globe':
        return EarthEngine.projection('globe', {
          rotate: [-state.centerLon, -state.centerLat],
          extent: [[28, 22], [w - 28, h - 22]]
        });
      case 'south-polar':
        return d3.geoAzimuthalEquidistant()
          .rotate([-20, 90])
          .clipAngle(135)
          .precision(0.2)
          .fitExtent([[26, 20], [w - 26, h - 20]], SPHERE);
      case 'north-polar':
        return d3.geoAzimuthalEquidistant()
          .rotate([0, -90])
          .clipAngle(135)
          .precision(0.2)
          .fitExtent([[26, 20], [w - 26, h - 20]], SPHERE);
      case 'robinson':
        if (typeof d3.geoRobinson === 'function') {
          return EarthEngine.projection('robinson', { extent: [[16, 18], [w - 16, h - 18]] });
        }
        return EarthEngine.projection('natural-earth', { extent: [[14, 16], [w - 14, h - 16]] });
      case 'peters':
        if (typeof d3.geoCylindricalEqualArea === 'function') {
          return EarthEngine.projection('peters', { extent: [[16, 20], [w - 16, h - 20]] });
        }
        return EarthEngine.projection('natural-earth', { extent: [[14, 16], [w - 14, h - 16]] });
      default:
        return EarthEngine.projection('natural-earth', { extent: [[14, 16], [w - 14, h - 16]] });
    }
  }

  async function fetchLocalKeyframe(time) {
    const age = EarthEngine.reconstruction.nearestAge(time);
    if (geoCache[age]) return geoCache[age];
    const geo = await EarthEngine.reconstruction.load(age);
    geoCache[age] = geo;
    return geo;
  }

  async function loadPb2002Data() {
    if (pbData.plates && pbData.boundaries) return pbData;
    if (!pbData.loading) {
      const base = '../../assets/geodata/tectonics/';
      pbData.loading = Promise.all([
        fetch(`${base}pb2002-plates.json`).then((r) => r.json()),
        fetch(`${base}pb2002-boundaries.json`).then((r) => r.json()),
        fetch(`${base}pb2002-orogens.json`).then((r) => r.json()).catch(() => null)
      ]).then(([plates, boundaries, orogens]) => {
        pbData.plates = plates;
        pbData.boundaries = boundaries;
        pbData.orogens = orogens;
        return pbData;
      }).catch((err) => {
        pbData.loading = null;
        console.warn('Could not load PB2002 tectonics data:', err);
        throw err;
      });
    }
    return pbData.loading;
  }

  function findPlateAt(lonLat) {
    if (!pbData.plates || !lonLat) return null;
    for (const feat of pbData.plates.features) {
      try {
        if (d3.geoContains(feat, lonLat)) {
          return feat.properties;
        }
      } catch (_) {
        // Ignore degenerate ring
      }
    }
    return null;
  }

  // ── Drawing Helpers ──
  function drawLandRealistic(pathGen, geojson, age) {
    ctx.save();
    // 1. Subtle shallow-water continental shelf halo around all landmasses
    ctx.beginPath();
    pathGen(geojson);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 7.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.strokeStyle = 'rgba(103, 232, 249, 0.28)';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // 2. Main continental fill with subtle relief/latitude tint (honest paleoclimate shading)
    ctx.beginPath();
    pathGen(geojson);
    const h = mapSize.height || 600;
    const landFill = ctx.createLinearGradient(0, h * 0.08, 0, h * 0.94);
    if (age >= 190) {
      // Triassic / Early Jurassic — warm arid interior hint
      landFill.addColorStop(0, '#8ba87a');
      landFill.addColorStop(0.32, '#b0a672');
      landFill.addColorStop(0.55, '#9d9d68');
      landFill.addColorStop(0.78, '#738f62');
      landFill.addColorStop(1, '#58745a');
    } else if (age <= 20) {
      // Ice-house modern/Neogene — cooler poles
      landFill.addColorStop(0, '#cbd5e1');
      landFill.addColorStop(0.18, '#6e9468');
      landFill.addColorStop(0.42, '#8fa66b');
      landFill.addColorStop(0.58, '#6f9c62');
      landFill.addColorStop(0.8, '#8d9b72');
      landFill.addColorStop(1, '#dce7f2');
    } else {
      // Greenhouse Jurassic–Paleogene — lush warm palette
      landFill.addColorStop(0, '#8db180');
      landFill.addColorStop(0.5, '#6d9b62');
      landFill.addColorStop(1, '#4c6d50');
    }
    ctx.fillStyle = landFill;
    ctx.shadowColor = 'rgba(2, 10, 18, 0.45)';
    ctx.shadowBlur = 11;
    ctx.shadowOffsetY = 2;
    // Nonzero fill keeps continental unions clean with zero internal plate borders.
    ctx.fill();
    ctx.restore();
  }

  function drawGlobeAtmosphere(proj, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const r = proj.scale();
    // Subtle outer starfield
    ctx.save();
    for (const st of STARS) {
      ctx.fillStyle = `rgba(210, 234, 255, ${st.a})`;
      ctx.beginPath();
      ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Atmospheric limb glow
    const halo = ctx.createRadialGradient(cx, cy, r * 0.94, cx, cy, r * 1.14);
    halo.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
    halo.addColorStop(0.45, 'rgba(14, 165, 233, 0.12)');
    halo.addColorStop(1, 'rgba(2, 12, 24, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGlobeLighting(proj, pathGen, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const r = proj.scale();
    ctx.save();
    ctx.beginPath();
    pathGen(SPHERE);
    ctx.clip();

    // Specular sunlit highlight upper-left
    const spec = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.34, r * 0.04, cx - r * 0.28, cy - r * 0.28, r * 1.15);
    spec.addColorStop(0, 'rgba(224, 242, 254, 0.22)');
    spec.addColorStop(0.45, 'rgba(255, 255, 255, 0.02)');
    spec.addColorStop(1, 'rgba(2, 8, 18, 0.42)');
    ctx.fillStyle = spec;
    ctx.fillRect(0, 0, w, h);

    // Crisp Fresnel rim
    ctx.beginPath();
    pathGen(SPHERE);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawClimateBelts(pathGen, proj) {
    ctx.save();
    ctx.beginPath();
    pathGen(SPHERE);
    ctx.clip();
    for (const band of CLIMATE_BANDS) {
      ctx.beginPath();
      pathGen(band.poly);
      ctx.fillStyle = band.fill;
      ctx.fill();
    }
    ctx.restore();
    // Subtle belt labels on flat projections
    if (state.projectionMode !== 'globe' && state.projectionMode !== 'south-polar' && state.projectionMode !== 'north-polar') {
      const lbls = [
        [0, 'TROPICAL', '#86efac'],
        [29, 'ARID BELT', '#fde047'],
        [-29, 'ARID BELT', '#fde047'],
        [48, 'TEMPERATE', '#7dd3fc'],
        [-48, 'TEMPERATE', '#7dd3fc']
      ];
      ctx.save();
      ctx.font = '700 8.5px system-ui, sans-serif';
      ctx.textAlign = 'left';
      for (const [lat, text, color] of lbls) {
        const xy = proj([-172, lat]);
        if (xy) {
          ctx.fillStyle = color;
          ctx.globalAlpha = 0.85;
          ctx.fillText(text, Math.max(18, xy[0]), xy[1]);
        }
      }
      ctx.restore();
    }
  }

  function drawPb2002Mosaic(proj, pathGen) {
    if (!pbData.plates || !pbData.boundaries) return;
    ctx.save();
    ctx.beginPath();
    pathGen(SPHERE);
    ctx.clip();

    // Subtle colored fill per major plate
    for (const feat of pbData.plates.features) {
      const code = feat.properties?.code;
      const meta = MAJOR_PLATE_METADATA[code];
      if (!meta) continue;
      ctx.beginPath();
      pathGen(feat);
      ctx.fillStyle = meta.color;
      ctx.globalAlpha = 0.14;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Optional active orogenic belts (Himalayas, Andes, Alps, etc.)
    if (pbData.orogens) {
      ctx.beginPath();
      pathGen(pbData.orogens);
      ctx.fillStyle = 'rgba(192, 132, 252, 0.22)';
      ctx.fill();
    }

    // Typed plate boundaries (PB2002 real geometry)
    const styles = {
      divergent: { stroke: '#fb923c', width: 2.0, dash: [] },
      subduction: { stroke: '#fb7185', width: 2.3, dash: [] },
      convergent: { stroke: '#e879f9', width: 2.0, dash: [5, 3] },
      transform: { stroke: '#fde047', width: 1.5, dash: [4, 3] }
    };

    for (const kind of ['transform', 'convergent', 'divergent', 'subduction']) {
      const st = styles[kind];
      ctx.beginPath();
      for (const feat of pbData.boundaries.features) {
        if (feat.properties?.kind === kind) pathGen(feat);
      }
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = st.width;
      ctx.setLineDash(st.dash);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Major plate name micro-labels
    const plateCenters = [
      ['PA', [-145, 5], 'Pacific'],
      ['NA', [-100, 42], 'N. American'],
      ['SA', [-58, -20], 'S. American'],
      ['AF', [18, 4], 'African'],
      ['EU', [68, 52], 'Eurasian'],
      ['AU', [132, -26], 'Australian'],
      ['IN', [77, 16], 'Indian'],
      ['AN', [0, -76], 'Antarctic'],
      ['NZ', [-92, -16], 'Nazca'],
      ['AR', [45, 23], 'Arabian']
    ];
    for (const [, coords, name] of plateCenters) {
      if (state.projectionMode === 'globe' && !EarthEngine.visible(proj, coords)) continue;
      const xy = proj(coords);
      if (xy) drawPillText(`${name} Plate`, xy[0], xy[1] + 13, '#bae6fd', 9.2);
    }

    ctx.restore();
  }

  function drawVelocityVectors(proj, age) {
    ctx.save();
    // Draw authentic GPlates displacement arrows between age and age - 20 Ma
    const vectors = getContinentVelocityVectors(age);
    for (const v of vectors) {
      if (v.cmPerYr < 0.8) continue;
      if (state.projectionMode === 'globe' && !EarthEngine.visible(proj, v.origin)) continue;
      const p0 = proj(v.origin);
      const p1 = proj(v.to);
      if (!p0 || !p1) continue;
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const mag = Math.hypot(dx, dy);
      if (mag < 2 || mag > 260) continue;

      const scaleLen = clamp(v.cmPerYr * 5.2, 18, 72);
      const ux = dx / mag;
      const uy = dy / mag;
      const ex = p0[0] + ux * scaleLen;
      const ey = p0[1] + uy * scaleLen;

      // Color speed-coded: slow sky, medium amber, fast rose (India!)
      const color = v.cmPerYr >= 10 ? '#fb7185' : v.cmPerYr >= 5 ? '#fbbf24' : '#38bdf8';

      ctx.strokeStyle = '#041320';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Arrowhead
      const head = 8;
      const ang = Math.atan2(uy, ux);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - head * Math.cos(ang - 0.5), ey - head * Math.sin(ang - 0.5));
      ctx.lineTo(ex - head * Math.cos(ang + 0.5), ey - head * Math.sin(ang + 0.5));
      ctx.closePath();
      ctx.fill();

      drawPillText(`${v.cmPerYr.toFixed(1)} cm/yr`, ex + ux * 16, ey + uy * 12, color, 8.8);
    }

    // At 0 Ma with PB2002 loaded, also plot subtle real boundary velocity dots
    if (age === 0 && state.showPlates && pbData.boundaries?.velocitySamples) {
      for (const s of pbData.boundaries.velocitySamples) {
        if (state.projectionMode === 'globe' && !EarthEngine.visible(proj, [s.lon, s.lat])) continue;
        const p = proj([s.lon, s.lat]);
        if (!p) continue;
        const rad = ((s.az - 90) * Math.PI) / 180;
        const len = clamp(s.mmYr * 0.22, 8, 22);
        const ex = p[0] + Math.cos(rad) * len;
        const ey = p[1] + Math.sin(rad) * len;
        const c = s.kind === 'subduction' ? '#fda4af' : '#fdba74';
        ctx.strokeStyle = c;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPillText(text, x, y, color = '#f2f8ff', fontSize = 11) {
    ctx.save();
    ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = 'rgba(4, 16, 28, 0.92)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function drawFossilOverlay(proj, age) {
    const suites = getFossilMarkers(age);
    const pathGen = d3.geoPath(proj).context(ctx);
    ctx.save();

    for (const suite of suites) {
      const visiblePoints = [];
      for (const pt of suite.points) {
        if (state.projectionMode === 'globe' && !EarthEngine.visible(proj, pt.coords)) continue;
        const xy = proj(pt.coords);
        if (xy) visiblePoints.push({ ...pt, xy });
      }
      if (visiblePoints.length >= 2) {
        ctx.beginPath();
        for (let i = 0; i < visiblePoints.length - 1; i++) {
          pathGen({
            type: 'LineString',
            coordinates: [visiblePoints[i].coords, visiblePoints[i + 1].coords]
          });
        }
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = suite.color;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.0;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }

      for (const vp of visiblePoints) {
        ctx.beginPath();
        ctx.arc(vp.xy[0], vp.xy[1], 5.4, 0, Math.PI * 2);
        ctx.fillStyle = suite.color;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#041423';
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawTectonicOverlay(proj, age) {
    const events = getTectonicEvents(age);
    ctx.save();
    for (const ev of events) {
      if (state.projectionMode === 'globe' && !EarthEngine.visible(proj, ev.coords)) continue;
      const xy = proj(ev.coords);
      if (!xy) continue;

      const icon = ev.kind === 'divergent' ? '⟷' : ev.kind === 'convergent' ? '▲' : '≈';
      const color = ev.kind === 'divergent' ? '#fde047' : ev.kind === 'convergent' ? '#fb7185' : '#7dd3fc';
      ctx.beginPath();
      ctx.arc(xy[0], xy[1], 9.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(4, 17, 29, 0.88)';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = color;
      ctx.stroke();

      ctx.font = '800 10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(icon, xy[0], xy[1] + 0.5);
      drawPillText(ev.label, xy[0], xy[1] + 17, color, 10);
    }
    ctx.restore();
  }

  function drawMapFrame(age) {
    const w = mapSize.width || 1000;
    const h = mapSize.height || 600;
    const proj = getActiveProjection();
    const pathGen = d3.geoPath(proj).context(ctx);

    ctx.clearRect(0, 0, w, h);

    if (state.projectionMode === 'globe') {
      drawGlobeAtmosphere(proj, w, h);
    }

    // Ocean sphere / map projection fill
    ctx.beginPath();
    pathGen(SPHERE);
    const bg = ctx.createRadialGradient(w * 0.45, h * 0.40, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.55);
    bg.addColorStop(0, '#134469');
    bg.addColorStop(0.58, '#0b2c47');
    bg.addColorStop(1, '#041424');
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 172, 224, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Subtle ocean abyssal contour grid
    ctx.save();
    ctx.beginPath();
    pathGen(SPHERE);
    ctx.clip();
    ctx.beginPath();
    pathGen(fineGraticule);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.032)';
    ctx.lineWidth = 0.5;
    ctx.stroke();
    ctx.restore();

    if (state.showClimate) {
      drawClimateBelts(pathGen, proj);
    }

    // Graticule + Equator & Tropics
    ctx.beginPath();
    pathGen(graticule);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 0.65;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    pathGen(equatorLine);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.28)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    pathGen(tropicN);
    pathGen(tropicS);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.18)';
    ctx.setLineDash([3, 5]);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();

    // Active MULLER2019 snapshot with realistic detailing
    if (geoCache[age]) {
      drawLandRealistic(pathGen, geoCache[age], age);
    }

    // Optional PB2002 modern tectonic plates mosaic (most accurate at 0 Ma)
    if (state.showPlates && pbData.plates && pbData.boundaries) {
      drawPb2002Mosaic(proj, pathGen);
    }

    // Optional compare era ghost outline (keeps 0 Ma Outline toggle synced)
    const refAge = state.showModernOutline ? 0 : state.compareAge;
    if (refAge !== null && geoCache[refAge] && age !== refAge) {
      ctx.save();
      ctx.beginPath();
      pathGen(geoCache[refAge]);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = refAge === 0 ? 'rgba(103, 232, 249, 0.65)' : 'rgba(251, 191, 36, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();
    }

    if (state.showFossils) {
      drawFossilOverlay(proj, age);
    }

    if (state.showTectonics) {
      drawTectonicOverlay(proj, age);
    }

    if (state.showVectors) {
      drawVelocityVectors(proj, age);
    }

    if (state.showLabels) {
      for (const lbl of getContinentLabels(age)) {
        if (state.projectionMode === 'globe' && !EarthEngine.visible(proj, lbl.coords)) continue;
        const xy = proj(lbl.coords);
        if (xy) drawPillText(lbl.name, xy[0], xy[1], '#f3f9ff', 10.6);
      }
    }

    // Active surface probe pin
    if (state.probe) {
      const vis = state.projectionMode !== 'globe' || EarthEngine.visible(proj, state.probe.lonLat);
      if (vis) {
        const xy = proj(state.probe.lonLat);
        if (xy) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(xy[0], xy[1], 11, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(xy[0], xy[1], 7, 0, Math.PI * 2);
          ctx.strokeStyle = '#7dd3fc';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(xy[0], xy[1], 3, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.restore();
        }
      }
    }

    if (state.projectionMode === 'globe') {
      drawGlobeLighting(proj, pathGen, w, h);
    }
  }

  function renderMap(time, forceRedraw = false) {
    const age = EarthEngine.reconstruction.nearestAge(time);
    if (!forceRedraw && lastRenderedAge === age && geoCache[age]) return;
    const reqId = ++activeMapRequest;

    if (geoCache[age]) {
      drawMapFrame(age);
      lastRenderedAge = age;
      mapLoadingEl.style.display = 'none';
      return;
    }

    mapLoadingEl.style.display = 'flex';
    fetchLocalKeyframe(age)
      .then(() => {
        if (reqId !== activeMapRequest) return;
        if (EarthEngine.reconstruction.nearestAge(state.time) !== age) return;
        drawMapFrame(age);
        lastRenderedAge = age;
        mapLoadingEl.style.display = 'none';
      })
      .catch((err) => {
        if (reqId !== activeMapRequest) return;
        mapLoadingEl.replaceChildren();
        const span = document.createElement('span');
        span.className = 'pd-load-error';
        span.textContent = 'This reconstruction frame could not load. Try another age or reload.';
        mapLoadingEl.appendChild(span);
        console.error(err);
      });
  }

  // ── 4-Era Synchronized Mini-Strip ──
  function renderEraStrip() {
    const canvases = document.querySelectorAll('.pd-era-mini-canvas');
    canvases.forEach((canvas) => {
      const age = Number(canvas.dataset.eraAge);
      const geo = geoCache[age];
      if (!geo) return;
      const w = canvas.width;
      const h = canvas.height;
      const mctx = canvas.getContext('2d');
      mctx.clearRect(0, 0, w, h);
      const proj = EarthEngine.projection('natural-earth', { extent: [[4, 4], [w - 4, h - 4]] });
      const pg = d3.geoPath(proj).context(mctx);

      mctx.beginPath();
      pg(SPHERE);
      mctx.fillStyle = '#082740';
      mctx.fill();
      mctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
      mctx.lineWidth = 0.8;
      mctx.stroke();

      mctx.beginPath();
      pg(geo);
      mctx.fillStyle = '#79a573';
      mctx.fill();
    });
  }

  function highlightEraStrip(age) {
    document.querySelectorAll('.pd-era-card').forEach((card) => {
      const a = Number(card.dataset.eraJump);
      card.classList.toggle('is-current', a === age);
    });
  }

  // ── Narrative & Mission UI ──
  function renderMissions() {
    const { completed, count, total } = evaluateMissions(state.missions);
    missionBadge.textContent = `${count}/${total}`;
    missionListEl.replaceChildren(
      ...MISSIONS.map((m) => {
        const li = document.createElement('li');
        li.className = 'pd-mission-item' + (completed[m.id] ? ' is-done' : '');
        const title = document.createElement('span');
        title.className = 'pd-mission-title';
        title.textContent = (completed[m.id] ? '✓ ' : '○ ') + m.title;
        const detail = document.createElement('span');
        detail.className = 'pd-mission-detail';
        detail.textContent = m.detail;
        li.append(title, detail);
        return li;
      })
    );
  }

  function checkMissions() {
    const age = EarthEngine.reconstruction.nearestAge(state.time);
    let dirty = false;
    if (age >= 200 && state.showFossils && !state.missions.sawPangaeaFossils) {
      state.missions.sawPangaeaFossils = true;
      dirty = true;
    }
    if (age >= 100 && state.showModernOutline && !state.missions.comparedAncientWithModern) {
      state.missions.comparedAncientWithModern = true;
      dirty = true;
    }
    if (state.projectionMode === 'globe' && state.centerLat <= -25 && !state.missions.visitedGlobeSouth) {
      state.missions.visitedGlobeSouth = true;
      dirty = true;
    }
    if (dirty) renderMissions();
  }

  function updateProbeCard() {
    if (!state.probe) {
      probeCard.hidden = true;
      return;
    }
    const { lonLat, onLand, belt, clue, plate } = state.probe;
    const age = EarthEngine.reconstruction.nearestAge(state.time);
    probeCoordsEl.textContent = formatCoords(lonLat[0], lonLat[1]);
    probeSurfaceEl.textContent = onLand ? 'Continental Crust (Reconstructed Outline)' : 'Deep Ocean Basin';
    probeBeltEl.textContent = `${belt} · ${age} Ma`;

    if (probePlateEl) {
      if (plate && (age === 0 || state.showPlates)) {
        const meta = MAJOR_PLATE_METADATA[plate.code];
        probePlateEl.hidden = false;
        probePlateEl.textContent = `Plate: ${plate.name} (${plate.code})${meta ? ` · ${meta.type} · ${meta.speedCmYr} cm/yr` : ''}`;
      } else {
        probePlateEl.hidden = true;
      }
    }
    probeNoteEl.textContent = (plate && (age === 0 || state.showPlates) && MAJOR_PLATE_METADATA[plate.code])
      ? MAJOR_PLATE_METADATA[plate.code].note
      : clue;
    probeCard.hidden = false;
  }

  let lastNarrativeAge = null;
  let lastFrameTime = null;

  function renderNarrative(time) {
    const age = EarthEngine.reconstruction.nearestAge(time);
    const frame = getNarrativeFrame(age);
    const period = getGeologicPeriod(age);
    const timeText = age === 0 ? 'Today (0 Ma)' : `${age} million years ago`;

    if (lastNarrativeAge !== age) {
      timeBadge.textContent = age === 0 ? 'Today' : `${age} Ma`;
      periodBadge.textContent = period.name;
      periodBadge.style.setProperty('--pd-period-color', period.color);
      periodCalloutTitle.textContent = `${period.name} · ${period.era}`;
      periodCalloutDesc.textContent = period.summary;
      timeLabel.textContent = age === 0 ? 'Today' : `${age} Ma`;
      readoutTime.textContent = timeText;
      slider.setAttribute('aria-valuetext', timeText);
      slider.setAttribute('aria-valuenow', String(240 - age));
      highlightEraStrip(age);
      lastNarrativeAge = age;
    }

    if (lastFrameTime !== frame.time) {
      narrativeTitle.textContent = frame.title;
      stageSummary.textContent = frame.summary;
      readoutStage.textContent = frame.title;
      readoutOcean.textContent = frame.ocean;
      readoutMotion.textContent = frame.motion;
      guideTitle.textContent = frame.title;
      guideNote.textContent = `${frame.note} Displayed snapshot: ${age} Ma.`;

      atlanticWidthVal.textContent = `~${frame.atlanticKmApprox.toLocaleString()} km`;
      atlanticWidthFill.style.width = `${Math.round((frame.atlanticKmApprox / 5600) * 100)}%`;

      const latStr = frame.indiaLatApprox >= 0 ? `${frame.indiaLatApprox}°N` : `${Math.abs(frame.indiaLatApprox)}°S`;
      indiaLatVal.textContent = latStr;
      indiaLatFill.style.width = `${Math.round(((frame.indiaLatApprox + 55) / 80) * 100)}%`;

      guideList.replaceChildren(
        ...frame.guide.map((item) => {
          const li = document.createElement('li');
          li.textContent = item;
          return li;
        })
      );

      keyframeButtons.forEach((btn) => {
        const isActive = Number(btn.dataset.time) === frame.time;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      lastFrameTime = frame.time;
    }

    const refAge = state.showModernOutline ? 0 : state.compareAge;
    if (refAge !== null && age !== refAge) {
      outlineBadge.textContent = `Overlay: ${refAge === 0 ? '0 Ma modern' : `${refAge} Ma`} outline · Frame: ${age} Ma`;
      outlineBadge.hidden = false;
    } else if (state.showPlates && age !== 0) {
      outlineBadge.textContent = `Showing modern 0 Ma plate boundaries over ${age} Ma snapshot`;
      outlineBadge.hidden = false;
    } else {
      outlineBadge.hidden = true;
    }
    fossilLegend.hidden = !state.showFossils;
    if (platesLegend) platesLegend.hidden = !state.showPlates;
  }

  function render(time, forceRedraw = false) {
    renderMap(time, forceRedraw);
    renderNarrative(time);
    slider.value = String(Math.round(240 - time));
    checkMissions();
  }

  // ── Playback ──
  function stopPlayback() {
    state.playing = false;
    state.lastFrameTs = 0;
    playButton.textContent = 'Play timelapse';
    playButton.setAttribute('aria-label', 'Play timelapse simulation');
    playButton.setAttribute('aria-pressed', 'false');
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function tickPlayback(ts) {
    if (!state.playing) return;
    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dt = Math.min((ts - state.lastFrameTs) / 1000, 0.1);
    state.lastFrameTs = ts;
    state.time = clamp(state.time - dt * 22 * state.speed, 0, 240);
    render(state.time);

    const prefetchAge = EarthEngine.reconstruction.nearestAge(Math.max(0, state.time - 10));
    if (!geoCache[prefetchAge]) fetchLocalKeyframe(prefetchAge).catch(() => {});

    if (state.time <= 0) {
      if (state.loop) {
        state.time = 240;
        render(state.time);
      } else {
        stopPlayback();
        return;
      }
    }
    state.rafId = requestAnimationFrame(tickPlayback);
  }

  function startPlayback() {
    if (state.time <= 0) {
      state.time = 240;
      render(state.time);
    }
    state.playing = true;
    state.lastFrameTs = 0;
    playButton.textContent = 'Pause timelapse';
    playButton.setAttribute('aria-label', 'Pause timelapse simulation');
    playButton.setAttribute('aria-pressed', 'true');
    state.rafId = requestAnimationFrame(tickPlayback);
  }

  // ── Camera Animation & Pointer Controls ──
  let camAnimId = null;
  function animateCameraTo(lon, lat) {
    if (camAnimId) cancelAnimationFrame(camAnimId);
    if (prefersReducedMotion) {
      state.centerLon = lon;
      state.centerLat = lat;
      checkMissions();
      drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time));
      return;
    }
    const startLon = state.centerLon;
    const startLat = state.centerLat;
    const startTs = performance.now();
    const duration = 450;

    function step(now) {
      const u = Math.min(1, (now - startTs) / duration);
      const ease = 1 - Math.pow(1 - u, 3);
      state.centerLon = startLon + (lon - startLon) * ease;
      state.centerLat = startLat + (lat - startLat) * ease;
      drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time));
      if (u < 1) {
        camAnimId = requestAnimationFrame(step);
      } else {
        camAnimId = null;
        checkMissions();
      }
    }
    camAnimId = requestAnimationFrame(step);
  }

  let dragInfo = null;
  mapCanvas.addEventListener('pointerdown', (e) => {
    dragInfo = {
      x: e.clientX,
      y: e.clientY,
      moved: false,
      startLon: state.centerLon,
      startLat: state.centerLat
    };
    if (state.projectionMode === 'globe') {
      mapCanvas.setPointerCapture?.(e.pointerId);
    }
  });

  mapCanvas.addEventListener('pointermove', (e) => {
    const rect = mapCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (dragInfo) {
      const dx = e.clientX - dragInfo.x;
      const dy = e.clientY - dragInfo.y;
      if (Math.hypot(dx, dy) > 5) dragInfo.moved = true;
      if (state.projectionMode === 'globe' && dragInfo.moved) {
        state.centerLon = dragInfo.startLon - dx * 0.35;
        state.centerLat = clamp(dragInfo.startLat + dy * 0.35, -85, 85);
        drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time));
        checkMissions();
      }
      return;
    }

    // Live subtle hover coordinate + plate readout
    if (hoverReadout) {
      const proj = getActiveProjection();
      const lonLat = proj.invert ? proj.invert([x, y]) : null;
      if (lonLat && Number.isFinite(lonLat[0]) && Number.isFinite(lonLat[1]) &&
          (state.projectionMode !== 'globe' || EarthEngine.visible(proj, lonLat))) {
        let msg = formatCoords(lonLat[0], lonLat[1]);
        if (state.showPlates && pbData.plates) {
          const pl = findPlateAt(lonLat);
          if (pl) msg += ` · ${pl.name} Plate (${pl.code})`;
        }
        hoverReadout.textContent = msg;
        hoverReadout.hidden = false;
      } else {
        hoverReadout.hidden = true;
      }
    }
  });

  mapCanvas.addEventListener('pointerleave', () => {
    if (hoverReadout) hoverReadout.hidden = true;
  });

  mapCanvas.addEventListener('pointerup', (e) => {
    if (!dragInfo) return;
    const wasClick = !dragInfo.moved;
    dragInfo = null;
    if (!wasClick) return;

    const rect = mapCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const proj = getActiveProjection();
    const lonLat = proj.invert ? proj.invert([x, y]) : null;
    if (!lonLat || !Number.isFinite(lonLat[0]) || !Number.isFinite(lonLat[1])) return;
    if (state.projectionMode === 'globe' && !EarthEngine.visible(proj, lonLat)) return;

    const age = EarthEngine.reconstruction.nearestAge(state.time);
    const geo = geoCache[age];
    const onLand = geo ? d3.geoContains(geo, lonLat) : false;
    const { belt, clue } = classifyPaleolatitude(lonLat[1]);
    const plate = (pbData.plates && (age === 0 || state.showPlates)) ? findPlateAt(lonLat) : null;
    state.probe = { lonLat, onLand, belt, clue, plate };
    if (onLand && age >= 100 && !state.missions.probedAncientCrust) {
      state.missions.probedAncientCrust = true;
      renderMissions();
    }
    updateProbeCard();
    drawMapFrame(age);
  });

  probeClose.addEventListener('click', () => {
    state.probe = null;
    updateProbeCard();
    drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time));
  });

  // ── Toolbar & Overlay Event Wiring ──
  playButton.addEventListener('click', () => (state.playing ? stopPlayback() : startPlayback()));
  resetButton.addEventListener('click', () => {
    stopPlayback();
    state.time = 240;
    render(state.time, true);
  });

  stepBackBtn.addEventListener('click', () => {
    stopPlayback();
    const age = EarthEngine.reconstruction.nearestAge(state.time);
    state.time = clamp(age + 10, 0, 240);
    render(state.time);
  });

  stepFwdBtn.addEventListener('click', () => {
    stopPlayback();
    const age = EarthEngine.reconstruction.nearestAge(state.time);
    state.time = clamp(age - 10, 0, 240);
    render(state.time);
  });

  const SPEEDS = [0.5, 1, 2];
  speedBtn.addEventListener('click', () => {
    const nextIdx = (SPEEDS.indexOf(state.speed) + 1) % SPEEDS.length;
    state.speed = SPEEDS[nextIdx];
    speedBtn.textContent = `${state.speed}× Speed`;
  });

  loopBtn.addEventListener('click', () => {
    state.loop = !state.loop;
    loopBtn.setAttribute('aria-pressed', state.loop ? 'true' : 'false');
    loopBtn.textContent = state.loop ? 'Loop: On' : 'Loop: Off';
  });

  slider.addEventListener('input', () => {
    stopPlayback();
    state.time = EarthEngine.reconstruction.nearestAge(240 - Number(slider.value));
    render(state.time);
  });

  keyframeButtons.forEach((btn) =>
    btn.addEventListener('click', () => {
      stopPlayback();
      state.time = Number(btn.dataset.time);
      render(state.time);
    })
  );

  periodButtons.forEach((btn) =>
    btn.addEventListener('click', () => {
      stopPlayback();
      state.time = Number(btn.dataset.age);
      render(state.time);
    })
  );

  document.querySelectorAll('.pd-era-card').forEach((card) => {
    card.addEventListener('click', () => {
      stopPlayback();
      state.time = Number(card.dataset.eraJump);
      render(state.time, true);
      document.getElementById('pd-timelapse')?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  function setProjectionMode(mode) {
    state.projectionMode = mode;
    mapCanvas.classList.toggle('is-globe', mode === 'globe');
    camGroup.hidden = mode !== 'globe';
    projButtons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.proj === mode ? 'true' : 'false'));
    checkMissions();
    render(state.time, true);
  }

  projButtons.forEach((btn) => btn.addEventListener('click', () => setProjectionMode(btn.dataset.proj)));

  const CAM_PRESETS = {
    atlantic: [-25, 10],
    gondwana: [20, -52],
    tethys: [62, -12],
    pacific: [-155, 8],
    global: [10, 15]
  };
  camButtons.forEach((btn) =>
    btn.addEventListener('click', () => {
      const target = CAM_PRESETS[btn.dataset.cam] || [10, 0];
      camButtons.forEach((b) => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      if (state.projectionMode !== 'globe') setProjectionMode('globe');
      animateCameraTo(target[0], target[1]);
    })
  );

  function bindOverlayToggle(btn, key, onEnable) {
    if (!btn) return;
    btn.addEventListener('click', () => {
      state[key] = !state[key];
      btn.setAttribute('aria-pressed', state[key] ? 'true' : 'false');
      if (key === 'showModernOutline' && compareSelect) {
        compareSelect.value = state.showModernOutline ? '0' : 'off';
        state.compareAge = state.showModernOutline ? 0 : null;
      }
      if (state[key] && onEnable) onEnable();
      checkMissions();
      renderNarrative(state.time);
      drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time));
    });
  }

  bindOverlayToggle(toggleLabelsBtn, 'showLabels');
  bindOverlayToggle(toggleFossilsBtn, 'showFossils');
  bindOverlayToggle(toggleTectonicsBtn, 'showTectonics');
  bindOverlayToggle(toggleVectorsBtn, 'showVectors');
  bindOverlayToggle(toggleClimateBtn, 'showClimate');
  bindOverlayToggle(toggleOutlineBtn, 'showModernOutline', () => {
    if (!geoCache[0]) {
      fetchLocalKeyframe(0)
        .then(() => drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time)))
        .catch(() => {});
    }
  });
  bindOverlayToggle(togglePlatesBtn, 'showPlates', () => {
    loadPb2002Data()
      .then(() => drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time)))
      .catch(() => {});
  });

  if (compareSelect) {
    compareSelect.addEventListener('change', () => {
      const v = compareSelect.value;
      if (v === 'off') {
        state.compareAge = null;
        state.showModernOutline = false;
        toggleOutlineBtn.setAttribute('aria-pressed', 'false');
      } else {
        const refAge = Number(v);
        state.compareAge = refAge;
        state.showModernOutline = refAge === 0;
        toggleOutlineBtn.setAttribute('aria-pressed', refAge === 0 ? 'true' : 'false');
        fetchLocalKeyframe(refAge)
          .then(() => drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time)))
          .catch(() => {});
      }
      checkMissions();
      renderNarrative(state.time);
      drawMapFrame(EarthEngine.reconstruction.nearestAge(state.time));
    });
  }

  if (exploreModernPlatesBtn) {
    exploreModernPlatesBtn.addEventListener('click', () => {
      stopPlayback();
      state.time = 0;
      state.showPlates = true;
      state.showVectors = true;
      togglePlatesBtn?.setAttribute('aria-pressed', 'true');
      toggleVectorsBtn?.setAttribute('aria-pressed', 'true');
      loadPb2002Data()
        .then(() => render(0, true))
        .catch(() => render(0, true));
      document.getElementById('pd-timelapse')?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  }

  // Jump buttons inside Evidence Cards
  document.querySelectorAll('[data-jump-age]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopPlayback();
      const targetAge = Number(btn.dataset.jumpAge);
      const overlay = btn.dataset.jumpOverlay;
      if (overlay === 'fossils' && !state.showFossils) {
        state.showFossils = true;
        toggleFossilsBtn.setAttribute('aria-pressed', 'true');
      } else if (overlay === 'outline' && !state.showModernOutline) {
        state.showModernOutline = true;
        toggleOutlineBtn.setAttribute('aria-pressed', 'true');
        if (compareSelect) compareSelect.value = '0';
        fetchLocalKeyframe(0).catch(() => {});
      } else if (overlay === 'plates') {
        state.showPlates = true;
        togglePlatesBtn?.setAttribute('aria-pressed', 'true');
        loadPb2002Data().then(() => drawMapFrame(targetAge)).catch(() => {});
      } else if (overlay === 'climate') {
        state.showClimate = true;
        toggleClimateBtn?.setAttribute('aria-pressed', 'true');
      } else if (overlay === 'vectors') {
        state.showVectors = true;
        toggleVectorsBtn?.setAttribute('aria-pressed', 'true');
      }
      state.time = targetAge;
      render(state.time, true);
      document.getElementById('pd-timelapse')?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) && document.activeElement !== slider) {
      return;
    }
    if (document.activeElement?.id === 'seafloorCanvas') return;
    if (e.code === 'Space') {
      e.preventDefault();
      state.playing ? stopPlayback() : startPlayback();
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      stopPlayback();
      state.time = clamp(EarthEngine.reconstruction.nearestAge(state.time) + 10, 0, 240);
      render(state.time);
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      stopPlayback();
      state.time = clamp(EarthEngine.reconstruction.nearestAge(state.time) - 10, 0, 240);
      render(state.time);
    } else if (e.code === 'Home') {
      e.preventDefault();
      stopPlayback();
      state.time = 240;
      render(state.time);
    } else if (e.code === 'End') {
      e.preventDefault();
      stopPlayback();
      state.time = 0;
      render(state.time);
    } else if (e.key === 'r' || e.key === 'R') {
      stopPlayback();
      state.time = 240;
      render(state.time);
    } else if (e.key === 'g' || e.key === 'G') {
      setProjectionMode(state.projectionMode === 'flat' ? 'globe' : 'flat');
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.playing) stopPlayback();
  });

  // ── Upgraded Seafloor Spreading & Magnetometer Lab ──
  const sfCanvas = document.getElementById('seafloorCanvas');
  const sfRateSlider = document.getElementById('sfRateSlider');
  const sfRateOut = document.getElementById('sfRateOut');
  const sfFlipBtn = document.getElementById('sfFlipBtn');
  const sfAutoBtn = document.getElementById('sfAutoBtn');
  const sfPauseBtn = document.getElementById('sfPauseBtn');
  const sfDistanceEl = document.getElementById('sfDistance');
  const sfAgeEl = document.getElementById('sfAge');
  const sfFullRateEl = document.getElementById('sfFullRate');
  const sfPolarityEl = document.getElementById('sfPolarity');
  const sfDepthEl = document.getElementById('sfDepth');

  if (sfCanvas) {
    const sfState = {
      halfRate: 3.0, // cm/yr
      simAgeMa: 24,
      currentPolarity: 1,
      autoFlip: true,
      paused: false,
      lastFlipAgeMa: 24,
      probeDistKm: 280,
      probeSide: 1,
      ventPhase: 0,
      bands: [
        { startAge: 0, endAge: 4, polarity: 1 },
        { startAge: 4, endAge: 8.5, polarity: -1 },
        { startAge: 8.5, endAge: 13, polarity: 1 },
        { startAge: 13, endAge: 18, polarity: -1 },
        { startAge: 18, endAge: 24, polarity: 1 }
      ]
    };

    const MAX_BASIN_HALF_KM = 1200;
    let sfSize = { width: 800, height: 330 };
    let sctx = null;
    const sfStage = SimKit.canvas2d(sfCanvas, {
      onResize: (c, w, h) => {
        sctx = c;
        sfSize = { width: w, height: h };
        drawSeafloor();
      }
    });
    sctx = sfStage.ctx;

    function polarityAtDistanceKm(distKm) {
      const m = computeSeafloorMetrics(distKm, sfState.halfRate);
      for (const b of sfState.bands) {
        if (m.crustAgeMa >= b.startAge && m.crustAgeMa <= b.endAge) return b.polarity;
      }
      return sfState.currentPolarity;
    }

    function updateSeafloorReadouts() {
      const m = computeSeafloorMetrics(sfState.probeDistKm, sfState.halfRate);
      const pol = polarityAtDistanceKm(sfState.probeDistKm);
      const depthKm = parsonsSclaterDepthKm(m.crustAgeMa);
      sfDistanceEl.textContent = `${sfState.probeSide < 0 ? '−' : '+'}${m.distanceKm.toFixed(0)} km`;
      sfAgeEl.textContent = `${m.crustAgeMa.toFixed(1)} Ma`;
      sfFullRateEl.textContent = `${m.fullRateCmPerYr.toFixed(1)} cm/yr`;
      sfPolarityEl.textContent = pol === 1 ? 'Normal (+)' : 'Reversed (−)';
      sfPolarityEl.style.color = pol === 1 ? '#7dd3fc' : '#fbbf24';
      if (sfDepthEl) sfDepthEl.textContent = `${depthKm.toFixed(2)} km`;
    }

    function drawSeafloor() {
      const w = sfSize.width || 800;
      const h = sfSize.height || 330;
      const cx = w / 2;
      const kmToPx = (w * 0.46) / MAX_BASIN_HALF_KM;
      const kmPerMa = sfState.halfRate * 10;

      // Top band: Live ship magnetometer anomaly graph (ΔB nT)
      const magTop = 8;
      const magH = 66;
      const magMid = magTop + 42;
      const waterTop = magTop + magH + 10;
      const crustH = 60;

      const depthY = (distKm) => {
        const ageMa = distKm / kmPerMa;
        const dKm = parsonsSclaterDepthKm(ageMa); // 2.5 to ~6.0
        const frac = clamp((dKm - 2.5) / 3.5, 0, 1);
        return waterTop + 34 + frac * 52;
      };

      sctx.clearRect(0, 0, w, h);

      // Magnetometer strip background
      sctx.fillStyle = 'rgba(4, 16, 28, 0.92)';
      sctx.fillRect(10, magTop, w - 20, magH);
      sctx.strokeStyle = 'rgba(125, 211, 252, 0.2)';
      sctx.lineWidth = 1;
      sctx.strokeRect(10, magTop, w - 20, magH);
      // Quiet label bar divider inside magnetometer box
      sctx.fillStyle = 'rgba(8, 28, 46, 0.85)';
      sctx.fillRect(11, magTop + 1, w - 22, 18);
      sctx.setLineDash([3, 3]);
      sctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      sctx.beginPath();
      sctx.moveTo(10, magMid);
      sctx.lineTo(w - 10, magMid);
      sctx.stroke();
      sctx.setLineDash([]);

      // Draw magnetometer trace ΔB matching exact stripes underneath
      sctx.save();
      sctx.beginPath();
      const samples = 140;
      for (let i = 0; i <= samples; i++) {
        const x = 14 + ((w - 28) * i) / samples;
        const distKm = Math.abs(x - cx) / kmToPx;
        const pol = polarityAtDistanceKm(distKm);
        const ridgeBoost = Math.exp(-Math.pow(distKm / 70, 2)) * 3;
        const y = magMid - pol * (13 + ridgeBoost);
        if (i === 0) sctx.moveTo(x, y);
        else sctx.lineTo(x, y);
      }
      sctx.strokeStyle = '#67e8f9';
      sctx.lineWidth = 1.9;
      sctx.stroke();
      sctx.restore();

      sctx.fillStyle = '#7dd3fc';
      sctx.font = '700 9.5px system-ui, sans-serif';
      sctx.textAlign = 'left';
      sctx.fillText('Ship Magnetometer ΔB (+Normal / −Reversed)', 18, magTop + 13);
      sctx.textAlign = 'right';
      sctx.fillStyle = '#9ec5e3';
      sctx.fillText('Parsons–Sclater Depth: 2.5 → 5.8 km', w - 18, magTop + 13);

      // Ocean column
      const seaGrad = sctx.createLinearGradient(0, waterTop, 0, waterTop + 150);
      seaGrad.addColorStop(0, '#0d3b60');
      seaGrad.addColorStop(1, '#041626');
      sctx.fillStyle = seaGrad;
      sctx.fillRect(0, waterTop, w, h - waterTop);

      // Mantle beneath subsiding crust
      const mantleGrad = sctx.createLinearGradient(0, waterTop + 110, 0, h);
      mantleGrad.addColorStop(0, '#6c230d');
      mantleGrad.addColorStop(1, '#1e0a04');
      sctx.fillStyle = mantleGrad;
      sctx.fillRect(0, waterTop + 110, w, h - (waterTop + 110));

      // Fill lithosphere wedge behind stripes (cooling plate thickens away from ridge)
      sctx.beginPath();
      sctx.moveTo(cx, depthY(0) + crustH * 0.4);
      sctx.lineTo(w, depthY(MAX_BASIN_HALF_KM) + crustH + 34);
      sctx.lineTo(w, h);
      sctx.lineTo(0, h);
      sctx.lineTo(0, depthY(MAX_BASIN_HALF_KM) + crustH + 34);
      sctx.closePath();
      sctx.fillStyle = '#3b1508';
      sctx.fill();

      // Upwelling magma plume at ridge axis
      const plumeGrad = sctx.createRadialGradient(cx, depthY(0) + 60, 8, cx, depthY(0) + 38, 110);
      plumeGrad.addColorStop(0, 'rgba(253, 224, 71, 0.92)');
      plumeGrad.addColorStop(0.35, 'rgba(249, 115, 22, 0.72)');
      plumeGrad.addColorStop(0.7, 'rgba(220, 38, 38, 0.3)');
      plumeGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      sctx.fillStyle = plumeGrad;
      sctx.fillRect(cx - 115, depthY(0) - 6, 230, h - depthY(0));

      // Symmetrical magnetic basalt stripes following thermal subsidence curve!
      for (const b of sfState.bands) {
        const innerKm = b.startAge * kmPerMa;
        const outerKm = Math.min(MAX_BASIN_HALF_KM, b.endAge * kmPerMa);
        if (innerKm >= MAX_BASIN_HALF_KM || outerKm <= innerKm) continue;
        const xi = innerKm * kmToPx;
        const xo = outerKm * kmToPx;
        const yi = depthY(innerKm);
        const yo = depthY(outerKm);
        const bw = xo - xi;

        sctx.fillStyle = b.polarity === 1 ? '#38bdf8' : '#f59e0b';
        // Right flank
        sctx.beginPath();
        sctx.moveTo(cx + xi, yi);
        sctx.lineTo(cx + xo, yo);
        sctx.lineTo(cx + xo, yo + crustH);
        sctx.lineTo(cx + xi, yi + crustH);
        sctx.closePath();
        sctx.fill();
        // Left flank
        sctx.beginPath();
        sctx.moveTo(cx - xi, yi);
        sctx.lineTo(cx - xo, yo);
        sctx.lineTo(cx - xo, yo + crustH);
        sctx.lineTo(cx - xi, yi + crustH);
        sctx.closePath();
        sctx.fill();

        // Pelagic sediment wedge thickening away from ridge
        const sedI = Math.min(11, innerKm * 0.0085);
        const sedO = Math.min(11, outerKm * 0.0085);
        sctx.fillStyle = 'rgba(203, 213, 225, 0.58)';
        sctx.beginPath();
        sctx.moveTo(cx + xi, yi - sedI);
        sctx.lineTo(cx + xo, yo - sedO);
        sctx.lineTo(cx + xo, yo);
        sctx.lineTo(cx + xi, yi);
        sctx.closePath();
        sctx.fill();
        sctx.beginPath();
        sctx.moveTo(cx - xi, yi - sedI);
        sctx.lineTo(cx - xo, yo - sedO);
        sctx.lineTo(cx - xo, yo);
        sctx.lineTo(cx - xi, yi);
        sctx.closePath();
        sctx.fill();

        if (bw > 20) {
          sctx.fillStyle = '#041421';
          sctx.font = '800 11.5px system-ui, sans-serif';
          sctx.textAlign = 'center';
          sctx.textBaseline = 'middle';
          const arrow = b.polarity === 1 ? '↑' : '↓';
          const midY = (yi + yo) / 2 + crustH / 2;
          sctx.fillText(arrow, cx + xi + bw / 2, midY);
          sctx.fillText(arrow, cx - xi - bw / 2, midY);
        }
      }

      // Ridge rift notch + subtle hydrothermal black smoker plume
      const ry = depthY(0);
      sctx.fillStyle = '#fb923c';
      sctx.beginPath();
      sctx.moveTo(cx - 10, ry + crustH);
      sctx.lineTo(cx, ry + 6);
      sctx.lineTo(cx + 10, ry + crustH);
      sctx.closePath();
      sctx.fill();

      for (let k = 0; k < 4; k++) {
        const t = (sfState.ventPhase * 0.65 + k * 0.25) % 1;
        const px = cx + Math.sin(t * 7 + k) * (3 + t * 8);
        const py = ry + 4 - t * 26;
        sctx.fillStyle = `rgba(186, 230, 253, ${(1 - t) * 0.38})`;
        sctx.beginPath();
        sctx.arc(px, py, 2 + t * 5.5, 0, Math.PI * 2);
        sctx.fill();
      }

      sctx.fillStyle = '#f8fafc';
      sctx.font = '700 10.5px system-ui, sans-serif';
      sctx.textAlign = 'center';
      sctx.fillText('← West Flank       Mid-Ocean Ridge (0 Ma)       East Flank →', cx, waterTop + 16);

      // Probe & mirror twin highlight
      const px = cx + sfState.probeSide * sfState.probeDistKm * kmToPx;
      const mx = cx - sfState.probeSide * sfState.probeDistKm * kmToPx;
      const pyTop = depthY(sfState.probeDistKm);

      sctx.save();
      sctx.strokeStyle = '#ffffff';
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.moveTo(px, magTop + 2);
      sctx.lineTo(px, pyTop + crustH + 12);
      sctx.stroke();

      sctx.setLineDash([4, 3]);
      sctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      sctx.beginPath();
      sctx.moveTo(mx, magTop + 2);
      sctx.lineTo(mx, pyTop + crustH + 8);
      sctx.stroke();
      sctx.restore();

      sctx.fillStyle = '#e6f4ff';
      sctx.font = '700 10px system-ui, sans-serif';
      sctx.fillText('Core Probe', px, pyTop - 16);
      sctx.fillText('Mirror Twin', mx, pyTop + crustH + 22);

      // Bottom legend
      sctx.textAlign = 'left';
      sctx.fillStyle = '#7dd3fc';
      sctx.fillText('■ Normal (+)', 14, h - 12);
      sctx.fillStyle = '#fbbf24';
      sctx.fillText('■ Reversed (−)', 108, h - 12);
      sctx.fillStyle = '#cbd5e1';
      sctx.fillText('■ Pelagic sediment', 210, h - 12);
      sctx.textAlign = 'right';
      sctx.fillStyle = '#fed7aa';
      sctx.fillText('Curie Point (~580 °C) locks magnetite orientation', w - 14, h - 12);
    }

    function flipPolarity() {
      sfState.currentPolarity *= -1;
      sfState.lastFlipAgeMa = sfState.simAgeMa;
      sfState.bands.unshift({ startAge: 0, endAge: 0.05, polarity: sfState.currentPolarity });
    }

    SimKit.loop(
      (dt) => {
        sfState.ventPhase += dt;
        if (!sfState.paused) {
          const dAgeMa = dt * 1.4;
          sfState.simAgeMa += dAgeMa;
          for (const b of sfState.bands) {
            b.startAge += dAgeMa;
            b.endAge += dAgeMa;
          }
          if (sfState.bands.length) sfState.bands[0].startAge = 0;
          const maxAge = MAX_BASIN_HALF_KM / (sfState.halfRate * 10) + 15;
          while (sfState.bands.length > 2 && sfState.bands[sfState.bands.length - 1].startAge > maxAge) {
            sfState.bands.pop();
          }
          if (sfState.autoFlip && sfState.simAgeMa - sfState.lastFlipAgeMa >= 4.2) {
            flipPolarity();
          }
        }
        drawSeafloor();
        updateSeafloorReadouts();
      },
      { el: sfCanvas, maxDt: 0.05 }
    );

    sfRateSlider.addEventListener('input', () => {
      sfState.halfRate = Number(sfRateSlider.value);
      sfRateOut.textContent = `${sfState.halfRate.toFixed(1)} cm/yr`;
      drawSeafloor();
      updateSeafloorReadouts();
    });

    document.querySelectorAll('[data-sf-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sfState.halfRate = Number(btn.dataset.sfPreset);
        sfRateSlider.value = String(sfState.halfRate);
        sfRateOut.textContent = `${sfState.halfRate.toFixed(1)} cm/yr`;
        document.querySelectorAll('[data-sf-preset]').forEach((b) =>
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
        );
        drawSeafloor();
        updateSeafloorReadouts();
      });
    });

    sfFlipBtn.addEventListener('click', () => {
      flipPolarity();
      drawSeafloor();
      updateSeafloorReadouts();
    });

    sfAutoBtn.addEventListener('click', () => {
      sfState.autoFlip = !sfState.autoFlip;
      sfAutoBtn.setAttribute('aria-pressed', sfState.autoFlip ? 'true' : 'false');
      sfAutoBtn.textContent = sfState.autoFlip ? 'Auto-Reversals: On' : 'Auto-Reversals: Off';
    });

    sfPauseBtn.addEventListener('click', () => {
      sfState.paused = !sfState.paused;
      sfPauseBtn.setAttribute('aria-pressed', sfState.paused ? 'true' : 'false');
      sfPauseBtn.textContent = sfState.paused ? 'Resume Spreading' : 'Pause Spreading';
    });

    function setProbeFromClientX(clientX) {
      const rect = sfCanvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const cx = rect.width / 2;
      const kmToPx = (rect.width * 0.46) / MAX_BASIN_HALF_KM;
      const dx = x - cx;
      sfState.probeSide = dx < 0 ? -1 : 1;
      sfState.probeDistKm = clamp(Math.abs(dx) / kmToPx, 0, MAX_BASIN_HALF_KM);
      drawSeafloor();
      updateSeafloorReadouts();
    }

    let sfDragging = false;
    sfCanvas.addEventListener('pointerdown', (e) => {
      sfDragging = true;
      setProbeFromClientX(e.clientX);
    });
    window.addEventListener('pointermove', (e) => {
      if (sfDragging) setProbeFromClientX(e.clientX);
    });
    window.addEventListener('pointerup', () => {
      sfDragging = false;
    });
    sfCanvas.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
        e.preventDefault();
        const delta = e.code === 'ArrowRight' ? 40 : -40;
        const signed = clamp(sfState.probeSide * sfState.probeDistKm + delta, -MAX_BASIN_HALF_KM, MAX_BASIN_HALF_KM);
        sfState.probeSide = signed < 0 ? -1 : 1;
        sfState.probeDistKm = Math.abs(signed);
        drawSeafloor();
        updateSeafloorReadouts();
      }
    });

    updateSeafloorReadouts();
  }

  // ── Interactive Plate Boundary Regime Explorer ──
  const boundaryTabs = Array.from(document.querySelectorAll('[data-boundary]'));
  const boundaryDetailEl = document.getElementById('boundaryDetail');

  function renderBoundaryRegime(id) {
    if (!boundaryDetailEl) return;
    const item = BOUNDARY_REGIMES.find((b) => b.id === id) || BOUNDARY_REGIMES[0];
    boundaryDetailEl.replaceChildren();

    const head = document.createElement('div');
    head.className = 'pd-boundary-head';
    const h3 = document.createElement('h3');
    h3.textContent = item.title;
    const sub = document.createElement('span');
    sub.className = 'pd-boundary-sub';
    sub.textContent = item.subtitle;
    head.append(h3, sub);

    const p = document.createElement('p');
    p.textContent = item.summary;

    const grid = document.createElement('dl');
    grid.className = 'pd-boundary-facts';
    const pairs = [
      ['Stress Regime', item.stress],
      ['Lithosphere Action', item.crustAction],
      ['Earthquake Depth', item.depthQuakes],
      ['Magmatism', item.magmatism],
      ['Typical Rate', item.rate],
      ['Real-World Examples', item.examples]
    ];
    for (const [k, v] of pairs) {
      const box = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      box.append(dt, dd);
      grid.appendChild(box);
    }

    boundaryDetailEl.append(head, p, grid);
  }

  if (boundaryTabs.length) {
    boundaryTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        boundaryTabs.forEach((b) => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
        renderBoundaryRegime(btn.dataset.boundary);
      });
    });
    renderBoundaryRegime(BOUNDARY_REGIMES[0].id);
  }

  // ── Drift Speed & Deep-Time Calculator ──
  const TIME_STEPS = [
    { years: 1, label: '1 year' },
    { years: 10, label: '10 years' },
    { years: 100, label: '100 years (1 century)' },
    { years: 1000, label: '1,000 years' },
    { years: 100000, label: '100,000 years' },
    { years: 1000000, label: '1 million years (1 Ma)' },
    { years: 10000000, label: '10 million years (10 Ma)' },
    { years: 50000000, label: '50 million years (50 Ma)' },
    { years: 100000000, label: '100 million years (100 Ma)' },
    { years: 200000000, label: '200 million years (200 Ma)' }
  ];

  const spRateSlider = document.getElementById('spRateSlider');
  const spRateOut = document.getElementById('spRateOut');
  const spTimeSlider = document.getElementById('spTimeSlider');
  const spTimeOut = document.getElementById('spTimeOut');
  const spPresetsEl = document.getElementById('spPresets');
  const spDistanceKmEl = document.getElementById('spDistanceKm');
  const spDistanceMiEl = document.getElementById('spDistanceMi');
  const spBenchmarkEl = document.getElementById('spBenchmark');
  const spBarUs = document.getElementById('spBarUs');
  const spBarAtlantic = document.getElementById('spBarAtlantic');
  const spBarIndia = document.getElementById('spBarIndia');

  function updateSpeedCalculator() {
    if (!spRateSlider || !spTimeSlider) return;
    const rate = Number(spRateSlider.value);
    const step = TIME_STEPS[Number(spTimeSlider.value)] || TIME_STEPS[8];
    const res = computeDriftDistance(rate, step.years);

    spRateOut.textContent = `${rate.toFixed(1)} cm/yr`;
    spTimeOut.textContent = step.label;
    spDistanceKmEl.textContent =
      res.km >= 10
        ? `${Math.round(res.km).toLocaleString()} km`
        : res.km >= 0.1
          ? `${res.km.toFixed(2)} km`
          : `${res.meters.toFixed(2)} m`;
    spDistanceMiEl.textContent =
      res.miles >= 10
        ? `${Math.round(res.miles).toLocaleString()} mi`
        : `${res.cm.toFixed(1)} cm`;
    spBenchmarkEl.textContent = res.benchmark;

    spBarUs.style.width = `${Math.min(100, (res.km / 4500) * 100)}%`;
    spBarAtlantic.style.width = `${Math.min(100, (res.km / 5570) * 100)}%`;
    spBarIndia.style.width = `${Math.min(100, (res.km / 6500) * 100)}%`;
  }

  if (spPresetsEl) {
    spPresetsEl.replaceChildren(
      ...SPEED_PRESETS.map((preset) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pd-pill-btn';
        btn.dataset.speedPreset = preset.id;
        btn.setAttribute('aria-pressed', preset.id === 'atlantic' ? 'true' : 'false');
        btn.title = preset.note;
        btn.textContent = `${preset.label} (${preset.rateCmPerYr} cm/yr)`;
        btn.addEventListener('click', () => {
          spRateSlider.value = String(preset.rateCmPerYr);
          spPresetsEl.querySelectorAll('button').forEach((b) =>
            b.setAttribute('aria-pressed', b === btn ? 'true' : 'false')
          );
          updateSpeedCalculator();
        });
        return btn;
      })
    );
    spRateSlider.addEventListener('input', () => {
      spPresetsEl.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      updateSpeedCalculator();
    });
    spTimeSlider.addEventListener('input', updateSpeedCalculator);
    updateSpeedCalculator();
  }

  // Hotspot mini calculator readout
  const hotspotSelect = document.getElementById('hotspotIsland');
  const hotspotOut = document.getElementById('hotspotSpeedOut');
  if (hotspotSelect && hotspotOut) {
    const updateHotspot = () => {
      const [dist, age] = hotspotSelect.value.split(',').map(Number);
      const speed = computeHotspotSpeed(dist, age);
      hotspotOut.textContent = `${dist.toLocaleString()} km ÷ ${age} Ma = ${speed.toFixed(1)} cm/yr`;
    };
    hotspotSelect.addEventListener('change', updateHotspot);
    updateHotspot();
  }

  // ── Core 5-Question Quiz (Preserved) ──
  const quizBtn = document.getElementById('pd-check-quiz');
  const quizResetBtn = document.getElementById('pd-reset-quiz');
  const quizResultEl = document.getElementById('pd-quiz-result');

  if (quizBtn) {
    quizBtn.addEventListener('click', () => {
      const answers = {};
      for (const q of QUIZ_QUESTIONS) {
        const checked = document.querySelector(`input[name="${q.id}"]:checked`);
        answers[q.id] = checked ? checked.value : '';
      }
      const result = gradeQuiz(answers);
      for (const detail of result.details) {
        const noteEl = document.getElementById(`${detail.id}-note`);
        if (!noteEl) continue;
        noteEl.hidden = false;
        noteEl.className = 'pd-quiz-item-note ' + (detail.correct ? 'is-right' : 'is-wrong');
        noteEl.textContent = (detail.correct ? '✓ Correct: ' : '↺ Review: ') + detail.explanation;
      }
      quizResultEl.className = 'pd-quiz-feedback ' + (result.score === result.total ? 'correct' : 'try');
      quizResultEl.textContent =
        result.score === result.total
          ? `Terrific! ${result.score}/${result.total} correct. You connected continental fit, fossil bands, seafloor magnetic stripes, and plate tectonics.`
          : `${result.score}/${result.total} correct. Check the highlighted explanations above and try again.`;
    });
  }

  if (quizResetBtn) {
    quizResetBtn.addEventListener('click', () => {
      for (const q of QUIZ_QUESTIONS) {
        document.querySelectorAll(`input[name="${q.id}"]`).forEach((input) => {
          input.checked = false;
        });
        const noteEl = document.getElementById(`${q.id}-note`);
        if (noteEl) {
          noteEl.hidden = true;
          noteEl.textContent = '';
        }
      }
      quizResultEl.textContent = '';
      quizResultEl.className = 'pd-quiz-feedback';
    });
  }

  // ── Bonus Honors Challenge Quiz ──
  const bonusBtn = document.getElementById('pd-check-bonus');
  const bonusResultEl = document.getElementById('pd-bonus-result');
  if (bonusBtn) {
    bonusBtn.addEventListener('click', () => {
      let score = 0;
      for (const q of BONUS_CHALLENGE_QUESTIONS) {
        const checked = document.querySelector(`input[name="${q.id}"]:checked`);
        const ok = Boolean(checked && checked.value === q.answer);
        if (ok) score += 1;
        const noteEl = document.getElementById(`${q.id}-note`);
        if (noteEl) {
          noteEl.hidden = false;
          noteEl.className = 'pd-quiz-item-note ' + (ok ? 'is-right' : 'is-wrong');
          noteEl.textContent = (ok ? '✓ Correct: ' : '↺ Review: ') + q.explanation;
        }
      }
      bonusResultEl.className = 'pd-quiz-feedback ' + (score === BONUS_CHALLENGE_QUESTIONS.length ? 'correct' : 'try');
      bonusResultEl.textContent = `${score}/${BONUS_CHALLENGE_QUESTIONS.length} deep-dive challenge questions correct.`;
    });
  }

  // ── Init ──
  async function init() {
    renderMissions();
    renderNarrative(state.time);
    mapLoadingEl.style.display = 'flex';
    try {
      await Promise.all([fetchLocalKeyframe(state.time), fetchLocalKeyframe(0)]);
      mapLoadingEl.style.display = 'none';
      render(state.time, true);

      // Warm keyframe stops + PB2002 plate data for instant switching & era strip
      Promise.all(KEYFRAME_AGES.map((stopAge) => fetchLocalKeyframe(stopAge).catch(() => null)))
        .then(() => {
          renderEraStrip();
          highlightEraStrip(EarthEngine.reconstruction.nearestAge(state.time));
        });
      loadPb2002Data().catch(() => {});
      fetchLocalKeyframe(230).catch(() => {});
    } catch (err) {
      mapLoadingEl.replaceChildren();
      const errSpan = document.createElement('span');
      errSpan.className = 'pd-load-error';
      errSpan.textContent = 'Could not load local GPlates reconstruction frames. Check the geodata files and reload.';
      mapLoadingEl.appendChild(errSpan);
      console.error('Local reconstruction load error:', err);
    }
  }

  init();
})();
