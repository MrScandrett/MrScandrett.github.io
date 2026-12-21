(() => {
  'use strict';

  /* ── Lesson 3: Player Controller & SpringArm3D Lab ─────────────────── */
  function initControllerLab(root) {
    const canvas = root.querySelector('canvas');
    if (!canvas || !window.SimKit) return;
    const surface = SimKit.canvas2d(canvas, { box: canvas.parentElement });
    const readout = root.querySelector('[data-ctrl-readout]');

    const params = { speed: 6.0, accel: 18.0, jump: 7.5, gravity: 18.0, spring: 3.0 };
    const keys = { left: false, right: false, jumpQueued: false };
    const world = { floorY: 0, wallLeftX: -5.2, wallRightX: 5.2, ledgeX: 1.6, ledgeW: 2.2, ledgeY: 1.3 };
    const player = { x: -1.4, y: 0, vx: 0, vy: 0, facing: 1, grounded: true, trail: [] };

    const bindSlider = (name, fmt) => {
      const input = root.querySelector(`[data-ctrl="${name}"]`);
      const out = root.querySelector(`[data-ctrl-out="${name}"]`);
      if (!input) return;
      const sync = () => {
        params[name] = Number(input.value);
        if (out) out.textContent = fmt(params[name]);
      };
      input.addEventListener('input', sync);
      sync();
    };
    bindSlider('speed', v => `${v.toFixed(1)} m/s`);
    bindSlider('accel', v => `${v.toFixed(0)} m/s²`);
    bindSlider('jump', v => `${v.toFixed(1)} m/s`);
    bindSlider('gravity', v => `${v.toFixed(1)} m/s²`);
    bindSlider('spring', v => `${v.toFixed(1)} m`);

    const onKey = (down) => (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = down;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = down;
      if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') && down) {
        keys.jumpQueued = true;
        if (document.activeElement === canvas) e.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey(true));
    window.addEventListener('keyup', onKey(false));

    root.querySelectorAll('[data-ctrl-hold]').forEach(btn => {
      const dir = btn.dataset.ctrlHold;
      const set = val => { keys[dir] = val; };
      btn.addEventListener('pointerdown', () => set(true));
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, () => set(false)));
    });
    root.querySelector('[data-ctrl-jump]')?.addEventListener('click', () => { keys.jumpQueued = true; });
    root.querySelector('[data-ctrl-reset]')?.addEventListener('click', () => {
      player.x = -1.4; player.y = 0; player.vx = 0; player.vy = 0; player.facing = 1; player.grounded = true; player.trail = [];
    });

    function moveToward(cur, target, maxDelta) {
      if (Math.abs(target - cur) <= maxDelta) return target;
      return cur + Math.sign(target - cur) * maxDelta;
    }

    function step(dt) {
      dt = Math.min(dt, 0.05);
      const inputX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (inputX !== 0) player.facing = inputX;
      player.vx = moveToward(player.vx, inputX * params.speed, params.accel * dt);
      if (!player.grounded) player.vy -= params.gravity * dt;
      if (keys.jumpQueued && player.grounded) {
        player.vy = params.jump;
        player.grounded = false;
      }
      keys.jumpQueued = false;

      const prevY = player.y;
      player.x += player.vx * dt;
      player.y += player.vy * dt;

      if (player.x < world.wallLeftX + 0.35) { player.x = world.wallLeftX + 0.35; player.vx = 0; }
      if (player.x > world.wallRightX - 0.35) { player.x = world.wallRightX - 0.35; player.vx = 0; }

      player.grounded = false;
      const onLedgeX = player.x >= world.ledgeX - 0.3 && player.x <= world.ledgeX + world.ledgeW + 0.3;
      if (onLedgeX && prevY >= world.ledgeY - 0.05 && player.y <= world.ledgeY && player.vy <= 0) {
        player.y = world.ledgeY;
        player.vy = 0;
        player.grounded = true;
      } else if (player.y <= world.floorY) {
        player.y = world.floorY;
        player.vy = 0;
        player.grounded = true;
      }

      if (!player.grounded || Math.abs(player.vx) > 0.25) {
        player.trail.push({ x: player.x, y: player.y + 0.55 });
        if (player.trail.length > 42) player.trail.shift();
      }
    }

    function draw() {
      const ctx = surface.ctx;
      const w = surface.width;
      const h = surface.height;
      ctx.clearRect(0, 0, w, h);

      // Background grid
      ctx.fillStyle = '#0d2230';
      ctx.fillRect(0, 0, w, h);
      const scale = Math.min(w / 12.2, h / 5.4);
      const cx = w * 0.5;
      const floorScreenY = h - 42;
      const toX = wx => cx + wx * scale;
      const toY = wy => floorScreenY - wy * scale;

      ctx.strokeStyle = 'rgba(141, 209, 250, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = -6; gx <= 6; gx++) {
        ctx.beginPath(); ctx.moveTo(toX(gx), 0); ctx.lineTo(toX(gx), h); ctx.stroke();
      }
      for (let gy = 0; gy <= 5; gy++) {
        ctx.beginPath(); ctx.moveTo(0, toY(gy)); ctx.lineTo(w, toY(gy)); ctx.stroke();
      }

      // Walls & floor
      ctx.fillStyle = '#1f445c';
      ctx.fillRect(0, floorScreenY, w, h - floorScreenY);
      ctx.fillRect(0, 0, toX(world.wallLeftX), floorScreenY);
      ctx.fillRect(toX(world.wallRightX), 0, w - toX(world.wallRightX), floorScreenY);

      // Ledge platform
      ctx.fillStyle = '#2d607f';
      ctx.fillRect(toX(world.ledgeX), toY(world.ledgeY), world.ledgeW * scale, 12);
      ctx.fillStyle = '#8dd1fa';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillText('LEDGE', toX(world.ledgeX) + 8, toY(world.ledgeY) + 24);

      // Jump / motion trail
      for (let i = 1; i < player.trail.length; i++) {
        const a = i / player.trail.length;
        ctx.strokeStyle = `rgba(255, 209, 102, ${a * 0.65})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(toX(player.trail[i - 1].x), toY(player.trail[i - 1].y));
        ctx.lineTo(toX(player.trail[i].x), toY(player.trail[i].y));
        ctx.stroke();
      }

      // SpringArm3D camera behind facing direction
      const pivotX = player.x;
      const pivotY = player.y + 1.05;
      const desiredCamX = pivotX - player.facing * params.spring;
      const clipped = desiredCamX < world.wallLeftX + 0.25 || desiredCamX > world.wallRightX - 0.25;
      const camX = Math.max(world.wallLeftX + 0.25, Math.min(world.wallRightX - 0.25, desiredCamX));
      const actualSpring = Math.abs(camX - pivotX);

      // SpringArm line
      ctx.strokeStyle = clipped ? '#ffd166' : '#7dc8f2';
      ctx.lineWidth = 2.5;
      ctx.setLineDash(clipped ? [] : [5, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(pivotX), toY(pivotY));
      ctx.lineTo(toX(camX), toY(pivotY + 0.45));
      ctx.stroke();
      ctx.setLineDash([]);

      // Camera icon
      ctx.fillStyle = clipped ? '#ffd166' : '#7dc8f2';
      ctx.beginPath();
      ctx.arc(toX(camX), toY(pivotY + 0.45), 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0d2230';
      ctx.font = '800 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('C', toX(camX), toY(pivotY + 0.45) + 3);
      ctx.textAlign = 'left';

      // Player capsule
      const px = toX(player.x);
      const py = toY(player.y);
      const pw = 0.65 * scale;
      const ph = 1.25 * scale;
      ctx.fillStyle = '#478cbf';
      ctx.fillRect(px - pw / 2, py - ph, pw, ph);
      ctx.strokeStyle = '#d9efff';
      ctx.lineWidth = 2;
      ctx.strokeRect(px - pw / 2, py - ph, pw, ph);
      // Facing visor
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(px + (player.facing > 0 ? 2 : -pw / 2 + 2), py - ph + 7, pw / 2 - 4, 8);

      // Velocity vector
      if (Math.abs(player.vx) > 0.1 || Math.abs(player.vy) > 0.1) {
        ctx.strokeStyle = '#45a66b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(px, py - ph / 2);
        ctx.lineTo(px + player.vx * 8, py - ph / 2 - player.vy * 8);
        ctx.stroke();
      }

      // Labels
      ctx.fillStyle = '#9fdcff';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(clipped ? 'SPRING ARM SHORTENED BY WALL' : 'SPRING ARM CLEAR', 12, 20);
      ctx.fillStyle = 'rgba(217, 239, 255, 0.72)';
      ctx.fillText('Click/press A D (or arrows) + Space to test', 12, h - 14);

      if (readout) {
        readout.innerHTML =
          `<span>vel.x: <b>${player.vx.toFixed(1)}</b></span>` +
          `<span>vel.y: <b>${player.vy.toFixed(1)}</b></span>` +
          `<span>on_floor: <b>${player.grounded}</b></span>` +
          `<span>spring: <b>${actualSpring.toFixed(2)} m${clipped ? ' (clipped)' : ''}</b></span>`;
      }
    }

    SimKit.loop(dt => { step(dt); draw(); }, { el: canvas, maxDt: 0.05 });
  }

  /* ── Lesson 6: Animation & Game Feel Lab ───────────────────────────── */
  function initFeedbackLab(root) {
    const canvas = root.querySelector('canvas');
    if (!canvas || !window.SimKit) return;
    const surface = SimKit.canvas2d(canvas, { box: canvas.parentElement });
    const readout = root.querySelector('[data-feel-readout]');

    const state = {
      score: 0,
      shake: 0,
      flash: 0,
      flashColor: '#ef7168',
      tweenT: 1,
      hudScale: 1,
      alertTimer: 0,
      winTimer: 0,
      lastEvent: 'Ready — click an event button',
      particles: [],
      offsetX: 0,
      offsetY: 0,
      tweenMode: 'back'
    };

    const opt = name => Boolean(root.querySelector(`[data-feel-opt="${name}"]`)?.checked);
    const tweenSelect = root.querySelector('[data-feel-tween]');
    if (tweenSelect) tweenSelect.addEventListener('change', () => { state.tweenMode = tweenSelect.value; });

    let audioCtx = null;
    function playTone(type) {
      if (!opt('sound')) return;
      try {
        audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        if (type === 'collect') {
          osc.type = 'triangle'; osc.frequency.setValueAtTime(520, now); osc.frequency.exponentialRampToValueAtTime(920, now + 0.14);
          gain.gain.setValueAtTime(0.14, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
          osc.start(now); osc.stop(now + 0.22);
        } else if (type === 'alert') {
          osc.type = 'square'; osc.frequency.setValueAtTime(420, now); osc.frequency.setValueAtTime(560, now + 0.08);
          gain.gain.setValueAtTime(0.07, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          osc.start(now); osc.stop(now + 0.24);
        } else if (type === 'damage') {
          osc.type = 'sawtooth'; osc.frequency.setValueAtTime(160, now); osc.frequency.exponentialRampToValueAtTime(65, now + 0.22);
          gain.gain.setValueAtTime(0.14, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
          osc.start(now); osc.stop(now + 0.26);
        } else if (type === 'win') {
          [523, 659, 784, 1046].forEach((freq, i) => {
            const o = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            o.type = 'triangle'; o.frequency.value = freq;
            o.connect(g); g.connect(audioCtx.destination);
            g.gain.setValueAtTime(0.1, now + i * 0.09);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.22);
            o.start(now + i * 0.09); o.stop(now + i * 0.09 + 0.24);
          });
        }
      } catch { /* audio blocked */ }
    }

    function spawnParticles(count, color, speed) {
      if (!opt('particles')) return;
      const cx = surface.width * 0.5;
      const cy = surface.height * 0.52;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const v = speed * (0.45 + Math.random() * 0.85);
        state.particles.push({ x: cx, y: cy, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 40, life: 0.75 + Math.random() * 0.25, color });
      }
    }

    function trigger(type) {
      if (type === 'collect') {
        state.score += 1;
        state.tweenT = 0;
        if (opt('shake')) state.shake = Math.max(state.shake, 4);
        if (opt('flash')) { state.flash = 0.28; state.flashColor = '#ffd166'; }
        spawnParticles(14, '#ffd166', 140);
        state.lastEvent = 'collect() → chime + burst + HUD punch';
      } else if (type === 'alert') {
        state.alertTimer = 1.1;
        if (opt('flash')) { state.flash = 0.18; state.flashColor = '#f59e0b'; }
        state.lastEvent = 'detected → warning tone + light shift';
      } else if (type === 'damage') {
        if (opt('shake')) state.shake = Math.max(state.shake, 13);
        if (opt('flash')) { state.flash = 0.55; state.flashColor = '#ef4444'; }
        spawnParticles(18, '#ef7168', 190);
        state.lastEvent = 'take_damage() → shake + red vignette + thud';
      } else if (type === 'win') {
        state.winTimer = 1.6;
        state.tweenT = 0;
        if (opt('shake')) state.shake = Math.max(state.shake, 7);
        if (opt('flash')) { state.flash = 0.35; state.flashColor = '#45a66b'; }
        spawnParticles(28, '#45a66b', 220);
        state.lastEvent = 'level_won() → chord + confetti burst';
      }
      playTone(type);
    }

    root.querySelectorAll('[data-feel-trigger]').forEach(btn => {
      btn.addEventListener('click', () => trigger(btn.dataset.feelTrigger));
    });

    function easeOutBack(t) {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
    function easeOutBounce(t) {
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    }

    function step(dt) {
      dt = Math.min(dt, 0.05);
      state.shake = Math.max(0, state.shake - dt * 26);
      state.flash = Math.max(0, state.flash - dt * 1.6);
      state.alertTimer = Math.max(0, state.alertTimer - dt);
      state.winTimer = Math.max(0, state.winTimer - dt);

      if (opt('shake') && state.shake > 0.1) {
        state.offsetX = (Math.random() * 2 - 1) * state.shake;
        state.offsetY = (Math.random() * 2 - 1) * state.shake;
      } else {
        state.offsetX = 0; state.offsetY = 0;
      }

      if (state.tweenT < 1) {
        state.tweenT = Math.min(1, state.tweenT + dt * 2.6);
        const eased = state.tweenMode === 'bounce' ? easeOutBounce(state.tweenT)
          : state.tweenMode === 'back' ? easeOutBack(state.tweenT) : state.tweenT;
        state.hudScale = opt('tween') ? 1 + (1 - eased) * 0.42 : 1;
      } else {
        state.hudScale = 1;
      }

      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
        if (p.life <= 0) state.particles.splice(i, 1);
      }
    }

    function draw() {
      const ctx = surface.ctx;
      const w = surface.width;
      const h = surface.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0d2230';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.translate(state.offsetX, state.offsetY);

      // Rest-position reference crosshair
      const cx = w * 0.5, cy = h * 0.52;
      ctx.strokeStyle = 'rgba(141, 209, 250, 0.25)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(cx - 48, cy); ctx.lineTo(cx + 48, cy); ctx.moveTo(cx, cy - 48); ctx.lineTo(cx, cy + 48); ctx.stroke();
      ctx.setLineDash([]);

      // Enemy indicator light
      ctx.fillStyle = state.alertTimer > 0 ? '#ef4444' : '#facc15';
      ctx.beginPath(); ctx.arc(w - 52, 46, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9efff';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(state.alertTimer > 0 ? 'ALERT' : 'PATROL', w - 52, 70);
      ctx.textAlign = 'left';

      // Energy cell orb
      ctx.fillStyle = state.winTimer > 0 ? '#45a66b' : '#478cbf';
      ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();

      // Particles
      for (const p of state.particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
      }
      ctx.globalAlpha = 1;

      // HUD score punch
      ctx.save();
      ctx.translate(22, 34);
      ctx.scale(state.hudScale, state.hudScale);
      ctx.fillStyle = '#ffd166';
      ctx.font = '800 18px "JetBrains Mono", monospace';
      ctx.fillText(`CELLS: ${state.score}`, 0, 0);
      ctx.restore();

      ctx.restore();

      // Screen flash / vignette
      if (state.flash > 0.01) {
        ctx.fillStyle = state.flashColor;
        ctx.globalAlpha = state.flash * 0.45;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = 'rgba(217, 239, 255, 0.85)';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.fillText(state.lastEvent, 14, h - 14);

      if (readout) {
        readout.innerHTML =
          `<span>offset: <b>(${state.offsetX.toFixed(1)}, ${state.offsetY.toFixed(1)})</b></span>` +
          `<span>shake: <b>${state.shake.toFixed(1)}</b></span>` +
          `<span>particles: <b>${state.particles.length}</b></span>` +
          `<span>hud scale: <b>${state.hudScale.toFixed(2)}×</b></span>`;
      }
    }

    SimKit.loop(dt => { step(dt); draw(); }, { el: canvas, maxDt: 0.05 });
  }

  /* ── Lesson 7: Game State & Save Data Simulator ────────────────────── */
  function initStateLab(root) {
    const SAVE_KEY = 'classroomos-godot-signalrun-save-v1';
    const nodes = root.querySelectorAll('[data-fsm-node]');
    const runtimeEl = root.querySelector('[data-fsm-runtime]');
    const diskEl = root.querySelector('[data-fsm-disk]');
    const logEl = root.querySelector('[data-fsm-log]');

    function loadDisk() {
      try {
        const parsed = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
        if (parsed && typeof parsed === 'object') return parsed;
      } catch {}
      return { level: 1, best_time: 999.0 };
    }

    const runtime = { state: 'TITLE', paused: false, mouse: 'VISIBLE', level: 1, health: 3, checkpoint: '(0, 2, 0)', elapsed: 18.4, disk: loadDisk() };

    function render(msg) {
      nodes.forEach(n => n.classList.toggle('is-active', n.dataset.fsmNode === runtime.state));
      runtimeEl.textContent = JSON.stringify({
        state: runtime.state,
        get_tree_paused: runtime.paused,
        mouse_mode: runtime.mouse,
        health: runtime.health,
        checkpoint: runtime.checkpoint,
        run_time: Number(runtime.elapsed.toFixed(1))
      }, null, 2);
      diskEl.textContent = JSON.stringify(runtime.disk, null, 2);
      if (msg && logEl) logEl.textContent = msg;
    }

    root.querySelectorAll('[data-fsm-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.fsmAction;
        if (act === 'start') {
          runtime.state = 'PLAYING'; runtime.paused = false; runtime.mouse = 'CAPTURED'; runtime.health = 3; runtime.checkpoint = '(0, 2, 0)'; runtime.elapsed = 14.2 + Math.random() * 8;
          render('GameState.start_game() → loaded level_1.tscn, mouse captured.');
        } else if (act === 'pause') {
          if (runtime.state === 'PLAYING') {
            runtime.state = 'PAUSED'; runtime.paused = true; runtime.mouse = 'VISIBLE';
            render('pause_menu.gd → paused gameplay, menu stays active (Process Mode: Always).');
          } else if (runtime.state === 'PAUSED') {
            runtime.state = 'PLAYING'; runtime.paused = false; runtime.mouse = 'CAPTURED';
            render('Resumed gameplay and re-captured mouse.');
          } else {
            render('Start playing first to toggle Pause.');
          }
        } else if (act === 'checkpoint') {
          runtime.checkpoint = '(12, 2, -6)';
          render('Checkpoint saved in runtime GameState (lost if app closes).');
        } else if (act === 'damage') {
          if (runtime.state !== 'PLAYING') { render('Must be PLAYING to take damage.'); return; }
          runtime.health = Math.max(0, runtime.health - 1);
          if (runtime.health === 0) {
            runtime.state = 'DEAD'; runtime.mouse = 'VISIBLE';
            render('Health reached 0 → enter DEAD state. Press Retry to respawn at checkpoint.');
          } else {
            render(`Took 1 damage. Health is now ${runtime.health}.`);
          }
        } else if (act === 'retry') {
          runtime.state = 'PLAYING'; runtime.paused = false; runtime.mouse = 'CAPTURED'; runtime.health = 3;
          render(`Respawned at ${runtime.checkpoint} with full health.`);
        } else if (act === 'win') {
          runtime.state = 'WIN'; runtime.mouse = 'VISIBLE';
          const better = runtime.elapsed < runtime.disk.best_time;
          if (better) runtime.disk.best_time = Number(runtime.elapsed.toFixed(1));
          runtime.disk.level = Math.max(runtime.disk.level, 2);
          try { localStorage.setItem(SAVE_KEY, JSON.stringify(runtime.disk)); } catch {}
          render(better ? `Level won! New best_time (${runtime.disk.best_time}s) saved to user://save.json.` : 'Level won! Kept faster saved best_time.');
        } else if (act === 'reopen') {
          runtime.state = 'TITLE'; runtime.paused = false; runtime.mouse = 'VISIBLE'; runtime.health = 3; runtime.checkpoint = '(0, 2, 0)';
          runtime.disk = loadDisk();
          render('Simulated closing & reopening app: runtime reset, save.json restored.');
        } else if (act === 'reset-save') {
          runtime.disk = { level: 1, best_time: 999.0 };
          try { localStorage.removeItem(SAVE_KEY); } catch {}
          render('Save file cleared back to defaults.');
        }
      });
    });

    render('Click Start Game to walk through the complete state loop.');
  }

  /* ── Lesson 8: Release Advisor & Bug Report Builder ────────────────── */
  function initReleaseLab(root) {
    const BUG_KEY = 'classroomos-godot-bug-report-v1';
    const verdict = root.querySelector('[data-export-verdict]');
    const checks = root.querySelectorAll('[data-export-check]');

    function updateVerdict() {
      const heavy = root.querySelector('[data-export-check="heavy"]')?.checked;
      const csharp = root.querySelector('[data-export-check="csharp"]')?.checked;
      const threads = root.querySelector('[data-export-check="threads"]')?.checked;
      const compat = root.querySelector('[data-export-check="compat"]')?.checked;
      if (csharp || heavy) {
        verdict.classList.add('is-desktop');
        verdict.textContent = `Recommendation: Desktop export (Windows / macOS / Linux). ${csharp ? 'C# builds are not supported on Web in Godot 4. ' : ''}${heavy ? 'Large 3D scenes run better natively.' : ''}`.trim();
      } else if (threads) {
        verdict.classList.add('is-desktop');
        verdict.textContent = 'Web caution: GitHub Pages does not send COOP/COEP headers for threaded Godot web exports. Turn off Thread Support in the export preset.';
      } else if (compat) {
        verdict.classList.remove('is-desktop');
        verdict.textContent = 'Recommendation: Web export (HTML5 / WebGL 2) works well! Export index.html without threads and test via a local server.';
      } else {
        verdict.classList.add('is-desktop');
        verdict.textContent = 'Tip: Switch your renderer to Compatibility for reliable WebGL 2 browser exports, or export as Desktop.';
      }
    }
    checks.forEach(c => c.addEventListener('change', updateVerdict));
    updateVerdict();

    const ids = ['bug-version', 'bug-platform', 'bug-expected', 'bug-actual', 'bug-steps', 'bug-evidence'];
    const preview = root.querySelector('[data-bug-preview]');
    const status = root.querySelector('[data-bug-status]');

    function getBugMarkdown() {
      const v = id => root.querySelector(`#${id}`)?.value.trim() || '(not provided)';
      return [
        `## Signal Run Bug Report`,
        `- **Godot Version:** ${v('bug-version')}`,
        `- **Platform / Build:** ${v('bug-platform')}`,
        `- **Expected:** ${v('bug-expected')}`,
        `- **Actual:** ${v('bug-actual')}`,
        `- **Steps to reproduce:** ${v('bug-steps')}`,
        `- **Evidence:** ${v('bug-evidence')}`
      ].join('\n');
    }

    function saveAndRender() {
      const data = {};
      ids.forEach(id => { const el = root.querySelector(`#${id}`); if (el) data[id] = el.value; });
      try { localStorage.setItem(BUG_KEY, JSON.stringify(data)); } catch {}
      if (preview) preview.textContent = getBugMarkdown();
    }

    try {
      const saved = JSON.parse(localStorage.getItem(BUG_KEY) || '{}');
      ids.forEach(id => {
        const el = root.querySelector(`#${id}`);
        if (el && typeof saved[id] === 'string') el.value = saved[id];
      });
    } catch {}

    ids.forEach(id => {
      const el = root.querySelector(`#${id}`);
      if (el) { el.addEventListener('input', saveAndRender); el.addEventListener('change', saveAndRender); }
    });
    saveAndRender();

    root.querySelector('[data-bug-copy]')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(getBugMarkdown());
        if (status) status.textContent = 'Bug report copied as Markdown.';
      } catch {
        if (status) status.textContent = 'Copy unavailable — select text in the preview box.';
      }
      setTimeout(() => { if (status) status.textContent = 'Saved in this browser'; }, 1800);
    });
    root.querySelector('[data-bug-clear]')?.addEventListener('click', () => {
      ids.forEach(id => { const el = root.querySelector(`#${id}`); if (el && el.tagName !== 'SELECT') el.value = ''; });
      try { localStorage.removeItem(BUG_KEY); } catch {}
      saveAndRender();
      if (status) status.textContent = 'Cleared.';
    });
  }

  document.querySelectorAll('[data-godot-lab="controller"]').forEach(initControllerLab);
  document.querySelectorAll('[data-godot-lab="feedback"]').forEach(initFeedbackLab);
  document.querySelectorAll('[data-godot-lab="state"]').forEach(initStateLab);
  document.querySelectorAll('[data-godot-lab="release"]').forEach(initReleaseLab);
})();
