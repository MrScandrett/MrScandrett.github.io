/* guitar-guides-practice.js: the Practice guides (rhythm and strumming patterns, practice plan). No DOM; tested in Node.
 * Sheet numbers in the text come from ref(), so they stay right when guides are added or moved. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./guitar-guides-core.js'));
  else factory(root.GuitarGuides);
}(typeof self !== 'undefined' ? self : this, function (G) {
  'use strict';

  function ref(id) { return G.GUIDES.filter(function (g) { return g.id === id; })[0].sheet; }

  /* ------------------------------------------------------------ Rhythm and Strumming Patterns */
  /* One bar of 4/4 cut into equal notes. count: what you say on each. */
  var VALUES = [
    { name: 'Whole note', beats: 4, count: ['1 2 3 4'] },
    { name: 'Half note', beats: 2, count: ['1 2', '3 4'] },
    { name: 'Quarter note', beats: 1, count: ['1', '2', '3', '4'] },
    { name: 'Eighth note', beats: 0.5, count: ['1', '&amp;', '2', '&amp;', '3', '&amp;', '4', '&amp;'] },
    { name: 'Sixteenth note', beats: 0.25, count: ['1', 'e', '&amp;', 'a', '2', 'e', '&amp;', 'a', '3', 'e', '&amp;', 'a', '4', 'e', '&amp;', 'a'] }
  ];
  var EIGHTHS = VALUES[3].count, WALTZ = EIGHTHS.slice(0, 6), SIX = ['1', '2', '3', '4', '5', '6'];
  /* D down, U up, B the chord's lowest string alone, - the hand swings past. The first four are the lesson's own patterns. */
  var PATTERNS = [
    { name: 'Steady Quarters', meter: '4/4', slots: 'D-D-D-D-', use: 'First chord changes', count: EIGHTHS },
    { name: 'Down–Up Eighths', meter: '4/4', slots: 'DUDUDUDU', use: 'Fast, busy songs', count: EIGHTHS },
    { name: 'Pop / Folk Strum', meter: '4/4', slots: 'D-DU-UDU', use: 'Works almost anywhere', count: EIGHTHS },
    { name: 'Bass + Strum', meter: '4/4', slots: 'B-D-B-D-', use: 'Country and folk', count: EIGHTHS },
    { name: 'Bass + Down–Up', meter: '4/4', slots: 'B-DUB-DU', use: 'Country with more bounce', count: EIGHTHS },
    { name: 'Off-beat', meter: '4/4', slots: '-U-U-U-U', use: 'Ska: short, bright ups', count: EIGHTHS },
    { name: 'Waltz', meter: '3/4', slots: 'B-D-D-', use: 'Songs you count in three', count: WALTZ },
    { name: 'Six-Eight Sway', meter: '6/8', slots: 'D-UD-U', use: 'Slow songs that rock', count: SIX }
  ];
  function note(beats) {
    var filled = beats < 2, stem = beats < 4, flags = beats === 0.5 ? 1 : beats === 0.25 ? 2 : 0, o = '';
    if (stem) o += '<path d="M11.4 21V4" stroke="#111" stroke-width="1.5"/>';
    for (var i = 0; i < flags; i++) o += '<path d="M11.4 ' + (4 + i * 5) + 'q1 4 5 6q2 2 .5 5" fill="none" stroke="#111" stroke-width="1.7"/>';
    return '<svg viewBox="0 ' + (stem ? 0 : 8) + ' 20 26"><ellipse cx="7.5" cy="21" rx="4.6" ry="3.3" transform="rotate(-20 7.5 21)" fill="' + (filled ? '#111' : '#fff') + '" stroke="#111" stroke-width="1.6"/>' + o + '</svg>';
  }
  function stroke(c) {
    return '<svg viewBox="0 0 14 13">' + (c === 'D' ? '<path class="t-line" d="M3.5 11v-8h7v8"/>' : c === 'U' ? '<path class="t-line" d="M3.5 3l3.5 8l3.5-8"/>'
      : c === 'B' ? '<text x="7" y="11" text-anchor="middle" class="bass">B</text>' : '<circle cx="7" cy="7" r="1.5" fill="#888"/>') + '</svg>';
  }
  function bar(slots, count) {
    return '<div class="pat" style="--n:' + count.length + '">' + count.map(function (n, i) { return '<span>' + (slots ? stroke(slots[i]) : '<i></i>') + '<small>' + n + '</small></span>'; }).join('') + '</div>';
  }
  function rhythm() {
    return '<div class="panel soft tree"><h2>One bar, cut into smaller notes</h2>' + VALUES.map(function (v) {
        return '<div class="value"><b>' + v.name + '</b><small>' + (v.beats >= 1 ? v.beats + (v.beats > 1 ? ' beats' : ' beat') : v.beats === 0.5 ? '½ beat' : '¼ beat') + '</small><div style="--n:' + v.count.length + '">' + v.count.map(function (c) { return '<span>' + note(v.beats) + c + '</span>'; }).join('') + '</div></div>';
      }).join('') + '</div>' +
      '<div class="grid three"><div class="panel"><h2>Top number: count to it</h2><p><b>4/4</b> counts 1&nbsp;2&nbsp;3&nbsp;4. <b>3/4</b> counts 1&nbsp;2&nbsp;3. <b>6/8</b> counts 1&nbsp;2&nbsp;3&nbsp;4&nbsp;5&nbsp;6. Push on 1 and 4.</p></div>' +
        '<div class="panel"><h2>A dot adds half</h2><p>A half note is 2 beats. A dotted half note is 2 + 1 = <b>3 beats</b>. A dotted quarter is <b>1½ beats</b>.</p></div>' +
        '<div class="panel"><h2>A rest is silence</h2><p>Count it, but don’t play. Lay your hand on the strings to stop the sound.</p></div></div>' +
      '<h2>Eight strumming patterns</h2><div class="pats">' + PATTERNS.map(function (p, i) { return '<div><h3>' + (i + 1) + '. ' + p.name + ' <small>' + p.meter + ' · ' + p.use + '</small></h3>' + bar(p.slots, p.count) + '</div>'; }).join('') + '</div>' +
      '<p class="cap">' + stroke('D') + ' down ' + stroke('U') + ' up ' + stroke('-') + ' swing past the strings. <b class="b">B</b> means play only the lowest string of the chord.</p>' +
      '<div class="grid two last"><div class="panel soft"><h2>Learn any pattern</h2><ol><li>Say the count and clap the strums.</li><li>Strum with the strings muted.</li><li>Hold one chord. Play it eight times.</li><li>Now change chords on beat 1.</li><li>Lost? Keep your hand swinging and join in again on 1.</li></ol></div>' +
        '<div class="panel own"><h2>Try this: write your own</h2>' + bar(null, EIGHTHS) + bar(null, EIGHTHS) + bar(null, EIGHTHS) + '<p>Draw ' + stroke('D') + stroke('U') + ' or a dot over each count. Trade with a friend.</p></div></div>';
  }
  var RHYTHM_CSS = '.tree{margin-bottom:8px}.value{display:grid;grid-template-columns:1.12in .6in 1fr;align-items:center;margin-top:3px;font-size:9.5pt}.value small{font-size:8.5pt;color:#333}.value div{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:2px}.value span{display:flex;align-items:center;justify-content:center;height:.27in;border:1px solid #999;border-radius:4px;background:#fff;font-size:9pt;font-weight:700;white-space:nowrap}.value svg{width:.16in;height:.21in;margin-right:2px}' +
    '.three{grid-template-columns:repeat(3,minmax(0,1fr))}.pats{display:grid;grid-template-columns:1fr 1fr;gap:6px 18px}.page .pats h3{margin:0 0 2px;font:700 9.5pt system-ui,sans-serif}.pats h3 small{font-size:8.5pt;font-weight:500;color:#333}.pat{display:grid;grid-template-columns:repeat(var(--n),1fr);border:1px solid #777;border-radius:6px;padding:3px 2px 1px}.pat span{display:grid;justify-items:center}.pat svg{width:19px;height:18px}.pat small{font-size:8pt;font-weight:600}.bass{font-size:12px;font-weight:800;fill:var(--min)}.b{color:var(--min)}' +
    '.page .cap{margin:5px 0 8px;font-size:9pt}.cap svg{width:14px;height:13px;vertical-align:-2px;margin-left:6px}.two{grid-template-columns:1fr 1.5fr}.last{flex:1;margin:0}.own .pat{margin-bottom:5px}.own i{width:80%;height:.27in}.own p svg{width:15px;height:14px;vertical-align:-2px;margin:0 3px}.last li{margin-bottom:4px}';

  /* ------------------------------------------------------------ Practice Plan */
  /* The same fifteen minutes as the lesson's own ritual (#practice-ritual). */
  var RITUAL = [[2, 'Prepare', 'Tune. Sit well. Relax both hands.'], [3, 'Warm up', 'Slow, clean notes. Try a finger exercise.'], [4, 'Read', 'Clap the rhythm. Then play the tab slowly.'], [4, 'Make music', 'Loop a riff, a tune or two chords.'], [2, 'Look back', 'Name one clean change and one goal.']];
  var WEEKS = [['First sounds', ['parts-and-tuning', 'hands-and-fingers', 'reading-tab'], 'Play each open string and one short tune.'], ['First chords', ['open-chords', 'rhythm'], 'Change between Em and Am without stopping.'], ['First songs', ['picking', 'chords-in-keys'], 'Play G, C and D with a steady strum.'], ['First solo', ['pentatonic-blues', 'techniques'], 'Climb box 1. Add one hammer-on.']];
  var CAN = [['tune all six strings', 'parts-and-tuning'], ['name the parts of a guitar', 'parts-and-tuning'], ['read a line of tab', 'reading-tab'], ['play eight open chords', 'open-chords'], ['change chords in time', 'open-chords'], ['strum three patterns', 'rhythm'], ['play a barre chord', 'barre-chords'], ['find any C on the neck', 'note-map'], ['play a major scale', 'major-scale'], ['play a blues lick', 'pentatonic-blues'], ['bend a note in tune', 'techniques'], ['play a whole song', 'chords-in-keys']];
  function plan() {
    return '<div class="grid goals"><p>My song: <i></i></p><p>This month I want to: <i></i></p></div>' +
      '<div class="panel soft"><h2>Fifteen minutes a day</h2><div class="ritual" style="grid-template-columns:' + RITUAL.map(function (r) { return Math.max(r[0], 2.7) + 'fr'; }).join(' ') + '">' + RITUAL.map(function (r) { return '<div><b>' + r[0] + ' min</b><strong>' + r[1] + '</strong><span>' + r[2] + '</span></div>'; }).join('') + '</div></div>' +
      '<div class="grid three"><div class="panel"><h2>When to speed up</h2><p>Play it clean three times in a row. Then add 5 BPM.</p></div><div class="panel"><h2>When to slow down</h2><p>If it buzzes or feels tight, slow down until it’s easy.</p></div><div class="panel"><h2>When to stop</h2><p>Sore fingertips are normal at first. Sharp pain is not. Stop and rest.</p></div></div>' +
      '<h2>Your first four weeks</h2><div class="weeks">' + WEEKS.map(function (w, i) { return '<div class="panel"><h2>Week ' + (i + 1) + ': ' + w[0] + '</h2><p>Use ' + w[1].map(ref).join(' and ').replace(' and ', w[1].length > 2 ? ', ' : ' and ') + '.</p><p>' + w[2] + '</p></div>'; }).join('') + '</div>' +
      '<h2>Try this: my practice log</h2><table class="week"><thead><tr><th>Day</th><th>Minutes</th><th>What I played</th><th>Speed (BPM)</th><th>What got better</th></tr></thead><tbody>' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return '<tr><th>' + d + '</th><td></td><td></td><td></td><td></td></tr>'; }).join('') + '</tbody></table>' +
      '<div class="panel can"><h2>I can…</h2><ul>' + CAN.map(function (c) { return '<li><i></i>' + c[0] + ' <small>' + ref(c[1]) + '</small></li>'; }).join('') + '</ul><p class="ask">Ask my teacher about: <i></i></p><p class="ask"><i></i></p></div>';
  }
  var PLAN_CSS = '.goals{grid-template-columns:1fr 1.5fr;gap:16px}.goals p{display:flex;gap:6px;margin:4px 0 2px;font-size:10.5pt;font-weight:600;white-space:nowrap}.goals i{flex:1;border-bottom:1px solid #111}.panel.soft,.three,.weeks,.page .week{margin-bottom:8px}.ritual{display:grid;gap:6px;margin-top:3px}.ritual div{display:grid;align-content:start;padding:4px 7px 6px;border:1px solid #999;border-radius:6px;background:#fff;font-size:9pt;line-height:1.3}.ritual b{color:var(--maj);font-size:9pt}.ritual strong{font-size:10.5pt}' +
    '.three{grid-template-columns:repeat(3,minmax(0,1fr))}.weeks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.weeks .panel{padding:6px 9px}.weeks p+p{margin-top:3px}.week{height:auto;font-size:9pt}.week :is(th,td){height:auto;border-color:#777;padding:3px 7px}.week thead th{font-size:8.5pt}.week tbody td{height:.28in}.week :is(th,td):nth-child(1){width:.55in}.week :is(th,td):nth-child(2){width:.7in}.week :is(th,td):nth-child(4){width:.95in}' +
    '.can{flex:1;display:flex;flex-direction:column;justify-content:space-between}.page .can p{display:flex;gap:6px;font-size:10pt;font-weight:600}.can p i{flex:1;width:auto;height:1.2em;border:0;border-bottom:1px solid #111;border-radius:0}.page .can ul{display:grid;grid-template-columns:repeat(3,1fr);gap:4px 14px;margin-top:4px;padding:0;list-style:none}.can li{display:flex;align-items:center;gap:6px}.can i{flex:none;width:12px;height:12px;border:1.3px solid #111;border-radius:2px}.can small{margin-left:auto;font-size:8pt;font-weight:700;color:#444}';

  G.add([
    { id: 'rhythm', group: 'Practice', title: 'Rhythm and Strumming Patterns', link: 'playapiece', about: 'Note lengths, how to count, and eight strumming patterns.', how: 'Count out loud first. Your hands will follow.', css: RHYTHM_CSS, body: rhythm },
    { id: 'practice-plan', group: 'Practice', title: 'Practice Plan', link: 'pane-practice', about: 'A 15-minute routine, a four-week start, a log and a checklist.', how: 'A little every day beats a lot once a week.', css: PLAN_CSS, body: plan }
  ]);
  G.PRACTICE = { VALUES: VALUES, PATTERNS: PATTERNS, RITUAL: RITUAL, WEEKS: WEEKS, CAN: CAN };
  return G;
}));
