/* Pure astronomical math, ephemerides, and quantitative models for Pale Blue Dot.
 * Exposes window.PbdMath (and window.PbdVoyager) with zero DOM dependencies so
 * Node unit tests can exercise it directly via vm (tests/pale-blue-dot-math.test.mjs). */
(function (global) {
  'use strict';

  var KM = 1e3;
  var AU_KM = 149597870.7;
  var AU = AU_KM * KM;
  var LY = 9.4607304725808e15;
  var C_MS = 299792458;
  var LD_KM = (C_MS / KM) * 86400;
  var EARTH_R = 6.371e6;
  var EARTH_D_KM = 12742;
  var MOON_R = 1.7374e6;
  var SUN_R = 6.957e8;
  var SOLAR_CONSTANT_WM2 = 1361;
  var VOYAGER_NAC_IFOV_RAD = 9.24e-6;
  var D2R = Math.PI / 180;
  var EPS = 23.4392911 * D2R;

  var LOG_MIN = Math.log10(1.5);
  var LOG_MAX = Math.log10(2.2e27);

  function sliderToMeters(s) {
    return Math.pow(10, LOG_MIN + (s / 100) * (LOG_MAX - LOG_MIN));
  }

  function metersToSlider(m) {
    if (!(m > 0)) return 0;
    return Math.max(0, Math.min(100, ((Math.log10(m) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * 100));
  }

  function fade(v, a, b) {
    if (!(v > 0 && a > 0 && b > 0) || a === b) return 0;
    var t = (Math.log10(v) - Math.log10(a)) / (Math.log10(b) - Math.log10(a));
    return Math.max(0, Math.min(1, t));
  }

  function niceBar(target) {
    var units = [LY * 1e9, LY * 1e6, LY * 1e3, LY, AU, KM * 1e6, KM, 1];
    var unit = units.find(function (u) { return target >= u * 0.999; }) || 1;
    var v = target / unit;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var n = v / p >= 5 ? 5 : v / p >= 2 ? 2 : 1;
    return n * p * unit;
  }

  function sig(x) {
    if (x >= 100) return Math.round(x).toLocaleString('en-US');
    if (x >= 10) return x.toFixed(1);
    return x.toFixed(2);
  }

  function formatDistance(m) {
    if (m >= LY * 1e9) return sig(m / (LY * 1e9)) + ' billion light-years';
    if (m >= LY * 1e6) return sig(m / (LY * 1e6)) + ' million light-years';
    if (m >= LY * 1e3) return sig(m / (LY * 1e3)) + ' thousand light-years';
    if (m >= LY * 0.25) return sig(m / LY) + ' light-years';
    if (m >= AU * 0.5) return sig(m / AU) + ' AU';
    if (m >= KM * 1e6) return sig(m / (KM * 1e6)) + ' million km';
    if (m >= KM) return sig(m / KM) + ' km';
    return sig(m) + ' m';
  }

  function formatLightTime(m) {
    var s = m / C_MS;
    if (s < 1e-3) return Math.max(1, Math.round(s * 1e9)).toLocaleString('en-US') + ' nanoseconds';
    if (s < 1) return sig(s * 1e3) + ' milliseconds';
    if (s < 120) return sig(s) + ' seconds';
    if (s < 7200) return sig(s / 60) + ' minutes';
    if (s < 2 * 86400) return sig(s / 3600) + ' hours';
    if (s < 3.15576e7 * 2) return sig(s / 86400) + ' days';
    var y = s / 3.15576e7;
    if (y >= 1e9) return sig(y / 1e9) + ' billion years';
    if (y >= 1e6) return sig(y / 1e6) + ' million years';
    return sig(y) + ' years';
  }

  function formatLightClock(km) {
    var sec = Math.max(0, km) / (C_MS / KM);
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = Math.floor(sec % 60);
    return h + ' h ' + String(m).padStart(2, '0') + ' m ' + String(s).padStart(2, '0') + ' s';
  }

  var SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  function powerOfTen(m) {
    return '10' + String(Math.round(Math.log10(Math.max(m, 1e-30)))).split('').map(function (c) { return SUP[c] || c; }).join('') + ' m';
  }

  function formatAngle(rad) {
    if (!(rad > 0)) return '0″';
    var deg = rad / D2R;
    if (deg >= 1) return (deg >= 10 ? deg.toFixed(1) : deg.toFixed(2)) + '°';
    var arcmin = deg * 60;
    if (arcmin >= 1) return (arcmin >= 10 ? arcmin.toFixed(1) : arcmin.toFixed(2)) + '′';
    var arcsec = arcmin * 60;
    if (arcsec >= 0.01) return (arcsec >= 1 ? arcsec.toFixed(2) : arcsec.toFixed(3)) + '″';
    var mas = arcsec * 1000;
    if (mas >= 0.01) return mas.toFixed(2) + ' mas';
    return mas.toExponential(2) + ' mas';
  }

  function formatIrradiance(wm2) {
    if (!(wm2 > 0)) return '0 W/m²';
    if (wm2 >= 10) return Math.round(wm2).toLocaleString('en-US') + ' W/m²';
    if (wm2 >= 0.01) return wm2.toFixed(2) + ' W/m²';
    return wm2.toExponential(2) + ' W/m²';
  }

  /* ── Quantitative physics models ── */
  function angularDiameterRad(diameterM, distanceM) {
    if (!(distanceM > 0) || !(diameterM > 0)) return 0;
    return 2 * Math.atan(diameterM / (2 * distanceM));
  }

  function voyagerPixelWidth(diameterM, distanceM) {
    return angularDiameterRad(diameterM, distanceM) / VOYAGER_NAC_IFOV_RAD;
  }

  function solarIrradianceWm2(distanceAu) {
    if (!(distanceAu > 0)) return 0;
    return SOLAR_CONSTANT_WM2 / (distanceAu * distanceAu);
  }

  function apparentSunMagnitude(distanceAu) {
    if (!(distanceAu > 0)) return -26.74;
    return -26.74 + 5 * Math.log10(distanceAu);
  }

  function lightTravelSeconds(distanceM) {
    return Math.max(0, distanceM) / C_MS;
  }

  /* ── Scale model table rows ── */
  function fmtScaleLen(mm) {
    if (mm < 0.01) return 'too small to see';
    if (mm < 10) return (mm < 1 ? mm.toFixed(2) : mm.toFixed(1)) + ' mm';
    if (mm < 1000) return (mm / 10).toFixed(mm < 100 ? 1 : 0) + ' cm';
    if (mm < 1e6) return (mm / 1000).toFixed(mm < 1e4 ? 1 : 0) + ' m';
    var km = mm / 1e6;
    return (km < 10 ? km.toFixed(1) : Math.round(km).toLocaleString('en-US')) + ' km';
  }

  function walkHint(mm) {
    var km = mm / 1e6;
    if (km < 0.05) return '';
    if (km < 6) {
      var m = Math.max(1, Math.round((km / 5) * 60));
      return 'about ' + m + (m === 1 ? ' minute' : ' minutes') + ' on foot';
    }
    if (km < 120) return 'about ' + Math.round(km / 5) + ' hours of walking';
    if (km < 40075) return 'about ' + Math.round(km / 5 / 8) + ' days of walking, 8 hours a day';
    return (km / 40075).toFixed(1) + ' times around the real Earth';
  }

  var SCALE_BODIES = [
    { name: 'Earth', dKm: EARTH_D_KM, distKm: 0 },
    { name: 'Moon', dKm: 3474, distKm: 384400 },
    { name: 'Sun', dKm: 1392700, distKm: AU_KM },
    { name: 'Neptune', dKm: 49244, distKm: 30 * AU_KM, hint: 'the farthest planet' },
    { name: 'Voyager 1 in 1990', dKm: 0.0037, distKm: 40.5 * AU_KM, hint: 'where it took the Pale Blue Dot' },
    { name: 'Voyager 1 today', dKm: 0.0037, live: true, hint: 'the farthest thing humans have built' },
    { name: 'Proxima Centauri', dKm: 214000, distKm: 4.0175e13, hint: 'the nearest star after the Sun' }
  ];

  function scaleModelRows(earthMm, voyagerEarthKm) {
    var k = earthMm / EARTH_D_KM;
    return SCALE_BODIES.map(function (b) {
      var distKm = b.live ? voyagerEarthKm : b.distKm;
      var sizeMm = b.dKm * k;
      var distMm = distKm * k;
      return {
        name: b.name,
        hint: b.hint || '',
        sizeMm: sizeMm,
        distMm: distMm,
        sizeText: fmtScaleLen(sizeMm),
        distText: distKm ? fmtScaleLen(distMm) : 'on your desk',
        walkText: distKm ? walkHint(distMm) : ''
      };
    });
  }

  /* ── Solar System & Sky Ephemerides ── */
  var PLANETS = [
    { name: 'Mercury', a: 0.38710, e: 0.20563, L: 252.2503, dL: 149472.6741, w: 77.4578, r: 2.4397e6, color: '#b5aca2' },
    { name: 'Venus', a: 0.72333, e: 0.00678, L: 181.9791, dL: 58517.8154, w: 131.6025, r: 6.0518e6, color: '#e8b067' },
    { name: 'Earth', a: 1.00000, e: 0.01671, L: 100.4645, dL: 35999.3724, w: 102.9377, r: EARTH_R, color: '#3a7bd5' },
    { name: 'Mars', a: 1.52371, e: 0.09339, L: -4.5534, dL: 19140.3027, w: -23.9436, r: 3.3895e6, color: '#d45030' },
    { name: 'Jupiter', a: 5.20289, e: 0.04839, L: 34.3964, dL: 3034.7461, w: 14.7285, r: 6.9911e7, color: '#c89060' },
    { name: 'Saturn', a: 9.53668, e: 0.05386, L: 49.9540, dL: 1222.4936, w: 92.5989, r: 5.8232e7, color: '#e8d090' },
    { name: 'Uranus', a: 19.18916, e: 0.04726, L: 313.2381, dL: 428.4820, w: 170.9543, r: 2.5362e7, color: '#8bcde6' },
    { name: 'Neptune', a: 30.06992, e: 0.00859, L: -55.1203, dL: 218.4595, w: 44.9648, r: 2.4622e7, color: '#5a78ff' }
  ];

  var PLUTO = { name: 'Pluto', a: 39.482, e: 0.2488, L: 238.929, dL: 145.2078, w: 224.069, r: 1.1883e6, color: '#d8c3a8' };

  function helioXY(p, date) {
    var tMs = +(date || new Date());
    var T = (tMs - Date.UTC(2000, 0, 1, 12)) / (36525 * 864e5);
    var M = (p.L + p.dL * T - p.w) * D2R;
    var E = M;
    for (var i = 0; i < 6; i++) E -= (E - p.e * Math.sin(E) - M) / (1 - p.e * Math.cos(E));
    var xv = p.a * (Math.cos(E) - p.e);
    var yv = p.a * Math.sqrt(1 - p.e * p.e) * Math.sin(E);
    var lon = Math.atan2(yv, xv) + p.w * D2R;
    var rr = Math.hypot(xv, yv) * AU;
    return [rr * Math.cos(lon), rr * Math.sin(lon)];
  }

  /* Astronomical Almanac low-precision lunar series (geocentric ecliptic, meters) + phase */
  function moonHelioAndPhase(earthPosM, date) {
    var tMs = +(date || new Date());
    var d = (tMs - Date.UTC(2000, 0, 1, 12)) / 864e5;
    var T = d / 36525;
    var s = function (deg) { return Math.sin(deg * D2R); };
    var c = function (deg) { return Math.cos(deg * D2R); };
    var lam = 218.32 + 481267.881 * T
      + 6.29 * s(135.0 + 477198.87 * T)
      - 1.27 * s(259.3 - 413335.36 * T)
      + 0.66 * s(235.7 + 890534.22 * T)
      + 0.21 * s(269.9 + 954397.74 * T)
      - 0.19 * s(357.5 + 35999.05 * T)
      - 0.11 * s(186.5 + 966404.03 * T);
    var bet = 5.13 * s(93.3 + 483202.02 * T)
      + 0.28 * s(228.2 + 960400.89 * T)
      - 0.28 * s(318.3 + 6003.15 * T)
      - 0.17 * s(217.6 - 407332.21 * T);
    var par = 0.9508
      + 0.0518 * c(135.0 + 477198.87 * T)
      + 0.0095 * c(259.3 - 413335.36 * T)
      + 0.0078 * c(235.7 + 890534.22 * T)
      + 0.0028 * c(269.9 + 954397.74 * T);
    var distM = EARTH_R / Math.sin(par * D2R);
    var gx = distM * Math.cos(bet * D2R) * Math.cos(lam * D2R);
    var gy = distM * Math.cos(bet * D2R) * Math.sin(lam * D2R);
    var pos = [earthPosM[0] + gx, earthPosM[1] + gy];

    /* Illumination angle from Sun at origin */
    var toSunX = -earthPosM[0];
    var toSunY = -earthPosM[1];
    var sunAng = Math.atan2(toSunY, toSunX);
    var moonAng = Math.atan2(gy, gx);
    var elong = sunAng - moonAng;
    var illuminatedFrac = 0.5 * (1 + Math.cos(elong));
    return {
      pos: pos,
      geoXY: [gx, gy],
      distM: distM,
      sunAngleRad: sunAng,
      phaseAngleRad: elong,
      illuminatedFrac: Math.max(0, Math.min(1, illuminatedFrac))
    };
  }

  /* Subsolar geographic [lonRad, latRad] on Earth at UTC date */
  function subsolarLonLat(date) {
    var dObj = date ? new Date(+date) : new Date();
    var tMs = +dObj;
    var n = (tMs - Date.UTC(2000, 0, 1, 12)) / 864e5;
    var L = (280.460 + 0.9856474 * n) * D2R;
    var g = (357.528 + 0.9856003 * n) * D2R;
    var lam = L + 1.915 * D2R * Math.sin(g) + 0.020 * D2R * Math.sin(2 * g);
    var sinDec = Math.sin(EPS) * Math.sin(lam);
    var decl = Math.asin(Math.max(-1, Math.min(1, sinDec)));
    var ra = Math.atan2(Math.cos(EPS) * Math.sin(lam), Math.cos(lam));
    var gmst = (280.46061837 + 360.98564736629 * n) * D2R;
    var lon = ((ra - gmst + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    return [lon, decl];
  }

  function jwstPos(earthPosM) {
    var d = Math.hypot(earthPosM[0], earthPosM[1]) || AU;
    var k = 1 + 1.5e9 / d;
    return [earthPosM[0] * k, earthPosM[1] * k];
  }

  function skyXY(raDeg, decDeg, distM) {
    var ra = raDeg * D2R;
    var dec = decDeg * D2R;
    var x = Math.cos(dec) * Math.cos(ra);
    var y = Math.cos(dec) * Math.sin(ra);
    var z = Math.sin(dec);
    return [x * distM, (y * Math.cos(EPS) + z * Math.sin(EPS)) * distM];
  }

  /* Voyager 1 ephemeris anchored to NASA's 1 light-day milestone (2026-11-18 10:16:07 UTC) */
  var voyager = (function () {
    var T0 = Date.UTC(2026, 10, 18, 10, 16, 7);
    var SPEED_KMS = 16.99;
    var ra = 258.4 * D2R;
    var dec = 12.05 * D2R;
    var ux = Math.cos(dec) * Math.cos(ra);
    var uy = Math.cos(dec) * Math.sin(ra);
    var uz = Math.sin(dec);
    var dir = [
      ux,
      uy * Math.cos(EPS) + uz * Math.sin(EPS),
      -uy * Math.sin(EPS) + uz * Math.cos(EPS)
    ];

    function earthAu(t) {
      var n = (t - Date.UTC(2000, 0, 1, 12)) / 864e5;
      var L = (280.460 + 0.9856474 * n) * D2R;
      var g = (357.528 + 0.9856003 * n) * D2R;
      var lam = L + 1.915 * D2R * Math.sin(g) + 0.020 * D2R * Math.sin(2 * g);
      var R = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);
      return [-R * Math.cos(lam), -R * Math.sin(lam), 0];
    }

    function fromEarth(sunKmVal, t) {
      var e = earthAu(t);
      var r = sunKmVal / AU_KM;
      return Math.hypot(dir[0] * r - e[0], dir[1] * r - e[1], dir[2] * r - e[2]) * AU_KM;
    }

    var sunKm0 = LD_KM;
    for (var i = 0; i < 20; i++) sunKm0 += LD_KM - fromEarth(sunKm0, T0);

    function sunKm(date) {
      var t = +(date || new Date());
      return sunKm0 + (SPEED_KMS * (t - T0)) / 1000;
    }

    function earthKm(date) {
      var t = +(date || new Date());
      return fromEarth(sunKm(t), t);
    }

    function earthRelSpeedKms(date) {
      var t = +(date || new Date());
      var dt = 43200000; // 12 hours each side -> 1 day difference
      return (earthKm(t + dt) - earthKm(t - dt)) / 86400;
    }

    return {
      AU_KM: AU_KM,
      LD_KM: LD_KM,
      MILESTONE: T0,
      sunKm: sunKm,
      earthKm: earthKm,
      earthRelSpeedKms: earthRelSpeedKms,
      helioXY: function (date) {
        var r = sunKm(date) * KM;
        return [dir[0] * r, dir[1] * r];
      }
    };
  })();

  /* Smooth polar-interpolated curved trajectory through planetary gravity-assist waypoints */
  function buildCurvedPath(waypoints, subdivisions) {
    var steps = subdivisions || 14;
    if (!waypoints || waypoints.length < 2) return waypoints ? waypoints.slice() : [];
    var out = [];
    for (var i = 0; i < waypoints.length - 1; i++) {
      var p0 = waypoints[i];
      var p1 = waypoints[i + 1];
      var r0 = Math.hypot(p0[0], p0[1]);
      var r1 = Math.hypot(p1[0], p1[1]);
      var a0 = Math.atan2(p0[1], p0[0]);
      var a1 = Math.atan2(p1[1], p1[0]);
      var da = a1 - a0;
      while (da <= -Math.PI) da += 2 * Math.PI;
      while (da > Math.PI) da -= 2 * Math.PI;
      /* Outer solar system leg is nearly straight radial cruise; inner legs curve strongly */
      var straightLast = i === waypoints.length - 2 && r1 > 25 * AU;
      var segSteps = straightLast ? 4 : steps;
      for (var j = 0; j < segSteps; j++) {
        var t = j / segSteps;
        if (straightLast) {
          out.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t]);
        } else {
          var r = r0 + (r1 - r0) * Math.pow(t, 0.92);
          var a = a0 + da * t;
          out.push([r * Math.cos(a), r * Math.sin(a)]);
        }
      }
    }
    out.push(waypoints[waypoints.length - 1]);
    return out;
  }

  /* Fast deterministic PRNG (mulberry32) */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var api = {
    KM: KM,
    AU_KM: AU_KM,
    AU: AU,
    LY: LY,
    C_MS: C_MS,
    LD_KM: LD_KM,
    EARTH_R: EARTH_R,
    EARTH_D_KM: EARTH_D_KM,
    MOON_R: MOON_R,
    SUN_R: SUN_R,
    SOLAR_CONSTANT_WM2: SOLAR_CONSTANT_WM2,
    VOYAGER_NAC_IFOV_RAD: VOYAGER_NAC_IFOV_RAD,
    D2R: D2R,
    EPS: EPS,
    LOG_MIN: LOG_MIN,
    LOG_MAX: LOG_MAX,
    sliderToMeters: sliderToMeters,
    metersToSlider: metersToSlider,
    fade: fade,
    niceBar: niceBar,
    formatDistance: formatDistance,
    formatLightTime: formatLightTime,
    formatLightClock: formatLightClock,
    powerOfTen: powerOfTen,
    formatAngle: formatAngle,
    formatIrradiance: formatIrradiance,
    angularDiameterRad: angularDiameterRad,
    voyagerPixelWidth: voyagerPixelWidth,
    solarIrradianceWm2: solarIrradianceWm2,
    apparentSunMagnitude: apparentSunMagnitude,
    lightTravelSeconds: lightTravelSeconds,
    scaleModelRows: scaleModelRows,
    PLANETS: PLANETS,
    PLUTO: PLUTO,
    helioXY: helioXY,
    moonHelioAndPhase: moonHelioAndPhase,
    subsolarLonLat: subsolarLonLat,
    jwstPos: jwstPos,
    skyXY: skyXY,
    voyager: voyager,
    buildCurvedPath: buildCurvedPath,
    mulberry32: mulberry32
  };

  global.PbdMath = api;
  global.PbdVoyager = voyager;
})(typeof window !== 'undefined' ? window : globalThis);
