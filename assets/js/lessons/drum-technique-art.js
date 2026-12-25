/* drum-technique-art.js: drawings of the movements in the drum techniques (#dr-technique-N). DOM-free: every drawing is an SVG string.
 *
 *   ART[n] = { cards: [{ title, caption, alt, svg }] }   n is the technique's number; techniques about rhythm alone have none.
 * One key throughout: solid = where the stick or foot ends, dashed = another point in the move, orange = the movement, a burst = the sound (big = loud).
 * No ids in the SVG, because the same drawing can be on the page, on the worksheet and in the print copy at once.
 */
(function (root) {
  'use strict';
  var INK = '#241a14', MOVE = '#c2470a', WOOD = '#d9a55f', SOFT = '#7d7063', SKIN = '#b98a68', HEAD = '#f3ede2', METAL = '#d8ab35', SHELL = '#2c6590';
  var W = 440, H = 300, n1 = function (v) { return Math.round(v * 10) / 10; };

  function tag(name, attrs, inner) {
    return '<' + name + Object.keys(attrs).map(function (k) { return ' ' + k + '="' + attrs[k] + '"'; }).join('') + (inner == null ? '/>' : '>' + inner + '</' + name + '>');
  }
  function line(x1, y1, x2, y2, color, width, dash) {
    return tag('line', Object.assign({ x1: n1(x1), y1: n1(y1), x2: n1(x2), y2: n1(y2), stroke: color, 'stroke-width': width, 'stroke-linecap': 'round' }, dash ? { 'stroke-dasharray': dash } : {}));
  }
  function path(d, fill, stroke, width, dash) {
    return tag('path', Object.assign({ d: d, fill: fill || 'none' }, stroke ? { stroke: stroke, 'stroke-width': width || 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' } : {}, dash ? { 'stroke-dasharray': dash } : {}));
  }
  function text(x, y, words, opts) {
    opts = opts || {};
    return tag('text', { x: x, y: y, 'font-family': 'Helvetica, Arial, sans-serif', 'font-size': opts.size || 17, 'font-weight': opts.bold ? 700 : 500, fill: opts.color || INK, 'text-anchor': opts.at || 'start' }, words);
  }
  /* An arrow through points; the head follows the last stretch. */
  function arrow(pts, both) {
    function tip(a, b) {
      var t = Math.atan2(b[1] - a[1], b[0] - a[0]);
      return path('M' + [[b[0] + 5 * Math.cos(t), b[1] + 5 * Math.sin(t)], [b[0] - 11 * Math.cos(t - 0.5), b[1] - 11 * Math.sin(t - 0.5)], [b[0] - 11 * Math.cos(t + 0.5), b[1] - 11 * Math.sin(t + 0.5)]]
        .map(function (q) { return n1(q[0]) + ' ' + n1(q[1]); }).join('L') + 'Z', MOVE);
    }
    var n = pts.length;
    return path('M' + pts.map(function (q) { return n1(q[0]) + ' ' + n1(q[1]); }).join('L'), 'none', MOVE, 4) + tip(pts[n - 2], pts[n - 1]) + (both ? tip(pts[1], pts[0]) : '');
  }
  function arc(cx, cy, r, from, to) {                                  // degrees, clockwise on screen, 0 = right
    var out = [], steps = Math.max(14, Math.round(Math.abs(to - from) / 6));
    for (var i = 0; i <= steps; i++) { var a = (from + (to - from) * i / steps) * Math.PI / 180; out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return out;
  }
  function burst(x, y, size) {
    var out = '';
    for (var i = 0; i < 7; i++) { var a = Math.PI + i * Math.PI / 6; out += line(x + size * 0.55 * Math.cos(a), y + size * 0.55 * Math.sin(a), x + size * Math.cos(a), y + size * Math.sin(a), MOVE, 3); }
    return out;
  }
  /* A stick held at (x, y). `angle` turns it like a clock hand, 180 = tip pointing straight left. */
  function stick(x, y, angle, len, ghost, back) {
    var c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180), b = back == null ? 34 : back;
    var tx = x + len * c, ty = y + len * s;
    if (ghost) return line(x - b * c, y - b * s, tx, ty, SOFT, 3, '8 8');
    return line(x - b * c, y - b * s, tx - 14 * c, ty - 14 * s, INK, 12) + line(x - b * c, y - b * s, tx - 14 * c, ty - 14 * s, WOOD, 8) +
      tag('ellipse', { cx: n1(tx - 4 * c), cy: n1(ty - 4 * s), rx: 10, ry: 6, fill: WOOD, stroke: INK, 'stroke-width': 2, transform: 'rotate(' + n1(angle) + ' ' + n1(tx - 4 * c) + ' ' + n1(ty - 4 * s) + ')' });
  }
  /* A closed hand, thumb on top, wrist leading away to the right. */
  function hand(x, y, angle) {
    return tag('g', { transform: 'translate(' + n1(x) + ' ' + n1(y) + ') rotate(' + n1(angle) + ')' },
      path('M20 -19L96 -15V19L20 23Z', SKIN, INK, 2) + tag('rect', { x: -26, y: -22, width: 60, height: 46, rx: 19, fill: SKIN, stroke: INK, 'stroke-width': 2 }) +
      path('M-10 5v17M4 6v18M18 5v18', 'none', INK, 1.6) + tag('rect', { x: -30, y: -15, width: 38, height: 15, rx: 7.5, fill: SKIN, stroke: INK, 'stroke-width': 2 }));
  }
  function drum(x0, x1, y) {
    return tag('rect', { x: x0, y: y + 6, width: x1 - x0, height: 46, fill: SHELL, stroke: INK, 'stroke-width': 2 }) + tag('rect', { x: x0 - 5, y: y, width: x1 - x0 + 10, height: 9, rx: 3, fill: HEAD, stroke: INK, 'stroke-width': 2 });
  }
  function card(title, caption, alt, body) {
    return { title: title, caption: caption, alt: alt, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="880" height="600" role="img" aria-label="' + alt + '">' +
      tag('rect', { width: W, height: H, fill: '#fffdf8' }) + body + '</svg>' };
  }

  /* ------------------------------------------------------------------ 1. the four strokes */
  var PX = 336, PY = 200, LEN = 220, HIT = 173, LOW = 188, HIGH = 218;        // the hand, and the stick's angle at the head, low and high
  function tipAt(a, r) { return [PX + r * Math.cos(a * Math.PI / 180), PY + r * Math.sin(a * Math.PI / 180)]; }
  function level(a, word) { var y = tipAt(a, LEN)[1]; return line(66, y, 250, y, '#cfc3b0', 2, '2 7') + text(58, y + 6, word, { at: 'end', size: 16, color: SOFT, bold: true }); }
  function stroke(title, caption, alt, from, to, loud) {
    var hit = tipAt(HIT, LEN), down = LEN + 20, up = LEN + 44;
    return card(title, caption, alt, level(HIGH, 'High') + level(LOW, 'Low') + drum(60, 250, 230) + (from !== to ? stick(PX, PY, from, LEN, true) : '') + stick(PX, PY, HIT, LEN, true) +
      stick(PX, PY, to, LEN) + hand(PX, PY, to - 180) + arrow(arc(PX, PY, down, from, HIT + 3)) + arrow(arc(PX, PY, up, HIT + 3, to)) + burst(hit[0] + 26, hit[1], loud ? 30 : 15) +
      text(424, 32, loud ? 'LOUD' : 'quiet', { at: 'end', bold: loud, size: loud ? 22 : 17, color: loud ? MOVE : SOFT }));
  }

  /* ------------------------------------------------------------------ feet */
  function shoe(x, y, angle, legX) {                                    // (x, y) is the heel's bottom corner; the toe points left
    var a = angle * Math.PI / 180, ax = x + -20 * Math.cos(a) + 58 * Math.sin(a), ay = y + -20 * Math.sin(a) - 58 * Math.cos(a);
    return line(ax, ay, legX, 14, INK, 48) + line(ax, ay, legX, 14, '#4d617d', 44) + tag('g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + angle + ')' },
      path('M2 0H-128Q-143 -2 -139 -17Q-130 -31 -100 -34L-54 -52L-48 -70H6Q12 -30 2 0Z', '#efe7da', INK, 2.4) + path('M4 -8H-140', 'none', INK, 2) + path('M-92 -34l12 10M-78 -40l12 10M-64 -47l12 10', 'none', INK, 2));
  }
  function floor() { return line(16, 276, 424, 276, INK, 3); }
  function kickPedal(toeY) {
    return tag('rect', { x: 26, y: 40, width: 36, height: 236, fill: SHELL, stroke: INK, 'stroke-width': 2 }) + tag('rect', { x: 62, y: 36, width: 8, height: 240, rx: 3, fill: HEAD, stroke: INK, 'stroke-width': 2 }) +
      line(158, 180, 142, 274, INK, 6) + line(158, 180, 176, 274, INK, 6) + line(190, toeY, 168, 180, SOFT, 4, '3 5') + line(158, 180, 86, 106, SOFT, 3, '8 8') + tag('circle', { cx: 86, cy: 106, r: 14, fill: 'none', stroke: SOFT, 'stroke-width': 3, 'stroke-dasharray': '6 6' }) +
      line(158, 180, 142, 82, INK, 5) + tag('circle', { cx: 142, cy: 78, r: 15, fill: HEAD, stroke: INK, 'stroke-width': 2.5 }) + tag('circle', { cx: 158, cy: 180, r: 8, fill: INK }) + line(364, 268, 188, toeY, INK, 9) + arrow([[124, 62], [102, 76]], true);
  }
  function cymbal(cx, y, half, flip) {
    var k = flip ? -1 : 1;
    return path('M' + (cx - half) + ' ' + y + 'Q' + (cx - half * 0.4) + ' ' + (y - 10 * k) + ' ' + (cx - 20) + ' ' + (y - 13 * k) + 'Q' + (cx - 14) + ' ' + (y - 27 * k) + ' ' + cx + ' ' + (y - 27 * k) + 'Q' + (cx + 14) + ' ' + (y - 27 * k) + ' ' + (cx + 20) + ' ' + (y - 13 * k) + 'Q' + (cx + half * 0.4) + ' ' + (y - 10 * k) + ' ' + (cx + half) + ' ' + y + 'Z', METAL, INK, 2.2);
  }
  function hatStand(open) {
    var y = open ? 72 : 88, toe = open ? 212 : 238, slope = Math.atan2(266 - toe, 176) * 180 / Math.PI;
    return line(112, 26, 112, 262, INK, 5) + cymbal(112, y, 88) + cymbal(112, 92, 88, true) + line(112, 262, 70, 276, INK, 5) + line(112, 262, 152, 276, INK, 5) + line(364, 266, 188, toe, INK, 9) + line(188, toe, 114, 256, SOFT, 4, '3 5') +
      shoe(350, 257, n1(slope), 372) + arrow(open ? [[176, 214], [176, 176]] : [[176, 178], [176, 220]]) + (open ? arrow([[214, 92], [214, 64]]) : arrow([[214, 58], [214, 84]]));
  }
  /* ------------------------------------------------------------------ rims */
  function rimDrum() {
    return tag('rect', { x: 50, y: 196, width: 250, height: 62, fill: SHELL, stroke: INK, 'stroke-width': 2 }) + tag('rect', { x: 50, y: 190, width: 250, height: 8, fill: HEAD, stroke: INK, 'stroke-width': 2 }) +
      [44, 296].map(function (x) { return tag('rect', { x: x, y: 176, width: 10, height: 34, rx: 3, fill: '#c9ced6', stroke: INK, 'stroke-width': 2 }); }).join('') + text(175, 234, 'snare drum', { at: 'middle', size: 16, color: '#fff' });
  }
  /* ------------------------------------------------------------------ a stick on a cymbal */
  function bigCymbal(cx, y) {
    return line(cx, y - 60, cx, 286, INK, 6) + path('M' + (cx - 170) + ' ' + y + 'Q' + (cx - 80) + ' ' + (y - 24) + ' ' + (cx - 36) + ' ' + (y - 28) + 'Q' + (cx - 26) + ' ' + (y - 54) + ' ' + cx + ' ' + (y - 54) + 'Q' + (cx + 26) + ' ' + (y - 54) + ' ' + (cx + 36) + ' ' + (y - 28) + 'Q' + (cx + 80) + ' ' + (y - 24) + ' ' + (cx + 170) + ' ' + y + 'Z', METAL, INK, 2.4);
  }
  function hats(y) { return line(150, y - 54, 150, 286, INK, 6) + cymbal(150, y, 124) + cymbal(150, y + 4, 124, true); }
  /* ------------------------------------------------------------------ bounces */
  function bounces(heights, x0, step) {
    var x = x0, d = '', hits = '';
    heights.forEach(function (h, i) { var w = step(h, i); d += (i ? '' : 'M' + n1(x) + ' 214') + 'Q' + n1(x + w / 2) + ' ' + n1(214 - h * 2) + ' ' + n1(x + w) + ' 214'; hits += tag('circle', { cx: n1(x), cy: 214, r: 5, fill: MOVE }); x += w; });
    return path(d, 'none', MOVE, 3.4) + hits + text(220, 60, 'path of the stick’s tip', { at: 'middle', size: 16, color: SOFT });
  }
  /* ------------------------------------------------------------------ brushes, from above */
  function brush(x, y, angle, color) {
    var wires = '';
    for (var i = -4; i <= 4; i++) wires += line(0, 0, 74, i * 6, color, 2.4);
    return tag('g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + angle + ')' }, wires + tag('rect', { x: -92, y: -8, width: 96, height: 16, rx: 7, fill: color, stroke: INK, 'stroke-width': 2 }));
  }
  /* ------------------------------------------------------------------ finger control: the stick swings on the thumb and first finger */
  function fingers(closed) {
    var fx = 262, fy = 166, a = closed ? 170 : 200, c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), end = [fx - 96 * c, fy - 96 * s], out = '';
    [42, 60, 78].forEach(function (d) {                                 // the three fingers, under the back of the stick
      var x = fx - d * c, y = fy - d * s;
      out += path('M' + n1(x + 34) + ' ' + n1(fy - 40) + 'Q' + n1(x + 42) + ' ' + n1(y + 26) + ' ' + n1(x) + ' ' + n1(y + 11), 'none', INK, 17) + path('M' + n1(x + 34) + ' ' + n1(fy - 40) + 'Q' + n1(x + 42) + ' ' + n1(y + 26) + ' ' + n1(x) + ' ' + n1(y + 11), 'none', SKIN, 13);
    });
    return drum(30, 190, 226) + stick(fx, fy, closed ? 200 : 170, 196, true, 96) + path('M250 134Q300 96 372 106L432 110V166L376 158Q330 134 262 152Z', SKIN, INK, 2.2) + stick(fx, fy, a, 196, false, 96) + out +
      tag('circle', { cx: fx, cy: fy, r: 11, fill: SKIN, stroke: INK, 'stroke-width': 2.4 }) + tag('circle', { cx: fx, cy: fy, r: 3, fill: INK }) + arrow(arc(fx, fy, 216, closed ? 197 : 173, closed ? 175 : 196)) +
      (closed ? burst(92, 222, 20) + arrow([[end[0] + 22, end[1] + 58], [end[0] + 22, end[1] + 18]]) : arrow([[end[0] + 22, end[1] - 26], [end[0] + 22, end[1] + 12]])) + text(290, 262, 'thumb + first finger', { at: 'middle', size: 16 }) + line(262, 244, 262, 184, SOFT, 2, '3 5');
  }

  var ART = {
    1: { cards: [
      stroke('Full', 'Start high, strike, rebound high.', 'Full stroke: the stick starts high, hits the drum loudly and bounces back up high', HIGH, HIGH, true),
      stroke('Down', 'Start high, strike an accent, finish low.', 'Down stroke: the stick starts high, hits the drum loudly and stops low, just above the head', HIGH, LOW, true),
      stroke('Tap', 'Start low, strike quietly, finish low.', 'Tap stroke: the stick starts low, hits the drum quietly and stays low', LOW, LOW, false),
      stroke('Up', 'Start low, play quietly, lift ready for an accent.', 'Up stroke: the stick starts low, hits the drum quietly, then lifts up high', LOW, HIGH, false)
    ] },
    2: { cards: [
      card('Heel-down', 'The heel rests on the board. Move from the ankle.', 'Heel-down: the whole shoe lies on the pedal and the front of the foot rocks up and down', kickPedal(214) + shoe(346, 256, 17, 366) + arrow([[196, 150], [184, 190]], true)),
      card('Heel-up', 'The heel lifts a little. Leg and ankle move together.', 'Heel-up: only the ball of the foot is on the pedal, the heel is raised and the leg moves up and down', kickPedal(214) + shoe(338, 196, -14, 366) + arrow([[404, 150], [404, 214]], true))
    ] },
    3: { cards: [
      card('Foot down: closed', 'Press the pedal. The cymbals meet: “chick”.', 'Hi-hat closed: the foot presses the pedal down and the two cymbals come together', hatStand(false)),
      card('Foot eased up: open', 'Lift the toes a little. The gap lets the cymbals ring.', 'Hi-hat open: the front of the foot lifts and the top cymbal rises, leaving a gap', hatStand(true))
    ] },
    4: { cards: [
      card('Cross-stick', 'One end stays on the head. Lift and lower the other end onto the rim.', 'Cross-stick: the stick lies across the drum with one end resting on the head while the other end taps the rim', rimDrum() + line(92, 180, 366, 98, SOFT, 3, '8 8') + stick(180, 178, 176, 92, false, 196) + hand(176, 160, 0).replace(/<path d="M20 -19L96 -15V19L20 23Z"[^>]*>/, '') + burst(301, 166, 26) + arrow([[392, 106], [398, 152]], true)),
      card('Rimshot', 'Tip on the head and shaft on the rim at the same moment.', 'Rimshot: the tip of the stick hits the head at the same moment as its shaft hits the rim', rimDrum() + stick(372, 156, 173, 212, false, 30) + hand(372, 156, -7) + burst(166, 178, 26) + burst(301, 160, 26) + arrow([[232, 92], [232, 146]]) + text(150, 134, 'tip', { at: 'middle', bold: true }) + text(301, 118, 'rim', { at: 'middle', bold: true }))
    ] },
    8: { cards: [
      card('Open double', 'Two clear notes from one hand.', 'Open double stroke: the stick tip bounces twice, making two separate notes', drum(40, 400, 222) + bounces([84, 84], 120, function () { return 100; }) + text(120, 262, '1', { at: 'middle', bold: true, color: '#fff' }) + text(220, 262, '2', { at: 'middle', bold: true, color: '#fff' })),
      card('Buzz', 'One hand, many small bounces that run together.', 'Buzz stroke: the stick tip bounces many times, each bounce smaller and closer than the last', drum(40, 400, 222) + bounces([62, 50, 40, 31, 24, 18, 13, 9, 6, 4], 84, function (h) { return 9 + h * 0.62; }))
    ] },
    9: { cards: [
      card('Ride: bow and bell', 'Bow: a clear ping. Bell: brighter, it cuts through.', 'A ride cymbal from the side: the bell is the raised dome in the middle and the bow is the wide sloping part around it', bigCymbal(220, 200) + burst(110, 178, 24) + burst(220, 142, 24) + text(110, 140, 'Bow', { at: 'middle', bold: true, size: 20 }) + text(220, 104, 'Bell', { at: 'middle', bold: true, size: 20 }) + text(388, 230, 'edge', { at: 'middle', color: SOFT })),
      card('Hi-hat: tip on top', 'The tip makes a light, neat sound.', 'The tip of the stick touches the top of a closed hi-hat', hats(200) + stick(340, 146, 166, 140) + hand(340, 146, -14) + burst(204, 176, 20)),
      card('Hi-hat: shoulder on the edge', 'The thick part of the stick makes a fuller sound.', 'The shoulder of the stick, below the tip, touches the edge of a closed hi-hat', hats(200) + stick(360, 218, 186, 150) + hand(360, 218, 6) + burst(276, 192, 28)),
      card('Crash', 'Glance across the edge, then let it swing.', 'The stick brushes diagonally across the edge of a crash cymbal, which tilts and swings', tag('g', { transform: 'rotate(8 190 190)' }, bigCymbal(190, 190).replace(/^<line[^>]*>/, '')) + line(190, 126, 190, 286, INK, 6) + stick(388, 158, 163, 104, true) + stick(384, 226, 172, 96) + arrow([[300, 146], [268, 236]]) + burst(338, 196, 30))
    ] },
    10: { cards: [
      card('Sweep and tap', 'One brush circles without stopping. The other taps the beat.', 'A snare drum from above: the left brush sweeps round in a circle while the right brush taps', tag('circle', { cx: 220, cy: 134, r: 124, fill: HEAD, stroke: INK, 'stroke-width': 6 }) + arrow(arc(162, 128, 58, -60, 262)) + brush(92, 236, -52, '#3f6f96') + brush(352, 226, -132, '#7a5a3a') + burst(290, 150, 20) + text(162, 134, 'sweep', { at: 'middle', bold: true, color: MOVE }) + text(286, 112, 'tap', { at: 'middle', bold: true, color: MOVE }))
    ] },
    11: { cards: [
      card('Fingers open', 'Let the stick bounce back up. Keep the wrist still.', 'Finger control, open: the fingers loosen, the back of the stick drops and the tip swings up', fingers(false)),
      card('Fingers close', 'Push the back end toward your palm. The tip drops.', 'Finger control, closed: the fingers push the back of the stick up toward the palm and the tip drops onto the drum', fingers(true))
    ] }
  };
  root.DrumTechniqueArt = { ART: ART, KEY: 'Orange shows the movement and the sound. Dashed lines show another point in the same move.' };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.DrumTechniqueArt;
})(typeof window !== 'undefined' ? window : globalThis);
