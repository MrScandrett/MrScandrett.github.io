/* Small local multisample bank. Loaded on the first explicit request for sampled audio.
 * No AudioContext ownership or speaker connections. Works with live/offline contexts.
 * See assets/audio/instruments/README.md for sources and fidelity limits.
 */
(function (root) {
  'use strict';
  const base = new URL('../audio/instruments/', document.currentScript.src);
  const aliases = { strings: 'violin' };
  const contexts = new WeakMap();
  const MAX_BYTES = 96 * 1024 * 1024;
  let manifestPromise;
  function manifest() {
    if (!manifestPromise) manifestPromise = fetch(new URL('manifest.json',base)).then(r => {
      if (!r.ok) throw new Error('Instrument recordings could not load'); return r.json();
    }).catch(e => { manifestPromise = null; throw e; });
    return manifestPromise;
  }
  function state(c) {
    if (!contexts.has(c)) contexts.set(c,{ buffers: new Map(), pending: new Map(), bytes: 0 });
    return contexts.get(c);
  }
  function nearest(roots, pitch) {
    return roots.reduce((best,item) => !best || Math.abs(item.midi-pitch)<Math.abs(best.midi-pitch) ? item : best,null);
  }
  let active = 0; const waiters = [];
  async function limited(task) {
    if (active >= 4) await new Promise(resolve => waiters.push(resolve));
    else active++;
    try { return await task(); }
    finally { if (waiters.length) waiters.shift()(); else active--; }
  }
  async function load(c,bank,entry) {
    const s = state(c), key = entry.file;
    if (s.buffers.has(key)) {
      const cached = s.buffers.get(key);
      s.buffers.delete(key);
      s.buffers.set(key, cached);
      return cached;
    }
    if (s.pending.has(key)) return s.pending.get(key);
    const promise = limited(async () => {
      const controller = new AbortController(), timer = setTimeout(() => controller.abort(),12000);
      let bytes;
      try {
        const response = await fetch(new URL(entry.file,base),{signal:controller.signal});
        if (!response.ok) throw new Error('Instrument recording unavailable');
        bytes = await response.arrayBuffer();
      } finally { clearTimeout(timer); }
      const decoded = await c.decodeAudioData(bytes);
      // Sustained voices only need their attack and loop region in memory.
      // Keeping unused recording tails evicts woodwinds from large symphonies.
      let buffer = decoded;
      if (bank.sustain && decoded.duration > 4.2) {
        buffer = c.createBuffer(decoded.numberOfChannels, Math.ceil(decoded.sampleRate * 4.2), decoded.sampleRate);
        for (let channel = 0; channel < decoded.numberOfChannels; channel++) {
          buffer.copyToChannel(decoded.getChannelData(channel).subarray(0, buffer.length), channel);
        }
      }
      const loopEnd = Math.min(3.8,buffer.duration-.25), loopStart = Math.min(1.3, loopEnd - .7);
      const loop = bank.sustain && loopStart >= .3 && loopEnd > loopStart + .5;
      // Blend the loop tail into the audio immediately before loopStart. The
      // following sample at loopStart then continues without a hard splice.
      if (loop) {
        const end = Math.floor(loopEnd*buffer.sampleRate), start = Math.floor(loopStart*buffer.sampleRate), size = Math.floor(.12*buffer.sampleRate);
        for (let channel=0;channel<buffer.numberOfChannels;channel++) {
          const data=buffer.getChannelData(channel);
          for (let i=0;i<size;i++) {
            const mix=i/(size-1); data[end-size+i]=data[end-size+i]*(1-mix)+data[start-size+i]*mix;
          }
        }
      }
      const result = {buffer,root:entry.midi,loop,loopStart,loopEnd,bytes:buffer.length*buffer.numberOfChannels*4};
      while (s.bytes+result.bytes>MAX_BYTES && s.buffers.size) {
        const oldest=s.buffers.keys().next().value; s.bytes-=s.buffers.get(oldest).bytes; s.buffers.delete(oldest);
      }
      s.buffers.set(key,result); s.bytes+=result.bytes; return result;
    }).finally(() => s.pending.delete(key));
    s.pending.set(key,promise); return promise;
  }
  let data;
  async function prepare(c,requests) {
    data = await manifest();
    const selected = new Map();
    requests.forEach(request => {
      const name=aliases[request.instrument] || request.instrument, bank=data.banks[name];
      if (!bank || !bank.roots.length) return;
      const pitches=request.pitches && request.pitches.length ? request.pitches : bank.roots.map(r=>r.midi);
      pitches.forEach(pitch => { const entry=nearest(bank.roots,pitch); selected.set(entry.file,{bank,entry}); });
    });
    const results=await Promise.allSettled([...selected.values()].map(({bank,entry})=>load(c,bank,entry)));
    return {loaded:results.filter(r=>r.status==='fulfilled').length,failed:results.filter(r=>r.status==='rejected').length};
  }
  function startVoice(c,out,instrument,pitch,velocity,t,onEnded,settings={}) {
    const requested=settings.sampleInstrument || instrument;
    const name=aliases[requested] || requested, bank=data && data.banks[name];
    if (!bank || !Number.isFinite(pitch)) return null;
    const entry=nearest(bank.roots,pitch), s=state(c), sample=s.buffers.get(entry.file);
    // Never substitute a far-away cached root while the correct root is loading.
    if (!sample || Math.abs(pitch-entry.midi)>7) return null;
    s.buffers.delete(entry.file); s.buffers.set(entry.file,sample);
    const source=c.createBufferSource(), filter=c.createBiquadFilter(), envelope=c.createGain();
    source.buffer=sample.buffer;
    source.loop=sample.loop; if (sample.loop) { source.loopStart=sample.loopStart; source.loopEnd=sample.loopEnd; }
    const rate=Math.pow(2,(pitch-entry.midi)/12); source.playbackRate.setValueAtTime(rate,t);
    // Recordings measured off their label (manifest "cents") are pulled back to equal temperament.
    if (entry.cents) source.detune.setValueAtTime(-entry.cents,t);
    filter.type='lowpass'; filter.Q.value=.5;
    const touch=Math.max(0,Math.min(1,velocity));
    // A soft attack has less upper harmonic energy. Reuse the existing filter.
    const cutoff=settings.scoreExpression ? 4200+pitch*22+touch*touch*11000 : 4500+touch*11500;
    filter.frequency.setValueAtTime(Math.min(c.sampleRate*.45,cutoff),t);
    const level=Number.isFinite(+settings.level) ? Math.max(0,Math.min(1,+settings.level)) : 1;
    // Peak-normalized recordings differ by up to 16 dB in loudness within one instrument.
    // Even each root out toward its bank's mean (manifest level, scripts/audit/measure-instrument-loudness.mjs).
    const trimDb=bank.level!=null && entry.level!=null ? Math.max(-8,Math.min(8,(bank.level-entry.level)*.85)) : 0;
    const peak=.7*Math.pow(touch,1.35)*level*Math.pow(10,trimDb/20);
    // A recording whose loop is quieter than its attack (trumpet ~5 dB) is held up toward the
    // attack level, so long notes keep their place in a chord instead of fading under it.
    // Only a real fade (over 1 dB) is lifted, and by part of it; a loop louder than its attack is left alone.
    const holdDb=sample.loop && entry.loopLufs!=null ? Math.max(0,Math.min(2.5,(entry.lufs-entry.loopLufs-1)*.6)) : 0;
    const hold=Math.pow(10,holdDb/20);
    const attack=Number.isFinite(+settings.attack) ? Math.max(.002,+settings.attack) :
      settings.scoreExpression ? (bank.attack || .003)+(1-touch)*(bank.sustain ? .006 : .004) : .004;
    const release=Number.isFinite(+settings.release) ? Math.max(.02,+settings.release) : bank.release || (/piano|pluck|harp/.test(name) ? .3 : .12);
    envelope.gain.setValueAtTime(0,t); envelope.gain.linearRampToValueAtTime(peak,t+attack);
    const holdAt=t+attack+.25, holdTau=.35;
    if (holdDb) envelope.gain.setTargetAtTime(peak*hold,holdAt,holdTau);
    source.connect(filter); filter.connect(envelope); envelope.connect(out);
    let cleaned=false, releasedAt=null, releasedStart=0;
    const levelAt = (at) => {
      if (at <= t) return 0;
      if (releasedAt != null && at >= releasedAt) {
        return releasedStart * Math.exp(-(at - releasedAt) / (release / 4));
      }
      if (at < t + attack) return peak * Math.max(0, (at - t) / attack);
      if (!holdDb || at <= holdAt) return peak;
      return peak * hold + (peak - peak * hold) * Math.exp(-(at - holdAt) / holdTau);
    };
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      voice.done = true;
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
      onEnded?.(voice);
    };
    const voice={ t,pitch,sources:[source],env:envelope,peak,sampled:true,instrument:name,done:false,
      release(at) {
        if (cleaned) return;
        at=Math.max(at,c.currentTime,t+.002);
        // A scheduled release is replaceable: pause/stop must silence long notes now.
        const initial=levelAt(at);
        const prevReleasedAt=releasedAt;
        releasedStart=initial;
        releasedAt=at;
        envelope.gain.cancelScheduledValues(at);
        if (at<t+attack && prevReleasedAt == null) envelope.gain.linearRampToValueAtTime(initial,at);
        else envelope.gain.setValueAtTime(initial,at);
        envelope.gain.setTargetAtTime(0,at,release/4);
        try {source.stop(at+release*2+.02);} catch {}
      },
      kill(at) {
        if (cleaned) return;
        at=Math.max(c.currentTime,at ?? c.currentTime); envelope.gain.cancelScheduledValues(at);
        // cancelScheduledValues also removes a future attack when stealing pre-roll notes.
        if (at<t) envelope.gain.setValueAtTime(0,at);
        else {
          const initial=levelAt(at);
          envelope.gain.setValueAtTime(initial,at);
          envelope.gain.setTargetAtTime(0,at,.004);
        }
        try {source.stop(at+.03);} catch {
          if (typeof setTimeout === 'function') setTimeout(cleanup, Math.max(0, (at - c.currentTime + 0.04) * 1000));
        }
      },
      glide(toPitch,at,tau=.015) { voice.pitch=toPitch;source.playbackRate.setTargetAtTime(Math.pow(2,(toPitch-entry.midi)/12),Math.max(c.currentTime,at),tau); }
    };
    source.onended=cleanup;
    source.start(t);return voice;
  }
  root.MusicSampler={prepare,startVoice,nearest,stats(c){const s=state(c);return {buffers:s.buffers.size,bytes:s.bytes,pending:s.pending.size};}};
})(typeof window !== 'undefined' ? window : globalThis);
