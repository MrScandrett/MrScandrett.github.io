/* Music Lab project schema and migrations. Keep this module DOM-free so saved
 * projects can be validated in Node tests and by future companion applications. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MusicDawProject = api;
}(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const VERSION = 3;
  const COLORS = ['#f2994a', '#56ccf2', '#6fcf97', '#bb6bd9', '#f2c94c', '#ff7a8a', '#2dd4bf', '#a3e635'];
  const clone = value => JSON.parse(JSON.stringify(value));
  const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const clamp = (value, min, max, fallback) => Math.max(min, Math.min(max, finite(value, fallback)));
  const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};

  function id() { return Math.random().toString(36).slice(2, 10); }

  // The channel strip's analog-style front end: preamp trim (dB), polarity flip,
  // 80 Hz low-cut, then four-band EQ and an optional resonant low-pass before inserts.
  const STRIP_LIMITS = { trim: [-20, 20], lo: [-15, 15], loF: [30, 450], mid: [-15, 15], midF: [200, 5000], midQ: [.3, 8], upper: [-15, 15], upperF: [600, 12000], upperQ: [.3, 8], hi: [-15, 15], hiF: [1500, 18000], cutoff: [40, 20000], resonance: [.3, 6] };
  function makeStrip() { return { trim: 0, phase: false, hpf: false, eqOn: true, lo: 0, loF: 100, mid: 0, midF: 1000, midQ: 1, upper: 0, upperF: 3000, upperQ: 1, hi: 0, hiF: 8000, lowpass: false, cutoff: 20000, resonance: .707, eqStyle: 'studio', eqPreset: 'flat' }; }
  function normalizeStrip(value) {
    const v = object(value), base = makeStrip();
    for (const key of Object.keys(STRIP_LIMITS)) base[key] = clamp(v[key], STRIP_LIMITS[key][0], STRIP_LIMITS[key][1], base[key]);
    base.phase = !!v.phase; base.hpf = !!v.hpf; base.eqOn = v.eqOn !== false;
    base.lowpass = !!v.lowpass;
    if (Number.isInteger(v.choirMode) && v.choirMode>0 && v.choirMode<=4) base.choirMode=v.choirMode;
    // Migrate earlier saved labels without changing their sound or faceplate.
    const legacyStyles = { minimoog: 'amber', dx7: 'crystal', ssl: 'slate' };
    const legacyPresets = { 'minimoog-warm': 'amber-warm', 'minimoog-open': 'amber-open', 'dx7-tines': 'crystal-tines', 'dx7-glass': 'crystal-glass', 'ssl-presence': 'slate-presence', 'ssl-punch': 'slate-punch' };
    const style = Object.hasOwn(legacyStyles, v.eqStyle) ? legacyStyles[v.eqStyle] : v.eqStyle;
    const preset = Object.hasOwn(legacyPresets, v.eqPreset) ? legacyPresets[v.eqPreset] : v.eqPreset;
    base.eqStyle = ['studio', 'amber', 'crystal', 'slate'].includes(style) ? style : 'studio';
    const presets = ['flat', 'amber-warm', 'amber-open', 'crystal-tines', 'crystal-glass', 'slate-presence', 'slate-punch', 'custom'];
    base.eqPreset = presets.includes(preset) ? preset : (base.lo || base.mid || base.upper || base.hi || base.lowpass ? 'custom' : 'flat');
    return base;
  }

  function makeTrack(kind = 'instrument', name, instrument = 'piano', colorIndex = 0) {
    const audio = kind === 'audio';
    return {
      id: id(), kind: audio ? 'audio' : 'instrument',
      name: String(name || (audio ? 'Audio' : 'Keys')).slice(0, 40),
      instrument: audio ? null : instrument,
      color: COLORS[colorIndex % COLORS.length], volume: 0.8, pan: 0,
      mute: false, solo: false, armed: false, clips: [], effects: [], strip: makeStrip(),
      tools: [], experienceState: {}, pluginChain: [], freezeState: null, sends: [0, 0], automation: { volume: [], pan: [] },
    };
  }

  function create() {
    return {
      version: VERSION, name: 'My Song', bpm: 100, sig: [4, 4], masterVolume: 0.85,
      metronome: false, countIn: true, loop: { on: false, start: 0, end: 16 },
      audioSettings: { preferredSampleRate: 'device', latencyMode: 'balanced', inputLatencyMs: null, recordingTrimMs: 0, inputChannel: 'mono1' },
      pluginInstances: [], diagnosticsVersion: 1, returns: defaultReturns(),
      tracks: [makeTrack('instrument', 'Keys', 'piano', 0), makeTrack('instrument', 'Drums', 'drums', 1), makeTrack('audio', 'Vocals', null, 2)],
    };
  }

  // Two shared return buses (aux sends): every track can feed them, so one reverb serves the whole song.
  const RETURN_TYPES = ['reverb', 'studio-reverb', 'delay', 'chorus'];
  function defaultReturns() {
    return [{ id: 'A', name: 'Reverb', type: 'reverb', volume: 0.8 }, { id: 'B', name: 'Echo', type: 'delay', volume: 0.8 }];
  }
  function normalizeReturns(list) {
    const base = defaultReturns();
    return base.map((ret, i) => {
      const src = object(Array.isArray(list) ? list[i] : null);
      return { id: ret.id, name: String(src.name || ret.name).slice(0, 24), type: RETURN_TYPES.includes(src.type) ? src.type : ret.type, volume: clamp(src.volume, 0, 1.2, ret.volume), params: object(src.params) };
    });
  }

  // Automation lanes: breakpoints { b: beat, v: value } with straight lines between them.
  const AUTOMATION = { volume: [0, 1.2], pan: [-1, 1] };
  function normalizeAutomation(value) {
    const src = object(value), out = {};
    for (const [key, [min, max]] of Object.entries(AUTOMATION)) {
      out[key] = (Array.isArray(src[key]) ? src[key] : [])
        .map(p => ({ b: Math.max(0, finite(p?.b, NaN)), v: clamp(p?.v, min, max, NaN) }))
        .filter(p => Number.isFinite(p.b) && Number.isFinite(p.v))
        .sort((x, y) => x.b - y.b).slice(0, 2000);
    }
    return out;
  }
  function automationAt(points, beat, fallback) {
    if (!points || !points.length) return fallback;
    if (beat <= points[0].b) return points[0].v;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], z = points[i];
      if (beat <= z.b) return z.b === a.b ? z.v : a.v + (z.v - a.v) * (beat - a.b) / (z.b - a.b);
    }
    return points[points.length - 1].v;
  }

  function normalizeEffect(effect) {
    const value = object(effect);
    return { type: String(value.type || ''), params: object(value.params), bypass: !!value.bypass, wet: clamp(value.wet, 0, 1, 1) };
  }

  function normalizeExternalPlugin(plugin) {
    const value = object(plugin), format = value.format === 'native' ? 'native' : value.format === 'wam' ? 'wam' : '';
    if (!format) return null;
    return {
      id: String(value.id || id()).slice(0, 80), format,
      pluginId: String(value.pluginId || '').slice(0, 160),
      name: String(value.name || value.pluginId || 'Plugin').slice(0, 100),
      vendor: String(value.vendor || '').slice(0, 100),
      state: clone(object(value.state)),
      latencySamples: Math.max(0, finite(value.latencySamples, 0)),
      compatibility: String(value.compatibility || (format === 'native' ? 'launcher-only' : 'unknown')).slice(0, 40),
    };
  }

  const SYNTH_ENGINE_IDS = ['analog-mono', 'vintage-poly', 'retro-fm', 'chiptune', 'semi-modular'];
  const SYNTH_MOD_SOURCES = new Set(['lfo', 'modEnv', 'sh', 'vco2', 'velocity', 'keyTrack']);
  const SYNTH_MOD_TARGETS = new Set(['cutoff', 'vco1Pitch', 'vco2Pitch', 'vco1Fm', 'fold', 'amp']);
  const CLASSIC_WAVES = ['sine', 'triangle', 'sawtooth', 'square'];

  function normalizeSynthRoutesFallback(routes) {
    if (!Array.isArray(routes)) return [];
    const out = [], seen = new Set();
    for (const r of routes) {
      if (!r || typeof r !== 'object') continue;
      const from = String(r.from || ''), to = String(r.to || '');
      if (!SYNTH_MOD_SOURCES.has(from) || !SYNTH_MOD_TARGETS.has(to)) continue;
      const key = `${from}->${to}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ from, to, amount: Math.round(clamp(r.amount, -1, 1, 0) * 100) / 100 });
      if (out.length >= 8) break;
    }
    return out;
  }

  function attachSynthMeta(out, src, includeAb = true) {
    if (typeof src.presetId === 'string') out.presetId = src.presetId.slice(0, 64);
    else if (src.presetId === null) out.presetId = null;
    if (typeof src.presetName === 'string') out.presetName = src.presetName.slice(0, 40);
    if (typeof src.dirty === 'boolean') out.dirty = src.dirty;
    if (includeAb) {
      if (src.abSlot === 'A' || src.abSlot === 'B') out.abSlot = src.abSlot;
      if (src.abOther && typeof src.abOther === 'object' && !Array.isArray(src.abOther)) {
        out.abOther = normalizeSynthState(src.abOther, false);
      }
    }
    return out;
  }

  function normalizeSynthState(value, includeAb = true) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const engines = globalThis.MusicSynthEngines;
    const known = engines?.ENGINES || SYNTH_ENGINE_IDS;
    const engineId = typeof value.engine === 'string' && known.includes(value.engine) ? value.engine : null;

    if (engineId) {
      let out;
      if (engines && typeof engines.has === 'function' && engines.has(engineId)) {
        out = engines.normalizeParams(engineId, value);
      } else {
        out = {};
        for (const [k, v] of Object.entries(value)) {
          if (['engine', 'routes', 'oscToVca', 'vcaToChannel', 'presetId', 'presetName', 'dirty', 'abSlot', 'abOther'].includes(k)) continue;
          if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
          else if (typeof v === 'string') out[k] = v.slice(0, 32);
        }
        if (engineId === 'semi-modular' && Array.isArray(value.routes)) {
          out.routes = normalizeSynthRoutesFallback(value.routes);
        }
        if (typeof value.oscToVca === 'boolean') out.oscToVca = value.oscToVca;
        if (typeof value.vcaToChannel === 'boolean') out.vcaToChannel = value.vcaToChannel;
      }
      out.engine = engineId;
      return attachSynthMeta(out, value, includeAb);
    }

    const out = {
      wave: CLASSIC_WAVES.includes(value.wave) ? value.wave : 'sawtooth',
      attack: clamp(value.attack, 0.002, 3, 0.008),
      decay: clamp(value.decay, 0.02, 4, 0.3),
      sustain: clamp(value.sustain, 0, 1, 0.7),
      release: clamp(value.release, 0.02, 5, 0.16),
      level: clamp(value.level, 0, 1, 1),
      oscToVca: typeof value.oscToVca === 'boolean' ? value.oscToVca : true,
      vcaToChannel: typeof value.vcaToChannel === 'boolean' ? value.vcaToChannel : true,
    };
    if (value.engine === 'classic') out.engine = 'classic';
    return attachSynthMeta(out, value, includeAb);
  }

  function normalizeTrack(track, index) {
    const source = object(track);
    const kind = source.kind === 'audio' ? 'audio' : 'instrument';
    const next = makeTrack(kind, source.name, source.instrument, index);
    next.id = String(source.id || next.id);
    next.color = typeof source.color === 'string' ? source.color : next.color;
    next.volume = clamp(source.volume, 0, 1.2, 0.8);
    next.pan = clamp(source.pan, -1, 1, 0);
    next.patchMain = source.patchMain !== false;
    next.mixSafe = !!source.mixSafe;
    // Studio's compressor listens to another channel. Keep the key when resaving on the web.
    const duck = object(source.studioDuck);
    if (typeof duck.source === 'string' && duck.source && duck.source !== next.id) {
      next.studioDuck = { source: duck.source, threshold: clamp(duck.threshold, -40, 0, -24), ratio: clamp(duck.ratio, 1, 20, 4) };
    }
    next.mute = !!source.mute; next.solo = !!source.solo; next.armed = false;
    next.strip = normalizeStrip(source.strip);
    next.automation = normalizeAutomation(source.automation);
    // Keep native plugin lanes when a Studio song travels through the browser.
    if (Array.isArray(source.studioLanes)) next.studioLanes = source.studioLanes
      .filter(l => typeof l?.device === 'string' && l.device && typeof l.key === 'string' && l.key)
      .map(l => ({ device: l.device, key: l.key, points: normalizeAutomation({volume:l.points}).volume
        .map(p => ({b:p.b, v:Math.min(1,p.v)})) }));
    next.sends = [0, 1].map(i => clamp(Array.isArray(source.sends) ? source.sends[i] : 0, 0, 1, 0));
    next.clips = Array.isArray(source.clips) ? clone(source.clips) : [];
    next.effects = Array.isArray(source.effects) ? source.effects.map(normalizeEffect).filter(e => e.type) : [];
    next.tools = Array.isArray(source.tools) ? [...new Set(source.tools.map(String))] : [];
    next.experienceState = clone(object(source.experienceState));
    if (next.experienceState.synthlab && typeof next.experienceState.synthlab === 'object') {
      const cleanSynth = normalizeSynthState(next.experienceState.synthlab);
      if (cleanSynth) next.experienceState.synthlab = cleanSynth;
      else delete next.experienceState.synthlab;
    }
    if (source.drumState && typeof source.drumState === 'object') next.drumState = clone(source.drumState);
    const externalPlugins = Array.isArray(source.pluginChain) ? source.pluginChain.map(normalizeExternalPlugin).filter(Boolean) : [];
    next.pluginChain = externalPlugins.concat(next.effects.map((effect, effectIndex) => ({
      id: `insert-${effectIndex}`, format: effect.type.startsWith('browser-') ? 'browser' : 'builtin', pluginId: effect.type,
      state: { params: clone(effect.params), bypass: effect.bypass, wet: effect.wet },
    })));
    next.freezeState = source.freezeState && typeof source.freezeState === 'object' ? clone(source.freezeState) : null;
    return next;
  }

  function migrate(input) {
    if (!input || typeof input !== 'object' || !Array.isArray(input.tracks)) throw new Error('project.json is not a Music Lab song');
    if (finite(input.version, 1) > VERSION) throw new Error(`This project needs a newer Music Lab (project version ${input.version}).`);
    const base = create();
    const source = clone(input);
    base.name = String(source.name || base.name).slice(0, 60);
    base.bpm = clamp(source.bpm, 40, 240, base.bpm);
    base.sig = Array.isArray(source.sig) && source.sig.length === 2 ? [finite(source.sig[0], 4), finite(source.sig[1], 4)] : base.sig;
    base.masterVolume = clamp(source.masterVolume, 0, 1.2, base.masterVolume);
    base.patchConnections = (Array.isArray(source.patchConnections) ? source.patchConnections : []).slice(0, 512)
      .filter(e => e && typeof e.from === 'string' && typeof e.to === 'string')
      .map(e => ({from:e.from.slice(0,160),to:e.to.slice(0,160)}))
      .filter((e,i,all) => all.findIndex(p => p.from === e.from && p.to === e.to) === i);
    base.patchParameters = clone(object(source.patchParameters));
    // The Mac app's effects on the master channel. Kept, not heard here.
    if (Array.isArray(source.masterPluginChain)) base.masterPluginChain = source.masterPluginChain.map(normalizeExternalPlugin).filter(Boolean);
    // Preserve the desktop render setting without changing the browser graph.
    if ([1, 2, 4, 8].includes(source.studioOversampling)) base.studioOversampling = source.studioOversampling;
    // Music Lab Studio's sheet music can change meter partway through. The website doesn't show it, but keeps it.
    const scoreMeters = (Array.isArray(source.scoreMeters) ? source.scoreMeters : []).slice(0, 512).map(m => ({ bar: finite(m?.bar, -1), beats: finite(m?.beats, 0), unit: finite(m?.unit, 0) }))
      .filter(m => Number.isInteger(m.bar) && m.bar >= 0 && Number.isInteger(m.beats) && m.beats > 0 && m.beats <= 32 && (m.unit === 4 || m.unit === 8));
    if (scoreMeters.length) base.scoreMeters = scoreMeters;
    base.punch = !!source.punch;
    base.exportNormalize = !!source.exportNormalize;
    base.mixSnapshots = (Array.isArray(source.mixSnapshots) ? source.mixSnapshots : []).slice(0, 6).map(m => ({
      name: String(m?.name || 'Mix').slice(0, 24), masterVolume: clamp(m?.masterVolume, 0, 1.2, base.masterVolume),
      returns: normalizeReturns(m?.returns), tracks: clone(object(m?.tracks)),
    }));
    base.markers = (Array.isArray(source.markers) ? source.markers : []).map(m => ({ b: Math.max(0, finite(m?.b, NaN)), name: String(m?.name || 'Section').slice(0, 24) }))
      .filter(m => Number.isFinite(m.b)).sort((a, z) => a.b - z.b).slice(0, 64);
    const key = object(source.key);
    base.key = { root: Math.round(clamp(key.root, 0, 11, 0)), scale: typeof key.scale === 'string' ? key.scale.slice(0, 24) : 'chromatic', snap: !!key.snap };
    base.metronome = !!source.metronome; base.countIn = source.countIn !== false;
    base.loop = { ...base.loop, ...object(source.loop), on: !!source.loop?.on };
    base.audioSettings = { ...base.audioSettings, ...object(source.audioSettings) };
    base.audioSettings.recordingTrimMs = clamp(base.audioSettings.recordingTrimMs, -250, 250, 0);
    if (!['balanced', 'low'].includes(base.audioSettings.latencyMode)) base.audioSettings.latencyMode = 'balanced';
    if (!['mono1', 'mono2', 'stereo'].includes(base.audioSettings.inputChannel)) base.audioSettings.inputChannel = 'mono1';
    base.pluginInstances = Array.isArray(source.pluginInstances) ? clone(source.pluginInstances) : [];
    base.diagnosticsVersion = Math.max(1, finite(source.diagnosticsVersion, 1));
    base.tracks = source.tracks.map(normalizeTrack);
    base.returns = normalizeReturns(source.returns);
    const known = new Set(base.pluginInstances.map(instance => instance?.id).filter(Boolean));
    base.tracks.flatMap(track => track.pluginChain).filter(plugin => plugin.format === 'native').forEach(plugin => {
      if (!known.has(plugin.id)) { base.pluginInstances.push(clone(plugin)); known.add(plugin.id); }
    });
    base.version = VERSION;
    return base;
  }

  function parse(json) { return migrate(JSON.parse(json)); }
  function stringify(project) { return JSON.stringify(migrate(project)); }

  return { VERSION, COLORS, AUTOMATION, automationAt, normalizeAutomation, RETURN_TYPES, normalizeReturns, STRIP_LIMITS, create, makeTrack, makeStrip, normalizeStrip, normalizeSynthState, migrate, parse, stringify };
}));
