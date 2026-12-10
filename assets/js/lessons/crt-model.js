/* CRTModel: DOM-free physics & signal helpers for the Cathode Ray Tube lesson
 * (relativistic electron kinematics, RK4 crossed-field beam trajectory,
 *  J.J. Thomson e/m measurement, oscilloscope / Lissajous / raster helpers).
 * Tests: node --test tests/crt-model.test.mjs
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CRTModel = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var E_CHARGE = 1.602176634e-19;      // C
  var E_MASS = 9.1093837015e-31;       // kg
  var PROTON_MASS = 1.67262192369e-27; // kg
  var C_LIGHT = 2.99792458e8;          // m/s
  var E_OVER_M = E_CHARGE / E_MASS;    // ~1.75882e11 C/kg

  var DEFAULT_GEOM = {
    L: 0.05,            // deflection plate length (m)
    d: 0.02,            // plate separation (m)
    D: 0.14,            // drift length from plate exit to screen (m)
    screenRadius: 0.045 // screen half-height (m)
  };

  /**
   * Compute classical and relativistic speed for a particle accelerated through Va volts.
   */
  function electronSpeed(Va, opts) {
    opts = opts || {};
    var mass = opts.mass != null ? opts.mass : E_MASS;
    var charge = opts.charge != null ? Math.abs(opts.charge) : E_CHARGE;
    var voltage = Math.max(0, Number(Va) || 0);
    var keJoules = charge * voltage;
    var keKeV = keJoules / (E_CHARGE * 1000);
    var vClassical = Math.sqrt((2 * keJoules) / mass);
    var gamma = 1 + keJoules / (mass * C_LIGHT * C_LIGHT);
    var beta = Math.sqrt(Math.max(0, 1 - 1 / (gamma * gamma)));
    var vRel = beta * C_LIGHT;
    return {
      Va: voltage,
      keJoules: keJoules,
      keKeV: keKeV,
      vClassical: vClassical,
      vRel: vRel,
      gamma: gamma,
      beta: beta,
      isRelativistic: beta >= 0.1
    };
  }

  /**
   * Trace a charged particle beam through crossed E (between plates) and B fields using RK4.
   * Physics coordinates: +x rightward along tube axis, +y upward, +z out of page.
   * Positive Vdef => top plate (+), bottom plate (-), Ey = -Vdef/d => electron pushed UP (+y).
   * Positive B_mT => B into page (Bz = -B) => electron pushed DOWN (-y).
   */
  function traceBeam(params) {
    params = params || {};
    var Va = Math.max(50, Number(params.Va != null ? params.Va : 5000));
    var Vdef = Number(params.Vdef != null ? params.Vdef : 0);
    var B_mT = Number(params.B_mT != null ? params.B_mT : 0);
    var L = params.L != null ? params.L : DEFAULT_GEOM.L;
    var d = params.d != null ? params.d : DEFAULT_GEOM.d;
    var D = params.D != null ? params.D : DEFAULT_GEOM.D;
    var screenRadius = params.screenRadius != null ? params.screenRadius : DEFAULT_GEOM.screenRadius;
    var mass = params.mass != null ? params.mass : E_MASS;
    var charge = params.charge != null ? params.charge : -E_CHARGE;
    var relativistic = params.relativistic !== false;
    var steps = Math.max(16, Math.floor(params.steps || 80));

    var speed = electronSpeed(Va, { mass: mass, charge: charge });
    var v0 = relativistic ? speed.vRel : speed.vClassical;
    var mEff = relativistic ? speed.gamma * mass : mass;
    var qOverM = charge / mEff;

    var E = Vdef / d;         // V/m (magnitude with sign of Vdef)
    var Ey = -E;              // positive Vdef => top (+), bottom (-), E points downward
    var B = B_mT * 1e-3;      // Tesla (positive => into page, Bz = -B)

    var Fe = charge * Ey;
    var Fb = charge * v0 * B;
    var Fnet = Fe + Fb;

    var yPlateAnalytic = (-Math.sign(charge || -1)) * (E * L * L) / (4 * Va);
    var yScreenAnalytic = (-Math.sign(charge || -1)) * ((E * L) / (2 * Va)) * (L / 2 + D);
    var cyclotronRadius = Math.abs(B) > 1e-12 ? (mEff * v0) / (Math.abs(charge) * Math.abs(B)) : Infinity;
    var velocitySelectorSpeed = Math.abs(B) > 1e-12 ? E / B : null;

    var halfGap = d / 2;
    var x = 0;
    var y = 0;
    var vx = v0;
    var vy = 0;
    var dt = (L / v0) / steps;
    var points = [{ x: 0, y: 0 }];
    var hitType = 'screen';
    var hitX = L + D;
    var hitY = 0;
    var yAtPlateExit = 0;

    function accel(tvx, tvy) {
      // ax = (q/m) * (vy * Bz) = -(q/m) * vy * B
      // ay = (q/m) * (Ey - vx * Bz) = (q/m) * (Ey + vx * B)
      return {
        ax: -qOverM * tvy * B,
        ay: qOverM * (Ey + tvx * B)
      };
    }

    var stepCount = 0;
    var maxSteps = steps * 4;
    var exitedPlates = false;

    while (x < L && stepCount < maxSteps) {
      stepCount++;
      var k1a = accel(vx, vy);
      var k1x = vx;
      var k1y = vy;

      var vx2 = vx + 0.5 * dt * k1a.ax;
      var vy2 = vy + 0.5 * dt * k1a.ay;
      var k2a = accel(vx2, vy2);

      var vx3 = vx + 0.5 * dt * k2a.ax;
      var vy3 = vy + 0.5 * dt * k2a.ay;
      var k3a = accel(vx3, vy3);

      var vx4 = vx + dt * k3a.ax;
      var vy4 = vy + dt * k3a.ay;
      var k4a = accel(vx4, vy4);

      var nx = x + (dt / 6) * (k1x + 2 * vx2 + 2 * vx3 + vx4);
      var ny = y + (dt / 6) * (k1y + 2 * vy2 + 2 * vy3 + vy4);
      var nvx = vx + (dt / 6) * (k1a.ax + 2 * k2a.ax + 2 * k3a.ax + k4a.ax);
      var nvy = vy + (dt / 6) * (k1a.ay + 2 * k2a.ay + 2 * k3a.ay + k4a.ay);

      // Check plate collision first
      if (Math.abs(ny) >= halfGap) {
        var bound = ny > 0 ? halfGap : -halfGap;
        var pFrac = Math.abs(ny - y) > 1e-12 ? (bound - y) / (ny - y) : 1;
        pFrac = Math.max(0, Math.min(1, pFrac));
        hitX = x + pFrac * (nx - x);
        hitY = bound;
        hitType = ny > 0 ? 'top-plate' : 'bottom-plate';
        points.push({ x: hitX, y: hitY });
        yAtPlateExit = hitY;
        break;
      }

      // Turned back inside magnetic field
      if (nvx <= 0 || nx < x) {
        hitType = ny >= 0 ? 'top-plate' : 'bottom-plate';
        hitX = Math.max(0, x);
        hitY = ny >= 0 ? halfGap : -halfGap;
        points.push({ x: hitX, y: hitY });
        yAtPlateExit = hitY;
        break;
      }

      if (nx >= L) {
        var lFrac = (L - x) / (nx - x);
        x = L;
        y = y + lFrac * (ny - y);
        vx = vx + lFrac * (nvx - vx);
        vy = vy + lFrac * (nvy - vy);
        points.push({ x: x, y: y });
        yAtPlateExit = y;
        exitedPlates = true;
        break;
      }

      x = nx;
      y = ny;
      vx = nvx;
      vy = nvy;
      points.push({ x: x, y: y });
    }

    if (hitType === 'screen' && !exitedPlates) {
      yAtPlateExit = y;
      exitedPlates = true;
    }

    var yScreen = hitY;
    var exitAngleRad = Math.atan2(vy, vx);

    if (hitType === 'screen' && exitedPlates) {
      var slope = vy / Math.max(1e-6, vx);
      var yAtEnd = y + slope * D;
      var wallStart = halfGap + 0.004;
      if (Math.abs(yAtEnd) <= screenRadius) {
        hitX = L + D;
        hitY = yAtEnd;
        yScreen = yAtEnd;
        points.push({ x: hitX, y: hitY });
      } else {
        // Intersect with flared glass wall between (L, ±wallStart) and (L+D, ±screenRadius)
        var signWall = yAtEnd > 0 ? 1 : -1;
        var wallSlope = signWall * ((screenRadius - wallStart) / D);
        var denom = slope - wallSlope;
        var dx = Math.abs(denom) > 1e-9 ? (signWall * wallStart - y) / denom : D;
        dx = Math.max(0, Math.min(D, dx));
        hitX = L + dx;
        hitY = y + slope * dx;
        yScreen = yAtEnd;
        hitType = yAtEnd > 0 ? 'top-wall' : 'bottom-wall';
        points.push({ x: hitX, y: hitY });
      }
    }

    var balanced =
      Math.abs(E) > 100 &&
      Math.abs(B) > 1e-5 &&
      hitType === 'screen' &&
      Math.abs(yScreen) < 0.0012;

    return {
      Va: Va,
      Vdef: Vdef,
      B_mT: B_mT,
      E: E,
      B: B,
      Fe: Fe,
      Fb: Fb,
      Fnet: Fnet,
      speed: speed,
      v0: v0,
      mEff: mEff,
      points: points,
      hitType: hitType,
      hitX: hitX,
      hitY: hitY,
      yPlate: yAtPlateExit,
      yScreen: yScreen,
      exitAngleDeg: (exitAngleRad * 180) / Math.PI,
      yPlateAnalytic: yPlateAnalytic,
      yScreenAnalytic: yScreenAnalytic,
      cyclotronRadius: cyclotronRadius,
      velocitySelectorSpeed: velocitySelectorSpeed,
      balanced: balanced,
      geom: { L: L, d: d, D: D, screenRadius: screenRadius }
    };
  }

  /**
   * Compute e/m from J.J. Thomson's two-step crossed-field method.
   * Step 1: Balance E and B so v = |E / B|.
   * Step 2: Turn off B and measure electric-only deflection yE at screen.
   * Since yE = (q/m) * (E * L / v^2) * (L/2 + D), we recover q/m.
   */
  function thomsonEstimate(params) {
    params = params || {};
    var E = Math.abs(Number(params.E) || 0);
    var B = Math.abs(Number(params.B) || 0);
    var yE = Math.abs(Number(params.yE) || 0);
    var L = params.L != null ? params.L : DEFAULT_GEOM.L;
    var D = params.D != null ? params.D : DEFAULT_GEOM.D;
    var accepted = params.accepted != null ? params.accepted : E_OVER_M;

    if (B <= 1e-12 || E <= 0) {
      return { v: 0, eOverM: 0, accepted: accepted, percentError: -100 };
    }

    var v = E / B;
    var eOverM = (yE * v * v) / (E * L * (L / 2 + D));
    var percentError = ((eOverM - accepted) / accepted) * 100;
    return {
      v: v,
      eOverM: eOverM,
      accepted: accepted,
      percentError: percentError
    };
  }

  /**
   * Sample normalized waveform value in [-1, 1] at phase (radians).
   */
  function sampleWave(type, phase) {
    var TAU = Math.PI * 2;
    var p = ((phase % TAU) + TAU) % TAU;
    switch (type) {
      case 'square':
        return Math.sin(p) >= 0 ? 1 : -1;
      case 'triangle':
        return (2 / Math.PI) * Math.asin(Math.sin(p));
      case 'chord':
        return 0.65 * Math.sin(p) + 0.35 * Math.sin(3 * p);
      case 'sine':
      default:
        return Math.sin(p);
    }
  }

  /**
   * Sample normalized Lissajous figure coordinates in [-1, 1].
   */
  function lissajousPoint(t, fx, fy, phaseRad) {
    return {
      x: Math.sin((fx || 1) * t + (phaseRad || 0)),
      y: Math.sin((fy || 1) * t)
    };
  }

  /**
   * Sample a retro CRT television test pattern at normalized (u, v) in [0, 1]^2.
   * Returns { r, g, b } each in [0, 1].
   */
  function rasterSample(u, v, pattern) {
    var cu = Math.max(0, Math.min(1, u));
    var cv = Math.max(0, Math.min(1, v));

    if (pattern === 'checker') {
      var col = Math.floor(cu * 8);
      var row = Math.floor(cv * 6);
      var isLit = (col + row) % 2 === 0;
      var border = cu < 0.04 || cu > 0.96 || cv < 0.05 || cv > 0.95;
      if (border) return { r: 0.25, g: 0.85, b: 0.95 };
      return isLit ? { r: 0.92, g: 0.95, b: 0.98 } : { r: 0.1, g: 0.14, b: 0.2 };
    }

    if (pattern === 'smiley') {
      var dx = (cu - 0.5) * 1.35;
      var dy = cv - 0.5;
      var dist = Math.hypot(dx, dy);
      if (dist > 0.36 && dist < 0.4) return { r: 0.2, g: 0.95, b: 0.55 };
      var eyeL = Math.hypot(dx + 0.13, dy + 0.11);
      var eyeR = Math.hypot(dx - 0.13, dy + 0.11);
      if (eyeL < 0.055 || eyeR < 0.055) return { r: 0.98, g: 0.85, b: 0.25 };
      if (dist > 0.18 && dist < 0.23 && dy > 0.04) return { r: 0.98, g: 0.85, b: 0.25 };
      return { r: 0.06, g: 0.11, b: 0.09 };
    }

    // Default: 'bars' (classic 7-stripe SMPTE-style color bars)
    var palette = [
      { r: 0.92, g: 0.92, b: 0.92 },
      { r: 0.95, g: 0.86, b: 0.18 },
      { r: 0.15, g: 0.88, b: 0.92 },
      { r: 0.22, g: 0.88, b: 0.36 },
      { r: 0.88, g: 0.26, b: 0.88 },
      { r: 0.92, g: 0.22, b: 0.24 },
      { r: 0.2, g: 0.45, b: 0.96 }
    ];
    if (cv > 0.78) {
      var sub = Math.floor(cu * 4);
      return sub === 1 ? { r: 0.95, g: 0.95, b: 0.98 } : sub === 2 ? { r: 0.18, g: 0.22, b: 0.32 } : { r: 0.08, g: 0.1, b: 0.14 };
    }
    var idx = Math.min(palette.length - 1, Math.floor(cu * palette.length));
    return palette[idx];
  }

  return {
    E_CHARGE: E_CHARGE,
    E_MASS: E_MASS,
    PROTON_MASS: PROTON_MASS,
    C_LIGHT: C_LIGHT,
    E_OVER_M: E_OVER_M,
    DEFAULT_GEOM: DEFAULT_GEOM,
    electronSpeed: electronSpeed,
    traceBeam: traceBeam,
    thomsonEstimate: thomsonEstimate,
    sampleWave: sampleWave,
    lissajousPoint: lissajousPoint,
    rasterSample: rasterSample
  };
}));
