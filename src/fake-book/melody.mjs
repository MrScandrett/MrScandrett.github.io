import { LETTERS, DUR, EPS, mod, near, pitch, parseKey, keySig, keyAcc } from "./pitches.mjs";
import { chordTones, chordAt, NOTE_RE, REST_RE, parseChordBar } from "./chords.mjs";

function parseTune(raw, services = globalThis.window) {
  var t = {
    raw: raw, id: raw.id, key: parseKey(raw.key, raw.mode === 'minor'),
    M: raw.meter[0] * 4 / raw.meter[1], meter: raw.meter, pickup: raw.pickup || 0,
    chordsOnly: !!raw.chordsOnly, sectionsByBar: raw.sectionsByBar || {}
  };
  t.hasSections = Object.keys(t.sectionsByBar).length > 0;
  var groups = raw.melody.split('|').map(function (s) { return s.trim(); }).filter(Boolean);
  var events = [], time = -t.pickup, tieOpen = null;
  groups.forEach(function (g, gi) {
    var barStart = time;
    g.split(/\s+/).forEach(function (tok) {
      var m = NOTE_RE.exec(tok), d, p = null, tie = false;
      if (m) {
        d = DUR[m[4]] * (m[5] ? 2 / 3 : 1) * (m[6] ? 1.5 : 1);
        var a = { '': 0, '#': 1, '##': 2, 'b': -1, 'bb': -2 }[m[2] || ''];
        p = pitch(Number(m[3]) * 7 + LETTERS.indexOf(m[1]), a);
        tie = !!m[7];
      } else if ((m = REST_RE.exec(tok))) {
        d = DUR[m[1]] * (m[2] ? 2 / 3 : 1) * (m[3] ? 1.5 : 1);
      } else {
        throw new Error(raw.id + ': bad token "' + tok + '"');
      }
      if (tieOpen && p && tieOpen.p.midi === p.midi) {
        tieOpen.dur += d;
      } else {
        tieOpen = null;
        events.push({ start: time, dur: d, p: p, src: events.length });
      }
      if (tie && p) tieOpen = events[events.length - 1];
      else if (!tie) tieOpen = null;
      time += d;
    });
    var want = raw.score ? raw.score.bars[gi].len : (gi === 0 && t.pickup ? t.pickup : t.M);
    if (!near(time - barStart, want)) console.warn('[fake-book] ' + raw.id + ' bar ' + (t.pickup ? gi : gi + 1) + ' has ' + (time - barStart) + ' beats');
  });
  t.events = events;
  t.scoreBars = raw.score && raw.score.bars;
  t.bars = t.scoreBars ? raw.bars : Math.round(time / t.M);
  t.len = t.scoreBars ? time : t.bars * t.M;

  var chords = [];
  raw.chords.split('|').forEach(function (bar, bi) {
    chords.push.apply(chords, parseChordBar(bar, t, bi + 1));
  });
  t.chords = chords;
  // Extra staves from an imported score: a bass-clef staff and tablature ({s, d, n: 'C3 E3', f: [[string, fret]]}).
  t.staves = {};
  var ACC_OF = { '': 0, '#': 1, '##': 2, 'b': -1, 'bb': -2 };
  var notesOf = function (str) {
    return String(str || '').split(/\s+/).filter(Boolean).map(function (tok) {
      var m = /^([A-G])(##|bb|#|b)?(\d)$/.exec(tok);
      if (!m) throw new Error(raw.id + ': bad staff note "' + tok + '"');
      return pitch(Number(m[3]) * 7 + LETTERS.indexOf(m[1]), ACC_OF[m[2] || '']);
    });
  };
  var st = raw.staves || {};
  // Saved staves keep times to 4 decimals (0.3333), which no longer reads as a triplet: snap to the 1/24-beat grid
  // (sixteenths, thirty-seconds and every triplet value) when the stored time is within rounding error of it.
  var snap = function (x) { var r = Math.round(x * 24) / 24; return Math.abs(r - x) < 0.0006 ? r : x; };
  var treble = st.treble;
  // Earlier imports already saved the original MusicXML, so they can recover the written chord stacks.
  if (treble === undefined && raw.score && raw.score.musicxml && services?.FakeBookMusicXML) {
    try { treble = services.FakeBookMusicXML.parseScore(raw.score.musicxml).staves.treble; }
    catch (err) { /* Keep opening the saved lead sheet if the original cannot be read. */ }
    raw.staves = Object.assign({}, st, { treble: treble || null });
  }
  if (treble && treble.events.length) {
    t.staves.treble = treble.events.map(function (e) { return { start: snap(e.s), dur: snap(e.d), ps: notesOf(e.n) }; });
  }
  if (st.bass && st.bass.events && st.bass.events.length) {
    t.staves.bass = { label: st.bass.label || '', events: st.bass.events.map(function (e) { return { start: snap(e.s), dur: snap(e.d), ps: notesOf(e.n) }; }) };
  }
  if (st.voice2 && st.voice2.events && st.voice2.events.length) {
    t.staves.voice2 = { events: st.voice2.events.map(function (e) { return { start: snap(e.s), dur: snap(e.d), ps: notesOf(e.n) }; }) };
  }
  if (st.tab && st.tab.events && st.tab.events.length) {
    t.staves.tab = {
      label: st.tab.label || '', lines: st.tab.lines || 6, tuning: st.tab.tuning, capo: st.tab.capo || 0,
      events: st.tab.events.map(function (e) { return { start: snap(e.s), dur: snap(e.d), f: (e.f || []).filter(function (sf) { return sf[0] >= 1 && sf[0] <= (st.tab.lines || 6); }) }; })
    };
  }
  // Performance marks from the score, by onset (concert time, so they survive transposing and re-fingering):
  // pick/strum direction (st: d ⊓ / u V), rolled chord (ar: u = low note first) and grace notes (g) with
  // their diatonic step from the top note they lead into.
  t.marks = null;
  ((st.tab && st.tab.events) || (treble && treble.events) || []).forEach(function (e) {
    if (!e.st && !e.ar && !(e.g && e.g.length)) return;
    var mk = { st: e.st || null, ar: e.ar || null, g: null }, top = notesOf(e.n).pop();
    if (e.g && e.g.length) mk.g = e.g.map(function (g) {
      var gp = notesOf(g.n)[0];
      return { d: gp && top ? gp.dia - top.dia : 0, f: g.f || null, sl: !!g.sl };
    });
    (t.marks = t.marks || {})[snap(e.s).toFixed(3)] = mk;
  });
  t.dynamics = raw.score && raw.score.dynamics ? raw.score.dynamics.filter(function (d) { return /^[pmfsrnz]+$/.test(d.mark); }) : [];
  t.firstSound = raw.score && raw.score.notes && raw.score.notes.length ? Math.min.apply(null, raw.score.notes.map(function (n) { return n.start; })) : null;
  // Every note of a guitar part that came without tab (the fake book works the tab out).
  if (st.gtr && st.gtr.events && st.gtr.events.length) {
    t.staves.gtr = { written: st.gtr.written || 0, events: st.gtr.events.map(function (e) { return { start: e.s, dur: e.d, ps: notesOf(e.n) }; }) };
  }
  // Key changes worked out from the notes; labelled on the sheet in whatever key it's shown in.
  t.baseSections = raw.sectionsByBar || {};
  t.keyChanges = (raw.keyChanges || []).map(function (k) { return { bar: k.bar, key: parseKey(k.key, k.minor) }; });
  t.lyrics = services?.FakeBookLyrics?.forTune(raw) ?? null;
  return t;
}

/* ================================================================ melody tools */
function clone(ev) { return ev.map(function (e) { return { start: e.start, dur: e.dur, p: e.p, src: e.src }; }); }
function diatonic(dia, sig) { return pitch(dia, keyAcc(sig, mod(dia, 7))); }

var MELODY = {
  original: {
    label: 'As written', short: 'The original tune',
    tip: 'The tune exactly as it was first written down.',
    fn: function (ev) { return ev; }
  },
  inversion: {
    label: 'Upside down', short: 'Steps up become steps down',
    term: 'melodic inversion',
    tip: 'Melodic inversion: every step up becomes a step down, mirrored around the first note and kept in the key.',
    fn: function (ev, t) {
      var sig = keySig(t.key), first = ev.filter(function (e) { return e.p; })[0];
      if (!first) return ev;
      var axis = first.p.dia;
      return ev.map(function (e) {
        if (!e.p) return e;
        var rel = e.p.a - keyAcc(sig, e.p.l), nd = 2 * axis - e.p.dia;
        var na = Math.max(-2, Math.min(2, keyAcc(sig, mod(nd, 7)) - rel));
        return { start: e.start, dur: e.dur, p: pitch(nd, na), src: e.src };
      });
    }
  },
  retrograde: {
    label: 'Backwards', short: 'Last note first, same rhythm',
    term: 'retrograde',
    tip: 'Retrograde: the pitches in reverse order, last note first. The rhythm and chords stay where they were.',
    fn: function (ev) {
      var ps = ev.filter(function (e) { return e.p; }).map(function (e) { return e.p; }).reverse(), i = 0;
      return ev.map(function (e) { return e.p ? { start: e.start, dur: e.dur, p: ps[i++], src: e.src } : e; });
    }
  },
  passing: {
    label: 'Passing tones', short: 'Adds steps between notes',
    tip: 'Long notes give up their last half beat to a new note that walks by step into the next note.',
    fn: function (ev, t) {
      var sig = keySig(t.key), out = [];
      ev.forEach(function (e, i) {
        var n = ev[i + 1];
        if (!e.p || !n || !n.p || e.dur < 1 - EPS || !near(n.start, e.start + e.dur) || mod(e.start * 2, 1) > EPS) { out.push(e); return; }
        var dir = Math.sign(n.p.dia - e.p.dia);
        var nd = dir === 0 ? n.p.dia + 1 : n.p.dia - dir;
        if (nd === e.p.dia) nd = n.p.dia + dir;          // already a step: overshoot and fall back
        out.push({ start: e.start, dur: e.dur - 0.5, p: e.p, src: e.src });
        out.push({ start: e.start + e.dur - 0.5, dur: 0.5, p: diatonic(nd, sig), src: e.src });
      });
      return out;
    }
  },
  skeleton: {
    label: 'Skeleton', short: 'Strong-beat notes only',
    tip: 'Only the notes sounding on the strong beats survive, each held until the next strong beat. The bones of the tune.',
    fn: function (ev, t) {
      var g = t.M === 3 ? 3 : 2, out = ev.filter(function (e) { return e.start < 0; });
      for (var s = 0; s < t.len - EPS; s += g) {
        var e = null;
        for (var i = 0; i < ev.length; i++) if (ev[i].start <= s + EPS && ev[i].start + ev[i].dur > s + EPS) { e = ev[i]; break; }
        var prev = out[out.length - 1];
        if (prev && e && e.p && prev.p && prev.start >= 0 && prev.src === e.src) { prev.dur += g; continue; }
        out.push({ start: s, dur: Math.min(g, t.len - s), p: e ? e.p : null, src: e ? e.src : -1 });
      }
      return out;
    }
  },
  chordtones: {
    label: 'Chord tones', short: 'Notes snap to the chord',
    tip: 'Every note moves to the nearest note of the chord above it. Jazz players call this “making the changes.”',
    fn: function (ev, t) {
      return ev.map(function (e) {
        if (!e.p || e.start < 0) return e;
        var c = chordAt(t.chords, e.start), best = null;
        if (!c) return e;
        chordTones(c).forEach(function (tn) {
          for (var o = e.p.o - 1; o <= e.p.o + 1; o++) {
            var p = pitch(o * 7 + tn.l, tn.a), d = Math.abs(p.midi - e.p.midi);
            if (!best || d < best.d || (d === best.d && p.midi > best.p.midi)) best = { p: p, d: d };
          }
        });
        return { start: e.start, dur: e.dur, p: best.p, src: e.src };
      });
    }
  }
};

/* ================================================================ rhythm tools */
function barRel(t, s) { return s - Math.floor((s + EPS) / t.M) * t.M; }
function pairs(ev, t, f) {
  var out = clone(ev);
  for (var i = 0; i < out.length - 1; i++) {
    var a = out[i], b = out[i + 1], d = a.dur;
    if (!a.p || !b.p || !near(b.dur, d) || !(near(d, 1) || near(d, 0.5)) || !near(b.start, a.start + d)) continue;
    var rel = barRel(t, a.start);
    if (mod(rel + EPS, 2 * d) > 2 * EPS || rel + 2 * d > t.M + EPS) continue;
    a.dur = d * f; b.start = a.start + d * f; b.dur = d * (2 - f); i++;
  }
  return out;
}
var RHYTHM = {
  written: { label: 'As written', short: 'The original rhythm', tip: 'The rhythm as written.', fn: function (ev) { return ev; } },
  longshort: {
    label: 'Long–short', short: 'Even pairs turn bouncy',
    tip: 'Pairs of even notes become dotted: long-short, long-short. A bouncier, marching feel.',
    fn: function (ev, t) { return pairs(ev, t, 1.5); }
  },
  shortlong: {
    label: 'Short–long', short: 'The “Scotch snap”',
    tip: 'Pairs flip to short-long. Scottish fiddlers call this the “Scotch snap.”',
    fn: function (ev, t) { return pairs(ev, t, 0.5); }
  },
  push: {
    label: 'Push the beat', short: 'Beats 1 and 3 come early',
    term: 'syncopation',
    tip: 'Notes that land on beats 1 and 3 arrive half a beat early and tie over. This is syncopation, the push behind jazz, pop and Latin music.',
    fn: function (ev, t) {
      var out = clone(ev);
      for (var i = 1; i < out.length; i++) {
        var e = out[i], pr = out[i - 1];
        if (!e.p || e.start < t.M - EPS) continue;
        var rel = barRel(t, e.start);
        if (!(rel < EPS || (t.M === 4 && near(rel, 2)))) continue;
        if (!near(pr.start + pr.dur, e.start) || pr.dur < 1 - EPS) continue;
        pr.dur -= 0.5; e.start -= 0.5; e.dur += 0.5;
      }
      return out;
    }
  },
  drive: {
    label: 'Eighth-note drive', short: 'Long notes become a stream',
    tip: 'Every long note is re-struck as a stream of eighth notes on the same pitch: rock and fiddle energy.',
    fn: function (ev) {
      var out = [];
      ev.forEach(function (e) {
        if (!e.p || e.dur < 1 - EPS || mod(e.start * 2, 1) > EPS || mod(e.dur * 2, 1) > EPS) { out.push(e); return; }
        for (var s = 0; s < e.dur - EPS; s += 0.5) out.push({ start: e.start + s, dur: 0.5, p: e.p, src: e.src });
      });
      return out;
    }
  }
};

export { parseTune, clone, MELODY, RHYTHM };
