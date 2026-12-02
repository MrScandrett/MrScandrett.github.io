/* Robot Car Pilot: the cockpit for lessons/computer-science/robotics/robot-car-pilot.html.
   Connects to an ELEGOO Smart Robot Car V4.0 (or the simulator) through
   assets/js/elegoo-car.js, then drives it from a joystick, the keyboard, a
   gamepad, or a list of mission steps, and reads its sensors. */
(function () {
  'use strict';
  var E = window.ElegooCar;
  var $ = function (id) { return document.getElementById(id); };
  if (!E || !$('rc-cockpit')) return;

  var pendingWrites = [];
  var connectionAttempt = 0;
  var inputLocked = false;
  function cancelPending() {
    pendingWrites.splice(0).forEach(function (p) { clearTimeout(p.timer); p.resolve(); });
  }

  var RESEND_MS = 250;     // repeat drive commands; the Wi-Fi bridge stops the car after 1 s of silence
  var state = {
    car: null, kind: null, link: null,
    stick: { x: 0, y: 0, active: false },
    keys: {}, pad: null,
    lastSent: '', lastSentAt: 0, moving: false,
    mission: false, latency: 0, polling: false, mode: 'standby'
  };

  // ---- Simulator room --------------------------------------------------------
  var loopLine = [];
  for (var i = 0; i <= 48; i++) {
    var a = i / 48 * Math.PI * 2;
    loopLine.push({ x: 205 + Math.cos(a) * 70, y: 100 + Math.sin(a) * 55 * (1 + 0.25 * Math.sin(2 * a)) });
  }
  var sim = new E.SimCar({
    room: { w: 300, h: 200 },
    walls: [{ x: 70, y: 0, w: 10, h: 70 }, { x: 70, y: 130, w: 10, h: 70 }],
    line: loopLine
  });
  var canvas = $('rc-sim'), trail = [];
  var showBeam = $('rc-show-beam'), showTrail = $('rc-show-trail');
  function resetSimPose() {
    sim.reset();
    trail = [{ x: sim.x, y: sim.y }];
  }
  resetSimPose();
  var scrimmage = {
    active: false, started: false, finished: false,
    startTime: 0, elapsed: 0, bumps: 0, wasBumped: false, bestSec: null,
    gates: [
      { id: 1, label: 'Gap', x: 75, y: 100, r: 22, done: false },
      { id: 2, label: 'Top', x: 205, y: 45, r: 22, done: false },
      { id: 3, label: 'Bot', x: 205, y: 155, r: 22, done: false },
      { id: 4, label: 'Dock', x: 40, y: 100, r: 18, done: false, stopReq: true }
    ]
  };
  function resetScrimmage() {
    scrimmage.started = false;
    scrimmage.finished = false;
    scrimmage.startTime = 0;
    scrimmage.elapsed = 0;
    scrimmage.bumps = 0;
    scrimmage.wasBumped = false;
    scrimmage.gates.forEach(function (g) { g.done = false; });
  }
  function updateScrimmage() {
    if (!scrimmage.active || scrimmage.finished) return;
    var movingNow = Math.abs(sim.left) > 0 || Math.abs(sim.right) > 0 || sim.mode !== 'standby';
    if (!scrimmage.started && (movingNow || Math.hypot(sim.x - 40, sim.y - 100) > 6)) {
      scrimmage.started = true;
      scrimmage.startTime = performance.now();
    }
    if (!scrimmage.started) return;
    scrimmage.elapsed = (performance.now() - scrimmage.startTime) / 1000;
    if (sim.bumped && !scrimmage.wasBumped) scrimmage.bumps++;
    scrimmage.wasBumped = !!sim.bumped;
    for (var gIdx = 0; gIdx < 3; gIdx++) {
      var g = scrimmage.gates[gIdx];
      if (!g.done && Math.hypot(sim.x - g.x, sim.y - g.y) <= g.r) g.done = true;
    }
    var g4 = scrimmage.gates[3];
    if (!g4.done && scrimmage.gates[0].done && scrimmage.gates[1].done && scrimmage.gates[2].done) {
      if (Math.hypot(sim.x - g4.x, sim.y - g4.y) <= g4.r && Math.abs(sim.left) < 1 && Math.abs(sim.right) < 1 && sim.mode === 'standby') {
        g4.done = true;
        scrimmage.finished = true;
        var finalSec = scrimmage.elapsed + scrimmage.bumps * 5;
        if (scrimmage.bestSec == null || finalSec < scrimmage.bestSec) scrimmage.bestSec = finalSec;
        announce('Scrimmage complete in ' + finalSec.toFixed(1) + ' seconds with ' + scrimmage.bumps + ' bump penalties.');
      }
    }
  }

  // Draws the room into the cockpit canvas, or into another one (the Code studio preview).
  function drawSim(target) {
    updateScrimmage();
    var cv = target || canvas, W = 600, H = 400, s = W / sim.room.w;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var ctx = cv.width !== Math.round(W * dpr) || !cv.dataset.logicalW
      ? RobotAutonomy.setupHiDpiCanvas(cv, W, H).ctx : cv.getContext('2d');
    ctx.save();
    RoboticsVisuals.floor(ctx, W, H, { step: 20 * s, light: true, frame: true });
    // Tape and driven path
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    loopLine.forEach(function (p, k) { ctx[k ? 'lineTo' : 'moveTo'](p.x * s, p.y * s); });
    ctx.strokeStyle = '#596266'; ctx.lineWidth = 3.5 * s; ctx.stroke();
    ctx.strokeStyle = '#202b31'; ctx.lineWidth = 2.5 * s; ctx.stroke();
    if (showTrail.checked && trail.length > 1) {
      ctx.beginPath();
      trail.forEach(function (p, k) { ctx[k ? 'lineTo' : 'moveTo'](p.x * s, p.y * s); });
      ctx.strokeStyle = '#f5f7ee'; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = '#16758d'; ctx.lineWidth = 2; ctx.stroke();
    }
    // Scrimmage gates
    if (scrimmage.active) {
      scrimmage.gates.forEach(function (g) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(g.x * s, g.y * s, g.r * s, 0, Math.PI * 2);
        ctx.fillStyle = g.done ? 'rgba(57, 116, 90, 0.25)' : 'rgba(217, 146, 28, 0.16)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.setLineDash(g.done ? [] : [5, 4]);
        ctx.strokeStyle = g.done ? '#2d6a49' : '#c65e2e';
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = g.done ? '#1d4d34' : '#8d3a15';
        ctx.font = '700 ' + Math.round(9 * s) + 'px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(g.done ? '✓' + g.id : String(g.id), g.x * s, g.y * s - (g.id === 4 ? 12 * s : 0));
        ctx.restore();
      });
    }
    sim.walls.forEach(function (w) {
      RoboticsVisuals.barrier(ctx, w.x * s, w.y * s, w.w * s, w.h * s, 'wood');
    });
    var d = sim.distance();
    var pan = (90 - sim.pan) * Math.PI / 180;
    var ba = sim.heading + pan;
    var ox = sim.x + Math.cos(sim.heading) * 9, oy = sim.y + Math.sin(sim.heading) * 9;
    if (showBeam.checked) {
      var ex = (ox + Math.cos(ba) * d) * s, ey = (oy + Math.sin(ba) * d) * s;
      ctx.strokeStyle = d <= E.LIMITS.obstacleCm ? '#bb392c' : '#2c6578';
      ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ox * s, oy * s); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.setLineDash([]);
      RoboticsVisuals.disc(ctx, ex, ey, 4, '#f4f9f2');
      RoboticsVisuals.disc(ctx, ex, ey, 2.5, ctx.strokeStyle);
    }
    var led = sim.color.some(Boolean) ? 'rgb(' + sim.color.join(',') + ')' : '#517161';
    RoboticsVisuals.rover(ctx, sim.x * s, sim.y * s, sim.heading, 11 * s, {
      body: sim.bumped ? '#de624f' : '#efb44f', outline: '#4b3729',
      sensor: 'sonar', car: true, pan: pan, led: led
    });
    ctx.restore();
    ctx.fillStyle = '#12202a'; ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.fillText('mode: ' + sim.mode + (sim.bumped ? ' · BUMP!' : ''), 10, H - 10);
    if (scrimmage.active) {
      var cleared = scrimmage.gates.filter(function (g) { return g.done; }).length;
      var totalSec = scrimmage.elapsed + scrimmage.bumps * 5;
      var hudText = (scrimmage.finished ? 'DONE ' : 'TIME ') + totalSec.toFixed(1) + 's' +
        (scrimmage.bumps ? ' (+' + (scrimmage.bumps * 5) + 's)' : '') +
        ' · GATES ' + cleared + '/4' +
        (scrimmage.bestSec != null ? ' · BEST ' + scrimmage.bestSec.toFixed(1) + 's' : '');
      ctx.font = '700 11px "IBM Plex Mono", monospace';
      var tw = ctx.measureText(hudText).width + 16;
      ctx.fillStyle = scrimmage.finished ? 'rgba(29, 77, 52, 0.92)' : 'rgba(18, 32, 42, 0.88)';
      ctx.fillRect(W - tw - 8, 8, tw, 24);
      ctx.fillStyle = scrimmage.finished ? '#b7f5d4' : '#ffe396';
      ctx.textAlign = 'right';
      ctx.fillText(hudText, W - 16, 24);
      ctx.textAlign = 'left';
    }
    var pose = $('rc-pose');
    var deg = ((sim.heading * 180 / Math.PI % 360 + 360) % 360).toFixed(0);
    if (pose && !target && state.kind === 'sim') pose.textContent = 'x ' + sim.x.toFixed(0) + ' cm · y ' + sim.y.toFixed(0) + ' cm · heading ' + deg + '° · from start ' + Math.hypot(sim.x - 40, sim.y - 100).toFixed(0) + ' cm';
    var imuHeading = $('rc-imu-heading');
    if (imuHeading && !target && state.kind === 'sim') imuHeading.textContent = deg + '°';
  }

  // Keep mission timing and physics in sync when the canvas is off-screen.
  var lastPhysics = performance.now();
  setInterval(function () {
    var now = performance.now(), dt = Math.min(0.25, (now - lastPhysics) / 1000);
    lastPhysics = now;
    if (state.kind !== 'sim') return;
    if (!sim.left && !sim.right && sim.mode !== 'line' && sim.mode !== 'avoid' && sim.mode !== 'follow') return;
    while (dt > 1e-6) { var h = Math.min(0.05, dt); sim.step(h); dt -= h; }
    var last = trail[trail.length - 1];
    if (Math.hypot(sim.x - last.x, sim.y - last.y) >= 1.5) {
      trail.push({ x: sim.x, y: sim.y });
      if (trail.length > 700) trail.shift();
    }
  }, 30);
  if (window.SimKit && SimKit.loop) SimKit.loop(function () { if (state.kind === 'sim') drawSim(); }, { el: SimKit.stage('#rc-sim') });
  drawSim();

  // ---- Log -----------------------------------------------------------------
  var logEl = $('rc-log'), logLines = [];
  function log(dir, text) {
    logLines.push((dir === 'out' ? '→ ' : dir === 'in' ? '← ' : '· ') + text);
    if (logLines.length > 40) logLines.shift();
    if (logEl && !$('rc-log-pause').checked) { logEl.textContent = logLines.join('\n'); logEl.scrollTop = logEl.scrollHeight; }
  }

  function setStatus(text, kind) {
    var el = $('rc-status');
    el.textContent = text;
    el.dataset.kind = kind || '';
  }

  // ---- Connecting ----------------------------------------------------------
  var LINK_NAMES = { sim: 'Simulator', bluetooth: 'Bluetooth', wifi: 'Wi-Fi', usb: 'USB cable' };
  var why = {
    bluetooth: 'This browser can’t use Bluetooth. Use Chrome or Edge on a laptop, Chromebook, or Android (not iPhone/iPad).',
    usb: 'This browser can’t use USB serial. Use Chrome or Edge on a laptop or Chromebook.',
    wifi: ''
  };
  document.querySelectorAll('[data-rc-link]').forEach(function (btn) {
    var kind = btn.dataset.rcLink;
    if (!E.links[kind].supported()) { btn.disabled = true; btn.title = why[kind]; }
    btn.addEventListener('click', function () { connect(kind); });
  });
  $('rc-disconnect').addEventListener('click', function () { disconnect(true); });

  function bridgeUrl() { return ($('rc-bridge').value || E.DEFAULT_BRIDGE).trim(); }

  function connect(kind) {
    disconnect(false);
    var attempt = ++connectionAttempt;
    var link = kind === 'sim' ? new E.links.sim(sim) : kind === 'wifi' ? new E.links.wifi(bridgeUrl()) : new E.links[kind]();
    var car = new E.Car(link);
    var wrapWrite = link.write.bind(link);
    link.write = function (text) {
      var command = JSON.parse(text);
      if (command.N === 100) { cancelPending(); return wrapWrite(text); }
      if (kind !== 'sim' || !state.latency || ![2, 3, 4, 101].includes(command.N)) return wrapWrite(text);
      return new Promise(function (resolve, reject) {
        var pending = { resolve: resolve };
        pending.timer = setTimeout(function () {
          pendingWrites = pendingWrites.filter(function (p) { return p !== pending; });
          if (state.car !== car) { resolve(); return; }
          wrapWrite(text).then(resolve, reject);
        }, state.latency);
        pendingWrites.push(pending);
      });
    };
    car.on('send', function (t) { log('out', t); });
    car.on('receive', function (t) { log('in', t); });
    car.on('close', function () {
      if (state.car !== car) return;
      stopNow();
      state.car = null; state.kind = null;
      setStatus('Disconnected. ' + (kind === 'sim' ? '' : 'Check the car’s power switch and battery.'), 'off');
      document.body.classList.remove('rc-connected');
      updatePanels();
    });
    if (link.onStatus === undefined) link.onStatus = null;
    link.onStatus = function (info) { if (info.message) log('note', info.message); };
    setStatus('Connecting by ' + LINK_NAMES[kind] + '…', 'busy');
    car.connect().then(function (name) {
      if (attempt !== connectionAttempt) { car.close(); return; }
      state.car = car; state.kind = kind; state.link = link;
      state.lastSent = ''; state.moving = false;
      setStatus('Connected: ' + name, 'on');
      log('note', 'connected by ' + LINK_NAMES[kind]);
      document.body.classList.add('rc-connected');
      updatePanels();
      car.send(E.cmd.stop());
      announce('Connected to ' + name + '. Hold an arrow to drive. Space stops.');
    }, function (err) {
      if (attempt !== connectionAttempt) return;
      var msg = err && err.message ? err.message : String(err);
      if (/cancel|chooser|No port selected|User cancelled/i.test(msg)) msg = 'No car picked.';
      setStatus(msg, 'error');
      log('note', msg);
      try { link.close(); } catch (e) { /* never opened */ }
    });
  }

  function disconnect(say) {
    connectionAttempt++;
    var car = state.car;
    stopNow();
    cancelPending();
    state.car = null; state.kind = null;
    if (car) car.close();
    document.body.classList.remove('rc-connected');
    updatePanels();
    if (say) setStatus('Disconnected.', 'off');
  }

  function updatePanels() {
    var kind = state.kind;
    var showSim = kind === 'sim';
    var showCam = kind === 'wifi';
    $('rc-latency').disabled = kind !== 'sim';
    document.querySelectorAll('[data-rc-link]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.rcLink === kind)); });
    $('rc-disconnect').hidden = !kind;
    var cam = $('rc-camera'), img = $('rc-camera-img');
    var viewMessage = $('rc-view-message');
    cam.hidden = !showCam;
    canvas.hidden = !showSim;
    $('rc-sim-reset').hidden = !showSim;
    if ($('rc-scrimmage-btn')) $('rc-scrimmage-btn').hidden = !showSim;
    $('rc-sim-note').hidden = !showSim;
    $('rc-view-title').textContent = showSim ? 'Simulator room' : showCam ? 'Live camera' : 'Car view';
    viewMessage.hidden = showSim || showCam;
    viewMessage.textContent = kind ? 'Camera available over Wi-Fi. Use Sensors for live readings.' : 'Choose a connection to get started.';
    if (showCam) {
      img.onerror = function () { $('rc-camera-msg').textContent = 'No camera picture. (The simulated bridge has no camera; on a real car, check that the camera board’s light is on.)'; };
      img.onload = function () { $('rc-camera-msg').textContent = ''; };
      img.src = state.link.cameraUrl() + '?t=' + Date.now();
    } else if (img.src) { img.removeAttribute('src'); }
    document.querySelectorAll('.rc-needs-car').forEach(function (el) { el.disabled = !kind; });
    changeListeners.forEach(function (fn) { fn(kind); });
  }

  // ---- Sending, with a safety stop -----------------------------------------
  function sendDrive(command) {
    if (!state.car) return;
    var text = JSON.stringify(command), now = Date.now();
    var isStop = command.N === 100;
    if (isStop) {
      if (!state.moving && state.lastSent === text) return;
      state.moving = false; state.mode = 'standby';
    } else {
      if (text === state.lastSent && now - state.lastSentAt < RESEND_MS) return;
      state.moving = true;
      state.mode = 'drive';
      setModeButtons(null);
    }
    state.lastSent = text; state.lastSentAt = now;
    state.car.send(command);
    showCommand(command);
  }

  function stopNow() {
    cancelPending();
    inputLocked = true;
    state.pad = null;
    stopMission();
    state.stick.active = false;
    document.querySelectorAll('.is-held').forEach(function (b) { b.classList.remove('is-held'); });
    state.stick.x = state.stick.y = 0; state.keys = {};
    centerKnob();
    if (state.car) { state.car.send(E.cmd.stop()); state.lastSent = JSON.stringify(E.cmd.stop()); }
    state.moving = false; state.mode = 'standby'; setModeButtons(null);
    showCommand(E.cmd.stop());
  }

  var cmdEl = $('rc-command');
  function showCommand(c) {
    var words = {
      100: 'stop',
      3: { 1: 'spin left', 2: 'spin right', 3: 'forward', 4: 'backward' }[c.D1],
      4: 'curve (right side ' + c.D1 + ', left side ' + c.D2 + ')'
    }[c.N] || '';
    cmdEl.textContent = JSON.stringify(c) + (words ? '  ·  ' + words + (c.N === 3 ? ' at ' + c.D2 : '') : '');
  }

  // Combine every input into one x/y.
  function wanted() {
    if (document.hidden || inputLocked) return null;
    var k = state.keys, x = 0, y = 0;
    if (k.up) y += 1; if (k.down) y -= 1; if (k.left) x -= 1; if (k.right) x += 1;
    if (x || y) return { x: x, y: y };
    if (state.stick.active) return { x: state.stick.x, y: state.stick.y };
    if (state.pad) return state.pad;
    return null;
  }

  function speed() { return Number($('rc-speed').value); }

  setInterval(function () {
    pollGamepad();
    if (!state.car || state.mission) return;
    var w = wanted();
    if (w) {
      var sx = w.x, sy = w.y;
      if ($('rc-expo') && $('rc-expo').checked) {
        sx = 0.35 * sx + 0.65 * sx * sx * sx;
        sy = 0.35 * sy + 0.65 * sy * sy * sy;
      }
      sendDrive(E.mixJoystick(sx, sy, speed()));
    }
    else if (state.moving) sendDrive(E.cmd.stop());
  }, 60);

  // ---- Joystick ------------------------------------------------------------
  var pad = $('rc-stick'), knob = pad.querySelector('.rc-knob');
  function centerKnob() { knob.style.transform = 'translate(-50%,-50%)'; }
  function stickFrom(e) {
    var r = pad.getBoundingClientRect(), R = r.width / 2;
    var dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R;
    var m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    state.stick.x = dx; state.stick.y = -dy;
    knob.style.transform = 'translate(calc(-50% + ' + (dx * R * 0.72) + 'px), calc(-50% + ' + (dy * R * 0.72) + 'px))';
  }
  pad.addEventListener('pointerdown', function (e) { inputLocked = false; pad.setPointerCapture(e.pointerId); state.stick.active = true; stickFrom(e); e.preventDefault(); });
  pad.addEventListener('pointermove', function (e) { if (state.stick.active) stickFrom(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
    pad.addEventListener(ev, function () { state.stick.active = false; state.stick.x = state.stick.y = 0; centerKnob(); });
  });

  // Hold-to-drive arrow buttons (bigger targets for young drivers).
  document.querySelectorAll('[data-rc-hold]').forEach(function (b) {
    var dir = b.dataset.rcHold;
    function on(e) { inputLocked = false; e.preventDefault(); state.keys[dir] = true; b.classList.add('is-held'); if (b.setPointerCapture && e.pointerId != null) b.setPointerCapture(e.pointerId); }
    function off() { state.keys[dir] = false; b.classList.remove('is-held'); }
    b.addEventListener('pointerdown', on);
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { b.addEventListener(ev, off); });
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); inputLocked = false; state.keys[dir] = true; } });
    b.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); off(); } });
    b.addEventListener('blur', off);
  });

  // ---- Keyboard ------------------------------------------------------------
  var KEYMAP = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
  var cockpit = $('rc-cockpit');
  var tablist = cockpit.querySelector('.rc-tabs');
  var tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  function selectTool(tab) {
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      $(item.getAttribute('aria-controls')).hidden = !selected;
    });
    if (tab.id === 'rc-tab-messages' && !$('rc-log-pause').checked) logEl.scrollTop = logEl.scrollHeight;
  }
  tablist.addEventListener('click', function (e) {
    var tab = e.target.closest('[role="tab"]');
    if (tab) selectTool(tab);
  });
  tablist.addEventListener('keydown', function (e) {
    var index = tabs.indexOf(e.target);
    if (index === -1) return;
    if (e.key === 'Home') index = 0;
    else if (e.key === 'End') index = tabs.length - 1;
    else if (e.key === 'ArrowLeft') index = (index + tabs.length - 1) % tabs.length;
    else if (e.key === 'ArrowRight') index = (index + 1) % tabs.length;
    else return;
    e.preventDefault();
    selectTool(tabs[index]);
    tabs[index].focus();
  });
  function cockpitInView() {
    var r = cockpit.getBoundingClientRect();
    return r.bottom > 80 && r.top < window.innerHeight - 80;
  }
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    var editing = e.target.isContentEditable || e.target.closest('input, select, textarea');
    if (e.key === ' ' || e.key === 'Escape') {
      // A running program (Mission tab or Code studio) stops from anywhere on the page.
      if (!state.car || !(cockpitInView() || state.mission)) return;
      if (e.key === ' ' && (editing || e.target.closest('button, a, summary, .rc-log'))) return;
      stopNow();
      if (e.key === ' ') e.preventDefault();
      return;
    }
    var dir = KEYMAP[e.key];
    if (!dir || !state.car || !cockpitInView()) return;
    if (editing || e.target.closest('.rc-tabs, .rc-log')) return;
    if (e.key.startsWith('Arrow') && e.target.closest('.rc-tool-panel:not(#rc-tool-drive)')) return;
    e.preventDefault();
    inputLocked = false;
    state.keys[dir] = true;
  });
  document.addEventListener('keyup', function (e) { var dir = KEYMAP[e.key]; if (dir) state.keys[dir] = false; });
  // Losing focus or hiding the tab must never leave the car driving.
  window.addEventListener('blur', stopNow);
  document.addEventListener('visibilitychange', function () { if (document.hidden && state.car) stopNow(); });
  window.addEventListener('pagehide', function () { if (state.car) state.car.close(); });

  // ---- Gamepad -------------------------------------------------------------
  function pollGamepad() {
    var pads = navigator.getGamepads ? navigator.getGamepads() : [];
    var gp = null;
    for (var i = 0; i < pads.length; i++) if (pads[i]) { gp = pads[i]; break; }
    if (!gp) { state.pad = null; return; }
    var x = gp.axes[0] || 0, y = -(gp.axes[1] || 0);
    if (gp.buttons[12] && gp.buttons[12].pressed) y = 1;
    if (gp.buttons[13] && gp.buttons[13].pressed) y = -1;
    if (gp.buttons[14] && gp.buttons[14].pressed) x = -1;
    if (gp.buttons[15] && gp.buttons[15].pressed) x = 1;
    if (gp.buttons[1] && gp.buttons[1].pressed) { stopNow(); return; } // B / circle
    if (Math.hypot(x, y) <= 0.2 && !document.hidden) inputLocked = false;
    state.pad = Math.hypot(x, y) > 0.2 ? { x: x, y: y } : null;
    var padNote = $('rc-pad-note');
    if (padNote) padNote.textContent = 'Gamepad: ' + (gp.id.split('(')[0].trim() || 'connected') + ' · left stick drives, B stops';
  }

  // ---- Stop, speed, modes, head, light -------------------------------------
  $('rc-stop').addEventListener('click', stopNow);
  var speedEl = $('rc-speed'), speedOut = $('rc-speed-out');
  var speedPresets = document.querySelectorAll('[data-rc-speed]');
  function syncSpeedPresets() {
    var cur = speedEl.value;
    speedPresets.forEach(function (btn) { btn.setAttribute('aria-pressed', String(btn.dataset.rcSpeed === cur)); });
  }
  speedEl.addEventListener('input', function () {
    speedOut.textContent = this.value;
    syncSpeedPresets();
  });
  speedPresets.forEach(function (btn) {
    btn.addEventListener('click', function () {
      speedEl.value = btn.dataset.rcSpeed;
      speedEl.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  syncSpeedPresets();

  function setModeButtons(name) {
    document.querySelectorAll('[data-rc-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.rcMode === name)); });
  }
  document.querySelectorAll('[data-rc-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!state.car) return;
      stopNow();
      state.moving = false; state.mode = b.dataset.rcMode;
      state.car.send(E.cmd.mode(b.dataset.rcMode));
      state.lastSent = '';
      setModeButtons(b.dataset.rcMode);
      announce(b.textContent.trim() + ' mode. The car is driving itself. Press Stop to take over.');
    });
  });

  var panTimer = 0;
  $('rc-pan').addEventListener('input', function () {
    var v = Number(this.value);
    $('rc-pan-out').textContent = v + '°';
    clearTimeout(panTimer);
    // The firmware pauses about half a second per servo move; don't queue dozens.
    panTimer = setTimeout(function () { if (state.car) state.car.send(E.cmd.servo(1, v)); }, 180);
  });

  $('rc-light').addEventListener('change', function () {
    var hex = this.value.replace('#', '');
    if (state.car) state.car.send(E.cmd.light(parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)));
  });
  $('rc-light-off').addEventListener('click', function () { if (state.car) state.car.send(E.cmd.light(0, 0, 0)); });

  $('rc-latency').addEventListener('change', function () {
    stopNow();
    state.latency = Number(this.value);
    log('note', state.latency ? 'simulator movement commands now wait ' + state.latency + ' ms before it leaves' : 'no added delay');
  });

  // ---- Sensors -------------------------------------------------------------
  // The factory firmware drops out of driving (and out of line-follow mode)
  // whenever it answers a line-sensor question, so those are read only while parked.
  function pollSensors() {
    if (!state.polling) return;
    var car = state.car;
    if (!car) { setTimeout(pollSensors, 500); return; }
    var parked = !state.moving && !state.mission && state.mode !== 'line' && state.mode !== 'avoid' && state.mode !== 'follow';
    car.ask(E.cmd.distance(), 900).then(function (cm) {
      showDistance(cm);
      if (!parked || state.moving || state.mission || state.mode !== 'standby' || state.car !== car) return null;
      return car.ask(E.cmd.lifted(), 900).then(function (lifted) {
        var imuState = $('rc-imu-state');
        if (imuState) imuState.textContent = String(lifted).trim() === 'true' ? 'Lifted (wheels off floor)' : 'Level (on floor)';
        return car.ask(E.cmd.line(0)).then(function (l) {
          return car.ask(E.cmd.line(1)).then(function (m) {
            return car.ask(E.cmd.line(2)).then(function (r) { showLine([l, m, r]); });
          });
        });
      });
    }).then(function () {
      $('rc-line-note').textContent = parked ? '' : 'Line sensors pause while the car drives (the factory code stops to answer them).';
      setTimeout(pollSensors, 350);
    });
  }
  $('rc-poll').addEventListener('change', function () {
    state.polling = this.checked;
    if (state.polling) pollSensors();
  });
  function showDistance(cm) {
    var n = Number(cm);
    var out = $('rc-dist'), bar = $('rc-dist-bar');
    if (cm == null || isNaN(n)) { out.textContent = '—'; return; }
    out.textContent = n + ' cm';
    bar.style.setProperty('--rc-fill', Math.min(100, n / 150 * 100) + '%');
    bar.dataset.near = String(n <= E.LIMITS.obstacleCm);
  }
  function showLine(vals) {
    ['L', 'M', 'R'].forEach(function (k, idx) {
      var v = Number(vals[idx]), el = $('rc-line-' + k);
      var on = v >= E.LIMITS.lineLow && v <= E.LIMITS.lineHigh;
      el.querySelector('b').textContent = isNaN(v) ? '—' : v;
      el.dataset.on = String(on);
      el.dataset.air = String(v > E.LIMITS.lineHigh);
    });
  }

  // ---- Missions (a tiny program) -------------------------------------------
  var ACTIONS = {
    forward: { label: 'Forward', run: function (sp) { return E.cmd.move(3, sp); } },
    backward: { label: 'Backward', run: function (sp) { return E.cmd.move(4, sp); } },
    left: { label: 'Spin left', run: function (sp) { return E.cmd.move(1, sp); } },
    right: { label: 'Spin right', run: function (sp) { return E.cmd.move(2, sp); } },
    wait: { label: 'Wait', run: function () { return E.cmd.stop(); } },
    light: { label: 'Light: random colour', once: true, run: function () { return E.cmd.light(Math.random() * 255, Math.random() * 255, Math.random() * 255); } }
  };
  var PRESETS = {
    square: [['forward', 1.2], ['right', 0.55], ['forward', 1.2], ['right', 0.55], ['forward', 1.2], ['right', 0.55], ['forward', 1.2], ['right', 0.55]],
    dance: [['light', 0], ['left', 0.4], ['right', 0.4], ['light', 0], ['forward', 0.4], ['backward', 0.4], ['light', 0], ['left', 1.6]],
    zigzag: [['forward', 0.8], ['left', 0.3], ['forward', 0.8], ['right', 0.6], ['forward', 0.8], ['left', 0.6], ['forward', 0.8]]
  };
  var steps = $('rc-steps');
  function addStep(action, secs) {
    var li = document.createElement('li');
    var opts = Object.keys(ACTIONS).map(function (k) { return '<option value="' + k + '"' + (k === action ? ' selected' : '') + '>' + ACTIONS[k].label + '</option>'; }).join('');
    li.innerHTML = '<div class="rc-step-controls"><select aria-label="Action">' + opts + '</select>' +
      '<label class="rc-secs"><input type="number" min="0" max="10" step="0.1" value="' + (secs == null ? 1 : secs) + '" aria-label="Seconds"> s</label>' +
      '<button type="button" class="rc-mini" data-up aria-label="Move step up">↑</button>' +
      '<button type="button" class="rc-mini" data-del aria-label="Delete step">✕</button></div>';
    li.querySelector('[data-del]').addEventListener('click', function () { li.remove(); });
    li.querySelector('[data-up]').addEventListener('click', function () { if (li.previousElementSibling) steps.insertBefore(li, li.previousElementSibling); });
    steps.appendChild(li);
  }
  function loadPreset(name) { steps.innerHTML = ''; PRESETS[name].forEach(function (s) { addStep(s[0], s[1]); }); }
  $('rc-add-step').addEventListener('click', function () { addStep('forward', 1); });
  $('rc-preset').addEventListener('change', function () { if (this.value) loadPreset(this.value); this.value = ''; });
  loadPreset('square');

  var missionTimer = 0, programStop = null;
  function stopMission() {
    if (!state.mission) return;
    state.mission = false;
    // A Code studio program is running: STOP, Space, Escape, blur and hiding the tab all end it.
    if (programStop) { var end = programStop; programStop = null; end(); }
    clearTimeout(missionTimer);
    steps.querySelectorAll('li').forEach(function (li) { li.classList.remove('is-running'); });
    $('rc-run').textContent = '▶ Run mission';
    if (state.car) state.car.send(E.cmd.stop());
    state.moving = false;
  }
  $('rc-run').addEventListener('click', function () {
    if (state.mission) { stopMission(); return; }
    if (!state.car) return;
    var items = Array.prototype.slice.call(steps.querySelectorAll('li'));
    if (!items.length) return;
    stopNow();
    state.mission = true;
    this.textContent = '■ Stop mission';
    var idx = 0;
    function next() {
      items.forEach(function (li) { li.classList.remove('is-running'); });
      if (!state.mission) return;
      if (idx >= items.length) { stopNow(); announce('Mission complete.'); return; }
      var li = items[idx++], act = ACTIONS[li.querySelector('select').value];
      var secs = Math.min(10, Math.max(0, Number(li.querySelector('input').value) || 0));
      li.classList.add('is-running');
      var c = act.run(speed()), end = Date.now() + secs * 1000;
      if (state.car) { state.car.send(E.cmd.stop()); state.car.send(c); showCommand(c); }
      state.moving = c.N !== 100;
      (function keep() {
        if (!state.mission) return;
        if (Date.now() >= end) { next(); return; }
        // Repeat the command so the Wi-Fi safety stop knows we're still here.
        if (!act.once && c.N !== 100 && state.car) state.car.send(c);
        missionTimer = setTimeout(keep, Math.min(RESEND_MS, Math.max(10, end - Date.now())));
      })();
    }
    next();
  });

  // ---- Misc ----------------------------------------------------------------
  var scrimBtn = $('rc-scrimmage-btn');
  if (scrimBtn) {
    scrimBtn.addEventListener('click', function () {
      scrimmage.active = !scrimmage.active;
      scrimBtn.setAttribute('aria-pressed', String(scrimmage.active));
      if (scrimmage.active) {
        stopNow();
        resetSimPose();
        resetScrimmage();
        drawSim();
        announce('Scrimmage course active. Pass gates 1, 2, 3, then stop cleanly inside gate 4.');
      } else {
        resetScrimmage();
        drawSim();
      }
    });
  }
  $('rc-sim-reset').addEventListener('click', function () { stopNow(); resetSimPose(); resetScrimmage(); drawSim(); announce('Simulator reset to x 40, y 100, facing right.'); });
  $('rc-log-clear').addEventListener('click', function () { logLines = []; logEl.textContent = ''; });

  // ---- Interactive ELEGOO IR Remote Control --------------------------------
  var irReadout = $('rc-ir-readout');
  var irColors = [
    ['Cyan', 0, 220, 255],
    ['Green', 0, 220, 60],
    ['Yellow', 242, 191, 63],
    ['Purple', 160, 0, 255],
    ['Red', 255, 50, 50],
    ['Off', 0, 0, 0]
  ];
  var irColorIdx = 0;
  function setIrNote(msg) { if (irReadout) irReadout.textContent = msg; }
  function triggerMode(modeName) {
    if (!state.car) return;
    stopNow();
    state.moving = false; state.mode = modeName;
    state.car.send(E.cmd.mode(modeName));
    state.lastSent = '';
    setModeButtons(modeName);
    showCommand(E.cmd.mode(modeName));
  }
  function setPan(deg) {
    var panEl = $('rc-pan'), panOut = $('rc-pan-out');
    if (panEl) panEl.value = String(deg);
    if (panOut) panOut.textContent = deg + '°';
    if (state.car) {
      var c = E.cmd.servo(1, deg);
      state.car.send(c);
      showCommand(c);
    }
  }
  document.querySelectorAll('[data-rc-ir]').forEach(function (btn) {
    var key = btn.dataset.rcIr;
    if (key === 'up' || key === 'down' || key === 'left' || key === 'right') {
      var labels = { up: 'Forward', down: 'Backward', left: 'Spin Left', right: 'Spin Right' };
      function irOn(e) {
        inputLocked = false; e.preventDefault(); state.keys[key] = true; btn.classList.add('is-held');
        if (btn.setPointerCapture && e.pointerId != null) btn.setPointerCapture(e.pointerId);
        setIrNote('IR ' + btn.textContent.trim() + ' · ' + labels[key]);
      }
      function irOff() { state.keys[key] = false; btn.classList.remove('is-held'); }
      btn.addEventListener('pointerdown', irOn);
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { btn.addEventListener(ev, irOff); });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); inputLocked = false; state.keys[key] = true; setIrNote('IR ' + btn.textContent.trim() + ' · ' + labels[key]); }
      });
      btn.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); irOff(); } });
      btn.addEventListener('blur', irOff);
      return;
    }
    btn.addEventListener('click', function () {
      if (key === 'ok') { stopNow(); setIrNote('IR OK · Emergency Stop {"N":100}'); }
      else if (key === '1' || key === '2' || key === '3') {
        var sp = { '1': '90', '2': '150', '3': '220' }[key];
        speedEl.value = sp;
        speedEl.dispatchEvent(new Event('input', { bubbles: true }));
        setIrNote('IR ' + key + ' · Speed ' + sp + ' / 255');
      } else if (key === '4' || key === '5' || key === '6') {
        var m = { '4': 'line', '5': 'avoid', '6': 'follow' }[key];
        triggerMode(m);
        setIrNote('IR ' + key + ' · Auto mode: ' + m);
      } else if (key === '7' || key === '8' || key === '9') {
        var deg = { '7': 160, '8': 90, '9': 20 }[key];
        setPan(deg);
        setIrNote('IR ' + key + ' · Look head ' + deg + '°');
      } else if (key === '*') {
        var c = irColors[irColorIdx++ % irColors.length];
        if (state.car) { var lc = E.cmd.light(c[1], c[2], c[3]); state.car.send(lc); showCommand(lc); }
        setIrNote('IR * · RGB LED: ' + c[0]);
      } else if (key === '0') {
        if (state.kind === 'sim') { $('rc-sim-reset').click(); setIrNote('IR 0 · Simulator reset'); }
        else { setPan(90); setIrNote('IR 0 · Center head 90°'); }
      } else if (key === '#') {
        var runBtn = $('rc-run');
        if (runBtn && !runBtn.disabled) runBtn.click();
        setIrNote('IR # · Toggle mission');
      }
    });
  });

  function announce(msg) {
    if (window.RobotAutonomy && RobotAutonomy.announce) RobotAutonomy.announce(msg);
  }

  // Show where this page is served from, so the Wi-Fi steps match.
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || /^\d+\.\d+\.\d+\.\d+$/.test(location.hostname)) {
    if (location.port) $('rc-bridge').value = 'ws://' + location.host;
  }
  // ---- Hooks for the Code studio (robot-car-studio.js) ---------------------
  var changeListeners = [];
  window.RobotCarPilot = {
    car: function () { return state.car; },
    kind: function () { return state.kind; },
    speed: speed,
    drawInto: function (cv) { drawSim(cv); },
    resetSim: function () { stopNow(); resetSimPose(); resetScrimmage(); drawSim(); },
    // A program takes the wheel: the joystick loop stays quiet and line sensors aren't polled.
    begin: function (onStop) { stopNow(); state.mission = true; programStop = onStop; },
    end: function () { programStop = null; state.mission = false; state.moving = false; },
    stop: stopNow,
    sent: function (c) { if (c.N === 3 || c.N === 4 || c.N === 100) showCommand(c); },
    log: function (text) { log('note', text); },
    announce: announce,
    onChange: function (fn) { changeListeners.push(fn); },
    missionSteps: function () {
      return Array.prototype.map.call(steps.querySelectorAll('li'), function (li) { return [li.querySelector('select').value, Number(li.querySelector('input').value) || 0]; });
    }
  };

  var params = new URLSearchParams(location.search);
  updatePanels();
  if (params.get('link') === 'wifi') connect('wifi');
  else connect('sim');
})();
