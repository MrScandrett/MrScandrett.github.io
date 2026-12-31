/* guitar-guides-basics.js: the First steps guides (parts and tuning, hands, reading tab, tab symbols). No DOM; tested in Node.
 * Tab examples are data ([string 1-6, fret]); note names and answers are worked out from them, never typed. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./guitar-guides-core.js'));
  else if (root.GuitarGuides) factory(root.GuitarGuides);
}(typeof self !== 'undefined' ? self : this, function (G) {
  'use strict';

  function blanks(n, cls) { return Array(n + 1).join('<i class="blank ' + (cls || '') + '"></i>'); }
  function days(n) { return [1, 2, 3, 4, 5].slice(0, n).map(function (d) { return '<th>Day ' + d + '</th>'; }).join(''); }
  function log(head, rows) {
    return '<table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + days(5) + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr><th>' + r[0] + '</th>' + r.slice(1).map(function (c) { return '<td>' + c + '</td>'; }).join('') + '<td></td><td></td><td></td><td></td><td></td></tr>'; }).join('') + '</tbody></table>';
  }

  /* ------------------------------------------------------------ Parts, Strings and Tuning */
  var WORDS = ['Every', 'Amateur', 'Does', 'Get', 'Better', 'Eventually'];   // strings 6 to 1
  /* Press this fret and it matches the next thinner string played open. */
  var BY_EAR = [[6, 5], [5, 5], [4, 5], [3, 4], [2, 5]];

  function acoustic() {
    var L = 370, NUT = 80, fx = function (n) { return NUT + L * (1 - Math.pow(2, -n / 12)); }, o = '', i;
    var label = function (x, y, tx, ty, words, anchor) { return '<path class="lead" d="M' + tx + ' ' + ty + 'L' + x + ' ' + (y < 100 ? y + 4 : y - 11) + '"/><text x="' + x + '" y="' + y + '" text-anchor="' + (anchor || 'middle') + '">' + words + '</text>'; };
    o += '<path d="M285 88C283 52 308 38 335 38C362 38 368 52 388 52C408 52 415 16 462 16C508 16 531 55 531 100C531 145 508 184 462 184C415 184 408 148 388 148C368 148 362 162 335 162C308 162 283 148 285 112Z" fill="var(--soft)" stroke="#111" stroke-width="2"/>';
    o += '<path d="M351 127C360 150 382 142 396 132C388 124 384 116 381 108A28 28 0 0 1 351 127Z" fill="#999"/>';
    o += '<circle cx="355" cy="100" r="29" fill="none" stroke="#777"/><circle cx="355" cy="100" r="25" fill="#222"/>';
    o += '<path d="M80 86L18 78Q10 100 18 122L80 114Z" fill="#ddd" stroke="#111" stroke-width="1.6"/>';
    [28, 46, 64].forEach(function (x) { o += '<path d="M' + x + ' 80V68M' + x + ' 120V132" stroke="#111" stroke-width="2"/><ellipse cx="' + x + '" cy="64" rx="6.5" ry="4.5" fill="#fff" stroke="#111" stroke-width="1.5"/><ellipse cx="' + x + '" cy="136" rx="6.5" ry="4.5" fill="#fff" stroke="#111" stroke-width="1.5"/>'; });
    o += '<path d="M80 87H' + fx(19).toFixed(1) + 'V113H80Z" fill="#fff" stroke="#111" stroke-width="1.5"/>';
    for (i = 1; i < 19; i++) o += '<path d="M' + fx(i).toFixed(1) + ' 87V113" stroke="#777" stroke-width="1.3"/>';
    [3, 5, 7, 9].forEach(function (n) { o += '<circle cx="' + ((fx(n) + fx(n - 1)) / 2).toFixed(1) + '" cy="100" r="2.6" fill="#111"/>'; });
    [94, 106].forEach(function (y) { o += '<circle cx="' + ((fx(12) + fx(11)) / 2).toFixed(1) + '" cy="' + y + '" r="2.4" fill="#111"/>'; });
    o += '<path d="M80 85V115" stroke="#111" stroke-width="5"/><rect x="444" y="72" width="17" height="56" rx="4" fill="#555"/><path d="M449 82V118" stroke="#fff" stroke-width="2.5"/>';
    for (i = 0; i < 6; i++) o += '<path d="M80 ' + (90 + i * 4) + 'H456" stroke="#444" stroke-width="' + (1.3 - i * 0.14).toFixed(2) + '"/>';
    o += label(28, -8, 34, 82, 'Headstock') + label(92, -8, 81, 85, 'Nut') + label(150, -8, fx(4), 87, 'Frets') + label(222, -8, 228, 91, 'Strings') + label(335, -8, 350, 78, 'Sound hole') + label(440, -8, 450, 82, 'Saddle') + label(512, -8, 458, 74, 'Bridge');
    o += label(40, 211, 46, 140, 'Tuning pegs') + label(130, 211, (fx(3) + fx(2)) / 2, 103, 'Fret markers') + label(240, 211, 232, 113, 'Neck and fretboard') + label(350, 211, 372, 137, 'Pickguard') + label(465, 211, 465, 160, 'Body');
    return '<svg class="parts" viewBox="0 -20 540 236" role="img" aria-label="An acoustic guitar with its parts named">' + o + '</svg>';
  }
  function electric() {
    var o = '<path d="M46 88C34 64 26 42 44 36C70 28 82 56 106 48C142 36 188 44 190 100C190 160 140 166 106 151C84 141 70 164 50 156C34 148 42 126 48 112Z" fill="var(--soft)" stroke="#111" stroke-width="2"/><path d="M0 88H72V112H0" fill="#fff" stroke="#111" stroke-width="1.5"/>';
    [10, 24, 37, 49, 60].forEach(function (x) { o += '<path d="M' + x + ' 88V112" stroke="#777"/>'; });
    o += '<rect x="80" y="84" width="11" height="32" rx="4" fill="#222"/><rect x="108" y="84" width="11" height="32" rx="4" fill="#222"/><rect x="136" y="82" width="10" height="36" rx="2" fill="#777"/><circle cx="134" cy="138" r="5.5" fill="#fff" stroke="#111" stroke-width="1.6"/><circle cx="154" cy="130" r="5.5" fill="#fff" stroke="#111" stroke-width="1.6"/><ellipse cx="177" cy="126" rx="4" ry="6" fill="#222"/>';
    for (var i = 0; i < 6; i++) o += '<path d="M0 ' + (90 + i * 4) + 'H140" stroke="#444" stroke-width=".8"/>';
    o += '<path class="lead" d="M86 84L82 16M113 84L90 16M141 82L150 16M134 144L98 189M154 136L104 189M177 132L172 189"/><text x="80" y="11" text-anchor="middle">Pickups</text><text x="152" y="11" text-anchor="middle">Bridge</text><text x="82" y="200" text-anchor="middle">Volume and tone</text><text x="198" y="200" text-anchor="end">Cable jack</text>';
    return '<svg class="parts" viewBox="0 -4 200 210" role="img" aria-label="The body of an electric guitar: pickups, bridge, volume and tone knobs, cable socket">' + o + '</svg>';
  }
  function meter(at, words, does) {
    var x = 60 + at * 34;
    return '<div><svg viewBox="0 0 120 56" aria-hidden="true"><path d="M12 48A50 50 0 0 1 108 48" fill="none" stroke="#111" stroke-width="2"/><path d="M60 4V16" stroke="#111" stroke-width="3"/><path d="M60 50L' + x + ' ' + (at ? 16 : 10) + '" stroke="var(--maj)" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="50" r="4" fill="#111"/></svg><b>' + words + '</b><span>' + does + '</span></div>';
  }
  function parts() {
    var strings = WORDS.map(function (word, i) {
      var s = 6 - i;
      return '<div><b class="n">' + s + '</b><svg viewBox="0 0 20 60" aria-hidden="true"><path d="M10 0V60" stroke="#333" stroke-width="' + (0.9 + (s - 1) * 0.75) + '"/></svg><strong>' + (s === 1 ? 'e' : G.noteName(s, 0)) + '</strong><span>' + word + '</span></div>';
    }).join('');
    return '<div class="grid two"><div class="panel"><h2>Acoustic guitar</h2>' + acoustic() + '</div><div class="panel"><h2>Electric body</h2>' + electric() + '</div></div>' +
      '<div class="grid mid"><div class="panel"><h2>The six strings, thick to thin</h2><div class="six">' + strings + '</div><p>String 6 is the thickest and lowest. String 1 is the thinnest and highest. When you hold the guitar, string 6 is on top, nearest your face.</p></div>' +
      '<div class="panel soft"><h2>Tune with a tuner</h2><div class="meters">' + meter(-1, 'Too low', 'Tighten slowly') + meter(0, 'In tune', 'Stop') + meter(1, 'Too high', 'Loosen, then come back up') + '</div><ol><li>Pick one string. Let it ring.</li><li>Check the letter first, then the needle.</li><li>Turn the peg a little. Pick again.</li><li>Go from string 6 to string 1. Then check them all again.</li></ol></div></div>' +
      '<div class="grid mid"><div class="panel"><h2>Tune by ear</h2>' + G.neck({ frets: 5, fretWidth: 54, gap: 18, label: 'Where to press to match the next open string',
        dots: BY_EAR.map(function (p) { return { s: p[0], f: p[1], t: G.noteName(p[0], p[1]) }; }) }) + '<p>First tune string 6. Then press each dot, and tune the next thinner string, played open, until it sounds the same. The letters are the notes you hear.</p></div>' +
      '<div class="panel try"><h2>Try this: cover the page</h2><p>Write the string names, thick to thin.</p><p class="cells">' + blanks(6, 'sq') + '</p><p>Name the part.</p><ul><li>You turn these to tune: ' + blanks(1) + '</li><li>The strings cross it by the pegs: ' + blanks(1) + '</li><li>Metal lines across the neck: ' + blanks(1) + '</li><li>Holds the strings to the body: ' + blanks(1) + '</li></ul></div></div>';
  }
  var PARTS_CSS = '.two{grid-template-columns:minmax(0,2.45fr) minmax(0,1fr)}.mid{grid-template-columns:minmax(0,1fr) minmax(0,1fr);flex:1}.mid>.panel{display:flex;flex-direction:column;justify-content:space-between;gap:4px}.parts{display:block;width:100%;height:2.15in}.parts text{font-size:11.5px;font-weight:700;fill:#111}.lead{fill:none;stroke:var(--maj);stroke-width:1.1}' +
    '.six{display:grid;grid-template-columns:repeat(6,1fr);text-align:center}.six>div{display:grid;justify-items:center;gap:1px}.six svg{height:.62in}.six .n{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#111;color:#fff;font-size:9pt}.six strong{font-size:17pt;line-height:1.1;color:var(--min)}.six span{font-size:8.5pt;font-weight:600}' +
    '.meters{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;font-size:9pt}.meters svg{width:100%;height:.55in}.meters b,.meters span{display:block;line-height:1.25}.blank{display:inline-block;width:1.05in;border-bottom:1px solid #111}.blank.sq{width:.38in;height:.38in;border:1.2px solid #111;border-radius:5px;margin-right:6px}.try li{margin:5px 0}.page .cells{margin:3px 0 4px;line-height:0}';

  /* ------------------------------------------------------------ Hands and Fingers */
  var LADDER = [1, 2, 3, 4].map(function (f) { return [6, 4 + f, f]; }).concat([1, 2, 3, 4].map(function (f) { return [5, 4 + f, f]; }), [1, 2, 3, 4].map(function (f) { return [4, 4 + f, f]; }));
  var WORKOUTS = [['1-2-3-4', 'Frets 5, 6, 7, 8. One finger each.'], ['4-3-2-1', 'The same frets, backward.'], ['1-3-2-4', 'Skip a finger, then come back.'], ['1-4-2-3', 'Outside fingers, then inside.']];
  function press() {
    var o = '<path d="M8 62H232V76H8Z" fill="#ddd" stroke="#111"/>';
    [30, 120, 210].forEach(function (x) { o += '<rect x="' + (x - 3) + '" y="54" width="6" height="9" rx="3" fill="#555"/>'; });
    o += '<path d="M8 51H232" stroke="#111" stroke-width="1.6"/>';
    [[52, '✗ Buzz'], [102, '✓ Clear'], [120, '']].forEach(function (p, i) { if (i < 2) o += '<path d="M' + (p[0] - 8) + ' 14V38a8 9 0 0 0 16 0V14" fill="#fff" stroke="#111" stroke-width="' + (i ? 2.4 : 1.2) + '"/><text x="' + p[0] + '" y="10" text-anchor="middle">' + p[1] + '</text>'; });
    o += '<path d="M202 14V38a8 9 0 0 0 16 0V14" fill="#fff" stroke="#111" stroke-width="1.2"/><text x="210" y="10" text-anchor="middle">✗ Thud</text>';
    return '<svg class="art" viewBox="0 0 240 80" role="img" aria-label="Side view of the neck: far from the fret buzzes, just behind the fret is clear, on top of the fret is dull">' + o + '</svg>';
  }
  /* Looking along the neck: three strings end-on, a curved finger clears its neighbours, a flat one leans on them. */
  function curve() {
    var strings = function (x) { return [0, 26, 52].map(function (d) { return '<circle cx="' + (x + d) + '" cy="60" r="3" fill="#111"/>'; }).join('') + '<path d="M' + (x - 14) + ' 66H' + (x + 66) + '" stroke="#111" stroke-width="3"/>'; };
    return '<svg class="art" viewBox="0 0 240 80" role="img" aria-label="A curved finger touches one string. A flat finger touches its neighbour too.">' +
      '<path d="M108 34C92 10 62 8 50 30L45 48a6 6 0 0 0 12 4L64 38C72 24 86 28 96 46" fill="#fff" stroke="#111" stroke-width="2"/>' + strings(25) +
      '<path d="M232 32L176 38a9 9 0 0 0-2 18L232 54" fill="#fff" stroke="#111" stroke-width="1.4"/>' + strings(154) +
      '<text x="30" y="12" text-anchor="middle">✓ Curved</text><text x="180" y="22" text-anchor="middle">✗ Flat</text></svg>';
  }
  function hands(GT) {
    return '<div class="grid half"><div class="panel soft hd">' + G.hand() + '<div><h2>Fretting hand: numbers</h2><ul class="plain"><li><b>1</b> index</li><li><b>2</b> middle</li><li><b>3</b> ring</li><li><b>4</b> little</li><li><b>T</b> thumb (rare)</li></ul></div></div>' +
      '<div class="panel soft hd">' + G.hand(true) + '<div><h2>Picking hand: letters</h2><ul class="plain"><li><b>p</b> thumb: strings 6, 5, 4</li><li><b>i</b> index: string 3</li><li><b>m</b> middle: string 2</li><li><b>a</b> ring: string 1</li></ul></div></div></div>' +
      '<p class="note">Palms toward you, for a right-handed player. Left-handed? Swap the hands. The numbers and letters stay the same.</p>' +
      '<div class="grid three"><div class="panel"><h2>Where to press</h2>' + press() + '<p>Press just behind the fret wire. Use only enough force for a clear note.</p></div>' +
      '<div class="panel"><h2>Curve your fingers</h2>' + curve() + '<p>Use your fingertips, so the next string can still ring.</p></div>' +
      '<div class="panel"><h2>Relax and check</h2><ul class="check"><li>Shoulders down</li><li>Thumb behind the neck</li><li>Wrist nearly straight</li><li>Short fingernails</li><li>Stop if it hurts</li></ul></div></div>' +
      '<div class="grid lad"><div class="panel"><h2>One finger for each fret</h2>' + G.neck({ from: 5, frets: 4, fretWidth: 50, gap: 13, label: 'Fingers 1 to 4 on frets 5 to 8 of string 6', dots: [1, 2, 3, 4].map(function (f) { return { s: 6, f: 4 + f, t: f }; }) }) + '<p>Numbers in the dots are fingers. Numbers below are frets. Your hand covers four frets without moving.</p></div>' +
      '<div class="panel barre">' + G.box(GT, G.chord(GT, 'F')) + '<div><h2>Barre</h2><p>One finger presses several strings at once. Here finger 1 lies flat across fret 1. This is F major. It is hard at first, so save it for later.</p></div></div></div>' +
      '<div class="panel ladder"><h2>Try this: the finger ladder</h2>' + G.tab({ step: 37, left: 42, label: 'Finger ladder tab: frets 5, 6, 7, 8 on strings 6, 5 and 4',
        cols: LADDER.reduce(function (all, n, i) { return all.concat(i && i % 4 === 0 ? [{ bar: true }] : [], [[[n[0], n[1]]]]); }, []), rows: [['Finger', LADDER.map(function (n) { return n[2]; })], ['Count', LADDER.map(function (n, i) { return i % 4 + 1; })]] }) + '</div>' +
      '<div class="log">' + log(['Finger order', 'How'], WORKOUTS) + '<p class="note">Play each order slowly on every string. Write the fastest speed (BPM) that still sounds clean.</p></div>';
  }
  var HANDS_CSS = '.half{grid-template-columns:1fr 1fr;margin-bottom:4px}.hd{display:flex;align-items:center;gap:14px}.hd .hand{height:1.3in;flex:none}.page .plain{padding:0;list-style:none}.plain b{display:inline-block;width:1.2em;color:var(--maj)}.page .note{margin:0 0 7px;font-size:8.5pt;color:#333}' +
    '.three{grid-template-columns:1.15fr 1.15fr .9fr}.art{display:block;width:100%;height:.82in}.art text{font-size:12px;font-weight:700}.page .check{padding:0;list-style:none}.check li::before{content:"☐ ";font-size:11pt}' +
    '.lad{grid-template-columns:1.1fr 1fr}.lad .neck{height:1.02in}.barre{display:flex;gap:10px;align-items:center}.barre .gc-chordbox{height:1.36in;flex:none}.gc-cb-num{fill:#fff;font-size:16px;font-weight:800}.gc-cb-str{fill:#111;font-size:15px;font-weight:800}.gc-cb-deg{fill:#333;font-size:14px;font-weight:600}.ladder{margin-bottom:8px}.ladder .tab{height:1.08in}.page .log .note{margin:4px 0 0;font-size:9pt}.log tbody td{height:.24in}.log :is(th,td){padding-block:2px}';

  /* ------------------------------------------------------------ How to Read Tab */
  /* [string, fret, finger, count]: the same tune the lesson plays (guitar-pieces.js). */
  var ODE = [[1, 0, 0, '1'], [1, 0, 0, '2'], [1, 1, 1, '3'], [1, 3, 3, '4'], [1, 3, 3, '1'], [1, 1, 1, '2'], [1, 0, 0, '3'], [2, 3, 3, '4'],
    [2, 1, 1, '1'], [2, 1, 1, '2'], [2, 3, 3, '3'], [1, 0, 0, '4'], [2, 3, 3, '1 (2)'], [2, 1, 1, '&amp;'], [2, 1, 1, '3 (4)']];
  var QUIZ = [[1, 3], [2, 1], [5, 3], [3, 0]];
  function say(q) { return 'string ' + q[0] + ', ' + (q[1] ? 'fret ' + q[1] : 'open') + ' (' + G.noteName(q[0], q[1]) + ')'; }
  function pair(GT, title, words, notes, fingers) {
    return '<div class="panel"><h2>' + title + '</h2><div class="same">' + G.tab({ left: 20, lead: 32, step: 60, width: 88, gap: 13, label: title + ' in tab', cols: [notes] }) + '<span>=</span>' +
      G.neck({ frets: 3, fretWidth: 32, gap: 13, label: title + ' on the neck', dots: notes.map(function (n, i) { return { s: n[0], f: n[1], t: fingers ? fingers[i] : '' }; }) }) + '</div><p>' + words + '</p></div>';
  }
  function reading(GT) {
    var em = G.chord(GT, 'Em'), stack = [], hold = [];
    em.frets.forEach(function (f, i) { stack.push([6 - i, f]); hold.push(f > 0 ? em.fingers[i] : ''); });
    var bar = function (list) { return list.reduce(function (all, n, i) { return all.concat(i && i % 4 === 0 ? [{ bar: true }] : [], [[[n[0], n[1]]]]); }, []); };
    return '<div class="grid top"><div class="panel soft"><h2>Six lines are six strings</h2><div class="lines">' + G.tab({ left: 20, lead: 200, width: 250, gap: 14, thick: true, label: 'Six empty tab lines', cols: [] }) +
        '<ul class="plain"><li><b>Top line:</b> string 1, thin high e</li><li><b>Bottom line:</b> string 6, thick low E</li></ul></div><p>Tab looks upside down at first. Lay your guitar flat on your lap, strings up, and look down: the thin string is on the far side, just like the top line.</p></div>' +
        '<div class="panel soft"><h2>Three rules</h2><ol><li>A <b>number</b> is a fret. It is never a finger.</li><li><b>0</b> means play the string open.</li><li>Read <b>left to right</b>. Numbers in a stack are played together.</li></ol></div></div>' +
      '<div class="grid three">' + pair(GT, '0 = open string', 'String 3, no finger. The note is ' + G.noteName(3, 0) + '.', [[3, 0]]) +
        pair(GT, '3 = third fret', 'String 2, fret 3. The note is ' + G.noteName(2, 3) + '.', [[2, 3]], [3]) + pair(GT, 'A stack = a chord', 'Strum all six at once. This is Em.', stack, hold) + '</div>' +
      '<div class="panel tune"><h2>Play it: Ode to Joy</h2>' + G.tab({ step: 38, left: 42, gap: 12, label: 'Ode to Joy in tab, four bars', cols: bar(ODE.slice(0, 12)).concat([{ bar: true }], ODE.slice(12).map(function (n) { return [[n[0], n[1]]]; })),
        rows: [['Count', ODE.map(function (n) { return n[3]; })], ['Finger', ODE.map(function (n) { return n[2] || '–'; })], ['Note', ODE.map(function (n) { return G.noteName(n[0], n[1]); }), 'note']] }) +
        '<p>Say the count out loud first. Plain tab often leaves out the rhythm, so listen to the tune before you play. Counts in ( ) keep ringing.</p></div>' +
      '<div class="grid quiz"><div class="panel"><h2>Check yourself</h2><div class="qs">' + QUIZ.map(function (q, i) {
        return '<div><b>' + (i + 1) + '</b>' + G.tab({ left: 4, lead: 26, width: 62, gap: 9, label: 'Question ' + (i + 1), cols: [[q]] }) + '<p>String ' + blanks(1) + '</p><p>Fret ' + blanks(1) + '</p><p>Note ' + blanks(1) + '</p></div>';
      }).join('') + '</div><p class="answers">Answers: ' + QUIZ.map(function (q, i) { return (i + 1) + ' ' + say(q); }).join(' · ') + '</p></div></div>' +
      '<div class="own"><h2>Write your own</h2>' + G.tab({ left: 22, lead: 0, width: 640, gap: 11, label: 'Blank tab, four bars', cols: [], draw: function (x, Y) { return [176, 331, 485].map(function (b) { return '<path d="M' + b + ' ' + Y(1) + 'V' + Y(6) + '" stroke="#111" stroke-width="1.2"/>'; }).join(''); } }) + '</div>';
  }
  var READING_CSS = '.top{grid-template-columns:1.45fr 1fr}.lines{display:grid;grid-template-columns:1fr 1.35fr;gap:12px;align-items:center;margin-bottom:4px}.page .plain{padding:0;list-style:none}.three{grid-template-columns:repeat(3,minmax(0,1fr))}.same{display:grid;grid-template-columns:.72fr auto 1.15fr;align-items:center;gap:5px;font-weight:800}.same svg{height:1.02in}' +
    '.tune{margin-bottom:8px}.tune .tab{height:1.62in}.quiz{margin-bottom:8px}.qs{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.qs>div{display:grid;grid-template-columns:auto .7in 1fr;grid-template-rows:repeat(3,auto);column-gap:6px;align-items:center}.qs>div>b{grid-row:1/4;align-self:start}.qs .tab{grid-row:1/4}.qs p{display:flex;align-items:baseline;gap:4px;font-size:8.5pt}.blank{flex:1;border-bottom:1px solid #111;min-width:.2in}' +
    '.page .answers{margin-top:5px;font-size:7.5pt;color:#444;transform:rotate(180deg);text-align:center}.own{flex:1}.own .tab{height:auto}';

  /* ------------------------------------------------------------ Tab Symbols */
  var arc = function (a, b, y) { return '<path class="t-line" d="M' + (a + 3) + ' ' + y + 'Q' + (a + b) / 2 + ' ' + (y - 9) + ' ' + (b - 3) + ' ' + y + '"/>'; };
  var word = function (x, y, t) { return '<text class="t-mark" x="' + x + '" y="' + y + '" text-anchor="middle">' + t + '</text>'; };
  var wave = function (x, y) { return '<path class="t-line" d="M' + x + ' ' + y + 'q3-5 6 0t6 0t6 0t6 0t6 0"/>'; };
  var slide = function (up) { return function (x, Y) { return '<path class="t-line" d="M' + (x[0] + 8) + ' ' + (Y(3) + (up ? 4 : -4)) + 'L' + (x[1] - 8) + ' ' + (Y(3) + (up ? -4 : 4)) + '"/>'; }; };
  /* notes: [string, fret] in the order they sound. print: what the tab shows where it isn't the bare fret. */
  var SYMBOLS = [
    { sign: 'h', name: 'Hammer-on', notes: [[3, 5], [3, 7]], how: 'Pick fret 5. Drop a finger onto fret 7. Don’t pick again.', draw: function (x, Y) { return arc(x[0], x[1], Y(3) - 7) + word((x[0] + x[1]) / 2, Y(3) - 14, 'h'); } },
    { sign: 'p', name: 'Pull-off', notes: [[3, 7], [3, 5]], how: 'Hold both frets. Pick 7, then pull that finger off so 5 rings.', draw: function (x, Y) { return arc(x[0], x[1], Y(3) - 7) + word((x[0] + x[1]) / 2, Y(3) - 14, 'p'); } },
    { sign: '/', name: 'Slide up', notes: [[3, 5], [3, 7]], how: 'Pick fret 5. Keep pressing and slide up to 7.', draw: slide(true) },
    { sign: '\\', name: 'Slide down', notes: [[3, 7], [3, 5]], how: 'Pick fret 7. Keep pressing and slide down to 5.', draw: slide(false) },
    { sign: 'b', name: 'Bend', notes: [[3, 7], [3, 9]], print: ['7', '(9)'], how: 'Pick fret 7. Push the string sideways until it sounds like fret 9.', draw: function (x, Y) { return '<path class="t-line" d="M' + (x[0] + 7) + ' ' + Y(3) + 'Q' + (x[1] - 12) + ' ' + Y(3) + ' ' + (x[1] - 12) + ' ' + (Y(3) - 14) + '"/>' + word((x[0] + x[1]) / 2 - 2, Y(3) - 8, 'b'); } },
    { sign: 'r', name: 'Bend and release', notes: [[3, 7], [3, 9], [3, 7]], print: ['7', '(9)', '7'], how: 'Bend up to the sound of 9. Let it back down to 7.', draw: function (x, Y) { return word((x[0] + x[1]) / 2 - 2, Y(3) - 8, 'b') + word((x[1] + x[2]) / 2 + 2, Y(3) - 8, 'r') + arc(x[0], x[1], Y(3) - 5) + arc(x[1], x[2], Y(3) - 5); } },
    { sign: '~', name: 'Vibrato', notes: [[3, 7]], how: 'Hold the note. Rock the string so the sound wobbles.', draw: function (x, Y) { return wave(x[0] + 9, Y(3) - 1); } },
    { sign: 'tr', name: 'Trill', notes: [[3, 5], [3, 7]], print: ['5', '(7)'], how: 'Hammer on and pull off between 5 and 7, fast.', draw: function (x, Y) { return word(x[0], Y(1) - 6, 'tr') + wave(x[0] + 8, Y(1) - 8); } },
    { sign: 'x', name: 'Muted note', notes: [[3, null], [2, null], [1, null]], together: true, print: ['x', 'x', 'x'], how: 'Touch the strings lightly. Don’t press. Strum for a click.' },
    { sign: 'P.M.', name: 'Palm mute', notes: [[6, 0], [6, 0], [6, 0]], how: 'Rest the side of your picking hand by the bridge. The notes sound short.', draw: function (x, Y) { return word(x[0], Y(1) - 6, 'P.M.') + '<path class="t-line" stroke-dasharray="4 3" d="M' + (x[0] + 15) + ' ' + (Y(1) - 9) + 'H' + (x[2] + 6) + 'v5"/>'; } },
    { sign: '&lt; &gt;', name: 'Harmonic', notes: [[3, 12]], print: ['&lt;12&gt;'], how: 'Touch the string right above fret wire 12. Pick, then lift. It rings like a bell.' },
    { sign: 't', name: 'Tap', notes: [[2, 12], [2, 5]], how: 'Tap fret 12 with a picking-hand finger. Pull it off to 5.', draw: function (x, Y) { return word(x[0], Y(1) - 5, 't') + arc(x[0], x[1], Y(2) - 7) + word((x[0] + x[1]) / 2, Y(2) - 14, 'p'); } },
    { sign: '- - -', name: 'Let ring', notes: [[5, 3], [4, 2], [3, 0], [2, 1]], step: 24, how: 'Leave your fingers down so the notes overlap. This one is a C chord.', draw: function (x, Y) { return '<text class="t-mark" x="' + (x[0] - 8) + '" y="' + (Y(1) - 6) + '">let ring</text><path class="t-line" stroke-dasharray="4 3" d="M' + (x[0] + 34) + ' ' + (Y(1) - 9) + 'H' + (x[3] + 6) + 'v5"/>'; } },
    { sign: '( )', name: 'Ghost note', notes: [[3, 7], [3, 5]], print: ['7', '(5)'], how: 'Play this one very softly. In some books it means a note is still ringing.' },
    { sign: '⊓ V', name: 'Pick strokes', notes: [[3, 5], [3, 5]], how: 'The square means pick down. The V means pick up.', draw: function (x, Y) { return '<path class="t-line" d="M' + (x[0] - 4) + ' ' + (Y(1) - 4) + 'v-8h8v8M' + (x[1] - 4) + ' ' + (Y(1) - 13) + 'l4 9l4-9"/>'; } },
    { sign: '|: :|', name: 'Repeat', notes: [[3, 5], [3, 7]], how: 'Play everything between the dots two times.', draw: function (x, Y) { return [[x[0] - 19, 6], [x[1] + 19, -6]].map(function (b) { return '<path d="M' + b[0] + ' ' + Y(1) + 'V' + Y(6) + '" stroke="#111" stroke-width="3"/><circle cx="' + (b[0] + b[1]) + '" cy="' + Y(2.5) + '" r="2" fill="#111"/><circle cx="' + (b[0] + b[1]) + '" cy="' + Y(4.5) + '" r="2" fill="#111"/>'; }).join(''); } }
  ];
  /* An A minor pentatonic lick. join: the symbol that leads into the next note. */
  var LICK = [{ n: [3, 5], join: 'h' }, { n: [3, 7] }, { n: [2, 5] }, { n: [1, 5] }, { bar: true }, { n: [1, 8], join: 'p' }, { n: [1, 5] }, { n: [2, 8] }, { n: [2, 5] }, { bar: true }, { n: [3, 7], join: 'p' }, { n: [3, 5] }, { n: [4, 7], hold: true, gap: 78 }];
  var LICK_COUNT = ['1', '2', '3', '4', '1', '2', '3', '4', '1', '2', '3 (4)'];
  function symbolTab(s) {
    var show = s.notes.map(function (n, i) { return [n[0], s.print ? s.print[i] : n[1]]; });
    var count = s.together ? 1 : show.length, step = s.step || 40, width = 122;
    return G.tab({ left: 2, step: step, lead: (width - 2 - (count - 1) * step) / 2, width: width, gap: 9.5, top: 20, label: s.name + ' in tab', cols: s.together ? [show] : show.map(function (n) { return [n]; }), draw: s.draw });
  }
  function symbols() {
    var notes = LICK.filter(function (c) { return !c.bar; });
    return '<div class="signs">' + SYMBOLS.map(function (s) { return '<div class="sign"><h2><b>' + s.sign + '</b> ' + s.name + '</h2>' + symbolTab(s) + '<p>' + s.how + '</p></div>'; }).join('') + '</div>' +
      '<div class="panel soft lick"><h2>Try this: put them together</h2>' + G.tab({ step: 48, left: 42, gap: 11, top: 25, label: 'A lick that uses hammer-ons, pull-offs and vibrato', cols: LICK.map(function (c) { return c.bar ? c : { notes: [c.n], gap: c.gap }; }),
        rows: [['Count', LICK_COUNT], ['Note', notes.map(function (c) { return G.noteName(c.n[0], c.n[1]); }), 'note']],
        draw: function (x, Y) { return notes.map(function (c, i) { return c.join ? arc(x[i], x[i + 1], Y(c.n[0]) - 7) + word((x[i] + x[i + 1]) / 2, Y(c.n[0]) - 13, c.join) : c.hold ? wave(x[i] + 9, Y(c.n[0]) - 1) : ''; }).join(''); } }) +
        '<p>Learn the plain notes first, then add one sign at a time. Books can differ, so check each one’s key.</p></div>';
  }
  var SYMBOLS_CSS = '.signs{flex:1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:7px;margin-bottom:8px}.sign{display:flex;flex-direction:column;justify-content:space-between;padding:0 7px 5px;border:1.2px solid var(--min);border-radius:8px;overflow:hidden}.page .sign h2{margin:0 -7px;padding:3px 8px;background:var(--min);color:#fff;font-size:9.5pt;white-space:nowrap}.sign h2 b{font-size:11pt;margin-right:3px}.sign .tab{height:.73in}.sign p{margin:0;font-size:8.4pt;line-height:1.28;min-height:3.8em}.lick .tab{height:1.36in}';

  G.add([
    { id: 'parts-and-tuning', group: 'First steps', title: 'Parts, Strings and Tuning', link: 'first-sound', about: 'Name the parts, learn the six strings, and tune two ways.', how: 'Learn what everything is called, then get in tune. Tune every time you play.', css: PARTS_CSS, body: parts },
    { id: 'hands-and-fingers', group: 'First steps', title: 'Fingerings and Hand Position', link: 'setup', about: 'Finger numbers and letters, clean notes, and a finger workout.', how: 'Every finger has a number or a letter. Good hand position makes each note easier.', css: HANDS_CSS, body: hands },
    { id: 'reading-tab', group: 'First steps', title: 'How to Read Tab', link: 'reading', about: 'Lines, numbers and stacks, then a real tune and a quick quiz.', how: 'Tab shows you where to put your fingers. Lines are strings. Numbers are frets.', css: READING_CSS, body: reading },
    { id: 'tab-symbols', group: 'First steps', title: 'Tab Symbols', link: 'reading', about: 'Sixteen signs you will meet in tab, and how to play each one.', how: 'These signs tell you how to play a note, not just where it is.', css: SYMBOLS_CSS, body: symbols }
  ]);
  G.BASICS = { WORDS: WORDS, BY_EAR: BY_EAR, LADDER: LADDER, WORKOUTS: WORKOUTS, ODE: ODE, QUIZ: QUIZ, SYMBOLS: SYMBOLS, LICK: LICK, LICK_COUNT: LICK_COUNT };
  return G;
}));
