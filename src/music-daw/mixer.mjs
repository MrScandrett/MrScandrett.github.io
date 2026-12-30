function mixerTools(getProject, ChannelEQ, ProjectModel, PluginHost, diagnostics) {
  function createMixer(c, dest) {
    const master = c.createGain();
    master.gain.value = getProject().masterVolume;
    const monitor = c.createGain(), monitorNormal = c.createGain();
    monitorNormal.gain.value = (getProject().patchConnections || []).some(e => e.to === 'monitor') ? 0 : 1;
    master.connect(monitorNormal); monitorNormal.connect(monitor);
    const glue = c.createDynamicsCompressor();
    glue.threshold.value = -8; glue.knee.value = 8; glue.ratio.value = 4;
    glue.attack.value = 0.004; glue.release.value = 0.2;
    // Low-latency mode swaps the glue compressor (6 ms of fixed look-ahead) for a soft clipper
    // with no delay, so a keyboard feels tighter. Peaks are still caught, just more bluntly.
    const clip = c.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i / (curve.length - 1)) * 2 - 1) * 1.4) / Math.tanh(1.4);
    clip.curve = curve;
    let low = null;
    function setLowLatency(on) {
      on = !!on;
      if (on === low) return;
      low = on;
      monitor.disconnect(); glue.disconnect(); clip.disconnect();
      if (on) { monitor.connect(clip); clip.connect(dest); }
      else { monitor.connect(glue); glue.connect(dest); }
    }
    setLowLatency(false);
    // Return buses: input → one effect (fully wet) → return fader → master.
    const returns = [0, 1].map(() => ({ input: c.createGain(), out: c.createGain(), fx: null, type: null, normal: c.createGain() }));
    returns.forEach((r,i) => { r.normal.gain.value = (getProject().patchConnections || []).some(e => e.from === 'return'+i) ? 0 : 1; r.out.connect(r.normal); r.normal.connect(master); });
    // A return's effect is only built once some track sends to it (a reverb costs CPU even when silent).
    function syncReturns(list, tracks) {
      list.forEach((ret, i) => {
        const r = returns[i], def = window.AudioEffects.registry[ret.type];
        const used = (tracks || []).some((t) => (t.sends?.[i] || 0) > 0) || (getProject().patchConnections || []).some(e => e.to === 'aux'+i);
        const sig = used ? ret.type + JSON.stringify(ret.params || {}) : null;
        if (!used && r.fx) { r.input.disconnect(); r.fx.dispose(); r.fx = null; r.type = null; }
        if (def && sig && sig !== r.type) {
          r.input.disconnect(); r.fx?.dispose();
          r.fx = def.create(c, { ...window.AudioEffects.parameters(ret.type, ret.params), wet: 1 });
          r.input.connect(r.fx.input); r.fx.output.connect(r.out); r.type = sig;
        }
        r.out.gain.value = ret.volume;
      });
    }
    const strips = new Map();
    function strip(track) {
      let s = strips.get(track.id);
      if (!s) {
        const gain = c.createGain(), pan = c.createStereoPanner();
        // Preamp → low-cut → hardware-inspired EQ → inserts → fader / pan.
        const input = c.createGain(), phase = c.createGain(), hpf = c.createBiquadFilter();
        const inserts = c.createGain(), preMeter = c.createAnalyser();
        hpf.type = 'highpass'; hpf.Q.value = 0.707;
        input.connect(phase); phase.connect(hpf);
        const eq = ChannelEQ.create(c, hpf);
        const insertNormal = c.createGain();
        insertNormal.gain.value = (getProject().patchConnections || []).some(e => e.to === track.id+'@return') ? 0 : 1;
        eq.output.connect(insertNormal); insertNormal.connect(inserts);
        const muteGain = c.createGain();
        gain.connect(muteGain); muteGain.connect(pan);
        const direct = c.createGain();
        direct.gain.value = track.patchMain === false ? 0 : 1;
        pan.connect(direct); direct.connect(master);
        // Post-fader, post-pan sends to the two return buses.
        const sends = returns.map(r => { const g = c.createGain(); g.gain.value = 0; pan.connect(g); g.connect(r.input); return g; });
        s = { insertNormal, direct, input, gain, muteGain, pan, phase, hpf, eq, inserts, preMeter, sends, effects: [], signature: null, meter: null };
        if (!(c instanceof OfflineAudioContext)) {
          preMeter.fftSize = 512; eq.output.connect(preMeter);
          s.meter = c.createAnalyser();
          s.meter.fftSize = 512;
          pan.connect(s.meter);
          const splitter=c.createChannelSplitter(2);
          pan.connect(splitter);
          s.stereo=[0,1].map(ch=>{
            const meter=c.createAnalyser();
            meter.fftSize=2048;
            splitter.connect(meter,ch);
            return meter;
          });
        }
        strips.set(track.id, s);
        applyStrip(s, track, c.currentTime, true);
      }
      // Keep the delay line and oscillator alive when stomping or turning knobs.
      const inserts = track.effects || [];
      const keepsPlaying = e => ['browser-pedalboard', 'browser-live-choir', 'browser-kaleido', 'browser-tube-pre'].includes(e.type);
      const signature = JSON.stringify(inserts.map(e => keepsPlaying(e) ? {...e, params: null} : e));
      const boardSettings = JSON.stringify(inserts.map(e => keepsPlaying(e) ? e.params : null));
      if (signature !== s.signature) {
        s.inserts.disconnect(); s.effects.forEach(e => e.dispose());
        const chain = PluginHost.createChain(c, s.inserts, track.effects, window.AudioEffects.registry, window.AudioEffects.parameters, {isPatched:index => (getProject().patchConnections || []).some(e => e.to === track.id+'@fx'+index+'-in')});
        s.effects = chain.instances; s.effectPorts = chain.ports;
        chain.output.connect(s.gain); s.signature = signature;
        chain.missing.forEach(type => diagnostics?.record('plugin-missing', 'warning', { type, trackId: track.id }));
        chain.failed.forEach(failure => diagnostics?.record('plugin-failed', 'warning', { ...failure, trackId: track.id }));
      } else if (s.boardSettings !== boardSettings) {
        for (const fx of s.effects) {
          const e = inserts[fx.insertIndex];
          if (keepsPlaying(e)) fx.update(window.AudioEffects.parameters(e.type,e.params));
        }
      }
      s.boardSettings = boardSettings;
      s.direct.gain.setTargetAtTime(track.patchMain === false ? 0 : 1, c.currentTime, 0.015);
      return s;
    }
    const patchRack = window.MusicPatchRouting?.create(c, { master, monitor, monitorNormal, returns, strip,
      registry:window.AudioEffects.registry, parameters:window.AudioEffects.parameters,
      report:message => diagnostics?.record('patch-routing','warning',{message}) });
    return { master, strip, strips, setLowLatency, returns, syncReturns, patchRack };
  }

  // Push a channel's strip settings (trim, ø, low-cut, EQ) onto its audio nodes.
  // `instant` skips smoothing — used for offline renders and a strip's first build.
  function applyStrip(s, t, now, instant) {
    const v = ProjectModel.normalizeStrip(t.strip), set = (param, value) => { if (instant) param.value = value; else param.setTargetAtTime(value, now, 0.015); };
    set(s.input.gain, Math.pow(10, v.trim / 20));
    set(s.phase.gain, v.phase ? -1 : 1);
    set(s.hpf.frequency, v.hpf ? 80 : 10);
    s.eq.apply(v, now, instant);
  }

  return { createMixer, applyStrip };
}

export { mixerTools };
