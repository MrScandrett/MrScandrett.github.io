import { ornamentStyle, realise, ORNAMENTS as SOUNDED } from "./ornaments.mjs";
import { buildClock, tempoAt } from "./clock.mjs";
import { readSlurs, shapePhrases, liftBeats, readPedal, ringOn, readDynamics, isPiano } from "./phrasing.mjs";
import { styleOf, shapeTime, detachBeats } from "./interpretation.mjs";

const root = typeof window !== 'undefined' ? window : globalThis;

var BASES = { 1: 4, 2: 2, 4: 1, 8: 0.5, 16: 0.25, 32: 0.125, 64: 0.0625, 128: 0.03125 };
var DYN_VEL = { pppp: 0.2, ppp: 0.25, pp: 0.32, p: 0.45, mp: 0.58, mf: 0.7, f: 0.85, ff: 1, fff: 1, ffff: 1 };
var ACCENTS = { sf: 1.18, sfz: 1.18, fz: 1.18, ffz: 1.25, sffz: 1.25, rf: 1.12, rfz: 1.12, fp: 1.18, sfp: 1.18 };
var EPS = 1e-6;

function quarterNotesPerMinute(score) {
  return qpmOf(score.tempo == null ? 90 : Number(score.tempo), score.tempoUnit, score.id || 'score');
}
function qpmOf(tempo, beatUnit, where) {
  var unit = /^(1|2|4|8|16|32|64|128)(\.{0,3})$/.exec(String(beatUnit || '4'));
  if (!unit || !Number.isFinite(tempo) || tempo <= 0) fail(where, 'invalid tempo or beat unit');
  return tempo * BASES[unit[1]] * (2 - Math.pow(0.5, unit[2].length));
}

// ── Parsing ───────────────────────────────────────────────────────────────
function fail(where, msg) { throw new Error(where + ': ' + msg); }

function parsePitchToken(text, where) {
  var M = root.MusicNotation;
  var force = /^[A-G]n-?\d+$/.test(text);
  var p;
  try { p = M.parsePitch(force ? text.replace('n', '') : text); } catch (e) { fail(where, 'bad pitch "' + text + '"'); }
  p.force = force;
  return p;
}

// Does pitch p of event ev tie on? A chord-level ~ ties every note; (C4~ E4) ties only C4.
function tiesFrom(ev, p) { return !!ev.tie && (!ev.partialTie || !!p.tie); }
function tiedPitch(ev, midi) { return ev.pitches.some(function (p) { return p.midi === midi && tiesFrom(ev, p); }); }
var TUPLET_SPACE = { 2: 3, 3: 2, 4: 3, 5: 4, 6: 4, 7: 4, 9: 8 };

function parseStaff(text, where) {
  var bars = String(text).split('|').map(function (s) { return s.trim(); });
  if (bars[bars.length - 1] === '') bars.pop();
  var last = null, dyn = null, tuplet = null, tupletId = 0, stemDir = null, tieWait = false, beamBreak = false, tieSide = null;
  return bars.map(function (bar, bi) {
    var events = [], t = 0, meta = {}, clefNext = null, graces = [];
    if (bar.charAt(0) === ':') { meta.repStart = true; bar = bar.slice(1).trim(); }
    if (bar.charAt(bar.length - 1) === ':') { meta.repEnd = true; bar = bar.slice(0, -1).trim(); }
    (bar.match(/\([^)]*\)\S*|g:\([^)]*\)\S*|\S+/g) || []).forEach(function (tok) {
      var w = where + ', bar ' + (bi + 1) + ', "' + tok + '"';
      if (tok.charAt(0) === '!') {
        dyn = tok.slice(1);
        if (!DYN_VEL[dyn]) fail(w, 'unknown dynamic');
        return;
      }
      if (tok === '@U' || tok === '@D' || tok === '@A') { stemDir = { '@U': 'up', '@D': 'down', '@A': null }[tok]; return; }
      // Arpeggiated chords can hold a pitch through intervening notes until
      // it reappears in the final chord (LilyPond's tieWaitForNote).
      if (tok === '@tieWait') { tieWait = true; return; }
      if (tok === '@tieUp' || tok === '@tieDown') { tieSide = tok === '@tieDown' ? 'below' : 'above'; return; }
      if (tok === '@B') { beamBreak = true; return; }
      if (tok.charAt(0) === '@') {
        var lm = /^@L:(\d+)(?:\/(\d+))?$/.exec(tok), nm = /^@N:(\d+)$/.exec(tok);
        if (lm) { meta.len = +lm[1] / (lm[2] ? +lm[2] : 1); return; }
        if (nm) { meta.number = +nm[1]; return; }
        if (tok === '@Fine') { meta.fine = true; return; }
        if (tok === '@DC') { meta.dc = true; return; }
        var mark = /^@(?:(K):(-?\d)|(T):(\d+\/\d+)|(C):(treble|bass|alto)|([1-9](?:\.[1-9])*))$/.exec(tok);
        if (!mark) fail(w, 'unknown mark');
        if (mark[1]) { if (events.length) fail(w, 'key changes go at the start of a bar'); meta.key = +mark[2]; }
        else if (mark[3]) { if (events.length) fail(w, 'time changes go at the start of a bar'); meta.time = mark[4]; }
        else if (mark[5]) clefNext = mark[6];
        else meta.volta = mark[7];
        return;
      }
      if (tok.charAt(0) === '{') {
        var tm = /^\{(\d+)(?::(\d+))?$/.exec(tok);
        if (!tm || tuplet) fail(w, 'tuplets look like {3 … } and cannot nest');
        var n = +tm[1], space = tm[2] ? +tm[2] : TUPLET_SPACE[n];
        if (!space) fail(w, 'say how many notes this tuplet replaces, e.g. {5:4');
        tuplet = { n: n, space: space, ratio: space / n, id: ++tupletId, events: [] };
        return;
      }
      if (tok === '}') {
        if (!tuplet) fail(w, 'a } without a {');
        if (tuplet.events.length) tuplet.events[0].tupletStart = tuplet;
        tuplet = null;
        return;
      }
      var m = /^(g:)?(\([^)]*\)|[A-G](?:##|bb|#|b|n)?-?\d+|r|R|s|S)(?:\/(\d+)(\.{0,3}))?(~?)(\^?)((?:\+(?:tr|mord|prall|pprall|pmord|dprall|turn|\.|>|-))*)$/.exec(tok);
      if (!m) fail(w, 'cannot read this token');
      var grace = !!m[1];
      if (grace && /^[rRsS]$/.test(m[2])) fail(w, 'grace notes must be notes');
      if (m[3]) {
        var base = BASES[m[3]];
        if (!base) fail(w, 'duration must be 1, 2, 4, 8, 16, 32, 64 or 128');
        if (!grace) last = { base: base, dots: m[4].length };
      } else if (!last && m[2] !== 'R' && m[2] !== 'S' && !grace) fail(w, 'first note needs a duration');
      var ev = { start: t, dyn: dyn, fermata: !!m[6], tie: !!m[5], stemDir: stemDir, tieWait: tieWait, tieSide: tieSide };
      ev.beamBreak = beamBreak; beamBreak = false;
      if (m[7]) ev.orn = m[7].split('+').filter(Boolean);
      if (clefNext && !grace) { ev.clefChange = clefNext; clefNext = null; }
      // Spacers and grace notes leave a pending dynamic for the next real note.
      var spacer = m[2] === 's' || m[2] === 'S';
      if (grace || spacer) ev.dyn = null; else dyn = null;
      if (grace) {
        ev.kind = 'note'; ev.grace = true; ev.base = m[3] ? BASES[m[3]] : 0.25; ev.dots = 0; ev.dur = 0;
      } else if (m[2] === 'R' || m[2] === 'S') {
        ev.kind = 'rest'; ev.whole = true; ev.base = 4; ev.dots = 0; ev.dur = null; ev.hidden = spacer;
      } else {
        ev.base = last.base; ev.dots = last.dots;
        ev.dur = last.base * (2 - Math.pow(0.5, last.dots));
        if (tuplet) { ev.dur *= tuplet.ratio; ev.tuplet = tuplet; tuplet.events.push(ev); }
        ev.kind = m[2] === 'r' || spacer ? 'rest' : 'note';
        ev.hidden = spacer;
      }
      if (ev.kind === 'note') {
        var list = m[2].charAt(0) === '(' ? m[2].slice(1, -1).trim().split(/\s+/) : [m[2]];
        ev.pitches = list.map(function (s) {
          var own = /~$/.test(s), p = parsePitchToken(own ? s.slice(0, -1) : s, w);
          if (own) { p.tie = true; ev.partialTie = true; }
          return p;
        })
          .sort(function (a, b) { return a.diatonic - b.diatonic || a.midi - b.midi; });
      }
      if (ev.partialTie) { if (ev.tie) fail(w, 'tie the whole chord (…)/4~ or single notes (C4~ E4)/4, not both'); ev.tie = true; }
      if (ev.tie && ev.kind !== 'note') fail(w, 'only notes can be tied');
      if (grace) { graces.push(ev); return; }
      if (graces.length) { ev.graces = graces; graces = []; }
      events.push(ev);
      t += ev.dur || 0;
    });
    if (graces.length) fail(where + ', bar ' + (bi + 1), 'grace notes at the end of a bar need a note after them in the same bar');
    if (tuplet) fail(where + ', bar ' + (bi + 1), 'a tuplet must close inside its bar');
    if (clefNext) meta.clefEnd = clefNext;
    return { events: events, length: t, meta: meta };
  });
}

function timeSig(score, text) {
  var m = /^(\d+)\/(\d+)$/.exec(text || score.time || '4/4');
  if (!m) throw new Error((score.id || 'score') + ': time must look like "3/4"');
  return { num: +m[1], den: +m[2], len: +m[1] * 4 / +m[2] };
}

// Parses and checks a score; returns the model the renderer and player use.
function prepare(score) {
  var id = score.id || 'score';
  var M = root.MusicNotation;
  var ts = timeSig(score);
  var pickup = score.pickup || 0;
  if (!score.staves || !score.staves.length) throw new Error(id + ': needs at least one staff');
  // Bar-level marks (repeats, endings, key and time changes) come from the first voice of staff 1.
  var first = score.staves[0].voices ? score.staves[0].voices[0] : score.staves[0];
  var metaBars = parseStaff(first.notes || '', id + ', staff 1');
  var ksig = score.key || 0;
  if (Math.abs(ksig) > 7) throw new Error(id + ': key must be -7…7 (flats negative, sharps positive)');
  var curKey = ksig, curTs = ts;
  var barMeta = metaBars.map(function (bar, bi) {
    var m = bar.meta, out = { repStart: !!m.repStart, repEnd: !!m.repEnd, volta: m.volta || null, len: m.len || null, number: m.number == null ? null : m.number, fine: !!m.fine, dc: !!m.dc };
    if (m.key != null && m.key !== curKey) { if (Math.abs(m.key) > 7) fail(id + ', bar ' + (bi + 1), 'key must be -7…7'); out.keyChange = true; out.prevKey = curKey; curKey = m.key; }
    if (m.time) { var nt = timeSig(score, m.time); if (nt.num !== curTs.num || nt.den !== curTs.den) { out.timeChange = true; curTs = nt; } }
    out.key = curKey; out.ts = curTs;
    return out;
  });
  var staves = score.staves.map(function (st, si) {
    var where = id + ', staff ' + (si + 1);
    if (!M.clefs[st.clef || 'treble']) fail(where, 'unknown clef "' + st.clef + '"');
    var definitions = st.voices || [{ notes: st.notes || '' }];
    if (!definitions.length) fail(where, 'needs at least one voice');
    var voices = definitions.map(function (voice, vi) {
      var bars = parseStaff(voice.notes || '', where + ', voice ' + (vi + 1));
      bars.forEach(function (bar, bi) {
        var bts = barMeta[bi] ? barMeta[bi].ts : ts;
        var want = barMeta[bi] && barMeta[bi].len ? barMeta[bi].len : bi === 0 && pickup ? pickup : bts.len;
        var t = 0;
        bar.events.forEach(function (ev) {
          if (ev.whole) ev.dur = want;
          ev.start = t; t += ev.dur;
          ev.voice = vi; ev.stem = ev.stemDir || voice.stem || null;
          ev.restStep = ev.stemDir === 'up' ? 7 : ev.stemDir === 'down' ? 1 : voice.restStep == null ? 4 : voice.restStep;
          (ev.graces || []).forEach(function (g) { g.start = ev.start; g.voice = vi; });
        });
        bar.length = t;
        if (Math.abs(t - want) > EPS && !(bi === bars.length - 1 && t < want))
          fail(where + ', voice ' + (vi + 1) + ', bar ' + (bi + 1), 'adds up to ' + Math.round(t * 1000) / 1000 + ' beats, expected ' + want);
      });
      return bars;
    });
    var count = voices[0].length;
    voices.forEach(function (bars, vi) {
      if (bars.length !== count) fail(where, 'voices have different bar counts');
      bars.forEach(function (bar, bi) {
        if (Math.abs(bar.length - voices[0][bi].length) > EPS) fail(where, 'voices have different bar lengths');
      });
    });
    var bars = voices[0].map(function (bar, bi) {
      var events = [];
      voices.forEach(function (voice) { events = events.concat(voice[bi].events); });
      events.sort(function (a, b) { return a.start - b.start || a.voice - b.voice; });
      return { events: events, length: bar.length };
    });
    // Clef in effect for every event; clefAt[bi] is the clef a system starting at bar bi shows.
    var clef = st.clef || 'treble', clefAt = [], pendingEnd = null;
    bars.forEach(function (bar, bi) {
      if (pendingEnd) { clef = pendingEnd; pendingEnd = null; bar.clefStart = clef; }
      var firstEv = bar.events[0];
      if (firstEv && firstEv.clefChange && firstEv.start < EPS) { clef = firstEv.clefChange; bar.clefStart = clef; firstEv.clefChange = null; }
      clefAt.push(clef);
      bar.events.forEach(function (ev) {
        if (ev.clefChange) { clef = ev.clefChange; }
        ev.clef = clef;
        (ev.graces || []).forEach(function (g) { g.clef = clef; });
      });
      voices.forEach(function (voice) { if (voice[bi].meta.clefEnd) pendingEnd = voice[bi].meta.clefEnd; });
    });
    return { clef: st.clef || 'treble', clefAt: clefAt, label: st.label || '', instrument: st.instrument || null, sounding: Number(st.soundingTranspose) || 0, bars: bars, voices: voices };
  });
  // Optional practice annotations, in written note-event order per staff.
  staves.forEach(function (st, si) {
    var fingers = (score.fingerings || [])[si] || [], index = 0;
    st.bars.forEach(function (bar) { bar.events.forEach(function (ev) {
      if (ev.kind === 'note' && !ev.hidden) {
        var value = String(fingers[index++] || '');
        if (/^[1-5](?:\/[1-5]){0,4}$/.test(value)) ev.fingering = value;
      }
    }); });
  });
  var count = staves[0].bars.length;
  staves.forEach(function (st, si) {
    if (st.bars.length !== count) fail(id + ', staff ' + (si + 1), 'has ' + st.bars.length + ' bars but staff 1 has ' + count);
  });
  // Every staff's last bar must be the same length (a final bar may be short to balance a pickup).
  var ends = staves.map(function (st) { return st.bars[count - 1].length; });
  if (ends.some(function (e) { return Math.abs(e - ends[0]) > EPS; })) throw new Error(id + ': staves end at different points in the last bar');
  var barStart = [], t = 0;
  for (var b = 0; b < count; b++) { barStart.push(t); t += staves[0].bars[b].length; }
  var model = { score: score, id: id, ts: ts, pickup: pickup, key: ksig, staves: staves, barStart: barStart, total: t, count: count, barMeta: barMeta, baseQpm: quarterNotesPerMinute(score) };
  model.order = performanceOrder(model);
  var perfStart = [], pt = 0;
  model.order.forEach(function (bi) { perfStart.push(pt); pt += staves[0].bars[bi].length; });
  model.perfStart = perfStart; model.perfTotal = pt;
  // Printed bar numbers: sequential from startMeasure (a pickup is bar 0) unless a bar says otherwise.
  var no = (model.score.startMeasure || 1) - (pickup ? 1 : 0);
  model.barNo = barMeta.map(function (m) { if (m.number != null) no = m.number; return no++; });
  model.firstBar = barNumber(model, 0);
  model.tempoMarks = tempoMarks(model);
  model.pedal = readPedal(model);
  readDynamics(model);
  model.style = styleOf(model.score.composer);
  return model;
}

// score.tempos: [{ bar, beat?, tempo, unit?, text?, to?, until? }] changes the speed from a printed bar (and
// beat, in quarter notes from the barline); `to` with `until` (a bar) is a written accelerando or ritardando.
function tempoMarks(model) {
  return (model.score.tempos || []).map(function (mark, i) {
    var where = model.id + ', tempo ' + (i + 1), bi = barIndexOf(model, mark.bar), end = mark.until == null ? -1 : barIndexOf(model, mark.until);
    if (bi < 0 || barNumber(model, bi) !== mark.bar) fail(where, 'bar ' + mark.bar + ' is not in the score');
    var out = { at: model.barStart[bi] + (mark.beat || 0), bar: bi, beat: mark.beat || 0, qpm: qpmOf(Number(mark.tempo), mark.unit, where), text: mark.text || '' };
    if ((mark.beat || 0) < 0 || (mark.beat || 0) >= model.staves[0].bars[bi].length) fail(where, 'beat is outside its bar');
    if (mark.to != null) {
      if (end <= bi) fail(where, 'a changing tempo needs "until", a later bar');
      out.to = qpmOf(Number(mark.to), mark.unit, where); out.until = model.barStart[end];
    }
    return out;
  }).sort(function (a, b) { return a.at - b.at; });
}

// Seconds at 100% speed ↔ performance beats, with tempo changes and fermatas. Built once per model.
// `steady` leaves out rubato and the slowing at the close.
function clockOf(model, steady) {
  if (!model.analysed) analyse(model);
  var name = steady ? 'steadyClock' : 'clock';
  if (!model[name]) model[name] = buildClock(model, playList(model, false, true).filter(function (n) { return !n.grace; }).map(function (n) { return n.start; }), steady ? null : model.timing);
  return model[name];
}

// The note a step above or below p as this bar spells it: the nearest same-named note in the bar decides,
// then the key; a mordent on the tonic of a minor key takes the leading note.
var LETTER_SEMITONES = [0, 2, 4, 5, 7, 9, 11];
function neighbour(model, bi, ev, p, dir) {
  var l = (p.l + dir + 7) % 7, o = p.o + (p.l + dir < 0 ? -1 : p.l + dir > 6 ? 1 : 0), best = null, key = model.barMeta[bi].key;
  model.staves.forEach(function (st) { st.bars[bi].events.forEach(function (e) {
    if (e.kind !== 'note') return;
    e.pitches.forEach(function (q) { if (q.l === l && (!best || Math.abs(e.start - ev.start) < best.away)) best = { a: q.a, away: Math.abs(e.start - ev.start) }; });
  }); });
  var step = 12 * (o + 1) + LETTER_SEMITONES[l] + (best ? best.a : keyAlters(key)[l]) - p.midi;
  var tonic = (((key * 7 + 9) % 12) + 12) % 12;
  if (!best && dir < 0 && p.midi % 12 === tonic && /minor/i.test(model.score.keyName || '')) step = -1;
  return p.midi + dir * Math.min(2, Math.max(1, dir * step));
}

// First bar index printed with number n at or after it (or -1).
function barIndexOf(model, n, last) {
  var found = -1;
  for (var i = 0; i < model.count; i++) {
    var no = barNumber(model, i);
    if (last ? no <= n : no >= n) { found = i; if (!last) break; }
  }
  return found;
}

// Printed bar number of bar index bi (a pickup is bar 0).
function barNumber(model, bi) {
  if (model.barNo && model.barNo[bi] != null) return model.barNo[bi];
  return bi + (model.score.startMeasure || 1) - (model.pickup ? 1 : 0);
}

// Written bars in the order they are played: repeats taken once, first/second endings honoured,
// then a D.C. al Fine from the top without repeats.
function performanceOrder(model) {
  var meta = model.barMeta, order = [], i = 0, start = 0, pass = 1, jumped = {}, sectionEnd = -1, dcAt = -1;
  while (i < model.count && order.length < model.count * 4) {
    var m = meta[i];
    // Past a repeated section (and its endings): an end-repeat without a start-repeat comes back here.
    if (sectionEnd >= 0 && i > sectionEnd && !m.volta) { start = i; pass = 1; sectionEnd = -1; }
    if (m.repStart && i !== start) { start = i; pass = 1; }
    if (m.volta && m.volta.split('.').indexOf(String(pass)) < 0) { i++; continue; }
    order.push(i);
    if (m.repEnd && !jumped[i]) { jumped[i] = true; pass++; sectionEnd = Math.max(sectionEnd, i); i = start; continue; }
    if (m.dc) { dcAt = i; break; }
    i++;
  }
  if (dcAt >= 0) {
    var fine = -1;
    for (var f = 0; f < dcAt && fine < 0; f++) if (meta[f].fine) fine = f;
    if (fine < 0) fine = dcAt;
    for (var j = 0; j <= fine; j++) if (!meta[j].volta || isLastEnding(meta, j)) order.push(j);
  }
  return order;
}

// Does bar bi belong to the last ending of its group (the one a da capo takes)?
function isLastEnding(meta, bi) {
  var a = bi, b = bi, most = 0;
  while (a > 0 && meta[a - 1].volta) a--;
  while (b < meta.length - 1 && meta[b + 1].volta) b++;
  for (var k = a; k <= b; k++) meta[k].volta.split('.').forEach(function (n) { most = Math.max(most, +n); });
  return meta[bi].volta.split('.').indexOf(String(most)) >= 0;
}

// Key-signature alteration for each letter (C=0 … B=6).
function keyAlters(fifths) {
  var alt = [0, 0, 0, 0, 0, 0, 0];
  var sharps = [3, 0, 4, 1, 5, 2, 6], flats = [6, 2, 5, 1, 4, 0, 3];
  for (var i = 0; i < Math.abs(fifths); i++) alt[fifths > 0 ? sharps[i] : flats[i]] = fifths > 0 ? 1 : -1;
  return alt;
}

// Which accidentals print, tie links, and playback notes.
function analyse(model) {
  model.analysed = true;
  model.staves.forEach(function (st, si) {
    var previous = {};
    st.bars.forEach(function (bar, bi) {
      var state = {};
      var keyAlt = keyAlters(model.barMeta[bi].key);
      bar.events.forEach(function (ev) {
        var prev = previous[ev.voice];
        ev.bar = bi; ev.staff = si; ev.abs = model.barStart[bi] + ev.start;
        (ev.graces || []).forEach(function (g) {
          g.bar = bi; g.staff = si; g.abs = ev.abs;
          g.pitches.forEach(function (p) {
            var k = p.l + ':' + p.o, cur = k in state ? state[k] : keyAlt[p.l];
            p.showAcc = p.a !== cur || p.force ? p.a : null;
            state[k] = p.a;
          });
        });
        if (ev.kind !== 'note') { previous[ev.voice] = ev; return; }
        ev.pitches.forEach(function (p) {
          var cont = prev && prev.tie && prev.kind === 'note' && tiedPitch(prev, p.midi);
          p.tiedFrom = !!cont;
          p.tiedFromBar = cont ? prev.bar : null;
          var k = p.l + ':' + p.o;
          var cur = k in state ? state[k] : keyAlt[p.l];
          p.showAcc = (!cont || prev.bar === bi) && (p.a !== cur || p.force) ? p.a : null;
          if (cont && prev.bar !== bi) p.showAcc = null;
          if (!cont || prev.bar === bi) state[k] = p.a;
        });
        previous[ev.voice] = ev;
      });
    });
    // Tie targets: link each tied pitch to the next event that holds it.
    var flat = [];
    st.bars.forEach(function (bar) { flat = flat.concat(bar.events); });
    flat.forEach(function (ev, i) {
      if (!ev.tie || ev.kind !== 'note') return;
      var next = flat.slice(i + 1).find(function (candidate) { return candidate.voice === ev.voice; });
      var holds = function (c) { return c && c.kind === 'note' && ev.pitches.some(function (p) { return tiesFrom(ev, p) && c.pitches.some(function (q) { return q.midi === p.midi; }); }); };
      if (ev.tieWait) {
        next = flat.slice(i + 1).find(function (c) { return c.voice === ev.voice && holds(c); });
        if (!next) fail(model.id, 'a waiting tie needs a later matching note');
        next.pitches.forEach(function (q) {
          if (tiedPitch(ev, q.midi)) {
            q.tiedFrom = true; q.tiedFromBar = ev.bar;
            if (next.bar !== ev.bar) q.showAcc = null;
          }
        });
      }
      if (!holds(next)) {
        // A tie may pass into another voice on the same staff (a line moving between upper and lower voice).
        var end = ev.abs + ev.dur;
        var other = flat.find(function (c) { return c !== ev && Math.abs(c.abs - end) < EPS && holds(c); });
        if (other) {
          next = other;
          other.pitches.forEach(function (q) {
            if (tiedPitch(ev, q.midi)) { q.tiedFrom = true; q.tiedFromBar = ev.bar; if (other.bar !== ev.bar) q.showAcc = null; }
          });
        }
      }
      ev.tieTo = next && next.kind === 'note' ? next : null;
    });
  });
  model.slurs = readSlurs(model);
  shapePhrases(model);
  model.timing = shapeTime(model);
}

// Marks between the two staves of a piano count for both hands; a hand's own mark at the same moment wins.
function handsTogether(model, si) {
  if (!isPiano(model, si)) return [si];
  var hands = model.staves.map(function (_, i) { return i; }).filter(function (i) { return isPiano(model, i); });
  if (hands.length < 2) return [si];
  if (hands.length === 3) return [si].concat(hands.filter(function (i) { return i !== si; }));
  var at = hands.indexOf(si), pair = hands[at ^ 1];
  return pair === undefined ? [si] : [si, pair];
}

function staffDynamics(model, staff, si) {
  var marks = [], starts = [], segments = [], accents = [], ramps = [], current = { at: -1, vel: DYN_VEL.mf };
  function position(mark) { return model.barStart[mark.bar - 1] + (mark.beat || 0); }
  function free(list, at) { return !list.some(function (m) { return Math.abs(m.at - at) < 0.01; }); }
  handsTogether(model, si).forEach(function (from) {
    var found = [], wedges = [];
    model.staves[from].bars.forEach(function (bar, bi) {
      bar.events.forEach(function (ev) { if (ev.dyn) found.push({ at: model.barStart[bi] + ev.start, vel: DYN_VEL[ev.dyn] }); });
    });
    model.directions.forEach(function (mark) {
      if ((mark.staff || 0) !== from || !mark.dynamic || !Number.isFinite(position(mark))) return;
      if (ACCENTS[mark.dynamic]) accents.push({ at: position(mark), by: ACCENTS[mark.dynamic] });
      var level = DYN_VEL[/^s?fp$/.test(mark.dynamic) ? 'p' : mark.dynamic];
      // The forte of an fp is the accent; everything after it is piano.
      if (level) found.push({ at: position(mark) + (/fp$/.test(mark.dynamic) ? 0.02 : 0), vel: level });
    });
    model.hairpins.forEach(function (span) {
      var ramp = { at: position(span.from), end: position(span.to), cresc: span.type === 'crescendo' };
      if ((span.staff || 0) === from && ramp.end > ramp.at + EPS) wedges.push(ramp);
    });
    marks = marks.concat(found.filter(function (m) { return free(marks, m.at); }));
    ramps = ramps.concat(wedges.filter(function (r) { return !ramps.some(function (o) { return r.at < o.end - EPS && r.end > o.at + EPS; }); }));
  });
  function level(segment, at) {
    if (segment.end == null) return segment.vel;
    var fraction = Math.min(1, Math.max(0, (at - segment.at) / (segment.end - segment.at)));
    return segment.vel + (segment.target - segment.vel) * fraction;
  }
  marks.concat(ramps).sort(function (a, b) { return a.at - b.at || (a.end == null ? -1 : 0) - (b.end == null ? -1 : 0); }).forEach(function (mark) {
    if (mark.end == null) current = mark;
    else {
      var vel = level(current, mark.at);
      // It leads to the dynamic printed at its end or within a beat after, unless that is a sudden change
      // the other way (a crescendo to a subito piano grows first, then drops).
      var explicit = marks.filter(function (entry) { return entry.at > mark.at + EPS && entry.at > mark.end - EPS && entry.at < mark.end + 1 + EPS; }).sort(function (a, b) { return a.at - b.at; })[0];
      var agrees = explicit && (mark.cresc ? explicit.vel > vel : explicit.vel < vel);
      var target = agrees ? explicit.vel : Math.min(1, Math.max(0.22, vel + (mark.cresc ? 0.13 : -0.13)));
      current = { at: mark.at, end: mark.end, vel: vel, target: target };
    }
    starts.push(mark.at); segments.push(current);
  });
  function at(beat) {
    var index = floorIndex(starts, beat + EPS);
    return index < 0 ? DYN_VEL.mf : level(segments[index], beat);
  }
  at.accent = function (beat) {
    var hit = accents.find(function (a) { return Math.abs(a.at - beat) < 0.01; });
    return hit ? hit.by : 1;
  };
  return at;
}

// Notes to sound, in performance time (repeats unrolled): tied notes merge into one long note.
// `start` is the performance beat; `written` is the beat in the printed score. A grace note's
// `main` and `lead` say which beat it leans on and how far ahead of it, in beats. Trills, mordents and turns
// are played out as notes marked `ornament`, slurs shape loudness and lift, and `ring` is how long the pedal holds a note; `plain` leaves them as the single notes printed.
function playList(model, separateVoices, plain) {
  var style = ornamentStyle(model.score.composer);
  var out = [], order = model.order || model.barStart.map(function (_, i) { return i; });
  var perfStart = model.perfStart || model.barStart;
  model.staves.forEach(function (st, si) {
    var dynamicAt = staffDynamics(model, st, si);
    // A tie into a first ending is meant for the second ending too, but is linked only to the bar written
    // next, so an ending skipped to is asked whether it opens with the same note. Jumping back restrikes.
    function jumps(pos) { return pos > 0 && pos < order.length && order[pos] > order[pos - 1] + 1; }
    function tiedOverJump(pos, midi) {
      var bar = st.bars[order[pos - 1]];
      return bar.events.some(function (e) {
        return e.kind === 'note' && !e.tieWait && tiedPitch(e, midi) && Math.abs(e.start + e.dur - bar.length) < EPS;
      });
    }
    function tieTarget(cur, midi, pos) {
      if (!cur.tie || !tiedPitch(cur, midi)) return null;
      var holds = function (e) { return e.kind === 'note' && e.pitches.some(function (q) { return q.midi === midi; }); };
      var next = cur.tieTo;
      if (next && holds(next) && (next.bar === cur.bar || next.bar === order[pos + 1])) return next;
      if (cur.tieWait || !jumps(pos + 1) || Math.abs(cur.start + cur.dur - st.bars[cur.bar].length) > EPS) return null;
      var opening = st.bars[order[pos + 1]].events.filter(function (e) { return e.start < EPS && holds(e); });
      return opening.find(function (e) { return e.voice === cur.voice; }) || opening[0] || null;
    }
    // Splits a held note at the ornaments printed along its tie chain: [{ at, dur, midi }], in beats.
    function ornamented(segments, p) {
      var pieces = [];
      function add(at, dur, midi) {
        var last = pieces[pieces.length - 1];
        if (last && last.midi === midi && midi === p.midi && Math.abs(last.at + last.dur - at) < EPS) last.dur += dur;
        else pieces.push({ at: at, dur: dur, midi: midi });
      }
      segments.forEach(function (s) {
        var kind = (s.ev.orn || []).find(function (o) { return SOUNDED.indexOf(o) >= 0; });
        if (!kind) { add(s.at, s.dur, p.midi); return; }
        var bar = s.ev.bar, here = s.ev, end = here.start + here.dur, over = end > st.bars[bar].length - EPS;
        var next = (over ? (st.bars[bar + 1] || { events: [] }).events : st.bars[bar].events).find(function (e) {
          return e.voice === here.voice && Math.abs(e.start - (over ? 0 : end)) < EPS;
        });
        // Written after-notes ("Nachschlag") are played as printed, at the end of the shake.
        var after = next && next.graces ? next.graces.length * Math.min(0.12, 0.5 / next.graces.length) : 0;
        var dur = s.dur > after * 1.5 ? s.dur - after : s.dur, spb = 60 / tempoAt(model, here.abs);
        var rise = next && next.kind === 'note' ? next.pitches[next.pitches.length - 1].midi - p.midi : 0;
        var at = s.at, midi = { '1': neighbour(model, bar, here, p, 1), '0': p.midi, '-1': neighbour(model, bar, here, p, -1) };
        realise(kind, dur * spb, style, !after && !here.tie && (rise === 1 || rise === 2)).forEach(function (n) {
          add(at, n.dur / spb, midi[n.step]); at += n.dur / spb;
        });
      });
      return pieces;
    }
    order.forEach(function (bi, pos) {
      var off = perfStart[pos] - model.barStart[bi];
      var meter = model.barMeta[bi].ts;
      var pulse = 4 / meter.den * (meter.num > 3 && meter.num % 3 === 0 && meter.den >= 8 ? 3 : 1);
      st.bars[bi].events.forEach(function (ev) {
        if (ev.kind !== 'note' && !ev.graces) return;
        var phase = (ev.start + (bi === 0 && model.pickup ? meter.len - model.pickup : 0)) / pulse;
        var weight = 1 + ((phase < EPS ? 1.035 : Math.abs(phase - Math.round(phase)) < EPS ? 1 : 0.94) - 1) * (plain ? 1 : model.style.metre);
        var vel = Math.min(1, dynamicAt(ev.abs) * weight * (!plain && ev.phrase || 1) * dynamicAt.accent(ev.abs));
        if (ev.orn && ev.orn.indexOf('>') >= 0) vel = Math.min(1, vel * 1.10);
        (ev.graces || []).forEach(function (g, gi, all) {
          var lead = Math.min(0.12, 0.5 / all.length);
          g.pitches.forEach(function (p) {
            out.push({ staff: si, voice: ev.voice, start: Math.max(0, ev.abs + off - lead * (all.length - gi)), dur: lead, main: ev.abs + off, lead: lead * (all.length - gi), midi: p.midi + st.sounding, vel: vel * 0.85, grace: true, written: ev.abs });
          });
        });
        if (ev.kind !== 'note') return;
        ev.pitches.forEach(function (p, pitchIndex) {
          // A tie carried in from the bar written before only counts if that bar was just played.
          if (p.tiedFrom && (p.tiedFromBar === ev.bar || pos === 0 || order[pos - 1] === p.tiedFromBar)) return;
          if (ev.start < EPS && jumps(pos) && tiedOverJump(pos, p.midi)) return;
          var dur = ev.dur, cur = ev, tiePos = pos, target, segments = [{ ev: ev, at: 0, dur: ev.dur }];
          while ((target = tieTarget(cur, p.midi, tiePos))) {
            if (target.bar !== cur.bar) tiePos++;
            if (cur.tieWait) { segments[segments.length - 1].dur += target.abs - (cur.abs + cur.dur); dur += target.abs - (cur.abs + cur.dur); }
            segments.push({ ev: target, at: dur, dur: target.dur });
            dur += target.dur;
            cur = target;
          }
          // Staccato changes the release, not the written rhythm. If a tied
          // chain ends staccato, detach only its final segment.
          if (cur.orn && cur.orn.indexOf('.') >= 0) dur -= cur.dur * 0.5;
          else if (!plain && cur.phraseEnd) dur -= liftBeats(cur, tempoAt(model, cur.abs));
          else if (!plain) dur -= detachBeats(model, si, cur, tempoAt(model, cur.abs));
          var voiced = pitchIndex === ev.pitches.length - 1 ? vel : vel * 0.92;
          var top = pitchIndex === ev.pitches.length - 1;
          if (!plain && top && segments.some(function (s) { return (s.ev.orn || []).some(function (o) { return SOUNDED.indexOf(o) >= 0; }); })) {
            var pieces = ornamented(segments, p);
            pieces.forEach(function (n, i) {
              if (n.at > dur - EPS) return;
              out.push({ staff: si, voice: ev.voice, start: ev.abs + off + n.at, dur: Math.min(n.dur, dur - n.at), midi: n.midi + st.sounding, vel: Math.min(1, voiced * (i === 0 ? 1 : n.midi === p.midi ? 0.9 : 0.84)), ornament: pieces.length > 1, written: ev.abs });
            });
            return;
          }
          out.push({ staff: si, voice: ev.voice, start: ev.abs + off, dur: dur, midi: p.midi + st.sounding, vel: Math.min(1, voiced), written: ev.abs });
        });
      });
    });
  });
  // Two voices on one staff striking the same pitch together sound it once, for the longer time.
  var seen = {};
  out = out.filter(function (n) {
    if (n.grace) return true;
    var k = n.staff + ':' + (separateVoices ? n.voice + ':' : '') + Math.round(n.start * 960) + ':' + n.midi;
    if (seen[k]) {
      if (n.voice !== seen[k].voice) (seen[k].also = seen[k].also || []).push(n);
      seen[k].dur = Math.max(seen[k].dur, n.dur);
      seen[k].vel = Math.max(seen[k].vel, n.vel);
      return false;
    }
    seen[k] = n; return true;
  });
  out.sort(function (a, b) { return a.start - b.start; });
  if (!plain) ringOn(model, out);
  return out;
}

// Performance beat → printed beat (and back): repeats play some printed bars twice.
// Index of the last value <= target. Used on sorted beat/column indexes instead
// of walking a whole movement on every animation frame.
function floorIndex(values, target) {
  var lo = 0, hi = values.length;
  while (lo < hi) { var mid = (lo + hi) >>> 1; if (values[mid] <= target) lo = mid + 1; else hi = mid; }
  return lo - 1;
}
function writtenBeat(model, perf) {
  var order = model.order, ps = model.perfStart, pos = Math.max(0, floorIndex(ps, perf + EPS));
  return model.barStart[order[pos]] + Math.max(0, perf - ps[pos]);
}
function perfBeat(model, written, after) {
  var bi = Math.max(0, floorIndex(model.barStart, written + EPS));
  var hits = [];
  model.order.forEach(function (b, k) { if (b === bi) hits.push(model.perfStart[k] + written - model.barStart[bi]); });
  if (!hits.length) return 0;
  if (after != null) { var later = hits.filter(function (h) { return h >= after - EPS; }); if (later.length) return later[0]; }
  return hits[0];
}
// Where a click on a printed beat should go when repeats play it more than once: the pass being heard,
// if the reader is inside a repeated bar now, otherwise the first time through.
function passBeat(model, written, near) {
  var order = model.order, bi = Math.max(0, floorIndex(model.barStart, written + EPS));
  var now = Math.max(0, floorIndex(model.perfStart, near + EPS)), from = now, to = now;
  if (order.indexOf(order[now]) !== order.lastIndexOf(order[now])) {
    while (from > 0 && order[from - 1] < order[from]) from--;
    while (to < order.length - 1 && order[to + 1] > order[to]) to++;
    for (var k = from; k <= to; k++) if (order[k] === bi) return model.perfStart[k] + written - model.barStart[bi];
  }
  return perfBeat(model, written);
}

export {
  root, EPS, tiesFrom, barIndexOf, barNumber, keyAlters, playList, clockOf, tempoAt, floorIndex,
  writtenBeat, perfBeat, passBeat, parseStaff, prepare, analyse,
};
