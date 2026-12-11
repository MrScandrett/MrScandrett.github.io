/* fake-book.js — Fake Book lesson: public-domain lead sheets you can transpose,
 * vary (melodic inversion, retrograde, passing tones, skeleton, chord tones;
 * dotted, snapped, pushed and driven rhythms), voice (chord inversions, smooth
 * voice leading, shells) and play along with (metronome + generated band).
 *
 * Tunes: data/fake-book.json (its "format" block documents the notation).
 * Engraving: assets/js/music-notation.js (Bravura glyphs).
 * Drums: assets/js/drum-engine.js. Melody, piano and bass are small Web Audio synths.
 */
(function () {
  'use strict';

  var MN = window.MusicNotation;
  var PT = window.PianoTheory;
  var GT = window.GuitarTheory;
  var TA = window.TriadAssistantTheory;
  var root = document.getElementById('fakebook');
  if (!root || !MN) return;
  var DATA_URL = root.getAttribute('data-src') || '../../data/fake-book.json';
  var STORE = 'fakebook:v1';
  var IMPORT_STORE = 'fakebook:imports:v1';

  /* ================================================================ pitch */
  var LETTERS = 'CDEFGAB', NAT = [0, 2, 4, 5, 7, 9, 11], FIFTHS = [0, 2, 4, -1, 1, 3, 5];
  var SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6], FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3];
  var ACC = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
  var DUR = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
  var EPS = 1e-6;
  function mod(n, m) { return ((n % m) + m) % m; }
  function near(a, b) { return Math.abs(a - b) < EPS; }

  function pitch(dia, a) {
    var l = mod(dia, 7), o = Math.floor(dia / 7);
    return { l: l, o: o, a: a, dia: dia, midi: 12 * (o + 1) + NAT[l] + a };
  }
  function natMidi(dia) { return 12 * (Math.floor(dia / 7) + 1) + NAT[mod(dia, 7)]; }
  function spellAt(dia, midi) { return pitch(dia, midi - natMidi(dia)); }
  var SPELL_FLAT = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
  var SPELL_SHARP = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
  function respell(midi, preferFlat) {
    var s = (preferFlat ? SPELL_FLAT : SPELL_SHARP)[mod(midi, 12)];
    var o = Math.round((midi - NAT[s[0]] - s[1]) / 12) - 1;
    return pitch(o * 7 + s[0], s[1]);
  }
  function shiftPitch(p, letters, semis, preferFlat) {
    var q = spellAt(p.dia + letters, p.midi + semis);
    // Never introduce a double sharp or flat: students read G more easily than F𝄪.
    return Math.abs(q.a) > Math.max(1, Math.abs(p.a)) ? respell(q.midi, preferFlat) : q;
  }
  // Shared with the named heads in pioneer lesson scores.
  var NAME_COLORS = MN.namedHeadColors;
  function noteName(p) { return LETTERS[p.l] + ACC[p.a]; }

  /* ================================================================ keys */
  function parseKey(name, minor) {
    var m = /^([A-G])(#|b)?$/.exec(name);
    return { l: LETTERS.indexOf(m[1]), a: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, minor: !!minor };
  }
  function keyPc(k) { return mod(NAT[k.l] + k.a, 12); }
  function keySig(k) { return FIFTHS[k.l] + 7 * k.a - (k.minor ? 3 : 0); }
  function keyAcc(sig, l) {
    if (sig > 0) return SHARP_ORDER.indexOf(l) < sig ? 1 : 0;
    if (sig < 0) return FLAT_ORDER.indexOf(l) < -sig ? -1 : 0;
    return 0;
  }
  function keyLabel(k) { return LETTERS[k.l] + ACC[k.a] + (k.minor ? ' minor' : ' major'); }
  // Simplest spelling of a tonic: never more than six sharps or flats.
  function normalizeKey(k) {
    if ((Math.abs(keySig(k)) < 6 || (Math.abs(keySig(k)) === 6 && !(k.minor && keySig(k) > 0))) && Math.abs(k.a) <= 1) return k;
    var pc = keyPc(k), best = k;
    for (var l = 0; l < 7; l++) for (var a = -1; a <= 1; a++) {
      if (mod(NAT[l] + a, 12) !== pc) continue;
      var c = { l: l, a: a, minor: k.minor };
      var d = Math.abs(keySig(c)) - Math.abs(keySig(best));
      // On a tie (six sharps vs six flats) minor keys take flats: E♭ minor reads easier than D♯ minor's C𝄪.
      if (d < 0 || (d === 0 && k.minor && keySig(c) < 0)) best = c;
    }
    return best;
  }
  // Letter steps + semitones that carry one key to another by the nearest route.
  function shiftBetween(from, to) {
    var s = mod(keyPc(to) - keyPc(from), 12);
    if (s > 5) s -= 12;
    var l = mod(to.l - from.l, 7), alt = l - 7;
    if (Math.abs(alt * 12 / 7 - s) < Math.abs(l * 12 / 7 - s)) l = alt;
    return { letters: l, semis: s };
  }
  function shiftKey(k, letters, semis) {
    var q = spellAt(k.l + letters, NAT[k.l] + k.a + 12 + semis);
    return normalizeKey({ l: q.l, a: q.a, minor: k.minor });
  }
  var MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  var MINOR_KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

  var INSTR = {
    concert: { label: 'Concert pitch, treble clef', who: 'piano, flute, oboe, violin, voice, bells', letters: 0, semis: 0, clef: 'treble', center: 71, sound: 71 },
    // range = written MIDI limits the melody is kept inside whatever the key (sax: B♭3 to F6, as in fake-book-sax.js).
    bb: { label: 'B♭ instruments', who: 'trumpet, clarinet, tenor & soprano sax', letters: 1, semis: 2, clef: 'treble', center: 71, sound: 67, range: [58, 89] },
    eb: { label: 'E♭ instruments', who: 'alto & baritone sax', letters: 5, semis: 9, clef: 'treble', center: 71, sound: 67, range: [58, 89] },
    f: { label: 'F instruments', who: 'French horn', letters: 4, semis: 7, clef: 'treble', center: 71, sound: 64 },
    bass: { label: 'Concert pitch, bass clef', who: 'trombone, cello, bass, bassoon, tuba', letters: 0, semis: 0, clef: 'bass', center: 50, sound: 57 }
  };

  // "I play": one choice sets the written part (INSTR), the chord-diagram instrument and guitar tab.
  var PLAYERS = {
    piano: { instr: 'concert', chords: 'piano' }, guitar: { instr: 'concert', chords: 'guitar', tab: true },
    violin: { instr: 'concert', chords: 'violin' }, cello: { instr: 'bass', chords: 'piano' }, bass: { instr: 'bass', chords: 'piano' },
    flute: { instr: 'concert', chords: 'piano' }, clarinet: { instr: 'bb', chords: 'piano' }, alto: { instr: 'eb', chords: 'piano' },
    tenor: { instr: 'bb', chords: 'piano' }, trumpet: { instr: 'bb', chords: 'piano' }, horn: { instr: 'f', chords: 'piano' },
    trombone: { instr: 'bass', chords: 'piano' }, voice: { instr: 'concert', chords: 'piano' }, bells: { instr: 'concert', chords: 'piano' }
  };
  var CLICK_NAMES = { all: 'Every beat', backbeat: 'Beats 2 & 4', one: 'Beat 1 only', gap: '2 on, 2 off', off: 'Count-in only', none: 'Off' };

  /* ================================================================ chords */
  var Q = {
    '': { iv: [0, 4, 7], lo: [0, 2, 4], sym: '', name: 'major triad' },
    'm': { iv: [0, 3, 7], lo: [0, 2, 4], sym: 'm', name: 'minor triad' },
    '7': { iv: [0, 4, 7, 10], lo: [0, 2, 4, 6], sym: '7', name: 'dominant seventh' },
    'maj7': { iv: [0, 4, 7, 11], lo: [0, 2, 4, 6], sym: 'maj7', name: 'major seventh' },
    'm7': { iv: [0, 3, 7, 10], lo: [0, 2, 4, 6], sym: 'm7', name: 'minor seventh' },
    'dim': { iv: [0, 3, 6], lo: [0, 2, 4], sym: '°', name: 'diminished triad' },
    'dim7': { iv: [0, 3, 6, 9], lo: [0, 2, 4, 6], sym: '°7', name: 'diminished seventh' },
    'm7b5': { iv: [0, 3, 6, 10], lo: [0, 2, 4, 6], sym: 'ø7', name: 'half-diminished seventh' },
    '6': { iv: [0, 4, 7, 9], lo: [0, 2, 4, 5], sym: '6', name: 'major sixth' },
    'm6': { iv: [0, 3, 7, 9], lo: [0, 2, 4, 5], sym: 'm6', name: 'minor sixth' },
    'aug': { iv: [0, 4, 8], lo: [0, 2, 4], sym: '+', name: 'augmented triad' },
    'sus4': { iv: [0, 5, 7], lo: [0, 3, 4], sym: 'sus4', name: 'suspended fourth' },
    'sus2': { iv: [0, 2, 7], lo: [0, 1, 4], sym: 'sus2', name: 'suspended second' },
    '7sus4': { iv: [0, 5, 7, 10], lo: [0, 3, 4, 6], sym: '7sus4', name: 'dominant seventh suspended fourth' },
    'mmaj7': { iv: [0, 3, 7, 11], lo: [0, 2, 4, 6], sym: 'm(maj7)', name: 'minor-major seventh' },
    '9': { iv: [0, 4, 7, 10, 14], lo: [0, 2, 4, 6, 8], sym: '9', name: 'dominant ninth' }
  };
  // The triad a chord is built on, for the triad practice views. Sus chords have no 3rd: they keep their 2nd or 4th.
  var TRIADS = { major: [0, 4, 7], minor: [0, 3, 7], diminished: [0, 3, 6], augmented: [0, 4, 8], sus2: [0, 2, 7], sus4: [0, 5, 7] };
  function triadQuality(iv) {
    var has = function (x) { return iv.indexOf(x) >= 0; };
    if (has(3)) return has(6) ? 'diminished' : 'minor';
    if (has(4)) return has(8) && !has(7) ? 'augmented' : 'major';
    return has(2) ? 'sus2' : has(5) ? 'sus4' : 'major';
  }
  function triadDegree(iv) { return iv === 0 ? 'R' : iv === 2 ? '2' : iv === 5 ? '4' : (iv === 3 || iv === 4) ? '3' : '5'; }
  function triadSteps(quality) { return quality === 'sus2' ? '1-2-5' : quality === 'sus4' ? '1-4-5' : '1-3-5'; }
  function chordTones(c) {
    var r = pitch(c.root.l, c.root.a), q = Q[c.q];
    return q.iv.map(function (iv, i) { var p = spellAt(r.dia + q.lo[i], r.midi + iv); return { l: p.l, a: p.a, pc: mod(p.midi, 12) }; });
  }
  // Preserve harmonic spelling (Db9 = Db F Ab Cb Eb), including on physical keys.
  function chordPitch(c, midi) {
    var tone = chordTones(c).find(function (t) { return t.pc === mod(midi, 12); });
    if (!tone) return respell(midi);
    return pitch((Math.round((midi - NAT[tone.l] - tone.a) / 12) - 1) * 7 + tone.l, tone.a);
  }
  function chordName(c) {
    var sym = c.display !== undefined && c.display !== null ? c.display : (Q[c.q] ? Q[c.q].sym : c.q);
    var name = LETTERS[c.root.l] + ACC[c.root.a] + sym;
    if (c.bass) name += '/' + LETTERS[c.bass.l] + ACC[c.bass.a];
    return name;
  }
  // The sheet's Realbook chord font has no lowercase, so "Gm7" would print as "GM7", a major chord.
  // On the sheet, minor is written Real Book style: G-7, A-(maj7). Everywhere else keeps a lowercase m.
  function realbookChord(name) { return name.replace(/^([A-G][#b♯♭]?)(?:min|mi|m)(?!aj)/, '$1-'); }
  // Chord labels on the sheet: letters (C, Am7), Roman numerals (I, vi7) or Nashville numbers (1, 6m7).
  // The degree is measured from the key the sheet is written in; Roman numerals in a minor key count from
  // the natural minor scale (i, iv, ♭III), Nashville numbers always count from the major scale.
  var DEG_MAJOR = { 0: [1, 0], 1: [2, -1], 2: [2, 0], 3: [3, -1], 4: [3, 0], 5: [4, 0], 6: [4, 1], 7: [5, 0], 8: [6, -1], 9: [6, 0], 10: [7, -1], 11: [7, 0] };
  var DEG_MINOR = { 0: [1, 0], 1: [2, -1], 2: [2, 0], 3: [3, 0], 4: [3, 1], 5: [4, 0], 6: [4, 1], 7: [5, 0], 8: [6, 0], 9: [6, 1], 10: [7, 0], 11: [7, 1] };
  var NUMERALS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  var FN_LOW = { 'm': 1, 'm7': 1, 'm6': 1, 'mmaj7': 1, 'dim': 1, 'dim7': 1, 'm7b5': 1 };
  var FN_ROMAN = { '': '', 'm': '', '7': '7', 'maj7': 'maj7', 'm7': '7', 'dim': '°', 'dim7': '°7', 'm7b5': 'ø7', '6': '6', 'm6': '6', 'aug': '+', 'sus4': 'sus4', 'sus2': 'sus2', '7sus4': '7sus4', 'mmaj7': 'maj7', '9': '9' };
  var FN_NASH = { '': '', 'm': 'm', '7': '7', 'maj7': 'maj7', 'm7': 'm7', 'dim': '°', 'dim7': '°7', 'm7b5': 'ø7', '6': '6', 'm6': 'm6', 'aug': '+', 'sus4': 'sus4', 'sus2': 'sus2', '7sus4': '7sus4', 'mmaj7': 'm(maj7)', '9': '9' };
  function degreeOf(p, key, nashville) {
    var d = mod(NAT[p.l] + p.a - (NAT[key.l] + key.a), 12);
    var g = (key.minor && !nashville ? DEG_MINOR : DEG_MAJOR)[d];
    return { n: g[0], a: g[1] };
  }
  function accMark(a) { return a < 0 ? '♭' : a > 0 ? '♯' : ''; }
  function functionName(c, key, style) {
    var nash = style === 'nashville', g = degreeOf(c.root, key, nash), q = c.q;
    var tail = (nash ? FN_NASH : FN_ROMAN)[q];
    if (tail === undefined) {
      tail = Q[q] ? Q[q].sym : q;
      if (!nash) tail = tail.replace(/^m(?!aj)/, '');
    }
    var head = nash ? String(g.n) : ((FN_LOW[q] || (Q[q] && Q[q].lo.some(function (d, i) { return d === 2 && Q[q].iv[i] === 3; }))) ? NUMERALS[g.n].toLowerCase() : NUMERALS[g.n]);
    var out = accMark(g.a) + head + tail;
    if (c.bass) { var b = degreeOf(c.bass, key, nash); out += '/' + accMark(b.a) + b.n; }
    return out;
  }
  // What the sheet prints for a chord: main (letters, or '') plus fn (the Roman/Nashville label, or '').
  function sheetChordLabels(c, key) {
    var style = opts.chordLabels, letters = realbookChord(chordName(c));
    if (style === 'roman' || style === 'nashville') return { main: '', fn: functionName(c, key, style) };
    if (style === 'letters+roman') return { main: letters, fn: functionName(c, key, 'roman') };
    if (style === 'letters+nashville') return { main: letters, fn: functionName(c, key, 'nashville') };
    return { main: letters, fn: '' };
  }
  function chordAt(chords, t) {
    for (var i = chords.length - 1; i >= 0; i--) if (chords[i].start <= t + EPS) return chords[i];
    return chords[0] || null;
  }

  // Keep the chord's actual degrees, including extensions and alterations. A printed
  // 7b9 must never sound as an unaltered 7, nor may a ninth be silently discarded.
  function mapQuality(rawQ) {
    var q = (rawQ || '').trim().replace(/♭/g, 'b').replace(/♯/g, '#')
      .replace(/6\/9/g, '6add9')
      .replace(/[(),\s]/g, '').replace(/^[Δ^]$/, 'maj7').replace(/^[Δ^]/, 'maj').replace(/^M(?=\d|$)/, 'maj')
      .replace(/^-/, 'm').replace(/^min/, 'm').replace(/^m(?:M|\^)/, 'mmaj')
      .replace(/^[°o]/, 'dim').replace(/^[øh](?:7)?/, 'm7b5').replace(/^\+/, 'aug');
    if (q === 'maj') q = '';
    q = q.replace(/sus(?![24])/g, 'sus4');
    if (Object.prototype.hasOwnProperty.call(Q, q)) return q;
    if (q === 'alt') q = '7alt';
    var match = /^(mmaj|maj|dim|aug|m)?(13|11|9|7|6|5)?/.exec(q);
    var prefix = match[1] || '', number = Number(match[2] || 0), tail = q.slice(match[0].length);
    var degrees = [{ d: 1, iv: 0 }, { d: 3, iv: prefix === 'm' || prefix === 'mmaj' || prefix === 'dim' ? 3 : 4 },
      { d: 5, iv: prefix === 'dim' ? 6 : prefix === 'aug' ? 8 : 7 }];
    if (number === 5 && !prefix) degrees.splice(1, 1);
    if (number === 6) degrees.push({ d: 6, iv: 9 });
    if (number >= 7) degrees.push({ d: 7, iv: prefix === 'maj' || prefix === 'mmaj' ? 11 : prefix === 'dim' ? 9 : 10 });
    if (number >= 9) degrees.push({ d: 9, iv: 14 });
    if (number === 11) {
      degrees.push({ d: 11, iv: 17 });
      // A plain dominant 11 is conventionally a suspended sound. Keep its 11;
      // omit the major third rather than automatically sharpening the melody.
      if (!prefix) degrees = degrees.filter(function (x) { return x.d !== 3; });
    }
    // 13 does not require the natural 11: adding it against a major third is
    // an avoid-note clash. Explicit add11 / maj11 remains an authored choice.
    if (number === 13) degrees.push({ d: 13, iv: 21 });
    var natural = { 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 10, 9: 14, 11: 17, 13: 21 };
    while (tail) {
      var token = /^(sus[24]?|alt|(?:add|no)?[b#]?(?:13|11|9|[2-7]))/.exec(tail);
      if (!token) throw new Error('Unsupported chord quality “' + rawQ + '”. Use an explicit chord symbol such as m7, maj9 or 7b9.');
      var term = token[0]; tail = tail.slice(term.length);
      if (/^sus/.test(term)) {
        degrees = degrees.filter(function (x) { return x.d !== 3; });
        degrees.push({ d: term === 'sus2' ? 2 : 4, iv: term === 'sus2' ? 2 : 5 });
      } else if (term === 'alt') {
        // "alt" gives a choice of altered dominant tensions, not a demand to
        // sound the entire altered scale. Use b9 + b13, with 3 and b7 intact.
        degrees = [{ d: 1, iv: 0 }, { d: 3, iv: 4 }, { d: 7, iv: 10 }, { d: 9, iv: 13 }, { d: 13, iv: 20 }];
      } else {
        var d = Number(/\d+/.exec(term)[0]);
        if (/^no/.test(term)) degrees = degrees.filter(function (x) { return x.d !== d; });
        else {
          var al = term.indexOf('b') >= 0 ? -1 : term.indexOf('#') >= 0 ? 1 : 0;
          degrees = degrees.filter(function (x) {
            return x.d !== d || (d === 9 && al !== 0 && x.iv !== natural[d] && x.iv !== natural[d] + al);
          });
          degrees.push({ d: d, iv: natural[d] + al });
        }
      }
    }
    degrees.sort(function (a, b) { return a.iv - b.iv; });
    // A degree such as add13 can double a sixth. Keep one voice per pitch class.
    degrees = degrees.filter(function (x, i, all) { return !all.slice(i + 1).some(function (y) { return mod(y.iv - x.iv, 12) === 0; }); });
    Q[q] = { iv: degrees.map(function (x) { return x.iv; }), lo: degrees.map(function (x) { return x.d - 1; }),
      sym: q, name: q + ' chord' };
    return q;
  }

  function formatDisplayQuality(rawQ) {
    if (!rawQ) return '';
    var s = rawQ;
    if (s === 'dim') return '°';
    if (s === 'dim7' || s === 'o7') return '°7';
    if (s === 'o') return '°';
    if (s === 'm7b5' || s === 'h7' || s === 'h' || s === '-7b5') return 'ø7';
    if (s === 'aug' || s === '+') return '+';
    if (s === '^' || s === '^7') return 'maj7';
    if (s.indexOf('^') === 0) s = 'maj' + s.slice(1);
    if (s.indexOf('-') === 0) s = 'm' + s.slice(1);
    return s.replace(/b/g, '♭').replace(/#/g, '♯');
  }

  /* ================================================================ parsing */
  // A 3 after the duration letter makes it a triplet: three e3 notes fill one beat, three q3 fill two.
  var NOTE_RE = /^([A-G])(##|bb|#|b)?(\d)([whqes])(3)?(\.)?(~)?$/;
  var REST_RE = /^r\d?([whqes])(3)?(\.)?$/;
  var CHORD_RE = /^([A-G])(##|bb|#|b)?((?:m?6\/9|[^\/: \t\r\n]*))(?:\/([A-G])(##|bb|#|b)?)?(?::([\d.]+))?$/;

  function parseChordBar(text, song, bar) {
    var sb = song.scoreBars && song.scoreBars.find(function (b) { return b.bar === bar; });
    var barLen = sb ? sb.len : song.M;
    var pos = sb ? sb.start : (bar - 1) * song.M;
    var toks = text.split(/\s+/).filter(Boolean), parsed = [], fixed = 0, free = 0;
    toks.forEach(function (tok) {
      var m = CHORD_RE.exec(tok);
      if (!m) throw new Error('Check the chord “' + tok + '”. Try a name like C, Am or G7.');
      var beats = m[6] ? Number(m[6]) : null;
      if (beats !== null && (!Number.isFinite(beats) || beats <= 0)) throw new Error('Use chord durations greater than zero.');
      if (beats) fixed += beats; else free++;
      var q = mapQuality(m[3]);
      var display = formatDisplayQuality(m[3]);
      var bass = m[4] ? { l: LETTERS.indexOf(m[4]), a: m[5] ? (m[5][0] === '#' ? m[5].length : -m[5].length) : 0 } : null;
      parsed.push({
        root: { l: LETTERS.indexOf(m[1]), a: m[2] ? (m[2][0] === '#' ? m[2].length : -m[2].length) : 0 },
        q: q,
        display: display,
        bass: bass,
        beats: beats
      });
    });
    if (parsed.length && (fixed > barLen + EPS || (!free && !near(fixed, barLen)) || (free && fixed >= barLen - EPS))) {
      throw new Error('Check your chord durations. They must fill measure ' + bar + ' (' + barLen + ' quarter-note beats).');
    }
    var share = free ? (barLen - fixed) / free : 0;
    return parsed.map(function (c) {
      var dur = c.beats || share;
      var entry = { start: pos, dur: dur, root: c.root, q: c.q, display: c.display, bass: c.bass, bar: bar };
      pos += dur;
      return entry;
    });
  }

  function shiftChord(chord, from, to) {
    var sh = shiftBetween(from, to), flat = keySig(to) < 0;
    function move(note) {
      var p = shiftPitch(pitch(note.l + 28, note.a), sh.letters, sh.semis, flat);
      if (Math.abs(p.a) > 1) p = respell(p.midi, flat);
      return { l: p.l, a: p.a };
    }
    return Object.assign({}, chord, { root: move(chord.root), bass: chord.bass && move(chord.bass) });
  }

  function parseTune(raw) {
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
    if (treble === undefined && raw.score && raw.score.musicxml && window.FakeBookMusicXML) {
      try { treble = window.FakeBookMusicXML.parseScore(raw.score.musicxml).staves.treble; }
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
    t.lyrics = typeof window !== 'undefined' && window.FakeBookLyrics ? window.FakeBookLyrics.forTune(raw) : null;
    return t;
  }

  /* ================================================================ melody tools */
  function clone(ev) { return ev.map(function (e) { return { start: e.start, dur: e.dur, p: e.p, src: e.src }; }); }
  function diatonic(dia, sig) { return pitch(dia, keyAcc(sig, mod(dia, 7))); }

  var MELODY = {
    original: {
      label: 'As written',
      tip: 'The tune exactly as it was first written down.',
      fn: function (ev) { return ev; }
    },
    inversion: {
      label: 'Upside down',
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
      label: 'Backwards',
      term: 'retrograde',
      tip: 'Retrograde: the pitches in reverse order, last note first. The rhythm and chords stay where they were.',
      fn: function (ev) {
        var ps = ev.filter(function (e) { return e.p; }).map(function (e) { return e.p; }).reverse(), i = 0;
        return ev.map(function (e) { return e.p ? { start: e.start, dur: e.dur, p: ps[i++], src: e.src } : e; });
      }
    },
    passing: {
      label: 'Passing tones',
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
      label: 'Skeleton',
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
      label: 'Chord tones',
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
    written: { label: 'As written', tip: 'The rhythm as written.', fn: function (ev) { return ev; } },
    longshort: {
      label: 'Long–short',
      tip: 'Pairs of even notes become dotted: long-short, long-short. A bouncier, marching feel.',
      fn: function (ev, t) { return pairs(ev, t, 1.5); }
    },
    shortlong: {
      label: 'Short–long',
      tip: 'Pairs flip to short-long. Scottish fiddlers call this the “Scotch snap.”',
      fn: function (ev, t) { return pairs(ev, t, 0.5); }
    },
    push: {
      label: 'Push the beat',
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
      label: 'Eighth-note drive',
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

  /* ================================================================ voicings */
  var VOICING = {
    root: { label: 'Root position', tip: 'The root on the bottom, then the 3rd and 5th (and 7th) stacked above.' },
    inv1: { label: '1st inversion', tip: 'The root moves up an octave, so the 3rd is on the bottom.', k: 1 },
    inv2: { label: '2nd inversion', tip: 'The 5th is on the bottom.', k: 2 },
    inv3: { label: '3rd inversion', tip: 'For seventh chords, the 7th is on the bottom. Triads only have two inversions, so they wrap back to root position.', k: 3 },
    smooth: { label: 'Smooth progression', term: 'voice leading', tip: 'Chooses inversions across the whole progression to reduce movement between voices in a middle keyboard register.' },
    common: { label: 'Hold common tones', term: 'voice leading', tip: 'Favors keeping shared notes in the same octave, then minimizes movement. Suggested piano voicings; slash-chord bass is played separately.' },
    shellSmooth: { label: 'Smooth shells', term: 'shell voicing', tip: 'Connects root, 3rd and the upper color tone (usually the 7th) with small steps. Triads keep all three tones.' },
    open: { label: 'Open / drop 2', tip: 'Lowers the second-highest tone an octave, then connects these wider piano voicings with small steps. Check the stretch before playing.' },
    shell: { label: 'Shell', term: 'shell voicing', tip: 'Root, 3rd and 7th for seventh chords; a 6th for sixth chords. Triads keep their tones, and suspended chords keep the suspension instead of a 3rd.' }
  };
  function rootPosition(c) {
    var pc = mod(NAT[c.root.l] + c.root.a, 12), base = 48 + pc;
    if (base > 55) base -= 12;
    if (base < 48) base += 12;
    return Q[c.q].iv.map(function (iv) { return base + iv; });
  }
  function rotate(notes, k) {
    var n = notes.slice();
    for (var i = 0; i < k; i++) { var low = n.shift(); n.push(low + 12); n.sort(function (a, b) { return a - b; }); }
    return n;
  }
  function recenter(n, target) {
    var mean = n.reduce(function (a, b) { return a + b; }, 0) / n.length;
    var k = Math.round((target - mean) / 12);
    return n.map(function (x) { return x + 12 * k; });
  }
  // Compare voices from low to high; added/removed voices cost six semitones.
  // Unlike index-only matching, this handles triads becoming seventh chords.
  function voiceMotion(a, b, holdCommon) {
    var costs = Array.from({ length: a.length + 1 }, function () { return []; });
    for (var i = 0; i <= a.length; i++) costs[i][0] = i * 6;
    for (var j = 0; j <= b.length; j++) costs[0][j] = j * 6;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      var step = Math.abs(a[i - 1] - b[j - 1]);
      costs[i][j] = Math.min(costs[i - 1][j] + 6, costs[i][j - 1] + 6,
        costs[i - 1][j - 1] + step + (step > 7 ? (step - 7) * .5 : 0));
    }
    var cost = costs[a.length][b.length];
    if (holdCommon) {
      a.forEach(function (note) {
        if (b.some(function (next) { return mod(next, 12) === mod(note, 12); }) && b.indexOf(note) < 0) cost += 5;
      });
    }
    return cost;
  }
  function shellNotes(c) {
    var rp = rootPosition(c), lo = Q[c.q].lo;
    var middle = lo.indexOf(2);
    if (middle < 0) middle = lo.indexOf(1);
    if (middle < 0) middle = lo.indexOf(3);
    if (middle < 0) middle = lo.indexOf(10);
    var top = lo.indexOf(6);
    if (top < 0) top = lo.indexOf(5);
    if (top < 0) top = lo.indexOf(4);
    return rp.filter(function (_, i) { return i === 0 || i === middle || i === top; });
  }
  // Conservative keyboard register policy, not a universal orchestral LIL chart:
  // keep seconds at F3 or above and thirds at C3 or above. The bass is separate.
  function clearLowIntervals(notes) {
    for (var i = 0; i < notes.length; i++) for (var j = i + 1; j < notes.length; j++) {
      var gap = notes[j] - notes[i];
      if (gap > 0 && ((gap <= 2 && notes[i] < 53) || (gap <= 4 && notes[i] < 48))) return false;
    }
    return true;
  }
  function raisePianoRegister(notes) {
    while (notes[0] < 55 || !clearLowIntervals(notes)) notes = notes.map(function (m) { return m + 12; });
    return notes;
  }
  function clearPianoSpacing(notes, c) {
    if (!clearLowIntervals(notes)) return false;
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12), iv = Q[c.q].iv;
    for (var i = 0; i < notes.length; i++) for (var j = i + 1; j < notes.length; j++) {
      var gap = notes[j] - notes[i];
      if (gap >= 13 && mod(gap, 12) === 1) {
        // An explicitly requested b9 is intentional; an inversion that puts
        // a root a minor ninth above a major seventh is avoidable.
        if (!(mod(notes[i], 12) === rootPC && mod(notes[j] - rootPC, 12) === 1 && iv.indexOf(13) >= 0)) return false;
      }
    }
    return true;
  }
  function voiceCandidates(c, mode) {
    var rp = rootPosition(c);
    if (mode === 'shellSmooth') rp = shellNotes(c);
    // Mechanical drop voicings start from close position, including extended
    // chords whose symbol formula spans more than an octave.
    rp = rp.map(function (m) { return rp[0] + mod(m - rp[0], 12); }).sort(function (a, b) { return a - b; });
    var candidates = [], seen = {};
    for (var k = 0; k < rp.length; k++) for (var o = -24; o <= 24; o += 12) {
      var notes = rotate(rp, k).map(function (x) { return x + o; }).sort(function (a, b) { return a - b; });
      if (mode === 'open' && notes.length >= 2) {
        notes[notes.length - 2] -= 12;
        notes.sort(function (a, b) { return a - b; });
      }
      // Bass runs C2–G3. A G3 piano floor also prevents low clusters
      // between the two lanes, including chromatic walking approaches.
      if (notes[0] < 55 || notes[notes.length - 1] > 84 || !clearPianoSpacing(notes, c)) continue;
      var key = notes.join(',');
      if (seen[key]) continue;
      seen[key] = true;
      var mean = notes.reduce(function (a, b) { return a + b; }, 0) / notes.length;
      candidates.push({ notes: notes, register: Math.abs(mean - 62) * .12 });
    }
    if (!candidates.length) throw new Error('No clear piano voicing for ' + c.q);
    return candidates;
  }
  function voiceChords(chords, mode) {
    if (!chords.length) return [];
    if (['smooth', 'common', 'shellSmooth', 'open'].indexOf(mode) >= 0) {
      // Dynamic programming: choose a connected path through all chord candidates,
      // rather than a locally good inversion that forces a large leap next time.
      var layers = chords.map(function (c) { return voiceCandidates(c, mode); });
      layers.forEach(function (layer, index) {
        layer.forEach(function (candidate) {
          candidate.cost = index ? Infinity : candidate.register;
          candidate.previous = -1;
          if (!index) return;
          layers[index - 1].forEach(function (prev, pi) {
            var cost = prev.cost + voiceMotion(prev.notes, candidate.notes, mode === 'common') + candidate.register;
            if (cost < candidate.cost) { candidate.cost = cost; candidate.previous = pi; }
          });
        });
      });
      var last = layers[layers.length - 1], best = 0;
      last.forEach(function (candidate, i) { if (candidate.cost < last[best].cost) best = i; });
      var result = [];
      for (var i = layers.length - 1; i >= 0; i--) {
        result[i] = layers[i][best].notes;
        best = layers[i][best].previous;
      }
      return result;
    }
    return chords.map(function (c) {
      var rp = rootPosition(c);
      if (mode === 'shell') {
        return raisePianoRegister(shellNotes(c));
      }
      var kk = (VOICING[mode] && VOICING[mode].k) || 0;
      return raisePianoRegister(recenter(rotate(rp, kk % rp.length), 61));
    });
  }
  // Named by interval, not position: a sus chord's second tone is a 2nd or 4th, not a 3rd; dim7's 9 semitones is its 7th.
  var BOTTOM_NAMES = { 0: 'root', 2: '2nd', 3: '3rd', 4: '3rd', 5: '4th', 6: '5th', 7: '5th', 8: '5th', 9: '6th', 10: '7th', 11: '7th', 14: '9th' };
  function describeVoicing(c, notes) {
    var tones = chordTones(c), low = mod(notes[0], 12);
    var idx = tones.findIndex(function (t) { return t.pc === low; }), iv = Q[c.q].iv[idx];
    var degree = idx >= 0 ? Q[c.q].lo[idx] + 1 : 0;
    var name = degree ? (degree === 1 ? 'root' : degree === 2 ? '2nd' : degree === 3 ? '3rd' : degree + 'th') : BOTTOM_NAMES[iv] || '';
    if (c.bass) {
      var bName = LETTERS[c.bass.l] + ACC[c.bass.a];
      name = bName + ' in bass (' + name + ')';
    }
    return { bottom: name, spelled: notes.map(function (m) {
      var tn = tones.find(function (t) { return t.pc === mod(m, 12); }) || { l: respell(m).l, a: respell(m).a };
      var p = spellAt(Math.floor((m - NAT[tn.l] - tn.a) / 12 - 1) * 7 + tn.l, m);
      return noteName(p) + p.o;
    }) };
  }

  // Rebuild suggestions from the source progression on every refresh; never accumulate changes.
  function permuteChords(chords, key, settings) {
    var tonic = keyPc(key);
    var out = [];
    chords.forEach(function (original, i) {
      var c = Object.assign({}, original), next = chords[i + 1];
      var pc = mod(NAT[c.root.l] + c.root.a, 12);
      if (settings.theorySevenths) {
        if (c.q === '') {
          // V is dominant in both modes; a major bVII in minor also takes a minor seventh.
          var degree = mod(pc - tonic, 12);
          var resolvesFifth = next && ['', 'maj7', 'm', 'm7'].indexOf(next.q) >= 0 &&
            mod(pc - NAT[next.root.l] - next.root.a, 12) === 7;
          c.q = degree === 7 || resolvesFifth || (key.minor && degree === 10) ? '7' : 'maj7';
        }
        else if (c.q === 'm') c.q = 'm7';
        else if (c.q === 'dim') c.q = 'm7b5';
      }
      // A dominant falling a fifth may be replaced by a dominant a tritone away.
      if (settings.theoryTritone && next && (c.q === '7' || c.q === '9') &&
          mod(pc - NAT[next.root.l] - next.root.a, 12) === 7 && !c.bass) {
        var sub = spellAt(next.root.l + 1, NAT[next.root.l] + next.root.a + 13);
        c.root = { l: sub.l, a: sub.a };
      }
      if (settings.theoryNinths && c.q === '7') {
        var minorTarget = next && (next.q === 'm' || next.q === 'm7') &&
          mod(NAT[c.root.l] + c.root.a - NAT[next.root.l] - next.root.a, 12) === 7;
        c.q = minorTarget ? mapQuality('7b9') : '9';
      }
      if (c.q !== original.q || c.root !== original.root) c.display = null;
      // Split the preceding chord's time into ii–V, resolving at the next original onset.
      if (settings.theoryApproach && next && c.dur >= 2 && !c.bass &&
          (next.q === '' || next.q === 'maj7' || next.q === 'm' || next.q === 'm7') &&
          (c.root.l !== next.root.l || c.root.a !== next.root.a)) {
        var minor = next.q === 'm' || next.q === 'm7';
        [ [2, minor ? 'm7b5' : 'm7'], [7, settings.theoryNinths ? '9' : '7'] ].forEach(function (spec, j) {
          var r = spellAt(next.root.l + (j ? 4 : 1), NAT[next.root.l] + next.root.a + 12 + spec[0]);
          if (j && settings.theoryTritone) r = spellAt(next.root.l + 1, NAT[next.root.l] + next.root.a + 13);
          // A natural ninth over V in minor raises the target's sixth degree.
          // Use the conventional b9 here; a tritone substitute retains its own natural 9.
          var quality = j && minor && settings.theoryNinths && !settings.theoryTritone ? mapQuality('7b9') : spec[1];
          out.push(Object.assign({}, c, { start: c.start + j * c.dur / 2, dur: c.dur / 2,
            root: { l: r.l, a: r.a }, q: quality, display: null, bass: null }));
        });
      } else out.push(c);
    });
    return out;
  }
  function intervalVoice(events, key, interval) {
    var steps = interval === 'thirds' ? -2 : -5;
    return events.map(function (e) {
      var p = e.p ? pitch(e.p.dia + steps, keyAcc(keySig(key), mod(e.p.l + steps, 7))) : null;
      return { start: e.start, dur: e.dur, p: p, ps: p ? [p] : [] };
    });
  }

  /* ================================================================ state */
  var DEFAULTS = {
    tune: 'twinkle', key: null, instr: 'concert', octave: 0, names: false, nameStyle: 'notes', zoom: 1,
    melody: 'original', rhythm: 'written', voicing: 'smooth',
    theorySevenths: false, theoryNinths: false, theoryApproach: false, theoryTritone: false, theoryInterval: 'off',
    style: null, feel: null, tempo: null, mode: 'all', click: 'all', loop: true,
    lead: 'reed', from: 1, to: 0,
    vol: { melody: 80, piano: 55, bass: 75, drums: 65, click: 60 },
    sheetView: 'lead', showTrebleChords: false, beatCounts: 'off', chordLabels: 'letters',
    showBass: true, bassFor: 'concert', showFingers: false, showTab: null, tabPos: 'auto', tabPosKey: null, tabStyle: null, tabPick: false, tabPins: {}, tabPinScope: 'bar', tabOctave: 0, bassLine: 'score', showPos: false, measureShapes: false, saxFingers: false, showAnalysis: false, showLyrics: true, posInst: 'guitar',
    engineInst: 'piano',
    engineMode: 'voicings',
    guitarForm: 'open', guitarVoice: 'manual', guitarMelodyTop: false, chordShapes: {}, chordEdits: {}, pianoShapes: {}, saxShapes: {},
    triadInv: 0,
    triadSet: '123',
    lowBass: true,
    shapeSize: 100,
    scaleType: 'ionian',
    showShapes: true,
    follow: true,
    barClick: 'shapes',
    player: '', speedUp: false, recent: [], libView: 'cards'
  };
  var opts = load();
  if (opts.beatCounts === true) opts.beatCounts = 'all';
  else if (!/^(quarter|eighth|all|written)$/.test(opts.beatCounts)) opts.beatCounts = 'off';
  if (!/^(letters|roman|nashville|letters\+roman|letters\+nashville)$/.test(opts.chordLabels)) opts.chordLabels = 'letters';
  var defaultTunes = [], importedTunes = [];
  var tunes = [], tune = null, view = null, chordSel = 0;

  // Imports live in IndexedDB: full scores carry their MusicXML, and localStorage's ~5 MB (shared by the
  // whole site) filled after about 20 scores. The old localStorage list moves over on first load.
  // localStorage stays as the fallback where IndexedDB can't open.
  var importsInLocalStorage = false, importSaves = Promise.resolve(true);
  function importStore(json) {             // json given: write it; otherwise read the saved JSON
    return new Promise(function (ok, fail) {
      if (!window.indexedDB) { fail(new Error('IndexedDB is unavailable')); return; }
      var open = indexedDB.open('fakebook-imports', 1);
      open.onupgradeneeded = function () { open.result.createObjectStore('imports'); };
      open.onerror = function () { fail(open.error); };
      open.onsuccess = function () {
        var db = open.result, value;
        try {
          var tx = db.transaction('imports', json ? 'readwrite' : 'readonly');
          var req = json ? tx.objectStore('imports').put(json, 'tunes') : tx.objectStore('imports').get('tunes');
          req.onsuccess = function () { value = req.result; };
          tx.oncomplete = function () { db.close(); ok(value); };
          tx.onerror = tx.onabort = function () { db.close(); fail(tx.error || req.error); };
        } catch (e) { db.close(); fail(e); }   // otherwise this save, and every one queued after it, never settles
      };
    });
  }
  function parseImportList(json) {
    try { var list = JSON.parse(json || '[]'); return Array.isArray(list) ? list : []; } catch (e) { return []; }
  }
  function loadImports() {
    var legacy = [];
    try { legacy = parseImportList(localStorage.getItem(IMPORT_STORE)); } catch (e) { /* storage unavailable */ }
    return importStore().then(function (json) {
      var list = parseImportList(json), have = {};
      list.forEach(function (t) { have[t.id] = true; });
      var moved = legacy.filter(function (t) { return t && !have[t.id]; });
      var forget = function () { try { localStorage.removeItem(IMPORT_STORE); } catch (e) { /* ignore */ } return list; };
      if (!moved.length) return forget();
      list = list.concat(moved);
      return importStore(JSON.stringify(list)).then(forget, function () { return list; });
    }).catch(function () {
      importsInLocalStorage = true;
      return legacy;
    });
  }
  // Resolves true once saved, false if the browser refused (storage full or blocked).
  function saveImports() {
    var json = JSON.stringify(importedTunes);
    importSaves = importSaves.then(function () {
      if (importsInLocalStorage) { localStorage.setItem(IMPORT_STORE, json); return true; }
      return importStore(json).then(function () { return true; });
    }).catch(function (e) {
      console.warn('[fake-book] could not save imports:', e);
      return false;
    });
    return importSaves;
  }

  function load() {
    var o = JSON.parse(JSON.stringify(DEFAULTS));
    try {
      var s = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (s) { Object.keys(o).forEach(function (k) { if (s[k] !== undefined) o[k] = s[k]; }); o.vol = Object.assign({}, DEFAULTS.vol, s.vol || {}); }
    } catch (e) { /* storage unavailable */ }
    o.engineInst = o.posInst;
    return o;
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(opts)); } catch (e) { /* ignore */ } }

  function computeView() {
    var t = tune;
    var ev = opts.mode === 'score' ? clone(t.events) : RHYTHM[opts.rhythm].fn(MELODY[opts.melody].fn(clone(t.events), t), t);
    var concertKey = parseKey(opts.key, t.key.minor);
    var ins = INSTR[opts.instr];
    var writtenKey = shiftKey(concertKey, ins.letters, ins.semis);
    var cs = shiftBetween(t.key, concertKey), ws = shiftBetween(t.key, writtenKey);
    var cFlat = keySig(concertKey) < 0, wFlat = keySig(writtenKey) < 0;
    function shifted(list, sh, flat) {
      return list.map(function (e) { return { start: e.start, dur: e.dur, src: e.src, p: e.p ? shiftPitch(e.p, sh.letters, sh.semis, flat) : null }; });
    }
    // Octaves to move the melody before the octave setting: centered on `center`, or left where it is in the score.
    function baseOctave(out, center) {
      if (opts.mode === 'score') return 0;
      var w = 0, sum = 0;
      out.forEach(function (e) { if (e.p) { sum += e.p.midi * e.dur; w += e.dur; } });
      return w ? Math.round((center - sum / w) / 12) : 0;
    }
    // Keep the lowest and highest note inside the instrument's range: clamp `want` to the octaves that fit.
    function fitOctave(out, want, range) {
      if (!range) return want;
      var lo = Infinity, hi = -Infinity;
      out.forEach(function (e) { if (e.p) { lo = Math.min(lo, e.p.midi); hi = Math.max(hi, e.p.midi); } });
      if (lo > hi) return want;
      var kLo = Math.ceil((range[0] - lo) / 12), kHi = Math.floor((range[1] - hi) / 12);
      if (kLo > kHi) return Math.round(((range[0] + range[1]) / 2 - (lo + hi) / 2) / 12);   // wider than the horn: best effort
      return Math.max(kLo, Math.min(kHi, want));
    }
    function octaves(out, k) {
      if (k) out.forEach(function (e) { if (e.p) e.p = pitch(e.p.dia + 7 * k, e.p.a); });
      return out;
    }
    var cOut = shifted(ev, cs, cFlat), wOut = shifted(ev, ws, wFlat);
    var cBase = baseOctave(cOut, ins.sound), wBase = baseOctave(wOut, ins.center);
    var wWant = wBase + opts.octave, wK = fitOctave(wOut, wWant, ins.range);
    // The sounding line follows the written one, so what you hear is what the sheet shows.
    var cK = ins.range ? wK + (ws.semis - cs.semis - ins.semis) / 12 : cBase + opts.octave;
    octaves(cOut, cK); octaves(wOut, wK);
    var octaveShift = wK - wBase;                 // octaves from the original, for the second voice
    var octaveLimited = !!ins.range && wK !== wWant, octaveOut = 0;
    if (ins.range) wOut.forEach(function (e) { if (e.p && (e.p.midi < ins.range[0] || e.p.midi > ins.range[1])) octaveOut++; });
    var savedEdits = opts.chordEdits && opts.chordEdits[t.id] || {}, edits = {};
    Object.keys(savedEdits).forEach(function (bar) {
      var edit = savedEdits[bar];
      if (Number(bar) < 1 || Number(bar) > t.bars) return;
      try {
        edits[bar] = { key: parseKey(edit.key, t.key.minor), chords: parseChordBar(edit.text, t, Number(bar)) };
      } catch (err) { /* A library update may change measure lengths. */ }
    });
    var baseChords = permuteChords(t.chords, t.key, opts).filter(function (c) {
      return !edits[c.bar];
    });
    function moveChords(key) {
      var chords = baseChords.map(function (c) { return shiftChord(c, t.key, key); });
      Object.keys(edits).forEach(function (bar) {
        var edit = edits[bar];
        edit.chords.forEach(function (c) { chords.push(shiftChord(c, edit.key, key)); });
      });
      return chords.sort(function (a, b) { return a.start - b.start; });
    }
    view = {
      concertKey: concertKey, writtenKey: writtenKey,
      concert: cOut,
      written: wOut,
      octaveLimited: octaveLimited, octaveOut: octaveOut,
      concertChords: moveChords(concertKey),
      writtenChords: moveChords(writtenKey)
    };
    if (t.staves.treble) view.treble = t.staves.treble.map(function (e) {
      var ps = e.ps.map(function (p) {
        var q = shiftPitch(p, ws.letters, ws.semis, wFlat);
        return pitch(q.dia + 7 * wK, q.a);
      });
      return { start: e.start, dur: e.dur, p: ps[ps.length - 1], ps: ps };
    });
    view.voicings = voiceChords(view.concertChords, opts.voicing);
    applyPianoShapes();
    // Chord melody: each grip carries the tune's note on top (the note sounding where the chord starts, else the
    // chord's first melody note), and the planner keeps those grips moving smoothly.
    var melodyTop = opts.guitarMelodyTop && opts.posInst === 'guitar';
    view.guitarGrips = window.FakeBookGuitarVoice ? window.FakeBookGuitarVoice.plan(view.concertChords.map(function (c) {
      var g = { rootPC: mod(NAT[c.root.l] + c.root.a, 12), type: chordTypeOf(c), bassPC: c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : null };
      if (melodyTop) { var m = melodyUnder(c); if (m != null) g.melody = m; }
      return g;
    }), melodyTop && (!opts.guitarVoice || opts.guitarVoice === 'manual' || opts.guitarVoice === 'tab') ? 'smooth' : opts.guitarVoice || 'manual', GT) : [];
    // Imported bass-clef staff and tab: concert pitch (they're for piano, bass and guitar), moved with the key.
    view.bass = null; view.bassHorn = null; view.tab = null;
    if (t.staves.bass) {
      var bl = t.staves.bass.events.map(function (e) {
        return { start: e.start, dur: e.dur, ps: e.ps.map(function (p) { return shiftPitch(p, cs.letters, cs.semis, cFlat); }) };
      });
      var bsum = 0, bw = 0;
      bl.forEach(function (e) { e.ps.forEach(function (p) { bsum += p.midi * e.dur; bw += e.dur; }); });
      // Keep it as written unless it would sit far off the bass staff (average below C2 or above E4).
      var bmean = bw ? bsum / bw : 50, bk = 0;
      while (bmean + 12 * bk < 36) bk++;
      while (bmean + 12 * bk > 64) bk--;
      bl.forEach(function (e) { if (bk) e.ps = e.ps.map(function (p) { return pitch(p.dia + 7 * bk, p.a); }); e.p = e.ps[0]; });
      view.bass = bl;
      // The same line written for a treble-clef player (sax, trumpet, flute...): the instrument's transposition and key,
      // then the lowest octave that sits inside its range (and the Octave setting on top, kept inside the range).
      // Drawing only: what you hear still comes from view.bass.
      if (ins.clef === 'treble') {
        var hl = t.staves.bass.events.map(function (e) {
          return { start: e.start, dur: e.dur, ps: e.ps.map(function (p) { return shiftPitch(p, ws.letters, ws.semis, wFlat); }) };
        });
        var hlo = Infinity, hhi = -Infinity;
        hl.forEach(function (e) { e.ps.forEach(function (p) { hlo = Math.min(hlo, p.midi); hhi = Math.max(hhi, p.midi); }); });
        if (hlo <= hhi) {
          var floor = ins.range ? ins.range[0] : 60, hk = Math.ceil((floor - hlo) / 12);
          if (ins.range) hk = Math.max(hk, Math.min(hk + opts.octave, Math.floor((ins.range[1] - hhi) / 12)));
          hl.forEach(function (e) { if (hk) e.ps = e.ps.map(function (p) { return pitch(p.dia + 7 * hk, p.a); }); e.p = e.ps[0]; });
          view.bassHorn = hl;
        }
      }
    }
    // A second right-hand voice (the figure under a piano melody): written pitch, same key and instrument as the melody.
    view.voice2 = null;
    if (t.staves.voice2) view.voice2 = t.staves.voice2.events.map(function (e) {
      var ps = e.ps.map(function (p) { var q = shiftPitch(p, ws.letters, ws.semis, wFlat); return octaveShift ? pitch(q.dia + 7 * octaveShift, q.a) : q; });
      return { start: e.start, dur: e.dur, ps: ps, p: ps[0] };
    });
    view.harmony = null;
    if (opts.theoryInterval === 'thirds' || opts.theoryInterval === 'sixths') {
      view.voice2 = intervalVoice(wOut, writtenKey, opts.theoryInterval);
      view.harmony = intervalVoice(cOut, concertKey, opts.theoryInterval);
    }
    // Key-change tags, spelled in the key the sheet is written in.
    if (t.keyChanges.length) {
      var secs = Object.assign({}, t.baseSections);
      t.keyChanges.forEach(function (kc) {
        var wk = shiftKey(kc.key, ws.letters, ws.semis);
        secs[kc.bar] = 'Key: ' + LETTERS[wk.l] + ACC[wk.a] + (wk.minor ? ' minor' : ' major');
      });
      t.sectionsByBar = secs;
      t.hasSections = true;
    }
    view.tabInfo = null;
    view.tabLines = 6;
    view.tabGrips = null;
    view.tabOnsets = null; view.tabBaseOnsets = null; view.tabTuning = null; view.tabPinInfo = null; view.tabPositions = null;
    view.tabShift = null; view.tabWant = null; view.tabShort = 0;
    var tabPos = tabPosition(concertKey);
    if (t.staves.tab) {
      view.tab = moveTab(t.staves.tab, cs.semis); view.tabLines = t.staves.tab.lines; view.tabShiftSemis = cs.semis;
      var capo = t.staves.tab.capo || 0;
      var rawTuning = t.staves.tab.tuning || window.FakeBookTab.STANDARD;
      var soundingTuning = capo ? rawTuning.map(function (m) { return m + capo; }) : rawTuning;
      if (tabOn() && window.FakeBookTab && t.staves.tab.lines === 6) {
        var played = view.tab.filter(function (e) { return e.f.length; });
        var tabOnsets = played.map(function (e) {
          return { start: e.start, ms: e.f.map(function (sf) { return soundingTuning[sf[0] - 1] + sf[1]; }) };
        });
        view.tabOnsets = view.tabBaseOnsets = tabOnsets; view.tabTuning = soundingTuning;
        // As written, the imported tab stays put except where a pick or an octave needs it to move.
        var asWritten = tabPos === 'auto';
        if (!asWritten || tabPins().length || tabOctave()) {
          var rerouted = routeTab(tabOnsets, soundingTuning, tabPos, asWritten ? played.map(function (e) { return e.f; }) : null);
          view.tab = rerouted.res.events;
          if (!asWritten) view.tabInfo = { generated: true, refingered: true, source: 'guitar', dropped: rerouted.res.dropped, total: rerouted.res.total };
        }
      }
      // The imported tab is the authority on how each chord is fingered: diagrams follow it.
      if (window.FakeBookGuitarVoice) view.tabGrips = window.FakeBookGuitarVoice.fromTab(view.concertChords.map(function (c) {
        return { start: c.start, dur: c.dur, rootPC: mod(NAT[c.root.l] + c.root.a, 12), type: chordTypeOf(c), bassPC: c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : null };
      }), view.tab, soundingTuning);
    }
    else if (tabOn() && window.FakeBookTab) generateTab(t, cs, cFlat, tabPos);
    if (view.tabOnsets) view.tabPositions = window.FakeBookTab.keyPositions(view.tabOnsets, keyPc(concertKey), { tuning: view.tabTuning });
    view.pos = null;
    if (posOn() && window.FakeBookPosition) {
      var pm = [];
      view.concert.forEach(function (e) {
        if (!e.p) return;
        var pbar = e.start < 0 ? 0 : Math.floor(e.start / t.M + EPS) + 1;
        if (t.scoreBars) {
          var sbar = t.scoreBars.filter(function (x) { return e.start >= x.start - EPS && e.start < x.start + x.len - EPS; })[0];
          if (sbar) pbar = sbar.bar;
        }
        pm.push({ bar: pbar, midi: e.p.midi, name: noteName(e.p) });
      });
      view.pos = window.FakeBookPosition.plan(opts.posInst, pm, opts.tabPos === 'reroute' ? 'auto' : (opts.tabPos || 'auto'));
    }
  }
  // Finger positions: one small fingerboard per measure under the staff, in place of tab.
  function posOn() { return !!opts.showPos && opts.posInst !== 'piano' && !tune.chordsOnly && opts.sheetView !== 'drums'; }
  // Imported charts default to tab. The written chord view only defaults to tab if the source has it.
  function tabOn() {
    if (opts.showTab != null) return !!opts.showTab;
    return !!(tune && tune.raw.imported && (tune.staves.tab || tune.staves.gtr || !showTrebleChords()));
  }
  // Lyrics: sung words aligned to each melody note under the staff.
  function hasLyrics() { return !!(tune && tune.lyrics && tune.lyrics.verses && tune.lyrics.verses.length && !tune.chordsOnly); }
  function lyricsOn() { return opts.showLyrics !== false && hasLyrics() && opts.sheetView !== 'drums' && opts.sheetView !== 'arrangement'; }

  // Tab for a song that came without any: the guitar part's own notes, or else an arrangement of the
  // melody (Tab style: melody alone, over a bass line, or chord melody), fingered by FakeBookTab
  // (fewest hand shifts, or near the chosen position) around the player's pinned fingerings.
  function generateTab(t, cs, cFlat, position) {
    var onsets = [], byStart = {}, source;
    var at = function (start) {
      var k = start.toFixed(3);
      if (!byStart[k]) { byStart[k] = { start: start, ms: [], mel: null, low: [] }; onsets.push(byStart[k]); }
      return byStart[k];
    };
    if (t.staves.gtr) {
      source = 'guitar';
      t.staves.gtr.events.forEach(function (e) {
        var o = at(e.start);
        e.ps.forEach(function (p) { o.ms.push(shiftPitch(p, cs.letters, cs.semis, cFlat).midi + t.staves.gtr.written); });
      });
      onsets.forEach(function (o) { o.ms.sort(function (a, b) { return b - a; }); });
    } else {
      source = 'arrangement';
      var style = tabStyle();
      var mel = view.concert.filter(function (e) { return e.p; });
      var chords = view.concertChords.map(function (c) {
        return { start: c.start, rootPC: mod(NAT[c.root.l] + c.root.a, 12), bassPC: c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : null, type: chordTypeOf(c) };
      });
      // The bass: the score's bass line, else (when asked for) each chord's root on the low strings.
      var bass = style === 'melody' ? [] : (view.bass || []).map(function (e) { return { start: e.start, m: e.ps[0].midi + 12 }; });
      if (style !== 'melody' && !bass.length) bass = chords.map(function (c) { return { start: c.start, m: 52 + mod((c.bassPC === null ? c.rootPC : c.bassPC) - 4, 12) }; });
      bass.forEach(function (b) { while (b.m < 52) b.m += 12; });             // below the low E: up an octave, as arrangers do
      var bassTop = bass.length ? Math.max.apply(null, bass.map(function (b) { return b.m; })) : 0;
      // The melody's octave: on the neck, above the bass, around the middle of the fretboard.
      var best = null;
      for (var k = -3; k <= 3; k++) {
        var out = 0, sum = 0;
        mel.forEach(function (e) { var m = e.p.midi + 12 * k; if (m < 52 || m > 88) out++; if (m <= bassTop - 3) out += 0.5; sum += m; });
        var score = out * 10 + Math.abs(sum / Math.max(1, mel.length) - 69) * 0.1;
        if (!best || score < best.score) best = { k: k, score: score };
      }
      mel.forEach(function (e) { at(e.start).mel = e.p.midi + 12 * best.k; });
      bass.forEach(function (b) { at(b.start).low.push(b.m); });
      onsets.forEach(function (o) { o.ms = (o.mel !== null ? [o.mel] : []).concat(o.low.filter(function (m) { return o.mel === null || m < o.mel; })); });
      // Chord melody: the chord's third and seventh (or fifth) tucked under the melody where the chord
      // changes. They are optional: the planner leaves them out when the hand can't reach them.
      if (style === 'chord') chords.forEach(function (c) {
        var o = byStart[c.start.toFixed(3)];
        if (!o || !o.ms.length) return;
        // `low`: the bass that actually sounds here (one equal to the melody was left out)
        var bassNow = o.ms.slice(o.mel !== null ? 1 : 0), ivs = c.type.intervals, low = bassNow.length ? Math.max.apply(null, bassNow) : 0;
        var third = [4, 3, 5, 2].filter(function (iv) { return ivs.indexOf(iv) >= 0; })[0];
        var color = [10, 11, 9, 7].filter(function (iv) { return ivs.indexOf(iv) >= 0; })[0];
        o.extra = [third, color].filter(function (iv) { return iv !== undefined; }).map(function (iv) {
          var pc = mod(c.rootPC + iv, 12);
          if (o.mel === null) { var up = low + 1 + mod(pc - low - 1, 12); return up - low < 3 ? up + 12 : up; }
          return o.mel - 1 - mod(o.mel - 1 - pc, 12);                        // the nearest one below the melody
        }).filter(function (m) { return m > low + 2 && m >= 52; });
        if (o.mel === null) o.free = true;                                     // no melody to keep on top
      });
      onsets = onsets.filter(function (o) { return o.ms.length; });
    }
    onsets.sort(function (a, b) { return a.start - b.start; });
    if (source === 'arrangement') onsets.forEach(function (o) { o.arranged = true; });   // octaves move the tune, not the bass
    view.tabBaseOnsets = onsets; view.tabTuning = window.FakeBookTab.STANDARD;
    var routed = routeTab(onsets, window.FakeBookTab.STANDARD, position, null);
    view.tab = routed.res.events;
    view.tabInfo = { generated: true, source: source, style: source === 'arrangement' ? tabStyle() : null, dropped: routed.res.dropped, total: routed.res.total };
  }
  // Tab style for a worked-out arrangement: the melody over the score's bass line when it has one.
  function tabStyle() { return /^(melody|bass|chord)$/.test(opts.tabStyle) ? opts.tabStyle : (view && view.bass ? 'bass' : 'melody'); }

  /* ---- Fingering picks: the player pins tab columns to fingerings of their choice. Pins are kept per
     tune, by beat, with the pitches they played, so they follow the tune into another key. */
  function tabPins() { return (tune && opts.tabPins && opts.tabPins[opts.tune]) || []; }
  function setTabPins(list) {
    var all = Object.assign({}, opts.tabPins || {});
    if (list.length) all[opts.tune] = list; else delete all[opts.tune];
    opts.tabPins = all;
  }
  /* Plans a tab around the pins. original: an imported tab's fingerings, kept wherever the pins allow;
     otherwise the plain plan is the one kept, so a pin only moves the notes it has to. */
  // Octaves come first (Tab octave, then each pick's own octave over its scope); the shifted onsets are
  // what gets fingered and what the chooser offers. Sets view.tabOnsets / tabShift / tabWant / tabShort / tabPinInfo.
  function routeTab(onsets, tuning, position, original) {
    var FT = window.FakeBookTab, pins = tabPins();
    var oct = FT.shiftOctaves(onsets, { octave: tabOctave(), pins: pins, spanOf: barSpanAt });
    onsets = oct.onsets;
    view.tabOnsets = onsets; view.tabShift = oct.shift; view.tabWant = oct.want; view.tabShort = oct.short;
    // An imported fingering is only worth keeping where its notes are still the ones played.
    if (original) original = original.map(function (f, t) { return oct.shift[t] ? null : f; });
    var base = { tuning: tuning, maxFret: 22, position: position === 'reroute' ? 'auto' : position };
    var keep = original, res = null, info = null;
    if (!keep) {
      res = FT.plan(onsets, base);
      if (!pins.length) return { res: res, pins: null };
      keep = res.events.map(function (e) { return e.f; });
    }
    if (pins.length) info = FT.resolvePins(onsets, pins, { tuning: tuning, maxFret: 22, spanOf: barSpanAt, keep: keep });
    res = FT.plan(onsets, Object.assign({}, base, { fixed: info && info.fixed, near: info && info.near, keep: keep, stick: original ? 1 : 0.3 }));
    view.tabPinInfo = info;
    return { res: res, pins: info };
  }
  function tabOctave() { var k = Number(opts.tabOctave) || 0; return Math.max(-1, Math.min(2, k)); }
  var OCT_MARK = { '-2': '15mb', '-1': '8vb', '1': '8va', '2': '15ma', '3': '22ma' };
  function octaveWords(k) { return k > 0 ? (k === 1 ? 'an octave higher' : k + ' octaves higher') : k < 0 ? (k === -1 ? 'an octave lower' : -k + ' octaves lower') : 'as written'; }
  // "Play near" moves with the key: a position chosen in G is the same shape two frets higher in A.
  function tabPosition(concertKey) {
    var p = opts.tabPos;
    if (p === undefined || p === null || p === 'auto' || p === 'reroute') return p || 'auto';
    p = Number(p);
    if (opts.tabPosKey !== null && opts.tabPosKey !== undefined && concertKey) {
      p += mod(keyPc(concertKey) - opts.tabPosKey + 6, 12) - 6;
      if (p < 0) p += 12; else if (p > 12) p -= 12;
    }
    return p;
  }
  // The bar holding a moment of the tune: { bar, from, to } (bar 0 = the pickup).
  function barSpanAt(start) { var b = barAtTime(start); return [b.from, b.to]; }
  function barAtTime(start) {
    var t = tune;
    if (t.scoreBars) {
      var sb = t.scoreBars.filter(function (x) { return start >= x.start - EPS && start < x.start + x.len - EPS; })[0];
      if (sb) return { bar: sb.bar, from: sb.start, to: sb.start + sb.len };
    }
    if (start < 0) return { bar: 0, from: -t.M, to: 0 };                   // count the pickup as the end of a full bar
    var b = Math.floor(start / t.M + EPS);
    return { bar: b + 1, from: b * t.M, to: (b + 1) * t.M };
  }

  // Tab in another key: each note keeps its string if the new fret fits, else moves to the nearest string that has it.
  function moveTab(T, semis) {
    var n = T.lines, capo = T.capo || 0, maxFret = Math.max(12, 22 - capo);
    return T.events.map(function (e) {
      if (!semis) return { start: e.start, dur: e.dur, f: e.f };
      var used = {}, f = [];
      e.f.forEach(function (sf) {
        var midi = T.tuning[sf[0] - 1] + sf[1] + semis, best = null;
        for (var s = 1; s <= n; s++) {
          if (used[s]) continue;
          var fr = midi - T.tuning[s - 1];
          if (fr < 0 || fr > maxFret) continue;
          var cost = Math.abs(fr - sf[1]) + 2 * Math.abs(s - sf[0]);
          if (!best || cost < best.c) best = { s: s, fr: fr, c: cost };
        }
        if (best) { used[best.s] = true; f.push([best.s, best.fr]); }
      });
      return { start: e.start, dur: e.dur, f: f };
    });
  }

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
    if (d === 2) return onBeat(p) && (M !== 4 || p < EPS || near(p, 2));
    if (d === 1.5) return onBeat(p);
    if (d === 1) return onBeat(p) || (!rest && near(mod(p, 1), 0.5) && (M !== 4 || p + 1 <= 2 + EPS || p >= 2 - EPS) && M !== 3);
    if (d === 0.75) return onBeat(p);
    if (d === 0.5) return near(mod(p * 2, 1), 0) || near(mod(p * 2, 1), 1);
    return true;
  }
  function decompose(rel, len, rest, M) {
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
        var parts = decompose(it.rel + b.off, it.len, !it.p, b.i === 0 ? t.M : b.len);
        parts.forEach(function (pt, k) {
          b.pieces.push({ rest: !it.p, rel: pt.rel - b.off, beat: pt.rel, d: pt.d, idx: it.idx, p: it.p,
            tie: !!it.p && (k < parts.length - 1 || it.cont), tieFrom: !!it.p && (k > 0 || it.from) });
        });
      });
    });
    return bars;
  }

  var sheetEl = root.querySelector('[data-fb-sheet]');
  var nowEls = new Set(), nowBarEl = null, barEls = {}, shapeEls = [];
  var highlightSelectors = [
    '.fb-n[data-idx], .fb-sx:not(.fb-sxb)[data-idx], .fb-lyr[data-lyr-idx]',
    '.fb-sxb[data-idx], .fb-bn[data-idx]', '.fb-v2n[data-idx]', '.fb-tn[data-idx]'
  ];
  var highlightNodes = [];

  function indexHighlights() {
    highlightNodes = highlightSelectors.map(function (selector) {
      var nodesByNote = new Map();
      sheetEl.querySelectorAll(selector).forEach(function (node) {
        var lyrics = node.getAttribute('data-lyr-idx');
        var indices = lyrics ? lyrics.split(/\s+/) : [node.getAttribute('data-idx')];
        indices.forEach(function (index) {
          var key = Number(index);
          if (!nodesByNote.has(key)) nodesByNote.set(key, []);
          nodesByNote.get(key).push(node);
        });
      });
      return nodesByNote;
    });
  }
  function txt(x, y, s, cls, extra) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" class="' + cls + '"' + (extra || '') + '>' + MN.escape(s) + '</text>'; }
  function line(x1, y1, x2, y2, w, cls) { return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="currentColor" stroke-width="' + w + '"' + (cls ? ' class="' + cls + '"' : '') + '/>'; }
  function beatCountLabels(out, xAt, y, beats, extraClass, positions, pieces, edges) {
    var syllables = ['', 'e', '&', 'a'];
    var qs = positions ? positions.map(function (p) { return Math.round(p * 4); }) : Array.from({ length: beats * 4 }, function (_, i) { return i; });
    // A tied continuation is still counted. Include both ends even when the selected count
    // resolution would normally omit that subdivision, then join their count syllables below.
    (pieces || []).forEach(function (pc) { if (pc.p && (pc.tie || pc.tieFrom)) qs.push(Math.round(pc.rel * 4)); });
    qs = qs.filter(function (q, i) { return q >= 0 && q < beats * 4 && qs.indexOf(q) === i; }).sort(function (a, b) { return a - b; });
    qs.forEach(function (q) {
      var beat = Math.floor(q / 4) + 1;
      out.push(txt(xAt(q / 4), y, q % 4 ? syllables[q % 4] : String(beat), 'fb-beat-count' + (extraClass ? ' ' + extraClass : ''), ' text-anchor="middle"'));
    });
    (pieces || []).forEach(function (pc, i) {
      if (!pc.p || !pc.tie) return;
      var next = pieces.slice(i + 1).filter(function (candidate) { return candidate.p && candidate.idx === pc.idx && candidate.tieFrom; })[0];
      // With no later piece in this bar the note is tied over the barline: run the arc to the bar's right edge
      // so it meets the continuation arc that starts the next bar.
      var x1 = xAt(pc.rel), x2 = next ? xAt(next.rel) : edges ? edges.right : xAt(Math.min(beats, pc.rel + Math.max(0.35, (beats - pc.rel) * 0.75)));
      if (x2 <= x1 + 2) return;
      out.push('<path class="fb-count-tie" d="M' + (x1 + 3).toFixed(1) + ' ' + (y + 3).toFixed(1) + ' Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + (y + 7).toFixed(1) + ' ' + (x2 - 3).toFixed(1) + ' ' + (y + 3).toFixed(1) + '"/>');
    });
    (pieces || []).forEach(function (pc, i) {
      if (!pc.p || !pc.tieFrom) return;
      var previous = pieces.slice(0, i).some(function (candidate) { return candidate.p && candidate.idx === pc.idx && candidate.tie; });
      if (previous) return;
      var x2 = xAt(pc.rel), gap = Math.max(8, Math.abs(xAt(pc.rel + 0.35) - x2));
      var xs = edges ? Math.min(edges.left, x2 - 8) : x2 - gap;
      out.push('<path class="fb-count-tie is-continuation" d="M' + xs.toFixed(1) + ' ' + (y + 3).toFixed(1) + ' Q' + ((xs + x2) / 2).toFixed(1) + ' ' + (y + 7).toFixed(1) + ' ' + (x2 - 3).toFixed(1) + ' ' + (y + 3).toFixed(1) + '"/>');
    });
  }
  function beatGridPositions(mode, beats) {
    if (mode === 'quarter') return Array.from({ length: beats }, function (_, i) { return i; });
    if (mode === 'eighth') return Array.from({ length: beats * 2 }, function (_, i) { return i / 2; });
    return null;
  }

  function renderDrumBarNotes(out, bx, bw, staffTop, SP, drumSet, M, barNum) {
    var pad = 14;
    var usableW = bw - pad * 2;
    var xAt = function (bt) { return bx + pad + (bt / M) * usableW; };
    var hands = [];
    var feet = [];

    var dRows = DRUMS[drumSet] || DRUMS.swing || [];
    dRows.forEach(function (row) {
      var inst = row[0];
      for (var i = 1; i < row.length; i++) {
        var bt = row[i][0];
        if (bt >= M - EPS) continue;
        var x = xAt(bt);
        if (inst === 'ride') hands.push({ x: x, y: staffTop - 3, head: 'x', bt: bt, inst: 'ride' });
        else if (inst === 'snare') hands.push({ x: x, y: staffTop + 18, head: 'o', bt: bt, inst: 'snare' });
        else if (inst === 'rim') hands.push({ x: x, y: staffTop + 18, head: 'x', bt: bt, inst: 'rim' });
        else if (inst === 'hat') {
          if (drumSet === 'rock' || drumSet === 'twobeat' || drumSet === 'bossa') {
            hands.push({ x: x, y: staffTop, head: 'x', bt: bt, inst: 'hat' });
          } else {
            feet.push({ x: x, y: staffTop + 50, head: 'x', bt: bt, inst: 'hat' });
          }
        }
        else if (inst === 'kick') feet.push({ x: x, y: staffTop + 38, head: 'o', bt: bt, inst: 'kick' });
      }
    });

    if (opts.style === 'bossa') {
      var rimHits = BOSSA_RIM[(barNum - 1) % 2] || [];
      rimHits.forEach(function (bt) {
        if (bt < M - EPS) hands.push({ x: xAt(bt), y: staffTop + 18, head: 'x', bt: bt, inst: 'rim' });
      });
    }

    hands.sort(function (a, b) { return a.x - b.x || a.y - b.y; });
    feet.sort(function (a, b) { return a.x - b.x || a.y - b.y; });

    var handGroups = {};
    hands.forEach(function (h) {
      var k = Math.round(h.x);
      handGroups[k] = handGroups[k] || [];
      handGroups[k].push(h);
    });

    var handKeys = Object.keys(handGroups).map(Number).sort(function (a, b) { return a - b; });
    var stemTopY = staffTop - 22;

    handKeys.forEach(function (hx) {
      var list = handGroups[hx];
      var maxY = Math.max.apply(null, list.map(function (n) { return n.y; }));
      list.forEach(function (n) {
        if (n.head === 'x') {
          out.push('<path d="M' + (hx - 3.5).toFixed(1) + ' ' + (n.y - 3.5).toFixed(1) + 'L' + (hx + 3.5).toFixed(1) + ' ' + (n.y + 3.5).toFixed(1) + 'M' + (hx - 3.5).toFixed(1) + ' ' + (n.y + 3.5).toFixed(1) + 'L' + (hx + 3.5).toFixed(1) + ' ' + (n.y - 3.5).toFixed(1) + '" stroke="#1b1410" stroke-width="1.8" stroke-linecap="round"/>');
        } else {
          out.push('<ellipse cx="' + hx.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" rx="4.5" ry="3.3" transform="rotate(-20 ' + hx.toFixed(1) + ' ' + n.y.toFixed(1) + ')" fill="#1b1410"/>');
        }
      });
      out.push('<line class="fb-drum-stem" x1="' + (hx + 4).toFixed(1) + '" y1="' + maxY.toFixed(1) + '" x2="' + (hx + 4).toFixed(1) + '" y2="' + stemTopY.toFixed(1) + '" stroke="#1b1410" stroke-width="1.4"/>');
    });

    for (var bi = 0; bi < handKeys.length - 1; bi++) {
      var x1 = handKeys[bi], x2 = handKeys[bi + 1];
      if (x2 - x1 < usableW / M * 0.75) {
        out.push('<rect class="fb-drum-beam" x="' + (x1 + 3.5).toFixed(1) + '" y="' + stemTopY.toFixed(1) + '" width="' + (x2 - x1 + 1).toFixed(1) + '" height="3.2" fill="#1b1410"/>');
        bi++;
      }
    }

    var footGroups = {};
    feet.forEach(function (f) {
      var k = Math.round(f.x);
      footGroups[k] = footGroups[k] || [];
      footGroups[k].push(f);
    });
    var footKeys = Object.keys(footGroups).map(Number).sort(function (a, b) { return a - b; });
    var stemBotY = staffTop + 44 + 20;

    footKeys.forEach(function (fx) {
      var list = footGroups[fx];
      var minY = Math.min.apply(null, list.map(function (n) { return n.y; }));
      list.forEach(function (n) {
        if (n.head === 'x') {
          out.push('<path d="M' + (fx - 3.5).toFixed(1) + ' ' + (n.y - 3.5).toFixed(1) + 'L' + (fx + 3.5).toFixed(1) + ' ' + (n.y + 3.5).toFixed(1) + 'M' + (fx - 3.5).toFixed(1) + ' ' + (n.y + 3.5).toFixed(1) + 'L' + (fx + 3.5).toFixed(1) + ' ' + (n.y - 3.5).toFixed(1) + '" stroke="#1b1410" stroke-width="1.8" stroke-linecap="round"/>');
        } else {
          out.push('<ellipse cx="' + fx.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" rx="4.5" ry="3.3" transform="rotate(-20 ' + fx.toFixed(1) + ' ' + n.y.toFixed(1) + ')" fill="#1b1410"/>');
        }
      });
      out.push('<line class="fb-drum-stem" x1="' + (fx - 4).toFixed(1) + '" y1="' + minY.toFixed(1) + '" x2="' + (fx - 4).toFixed(1) + '" y2="' + stemBotY.toFixed(1) + '" stroke="#1b1410" stroke-width="1.4"/>');
    });
    return hands.concat(feet).map(function (n) { return n.bt; });
  }

  function renderDrumSheet() {
    if (!view || !tune) return;
    var legendEl = el('[data-fb-drum-legend]');
    if (legendEl) legendEl.hidden = false;
    var W = Math.max(320, Math.floor(sheetEl.clientWidth || 900));
    var M = tune.M;
    var styleKey = opts.style || tune.band || 'swing';
    var drumSet = styleKey === 'ballad' ? (M === 3 ? 'ballad3' : 'ballad4') : styleKey;
    var bpl = W >= 900 ? 4 : W >= 620 ? 3 : 2;
    var totalBars = tune.bars;
    var systems = [], cur = [];
    for (var b = 1; b <= totalBars; b++) {
      cur.push(b);
      if (cur.length === bpl || b === totalBars) {
        systems.push(cur);
        cur = [];
      }
    }

    var SP = 11;
    var staffH = 4 * SP;
    var rowH = opts.beatCounts !== 'off' ? 168 : 135;
    var headerW = 75;
    var out = [];
    var yTop = 52; // room above the first staff for the tempo line, then bar numbers, then stems

    systems.forEach(function (sys, si) {
      var firstSys = si === 0;
      if (firstSys) out.push('<g class="fb-system fb-drum-system" data-creation-primary>');
      var staffTop = yTop + si * rowH + 24;
      var staffBot = staffTop + staffH;
      var availW = W - headerW - 16;
      var barW = Math.floor(availW / bpl);

      for (var l = 0; l < 5; l++) {
        var ly = staffTop + l * SP;
        out.push('<line class="fb-drum-staffline" x1="10" y1="' + ly + '" x2="' + (headerW + sys.length * barW) + '" y2="' + ly + '" stroke="#3d352b" stroke-width="1.1"/>');
      }

      out.push(MN.clef('percussion', 16, staffBot, SP / 2));

      if (firstSys) {
        out.push('<text class="fb-drum-timesig" x="50" y="' + (staffTop + 18) + '" font-size="22" font-weight="700" font-family="Fraunces, serif" text-anchor="middle" fill="#1f1a14">' + M + '</text>');
        out.push('<text class="fb-drum-timesig" x="50" y="' + (staffTop + 38) + '" font-size="22" font-weight="700" font-family="Fraunces, serif" text-anchor="middle" fill="#1f1a14">4</text>');
        var grooveTitle = (STYLES[opts.style] ? STYLES[opts.style].label : 'Groove') + (opts.feel === 'swing' ? ' (Swing feel)' : ' (Straight)');
        out.push('<text x="' + headerW + '" y="' + (staffTop - 42) + '" font-size="12" font-weight="700" font-family="DM Sans, sans-serif" fill="#7a4508">♩ = ' + opts.tempo + ' · ' + MN.escape(grooveTitle) + '</text>');
      }

      out.push('<line class="fb-drum-barline" x1="' + headerW + '" y1="' + staffTop + '" x2="' + headerW + '" y2="' + staffBot + '" stroke="#1b1410" stroke-width="1.4"/>');

      sys.forEach(function (barNum, bi) {
        var bx = headerW + bi * barW;
        var ex = bx + barW;
        var isLast = barNum === totalBars;

        out.push('<rect class="fb-bar" data-bar="' + barNum + '" x="' + bx + '" y="' + (staffTop - 34) + '" width="' + barW + '" height="' + (staffH + 34 + 26) + '" rx="4"/>');
        out.push('<text class="fb-drum-barnum" x="' + (bx + 4) + '" y="' + (staffTop - 27) + '">' + barNum + '</text>');

        if (tune.sectionsByBar && tune.sectionsByBar[barNum]) {
          var sec = tune.sectionsByBar[barNum];
          out.push('<rect class="fb-sec-bg" x="' + (bx + 22) + '" y="' + (staffTop - 38) + '" width="18" height="15" rx="3"/>');
          out.push('<text class="fb-sec-txt" x="' + (bx + 31) + '" y="' + (staffTop - 26) + '" font-size="10" font-weight="800" text-anchor="middle">' + MN.escape(sec) + '</text>');
        }

        var drumOnsets = renderDrumBarNotes(out, bx, barW, staffTop, SP, drumSet, M, barNum);
        if (opts.beatCounts !== 'off') beatCountLabels(out, function (bt) { return bx + 14 + (bt / M) * (barW - 28); }, staffBot + 34, M, 'fb-drum-count', opts.beatCounts === 'written' ? drumOnsets : beatGridPositions(opts.beatCounts, M));

        if (isLast) {
          out.push('<line class="fb-drum-barline" x1="' + (ex - 8) + '" y1="' + staffTop + '" x2="' + (ex - 8) + '" y2="' + staffBot + '" stroke="#1b1410" stroke-width="1.3"/>');
          out.push('<rect x="' + (ex - 4) + '" y="' + staffTop + '" width="4" height="' + staffH + '" fill="#1b1410"/>');
          out.push('<circle cx="' + (ex - 14) + '" cy="' + (staffTop + 14) + '" r="2" fill="#1b1410"/>');
          out.push('<circle cx="' + (ex - 14) + '" cy="' + (staffTop + 26) + '" r="2" fill="#1b1410"/>');
        } else {
          out.push('<line class="fb-drum-barline" x1="' + ex + '" y1="' + staffTop + '" x2="' + ex + '" y2="' + staffBot + '" stroke="#1b1410" stroke-width="1.3"/>');
        }
      });
      if (firstSys) out.push('</g>');
    });

    var H = yTop + systems.length * rowH + 20;
    sheetEl.innerHTML = '<svg class="fb-drum-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' +
      MN.escape(tune.raw.title + ' drum notation chart, ' + STYLES[opts.style].label + ' groove, ' + tune.meter.join('/') + ' time') + '">' + out.join('') + '</svg>';

    nowEls.clear(); nowBarEl = null; barEls = {}; shapeEls = []; highlightNodes = [];
    sheetEl.querySelectorAll('.fb-bar').forEach(function (r) { barEls[r.getAttribute('data-bar')] = r; });
    scoreNav.refresh();
    paintLoop();
  }

  // Under the sheet: whether the worked-out tab could fit everything on a guitar.
  function renderTabNote() {
    var n = el('[data-fb-tab-note]');
    if (!n) return;
    var info = view.tabInfo, on = tabOn() && opts.sheetView !== 'drums';
    // Octaves asked for that the neck can't reach: say so, rather than quietly playing them elsewhere.
    var short = on && view.tabShort ? view.tabShort + ' beat' + (view.tabShort === 1 ? '' : 's') + ' couldn’t move ' +
      (tabOctave() > 0 || (view.tabWant || []).some(function (w) { return w > 0; }) ? 'up' : 'down') + ' as far as you asked: those notes would be off the end of the neck, so they stay as close as fits.' : '';
    if (!on || !info || !info.dropped) { n.hidden = !short; n.classList.remove('is-warn'); n.textContent = short; return; }
    var share = info.dropped / Math.max(1, info.total);
    n.hidden = false;
    n.classList.toggle('is-warn', share >= 0.05);
    n.textContent = (short ? short + ' ' : '') + (info.refingered ?
      'This position leaves out ' + info.dropped + ' of ' + info.total + ' notes. Try another fret area or As written to restore the original tab.' : share >= 0.05 ?
      'The tab leaves out ' + info.dropped + ' of ' + info.total +
        ' notes that do not fit together on the fretboard. Try Auto or another fret area.' :
      'The tab leaves out ' + info.dropped + ' note' + (info.dropped === 1 ? '' : 's') + ' that don’t fit on a guitar (too low, too high, or too far apart).');
  }

  function canShowTrebleChords() {
    return !!(tune && tune.staves.treble && INSTR[opts.instr].clef === 'treble' &&
      (opts.mode === 'score' || (opts.melody === 'original' && opts.rhythm === 'written')));
  }

  function showTrebleChords() { return opts.showTrebleChords && canShowTrebleChords(); }

  function renderSheet() {
    sheetEl.dispatchEvent(new Event('fakebook:before-render'));
    if (!view) return;
    var trebleToggle = el('[data-fb-show-treble-chords]'), hasTrebleChords = canShowTrebleChords();
    var stacked = opts.sheetView === 'lead' && showTrebleChords();
    root.classList.toggle('has-treble-chords', stacked);
    if (trebleToggle) {
      trebleToggle.closest('label').hidden = !hasTrebleChords || opts.sheetView === 'drums';
      trebleToggle.checked = !!opts.showTrebleChords && opts.sheetView === 'lead';
    }
    var sizeControl = el('[data-fb-sheet-size]');
    if (sizeControl) sizeControl.value = String(opts.zoom || 1);
    hideBarPop();
    root.classList.toggle('is-original-score', opts.sheetView === 'arrangement' && !!(tune.raw.score && tune.raw.score.musicxml));
    if (opts.sheetView === 'arrangement' && tune.raw.score && tune.raw.score.musicxml) {
      var arrangementLegend = el('[data-fb-drum-legend]');
      if (arrangementLegend) arrangementLegend.hidden = true;
      nowEls.clear(); nowBarEl = null; barEls = {}; highlightNodes = [];
      window.FakeBookArrangement.render(sheetEl, tune.raw.score.musicxml, opts.zoom || 1);
      scoreNav.refresh();
      return;
    }
    window.FakeBookArrangement.cancel(sheetEl);
    var legendEl = el('[data-fb-drum-legend]');
    if (opts.sheetView === 'drums') {
      if (legendEl) legendEl.hidden = false;
      renderDrumSheet();
      return;
    }
    if (legendEl) legendEl.hidden = true;
    var W = Math.max(300, Math.floor(sheetEl.clientWidth || 900));
    // Zoom: zooming out shrinks the notation and fits more bars on each line (an overview of a long song).
    var zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, opts.zoom || 1));
    var S = Math.max(3.4, (W >= 900 ? 10 : W >= 620 ? 9 : 7) * zoom);
    var t = tune, M = t.M, ins = INSTR[opts.instr], C = MN.clefs[ins.clef];
    var sig = keySig(view.writtenKey), bars = layoutBars(stacked ? view.treble : view.written, t);
    if (stacked) {
      var melodyIdx = 0;
      bars.forEach(function (b) { b.pieces.forEach(function (pc) {
        if (!pc.p) return;
        var onset = b.start + pc.rel;
        while (melodyIdx + 1 < view.written.length && view.written[melodyIdx + 1].start <= onset + EPS) melodyIdx++;
        var melody = view.written[melodyIdx];
        pc.staffIdx = pc.idx;
        pc.ps = view.treble[pc.idx].ps;
        pc.idx = melody && melody.p && melody.p.midi === pc.p.midi &&
          onset >= melody.start - EPS && onset < melody.start + melody.dur - EPS ? melodyIdx : -1;
        pc.melodyOnset = pc.idx >= 0 && near(onset, melody.start);
      }); });
    }
    var bpl = Math.max(1, Math.round((W >= 900 ? 4 : W >= 620 ? 3 : 2) / zoom));
    var systems = [], cur = [];
    bars.forEach(function (b) {
      cur.push(b);
      if (cur.filter(function (x) { return x.i > 0; }).length === bpl) { systems.push(cur); cur = []; }
    });
    if (cur.length) systems.push(cur);
    var half = S / 2, headW = 295 * S / 250, wholeW = 426 * S / 250;
    // Note names: 'under' prints each letter beneath its staff; 'notes' (default) puts it in a coloured badge on the head, MuseScore-style.
    var namesUnder = !!opts.names && opts.nameStyle === 'under', namesOn = !!opts.names && !namesUnder;
    // The same named heads are used in the pioneer lesson scores.
    var headWidth = function (base) { return namesOn ? (base >= 4 ? 2.1 : 1.84) * S : base === 4 ? wholeW : headW; };
    // ks = the key signature's accidental for this letter on this staff.
    var nameHead = function (p, cx, cy, base, ks) { return MN.namedHead(p, cx, cy, base, ks, S, 'fb-nhead'); };
    var out = [], placed = {}, y = S * 0.6, padL = 1.9 * S, padR = 1.1 * S;
    var stepOf = function (p) { return p.dia - C.bottom; };
    var showV2 = !!view.voice2, v2Placed = {};
    if (showV2) layoutBars(view.voice2, t).forEach(function (vb, i) { bars[i].v2Bar = vb; bars[i].hasV2 = vb.pieces.some(function (pc) { return !pc.rest; }); });
    var showLyrics = lyricsOn(), verses = showLyrics ? t.lyrics.verses : [];
    var firstIdxForSrc = {}, firstVerseSrc = [];
    if (showLyrics) {
      view.written.forEach(function (e, idx) {
        if (e.src >= 0 && firstIdxForSrc[e.src] === undefined) firstIdxForSrc[e.src] = idx;
      });
      verses.forEach(function (v, vi) {
        var keys = Object.keys(v.bySrc).map(Number).filter(function (k) { return v.bySrc[k] && v.bySrc[k].text; }).sort(function (a, b) { return a - b; });
        firstVerseSrc[vi] = keys.length ? keys[0] : -1;
      });
    }
    // Finger numbers over the melody: one right-hand route through the whole tune (FakeBookMelody's
    // five-finger positions), so each bar's first finger follows from the last bar's. Suggestions only.
    var fingerAt = {};
    if (opts.showFingers && window.FakeBookMelody && opts.sheetView !== 'drums') {
      var fingerPcs = [];
      bars.forEach(function (fb) { fb.pieces.forEach(function (fp) {
        if (fp.p && !fp.tieFrom && (!stacked || fp.melodyOnset)) fingerPcs.push(fp);
      }); });
      var fingerPlan = window.FakeBookMelody.pianoFive(fingerPcs.map(function (fp) { return { dia: fp.p.dia, midi: fp.p.midi, name: fp.p.l }; }), 'right');
      fingerPcs.forEach(function (fp, fi) { if (fingerPlan[fi]) fingerAt[fp.idx] = fingerPlan[fi].finger; });
    }
    // A change of meter (a 2/4 bar in a 4/4 song) prints a real time signature at the start of its bar, on every staff.
    if (t.scoreBars) bars.forEach(function (b) {
      var sbi = -1;
      t.scoreBars.forEach(function (x, xi) { if (x.bar === b.i && sbi < 0) sbi = xi; });
      var sb = t.scoreBars[sbi], prevSb = sbi > 0 ? t.scoreBars[sbi - 1] : null;
      if (sb && prevSb && prevSb.meter.join('/') !== sb.meter.join('/')) { b.tsMeter = sb.meter; b.tsW = (String(sb.meter[0]).length > 1 ? 3.4 : 2.4) * S; }
    });
    var marks = t.marks || {}, markAt = function (start) { return marks[(+start).toFixed(3)] || null; };
    var hasStrokes = Object.keys(marks).some(function (k) { return marks[k].st; });
    var f1 = function (n) { return n.toFixed(1); };
    // ⊓ down stroke / V up stroke, the top of the mark at y (guitar books print them over staff and tab).
    var strokeMark = function (dir, cx, y) {
      var h = 0.85 * S, sw = (0.13 * S).toFixed(2);
      if (dir === 'd') return '<g class="fb-stroke"><title>Down stroke</title><path d="M' + f1(cx - 0.55 * S) + ' ' + f1(y + h) + 'V' + f1(y) + 'H' + f1(cx + 0.55 * S) + 'V' + f1(y + h) + '" fill="none" stroke="currentColor" stroke-width="' + sw + '"/>' +
        '<rect x="' + f1(cx - 0.55 * S) + '" y="' + f1(y) + '" width="' + f1(1.1 * S) + '" height="' + f1(0.24 * S) + '" fill="currentColor"/></g>';
      return '<g class="fb-stroke"><title>Up stroke</title><path d="M' + f1(cx - 0.45 * S) + ' ' + f1(y) + 'L' + f1(cx) + ' ' + f1(y + h) + 'L' + f1(cx + 0.45 * S) + ' ' + f1(y) + '" fill="none" stroke="currentColor" stroke-width="' + sw + '"/></g>';
    };
    // A rolled chord: a wavy line beside it, the arrow pointing the way the roll travels (up = low note first).
    var rollMark = function (dir, x, y1, y2) {
      var amp = 0.26 * S, step = 0.45 * S, d = 'M' + f1(x) + ' ' + f1(y1 + (dir === 'u' ? 0.4 * S : 0)), k = 0;
      for (var yy = y1 + (dir === 'u' ? 0.4 * S : 0); yy < y2 - (dir === 'd' ? 0.4 * S : 0) - 1e-6; yy += step, k++) d += 'L' + f1(x + (k % 2 ? -amp : amp)) + ' ' + f1(Math.min(y2, yy + step));
      var head = dir === 'u' ? 'M' + f1(x - 0.4 * S) + ' ' + f1(y1 + 0.55 * S) + 'L' + f1(x) + ' ' + f1(y1) + 'L' + f1(x + 0.4 * S) + ' ' + f1(y1 + 0.55 * S)
        : 'M' + f1(x - 0.4 * S) + ' ' + f1(y2 - 0.55 * S) + 'L' + f1(x) + ' ' + f1(y2) + 'L' + f1(x + 0.4 * S) + ' ' + f1(y2 - 0.55 * S);
      return '<g class="fb-roll"><title>Rolled chord, ' + (dir === 'u' ? 'lowest' : 'highest') + ' note first</title><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (0.12 * S).toFixed(2) + '"/><path d="' + head + '" fill="none" stroke="currentColor" stroke-width="' + (0.12 * S).toFixed(2) + '"/></g>';
    };
    // Measure: which notes need an accidental, and how much room each piece wants
    // (longer notes get more space, but not proportionally more, as engravers do).
    bars.forEach(function (b) {
      var mem = {}, total = 0;
      var group = [];
      b.stemGroups = [];
      function finishGroup() {
        if (!group.length) return;
        var sum = group.reduce(function (s, pc) {
          return s + (stepOf(pc.p) + stepOf(pc.ps ? pc.ps[0] : pc.p)) / 2;
        }, 0);
        group.forEach(function (pc) { pc.up = b.hasV2 || sum / group.length < 4; });
        b.stemGroups.push(group);
        group = [];
      }
      b.pieces.forEach(function (pc) {
        var base = BASE[pc.d] || [pc.d, 0];
        if (!pc.p || base[0] > 0.5 || (group.length && Math.floor(pc.beat + EPS) !== Math.floor(group[0].beat + EPS))) finishGroup();
        if (pc.p) group.push(pc);
        if (base[0] > 0.5) finishGroup();
      });
      finishGroup();
      b.pieces.forEach(function (pc) {
        pc.acc = 0;
        if (pc.p) {
          var columns = [], steps = [];
          pc.heads = (pc.ps || [pc.p]).slice().sort(function (a, b) { return b.dia - a.dia; }).map(function (p, i) {
            var prev = steps[i - 1], step = stepOf(p);
            var offset = prev && prev.step - step <= 1 && !prev.offset
              ? (pc.up ? 1 : -1) * (headWidth((BASE[pc.d] || [pc.d])[0]) - 0.12 * S) : 0;
            var mk = p.l + ':' + p.o, cur = mem[mk] !== undefined ? mem[mk] : keyAcc(sig, p.l);
            var accidental = -1;
            if (!pc.tieFrom && cur !== p.a) {
              accidental = columns.findIndex(function (lastStep) { return lastStep - step >= 6; });
              if (accidental < 0) accidental = columns.length;
              columns[accidental] = step;
            }
            if (!pc.tieFrom) mem[mk] = p.a;
            var head = { p: p, step: step, offset: offset, accidental: accidental };
            steps.push(head);
            return head;
          });
          pc.leftOffset = Math.min.apply(null, pc.heads.map(function (head) { return head.offset; }));
          pc.rightOffset = Math.max.apply(null, pc.heads.map(function (head) { return head.offset; }));
          pc.acc = columns.length * 1.3 * S - pc.leftOffset;
          // Room ahead of the note for its grace notes and a rolled-chord line.
          var pmk = !pc.tieFrom ? markAt(b.start + pc.rel) : null;
          pc.graceW = pmk && pmk.g ? pmk.g.length * 1.15 * S + 0.3 * S : 0;
          pc.rollW = pmk && pmk.ar && pc.heads.length > 1 ? 1.1 * S : 0;
          pc.mk = pmk;
          pc.acc += pc.graceW + pc.rollW;
        }
        var lyrW = 0;
        if (showLyrics && pc.p && !pc.tieFrom && (!stacked || pc.melodyOnset)) {
          var lsrc = view.written[pc.idx] ? view.written[pc.idx].src : -1;
          if (pc.idx === firstIdxForSrc[lsrc]) {
            verses.forEach(function (v, vi) {
              var syl = v.bySrc[lsrc];
              if (syl && syl.text) {
                var pref = verses.length > 1 && lsrc === firstVerseSrc[vi] ? (v.mark + '. ').length : 0;
                var w = ((syl.text.length + pref) * 0.68 + (syl.hyphen ? 0.75 : 0.45)) * S;
                if (w > lyrW) lyrW = w;
              }
            });
          }
        }
        pc.nw = Math.max(S * (1.5 + 2.1 * Math.sqrt(pc.whole ? 1 : pc.d)) + pc.acc + (pc.rightOffset || 0), lyrW);
        pc.cum = total; total += pc.nw;
      });
      b.natural = Math.max(b.i === 0 ? 4 * S : 9 * S, padL + (b.tsW || 0) + total + padR);
    });
    var chordsByBar = {};
    chordSymbolX = {};
    view.writtenChords.forEach(function (c, ci) { (chordsByBar[c.bar] = chordsByBar[c.bar] || []).push({ c: c, ci: ci }); });
    // Extra staves from an imported score, drawn under the melody and lined up with it in time.
    var showBass = !!(view.bass && opts.showBass !== false), showTab = !!(view.tab && tabOn()), showPos = !!view.pos;
    // "Bass part on my horn's staff": the same line in the instrument's clef, key and transposition (drawing only).
    var bassHorn = !!(showBass && view.bassHorn && opts.bassFor === 'horn'), bassEvents = bassHorn ? view.bassHorn : view.bass;
    var CB = bassHorn ? C : MN.clefs.bass, sigB = bassHorn ? sig : keySig(view.concertKey), tabGap = 1.3 * S, tabLines = view.tabLines || 6;
    // Choose fingerings: pickable columns, the pinned ones, and where the hand moves to a new position.
    var tabPick = showTab && tabPickOn(), tabPinned = {}, tabHands = tabPick ? window.FakeBookFingering.handMarks(view.tab) : {};
    if (showTab && view.tabPinInfo) view.tabPinInfo.used.forEach(function (u) { tabPinned[view.tabOnsets[u.index].start.toFixed(3)] = true; });
    // Beats moved by octaves get an 8va / 8vb line over the tab (and a row of room for it).
    var tabShiftAt = {};
    if (showTab && view.tabShift) view.tabOnsets.forEach(function (o, t) { if (view.tabShift[t]) tabShiftAt[o.start.toFixed(3)] = view.tabShift[t]; });
    var tabOctRow = Object.keys(tabShiftAt).length ? 1.3 * S : 0;
    var tabMarkRow = showTab && hasStrokes ? 1.5 * S : 0;               // ⊓ / V strum marks over the tab
    renderTabNote();
    if (showBass) layoutBars(bassEvents, t).forEach(function (bb, i) { bars[i].bassBar = bb; });
    var ksw = Math.max(Math.abs(sig), showBass ? Math.abs(sigB) : 0);
    var bassPlaced = {};
    bassPlacedAll = bassPlaced; lastS = S;
    // With a bass staff, space each bar by the notes of BOTH staves, so a busy left hand gets the room it needs
    // even where the melody is a single rest (heads of one beat line up in one column).
    if (showBass || showV2) bars.forEach(function (b) {
      var slots = [], bm = {}, vm = {};
      var add = function (rel, nw, acc) {
        for (var i = 0; i < slots.length; i++) if (near(slots[i].rel, rel)) { slots[i].nw = Math.max(slots[i].nw, nw); slots[i].acc = Math.max(slots[i].acc, acc); return; }
        slots.push({ rel: rel, nw: nw, acc: acc });
      };
      b.pieces.forEach(function (pc) { add(pc.rel, pc.nw, pc.acc); });
      if (b.bassBar) b.bassBar.pieces.forEach(function (pc) {
        if (pc.rest) { if (!pc.whole) add(pc.rel, S * (1.5 + 2.1 * Math.sqrt(pc.d)), false); return; }
        var acc = false;
        bassEvents[pc.idx].ps.forEach(function (p) {
          var mk = p.l + ':' + p.o, cur = bm[mk] !== undefined ? bm[mk] : keyAcc(sigB, p.l);
          if (!pc.tieFrom && cur !== p.a) acc = true;
          bm[mk] = p.a;
        });
        add(pc.rel, S * (1.5 + 2.1 * Math.sqrt(pc.whole ? 1 : pc.d)) + (acc ? 1.3 * S : 0), acc ? 1.3 * S : 0);
      });
      // The second right-hand voice shares the treble staff, so its notes take room in the same columns.
      if (b.v2Bar) b.v2Bar.pieces.forEach(function (pc) {
        if (pc.rest) return;
        var acc = false;
        view.voice2[pc.idx].ps.forEach(function (p) {
          var mk = p.l + ':' + p.o, cur = vm[mk] !== undefined ? vm[mk] : keyAcc(sig, p.l);
          if (!pc.tieFrom && cur !== p.a) acc = true;
          vm[mk] = p.a;
        });
        add(pc.rel, S * (1.5 + 2.1 * Math.sqrt(pc.whole ? 1 : pc.d)) + (acc ? 1.3 * S : 0), acc ? 1.3 * S : 0);
      });
      slots.sort(function (a, c) { return a.rel - c.rel; });
      var total = 0;
      slots.forEach(function (sl, i) { sl.cum = total; total += sl.nw; sl.len = (i + 1 < slots.length ? slots[i + 1].rel : b.len) - sl.rel; });
      b.slots = slots; b.slotTotal = total;
      b.natural = Math.max(b.i === 0 ? 4 * S : 9 * S, padL + (b.tsW || 0) + total + padR);
    });

    systems.forEach(function (sys, si) {
      var first = si === 0;
      var hx = 0.4 * S, header = hx + 3.3 * S + ksw * 1.05 * S + (first ? 2.6 * S : 0) + 0.9 * S;
      // Blend equal bar widths (tidy lead-sheet look) with each bar's natural width.
      var full = sys.filter(function (b) { return b.i > 0; }).length, avail = W - header - 2;
      var nat = sys.reduce(function (a, b) { return a + b.natural; }, 0) + Math.max(0, bpl - full) * 14 * S;
      var weights = sys.map(function (b) { return b.i === 0 ? b.natural / nat : 0.5 * b.natural / nat + 0.5 / Math.max(full, bpl) * (1 - (sys[0].i === 0 ? sys[0].natural / nat : 0)); });
      var unit = avail;
      // vertical extents
      var top = 8, bottom = 0;
      sys.forEach(function (b) {
        b.pieces.forEach(function (pc) {
          if (!pc.p) return;
          var hi = pc.heads[0].step, lo = pc.heads[pc.heads.length - 1].step;
          var up = pc.up, hasStem = BASE[pc.d][0] < 4;
          top = Math.max(top, (up && hasStem ? hi + 7 : hi) + (pc.trip && up ? 3 : 0));
          bottom = Math.min(bottom, (!up && hasStem ? lo - 7 : lo) - (pc.trip && !up ? 3 : 0));
        });
      });
      sys.forEach(function (b) {
        if (!b.v2Bar) return;
        b.v2Bar.pieces.forEach(function (pc) {
          if (!pc.p) return;
          view.voice2[pc.idx].ps.forEach(function (p) { var st = stepOf(p); top = Math.max(top, st + 1); bottom = Math.min(bottom, (BASE[pc.d][0] < 4 ? st - 7 : st) - 1); });
        });
      });
      var sysStart = sys[0].start, sysEnd = sys[sys.length - 1].start + sys[sys.length - 1].len;
      var sysDyn = (t.dynamics || []).filter(function (d) { return d.start >= sysStart - EPS && d.start < sysEnd - EPS; });
      var dynY = 0, noteTop = (top - 8) * half, noteBot = -bottom * half + (sysDyn.length ? 2.3 * S : 0);
      var strokeRow = hasStrokes && !showTab && sys.some(function (b) { return b.pieces.some(function (pc) { return pc.mk && pc.mk.st; }); }) ? 1.6 * S : 0;
      var secH = t.hasSections ? 1.6 * S : 0;
      var staffTop = y + 3.6 * S + secH + noteTop + strokeRow, staffBot = staffTop + 4 * S;
      var chordBase = staffTop - noteTop - strokeRow - 1.4 * S;
      dynY = staffBot - bottom * half + 1.9 * S;
      var lyricRowH = 1.65 * S, lyricTop = staffBot + noteBot + (namesUnder ? 3.8 : 2.2) * S;
      var lyricH = showLyrics ? verses.length * lyricRowH + 0.4 * S : 0;
      var rowsBottom = staffBot + noteBot + (namesUnder && !showLyrics ? 2.6 : 1.4) * S + lyricH, bassTop = 0, bassBot = 0, tabTop = 0;
      if (showBass) {
        var btop = 8, bbot = 0, bchord = 0;
        sys.forEach(function (b) {
          b.bassBar.pieces.forEach(function (pc) {
            if (!pc.p) return;
            bassEvents[pc.idx].ps.forEach(function (p) { var st = p.dia - CB.bottom; btop = Math.max(btop, st + 1); bbot = Math.min(bbot, st - 1); });
            bchord = Math.max(bchord, bassEvents[pc.idx].ps.length);
          });
        });
        bassTop = staffBot + noteBot + (namesUnder ? 3.6 : 2.2) * S + lyricH + Math.max(0, btop - 8) * half;
        bassBot = bassTop + 4 * S;
        rowsBottom = bassBot - bbot * half + 1.2 * S + (namesUnder ? (bchord + 0.4) * 1.25 * S : 0);
      }
      if (showTab) {
        tabTop = (showBass ? rowsBottom + 0.8 * S : staffBot + noteBot + (namesUnder ? 3.8 : 2.4) * S + lyricH) + tabOctRow + tabMarkRow;
        rowsBottom = tabTop + (tabLines - 1) * tabGap + (tabPick ? 2.2 : 1.2) * S;      // room for the hand positions
      }
      var helpTop = 0, helpH = 0;
      var posS = S * diagramScale(), POSH = showPos ? window.FakeBookPosition.height(view.pos.inst, posS) : 0, posTop = 0;
      if (showPos) {
        posTop = (showTab || showBass ? rowsBottom : staffBot + noteBot + (namesUnder ? 3.6 : 2.2) * S + lyricH) + 0.4 * S;
        rowsBottom = posTop + POSH + 0.6 * S;
      }
      if (shapesRowOn() || (showPos && opts.showAnalysis)) {
        helpTop = (showPos || showTab || showBass ? rowsBottom : staffBot + noteBot + (namesUnder ? 3.6 : 2.2) * S + lyricH) + S;
        helpH = (shapesRowOn() ? shapeSize().rowH * S : 0) + (showPos && opts.showAnalysis ? 13 * S : 0);
        rowsBottom = helpTop + helpH;
      }
      var x = header;
      out.push('<g class="fb-system"' + (si === 0 ? ' data-creation-primary' : '') + '>');
      // bar backgrounds (click / highlight targets)
      var bx = header;
      sys.forEach(function (b, k) {
        var bw = weights[k] * unit;
        b.x = bx; b.w = bw; bx += bw;
        out.push('<rect class="fb-bar" data-bar="' + b.i + '" x="' + b.x.toFixed(1) + '" y="' + (chordBase - 1.6 * S).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (rowsBottom - chordBase + 1.6 * S).toFixed(1) + '" rx="' + (0.6 * S) + '"><title>Bar ' + (b.i || 'pickup') + '</title></rect>');
      });
      for (var li = 0; li < 5; li++) out.push(line(hx, staffTop + li * S, bx, staffTop + li * S, Math.max(1, S * 0.11), 'fb-staffline'));
      out.push(line(hx, staffTop, hx, staffBot, Math.max(1, S * 0.13)));
      out.push(MN.clef(ins.clef, hx + 0.7 * S, staffBot, half, 'fb-clef'));
      var kx = hx + 3.5 * S;
      for (var ki = 0; ki < Math.abs(sig); ki++) {
        var st = sig > 0 ? C.sharp[ki] : C.flat[ki];
        out.push(MN.accidental(sig > 0 ? 1 : -1, kx + ki * 1.05 * S, staffBot - st * half, S, 'fb-keysig'));
      }
      var tx = kx + ksw * 1.05 * S + 1.2 * S;
      if (first) {
        out.push(txt(tx, staffTop + 2 * S, String(t.meter[0]), 'fb-timesig', ' font-size="' + (2.75 * S) + '"'));
        out.push(txt(tx, staffBot, String(t.meter[1]), 'fb-timesig', ' font-size="' + (2.75 * S) + '"'));
      }
      if (showBass) {
        for (var bl = 0; bl < 5; bl++) out.push(line(hx, bassTop + bl * S, bx, bassTop + bl * S, Math.max(1, S * 0.11), 'fb-staffline'));
        out.push(MN.clef(bassHorn ? ins.clef : 'bass', hx + 0.7 * S, bassBot, half, 'fb-clef'));
        for (var bki = 0; bki < Math.abs(sigB); bki++) {
          out.push(MN.accidental(sigB > 0 ? 1 : -1, kx + bki * 1.05 * S, bassBot - (sigB > 0 ? CB.sharp[bki] : CB.flat[bki]) * half, S, 'fb-keysig'));
        }
        if (first) {
          out.push(txt(tx, bassTop + 2 * S, String(t.meter[0]), 'fb-timesig', ' font-size="' + (2.75 * S) + '"'));
          out.push(txt(tx, bassBot, String(t.meter[1]), 'fb-timesig', ' font-size="' + (2.75 * S) + '"'));
        }
      }
      if (showTab) {
        var tabBot = tabTop + (tabLines - 1) * tabGap;
        for (var tl = 0; tl < tabLines; tl++) out.push(line(hx, tabTop + tl * tabGap, bx, tabTop + tl * tabGap, Math.max(1, S * 0.1), 'fb-staffline fb-tabline'));
        var tabMid = (tabTop + tabBot) / 2, tabStep = Math.min(1.7 * S, (tabBot - tabTop) / 3);
        ['T', 'A', 'B'].forEach(function (ch, ci) {
          out.push(txt(hx + 1.7 * S, tabMid + (ci - 1) * tabStep + 0.75 * S, ch, 'fb-tab-clef', ' font-size="' + (1.45 * S) + '" text-anchor="middle"'));
        });
      }
      if (showPos) {
        out.push(txt(hx + 1.7 * S, posTop + POSH / 2 + 0.7 * S, window.FakeBookPosition.TAG[view.pos.inst], 'fb-tab-clef', ' font-size="' + (1.05 * S) + '" text-anchor="middle"'));
        out.push(line(hx, posTop, bx, posTop, Math.max(1, S * 0.08), 'fb-pos-rule'));
      }
      var sysBot = showTab ? tabTop + (tabLines - 1) * tabGap : showBass ? bassBot : staffBot;
      if (sysBot !== staffBot) out.push(line(hx, staffTop, hx, sysBot, Math.max(1, S * 0.13)));
      var firstBar = sys.filter(function (b) { return b.i > 0; })[0];
      if (firstBar && firstBar.i > 1) out.push(txt(hx, chordBase - 1.5 * S + S, String(firstBar.i), 'fb-barnum', ' font-size="' + (1.1 * S) + '"'));

      sys.forEach(function (b, k) {
        var used = (b.slots ? b.slotTotal : b.pieces.reduce(function (a, pc) { return a + pc.nw; }, 0)) || 1;
        var lp = padL + (b.tsW || 0), k2 = (b.w - lp - padR) / used;
        if (b.slots) {
          b.slots.forEach(function (sl) { sl.x0 = b.x + lp + sl.cum * k2; sl.head = sl.x0 + sl.acc; });
          b.pieces.forEach(function (pc) {
            var sl = b.slots.filter(function (x) { return near(x.rel, pc.rel); })[0];
            pc.x0 = sl.x0; pc.head = sl.head;
          });
        } else b.pieces.forEach(function (pc) { pc.x0 = b.x + lp + pc.cum * k2; pc.head = pc.x0 + pc.acc; });
        var xAt = function (rel) {                       // x of the musical time rel, for chord symbols
          var ps = b.slots || b.pieces;
          if (!ps || !ps.length) {
            return b.x + lp + (b.w - lp - padR) * (b.len > 0 ? Math.min(1, Math.max(0, rel / b.len)) : 0);
          }
          for (var i = 0; i < ps.length; i++) {
            if (near(ps[i].rel, rel)) return ps[i].head;
          }
          for (var i = 0; i < ps.length; i++) {
            if (ps[i].rel > rel) {
              if (i === 0) {
                var frac0 = ps[0].rel > EPS ? Math.min(1, Math.max(0, rel / ps[0].rel)) : 0;
                return (b.x + lp) + (ps[0].head - (b.x + lp)) * frac0;
              }
              var a = ps[i - 1];
              var dRel = ps[i].rel - a.rel;
              return dRel > EPS ? a.head + (ps[i].head - a.head) * (rel - a.rel) / dRel : a.head;
            }
          }
          var last = ps[ps.length - 1];
          var lastDur = (last.len || last.real || last.d || (b.len - last.rel));
          var barEnd = b.x + b.w - padR;
          var frac = lastDur > EPS ? Math.min(1, Math.max(0, (rel - last.rel) / lastDur)) : 0;
          return last.head + (barEnd - last.head) * frac;
        };
        if (b.tsMeter) {
          // The new meter, engraved like the opening time signature (and stacked in the tab, as guitar books do).
          var tsx = b.x + 0.35 * S + b.tsW / 2, tsAttrs = ' font-size="' + (2.75 * S) + '" text-anchor="middle"';
          var tsPair = function (top, bot, attrs) { out.push(txt(tsx, top, String(b.tsMeter[0]), 'fb-timesig', attrs)); out.push(txt(tsx, bot, String(b.tsMeter[1]), 'fb-timesig', attrs)); };
          tsPair(staffTop + 2 * S, staffBot, tsAttrs);
          if (showBass) tsPair(bassTop + 2 * S, bassBot, tsAttrs);
          if (showTab) {
            var tabH = (tabLines - 1) * tabGap;
            tsPair(tabTop + tabH / 2 - 0.05 * S, tabTop + tabH - 0.15 * S, ' font-size="' + Math.min(2.75 * S, tabH * 0.55).toFixed(1) + '" text-anchor="middle"');
          }
        }
        var secBoxW = 0;
        if (b.section) {
          var secX = b.x + (k === 0 ? 0.3 * S : 0.1 * S);
          var secY = chordBase - 2.2 * S;
          var secText = b.section;
          secBoxW = Math.max(1.7 * S, secText.length * 0.9 * S + 0.8 * S);
          var secBoxH = 1.6 * S;
          out.push('<g class="fb-section-tag"><rect x="' + secX.toFixed(1) + '" y="' + secY.toFixed(1) + '" width="' + secBoxW.toFixed(1) + '" height="' + secBoxH.toFixed(1) + '" rx="' + (0.35 * S).toFixed(1) + '" class="fb-sec-bg"/><text x="' + (secX + secBoxW / 2).toFixed(1) + '" y="' + (secY + secBoxH * 0.72).toFixed(1) + '" class="fb-sec-txt" font-size="' + (1.1 * S).toFixed(1) + '" text-anchor="middle">' + MN.escape(secText) + '</text></g>');
        }
        // chord symbols
        var lastChordRight = -Infinity;
        // An imported score's opening rests (a count-in, a drum intro) carry no chord name: nothing sounds there yet.
        (chordsByBar[b.i] || []).filter(function (o) { return t.firstSound == null || o.c.start + o.c.dur > t.firstSound + EPS; }).forEach(function (o, oi) {
          var cx = xAt(o.c.start - b.start) - 0.4 * S;
          if (b.section && oi === 0 && cx < b.x + secBoxW + 0.3 * S) {
            cx = b.x + secBoxW + 0.3 * S;
          }
          if (oi > 0 && cx < lastChordRight + 0.6 * S) {
            cx = lastChordRight + 0.6 * S;
          }
          var lab = sheetChordLabels(o.c, view.writtenKey), shown = lab.main || lab.fn;
          var textEstWidth = (lab.main.length + (lab.main && lab.fn ? lab.fn.length + 1 : lab.fn.length)) * 1.05 * S;
          lastChordRight = cx + textEstWidth;
          chordSymbolX[o.ci] = cx;
          out.push('<text class="fb-chord' + (lab.main ? '' : ' fb-chord-fn') + (o.ci === chordSel ? ' is-sel' : '') + '" data-ci="' + o.ci + '" x="' + cx.toFixed(1) + '" y="' + chordBase.toFixed(1) + '" font-size="' + (1.75 * S) + '" tabindex="0" role="button" aria-label="Chord ' + MN.escape(chordName(o.c)) + (lab.fn ? ', ' + MN.escape(lab.fn) : '') + ', bar ' + b.i + '">' + MN.escape(shown) + (lab.main && lab.fn ? '<tspan class="fb-fn" dx="' + (0.45 * S).toFixed(1) + '" font-size="' + (1.3 * S).toFixed(1) + '">' + MN.escape(lab.fn) + '</tspan>' : '') + '</text>');
        });
        // Dynamics under the staff, where each one takes effect.
        sysDyn.forEach(function (d) {
          if (d.start < b.start - EPS || d.start >= b.start + b.len - EPS) return;
          out.push('<text class="fb-dyn" x="' + f1(xAt(d.start - b.start)) + '" y="' + f1(dynY) + '" font-size="' + f1(1.7 * S) + '"><title>Dynamic: ' + MN.escape(d.mark) + '</title>' + MN.escape(d.mark) + '</text>');
        });
        // accidental memory per bar
        var placedBar = [], infoByPiece = new Map();
        b.pieces.forEach(function (pc) {
          var base = BASE[pc.d] || [pc.d, 0], cx;
          if (pc.rest) {
            var mid = staffTop + 2 * S;
            if (pc.whole || base[0] === 4) {
              cx = pc.whole ? b.x + b.w / 2 : pc.head + 0.6 * S;
              out.push('<rect class="fb-rest" x="' + (cx - 0.6 * S).toFixed(1) + '" y="' + (staffTop + S).toFixed(1) + '" width="' + (1.2 * S).toFixed(1) + '" height="' + (0.5 * S).toFixed(1) + '"/>');
            } else if (base[0] === 2) {
              cx = pc.head + 0.6 * S;
              out.push('<rect class="fb-rest" x="' + (cx - 0.6 * S).toFixed(1) + '" y="' + (mid - 0.5 * S).toFixed(1) + '" width="' + (1.2 * S).toFixed(1) + '" height="' + (0.5 * S).toFixed(1) + '"/>');
            } else {
              cx = pc.head + 0.2 * S;
              out.push(MN.glyph(base[0] === 1 ? 'restQuarter' : base[0] === 0.5 ? 'rest8' : 'rest16', cx, mid, S, 'fb-restg'));
            }
            return;
          }
          var ny = staffBot - stepOf(pc.p) * half, nx = pc.head + headW / 2;
          var hw = headWidth(base[0]);
          var g = ['<g class="fb-n' + (pc.heads.length > 1 ? ' fb-treble-chord' : '') + '" data-idx="' + pc.idx + '">'];
          var ledgers = new Map(), dots = new Set(), namedHeads = [];
          var heads = pc.heads.map(function (head) {
            var px = nx + head.offset, py = staffBot - head.step * half;
            MN.ledgerSteps(head.step).forEach(function (ls) {
              var span = ledgers.get(ls) || [px, px];
              ledgers.set(ls, [Math.min(span[0], px), Math.max(span[1], px)]);
            });
            return { x: px, y: py };
          });
          ledgers.forEach(function (span, ls) {
            var ly = staffBot - ls * half;
            g.push(line(span[0] - hw / 2 - 0.45 * S, ly, span[1] + hw / 2 + 0.45 * S, ly, Math.max(1, S * 0.12)));
          });
          pc.heads.forEach(function (head, i) {
            var xy = heads[i], p = head.p;
            if (head.accidental >= 0) g.push(MN.accidental(p.a, nx + pc.leftOffset - hw / 2 - (head.accidental + 1) * 1.3 * S, xy.y, S));
            if (namesOn) namedHeads.push(nameHead(p, xy.x, xy.y, base[0], keyAcc(sig, p.l)));
            else g.push(MN.glyph(base[0] >= 4 ? 'whole' : base[0] >= 2 ? 'half' : 'quarter', xy.x - hw / 2, xy.y, S, 'fb-head'));
            if (base[1]) {
              var dotStep = head.step + (mod(head.step, 2) === 0 ? 1 : 0);
              while (dots.has(dotStep)) dotStep -= 2;
              dots.add(dotStep);
              g.push('<circle cx="' + (nx + pc.rightOffset + hw / 2 + 0.5 * S).toFixed(1) + '" cy="' + (staffBot - dotStep * half).toFixed(1) + '" r="' + (0.17 * S).toFixed(2) + '" fill="currentColor"/>');
            }
          });
          if (pc.mk) {
            var mk = pc.mk, yTop = Math.min.apply(null, heads.map(function (h) { return h.y; })), yBot = Math.max.apply(null, heads.map(function (h) { return h.y; }));
            if (mk.st && strokeRow) g.push(strokeMark(mk.st, nx, chordBase + 0.55 * S));
            if (pc.rollW) g.push(rollMark(mk.ar, pc.x0 + pc.graceW + 0.45 * S, yTop - 0.6 * S, yBot + 0.6 * S));
            // Grace notes: small slashed eighths just ahead of the note, a step count away from its top note.
            if (pc.graceW) mk.g.forEach(function (gn, gi) {
              var gStep = pc.heads[0].step + gn.d, gx = pc.x0 + 0.55 * S + gi * 1.15 * S, gy = staffBot - gStep * half, r = 0.4 * S;
              MN.ledgerSteps(gStep).forEach(function (ls) { var ly = staffBot - ls * half; g.push(line(gx - 0.75 * r - 0.35 * S, ly, gx + 0.75 * r + 0.35 * S, ly, Math.max(1, S * 0.1))); });
              var sx = gx + 0.36 * S, sTop = gy - 2.3 * S;
              g.push('<g class="fb-grace"><title>Grace note</title><ellipse cx="' + f1(gx) + '" cy="' + f1(gy) + '" rx="' + f1(r * 1.15) + '" ry="' + f1(r * 0.8) + '" transform="rotate(-20 ' + f1(gx) + ' ' + f1(gy) + ')" fill="currentColor"/>' +
                '<path d="M' + f1(sx) + ' ' + f1(gy) + 'V' + f1(sTop) + 'q' + f1(0.2 * S) + ' ' + f1(0.6 * S) + ' ' + f1(0.75 * S) + ' ' + f1(1.1 * S) + '" fill="none" stroke="currentColor" stroke-width="' + (0.1 * S).toFixed(2) + '"/>' +
                (gn.sl ? '<path d="M' + f1(sx - 0.55 * S) + ' ' + f1(sTop + 1.25 * S) + 'l' + f1(1.1 * S) + ' ' + f1(-0.75 * S) + '" stroke="currentColor" stroke-width="' + (0.1 * S).toFixed(2) + '"/>' : '') + '</g>');
            });
          }
          var info = { pc: pc, x: nx, y: ny, heads: heads, hw: hw, base: base[0], sys: si, g: g, namedHeads: namedHeads };
          placedBar.push(info);
          infoByPiece.set(pc, info);
          var tieIdx = stacked ? pc.staffIdx : pc.idx;
          (placed[tieIdx] = placed[tieIdx] || []).push(info);
          if (namesUnder) g.push(txt(nx, staffBot + noteBot + 2.3 * S, pc.heads.map(function (h) { return noteName(h.p); }).reverse().join(' '), 'fb-name', ' font-size="' + (1.15 * S) + '" text-anchor="middle"'));
        });
        // stems, flags and beams
        b.stemGroups.forEach(function (group) {
          var gr = group.map(function (pc) { return infoByPiece.get(pc); });
          if (gr[0].base >= 4) return;
          var up = gr[0].pc.up;
          var sx = function (n) { return up ? n.x + n.hw / 2 - 0.06 * S : n.x - n.hw / 2 + 0.06 * S; };
          var stemStart = function (n) { return n.heads[up ? n.heads.length - 1 : 0].y; };
          var stemEnd = function (n) { return n.heads[up ? 0 : n.heads.length - 1].y; };
          if (gr.length === 1) {
            var n = gr[0], tip = stemEnd(n) + (up ? -3.5 : 3.5) * S;
            n.g.push(line(sx(n), stemStart(n), sx(n), tip, (0.12 * S).toFixed(2), 'fb-stem'));
            if (n.base <= 0.5) n.g.push(MN.glyph('flag' + (n.base === 0.25 ? '16' : '8') + (up ? 'Up' : 'Down'), sx(n), tip, S));
            n.up = up; n.tip = tip;
            return;
          }
          var beamY = up ? Math.min.apply(null, gr.map(stemEnd)) - 3.3 * S : Math.max.apply(null, gr.map(stemEnd)) + 3.3 * S;
          var th = 0.48 * S, dir = up ? 1 : -1;
          gr.forEach(function (n) { n.up = up; n.tip = beamY; n.g.push(line(sx(n), stemStart(n), sx(n), beamY, (0.12 * S).toFixed(2), 'fb-stem')); });
          var x1 = sx(gr[0]), x2 = sx(gr[gr.length - 1]);
          out.push('<rect class="fb-beam" x="' + x1.toFixed(1) + '" y="' + (up ? beamY : beamY - th).toFixed(1) + '" width="' + (x2 - x1 + 0.12 * S).toFixed(1) + '" height="' + th.toFixed(1) + '"/>');
          gr.forEach(function (n, i) {
            if (n.base !== 0.25) return;
            var y2 = beamY + dir * 0.8 * S, a, c;
            var nb = gr[i + 1], pb = gr[i - 1];
            if (nb && nb.base === 0.25) { a = sx(n); c = sx(nb); }
            else if (pb && pb.base === 0.25) return;
            else if (pb) { a = sx(n) - 1.1 * S; c = sx(n); }
            else { a = sx(n); c = sx(n) + 1.1 * S; }
            out.push('<rect class="fb-beam" x="' + a.toFixed(1) + '" y="' + (up ? y2 : y2 - th).toFixed(1) + '" width="' + (c - a + 0.12 * S).toFixed(1) + '" height="' + th.toFixed(1) + '"/>');
          });
        });
        placedBar.forEach(function (n) {
          n.g.push.apply(n.g, n.namedHeads);
          // A finger number sits on the side of the head away from its stem, clear of the chord symbols above.
          if (fingerAt[n.pc.idx] !== undefined && !n.pc.tieFrom && (!stacked || n.pc.melodyOnset)) {
            var fingerY = n.up === false ? n.heads[0].y - 1.1 * S : n.heads[n.heads.length - 1].y + 2.1 * S;
            n.g.push(txt(n.x, fingerY, String(fingerAt[n.pc.idx]), 'fb-finger', ' font-size="' + (1.05 * S) + '" text-anchor="middle"'));
          }
          n.g.push('</g>'); out.push(n.g.join(''));
        });
        // triplets: a 3 over each beat's worth (bracketed when the notes aren't beamed together)
        var trip = [], tripLen = 0;
        b.pieces.forEach(function (pc) {
          if (!pc.trip) { trip = []; tripLen = 0; return; }
          trip.push(pc); tripLen += pc.real;
          if (!near(tripLen, Math.round(tripLen))) return;
          var ns = placedBar.filter(function (n) { return trip.indexOf(n.pc) >= 0; });
          var up = ns.filter(function (n) { return n.up; }).length * 2 >= ns.length;
          var ys = ns.map(function (n) { return n.tip !== undefined ? n.tip : n.y; }).concat(up ? [staffTop + S] : [staffBot - S]);
          var ty = up ? Math.min.apply(null, ys) - 0.7 * S : Math.max.apply(null, ys) + 0.7 * S;
          var x1 = trip[0].head, x2 = trip[trip.length - 1].head + headW, xm = (x1 + x2) / 2;
          if (trip.some(function (pc) { return pc.d > 0.5; }) || trip.some(function (pc) { return pc.rest; })) {
            var hook = up ? 0.6 * S : -0.6 * S;
            out.push('<path class="fb-tuplet-br" d="M' + x1.toFixed(1) + ' ' + (ty + hook).toFixed(1) + ' V' + ty.toFixed(1) + ' H' + (xm - 0.8 * S).toFixed(1) + ' M' + (xm + 0.8 * S).toFixed(1) + ' ' + ty.toFixed(1) + ' H' + x2.toFixed(1) + ' V' + (ty + hook).toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="' + (0.1 * S).toFixed(2) + '"/>');
          }
          out.push(txt(xm, ty + 0.45 * S, '3', 'fb-tuplet', ' font-size="' + (1.3 * S) + '" text-anchor="middle"'));
          trip = []; tripLen = 0;
        });
        if (showBass) drawStaffLine(b, xAt, { pieces: b.bassBar.pieces, events: bassEvents, bot: bassBot, top: bassTop, clef: CB, sig: sigB, cls: 'fb-bn', placed: bassPlaced, names: true, bbot: bbot });
        if (showV2 && b.v2Bar) drawStaffLine(b, xAt, { pieces: b.v2Bar.pieces, events: view.voice2, bot: staffBot, top: staffTop, clef: C, sig: sig, cls: 'fb-v2n', placed: v2Placed, up: false, skipRests: true });
        if (showTab) drawTabBar(b, xAt);
        if (showPos && view.pos.bars[b.i]) out.push(window.FakeBookPosition.draw(view.pos.inst, view.pos.bars[b.i], b.x, posTop, b.w, POSH, posS));
        if (shapesRowOn() || (showPos && opts.showAnalysis)) out.push(drawMeasureHelp(b, helpTop, helpH, S, showPos, saxCellsFor(b, placedBar)));
        if (opts.beatCounts !== 'off') beatCountLabels(out, function (rel) { return xAt(rel); }, rowsBottom + 1.25 * S, Math.floor(b.len + EPS), 'fb-lead-count', opts.beatCounts === 'written' ? b.pieces.map(function (pc) { return pc.rel; }) : beatGridPositions(opts.beatCounts, Math.floor(b.len + EPS)), b.pieces, { left: b.x + 2, right: b.x + b.w - 2 });
        // bar line (through each staff of the system)
        var last = si === systems.length - 1 && k === sys.length - 1;
        var ex = b.x + b.w;
        var spans = [[staffTop, staffBot]];
        if (showBass) spans.push([bassTop, bassBot]);
        if (showTab) spans.push([tabTop, tabTop + (tabLines - 1) * tabGap]);
        spans.forEach(function (sp) {
          if (last) { out.push(line(ex - 0.9 * S, sp[0], ex - 0.9 * S, sp[1], Math.max(1, S * 0.12))); out.push('<rect x="' + (ex - 0.5 * S).toFixed(1) + '" y="' + sp[0].toFixed(1) + '" width="' + (0.5 * S).toFixed(1) + '" height="' + (sp[1] - sp[0]).toFixed(1) + '" fill="currentColor"/>'); }
          else out.push(line(ex, sp[0], ex, sp[1], Math.max(1, S * 0.12)));
        });
        b.staffTop = staffTop;
        b.placedBar = placedBar;
      });
      if (showLyrics) {
        var sysNotes = [];
        sys.forEach(function (b) { (b.placedBar || []).forEach(function (n) { sysNotes.push(n); }); });
        verses.forEach(function (v, vi) {
          var vy = lyricTop + vi * lyricRowH, items = [];
          sysNotes.forEach(function (n) {
            if (n.pc.tieFrom || (stacked && !n.pc.melodyOnset)) return;
            var ev = view.written[n.pc.idx], src = ev ? ev.src : -1;
            if (src < 0 || n.pc.idx !== firstIdxForSrc[src]) return;
            var syl = v.bySrc[src];
            if (!syl || !syl.text) return;
            var prefix = verses.length > 1 && src === firstVerseSrc[vi] ? (v.mark + '. ') : '';
            var fullText = prefix + syl.text;
            var halfW = Math.max(0.45, fullText.length * 0.34) * S;
            var srcSet = [src].concat(syl.extendsTo || []);
            var spanNotes = sysNotes.filter(function (m) {
              var mev = view.written[m.pc.idx];
              return mev && srcSet.indexOf(mev.src) >= 0;
            });
            var lyrIdxs = [];
            view.written.forEach(function (wev, widx) { if (srcSet.indexOf(wev.src) >= 0) lyrIdxs.push(widx); });
            items.push({
              n: n, src: src, syl: syl, prefix: prefix, halfW: halfW,
              x: Math.max(sys[0].x + 0.45 * S + halfW, n.x),
              lastN: spanNotes[spanNotes.length - 1] || n,
              spanCount: spanNotes.length,
              lyrIdxs: lyrIdxs
            });
          });
          for (var ii = 1; ii < items.length; ii++) {
            var prevIt = items[ii - 1], curIt = items[ii];
            var minGap = (prevIt.syl.hyphen ? 0.55 : 0.2) * S;
            var wantX = prevIt.x + prevIt.halfW + minGap + curIt.halfW;
            if (curIt.x < wantX) curIt.x = Math.min(curIt.n.x + 0.8 * S, wantX);
          }
          items.forEach(function (it, idx) {
            var nextIt = items[idx + 1];
            var gLyr = ['<g class="fb-lyr" data-idx="' + it.n.pc.idx + '" data-lyr-idx="' + it.lyrIdxs.join(' ') + '" data-verse="' + MN.escape(v.mark) + '">'];
            gLyr.push('<text class="fb-lyric" x="' + it.x.toFixed(1) + '" y="' + vy.toFixed(1) + '" font-size="' + (1.18 * S).toFixed(1) + '" text-anchor="middle">' +
              (it.prefix ? '<tspan class="fb-lyric-num">' + MN.escape(it.prefix) + '</tspan>' : '') +
              MN.escape(it.syl.text) + '</text>');
            if (it.syl.hyphen) {
              var hmx = nextIt ? (it.x + it.halfW + nextIt.x - nextIt.halfW) / 2 : Math.min(bx - 0.45 * S, it.x + it.halfW + 0.65 * S);
              gLyr.push('<text class="fb-lyric-hyph" x="' + hmx.toFixed(1) + '" y="' + vy.toFixed(1) + '" font-size="' + (1.12 * S).toFixed(1) + '" text-anchor="middle">-</text>');
            } else if (it.spanCount > 1 || (it.syl.extendsTo && it.syl.extendsTo.length)) {
              var ex1 = it.x + it.halfW + 0.22 * S, ex2 = it.lastN.x + it.lastN.hw / 2;
              if (nextIt) ex2 = Math.min(ex2, nextIt.x - nextIt.halfW - 0.25 * S);
              if (ex2 > ex1 + 0.35 * S) gLyr.push(line(ex1, vy, ex2, vy, (0.11 * S).toFixed(2), 'fb-lyric-ext'));
            }
            gLyr.push('</g>');
            out.push(gLyr.join(''));
          });
        });
      }
      out.push('</g>');
      sys.endX = bx; sys.startX = header;
      y = opts.beatCounts !== 'off' ? rowsBottom + 3 * S : (showBass || showTab || showPos || shapesRowOn() ? rowsBottom + 1.4 * S : staffBot + noteBot + (namesUnder ? 3.4 : 1.8) * S + lyricH + 1.4 * S);

      // One bar of a staff line that sits on the melody's time grid: the bass-clef staff, or the second right-hand voice
      // on the treble staff (cfg.up false: stems down). Notes and chords at the melody's x for the same beat.
      function drawStaffLine(b, xAt, cfg) {
        var mem = {}, infos = [], bp = cfg.pieces, bassTop = cfg.top, bassBot = cfg.bot, CB = cfg.clef, sigB = cfg.sig, bbot = cfg.bbot;
        bp.forEach(function (pc) {
          var base = BASE[pc.d] || [pc.d, 0], hx0 = xAt(pc.rel);
          if (pc.rest) {
            if (cfg.skipRests) return;
            var mid = bassTop + 2 * S, rx;
            if (pc.whole || base[0] === 4) { rx = pc.whole ? b.x + b.w / 2 : hx0 + 0.6 * S; out.push('<rect class="fb-rest" x="' + (rx - 0.6 * S).toFixed(1) + '" y="' + (bassTop + S).toFixed(1) + '" width="' + (1.2 * S).toFixed(1) + '" height="' + (0.5 * S).toFixed(1) + '"/>'); }
            else if (base[0] === 2) { rx = hx0 + 0.6 * S; out.push('<rect class="fb-rest" x="' + (rx - 0.6 * S).toFixed(1) + '" y="' + (mid - 0.5 * S).toFixed(1) + '" width="' + (1.2 * S).toFixed(1) + '" height="' + (0.5 * S).toFixed(1) + '"/>'); }
            else out.push(MN.glyph(base[0] === 1 ? 'restQuarter' : base[0] === 0.5 ? 'rest8' : 'rest16', hx0 + 0.2 * S, mid, S, 'fb-restg'));
            return;
          }
          var ps = cfg.events[pc.idx].ps, hw = headWidth(base[0]), nx = hx0 + headW / 2;
          var steps = ps.map(function (p) { return p.dia - CB.bottom; });
          var lo = Math.min.apply(null, steps), hi = Math.max.apply(null, steps), up = cfg.up !== undefined ? cfg.up : (lo + hi) / 2 < 4;
          var g = ['<g class="' + cfg.cls + '" data-idx="' + pc.idx + '">'], heads = [], ys = [], prev = null, shifted = false, accN = 0;
          ps.forEach(function (p, i) {
            var st = steps[i], ny = bassBot - st * half;
            MN.ledgerSteps(st).forEach(function (ls) { var ly = bassBot - ls * half; g.push(line(nx - hw / 2 - 0.45 * S, ly, nx + hw / 2 + 0.45 * S, ly, Math.max(1, S * 0.12))); });
            var mk = p.l + ':' + p.o, cur = mem[mk] !== undefined ? mem[mk] : keyAcc(sigB, p.l);
            if (!pc.tieFrom && cur !== p.a) { g.push(MN.accidental(p.a, nx - hw / 2 - 1.3 * S - (accN % 2) * 1.1 * S, bassBot - st * half, S)); accN++; }
            mem[mk] = p.a;
            var off = prev !== null && st - prev === 1 && !shifted ? (up ? hw - 0.1 * S : -(hw - 0.1 * S)) : 0;   // seconds sit side by side
            shifted = off !== 0; prev = st;
            if (namesOn) heads.push(nameHead(p, nx + off, ny, base[0], keyAcc(sigB, p.l)));
            else g.push(MN.glyph(base[0] >= 4 ? 'whole' : base[0] >= 2 ? 'half' : 'quarter', nx - hw / 2 + off, ny, S, 'fb-head'));
            if (base[1]) g.push('<circle cx="' + (nx + hw / 2 + 0.5 * S + Math.max(0, off)).toFixed(1) + '" cy="' + (ny - (mod(st, 2) === 0 ? half : 0)).toFixed(1) + '" r="' + (0.17 * S).toFixed(2) + '" fill="currentColor"/>');
            ys.push(ny);
          });
          if (namesUnder && cfg.names) {
            var nameY = bassBot - bbot * half + 1.9 * S;
            ps.slice().sort(function (a, c) { return c.midi - a.midi; }).forEach(function (p, i) {
              g.push(txt(nx, nameY + i * 1.25 * S, noteName(p), 'fb-name', ' font-size="' + (1.15 * S) + '" text-anchor="middle"'));
            });
          }
          var info = { pc: pc, g: g, heads: heads, x: nx, ys: ys, hw: hw, base: base[0], up: up, cen: (lo + hi) / 2, sys: si };
          infos.push(info);
          (cfg.placed[pc.idx] = cfg.placed[pc.idx] || []).push(info);
        });
        // stems, flags and beams: eighths and sixteenths inside one beat are beamed together, as on the melody staff
        var groups = [], grp = [];
        infos.forEach(function (n, i) {
          var prevN = i ? infos[i - 1] : null;
          var adjacent = prevN && bp.indexOf(n.pc) === bp.indexOf(prevN.pc) + 1;
          if (n.base <= 0.5 && grp.length && adjacent && Math.floor(n.pc.beat + EPS) === Math.floor(grp[0].pc.beat + EPS)) grp.push(n);
          else { if (grp.length) groups.push(grp); grp = n.base <= 0.5 ? [n] : []; if (n.base > 0.5) groups.push([n]); }
        });
        if (grp.length) groups.push(grp);
        var sw = (0.12 * S).toFixed(2);
        groups.forEach(function (gr) {
          if (gr[0].base >= 4) return;
          if (gr.length === 1) {
            var n = gr[0], up = n.up, sx = up ? n.x + n.hw / 2 - 0.06 * S : n.x - n.hw / 2 + 0.06 * S;
            var y0 = up ? Math.max.apply(null, n.ys) : Math.min.apply(null, n.ys), tip = up ? Math.min.apply(null, n.ys) - 3.5 * S : Math.max.apply(null, n.ys) + 3.5 * S;
            n.g.push(line(sx, y0, sx, tip, sw, 'fb-stem'));
            if (n.base <= 0.5) n.g.push(MN.glyph('flag' + (n.base === 0.25 ? '16' : '8') + (up ? 'Up' : 'Down'), sx, tip, S));
            if (n.pc.trip) n.g.push(txt(n.x, up ? tip - 0.5 * S : tip + 1.4 * S, '3', 'fb-tuplet', ' font-size="' + (1.1 * S) + '" text-anchor="middle"'));
            return;
          }
          var gUp = cfg.up !== undefined ? cfg.up : gr.reduce(function (a, n) { return a + n.cen; }, 0) / gr.length < 4;
          var allY = [].concat.apply([], gr.map(function (n) { return n.ys; }));
          var beamY = gUp ? Math.min.apply(null, allY) - 3.3 * S : Math.max.apply(null, allY) + 3.3 * S, th = 0.48 * S, dir = gUp ? 1 : -1;
          var gsx = function (n) { return gUp ? n.x + n.hw / 2 - 0.06 * S : n.x - n.hw / 2 + 0.06 * S; };
          gr.forEach(function (n) {
            n.up = gUp;
            n.g.push(line(gsx(n), gUp ? Math.max.apply(null, n.ys) : Math.min.apply(null, n.ys), gsx(n), beamY, sw, 'fb-stem'));
          });
          var x1 = gsx(gr[0]), x2 = gsx(gr[gr.length - 1]);
          out.push('<rect class="fb-beam" x="' + x1.toFixed(1) + '" y="' + (gUp ? beamY : beamY - th).toFixed(1) + '" width="' + (x2 - x1 + 0.12 * S).toFixed(1) + '" height="' + th.toFixed(1) + '"/>');
          gr.forEach(function (n, i) {
            if (n.base !== 0.25) return;
            var y2 = beamY + dir * 0.8 * S, a, c, nb = gr[i + 1], pb = gr[i - 1];
            if (nb && nb.base === 0.25) { a = gsx(n); c = gsx(nb); }
            else if (pb && pb.base === 0.25) return;
            else if (pb) { a = gsx(n) - 1.1 * S; c = gsx(n); }
            else { a = gsx(n); c = gsx(n) + 1.1 * S; }
            out.push('<rect class="fb-beam" x="' + a.toFixed(1) + '" y="' + (gUp ? y2 : y2 - th).toFixed(1) + '" width="' + (c - a + 0.12 * S).toFixed(1) + '" height="' + th.toFixed(1) + '"/>');
          });
          if (gr.some(function (n) { return n.pc.trip; })) out.push(txt((x1 + x2) / 2, gUp ? beamY - 0.6 * S : beamY + 1.7 * S, '3', 'fb-tuplet', ' font-size="' + (1.1 * S) + '" text-anchor="middle"'));
        });
        infos.forEach(function (n) { n.g.push(n.heads.join('')); n.g.push('</g>'); out.push(n.g.join('')); });
      }
      // One bar of tablature: the fret on each string at the moment each note starts. With Choose
      // fingerings on, each column is a button (one tab stop for the whole tab; arrows move along it).
      function drawTabBar(b, xAt) {
        var runs = [];
        view.tab.forEach(function (e, idx) {
          if (e.start < b.start - EPS || e.start >= b.start + b.len - EPS) return;
          var x = xAt(e.start - b.start) + headW / 2, at = e.start.toFixed(3), pinned = !!tabPinned[at], pick = tabPick && e.f.length, k = tabShiftAt[at] || 0;
          var run = runs[runs.length - 1];
          if (k && run && run.k === k) run.x2 = x; else if (k) runs.push({ k: k, x1: x, x2: x }); else runs.push({ k: 0 });
          out.push('<g class="fb-tn' + (pinned ? ' is-pinned' : '') + (pick ? ' fb-tn-pick' : '') + '" data-idx="' + idx + '" data-tab-at="' + at + '"' +
            (pick ? ' role="button" tabindex="-1" aria-haspopup="dialog" aria-keyshortcuts="Enter ArrowLeft ArrowRight ArrowUp ArrowDown Shift+ArrowUp Shift+ArrowDown Delete" aria-label="' + MN.escape(tabColumnLabel(e, pinned, k)) + '"' : '') + '>');
          if (pick) out.push('<rect class="fb-tn-hit" x="' + (x - 1.3 * S).toFixed(1) + '" y="' + (tabTop - 2 * S).toFixed(1) + '" width="' + (2.6 * S).toFixed(1) + '" height="' + ((tabLines - 1) * tabGap + 4.2 * S).toFixed(1) + '" rx="' + (0.5 * S).toFixed(1) + '"/>');
          if (pinned) out.push('<path class="fb-tab-pin" d="M' + x.toFixed(1) + ' ' + (tabTop - 1.8 * S).toFixed(1) + 'l' + (0.45 * S).toFixed(1) + ' ' + (0.45 * S).toFixed(1) + 'l' + (-0.45 * S).toFixed(1) + ' ' + (0.45 * S).toFixed(1) + 'l' + (-0.45 * S).toFixed(1) + ' ' + (-0.45 * S).toFixed(1) + 'z"><title>Your pick</title></path>');
          if (tabPick && tabHands[idx] !== undefined) out.push(txt(x, tabTop + (tabLines - 1) * tabGap + 1.85 * S, window.FakeBookFingering.ROMAN[tabHands[idx]], 'fb-tab-hand', ' font-size="' + (0.95 * S) + '" text-anchor="middle"'));
          e.f.forEach(function (sf) {
            var ty = tabTop + (sf[0] - 1) * tabGap, label = String(sf[1]), w = label.length * 0.72 * S + 0.3 * S;
            out.push('<rect class="fb-tab-bg" x="' + (x - w / 2).toFixed(1) + '" y="' + (ty - 0.62 * S).toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + (1.24 * S).toFixed(1) + '"/>');
            out.push(txt(x, ty + 0.45 * S, label, 'fb-tab-fret', ' font-size="' + (1.25 * S) + '" text-anchor="middle"'));
          });
          var mk = e.f.length ? markAt(e.start) : null;
          if (mk) {
            var strs = e.f.map(function (sf) { return sf[0]; }), hiS = Math.min.apply(null, strs), loS = Math.max.apply(null, strs);
            if (mk.st && tabMarkRow) out.push(strokeMark(mk.st, x, tabTop - 1.35 * S));
            if (mk.ar && strs.length > 1) out.push(rollMark(mk.ar, x - 1.15 * S, tabTop + (hiS - 1) * tabGap - 0.5 * S, tabTop + (loS - 1) * tabGap + 0.5 * S));
            // Grace notes: small frets just ahead of the note, on their own strings (moved with the key).
            if (mk.g) mk.g.forEach(function (g, gi) {
              if (!g.f) return;
              var gf = g.f[1] + (view.tabShiftSemis || 0);
              if (gf < 0 || gf > 24) return;
              var gx = x - (mk.ar ? 2.5 : 1.7) * S - gi * 1.1 * S, gy = tabTop + (g.f[0] - 1) * tabGap, gl = String(gf), gw = gl.length * 0.55 * S + 0.2 * S;
              out.push('<g class="fb-tab-grace"><title>Grace note</title><rect class="fb-tab-bg" x="' + (gx - gw / 2).toFixed(1) + '" y="' + (gy - 0.48 * S).toFixed(1) + '" width="' + gw.toFixed(1) + '" height="' + (0.96 * S).toFixed(1) + '"/>' +
                txt(gx, gy + 0.33 * S, gl, 'fb-tab-fret fb-tab-grace-fret', ' font-size="' + (0.92 * S).toFixed(1) + '" text-anchor="middle"') + '</g>');
            });
          }
          out.push('</g>');
        });
        // 8va ---┐ over each run of beats moved by the same octaves (8vb under-reads the same way on tab)
        runs.forEach(function (r) {
          if (!r.k) return;
          var y = tabTop - 2.35 * S - tabMarkRow, label = OCT_MARK[r.k] || '', x1 = r.x1 - 0.7 * S, tw = label.length * 0.78 * S, x2 = Math.max(r.x2 + 0.8 * S, x1 + tw + 0.6 * S);
          out.push('<g class="fb-tab-oct"><title>' + MN.escape('Tab ' + octaveWords(r.k) + ' than the staff') + '</title>' +
            txt(x1, y + 0.4 * S, label, 'fb-tab-oct-label', ' font-size="' + (1.3 * S).toFixed(1) + '"') +
            (x2 > x1 + tw + 0.3 * S ? '<path class="fb-tab-oct-line" d="M' + (x1 + tw + 0.25 * S).toFixed(1) + ' ' + y.toFixed(1) + 'H' + x2.toFixed(1) + 'v' + ((r.k > 0 ? 0.55 : -0.55) * S).toFixed(1) + '" stroke-width="' + (0.1 * S).toFixed(2) + '"/>' : '') + '</g>');
        });
      }
    });

    // bass-staff and second-voice ties
    [bassPlaced, v2Placed].forEach(function (placedMap) { Object.keys(placedMap).forEach(function (idx) {
      var list = placedMap[idx];
      for (var i = 0; i < list.length - 1; i++) {
        var a = list[i], c = list[i + 1];
        if (!a.pc.tie) continue;
        var below = !a.up, bulge = below ? 1.1 * S : -1.1 * S, dy = below ? 0.55 * S : -0.55 * S;
        a.ys.forEach(function (yy, j) {
          var cy = c.ys[j] !== undefined ? c.ys[j] : yy;
          var arc = function (x1, x2, y1) { return '<path class="fb-tie" d="M' + x1.toFixed(1) + ' ' + (y1 + dy).toFixed(1) + ' Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + (y1 + dy + bulge).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + (y1 + dy).toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="' + (0.16 * S).toFixed(2) + '"/>'; };
          if (a.sys === c.sys) out.push(arc(a.x + a.hw / 2 - 0.1 * S, c.x - c.hw / 2 + 0.1 * S, yy));
          else { out.push(arc(a.x + a.hw / 2, systems[a.sys].endX - 0.2 * S, yy)); out.push(arc(systems[c.sys].startX - 1.2 * S, c.x - c.hw / 2, cy)); }
        });
      }
    }); });

    // ties
    Object.keys(placed).forEach(function (idx) {
      var list = placed[idx];
      for (var i = 0; i < list.length - 1; i++) {
        var a = list[i], c = list[i + 1];
        if (!a.pc.tie) continue;
        var below = a.up !== false, dy = below ? 0.55 * S : -0.55 * S, bulge = below ? 1.1 * S : -1.1 * S;
        var arc = function (x1, x2, yy) { return '<path class="fb-tie" d="M' + x1.toFixed(1) + ' ' + (yy + dy).toFixed(1) + ' Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + (yy + dy + bulge).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + (yy + dy).toFixed(1) + '" fill="none" stroke="currentColor" stroke-width="' + (0.16 * S).toFixed(2) + '"/>'; };
        a.heads.forEach(function (head, j) {
          var next = c.heads[j];
          if (a.sys === c.sys) out.push(arc(head.x + a.hw / 2 - 0.1 * S, next.x - c.hw / 2 + 0.1 * S, head.y));
          else { out.push(arc(head.x + a.hw / 2, systems[a.sys].endX - 0.2 * S, head.y)); out.push(arc(systems[c.sys].startX - 1.2 * S, next.x - c.hw / 2, next.y)); }
        });
      }
    });

    var H = Math.ceil(y + 0.4 * S);
    sheetEl.innerHTML = '<svg class="fb-svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="group" aria-label="' +
      MN.escape(t.raw.title + ' lead sheet, written in ' + keyLabel(view.writtenKey) + ', ' + t.meter.join('/') + ' time') + '">' + out.join('') + '</svg>';
    sizeMeasureDiagrams(S);
    nowEls.clear(); nowBarEl = null; barEls = {};
    shapeEls = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-measure-shape'));
    indexHighlights();
    sheetEl.querySelectorAll('.fb-bar').forEach(function (r) { barEls[r.getAttribute('data-bar')] = r; });
    scoreNav.refresh();
    paintLoop();
    afterTabRender();
  }

  /* ================================================================ print notation */
  // Re-engraves the open score at paper width (zoom 1, four bars a line, whatever the screen is),
  // then cuts it between systems into letter pages with a title block. Built-in tunes and imported
  // scores (iReal, MusicXML, extra bass / tab staves) all print through the same path.
  var PRINT_W = 1000;           // engraving width in SVG units
  var PAPER_W = 694, PAPER_H = 915;   // letter minus lesson-print.css margins, in CSS px (a little slack)
  var PRINT_HEAD = 100, PRINT_RUN = 30, PRINT_FOOT = 40;
  var printRoot = null;

  function systemBands(svg) {
    var groups = svg.querySelectorAll('g.fb-system'), bands = [];
    if (groups.length) {
      Array.prototype.forEach.call(groups, function (g) { var b = g.getBBox(); bands.push({ top: b.y - 4, bottom: b.y + b.height + 4 }); });
      return bands;
    }
    // Drum chart: no groups, so find the rows by their staff lines.
    var ys = Array.prototype.map.call(svg.querySelectorAll('.fb-drum-staffline'), function (l) { return +l.getAttribute('y1'); })
      .filter(function (y, i, a) { return a.indexOf(y) === i; }).sort(function (a, b) { return a - b; });
    var cur = null;
    ys.forEach(function (y) {
      if (cur && y - cur.last < 30) cur.last = y; else { cur = { first: y, last: y }; bands.push(cur); }
    });
    return bands.map(function (b) { return { top: b.first - 30, bottom: b.last + 40 }; });
  }

  function printPages(svg) {
    var vb = svg.viewBox.baseVal, W = vb.width, H = vb.height, scale = PAPER_W / W;
    var bands = systemBands(svg), n = bands.length, cuts = [0], pages = [];
    if (!n) return [[0, H]];
    for (var i = 1; i < n; i++) cuts.push((bands[i - 1].bottom + bands[i].top) / 2);
    cuts.push(H);
    var room = function (k) { return (PAPER_H - (k ? PRINT_RUN : PRINT_HEAD)) / scale; };
    for (var a = 0; a < n;) {
      var cap = room(pages.length), b = a + 1;
      while (b < n && cuts[b + 1] - cuts[a] <= cap) b++;
      pages.push({ a: a, b: b });
      a = b;
    }
    // The source line sits under the last page's music: if it won't fit, the last system moves to a page of its own.
    var last = pages[pages.length - 1];
    if (last.b - last.a > 1 && cuts[last.b] - cuts[last.a] > room(pages.length - 1) - PRINT_FOOT / scale) {
      last.b--; pages.push({ a: last.b, b: n });
    }
    pages = pages.map(function (pg) { return [cuts[pg.a], cuts[pg.b]]; });
    return pages;
  }

  function endPrint() {
    document.body.classList.remove('fb-printing');
    if (printRoot) { printRoot.remove(); printRoot = null; }
  }
  window.addEventListener('afterprint', endPrint);

  // The per-bar diagram rows (sax fingerings, chord shapes) are HTML in a <foreignObject>. Safari lays that
  // out in its own coordinate space, so in a scaled, viewBox-sliced print page the diagrams drift off their
  // notes and onto the next system. In the print clone, redraw each row as native SVG at the same spot.
  function nativizeMeasureRows(c) {
    var NS = 'http://www.w3.org/2000/svg';
    Array.prototype.forEach.call(c.querySelectorAll('foreignObject.fb-measure-help'), function (fo) {
      var div = fo.firstElementChild, row = div && div.querySelector('.fb-measure-row');
      if (!row) return;
      var S = parseFloat(div.style.fontSize) || 10, x0 = Number(fo.getAttribute('x')) || 0, y0 = Number(fo.getAttribute('y')) || 0;
      var rowPx = (parseFloat(row.style.height) || 0) * S, g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'fb-print-shapes');
      Array.prototype.forEach.call(row.querySelectorAll('.fb-measure-shape'), function (sh) {
        var left = parseFloat(sh.style.left) || 0, top = parseFloat(sh.style.top) || 0, w = parseFloat(sh.style.width) || 0, sax = sh.classList.contains('fb-sx');
        var lab = sh.querySelector('strong'), sv = sh.querySelector('svg');
        if (lab && lab.textContent) {
          var t = document.createElementNS(NS, 'text');
          t.setAttribute('x', (x0 + left + (sax ? w / 2 : 0)).toFixed(2));
          t.setAttribute('y', (y0 + top + S).toFixed(2));
          t.setAttribute('text-anchor', sax ? 'middle' : 'start');
          t.setAttribute('font-size', (1.1 * S).toFixed(2));
          t.setAttribute('font-weight', '700');
          t.setAttribute('font-family', 'DM Sans, sans-serif');
          t.setAttribute('fill', '#111');
          t.textContent = lab.textContent;
          g.appendChild(t);
        }
        var vw = sv && parseFloat(sv.style.width), vh = sv && parseFloat(sv.style.height);
        if (!vw || !vh) return;
        var n = sv.cloneNode(true);
        n.removeAttribute('style');
        n.setAttribute('x', (x0 + left + (sax ? (w - vw) / 2 : 0)).toFixed(2));
        n.setAttribute('y', (y0 + top + 1.7 * S).toFixed(2));
        n.setAttribute('width', vw.toFixed(2));
        n.setAttribute('height', vh.toFixed(2));
        g.appendChild(n);
      });
      fo.parentNode.insertBefore(g, fo);
      row.remove();
      if (div.children.length) { fo.setAttribute('y', (y0 + rowPx).toFixed(2)); fo.setAttribute('height', Math.max(0, Number(fo.getAttribute('height')) - rowPx).toFixed(2)); }
      else fo.remove();
    });
  }

  // Builds the print pages. Returns false when there is nothing to print.
  function buildPrintRoot() {
    if (!view || !tune) return false;
    if (P) stop();
    endPrint();
    var prevZoom = opts.zoom, prevPick = opts.tabPick, prevStyle = sheetEl.getAttribute('style'), svg, pages, W, clones = [];
    opts.tabPick = false;                         // paper gets plain tab: no pick targets or hand-position row
    // Biggest engraving that doesn't add a page: a short tune is blown up to fill the sheet, a long
    // score keeps the size that needs the fewest pages. [engraving width, zoom] from largest to smallest.
    var tries = opts.sheetView === 'drums' ? [[620, 1], [700, 1], [900, 1], [1000, 1]] : [[1000, 2], [1000, 1.5], [700, 1], [900, 1], [1000, 1]];
    var engrave = function (cfg) {
      opts.zoom = cfg[1];
      sheetEl.style.width = cfg[0] + 'px';
      sheetEl.style.maxWidth = 'none';
      renderSheet();
      svg = sheetEl.querySelector('svg');
      // Bar click targets reach well past the staves and would make every system look taller than it is.
      if (svg) Array.prototype.forEach.call(svg.querySelectorAll('.fb-bar, .fb-tn-hit, .fb-tab-hand, .fb-tab-pin'), function (node) { node.remove(); });
      pages = svg ? printPages(svg) : null;
    };
    try {
      if (opts.sheetView === 'arrangement' && tune.raw.score && tune.raw.score.musicxml) {
        var arrSvgs = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-arrangement-pages svg'));
        if (!arrSvgs.length) return false;
        arrSvgs.forEach(function (arrSvg) {
          var ac = arrSvg.cloneNode(true);
          ac.removeAttribute('width'); ac.removeAttribute('height');
          ac.setAttribute('focusable', 'false');
          ac.setAttribute('preserveAspectRatio', 'xMinYMin meet');
          clones.push(ac.outerHTML);
        });
      } else {
        engrave(tries[tries.length - 1]);
        if (!svg) return false;
        var fewest = pages.length;
        for (var k = 0; k < tries.length - 1; k++) {
          engrave(tries[k]);
          if (pages && pages.length <= fewest) break;
          if (k === tries.length - 2) engrave(tries[tries.length - 1]);
        }
        W = svg.viewBox.baseVal.width;
        pages.forEach(function (r) {
          var c = svg.cloneNode(true);
          c.removeAttribute('width'); c.removeAttribute('height');
          c.setAttribute('viewBox', '0 ' + r[0].toFixed(1) + ' ' + W + ' ' + (r[1] - r[0]).toFixed(1));
          c.setAttribute('focusable', 'false');
          c.setAttribute('preserveAspectRatio', 'xMinYMin meet');
          // The page box is usually taller than the slice (it fills whatever the title leaves), and an SVG draws
          // past its viewBox there, so clip to this page's systems or the next page's first one peeks in below.
          var NS = 'http://www.w3.org/2000/svg', cid = 'fb-print-clip-' + clones.length;
          var cp = document.createElementNS(NS, 'clipPath'), cr = document.createElementNS(NS, 'rect'), cg = document.createElementNS(NS, 'g');
          cp.setAttribute('id', cid);
          cr.setAttribute('x', 0); cr.setAttribute('y', r[0].toFixed(1)); cr.setAttribute('width', W); cr.setAttribute('height', (r[1] - r[0]).toFixed(1));
          cp.appendChild(cr);
          cg.setAttribute('clip-path', 'url(#' + cid + ')');
          while (c.firstChild) cg.appendChild(c.firstChild);
          c.appendChild(cp); c.appendChild(cg);
          // Click targets and playback highlights are screen-only.
          Array.prototype.forEach.call(c.querySelectorAll('.fb-bar, .fb-tn-hit, .fb-tab-hand, .fb-tab-pin'), function (node) { node.remove(); });
          Array.prototype.forEach.call(c.querySelectorAll('.is-sel, .is-now'), function (node) { node.classList.remove('is-sel', 'is-now'); });
          nativizeMeasureRows(c);
          clones.push(c.outerHTML);
        });
      }
    } finally {
      opts.zoom = prevZoom;
      opts.tabPick = prevPick;
      if (prevStyle === null) sheetEl.removeAttribute('style'); else sheetEl.setAttribute('style', prevStyle);
      renderSheet();
    }
    var esc = MN.escape;
    var title = el('[data-fb-title]').textContent, by = el('[data-fb-meta]').textContent;
    var keyline = el('[data-fb-keyline]').textContent, source = el('[data-fb-source]').textContent;
    var what = opts.sheetView === 'drums' ? 'Drum notation' : 'Lead sheet · ' + (INSTR[opts.instr] ? INSTR[opts.instr].label : '');
    var feel = STYLES[opts.style] ? STYLES[opts.style].label : '';
    var tempo = opts.tempo ? 'Tempo ' + opts.tempo + ' BPM' + (feel ? ' · ' + feel : '') : '';
    var count = clones.length;
    var pg = function (i) { return count > 1 ? '<span class="fb-print-pg">Page ' + (i + 1) + ' of ' + count + '</span>' : ''; };
    var html = clones.map(function (markup, i) {
      var head = i === 0
        ? '<header class="fb-print-title"><h1>' + esc(title) + '</h1>' + pg(i) +
          '<p class="fb-print-by">' + esc(by) + '</p><p class="fb-print-what">' + esc(what) + '</p>' +
          '<p class="fb-print-key">' + esc(keyline) + '</p><p class="fb-print-tempo">' + esc(tempo) + '</p></header>'
        : '<header class="fb-print-run"><strong>' + esc(title) + '</strong>' + pg(i) + '</header>';
      var foot = i === count - 1
        ? '<footer class="fb-print-foot">' + (source ? 'Source: ' + esc(source) + ' · ' : '') + 'Printed from Mr. Scandrett’s ClassroomOS · Fake Book · ' + esc(new Date().toLocaleDateString()) + '</footer>'
        : '';
      return '<section class="fb-print-page">' + head + '<div class="fb-print-score">' + markup + '</div>' + foot + '</section>';
    }).join('');
    printRoot = document.createElement('div');
    printRoot.className = 'fb-print-root';
    printRoot.setAttribute('aria-hidden', 'true');
    printRoot.innerHTML = html;
    document.body.appendChild(printRoot);
    document.body.classList.add('fb-printing');
    return true;
  }

  function printNotation() { if (buildPrintRoot()) window.print(); }

  // Browser print (Ctrl/Cmd+P, Safari's Share → Print) bypasses the Print button; without this it prints the
  // live sheet, whose per-bar diagrams drift and whose page chrome comes along. Build the same pages for it.
  window.addEventListener('beforeprint', function () {
    if (document.body.classList.contains('fb-printing')) return;
    try { buildPrintRoot(); } catch (e) { endPrint(); }
  });

  /* ================================================================ audio */
  var ctx = null, master = null, bus = {}, kitBus = null;
  // Older iPad Pro models are now tight on Web Audio headroom in Safari.
  // Keep its audio thread clear of the most expensive niceties; notation and musical content
  // stay identical. iPadOS 13+ identifies itself as a Mac, hence the touch-point check.
  var iPadPlayback = /iPad/.test(navigator.userAgent || '') ||
    ((navigator.platform || '') === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (iPadPlayback) root.classList.add('fb-ipad-playback');
  function ensureAudio() {
    var AC = window.AudioContext || window.webkitAudioContext;
    var kit = window.AudioKit && window.AudioKit.available() ? window.AudioKit : null;
    if (!AC) return false;
    // iPad Safari: Web Audio runs at the hardware rate and a second AudioContext on the page is resampled
    // against the first (wrong pitch/speed or crackle once the output route changes). Share AudioKit's one
    // context (the violin and tap-a-note previews already use it) instead of owning a private one.
    var next = kit ? kit.context({ latencyHint: 'playback' }) : ctx;
    if (!next) {
      // 'playback' asks iOS for bigger hardware buffers: far fewer underruns/crackles than the low-latency default.
      try { next = new AC({ latencyHint: 'playback' }); } catch (e) { next = new AC(); }
    }
    // 'playback' session: the iPad's silent switch must not mute the band.
    try { var session = navigator.audioSession, want = listening ? 'play-and-record' : 'playback'; if (session && session.type !== want) session.type = want; } catch (e) { /* read-only in some builds */ }
    if (next !== ctx) {
      ctx = next; master = null; bus = {};
      var wasRunning = ctx.state === 'running';
      ctx.addEventListener('statechange', function () {
        if (ctx.state === 'running') { wasRunning = true; return; }
        if (!wasRunning || ctx.state === 'closed') return;
        wasRunning = false;
        // A call, Siri or an app switch froze the clock; stop cleanly instead of leaving the playhead running over silence.
        if (P) { stop(); banner('Audio was interrupted (call, Siri or another app). Press Play to carry on.'); }
      });
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 20; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
      master = ctx.createGain(); master.gain.value = iPadPlayback ? 0.6 : 0.8;
      master.connect(comp);
      // A stereo convolution runs for the whole performance. It is a disproportionate cost on
      // older iPads and competes with Safari's audio renderer, so those devices use the dry mix.
      if (!iPadPlayback) {
        var verb = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 1.2), imp = ctx.createBuffer(2, len, ctx.sampleRate);
        for (var c = 0; c < 2; c++) { var d = imp.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
        verb.buffer = imp;
        var wet = ctx.createGain(); wet.gain.value = 0.16;
        master.connect(verb); verb.connect(wet); wet.connect(comp);
      }
      // The 4:1 compressor above is a leveller, not a ceiling: stacked voices could still pass 0 dBFS and clip.
      // A fast hard limiter last keeps peaks under it.
      var limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.001; limiter.release.value = 0.1;
      // The compressor-as-limiter has attack time and automatic makeup gain, so a loud chord + drum hit can still
      // overshoot full scale and clip the iPad's DAC. A tanh soft clipper last makes the output mathematically
      // incapable of exceeding +/-1: any overshoot is rounded off instead of hard-clipped.
      var clip = ctx.createWaveShaper(), curve = new Float32Array(2049);
      for (var ci = 0; ci < curve.length; ci++) curve[ci] = Math.tanh((ci / 1024 - 1) * 1.2) / Math.tanh(1.2) * 0.98;
      clip.curve = curve;
      comp.connect(limiter); limiter.connect(clip); clip.connect(ctx.destination);
      ['melody', 'piano', 'bass', 'drums', 'click'].forEach(function (k) { bus[k] = ctx.createGain(); bus[k].connect(master); });
      applyVolumes();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return true;
  }
  function applyVolumes() {
    if (!ctx) return;
    var scale = { melody: 0.5, piano: 0.32, bass: 0.6, drums: 0.9, click: opts.click === 'none' ? 0 : 0.7 };
    Object.keys(bus).forEach(function (k) { bus[k].gain.setTargetAtTime(scale[k] * Math.pow(opts.vol[k] / 100, 1.5), ctx.currentTime, 0.03); });
  }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function env(g, t, peak, a, end, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(peak * 0.7, t + a, 0.25);
    g.gain.setTargetAtTime(0.0001, end, rel);
  }
  // Live synth voices. Stacked chord, bass and lead notes on a 2017 iPad Pro overload the mix (and the audio thread),
  // so past the cap, steal the oldest lower-priority accompaniment voice instead of dropping melody notes.
  var activeVoices = [], MAX_LIVE = iPadPlayback ? 18 : 40;
  function trackVoice(g, sources, priority) {
    if (activeVoices.length >= MAX_LIVE) {
      var victimIdx = -1;
      for (var vi = 0; vi < activeVoices.length; vi++) {
        if (victimIdx === -1 || activeVoices[vi].priority < activeVoices[victimIdx].priority) {
          victimIdx = vi;
          if (activeVoices[vi].priority === 0) break;
        }
      }
      var victim = activeVoices.splice(victimIdx >= 0 ? victimIdx : 0, 1)[0];
      if (victim) victim.stop(ctx.currentTime);
    }
    var cleaned = false;
    var entry = {
      priority: priority == null ? 1 : priority,
      stop: function (at) {
        if (cleaned) return;
        cleaned = true;
        var idx = activeVoices.indexOf(entry);
        if (idx >= 0) activeVoices.splice(idx, 1);
        var nowT = Math.max(ctx.currentTime, at == null ? ctx.currentTime : at);
        try {
          g.gain.cancelScheduledValues(nowT);
          g.gain.setTargetAtTime(0.0001, nowT, 0.008);
        } catch (_e) {}
        sources.forEach(function (s) { try { s.stop(nowT + 0.04); } catch (_e) {} });
      }
    };
    activeVoices.push(entry);
    if (sources[0]) {
      sources[0].onended = function () {
        cleaned = true;
        var idx = activeVoices.indexOf(entry);
        if (idx >= 0) activeVoices.splice(idx, 1);
        try { g.disconnect(); } catch (_e) {}
      };
    }
    return entry;
  }
  function voiceLead(out, t, dur, m, vel) {
    var end = t + Math.max(0.06, dur * 0.94), g = ctx.createGain();
    if (opts.lead === 'piano') return voicePiano(out, t, dur, m, vel * 1.4, 2);
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter();
    var lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz(m) * 0.006, t + 0.35);
    lfo.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency);
    o1.frequency.value = o2.frequency.value = hz(m);
    if (opts.lead === 'flute') {
      o1.type = 'sine'; o2.type = 'triangle'; o2.detune.value = 4; f.type = 'lowpass'; f.frequency.value = 2600;
    } else {
      o1.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = -6; f.type = 'lowpass'; f.Q.value = 2;
      f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(2400, t + 0.06); f.frequency.setTargetAtTime(1500, t + 0.06, 0.2);
    }
    var mix = ctx.createGain(); mix.gain.value = opts.lead === 'flute' ? 0.7 : 0.35;
    o1.connect(mix); o2.connect(mix); mix.connect(f); f.connect(g); g.connect(out);
    env(g, t, vel, 0.025, end, 0.05);
    var entry = trackVoice(g, [o1, o2, lfo], 2);
    [o1, o2, lfo].forEach(function (o) { o.start(t); o.stop(end + 0.4); });
    return entry;
  }
  function voicePiano(out, t, dur, m, vel, priority) {
    var end = t + Math.max(0.1, dur), g = ctx.createGain();
    // One oscillator and no per-note filter cuts the live node count by roughly two thirds on
    // iPad. Chords remain pitched and articulated, but leave enough DSP time for drums and bass.
    if (iPadPlayback) {
      var simple = ctx.createOscillator();
      simple.type = 'triangle'; simple.frequency.value = hz(m);
      simple.connect(g); g.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.008);
      g.gain.setTargetAtTime(vel * 0.22, t + 0.008, 0.38);
      g.gain.setTargetAtTime(0.0001, end, 0.07);
      var sEntry = trackVoice(g, [simple], priority == null ? 1 : priority);
      simple.start(t); simple.stop(end + 0.45);
      return sEntry;
    }
    var f = ctx.createBiquadFilter(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = 'triangle'; o2.type = 'sine'; o1.frequency.value = hz(m); o2.frequency.value = hz(m) * 2; g2.gain.value = 0.25;
    f.type = 'lowpass'; f.frequency.setValueAtTime(4200, t); f.frequency.setTargetAtTime(1600, t, 0.4);
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.006);
    g.gain.setTargetAtTime(vel * 0.25, t + 0.006, 0.45);
    g.gain.setTargetAtTime(0.0001, end, 0.09);
    var pEntry = trackVoice(g, [o1, o2], priority == null ? 1 : priority);
    o1.start(t); o2.start(t); o1.stop(end + 0.6); o2.stop(end + 0.6);
    return pEntry;
  }
  function voiceBass(out, t, dur, m, vel) {
    var end = t + Math.max(0.08, dur * 0.92), g = ctx.createGain(), f = ctx.createBiquadFilter();
    var o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = 'sine'; o2.type = 'triangle'; o1.frequency.value = hz(m); o2.frequency.value = hz(m); g2.gain.value = 0.5;
    f.type = 'lowpass'; f.frequency.setValueAtTime(1400, t); f.frequency.setTargetAtTime(500, t, 0.08);
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(out);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.008);
    g.gain.setTargetAtTime(vel * 0.45, t + 0.008, 0.2);
    g.gain.setTargetAtTime(0.0001, end, 0.04);
    var bEntry = trackVoice(g, [o1, o2], 1);
    o1.start(t); o2.start(t); o1.stop(end + 0.3); o2.stop(end + 0.3);
    return bEntry;
  }
  function voiceClick(out, t, level) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = level === 2 ? 1900 : 1350;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level === 2 ? 0.3 : 0.2, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.07);
    o.onended = function () { o.disconnect(); g.disconnect(); };
  }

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
  function nearestBass(pc, prev) {
    var best = null;
    for (var m = 36; m <= 55; m++) if (mod(m, 12) === pc && (best === null || Math.abs(m - prev) < Math.abs(best - prev))) best = m;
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

  /* ================================================================ transport */
  var P = null;
  var profilePlayback = new URLSearchParams(location.search).has('profileScore');
  var SWING = 2 / 3;
  function scoreTiming() { return opts.mode === 'score' || opts.mode === 'changes'; }
  function swingOn() { return !scoreTiming() && opts.feel === 'swing'; }
  function sw(b) { if (!swingOn()) return b; var i = Math.floor(b), f = b - i; return i + (f < 0.5 ? f * 2 * SWING : SWING + (f - 0.5) * 2 * (1 - SWING)); }
  function swInv(x) { if (!swingOn()) return x; var i = Math.floor(x), f = x - i; return i + (f < SWING ? f / (2 * SWING) : 0.5 + (f - SWING) / (2 * (1 - SWING))); }
  function timeAt(b) { return P.anchorTime + (sw(b) - sw(P.anchorBeat)) * P.spb; }
  function beatAt(time) { return swInv(sw(P.anchorBeat) + (time - P.anchorTime) / P.spb); }
  function reanchor(fn) {
    if (!P) { fn(); return; }
    var now = ctx.currentTime, b = beatAt(now);
    fn();
    P.anchorBeat = b; P.anchorTime = now; P.spb = 60 / opts.tempo;
  }

  function loopRange() {
    var from = Math.max(1, Math.min(tune.bars, opts.from || 1));
    var to = Math.max(from, Math.min(tune.bars, opts.to || tune.bars));
    return { from: from, to: to };
  }
  function yours(bar, from) {
    if (opts.mode === 'band') return true;
    return opts.mode === 'trade' && Math.floor((bar - from) / 4) % 2 === 1;
  }

  var startPending = false, playToken = 0, speedUpTimers = [], progTimers = [], progVoices = [];
  var pausedState = null, currentPlayBar = 0, fbStopping = false;
  if (window.AudioKit && window.AudioKit.onStop) {
    window.AudioKit.onStop(function () { if (!fbStopping) stop(); });
  }
  function stopProg() {
    while (progTimers.length) clearTimeout(progTimers.pop());
    var t = ctx ? ctx.currentTime : 0;
    while (progVoices.length) { try { progVoices.pop().stop(t); } catch (_e) {} }
  }
  function play(immediate) {
    if (window.FakeBookGPPlayer) window.FakeBookGPPlayer.pause();
    stopProg();
    if (!ensureAudio()) return;
    if (window.AudioKit && window.AudioKit.notifyPlay) window.AudioKit.notifyPlay({ source: 'fake-book' });
    // iOS resumes a suspended context asynchronously; anchoring to its frozen clock would make the first notes late (and dropped).
    if (ctx.state !== 'running') {
      if (startPending) return;
      startPending = true;
      var tok = ++playToken;
      var go = function () { startPending = false; if (tok === playToken && ctx.state === 'running') play(immediate); };
      var rp; try { rp = ctx.resume(); } catch (e) { rp = null; }
      if (rp && rp.then) rp.then(go, function () { startPending = false; }); else startPending = false;
      return;
    }
    stop({ internal: true });
    hideBarPop();
    var M = tune.M, r = loopRange();
    // Playing from a clicked bar: the first pass starts there, later passes wrap back to the loop start.
    var sb = startBar >= r.from && startBar <= r.to ? startBar : r.from, first = { from: sb, to: r.to };
    var withPickup = !immediate && first.from === 1 && tune.pickup > 0, noClick = immediate || opts.click === 'none';
    var lanes = {};
    Object.keys(bus).forEach(function (k) { lanes[k] = ctx.createGain(); lanes[k].connect(bus[k]); });
    P = {
      lanes: lanes, kit: window.DrumEngine ? window.DrumEngine.create(ctx, lanes.drums) : null,
      spb: 60 / opts.tempo, anchorBeat: 0, anchorTime: ctx.currentTime + (immediate ? 0.02 : 0.12),
      lateEvents: 0,
      queue: [], qi: 0, ui: [], range: r, first: first, chorusLen: passLen(r), firstLen: passLen(first), k: 0,
      bodyStart: noClick ? (withPickup ? tune.pickup : 0) : (withPickup ? 2 : 1) * M, withPickup: withPickup, timer: 0, raf: 0
    };
    currentPlayBar = sb;
    P.scoreLanes = {};
    if (opts.mode === 'score') tune.raw.score.parts.forEach(function (part) {
      var gain = ctx.createGain(); gain.connect(lanes.piano); P.scoreLanes[part.id] = gain;
    });
    updateScoreGains();
    startScoring();
    // count-in bar (stepped in dotted quarters for 6/8), then (for tunes with a pickup) a bar of clicks ending with pickup notes
    var countStep = tune.meter[0] === 6 && tune.meter[1] === 8 ? 1.5 : 1;
    for (var b = noClick ? P.bodyStart : 0; b < P.bodyStart; b += countStep) {
      var nBeat = Math.round((b % M) / countStep);
      P.queue.push({ b: b, kind: 'click', level: near(b % M, 0) ? 2 : 1 });
      P.queue.push({ b: b, kind: 'ui', ui: 'beat', n: nBeat, count: true, label: b < M ? 'Count in: ' + (nBeat + 1) : 'Pickup: the tune starts before bar 1' });
    }
    appendChorus(0);
    P.timer = setInterval(tick, 25);
    tick();
    P.raf = requestAnimationFrame(uiLoop);
    setPlaying(true);
  }
  var startBar = 0;
  function passLen(rg) { return scoreTiming() ? scoreRange(rg).len : (rg.to - rg.from + 1) * tune.M; }
  // Where pass k begins on the beat clock, its range and its length (pass 0 may start mid-tune).
  function passInfo(k) {
    var rg = k === 0 ? P.first : P.range;
    return { rg: rg, len: k === 0 ? P.firstLen : P.chorusLen, off: k === 0 ? P.bodyStart : P.bodyStart + P.firstLen + (k - 1) * P.chorusLen, pickup: k === 0 ? P.withPickup : (rg.from === 1 && tune.pickup > 0) };
  }
  var scorePractice = {};
  function scoreRange(r) {
    var bars = tune.raw.score.bars, first = bars.filter(function (b) { return b.bar === r.from; })[0], last = bars.filter(function (b) { return b.bar === r.to; })[0];
    return { start: first.start, len: last.start + last.len - first.start };
  }
  function updateScoreGains() {
    if (!P || !P.scoreLanes) return;
    var solo = Object.keys(scorePractice).some(function (id) { return scorePractice[id].solo; });
    Object.keys(P.scoreLanes).forEach(function (id) {
      var state = scorePractice[id] || {};
      P.scoreLanes[id].gain.setTargetAtTime(state.mute || (solo && !state.solo) ? 0 : 1, ctx.currentTime, 0.01);
    });
  }
  function renderScoreParts() {
    var wrap = el('[data-fb-score-parts]'), score = tune.raw.score;
    if (wrap.querySelector('details')) wrap.dataset.open = wrap.querySelector('details[open]') ? '1' : '0';   // keep it as the reader left it
    wrap.hidden = !score || opts.mode !== 'score';
    wrap.innerHTML = score ? '<details class="fb-voices"' + (wrap.dataset.open === '1' ? ' open' : '') + '><summary>Voices · mute or solo (' + score.parts.length + ')</summary><p>Every written voice sounds on piano; the sheet shows the melody, a bass reduction and tab. Mute a voice to play it yourself, or solo voices to listen closely. Piano volume (Band settings) sets how loud the score is, and Tempo changes speed without changing pitch.</p>' + score.parts.map(function (p, i) {
      var state = scorePractice[p.id] || {};
      return '<fieldset><legend>' + MN.escape(p.label) + '</legend><label><input type="checkbox" data-score-mute="' + i + '"' + (state.mute ? ' checked' : '') + '> Mute</label> <label><input type="checkbox" data-score-solo="' + i + '"' + (state.solo ? ' checked' : '') + '> Solo</label></fieldset>';
    }).join('') + '</details>' : '';
  }
  // How a guitar chord is struck: seconds after the beat for each note of a strummed or rolled chord.
  // A down stroke runs from the lowest string up; an up stroke from the top down. A rolled (arpeggiated) chord
  // spreads wider. Cached per score, since appendScore runs every chorus.
  var strumCache = { score: null, offsets: null };
  function scoreStrums(score) {
    if (strumCache.score === score) return strumCache.offsets;
    var groups = {}, offsets = {};
    score.notes.forEach(function (n, i) {
      if (!n.stroke && !n.roll) return;
      var k = n.part + '@' + n.start.toFixed(4);
      (groups[k] = groups[k] || []).push(i);
    });
    Object.keys(groups).forEach(function (k) {
      var ids = groups[k];
      if (ids.length < 2) return;
      var first = score.notes[ids[0]], upward = first.roll ? first.roll !== 'down' : first.stroke !== 'up';
      var per = first.roll ? Math.min(0.06, 0.3 / ids.length) : 0.011;
      ids.sort(function (a, b) { return (score.notes[a].midi - score.notes[b].midi) * (upward ? 1 : -1); });
      ids.forEach(function (id, pos) { if (pos) offsets[id] = +(pos * per).toFixed(4); });
    });
    strumCache = { score: score, offsets: offsets };
    return offsets;
  }
  function appendScore(k) {
    var score = tune.raw.score, pi = passInfo(k), r = pi.rg, span = scoreRange(r), off = pi.off;
    var lo = pi.pickup ? -tune.pickup : span.start, hi = span.start + span.len, add = [];
    if (opts.mode === 'score') {
      var strum = scoreStrums(score);
      score.notes.forEach(function (n, ni) {
        if (n.start + n.dur <= lo + EPS || n.start >= hi - EPS) return;
        var start = Math.max(n.start, lo), ev = { b: off + start - span.start, kind: 'score', part: n.part, m: n.midi, dur: Math.min(n.start + n.dur, hi) - start, vel: n.vel || 1 };
        if (strum[ni] && start === n.start) ev.dt = strum[ni];
        add.push(ev);
      });
      // Grace notes: a quick note just before the beat (slashed) or on it.
      (score.graces || []).forEach(function (g) {
        if (g.start < lo + EPS || g.start >= hi - EPS) return;
        add.push({ b: off + g.start - span.start, kind: 'score', part: g.part, m: g.midi, dur: 0, sec: 0.075, dt: g.slash ? -0.075 : 0, vel: 0.9 });
      });
    }
    if (opts.mode === 'changes') view.concertChords.forEach(function (chord, ci) {
      if (chord.start + chord.dur <= lo + EPS || chord.start >= hi - EPS) return;
      // A reduction is a practice suggestion. Do not add a chord over silent music.
      if (!score.notes.some(function (n) { return n.start < chord.start + chord.dur && n.start + n.dur > chord.start; })) return;
      var grip = gripFor(ci);
      var notes = opts.posInst === 'guitar' && grip && grip.notes && grip.notes.length ? grip.notes : view.voicings[ci];
      var start = Math.max(chord.start, lo), duration = Math.min(chord.start + chord.dur, hi) - start;
      if (notes && notes.length) add.push({ b: off + start - span.start, kind: 'pno', ms: notes, dur: Math.max(.05, duration * .95), vel: .65, ci: ci });
      add.push({ b: off + start - span.start, kind: 'ui', ui: 'chord', ci: ci });
    });
    score.bars.forEach(function (b) {
      if (b.bar < r.from || b.bar > r.to) return;
      add.push({ b: off + b.start - span.start, kind: 'ui', ui: 'bar', bar: b.bar, meter: b.meter });
      for (var bt = 0; bt < b.len - EPS; bt += 4 / b.meter[1]) {
        add.push({ b: off + b.start + bt - span.start, kind: 'ui', ui: 'beat', n: Math.round(bt * b.meter[1] / 4) });
        var beatIndex = Math.round(bt * b.meter[1] / 4);
        var clickOn = opts.click === 'all' || (opts.click === 'one' && beatIndex === 0) ||
          (opts.click === 'backbeat' && (b.meter[0] === 3 ? beatIndex > 0 : beatIndex % 2 === 1)) ||
          (opts.click === 'gap' && Math.floor((b.bar - r.from) / 2) % 2 === 0);
        if (clickOn) add.push({ b: off + b.start + bt - span.start, kind: 'click', level: bt === 0 && opts.click !== 'backbeat' ? 2 : 1 });
      }
    });
    var times = {};
    if (opts.mode === 'score') [view.concert, view.bass || [], view.tab || []].forEach(function (events) { events.forEach(function (e) { if (e.start >= lo - EPS && e.start < hi - EPS) times[e.start] = true; if (e.dur && e.start + e.dur >= lo && e.start + e.dur < hi) times[e.start + e.dur] = true; }); });
    Object.keys(times).forEach(function (t) { add.push({ b: off + Number(t) - span.start, kind: 'ui', ui: 'score-note', start: Number(t) }); });
    if (!opts.loop) add.push({ b: off + pi.len, kind: 'end' });
    P.queue = P.queue.slice(P.qi).concat(add).sort(function (a, b) { return a.b - b.b; }); P.qi = 0;
  }
  function appendChorus(k) {
    if (scoreTiming() && tune.raw.score) { appendScore(k); return; }
    var M = tune.M, pi = passInfo(k), r = pi.rg, off = pi.off, tuneOff = (r.from - 1) * M;
    var g = function (tt) { return off + tt - tuneOff; };
    var add = [];
    var mel = view.concert;
    mel.forEach(function (e, idx) {
      var inPickup = e.start < 0;
      if (inPickup ? !pi.pickup : (e.start < tuneOff - EPS || e.start >= tuneOff + pi.len - EPS)) return;
      var bar = inPickup ? 0 : Math.floor(e.start / M + EPS) + 1;
      add.push({ b: g(e.start), kind: 'ui', ui: 'note', idx: idx });
      if (e.p) {
        add.push({ b: g(e.start), kind: 'mel', m: e.p.midi, dur: e.dur, bar: bar, idx: idx });
        if (view.harmony && view.harmony[idx].p) add.push({ b: g(e.start), kind: 'harmony', m: view.harmony[idx].p.midi, dur: e.dur, bar: bar });
      }
    });
    for (var bar = r.from; bar <= r.to; bar++) {
      var b0 = g((bar - 1) * M);
      add.push({ b: b0, kind: 'ui', ui: 'bar', bar: bar, yours: yours(bar, P.range.from) });
      var beatSize = tune.meter[0] === 6 && tune.meter[1] === 8 ? 1.5 : 1;
      for (var bt = 0; bt < M; bt += beatSize) {
        add.push({ b: b0 + bt, kind: 'ui', ui: 'beat', n: bt / beatSize });
        var on = opts.click === 'all' || (opts.click === 'one' && bt === 0) ||
          (opts.click === 'backbeat' && (M === 3 ? bt > 0 : bt % 2 === 1)) ||
          (opts.click === 'gap' && Math.floor((bar - r.from) / 2) % 2 === 0);
        if (on) add.push({ b: b0 + bt, kind: 'click', level: bt === 0 && opts.click !== 'backbeat' ? 2 : 1 });
      }
    }
    view.concertChords.forEach(function (c, ci) {
      if (c.start >= tuneOff - EPS && c.start < tuneOff + pi.len - EPS) {
        add.push({ b: g(c.start), kind: 'ui', ui: 'chord', ci: ci });
      }
    });
    if (opts.mode !== 'melody' && opts.mode !== 'click') {
      // With a bass line in the score, the band's bass player can play it instead of making one up.
      var scoreBass = opts.bassLine !== 'band' && view.bass;
      bandBars(opts.style, view.concertChords, view.voicings, M, r.from, r.to).forEach(function (e) {
        if (scoreBass && e.kind === 'bass') return;
        e.b = g(e.t); add.push(e);
      });
      if (scoreBass) {
        var lo = (r.from - 1) * M, hi = r.to * M;
        view.bass.forEach(function (e) {
          if (e.start < lo - EPS || e.start >= hi - EPS) return;
          var m = e.ps[0].midi;
          while (m < 28) m += 12;
          while (m > 55) m -= 12;
          add.push({ b: g(e.start), kind: 'bass', m: m, dur: Math.max(0.1, Math.min(e.dur, hi - e.start) - 0.05), vel: 0.75 });
        });
      }
    }
    if (!opts.loop) add.push({ b: off + pi.len, kind: 'end' });
    var rest = P.queue.slice(P.qi).concat(add);
    rest.sort(function (a, b) { return a.b - b.b; });
    P.queue = rest; P.qi = 0;
  }
  // Seconds of music queued ahead. Safari can stall timers for 100ms+ while it repaints the score, so keep a cushion.
  var LOOKAHEAD = iPadPlayback ? 0.65 : 0.4, LATE_DROP = iPadPlayback ? 0.2 : 0.12;
  function tick() {
    if (!P) return;
    var now = ctx.currentTime, horizon = beatAt(now + LOOKAHEAD);
    var cur = passInfo(P.k), chorusEnd = cur.off + cur.len;
    if (opts.loop && horizon > chorusEnd - tune.M - (tune.pickup > 0 && P.range.from === 1 ? tune.pickup : 0)) appendChorus(++P.k);
    // Speed trainer: each new pass starts 4 BPM faster. Notes before the pass boundary fire first, then the
    // clock is re-anchored on the boundary itself, so the change lands exactly on the downbeat.
    var bump = opts.speedUp && opts.loop && P.k > (P.bumped || 0) ? passInfo((P.bumped || 0) + 1).off : null;
    while (P.qi < P.queue.length && P.queue[P.qi].b < horizon) {
      if (bump !== null && P.queue[P.qi].b >= bump) { speedUp(bump); bump = null; horizon = beatAt(now + LOOKAHEAD); continue; }
      fire(P.queue[P.qi++]);
    }
  }
  function speedUp(atBeat) {
    var at = timeAt(atBeat);
    P.bumped = (P.bumped || 0) + 1;
    if (opts.tempo >= 240) return;
    opts.tempo = Math.min(240, opts.tempo + 4);
    P.anchorBeat = atBeat; P.anchorTime = at; P.spb = 60 / opts.tempo;
    var delay = Math.max(0, (at - ctx.currentTime) * 1000);
    var shown = opts.tempo;
    var t1 = setTimeout(function () {
      if (!P) return;
      el('[data-fb-tempo]').value = shown; el('[data-fb-tempo-num]').value = shown;
      el('[data-fb-tempo-num]').classList.add('is-bumped');
      var t2 = setTimeout(function () { el('[data-fb-tempo-num]').classList.remove('is-bumped'); }, 900);
      speedUpTimers.push(t2);
      el('[data-fb-live]').textContent = 'Speed trainer: ' + shown + ' BPM.';
    }, delay);
    speedUpTimers.push(t1);
    save();
  }
  function fire(e) {
    var now = ctx.currentTime, at = timeAt(e.b);
    var t = Math.max(now, at), L = P.lanes;
    // A note that missed its slot by more than LATE_DROP would land on top of the next ones; skip it instead of bunching.
    if (now - at > LATE_DROP && (e.kind === 'mel' || e.kind === 'harmony' || e.kind === 'pno' || e.kind === 'bass' || e.kind === 'drum' || e.kind === 'click' || e.kind === 'score')) {
      P.lateEvents++;
      return;
    }
    switch (e.kind) {
      case 'score': {
        var shift = shiftBetween(tune.key, view.concertKey).semis, lane = P.scoreLanes[e.part];
        if (!lane) break;
        var at0 = Math.max(now, t + (e.dt || 0)), until = e.sec ? at0 + e.sec : timeAt(e.b + e.dur);
        voicePiano(lane, at0, Math.max(0.03, until - at0), e.m + shift, 0.32 * (e.vel || 1));
        break;
      }
      case 'harmony':
        if (opts.mode !== 'band' && opts.mode !== 'click' && !yours(e.bar, P.range.from))
          voiceLead(L.melody, t, timeAt(e.b + e.dur) - t, e.m, 0.3);
        break;
      case 'mel':
        if (opts.mode === 'band' || opts.mode === 'click' || yours(e.bar, P.range.from)) {
          // The student's notes: the band stays silent here, and the listener grades what the mic hears.
          if (scorer && opts.mode !== 'click') scorer.expect({ t0: timeAt(e.b), t1: timeAt(e.b + e.dur), midi: e.m, bar: e.bar, idx: e.idx });
          return;
        }
        voiceLead(L.melody, t, timeAt(e.b + e.dur) - t, e.m, 0.5); break;
      case 'pno': {
        var end = timeAt(e.b + e.dur);
        e.ms.forEach(function (m, i) { voicePiano(L.piano, t + (opts.style === 'ballad' ? i * 0.025 : 0), end - t, m, e.vel * 0.45); });
        break;
      }
      case 'bass': voiceBass(L.bass, t, timeAt(e.b + e.dur) - t, e.m, e.vel * 0.7); break;
      case 'drum': if (P.kit) P.kit.hit(e.name, t, e.vel); break;
      case 'click': voiceClick(L.click, t, e.level); break;
      case 'ui': e.t = t; P.ui.push(e); break;
      case 'end': P.ui.push({ t: t, ui: 'end' }); break;
    }
  }
  function uiLoop() {
    if (!P) return;
    var now = ctx.currentTime;
    while (P && P.ui.length && P.ui[0].t <= now) applyUi(P.ui.shift());
    if (P) {
      // Updating notation at 30 fps is visually smooth while halving Safari's style/paint work.
      // Audio remains scheduled against the AudioContext clock and is not throttled here.
      if (iPadPlayback) P.uiTimer = setTimeout(function () { P && (P.raf = requestAnimationFrame(uiLoop)); }, 16);
      else P.raf = requestAnimationFrame(uiLoop);
    }
  }
  function stop(stopOpts) {
    stopOpts = stopOpts || {};
    if (!stopOpts.internal) {
      startPending = false;
      playToken++;
    }
    if (!stopOpts.keepPaused) pausedState = null;
    stopProg();
    while (speedUpTimers.length) clearTimeout(speedUpTimers.pop());
    if (!P) {
      if (!stopOpts.keepPaused) setPlaying(false);
      return;
    }
    fbStopping = true;
    try {
      finishScoring();
      clearInterval(P.timer); cancelAnimationFrame(P.raf); clearTimeout(P.uiTimer);
      var t = ctx.currentTime;
      activeVoices.slice().forEach(function (v) { v.stop(t); });
      if (P.kit && P.kit.stopAll) P.kit.stopAll(t);
      Object.keys(P.lanes).forEach(function (k) {
        var g = P.lanes[k];
        g.gain.setTargetAtTime(0, t, 0.03);
        setTimeout(function () { try { g.disconnect(); } catch (e) { /* gone */ } }, 400);
      });
      if (profilePlayback) console.info('Fake Book playback', {
        score: tune.raw.title, view: opts.sheetView, follow: opts.follow, lateEvents: P.lateEvents
      });
      P = null;
      setPlaying(false);
      if (!stopOpts.keepPaused) {
        clearNow();
        scoreNav.setCurrent(-1);
        beatDots(-1);
        banner('');
      } else {
        banner('Paused at measure ' + (pausedState ? pausedState.bar : 1) + '. Press Resume to continue.');
      }
    } finally {
      fbStopping = false;
    }
  }

  /* ================================================================ listen to me play */
  // The student's notes are the ones the band leaves silent (Band only / Trade fours). The mic hears them,
  // fake-book-pitch.js grades each against the melody, and the note head on the sheet turns green / amber / red.
  var FP = window.FakeBookPitch, FX = window.FakeBookExport;
  var listener = null, scorer = null, listening = false, lastListenOk = null, liveStamp = 0, listenToken = 0;
  var LISTEN_READY = 'Mic on. Press Play and play the melody; the band is silent where you play. Any octave counts. Sound stays on this device.';
  var LISTEN_WAIT = 'Mic on. Set Play to “Band only” or “Trade fours” to be graded.';

  function listenAllowed() { return opts.mode === 'band' || opts.mode === 'trade'; }
  function listenStatus(msg, bad) {
    var s = el('[data-fb-listen-status]'); if (!s) return;
    s.textContent = msg; s.classList.toggle('is-bad', !!bad); s.hidden = !msg;
  }
  function liveText(msg) { var l = el('[data-fb-listen-live]'); if (l) l.textContent = msg; }
  function syncListen() {
    var box = el('[data-fb-listen]'); if (!box) return;
    box.closest('label').hidden = !FP;
    var ok = listenAllowed();
    if (ok !== lastListenOk) { lastListenOk = ok; if (listening && !P) listenStatus(ok ? LISTEN_READY : LISTEN_WAIT); }
  }
  function setSessionType(type) {
    if (window.AudioKit && window.AudioKit.setSessionType) window.AudioKit.setSessionType(type);
    else { try { var s = navigator.audioSession; if (s && s.type !== type) s.type = type; } catch (e) { /* not supported */ } }
  }
  function setListening(on) {
    var box = el('[data-fb-listen]');
    var tok = ++listenToken;
    if (!on) {
      listening = false; scorer = null;
      if (listener) listener.stop();
      listener = null; clearGrades(); liveText(''); listenStatus('');
      setSessionType('playback');
      return;
    }
    if (!FP || !ensureAudio()) { box.checked = false; listenStatus('This browser cannot listen from here.', true); return; }
    listenStatus('Asking for the microphone…');
    setSessionType('play-and-record');   // iOS: capture needs the record-capable audio session
    var nextListener = FP.createListener(ctx, onMicFrame);
    listener = nextListener;
    nextListener.start().then(function () {
      if (tok !== listenToken) { nextListener.stop(); return; }
      listening = true; lastListenOk = listenAllowed();
      listenStatus(lastListenOk ? LISTEN_READY : LISTEN_WAIT);
      try { if (ctx.state !== 'running') ctx.resume(); } catch (e) { /* user gesture will resume */ }
    }, function (err) {
      if (tok !== listenToken) return;
      listening = false; listener = null; box.checked = false; setSessionType('playback');
      listenStatus(err && err.name === 'NotAllowedError'
        ? 'The microphone is blocked. Allow it from the address bar, then tick the box again.'
        : err && err.name === 'NotFoundError' ? 'No microphone found.' : 'Could not open the microphone.', true);
    });
  }
  function onMicFrame(f) {
    if (scorer) { scorer.feed(f); scorer.poll(ctx.currentTime).forEach(paintGrade); }
    var now = performance.now();
    if (now - liveStamp < 90) return;
    liveStamp = now;
    if (f.midi == null) { liveText('🎤 …'); return; }
    var c = Math.round((f.midi - Math.round(f.midi)) * 100);
    liveText('🎤 ' + FP.nameOf(f.midi) + ' ' + (c > 0 ? '+' : '') + c + '¢');
  }
  function startScoring() {
    scorer = null;
    if (!listening || !listener || !listenAllowed()) return;
    clearGrades();
    scorer = FP.createScorer({ latency: ctx.outputLatency || 0 });
    listenStatus('Listening… play the melody with the band.');
  }
  function paintGrade(r) {
    if (r.note.idx == null) return;
    var cls = 'fb-grade-' + (r.grade === 'silent' ? 'miss' : r.grade);
    sheetEl.querySelectorAll('.fb-n[data-idx="' + r.note.idx + '"]').forEach(function (n) {
      n.classList.remove('fb-grade-hit', 'fb-grade-near', 'fb-grade-miss');
      n.classList.add(cls);
    });
  }
  function clearGrades() {
    sheetEl.querySelectorAll('.fb-n.fb-grade-hit, .fb-n.fb-grade-near, .fb-n.fb-grade-miss').forEach(function (n) {
      n.classList.remove('fb-grade-hit', 'fb-grade-near', 'fb-grade-miss');
    });
  }
  function finishScoring() {
    if (!scorer) return;
    var s = scorer; scorer = null;
    var sum = s.finish(ctx.currentTime);
    if (!sum.total) { listenStatus('Nothing was graded yet. Play along for at least a bar.'); return; }
    if (sum.silent === sum.total) { listenStatus('I could not hear you. Move closer to the mic, turn it up, or use headphones for the band.', true); return; }
    var msg = 'You hit ' + sum.hits + ' of ' + sum.total + ' notes' + (sum.near ? ' (+' + sum.near + ' close)' : '') + ': ' + sum.pct + '%.';
    if (sum.tendency === 'in tune') msg += ' Nicely in tune.';
    else if (sum.tendency) msg += ' You tended to be ' + sum.tendency + ' (' + (sum.avgCents > 0 ? '+' : '') + sum.avgCents + '¢).';
    var key = STORE + ':playalong:' + (tune.raw.title || '');
    try {
      var prev = Number(localStorage.getItem(key));
      if (!prev) msg += ' First score saved.';
      else if (sum.pct > prev) msg += ' New personal best! (was ' + prev + '%)';
      else msg += ' Best: ' + prev + '%.';
      if (!prev || sum.pct > prev) localStorage.setItem(key, String(sum.pct));
    } catch (e) { /* private mode: skip the best */ }
    listenStatus(msg);
  }
  window.addEventListener('pagehide', function () { if (listener) listener.stop(); });

  /* ================================================================ export */
  // Runs the player's own scheduler over the whole tune (no audio) and writes the queue as a .mid, so the file
  // is exactly the band you heard: style, swing, tempo, key, bass line and drums.
  function exportMidi() {
    if (!tune || !view || !FX) return;
    var saved = P, savedMode = opts.mode, bytes = null, tracks = [];
    try {
      if (!scoreTiming()) opts.mode = 'all';                   // melody + whole band, whatever practice mode is on screen
      var r = { from: 1, to: tune.bars }, len = passLen(r), pick = tune.pickup > 0 ? tune.pickup : 0;
      P = { queue: [], qi: 0, range: r, first: r, chorusLen: len, firstLen: len, k: 0, bodyStart: pick, lanes: {}, scoreLanes: {} };
      appendChorus(0);
      var shift = tune.raw.score ? shiftBetween(tune.key, view.concertKey).semis : 0;
      tracks = FX.fromQueue(P.queue, { lead: opts.lead, shift: shift, parts: tune.raw.score ? tune.raw.score.parts : [] });
      var markers = view.concertChords.map(function (c) { return { b: Math.max(0, c.start + pick), text: chordName(c) }; });
      if (tracks.length) bytes = FX.buildMidi({ title: tune.raw.title, tempo: opts.tempo, meter: tune.meter, warp: sw, markers: markers, tracks: tracks });
    } finally { P = saved; opts.mode = savedMode; }
    var live = el('[data-fb-live]');
    if (!bytes) { banner('Nothing to export for this tune yet.'); return; }
    var name = (tune.raw.title || 'tune').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() + '.mid';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' })); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    var msg = 'Saved ' + name + ': ' + tracks.map(function (t) { return t.name.toLowerCase(); }).join(', ') + ' at ' + opts.tempo + ' BPM. Open it in GarageBand, MuseScore, BandLab or Soundtrap.';
    banner(msg); if (live) live.textContent = msg;
  }

  /* ================================================================ UI */
  var el = function (sel) { return root.querySelector(sel); };
  var playBtn = el('[data-fb-play]'), pauseBtn = el('[data-fb-pause]'), floatingStop = el('[data-fb-floating-stop]'), dotsEl = el('[data-fb-dots]'), bannerEl = el('[data-fb-banner]');
  var musicScroller = root.closest('.ll-sim') || document.scrollingElement;
  function setPlaying(on) {
    playBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    playBtn.querySelector('span').textContent = on ? 'Stop' : 'Play';
    if (pauseBtn) {
      var showPause = on || !!pausedState;
      pauseBtn.hidden = !showPause;
      pauseBtn.setAttribute('aria-pressed', !on && !!pausedState ? 'true' : 'false');
      pauseBtn.textContent = !on && !!pausedState ? 'Resume' : 'Pause';
    }
    root.classList.toggle('is-playing', on);
    floatingStop.hidden = !on;
  }
  function clearNow() {
    paintChangesNow(0);
    paintNotesNow(new Set());
    paintBarNow(null);
  }
  function paintNotesNow(nextNodes) {
    nowEls.forEach(function (node) { if (!nextNodes.has(node)) node.classList.remove('is-now'); });
    nextNodes.forEach(function (node) { if (!nowEls.has(node)) node.classList.add('is-now'); });
    nowEls = nextNodes;
  }
  function paintBarNow(node) {
    if (nowBarEl === node) return;
    if (nowBarEl) nowBarEl.classList.remove('is-now');
    if (node) node.classList.add('is-now');
    nowBarEl = node;
  }
  function addHighlight(nodes, lane, index) {
    var matches = highlightNodes[lane] && highlightNodes[lane].get(index);
    if (matches) matches.forEach(function (node) { nodes.add(node); });
  }
  function beatDots(n, count) {
    dotsEl.querySelectorAll('i').forEach(function (d, i) { d.classList.toggle('on', i === n); d.classList.toggle('one', i === 0); });
    dotsEl.classList.toggle('counting', !!count);
  }
  function banner(s) { bannerEl.textContent = s; bannerEl.hidden = !s; }
  function applyUi(e) {
    if (e.ui === 'beat') { beatDots(e.n, e.count); if (e.label) banner(e.label); }
    else if (e.ui === 'bar') {
      currentPlayBar = e.bar;
      paintBarNow(barEls[e.bar] || null);
      banner(e.yours ? (opts.mode === 'band' ? 'You play the melody' : 'Your four bars: answer or improvise') : '');
      if (e.meter) { dotsEl.innerHTML = new Array(e.meter[0] + 1).join('<i></i>'); banner('Bar ' + e.bar + ' · ' + e.meter.join('/')); }
      paintChangesNow(e.bar);
      scoreNav.setCurrent(barEls[e.bar] ? scoreNav.indexOf(barEls[e.bar]) : -1);
    } else if (e.ui === 'score-note') {
      var notes = new Set();
      [view.concert, view.bass || [], view.voice2 || [], view.tab || []].forEach(function (lane, part) {
        lane.forEach(function (note, i) {
          var end = note.dur ? note.start + note.dur : (lane[i + 1] ? lane[i + 1].start : tune.len);
          if (note.start > e.start + EPS || end <= e.start + EPS) return;
          addHighlight(notes, part, i);
          if (part === 0 && melodyView) melodyView.setCursor(i);
        });
      });
      paintNotesNow(notes);
    } else if (e.ui === 'note') {
      var melodyNotes = new Set();
      addHighlight(melodyNotes, 0, e.idx);
      paintNotesNow(melodyNotes);
      if (melodyView) melodyView.setCursor(e.idx);
    } else if (e.ui === 'chord') { if (e.ci !== chordSel) { chordSel = e.ci; showChord(false); } }
    else if (e.ui === 'end') stop();
  }
  // ---- liner notes: where the tune comes from and how it is traditionally played
  function renderLiner(liner) {
    var box = el('[data-fb-liner]');
    if (!box) return;
    // Imported charts have no notes: keep the drawer page but say so.
    box.querySelectorAll('.fb-liner-cols, .fb-liner-foot').forEach(function (n) { n.hidden = !liner; });
    el('[data-fb-liner-empty]').hidden = !!liner;
    el('[data-fb-liner-tune]').textContent = tune ? tune.raw.title + (tune.raw.year ? ' · ' + tune.raw.year : '') : '';
    if (!liner) return;
    el('[data-fb-liner-origins]').textContent = liner.origins || '';
    el('[data-fb-liner-tradition]').textContent = liner.tradition || '';
    el('[data-fb-liner-listen]').innerHTML = (liner.listen || []).map(function (r) { return '<li>' + MN.escape(r) + '</li>'; }).join('');
    el('[data-fb-liner-try]').textContent = liner.try || '';
  }

  // ---- chord chart ("the changes"), one cell per bar
  function renderChanges() {
    var list = el('[data-fb-changes]');
    if (!list || !view) return;
    var written = !(opts.instr === 'concert' || opts.instr === 'bass');
    var byBar = {};
    view.concertChords.forEach(function (c, i) {
      (byBar[c.bar] = byBar[c.bar] || []).push(i);
    });
    var first = Math.min(1, Math.min.apply(null, Object.keys(byBar).map(Number).concat([1])));
    var html = [];
    for (var b = first; b <= tune.bars; b++) {
      var cis = byBar[b] || [];
      var cells = cis.length ? cis.map(function (ci) {
        var name = chordName(written ? view.writtenChords[ci] : view.concertChords[ci]);
        return '<button type="button" class="fb-chg-chord" data-chg-ci="' + ci + '">' + MN.escape(name) + '</button>';
      }).join('') : '<span class="fb-chg-same" title="Same chord as before">%</span>';
      html.push('<li class="fb-chg-bar" data-chg-bar="' + b + '"><span class="fb-chg-num">' + (b < 1 ? 'pickup' : b) + '</span>' + cells + '</li>');
    }
    list.innerHTML = html.join('');
    paintChangesLoop();
  }
  function paintChangesNow(bar) {
    var list = el('[data-fb-changes]');
    if (!list) return;
    list.querySelectorAll('.is-now').forEach(function (n) { n.classList.remove('is-now'); });
    var cell = bar && list.querySelector('[data-chg-bar="' + bar + '"]');
    if (!cell) return;
    cell.classList.add('is-now');
    // Keep the playing bar visible inside the drawer without moving the page.
    var box = list.closest('.fb-drawer-body');
    if (!box || !list.offsetParent) return;
    var br = box.getBoundingClientRect(), cr = cell.getBoundingClientRect();
    if (cr.top < br.top || cr.bottom > br.bottom) box.scrollTop += cr.top - br.top - box.clientHeight / 3;
  }
  function paintChangesLoop() {
    var list = el('[data-fb-changes]');
    if (!list || !tune) return;
    var r = loopRange(), full = r.from === 1 && r.to === tune.bars;
    list.querySelectorAll('[data-chg-bar]').forEach(function (li) {
      var b = Number(li.getAttribute('data-chg-bar'));
      li.classList.toggle('in-loop', !full && b >= r.from && b <= r.to);
    });
  }

  // ---- library
  var LIBRARY_CATEGORIES = ['Traditional & folk', 'Hymns & spirituals', 'Classical themes', 'Seasonal songs', 'Early popular & ragtime', 'Jazz standards', 'Jazz practice charts', 'Original exercises', 'Instrument warm-ups'];
  var SEASONAL_GROUPS = new Map([
    ['Christmas (Sacred)', '✝️'], ['Christmas (Secular)', '🎅'],
    ['Hanukkah', ''], ['Passover', ''], ['New Year', ''], ['Spring', ''], ['Other seasonal songs', '']
  ]);
  var FOLK_GROUPS = [
    ['Children’s songs & rounds', ['Round', 'Nursery song', 'French folk song', 'Counting song', 'Sing-along']],
    ['Ballads & airs', ['Folk ballad', 'Farewell ballad', 'Ballad', 'Modal ballad', 'Scottish air']],
    ['American folk, work songs & blues', ['Railroad song', 'Fingerstyle folk', 'Work song', 'Blues folk', 'Folk blues']],
    ['Dance tunes & waltzes', ['Double jig', 'Folk waltz', 'Hora', 'Reel']]
  ];
  // Shelves bigger than one screen split into panels. Each rule is [panel, styles or a style
  // pattern]; the first that fits wins, and the last catches the rest.
  var STYLE_GROUPS = {
    'Hymns & spirituals': [['Hymns', /hymn|shaker/i], ['Spirituals & gospel', /./]],
    'Classical themes': [['Baroque', /baroque/i], ['Classical era', /classical/i], ['Romantic & modern', /./]],
    'Early popular & ragtime': [['Ragtime & early jazz', /ragtime|jazz/i], ['Parlor, music hall & vaudeville', /./]],
    'Jazz standards': null, 'Jazz practice charts': null
  };
  var JAZZ_GROUPS = [
    ['Bossa nova', /bossa/i], ['Jazz waltzes', /waltz/i], ['Blues & early jazz', /blues|dixieland|early jazz/i],
    ['Ballads', /ballad/i], ['Swing & standards', /./]
  ];
  STYLE_GROUPS['Jazz standards'] = STYLE_GROUPS['Jazz practice charts'] = JAZZ_GROUPS;
  var GENRE_SHORT = { 'Traditional & folk': 'Folk', 'Hymns & spirituals': 'Hymns', 'Classical themes': 'Classical',
    'Seasonal songs': 'Seasonal', 'Early popular & ragtime': 'Ragtime', 'Jazz standards': 'Jazz standards',
    'Jazz practice charts': 'Jazz practice', 'Original exercises': 'Exercises', 'Instrument warm-ups': 'Warm-ups' };
  var libOpenGroups = new Set(), libFiltering = false;   // panels a search opened aren't remembered
  var libQuery = '', libLevel = '', libGenre = '', libHas = { lyrics: false, melody: false }, libraryCategories = [];
  var libListSort = { col: 'title', dir: 1 };
  var LEVEL_RANK = { Beginner: 1, Intermediate: 2, Advanced: 3 };
  var KEY_ORDER = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B'];
  var libraryCollator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
  function libraryCategory(raw) { return raw.category || 'Other tunes'; }
  function libraryYear(raw) {
    if (raw.sortYear !== undefined) return raw.sortYear;
    // Some entries cite both a tune and lyrics or a later recording. Use the
    // first dated event named on the card, and leave century-only dates unplaced.
    var match = /\b(\d{4})(?:s)?\b/.exec(raw.year || '');
    return match ? Number(match[1]) : null;
  }
  function sortLibrarySongs(songs, order) {
    return songs.sort(function (a, b) {
      if (order === 'oldest' || order === 'newest') {
        var aYear = libraryYear(a), bYear = libraryYear(b);
        var unknown = Infinity;
        var dateOrder = order === 'oldest'
          ? (aYear ?? unknown) - (bYear ?? unknown)
          : (bYear ?? -unknown) - (aYear ?? -unknown);
        if (dateOrder) return dateOrder;
      }
      if (order === 'composer') {
        var composerOrder = libraryCollator.compare(a.composer || '', b.composer || '');
        if (composerOrder) return composerOrder;
      }
      return libraryCollator.compare(a.title, b.title) * (order === 'title-desc' ? -1 : 1);
    });
  }
  // "in F", "in Bb minor" and "3/4" in the search box filter by key and meter; the
  // rest is matched word by word. Only a capital letter is read as a key, so
  // "Away in a Manger" still finds the carol.
  function parseLibQuery(q) {
    var out = { key: null, mode: null, meter: null, words: [] };
    var rest = q.replace(/\bin\s+([A-G])(b|#|♭|♯)?(?:\s+(minor|major))?(?=\s|$)/, function (_, letter, acc, mode) {
      out.key = letter + (acc ? (acc === '♭' ? 'b' : acc === '♯' ? '#' : acc) : '');
      out.mode = mode ? mode.toLowerCase() : null;
      return ' ';
    }).replace(/\b(\d{1,2})\/(\d{1,2})\b/, function (_, a, b) { out.meter = [Number(a), Number(b)]; return ' '; });
    out.words = rest.toLowerCase().split(/\s+/).filter(Boolean);
    return out;
  }
  function libMatches(raw, ignoreGenre) {
    if (!ignoreGenre && libGenre && libraryCategory(raw) !== libGenre) return false;
    if (libLevel && raw.level !== libLevel) return false;
    if (libHas.lyrics && !raw.lyrics) return false;
    if (libHas.melody && raw.chordsOnly) return false;
    if (!libQuery) return true;
    var q = parseLibQuery(libQuery);
    if (q.key && raw.key !== q.key) return false;
    if (q.mode && (raw.mode || 'major') !== q.mode) return false;
    if (q.meter && !(raw.meter[0] === q.meter[0] && raw.meter[1] === q.meter[1])) return false;
    var lyr = raw.lyrics && raw.lyrics.verses ? 'lyrics vocal ' + raw.lyrics.verses.map(function (v) { return (v.text || '').replace(/-\s*/g, ''); }).join(' ') : '';
    var hay = [raw.title, raw.composer, raw.origin, raw.style, libraryCategory(raw), raw.seasonalGroup, raw.culture, raw.year, raw.level,
      raw.mode, raw.feel, raw.chordsOnly ? 'chords only' : 'melody', lyr].join(' ').toLowerCase();
    return q.words.every(function (w) { return hay.indexOf(w) >= 0; });
  }
  // The flag of the country a tune comes from, or an emoji for what it is when no
  // one place owns it (data/fake-book.json: icon + origin).
  function tuneIcon(raw) {
    return raw.icon ? '<span class="fb-tune-icon" aria-hidden="true">' + MN.escape(raw.icon) + '</span>' : '';
  }
  function shortComposer(c) { return String(c || '').split(/\s*[;(]\s*|\s+[·/]\s+/)[0].trim(); }
  function shortYear(raw) {
    var y = libraryYear(raw);
    if (y !== null) return String(y);
    return raw.year && String(raw.year).length <= 12 && /\d/.test(raw.year) ? String(raw.year) : '';
  }
  function keyText(raw) { return raw.key.replace('b', '♭').replace('#', '♯') + (raw.mode === 'minor' ? 'm' : ''); }
  function genreClass(raw) {
    var i = libraryCategories.indexOf(libraryCategory(raw));
    return i < 0 ? '' : ' fb-g' + (i % 8);
  }
  function levelBadge(level) {
    return level ? '<span class="fb-lv fb-lv-' + level.toLowerCase() + '">' + MN.escape(level) + '</span>' : '';
  }
  function tuneDescription(raw, imported) {
    var playback = raw.score ? 'Full score playback' : raw.chordsOnly ? 'Chords only' : 'Melody + chords';
    var key = raw.key.replace('b', '♭').replace('#', '♯') + (raw.mode === 'minor' ? ' minor' : ' major');
    return [raw.origin, raw.composer, [raw.culture, raw.year].filter(Boolean).join(' · '), raw.style, imported ? raw.bars + ' bars' : raw.level,
      key, raw.meter.join('/') + ' time', playback, raw.lyrics ? 'Lyrics' : ''].filter(Boolean).join(' · ');
  }
  function tuneButton(raw, imported) {
    // Hover details: who and when, then level · key · time (· lyrics). The style is
    // already the subgroup heading, so it stays in the tooltip.
    var by = [shortComposer(raw.composer), imported ? '' : shortYear(raw)].filter(Boolean).join(' · ');
    var level = imported ? raw.bars + ' bars'
      : raw.level ? '<span class="fb-lv-dot fb-lv-' + raw.level.toLowerCase() + '"></span>' + MN.escape(raw.level) : '';
    var tags = [level, keyText(raw), raw.meter.join('/'), raw.lyrics ? '<i class="fb-lyr" title="Lyrics">🎤</i>' : '',
      raw.score ? 'Full score' : ''].filter(Boolean)
      .map(function (part) { return '<span>' + part + '</span>'; }).join('');
    var description = tuneDescription(raw, imported);
    return '<button type="button" class="fb-tune' + (imported ? ' fb-tune-imported' : genreClass(raw)) +
      '" data-tune="' + raw.id + '" aria-pressed="' + (raw.id === (tune ? tune.id : opts.tune) ? 'true' : 'false') +
      '" aria-description="' + MN.escape(description) + '">' +
      '<strong>' + tuneIcon(raw) + MN.escape(raw.title) + '</strong>' +
      // Only the title shows; hover or keyboard focus drops the details below the card.
      '<span class="fb-tune-more" aria-hidden="true">' + (raw.origin ? '<small class="fb-tune-origin">' + MN.escape(raw.origin) + '</small>' : '') +
      '<small class="fb-tune-by">' + MN.escape(by) + '</small>' +
      '<span class="fb-tune-meta">' + tags + '</span></span></button>';
  }
  function tuneGrid(songs) {
    return '<div class="fb-library-grid">' + songs.map(function (raw) {
      return '<div class="fb-tune-item">' + tuneButton(raw, false) + '</div>';
    }).join('') + '</div>';
  }
  // Subgroups are collapsed panels. The summary names the panel, counts it and previews the first
  // titles, so a student can scan a shelf without opening everything. Panels open by themselves
  // while a search or filter is on, and stay as the student left them otherwise.
  function groupedTunes(category, songs, names, groupFor, fallback, defaultSort, openAll) {
    var groups = new Map(names.map(function (name) { return [name, []]; }));
    if (!groups.has(fallback)) groups.set(fallback, []);
    songs.forEach(function (raw) {
      var name = groupFor(raw);
      groups.get(groups.has(name) ? name : fallback).push(raw);
    });
    var filled = Array.from(groups).filter(function ([, tunes]) { return tunes.length; });
    return filled.map(function ([name, tunes]) {
      var icon = SEASONAL_GROUPS.get(name);
      var key = category + '|' + name;
      var sorted = sortLibrarySongs(tunes, defaultSort);
      var open = openAll || filled.length === 1 || libOpenGroups.has(key);
      return '<details class="fb-library-subgroup" data-group-key="' + MN.escape(key) + '"' + (open ? ' open' : '') + '>' +
        '<summary><span class="fb-sub-name">' + (icon ? '<span aria-hidden="true">' + icon + '</span> ' : '') + MN.escape(name) + '</span>' +
        '<span class="fb-sub-count">' + tunes.length + '</span>' +
        '<span class="fb-sub-peek" aria-hidden="true">' + sorted.slice(0, 5).map(function (raw) { return MN.escape(raw.title); }).join(', ') +
        (sorted.length > 5 ? '…' : '') + '</span></summary>' + tuneGrid(sorted) + '</details>';
    }).join('');
  }
  function categoryTunes(category, songs, openAll) {
    if (category === 'Seasonal songs') {
      return groupedTunes(category, songs, Array.from(SEASONAL_GROUPS.keys()), function (raw) {
        return raw.seasonalGroup;
      }, 'Other seasonal songs', 'oldest', openAll);
    }
    var folk = category === 'Traditional & folk';
    var groups = folk ? FOLK_GROUPS : STYLE_GROUPS[category];
    // A short shelf or search result reads better as one grid than as panels of one or two.
    if (!groups || songs.length <= 8) return tuneGrid(sortLibrarySongs(songs, 'title'));
    return groupedTunes(category, songs, groups.map(function ([name]) { return name; }), function (raw) {
      if (folk && raw.style === 'Folk song') {
        return { twinkle: 'Children’s songs & rounds', 'auld-lang-syne': 'Ballads & airs',
          'railroad-bill': 'American folk, work songs & blues' }[raw.id];
      }
      var group = groups.find(function ([, test]) { return Array.isArray(test) ? test.includes(raw.style) : test.test(raw.style || ''); });
      return group && group[0];
    }, folk ? 'Other folk songs' : 'Other tunes', 'title', openAll);
  }
  var LIST_COLUMNS = [['title', 'Title'], ['composer', 'Composer'], ['style', 'Style'], ['level', 'Level'], ['key', 'Key'], ['meter', 'Time'], ['year', 'Year']];
  function listValue(raw, col) {
    if (col === 'level') return LEVEL_RANK[raw.level] || 9;
    if (col === 'key') return KEY_ORDER.indexOf(raw.key) + (raw.mode === 'minor' ? 0.5 : 0);
    if (col === 'meter') return raw.meter[0] * 100 + raw.meter[1];
    if (col === 'year') { var y = libraryYear(raw); return y === null ? Infinity : y; }
    if (col === 'composer') return shortComposer(raw.composer);
    return raw[col] || '';
  }
  function tuneList(songs) {
    var col = libListSort.col, dir = libListSort.dir;
    var sorted = songs.slice().sort(function (a, b) {
      var x = listValue(a, col), y = listValue(b, col);
      var c = typeof x === 'number' ? (x === y ? 0 : x === Infinity ? 1 : y === Infinity ? -1 : (x - y) * dir)
        : libraryCollator.compare(x, y) * dir;
      return c || libraryCollator.compare(a.title, b.title);
    });
    var current = tune ? tune.id : opts.tune;
    return '<div class="fb-lib-table-wrap"><table class="fb-lib-table"><thead><tr>' + LIST_COLUMNS.map(function ([id, label]) {
      var on = id === col;
      return '<th scope="col" class="fb-col-' + id + '"' + (on ? ' aria-sort="' + (dir > 0 ? 'ascending' : 'descending') + '"' : '') + '>' +
        '<button type="button" data-fb-lsort="' + id + '">' + label + '<span aria-hidden="true">' + (on ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</span></button></th>';
    }).join('') + '</tr></thead><tbody>' + sorted.map(function (raw) {
      return '<tr class="fb-lib-row' + genreClass(raw) + '" data-row-tune="' + raw.id + '">' +
        '<th scope="row" class="fb-col-title"><button type="button" class="fb-tune-row" data-tune="' + raw.id + '" aria-pressed="' + (raw.id === current) +
        '" aria-description="' + MN.escape(tuneDescription(raw, false)) + '">' + tuneIcon(raw) + MN.escape(raw.title) + (raw.lyrics ? ' <span title="Lyrics">🎤</span>' : '') + '</button></th>' +
        '<td class="fb-col-composer" title="' + MN.escape(raw.composer || '') + '">' + MN.escape(shortComposer(raw.composer)) + '</td>' +
        '<td class="fb-col-style">' + MN.escape(raw.style || '') + '</td>' +
        '<td class="fb-col-level">' + levelBadge(raw.level) + '</td>' +
        '<td class="fb-col-key">' + keyText(raw) + '</td>' +
        '<td class="fb-col-meter">' + raw.meter.join('/') + '</td>' +
        '<td class="fb-col-year">' + MN.escape(shortYear(raw)) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function renderGenreChips(counts, total) {
    var wrap = el('[data-fb-genres]');
    if (!wrap) return;
    wrap.innerHTML = [['', 'All', total]].concat(libraryCategories.map(function (c) { return [c, c, counts[c] || 0]; })).map(function ([value, label, n]) {
      return '<button type="button" class="fb-genre' + (value ? ' fb-g' + (libraryCategories.indexOf(value) % 8) : '') + (n ? '' : ' is-empty') +
        '" data-fb-genre="' + MN.escape(value) + '" aria-pressed="' + (value === libGenre) + '"' + (label !== (GENRE_SHORT[label] || label) ? ' title="' + MN.escape(label) + '"' : '') +
        '>' + MN.escape(GENRE_SHORT[label] || label) + ' <small>' + n + '</small></button>';
    }).join('');
  }
  function syncCatToggles() {
    root.querySelectorAll('[data-fb-library] .fb-lib-cat').forEach(function (cat) {
      var btn = cat.querySelector('[data-fb-cat-toggle]');
      if (!btn) return;
      var all = cat.querySelectorAll('.fb-library-subgroup');
      var anyClosed = Array.prototype.some.call(all, function (d) { return !d.open; });
      btn.textContent = anyClosed ? 'Open all' : 'Close all';
    });
  }
  function renderLibrary() {
    var builtInList = el('[data-fb-library]');
    if (builtInList) {
      var filtering = libFiltering = !!(libQuery || libLevel || libHas.lyrics || libHas.melody), shown = 0;
      var anyFilter = filtering || !!libGenre;
      var unGenred = defaultTunes.filter(function (raw) { return libMatches(raw, true); });
      var counts = {};
      unGenred.forEach(function (raw) { var c = libraryCategory(raw); counts[c] = (counts[c] || 0) + 1; });
      renderGenreChips(counts, unGenred.length);
      var matches = unGenred.filter(function (raw) { return !libGenre || libraryCategory(raw) === libGenre; });
      el('[data-fb-surprise]').disabled = !matches.length;
      shown = matches.length;
      // "Continue" sits on top while browsing everything.
      var recent = anyFilter ? [] : (opts.recent || []).map(function (id) { return defaultTunes.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
      var current = tune ? tune.id : opts.tune;
      var recentHtml = recent.length ? '<div class="fb-recent" role="group" aria-label="Recently played"><span class="fb-lib-filter-label">Recent</span>' +
        recent.map(function (raw) {
          return '<button type="button" class="fb-recent-chip' + genreClass(raw) + '" data-tune="' + raw.id + '" aria-pressed="' + (raw.id === current) +
            '" title="' + MN.escape(raw.title + ' — ' + tuneDescription(raw, false)) + '">' + tuneIcon(raw) + MN.escape(raw.title) + '</button>';
        }).join('') + '</div>' : '';
      var body;
      if (opts.libView === 'list') body = matches.length ? tuneList(matches) : '';
      else {
        body = libraryCategories.map(function (category) {
          var songs = matches.filter(function (raw) { return libraryCategory(raw) === category; });
          if (!songs.length) return '';
          var inner = categoryTunes(category, songs, filtering);
          var panels = inner.indexOf('fb-library-subgroup') >= 0;
          return '<section class="fb-lib-cat" data-category="' + MN.escape(category) + '"><h3 class="fb-lib-cat-head' + genreClass(songs[0]) + '">' + MN.escape(category) +
            ' <small>' + songs.length + ' ' + (songs.length === 1 ? 'tune' : 'tunes') + '</small>' +
            (panels ? '<button type="button" class="fb-quick-tools-link fb-cat-toggle" data-fb-cat-toggle>Open all</button>' : '') + '</h3>' + inner + '</section>';
        }).join('');
      }
      builtInList.innerHTML = recentHtml + body;
      syncCatToggles();
      builtInList.classList.toggle('is-list', opts.libView === 'list');
      var results = el('[data-fb-library-results]');
      if (results) {
        results.textContent = !anyFilter ? '' : shown ? shown + (shown === 1 ? ' tune matches.' : ' tunes match.') : 'No tunes match.';
        results.parentNode.hidden = !anyFilter;
      }
      var clear = el('[data-fb-clear-filters]'); if (clear) clear.hidden = !anyFilter;
      root.querySelectorAll('[data-fb-level]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fb-level') === libLevel)); });
      root.querySelectorAll('[data-fb-has]').forEach(function (b) { b.setAttribute('aria-pressed', String(!!libHas[b.getAttribute('data-fb-has')])); });
      root.querySelectorAll('[data-fb-lib-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-fb-lib-view') === (opts.libView || 'cards'))); });
    }
    var importsWrap = el('[data-fb-imports-wrap]');
    var importsList = el('[data-fb-imports-library]');
    var importsCount = el('[data-fb-imports-count]');
    if (importsWrap && importsList) {
      if (importedTunes.length > 0) {
        importsWrap.hidden = false;
        if (importsCount) importsCount.textContent = String(importedTunes.length);
        importsList.innerHTML = importedTunes.map(function (raw) {
          return '<div class="fb-tune-item">' +
            tuneButton(raw, true) +
            '<button type="button" class="fb-tune-print" data-print-tune="' + raw.id + '" aria-label="Print ' + MN.escape(raw.title) + '" title="Print this score">🖨</button>' +
            '<button type="button" class="fb-tune-remove" data-remove-tune="' + raw.id + '" aria-label="Remove ' + MN.escape(raw.title) + ' from your imports" title="Remove from this browser">✕</button>' +
            '</div>';
        }).join('');
      } else {
        importsWrap.hidden = true;
        importsList.innerHTML = '';
      }
    }
  }

  function removeImported(id) {
    var rem = importedTunes.filter(function (x) { return x.id === id; })[0];
    importedTunes = importedTunes.filter(function (x) { return x.id !== id; });
    saveImports();
    tunes = defaultTunes.concat(importedTunes);
    if (opts.tune === id) {
      var fallbackId = defaultTunes.length ? defaultTunes[0].id : (importedTunes.length ? importedTunes[0].id : null);
      if (fallbackId) selectTune(fallbackId, true);
    }
    renderLibrary();
    importFeedback(rem ? 'Removed "' + rem.title + '" from your imports.' : 'Removed chart.', false);
  }

  function importFeedback(msg, isError) {
    var fb = el('[data-fb-import-feedback]');
    if (!fb) return;
    fb.hidden = !msg;
    fb.textContent = msg || '';
    fb.className = 'fb-import-feedback' + (isError ? ' is-error' : (msg ? ' is-success' : ''));
  }

  function addImports(newTunes, msg) {
    // Reject unsupported symbols before a playlist is saved, even when its first
    // song is valid and an unsupported chord occurs in a later song.
    newTunes.forEach(function (raw) { parseTune(raw); });
    importedTunes = importedTunes.concat(newTunes);
    var saved = saveImports();
    tunes = defaultTunes.concat(importedTunes);
    renderLibrary();
    selectTune(newTunes[0].id, true);
    importFeedback(msg, false);
    saved.then(function (ok) {
      var fb = el('[data-fb-import-feedback]');
      if (ok || !fb || fb.textContent !== msg) return;     // a newer message has replaced this one
      importFeedback(msg + ' But this browser could not save it (storage is full or blocked), so it will be gone when you reload. Remove imports you no longer need to make room.', true);
    });
    var inputEl = el('[data-fb-import-input]');
    if (inputEl) inputEl.value = '';
  }

  var MX = window.FakeBookMusicXML;
  function importMusicXML(promise, fileName, originalGP) {
    if (!MX) { importFeedback('The MusicXML reader is not available. Please refresh the page.', true); return; }
    importFeedback('Reading the score…', false);
    promise.then(function (songs) {
      songs = [].concat(songs);
      var raws = songs.map(function (song) {
        var raw = musicxmlToTune(song, fileName);
        parseTune(raw);                     // throws if anything didn't convert cleanly
        return raw;
      });
      var raw = raws[0], song = songs[0];
      var extras = [raw.staves && raw.staves.bass ? 'bass clef' : '', raw.staves && raw.staves.tab ? 'tab' : ''].filter(Boolean);
      var what = (raw.score ? ' with full score playback and its melody' : ' with its melody') + (extras.length ? (extras.length > 1 ? ', ' : ' and ') + extras.join(' and ') : '');
      if (raws.length === 1) {
        addImports(raws, 'Imported "' + raw.title + '"' + what + ' (' + raw.bars + ' bars).' + (song.warnings.length ? ' ' + song.warnings.join(' ') : ''));
        return;
      }
      // Meter changes (or a very long score): one song per part, in order.
      var notes = [];
      songs.forEach(function (sg) { sg.warnings.slice(1).forEach(function (w) { if (notes.indexOf(w) < 0) notes.push(w); }); });
      addImports(raws, 'Imported "' + raw.title.replace(/ · Part 1$/, '') + '"' + what + ' as ' + raws.length + ' songs, one per part: ' +
        songs.map(function (sg, i) { return 'Part ' + (i + 1) + ' = bars ' + sg.fromBar + '–' + sg.toBar + ' (' + sg.meter.join('/') + ')'; }).join(', ') +
        '. The fake book plays one time signature per song.' + (notes.length ? ' ' + notes.join(' ') : ''));
    }).catch(function (err) {
      console.error('[fake-book] MusicXML import error:', err);
      importFeedback('Could not create a lead sheet: ' + err.message + (originalGP ? '. The original Guitar Pro player can still open this file above; this file has not been saved to Your imports.' : ''), true);
    });
  }
  // What a file really is, from its first bytes. iPad and cloud pickers hand over renamed or extension-less files
  // ("song.gp5 (1)", "Document"), so the name alone can't be trusted.
  function sniffKind(bytes) {
    function ascii(from, to) { var s = ''; for (var i = from; i < Math.min(to, bytes.length); i++) s += String.fromCharCode(bytes[i]); return s; }
    if (ascii(0, 5) === '%PDF-') return 'pdf';
    if (/^FICHIER GUITARE? PRO/.test(ascii(1, 31)) || /^BCF[ZS]/.test(ascii(0, 4))) return 'gp';
    return '';
  }
  function openPDF(file) {
    var desk = window.FakeBookPDFDesk;
    if (!desk || !desk.open) { importFeedback('That is a PDF. Open it with “Open PDF” in the PDF fake book section below (it is for indexing and transcribing, not instant playback).', true); return; }
    importFeedback('That is a PDF, so it opened in the PDF fake book section below. Match its page numbers there, then copy a melody and chords into playable notation. PDFs are not played directly.', false);
    desk.open(file);
  }
  function importFile(file) {
    var name = file.name || '';
    // Read the header first: it decides the reader for PDFs, renamed Guitar Pro files and extension-less picks.
    file.slice(0, 64).arrayBuffer().then(function (head) {
      var kind = sniffKind(new Uint8Array(head));
      if (kind === 'pdf' || /\.pdf$/i.test(name)) { openPDF(file); return; }
      if (kind === 'gp' || /\.(gtp|gp3|gp4|gp5|gpx|gp|gp7|gp8)(\b|$)/i.test(name)) { importGuitarPro(file); return; }
      importScoreOrChart(file);
    }).catch(function () { importFeedback('Could not read “' + name + '”. If it is in iCloud Drive, tap it in Files first so it downloads, then choose it again.', true); });
  }
  function importGuitarPro(file) {
    var gpReader = window.FakeBookGuitarPro || (/\.gtp$/i.test(file.name) ? window.FakeBookGTP : null);
    if (!gpReader || !MX) { importFeedback('The Guitar Pro reader is not available. Please refresh the page.', true); return; }
    if (file.size > 8 * 1024 * 1024) { importFeedback('Guitar Pro files must be smaller than 8 MB.', true); return; }
    importMusicXML(file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf), player = window.FakeBookGPPlayer;
      var original = player ? player.encode(bytes) : null;
      // Open the original even if the simplified lead-sheet conversion cannot represent it.
      if (player && !/\.gtp$/i.test(file.name)) player.open(bytes, file.name, original);
      return gpReader.parseFile(bytes, MX).then(function (songs) {
        [].concat(songs).forEach(function (song) {
          if (song.guitarPro && original) {
            song.guitarPro.original = original;
            song.guitarPro.fileName = file.name;
          }
        });
        return songs;
      });
    }), file.name, true);
  }
  function importScoreOrChart(file) {
    file.arrayBuffer().then(function (buf) {
      var bytes = new Uint8Array(buf);
      if (!MX) { handleImportText(new TextDecoder().decode(bytes)); return; }
      var text = MX.isZip(bytes) ? '' : MX.decodeText(bytes);
      // Binary data decodes to text full of NULs/replacement characters: that is not a chart, so say so plainly.
      if (text && /[\u0000\ufffd]/.test(text.slice(0, 2000)) && !MX.looksLikeIReal(text)) { importFeedback('“' + file.name + '” is not a MusicXML, Guitar Pro, iReal Pro or PDF file this page can read. Export it as MusicXML (.musicxml or .mxl) and try again.', true); return; }
      // iReal links and exports always contain irealb://; anything else that is XML or zipped goes to the score reader.
      if (text && MX.looksLikeIReal(text)) handleImportText(text);
      else if (!text || /\.(musicxml|mxl|xml|mscx|mscz)$/i.test(file.name) || /^\s*(\ufeff)?<\?xml|<score-|<museScore/i.test(text)) importMusicXML(MX.parseFile(bytes, { score: true }), file.name);
      else handleImportText(text);
    }).catch(function () { importFeedback('Could not read the selected file.', true); });
  }

  function handleImportText(text) {
    text = (text || '').trim();
    if (!text) {
      importFeedback('Paste an iReal Pro link (irealb:// or irealbook://), or choose a MusicXML or iReal HTML file.', true);
      return;
    }
    if (MX && !MX.looksLikeIReal(text) && (MX.looksLikeMusicXML(text) || /^\ufeff?<\?xml/.test(text))) {
      importMusicXML(new Promise(function (ok) { ok(MX.parseScore(text)); }), '');
      return;
    }
    if (!window.IReal || typeof window.IReal.parse !== 'function') {
      importFeedback('iReal Pro decoder is not available. Please refresh the page.', true);
      return;
    }
    try {
      var res = window.IReal.parse(text);
      if (!res || !res.songs || !res.songs.length) {
        importFeedback('No iReal Pro songs found in that link or file.', true);
        return;
      }
      var newTunes = res.songs.map(songToTune);
      addImports(newTunes, newTunes.length === 1 ?
        'Imported "' + newTunes[0].title + '" (' + newTunes[0].bars + ' bars, chords only).' :
        'Imported ' + newTunes.length + ' songs' + (res.playlist ? ' from playlist "' + res.playlist + '"' : '') + '.');
    } catch (err) {
      console.error('[fake-book] import error:', err);
      importFeedback('Failed to import: ' + err.message, true);
    }
  }

  function selectTune(id, reset, practice) {
    var raw = tunes.filter(function (x) { return x.id === id; })[0] || tunes[0];
    if (!raw) return;
    var parsed;
    try { parsed = parseTune(raw); } catch (err) {
      // Older saved imports may contain qualities that used to be silently
      // simplified. Keep the rest of the library usable and explain the symbol.
      if (!tune && raw.id !== tunes[0].id) selectTune(tunes[0].id, true);
      importFeedback('Could not open “' + raw.title + '”: ' + err.message, true);
      return;
    }
    var was = !!P;
    stop();
    tune = parsed; startBar = 0;
    if (window.FakeBookGPPlayer) window.FakeBookGPPlayer.select(raw);
    scorePractice = {};
    if (reset) {
      var hasEdits = opts.chordEdits && opts.chordEdits[raw.id];
      opts.mode = raw.score ? (hasEdits ? 'changes' : 'score') : 'all';
      opts.sheetView = raw.score && raw.score.musicxml && !hasEdits ? 'arrangement' : 'lead';
    }
    if (reset && raw.guitarPro) { opts.guitarVoice = 'smooth'; opts.voicing = 'smooth'; }
    // A score that brings its own tab: chord diagrams default to the frets that tab plays.
    if (reset) {
      if (raw.staves && raw.staves.tab) opts.guitarVoice = 'tab';
      else if (opts.guitarVoice === 'tab') opts.guitarVoice = raw.guitarPro ? 'smooth' : 'manual';
    }
    if (opts.sheetView === 'arrangement' && !(raw.score && raw.score.musicxml)) opts.sheetView = 'lead';
    if (!raw.score && (opts.mode === 'score' || opts.mode === 'changes')) opts.mode = 'all';
    opts.tune = raw.id;
    if (!raw.imported) opts.recent = [raw.id].concat((opts.recent || []).filter(function (id) { return id !== raw.id; })).slice(0, 6);
    if (reset || !opts.key) {
      opts.key = raw.key; opts.from = 1; opts.to = tune.bars; opts.tempo = raw.tempo;
      opts.style = raw.band; opts.feel = raw.feel;
    }
    var pathway = window.BeginnerPianoPath;
    var step = practice && practice.has('bars') && raw.id === pathway?.tune && pathway.current?.mode ? pathway.current : null;
    if (pathway) pathway.showGuide(step);
    if (practice && practice.has('bars')) {
      var bars = Number(practice.get('bars')), key = practice.get('key'), first = Number(practice.get('first'));
      if (Number.isInteger(bars) && bars >= 1 && bars <= tune.bars && MAJOR_KEYS.includes(key)) {
        opts.from = 1; opts.to = bars; opts.loop = true;
        opts.instr = practice.get('part') === 'eb' ? 'eb' : 'concert';
        opts.key = key; opts.octave = 0; opts.mode = 'all'; opts.sheetView = 'lead';
        opts.melody = 'original'; opts.rhythm = 'written'; opts.feel = 'straight';
        if (step) {
          opts.mode = step.mode; opts.lead = 'piano'; opts.names = true; opts.click = 'all';
          opts.player = 'piano'; opts.engineInst = opts.posInst = 'piano';
          opts.showPos = opts.saxFingers = false; opts.showTab = null;
        }
        var tempo = Number(practice.get('tempo'));
        if (tempo >= 30 && tempo <= 220) opts.tempo = tempo;
        computeView();
        var opening = view.written.find(function (event) { return event.p; });
        if (opening && first >= 21 && first <= 108) {
          var octaves = (first - opening.p.midi) / 12;
          if (Number.isInteger(octaves) && Math.abs(octaves) <= 2) opts.octave = octaves;
        }
      }
    }
    if (!styleFitsTune(opts.style)) opts.style = raw.band;
    if (!opts.tempo) opts.tempo = raw.tempo;
    if (!opts.feel) opts.feel = raw.feel;
    root.querySelectorAll('[data-tune]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-tune') === raw.id ? 'true' : 'false'); });
    if (!raw.imported && defaultTunes.length) renderLibrary();   // reorder the Continue strip
    chordSel = 0;
    syncControls();
    refresh();
    el('[data-fb-title]').textContent = raw.title;
    var libCur = el('[data-fb-library-current]'); if (libCur) libCur.textContent = raw.title;
    el('[data-fb-meta]').textContent = raw.composer + (raw.year ? ' · ' + raw.year : '');
    el('[data-fb-about]').textContent = raw.about;
    renderLiner(raw.liner);
    el('[data-fb-source]').textContent = raw.source + (tune.lyrics && tune.lyrics.credit ? ' Lyrics: ' + tune.lyrics.credit : '');
    el('[data-fb-live]').textContent = raw.title + ' loaded.';
    if (!step && history.replaceState && (!location.hash || /tune=/.test(location.hash))) history.replaceState(null, '', '#tune=' + raw.id);
    if (was) play();
  }

  // ---- controls
  function radios(container, name, defs, current) {
    container.innerHTML = Object.keys(defs).map(function (k) {
      var d = defs[k];
      return '<label class="fb-chip"><input type="radio" name="' + name + '" value="' + k + '"' + (k === current ? ' checked' : '') + ' /><span>' + MN.escape(d.label) + '</span></label>';
    }).join('');
  }
  function keyOptions() {
    var list = tune.key.minor ? MINOR_KEYS : MAJOR_KEYS, sel = el('[data-fb-key]');
    sel.innerHTML = list.map(function (k) {
      var lab = k.replace('b', '♭').replace('#', '♯') + (tune.key.minor ? ' minor' : ' major') + (k === tune.raw.key ? ' (original)' : '');
      return '<option value="' + k + '">' + lab + '</option>';
    }).join('');
    sel.value = opts.key;
    var quick = el('[data-fb-quick-key]');
    if (quick) { quick.innerHTML = sel.innerHTML; quick.value = opts.key; }
  }
  function styleOptions() {
    var sel = el('[data-fb-style]');
    sel.innerHTML = Object.keys(STYLES).filter(function (k) { return styleFitsTune(k); })
      .map(function (k) { return '<option value="' + k + '">' + STYLES[k].label + '</option>'; }).join('');
    sel.value = opts.style;
  }
  function styleFitsTune(k) {
    if (!STYLES[k]) return false;
    if (tune.meter[0] === 6 && tune.meter[1] === 8) return k === 'jig';
    if (k === 'jig') return false;
    if (STYLES[k].meters.indexOf(tune.M) >= 0) return true;
    var hasNative = Object.keys(STYLES).some(function (id) {
      return id !== 'jig' && STYLES[id].meters.indexOf(tune.M) >= 0;
    });
    return !hasNative && STYLES[k].meters.indexOf(4) >= 0;
  }
  // The "I play" picker shows "My own setup" once the key/chord settings no longer match the instrument.
  function playerFits(id) {
    var pl = PLAYERS[id];
    return !!pl && opts.instr === pl.instr && !opts.saxFingers && (opts.posInst || 'guitar') === pl.chords;
  }
  function syncSetup() {
    var sel = el('[data-fb-player]');
    if (!sel) return;
    var custom = !!opts.player && !playerFits(opts.player);
    sel.querySelector('[value="custom"]').hidden = !custom;
    sel.value = custom ? 'custom' : (opts.player || '');
    el('[data-fb-setup]').classList.toggle('is-asking', !opts.player);
    el('[data-fb-player-ask]').hidden = !!opts.player;
    root.querySelectorAll('[data-fb-speedup]').forEach(function (c) { c.checked = !!opts.speedUp; });
    // Guitar tab is guitar notation: a player who picked a horn, voice or keyboard doesn't need the switch.
    syncTabRow();
  }
  // The Tab switch sits with the other quick toggles; its options row (style, position, octave,
  // fingerings) only shows while tab is on. Players who picked a horn, voice or keyboard don't get the switch.
  function syncTabRow() {
    var row = el('[data-fb-tab-toolbar]'), pill = el('[data-fb-tab-pill]');
    if (!row) return;
    var notation = opts.sheetView !== 'drums' && opts.sheetView !== 'arrangement';
    var custom = !!opts.player && !playerFits(opts.player);
    var wanted = notation && (!opts.player || custom || !!PLAYERS[opts.player].tab || tabOn());
    if (pill) pill.hidden = !wanted;
    row.hidden = !wanted || !tabOn();
  }
  function applyPlayer(id) {
    var pl = PLAYERS[id];
    if (!pl) return;
    opts.player = id;
    opts.instr = pl.instr;
    opts.saxFingers = false;
    opts.posInst = opts.engineInst = pl.chords;
    if (pl.chords === 'piano') opts.showPos = false;
    opts.showTab = pl.tab ? true : null;
    syncControls(); refresh(); renderBarPop(); syncSaxKey(); save(); respin();
    el('[data-fb-live]').textContent = 'Music written for ' + el('[data-fb-player]').selectedOptions[0].textContent.replace(/^\W+/, '') + ': ' + INSTR[pl.instr].label + '.';
  }
  function syncControls() {
    keyOptions(); styleOptions();
    el('[data-fb-instr]').value = opts.instr;
    var quickInstr = el('[data-fb-quick-instr]');
    if (quickInstr) { quickInstr.innerHTML = el('[data-fb-instr]').innerHTML; quickInstr.value = opts.instr; }
    el('[data-fb-octave]').value = String(opts.octave);
    root.querySelectorAll('[data-fb-names]').forEach(function (control) { control.checked = !!opts.names; });
    root.querySelectorAll('[data-fb-show-fingers]').forEach(function (control) { control.checked = !!opts.showFingers; });
    el('[data-fb-beat-counts]').value = /^(quarter|eighth|all|written)$/.test(opts.beatCounts) ? opts.beatCounts : 'off';
    el('[data-fb-chord-labels]').value = opts.chordLabels;
    el('[data-fb-analysis]').checked = !!opts.showAnalysis;
    el('[data-fb-analysis-note]').hidden = !opts.showAnalysis;
    var nsel = el('[data-fb-name-style]'); nsel.value = opts.nameStyle === 'under' ? 'under' : 'notes'; nsel.disabled = !opts.names;
    root.querySelectorAll('[data-fb-has="lyrics"]').forEach(function (n) {
      n.hidden = !hasLyrics() || opts.sheetView === 'drums' || opts.sheetView === 'arrangement';
    });
    root.querySelectorAll('[data-fb-show-lyrics]').forEach(function (control) {
      control.checked = opts.showLyrics !== false;
    });
    // Bass clef / tab switches: only for a song whose score came with those staves.
    // Bass clef: only when the score had a bass line. Tab: always (worked out when the file had none).
    var stv = el('[data-fb-staff-toggles]'), hasB = !!tune.staves.bass;
    if (stv) {
      stv.hidden = opts.sheetView === 'drums' || opts.sheetView === 'arrangement';
      el('[data-fb-has="bass"]').hidden = !hasB;
      el('[data-fb-show-bass]').checked = opts.showBass !== false;
      var bh = el('[data-fb-bass-horn]');
      if (bh) { bh.closest('label').hidden = !(hasB && INSTR[opts.instr].clef === 'treble'); bh.checked = opts.bassFor === 'horn'; }
      el('[data-fb-show-tab]').checked = tabOn();
      el('[data-fb-show-pos]').checked = posOn();
      el('[data-fb-show-pos]').disabled = opts.posInst === 'piano' || !!opts.saxFingers;
      el('[data-fb-show-pos]').closest('label').title = opts.posInst === 'piano' ? 'Fingerboard positions are available for guitar and violin.' : '';
      root.querySelectorAll('[data-fb-show-shapes]').forEach(function (control) { control.checked = !!opts.measureShapes && !opts.saxFingers; });
      el('[data-fb-show-sax]').checked = !!opts.saxFingers;
      syncSaxKey();
      var sizeBox = el('[data-fb-diagram-size]');
      if (sizeBox) {
        sizeBox.hidden = !(shapesRowOn() || posOn());
        el('[data-fb-shape-size]').value = Math.round(diagramScale() * 100);
        el('[data-fb-shape-size-out]').textContent = Math.round(diagramScale() * 100) + '%';
      }
      el('[data-fb-low-bass]').checked = opts.lowBass !== false;
      var pil = el('[data-fb-pos-inst]');
      pil.value = opts.saxFingers ? 'sax' : (opts.posInst || 'guitar');
      pil.closest('label').hidden = false;
      var positionKey = el('[data-fb-position-key]');
      positionKey.hidden = !posOn();
      positionKey.textContent = 'Numbers in dots = fingers; 0 = open string. The outlined dot starts the bar; the dashed ring is the previous bar’s last note. ' + (opts.posInst === 'violin' ? 'Bottom numbers count semitones above the open string. Dotted guides are pitch references, not frets or measured distances. ↓ = low finger; ↑ = high finger.' : 'Bottom numbers = frets. Low E is at the bottom; high e is at the top.');
      syncTabTools();
    }
    var blw = el('[data-fb-bassline]');
    if (blw) { blw.value = opts.bassLine || 'score'; blw.closest('label').hidden = !hasB; }
    el('[data-fb-tempo]').value = opts.tempo; el('[data-fb-tempo-num]').value = opts.tempo;
    el('[data-fb-feel]').value = opts.feel;
    el('[data-fb-mode]').value = opts.mode;
    el('[data-fb-click]').value = opts.click;
    root.querySelectorAll('[data-fb-click-pattern]').forEach(function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-fb-click-pattern') === opts.click)); });
    var clickBtn = root.querySelector('[data-fb-click-pattern="' + opts.click + '"]'), clickCur = el('[data-fb-click-current]');
    if (clickCur) clickCur.textContent = CLICK_NAMES[opts.click] || (clickBtn ? clickBtn.textContent : 'Every beat');
    syncListen();
    syncChordUndoButton();
    var ct = el('[data-fb-click-toggle]'); if (ct) { ct.setAttribute('aria-pressed', String(opts.click !== 'none')); ct.classList.toggle('is-off', opts.click === 'none'); }
    var hasChords = tune.chords.length || Object.keys(opts.chordEdits && opts.chordEdits[tune.id] || {}).length;
    el('[data-fb-mode] option[value="score"]').disabled = !tune.raw.score;
    el('[data-fb-mode] option[value="changes"]').disabled = !tune.raw.score || !hasChords;
    var mixedMeter = tune.scoreBars && (STYLES[opts.style].meters.indexOf(tune.M) < 0 || tune.scoreBars.some(function (b) { return b.meter.join('/') !== tune.meter.join('/') || (b.bar > 0 && !near(b.len, tune.M)); }));
    el('[data-fb-mode]').querySelectorAll('option').forEach(function (o) { if (o.value !== 'score' && o.value !== 'changes') o.disabled = !!mixedMeter; });
    if (mixedMeter && opts.mode !== 'score' && opts.mode !== 'changes') { opts.mode = 'score'; el('[data-fb-mode]').value = 'score'; }
    syncSetup();
    el('[data-fb-guitar-diagrams]').setAttribute('aria-pressed', String(opts.posInst === 'guitar' && opts.measureShapes && !opts.saxFingers && opts.sheetView === 'lead'));
    renderScoreParts();
    el('[data-fb-loop]').checked = !!opts.loop;
    var r = loopRange();
    ['from', 'to'].forEach(function (k) { var i = el('[data-fb-' + k + ']'); i.max = tune.bars; i.value = r[k]; });
    root.querySelectorAll('[data-fb-vol]').forEach(function (s) { s.value = opts.vol[s.getAttribute('data-fb-vol')]; });
    root.querySelectorAll('input[name="fb-melody"]').forEach(function (i) { i.checked = i.value === opts.melody; });
    root.querySelectorAll('input[name="fb-rhythm"]').forEach(function (i) { i.checked = i.value === opts.rhythm; });
    root.querySelectorAll('input[name="fb-voicing"]').forEach(function (i) { i.checked = i.value === opts.voicing; });
    el('[data-fb-guitar-voice]').value = opts.guitarVoice || 'manual';
    el('[data-fb-guitar-voice]').closest('label').hidden = opts.posInst !== 'guitar';
    root.querySelectorAll('[data-fb-guitar-melody-top]').forEach(function (box) { box.checked = !!opts.guitarMelodyTop; box.closest('label').hidden = opts.posInst !== 'guitar'; });
    var guitarNote = el('[data-fb-guitar-voice-note]');
    guitarNote.hidden = opts.posInst !== 'guitar' || !guitarAuto();
    var missed = melodyTopOn() && view && view.guitarGrips ? view.guitarGrips.filter(function (g) { return g && g.melodyMissed; }).length : 0;
    guitarNote.textContent = (melodyTopOn() ? 'Chord melody: each grip puts the tune\'s note on its highest string (sometimes an octave down so it fits), with the chord\'s 3rd and 7th underneath, and grips move smoothly from chord to chord. Play the top string louder so the tune sings. ' + (missed ? missed + (missed === 1 ? ' chord has' : ' chords have') + ' no playable grip under its melody note, so ' + (missed === 1 ? 'it shows' : 'they show') + ' a plain grip: try another chord there (press the chord name). ' : '') : '') + (opts.guitarVoice === 'tab' ? 'Match the imported tab: each diagram shows the frets the tab plays under that chord; chords the tab never grips fall back to suggested smooth grips. ' : '') + 'Suggested grips in standard tuning, with a maximum three-fret span. Smooth changes minimize movement on each string; Hold common tones favors keeping shared notes on the same string and fret. Shells omit the fifth of seventh and sixth chords; triads keep all three tones. Slash-chord bass is retained. These choices affect chord diagrams and Guitar previews; the band accompaniment stays on piano. Check each grip for comfort.';
    el('[data-fb-notation-voicing]').value = opts.voicing;
    el('[data-fb-notation-voicing]').closest('label').hidden = opts.posInst !== 'piano';
    root.querySelectorAll('input[name="fb-melody"], input[name="fb-rhythm"]').forEach(function (i) {
      i.disabled = !!tune.chordsOnly || scoreTiming();
    });
    dotsEl.innerHTML = new Array((tune.meter.join('/') === '6/8' ? 2 : tune.meter[0]) + 1).join('<i></i>');

    // View switcher (Lead sheet vs Drum notation)
    root.querySelectorAll('[data-fb-view]').forEach(function (b) {
      if (b.getAttribute('data-fb-view') === 'arrangement') b.hidden = !(tune.raw.score && tune.raw.score.musicxml);
      var act = b.getAttribute('data-fb-view') === (opts.sheetView || 'lead');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    var dLeg = el('[data-fb-drum-legend]');
    if (dLeg) dLeg.hidden = (opts.sheetView || 'lead') !== 'drums';

    // Theory engine controls
    populateChordSelect();
    root.querySelectorAll('[data-engine-inst]').forEach(function (b) {
      var act = b.getAttribute('data-engine-inst') === (opts.engineInst || 'piano');
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });
    root.querySelectorAll('input[name="fb-engine-mode"]').forEach(function (r) {
      r.checked = r.value === (opts.engineMode || 'voicings');
    });
    root.querySelectorAll('input[name="fb-barclick"]').forEach(function (r) {
      r.checked = r.value === (opts.barClick === 'loop' || opts.barClick === 'off' ? opts.barClick : 'shapes');
    });
    root.querySelectorAll('input[name="fb-triad-inv"]').forEach(function (r) {
      r.checked = Number(r.value) === (Number(opts.triadInv) || 0);
    });
    var tSetEl = el('[data-fb-guitar-triad-set]');
    if (tSetEl) tSetEl.value = opts.triadSet || '123';
    var gFormEl = el('[data-fb-guitar-form-sel]');
    if (gFormEl && opts.guitarForm) gFormEl.value = opts.guitarForm;

    root.querySelectorAll('[data-fb-follow], [data-fb-follow-sync]').forEach(function (cb) {
      cb.checked = opts.follow !== false;
    });
    updateLiveShapesToggle();
    syncQuickChordControls();

    tips();
  }
  function updateLiveShapesToggle() {
    var vis = opts.showShapes !== false;
    var liveVis = el('[data-fb-live-visualizer]');
    if (liveVis) liveVis.hidden = !vis;
    var liveBtn = el('[data-fb-live-toggle]');
    if (liveBtn) {
      liveBtn.setAttribute('aria-pressed', String(vis));
      liveBtn.textContent = vis ? 'Hide shapes' : 'Show shapes';
    }
  }
  function tips() {
    if (tune.chordsOnly) {
      el('[data-fb-melody-tip]').textContent = 'Chords only: this chart has no melody line to transform. Pick a tune labeled Melody + chords to explore melody variations.';
      el('[data-fb-rhythm-tip]').textContent = 'Chords only: the melody line is rests.';
    } else {
      el('[data-fb-melody-tip]').textContent = MELODY[opts.melody].tip;
      el('[data-fb-rhythm-tip]').textContent = RHYTHM[opts.rhythm].tip;
    }
    el('[data-fb-style-tip]').textContent = STYLES[opts.style].tip;
    var ins = INSTR[opts.instr], ks = keyLabel(view ? view.writtenKey : tune.key);
    el('[data-fb-instr-tip]').textContent = ins.who.charAt(0).toUpperCase() + ins.who.slice(1) + '.' +
      (opts.instr === 'concert' || opts.instr === 'bass' ? '' : ' Concert ' + keyLabel(parseKey(opts.key, tune.key.minor)) + ' is written in ' + ks + ' for you.') +
      (view && view.octaveOut ? ' In this key the tune is a little wider than the instrument’s range, so ' + view.octaveOut + ' note' + (view.octaveOut === 1 ? '' : 's') + ' sit just outside it (the octave is set to keep that to a minimum). Try another key for a perfect fit.'
        : view && view.octaveLimited ? ' The octave is held where every note stays in this instrument’s range.' : '');
  }
  // The tab toolbar: Style, Play near (the hand positions for this key), and Choose fingerings.
  function syncTabTools() {
    var tp = el('[data-fb-tab-pos]');
    if (!tp || !tune) return;
    var FT = window.FakeBookTab, FF = window.FakeBookFingering;
    var authoredTab = !!(tune.staves.tab && tune.staves.tab.lines === 6), on = tabOn();
    var cur = view ? tabPosition(view.concertKey) : (opts.tabPos || 'auto');
    var tonic = view ? noteName(view.concertKey) : '';
    var opt = function (v, label) { return '<option value="' + v + '">' + MN.escape(label) + '</option>'; };
    var html = [opt('auto', authoredTab ? 'As written' : 'Auto: fewest shifts')];
    if (authoredTab) html.push(opt('reroute', 'Auto: new fingering'));
    ((view && view.tabPositions) || []).forEach(function (p) {
      if (p.fit < 0.6 && p.fret !== cur) return;
      // Name the key's root where it anchors the hand: under the 1st or 2nd finger (or in the open shapes).
      var anchor = p.root && (p.fret === 0 ? p.root.fret <= 3 : p.root.fret - p.fret <= 1);
      html.push(opt(String(p.fret), (p.fret ? 'Fret ' + p.fret + ' (pos. ' + FT.ROMAN[p.fret] + ')' : 'Open position') +
        (anchor ? ' · ' + tonic + ' root on ' + (p.root.string === 6 ? 'low E' : 'A') + (p.root.fret ? ' fr. ' + p.root.fret : ' open') : '') +
        (p.fit < 0.995 ? ' · ' + Math.round(p.fit * 100) + '% in reach' : '')));
    });
    if (typeof cur === 'number' && !(view && view.tabPositions && view.tabPositions.some(function (p) { return p.fret === cur; }))) html.push(opt(String(cur), 'Fret ' + cur));
    tp.innerHTML = html.join('');
    tp.value = !authoredTab && cur === 'reroute' ? 'auto' : String(cur);
    var posBox = tp.closest('.fb-tab-pos');
    posBox.hidden = !on || !!(tune.staves.tab && !authoredTab);
    root.querySelectorAll('[data-fb-tab-step]').forEach(function (b) { b.disabled = !view || !view.tabPositions; });
    var octBox = el('.fb-tab-oct'), ko = tabOctave();
    if (octBox) {
      octBox.hidden = !on || !(view && view.tabBaseOnsets);
      el('[data-fb-tab-oct-val]').textContent = ko ? OCT_MARK[ko] + ' (' + octaveWords(ko) + ')' : 'as written';
      el('[data-fb-tab-oct="-1"]').disabled = ko <= -1;
      el('[data-fb-tab-oct="1"]').disabled = ko >= 2;
    }
    // Style: only for an arrangement worked out from the lead sheet (not an imported tab or guitar part).
    var st = el('[data-fb-tab-style]'), arranged = !!(view && view.tabInfo && view.tabInfo.source === 'arrangement');
    if (st) { st.value = tabStyle(); st.closest('label').hidden = !on || !arranged; }
    // Choose fingerings: any six-string tab.
    var pickable = on && !!(view && view.tabOnsets) && !!FF;
    if (fingerAt && !tabPickOn()) hideFingerPop(false);
    var pick = el('[data-fb-tab-pick]');
    if (pick) { pick.hidden = !pickable; pick.setAttribute('aria-pressed', String(pickable && !!opts.tabPick)); }
    var bar = el('[data-fb-tab-pick-bar]'), pins = tabPins(), info = view && view.tabPinInfo;
    if (bar) {
      bar.hidden = !pickable || (!opts.tabPick && !pins.length);
      el('[data-fb-pin-clear]').hidden = !pins.length;
      el('[data-fb-pin-clear]').textContent = 'Clear ' + pins.length + ' pick' + (pins.length === 1 ? '' : 's');
      el('[data-fb-pin-undo]').hidden = !pinUndo.some(function (u) { return u.tune === opts.tune; });
      var stale = info ? info.stale.length : 0, summary = el('[data-fb-tab-pick-summary]');
      summary.textContent = !pins.length ? (opts.tabPick ? 'Click a beat in the tab (or Tab to it and press Enter) to choose how it is fingered.' : '') :
        (pins.length - stale) + ' pinned fingering' + (pins.length - stale === 1 ? '' : 's') + ' (◆ above the tab)' +
        (stale ? '. ' + stale + ' pick' + (stale === 1 ? ' is' : 's are') + ' for other notes (another melody, rhythm or tab style) and wait until those notes come back.' : '.');
    }
    syncTabRow();
    var tabHint = el('[data-fb-tab-toolbar-hint]');
    if (tabHint) tabHint.textContent = !on ? 'Show tab, then choose where to play it.' :
      opts.tabPick && pickable ? 'Roman numerals under the tab mark each move to a new hand position.' :
      authoredTab && cur === 'auto' ? 'Original string and fret choices.' :
      typeof cur === 'number' ? 'Same notes, near this fret. Follows the key when you transpose.' : 'Same notes, different frets when possible.';
  }
  // ◀ ▶ beside Play near: the next hand position down or up the neck that fits this tune and actually
  // changes the tab (neighbouring frets often give the same fingering, which would look like a dead button).
  function stepTabPosition(dir) {
    if (!view || !view.tabPositions || !view.tabOnsets) return;
    var FT = window.FakeBookTab, list = view.tabPositions.filter(function (p) { return p.fit >= 0.6; }).map(function (p) { return p.fret; });
    var cur = tabPosition(view.concertKey);
    var sig = function (position) {
      return FT.plan(view.tabOnsets, { tuning: view.tabTuning, maxFret: 22, position: position }).events.map(function (e) { return FT.key(e.f); }).join('|');
    };
    var now = sig(cur === 'reroute' ? 'auto' : cur);
    if (typeof cur !== 'number') {
      // From Auto: start from where the tab's hand mostly is now.
      var hands = (view.tab || []).map(function (e) { return FT.hand(e.f); }).filter(function (h) { return h > 0; }).sort(function (a, b) { return a - b; });
      cur = hands.length ? hands[hands.length >> 1] : 0;
    }
    var ahead = dir > 0 ? list.filter(function (f) { return f > cur; }) : list.filter(function (f) { return f < cur; }).reverse();
    for (var i = 0; i < ahead.length; i++) if (sig(ahead[i]) !== now) { setTabPosition(ahead[i]); return; }
    el('[data-fb-live]').textContent = dir > 0 ? 'Already as high on the neck as this tune fits.' : 'Already as low on the neck as it goes.';
    tabStatus(el('[data-fb-live]').textContent);
  }
  function setTabPosition(v) {
    opts.tabPos = String(v);
    opts.tabPosKey = /^\d+$/.test(opts.tabPos) && view ? keyPc(view.concertKey) : null;
    refresh();
    var tp = el('[data-fb-tab-pos]'), o = tp && tp.selectedOptions[0];
    if (o) el('[data-fb-live]').textContent = 'Tab: ' + o.textContent + '.';
  }

  function refresh() {
    root.querySelectorAll('[data-fb-theory]').forEach(function (input) {
      var value = opts[input.getAttribute('data-fb-theory')];
      if (input.type === 'checkbox') input.checked = !!value; else input.value = value;
    });
    computeView();
    syncChordEditor();
    syncTabTools();
    feedMelodyView();
    renderSheet();
    renderChanges();
    showChord(false);
    tips();
    el('[data-fb-keyline]').textContent = 'Written in ' + keyLabel(view.writtenKey) + ' · ' + tune.meter.join('/') +
      (tune.pickup ? ' · ' + tune.pickup + '-beat pickup' : '') + ' · ' + tune.bars + ' bars' +
      (tune.chordsOnly ? ' · chords only' : (opts.melody !== 'original' || opts.rhythm !== 'written' ? ' · variation: ' + [opts.melody !== 'original' ? MELODY[opts.melody].label : '', opts.rhythm !== 'written' ? RHYTHM[opts.rhythm].label : ''].filter(Boolean).join(' + ') : ''));
    save();
  }
  function respin() { if (P) { stop(); play(); } }

  // ---- melody viewer (fake-book-melody.js): where to play the tune on piano or guitar
  var melodyView = window.FakeBookMelody ? window.FakeBookMelody.create(el('[data-fb-melody-view]')) : null;
  function feedMelodyView() {
    if (!melodyView) return;
    var M = tune.M, v1 = hasLyrics() ? tune.lyrics.verses[0].bySrc : null;
    melodyView.setMelody(tune.chordsOnly ? [] : view.concert.map(function (e) {
      var bar = e.start < 0 ? 0 : Math.floor(e.start / M + EPS) + 1;
      if (!e.p) return { start: e.start, dur: e.dur, bar: bar, rest: true };
      var syl = v1 && v1[e.src];
      var lyr = syl ? (syl.extend ? '—' : syl.text + (syl.hyphen ? '-' : '')) : '';
      return { start: e.start, dur: e.dur, bar: bar, midi: e.p.midi, dia: e.p.dia, name: noteName(e.p), lyric: lyr };
    }));
  }

  // ---- chord engine & visualizers (Piano & Guitar)
  var currentVoicingNotes = [];
  var currentGuitarFrets = [];

  var pianoPatternId = 0;
  function pianoPitchPalette() {
    var prefix = 'fb-piano-pitch-' + (++pianoPatternId) + '-';
    var defs = '<defs>' + NAME_COLORS.map(function (color, i) {
      return '<pattern id="' + prefix + i + '" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="' + color + '"/><path d="M-2 2L2-2M0 8L8 0M6 10L10 6" stroke="#ffffff" stroke-opacity=".6" stroke-width="2"/></pattern>';
    }).join('') + '</defs>';
    return { prefix: prefix, defs: defs, style: function (m, spelled) {
      var pitch = spelled || respell(m);
      return ' style="fill:' + (pitch.a ? 'url(#' + prefix + pitch.l + ')' : NAME_COLORS[pitch.l]) + '"';
    } };
  }

  function drawPianoVisualizer(notes, meta) {
    var kbs = root.querySelectorAll('[data-fb-keys]');
    if (!kbs.length) return;
    meta = meta || {};
    var palette = pianoPitchPalette();
    var lo = 48, hi = 84, whites = [], blacks = [], wW = 20, x = 0;
    for (var m = lo; m < hi; m++) {
      var pc = mod(m, 12);
      var isB = [1, 3, 6, 8, 10].indexOf(pc) >= 0;
      var on = notes.indexOf(m) >= 0;
      var info = meta[m] || (on ? { label: noteName(respell(m)), role: pc === meta.rootPC ? 'root' : 'other' } : null);
      var roleCls = info ? (info.role === 'root' ? ' on-root' : info.role === 'third' ? ' on-third' : info.role === 'fifth' ? ' on-fifth' : info.role === 'seventh' ? ' on-seventh' : ' on') : '';

      if (!isB) {
        var keyHtml = '<rect x="' + x + '" y="0" width="' + wW + '" height="100" rx="3" class="fb-wk' + roleCls + '"' + (info ? palette.style(m, info.pitch) : '') + ' data-midi="' + m + '"/>';
        if (info) {
          keyHtml += '<text x="' + (x + wW / 2) + '" y="76" class="fb-key-lbl" data-contrast-guard-skip>' + MN.escape(info.label) + '</text>';
          if (info.finger) keyHtml += '<text x="' + (x + wW / 2) + '" y="92" class="fb-key-finger">' + info.finger + '</text>';
        } else if (pc === 0) {
          keyHtml += '<text x="' + (x + wW / 2) + '" y="92" class="fb-kc">C' + (m / 12 - 1) + '</text>';
        }
        whites.push(keyHtml);
        x += wW;
      } else {
        var bHtml = '<rect x="' + (x - 6.5) + '" y="0" width="13" height="62" rx="2" class="fb-bk' + roleCls + '"' + (info ? palette.style(m, info.pitch) : '') + ' data-midi="' + m + '"/>';
        if (info) {
          bHtml += '<text x="' + x + '" y="52" class="fb-key-lbl" data-contrast-guard-skip font-size="7.5">' + MN.escape(info.label) + '</text>';
        }
        blacks.push(bHtml);
      }
    }
    var svgContent = '<svg viewBox="0 0 ' + x + ' 102" role="img" aria-label="Piano keyboard display; striped keys are accidentals">' + palette.defs + whites.join('') + blacks.join('') + '</svg>';
    kbs.forEach(function (kb, index) {
      kb.innerHTML = svgContent.split(palette.prefix).join(palette.prefix + index + '-');
      kb.querySelectorAll('[data-midi]').forEach(function (k) {
        k.addEventListener('click', function () {
          var mid = Number(k.getAttribute('data-midi'));
          if (window.PianoAudio) window.PianoAudio.tone(PT ? PT.noteFreq(mid - 60) : 440 * Math.pow(2, (mid - 69) / 12));
        });
      });
    });
  }

  function drawGuitarVisualizer(frets, fingers, degrees, rootPC, scaleMap) {
    var gtrs = root.querySelectorAll('[data-fb-fretboard]');
    if (!gtrs.length) return;
    frets = frets || [null, null, null, null, null, null];
    var nutX = 64, fretCount = 12, fretW = 54;
    var totalW = nutX + fretCount * fretW + 20;
    var totalH = 155;
    var strYs = [130, 109, 88, 67, 46, 25]; // Low E (idx 0) to High e (idx 5)
    var strLabels = ['E', 'A', 'D', 'G', 'B', 'e'];
    var strThickness = [3.2, 2.7, 2.2, 1.8, 1.5, 1.2];
    var out = [];

    // Fretboard body
    out.push('<rect class="fb-gtr-bg" x="' + (nutX - 4) + '" y="10" width="' + (fretCount * fretW + 12) + '" height="135" rx="8" fill="#2c1d11"/>');

    // Inlay dots
    [3, 5, 7, 9].forEach(function (f) {
      var dx = nutX + (f - 0.5) * fretW;
      out.push('<circle class="fb-gtr-dot-inlay" cx="' + dx.toFixed(1) + '" cy="77" r="4.5" fill="#f1e0c6" opacity="0.8"/>');
    });
    var d12 = nutX + (12 - 0.5) * fretW;
    out.push('<circle class="fb-gtr-dot-inlay" cx="' + d12.toFixed(1) + '" cy="54" r="4" fill="#f1e0c6" opacity="0.8"/>');
    out.push('<circle class="fb-gtr-dot-inlay" cx="' + d12.toFixed(1) + '" cy="100" r="4" fill="#f1e0c6" opacity="0.8"/>');

    // Fret wires
    for (var f = 1; f <= fretCount; f++) {
      var fx = nutX + f * fretW;
      out.push('<line class="fb-gtr-fretwire" x1="' + fx + '" y1="12" x2="' + fx + '" y2="142" stroke="#c0c6ce" stroke-width="2"/>');
      out.push('<text x="' + (fx - fretW / 2).toFixed(1) + '" y="8" font-size="9" font-family="JetBrains Mono, monospace" fill="#8a7c66" text-anchor="middle">' + f + '</text>');
    }

    // Nut
    out.push('<line class="fb-gtr-nut" x1="' + nutX + '" y1="10" x2="' + nutX + '" y2="144" stroke="#f4ead5" stroke-width="6"/>');

    // Strings
    strYs.forEach(function (sy, sIdx) {
      out.push('<line class="fb-gtr-string" x1="' + nutX + '" y1="' + sy + '" x2="' + (nutX + fretCount * fretW + 4) + '" y2="' + sy + '" stroke="#d4a757" stroke-width="' + strThickness[sIdx] + '"/>');
      out.push('<text class="fb-gtr-str-tag" x="18" y="' + sy + '">' + strLabels[sIdx] + '</text>');
    });

    if (scaleMap) {
      scaleMap.forEach(function (sn) {
        var sy = strYs[sn.string];
        var sx = nutX + (sn.fret - 0.5) * fretW;
        var isR = sn.isRoot;
        var rCls = isR ? ' is-root' : (sn.degree === '3' || sn.degree === '♭3' ? ' is-third' : (sn.degree === '5' ? ' is-fifth' : (sn.degree === '7' || sn.degree === '♭7' ? ' is-seventh' : '')));
        out.push('<circle class="fb-gtr-note-dot' + rCls + '" cx="' + sx.toFixed(1) + '" cy="' + sy + '" r="9.5" data-s="' + sn.string + '" data-f="' + sn.fret + '"/>');
        out.push('<text class="fb-gtr-lbl" x="' + sx.toFixed(1) + '" y="' + sy + '">' + MN.escape(sn.degree) + '</text>');
      });
    } else {
      frets.forEach(function (fVal, sIdx) {
        var sy = strYs[sIdx];
        var openX = 38;
        if (fVal === 0) {
          var deg = degrees && degrees[sIdx];
          out.push('<circle class="fb-gtr-open-marker" cx="' + openX + '" cy="' + sy + '" r="8" data-s="' + sIdx + '" data-f="0"/>');
          out.push('<text class="fb-gtr-lbl" x="' + openX + '" y="' + sy + '" fill="#0284c7" font-size="8.5">' + (deg ? deg.label : strLabels[sIdx]) + '</text>');
        } else if (fVal === 'x' || fVal === null || fVal === undefined) {
          out.push('<line class="fb-gtr-mute-marker" x1="' + (openX - 4.5) + '" y1="' + (sy - 4.5) + '" x2="' + (openX + 4.5) + '" y2="' + (sy + 4.5) + '"/>');
          out.push('<line class="fb-gtr-mute-marker" x1="' + (openX - 4.5) + '" y1="' + (sy + 4.5) + '" x2="' + (openX + 4.5) + '" y2="' + (sy - 4.5) + '"/>');
        } else if (typeof fVal === 'number' && fVal > 0 && fVal <= fretCount) {
          var nx = nutX + (fVal - 0.5) * fretW;
          var deg = degrees && degrees[sIdx];
          var isR = deg && deg.isRoot;
          var roleCls = isR ? ' is-root' : (deg && (deg.label === '3' || deg.label === '♭3') ? ' is-third' : (deg && deg.label === '5' ? ' is-fifth' : (deg && (deg.label === '7' || deg.label === '♭7') ? ' is-seventh' : '')));
          var fNum = fingers && fingers[sIdx];

          out.push('<circle class="fb-gtr-note-dot' + roleCls + '" cx="' + nx.toFixed(1) + '" cy="' + sy + '" r="10" data-s="' + sIdx + '" data-f="' + fVal + '"/>');
          out.push('<text class="fb-gtr-lbl" x="' + nx.toFixed(1) + '" y="' + sy + '">' + (deg ? deg.label : fVal) + '</text>');
          if (fNum && typeof fNum === 'number') {
            out.push('<text class="fb-gtr-finger" x="' + (nx + 7).toFixed(1) + '" y="' + (sy - 7) + '">' + fNum + '</text>');
          }
        }
      });
    }

    // The fretboard owns an explicit high-contrast palette; keep the global theme guard from
    // replacing its dark labels with theme text colors that clash with the marker fills.
    var svgContent = '<svg viewBox="0 0 ' + totalW + ' ' + totalH + '" role="img" aria-label="Guitar fretboard display" data-contrast-guard-skip>' + out.join('') + '</svg>';
    gtrs.forEach(function (gtr) {
      gtr.innerHTML = svgContent;
      gtr.querySelectorAll('[data-s]').forEach(function (dot) {
        dot.addEventListener('click', function () {
          var s = Number(dot.getAttribute('data-s')), f = Number(dot.getAttribute('data-f'));
          if (window.GuitarAudio && GT) window.GuitarAudio.pluck(GT.noteFreq(s, f));
        });
      });
    });
  }

  function getGuitarTriad(rootPC, quality, targetStrings, targetInv) {
    if (!TA) return null;
    var all = [];
    [0, 2, 4, 6, 8, 10].forEach(function (f) {
      var cands = TA.candidates({ root: rootPC, quality: quality }, 'guitar', { rootOnly: false, fret: f });
      (cands || []).forEach(function (c) {
        var sKey = c.notes.map(function (n) { return 6 - n.s; }).sort().join('');
        all.push({ cand: c, sKey: sKey, inv: c.inversion });
      });
    });
    var match = all.find(function (item) {
      return (targetStrings ? item.sKey === targetStrings : true) && item.inv === targetInv;
    });
    if (!match && targetStrings) match = all.find(function (item) { return item.sKey === targetStrings; });
    if (!match) match = all.find(function (item) { return item.inv === targetInv; });
    if (!match) match = all[0];
    return match ? match.cand : null;
  }

  // ---- bar pop-up: every chord in a clicked measure, as piano or guitar shapes
  var barPopBar = null;
  function chordTypeOf(c) {
    return (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (c.q || ''); })) || { suffix: c.q || '', name: 'Chord', intervals: Q[c.q] ? Q[c.q].iv : [0, 4, 7] };
  }
  function roleOf(iv) {
    return iv === 0 ? 'root' : (iv === 3 || iv === 4) ? 'third' : (iv === 6 || iv === 7 || iv === 8) ? 'fifth' : (iv === 9 || iv === 10 || iv === 11) ? 'seventh' : 'other';
  }
  // The keys under a chord, cut to the notes it uses (plus a white key either side, and at least eight white keys)
  // so the keyboard is as narrow as it can be and every key can be drawn large enough to read.
  function miniPiano(notes, rootPC, chord) {
    var spelled = function (m) { return chord ? chordPitch(chord, m) : respell(m); };
    var palette = pianoPitchPalette();
    var isBlack = function (m) { return [1, 3, 6, 8, 10].indexOf(mod(m, 12)) >= 0; };
    var lo = Math.min.apply(null, notes), hi = Math.max.apply(null, notes), nWhite = 0, grow = 0;
    while (isBlack(lo)) lo--;
    while (isBlack(hi)) hi++;
    do { lo--; } while (isBlack(lo));
    do { hi++; } while (isBlack(hi));
    for (var c = lo; c <= hi; c++) if (!isBlack(c)) nWhite++;
    while (nWhite < 8) {
      if (grow++ % 2) { do { lo--; } while (isBlack(lo)); } else { do { hi++; } while (isBlack(hi)); }
      nWhite++;
    }
    hi++;                                    // the loop below runs up to, not including, hi
    var wW = 16, x = 0, whites = [], blacks = [];
    for (var m = lo; m < hi; m++) {
      var pc = mod(m, 12), isB = [1, 3, 6, 8, 10].indexOf(pc) >= 0, on = notes.indexOf(m) >= 0;
      var cls = on ? ' on-' + roleOf(mod(m - rootPC, 12)) : '';
      if (cls === ' on-other') cls = ' on';
      var lbl = on ? '<text x="' + (isB ? x : x + wW / 2) + '" y="' + (isB ? 40 : 60) + '" class="fb-key-lbl" font-size="' + (isB ? 7 : 9) + '" data-contrast-guard-skip>' + MN.escape(noteName(spelled(m))) + '</text>' : '';
      if (!isB) { whites.push('<rect x="' + x + '" y="0" width="' + wW + '" height="70" rx="2" class="fb-wk' + cls + '"' + (on ? palette.style(m, spelled(m)) : '') + '/>' + lbl); x += wW; }
      else blacks.push('<rect x="' + (x - 5) + '" y="0" width="10" height="44" rx="1.5" class="fb-bk' + cls + '"' + (on ? palette.style(m, spelled(m)) : '') + '/>' + lbl);
    }
    return '<svg class="fb-mini-keys" viewBox="0 0 ' + x + ' 72" role="img" aria-label="Piano keys: ' +
      notes.map(function (m) { return noteName(spelled(m)); }).join(' ') + '; striped keys are accidentals">' + palette.defs + whites.join('') + blacks.join('') + '</svg>';
  }
  function diagramPianoNotes(c, ci) {
    if (pianoShapeIndex(c)) return view.voicings[ci] || rootPosition(c);
    if (opts.engineMode !== 'triads') return view.voicings[ci] || rootPosition(c);
    var pc = mod(NAT[c.root.l] + c.root.a, 12);
    var ivs = violinTones(c, chordTypeOf(c), 'triads').intervals;
    return rotate(ivs.map(function (iv) { return 60 + pc + iv; }), Number(opts.triadInv) || 0);
  }
  // The grip shown for chord ci: what the imported tab plays there when "Match the tab" is on, else the planned grip.
  function gripFor(ci) {
    var c = view && view.concertChords[ci], picked = c && opts.engineMode !== 'triads' ? pickedFrets(c) : null;
    if (picked) return { frets: picked, notes: window.FakeBookGuitarVoice ? window.FakeBookGuitarVoice.pitches(picked) : [], source: 'pick' };
    if (melodyTopOn()) return (view.guitarGrips && view.guitarGrips[ci]) || null;
    return (opts.guitarVoice === 'tab' && view.tabGrips && view.tabGrips[ci]) || (view.guitarGrips && view.guitarGrips[ci]) || null;
  }
  function melodyGripDetail(ci) {
    var g = view.guitarGrips && view.guitarGrips[ci], m = melodyUnder(view.concertChords[ci]);
    if (!g || m == null) return 'Chord melody: no melody note under this chord, so this is a smooth grip.';
    if (g.melodyMissed) return 'No playable grip puts ' + noteName(respell(m)) + ' on top of this chord. Try another chord below.';
    return 'Chord melody: ' + noteName(respell(m)) + ' is the top note' + (g.shift ? ' (an octave ' + (g.shift < 0 ? 'down' : 'up') + ')' : '') + '. ‹ › picks a grip of your own for this chord everywhere.';
  }
  function melodyTopOn() { return !!(opts.guitarMelodyTop && opts.posInst === 'guitar'); }
  // Grips come from the planner (any voice-leading style, or chord melody) rather than one chosen form.
  function guitarAuto() { return melodyTopOn() || !!(opts.guitarVoice && opts.guitarVoice !== 'manual'); }
  // The melody note a chord's grip should carry on top: the one sounding as the chord starts, else its first one.
  function melodyUnder(c) {
    var end = c.start + c.dur, at = null, first = null;
    (view.concert || []).forEach(function (e) {
      if (!e.p || e.p.midi == null) return;
      if (e.start <= c.start + EPS && e.start + e.dur > c.start + EPS) at = e.p.midi;
      else if (first == null && e.start > c.start && e.start < end - EPS) first = e.p.midi;
    });
    return at != null ? at : first;
  }
  var OPEN_MIDI = [40, 45, 50, 55, 59, 64];
  function bassPCOf(c) { return c && c.bass ? mod(NAT[c.bass.l] + c.bass.a, 12) : null; }
  // Grips on the upper strings float with no fundamental. Put the chord's bass (its root, or the slash
  // bass) on the low E or A string when it sits inside the hand's reach. `always` also adds it under
  // a grip whose bass is already right but starts on the D string or higher (triads).
  function withLowBass(frets, rootPC, bassPC, always) {
    if (opts.lowBass === false) return frets;
    var low = -1, target = bassPC != null ? bassPC : rootPC;
    for (var i = 0; i < 6 && low < 0; i++) if (typeof frets[i] === 'number') low = i;
    if (low < 1) return frets;
    if (mod(OPEN_MIDI[low] + frets[low], 12) === target && !(always && low >= 2)) return frets;
    var fretted = frets.filter(function (f) { return typeof f === 'number' && f > 0; }), best = null;
    [0, 1].forEach(function (s) {
      if (s >= low) return;
      var f0 = mod(target - OPEN_MIDI[s], 12);
      [f0, f0 + 12].forEach(function (f) {
        if (f > 17) return;
        var all = f > 0 ? fretted.concat([f]) : fretted;
        var span = all.length ? Math.max.apply(null, all) - Math.min.apply(null, all) : 0;
        if (span <= 4 && (!best || span < best.span)) best = { s: s, f: f, span: span };
      });
    });
    if (!best) return frets;
    var out = frets.slice();
    out[best.s] = best.f;
    return out;
  }
  // A triad match plus its bass note, as {s, f, midi} notes low string first.
  function triadNotes(match, rootPC, c) {
    var frets = [null, null, null, null, null, null];
    match.notes.forEach(function (n) { frets[n.s] = n.f; });
    var withBass = withLowBass(frets, rootPC, bassPCOf(c), true), notes = match.notes.slice();
    withBass.forEach(function (f, s) { if (f !== frets[s]) notes.unshift({ s: s, f: f, midi: OPEN_MIDI[s] + f }); });
    return notes;
  }
  function guitarShapeFor(rootPC, cType, ci, ignorePick) {
    var c = view && view.concertChords ? view.concertChords[ci == null ? chordSel : ci] : null;
    if (opts.engineMode === 'triads') {
      var quality = triadQuality(cType.intervals);
      var match = getGuitarTriad(rootPC, quality, opts.triadSet || '123', Number(opts.triadInv) || 0);
      if (!match) return null;
      var frets = [null, null, null, null, null, null];
      match.notes.forEach(function (note) { frets[note.s] = note.f; });
      return { frets: withLowBass(frets, rootPC, bassPCOf(c), true) };
    }

    // A shape picked in "Pick your shapes" beats every automatic choice.
    var picked = c && !ignorePick ? pickedFrets(c) : null;
    if (picked) return { frets: picked, formName: 'your pick', picked: true };
    if (guitarAuto() && view && view.guitarGrips) {
      var grip = gripFor(ci == null ? chordSel : ci);
      if (!grip) return null;
      // A grip lifted from the imported tab is what the tab plays; leave it alone.
      return { frets: grip.source === 'tab' ? grip.frets : withLowBass(grip.frets, rootPC, bassPCOf(c), false), formName: opts.guitarVoice };
    }
    if (!GT) return null;
    var forms = GT.availableForms(rootPC, cType);
    if ((!opts.guitarForm || opts.guitarForm === 'open' || forms.indexOf(opts.guitarForm) < 0) && SO) {
      var key = [rootPC, cType.suffix, bassPCOf(c)].join('|');
      var ordered = shapeOptCache[key] || (shapeOptCache[key] = SO.options(GT, {
        rootPC: rootPC, type: cType, bassPC: bassPCOf(c)
      }));
      if (ordered.length) return { frets: ordered[0].frets, formName: ordered[0].family ? ordered[0].family + ' family' : 'first voicing' };
    }
    var form = forms.indexOf(opts.guitarForm) >= 0 ? opts.guitarForm : forms[0];
    var shape = GT.getChordShape(rootPC, cType, 0, form);
    shape.formName = form;
    shape.frets = withLowBass(shape.frets, rootPC, bassPCOf(c), false);
    return shape;
  }
  function syncQuickChordControls() {
    var select = el('[data-fb-quick-guitar-form]');
    if (!select || !view) return;
    select.closest('label').hidden = opts.posInst !== 'guitar';
    el('[data-fb-tools-guitar-voice]').value = opts.guitarVoice || 'manual';
    var c = view.concertChords[chordSel];
    var automatic = guitarAuto();
    var forms = c && GT ? GT.availableForms(mod(NAT[c.root.l] + c.root.a, 12), chordTypeOf(c)) : [];
    select.innerHTML = '<option value="open">Familiar start</option>' + forms.map(function (form) { return '<option value="' + form + '">' + MN.escape(form.toUpperCase() + ' form') + '</option>'; }).join('');
    select.value = forms.indexOf(opts.guitarForm) >= 0 ? opts.guitarForm : 'open';
    select.disabled = !!automatic;
    select.title = automatic ? 'Choose manual voice leading to select a grip.' : 'Preferred grip; unavailable forms use a supported grip for each chord.';
  }
  // ---- Pick your shapes (Chords tab, guitar): scroll through every shape of each chord in the tune and
  // keep the one that suits your version. Picks are saved per tune, by chord name, and win over the
  // automatic grips on the sheet, in the bar pop-up, in the big fretboard and when the chord is played.
  var SO = window.FakeBookShapeOptions;
  var shapeOptCache = {};
  function tuneChoices(field) {
    if (!opts[field] || typeof opts[field] !== 'object') opts[field] = {};
    return opts[field][tune.id] || (opts[field][tune.id] = {});
  }
  function pianoShapeIndex(c) {
    var all = opts.pianoShapes && opts.pianoShapes[tune.id];
    return all ? Number(all[chordName(c)]) || 0 : 0;
  }
  function applyPianoShapes() {
    if (!view || !tune) return;
    view.concertChords.forEach(function (c, ci) {
      var index = pianoShapeIndex(c);
      if (index > 0) view.voicings[ci] = voiceChords([c], ['root', 'inv1', 'inv2', 'inv3'][index] || 'root')[0];
    });
  }
  function saxShapeIndex(midi) {
    var all = opts.saxShapes && opts.saxShapes[tune.id];
    return all ? Number(all[String(midi)]) || 0 : 0;
  }
  function pickedFrets(c) {
    var all = opts.chordShapes, mine = all && tune && all[tune.id];
    return mine && SO ? SO.fromId(mine[chordName(c)]) : null;
  }
  function setPick(c, id) {
    if (!opts.chordShapes || typeof opts.chordShapes !== 'object') opts.chordShapes = {};
    var mine = opts.chordShapes[tune.id] || (opts.chordShapes[tune.id] = {});
    if (id) mine[chordName(c)] = id; else delete mine[chordName(c)];
    if (!Object.keys(mine).length) delete opts.chordShapes[tune.id];
  }
  function shapeListFor(c, ci) {
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12), cType = chordTypeOf(c), bassPC = bassPCOf(c);
    var ck = [rootPC, cType.suffix, bassPC].join('|');
    var base = shapeOptCache[ck] || (shapeOptCache[ck] = SO.options(GT, { rootPC: rootPC, type: cType, bassPC: bassPC }));
    var list = base.slice();
    // What the sheet would show with no pick, and what is picked now, always belong in the list.
    var auto = guitarShapeFor(rootPC, cType, ci, true), pick = pickedFrets(c);
    list = SO.withExtras(list, { rootPC: rootPC, type: cType }, [auto, pick]);
    return { list: list, rootPC: rootPC, cType: cType, autoId: auto && auto.frets ? SO.toId(auto.frets) : null, pickId: pick ? SO.toId(pick) : null };
  }
  function uniqueChords() {
    var seen = {}, out = [];
    (view.concertChords || []).forEach(function (c, ci) {
      var key = chordName(c);
      if (seen[key]) { seen[key].count++; return; }
      out.push(seen[key] = { key: key, c: c, ci: ci, count: 1 });
    });
    return out;
  }
  function shapeCardHTML(u) {
    var info = shapeListFor(u.c, u.ci), n = info.list.length;
    var at = info.pickId ? Math.max(0, info.list.findIndex(function (x) { return x.id === info.pickId; })) : 0;
    var cur = info.list[at], chord = { rootPC: info.rootPC, type: info.cType };
    var label = u.key + ', shape ' + (at + 1) + ' of ' + n + ': frets low to high ' + SO.describe(cur.frets);
    var tag = [cur.tag, cur.where].filter(Boolean).join(' · ');
    var picked = !!info.pickId;
    return '<div class="fb-sp-card' + (picked ? ' is-picked' : '') + (u.ci === chordSel ? ' is-sel' : '') + '" data-sp-card="' + MN.escape(u.key) + '" data-sp-ci="' + u.ci + '" data-night-keep>' +
      '<button type="button" class="fb-sp-name" data-sp-select title="Show ' + MN.escape(u.key) + ' above and on the sheet">' + MN.escape(u.key) + '<small>' + u.count + '×</small></button>' +
      '<button type="button" class="fb-sp-dia" data-sp-hear aria-label="Hear ' + MN.escape(label) + '">' + SO.diagram(GT, cur.frets, chord, label) + '</button>' +
      '<div class="fb-sp-nav"><button type="button" data-sp-step="-1" aria-label="Previous shape for ' + MN.escape(u.key) + '"' + (n < 2 ? ' disabled' : '') + '>‹</button>' +
      '<span class="fb-sp-count" aria-live="polite">' + (at + 1) + ' of ' + n + '</span>' +
      '<button type="button" data-sp-step="1" aria-label="Next shape for ' + MN.escape(u.key) + '"' + (n < 2 ? ' disabled' : '') + '>›</button></div>' +
      '<div class="fb-sp-tag">' + MN.escape(tag || ' ') + '</div>' +
      '<div class="fb-sp-state">' + (picked ? '<span class="fb-sp-pill">✓ your pick</span><button type="button" class="fb-sp-reset" data-sp-reset aria-label="Go back to the suggested shape for ' + MN.escape(u.key) + '">reset</button>' : '<span class="fb-sp-auto">' + (info.autoId === cur.id ? 'suggested' : 'automatic grip plays until picked') + '</span>') + '</div></div>';
  }
  var pickerSig = '';
  function syncShapePicker(force) {
    var box = el('[data-fb-shape-picker]');
    if (!box) return;
    var show = !!(SO && GT && view && view.concertChords.length && opts.engineInst === 'guitar' && (opts.engineMode || 'voicings') === 'voicings');
    box.hidden = !show;
    if (!show || !box.open) return;
    var grid = el('[data-fb-shape-grid]');
    var chords = uniqueChords();
    var picks = (opts.chordShapes && tune && opts.chordShapes[tune.id]) || {};
    var sig = [tune.id, opts.key, opts.instr, opts.guitarVoice, opts.guitarForm, opts.lowBass, chords.map(function (u) { return u.key + '*' + u.count; }).join(','), JSON.stringify(picks)].join('|');
    if (force || sig !== pickerSig) {
      pickerSig = sig;
      grid.innerHTML = chords.map(shapeCardHTML).join('');
      var reset = el('[data-fb-shapes-reset]');
      if (reset) reset.hidden = !Object.keys(picks).length;
      var count = el('[data-fb-shape-count]');
      if (count) count.textContent = chords.length + ' chord' + (chords.length === 1 ? '' : 's') + ' · ' + Object.keys(picks).length + ' picked';
    }
    var selKey = view.concertChords[chordSel] ? chordName(view.concertChords[chordSel]) : '';
    grid.querySelectorAll('[data-sp-card]').forEach(function (card) { card.classList.toggle('is-sel', card.getAttribute('data-sp-card') === selKey); });
  }
  function strumShape(frets) {
    if (!window.GuitarAudio || !GT) return;
    var freqs = frets.map(function (f, st) { return typeof f === 'number' ? GT.noteFreq(st, f) : null; }).filter(Boolean);
    if (freqs.length) window.GuitarAudio.strum(freqs);
  }
  // After a pick, bring every view of the chord in line with it.
  function shapesChanged(keepFocus) {
    save();
    showChord(false);
    renderSheet();
    renderBarPop();
    if (keepFocus) {
      var again = el('[data-sp-card="' + keepFocus.key.replace(/["\\]/g, '\\$&') + '"] ' + keepFocus.sel);
      if (again) again.focus({ preventScroll: true });
    }
  }
  function onShapePickerClick(t) {
    var card = t.closest('[data-sp-card]');
    if (!card) return false;
    var key = card.getAttribute('data-sp-card'), u = uniqueChords().filter(function (x) { return x.key === key; })[0];
    if (!u) return true;
    var stepBtn = t.closest('[data-sp-step]');
    if (stepBtn) {
      var dir = Number(stepBtn.getAttribute('data-sp-step')), info = shapeListFor(u.c, u.ci), n = info.list.length;
      var at = info.pickId ? Math.max(0, info.list.findIndex(function (x) { return x.id === info.pickId; })) : 0;
      var next = info.list[(at + dir + n) % n];
      setPick(u.c, next.id);
      chordSel = u.ci;
      strumShape(next.frets);
      shapesChanged({ key: key, sel: '[data-sp-step="' + dir + '"]' });
    } else if (t.closest('[data-sp-reset]')) {
      setPick(u.c, null);
      chordSel = u.ci;
      shapesChanged({ key: key, sel: '[data-sp-hear]' });
    } else if (t.closest('[data-sp-hear]')) {
      chordSel = u.ci;
      var shown = guitarShapeFor(mod(NAT[u.c.root.l] + u.c.root.a, 12), chordTypeOf(u.c), u.ci);
      if (shown) strumShape(shown.frets);
      showChord(false);
    } else if (t.closest('[data-sp-select]')) {
      chordSel = u.ci;
      showChord(true);
    }
    return true;
  }
  function resetShapePicks() {
    if (opts.chordShapes && tune) delete opts.chordShapes[tune.id];
    shapesChanged();
  }
  function guitarFormLabel(rootPC, c, ci) {
    var shape = guitarShapeFor(rootPC, chordTypeOf(c), ci);
    if (shape && shape.picked) return ' · your pick';
    return shape && shape.formName ? ' · ' + (opts.guitarVoice && opts.guitarVoice !== 'manual' ? el('[data-fb-guitar-voice] option:checked').textContent :
      (String(shape.formName).includes('family') || shape.formName === 'first voicing') ? shape.formName : String(shape.formName).toUpperCase() + ' form') : ' · no supported compact grip';
  }
  function miniGuitar(rootPC, cType, ci, given) {
    var shape = given || guitarShapeFor(rootPC, cType, ci);
    if (!shape) return '<span>No supported compact guitar grip.</span>';
    var frets = shape.frets, degs = GT.computeDegrees(rootPC, cType, frets);
    var played = frets.filter(function (f) { return typeof f === 'number' && f > 0; });
    var maxF = played.length ? Math.max.apply(null, played) : 0, minF = played.length ? Math.min.apply(null, played) : 1;
    var base = maxF <= 5 ? 1 : minF, rows = 5, sp = 18, top = 22, left = 18, w = left + sp * 5 + (base > 1 ? 30 : 14), h = top + rows * 18 + 20;
    var out = [];
    ['E', 'A', 'D', 'G', 'B', 'e'].forEach(function (n, st) { out.push('<text x="' + (left + st * sp) + '" y="' + (h - 5) + '" class="fb-mini-str">' + n + '</text>'); });
    for (var r = 0; r <= rows; r++) out.push('<line x1="' + left + '" x2="' + (left + sp * 5) + '" y1="' + (top + r * 18) + '" y2="' + (top + r * 18) + '" stroke="#8a7c66" stroke-width="' + (r === 0 && base === 1 ? 4 : 1) + '"/>');
    for (var st = 0; st < 6; st++) out.push('<line x1="' + (left + st * sp) + '" x2="' + (left + st * sp) + '" y1="' + top + '" y2="' + (top + rows * 18) + '" stroke="#3d352b" stroke-width="1"/>');
    if (base > 1) out.push('<text x="' + (left + sp * 5 + 4) + '" y="' + (top + 13) + '" class="fb-mini-fr">' + base + 'fr</text>');
    frets.forEach(function (f, i) {
      var sx = left + i * sp;
      if (f === 'x' || f === null || f === undefined) out.push('<text x="' + sx + '" y="' + (top - 7) + '" class="fb-mini-mute">×</text>');
      else if (f === 0) out.push('<circle cx="' + sx + '" cy="' + (top - 10) + '" r="4" fill="none" stroke="#0f5d63" stroke-width="1.5"/>');
      else {
        var cy = top + (f - base + 0.5) * 18, d = degs[i];
        var cls = d ? roleOf(d.iv) : 'other';
        out.push('<circle cx="' + sx + '" cy="' + cy + '" r="8" class="fb-gtr-note-dot' + (cls === 'other' ? '' : ' is-' + cls) + '"/>');
        if (d) out.push('<text x="' + sx + '" y="' + cy + '" class="fb-gtr-lbl" font-size="8.5">' + MN.escape(d.label) + '</text>');
      }
    });
    return '<svg class="fb-mini-gtr" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Guitar shape, low to high: ' +
      frets.map(function (f) { return f === 'x' || f == null ? 'x' : f; }).join(' ') + '">' + out.join('') + '</svg>';
  }
  function barChords(b) {
    var idx = [];
    view.concertChords.forEach(function (c, i) { if (c.bar === b) idx.push(i); });
    if (idx.length) return { idx: idx, held: false };
    var prev = -1;
    view.concertChords.forEach(function (c, i) { if (c.bar < b) prev = i; });
    return { idx: prev >= 0 ? [prev] : [], held: prev >= 0 };
  }
  // One row of diagrams under each bar, every one the same size, each starting at the x of its chord
  // symbol (so it sits on its beat). rowH/cap are in staff spaces (S); cap limits a diagram's height.
  // The Diagram size slider (60–200 %) scales them, and the finger-position boards, from Medium.
  // Older saves hold 'small' / 'medium' / 'large'.
  var OLD_SIZES = { small: 80, medium: 100, large: 125 };
  function diagramScale() {
    var v = OLD_SIZES[opts.shapeSize] || Number(opts.shapeSize) || 100;
    return Math.max(60, Math.min(200, v)) / 100;
  }
  var chordSymbolX = {};
  var bassPlacedAll = {}, lastS = 10;       // the bass staff's placed notes and the staff size, for the sax fingering row
  function shapeSize() { var k = diagramScale(); return { rowH: 15 * k, cap: 12 * k }; }
  function sizeMeasureDiagrams(S) {
    var rows = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-measure-row'));
    if (!rows.length) return;
    var cap = shapeSize().cap * S, LABEL = 2.6 * S, chordRows = [];
    // The scale a row's diagrams reach in `tiers` stacked lines: each line holds every tiers-th chord,
    // so a busy bar trades height it isn't using for width.
    var fit = function (row, tiers) {
      var cell = row._W / Math.ceil(row._n / tiers), tall = row._H / tiers - (row.classList.contains('is-sax') ? 1.7 * S : LABEL), s = Infinity;
      row._boxes.forEach(function (box) { s = Math.min(s, cell / box.width, tall / box.height, cap / box.height); });
      return s;
    };
    rows.forEach(function (row) {
      var shapes = row.querySelectorAll('.fb-measure-shape');
      row._W = Number(row.closest('.fb-measure-help').getAttribute('width'));
      row._H = (parseFloat(row.style.height) || 0) * S;
      row._n = shapes.length;
      row._boxes = [];
      row.querySelectorAll('svg').forEach(function (svg) {
        var box = svg.viewBox.baseVal;
        if (box.width > 0 && box.height > 0) row._boxes.push(box);
      });
      if (row.classList.contains('is-sax')) {
        // Sax fingerings: each bar sizes its own (a bar of sixteenths gets W / 16 each), so busy
        // bars don't shrink the quarter notes beside them. Notes can sit closer than that (phone
        // engraving packs sixteenths tight); the nudge below keeps every one in the bar anyway.
        row._tiers = 1;
        row._scale = fit(row, 1);
        return;
      }
      row._best = 1;
      row._scale = fit(row, 1);
      for (var t = 2; t <= Math.min(3, row._n); t++) {
        var st = fit(row, t);
        if (st > row._scale * 1.05) { row._scale = st; row._best = t; }
      }
      if (row._n) chordRows.push(row);
    });
    // One scale for the whole score, so a chord looks the same size on every line. A bar too crowded to
    // reach it even in tiers (under half the typical bar) keeps its own smaller scale instead of
    // shrinking every other diagram to match.
    var sorted = chordRows.map(function (row) { return row._scale; }).sort(function (a, b) { return a - b; });
    var floor = 0.5 * (sorted[Math.floor(sorted.length / 2)] || 0), common = Infinity;
    sorted.forEach(function (sc) { if (sc >= floor) common = Math.min(common, sc); });
    chordRows.forEach(function (row) {
      if (row._scale < common) { row._tiers = row._best; return; }
      row._scale = common;
      // The fewest lines that reach the common size: one line unless the bar is crowded.
      for (row._tiers = 1; row._tiers < row._best && fit(row, row._tiers) < common - 1e-9; row._tiers++);
    });
    rows.forEach(function (row) {
      var tiers = row._tiers, n = row._n, W = row._W, sax = row.classList.contains('is-sax');
      var d = W / Math.ceil(n / tiers), lineH = row._H / tiers;
      var shapes = Array.prototype.slice.call(row.querySelectorAll('.fb-measure-shape')), left = [];
      var centre = sax ? d / 2 : 0;
      if (!isFinite(d)) return;
      // Left to right, nudge a diagram right of the one before it on its line only when they would
      // overlap; then pull any overflow back from the right edge. Each line holds at most W / d, so it fits.
      shapes.forEach(function (sh, i) { left[i] = Math.max((Number(sh.getAttribute('data-x')) || 0) - centre, i >= tiers ? left[i - tiers] + d : 0); });
      var bound = [];
      for (var i = shapes.length - 1; i >= 0; i--) {
        var k = i % tiers;
        left[i] = Math.min(left[i], (bound[k] === undefined ? W : bound[k]) - d);
        bound[k] = left[i];
      }
      shapes.forEach(function (sh, i) {
        sh.style.left = left[i].toFixed(2) + 'px';
        sh.style.width = d.toFixed(2) + 'px';
        if (tiers > 1) {
          sh.style.top = ((i % tiers) * lineH).toFixed(2) + 'px';
          sh.style.height = lineH.toFixed(2) + 'px';
        }
        var svg = sh.querySelector('svg');
        if (!svg || !isFinite(row._scale) || row._scale <= 0) return;
        var box = svg.viewBox.baseVal;
        svg.style.setProperty('width', (box.width * row._scale).toFixed(3) + 'px', 'important');
        svg.style.setProperty('height', (box.height * row._scale).toFixed(3) + 'px', 'important');
        svg.setAttribute('preserveAspectRatio', 'xMinYMin meet');
      });
    });
  }

  // Sax fingering row: one fingering under each melody note that starts in the bar (not the tied
  // continuations), centred on its notehead. Fingered from the note as written on the page.
  // The notes to finger in a bar: the melody's, plus the bass part when it's written on the horn's staff
  // (kept out of the way of a melody note that falls in the same place).
  function saxCellsFor(b, melodyInfos) {
    if (!(opts.saxFingers && b.bassBar && view.bassHorn && opts.bassFor === 'horn' && opts.showBass !== false)) return melodyInfos;
    var extra = [];
    b.bassBar.pieces.forEach(function (pc) {
      (bassPlacedAll[pc.idx] || []).forEach(function (info) {
        if (info.pc !== pc) return;
        var clash = melodyInfos.some(function (m) { return m.pc.p && Math.abs(m.x - info.x) < 2.2 * lastS; });
        if (!clash) extra.push({ pc: pc, x: info.x, bass: true });
      });
    });
    return melodyInfos.concat(extra).sort(function (a, c) { return a.x - c.x; });
  }
  function saxRow(b, S, notes) {
    var cells = notes.filter(function (n) { return n.pc.p && !n.pc.tieFrom; }).map(function (n) {
      var midi = n.pc.p.midi, variant = saxShapeIndex(midi);
      var f = window.FakeBookSax.fingering(midi, variant), name = noteName(n.pc.p);
      var label = name + (f.shift > 0 ? ' 8va' : f.shift < 0 ? ' 8vb' : '');
      return '<div class="fb-measure-shape ' + (n.bass ? 'fb-sx fb-sxb' : 'fb-sx') + '" data-idx="' + n.pc.idx + '" data-fb-sax-midi="' + midi + '" data-x="' + (n.x - (b.x + S / 2)).toFixed(1) + '" role="button" tabindex="0" aria-describedby="fb-shape-hint" aria-keyshortcuts="ArrowLeft ArrowRight" aria-label="' + MN.escape(label + ', ' + f.name + ' fingering. Open alternatives.') + '"><strong title="' + MN.escape(label) + '">' + MN.escape(label) + '</strong>' + window.FakeBookSax.draw(midi, name, variant) + '</div>';
    });
    if (!cells.length) return '<p>' + (tune.chordsOnly ? 'This tune has chords only, no melody to finger.' : 'No new melody notes in this measure.') + '</p>';
    return '<div class="fb-measure-row is-sax" style="height:' + shapeSize().rowH + 'em">' + cells.join('') + '</div>';
  }
  function syncSaxKey() {
    var saxKey = el('[data-fb-sax-key]');
    saxKey.hidden = !opts.saxFingers;
    saxKey.textContent = '🎷 One fingering per melody note, for the note as written (every saxophone fingers a written note the same way). Filled = pressed. Top half, left hand: octave key (thumb) at the left, then 1 · bis · 2 · 3, palm keys at the right and the pinky table below. Bottom half, right hand: side keys at the left, then 1 · 2 · 3 and the pinky keys below. 8va / 8vb: the note is out of the sax’s range, so it’s fingered an octave higher / lower. Hover or focus a fingering, then use the arrows for alternatives.' +
      (opts.instr === 'eb' || opts.instr === 'bb' ? '' : ' The sheet isn’t written for a saxophone yet: under Write it for, choose E♭ instruments (alto, bari) or B♭ instruments (tenor, soprano) so the notes and fingerings match your horn.');
  }
  function shapesRowOn() { return !!(opts.measureShapes || (opts.saxFingers && window.FakeBookSax)); }

  function drawMeasureHelp(b, y, h, S, positions, notes) {
    var info = barChords(b.i);
    var html = [], chordPCs = [], preferred;
    info.idx.forEach(function (ci) {
      var c = view.concertChords[ci], pc = mod(NAT[c.root.l] + c.root.a, 12);
      if (preferred === undefined) preferred = pc;
      chordPCs = chordPCs.concat(Q[c.q].iv.map(function (iv) { return mod(pc + iv, 12); }));
      if (c.bass) chordPCs.push(mod(NAT[c.bass.l] + c.bass.a, 12));
      if (!opts.measureShapes || opts.saxFingers) return;
      var diagram = opts.posInst === 'piano' ? miniPiano(diagramPianoNotes(c, ci), pc, c) : opts.posInst === 'violin' ? (window.FakeBookViolin ? window.FakeBookViolin.mini(pc, window.FakeBookViolin.toneMap(Q[c.q].iv)) : null) : miniGuitar(pc, chordTypeOf(c), ci);
      var notes = opts.posInst === 'piano' ? diagramPianoNotes(c, ci) : [];
      if (opts.posInst === 'guitar') {
        var grip = guitarShapeFor(pc, chordTypeOf(c), ci);
        if (grip) notes = grip.frets.map(function (f, st) { return typeof f === 'number' ? [40,45,50,55,59,64][st] + f : null; }).filter(function (m) { return m !== null; }).sort(function (a,b) { return a-b; });
      }
      var sx = !info.held && chordSymbolX[ci] !== undefined ? chordSymbolX[ci] - (b.x + S / 2) : 0;
      var shapeLabel = chordName(c) + ', ' + opts.posInst + ' chord shape';
      if (opts.posInst === 'piano') shapeLabel += ', ' + ['suggested voicing', 'root position', '1st inversion', '2nd inversion', '3rd inversion'][pianoShapeIndex(c)];
      if (opts.posInst === 'guitar') {
        var shownGrip = guitarShapeFor(pc, chordTypeOf(c), ci);
        if (shownGrip) shapeLabel += ', frets low to high ' + SO.describe(shownGrip.frets);
      }
      var beat = 1 + (info.held ? 0 : c.start - b.start);
      var beatText = 'Beat ' + Number(beat.toFixed(3));
      var timing = info.held ? 'Held from bar ' + c.bar : beatText;
      if (opts.posInst === 'piano' && notes.length) timing += ' · low ' + noteName(chordPitch(c, notes[0]));
      if (opts.engineMode === 'triads' && Q[c.q].iv.length > 3) timing += ' · triad only';
      var heading = chordName(c) + (opts.instr !== 'concert' && opts.instr !== 'bass' ? ' (concert)' : '');
      html.push('<div class="fb-measure-shape fb-chord-shape" data-fb-shape-ci="' + ci + '" data-x="' + sx.toFixed(1) + '" role="button" tabindex="0" aria-describedby="fb-shape-hint" aria-keyshortcuts="ArrowLeft ArrowRight" aria-label="' + MN.escape('Change ' + (ci + 1) + ', bar ' + b.i + ', ' + timing + ', ' + shapeLabel + '. Open alternatives.') + '"><strong title="' + MN.escape('Change ' + (ci + 1) + ' · ' + heading + ' · ' + timing) + '"><span class="fb-change-number">' + (ci + 1) + '</span> ' + MN.escape(heading) + '</strong><span class="fb-shape-timing">' + MN.escape(timing) + '</span>' + (diagram || '<p>No supported shape for this chord.</p>') + '</div>');
    });
    if (opts.saxFingers && window.FakeBookSax) html = [saxRow(b, S, notes || [])];
    else if (opts.measureShapes && !info.idx.length) html.push('<p>No chord symbols in this measure.</p>');
    else if (opts.measureShapes) html = ['<div class="fb-measure-row" style="height:' + shapeSize().rowH + 'em">' + html.join('') + '</div>'];

    if (positions && opts.showAnalysis) {
      var midis = view.concert.filter(function (e) { return e.p && e.start >= b.start - EPS && e.start < b.start + b.len - EPS; }).map(function (e) { return e.p.midi; });
      var fits = window.FakeBookPosition.analyze(midis, chordPCs, preferred);
      var names = ['C','C♯/D♭','D','D♯/E♭','E','F','F♯/G♭','G','G♯/A♭','A','A♯/B♭','B'];
      html.push('<p class="fb-measure-analysis">' + (!midis.length ? 'No melody pitches to analyze.' : !fits.length ? 'Chromatic passage: no single tested scale fits all melody and chord tones.' : 'Possible: ' + fits.slice(0,2).map(function (f) { return names[f.tonic] + ' ' + f.mode; }).join(' / ') + (fits.length > 2 ? ' · +' + (fits.length - 2) + ' alternatives' : '') + '. Degrees (' + names[fits[0].tonic] + '): ' + fits[0].degrees.join('–')) + '</p>');
    }
    return '<foreignObject class="fb-measure-help" x="' + (b.x + S/2) + '" y="' + y + '" width="' + (b.w - S) + '" height="' + h + '"><div xmlns="http://www.w3.org/1999/xhtml" style="font-size:' + S + 'px">' + html.join('') + '</div></foreignObject>';
  }

  /* ================================================================ fingering picks (tab)
     Choose fingerings: each tab column is a button. Picking a fingering pins it (FakeBookTab), and the
     notes around it re-route to fit; the ones that moved are outlined and counted. */
  var pinUndo = [], fingerAt = null, fingerList = [], pickFocusAt = null, pickRefocus = null;
  function tabPickOn() {
    return !!(opts.tabPick && view && view.tab && view.tabOnsets && (view.tabLines || 6) === 6 && window.FakeBookFingering &&
      tabOn() && opts.sheetView !== 'drums' && opts.sheetView !== 'arrangement');
  }
  function tabNames() {
    var tun = view.tabTuning || window.FakeBookTab.STANDARD;
    if (tun.join() === window.FakeBookTab.STANDARD.join()) return window.FakeBookFingering.STD_NAMES;
    return tun.map(function (m, i) { var n = noteName(respell(m)); return i === 0 ? 'high ' + n : i === tun.length - 1 ? 'low ' + n : n; });
  }
  function beatLabel(start) { var b = barAtTime(start); return (b.bar < 1 ? 'Pickup' : 'Bar ' + b.bar) + ', ' + window.FakeBookFingering.beatName(start - b.from); }
  function tabColumnLabel(e, pinned, k) {
    return beatLabel(e.start) + ': ' + window.FakeBookFingering.describe(e.f, tabNames()) + (k ? ', ' + octaveWords(k) + ' than written' : '') + (pinned ? '. Your pick' : '') + '. Choose fingering';
  }
  function tabEventAt(at) { return ((view && view.tab) || []).filter(function (e) { return e.f.length && e.start.toFixed(3) === at; })[0] || null; }
  function tabOnsetAt(at) { return ((view && view.tabOnsets) || []).filter(function (o) { return o.start.toFixed(3) === at; })[0] || null; }
  function tabPinAt(at) { return tabPins().filter(function (p) { return Number(p.start).toFixed(3) === at; })[0] || null; }
  function tabChoicesAt(at) {
    var o = tabOnsetAt(at), e = tabEventAt(at);
    return o ? window.FakeBookTab.choices(o, { tuning: view.tabTuning, maxFret: 22, include: e && e.f }) : [];
  }
  function pickCol(at) { return sheetEl.querySelector('.fb-tn-pick[data-tab-at="' + at + '"]'); }
  function tabStatus(msg) { var n = el('[data-fb-tab-pick-status]'); if (n) n.textContent = msg; }

  function tabIndexAt(at) { var os = (view && view.tabOnsets) || []; for (var i = 0; i < os.length; i++) if (os[i].start.toFixed(3) === at) return i; return -1; }
  // Pin a beat to a fingering (f = null un-pins it). scope = how far its hand position (and octave) carries;
  // oct = octaves above the Tab octave for that scope (by default whatever the beat already has).
  function setTabPin(at, f, scope, oct) {
    var FT = window.FakeBookTab, FF = window.FakeBookFingering, before = {};
    view.tab.forEach(function (e) { before[e.start.toFixed(3)] = FT.key(e.f); });
    pinUndo.push({ tune: opts.tune, pins: tabPins().slice(), at: at });
    if (pinUndo.length > 30) pinUndo.shift();
    var old = tabPinAt(at), t = tabIndexAt(at);
    if (oct === undefined) oct = old ? old.oct || 0 : (view.tabWant && t >= 0 ? view.tabWant[t] : 0);
    var list = tabPins().filter(function (p) { return Number(p.start).toFixed(3) !== at; });
    if (f) {
      var pin = { start: Number(at), f: f.map(function (x) { return [x[0], x[1]]; }), ms: FT.pitches(f, view.tabTuning), scope: scope || (old ? old.scope : opts.tabPinScope || 'bar') };
      if (oct) pin.oct = oct;
      list.push(pin);
    }
    list.sort(function (a, b) { return a.start - b.start; });
    setTabPins(list);
    refresh();
    var moved = 0;
    view.tab.forEach(function (e) {
      var k = e.start.toFixed(3);
      if (k === at || before[k] === undefined || before[k] === FT.key(e.f)) return;
      moved++;
      var col = sheetEl.querySelector('.fb-tn[data-tab-at="' + k + '"]');
      if (col) col.classList.add('is-reflow');
    });
    var e = tabEventAt(at), t2 = tabIndexAt(at), k = view.tabShift && t2 >= 0 ? view.tabShift[t2] : 0;
    tabStatus(beatLabel(Number(at)) + (k ? ' (' + octaveWords(k) + ')' : '') + ': ' + (f && e ? FF.describe(e.f, tabNames()) + ' (' + FF.posName(FF.hand(e.f)) + ')' : 'back to automatic') +
      (moved ? '. ' + moved + ' nearby note' + (moved === 1 ? '' : 's') + ' moved to fit (outlined in the tab).' : '. Nothing else had to move.'));
  }
  function undoTabPin() {
    for (var i = pinUndo.length - 1; i >= 0; i--) {
      if (pinUndo[i].tune !== opts.tune) continue;
      var u = pinUndo.splice(i, 1)[0];
      setTabPins(u.pins);
      refresh();
      tabStatus('Undone: ' + beatLabel(Number(u.at)) + ' is back the way it was.');
      return;
    }
  }
  function clearTabPins() {
    if (!tabPins().length) return;
    pinUndo.push({ tune: opts.tune, pins: tabPins().slice(), at: tabPins()[0].start.toFixed(3) });
    setTabPins([]);
    hideFingerPop(false);
    refresh();
    tabStatus('Cleared your picks: the tab is automatic again. Undo brings them back.');
  }
  function setPinScope(v) {
    opts.tabPinScope = v;
    var pin = fingerAt && tabPinAt(fingerAt);
    if (pin && pin.scope !== v) { pickRefocus = 'scope'; setTabPin(fingerAt, pin.f, v); }
    else save();
  }
  // ↑/↓ on a column: the next fingering up or down the neck, pinned straight away.
  function cycleTabPin(at, dir) {
    var FT = window.FakeBookTab, list = tabChoicesAt(at), e = tabEventAt(at);
    if (!e) return;
    var i = list.map(function (c) { return FT.key(c.f); }).indexOf(FT.key(e.f)), j = i + dir;
    if (list.length < 2) { tabStatus(beatLabel(e.start) + ': there is only one way to play this.'); return; }
    if (j < 0 || j >= list.length) { tabStatus(beatLabel(e.start) + ': already the ' + (dir > 0 ? 'highest' : 'lowest') + ' fingering on the neck.'); return; }
    pickRefocus = 'col';
    setTabPin(at, list[j].f);
  }
  // Shift+↑/↓ on a column: the beat (and its pick's scope) up or down an octave, kept near the hand.
  function octaveTabPin(at, dir) {
    var FT = window.FakeBookTab, t = tabIndexAt(at), e = tabEventAt(at);
    if (t < 0 || !e) return;
    var k = view.tabShift ? view.tabShift[t] : 0, target = k + dir, mv = FT.moveOctave(view.tabBaseOnsets[t], target);
    if (mv.k !== target || target - tabOctave() > 3 || target - tabOctave() < -2) { tabStatus(beatLabel(e.start) + ': it can’t go ' + (dir > 0 ? 'higher' : 'lower') + ' on this guitar.'); return; }
    var h = FT.hand(e.f), list = FT.choices(mv.onset, { tuning: view.tabTuning, maxFret: 22 });
    if (!list.length) { tabStatus(beatLabel(e.start) + ': no way to play that an octave ' + (dir > 0 ? 'up' : 'down') + '.'); return; }
    list.sort(function (a, b) { return Math.abs(a.hand - h) - Math.abs(b.hand - h) || a.hand - b.hand; });
    pickRefocus = 'col';
    setTabPin(at, list[0].f, undefined, target - tabOctave());
  }
  function stepTabOctave(dir) {
    var k = Math.max(-1, Math.min(2, tabOctave() + dir));
    if (k === tabOctave()) return;
    opts.tabOctave = k;
    refresh();
    tabStatus('Tab ' + octaveWords(k) + (k ? ' than the staff' : '') + '.' + (view.tabShort ? ' ' + view.tabShort + ' beat' + (view.tabShort === 1 ? '' : 's') + ' stay where they fit on the neck.' : ''));
    el('[data-fb-live]').textContent = el('[data-fb-tab-pick-status]').textContent;
  }
  function toggleTabPick() {
    opts.tabPick = !opts.tabPick;
    if (!opts.tabPick) hideFingerPop(false);
    renderSheet();
    syncTabTools();
    save();
    tabStatus(opts.tabPick ? 'Choose fingerings is on. Click a beat in the tab, or Tab to the tab and use the arrow keys.' : 'Choose fingerings is off. Your picks still shape the tab.');
  }

  function showFingerPop(at, focus) {
    fingerAt = at; pickFocusAt = at;
    renderFingerPop();
    placeFingerPop();
    if (focus) focusFingerOpt();
  }
  function hideFingerPop(refocus) {
    var pop = el('[data-fb-fingerpop]'), at = fingerAt;
    if (pop) pop.hidden = true;
    fingerAt = null;
    sheetEl.querySelectorAll('.fb-tn.is-choosing').forEach(function (n) { n.classList.remove('is-choosing'); n.removeAttribute('aria-expanded'); });
    if (refocus && at && pickCol(at)) pickCol(at).focus({ preventScroll: true });
  }
  function focusFingerOpt() {
    var b = el('[data-fb-finger-opts] [aria-pressed="true"]') || el('[data-fb-finger-opts] button');
    if (b) b.focus({ preventScroll: true });
  }
  function renderFingerPop() {
    var pop = el('[data-fb-fingerpop]'), FF = window.FakeBookFingering, FT = window.FakeBookTab;
    var e = fingerAt && tabPickOn() && tabEventAt(fingerAt);
    if (!pop || !e) { if (pop) pop.hidden = true; fingerAt = null; return; }
    var i = view.tab.indexOf(e), prev = null, next = null;
    for (var q = i - 1; q >= 0 && !prev; q--) if (view.tab[q].f.length) prev = view.tab[q].f;
    for (q = i + 1; q < view.tab.length && !next; q++) if (view.tab[q].f.length) next = view.tab[q].f;
    var cur = FT.key(e.f), pin = tabPinAt(fingerAt), names = tabNames(), flat = keySig(view.concertKey) < 0;
    // Three groups: these notes, then the same beat an octave up and an octave down (where the neck allows).
    var t = tabIndexAt(fingerAt), g = tabOctave(), k = view.tabShift ? view.tabShift[t] : 0;
    var sections = [];
    [0, 1, -1].forEach(function (dk) {
      var target = k + dk, list;
      if (!dk) list = tabChoicesAt(fingerAt);
      else {
        if (target - g > 3 || target - g < -2) return;
        var mv = FT.moveOctave(view.tabBaseOnsets[t], target);
        if (mv.k !== target) return;
        list = FT.choices(mv.onset, { tuning: view.tabTuning, maxFret: 22 });
      }
      if (list.length) sections.push({ dk: dk, oct: dk ? target - g : (view.tabWant ? view.tabWant[t] : 0), target: target, list: list });
    });
    fingerList = [];
    sections.forEach(function (sec) { sec.list.forEach(function (c) { fingerList.push({ c: c, oct: sec.oct, dk: sec.dk }); }); });
    var same = sections[0] && !sections[0].dk ? sections[0].list.length : 0;
    el('[data-fb-finger-title]').textContent = beatLabel(e.start);
    el('[data-fb-finger-notes]').textContent = FT.pitches(e.f, view.tabTuning).reverse().map(function (m) { return noteName(respell(m, flat)); }).join(' + ') +
      (k ? ' (' + OCT_MARK[k] + ')' : '') + ' · ' + (same === 1 ? 'one way to play these notes' : same + ' ways to play these notes');
    var n = 0;
    el('[data-fb-finger-opts]').innerHTML = sections.map(function (sec) {
      var head = !sec.dk ? 'These notes' + (k ? ' · ' + octaveWords(k) + ' than written' : '') :
        (sec.dk > 0 ? 'An octave higher' : 'An octave lower') + ' · ' + (sec.target ? OCT_MARK[sec.target] : 'as written');
      return '<div class="fb-finger-sec' + (sec.dk ? ' is-octave' : '') + '" role="group" aria-label="' + MN.escape(head) + '"><p class="fb-finger-sec-h" aria-hidden="true">' + MN.escape(head) + '</p><div class="fb-finger-grid">' +
        sec.list.map(function (c) { return optHtml(c, n++, sec); }).join('') + '</div></div>';
    }).join('');
    function optHtml(c, j, sec) {
      var now = !sec.dk && FT.key(c.f) === cur, mv = FF.handMove(prev, c.f), then = next ? FF.handMove(c.f, next) : null;
      var tag = now ? (pin ? 'your pick' : 'in the tab now') : '';
      var thenText = then && then.kind === 'shift' ? 'next note: ' + Math.abs(then.frets) + ' fret' + (Math.abs(then.frets) === 1 ? '' : 's') + (then.frets > 0 ? ' up' : ' down') : '';
      return '<button type="button" class="fb-finger-opt is-' + mv.kind + (now ? ' is-now' : '') + '" data-fb-finger-opt="' + j + '" aria-pressed="' + now + '" tabindex="' + (now ? 0 : -1) + '" aria-label="' +
        MN.escape(FF.describe(c.f, names) + ', ' + FF.posName(c.hand) + '. From the last note: ' + mv.text + (thenText ? '; ' + thenText : '') + (c.full ? '' : '. Leaves out a chord tone') + (tag ? '. ' + tag : '')) + '">' +
        FF.miniBoard(c.f, { strings: view.tabTuning.length }) +
        '<strong>' + MN.escape(FF.posName(c.hand)) + '</strong>' +
        '<small>' + MN.escape(mv.text) + '</small>' +
        (thenText ? '<small class="fb-finger-then">' + MN.escape(thenText) + '</small>' : '') +
        (c.full ? '' : '<small class="fb-finger-thin">fewer notes</small>') +
        (tag ? '<em>' + tag + '</em>' : '') + '</button>';
    }
    if (!el('[data-fb-finger-opts] [tabindex="0"]') && el('[data-fb-finger-opts] button')) el('[data-fb-finger-opts] button').setAttribute('tabindex', '0');
    var scope = pin ? pin.scope : (opts.tabPinScope || 'bar');
    root.querySelectorAll('input[name="fb-pin-scope"]').forEach(function (r) { r.checked = r.value === scope; });
    el('[data-fb-finger-auto]').disabled = !pin;
    var cols = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-tn-pick')), ci = cols.indexOf(pickCol(fingerAt));
    el('[data-fb-finger-step="-1"]').disabled = ci <= 0;
    el('[data-fb-finger-step="1"]').disabled = ci < 0 || ci >= cols.length - 1;
    sheetEl.querySelectorAll('.fb-tn.is-choosing').forEach(function (n) { n.classList.remove('is-choosing'); n.removeAttribute('aria-expanded'); });
    var col = pickCol(fingerAt);
    if (col) { col.classList.add('is-choosing'); col.setAttribute('aria-expanded', 'true'); }
    pop.hidden = false;
  }
  // Under the column (or above it when there's no room below), inside the sheet card.
  function placeFingerPop() {
    var pop = el('[data-fb-fingerpop]'), card = root.querySelector('.fb-sheet-card'), col = fingerAt && pickCol(fingerAt);
    if (!pop || pop.hidden || !card || !col) return;
    var cr = card.getBoundingClientRect(), br = col.getBoundingClientRect();
    var sc = root.closest('.ll-sim'), vb = sc ? sc.getBoundingClientRect().bottom : innerHeight;
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(br.left + br.width / 2 - cr.left - pw / 2, card.clientWidth - pw - 8)) + 'px';
    pop.style.top = ((br.bottom + ph + 12 > vb && br.top - cr.top - ph - 6 > 0) ? br.top - cr.top - ph - 6 : br.bottom - cr.top + 6) + 'px';
  }
  // Move the chooser (and the tab's one tab stop) to another column.
  function focusPickCol(col, keepChooser) {
    sheetEl.querySelectorAll('.fb-tn-pick[tabindex="0"]').forEach(function (n) { n.setAttribute('tabindex', '-1'); });
    col.setAttribute('tabindex', '0');
    pickFocusAt = col.getAttribute('data-tab-at');
    col.focus();
    if (keepChooser && fingerAt) showFingerPop(pickFocusAt, false);
  }
  function stepFinger(dir) {
    var cols = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-tn-pick')), i = cols.indexOf(pickCol(fingerAt)), c = cols[i + dir];
    if (!c) return;
    pickFocusAt = c.getAttribute('data-tab-at');
    showFingerPop(pickFocusAt, false);
    c.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    placeFingerPop();
    focusFingerOpt();
  }
  // After each engraving: one tab stop for the tab, the chooser re-anchored, focus put back.
  function afterTabRender() {
    var cols = sheetEl.querySelectorAll('.fb-tn-pick');
    if (!cols.length) { if (fingerAt) hideFingerPop(false); pickRefocus = null; return; }
    var target = (pickFocusAt && pickCol(pickFocusAt)) || cols[0];
    target.setAttribute('tabindex', '0');
    if (fingerAt) {
      if (pickCol(fingerAt)) { renderFingerPop(); placeFingerPop(); } else hideFingerPop(false);
    }
    var again = pickRefocus; pickRefocus = null;
    if (again === 'col') target.focus({ preventScroll: true });
    else if (again === 'opt' && fingerAt) focusFingerOpt();
    else if (again === 'scope' && fingerAt) { var r = root.querySelector('input[name="fb-pin-scope"]:checked'); if (r) r.focus({ preventScroll: true }); }
  }

  // Chords that can stand in for a chord without changing what it does in the tune: richer or plainer colours of
  // the same chord, and two classic swaps (ø7 = minor 6th on its ♭3 over the root; °7 = rootless 7♭9 a major 3rd
  // below). Each is [quality text, why, letter steps, semitones, keep the old root in the bass].
  var CHORD_ALTS = {
    '': [['6', 'adds the 6th: sweeter'], ['maj7', 'adds the major 7th: dreamier'], ['add9', 'adds the 9th, stays bright'], ['6/9', '6th + 9th, no 7th']],
    'maj7': [['maj9', 'adds the 9th'], ['6/9', '6th + 9th: the jazz tonic'], ['6', '6th instead of 7th'], ['maj7#11', 'Lydian colour'], ['', 'plain triad']],
    '6': [['6/9', 'adds the 9th'], ['maj7', 'major 7th instead of 6th'], ['maj9', 'major 9th'], ['', 'plain triad']],
    'maj9': [['maj7', 'drop the 9th'], ['6/9', '6th + 9th'], ['maj7#11', 'Lydian colour']],
    '7': [['9', 'adds the 9th'], ['13', 'adds the 13th: the jazz dominant'], ['7sus4', 'suspends the 3rd'], ['7b9', 'darker, pulls to the next chord'], ['7#11', 'Lydian dominant colour']],
    '9': [['7', 'drop the 9th'], ['13', 'adds the 13th'], ['9sus4', 'suspends the 3rd']],
    '13': [['9', 'drop the 13th'], ['7', 'plain seventh'], ['13sus4', 'suspends the 3rd']],
    'm': [['m7', 'adds the ♭7'], ['m6', 'adds the 6th'], ['madd9', 'adds the 9th'], ['m9', 'adds ♭7 and 9th']],
    'm7': [['m9', 'adds the 9th'], ['m11', 'adds the 11th: open, modern'], ['m6', '6th instead of ♭7'], ['m', 'plain triad']],
    'm6': [['m7', '♭7 instead of 6th'], ['m69', 'adds the 9th'], ['mmaj7', 'major 7th: film-noir']],
    'm9': [['m7', 'drop the 9th'], ['m11', 'adds the 11th']],
    'mmaj7': [['m6', '6th instead'], ['mmaj9', 'adds the 9th']],
    'm7b5': [['m6', 'minor 6th on the ♭3, root in the bass: same notes, easier', 2, 3, true], ['m11b5', 'adds the 11th']],
    'dim7': [['7b9', 'rootless 7♭9 a major 3rd below: same notes with a root', -2, -4]],
    'sus4': [['7sus4', 'adds the ♭7'], ['sus2', '2nd instead of 4th']],
    '7sus4': [['9sus4', 'adds the 9th'], ['7', 'resolves the 4th to the 3rd']],
    'sus2': [['add9', 'puts the 3rd back'], ['sus4', '4th instead of 2nd']],
    'aug': [['aug7', 'adds the ♭7'], ['', 'plain triad']]
  };
  // Alternatives for concert chord ci, each with its written-key text (for the chord edit), concert name,
  // whether it holds the melody note, and the guitar grip it would use.
  function chordAlternatives(ci) {
    var c = view.concertChords[ci], w = view.writtenChords[ci];
    if (!c || !w) return [];
    var list = CHORD_ALTS[c.q] || (c.q && /^m(?!aj)/.test(c.q) ? CHORD_ALTS.m7 : c.q && /7|9|11|13/.test(c.q) ? (/maj/.test(c.q) ? CHORD_ALTS.maj7 : CHORD_ALTS['7']) : []);
    var melody = melodyUnder(c), out = [], seen = {};
    seen[chordName(c)] = 1;
    list.forEach(function (a) {
      var move = function (root) { if (!a[2]) return root; var r = pitch(root.l, root.a); var p = spellAt(r.dia + a[2], r.midi + a[3]); return { l: p.l, a: p.a }; };
      var q;
      try { q = mapQuality(a[0]); } catch (e) { return; }
      var alt = { root: move(c.root), q: q, display: formatDisplayQuality(a[0]), bass: a[4] ? c.root : c.bass, start: c.start, dur: c.dur, bar: c.bar };
      var wAlt = { root: move(w.root), q: q, display: alt.display, bass: a[4] ? w.root : w.bass };
      var name = chordName(alt);
      if (seen[name]) return;
      seen[name] = 1;
      var rootPC = mod(NAT[alt.root.l] + alt.root.a, 12), type = chordTypeOf(alt);
      var has = melody != null && Q[q].iv.some(function (iv) { return mod(rootPC + iv - melody, 12) === 0; });
      var grip = null;
      if (opts.posInst === 'guitar' && window.FakeBookGuitarVoice && GT) {
        var g = { rootPC: rootPC, type: type, bassPC: alt.bass ? mod(NAT[alt.bass.l] + alt.bass.a, 12) : null };
        if (melodyTopOn() && melody != null) g.melody = melody;
        grip = window.FakeBookGuitarVoice.plan([g], 'smooth', GT)[0] || null;
      }
      out.push({ chord: alt, name: name, text: chordEditText(chordName(wAlt)), why: a[1], hasMelody: has, grip: grip, rootPC: rootPC, type: type });
    });
    // Chords that hold the melody note come first; they sound right under the tune.
    return out.sort(function (x, y) { return (y.hasMelody ? 1 : 0) - (x.hasMelody ? 1 : 0); });
  }
  // Swap chord ci for an alternative through the normal per-bar chord edit, so Undo and Restore work.
  function applyAlternative(ci, text) {
    var c = view.concertChords[ci];
    if (!c || c.bar < 1) return;
    var chords = view.writtenChords.filter(function (x) { return x.bar === c.bar; });
    var even = chords.every(function (x) { return near(x.dur, chords[0].dur); });
    var bar = chords.map(function (x) {
      return (x === view.writtenChords[ci] ? text : chordEditText(chordName(x))) + (even ? '' : ':' + Number(x.dur.toFixed(8)));
    }).join(' ');
    syncChordEditor(c.bar);
    el('[data-fb-edit-symbols]').value = bar;
    saveChordEdit(false);
    chordSel = ci;
    renderBarPop();
    var live = el('[data-fb-live]');
    if (live) live.textContent = 'Bar ' + c.bar + ' now ' + bar + '. Undo puts it back.';
  }
  function renderBarPop() {
    var pop = el('[data-fb-barpop]');
    if (!pop || barPopBar === null || !view) return;
    var info = barChords(barPopBar), piano = (opts.engineInst || 'piano') === 'piano', violin = opts.engineInst === 'violin' && !!window.FakeBookViolin;
    var written = !(opts.instr === 'concert' || opts.instr === 'bass');
    el('[data-fb-barpop-title]').textContent = (barPopBar < 1 ? 'Pickup' : 'Bar ' + barPopBar) + ' · ' +
      info.idx.map(function (ci) { return chordName(written ? view.writtenChords[ci] : view.concertChords[ci]); }).join('  ') || 'no chord';
    el('[data-fb-barpop-cards]').innerHTML = info.idx.map(function (ci) {
      var c = view.concertChords[ci], rootPC = mod(NAT[c.root.l] + c.root.a, 12);
      var notes = view.voicings[ci] || rootPosition(c);
      // Shapes are concert pitch (what a piano or guitar plays), so name them that way.
      var name = chordName(c);
      return '<button type="button" class="fb-barpop-card" data-chg-ci="' + ci + '" aria-label="Play ' + MN.escape(name) + '">' +
        '<strong>' + MN.escape(name) + '</strong>' +
        (written ? '<em>your chart: ' + MN.escape(chordName(view.writtenChords[ci])) + '</em>' : '') +
        (piano ? miniPiano(notes, rootPC, c) : violin ? window.FakeBookViolin.mini(rootPC, window.FakeBookViolin.toneMap(violinTones(c, chordTypeOf(c), 'voicings').intervals)) : miniGuitar(rootPC, chordTypeOf(c), ci)) +
        '<small>' + MN.escape(piano ? notes.map(function (m) { return noteName(chordPitch(c, m)); }).join(' ') : violin ? Q[c.q].name + ' · first-position tones' : Q[c.q].name + guitarFormLabel(rootPC, c, ci)) + '</small></button>' +
        altRow(ci);
    }).join('');
    el('[data-fb-barpop-note]').textContent = info.held ? 'No new chord here: the chord from bar ' + view.concertChords[info.idx[0]].bar + ' keeps ringing.' :
      (written ? 'Shapes are in concert pitch, as a piano or guitar plays them. ' : '') + 'Click a shape to hear it.' +
      (piano ? '' : violin ? ' Dots are every chord tone in first position; play them one at a time.' : (opts.guitarVoice && opts.guitarVoice !== 'manual' ? ' Connected grips follow Guitar voice leading in Quick settings.' : ' Pick a different guitar form in the Chords tab.'));
  }
  function altRow(ci) {
    var c = view.concertChords[ci];
    if (!c || c.bar < 1) return '';
    var alts = chordAlternatives(ci);
    if (!alts.length) return '';
    var melody = melodyUnder(c), guitar = opts.posInst === 'guitar';
    return '<div class="fb-alt-row"><p class="fb-alt-head">Other chords that fit' + (melody != null ? ' <span>(melody ' + MN.escape(noteName(respell(melody))) + ')</span>' : '') + '</p>' +
      '<div class="fb-alt-list">' + alts.map(function (a) {
        var grip = guitar && a.grip ? miniGuitar(a.rootPC, a.type, ci, a.grip) : '';
        var tag = melody == null ? '' : a.hasMelody ? (melodyTopOn() && a.grip && !a.grip.melodyMissed ? 'melody on top' : 'holds the melody') : 'melody not in this chord';
        return '<button type="button" class="fb-alt' + (a.hasMelody ? ' has-melody' : '') + '" data-alt-ci="' + ci + '" data-alt-text="' + MN.escape(a.text) + '" title="Use ' + MN.escape(a.name) + ' here (Undo puts it back)">' +
          '<strong>' + MN.escape(a.name) + '</strong>' + grip + '<small>' + MN.escape(a.why) + '</small>' + (tag ? '<em>' + tag + '</em>' : '') + '</button>';
      }).join('') + '</div></div>';
  }
  function showBarPop(b, barEl) {
    var pop = el('[data-fb-barpop]'), card = root.querySelector('.fb-sheet-card');
    if (!pop || !card || !barEl) return;
    barPopBar = b;
    renderBarPop();
    pop.hidden = false;
    var cr = card.getBoundingClientRect(), br = barEl.getBoundingClientRect();
    var sc = root.closest('.ll-sim'), vb = sc ? sc.getBoundingClientRect().bottom : innerHeight;
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(8, Math.min(br.left - cr.left, card.clientWidth - pw - 8));
    var below = br.bottom - cr.top + 6;
    var top = (br.bottom + ph + 12 > vb && br.top - cr.top - ph - 6 > 0) ? br.top - cr.top - ph - 6 : below;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    var first = barChords(b).idx[0];
    if (first !== undefined) { chordSel = first; showChord(!P); }
  }
  function hideBarPop() {
    var pop = el('[data-fb-barpop]');
    if (pop) pop.hidden = true;
    barPopBar = null;
  }

  var stripSig = '';
  function populateChordSelect() {
    var sel = el('[data-fb-chord-select]');
    if (!sel || !view) return;
    var chords = view.concertChords || [];
    var names = chords.map(function (c, i) {
      return chordName(opts.instr === 'concert' || opts.instr === 'bass' ? c : view.writtenChords[i]);
    });
    var sig = chords.map(function (c, i) { return c.bar + names[i]; }).join('|');
    if (sig !== stripSig) {
      // Rebuild only when the chord list changes, so a focused chip keeps focus.
      stripSig = sig;
      sel.innerHTML = names.map(function (name, i) {
        return '<option value="' + i + '">Bar ' + chords[i].bar + ': ' + name + '</option>';
      }).join('');
      var strip = el('[data-fb-chord-strip]');
      if (strip) strip.innerHTML = names.map(function (name, i) {
        return '<button type="button" class="fb-strip-chip" data-strip-ci="' + i + '" aria-pressed="false"><small>' +
          (chords[i].bar < 1 ? 'pickup' : 'bar ' + chords[i].bar) + '</small>' + MN.escape(name) + '</button>';
      }).join('');
    }
    sel.value = String(chordSel);
    var stripEl = el('[data-fb-chord-strip]');
    if (!stripEl) return;
    stripEl.querySelectorAll('[data-strip-ci]').forEach(function (b) {
      var on = Number(b.getAttribute('data-strip-ci')) === chordSel;
      b.setAttribute('aria-pressed', String(on));
      b.tabIndex = on ? 0 : -1;
      // Scroll only the strip, never the page.
      if (on && stripEl.offsetParent) {
        var sr = stripEl.getBoundingClientRect(), br = b.getBoundingClientRect();
        if (br.left < sr.left || br.right > sr.right) stripEl.scrollLeft += br.left - sr.left - (sr.width - br.width) / 2;
      }
    });
  }
  function stepChord(delta) {
    if (!view || !view.concertChords.length) return;
    var n = view.concertChords.length;
    chordSel = (chordSel + delta + n) % n;
    showChord(true);
  }

  function populateScaleChips(rootPC, chordQ) {
    var cont = el('[data-fb-scales-list]');
    if (!cont) return;
    var scales = [
      { key: 'ionian', label: 'Major (Ionian)' },
      { key: 'dorian', label: 'Dorian' },
      { key: 'mixolydian', label: 'Mixolydian' },
      { key: 'aeolian', label: 'Minor (Aeolian)' },
      { key: 'majorPent', label: 'Major Pentatonic' },
      { key: 'minorPent', label: 'Minor Pentatonic' },
      { key: 'blues', label: 'Blues' }
    ];
    cont.innerHTML = scales.map(function (s) {
      var chk = s.key === (opts.scaleType || 'ionian') ? ' checked' : '';
      return '<label class="fb-chip"><input type="radio" name="fb-scale-type" value="' + s.key + '"' + chk + ' /><span>' + MN.escape(s.label) + '</span></label>';
    }).join('');
  }

  function showChord(sound) {
    if (!view || !view.concertChords.length) return;
    chordSel = Math.max(0, Math.min(view.concertChords.length - 1, chordSel));
    var c = view.concertChords[chordSel], w = view.writtenChords[chordSel];
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12);
    var notes = view.voicings[chordSel] || rootPosition(c);
    var d = describeVoicing(c, notes);

    currentVoicingNotes = notes;
    // Stopped: choosing a chord or bar moves the melody viewer there too.
    if (!P && melodyView) melodyView.cursorAtBeat(c.start);

    populateChordSelect();

    var writtenChord = chordName(opts.instr === 'concert' || opts.instr === 'bass' ? c : w);
    var mainNameEl = el('[data-fb-chordname]');
    if (mainNameEl) mainNameEl.textContent = writtenChord;

    var liveChordEl = el('[data-fb-live-chordname]');
    if (liveChordEl) {
      liveChordEl.textContent = writtenChord;
      liveChordEl.classList.remove('is-changing');
      void liveChordEl.offsetWidth;
      liveChordEl.classList.add('is-changing');
    }

    var chordInfoText = (opts.instr === 'concert' || opts.instr === 'bass' ? '' : 'Sounds as ' + chordName(c) + ' (concert). ') +
      Q[c.q].name.charAt(0).toUpperCase() + Q[c.q].name.slice(1) + ' · bar ' + c.bar + ' · ' + d.bottom + ' on the bottom';
    var chordNotesText = (opts.engineInst === 'piano' ? 'Piano plays: ' : opts.engineInst === 'violin' ? 'Violin plays (one tone at a time): ' : 'Guitar plays: ') + d.spelled.join('  ') + (opts.instr === 'concert' || opts.instr === 'bass' ? '' : ' (concert)');

    var mainInfoEl = el('[data-fb-chordinfo]');
    if (mainInfoEl) mainInfoEl.textContent = chordInfoText;
    var mainNotesEl = el('[data-fb-chordnotes]');
    if (mainNotesEl) mainNotesEl.textContent = chordNotesText;

    var liveInfoEl = el('[data-fb-live-chordinfo]');
    if (liveInfoEl) liveInfoEl.textContent = 'Bar ' + c.bar + ' · ' + d.bottom;
    var liveNotesEl = el('[data-fb-live-chordnotes]');
    if (liveNotesEl) liveNotesEl.textContent = d.spelled.join('  ');

    var liveNextEl = el('[data-fb-live-chordnext]');
    if (liveNextEl) {
      var allC = view.concertChords || [];
      var allW = view.writtenChords || [];
      if (chordSel < allC.length - 1) {
        var nc = allC[chordSel + 1];
        var nw = allW[chordSel + 1];
        liveNextEl.textContent = chordName(opts.instr === 'concert' || opts.instr === 'bass' ? nc : nw) + ' (bar ' + nc.bar + ')';
      } else if (opts.loop && allC.length > 0) {
        var nc0 = allC[0];
        var nw0 = allW[0];
        liveNextEl.textContent = chordName(opts.instr === 'concert' || opts.instr === 'bass' ? nc0 : nw0) + ' (loop to bar ' + nc0.bar + ')';
      } else {
        liveNextEl.textContent = 'End of chart';
      }
    }
    el('[data-fb-voicing-tip]').textContent = VOICING[opts.voicing] ? VOICING[opts.voicing].tip : '';

    var isPiano = (opts.engineInst || 'piano') === 'piano';
    root.querySelectorAll('[data-fb-keys]').forEach(function (kw) { kw.hidden = !isPiano; });
    root.querySelectorAll('[data-fb-fretboard]').forEach(function (gw) { gw.hidden = isPiano; });

    root.querySelectorAll('[data-engine-inst]').forEach(function (b) {
      var act = b.getAttribute('data-engine-inst') === opts.engineInst;
      b.classList.toggle('is-active', act);
      b.setAttribute('aria-pressed', act ? 'true' : 'false');
    });

    var mode = opts.engineMode || 'voicings';
    root.querySelectorAll('[data-engine-sub]').forEach(function (sc) {
      sc.hidden = sc.getAttribute('data-engine-sub') !== mode;
    });
    root.querySelectorAll('input[name="fb-engine-mode"]').forEach(function (r) {
      r.checked = r.value === mode;
    });

    function visualizersVisible() {
      var dock = el('#fbTools'), pane = el('#fbPane-chords');
      if (dock && !dock.hidden && pane && !pane.hidden) return true;
      var help = el('.fb-instrument-help');
      return !!(help && help.open);
    }
    var drawVis = visualizersVisible();

    var cType = (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (c.q || ''); })) || { suffix: c.q || '', name: 'Chord', intervals: Q[c.q] ? Q[c.q].iv : [0, 4, 7] };

    if (opts.engineInst === 'violin' && window.FakeBookViolin) {
      ['[data-fb-guitar-forms]', '[data-fb-voicing]', '[data-fb-guitar-triad-sets]'].forEach(function (sel) { var w = el(sel); if (w) w.hidden = true; });
      if (drawVis) {
        var vTones = violinTones(c, cType, mode);
        var vMap = window.FakeBookViolin.toneMap(vTones.intervals, vTones.labels);
        var vSvg = window.FakeBookViolin.draw(rootPC, vMap, vTones.aria);
        root.querySelectorAll('[data-fb-fretboard]').forEach(function (vw) {
          vw.innerHTML = vSvg;
          vw.querySelectorAll('[data-vm]').forEach(function (dot) {
            dot.addEventListener('click', function () { violinTone(Number(dot.getAttribute('data-vm')), 0, 1); });
          });
        });
      }
      if (mode === 'triads') { var vDesc = el('[data-fb-triad-desc]'); if (vDesc) vDesc.textContent = (violinTones(c, cType, mode)).title; }
      if (mode === 'scales') { populateScaleChips(rootPC, c.q); var vSum = el('[data-fb-scale-summary]'); if (vSum) vSum.textContent = (violinTones(c, cType, mode)).title; }
    } else if (mode === 'voicings') {
      if (isPiano) {
        var formsWrap = el('[data-fb-guitar-forms]');
        if (formsWrap) formsWrap.hidden = true;
        var vWrap = el('[data-fb-voicing]');
        if (vWrap) vWrap.hidden = false;
        if (drawVis) {
          var sortedNotes = notes.slice().sort(function (a, b) { return a - b; });
          var tonePCs = (Q[c.q] ? Q[c.q].iv : [0, 4, 7]).map(function (iv) { return mod(rootPC + iv, 12); });
          var bassPC = sortedNotes.length ? mod(sortedNotes[0], 12) : rootPC;
          var bassInv = Math.max(0, tonePCs.indexOf(bassPC));
          var pFingers = (PT && PT.typicalFingering(rootPC, cType, bassInv, 'rh')) || [];
          var meta = { rootPC: rootPC };
          sortedNotes.forEach(function (m, idx) {
            var iv = mod(m - rootPC, 12);
            var lbl = PT ? PT.intervalLabel(iv, true) : (iv === 0 ? 'R' : String(iv));
            var role = iv === 0 ? 'root' : (iv === 4 || iv === 3) ? 'third' : iv === 7 ? 'fifth' : (iv === 10 || iv === 11) ? 'seventh' : 'other';
            meta[m] = { label: lbl, role: role, pitch: chordPitch(c, m), finger: pFingers[idx] || '' };
          });
          drawPianoVisualizer(sortedNotes, meta);
        }
      } else {
        var formsWrap = el('[data-fb-guitar-forms]');
        var formSelEl = el('[data-fb-guitar-form-sel]');
        if (formsWrap) formsWrap.hidden = false;
        if (formSelEl) formSelEl.disabled = !!opts.guitarVoice && opts.guitarVoice !== 'manual';
        var vWrap = el('[data-fb-voicing]');
        if (vWrap) vWrap.hidden = true;
        var forms = GT ? GT.availableForms(rootPC, cType) : ['open'];
        if (formSelEl && opts.guitarVoice && opts.guitarVoice !== 'manual') {
          formSelEl.innerHTML = '<option>' + el('[data-fb-guitar-voice] option:checked').textContent + '</option>';
        } else if (formSelEl) {
          formSelEl.innerHTML = '<option value="open">Familiar start</option>' + forms.map(function (fm) {
            return '<option value="' + fm + '">' + fm.toUpperCase() + ' form</option>';
          }).join('');
          formSelEl.value = forms.indexOf(opts.guitarForm) >= 0 ? opts.guitarForm : 'open';
        }
        var shape = guitarShapeFor(rootPC, cType, chordSel);
        if (!shape) shape = { frets: ['x', 'x', 'x', 'x', 'x', 'x'] };
        var frets = shape.frets;
        currentGuitarFrets = frets;
        if (drawVis) {
          var fingers = GT ? GT.computeFingering(frets) : null;
          var degrees = GT ? GT.computeDegrees(rootPC, cType, frets) : null;
          drawGuitarVisualizer(frets, fingers, degrees, rootPC);
        }
      }
    } else if (mode === 'triads') {
      var triadQ = triadQuality(Q[c.q].iv);
      var inv = Number(opts.triadInv) || 0;
      var triadDesc = el('[data-fb-triad-desc]');
      if (triadDesc) {
        var steps = triadSteps(triadQ).split('-'), order = steps.slice(inv).concat(steps.slice(0, inv)).join('-');   // 1-3-5, 3-5-1, 5-1-3
        triadDesc.textContent = LETTERS[c.root.l] + ACC[c.root.a] + ' ' + triadQ + ' triad · ' + ['Root position', '1st inversion', '2nd inversion'][inv] + ' (' + order + ')';
      }
      var tSetsWrap = el('[data-fb-guitar-triad-sets]');
      if (tSetsWrap) tSetsWrap.hidden = isPiano;

      var triadIvs = TRIADS[triadQ];
      if (isPiano) {
        var triadMid = triadIvs.map(function (v) { return 60 + rootPC + v; });
        var rotated = rotate(triadMid, inv);
        currentVoicingNotes = rotated;
        if (drawVis) {
          var tCType = (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (triadQ === 'minor' ? 'm' : triadQ === 'diminished' ? 'dim' : triadQ === 'augmented' ? 'aug' : ''); })) || { suffix: '', name: triadQ, intervals: triadIvs };
          var tFingers = (PT && PT.typicalFingering(rootPC, tCType, inv, 'rh')) || (inv === 1 ? ['1', '2', '5'] : ['1', '3', '5']);
          var tMeta = { rootPC: rootPC };
          rotated.forEach(function (m, idx) {
            var iv = mod(m - rootPC, 12);
            tMeta[m] = {
              label: triadDegree(iv),
              role: roleOf(iv),
              finger: tFingers[idx] || ''
            };
          });
          drawPianoVisualizer(rotated, tMeta);
        }
      } else {
        var tSet = opts.triadSet || '123';
        var tMatch = getGuitarTriad(rootPC, triadQ, tSet, inv);
        var gFrets = [null, null, null, null, null, null];
        var gFingers = [null, null, null, null, null, null];
        var gDegs = [null, null, null, null, null, null];
        if (tMatch) {
          triadNotes(tMatch, rootPC, c).forEach(function (n) {
            gFrets[n.s] = n.f;
            var iv = mod(n.midi - rootPC, 12);
            gDegs[n.s] = { label: triadDegree(iv), isRoot: iv === 0 };
          });
        }
        currentGuitarFrets = gFrets;
        if (drawVis) drawGuitarVisualizer(gFrets, gFingers, gDegs, rootPC);
      }
    } else if (mode === 'scales') {
      populateScaleChips(rootPC, c.q);
      var scaleKey = opts.scaleType || 'ionian';
      var stDef = (GT && GT.SCALE_TYPES.find(function (x) { return x.key === scaleKey; })) || (PT && PT.SCALE_TYPES.find(function (x) { return x.key === scaleKey; })) || { intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'], desc: 'Major scale' };
      var scaleSumm = el('[data-fb-scale-summary]');
      if (scaleSumm) scaleSumm.textContent = (stDef.name || scaleKey) + ' on ' + LETTERS[c.root.l] + ACC[c.root.a] + ': ' + (stDef.desc || '');

      if (isPiano) {
        var scaleNotes = [];
        var sMeta = { rootPC: rootPC };
        for (var oct = 48; oct < 84; oct += 12) {
          stDef.intervals.forEach(function (iv, idx) {
            var m = oct + rootPC + iv;
            if (m < 84) {
              scaleNotes.push(m);
              sMeta[m] = {
                label: (stDef.degrees && stDef.degrees[idx]) || String(idx + 1),
                role: iv === 0 ? 'root' : (iv === 4 || iv === 3) ? 'third' : iv === 7 ? 'fifth' : (iv === 10 || iv === 11) ? 'seventh' : 'other'
              };
            }
          });
        }
        currentVoicingNotes = scaleNotes;
        drawPianoVisualizer(scaleNotes, sMeta);
      } else {
        var scaleMap = [];
        var gTuning = [40, 45, 50, 55, 59, 64];
        gTuning.forEach(function (openMidi, sIdx) {
          for (var f = 0; f <= 12; f++) {
            var m = openMidi + f;
            var iv = mod(m - rootPC, 12);
            var matchIdx = stDef.intervals.indexOf(iv);
            if (matchIdx >= 0) {
              scaleMap.push({
                string: sIdx,
                fret: f,
                isRoot: iv === 0,
                degree: (stDef.degrees && stDef.degrees[matchIdx]) || String(matchIdx + 1)
              });
            }
          }
        });
        drawGuitarVisualizer(null, null, null, rootPC, scaleMap);
      }
    }

    syncQuickChordControls();
    syncShapePicker();
    sheetEl.querySelectorAll('.fb-chord').forEach(function (t) {
      t.classList.toggle('is-sel', Number(t.getAttribute('data-ci')) === chordSel);
    });

    if (sound) playActiveChord();
  }

  // What the violin shows for the selected chord: its tones (or the triad's, or the scale's), by mode.
  function violinTones(c, cType, mode) {
    var rootName = LETTERS[c.root.l] + ACC[c.root.a], ivs, labels = null, title;
    if (mode === 'scales') {
      var stDef = (GT && GT.SCALE_TYPES.find(function (x) { return x.key === (opts.scaleType || 'ionian'); })) || (PT && PT.SCALE_TYPES.find(function (x) { return x.key === (opts.scaleType || 'ionian'); })) || { intervals: [0, 2, 4, 5, 7, 9, 11], degrees: ['1', '2', '3', '4', '5', '6', '7'], desc: 'Major scale' };
      ivs = stDef.intervals; labels = stDef.degrees;
      title = (stDef.name || opts.scaleType || 'Scale') + ' on ' + rootName + ' · first position: ' + (stDef.desc || '');
    } else if (mode === 'triads') {
      var q = triadQuality(Q[c.q].iv);
      ivs = TRIADS[q];
      title = rootName + ' ' + q + ' triad · arpeggiate ' + triadSteps(q).replace('1', 'R') + ' across the strings';
    } else {
      ivs = cType.intervals && cType.intervals.length ? cType.intervals : [0, 4, 7];
      title = rootName + (c.q || '') + ' chord tones in first position';
    }
    return { intervals: ivs, labels: labels, title: title, aria: 'Violin fingerboard, first position: ' + title };
  }
  // A violin note, through the shared audio kit (the same voice as the Violin lesson).
  function violinTone(midi, delay, dur) {
    if (window.AudioKit && window.MusicSynth) window.AudioKit.note({ instrument: 'violin', midi: midi, velocity: 0.7, delay: delay || 0, duration: dur || 0.9 });
  }
  function playViolin(arp) {
    if (!view || !view.concertChords.length || !window.FakeBookViolin) return false;
    var c = view.concertChords[chordSel], rootPC = mod(NAT[c.root.l] + c.root.a, 12);
    var mode = opts.engineMode || 'voicings', vt = violinTones(c, chordTypeOf(c), mode);
    var up = window.FakeBookViolin.climb(rootPC, vt.intervals, mode === 'scales');
    var run = arp || mode === 'scales' ? up.concat(up.slice(0, -1).reverse()) : up;
    run.forEach(function (m, i) { violinTone(m, i * (arp || mode === 'scales' ? 0.2 : 0.09), arp || mode === 'scales' ? 0.35 : 1.4); });
    return true;
  }

  function playActiveChord() {
    if (opts.engineInst === 'violin' && playViolin(false)) return;
    if (!view || !view.concertChords.length) return;
    var c = view.concertChords[chordSel];
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12);
    var cType = (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (c.q || ''); })) || { suffix: c.q || '', name: 'Chord', intervals: Q[c.q] ? Q[c.q].iv : [0, 4, 7] };
    var notes = currentVoicingNotes.length ? currentVoicingNotes : (view.voicings[chordSel] || rootPosition(c));

    if (opts.engineInst === 'guitar' && GT) {
      if (opts.engineMode === 'triads') {
        var triadQ = triadQuality(Q[c.q].iv);
        var tMatch = getGuitarTriad(rootPC, triadQ, opts.triadSet || '123', Number(opts.triadInv) || 0);
        if (tMatch && window.GuitarAudio) {
          var freqs = triadNotes(tMatch, rootPC, c).map(function (n) { return GT.noteFreq(n.s, n.f); });
          window.GuitarAudio.strum(freqs);
          return;
        }
      }
      var formSel = el('[data-fb-guitar-form-sel]') ? el('[data-fb-guitar-form-sel]').value : 'open';
      var shape = guitarShapeFor(rootPC, cType, chordSel);
      if (!shape) return;
      if (shape && window.GuitarAudio) {
        var freqs = shape.frets.map(function (f, s) { return (typeof f === 'number') ? GT.noteFreq(s, f) : null; }).filter(Boolean);
        window.GuitarAudio.strum(freqs);
        return;
      }
    }

    if (window.PianoAudio) {
      var freqs = notes.slice(0, 5).map(function (m) { return 440 * Math.pow(2, (m - 69) / 12); });
      window.PianoAudio.block(freqs);
    } else if (ensureAudio()) {
      notes.forEach(function (m, i) { voicePiano(bus.piano, ctx.currentTime + 0.02 + i * 0.03, 1.4, m, 0.3); });
    }
  }

  function playActiveArpeggio() {
    if (opts.engineInst === 'violin' && playViolin(true)) return;
    if (!view || !view.concertChords.length) return;
    var c = view.concertChords[chordSel];
    var rootPC = mod(NAT[c.root.l] + c.root.a, 12);
    var cType = (GT && GT.CHORD_TYPES.find(function (ct) { return ct.suffix === (c.q || ''); })) || { suffix: c.q || '', name: 'Chord', intervals: Q[c.q] ? Q[c.q].iv : [0, 4, 7] };
    var notes = currentVoicingNotes.length ? currentVoicingNotes : (view.voicings[chordSel] || rootPosition(c));

    if (opts.engineMode === 'scales') {
      var stKey = opts.scaleType || 'ionian';
      var st = (GT && GT.SCALE_TYPES.find(function (x) { return x.key === stKey; })) || (PT && PT.SCALE_TYPES.find(function (x) { return x.key === stKey; })) || { intervals: [0, 2, 4, 5, 7, 9, 11] };
      var baseMidi = 60 + rootPC;
      var scaleFreqs = st.intervals.map(function (iv) { return 440 * Math.pow(2, (baseMidi + iv - 69) / 12); });
      scaleFreqs.push(440 * Math.pow(2, (baseMidi + 12 - 69) / 12));
      var fullRun = scaleFreqs.concat(scaleFreqs.slice(0, -1).reverse());
      if (opts.engineInst === 'guitar' && window.GuitarAudio) {
        window.GuitarAudio.sequence(fullRun, { interval: 0.18 });
      } else if (window.PianoAudio) {
        window.PianoAudio.broken(fullRun, { interval: 0.18 });
      }
      return;
    }

    if (opts.engineInst === 'guitar' && GT) {
      if (opts.engineMode === 'triads') {
        var triadQ = triadQuality(Q[c.q].iv);
        var tMatch = getGuitarTriad(rootPC, triadQ, opts.triadSet || '123', Number(opts.triadInv) || 0);
        if (tMatch && window.GuitarAudio) {
          var freqs = triadNotes(tMatch, rootPC, c).map(function (n) { return GT.noteFreq(n.s, n.f); });
          window.GuitarAudio.sequence(freqs.concat(freqs.slice(0, -1).reverse()), { interval: 0.22 });
          return;
        }
      }
      var formSel = el('[data-fb-guitar-form-sel]') ? el('[data-fb-guitar-form-sel]').value : 'open';
      var shape = guitarShapeFor(rootPC, cType, chordSel);
      if (!shape) return;
      if (shape && window.GuitarAudio) {
        var freqs = shape.frets.map(function (f, s) { return (typeof f === 'number') ? GT.noteFreq(s, f) : null; }).filter(Boolean);
        window.GuitarAudio.sequence(freqs.concat(freqs.slice(0, -1).reverse()), { interval: 0.22 });
        return;
      }
    }

    var freqs = notes.map(function (m) { return 440 * Math.pow(2, (m - 69) / 12); });
    var run = freqs.concat(freqs.slice(0, -1).reverse());
    if (window.PianoAudio) {
      window.PianoAudio.broken(run, { interval: 0.2 });
    } else if (ensureAudio()) {
      run.forEach(function (f, i) {
        var m = Math.round(69 + 12 * Math.log2(f / 440));
        voicePiano(bus.piano, ctx.currentTime + 0.05 + i * 0.2, 0.45, m, 0.3);
      });
    }
  }

  function playProgression() {
    if (!ensureAudio()) return;
    stop();
    if (window.AudioKit && window.AudioKit.notifyPlay) window.AudioKit.notifyPlay({ source: 'fake-book' });
    var t = ctx.currentTime + 0.05, step = 0.7;
    view.voicings.slice(0, 16).forEach(function (n, i) {
      n.forEach(function (m) {
        var v = voicePiano(bus.piano, t + i * step, step * 0.95, m, 0.28);
        if (v) progVoices.push(v);
      });
      var tm = setTimeout(function () { chordSel = i; showChord(false); }, (t - ctx.currentTime + i * step) * 1000);
      progTimers.push(tm);
    });
  }

  // ---- loop painting
  function paintLoop() {
    var r = loopRange(), full = r.from === 1 && r.to === tune.bars;
    Object.keys(barEls).forEach(function (k) {
      var b = Number(k);
      barEls[k].classList.toggle('in-loop', !full && b >= r.from && b <= r.to);
      barEls[k].classList.toggle('is-start', startBar > 0 && b === startBar);
      barEls[k].classList.toggle('yours', opts.mode === 'trade' && b >= r.from && b <= r.to && yours(b, r.from));
    });
    var selected = startBar || r.from;
    el('[data-fb-ready]').textContent = 'Ready at measure ' + selected;
    el('[data-fb-loop-status]').textContent = full ? (opts.loop ? 'Whole tune, repeating' : 'Whole tune') : (opts.loop ? 'Loop ' : 'Bars ') + r.from + '–' + r.to;
    paintChangesLoop();
    scoreNav.paint();
  }

  /* ================================================================ song map + zoom */
  // The shared ScoreNavigation (score-navigation.js) runs the song map, bar jump, steps, zoom, follow
  // playback and keys; this lesson supplies its bars, sections, loop, start bar and zoom (re-engraving).
  var ZOOM_MIN = 0.25, ZOOM_MAX = 2, ZOOM_STEPS = [0.25, 0.33, 0.4, 0.5, 0.6, 0.75, 0.9, 1, 1.2, 1.5];
  function barOf(m) { return Number(m.getAttribute('data-bar')) || 0; }
  function showLoopInputs() { var r = loopRange(); el('[data-fb-from]').value = r.from; el('[data-fb-to]').value = r.to; }
  var scoreNav = window.ScoreNavigation({
    surface: sheetEl, selector: '.fb-bar', mount: el('[data-fb-nav]'), scroller: musicScroller, keyScope: root,
    unit: 'Bar', ariaLabel: 'Song map, bar jump and zoom', followToggle: false, follow: opts.follow !== false, markMeasures: false,
    ignore: '.fb-chord, .fb-measure-shape, [data-strip-ci], [data-chg-ci], .fb-tn-pick',
    visible: function () { return !!tune; },
    number: function (i, m) { return barOf(m); },
    section: function (i, m) { return tune && tune.sectionsByBar ? tune.sectionsByBar[barOf(m)] : null; },
    topInset: function () { var tr = el('.fb-transport'); return tr ? tr.getBoundingClientRect().bottom : 0; },
    selectedIndex: function () { return startBar > 0 && barEls[startBar] ? scoreNav.indexOf(barEls[startBar]) : -1; },
    loopRange: function () {
      var r = loopRange();
      if (!tune || (r.from === 1 && r.to === tune.bars) || !barEls[r.from] || !barEls[r.to]) return null;
      return [scoreNav.indexOf(barEls[r.from]), scoreNav.indexOf(barEls[r.to])];
    },
    zoom: { steps: ZOOM_STEPS, get: function () { return opts.zoom || 1; }, set: function (z) { opts.zoom = z; save(); renderSheet(); } },
    // A bar was chosen (clicked, map, Bar #, steps): it becomes the start bar, and playback jumps there.
    onSelect: function (i, bar, info) {
      var b = barOf(bar) || 1, ev = info && info.event;
      if (info && info.preview) {
        paintBarNow(barEls[b] || null);
        el('[data-fb-ready]').textContent = 'Preview measure ' + b;
        return false;
      }
      var wasPlaying = !!P;
      stop();
      hideBarPop();
      if (ev && ev.shiftKey) {
        opts.to = Math.max(b, loopRange().from); opts.loop = true;
        syncControls(); paintLoop(); save(); return false;
      }
      // Clicking the highlighted bar again (not while playing) clears the selection: back to the start of the tune or loop.
      if (info.source === 'click' && !wasPlaying && startBar === b) {
        startBar = 0;
        paintLoop(); save();
        return false;
      }
      startBar = b;
      // Keep the selected start inside the playable range.
      if (b < loopRange().from || b > loopRange().to) {
        opts.from = 1; opts.to = tune.bars; opts.loop = false; syncControls();
      }
      paintLoop(); save();
      if (wasPlaying) play(true);
    }
  });

  var workspace = root.closest('[data-creation-app]');
  function syncScoreScroller() {
    var expanded = workspace && (document.fullscreenElement === workspace || workspace.classList.contains('creation-app-expanded'));
    scoreNav.setScroller(expanded ? workspace : musicScroller);
  }
  document.addEventListener('creation-app-resize', syncScoreScroller);

  // Tools drawer lives in fake-book-layout.js; ask it to open on a tab.
  function openTools(tab, opener) { root.dispatchEvent(new CustomEvent('fakebook:tools', { detail: { tab: tab, opener: opener } })); }
  function chordEditText(text) {
    return text.replace(/[♭♯𝄫𝄪]/gu, function (symbol) {
      return { '♭': 'b', '♯': '#', '𝄫': 'bb', '𝄪': '##' }[symbol];
    }).replace(/(^|[\s/])([a-g])/g, function (_, before, note) { return before + note.toUpperCase(); }).trim();
  }

  var chordUndoStack = [];
  function syncChordUndoButton() {
    var undoBtn = el('[data-fb-edit-undo]');
    if (!undoBtn || !tune) return;
    undoBtn.disabled = !chordUndoStack.some(function (entry) { return entry.tuneId === tune.id; });
  }
  function syncChordEditor(bar) {
    var input = el('[data-fb-edit-bar]');
    var current = bar || (input.dataset.tune === tune.id ? Number(input.value) : 1);
    current = Math.max(1, Math.min(tune.bars, current || 1));
    var key = keyLabel(view.writtenKey);
    var signature = tune.id + ':' + current + ':' + key;
    if (!bar && input.dataset.display === signature) { syncChordUndoButton(); return; }
    input.dataset.tune = tune.id;
    input.dataset.display = signature;
    input.max = tune.bars;
    input.value = current;
    var chords = view.writtenChords.filter(function (c) { return c.bar === current; });
    var even = chords.every(function (c) { return near(c.dur, chords[0].dur); });
    el('[data-fb-edit-symbols]').value = chords.map(function (c) {
      return chordEditText(chordName(c)) + (even ? '' : ':' + Number(c.dur.toFixed(8)));
    }).join(' ');
    el('[data-fb-edit-symbols]').removeAttribute('aria-invalid');
    el('[data-fb-edit-key]').textContent = key;
    var edits = opts.chordEdits && opts.chordEdits[tune.id];
    el('[data-fb-edit-restore]').disabled = !(edits && edits[current]);
    syncChordUndoButton();
    el('[data-fb-edit-status]').textContent = '';
  }

  function undoChordEdit() {
    if (!tune) return;
    var idx = -1;
    for (var i = chordUndoStack.length - 1; i >= 0; i--) {
      if (chordUndoStack[i].tuneId === tune.id) { idx = i; break; }
    }
    if (idx < 0) return;
    var entry = chordUndoStack.splice(idx, 1)[0];
    if (!opts.chordEdits) opts.chordEdits = {};
    var edits = opts.chordEdits[tune.id] || (opts.chordEdits[tune.id] = {});
    if (entry.prev) edits[entry.bar] = entry.prev;
    else delete edits[entry.bar];
    if (!Object.keys(edits).length) delete opts.chordEdits[tune.id];
    syncControls(); refresh(); syncChordEditor(entry.bar); respin();
    el('[data-fb-edit-status]').textContent = 'Undid chord edit in measure ' + entry.bar + '.';
  }

  function saveChordEdit(restore) {
    var measure = el('[data-fb-edit-bar]'), field = el('[data-fb-edit-symbols]'), status = el('[data-fb-edit-status]');
    if (!measure.reportValidity()) return;
    var bar = Number(measure.value), text = chordEditText(field.value);
    if (!restore) {
      try {
        if (!text) throw new Error('Enter a chord, for example C or Am.');
        parseChordBar(text, tune, bar);
      } catch (err) {
        field.setAttribute('aria-invalid', 'true');
        status.textContent = err.message;
        field.focus();
        return;
      }
    }
    if (!opts.chordEdits) opts.chordEdits = {};
    var edits = opts.chordEdits[tune.id] || (opts.chordEdits[tune.id] = {});
    var prevEntry = edits[bar] ? { text: edits[bar].text, key: edits[bar].key } : null;
    chordUndoStack.push({ tuneId: tune.id, bar: bar, prev: prevEntry });
    if (chordUndoStack.length > 40) chordUndoStack.shift();
    if (restore) delete edits[bar];
    else edits[bar] = { text: text, key: chordEditText(noteName(view.writtenKey)) };
    if (!Object.keys(edits).length) delete opts.chordEdits[tune.id];
    opts.sheetView = 'lead';
    if (tune.raw.score && opts.mode === 'score' && (!restore || tune.chords.length)) opts.mode = 'changes';
    if (opts.mode === 'changes' && !tune.chords.length && !Object.keys(edits).length) opts.mode = 'score';
    syncControls(); refresh(); syncChordEditor(bar); respin();
    if (restore) field.focus();
    status.textContent = restore ? 'Measure ' + bar + ' restored.' : 'Chords saved in measure ' + bar + '.';
  }

  function modeOk(m) { var o = el('[data-fb-mode] option[value="' + m + '"]'); return !!o && !o.disabled; }
  // Key ◀ ▶ beside the sheet: one half step down or up (the key lists are chromatic), wrapping round.
  function stepKey(dir) {
    var list = tune.key.minor ? MINOR_KEYS : MAJOR_KEYS;
    var i = list.indexOf(opts.key);
    opts.key = list[((i < 0 ? 0 : i) + dir + list.length) % list.length];
    syncControls(); refresh(); respin(); save();
    var live = el('[data-fb-live]');
    if (live) live.textContent = 'Key: ' + el('[data-fb-quick-key]').selectedOptions[0].textContent + '.';
  }

  function updateLiveLoop() {
    if (!P || scoreTiming()) return;
    var curBeat = beatAt(ctx.currentTime);
    var activeK = 0;
    for (var kk = 0; kk <= P.k; kk++) {
      var pi = passInfo(kk);
      if (curBeat >= pi.off - EPS) activeK = kk;
    }
    var cur = passInfo(activeK);
    var head = P.queue.slice(0, P.qi);
    var tail = P.queue.slice(P.qi).filter(function (e) { return e.kind !== 'end'; });
    if (!opts.loop) {
      P.k = activeK;
      tail = tail.filter(function (e) { return e.b < cur.off + cur.len - EPS; });
      tail.push({ b: cur.off + cur.len, kind: 'end' });
    }
    tail.sort(function (a, b) { return a.b - b.b; });
    P.queue = head.concat(tail);
  }

  function rebuildLiveClicks() {
    applyVolumes();
    if (!P || scoreTiming()) return;
    var nowBeat = beatAt(ctx.currentTime);
    var head = P.queue.slice(0, P.qi);
    var tail = P.queue.slice(P.qi).filter(function (e) { return e.kind !== 'click' || e.b < P.bodyStart - EPS; });
    if (opts.click !== 'none' && opts.click !== 'off') {
      var M = tune.M;
      var beatSize = tune.meter[0] === 6 && tune.meter[1] === 8 ? 1.5 : 1;
      for (var kk = 0; kk <= P.k; kk++) {
        var pi = passInfo(kk), r = pi.rg, tuneOff = (r.from - 1) * M;
        var g = function (tt) { return pi.off + tt - tuneOff; };
        for (var bar = r.from; bar <= r.to; bar++) {
          var b0 = g((bar - 1) * M);
          for (var bt = 0; bt < M; bt += beatSize) {
            var pos = b0 + bt;
            if (pos <= nowBeat + 0.02) continue;
            var on = opts.click === 'all' || (opts.click === 'one' && bt === 0) ||
              (opts.click === 'backbeat' && (M === 3 ? bt > 0 : bt % 2 === 1)) ||
              (opts.click === 'gap' && Math.floor((bar - r.from) / 2) % 2 === 0);
            if (on) tail.push({ b: pos, kind: 'click', level: bt === 0 && opts.click !== 'backbeat' ? 2 : 1 });
          }
        }
      }
    }
    tail.sort(function (a, b) { return a.b - b.b; });
    P.queue = head.concat(tail);
  }

  function bind() {
    ZOOM_STEPS.forEach(function (zoom) {
      el('[data-fb-sheet-size]').add(new Option(Math.round(zoom * 100) + '%', zoom));
    });
    var shapeBox = el('[data-fb-shape-picker]');
    if (shapeBox) shapeBox.addEventListener('toggle', function () { syncShapePicker(true); });
    var helpBox = el('.fb-instrument-help');
    if (helpBox) helpBox.addEventListener('toggle', function () { if (helpBox.open) showChord(false); });
    root.addEventListener('fakebook:tools', function (ev) { if (ev.detail && ev.detail.tab === 'chords') setTimeout(function () { showChord(false); }, 0); });
    root.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('[data-fb-dock-tab="chords"]')) setTimeout(function () { showChord(false); }, 0); });
    el('[data-fb-edit-symbols]').addEventListener('input', function (ev) {
      ev.target.removeAttribute('aria-invalid');
      el('[data-fb-edit-status]').textContent = '';
    });
    el('[data-fb-chord-editor]').addEventListener('submit', function (ev) { ev.preventDefault(); if (tune) saveChordEdit(false); });
    root.addEventListener('change', function (ev) {
      var t = ev.target, n = t.name;
      if (t.matches('[data-fb-edit-bar]')) { if (view && t.validity.valid) syncChordEditor(Number(t.value)); return; }
      if (t.matches('[data-fb-sheet-size]')) { opts.zoom = Number(t.value); renderSheet(); save(); return; }
      if (t.matches('[data-score-mute], [data-score-solo]')) {
        var soloControl = t.hasAttribute('data-score-solo'), idx = Number(t.getAttribute(soloControl ? 'data-score-solo' : 'data-score-mute'));
        var id = tune.raw.score.parts[idx].id;
        scorePractice[id] = scorePractice[id] || {}; scorePractice[id][soloControl ? 'solo' : 'mute'] = t.checked; updateScoreGains();
      }
      else if (n === 'fb-melody') { opts.melody = t.value; refresh(); respin(); }
      else if (t.matches('[data-fb-theory]')) {
        opts[t.getAttribute('data-fb-theory')] = t.type === 'checkbox' ? t.checked : t.value;
        // Use the generated band and lead sheet so the selected changes are visible and audible.
        if (opts.mode === 'score') opts.mode = 'all';
        if (opts.sheetView === 'arrangement' || opts.sheetView === 'drums') opts.sheetView = 'lead';
        syncControls(); refresh(); respin();
      }
      else if (n === 'fb-rhythm') { opts.rhythm = t.value; refresh(); respin(); }
      else if (n === 'fb-voicing' || t.matches('[data-fb-notation-voicing]')) { opts.voicing = t.value; view.voicings = voiceChords(view.concertChords, opts.voicing); applyPianoShapes(); syncControls(); showChord(true); renderSheet(); renderBarPop(); save(); respin(); }
      else if (n === 'fb-barclick') { opts.barClick = t.value; if (t.value !== 'shapes') hideBarPop(); save(); }
      else if (n === 'fb-engine-mode') { opts.engineMode = t.value; showChord(false); renderSheet(); renderBarPop(); save(); }
      else if (n === 'fb-triad-inv') { opts.triadInv = Number(t.value); showChord(false); renderSheet(); renderBarPop(); save(); }
      else if (n === 'fb-scale-type') { opts.scaleType = t.value; showChord(false); save(); }
      else if (t.matches('[data-fb-chord-select]')) { chordSel = Number(t.value); showChord(true); }
      else if (t.matches('[data-fb-guitar-voice], [data-fb-tools-guitar-voice]')) { opts.guitarVoice = t.value; refresh(); syncControls(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-guitar-melody-top]')) { opts.guitarMelodyTop = t.checked; refresh(); syncControls(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-guitar-form-sel], [data-fb-quick-guitar-form]')) { opts.guitarForm = t.value; showChord(false); renderSheet(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-guitar-triad-set]')) { opts.triadSet = t.value; showChord(false); renderSheet(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-player]')) { if (PLAYERS[t.value]) applyPlayer(t.value); }
      else if (t.matches('[data-fb-speedup]')) { opts.speedUp = t.checked; syncSetup(); save(); }
      else if (t.matches('[data-fb-key], [data-fb-quick-key]')) { opts.key = t.value; syncControls(); refresh(); respin(); }
      else if (t.matches('[data-fb-instr], [data-fb-quick-instr]')) { opts.instr = t.value; syncControls(); refresh(); respin(); syncSaxKey(); }
      else if (t.matches('[data-fb-octave]')) { opts.octave = Number(t.value); refresh(); respin(); }
      else if (t.matches('[data-fb-analysis]')) { opts.showAnalysis = t.checked; syncControls(); renderSheet(); save(); }
      else if (t.matches('[data-fb-names]')) { opts.names = t.checked; syncControls(); renderSheet(); save(); }
      else if (t.matches('[data-fb-show-fingers]')) { opts.showFingers = t.checked; syncControls(); renderSheet(); save(); }
      else if (t.matches('[data-fb-show-lyrics]')) { opts.showLyrics = t.checked; syncControls(); renderSheet(); save(); }
      else if (t.matches('[data-fb-show-treble-chords]')) {
        opts.showTrebleChords = t.checked;
        if (t.checked) opts.sheetView = 'lead';
        syncControls(); refresh();
      }
      else if (t.matches('[data-fb-beat-counts]')) { opts.beatCounts = t.value; renderSheet(); save(); }
      else if (t.matches('[data-fb-chord-labels]')) { opts.chordLabels = t.value; renderSheet(); save(); }
      else if (t.matches('[data-fb-name-style]')) { opts.nameStyle = t.value; renderSheet(); save(); }
      else if (t.matches('[data-fb-show-bass]')) { opts.showBass = t.checked; renderSheet(); save(); }
      else if (t.matches('[data-fb-bass-horn]')) { opts.bassFor = t.checked ? 'horn' : 'concert'; renderSheet(); save(); }
      else if (t.matches('[data-fb-show-tab]')) { opts.showTab = t.checked; if (t.checked) opts.showPos = false; syncControls(); refresh(); save(); }
      else if (t.matches('[data-fb-low-bass]')) { opts.lowBass = t.checked; showChord(false); refresh(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-show-shapes]')) { opts.measureShapes = t.checked; if (t.checked) opts.saxFingers = false; syncControls(); refresh(); save(); }
      else if (t.matches('[data-fb-show-sax]')) { opts.saxFingers = t.checked; if (t.checked) opts.measureShapes = false; syncControls(); refresh(); save(); }
      else if (t.matches('[data-fb-show-pos]')) { opts.showPos = t.checked; if (t.checked) opts.showTab = false; syncControls(); refresh(); save(); }
      else if (t.matches('[data-fb-pos-inst]')) { if (t.value === 'sax') { opts.saxFingers = true; opts.measureShapes = false; } else { opts.saxFingers = false; opts.posInst = opts.engineInst = t.value; } syncControls(); refresh(); renderBarPop(); save(); }
      else if (t.matches('[data-fb-tab-pos]')) { setTabPosition(t.value); }
      else if (t.matches('[data-fb-tab-style]')) { opts.tabStyle = t.value; refresh(); }
      else if (n === 'fb-pin-scope') { setPinScope(t.value); }
      else if (t.matches('[data-fb-bassline]')) { opts.bassLine = t.value; save(); respin(); }
      else if (t.matches('[data-fb-style]')) { opts.style = t.value; opts.feel = STYLES[opts.style].feel; el('[data-fb-feel]').value = opts.feel; tips(); save(); respin(); }
      else if (t.matches('[data-fb-feel]')) { reanchor(function () { opts.feel = t.value; }); save(); }
      else if (t.matches('[data-fb-mode], [data-fb-quick-mode]')) { opts.mode = t.value; syncControls(); refresh(); paintLoop(); save(); respin(); }
      else if (t.matches('[data-fb-click]')) { opts.click = t.value; syncControls(); save(); rebuildLiveClicks(); }
      else if (t.matches('[data-fb-lead]')) { opts.lead = t.value; save(); }
      else if (t.matches('[data-fb-listen]')) { setListening(t.checked); }
      else if (t.matches('[data-fb-loop]')) { opts.loop = t.checked; save(); if (scoreTiming()) respin(); else updateLiveLoop(); paintLoop(); }
      else if (t.matches('[data-fb-follow], [data-fb-follow-sync]')) {
        opts.follow = t.checked;
        root.querySelectorAll('[data-fb-follow], [data-fb-follow-sync]').forEach(function (cb) { cb.checked = opts.follow; });
        scoreNav.setFollow(opts.follow);
        save();
      }
      else if (t.matches('[data-fb-from], [data-fb-to]')) {
        opts.from = Number(el('[data-fb-from]').value) || 1; opts.to = Number(el('[data-fb-to]').value) || tune.bars;
        if (opts.to < opts.from) opts.to = opts.from;
        var r = loopRange(); el('[data-fb-from]').value = r.from; el('[data-fb-to]').value = r.to;
        paintLoop(); save(); respin();
      }
    });
    var sizeFrame = 0;
    root.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.matches('[data-fb-library-search]')) { libQuery = t.value.trim(); renderLibrary(); return; }
      if (t.matches('[data-fb-tempo], [data-fb-tempo-num]')) {
        var v = Math.max(40, Math.min(240, Number(t.value) || opts.tempo));
        reanchor(function () { opts.tempo = v; });
        if (P) P.spb = 60 / v;
        el(t.matches('[data-fb-tempo]') ? '[data-fb-tempo-num]' : '[data-fb-tempo]').value = v;
        save();
      } else if (t.matches('[data-fb-vol]')) { opts.vol[t.getAttribute('data-fb-vol')] = Number(t.value); applyVolumes(); save(); }
      else if (t.matches('[data-fb-shape-size]')) {
        // Redraw at most every 40 ms while the slider is dragged.
        opts.shapeSize = Number(t.value) || 100;
        el('[data-fb-shape-size-out]').textContent = Math.round(diagramScale() * 100) + '%';
        if (!sizeFrame) sizeFrame = setTimeout(function () { sizeFrame = 0; refresh(); save(); }, 40);
      }
    });
    root.addEventListener('click', function (ev) {
      var t = ev.target;
      var mobileMore = t.closest('[data-fb-mobile-more]');
      if (mobileMore) {
        var mobileTransport = mobileMore.closest('.fb-transport');
        var mobileOpen = !mobileTransport.classList.contains('is-mobile-more-open');
        mobileTransport.classList.toggle('is-mobile-more-open', mobileOpen);
        mobileMore.setAttribute('aria-expanded', String(mobileOpen));
        mobileMore.textContent = mobileOpen ? 'Less' : 'More';
        scoreNav.refresh();    // the map changes width as Bar #, steps and zoom come and go
        return;
      }
      var rem = t.closest('[data-remove-tune]');
      if (rem) {
        ev.stopPropagation();
        if (rem.dataset.confirm === '1') {
          delete rem.dataset.confirm;
          clearTimeout(Number(rem.dataset.confirmTimer || 0));
          removeImported(rem.getAttribute('data-remove-tune'));
        } else {
          rem.dataset.confirm = '1';
          rem.dataset.origLabel = rem.textContent;
          rem.textContent = 'Confirm?';
          rem.classList.add('is-confirming');
          rem.dataset.confirmTimer = String(setTimeout(function () {
            if (!rem.isConnected) return;
            delete rem.dataset.confirm;
            rem.textContent = rem.dataset.origLabel || '✕';
            rem.classList.remove('is-confirming');
          }, 4000));
        }
        return;
      }
      var prt = t.closest('[data-print-tune]');
      if (prt) {
        ev.stopPropagation();
        var pid = prt.getAttribute('data-print-tune');
        if (pid !== opts.tune) selectTune(pid, true);
        printNotation();
        return;
      }
      var loopAction = t.closest('[data-fb-loop-action]');
      if (loopAction) {
        stop(); hideBarPop();
        var action = loopAction.getAttribute('data-fb-loop-action'), r = loopRange(), b = startBar || r.from;
        if (action === 'clear') { opts.from = 1; opts.to = tune.bars; opts.loop = false; }
        else if (action === 'end' && b < r.from) {
          el('[data-fb-loop-feedback]').textContent = 'Choose an end at or after measure ' + r.from + '.'; return;
        } else {
          opts.loop = true;
          if (action === 'end') opts.to = b;
          else { opts.from = b; opts.to = action === 'start' ? Math.max(b, r.to) : Math.min(tune.bars, b + Number(action) - 1); }
        }
        syncControls(); paintLoop(); save();
        el('[data-fb-loop-feedback]').textContent = action === 'clear' ? 'Loop cleared. Press Play when ready.' : 'Loop set. Press Play when ready.';
        return;
      }
      if (t.closest('[data-fb-selected-shapes]')) {
        stop(); var selected = startBar || loopRange().from;
        showBarPop(selected, barEls[selected]); return;
      }
      var editButton = t.closest('[data-fb-edit-open]');
      if (editButton) {
        if (editButton.getAttribute('aria-expanded') !== 'true') syncChordEditor(startBar || loopRange().from);
        openTools('chords', editButton);
        return;
      }
      if (t.closest('[data-fb-edit-restore]')) { saveChordEdit(true); return; }
      if (t.closest('[data-fb-edit-undo]')) { undoChordEdit(); return; }
      if (t.closest('[data-fb-guitar-diagrams]')) {
        opts.measureShapes = !(opts.posInst === 'guitar' && opts.measureShapes && !opts.saxFingers && opts.sheetView === 'lead');
        opts.posInst = opts.engineInst = 'guitar';
        opts.saxFingers = false; opts.sheetView = 'lead';
        syncControls(); refresh(); renderBarPop(); return;
      }
      var keyStep = t.closest('[data-fb-key-step]');
      if (keyStep) { stepKey(Number(keyStep.getAttribute('data-fb-key-step'))); return; }
      var lvl = t.closest('[data-fb-level]');
      if (lvl) { libLevel = lvl.getAttribute('data-fb-level'); renderLibrary(); return; }
      var has = t.closest('[data-fb-has]');
      if (has) { var hv = has.getAttribute('data-fb-has'); libHas[hv] = !libHas[hv]; renderLibrary(); return; }
      var genre = t.closest('[data-fb-genre]');
      if (genre) { libGenre = genre.getAttribute('data-fb-genre'); renderLibrary(); return; }
      var libView = t.closest('[data-fb-lib-view]');
      if (libView) { opts.libView = libView.getAttribute('data-fb-lib-view'); save(); renderLibrary(); return; }
      var lsort = t.closest('[data-fb-lsort]');
      if (lsort) {
        var col = lsort.getAttribute('data-fb-lsort');
        libListSort = { col: col, dir: libListSort.col === col ? -libListSort.dir : 1 };
        renderLibrary();
        var again = el('[data-fb-lsort="' + col + '"]'); if (again) again.focus();
        return;
      }
      if (t.closest('[data-fb-clear-filters]')) {
        libQuery = libLevel = libGenre = ''; libHas = { lyrics: false, melody: false };
        var search = el('[data-fb-library-search]'); if (search) { search.value = ''; search.focus(); }
        renderLibrary(); return;
      }
      var catToggle = t.closest('[data-fb-cat-toggle]');
      if (catToggle) {
        var panels = catToggle.closest('.fb-lib-cat').querySelectorAll('.fb-library-subgroup');
        var openThem = Array.prototype.some.call(panels, function (d) { return !d.open; });
        panels.forEach(function (d) { d.open = openThem; });
        return;
      }
      var row = !t.closest('button') && t.closest('[data-row-tune]');
      if (row) { row.querySelector('[data-tune]').click(); return; }
      if (t.closest('[data-fb-surprise]')) {
        var matchingTunes = defaultTunes.filter(libMatches);
        var pool = matchingTunes.filter(function (raw) { return raw.id !== opts.tune; });
        if (!pool.length) pool = matchingTunes;
        if (pool.length) {
          root.querySelector('.fb-library-wrap').open = false;
          selectTune(pool[Math.floor(Math.random() * pool.length)].id, true);
        }
        return;
      }
      if (t.closest('[data-fb-print]')) { printNotation(); return; }
      if (t.closest('[data-fb-tab-pick]')) { toggleTabPick(); return; }
      var tabStep = t.closest('[data-fb-tab-step]');
      if (tabStep) { stepTabPosition(Number(tabStep.getAttribute('data-fb-tab-step'))); return; }
      if (t.closest('[data-fb-pin-undo]')) { undoTabPin(); return; }
      var tabOct = t.closest('[data-fb-tab-oct]');
      if (tabOct) { stepTabOctave(Number(tabOct.getAttribute('data-fb-tab-oct'))); return; }
      if (t.closest('[data-fb-pin-clear]')) { clearTabPins(); return; }
      if (onShapePickerClick(t)) return;
      if (t.closest('[data-fb-shapes-reset]')) { resetShapePicks(); return; }
      var vBtn = t.closest('[data-fb-view]');
      if (vBtn) {
        opts.sheetView = vBtn.getAttribute('data-fb-view');
        syncControls();
        renderSheet();
        save();
        return;
      }
      var instBtn = t.closest('[data-engine-inst]');
      if (instBtn) {
        opts.posInst = opts.engineInst = instBtn.getAttribute('data-engine-inst');
        opts.saxFingers = false;
        syncControls();
        showChord(false);
        renderBarPop();
        refresh();
        save();
        return;
      }
      var liveTgl = t.closest('[data-fb-live-toggle]');
      if (liveTgl) {
        opts.showShapes = opts.showShapes === false ? true : false;
        updateLiveShapesToggle();
        save();
        return;
      }
      var tn = t.closest('[data-tune]');
      if (tn && !t.closest('[data-remove-tune], [data-print-tune]')) {
        var categoryWrap = tn.closest('.fb-library-group'); if (categoryWrap) categoryWrap.open = false;
        var libWrap = tn.closest('.fb-library-wrap'); if (libWrap) libWrap.open = false;
        selectTune(tn.getAttribute('data-tune'), true);
        return;
      }
      if (t.closest('[data-fb-import-btn]')) {
        var inp = el('[data-fb-import-input]');
        handleImportText(inp ? inp.value : '');
        return;
      }
      if (t.closest('[data-fb-floating-stop]')) { stop(); return; }
      var clickPattern = t.closest('[data-fb-click-pattern]');
      if (clickPattern) {
        opts.click = clickPattern.getAttribute('data-fb-click-pattern');
        if (opts.click !== 'none') opts.clickPrev = opts.click;
        var clickMenu = clickPattern.closest('details'); if (clickMenu) clickMenu.open = false;
        syncControls(); save(); rebuildLiveClicks(); return;
      }
      if (t.closest('[data-fb-click-toggle]')) {
        if (opts.click === 'none') opts.click = opts.clickPrev && opts.clickPrev !== 'none' ? opts.clickPrev : 'all';
        else { opts.clickPrev = opts.click; opts.click = 'none'; }
        syncControls(); save(); rebuildLiveClicks(); return;
      }
      if (t.closest('[data-fb-pause]')) {
        if (P) {
          var rg = loopRange();
          pausedState = { tuneId: tune.id, bar: Math.max(rg.from, Math.min(rg.to, currentPlayBar || startBar || rg.from)) };
          stop({ keepPaused: true });
        } else if (pausedState && pausedState.tuneId === tune.id) {
          var resumeAt = pausedState.bar;
          pausedState = null;
          startBar = resumeAt;
          play(true);
        }
        return;
      }
      if (t.closest('[data-fb-play]')) { if (P) stop(); else { pausedState = null; play(); } return; }
      if (t.closest('[data-fb-export-midi]')) { exportMidi(); return; }
      if (t.closest('[data-fb-chordplay]')) { playActiveChord(); return; }
      if (t.closest('[data-fb-arpplay]')) { playActiveArpeggio(); return; }
      if (t.closest('[data-fb-progression]')) { playProgression(); return; }
      if (t.closest('[data-fb-tempo-step]')) {
        var v = Math.max(40, Math.min(240, opts.tempo + Number(t.closest('[data-fb-tempo-step]').getAttribute('data-fb-tempo-step'))));
        reanchor(function () { opts.tempo = v; }); if (P) P.spb = 60 / v;
        el('[data-fb-tempo]').value = v; el('[data-fb-tempo-num]').value = v; save(); return;
      }
      var resetBtn = t.closest('[data-fb-reset]');
      if (resetBtn) {
        if (resetBtn.dataset.confirm !== '1') {
          resetBtn.dataset.confirm = '1';
          resetBtn.dataset.origLabel = resetBtn.textContent;
          resetBtn.textContent = 'Confirm restore?';
          resetBtn.classList.add('is-confirming');
          resetBtn.dataset.confirmTimer = String(setTimeout(function () {
            if (!resetBtn.isConnected) return;
            delete resetBtn.dataset.confirm;
            resetBtn.textContent = resetBtn.dataset.origLabel || 'Restore original music';
            resetBtn.classList.remove('is-confirming');
          }, 4000));
          return;
        }
        delete resetBtn.dataset.confirm;
        clearTimeout(Number(resetBtn.dataset.confirmTimer || 0));
        resetBtn.textContent = resetBtn.dataset.origLabel || 'Restore original music';
        resetBtn.classList.remove('is-confirming');
        if (opts.chordEdits) delete opts.chordEdits[tune.id];
        chordUndoStack = chordUndoStack.filter(function (entry) { return entry.tuneId !== tune.id; });
        if (opts.mode === 'changes' && !tune.chords.length) opts.mode = 'score';
        opts.theorySevenths = opts.theoryNinths = opts.theoryApproach = opts.theoryTritone = false;
        opts.theoryInterval = 'off'; opts.melody = 'original'; opts.rhythm = 'written';
        opts.key = tune.raw.key; opts.octave = 0;
        syncControls(); refresh(); syncChordEditor(Number(el('[data-fb-edit-bar]').value)); respin();
        return;
      }
      var step = t.closest('[data-fb-chord-step]');
      if (step) { stepChord(Number(step.getAttribute('data-fb-chord-step'))); return; }
      var chip = t.closest('[data-strip-ci]');
      if (chip) { chordSel = Number(chip.getAttribute('data-strip-ci')); showChord(true); return; }
      var alt = t.closest('[data-alt-ci]');
      if (alt) { applyAlternative(Number(alt.getAttribute('data-alt-ci')), alt.getAttribute('data-alt-text')); return; }
      var chg = t.closest('[data-chg-ci]');
      if (chg) { chordSel = Number(chg.getAttribute('data-chg-ci')); showChord(true); return; }
      var ch = t.closest('.fb-chord');
      if (ch) { chordSel = Number(ch.getAttribute('data-ci')); showChord(true); return; }
      if (t.closest('[data-fb-barpop-close]')) { hideBarPop(); return; }
      if (t.closest('[data-fb-barpop-off]')) { opts.barClick = 'off'; hideBarPop(); syncControls(); save(); return; }
      if (ev.scoreNavigation) return;           // a bar: ScoreNavigation's onSelect has it
      if (barPopBar !== null && !t.closest('[data-fb-barpop]')) hideBarPop();
    });
    // The projected diagram is a control. Hover previews it; click, focus or tap exposes
    // the same arrows. Keep the chooser outside the score SVG so it is never clipped.
    var zoomCard = null, zoomTarget = null, zoomFrame = 0, zoomPinned = false, zoomTimer = 0;
    function hideShapeZoom() {
      clearTimeout(zoomTimer);
      if (zoomTarget) zoomTarget.classList.remove('is-zoom-target');
      zoomTarget = null;
      zoomPinned = false;
      if (zoomCard) zoomCard.hidden = true;
    }
    function shapeChoices(shape) {
      var ci = Number(shape.getAttribute('data-fb-shape-ci'));
      if (shape.hasAttribute('data-fb-sax-midi')) {
        var midi = Number(shape.getAttribute('data-fb-sax-midi'));
        var f = window.FakeBookSax.fingering(midi, saxShapeIndex(midi));
        return { kind: 'sax', at: f.index, count: f.count, label: f.name + ' fingering', detail: f.tip || '', midi: midi };
      }
      var c = view.concertChords[ci];
      if (opts.posInst === 'guitar') {
        var info = shapeListFor(c, ci);
        return { kind: 'guitar', at: Math.max(0, info.list.findIndex(function (x) { return x.id === (info.pickId || info.autoId); })),
          count: info.list.length, label: 'Guitar grip', ci: ci, info: info,
          detail: melodyTopOn() && !info.pickId ? melodyGripDetail(ci) : 'The selected grip is used for this chord throughout the tune.' };
      }
      if (opts.posInst === 'piano') {
        var at = pianoShapeIndex(c), names = ['Suggested voicing', 'Root position', '1st inversion', '2nd inversion', '3rd inversion'];
        return { kind: 'piano', at: at, count: Math.min(5, Q[c.q].iv.length + 1), label: names[at],
          detail: 'The selected inversion is used for this chord throughout the tune.', ci: ci };
      }
      return { kind: 'violin', at: 0, count: 1, label: 'Chord tones', detail: 'First-position tones on the violin.', ci: ci };
    }
    function positionShapeZoom(shape) {
      var r = shape.getBoundingClientRect(), w = zoomCard.offsetWidth, h = zoomCard.offsetHeight;
      zoomCard.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + 'px';
      var preferredTop = r.top - h - 8 >= 8 ? r.top - h - 8 : r.bottom + 8;
      zoomCard.style.top = Math.max(8, Math.min(preferredTop, innerHeight - h - 8)) + 'px';
    }
    function showShapeZoom(shape, pin) {
      var svg = shape.querySelector('svg');
      if (!svg) return hideShapeZoom();
      if (zoomTarget === shape && !pin && zoomCard && !zoomCard.hidden) return;
      clearTimeout(zoomTimer);
      if (!zoomCard) {
        zoomCard = document.createElement('div'); zoomCard.className = 'fb-shape-zoom';
        zoomCard.setAttribute('role', 'group'); zoomCard.setAttribute('aria-label', 'Diagram alternatives');
        zoomCard.addEventListener('pointerenter', function () { clearTimeout(zoomTimer); });
        zoomCard.addEventListener('pointerleave', function () { if (!zoomPinned && !zoomCard.contains(document.activeElement)) hideShapeZoom(); });
        zoomCard.addEventListener('click', function (event) {
          var btn = event.target.closest('[data-fb-shape-step]');
          if (btn) stepProjectedShape(Number(btn.getAttribute('data-fb-shape-step')));
          var alt = event.target.closest('[data-alt-ci]');
          if (alt) {
            var ci = Number(alt.getAttribute('data-alt-ci'));
            applyAlternative(ci, alt.getAttribute('data-alt-text'));
            var again = shapeEls.find(function (x) { return Number(x.getAttribute('data-fb-shape-ci')) === ci; });
            if (again) showShapeZoom(again, true); else hideShapeZoom();
            var first = zoomCard.querySelector('[data-alt-ci]');
            if (first) first.focus({ preventScroll: true });
          }
        });
        document.body.appendChild(zoomCard);
      }
      if (zoomTarget) zoomTarget.classList.remove('is-zoom-target');
      zoomTarget = shape; zoomPinned = zoomPinned || !!pin;
      shape.classList.add('is-zoom-target');
      var choice = shapeChoices(shape), label = shape.querySelector('strong'), big = svg.cloneNode(true);
      big.removeAttribute('style'); big.removeAttribute('width'); big.removeAttribute('height'); big.setAttribute('aria-hidden', 'true');
      zoomCard.innerHTML = '<strong>' + MN.escape(label ? label.textContent : shape.getAttribute('aria-label').split(',')[0]) + '</strong>' +
        '<div class="fb-shape-zoom-art"></div><div class="fb-shape-zoom-nav">' +
        '<button type="button" data-fb-shape-step="-1" aria-label="Previous ' + choice.kind + ' shape"' + (choice.count < 2 ? ' disabled' : '') + '>‹</button>' +
        '<span role="status">' + MN.escape(choice.label + ' · ' + (choice.at + 1) + ' of ' + choice.count) + '</span>' +
        '<button type="button" data-fb-shape-step="1" aria-label="Next ' + choice.kind + ' shape"' + (choice.count < 2 ? ' disabled' : '') + '>›</button></div>' +
        '<p>' + MN.escape(choice.detail) + '</p>' + zoomAlternatives(shape);
      zoomCard.querySelector('.fb-shape-zoom-art').appendChild(big);
      var box = svg.viewBox.baseVal;
      var cardWidth = Math.min(310, Math.max(210, innerWidth * .35, box.width * 3.2));
      zoomCard.style.width = cardWidth + 'px';
      big.style.setProperty('width', Math.min(cardWidth - 28, box.width * Math.min(3.2, 250 / box.height)) + 'px', 'important');
      big.style.setProperty('height', 'auto', 'important');
      zoomCard.hidden = false;
      positionShapeZoom(shape);
    }
    // Under a chord diagram: the same "other chords that fit" as the bar popover, as a compact list.
    function zoomAlternatives(shape) {
      var ci = shape.hasAttribute('data-fb-shape-ci') ? Number(shape.getAttribute('data-fb-shape-ci')) : -1;
      if (ci < 0 || !view || !view.concertChords[ci] || view.concertChords[ci].bar < 1) return '';
      var alts = chordAlternatives(ci);
      if (!alts.length) return '';
      return '<div class="fb-zoom-alts"><p>Try another chord here</p>' + alts.map(function (a) {
        var tag = a.hasMelody ? (melodyTopOn() && a.grip && !a.grip.melodyMissed ? '♪ on top' : '♪ fits') : '';
        return '<button type="button" class="fb-zoom-alt' + (a.hasMelody ? ' has-melody' : '') + '" data-alt-ci="' + ci + '" data-alt-text="' + MN.escape(a.text) + '" title="' + MN.escape(a.why + (a.hasMelody ? '; holds the melody note' : '; does not hold the melody note')) + '">' +
          MN.escape(a.name) + (tag ? ' <em>' + tag + '</em>' : '') + '</button>';
      }).join('') + '</div>';
    }
    function stepProjectedShape(dir) {
      if (!zoomTarget) return;
      var index = shapeEls.indexOf(zoomTarget), choice = shapeChoices(zoomTarget);
      var focusedArrow = zoomCard && zoomCard.contains(document.activeElement);
      if (choice.count < 2) return;
      var next = (choice.at + dir + choice.count) % choice.count;
      if (choice.kind === 'guitar') {
        var c = view.concertChords[choice.ci], picked = choice.info.list[next];
        setPick(c, picked.id); strumShape(picked.frets);
        showChord(false); renderBarPop(); save();
      } else if (choice.kind === 'piano') {
        var chord = view.concertChords[choice.ci], mine = tuneChoices('pianoShapes');
        if (next) mine[chordName(chord)] = next; else delete mine[chordName(chord)];
        view.voicings = voiceChords(view.concertChords, opts.voicing); applyPianoShapes();
        showChord(false); renderBarPop(); save(); respin();
      } else if (choice.kind === 'sax') {
        var picks = tuneChoices('saxShapes');
        if (next) picks[String(choice.midi)] = next; else delete picks[String(choice.midi)];
        save();
      }
      renderSheet();
      var again = shapeEls[index];
      if (again) {
        showShapeZoom(again, true);
        if (focusedArrow) zoomCard.querySelector('[data-fb-shape-step="' + dir + '"]').focus({ preventScroll: true });
        else again.focus({ preventScroll: true });
      }
    }
    sheetEl.addEventListener('click', function (ev) {
      var shape = ev.target.closest && ev.target.closest('.fb-measure-shape');
      if (!shape) return;
      ev.preventDefault(); ev.stopPropagation();
      showShapeZoom(shape, true);
      shape.focus({ preventScroll: true });
    }, true);
    sheetEl.addEventListener('fakebook:before-render', hideShapeZoom);
    // ---- Choose fingerings: click a tab column (or Enter on it) for its chooser; arrows walk the tab.
    sheetEl.addEventListener('click', function (ev) {
      var col = ev.target.closest && ev.target.closest('.fb-tn-pick');
      if (!col) return;
      ev.preventDefault(); ev.stopPropagation();
      var at = col.getAttribute('data-tab-at');
      focusPickCol(col, false);
      if (fingerAt === at) hideFingerPop(false); else showFingerPop(at, false);
    }, true);
    // However a column gets focus, it becomes the tab's one tab stop and the beat the keys act on.
    sheetEl.addEventListener('focusin', function (ev) {
      var col = ev.target.closest && ev.target.closest('.fb-tn-pick');
      if (!col || col.getAttribute('tabindex') === '0') return;
      sheetEl.querySelectorAll('.fb-tn-pick[tabindex="0"]').forEach(function (n) { n.setAttribute('tabindex', '-1'); });
      col.setAttribute('tabindex', '0');
      pickFocusAt = col.getAttribute('data-tab-at');
    });
    sheetEl.addEventListener('keydown', function (ev) {
      var col = ev.target.closest && ev.target.closest('.fb-tn-pick');
      if (!col || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      var at = col.getAttribute('data-tab-at'), k = ev.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Home' || k === 'End') {
        var cols = Array.prototype.slice.call(sheetEl.querySelectorAll('.fb-tn-pick')), i = cols.indexOf(col);
        var to = cols[k === 'Home' ? 0 : k === 'End' ? cols.length - 1 : i + (k === 'ArrowLeft' ? -1 : 1)];
        if (to) focusPickCol(to, true);
      }
      else if (k === 'Enter' || k === ' ') showFingerPop(at, true);
      else if ((k === 'ArrowUp' || k === 'ArrowDown') && ev.shiftKey) octaveTabPin(at, k === 'ArrowUp' ? 1 : -1);
      else if (k === 'ArrowUp' || k === 'ArrowDown') cycleTabPin(at, k === 'ArrowUp' ? 1 : -1);
      else if (k === 'Delete' || k === 'Backspace') { if (tabPinAt(at)) { pickRefocus = 'col'; setTabPin(at, null); } else tabStatus(beatLabel(Number(at)) + ' is not one of your picks.'); }
      else if (k === 'Escape' && fingerAt) hideFingerPop(true);
      else return;
      ev.preventDefault(); ev.stopPropagation();
    });
    var fingerPop = el('[data-fb-fingerpop]');
    if (fingerPop) {
      fingerPop.addEventListener('click', function (ev) {
        var t = ev.target, b;
        ev.stopPropagation();
        if ((b = t.closest('[data-fb-finger-opt]'))) { var c = fingerList[Number(b.getAttribute('data-fb-finger-opt'))]; if (c) { pickRefocus = 'opt'; setTabPin(fingerAt, c.c.f, undefined, c.oct); } return; }
        if (t.closest('[data-fb-finger-close]')) { hideFingerPop(true); return; }
        if (t.closest('[data-fb-finger-auto]')) { pickRefocus = 'opt'; setTabPin(fingerAt, null); return; }
        if ((b = t.closest('[data-fb-finger-step]'))) stepFinger(Number(b.getAttribute('data-fb-finger-step')));
      });
      fingerPop.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); hideFingerPop(true); return; }
        var opt = ev.target.closest('[data-fb-finger-opt]');
        if (!opt || !/^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(ev.key)) { ev.stopPropagation(); return; }
        var all = Array.prototype.slice.call(fingerPop.querySelectorAll('[data-fb-finger-opt]')), i = all.indexOf(opt);
        var to = all[ev.key === 'Home' ? 0 : ev.key === 'End' ? all.length - 1 : i + (/Left|Up/.test(ev.key) ? -1 : 1)];
        ev.preventDefault(); ev.stopPropagation();
        if (!to) return;
        opt.setAttribute('tabindex', '-1'); to.setAttribute('tabindex', '0'); to.focus();
      });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && fingerAt) hideFingerPop(true);
    });
    document.addEventListener('pointerdown', function (ev) {
      if (fingerAt && fingerPop && !fingerPop.contains(ev.target) && !(ev.target.closest && ev.target.closest('.fb-tn-pick'))) hideFingerPop(false);
    });
    sheetEl.addEventListener('focusin', function (ev) {
      var shape = ev.target.closest && ev.target.closest('.fb-measure-shape');
      if (shape) showShapeZoom(shape, true);
    });
    sheetEl.addEventListener('keydown', function (ev) {
      var shape = ev.target.closest && ev.target.closest('.fb-measure-shape');
      if (!shape) return;
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); showShapeZoom(shape, true); stepProjectedShape(ev.key === 'ArrowLeft' ? -1 : 1); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); showShapeZoom(shape, true); }
      else if (ev.key === 'Escape') { hideShapeZoom(); shape.focus({ preventScroll: true }); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && zoomTarget) hideShapeZoom();
    });
    document.addEventListener('pointerdown', function (ev) {
      if (zoomTarget && !zoomTarget.contains(ev.target) && !(zoomCard && zoomCard.contains(ev.target))) hideShapeZoom();
    });
    sheetEl.addEventListener('pointermove', function (ev) {
      if (ev.pointerType === 'touch' || zoomFrame || zoomPinned) return;
      var x = ev.clientX, y = ev.clientY;
      zoomFrame = requestAnimationFrame(function () {
        zoomFrame = 0;
        var hit = null;
        for (var i = 0; i < shapeEls.length && !hit; i++) {
          var r = shapeEls[i].getBoundingClientRect();
          if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && shapeEls[i].querySelector('svg')) hit = shapeEls[i];
        }
        if (hit) showShapeZoom(hit, false); else if (!zoomCard || !zoomCard.matches(':hover')) hideShapeZoom();
      });
    });
    sheetEl.addEventListener('pointerleave', function () { if (!zoomPinned) zoomTimer = setTimeout(function () { if (!zoomCard || !zoomCard.matches(':hover')) hideShapeZoom(); }, 180); });
    addEventListener('scroll', function () { if (!zoomPinned) hideShapeZoom(); }, true);
    // Tune picker keys: "/" opens the picker and jumps to search, Enter plays the first
    // match, and the arrows move between tunes (up/down by row in the card grid).
    var libWrap = root.querySelector('.fb-library-wrap'), libSearch = el('[data-fb-library-search]');
    function libTuneButtons() {
      return Array.from(root.querySelectorAll('[data-fb-library] [data-tune]')).filter(function (b) { return b.offsetParent; });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== '/' || ev.ctrlKey || ev.metaKey || ev.altKey || !libWrap || !libSearch) return;
      var a = document.activeElement;
      if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
      if (!root.isConnected || !root.getClientRects().length) return;
      ev.preventDefault();
      libWrap.open = true;
      libSearch.focus();
      libSearch.select();
    });
    if (libSearch) libSearch.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        var first = libTuneButtons().filter(function (b) { return !b.classList.contains('fb-recent-chip'); })[0];
        if (first) { ev.preventDefault(); first.click(); }
      } else if (ev.key === 'ArrowDown') {
        var list = libTuneButtons();
        if (list.length) { ev.preventDefault(); list[0].focus(); }
      } else if (ev.key === 'Escape' && libSearch.value) {
        ev.preventDefault(); libSearch.value = ''; libQuery = ''; renderLibrary();
      }
    });
    el('[data-fb-library]').addEventListener('toggle', function (ev) {
      var d = ev.target;
      if (!d.matches || !d.matches('.fb-library-subgroup')) return;
      var key = d.getAttribute('data-group-key');
      if (libFiltering) { syncCatToggles(); return; }
      if (d.open) libOpenGroups.add(key); else libOpenGroups.delete(key);
      syncCatToggles();
    }, true);
    el('[data-fb-library]').addEventListener('keydown', function (ev) {
      var cur = ev.target.closest && ev.target.closest('[data-tune]');
      if (!cur || !/^Arrow(Up|Down|Left|Right)$/.test(ev.key)) return;
      var list = libTuneButtons(), i = list.indexOf(cur), next = null;
      if (ev.key === 'ArrowRight') next = list[i + 1];
      else if (ev.key === 'ArrowLeft') next = list[i - 1];
      else {
        var r = cur.getBoundingClientRect(), down = ev.key === 'ArrowDown', best = Infinity;
        list.forEach(function (b) {
          var q = b.getBoundingClientRect(), dy = down ? q.top - r.top : r.top - q.top;
          if (dy < 4) return;
          var score = dy * 1000 + Math.abs(q.left - r.left);
          if (score < best) { best = score; next = b; }
        });
        if (!next && !down && libSearch) next = libSearch;
      }
      if (next) { ev.preventDefault(); next.focus(); next.scrollIntoView({ block: 'nearest' }); }
    });
    var importInp = el('[data-fb-import-input]');
    if (importInp) {
      importInp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleImportText(importInp.value);
        }
      });
    }
    var gotoImport = el('[data-fb-goto-import]');
    if (gotoImport) {
      gotoImport.addEventListener('click', function () {
        var card = el('[data-fb-import-card]');
        if (!card) return;
        root.querySelector('.fb-library-wrap').open = false;
        card.open = true;
        var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        card.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
        // Focusing the paste box pops the on-screen keyboard on iPad/iPhone, and most imports are
        // file picks, not typing. Touch devices land on the card's summary; mice keep the paste box.
        var touch = window.matchMedia && matchMedia('(pointer: coarse)').matches;
        var target = touch ? card.querySelector('summary') : card.querySelector('[data-fb-import-input]');
        if (target) target.focus({ preventScroll: true });
      });
    }
    var fileInp = el('[data-fb-import-file]');
    if (fileInp) {
      fileInp.addEventListener('change', function () {
        var file = fileInp.files && fileInp.files[0];
        if (!file) return;
        importFile(file);
        fileInp.value = '';
      });
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && barPopBar !== null) { hideBarPop(); ev.stopImmediatePropagation(); }
    }, true);
    root.addEventListener('keydown', function (ev) {
      // Arrow keys walk through the chords from the strip or the step buttons.
      if (ev.target.closest && ev.target.closest('[data-fb-chord-strip], [data-fb-chord-step]') &&
          (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'Home' || ev.key === 'End')) {
        ev.preventDefault();
        if (ev.key === 'Home') { chordSel = 0; showChord(true); }
        else if (ev.key === 'End') { chordSel = view.concertChords.length - 1; showChord(true); }
        else stepChord(ev.key === 'ArrowLeft' ? -1 : 1);
        if (ev.target.closest('[data-fb-chord-strip]')) {
          var focusChip = el('[data-strip-ci="' + chordSel + '"]');
          if (focusChip) focusChip.focus({ preventScroll: true });
        }
        return;
      }
      // In a shape card the arrow keys flip through that chord's shapes.
      var spDia = ev.target.closest && ev.target.closest('[data-sp-hear]');
      if (spDia && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) {
        ev.preventDefault();
        var spBtn = spDia.closest('[data-sp-card]').querySelector('[data-sp-step="' + (ev.key === 'ArrowLeft' ? -1 : 1) + '"]');
        if (spBtn && !spBtn.disabled) spBtn.click();
        return;
      }
      var ch = ev.target.closest && ev.target.closest('.fb-chord');
      if (ch && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); chordSel = Number(ch.getAttribute('data-ci')); showChord(true); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== ' ' || ev.target.closest('input, select, textarea, button, [contenteditable], .fb-chord')) return;
      var r = root.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      ev.preventDefault(); if (P) stop(); else play();
    });
    // Bars are background rects under the notes, so find them by position, not by the element hit.
    var drag = null;
    function barAt(x, y) {
      for (var k in barEls) {
        var r = barEls[k].getBoundingClientRect();
        if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return barEls[k];
      }
      return null;
    }
    sheetEl.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'touch' || ev.button !== 0 || ev.shiftKey) return;
      if (ev.target.closest && ev.target.closest('.fb-chord, .fb-measure-shape, .fb-tn-pick')) return;
      var bar = barAt(ev.clientX, ev.clientY);
      if (bar && barOf(bar)) drag = { from: barOf(bar), to: barOf(bar), moved: false };
    });
    sheetEl.addEventListener('pointermove', function (ev) {
      if (!drag || !(ev.buttons & 1)) return;
      var bar = barAt(ev.clientX, ev.clientY);
      if (!bar || !barOf(bar) || barOf(bar) === drag.to) return;
      drag.to = barOf(bar); drag.moved = true;
      var lo = Math.min(drag.from, drag.to), hi = Math.max(drag.from, drag.to);
      Object.keys(barEls).forEach(function (k) { barEls[k].classList.toggle('in-loop', Number(k) >= lo && Number(k) <= hi); });
      ev.preventDefault();
    });
    addEventListener('pointerup', function () {
      if (!drag) return;
      var d = drag; drag = null;
      if (!d.moved) return;
      stop(); hideBarPop();
      opts.from = Math.max(1, Math.min(d.from, d.to)); opts.to = Math.max(d.from, d.to); opts.loop = true; startBar = 0;
      syncControls(); paintLoop(); save();
      el('[data-fb-live]').textContent = 'Loop set: bars ' + opts.from + ' to ' + opts.to + '. Press Play.';
      // The click that ends a drag must not also pick a start bar.
      var swallow = function (e) { e.stopImmediatePropagation(); e.preventDefault(); };
      sheetEl.addEventListener('click', swallow, true);
      setTimeout(function () { sheetEl.removeEventListener('click', swallow, true); }, 0);
    });
    var search = el('[data-fb-library-search]');
    if (search) search.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      ev.preventDefault();
      var first = el('[data-fb-library] .fb-library-group[open] [data-tune]');
      if (first) first.click();
    });
    var lastW = 0, rt = 0;
    new ResizeObserver(function () {
      var w = sheetEl.clientWidth;
      if (Math.abs(w - lastW) < 8) return;
      lastW = w;
      clearTimeout(rt);
      rt = setTimeout(function () {
        // Original Arrangement observes its own width and keeps its own zoom.
        if (!sheetEl.classList.contains('fb-arrangement')) renderSheet();
      }, 120);
    }).observe(sheetEl);
    el('[data-fb-reset-loop]').addEventListener('click', function () { startBar = 0; opts.from = 1; opts.to = tune.bars; syncControls(); paintLoop(); save(); respin(); });
  }

  function initSongComposer() {
    var panel = el('[data-fb-compose-panel]');
    var openBtn = el('[data-fb-compose-open]');
    if (!panel || !openBtn) return;
    var barsWrap = el('[data-fb-compose-bars]');
    var paletteWrap = el('[data-fb-compose-palette]');
    var keySel = el('[data-fb-compose-key]');
    var modeSel = el('[data-fb-compose-mode]');
    var meterSel = el('[data-fb-compose-meter]');
    var styleSel = el('[data-fb-compose-style]');
    var tempoIn = el('[data-fb-compose-tempo]');
    var titleIn = el('[data-fb-compose-title]');
    var composerIn = el('[data-fb-compose-composer]');
    var statusOut = el('[data-fb-compose-status]');
    var draftBars = [
      { chords: 'C', melody: '' },
      { chords: 'Am', melody: '' },
      { chords: 'F', melody: '' },
      { chords: 'G7', melody: '' }
    ];
    var focusedBar = 0;

    function fillKeys() {
      var list = modeSel.value === 'minor' ? MINOR_KEYS : MAJOR_KEYS;
      var cur = keySel.value;
      keySel.innerHTML = list.map(function (k) {
        return '<option value="' + k + '">' + k.replace('b', '♭').replace('#', '♯') + (modeSel.value === 'minor' ? ' minor' : ' major') + '</option>';
      }).join('');
      keySel.value = list.indexOf(cur) >= 0 ? cur : list[0];
    }
    function renderPalette() {
      if (!paletteWrap) return;
      var kObj = parseKey(keySel.value, modeSel.value === 'minor');
      var sig = keySig(kObj);
      var steps = modeSel.value === 'minor'
        ? [[0, 'i', 'm'], [1, 'ii°', 'dim'], [2, 'III', ''], [3, 'iv', 'm'], [4, 'V7', '7'], [5, 'VI', ''], [6, 'VII', '']]
        : [[0, 'I', ''], [1, 'ii', 'm'], [2, 'iii', 'm'], [3, 'IV', ''], [4, 'V7', '7'], [5, 'vi', 'm'], [6, 'vii°', 'dim']];
      var html = steps.map(function (st) {
        var ltr = mod(kObj.l + st[0], 7);
        var acc = keyAcc(sig, ltr);
        var rootTxt = LETTERS[ltr] + ACC[acc] + st[2];
        var rawTok = LETTERS[ltr] + (acc > 0 ? '#' : acc < 0 ? 'b' : '') + st[2];
        return '<button type="button" class="fb-btn fb-btn-small" data-fb-palette-chord="' + MN.escape(rawTok) + '"><small>' + MN.escape(st[1]) + '</small> ' + MN.escape(rootTxt) + '</button>';
      }).join('');
      paletteWrap.innerHTML = html;
    }
    function renderBars() {
      barsWrap.innerHTML = draftBars.map(function (b, i) {
        return '<div class="fb-compose-bar" data-cbar-idx="' + i + '">' +
          '<span class="fb-compose-barnum">Bar ' + (i + 1) + '</span>' +
          '<label class="fb-sr" for="fbComposeChord' + i + '">Bar ' + (i + 1) + ' chords</label>' +
          '<input id="fbComposeChord' + i + '" type="text" data-cbar-chords="' + i + '" value="' + MN.escape(b.chords) + '" placeholder="C G7" />' +
          '<label class="fb-sr" for="fbComposeMel' + i + '">Bar ' + (i + 1) + ' melody (optional)</label>' +
          '<input id="fbComposeMel' + i + '" type="text" data-cbar-mel="' + i + '" value="' + MN.escape(b.melody) + '" placeholder="Melody optional (e.g. C4q D4q E4h)" />' +
          '</div>';
      }).join('');
    }
    fillKeys();
    renderPalette();
    renderBars();

    function setOpen(on) {
      panel.hidden = !on;
      openBtn.setAttribute('aria-expanded', String(on));
      if (on) {
        // The button lives in the tune picker; close it so the composer is what you see.
        var lib = root.querySelector('.fb-library-wrap');
        if (lib) lib.open = false;
        renderPalette(); renderBars();
        titleIn.focus({ preventScroll: true });
        // Scroll once the closed picker has reflowed, or the jump overshoots by its height.
        requestAnimationFrame(function () {
          var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
          panel.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
        });
      }
    }
    openBtn.addEventListener('click', function () { setOpen(panel.hidden); });
    el('[data-fb-compose-close]').addEventListener('click', function () {
      setOpen(false);
      var summary = root.querySelector('.fb-library-wrap > summary');
      (summary || openBtn).focus();
    });
    modeSel.addEventListener('change', function () { fillKeys(); renderPalette(); });
    keySel.addEventListener('change', renderPalette);
    paletteWrap.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-fb-palette-chord]');
      if (!btn) return;
      var tok = btn.getAttribute('data-fb-palette-chord');
      var row = draftBars[focusedBar] || draftBars[0];
      var input = barsWrap.querySelector('[data-cbar-chords="' + focusedBar + '"]');
      var cur = (row.chords || '').trim();
      row.chords = cur && cur.split(/\s+/).length < 4 ? cur + ' ' + tok : tok;
      if (input) input.value = row.chords;
    });
    barsWrap.addEventListener('focusin', function (ev) {
      var row = ev.target.closest('[data-cbar-idx]');
      if (row) focusedBar = Number(row.getAttribute('data-cbar-idx')) || 0;
    });
    barsWrap.addEventListener('input', function (ev) {
      var cIdx = ev.target.getAttribute('data-cbar-chords');
      if (cIdx !== null) draftBars[Number(cIdx)].chords = ev.target.value;
      var mIdx = ev.target.getAttribute('data-cbar-mel');
      if (mIdx !== null) draftBars[Number(mIdx)].melody = ev.target.value;
      statusOut.textContent = '';
    });
    el('[data-fb-compose-addbar]').addEventListener('click', function () {
      if (draftBars.length >= 32) { statusOut.textContent = 'Keep composed charts at 32 bars or fewer.'; return; }
      var last = draftBars[draftBars.length - 1];
      draftBars.push({ chords: (last && last.chords) || 'C', melody: '' });
      focusedBar = draftBars.length - 1;
      renderBars();
    });
    el('[data-fb-compose-delbar]').addEventListener('click', function () {
      if (draftBars.length <= 1) { statusOut.textContent = 'Keep at least 1 bar.'; return; }
      draftBars.pop();
      focusedBar = Math.min(focusedBar, draftBars.length - 1);
      renderBars();
    });
    el('[data-fb-compose-from-tune]').addEventListener('click', function () {
      if (!tune) return;
      titleIn.value = (tune.raw.title || 'My song') + ' (Remix)';
      composerIn.value = tune.raw.composer || 'Student composer';
      modeSel.value = tune.key.minor ? 'minor' : 'major';
      fillKeys();
      keySel.value = chordEditText(noteName(view.writtenKey));
      renderPalette();
      meterSel.value = tune.meter.join('/');
      tempoIn.value = String(opts.tempo || tune.raw.tempo || 110);
      styleSel.value = opts.style || tune.raw.band || 'swing';
      draftBars = [];
      for (var bi = 1; bi <= Math.min(16, tune.bars); bi++) {
        var barChords = view.writtenChords.filter(function (c) { return c.bar === bi; }).map(function (c) { return chordEditText(chordName(c)); }).join(' ');
        draftBars.push({ chords: barChords || keySel.value, melody: '' });
      }
      focusedBar = 0;
      renderBars();
      statusOut.textContent = 'Loaded chord template from ' + tune.raw.title + '.';
    });
    el('[data-fb-compose-save]').addEventListener('click', function () {
      try {
        var mParts = (meterSel.value || '4/4').split('/').map(Number);
        var M = mParts[0] * 4 / mParts[1];
        var tempo = Math.max(40, Math.min(240, Number(tempoIn.value) || 110));
        var fallbackChord = keySel.value + (modeSel.value === 'minor' ? 'm' : '');
        var prevChord = fallbackChord;
        var chordList = draftBars.map(function (b) {
          var txt = chordEditText(b.chords || '');
          if (txt) { prevChord = txt.split(/\s+/).pop().split(':')[0]; return txt; }
          return prevChord;
        });
        var restBar = restBarFor(M);
        var hasCustomMelody = draftBars.some(function (b) { return (b.melody || '').trim().length > 0; });
        var melodyStr = draftBars.map(function (b) { return (b.melody || '').trim() || restBar; }).join(' | ');
        var band = styleSel.value || (mParts[0] === 6 && mParts[1] === 8 ? 'jig' : mParts[0] === 3 ? 'waltz' : 'swing');
        var raw = {
          id: 'compose-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          title: (titleIn.value || '').trim() || 'Untitled composition',
          composer: (composerIn.value || '').trim() || 'Student composer',
          year: 'Original song',
          key: keySel.value || 'C',
          mode: modeSel.value === 'minor' ? 'minor' : 'major',
          meter: mParts,
          tempo: tempo,
          band: band,
          feel: (STYLES[band] && STYLES[band].feel) || 'straight',
          style: (STYLES[band] && STYLES[band].label) || 'Composition',
          level: 'Student song',
          pickup: 0,
          bars: draftBars.length,
          melody: melodyStr,
          chords: chordList.join(' | '),
          chordsOnly: !hasCustomMelody,
          imported: true,
          about: draftBars.length + '-bar original composition written in Fake Book.',
          source: 'Written in Fake Book (browser-local).'
        };
        window.FakeBook.saveTranscription(raw);
        setOpen(false);
      } catch (err) {
        statusOut.textContent = err.message || 'Check your chord names or melody tokens.';
      }
    });
  }

  function consumeSongHandoff() {
    if (!/handoff=1/.test(location.hash)) return false;
    var rawJson = null;
    try { rawJson = localStorage.getItem('classroomos:song-handoff:v1'); } catch (_e) {}
    if (!rawJson) return false;
    try { localStorage.removeItem('classroomos:song-handoff:v1'); } catch (_e) {}
    try {
      var spec = JSON.parse(rawJson);
      var meter = Array.isArray(spec.meter) && spec.meter.length === 2 ? spec.meter.map(Number) : [4, 4];
      var M = meter[0] * 4 / meter[1];
      var chordsArr = Array.isArray(spec.chords) ? spec.chords : String(spec.chords || 'C').split('|').map(function (s) { return s.trim(); });
      if (!chordsArr.length) chordsArr = ['C'];
      var barsCount = Math.max(1, Number(spec.bars) || chordsArr.length);
      var restBar = restBarFor(M);
      var melArr = Array.isArray(spec.melody) ? spec.melody : (typeof spec.melody === 'string' && spec.melody.trim() ? spec.melody.split('|').map(function (s) { return s.trim(); }) : null);
      var melodyStr = melArr ? melArr.join(' | ') : new Array(barsCount).fill(restBar).join(' | ');
      var band = mapBandStyle(spec.style || 'rock', meter);
      var raw = {
        id: 'handoff-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: spec.title || 'Music Lab Idea',
        composer: spec.composer || 'Theory & Instrument Lab',
        year: 'From Theory Lab',
        key: spec.key || 'C',
        mode: spec.mode === 'minor' ? 'minor' : 'major',
        meter: meter,
        tempo: Math.max(40, Math.min(240, Number(spec.tempo) || 100)),
        band: band,
        feel: (STYLES[band] && STYLES[band].feel) || 'straight',
        style: spec.style || (STYLES[band] && STYLES[band].label) || 'Song sketch',
        level: 'Imported',
        pickup: 0,
        bars: barsCount,
        melody: melodyStr,
        chords: chordsArr.map(function (c) { return chordEditText(String(c || 'C')); }).join(' | '),
        chordsOnly: !melArr,
        imported: true,
        about: 'Sent from ' + (spec.from || 'Music Theory Lab') + ' for play-along, arrangement and exploration.',
        source: 'Sent from ' + (spec.from || 'Music Theory Lab') + ' (browser-local).'
      };
      parseTune(raw);
      importedTunes.push(raw);
      saveImports();
      tunes = defaultTunes.concat(importedTunes);
      renderLibrary();
      selectTune(raw.id, true);
      importFeedback('Loaded “' + raw.title + '” from ' + (spec.from || 'Music Theory Lab') + '.', false);
      return true;
    } catch (_err) {
      return false;
    }
  }

  /* ================================================================ boot */
  radios(el('[data-fb-melody]'), 'fb-melody', MELODY, opts.melody);
  radios(el('[data-fb-rhythm]'), 'fb-rhythm', RHYTHM, opts.rhythm);
  radios(el('[data-fb-voicing]'), 'fb-voicing', VOICING, opts.voicing);
  el('[data-fb-notation-voicing]').innerHTML = Object.keys(VOICING).map(function (key) { return '<option value="' + key + '">' + VOICING[key].label + '</option>'; }).join('');
  el('[data-fb-instr]').innerHTML = Object.keys(INSTR).map(function (k) { return '<option value="' + k + '">' + INSTR[k].label + '</option>'; }).join('');

  Promise.all([fetch(DATA_URL).then(function (r) { return r.json(); }), loadImports()]).then(function (loaded) {
    var data = loaded[0];
    defaultTunes = data.tunes;
    var availableCategories = new Set(defaultTunes.map(libraryCategory));
    libraryCategories = Array.from(new Set(LIBRARY_CATEGORIES.concat(Array.from(availableCategories))))
      .filter(function (category) { return availableCategories.has(category); });
    importedTunes = loaded[1];
    tunes = defaultTunes.concat(importedTunes);
    renderLibrary();
    bind();
    initSongComposer();
    if (!consumeSongHandoff()) {
      var startId = (location.hash.match(/tune=([\w-]+)/) || [])[1] || opts.tune;
      if (!tunes.some(function (x) { return x.id === startId; })) startId = tunes[0].id;
      var practice = new URLSearchParams(location.hash.slice(1));
      selectTune(startId, practice.has('bars') || startId !== opts.tune || !opts.key, practice);
    }
    root.classList.add('is-ready');
    window.addEventListener('hashchange', function () {
      if (/handoff=1/.test(location.hash) && consumeSongHandoff()) return;
      var id = (location.hash.match(/tune=([\w-]+)/) || [])[1];
      var params = new URLSearchParams(location.hash.slice(1));
      if (id && (id !== opts.tune || params.has('bars')) && tunes.some(function (x) { return x.id === id; })) selectTune(id, true, params);
    });
  }).catch(function (err) {
    sheetEl.innerHTML = '<p class="fb-error">The tune library could not load (' + MN.escape(err.message) + '). Open this page from the class site or a local server.</p>';
  });

  // Exposed for tests and for other lessons that want to reuse the tune engine.
  window.FakeBook = {
    stop: stop,
    // Read-only lesson adapter: use the same parser, spelling and labels as the sheet.
    lessonLibrary: function () { return tunes.map(function (raw) { return { id: raw.id, title: raw.title, key: raw.key, mode: raw.mode }; }); },
    lessonChart: function (id, targetKey) {
      var raw = tunes.find(function (item) { return item.id === id; });
      if (!raw) throw new Error('Choose a registered tune.');
      var parsed = parseTune(raw), key = parseKey(targetKey || raw.key, raw.mode === 'minor');
      var sh = shiftBetween(parsed.key, key), flat = keySig(key) < 0;
      var chords = parsed.chords.map(function (c) {
        var copy = Object.assign({}, c);
        copy.root = shiftPitch(pitch(c.root.l + 28, c.root.a), sh.letters, sh.semis, flat);
        if (Math.abs(copy.root.a) > 1) copy.root = respell(copy.root.midi, flat);
        if (c.bass) {
          copy.bass = shiftPitch(pitch(c.bass.l + 28, c.bass.a), sh.letters, sh.semis, flat);
          if (Math.abs(copy.bass.a) > 1) copy.bass = respell(copy.bass.midi, flat);
        }
        return { bar: c.bar, beats: c.dur, letters: chordName(copy), roman: functionName(copy, key, 'roman'), nashville: functionName(copy, key, 'nashville'), notes: chordTones(copy).map(function (tone) { return 60 + tone.pc; }) };
      });
      return { title: raw.title, key: keyLabel(key), meter: raw.meter, pickup: raw.pickup || 0, bars: parsed.bars, source: raw.source || '', chords: chords };
    },
    saveTranscription: function (raw) {
      if (!root.classList.contains('is-ready')) throw new Error('The tune library is still loading. Try again in a moment.');
      parseTune(raw);
      importedTunes = importedTunes.filter(function (x) { return x.id !== raw.id; });
      addImports([raw], 'Saved manual transcription “' + raw.title + '”.');
      return raw.id;
    },
    parseTune: parseTune, melody: MELODY, rhythm: RHYTHM, voiceChords: voiceChords, chordTones: chordTones,
    shiftBetween: shiftBetween, shiftKey: shiftKey, keySig: keySig, parseKey: parseKey, decompose: decompose, layoutBars: layoutBars,
    songToTune: songToTune, musicxmlToTune: musicxmlToTune, importText: handleImportText, importFile: importFile, removeImport: removeImported,
    state: function () { return { opts: opts, tune: tune, view: view, playing: !!P }; },
    // What is actually saved, after any pending writes.
    savedImports: function () {
      return importSaves.then(function () {
        if (!importsInLocalStorage) return importStore().then(parseImportList);
        try { return parseImportList(localStorage.getItem(IMPORT_STORE)); } catch (e) { return []; }
      });
    }
  };
})();
