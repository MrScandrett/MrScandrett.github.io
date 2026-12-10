/* Drum mic map: a top-down drum kit with the microphones for four common setups.
 * Pick a setup (1, 2, 4 or 9+ mics), then press a mic to read where it goes, which
 * kind of mic to use, and what goes wrong. Markup lives in drums.html (#drMicMap);
 * this file only draws the mic markers and fills the info card. */
(function () {
  'use strict';

  var SVG = 'http://www.w3.org/2000/svg';

  /* x, y: capsule position in the kit drawing (viewBox 0 0 600 440, audience at the top).
   * aim: the source the capsule points at, so the mic body is drawn pointing away from it.
   * boom: [dx, dy] direction of the mic body when it hangs straight above its source.
 * high: hangs above the kit (drawn dashed). */
  var MICS = {
    front: {
      name: 'One mic in front', x: 300, y: 62, aim: [300, 250], high: true,
      where: 'About 1 to 2 metres in front of the kick drum, at about the drummer’s chest height, pointed at the snare.',
      mic: 'Any decent cardioid. A phone voice memo works too.',
      why: 'One mic hears the kit the way a listener in the room does. Moving it is the only mixing you can do, so walk it closer for more punch and farther back for more room.',
      watch: 'The kick usually sounds weak and the cymbals loud. Lower the mic toward the kick, or ask the drummer to play the cymbals softer.'
    },
    kick: {
      name: 'Kick drum', x: 300, y: 150, aim: [300, 230],
      where: 'Just outside the front head, pointing at the beater. Through the port hole and inside the drum gives more “click”; out near the head gives more boom.',
      mic: 'A large-diaphragm dynamic kick mic (big, low-frequency capsule). It has to survive very loud, very low sound.',
      why: 'The kick is the heartbeat of the mix and the overheads hardly hear its low end.',
      watch: 'Air from the port can thump the capsule. Aim slightly off the hole, and listen to the same kick pattern each time you move it.'
    },
    snare: {
      name: 'Snare (top)', x: 207, y: 300, aim: [238, 306],
      where: 'Two to five centimetres above the rim, angled down toward the centre of the head, where the stick lands.',
      mic: 'A cardioid dynamic (the classic SM57 type). It shrugs off stick hits and very loud sound.',
      why: 'The snare is the backbeat. A close mic gives the crack and lets you balance it against the rest of the kit.',
      watch: 'Point the back of the mic (its quiet side) at the hi-hat to cut spill, and keep it clear of the sticks. A drummer will hit a mic that is in the way.'
    },
    snareBottom: {
      name: 'Snare (bottom)', x: 252, y: 330, aim: [238, 306], under: true,
      where: 'Under the snare, aimed up at the wires (the snares).',
      mic: 'A small cardioid dynamic or condenser.',
      why: 'The top mic hears the stick; this one hears the sizzle of the wires.',
      watch: 'It faces the opposite way from the top mic, so when the top head moves down, toward the bottom mic, the two signals cancel. Flip its polarity (Ø) and keep whichever setting sounds fuller in mono.'
    },
    tom1: {
      name: 'Rack tom 1', x: 236, y: 152, aim: [262, 186],
      where: 'A few centimetres above the rim on the audience side, angled toward the centre.',
      mic: 'A cardioid dynamic, or a small clip-on drum mic.',
      why: 'Toms only play in fills, but those fills need to be heard clearly.',
      watch: 'Between fills a tom mic only collects cymbals and snare. Many engineers turn tom mics down (or gate them) when the toms aren’t playing.'
    },
    tom2: {
      name: 'Rack tom 2', x: 364, y: 152, aim: [338, 186],
      where: 'Same as rack tom 1: above the rim, angled toward the centre, out of the drummer’s way.',
      mic: 'A cardioid dynamic or clip-on drum mic.',
      why: 'Each tom gets its own mic so a fill can travel across the stereo picture.',
      watch: 'Check the ride and crash aren’t right behind the mic’s front. Turn it until they sit in its quiet side.'
    },
    floor: {
      name: 'Floor tom', x: 462, y: 268, aim: [420, 300],
      where: 'Above the rim on the outside of the kit, angled toward the centre.',
      mic: 'A cardioid dynamic or clip-on drum mic.',
      why: 'The floor tom is the deepest tom and the end point of most fills.',
      watch: 'It rings for a long time. If the mic makes it boom too much, move the mic farther toward the rim, or tune the drum.'
    },
    hat: {
      name: 'Hi-hat', x: 120, y: 276, aim: [148, 262], high: true,
      where: 'Ten to fifteen centimetres above the top cymbal, pointing down at the area between the bell and the edge, aimed away from the snare.',
      mic: 'A small-diaphragm condenser (pencil mic). It catches the fast, bright detail.',
      why: 'The overheads hear the hat, but often not clearly enough for busy patterns.',
      watch: 'Don’t point it at the edge: every time the hat closes it puffs air. Use the mic’s pad switch if it distorts.'
    },
    ohLeft: {
      name: 'Overhead (left)', x: 140, y: 206, aim: [238, 306], high: true, pair: 'ohRight',
      where: 'About 60 to 90 cm above the cymbals, over the hi-hat and crash side.',
      mic: 'One of a matched pair of small-diaphragm condensers (they need 48 V phantom power).',
      why: 'The overheads are the kit. Get these sounding good first, then use the close mics to add punch.',
      watch: 'Measure from the centre of the snare to each overhead with a mic cable. Make both lengths match, or the snare arrives at the two mics at different times and sounds thin.'
    },
    ohRight: {
      name: 'Overhead (right)', x: 366, y: 250, aim: [238, 306], high: true, pair: 'ohLeft',
      where: 'About 60 to 90 cm above the cymbals, over the toms on the ride side, the same distance from the snare as the left one.',
      mic: 'The other mic of the matched small-diaphragm condenser pair.',
      why: 'Two overheads, panned left and right, give the kit its width.',
      watch: 'Same distance from the snare as the left overhead. Then sum to mono and listen: the snare should stay solid, not hollow.'
    },
    gjTop: {
      name: 'Overhead 1 (over the snare)', x: 238, y: 306, boom: [-0.55, -0.83], high: true, pair: 'gjSide',
      where: 'About 1 metre straight above the snare, pointing down at it, so it hears the snare, toms and hi-hat evenly.',
      mic: 'A condenser: large- or small-diaphragm.',
      why: 'This is the Glyn Johns method, named after the engineer who recorded the Who, Led Zeppelin and the Rolling Stones. Two overheads plus kick and snare make a full, natural kit.',
      watch: 'Measure from the snare centre to both overheads with a mic cable. The two lengths must match.'
    },
    gjSide: {
      name: 'Overhead 2 (beside the floor tom)', x: 492, y: 318, aim: [238, 306], high: true, pair: 'gjTop',
      where: 'Just above the floor tom rim on the drummer’s right, pointing across the kit toward the snare and hi-hat.',
      mic: 'The same kind of condenser as Overhead 1.',
      why: 'It hears the kit from the side, so with Overhead 1 it makes a wide stereo picture.',
      watch: 'Keep it the same distance from the snare as Overhead 1, and keep it low enough that it doesn’t just hear the ride.'
    },
    room: {
      name: 'Room mic', x: 300, y: 36, aim: [300, 250], high: true,
      where: 'Two to four metres in front of the kit, in the room. Try a few spots by walking around and listening.',
      mic: 'A condenser (it is far away, so it needs to be sensitive).',
      why: 'It records the room’s sound: the size and the echo that make a kit feel real.',
      watch: 'In a small, boxy room it can sound worse, not better. Leave it out, or keep it low in the mix.'
    }
  };

  var SETUPS = {
    one: { label: '1 mic', mics: ['front'], lines: [],
      note: 'The simplest kit recording. Good for practice, demos and hearing how the drums balance on their own.' },
    two: { label: '2 mics', mics: ['kick', 'gjTop'], lines: [],
      note: 'One overhead hears the whole kit, the kick mic adds the low end it misses. A great start for a school band.' },
    four: { label: '4 mics (Glyn Johns)', mics: ['kick', 'snare', 'gjTop', 'gjSide'], lines: [],
      note: 'A classic studio method: one overhead straight above the snare, one beside the floor tom. Measure from the snare to each with a mic cable and make the two lengths match (the drawing is flat, so the height doesn’t show).' },
    full: { label: 'Close-mic’d kit', mics: ['kick', 'snare', 'snareBottom', 'tom1', 'tom2', 'floor', 'hat', 'ohLeft', 'ohRight', 'room'], lines: [['ohLeft', 'ohRight']],
      note: 'One mic for every drum, plus overheads and a room mic: what most live concerts and big studio sessions use. Ten channels on the mixer. The dashed lines show the overheads the same distance from the snare.' }
  };
  var ORDER = ['one', 'two', 'four', 'full'];
  var SNARE = [238, 306];

  function el(tag, attrs, parent) {
    var node = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(node);
    return node;
  }
  function html(tag, cls, text, parent) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    if (parent) parent.appendChild(node);
    return node;
  }

  function init() {
    var root = document.getElementById('drMicMap');
    if (!root) return;
    var svg = root.querySelector('svg'), layer = svg && svg.querySelector('[data-mic-layer]');
    var picker = root.querySelector('[data-mic-setups]'), list = root.querySelector('[data-mic-list]');
    var card = root.querySelector('[data-mic-card]'), note = root.querySelector('[data-mic-note]');
    if (!layer || !picker || !list || !card) return;

    var setup = 'four', current = null;

    ORDER.forEach(function (id) {
      var b = html('button', 'dr-mic-setup', SETUPS[id].label, picker);
      b.type = 'button'; b.dataset.setup = id;
      b.addEventListener('click', function () { setSetup(id); });
    });

    function draw() {
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      var s = SETUPS[setup];
      s.lines.forEach(function (pair) {
        pair.forEach(function (id) {
          var m = MICS[id];
          el('line', { x1: SNARE[0], y1: SNARE[1], x2: m.x, y2: m.y, class: 'dr-mic-measure' }, layer);
        });
      });
      s.mics.forEach(function (id, i) {
        var m = MICS[id];
        var dx = m.boom ? m.boom[0] : m.x - m.aim[0], dy = m.boom ? m.boom[1] : m.y - m.aim[1], len = Math.hypot(dx, dy) || 1;
        var ux = dx / len, uy = dy / len;
        var g = el('g', { class: 'dr-mic' + (m.high ? ' is-high' : '') + (m.under ? ' is-under' : '') + (id === current ? ' is-on' : ''), 'data-mic': id }, layer);
        el('line', { x1: m.x + ux * 9, y1: m.y + uy * 9, x2: m.x + ux * 34, y2: m.y + uy * 34, class: 'dr-mic-body' }, g);
        el('circle', { cx: m.x, cy: m.y, r: 12, class: 'dr-mic-head' }, g);
        var t = el('text', { x: m.x, y: m.y + 4.5, 'text-anchor': 'middle', class: 'dr-mic-num' }, g);
        t.textContent = String(i + 1);
        g.addEventListener('click', function () { select(id); });
      });
    }

    function buildList() {
      list.innerHTML = '';
      SETUPS[setup].mics.forEach(function (id, i) {
        var b = html('button', 'dr-mic-item', null, list);
        b.type = 'button'; b.dataset.mic = id;
        html('span', 'dr-mic-item-num', String(i + 1), b).setAttribute('aria-hidden', 'true');
        html('span', null, MICS[id].name, b);
        b.addEventListener('click', function () { select(id); });
      });
    }

    function select(id) {
      current = id;
      var m = MICS[id];
      card.innerHTML = '';
      html('h4', null, m.name, card);
      [['Where', m.where], ['Which mic', m.mic], ['Why', m.why], ['Watch out', m.watch]].forEach(function (row) {
        var p = html('p', null, null, card);
        html('strong', null, row[0] + ': ', p);
        p.appendChild(document.createTextNode(row[1]));
      });
      Array.prototype.forEach.call(list.querySelectorAll('.dr-mic-item'), function (b) {
        b.setAttribute('aria-pressed', b.dataset.mic === id ? 'true' : 'false');
      });
      Array.prototype.forEach.call(layer.querySelectorAll('.dr-mic'), function (g) {
        g.classList.toggle('is-on', g.getAttribute('data-mic') === id);
      });
    }

    function setSetup(id) {
      setup = id;
      Array.prototype.forEach.call(picker.querySelectorAll('.dr-mic-setup'), function (b) {
        b.setAttribute('aria-pressed', b.dataset.setup === id ? 'true' : 'false');
      });
      if (note) note.textContent = SETUPS[id].note;
      svg.setAttribute('aria-label', 'Top view of a drum kit with ' + SETUPS[id].mics.length + ' microphone' + (SETUPS[id].mics.length === 1 ? '' : 's') + ': ' + SETUPS[id].mics.map(function (m) { return MICS[m].name; }).join(', ') + '.');
      buildList();
      current = SETUPS[id].mics[0];
      draw();
      select(current);
    }

    setSetup(setup);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
