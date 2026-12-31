/* guitar-guides-chords.js: the chord guides after Open Chords (barre, colour chords, how chords are built, chords in each key).
 * No DOM; tested in Node. Shapes, notes and answers all come from GuitarTheory; only the names of chords to show are typed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./guitar-guides-core.js'));
  else if (root.GuitarGuides) factory(root.GuitarGuides);
}(typeof self !== 'undefined' ? self : this, function (G) {
  'use strict';

  function blank() { return '<i class="blank"></i>'; }
  function answers(list) { return '<p class="answers">Answers: ' + list.map(function (a) { return '<span>' + a + '</span>'; }).join(' · ') + '</p>'; }
  function small(GT, name, form) { var c = G.chord(GT, name, form); return '<figure><figcaption>' + name + '</figcaption>' + G.box(GT, c) + '</figure>'; }
  var MORE_CSS = '.page .answers{margin:5px 0 0;font-size:7.5pt;color:#444;transform:rotate(180deg);text-align:center}.answers span{white-space:nowrap}.blank{display:inline-block;width:.5in;border-bottom:1px solid #111}' +
    '.page figure{margin:0;text-align:center}.page figcaption{font:800 12pt/1.2 system-ui,sans-serif}figure .gc-chordbox{display:block;width:100%}' +
    '.page table{height:auto}.page :is(th,td){height:auto}';

  /* ------------------------------------------------------------ Barre and Movable Chords */
  var SHAPES = [['E', 'maj', ['G', 'Gm', 'G7', 'Gm7']], ['A', 'min', ['C', 'Cm', 'C7', 'Cm7']]];
  var NECK_NOTES = ['E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B', 'C', 'C♯/D♭', 'D', 'D♯/E♭'];   // from open string 6
  var FIND = [['A', 'E'], ['B♭', 'E'], ['D', 'A'], ['Em', 'A']];
  /* The fret finger 1 bars. */
  function barreFret(c) { return Math.min.apply(null, c.frets.filter(function (f) { return typeof f === 'number'; })); }
  function rootNote(string, fret) { return NECK_NOTES[(fret + (string === 5 ? 5 : 0)) % 12]; }
  function barre(GT) {
    var frets = [], f;
    for (f = 1; f <= 12; f++) frets.push(f);
    var row = function (shape, string) { return '<tr><th>' + shape + ' shape<small>string ' + string + '</small></th>' + frets.map(function (n) { return '<td' + ([3, 5, 7, 9, 12].indexOf(n) >= 0 ? ' class="mark"' : '') + '>' + rootNote(string, n).replace('/', '<br>') + '</td>'; }).join('') + '</tr>'; };
    return '<div class="grid move"><div class="panel soft"><h2>Slide one shape to get a new chord</h2><div class="slide">' + small(GT, 'E') + '<b>→</b>' + small(GT, 'F') + '<b>→</b>' + small(GT, 'G', 'E') + '</div><p>Open E uses the nut. Move the shape up and finger 1 becomes the nut. One fret higher is F. Two more is G.</p></div>' +
        '<div class="panel"><h2>Make a clean barre</h2><ol><li>Lay finger 1 flat, just behind the fret.</li><li>Roll it a little onto its bony side.</li><li>Put your thumb behind the neck.</li><li>Let your arm’s weight pull back. Don’t squeeze hard.</li><li>Pick one string at a time to check.</li></ol><p>Hands tired? Rest. Try fret 5 first, where barres are easier.</p></div></div>' +
      SHAPES.map(function (s) {
        return '<h2 class="fam">' + s[0] + ' shape: the root is under finger 1 on string ' + (s[0] === 'E' ? 6 : 5) + '</h2><div class="four">' + s[2].map(function (n) { return G.chordCard(GT, n, s[1], s[0]); }).join('') + '</div>';
      }).join('') +
      '<div class="find"><h2>Root finder: put finger 1 on the name you want</h2><table><thead><tr><th>Fret</th>' + frets.map(function (n) { return '<th>' + n + '</th>'; }).join('') + '</tr></thead><tbody>' + row('E', 6) + row('A', 5) + '</tbody></table></div>' +
      '<div class="panel ask"><h2>Try this: which fret?</h2><div class="asks">' + FIND.map(function (q, i) { return '<span><b>' + (i + 1) + '</b> ' + q[0] + ', ' + q[1] + ' shape: fret ' + blank() + '</span>'; }).join('') + '</div>' +
        answers(FIND.map(function (q, i) { return (i + 1) + ' fret ' + barreFret(G.chord(GT, q[0], q[1])); })) + '</div>';
  }
  var BARRE_CSS = G.CARD_CSS + MORE_CSS + '.move{grid-template-columns:1.25fr 1fr;margin-bottom:5px}.slide{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;align-items:center;font-size:15pt}.slide .gc-chordbox{height:1.22in}.page .fam{margin:3px 0}.four{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-bottom:4px}.four .gc-chordbox{height:1.26in}' +
    '.find{margin:3px 0 7px}.find table{table-layout:fixed}.find tr>:first-child{width:.95in}.find :is(th,td){padding:2px 1px;text-align:center;font-size:8.5pt;line-height:1.15;border-color:#777}.find tbody th{white-space:nowrap}.find small{display:block;font-weight:500;font-size:7.5pt}.find td{font-weight:700}.find .mark{background:var(--soft);box-shadow:inset 0 0 0 1px #111}.asks{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;font-size:9.5pt;margin-top:4px}.asks .blank{width:.35in}';

  /* ------------------------------------------------------------ 7th, Sus and Power Chords */
  var FAMILIES = [
    { name: '7th chords', words: 'Add the ♭7. Bluesy. They want to move on.', cls: 'maj', list: ['E7', 'A7', 'D7', 'G7', 'C7', 'B7'] },
    { name: 'Major 7th', words: 'Add the 7. Soft and dreamy.', cls: 'min', list: ['Cmaj7', 'Fmaj7', 'Amaj7'] },
    { name: 'Minor 7th', words: 'Minor, plus the ♭7. Smooth.', cls: 'min', list: ['Em7', 'Am7', 'Dm7'] },
    { name: 'Sus chords', words: 'Swap the 3rd for a 2 or a 4. They sound unfinished.', cls: 'maj', list: ['Dsus2', 'Dsus4', 'Asus2', 'Asus4'] },
    { name: 'Power chords', words: 'Root and 5th only.', cls: 'min', list: ['E5', 'G5'] }
  ];
  var PLAY = [['Blues', ['E7', 'A7', 'B7', 'E7']], ['Dreamy', ['Cmaj7', 'Am7', 'Fmaj7', 'G7']], ['Sus and back', ['Dsus4', 'D', 'Dsus2', 'D']], ['Rock', ['E5', 'G5', 'A5', 'E5']]];
  function card(GT, name, cls) {
    var c = G.chord(GT, name);
    return '<article class="cc ' + cls + '"><h3>' + name + '</h3>' + G.box(GT, c) + '<p>' + G.strum(c) + '</p></article>';
  }
  function colour(GT) {
    return '<div class="six">' + FAMILIES.map(function (f) {
        return '<section style="grid-column:span ' + f.list.length + '"><h2>' + f.name + ': <span>' + f.words + '</span></h2><div style="grid-template-columns:repeat(' + f.list.length + ',minmax(0,1fr))">' + f.list.map(function (n) { return card(GT, n, f.cls); }).join('') + '</div></section>';
      }).join('') + '</div>' +
      '<div class="grid end"><div class="panel soft"><h2>Move a power chord</h2>' + G.neck({ frets: 7, fretWidth: 36, gap: 13, label: 'The power chord shape at fret 3 and at fret 5', dots: power(GT, 'G5').concat(power(GT, 'A5', 'E')) }) + '<p>Same shape, two frets apart: G5, then A5. The lowest note names it. Rest finger 1 on the thin strings to keep them quiet.</p></div>' +
        '<div class="panel"><h2>Try this: play each line</h2><table><tbody>' + PLAY.map(function (p) { return '<tr><th>' + p[0] + '</th><td>' + p[1].join(' <i>|</i> ') + '</td></tr>'; }).join('') + '</tbody></table><p>Four slow down-strums on each chord. In open C7 the 5th is left out. It still sounds like C7.</p></div></div>';
  }
  function power(GT, name, form) {
    var c = G.chord(GT, name, form);
    return c.frets.map(function (f, i) { return { s: 6 - i, f: f, t: c.fingers[i] }; }).filter(function (d) { return typeof d.f === 'number'; });
  }
  var COLOUR_CSS = G.CARD_CSS + MORE_CSS + '.six{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;margin-bottom:8px}.six section>div{display:grid;gap:7px}.six h2 span{font-weight:500;font-size:8.8pt}.six .gc-chordbox{height:1.3in}.six .cc p{font-size:7.6pt;white-space:nowrap}.page .six h3{font-size:12pt}' +
    '.end{flex:1;grid-template-columns:1fr 1.1fr;margin:0}.end .panel{display:flex;flex-direction:column;justify-content:space-between}.end .neck{height:1.12in}.end :is(th,td){padding:4px 6px;border-width:1px 0;font-size:9.5pt}.end td{font-weight:700}.end i{color:#888;font-style:normal;font-weight:400;padding:0 3px}';

  /* ------------------------------------------------------------ How Chords Are Built */
  var RECIPES = [['', 'Bright, settled'], ['m', 'Darker, sad'], ['5', 'Strong, plain'], ['sus2', 'Open, waiting'], ['sus4', 'Tense, waiting'], ['dim', 'Uneasy'], ['aug', 'Strange, floating'], ['7', 'Bluesy, moving'], ['maj7', 'Soft, dreamy'], ['m7', 'Smooth, mellow'], ['6', 'Sweet, old-time'], ['add9', 'Bright, shiny']];
  var ONE_FINGER = ['Asus2', 'Am', 'A', 'Asus4'];
  var BUILD = ['G', 'D', 'A', 'E', 'F', 'B♭'];
  function typeOf(GT, suffix) { return GT.CHORD_TYPES.filter(function (t) { return t.suffix === suffix; })[0]; }
  function rootOf(GT, name) { return G.chord(GT, name).root; }
  function notesOf(GT, name) {
    var c = G.chord(GT, name);
    return c.type.intervals.map(function (iv) { return GT.noteName((c.root + iv) % 12, c.root, c.type); });
  }
  function scaleOf(GT, pc, type) { return type.intervals.map(function (iv) { return GT.noteName((pc + iv) % 12, pc, type); }); }
  function built(GT) {
    var major = GT.SCALE_TYPES[0], steps = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    var recipe = function (r) {
      var type = typeOf(GT, r[0]), third = type.intervals.some(function (iv) { return iv === 3 || iv === 4; });
      return '<tr><th>C' + r[0] + '<small>' + type.name.toLowerCase() + '</small></th>' + steps.map(function (s) {
        return '<td' + (s in { 0: 1, 4: 1, 7: 1 } ? ' class="mark"' : '') + '>' + (type.intervals.indexOf(s) >= 0 ? '<b' + (s ? '' : ' class="r"') + '>' + GT.intervalLabel(s, third) + '</b>' : '') + '</td>';
      }).join('') + '<td class="notes">' + notesOf(GT, 'C' + r[0]).join(' ') + '</td><td class="feel">' + r[1] + '</td></tr>';
    };
    return '<div class="grid jobs"><div class="panel soft"><h2>Root (R)</h2><p>Names the chord. It feels like home.</p></div><div class="panel soft"><h2>3rd</h2><p>Sets the mood. 3 is major. ♭3 is minor.</p></div><div class="panel soft"><h2>5th</h2><p>Makes the chord sound full and steady.</p></div><div class="panel soft"><h2>7th</h2><p>Adds color and makes it want to move.</p></div></div>' +
      '<div class="recipes"><h2>Chord recipes, all starting on C</h2><table><thead><tr><th>Half steps up</th>' + steps.map(function (s) { return '<th>' + s + '</th>'; }).join('') + '<th>Notes</th><th>Sounds</th></tr><tr><th>C major scale</th>' + steps.map(function (s) {
          var i = major.intervals.indexOf(s); return '<th>' + (i < 0 ? '' : GT.noteName(s, 0, major) + '<small>' + (i + 1) + '</small>') + '</th>'; }).join('') + '<th></th><th></th></tr></thead><tbody>' + RECIPES.map(recipe).join('') + '</tbody></table>' +
        '<p>One half step is one fret. The gray lines show the plain major chord: R, 3, 5. A 9 is the same note as a 2, usually played higher.</p></div>' +
      '<div class="grid lower"><div class="panel"><h2>One note changes the chord</h2><div class="one">' + ONE_FINGER.map(function (n) { return small(GT, n); }).join('') + '</div><p>Only string 2 gets a new note: open, fret 1, fret 2, fret 3. Your other fingers may swap places.</p></div>' +
        '<div class="panel try"><h2>Try this: build your own</h2><p>Take notes 1, 3 and 5 of the scale.</p><table><tbody>' + BUILD.map(function (n) { return '<tr><th>' + n + '</th><td>' + scaleOf(GT, rootOf(GT, n), major).join(' ') + '</td><td>' + blank() + blank() + blank() + '</td></tr>'; }).join('') + '</tbody></table><p>For minor, lower the middle note one fret.</p>' +
        answers(BUILD.map(function (n) { return n + ': ' + notesOf(GT, n).join(' '); })) + '</div></div>';
  }
  var BUILT_CSS = G.CARD_CSS + MORE_CSS + '.jobs{grid-template-columns:repeat(4,1fr)}.jobs .panel{padding:6px 10px}.recipes table{table-layout:fixed}.recipes :is(th,td){padding:1px;text-align:center;border-color:#aaa;font-size:9pt;line-height:1.2}.recipes tr>:first-child{width:1.42in;text-align:left;padding-left:6px;white-space:nowrap}.recipes thead th:nth-child(14){width:1.02in}.recipes thead th:nth-child(15){width:1.18in}.recipes tbody td{height:23px}.recipes small{font-size:7.5pt;font-weight:500;margin-left:4px}.recipes thead small{display:block;margin:0}' +
    '.recipes .mark{background:#e9e9e9}.recipes td b{display:inline-grid;place-items:center;min-width:19px;height:19px;border-radius:10px;background:var(--min);color:#fff;font-size:8pt}.recipes td b.r{border-radius:4px;background:var(--maj)}.recipes .notes{font-weight:700}.page .recipes .feel{font-size:8.5pt}.recipes p{margin:4px 0 8px;font-size:8.8pt}' +
    '.lower{flex:1;grid-template-columns:1.12fr 1fr;margin:0}.lower .panel{display:flex;flex-direction:column;justify-content:space-between}.one{display:grid;grid-template-columns:repeat(2,1fr);row-gap:6px}.one .gc-chordbox{height:1.16in}.try :is(th,td){padding:7px 4px;border-width:1px 0;font-size:9pt;white-space:nowrap}.try .blank{width:.3in;margin-left:5px}';

  /* ------------------------------------------------------------ Chords in Each Key */
  var KEYS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];       // each key a 5th above the one before
  var MINOR_KEYS = [9, 4, 2, 11];
  var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  var SONGS = [['Rock and folk', [1, 4, 5]], ['Pop', [1, 5, 6, 4]], ['1950s', [1, 6, 4, 5]], ['Jazz', [2, 5, 1]]];
  var BLUES = [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5];
  /* The seven chords of a key, made by stacking every other scale note. */
  function keyChords(GT, pc, scaleKey) {
    var scale = GT.SCALE_TYPES.filter(function (s) { return s.key === (scaleKey || 'ionian'); })[0], iv = scale.intervals;
    return iv.map(function (v, i) {
      var third = (iv[(i + 2) % 7] - v + 12) % 12, fifth = (iv[(i + 4) % 7] - v + 12) % 12;
      var kind = fifth === 6 ? 'dim' : third === 3 ? 'm' : '';
      return { note: GT.noteName((pc + v) % 12, pc, scale), kind: kind, name: GT.noteName((pc + v) % 12, pc, scale) + (kind === 'dim' ? '°' : kind),
        roman: kind === '' ? ROMAN[i] : ROMAN[i].toLowerCase() + (kind === 'dim' ? '°' : '') };
    });
  }
  function keyTable(GT, keys, scaleKey) {
    var open = G.MAJOR.concat(G.MINOR);
    return '<table class="keys"><thead><tr><th>Key</th>' + keyChords(GT, keys[0], scaleKey).map(function (c) { return '<th>' + c.roman + '</th>'; }).join('') + '</tr></thead><tbody>' + keys.map(function (pc) {
      var row = keyChords(GT, pc, scaleKey);
      return '<tr><th>' + row[0].name + '</th>' + row.map(function (c) { return '<td>' + (open.indexOf(c.name) >= 0 ? '<b>' + c.name + '</b>' : c.name) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }
  function inKey(GT, pc, numbers) { var row = keyChords(GT, pc); return numbers.map(function (n) { return row[n - 1].name; }); }
  function keys(GT) {
    var row = keyChords(GT, 0), roman = function (list) { return list.map(function (n) { return row[n - 1].roman; }); };
    return '<div class="grid read3"><div class="panel soft"><h2>Read the numbers</h2><p><b>I IV V</b> big numbers are major.<br><b>ii iii vi</b> small numbers are minor.<br><b>vii°</b> the circle means diminished.</p></div><div class="panel soft"><h2>The same pattern every time</h2><p>Build a chord on each note of the major scale. You always get: major, minor, minor, major, major, minor, diminished.</p></div></div>' +
      '<h2>Major keys</h2>' + keyTable(GT, KEYS) + '<p class="cap">A boxed chord is on your Open Chords sheet. The <b>vi</b> chord names the relative minor key, which uses the same seven chords.</p>' +
      '<div class="grid two"><div><h2>Minor keys</h2>' + keyTable(GT, MINOR_KEYS, 'aeolian') + '<p class="cap">Many minor songs make the <b>v</b> chord major, like E in the key of Am. It pulls harder toward home.</p></div>' +
        '<div class="panel songs"><h2>Famous patterns</h2><table><thead><tr><th></th><th>Numbers</th><th>In G</th><th>In C</th></tr></thead><tbody>' + SONGS.map(function (s) { return '<tr><th>' + s[0] + '</th><td>' + roman(s[1]).join(' ') + '</td><td>' + inKey(GT, 7, s[1]).join(' ') + '</td><td>' + inKey(GT, 0, s[1]).join(' ') + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="grid two last"><div class="panel"><h2>12-bar blues in A</h2><div class="bars">' + inKey(GT, 9, BLUES).map(function (n, i) { return '<span><small>' + roman([BLUES[i]])[0] + '</small>' + n + '7</span>'; }).join('') + '</div><p>Each box is one bar of four beats. Blues uses 7th chords on all three.</p></div>' +
        '<div class="panel"><h2>Try this: write a song</h2><p>1. Pick a key: ' + blank() + '</p><p>2. Pick four numbers, and start with I. Write the numbers on top and the chords below.</p><div class="write">' + Array(9).join('<i></i>') + '</div><p>3. Play it. Then try the same numbers in a new key.</p></div></div>';
  }
  var KEYS_CSS = MORE_CSS + '.read3,.two{grid-template-columns:1fr 1.25fr}.keys :is(th,td){padding:2px 3px;text-align:center;font-size:9.5pt;line-height:1.3;border-color:#aaa}.keys thead th{font-size:10pt;background:var(--min);color:#fff}.keys tbody th{background:var(--soft);font-size:10.5pt}.keys td b{display:inline-block;min-width:26px;border:1.4px solid var(--maj);border-radius:5px;line-height:1.15}.page .cap{margin:4px 0 8px;font-size:8.8pt;line-height:1.3}' +
    '.two{grid-template-columns:1fr 1fr;align-items:start}.songs :is(th,td){padding:3.5px 4px;border-width:1px 0;font-size:9pt;white-space:nowrap}.songs td{font-weight:700}.last{flex:1;align-items:stretch;margin:0}.last .panel{display:flex;flex-direction:column;justify-content:space-between}.bars{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #111}.bars span{padding:3px 6px;border:.5px solid #777;font-weight:800;font-size:11pt}.bars small{float:right;font-size:7.5pt;font-weight:600;color:#444}' +
    '.write{display:grid;grid-template-columns:repeat(4,1fr)}.write i{height:.29in;border:.5px solid #777}';

  G.add([
    { id: 'barre-chords', group: 'Chords', title: 'Barre and Movable Chords', link: 'encyclopedia', about: 'Two shapes that play every major, minor and 7th chord.', how: 'Learn two shapes. Slide them to play in any key.', css: BARRE_CSS, body: barre },
    { id: 'color-chords', group: 'Chords', title: '7th, Sus and Power Chords', link: 'encyclopedia', about: 'Eighteen chords with more color, and what each kind sounds like.', how: 'Change one or two notes and a plain chord gets a new mood.', css: COLOUR_CSS, body: colour },
    { id: 'chord-recipes', group: 'Chords', title: 'How Chords Are Built', link: 'chordtypes', about: 'Twelve chord recipes, counted in frets.', how: 'Every chord is a recipe. Start on the root and count up.', css: BUILT_CSS, body: built },
    { id: 'chords-in-keys', group: 'Chords', title: 'Chords in Each Key', link: 'progressions', about: 'Every key, its seven chords, and patterns songs use.', how: 'A key is a family of seven chords that sound good together.', css: KEYS_CSS, body: keys }
  ]);
  G.CHORDS = { SHAPES: SHAPES, FIND: FIND, FAMILIES: FAMILIES, PLAY: PLAY, RECIPES: RECIPES, ONE_FINGER: ONE_FINGER, BUILD: BUILD, KEYS: KEYS, SONGS: SONGS, BLUES: BLUES,
    barreFret: barreFret, rootNote: rootNote, notesOf: notesOf, keyChords: keyChords, inKey: inKey };
  return G;
}));
