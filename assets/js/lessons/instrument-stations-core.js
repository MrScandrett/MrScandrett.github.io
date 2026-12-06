/* instrument-stations-core.js: the cross-reference behind instrument lesson stations.
 * DOM-free (tests/instrument-stations.test.mjs). A station is { id, label, heading, text }; this file
 * tags each with the music concepts it teaches and ranks which other stations and tools connect to it.
 *
 *   tag(station)                 → ['scales', 'intervals', …]  (heading hits count triple)
 *   related(stations, id, n)     → the n stations sharing the rarest concepts with this one
 *   index(stations)              → [{ concept, ids }] every concept on the page and where it is taught
 *   brief(text, max)             → the first sentence, cut to max characters
 *   emblems(stations)            → one icon name per station, none repeated; iconSvg(name) draws it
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

  /* ---------- station emblems ----------
     One drawn icon per station (24-unit line art in currentColor), so a station's emblem says what it
     is about and no two stations on one board share one. TOPICS is matched against the station's label
     in order; a station takes the first of its candidates no earlier station has claimed, then its
     stage's spares, then SPARE. */
  var D = 'fill="currentColor" stroke="none"';
  var ICONS = {
    keyboard: '<rect x="2.5" y="5" width="19" height="14" rx="1.5"/><path d="M6.3 13v6M10.1 13v6M13.9 5v14M17.7 13v6"/><rect x="5.1" y="5" width="2.4" height="8" rx=".4" ' + D + '/><rect x="8.9" y="5" width="2.4" height="8" rx=".4" ' + D + '/><rect x="16.5" y="5" width="2.4" height="8" rx=".4" ' + D + '/>',
    fretboard: '<rect x="2.5" y="7" width="19" height="10" rx="1"/><path d="M8 7v10M13 7v10M17.5 7v10"/><path d="M2.5 10.3h19M2.5 13.7h19" stroke-width="1"/><circle cx="10.5" cy="12" r="1.3" ' + D + '/>',
    magnifier: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3 21 21"/><path d="M8 10.5a2.5 2.5 0 0 1 2.5-2.5"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
    bow: '<path d="M4 20 20 4"/><path d="M6.5 21 21 6.5" stroke-width="1"/><path d="M3 18.5 5.5 21M18.5 3 21 5.5"/>',
    bridge: '<path d="M3.5 9.5c4-2.5 13-2.5 17 0l-2.3 3.3c-.8 1.2-.8 2.6.1 3.7V20h-3.6v-2.2a2.7 2.7 0 0 0-5.4 0V20H5.7v-3.5c.9-1.1.9-2.5.1-3.7z"/>',
    fork: '<path d="M8.5 3v8a3.5 3.5 0 0 0 7 0V3"/><path d="M12 14.5V21"/><path d="M9.5 21h5"/>',
    gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5.5"/><path d="M12 9v1.5M7 11.5l1 1M17 11.5l-1 1"/><circle cx="12" cy="17" r="1.2" ' + D + '/>',
    droplet: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5"/>',
    wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12C12 8 9 5.5 5 5.5c0 4 3 6.5 7 6.5z"/><path d="M12 14.5c0-3.5 2.5-6 6.5-6 0 3.5-2.5 6-6.5 6z"/><path d="M8 21h8"/>',
    headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="4.5" height="8" rx="2"/><rect x="16.5" y="12" width="4.5" height="8" rx="2"/>',
    speaker: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18.2 6.5a7.5 7.5 0 0 1 0 11"/>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3"/><path d="M3.5 4v4.5H8"/><path d="M12 7.5V12l3 2"/>',
    tab: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><text x="12" y="15.1" text-anchor="middle" font-size="7.4" font-weight="800" font-family="system-ui, sans-serif" ' + D + '>TAB</text>',
    numbers: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><text x="12" y="15.2" text-anchor="middle" font-size="7.6" font-weight="800" font-family="system-ui, sans-serif" letter-spacing=".4" ' + D + '>123</text>',
    staff: '<path d="M2.5 6h19M2.5 9h19M2.5 12h19M2.5 15h19M2.5 18h19" stroke-width="1"/><ellipse cx="12" cy="15" rx="2.5" ry="1.8" transform="rotate(-20 12 15)" ' + D + '/><path d="M14.3 14.4V4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    pads: '<path d="M9 2.5h6v19H9z" stroke-width="1"/><circle cx="12" cy="6.5" r="2.3"/><circle cx="12" cy="12" r="2.3" ' + D + '/><circle cx="12" cy="17.5" r="2.3"/>',
    arrows: '<path d="M7 4v15M3.8 15.8 7 19l3.2-3.2"/><path d="M17 20V5M13.8 8.2 17 5l3.2 3.2"/>',
    sharp: '<path d="M9.5 3.5v17M14.5 3.5v17"/><path d="M5.5 10.5 18.5 7M5.5 17 18.5 13.5" stroke-width="2.6"/>',
    intervals: '<ellipse cx="7" cy="17.5" rx="2.7" ry="2" transform="rotate(-20 7 17.5)" ' + D + '/><ellipse cx="17" cy="7.5" rx="2.7" ry="2" transform="rotate(-20 17 7.5)" ' + D + '/><path d="M9.5 15 14.5 10" stroke-dasharray="1.6 1.8"/><path d="M3 21.5h18" stroke-width="1"/>',
    contrast: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" ' + D + '/>',
    triad: '<ellipse cx="10" cy="18" rx="2.8" ry="2" transform="rotate(-20 10 18)" ' + D + '/><ellipse cx="10" cy="12" rx="2.8" ry="2" transform="rotate(-20 10 12)" ' + D + '/><ellipse cx="10" cy="6" rx="2.8" ry="2" transform="rotate(-20 10 6)" ' + D + '/><path d="M12.7 17.4V2.5"/>',
    wand: '<path d="M4 20 14.5 9.5"/><path d="M14.5 9.5l2 2-2-2 2-2"/><path d="M18 3v3.5M16.25 4.75h3.5M20.5 10v2.5M19.25 11.25h2.5M10.5 3v2.5M9.25 4.25h2.5"/>',
    route: '<circle cx="5" cy="18" r="2.2"/><circle cx="12" cy="6.5" r="2.2"/><circle cx="19" cy="16" r="2.2" ' + D + '/><path d="M6.2 16.1 10.8 8.4M13.3 8.3 17.7 14.2"/>',
    layers: '<path d="M12 3 3 7.5l9 4.5 9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5 12 21l9-4.5"/>',
    stairs: '<path d="M3 20.5h4v-4h4v-4h4v-4h4v-4h2"/><circle cx="5" cy="13.5" r="1.3" ' + D + '/><circle cx="13" cy="5.5" r="1.3" ' + D + '/>',
    slur: '<path d="M4 13.5c3-6.5 13-6.5 16 0"/><circle cx="5" cy="18" r="1.6" ' + D + '/><circle cx="12" cy="18" r="1.6" ' + D + '/><circle cx="19" cy="18" r="1.6" ' + D + '/>',
    dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
    metronome: '<path d="M8.5 3h7l4 18h-15z"/><path d="M12 17 16.5 5.5"/><path d="M6 15h12"/>',
    backbeat: '<path d="M5 19v-4M10 19V6M15 19v-4M20 19V6"/><path d="M8 4.5l2-1.5 2 1.5M18 4.5l2-1.5 2 1.5" stroke-width="1.4"/><path d="M2.5 21h19" stroke-width="1"/>',
    drum: '<ellipse cx="12" cy="9" rx="8" ry="3"/><path d="M4 9v7.5c0 1.7 3.6 3 8 3s8-1.3 8-3V9"/><path d="M8 3.5 11 8M16 3.5 13 8"/>',
    sticks: '<path d="M4.5 3.5l15 15M19.5 3.5l-15 15"/><circle cx="20" cy="19.5" r="1.7" ' + D + '/><circle cx="4" cy="19.5" r="1.7" ' + D + '/>',
    burst: '<path d="M12 2.5v3.5M12 18v3.5M2.5 12H6M18 12h3.5M5.3 5.3l2.4 2.4M16.3 16.3l2.4 2.4M5.3 18.7l2.4-2.4M16.3 7.7l2.4-2.4"/><circle cx="12" cy="12" r="3"/>',
    play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.3v7.4l6.2-3.7z" ' + D + '/>',
    playlist: '<path d="M3 6h11M3 11h11M3 16h7"/><ellipse cx="16.3" cy="17.5" rx="2.4" ry="1.8" ' + D + '/><path d="M18.7 17.5V7.5l2.8 1.2"/>',
    note: '<ellipse cx="8.5" cy="17.5" rx="3" ry="2.2" transform="rotate(-20 8.5 17.5)" ' + D + '/><path d="M11.3 16.8V4l7 3"/>',
    thought: '<path d="M4 4.5h16v11.5H9.5L4 20.5z"/><path d="M8 8.5h8M8 12h5"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5.2-6.2"/>',
    medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.6 10.6 6 3h4l2 4.5L14 3h4l-2.6 7.6"/><path d="M12 12.6l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z" ' + D + '/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6" ' + D + '/>',
    book: '<path d="M3.5 5.5C6 4 9.5 4 12 5.5 14.5 4 18 4 20.5 5.5v13.5c-2.5-1.5-6-1.5-8.5 0-2.5-1.5-6-1.5-8.5 0z"/><path d="M12 5.5V19"/>',
    clipboard: '<rect x="5" y="4.5" width="14" height="17" rx="2"/><path d="M9 3h6v3H9z"/><path d="M8.5 11l1.5 1.5 2.5-3M14.5 11H16M8.5 16.5l1.5 1.5 2.5-3M14.5 16.5H16"/>',
    pencil: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>',
    wave: '<path d="M2.5 12c2-5 3.5-5 5 0s3 5 4.5 0 3-5 4.5 0 3 5 5 0"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    blocks: '<rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><rect x="8" y="3" width="8" height="8" rx="1"/>',
    flag: '<path d="M5 21V4h12l-2.5 4.5L17 13H5"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8-5.3-2.8-5.3 2.8 1-5.8-4.2-4.1 5.9-.9z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
    bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    folder: '<path d="M3 6.5h6l2 2h10V19H3z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5M12 14.5V21M3 12h6.5M14.5 12H21M5.6 5.6l4.6 4.6M13.8 13.8l4.6 4.6M5.6 18.4l4.6-4.6M13.8 10.2l4.6-4.6" stroke-width="1.2"/>',
    columns: '<path d="M3 20.5h18M4.5 18V9M9.5 18V9M14.5 18V9M19.5 18V9"/><path d="M3 7l9-4 9 4z"/>'
  };
  var TOPICS = [
    [/listen|ear training/i, ['headphones']],
    [/modes in the wild/i, ['triad', 'route']],
    [/^play$/i, ['keyboard', 'play']],
    [/keyboard/i, ['keyboard']],
    [/\bkeys\b/i, ['pads', 'keyboard']],
    [/string|fret/i, ['fretboard']],
    [/first sound/i, ['sprout']],
    [/parts|anatomy/i, ['magnifier']],
    [/\bhand|\bhold|grip|posture/i, ['hand']],
    [/\bbow/i, ['bow']],
    [/bridge/i, ['bridge']],
    [/tun(e|ing)|temperament/i, ['fork', 'gauge']],
    [/care|clean/i, ['droplet']],
    [/set ?up|assembl/i, ['wrench', 'sliders']],
    [/sound/i, ['speaker', 'wave']],
    [/histor|timeline/i, ['history']],
    [/\btab\b/i, ['tab']],
    [/numbers/i, ['numbers']],
    [/think/i, ['bulb']],
    [/read|notation|staff/i, ['staff', 'eye']],
    [/transpos/i, ['arrows']],
    [/why the notes|sharp|flat|accidental/i, ['sharp']],
    [/interval/i, ['intervals']],
    [/chord types?|major|minor/i, ['contrast']],
    [/assistant/i, ['wand']],
    [/route|progression/i, ['route']],
    [/voicing|inversion/i, ['layers']],
    [/triad|chord/i, ['triad']],
    [/melakarta|wheel|cycle|circle/i, ['wheel']],
    [/church|boethius/i, ['columns']],
    [/genera|tetrachord/i, ['sliders']],
    [/seven modes|bright/i, ['contrast']],
    [/ethos|place|world|wild/i, ['globe']],
    [/scale|pattern|mode|species/i, ['stairs']],
    [/touch|coordination|legato/i, ['slur']],
    [/technique|exercise|hanon|drill/i, ['dumbbell']],
    [/backbeat/i, ['backbeat']],
    [/beat|rhythm|tempo|count/i, ['metronome']],
    [/rudiment|sticking/i, ['sticks']],
    [/\bfills?\b/i, ['burst']],
    [/next|song|repertoire|bank|pieces/i, ['playlist']],
    [/\bplay|piece|perform/i, ['play']],
    [/reflect/i, ['thought']],
    [/show what|learned|quiz/i, ['medal']],
    [/check|review/i, ['check']],
    [/take-?home|handout/i, ['home']],
    [/goal|material|extension/i, ['target']],
    [/vocab|glossary|terms|words/i, ['book']],
    [/practi[cs]e/i, ['clipboard']],
    [/compose|write/i, ['pencil']],
    [/drum/i, ['drum']]
  ];
  var STAGE_SPARES = {
    meet: ['magnifier', 'compass', 'speaker'], setup: ['wrench', 'sliders', 'hand'], read: ['staff', 'eye'],
    build: ['blocks', 'layers', 'triad'], play: ['note', 'play', 'playlist'], check: ['check', 'flag', 'medal', 'thought'],
    reference: ['bookmark', 'info', 'folder', 'book']
  };
  var SPARE = ['star', 'compass', 'info', 'folder', 'flag', 'bookmark', 'eye', 'note', 'blocks', 'wave', 'globe', 'pencil', 'sliders'];
  /* Candidate emblems for one station, best first. */
  function emblemsFor(station) {
    var label = String(station.label || '');
    var out = [];
    TOPICS.forEach(function (t) { if (t[0].test(label)) out = out.concat(t[1]); });
    return out.concat(STAGE_SPARES[station.stage] || [], SPARE);
  }
  /* One emblem per station, none repeated (as long as the icons last). */
  function emblems(stations) {
    var used = {};
    var allIcons = Object.keys(ICONS);
    return stations.map(function (s, i) {
      var pick = emblemsFor(s).concat(allIcons).find(function (name) { return !used[name]; }) || 'station-' + (i + 1);
      used[pick] = true;
      return pick;
    });
  }
  function iconSvg(name, cls) {
    var numbered = /^station-(\d+)$/.exec(name);
    var drawing = numbered
      ? '<circle cx="12" cy="12" r="10"/><text x="12" y="15.5" text-anchor="middle" font-size="10" ' + D + '>' + numbered[1] + '</text>'
      : ICONS[name] || ICONS.note;
    return '<svg class="' + (cls || 'ist-icon') + '" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + drawing + '</svg>';
  }

  var api = { STAGES: STAGES, CONCEPTS: CONCEPTS, concept: function (id) { return BY_ID[id] || null; }, tag: tag, related: related, index: index, brief: brief,
    ICONS: ICONS, emblemsFor: emblemsFor, emblems: emblems, iconSvg: iconSvg };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.InstrumentStationsCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
