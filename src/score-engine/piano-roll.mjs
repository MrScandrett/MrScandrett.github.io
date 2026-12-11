import { EPS, barNumber, playList, floorIndex, writtenBeat } from "./model.mjs";
import { rightHandStaff } from "./engraving.mjs";
import { audio, noteEnds } from "./playback.mjs";

function el(tag, attrs, text) {
  var e = document.createElement(tag);
  Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
  if (text) e.textContent = text;
  return e;
}

var tapeSerial = 0;
function installPianoRoll(workspace, bar, model, player, onSwitch, notation) {
  var panel = el('div', { class: 'se-roll', hidden: '', tabindex: '0', role: 'region',
    'aria-label': 'Piano roll. Notes fall onto the keyboard. Press Space to play or pause.' });
  var rollButton = el('button', { class: 'se-roll-toggle', type: 'button', 'aria-label': 'Piano roll', 'aria-pressed': 'false', title: 'Piano roll' });
  rollButton.append(el('span', { class: 'se-icon', 'aria-hidden': 'true' }, '▥'), el('span', { class: 'se-label' }, 'Roll'));
  var tools = el('div', { class: 'se-roll-tools' });
  var stripButton = el('button', { type: 'button', 'aria-pressed': 'false' }, 'Score strip');
  tools.appendChild(stripButton);
  var stripFollow = el('button', { type: 'button', class: 'se-strip-follow', hidden: '',
    'aria-label': 'Follow score strip', 'aria-pressed': 'true', title: 'Follow playback in the score strip' }, 'Follow strip');
  tools.appendChild(stripFollow);
  var strip = el('div', { class: 'se-roll-strip', hidden: '', role: 'region', tabindex: '0', 'aria-label': 'Sheet music strip. Scroll to read the next system.' });
  var scene = el('div', { class: 'se-roll-scene', 'aria-hidden': 'true' });
  panel.append(tools, strip, scene);
  workspace.appendChild(panel);
  bar.appendChild(rollButton);

  var colors = ['#48d8f6', '#9ae87d', '#f7ad67', '#bda7ff', '#ff9cb2'];
  var accidentals = [1, 3, 6, 8, 10];
  var transpose = Number(model.score.playbackTranspose) || 0;
  var lo = 60, hi = 71;
  player.notes.forEach(function (note) { lo = Math.min(lo, note.midi + transpose); hi = Math.max(hi, note.midi + transpose); });
  lo -= ((lo % 12) + 12) % 12;
  hi = Math.ceil((hi + 1) / 12) * 12 - 1;
  var pianoHands = model.staves.length <= 2 && model.staves.some(function (staff) { return staff.instrument === 'piano' || /hand/i.test(staff.label || ''); });
  function color(index) {
    return colors[pianoHands ? (rightHandStaff(model.staves[index]) ? 0 : 1) : index % colors.length];
  }
  var handLegend = [];
  if (model.staves.length === 2) {
    model.staves.forEach(function (staff, index) {
      var item = el('span', { class: 'se-roll-part' }, staff.label || 'Part ' + (index + 1));
      item.style.setProperty('--se-roll-part', color(index));
      tools.appendChild(item);
      handLegend.push(item);
    });
  }

  var voices = model.staves.map(function (staff) { return staff.voices.length; });
  var horizontal = false, shadeIntervals = true, graphNotes, graphEnds, graphParts, graphLow, graphHigh;
  if (voices.reduce(function (total, count) { return total + count; }, 0) > 1) {
    var viewLabel = el('label', { class: 'se-roll-view' }, 'View');
    var viewSelect = el('select', { 'aria-label': 'Visualization' });
    viewSelect.append(el('option', { value: 'roll' }, 'Piano roll'), el('option', { value: 'horizontal' }, 'Horizontal score'));
    viewLabel.appendChild(viewSelect);
    tools.prepend(viewLabel);
    var legend = el('details', { class: 'se-graph-legend', hidden: '' });
    legend.appendChild(el('summary', {}, 'Parts'));
    var legendPanel = el('div', { class: 'se-graph-legend-panel' });
    var shadeLabel = el('label', { class: 'se-graph-shades' });
    var shadeToggle = el('input', { type: 'checkbox', checked: '' });
    shadeLabel.append(shadeToggle, document.createTextNode(' Interval shading'));
    var explanation = el('p', {}, 'Brighter shades mean larger pitch changes from the previous attack’s highest note in that voice. First notes use the base shade. Louder notes stand taller on the tape, and each note is pressed flat as it passes the head.');
    var shadeKey = el('ul', { class: 'se-graph-shade-key', 'aria-label': 'Interval shades' });
    ['Repeated pitch', '1–2 semitones', '3–5 semitones', '6+ semitones'].forEach(function (label, index) {
      var item = el('li', { class: 'se-roll-part' }, label);
      item.style.setProperty('--se-roll-part', graphColor(195, index));
      shadeKey.appendChild(item);
    });
    var partsList = el('ul', { class: 'se-graph-parts', 'aria-label': 'Voice colors' });
    legendPanel.append(shadeLabel, explanation, shadeKey, partsList);
    legend.appendChild(legendPanel);
    shadeToggle.addEventListener('change', function () {
      shadeIntervals = shadeToggle.checked;
      paint(currentPerformanceBeat(player));
    });
    tools.appendChild(legend);
    viewSelect.addEventListener('change', function () {
      horizontal = viewSelect.value === 'horizontal';
      if (horizontal && !graphNotes) prepareGraph(partsList);
      legend.hidden = !horizontal;
      legend.open = false;
      handLegend.forEach(function (item) { item.hidden = horizontal; });
      panel.classList.toggle('se-roll-horizontal', horizontal);
      panel.setAttribute('aria-label', horizontal
        ? 'Horizontal score. Higher bars are higher pitches. Longer bars are longer notes. Louder notes stand taller. Voice colors and interval shades are listed under Parts. Press Space to play or pause.'
        : 'Piano roll. Notes fall onto the keyboard. Press Space to play or pause.');
      viewWidth = null;
      paint(currentPerformanceBeat(player));
    });
  }

  var open = false, stripOn = false, followStrip = true, lastSystem, lastLayout, lastWrittenBar, lastKeys;
  var stripOffsets = new Map(), stripCursor, stripSystem, stripColumns, stripColumnTimes, stripScale;
  var viewWidth, viewHeight, hit, locations, svg, lanes, falling, whites, blacks, sprockets;
  var tapeId = 'se-tape-' + (++tapeSerial);
  var ns = 'http://www.w3.org/2000/svg';
  function layer() { return document.createElementNS(ns, 'g'); }
  function rect(x, y, w, h, fill, radius, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill +
      '" rx="' + (radius || 0) + '"' + (extra || '') + '/>';
  }

  function graphColor(hue, shade) {
    // Brighter shades indicate wider changes in pitch within the same voice.
    var lightness = [49, 62, 74, 87][shade];
    return 'hsl(' + hue + ' 80% ' + lightness + '%)';
  }
  function graphSide(hue, shade) {
    return 'hsl(' + hue + ' 55% ' + [22, 28, 34, 40][shade] + '%)';
  }

  function prepareGraph(list) {
    graphNotes = playList(model, true);
    graphEnds = noteEnds(graphNotes);
    graphLow = Infinity; graphHigh = -Infinity;
    graphNotes.forEach(function (note) {
      graphLow = Math.min(graphLow, note.midi + transpose);
      graphHigh = Math.max(graphHigh, note.midi + transpose);
    });
    if (!Number.isFinite(graphLow)) { graphLow = 60; graphHigh = 72; }
    graphLow -= 3; graphHigh += 3;
    var hueOrder = [191, 38, 287, 147, 352, 230, 72, 319, 165, 16, 263, 49, 207, 115, 332, 252, 92, 8];
    var index = 0;
    graphParts = model.staves.map(function (staff, si) {
      return staff.voices.map(function (_, vi) {
        var hue = hueOrder[index++ % hueOrder.length];
        var part = {
          color: graphColor(hue, 1),
          shades: [0, 1, 2, 3].map(function (shade) { return graphColor(hue, shade); }),
          // The darker side wall of each raised note, so it reads as a solid block on the tape.
          sides: [0, 1, 2, 3].map(function (shade) { return graphSide(hue, shade); })
        };
        var label = staff.label || 'Staff ' + (si + 1);
        if (staff.voices.length > 1) label += ' · Voice ' + (vi + 1);
        var item = el('li', { class: 'se-roll-part' }, label);
        item.style.setProperty('--se-roll-part', part.color);
        list.appendChild(item);
        return part;
      });
    });

    // Group chords by onset so notes in one chord share the same preceding reference.
    var priorAttacks = new Map();
    graphNotes.forEach(function (note) {
      var key = note.staff + ':' + note.voice;
      var attack = priorAttacks.get(key);
      if (!attack || note.start > attack.time + EPS) {
        attack = { time: note.start, highest: note.midi, reference: attack?.highest };
        priorAttacks.set(key, attack);
      }
      attack.highest = Math.max(attack.highest, note.midi);
      var steps = Math.abs(note.midi - attack.reference);
      note.shade = !Number.isFinite(steps) ? 1 : steps === 0 ? 0 : steps <= 2 ? 1 : steps <= 5 ? 2 : 3;
    });
  }

  function graphBar(start, end, y, half) {
    var radius = Math.min(half, (end - start) / 2);
    var top = y - half, bottom = y + half;
    return 'M' + (start + radius) + ' ' + top + ' H' + (end - radius) +
      ' Q' + end + ' ' + top + ' ' + end + ' ' + y +
      ' Q' + end + ' ' + bottom + ' ' + (end - radius) + ' ' + bottom +
      ' H' + (start + radius) + ' Q' + start + ' ' + bottom + ' ' + start + ' ' + y +
      ' Q' + start + ' ' + top + ' ' + (start + radius) + ' ' + top + ' Z';
  }

  // The horizontal score is drawn as a tape transport: the notes are raised blocks on a
  // moving strip of tape (like the pins of a music-box drum or a barrel organ's punched
  // book), and the playhead is a fixed tape head. A louder note stands taller, and the
  // head presses each note flat while it sounds.
  var TAPE_RAIL = 20, TAPE_FOOT = 14, SPROCKET = 18;
  function paintGraph(beat, width, height) {
    var head = Math.round(width * .32);
    var tapeTop = TAPE_RAIL, tapeBottom = height - TAPE_FOOT;
    if (width !== viewWidth || height !== viewHeight) {
      viewWidth = width; viewHeight = height;
      svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      var id = tapeId, wrap = Math.min(64, width * .07) / width;
      var defs = document.createElementNS(ns, 'defs');
      defs.innerHTML =
        '<linearGradient id="' + id + '-tape" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#3d2c20"/><stop offset=".45" stop-color="#2e2119"/><stop offset="1" stop-color="#211812"/></linearGradient>' +
        '<linearGradient id="' + id + '-bevel" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".2" stop-color="#fff" stop-opacity=".16"/>' +
          '<stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>' +
        '<linearGradient id="' + id + '-rail" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#5a6067"/><stop offset=".18" stop-color="#3b4046"/><stop offset="1" stop-color="#1c1f23"/></linearGradient>' +
        '<linearGradient id="' + id + '-chrome" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#4c535a"/><stop offset=".35" stop-color="#eef2f5"/><stop offset=".6" stop-color="#a3acb4"/><stop offset="1" stop-color="#4a5057"/></linearGradient>' +
        // Where the tape curls over the reels at each end it falls into shadow.
        '<linearGradient id="' + id + '-wrap" x1="0" y1="0" x2="1" y2="0">' +
          '<stop offset="0" stop-color="#000" stop-opacity=".78"/><stop offset="' + wrap * .55 + '" stop-color="#fff" stop-opacity=".05"/>' +
          '<stop offset="' + wrap + '" stop-color="#000" stop-opacity="0"/><stop offset="' + (1 - wrap) + '" stop-color="#000" stop-opacity="0"/>' +
          '<stop offset="' + (1 - wrap * .55) + '" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".78"/></linearGradient>' +
        '<linearGradient id="' + id + '-lamp" gradientUnits="userSpaceOnUse" x1="' + (head - 110) + '" y1="0" x2="' + (head + 110) + '" y2="0">' +
          '<stop offset="0" stop-color="#ffd59a" stop-opacity="0"/><stop offset=".5" stop-color="#ffd59a" stop-opacity=".11"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></linearGradient>' +
        '<pattern id="' + id + '-grain" patternUnits="userSpaceOnUse" width="6" height="3">' +
          '<rect width="6" height="1" fill="#fff" opacity=".03"/></pattern>' +
        '<pattern id="' + id + '-holes" patternUnits="userSpaceOnUse" width="' + SPROCKET + '" height="' + TAPE_FOOT + '" y="' + tapeBottom + '">' +
          '<rect x="5" y="4" width="8" height="6" rx="1.6" fill="#080605"/>' +
          '<rect x="5.5" y="9.3" width="7" height=".8" fill="#fff" opacity=".16"/></pattern>';
      var deck = layer(), overlay = layer();
      deck.classList.add('se-graph-pitch-grid');
      overlay.classList.add('se-graph-overlay');
      var base = rect(0, tapeTop, width, tapeBottom - tapeTop, 'url(#' + id + '-tape)');
      var labels = '';
      for (var midi = Math.ceil(graphLow / 12) * 12; midi <= graphHigh; midi += 12) {
        var y = graphPitchY(midi, height);
        var above = Math.max(tapeTop, graphPitchY(midi + 12, height));
        if (midi % 24 === 0 && y > above) base += rect(0, above, width, y - above, '#fff', 0, ' opacity=".03"');
        // Octave lines are pressed into the tape: a dark groove with a lit lower lip.
        base += rect(0, y - 1, width, 1, '#0d0906', 0, ' opacity=".85"') + rect(0, y, width, 1, '#fff', 0, ' opacity=".07"');
        labels += '<text x="8" y="' + (y - 4) + '">C' + (midi / 12 - 1) + '</text>';
      }
      base += rect(0, tapeTop, width, tapeBottom - tapeTop, 'url(#' + id + '-grain)') +
        rect(0, 0, width, TAPE_RAIL, 'url(#' + id + '-rail)') +
        rect(0, tapeBottom, width, TAPE_FOOT, 'url(#' + id + '-rail)') +
        rect(0, tapeTop, width, 1, '#000', 0, ' opacity=".6"') + rect(0, tapeBottom - 1, width, 1, '#000', 0, ' opacity=".6"');
      deck.innerHTML = base;
      sprockets = document.createElementNS(ns, 'rect');
      ['x', 'y', 'width', 'height', 'fill'].forEach(function (name, k) {
        sprockets.setAttribute(name, [0, tapeBottom, width, TAPE_FOOT, 'url(#' + id + '-holes)'][k]);
      });
      deck.appendChild(sprockets);
      overlay.innerHTML =
        rect(0, tapeTop, width, tapeBottom - tapeTop, 'url(#' + id + '-lamp)') +
        rect(0, 0, width, height, 'url(#' + id + '-wrap)') +
        // The read gap of the head across the tape, then the head's two chrome blocks.
        rect(head - 4, tapeTop, 9, tapeBottom - tapeTop, '#ffcf87', 0, ' opacity=".07"') +
        rect(head, tapeTop, 1, tapeBottom - tapeTop, '#ffd9a0', 0, ' opacity=".7"') +
        rect(head - 10, -3, 21, TAPE_RAIL + 7, 'url(#' + id + '-chrome)', 3, ' stroke="#22262a" stroke-width=".8"') +
        rect(head - 10, tapeBottom - 4, 21, TAPE_FOOT + 7, 'url(#' + id + '-chrome)', 3, ' stroke="#22262a" stroke-width=".8"') +
        rect(head - .5, TAPE_RAIL - 2, 2, 6, '#1a1d20', .5) + rect(head - .5, tapeBottom - 4, 2, 6, '#1a1d20', .5) +
        '<circle cx="' + (head + .5) + '" cy="7" r="1.8" fill="#3a3f45"/>' +
        '<g class="se-graph-labels">' + labels + '</g>';
      falling = layer();
      svg.append(defs, deck, falling, overlay);
      scene.replaceChildren(svg);
    }
    // Past notes remain to the left of a stationary playhead.
    var scale = width / Math.max(2, 6 * player.qpm() / 60);
    var from = beat - head / scale;
    var span = player.span(), until = Math.min(span.to, from + width / scale);
    var xAt = function (time) { return head + (time - beat) * scale; };
    // The sprocket holes are punched in the tape, so they travel with it.
    var travel = ((head - beat * scale) % SPROCKET + SPROCKET) % SPROCKET;
    sprockets.setAttribute('transform', 'translate(' + (travel - SPROCKET).toFixed(2) + ' 0)');
    sprockets.setAttribute('width', width + SPROCKET);
    var grid = '', past = '', notes = '', sounding = '';
    for (var barIndex = Math.max(0, floorIndex(model.perfStart, from)); model.perfStart[barIndex] <= until; barIndex++) {
      var x = Math.round(xAt(model.perfStart[barIndex]));
      if (x < 0) continue;
      grid += rect(x, tapeTop, 1, tapeBottom - tapeTop, '#0d0906', 0, ' opacity=".8"') +
        rect(x + 1, tapeTop, 1, tapeBottom - tapeTop, '#fff', 0, ' opacity=".06"') +
        '<text class="se-graph-bar" x="' + (x + 5) + '" y="14">' + barNumber(model, model.order[barIndex]) + '</text>';
    }
    var spacing = (graphPitchY(graphLow, height) - graphPitchY(graphHigh, height)) / Math.max(1, graphHigh - graphLow);
    var half = Math.min(10, Math.max(3, spacing * .7));
    var tallest = Math.min(5, half * .9 + 1);
    for (var i = Math.max(0, floorIndex(graphEnds, from - EPS)); i < graphNotes.length && graphNotes[i].start <= until; i++) {
      var note = graphNotes[i];
      if (player.mutes[note.staff] || note.start < span.from || note.start >= span.to) continue;
      var end = Math.min(span.to, note.start + note.dur * (note.fermata ? 1.8 : 1));
      if (end <= from) continue;
      var startX = xAt(note.start), endX = Math.max(startX + 3, xAt(end));
      var part = graphParts[note.staff][note.voice];
      var y = graphPitchY(note.midi + transpose, height);
      var shade = shadeIntervals ? note.shade : 1;
      var ink = part.shades[shade], side = part.sides[shade];
      var active = note.start <= beat + EPS && end > beat && player.playing;
      // Height of the raised block: louder notes stand taller; the head presses a sounding note down.
      var lift = active ? .7 : Math.min(tallest, 1.2 + (Number.isFinite(note.vel) ? note.vel : .7) * 3.6);
      var topY = y - lift / 2, baseY = y + lift / 2;
      var block = '<path d="' + graphBar(startX + lift * .45, endX + lift * .45, baseY + lift * .55, half) + '" fill="#000" opacity=".45"/>' +
        '<path d="' + graphBar(startX, endX, baseY, half) + '" fill="' + side + '"/>' +
        '<path class="se-graph-note" d="' + graphBar(startX, endX, topY, half) + '" fill="' + ink + '"' +
          (active ? ' stroke="#fff3d6" stroke-width=".9"' : '') + '/>' +
        '<path d="' + graphBar(startX, endX, topY, half) + '" fill="url(#' + tapeId + '-bevel)"/>' +
        // The attack is a punched hole at the note's front edge.
        '<circle class="se-graph-attack" cx="' + (startX + half / 2 + .5) + '" cy="' + topY + '" r="' + Math.max(1, half * .42) + '" fill="' + side + '"/>';
      if (active) sounding += block;
      else if (end <= beat) past += block;
      else notes += block;
    }
    falling.innerHTML = grid + '<g opacity=".5">' + past + '</g>' + notes +
      '<g class="se-graph-sounding">' + sounding + '</g>';
  }

  function graphPitchY(midi, height) {
    return 27 + (graphHigh - midi) * Math.max(1, height - 43) / Math.max(1, graphHigh - graphLow);
  }

  function resize(width, height) {
    viewWidth = width; viewHeight = height; lastKeys = null;
    hit = height - Math.min(86, Math.max(36, Math.round(height * .17)));
    var whiteCount = (hi - lo + 1) / 12 * 7, unit = width / whiteCount, x = 0;
    locations = new Map();
    var grid = '';
    for (var midi = lo; midi <= hi; midi++) {
      var black = accidentals.includes(((midi % 12) + 12) % 12), w = unit * (black ? .61 : 1);
      locations.set(midi, { x: black ? x - w / 2 : x, width: w, black: black });
      if (!black) {
        grid += rect(x, 0, 1, hit, midi % 12 === 0 ? '#3f4b56' : '#293139');
        x += unit;
      }
    }
    svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    lanes = layer(); falling = layer(); whites = layer(); blacks = layer();
    var backdrop = layer();
    backdrop.innerHTML = grid;
    svg.append(backdrop, lanes, falling, whites, blacks);
    scene.replaceChildren(svg);
  }

  function paintStrip(beat) {
    if (!stripOn) return;
    var view = notation();
    if (!view.layout || !view.source) return;
    var systems = view.layout.systems;
    var writtenBar = model.order[Math.max(0, floorIndex(model.perfStart, beat))];
    if (lastLayout !== view.layout || lastWrittenBar !== writtenBar) {
      lastWrittenBar = writtenBar;
      stripSystem = systems.findLastIndex(function (system) { return system.first <= writtenBar; });
    }
    if (lastLayout !== view.layout || (followStrip && lastSystem !== stripSystem)) {
      buildStrip(view, stripSystem);
    }
    var offset = stripOffsets.get(stripSystem);
    if (offset == null) {
      stripCursor.setAttribute('visibility', 'hidden');
      return;
    }
    var system = systems[stripSystem], printed = writtenBeat(model, beat);
    var columns = system.cols;
    if (columns !== stripColumns) {
      stripColumns = columns;
      stripColumnTimes = columns.map(function (col) { return col.t; });
    }
    // Repeated performance bars point back to the same written columns.
    var colIndex = Math.max(0, floorIndex(stripColumnTimes, printed + EPS));
    var from = columns[colIndex], to = columns[colIndex + 1] || from;
    var fraction = to.t > from.t ? Math.max(0, Math.min(1, (printed - from.t) / (to.t - from.t))) : 0;
    var x = offset + from.x + fraction * (to.x - from.x);
    stripCursor.setAttribute('visibility', 'visible');
    stripCursor.setAttribute('transform', 'translate(' + x + ' 0)');
    if (followStrip) strip.scrollLeft = x * stripScale - strip.clientWidth * .32;
  }

  function buildStrip(view, current) {
    lastLayout = view.layout; lastSystem = current;
    stripOffsets.clear();
    var page = document.createElementNS(ns, 'svg');
    page.setAttribute('aria-hidden', 'true');
    page.classList.add('se-roll-strip-score');
    // Measure actual ink after mounting, including ledger lines, ornaments,
    // dynamics and the lowest staff. System spacing alone can omit that ink.
    page.setAttribute('width', view.layout.width);
    page.setAttribute('height', view.layout.height);
    strip.replaceChildren(page);
    var width = 0, height = 0;
    var padding = Math.ceil(view.layout.S);
    var first = Math.max(0, current - 1);
    for (var index = first; index < Math.min(view.layout.systems.length, first + 12); index++) {
      var system = view.layout.systems[index];
      var group = layer();
      if (view.layout.notation) group.innerHTML = view.layout.notation[system.index];
      else view.source.querySelectorAll('[data-se-system="' + system.index + '"]').forEach(function (node) { group.appendChild(node.cloneNode(true)); });
      group.querySelectorAll('.se-finger-number, .se-violin-finger, .se-measure').forEach(function (node) { node.remove(); });
      page.appendChild(group);
      var ink = group.getBBox();
      var offset = width + padding - ink.x;
      stripOffsets.set(system.index, offset);
      group.setAttribute('transform', 'translate(' + offset + ' ' + (padding - ink.y) + ')');
      width += Math.ceil(ink.width + padding * 2);
      height = Math.max(height, Math.ceil(ink.height + padding * 2));
      // Keep enough following systems mounted to fill a wide strip after fitting.
      if (index >= current + 1 && width * fittedStripScale(height) >= strip.clientWidth * 1.6) break;
    }
    stripCursor = layer();
    stripCursor.classList.add('se-strip-playhead');
    stripCursor.innerHTML = '<path d="M0 0 V' + height + '"/><path d="M-5 0 H5 L0 8 Z"/>';
    page.appendChild(stripCursor);
    page.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    fitStrip(page);
  }

  function fittedStripScale(height) {
    var style = getComputedStyle(strip);
    var verticalPadding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    var available = Math.max(40, panel.clientHeight - tools.offsetHeight);
    // Reserve room for the horizontal scrollbar even when it is always visible.
    var room = Math.max(20, Math.min(320, available * .54) - verticalPadding - 16);
    return Math.min(1, room / Math.max(1, height));
  }

  function fitStrip(page) {
    var bounds = page.viewBox.baseVal;
    stripScale = fittedStripScale(bounds.height);
    page.setAttribute('width', Math.ceil(bounds.width * stripScale));
    page.setAttribute('height', Math.floor(bounds.height * stripScale));
  }

  function paint(beat) {
    if (!open) return;
    paintStrip(beat);
    var width = scene.clientWidth, height = scene.clientHeight;
    if (!width || !height) return;
    if (horizontal) {
      if ((width !== viewWidth || height !== viewHeight) && strip.firstElementChild) fitStrip(strip.firstElementChild);
      if (scene.clientHeight) paintGraph(beat, scene.clientWidth, scene.clientHeight);
      return;
    }
    if (width !== viewWidth || height !== viewHeight) {
      if (strip.firstElementChild) fitStrip(strip.firstElementChild);
      resize(scene.clientWidth, scene.clientHeight);
    }
    var span = player.span(), secondsAhead = 3.5;
    var ahead = Math.max(1, secondsAhead * player.qpm() / 60);
    var scale = hit / ahead, end = Math.min(span.to, beat + ahead);
    var grid = '', notes = '', active = new Map();
    var barIndex = Math.max(0, floorIndex(model.perfStart, beat));
    for (var bi = barIndex; model.perfStart[bi] <= end; bi++) {
      var start = model.perfStart[bi];
      if (start < beat) continue;
      var lineY = hit - (start - beat) * scale;
      grid += rect(0, lineY, width, 1, '#53606b') + '<text x="7" y="' + Math.min(hit - 4, lineY + 15) + '">' +
        barNumber(model, model.order[bi]) + '</text>';
    }
    var index = Math.max(0, floorIndex(player.ends, beat - EPS));
    for (; index < player.notes.length && player.notes[index].start <= end; index++) {
      var note = player.notes[index];
      if (player.mutes[note.staff] || note.start >= span.to || note.start < span.from) continue;
      var stop = Math.min(span.to, note.start + note.dur * (note.fermata ? 1.8 : 1));
      if (stop <= beat) continue;
      var midi = note.midi + transpose, key = locations.get(midi), ink = color(note.staff);
      var y = Math.max(0, hit - (stop - beat) * scale), bottom = Math.min(hit, hit - (note.start - beat) * scale);
      var gutter = Math.min(2, key.width * .12);
      notes += rect(key.x + gutter, y, key.width - gutter * 2, Math.max(1, bottom - y), ink, gutter);
      if (note.start <= beat + EPS && (beat > span.from || player.playing)) active.set(midi, ink);
    }
    var keys = JSON.stringify(Array.from(active));
    if (keys !== lastKeys) {
      lastKeys = keys;
      paintKeyboard(active, height);
    }
    lanes.innerHTML = grid;
    falling.innerHTML = notes;
  }

  function paintKeyboard(active, height) {
    var natural = '', sharp = '', keyHeight = height - hit;
    locations.forEach(function (key, midi) {
      var color = active.get(midi), h = keyHeight * (key.black ? .63 : 1);
      var shape = rect(key.x, hit, key.width, h, color || (key.black ? '#24303b' : '#f3f7fa'), 2, ' stroke="#56616b" stroke-width=".8"');
      if (key.black) sharp += shape;
      else {
        natural += shape;
        if (midi % 12 === 0 && key.width >= 11) natural += '<text class="se-roll-octave" x="' + (key.x + key.width / 2) +
          '" y="' + (height - 7) + '">' + 'C' + (midi / 12 - 1) + '</text>';
      }
    });
    whites.innerHTML = natural;
    blacks.innerHTML = sharp;
  }

  rollButton.addEventListener('click', function () {
    open = !open;
    rollButton.setAttribute('aria-pressed', String(open));
    panel.hidden = !open;
    workspace.classList.toggle('se-roll-open', open);
    onSwitch(open);
  });
  stripButton.addEventListener('click', function () {
    stripOn = !stripOn;
    stripButton.setAttribute('aria-pressed', String(stripOn));
    strip.hidden = !stripOn;
    stripFollow.hidden = !stripOn;
    if (!stripOn) { strip.replaceChildren(); lastLayout = null; }
    paint(currentPerformanceBeat(player));
  });
  function setStripFollow(on) {
    followStrip = on;
    stripFollow.setAttribute('aria-pressed', String(on));
    if (on) paint(currentPerformanceBeat(player));
  }
  stripFollow.addEventListener('click', function () { setStripFollow(!followStrip); });
  strip.addEventListener('wheel', function (event) {
    if (event.deltaX || event.shiftKey) setStripFollow(false);
  }, { passive: true });
  strip.addEventListener('pointerdown', function (event) {
    if (event.pointerType === 'touch' || event.target === strip) setStripFollow(false);
  }, { passive: true });
  strip.addEventListener('keydown', function (event) {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)) setStripFollow(false);
  });
  return { get open() { return open; }, paint: paint };
}

function currentPerformanceBeat(player) {
  return player.playing ? player.beatAt(audio.ctx.currentTime) : player.pos;
}

export { el, installPianoRoll, currentPerformanceBeat };
