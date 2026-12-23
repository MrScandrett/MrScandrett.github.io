import { EPS, mod, near } from "./pitches.mjs";
import { pulseOf, markBeams } from "./engrave.mjs";

/* ================================================================ engraving */
var NOTE_D = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25], REST_D = [4, 2, 1, 0.5, 0.25];
var BASE = { 4: [4, 0], 3: [2, 1], 2: [2, 0], 1.5: [1, 1], 1: [1, 0], 0.75: [0.5, 1], 0.5: [0.5, 0], 0.25: [0.25, 0] };
function onBeat(x) { return near(x, Math.round(x)); }
// Triplet lengths (1/3, 2/3, 4/3 of a beat) can't be built from plain note values.
function isTriplet(d) { return near(mod(d * 3 + EPS, 1), EPS) && !near(mod(d * 4 + EPS, 1), EPS); }
function fits(p, d, M, rest) {
  // Expose the middle of 4/4. Aligned whole and dotted-half notes are
  // conventional exceptions; a note starting on beat 2 must be tied at 3.
  if (M === 4 && p < 2 - EPS && p + d > 2 + EPS && !(p < EPS && (d === 4 || d === 3))) return false;
  if (d === 4) return M === 4 && p < EPS;
  if (d === 3) return !rest && onBeat(p) && (M !== 4 || p < EPS);
  if (d === 2) return !(rest && M === 3) && onBeat(p) && (M !== 4 || p < EPS || near(p, 2));
  if (d === 1.5) return onBeat(p);
  if (d === 1) return onBeat(p) || (!rest && near(mod(p, 1), 0.5) && (M !== 4 || p + 1 <= 2 + EPS || p >= 2 - EPS) && M !== 3);
  if (d === 0.75) return onBeat(p);
  if (d === 0.5) return near(mod(p * 2, 1), 0) || near(mod(p * 2, 1), 1);
  return true;
}
// 6/8, 9/8 and 12/8 are written so each dotted-quarter beat can be seen: nothing crosses into the next beat
// unless it starts on one and fills whole beats.
function decomposeCompound(rel, len, rest) {
  var out = [], p = rel, left = len;
  while (left > EPS) {
    var at = mod(p + EPS, 1.5) - EPS, room = Math.min(left, 1.5 - at), d;
    if (at < EPS && !rest && left > 3 - EPS && mod(p + EPS, 3) < 2 * EPS) d = 3;
    else if (at < EPS && room > 1.5 - EPS) d = 1.5;
    else d = [1, .75, .5, .25].filter(function (x) {
      if (x > room + EPS || (rest && x === .75)) return false;
      return x === 1 ? near(at, 0) || (!rest && near(at, .5)) : x === .75 ? near(at, 0) || near(at, .75) : x === .5 ? near(mod(at + EPS, .5), EPS) || !rest : true;
    })[0] || .25;
    out.push({ rel: p, d: d }); p += d; left -= d;
  }
  return out;
}
function decompose(rel, len, rest, M, pulse) {
  if (pulse === 1.5) return decomposeCompound(rel, len, rest);
  var out = [], p = rel, left = len, list = rest ? REST_D : NOTE_D;
  while (left > EPS) {
    var d = 0.25;
    for (var i = 0; i < list.length; i++) if (list[i] <= left + EPS && fits(p, list[i], M, rest)) { d = list[i]; break; }
    out.push({ rel: p, d: d }); p += d; left -= d;
  }
  return out;
}
function layoutBars(ev, t) {
  var bars = [];
  if (t.pickup) bars.push({ i: 0, start: -t.pickup, len: t.pickup, off: t.M - t.pickup, section: null });
  for (var i = 1; i <= t.bars; i++) bars.push({ i: i, start: t.scoreBars ? t.scoreBars.filter(function (b) { return b.bar === i; })[0].start : (i - 1) * t.M, len: t.scoreBars ? t.scoreBars.filter(function (b) { return b.bar === i; })[0].len : t.M, off: 0, section: (t.sectionsByBar && t.sectionsByBar[i]) || null });
  bars.forEach(function (b) {
    var sb = t.scoreBars && t.scoreBars.filter(function (x) { return x.bar === b.i; })[0];
    b.pulse = pulseOf(sb && sb.meter || t.meter);
    var items = [];
    ev.forEach(function (e, idx) {
      var s = Math.max(e.start, b.start), en = Math.min(e.start + e.dur, b.start + b.len);
      if (en - s > EPS) items.push({ idx: idx, p: e.p, rel: s - b.start, len: en - s, cont: e.start + e.dur > b.start + b.len + EPS, from: e.start < b.start - EPS });
    });
    items.sort(function (a, c) { return a.rel - c.rel; });
    var filled = [], pos = 0;
    items.forEach(function (it) {
      if (it.rel > pos + EPS) filled.push({ idx: -1, p: null, rel: pos, len: it.rel - pos });
      if (it.rel < pos - EPS) return;                                   // overlapping event: skip
      filled.push(it); pos = it.rel + it.len;
    });
    if (pos < b.len - EPS) filled.push({ idx: -1, p: null, rel: pos, len: b.len - pos });
    b.pieces = [];
    filled.forEach(function (it) {
      if (!it.p && it.rel < EPS && it.len > b.len - EPS && b.i > 0) { b.pieces.push({ rest: true, whole: true, rel: 0, d: b.len, idx: it.idx }); return; }
      if (isTriplet(it.len)) {                                         // drawn as the plain value it stands for, marked 3
        // A tied triplet length with no single note value (5/3 of a beat: a half triplet tied to an eighth
        // triplet) is written as tied triplet notes, longest first.
        var chunks = [], left = it.len, at = it.rel;
        if (BASE[Math.round(it.len * 6) / 4]) chunks.push(it.len);
        else while (left > EPS) { var c = [4 / 3, 2 / 3, 1 / 3].filter(function (x) { return x <= left + EPS; })[0]; chunks.push(c); left -= c; }
        chunks.forEach(function (len, k) {
          b.pieces.push({ rest: !it.p, rel: at, beat: at + b.off, d: Math.round(len * 6) / 4, real: len, trip: true, idx: it.idx, p: it.p,
            tie: !!it.p && (k < chunks.length - 1 || it.cont), tieFrom: !!it.p && (k > 0 || it.from) });
          at += len;
        });
        return;
      }
      var parts = decompose(it.rel + b.off, it.len, !it.p, b.i === 0 ? t.M : b.len, b.pulse);
      parts.forEach(function (pt, k) {
        b.pieces.push({ rest: !it.p, rel: pt.rel - b.off, beat: pt.rel, d: pt.d, idx: it.idx, p: it.p,
          tie: !!it.p && (k < parts.length - 1 || it.cont), tieFrom: !!it.p && (k > 0 || it.from) });
      });
    });
    markBeams(b.pieces, b.i === 0 ? t.M : b.len, b.pulse);
  });
  return bars;
}

export { decompose, BASE, layoutBars };
