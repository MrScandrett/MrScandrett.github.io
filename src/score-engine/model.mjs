const root = typeof window !== 'undefined' ? window : globalThis;

var BASES = { 1: 4, 2: 2, 4: 1, 8: 0.5, 16: 0.25, 32: 0.125, 64: 0.0625, 128: 0.03125 };
var DYN_VEL = { pp: 0.32, p: 0.45, mp: 0.58, mf: 0.7, f: 0.85, ff: 1 };
var EPS = 1e-6;

function quarterNotesPerMinute(score) {
  var unit = /^(1|2|4|8|16|32|64|128)(\.{0,3})$/.exec(String(score.tempoUnit || '4'));
  var tempo = score.tempo == null ? 90 : Number(score.tempo);
  if (!unit || !Number.isFinite(tempo) || tempo <= 0) fail(score.id || 'score', 'invalid tempo or beat unit');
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

var ORNAMENTS = { tr: 1, mord: 1, turn: 1, '.': 1, '>': 1, '-': 1 };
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
      var m = /^(g:)?(\([^)]*\)|[A-G](?:##|bb|#|b|n)?-?\d+|r|R|s|S)(?:\/(\d+)(\.{0,3}))?(~?)(\^?)((?:\+(?:tr|mord|turn|\.|>|-))*)$/.exec(tok);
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
  return model;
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
}

function staffDynamics(model, staff, si) {
  var marks = [], starts = [], segments = [], current = { at: -1, vel: DYN_VEL.mf };
  var expressions = model.score.expressions || {};
  function position(mark) { return model.barStart[mark.bar - 1] + (mark.beat || 0); }
  staff.bars.forEach(function (bar, bi) {
    bar.events.forEach(function (ev) {
      if (ev.dyn) marks.push({ at: model.barStart[bi] + ev.start, vel: DYN_VEL[ev.dyn] });
    });
  });
  (expressions.directions || []).forEach(function (mark) {
    if ((mark.staff || 0) === si && DYN_VEL[mark.dynamic] && Number.isFinite(position(mark))) {
      marks.push({ at: position(mark), vel: DYN_VEL[mark.dynamic] });
    }
  });
  var ramps = (expressions.hairpins || []).filter(function (span) { return (span.staff || 0) === si; })
    .map(function (span) { return { at: position(span.from), end: position(span.to), cresc: span.type === 'crescendo' }; })
    .filter(function (ramp) { return ramp.end > ramp.at + EPS; });
  function level(segment, at) {
    if (segment.end == null) return segment.vel;
    var fraction = Math.min(1, Math.max(0, (at - segment.at) / (segment.end - segment.at)));
    return segment.vel + (segment.target - segment.vel) * fraction;
  }
  marks.concat(ramps).sort(function (a, b) { return a.at - b.at; }).forEach(function (mark) {
    if (mark.end == null) current = mark;
    else {
      var vel = level(current, mark.at);
      var explicit = marks.find(function (entry) { return Math.abs(entry.at - mark.end) < EPS; });
      var target = explicit ? explicit.vel : Math.min(1, Math.max(0.22, vel + (mark.cresc ? 0.13 : -0.13)));
      current = { at: mark.at, end: mark.end, vel: vel, target: target };
    }
    starts.push(mark.at); segments.push(current);
  });
  return function (at) {
    var index = floorIndex(starts, at + EPS);
    return index < 0 ? DYN_VEL.mf : level(segments[index], at);
  };
}

// Notes to sound, in performance time (repeats unrolled): tied notes merge into one long note.
// `start` is the performance beat; `written` is the beat in the printed score.
function playList(model, separateVoices) {
  var out = [], order = model.order || model.barStart.map(function (_, i) { return i; });
  var perfStart = model.perfStart || model.barStart;
  model.staves.forEach(function (st, si) {
    var dynamicAt = staffDynamics(model, st, si);
    order.forEach(function (bi, pos) {
      var off = perfStart[pos] - model.barStart[bi];
      var meter = model.barMeta[bi].ts;
      var pulse = 4 / meter.den * (meter.num > 3 && meter.num % 3 === 0 && meter.den >= 8 ? 3 : 1);
      st.bars[bi].events.forEach(function (ev) {
        if (ev.kind !== 'note' && !ev.graces) return;
        var phase = (ev.start + (bi === 0 && model.pickup ? meter.len - model.pickup : 0)) / pulse;
        var weight = phase < EPS ? 1.035 : Math.abs(phase - Math.round(phase)) < EPS ? 1 : 0.94;
        var vel = dynamicAt(ev.abs) * weight;
        if (ev.orn && ev.orn.indexOf('>') >= 0) vel = Math.min(1, vel * 1.10);
        (ev.graces || []).forEach(function (g, gi, all) {
          var lead = Math.min(0.12, 0.5 / all.length);
          g.pitches.forEach(function (p) {
            out.push({ staff: si, voice: ev.voice, start: Math.max(0, ev.abs + off - lead * (all.length - gi)), dur: lead, midi: p.midi + st.sounding, vel: vel * 0.85, grace: true, written: ev.abs });
          });
        });
        if (ev.kind !== 'note') return;
        ev.pitches.forEach(function (p, pitchIndex) {
          // A tie carried in from the bar written before only counts if that bar was just played.
          if (p.tiedFrom && (p.tiedFromBar === ev.bar || pos === 0 || order[pos - 1] === p.tiedFromBar)) return;
          var dur = ev.dur, cur = ev, tiePos = pos;
          while (cur.tie && cur.tieTo && tiedPitch(cur, p.midi) && cur.tieTo.pitches.some(function (q) { return q.midi === p.midi; })) {
            var target = cur.tieTo;
            if (target.bar !== cur.bar) {
              if (order[tiePos + 1] !== target.bar) break;
              tiePos++;
            }
            dur += (cur.tieWait ? target.abs - (cur.abs + cur.dur) : 0) + target.dur;
            cur = target;
          }
          // Staccato changes the release, not the written rhythm. If a tied
          // chain ends staccato, detach only its final segment.
          if (cur.orn && cur.orn.indexOf('.') >= 0) dur -= cur.dur * 0.5;
          var voiced = pitchIndex === ev.pitches.length - 1 ? vel : vel * 0.92;
          out.push({ staff: si, voice: ev.voice, start: ev.abs + off, dur: dur, midi: p.midi + st.sounding, vel: Math.min(1, voiced), fermata: ev.fermata || cur.fermata, written: ev.abs });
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
      seen[k].dur = Math.max(seen[k].dur, n.dur);
      seen[k].vel = Math.max(seen[k].vel, n.vel);
      seen[k].fermata = seen[k].fermata || n.fermata;
      return false;
    }
    seen[k] = n; return true;
  });
  return out.sort(function (a, b) { return a.start - b.start; });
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

export {
  root, EPS, tiesFrom, barIndexOf, barNumber, keyAlters, playList, floorIndex,
  writtenBeat, perfBeat, parseStaff, prepare, analyse,
};
