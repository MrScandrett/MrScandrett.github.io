// Soldering: the quiz, station checklist, joint drill and practice bench.
// Loaded by lessons/engineering/arduino-and-electronics/soldering.html
(function () {
  /* ── Quiz ── */
  document.querySelectorAll('.sm-question').forEach(function (question) {
    var answer = question.dataset.answer;
    var explanation = question.dataset.explanation;
    var feedback = question.querySelector('.sm-q-feedback');
    var options = question.querySelectorAll('.sm-option');
    options.forEach(function (option) {
      option.addEventListener('click', function () {
        if (option.disabled) return;
        options.forEach(function (item) {
          item.disabled = true;
          if (item.dataset.choice === answer) item.classList.add('is-correct');
        });
        var right = option.dataset.choice === answer;
        if (!right) option.classList.add('is-wrong');
        feedback.textContent = (right ? 'Correct. ' : 'Not quite. ') + explanation;
        feedback.className = 'sm-q-feedback ' + (right ? 'is-right' : 'is-miss');
      });
    });
  });

  /* ── Station checklist ── */
  document.querySelectorAll('[data-checklist]').forEach(function (list) {
    var boxes = list.querySelectorAll('input[type=checkbox]');
    var status = list.querySelector('.sm-checklist-status');
    function update() {
      var n = 0;
      boxes.forEach(function (b) { if (b.checked) n++; });
      var done = n === boxes.length;
      list.classList.toggle('is-ready', done);
      status.textContent = done ? 'Station ready. You may switch on the iron.' : n + ' of ' + boxes.length + ' checked. Do not switch on yet.';
    }
    boxes.forEach(function (b) { b.addEventListener('change', update); });
    update();
  });

  var JOINTS = {
    good: { title: 'Good joint', img: 'joint-good.svg', text: 'Smooth concave fillet, pad and lead both wetted, hole filled.' },
    cold: { title: 'Cold joint', img: 'joint-cold.svg', text: 'Solder hit metal that was below its melting point, or the flux was used up. Reheat it with a little flux.' },
    disturbed: { title: 'Disturbed joint', img: 'joint-cold.svg', text: 'The board moved while the solder was still solidifying, which left a grainy, cracked surface. Reflow it and hold still.' },
    ball: { title: 'Not wetted', img: 'joint-ball.svg', text: 'The solder melted on the tip, not on the joint, so it beaded up and never bonded to the pad. Heat the pad and lead first.' },
    insufficient: { title: 'Too little solder', img: 'joint-insufficient.svg', text: 'The fillet is thin and the hole is not filled. Reheat and feed a bit more.' },
    excess: { title: 'Too much solder', img: 'joint-excess.svg', text: 'A ball hides the joint. Stop feeding once you see a small cone.' },
    bridge: { title: 'Solder bridge', img: 'joint-bridge.svg', text: 'So much solder went in that it spilled onto the next pad. That is a short circuit. Wick it off.' },
    lifted: { title: 'Lifted pad', img: 'joint-lifted.svg', text: 'Too hot for too long, so the copper pad peeled off the board. Use less heat time. The heat needed is about 3–5 s, not 15.' }
  };
  var IMG_BASE = '../../../assets/images/soldering/';

  /* ── Name-that-joint drill ── */
  (function () {
    var keys = ['good', 'cold', 'ball', 'insufficient', 'excess', 'bridge', 'lifted'];
    var img = document.getElementById('sm-drill-img');
    var opts = document.getElementById('sm-drill-options');
    var fb = document.getElementById('sm-drill-feedback');
    var scoreEl = document.getElementById('sm-drill-score');
    var right = 0, total = 0, last = null;
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function next() {
      var k;
      do { k = keys[Math.floor(Math.random() * keys.length)]; } while (k === last);
      last = k;
      img.src = IMG_BASE + JOINTS[k].img;
      var drillCap = document.getElementById('sm-drill-caption');
      if (drillCap) drillCap.textContent = 'Mystery joint cross-section. Inspect the fillet, wetting, and copper pad to diagnose this joint before guessing.';
      fb.textContent = ''; fb.className = 'sm-q-feedback';
      var choices = shuffle([k].concat(shuffle(keys.filter(function (x) { return x !== k; })).slice(0, 3)));
      opts.innerHTML = '';
      choices.forEach(function (c) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'sm-option'; b.textContent = JOINTS[c].title;
        b.addEventListener('click', function () {
          if (b.disabled) return;
          total++;
          var ok = c === k;
          if (ok) right++;
          opts.querySelectorAll('button').forEach(function (x, i) { x.disabled = true; if (choices[i] === k) x.classList.add('is-correct'); });
          if (!ok) b.classList.add('is-wrong');
          fb.textContent = (ok ? 'Yes. ' : 'That one is a ' + JOINTS[k].title.toLowerCase() + '. ') + JOINTS[k].text;
          fb.className = 'sm-q-feedback ' + (ok ? 'is-right' : 'is-miss');
          if (drillCap) drillCap.textContent = JOINTS[k].title + ' cross-section. ' + JOINTS[k].text;
          scoreEl.textContent = right + ' / ' + total + ' correct';
        });
        opts.appendChild(b);
      });
    }
    document.getElementById('sm-drill-next').addEventListener('click', next);
    next();
  })();

  /* ── Virtual practice bench ── */
  (function () {
    var canvas = document.getElementById('sm-bench-canvas');
    if (!canvas || !window.SimKit) return;
    var view = SimKit.canvas2d(canvas, { box: canvas.parentElement });
    var ctx = view.ctx;
    var MELT = 217, AMBIENT = 25, IDEAL_MIN = 0.9, IDEAL_MAX = 1.8, BRIDGE = 2.8;
    var $ = function (id) { return document.getElementById(id); };
    var tempInput = $('sm-temp'), massInput = $('sm-mass');
    var coach = $('sm-bench-coach');
    var s, tip = 0.35, heating = false, feeding = false, good = 0, attempts = 0, smoke = [];

    function reset() {
      s = { T: AMBIENT, vol: 0, tipBlob: 0, flux: 1, burn: 0, heatTime: 0, overheat: 0, bumped: false, wetted: false, done: false, liquid: false, cooling: 0 };
      $('sm-result').hidden = true;
    }
    reset();

    function setHold(btn, on) {
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    function bindHold(btn, key, set) {
      function down(e) { e.preventDefault(); set(true); setHold(btn, true); try { btn.setPointerCapture(e.pointerId); } catch (_) {} }
      function up() { set(false); setHold(btn, false); }
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); set(true); setHold(btn, true); } });
      btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') up(); });
      document.addEventListener('keydown', function (e) {
        if (e.key.toLowerCase() === key && !e.repeat && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && isBenchVisible()) { set(true); setHold(btn, true); }
      });
      document.addEventListener('keyup', function (e) { if (e.key.toLowerCase() === key) up(); });
    }
    function isBenchVisible() {
      var r = canvas.getBoundingClientRect();
      return r.bottom > 0 && r.top < window.innerHeight;
    }
    bindHold($('sm-heat'), 'h', function (v) { heating = v; });
    bindHold($('sm-feed'), 'f', function (v) { feeding = v; });
    tempInput.addEventListener('input', function () { $('sm-temp-out').textContent = tempInput.value + ' °C'; });
    $('sm-tin').addEventListener('click', function () {
      tip = 1;
      say('Tip wiped and tinned. It is shiny, so heat will transfer fast.');
    });
    $('sm-bump').addEventListener('click', function () {
      if (s.liquid && !heating) { s.bumped = true; say('The board moved while the solder was still liquid.'); }
      else say('Bumping only matters while the solder is still liquid and cooling.');
    });
    $('sm-reset').addEventListener('click', function () { reset(); say(tip < 0.6 ? 'The tip is getting dull. Wipe and tin it before this joint.' : 'New joint ready. Heat the pad and the lead together.'); });

    var lastMsg = '';
    function say(msg) { if (msg !== lastMsg) { coach.textContent = msg; lastMsg = msg; } }

    function finish() {
      s.done = true; s.liquid = false;
      var k;
      if (s.overheat > 4) k = 'lifted';
      else if (!s.wetted && s.tipBlob > 0.2) k = 'ball';
      else if (s.vol >= BRIDGE) k = 'bridge';
      else if (s.bumped) k = 'disturbed';
      else if (s.tipBlob > s.vol * 0.5 || s.flux <= 0.05) k = 'cold';
      else if (s.vol > IDEAL_MAX) k = 'excess';
      else if (s.vol < IDEAL_MIN) k = 'insufficient';
      else k = 'good';
      s.kind = k;
      attempts++; if (k === 'good') good++;
      tip = Math.max(0.2, tip - 0.3);
      var j = JOINTS[k];
      $('sm-result').hidden = false;
      $('sm-result').className = 'sm-result ' + (k === 'good' ? 'is-good' : 'is-bad');
      $('sm-result-img').src = IMG_BASE + j.img;
      $('sm-result-img').alt = j.title + ' cross-section';
      $('sm-result-title').textContent = j.title + ' · ' + s.heatTime.toFixed(1) + ' s of heat';
      $('sm-result-text').textContent = j.text;
      var resCap = $('sm-result-caption');
      if (resCap) resCap.textContent = j.title + ' (' + s.heatTime.toFixed(1) + ' s of heat): ' + j.text;
      $('sm-score').textContent = 'Good joints: ' + good + ' / ' + attempts;
      say(k === 'good' ? 'Nice joint! Press "New joint" to go again.' : 'Diagnosis below. Press "New joint" and try again.');
    }

    function step(dt) {
      dt = Math.min(dt, 0.05);
      var mass = parseFloat(massInput.value);
      var set = parseFloat(tempInput.value);
      if (heating) tip = Math.max(0.2, tip - dt * (set > 390 ? 0.03 : 0.008));
      if (s.done) return;
      var transfer = 0.25 + 0.75 * tip;
      if (heating) {
        s.heatTime += dt;
        // tip droops when a big thermal mass pulls heat from it
        var tipT = set - (mass - 1) * 38;
        s.T += (tipT - s.T) * (1.6 * transfer / mass) * dt;
        s.flux -= dt * (0.05 + Math.max(0, s.T - 330) / 900 + (s.heatTime > 6 ? 0.12 : 0));
        if (s.T > 400) s.overheat += dt; else if (s.heatTime > 9) s.overheat += dt * 0.6;
      } else {
        s.T += (AMBIENT - s.T) * (0.9 / mass) * dt;
      }
      s.flux = Math.max(0, s.flux);
      if (feeding && heating) {
        if (s.T >= MELT && s.flux > 0.05) {
          s.vol += dt * 0.9; s.wetted = true; s.flux = Math.max(0, s.flux - dt * 0.05);
        } else {
          s.tipBlob += dt * 0.7; // melts on the tip, not wetting the cold pad
          if (s.T >= MELT) s.vol += dt * 0.3;
        }
        if (Math.random() < 0.6) smoke.push({ x: 0, y: 0, a: 1, vx: (Math.random() - 0.5) * 12, vy: -20 - Math.random() * 20 });
      } else if (feeding && s.T >= MELT) {
        s.vol += dt * 0.4; s.wetted = true;
      }
      s.liquid = (s.vol > 0.02 || s.tipBlob > 0.02) && s.T >= MELT;
      if (s.liquid) s.cooling = 1;
      if (!heating && !feeding && s.cooling && s.T < MELT - 5) finish();

      // live coaching
      if (s.done) return;
      if (heating && !feeding && s.T < MELT) say(tip < 0.6 ? 'Heating, but the dull tip is slow. Joint at ' + Math.round(s.T) + ' °C.' : 'Heating the pad and lead. ' + Math.round(s.T) + ' °C. Wait for it to pass 217 °C.');
      else if (feeding && s.T < MELT) say('The joint is too cold, so the solder is only melting on the tip. Keep heating first.');
      else if (heating && feeding) say(s.vol < IDEAL_MIN ? 'Flowing. Solder is wetting the joint.' : s.vol < IDEAL_MAX ? 'Good cone. Pull the solder away, then lift the iron.' : 'Too much! Stop feeding.');
      else if (heating && s.vol > 0.3 && s.heatTime > 6) say('Still heating. The flux is burning off. Lift the iron.');
      else if (heating && s.T >= MELT && s.vol < 0.05) say('Joint is hot at ' + Math.round(s.T) + ' °C. Feed solder now.');
      else if (!heating && s.liquid) say('Cooling. Hold still.');
      else if (!heating && s.vol < 0.05 && s.T > MELT - 60 && s.heatTime > 0) say('The joint is cooling off without solder. Heat it again, and feed solder while the iron is on.');
    }

    function draw() {
      var W = view.width, H = view.height;
      ctx.clearRect(0, 0, W, H);
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#fbf7ef'); bg.addColorStop(1, '#efe6d6');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      var cx = W / 2, by = H * 0.62, bh = Math.max(18, H * 0.09), u = Math.min(W / 480, H / 300);
      var heatK = Math.max(0, Math.min(1, (s.T - AMBIENT) / 300));
      // board
      ctx.fillStyle = '#2f7d4a'; ctx.fillRect(10, by, W - 20, bh);
      ctx.fillStyle = '#1a3a26'; ctx.fillRect(cx - 12 * u, by, 24 * u, bh);
      // neighbour pad (for bridges)
      var nx = cx + 120 * u;
      ctx.fillStyle = '#c87533'; ctx.fillRect(nx - 30 * u, by - 4 * u, 60 * u, 4 * u);
      ctx.fillStyle = '#9aa1a8'; ctx.fillRect(nx - 5 * u, by - 70 * u, 10 * u, bh + 110 * u);
      // pads with heat glow
      var padCol = 'rgb(' + Math.round(200 + 55 * heatK) + ',' + Math.round(117 - 40 * heatK) + ',' + Math.round(51 - 30 * heatK) + ')';
      ctx.fillStyle = padCol;
      var lift = s.overheat > 4 ? 10 * u : 0;
      ctx.fillRect(cx - 40 * u, by - 4 * u - lift, 28 * u, 4 * u);
      ctx.fillRect(cx + 12 * u, by - 4 * u, 28 * u, 4 * u);
      // lead
      var lg = ctx.createLinearGradient(cx - 5 * u, 0, cx + 5 * u, 0);
      lg.addColorStop(0, '#8a8f94'); lg.addColorStop(0.5, '#e3e6e8'); lg.addColorStop(1, '#8a8f94');
      ctx.fillStyle = lg; ctx.fillRect(cx - 5 * u, by - 120 * u, 10 * u, bh + 150 * u);
      // solder fillet
      var v = Math.min(s.vol, 3.6);
      if (v > 0.02 && s.wetted) {
        var dull = s.done && /cold|disturbed|lifted/.test(s.kind);
        ctx.fillStyle = s.liquid ? '#e9eef2' : (dull ? '#8d9398' : '#c3cad1');
        var spread = Math.min(1, v / 1.2) * 40 * u, hgt = (18 + v * 22) * u;
        ctx.beginPath();
        ctx.moveTo(cx - spread, by);
        if (v > IDEAL_MAX) {
          ctx.bezierCurveTo(cx - spread - v * 10 * u, by - hgt * 0.7, cx - 20 * u, by - hgt, cx, by - hgt);
          ctx.bezierCurveTo(cx + 20 * u, by - hgt, cx + spread + v * 10 * u, by - hgt * 0.7, cx + spread, by);
        } else {
          ctx.quadraticCurveTo(cx - 10 * u, by - 3 * u, cx - 6 * u, by - hgt);
          ctx.lineTo(cx + 6 * u, by - hgt);
          ctx.quadraticCurveTo(cx + 10 * u, by - 3 * u, cx + spread, by);
        }
        ctx.closePath(); ctx.fill();
        if (v >= BRIDGE) { ctx.beginPath(); ctx.moveTo(cx + 30 * u, by); ctx.quadraticCurveTo((cx + nx) / 2, by - 30 * u, nx - 20 * u, by); ctx.fill(); }
        if (!dull) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - spread * 0.7, by - 3 * u); ctx.quadraticCurveTo(cx - 12 * u, by - 8 * u, cx - 8 * u, by - hgt * 0.8); ctx.stroke(); }
        if (dull) { ctx.fillStyle = 'rgba(60,64,68,.35)'; for (var g = 0; g < 30; g++) { ctx.fillRect(cx - spread * 0.8 + ((g * 37) % (spread * 1.6)), by - ((g * 13) % hgt), 2, 2); } }
      }
      // balled solder on lead (tip blob that never wetted)
      if (s.tipBlob > 0.05 && (!s.wetted || s.tipBlob > s.vol)) {
        var r = Math.min(26, 6 + s.tipBlob * 14) * u;
        ctx.fillStyle = s.liquid ? '#e9eef2' : '#a7aeb5';
        ctx.beginPath(); ctx.arc(cx, by - 30 * u - r * 0.4, r, 0, Math.PI * 2); ctx.fill();
      }
      // iron
      if (heating) {
        ctx.save(); ctx.translate(cx - 14 * u, by - 10 * u); ctx.rotate(-0.75);
        ctx.fillStyle = tip > 0.6 ? '#c9ced3' : '#3d3a36';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10 * u, -30 * u); ctx.lineTo(10 * u, -30 * u); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6e7378'; ctx.fillRect(-9 * u, -110 * u, 18 * u, 80 * u);
        ctx.fillStyle = '#2b2b2b'; ctx.fillRect(-13 * u, -210 * u, 26 * u, 100 * u);
        ctx.restore();
      }
      // solder wire
      if (feeding) {
        ctx.strokeStyle = '#b8bec4'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
        ctx.beginPath();
        if (s.T >= MELT || !heating) { ctx.moveTo(cx + 10 * u, by - 12 * u); } else { ctx.moveTo(cx - 8 * u, by - 26 * u); }
        ctx.lineTo(W - 10, by - 150 * u); ctx.stroke();
      }
      // smoke
      smoke.forEach(function (p) {
        ctx.fillStyle = 'rgba(200,200,200,' + (p.a * 0.5) + ')';
        ctx.beginPath(); ctx.arc(cx + p.x, by - 20 * u + p.y, 6 + (1 - p.a) * 14, 0, Math.PI * 2); ctx.fill();
      });
      // labels
      ctx.fillStyle = '#5b6470'; ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.fillText('Component lead', cx + 10 * u, by - 110 * u);
      ctx.fillText('Neighboring pad', nx + 10 * u, by + bh + 16);
      ctx.fillText('PCB', 18, by + bh + 16);
    }

    function updateMeters() {
      var tPct = Math.max(0, Math.min(100, (s.T - AMBIENT) / (450 - AMBIENT) * 100));
      $('sm-m-temp').style.width = tPct + '%';
      $('sm-m-temp').style.background = s.T >= MELT ? (s.T > 400 ? '#ff3b30' : '#ff9500') : '#8e8e93';
      $('sm-m-temp-out').textContent = Math.round(s.T) + ' °C';
      var vPct = Math.min(100, s.vol / 3.6 * 100);
      $('sm-m-vol').style.width = vPct + '%';
      $('sm-m-vol').style.background = s.vol < IDEAL_MIN ? '#8e8e93' : s.vol <= IDEAL_MAX ? '#34c759' : '#ff3b30';
      $('sm-m-vol-out').textContent = s.vol < IDEAL_MIN ? 'Low' : s.vol <= IDEAL_MAX ? 'Right' : 'Too much';
      $('sm-m-flux').style.width = (s.flux * 100) + '%';
      $('sm-m-flux').style.background = s.flux > 0.3 ? '#af52de' : '#ff3b30';
      $('sm-m-flux-out').textContent = Math.round(s.flux * 100) + '%';
      $('sm-m-tip').style.width = (tip * 100) + '%';
      $('sm-m-tip').style.background = tip > 0.6 ? '#34c759' : '#8a6d3b';
      $('sm-m-tip-out').textContent = tip > 0.6 ? 'Shiny' : 'Dull';
    }

    SimKit.loop(function (dt) {
      step(dt);
      smoke.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 0.8; });
      smoke = smoke.filter(function (p) { return p.a > 0; });
      draw();
      updateMeters();
    }, { el: SimKit.stage('#sm-bench-canvas') });
  })();
})();
