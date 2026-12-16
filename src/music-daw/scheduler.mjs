function createScheduler({ getProject, transport, monitorVoices, IO, hasInstrumentExperience, ProjectModel, buffers, clipEnd, spb, clickStep, barBeats }) {
  // ── Instruments (assets/js/music-synth.js) ───────────────────────────────
  function startVoice(c, out, instrument, pitch, vel, t, track) {
    const useSynthSettings = track?.tools?.includes('synthlab') || window.MusicSynthEngines?.has(instrument);
    const settings = useSynthSettings ? track?.experienceState?.synthlab || {} : {};
    const voice = window.MusicSynth.startVoice(c, out, instrument, pitch, vel, t, (v) => { transport.voices.delete(v); monitorVoices.delete(v); }, settings);
    if (voice && track?.id) voice.trackId = track.id;
    return voice;
  }

  const drumKits = new WeakMap();
  function drumHit(c, out, key, vel, t, track) {
    if (!window.DrumEngine) return;
    let kit = drumKits.get(out);
    if (!kit) { kit = window.DrumEngine.create(c, out); drumKits.set(out, kit); }
    const name = IO.drumVoiceForKey(key);
    kit.hit(name, t, 0.35 + 0.65 * vel, track?.drumState?.lanes?.[name]);
  }

  function clickAt(c, out, t, accent) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = accent ? 1760 : 1180;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(accent ? 0.5 : 0.32, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g); g.connect(out);
    o.start(t); o.stop(t + 0.08);
  }

  // ── Scheduling (shared by live playback and offline export) ─────────────
  // env: { c, timeOf(beat), destFor(track), segEnd, onVoice?(v), onSource?(s) }
  function scheduleNotes(env, a, b, tracks) {
    tracks.forEach((track) => {
      if (track.kind !== 'instrument' || !hasInstrumentExperience(track)) return;
      track.clips.forEach((clip) => {
        if (clip.muted || clip.start >= b || clip.start + clip.length <= a) return;
        clip.notes.forEach((n) => {
          if (n.start < 0 || n.start >= clip.length) return;
          const nb = clip.start + n.start;
          if (nb < a || nb >= b) return;
          const out = env.destFor(track);
          const t0 = env.timeOf(nb);
          if (track.instrument === 'drums') { drumHit(env.c, out, n.pitch, n.velocity, t0, track); return; }
          const end = Math.min(nb + n.duration, clip.start + clip.length, env.segEnd);
          const v = startVoice(env.c, out, track.instrument, n.pitch, n.velocity, t0, track);
          v.release(env.timeOf(end));
          if (env.onVoice) env.onVoice(v);
        });
      });
    });
  }

  // Writes a segment's automation onto the strip's AudioParams as linear ramps.
  function scheduleAutomation(env, a, b, tracks) {
    if (!env.stripFor) return;
    tracks.forEach((track) => {
      const s = env.stripFor(track);
      [['volume', s.gain.gain], ['pan', s.pan.pan]].forEach(([key, param]) => {
        const pts = track.automation?.[key];
        if (!pts?.length) return;
        const t0 = Math.max(env.c.currentTime, env.timeOf(a));
        if (!env.offline) param.cancelScheduledValues(t0);
        param.setValueAtTime(ProjectModel.automationAt(pts, a, 0), t0);
        pts.forEach((p) => { if (p.b > a && p.b < b) param.linearRampToValueAtTime(p.v, env.timeOf(p.b)); });
        if (Number.isFinite(b)) param.linearRampToValueAtTime(ProjectModel.automationAt(pts, b, 0), env.timeOf(b));
      });
    });
  }

  function scheduleAudio(env, segBeat, segEnd, tracks) {
    scheduleAutomation(env, segBeat, segEnd, tracks);
    tracks.forEach((track) => {
      if (track.kind !== 'audio') return;
      track.clips.forEach((clip) => {
        const entry = buffers.get(clip.bufferId);
        if (!entry || clip.muted) return;
        const end = Math.min(clipEnd(clip), segEnd);
        const from = Math.max(clip.start, segBeat);
        if (end <= from) return;
        let when = env.timeOf(from);
        let into = clip.offset + (from - clip.start) * spb();
        let dur = (end - from) * spb();
        const late = env.c.currentTime - when;
        if (late > 0 && !env.offline) { when += late; into += late; dur -= late; }
        if (dur <= 0.01) return;
        const src = env.c.createBufferSource(), g = env.c.createGain();
        src.buffer = entry.buffer;
        const level = clip.gain === undefined ? 1 : clip.gain;
        // Clip envelope in clip time: fade in, hold, fade out (a 6 ms minimum stops clicks at cuts).
        const len = clip.duration, pos0 = into - clip.offset, pos1 = pos0 + dur, click = Math.min(0.006, dur / 4);
        const fi = Math.max(click, Math.min(len / 2, Number(clip.fadeIn) || 0)), fo = Math.max(click, Math.min(len / 2, Number(clip.fadeOut) || 0));
        const envelope = (x) => level * Math.max(0, Math.min(1, x / fi, (len - x) / fo));
        g.gain.setValueAtTime(0, when);
        g.gain.linearRampToValueAtTime(envelope(pos0 + click), when + click);
        [fi, len - fo].forEach((x) => { if (x > pos0 + click && x < pos1 - click) g.gain.linearRampToValueAtTime(envelope(x), when + (x - pos0)); });
        g.gain.linearRampToValueAtTime(envelope(pos1 - click), when + dur - click);
        g.gain.linearRampToValueAtTime(0, when + dur);
        src.connect(g); g.connect(env.destFor(track));
        src.start(when, into, dur);
        if (env.onSource) {
          env.onSource(src);
          src.onended = () => { transport.sources.delete(src); g.disconnect(); };
        }
      });
    });
  }

  function scheduleClicks(env, a, b) {
    const step = clickStep(), bar = barBeats();
    for (let k = Math.ceil(a / step - 1e-9) * step; k < b; k += step) {
      const counting = transport.recording && k < transport.recStart;
      if (!getProject().metronome && !counting) continue;
      const inBar = ((k % bar) + bar) % bar;
      clickAt(env.c, env.destFor(null), env.timeOf(k), inBar < 1e-6);
    }
  }

  return { startVoice, drumHit, scheduleNotes, scheduleAudio, scheduleClicks };
}

export { createScheduler };
