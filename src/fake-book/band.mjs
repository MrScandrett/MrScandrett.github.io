import { NAT, EPS, mod, near } from "./pitches.mjs";
import { Q } from "./chords.mjs";

/* ================================================================ band */
var STYLES = {
  swing: { label: 'Swing', meters: [4], feel: 'swing', tip: 'Walking bass on every beat, ride cymbal “spang-a-lang,” piano comping the Charleston rhythm.' },
  twobeat: { label: 'Two-beat (New Orleans)', meters: [4], feel: 'swing', tip: 'Bass on beats 1 and 3, piano and snare on 2 and 4: the march-born feel of early jazz.' },
  rock: { label: 'Rock / pop', meters: [4], feel: 'straight', tip: 'Kick on 1 and 3, snare on 2 and 4, straight eighth notes on the hi-hat and bass.' },
  bossa: { label: 'Bossa nova', meters: [4], feel: 'straight', tip: 'Brazilian groove: a rim-click clave pattern over a two-bar cycle and a root–fifth bass.' },
  ballad: { label: 'Ballad', meters: [3, 4], feel: 'straight', tip: 'Slow and spacious: long bass notes, sustained chords, soft cymbal.' },
  jig: { label: 'Jig (6/8)', meters: [3], feel: 'straight', tip: 'Two pulses per bar, each divided into three eighth notes. Keep the first and fourth eighths grounded.' },
  waltz: { label: 'Waltz', meters: [3], feel: 'straight', tip: 'Oom-pah-pah: bass on 1, chords on 2 and 3.' },
  jazzwaltz: { label: 'Jazz waltz', meters: [3], feel: 'swing', tip: 'A swinging 3/4: walking bass in three, ride pattern, comping on 1 and the “and” of 2.' }
};

function mapBandStyle(rawStyle, meter) {
  var s = (rawStyle || '').toLowerCase().trim();
  if (meter && meter[0] === 6 && meter[1] === 8) return 'jig';
  var is3 = meter && meter[0] === 3;
  if (is3) {
    if (s.indexOf('swing') >= 0 || s.indexOf('jazz') >= 0) return 'jazzwaltz';
    if (s.indexOf('ballad') >= 0 || s.indexOf('slow') >= 0) return 'ballad';
    return 'waltz';
  }
  if (s.indexOf('bossa') >= 0 || s.indexOf('latin') >= 0 || s.indexOf('samba') >= 0 || s.indexOf('bolero') >= 0 || s.indexOf('rhumba') >= 0 || s.indexOf('cha') >= 0) return 'bossa';
  if (s.indexOf('ballad') >= 0 || s.indexOf('slow') >= 0) return 'ballad';
  if (s.indexOf('two-beat') >= 0 || s.indexOf('twobeat') >= 0 || s.indexOf('trad') >= 0 || s.indexOf('new orleans') >= 0 || s.indexOf('dixie') >= 0) return 'twobeat';
  if (s.indexOf('rock') >= 0 || s.indexOf('pop') >= 0 || s.indexOf('funk') >= 0 || s.indexOf('even') >= 0 || s.indexOf('straight') >= 0 || s.indexOf('fusion') >= 0 || s.indexOf('disco') >= 0) return 'rock';
  return 'swing';
}

function defaultTempo(rawStyle, meter) {
  var b = mapBandStyle(rawStyle, meter);
  if (b === 'ballad') return 72;
  if (b === 'bossa') return 130;
  if (b === 'rock') return 110;
  if (b === 'twobeat') return 180;
  if (b === 'waltz') return 110;
  if (b === 'jazzwaltz') return 130;
  return 120;
}

function restBarFor(mLen) {
  var tokens = [[4, 'rw'], [3, 'rh.'], [2, 'rh'], [1.5, 'rq.'], [1, 'rq'], [0.75, 're.'], [0.5, 're'], [0.25, 'rs']];
  var out = [], rem = mLen;
  while (rem > EPS) {
    var pick = null;
    for (var ti = 0; ti < tokens.length; ti++) {
      if (tokens[ti][0] <= rem + EPS) { pick = tokens[ti]; break; }
    }
    if (!pick) break;
    out.push(pick[1]);
    rem -= pick[0];
  }
  return out.join(' ') || 'rw';
}

function songToTune(song) {
  var id = 'import-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  var M = song.meter[0] * 4 / song.meter[1];
  var restToken = restBarFor(M);
  var melody = new Array(song.bars.length).fill(restToken).join(' | ');
  var sectionsByBar = {};
  var chordBars = [];
  song.bars.forEach(function (bar, bi) {
    var barNum = bi + 1;
    if (bar.section) sectionsByBar[barNum] = bar.section;
    var toks = [];
    (bar.chords || []).forEach(function (c) {
      if (!c.root) return;
      var s = c.root + (c.quality || '');
      if (c.bass) s += '/' + c.bass;
      if (c.beats && c.beats !== M) s += ':' + c.beats;
      toks.push(s);
    });
    chordBars.push(toks.join(' ') || (chordBars.length ? chordBars[chordBars.length - 1] : 'C'));
  });
  var chords = chordBars.join(' | ');
  var band = mapBandStyle(song.style, song.meter);
  var tempo = song.bpm > 0 ? Math.max(40, Math.min(240, song.bpm)) : defaultTempo(song.style, song.meter);
  return {
    id: id,
    title: song.title || 'Untitled',
    composer: song.composer || 'Unknown composer',
    year: 'Imported iReal chart',
    style: song.style || 'Swing',
    level: 'Imported',
    key: song.key || 'C',
    mode: song.minor ? 'minor' : 'major',
    meter: song.meter || [4, 4],
    tempo: tempo,
    band: band,
    feel: STYLES[band] ? STYLES[band].feel : 'swing',
    pickup: 0,
    melody: melody,
    chords: chords,
    bars: song.bars.length,
    sectionsByBar: sectionsByBar,
    chordsOnly: true,
    imported: true,
    about: (song.sections ? 'Form: ' + song.sections + '. ' : '') + song.bars.length + ' bars unrolled from iReal Pro chart.',
    source: 'Imported iReal Pro chord chart (kept in this browser only).'
  };
}

// A MusicXML score (fake-book-musicxml.js has already turned it into fake-book notation).
function musicxmlToTune(song, fileName) {
  var format = song.format || 'MusicXML';
  var M = song.meter[0] * 4 / song.meter[1], meterFor = M === 3 ? [3, 4] : [4, 4];
  var band = song.style ? mapBandStyle(song.style, meterFor) : (M === 3 ? 'waltz' : 'rock');
  var tempo = song.tempo > 0 ? Math.max(40, Math.min(240, song.tempo)) : defaultTempo(band, meterFor);
  var title = song.title || ((fileName || '').replace(/\.(musicxml|mxl|xml|gtp)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Untitled') + (song.part ? ' · Part ' + song.part : '');
  return {
    id: 'import-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    title: title,
    composer: song.composer || 'Unknown composer',
    year: 'Imported ' + format + ' score',
    style: song.style || STYLES[band].label,
    level: 'Imported',
    key: song.key,
    mode: song.minor ? 'minor' : 'major',
    meter: song.meter,
    tempo: tempo,
    band: band,
    feel: STYLES[band].feel,
    pickup: song.pickup,
    melody: song.melody,
    chords: song.chords,
    bars: song.bars,
    staves: song.score && song.score.musicxml ? Object.assign({ treble: null }, song.staves) : song.staves,
    lyrics: song.lyrics || undefined,
    keyChanges: song.keyChanges && song.keyChanges.length ? song.keyChanges : undefined,
    score: song.score,
    guitarPro: song.guitarPro,
    sectionsByBar: song.sectionsByBar,
    imported: true,
    about: song.bars + ' bars from a ' + format + ' score' + (song.unrolled ? ', with its repeats played out in order' : '') + '. ' + song.warnings.join(' '),
    source: 'Imported ' + format + ' score (kept in this browser only).'
  };
}

var DRUMS = {
  swing: [['ride', [0, 0.55], [1, 0.5], [1.5, 0.32], [2, 0.55], [3, 0.5], [3.5, 0.32]], ['hat', [1, 0.4], [3, 0.4]], ['kick', [0, 0.16], [1, 0.12], [2, 0.16], [3, 0.12]]],
  twobeat: [['kick', [0, 0.6], [2, 0.55]], ['snare', [1, 0.42], [3, 0.42]], ['hat', [0, 0.3], [0.5, 0.18], [1, 0.3], [1.5, 0.18], [2, 0.3], [2.5, 0.18], [3, 0.3], [3.5, 0.18]]],
  rock: [['kick', [0, 0.8], [2, 0.75], [2.5, 0.5]], ['snare', [1, 0.7], [3, 0.7]], ['hat', [0, 0.38], [0.5, 0.24], [1, 0.38], [1.5, 0.24], [2, 0.38], [2.5, 0.24], [3, 0.38], [3.5, 0.24]]],
  bossa: [['kick', [0, 0.45], [1.5, 0.3], [2, 0.45], [3.5, 0.3]], ['hat', [0, 0.22], [0.5, 0.16], [1, 0.22], [1.5, 0.16], [2, 0.22], [2.5, 0.16], [3, 0.22], [3.5, 0.16]]],
  ballad4: [['ride', [0, 0.28], [1, 0.22], [2, 0.28], [3, 0.22]], ['kick', [0, 0.3]], ['rim', [2, 0.28]]],
  ballad3: [['ride', [0, 0.28], [1, 0.2], [2, 0.2]], ['kick', [0, 0.3]]],
  jig: [['kick', [0, 0.5], [1.5, 0.34]], ['hat', [0, 0.32], [0.5, 0.18], [1, 0.18], [1.5, 0.3], [2, 0.18], [2.5, 0.18]]],
  waltz: [['kick', [0, 0.55]], ['hat', [1, 0.35], [2, 0.35]], ['snare', [1, 0.12], [2, 0.12]]],
  jazzwaltz: [['ride', [0, 0.5], [1, 0.45], [1.5, 0.3], [2, 0.45]], ['hat', [1, 0.35]], ['kick', [0, 0.18]]]
};
var BOSSA_RIM = [[0, 1.5, 3], [1, 2.5]];
var COMP = {
  swing: [[0, 0.9], [1.5, 0.4]], twobeat: [[1, 0.45], [3, 0.45]], rock: [[0, 0.8], [1, 0.8], [2, 0.8], [3, 0.8]],
  jig: [[1.5, 1.2]], waltz: [[1, 0.6], [2, 0.6]], jazzwaltz: [[0, 0.8], [1.5, 0.4]]
};
// The bass goes no higher than E3, so it never climbs into the chords, which start at G3.
function nearestBass(pc, prev) {
  var best = null;
  for (var m = 36; m <= 52; m++) if (mod(m, 12) === pc && (best === null || Math.abs(m - prev) < Math.abs(best - prev))) best = m;
  return best;
}
function bandBars(style, chords, voicings, M, fromBar, toBar) {
  var evs = [], prevBass = 43;
  var cIndex = function (t) { for (var i = chords.length - 1; i >= 0; i--) if (chords[i].start <= t + EPS) return i; return 0; };
  var rootPc = function (c) { return mod(NAT[c.root.l] + c.root.a, 12); };
  var bassPc = function (c) { var b = c.bass || c.root; return mod(NAT[b.l] + b.a, 12); };
  var tones = function (c) { return Q[c.q].iv.map(function (iv) { return mod(rootPc(c) + iv, 12); }); };
  var fifth = function (c) { var i = Q[c.q].lo.indexOf(4); return i < 0 ? bassPc(c) : tones(c)[i]; };
  var bass = function (t, pc, dur, vel) { var m = nearestBass(pc, prevBass); prevBass = m; evs.push({ t: t, kind: 'bass', m: m, dur: dur, vel: vel }); };
  var comp = function (t, dur, vel) { var ci = cIndex(t); evs.push({ t: t, kind: 'pno', ms: voicings[ci], dur: dur, vel: vel, ci: ci }); };
  var drumSet = style === 'ballad' ? (M === 3 ? 'ballad3' : 'ballad4') : style;
  for (var bar = fromBar; bar <= toBar; bar++) {
    var b0 = (bar - 1) * M;
    (DRUMS[drumSet] || []).forEach(function (row) {
      for (var i = 1; i < row.length; i++) if (row[i][0] < M - EPS) evs.push({ t: b0 + row[i][0], kind: 'drum', name: row[0], vel: row[i][1] });
    });
    if (style === 'bossa') BOSSA_RIM[(bar - 1) % 2].forEach(function (p) { evs.push({ t: b0 + p, kind: 'drum', name: 'rim', vel: 0.5 }); });
    if (bar === fromBar && style !== 'ballad' && style !== 'waltz') evs.push({ t: b0, kind: 'drum', name: 'crash', vel: 0.35 });

    if (style === 'swing' || style === 'jazzwaltz') {
      for (var bt = 0; bt < M; bt++) {
        var t = b0 + bt, ci = cIndex(t), c = chords[ci], endT = toBar * M;
        var inside = chords[ci + 1] && chords[ci + 1].start < endT - EPS;
        var nxt = inside ? chords[ci + 1] : chords[cIndex((fromBar - 1) * M)];   // loop wraps to the first chord
        var nextStart = inside ? nxt.start : endT;
        var vel = bt === 0 ? 0.85 : 0.7;
        if (near(c.start, t)) bass(t, bassPc(c), 0.95, vel);
        else if (t + 1 >= nextStart - EPS) {
          var target = nearestBass(bassPc(nxt), prevBass);
          evs.push({ t: t, kind: 'bass', m: target + (prevBass > target ? 1 : -1), dur: 0.95, vel: vel }); prevBass = target + (prevBass > target ? 1 : -1);
        } else {
          var opts2 = tones(c).slice(1).map(function (pc) { return nearestBass(pc, prevBass); }).filter(function (m) { return m !== prevBass; });
          opts2.sort(function (a, b2) { return Math.abs(a - prevBass) - Math.abs(b2 - prevBass); });
          var m2 = opts2[0] || prevBass + 2; evs.push({ t: t, kind: 'bass', m: m2, dur: 0.95, vel: vel }); prevBass = m2;
        }
      }
    } else if (style === 'jig') {
      var cj = chords[cIndex(b0)];
      bass(b0, bassPc(cj), 1.35, 0.8);
      var cj2 = chords[cIndex(b0 + 1.5)];
      bass(b0 + 1.5, near(cj2.start, b0) && !cj2.bass ? fifth(cj2) : bassPc(cj2), 1.35, 0.62);
    } else if (style === 'twobeat') {
      [0, 2].forEach(function (p) { var c = chords[cIndex(b0 + p)]; bass(b0 + p, p && near(c.start, b0) && !c.bass ? fifth(c) : bassPc(c), 1.8, 0.8); });
    } else if (style === 'rock') {
      for (var e8 = 0; e8 < M * 2; e8++) { var c8 = chords[cIndex(b0 + e8 / 2)]; bass(b0 + e8 / 2, bassPc(c8), 0.45, e8 % 2 ? 0.55 : 0.75); }
    } else if (style === 'bossa') {
      [[0, 1.4, 0], [1.5, 0.45, 2], [2, 1.4, 2], [3.5, 0.45, 0]].forEach(function (s) { var c = chords[cIndex(b0 + s[0])]; bass(b0 + s[0], s[2] && !c.bass ? fifth(c) : bassPc(c), s[1], 0.75); });
    } else if (style === 'waltz') {
      var cw = chords[cIndex(b0)]; bass(b0, (bar - fromBar) % 2 && !cw.bass ? fifth(cw) : bassPc(cw), 0.9, 0.8);
    } else if (style === 'ballad') {
      chords.forEach(function (c) { if (c.start >= b0 - EPS && c.start < b0 + M - EPS) { bass(c.start, bassPc(c), Math.min(c.dur, M) - 0.1, 0.7); if (c.dur >= 4 - EPS && !c.bass) bass(c.start + 2, fifth(c), 1.9, 0.55); } });
    }

    if (style === 'bossa') BOSSA_RIM[(bar - 1) % 2].forEach(function (p) { comp(b0 + p, 0.45, 0.5); });
    else if (style === 'ballad') chords.forEach(function (c) { if (c.start >= b0 - EPS && c.start < b0 + M - EPS) comp(c.start, c.dur - 0.05, 0.5); });
    else (COMP[style] || []).forEach(function (h) { if (h[0] < M - EPS) comp(b0 + h[0], h[1], 0.55); });
  }
  var lo = (fromBar - 1) * M, hi = toBar * M;
  chords.forEach(function (c) {
    if (c.start < lo - EPS || c.start >= hi - EPS) return;
    if (!evs.some(function (e) { return e.kind === 'pno' && near(e.t, c.start); })) comp(c.start, Math.min(.75, c.dur * .9), .5);
    if (!evs.some(function (e) { return e.kind === 'bass' && near(e.t, c.start); })) {
      evs.push({ t: c.start, kind: 'bass', m: nearestBass(bassPc(c), 43), dur: Math.min(.9, c.dur * .9), vel: .7 });
    }
  });
  evs.forEach(function (e) {
    if (e.kind !== 'pno' && e.kind !== 'bass') return;
    var ci = cIndex(e.t), c = chords[ci];
    var end = Math.min(hi, c.start + c.dur, chords[ci + 1] ? chords[ci + 1].start : hi);
    e.dur = Math.min(e.dur, Math.max(0, end - e.t));
  });
  return evs;
}

export { STYLES, mapBandStyle, restBarFor, songToTune, musicxmlToTune, DRUMS, BOSSA_RIM, bandBars };
