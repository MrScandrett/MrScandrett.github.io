(() => {
  'use strict';
  const get = id => document.getElementById(`bb-${id}`);
  const base = get('base');
  const difference = get('difference');
  const level = get('level');
  const noise = get('noise');
  const noiseMix = get('noise-mix');
  const play = get('play');
  const playLabel = get('play-label');
  const stop = get('stop');
  const loopBox = get('loop');
  const status = get('status');
  const progress = get('progress');
  const timeReadout = get('time-readout');
  const animateBtn = get('animate');
  const animateLabel = get('animate-label');
  const muteLeftBtn = get('mute-left');
  const muteRightBtn = get('mute-right');
  const canvas = get('stage');
  const modes = document.querySelectorAll('input[name="bb-mode"]');
  const presetChips = document.querySelectorAll('.bb-chip');
  const jumpButtons = document.querySelectorAll('[data-jump-mode]');
  const checkBtn = get('check-predictions');
  const predictFeedback = get('predict-feedback');

  const duration = Number(progress.max) || 10;
  const fadeIn = 0.05;
  const fadeOut = 0.12;
  const stopFade = 0.05;
  const tau = 2 * Math.PI;
  const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const COLOR = {
    left: '#5eead4',
    leftDim: 'rgba(94, 234, 212, 0.25)',
    right: '#a5b4fc',
    rightDim: 'rgba(165, 180, 252, 0.25)',
    beat: '#fbbf24',
    beatSoft: 'rgba(251, 191, 36, 0.2)',
    grid: 'rgba(148, 163, 184, 0.13)',
    axis: 'rgba(148, 163, 184, 0.28)',
    text: '#e2e8f0',
    muted: '#94a3b8',
    head: 'rgba(148, 163, 184, 0.42)',
    danger: '#f87171',
    panel: 'rgba(15, 23, 42, 0.42)'
  };

  let context;
  let active = null;
  let generation = 0;
  let quietAt = 0;
  let muteLeft = false;
  let muteRight = false;
  let animating = !prefersReducedMotion;
  let carrierPhase = 0;
  let beatPhase = 0; // continuous cycles (0..∞)
  let previewClock = 0;
  let visualSlowFactor = 1;
  let renderLoop = null;
  let surface = null;

  function settings() {
    const mode = document.querySelector('input[name="bb-mode"]:checked').value;
    const left = Number(base.value);
    const beat = mode === 'unison' ? 0 : Number(difference.value);
    return { mode, left, right: left + beat, beat };
  }

  function nearestNote(freq) {
    const midi = Math.round(69 + 12 * Math.log2(freq / 440));
    const name = NOTE_NAMES[((midi % 12) + 12) % 12];
    const octave = Math.floor(midi / 12) - 1;
    return `${name}${octave}`;
  }

  function bandInfo(beat) {
    if (beat === 0) return { label: '0 Hz · no beat', pct: 0 };
    if (beat < 4) return { label: 'Delta (0.5–4 Hz)', pct: (beat / 20) * 100 };
    if (beat === 4) return { label: 'Delta / Theta border', pct: 20 };
    if (beat < 8) return { label: 'Theta (4–8 Hz)', pct: (beat / 20) * 100 };
    if (beat === 8) return { label: 'Theta / Alpha border', pct: 40 };
    if (beat < 12) return { label: 'Alpha (8–12 Hz)', pct: (beat / 20) * 100 };
    if (beat === 12) return { label: 'Alpha / Beta border', pct: 60 };
    return { label: 'Beta (12–20+ Hz)', pct: Math.min(100, (beat / 20) * 100) };
  }

  function syncPresetHighlight() {
    const { mode, left, beat } = settings();
    presetChips.forEach(chip => {
      const m = chip.dataset.presetMode;
      const b = Number(chip.dataset.presetBase);
      const d = Number(chip.dataset.presetDiff);
      chip.classList.toggle('is-active', m === mode && b === left && d === (mode === 'unison' ? 0 : beat));
    });
  }

  function updateUI() {
    const { mode, left, right, beat } = settings();
    const mixed = mode === 'mixed';
    const note = nearestNote(left);

    get('base-value').textContent = `${left} Hz · ${note}`;
    get('difference-value').textContent = `${difference.value} Hz`;
    difference.disabled = mode === 'unison';
    noiseMix.disabled = noise.value === 'off';

    const mixture = beat ? `${left} + ${right} Hz` : `${left} Hz`;
    get('left-label').textContent = muteLeft ? 'Muted' : mixed ? mixture : `${left} Hz`;
    get('right-label').textContent = muteRight ? 'Muted' : mixed ? mixture : `${right} Hz`;
    get('rate').textContent = `${beat} Hz`;
    get('period').textContent = beat ? `T = ${Math.round(1000 / beat)} ms` : 'steady';

    get('beat-label').textContent = mixed ? 'Amplitude envelope' : mode === 'unison' ? 'Phase-locked control' : 'Tone alignment';
    get('mode-badge').textContent = mixed
      ? 'Mixed in the air · speakers or headphones'
      : mode === 'unison'
        ? 'Identical signal · zero-beat baseline'
        : 'Separate air paths · stereo headphones';

    const oneEarMuted = (muteLeft || muteRight) && !(muteLeft && muteRight);
    get('explanation').textContent = muteLeft && muteRight
      ? 'Both ears are muted. Unmute L or R to restore the signal.'
      : mode === 'binaural' && oneEarMuted && beat
        ? 'One ear is muted! With only a single steady tone, there is no second ear to compare — the perceived beat vanishes.'
        : !beat
          ? 'Both ears receive the same steady tone. The two signals stay locked in step, so the predicted beat rate is zero.'
          : mixed
            ? 'The waves physically add before reaching your ears, forming a real rising-and-falling amplitude envelope.'
            : 'Each ear receives a steady wave. Peaks mark when the tones align — your brain may perceive a pulse as their phase drifts.';

    // Live EEG band overlap indicator
    const band = bandInfo(beat);
    const bandRate = get('band-rate');
    const bandName = get('band-name');
    const bandMarker = get('band-marker');
    if (bandRate) bandRate.textContent = `${beat} Hz`;
    if (bandName) bandName.textContent = band.label;
    if (bandMarker) bandMarker.style.left = `${band.pct}%`;

    muteLeftBtn.setAttribute('aria-pressed', String(muteLeft));
    muteRightBtn.setAttribute('aria-pressed', String(muteRight));
    animateBtn.setAttribute('aria-pressed', String(animating));
    animateLabel.textContent = animating ? 'Live' : 'Paused';

    syncPresetHighlight();
    updateAudioRouting();
    if (!animating) draw();
  }

  function updateLevel() {
    get('level-value').textContent = `${level.value}%`;
    if (active && context) {
      active.volume.gain.setTargetAtTime(Number(level.value) / 100, context.currentTime, 0.02);
    }
  }

  function updateNoiseMix() {
    get('noise-mix-value').textContent = `${noiseMix.value}%`;
    if (active?.noiseGain && context) {
      const mix = Number(noiseMix.value) / 100;
      const now = context.currentTime;
      active.toneGain.gain.setTargetAtTime(1 - mix, now, 0.02);
      active.noiseGain.gain.setTargetAtTime(mix, now, 0.02);
    }
  }

  function updateAudioRouting() {
    if (!active || !context) return;
    const { mode, left, right } = settings();
    const now = context.currentTime;
    const tc = 0.03;

    // Smoothly morph frequencies in real time!
    active.oscL.frequency.setTargetAtTime(left, now, tc);
    active.oscR.frequency.setTargetAtTime(right, now, tc);

    // 2x2 routing matrix lets mode switch instantaneously without clicks
    if (mode === 'binaural') {
      active.lToL.gain.setTargetAtTime(1, now, tc);
      active.lToR.gain.setTargetAtTime(0, now, tc);
      active.rToL.gain.setTargetAtTime(0, now, tc);
      active.rToR.gain.setTargetAtTime(1, now, tc);
    } else if (mode === 'mixed') {
      active.lToL.gain.setTargetAtTime(0.5, now, tc);
      active.lToR.gain.setTargetAtTime(0.5, now, tc);
      active.rToL.gain.setTargetAtTime(0.5, now, tc);
      active.rToR.gain.setTargetAtTime(0.5, now, tc);
    } else {
      // unison control: both ears hear the left oscillator in exact phase
      active.lToL.gain.setTargetAtTime(1, now, tc);
      active.lToR.gain.setTargetAtTime(1, now, tc);
      active.rToL.gain.setTargetAtTime(0, now, tc);
      active.rToR.gain.setTargetAtTime(0, now, tc);
    }

    active.earL.gain.setTargetAtTime(muteLeft ? 0 : 1, now, 0.025);
    active.earR.gain.setTargetAtTime(muteRight ? 0 : 1, now, 0.025);
    if (active.noiseL && active.noiseR) {
      active.noiseL.gain.setTargetAtTime(muteLeft ? 0 : 1, now, 0.025);
      active.noiseR.gain.setTargetAtTime(muteRight ? 0 : 1, now, 0.025);
    }
    updateStatusText();
  }

  function updateStatusText() {
    if (!active) return;
    const { mode, left, right, beat } = settings();
    const prefix = loopBox.checked ? 'Looping' : 'Playing';
    const noiseTag = active.noiseType !== 'off' ? ` + ${active.noiseType} noise` : '';
    const muteTag = muteLeft && muteRight ? ' (both ears muted)' : muteLeft ? ' (left ear muted)' : muteRight ? ' (right ear muted)' : '';
    status.textContent = `${prefix} ${mode}: ${left} / ${right} Hz (${beat} Hz beat)${noiseTag}${muteTag}`;
  }

  function makeNoiseBuffer(type, seconds = 10) {
    const sampleRate = context.sampleRate;
    const buffer = context.createBuffer(1, Math.ceil(sampleRate * seconds), sampleRate);
    const samples = buffer.getChannelData(0);
    const random = () => 2 * Math.random() - 1;

    if (type === 'white') {
      for (let i = 0; i < samples.length; i++) samples[i] = random();
      return buffer;
    }

    if (type === 'pink') {
      const rows = Array.from({ length: Math.ceil(Math.log2(sampleRate / 20)) }, random);
      let sum = rows.reduce((total, value) => total + value, 0);
      for (let i = 0; i < samples.length; i++) {
        const row = 31 - Math.clz32((i + 1) & -(i + 1));
        if (row < rows.length) {
          const value = random();
          sum += value - rows[row];
          rows[row] = value;
        }
        samples[i] = sum + random();
      }
    } else {
      const decay = Math.exp(-tau * 20 / sampleRate);
      let value = 0;
      for (let i = 0; i < samples.length; i++) {
        value = decay * value + random();
        samples[i] = value;
      }
    }

    let sum = 0;
    for (const sample of samples) sum += sample;
    const mean = sum / samples.length;
    let peak = 0;
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample - mean));
    if (peak > 0) {
      for (let i = 0; i < samples.length; i++) samples[i] = (samples[i] - mean) / peak;
    }
    return buffer;
  }

  function setIdle(message, completed = false) {
    play.disabled = false;
    play.classList.remove('is-playing');
    playLabel.textContent = loopBox.checked ? 'Play loop' : 'Play 10 s';
    stop.disabled = true;
    progress.value = completed ? duration : 0;
    timeReadout.textContent = completed ? `${duration.toFixed(1)} / ${duration} s` : `0.0 / ${duration} s`;
    status.textContent = message;
  }

  function end(message, completed = false) {
    generation++;
    const run = active;
    active = null;
    if (run) {
      const now = context.currentTime;
      const amp = run.looping
        ? Math.max(0, Math.min(1, (now - run.start) / fadeIn))
        : Math.max(0, Math.min(1, (now - run.start) / fadeIn, (run.finish - now) / fadeOut));
      quietAt = run.looping ? now + stopFade : Math.min(now + stopFade, run.finish);
      const gain = run.envelope.gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(amp, now);
      gain.linearRampToValueAtTime(0, Math.max(now + 0.01, quietAt));
      const stopAt = Math.max(now + 0.02, quietAt + 0.01);
      run.sources.forEach(src => {
        try { src.stop(stopAt); } catch { /* already stopped */ }
      });
      setTimeout(() => run.nodes.forEach(n => { try { n.disconnect(); } catch { /* ignore */ } }), 180);
    }
    setIdle(message, completed);
  }

  function startSample() {
    const { mode, left, right } = settings();
    const looping = loopBox.checked;

    const oscL = context.createOscillator();
    const oscR = context.createOscillator();
    oscL.frequency.value = left;
    oscR.frequency.value = right;

    // 2x2 stereo routing matrix for glitch-free live mode switching
    const lToL = context.createGain();
    const lToR = context.createGain();
    const rToL = context.createGain();
    const rToR = context.createGain();
    const earL = context.createGain();
    const earR = context.createGain();
    const merger = context.createChannelMerger(2);
    const toneGain = context.createGain();
    const volume = context.createGain();
    const envelope = context.createGain();

    oscL.connect(lToL).connect(earL);
    oscL.connect(lToR).connect(earR);
    oscR.connect(rToL).connect(earL);
    oscR.connect(rToR).connect(earR);
    earL.connect(merger, 0, 0);
    earR.connect(merger, 0, 1);
    merger.connect(toneGain).connect(volume).connect(envelope).connect(context.destination);

    // Optional mono noise bed routed identically to both ears
    const mix = noise.value === 'off' ? 0 : Number(noiseMix.value) / 100;
    toneGain.gain.value = 1 - mix;
    volume.gain.value = Number(level.value) / 100;

    const sources = [oscL, oscR];
    const nodes = [oscL, oscR, lToL, lToR, rToL, rToR, earL, earR, merger, toneGain, volume, envelope];
    let noiseGain = null;
    let noiseL = null;
    let noiseR = null;
    if (noise.value !== 'off') {
      const nSrc = context.createBufferSource();
      nSrc.buffer = makeNoiseBuffer(noise.value, duration);
      nSrc.loop = true;
      noiseGain = context.createGain();
      noiseGain.gain.value = mix;
      // Route noise through ear mute buses so L/R isolation stays honest
      noiseL = context.createGain();
      noiseR = context.createGain();
      noiseL.gain.value = muteLeft ? 0 : 1;
      noiseR.gain.value = muteRight ? 0 : 1;
      const noiseMerger = context.createChannelMerger(2);
      nSrc.connect(noiseGain);
      noiseGain.connect(noiseL).connect(noiseMerger, 0, 0);
      noiseGain.connect(noiseR).connect(noiseMerger, 0, 1);
      noiseMerger.connect(volume);
      sources.push(nSrc);
      nodes.push(nSrc, noiseGain, noiseL, noiseR, noiseMerger);
    }

    const start = Math.max(context.currentTime + 0.02, quietAt);
    const finish = start + duration;

    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(1, start + fadeIn);
    if (!looping) {
      envelope.gain.setValueAtTime(1, finish - fadeOut);
      envelope.gain.linearRampToValueAtTime(0, finish);
    }

    const run = {
      start,
      finish,
      looping,
      oscL,
      oscR,
      lToL,
      lToR,
      rToL,
      rToR,
      earL,
      earR,
      toneGain,
      noiseGain,
      noiseL,
      noiseR,
      noiseType: noise.value,
      volume,
      envelope,
      sources,
      nodes
    };
    active = run;

    // Apply current mode + mutes immediately at t=start
    if (mode === 'binaural') {
      lToL.gain.value = 1; lToR.gain.value = 0; rToL.gain.value = 0; rToR.gain.value = 1;
    } else if (mode === 'mixed') {
      lToL.gain.value = 0.5; lToR.gain.value = 0.5; rToL.gain.value = 0.5; rToR.gain.value = 0.5;
    } else {
      lToL.gain.value = 1; lToR.gain.value = 1; rToL.gain.value = 0; rToR.gain.value = 0;
    }
    earL.gain.value = muteLeft ? 0 : 1;
    earR.gain.value = muteRight ? 0 : 1;

    oscL.onended = () => {
      if (active !== run) return;
      nodes.forEach(n => { try { n.disconnect(); } catch { /* ignore */ } });
      active = null;
      setIdle('Sample complete', true);
    };

    sources.forEach(src => {
      src.start(start);
      if (!looping) src.stop(finish);
    });

    play.classList.add('is-playing');
    playLabel.textContent = looping ? 'Looping…' : 'Playing…';
    updateStatusText();
  }

  function swapNoiseWhilePlaying() {
    if (!active || !context) return;
    end('Switching noise…');
    // Restart seamlessly with the new noise color
    const token = ++generation;
    play.disabled = true;
    stop.disabled = false;
    context.resume().then(() => {
      if (token === generation) startSample();
    }).catch(() => end('Audio could not restart.'));
  }

  /* ── Canvas2D Instrument Rendering ────────────────────────────── */
  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawPanelFrame(ctx, x, y, w, h, title, rightText) {
    roundRectPath(ctx, x, y, w, h, 8);
    ctx.fillStyle = COLOR.panel;
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '600 10.5px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOR.muted;
    ctx.fillText(title, x + 9, y + 6);
    if (rightText) {
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.fillText(rightText, x + w - 9, y + 6);
    }
  }

  function drawScopePanel(ctx, x, y, w, h, state) {
    const { mode, left, right, beat } = state;
    const mixed = mode === 'mixed';
    const windowSec = 0.025;
    const rightLabel = mixed ? '25 ms · air mixture' : '25 ms · live drift';
    drawPanelFrame(ctx, x, y, w, h, mixed ? 'MERGED AIR WAVEFORM' : 'EAR OSCILLOSCOPE', rightLabel);

    const padX = 10;
    const plotX = x + padX;
    const plotY = y + 26;
    const plotW = w - padX * 2;
    const plotH = h - 34;

    // Grid
    ctx.strokeStyle = COLOR.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 4; i++) {
      const gx = plotX + (plotW * i) / 4;
      ctx.moveTo(gx, plotY);
      ctx.lineTo(gx, plotY + plotH);
    }
    ctx.stroke();

    // Normalized frequency visual scale so 220 vs 224 clearly differs in wave spacing
    const visualLeftCycles = (left / 220) * 5.5;
    const phaseDiffRad = tau * beatPhase;

    if (mixed) {
      // Single summed wave in glowing amber + subtle ghost carrier traces
      const midY = plotY + plotH / 2;
      const amp = plotH * 0.36;
      const envNow = Math.abs(Math.cos(phaseDiffRad / 2));

      ctx.strokeStyle = COLOR.axis;
      ctx.beginPath();
      ctx.moveTo(plotX, midY);
      ctx.lineTo(plotX + plotW, midY);
      ctx.stroke();

      // Ghost envelope bounds showing current instantaneous loudness
      const loudY = amp * Math.max(0.14, envNow);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.beginPath();
      ctx.moveTo(plotX, midY - loudY);
      ctx.lineTo(plotX + plotW, midY - loudY);
      ctx.moveTo(plotX, midY + loudY);
      ctx.lineTo(plotX + plotW, midY + loudY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Actual summed waveform modulated at live phase difference
      ctx.save();
      ctx.shadowColor = COLOR.beat;
      ctx.shadowBlur = 9;
      ctx.strokeStyle = (muteLeft && muteRight) ? COLOR.muted : COLOR.beat;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      for (let i = 0; i <= plotW; i += 2) {
        const u = i / plotW;
        const pL = tau * (visualLeftCycles * u) - carrierPhase;
        const pR = tau * (((right / 220) * 5.5) * u) - carrierPhase - phaseDiffRad;
        const val = (muteLeft && muteRight) ? 0 : (Math.sin(pL) + Math.sin(pR)) / 2;
        const py = midY - val * amp;
        if (i === 0) ctx.moveTo(plotX + i, py);
        else ctx.lineTo(plotX + i, py);
      }
      ctx.stroke();
      ctx.restore();

      ctx.font = '600 10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = COLOR.beat;
      ctx.fillText(`Now: ${Math.round(envNow * 100)}% amplitude`, plotX + 2, plotY + plotH);
      return;
    }

    // Dual-trace view for Binaural & Same-tone Control
    const rowH = (plotH - 8) / 2;
    const rows = [
      { label: 'L', freq: left, color: COLOR.left, muted: muteLeft, midY: plotY + 6 + rowH / 2, phaseOffset: 0 },
      { label: 'R', freq: right, color: COLOR.right, muted: muteRight, midY: plotY + rowH + 14 + (rowH - 6) / 2, phaseOffset: phaseDiffRad }
    ];
    const amp = rowH * 0.34;

    // Draw subtle vertical phase-lock guides connecting crests in unison mode
    if (mode === 'unison' && !muteLeft && !muteRight) {
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.25)';
      ctx.setLineDash([2, 3]);
      ctx.lineWidth = 1;
      for (let i = 0; i <= plotW; i += 24) {
        const u = i / plotW;
        const s = Math.sin(tau * visualLeftCycles * u - carrierPhase);
        if (s > 0.85) {
          ctx.beginPath();
          ctx.moveTo(plotX + i, rows[0].midY - amp * s);
          ctx.lineTo(plotX + i, rows[1].midY - amp * s);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    }

    rows.forEach((row, idx) => {
      // Center axis
      ctx.strokeStyle = COLOR.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotX, row.midY);
      ctx.lineTo(plotX + plotW, row.midY);
      ctx.stroke();

      // Label tag
      ctx.font = '700 9.5px system-ui, sans-serif';
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = row.muted ? COLOR.danger : row.color;
      const tagY = idx === 0 ? plotY : plotY + rowH + 5;
      ctx.fillText(row.muted ? `${row.label} MUTED` : `${row.label} ${row.freq} Hz`, plotX + 2, tagY);

      // Wave trace
      ctx.save();
      if (!row.muted) {
        ctx.shadowColor = row.color;
        ctx.shadowBlur = 8;
        ctx.strokeStyle = mode === 'unison' ? COLOR.left : row.color;
        ctx.lineWidth = 2;
      } else {
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = COLOR.danger;
        ctx.lineWidth = 1.4;
      }

      const cycles = (row.freq / 220) * 5.5;
      ctx.beginPath();
      for (let i = 0; i <= plotW; i += 2) {
        const u = i / plotW;
        const val = row.muted ? 0 : Math.sin(tau * cycles * u - carrierPhase - row.phaseOffset);
        const py = row.midY - val * amp;
        if (i === 0) ctx.moveTo(plotX + i, py);
        else ctx.lineTo(plotX + i, py);
      }
      ctx.stroke();
      ctx.restore();

      // Subtle alignment glow dot at center of trace when Binaural waves align
      if (idx === 1 && mode === 'binaural' && beat > 0 && !muteLeft && !muteRight) {
        const align = (Math.cos(phaseDiffRad) + 1) / 2;
        if (align > 0.7) {
          ctx.fillStyle = `rgba(251, 191, 36, ${(align - 0.7) * 2.5})`;
          ctx.font = '700 9.5px system-ui, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('IN STEP', plotX + plotW - 2, plotY + 6);
        }
      }
    });
  }

  function drawHeadPanel(ctx, x, y, w, h, state) {
    const { mode, beat } = state;
    const mixed = mode === 'mixed';
    const oneEarMuted = (muteLeft || muteRight) && !(muteLeft && muteRight);
    const beatStrength = (beat === 0 || muteLeft || muteRight)
      ? 0
      : (Math.cos(tau * beatPhase) + 1) / 2; // 0..1

    const speedNote = beat > 5 ? 'slow-mo eye view' : 'live phase';
    drawPanelFrame(ctx, x, y, w, h, mixed ? 'AIR INTERFERENCE' : 'TWO-EAR PHASE', beat ? speedNote : 'locked 0°');

    const dialR = Math.max(18, Math.min(25, h * 0.16));
    const headR = Math.max(22, Math.min(34, Math.min(w * 0.16, h * 0.25)));
    const cx = x + w * 0.44;
    const cy = y + h * 0.52;

    // Incoming wave beams left & right
    const beamLen = Math.max(26, cx - headR - x - 16);
    const earLX = cx - headR - 3;
    const earRX = cx + headR + 3;

    function drawBeam(startX, dir, color, muted, phaseOffset, ampScale = 1) {
      const len = beamLen;
      ctx.save();
      ctx.strokeStyle = muted ? 'rgba(248, 113, 113, 0.35)' : color;
      ctx.lineWidth = muted ? 1.2 : 1.9;
      if (muted) ctx.setLineDash([3, 3]);
      else { ctx.shadowColor = color; ctx.shadowBlur = 7; }
      ctx.beginPath();
      for (let i = 0; i <= len; i += 2) {
        const u = i / len;
        const px = startX + dir * i;
        const val = muted ? 0 : Math.sin(u * tau * 2.4 - carrierPhase - phaseOffset);
        const py = cy + val * (9 * ampScale);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    const leftColor = mixed ? COLOR.beat : COLOR.left;
    const rightColor = mixed ? COLOR.beat : mode === 'unison' ? COLOR.left : COLOR.right;
    const airEnv = mixed ? (0.3 + 0.7 * beatStrength) : 1;

    drawBeam(earLX - 6, -1, leftColor, muteLeft, 0, airEnv);
    drawBeam(earRX + 6, 1, rightColor, muteRight, mode === 'binaural' ? tau * beatPhase : 0, airEnv);

    // Subtle separation cue in binaural mode ("no mixing in air")
    if (mode === 'binaural') {
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, y + 24);
      ctx.lineTo(cx, cy - headR - 11);
      ctx.stroke();
      ctx.restore();
    }

    // Neural pathways converging at brainstem (superior olivary complex)
    const hubY = cy + 2;
    if (!muteLeft) {
      ctx.strokeStyle = mixed ? 'rgba(251, 191, 36, 0.45)' : 'rgba(94, 234, 212, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - headR + 3, cy);
      ctx.quadraticCurveTo(cx - headR * 0.4, hubY - 4, cx, hubY);
      ctx.stroke();
    }
    if (!muteRight) {
      ctx.strokeStyle = mixed ? 'rgba(251, 191, 36, 0.45)' : mode === 'unison' ? 'rgba(94, 234, 212, 0.55)' : 'rgba(165, 180, 252, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + headR - 3, cy);
      ctx.quadraticCurveTo(cx + headR * 0.4, hubY - 4, cx, hubY);
      ctx.stroke();
    }

    // Head outline + nose pointer (top-down view)
    ctx.strokeStyle = COLOR.head;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, headR, 0, tau);
    ctx.fill();
    ctx.stroke();
    // Nose pointing up
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - headR + 1);
    ctx.lineTo(cx, cy - headR - 8);
    ctx.lineTo(cx + 5, cy - headR + 1);
    ctx.stroke();

    // Ears
    ctx.fillStyle = muteLeft ? COLOR.danger : leftColor;
    ctx.beginPath();
    ctx.ellipse(earLX, cy, 4.2, 8.5, 0, 0, tau);
    ctx.fill();
    ctx.fillStyle = muteRight ? COLOR.danger : rightColor;
    ctx.beginPath();
    ctx.ellipse(earRX, cy, 4.2, 8.5, 0, 0, tau);
    ctx.fill();

    // Center brainstem perceived-beat ripple!
    if (beat > 0 && !muteLeft && !muteRight) {
      const rippleR = 6 + (1 - beatStrength) * (headR * 0.68);
      ctx.save();
      ctx.strokeStyle = `rgba(251, 191, 36, ${beatStrength * 0.72})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, hubY, rippleR, 0, tau);
      ctx.stroke();

      const grad = ctx.createRadialGradient(cx, hubY, 1, cx, hubY, 14 + beatStrength * 10);
      grad.addColorStop(0, `rgba(251, 191, 36, ${0.28 + beatStrength * 0.68})`);
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, hubY, 14 + beatStrength * 10, 0, tau);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.beginPath();
      ctx.arc(cx, hubY, 4.5, 0, tau);
      ctx.fill();
    }

    // Bottom caption inside head panel
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = (oneEarMuted && beat && mode === 'binaural') ? COLOR.danger : COLOR.muted;
    const caption = (muteLeft && muteRight)
      ? 'Both ears muted'
      : (oneEarMuted && beat && mode === 'binaural')
        ? '1 ear = no binaural beat'
        : mixed
          ? 'Both tones mix in the air'
          : mode === 'unison'
            ? 'Locked in step · no beat'
            : 'Perceived pulse forms here';
    ctx.fillText(caption, cx, y + h - 6);

    // Compact Phase Vector Clock on the right side
    const dx = x + w - dialR - 14;
    const dy = y + h * 0.54;
    if (dx - dialR > earRX + 10) {
      const phi = (mode === 'unison' || beat === 0) ? 0 : (beatPhase % 1) * tau;
      const deg = Math.round(((phi * 180) / Math.PI) % 360);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(dx, dy, dialR, 0, tau);
      ctx.stroke();

      // Reference 0° tick at top
      ctx.fillStyle = COLOR.left;
      ctx.beginPath();
      ctx.arc(dx, dy - dialR, 3, 0, tau);
      ctx.fill();

      // Rotating vector hand
      const hx = dx + Math.sin(phi) * (dialR - 3);
      const hy = dy - Math.cos(phi) * (dialR - 3);
      ctx.save();
      ctx.strokeStyle = beat === 0 ? COLOR.left : COLOR.beat;
      ctx.shadowColor = beat === 0 ? COLOR.left : COLOR.beat;
      ctx.shadowBlur = 7;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.fillStyle = beat === 0 ? COLOR.left : COLOR.beat;
      ctx.beginPath();
      ctx.arc(hx, hy, 3.2, 0, tau);
      ctx.fill();
      ctx.restore();

      ctx.font = '700 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = COLOR.text;
      ctx.fillText(`Δφ ${deg}°`, dx, dy + dialR + 4);
    }
  }

  function drawBeatPanel(ctx, x, y, w, h, state) {
    const { mode, beat } = state;
    const mixed = mode === 'mixed';
    const hasNoise = noise.value !== 'off';
    const label = mixed ? '1-SECOND ACOUSTIC BEAT PACKET' : mode === 'unison' ? '1-SECOND CONTROL BASELINE' : '1-SECOND TONE ALIGNMENT';
    drawPanelFrame(ctx, x, y, w, h, label, beat ? `${beat} cycle${beat === 1 ? '' : 's'} / sec` : '0 Hz (flat)');

    const padL = 12;
    const noiseInsetW = hasNoise && w > 380 ? 112 : 0;
    const padR = 12 + (noiseInsetW ? noiseInsetW + 10 : 0);
    const plotX = x + padL;
    const plotY = y + 23;
    const plotW = w - padL - padR;
    const plotH = h - 38;
    const midY = plotY + plotH / 2;
    const amp = plotH * 0.4;

    // Grid
    ctx.strokeStyle = COLOR.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i <= 4; i++) {
      const gx = plotX + (plotW * i) / 4;
      ctx.moveTo(gx, plotY);
      ctx.lineTo(gx, plotY + plotH);
    }
    ctx.stroke();

    ctx.strokeStyle = COLOR.axis;
    ctx.beginPath();
    ctx.moveTo(plotX, midY);
    ctx.lineTo(plotX + plotW, midY);
    ctx.stroke();

    if (mixed && beat > 0) {
      // Authentic pinched acoustic beat packet! Filled envelope + carrier oscillation
      ctx.beginPath();
      for (let i = 0; i <= plotW; i += 2) {
        const t = i / plotW;
        const env = Math.abs(Math.cos(Math.PI * beat * t));
        const py = midY - env * amp;
        if (i === 0) ctx.moveTo(plotX + i, py);
        else ctx.lineTo(plotX + i, py);
      }
      for (let i = plotW; i >= 0; i -= 2) {
        const t = i / plotW;
        const env = Math.abs(Math.cos(Math.PI * beat * t));
        ctx.lineTo(plotX + i, midY + env * amp);
      }
      ctx.closePath();
      const fillGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
      fillGrad.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
      fillGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.08)');
      fillGrad.addColorStop(1, 'rgba(251, 191, 36, 0.28)');
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Inner carrier trace (scaled visibly so students see the rapid wave inside the beat!)
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.52)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= plotW; i++) {
        const t = i / plotW;
        const env = Math.abs(Math.cos(Math.PI * beat * t));
        const carrier = Math.sin(tau * 68 * t);
        const py = midY - env * carrier * amp;
        if (i === 0) ctx.moveTo(plotX + i, py);
        else ctx.lineTo(plotX + i, py);
      }
      ctx.stroke();

      // Outer glowing envelope curves
      ctx.save();
      ctx.shadowColor = COLOR.beat;
      ctx.shadowBlur = 7;
      ctx.strokeStyle = COLOR.beat;
      ctx.lineWidth = 2;
      for (const sign of [-1, 1]) {
        ctx.beginPath();
        for (let i = 0; i <= plotW; i += 2) {
          const t = i / plotW;
          const env = Math.abs(Math.cos(Math.PI * beat * t));
          const py = midY + sign * env * amp;
          if (i === 0) ctx.moveTo(plotX + i, py);
          else ctx.lineTo(plotX + i, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Binaural alignment cosine OR steady unison line
      const accent = beat === 0 ? COLOR.left : COLOR.beat;
      ctx.beginPath();
      for (let i = 0; i <= plotW; i += 2) {
        const t = i / plotW;
        const val = beat === 0 ? 0.65 : Math.cos(tau * beat * t);
        const py = midY - val * amp;
        if (i === 0) ctx.moveTo(plotX + i, py);
        else ctx.lineTo(plotX + i, py);
      }
      ctx.lineTo(plotX + plotW, midY);
      ctx.lineTo(plotX, midY);
      ctx.closePath();
      ctx.fillStyle = beat === 0 ? 'rgba(94, 234, 212, 0.14)' : 'rgba(251, 191, 36, 0.16)';
      ctx.fill();

      ctx.save();
      ctx.shadowColor = accent;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      for (let i = 0; i <= plotW; i += 2) {
        const t = i / plotW;
        const val = beat === 0 ? 0.65 : Math.cos(tau * beat * t);
        const py = midY - val * amp;
        if (i === 0) ctx.moveTo(plotX + i, py);
        else ctx.lineTo(plotX + i, py);
      }
      ctx.stroke();
      ctx.restore();

      // Peak markers at every in-step alignment crest
      if (beat > 0 && beat <= 12) {
        ctx.fillStyle = '#fef3c7';
        for (let k = 0; k <= beat; k++) {
          const px = plotX + (k / beat) * plotW;
          ctx.beginPath();
          ctx.arc(px, midY - amp, 2.8, 0, tau);
          ctx.fill();
        }
      }
    }

    // Sweeping live playhead cursor
    const cursorT = active && context
      ? Math.max(0, (context.currentTime - active.start) % 1)
      : previewClock % 1;
    const cx = plotX + cursorT * plotW;
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, plotY - 2);
    ctx.lineTo(cx, plotY + plotH + 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, plotY - 2, 3, 0, tau);
    ctx.fill();
    ctx.restore();

    // Time axis labels
    ctx.font = '600 9.5px system-ui, sans-serif';
    ctx.fillStyle = COLOR.muted;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('0 s', plotX, plotY + plotH + 3);
    ctx.textAlign = 'center';
    ctx.fillText('0.5 s', plotX + plotW / 2, plotY + plotH + 3);
    ctx.textAlign = 'right';
    ctx.fillText('1.0 s', plotX + plotW, plotY + plotH + 3);

    // Mini noise color spectrum inset when noise is enabled
    if (noiseInsetW) {
      const nx = x + w - noiseInsetW - 9;
      const ny = plotY;
      const nh = plotH + 10;
      roundRectPath(ctx, nx, ny, noiseInsetW, nh, 6);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      ctx.stroke();

      const mixFrac = Number(noiseMix.value) / 100;
      const slope = noise.value === 'white' ? 0 : noise.value === 'pink' ? 0.45 : 0.82;
      const nColor = noise.value === 'white' ? '#e2e8f0' : noise.value === 'pink' ? '#f9a8d4' : '#d6a479';
      ctx.font = '700 9px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = nColor;
      ctx.fillText(`${noise.value.toUpperCase()} NOISE`, nx + 7, ny + 5);

      const gx = nx + 7;
      const gw = noiseInsetW - 14;
      const gy = ny + nh - 10;
      const gh = nh - 28;
      ctx.beginPath();
      for (let i = 0; i <= gw; i += 3) {
        const u = i / gw;
        const baseLevel = (1 - slope * u) * (0.35 + 0.65 * mixFrac);
        const jitter = animating ? Math.sin(u * 40 + carrierPhase * 1.3) * 0.08 : 0;
        const py = gy - Math.max(0.05, Math.min(1, baseLevel + jitter)) * gh;
        if (i === 0) ctx.moveTo(gx + i, py);
        else ctx.lineTo(gx + i, py);
      }
      ctx.strokeStyle = nColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.font = '600 8.5px system-ui, sans-serif';
      ctx.fillStyle = COLOR.muted;
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${noiseMix.value}% mix`, gx, ny + nh - 2);
    }
  }

  function draw() {
    if (!surface) return;
    const { ctx, width: w, height: h } = surface;
    ctx.clearRect(0, 0, w, h);

    const state = settings();
    const gap = 8;
    const pad = 8;

    if (w >= 520) {
      const topH = Math.round((h - pad * 2 - gap) * 0.58);
      const botH = h - pad * 2 - gap - topH;
      const leftW = Math.round((w - pad * 2 - gap) * 0.56);
      const rightW = w - pad * 2 - gap - leftW;

      drawScopePanel(ctx, pad, pad, leftW, topH, state);
      drawHeadPanel(ctx, pad + leftW + gap, pad, rightW, topH, state);
      drawBeatPanel(ctx, pad, pad + topH + gap, w - pad * 2, botH, state);
    } else {
      // Narrow phone vertical stack
      const innerW = w - pad * 2;
      const row1 = Math.round((h - pad * 2 - gap * 2) * 0.34);
      const row2 = Math.round((h - pad * 2 - gap * 2) * 0.34);
      const row3 = h - pad * 2 - gap * 2 - row1 - row2;
      drawScopePanel(ctx, pad, pad, innerW, row1, state);
      drawHeadPanel(ctx, pad, pad + row1 + gap, innerW, row2, state);
      drawBeatPanel(ctx, pad, pad + row1 + row2 + gap * 2, innerW, row3, state);
    }
  }

  function tick(dt) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    const { beat } = settings();

    if (active && context) {
      const elapsed = Math.max(0, context.currentTime - active.start);
      const shown = active.looping ? (elapsed % duration) : Math.min(duration, elapsed);
      progress.value = shown;
      timeReadout.textContent = active.looping ? `${shown.toFixed(1)} s (loop)` : `${shown.toFixed(1)} / ${duration} s`;
    }

    if (animating) {
      carrierPhase += safeDt * 11;
      // Keep visual beat tracking faithful at <=5 Hz, gently slowed above 5 Hz to avoid strobing
      visualSlowFactor = beat > 5 ? 5 / beat : 1;
      beatPhase += safeDt * beat * visualSlowFactor;
      previewClock += safeDt;
    }

    draw();
  }

  /* ── Wire Controls ────────────────────────────────────────────── */
  function loadPreset(mode, baseHz, diffHz, scrollUp = false) {
    const radio = document.querySelector(`input[name="bb-mode"][value="${mode}"]`);
    if (radio) radio.checked = true;
    base.value = String(baseHz);
    difference.value = String(diffHz);
    updateUI();
    if (scrollUp) {
      const lab = document.querySelector('.binaural-lab');
      lab?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  presetChips.forEach(chip => {
    chip.addEventListener('click', () => {
      loadPreset(chip.dataset.presetMode, chip.dataset.presetBase, chip.dataset.presetDiff);
    });
  });

  jumpButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      loadPreset(btn.dataset.jumpMode, btn.dataset.jumpBase, btn.dataset.jumpDiff, true);
    });
  });

  play.addEventListener('click', async () => {
    const token = ++generation;
    play.disabled = true;
    stop.disabled = false;
    progress.value = 0;
    status.textContent = 'Starting audio…';
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      context ||= new Audio();
      await context.resume();
      if (token === generation) startSample();
    } catch {
      if (token === generation) end('Audio could not start. The live scope diagrams are still available.');
    }
  });

  stop.addEventListener('click', () => end('Sample stopped'));

  loopBox.addEventListener('change', () => {
    if (!active) {
      playLabel.textContent = loopBox.checked ? 'Play loop' : 'Play 10 s';
    } else {
      status.textContent = 'Loop preference will apply next time you press Play.';
    }
  });

  for (const control of [base, difference, ...modes]) {
    control.addEventListener('input', () => {
      if (!active) progress.value = 0;
      updateUI();
    });
  }

  noise.addEventListener('change', () => {
    updateUI();
    if (active) swapNoiseWhilePlaying();
  });

  level.addEventListener('input', updateLevel);
  noiseMix.addEventListener('input', updateNoiseMix);

  muteLeftBtn.addEventListener('click', () => {
    muteLeft = !muteLeft;
    updateUI();
  });
  muteRightBtn.addEventListener('click', () => {
    muteRight = !muteRight;
    updateUI();
  });

  animateBtn.addEventListener('click', () => {
    animating = !animating;
    updateUI();
  });

  /* ── Interactive Prediction Checker ───────────────────────────── */
  if (checkBtn) {
    checkBtn.addEventListener('click', () => {
      const rows = document.querySelectorAll('.bb-predict-table tbody tr');
      let correct = 0;
      let total = 0;
      rows.forEach(row => {
        const inputs = row.querySelectorAll('input[type="number"]');
        const expected = [Number(row.dataset.ansRight), Number(row.dataset.ansBeat)];
        inputs.forEach((input, idx) => {
          total++;
          const val = input.value.trim();
          const ok = val !== '' && Number(val) === expected[idx];
          input.classList.toggle('is-correct', ok);
          input.classList.toggle('is-wrong', !ok);
          if (ok) correct++;
        });
      });
      predictFeedback.textContent = correct === total
        ? `Perfect! ${correct}/${total} correct — try loading each row above to compare the beat speeds.`
        : `${correct}/${total} right so far. Remember: f_right = f_left + difference, and Beat rate = |f_right − f_left|.`;
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active) end('Sample stopped when you left the page');
  });
  window.addEventListener('pagehide', () => {
    if (active) end('Sample stopped');
  });

  /* ── Init Canvas & Loop with SimKit ───────────────────────────── */
  if (window.SimKit) {
    surface = SimKit.canvas2d(canvas, { onResize: () => draw() });
    updateUI();
    updateLevel();
    updateNoiseMix();
    renderLoop = SimKit.loop(tick, { el: canvas, maxDt: 0.05 });
  } else {
    // Graceful standalone fallback if SimKit is unavailable
    const ctx = canvas.getContext('2d');
    const resize = () => {
      const box = canvas.parentElement;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, box.clientWidth);
      const h = Math.max(1, box.clientHeight);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      surface = { ctx, width: w, height: h };
      draw();
    };
    window.addEventListener('resize', resize);
    resize();
    updateUI();
    updateLevel();
    updateNoiseMix();
    let last = performance.now();
    const step = now => {
      tick((now - last) / 1000);
      last = now;
      renderLoop = requestAnimationFrame(step);
    };
    renderLoop = requestAnimationFrame(step);
  }
})();
