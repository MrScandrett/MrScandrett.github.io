/* Growing Neural Cellular Automata lesson: the lab UI around growing-nca-core.js.
 * lessons/computer-science/algorithms-and-ai/growing-neural-cellular-automata.html
 */
(function () {
  'use strict';

  var root = document.querySelector('[data-gnca]');
  if (!root || !window.GrowingNCA) return;
  var G = window.GrowingNCA;

  var $ = function (id) { return document.getElementById(id); };
  var canvas = $('gnca-canvas');
  var ctx = canvas.getContext('2d');
  var status = $('gnca-status');
  var N = 72;
  var image = ctx.createImageData(N, N);

  var ca = null;
  var running = true;
  var speed = 2;
  var tool = 'bite';
  var beforeDamage = null;
  var inspected = null;     // [x, y]
  var lastCut = -1;
  var frame = 0;
  var growing = false;     // true from a fresh seed until the lizard is grown

  var CHANNEL_NAMES = ['Red', 'Green', 'Blue', 'Alpha'];
  for (var h = 1; h <= 12; h++) CHANNEL_NAMES.push('Hidden ' + h);

  function fmt(n) { return Number(n).toLocaleString('en-US'); }

  function say(text) { status.textContent = text; }

  /* ── Drawing ─────────────────────────────────────────── */

  function draw() {
    ca.paint(image.data);
    ctx.putImageData(image, 0, 0);
    $('gnca-steps').textContent = fmt(ca.steps);
    $('gnca-alive').textContent = fmt(ca.countAlive());
    if (inspected) drawInspect();
    if (frame % 6 === 0) drawHidden();
  }

  // Hidden channel small multiples.
  var hiddenCanvases = [];
  var hiddenImage = null;
  function buildHidden() {
    var host = $('gnca-hidden');
    if (!host) return;
    for (var c = 4; c < 16; c++) {
      var fig = document.createElement('div');
      fig.className = 'gnca-hidden-cell';
      var cv = document.createElement('canvas');
      cv.width = N; cv.height = N;
      cv.setAttribute('aria-hidden', 'true');
      var label = document.createElement('span');
      label.textContent = CHANNEL_NAMES[c];
      fig.appendChild(cv); fig.appendChild(label);
      host.appendChild(fig);
      hiddenCanvases.push(cv);
    }
    hiddenImage = hiddenCanvases[0].getContext('2d').createImageData(N, N);
  }

  function drawHidden() {
    if (!hiddenCanvases.length) return;
    var x = ca.state;
    for (var k = 0; k < 12; k++) {
      var c = k + 4, max = 0.05;
      for (var i = c; i < x.length; i += 16) { var a = Math.abs(x[i]); if (a > max) max = a; }
      ca.paintChannel(c, hiddenImage.data, max);
      hiddenCanvases[k].getContext('2d').putImageData(hiddenImage, 0, 0);
    }
  }

  /* ── Cell's-eye view ─────────────────────────────────── */

  var eye = $('gnca-eye');
  var eyeCtx = eye ? eye.getContext('2d') : null;
  var eyeImage = eyeCtx ? eyeCtx.createImageData(3, 3) : null;
  var neuronDots = [];

  function bars(host, n) {
    host.innerHTML = '';
    var out = [];
    for (var i = 0; i < n; i++) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="gnca-bar-name"></span><span class="gnca-bar"><i></i></span><span class="gnca-bar-val"></span>';
      li.firstChild.textContent = CHANNEL_NAMES[i];
      if (i >= 4) li.className = 'is-hidden-ch';
      host.appendChild(li);
      out.push(li);
    }
    return out;
  }
  var stateBars = null, updateBars = null;

  function setBars(list, values, scale) {
    for (var i = 0; i < list.length; i++) {
      var v = values[i];
      var w = Math.min(1, Math.abs(v) / scale) * 50;
      var bar = list[i].children[1].firstChild;
      bar.style.left = (v >= 0 ? 50 : 50 - w) + '%';
      bar.style.width = w + '%';
      bar.className = v >= 0 ? 'pos' : 'neg';
      list[i].children[2].textContent = (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(Math.abs(v) < 0.1 ? 3 : 2);
    }
  }

  function drawInspect() {
    var cx = inspected[0], cy = inspected[1];
    var info = ca.inspect(cx, cy);
    var px = image.data;
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        var o = ((dy + 1) * 3 + (dx + 1)) * 4;
        var x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= N || y >= N) { eyeImage.data[o + 3] = 0; continue; }
        var s = (y * N + x) * 4;
        for (var c = 0; c < 4; c++) eyeImage.data[o + c] = px[s + c];
      }
    }
    eyeCtx.putImageData(eyeImage, 0, 0);
    $('gnca-cell-pos').textContent = 'Cell (' + cx + ', ' + cy + '), alpha ' + info.state[3].toFixed(2) + (info.state[3] > G.ALIVE ? ', alive.' : '.');
    setBars(stateBars, info.state, 1.5);
    var big = 0;
    for (var u = 0; u < 16; u++) big = Math.max(big, Math.abs(info.update[u]));
    setBars(updateBars, info.update, Math.max(0.01, big));
    $('gnca-update-note').textContent = big < 0.01
      ? 'Almost nothing (largest ' + big.toFixed(3) + '): this cell is content to stay as it is.'
      : 'Bars scaled to the largest change, ' + big.toFixed(2) + '.';
    for (var j = 0; j < neuronDots.length; j++) {
      var on = info.hidden[j] > 0;
      neuronDots[j].style.opacity = on ? String(Math.min(1, 0.35 + info.hidden[j])) : '';
      neuronDots[j].classList.toggle('on', on);
    }
    $('gnca-active').textContent = '(' + info.activeNeurons + ' firing)';
  }

  function startInspect(x, y) {
    inspected = [x, y];
    $('gnca-inspect-empty').hidden = true;
    $('gnca-inspect-body').hidden = false;
    if (!stateBars) {
      stateBars = bars($('gnca-state'), 16);
      updateBars = bars($('gnca-update'), 16);
      var host = $('gnca-neurons');
      for (var i = 0; i < G.HIDDEN; i++) {
        var d = document.createElement('i');
        host.appendChild(d);
        neuronDots.push(d);
      }
    }
    drawInspect();
  }

  /* ── Controls ────────────────────────────────────────── */

  function setRunning(on) {
    running = on;
    var b = $('gnca-play');
    b.textContent = on ? '⏸ Pause' : '▶ Play';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function rememberAdult() {
    beforeDamage = ca.snapshot();
    $('gnca-restore').disabled = false;
  }

  function cellAt(evt) {
    // Zoom-safe: getBoundingClientRect + clientX, never offsetX.
    var r = canvas.getBoundingClientRect();
    var x = Math.floor((evt.clientX - r.left) / r.width * N);
    var y = Math.floor((evt.clientY - r.top) / r.height * N);
    if (x < 0 || y < 0 || x >= N || y >= N) return null;
    return [x, y];
  }

  var dragging = false;
  function onPointer(evt, first) {
    var p = cellAt(evt);
    if (!p) return;
    if (tool === 'bite') {
      if (first) rememberAdult();
      ca.erase(p[0], p[1], 4);
      if (first) say('Bite! Watch the edge of the wound.');
    } else if (tool === 'inspect') {
      startInspect(p[0], p[1]);
    } else if (tool === 'seed' && first) {
      for (var c = 3; c < 16; c++) ca.state[(p[1] * N + p[0]) * 16 + c] = 1;
      say('Seed planted at (' + p[0] + ', ' + p[1] + '). A second lizard, or a fight for space?');
    }
    draw();
  }

  function wire() {
    canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
      onPointer(e, true);
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (dragging && tool !== 'seed') onPointer(e, false);
    });
    var stop = function () { dragging = false; };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);

    $('gnca-play').addEventListener('click', function () { setRunning(!running); });
    $('gnca-step').addEventListener('click', function () { setRunning(false); ca.step(); draw(); });
    $('gnca-seed').addEventListener('click', function () {
      ca.seed(); beforeDamage = null; $('gnca-restore').disabled = true;
      setRunning(true);
      growing = true;
      say('One cell: alpha and all 12 hidden numbers set to 1. Everything else is zero.');
      draw();
    });
    $('gnca-cut').addEventListener('click', function () {
      rememberAdult();
      var sides = ['right', 'left', 'top', 'bottom'];
      lastCut = (lastCut + 1) % sides.length;
      ca.cut(sides[lastCut]);
      say('Cut away the ' + sides[lastCut] + ' half.');
      draw();
    });
    $('gnca-keep').addEventListener('click', function () {
      rememberAdult();
      var n = Number($('gnca-keep-range').value);
      var kept = ca.keepRandom(n);
      say('Kept ' + kept + ' random living pixels (all 16 numbers each). Everything else erased.');
      draw();
    });
    $('gnca-forget').addEventListener('click', function () {
      rememberAdult();
      ca.forgetHidden();
      say('Every colour kept, every hidden number set to 0. The picture looks the same. Does it stay that way?');
      draw();
    });
    $('gnca-restore').addEventListener('click', function () {
      if (!beforeDamage) return;
      ca.restore(beforeDamage);
      say('Back to the moment before the damage.');
      draw();
    });

    Array.prototype.forEach.call(document.querySelectorAll('input[name="gnca-tool"]'), function (r) {
      r.addEventListener('change', function () {
        if (!r.checked) return;
        tool = r.value;
        canvas.dataset.tool = tool;
        say(tool === 'inspect' ? 'Click a cell to see what it sees and decides (below the lab).'
          : tool === 'seed' ? 'Click an empty spot to plant a new seed cell.'
            : 'Drag across the lizard to erase cells.');
      });
    });

    var keepRange = $('gnca-keep-range');
    keepRange.addEventListener('input', function () {
      $('gnca-keep-out').textContent = keepRange.value;
      $('gnca-keep-n').textContent = keepRange.value;
    });
    var speedRange = $('gnca-speed');
    speedRange.addEventListener('input', function () {
      speed = Number(speedRange.value);
      $('gnca-speed-out').textContent = speed + (speed === 1 ? ' step' : ' steps') + ' / frame';
    });
    var fire = $('gnca-fire');
    fire.addEventListener('input', function () {
      ca.fireRate = Number(fire.value);
      $('gnca-fire-out').textContent = Math.round(ca.fireRate * 100) + '% of cells' + (ca.fireRate === 0.5 ? '' : ca.fireRate === 1 ? ' (all at once)' : '');
    });
    var angle = $('gnca-angle');
    angle.addEventListener('input', function () {
      ca.angle = Number(angle.value) * Math.PI / 180;
      $('gnca-angle-out').textContent = angle.value + '°';
    });
  }

  function tick() {
    if (running) {
      // Several steps per frame, but never more than ~16 ms of work.
      var t0 = performance.now();
      for (var i = 0; i < speed; i++) {
        ca.step();
        if (performance.now() - t0 > 16) break;
      }
    }
    frame++;
    if (growing && ca.steps >= 200) {
      growing = false;
      say('Grown, and holding its shape. Now hurt it.');
    }
    if (running || frame % 10 === 0) draw();
  }

  function start(weights) {
    ca = G.create(G.decodeWeights(weights), { size: N, seed: (Date.now() & 0xffff) + 1 });
    $('gnca-params').textContent = fmt(G.parameterCount());
    buildHidden();
    wire();
    ca.seed();
    growing = true;
    say('Growing from one cell…');
    draw();
    if (window.SimKit && SimKit.loop) {
      SimKit.loop(tick, { el: SimKit.stage(canvas) });
    } else {
      (function raf() { tick(); requestAnimationFrame(raf); }());
    }
  }

  fetch(root.getAttribute('data-weights'))
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(start)
    .catch(function () { say('Could not load the weights file. Try reloading the page.'); });
}());
