import { SUP_DIGITS, fmtNum } from "./format.mjs";
import { FUNCTION_RE } from "./tokens.mjs";

/* ------------------------------------------------------------------------
   The lab: set every value, see the outcome, then lower or raise one.
   A formula gets a lab when it can be worked out: catalog entries carry
   their own function, and plain arithmetic formulas are read by buildAutoCalc.
   Pictures are scenes in a registry, so a formula (or a lesson) can add one.
   ------------------------------------------------------------------------ */
var FRACTION_VALUES = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
var AUTO_DEFAULTS = [2, 3, 4, 5, 6, 7];

// Reads the right-hand side of "result = arithmetic" into a function of its variables.
// Returns null for anything it cannot be sure about (trig without known units, "a / b × c",
// "√ab", several equations, relations such as PV = nRT). Null means: no lab, nothing guessed.
function buildAutoCalc(parsed) {
  if (!parsed || parsed.multi || parsed.chained || parsed.relation || parsed.unparsed) return null;
  var segs = parsed.segments, eq = parsed.eqIndex;
  if (!(eq > 0) || !segs[eq] || !/^[=≈]$/.test(segs[eq].text)) return null;
  var lhs = [], toks = [];
  for (var i = 0; i < segs.length; i++) {
    if (segs[i].kind !== 'atom') continue;
    if (i < eq) lhs.push(segs[i]); else if (i > eq) toks.push(segs[i]);
  }
  if (lhs.length !== 1 || lhs[0].isOp || lhs[0].isNum || !toks.length) return null;
  // "n / (2L) x sqrt(T / mu)": a lone x with a space on each side is probably a times sign
  for (i = eq + 2; i + 1 < segs.length; i++) {
    if (segs[i].kind === 'atom' && /^[xX]$/.test(segs[i].text) && segs[i - 1].kind === 'space' && segs[i + 1].kind === 'space' && !segs[i + 1].br) return null;
  }

  var vars = [], byKey = {}, pos = 0, shown = [];
  function fail() { throw new Error('unsupported'); }
  function peek() { return toks[pos]; }
  function isOpenTok(tk) { return !!tk && (tk.text === '(' || tk.text === '[' || !!tk.absOpen); }
  function startsValue(tk) {
    if (!tk) return false;
    if (tk.isPower) return false;
    if (tk.isOp) return isOpenTok(tk) || tk.text === '√';
    return true;
  }
  function splitPower(tk) {
    var m = String(tk.key || '').match(/^(.+?)\^(\d+)$/);
    return m ? { base: m[1], pow: parseInt(m[2], 10) } : { base: String(tk.key || ''), pow: 1 };
  }
  function powered(fn, pow) { return pow === 1 ? fn : function (s) { return Math.pow(fn(s), pow); }; }
  function supText(pow) { return pow === 1 ? '' : String(pow).split('').map(function (d) { return SUP_DIGITS[d] || d; }).join(''); }

  function primary() {
    var tk = peek();
    if (!tk) fail();
    if (isOpenTok(tk)) {
      pos++;
      var isAbs = !!tk.absOpen;
      shown.push({ t: isAbs ? '|' : '(', type: 'open' });
      var inner = expr();
      var close = peek();
      if (!close || (isAbs ? !close.absClose : !(close.text === ')' || close.text === ']'))) fail();
      pos++;
      shown.push({ t: isAbs ? '|' : ')', type: 'close' });
      return isAbs ? function (s) { return Math.abs(inner(s)); } : inner;
    }
    if (tk.text === '√') {
      pos++;
      shown.push({ t: '√', type: 'pre' });
      var bracketed = isOpenTok(peek());
      var arg = primary();
      // "√LC" could mean √(LC) or (√L)·C: not ours to decide
      if (!bracketed && startsValue(peek())) fail();
      return function (s) { return Math.sqrt(arg(s)); };
    }
    if (tk.isOp) fail();
    if (FUNCTION_RE.test(tk.text)) {
      var fnName = tk.text;
      var fn = { sqrt: Math.sqrt, ln: Math.log, exp: Math.exp, log: function (x) { return Math.log(x) / Math.LN10; } }[fnName];
      pos++;
      if (!fn || !isOpenTok(peek()) || peek().absOpen) fail();
      shown.push({ t: fnName, type: 'pre' });
      var fnArg = primary();
      return function (s) { return fn(fnArg(s)); };
    }
    pos++;
    if (tk.isNum) {
      var np = splitPower(tk);
      var cleanNum = np.base.replace(/,/g, '');
      var num = FRACTION_VALUES[cleanNum] !== undefined ? FRACTION_VALUES[cleanNum] : /^\d+(?:\.\d+)?$/.test(cleanNum) ? parseFloat(cleanNum) : NaN;
      if (!isFinite(num)) fail();
      shown.push({ t: np.base + supText(np.pow), type: 'val' });
      return powered(function () { return num; }, np.pow);
    }
    var vp = splitPower(tk);
    if (!vp.base || /[\^\s]/.test(vp.base) && !/^[A-Za-z]+(?: [A-Za-z]+)+$/.test(vp.base)) fail();
    if (/^(?:constant|const)$/i.test(vp.base) || vp.base === lhs[0].key) fail();
    if (vp.base === 'π') {
      shown.push({ t: 'π' + supText(vp.pow), type: 'val' });
      return powered(function () { return Math.PI; }, vp.pow);
    }
    var v = byKey[vp.base];
    if (!v) {
      if (vars.length >= AUTO_DEFAULTS.length) fail();
      v = { param: 'x' + vars.length, sym: vp.base, html: vp.pow === 1 ? tk.html : '', title: '', min: 0, max: 10, step: 0.5, unit: '', nudge: 0, value: AUTO_DEFAULTS[vars.length] };
      byKey[vp.base] = v;
      vars.push(v);
    }
    tk.calcParam = v.param;
    shown.push({ param: v.param, sup: supText(vp.pow), type: 'val' });
    var param = v.param;
    return powered(function (s) { return s[param]; }, vp.pow);
  }
  function power() {
    var base = primary();
    while (peek() && (peek().isPower || peek().text === '^')) {
      var tk = toks[pos++];
      var n;
      if (tk.isPower) n = { '²': 2, '³': 3 }[tk.text] || parseFloat(tk.text.replace(/^\^/, ''));
      else { var e = toks[pos++]; n = e && e.isNum ? parseFloat(e.text) : NaN; }
      if (!isFinite(n)) fail();
      shown.push({ t: supText(n), type: 'post' });
      base = powered(base, n);
    }
    return base;
  }
  function unary() {
    var tk = peek();
    if (tk && /^[−\-]$/.test(tk.text)) {
      pos++;
      shown.push({ t: '−', type: 'pre' });
      var u = unary();
      return function (s) { return -u(s); };
    }
    return power();
  }
  // Symbols written side by side: "2πr", "mgh"
  // juxtCount: how many factors the last juxtaposed() call multiplied together.
  var juxtCount = 1;
  function juxtaposed() {
    var a = unary(), n = 1;
    while (startsValue(peek())) {
      shown.push({ t: '×', type: 'bin' });
      a = (function (l, r) { return function (s) { return l(s) * r(s); }; })(a, power());
      n++;
    }
    juxtCount = n;
    return a;
  }
  function term() {
    var a = juxtaposed();
    var divided = false;
    for (;;) {
      var tk = peek();
      if (tk && /^[×·⋅*]$/.test(tk.text)) {
        if (divided) fail(); // "a / b × c": is c on the bottom? Ask the lesson, not the engine.
        pos++;
        shown.push({ t: '×', type: 'bin' });
        a = (function (l, r) { return function (s) { return l(s) * r(s); }; })(a, juxtaposed());
      } else if (tk && /^[\/÷⁄]$/.test(tk.text)) {
        if (divided) fail();
        divided = true;
        pos++;
        shown.push({ t: '÷', type: 'bin' });
        var at = shown.length;
        var den = juxtaposed();
        // "a / bc" divides by the whole product: written out as "2 ÷ 3 × 4" it would read as (2 ÷ 3) × 4
        if (juxtCount > 1) {
          shown.splice(at, 0, { t: '(', type: 'open' });
          shown.push({ t: ')', type: 'close' });
        }
        a = (function (l, r) { return function (s) { return l(s) / r(s); }; })(a, den);
      } else {
        return a;
      }
    }
  }
  function expr() {
    var a = term();
    while (peek() && /^[+−\-]$/.test(peek().text)) {
      var plus = toks[pos++].text === '+';
      shown.push({ t: plus ? '+' : '−', type: 'bin' });
      a = (function (l, r, add) { return function (s) { return add ? l(s) + r(s) : l(s) - r(s); }; })(a, term(), plus);
    }
    return a;
  }

  var f;
  try {
    f = expr();
    if (pos !== toks.length) fail();
  } catch (err) {
    toks.forEach(function (tk) { delete tk.calcParam; });
    return null;
  }
  if (!vars.length) return null;
  var init = {};
  vars.forEach(function (v) { init[v.param] = v.value; });
  if (!isFinite(f(init))) return null;

  var outName = lhs[0].key.replace(/\^(\d)$/, function (m, d) { return SUP_DIGITS[d] || m; });
  return {
    vars: vars, f: f, out: [outName, ''], outHtml: lhs[0].html, scenes: [], auto: true, init: init,
    line: function (s) { return outName + ' = ' + this.work(s); },
    // "π × 3² = 28.3": the right-hand side with the numbers written in, then the answer
    work: function (s) {
      var text = '';
      shown.forEach(function (part, n) {
        var word = part.param ? fmtNum(s[part.param]) + part.sup : part.t;
        if (part.param && s[part.param] < 0) word = '(' + word + ')';
        var prev = shown[n - 1];
        var tight = !prev || prev.type === 'open' || prev.type === 'pre' || part.type === 'close' || part.type === 'post';
        text += (tight ? '' : ' ') + word;
      });
      var y = f(s);
      if (isFinite(y) && text === fmtNum(y)) return text;
      return text + ' = ' + (isFinite(y) ? fmtNum(y) : 'no answer (dividing by zero, or a root of a negative)');
    }
  };
}

// Lower or raise one quantity: by its own step when the formula names one (nudge), else half and double.
function labNudge(v, cur, dir) {
  var target;
  if (v.nudge) target = cur + dir * v.nudge;
  else if (cur === 0) target = dir > 0 ? Math.max(v.step, (v.max - v.min) / 4) : cur;
  else target = (cur > 0) === (dir > 0) ? cur * 2 : cur / 2;
  target = Math.min(v.max, Math.max(v.min, target));
  target = v.min + Math.round((target - v.min) / v.step) * v.step;
  target = Math.min(v.max, Math.max(v.min, parseFloat(target.toFixed(6))));
  return Math.abs(target - cur) < 1e-9 ? null : target;
}
function labWith(st, param, value) {
  var o = {};
  Object.keys(st).forEach(function (k) { o[k] = st[k]; });
  o[param] = value;
  return o;
}
// "1 years" → "1 year": a plural word unit (years, Earth years, days, moles) after exactly one.
function labUnit(text, unit) {
  if (!unit) return text;
  if (/^[−-]?1$/.test(text) && /(^|\s)[A-Za-z]{3,}s$/.test(unit)) unit = unit.slice(0, -1);
  return text + ' ' + unit;
}
// The same fix for hand-written result lines ("T = 1 years"), never touching 11, 0.1 or 2.1.
// A slider on a² or a³ sets a itself, so its name drops the "squared" / "cubed".
function sliderTitle(title) { return String(title || '').replace(/,?\s+(squared|cubed)$/i, ''); }
var PLURAL_UNITS = /^(?:Earth )?(?:years|months|weeks|days|hours|minutes|seconds|moles|atoms|molecules|cells|metres|meters|kilometres|kilometers|grams|kilograms|litres|liters|joules|watts|volts|amps|ohms|newtons|degrees|radians|cycles|turns|steps|units|dollars|cents|points|bits|bytes|photons|electrons|generations|light-years)$/;
function singularOne(text) {
  return String(text).replace(/(^|[^\d.,])([−-]?1) ((?:Earth )?[A-Za-z-]{2,}s)\b/g, function (m, pre, one, word) {
    return PLURAL_UNITS.test(word) ? pre + one + ' ' + word.slice(0, -1) : m;
  });
}

export { sliderTitle, labWith, labUnit, buildAutoCalc, labNudge, singularOne };
