var SUP_DIGITS = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
function fmtNum(x) {
  if (!isFinite(x)) return '∞';
  var ax = Math.abs(x);
  if (ax === 0) return '0';
  if (ax >= 1e5 || ax < 1e-3) {
    var e = Math.floor(Math.log(ax) / Math.LN10 + 1e-9);
    var mant = (x / Math.pow(10, e)).toFixed(2).replace(/\.?0+$/, '');
    return mant.replace('-', '−') + ' × 10' + String(e).replace(/[-0-9]/g, function (c) { return SUP_DIGITS[c]; });
  }
  var s = ax >= 100 ? x.toFixed(0) : ax >= 10 ? x.toFixed(1) : ax >= 1 ? x.toFixed(2) : x.toFixed(3);
  if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
  return s.replace('-', '−');
}

export { fmtNum, SUP_DIGITS };
