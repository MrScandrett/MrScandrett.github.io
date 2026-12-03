/* instrument-stations-core.js: the cross-reference behind instrument lesson stations.
 * DOM-free (tests/instrument-stations.test.mjs). A station is { id, label, heading, text }; this file
 * tags each with the music concepts it teaches and ranks which other stations and tools connect to it.
 *
 *   tag(station)                 → ['scales', 'intervals', …]  (heading hits count triple)
 *   related(stations, id, n)     → the n stations sharing the rarest concepts with this one
 *   index(stations)              → [{ concept, ids }] every concept on the page and where it is taught
 *   brief(text, max)             → the first sentence, cut to max characters
 */
(function (root) {
  'use strict';

  var STAGES = [
    { id: 'meet', icon: '🔍', name: 'Meet' },
    { id: 'setup', icon: '🤲', name: 'Set up' },
    { id: 'read', icon: '🎼', name: 'Read' },
    { id: 'build', icon: '🧱', name: 'Build' },
    { id: 'play', icon: '🎶', name: 'Play' },
    { id: 'check', icon: '✅', name: 'Check' },
    { id: 'reference', icon: '📚', name: 'Reference' }
  ];

  // Patterns are matched case-insensitively against a station's heading and its text.
  var CONCEPTS = [
    { id: 'sound', label: 'How sound is made', re: 'vibrat\\w*|frequenc\\w*|air column|resonat\\w*|overtones?|harmonic series|hertz|\\bHz\\b' },
    { id: 'parts', label: 'Parts of the instrument', re: 'anatomy|parts of|\\bbridge\\b|soundboard|fingerboard|mouthpiece|ligature|tuning pegs?|hammers?|dampers?|drumheads?|\\bshells?\\b|\\btines?\\b' },
    { id: 'posture', label: 'Posture & hold', re: 'posture|\\bhold(ing)?\\b|\\bgrip\\b|hand position|curved fingers|embouchure|relax\\w*|tension' },
    { id: 'tuning', label: 'Tuning', re: '\\btun(e|es|ed|ing|er)\\b|in tune|standard tuning' },
    { id: 'fingers', label: 'Finger numbers & fingering', re: 'finger numbers?|fingerings?|thumb is 1|\\bfinger [1-5]\\b' },
    { id: 'notes', label: 'Note names', re: 'note names?|musical alphabet|letter names?|middle C|\\bA[–-]G\\b' },
    { id: 'staff', label: 'Staff & clefs', re: '\\bstaff\\b|\\bstaves\\b|\\bclefs?\\b|treble|ledger lines?|lines and spaces|notation' },
    { id: 'tab', label: 'Tab & chord boxes', re: '\\btab(lature)?\\b|chord (box|diagram|chart)s?' },
    { id: 'rhythm', label: 'Beat, rhythm & tempo', re: '\\bbeats?\\b|rhythms?|tempo|\\bBPM\\b|metronome|quarter notes?|eighth notes?|sixteenth' },
    { id: 'meter', label: 'Time signatures & counting', re: 'time signatures?|\\bmeter\\b|downbeat|\\bmeasures?\\b|count(ing)? (aloud|out)|1 & 2 &|1 e & a' },
    { id: 'steps', label: 'Half steps & whole steps', re: 'half[- ]steps?|whole[- ]steps?|semitones?|whole tones?' },
    { id: 'accidentals', label: 'Sharps & flats', re: '\\bsharps?\\b|\\bflats?\\b|accidentals?|enharmonic|♯|♭' },
    { id: 'octave', label: 'Octaves', re: 'octaves?' },
    { id: 'intervals', label: 'Intervals', re: 'intervals?|\\b(minor|major|perfect) (2nd|3rd|4th|5th|6th|7th|second|third|fourth|fifth|sixth|seventh)s?|tritone' },
    { id: 'scales', label: 'Scales', re: '\\bscales?\\b|pentatonic|chromatic' },
    { id: 'modes', label: 'Modes', re: '\\bmodes?\\b|dorian|mixolydian|lydian|phrygian|aeolian|locrian|ionian' },
    { id: 'keys', label: 'Keys & key signatures', re: 'key signatures?|\\bin the key of\\b|\\btonic\\b|\\bkey of [A-G]' },
    { id: 'chords', label: 'Chords', re: '\\bchords?\\b' },
    { id: 'triads', label: 'Triads', re: '\\btriads?\\b|root position' },
    { id: 'sevenths', label: 'Seventh chords', re: 'seventh chords?|\\bmaj7\\b|\\bm7\\b|dominant seventh|7th chords?' },
    { id: 'arpeggios', label: 'Arpeggios & broken chords', re: 'arpeggi\\w*|broken chords?' },
    { id: 'voicings', label: 'Inversions & voicings', re: 'inversions?|voicings?|voice leading' },
    { id: 'progressions', label: 'Chord progressions', re: 'progressions?|\\bI[–-]IV[–-]V\\b|\\bii[–-]V\\b|twelve-bar|12-bar|cadences?' },
    { id: 'melody', label: 'Melody & phrasing', re: 'melod\\w*|phras\\w*|legato|staccato|articulat\\w*' },
    { id: 'dynamics', label: 'Dynamics & touch', re: 'dynamics?|\\bforte\\b|crescendo|decrescendo|loud and soft|soft and loud|velocity|\\btouch\\b|accents?' },
    { id: 'technique', label: 'Technique & exercises', re: 'technique|exercises?|\\bdrills?\\b|warm[- ]?ups?|hanon|[ée]tudes?' },
    { id: 'rudiments', label: 'Rudiments & sticking', re: 'rudiments?|paradiddles?|sticking|\\bflams?\\b|single strokes?|double strokes?' },
    { id: 'groove', label: 'Grooves, backbeat & fills', re: 'grooves?|backbeat|\\bfills?\\b' },
    { id: 'transposing', label: 'Transposing', re: 'transpos\\w*|concert pitch|written pitch|concert [A-G]' },
    { id: 'ear', label: 'Ear training & listening', re: 'by ear|ear training|listen (for|to)|\\bsing\\b' },
    { id: 'history', label: 'History & players', re: 'histor\\w*|invent\\w*|centur\\w*|\\b1[5-9]\\d0s\\b' },
    { id: 'practice', label: 'Practice habits', re: 'practi[cs]e (plan|routine|ritual|log|list)|daily practi[cs]e|minutes a day|slow practi[cs]e|practi[cs]e list' }
  ];
  CONCEPTS.forEach(function (c) { c.rx = new RegExp(c.re, 'giu'); });
  var BY_ID = {};
  CONCEPTS.forEach(function (c) { BY_ID[c.id] = c; });

  function hits(rx, text) {
    rx.lastIndex = 0;
    var n = 0;
    while (rx.exec(text) && n < 8) n++;
    return n;
  }
  /* A concept counts when the heading names it, or the text mentions it three or more times
     (two for short stations, so a 60-word station can still be about something). */
  function tag(station) {
    var heading = String(station.heading || '') + ' ' + String(station.label || '');
    var text = String(station.text || '');
    var need = text.length < 900 ? 2 : 3;
    return CONCEPTS.filter(function (c) {
      var score = Math.min(3, hits(c.rx, heading)) * 3 + Math.min(4, hits(c.rx, text));
      return score >= need;
    }).map(function (c) { return c.id; });
  }

  function weights(stations) {
    var df = {}, n = stations.length || 1;
    stations.forEach(function (s) { (s.concepts || []).forEach(function (c) { df[c] = (df[c] || 0) + 1; }); });
    var w = {};
    Object.keys(df).forEach(function (c) { w[c] = Math.log(1 + n / df[c]); });
    return w;
  }
  /* Stations sharing the rarest concepts first; ties keep page order. */
  function related(stations, id, count) {
    var me = stations.filter(function (s) { return s.id === id; })[0];
    if (!me) return [];
    var w = weights(stations), mine = me.concepts || [];
    return stations
      .filter(function (s) { return s.id !== id; })
      .map(function (s, i) {
        var shared = (s.concepts || []).filter(function (c) { return mine.indexOf(c) !== -1; });
        var score = shared.reduce(function (a, c) { return a + (w[c] || 0); }, 0);
        return { station: s, shared: shared, score: score, i: i };
      })
      .filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score || a.i - b.i; })
      .slice(0, count || 4);
  }
  /* Every concept on the page, in CONCEPTS order, with the stations that teach it. */
  function index(stations) {
    return CONCEPTS.map(function (c) {
      return { concept: c, ids: stations.filter(function (s) { return (s.concepts || []).indexOf(c.id) !== -1; }).map(function (s) { return s.id; }) };
    }).filter(function (row) { return row.ids.length; });
  }
  function brief(text, max) {
    max = max || 110;
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    var m = /^(.+?[.!?])(\s|$)/.exec(t);
    var s = m && m[1].length >= 24 ? m[1] : t;
    return s.length > max ? s.slice(0, max - 1).replace(/[\s,;:–-]+\S*$/, '') + '…' : s;
  }

  var api = { STAGES: STAGES, CONCEPTS: CONCEPTS, concept: function (id) { return BY_ID[id] || null; }, tag: tag, related: related, index: index, brief: brief };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.InstrumentStationsCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
