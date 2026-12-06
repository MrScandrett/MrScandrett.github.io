/* Complex Numbers & the Complex Plane: pure math and parsing helpers (no DOM).
 *
 * Exposes window.ComplexNumbersMath in browsers and module.exports in Node.
 * Uses typographic minus (−) in formatted strings.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.ComplexNumbersMath = api;
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MINUS = '−';
  var RIEMANN_ZEROS = [14.1347, 21.0220, 25.0109, 30.4249, 32.9351];

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      var t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function cleanZero(x) {
    return Math.abs(x) < 1e-9 ? 0 : x;
  }

  function fmtNum(x, decimals) {
    var d = decimals == null ? 2 : decimals;
    var factor = Math.pow(10, d);
    var r = Math.round(cleanZero(x) * factor) / factor;
    if (Object.is(r, -0) || Math.abs(r) < 1e-9) r = 0;
    return r < 0 ? MINUS + String(-r) : String(r);
  }

  function fmtImagTerm(b, decimals, withLeadingPlus) {
    var d = decimals == null ? 2 : decimals;
    var factor = Math.pow(10, d);
    var r = Math.round(cleanZero(b) * factor) / factor;
    if (Math.abs(r) < 1e-9) return '';
    var abs = Math.abs(r);
    var mag = Math.abs(abs - 1) < 1e-9 ? 'i' : String(abs) + 'i';
    if (r < 0) return withLeadingPlus ? ' ' + MINUS + ' ' + mag : MINUS + mag;
    return withLeadingPlus ? ' + ' + mag : mag;
  }

  function formatComplex(a, b, decimals) {
    var d = decimals == null ? 2 : decimals;
    var factor = Math.pow(10, d);
    var ra = Math.round(cleanZero(a) * factor) / factor;
    var rb = Math.round(cleanZero(b) * factor) / factor;
    var hasA = Math.abs(ra) >= 1e-9;
    var hasB = Math.abs(rb) >= 1e-9;
    if (!hasA && !hasB) return '0';
    if (!hasB) return fmtNum(ra, d);
    if (!hasA) return fmtImagTerm(rb, d, false);
    return fmtNum(ra, d) + fmtImagTerm(rb, d, true);
  }

  function simplifyRadical(n) {
    var out = 1;
    var rad = n;
    for (var p = 2; p * p <= rad; p++) {
      while (rad % (p * p) === 0) {
        out *= p;
        rad /= p * p;
      }
    }
    return { out: out, rad: rad };
  }

  function formatExactModulus(a, b) {
    var val = Math.hypot(a, b);
    var isHalfA = Math.abs(a * 2 - Math.round(a * 2)) < 1e-9;
    var isHalfB = Math.abs(b * 2 - Math.round(b * 2)) < 1e-9;
    if (!isHalfA || !isHalfB) {
      return { value: val, exact: fmtNum(val, 2) };
    }
    var numA = Math.round(a * 2);
    var numB = Math.round(b * 2);
    var sumSq = numA * numA + numB * numB; // modulus = sqrt(sumSq) / 2
    if (sumSq === 0) return { value: 0, exact: '0' };
    var s = simplifyRadical(sumSq);
    var den = 2;
    var g = gcd(s.out, den);
    var out = s.out / g;
    den = den / g;
    var top;
    if (s.rad === 1) {
      top = String(out);
    } else if (out === 1) {
      top = '√' + s.rad;
    } else {
      top = String(out) + '√' + s.rad;
    }
    var exact = den === 1 ? top : top + '/' + den;
    return { value: val, exact: exact };
  }

  function add(z1, z2) {
    return { a: cleanZero(z1.a + z2.a), b: cleanZero(z1.b + z2.b) };
  }

  function multiply(z1, z2) {
    return {
      a: cleanZero(z1.a * z2.a - z1.b * z2.b),
      b: cleanZero(z1.a * z2.b + z1.b * z2.a)
    };
  }

  function conjugate(z) {
    return { a: cleanZero(z.a), b: cleanZero(-z.b) };
  }

  function modulus(z) {
    return Math.hypot(z.a, z.b);
  }

  function angleDeg(z) {
    if (Math.abs(z.a) < 1e-9 && Math.abs(z.b) < 1e-9) return 0;
    var deg = (Math.atan2(z.b, z.a) * 180) / Math.PI;
    if (Math.abs(deg + 180) < 1e-9) deg = 180;
    return cleanZero(deg);
  }

  function powerOfI(n) {
    var k = Math.trunc(n);
    var mod4 = ((k % 4) + 4) % 4;
    if (mod4 === 0) return { a: 1, b: 0, label: '1', mod4: 0 };
    if (mod4 === 1) return { a: 0, b: 1, label: 'i', mod4: 1 };
    if (mod4 === 2) return { a: -1, b: 0, label: MINUS + '1', mod4: 2 };
    return { a: 0, b: -1, label: MINUS + 'i', mod4: 3 };
  }

  function multiplyByIPower(z, n) {
    return multiply(z, powerOfI(n));
  }

  function foilSteps(z1, z2) {
    var a = z1.a, b = z1.b, c = z2.a, d = z2.b;
    var ac = a * c;
    var ad = a * d;
    var bc = b * c;
    var bd = b * d;
    var step1 = '(' + formatComplex(a, b) + ')(' + formatComplex(c, d) + ') = ' +
      fmtNum(ac) + fmtImagTerm(ad, 2, true) + fmtImagTerm(bc, 2, true) +
      (bd >= 0 ? ' + ' : ' ' + MINUS + ' ') + fmtNum(Math.abs(bd)) + 'i²';
    var step2 = 'Use i² = ' + MINUS + '1: ' +
      fmtNum(ac) + fmtImagTerm(ad + bc, 2, true) +
      (bd >= 0 ? ' ' + MINUS + ' ' : ' + ') + fmtNum(Math.abs(bd));
    var prod = multiply(z1, z2);
    var step3 = 'Group real + imaginary: (' + fmtNum(ac) +
      (bd >= 0 ? ' ' + MINUS + ' ' : ' + ') + fmtNum(Math.abs(bd)) + ') + (' +
      fmtNum(ad + bc) + ')i = ' + formatComplex(prod.a, prod.b);
    return [step1, step2, step3];
  }

  function parseRealToken(str) {
    if (!str) return null;
    var s = str.replace(/\u2212/g, '-').replace(/\s+/g, '');
    if (!s) return null;
    var frac = s.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\/([+-]?(?:\d+(?:\.\d*)?|\.\d+))$/);
    if (frac) {
      var num = Number(frac[1]);
      var den = Number(frac[2]);
      if (!Number.isFinite(num) || !Number.isFinite(den) || Math.abs(den) < 1e-12) return null;
      return num / den;
    }
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)) return null;
    var n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  function parseComplex(input) {
    if (input == null) return null;
    var s = String(input).trim().replace(/\u2212/g, '-').replace(/\s+/g, '');
    if (!s) return null;

    // Pure real number (no 'i')
    if (s.indexOf('i') === -1) {
      var realOnly = parseRealToken(s);
      return realOnly === null ? null : { a: cleanZero(realOnly), b: 0 };
    }

    // Reject multiple 'i's or anything trailing after 'i'
    if ((s.match(/i/g) || []).length > 1) return null;

    // Find split point between real part and imaginary part if both are present.
    // Scan for + or - not at index 0 and not immediately after '/'.
    var splitIdx = -1;
    for (var idx = 1; idx < s.length; idx++) {
      var ch = s[idx];
      if ((ch === '+' || ch === '-') && s[idx - 1] !== '/') {
        splitIdx = idx;
      }
    }

    if (splitIdx === -1) {
      // Single term containing i: e.g. "i", "-i", "+i", "4i", "-3/2i", "0.5i"
      if (s[s.length - 1] !== 'i') return null;
      var coeffStr = s.slice(0, -1);
      if (coeffStr === '' || coeffStr === '+') return { a: 0, b: 1 };
      if (coeffStr === '-') return { a: 0, b: -1 };
      var coeff = parseRealToken(coeffStr);
      return coeff === null ? null : { a: 0, b: cleanZero(coeff) };
    }

    var left = s.slice(0, splitIdx);
    var right = s.slice(splitIdx);
    var aPart = 0;
    var bPart = 0;

    function parseImagTerm(term) {
      if (term[term.length - 1] !== 'i') return null;
      var cStr = term.slice(0, -1);
      if (cStr === '' || cStr === '+') return 1;
      if (cStr === '-') return -1;
      return parseRealToken(cStr);
    }

    if (right.indexOf('i') !== -1 && left.indexOf('i') === -1) {
      aPart = parseRealToken(left);
      bPart = parseImagTerm(right);
    } else if (left.indexOf('i') !== -1 && right.indexOf('i') === -1) {
      bPart = parseImagTerm(left);
      aPart = parseRealToken(right);
    } else {
      return null;
    }

    if (aPart === null || bPart === null) return null;
    return { a: cleanZero(aPart), b: cleanZero(bPart) };
  }

  function complexEqual(z1, z2, tol) {
    if (!z1 || !z2) return false;
    var t = tol == null ? 1e-2 : tol;
    return Math.abs(z1.a - z2.a) <= t && Math.abs(z1.b - z2.b) <= t;
  }

  return {
    MINUS: MINUS,
    RIEMANN_ZEROS: RIEMANN_ZEROS,
    fmtNum: fmtNum,
    formatComplex: formatComplex,
    formatExactModulus: formatExactModulus,
    add: add,
    multiply: multiply,
    conjugate: conjugate,
    modulus: modulus,
    angleDeg: angleDeg,
    powerOfI: powerOfI,
    multiplyByIPower: multiplyByIPower,
    foilSteps: foilSteps,
    parseComplex: parseComplex,
    complexEqual: complexEqual
  };
}));
