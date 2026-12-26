// Universe Expansion: the redshift strip and the expanding field of galaxies.
// Loaded by lessons/cosmology/universe-expansion.html
/* ── Redshift spectrum demo ───────────────────────── */
(function () {
  var slider  = document.getElementById('ue-spec-slider');
  var line    = document.getElementById('ue-spec-line');
  var readout = document.getElementById('ue-spec-readout');

  // Hydrogen-alpha line starts at ~30% (red end of spectrum band for 656 nm)
  // As galaxy recedes, line moves further right (more red / infrared)
  slider.addEventListener('input', function () {
    var v = parseInt(this.value); // 0–100 = 0 to 100 Mpc
    var dist = v * 10; // 0 – 1000 Mpc
    var vel  = 70 * dist; // km/s using H0=70
    // base position 30% (Hα at 656nm), shift right proportionally
    var pos = 30 + v * 0.48; // up to 78%
    pos = Math.min(pos, 92);
    line.style.left = pos + '%';
    var lambda = Math.round(656 * (1 + vel / 300000));
    if (v === 0) {
      readout.textContent = 'Galaxy distance: 0 Mpc — no recession velocity, no redshift. Hydrogen-α line at 656 nm (normal red-orange).';
    } else {
      readout.textContent = 'Distance: ' + dist + ' Mpc · Recession velocity: ' + vel.toLocaleString() + ' km/s · Hα line shifted to ~' + lambda + ' nm (redshifted).';
    }
  });
})();

/* ── Expanding Universe Simulator ────────────────── */
(function () {
  var canvas   = document.getElementById('ue-canvas');
  var ctx      = canvas.getContext('2d');
  var playBtn  = document.getElementById('ue-play-btn');
  var resetBtn = document.getElementById('ue-reset-btn');
  var h0Slider = document.getElementById('ue-h0-slider');
  var h0Val    = document.getElementById('ue-h0-val');
  var h0Disp   = document.getElementById('ue-h0-display');
  var speedSl  = document.getElementById('ue-speed-slider');
  var ageVal   = document.getElementById('ue-age-val');
  var scaleVal = document.getElementById('ue-scale-val');
  var farVel   = document.getElementById('ue-far-v');
  var viewEarth  = document.getElementById('ue-view-earth');
  var viewOther  = document.getElementById('ue-view-other');

  var W, H;
  var running = true;
  var scale   = 1.0;   // expansion scale factor
  var age     = 0;     // simulated Gyr
  var viewMode = 'earth'; // 'earth' | 'other'
  var pivotIdx = 3;    // which galaxy to pivot on in "other" view

  // Galaxy seed data — normalized positions (−1 to 1) and a color hue
  var SEED_COUNT = 55;
  var seeds = [];

  function makeSeed(i) {
    // Distribute in a rough ellipse/galaxy-cluster feel
    var angle = Math.random() * Math.PI * 2;
    var r     = 0.15 + Math.random() * 0.75;
    // cluster a few near center
    if (i < 6) r = 0.05 + Math.random() * 0.18;
    return {
      nx: Math.cos(angle) * r,  // normalized base coords
      ny: Math.sin(angle) * r,
      hue: Math.floor(Math.random() * 50),  // slight hue variation for galaxy colour
      size: 1.8 + Math.random() * 2.5
    };
  }

  function init() {
    seeds = [];
    for (var i = 0; i < SEED_COUNT; i++) seeds.push(makeSeed(i));
    scale = 1.0;
    age   = 0;
    viewMode = 'earth';
    viewEarth.classList.add('active');
    viewOther.classList.remove('active');
  }

  function resize() {
    var parent = canvas.parentElement;
    W = parent.clientWidth - 24;
    H = Math.min(480, Math.round(W * 0.56));
    canvas.width  = W;
    canvas.height = H;
  }

  function velColor(speed) {
    // speed 0–1 (normalised fraction of max)
    var r, g, b;
    if (speed < 0.33) {
      // white → yellow
      var t = speed / 0.33;
      r = 255; g = 255; b = Math.round(255 * (1 - t));
    } else if (speed < 0.66) {
      // yellow → orange
      var t = (speed - 0.33) / 0.33;
      r = 255; g = Math.round(255 * (1 - t * 0.5)); b = 0;
    } else {
      // orange → red
      var t = (speed - 0.66) / 0.34;
      r = 255; g = Math.round(128 * (1 - t)); b = 0;
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function drawFrame() {
    ctx.clearRect(0, 0, W, H);

    // Starfield background
    ctx.fillStyle = '#060612';
    ctx.fillRect(0, 0, W, H);

    // faint star dots
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (var s = 0; s < 120; s++) {
      var sx = ((seeds[s % SEED_COUNT].nx * 3.7 + 4) % 1) * W;
      var sy = ((seeds[s % SEED_COUNT].ny * 3.1 + 3) % 1) * H;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.7, 0, Math.PI * 2);
      ctx.fill();
    }

    var H0 = parseInt(h0Slider.value);
    var cx = W / 2;
    var cy = H / 2;

    // Build screen positions for each galaxy
    var positions = seeds.map(function (g) {
      return {
        x: cx + g.nx * scale * W * 0.43,
        y: cy + g.ny * scale * H * 0.43
      };
    });

    // In "other" mode, subtract pivot galaxy position from all positions
    var originX = cx, originY = cy;
    if (viewMode === 'other') {
      var px = positions[pivotIdx].x;
      var py = positions[pivotIdx].y;
      var dx = cx - px;
      var dy = cy - py;
      positions = positions.map(function (p) {
        return { x: p.x + dx, y: p.y + dy };
      });
    }

    // Max distance (in normalized units * scale)
    var maxDist = 0;
    positions.forEach(function (p, i) {
      var d = Math.hypot(p.x - cx, p.y - cy);
      if (d > maxDist) maxDist = d;
    });

    var maxVel = 0;
    positions.forEach(function (p, i) {
      var physDist = Math.hypot(seeds[i].nx * scale, seeds[i].ny * scale); // Mpc (arbitrary units)
      var vel = H0 * physDist * 100;
      if (vel > maxVel) maxVel = vel;
    });

    // Draw orbit rings (faint)
    [0.25, 0.5, 0.75, 1.0].forEach(function (r) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * Math.min(W, H) * 0.43 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(88,86,214,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // Draw velocity arrows and galaxies
    positions.forEach(function (p, i) {
      var isOrigin = (viewMode === 'earth' && i === 0 && seeds[i].nx === seeds[0].nx)
                   || (viewMode === 'other' && i === pivotIdx);

      var screenDist = Math.hypot(p.x - cx, p.y - cy);
      var physDist   = Math.hypot(seeds[i].nx * scale, seeds[i].ny * scale);
      var vel        = H0 * physDist * 100;
      var speedFrac  = maxVel > 0 ? vel / maxVel : 0;

      if (screenDist > 2) {
        // Velocity arrow
        var norm = screenDist > 0 ? 1 / screenDist : 0;
        var arrowLen = Math.min(screenDist * 0.32, 36) * speedFrac;
        var ax = p.x + (p.x - cx) * norm * arrowLen;
        var ay = p.y + (p.y - cy) * norm * arrowLen;
        var col = velColor(speedFrac);

        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(ax, ay);
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = 0.65;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Arrowhead
        var angle = Math.atan2(ay - p.y, ax - p.x);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax - 6 * Math.cos(angle - 0.4), ay - 6 * Math.sin(angle - 0.4));
        ctx.lineTo(ax - 6 * Math.cos(angle + 0.4), ay - 6 * Math.sin(angle + 0.4));
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.7;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Galaxy dot
      var sz = seeds[i].size;
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz + 1.5, 0, Math.PI * 2);
      var glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, sz + 1.5);
      if (isOrigin) {
        glow.addColorStop(0, 'rgba(100,210,255,1)');
        glow.addColorStop(1, 'rgba(100,210,255,0)');
      } else {
        var rc = Math.round(240 + speedFrac * 15);
        var gc2 = Math.round(200 - speedFrac * 100);
        var bc  = Math.round(255 - speedFrac * 200);
        glow.addColorStop(0, 'rgba(' + rc + ',' + gc2 + ',' + bc + ',1)');
        glow.addColorStop(1, 'rgba(' + rc + ',' + gc2 + ',' + bc + ',0)');
      }
      ctx.fillStyle = glow;
      ctx.fill();
    });

    // Label our galaxy
    var ourIdx = viewMode === 'earth' ? 0 : pivotIdx;
    var op = positions[ourIdx] || { x: cx, y: cy };
    ctx.fillStyle = '#64d2ff';
    ctx.font = 'bold 10px Inter, sans-serif';
    ctx.fillText(viewMode === 'earth' ? '🌌 Our Galaxy' : '🌌 Pivot Galaxy', op.x + 8, op.y - 6);

    // Readout
    farVel.textContent = maxVel > 0 ? Math.round(maxVel).toLocaleString() + ' km/s' : '—';
  }

  var lastT = null;
  function loop(ts) {
    if (lastT === null) lastT = ts;
    var dt = (ts - lastT) / 1000; // seconds
    lastT = ts;
    var spd = parseInt(speedSl.value) * 0.004;
    if (running) {
      scale += dt * spd * scale * 0.08;
      age   += dt * spd * 0.12;
      if (scale > 8) { scale = 8; running = false; playBtn.textContent = '▶ Play'; }
    }
    scaleVal.textContent = scale.toFixed(2) + '×';
    ageVal.textContent   = age.toFixed(1) + ' Gyr';
    h0Disp.textContent   = h0Slider.value + ' km/s/Mpc';
    drawFrame();
    SimKit.frame('#ue-canvas', loop);
  }

  // Controls
  playBtn.addEventListener('click', function () {
    running = !running;
    playBtn.textContent = running ? '⏸ Pause' : '▶ Play';
  });
  resetBtn.addEventListener('click', function () {
    init(); running = true; playBtn.textContent = '⏸ Pause'; lastT = null;
  });
  h0Slider.addEventListener('input', function () {
    h0Val.textContent  = this.value;
    h0Disp.textContent = this.value + ' km/s/Mpc';
  });
  viewEarth.addEventListener('click', function () {
    viewMode = 'earth';
    viewEarth.classList.add('active');
    viewOther.classList.remove('active');
  });
  viewOther.addEventListener('click', function () {
    viewMode = 'other';
    pivotIdx = 7 + Math.floor(Math.random() * 10);
    viewOther.classList.add('active');
    viewEarth.classList.remove('active');
  });

  window.addEventListener('resize', function () { resize(); drawFrame(); });

  init();
  resize();
  SimKit.frame('#ue-canvas', loop);
})();

/* ── Practice checker ─────────────────────────────── */
function ueCheck(num, correct, tol) {
  var input = document.getElementById('ue-q' + num);
  var fb    = document.getElementById('ue-f' + num);
  var val   = parseFloat(input.value);
  if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.className = 'ue-feedback wrong'; return; }
  if (tol === 0 ? val === correct : Math.abs(val - correct) <= tol) {
    fb.textContent = '✓ Correct!';
    fb.className   = 'ue-feedback correct';
  } else {
    fb.textContent = '✗ Try again.';
    fb.className   = 'ue-feedback wrong';
  }
}
window.ueCheck = ueCheck;
