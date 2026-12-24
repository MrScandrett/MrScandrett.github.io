/* drums.js — Drum Lab lesson: kit explorer, drum notation renderer,
 * play-along groove player with a moving bar, and a notation-linked groove builder.
 * Sounds come from assets/js/drum-engine.js (shared with Music Lab).
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ audio */
  var ctx = null, kit = null, volume = 0.7, master = null;
  // The drum sounds chosen in the workspace settings: sounds.options(lane) once drum-workspace.js has set them up.
  var sounds = null;
  // The beat builder always plays the chosen kit. The exercises do too, once it is something other than the plain studio kit.
  function soundOf(inst, always) { return sounds && (always || sounds.changed()) ? sounds.options(inst === 'pedal' ? 'hat' : inst) : undefined; }

  function ensureAudio() {
    var AK = window.AudioKit;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      if (AK && AK.notifyPlay) AK.notifyPlay({ source: 'drums' });
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !window.DrumEngine) return false;
    // Share the page's AudioKit context so the workspace's Stop sound, volume and activity
    // switches reach the drums; only make a private context where AudioKit is missing.
    var shared = AK && AK.context && AK.context();
    if (shared) ctx = shared;
    else { try { ctx = new AC({ latencyHint: 'playback' }); } catch (e) { ctx = new AC(); } } // bigger buffers: older iPads crackle at the default
    if (ctx.state === 'suspended') ctx.resume();
    master = ctx.createGain(); master.gain.value = 0.7;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 24; comp.ratio.value = 6;
    comp.attack.value = 0.002; comp.release.value = 0.2;
    // a touch of room so the kit doesn't sound like it is inside a shoebox
    var verb = ctx.createConvolver();
    var len = Math.floor(ctx.sampleRate * 0.55), imp = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = imp.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    verb.buffer = imp;
    var wet = ctx.createGain(); wet.gain.value = 0.12;
    var dry = ctx.createGain(); dry.gain.value = 1;
    var bus = ctx.createGain();
    bus.connect(dry); bus.connect(verb); verb.connect(wet);
    dry.connect(master); wet.connect(master);
    master.connect(comp); comp.connect(shared && AK.output ? AK.output() : ctx.destination);
    kit = window.DrumEngine.create(ctx, bus);
    if (AK && AK.onStop) AK.onStop(stopAll);
    if (AK && AK.notifyPlay) AK.notifyPlay({ source: 'drums' });
    return true;
  }

  function hitNow(inst, vel, opts) {
    if (!ensureAudio()) return;
    kit.hit(inst, ctx.currentTime + 0.01, vel * volume, opts);
  }

  /* level: true/'strong' = downbeat, 'mid' = other accented beat, false/'weak' = subdivision */
  var CLICK_LEVEL = {
    strong: { freq: 1900, peak: 0.16 },
    mid:    { freq: 1600, peak: 0.13 },
    weak:   { freq: 1300, peak: 0.1 }
  };
  function click(t, level) {
    var lv = CLICK_LEVEL[level === true ? 'strong' : level === false ? 'weak' : level] || CLICK_LEVEL.weak;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.value = lv.freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(lv.peak * volume, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    // Through the master bus and compressor, never straight to the speakers.
    o.connect(g); g.connect(master || ctx.destination);
    o.start(t); o.stop(t + 0.06);
    o.onended = function () { o.disconnect(); g.disconnect(); };
  }

  /* Stop every playing groove and, on Escape/visibility-loss, silence the page. */
  function stopAll() { allPlayers.forEach(function (p) { p.stop(); }); }

  /* ------------------------------------------------------------ instruments */
  // step = diatonic position on the 5-line staff: 0 = bottom line (E4), 1 = first space (F4) ...
  var INST = {
    crash:  { label: 'Crash cymbal',  short: 'Crash',    step: 10, head: 'x' },
    ride:   { label: 'Ride cymbal',   short: 'Ride',     step: 8,  head: 'x' },
    hat:    { label: 'Hi-hat (closed)', short: 'Hi-hat', step: 9,  head: 'x' },
    ohat:   { label: 'Hi-hat (open)', short: 'Open hat', step: 9,  head: 'x', open: true },
    tomHi:  { label: 'High tom',      short: 'High tom', step: 7,  head: 'o' },
    tomMid: { label: 'Mid tom',       short: 'Mid tom',  step: 6,  head: 'o' },
    snare:  { label: 'Snare drum',    short: 'Snare',    step: 5,  head: 'o' },
    tomLo:  { label: 'Floor tom',     short: 'Floor tom', step: 3, head: 'o' },
    kick:   { label: 'Bass drum (kick)', short: 'Kick',  step: 1,  head: 'o', voice: 2 },
    pedal:  { label: 'Hi-hat (foot)', short: 'Hat foot',  step: -1, head: 'x', voice: 2 }
  };
  var ORDER = ['crash', 'ride', 'hat', 'ohat', 'tomHi', 'tomMid', 'snare', 'tomLo', 'kick', 'pedal'];
  var R = window.RhythmEngine, VEL = R.VEL;

  /* -------------------------------------------------------------- SVG utils */
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function htmlEl(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  var INK = '#1b1410';

  var STEM_X = 5.9, X_W = 6.7, X_H = 5.7;                           // stem's middle; half the width and height of an X head
  var X_HEAD = (function () {
    var cutX = 1.9, cutY = 1.6, slope = X_H / X_W, top = X_H - (X_W - cutX) * slope, side = X_W - (X_H - cutY) / slope;
    return [[-X_W, -X_H], [cutX - X_W, -X_H], [0, -top], [X_W - cutX, -X_H], [X_W, -X_H], [X_W, cutY - X_H], [side, 0], [X_W, X_H - cutY], [X_W, X_H],
      [X_W - cutX, X_H], [0, top], [cutX - X_W, X_H], [-X_W, X_H], [-X_W, X_H - cutY], [-side, 0], [-X_W, cutY - X_H]];
  })();
  /* Where a stem starts on a head: the middle of a round one's side, or the corner of an X. */
  function stemFrom(inst, y, up, scale) { return INST[inst].head === 'x' ? y + (up ? -1 : 1) * (X_H - 1.4) * (scale || 1) : y; }

  /* `value` is only given for held notes: 1 and 2 (whole, half) have open heads. */
  function drawHead(g, x, y, inst, scale, value) {
    var def = INST[inst], s = scale || 1;
    if (def.head === 'x') {
      // One solid shape whose corners line up with the outside of the stem, so the stem grows out of an arm.
      svgEl('path', { d: 'M' + X_HEAD.map(function (q) { return (x + q[0] * s).toFixed(2) + ' ' + (y + q[1] * s).toFixed(2); }).join('L') + 'Z', fill: INK, stroke: 'none' }, g);
      if (def.open) svgEl('circle', { cx: x, cy: y - 13, r: 3.6, fill: 'none', stroke: INK, 'stroke-width': 1.5 }, g);
    } else {
      g.insertAdjacentHTML('beforeend', window.MusicNotation.glyph(value === 1 ? 'whole' : value === 2 ? 'half' : 'quarter', x - (value === 1 ? 10 : 7) * s, y, 12 * s));
    }
  }

  var RESTS = ['restQuarter', 'rest8', 'rest16', 'rest32'];         // by how many beams a note that long would have
  function restGlyph(g, kind, x, yMid) {
    g.insertAdjacentHTML('beforeend', window.MusicNotation.glyph(kind, x - 4, yMid, 12));
  }

  /* ----------------------------------------------------------- staff render */
  var SP = 12, STEP = 30, ROW = 224;

  /* Where every note goes comes from RhythmEngine.layout(): a beat is drawn as wide as its busiest split needs, and a note
     sits at its true place in the beat, so a triplet over straight eighths lines up on the page the way it does in time. */
  function renderStaff(p, opts) {
    opts = opts || {};
    var L = R.layout(p), swing = R.swingOf(p), rows = L.bars;            // one bar per line keeps the notation large and readable
    // Small notes need room: after the barline when they open a bar, and between close notes when there are two of them.
    var lead = 0, cell = STEP;
    Object.keys(p.grace || {}).forEach(function (c) {
      var at = L.cells.hands[+c];
      if (!at) return;
      if (at.t % (L.ticks / L.bars) === 0) lead = Math.max(lead, 11 * p.grace[c]);
      if (p.grace[c] > 1 && /[xXg]/.test((L.tracks.snare || '')[c - 1] || '')) cell = STEP + 14;
    });
    var left = 78, beatX = [], barW = 30 + lead;
    for (var i = 0; i < L.perBar; i++) {
      beatX.push(barW - 10);
      barW += L.beats.reduce(function (w, b) { return b.inBar === i ? Math.max(w, b.size * cell, Math.max(b.hands, b.feet) * cell) : w; }, 0);
    }
    beatX.push(barW - 10);
    var width = left - 4 + barW + 10;
    var written = { hands: [], feet: [] }, held = R.heldNotes(p), dyn = R.dynamicsOf(p);
    L.beats.forEach(function (b) {
      R.GROUPS.forEach(function (g) {
        var hits = [];
        for (var k = 0; k < b[g]; k++) {
          var heads = [];
          ORDER.forEach(function (inst) { var ch = (L.tracks[inst] || '')[b.first[g] + k]; if (R.groupOf(inst) === g && VEL[ch]) heads.push({ inst: inst, ch: ch }); });
          if (heads.length) hits.push({ k: k, cell: b.first[g] + k, heads: heads });
        }
        // Held notes are spelled across the whole bar; each beat draws the ones that start in it, and may start none.
        var how = held && g === 'hands' ? heldBeat(held, b) : R.spell(b.size, b[g], hits.map(function (h) { return h.k; }));
        written[g].push(Object.assign(how, { hits: hits }));
      });
    });
    R.GROUPS.forEach(function (g) {
      L.beats.forEach(function (b, i) {
        var a = written[g][i], c = written[g][i + 1], parts = function (w) { return w.hits.map(function (h) { return h.k; }); };
        var wide = c && !held && R.wideTriplet(b, L.beats[i + 1], g, parts(a), parts(c));
        if (!wide) return;
        written[g][i] = Object.assign(wide, { hits: a.hits.concat(c.hits) });
        written[g][i + 1] = { skip: true, hits: [] };
      });
    });
    // A bracket under the kick needs its own line above the sticking and the count.
    // The hi-hat foot's stems hang lower, and dynamics go between the feet and the letters.
    // Rests move up a line when the feet play too, so none lands on a bass-drum note. Hands with nothing at all to play need no rests.
    var played = function (g) { return written[g].some(function (w) { return w.hits.length; }); };
    var restUp = played('feet') ? 36 : 24, feetOnly = played('feet') && !played('hands');
    var signs = (written.feet.some(function (w) { return w.tuplet; }) ? 18 : 0) + (/[^-]/.test(L.tracks.pedal || '') ? 14 : 0);
    var low = signs + (dyn ? 24 : 0), ROWH = ROW + low, highest = 38, letters = p.sticking || p.footing;
    var svg = svgEl('svg', { viewBox: '0 0 ' + width + ' ' + (rows * ROWH), 'class': 'dr-staff', role: 'img',
      'aria-label': 'Drum notation: ' + (p.name || 'pattern') + ', ' + L.bars + (L.bars === 1 ? ' bar' : ' bars') + ' of ' + L.meter });
    if (width > 834) svg.style.setProperty('--dr-wide', width + 'px');    // wider than a bar of 12/8: scroll it rather than shrink it
    var g = svgEl('g', { fill: INK, stroke: 'none' }, svg);

    function pos(t) {
      var b = L.beats[R.indexAt(L.beats, Math.min(t, L.ticks - 1))], x0 = beatX[b.inBar];
      return { x: left - 4 + x0 + (t - b.t) / b.ticks * (beatX[b.inBar + 1] - x0), row: b.bar };
    }
    function yb(r) { return r * ROWH + 128; }
    function yOf(inst, r) { return yb(r) - INST[inst].step * (SP / 2); }

    // staves, clef, barlines
    for (var r = 0; r < rows; r++) {
      var x1 = left - 4 + barW, top = yb(r) - 48;
      for (var l = 0; l < 5; l++) svgEl('line', { x1: 8, x2: x1, y1: top + l * SP, y2: top + l * SP, stroke: INK, 'stroke-width': 1.1 }, g);
      g.insertAdjacentHTML('beforeend', window.MusicNotation.clef('percussion', 18, yb(r), SP / 2));
      svgEl('line', { x1: left - 4, x2: left - 4, y1: top, y2: top + 48, stroke: INK, 'stroke-width': 1.4 }, g);
      if (r === rows - 1) {                              // final bar: repeat sign, the groove loops
        svgEl('line', { x1: x1 - 9, x2: x1 - 9, y1: top, y2: top + 48, stroke: INK, 'stroke-width': 1.4 }, g);
        svgEl('rect', { x: x1 - 5, y: top, width: 4, height: 48, fill: INK }, g);
        svgEl('circle', { cx: x1 - 15, cy: top + 18, r: 2.2, fill: INK }, g);
        svgEl('circle', { cx: x1 - 15, cy: top + 30, r: 2.2, fill: INK }, g);
      } else {
        svgEl('line', { x1: x1, x2: x1, y1: top, y2: top + 48, stroke: INK, 'stroke-width': 1.4 }, g);
      }
    }
    // time signature
    [[L.meter.split('/')[0], 22], [L.meter.split('/')[1], 46]].forEach(function (t) {
      svgEl('text', { x: 52, y: yb(0) - 48 + t[1], 'font-size': 26, 'font-weight': 700, 'font-family': 'Georgia, serif', 'text-anchor': 'middle', fill: INK }, g).textContent = t[0];
    });
    if (swing) {
      svgEl('text', { x: left + 6, y: written.hands.some(function (w) { return w.tuplet; }) ? 12 : 26, 'font-size': 13, 'font-style': 'italic', fill: INK }, g)
        .textContent = swing.unit === 1 ? 'Swing feel: the “&” is played late (long–short, long–short)' : 'Swung sixteenths: the “e” and the “a” are played late';
    }

    function drawEvents(voice) {
      var up = voice === 1, group = up ? 'hands' : 'feet';
      L.beats.forEach(function (b, bi) {
        var w = written[group][bi], row = b.bar, wide = beatX[b.inBar + 1] - beatX[b.inBar], x0 = pos(b.t).x;
        if (w.skip) return;
        var px = function (at) { return w.beats ? pos(b.t + at / w.split * w.beats * b.ticks).x : x0 + at / w.split * wide; };
        if (!w.hits.length && !w.held) {
          if (!up || feetOnly) return;
          restGlyph(g, RESTS[0], x0 + 8, yb(row) - restUp);
          if (b.size === 6) svgEl('circle', { cx: x0 + 21, cy: yb(row) - restUp - 3, r: 1.9, fill: INK }, g);
          return;
        }
        // The kick's silences are left out, as drum music usually does, except inside a bracket, where they are needed to count it.
        w.pieces.forEach(function (n) { if (n.rest && (up || w.tuplet)) drawRest(n, px(n.at), row, up); });

        var evs = w.pieces.filter(function (n) { return !n.rest; }).map(function (n) {
          var hit = w.hits[n.hit], ys = hit.heads.map(function (h) { return yOf(h.inst, row); }), x = px(n.at);
          return { x: x, ys: ys, heads: hit.heads, cell: hit.cell, beams: n.beams, dot: n.dot, value: n.value, sx: up ? x + STEM_X : x - STEM_X,
            tip: up ? Math.min.apply(null, ys) - 32 : Math.max.apply(null, ys) + 32 };
        });
        // Notes with beams join their neighbours; a quarter note breaks the group.
        var runs = [];
        evs.forEach(function (e, i) {
          if (i && e.beams && evs[i - 1].beams) { e.run = evs[i - 1].run; e.run.push(e); } else runs.push(e.run = [e]);
        });
        runs.forEach(function (run) { run.ext = (up ? Math.min : Math.max).apply(null, run.map(function (e) { return e.tip; })); });
        evs.forEach(function (e) {
          var grouped = e.run.length > 1;
          e.heads.forEach(function (h, hi) {
            var y = e.ys[hi], ld = INST[h.inst].step;
            if (ld >= 10) svgEl('line', { x1: e.x - 10, x2: e.x + 10, y1: y, y2: y, stroke: INK, 'stroke-width': 1.3 }, g);
            if (ld <= -2) svgEl('line', { x1: e.x - 10, x2: e.x + 10, y1: y, y2: y, stroke: INK, 'stroke-width': 1.3 }, g);
            drawHead(g, e.x, y, h.inst, 1, e.value);
            if (h.ch === 'g') {
              svgEl('text', { x: e.x - 14, y: y + 5, 'font-size': 15, 'font-weight': 700, fill: INK }, g).textContent = '(';
              svgEl('text', { x: e.x + 8.5, y: y + 5, 'font-size': 15, 'font-weight': 700, fill: INK }, g).textContent = ')';
            }
          });
          var yFar = up ? Math.max.apply(null, e.ys) : Math.min.apply(null, e.ys), yStart = stemFrom(e.heads[e.ys.indexOf(yFar)].inst, yFar, up);
          e.tipY = grouped ? e.run.ext : e.tip;
          if (e.value !== 1) svgEl('line', { x1: e.sx, x2: e.sx, y1: yStart, y2: e.tipY, stroke: INK, 'stroke-width': 1.6 }, g);
          if (p.buzz && up) svgEl('path', { d: 'M' + (e.sx - 4.5) + ' ' + (yStart - 18) + 'h9l-9 8h9', stroke: INK, 'stroke-width': 1.8, fill: 'none', 'stroke-linejoin': 'round' }, g);
          e.accent = e.heads.some(function (h) { return h.ch === 'X'; });
          if (e.accent) {
            var ay = up ? e.tipY - 10 : e.tipY + 10;
            if (up) highest = Math.min(highest, ay - 8 - row * ROWH);
            svgEl('path', { d: 'M' + (e.x - 6) + ' ' + (ay - 4.5) + 'L' + (e.x + 6) + ' ' + ay + 'L' + (e.x - 6) + ' ' + (ay + 4.5), stroke: INK, 'stroke-width': 1.6, fill: 'none', 'stroke-linejoin': 'round' }, g);
          }
          if (e.dot) svgEl('circle', { cx: e.x + 12, cy: e.ys[0] + (INST[e.heads[0].inst].step % 2 === 0 ? -3 : 0), r: 1.9, fill: INK }, g);
          if (e.beams && !grouped) {                                // a lone eighth or shorter: flags
            g.insertAdjacentHTML('beforeend', window.MusicNotation.glyph('flag' + [0, 8, 16, 32][e.beams] + (up ? 'Up' : 'Down'), e.sx, e.tipY, SP));
          }
          var gr = p.grace && p.grace[e.cell];
          if (gr && up) {
            for (var j = 0; j < gr; j++) {
              var gx = e.x - (gr - j) * 11 - 6, gyy = e.ys[Math.max(0, e.heads.map(function (h) { return h.inst; }).indexOf('snare'))];
              svgEl('ellipse', { cx: gx, cy: gyy, rx: 4.2, ry: 3, fill: INK, transform: 'rotate(-18 ' + gx + ' ' + gyy + ')' }, g);
              svgEl('line', { x1: gx + 3.8, x2: gx + 3.8, y1: gyy, y2: gyy - 20, stroke: INK, 'stroke-width': 1.2 }, g);
              if (j === 0) svgEl('line', { x1: gx, x2: gx + 8, y1: gyy - 17, y2: gyy - 8, stroke: INK, 'stroke-width': 1.2 }, g);
            }
          }
        });
        runs.forEach(function (run) {
          if (run.length < 2) return;
          var bh = 3.8, last = run[run.length - 1];
          var by = function (lvl) { return up ? run.ext + lvl * 6.5 : run.ext - lvl * 6.5 - bh; };
          svgEl('rect', { x: run[0].sx - 0.8, y: by(0), width: last.sx - run[0].sx + 1.6, height: bh, fill: INK }, g);
          [1, 2].forEach(function (lvl) {
            run.forEach(function (e, i) {
              if (e.beams <= lvl) return;
              if (run[i + 1] && run[i + 1].beams > lvl) svgEl('rect', { x: e.sx - 0.8, y: by(lvl), width: run[i + 1].sx - e.sx + 1.6, height: bh, fill: INK }, g);
              else if (!(i && run[i - 1].beams > lvl)) svgEl('rect', { x: i ? e.sx - 10 : e.sx - 0.8, y: by(lvl), width: 10.8, height: bh, fill: INK }, g);
            });
          });
        });
        if (w.tuplet) drawTuplet(evs, w, up, px, row);
      });
    }
    function heldBeat(all, b) {
      var from = b.t * 4 / R.PPQ, n = 0;
      return { split: 4, tuplet: 0, held: true, pieces: all.pieces.filter(function (q) { return q.at >= from && q.at < from + 4; }).map(function (q) {
        return Object.assign({}, q, { at: q.at - from, hit: q.rest ? undefined : n++ });
      }) };
    }
    /* A whole rest hangs from the fourth line in the middle of the bar; a half rest sits on the middle line. */
    function drawRest(n, x, row, up) {
      var mid = yb(row) - (!up ? 6 : n.value === 1 || n.value === 2 ? 24 : restUp), kind = n.value === 1 ? 'restWhole' : n.value === 2 ? 'restHalf' : RESTS[n.beams];
      if (n.value === 1) x = left - 4 + barW / 2;
      restGlyph(g, kind, x, n.value === 1 ? mid - SP : mid);
      if (n.dot) svgEl('circle', { cx: x + 13, cy: mid - 5, r: 1.9, fill: INK }, g);
    }
    /* Dynamics under the staff. A hairpin makes room for the signs at its ends. */
    function drawDynamics() {
      var names = { p: 'dynamicPiano', m: 'dynamicMezzo', f: 'dynamicForte' }, wide = { p: 15, m: 21, f: 12 };
      var place = function (at) { var t = Math.min(at * R.PPQ, L.ticks - 1), q = pos(t); return { x: q.x, y: yb(q.row) + 44 + signs }; };
      dyn.marks.forEach(function (m) {
        var q = place(m.at), x = q.x - 8;
        m.mark.split('').forEach(function (ch) { g.insertAdjacentHTML('beforeend', window.MusicNotation.glyph(names[ch], x, q.y, 12)); x += wide[ch]; });
      });
      dyn.hairs.forEach(function (h) {
        var a = place(h.from), b = place(h.to), x1 = a.x - 4, x2 = b.x - 18, y = a.y - 5, open = 6;
        svgEl('path', { d: h.up ? 'M' + x2 + ' ' + (y - open) + 'L' + x1 + ' ' + y + 'L' + x2 + ' ' + (y + open) : 'M' + x1 + ' ' + (y - open) + 'L' + x2 + ' ' + y + 'L' + x1 + ' ' + (y + open),
          stroke: INK, 'stroke-width': 1.5, fill: 'none', 'stroke-linejoin': 'round' }, g);
      });
    }
    /* The number of a triplet or other tuplet. One beam already shows the group; with a rest or a flag in it, a bracket does. */
    function drawTuplet(evs, w, up, px, row) {
      var accent = evs.some(function (e) { return e.accent; }) ? 13 : 0;
      var tip = (up ? Math.min : Math.max).apply(null, evs.map(function (e) { return e.tipY; }));
      var y = up ? tip - 8 - accent : tip + 19 + accent;
      var first = px(0) - 3, last = Math.max(evs[evs.length - 1].x, px(w.pieces[w.pieces.length - 1].at)) + 7, mid = (first + last) / 2;
      if (evs[0].run.length !== w.pieces.length) {
        var ly = y - 5, hook = up ? 6 : -6;
        svgEl('path', { d: 'M' + first + ' ' + (ly + hook) + 'V' + ly + 'H' + (mid - 9) + 'M' + (mid + 9) + ' ' + ly + 'H' + last + 'V' + (ly + hook), stroke: INK, 'stroke-width': 1.3, fill: 'none' }, g);
      }
      svgEl('text', { x: mid, y: y, 'font-size': 16, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Georgia, serif', 'text-anchor': 'middle', 'class': 'dr-tuplet', fill: INK }, g).textContent = w.tuplet;
      highest = Math.min(highest, y - 16 - row * ROWH);
    }
    drawEvents(1);
    drawEvents(2);
    if (dyn) drawDynamics();

    // letter row: which hand (or, for two pedals, which foot). R = orange, L = blue; lowercase letters under grace notes
    if (letters) {
      var under = L.cells[p.sticking ? 'hands' : 'feet'];
      if (!p.sticking) svgEl('text', { x: left - 12, y: yb(0) + 50 + low, 'font-size': 13, 'font-weight': 700, 'text-anchor': 'end', fill: '#5b4b3d' }, g).textContent = 'Feet';
      for (var sk = 0; sk < letters.length; sk++) {
        var ch = letters[sk];
        if (ch === '-' || ch === ' ') continue;
        if (!under[sk]) break;
        var sp = pos(under[sk].t);
        svgEl('text', { x: sp.x, y: yb(sp.row) + 50 + low, 'font-size': 16, 'font-weight': 700, 'text-anchor': 'middle',
          fill: ch === 'R' ? '#b4410a' : '#1f5f99' }, g).textContent = ch;
      }
      Object.keys(p.graceStick || {}).forEach(function (key) {
        var gp = pos(L.cells.hands[+key].t), gs = p.graceStick[key];
        for (var j = 0; j < gs.length; j++) {
          svgEl('text', { x: gp.x - (gs.length - j) * 11 - 6, y: yb(gp.row) + 50 + low, 'font-size': 13, 'font-weight': 700, 'font-family': 'JetBrains Mono, monospace', 'text-anchor': 'middle',
            fill: gs[j] === 'r' ? '#b4410a' : '#1f5f99' }, g).textContent = gs[j];
        }
      });
    }

    // counting row ("1 e & a"): one shared decision (GrooveSheetCore.countLine), drawn from the same
    // step data as the notes above, so the count line cannot drift from the staff.
    var counts = window.GrooveSheetCore.countLine(L, p.count), countEls = [];
    for (var cs = 0; cs < L.cols.length; cs++) {
      countEls.push(null);
      var lab = counts.labels[cs];
      if (lab === null) continue;
      var strong = counts.isBeat[cs], cp = pos(L.cols[cs].t), tight = L.beats[L.cols[cs].beat].hands > 5 && L.beats[L.cols[cs].beat].size === 4;
      countEls[cs] = svgEl('text', { x: cp.x, y: yb(cp.row) + (letters ? 82 : 66) + low, 'font-size': strong ? 17 : tight ? 11 : 14, 'font-weight': strong ? 700 : 500,
        'text-anchor': 'middle', 'class': 'dr-count-lab', fill: '#5b4b3d' }, g);
      countEls[cs].textContent = lab;
    }

    // playhead
    var head = svgEl('rect', { 'class': 'dr-playhead', x: 0, y: 0, width: 4, height: 190, rx: 2, opacity: 0 }, svg);

    /** Points at a written tick, or hides with null. */
    function setPlayhead(tick) {
      if (tick === null) { head.setAttribute('opacity', 0); return; }
      var pp = pos(tick);
      head.setAttribute('x', (pp.x - 2).toFixed(1));
      head.setAttribute('y', pp.row * ROWH + 26);
      head.setAttribute('opacity', 0.85);
    }
    if (opts.crop) {                                   // print cards: trim the empty margins above and below the staff
      var top0 = swing ? 0 : Math.max(0, highest), bot0 = (rows - 1) * ROWH + (letters ? 222 : 204) + low;   // count labels sit at yb + 66 (+16 under sticking)
      svg.setAttribute('viewBox', '0 ' + top0 + ' ' + width + ' ' + (bot0 - top0));
      head.remove();
    }
    return { svg: svg, L: L, swing: swing, countEls: countEls, setPlayhead: setPlayhead, countMode: counts.mode };
  }

  /* ------------------------------------------------------------ pattern sets */
  var GHOST_NOTE_TIP = 'Ghost notes (in parentheses) are played very quietly. They fill the space between the loud hits and make the groove feel busy and alive.';

  var SETS = {};

  SETS.values = [
    { name: 'Quarter notes', desc: 'One note per beat: the pulse you would tap your foot to. Count “1 2 3 4”.', tempo: 80, tracks: { snare: 'x---x---x---x---' },
      tip: 'A quarter note has a filled head and a plain stem. Four of them fill one 4/4 bar.' },
    { name: 'Eighth notes', desc: 'Two notes per beat, joined by a beam. Count “1 & 2 & 3 & 4 &”.', tempo: 80, tracks: { hat: 'x-x-x-x-x-x-x-x-' },
      tip: 'The beam joins the stems: one beam = eighth notes. This is the hi-hat pattern under most rock and pop.' },
    { name: 'Sixteenth notes', desc: 'Four notes per beat, with two beams. Count “1 e & a 2 e & a …”.', tempo: 72, tracks: { hat: 'xxxxxxxxxxxxxxxx' },
      tip: 'Two beams = sixteenth notes. Each beat is now split into four equal pieces: 1, e, &, a.' },
    { name: 'Rests: playing silence', desc: 'Rests are counted silence. Beats 2 and 4 hold rest signs, so only beats 1 and 3 sound.', tempo: 80, tracks: { snare: 'x-------x-------' },
      tip: 'The squiggly sign is a quarter rest. Keep counting through it: “1 (2) 3 (4)”.' },
    { name: 'Eighth rests: hit the “ands”', desc: 'An eighth rest lands on the beat and the note lands on the “&”, which is off the beat.', tempo: 80, tracks: { snare: '--x---x---x---x-' },
      tip: 'The little flag-and-dot sign is an eighth rest. Say “1 & 2 &” out loud and only play on the “&”.' },
    { name: 'Dotted eighth + sixteenth', desc: 'A dot adds half again: the long note lasts three sixteenths, the short one lasts one. “1 – – a”.', tempo: 72, tracks: { snare: 'x--xx--xx--xx--x' },
      tip: 'The dot after the note head lengthens it by half. The pair is a long-short lilt you hear in marches and funk.' },
    { name: 'Eighth-note triplets', desc: 'Three equal notes in one beat, marked with a 3. Count “1 trip let 2 trip let”.', tempo: 72, tracks: { snare: 'xxxxxxxxxxxx' }, splits: { hands: [3, 3, 3, 3] },
      tip: 'All three notes are the same length. The beat has not changed speed; it is only cut into three instead of two.' },
    { name: 'Sixteenth-note triplets', desc: 'Six equal notes in one beat, marked with a 6. Count “1 trip let & trip let”.', tempo: 52, tracks: { snare: 'XxxxxxXxxxxxXxxxxxXxxxxx' }, splits: { hands: [6, 6, 6, 6] },
      tip: 'Two fast triplets fit in every beat, one starting on the number and one on the “&”.' },
    { name: 'Shuffle, written out', desc: 'The first and last notes of each triplet, with the middle one left silent: long–short, long–short.', tempo: 88, tracks: { ride: 'x-xx-xx-xx-x' }, splits: { hands: [3, 3, 3, 3] },
      tip: 'This is exactly what a shuffle sounds like. Most drum music writes plain eighth notes and adds the word “swing” because it is easier to read.' },
    { name: 'Thirty-second notes', desc: 'Eight notes in one beat, with three beams: twice as fast as sixteenths. Beat 4 has them here.', tempo: 56, tracks: { snare: 'x---x-x-xxxxxxxxxxxx', kick: 'x---x---x---x---' }, splits: { hands: [4, 4, 4, 8] }, sticking: 'R---R-R-RLRLRLRLRLRL',
      tip: 'Count the sixteenths (1 e & a) and play two notes on each. The dots in the count line are the notes in between.' },
    { name: 'Quarter-note triplets', desc: 'Three even notes stretched over two beats. A 3 with a bracket shows the group.', tempo: 76, tracks: { snare: 'x-x-x-x-x-x-', kick: 'x---x---x---x---' }, splits: { hands: [3, 3, 3, 3] },
      tip: 'Count eighth-note triplets, “1 trip let 2 trip let”, and play every other one: 1, let, trip.' },
    { name: 'Dotted quarter + eighth', desc: 'The dotted quarter lasts a beat and a half. The eighth note after it lands on the “&”.', tempo: 80, tracks: { snare: 'x-----x-x-----x-', kick: 'x---x---x---x---' }, notes: '4. 8 4. 8',
      tip: 'A quarter note is two eighths long. The dot adds half of that, so it is three eighths: 1 & 2.' },
    { name: 'Half notes and a dotted half', desc: 'A drum sound is short, but a long note still tells you how long to wait before the next one.', tempo: 88, tracks: { snare: 'x-----------x---', kick: 'x---x---x---x---' }, notes: '2. 4',
      tip: 'A half note lasts two beats. With a dot it lasts three. Keep counting through it.' },
    { name: 'Half rest', desc: 'A half rest is two beats of silence. It sits on the middle line like a hat.', tempo: 80, tracks: { snare: 'x---x-----------', kick: 'x---x---x---x---' }, notes: '4 4 r2',
      tip: 'A whole rest looks alike but hangs down from the line above, and lasts the whole bar.' },
    { name: 'Sixteenth rests', desc: 'The first quarter of each beat is silent. Your hand starts on the “e”.', tempo: 60, tracks: { snare: '-xxx-xxx-xxx-xxx', kick: 'x---x---x---x---' }, notes: 'r16 16 16 16 r16 16 16 16 r16 16 16 16 r16 16 16 16',
      tip: 'An eighth rest has one hook and a sixteenth rest has two, just as the notes have one or two beams.' },
    { name: 'Soft to loud', desc: 'Start at p (soft), follow the opening wedge, and arrive at f (loud).', tempo: 76, tracks: { snare: 'xxxxxxxxxxxxxxxx' }, sticking: 'RLRLRLRLRLRLRLRL', dynamics: '0=p 0.6-3< 3=f',
      tip: 'The wedge is a crescendo. Raise the sticks a little with every note instead of jumping to loud.' }
  ];

  SETS.beats = [
    { name: 'Basic rock beat', desc: 'The most important groove in modern music: hi-hat on every eighth note, kick on 1 and 3, snare on 2 and 4.', tempo: 100,
      tracks: { hat: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-------x-------' },
      tip: 'Listen for the backbeat: the snare “cracks” on 2 and 4, the beats you would clap to.' },
    { name: 'Rock beat with a pushed kick', desc: 'Same groove, but the kick adds an extra hit on the “&” of 3. It leans forward and feels more driving.', tempo: 104,
      tracks: { hat: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-------x-x-----' },
      tip: 'Compare with the basic beat: only one extra kick note, but the whole groove changes character.' },
    { name: 'Four on the floor (disco / dance)', desc: 'Kick on every beat, open hi-hat on every “&”, snare on 2 and 4. It is the pulse of dance music.', tempo: 120,
      tracks: { ohat: '--x---x---x---x-', snare: '----x-------x---', kick: 'x---x---x---x---' },
      tip: 'The open hi-hat rings out, then playback shortens it on the next beat. On a real kit, close it with your hi-hat foot; the kick pedal does not close the hats.' },
    { name: 'Half-time feel', desc: 'The snare waits until beat 3, so a busy hi-hat sounds slow and heavy. The tempo is the same, but it feels half as fast.', tempo: 96,
      tracks: { hat: 'x-x-x-x-x-x-x-x-', snare: '--------x-------', kick: 'x-----x---------' },
      tip: 'Hi-hat pattern unchanged, yet the missing snare on beat 2 changes the whole feel.' },
    { name: 'Funk groove with ghost notes', desc: 'Sixteenth-note hi-hat, loud backbeat, and quiet ghost notes on the snare. Accented hi-hat marks the beat.', tempo: 92,
      tracks: { hat: 'XxxxXxxxXxxxXxxx', snare: '----X--g-g--X--g', kick: 'x-----x---x-----' },
      tip: GHOST_NOTE_TIP },
    { name: 'Blues shuffle', desc: 'Eighth notes swung long–short like a skipping rhythm, on the ride cymbal. Shuffles power blues and early rock and roll.', tempo: 92, swing: true,
      tracks: { ride: 'x-x-x-x-x-x-x-x-', snare: '----x-------x---', kick: 'x-------x-------' },
      tip: 'Written as plain eighth notes but played with a triplet lilt. The “swing” marking tells you how.' },
    { name: 'Reggae one-drop', desc: 'The kick and snare land together on beat 3 and beat 1 is left empty. “One drop” refers to that missing downbeat.', tempo: 76,
      tracks: { hat: 'x-x-x-x-x-x-x-x-', snare: '--------x-------', kick: '--------x-------' },
      tip: 'Beat 1 shows a rest. Leaving space on the downbeat creates the laid-back reggae feel.' },
    { name: 'Waltz in 3/4', desc: 'Three beats per bar instead of four: kick on 1, snare on 2 and 3. Count “1 2 3, 1 2 3”.', tempo: 108, beats: 3,
      tracks: { hat: 'x-x-x-x-x-x-', snare: '----x---x---', kick: 'x-----------' },
      tip: 'The time signature is 3/4: three quarter-note beats per bar, so each bar is shorter.' },
    { name: '6/8 ballad', desc: 'Two big beats, each made of three eighth notes. Kick on 1, snare on 2. Count “1 & a 2 & a”.', tempo: 54, meter: '6/8',
      tracks: { hat: 'x-x-x-x-x-x-', snare: '------x-----', kick: 'x---------x-' },
      tip: 'The speed counts the big beats, two in every bar. Rock your body side to side with them.' },
    { name: '12/8 slow blues', desc: 'Four big beats of three eighth notes each, with the snare on 2 and 4.', tempo: 60, meter: '12/8',
      tracks: { hat: 'x-x-x-x-x-x-x-x-x-x-x-x-', snare: '------x-----------x-----', kick: 'x-----------x---x-------' },
      tip: 'Say “1 & a 2 & a 3 & a 4 & a”. It is the same feel as triplets in 4/4, written without all the 3s.' },
    { name: 'Rock in 7/8', desc: 'Seven eighth notes, grouped 2 + 2 + 3. Count “1 2 3 4 5 6 7” and lean on 1, 3 and 5.', tempo: 112, meter: '7/8',
      tracks: { hat: 'x-x-x-x-x-x-x-', snare: '----x-------x-', kick: 'x-------x-----' },
      tip: 'The last group is one eighth longer than the others. That extra step is what makes 7/8 feel like it trips forward.' },
    { name: 'Half-time shuffle', desc: 'A triplet hi-hat with the middle note played as a quiet ghost on the snare, and the loud snare waiting until beat 3.', tempo: 84,
      splits: { hands: [3, 3, 3, 3], feet: [3, 3, 3, 3] }, tracks: { hat: 'x-xx-xx-xx-x', snare: '-g--g-X---g-', kick: 'x----x------' },
      tip: 'Learn the hi-hat first, then slip each ghost note into the gap between two hi-hat notes.' },
    { name: 'Hip-hop with swung sixteenths', desc: 'Straight eighths on the hi-hat, while the sixteenths between them come a little late.', tempo: 86, swing: true, swingStrength: 60, swingUnit: 'sixteenth',
      tracks: { hat: 'x-x-x-x-x-x-x-xx', snare: '----X--g----X---', kick: 'x------x--x-----' },
      tip: 'Only the “e” and the “a” move. Turn Swing off in the settings to hear how stiff it sounds without it.' }
  ];

  SETS.rudiments = [
    { name: 'Single stroke roll', desc: 'Alternate hands evenly: right, left, right, left. Everything else is built from this.', tempo: 70,
      tracks: { snare: 'xxxxxxxxxxxxxxxx' }, sticking: 'RLRLRLRLRLRLRLRL',
      tip: 'Each hand plays every other note, so the notes come out even: R L R L. Start slow and keep the volume the same.' },
    { name: 'Double stroke roll', desc: 'Two strokes per hand: RR LL RR LL. The second stroke is a controlled rebound.', tempo: 70,
      tracks: { snare: 'xxxxxxxxxxxxxxxx' }, sticking: 'RRLLRRLLRRLLRRLL',
      tip: 'Let the stick bounce for the second stroke. The two notes of each pair should sound the same.' },
    { name: 'Single paradiddle', desc: 'R L R R, L R L L. The doubled stroke swaps the lead hand each time, and the accent marks the “1” of each group.', tempo: 76,
      tracks: { snare: 'XxxxXxxxXxxxXxxx' }, sticking: 'RLRRLRLLRLRRLRLL',
      tip: 'Say “par-a-did-dle”. The accents (>) start each group of four, so the pattern feels like four beats.' },
    { name: 'Flam', desc: 'A quiet grace note just before the main note, played by the opposite hand, so it sounds like one fat note.', tempo: 70,
      tracks: { snare: 'x---x---x---x---' }, sticking: 'R---L---R---L---', grace: { 0: 1, 4: 1, 8: 1, 12: 1 }, graceStick: { 0: 'l', 4: 'r', 8: 'l', 12: 'r' },
      tip: 'The small note with a slash is a grace note. Keep it low and close to the surface, then let the main hand play at full volume.' },
    { name: 'Flam tap', desc: 'A flam followed by a tap in the same hand: lR R, rL L. It moves a flam along in eighth notes.', tempo: 72,
      tracks: { snare: 'x-x-x-x-x-x-x-x-' }, sticking: 'R-R-L-L-R-R-L-L-', grace: { 0: 1, 4: 1, 8: 1, 12: 1 }, graceStick: { 0: 'l', 4: 'r', 8: 'l', 12: 'r' },
      tip: 'The tap is a plain single stroke. It is easy to rush, so use the click track and keep the taps even.' },
    { name: 'Drag (ruff)', desc: 'Two quick grace notes before the main stroke, played almost like a very short double stroke roll.', tempo: 66,
      tracks: { snare: 'x---x---x---x---' }, sticking: 'R---L---R---L---', grace: { 0: 2, 4: 2, 8: 2, 12: 2 }, graceStick: { 0: 'll', 4: 'rr', 8: 'll', 12: 'rr' },
      tip: 'Two slash-marked small notes = a drag. Both grace notes are quiet, then the main note lands on the beat.' },
    { name: 'Five-stroke roll', desc: 'Two double strokes then an accented final note: R R L L R. It fills a full beat with sound and lands on the beat.', tempo: 70,
      tracks: { snare: 'xxxxX---xxxxX---' }, sticking: 'RRLLR---LLRRL---',
      tip: 'The last note lands on the next beat with an accent. The pattern starts on the opposite hand each time.' }
  ];

  // Fills are two bars that loop: bar 1 = groove starting with a crash, bar 2 = groove + fill.
  var G_HAT = '--x-x-x-x-x-x-x-', G_SNARE = '----x-------x---', G_KICK = 'x-------x-------', EMPTY = '----------------';
  function fillPattern(bar2) {
    var tr = { crash: 'x', hat: G_HAT + (bar2.hat || EMPTY), snare: G_SNARE + (bar2.snare || EMPTY), kick: G_KICK + (bar2.kick || G_KICK) };
    ['tomHi', 'tomMid', 'tomLo'].forEach(function (k) { if (bar2[k]) tr[k] = EMPTY + bar2[k]; });
    return tr;
  }
  SETS.fills = [
    { name: 'Fill 1: snare sixteenths', desc: 'Play the groove for three beats, then four fast snare notes on beat 4, leading into a crash on the next bar’s “1”.', tempo: 92,
      tracks: fillPattern({ hat: 'x-x-x-x-x-x-----', snare: '----x-------xxxx' }),
      tip: 'The fill is only one beat long. Beats 1–3 of bar 2 are the normal groove, so the ear hears the change coming.' },
    { name: 'Fill 2: eighths down the toms', desc: 'On beats 3 and 4, play eighth notes moving from the high tom down to the floor tom.', tempo: 90,
      tracks: fillPattern({ hat: 'x-x-x-x---------', snare: '----x-----------', tomHi: '--------x-x-----', tomMid: '------------x---', tomLo: '--------------x-' }),
      tip: 'Following the toms from high to low sounds like a falling melody: hi, hi, mid, low.' },
    { name: 'Fill 3: sixteenth cascade', desc: 'Snare sixteenths on beat 3, then a run down the toms on beat 4. This is the classic rock fill.', tempo: 88,
      tracks: fillPattern({ hat: 'x-x-x-x---------', snare: '----x---xxxx----', tomHi: '------------xx--', tomMid: '--------------x-', tomLo: '---------------x' }),
      tip: 'Count all the sixteenths: “3 e & a 4 e & a”. Every note in the run must land on its number.' },
    { name: 'Fill 4: around the kit', desc: 'A full bar of eighth notes: snare, then high tom, mid tom and floor tom, and a crash when the groove returns.', tempo: 86,
      tracks: fillPattern({ hat: EMPTY, snare: 'x-x-------------', tomHi: '----x-x---------', tomMid: '--------x-x-----', tomLo: '------------x-x-', kick: 'x---------------' }),
      tip: 'One drum per beat, two hits each. Feel the pitch step down: snare, high, mid, low. The crash resolves the tension.' },
    { name: 'Fill 5: snare build', desc: 'Eight sixteenth notes that start quiet and grow louder, like a drum roll into the next section.', tempo: 90,
      tracks: fillPattern({ hat: 'x-x-x-x---------', snare: '----x---gggxxxXX' }),
      tip: 'Ghost notes (in parentheses) are soft, plain notes are medium and accented notes are loud. Together they make a crescendo.' }
  ];

  /* ------------------------------------------------------------------ player */
  var allPlayers = [];
  var activePlayer = null;

  function createPlayer(root, cfg) {
    var patterns = cfg.patterns, idx = 0, P = patterns[0], view = null;
    var tempo = P.tempo || 100;
    var playing = false, timer = 0, raf = 0;
    var anchorTime = 0, anchorBeat = 0, beatDur = 0.6, cursor = 0, anchorBeat0 = 0, queue = [];
    var editable = !!cfg.editable;
    var self = { stop: stop };
    allPlayers.push(self);

    root.innerHTML = '';
    var picker = null;
    if (patterns.length > 1 && !editable) {
      picker = htmlEl('div', 'dr-picker', null, root);
      picker.setAttribute('role', 'group'); picker.setAttribute('aria-label', 'Choose a pattern');
    }
    var head = htmlEl('div', 'dr-head', null, root);
    var title = htmlEl('h3', 'dr-title', '', head);
    var desc = htmlEl('p', 'dr-desc', '', head);

    var bar = htmlEl('div', 'dr-transport', null, root);
    var playBtn = htmlEl('button', 'dr-play', '', bar);
    playBtn.type = 'button';
    var tempoWrap = htmlEl('label', 'dr-tempo', null, bar);
    htmlEl('span', null, 'Tempo', tempoWrap);
    var tempoIn = document.createElement('input');
    tempoIn.type = 'range'; tempoIn.min = 50; tempoIn.max = 180; tempoIn.value = tempo;
    tempoWrap.appendChild(tempoIn);
    root.getWeeklyPattern = function () { return { title: P.name || 'My groove', instruction: P.desc || P.tip || 'Count aloud, tap one part, then combine the parts.', tracks: JSON.parse(JSON.stringify(P.tracks)), tempo: Number(tempoIn.value), count: P.count || 'auto', sticking: P.sticking || '', grace: P.grace || {}, graceStick: P.graceStick || {}, splits: P.splits || {}, dynamics: P.dynamics, notes: P.notes, swing: P.swing, swingStrength: P.swingStrength, swingUnit: P.swingUnit, meter: P.meter, source: root.closest('section')?.id || 'build' }; };
    var tempoOut = htmlEl('output', 'dr-tempo-out', '', tempoWrap);
    var clickLab = htmlEl('label', 'dr-check', null, bar);
    var clickIn = document.createElement('input'); clickIn.type = 'checkbox';
    clickLab.appendChild(clickIn); htmlEl('span', null, 'Click track', clickLab);
    if (editable) clickLab.remove();                 // the builder's click and count-in are in the workspace settings
    var countLab = htmlEl('label', 'dr-check', null, bar);
    var countIn = document.createElement('input'); countIn.type = 'checkbox'; countIn.checked = !editable;
    countLab.appendChild(countIn); htmlEl('span', null, 'Count-in', countLab);
    if (editable) countLab.remove();
    if (cfg.setKey) {
      var addBtn = htmlEl('button', 'dr-mini dr-add-practice', '+ Add to practice list', bar);
      addBtn.type = 'button';
      addBtn.addEventListener('click', function () { addPracticeItem(cfg.setKey, idx, addBtn); });
    }
    var chipRow = htmlEl('div', 'dr-chip-row', null, root);
    var chips = htmlEl('div', 'dr-chips', null, chipRow);
    chips.setAttribute('aria-hidden', 'true');
    var status = htmlEl('span', 'dr-status', '', chipRow);
    status.setAttribute('aria-live', 'polite');
    var wrap = htmlEl('div', 'dr-staff-wrap', null, root);
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Drum notation, scrolls sideways on small screens');
    var tip = htmlEl('p', 'dr-tip', '', root);
    var grid = null, highlightStep = null;

    if (picker) {
      patterns.forEach(function (pt, i) {
        var b = htmlEl('button', 'dr-pick', pt.name, picker);
        b.type = 'button'; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        b.addEventListener('click', function () { choose(i); });
      });
    }

    function tempoText() { tempoOut.textContent = tempo + (P.meter && R.pulseOf(P.meter) > R.PPQ ? ' BPM (dotted quarter)' : R.isOdd(P.meter) ? ' BPM (quarter note)' : ' BPM'); }

    function buildChips() {
      chips.innerHTML = '';
      view.chipMap = {};
      ORDER.forEach(function (inst) {
        var used = /[^-]/.test(view.L.tracks[inst] || '');
        if (!used && !(inst === 'snare' && P.grace)) return;
        var c = htmlEl('span', 'dr-chip', INST[inst].short, chips);
        view.chipMap[inst] = c;
      });
    }

    /* The staff, and beside it what to play: every hit in the order it sounds, timed in beats of the tempo. */
    function draw() {
      view = renderStaff(P);
      view.length = view.L.ticks / view.L.pulse;
      view.clicks = R.clicks(view.L);
      view.hits = R.events(P, view.L).sort(function (a, b) { return a.at - b.at || ORDER.indexOf(a.lane) - ORDER.indexOf(b.lane); });
      if (P.buzz) view.hits.forEach(function (e) { e.buzz = e.lane === 'snare'; });
      var graced = {};
      view.hits.forEach(function (e) {
        if (!P.grace || !P.grace[e.cell] || R.groupOf(e.lane) === 'feet' || graced[e.cell]) return;
        graced[e.cell] = true; e.grace = P.grace[e.cell];
      });
    }

    function render() {
      wrap.innerHTML = '';
      draw();
      wrap.appendChild(view.svg);
      buildChips();
      title.textContent = P.name;
      desc.textContent = P.desc || '';
      tip.textContent = P.tip || '';
      tip.style.display = P.tip ? '' : 'none';
    }

    function choose(i) {
      stop();
      idx = i; P = patterns[i]; tempo = P.tempo || tempo;
      tempoIn.value = tempo; tempoText();
      if (picker) Array.prototype.forEach.call(picker.children, function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
      render();
    }

    function timeOf(beat) { return anchorTime + (beat - anchorBeat) * beatDur; }

    function strike(ev, t, loop) {
      var lean = R.nudge(P.feel, ev, loop);
      for (var j = 0; j < (ev.grace || 0); j++) kit.hit('snare', t - (ev.grace - j) * 0.036, 0.32 * (ev.gain || 1) * volume);
      for (var z = 1; ev.buzz && z < 6; z++) kit.hit('snare', t + z * 0.026, ev.vel * (0.55 - z * 0.08) * volume);   // the stick bouncing on the head
      kit.hit(ev.lane, t + lean.ms / 1000, ev.vel * lean.gain * volume, editable || cfg.sounds ? soundOf(ev.lane, editable) : undefined);
      queue.push({ t: t, hits: ev.grace && ev.lane !== 'snare' ? [ev.lane, 'snare'] : [ev.lane] });
    }

    /* Everything that falls between the last look and a moment ahead. Working in stretches of time, not step numbers, means the
       beat can be re-cut into triplets while it plays and nothing is skipped or hit twice. */
    function tick() {
      var upTo = anchorBeat + (ctx.currentTime + 0.16 - anchorTime) / beatDur;
      if (upTo <= cursor) return;                      // just after slowing down
      if (upTo > 0) R.between(view.hits, view.length, Math.max(0, cursor), upTo).forEach(function (n) { strike(n.item, timeOf(n.at), n.loop); });
      R.between(view.clicks, view.L.barTicks / view.L.pulse, cursor, upTo).forEach(function (n) {
        if (n.at < 0 || clickIn.checked) click(timeOf(n.at), n.item.beat === 0);
      });
      cursor = upTo;
    }

    function frame() {
      if (!playing) return;
      var lat = (ctx.outputLatency || ctx.baseLatency || 0);
      var now = ctx.currentTime - lat;
      var A = anchorBeat + (now - anchorTime) / beatDur;
      if (A < 0) {
        view.setPlayhead(null);
        var into = A - anchorBeat0, message = countIn.checked ? 'Count-in: ' + Math.max(1, view.clicks.filter(function (c) { return c.at <= into; }).length) : 'Starting';
        if (status.textContent !== message) status.textContent = message;
      } else {
        if (status.textContent !== 'Playing') status.textContent = 'Playing';
        var here = R.writtenTick(view.L, view.swing, (A - Math.floor(A / view.length) * view.length) * view.L.pulse);
        view.setPlayhead(here);
        var cur = R.indexAt(view.L.cols, here + 0.001);
        if (cur !== view.lastStep) {
          if (highlightStep) highlightStep(view.L.cols[cur].t);
          if (view.lastStep !== undefined && view.countEls[view.lastStep]) view.countEls[view.lastStep].classList.remove('is-now');
          if (view.countEls[cur]) view.countEls[cur].classList.add('is-now');
          view.lastStep = cur;
        }
      }
      while (queue.length && queue[0].t - lat <= ctx.currentTime) {
        var q = queue.shift();
        q.hits.forEach(function (inst) {
          var c = view.chipMap[inst];
          if (c) { c.classList.add('is-hit'); setTimeout(function () { c.classList.remove('is-hit'); }, 110); }
        });
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (!ensureAudio()) { status.textContent = 'Audio is not available in this browser.'; return; }
      if (activePlayer && activePlayer !== self) activePlayer.stop();
      activePlayer = self;
      playing = true;
      beatDur = 60 / tempo;
      anchorTime = ctx.currentTime + 0.1;
      anchorBeat = anchorBeat0 = countIn.checked ? -view.L.barTicks / view.L.pulse : 0;
      cursor = anchorBeat; queue = [];
      view.lastStep = undefined;
      playBtn.setAttribute('aria-pressed', 'true');
      playBtn.innerHTML = '<span aria-hidden="true">■</span> Stop';
      wrap.classList.add('is-playing');
      tick();
      timer = setInterval(tick, 25);
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      if (!playing) return;
      playing = false;
      clearInterval(timer); cancelAnimationFrame(raf);
      if (view) {
        view.setPlayhead(null);
        if (view.lastStep !== undefined && view.countEls[view.lastStep]) view.countEls[view.lastStep].classList.remove('is-now');
      }
      status.textContent = '';
      playBtn.setAttribute('aria-pressed', 'false');
      playBtn.innerHTML = '<span aria-hidden="true">▶</span> Play';
      wrap.classList.remove('is-playing');
      if (highlightStep) highlightStep(null);
      if (activePlayer === self) activePlayer = null;
    }

    playBtn.addEventListener('click', function () { if (playing) stop(); else start(); });
    tempoIn.addEventListener('input', function () { setTempo(+tempoIn.value); if (self.onChange) self.onChange(); });
    function setTempo(newTempo) {
      if (playing) {
        var now = ctx.currentTime;
        anchorBeat = anchorBeat + (now - anchorTime) / beatDur;
        anchorTime = now;
        beatDur = 60 / newTempo;
      }
      tempo = newTempo; tempoText();
    }

    /* ---- builder grid (editable mode) ----
       The page plays and draws one beat; drum-workspace.js owns the settings, undo, presets and saving.
       They meet at self.get() / self.put(changes) and self.onChange(label). */
    if (editable) {
      var LANES = ['crash', 'ride', 'hat', 'ohat', 'snare', 'tomHi', 'tomMid', 'tomLo', 'kick', 'pedal'];
      var GC = window.GrooveSheetCore, BASIC = ['hat', 'snare', 'kick'];
      var HOW = desc.textContent || P.desc, EMPTY_TIP = 'The bar is empty, so every beat shows a rest. Add some hits!';
      var GRID_TIP = 'Watch the notation change as you add hits. Kick sits in the bottom space, snare in the middle space, hi-hat above the staff.';
      var meter = P.meter || '4/4', swingOn = !!P.swing, swingAmount = 65, allDrums = false, hit = 'x', byBeat = false, kickApart = false;
      P.meter = meter; P.count = P.count || 'auto';
      P.splits = P.splits || {}; P.feel = P.feel || 'exact';
      // The beat's shape: its meter, how each beat is cut, and the hits. Every edit goes through RhythmEngine and replaces it whole.
      var shape = function () { return { meter: meter, splits: P.splits, tracks: P.tracks }; };
      var reshape = function (next) { meter = P.meter = next.meter; P.splits = next.splits; P.tracks = next.tracks; };
      /* Trying triplets, then sixteenths again, should give the first rhythm back. So as long as no hit has been changed since,
         the next try starts from the rhythm the student wrote, not from the last one the computer squeezed to fit. */
      var origin = null;
      var refit = function (kind, target) {
        var now = shape(), same = origin && origin.kind === kind && JSON.stringify(origin.gave) === JSON.stringify(now), from = same ? origin.from : now;
        var next = kind === 'meter' ? R.setMeter(from, target) : R.regrid(from, meter, target);
        var gave = { meter: next.meter, splits: next.splits, tracks: next.tracks };
        origin = { kind: kind, from: from, gave: gave };
        reshape(gave);
      };
      var changed = function (label) { if (self.onChange) self.onChange(label); };

      var primary = document.createElement('div');
      primary.setAttribute('data-creation-primary', '');
      primary.className = 'dr-desk';
      root.insertBefore(primary, head);
      grid = htmlEl('div', 'dr-grid', null, root);
      var tools = htmlEl('div', 'dr-grid-tools', null, primary);
      var score = htmlEl('div', 'dr-score', null, primary);
      var actions = htmlEl('div', 'dr-grid-tools dr-after-grid', null, primary);
      primary.append(head, bar, tools, score, actions);
      bar.append(status);
      chipRow.remove();                              // the lit column in the grid already shows what is sounding
      score.append(grid, wrap);
      tempoWrap.firstChild.textContent = 'Speed';

      var STARTERS = SETS.beats;
      var starterSel = htmlEl('select', 'dr-starter', null, tools);
      starterSel.setAttribute('aria-label', 'Load a starter beat');
      htmlEl('option', '', 'Try a starter beat…', starterSel).value = '';
      STARTERS.forEach(function (b, i) { htmlEl('option', '', b.name, starterSel).value = i; });
      starterSel.addEventListener('change', function () {
        var g = STARTERS[+starterSel.value];
        if (starterSel.value === '' || !g) return;
        starterSel.value = '';
        self.put(window.DrumWorkspaceCore.fromGroove(g));
        changed('Load “' + g.name + '”');
      });
      var strength = htmlEl('div', 'dr-strength', null, tools);
      strength.setAttribute('role', 'group');
      strength.setAttribute('aria-label', 'How hard to hit');
      [['x', '●', 'Normal'], ['X', '>', 'Loud'], ['g', '·', 'Quiet']].forEach(function (item) {
        var b = htmlEl('button', 'dr-strength-btn', null, strength);
        b.type = 'button'; b.setAttribute('data-hit', item[0]);
        b.setAttribute('aria-pressed', String(item[0] === hit));
        htmlEl('span', 'dr-strength-mark on-' + item[0], item[1], b).setAttribute('aria-hidden', 'true');
        htmlEl('span', '', item[2], b);
        b.addEventListener('click', function () {
          hit = item[0];
          Array.prototype.forEach.call(strength.children, function (n) { n.setAttribute('aria-pressed', String(n === b)); });
        });
      });
      var parts = htmlEl('select', 'dr-parts', null, tools);
      parts.setAttribute('aria-label', 'How each beat is cut up');
      var more = htmlEl('button', 'dr-mini', 'More drums', tools);
      more.type = 'button';
      more.addEventListener('click', function () { self.put({ allDrums: !allDrums }); changed(); });

      var sheetBtn = htmlEl('button', 'dr-mini dr-mini-primary', '+ Add to homework sheet', actions); sheetBtn.type = 'button';
      var sheetLink = htmlEl('a', 'dr-sheet-link', 'Open the homework sheet', actions); sheetLink.href = '#drSheet';
      // The same code a homework link carries, so triplets, meter and swing all go with it.
      var labLink = htmlEl('a', 'dr-sheet-link', 'Open in Music Lab ↗', actions);
      var aimLab = function () { labLink.href = '../../../music-lab.html' + GC.hashFor({ meter: meter, splits: P.splits, tracks: P.tracks, tempo: tempo, swing: P.swing ? swingAmount : 0, swingUnit: P.swingUnit }); };
      labLink.addEventListener('pointerdown', aimLab); labLink.addEventListener('focus', aimLab);

      htmlEl('span', 'dr-grid-hint', 'Swipe sideways for more beats.', grid);
      var table = htmlEl('div', 'dr-grid-table', null, grid);
      table.setAttribute('role', 'group');
      table.setAttribute('aria-description', 'Use arrow keys to move and Space to change a hit.');
      var heard = null, cellEls = {}, cntEls = [], splitSels = { hands: [], feet: [] }, built = '';
      highlightStep = function (tick) {
        LANES.forEach(function (id) {
          var list = view.L.cells[R.groupOf(id)], was = heard === null ? -1 : R.indexAt(list, heard), now = tick === null ? -1 : R.indexAt(list, tick);
          if (was === now) return;
          if (cellEls[id][was]) cellEls[id][was].classList.remove('dr-current');
          if (cellEls[id][now]) cellEls[id][now].classList.add('dr-current');
        });
        heard = tick;
      };
      var splitName = function (size, n) { return R.SPLIT_NAMES[size][n]; };
      var cap = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
      var cut = function (groups, beat, n) {
        refit('split', R.setSplit(shape(), groups, beat, n).splits);
        commit();
        var name = splitName(R.sizesOf(meter)[beat || 0], n);
        changed(beat === null ? 'Every beat in ' + name : cap(name) + ' on beat ' + (beat + 1) + (groups.length > 1 ? '' : groups[0] === 'feet' ? ' (kick)' : ' (hands)'));
      };
      /* One row of the grid: a name, then a box per beat. The boxes are the same width in every row, so three parts and four parts of
         one beat line up exactly as they sound. */
      var addRow = function (cls, name) {
        var row = htmlEl('div', 'dr-grid-row' + (cls ? ' ' + cls : ''), null, table);
        htmlEl('span', 'dr-lane-name', name, row);
        return row;
      };
      var addBeat = function (row, n) { var box = htmlEl('div', 'dr-beat', null, row); box.style.setProperty('--dr-n', n); return box; };
      var addSplitRow = function (L, g, name) {
        var row = addRow('dr-split-row', name);
        splitSels[g] = L.beats.map(function (b) {
          var sel = htmlEl('select', 'dr-split', null, addBeat(row, 1));
          sel.setAttribute('aria-label', 'Beat ' + (b.i + 1) + (g === 'feet' ? ', kick' : '') + ': cut into');
          sel.dataset.at = 'split:' + g + ':' + b.i;
          R.SPLITS[b.size].forEach(function (n) { htmlEl('option', null, n + ' · ' + splitName(b.size, n), sel).value = n; });
          sel.addEventListener('change', function () { cut(kickApart ? [g] : R.GROUPS, b.i, +sel.value); });
          return sel;
        });
        splitSels[g].row = row;
      };
      var addLane = function (L, inst) {
        var g = R.groupOf(inst), row = addRow('', INST[inst].short), box = null;
        cellEls[inst] = L.cells[g].map(function (c, i) {
          var b = L.beats[c.beat];
          if (!c.sub) box = addBeat(row, b[g]);
          var cell = htmlEl('button', 'dr-cell', '', box);
          cell.type = 'button';
          cell.dataset.at = inst + ':' + c.t;
          cell.tabIndex = -1;
          cell.addEventListener('focus', function () {
            var last = table.querySelector('.dr-cell[tabindex="0"]');
            if (last) last.tabIndex = -1;
            cell.tabIndex = 0;
          });
          cell.addEventListener('keydown', function (e) {
            if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)) return;
            e.preventDefault();
            var list = cellEls[inst], next;
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              var rows = LANES.filter(function (id) { return !cellEls[id][0].closest('.dr-grid-row').hidden; });
              var to = rows[rows.indexOf(inst) + (e.key === 'ArrowUp' ? -1 : 1)];
              if (to) next = cellEls[to][R.indexAt(view.L.cells[R.groupOf(to)], c.t)];
            } else next = list[e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : i + (e.key === 'ArrowLeft' ? -1 : 1)];
            if (next) next.focus();
          });
          cell.addEventListener('click', function () {
            var old = (view.L.tracks[inst] || '')[i] || '-', ch = old !== '-' && (hit === 'x' || old === hit) ? '-' : hit;
            reshape(R.setHit(shape(), inst, i, ch));
            if (VEL[ch] && !playing) hitNow(inst, VEL[ch], soundOf(inst, true));
            commit();
            changed();
          });
          return cell;
        });
      };
      // The grid is rebuilt only when its shape changes; a new hit just repaints it.
      var build = function (L) {
        var key = JSON.stringify([meter, P.splits]);
        if (key === built) return;
        built = key; heard = null;
        var at = table.contains(document.activeElement) ? document.activeElement.dataset.at : null, entry = table.querySelector('.dr-cell[tabindex="0"]');
        var home = (entry && entry.dataset.at || 'hat:0').split(':');
        table.replaceChildren();
        table.style.setProperty('--dr-beats', L.beats.map(function (b) {
          var n = Math.max(b.size, b.hands, b.feet);
          return 'minmax(calc(' + n + ' * var(--dr-cell) + ' + (n - 1) + ' * var(--dr-gap)), ' + n + 'fr)';
        }).join(' '));
        table.setAttribute('aria-label', meter + ' drum grid, ' + L.beats.length + ' beats');
        addSplitRow(L, 'hands', 'Beat in');
        var hdr = addRow('dr-grid-head', ''), box = null;
        // The header uses the hands' parts and the staff's own labels, so what you click is what you count.
        cntEls = L.cells.hands.map(function (c) {
          if (!c.sub) box = addBeat(hdr, L.beats[c.beat].hands);
          return htmlEl('span', 'dr-grid-cnt' + (c.sub ? '' : ' is-beat'), '', box);
        });
        LANES.forEach(function (inst) { if (inst === 'kick') addSplitRow(L, 'feet', 'Kick in'); addLane(L, inst); });
        cellEls[home[0]][R.indexAt(L.cells[R.groupOf(home[0])], +home[1])].tabIndex = 0;
        if (!at) return;
        var again = table.querySelector('[data-at="' + at + '"]') || table.querySelector('.dr-cell[tabindex="0"]');
        if (again) again.focus({ preventScroll: true });
      };
      var paintGrid = function (L) {
        var labels = L.cols.reduce(function (out, c, i) { if (c.hands >= 0) out[c.hands] = view.countEls[i] ? view.countEls[i].textContent : null; return out; }, []);
        cntEls.forEach(function (el, i) { el.textContent = labels[i] == null ? '·' : labels[i]; el.classList.toggle('is-skipped', labels[i] == null); });
        LANES.forEach(function (inst) {
          var g = R.groupOf(inst), on = L.tracks[inst] || '';
          cellEls[inst].forEach(function (c, i) {
            var ch = on[i] || '-', at = L.cells[g][i], b = L.beats[at.beat];
            c.className = 'dr-cell' + (at.sub ? '' : ' is-beat') + (ch === '-' ? '' : ' on-' + ch) + (heard !== null && R.indexAt(L.cells[g], heard) === i ? ' dr-current' : '');
            c.setAttribute('aria-pressed', String(ch !== '-'));
            c.textContent = ch === 'X' ? '>' : ch === 'g' ? '·' : ch === 'x' ? '●' : '';
            c.setAttribute('aria-label', INST[inst].short + ', beat ' + (at.beat + 1) + ', part ' + (at.sub + 1) + ' of ' + b[g] + ', ' + (ch === '-' ? 'off' : ch === 'x' ? 'on' : ch === 'X' ? 'accent' : 'ghost'));
          });
        });
      };
      /* "How each beat is cut up": one choice for the whole bar, or a menu over every beat. */
      parts.addEventListener('change', function () {
        byBeat = parts.value === 'each' || parts.value === 'apart';
        kickApart = parts.value === 'apart';
        if (!byBeat) cut(R.GROUPS, null, +parts.value); else commit();
      });
      var paintParts = function (L) {
        var uneven = L.beats.some(function (b) { return b.hands !== b.feet; }), size = L.beats[0].size, n = L.beats[0].hands;
        var whole = L.beats.every(function (b) { return b.size === size && b.hands === n && b.feet === n; }), odd = L.beats.some(function (b) { return b.size !== size; });
        if (uneven) kickApart = true;
        if (!whole && !(odd && !Object.keys(P.splits).length)) byBeat = true;
        var options = (odd ? [[4, 'Beats in sixteenths']] : R.SPLITS[size].map(function (k) { return [k, 'Beats in ' + splitName(size, k) + ' (' + k + ')']; }))
          .concat([['each', 'Choose beat by beat'], ['apart', 'Hands and kick apart']]);
        if (parts.dataset.for !== String(odd || size)) {
          parts.dataset.for = String(odd || size);
          parts.replaceChildren();
          options.forEach(function (o) { htmlEl('option', null, o[1], parts).value = o[0]; });
        }
        parts.value = byBeat ? (kickApart ? 'apart' : 'each') : String(odd ? 4 : n);
        splitSels.hands.row.hidden = !byBeat;
        splitSels.feet.row.hidden = !byBeat || !kickApart;
        splitSels.hands.row.firstChild.textContent = kickApart ? 'Hands in' : 'Beat in';
        R.GROUPS.forEach(function (g) { splitSels[g].forEach(function (sel, i) { sel.value = L.beats[i][g]; }); });
      };
      var showRows = function () {
        LANES.forEach(function (id) { cellEls[id][0].closest('.dr-grid-row').hidden = !allDrums && BASIC.indexOf(id) < 0 && !P.tracks[id]; });
        var entry = table.querySelector('.dr-cell[tabindex="0"]');
        if (entry && entry.closest('.dr-grid-row').hidden) { entry.tabIndex = -1; cellEls.hat[0].tabIndex = 0; }
        more.textContent = allDrums ? 'Fewer drums' : 'More drums';
        more.setAttribute('aria-pressed', String(allDrums));
      };
      // Draw P: notation, grid and rows. Playback reads the new bar from its next note.
      var commit = function () {
        P.swingStrength = swingAmount;
        P.swing = swingOn && swingAmount > 0 && !/\/8$/.test(meter);
        draw();
        view.lastStep = undefined;
        build(view.L);
        paintGrid(view.L);
        paintParts(view.L);
        showRows();
        wrap.replaceChildren(view.svg);
        buildChips();
        aimLab();
        var empty = !Object.keys(P.tracks).length, known = STARTERS.filter(function (b) { return b.name === P.name; })[0];
        if (empty) view.svg.setAttribute('aria-label', 'Empty bar of drum notation');
        title.textContent = P.name || 'Your groove';
        tip.textContent = empty ? EMPTY_TIP : known ? known.desc : GRID_TIP;
        tip.style.display = '';
      };

      self.bar = bar; self.root = root;
      self.get = function () {
        return { name: P.name || '', meter: meter, tempo: tempo, swing: swingOn, swingAmount: swingAmount, swingUnit: P.swingUnit || 'eighth',
          feel: P.feel, splits: JSON.parse(JSON.stringify(P.splits)), tracks: JSON.parse(JSON.stringify(P.tracks)),
          click: clickIn.checked, countIn: countIn.checked, count: P.count, allDrums: allDrums };
      };
      /** Puts these values in place and leaves the rest. The groove keeps playing unless its bar changes length. */
      self.put = function (next) {
        var to = next.meter === undefined ? meter : next.meter;
        if (to !== meter) stop();
        if (next.tracks) {
          var splits = R.cleanSplits(next.splits || (to === meter ? P.splits : {}), to);
          reshape({ meter: to, splits: splits, tracks: GC.cleanTracks(next.tracks, to, splits) });
          if (!Object.keys(splits).length) byBeat = kickApart = false;
        } else if (to !== meter) refit('meter', to);
        if (next.name !== undefined) P.name = next.name;
        if (next.count !== undefined) P.count = next.count;
        if (next.swing !== undefined) swingOn = next.swing;
        if (next.swingAmount !== undefined) swingAmount = next.swingAmount;
        if (next.swingUnit !== undefined) P.swingUnit = next.swingUnit;
        if (next.feel !== undefined) P.feel = next.feel;
        if (next.click !== undefined) clickIn.checked = next.click;
        if (next.countIn !== undefined) countIn.checked = next.countIn;
        if (next.allDrums !== undefined) allDrums = next.allDrums;
        commit();
        if (next.tempo !== undefined) { tempoIn.value = next.tempo; setTempo(+tempoIn.value); } else tempoText();
      };

      sheetBtn.addEventListener('click', function () {
        var store = GC.createStore(window.localStorage);
        if (!Object.keys(P.tracks).length) { flashButton(sheetBtn, 'Add some hits first'); return; }
        store.addPattern({ meter: meter, splits: P.splits, swing: P.swing ? swingAmount : 0, swingUnit: P.swingUnit, feel: P.feel, tracks: P.tracks, tempo: tempo, count: P.count, title: P.name || 'Groove ' + (store.sheet().patterns.length + 1) });
        var sh = store.sheet();
        flashButton(sheetBtn, store.persistent ? '✓ Added (' + sh.patterns.length + ' on ' + (sh.student ? sh.student + '’s' : 'the') + ' sheet)' : 'Could not save: this browser blocks storage');
        window.dispatchEvent(new Event('groove-sheet-changed'));
        if (store.persistent) window.dispatchEvent(new Event('groove-sheet-added'));
      });
      // "Load in builder" on a sheet card sends the groove back up here to edit.
      window.addEventListener('groove-sheet-load', function (e) {
        var d = e.detail || {};
        stop();
        self.put(Object.assign(window.DrumWorkspaceCore.fromGroove(Object.assign({ tempo: tempo }, d, { name: d.title || '' })), { count: d.count || 'auto' }));
        changed('Open “' + (d.title || 'Groove') + '”');
        root.scrollIntoView({ block: 'start', behavior: 'smooth' });
      });
    }

    tempoText();
    playBtn.innerHTML = '<span aria-hidden="true">▶</span> Play';
    playBtn.setAttribute('aria-pressed', 'false');
    if (editable) self.put({}); else render();
    // drum-exercises.js keeps one player and swaps its pattern and tempo.
    self.load = function (pattern) { patterns = [pattern]; choose(0); };
    self.setTempo = function (t) { tempoIn.value = t; tempoIn.dispatchEvent(new Event('input')); };
    self.tempo = function () { return tempo; };
    return self;
  }

  /* -------------------------------------------------- meter / count-in trainer */
  var METERS = [
    { key: '4-4', label: '4/4', top: 4, bottom: 4, type: 'simple', beats: 4,
      desc: 'Four quarter-note beats per bar — count “1 2 3 4”. The default meter for most pop, rock and hip-hop.' },
    { key: '3-4', label: '3/4', top: 3, bottom: 4, type: 'simple', beats: 3,
      desc: 'Three quarter-note beats per bar — count “1 2 3”. Waltzes and many ballads.' },
    { key: '2-4', label: '2/4', top: 2, bottom: 4, type: 'simple', beats: 2,
      desc: 'Two quarter-note beats per bar — count “1 2”. Marches and polkas.' },
    { key: 'cut', label: 'Cut time', top: 2, bottom: 2, type: 'simple', beats: 2,
      desc: 'Alla breve: the same length bar as 4/4, but felt in two half-note beats instead of four quarter-note beats — count “1 2”, twice as fast a feel at the same tempo number.' },
    { key: '5-4', label: '5/4', top: 5, bottom: 4, type: 'simple', beats: 5, accent: [3, 2],
      desc: 'Five quarter-note beats, usually felt as a group of three plus a group of two — count “1 2 3 4 5”, leaning on beats 1 and 4. (Think “Take Five”.)' },
    { key: '6-8', label: '6/8', top: 6, bottom: 8, type: 'compound', groups: [3, 3],
      desc: 'Two dotted-quarter beats, each split into three eighth notes — count “1 & a 2 & a”.' },
    { key: '9-8', label: '9/8', top: 9, bottom: 8, type: 'compound', groups: [3, 3, 3],
      desc: 'Three dotted-quarter beats, each split into three eighth notes — count “1 & a 2 & a 3 & a”. A waltz where every beat has a lilt.' },
    { key: '12-8', label: '12/8', top: 12, bottom: 8, type: 'compound', groups: [3, 3, 3, 3],
      desc: 'Four dotted-quarter beats, each split into three eighth notes — count “1 & a 2 & a 3 & a 4 & a”. The classic 12/8 blues-shuffle meter.' },
    { key: '5-8', label: '5/8', top: 5, bottom: 8, type: 'compound', groups: [3, 2],
      desc: 'An uneven meter: one group of three eighth notes and one of two — count “1 2 3 4 5”, leaning on 1 and 4.' },
    { key: '7-8', label: '7/8', top: 7, bottom: 8, type: 'compound', groups: [2, 2, 3],
      desc: 'An irregular meter built from two two-note groups and one three-note group — count “1 2 3 4 5 6 7”, leaning on beats 1, 3 and 5 (“ONE two ONE two ONE two three”).' }
  ];

  function meterPulses(m) { return m.type === 'compound' ? m.groups.reduce(function (a, b) { return a + b; }, 0) : m.beats; }

  function meterGroupOf(m, i) {
    var pos = i, g = 0;
    while (pos >= m.groups[g]) { pos -= m.groups[g]; g++; }
    return { group: g, pos: pos };
  }

  function meterLabel(m, i) {
    if (m.type !== 'compound') return '' + (i + 1);
    var loc = meterGroupOf(m, i), uniform3 = m.groups.every(function (x) { return x === 3; });
    if (!uniform3) return '' + (i + 1);
    return loc.pos === 0 ? '' + (loc.group + 1) : (loc.pos === 1 ? '&' : 'a');
  }

  function meterIsAccent(m, i) {
    if (m.type !== 'compound') {
      var accents = m.accent || [m.beats], pos = 0;
      for (var g = 0; g < accents.length; g++) { if (i === pos) return true; pos += accents[g]; }
      return false;
    }
    return meterGroupOf(m, i).pos === 0;
  }

  function initMeterTrainer() {
    var picker = document.getElementById('drMeterPicker');
    var sigEl = document.getElementById('drMeterSig');
    var descEl = document.getElementById('drMeterDesc');
    var rowEl = document.getElementById('drMeterRow');
    var sayEl = document.getElementById('drMeterSay');
    var playBtn = document.getElementById('drMeterPlay');
    var tempoIn = document.getElementById('drMeterTempo');
    var tempoOut = document.getElementById('drMeterTempoOut');
    if (!picker || !rowEl || !playBtn || !tempoIn) return;

    var meter = METERS[0], tempo = +tempoIn.value;
    var cellEls = [], total = 4, playing = false, timer = 0, raf = 0;
    var anchorTime = 0, nextPulse = 0, pulseDur = 0.5, queue = [];
    var self = { stop: stop };
    allPlayers.push(self);

    function render() {
      sigEl.innerHTML = '<b>' + meter.top + '</b><b>' + meter.bottom + '</b>';
      descEl.textContent = meter.desc;
      rowEl.innerHTML = ''; cellEls = [];
      total = meterPulses(meter);
      var labels = [];
      for (var i = 0; i < total; i++) {
        var cell = document.createElement('span');
        var lab = meterLabel(meter, i);
        labels.push(lab);
        cell.className = 'dr-meter-cell' + (meterIsAccent(meter, i) ? ' is-accent' : '');
        cell.textContent = lab;
        rowEl.appendChild(cell);
        cellEls.push(cell);
      }
      sayEl.textContent = 'Say: ' + labels.join('  ');
    }

    function buildPicker() {
      picker.innerHTML = '';
      METERS.forEach(function (m, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'dr-pick'; b.textContent = m.label;
        b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        b.addEventListener('click', function () {
          stop(); meter = m;
          Array.prototype.forEach.call(picker.children, function (btn, j) { btn.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
          render();
        });
        picker.appendChild(b);
      });
    }

    function tick() {
      var horizon = ctx.currentTime + 0.14;
      while (anchorTime + nextPulse * pulseDur < horizon) {
        var t = anchorTime + nextPulse * pulseDur, idx = nextPulse % total;
        click(t, idx === 0 ? 'strong' : (meterIsAccent(meter, idx) ? 'mid' : 'weak'));
        queue.push({ t: t, idx: idx });
        nextPulse++;
      }
    }
    function frame() {
      if (!playing) return;
      while (queue.length && queue[0].t <= ctx.currentTime) {
        var q = queue.shift();
        cellEls.forEach(function (c, i) { c.classList.toggle('is-now', i === q.idx); });
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (!ensureAudio()) return;
      if (activePlayer && activePlayer !== self) activePlayer.stop();
      activePlayer = self;
      playing = true;
      var mainBeatDur = 60 / tempo;
      pulseDur = meter.type === 'compound' ? mainBeatDur / 3 : mainBeatDur;
      anchorTime = ctx.currentTime + 0.08;
      nextPulse = 0; queue = [];
      playBtn.innerHTML = '<span aria-hidden="true">■</span> Stop';
      playBtn.setAttribute('aria-pressed', 'true');
      tick(); timer = setInterval(tick, 25); raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (!playing) return;
      playing = false;
      clearInterval(timer); cancelAnimationFrame(raf);
      cellEls.forEach(function (c) { c.classList.remove('is-now'); });
      playBtn.innerHTML = '<span aria-hidden="true">▶</span> Play';
      playBtn.setAttribute('aria-pressed', 'false');
      if (activePlayer === self) activePlayer = null;
    }

    playBtn.addEventListener('click', function () { if (playing) stop(); else start(); });
    tempoIn.addEventListener('input', function () {
      tempo = +tempoIn.value; tempoOut.textContent = tempo + ' BPM';
      if (playing) {
        var mainBeatDur = 60 / tempo, nextDur = meter.type === 'compound' ? mainBeatDur / 3 : mainBeatDur;
        // Keep the next unscheduled pulse where it was: re-anchor so anchorTime + nextPulse * pulseDur
        // is unchanged. Changing pulseDur alone fired a burst of past-due clicks (faster) or went
        // silent for a minute and a half (slower).
        anchorTime += nextPulse * (pulseDur - nextDur);
        pulseDur = nextDur;
      }
    });
    tempoOut.textContent = tempo + ' BPM';
    buildPicker();
    render();
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden) stopAll(); });
  window.addEventListener('pagehide', stopAll);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !e.target.closest('dialog, [role=dialog]')) stopAll(); });

  /* ---------------------------------------------------------- volume (its slider is in the workspace settings) */
  function initVolume() {
    var volIn = document.getElementById('drVolume');
    if (volIn) volIn.addEventListener('input', function () { volume = Number(volIn.value) / 100; });
  }

  /* ------------------------------------------------- shared instrument pathway */
  // Finishing a stage's capstone activity ticks that stage on the pathway (instrument-pathway.js).
  function markPathStep(stage) { if (window.InstrumentPathway) window.InstrumentPathway.complete(stage); }

  /* ---------------------------------------------------- collapsible chapters */
  function initChapters() {
    var chapterIcons = { anatomy: '🥁', setup: '🪑', notation: '🎼', beats: '🎧', perform: '🎯', rudiments: '🥢', fills: '⚡', mics: '🎙️', build: '🧩', check: '✅' };
    var sections = Array.prototype.slice.call(document.querySelectorAll('.lesson-section'));
    function setExpanded(section, expanded, moveFocus) {
      var button = section.querySelector('.dr-chapter-toggle');
      var content = section.querySelector('.section-content');
      if (!button || !content) return;
      button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      button.querySelector('.dr-chapter-action').textContent = expanded ? 'Collapse chapter' : 'Expand chapter';
      content.hidden = !expanded;
      section.classList.toggle('is-collapsed', !expanded);
      if (!expanded) stopAll();
      if (moveFocus) button.focus();
    }
    function chapterForHash(hash) {
      if (!hash || hash === '#') return null;
      var target;
      try { target = document.querySelector(hash); } catch (e) { return null; }
      if (!target) return null;
      if (target.classList.contains('ip-sign')) target = target.nextElementSibling;   // a pathway stage signpost sits just before its chapter
      if (!target) return null;
      return target.classList.contains('lesson-section') ? target : target.closest('.lesson-section');
    }
    sections.forEach(function (section) {
      var label = section.querySelector('.section-label'), content = section.querySelector('.section-content');
      if (!label || !content) return;
      var number = label.querySelector('span') ? label.querySelector('span').textContent : '';
      var category = label.querySelector('p') ? label.querySelector('p').textContent : 'Chapter';
      var heading = content.querySelector('h2');
      var title = heading ? heading.textContent : category;
      if (!content.id) content.id = section.id + '-content';
      label.innerHTML = '';
      var button = htmlEl('button', 'dr-chapter-toggle', null, label);
      button.type = 'button'; button.setAttribute('aria-controls', content.id); button.setAttribute('aria-expanded', 'false');
      htmlEl('span', 'dr-chapter-number', number, button);
      var icon = htmlEl('span', 'dr-chapter-emoji', chapterIcons[section.id] || '🎵', button);
      icon.setAttribute('aria-hidden', 'true');
      var copy = htmlEl('span', 'dr-chapter-copy', null, button);
      htmlEl('span', 'dr-chapter-kicker', (/^\d+$/.test(number) ? 'Chapter ' + number : 'Studio') + ' · ' + category, copy);
      htmlEl('span', 'dr-chapter-title', title, copy);
      htmlEl('span', 'dr-chapter-action', 'Expand chapter', button);
      section.classList.add('dr-chapter', 'is-collapsed');
      content.hidden = true;
      button.addEventListener('click', function () { setExpanded(section, button.getAttribute('aria-expanded') !== 'true', false); });
    });
    function openHashChapter() {
      var section = chapterForHash(window.location.hash);
      if (section) setExpanded(section, true, false);
    }
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="#"]');
      if (!link) return;
      var section = chapterForHash(link.getAttribute('href'));
      if (section) setExpanded(section, true, false);
    });
    window.addEventListener('hashchange', openHashChapter);
    openHashChapter();
  }

  /* ------------------------------------------- funky rhythm ladder (a method-book page) */
  /* Modelled on the classic funk primers: the hands keep one fixed pattern, each rung changes
     exactly one thing, exercises are numbered straight through, and every caption is written
     from the notes themselves, so a label can never describe a groove it isn't. */
  var FUNK_HAT8 = [0, 2, 4, 6, 8, 10, 12, 14];
  var FUNK_RUNGS = [
    { title: 'Eighth-note bass drum', stays: 'hi-hat on every eighth note, snare on 2 and 4.',
      changes: 'the bass drum, on eighth notes only, so every kick lands with a hi-hat stroke.',
      count: 'eighth', vary: 'kick',
      lines: [[0, 8], [0, 2, 8], [0, 8, 10], [0, 10], [0, 6, 8], [0, 8, 14], [0, 2, 10], [0, 6, 10], [0, 8, 10, 14], [0, 2, 6, 8], [0, 6, 10, 14], [0, 2, 8, 10, 14]] },
    { title: 'Sixteenth-note bass drum', stays: 'the hands: eighth-note hi-hat, snare on 2 and 4.',
      changes: 'one kick moves between two hi-hat strokes, onto an “a” (it leads into the next beat) or an “e” (it comes just after one).',
      count: 'sixteenth', vary: 'kick',
      lines: [[0, 7, 8], [0, 8, 15], [0, 3, 8], [0, 8, 11], [0, 1, 8], [0, 8, 9], [0, 5, 8], [0, 8, 13], [0, 7, 10], [0, 2, 7, 10], [0, 2, 10, 13], [0, 2, 7, 10, 13]] },
    { title: 'Ghost notes', stays: 'eighth-note hi-hat, snare on 2 and 4, and the bass drum from exercise 4 (1 and the “&” of 3).',
      changes: 'quiet left-hand ghost notes, drawn in brackets: one per line until the last two.',
      count: 'sixteenth', vary: 'ghost', kick: [0, 10],
      lines: [[6], [14], [7], [15], [3], [11], [9], [1], [13], [5], [7, 15], [3, 7, 11, 15]] },
    { title: 'Open hi-hat', stays: 'snare on 2 and 4 and the bass drum from exercise 4.',
      changes: 'which “&” the hi-hat opens on (the little circle). The next hi-hat stroke closes it: press the foot down as the stick lands.',
      count: 'eighth', vary: 'open', kick: [0, 10],
      lines: [[14], [6], [2], [10], [6, 14], [2, 10], [2, 6], [10, 14], [2, 14], [6, 10], [2, 6, 10], [2, 6, 10, 14]] },
    { title: 'Sixteenth-note hi-hat', stays: 'the right hand plays all sixteen sixteenths on the hi-hat; snare on 2 and 4.',
      changes: 'the bass drum: the twelve patterns of rung 2 in the same order. Now every kick lines up with a stick stroke.',
      count: 'sixteenth', vary: 'kick', hat16: true, from: 1 },
    { title: 'Put it together', stays: 'nothing new: every line is built only from parts you have already played.',
      changes: 'the parts combine. Each caption names the exercises it borrows from.',
      count: 'sixteenth', combos: [
        { kick: 21, ghost: [28] }, { kick: 21, ghost: [29, 30] }, { kick: 7, ghost: [35] }, { kick: 21, open: [37] },
        { kick: 21, ghost: [29], open: [37] }, { kick: 22, ghost: [28], open: [38] }, { kick: 16, ghost: [27], open: [37] },
        { kick: 24, ghost: [29, 30], open: [37] }] }
  ];
  var FUNK_FEELS = {   // where each sixteenth of a beat falls, as a fraction of the beat (5th entry = next beat)
    straight: [0, 0.25, 0.5, 0.75, 1],
    swing16: [0, 1 / 3, 0.5, 5 / 6, 1]   // swung sixteenths: "e" and "a" late (2:1), the "&" stays on the eighth
  };
  var FUNK_TEMPOS = [60, 72, 84, 96];

  function funkCountName(k) {
    var beat = Math.floor(k / 4) + 1, rem = k % 4;
    return rem === 0 ? String(beat) : ['', '“e”', '“&”', '“a”'][rem] + ' of ' + beat;
  }
  function funkListNames(steps) { return steps.map(funkCountName).join(' · '); }

  /* Every exercise as { n, rung, kick, ghost, open, hat16, caption, pattern }. Pure data, built once. */
  function buildFunkLadder() {
    var all = [], n = 0;
    function make(rung, parts, caption) {
      var hat = blankSteps(), ohat = blankSteps(), snare = blankSteps(), kick = blankSteps();
      (parts.hat16 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] : FUNK_HAT8).forEach(function (i) { hat[i] = 'x'; });
      parts.open.forEach(function (i) { hat[i] = '-'; ohat[i] = 'x'; });
      snare[4] = snare[12] = 'x';
      parts.ghost.forEach(function (i) { snare[i] = 'g'; });
      parts.kick.forEach(function (i) { kick[i] = 'x'; });
      n++;
      var ex = { n: n, rung: rung, kick: parts.kick, ghost: parts.ghost, open: parts.open, hat16: !!parts.hat16, caption: caption,
        pattern: { name: 'Exercise ' + n, count: FUNK_RUNGS[rung].count,
          tracks: { hat: hat.join(''), ohat: ohat.join(''), snare: snare.join(''), kick: kick.join('') } } };
      all.push(ex);
      return ex;
    }
    function byNumber(num) { return all[num - 1]; }
    function union(nums, key) {
      var set = {};
      nums.forEach(function (num) { byNumber(num)[key].forEach(function (i) { set[i] = true; }); });
      return Object.keys(set).map(Number).sort(function (a, b) { return a - b; });
    }
    FUNK_RUNGS.forEach(function (R, r) {
      if (R.combos) {
        R.combos.forEach(function (c) {
          var ghost = union(c.ghost || [], 'ghost'), open = union(c.open || [], 'open'), from = ['Kick of #' + c.kick];
          if (c.ghost) from.push((ghost.length > 1 ? 'ghosts of #' : 'ghost of #') + c.ghost.join(' and #'));
          if (c.open) from.push('open hi-hat of #' + c.open.join(' and #'));
          make(r, { kick: byNumber(c.kick).kick, ghost: ghost, open: open }, from.join(' + ') + '.');
        });
        return;
      }
      var lines = R.from !== undefined ? all.filter(function (ex) { return ex.rung === R.from; }).map(function (ex) { return ex.kick; }) : R.lines;
      lines.forEach(function (steps, i) {
        var parts = { kick: R.kick || [], ghost: [], open: [], hat16: R.hat16 };
        parts[R.vary] = steps;
        var cap = { kick: 'Kick on ', ghost: 'Ghost on ', open: 'Hi-hat opens on ' }[R.vary] + funkListNames(steps);
        if (R.from !== undefined) cap += ' (the kick of #' + (all.filter(function (ex) { return ex.rung === R.from; })[i].n) + ')';
        make(r, parts, cap + '.');
      });
    });
    return all;
  }
  function blankSteps() { return '----------------'.split(''); }

  function initFunkLadder() {
    var root = document.getElementById('drFunkLab'), page = document.getElementById('drFunkPage');
    if (!root || !page) return;
    var feel = document.getElementById('drFunkFeel'), tempo = document.getElementById('drFunkTempo');
    var tempoOut = document.getElementById('drFunkTempoOut'), repeatSel = document.getElementById('drFunkRepeats');
    var playPageBtn = document.getElementById('drFunkPlayPage'), status = document.getElementById('drFunkStatus');
    var rungsEl = document.getElementById('drFunkRungs'), ruleEl = document.getElementById('drFunkRule');
    var printRoot = document.getElementById('drFunkPrint');
    var LADDER = buildFunkLadder(), rung = 0, lines = [];
    var playing = false, timer = 0, raf = 0, seq = [], bar = 0, step = 0, nextTime = 0, endTime = 0, queue = [], shown = null, playBtn = null;
    var self = { stop: function () { stop(); } };
    allPlayers.push(self);

    function exercisesOf(r) { return LADDER.filter(function (ex) { return ex.rung === r; }); }
    function span(r) { var exs = exercisesOf(r); return exs[0].n + '–' + exs[exs.length - 1].n; }

    FUNK_RUNGS.forEach(function (R, r) {
      var b = htmlEl('button', 'dr-funk-rung', null, rungsEl);
      b.type = 'button'; b.setAttribute('aria-pressed', r === 0 ? 'true' : 'false');
      htmlEl('b', null, 'Rung ' + (r + 1), b); htmlEl('span', null, R.title, b); htmlEl('small', null, '#' + span(r), b);
      b.addEventListener('click', function () { showRung(r); });
    });

    function showRung(r) {
      stop(); rung = r; lines = [];
      Array.prototype.forEach.call(rungsEl.children, function (b, j) { b.setAttribute('aria-pressed', j === r ? 'true' : 'false'); });
      var R = FUNK_RUNGS[r];
      ruleEl.innerHTML = '';
      htmlEl('strong', null, 'Rung ' + (r + 1) + ': ' + R.title + ' (exercises ' + span(r) + ')', ruleEl);
      var p1 = htmlEl('p', null, null, ruleEl); htmlEl('b', null, 'Stays the same: ', p1); p1.appendChild(document.createTextNode(R.stays));
      var p2 = htmlEl('p', null, null, ruleEl); htmlEl('b', null, 'Changes: ', p2); p2.appendChild(document.createTextNode(R.changes));
      page.innerHTML = '';
      exercisesOf(r).forEach(function (ex, i) {
        var row = htmlEl('li', 'dr-funk-line', null, page);
        htmlEl('span', 'dr-funk-line-number', String(ex.n), row);
        var view = renderStaff(ex.pattern, { crop: true });
        view.svg.setAttribute('aria-label', 'Exercise ' + ex.n + ': ' + ex.caption);
        htmlEl('div', 'dr-funk-notation', null, row).appendChild(view.svg);
        var meta = htmlEl('div', 'dr-funk-line-meta', null, row);
        htmlEl('span', null, ex.caption, meta);
        var btn = htmlEl('button', null, '▶ Play #' + ex.n, meta); btn.type = 'button';
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', function () { if (playing && playBtn === btn) { stop(); say('Stopped.'); } else play([i], btn); });
        lines.push({ ex: ex, row: row, view: view, btn: btn });
      });
      say(swingIsMoot() ? swingMootText()
        : 'Start with exercise ' + exercisesOf(r)[0].n + '. Move down when you can play it four times in a row while counting out loud.');
    }

    function say(msg) { status.textContent = msg; }
    /* Swing only moves the "e" and "a"; a rung written in eighth notes sounds the same either way. */
    function swingIsMoot() {
      return feel.value === 'swing16' && exercisesOf(rung).every(function (ex) {
        var tr = ex.pattern.tracks;
        return Object.keys(tr).every(function (k) { return tr[k].split('').every(function (ch, i) { return i % 2 === 0 || ch === '-'; }); });
      });
    }
    function swingMootText() { return 'Rung ' + (rung + 1) + ' is all eighth notes, so swung sixteenths sound the same as straight here.'; }
    function repeats() { return repeatSel.value === 'loop' ? Infinity : +repeatSel.value; }

    /* Audio-clock scheduler, like the groove players: one bar of clicks to count in, then each line
       `repeats` times. Tempo and feel are read at every step, so changing them mid-line just works. */
    function play(lineIdxs, btn) {
      stopAll();
      if (!ensureAudio()) { say('Audio is not available in this browser.'); return; }
      var reps = repeats();
      if (reps === Infinity && lineIdxs.length > 1) reps = 4;   // a whole page never loops forever
      seq = [];
      lineIdxs.forEach(function (li) { for (var k = 0; k < (reps === Infinity ? 1 : reps); k++) seq.push({ li: li, pass: k + 1, of: reps }); });
      playing = true; playBtn = btn; bar = -1; step = 0; queue = []; shown = null; endTime = 0;
      nextTime = ctx.currentTime + 0.12;
      btn.setAttribute('aria-pressed', 'true');
      btn.textContent = btn === playPageBtn ? '■ Stop page' : '■ Stop';
      tick(); timer = setInterval(tick, 25); raf = requestAnimationFrame(frame);
    }
    function tick() {
      var horizon = ctx.currentTime + 0.12;
      while (!endTime && nextTime < horizon) {
        var off = FUNK_FEELS[feel.value] || FUNK_FEELS.straight, beatDur = 60 / +tempo.value;
        if (bar < 0) {
          if (step % 4 === 0) click(nextTime, step === 0);
        } else {
          var line = lines[seq[bar].li], tr = line.ex.pattern.tracks;
          ['hat', 'ohat', 'snare', 'kick'].forEach(function (inst) { var v = VEL[tr[inst][step]]; if (v) kit.hit(inst, nextTime, v * volume); });
        }
        var dur = (off[step % 4 + 1] - off[step % 4]) * beatDur;
        queue.push({ t: nextTime, bar: bar, step: step });
        nextTime += dur;
        if (++step === 16) {
          step = 0; bar++;
          if (bar >= seq.length) {
            if (seq.length === 1 && seq[0].of === Infinity) bar = 0;
            else endTime = nextTime;
          }
        }
      }
    }
    function frame() {
      if (!playing) return;
      var now = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
      while (queue.length && queue[0].t <= now) {
        var q = queue.shift();
        if (shown && shown.view.countEls[shown.step]) shown.view.countEls[shown.step].classList.remove('is-now');
        if (q.bar < 0) { if (q.step % 4 === 0) say('Count-in: ' + (q.step / 4 + 1)); shown = null; continue; }
        var s = seq[q.bar], line = lines[s.li];
        lines.forEach(function (l) { l.row.classList.toggle('is-now', l === line); });
        if (q.step === 0) say('Exercise ' + line.ex.n + (s.of === Infinity ? ' (looping)' : ', time ' + s.pass + ' of ' + s.of) + ' · ' + tempo.value + ' BPM');
        if (line.view.countEls[q.step]) line.view.countEls[q.step].classList.add('is-now');
        shown = { view: line.view, step: q.step };
        if (q.step === 0 && s.pass === 1 && seq.length > 1) line.row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      if (endTime && now >= endTime) {
        var wholePage = playBtn === playPageBtn;
        stop();
        say(wholePage ? 'Page complete. Go back to the exercise that felt least steady and play it four more times.' : 'Done. Four clean times in a row? Move to the next exercise.');
        if (wholePage) markPathStep('build');
        return;
      }
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      if (!playing) return;
      playing = false; clearInterval(timer); cancelAnimationFrame(raf);
      if (shown && shown.view.countEls[shown.step]) shown.view.countEls[shown.step].classList.remove('is-now');
      lines.forEach(function (l) { l.row.classList.remove('is-now'); l.btn.setAttribute('aria-pressed', 'false'); l.btn.textContent = '▶ Play #' + l.ex.n; });
      playPageBtn.setAttribute('aria-pressed', 'false'); playPageBtn.innerHTML = '<span aria-hidden="true">▶</span> Play this rung';
      playBtn = null;
    }

    /* Print: a method-book page per rung, built fresh into #drFunkPrint (hidden on screen). */
    function sheetFor(r) {
      var R = FUNK_RUNGS[r], sheet = htmlEl('section', 'dr-fl-sheet');
      sheet.setAttribute('data-night-keep', '');
      var head = htmlEl('header', 'dr-fl-head', null, sheet);
      var band = htmlEl('div', 'dr-fl-band', null, head);
      htmlEl('span', 'dr-fl-rungno', 'Rung ' + (r + 1) + ' of ' + FUNK_RUNGS.length, band);
      htmlEl('h2', null, R.title, band);
      htmlEl('span', 'dr-fl-span', 'Exercises ' + span(r), band);
      var who = htmlEl('p', 'dr-fl-who', null, head);
      ['Name', 'Date', 'Teacher check'].forEach(function (t) { htmlEl('span', null, t, who); });
      var rule = htmlEl('p', 'dr-fl-rule', null, sheet);
      htmlEl('b', null, 'Stays the same: ', rule); rule.appendChild(document.createTextNode(R.stays + ' '));
      htmlEl('b', null, 'Changes: ', rule); rule.appendChild(document.createTextNode(R.changes));
      htmlEl('p', 'dr-fl-howto', 'Count out loud. Play each exercise four times in a row without stopping, then tick the tempo. Feel: ' +
        (feel.value === 'swing16' ? 'swung sixteenths (“e” and “a” late; the “&” stays put).' : 'straight.'), sheet);
      var grid = htmlEl('ol', 'dr-fl-grid', null, sheet);
      exercisesOf(r).forEach(function (ex) {
        var li = htmlEl('li', 'dr-fl-ex', null, grid);
        htmlEl('span', 'dr-fl-num', String(ex.n), li);
        var body = htmlEl('div', 'dr-fl-body', null, li);
        body.appendChild(renderStaff(ex.pattern, { crop: true }).svg);
        htmlEl('p', 'dr-fl-cap', ex.caption, body);
        var t = htmlEl('p', 'dr-fl-tempos', null, body);
        FUNK_TEMPOS.forEach(function (bpm) { var s = htmlEl('span', null, null, t); htmlEl('i', null, null, s); s.appendChild(document.createTextNode(bpm)); });
      });
      htmlEl('p', 'dr-fl-foot', 'Funky Rhythm Ladder · Drum Lab · ✕ on the top space = hi-hat, ○ = open hi-hat, (  ) = ghost note, bottom space = bass drum', sheet);
      return sheet;
    }
    function printRungs(list) {
      stop();
      printRoot.textContent = '';
      list.forEach(function (r) { printRoot.appendChild(sheetFor(r)); });
      document.body.classList.add('dr-printing-funk');
      window.print();
    }
    window.addEventListener('afterprint', function () { document.body.classList.remove('dr-printing-funk'); printRoot.textContent = ''; });
    document.getElementById('drFunkPrint1').addEventListener('click', function () { printRungs([rung]); });
    document.getElementById('drFunkPrintAll').addEventListener('click', function () { printRungs(FUNK_RUNGS.map(function (R, r) { return r; })); });

    tempo.addEventListener('input', function () { tempoOut.textContent = tempo.value + ' BPM'; });
    feel.addEventListener('change', function () {
      if (swingIsMoot()) say(swingMootText());
    });
    playPageBtn.addEventListener('click', function () {
      if (playing && playBtn === playPageBtn) { stop(); say('Stopped.'); }
      else play(lines.map(function (l, i) { return i; }), playPageBtn);
    });
    showRung(0);
  }
  /* ---------------------------------------------------- practice list: pick patterns, print a sheet */
  var SET_LABEL = { beats: 'Beat', rudiments: 'Rudiment', fills: 'Fill' };
  var practiceList = [];
  try {
    var savedPractice = JSON.parse(localStorage.getItem('drPracticeList') || '[]');
    if (Array.isArray(savedPractice)) practiceList = savedPractice;
  } catch (e) { practiceList = []; }

  function savePracticeList() {
    try { localStorage.setItem('drPracticeList', JSON.stringify(practiceList)); } catch (e) { /* ignore */ }
  }

  function practiceItemKey(item) { return item.set + '|' + item.index; }

  function flashButton(btn, msg) {
    if (!btn) return;
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = msg;
    clearTimeout(btn._flash);
    btn._flash = setTimeout(function () { btn.textContent = btn.dataset.label; }, 1600);
    var live = document.getElementById('drLiveStatus');
    if (live) live.textContent = msg;
  }

  function addPracticeItem(set, index, btn) {
    var item = { set: set, index: index };
    var key = practiceItemKey(item);
    var already = practiceList.some(function (p) { return practiceItemKey(p) === key; });
    if (!already) { practiceList.push(item); savePracticeList(); renderPracticeListUI(); }
    flashButton(btn, already ? 'Already in your list' : '✓ Added to practice list');
  }

  function removePracticeItem(i) { practiceList.splice(i, 1); savePracticeList(); renderPracticeListUI(); }

  function renderPracticeListUI() {
    var ui = document.getElementById('drPracticeListUI');
    if (!ui) return;
    ui.innerHTML = '';
    practiceList.forEach(function (item, index) {
      var pattern = SETS[item.set] && SETS[item.set][item.index];
      if (!pattern) return;
      var li = document.createElement('li');
      li.className = 'dr-practice-item';
      var info = document.createElement('div');
      info.className = 'dr-practice-item-info';
      info.innerHTML = '<span class="dr-practice-item-name">' + pattern.name + '</span><span class="dr-practice-item-sub">' + SET_LABEL[item.set] + ' · ' + (pattern.tempo || 100) + ' BPM</span>';
      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'dr-practice-remove';
      removeBtn.setAttribute('aria-label', 'Remove ' + pattern.name + ' from practice list');
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', function () { removePracticeItem(index); });
      li.appendChild(info); li.appendChild(removeBtn);
      ui.appendChild(li);
    });
    var clearBtn = document.getElementById('drClearPractice');
    var printBtn = document.getElementById('drPrintPractice');
    if (clearBtn) clearBtn.disabled = practiceList.length === 0;
    if (printBtn) printBtn.disabled = practiceList.length === 0;
    var emptyEl = document.getElementById('drPracticeEmpty');
    if (emptyEl) emptyEl.hidden = practiceList.length > 0;
    var tab = document.querySelector('.ll-tab[data-pane="pane-practice"]');
    if (tab) tab.textContent = 'Practice list' + (practiceList.length ? ' (' + practiceList.length + ')' : '');
  }

  /* Re-render each listed pattern's notation into the print-only sheet with
     the same renderStaff() used on the live page, so it always matches. */
  function buildPracticeSheet() {
    var sheet = document.getElementById('drPracticeSheetPrint');
    if (!sheet) return;
    sheet.innerHTML = '';
    var head = document.createElement('div');
    head.className = 'dr-sheet-head';
    head.innerHTML = '<h1>Drum practice sheet</h1><p>' + practiceList.length + ' item' + (practiceList.length === 1 ? '' : 's') + ' — from Drum Lab</p>';
    sheet.appendChild(head);
    var grid = document.createElement('div');
    grid.className = 'dr-sheet-grid';
    practiceList.forEach(function (item) {
      var pattern = SETS[item.set] && SETS[item.set][item.index];
      if (!pattern) return;
      var cell = document.createElement('div');
      cell.className = 'dr-sheet-item';
      var titleEl = document.createElement('h3');
      titleEl.textContent = SET_LABEL[item.set] + ': ' + pattern.name;
      var descEl = document.createElement('p');
      descEl.textContent = pattern.desc || '';
      var tempoEl = document.createElement('p');
      tempoEl.textContent = 'Tempo: ' + (pattern.tempo || 100) + ' BPM' + (pattern.sticking ? ' · sticking shown under the notes' : '');
      cell.appendChild(titleEl); cell.appendChild(descEl); cell.appendChild(tempoEl);
      var boardHost = document.createElement('div');
      var view = renderStaff(pattern);
      boardHost.appendChild(view.svg);
      cell.appendChild(boardHost);
      grid.appendChild(cell);
    });
    sheet.appendChild(grid);
  }

  function initPractice() {
    var clearBtn = document.getElementById('drClearPractice');
    var printBtn = document.getElementById('drPrintPractice');
    if (clearBtn) clearBtn.addEventListener('click', function () { practiceList = []; savePracticeList(); renderPracticeListUI(); });
    if (printBtn) printBtn.addEventListener('click', function () {
      if (!practiceList.length) return;
      buildPracticeSheet();
      document.body.classList.add('dr-printing-practice');
      window.print();
    });
    window.addEventListener('afterprint', function () { document.body.classList.remove('dr-printing-practice'); });
    renderPracticeListUI();
  }

  /* ---------------------------------------------------------- kit explorer */
  var KIT_INFO = {
    kick: { name: 'Bass drum (kick)', size: '18–24 inch shell, played with a foot pedal',
      sound: 'The lowest sound in the kit: a deep thud you feel in your chest.',
      job: 'Marks the pulse, usually on beats 1 and 3, and locks in with the bass guitar.',
      notation: 'Bottom space of the staff (F), stem down.',
      variants: [{ label: 'Hit', inst: 'kick', vel: 0.9 }] },
    snare: { name: 'Snare drum', size: '14-inch wide, 5.5-inch deep, with wires stretched across the bottom head',
      sound: 'A sharp crack. The metal snare wires buzz against the bottom head.',
      job: 'The backbeat: it usually plays on beats 2 and 4. It is also the main drum for rudiments and rolls.',
      notation: 'Middle (third) space of the staff (C).',
      variants: [{ label: 'Normal', inst: 'snare', vel: 0.85 }, { label: 'Ghost note', inst: 'snare', vel: 0.3 }, { label: 'Rim click', inst: 'rim', vel: 0.8 }] },
    hat: { name: 'Hi-hat', size: 'Two 13–14 inch cymbals on a stand, opened and closed with a left foot pedal',
      sound: 'Closed: a tight “tick”. Open: a long sizzling wash. Foot down = closed.',
      job: 'Keeps steady time, usually in eighth or sixteenth notes. Opening it gives accents and energy.',
      notation: 'An X above the top line. A small circle over the X means open.',
      variants: [{ label: 'Closed', inst: 'hat', vel: 0.8 }, { label: 'Open', inst: 'ohat', vel: 0.8 }] },
    tomHi: { name: 'High (rack) tom', size: '10–12 inch, mounted above the bass drum',
      sound: 'A short, punchy, medium-high “dun”.',
      job: 'Starts fills. Fills often travel from the smallest tom down to the largest.',
      notation: 'Top space of the staff (E).',
      variants: [{ label: 'Hit', inst: 'tomHi', vel: 0.9 }] },
    tomMid: { name: 'Mid tom', size: '12–14 inch, mounted next to the high tom',
      sound: 'A rounder, slightly lower tone than the high tom.',
      job: 'The middle step of a descending tom fill.',
      notation: 'Fourth line of the staff (D).',
      variants: [{ label: 'Hit', inst: 'tomMid', vel: 0.9 }] },
    tomLo: { name: 'Floor tom', size: '14–18 inch, on its own three legs',
      sound: 'The lowest tom: a deep boom that rings longer than the smaller toms.',
      job: 'Ends a fill or adds weight to a chorus.',
      notation: 'Second space of the staff (A).',
      variants: [{ label: 'Hit', inst: 'tomLo', vel: 0.9 }] },
    crash: { name: 'Crash cymbal', size: '16–19 inch, thin and bright',
      sound: 'An explosive splash that fades slowly.',
      job: 'Accents big moments, like the first beat of a new section or the end of a fill.',
      notation: 'X on the first ledger line above the staff (A).',
      variants: [{ label: 'Crash', inst: 'crash', vel: 0.85 }] },
    ride: { name: 'Ride cymbal', size: '20–22 inch, thicker and heavier than a crash',
      sound: 'A clear “ping” with a soft shimmering wash. The raised center is the bell.',
      job: 'Keeps time in jazz, swing and quieter rock sections, as an alternative to the hi-hat.',
      notation: 'X on the top line of the staff (F).',
      variants: [{ label: 'Ping', inst: 'ride', vel: 0.8 }] }
  };

  function initKit() {
    var host = document.getElementById('drKitPicker');
    var info = document.getElementById('drKitInfo');
    if (!host || !info) return;
    var parts = host.querySelectorAll('.kit-part');

    function showInfo(inst) {
      var d = KIT_INFO[inst];
      info.innerHTML = '';
      htmlEl('h3', null, d.name, info);
      var dl = htmlEl('dl', 'dr-facts', null, info);
      [['Size & how it’s played', d.size], ['What it sounds like', d.sound], ['Its job', d.job], ['Where it is written', d.notation]].forEach(function (r) {
        htmlEl('dt', null, r[0], dl); htmlEl('dd', null, r[1], dl);
      });
      var acts = htmlEl('div', 'dr-variants', null, info);
      d.variants.forEach(function (v) {
        var b = htmlEl('button', 'dr-mini', '▶ ' + v.label, acts);
        b.type = 'button';
        b.addEventListener('click', function () { hitNow(v.inst, v.vel); });
      });
    }
    function activate(part) {
      var inst = part.getAttribute('data-inst');
      Array.prototype.forEach.call(parts, function (p) { p.classList.remove('is-selected'); });
      part.classList.add('is-selected');
      var first = KIT_INFO[inst].variants[0];
      hitNow(first.inst, first.vel);
      showInfo(inst);
    }
    Array.prototype.forEach.call(parts, function (part) {
      part.addEventListener('click', function () { activate(part); });
      part.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(part); }
      });
    });
    showInfo('snare');
  }

  /* --------------------------------------------------- single-drum anatomy */
  var ANATOMY = {
    batter: { name: 'Batter head', text: 'The top head, the one you hit. Usually a stretched plastic film. Its tension sets most of the pitch and how long the drum rings.' },
    rim: { name: 'Rim (hoop)', text: 'A metal ring that clamps the head to the shell. Tightening the tension rods pulls the rim down and stretches the head.' },
    shell: { name: 'Shell', text: 'The wooden (or metal) cylinder. It shapes the drum’s tone, and its size sets the range: wide and deep = lower and bigger.' },
    lug: { name: 'Lug', text: 'A metal housing bolted to the shell that holds a tension rod. A snare drum has eight to ten of them.' },
    rod: { name: 'Tension rod', text: 'A screw that runs from the rim into the lug. Turn it a little at a time to raise or lower the pitch, working around the drum in a star pattern.' },
    edge: { name: 'Bearing edge', text: 'The precisely angled edge on top of the shell where the head touches. A clean edge gives the head an even contact and a clear tone.' },
    resonant: { name: 'Resonant head', text: 'The bottom head. It vibrates in sympathy with the batter head, so together they make one pitch and shape the sustain.' },
    wires: { name: 'Snare wires', text: 'A bundle of thin metal strands stretched across the resonant head. They buzz against it whenever the drum is hit: that’s the snare’s sizzle.' },
    vent: { name: 'Vent hole', text: 'A small hole in the shell. It lets air escape when the head moves so the drum can speak freely instead of choking.' }
  };

  function initAnatomy() {
    var svg = document.getElementById('drAnatomy'), list = document.getElementById('drAnatomyList'), out = document.getElementById('drAnatomyText');
    if (!svg || !list || !out) return;
    var parts = svg.querySelectorAll('[data-part]');
    function select(key) {
      Array.prototype.forEach.call(parts, function (p) { p.classList.toggle('is-selected', p.getAttribute('data-part') === key); });
      Array.prototype.forEach.call(list.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-part') === key ? 'true' : 'false'); });
      out.innerHTML = '';
      htmlEl('strong', null, ANATOMY[key].name, out);
      out.appendChild(document.createTextNode(' — ' + ANATOMY[key].text));
    }
    Object.keys(ANATOMY).forEach(function (key, i) {
      var b = htmlEl('button', 'dr-part-btn', (i + 1) + '. ' + ANATOMY[key].name, list);
      b.type = 'button'; b.setAttribute('data-part', key); b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () { select(key); });
    });
    Array.prototype.forEach.call(parts, function (p) {
      p.addEventListener('click', function () { select(p.getAttribute('data-part')); });
    });
    var keys = Object.keys(ANATOMY);
    Array.prototype.forEach.call(svg.querySelectorAll('.dr-badges > g'), function (b, i) {
      b.setAttribute('tabindex', '0'); b.setAttribute('role', 'button');
      b.setAttribute('aria-label', ANATOMY[keys[i]].name);
      b.addEventListener('click', function () { select(keys[i]); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(keys[i]); } });
    });
    select('batter');
  }

  /* --------------------------------------------------------------- tuning */
  function initTuning() {
    var slider = document.getElementById('drTuneRange'), out = document.getElementById('drTuneOut'), btn = document.getElementById('drTuneHit');
    if (!slider || !out || !btn) return;
    var NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
    function label() {
      var hz = +slider.value, midi = Math.round(69 + 12 * Math.log(hz / 440) / Math.LN2);
      out.textContent = hz + ' Hz · about ' + NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
    }
    slider.addEventListener('input', label);
    btn.addEventListener('click', function () { hitNow('tomMid', 0.95, { pitch: +slider.value }); });
    slider.addEventListener('change', function () { hitNow('tomMid', 0.95, { pitch: +slider.value }); });
    label();
  }

  /* ------------------------------------------------------ performance bench */
  function initPerformance() {
    var root = document.getElementById('drPerformance');
    if (!root) return;
    var pads = root.querySelectorAll('.dr-pad');
    var startBtn = document.getElementById('drChallengeStart');
    var stopBtn = document.getElementById('drChallengeStop');
    var tempoIn = document.getElementById('drChallengeTempo');
    var tempoOut = document.getElementById('drChallengeTempoOut');
    var prompt = document.getElementById('drPerformancePrompt');
    var result = document.getElementById('drChallengeResult');
    var cells = root.querySelectorAll('[data-beat]');
    var keyMap = { a: 'kick', s: 'snare', k: 'hat', l: 'crash' };
    var running = false, timers = [], targets = [], hits = [], startedAt = 0, generation = 0;

    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    function pulse(inst) {
      hitNow(inst, inst === 'crash' ? 0.82 : 0.9);
      var pad = root.querySelector('.dr-pad[data-drum="' + inst + '"]');
      if (!pad) return;
      pad.classList.add('is-hit');
      clearTimeout(pad._release);
      pad._release = setTimeout(function () { pad.classList.remove('is-hit'); }, 105);
    }
    function play(inst, userHit) {
      pulse(inst);
      if (userHit && running && inst === 'snare') hits.push(performance.now() - startedAt);
    }
    function resetCells() {
      Array.prototype.forEach.call(cells, function (cell) { cell.classList.remove('is-now', 'is-hit', 'is-missed'); });
    }
    function setRunning(on) {
      running = on;
      startBtn.disabled = on;
      stopBtn.disabled = !on;
      tempoIn.disabled = on;
    }
    function finish() {
      if (!running) return;
      setRunning(false);
      clearTimers();
      Array.prototype.forEach.call(cells, function (cell) { cell.classList.remove('is-now'); });
      var matched = [], used = {};
      targets.forEach(function (target, i) {
        var best = -1, bestDiff = Infinity;
        hits.forEach(function (hit, j) {
          var diff = Math.abs(hit - target);
          if (!used[j] && diff < bestDiff) { best = j; bestDiff = diff; }
        });
        var cell = root.querySelector('[data-beat="' + (i * 2 + 1) + '"]');
        if (best >= 0 && bestDiff <= 180) {
          used[best] = true; matched.push(bestDiff); if (cell) cell.classList.add('is-hit');
        } else if (cell) cell.classList.add('is-missed');
      });
      var extra = hits.length - matched.length;
      var avg = matched.length ? Math.round(matched.reduce(function (a, b) { return a + b; }, 0) / matched.length) : 0;
      var message;
      if (matched.length === 4 && extra === 0 && avg <= 85) message = 'Locked in: 4 of 4 backbeats, about ' + avg + ' ms from the beat on average.';
      else if (matched.length >= 3) message = matched.length + ' of 4 backbeats landed. ' + (extra > 0 ? extra + ' extra snare hit' + (extra === 1 ? '' : 's') + '. ' : '') + 'Try once more and aim for the center of each orange beat.';
      else message = matched.length + ' of 4 backbeats landed. Listen for the kick on 1 and 3, then answer it with snare on 2 and 4.';
      result.textContent = message;
      prompt.textContent = 'Challenge complete — use the feedback, then try again.';
    }
    function stop() {
      generation++; clearTimers(); setRunning(false); resetCells();
      prompt.textContent = 'Free play — make a groove with A, S, K and L.';
      result.textContent = 'Stopped. Start again when you are ready.';
    }
    function begin() {
      stopAll(); ensureAudio(); generation++;
      var run = generation, bpm = +tempoIn.value, beatMs = 60000 / bpm, countMs = beatMs * 4;
      targets = [countMs + beatMs, countMs + beatMs * 3, countMs + beatMs * 5, countMs + beatMs * 7];
      hits = []; resetCells(); setRunning(true); startedAt = performance.now();
      prompt.textContent = 'Count in: 1, 2, 3, 4…';
      result.textContent = 'Get ready. Snare on 2 and 4.';
      for (var c = 0; c < 4; c++) (function (n) {
        timers.push(setTimeout(function () {
          if (run !== generation) return;
          click(ctx.currentTime + .01, n === 0 ? 'strong' : 'weak');
          prompt.textContent = 'Count in: ' + (n + 1);
        }, n * beatMs));
      })(c);
      for (var b = 0; b < 8; b++) (function (beat) {
        timers.push(setTimeout(function () {
          if (run !== generation) return;
          Array.prototype.forEach.call(cells, function (cell) { cell.classList.toggle('is-now', +cell.getAttribute('data-beat') === beat); });
          pulse('hat');
          if (beat % 4 === 0 || beat % 4 === 2) pulse('kick');
          prompt.textContent = 'Play: bar ' + (Math.floor(beat / 4) + 1) + ', beat ' + ((beat % 4) + 1);
        }, countMs + beat * beatMs));
      })(b);
      timers.push(setTimeout(function () { if (run === generation) finish(); }, countMs + beatMs * 8 + 220));
    }

    Array.prototype.forEach.call(pads, function (pad) { pad.addEventListener('click', function () { play(pad.getAttribute('data-drum'), true); }); });
    document.addEventListener('keydown', function (e) {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.isContentEditable || !root.contains(e.target) || !e.target.getClientRects().length) return;
      var inst = keyMap[e.key.toLowerCase()];
      if (inst) { e.preventDefault(); play(inst, true); }
    });
    tempoIn.addEventListener('input', function () { tempoOut.textContent = tempoIn.value + ' BPM'; });
    startBtn.addEventListener('click', begin);
    stopBtn.addEventListener('click', stop);
    allPlayers.push({ stop: function () { if (running) stop(); } });
  }

  /* ------------------------------------------------ notation key + flashcards */
  function drawMiniStaff(svg, width, top) {
    for (var l = 0; l < 5; l++) svgEl('line', { x1: 8, x2: width - 8, y1: top + l * SP, y2: top + l * SP, stroke: INK, 'stroke-width': 1.1 }, svg);
    svg.insertAdjacentHTML('beforeend', window.MusicNotation.clef('percussion', 18, top + 4 * SP, SP / 2));
  }

  function initKey() {
    var host = document.getElementById('drKey');
    if (!host) return;
    var order = ['crash', 'ride', 'hat', 'ohat', 'pedal', 'tomHi', 'tomMid', 'snare', 'tomLo', 'kick'];
    var pitchNames = { crash: 'ledger line A', ride: 'top line F', hat: 'above the staff', ohat: 'above the staff', tomHi: 'top space', tomMid: 'fourth line', snare: 'third space', tomLo: 'second space', kick: 'first space', pedal: 'below the staff' };
    var guide = htmlEl('div', 'dr-key-guide', null, host);
    var legend = htmlEl('div', 'dr-key-legend', null, guide);
    legend.innerHTML = '<span><b class="dr-head-x">×</b> Cymbals use X heads</span><span><b class="dr-head-o">●</b> Drums use round heads</span>';
    var readout = htmlEl('p', 'dr-key-readout', 'Select a symbol to hear it and reveal its staff position.', guide);
    readout.setAttribute('aria-live', 'polite');
    var colW = 104, width = 60 + order.length * colW, top = 118, yb = top + 48;
    var svg = svgEl('svg', { viewBox: '0 0 ' + width + ' 278', 'class': 'dr-staff dr-key', role: 'group', 'aria-label': 'Drum notation placement key. Activate any symbol to hear its instrument.' }, host);
    svgEl('rect', { x: 18, y: 8, width: 526, height: 258, rx: 12, fill: '#fff3e8' }, svg);
    svgEl('rect', { x: 550, y: 8, width: width - 568, height: 258, rx: 12, fill: '#f5efe5' }, svg);
    var cymbalFamily = svgEl('text', { x: 281, y: 28, 'font-size': 11, 'font-weight': 800, 'letter-spacing': 1.5, 'text-anchor': 'middle', fill: '#9c3b0b' }, svg);
    cymbalFamily.textContent = 'CYMBALS · X HEADS';
    var drumFamily = svgEl('text', { x: (550 + width - 18) / 2, y: 28, 'font-size': 11, 'font-weight': 800, 'letter-spacing': 1.5, 'text-anchor': 'middle', fill: '#4b3c32' }, svg);
    drumFamily.textContent = 'DRUMS · ROUND HEADS';
    drawMiniStaff(svg, width, top);
    order.forEach(function (inst, i) {
      var x = 76 + i * colW, y = yb - INST[inst].step * (SP / 2);
      var g = svgEl('g', { 'class': 'dr-key-item', tabindex: 0, role: 'button', 'aria-label': INST[inst].label + ', ' + pitchNames[inst] + '. Activate to hear it.' }, svg);
      g.setAttribute('data-inst', inst);
      svgEl('rect', { 'class': 'dr-key-target', x: x - 42, y: 36, width: 84, height: 222, rx: 9, fill: 'transparent' }, g);
      if (INST[inst].step >= 10) svgEl('line', { x1: x - 10, x2: x + 10, y1: y, y2: y, stroke: INK, 'stroke-width': 1.3 }, g);
      drawHead(g, x, y, inst, 1.15);
      var kickDown = INST[inst].voice === 2;
      svgEl('line', { x1: kickDown ? x - 6.8 : x + 6.8, x2: kickDown ? x - 6.8 : x + 6.8, y1: stemFrom(inst, y, !kickDown, 1.15), y2: kickDown ? y + 34 : y - 34, stroke: INK, 'stroke-width': 1.8 }, g);
      var lines = INST[inst].label.replace(' (', '|(').split('|');
      var name = svgEl('text', { x: x, y: 54, 'font-size': 12.5, 'font-weight': 700, 'text-anchor': 'middle', fill: INK }, g);
      name.textContent = lines[0];
      if (lines[1]) { var n2 = svgEl('text', { x: x, y: 70, 'font-size': 11.5, 'text-anchor': 'middle', fill: '#5b4b3d' }, g); n2.textContent = lines[1]; }
      var t2 = svgEl('text', { x: x, y: 248, 'font-size': 11.5, 'font-weight': 600, 'text-anchor': 'middle', fill: '#5b4b3d' }, g);
      t2.textContent = pitchNames[inst];
      function go() {
        hitNow(inst, 0.85);
        Array.prototype.forEach.call(svg.querySelectorAll('.dr-key-item'), function (item) { item.classList.remove('is-selected'); });
        g.classList.add('is-selected', 'is-hit');
        readout.innerHTML = '<strong>' + INST[inst].label + '</strong><span>' + (INST[inst].head === 'x' ? 'X cymbal head' : 'Round drum head') + ' · ' + pitchNames[inst] + '</span>';
        setTimeout(function () { g.classList.remove('is-hit'); }, 200);
      }
      g.addEventListener('click', go);
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  function initFlashcards() {
    var host = document.getElementById('drCard'), choices = document.getElementById('drCardChoices'), fb = document.getElementById('drCardFeedback');
    var scoreEl = document.getElementById('drCardScore'), nextBtn = document.getElementById('drCardNext');
    if (!host || !choices || !fb) return;
    var pool = ['crash', 'ride', 'hat', 'pedal', 'tomHi', 'tomMid', 'snare', 'tomLo', 'kick'];
    var cur = null, answered = false, right = 0, total = 0;
    function draw() {
      host.innerHTML = '';
      var svg = svgEl('svg', { viewBox: '0 0 300 230', 'class': 'dr-staff dr-card-staff', role: 'img', 'aria-label': 'A single drum note on the staff. Which drum is it?' }, host);
      var top = 82, yb = top + 48;
      drawMiniStaff(svg, 300, top);
      var y = yb - INST[cur].step * (SP / 2);
      if (INST[cur].step >= 10) svgEl('line', { x1: 150 - 10, x2: 150 + 10, y1: y, y2: y, stroke: INK, 'stroke-width': 1.3 }, svg);
      var g = svgEl('g', {}, svg); drawHead(g, 150, y, cur, 1);
      var down = INST[cur].voice === 2;
      svgEl('line', { x1: down ? 144.1 : 155.9, x2: down ? 144.1 : 155.9, y1: stemFrom(cur, y, !down), y2: down ? y + 32 : y - 32, stroke: INK, 'stroke-width': 1.6 }, svg);
    }
    function pick() {
      var next; do { next = pool[Math.floor(Math.random() * pool.length)]; } while (next === cur);
      cur = next; answered = false; fb.textContent = 'Which drum is written here?'; fb.className = 'dr-feedback';
      draw();
      Array.prototype.forEach.call(choices.children, function (b) { b.disabled = false; b.className = 'dr-choice'; });
    }
    pool.forEach(function (inst) {
      var b = htmlEl('button', 'dr-choice', INST[inst].short, choices); b.type = 'button'; b.setAttribute('data-inst', inst);
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true; total++;
        var ok = inst === cur;
        if (ok) right++;
        b.classList.add(ok ? 'is-right' : 'is-wrong');
        Array.prototype.forEach.call(choices.children, function (c) { if (c.getAttribute('data-inst') === cur) c.classList.add('is-right'); c.disabled = true; });
        fb.textContent = ok ? 'Correct! That is the ' + INST[cur].label.toLowerCase() + '.' : 'Not quite. That note is the ' + INST[cur].label.toLowerCase() + '.';
        fb.className = 'dr-feedback ' + (ok ? 'is-right' : 'is-wrong');
        scoreEl.textContent = right + ' / ' + total + ' correct';
        hitNow(cur, 0.85);
      });
    });
    nextBtn.addEventListener('click', pick);
    pick();
  }

  /* ---------------------------------------------------------------- quiz */
  function initQuiz() {
    var btn = document.getElementById('drCheckQuiz'), out = document.getElementById('drQuizResult'), box = document.getElementById('drQuiz');
    if (!btn || !out || !box) return;
    btn.addEventListener('click', function () {
      var sets = box.querySelectorAll('fieldset'), score = 0, unanswered = 0;
      Array.prototype.forEach.call(sets, function (fs) {
        var sel = fs.querySelector('input:checked');
        fs.classList.remove('is-right', 'is-wrong');
        if (!sel) { unanswered++; return; }
        if (sel.value === 'correct') { score++; fs.classList.add('is-right'); } else fs.classList.add('is-wrong');
      });
      out.textContent = unanswered ? 'Answer every question first (' + unanswered + ' left).' :
        'You got ' + score + ' of ' + sets.length + '. ' + (score === sets.length ? 'Great listening and reading!' : 'Review the sections above and try again.');
      if (!unanswered && score === sets.length) markPathStep('check');
    });
  }

  /* A QR code on a homework sheet opens drums.html#g1=…: unfold the Build chapter and scroll to the groove. */
  function openLinkedGroove() {
    var host = document.querySelector('.dr-player[data-from-link]');
    if (!host) return;
    var toggle = document.querySelector('#build .dr-chapter-toggle');
    if (toggle && toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
    setTimeout(function () { host.scrollIntoView({ block: 'start' }); }, 60);
  }

  /* ------------------------------------------------------------------ init */
  function init() {
    document.querySelectorAll('.dr-player').forEach(function (root) {
      var name = root.getAttribute('data-set');
      if (name === 'builder') {
        var start = SETS.beats[0], linked = window.GrooveSheetCore.parseHash(window.location.hash);
        window.DrumLab.builder = createPlayer(root, { editable: true, patterns: [{
          splits: linked && linked.splits, feel: linked && linked.feel,
          name: linked ? 'Groove from your homework sheet' : '',
          desc: linked ? 'Press Play, slow the tempo down, and practice along. Change a square if you want to experiment.' : 'Press Play, then tap squares to add or remove hits.',
          meter: linked && linked.meter || '4/4',
          tempo: linked ? linked.tempo : 100,
          tracks: linked ? linked.tracks : { hat: start.tracks.hat, snare: start.tracks.snare, kick: start.tracks.kick }
        }] });
        if (linked) {
          if (linked.swing) window.DrumLab.builder.put({ swing: true, swingAmount: linked.swing, swingUnit: linked.swingUnit || 'eighth' });
          root.setAttribute('data-from-link', '1');
        }
      } else if (SETS[name]) {
        createPlayer(root, { patterns: SETS[name], setKey: name !== 'values' ? name : null });
      }
    });
    initKit(); initAnatomy(); initTuning(); initKey(); initFlashcards(); initQuiz(); initMeterTrainer(); initVolume(); initPractice(); initPerformance(); initFunkLadder(); initChapters(); openLinkedGroove();
  }

  window.DrumLab = {
    renderStaff: renderStaff, SETS: SETS, createPlayer: createPlayer, builder: null, audition: hitNow,
    setSounds: function (next) { sounds = next; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
