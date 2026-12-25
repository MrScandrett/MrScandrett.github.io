/* instrument-jam.js: the playable sandbox that opens each instrument lesson.
 *
 *   <div data-jam="guitar"></div>     first thing inside <main>: guitar, ukulele, violin, saxophone, kalimba or drums
 *
 * A drawn instrument you play the way the real one is played: hold a chord and strum, bow and slide along a string with
 * no frets, finger a saxophone and blow, or tap a drum near its edge. The computer keys (A to L) play it too.
 * Add a drum beat, record four bars and they loop while you play more on top.
 * What each instrument plays is in jam-kits.js, the picture and its movement in jam-scenes.js, the room and the small
 * noises of playing in jam-sound.js; the voices come from instrument-voices.js and drum-engine.js.
 * Nothing is recorded as audio: a loop is a list of notes, kept only until the page closes.
 * Tests: tests/instrument-jam.test.mjs, tests/browser/instrument-jam.test.mjs
 */
(function () {
  'use strict';
  var host = document.querySelector('[data-jam]'), J = window.JamKits, A = window.AudioKit, S = window.JamSound, Scenes = window.JamScenes;
  var id = host && host.getAttribute('data-jam'), kit = J && J.KITS[id];
  if (!kit || !A || !S || !Scenes) return;

  var STORE = 'classroomos:jam:v1', RING = 3.5, LOOP = 16;   // seconds a plucked note may ring; loop length in beats
  var drums = kit.surface === 'pads';
  var bank = drums ? null : window.InstrumentVoices.bank(kit.sounds, function () { return S.input(room); });
  var here = (document.currentScript || {}).src || '';

  function read() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; } }
  function remember() { try { var all = read(); all[id] = { sound: sound, room: room }; localStorage.setItem(STORE, JSON.stringify(all)); } catch (e) { /* ignore */ } }
  function el(tag, cls, text, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  function button(cls, text, parent, action) {
    var b = el('button', cls, text, parent);
    b.type = 'button';
    if (action) b.addEventListener('click', action);
    return b;
  }
  var pointerLast = false;
  function select(label, options, value, parent, change) {
    var l = el('label', 'jam-field', label + ' ', parent), s = el('select', null, null, l);
    options.forEach(function (o) { s.add(new Option(o[1], o[0])); });
    s.value = value;
    // A mouse or touch choice hands the letter keys straight back to the instrument.
    s.addEventListener('change', function () { change(s.value); if (pointerLast) s.blur(); });
    return s;
  }
  function cap(key, parent) { if (key) el('kbd', 'jam-cap', key.toUpperCase(), parent).setAttribute('aria-hidden', 'true'); }

  /* ------------------------------------------------------------------ state */
  var saved = (read()[id] || {}).sound, room = (read()[id] || {}).room;
  if (!S.ROOMS.some(function (r) { return r.id === room; })) room = kit.room;
  var sound = kit.sounds.some(function (s) { return s.id === saved; }) ? saved : kit.sounds[0].id;
  var key = kit.key, scale = kit.scale || (kit.solo && kit.solo.scale), solo = false, octave = 0;
  var cells = new Map(), byKey = {};     // button → cell; computer key → cell
  var held = new Map(), lanes = {};      // finger or key → { cell, note }; string → its sounding note
  var view = J.setup(kit, sound), geo = null, drawn = 0, pressure = .7, grip = null;   // grip: the chord being held
  function current() { return kit.sounds.filter(function (s) { return s.id === sound; })[0]; }

  /* ------------------------------------------------------------------ sounding a note (and writing it into a take) */
  function write(event) {
    if (!recording) return event;
    var beat = (A.now() + (event.wait || 0) - origin) / beatSeconds();
    if (beat < -.25 || beat >= LOOP) return event;
    event.beat = Math.max(0, beat);
    event.stamp = drawn;
    take.push(event);
    return event;
  }
  function play(midi, velocity, lane, wait, color) {
    if (lane != null) endNote(lanes[lane]);
    var sustain = !!current().sustain;
    var voice = bank.start(sound, midi, velocity, sustain ? null : RING, wait ? A.now() + wait : undefined, color);
    warm();
    var note = { voice: voice, midi: midi, at: A.now() + (wait || 0), sustain: sustain,
      event: write({ sound: sound, midi: midi, velocity: velocity, beats: sustain ? null : RING / beatSeconds(), glides: [], wait: wait }) };
    if (sustain && current().express) { note.air = S.air(current().express); if (note.air) note.air.set(velocity); }
    if (lane != null) lanes[lane] = note;
    return note;
  }
  function endNote(note) {
    if (!note || note.over) return;
    note.over = true;
    if (note.voice) note.voice.release();
    if (note.air) note.air.stop();
    note.event.beats = Math.min(note.event.beats || Infinity, Math.max(.05, (A.now() - note.at) / beatSeconds()));
  }
  function slideTo(note, midi) {
    if (note.voice) note.voice.glide(midi);
    note.midi = midi;
    if (note.event.glides.length < 600) note.event.glides.push([(A.now() - note.at) / beatSeconds(), midi]);
  }
  // Each drum comes from where it stands. A hat and its pedal share a place, so closing it still chokes the ring.
  var places = {};
  function place(x) {
    var c = A.context(), at = Math.round((x == null ? 50 : x) / 50 * 3 - 3) / 5;
    if (!c || !c.createStereoPanner) return S.input(room);
    if (!places[at]) { places[at] = c.createStereoPanner(); places[at].pan.value = at; places[at].connect(S.input(room)); }
    return places[at];
  }
  function drumHit(pad, velocity, when, kitId, level) {
    var map = window.DrumEngine.kits[kitId].map, sample = pad.sample || map[pad.drum], bus = A.drums(place(pad.x));
    // No two hits on a real drum are quite alike.
    if (bus) bus.hit(pad.drum, when, velocity * (level || 1), sample ? { sample: sample, tune: (pad.tune || 0) + (Math.random() - .5) * .3, level: kitId === 'electronic' ? 1.5 : 1 } : undefined);
  }
  function warm() {
    var midis = [];
    cells.forEach(function (c) { if (c.midi) midis.push(c.midi); (c.notes || []).forEach(function (n) { if (n) midis.push(n); }); });
    if (bank) bank.prepare(sound, midis).catch(function () { /* the built-in voice still plays */ });
  }

  function light(cell, on) { cell.el.classList.toggle('is-down', on); }
  function blink(cell) { light(cell, true); clearTimeout(cell.timer); cell.timer = setTimeout(function () { light(cell, false); }, 160); }
  /** Keeps the picture in step with sound that is scheduled for later, unless the board has been redrawn since. */
  function later(when, show) {
    var stamp = drawn;
    setTimeout(function () { if (stamp === drawn) show(); }, Math.max(0, (when - A.now()) * 1000));
  }
  function drumShow(cell, velocity, dx, dy) { scene.drum(cell.el, velocity, dx, dy); }

  function down(finger, cell, velocity, at) {
    up(finger);
    if (drums) {
      A.context();
      var pad = cell;
      if (cell.look === 'snare' && at && at.far > .86) pad = { drum: 'rim', x: cell.x };   // the stick lands on the metal hoop
      drumHit(pad, velocity, undefined, sound);
      write({ drum: pad.drum, x: pad.x, sample: pad.sample, tune: pad.tune, velocity: velocity, sound: sound, cell: cell });
      drumShow(cell, velocity, at && at.dx, at && at.dy);
      blink(cell);
      return;
    }
    if (kit.mono) held.forEach(function (_, other) { up(other); });
    var note = play(cell.midi, velocity, cell.lane);
    held.set(finger, { cell: cell, note: note, semis: cell.semis });
    light(cell, true);
    if (surface === 'neck') {
      if (note.sustain) scene.hold(cell.lane, cell.semis, velocity); else { scene.pluck(cell.lane, velocity, cell.semis); if (!kit.bowed) S.touch('pick', velocity); }
      if (!note.sustain) note.event.show = function () { scene.pluck(cell.lane, velocity, cell.semis); };
    } else if (surface === 'horn') { S.touch('key', .7); showFingers(cell); }
    else if (surface === 'tines') {
      scene.tine(cell.el, true);
      note.event.show = function () { scene.tine(cell.el, true); setTimeout(function () { scene.tine(cell.el, false); }, 90); };
      if (current().buzz) S.touch('buzz', velocity, A.midiToHz(cell.midi));
    }
  }
  function up(finger) {
    var h = held.get(finger);
    if (!h) return;
    held.delete(finger);
    if (h.note.sustain) endNote(h.note);
    light(h.cell, false);
    if (surface === 'neck' && h.note.sustain) scene.release(h.cell.lane);
    if (surface === 'tines') scene.tine(h.cell.el, false);
    if (surface === 'horn' && !held.size) { scene.press([], 0); readout.textContent = ''; }
  }
  function moveTo(finger, cell) {
    var h = held.get(finger);
    if (!h || h.cell === cell) return;
    // Blown notes slur without a new attack, as long as the jump is one a player could slur.
    if (surface === 'horn' && Math.abs(cell.midi - h.note.midi) <= 7) {
      light(h.cell, false); light(cell, true);
      slideTo(h.note, cell.midi);
      h.cell = cell;
      S.touch('key', .5); showFingers(cell);
    } else down(finger, cell, surface === 'tines' ? .75 : pressure);
  }

  /* ------------------------------------------------------------------ a finger on a fingerboard */
  function slideAlong(finger, e) {
    var h = held.get(finger), b = board.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    var lane = h.cell.lane, open = view.tuning[lane], semis, bend = 0;
    if (kit.bowed) {
      var over = geo.lane(x, y);
      if (Math.abs(over - lane) > .62) {             // leaning the bow onto another string
        var next = cellAt(document.elementFromPoint(e.clientX, e.clientY));
        if (next && next.lane !== lane) { down(finger, next, pressure); held.get(finger).from = null; }
        return;
      }
      if (h.from == null) h.from = h.semis ? geo.semis(x) - h.semis : 0;
      semis = Math.max(0, Math.min(frets + .5, geo.semis(x) - h.from));
      var near = nearest(lane, semis), off = near ? semis - near.semis : 1;
      if (Math.abs(off) < .4) semis = near.semis + off * .7;   // a gentle pull toward the note, loose enough for vibrato
    } else {
      semis = x <= geo.nut ? 0 : Math.min(frets, Math.ceil(geo.semis(x)));
      if (h.y == null) h.y = y;
      bend = y - h.y;
      var push = semis ? Math.max(0, Math.abs(bend) / geo.gap(x) - .12) * 2.2 : 0;   // pushing a string sideways only ever raises it
      h.bend = Math.min(kit.solo.bend, push);
    }
    var midi = open + semis + (h.bend || 0);
    if (Math.abs(midi - h.note.midi) < .015) return;
    slideTo(h.note, midi);
    if (!kit.bowed && semis !== h.semis && semis && h.semis && /steel|twelve/.test(view.art)) S.touch('squeak', .35);
    h.semis = semis;
    scene.move(lane, semis, Math.max(-.09, Math.min(.09, bend)) * board.clientHeight);
    var cell = nearest(lane, semis);
    if (cell && cell !== h.cell) { light(h.cell, false); light(cell, true); h.cell = cell; }
  }
  function nearest(lane, semis) {
    var best = null;
    cells.forEach(function (c) { if (c.lane === lane && (!best || Math.abs(c.semis - semis) < Math.abs(best.semis - semis))) best = c; });
    return best;
  }

  /* ------------------------------------------------------------------ breath and bow weight */
  function setPressure(p) {
    pressure = Math.max(.15, Math.min(1, p));
    if (weight) weight.value = Math.round(pressure * 100);
    held.forEach(function (h) {
      if (!h.note.sustain) return;
      if (h.note.voice) h.note.voice.express(pressure);
      if (h.note.air) h.note.air.set(pressure);
      if (surface === 'neck') scene.hold(h.cell.lane, h.semis, pressure); else showFingers(h.cell);
    });
  }
  var SPELL = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  function showFingers(cell) {
    var written = cell.midi + (view.transpose || 0), ids = J.fingering(view.art, written), text = 'You hear ' + cell.name + '.';
    if (ids && view.art === 'trumpet') text += ' Valves: ' + (ids.length ? ids.join(' and ') : 'none, just the lips') + '.';
    else if (ids) text += (view.art === 'alto' ? ' An ' : ' A ') + view.art + ' player reads and fingers ' + SPELL[written % 12] + '.';
    readout.textContent = text;
    scene.press(ids, pressure);
  }
  function quiet() {
    Array.from(held.keys()).forEach(up);
    Object.keys(lanes).forEach(function (k) { endNote(lanes[k]); });
    lanes = {};
    scene.damp();
  }

  /* ------------------------------------------------------------------ page furniture */
  var jam = el('section', 'jam jam-' + kit.surface);
  jam.id = 'sandbox';
  jam.setAttribute('aria-label', kit.title);
  ['data-memory-ignore', 'data-no-glossary'].forEach(function (a) { jam.setAttribute(a, ''); });
  jam.setAttribute('data-present', 'off');   // it has its own full-screen button
  var head = el('div', 'jam-head', null, jam), words = el('div', null, null, head);
  el('p', 'jam-title', kit.title, words);
  var how = el('p', 'jam-how', null, words);
  var fullBtn = button('jam-btn', 'Full screen', head, toggleFull);
  var settings = el('div', 'jam-bar', null, jam);
  var board = el('div', 'jam-board', null, jam);
  board.setAttribute('data-night-keep', '');
  board.setAttribute('data-skin-keep', '');
  var scene = Scenes.create(board), surface = kit.surface, frets = kit.frets || 0;
  var strings = null, readout = el('p', 'jam-readout'), hole = null, weight = null;
  readout.setAttribute('aria-hidden', 'true');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', kit.title);

  var scaleSelect = null;
  if (kit.solo) {
    var modes = el('div', 'jam-seg', null, settings);
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'What to play');
    [['Chords', false], ['Single notes', true]].forEach(function (m) {
      var b = button('jam-btn', m[0], modes, function () {
        solo = m[1];
        Array.from(modes.children).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        draw();
      });
      b.setAttribute('aria-pressed', String(m[1] === solo));
    });
  }
  if (kit.keys) select('Key', kit.keys.map(function (k) { return [k, k]; }), key, settings, function (v) { key = v; draw(); });
  if (kit.scales || kit.solo) {
    var list = kit.scales || ['pentatonic', 'minor pentatonic', 'blues', 'major'];
    scaleSelect = select('Scale', list.map(function (s) { return [s, J.SCALES[s].name]; }), scale, settings, function (v) { scale = v; draw(); });
  }
  var octaves = null;
  if (kit.surface === 'horn' || kit.solo) {
    octaves = el('div', 'jam-seg', null, settings);
    button('jam-btn', '− Octave', octaves, function () { shift(-1); }).title = 'Shortcut: Z';
    button('jam-btn', '+ Octave', octaves, function () { shift(1); }).title = 'Shortcut: X';
  }
  if (kit.pressure) {
    var push = el('label', 'jam-field', kit.pressure + ' ', settings);
    weight = el('input', null, null, push);
    weight.type = 'range'; weight.min = 15; weight.max = 100; weight.value = 70;
    weight.addEventListener('input', function () { setPressure(weight.value / 100); });
  }
  function shift(by) {
    if (!octaves || octaves.hidden) return;
    octave = Math.max(-1, Math.min(1, octave + by));
    draw();
  }

  /* ------------------------------------------------------------------ the playing surface */
  function add(cell, cls, parent, label) {
    cell.el = button('jam-cell ' + cls, null, parent);
    cell.el.setAttribute('aria-label', label);
    if (cell.key) { byKey[cell.key] = cell; cell.el.setAttribute('aria-keyshortcuts', cell.key.toUpperCase()); }
    cells.set(cell.el, cell);
    return cell.el;
  }
  var draws = {
    strum: function () {
      board.style.setProperty('--jam-cols', J.CHORDS.length);
      var old = grip && grip.numeral;
      J.chordsIn(key, view).forEach(function (chord) {
        chord.strum = true;
        var b = add(chord, 'jam-chord', board, chord.name + ' chord');
        el('strong', null, chord.name, b);
        el('small', null, chord.numeral, b);
        cap(chord.key, b);
        if (!grip || chord.numeral === old) grip = chord;
      });
      strings = el('div', 'jam-strings', null, board);
      strings.setAttribute('aria-hidden', 'true');
    },
    neck: function () {
      var range = view.range && kit.bowed ? view.range : [Math.min.apply(null, view.tuning), Math.max.apply(null, view.tuning) + frets];
      var row = keyRow(view.low || kit.solo.low, range).map(function (n) { return n.midi; });
      view.tuning.forEach(function (open, string) {
        var notes = J.scaleNotes(key, scale, open, 40).filter(function (n) { return n.midi <= open + frets; });
        var at = notes.map(function (n) { var s = n.midi - open; return !s ? geo.nut * .45 : kit.bowed ? geo.x(s) : (geo.x(s - 1) + geo.x(s)) / 2; });
        notes.forEach(function (n, i) {
          // Where two strings share a pitch, the computer key lights the higher string.
          var letter = J.ROW[row.indexOf(n.midi)], old = letter && byKey[letter];
          if (old) { old.el.querySelector('kbd').remove(); old.el.removeAttribute('aria-keyshortcuts'); old.el.tabIndex = -1; }
          var left = i ? (at[i - 1] + at[i]) / 2 : 0, right = i < at.length - 1 ? (at[i] + at[i + 1]) / 2 : Math.min(1, at[i] * 2 - left), gap = geo.gap(at[i]);
          var b = add({ midi: n.midi, name: n.name, semis: n.midi - open, key: letter, lane: string }, 'jam-finger' + (n.tonic ? ' is-tonic' : ''), board, n.name + ' on the ' + view.strings[string] + ' string');
          b.tabIndex = letter ? 0 : -1;       // Tab walks the scale; every other spot is a repeat of one of its notes
          b.style.left = left * 100 + '%'; b.style.width = (right - left) * 100 + '%';
          b.style.top = (geo.y(string, at[i]) - gap / 2) * 100 + '%'; b.style.height = gap * 100 + '%';
          b.style.setProperty('--jam-at-x', (at[i] - left) / (right - left) * 100 + '%');
          // How far the nearest note on this string is: a dot no wider than that never covers its neighbour's name.
          b.style.setProperty('--jam-room', Math.min(i ? at[i] - at[i - 1] : 1, i < at.length - 1 ? at[i + 1] - at[i] : 1) * 100 + 'cqi');
          el('strong', null, n.name, b);
          cap(letter, b);
        });
      });
    },
    horn: function () {
      var notes = keyRow(view.low, view.range);
      board.style.setProperty('--jam-cols', notes.length);
      strings = el('div', 'jam-horn', null, board);
      strings.setAttribute('aria-hidden', 'true');
      board.append(readout);
      readout.textContent = '';
      notes.forEach(function (n, i) {
        var b = add({ midi: n.midi, name: n.name, key: J.ROW[i], lane: 'solo' }, 'jam-strip-note' + (n.tonic ? ' is-tonic' : ''), board, n.name + (Math.floor(n.midi / 12) - 1));
        cap(J.ROW[i], b);
        el('strong', null, n.name, b);
      });
    },
    tines: function () {
      board.style.setProperty('--jam-cols', 17);
      J.tines(view.sorted).forEach(function (t) {
        var b = add({ midi: t.midi, name: t.name, key: t.key }, 'jam-tine' + (t.rank > 10 ? ' is-outer' : ''), board, t.name + (Math.floor(t.midi / 12) - 1));
        b.style.setProperty('--jam-len', (view.hole ? 80 : 92) - t.rank * 2.5 + '%');
        cap(t.key, b);
        el('strong', null, t.name, b);
      });
      hole = null;
      if (view.hole) {
        hole = button('jam-hole', null, board);
        el('strong', null, 'Hold: wah', hole);
        cap('z', hole);
        hole.setAttribute('aria-label', 'Cover the sound hole');
        hole.addEventListener('pointerdown', function (e) { cover(true); try { hole.setPointerCapture(e.pointerId); } catch (err) { /* synthetic */ } });
        ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(function (type) { hole.addEventListener(type, function () { cover(false); }); });
        hole.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cover(true); } });
        hole.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cover(false); } });
      }
    },
    pads: function () {
      var art = strings = el('div', 'jam-kit', null, board);
      view.pads.forEach(function (p) {
        var b = add(Object.assign({ drum: p.id }, p), 'jam-drum is-' + p.look, art, p.name);
        b.style.left = p.x + '%'; b.style.top = p.y + '%'; b.style.width = p.size + '%'; b.style.aspectRatio = 1 / p.ratio;
        el('strong', null, p.name, b);
        cap(p.key, b);
      });
      if (!view.extras.length) return;
      var extras = el('div', 'jam-extras', null, board);
      view.extras.forEach(function (p) {
        var b = add(Object.assign({ drum: p.id }, p), 'jam-extra', extras, p.name);
        el('strong', null, p.name, b);
        cap(p.key, b);
      });
    }
  };
  function cover(on) {
    if (on && !A.peek()) S.input(room);
    S.wah(on); scene.cover(on);
    if (hole) hole.classList.toggle('is-down', on);
  }
  /** Nine notes for the letter keys: from the key note, moved by the octave buttons, and never off the instrument. */
  function keyRow(low, range) { return J.rowIn(key, scale, J.scaleNotes(key, scale, low, 1, true)[0].midi + 12 * octave, range, J.ROW.length); }
  var HELP = {
    strum: 'Computer keys: A to K strum down, Q to I strum back up, and L stops the strings.',
    horn: 'Computer keys: A to L play the notes. Z and X change the octave.',
    neck: 'Computer keys: A to L play up the scale.',
    tines: 'Computer keys: A to L, then W to O, climb the scale.',
    pads: 'Computer keys: A is the kick, S the snare, D the hi-hat. The other letters are on the drums.'
  };
  var PADS_HELP = { electronic: 'Computer keys: the letter on each pad plays it.', percussion: 'Computer keys: the letter on each drum plays it.' };
  var narrow = false;
  function draw() {
    quiet();
    cover(false);
    drawn++;
    view = J.setup(kit, sound);
    cells.clear(); byKey = {}; strings = null; hole = null;
    board.textContent = '';
    board.append(scene.canvas);
    surface = solo ? 'neck' : kit.surface;
    narrow = board.clientWidth > 0 && board.clientWidth < 560;
    frets = kit.bowed ? kit.frets : kit.solo ? (narrow ? 7 : kit.solo.frets) : 0;
    geo = view.tuning ? Scenes.neck(surface === 'strum' ? 'strum' : kit.bowed ? 'bow' : 'solo', view.tuning.length, narrow) : null;
    jam.className = jam.className.replace(/jam-(strum|horn|neck|tines|pads)\b/, 'jam-' + surface);
    how.textContent = solo ? kit.solo.how : view.how;
    keysHelp.textContent = (PADS_HELP[sound] || HELP[surface]) + (surface === 'neck' && !kit.bowed ? ' Z and X change the octave.' : '') + (view.hole ? ' Hold Z to cover the sound hole.' : '') +
      (surface === 'strum' ? ' Tap the wood to knock on it, or touch the bridge to stop the strings.' : '') + (kit.note ? ' ' + kit.note : '');
    if (kit.solo) scaleSelect.parentNode.hidden = !solo;
    if (octaves) {
      octaves.hidden = surface !== 'horn' && !solo;
      octaves.children[0].disabled = octave === -1;
      octaves.children[1].disabled = octave === 1;
    }
    if (weight) weight.parentNode.hidden = !current().sustain;
    draws[surface]();
    scene.set({
      surface: surface, art: view.art, geo: geo, lanes: view.tuning ? view.tuning.length : 0, narrow: narrow, frets: frets, area: strings, hole: hole,
      bowed: kit.bowed, bow: !!current().sustain, short: !!current().hold,
      gauges: (view.tuning || []).map(function (m, i) { return kit.bowed ? 5.2 - i : kit.reentrant ? 3.2 : Math.max(1.8, 5.4 - i * .72); }),
      cells: surface === 'tines' ? Array.from(cells.keys()) : Array.from(cells.values())
    });
    if (surface === 'strum') takeChord(grip, true); else grip = null;
    if (A.peek()) warm();
  }
  if (window.ResizeObserver) new ResizeObserver(function () { if (board.clientWidth && (board.clientWidth < 560) !== narrow && !held.size) draw(); }).observe(board);

  /* ------------------------------------------------------------------ strumming: each string the finger crosses sounds */
  /** The fretting hand takes a chord and keeps it until it takes another. */
  function takeChord(chord, silent) {
    var changed = grip !== chord;
    grip = chord;
    cells.forEach(function (c) { c.el.setAttribute('aria-pressed', String(c === chord)); });
    scene.grip(chord.notes.map(function (m, i) { return m == null ? null : m - view.tuning[i]; }));
    if (changed && !silent && /steel|twelve/.test(view.art)) S.touch('squeak', .6);   // fingertips slide on wound strings
  }
  function pluck(string, velocity, wait, color) {
    var midi = grip.notes[string];
    if (midi == null) return;
    var note = play(midi, velocity, string, wait, color), fret = midi - view.tuning[string];
    note.event.show = function () { scene.pluck(string, velocity, fret); };
    if (wait) later(A.now() + wait, note.event.show); else note.event.show();
  }
  function strum(chord, upward) {
    takeChord(chord);
    var n = view.tuning.length, order = view.tuning.map(function (_, i) { return i; }).filter(function (i) { return chord.notes[i] != null; });
    if (upward) order.reverse();
    S.touch('pick', .8);
    order.forEach(function (string, i) { pluck(string, (upward ? .6 : .75) + Math.random() * .06, i * .022); });
    var a = geo.y(-.7, .78), b = geo.y(n - .3, .78);
    scene.pick(.78, upward ? b : a, upward ? a : b, order.length * .022);
    blink(chord);
  }
  var swipes = new Map();
  function spot(e) {
    var r = strings.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    var along = (x - geo.nut) / geo.length;
    return { x: x, y: y, lane: geo.lane(x, y), bridge: along > .97, color: Math.max(0, Math.min(1, (along - .55) / .42)) };
  }
  /** Every string the finger crosses sounds, harder for a quicker swipe. */
  function swipe(e, from) {
    var to = spot(e), n = view.tuning.length, ms = Math.max(4, Math.min(120, e.timeStamp - from.time)), step = to.lane > from.lane ? 1 : -1, crossed = [];
    for (var i = step > 0 ? Math.floor(from.lane) + 1 : Math.ceil(from.lane) - 1; step > 0 ? i <= to.lane : i >= to.lane; i += step) if (i >= 0 && i < n) crossed.push(i);
    var loud = Math.min(1, .42 + .6 * Math.min(1, Math.abs(to.lane - from.lane) / ms / .07)), gap = Math.min(.014, ms / 1000 / Math.max(1, crossed.length));
    crossed.forEach(function (string, k) { pluck(string, loud, k * gap, to.color); });
    if (crossed.length) S.touch('pick', loud);
    scene.pick(to.x, to.y);
    return { lane: to.lane, time: e.timeStamp, moved: from.moved || crossed.length > 0 || Math.abs(to.y - from.y0) > .05, y0: from.y0 };
  }

  /* ------------------------------------------------------------------ fingers, focus and computer keys */
  function cellAt(target) { var b = target && target.closest && target.closest('.jam-cell'); return b && cells.get(b); }
  function aim(cell, e) {
    var r = cell.el.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
    return { dx: dx, dy: dy, far: Math.hypot(dx, dy) * 2 };
  }
  function force(cell, at) {
    if (drums) return Math.max(.35, 1 - at.far * .6);
    if (surface === 'tines') return Math.max(.4, Math.min(1, .6 + at.dy * .8));
    if (surface === 'horn') setPressure(.65 + at.dy * .75);
    return current().sustain ? pressure : .8;
  }
  board.addEventListener('pointerdown', function (e) {
    if (e.button > 0 || (hole && hole.contains(e.target))) return;
    var cell = cellAt(e.target), onStrings = surface === 'strum' && strings.contains(e.target);
    if (!cell && surface === 'neck') {              // past the last note: the nearest string, where the bow is
      var b = board.getBoundingClientRect(), x = (e.clientX - b.left) / b.width;
      cell = nearest(Math.max(0, Math.min(view.tuning.length - 1, Math.round(geo.lane(x, (e.clientY - b.top) / b.height)))), kit.bowed ? 0 : frets);
    }
    if (!cell && !onStrings) return;
    if (onStrings) {
      e.preventDefault();
      var at = spot(e), string = Math.round(at.lane), n = view.tuning.length;
      A.context();
      if (at.bridge) { quiet(); return; }
      var hit = string >= 0 && string < n && Math.abs(at.lane - string) < .5;
      if (hit) { pluck(string, .72, 0, at.color); S.touch('pick', .7); scene.pick(at.x, at.y); }
      swipes.set(e.pointerId, { lane: hit ? string + (at.lane < string ? -1e-6 : 1e-6) : at.lane, time: e.timeStamp, moved: hit, y0: at.y, body: !hit });
    } else if (cell.strum) strum(cell);
    else {
      var a = aim(cell, e), box = board.getBoundingClientRect(), h;
      down('p' + e.pointerId, cell, force(cell, a), a);
      // Slides, bends and vibrato are measured from where the finger landed, so the first note is always in tune.
      if (surface === 'neck' && (h = held.get('p' + e.pointerId))) { h.from = h.semis ? geo.semis((e.clientX - box.left) / box.width) - h.semis : 0; h.y = (e.clientY - box.top) / box.height; }
    }
    try { board.setPointerCapture(e.pointerId); } catch (err) { /* a synthetic event has no pointer */ }
  });
  board.addEventListener('pointermove', function (e) {
    if (swipes.has(e.pointerId)) { swipes.set(e.pointerId, swipe(e, swipes.get(e.pointerId))); return; }
    var finger = 'p' + e.pointerId;
    if (!held.has(finger)) return;
    if (surface === 'neck') { slideAlong(finger, e); return; }
    var cell = cellAt(document.elementFromPoint(e.clientX, e.clientY));
    if (cell) moveTo(finger, cell);
    if (cell && surface === 'horn') setPressure(.65 + aim(cell, e).dy * .75);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
    board.addEventListener(type, function (e) {
      var s = swipes.get(e.pointerId);
      if (s && s.moved === false && type === 'pointerup') S.touch('knock', .8);   // a tap on the wood, the way players keep time
      swipes.delete(e.pointerId); up('p' + e.pointerId);
    });
  });
  board.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  function press(finger, cell) { if (cell.strum) strum(cell); else down(finger, cell, current().sustain ? pressure : .76 + Math.random() * .08); }
  board.addEventListener('keydown', function (e) {
    var cell = cellAt(e.target);
    if (!cell || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    if (!e.repeat) press('focus', cell);
  });
  board.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); up('focus'); } });
  board.addEventListener('focusout', function () { up('focus'); });
  // Screen readers and voice control send a bare click.
  board.addEventListener('click', function (e) {
    var cell = cellAt(e.target);
    if (!cell || e.detail !== 0) return;
    press('click', cell);
    setTimeout(function () { up('click'); }, 500);
  });

  ['pointerdown', 'keydown'].forEach(function (type) {
    document.addEventListener(type, function () { pointerLast = type === 'pointerdown'; }, true);
  });
  function showing() {
    var r = board.getBoundingClientRect();
    return r.height > 0 && Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > r.height / 2;
  }
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    var t = e.target, main = document.querySelector('main');
    // Letters typed in a field, or while another tool in the lesson has the focus, are not ours.
    if (t.closest && t.closest('select, textarea, dialog, [role="dialog"], [contenteditable], input:not([type="range"])')) return;
    if (t !== main && main.contains(t) && !jam.contains(t)) return;
    var k = e.key.toLowerCase(), cell = byKey[k], strumming = !solo && kit.surface === 'strum';
    var back = strumming ? cells.size && Array.from(cells.values())['qwertyui'.indexOf(k)] : null;
    var octaveKey = octaves && !octaves.hidden && (k === 'z' || k === 'x'), damp = strumming && k === 'l', wah = hole && k === 'z';
    if ((!cell && !back && !octaveKey && !damp && !wah) || !showing() || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    if (e.repeat) return;
    if (cell) press(e.code || k, cell);
    else if (back) strum(back, true);
    else if (damp) quiet();
    else if (wah) cover(true);
    else shift(k === 'x' ? 1 : -1);
  });
  document.addEventListener('keyup', function (e) { up(e.code || e.key.toLowerCase()); if (hole && e.key.toLowerCase() === 'z') cover(false); });
  window.addEventListener('blur', function () { Array.from(held.keys()).forEach(up); });

  /* ------------------------------------------------------------------ choosing a sound */
  var chips = el('div', 'jam-sounds', null, jam);
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', 'Sound');
  var about = el('p', 'jam-about', null, jam);
  about.setAttribute('aria-live', 'polite');
  kit.sounds.forEach(function (s) {
    button('jam-btn jam-sound', s.name, chips, function () {
      quiet();
      sound = s.id;
      remember(); paintSound(); draw();
      A.context(); warm();
    });
  });
  function paintSound() {
    kit.sounds.forEach(function (s, i) { chips.children[i].setAttribute('aria-pressed', String(s.id === sound)); });
    about.textContent = current().about;
  }

  /* ------------------------------------------------------------------ the beat and the loop */
  var timer = 0, origin = 0, step = 0, bpm = 96, beat = 'off', recording = false, take = [], takes = [], looped = [];
  function beatSeconds() { return 60 / bpm; }
  function stepTime(n) { return origin + n * beatSeconds() / 4; }
  function events() { return takes.reduce(function (all, t) { return all.concat(t); }, []); }
  function cellFor(drum) { return Array.from(cells.values()).filter(function (c) { return c.drum === drum; })[0]; }
  function padFor(drum) { var c = drums && sound !== 'percussion' && cellFor(drum); return { drum: drum, x: c ? c.x : { hat: 25, ohat: 25, ride: 75 }[drum] }; }
  function schedule(n, at) {
    var groove = J.BEATS.filter(function (b) { return b.id === beat; })[0], s = ((n % 16) + 16) % 16;
    if (n < 0) { if (s % 4 === 0) A.click({ at: at, accent: s === 0 }); return; }
    if (beat === 'click' && s % 4 === 0) A.click({ at: at, accent: s === 0 });
    if (groove.hat && window.DrumEngine) {
      ['kick', 'snare', 'hat', 'ohat', 'ride'].forEach(function (d) {
        if (groove[d] && groove[d][s] === 'x') drumHit(padFor(d), s % 4 ? .5 : .62, at + (groove.swing && s % 4 === 2 ? beatSeconds() / 6 : 0), groove.kit || 'studio', d === 'hat' || d === 'ride' ? .6 : 1);
        if (groove[d] && groove[d][s] === 'x' && drums && sound !== 'percussion') { var cell = cellFor(d); if (cell) later(at, function () { drumShow(cell, .5); }); }
      });
    }
    later(at, function () { scene.step(s); });
    var slot = n % (LOOP * 4);
    events().forEach(function (e) {
      if (Math.floor(e.beat * 4) !== slot || (!e.drum && e.beats == null)) return;
      var when = at + (e.beat * 4 - slot) * beatSeconds() / 4;
      if (e.drum) { drumHit(e, e.velocity, when, e.sound); if (e.cell.el.isConnected) later(when, function () { drumShow(e.cell, e.velocity); }); return; }
      var voice = bank.start(e.sound, e.midi, e.velocity, e.beats * beatSeconds(), when);
      if (!voice) return;
      if (e.show && e.stamp === drawn) later(when, e.show);
      e.glides.forEach(function (g) { voice.glide(g[1], when + g[0] * beatSeconds()); });
      looped.push(voice);
      if (looped.length > 64) looped.shift();
    });
  }
  function tick() {
    var now = A.now();
    while (stepTime(step) < now + .13) { schedule(step, stepTime(step)); step++; }
    var at = (now - origin) / beatSeconds();
    if (recording && at >= LOOP) finishTake();
    progress.style.setProperty('--jam-at', at < 0 ? 0 : (at % LOOP) / LOOP);
    if (at < 0) say('Get ready: ' + Math.ceil(-at));
    else if (recording) say('Recording bar ' + (Math.floor(at / 4) + 1) + ' of 4');
  }
  function run(countIn) {
    if (!A.context()) return;
    clearInterval(timer);
    origin = A.now() + .12 + (countIn ? 4 * beatSeconds() : 0);
    step = countIn ? -16 : 0;
    timer = setInterval(tick, 25);
    paintLoop();
  }
  function halt(message) {
    clearInterval(timer); timer = 0;
    if (recording) finishTake();
    looped.forEach(function (v) { v.release(); });
    looped = [];
    scene.step(-1);
    progress.style.setProperty('--jam-at', 0);
    say(message || '');
    paintLoop();
  }
  function finishTake() {
    recording = false;
    // A note still held when the four bars end stops with them.
    take.forEach(function (e) { if (!e.drum) e.beats = Math.min(e.beats == null ? Infinity : e.beats, LOOP - e.beat); });
    if (take.length) takes.push(take);
    say(take.length ? 'Looping. Play along, or record another layer on top.' : 'No notes that time. Press Record and play after four clicks.');
    take = [];
    if (timer && !takes.length && beat === 'off') { clearInterval(timer); timer = 0; }
    paintLoop();
  }
  function loadDrums() {
    if (window.DrumEngine || !here) return;
    var s = document.createElement('script');
    s.src = new URL('../drum-engine.js', here).href;
    document.head.append(s);
  }

  var band = el('div', 'jam-bar jam-band', null, jam);
  var beatSelect = select('Beat', J.BEATS.map(function (b) { return [b.id, b.name]; }), beat, band, function (v) {
    beat = v;
    if (v !== 'off') { loadDrums(); if (!timer) run(); } else if (!takes.length && !recording) halt();
  });
  var speed = el('label', 'jam-field', 'Speed ', band), tempo = el('input', null, null, speed);
  tempo.type = 'range'; tempo.min = 60; tempo.max = 160; tempo.value = bpm;
  var tempoOut = el('output', null, null, speed);
  function paintTempo() { tempoOut.textContent = bpm + ' BPM'; tempo.setAttribute('aria-valuetext', bpm + ' beats per minute'); }
  tempo.addEventListener('input', function () {
    var next = Number(tempo.value), where = stepTime(step);   // keep the next step where it is, then change speed
    bpm = next;
    origin = where - step * beatSeconds() / 4;
    paintTempo();
  });
  var recBtn = button('jam-btn jam-record', null, band, function () {
    if (recording) { halt('Stopped.'); return; }
    quiet();
    looped.forEach(function (v) { v.release(); }); looped = [];
    recording = true; take = [];
    run(true);
  });
  var playBtn = button('jam-btn', null, band, function () { if (timer) halt(); else { run(); say('Looping.'); } });
  var undoBtn = button('jam-btn', 'Undo layer', band, function () {
    takes.pop();
    if (!takes.length && beat === 'off') halt('Loop cleared.'); else { say(takes.length + (takes.length === 1 ? ' layer left.' : ' layers left.')); paintLoop(); }
  });
  select('Room', S.ROOMS.map(function (r) { return [r.id, r.name]; }), room, band, function (v) { room = v; S.setRoom(v); remember(); });
  var progress = el('div', 'jam-progress', null, jam);
  progress.setAttribute('aria-hidden', 'true');
  var status = el('p', 'jam-status', null, jam);
  status.setAttribute('role', 'status');
  var keysHelp = el('p', 'jam-keys', null, jam);
  function say(text) { if (status.textContent !== text) status.textContent = text; }
  function paintLoop() {
    recBtn.textContent = recording ? '■ Stop recording' : takes.length ? '● Record a layer' : '● Record 4 bars';
    recBtn.setAttribute('aria-pressed', String(recording));
    playBtn.textContent = timer && !recording ? '■ Stop' : '▶ Play';
    playBtn.disabled = recording || (!timer && !takes.length && beat === 'off');
    undoBtn.hidden = !takes.length;
    undoBtn.disabled = recording;
    tempo.disabled = recording;
    beatSelect.disabled = recording;
  }
  A.onStop(function () { quiet(); if (timer) halt(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { quiet(); if (timer) halt(); } });

  /* ------------------------------------------------------------------ full screen (iPhone has no element full screen) */
  function full() { return document.fullscreenElement === jam || jam.classList.contains('is-full'); }
  function paintFull() {
    fullBtn.textContent = full() ? 'Exit full screen' : 'Full screen';
    document.documentElement.classList.toggle('jam-open', jam.classList.contains('is-full'));
  }
  // Without real full screen, the sandbox moves to <body> for the time being, or the site header would sit on top of it.
  var seat = document.createComment('sandbox');
  function fillScreen(on) {
    if (on) { jam.replaceWith(seat); document.body.append(jam); } else if (seat.parentNode) seat.replaceWith(jam);
    jam.classList.toggle('is-full', on);
    paintFull(); scene.size(); fullBtn.focus({ preventScroll: true });
  }
  function toggleFull() {
    if (document.fullscreenElement === jam) { document.exitFullscreen(); return; }
    if (jam.classList.contains('is-full')) { fillScreen(false); return; }
    var pseudo = function () { fillScreen(true); };
    if (jam.requestFullscreen) jam.requestFullscreen().catch(pseudo); else pseudo();
  }
  document.addEventListener('fullscreenchange', paintFull);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (jam.classList.contains('is-full')) { e.preventDefault(); toggleFull(); }
    quiet();
    if (timer) halt();
  });

  host.replaceWith(jam);
  draw();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scene.size);
  paintSound();
  paintTempo();
  paintLoop();
})();
