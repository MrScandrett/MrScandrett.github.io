/* guitar-guides-scales.js: the Scales and fretboard guides (note map, major, minor, pentatonic and blues, CAGED, intervals).
 * No DOM; tested in Node. Every dot is worked out from a scale's half steps and the open strings, never typed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./guitar-guides-core.js'));
  else if (root.GuitarGuides) factory(root.GuitarGuides);
}(typeof self !== 'undefined' ? self : this, function (G) {
  'use strict';

  function mod(n) { return ((n % 12) + 12) % 12; }
  function blank() { return '<i class="blank"></i>'; }
  function answers(list) { return '<p class="answers">Answers: ' + list.map(function (a) { return '<span>' + a + '</span>'; }).join(' · ') + '</p>'; }
  function scale(GT, key) { return GT.SCALE_TYPES.filter(function (s) { return s.key === key; })[0]; }
  function names(GT, pc, type) { return type.intervals.map(function (iv) { return GT.noteName(mod(pc + iv), pc, type); }); }
  function degree(type, midi, pc) { return type.degrees[type.intervals.indexOf(mod(midi - pc))].replace('#', '♯'); }

  /* Every scale note one hand reaches from fret `base`, low to high. Where four frets miss a note,
     finger 4 stretches up for it when the note a half step below is on the same string, and finger 1 stretches back when it isn't. */
  function position(pc, type, base) {
    var out = [], m, s, f;
    var has = function (n) { return type.intervals.indexOf(mod(n - pc)) >= 0; };
    for (m = G.midi(6, base); m <= G.midi(1, base + 3); m++) {
      if (!has(m)) continue;
      var hit = null;
      for (s = 6; s >= 1 && !hit; s--) { f = m - G.midi(s, 0); if (f >= base && f <= base + 3) hit = { s: s, f: f, finger: f - base + 1 }; }
      var up = has(m - 1);
      for (s = 6; s >= 1 && !hit; s--) { f = m - G.midi(s, 0); if (f === (up ? base + 4 : base - 1)) hit = { s: s, f: f, finger: up ? 4 : 1, stretch: true }; }
      out.push({ s: hit.s, f: hit.f, finger: hit.finger, stretch: hit.stretch, midi: m, t: degree(type, m, pc), root: mod(m - pc) === 0 });
    }
    return out;
  }
  /* One octave, up from the root on `string`, taken out of a position. */
  function octave(pc, type, base, string) {
    var all = position(pc, type, base), from = all.findIndex(function (n) { return n.root && n.s === string; });
    return all.slice(from, from + type.intervals.length + 1);
  }
  function neckOf(notes, o) {
    var low = Math.min.apply(null, notes.map(function (n) { return n.f; })), high = Math.max.apply(null, notes.map(function (n) { return n.f; }));
    var from = Math.max(1, low);
    return G.neck({ from: from, frets: Math.max(o.frets || 4, high - from + 1), fretWidth: o.fretWidth || 46, gap: o.gap || 16, top: 12, label: o.label, dots: notes.map(function (n) { return { s: n.s, f: n.f, t: o.fingers ? n.finger : n.t, root: n.root, blue: n.blue }; }) });
  }
  /* Up and back down in two bars of eighth notes. */
  function upDown(notes) { return notes.concat(notes.slice(0, -1).reverse()); }
  function run(notes, label) {
    var all = upDown(notes), count = ['1', '&amp;', '2', '&amp;', '3', '&amp;', '4', '&amp;'];
    return G.tab({ step: 38, left: 42, gap: 11, label: label, cols: all.reduce(function (cols, n, i) { return cols.concat(i && i % 8 === 0 ? [{ bar: true }] : [], [[[n.s, n.f]]]); }, []),
      rows: [['Count', all.map(function (n, i) { return count[i % 8]; })], ['Finger', all.map(function (n) { return n.finger; })]] });
  }
  /* The steps between scale notes as chips: root, whole step, note… */
  function steps(type) { return type.intervals.map(function (iv, i) { return (i + 1 < type.intervals.length ? type.intervals[i + 1] : 12) - iv; }); }
  function ladder(GT, pc, type) {
    var n = names(GT, pc, type).concat(names(GT, pc, type)[0]), d = type.degrees.concat('1');
    return '<div class="chips">' + n.map(function (x, i) { return (i ? '<i>' + (steps(type)[i - 1] === 2 ? 'W' : 'H') + '</i>' : '') + '<span' + (i % 7 ? '' : ' class="r"') + '><b>' + x + '</b>' + d[i] + '</span>'; }).join('') + '</div>';
  }
  function keyNotes(GT, keys, type) {
    return '<table class="kn"><thead><tr><th>Key</th>' + type.degrees.map(function (d) { return '<th>' + d + '</th>'; }).join('') + '</tr></thead><tbody>' + keys.map(function (pc) {
      var n = names(GT, pc, type);
      return '<tr><th>' + n[0] + (type.key === 'aeolian' ? 'm' : '') + '</th>' + n.map(function (x) { return '<td>' + (x.length > 1 ? '<b>' + x + '</b>' : x) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody></table>';
  }
  var CSS = '.page .answers{margin:5px 0 0;font-size:7.5pt;color:#444;transform:rotate(180deg);text-align:center}.answers span{white-space:nowrap}.blank{display:inline-block;width:.5in;border-bottom:1px solid #111}.page table{height:auto}.page :is(th,td){height:auto}.page .cap{margin:3px 0 7px;font-size:8.8pt;line-height:1.3}.two{grid-template-columns:1fr 1fr}.fill{flex:1;margin-bottom:0}.col{display:flex;flex-direction:column;justify-content:space-between;gap:4px}' +
    '.chips{display:flex;align-items:center;justify-content:space-between;margin:4px 0}.chips span{display:grid;justify-items:center;min-width:37px;padding:2px 0;border:1.4px solid #111;border-radius:14px;background:#fff;font-size:8pt;line-height:1.2}.chips span b{font-size:12pt}.chips .r{border-radius:4px;background:var(--maj);border-color:var(--maj);color:#fff}.chips i{font:800 10.5pt system-ui,sans-serif;color:var(--min)}' +
    '.kn :is(th,td){padding:1.5px 2px;text-align:center;font-size:9pt;line-height:1.25;border-color:#aaa}.kn thead th{background:var(--min);color:#fff}.kn tbody th{background:var(--soft)}.kn td b{color:var(--maj)}';

  /* ------------------------------------------------------------ Fretboard Note Map */
  var NATURAL = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
  var OCTAVES = [[6, 3, 4, 5], [5, 3, 3, 5], [4, 2, 2, 5]];       // string, fret, then the same note an octave up
  var HUNT = [[6, 8], [5, 7], [4, 5], [3, 9], [2, 3], [1, 8]];
  function noteMap(o) {
    var W = 720, L = 46, F = 55, T = 20, Y = o.blank ? 24 : 29, H = T + 5 * Y + 40, out = '', s, f;
    var X = function (n) { return n ? L + (n - 0.5) * F : L - 18; };
    [3, 5, 7, 9, 12].forEach(function (n) { out += '<rect x="' + (X(n) - F / 2) + '" y="' + (T - 13) + '" width="' + F + '" height="' + (5 * Y + 26) + '" fill="var(--soft)"/>'; });
    for (s = 1; s <= 6; s++) out += '<path d="M' + L + ' ' + (T + (s - 1) * Y) + 'H' + (L + 12 * F) + '" stroke="#777" stroke-width="' + (0.6 + s * 0.25).toFixed(2) + '"/>';
    for (f = 0; f <= 12; f++) out += '<path d="M' + (L + f * F) + ' ' + (T - 13) + 'V' + (T + 5 * Y + 13) + '" stroke="#111" stroke-width="' + (f ? 1.2 : 5) + '"/>' + (f ? '<text class="n-f" x="' + X(f) + '" y="' + (T + 5 * Y + 33) + '" text-anchor="middle">' + f + ([3, 5, 7, 9].indexOf(f) >= 0 ? ' •' : f === 12 ? ' ••' : '') + '</text>' : '');
    for (s = 1; s <= 6; s++) for (f = 0; f <= 12; f++) {
      var n = NATURAL[G.midi(s, f) % 12], y = T + (s - 1) * Y;
      if (o.blank && f) continue;
      if (n) out += (n === 'C' && !o.blank ? '<rect x="' + (X(f) - 11) + '" y="' + (y - 11) + '" width="22" height="22" rx="4" fill="var(--maj)"/>' : '<circle cx="' + X(f) + '" cy="' + y + '" r="11.5" fill="' + (f ? 'var(--min)' : '#111') + '"/>') + '<text class="n-n" x="' + X(f) + '" y="' + (y + 4.6) + '" text-anchor="middle">' + n + '</text>';
      else out += '<circle cx="' + X(f) + '" cy="' + y + '" r="3.2" fill="#fff" stroke="#777"/>';
    }
    return '<svg class="map" viewBox="0 0 ' + (W - 8) + ' ' + H + '" role="img" aria-label="' + o.label + '">' + out + '</svg>';
  }
  function map() {
    return noteMap({ label: 'The natural notes on every string from open to fret 12, thin string on top' }) +
      '<p class="cap">Thin string on top, like tab. Squares are C. A small circle is a sharp or flat: one fret above the letter on its left (♯), one fret below the letter on its right (♭).</p>' +
      '<div class="grid rules"><div class="panel soft"><h2>Two pairs touch</h2><p>B–C and E–F are one fret apart. All the other letters are two frets apart.</p></div><div class="panel soft"><h2>Fret 12 starts over</h2><p>Fret 12 is the open string, one octave higher. The whole map repeats from there.</p></div><div class="panel soft"><h2>Use the markers</h2><p>On string 6, frets 3, 5 and 7 are G, A and B. On string 5 they are C, D and E.</p></div></div>' +
      '<div class="grid three">' + OCTAVES.map(function (o) {
        var n = G.noteName(o[0], o[1]);
        return '<div class="panel"><h2>Octave from string ' + o[0] + '</h2>' + G.neck({ from: o[1], frets: 4, fretWidth: 44, gap: 14, label: 'Octave shape from string ' + o[0], dots: [{ s: o[0], f: o[1], t: n, root: true }, { s: o[2], f: o[3], t: n, root: true }] }) + '<p>Two strings thinner, ' + (o[3] - o[1]) + ' frets higher.</p></div>';
      }).join('') + '</div>' +
      '<div class="panel col fill hunt"><h2>Try this: fill in the map, then name these notes</h2>' + noteMap({ blank: true, label: 'A blank fretboard to fill in' }) + '<div class="asks">' + HUNT.map(function (q, i) { return '<span><b>' + (i + 1) + '</b> String ' + q[0] + ', fret ' + q[1] + ' ' + blank() + '</span>'; }).join('') + '</div>' + answers(HUNT.map(function (q, i) { return (i + 1) + ' ' + G.noteName(q[0], q[1]); })) + '</div>';
  }
  var MAP_CSS = CSS + '.map{display:block;width:100%;height:auto}.n-n{fill:#fff;font-size:13px;font-weight:800}.n-f{font-size:11px;font-weight:700;fill:#333}.rules{grid-template-columns:repeat(3,1fr)}.three{grid-template-columns:repeat(3,1fr)}.three .neck{height:1.1in}.asks{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 10px;font-size:9.5pt}.hunt .answers{margin:0}';

  /* ------------------------------------------------------------ Major and Minor Scale */
  /* root pitch, base fret, string the root sits on */
  var MAJOR_SHAPES = [{ pc: 7, base: 2, string: 6 }, { pc: 0, base: 2, string: 5 }];
  var MINOR_SHAPES = [{ pc: 9, base: 5, string: 6 }, { pc: 2, base: 5, string: 5 }];
  var KEYS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];
  var MINOR_KEYS = [9, 4, 11, 6, 2, 7, 0];
  function shapePanel(GT, shape, type, word) {
    var all = position(shape.pc, type, shape.base), name = GT.noteName(shape.pc, shape.pc, type), finger = octave(shape.pc, type, shape.base, shape.string)[0].finger;
    return '<div class="panel"><h2>Root on string ' + shape.string + ': ' + name + ' ' + word + '</h2>' + neckOf(all, { frets: 4, fretWidth: 58, label: name + ' ' + word + ' scale, root on string ' + shape.string }) + '<p>Start with finger ' + finger + ' on a square. Slide the shape to change key.</p></div>';
  }
  function major(GT) {
    var type = scale(GT, 'ionian');
    return '<div class="panel soft"><h2>The recipe: W W H W W W H</h2>' + ladder(GT, 0, type) + '<p><b>W</b> is a whole step, two frets. <b>H</b> is a half step, one fret. Start on any note, follow the recipe, and you get that key.</p></div>' +
      '<div class="grid two shapes">' + MAJOR_SHAPES.map(function (s) { return shapePanel(GT, s, type, 'major'); }).join('') + '</div>' +
      '<p class="cap">Squares are the root, the home note. Numbers count up the scale. Use one finger for each fret. Stretch for a note that is one fret outside.</p>' +
      '<div class="panel try"><h2>Try this: C major, up and down</h2>' + run(octave(0, type, 2, 5), 'C major scale in tab, up and down') + '</div>' +
      '<div class="grid keyrow fill"><div><h2>The notes in every key</h2>' + keyNotes(GT, KEYS, type) + '</div><div class="col"><div class="panel soft"><h2>What it sounds like</h2><p>Bright and settled. Sing <b>do re mi fa so la ti do</b>. That is the major scale.</p></div><div class="panel"><h2>Practice steps</h2><ol><li>Say each note name as you play it.</li><li>Say each number instead.</li><li>Move the shape up two frets. What key are you in now?</li><li>Make up a tune. End on a square.</li></ol></div><div class="panel"><h2>My speed (BPM)</h2><p class="days">' + dayBoxes() + '</p></div></div></div>';
  }
  function dayBoxes() { return [1, 2, 3, 4, 5].map(function (d) { return '<span>Day ' + d + '</span>'; }).join(''); }
  function minor(GT) {
    var type = scale(GT, 'aeolian'), maj = scale(GT, 'ionian');
    var kinds = [['aeolian', 'Natural', 'Dark, calm.'], ['harmonicMinor', 'Harmonic', '7 is raised. Dramatic.'], ['melodicMinor', 'Melodic', '6 and 7 are raised.']];
    return '<div class="panel soft"><h2>The recipe: W H W W H W W</h2>' + ladder(GT, 9, type) + '<p>Next to a major scale, three notes drop one fret: the 3rd, the 6th and the 7th (♭3, ♭6, ♭7).</p></div>' +
      '<div class="grid two shapes">' + MINOR_SHAPES.map(function (s) { return shapePanel(GT, s, type, 'minor'); }).join('') + '</div>' +
      '<div class="panel try"><h2>Try this: D minor, up and down</h2>' + run(octave(2, type, 5, 5), 'D minor scale in tab, up and down') + '</div>' +
      '<div class="grid two"><div class="panel soft"><h2>Relatives share notes</h2><p>A minor and C major have the same seven notes. Only home is different. To find the relative minor, go down three frets from the major root.</p><p class="rel">' + [0, 7, 2, 5].map(function (pc) { return '<b>' + GT.noteName(pc, pc, maj) + ' → ' + GT.noteName(mod(pc - 3), mod(pc - 3), type) + 'm</b>'; }).join('') + '</p></div>' +
        '<div class="panel"><h2>Three kinds, all from A</h2><table class="kinds"><tbody>' + kinds.map(function (k) { return '<tr><th>' + k[1] + '</th><td><b>' + names(GT, 9, scale(GT, k[0])).join(' ') + '</b></td><td>' + k[2] + '</td></tr>'; }).join('') + '</tbody></table></div></div>' +
      '<div class="grid keyrow fill"><div><h2>The notes in common minor keys</h2>' + keyNotes(GT, MINOR_KEYS, type) + '</div><div class="col"><div class="panel"><h2>Hear the difference</h2><ol><li>Play A major, then A minor.</li><li>Listen for the 3rd.</li><li>End on A, then on C. Which is home?</li></ol></div><div class="panel"><h2>My speed (BPM)</h2><p class="days">' + dayBoxes() + '</p></div></div></div>';
  }
  var SCALE_CSS = CSS + '.shapes{margin-top:8px}.shapes .neck{height:1.34in}.try{margin-bottom:8px}.try .tab{height:1.16in}.keyrow{grid-template-columns:1.45fr 1fr;gap:12px}.keyrow>.col{justify-content:flex-start;gap:8px}.days{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}.days span{height:.42in;border:1px solid #777;border-radius:4px;text-align:center;font-size:7pt;line-height:1.5}.rel{display:flex;justify-content:space-between;margin-top:6px!important;font-size:10.5pt!important}.kinds :is(th,td){padding:4px 3px;border-width:1px 0;font-size:8.6pt;line-height:1.3;white-space:nowrap}';

  /* ------------------------------------------------------------ Pentatonic and Blues */
  /* Box k: two notes on every string, starting from scale note k on string 6. */
  function pentBox(pc, k) {
    var iv = [0, 3, 5, 7, 10], deg = ['1', '♭3', '4', '5', '♭7'], first = mod(pc - 4), notes = [], i;
    for (i = 0; i < 12; i++) {
      var step = k + i, m = 40 + first + iv[step % 5] + 12 * Math.floor(step / 5), s = 6 - Math.floor(i / 2);
      notes.push({ s: s, f: m - G.midi(s, 0), midi: m, t: deg[step % 5], root: step % 5 === 0 });
    }
    return notes;
  }
  /* The blue note (♭5) inside a box, wherever the box's frets reach it. */
  function withBlue(pc, notes) {
    var low = Math.min.apply(null, notes.map(function (n) { return n.f; })), high = Math.max.apply(null, notes.map(function (n) { return n.f; })), out = notes.slice(), s, f;
    for (s = 6; s >= 1; s--) for (f = low; f <= high; f++) if (mod(G.midi(s, f) - pc) === 6) out.push({ s: s, f: f, midi: G.midi(s, f), t: '♭5', blue: true });
    return out;
  }
  function finger(notes) { var low = Math.min.apply(null, notes.map(function (n) { return n.f; })); return notes.map(function (n) { return Object.assign({ finger: Math.min(4, n.f - low + 1) }, n); }); }
  var LICK = [[2, 8, '1'], [2, 5, '&amp;'], [3, 8, '2'], [3, 7, '&amp;'], [3, 5, '3'], [4, 7, '4'], null, [4, 7, '1'], [3, 5, '&amp;'], [3, 7, '2'], [3, 8, '&amp;'], [2, 5, '3 (4)']];
  function penta(GT) {
    var boxes = [0, 1, 2, 3, 4].map(function (k) { return pentBox(9, k); }), lick = LICK.filter(Boolean), type = scale(GT, 'blues');
    var one = finger(boxes[0]), up = one;
    return '<div class="grid lead"><div class="panel"><h2>Learn this first: box 1 in A minor</h2>' + neckOf(one, { fretWidth: 66, gap: 18, fingers: true, label: 'A minor pentatonic box 1 with finger numbers' }) + '<p>Numbers are fingers. Squares are A, the root. Move finger 1 on string 6 to change key.</p></div>' +
        '<div class="panel soft"><h2>Add the blue note</h2>' + neckOf(withBlue(9, boxes[0]), { fretWidth: 66, gap: 18, label: 'A blues scale in box 1' }) + '<p>The diamond is ♭5, the blue note. Slide through it. Don’t stop on it. Now you have the blues scale: ' + names(GT, 9, type).join(' ') + '.</p></div></div>' +
      '<h2>Five boxes cover the whole neck (A minor)</h2><div class="fives">' + boxes.map(function (b, i) {
        var low = Math.min.apply(null, b.map(function (n) { return n.f; }));
        return '<div><b>Box ' + (i + 1) + '</b> <span>from fret ' + low + '</span>' + neckOf(b, { frets: 5, fretWidth: 27, gap: 17, label: 'Box ' + (i + 1) + ' of A minor pentatonic, from fret ' + low }) + '</div>';
      }).join('') + '</div><p class="cap">Each box starts where the last one ends. After box 5, box 1 comes back at fret 17. Box 5 also works 12 frets lower, at fret ' + (Math.min.apply(null, boxes[4].map(function (n) { return n.f; })) - 12) + '.</p>' +
      '<div class="grid two"><div class="panel soft"><h2>Five notes, no wrong turns</h2><p>Minor pentatonic is the minor scale without notes 2 and ♭6. Those two clash most easily, so the five left are safe to play with.</p></div><div class="panel soft"><h2>One shape, two moods</h2><p>' + names(GT, 9, scale(GT, 'minorPent')).join(' ') + ' is A minor pentatonic. Start and end on C and it is C major pentatonic: ' + names(GT, 0, scale(GT, 'majorPent')).join(' ') + '.</p></div></div>' +
      '<div class="panel warm"><h2>Warm up: climb box 1, then come back down</h2>' + G.tab({ step: 46, left: 42, gap: 10, label: 'Box 1 of A minor pentatonic, going up', cols: up.map(function (n) { return [[n.s, n.f]]; }), rows: [['Finger', up.map(function (n) { return n.finger; })]] }) + '</div>' +
      '<div class="panel col fill"><h2>Try this: a blues lick in box 1</h2>' + G.tab({ step: 46, left: 42, gap: 11, label: 'A blues lick in box 1', cols: LICK.map(function (n) { return n ? [[n[0], n[1]]] : { bar: true }; }), rows: [['Count', lick.map(function (n) { return n[2]; })], ['Note', lick.map(function (n) { return GT.noteName(mod(G.midi(n[0], n[1])), 9, type); }), 'note']] }) +
        '<p>Play it over an A7 or Am chord. Then change the ending and make it yours.</p></div>';
  }
  var PENTA_CSS = CSS + '.lead{grid-template-columns:1fr 1fr}.lead .neck{height:1.55in}.fives{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}.fives>div{border:1.3px solid var(--min);border-radius:8px;padding:3px 5px;font-size:9pt}.fives b{color:var(--min)}.fives span{font-size:8pt}.fives .neck{width:100%}.warm{margin-bottom:8px}.warm .tab{height:.92in}.fill .tab{height:1.3in}';

  /* ------------------------------------------------------------ CAGED */
  var CAGED = ['C', 'A', 'G', 'E', 'D'];
  var FIVE_WAYS = 'G';
  function cagedShape(GT, name, form) {
    var c = G.chord(GT, name, form === name ? null : form);
    c.at = c.frets.filter(function (f) { return typeof f === 'number'; }); c.low = Math.min.apply(null, c.at); c.high = Math.max.apply(null, c.at);
    c.rootStrings = c.degrees.map(function (d, i) { return d && d.isRoot ? 6 - i : 0; }).filter(Boolean);
    return c;
  }
  function cagedNeck(GT) {
    var tones = [0, 4, 7], dots = [], s, f;
    for (s = 1; s <= 6; s++) for (f = 1; f <= 15; f++) { var i = tones.indexOf(G.midi(s, f) % 12); if (i >= 0) dots.push({ s: s, f: f, t: ['C', 'E', 'G'][i], root: !i }); }
    return G.neck({ frets: 15, fretWidth: 44, gap: 17, top: 46, marks: true, label: 'Every C, E and G up to fret 15, with the five shapes marked above', dots: dots, draw: function (X, Y) {
      return CAGED.map(function (form, i) {
        var c = cagedShape(GT, 'C', form), a = X(Math.max(1, c.low)) - 20, b = X(c.high) + 20, y = i % 2 ? 26 : 9;
        return '<path class="t-line" d="M' + a + ' ' + (y + 6) + 'V' + y + 'H' + ((a + b) / 2 - 24) + 'M' + ((a + b) / 2 + 24) + ' ' + y + 'H' + b + 'V' + (y + 6) + '"/><text class="t-mark" x="' + (a + b) / 2 + '" y="' + (y + 4) + '" text-anchor="middle">' + form + ' shape</text>';
      }).join('') + [1, 2, 3, 4, 5, 6].map(function (n) { var t = tones.indexOf(G.midi(n, 0) % 12); return t < 0 ? '' : '<text class="t-row" x="' + X(0) + '" y="' + (Y(n) + 3.5) + '" text-anchor="middle">' + '○' + '</text>'; }).join('');
    } });
  }
  function caged(GT) {
    var ways = CAGED.map(function (f) { return cagedShape(GT, FIVE_WAYS, f); });
    return '<div class="grid why"><div class="panel soft"><h2>Five shapes you already know</h2><p>C, A, G, E and D are open chords. Slide any of them up the neck, use finger 1 as the nut, and it becomes a new chord. The shape keeps its old name. The chord gets the name of its root.</p></div><div class="panel soft"><h2>They link like a chain</h2><p>Going up the neck, one chord always uses the shapes in the order <b>C → A → G → E → D</b>, then C again, 12 frets higher.</p></div></div>' +
      '<h2>One chord, five places: all of these are C major</h2><div class="fives">' + CAGED.map(function (form) {
        var c = cagedShape(GT, 'C', form);
        return '<article class="cc ' + (form === 'C' ? 'maj' : 'min') + '"><h3>' + form + ' <small>shape</small></h3>' + G.box(GT, c) + '<p>' + (c.low ? 'Frets ' + c.low + ' to ' + c.high : 'Open') + '</p><p class="rs">Roots: ' + (c.rootStrings.length === 1 ? 'string ' : 'strings ') + c.rootStrings.join(', ') + '</p></article>';
      }).join('') + '</div>' +
      '<div class="panel long"><h2>The chain on the neck</h2>' + cagedNeck(GT) + '<p>Every C, E and G is marked. Squares are C. Neighbor shapes share the notes where they meet.</p></div>' +
      '<div class="grid fill last"><div class="panel"><h2>How to use it</h2><ol><li>The full G and D shapes are big stretches. Play only the three or four strings you can reach.</li><li>Learn the E and A shapes first. They are your barre chords.</li><li>Find the root of each shape. Say its name.</li><li>Play one chord in two shapes without looking down.</li></ol></div>' +
        '<div class="panel col"><h2>Try this: ' + FIVE_WAYS + ' five ways</h2><p>Write the lowest fret of each shape when the chord is ' + FIVE_WAYS + '. Write 0 for open.</p><table class="ways"><tbody><tr>' + ways.map(function (c, i) { return '<th>' + CAGED[i] + ' shape</th>'; }).join('') + '</tr><tr>' + ways.map(function () { return '<td></td>'; }).join('') + '</tr></tbody></table><p>Hint: use the roots and your note map.</p>' + answers(ways.map(function (c, i) { return CAGED[i] + ' shape ' + c.low; })) + '</div></div>';
  }
  var CAGED_CSS = G.CARD_CSS + CSS + '.why{grid-template-columns:1.15fr 1fr}.fives{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin-bottom:8px}.fives .gc-chordbox{height:1.5in}.gc-cb-fret{font-size:13px;font-weight:800;fill:#111}.page .cc .rs{font-weight:500;font-size:8pt}.long{margin-bottom:8px}.last{grid-template-columns:1fr 1.1fr}.last li{margin-bottom:5px}.ways :is(th,td){text-align:center;font-size:8.5pt;padding:3px 1px}.ways td{height:.38in}';

  /* ------------------------------------------------------------ Intervals */
  /* half steps, name, short name, the start of a tune people know */
  var INTERVALS = [[1, 'minor 2nd', '♭2', 'Jaws theme'], [2, 'major 2nd', '2', 'Happy Birthday (“Hap-py <b>birth</b>”)'], [3, 'minor 3rd', '♭3', 'Greensleeves'], [4, 'major 3rd', '3', 'When the Saints Go Marching In'], [5, 'perfect 4th', '4', 'Amazing Grace'], [6, 'tritone', '♭5', 'The Simpsons theme'], [7, 'perfect 5th', '5', 'Twinkle, Twinkle (“twinkle <b>twin</b>”)'], [8, 'minor 6th', '♭6', 'Go Down, Moses'], [9, 'major 6th', '6', 'My Bonnie Lies over the Ocean'], [10, 'minor 7th', '♭7', 'Somewhere (West Side Story)'], [11, 'major 7th', '7', 'Take On Me (chorus)'], [12, 'octave', '8', 'Over the Rainbow']];
  var FROM_C = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B', 'C'];
  var MAPS = [{ s: 6, f: 5 }, { s: 5, f: 5 }, { s: 4, f: 5 }];
  var COUNT = [[0, 7], [7, 11], [9, 0], [4, 0]];
  function label(iv) { return iv === 0 ? 'R' : iv === 12 ? '8' : INTERVALS[iv - 1][2]; }
  /* Each interval once, on the root's string or the next two or three, inside one hand's reach. */
  function around(rootAt) {
    var base = G.midi(rootAt.s, rootAt.f), out = [], iv, s, f;
    for (iv = 0; iv <= 12; iv++) for (s = rootAt.s; s >= 1; s--) { f = base + iv - G.midi(s, 0); if (f >= rootAt.f - 1 && f <= rootAt.f + 3) { if (s === rootAt.s && f > rootAt.f + 3) continue; out.push({ s: s, f: f, t: label(iv), root: iv % 12 === 0, iv: iv }); break; } }
    return out;
  }
  function intervals(GT) {
    var chromatic = function (pc) { return GT.noteName(pc, 0, scale(GT, 'ionian')); };
    return '<div class="grid why"><div class="panel soft"><h2>Count the frets</h2><p>An interval is the distance between two notes. One fret is one half step. Count from the low note to the high note.</p></div><div class="panel soft"><h2>Why it matters</h2><p>Scales and chords are made of intervals. If you know the shape, you can play it from any note.</p></div></div>' +
      '<table class="iv"><thead><tr><th>Frets</th><th>Name</th><th>Short</th><th>From C</th><th>Hear it at the start of…</th><th>I can hear it</th></tr></thead><tbody>' + INTERVALS.map(function (i) { return '<tr><th>' + i[0] + '</th><td><b>' + i[1] + '</b></td><td><b class="s">' + i[2] + '</b></td><td>C → ' + FROM_C[i[0]] + '</td><td>' + i[3] + '</td><td>☐</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="cap">Bold word parts show where the jump lands. The tritone can be called ♭5 or ♯4.</p>' +
      '<h2>Interval maps: find any interval from the root (R)</h2><div class="grid maps">' + MAPS.map(function (m) { return '<div class="panel"><h2>Root on string ' + m.s + '</h2>' + G.neck({ from: m.f - 1, frets: 5, fretWidth: 36, gap: 20, dot: 9, label: 'Intervals around a root on string ' + m.s, dots: around(m) }) + '</div>'; }).join('') + '</div>' +
      '<div class="grid fill two"><div class="panel soft col"><h2>Watch string 2</h2><p>Most strings are 5 half steps apart. Strings 3 and 2 are only 4 apart. So when a shape crosses from string 3 to string 2, move that note <b>one fret higher</b>. That is why the third map looks different.</p><p>Look at the octave: 2 frets higher on the first two maps, 3 frets higher on the third.</p></div>' +
        '<div class="panel col"><h2>Try this: how many half steps?</h2><ol class="count">' + COUNT.map(function (q) { return '<li>' + chromatic(q[0]) + ' up to ' + chromatic(q[1]) + ': ' + blank() + '</li>'; }).join('') + '</ol><p>Now play each one and sing it.</p>' + answers(COUNT.map(function (q, i) { var n = mod(q[1] - q[0]); return (i + 1) + ' ' + n + ', ' + INTERVALS[n - 1][1]; })) + '</div></div>';
  }
  var INT_CSS = CSS + '.why{grid-template-columns:1fr 1fr}.iv :is(th,td){padding:2.5px 6px;font-size:9.3pt;line-height:1.3;border-color:#aaa}.iv thead th{background:var(--min);color:#fff;font-size:8.5pt}.iv :is(th,td):is(:nth-child(1),:nth-child(3),:nth-child(4),:nth-child(6)){text-align:center}.iv .s{color:var(--maj)}.maps{grid-template-columns:repeat(3,1fr)}.maps .neck{height:1.42in}.count{columns:2;line-height:1.9!important}';

  G.add([
    { id: 'note-map', group: 'Scales and fretboard', title: 'Fretboard Note Map', link: 'anatomy', about: 'Every natural note to fret 12, octave shapes, and a blank map.', how: 'Twelve frets, seven letters. Learn one string at a time.', css: MAP_CSS, body: map },
    { id: 'major-scale', group: 'Scales and fretboard', title: 'The Major Scale', link: 'scales', about: 'The recipe, two movable shapes, and the notes in all 12 keys.', how: 'This is the scale that all the others are measured by.', css: SCALE_CSS, body: major },
    { id: 'minor-scale', group: 'Scales and fretboard', title: 'The Minor Scale', link: 'scales', about: 'The recipe, two shapes, relatives, and three kinds of minor.', how: 'Lower three notes of the major scale and the mood turns darker.', css: SCALE_CSS, body: minor },
    { id: 'pentatonic-blues', group: 'Scales and fretboard', title: 'Pentatonic and Blues', link: 'scales', about: 'Five boxes, the blue note, and a lick to play.', how: 'Five notes, five boxes. This is where most guitar solos start.', css: PENTA_CSS, body: penta },
    { id: 'caged', group: 'Scales and fretboard', title: 'The CAGED System', link: 'encyclopedia', about: 'Play any major chord in five places on the neck.', how: 'Five open chord shapes link up to cover the whole neck.', css: CAGED_CSS, body: caged },
    { id: 'intervals', group: 'Scales and fretboard', title: 'Intervals', link: 'intervals', about: 'Twelve distances, songs to remember them, and shapes to play them.', how: 'Intervals are the distances between notes. Hear them, count them, play them.', css: INT_CSS, body: intervals }
  ]);
  G.SCALES = { NATURAL: NATURAL, OCTAVES: OCTAVES, HUNT: HUNT, MAJOR_SHAPES: MAJOR_SHAPES, MINOR_SHAPES: MINOR_SHAPES, KEYS: KEYS, MINOR_KEYS: MINOR_KEYS, LICK: LICK, CAGED: CAGED, INTERVALS: INTERVALS, FROM_C: FROM_C, MAPS: MAPS, COUNT: COUNT,
    scale: scale, names: names, steps: steps, position: position, octave: octave, pentBox: pentBox, withBlue: withBlue, finger: finger, cagedShape: cagedShape, around: around };
  return G;
}));
