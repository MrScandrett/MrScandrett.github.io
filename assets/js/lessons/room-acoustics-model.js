/**
 * Room Acoustics, 3D Modal, Image-Source & Octave Sabine/Eyring Physics Model.
 * Pure UMD module with zero DOM dependencies so both browser UI and Node tests share exact math.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RoomAcousticsModel = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SPEED_OF_SOUND = 343;
  var OCTAVE_BANDS = [125, 250, 500, 1000, 2000, 4000];
  var AIR_ABSORPTION = [0, 0, 0, 0.0005, 0.0018, 0.0055];

  var BAND_WEIGHTS = {
    base:     [1.05, 0.98, 1.0, 1.02, 1.08, 1.18],
    panels:   [0.32, 0.68, 1.0, 1.12, 1.15, 1.12],
    curtains: [0.22, 0.58, 1.0, 1.18, 1.24, 1.26],
    baffles:  [0.72, 0.92, 1.0, 1.04, 1.00, 0.92],
    audience: [0.55, 0.78, 1.0, 1.12, 1.16, 1.10]
  };

  // Presets: [length, width, height, panels, curtains, baffles, audience]
  var PRESETS = {
    classroom: [10, 8, 3, 25, 15, 20, 60],
    theatre:   [22, 16, 9, 45, 65, 50, 75],
    gym:       [34, 24, 11, 5, 0, 0, 0],
    studio:    [7, 5, 3, 75, 35, 55, 15],
    bedroom:   [4.2, 4.0, 2.6, 10, 15, 0, 10],
    hall:      [36, 22, 16, 25, 15, 45, 85]
  };

  function clamp(val, lo, hi) {
    return Math.max(lo, Math.min(hi, val));
  }

  function evaluateRoomRatio(l, w, h) {
    var dims = [l, w, h].slice().sort(function (a, b) { return a - b; });
    var hMin = Math.max(0.5, dims[0]);
    var rMid = dims[1] / hMin;
    var rMax = dims[2] / hMin;
    var lwRatio = Math.max(l, w) / Math.max(0.5, Math.min(l, w));

    var nearSquare = lwRatio < 1.08;
    var nearCube = rMax < 1.18;
    var intMultiple =
      Math.abs(rMid - Math.round(rMid)) < 0.06 && Math.round(rMid) >= 2 ||
      Math.abs(rMax - Math.round(rMax)) < 0.06 && Math.round(rMax) >= 2 ||
      Math.abs(lwRatio - Math.round(lwRatio)) < 0.06 && Math.round(lwRatio) >= 2;

    var status = (nearSquare || nearCube || intMultiple) ? 'clustered' : 'balanced';
    var reason = nearCube ? 'Near-cubic dimensions'
      : nearSquare ? 'Near-square footprint'
      : intMultiple ? 'Integer dimension multiple'
      : 'Even modal spread';

    return {
      status: status,
      label: status === 'clustered' ? 'Stacked modes' : 'Even modal spread',
      reason: reason,
      ratios: [1, Number(rMid.toFixed(2)), Number(rMax.toFixed(2))],
      text: '1 : ' + rMid.toFixed(2) + ' : ' + rMax.toFixed(2)
    };
  }

  function computeRoomMetrics(params) {
    params = params || {};
    var l = clamp(Number(params.l) || 10, 2, 60);
    var w = clamp(Number(params.w) || 8, 2, 50);
    var h = clamp(Number(params.h) || 3, 2, 30);
    var panels = clamp(Number(params.panels) || 0, 0, 100);
    var curtains = clamp(Number(params.curtains) || 0, 0, 100);
    var baffles = clamp(Number(params.baffles) || 0, 0, 100);
    var aud = clamp(Number(params.aud) || 0, 0, 100);
    var sx = clamp(params.sx == null ? 0.22 : Number(params.sx), 0.02, 0.98);
    var sy = clamp(params.sy == null ? 0.34 : Number(params.sy), 0.02, 0.98);
    var lx = clamp(params.lx == null ? 0.72 : Number(params.lx), 0.02, 0.98);
    var ly = clamp(params.ly == null ? 0.68 : Number(params.ly), 0.02, 0.98);

    var V = l * w * h;
    var S = 2 * (l * w + l * h + w * h);
    var base = 0.055 * S;
    var aPanels = (panels / 100) * (0.28 * S);
    var aCurtains = (curtains / 100) * (0.22 * S);
    var aBaffles = (baffles / 100) * (0.20 * S);
    var aPeople = (aud / 100) * Math.min(420, l * w * 1.1) * 0.48;
    var A = Math.max(1, base + aPanels + aCurtains + aBaffles + aPeople);
    var rt = 0.161 * V / A;
    var soft = panels * 0.4 + curtains * 0.32 + baffles * 0.28;
    var cost = Math.round(panels * 45 + curtains * 35 + baffles * 50 + aud * 5);

    var alphaBar = clamp(A / S, 0.01, 0.95);
    var rtEyring = -0.161 * V / (S * Math.log(1 - alphaBar));

    var octaveRt60 = OCTAVE_BANDS.map(function (hz, idx) {
      var aBand = Math.max(
        0.5,
        base * BAND_WEIGHTS.base[idx] +
        aPanels * BAND_WEIGHTS.panels[idx] +
        aCurtains * BAND_WEIGHTS.curtains[idx] +
        aBaffles * BAND_WEIGHTS.baffles[idx] +
        aPeople * BAND_WEIGHTS.audience[idx] +
        4 * AIR_ABSORPTION[idx] * V
      );
      return { hz: hz, rt: 0.161 * V / aBand, A: aBand };
    });

    var bassRt = (octaveRt60[0].rt + octaveRt60[1].rt) * 0.5;
    var midRt = (octaveRt60[2].rt + octaveRt60[3].rt) * 0.5;
    var trebleRt = (octaveRt60[4].rt + octaveRt60[5].rt) * 0.5;
    var bassRatio = midRt > 0 ? bassRt / midRt : 1;

    var schroederHz = 2000 * Math.sqrt(rt / V);
    var criticalDistance = 0.057 * Math.sqrt(V / rt);

    var earHeight = Math.min(1.2, h * 0.45);
    var earFrac = earHeight / h;
    var sourcePt = { x: sx * l, y: sy * w, z: earHeight };
    var listenerPt = { x: lx * l, y: ly * w, z: earHeight };
    var directDist = Math.max(0.25, Math.hypot(listenerPt.x - sourcePt.x, listenerPt.y - sourcePt.y));
    var directMs = (directDist / SPEED_OF_SOUND) * 1000;
    var drDb = 20 * Math.log10(Math.max(0.05, criticalDistance) / directDist);

    var wallAlpha = clamp(0.06 + (panels / 100) * 0.52 + (curtains / 100) * 0.34, 0.05, 0.92);
    var ceilingAlpha = clamp(0.06 + (baffles / 100) * 0.58 + (panels / 100) * 0.18, 0.05, 0.92);
    var floorAlpha = clamp(0.08 + (aud / 100) * 0.42, 0.06, 0.85);

    var mirrorSpecs = [
      { id: 'left',    label: 'Left wall',    img: [-sourcePt.x, sourcePt.y, sourcePt.z],        alpha: wallAlpha },
      { id: 'right',   label: 'Right wall',   img: [2 * l - sourcePt.x, sourcePt.y, sourcePt.z], alpha: wallAlpha },
      { id: 'front',   label: 'Front wall',   img: [sourcePt.x, -sourcePt.y, sourcePt.z],        alpha: wallAlpha },
      { id: 'back',    label: 'Back wall',    img: [sourcePt.x, 2 * w - sourcePt.y, sourcePt.z], alpha: wallAlpha },
      { id: 'floor',   label: 'Floor',        img: [sourcePt.x, sourcePt.y, -sourcePt.z],        alpha: floorAlpha },
      { id: 'ceiling', label: 'Ceiling',      img: [sourcePt.x, sourcePt.y, 2 * h - sourcePt.z], alpha: ceilingAlpha }
    ];

    var reflections = mirrorSpecs.map(function (spec) {
      var ix = spec.img[0], iy = spec.img[1], iz = spec.img[2];
      var dist = Math.hypot(listenerPt.x - ix, listenerPt.y - iy, listenerPt.z - iz);
      var delayMs = Math.max(0, ((dist - directDist) / SPEED_OF_SOUND) * 1000);
      var gain = (directDist / Math.max(0.25, dist)) * Math.sqrt(1 - spec.alpha);

      // Compute normalized bounce coordinate on the boundary plane
      var bx = 0.5, by = 0.5, bz = earFrac;
      if (spec.id === 'left') {
        var tL = sourcePt.x / Math.max(0.001, sourcePt.x + listenerPt.x);
        bx = 0; by = clamp((sourcePt.y + (listenerPt.y - sourcePt.y) * tL) / w, 0, 1); bz = earFrac;
      } else if (spec.id === 'right') {
        var tR = (l - sourcePt.x) / Math.max(0.001, (l - sourcePt.x) + (l - listenerPt.x));
        bx = 1; by = clamp((sourcePt.y + (listenerPt.y - sourcePt.y) * tR) / w, 0, 1); bz = earFrac;
      } else if (spec.id === 'front') {
        var tF = sourcePt.y / Math.max(0.001, sourcePt.y + listenerPt.y);
        bx = clamp((sourcePt.x + (listenerPt.x - sourcePt.x) * tF) / l, 0, 1); by = 0; bz = earFrac;
      } else if (spec.id === 'back') {
        var tB = (w - sourcePt.y) / Math.max(0.001, (w - sourcePt.y) + (w - listenerPt.y));
        bx = clamp((sourcePt.x + (listenerPt.x - sourcePt.x) * tB) / l, 0, 1); by = 1; bz = earFrac;
      } else if (spec.id === 'floor') {
        bx = (sx + lx) * 0.5; by = (sy + ly) * 0.5; bz = 0;
      } else if (spec.id === 'ceiling') {
        bx = (sx + lx) * 0.5; by = (sy + ly) * 0.5; bz = 1;
      }

      var dxBounce = bx * l - listenerPt.x;
      var dyBounce = by * w - listenerPt.y;
      var pan = clamp(dxBounce / Math.max(1, Math.hypot(dxBounce, dyBounce)), -1, 1);
      var isEcho = delayMs > 50 && gain > 0.22;

      return {
        id: spec.id,
        label: spec.label,
        dist: dist,
        delayMs: delayMs,
        gain: gain,
        alpha: spec.alpha,
        pan: pan,
        isEcho: isEcho,
        bounce: { u: bx, v: by, z: bz }
      };
    });

    reflections.sort(function (a, b) { return a.delayMs - b.delayMs; });

    var itdgMs = reflections.length ? reflections[0].delayMs : 0;
    var ceilingRefl = reflections.find(function (r) { return r.id === 'ceiling'; });
    var ceilingDelayMs = ceilingRefl ? ceilingRefl.delayMs : 0;
    var slapEchoRisk = reflections.some(function (r) { return r.delayMs > 50 && r.gain > 0.25; });

    // Speech Clarity C50 (dB): early energy (0..50 ms) vs late energy (>50 ms)
    var revTotal = Math.pow(directDist / Math.max(0.05, criticalDistance), 2);
    var lateFraction = Math.exp(-0.6907755 / Math.max(0.08, rt)); // exp(-13.8155 * 0.05 / rt) = exp(-0.6908 / rt)
    var earlyEnergy = 1.0 + revTotal * (1 - lateFraction);
    var lateEnergy = Math.max(1e-4, revTotal * lateFraction);
    for (var ri = 0; ri < reflections.length; ri++) {
      var ref = reflections[ri];
      var eRef = ref.gain * ref.gain * 0.28;
      if (ref.delayMs <= 50) earlyEnergy += eRef;
      else lateEnergy += eRef;
    }
    var c50Db = clamp(10 * Math.log10(earlyEnergy / lateEnergy), -12, 24);

    return {
      l: l, w: w, h: h,
      panels: panels, curtains: curtains, baffles: baffles, aud: aud,
      sx: sx, sy: sy, lx: lx, ly: ly,
      soft: soft, V: V, S: S, A: A,
      alphaBar: alphaBar,
      rt: rt, rtEyring: rtEyring,
      cost: cost,
      octaveRt60: octaveRt60,
      bassRt: bassRt,
      midRt: midRt,
      trebleRt: trebleRt,
      bassRatio: bassRatio,
      schroederHz: schroederHz,
      criticalDistance: criticalDistance,
      earHeight: earHeight,
      earFrac: earFrac,
      sourcePt: sourcePt,
      listenerPt: listenerPt,
      directDist: directDist,
      directMs: directMs,
      drDb: drDb,
      reflections: reflections,
      itdgMs: itdgMs,
      ceilingDelayMs: ceilingDelayMs,
      slapEchoRisk: slapEchoRisk,
      c50Db: c50Db,
      roomRatio: evaluateRoomRatio(l, w, h)
    };
  }

  function listModes(m, minHz, maxHz, filter) {
    minHz = minHz == null ? 20 : minHz;
    maxHz = maxHz == null ? 300 : maxHz;
    filter = filter || 'all';
    var maxNx = Math.min(24, Math.ceil((maxHz * 2 * m.l) / SPEED_OF_SOUND) + 1);
    var maxNy = Math.min(24, Math.ceil((maxHz * 2 * m.w) / SPEED_OF_SOUND) + 1);
    var maxNz = Math.min(18, Math.ceil((maxHz * 2 * m.h) / SPEED_OF_SOUND) + 1);
    var modes = [];

    for (var nx = 0; nx <= maxNx; nx++) {
      for (var ny = 0; ny <= maxNy; ny++) {
        for (var nz = 0; nz <= maxNz; nz++) {
          var nonZero = (nx > 0 ? 1 : 0) + (ny > 0 ? 1 : 0) + (nz > 0 ? 1 : 0);
          if (nonZero === 0) continue;
          if (filter === 'axial' && nonZero !== 1) continue;
          var freq = (SPEED_OF_SOUND / 2) * Math.sqrt(
            (nx / m.l) * (nx / m.l) +
            (ny / m.w) * (ny / m.w) +
            (nz / m.h) * (nz / m.h)
          );
          if (freq < minHz * 0.75 || freq > maxHz * 1.15) continue;
          var kind = nonZero === 1 ? 'axial' : nonZero === 2 ? 'tangential' : 'oblique';
          var weight = nonZero === 1 ? 1.0 : nonZero === 2 ? 0.707 : 0.5;
          modes.push({ nx: nx, ny: ny, nz: nz, frequency: freq, kind: kind, weight: weight });
        }
      }
    }

    modes.sort(function (a, b) { return a.frequency - b.frequency; });
    return modes;
  }

  function nearestMode(m, targetHz, opts) {
    opts = opts || {};
    var filter = opts.filter || 'all';
    var modes = opts.modes || listModes(m, 15, 340, filter);
    var best = null;
    var bestDiff = Infinity;
    for (var i = 0; i < modes.length; i++) {
      if (filter === 'axial' && modes[i].kind !== 'axial') continue;
      var diff = Math.abs(modes[i].frequency - targetHz);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = modes[i];
      }
    }
    if (!best) {
      var f100 = (SPEED_OF_SOUND / 2) / m.l;
      best = { nx: 1, ny: 0, nz: 0, frequency: f100, kind: 'axial', weight: 1.0 };
      bestDiff = Math.abs(f100 - targetHz);
    }
    return {
      nx: best.nx,
      ny: best.ny,
      nz: best.nz,
      frequency: best.frequency,
      kind: best.kind,
      weight: best.weight,
      difference: bestDiff
    };
  }

  function pressure3D(mode, xf, yf, zf) {
    var z = zf == null ? 0.4 : zf;
    return Math.cos(mode.nx * Math.PI * xf) *
           Math.cos(mode.ny * Math.PI * yf) *
           Math.cos((mode.nz || 0) * Math.PI * z);
  }

  function resonanceGain(m, mode, targetHz) {
    var Q = Math.max(3, 18 - (m.soft / 100) * 13);
    var fm = mode.frequency || 1;
    var ratio = targetHz / fm;
    var denom = Math.sqrt(Math.pow(1 - ratio * ratio, 2) + Math.pow(ratio / Q, 2));
    return Math.min(1, Math.max(0.16, (1 / Math.max(0.05, denom)) / Q));
  }

  function modalResponseCurve(m, pos, minHz, maxHz, bins, opts) {
    minHz = minHz == null ? 20 : minHz;
    maxHz = maxHz == null ? 300 : maxHz;
    bins = bins || 140;
    opts = opts || {};
    var filter = opts.filter || 'all';
    var modes = listModes(m, minHz, maxHz, filter);
    var sx = pos.sx, sy = pos.sy, lx = pos.lx, ly = pos.ly;
    var sz = m.earFrac != null ? m.earFrac : 0.4;
    var lz = sz;
    var Q = Math.max(3.5, 18 - (m.soft / 100) * 12);

    var freqs = [];
    var db = [];
    for (var b = 0; b < bins; b++) {
      var f = minHz + ((maxHz - minHz) * b) / (bins - 1);
      freqs.push(f);
      var sumSq = 0.08; // smooth baseline floor
      for (var i = 0; i < modes.length; i++) {
        var md = modes[i];
        var ratio = f / md.frequency;
        if (ratio < 0.55 || ratio > 1.65) continue;
        var pS = Math.cos(md.nx * Math.PI * sx) * Math.cos(md.ny * Math.PI * sy) * Math.cos(md.nz * Math.PI * sz);
        var pL = Math.cos(md.nx * Math.PI * lx) * Math.cos(md.ny * Math.PI * ly) * Math.cos(md.nz * Math.PI * lz);
        var denom = Math.sqrt(Math.pow(1 - ratio * ratio, 2) + Math.pow(ratio / Q, 2));
        var hMag = (md.weight * Math.abs(pS * pL)) / Math.max(0.04, denom * 0.28);
        sumSq += hMag * hMag;
      }
      var valDb = clamp(10 * Math.log10(sumSq), -18, 18);
      db.push(valDb);
    }

    return {
      freqs: freqs,
      db: db,
      modes: modes.filter(function (md) { return md.frequency >= minHz && md.frequency <= maxHz; })
    };
  }

  function findNodePoint(mode, currentPos) {
    currentPos = currentPos || { lx: 0.5, ly: 0.5 };
    if (mode.nx > 0) {
      var bestX = 0.5 / mode.nx;
      var bestDistX = Infinity;
      for (var kx = 0; kx < mode.nx; kx++) {
        var candX = (kx + 0.5) / mode.nx;
        var dX = Math.abs(candX - currentPos.lx);
        if (dX < bestDistX) {
          bestDistX = dX;
          bestX = candX;
        }
      }
      return { lx: clamp(bestX, 0.05, 0.95), ly: clamp(currentPos.ly, 0.05, 0.95) };
    }
    if (mode.ny > 0) {
      var bestY = 0.5 / mode.ny;
      var bestDistY = Infinity;
      for (var ky = 0; ky < mode.ny; ky++) {
        var candY = (ky + 0.5) / mode.ny;
        var dY = Math.abs(candY - currentPos.ly);
        if (dY < bestDistY) {
          bestDistY = dY;
          bestY = candY;
        }
      }
      return { lx: clamp(currentPos.lx, 0.05, 0.95), ly: clamp(bestY, 0.05, 0.95) };
    }
    // Pure vertical mode (nx=0, ny=0, nz>0): horizontal position doesn't alter vertical null
    return { lx: 0.5, ly: 0.5, verticalOnly: true };
  }

  function evaluateGymChallenge(m) {
    var gymSize = m.l >= 32 && m.w >= 22 && m.h >= 10;
    var rtOk = m.rt <= 1.2;
    var costOk = m.cost <= 8000;
    var pass = gymSize && rtOk && costOk;

    // Sabins added per $1,000 spent for each treatment at gym scale
    var S = m.S;
    var audCap = Math.min(420, m.l * m.w * 1.1) * 0.48;
    var sabinsPer1k = {
      audience: Math.round((audCap / 500) * 1000),
      curtains: Math.round(((0.22 * S) / 3500) * 1000),
      panels:   Math.round(((0.28 * S) / 4500) * 1000),
      baffles:  Math.round(((0.20 * S) / 5000) * 1000)
    };

    return {
      pass: pass,
      gymSize: gymSize,
      rtOk: rtOk,
      costOk: costOk,
      sabinsPer1k: sabinsPer1k
    };
  }

  return {
    SPEED_OF_SOUND: SPEED_OF_SOUND,
    OCTAVE_BANDS: OCTAVE_BANDS,
    PRESETS: PRESETS,
    evaluateRoomRatio: evaluateRoomRatio,
    computeRoomMetrics: computeRoomMetrics,
    listModes: listModes,
    nearestMode: nearestMode,
    pressure3D: pressure3D,
    resonanceGain: resonanceGain,
    modalResponseCurve: modalResponseCurve,
    findNodePoint: findNodePoint,
    evaluateGymChallenge: evaluateGymChallenge
  };
});
