/* Live Sound Reinforcement lesson (live-sound-reinforcement.html): wires all 9 labs to LiveSound & AudioLabSynth. */
(function () {
  'use strict';
  var L = window.LiveSound;
  var Synth = window.AudioLabSynth;
  var SK = window.SimKit;
  if (!L) return;

  var SVGNS = 'http://www.w3.org/2000/svg';
  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function num(id) { return parseFloat($(id).value); }
  function fmt(x, places) { return x.toFixed(places == null ? 1 : places); }
  function db(x, places) { return (x >= 0 ? '+' : '−') + fmt(Math.abs(x), places) + ' dB'; }
  function hz(f) { return f >= 1000 ? (f / 1000).toFixed(f >= 10000 ? 0 : 2).replace(/\.?0+$/, '') + ' kHz' : Math.round(f) + ' Hz'; }
  function metres(m) { return m < 1 ? Math.round(m * 100) + ' cm' : fmt(m, m < 10 ? 1 : 0) + ' m'; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function el(tag, attrs, text) {
    var n = document.createElementNS(SVGNS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function setReadout(node, html, tone) {
    if (!node) return;
    node.innerHTML = html;
    node.classList.remove('good', 'warn', 'bad');
    if (tone) node.classList.add(tone);
  }

  function segmented(attr, onChange) {
    var buttons = all('[' + attr + ']');
    if (!buttons.length) return function () { return ''; };
    var value = (buttons.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || buttons[0]).getAttribute(attr);
    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        value = b.getAttribute(attr);
        buttons.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        onChange(value);
      });
    });
    return function (nextVal) {
      if (nextVal !== undefined) {
        value = String(nextVal);
        buttons.forEach(function (o) { o.setAttribute('aria-pressed', String(o.getAttribute(attr) === value)); });
      }
      return value;
    };
  }

  function onInput(ids, fn) {
    ids.forEach(function (id) {
      var n = $(id);
      if (!n) return;
      n.addEventListener('input', fn);
      n.addEventListener('change', fn);
    });
  }

  function isVisiblePanel(node) {
    var panel = node && node.closest ? node.closest('.te-wb-panel') : null;
    return !panel || !panel.hidden;
  }

  /* ── Shared Ear-Safe Web Audio Context ── */
  var sharedAudio = null;
  var stopCallbacks = [];

  function getAudio() {
    if (!Synth) return null;
    if (!sharedAudio) {
      sharedAudio = Synth.createContext({ gain: 0.68 });
    }
    if (sharedAudio) sharedAudio.resume();
    return sharedAudio;
  }

  function registerAudioStopper(fn) {
    stopCallbacks.push(fn);
  }

  function stopAllAudio() {
    stopCallbacks.forEach(function (fn) { try { fn(); } catch (e) {} });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopAllAudio();
  });

  /* ── Workbench Tabs & Hash Navigation ── */
  var tabButtons = all('#live-sound-workbench [role="tab"][data-panel]');
  var tabPanels = all('#live-sound-workbench .te-wb-panel');
  var HASH_TABS = {
    '#ring-out': 'ring-out',
    '#feedback': 'feedback',
    '#placement': 'placement',
    '#inverse-square': 'inverse-square',
    '#hum-safety': 'hum-safety'
  };

  function activateTab(panelId, moveFocus) {
    stopAllAudio();
    tabButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-panel') === panelId;
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.tabIndex = active ? 0 : -1;
      if (active && moveFocus) btn.focus();
    });
    tabPanels.forEach(function (panel) {
      panel.hidden = panel.id !== panelId;
    });
    window.dispatchEvent(new CustomEvent('live-sound-tab-shown', { detail: panelId }));
  }

  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () { activateTab(btn.getAttribute('data-panel'), false); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var dir = e.key === 'ArrowRight' ? 1 : -1;
        activateTab(tabButtons[(idx + dir + tabButtons.length) % tabButtons.length].getAttribute('data-panel'), true);
        e.preventDefault();
      }
    });
  });

  function syncHash() {
    var target = HASH_TABS[window.location.hash];
    if (target) activateTab(target, false);
  }
  window.addEventListener('hashchange', syncHash);
  syncHash();

  /* ── 1. Ring-Out 31-Band EQ (Animated RTA + Draggable Faders + Program PA) ── */
  (function ringLab() {
    var canvas = $('ring-canvas');
    if (!canvas) return;
    var PAD = { l: 46, r: 12, t: 14, b: 26 };
    var DB_MIN = -42, DB_MAX = 12;
    var seed = 7;
    var room = L.createRoom(seed);
    var cuts = {}, history = [];
    var startGain = L.maxStableGain(room, {});
    var ear = false;
    var selectedBand = L.GEQ_BANDS[17];
    var rtaLevels = L.GEQ_BANDS.map(function () { return -38; });
    var rtaPeaks = L.GEQ_BANDS.map(function () { return -38; });
    var ringPhase = 0;

    var geq = $('ring-geq');
    var nudgeLabel = $('ring-nudge-band');
    var bandButtons = L.GEQ_BANDS.map(function (b) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ls-band';
      btn.dataset.band = b;
      btn.innerHTML = '<i></i><span>' + (b >= 1000 ? (b / 1000) + 'k' : b) + '</span>';

      var dragState = null;
      btn.addEventListener('pointerdown', function (e) {
        selectedBand = b;
        dragState = { y0: e.clientY, startCut: cuts[b] || 0, moved: false };
        try { btn.setPointerCapture(e.pointerId); } catch (err) {}
      });
      btn.addEventListener('pointermove', function (e) {
        if (!dragState) return;
        var dy = e.clientY - dragState.y0;
        if (Math.abs(dy) > 4) dragState.moved = true;
        if (!dragState.moved) return;
        var rect = btn.getBoundingClientRect();
        var rel = clamp((e.clientY - rect.top - 4) / Math.max(20, rect.height - 22), 0, 1);
        var nextCut = Math.round(rel * 4) * 3;
        setBandCut(b, nextCut, nextCut > (cuts[b] || 0));
      });
      btn.addEventListener('pointerup', function (e) {
        if (!dragState) return;
        var wasMoved = dragState.moved;
        dragState = null;
        try { btn.releasePointerCapture(e.pointerId); } catch (err) {}
        if (!wasMoved) {
          var cur = cuts[b] || 0;
          if (e.shiftKey) setBandCut(b, Math.max(0, cur - 3), false);
          else if (cur >= 12) setBandCut(b, 0, false);
          else setBandCut(b, cur + 3, true);
        }
      });
      btn.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          selectedBand = b;
          var delta = e.key === 'ArrowDown' ? 3 : -3;
          setBandCut(b, clamp((cuts[b] || 0) + delta, 0, 12), delta > 0);
          e.preventDefault();
        }
      });
      geq.appendChild(btn);
      return btn;
    });

    function setBandCut(band, nextCut, recordHistory) {
      var prev = cuts[band] || 0;
      nextCut = clamp(nextCut, 0, 12);
      if (nextCut === prev) {
        render();
        return;
      }
      if (recordHistory && nextCut > prev) history.push(band);
      if (nextCut <= 0) delete cuts[band];
      else cuts[band] = nextCut;
      render();
    }

    if ($('ring-nudge-cut')) $('ring-nudge-cut').addEventListener('click', function () { setBandCut(selectedBand, (cuts[selectedBand] || 0) + 3, true); });
    if ($('ring-nudge-boost')) $('ring-nudge-boost').addEventListener('click', function () { setBandCut(selectedBand, (cuts[selectedBand] || 0) - 3, false); });

    var surface = SK ? SK.canvas2d(canvas, {
      onResize: function () { draw(num('ring-master'), 0); }
    }) : null;

    function getSize() {
      return {
        w: surface && surface.width > 10 ? surface.width : (canvas.clientWidth || 900),
        h: surface && surface.height > 10 ? surface.height : (canvas.clientHeight || 220),
        ctx: surface ? surface.ctx : canvas.getContext('2d')
      };
    }

    function fx(f, W) { return PAD.l + (Math.log(f / 20) / Math.log(1000)) * (W - PAD.l - PAD.r); }
    function fy(d, H) { return PAD.t + (DB_MAX - d) / (DB_MAX - DB_MIN) * (H - PAD.t - PAD.b); }

    canvas.addEventListener('click', function (e) {
      var rect = canvas.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var W = rect.width;
      var frac = clamp((x - PAD.l) / Math.max(1, W - PAD.l - PAD.r), 0, 1);
      var freq = 20 * Math.pow(1000, frac);
      var band = L.nearestBand(freq);
      selectedBand = band;
      var g = L.loopGain(room, band) + L.eqGain(cuts, band) + num('ring-master');
      if (e.shiftKey) setBandCut(band, (cuts[band] || 0) - 3, false);
      else if (g > -3 || (cuts[band] || 0) < 12) setBandCut(band, (cuts[band] || 0) + 3, true);
      else render();
    });

    function draw(master, dt) {
      var sz = getSize();
      var ctx = sz.ctx, W = sz.w, H = sz.h;
      if (!ctx || W < 20 || H < 20) return;

      var rp = L.ringPoint(room, cuts, master);
      ringPhase += (dt || 0.016) * 7;

      // Update simulated live RTA bars
      var activeAudio = !!ringAudio || !!progAudio;
      L.GEQ_BANDS.forEach(function (b, idx) {
        var g = L.loopGain(room, b) + L.eqGain(cuts, b) + master;
        var progBoost = progAudio ? (10 + 5 * Math.sin(ringPhase * 0.45 + idx * 0.7)) : 0;
        var ringEnergy = rp.rings && b === rp.band ? (2 + Math.min(10, rp.loop * 1.4)) : 0;
        var target = clamp(g - (activeAudio ? 2 : 10) + progBoost * 0.45 + ringEnergy, DB_MIN, DB_MAX - 1);
        rtaLevels[idx] = rtaLevels[idx] + (target - rtaLevels[idx]) * Math.min(1, (dt || 0.016) * 10);
        rtaPeaks[idx] = Math.max(rtaLevels[idx], rtaPeaks[idx] - (dt || 0.016) * 6);
      });

      ctx.clearRect(0, 0, W, H);
      ctx.font = '600 10.5px system-ui, sans-serif';

      // Grid
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.fillStyle = '#b7c0cc';
      ctx.lineWidth = 1;
      ctx.beginPath();
      [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000].forEach(function (f) {
        var x = fx(f, W); ctx.moveTo(x, PAD.t); ctx.lineTo(x, H - PAD.b);
      });
      for (var d = -40; d <= 10; d += 10) {
        var y = fy(d, H); ctx.moveTo(PAD.l, y); ctx.lineTo(W - PAD.r, y);
      }
      ctx.stroke();

      // Live RTA Bars in background
      var barW = Math.max(3, (W - PAD.l - PAD.r) / 36);
      L.GEQ_BANDS.forEach(function (b, idx) {
        var bx = fx(b, W) - barW / 2;
        var by = fy(rtaLevels[idx], H);
        var base = fy(DB_MIN, H);
        var isHot = rtaLevels[idx] >= -2 || (rp.rings && b === rp.band);
        ctx.fillStyle = isHot ? 'rgba(255, 118, 108, 0.28)' : 'rgba(89, 200, 216, 0.16)';
        ctx.fillRect(bx, by, barW, Math.max(0, base - by));
        var py = fy(rtaPeaks[idx], H);
        ctx.fillStyle = isHot ? 'rgba(255, 118, 108, 0.7)' : 'rgba(117, 213, 227, 0.45)';
        ctx.fillRect(bx, py, barW, 2);
      });

      // Selected band column highlight
      var selX = fx(selectedBand, W);
      ctx.fillStyle = 'rgba(240, 180, 72, 0.08)';
      ctx.fillRect(selX - barW * 0.75, PAD.t, barW * 1.5, H - PAD.t - PAD.b);

      // Axis labels
      ctx.fillStyle = '#c2ccd6';
      ctx.textAlign = 'center';
      [[31.5, '31'], [63, '63'], [125, '125'], [250, '250'], [500, '500'], [1000, '1k'], [2000, '2k'], [4000, '4k'], [8000, '8k'], [16000, '16k']].forEach(function (p) {
        ctx.fillText(p[1], fx(p[0], W), H - 8);
      });
      ctx.textAlign = 'right';
      for (d = -40; d <= 10; d += 10) ctx.fillText((d > 0 ? '+' : '') + d, PAD.l - 7, fy(d, H) + 3.5);

      // 0 dB feedback threshold line
      ctx.strokeStyle = '#ff766c';
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(PAD.l, fy(0, H)); ctx.lineTo(W - PAD.r, fy(0, H)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ff988f';
      ctx.textAlign = 'left';
      ctx.fillText('0 dB loop gain: feedback threshold', PAD.l + 6, fy(0, H) - 5);

      // 31-band GEQ curve (anchored at -30 dB visual baseline)
      ctx.strokeStyle = '#66d28a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (var f = 20; f <= 20000; f *= 1.02) {
        var yy = fy(-30 + L.eqGain(cuts, f), H);
        if (f === 20) ctx.moveTo(fx(f, W), yy); else ctx.lineTo(fx(f, W), yy);
      }
      ctx.stroke();
      ctx.fillStyle = '#8ee6ab';
      ctx.fillText('31-band GEQ cut curve', fx(22, W), fy(-30, H) - 6);

      if (!ear) {
        var pts = [];
        for (f = 20; f <= 20000; f *= 1.015) {
          var g = L.loopGain(room, f) + L.eqGain(cuts, f) + master;
          pts.push({ x: fx(f, W), y: fy(clamp(g, DB_MIN, DB_MAX), H), ring: g >= 0 });
        }
        [false, true].forEach(function (isRing) {
          ctx.strokeStyle = isRing ? '#ff766c' : '#59c8d8';
          ctx.lineWidth = isRing ? 3 : 2.4;
          ctx.beginPath();
          for (var i = 1; i < pts.length; i++) {
            if (pts[i].ring === isRing) {
              ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
              ctx.lineTo(pts[i].x, pts[i].y);
            }
          }
          ctx.stroke();
        });

        // Glowing target crosshair on the dominant peak
        var rx = fx(rp.freq, W);
        var ry = fy(clamp(rp.loop, DB_MIN, DB_MAX), H);
        var pulseR = 6 + 2.5 * Math.sin(ringPhase);
        ctx.strokeStyle = rp.rings ? '#ff766c' : '#f0b448';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rx, ry, rp.rings ? pulseR : 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#75d5e3';
        ctx.fillText('loop gain (mic → PA → room → mic)', fx(22, W), fy(DB_MAX, H) + 12);
      } else {
        ctx.fillStyle = '#dce2ea';
        ctx.textAlign = 'center';
        ctx.fillText('Ear-training mode: hear the ringing pitch and pull down its band below.', W / 2, fy(-10, H));
      }
    }

    if (SK && SK.loop) {
      SK.loop(function (dt) {
        if (!isVisiblePanel(canvas)) return;
        draw(num('ring-master'), dt);
      }, { el: canvas, maxDt: 0.05 });
    }
    if (SK && SK.theme && SK.theme.onChange) {
      SK.theme.onChange(function () { draw(num('ring-master'), 0); });
    }
    window.addEventListener('live-sound-tab-shown', function (e) {
      if (e.detail === 'ring-out' && surface) surface.resize();
    });
    window.addEventListener('creation-app-resize', function () {
      if (surface) surface.resize();
    });

    /* Ring audio + Live Program PA Audio through 31-band BiquadFilterNode GEQ */
    var ringAudio = null;
    var progAudio = null;

    function sound(on) {
      var audio = getAudio();
      if (on && !ringAudio && audio) {
        var ac = audio.ctx;
        var osc = ac.createOscillator(), gain = ac.createGain();
        osc.type = 'sine';
        gain.gain.value = 0;

        // Subtle room air hiss passing through a narrow bandpass at the feedback peak
        var noise = ac.createBufferSource();
        noise.buffer = Synth.createNoiseBuffer(ac, 2.0, 'pink', 909);
        noise.loop = true;
        var bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 18;
        var nGain = ac.createGain();
        nGain.gain.value = 0;

        osc.connect(gain).connect(audio.input);
        noise.connect(bp).connect(nGain).connect(audio.input);
        osc.start();
        noise.start();
        ringAudio = { ac: ac, osc: osc, gain: gain, noise: noise, bp: bp, nGain: nGain };
      } else if (!on && ringAudio) {
        var a = ringAudio; ringAudio = null;
        Synth.smooth(a.gain.gain, 0, a.ac, 0.03);
        Synth.smooth(a.nGain.gain, 0, a.ac, 0.03);
        setTimeout(function () {
          try { a.osc.stop(); a.noise.stop(); a.gain.disconnect(); a.nGain.disconnect(); } catch (e) {}
        }, 160);
      }
    }

    function toggleProgramAudio(on) {
      var audio = getAudio();
      if (on && !progAudio && audio) {
        var ac = audio.ctx;
        var stems = Synth.createBandStems(ac, { seconds: 2.4 });
        var vox = ac.createBufferSource(); vox.buffer = stems.vocal; vox.loop = true;
        var keys = ac.createBufferSource(); keys.buffer = stems.keys; keys.loop = true;
        var gtr = ac.createBufferSource(); gtr.buffer = stems.guitar; gtr.loop = true;

        var preGain = ac.createGain();
        preGain.gain.value = 0.44;
        vox.connect(preGain);
        keys.connect(preGain);
        gtr.connect(preGain);

        var prev = preGain;
        var filters = {};
        L.GEQ_BANDS.forEach(function (bandHz) {
          var filt = ac.createBiquadFilter();
          filt.type = 'peaking';
          filt.frequency.value = bandHz;
          filt.Q.value = 4.3;
          filt.gain.value = -(cuts[bandHz] || 0);
          prev.connect(filt);
          prev = filt;
          filters[bandHz] = filt;
        });

        var outGain = ac.createGain();
        outGain.gain.value = 0.58;
        prev.connect(outGain).connect(audio.input);
        vox.start(); keys.start(); gtr.start();
        progAudio = { ac: ac, filters: filters, src: [vox, keys, gtr], outGain: outGain };
      } else if (!on && progAudio) {
        var pa = progAudio; progAudio = null;
        Synth.smooth(pa.outGain.gain, 0, pa.ac, 0.03);
        setTimeout(function () {
          try { pa.src.forEach(function (s) { s.stop(); }); pa.outGain.disconnect(); } catch (e) {}
        }, 160);
      }
    }

    function updateAudioNodes(rp) {
      if (ringAudio) {
        Synth.smooth(ringAudio.osc.frequency, rp.freq, ringAudio.ac, 0.02);
        Synth.smooth(ringAudio.bp.frequency, rp.freq, ringAudio.ac, 0.02);
        Synth.smooth(ringAudio.gain.gain, rp.rings ? Math.min(0.11, 0.028 + rp.loop * 0.018) : 0, ringAudio.ac, rp.rings ? 0.16 : 0.04);
        Synth.smooth(ringAudio.nGain.gain, rp.rings ? 0.04 : 0.012, ringAudio.ac, 0.05);
      }
      if (progAudio) {
        L.GEQ_BANDS.forEach(function (b) {
          Synth.smooth(progAudio.filters[b].gain, -(cuts[b] || 0), progAudio.ac, 0.02);
        });
      }
    }

    function render() {
      var master = num('ring-master');
      $('ring-master-out').textContent = db(master);
      var rp = L.ringPoint(room, cuts, master);
      var gbf = L.maxStableGain(room, cuts);
      var damage = L.eqDamage(cuts);
      draw(master, 0);

      bandButtons.forEach(function (b) {
        var bandNum = Number(b.dataset.band);
        var c = cuts[bandNum] || 0;
        b.querySelector('i').style.height = (c / 12 * 70) + '%';
        b.style.setProperty('--cut-frac', (c / 12).toFixed(3));
        b.classList.toggle('cut', c > 0);
        b.classList.toggle('is-selected', bandNum === selectedBand);
        b.setAttribute('aria-label', b.dataset.band + ' hertz band' + (c ? ', cut ' + c + ' dB' : ''));
      });
      if (nudgeLabel) nudgeLabel.textContent = hz(selectedBand) + ' (−' + (cuts[selectedBand] || 0) + ' dB)';

      $('ring-banner').hidden = !rp.rings;
      $('ring-stage').classList.toggle('ringing', rp.rings);
      if ($('ring-loop-strip')) $('ring-loop-strip').classList.toggle('ringing', rp.rings);
      $('ring-at').textContent = rp.rings ? (ear ? 'listen…' : '≈ ' + hz(rp.freq)) : 'stable';
      $('ring-gbf').textContent = db(gbf);
      var earned = gbf - startGain;
      $('ring-earned').textContent = db(earned);
      $('ring-tone').textContent = damage.verdict === 'flat' ? 'untouched' : damage.verdict + ' (' + damage.bands + ' band' + (damage.bands === 1 ? '' : 's') + ')';

      var goalEl = $('ring-goal');
      if (goalEl) {
        var goalSolved = earned >= 6 && damage.bands <= 4 && !rp.rings;
        goalEl.classList.toggle('solved', goalSolved);
        goalEl.textContent = goalSolved
          ? '✓ Ring-out goal met: ' + db(earned) + ' gained in ' + damage.bands + ' cuts!'
          : 'Goal: +6 dB GBF · ≤ 4 cuts · clean tone (' + fmt(Math.max(0, earned), 1) + ' / +6 dB)';
      }

      var msg, tone;
      if (rp.rings) {
        msg = '<strong>Feedback!</strong> Loop is ' + db(rp.loop) + ' above threshold at ' + (ear ? 'one pitch — pull down its fader below.' : '≈ ' + hz(rp.freq) + ' — cut the <strong>' + hz(rp.band) + '</strong> fader.');
        tone = 'bad';
      } else if (!history.length) {
        msg = 'Raise Master fader until feedback starts, then click red peaks or drag faders down 3–6 dB (Shift-click restores).';
        tone = null;
      } else if (damage.verdict === 'hollow') {
        msg = 'Earned ' + db(earned) + ', though ' + damage.bands + ' cuts have hollowed out the PA — turn on Program PA Audio to hear the tone loss.';
        tone = 'warn';
      } else {
        msg = 'Stable ' + fmt(-rp.loop, 1) + ' dB below feedback (earned ' + db(earned) + '). Next peak sits near ' + (ear ? 'a hidden band' : hz(rp.freq)) + '.';
        tone = 'good';
      }
      setReadout($('ring-readout'), msg, tone);
      updateAudioNodes(rp);
    }

    onInput(['ring-master'], render);
    $('ring-undo').addEventListener('click', function () {
      var b = history.pop();
      if (b == null) return;
      cuts[b] = (cuts[b] || 0) - 3;
      if (cuts[b] <= 0) delete cuts[b];
      render();
    });
    $('ring-flat').addEventListener('click', function () { cuts = {}; history = []; render(); });
    $('ring-new').addEventListener('click', function () {
      seed = (seed * 7 + 13) % 997;
      room = L.createRoom(seed);
      cuts = {}; history = [];
      startGain = L.maxStableGain(room, {});
      $('ring-master').value = 0;
      render();
    });

    var soundBtn = $('ring-sound');
    soundBtn.addEventListener('click', function () {
      var on = soundBtn.getAttribute('aria-pressed') !== 'true';
      soundBtn.setAttribute('aria-pressed', String(on));
      sound(on);
      render();
    });
    var progBtn = $('ring-program');
    if (progBtn) {
      progBtn.addEventListener('click', function () {
        var on = progBtn.getAttribute('aria-pressed') !== 'true';
        progBtn.setAttribute('aria-pressed', String(on));
        toggleProgramAudio(on);
        render();
      });
    }
    var earBtn = $('ring-ear');
    earBtn.addEventListener('click', function () {
      ear = earBtn.getAttribute('aria-pressed') !== 'true';
      earBtn.setAttribute('aria-pressed', String(ear));
      if (ear && soundBtn.getAttribute('aria-pressed') !== 'true') soundBtn.click();
      else render();
    });

    registerAudioStopper(function () {
      if (ringAudio) { soundBtn.setAttribute('aria-pressed', 'false'); sound(false); }
      if (progAudio && progBtn) { progBtn.setAttribute('aria-pressed', 'false'); toggleProgramAudio(false); }
    });
    render();
  }());

  /* ── 2. Gain Before Feedback (Stage Geometry SVG + dB Waterfall + Presets) ── */
  (function pagLab() {
    var svg = $('pag-stage-svg');
    if (!svg || !$('pag-ds')) return;
    var waterfall = $('pag-waterfall');

    var PRESETS = {
      panel: { ds: 0.45, d1: 2.5, d0: 22, d2: 20, ead: 2.5, nom: 4, pattern: 'omni', angle: 90 },
      rock: { ds: 0.06, d1: 1.8, d0: 24, d2: 22, ead: 2.0, nom: 1, pattern: 'supercardioid', angle: 125 },
      podium: { ds: 0.30, d1: 2.0, d0: 20, d2: 18, ead: 2.0, nom: 1, pattern: 'cardioid', angle: 180 },
      choir: { ds: 1.20, d1: 3.0, d0: 26, d2: 24, ead: 3.0, nom: 6, pattern: 'cardioid', angle: 135 }
    };

    all('[data-pag-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = PRESETS[btn.dataset.pagPreset];
        if (!p) return;
        $('pag-ds').value = p.ds;
        $('pag-d1').value = p.d1;
        $('pag-d0').value = p.d0;
        $('pag-d2').value = p.d2;
        $('pag-ead').value = p.ead;
        $('pag-nom').value = p.nom;
        $('pag-pattern').value = p.pattern;
        $('pag-angle').value = p.angle;
        render();
      });
    });

    var dragTarget = null;
    var micX = 165, micY = 115;
    function svgCoords(e) {
      var pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      return pt.matrixTransform(svg.getScreenCTM().inverse());
    }
    svg.addEventListener('pointermove', function (e) {
      if (!dragTarget) return;
      var p = svgCoords(e);
      if (dragTarget === 'spk') {
        var dx = p.x - micX, dy = p.y - micY;
        var deg = Math.round(Math.abs(Math.atan2(dy, -dx) * 180 / Math.PI) / 5) * 5;
        var distM = clamp(Math.sqrt(dx * dx + dy * dy) / 22, 0.5, 12);
        $('pag-angle').value = clamp(deg, 0, 180);
        $('pag-d1').value = distM.toFixed(1);
        render();
      } else if (dragTarget === 'talker') {
        var dsM = clamp((micX - p.x) / 60, 0.03, 1.5);
        $('pag-ds').value = dsM.toFixed(2);
        render();
      } else if (dragTarget === 'listener') {
        var d0M = clamp((p.x - 95) / 11, 4, 45);
        $('pag-d0').value = d0M.toFixed(1);
        $('pag-d2').value = Math.max(4, d0M - 2).toFixed(1);
        render();
      }
    });
    window.addEventListener('pointerup', function () { dragTarget = null; });

    function renderWaterfall(t) {
      if (!waterfall) return;
      var items = [
        { lbl: 'D1 (mic↔spkr)', val: t.speakerToMic },
        { lbl: '−Ds (mouth→mic)', val: t.talkerToMic },
        { lbl: 'D0−D2 (hall)', val: t.talkerToListener + t.speakerToListener },
        { lbl: 'NOM (' + $('pag-nom').value + ' mics)', val: t.openMics },
        { lbl: 'Polar null', val: t.rejection },
        { lbl: 'Stability margin', val: t.stability }
      ];
      waterfall.innerHTML = items.map(function (it) {
        var cls = it.val > 0.2 ? 'pos' : (it.val < -0.2 ? 'neg' : 'neutral');
        return '<span class="ls-wf-chip ' + cls + '">' + it.lbl + ' <b>' + db(it.val, 1) + '</b></span>';
      }).join('');
    }

    function render() {
      var o = { ds: num('pag-ds'), d1: num('pag-d1'), d0: num('pag-d0'), d2: num('pag-d2'), ead: num('pag-ead'), nom: num('pag-nom') };
      var pattern = $('pag-pattern').value, angle = num('pag-angle');
      ['ds', 'd1', 'd0', 'd2', 'ead'].forEach(function (k) { $('pag-' + k + '-out').textContent = metres(o[k]); });
      $('pag-nom-out').textContent = o.nom;
      $('pag-angle-out').textContent = angle + '°';
      o.rejection = L.rejectionDb(pattern, angle);
      var r = L.gainBeforeFeedback(o);

      $('pag-pag').textContent = db(r.pag);
      $('pag-nag').textContent = db(r.nag);
      $('pag-margin').textContent = db(r.margin);
      var scale = function (v) { return clamp((v + 10) / 50 * 100, 0, 100); };
      $('pag-bar-pag').style.width = scale(r.pag) + '%';
      $('pag-bar-nag').style.left = scale(r.nag) + '%';
      renderWaterfall(r.terms);

      // Draw interactive stage + audience SVG
      clear(svg);
      svg.appendChild(el('rect', { x: 12, y: 12, width: 280, height: 206, rx: 10, fill: 'rgba(240,180,72,0.05)', stroke: 'rgba(240,180,72,0.22)' }));
      svg.appendChild(el('text', { x: 22, y: 28, class: 'pp-label-acc' }, 'STAGE (drag Talker, Speaker, or Back Row)'));
      svg.appendChild(el('rect', { x: 304, y: 12, width: 324, height: 206, rx: 10, fill: 'rgba(89,200,216,0.04)', stroke: 'rgba(89,200,216,0.18)' }));
      svg.appendChild(el('text', { x: 316, y: 28, class: 'pp-label' }, 'AUDIENCE HALL'));

      // Polar rings around mic facing left toward talker (0 deg = left)
      [1, 0.5].forEach(function (rr) {
        svg.appendChild(el('circle', { cx: micX, cy: micY, r: 58 * rr, class: 'pp-ring' }));
      });
      var pts = [];
      for (var a = 0; a <= 360; a += 4) {
        var g = L.patternGain(pattern, a) * 58, t = a * Math.PI / 180;
        pts.push((micX - Math.cos(t) * g).toFixed(1) + ',' + (micY + Math.sin(t) * g).toFixed(1));
      }
      svg.appendChild(el('polygon', { points: pts.join(' '), class: 'pp-shape' }));
      var nul = L.patternNull(pattern);
      if (nul != null) [nul, -nul].forEach(function (n) {
        var t = n * Math.PI / 180;
        svg.appendChild(el('line', { x1: micX, y1: micY, x2: micX - Math.cos(t) * 68, y2: micY + Math.sin(t) * 68, class: 'pp-null' }));
      });

      var talkerX = micX - clamp(o.ds * 60, 14, 95);
      var spkR = clamp(o.d1 * 18, 28, 108);
      var spkRad = angle * Math.PI / 180;
      var spkX = micX - Math.cos(spkRad) * spkR;
      var spkY = micY + Math.sin(spkRad) * spkR * 0.72;
      var backX = clamp(95 + o.d0 * 11, 330, 610);
      var eadX = clamp(backX - o.ead * 18, 320, backX - 10);

      // Distance lines
      svg.appendChild(el('line', { x1: talkerX, y1: micY, x2: micX, y2: micY, stroke: '#66d28a', 'stroke-width': 2 }));
      svg.appendChild(el('text', { x: (talkerX + micX) / 2, y: micY - 10, class: 'pp-label', 'text-anchor': 'middle' }, 'Ds ' + metres(o.ds)));

      svg.appendChild(el('line', { x1: spkX, y1: spkY, x2: micX, y2: micY, stroke: '#ff766c', 'stroke-width': 1.8, 'stroke-dasharray': '4 3' }));
      svg.appendChild(el('text', { x: (spkX + micX) / 2 + 8, y: (spkY + micY) / 2 + 12, class: 'pp-label', 'text-anchor': 'start' }, 'D1 ' + metres(o.d1)));

      svg.appendChild(el('line', { x1: spkX, y1: spkY, x2: backX, y2: micY, class: 'pp-arrow' }));
      svg.appendChild(el('text', { x: (spkX + backX) / 2, y: micY + 46, class: 'pp-label', 'text-anchor': 'middle' }, 'D2 ' + metres(o.d2) + ' · D0 ' + metres(o.d0)));

      // EAD apparent distance ghost
      svg.appendChild(el('line', { x1: eadX, y1: micY - 26, x2: backX, y2: micY - 26, stroke: '#66d28a', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }));
      svg.appendChild(el('circle', { cx: eadX, cy: micY - 26, r: 4.5, fill: 'none', stroke: '#66d28a', 'stroke-width': 1.6 }));
      svg.appendChild(el('text', { x: (eadX + backX) / 2, y: micY - 34, class: 'pp-label', 'text-anchor': 'middle' }, 'EAD ' + metres(o.ead)));

      // Mic marker
      svg.appendChild(el('circle', { cx: micX, cy: micY, r: 5, fill: '#f0b448' }));
      svg.appendChild(el('text', { x: micX, y: micY - 64, class: 'pp-label-acc', 'text-anchor': 'middle' }, 'Mic (' + o.nom + ' open)'));

      // Draggable Talker, Speaker, Back-Row Listener
      var talkerDot = el('circle', { cx: talkerX, cy: micY, r: 8, class: 'pp-singer' });
      talkerDot.addEventListener('pointerdown', function (e) { dragTarget = 'talker'; e.preventDefault(); });
      svg.appendChild(talkerDot);
      svg.appendChild(el('text', { x: talkerX, y: micY + 20, class: 'pp-label', 'text-anchor': 'middle' }, 'Talker'));

      var spkDot = el('circle', { cx: spkX, cy: spkY, r: 8.5, class: 'pp-spk' });
      spkDot.addEventListener('pointerdown', function (e) { dragTarget = 'spk'; e.preventDefault(); });
      svg.appendChild(spkDot);
      svg.appendChild(el('text', { x: spkX, y: spkY + 19, class: 'pp-label', 'text-anchor': 'middle' }, 'Speaker (' + angle + '°)'));

      var lisDot = el('circle', { cx: backX, cy: micY, r: 8.5, class: 'pp-listener' });
      lisDot.addEventListener('pointerdown', function (e) { dragTarget = 'listener'; e.preventDefault(); });
      svg.appendChild(lisDot);
      svg.appendChild(el('text', { x: backX, y: micY + 22, class: 'pp-label', 'text-anchor': 'end' }, 'Back row'));

      var tips = [];
      if (o.ds > 0.15) tips.push('move mic closer (½ distance = +6 dB)');
      if (o.nom > 1) tips.push('mute unused mics (' + o.nom + ' open costs ' + fmt(L.dbPower(o.nom), 1) + ' dB)');
      if (pattern !== 'omni' && Math.abs(angle - (L.patternNull(pattern) || 180)) > 20) tips.push('aim speaker at mic null (~' + Math.round(L.patternNull(pattern)) + '°)');
      if (o.d1 < 3) tips.push('increase mic-to-speaker distance D1');
      var rej = o.rejection > 0 ? ' Polar rejection buys ' + fmt(o.rejection, 1) + ' dB.' : '';
      if (r.works) setReadout($('pag-readout'), '<strong>Stable show:</strong> ' + fmt(r.margin, 1) + ' dB headroom (back row hears talker as if ' + metres(o.ead) + ' away).' + rej, 'good');
      else setReadout($('pag-readout'), '<strong>Feedback limit reached:</strong> ' + fmt(-r.margin, 1) + ' dB short of target level.' + rej + (tips.length ? ' Try: ' + tips.join('; ') + '.' : ''), 'bad');
    }

    onInput(['pag-ds', 'pag-d1', 'pag-d0', 'pag-d2', 'pag-ead', 'pag-nom', 'pag-pattern', 'pag-angle'], render);
    render();
  }());

  /* ── 3. Haas Delay Alignment (Animated Wavefronts + Real Unaligned A/B) ── */
  (function delayLab() {
    var canvas = $('dly-canvas');
    if (!canvas) return;
    var dlyAudioBtn = $('dly-audio-btn');
    var dlyTimer = null;
    var activePreset = 'haas';
    var pulseElapsed = 0; // seconds since pulse fired
    var pulseRunning = true;

    var surface = SK ? SK.canvas2d(canvas, {
      onResize: function () { drawFrame(); }
    }) : null;

    function getTravel() {
      return L.delaySpeaker({ distance: num('dly-dist'), tempC: num('dly-temp'), haasMs: 0 });
    }

    function applyPreset(name) {
      activePreset = name;
      all('[data-dly-preset]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.dlyPreset === name));
      });
      var r = getTravel();
      var target = 0;
      if (name === 'unaligned') target = 0;
      else if (name === 'exact') target = r.travelMs;
      else if (name === 'haas') target = r.travelMs + 10;
      else if (name === 'echo') target = r.travelMs + 45;
      $('dly-dsp').value = clamp(Math.round(target * 2) / 2, 0, 280);
      triggerPulse();
      render();
    }

    all('[data-dly-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () { applyPreset(btn.dataset.dlyPreset); });
    });

    function triggerPulse() {
      pulseElapsed = 0;
      pulseRunning = true;
    }

    function playHaasDemo() {
      var audio = getAudio();
      if (!audio) return;
      if (dlyTimer) clearTimeout(dlyTimer);
      triggerPulse();

      var ac = audio.ctx;
      var srcType = $('dly-source') ? $('dly-source').value : 'clap';
      var buf = srcType === 'voice'
        ? Synth.createVocalPhraseBuffer(ac, { seconds: 1.5 })
        : Synth.createClapBuffer(ac);

      var r = getTravel();
      var dspMs = num('dly-dsp');
      var minMs = Math.min(r.travelMs, dspMs);
      var mainsDelaySec = (r.travelMs - minMs) / 1000;
      var fillDelaySec = (dspMs - minMs) / 1000;
      var repeatOffsets = srcType === 'clap' ? [0, 0.52] : [0];
      var now = ac.currentTime + 0.03;

      repeatOffsets.forEach(function (off) {
        var mSrc = ac.createBufferSource(); mSrc.buffer = buf;
        var fSrc = ac.createBufferSource(); fSrc.buffer = buf;
        var mGain = ac.createGain(); mGain.gain.value = 0.55;
        var fGain = ac.createGain(); fGain.gain.value = 0.55;

        if (ac.createStereoPanner) {
          var mPan = ac.createStereoPanner(); mPan.pan.value = -0.35;
          var fPan = ac.createStereoPanner(); fPan.pan.value = 0.35;
          mSrc.connect(mGain).connect(mPan).connect(audio.input);
          fSrc.connect(fGain).connect(fPan).connect(audio.input);
        } else {
          mSrc.connect(mGain).connect(audio.input);
          fSrc.connect(fGain).connect(audio.input);
        }
        mSrc.start(now + off + mainsDelaySec);
        fSrc.start(now + off + fillDelaySec);
      });

      if (dlyAudioBtn) {
        dlyAudioBtn.setAttribute('aria-pressed', 'true');
        var totalMs = Math.max(mainsDelaySec, fillDelaySec) * 1000 + (srcType === 'clap' ? 950 : 1650);
        dlyTimer = setTimeout(function () { dlyAudioBtn.setAttribute('aria-pressed', 'false'); }, totalMs);
      }
    }

    function drawFrame() {
      var W = surface && surface.width > 10 ? surface.width : (canvas.clientWidth || 640);
      var H = surface && surface.height > 10 ? surface.height : (canvas.clientHeight || 250);
      var ctx = surface ? surface.ctx : canvas.getContext('2d');
      if (!ctx || W < 20 || H < 20) return;

      var dist = num('dly-dist');
      var r = getTravel();
      var dspMs = num('dly-dsp');
      var assess = L.haasAssessment(dspMs, r.travelMs);

      ctx.clearRect(0, 0, W, H);
      ctx.font = '600 10.5px system-ui, sans-serif';

      // Top section: Hall Cross-Section (0 to H*0.58)
      var floorY = Math.round(H * 0.56);
      var stageX = 52;
      var delayX = clamp(90 + (dist / 80) * (W - 180), 140, W - 75);
      var spkY = 44;

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(16, floorY); ctx.lineTo(W - 16, floorY); ctx.stroke();

      // Stage Mains speaker
      ctx.fillStyle = '#1b2431';
      ctx.strokeStyle = '#f0b448';
      ctx.lineWidth = 1.8;
      ctx.fillRect(stageX - 12, spkY - 12, 20, 26);
      ctx.strokeRect(stageX - 12, spkY - 12, 20, 26);
      ctx.fillStyle = '#f0b448';
      ctx.textAlign = 'center';
      ctx.fillText('Mains (0 ms)', stageX, spkY - 18);

      // Delay speaker
      ctx.fillStyle = '#1b2431';
      ctx.strokeStyle = '#59c8d8';
      ctx.fillRect(delayX - 10, spkY - 10, 18, 22);
      ctx.strokeRect(delayX - 10, spkY - 10, 18, 22);
      ctx.fillStyle = '#59c8d8';
      ctx.fillText('Delay (' + fmt(dspMs, 0) + ' ms DSP)', delayX, spkY - 16);

      // Listener under delay box
      var lisX = delayX;
      var earY = floorY - 22;
      ctx.fillStyle = '#66d28a';
      ctx.beginPath(); ctx.arc(lisX, earY, 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#66d28a';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lisX, earY + 7); ctx.lineTo(lisX, floorY - 2); ctx.stroke();

      // Expanding Wavefronts (time scaled: 1 sec animation = 260 ms acoustic flight)
      var simMs = pulseElapsed * 120;
      var pxPerM = (delayX - stageX) / dist;
      var mainsRad = (simMs / 1000) * r.speed * pxPerM;
      if (mainsRad > 4 && mainsRad < W) {
        ctx.strokeStyle = 'rgba(240, 180, 72, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(stageX + 8, spkY, mainsRad, -0.45, 0.55);
        ctx.stroke();
      }
      var dlyFlightMs = simMs - dspMs;
      if (dlyFlightMs > 0) {
        var dlyRad = (dlyFlightMs / 1000) * r.speed * pxPerM;
        if (dlyRad > 4 && dlyRad < 140) {
          ctx.strokeStyle = 'rgba(89, 200, 216, 0.8)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(delayX, spkY + 10, dlyRad, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      }

      // Brain Localization Indicator Badge
      var locText, locColor, arrowTargetX;
      if (assess.localization === 'delay') {
        locText = 'Brain localizes UP at Delay Box (arrives ' + fmt(-assess.deltaMs, 0) + ' ms early!)';
        locColor = '#ff766c';
        arrowTargetX = delayX;
      } else if (assess.localization === 'pull') {
        locText = 'Comb filtering / image pulls upward (Δ = ' + fmt(assess.deltaMs, 1) + ' ms)';
        locColor = '#ffcc66';
        arrowTargetX = (stageX + delayX) / 2;
      } else if (assess.localization === 'echo') {
        locText = 'Distinct Slap-Back Echo! (Δ = +' + fmt(assess.deltaMs, 0) + ' ms > 30 ms)';
        locColor = '#ff766c';
        arrowTargetX = stageX;
      } else {
        locText = 'Brain locks sound ONSTAGE (Haas sweet spot: +' + fmt(assess.deltaMs, 1) + ' ms)';
        locColor = '#66d28a';
        arrowTargetX = stageX;
      }
      ctx.fillStyle = locColor;
      ctx.textAlign = 'center';
      ctx.font = '700 11px system-ui, sans-serif';
      ctx.fillText(locText, W / 2, 18);

      // Arrow from listener toward localized perceived source
      ctx.strokeStyle = locColor;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lisX, earY - 10);
      ctx.lineTo(arrowTargetX, spkY + 16);
      ctx.stroke();
      ctx.setLineDash([]);

      // Bottom section: Arrival Time Timeline
      var axisY = Math.round(H * 0.77);
      var x0 = 28, x1 = W - 28;
      var span = Math.max(r.travelMs + 55, dspMs + 25, 110);
      var tx = function (ms) { return x0 + (ms / span) * (x1 - x0); };

      // Haas 3..30 ms green fusion window after mains
      var fuseStart = tx(r.travelMs + 3);
      var fuseEnd = Math.min(x1, tx(r.travelMs + 30));
      ctx.fillStyle = 'rgba(102, 210, 138, 0.14)';
      ctx.fillRect(fuseStart, axisY - 20, Math.max(2, fuseEnd - fuseStart), 30);
      ctx.strokeStyle = 'rgba(102, 210, 138, 0.45)';
      ctx.strokeRect(fuseStart, axisY - 20, Math.max(2, fuseEnd - fuseStart), 30);
      ctx.fillStyle = '#8ee6ab';
      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Haas fusion zone (+3 to +30 ms)', Math.min(W - 180, fuseStart), axisY - 25);

      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x0, axisY); ctx.lineTo(x1, axisY); ctx.stroke();

      var marks = [
        { t: 0, label: 'desk 0 ms', color: '#aab4c2', row: 20, align: 'left' },
        { t: r.travelMs, label: 'mains ' + fmt(r.travelMs, 0) + ' ms', color: '#f0b448', row: 20, align: 'center' },
        { t: dspMs, label: 'delay ' + fmt(dspMs, 0) + ' ms', color: '#59c8d8', row: 34, align: tx(dspMs) > W - 80 ? 'right' : 'center' }
      ];
      marks.forEach(function (m) {
        var mx = clamp(tx(m.t), x0, x1);
        ctx.strokeStyle = m.color;
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(mx, axisY - 12); ctx.lineTo(mx, axisY + 12); ctx.stroke();
        ctx.fillStyle = m.color;
        ctx.textAlign = m.align;
        ctx.fillText(m.label, mx, axisY + m.row);
      });
    }

    if (SK && SK.loop) {
      SK.loop(function (dt) {
        if (!isVisiblePanel(canvas) || !pulseRunning) return;
        pulseElapsed += dt || 0.016;
        if (pulseElapsed > 2.6) pulseElapsed = 0; // loop wavefront sweep smoothly while tab active
        drawFrame();
      }, { el: canvas, maxDt: 0.05 });
    }
    window.addEventListener('live-sound-tab-shown', function (e) {
      if (e.detail === 'placement' && surface) { surface.resize(); triggerPulse(); drawFrame(); }
    });
    window.addEventListener('creation-app-resize', function () {
      if (surface) surface.resize();
    });

    function render() {
      var dist = num('dly-dist'), temp = num('dly-temp'), dspMs = num('dly-dsp');
      $('dly-dist-out').textContent = dist + ' m';
      $('dly-temp-out').textContent = temp + ' °C';
      $('dly-dsp-out').textContent = fmt(dspMs, 1) + ' ms';
      var r = L.delaySpeaker({ distance: dist, tempC: temp, haasMs: 0 });
      var assess = L.haasAssessment(dspMs, r.travelMs);
      $('dly-c').textContent = fmt(r.speed, 1) + ' m/s';
      $('dly-travel').textContent = fmt(r.travelMs, 1) + ' ms';
      $('dly-delta').textContent = (assess.deltaMs >= 0 ? '+' : '−') + fmt(Math.abs(assess.deltaMs), 1) + ' ms';

      var msg, tone;
      if (assess.zone === 'unaligned') {
        msg = '<strong>Unaligned!</strong> Delay speaker arrives <strong>' + fmt(-assess.deltaMs, 1) + ' ms BEFORE</strong> the mains — audience hears the ceiling box instead of the stage.';
        tone = 'bad';
      } else if (assess.zone === 'comb') {
        msg = 'Simultaneous arrival (Δ = ' + fmt(assess.deltaMs, 1) + ' ms): waves collide into hollow comb filtering. Add +10 ms Haas offset.';
        tone = 'warn';
      } else if (assess.zone === 'haas') {
        msg = '<strong>Haas sweet spot (+' + fmt(assess.deltaMs, 1) + ' ms):</strong> mains arrive first to anchor stage localization while the delay box adds crispness.';
        tone = 'good';
      } else if (assess.zone === 'edge') {
        msg = 'Near the +30 ms Haas fusion limit (+' + fmt(assess.deltaMs, 1) + ' ms) — trim DSP delay closer to ' + fmt(r.travelMs + 10, 0) + ' ms.';
        tone = 'warn';
      } else {
        msg = '<strong>Slap-back echo!</strong> Delay arrives +' + fmt(assess.deltaMs, 1) + ' ms late (past 30 ms), splitting speech into two distinct hits.';
        tone = 'bad';
      }
      setReadout($('dly-readout'), msg, tone);
      drawFrame();
    }

    onInput(['dly-dist', 'dly-temp', 'dly-dsp'], function () {
      all('[data-dly-preset]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      render();
    });
    if ($('dly-pulse-btn')) $('dly-pulse-btn').addEventListener('click', function () { triggerPulse(); drawFrame(); });
    if ($('dly-audio-btn')) $('dly-audio-btn').addEventListener('click', playHaasDemo);
    registerAudioStopper(function () {
      if (dlyAudioBtn) dlyAudioBtn.setAttribute('aria-pressed', 'false');
    });
    render();
  }());

  /* ── 4. Inverse Square SPL (Line Array Artwork + Curve + Row Audition + Predict) ── */
  (function coverageLab() {
    var svg = $('cov-svg');
    if (!svg) return;
    var WATTS = [10, 25, 50, 100, 250, 500, 1000, 2000];
    var FRONT = 2;
    var ROWS = 7;
    var source = segmented('data-cov-source', render);
    var probeRevealed = false;
    var activeGuess = null;

    function auditionRow(rowSpl, maxSpl) {
      var audio = getAudio();
      if (!audio) return;
      var ac = audio.ctx;
      var src = ac.createBufferSource();
      src.buffer = Synth.createNoiseBuffer(ac, 0.55, 'pink', 313);
      var attenDb = clamp(rowSpl - maxSpl, -28, 0);
      var gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, ac.currentTime);
      gain.gain.linearRampToValueAtTime(0.32 * Math.pow(10, attenDb / 20), ac.currentTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.52);
      src.connect(gain).connect(audio.input);
      src.start();
      src.stop(ac.currentTime + 0.55);
    }

    all('[data-cov-guess]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeGuess = parseFloat(btn.dataset.covGuess);
        all('[data-cov-guess]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        probeRevealed = true;
        render();
      });
    });

    function render() {
      var sens = num('cov-sens'), watts = WATTS[num('cov-watts')], h = num('cov-height'), back = num('cov-back');
      $('cov-sens-out').textContent = sens + ' dB';
      $('cov-watts-out').textContent = watts.toLocaleString() + ' W';
      $('cov-height-out').textContent = metres(h);
      $('cov-back-out').textContent = back + ' m';
      var src = source();
      var diffuseOn = $('cov-room').checked;

      var reference = L.spl({ sensitivity: sens, watts: watts, distance: 1, source: src });
      var diffuseLevel = reference - L.dbPower(64); // ref / 64 = -18.06 dB
      function level(distance) {
        var direct = L.spl({ sensitivity: sens, watts: watts, distance: distance, source: src });
        if (!diffuseOn) return direct;
        return 10 * Math.log10(Math.pow(10, direct / 10) + Math.pow(10, reference / 10) / 64);
      }

      var near = Math.sqrt(h * h + FRONT * FRONT);
      var far = 2 * near;
      var probeX = Math.sqrt(far * far - h * h);
      var diffAB = level(far) - level(near);

      if (probeRevealed) {
        var verdict = '';
        if (activeGuess != null) {
          var ok = Math.abs(activeGuess - diffAB) < 1.2;
          verdict = ok ? 'Correct! ' : 'Close — actually ';
        }
        $('cov-probes').textContent = verdict + 'A (' + near.toFixed(1) + ' m): ' + level(near).toFixed(1) +
          ' dB → B (' + far.toFixed(1) + ' m): ' + level(far).toFixed(1) +
          ' dB = ' + diffAB.toFixed(1) + ' dB.';
      } else {
        $('cov-probes').textContent = 'B is twice as far from the speaker as A. Pick your prediction above!';
      }

      $('cov-probe').onclick = function () {
        probeRevealed = true;
        render();
      };

      var rows = [];
      for (var i = 0; i < ROWS; i++) {
        var x = FRONT + (back - FRONT) * i / (ROWS - 1);
        var d = Math.sqrt(h * h + x * x);
        rows.push({ x: x, d: d, spl: level(d) });
      }
      var front = rows[0].spl, last = rows[ROWS - 1].spl, spread = front - last;
      var mean = rows.reduce(function (s, r) { return s + r.spl; }, 0) / ROWS;

      clear(svg);
      var x0 = 50, x1 = 612, earY = 196, vs = 16;
      var hs = (x1 - x0) / (Math.max(back, probeX) + 1);
      svg.appendChild(el('line', { x1: 12, y1: earY + 20, x2: 632, y2: earY + 20, class: 'cov-floor' }));
      svg.appendChild(el('line', { x1: 12, y1: earY, x2: 632, y2: earY, class: 'cov-ear' }));
      svg.appendChild(el('text', { x: 14, y: earY + 36, class: 'cov-note' }, 'ears'));

      var sy = Math.max(32, earY - h * vs);
      // Stand or flown rig
      if (src === 'point') {
        svg.appendChild(el('line', { x1: x0 - 14, y1: sy + 14, x2: x0 - 14, y2: earY + 20, class: 'cov-stand' }));
        svg.appendChild(el('rect', { x: x0 - 23, y: sy - 14, width: 22, height: 28, rx: 3, class: 'cov-box' }));
        svg.appendChild(el('circle', { cx: x0 - 9, cy: sy + 5, r: 5, class: 'cov-cone' }));
      } else {
        // Flown J-curved 4-box line array
        svg.appendChild(el('line', { x1: x0 - 12, y1: 10, x2: x0 - 12, y2: sy - 16, class: 'cov-stand' }));
        for (var b = 0; b < 4; b++) {
          var by = sy - 18 + b * 9;
          var bx = x0 - 23 + b * 1.6;
          svg.appendChild(el('rect', { x: bx, y: by, width: 20, height: 7.5, rx: 1.5, class: 'cov-box' }));
        }
      }

      // Wavefront arcs
      [45, 95, 150, 210].forEach(function (rad) {
        if (src === 'point') {
          svg.appendChild(el('path', { d: 'M' + (x0 + rad * 0.85) + ',' + (sy - rad * 0.35) + ' A' + rad + ',' + rad + ' 0 0 1 ' + (x0 + rad * 0.72) + ',' + (sy + rad * 0.65), class: 'cov-wave' }));
        } else {
          svg.appendChild(el('line', { x1: x0 + rad, y1: Math.max(22, sy - 24), x2: x0 + rad, y2: Math.min(earY - 8, sy + 52), class: 'cov-wave' }));
        }
      });

      // Continuous SPL curve mapped across upper zone (y: 34..136 for 125..75 dB)
      var splTop = 128, splBot = 74;
      var splY = function (dbVal) { return clamp(34 + (splTop - dbVal) / (splTop - splBot) * 100, 26, earY - 34); };
      var curvePts = [];
      for (var c = 0; c <= 40; c++) {
        var cxM = FRONT + (back - FRONT) * c / 40;
        var cd = Math.sqrt(h * h + cxM * cxM);
        curvePts.push((x0 + cxM * hs).toFixed(1) + ',' + splY(level(cd)).toFixed(1));
      }
      svg.appendChild(el('polyline', { points: curvePts.join(' '), class: 'cov-curve' }));

      if (diffuseOn) {
        var diffY = splY(diffuseLevel);
        svg.appendChild(el('line', { x1: x0, y1: diffY, x2: x1, y2: diffY, class: 'cov-diffuse' }));
        svg.appendChild(el('text', { x: x1, y: diffY - 5, class: 'cov-note', 'text-anchor': 'end' }, 'Diffuse floor (' + Math.round(diffuseLevel) + ' dB)'));
        var dc = L.criticalDistance(src);
        if (dc <= back) {
          var dcX = x0 + dc * hs;
          svg.appendChild(el('line', { x1: dcX, y1: 24, x2: dcX, y2: earY, class: 'cov-dc' }));
          svg.appendChild(el('text', { x: dcX + 4, y: 34, class: 'cov-note' }, 'Dc ' + dc + ' m'));
        }
      }

      // Clickable audience rows
      rows.forEach(function (r) {
        var rx = x0 + r.x * hs;
        var dev = Math.abs(r.spl - mean);
        var cls = dev <= 3 ? 'ok' : (dev <= 6 ? 'meh' : 'bad');
        var hit = el('rect', { x: rx - 16, y: earY - 30, width: 32, height: 64, class: 'cov-row-hit' });
        hit.addEventListener('click', function () { auditionRow(r.spl, front); });
        svg.appendChild(hit);
        svg.appendChild(el('line', { x1: rx, y1: earY + 6, x2: rx, y2: earY + 20, class: 'cov-body ' + cls, style: 'pointer-events:none;' }));
        svg.appendChild(el('circle', { cx: rx, cy: earY, r: 6.5, class: 'cov-head ' + cls, style: 'pointer-events:none;' }));
        svg.appendChild(el('text', { x: rx, y: earY - 14, class: 'cov-spl', 'text-anchor': 'middle', style: 'pointer-events:none;' }, Math.round(r.spl)));
        svg.appendChild(el('text', { x: rx, y: earY + 36, class: 'cov-note', 'text-anchor': 'middle', style: 'pointer-events:none;' }, Math.round(r.x) + ' m'));
      });

      [FRONT, probeX].forEach(function (x, idx) {
        var px = x0 + x * hs;
        svg.appendChild(el('line', { x1: px, y1: earY - 52, x2: px, y2: earY - 24, class: 'cov-ray' }));
        svg.appendChild(el('text', { x: px, y: earY - 56, class: 'cov-spl', 'text-anchor': 'middle' }, idx ? 'B' : 'A'));
      });
      svg.appendChild(el('text', { x: 14, y: 18, class: 'cov-note' }, (src === 'line' ? 'Line Array (−3 dB/2×)' : 'Point Source (−6 dB/2×)') + (diffuseOn ? ' + Diffuse Room' : ' · Free Field')));

      $('cov-front').textContent = fmt(front, 0) + ' dB';
      $('cov-backspl').textContent = fmt(last, 0) + ' dB';
      $('cov-spread').textContent = fmt(spread, 1) + ' dB';
      var msgs = [], tone = 'good';
      if (spread > 6) {
        msgs.push('Front row is <strong>' + fmt(spread, 1) + ' dB</strong> hotter than the back. Raise speaker height' + (src === 'point' ? ' or try a line array' : ' or add a delay speaker halfway back') + '.');
        tone = 'warn';
      } else {
        msgs.push('Even coverage: all rows sit within ' + fmt(spread, 1) + ' dB.');
      }
      if (last < 85) { msgs.push('Back row (' + fmt(last, 0) + ' dB) is quiet for speech (aim ≥ 85 dB).'); tone = 'bad'; }
      else if (last < 95) msgs.push('Back row (' + fmt(last, 0) + ' dB): clean for speech, modest for a loud band.');
      else msgs.push('Back row (' + fmt(last, 0) + ' dB): solid concert SPL.');

      if (front > 110) {
        msgs.push('<strong>Hazard:</strong> front row hits ' + fmt(front, 0) + ' dB SPL!');
        tone = 'bad';
      } else if (front > 102) {
        msgs.push('Front row hits ' + fmt(front, 0) + ' dB — offer ear protection near stage.');
        if (tone === 'good') tone = 'warn';
      }
      setReadout($('cov-readout'), msgs.join(' '), tone);
    }

    $('cov-room').addEventListener('change', render);
    onInput(['cov-sens', 'cov-watts', 'cov-height', 'cov-back'], render);
    render();
  }());

  /* ── 5. Hum Audio + Interactive Ground Loop Schematic + NIOSH Curve ── */
  (function humAndEar() {
    var humCanvas = $('hum-canvas');
    var earSvg = $('ear-svg');
    var humBtn = $('hum-audio-btn'), liftBtn = $('hum-lift-btn'), cheaterBtn = $('hum-cheater-btn');
    var humAudio = null, humOn = false, lifted = false, cheaterOn = false;
    var loopPhase = 0;
    var earplugs = segmented('data-ear-plugs', renderEar);

    var surface = humCanvas && SK ? SK.canvas2d(humCanvas, {
      onResize: function () { drawHum(); }
    }) : null;

    function getHumFreq() {
      return $('hum-type') && $('hum-type').value === '120' ? 120 : 60;
    }

    function ensureHumAudio() {
      var audio = getAudio();
      if (humAudio || !audio) return;
      var ac = audio.ctx;
      var src = ac.createBufferSource();
      src.buffer = Synth.createVocalPhraseBuffer(ac, { seconds: 2.4 });
      src.loop = true;

      var o1 = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator();
      var g1 = ac.createGain(), g2 = ac.createGain(), g3 = ac.createGain();
      g1.gain.value = 0.24; g2.gain.value = 0.14; g3.gain.value = 0.09;
      var humBus = ac.createGain();
      o1.connect(g1).connect(humBus);
      o2.connect(g2).connect(humBus);
      o3.connect(g3).connect(humBus);

      var sigG = ac.createGain(); sigG.gain.value = 0.42;
      var master = ac.createGain(); master.gain.value = 0;
      src.connect(sigG).connect(master);
      humBus.connect(master);
      master.connect(audio.input);

      src.start(); o1.start(); o2.start(); o3.start();
      humAudio = { ac: ac, o1: o1, o2: o2, o3: o3, humBus: humBus, master: master };
    }

    function syncHum() {
      if (!humAudio || !Synth) return;
      var f0 = getHumFreq();
      Synth.smooth(humAudio.o1.frequency, f0, humAudio.ac, 0.02);
      Synth.smooth(humAudio.o2.frequency, f0 * 2, humAudio.ac, 0.02);
      Synth.smooth(humAudio.o3.frequency, f0 * 3, humAudio.ac, 0.02);
      Synth.smooth(humAudio.master.gain, humOn ? 0.55 : 0, humAudio.ac, 0.02);
      Synth.smooth(humAudio.humBus.gain, lifted ? 0 : 0.72, humAudio.ac, 0.02);
    }

    function toggleLift() {
      lifted = !lifted;
      if (liftBtn) {
        liftBtn.setAttribute('aria-pressed', String(lifted));
        liftBtn.textContent = lifted ? 'DI Ground Lift: ON (Hum Cleared!)' : 'DI Ground Lift: OFF';
      }
      syncHum();
      drawHum();
    }

    if (humBtn) {
      humBtn.addEventListener('click', function () {
        if (!humOn) ensureHumAudio();
        humOn = !humOn;
        humBtn.setAttribute('aria-pressed', String(humOn));
        humBtn.textContent = humOn ? '🔇 Stop Hum Demo' : '🔊 Hear Ground Loop';
        syncHum();
      });
    }
    if (liftBtn) liftBtn.addEventListener('click', toggleLift);
    if (cheaterBtn) {
      cheaterBtn.addEventListener('click', function () {
        cheaterOn = !cheaterOn;
        cheaterBtn.setAttribute('aria-pressed', String(cheaterOn));
        drawHum();
      });
    }
    if ($('hum-type')) $('hum-type').addEventListener('change', function () { syncHum(); drawHum(); });
    if (humCanvas) {
      humCanvas.addEventListener('click', function (e) {
        var rect = humCanvas.getBoundingClientRect();
        if (e.clientX - rect.left < rect.width * 0.7) toggleLift();
      });
    }

    function drawHum() {
      if (!humCanvas) return;
      var W = surface && surface.width > 10 ? surface.width : (humCanvas.clientWidth || 640);
      var H = surface && surface.height > 10 ? surface.height : (humCanvas.clientHeight || 165);
      var ctx = surface ? surface.ctx : humCanvas.getContext('2d');
      if (!ctx || W < 20 || H < 20) return;

      ctx.clearRect(0, 0, W, H);
      var specX = Math.round(W * 0.70);
      var loopActive = !lifted && !cheaterOn;
      var f0 = getHumFreq();

      // Left side: Circuit Schematic
      ctx.font = '600 10.5px system-ui, sans-serif';
      ctx.fillStyle = '#c2ccd6';
      ctx.textAlign = 'left';
      ctx.fillText('Click DI Ground Lift switch to break pin-1 shield loop', 12, 16);

      var yBox = 44, hBox = 38;
      var xKbd = 22, wKbd = 86;
      var xDI = 148, wDI = 104;
      var xCon = 294, wCon = 96;

      // Boxes: Keyboard, DI Box, FOH Console
      [[xKbd, wKbd, 'Keyboard', '#f0b448'], [xDI, wDI, 'DI Box (Pin 1)', lifted ? '#66d28a' : '#59c8d8'], [xCon, wCon, 'FOH Console', '#f0b448']].forEach(function (bx) {
        ctx.fillStyle = '#17202d';
        ctx.strokeStyle = bx[3];
        ctx.lineWidth = 1.6;
        ctx.fillRect(bx[0], yBox, bx[1], hBox);
        ctx.strokeRect(bx[0], yBox, bx[1], hBox);
        ctx.fillStyle = '#f4efe4';
        ctx.textAlign = 'center';
        ctx.fillText(bx[2], bx[0] + bx[1] / 2, yBox + 16);
      });

      // Audio signal lines
      ctx.strokeStyle = '#66d28a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xKbd + wKbd, yBox + 15); ctx.lineTo(xDI, yBox + 15);
      ctx.moveTo(xDI + wDI, yBox + 15); ctx.lineTo(xCon, yBox + 15);
      ctx.stroke();

      // DI Pin-1 Lift Switch inside DI Box
      var swX = xDI + wDI / 2, swY = yBox + 29;
      ctx.strokeStyle = lifted ? '#66d28a' : '#ff766c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(swX - 18, swY);
      if (lifted) {
        ctx.lineTo(swX - 4, swY);
        ctx.moveTo(swX - 4, swY);
        ctx.lineTo(swX + 12, swY - 10);
      } else {
        ctx.lineTo(swX + 18, swY);
      }
      ctx.stroke();
      ctx.fillStyle = lifted ? '#8ee6ab' : '#ff988f';
      ctx.font = '750 9.5px system-ui, sans-serif';
      ctx.fillText(lifted ? 'LIFTED (OPEN)' : 'GROUNDED', swX, yBox + hBox + 12);

      // Shield & AC Safety Earth Loop at bottom
      var yGnd = H - 24;
      ctx.strokeStyle = cheaterOn ? '#ff766c' : '#66d28a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      // Keyboard AC earth
      if (!cheaterOn) {
        ctx.moveTo(xKbd + wKbd / 2, yBox + hBox); ctx.lineTo(xKbd + wKbd / 2, yGnd);
      }
      // Console AC earth
      ctx.moveTo(xCon + wCon / 2, yBox + hBox); ctx.lineTo(xCon + wCon / 2, yGnd);
      // Building Earth bar
      ctx.moveTo(xKbd + 20, yGnd); ctx.lineTo(xCon + wCon - 20, yGnd);
      ctx.stroke();

      ctx.fillStyle = cheaterOn ? '#ff766c' : '#8ee6ab';
      ctx.textAlign = 'center';
      ctx.fillText(cheaterOn ? '⚠ SHOCK HAZARD! Chassis ungrounded if fault occurs' : 'Stage Earth (A)  ───  Building AC Safety Ground  ───  Booth Earth (B)', (xKbd + xCon + wCon) / 2, yGnd + 14);

      // Animated red current dashes around ground loop when unlifted
      if (loopActive) {
        ctx.save();
        ctx.strokeStyle = '#ff766c';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -loopPhase;
        ctx.beginPath();
        ctx.moveTo(xKbd + wKbd, yBox + 29);
        ctx.lineTo(xDI + wDI / 2 - 18, yBox + 29);
        ctx.moveTo(xDI + wDI / 2 + 18, yBox + 29);
        ctx.lineTo(xCon, yBox + 29);
        ctx.moveTo(xCon + wCon / 2, yBox + hBox);
        ctx.lineTo(xCon + wCon / 2, yGnd);
        ctx.lineTo(xKbd + wKbd / 2, yGnd);
        ctx.lineTo(xKbd + wKbd / 2, yBox + hBox);
        ctx.stroke();
        ctx.restore();
      }

      // Right side: Live Hum Harmonic Spectrum (60/120/180 or 120/240/360)
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(specX, 14); ctx.lineTo(specX, H - 14); ctx.stroke();

      ctx.fillStyle = '#c2ccd6';
      ctx.textAlign = 'left';
      ctx.font = '700 10.5px system-ui, sans-serif';
      ctx.fillText('Audio Line Spectrum', specX + 12, 18);

      var freqs = [f0, f0 * 2, f0 * 3];
      var heights = loopActive ? [0.85, 0.56, 0.36] : [0.04, 0.03, 0.02];
      var baseSpY = H - 28;
      var maxBarH = H - 62;
      freqs.forEach(function (hzVal, idx) {
        var bx = specX + 24 + idx * 54;
        var wob = loopActive ? (1 + 0.08 * Math.sin(loopPhase * 0.25 + idx)) : 1;
        var bh = heights[idx] * maxBarH * wob;
        ctx.fillStyle = loopActive ? '#ff766c' : '#66d28a';
        ctx.fillRect(bx, baseSpY - bh, 26, bh);
        ctx.fillStyle = '#dce4ee';
        ctx.textAlign = 'center';
        ctx.fillText(hzVal + ' Hz', bx + 13, baseSpY + 14);
      });
    }

    if (SK && SK.loop && humCanvas) {
      SK.loop(function (dt) {
        if (!isVisiblePanel(humCanvas)) return;
        loopPhase += (dt || 0.016) * 32;
        drawHum();
      }, { el: humCanvas, maxDt: 0.05 });
    }

    function renderEar() {
      if (!$('ear-db')) return;
      var lvl = num('ear-db');
      var atten = parseFloat(earplugs() || '0');
      var exp = L.earExposure({ dBA: lvl, attenuationDb: atten, showHours: 2 });
      $('ear-db-out').textContent = lvl + ' dBA' + (atten ? ' → ' + Math.round(exp.effectiveDb) + ' dBA' : '');

      var h = exp.safeHours, mins = h * 60;
      var time = h >= 1 ? fmt(h, h >= 10 ? 0 : 1) + ' hours' : (mins >= 1 ? Math.round(mins) + ' minutes' : Math.round(mins * 60) + ' seconds');
      setReadout($('ear-readout'),
        '<strong>' + Math.round(exp.effectiveDb) + ' dBA at ear</strong>: NIOSH limit is <strong>' + time + '</strong>. A 2-hour show = <strong>' + fmt(exp.dosePct, 0) + '%</strong> daily dose' +
        (exp.doseRatio <= 1 ? ' (safe).' : ' — wear earplugs or trim master!'),
        exp.doseRatio <= 1 ? 'good' : (exp.doseRatio <= 3 ? 'warn' : 'bad'));

      if (!earSvg) return;
      clear(earSvg);
      var W = 640, H = 120, padL = 42, padR = 16, padT = 18, padB = 26;
      var dbX = function (d) { return padL + ((d - 80) / 35) * (W - padL - padR); };
      var hrY = function (hrs) {
        var logH = Math.log2(clamp(hrs, 1 / 120, 24));
        return padT + (Math.log2(24) - logH) / (Math.log2(24) - Math.log2(1 / 120)) * (H - padT - padB);
      };

      // 2-hour threshold line
      var y2h = hrY(2);
      earSvg.appendChild(el('line', { x1: padL, y1: y2h, x2: W - padR, y2: y2h, stroke: 'rgba(102,210,138,0.45)', 'stroke-dasharray': '4 4' }));
      earSvg.appendChild(el('text', { x: padL + 4, y: y2h - 4, class: 'cov-note' }, '2-hr show threshold (91 dBA)'));

      // NIOSH curve
      var pts = [];
      for (var d = 80; d <= 115; d += 1) pts.push(dbX(d).toFixed(1) + ',' + hrY(L.safeHours(d)).toFixed(1));
      earSvg.appendChild(el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#59c8d8', 'stroke-width': 2.2 }));

      // Axis ticks
      [80, 85, 91, 97, 103, 109, 115].forEach(function (d) {
        var x = dbX(d);
        earSvg.appendChild(el('text', { x: x, y: H - 6, class: 'cov-note', 'text-anchor': 'middle' }, d + ' dB'));
      });

      // Raw marker & effective marker
      var rawX = dbX(lvl), rawY = hrY(L.safeHours(lvl));
      earSvg.appendChild(el('circle', { cx: rawX, cy: rawY, r: 5, fill: '#ff766c' }));
      if (atten > 0) {
        var effX = dbX(clamp(exp.effectiveDb, 80, 115)), effY = hrY(exp.safeHours);
        earSvg.appendChild(el('line', { x1: rawX, y1: rawY, x2: effX, y2: effY, stroke: '#66d28a', 'stroke-width': 2, 'stroke-dasharray': '3 3' }));
        earSvg.appendChild(el('circle', { cx: effX, cy: effY, r: 6, fill: '#66d28a' }));
      }
      earSvg.appendChild(el('text', { x: 10, y: 14, class: 'cov-note' }, 'NIOSH Safe Exposure Time vs. Ear Level (halves every +3 dB)'));
    }

    onInput(['ear-db'], renderEar);
    window.addEventListener('live-sound-tab-shown', function (e) {
      if (e.detail === 'hum-safety' && surface) { surface.resize(); drawHum(); }
    });
    window.addEventListener('creation-app-resize', function () {
      if (surface) surface.resize();
    });
    registerAudioStopper(function () {
      if (humOn) {
        humOn = false;
        if (humBtn) {
          humBtn.setAttribute('aria-pressed', 'false');
          humBtn.textContent = '🔊 Hear Ground Loop';
        }
        syncHum();
      }
    });
    drawHum();
    renderEar();
  }());

  /* ── 6. Add the Sources (Waveform Summation Canvas + Phase + Audio) ── */
  (function sources() {
    var canvas = $('ds-wave-canvas');
    if (!$('ds-count')) return;
    var mode = segmented('data-ds-mode', function () {
      if (mode() === 'polarity') $('ds-phase').value = 180;
      else if (mode() === 'coherent' && num('ds-phase') === 180) $('ds-phase').value = 0;
      render();
    });

    var dsBtn = $('ds-audio-btn');
    var dsAudio = null;
    var wavePhase = 0;
    var surface = canvas && SK ? SK.canvas2d(canvas, { onResize: function () { drawWave(); } }) : null;

    function toggleDsAudio() {
      var audio = getAudio();
      if (!dsAudio && audio) {
        var ac = audio.ctx;
        var o1 = ac.createOscillator(), o2 = ac.createOscillator();
        var g1 = ac.createGain(), g2 = ac.createGain();
        var dly = ac.createDelay(0.05);
        var master = ac.createGain();
        o1.frequency.value = 220;
        o2.frequency.value = 220;
        g1.gain.value = 0.14;
        g2.gain.value = 0.14;
        master.gain.value = 0.9;
        o1.connect(g1).connect(master);
        o2.connect(dly).connect(g2).connect(master);
        master.connect(audio.input);
        o1.start(); o2.start();
        dsAudio = { ac: ac, o1: o1, o2: o2, g1: g1, g2: g2, dly: dly, master: master };
        if (dsBtn) dsBtn.setAttribute('aria-pressed', 'true');
        syncDsAudio();
      } else if (dsAudio) {
        var a = dsAudio; dsAudio = null;
        Synth.smooth(a.master.gain, 0, a.ac, 0.02);
        setTimeout(function () {
          try { a.o1.stop(); a.o2.stop(); a.master.disconnect(); } catch (e) {}
        }, 120);
        if (dsBtn) dsBtn.setAttribute('aria-pressed', 'false');
      }
    }

    function syncDsAudio() {
      if (!dsAudio) return;
      var m = mode(), n = num('ds-count'), ph = num('ds-phase');
      var f1 = 220;
      var f2 = m === 'uncorrelated' ? 277.18 : 220;
      var delaySec = m === 'uncorrelated' ? 0 : (m === 'polarity' ? 0.5 / f1 : (ph / 360) / f1);
      Synth.smooth(dsAudio.o1.frequency, f1, dsAudio.ac, 0.02);
      Synth.smooth(dsAudio.o2.frequency, f2, dsAudio.ac, 0.02);
      Synth.smooth(dsAudio.dly.delayTime, delaySec, dsAudio.ac, 0.02);
      var singleG = n > 1 ? 0.14 : 0;
      Synth.smooth(dsAudio.g2.gain, singleG, dsAudio.ac, 0.02);
    }

    if (dsBtn) dsBtn.addEventListener('click', toggleDsAudio);
    registerAudioStopper(function () {
      if (dsAudio) toggleDsAudio();
    });

    function drawWave() {
      if (!canvas) return;
      var W = surface && surface.width > 10 ? surface.width : (canvas.clientWidth || 640);
      var H = surface && surface.height > 10 ? surface.height : (canvas.clientHeight || 145);
      var ctx = surface ? surface.ctx : canvas.getContext('2d');
      if (!ctx || W < 20 || H < 20) return;

      var n = num('ds-count'), m = mode(), phDeg = num('ds-phase');
      var mid = H / 2, amp = H * 0.16;

      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke();

      // Draw individual waves (first 2 shown cleanly) and resultant sum
      var sumPts = [];
      for (var x = 0; x <= W; x += 3) {
        var t = (x / W) * 4 * Math.PI + wavePhase;
        var sumY = 0;
        for (var i = 0; i < n; i++) {
          var offset = 0, freqMul = 1;
          if (m === 'uncorrelated') {
            offset = i * 1.9;
            freqMul = 1 + i * 0.17;
          } else if (m === 'coherent') {
            offset = (i % 2 === 1) ? (phDeg * Math.PI / 180) : 0;
          } else {
            offset = (i % 2 === 1) ? Math.PI : 0;
          }
          sumY += Math.sin(t * freqMul + offset);
        }
        sumPts.push({ x: x, y: mid - clamp((sumY / Math.max(2, n * 0.65)) * amp * 1.35, -mid + 10, mid - 10) });
      }

      if (n >= 2) {
        ['rgba(89, 200, 216, 0.45)', 'rgba(240, 180, 72, 0.45)'].forEach(function (col, idx) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (var x = 0; x <= W; x += 4) {
            var t = (x / W) * 4 * Math.PI + wavePhase;
            var freqMul = m === 'uncorrelated' ? (1 + idx * 0.17) : 1;
            var off = m === 'uncorrelated' ? idx * 1.9 : (idx === 1 ? (m === 'polarity' ? Math.PI : phDeg * Math.PI / 180) : 0);
            var y = mid - Math.sin(t * freqMul + off) * amp;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
      }

      // Resultant sum wave
      ctx.strokeStyle = (m === 'polarity' && n % 2 === 0) || (m === 'coherent' && phDeg === 180 && n % 2 === 0) ? '#ff766c' : '#66d28a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      sumPts.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      ctx.fillStyle = '#c2ccd6';
      ctx.font = '600 10.5px system-ui, sans-serif';
      ctx.fillText('Cyan / Amber: single waves   ·   Green / Red: Combined Wave', 10, 15);
    }

    if (SK && SK.loop && canvas) {
      SK.loop(function (dt) {
        wavePhase += (dt || 0.016) * 3.4;
        drawWave();
      }, { el: canvas, maxDt: 0.05 });
    }

    function render() {
      var n = num('ds-count'), lvl = num('ds-level'), m = mode(), ph = num('ds-phase');
      $('ds-count-out').textContent = n;
      $('ds-level-out').textContent = lvl + ' dB SPL';
      $('ds-phase-out').textContent = m === 'uncorrelated' ? 'random' : (m === 'polarity' ? '180° Ø' : ph + '°');
      $('ds-phase').disabled = m !== 'coherent';

      var levels = [];
      for (var i = 0; i < n; i++) levels.push(lvl);
      var total, why, tone = null;
      if (m === 'uncorrelated') {
        total = L.addSources(levels, 'uncorrelated');
        why = 'Unrelated sources sum as <strong>power</strong> (+3 dB per doubling). Eight singers yield +9 dB above one.';
      } else if (m === 'coherent') {
        if (n === 1) total = lvl;
        else if (n === 2) total = L.coherentSum(lvl, lvl, ph);
        else {
          var pair = L.coherentSum(lvl, lvl, ph);
          var rem = [];
          for (var k = 0; k < Math.floor(n / 2); k++) if (isFinite(pair)) rem.push(pair);
          if (n % 2 === 1) rem.push(lvl);
          total = rem.length ? L.addSources(rem, 'coherent') : -Infinity;
        }
        why = ph === 180 && n % 2 === 0
          ? 'At 180° phase offset, equal waves cancel completely into silence.'
          : 'Coherent waves at ' + ph + '° offset sum by vector pressure (+6 dB at 0°, 0 dB at 120°).';
        if (ph === 180 && n % 2 === 0) tone = 'bad';
      } else {
        var flipped = Math.floor(n / 2), kept = n - flipped;
        total = kept === flipped ? -Infinity : L.addSources(levels.slice(0, kept - flipped), 'coherent');
        why = n % 2 === 0
          ? 'Equal opposite polarities cancel completely — why swapped XLR pins 2/3 hollow out vocals and drums.'
          : 'Opposite-polarity pairs cancel, leaving one uncancelled copy.';
        if (n % 2 === 0) tone = 'bad';
      }
      var gain = total - lvl;
      $('ds-total').textContent = isFinite(total) ? fmt(total) + ' dB SPL' : 'silence';
      $('ds-gain').textContent = isFinite(total) ? db(gain) : '−∞ dB';
      $('ds-loud').textContent = isFinite(total) ? '×' + fmt(Math.pow(2, gain / 10), 2) + ' as loud' : 'nothing';
      setReadout($('ds-readout'), why, tone || (n > 1 ? 'good' : null));
      syncDsAudio();
      drawWave();
    }
    onInput(['ds-count', 'ds-level', 'ds-phase'], render);
    render();
  }());

  /* ── 7. Loudspeakers & Beaming (2-Way Crossover + On/Off-Axis Audio) ── */
  (function beamLab() {
    var svg = $('beam-svg');
    if (!svg) return;
    var xoverMode = segmented('data-beam-xover', render);
    var beamTimer = null;

    function freq() { return 50 * Math.pow(16000 / 50, num('beam-freq')); }

    function effectiveDriver() {
      var d = parseFloat($('beam-size').value), f = freq();
      var twoWay = xoverMode() === 'twoway' && f >= 1800 && d > 2;
      return { d: twoWay ? 1 : d, rawD: d, f: f, twoWay: twoWay };
    }

    function playAxisAudio(angleDeg, btn) {
      var audio = getAudio();
      if (!audio) return;
      if (beamTimer) clearTimeout(beamTimer);
      var info = effectiveDriver();
      var lossDb = L.offAxisDb(info.d, info.f, angleDeg);
      var cutoff = angleDeg === 0 ? 18000 : clamp(L.beamingFrequency(info.d) * 1.35, 350, 16000);

      var ac = audio.ctx;
      var src = ac.createBufferSource();
      src.buffer = Synth.createNoiseBuffer(ac, 1.3, 'pink', 555);
      var lpf = ac.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = cutoff;
      lpf.Q.value = 0.7;

      var gain = ac.createGain();
      gain.gain.setValueAtTime(0.001, ac.currentTime);
      gain.gain.linearRampToValueAtTime(0.32 * Math.pow(10, clamp(lossDb * 0.35, -12, 0) / 20), ac.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.25);

      src.connect(lpf).connect(gain).connect(audio.input);
      src.start();
      src.stop(ac.currentTime + 1.3);

      all('#beam-hear-on, #beam-hear-off').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      if (btn) {
        btn.setAttribute('aria-pressed', 'true');
        beamTimer = setTimeout(function () { btn.setAttribute('aria-pressed', 'false'); }, 1300);
      }
    }

    if ($('beam-hear-on')) $('beam-hear-on').addEventListener('click', function () { playAxisAudio(0, $('beam-hear-on')); });
    if ($('beam-hear-off')) $('beam-hear-off').addEventListener('click', function () { playAxisAudio(45, $('beam-hear-off')); });

    function render() {
      var info = effectiveDriver();
      var d = info.d, f = info.f;
      var dm = d * 0.0254, lambda = L.wavelength(f), limit = L.beamingFrequency(d), cov = L.pistonCoverage(d, f);
      var off45 = L.offAxisDb(d, f, 45);
      $('beam-freq-out').textContent = hz(f) + (info.twoWay ? ' (via 1″ horn)' : '');
      $('beam-lambda').textContent = lambda >= 1 ? fmt(lambda, 2) + ' m' : fmt(lambda * 100, 1) + ' cm';
      $('beam-limit').textContent = hz(limit);
      $('beam-cov').textContent = (cov >= 180 ? 'wide (≈180°)' : Math.round(cov) + '°') + ' / ' + fmt(off45, 1) + ' dB';

      clear(svg);
      var maxLen = Math.max(info.rawD * 0.0254, Math.min(lambda, info.rawD * 0.0254 * 5.5));
      var px = 128 / maxLen;
      var cx = 136, cy = 112;
      var hcone = info.rawD * 0.0254 * px;
      svg.appendChild(el('text', { x: 14, y: 18, class: 'cov-note' }, 'side view · cone size vs wavelength λ · 0° & 45° audience seats'));

      var half = Math.min(89, cov / 2) * Math.PI / 180, R = 330;
      svg.appendChild(el('path', {
        d: 'M' + cx + ',' + cy + ' L' + (cx + R * Math.cos(half)) + ',' + (cy - R * Math.sin(half)) + ' A' + R + ',' + R + ' 0 0 1 ' + (cx + R * Math.cos(half)) + ',' + (cy + R * Math.sin(half)) + ' Z',
        class: (info.twoWay ? 'bm-fan-horn' : 'bm-fan' + (cov < 90 ? ' narrow' : ''))
      }));

      // Radiating wavefront arcs inside cone
      [85, 155, 225, 295].forEach(function (arcR) {
        svg.appendChild(el('path', {
          d: 'M' + (cx + arcR * Math.cos(half)) + ',' + (cy - arcR * Math.sin(half)) + ' A' + arcR + ',' + arcR + ' 0 0 1 ' + (cx + arcR * Math.cos(half)) + ',' + (cy + arcR * Math.sin(half)),
          class: 'bm-arc'
        }));
      });

      // Woofer cone + optional 2-way horn tweeter
      svg.appendChild(el('rect', { x: cx - 9, y: cy - hcone / 2, width: 9, height: hcone, class: 'bm-cone' }));
      svg.appendChild(el('text', { x: cx - 16, y: cy + 4, class: 'cov-note', 'text-anchor': 'end' }, info.rawD + '″'));
      if (xoverMode() === 'twoway') {
        svg.appendChild(el('polygon', { points: (cx - 10) + ',' + (cy - hcone / 2 - 20) + ' ' + (cx + 8) + ',' + (cy - hcone / 2 - 26) + ' ' + (cx + 8) + ',' + (cy - hcone / 2 - 6) + ' ' + (cx - 10) + ',' + (cy - hcone / 2 - 12), class: 'bm-horn' }));
        svg.appendChild(el('text', { x: cx + 14, y: cy - hcone / 2 - 13, class: 'cov-note' }, info.twoWay ? '1″ HF Horn ACTIVE' : '1″ HF Horn (idle < 1.8 kHz)'));
      }

      // 0° and 45° listener seats
      var seatR = 250;
      var s0x = cx + seatR, s0y = cy;
      var s45x = cx + seatR * Math.cos(Math.PI / 4), s45y = cy + seatR * Math.sin(Math.PI / 4);
      svg.appendChild(el('circle', { cx: s0x, cy: s0y, r: 7, fill: '#66d28a' }));
      svg.appendChild(el('text', { x: s0x + 12, y: s0y + 4, class: 'cov-spl' }, '0° On-Axis (0 dB)'));
      svg.appendChild(el('circle', { cx: s45x, cy: s45y, r: 7, fill: off45 < -6 ? '#ff766c' : '#ffcc66' }));
      svg.appendChild(el('text', { x: s45x + 12, y: s45y + 4, class: 'cov-spl' }, '45° Off-Axis (' + fmt(off45, 1) + ' dB)'));

      // Wavelength wave
      var lpx = lambda * px, clipped = lpx > 142;
      var len = Math.min(lpx, 142), wx = 44;
      var path = '';
      for (var i = 0; i <= 60; i++) {
        var yy = cy - len / 2 + len * i / 60;
        var xx = wx + 12 * Math.sin(2 * Math.PI * (i / 60) * (clipped ? len / lpx : 1));
        path += (i ? 'L' : 'M') + xx.toFixed(1) + ',' + yy.toFixed(1);
      }
      svg.appendChild(el('path', { d: path, class: 'bm-wave' }));
      svg.appendChild(el('text', { x: wx, y: Math.min(208, cy + len / 2 + 15), class: 'cov-note', 'text-anchor': 'middle' }, clipped ? 'λ (> frame)' : 'λ'));

      var ratio = lambda / dm;
      var msg = info.twoWay
        ? 'Crossover active above 1.8 kHz: 1″ horn keeps 45° off-axis coverage wide (' + fmt(off45, 1) + ' dB).'
        : (ratio >= 1
          ? 'Wavelength (' + $('beam-lambda').textContent + ') exceeds the ' + d + '-inch cone, so 45° seats hear full energy (' + fmt(off45, 1) + ' dB).'
          : 'Wavelength is ' + fmt(1 / ratio, 1) + '× smaller than the ' + d + '-inch cone, squeezing coverage to ' + Math.round(cov) + '° (' + fmt(off45, 1) + ' dB loss at 45°). Switch to 2-Way Crossover!');
      setReadout($('beam-readout'), msg, ratio >= 1 ? 'good' : (cov < 45 ? 'bad' : 'warn'));
    }
    onInput(['beam-size', 'beam-freq'], render);
    render();
  }());

  /* ── 8. Amplifiers, Loads & Cable Loss (Wiring Diagram + Power Split Bar) ── */
  (function ampLab() {
    if (!$('amp-rated')) return;
    var svg = $('amp-svg');
    var wiring = segmented('data-amp-wiring', render);

    function render() {
      var rated = parseFloat($('amp-rated').value), minLoad = parseFloat($('amp-min').value);
      var n = num('amp-n'), z = parseFloat($('amp-z').value), bridged = $('amp-bridge').checked;
      var awg = parseInt($('amp-awg').value, 10), len = num('amp-len');
      $('amp-n-out').textContent = n;
      $('amp-len-out').textContent = len + ' m';
      var load = L.speakerLoad(n, z, wiring());
      var p = L.ampPower({ ratedWatts8: rated, load: load, minLoad: minLoad, bridged: bridged });
      var cable = L.cableLoss({ awg: awg, metres: len, load: load });
      var ampWatts = p.safe ? Math.round(p.watts) : 0;
      var spkWatts = p.safe ? Math.round(p.watts * Math.pow(10, -cable.lossDb / 10)) : 0;
      var heatWatts = Math.max(0, ampWatts - spkWatts);
      var ohms = function (x) { return (Math.round(x * 10) / 10) + ' Ω'; };

      $('amp-load').textContent = ohms(load) + (bridged ? ' (' + ohms(p.perSideLoad) + '/ch)' : '');
      $('amp-watts').textContent = p.safe ? spkWatts.toLocaleString() + ' W (amp ' + ampWatts.toLocaleString() + ' W)' : 'unsafe';
      $('amp-loss').textContent = '−' + fmt(cable.lossDb, 1) + ' dB';
      $('amp-df').textContent = Math.round(cable.dampingAtSpeaker);

      if (svg) {
        clear(svg);
        // Amplifier block
        svg.appendChild(el('rect', { x: 16, y: 18, width: 144, height: 84, rx: 8, fill: '#17202e', stroke: p.safe ? '#59c8d8' : '#ff766c', 'stroke-width': 2 }));
        svg.appendChild(el('circle', { cx: 32, cy: 32, r: 4.5, fill: p.safe ? '#66d28a' : '#ff766c' }));
        svg.appendChild(el('text', { x: 88, y: 36, class: 'cov-spl', 'text-anchor': 'middle' }, p.safe ? ampWatts + ' W Amp' : 'OVERLOAD'));
        svg.appendChild(el('text', { x: 88, y: 54, class: 'cov-note', 'text-anchor': 'middle' }, (bridged ? 'BRIDGED (+/−)' : 'Channel Out') + ' · Min ' + minLoad + ' Ω'));
        svg.appendChild(el('text', { x: 88, y: 74, class: 'cov-note', 'text-anchor': 'middle' }, 'Sees ' + ohms(p.perSideLoad) + (bridged ? '/side' : '')));

        // Speaker Cable Run
        var cableCol = cable.lossDb > 1.2 ? '#ff766c' : (cable.lossDb > 0.6 ? '#ffcc66' : '#66d28a');
        var cableStroke = awg <= 12 ? 5.5 : (awg <= 14 ? 4 : (awg <= 16 ? 2.8 : 2));
        svg.appendChild(el('line', { x1: 160, y1: 48, x2: 318, y2: 48, stroke: cableCol, 'stroke-width': cableStroke }));
        svg.appendChild(el('line', { x1: 160, y1: 72, x2: 318, y2: 72, stroke: '#6f7f8f', 'stroke-width': cableStroke * 0.8 }));
        svg.appendChild(el('text', { x: 239, y: 36, class: 'cov-note', 'text-anchor': 'middle' }, awg + ' AWG · ' + len + ' m (−' + fmt(cable.lossDb, 1) + ' dB)'));
        svg.appendChild(el('text', { x: 239, y: 90, class: 'cov-note', 'text-anchor': 'middle' }, fmt(cable.cableOhms, 2) + ' Ω wire · DF ' + Math.round(cable.dampingAtSpeaker)));

        // Cabinets wired in Parallel or Series
        var cabW = 62, cabH = 44, gap = 14;
        var startX = 324, topY = 38;
        if (wiring() === 'parallel') {
          svg.appendChild(el('line', { x1: 318, y1: 48, x2: startX + (n - 1) * (cabW + gap) + 12, y2: 48, stroke: '#f0b448', 'stroke-width': 2 }));
          svg.appendChild(el('line', { x1: 318, y1: 72, x2: startX + (n - 1) * (cabW + gap) + 12, y2: 72, stroke: '#6f7f8f', 'stroke-width': 2 }));
        }
        for (var i = 0; i < n; i++) {
          var cx = startX + i * (cabW + gap);
          svg.appendChild(el('rect', { x: cx, y: topY, width: cabW, height: cabH, rx: 6, fill: '#17202e', stroke: '#f0b448', 'stroke-width': 1.8 }));
          svg.appendChild(el('text', { x: cx + cabW / 2, y: topY + 20, class: 'cov-spl', 'text-anchor': 'middle' }, z + ' Ω'));
          svg.appendChild(el('text', { x: cx + cabW / 2, y: topY + 35, class: 'cov-note', 'text-anchor': 'middle' }, p.safe ? Math.round(spkWatts / n) + ' W' : '—'));
          if (wiring() === 'series' && i < n - 1) {
            svg.appendChild(el('line', { x1: cx + cabW, y1: 58, x2: cx + cabW + gap, y2: 58, stroke: '#59c8d8', 'stroke-width': 2.2 }));
          }
        }
        if (wiring() === 'series') {
          svg.appendChild(el('line', { x1: 318, y1: 48, x2: startX, y2: 48, stroke: '#f0b448', 'stroke-width': 2 }));
          svg.appendChild(el('polyline', { points: (startX + (n - 1) * (cabW + gap) + cabW) + ',72 ' + (startX + (n - 1) * (cabW + gap) + cabW + 8) + ',72 ' + (startX + (n - 1) * (cabW + gap) + cabW + 8) + ',94 318,94 318,72', fill: 'none', stroke: '#6f7f8f', 'stroke-width': 1.6 }));
        }

        // Bottom Power Split Bar (Speaker Sound vs Cable Heat)
        var barX = 16, barY = 122, barW = 608, barH = 18;
        svg.appendChild(el('rect', { x: barX, y: barY, width: barW, height: barH, rx: 5, fill: '#0b1017', stroke: 'rgba(255,255,255,0.14)' }));
        if (p.safe && ampWatts > 0) {
          var spkFrac = spkWatts / ampWatts;
          svg.appendChild(el('rect', { x: barX, y: barY, width: Math.max(4, barW * spkFrac), height: barH, rx: 4, fill: '#66d28a' }));
          svg.appendChild(el('rect', { x: barX + barW * spkFrac, y: barY, width: Math.max(0, barW * (1 - spkFrac)), height: barH, rx: 4, fill: '#ff766c' }));
        }
        svg.appendChild(el('text', { x: barX, y: 156, class: 'cov-note' }, p.safe ? 'Delivered to speakers: ' + spkWatts + ' W   ·   Lost heating cable: ' + heatWatts + ' W (' + Math.round(cable.powerLostPct) + '%)' : 'Amplifier protection tripped — raise load impedance above ' + minLoad + ' Ω'));
      }

      var msgs = [], tone = 'good';
      if (!p.safe) {
        msgs.push('<strong>Unsafe load:</strong> amp sees ' + (bridged ? ohms(p.perSideLoad) + ' per bridged side' : ohms(load)) + ', below its ' + minLoad + ' Ω limit.');
        tone = 'bad';
      } else {
        msgs.push('Amp outputs <strong>' + ampWatts.toLocaleString() + ' W</strong>; after ' + fmt(cable.lossDb, 1) + ' dB cable loss, speakers receive <strong>' + spkWatts.toLocaleString() + ' W total</strong> (' + Math.round(spkWatts / n) + ' W/box).');
      }
      if (cable.lossDb > 1 && p.safe) {
        msgs.push(Math.round(cable.powerLostPct) + '% of energy warms the ' + awg + ' AWG cable — shorten runs or thicken copper.');
        tone = 'warn';
      }
      setReadout($('amp-readout'), msgs.join(' '), tone);
    }
    onInput(['amp-rated', 'amp-min', 'amp-n', 'amp-z', 'amp-bridge', 'amp-awg', 'amp-len'], render);
    render();
  }());

  /* ── 9. Show-day order (Click-to-remove, Shuffle, Consequence Diagnostics) ── */
  (function orderGame() {
    var pool = $('order-pool'), list = $('order-list');
    if (!pool) return;
    var STEPS = [
      'Prepare: site visit, stage plot, input list, spares',
      'Technical briefing with the whole crew',
      'Place the gear and run the cables',
      'Power up: console first, amps last',
      'Line check every input',
      'Ring out FOH and each monitor mix',
      'Sound check with the performers',
      'Run the show: mix, refine, take notes',
      'Power down: amps first',
      'Teardown: coil, count and secure',
      'Debrief with your notes'
    ];
    var picked = [];
    var order = [5, 2, 9, 0, 7, 3, 10, 1, 6, 8, 4];

    function shuffleOrder() {
      order = STEPS.map(function (_, i) { return i; });
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      }
    }

    function diagnoseOrder() {
      var pos = {};
      picked.forEach(function (stepIdx, p) { pos[stepIdx] = p; });
      var warnings = [];
      if (pos[3] != null && pos[2] != null && pos[3] < pos[2]) warnings.push('Powered on before running cables!');
      if (pos[6] != null && pos[5] != null && pos[6] < pos[5]) warnings.push('Soundchecked performers before ringing out feedback!');
      if (pos[8] != null && pos[9] != null && pos[9] < pos[8]) warnings.push('Started teardown before powering amps off!');
      return warnings;
    }

    function render() {
      pool.innerHTML = '';
      order.forEach(function (i) {
        if (picked.indexOf(i) >= 0) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'te-button';
        b.textContent = STEPS[i];
        b.addEventListener('click', function () { picked.push(i); render(); });
        pool.appendChild(b);
      });
      list.innerHTML = '';
      picked.forEach(function (i, pos) {
        var li = document.createElement('li');
        li.textContent = STEPS[i];
        li.title = 'Click to remove step';
        if (picked.length === STEPS.length) li.className = i === pos ? 'right' : 'wrong';
        li.addEventListener('click', function () {
          picked.splice(pos, 1);
          render();
        });
        list.appendChild(li);
      });
      var out = $('order-readout');
      var warns = diagnoseOrder();
      if (picked.length < STEPS.length) {
        var note = warns.length ? ' <strong>Watch out:</strong> ' + warns[0] : '';
        setReadout(out, (picked.length ? picked.length + ' of ' + STEPS.length + ' placed.' : 'Press the steps in the order you would execute them.') + note, warns.length ? 'warn' : null);
        return;
      }
      var right = picked.filter(function (s, pos) { return s === pos; }).length;
      if (right === STEPS.length) setReadout(out, '<strong>All ' + right + ' steps in exact show order!</strong>', 'good');
      else setReadout(out, right + ' of ' + STEPS.length + ' in order (red rows are out of sequence).' + (warns.length ? ' ' + warns.join(' ') : ''), 'warn');
    }

    $('order-undo').addEventListener('click', function () { picked.pop(); render(); });
    if ($('order-shuffle')) $('order-shuffle').addEventListener('click', function () { shuffleOrder(); picked = []; render(); });
    $('order-reset').addEventListener('click', function () { picked = []; render(); });
    $('order-show').addEventListener('click', function () { picked = STEPS.map(function (_, i) { return i; }); render(); });
    render();
  }());

  /* ── Quizzes (with Reset Quiz support) ── */
  all('.ls-quiz').forEach(function (quiz) {
    var qs = all('.ls-q', quiz);
    var score = document.getElementById(quiz.dataset.scoreId);
    var resetBtn = document.getElementById(quiz.dataset.resetId);
    var right = 0, done = 0;

    qs.forEach(function (q) {
      var why = q.querySelector('.ls-why');
      if (why) q.dataset.rawWhy = why.innerHTML;
      var buttons = all('button[data-choice]', q);
      buttons.forEach(function (b) {
        b.addEventListener('click', function () {
          if (q.dataset.done) return;
          q.dataset.done = '1';
          var ok = b.dataset.choice === q.dataset.answer;
          b.classList.add(ok ? 'right' : 'wrong');
          buttons.forEach(function (o) {
            if (o.dataset.choice === q.dataset.answer) o.classList.add('right');
            o.setAttribute('aria-disabled', 'true');
          });
          if (why) {
            why.hidden = false;
            why.innerHTML = (ok ? '<strong>Right.</strong> ' : '<strong>Not quite.</strong> ') + (q.dataset.rawWhy || '');
          }
          done++;
          if (ok) right++;
          if (score) score.textContent = right + ' of ' + done + ' correct' + (done === qs.length ? ' — Complete!' : '.');
        });
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        right = 0;
        done = 0;
        qs.forEach(function (q) {
          delete q.dataset.done;
          var why = q.querySelector('.ls-why');
          if (why) {
            why.hidden = true;
            if (q.dataset.rawWhy) why.innerHTML = q.dataset.rawWhy;
          }
          all('button[data-choice]', q).forEach(function (b) {
            b.classList.remove('right', 'wrong');
            b.removeAttribute('aria-disabled');
          });
        });
        if (score) score.textContent = 'Select an answer on each question above.';
      });
    }
  });
}());
