// ── Mix plan ──────────────────────────────────────────────────────────────
// Pure (no Web Audio): decides each staff's channel strip, the way a recording engineer
// sets up an orchestra, so inner and quiet parts stay audible in a big score.
//
//   seat     pan from the divided seating these composers wrote for (first violins left,
//            seconds right, violas right of centre, cellos left of centre, basses in the
//            middle, winds in the middle, horns left, trumpets right, soloists front and
//            centre), so parts that share a register, like two violin lines a third apart,
//            come from different places and the ear can follow each one. Measured on
//            rendered stems, this seating did more for audibility than any level change.
//   balance  dB per family, from rendering the pioneer lessons' orchestral scores stem by
//            stem: horns and trumpets were the most buried parts, then both violin
//            sections and the flutes; soloists (and a concertino) step forward
//   density  a staff playing chords is turned down against one playing a single line
//   eq       a high-pass under each part's lowest note (clears low rumble from upper parts)
//            and a presence lift on first violins, soloists, harp and voices
//   doubled  a note struck on two staves with the same recording (Violin I + violino
//            piccolo, cello + continuo) sums to +6 dB; the second copy is played softer
//
// Passage-by-passage fader riding was tried and dropped: within a few dB it changed nothing
// measurable, and a bigger ride flattens the composer's dynamics.
//
// Levels are normalized so the mix as a whole is as loud as before: only the balance moves.
// A score can adjust one staff with `mix: { db, pan }` (db added, pan replaces the seat).

var FAMILIES = {
  //            pan    dB    presence [Hz, dB]
  violin1:    [-0.50,  2.5, [3000, 1.5]],
  violin2:    [ 0.45,  2.5, null],
  viola:      [ 0.20,  1.0, null],
  cello:      [-0.28,  0.5, null],
  continuo:   [-0.15,  0.0, null],
  bass:       [ 0.08, -1.0, null],
  flute:      [-0.12,  2.0, null],
  recorder:   [-0.15,  3.0, null],
  oboe:       [ 0.12,  1.5, null],
  clarinet:   [-0.20,  1.0, null],
  bassoon:    [ 0.20,  1.5, null],
  sax:        [ 0.05,  0.0, null],
  horn:       [-0.32,  1.0, null],
  trumpet:    [ 0.30,  1.5, null],
  timpani:    [ 0.00,  1.5, null],
  xylophone:  [ 0.40,  0.0, null],
  harp:       [-0.60,  2.0, [2500, 1.0]],
  keys:       [-0.10,  0.0, null],
  voiceHigh:  [-0.22,  1.0, [3000, 1.5]],
  voiceLow:   [ 0.22,  1.0, [1800, 1.5]],
  other:      [ 0.00,  0.0, null],
};
var SOLO_DB = 3, DOUBLED_VELOCITY = 0.55;

function family(staff, sample, violins) {
  var label = staff.label || '', name = sample || staff.instrument || '';
  if (/\b(soprano|alto|treble)/i.test(label)) return 'voiceHigh';
  if (/\b(tenor|baritone|basses|choir|chorus|voice|vocal)/i.test(label)) return 'voiceLow';
  if (/piano|organ|ePiano/.test(name) || (!/cello|bass|viol/.test(name) && /harpsichord|piano|organ|cembalo|keyboard/i.test(label))) return 'keys';
  if (/recorder/i.test(label)) return 'recorder';
  if (/continuo|basso\b/i.test(label) && /cello/.test(name)) return 'continuo';
  if (/violone|double bass|contrabass|bass(es)?$/i.test(label) || /contrabass/.test(name)) return 'bass';
  if (/viola/.test(name) || /viola/i.test(label)) return 'viola';
  if (/cello/.test(name)) return 'cello';
  if (/violin|strings/.test(name)) {
    return /\b(ii|2)\b|second/i.test(label) && violins > 1 ? 'violin2' : 'violin1';
  }
  var direct = ['flute', 'oboe', 'clarinet', 'bassoon', 'sax', 'horn', 'trumpet', 'timpani', 'xylophone', 'harp'];
  for (var i = 0; i < direct.length; i++) if (name.indexOf(direct[i]) === 0) return direct[i];
  if (/pluck|bass|guitar/.test(name)) return 'harp';
  return 'other';
}

function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

// notes: playList(model). sampleOf(staffIndex) → the recording bank the staff plays.
function planMix(model, notes, sampleOf) {
  var staves = model.staves, n = staves.length, scoreStaves = (model.score && model.score.staves) || [];
  var samples = staves.map(function (_, i) { return sampleOf ? sampleOf(i) : staves[i].instrument; });
  var violinStaves = samples.filter(function (s) { return /violin|strings/.test(s || ''); }).length;
  var stats = staves.map(function () { return { count: 0, low: 128, busy: 0, span: 0 }; });
  var edges = staves.map(function () { return []; });
  notes.forEach(function (note) {
    if (note.grace) return;
    var st = stats[note.staff];
    st.count++; st.low = Math.min(st.low, note.midi);
    edges[note.staff].push([note.start, 1], [note.start + note.dur, -1]);
  });
  // Time-weighted polyphony while the staff sounds: 1 for a single line, ~3 for block triads.
  edges.forEach(function (list, i) {
    list.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var depth = 0, last = 0;
    list.forEach(function (e) {
      if (depth > 0) { stats[i].busy += depth * (e[0] - last); stats[i].span += e[0] - last; }
      depth += e[1]; last = e[0];
    });
  });

  // Exact doublings: same onset, pitch and recording on two staves.
  var seen = {}, doubled = 0;
  notes.forEach(function (note) {
    if (note.grace) return;
    var key = Math.round(note.start * 960) + ':' + note.midi + ':' + samples[note.staff];
    if (key in seen && seen[key] !== note.staff) { note.dupOf = seen[key]; doubled++; }
    else { seen[key] = note.staff; delete note.dupOf; }
  });

  var ensemble = n >= 3, big = n >= 5;
  var oneInstrument = samples.every(function (s) { return s === samples[0]; });
  var fams = staves.map(function (st, i) { return family(st, samples[i], violinStaves); });
  var solos = staves.map(function (st) { return /solo|concertino|obbligato|principal/i.test(st.label || ''); });
  var soloCount = solos.filter(Boolean).length, soloSeen = 0;
  var familyCount = {}, familySeen = {};
  fams.forEach(function (f, i) { if (!solos[i]) familyCount[f] = (familyCount[f] || 0) + 1; });

  var strips = staves.map(function (st, i) {
    var fam = fams[i], spec = FAMILIES[fam], s = stats[i];
    // pan null: the strip is not placed at all (one staff, or a single piano or organ).
    // stereo: the section-string and timpani recordings are stereo (see the instrument manifest).
    var strip = { family: fam, solo: solos[i], db: 0, pan: null, highpass: 0, eq: [], stereo: /-section$|^timpani$/.test(samples[i] || '') };
    if (!ensemble) {
      // A piano (or organ) on two or three staves stays as recorded; a duo gets a little spread.
      if (n > 1 && !oneInstrument) strip.pan = -0.25 * (1 - 2 * i / (n - 1));
      return strip;
    }
    if (solos[i]) {
      // Soloists stand at the front; several (a concerto grosso's concertino) spread a little.
      strip.pan = soloCount > 1 ? (soloSeen++ - (soloCount - 1) / 2) * 0.16 : 0;
      strip.db = SOLO_DB + Math.max(0, spec[1]) * 0.5;
      strip.eq.push({ type: 'peaking', freq: 2800, q: 0.8, gain: 2 });
    } else {
      var k = familySeen[fam] = (familySeen[fam] || 0) + 1, m = familyCount[fam];
      strip.pan = spec[0] + (m > 1 ? (k - 1 - (m - 1) / 2) * 0.12 : 0);
      if (fam === 'violin1' && violinStaves === 1) strip.pan = -0.45;
      strip.db = spec[1];
      if (big && spec[2]) strip.eq.push({ type: 'peaking', freq: spec[2][0], q: 0.9, gain: spec[2][1] });
    }
    // Small ensembles sit narrower: a trio spread across the whole field sounds disjointed.
    if (!big) strip.pan *= 0.7;
    strip.pan = Math.max(-0.8, Math.min(0.8, strip.pan));
    var poly = s.span > 0 ? s.busy / s.span : 1;
    strip.db -= 4.5 * Math.log10(Math.max(1, poly));
    if (s.count) {
      var lowBass = /bass|cello|continuo|timpani|keys|bassoon|voiceLow/.test(fam);
      strip.highpass = Math.max(28, midiHz(s.low) * (lowBass ? 0.5 : 0.6));
    }
    var override = scoreStaves[i] && scoreStaves[i].mix;
    if (override) {
      if (Number.isFinite(override.db)) strip.db += override.db;
      if (Number.isFinite(override.pan)) strip.pan = Math.max(-1, Math.min(1, override.pan));
    }
    return strip;
  });

  // Keep overall loudness: normalize the power mean of the strip gains, weighted by how much
  // each staff plays, to 1.
  var weight = 0, power = 0;
  strips.forEach(function (strip, i) {
    strip.gain = Math.pow(10, strip.db / 20);
    var w = stats[i].count; weight += w; power += w * strip.gain * strip.gain;
  });
  var norm = weight > 0 && power > 0 ? Math.sqrt(weight / power) : 1;
  strips.forEach(function (strip) { strip.gain *= norm; });
  return { strips: strips, doubled: doubled };
}

export { planMix, DOUBLED_VELOCITY, FAMILIES };
