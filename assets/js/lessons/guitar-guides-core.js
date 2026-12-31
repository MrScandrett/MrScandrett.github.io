/* guitar-guides-core.js: the ready-made guitar guides, one letter page each (no DOM; tested in Node).
 *
 * Every shape comes from GuitarTheory (guitar-chords.js), so paper and screen always agree, and the words that
 * describe a shape (strings to strum, the note that turns major into minor) are worked out from it.
 * A guide is { id, group, title, about, how, link, css, body(GT) }. guitar-guides.js lists them on the shelf in #guides and
 * prints them through worksheet-kit.js. This file holds the drawing helpers and Open Chords; guitar-guides-basics.js
 * holds First steps, guitar-guides-chords.js the other chord sheets, guitar-guides-scales.js the scale and fretboard sheets,
 * guitar-guides-techniques.js the technique sheets, guitar-guides-practice.js the practice sheets. add() files a guide under its group in GROUPS and numbers the sheets in shelf order.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GuitarGuides = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  var OPENS = [64, 59, 55, 50, 45, 40];          // strings 1 to 6, thin to thick, as tab prints them
  var NOTES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  function midi(string, fret) { return OPENS[string - 1] + fret; }
  function noteName(string, fret) { return NOTES[midi(string, fret) % 12]; }

  /* Tab. cols: one entry per moment, each a list of [string 1-6, what to print]. A column can also carry { bar: true } or
     { notes, gap } to take more room. rows: [label, one value per note column] printed under the lines. draw(X, Y) adds marks. */
  function tab(o) {
    var G = o.gap || 11, T = o.top || 10, L = o.left == null ? 30 : o.left, step = o.step || 30, x = L + (o.lead || 16), xs = [], out = '';
    var Y = function (s) { return T + (s - 1) * G; };
    var bars = [];
    o.cols.forEach(function (c) {
      if (c.bar) { bars.push(x - step / 2 + 5); x += 10; return; }
      xs.push(x); x += c.gap || step;
    });
    var W = o.width || x - step / 2 + 6, H = T + 5 * G + 8 + (o.rows || []).length * 16, i;
    for (i = 1; i <= 6; i++) out += '<path d="M' + L + ' ' + Y(i) + 'H' + (W - 1) + '" stroke="#555" stroke-width="' + (o.thick ? (0.6 + i * 0.22).toFixed(2) : 0.9) + '"/>';
    [L, W - 1].concat(bars).forEach(function (b) { out += '<path d="M' + b + ' ' + T + 'V' + Y(6) + '" stroke="#111" stroke-width="1.2"/>'; });
    if (L >= 20) ['e', 'B', 'G', 'D', 'A', 'E'].forEach(function (n, k) { out += '<text class="t-str" x="' + (L - 6) + '" y="' + (Y(k + 1) + 3.5) + '" text-anchor="end">' + n + '</text>'; });
    var k = 0;
    o.cols.forEach(function (c) {
      if (c.bar) return;
      (c.notes || c).forEach(function (n) {
        var t = String(n[1]), w = 5 + t.replace(/&\w+;/g, '-').length * 6.4;
        out += '<rect x="' + (xs[k] - w / 2) + '" y="' + (Y(n[0]) - 6) + '" width="' + w + '" height="12" fill="var(--tab-bg,#fff)"/><text class="t-num" x="' + xs[k] + '" y="' + (Y(n[0]) + 4) + '" text-anchor="middle">' + t + '</text>';
      });
      k++;
    });
    (o.rows || []).forEach(function (row, j) {
      var y = Y(6) + 20 + j * 16;
      if (row[0]) out += '<text class="t-row" x="2" y="' + y + '">' + row[0] + '</text>';
      row[1].forEach(function (v, m) { out += '<text class="t-row ' + (row[2] || '') + '" x="' + xs[m] + '" y="' + y + '" text-anchor="middle">' + v + '</text>'; });
    });
    if (o.draw) out += o.draw(xs, Y);
    return '<svg class="tab" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + o.label + '">' + out + '</svg>';
  }

  /* A piece of the neck lying down, thin string on top like tab. dots: { s, f, t, root, blue }; f 0 sits left of the nut.
     A root is a square, as in the chord boxes; a blue note is a white diamond. plain: no string letters or fret numbers. */
  function neck(o) {
    var from = o.from || 1, n = o.frets || 4, FW = o.fretWidth || 44, G = o.gap || 13, L = o.plain ? 8 : 34, T = o.top || 10, W = L + n * FW + 6, H = T + 5 * G + (o.plain ? 8 : 24), out = '', i;
    var X = function (f) { return f === 0 ? L - 9 : L + (f - from + 0.5) * FW; }, Y = function (s) { return T + (s - 1) * G; }, R = Math.min(o.dot || 7.6, G / 2 - 0.4);
    if (o.marks) for (i = from; i < from + n; i++) { if ([3, 5, 7, 9, 15].indexOf(i) >= 0) out += '<circle cx="' + X(i) + '" cy="' + Y(3.5) + '" r="3" fill="#ccc"/>'; if (i === 12) out += '<circle cx="' + X(i) + '" cy="' + Y(2.5) + '" r="3" fill="#ccc"/><circle cx="' + X(i) + '" cy="' + Y(4.5) + '" r="3" fill="#ccc"/>'; }
    for (i = 1; i <= 6; i++) out += '<path d="M' + L + ' ' + Y(i) + 'H' + (L + n * FW) + '" stroke="#555" stroke-width="' + (0.6 + i * 0.22).toFixed(2) + '"/>' + (o.plain ? '' : '<text class="t-str" x="' + (L - 20) + '" y="' + (Y(i) + 3.5) + '" text-anchor="end">' + ['e', 'B', 'G', 'D', 'A', 'E'][i - 1] + '</text>');
    for (i = 0; i <= n; i++) out += '<path d="M' + (L + i * FW) + ' ' + (T - 2) + 'V' + (Y(6) + 2) + '" stroke="#111" stroke-width="' + (i === 0 && from === 1 ? 4 : 1.3) + '"/>';
    if (!o.plain) for (i = 0; i < n; i++) out += '<text class="t-row" x="' + X(from + i) + '" y="' + (Y(6) + 18) + '" text-anchor="middle">' + (from + i) + '</text>';
    (o.dots || []).forEach(function (d) {
      var x = X(d.f), y = Y(d.s);
      if (d.f === 0 && !d.t) { out += '<circle cx="' + x + '" cy="' + y + '" r="4.2" fill="#fff" stroke="#111" stroke-width="1.6"/>'; return; }
      out += d.root ? '<rect x="' + (x - R) + '" y="' + (y - R) + '" width="' + 2 * R + '" height="' + 2 * R + '" rx="2.5" fill="var(--maj)"/>'
        : d.blue ? '<path d="M' + x + ' ' + (y - R - 1.4) + 'l' + (R + 1.4) + ' ' + (R + 1.4) + 'l' + (-R - 1.4) + ' ' + (R + 1.4) + 'l' + (-R - 1.4) + ' ' + (-R - 1.4) + 'z" fill="#fff" stroke="var(--min)" stroke-width="1.6"/>'
        : '<circle cx="' + x + '" cy="' + y + '" r="' + R + '" fill="#111"/>';
      out += '<text x="' + x + '" y="' + (y + R * 0.48).toFixed(1) + '" text-anchor="middle" class="t-dot" style="font-size:' + (R * (String(d.t).length > 1 ? 1.15 : 1.36)).toFixed(1) + 'px' + (d.blue ? ';fill:#111' : '') + '">' + (d.t == null ? '' : d.t) + '</text>';
    });
    if (o.draw) out += o.draw(X, Y);
    return '<svg class="neck" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + o.label + '">' + out + '</svg>';
  }

  /* name: a letter, ♯ or ♭ if it has one, then the chord type: 'B♭m7'. form: 'E' or 'A' for that movable shape. */
  function chord(GT, name, form) {
    var letter = /^[A-G][♯♭]?/.exec(name)[0], root = (PC[name[0]] + (letter[1] === '♯' ? 1 : letter[1] === '♭' ? 11 : 0)) % 12, suffix = name.slice(letter.length);
    var type = GT.CHORD_TYPES.filter(function (t) { return t.suffix === suffix; })[0];
    var shape = GT.getChordShape(root, type, 0, form || null);
    return { name: name, full: letter + ' ' + type.name.toLowerCase(), root: root, type: type, frets: shape.frets, fingers: shape.fingers,
      degrees: GT.computeDegrees(root, type, shape.frets) };
  }
  function box(GT, c) {
    return GT.chordBoxSVG(c.frets, c.fingers, c.degrees, c.full + ' chord diagram', 4);
  }
  function strum(c) {
    var on = [];
    c.frets.forEach(function (f, i) { if (typeof f === 'number') on.push(6 - i); });
    if (on[on.length - 1] !== 1) return 'Only strings ' + on.join(', ');
    return on.length === 6 ? 'Strum all 6 strings' : 'Strum ' + on.length + ' strings';
  }
  /* The one string that differs between two shapes: { string: 3, from: 1, to: 0 }. */
  function oneMove(a, b) {
    var moved = [];
    a.frets.forEach(function (f, i) { if (f !== b.frets[i]) moved.push({ string: 6 - i, from: f, to: b.frets[i] }); });
    return moved.length === 1 ? moved[0] : null;
  }
  function chordCard(GT, name, cls, form) {
    var c = chord(GT, name, form);
    return '<article class="cc ' + cls + '"><h3>' + c.name + ' <small>' + c.type.name.toLowerCase() + '</small></h3>' + box(GT, c) + '<p>' + strum(c) + '</p></article>';
  }

  /* ---- Open Chords */
  var MAJOR = ['E', 'A', 'D', 'G', 'C'], MINOR = ['Em', 'Am', 'Dm'];
  var CHANGES = [
    ['E', 'Am', 'Same shape. Move all three fingers over one string.'],
    ['Am', 'C', 'Keep fingers 1 and 2 down. Move finger 3 to string 5, fret 3.'],
    ['G', 'D', 'Slide finger 3 from string 1 to string 2. Same fret.']
  ];
  var SONGS = [['Em', 'Am'], ['G', 'C', 'D', 'G'], ['C', 'Am', 'Dm', 'G']];

  /* A real D chord with every mark named. The chord box is 210 units wide; it sits at x = 158, three quarters size. */
  function anatomy(GT) {
    var left = [[20, 185, 18, '× Do not play'], [45, 188, 30, 'Thick line: the nut'], [98, 189, 95, 'Third space: fret 3'], [150, 183, 145, 'String names']];
    var right = [[16, 235, 18, 'Circle on top: play it open'], [54, 304, 66, 'Number: which finger'], [94, 284, 95, 'Square, or filled circle on top: the'], [163, 304, 159, 'Its job in the chord: root, 3rd or 5th']];
    var o = '<svg class="anatomy" viewBox="0 0 560 174" role="img" aria-label="A D major chord box with each mark named">';
    o += box(GT, chord(GT, 'D')).replace('<svg ', '<svg x="158" y="0" width="157.5" height="172.5" ');
    left.forEach(function (c) { o += '<path d="M136 ' + (c[0] - 4) + 'L' + c[1] + ' ' + c[2] + '"/><text x="132" y="' + c[0] + '" text-anchor="end">' + c[3] + '</text>'; });
    right.forEach(function (c) { o += '<path d="M334 ' + (c[0] - 4) + 'L' + c[1] + ' ' + c[2] + '"/><text x="338" y="' + c[0] + '">' + c[3] + '</text>'; });
    return o + '<text x="338" y="108">root, the note that names the chord</text></svg>';
  }
  /* Fretting hand, palm toward you, so the fingers read 1 2 3 4 from left to right. picking: the other hand, named p i m a. */
  function hand(picking) {
    var f = [[46, 34, 1], [70, 22, 2], [94, 30, 3], [118, 50, 4]];
    if (picking) f = [[12, 50, ''], [36, 30, 'a'], [60, 22, 'm'], [84, 34, 'i']];
    var flip = picking ? ' transform="translate(150 0) scale(-1 1)"' : '';
    return '<svg class="hand" viewBox="0 0 150 172" role="img" aria-label="' + (picking ? 'Right hand with the palm toward you: p thumb, i index, m middle, a ring finger' : 'Left hand with the palm toward you: 1 index, 2 middle, 3 ring, 4 little finger') + '">' +
      '<g fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"' + flip + '><path d="M46 104L22 78a9 9 0 0 0-15 11l27 44"/>' +
      [[46, 34], [70, 22], [94, 30], [118, 50]].map(function (p) { return '<path d="M' + p[0] + ' 104V' + (p[1] + 10) + 'a10 10 0 0 1 20 0V104"/>'; }).join('') +
      '<path d="M138 104V126q0 34-34 34H76q-24 0-42-27L30 112L46 104Z" stroke="none"/><path d="M138 104V126q0 34-34 34H76q-24 0-42-27" fill="none"/></g>' +
      f.map(function (p) { return p[2] === '' ? '' : '<circle cx="' + (p[0] + 10) + '" cy="' + (p[1] + 13) + '" r="8.5" fill="#111"/><text x="' + (p[0] + 10) + '" y="' + (p[1] + 17) + '" text-anchor="middle" fill="#fff">' + p[2] + '</text>'; }).join('') +
      (picking ? '<circle cx="134" cy="87" r="8.5" fill="#111"/><text x="134" y="90.5" text-anchor="middle" fill="#fff">p</text>' : '') + '</svg>';
  }
  function majorToMinor(GT) {
    return '<aside class="flip"><h2>Major to minor: one note moves</h2><p>Lower the 3rd by one fret. The chord sounds darker.</p><table><tbody>' +
      MINOR.map(function (m) {
        var d = oneMove(chord(GT, m[0]), chord(GT, m));
        return '<tr><th>' + m[0] + ' → ' + m + '</th><td>String ' + d.string + ': ' + (d.to === 0 ? 'fret ' + d.from + ' → open' : 'fret ' + d.from + ' → fret ' + d.to) + '</td></tr>';
      }).join('') + '</tbody></table><p>Your fingers may need to swap places. Look at the numbers.</p></aside>';
  }
  function openChords(GT) {
    var days = [1, 2, 3, 4, 5];
    return '<div class="read"><div><h2>Read a chord box</h2>' + anatomy(GT) + '</div><div class="fingers"><h2>Fretting fingers</h2>' + hand() +
        '<p>1 index<br>2 middle<br>3 ring<br>4 little</p></div></div>' +
      '<div class="chords">' + MAJOR.map(function (n) { return chordCard(GT, n, 'maj'); }).join('') +
        MINOR.map(function (n) { return chordCard(GT, n, 'min'); }).join('') + majorToMinor(GT) + '</div>' +
      '<div class="work"><div class="changes"><h2>Try this: one-minute changes</h2><table><thead><tr><th>Change</th><th>What moves</th>' +
        days.map(function (d) { return '<th>Day ' + d + '</th>'; }).join('') + '</tr></thead><tbody>' +
        CHANGES.map(function (c) { return '<tr><th>' + c[0] + ' ↔ ' + c[1] + '</th><td>' + c[2] + '</td>' + days.map(function () { return '<td></td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table><p>Switch back and forth for one minute. Write down how many clean changes you made.</p></div>' +
      '<div class="tips"><h2>Buzz or thud?</h2><ol><li>Press just behind the fret wire.</li><li>Curve your fingers. Use the tips.</li><li>Pick one string at a time to find the problem.</li></ol>' +
        '<h2>Play it</h2><p>Four slow down-strums on each chord.</p><ul>' + SONGS.map(function (s) { return '<li>' + s.join(' <i>|</i> ') + '</li>'; }).join('') + '</ul></div></div>';
  }
  /* What every guide shares: the two colours (black in the black-ink copy), headings, diagram lettering and panels. */
  var BASE_CSS =
    '.page{--maj:#9a4a07;--min:#1c4f8c;--soft:#faf6ee}.page.mono{--maj:#111;--min:#111;--soft:#f6f6f6}.page h2{margin:0 0 3px;font:700 9.5pt system-ui,sans-serif}.how{margin:5px 0 7px}footer{margin-top:6px}' +
    'svg text{font-family:system-ui,"Segoe UI",Arial,sans-serif}.tab,.neck{display:block;width:100%;height:auto}.t-num{font-size:11.5px;font-weight:800;fill:#111}.t-str{font-size:9.5px;font-weight:700;fill:#333}.t-row{font-size:9.5px;font-weight:600;fill:#333}.t-row.note{font-weight:800;fill:var(--min)}.t-dot{font-size:10px;font-weight:800;fill:#fff}.t-mark{font-size:10px;font-weight:700;fill:var(--maj);paint-order:stroke;stroke:var(--tab-bg,#fff);stroke-width:3px}.t-line{fill:none;stroke:var(--maj);stroke-width:1.5}' +
    '.panel{padding:8px 12px;border:1px solid #bbb;border-radius:8px}.panel.soft{background:var(--soft);--tab-bg:var(--soft)}.panel p{margin:0;font-size:9.5pt;line-height:1.35}.panel h2 b{display:inline-grid;place-items:center;width:17px;height:17px;margin-right:5px;border-radius:50%;background:var(--maj);color:#fff;font-size:8.5pt}' +
    '.grid{display:grid;gap:8px;margin:0 0 8px}.log table{height:auto;font-size:9pt}.log :is(th,td){height:auto;padding:4px 7px;border-color:#777}.log thead th{padding:3px 6px;font-size:8pt}.log tbody td{height:.31in}.page ul,.page ol{margin:0;padding-left:1.25em;font-size:9.5pt;line-height:1.4}.hand text{font:700 12px system-ui,sans-serif}';
  /* Chord boxes and the cards they sit in. */
  var CARD_CSS =
    '.gc-chordbox text{font-family:system-ui,"Segoe UI",Arial,sans-serif}.gc-cb-num{fill:#fff;font-size:16px;font-weight:800}.gc-cb-str{fill:#111;font-size:15px;font-weight:800}.gc-cb-deg{fill:#333;font-size:14px;font-weight:600}' +
    'article.cc{display:block;padding:0 4px 5px;border:1.5px solid var(--c);text-align:center;overflow:hidden}.maj{--c:var(--maj)}.min{--c:var(--min)}' +
    'article.cc h3{margin:0 -4px 3px;padding:1px 0 2px;background:var(--c);color:#fff;font:800 14pt/1.25 system-ui,sans-serif}article.cc h3 small{color:#fff;font-size:9pt;font-weight:600}' +
    '.cc .gc-chordbox{display:block;width:100%;height:1.46in}.cc p{margin:1px 0 0;font-size:8.5pt;font-weight:600}';
  var OPEN_CSS = CARD_CSS +
    '.read{display:grid;grid-template-columns:minmax(0,1fr) 2.05in;gap:14px;padding:7px 12px 5px;border:1px solid #bbb;border-radius:8px;background:var(--soft)}' +
    '.anatomy{display:block;width:100%;height:1.55in;margin:0 auto;max-width:100%}.anatomy>path{fill:none;stroke:#555;stroke-width:1}.anatomy>text{font:600 11.5px system-ui,sans-serif;fill:#111}' +
    '.fingers{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto 1fr;align-items:center;column-gap:10px;border-left:1px solid #ccc;padding-left:14px}.fingers h2{grid-column:1/-1}.fingers p{margin:0;white-space:nowrap;font-size:9.5pt;line-height:1.65}.hand{height:1.4in}.hand text{font:700 12px system-ui,sans-serif}' +
    '.chords{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:8px 0}' +
    '.flip{grid-column:span 2;display:flex;flex-direction:column;justify-content:space-evenly;padding:6px 12px;border:1px dashed #777;border-radius:8px;font-size:9.5pt}.flip p{margin:0}.page .flip h2{font-size:11pt}' +
    '.flip table{height:auto;font-size:9.5pt}.flip :is(th,td),.changes :is(th,td){height:auto}.flip :is(th,td){padding:5px 7px;border-width:1px 0}' +
    '.work{flex:1;display:grid;grid-template-columns:minmax(0,1fr) 2.2in;gap:16px;min-height:0}.changes table{height:auto;font-size:9pt}.changes :is(th,td){padding:4px 6px;border-color:#777}.changes thead th{padding:3px 5px;font-size:8pt;white-space:nowrap}.changes tbody td{height:.4in;line-height:1.25}.changes p{margin:5px 0 0;font-size:9pt}' +
    '.tips{font-size:9pt;line-height:1.35}.page .tips ol{margin:0 0 7px;padding-left:1.3em;font-size:9pt;line-height:1.35}.tips p{margin:0 0 2px}.page .tips ul{margin:0;padding:0;list-style:none;font-size:10.5pt;line-height:1.35;font-weight:700}.tips i{color:#888;font-weight:400;font-style:normal;padding:0 2px}';

  var GROUPS = ['First steps', 'Chords', 'Scales and fretboard', 'Techniques', 'Practice'];
  /* A guide's styles held to its own page, so the whole pack can be one document. :where() adds no weight, so a rule wins or
     loses exactly as it does when the guide prints alone. */
  function scopeCss(css, cls) {
    return css.replace(/([^{}]+)\{([^{}]*)\}/g, function (_, selectors, rules) {
      var depth = 0, parts = [''];
      selectors.split('').forEach(function (c) {
        if (c === '(') depth++; else if (c === ')') depth--;
        if (c === ',' && !depth) parts.push(''); else parts[parts.length - 1] += c;
      });
      return parts.map(function (s) {
        s = s.trim();
        return /^\.page(?![\w-])/.test(s) ? s.replace('.page', '.page:where(.' + cls + ')') : ':where(.' + cls + ') ' + s;
      }).join(',') + '{' + rules + '}';
    });
  }
  /* What worksheet-kit.js needs to print one guide or many. base: the lesson's web address; ink: black ink only. */
  function printout(GT, guides, base, ink) {
    return {
      title: guides.length > 1 ? 'Guitar guides' : guides[0].title + ' · Guitar guide', lesson: 'The Guitar', ink: ink,
      css: BASE_CSS + guides.map(function (g) { return scopeCss(g.css, 'g-' + g.id); }).join(''),
      pages: guides.map(function (g) { return { cls: 'g-' + g.id + (ink ? ' mono' : ''), sheet: g.sheet, qr: base + '#' + g.link, kicker: g.kicker, title: g.title, how: g.how, body: g.body(GT) }; })
    };
  }
  var GUIDES = [];
  function add(list) {
    list.forEach(function (g) { GUIDES.push(g); });
    GUIDES.sort(function (a, b) { return GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group); });   // stable, so each group keeps its order
    GUIDES.forEach(function (g, i) { g.sheet = 'G' + (i + 1); g.kicker = 'Guitar guide ' + (i + 1) + ' · ' + g.group; });
  }
  add([
    { id: 'open-chords', group: 'Chords', title: 'Open Chords', link: 'encyclopedia',
      about: 'Eight first chords, how to read a chord box, and a one-minute practice chart.',
      how: 'Eight chords that play thousands of songs. Start with Em, then add one at a time.', css: OPEN_CSS, body: openChords }
  ]);

  return { GUIDES: GUIDES, GROUPS: GROUPS, BASE_CSS: BASE_CSS, CARD_CSS: CARD_CSS, add: add, scopeCss: scopeCss, printout: printout, MAJOR: MAJOR, MINOR: MINOR, CHANGES: CHANGES, SONGS: SONGS,
    chord: chord, box: box, chordCard: chordCard, strum: strum, oneMove: oneMove, tab: tab, neck: neck, hand: hand, midi: midi, noteName: noteName };
}));
