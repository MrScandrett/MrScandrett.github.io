/* guitar-guides-techniques.js: the Techniques guides, and the one list of techniques behind them. No DOM; tested in Node.
 *
 * TECHNIQUES feeds the Techniques and Definitions sheet and the cards you can hear in #techniques (guitar-techniques.js).
 * strings: the strings its little tab shows. cols: what it prints, [string, fret, text if it isn't the fret], stacked when a column has several.
 * play: what you hear, { t, s, f, d, g, to, vib, fx } in seconds. to: [[when, half steps from f, how long the move takes]] moves a ringing
 * note without picking again; fx: 'mute' | 'dead' | 'bell' | 'squeal'. plain: also offer the same notes picked the ordinary way.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./guitar-guides-core.js'));
  else factory(root.GuitarGuides);
}(typeof self !== 'undefined' ? self : this, function (G) {
  'use strict';

  var word = function (x, y, t) { return '<text class="t-mark" x="' + x + '" y="' + y + '" text-anchor="middle">' + t + '</text>'; };
  var line = function (d, dash) { return '<path class="t-line"' + (dash ? ' stroke-dasharray="4 3"' : '') + ' d="' + d + '"/>'; };
  var arc = function (a, b, y) { return line('M' + (a + 4) + ' ' + y + 'Q' + (a + b) / 2 + ' ' + (y - 7) + ' ' + (b - 4) + ' ' + y); };
  var wave = function (x, y, n) { return line('M' + x + ' ' + y + 'q3-5 6 0' + Array(n || 5).join('t6 0')); };
  var down = function (x) { return line('M' + (x - 3.5) + ' 10v-7h7v7'); }, up = function (x) { return line('M' + (x - 3.5) + ' 3l3.5 7l3.5-7'); };
  var strokes = function (list) { return function (x) { return list.split('').map(function (c, i) { return c === 'D' ? down(x[i]) : c === 'U' ? up(x[i]) : ''; }).join(''); }; };
  var letters = function (list) { return function (x) { return list.split(' ').map(function (c, i) { return word(x[i], 10, c); }).join(''); }; };
  var dashes = function (text, from) { return function (x) { return word(x[0], 10, text) + line('M' + (x[0] + from) + ' 7H' + (x[x.length - 1] + 7) + 'v4', true); }; };

  /* A few strings of tab, thin string on top. */
  function mini(t) {
    var W = 160, L = 14, T = 16.5, n = t.strings.length, gap = n > 3 ? 8 : 9.5, H = T + gap * (n - 1) + 5.5, step = t.step || Math.min(40, 122 / t.cols.length), x0 = (W + L) / 2 - (t.cols.length - 1) * step / 2;
    var Y = function (s) { return T + t.strings.indexOf(s) * gap; }, xs = t.cols.map(function (c, i) { return x0 + i * step; }), out = '', nums = '', tall = Math.min(11, gap * 2 - 2);
    t.strings.forEach(function (s) { out += '<path d="M' + L + ' ' + Y(s) + 'H' + W + '" stroke="#666" stroke-width="' + (0.6 + s * 0.12).toFixed(2) + '"/><text class="t-tiny" x="' + (L - 4) + '" y="' + (Y(s) + 2.6) + '" text-anchor="end">' + 'eBGDAE'[s - 1] + '</text>'; });
    t.cols.forEach(function (c, i) {
      c.forEach(function (p) {
        var s = String(p[2] == null ? p[1] : p[2]), w = 4 + s.replace(/&\w+;/g, '-').length * 6;
        out += '<rect x="' + (xs[i] - w / 2) + '" y="' + (Y(p[0]) - tall / 2) + '" width="' + w + '" height="' + tall + '" fill="var(--tab-bg,#fff)"/>';
        nums += '<text class="t-num" x="' + xs[i] + '" y="' + (Y(p[0]) + 3.8) + '" text-anchor="middle">' + s + '</text>';
      });
    });
    return '<svg class="mini" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + t.name + ' in tab">' + out + nums + (t.draw ? t.draw(xs, Y) : '') + '</svg>';
  }

  /* Notes one after another. each: extra fields for every note. */
  function run(notes, gap, each) { return notes.map(function (n, i) { return Object.assign({ t: i * gap, s: n[0], f: n[1], d: gap * 1.1 }, each); }); }
  /* One brush across a chord. notes run from the thick string to the thin one. */
  function brush(notes, t, isUp, each) {
    return (isUp ? notes.slice().reverse() : notes).map(function (n, i) { return Object.assign({ t: t + i * 0.018, s: n[0], f: n[1], d: 0.6 }, each); });
  }
  function one(s, f) { return [[s, f]]; }
  var D3 = [[3, 2], [2, 3], [1, 2]], TOP = [1, 2, 3];

  var SETS = ['Picking hand', 'Fretting hand', 'Short, soft and special'];
  var TECHNIQUES = [
    { set: 0, id: 'downstroke', name: 'Downstroke', sign: '⊓', what: 'Pick or strum toward the floor.', how: 'Let your wrist drop. Don’t push with your whole arm.', strings: TOP, cols: [one(3, 5)], draw: strokes('D'), play: run([[3, 5]], 1.2) },
    { set: 0, id: 'upstroke', name: 'Upstroke', sign: 'V', what: 'Pick or strum toward the ceiling.', how: 'Use the same small move as a downstroke, going back.', strings: TOP, cols: [one(3, 5)], draw: strokes('U'), play: run([[3, 5]], 1.2, { g: 0.25 }) },
    { set: 0, id: 'alternate', name: 'Alternate picking', sign: '⊓ V', what: 'Pick down, up, down, up without a break.', how: 'Keep the order even when you change strings.', strings: TOP, cols: [one(3, 5), one(3, 7), one(2, 5), one(2, 8)], draw: strokes('DUDU'), play: run([[3, 5], [3, 7], [2, 5], [2, 8]], 0.22) },
    { set: 0, id: 'strum', name: 'Strum', sign: '⊓ V', what: 'Brush across several strings in one move.', how: 'Swing from the wrist and keep the pick loose.', strings: TOP, cols: [D3, D3], draw: strokes('DU'), play: brush(D3, 0).concat(brush(D3, 0.6, true, { g: 0.24, d: 1.2 })) },
    { set: 0, id: 'arpeggio', name: 'Arpeggio', sign: '', what: 'Play the notes of a chord one at a time.', how: 'Hold the whole chord, then pick across it.', strings: TOP, cols: D3.map(function (n) { return [n]; }), play: run(D3, 0.3, { d: 1.4 }) },
    { set: 0, id: 'fingerpicking', name: 'Fingerpicking', sign: 'p i m a', what: 'Pluck with your thumb (p) and fingers (i, m, a), not a pick.', how: 'The thumb plays the thick strings. Each finger gets a thin string of its own.', strings: [1, 2, 3, 4], cols: [one(4, 0), one(3, 2), one(2, 3), one(1, 2)], draw: letters('p i m a'), play: run([[4, 0], [3, 2], [2, 3], [1, 2]], 0.28, { d: 1.3 }) },
    { set: 0, id: 'travis', name: 'Travis picking', sign: 'p', what: 'Your thumb swaps between two bass strings while your fingers play a tune.', how: 'Learn the steady thumb first. Named after the player Merle Travis.', strings: [2, 3, 4, 5], cols: [one(5, 3), one(4, 2), one(2, 1), one(5, 3), one(3, 0), one(4, 2)], draw: letters('p p m p i p'),
      play: [[0, 5, 3], [0.36, 4, 2], [0.54, 2, 1], [0.72, 5, 3], [0.9, 3, 0], [1.08, 4, 2]].map(function (n) { return { t: n[0], s: n[1], f: n[2], d: 0.8 }; }) },
    { set: 0, id: 'hybrid', name: 'Hybrid picking', sign: '⊓ m a', what: 'Use the pick and your fingers together.', how: 'Hold the pick as usual. Pluck with your middle and ring fingers.', strings: [2, 3, 4], cols: [one(4, 0), one(3, 2), one(2, 3)], draw: function (x) { return down(x[0]) + word(x[1], 10, 'm') + word(x[2], 10, 'a'); }, play: run([[4, 0], [3, 2], [2, 3]], 0.25, { d: 1.2 }) },
    { set: 0, id: 'sweep', name: 'Sweep picking', sign: '⊓→', what: 'Push the pick across the strings in one smooth stroke, one note on each.', how: 'Lift each finger after its note so the notes don’t blur into a strum.', strings: TOP, cols: [one(3, 9), one(2, 10), one(1, 8)], draw: function (x) { return down(x[0]) + line('M' + (x[0] + 9) + ' 6H' + (x[2] + 4) + 'm-4-3l4 3l-4 3'); }, play: run([[3, 9], [2, 10], [1, 8]], 0.11, { d: 0.12, g: 0.18 }) },
    { set: 0, id: 'tremolo', name: 'Tremolo picking', sign: '≡', what: 'Pick one note again and again, very fast.', how: 'Stay loose and use tiny moves. Tight arms slow you down.', strings: TOP, cols: [one(2, 5)], draw: function (x) { return [2, 6, 10].map(function (y) { return line('M' + (x[0] - 5) + ' ' + (y + 1.5) + 'l10-3'); }).join(''); }, play: run(Array(14).fill([2, 5]), 0.085, { g: 0.26 }) },
    { set: 0, id: 'rasgueado', name: 'Rasgueado', sign: 'a m i', what: 'Flick your fingers out one after another for a rolling strum.', how: 'A flamenco sound. Start with your fingers curled in your palm.', strings: TOP, cols: [D3, D3, D3], draw: letters('a m i'),
      play: [0, 0.11, 0.22, 0.44, 0.55, 0.66].reduce(function (all, t, i) { return all.concat(brush(D3, t, false, { d: i === 5 ? 1.2 : 0.2, g: i % 3 === 2 ? 0.32 : 0.24 })); }, []) },
    { set: 0, id: 'accent', name: 'Accent', sign: '&gt;', what: 'Play one note louder so it stands out.', how: 'Make the other notes softer instead of hitting harder.', strings: TOP, cols: [one(3, 5), one(3, 5), one(3, 5), one(3, 5)], draw: function (x) { return line('M' + (x[0] - 4) + ' 3l8 3.5l-8 3.5'); }, play: run(Array(8).fill([3, 5]), 0.26).map(function (n, i) { n.g = i % 4 ? 0.13 : 0.35; return n; }) },

    { set: 1, id: 'hammer-on', name: 'Hammer-on', sign: 'h', what: 'Pick a note, then drop a finger onto a higher fret. Don’t pick again.', how: 'Land fast, right behind the fret wire.', plain: true, strings: TOP, cols: [one(3, 5), one(3, 7)], draw: function (x, Y) { return arc(x[0], x[1], Y(3) - 6) + word((x[0] + x[1]) / 2, 14, 'h'); }, play: [{ t: 0, s: 3, f: 5, d: 1.3, to: [[0.4, 2, 0]] }] },
    { set: 1, id: 'pull-off', name: 'Pull-off', sign: 'p', what: 'Pick a note, then pull that finger off so a lower fret rings.', how: 'Have the lower finger down first. Pull a little sideways, like a tiny pluck.', plain: true, strings: TOP, cols: [one(3, 7), one(3, 5)], draw: function (x, Y) { return arc(x[0], x[1], Y(3) - 6) + word((x[0] + x[1]) / 2, 14, 'p'); }, play: [{ t: 0, s: 3, f: 7, d: 1.3, to: [[0.4, -2, 0]] }] },
    { set: 1, id: 'legato', name: 'Legato', sign: 'h p', what: 'Join notes smoothly. Pick once, then hammer on and pull off the rest.', how: 'Make every note as loud as the first.', plain: true, strings: TOP, cols: [one(3, 5), one(3, 7), one(3, 9), one(3, 7), one(3, 5)], draw: function (x, Y) { return x.slice(1).map(function (b, i) { return arc(x[i], b, Y(3) - 6) + word((x[i] + b) / 2, 14, i < 2 ? 'h' : 'p'); }).join(''); }, play: [{ t: 0, s: 3, f: 5, d: 1.7, to: [[0.25, 2, 0], [0.5, 4, 0], [0.75, 2, 0], [1, 0, 0]] }] },
    { set: 1, id: 'trill', name: 'Trill', sign: 'tr', what: 'Hammer on and pull off between two notes, very fast.', how: 'Start slowly and keep it even. Pick only the first note.', plain: true, strings: TOP, cols: [one(3, 5), [[3, 7, '(7)']]], draw: function (x) { return word(x[0], 10, 'tr') + wave(x[0] + 8, 7); }, play: [{ t: 0, s: 3, f: 5, d: 1.5, to: Array.from({ length: 14 }, function (_, i) { return [0.12 + i * 0.09, i % 2 ? 0 : 2, 0]; }) }] },
    { set: 1, id: 'slide', name: 'Slide', sign: '/ \\', what: 'Pick a note, keep pressing, and glide to another fret.', how: 'Look at the fret you want before you move.', plain: true, strings: TOP, cols: [one(3, 5), one(3, 7), one(3, 5)], draw: function (x, Y) { return line('M' + (x[0] + 8) + ' ' + (Y(3) + 3) + 'L' + (x[1] - 8) + ' ' + (Y(3) - 3)) + line('M' + (x[1] + 8) + ' ' + (Y(3) - 3) + 'L' + (x[2] - 8) + ' ' + (Y(3) + 3)); }, play: [{ t: 0, s: 3, f: 5, d: 1.8, to: [[0.35, 1, 0], [0.42, 2, 0], [0.95, 1, 0], [1.02, 0, 0]] }] },
    { set: 1, id: 'bend', name: 'Bend', sign: 'b', what: 'Push the string sideways so the note climbs.', how: 'Push with three fingers, not one. Check the sound against the fret in brackets.', plain: true, strings: TOP, cols: [one(3, 7), [[3, 9, '(9)']]], draw: function (x, Y) { return line('M' + (x[0] + 7) + ' ' + Y(3) + 'Q' + (x[1] - 11) + ' ' + Y(3) + ' ' + (x[1] - 11) + ' ' + (Y(3) - 13)) + word((x[0] + x[1]) / 2 - 3, 20, 'b'); }, play: [{ t: 0, s: 3, f: 7, d: 1.7, to: [[0.3, 2, 0.35]] }] },
    { set: 1, id: 'bend-release', name: 'Bend and release', sign: 'b r', what: 'Bend the note up, then let it back down. Pick once.', how: 'Keep pressing on the way down, or the note will stop.', plain: true, strings: TOP, cols: [one(3, 7), [[3, 9, '(9)']], one(3, 7)], draw: function (x, Y) { return arc(x[0], x[1], Y(3) - 6) + arc(x[1], x[2], Y(3) - 6) + word((x[0] + x[1]) / 2, 14, 'b') + word((x[1] + x[2]) / 2, 14, 'r'); }, play: [{ t: 0, s: 3, f: 7, d: 2, to: [[0.3, 2, 0.35], [0.95, 0, 0.35]] }] },
    { set: 1, id: 'vibrato', name: 'Vibrato', sign: '~', what: 'Rock the string so a held note wobbles, like a singer’s voice.', how: 'Turn your wrist. Keep the wobble even.', plain: true, strings: TOP, cols: [one(3, 7)], draw: function (x, Y) { return wave(x[0] + 8, Y(3) - 1, 7); }, play: [{ t: 0, s: 3, f: 7, d: 2, vib: 0.35 }] },

    { set: 2, id: 'palm-mute', name: 'Palm mute', sign: 'P.M.', what: 'Rest the side of your picking hand by the bridge. Notes sound short and thick.', how: 'Too far from the bridge and the note dies. Too close and it rings.', plain: true, strings: [4, 5, 6], cols: [one(6, 0), one(6, 0), one(6, 0), one(6, 0)], draw: dashes('P.M.', 14), play: run(Array(4).fill([6, 0]), 0.26, { d: 0.12, fx: 'mute' }) },
    { set: 2, id: 'muted', name: 'Muted note', sign: 'x', what: 'Touch the strings without pressing, then pick. You hear a click.', how: 'Also called a dead note. Use two fingers so nothing rings.', plain: true, strings: TOP, cols: [[[3, null, 'x'], [2, null, 'x'], [1, null, 'x']], [[3, null, 'x'], [2, null, 'x'], [1, null, 'x']]], play: brush([[3, null], [2, null], [1, null]], 0, false, { d: 0.03, fx: 'dead' }).concat(brush([[3, null], [2, null], [1, null]], 0.35, true, { d: 0.03, fx: 'dead' })) },
    { set: 2, id: 'staccato', name: 'Staccato', sign: '•', what: 'Cut each note short, so there is a gap before the next.', how: 'Relax the fretting finger, but keep it on the string.', plain: true, strings: TOP, cols: [one(3, 5), one(3, 7), one(2, 5)], draw: function (x) { return x.map(function (a) { return '<circle cx="' + a + '" cy="7" r="2" fill="#111"/>'; }).join(''); }, play: run([[3, 5], [3, 7], [2, 5]], 0.38, { d: 0.09 }) },
    { set: 2, id: 'let-ring', name: 'Let ring', sign: '- - -', what: 'Leave your fingers down so the notes overlap.', how: 'Press each note with a fingertip so it doesn’t touch the next string.', plain: true, strings: TOP, cols: D3.map(function (n) { return [n]; }), draw: function (x) { return '<text class="t-mark" x="' + (x[0] - 14) + '" y="10">let ring</text>' + line('M' + (x[0] + 28) + ' 7H' + (x[2] + 7) + 'v4', true); }, play: run(D3, 0.38, { d: 2.2 }) },
    { set: 2, id: 'ghost', name: 'Ghost note', sign: '( )', what: 'Play a note so softly that you feel it more than you hear it.', how: 'In some books the brackets mean a note is still ringing.', plain: true, strings: TOP, cols: [one(3, 7), [[3, 5, '(5)']], one(3, 7)], play: run([[3, 7], [3, 5], [3, 7]], 0.36).map(function (n, i) { if (i === 1) n.g = 0.07; return n; }) },
    { set: 2, id: 'harmonic', name: 'Natural harmonic', sign: '&lt; &gt;', what: 'Touch the string right above a fret wire. Pick, then lift. It rings like a bell.', how: 'Fret 12 is easiest. Then try frets 7 and 5.', plain: true, strings: TOP, cols: [[[3, 12, '&lt;12&gt;']], [[2, 12, '&lt;12&gt;']], [[1, 12, '&lt;12&gt;']]], play: run([[3, 12], [2, 12], [1, 12]], 0.4, { d: 2, g: 0.18, fx: 'bell' }) },
    { set: 2, id: 'pinch', name: 'Pinch harmonic', sign: 'P.H.', what: 'Let your thumb brush the string just after the pick. The note squeals.', how: 'It works best on an electric guitar with distortion.', plain: true, strings: TOP, cols: [one(3, 5)], draw: function (x) { return word(x[0], 10, 'P.H.'); }, play: [{ t: 0, s: 3, f: 5, d: 1.5, fx: 'squeal' }] },
    { set: 2, id: 'tapping', name: 'Tapping', sign: 't', what: 'Hammer a fret with a picking-hand finger, then pull off to a lower note.', how: 'Hold the lower fret down before you tap.', plain: true, strings: TOP, cols: [one(2, 12), one(2, 5), one(2, 8)], draw: function (x, Y) { return word(x[0], 10, 't') + arc(x[0], x[1], Y(2) - 6) + arc(x[1], x[2], Y(2) - 6) + word((x[0] + x[1]) / 2 + 4, 10, 'p') + word((x[1] + x[2]) / 2, 10, 'h'); }, play: [0, 0.42, 0.84].map(function (t) { return { t: t, s: 2, f: 12, g: 0.17, d: t > 0.8 ? 1.1 : 0.4, to: [[0.14, -7, 0], [0.28, -4, 0]] }; }) }
  ];

  /* The printed notes picked one by one, for comparing. */
  function plain(t) {
    var notes = t.cols.reduce(function (all, c) { return all.concat(c); }, []);
    if (t.id === 'muted') return brush(t.cols[0], 0, false, { d: 0.5 }).concat(brush(t.cols[0], 0.6, true, { d: 0.9 }));
    return run(notes, t.id === 'palm-mute' ? 0.26 : 0.38);
  }

  function definitions() {
    return SETS.map(function (name, k) {
      return '<h2 class="set">' + name + '</h2><div class="terms s' + k + '">' + TECHNIQUES.filter(function (t) { return t.set === k; }).map(function (t) {
        return '<div class="sign term"><h3><i></i>' + t.name + (t.sign ? ' <b>' + t.sign + '</b>' : '') + '</h3>' + mini(t) + '<p>' + t.what + '</p></div>';
      }).join('') + '</div>';
    }).join('');
  }
  var TERMS_CSS = '.page .set{margin:2px 0;font-size:10pt}.terms{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.term{padding:0 6px 3px;border:1px solid #999;border-radius:7px;overflow:hidden}.page .term h3{display:flex;align-items:center;gap:5px;margin:0 -6px;padding:1.5px 6px;background:var(--soft);border-bottom:1px solid #bbb;font:700 8.8pt/1.3 system-ui,sans-serif;white-space:nowrap}.term h3 i{flex:none;width:9px;height:9px;border:1.2px solid #111;border-radius:2px;background:#fff}.term h3 b{margin-left:auto;color:var(--maj)}' +
    '.mini{display:block;width:100%;height:auto}.mini .t-num{font-size:11px}.t-tiny{font-size:7.5px;font-weight:700;fill:#444}.page .term p{margin:0;font-size:8pt;line-height:1.22}';

  /* ------------------------------------------------------------ Picking and Strumming */
  /* One entry per eighth note: D, U, or - when the hand swings past without touching the strings. */
  var STRUMS = [['All down', 'D-D-D-D-'], ['Down and up', 'DUDUDUDU'], ['Miss on purpose', 'D-DU-UDU']];
  var EIGHTHS = ['1', '&amp;', '2', '&amp;', '3', '&amp;', '4', '&amp;'];
  var PICKING = [[1, 5], [1, 6], [1, 7], [1, 8], [1, 5], [1, 6], [1, 7], [1, 8], null, [4, 5], [4, 7], [3, 5], [3, 7], [2, 5], [2, 8], [1, 5], [1, 8]];
  var FINGERS = { notes: [[5, 3], [3, 0], [2, 1], [1, 0], [4, 2], [3, 0], [2, 1], [1, 0]], hand: 'p i m a p i m a'.split(' '), count: EIGHTHS };
  var TRAVIS = { notes: [[5, 3], [4, 2], [2, 1], [5, 3], [3, 0], [4, 2], [1, 0]], hand: 'p p m p i p a'.split(' '), count: ['1', '2', '&amp;', '3', '&amp;', '4', '&amp;'] };
  function mark(c) { return '<svg viewBox="0 0 14 13">' + (c === 'D' ? down(7) : c === 'U' ? up(7) : '<circle cx="7" cy="7" r="1.6" fill="#888"/>') + '</svg>'; }
  function pickDrawing() {
    return '<svg class="grip" viewBox="0 0 120 92" role="img" aria-label="A pick between the thumb and the side of the index finger, with a small tip showing"><g fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"><path d="M118 66H72Q42 66 42 47T72 28H118"/><path d="M38 40Q42 32 62 36L72 42Q58 66 42 86Q37 90 35 84Q31 60 38 40Z" fill="var(--maj)"/><path d="M118 4L76 13Q50 19 51 34Q54 50 80 42L118 32"/><path d="M55 30Q60 21 72 20" fill="none" stroke-width="1.3"/></g></svg>';
  }
  function fingerTab(o, label) {
    return G.tab({ step: 33, left: 44, lead: 14, gap: 10.5, label: label, cols: o.notes.map(function (n) { return [n]; }), rows: [['Count', o.count], ['Finger', o.hand, 'note']] });
  }
  function picking() {
    var strokesOf = [], k = 0;
    PICKING.forEach(function (n) { if (n) strokesOf.push(k++ % 2 ? 'U' : 'D'); });
    return '<div class="grid top"><div class="panel soft hold"><div><h2>Hold the pick</h2><ol><li>Curl your index finger.</li><li>Lay the pick on its side.</li><li>Put your thumb on top.</li><li>Let a small tip show.</li></ol></div>' + pickDrawing() + '</div>' +
        '<div class="panel soft"><h2>Stay loose</h2><ol><li>Swing from your wrist.</li><li>Brush the strings. Don’t dig in.</li><li>Shake out your hand if it gets tight.</li></ol></div>' +
        '<div class="panel soft"><h2>Move to change the sound</h2><p><b>By the bridge:</b> bright, thin.<br><b>Over the sound hole:</b> full.<br><b>By the neck:</b> soft, warm.</p></div></div>' +
      '<div class="panel strums"><h2>Strumming: your hand never stops</h2><p>' + mark('D') + ' Down, toward the floor. ' + mark('U') + ' Up, toward the ceiling. ' + mark('-') + ' Your hand still moves, but misses the strings.</p><div class="pats">' + STRUMS.map(function (s, i) {
        return '<div><h3>' + (i + 1) + '. ' + s[0] + '</h3><div class="pat">' + s[1].split('').map(function (c, j) { return '<span>' + mark(c) + '<small>' + EIGHTHS[j] + '</small></span>'; }).join('') + '</div></div>'; }).join('') + '</div><p>Hold one easy chord, like Em. Say the count out loud. Downs land on numbers. Ups land on “&amp;”.</p></div>' +
      '<div class="panel alt"><h2>Alternate picking: down, up, down, up</h2>' + G.tab({ step: 36, left: 44, lead: 14, gap: 10.5, top: 20, label: 'Alternate picking on one string, then across four strings', cols: PICKING.map(function (n) { return n ? [n] : { bar: true }; }), rows: [['Count', EIGHTHS.concat(EIGHTHS)]],
        draw: function (x) { return x.map(function (a, i) { return strokesOf[i] === 'D' ? down(a) : up(a); }).join(''); } }) + '<p>Bar 1 stays on one string. Bar 2 crosses strings. Keep the order the same in both.</p></div>' +
      '<div class="grid two"><div class="panel"><h2>Fingerpicking: hold a C chord</h2>' + fingerTab(FINGERS, 'A fingerpicking pattern on C') + '<p>p thumb · i index · m middle · a ring. Let every note ring.</p></div>' +
        '<div class="panel"><h2>Travis picking: hold a C chord</h2>' + fingerTab(TRAVIS, 'A Travis picking pattern on C') + '<p>Play only the <b>p</b> notes first, one on each beat. Then add the others.</p></div></div>' +
      '<div class="panel log"><h2>Try this: three clean times, then go 5 BPM faster</h2><table><thead><tr><th>My speed (BPM)</th>' + [1, 2, 3, 4, 5].map(function (d) { return '<th>Day ' + d + '</th>'; }).join('') + '</tr></thead><tbody>' + ['Strum pattern 3', 'Alternate picking', 'Fingerpicking', 'Travis picking'].map(function (n) { return '<tr><th>' + n + '</th><td></td><td></td><td></td><td></td><td></td></tr>'; }).join('') + '</tbody></table></div>';
  }
  var PICKING_CSS = '.top{grid-template-columns:1.45fr 1fr 1fr}.hold{display:grid;grid-template-columns:1fr 1.05in;align-items:center}.grip{width:100%}.strums,.alt{margin-bottom:8px}.strums>p svg{width:15px;height:14px;vertical-align:-2px;margin:0 1px 0 5px}.pats{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:4px 0}.page .pats h3{margin:0 0 2px;font:700 9pt system-ui,sans-serif}.pat{display:grid;grid-template-columns:repeat(8,1fr);border:1px solid #777;border-radius:6px;padding:3px 2px 1px}.pat span{display:grid;justify-items:center}.pat svg{width:19px;height:18px}.pat small{font-size:8pt;font-weight:600}' +
    '.two{grid-template-columns:1fr 1fr}.alt .tab{height:1.2in}.two .tab{height:1.16in}.log{flex:1}.log tbody td{height:.25in}.log table{width:100%;table-layout:fixed}.log tbody th{white-space:nowrap}';

  G.add([
    { id: 'techniques', group: 'Techniques', title: 'Techniques and Definitions', link: 'techniques', about: 'Twenty-eight playing words: what each means and how tab shows it.', how: 'Twenty-eight words players use. Try one at a time. Tick its box when it sounds clean.', css: TERMS_CSS, body: definitions },
    { id: 'picking', group: 'Techniques', title: 'Picking and Strumming', link: 'techniques', about: 'Hold the pick, strum in time, and start fingerpicking.', how: 'Your picking hand makes the sound and keeps the time.', css: PICKING_CSS, body: picking }
  ]);
  G.TECHNIQUES = { SETS: SETS, LIST: TECHNIQUES, plain: plain, mini: mini, STRUMS: STRUMS, PICKING: PICKING, FINGERS: FINGERS, TRAVIS: TRAVIS };
  return G;
}));
