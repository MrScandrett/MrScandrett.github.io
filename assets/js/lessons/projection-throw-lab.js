(function () {
  'use strict';

  var LENSES = {
    ust: { label: 'UST', name: 'Ultra-Short-Throw', min: 0.35, max: 0.42, def: 0.38 },
    short: { label: 'Short', name: 'Short-Throw', min: 0.65, max: 0.85, def: 0.80 },
    standard: { label: 'Std', name: 'Standard-Throw', min: 1.30, max: 1.80, def: 1.50 },
    long: { label: 'Long', name: 'Long-Throw', min: 2.00, max: 2.80, def: 2.50 }
  };

  var VENUES = {
    standard: {
      name: 'Standard Lab',
      screenW: 10, maxDepth: 24, backstageDepth: 10, trimH: 18, stageDepth: 20,
      aspect: '16:9', rig: 'overhead', lens: 'standard', ratio: 1.50, dist: 15.0,
      hProj: 16, actorX: 3.5, hActor: 6.0, lumens: 5000, wash: 15
    },
    blackbox: {
      name: 'Black Box',
      screenW: 12, maxDepth: 14, backstageDepth: 6, trimH: 14, stageDepth: 14,
      aspect: '16:9', rig: 'overhead', lens: 'standard', ratio: 1.50, dist: 14.0,
      hProj: 13, actorX: 4.5, hActor: 6.0, lumens: 3500, wash: 15
    },
    newsies: {
      name: 'Newsies Stage',
      screenW: 16, maxDepth: 26, backstageDepth: 8, trimH: 22, stageDepth: 20,
      aspect: '16:9', rig: 'overhead', lens: 'standard', ratio: 1.50, dist: 24.0,
      hProj: 16, actorX: 4.0, hActor: 6.0, lumens: 6500, wash: 20
    },
    gym: {
      name: 'Gym Assembly',
      screenW: 20, maxDepth: 45, backstageDepth: 6, trimH: 24, stageDepth: 24,
      aspect: '16:9', rig: 'house', lens: 'long', ratio: 2.20, dist: 44.0,
      hProj: 18, actorX: 8.0, hActor: 6.0, lumens: 4500, wash: 35
    },
    rear: {
      name: 'Rear-Proj Cyc',
      screenW: 14, maxDepth: 22, backstageDepth: 11, trimH: 18, stageDepth: 20,
      aspect: '16:9', rig: 'rear', lens: 'standard', ratio: 1.50, dist: 14.0,
      hProj: 9, actorX: 2.0, hActor: 6.0, lumens: 5000, wash: 20
    }
  };

  var MISSIONS = {
    sandbox: {
      title: 'Free Sandbox',
      venue: null,
      describe: 'Explore lens throw ratios, overhead shadow dead-zones, and wash contrast.'
    },
    m1: {
      title: '1 · Tight Black Box',
      venue: 'blackbox',
      describe: 'Fill the 12 ft screen within 14 ft depth at >= 25 ft-L brightness.',
      checks: function (s, m) {
        return [
          { label: 'Width 12 ft', pass: m.fitOk },
          { label: 'Depth <= 14 ft', pass: m.depthOk },
          { label: '>= 25 ft-L', pass: m.ftL >= 25 }
        ];
      }
    },
    m2: {
      title: '2 · Newsies Dance Line',
      venue: 'newsies',
      describe: 'Front-project the 16 ft cyc with a shadow dead-zone <= 4.0 ft.',
      checks: function (s, m) {
        return [
          { label: 'Front Rig', pass: s.rig !== 'rear' },
          { label: 'Width 16 ft', pass: m.fitOk && m.depthOk },
          { label: 'Shadow <= 4.0 ft', pass: m.shadowZone <= 4.0 }
        ];
      }
    },
    m3: {
      title: '3 · Fight Stage Wash',
      venue: 'gym',
      describe: 'Fill the 20 ft gym screen at >= 18 ft-L and >= 12:1 contrast.',
      checks: function (s, m) {
        return [
          { label: 'Width 20 ft', pass: m.fitOk && m.depthOk },
          { label: '>= 18 ft-L', pass: m.ftL >= 18 },
          { label: 'Contrast >= 12:1', pass: m.contrast >= 12 }
        ];
      }
    },
    m4: {
      title: '4 · Zero-Shadow Rear',
      venue: 'rear',
      describe: 'Rig Rear (RP) inside 11 ft backstage depth for 14 ft screen at >= 20 ft-L.',
      checks: function (s, m) {
        return [
          { label: 'Rear (RP)', pass: s.rig === 'rear' },
          { label: 'Backstage <= 11 ft', pass: m.fitOk && m.depthOk },
          { label: '>= 20 ft-L', pass: m.ftL >= 20 }
        ];
      }
    }
  };

  var SCENES = ['Newsies', 'Pirates', 'Test Grid'];

  function aspectNumber(aspect) {
    if (aspect === '16:10') return 1.6;
    if (aspect === '4:3') return 4 / 3;
    return 16 / 9;
  }

  function computeOptics(s) {
    var ar = aspectNumber(s.aspect);
    var imageW = s.dist / s.ratio;
    var imageH = imageW / ar;
    var diagFt = Math.hypot(imageW, imageH);
    var areaSqFt = Math.max(1, imageW * imageH);
    var targetH = s.screenW / ar;
    var tol = Math.max(0.4, s.screenW * 0.05);
    var fitOk = Math.abs(imageW - s.screenW) <= tol;
    var overshoot = imageW > s.screenW + tol;
    var undershoot = imageW < s.screenW - tol;
    var depthLimit = s.rig === 'rear' ? s.backstageDepth : s.maxDepth;
    var depthOk = s.dist <= depthLimit + 0.01;

    var shadowZone = s.rig === 'rear'
      ? 0
      : (s.hProj <= s.hActor ? s.dist : s.dist * (s.hActor / s.hProj));
    var spikeFt = s.rig === 'rear' ? 0 : Math.ceil((shadowZone + 0.5) * 2) / 2;
    var inShadow = s.rig !== 'rear' && s.actorX < s.dist && s.actorX <= shadowZone + 0.01;

    var shadowHeightFt = 0;
    if (inShadow) {
      var denom = Math.max(0.25, s.dist - s.actorX);
      var rayScreenY = s.hProj - (s.hProj - s.hActor) * (s.dist / denom);
      shadowHeightFt = Math.max(0, Math.min(targetH, rayScreenY));
    }

    var centerH = targetH / 2;
    var tiltDeg = s.rig === 'rear'
      ? Math.abs(Math.atan2(s.hProj - centerH, s.dist) * 180 / Math.PI)
      : Math.max(0, Math.atan2(s.hProj - centerH, s.dist) * 180 / Math.PI);
    var keystoneWarn = tiltDeg > 24;

    var gain = s.rig === 'rear' ? 0.72 : 1.0;
    var ftL = (s.lumens * gain) / areaSqFt;
    var ambientFtL = 0.25 + Math.pow(s.wash / 100, 2) * 14.0;
    var contrast = (ftL + ambientFtL) / ambientFtL;

    return {
      ar: ar,
      imageW: imageW,
      imageH: imageH,
      diagFt: diagFt,
      areaSqFt: areaSqFt,
      targetH: targetH,
      tol: tol,
      fitOk: fitOk,
      overshoot: overshoot,
      undershoot: undershoot,
      depthLimit: depthLimit,
      depthOk: depthOk,
      shadowZone: shadowZone,
      spikeFt: spikeFt,
      inShadow: inShadow,
      shadowHeightFt: shadowHeightFt,
      tiltDeg: tiltDeg,
      keystoneWarn: keystoneWarn,
      gain: gain,
      ftL: ftL,
      ambientFtL: ambientFtL,
      contrast: contrast
    };
  }

  window.ProjectionThrowMath = {
    LENSES: LENSES,
    VENUES: VENUES,
    MISSIONS: MISSIONS,
    computeOptics: computeOptics
  };

  var state = {
    view: 'split',
    venue: 'standard',
    mission: 'sandbox',
    rig: 'overhead',
    lens: 'standard',
    ratio: 1.50,
    dist: 15.0,
    screenW: 10,
    maxDepth: 24,
    backstageDepth: 10,
    trimH: 18,
    stageDepth: 20,
    aspect: '16:9',
    hProj: 16,
    actorX: 3.5,
    actorPan: 0.32,
    hActor: 6.0,
    lumens: 5000,
    wash: 15,
    sceneIndex: 0
  };

  var hitboxes = {
    planProj: null,
    sectionProj: null,
    sectionActor: null,
    screenActor: null,
    planGeo: null,
    sectionGeo: null,
    screenGeo: null
  };

  var kitCanvas = null;
  var canvasEl = null;
  var quizSolved = {};

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function applyVenue(key, keepMission) {
    var v = VENUES[key] || VENUES.standard;
    state.venue = key;
    if (!keepMission) state.mission = 'sandbox';
    state.screenW = v.screenW;
    state.maxDepth = v.maxDepth;
    state.backstageDepth = v.backstageDepth;
    state.trimH = v.trimH;
    state.stageDepth = v.stageDepth;
    state.aspect = v.aspect;
    state.rig = v.rig;
    state.lens = v.lens;
    state.ratio = v.ratio;
    state.dist = v.dist;
    state.hProj = v.hProj;
    state.actorX = v.actorX;
    state.hActor = v.hActor;
    state.lumens = v.lumens;
    state.wash = v.wash;
  }

  function setLens(lensKey) {
    var lens = LENSES[lensKey] || LENSES.standard;
    state.lens = lensKey;
    state.ratio = clamp(state.ratio, lens.min, lens.max);
    if (Math.abs(state.ratio - lens.min) < 0.001 || Math.abs(state.ratio - lens.max) < 0.001) {
      state.ratio = lens.def;
    }
    var ratioSlider = document.getElementById('ptr-ratio');
    if (ratioSlider) {
      ratioSlider.min = lens.min.toFixed(2);
      ratioSlider.max = lens.max.toFixed(2);
      ratioSlider.value = state.ratio.toFixed(2);
    }
  }

  function snapExactFit() {
    var limit = state.rig === 'rear' ? state.backstageDepth : state.maxDepth;
    var currentLens = LENSES[state.lens];
    var neededDist = state.screenW * state.ratio;

    if (neededDist <= limit && neededDist >= 3) {
      state.dist = Math.round(neededDist * 2) / 2;
      syncInputs();
      render();
      return;
    }

    // Try adjusting zoom within current lens
    var idealRatioAtLimit = limit / state.screenW;
    if (idealRatioAtLimit >= currentLens.min && idealRatioAtLimit <= currentLens.max) {
      state.ratio = Math.round(idealRatioAtLimit * 20) / 20;
      state.dist = Math.round(Math.min(limit, state.screenW * state.ratio) * 2) / 2;
      syncInputs();
      render();
      return;
    }

    // Pick best lens family that fits inside depth limit
    var order = ['standard', 'short', 'ust', 'long'];
    var chosen = null;
    for (var i = 0; i < order.length; i++) {
      var k = order[i];
      var l = LENSES[k];
      var minDist = state.screenW * l.min;
      if (minDist <= limit + 0.01) {
        chosen = k;
        break;
      }
    }
    if (!chosen) chosen = 'ust';
    state.lens = chosen;
    var cl = LENSES[chosen];
    var bestRatio = clamp((limit * 0.92) / state.screenW, cl.min, cl.max);
    state.ratio = Math.round(bestRatio * 20) / 20;
    state.dist = clamp(Math.round(state.screenW * state.ratio * 2) / 2, 3, 48);
    syncInputs();
    render();
  }

  function syncInputs() {
    var lens = LENSES[state.lens];
    var ratioEl = document.getElementById('ptr-ratio');
    if (ratioEl) {
      ratioEl.min = lens.min.toFixed(2);
      ratioEl.max = lens.max.toFixed(2);
      ratioEl.value = state.ratio.toFixed(2);
    }
    var map = {
      'ptr-venue': state.venue,
      'ptr-mission': state.mission,
      'ptr-dist': state.dist,
      'ptr-screen-w': state.screenW,
      'ptr-aspect': state.aspect,
      'ptr-hproj': state.hProj,
      'ptr-actor-x': state.actorX,
      'ptr-hactor': state.hActor,
      'ptr-lumens': state.lumens,
      'ptr-wash': state.wash
    };
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = String(map[id]);
    });

    document.querySelectorAll('[data-rig]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-rig') === state.rig ? 'true' : 'false');
    });
    document.querySelectorAll('[data-lens]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lens') === state.lens ? 'true' : 'false');
    });
    document.querySelectorAll('.te-wb-tab[data-view]').forEach(function (tab) {
      tab.setAttribute('aria-selected', tab.getAttribute('data-view') === state.view ? 'true' : 'false');
    });
  }

  function updateReadouts(m) {
    document.getElementById('ptr-dist-out').textContent = state.dist.toFixed(1) + ' ft';
    document.getElementById('ptr-ratio-out').textContent = state.ratio.toFixed(2) + ':1';
    document.getElementById('ptr-screen-w-out').textContent = state.screenW + ' ft';
    document.getElementById('ptr-hproj-out').textContent = state.hProj + ' ft';
    document.getElementById('ptr-actor-x-out').textContent = state.actorX.toFixed(1) + ' ft';
    document.getElementById('ptr-hactor-out').textContent = state.hActor.toFixed(1) + ' ft';
    document.getElementById('ptr-lumens-out').textContent = state.lumens.toLocaleString() + ' lm';
    document.getElementById('ptr-wash-out').textContent = state.wash + '%';

    document.getElementById('ptr-stat-size').textContent = m.imageW.toFixed(1) + ' × ' + m.imageH.toFixed(1) + ' ft';
    document.getElementById('ptr-stat-spike').textContent = state.rig === 'rear'
      ? '0.0 ft (RP)'
      : m.spikeFt.toFixed(1) + ' ft DS';
    document.getElementById('ptr-stat-ftl').textContent = Math.round(m.ftL) + ' ft-L';
    document.getElementById('ptr-stat-cr').textContent = Math.round(m.contrast) + ':1';

    var boxSize = document.getElementById('ptr-box-size');
    var boxSpike = document.getElementById('ptr-box-spike');
    var boxFtl = document.getElementById('ptr-box-ftl');
    var boxCr = document.getElementById('ptr-box-cr');

    boxSize.className = 'te-stat ' + (m.fitOk && m.depthOk ? 'is-good' : 'is-bad');
    boxSpike.className = 'te-stat ' + (m.inShadow ? 'is-bad' : (m.shadowZone <= 4.5 ? 'is-good' : 'is-warn'));
    boxFtl.className = 'te-stat ' + (m.ftL >= 25 ? 'is-good' : (m.ftL >= 15 ? 'is-warn' : 'is-bad'));
    boxCr.className = 'te-stat ' + (m.contrast >= 12 ? 'is-good' : (m.contrast >= 6 ? 'is-warn' : 'is-bad'));

    var pillsWrap = document.getElementById('ptr-mission-pills');
    var mission = MISSIONS[state.mission];
    var missionPass = true;
    if (mission && mission.checks) {
      var list = mission.checks(state, m);
      pillsWrap.hidden = false;
      pillsWrap.innerHTML = '';
      list.forEach(function (item) {
        if (!item.pass) missionPass = false;
        var span = document.createElement('span');
        span.className = 'ptr-pill ' + (item.pass ? 'pass' : 'fail');
        span.textContent = (item.pass ? '✓ ' : '✗ ') + item.label;
        pillsWrap.appendChild(span);
      });
    } else {
      pillsWrap.hidden = true;
      pillsWrap.innerHTML = '';
    }

    var readout = document.getElementById('ptr-readout');
    var msgs = [];
    var cls = 'good';

    if (!m.depthOk) {
      cls = 'bad';
      msgs.push((state.rig === 'rear' ? 'Backstage wall exceeded' : 'Throw exceeds venue depth') + ' (' + state.dist.toFixed(1) + ' / ' + m.depthLimit + ' ft). Switch to a shorter-throw lens or move closer.');
    } else if (m.overshoot) {
      cls = 'bad';
      msgs.push('Image overshoots the ' + state.screenW + ' ft screen (' + m.imageW.toFixed(1) + ' ft wide) — spilling onto masking legs.');
    } else if (m.undershoot) {
      cls = 'warn';
      msgs.push('Image is undersized (' + m.imageW.toFixed(1) + ' / ' + state.screenW + ' ft). Increase throw distance or zoom wider.');
    }

    if (m.inShadow) {
      cls = 'bad';
      msgs.push('Actor at ' + state.actorX.toFixed(1) + ' ft DS casts a ' + m.shadowHeightFt.toFixed(1) + ' ft shadow! Spike keep-clear at ' + m.spikeFt.toFixed(1) + ' ft DS.');
    } else if (m.keystoneWarn) {
      if (cls === 'good') cls = 'warn';
      msgs.push('Steep ' + Math.round(m.tiltDeg) + '° downward tilt causes keystone distortion — use optical shift or lower pipe.');
    }

    if (m.contrast < 10) {
      if (cls === 'good') cls = 'warn';
      msgs.push('Stage wash (' + state.wash + '%) drops contrast to ' + Math.round(m.contrast) + ':1 — shutter lights off the cyc.');
    }

    if (!msgs.length) {
      if (mission && mission.checks && missionPass) {
        msgs.push('Mission complete! Exact ' + m.imageW.toFixed(1) + ' ft fit, ' + Math.round(m.ftL) + ' ft-L, ' + Math.round(m.contrast) + ':1 contrast.');
      } else if (state.rig === 'rear') {
        msgs.push('Clean Rear (RP) fit (' + m.imageW.toFixed(1) + ' ft wide). Zero actor shadows — performers can touch the scrim.');
      } else {
        msgs.push('Clean stage fit (' + m.imageW.toFixed(1) + ' ft wide, ' + Math.round(m.ftL) + ' ft-L). Spike glow-tape line at ' + m.spikeFt.toFixed(1) + ' ft DS.');
      }
    }

    readout.className = 'te-readout ' + cls;
    readout.textContent = msgs[0];
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawPlan(ctx, rect, m) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    ctx.fillStyle = '#08101c';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    var isRear = state.rig === 'rear';
    var cy = rect.y + rect.h * 0.52;
    var pxPerFtX;
    var xScreen;
    var xWallLimit;
    var xProj;

    if (isRear) {
      var stageR = Math.max(state.stageDepth, 16);
      var backR = Math.max(state.backstageDepth + 4, state.dist + 3, 14);
      pxPerFtX = (rect.w - 64) / (stageR + backR);
      xScreen = rect.x + 30 + stageR * pxPerFtX;
      xWallLimit = xScreen + state.backstageDepth * pxPerFtX;
      xProj = xScreen + state.dist * pxPerFtX;
    } else {
      var frontR = Math.max(state.maxDepth + 5, state.dist + 4, 28);
      xScreen = rect.x + rect.w - 46;
      pxPerFtX = (xScreen - (rect.x + 34)) / frontR;
      xWallLimit = xScreen - state.maxDepth * pxPerFtX;
      xProj = xScreen - state.dist * pxPerFtX;
    }

    var maxSpanFt = Math.max(state.screenW + 6, m.imageW + 2, 18);
    var pxPerFtY = Math.min(7.5, (rect.h - 46) / maxSpanFt);
    var halfScreen = (state.screenW * pxPerFtY) / 2;
    var halfImg = (m.imageW * pxPerFtY) / 2;
    var lens = LENSES[state.lens];
    var halfWide = ((state.dist / lens.min) * pxPerFtY) / 2;
    var halfTight = ((state.dist / lens.max) * pxPerFtY) / 2;

    hitboxes.planGeo = {
      rect: rect, isRear: isRear, xScreen: xScreen, pxPerFtX: pxPerFtX
    };

    // Usable zone shading
    ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
    if (isRear) {
      ctx.fillRect(xScreen, rect.y + 18, xWallLimit - xScreen, rect.h - 36);
      ctx.fillStyle = m.depthOk ? 'rgba(15, 23, 42, 0.45)' : 'rgba(239, 68, 68, 0.14)';
      ctx.fillRect(xWallLimit, rect.y + 18, rect.x + rect.w - xWallLimit - 12, rect.h - 36);
    } else {
      ctx.fillRect(xWallLimit, rect.y + 18, xScreen - xWallLimit, rect.h - 36);
      ctx.fillStyle = m.depthOk ? 'rgba(15, 23, 42, 0.45)' : 'rgba(239, 68, 68, 0.14)';
      ctx.fillRect(rect.x + 12, rect.y + 18, Math.max(0, xWallLimit - (rect.x + 12)), rect.h - 36);
    }

    // Grid ticks
    ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    var step = 4;
    var minTick = isRear ? -16 : 0;
    var maxTick = isRear ? Math.ceil(Math.max(state.backstageDepth + 4, state.dist + 2) / 4) * 4 : Math.ceil(Math.max(state.maxDepth + 4, state.dist + 2) / 4) * 4;
    for (var ft = minTick; ft <= maxTick; ft += step) {
      var gx = isRear ? xScreen + ft * pxPerFtX : xScreen - ft * pxPerFtX;
      if (gx < rect.x + 18 || gx > rect.x + rect.w - 16) continue;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, rect.y + 18);
      ctx.lineTo(gx, rect.y + rect.h - 18);
      ctx.stroke();
      ctx.fillStyle = '#7f8ea3';
      ctx.fillText(Math.abs(ft) + 'ft', gx, rect.y + rect.h - 6);
    }

    // Wall limit dashed line
    ctx.save();
    ctx.strokeStyle = m.depthOk ? '#64748b' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(xWallLimit, rect.y + 16);
    ctx.lineTo(xWallLimit, rect.y + rect.h - 18);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = m.depthOk ? '#94a3b8' : '#f87171';
    ctx.font = '700 9.5px system-ui, sans-serif';
    ctx.textAlign = isRear ? 'left' : 'right';
    ctx.fillText(
      (isRear ? 'Backstage Wall ' : 'Venue Depth Limit ') + m.depthLimit + 'ft',
      isRear ? xWallLimit + 6 : xWallLimit - 6,
      rect.y + 28
    );

    // Optical center axis
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(rect.x + 20, cy);
    ctx.lineTo(rect.x + rect.w - 20, cy);
    ctx.stroke();
    ctx.restore();

    // Optical zoom envelope (wide / tight dashed cone)
    if (lens.max - lens.min > 0.05) {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(xProj, cy);
      ctx.lineTo(xScreen, cy - halfWide);
      ctx.moveTo(xProj, cy);
      ctx.lineTo(xScreen, cy + halfWide);
      ctx.moveTo(xProj, cy);
      ctx.lineTo(xScreen, cy - halfTight);
      ctx.moveTo(xProj, cy);
      ctx.lineTo(xScreen, cy + halfTight);
      ctx.stroke();
      ctx.restore();
    }

    // Beam color
    var beamStroke = !m.depthOk || m.overshoot
      ? '#f87171'
      : m.fitOk
        ? '#4ade80'
        : '#c084fc';
    var beamFill = !m.depthOk || m.overshoot
      ? 'rgba(239, 68, 68, 0.22)'
      : m.fitOk
        ? 'rgba(74, 222, 128, 0.24)'
        : 'rgba(168, 85, 247, 0.24)';

    // Active beam cone
    ctx.fillStyle = beamFill;
    ctx.strokeStyle = beamStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(xProj, cy);
    ctx.lineTo(xScreen, cy - halfImg);
    ctx.lineTo(xScreen, cy + halfImg);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Overshoot spill indicators
    if (m.overshoot && halfImg > halfScreen) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      ctx.fillRect(xScreen - 5, cy - halfImg, 10, halfImg - halfScreen);
      ctx.fillRect(xScreen - 5, cy + halfScreen, 10, halfImg - halfScreen);
    }

    // Screen surface
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = isRear ? '#38bdf8' : '#94a3b8';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, xScreen - 3, cy - halfScreen, 7, halfScreen * 2, 2);
    ctx.fill();
    ctx.stroke();

    // Lit strip on screen
    ctx.fillStyle = beamStroke;
    ctx.fillRect(isRear ? xScreen + 2 : xScreen - 5, cy - Math.min(halfImg, halfScreen), 4, Math.min(halfImg, halfScreen) * 2);

    // Screen label
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 9.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(state.screenW + 'ft Screen', xScreen + 9, cy + 3);

    // Projector icon (draggable)
    var projW = 28;
    var projH = 20;
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = m.depthOk ? '#f0b448' : '#ef4444';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, xProj - projW / 2, cy - projH / 2, projW, projH, 5);
    ctx.fill();
    ctx.stroke();

    // Lens barrel pointing toward screen
    var barrelX = isRear ? xProj - projW / 2 - 5 : xProj + projW / 2 - 1;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(barrelX, cy - 5, 6, 10);

    // Label above projector
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state.ratio.toFixed(2) + ':1 @ ' + state.dist.toFixed(1) + 'ft', xProj, cy - 16);

    // Title tag
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    drawRoundedRect(ctx, rect.x + 10, rect.y + 8, 178, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#f0b448';
    ctx.font = '800 9.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PLAN VIEW · DRAG PROJECTOR', rect.x + 17, rect.y + 20);

    hitboxes.planProj = { x: xProj, y: cy, r: 22 };
    ctx.restore();
  }

  function drawSection(ctx, rect, m) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    ctx.fillStyle = '#09111f';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    var isRear = state.rig === 'rear';
    var yDeck = rect.y + rect.h - 24;
    var maxH = Math.max(state.hProj + 4, m.targetH + 4, 24);
    var pxPerFtY = (yDeck - (rect.y + 26)) / maxH;

    var xScreen;
    var pxPerFtX;
    var xProj;
    var xWallLimit;

    if (isRear) {
      var stageR = Math.max(state.stageDepth, 16);
      var backR = Math.max(state.backstageDepth + 4, state.dist + 3, 14);
      pxPerFtX = (rect.w - 64) / (stageR + backR);
      xScreen = rect.x + 30 + stageR * pxPerFtX;
      xProj = xScreen + state.dist * pxPerFtX;
      xWallLimit = xScreen + state.backstageDepth * pxPerFtX;
    } else {
      var frontR = Math.max(state.maxDepth + 4, state.dist + 4, 24);
      xScreen = rect.x + rect.w - 46;
      pxPerFtX = (xScreen - (rect.x + 34)) / frontR;
      xProj = xScreen - state.dist * pxPerFtX;
      xWallLimit = xScreen - state.maxDepth * pxPerFtX;
    }

    var yProj = yDeck - state.hProj * pxPerFtY;
    var yScreenTop = yDeck - m.targetH * pxPerFtY;
    var xActor = xScreen - state.actorX * pxPerFtX;
    var yActorHead = yDeck - state.hActor * pxPerFtY;
    var xSpike = xScreen - m.shadowZone * pxPerFtX;

    hitboxes.sectionGeo = {
      rect: rect, isRear: isRear, xScreen: xScreen, yDeck: yDeck,
      pxPerFtX: pxPerFtX, pxPerFtY: pxPerFtY
    };

    // Stage deck line
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(rect.x + 16, yDeck);
    ctx.lineTo(rect.x + rect.w - 16, yDeck);
    ctx.stroke();

    // Foot ticks on deck
    ctx.font = '600 9px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (var ft = -20; ft <= 44; ft += 4) {
      var gx = xScreen - ft * pxPerFtX;
      if (gx < rect.x + 20 || gx > rect.x + rect.w - 18) continue;
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, yDeck);
      ctx.lineTo(gx, yDeck + 5);
      ctx.stroke();
      ctx.fillStyle = '#7f8ea3';
      ctx.fillText(Math.abs(ft) + 'ft', gx, yDeck + 16);
    }

    // Back wall limit in Rear RP
    if (isRear) {
      ctx.save();
      ctx.strokeStyle = m.depthOk ? '#64748b' : '#ef4444';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xWallLimit, rect.y + 20);
      ctx.lineTo(xWallLimit, yDeck);
      ctx.stroke();
      ctx.restore();
    }

    // Overhead pipe / batten
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rect.x + 24, yProj - 9);
    ctx.lineTo(rect.x + rect.w - 24, yProj - 9);
    ctx.stroke();

    // Dead-zone carpet on deck (front projection only)
    if (!isRear && m.shadowZone > 0) {
      var clampedSpike = Math.max(rect.x + 20, xSpike);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.82)';
      ctx.fillRect(clampedSpike, yDeck - 4, xScreen - clampedSpike, 4);

      ctx.save();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(clampedSpike, yDeck - 24);
      ctx.lineTo(clampedSpike, yDeck + 4);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 9px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('Spike ' + m.spikeFt.toFixed(1) + 'ft', clampedSpike - 4, yDeck - 10);
    }

    // Projection cone in section
    var yBeamTop = yDeck - m.imageH * pxPerFtY;
    var beamColor = m.inShadow ? '#f87171' : (m.keystoneWarn ? '#fbbf24' : '#c084fc');
    ctx.fillStyle = m.inShadow ? 'rgba(239, 68, 68, 0.16)' : 'rgba(168, 85, 247, 0.18)';
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(xProj, yProj);
    ctx.lineTo(xScreen, yBeamTop);
    ctx.lineTo(xScreen, yDeck);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Screen / Cyclorama elevation
    ctx.save();
    if (isRear) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.setLineDash([6, 3]);
      ctx.beginPath();
      ctx.moveTo(xScreen, yScreenTop);
      ctx.lineTo(xScreen, yDeck);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(xScreen, yScreenTop, 6, yDeck - yScreenTop);
    }
    ctx.restore();

    // Ray-traced actor shadow polygon
    if (m.inShadow) {
      var denom = Math.max(0.5, xActor - xProj);
      var tScreen = (xScreen - xProj) / denom;
      var yShadowTop = Math.max(yScreenTop, yProj + (yActorHead - yProj) * tScreen);

      ctx.save();
      ctx.fillStyle = 'rgba(8, 12, 20, 0.72)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(xActor, yActorHead);
      ctx.lineTo(xActor, yDeck);
      ctx.lineTo(xScreen, yDeck);
      ctx.lineTo(xScreen, yShadowTop);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#ef4444';
      ctx.fillRect(xScreen - 1, yShadowTop, 8, yDeck - yShadowTop);

      ctx.fillStyle = '#fca5a5';
      ctx.font = '800 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SHADOW ' + m.shadowHeightFt.toFixed(1) + 'ft HIGH', (xActor + xScreen) / 2, Math.max(rect.y + 24, yShadowTop - 6));
    } else {
      ctx.fillStyle = isRear ? '#7dd3fc' : '#4ade80';
      ctx.font = '700 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isRear ? '✓ Zero shadows (RP)' : '✓ Beam clears head', xActor, Math.max(rect.y + 34, yActorHead - 14));
    }

    // Draggable Performer Silhouette
    var actorCol = m.inShadow ? '#f87171' : '#38bdf8';
    ctx.fillStyle = actorCol;
    ctx.beginPath();
    ctx.arc(xActor, yActorHead + 5, 5, 0, Math.PI * 2);
    ctx.fill();
    if (state.hActor >= 6.5) {
      // Newsies cap / hat brim cue
      ctx.fillRect(xActor - 7, yActorHead - 1, 14, 2.5);
    }
    drawRoundedRect(ctx, xActor - 5, yActorHead + 11, 10, Math.max(8, yDeck - (yActorHead + 11)), 3);
    ctx.fill();

    // Performer pill badge
    var aLabel = state.actorX.toFixed(1) + 'ft';
    ctx.fillStyle = actorCol;
    drawRoundedRect(ctx, xActor - 18, yDeck - 13, 36, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#08101c';
    ctx.font = '800 8.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(aLabel, xActor, yDeck - 4);

    // Projector in Section (draggable horizontally & vertically)
    ctx.fillStyle = '#a855f7';
    ctx.strokeStyle = '#f3e8ff';
    ctx.lineWidth = 1.4;
    drawRoundedRect(ctx, xProj - 11, yProj - 9, 22, 14, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e9d5ff';
    ctx.font = '700 9px ui-monospace, monospace';
    ctx.fillText('H:' + state.hProj + 'ft · ' + Math.round(m.tiltDeg) + '°', xProj, yProj - 14);

    // Title tag
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    drawRoundedRect(ctx, rect.x + 10, rect.y + 6, 204, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#59c8d8';
    ctx.font = '800 9.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SIDE SECTION · DRAG ACTOR OR PIPE', rect.x + 17, rect.y + 18);

    hitboxes.sectionProj = { x: xProj, y: yProj, r: 20 };
    hitboxes.sectionActor = { x: xActor, y: (yActorHead + yDeck) / 2, r: 24 };
    ctx.restore();
  }

  function drawProjectedArtwork(ctx, ix, iy, iw, ih, brightnessAlpha, washOpacity) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();

    var sceneName = SCENES[state.sceneIndex];
    if (sceneName === 'Newsies') {
      ctx.fillStyle = '#f4ead2';
      ctx.fillRect(ix, iy, iw, ih);
      ctx.fillStyle = '#1f1a17';
      ctx.fillRect(ix, iy, iw, ih * 0.2);
      ctx.fillStyle = '#f4ead2';
      ctx.font = '800 ' + Math.max(9, Math.round(ih * 0.11)) + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('THE NEW YORK WORLD', ix + iw / 2, iy + ih * 0.14);
      ctx.fillStyle = '#8b1e1e';
      ctx.font = '900 ' + Math.max(10, Math.round(ih * 0.14)) + 'px system-ui, sans-serif';
      ctx.fillText('EXTRA! STRIKE EDITION', ix + iw / 2, iy + ih * 0.41);
      ctx.fillStyle = 'rgba(31, 26, 23, 0.22)';
      var colW = iw * 0.26;
      ctx.fillRect(ix + iw * 0.08, iy + ih * 0.5, colW, ih * 0.42);
      ctx.fillRect(ix + iw * 0.37, iy + ih * 0.5, colW, ih * 0.42);
      ctx.fillRect(ix + iw * 0.66, iy + ih * 0.5, colW, ih * 0.42);
    } else if (sceneName === 'Pirates') {
      var skyGrad = ctx.createLinearGradient(0, iy, 0, iy + ih);
      skyGrad.addColorStop(0, '#0c1a3a');
      skyGrad.addColorStop(0.62, '#22457a');
      skyGrad.addColorStop(1, '#0d2638');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(ix, iy, iw, ih);
      // Moon
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(ix + iw * 0.76, iy + ih * 0.28, Math.max(6, ih * 0.09), 0, Math.PI * 2);
      ctx.fill();
      // Cornwall cliff silhouette
      ctx.fillStyle = '#0b101b';
      ctx.beginPath();
      ctx.moveTo(ix, iy + ih);
      ctx.lineTo(ix, iy + ih * 0.54);
      ctx.lineTo(ix + iw * 0.24, iy + ih * 0.44);
      ctx.lineTo(ix + iw * 0.42, iy + ih * 0.68);
      ctx.lineTo(ix + iw, iy + ih * 0.66);
      ctx.lineTo(ix + iw, iy + ih);
      ctx.closePath();
      ctx.fill();
      // Horizon shimmer
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.45)';
      ctx.lineWidth = 1.5;
      for (var k = 0; k < 4; k++) {
        var wy = iy + ih * (0.72 + k * 0.06);
        ctx.beginPath();
        ctx.moveTo(ix + iw * (0.68 - k * 0.03), wy);
        ctx.lineTo(ix + iw * (0.84 + k * 0.03), wy);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#141d2e';
      ctx.fillRect(ix, iy, iw, ih);
      ctx.strokeStyle = 'rgba(89, 200, 216, 0.35)';
      ctx.lineWidth = 1;
      for (var gx = 1; gx < 8; gx++) {
        ctx.beginPath();
        ctx.moveTo(ix + (iw * gx) / 8, iy);
        ctx.lineTo(ix + (iw * gx) / 8, iy + ih);
        ctx.stroke();
      }
      for (var gy = 1; gy < 6; gy++) {
        ctx.beginPath();
        ctx.moveTo(ix, iy + (ih * gy) / 6);
        ctx.lineTo(ix + iw, iy + (ih * gy) / 6);
        ctx.stroke();
      }
      ctx.strokeStyle = '#f0b448';
      ctx.lineWidth = 2;
      ctx.strokeRect(ix + 2, iy + 2, iw - 4, ih - 4);
      ctx.beginPath();
      ctx.arc(ix + iw / 2, iy + ih / 2, Math.min(iw, ih) * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.aspect + ' · ' + state.ratio.toFixed(2) + ':1', ix + iw / 2, iy + ih / 2 + 4);
    }

    // Dimming when under 25 ft-L
    if (brightnessAlpha > 0) {
      ctx.fillStyle = 'rgba(4, 7, 14, ' + brightnessAlpha.toFixed(2) + ')';
      ctx.fillRect(ix, iy, iw, ih);
    }

    // Ambient stage wash veil raising blacks
    if (washOpacity > 0) {
      ctx.fillStyle = 'rgba(255, 224, 178, ' + washOpacity.toFixed(2) + ')';
      ctx.fillRect(ix, iy, iw, ih);
    }

    ctx.restore();
  }

  function drawScreen(ctx, rect, m) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rect.x, rect.y, rect.w, rect.h);
    ctx.clip();

    // Dark theatre proscenium background
    ctx.fillStyle = '#060911';
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    var maxW = Math.max(state.screenW, m.imageW) * 1.15;
    var maxH = Math.max(m.targetH, m.imageH) * 1.25;
    var scale = Math.min((rect.w - 80) / maxW, (rect.h - 68) / maxH);
    var sw = state.screenW * scale;
    var sh = m.targetH * scale;
    var sx = rect.x + (rect.w - sw) / 2;
    var sy = rect.y + rect.h - 26 - sh;

    var iw = m.imageW * scale;
    var ih = m.imageH * scale;
    var ix = rect.x + (rect.w - iw) / 2;
    var iy = rect.y + rect.h - 26 - ih;

    // Proscenium floor
    ctx.fillStyle = '#111827';
    ctx.fillRect(rect.x, sy + sh, rect.w, 26);

    // Matte cyc screen surface
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeRect(sx, sy, sw, sh);

    // Projected artwork
    var dimAlpha = m.ftL >= 28 ? 0 : clamp((28 - m.ftL) / 36, 0, 0.65);
    var washOpacity = clamp(m.ambientFtL / (m.ftL + m.ambientFtL) * 0.85, 0, 0.72);
    drawProjectedArtwork(ctx, ix, iy, iw, ih, dimAlpha, washOpacity);

    // Proscenium black masking legs + spill overlay
    if (m.overshoot) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(ix, iy, iw, ih);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.88)';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SPILL BEYOND SCREEN (' + m.imageW.toFixed(1) + ' ft wide)', rect.x + rect.w / 2, Math.max(rect.y + 38, iy - 6));
    }

    // Cast actor silhouette shadow on screen if in dead-zone
    var actorScreenX = sx + sw * state.actorPan;
    if (m.inShadow) {
      var shadowPxH = Math.min(sh, (m.shadowHeightFt / m.targetH) * sh);
      var shadowW = Math.max(22, sw * 0.14);
      ctx.fillStyle = 'rgba(5, 8, 15, 0.82)';
      ctx.beginPath();
      ctx.ellipse(actorScreenX, sy + sh - shadowPxH * 0.82, shadowW * 0.34, shadowW * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(actorScreenX - shadowW * 0.45, sy + sh);
      ctx.lineTo(actorScreenX - shadowW * 0.34, sy + sh - shadowPxH * 0.68);
      ctx.lineTo(actorScreenX + shadowW * 0.34, sy + sh - shadowPxH * 0.68);
      ctx.lineTo(actorScreenX + shadowW * 0.45, sy + sh);
      ctx.closePath();
      ctx.fill();
    }

    // Performer standing on stage in front of cyc
    var actorPxH = Math.max(28, (state.hActor / m.targetH) * sh);
    var actorY = sy + sh;
    ctx.fillStyle = m.inShadow ? '#f87171' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(actorScreenX, actorY - actorPxH + 6, 6, 0, Math.PI * 2);
    ctx.fill();
    drawRoundedRect(ctx, actorScreenX - 6, actorY - actorPxH + 13, 12, actorPxH - 13, 4);
    ctx.fill();

    // Header badge
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, rect.x + 10, rect.y + 8, 250, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#f0b448';
    ctx.font = '800 9.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('STAGE SCREEN · ' + Math.round(m.ftL) + ' ft-L · CONTRAST ' + Math.round(m.contrast) + ':1', rect.x + 17, rect.y + 20);

    hitboxes.screenGeo = { sx: sx, sw: sw };
    hitboxes.screenActor = { x: actorScreenX, y: actorY - actorPxH / 2, r: 24 };
    ctx.restore();
  }

  function render() {
    var m = computeOptics(state);
    updateReadouts(m);

    if (!kitCanvas || !kitCanvas.ctx) return;
    var ctx = kitCanvas.ctx;
    var w = kitCanvas.width;
    var h = kitCanvas.height;
    if (w < 10 || h < 10) return;

    hitboxes.planProj = null;
    hitboxes.sectionProj = null;
    hitboxes.sectionActor = null;
    hitboxes.screenActor = null;

    ctx.clearRect(0, 0, w, h);

    if (state.view === 'split') {
      var topH = Math.floor(h * 0.48);
      drawPlan(ctx, { x: 0, y: 0, w: w, h: topH }, m);
      ctx.fillStyle = 'rgba(240, 180, 72, 0.25)';
      ctx.fillRect(0, topH, w, 1);
      drawSection(ctx, { x: 0, y: topH + 1, w: w, h: h - topH - 1 }, m);
    } else if (state.view === 'plan') {
      drawPlan(ctx, { x: 0, y: 0, w: w, h: h }, m);
    } else if (state.view === 'section') {
      drawSection(ctx, { x: 0, y: 0, w: w, h: h }, m);
    } else {
      drawScreen(ctx, { x: 0, y: 0, w: w, h: h }, m);
    }
  }

  function wireCanvasDrag() {
    if (!canvasEl) return;
    var dragMode = null;

    function localPos(e) {
      var rect = canvasEl.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function hitDist(pt, box) {
      if (!box) return Infinity;
      return Math.hypot(pt.x - box.x, pt.y - box.y);
    }

    function pickTarget(pt) {
      var best = null;
      var bestD = Infinity;
      var candidates = [
        { mode: 'planProj', box: hitboxes.planProj },
        { mode: 'sectionProj', box: hitboxes.sectionProj },
        { mode: 'sectionActor', box: hitboxes.sectionActor },
        { mode: 'screenActor', box: hitboxes.screenActor }
      ];
      candidates.forEach(function (c) {
        var d = hitDist(pt, c.box);
        if (c.box && d <= c.box.r && d < bestD) {
          bestD = d;
          best = c.mode;
        }
      });
      return best;
    }

    canvasEl.addEventListener('pointerdown', function (e) {
      var pt = localPos(e);
      dragMode = pickTarget(pt);
      if (!dragMode) return;
      if (canvasEl.setPointerCapture) canvasEl.setPointerCapture(e.pointerId);
      canvasEl.style.cursor = 'grabbing';
      e.preventDefault();
    });

    canvasEl.addEventListener('pointermove', function (e) {
      var pt = localPos(e);
      if (!dragMode) {
        var hover = pickTarget(pt);
        canvasEl.style.cursor = hover ? 'grab' : 'default';
        return;
      }

      if (dragMode === 'planProj' && hitboxes.planGeo) {
        var pg = hitboxes.planGeo;
        var rawDist = pg.isRear
          ? (pt.x - pg.xScreen) / pg.pxPerFtX
          : (pg.xScreen - pt.x) / pg.pxPerFtX;
        state.dist = clamp(Math.round(rawDist * 2) / 2, 3, 48);
      } else if (dragMode === 'sectionProj' && hitboxes.sectionGeo) {
        var sg = hitboxes.sectionGeo;
        var sDist = sg.isRear
          ? (pt.x - sg.xScreen) / sg.pxPerFtX
          : (sg.xScreen - pt.x) / sg.pxPerFtX;
        var sH = (sg.yDeck - pt.y) / sg.pxPerFtY;
        state.dist = clamp(Math.round(sDist * 2) / 2, 3, 48);
        state.hProj = clamp(Math.round(sH), 8, 28);
      } else if (dragMode === 'sectionActor' && hitboxes.sectionGeo) {
        var ag = hitboxes.sectionGeo;
        var ax = (ag.xScreen - pt.x) / ag.pxPerFtX;
        state.actorX = clamp(Math.round(ax * 2) / 2, 1, 20);
      } else if (dragMode === 'screenActor' && hitboxes.screenGeo) {
        var scg = hitboxes.screenGeo;
        state.actorPan = clamp((pt.x - scg.sx) / scg.sw, 0.08, 0.92);
      }

      syncInputs();
      render();
    });

    function endDrag() {
      dragMode = null;
      canvasEl.style.cursor = 'default';
    }
    canvasEl.addEventListener('pointerup', endDrag);
    canvasEl.addEventListener('pointercancel', endDrag);
  }

  function wireControls() {
    document.querySelectorAll('.te-wb-tab[data-view]').forEach(function (tab) {
      tab.addEventListener('click', function () {
        state.view = tab.getAttribute('data-view');
        syncInputs();
        render();
      });
    });

    document.getElementById('ptr-venue').addEventListener('change', function (e) {
      applyVenue(e.target.value, false);
      syncInputs();
      render();
    });

    document.getElementById('ptr-mission').addEventListener('change', function (e) {
      var mKey = e.target.value;
      state.mission = mKey;
      var m = MISSIONS[mKey];
      if (m && m.venue) {
        applyVenue(m.venue, true);
      }
      syncInputs();
      render();
    });

    document.querySelectorAll('[data-rig]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.rig = btn.getAttribute('data-rig');
        if (state.rig === 'house' && state.dist < 18) state.dist = Math.min(state.maxDepth, 24);
        if (state.rig === 'rear' && state.dist > state.backstageDepth) state.dist = state.backstageDepth;
        syncInputs();
        render();
      });
    });

    document.querySelectorAll('[data-lens]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setLens(btn.getAttribute('data-lens'));
        syncInputs();
        render();
      });
    });

    var bindings = [
      ['ptr-dist', 'dist', parseFloat],
      ['ptr-ratio', 'ratio', parseFloat],
      ['ptr-screen-w', 'screenW', parseInt],
      ['ptr-aspect', 'aspect', String],
      ['ptr-hproj', 'hProj', parseInt],
      ['ptr-actor-x', 'actorX', parseFloat],
      ['ptr-hactor', 'hActor', parseFloat],
      ['ptr-lumens', 'lumens', parseInt],
      ['ptr-wash', 'wash', parseInt]
    ];
    bindings.forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (!el) return;
      var evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, function () {
        state[pair[1]] = pair[2](el.value);
        render();
      });
    });

    document.getElementById('ptr-snap-btn').addEventListener('click', snapExactFit);

    var sceneBtn = document.getElementById('ptr-scene-btn');
    sceneBtn.addEventListener('click', function () {
      state.sceneIndex = (state.sceneIndex + 1) % SCENES.length;
      sceneBtn.textContent = 'Scene: ' + SCENES[state.sceneIndex];
      if (state.view !== 'screen') state.view = 'screen';
      syncInputs();
      render();
    });

    document.getElementById('ptr-copy-spec').addEventListener('click', function () {
      var m = computeOptics(state);
      var spec = [
        'PROJECTION RIG SPEC — ' + VENUES[state.venue].name,
        'Rigging: ' + state.rig.toUpperCase() + ' | Lens: ' + LENSES[state.lens].name + ' (' + state.ratio.toFixed(2) + ':1)',
        'Throw Distance: ' + state.dist.toFixed(1) + ' ft (Limit: ' + m.depthLimit + ' ft)',
        'Screen Target: ' + state.screenW + ' × ' + m.targetH.toFixed(1) + ' ft (' + state.aspect + ')',
        'Projected Image: ' + m.imageW.toFixed(1) + ' × ' + m.imageH.toFixed(1) + ' ft',
        'Pipe Height: ' + state.hProj + ' ft | Shadow Spike Line: ' + (state.rig === 'rear' ? '0.0 ft (Rear RP)' : m.spikeFt.toFixed(1) + ' ft DS'),
        'Output: ' + state.lumens.toLocaleString() + ' lm | Brightness: ' + Math.round(m.ftL) + ' ft-L | Contrast: ' + Math.round(m.contrast) + ':1'
      ].join('\n');

      var toast = document.getElementById('ptr-spec-toast');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(spec).then(function () {
          toast.textContent = 'Spec copied!';
          setTimeout(function () { toast.textContent = ''; }, 2400);
        }).catch(function () {
          toast.textContent = 'Spec ready in console.';
        });
      } else {
        toast.textContent = 'Spec logged.';
      }
    });
  }

  function wirePractice() {
    var scoreEl = document.getElementById('ptr-quiz-score');
    function updateScore() {
      var total = document.querySelectorAll('[data-quiz-check]').length;
      var solved = Object.keys(quizSolved).filter(function (k) { return quizSolved[k]; }).length;
      if (scoreEl) scoreEl.textContent = solved + ' / ' + total + ' solved';
    }

    function checkQuestion(btn) {
      var n = btn.getAttribute('data-quiz-check');
      var type = btn.getAttribute('data-type');
      var expected = btn.getAttribute('data-answer');
      var tol = parseFloat(btn.getAttribute('data-tol') || '0.2');
      var input = document.getElementById('ptrans-' + n);
      var fb = document.getElementById('ptrfb-' + n);
      var hint = document.getElementById('ptrhint-' + n);
      var card = btn.closest('.ptr-problem');

      if (type === 'text') {
        if (!input.value) {
          fb.textContent = 'Pick an answer first.';
          fb.className = 'ptr-feedback err';
          return;
        }
        if (input.value === expected) {
          fb.textContent = '✓ Correct!';
          fb.className = 'ptr-feedback ok';
          hint.style.display = 'none';
          quizSolved[n] = true;
          if (card) card.classList.add('is-solved');
        } else {
          fb.textContent = '✗ Not quite — check the hint below.';
          fb.className = 'ptr-feedback err';
          hint.style.display = 'block';
          quizSolved[n] = false;
          if (card) card.classList.remove('is-solved');
        }
      } else {
        var val = parseFloat(input.value);
        if (isNaN(val)) {
          fb.textContent = 'Enter a number first.';
          fb.className = 'ptr-feedback err';
          return;
        }
        if (Math.abs(val - parseFloat(expected)) <= tol) {
          fb.textContent = '✓ Correct!';
          fb.className = 'ptr-feedback ok';
          hint.style.display = 'none';
          quizSolved[n] = true;
          if (card) card.classList.add('is-solved');
        } else {
          fb.textContent = '✗ Not quite — check the hint below.';
          fb.className = 'ptr-feedback err';
          hint.style.display = 'block';
          quizSolved[n] = false;
          if (card) card.classList.remove('is-solved');
        }
      }
      updateScore();
    }

    document.querySelectorAll('[data-quiz-check]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        checkQuestion(btn);
      });
      var n = btn.getAttribute('data-quiz-check');
      var input = document.getElementById('ptrans-' + n);
      if (input && input.tagName === 'INPUT') {
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') checkQuestion(btn);
        });
      }
    });

    var resetBtn = document.getElementById('ptr-quiz-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        quizSolved = {};
        document.querySelectorAll('.ptr-problem').forEach(function (card) {
          card.classList.remove('is-solved');
        });
        document.querySelectorAll('.ptr-ans-input').forEach(function (el) {
          el.value = '';
        });
        document.querySelectorAll('.ptr-feedback').forEach(function (el) {
          el.textContent = '';
          el.className = 'ptr-feedback';
        });
        document.querySelectorAll('.ptr-hint').forEach(function (el) {
          el.style.display = 'none';
        });
        updateScore();
      });
    }

    updateScore();
  }

  document.addEventListener('DOMContentLoaded', function () {
    canvasEl = document.getElementById('ptr-canvas');
    if (canvasEl && window.SimKit && window.SimKit.canvas2d) {
      kitCanvas = window.SimKit.canvas2d(canvasEl, {
        onResize: function () {
          render();
        }
      });
    } else if (canvasEl) {
      var ctx = canvasEl.getContext('2d');
      kitCanvas = {
        ctx: ctx,
        get width() { return canvasEl.clientWidth || 720; },
        get height() { return canvasEl.clientHeight || 318; }
      };
    }

    applyVenue('standard', false);
    syncInputs();
    wireControls();
    wireCanvasDrag();
    wirePractice();
    render();
  });
})();
