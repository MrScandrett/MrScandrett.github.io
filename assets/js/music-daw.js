/* music-daw.js — Track Studio: the multitrack workspace in music-lab.html.
 *
 * An entry-level DAW on plain Web Audio:
 *   • instrument tracks (MIDI clips + piano roll) and audio tracks (recorded or imported takes)
 *   • transport with loop, metronome, count-in; record from the Music Lab keyboard,
 *     QWERTY keys, a USB MIDI device, the drum pads, or a microphone
 *   • import audio files, .mid files and saved projects (drag-drop or file picker)
 *   • export a WAV mix, a ZIP of per-track WAV stems, a .mid file, or the whole project
 *   • undo/redo, and autosave to this browser (IndexedDB) so work survives a reload
 *
 * Times are in beats (quarter notes) everywhere except inside audio clips, whose
 * offset/duration are seconds into the recording. A song has one tempo.
 *
 * music-lab.js shares its AudioContext through window.MusicLabAudio and hands
 * keyboard/MIDI notes to window.MusicDaw.noteOn/noteOff while a track is armed.
 */
(function () {
  'use strict';

  const IO = window.DawIO;
  const ProjectModel = window.MusicDawProject;
  const ChannelEQ = window.MusicDawEQ;
  const Stretch = window.MusicDawStretch;
  const Loudness = window.MusicDawLoudness;
  const Core = window.MusicDawCore;
  const AudioRuntime = window.MusicDawAudio;
  const RenderEngine = window.MusicDawRender;
  const PluginHost = window.MusicDawPlugins;
  const diagnostics = window.MusicDawDiagnostics?.create();
  const root = document.getElementById('trackStudio');
  if (!root || !IO || !ChannelEQ || !ProjectModel || !Core || !AudioRuntime || !RenderEngine || !PluginHost) return;

  const quConsole = root.dataset.console === 'qu7';
  if (quConsole) root.classList.add('qu-console');
  const SCRIPT_URL = document.currentScript ? document.currentScript.src : location.href;
  const siteURL = path => new URL('../../' + path, SCRIPT_URL).href;
  const WORKLET_URL = new URL('music-daw-recorder.worklet.js', SCRIPT_URL).href;
  const JSZIP_URL = new URL('../vendor/jszip.min.js', SCRIPT_URL).href;

  // ── Constants ────────────────────────────────────────────────────────────
  const INSTRUMENTS = {
    piano: 'Grand Piano', ePiano: 'Electric Piano', organ: 'Organ', pluck: 'Guitar Pluck',
    bass: 'Bass', strings: 'Strings', pad: 'Warm Pad', synth: 'Synth Lead',
    violin: 'Violin', viola: 'Viola', cello: 'Cello', contrabass: 'Double Bass',
    sax: 'Saxophone', flute: 'Flute', oboe: 'Oboe', clarinet: 'Clarinet', bassoon: 'Bassoon',
    horn: 'French Horn', trumpet: 'Trumpet', harp: 'Harp', xylophone: 'Xylophone', drums: 'Drum Kit',
  };
  const COLORS = ProjectModel.COLORS;
  // Touch screens (iPhone, iPad) get bigger targets everywhere, and phones get a
  // compact track header whose volume/pan/instrument controls live in the Mix tab.
  const COARSE = window.matchMedia('(pointer: coarse)').matches;
  let trackDensity = 'compact';
  try { trackDensity = localStorage.getItem('music-lab-track-density') || 'compact'; } catch (_) { /* storage unavailable */ }
  if (!['compact', 'detailed', 'fit'].includes(trackDensity)) trackDensity = 'compact';
  // 'site' (the default) takes its colours from the site theme, so the studio follows
  // Night, Vaporwave, Sakura… and the animated background shows around its panels.
  // The key is v2 because older visits saved 'graphite' on every load.
  const STUDIO_THEMES = ['site', 'graphite', 'midnight', 'daylight'];
  let studioTheme = 'site';
  try { studioTheme = localStorage.getItem('music-lab-studio-theme-v2') || 'site'; } catch (_) { /* storage unavailable */ }
  if (!STUDIO_THEMES.includes(studioTheme)) studioTheme = 'site';
  let sitePaletteCache = null;
  function redrawCanvases() {
    drawRuler();
    drawRoll();
    const wave = R.editor?.querySelector('.daw-wave');
    const selClip = selected();
    if (wave && selClip?.clip.type === 'audio') drawBigWave(wave, selClip.clip);
  }
  function applyStudioTheme(theme, redraw = true) {
    if (!STUDIO_THEMES.includes(theme)) theme = 'site';
    studioTheme = theme;
    sitePaletteCache = null;
    try { localStorage.setItem('music-lab-studio-theme-v2', studioTheme); } catch (_) { /* storage unavailable */ }
    if (!quConsole) {
      root.dataset.studioTheme = studioTheme;
      document.body.dataset.studioTheme = studioTheme;
      // The site-theme studio is already mixed from the theme's colours; contrast-guard's
      // surface pass would only re-tone its amber toggles brown. Its text pass still runs.
      if (studioTheme === 'site') root.dataset.nightKeep = '';
      else delete root.dataset.nightKeep;
    }
    const sel = root.querySelector('[data-studio-theme-select]');
    if (sel && sel.value !== studioTheme) sel.value = studioTheme;
    if (redraw) redrawCanvases();
  }
  // Canvas needs plain colours, but the site-theme palette is color-mix() of theme tokens.
  // Resolve each --daw-cv-* through a probe element and a 1×1 canvas into rgba().
  function sitePalette() {
    if (sitePaletteCache) return sitePaletteCache;
    const probe = document.createElement('span');
    probe.hidden = true;
    root.append(probe);
    const px = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const read = (name, fallback, alpha = 1) => {
      probe.style.color = fallback;
      probe.style.color = `var(${name}, ${fallback})`;
      px.clearRect(0, 0, 1, 1);
      px.fillStyle = fallback;
      px.fillStyle = getComputedStyle(probe).color;
      px.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = px.getImageData(0, 0, 1, 1).data;
      return `rgba(${r}, ${g}, ${b}, ${+((a / 255) * alpha).toFixed(3)})`;
    };
    const pal = {
      rulerBg: read('--daw-cv-ruler', '#181c24'), barTick: read('--daw-cv-bar', '#4c5567'), beatTick: read('--daw-cv-beat', '#2b313f'), barText: read('--daw-text', '#b8c2d2'),
      loopOn: read('--daw-on', '#e6a952', 0.9), loopOff: read('--daw-muted', '#8f99aa', 0.3), sel: read('--daw-accent', '#58b8d6', 0.6), marker: read('--daw-cv-marker', '#e56b96'),
      rollBg: read('--daw-bg', '#12151b'), rowEven: read('--daw-cv-row-a', '#191e27'), rowOdd: read('--daw-cv-row-b', '#141820'), rowWhite: read('--daw-cv-row-a', '#191e27'), rowBlack: read('--daw-cv-row-b', '#13171e'),
      octaveLine: read('--daw-cv-bar', '#2f3747'), beyondClip: read('--daw-cv-shade', 'rgba(0,0,0,0.45)'), gridBar: read('--daw-cv-bar', '#3f485b'), gridBeat: read('--daw-cv-beat', '#282f3c'), gridSub: read('--daw-cv-sub', '#1d222c'),
      noteSel: read('--daw-text', '#ffffff'), keyDrumBg: read('--daw-panel-2', '#1d222c'), keyWhite: read('--daw-cv-key-white', '#e8e8ea'), keyBlack: read('--daw-cv-key-black', '#1b202a'), keyLine: read('--daw-line', '#4a5365'), keyTextDrum: read('--daw-text', '#e6eaf0'), keyText: read('--daw-cv-key-black', '#141820'),
      playhead: read('--daw-rec', '#e55365'), waveBg: read('--daw-bg', '#12151b'), specBg: read('--daw-bg', '#12151b'), specGrid: read('--daw-cv-beat', '#282f3c'), specText: read('--daw-muted', '#8591a4'), specLine: read('--daw-accent', '#58b8d6'),
      stereoBg: read('--daw-bg', '#12151b', 0.4), stereoDot: read('--daw-accent', '#68d3a8'),
    };
    probe.remove();
    sitePaletteCache = pal;
    return pal;
  }
  // Site theme changes (Settings, another tab, the theme cycler) repaint the canvases.
  if (typeof MutationObserver === 'function') {
    let themeFrame = 0;
    new MutationObserver(() => {
      if (studioTheme !== 'site' || themeFrame) return;
      themeFrame = requestAnimationFrame(() => {
        themeFrame = 0;
        sitePaletteCache = null;
        try { redrawCanvases(); } catch (_) { /* studio not built yet */ }
      });
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-lighting', 'data-skin', 'class', 'style'] });
  }
  function canvasPalette() {
    if (!quConsole && studioTheme === 'site') return sitePalette();
    if (quConsole) {
      return {
        rulerBg: '#1b2233', barTick: '#94a3b8', beatTick: '#475569', barText: '#e2e8f0',
        loopOn: 'rgba(250, 204, 21, 0.85)', loopOff: 'rgba(148, 163, 184, 0.35)', sel: 'rgba(125, 211, 252, .7)', marker: '#f472b6',
        rollBg: '#121826', rowEven: '#1a2234', rowOdd: '#161d2d', rowWhite: '#1b2335', rowBlack: '#141a28',
        octaveLine: '#334155', beyondClip: 'rgba(0,0,0,0.45)', gridBar: '#64748b', gridBeat: '#334155', gridSub: '#222b3d',
        noteSel: '#ffffff', keyDrumBg: '#1e293b', keyWhite: '#e2e8f0', keyBlack: '#0f172a', keyLine: '#475569', keyTextDrum: '#e2e8f0', keyText: '#0f172a',
        playhead: '#f43f5e', waveBg: '#121826', specBg: '#0f1420', specGrid: '#2a3348', specText: '#64748b', specLine: '#7dd3fc',
        stereoBg: 'rgba(15,20,32,.35)', stereoDot: '#a7f3d0',
      };
    }
    if (studioTheme === 'daylight') {
      return {
        rulerBg: '#e4e8f0', barTick: '#7e889b', beatTick: '#b9c2d1', barText: '#262e3d',
        loopOn: 'rgba(217, 119, 6, 0.78)', loopOff: 'rgba(100, 116, 139, 0.32)', sel: 'rgba(14, 116, 144, 0.55)', marker: '#be185d',
        rollBg: '#f4f6f9', rowEven: '#f7f8fb', rowOdd: '#edf0f5', rowWhite: '#f8fafc', rowBlack: '#eaeef4',
        octaveLine: '#c2cbd9', beyondClip: 'rgba(203, 213, 225, 0.55)', gridBar: '#98a3b5', gridBeat: '#c9d1de', gridSub: '#e2e7f0',
        noteSel: '#111827', keyDrumBg: '#e2e8f0', keyWhite: '#ffffff', keyBlack: '#2b3445', keyLine: '#cbd5e1', keyTextDrum: '#1e293b', keyText: '#1e293b',
        playhead: '#d9384a', waveBg: '#eef1f6', specBg: '#f1f4f9', specGrid: '#cfd7e3', specText: '#475569', specLine: '#0e7490',
        stereoBg: 'rgba(241,244,249,.45)', stereoDot: '#0e7490',
      };
    }
    if (studioTheme === 'midnight') {
      return {
        rulerBg: '#0e121a', barTick: '#465269', beatTick: '#242c3c', barText: '#b5c1d4',
        loopOn: 'rgba(230, 169, 82, 0.85)', loopOff: 'rgba(139, 150, 169, 0.28)', sel: 'rgba(103, 167, 232, 0.65)', marker: '#e879a8',
        rollBg: '#0a0d13', rowEven: '#121722', rowOdd: '#0e121b', rowWhite: '#121722', rowBlack: '#0c1018',
        octaveLine: '#273145', beyondClip: 'rgba(0,0,0,0.52)', gridBar: '#39455e', gridBeat: '#222b3d', gridSub: '#161d29',
        noteSel: '#ffffff', keyDrumBg: '#161d2b', keyWhite: '#cbd5e1', keyBlack: '#141923', keyLine: '#404b61', keyTextDrum: '#e2e8f0', keyText: '#0f172a',
        playhead: '#e55365', waveBg: '#0b0f16', specBg: '#0b0f16', specGrid: '#222b3d', specText: '#7c8ba1', specLine: '#67a7e8',
        stereoBg: 'rgba(11,15,22,.4)', stereoDot: '#72d9b0',
      };
    }
    return {
      rulerBg: '#181c24', barTick: '#4c5567', beatTick: '#2b313f', barText: '#b8c2d2',
      loopOn: 'rgba(230, 169, 82, 0.85)', loopOff: 'rgba(143, 153, 170, 0.3)', sel: 'rgba(88, 184, 214, 0.65)', marker: '#e56b96',
      rollBg: '#12151b', rowEven: '#191e27', rowOdd: '#141820', rowWhite: '#191e27', rowBlack: '#13171e',
      octaveLine: '#2f3747', beyondClip: 'rgba(0,0,0,0.45)', gridBar: '#3f485b', gridBeat: '#282f3c', gridSub: '#1d222c',
      noteSel: '#ffffff', keyDrumBg: '#1d222c', keyWhite: '#d5dbe5', keyBlack: '#1b202a', keyLine: '#4a5365', keyTextDrum: '#e6eaf0', keyText: '#141820',
      playhead: '#e55365', waveBg: '#12151b', specBg: '#12151b', specGrid: '#282f3c', specText: '#8591a4', specLine: '#58b8d6',
      stereoBg: 'rgba(18,21,27,.4)', stereoDot: '#68d3a8',
    };
  }
  let TRACK_H = COARSE ? 142 : 110;
  let HEAD_W = 200;
  let compactHeads = false;
  const ROW_H = COARSE ? 22 : 14;
  let KEYS_W = 80;
  const DOUBLE_TAP_MS = 350;
  const LOOKAHEAD = 0.15;
  // Notes played on a drum track from a piano keyboard: one drum per pitch class,
  // drums on white keys, cymbals/aux on black keys. GM drum keys (from pads) pass through.
  const DRUM_LAYOUT = [36, 37, 38, 39, 42, 41, 46, 47, 56, 48, 51, 49];
  const STORAGE_DB = 'classroomos-music-lab-daw';

  // ── State ────────────────────────────────────────────────────────────────
  let project = defaultProject();
  const buffers = new Map();          // id → { buffer: AudioBuffer, name, peaks }
  const ui = {
    pxPerBeat: 28, snap: 1, playhead: 0, selTrack: null, selClip: null,
    auto: new Map(), chord: 'single', arp: 'up', qStrength: 100, swing: 0, selNotes: new Set(), rollGrid: 0.25, noteLen: 0.25, rollPx: 72, follow: true, menu: null,
    tab: quConsole ? 'mix' : 'tools', mixBank: 'main', rollTool: 'draw', playOct: 4, playTrack: null, timeSelection: null,
  };
  const history = { undo: [], redo: [], last: '' };
  const audio = { ctx: null, mix: null, meter: null, meterData: null };
  const audioHealthState = { captureDroppedFrames: 0, deviceChanged: false };
  const transport = {
    playing: false, recording: false, segs: [], schedBeat: 0, timer: null,
    gates: new Map(), voices: new Set(), sources: new Set(), startBeat: 0,
    recStart: 0, take: null,
  };
  const monitorVoices = new Set();
  const live = new Map();             // pitch → live monitoring voice
  const mic = { stream: null, source: null, splitter: null, input: null, route: null, node: null, sink: null, analyser: null, monitor: null, monitorOn: false, chunks: [], capturing: false };
  const liveTake = { peaks: [], lastDraw: 0 };

  function defaultProject() {
    return ProjectModel.create();
  }
  function makeTrack(kind, name, instrument, colorIndex) {
    return ProjectModel.makeTrack(kind, name, instrument, colorIndex);
  }
  function uid() { return Math.random().toString(36).slice(2, 10); }

  // ── Helpers ──────────────────────────────────────────────────────────────
  const spb = () => Core.secondsPerBeat(project);
  const barBeats = () => Core.barBeats(project);
  const clickStep = () => 4 / project.sig[1];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const snapTo = (beat, grid) => (grid > 0 ? Math.round(beat / grid) * grid : beat);

  // ── Key, scale and chord helpers (piano roll) ──
  const SCALES = { chromatic: [0,1,2,3,4,5,6,7,8,9,10,11], major: [0,2,4,5,7,9,11], minor: [0,2,3,5,7,8,10], dorian: [0,2,3,5,7,9,10], mixolydian: [0,2,4,5,7,9,10], 'major pentatonic': [0,2,4,7,9], 'minor pentatonic': [0,3,5,7,10], blues: [0,3,5,6,7,10], 'harmonic minor': [0,2,3,5,7,8,11] };
  const CHORDS = { single: 'Single note', triad: 'Triad (in key)', seventh: 'Seventh (in key)', power: 'Power (1–5–8)', octave: 'Octave' };
  function scaleSet() { const k = project.key || {}; return new Set((SCALES[k.scale] || SCALES.chromatic).map((x) => (x + (k.root || 0)) % 12)); }
  function inScale(pitch) { return scaleSet().has(((pitch % 12) + 12) % 12); }
  // Nearest in-scale pitch (ties go down), only while "snap to scale" is on.
  function fitPitch(pitch, force) {
    if (!force && !project.key?.snap) return pitch;
    for (let d = 0; d < 12; d++) { if (inScale(pitch - d)) return pitch - d; if (inScale(pitch + d)) return pitch + d; }
    return pitch;
  }
  // Stacks scale steps above the root (diatonic thirds in the current key).
  function chordPitches(root, kind) {
    if (kind === 'power') return [root, root + 7, root + 12];
    if (kind === 'octave') return [root, root + 12];
    if (kind !== 'triad' && kind !== 'seventh') return [root];
    const set = scaleSet(), useScale = (project.key?.scale || 'chromatic') !== 'chromatic';
    if (!useScale) return kind === 'triad' ? [root, root + 4, root + 7] : [root, root + 4, root + 7, root + 10];
    const out = [root];
    let p = root;
    for (let n = 1; n < (kind === 'triad' ? 3 : 4); n++) { let skipped = 0; while (skipped < 2) { p++; if (set.has(((p % 12) + 12) % 12)) skipped++; } out.push(p); }
    return out;
  }
  const floorTo = (beat, grid) => (grid > 0 ? Math.floor(beat / grid + 1e-9) * grid : beat);
  const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const noteLabel = (p) => NOTE_NAMES[p % 12] + (Math.floor(p / 12) - 1);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function findTrack(id) { return project.tracks.find((t) => t.id === id) || null; }
  function findClip(id) {
    for (const t of project.tracks) for (const c of t.clips) if (c.id === id) return { track: t, clip: c };
    return null;
  }
  function clipBeats(clip) { return Core.clipBeats(project, clip); }
  function clipEnd(clip) { return Core.clipEnd(project, clip); }
  function songEnd() { return Core.songEnd(project); }
  function audible(track) { return Core.audible(project, track); }
  function snapGrid() { return ui.snap === 'bar' ? barBeats() : ui.snap; }

  function formatPos(beat) {
    if (beat < 0) return '−' + Math.ceil(-beat / clickStep());
    const bar = Math.floor(beat / barBeats() + 1e-9);
    const inBar = beat - bar * barBeats();
    const b = Math.floor(inBar / clickStep() + 1e-9);
    const sixteenth = Math.floor((inBar - b * clickStep()) / 0.25 + 1e-9);
    return `${bar + 1}.${b + 1}.${sixteenth + 1}`;
  }
  function formatTime(sec) {
    sec = Math.round(Math.max(0, sec) * 10) / 10;
    const m = Math.floor(sec / 60);
    return `${m}:${(sec - m * 60).toFixed(1).padStart(4, '0')}`;
  }
  function cursorBeat(beat) {
    return Math.abs(beat * 4 - Math.round(beat * 4)) < 1e-5 ? formatPos(beat) : `beat ${(beat + 1).toFixed(2)}`;
  }

  // ── Audio context + mixer ────────────────────────────────────────────────
  // Load only after an audio gesture; oscillator voices cover loading or unavailable recordings.
  function prepareSamples(c, tracks) {
    return window.MusicSynth.prepare(c, tracks.filter(t => t.kind === 'instrument' && t.instrument !== 'drums')
      .map(t => ({ instrument: t.instrument })));
  }

  function ctx() {
    if (!audio.ctx) {
      audio.ctx = AudioRuntime.createContext(window.MusicLabAudio);
      window.MusicLabCompressor?.prepare(audio.ctx);
      window.MusicLabReverb?.prepare(audio.ctx);
      const out = AudioRuntime.outputFor(audio.ctx, window.MusicLabAudio);
      audio.mix = createMixer(audio.ctx, out);
      audio.meter = audio.ctx.createAnalyser();
      audio.meter.fftSize = 1024;
      audio.meterData = new Float32Array(audio.meter.fftSize);
      audio.mix.master.connect(audio.meter);
      // Analysis taps for the Mix tab: spectrum (mono sum) and left/right for stereo correlation.
      audio.spec = audio.ctx.createAnalyser(); audio.spec.fftSize = 4096; audio.spec.smoothingTimeConstant = 0.8;
      audio.mix.master.connect(audio.spec);
      const split = audio.ctx.createChannelSplitter(2);
      audio.anL = audio.ctx.createAnalyser(); audio.anR = audio.ctx.createAnalyser(); audio.anL.fftSize = audio.anR.fftSize = 2048;
      audio.mix.master.connect(split); split.connect(audio.anL, 0); split.connect(audio.anR, 1);
      watchInterruptions(audio.ctx);
      diagnostics?.record('audio-context-created', 'notice', AudioRuntime.facts(audio.ctx));
      queueMicrotask(() => refreshAudioHealth());
      applyMix();
      void prepareSamples(audio.ctx, project.tracks);
    }
    setAudioSession();
    if (audio.ctx.state !== 'running') audio.ctx.resume();
    return audio.ctx;
  }

  // Safari (iOS 16.4+): "playback" keeps the studio audible with the ring/silent
  // switch on; "play-and-record" while the mic is open stops iPhone routing the
  // song to the quiet earpiece speaker.
  function setAudioSession() {
    const session = navigator.audioSession;
    if (!session) return;
    const want = mic.stream ? 'play-and-record' : 'playback';
    try { if (session.type !== want) session.type = want; } catch (_e) { /* read-only in some builds */ }
  }

  // A phone call, Siri or switching apps interrupts Web Audio on iOS. Stop the
  // transport cleanly instead of leaving the playhead running over silence.
  function watchInterruptions(c) {
    let wasRunning = c.state === 'running';
    c.addEventListener('statechange', () => {
      if (c.state === 'running') { wasRunning = true; refreshAudioHealth(); return; }
      if (!wasRunning) return;
      wasRunning = false;
      if (transport.playing) {
        pause();
        status('Audio was interrupted (a call, Siri or another app). Press ▶ to carry on.');
      }
      refreshAudioHealth();
    });
  }

  function createMixer(c, dest) {
    const master = c.createGain();
    master.gain.value = project.masterVolume;
    const monitor = c.createGain(), monitorNormal = c.createGain();
    monitorNormal.gain.value = (project.patchConnections || []).some(e => e.to === 'monitor') ? 0 : 1;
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
    returns.forEach((r,i) => { r.normal.gain.value = (project.patchConnections || []).some(e => e.from === 'return'+i) ? 0 : 1; r.out.connect(r.normal); r.normal.connect(master); });
    // A return's effect is only built once some track sends to it (a reverb costs CPU even when silent).
    function syncReturns(list, tracks) {
      list.forEach((ret, i) => {
        const r = returns[i], def = window.AudioEffects.registry[ret.type];
        const used = (tracks || []).some((t) => (t.sends?.[i] || 0) > 0) || (project.patchConnections || []).some(e => e.to === 'aux'+i);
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
        insertNormal.gain.value = (project.patchConnections || []).some(e => e.to === track.id+'@return') ? 0 : 1;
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
        }
        strips.set(track.id, s);
        applyStrip(s, track, c.currentTime, true);
      }
      const signature = JSON.stringify(track.effects || []);
      if (signature !== s.signature) {
        s.inserts.disconnect(); s.effects.forEach(e => e.dispose());
        const chain = PluginHost.createChain(c, s.inserts, track.effects, window.AudioEffects.registry, window.AudioEffects.parameters, {isPatched:index => (project.patchConnections || []).some(e => e.to === track.id+'@fx'+index+'-in')});
        s.effects = chain.instances; s.effectPorts = chain.ports;
        chain.output.connect(s.gain); s.signature = signature;
        chain.missing.forEach(type => diagnostics?.record('plugin-missing', 'warning', { type, trackId: track.id }));
        chain.failed.forEach(failure => diagnostics?.record('plugin-failed', 'warning', { ...failure, trackId: track.id }));
      }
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

  function applyMix() {
    if (!audio.mix) return;
    const now = audio.ctx.currentTime;
    audio.mix.master.gain.setTargetAtTime(project.masterVolume, now, 0.02);
    audio.mix.setLowLatency(project.audioSettings?.latencyMode === 'low');
    audio.mix.syncReturns(project.returns || [], project.tracks);
    audio.mix.patchRack?.sync(project);
    project.tracks.forEach((t) => {
      const s = audio.mix.strip(t);
      s.sends.forEach((g, i) => g.gain.setTargetAtTime(t.sends?.[i] || 0, now, 0.02));
      s.muteGain.gain.setTargetAtTime(audible(t) ? 1 : 0, now, 0.02);
      // An automated parameter follows its lane: leave it alone while the transport plays it.
      const auto = t.automation || {};
      if (!(transport.playing && auto.volume?.length)) s.gain.gain.setTargetAtTime(ProjectModel.automationAt(auto.volume, ui.playhead, t.volume), now, 0.02);
      if (!(transport.playing && auto.pan?.length)) s.pan.pan.setTargetAtTime(ProjectModel.automationAt(auto.pan, ui.playhead, t.pan), now, 0.02);
      applyStrip(s, t, now, false);
    });
  }

  // ── Instruments (assets/js/music-synth.js) ───────────────────────────────
  function startVoice(c, out, instrument, pitch, vel, t, track) {
    const settings = track?.tools?.includes('synthlab') ? track.experienceState?.synthlab || {} : {};
    return window.MusicSynth.startVoice(c, out, instrument, pitch, vel, t, (v) => { transport.voices.delete(v); monitorVoices.delete(v); }, settings);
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
      if (!project.metronome && !counting) continue;
      const inBar = ((k % bar) + bar) % bar;
      clickAt(env.c, env.destFor(null), env.timeOf(k), inBar < 1e-6);
    }
  }

  // ── Transport ────────────────────────────────────────────────────────────
  function gate(trackId) {
    let g = transport.gates.get(trackId);
    if (!g) {
      const c = audio.ctx;
      g = c.createGain();
      if (trackId === 'click') g.connect(audio.mix.master);
      else g.connect(audio.mix.strip(findTrack(trackId) || { id: trackId }).input);
      transport.gates.set(trackId, g);
    }
    return g;
  }

  function liveEnv(seg) {
    return {
      c: audio.ctx,
      timeOf: (beat) => seg.time + (beat - seg.beat) * spb(),
      destFor: (track) => gate(track ? track.id : 'click'),
      stripFor: (track) => audio.mix.strip(track),
      segEnd: seg.end,
      onVoice: (v) => transport.voices.add(v),
      onSource: (s) => transport.sources.add(s),
    };
  }

  function beatAt(time) {
    const segs = transport.segs;
    if (!segs.length) return ui.playhead;
    let seg = segs[0];
    for (const s of segs) if (s.time <= time) seg = s;
    return seg.beat + (time - seg.time) / spb();
  }

  function loopActive() {
    return project.loop.on && !transport.recording && project.loop.end > project.loop.start;
  }

  function play(fromBeat) {
    const c = ctx();
    stopSounds();
    void prepareSamples(c, project.tracks);
    let start = fromBeat === undefined ? ui.playhead : fromBeat;
    if (loopActive() && (start >= project.loop.end || start < project.loop.start - 1e-9)) start = project.loop.start;
    const seg = { beat: start, time: c.currentTime + 0.08, end: loopActive() ? project.loop.end : Infinity };
    transport.segs = [seg];
    transport.schedBeat = start;
    transport.playing = true;
    transport.startBeat = start;
    scheduleAudio(liveEnv(seg), seg.beat, seg.end, project.tracks);
    startTicker(tick, 25);
    tick();
    updateTransportUi();
  }

  // The scheduler runs off a Worker clock: browsers throttle page timers in background
  // tabs (to 1 s, then 1 min), which would starve the lookahead and drop notes.
  let ticker = null;
  function startTicker(fn, ms) {
    stopTicker();
    try {
      const url = URL.createObjectURL(new Blob([`setInterval(function(){postMessage(0)},${ms})`], { type: 'text/javascript' }));
      const worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = fn;
      ticker = { worker };
    } catch (_e) {
      ticker = { id: setInterval(fn, ms) };
    }
  }
  function stopTicker() {
    if (!ticker) return;
    if (ticker.worker) ticker.worker.terminate(); else clearInterval(ticker.id);
    ticker = null;
  }

  function tick() {
    const c = audio.ctx;
    const horizon = c.currentTime + LOOKAHEAD;
    for (let guard = 0; guard < 8; guard++) {
      const seg = transport.segs[transport.segs.length - 1];
      const segEndTime = seg.time + (seg.end - seg.beat) * spb();
      const winEndTime = Math.min(horizon, segEndTime);
      const winEndBeat = seg.beat + (winEndTime - seg.time) / spb();
      if (winEndBeat > transport.schedBeat) {
        const env = liveEnv(seg);
        scheduleNotes(env, transport.schedBeat, winEndBeat, project.tracks);
        scheduleClicks(env, transport.schedBeat, winEndBeat);
        transport.schedBeat = winEndBeat;
      }
      if (Number.isFinite(seg.end) && segEndTime <= horizon) {
        const next = { beat: project.loop.start, time: segEndTime, end: project.loop.end };
        transport.segs.push(next);
        if (transport.segs.length > 3) transport.segs.shift();
        transport.schedBeat = next.beat;
        scheduleAudio(liveEnv(next), next.beat, next.end, project.tracks);
        continue;
      }
      break;
    }
    if (transport.recording && beatAt(c.currentTime) >= transport.punchEnd) { pause(transport.punchEnd); status('Punched out at the loop end. Undo removes the take; the clip editor switches takes.'); return; }
    // Stop at the end of the song (unless playing past it on purpose, e.g. with the click).
    const end = songEnd();
    if (!transport.recording && !Number.isFinite(transport.segs[transport.segs.length - 1].end)
      && end > transport.startBeat && beatAt(c.currentTime) > end + 1) pause(end);
  }

  function stopSounds() {
    const c = audio.ctx;
    if (!c) return;
    const now = c.currentTime;
    // Drop pending automation ramps; applyMix() then parks each param at the playhead's value.
    if (audio.mix) audio.mix.strips.forEach((s) => { [s.gain.gain, s.pan.pan].forEach((p) => { const v = p.value; p.cancelScheduledValues(now); p.setValueAtTime(v, now); }); });
    stopTicker();
    transport.voices.forEach((v) => v.kill(now));
    transport.voices.clear();
    transport.sources.forEach((s) => { try { s.stop(now + 0.03); } catch (_e) { /* not started */ } });
    transport.sources.clear();
    transport.gates.forEach((g) => {
      g.gain.setTargetAtTime(0, now, 0.008);
      setTimeout(() => g.disconnect(), 400);
    });
    transport.gates.clear();
  }

  // Stops where it is (or at `at`). Pressing Stop while stopped returns to the start.
  function pause(at) {
    if (!transport.playing) return;
    const c = audio.ctx;
    const pos = at !== undefined ? at : beatAt(c.currentTime);
    stopExperiences();
    stopSounds();
    transport.playing = false;
    const wasRecording = transport.recording;
    if (wasRecording) finishRecording(pos);
    silenceLive();
    transport.recording = false;
    clearLiveTake();
    ui.playhead = Math.max(0, pos);
    transport.segs = [];
    applyMix();
    updateTransportUi();
    drawPlayhead();
  }

  function stop() {
    if (recordPending && !transport.playing) { ++armRequest; releaseMic(); status('Recording preparation cancelled.'); return; }
    if (transport.playing) pause();
    else setPlayhead(project.loop.on ? project.loop.start : 0);
  }

  function togglePlay() {
    if (transport.playing) pause();
    else play();
  }

  function restartIfPlaying() {
    if (!transport.playing || transport.recording) return;
    const pos = beatAt(audio.ctx.currentTime);
    play(Math.max(0, pos));
  }

  function setPlayhead(beat) {
    ui.playhead = Math.max(0, beat);
    if (transport.playing && !transport.recording) play(ui.playhead);
    drawPlayhead();
    updateLcd();
  }

  // ── Recording ────────────────────────────────────────────────────────────
  function armedTrack() { return project.tracks.find((t) => t.armed) || null; }

  let armRequest = 0, armPending = null, recordPending = false, finishingTake = false;
  function silenceLive() {
    if (audio.ctx) monitorVoices.forEach(v => v.kill(audio.ctx.currentTime));
    monitorVoices.clear(); live.clear(); sustained.clear(); controller.sustain = false;
    fingers.forEach((_, id) => fingerOff(id));
  }
  async function record() {
    if (recordPending || finishingTake) { status('Wait for the microphone or previous take to finish.'); return; }
    recordPending = true;
    try { await beginRecording(); } finally { recordPending = false; updateTransportUi(); }
  }
  async function beginRecording() {
    if (transport.recording) { pause(); return; }
    if (armPending) {
      // Record may be pressed while permission or the worklet is still loading.
      // Let that arm operation finish before starting another one.
      const request = armRequest;
      await armPending;
      if (request !== armRequest || !armedTrack()) return;
    }
    let track = armedTrack();
    if (!track) {
      track = (ui.tab === 'play' && playTarget()) || findTrack(ui.selTrack) || project.tracks.find((t) => t.kind === 'instrument');
      if (!track) { status('Add a track first, then press record.'); return; }
      await setArmed(track, true);
      if (!track.armed) return;
    }
    if (track.kind === 'audio' && !mic.node) { status('Microphone is not ready.'); return; }
    if (transport.playing) pause();
    stopExperiences();
    silenceLive();
    transport.recording = true;
    // Punch: record only between the loop markers, with the count-in bar as pre-roll.
    const L = project.loop, punching = project.punch && L.end > L.start;
    transport.recStart = punching ? L.start : ui.playhead;
    transport.punchEnd = punching ? L.end : Infinity;
    transport.take = { track: track.id, notes: [], open: new Map() };
    liveTake.peaks = [];
    const pre = project.countIn || punching ? barBeats() : 0;
    if (track.kind === 'audio') {
      mic.chunks = [];
      mic.capturing = true;
      mic.node.port.postMessage('start');
    }
    play(transport.recStart - pre);
    renderTracks();
    if (project.loop.on && !punching) status('Loop playback is suspended during this linear take.');
    status(track.kind === 'audio'
      ? `Recording audio on “${track.name}”${pre ? ' after a one-bar count-in' : ''}… press Stop or Space to finish.`
      : `Recording on “${track.name}”${pre ? ' after a one-bar count-in' : ''}. Play the keyboard, QWERTY keys or a MIDI device.`);
  }

  function finishRecording(stopBeat) {
    const take = transport.take;
    transport.take = null;
    const track = take && findTrack(take.track);
    if (!track) return;
    if (track.kind === 'audio') { finishAudioTake(track, stopBeat); return; }
    take.open.forEach((on, pitch) => {
      take.notes.push({ pitch: on.key, start: on.beat, duration: Math.max(0.05, stopBeat - on.beat), velocity: on.vel });
    });
    if (!take.notes.length) { status('Nothing was played, so no clip was made.'); return; }
    const first = Math.min(transport.recStart, ...take.notes.map((n) => n.start));
    const last = Math.max(stopBeat, ...take.notes.map((n) => n.start + n.duration));
    const start = Math.max(0, floorTo(first, barBeats()));
    const clip = {
      id: uid(), type: 'midi', name: track.name + ' take', start,
      length: Math.max(barBeats(), Math.ceil((last - start) / barBeats() - 1e-9) * barBeats()),
      notes: take.notes.map((n) => ({ ...n, start: Math.max(0, n.start - start) })),
    };
    newTake(track, clip);
    select(track.id, clip.id);
    commit();
    status(`Recorded ${clip.notes.length} note${clip.notes.length === 1 ? '' : 's'}. Tidy the timing with Quantize in the editor below.`);
  }

  // Takes (comping): a new take plays over the region and older overlapping takes go quiet
  // but stay, so the clip editor can switch between them.
  const overlaps = (a, b) => a.type === b.type && a.start < clipEnd(b) - 1e-6 && b.start < clipEnd(a) - 1e-6;
  function newTake(track, clip) {
    const older = track.clips.filter((c) => overlaps(c, clip) && !c.muted);
    older.forEach((c) => { c.muted = true; });
    const n = track.clips.filter((c) => overlaps(c, clip)).length + 1;
    if (n > 1) clip.name = `${track.name} take ${n}`;
    track.clips.push(clip);
  }
  function takeGroup(track, clip) {
    return track.clips.filter((c) => c === clip || overlaps(c, clip)).sort((a, b) => track.clips.indexOf(a) - track.clips.indexOf(b));
  }
  function activateTake(track, clip) {
    takeGroup(track, clip).forEach((c) => { c.muted = c !== clip; });
  }

  async function finishAudioTake(track, stopBeat) {
    finishingTake = true;
    updateTransportUi();
    const firstSeg = transport.segs[0];
    const recStart = transport.recStart;
    const recorder = mic.node;
    const inputLatency = AudioRuntime.inputLatencySeconds(mic.stream, project.audioSettings?.inputLatencyMs);
    await new Promise(resolve => { mic.stopped = resolve; recorder.port.postMessage('stop'); });
    mic.capturing = false;
    const chunks = mic.chunks;
    mic.chunks = [];
    clearLiveTake();
    finishingTake = false;
    if (!armedTrack() || armedTrack().kind !== 'audio') releaseMic();
    updateTransportUi();
    if (!chunks.length) { status('No audio came in from the microphone.'); return; }
    const capture = AudioRuntime.captureFrames(chunks);
    const droppedFrames = capture.droppedFrames;
    audioHealthState.captureDroppedFrames = droppedFrames;
    const c = audio.ctx, sr = c.sampleRate;
    const buffer = new AudioBuffer({ length: capture.length, numberOfChannels: capture.channelCount, sampleRate: sr });
    AudioRuntime.captureFrames(chunks, Array.from({ length: capture.channelCount }, (_, channel) => buffer.getChannelData(channel)));
    // Place the captured frame against the same AudioContext clock as playback.
    // Reported device latency is an estimate; the user can trim the remainder.
    const seg = firstSeg || { beat: recStart, time: chunks[0].frame / sr };
    const recStartTime = seg.time + (recStart - seg.beat) * spb();
    const { start, offset, duration } = AudioRuntime.recordingPlacement({
      firstFrame: chunks[0].frame, sampleRate: sr, recordTime: recStartTime,
      recordBeat: recStart, stopBeat, secondsPerBeat: spb(), bufferDuration: buffer.duration,
      outputLatency: AudioRuntime.latencySeconds(c), inputLatency,
      trimMs: project.audioSettings?.recordingTrimMs,
    });
    if (duration < 0.1) { status('That take was too short to keep.'); return; }
    const id = addBuffer(buffer, `${track.name} take`, null, { sourceSampleRate: sr, sourceKind: 'recording' });
    const clip = { id: uid(), type: 'audio', name: `${track.name} take`, bufferId: id, start, offset, duration, gain: 1 };
    newTake(track, clip);
    select(track.id, clip.id);
    commit();
    status(`Recorded ${duration.toFixed(1)} s of audio on “${track.name}”.${droppedFrames ? ' Check audio: some input frames were missed.' : ''}`);
    refreshAudioHealth();
  }

  function setArmed(track, on) {
    const pending = prepareArmedTrack(track, on).finally(() => {
      if (armPending === pending) armPending = null;
    });
    armPending = pending;
    return pending;
  }

  async function prepareArmedTrack(track, on) {
    if (transport.recording || finishingTake) { status('Finish the current take before changing the armed channel.'); return; }
    if (on && track.kind === 'instrument' && !hasInstrumentExperience(track)) { status('Add an instrument experience to this channel before arming it.'); return; }
    const request = ++armRequest;
    silenceLive();
    project.tracks.forEach((t) => { if (t !== track) t.armed = false; });
    if (on && track.kind === 'audio') {
      const ok = await ensureMic();
      if (request !== armRequest || !findTrack(track.id)) { if (!armedTrack() || armedTrack().kind !== 'audio') releaseMic(); return; }
      if (!ok) on = false;
    }
    if (on && track.kind === 'instrument') void prepareSamples(ctx(), [track]);
    track.armed = on;
    window.dispatchEvent(new Event('music-patch-update'));
    if (!project.tracks.some((t) => t.armed && t.kind === 'audio')) releaseMic();
    else connectMicMonitor();
    setAudioSession();
    renderTracks();
    renderDock();
    updateInputUi();
    if (on) {
      status(track.kind === 'audio'
        ? `“${track.name}” is armed. Press Record in the master transport to begin. The channel’s Arm button only arms or disarms it.`
        : `“${track.name}” is armed: the keyboard, QWERTY keys and MIDI now play its ${INSTRUMENTS[track.instrument]}. Press ⏺ to record.`);
    } else if (!on && track.kind === 'audio') {
      status(`“${track.name}” is not armed. Arm prepares the microphone; Record in the master transport begins a take.`);
    }
  }

  let micPending = null;
  function ensureMic() {
    if (!micPending) micPending = openMic().finally(() => { micPending = null; });
    return micPending;
  }
  async function openMic() {
    if (mic.node) return true;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.AudioWorkletNode) {
      status(window.isSecureContext === false
        ? 'Recording needs a secure (https) page. Open the class site address, not a local file.'
        : 'This browser cannot record audio. Update iOS/iPadOS, or try Safari, Chrome, Edge or Firefox.');
      return false;
    }
    const c = ctx();
    try {
      mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, latency: { ideal: 0.01 } } });
      await c.audioWorklet.addModule(WORKLET_URL);
    } catch (err) {
      releaseMic();
      status(err && err.name === 'NotAllowedError'
        ? 'Microphone permission was blocked. Allow it in the address bar, then arm the track again.'
        : 'No microphone was found.');
      refreshAudioHealth();
      return false;
    }
    mic.source = c.createMediaStreamSource(mic.stream);
    mic.node = new AudioWorkletNode(c, 'daw-recorder', { numberOfOutputs: 1, outputChannelCount: [1] });
    mic.node.port.onmessage = (e) => {
      if (e.data.stopped) { mic.stopped?.(); mic.stopped = null; }
      else if (mic.capturing) { mic.chunks.push(e.data); captureLivePeak(e.data); }
    };
    mic.sink = c.createGain();
    mic.sink.gain.value = 0;
    mic.analyser = c.createAnalyser();
    mic.analyser.fftSize = 1024;
    mic.node.connect(mic.sink);
    mic.sink.connect(c.destination);
    configureMicInput();
    refreshAudioHealth();
    return true;
  }

  function configureMicInput() {
    if (!mic.source || !mic.node) return;
    mic.source.disconnect();
    mic.splitter?.disconnect();
    mic.input?.disconnect();
    mic.monitor?.disconnect();
    mic.monitor = null;
    const mode = project.audioSettings?.inputChannel || 'mono1';
    if (mode === 'stereo') {
      mic.route = mic.source;
    } else {
      mic.splitter ||= audio.ctx.createChannelSplitter(2);
      mic.input ||= audio.ctx.createGain();
      mic.source.connect(mic.splitter);
      mic.splitter.connect(mic.input, mode === 'mono2' ? 1 : 0);
      mic.route = mic.input;
    }
    mic.route.connect(mic.node);
    mic.route.connect(mic.analyser);
    connectMicMonitor();
  }

  function releaseMic() {
    if (mic.capturing) return;
    if (mic.stream) mic.stream.getTracks().forEach((t) => t.stop());
    [mic.source, mic.splitter, mic.input, mic.node, mic.sink, mic.analyser, mic.monitor].forEach((n) => { if (n) n.disconnect(); });
    Object.assign(mic, { stream: null, source: null, splitter: null, input: null, route: null, node: null, sink: null, analyser: null, monitor: null, monitorOn: false });
    const level = root.querySelector('[data-ref="input-level"]'), meter = root.querySelector('[data-ref="input-meter"]');
    if (level) level.setAttribute('aria-valuenow', '0');
    if (meter) meter.style.transform = 'scaleX(0)';
    updateInputUi();
    refreshAudioHealth();
  }

  function connectMicMonitor() {
    if (mic.route && mic.monitor) mic.route.disconnect(mic.monitor);
    mic.monitor?.disconnect();
    mic.monitor = null;
    const track = armedTrack();
    if (!mic.route || !track || track.kind !== 'audio' || !mic.monitorOn) { updateInputUi(); return; }
    mic.monitor = audio.ctx.createGain();
    mic.monitor.gain.value = 1;
    mic.route.connect(mic.monitor);
    mic.monitor.connect(audio.mix.strip(track).input);
    updateInputUi();
  }

  function captureLivePeak(block) {
    const channels = block.channels;
    if (!channels?.length) return;
    const seg = transport.segs[0];
    if (!seg) return;
    const startTime = seg.time + (transport.recStart - seg.beat) * spb();
    if (block.frame / audio.ctx.sampleRate < startTime) return;
    let peak = 0;
    for (const channel of channels) for (let i = 0; i < channel.length; i += 4) peak = Math.max(peak, Math.abs(channel[i]));
    const bucket = Math.floor((block.frame / audio.ctx.sampleRate - startTime) / 0.025);
    liveTake.peaks[bucket] = Math.max(liveTake.peaks[bucket] || 0, peak);
  }

  function clearLiveTake() {
    liveTake.peaks = [];
    root.querySelector('.daw-live-take')?.remove();
  }

  // Keyboard / MIDI input from music-lab.js. Returns true when the studio is
  // playing the note (so Music Lab stays silent and the sounds don't double up).
  function noteOn(pitch, velocity, gmDrum, eventTimeMs) {
    const track = armedTrack();
    if (!track || track.kind !== 'instrument' || !hasInstrumentExperience(track)) return false;
    const c = ctx();
    const vel = velocity === undefined ? 0.8 : velocity;
    let key = pitch;
    if (track.instrument === 'drums') {
      key = (gmDrum || pitch < 48) && IO.DRUM_LABELS[pitch] ? pitch : DRUM_LAYOUT[pitch % 12];
      drumHit(c, audio.mix.strip(track).input, key, vel, c.currentTime, track);
    } else {
      if (live.has(pitch)) live.get(pitch).release(c.currentTime);
      sustained.delete(pitch);
      const voice=startVoice(c, audio.mix.strip(track).input, track.instrument, pitch, vel, c.currentTime, track);
      monitorVoices.add(voice);live.set(pitch,voice);
      if (controller.bend) voice.glide(pitch + controller.bend * BEND_RANGE, c.currentTime, 0.001);
      attachModulation(c, voice);
    }
    const take = transport.take;
    if (transport.recording && take && take.track === track.id) {
      let beat = heardBeat(c, eventTimeMs);
      // A note a touch early for the downbeat still belongs to the take.
      if (beat < transport.recStart && beat > transport.recStart - 0.5) beat = transport.recStart;
      if (beat >= transport.recStart) {
        if (take.open.has(pitch)) closeTakeNote(pitch, beat);
        take.open.set(pitch, { beat, vel, key });
      }
    }
    return true;
  }

  // The song position the player was hearing when the key went down. Audio reaches the speakers
  // base + output latency after the context clock, so a key hit "on the beat" is that much
  // behind the clock; without this correction recorded MIDI lands late.
  function heardBeat(c, eventTimeMs) {
    const trim = (Number(project.audioSettings?.recordingTrimMs) || 0) / 1000;
    return beatAt(AudioRuntime.eventContextTime(c, eventTimeMs, performance.now()) - AudioRuntime.latencySeconds(c) - trim);
  }

  function closeTakeNote(pitch, beat) {
    const take = transport.take, on = take.open.get(pitch);
    take.open.delete(pitch);
    take.notes.push({ pitch: on.key, start: on.beat, duration: Math.max(0.05, beat - on.beat), velocity: on.vel });
  }

  // ── MIDI controllers: sustain pedal (CC64), pitch bend, mod wheel (CC1) ──
  const BEND_RANGE = 2;   // semitones, the General MIDI default
  const controller = { sustain: false, bend: 0, mod: 0, lfo: null, depth: null };
  const sustained = new Map();   // pitch → eventTimeMs of the key release held by the pedal
  function modLfo(c) {
    if (!controller.lfo || controller.lfo.context !== c) {
      controller.lfo = c.createOscillator(); controller.lfo.frequency.value = 5.5;
      controller.depth = c.createGain(); controller.depth.gain.value = controller.mod * 50;
      controller.lfo.connect(controller.depth); controller.lfo.start();
    }
    return controller.depth;
  }
  function attachModulation(c, voice) {
    const depth = modLfo(c);
    (voice.sources || []).forEach((s) => { if (s.detune && !s.fixed) depth.connect(s.detune); });
  }
  function controlChange(cc, value, eventTimeMs) {
    if (cc === 64) {
      const down = value >= 0.5;
      if (down === controller.sustain) return;
      controller.sustain = down;
      if (!down) { const held = [...sustained]; sustained.clear(); held.forEach(([pitch]) => noteOff(pitch, eventTimeMs)); }
    } else if (cc === 1) {
      controller.mod = value;
      if (controller.depth && audio.ctx) controller.depth.gain.setTargetAtTime(value * 50, audio.ctx.currentTime, 0.02);
    }
  }
  function pitchBend(amount, _eventTimeMs) {
    controller.bend = Math.max(-1, Math.min(1, amount));
    if (!audio.ctx) return;
    const t = audio.ctx.currentTime;
    live.forEach((voice, pitch) => voice.glide(pitch + controller.bend * BEND_RANGE, t, 0.004));
  }

  function noteOff(pitch, eventTimeMs) {
    if (controller.sustain && live.has(pitch)) { sustained.set(pitch, eventTimeMs); return; }
    const voice = live.get(pitch);
    if (voice && audio.ctx) { voice.release(audio.ctx.currentTime); live.delete(pitch); }
    const take = transport.take;
    if (transport.recording && take && take.open.has(pitch)) closeTakeNote(pitch, heardBeat(audio.ctx, eventTimeMs));
  }

  function drumPad(name) {
    const track = armedTrack();
    if (!track || track.kind !== 'instrument' || track.instrument !== 'drums') return false;
    const voice = (window.DrumEngine && window.DrumEngine.aliases[name]) || name;
    const key = IO.DRUM_KEYS[voice] || IO.DRUM_KEYS.perc;
    noteOn(key, 0.85, true);
    setTimeout(() => noteOff(key), 120);
    return true;
  }

  // ── Buffers ──────────────────────────────────────────────────────────────
  function addBuffer(buffer, name, id, metadata = {}) {
    id = id || uid();
    buffers.set(id, { buffer, name, peaks: computePeaks(buffer), sourceSampleRate: Number(metadata.sourceSampleRate) || buffer.sampleRate, sourceKind: metadata.sourceKind || 'unknown' });
    return id;
  }
  function computePeaks(buffer) {
    const step = 256, n = Math.ceil(buffer.length / step), peaks = new Float32Array(n);
    for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
      const d = buffer.getChannelData(ch);
      for (let i = 0; i < n; i++) {
        let m = peaks[i];
        const end = Math.min(d.length, (i + 1) * step);
        for (let j = i * step; j < end; j++) { const v = Math.abs(d[j]); if (v > m) m = v; }
        peaks[i] = m;
      }
    }
    return { step, data: peaks, rate: buffer.sampleRate };
  }

  // ── History + autosave ───────────────────────────────────────────────────
  function snapshot() { return ProjectModel.stringify(project); }
  function commit() {
    if (window.MusicPatchRouting && project.patchConnections?.length) {
      const {outputs,inputs} = window.MusicPatchRouting.ports(project.tracks,Object.keys(window.AudioEffects.registry));
      project.patchConnections = project.patchConnections.filter(e => outputs.has(e.from) && inputs.has(e.to));
    }
    const now = snapshot();
    if (now === history.last) { render(); return; }
    history.undo.push(history.last);
    if (history.undo.length > 120) history.undo.shift();
    history.redo = [];
    history.last = now;
    render();
    applyMix();
    scheduleSave();
  }
  function restore(json) {
    project = ProjectModel.parse(json);
    ui.timeSelection = null;
    history.last = snapshot();
    const sel = findClip(ui.selClip);
    if (!sel) { ui.selClip = null; ui.selNotes.clear(); }
    else ui.selNotes.forEach((i) => { if (!sel.clip.notes?.[i]) ui.selNotes.delete(i); });
    if (!findTrack(ui.selTrack)) ui.selTrack = null;
    render();
    applyMix();
    scheduleSave();
    restartIfPlaying();
  }
  function undo() {
    if (transport.recording || finishingTake) { status('Finish the take before Undo.'); return; }
    if (!history.undo.length) return;
    history.redo.push(history.last);
    restore(history.undo.pop());
  }
  function redo() {
    if (transport.recording || finishingTake) { status('Finish the take before Redo.'); return; }
    if (!history.redo.length) return;
    history.undo.push(history.last);
    restore(history.redo.pop());
  }

  let saveTimer = null;
  const savedBuffers = new Set();
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveDirty = true;
    saveTimer = setTimeout(runSave, 900);
  }
  let saveDirty = false, saveFailing = false;
  let saveInFlight = Promise.resolve();
  function runSave() {
    clearTimeout(saveTimer);
    if (!saveDirty) return saveInFlight;
    saveDirty = false;
    saveInFlight = saveInFlight.then(() => autosave()).then(() => {
      if (saveFailing) { saveFailing = false; status('Saving works again: your song is stored in this browser.'); }
      root.removeAttribute('data-save-failed');
    }).catch(() => {
      saveDirty = true;
      root.setAttribute('data-save-failed', '');
      if (!saveFailing) status('⚠ This song could not be saved in the browser (storage is full or blocked). Export it (Save/Export) so you do not lose your work.');
      saveFailing = true;
    });
    return saveInFlight;
  }
  // Ask the browser not to evict the saved song when disk space runs low.
  try { navigator.storage?.persist?.(); } catch (_e) { /* optional */ }
  function openDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no indexedDB')); return; }
      const req = indexedDB.open(STORAGE_DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function idb(mode, fn) {
    return openDb().then((db) => new Promise((resolve, reject) => {
      const tx = db.transaction('kv', mode), store = tx.objectStore('kv');
      const out = fn(store);
      tx.oncomplete = () => { db.close(); resolve(out && out.result !== undefined ? out.result : out); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    }));
  }
  function usedBufferIds() {
    const ids = new Set();
    project.tracks.forEach((t) => t.clips.forEach((c) => { if (c.bufferId) ids.add(c.bufferId); }));
    return ids;
  }
  // Buffer ids per undo snapshot, scanned once instead of on every autosave.
  const snapIds = new Map();
  function idsInSnapshot(s) {
    let ids = snapIds.get(s);
    if (!ids) { ids = (s.match(/"bufferId":"[a-z0-9]+"/g) || []).map((m) => m.slice(12, -1)); snapIds.set(s, ids); }
    return ids;
  }
  async function autosave() {
    const ids = usedBufferIds();
    await idb('readwrite', (store) => {
      store.put(snapshot(), 'project');
      ids.forEach((id) => {
        if (savedBuffers.has(id)) return;
        const e = buffers.get(id);
        if (!e) return;
        const b = e.buffer;
        // put() clones synchronously, so the live channel data needs no extra copy.
        // Mic takes are stored as 16-bit (half the size); imports keep full float.
        const pack = e.sourceKind === 'recording';
        const channels = [];
        for (let ch = 0; ch < b.numberOfChannels; ch++) {
          const f = b.getChannelData(ch);
          if (!pack) { channels.push(f); continue; }
          const q = new Int16Array(f.length);
          for (let i = 0; i < f.length; i++) q[i] = Math.max(-32768, Math.min(32767, Math.round(f[i] * 32768)));
          channels.push(q);
        }
        store.put({ name: e.name, sampleRate: b.sampleRate, sourceSampleRate: e.sourceSampleRate, sourceKind: e.sourceKind, format: pack ? 'int16' : 'float32', channels }, 'buffer:' + id);
        savedBuffers.add(id);
      });
      // Drop audio no longer used by the song or anything in undo history.
      const keep = new Set(ids);
      const snaps = history.undo.concat(history.redo);
      snaps.forEach((s) => idsInSnapshot(s).forEach((id) => keep.add(id)));
      if (snapIds.size > snaps.length + 4) { const live = new Set(snaps); snapIds.forEach((_v, k) => { if (!live.has(k)) snapIds.delete(k); }); }
      const keys = store.getAllKeys();
      keys.onsuccess = () => keys.result.forEach((k) => {
        if (String(k).startsWith('buffer:') && !keep.has(k.slice(7))) { store.delete(k); savedBuffers.delete(k.slice(7)); }
      });
    });
  }
  async function loadAutosave() {
    let json;
    try { json = await idb('readonly', (store) => store.get('project')); } catch (_e) { return false; }
    if (!json) return false;
    let saved;
    try { saved = JSON.parse(json); } catch (_e) { return false; }
    try { saved = ProjectModel.migrate(saved); } catch (_e) { return false; }
    const ids = new Set();
    saved.tracks.forEach((t) => t.clips.forEach((c) => { if (c.bufferId) ids.add(c.bufferId); }));
    const rows = await idb('readonly', (store) => {
      const out = {};
      ids.forEach((id) => { const r = store.get('buffer:' + id); r.onsuccess = () => { out[id] = r.result; }; });
      return out;
    });
    Object.keys(rows).forEach((id) => {
      const row = rows[id];
      if (!row) return;
      const buffer = new AudioBuffer({ length: row.channels[0].length, numberOfChannels: row.channels.length, sampleRate: row.sampleRate });
      row.channels.forEach((d, ch) => {
        if (row.format === 'int16') {
          const f = new Float32Array(d.length);
          for (let i = 0; i < d.length; i++) f[i] = d[i] / 32768;
          buffer.copyToChannel(f, ch);
        } else buffer.copyToChannel(d, ch);
      });
      addBuffer(buffer, row.name, id, row);
      savedBuffers.add(id);
    });
    saved.tracks.forEach((t) => { t.armed = false; t.clips = t.clips.filter((c) => c.type !== 'audio' || buffers.has(c.bufferId)); });
    project = saved;
    return true;
  }

  // ── Editing operations ───────────────────────────────────────────────────
  function addTrack(kind, instrument) {
    const n = project.tracks.filter((t) => t.kind === kind).length + 1;
    const name = kind === 'audio' ? `Audio ${n}` : INSTRUMENTS[instrument || 'piano'];
    const track = makeTrack(kind, name, instrument, project.tracks.length);
    project.tracks.push(track);
    ui.selTrack = track.id;
    return track;
  }

  // Set up the sound and input together so first-time players need no rack or arm step.
  function prepareInstrument(instrument, track) {
    if (transport.recording || finishingTake) { status('Finish the take before setting up an instrument.'); return null; }
    const source = document.activeElement;
    ctx(); // Unlock audio during the click/keypress, before the MIDI permission prompt.
    track ||= addTrack('instrument', instrument);
    if (!hasInstrumentExperience(track)) { track.instrument = instrument; syncInstrumentExperience(track, true); }
    ui.selTrack = track.id; ui.selClip = null; ui.playTrack = track.id;
    ui.tab = 'play';
    if (root.dataset.view === 'tracks' || window.matchMedia('(max-width: 720px)').matches) {
      showPanelView();
    }
    armForPlay(track);
    commit();
    if (source && (!source.isConnected || source.closest('[hidden]'))) root.querySelector('[data-tab="play"]').focus({ preventScroll: true });
    status(`“${track.name}” is ready to play. Use the on-screen instrument or computer keys A–K. Press Record when you want to keep a take.`);
    return track;
  }

  async function connectMidiKeyboard(track) {
    if (transport.recording || finishingTake) { status('Finish the take before connecting a keyboard.'); return; }
    const selectedTrack = track || findTrack(ui.selTrack);
    const instrument = root.querySelector('[data-quick-sound]')?.value || 'piano';
    if (!prepareInstrument(instrument, selectedTrack?.kind === 'instrument' ? selectedTrack : null)) return;
    try { await window.MusicLabMidi.connect(); }
    catch (error) { status(error.message); }
  }
  function deleteTrack(id) {
    const t = findTrack(id);
    if (!t) return;
    if (transport.recording || finishingTake) { status('Finish the take before deleting a channel.'); return; }
    if (t.clips.length && !confirm(`Delete “${t.name}” and its ${t.clips.length} clip${t.clips.length === 1 ? '' : 's'}? (Undo can bring it back.)`)) return;
    project.tracks = project.tracks.filter((x) => x.id !== id);
    project.patchConnections = (project.patchConnections || []).filter(e => ![e.from,e.to].some(port => port === id || port.startsWith(id+'@')));
    if (ui.selTrack === id) ui.selTrack = null;
    if (ui.selClip && !findClip(ui.selClip)) ui.selClip = null;
    if (t.armed) releaseMic();
    commit();
    status(`Deleted “${t.name}”. Undo brings it back.`);
  }
  function newMidiClip(track, start, length) {
    const clip = { id: uid(), type: 'midi', name: track.name, start, length: length || barBeats() * 2, notes: [] };
    track.clips.push(clip);
    return clip;
  }
  function select(trackId, clipId) {
    ui.selTrack = trackId;
    if (ui.selClip !== clipId) ui.selNotes.clear();
    ui.selClip = clipId;
  }
  function selected() { return ui.selClip ? findClip(ui.selClip) : null; }

  function splitClip() {
    const sel = selected();
    if (!sel) { status('Select a clip, move the playhead into it, then split.'); return; }
    const { track, clip } = sel;
    const at = snapTo(ui.playhead, snapGrid() || 0.25);
    if (at <= clip.start + 1e-6 || at >= clipEnd(clip) - 1e-6) { status('Move the playhead inside the selected clip to split it there.'); return; }
    const cut = at - clip.start;
    const right = JSON.parse(JSON.stringify(clip));
    right.id = uid();
    right.start = at;
    if (clip.type === 'audio') {
      right.offset = clip.offset + cut * spb();
      right.duration = clip.duration - cut * spb();
      clip.duration = cut * spb();
      right.fadeIn = 0; clip.fadeOut = 0;   // a cut keeps the outer fades only
    } else {
      right.length = clip.length - cut;
      right.notes = clip.notes.filter((n) => n.start >= cut).map((n) => ({ ...n, start: n.start - cut }));
      clip.notes = clip.notes.filter((n) => n.start < cut).map((n) => ({ ...n, duration: Math.min(n.duration, cut - n.start) }));
      clip.length = cut;
      ui.selNotes.clear();
    }
    track.clips.push(right);
    commit();
  }
  function duplicateClip() {
    const sel = selected();
    if (!sel) return;
    const copy = JSON.parse(JSON.stringify(sel.clip));
    copy.id = uid();
    copy.start = clipEnd(sel.clip);
    if (sel.clip.type === 'midi') copy.start = Math.ceil(copy.start / barBeats() - 1e-9) * barBeats();
    sel.track.clips.push(copy);
    select(sel.track.id, copy.id);
    commit();
  }
  function deleteClip() {
    const sel = selected();
    if (!sel) return;
    sel.track.clips = sel.track.clips.filter((c) => c !== sel.clip);
    ui.selClip = null;
    ui.selNotes.clear();
    commit();
  }
  function loopClip() {
    const sel = selected();
    if (!sel) return;
    project.loop = { on: true, start: sel.clip.start, end: clipEnd(sel.clip) };
    commit();
    restartIfPlaying();
  }

  // ── Import ───────────────────────────────────────────────────────────────
  const AUDIO_EXT = /\.(wav|wave|mp3|ogg|oga|opus|m4a|aac|flac|webm|aif|aiff)$/i;
  async function importFiles(fileList, atBeat) {
    if (transport.recording || finishingTake) { status('Finish the take before importing.'); return; }
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const start = atBeat !== undefined ? atBeat : ui.playhead;
    const projectFile = files.find((f) => /\.(zip|mlab)$/i.test(f.name));
    if (projectFile) { await openProjectFile(projectFile); return; }
    let added = 0, rateConverted = false;
    const errors = [];
    for (const file of files) {
      try {
        if (/\.midi?$/i.test(file.name) || file.type === 'audio/midi' || file.type === 'audio/x-midi') {
          added += await importMidi(file, start);
        } else if (AUDIO_EXT.test(file.name) || file.type.startsWith('audio/') || file.type.startsWith('video/')) {
          rateConverted = await importAudio(file, start) || rateConverted;
          added++;
        } else {
          errors.push(`${file.name} isn’t an audio, MIDI or project file`);
        }
      } catch (err) {
        errors.push(`${file.name}: ${err && err.message ? err.message : 'could not be read'}`);
      }
    }
    if (added) commit();
    status([added ? `Imported ${added} track${added === 1 ? '' : 's'}.` : '', rateConverted ? 'Audio setup found a sample-rate conversion.' : '', errors.join(' · ')].filter(Boolean).join(' '));
  }

  function baseName(name) { return name.replace(/\.[^.]+$/, '').slice(0, 40); }

  async function importAudio(file, start) {
    const c = ctx();
    const data = await file.arrayBuffer();
    const wavInfo = IO.readWavInfo(data);
    let buffer;
    try { buffer = await c.decodeAudioData(data); } catch (_e) { throw new Error('this browser can’t decode that audio format'); }
    const sourceSampleRate = wavInfo?.sampleRate || buffer.sampleRate;
    const id = addBuffer(buffer, baseName(file.name), null, { sourceSampleRate, sourceKind: 'import' });
    const track = addTrack('audio');
    track.name = baseName(file.name);
    const clip = { id: uid(), type: 'audio', name: track.name, bufferId: id, start, offset: 0, duration: buffer.duration, gain: 1 };
    track.clips.push(clip);
    select(track.id, clip.id);
    refreshAudioHealth();
    return sourceSampleRate !== c.sampleRate;
  }

  async function importMidi(file, start) {
    const song = IO.parseMidi(await file.arrayBuffer());
    if (!song.tracks.length) throw new Error('no notes in that MIDI file');
    const empty = !project.tracks.some((t) => t.clips.some((c) => c.type === 'audio' || c.notes.length));
    if (empty) {
      if (song.bpm) project.bpm = clamp(Math.round(song.bpm), 40, 240);
      if (song.timeSig && [2, 3, 4, 5, 6, 7, 9, 12].includes(song.timeSig[0]) && [4, 8].includes(song.timeSig[1])) project.sig = song.timeSig;
      project.name = baseName(file.name);
    }
    start = floorTo(start, barBeats());
    song.tracks.forEach((st) => {
      const track = addTrack('instrument', st.instrument);
      track.name = st.name.slice(0, 40);
      const end = Math.max(...st.notes.map((n) => n.start + n.duration));
      const clip = newMidiClip(track, start, Math.max(barBeats(), Math.ceil(end / barBeats() - 1e-9) * barBeats()));
      clip.name = track.name;
      clip.notes = st.notes.map((n) => ({ pitch: n.pitch, start: n.start, duration: n.duration, velocity: Math.round(n.velocity * 100) / 100 }));
      select(track.id, clip.id);
    });
    return song.tracks.length;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('could not load ' + src));
      document.head.appendChild(s);
    });
  }
  async function zipLib() {
    if (!window.JSZip) await loadScript(JSZIP_URL);
    return window.JSZip;
  }

  async function openProjectFile(file) {
    if (project.tracks.some((t) => t.clips.length) && !confirm('Open this project? The current song will be replaced (it stays in Undo).')) return;
    try {
      const JSZip = await zipLib();
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const entry = zip.file('project.json');
      if (!entry) throw new Error('no project.json inside');
      const data = JSON.parse(await entry.async('string'));
      const migrated = ProjectModel.migrate(data);
      const c = ctx();
      for (const meta of data.audio || []) {
        const f = zip.file(meta.file);
        if (!f) continue;
        const buffer = await c.decodeAudioData(await f.async('arraybuffer'));
        addBuffer(buffer, meta.name || meta.id, meta.id, meta);
      }
      delete migrated.audio;
      migrated.tracks.forEach((t) => { t.armed = false; t.clips = t.clips.filter((cl) => cl.type !== 'audio' || buffers.has(cl.bufferId)); });
      if (transport.recording || finishingTake) throw new Error('Finish the take before opening a project.');
      ++armRequest; releaseMic();
      if (transport.playing) pause();
      project = migrated;
      ui.selClip = null; ui.selTrack = null; ui.playhead = 0;
      commit();
      status(`Opened “${project.name}”.`);
    } catch (err) {
      status(`Couldn’t open ${file.name}: ${err.message}`);
    }
  }

  // ── Export ───────────────────────────────────────────────────────────────
  // On iPhone/iPad a download lands silently in Files › Downloads, so touch
  // devices that can share files get a ready-to-share bar instead: the share
  // sheet saves to Files, AirDrops, or opens the WAV/MIDI in GarageBand.
  // Sharing needs a fresh tap (the render took longer than the tap's grace period).
  function download(data, filename, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type });
    let file = null;
    try { file = new File([blob], filename, { type: blob.type || type || 'application/octet-stream' }); } catch (_e) { file = null; }
    if (COARSE && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      offerShare(file, blob, filename);
      return;
    }
    saveBlob(blob, filename);
  }
  function saveBlob(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function offerShare(file, blob, filename) {
    const bar = R.ready;
    bar.hidden = false;
    bar.innerHTML = `<span><b>${esc(filename)}</b> is ready.</span>
      <button type="button" class="daw-btn daw-share" data-ready="share">Share or save…</button>
      <button type="button" class="daw-btn" data-ready="download">Download</button>
      <button type="button" class="daw-btn daw-ready-x" data-ready="close" aria-label="Dismiss">✕</button>`;
    bar.onclick = async (e) => {
      const b = e.target.closest('[data-ready]');
      if (!b) return;
      if (b.dataset.ready === 'share') {
        try { await navigator.share({ files: [file], title: filename }); } catch (err) {
          if (err && err.name === 'AbortError') return;
          saveBlob(blob, filename);
        }
      } else if (b.dataset.ready === 'download') saveBlob(blob, filename);
      bar.hidden = true;
      bar.innerHTML = '';
    };
    bar.querySelector('[data-ready="share"]').focus({ preventScroll: true });
  }
  function fileSafe(s) { return (String(s || 'song').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'song').slice(0, 50); }

  async function renderOffline(fromBeat, toBeat, tracks, useMix) {
    const sr = audio.ctx ? audio.ctx.sampleRate : 44100;
    const seconds = (toBeat - fromBeat) * spb() + 2.5;
    const oc = RenderEngine.createContext(2, seconds * sr, sr);
    await prepareSamples(oc, tracks);
    if ((project.patchConnections || []).some(e => e.from === 'fx:punch-compressor' || e.to === 'fx:punch-compressor') || project.tracks.some(t => t.effects?.some(e => e.type === 'punch-compressor' && !e.bypass)) || (project.returns || []).some(r => r.type === 'punch-compressor')) await window.MusicLabCompressor?.prepare(oc);
    if ((project.patchConnections || []).some(e => e.from === 'fx:studio-reverb' || e.to === 'fx:studio-reverb') || project.tracks.some(t => t.effects?.some(e => e.type === 'studio-reverb' && !e.bypass)) || (project.returns || []).some(r => r.type === 'studio-reverb')) await window.MusicLabReverb?.prepare(oc);
    const mix = createMixer(oc, oc.destination);
    const renderTracks = project.tracks.map((t) => tracks.find((x) => x.id === t.id) || (useMix ? t : { ...t, sends: [0, 0] }));
    mix.syncReturns(project.returns || [], renderTracks);
    renderTracks.forEach((t) => {
      const s = mix.strip(t);
      s.sends.forEach((g, i) => { g.gain.value = t.sends?.[i] || 0; });
      s.muteGain.gain.value = useMix && !audible(t) ? 0 : 1;
      s.gain.gain.value = t.volume;
      s.pan.pan.value = t.pan;
    });
    mix.patchRack?.sync(project);
    const env = {
      c: oc, offline: true, segEnd: toBeat,
      timeOf: (beat) => (beat - fromBeat) * spb(),
      destFor: (track) => mix.strip(track).input,
      stripFor: (track) => mix.strip(track),
    };
    scheduleNotes(env, fromBeat, toBeat, tracks);
    scheduleAudio(env, fromBeat, toBeat, tracks);
    const rendered = await oc.startRendering();
    mix.patchRack?.dispose();
    return RenderEngine.trimTail(rendered, (toBeat - fromBeat) * spb());
  }
  function exportRange() {
    const end = songEnd();
    return { from: 0, to: Math.max(barBeats(), Math.ceil(end / barBeats() - 1e-9) * barBeats()) };
  }

  async function busy(label, fn) {
    status(label);
    root.classList.add('is-busy');
    try { await fn(); } catch (err) { status(`Export failed: ${err && err.message ? err.message : err}`); }
    finally { root.classList.remove('is-busy'); }
  }

  function exportMix(loopOnly) {
    if (!songEnd()) { status('There’s nothing to export yet: add or record some clips first.'); return; }
    return busy('Rendering the mix…', async () => {
      const range = loopOnly ? { from: project.loop.start, to: project.loop.end } : exportRange();
      const channels = await renderOffline(range.from, range.to, project.tracks, true);
      const before = Loudness.measure(channels, ctxRate());
      let after = before, note = '';
      if (project.exportNormalize) {
        const g = Loudness.normalizeGain(before, -14, -1);
        channels.forEach((c) => { for (let i = 0; i < c.length; i++) c[i] *= g; });
        after = Loudness.measure(channels, ctxRate());
        note = ` Normalized ${g >= 1 ? 'up' : 'down'} ${Math.abs(20 * Math.log10(g)).toFixed(1)} dB${after.lufs < -14.5 ? ' (stopped at a −1 dB peak ceiling)' : ''}.`;
      }
      download(IO.encodeWav(channels, ctxRate(), 16), `${fileSafe(project.name)}${loopOnly ? '-loop' : ''}.wav`, 'audio/wav');
      const fmt = (v) => Number.isFinite(v) ? v.toFixed(1) : '−∞';
      status(`Exported the ${loopOnly ? 'loop' : 'song'} mix as a WAV file: ${fmt(after.lufs)} LUFS, peak ${fmt(after.peakDb)} dBFS.${note}${after.peakDb > -0.1 ? ' ⚠ It touches 0 dBFS: pull the master down or normalize.' : ''}`);
    });
  }
  function ctxRate() { return audio.ctx ? audio.ctx.sampleRate : 44100; }

  function exportStems() {
    const tracks = project.tracks.filter((t) => t.clips.length);
    if (!tracks.length) { status('There are no tracks with clips to export.'); return; }
    return busy('Rendering stems…', async () => {
      const JSZip = await zipLib();
      const zip = new JSZip();
      const range = exportRange();
      for (let i = 0; i < tracks.length; i++) {
        status(`Rendering stem ${i + 1} of ${tracks.length}: ${tracks[i].name}…`);
        const channels = await renderOffline(range.from, range.to, [tracks[i]], false);
        // Stems all run to the song's length so they line up when imported anywhere.
        zip.file(`${String(i + 1).padStart(2, '0')} ${fileSafe(tracks[i].name)}.wav`, IO.encodeWav(channels, ctxRate(), 16));
      }
      zip.file('README.txt', `${project.name}\nTempo: ${project.bpm} BPM, ${project.sig.join('/')}\nEvery stem starts at bar 1 — drop them all at the start of a project to line them up.\n`);
      download(await zip.generateAsync({ type: 'blob' }), `${fileSafe(project.name)}-stems.zip`);
      status(`Exported ${tracks.length} stem${tracks.length === 1 ? '' : 's'} (one WAV per track) in a ZIP.`);
    });
  }

  function exportMidi() {
    const tracks = project.tracks.filter((t) => t.kind === 'instrument' && t.clips.some((c) => c.notes.length));
    if (!tracks.length) { status('No instrument tracks have notes. (Audio tracks can’t be saved as MIDI — use a WAV export.)'); return; }
    const song = {
      name: project.name, bpm: project.bpm, timeSig: project.sig,
      tracks: tracks.map((t) => ({
        name: t.name, instrument: t.instrument, volume: t.volume, pan: t.pan,
        notes: t.clips.flatMap((c) => c.notes
          .filter((n) => n.start >= 0 && n.start < c.length)
          .map((n) => ({ pitch: n.pitch, start: c.start + n.start, duration: Math.min(n.duration, c.length - n.start), velocity: n.velocity }))),
      })),
    };
    download(IO.writeMidi(song), `${fileSafe(project.name)}.mid`, 'audio/midi');
    const skipped = project.tracks.filter((t) => t.kind === 'audio' && t.clips.length).length;
    status(`Exported ${tracks.length} MIDI track${tracks.length === 1 ? '' : 's'}${skipped ? ` (${skipped} audio track${skipped === 1 ? '' : 's'} left out — MIDI holds notes, not sound)` : ''}.`);
  }

  function saveProject() {
    return busy('Packing the project…', async () => {
      const JSZip = await zipLib();
      const zip = new JSZip();
      const data = JSON.parse(snapshot());
      data.tracks.forEach((t) => { t.armed = false; });
      data.audio = [];
      usedBufferIds().forEach((id) => {
        const e = buffers.get(id);
        if (!e) return;
        const chans = [];
        for (let ch = 0; ch < e.buffer.numberOfChannels; ch++) chans.push(e.buffer.getChannelData(ch));
        const file = `audio/${id}.wav`;
        zip.file(file, IO.encodeWav(chans, e.buffer.sampleRate, 16));
        data.audio.push({ id, name: e.name, file, sourceSampleRate: e.sourceSampleRate, sourceKind: e.sourceKind });
      });
      data.app = 'ClassroomOS Music Lab Track Studio';
      zip.file('project.json', JSON.stringify(data, null, 1));
      download(await zip.generateAsync({ type: 'blob' }), `${fileSafe(project.name)}.mlab.zip`);
      status('Saved the project. Open it again with Project → Open, or drop it on the studio.');
    });
  }

  function newProject() {
    if (transport.recording || finishingTake) { status('Finish the take before starting a new song.'); return; }
    ++armRequest; releaseMic();
    if (project.tracks.some((t) => t.clips.length) && !confirm('Start a new song? The current one stays in Undo until you leave the page.')) return;
    if (transport.playing) pause();
    project = defaultProject();
    ui.selClip = null; ui.selTrack = null; ui.playhead = 0; ui.timeSelection = null;
    commit();
  }

  // ── Templates and the loop library ───────────────────────────────────────
  const instrumentTool = (instrument) => instrument === 'drums' ? 'drumkit' : instrument === 'pluck' ? 'guitar' : instrument === 'synth' ? 'synthlab' : 'keyboard';
  function templateTrack(kind, name, instrument, i, extra = {}) {
    const t = makeTrack(kind, name, instrument, i);
    if (kind === 'instrument') t.tools = [instrumentTool(instrument)];
    return Object.assign(t, extra);
  }
  const TEMPLATES = {
    band: { name: 'Band', bpm: 110, tracks: (T) => [T('instrument', 'Drums', 'drums', 0), T('instrument', 'Bass', 'bass', 1, { pan: 0 }), T('instrument', 'Keys', 'piano', 2, { pan: -0.3, sends: [0.15, 0] }), T('instrument', 'Guitar', 'pluck', 3, { pan: 0.3, sends: [0.2, 0] }), T('audio', 'Vocals', null, 4, { sends: [0.3, 0.1] })] },
    beat: { name: 'Beat', bpm: 90, tracks: (T) => [T('instrument', 'Drums', 'drums', 0), T('instrument', '808 Bass', 'bass', 1), T('instrument', 'Lead', 'synth', 2, { sends: [0.1, 0.25] }), T('instrument', 'Pad', 'pad', 3, { volume: 0.6, sends: [0.35, 0] })] },
    songwriter: { name: 'Singer-songwriter', bpm: 84, tracks: (T) => [T('instrument', 'Guitar', 'pluck', 0, { sends: [0.2, 0] }), T('instrument', 'Piano', 'piano', 1, { sends: [0.2, 0] }), T('audio', 'Lead vocal', null, 2, { sends: [0.3, 0.1] }), T('audio', 'Harmony', null, 3, { pan: 0.25, sends: [0.35, 0] })] },
    podcast: { name: 'Podcast', bpm: 100, tracks: (T) => [T('audio', 'Host', null, 0, { strip: { ...ProjectModel.makeStrip(), hpf: true }, effects: [{ type: 'compressor', params: {}, bypass: false, wet: 1 }] }), T('audio', 'Guest', null, 1, { strip: { ...ProjectModel.makeStrip(), hpf: true }, effects: [{ type: 'compressor', params: {}, bypass: false, wet: 1 }] }), T('audio', 'Music bed', null, 2, { volume: 0.4 })] },
  };
  function newFromTemplate(id) {
    const tpl = TEMPLATES[id];
    if (!tpl) return;
    if (transport.recording || finishingTake) { status('Finish the take before starting a new song.'); return; }
    if (project.tracks.some((t) => t.clips.length) && !confirm(`Start a new ${tpl.name} song? The current one stays in Undo until you leave the page.`)) return;
    ++armRequest; releaseMic();
    if (transport.playing) pause();
    project = defaultProject();
    project.name = `My ${tpl.name} song`; project.bpm = tpl.bpm;
    project.tracks = tpl.tracks(templateTrack);
    ui.selClip = null; ui.selTrack = project.tracks[0].id; ui.playhead = 0; ui.timeSelection = null;
    commit();
    status(`New ${tpl.name} song: ${project.tracks.map((t) => t.name).join(', ')}. Sends to the reverb and echo returns are already set.`);
  }
  // One-bar or multi-bar MIDI patterns, written in the song's key.
  const LOOPS = {
    'rock-beat': { name: 'Rock beat', drums: true, bars: 1, notes: (D) => [0, 1, 2, 3].flatMap((b) => [[D.hat, b], [D.hat, b + .5], ...(b % 2 ? [[D.snare, b]] : [[D.kick, b]]), ...(b === 2 ? [[D.kick, 2.5]] : [])]) },
    'hiphop-beat': { name: 'Hip-hop beat', drums: true, bars: 1, notes: (D) => [[D.kick, 0], [D.kick, 1.75], [D.kick, 2.5], [D.snare, 1], [D.snare, 3], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [D.hat, i * .5])] },
    'four-floor': { name: 'Four on the floor', drums: true, bars: 1, notes: (D) => [0, 1, 2, 3].flatMap((b) => [[D.kick, b], [D.ohat, b + .5], ...(b % 2 ? [[D.clap, b]] : [])]) },
    'bass-roots': { name: 'Bass: I–V–vi–IV roots', bars: 4, notes: (_, k) => [0, 7, 9, 5].flatMap((deg, bar) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [36 + k + deg - (deg > 6 ? 12 : 0), bar * 4 + i * .5, .45])) },
    'pop-chords': { name: 'Chords: I–V–vi–IV', bars: 4, notes: (_, k) => [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]].flatMap((ch, bar) => ch.map((d) => [60 + k + d, bar * 4, 3.9])) },
    'arp': { name: 'Arpeggio: i–VI–III–VII', bars: 4, notes: (_, k) => [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]].flatMap((ch, bar) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [72 + k + ch[i % 3] + (i >= 3 && i < 6 ? 12 : 0), bar * 4 + i * .5, .45])) },
  };
  function insertLoop(id) {
    const loop = LOOPS[id];
    if (!loop || transport.recording || finishingTake) return;
    let track = findTrack(ui.selTrack);
    const wantDrums = !!loop.drums;
    if (!track || track.kind !== 'instrument' || (track.instrument === 'drums') !== wantDrums) {
      track = project.tracks.find((t) => t.kind === 'instrument' && (t.instrument === 'drums') === wantDrums && hasInstrumentExperience(t));
      if (!track) { track = addTrack('instrument', wantDrums ? 'drums' : id.startsWith('bass') ? 'bass' : 'piano'); track.tools = [instrumentTool(track.instrument)]; }
    }
    if (!hasInstrumentExperience(track)) track.tools = [...(track.tools || []), instrumentTool(track.instrument)];
    const bar = barBeats(), start = Math.max(0, Math.floor(ui.playhead / bar) * bar);
    const notes = loop.notes(IO.DRUM_KEYS, project.key?.root || 0).map(([pitch, b, d]) => ({ pitch, start: b, duration: d || 0.25, velocity: 0.8 }));
    const clip = newMidiClip(track, start, loop.bars * 4);
    clip.name = loop.name; clip.notes = notes.sort((a, z) => a.start - z.start);
    select(track.id, clip.id); commit();
    status(`Added “${loop.name}” to “${track.name}” at bar ${Math.round(start / bar) + 1}${loop.drums ? '' : ` in ${NOTE_NAMES[project.key?.root || 0]}`}. Duplicate it (Ctrl/⌘+D) to repeat.`);
  }

  // ── Share links: the song (minus recorded audio) gzip-packed into the URL hash ──
  const b64url = (bytes) => { let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64url = (str) => Uint8Array.from(atob(str.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
  async function shareLink() {
    if (!window.CompressionStream) { status('This browser cannot make share links. Use Save project instead.'); return; }
    const song = JSON.parse(snapshot());
    let dropped = 0;
    song.tracks.forEach((t) => { const n = t.clips.length; t.clips = t.clips.filter((c) => c.type !== 'audio'); dropped += n - t.clips.length; t.armed = false; });
    const packed = b64url(await pipe(new TextEncoder().encode(JSON.stringify(song)), new CompressionStream('gzip')));
    const url = `${location.origin}${location.pathname}#song=${packed}`;
    if (url.length > 60000) { status('This song is too big for a link. Use Save project and send the file.'); return; }
    try { await navigator.clipboard.writeText(url); status(`Share link copied (${Math.round(url.length / 1024)} KB).${dropped ? ` ${dropped} audio clip${dropped === 1 ? ' is' : 's are'} left out: send the project file for those.` : ''} Anyone who opens it gets their own copy.`); }
    catch (_e) { prompt('Copy this share link:', url); }
  }
  async function openShareLink() {
    const m = /^#song=([A-Za-z0-9_-]+)$/.exec(location.hash);
    if (!m || !window.DecompressionStream) return false;
    try {
      const json = new TextDecoder().decode(await pipe(unb64url(m[1]), new DecompressionStream('gzip')));
      const shared = ProjectModel.parse(json);
      if (project.tracks.some((t) => t.clips.length) && !confirm(`Open the shared song “${shared.name}”? Your current song stays in Undo until you leave the page.`)) return false;
      project = shared;
      window.history.replaceState(null, '', location.pathname + location.search);
      return true;
    } catch (_e) { status('That share link is damaged or from a newer Music Lab.'); return false; }
  }

  // ── DOM: shell ───────────────────────────────────────────────────────────
  const snapOptions = [['bar', 'Bar'], [1, 'Beat'], [0.5, '1/8'], [0.25, '1/16'], [0, 'Off']];
  const gridOptions = [[1, '1/4'], [0.5, '1/8'], [0.25, '1/16'], [0.125, '1/32'], [1 / 3, '1/8 triplet'], [1 / 6, '1/16 triplet']];
  const DOCK_TABS = [
    ['tools', 'Channel', 'Add instruments, EQ, and learning tools to a channel'],
    ['edit', 'Edit', 'Piano roll or audio clip editor for the selected clip'],
    ['play', 'Play', 'On-screen keyboard and drum pads for the armed track'],
    ['mix', 'Mix', 'Volume, pan, mute, solo and level meters for every track'],
    ['fx', 'FX', 'Channel effects (EQ, compressor) for one track'],
  ];
  // Drum pads in a 4×3 grid: hands on the bottom row like a pad controller.
  const PADS = [[49, 'Crash'], [51, 'Ride'], [46, 'Open Hat'], [56, 'Cowbell'],
    [48, 'High Tom'], [47, 'Mid Tom'], [41, 'Low Tom'], [42, 'Closed Hat'],
    [36, 'Kick'], [38, 'Snare'], [39, 'Clap'], [37, 'Rim']];
  const instrumentOptions = (sel) => Object.keys(INSTRUMENTS).map((k) => `<option value="${k}"${k === sel ? ' selected' : ''}>${INSTRUMENTS[k]}</option>`).join('');

  root.innerHTML = `
    <div class="daw-workflow"><strong>Make a song in layers</strong><span>1. Choose a channel and sound → 2. Arm ● and record → 3. Add another layer → 4. Mix and export</span></div>
    <div class="daw-bar daw-transport" role="toolbar" aria-label="Transport">
      <div class="daw-group daw-transport-btns">
        <button type="button" class="daw-btn" data-act="home" aria-label="Back to start" title="Back to start (Home)">⏮</button>
        <button type="button" class="daw-btn daw-play" data-act="play" aria-label="Play" title="Play / pause (Space)">▶</button>
        <button type="button" class="daw-btn" data-act="stop" aria-label="Stop" title="Stop (press twice to go back to the start)">⏹</button>
        <button type="button" class="daw-btn daw-rec" data-act="record" aria-label="Record" title="Start recording on the armed track">⏺ Record</button>
        <button type="button" class="daw-btn daw-toggle daw-studio-btn" data-act="studio" aria-pressed="false" aria-label="Full-screen studio" title="Full-screen studio (Ctrl/⌘+Shift+F)">⛶ <span>Expand</span></button>
      </div>
      <div class="daw-group daw-lcd-capsule">
        <div class="daw-lcd" aria-live="off">
          <span class="daw-lcd-state" data-ref="transport-state">Stopped</span>
          <span class="daw-lcd-pos" title="Bar · beat · sixteenth" data-ref="pos">1.1.1</span>
          <span class="daw-lcd-time" data-ref="time">0:00.0</span>
        </div>
        <label class="daw-field"><span>Tempo</span><input type="number" data-ref="bpm" min="40" max="240" step="1" aria-label="Tempo in beats per minute"></label>
        <label class="daw-field"><span>Meter</span>
          <select data-ref="sig" aria-label="Time signature"><option>4/4</option><option>3/4</option><option>2/4</option><option>6/8</option><option>5/4</option><option>7/8</option></select>
        </label>
      </div>
      <div class="daw-group daw-mode-toggles">
        <button type="button" class="daw-btn daw-toggle" data-act="loop" aria-pressed="false" title="Loop the region on the ruler (drag across the ruler to set it)">Loop</button>
        <button type="button" class="daw-btn daw-toggle" data-act="metronome" aria-pressed="false" title="Metronome click">Click</button>
        <button type="button" class="daw-btn daw-toggle" data-act="countin" aria-pressed="true" title="One bar of clicks before recording starts">Count-in</button>
        <button type="button" class="daw-btn daw-toggle" data-act="punch" aria-pressed="false" title="Record only between the loop markers (set the loop region first)">Punch</button>
      </div>
      <div class="daw-group daw-master-cluster">
        <label class="daw-field daw-master"><span>Master</span><input type="range" data-ref="master" min="0" max="1.2" step="0.01" aria-label="Master volume"><span class="daw-meter" aria-hidden="true"><i data-ref="meter"></i></span></label>
      </div>
    </div>
    <div class="daw-input" data-ref="input" aria-label="Live input">
      <div class="daw-input-title"><strong data-ref="input-name">Input</strong><span data-ref="input-state">Arm a track to play or record</span></div>
      <div class="daw-input-level" role="meter" aria-label="Microphone input level" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" data-ref="input-level"><i data-ref="input-meter"></i></div>
      <label class="daw-field daw-input-channel">Mic input <select data-ref="input-channel" aria-label="Microphone input channel"><option value="mono1">Mono 1</option><option value="mono2">Mono 2</option><option value="stereo">Stereo 1/2</option></select></label>
      <button type="button" class="daw-btn daw-toggle" data-act="monitor" aria-pressed="false" disabled>Hear mic</button>
      <span class="daw-input-help">For one microphone, choose its input number. Stereo preserves two distinct inputs. Use headphones when hearing your mic.</span>
    </div>
    <details class="daw-region"><summary>Loop &amp; seek</summary><div class="daw-region-body"><div class="daw-bar" aria-label="Loop and navigation">
      <label class="daw-field">Position (beat)<input type="number" data-position min="1" step="0.25" value="1"></label>
      <label class="daw-field">Loop from (beat)<input type="number" data-loop-bound="start" min="1" step="0.25" value="1"></label>
      <label class="daw-field">Loop to (beat)<input type="number" data-loop-bound="end" min="1.25" step="0.25" value="17"></label>
      <span class="daw-note">End beat is exclusive. Recording makes one continuous take.</span>
    </div>
    <div class="daw-bar daw-markers" aria-label="Song sections">
      <button type="button" class="daw-btn" data-act="add-marker" title="Mark a section (verse, chorus…) at the playhead">＋ Marker at playhead</button>
      <div class="daw-marker-list" data-marker-list></div>
    </div></div></details>
    <details class="daw-file-tools" open>
    <summary>Tracks &amp; files</summary>
    <div class="daw-bar daw-files" role="toolbar" aria-label="Tracks and files">
      <div class="daw-group">
        <div class="daw-menu-wrap">
          <button type="button" class="daw-btn" data-menu="add" aria-haspopup="true" aria-expanded="false">＋ Track</button>
          <div class="daw-menu" data-menu-panel="add" hidden>
            <p class="daw-menu-label">Instrument track (MIDI)</p>
            ${Object.keys(INSTRUMENTS).map((k) => `<button type="button" data-act="add-instrument" data-instrument="${k}">${INSTRUMENTS[k]}</button>`).join('')}
            <p class="daw-menu-label">Audio track</p>
            <button type="button" data-act="add-audio">🎙 Audio (mic or files)</button>
            <p class="daw-menu-label">Loop library (adds a clip at the playhead, in the song's key)</p>
            ${Object.entries(LOOPS).map(([id, l]) => `<button type="button" data-act="loop-insert" data-loop="${id}">${esc(l.name)}</button>`).join('')}
          </div>
        </div>
        <button type="button" class="daw-btn" data-act="new-clip">Add note clip</button>
        <button type="button" class="daw-btn" data-act="import" title="Import audio files, MIDI files or a saved project — or drag them onto the tracks">⤓ Import</button>
        <div class="daw-menu-wrap">
          <button type="button" class="daw-btn" data-menu="export" aria-haspopup="true" aria-expanded="false">⤒ Export</button>
          <div class="daw-menu" data-menu-panel="export" hidden>
            <button type="button" data-act="export-mix">Song mix (.wav)</button>
            <button type="button" data-act="export-loop">Loop region mix (.wav)</button>
            <button type="button" data-act="export-stems">Stems — one WAV per track (.zip)</button>
            <button type="button" data-act="export-midi">MIDI notes (.mid)</button>
            <button type="button" data-act="bounce">Bounce selected track to audio</button>
            <button type="button" data-act="export-normalize" aria-pressed="false">Normalize mixes to −14 LUFS: off</button>
          </div>
        </div>
        <div class="daw-menu-wrap">
          <button type="button" class="daw-btn" data-menu="project" aria-haspopup="true" aria-expanded="false">Project</button>
          <div class="daw-menu" data-menu-panel="project" hidden>
            <button type="button" data-act="new">New song</button>
            ${Object.entries(TEMPLATES).map(([id, t]) => `<button type="button" data-act="template" data-template="${id}">New ${esc(t.name)} song (template)</button>`).join('')}
            <button type="button" data-act="open">Open project (.mlab.zip)…</button>
            <button type="button" data-act="save">Save project (.mlab.zip)</button>
            <button type="button" data-act="share-link">Copy share link (notes &amp; mix, no audio)</button>
          </div>
        </div>
        <label class="daw-field daw-name"><span>Song</span><input type="text" data-ref="name" maxlength="60" aria-label="Song name"></label>
      </div>
      <div class="daw-group daw-history-tools">
        <button type="button" class="daw-btn" data-act="undo" aria-label="Undo" title="Undo (Ctrl/⌘+Z)">↶</button>
        <button type="button" class="daw-btn" data-act="redo" aria-label="Redo" title="Redo (Ctrl/⌘+Shift+Z)">↷</button>
        <label class="daw-field"><span>Snap</span>
          <select data-ref="snap" aria-label="Snap clips to">${snapOptions.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select>
        </label>
        <button type="button" class="daw-btn" data-act="zoom-out" aria-label="Zoom out">−</button>
        <button type="button" class="daw-btn" data-act="zoom-in" aria-label="Zoom in">＋</button>
      </div>
    </div>
    </details>
    <div class="daw-scroll" data-ref="scroll" tabindex="0" aria-label="Tracks timeline. Space plays, Delete removes the selected clip.">
      <div class="daw-tracks" data-ref="tracks"></div>
      <div class="daw-drop" aria-hidden="true">Drop audio, MIDI or a project file</div>
    </div>
    <div class="daw-dock">
      <div class="daw-tabs" role="tablist" aria-label="Studio panels">
        ${DOCK_TABS.map(([id, label, title]) => `<button type="button" role="tab" class="daw-tab" id="daw-tab-${id}" data-tab="${id}" aria-controls="daw-panel-${id}" aria-selected="false" tabindex="-1" title="${title}">${label}</button>`).join('')}
      </div>
      <section class="daw-panel daw-channel" role="tabpanel" id="daw-panel-tools" aria-labelledby="daw-tab-tools" data-ref="tools"></section>
      <div class="daw-panel daw-editor" role="tabpanel" id="daw-panel-edit" aria-labelledby="daw-tab-edit" data-ref="editor"></div>
      <div class="daw-panel daw-play" role="tabpanel" id="daw-panel-play" aria-labelledby="daw-tab-play" data-ref="play" hidden></div>
      <div class="daw-panel daw-mixer" role="tabpanel" id="daw-panel-mix" aria-labelledby="daw-tab-mix" data-ref="mixer" hidden></div>
      <section class="daw-panel daw-effects" role="tabpanel" id="daw-panel-fx" aria-labelledby="daw-tab-fx" data-ref="effects" hidden></section>
    </div>
    <div class="daw-ready" data-ref="ready" role="region" aria-label="Exported file" hidden></div>
    <p class="daw-status" data-ref="status" role="status" aria-live="polite"></p>
    <input type="file" aria-label="Import audio, MIDI or a saved project" data-ref="file" multiple accept="audio/*,audio/midi,audio/x-midi,application/zip,.wav,.mp3,.ogg,.m4a,.flac,.aif,.aiff,.mid,.midi,.zip" hidden>
  `;

  // Keep secondary controls out of the arrangement, without hiding essential transport.
  const transportBar = root.querySelector('.daw-transport');
  const fileTools = root.querySelector('.daw-file-tools');
  const commandStrip = document.createElement('div');
  commandStrip.className = 'daw-command-strip';
  const transportSettings = document.createElement('details');
  transportSettings.className = 'daw-settings';
  transportSettings.innerHTML = '<summary>Settings</summary><div class="daw-settings-body"></div>';
  const settingsBody = transportSettings.lastElementChild;
  if (quConsole) {
    const transportGroups = [...transportBar.children];
    transportGroups.slice(1).forEach(node => settingsBody.append(node));
    transportBar.append(transportGroups[1]);
  } else {
    settingsBody.append(root.querySelector('[data-act="punch"]'));
    const themeField = document.createElement('label');
    themeField.className = 'daw-field';
    themeField.innerHTML = '<span>Atmosphere</span><select data-studio-theme-select aria-label="Studio atmosphere"><option value="site">Match site theme</option><option value="graphite">Graphite Zen</option><option value="midnight">Midnight</option><option value="daylight">Daylight Paper</option></select>';
    const themeSelect = themeField.querySelector('select');
    themeSelect.value = studioTheme;
    themeSelect.addEventListener('change', event => {
      applyStudioTheme(event.target.value);
      status(`Studio atmosphere set to ${event.target.selectedOptions[0].text}.`);
    });
    const shortcutNote = document.createElement('p');
    shortcutNote.className = 'daw-note daw-shortcuts-note';
    shortcutNote.textContent = 'Shortcuts: Space Play/Pause · Ctrl/⌘+Z Undo · Ctrl/⌘+D Duplicate · Ctrl/⌘+E Split · [ / ] Zoom · Shift+1–4 Views · Ctrl/⌘+Shift+F Expand';
    settingsBody.append(themeField, shortcutNote);
  }
  // Attach the strip first: appending into a detached node would pull these out of root.
  transportBar.after(commandStrip);
  commandStrip.append(fileTools, root.querySelector('.daw-region'), transportSettings);
  fileTools.open = false;
  const audioHealth = document.createElement('details');
  audioHealth.className = 'daw-audio-health';
  audioHealth.innerHTML = `<summary aria-label="Open audio setup"><span class="daw-health-light" aria-hidden="true"></span><span data-health-label role="status" aria-live="polite">Audio setup</span></summary>
    <section class="daw-health-panel" aria-labelledby="daw-health-title">
      <div class="daw-health-head"><div><h3 id="daw-health-title">Audio setup and health</h3><p data-health-summary>Checking this browser…</p></div><button type="button" class="daw-btn" data-health-refresh>Check again</button></div>
      <div class="daw-health-issues" data-health-issues hidden></div>
      <dl class="daw-health-facts" data-health-facts></dl>
      <div class="daw-record-timing"><label class="daw-field">Take timing <input type="number" data-recording-trim min="-250" max="250" step="1" value="0" aria-label="Recording timing adjustment in milliseconds"> ms</label>
        <p class="daw-note">If each new microphone take lands late, enter a positive value to move future takes earlier. Use a negative value to move them later. Start with a short click or clap test; this does not move existing clips.</p></div>
      <div class="daw-record-timing"><label class="daw-field">Keyboard response <select data-latency-mode aria-label="Keyboard response mode"><option value="balanced">Balanced (smoother master)</option><option value="low">Low latency (tighter keyboard)</option></select></label>
        <p class="daw-note">Low latency removes the master compressor's built-in 6 ms delay and uses a gentle clipper instead. Recorded MIDI notes are always shifted by the device's reported output delay so they land where you heard the beat.</p></div>
      <p class="daw-note">Music Lab checks capabilities on this device only. It does not upload recordings, device names, or diagnostics.</p>
    </section>`;
  commandStrip.append(audioHealth);
  const views = document.createElement('div'); views.className = 'daw-views';
  views.setAttribute('role', 'group'); views.setAttribute('aria-label', 'Workspace view');
  views.innerHTML = (quConsole ? ['tracks','split','instrument'] : ['tracks','channels','split','instrument']).map(view => `<button type="button" class="daw-btn" data-view="${view}" aria-pressed="${view==='split'}">${view==='tracks'?'Tracks':view==='channels'?'Channels':view==='split'?'Split':'Panels'}</button>`).join('');
  commandStrip.append(views);
  if (!quConsole) {
    const historyGroup = document.createElement('div');
    historyGroup.className = 'daw-group daw-history-tools';
    historyGroup.setAttribute('role', 'group');
    historyGroup.setAttribute('aria-label', 'History');
    historyGroup.append(root.querySelector('[data-act="undo"]'), root.querySelector('[data-act="redo"]'));
    const layoutTools = document.createElement('div');
    layoutTools.className = 'daw-group daw-layout-tools';
    layoutTools.setAttribute('role', 'group');
    layoutTools.setAttribute('aria-label', 'Timeline layout');
    layoutTools.innerHTML = `<label class="daw-field">Rows <select data-track-density aria-label="Track row size"><option value="compact">Compact</option><option value="detailed">Detailed</option><option value="fit">Fit rows</option></select></label>
      <button type="button" class="daw-btn" data-act="fit-song" title="Fit the whole song into the timeline width">Fit song</button>`;
    layoutTools.querySelector('select').value = trackDensity;
    layoutTools.append(root.querySelector('[data-act="zoom-out"]'), root.querySelector('[data-act="zoom-in"]'));
    const masterCluster = root.querySelector('.daw-master-cluster');
    masterCluster.append(root.querySelector('[data-act="studio"]'));
    masterCluster.before(historyGroup, layoutTools);
    layoutTools.querySelector('select').addEventListener('change', event => {
      trackDensity = event.target.value;
      try { localStorage.setItem('music-lab-track-density', trackDensity); } catch (_) { /* storage unavailable */ }
      renderTracks();
      status(trackDensity === 'fit' ? 'Track rows fit the available height. Larger sessions scroll to keep labels readable.' : `${trackDensity === 'compact' ? 'Compact' : 'Detailed'} track rows.`);
    });
  }
  let quickStart;
  if (!quConsole) {
    quickStart = document.createElement('section');
    quickStart.className = 'daw-quick-start';
    quickStart.setAttribute('aria-label', 'Play an instrument');
    quickStart.innerHTML = `<div class="daw-quick-actions"><strong>Play</strong>
      <label class="daw-field"><span>Sound</span><select data-quick-sound aria-label="New instrument sound">${instrumentOptions('piano')}</select></label>
      <button type="button" class="daw-btn daw-quick-add" data-act="play-instrument" aria-describedby="daw-quick-help">＋ Add &amp; play</button>
      <button type="button" class="daw-btn" data-act="connect-midi" aria-describedby="daw-midi-status">Connect MIDI keyboard</button></div>
      <details class="daw-playing-help"><summary aria-label="Playing help">?</summary><p id="daw-quick-help">Play on screen or with A–K. For a USB keyboard, connect MIDI and allow browser access.</p></details>
      <p id="daw-midi-status" data-midi-status role="status" aria-live="polite" aria-atomic="true"></p>`;
    views.before(quickStart);
    applyStudioTheme(studioTheme, false);
  }
  // Phones: M / S / ● for the selected track in one row of full-size targets.
  const selBar = document.createElement('div');
  selBar.className = 'daw-selbar';
  selBar.setAttribute('role', 'group');
  selBar.setAttribute('aria-label', 'Selected track');
  commandStrip.append(selBar);
  root.dataset.view = quConsole ? 'instrument' : 'split';
  if (quConsole) {
    views.querySelector('[data-view=instrument]').textContent = 'Console';
    views.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === 'instrument')));
    root.querySelector('.daw-workflow').innerHTML = '<strong>Qu-7 / Music Lab</strong><span>Record & arrange in Tracks · Mix on the console · Shape the selected channel · Save scenes & export</span>';
  }
  function setWorkspaceView(view) {
    root.dataset.view = view;
    if (view === 'channels') setTab('mix');
    views.querySelectorAll('[data-view]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    });
  }
  function showPanelView() {
    setWorkspaceView(matchMedia('(max-width: 720px)').matches ? 'instrument' : 'split');
  }
  views.addEventListener('click', event => {
    const button = event.target.closest('[data-view]'); if (!button) return;
    silenceLive();
    setWorkspaceView(button.dataset.view);
    requestAnimationFrame(() => { renderTracks(); if(ui.tab==='edit') {sizeRoll();drawRoll();} });
  });
  commandStrip.querySelectorAll(':scope > details').forEach(details => details.addEventListener('toggle', () => {
    if (details === fileTools && !details.open) closeMenus();
    if(details.open) {
      commandStrip.querySelectorAll(':scope > details').forEach(other => {if(other!==details)other.open=false;});
      if (details === audioHealth) refreshAudioHealth();
    }
  }));

  const $ = (name) => root.querySelector(`[data-ref="${name}"]`);
  const R = {
    pos: $('pos'), time: $('time'), bpm: $('bpm'), sig: $('sig'), master: $('master'), meter: $('meter'),
    name: $('name'), snap: $('snap'), scroll: $('scroll'), tracks: $('tracks'), editor: $('editor'),
    status: $('status'), file: $('file'), play: $('play'), mixer: $('mixer'), effects: $('effects'),
    ready: $('ready'),
  };

  function status(msg) { R.status.textContent = msg || ''; }

  let midiConnection = null;
  function updateMidiUi() {
    const output = root.querySelector('[data-midi-status]');
    if (!output || !midiConnection) return;
    const state = midiConnection, track = armedTrack();
    const target = track?.kind === 'instrument' && hasInstrumentExperience(track) ? ` Playing “${track.name}”${track.name === INSTRUMENTS[track.instrument] ? '' : ` (${INSTRUMENTS[track.instrument]})`}.` : ' Choose Connect MIDI keyboard to ready an instrument.';
    const message = state.error || (state.connecting ? 'Waiting for MIDI access. Allow access if your browser asks.'
      : !state.supported ? 'MIDI devices are unavailable in this browser. Add & play works with on-screen keys and computer keys.'
      : state.inputs.length ? `Connected: ${state.inputs.join(' · ')}.${target}`
      : state.enabled ? 'MIDI access is on. Plug in and turn on your USB keyboard; it will connect automatically.'
      : 'USB keyboard? Connect MIDI keyboard to start.');
    if (output.textContent !== message) output.textContent = message;
    const button = root.querySelector('[data-act="connect-midi"]');
    button.textContent = state.connecting ? 'Connecting…' : state.inputs.length ? 'Use MIDI keyboard' : 'Connect MIDI keyboard';
    button.disabled = state.connecting || transport.recording || finishingTake;
    root.querySelector('[data-act="play-instrument"]').disabled = transport.recording || finishingTake;
    root.querySelector('[data-quick-sound]').disabled = transport.recording || finishingTake;
  }
  window.MusicLabMidi?.subscribe(state => { midiConnection = state; updateMidiUi(); });

  function updateInputUi() {
    updateMidiUi();
    const track = armedTrack();
    const name = $('input-name'), state = $('input-state'), button = root.querySelector('[data-act="monitor"]'), channel = $('input-channel');
    if (!name || !state || !button) return;
    name.textContent = track ? track.name : 'Input';
    state.textContent = track?.kind === 'audio' ? (transport.recording ? 'Recording audio · press Stop in the master transport to keep the take' : mic.node ? 'Microphone ready · press Record in the master transport' : 'Opening microphone…')
      : track?.kind === 'instrument' ? 'Instrument ready · play before recording' : 'Arm a track to play or record';
    $('input-level').hidden = track?.kind !== 'audio';
    channel.parentElement.hidden = track?.kind !== 'audio';
    channel.disabled = transport.recording || finishingTake;
    channel.value = project.audioSettings?.inputChannel || 'mono1';
    button.disabled = !mic.node || track?.kind !== 'audio';
    button.hidden = track?.kind !== 'audio';
    root.querySelector('.daw-input-help').hidden = track?.kind !== 'audio';
    button.setAttribute('aria-pressed', String(!!mic.monitor && mic.monitorOn));
    button.textContent = mic.monitorOn && mic.monitor ? 'Mic on' : 'Hear mic';
    const inputEl = root.querySelector('[data-ref="input"]');
    inputEl.classList.toggle('is-ready', !!track && (track.kind === 'instrument' || !!mic.node));
    inputEl.classList.toggle('is-audio-armed', track?.kind === 'audio');
  }
  $('input-channel').addEventListener('change', event => {
    if (transport.recording || finishingTake) { updateInputUi(); return; }
    project.audioSettings.inputChannel = event.target.value;
    configureMicInput();
    commit();
    status(`Microphone input set to ${event.target.selectedOptions[0].text}. New takes will use this channel.`);
  });

  let healthRequest = 0;
  async function refreshAudioHealth() {
    const request = ++healthRequest;
    const result = await window.MusicDawDiagnostics.preflight({
      context: audio.ctx, inputStream: mic.stream, navigator,
      secureContext: window.isSecureContext,
      webAudio: !!(window.AudioContext || window.webkitAudioContext),
      audioWorklet: !!window.AudioWorkletNode,
      wam: typeof window.MusicDawPlugins?.loadWam === 'function',
      nativeBridge: !!window.MusicLabNativeBridge,
      sourceRates: [...usedBufferIds()].map(id => buffers.get(id)?.sourceSampleRate).filter(Boolean),
      preferredRate: project.audioSettings?.preferredSampleRate,
      exportRate: audio.ctx?.sampleRate,
      captureDroppedFrames: audioHealthState.captureDroppedFrames,
      deviceChanged: audioHealthState.deviceChanged,
    });
    if (request !== healthRequest) return;
    audioHealth.dataset.health = result.level;
    audioHealth.dataset.hasIssues = String(!!result.issues.length);
    audioHealth.querySelector('[data-health-label]').textContent = result.label;
    audioHealth.querySelector('summary').setAttribute('aria-label', `${result.label}: ${result.summary} Open audio setup`);
    audioHealth.querySelector('[data-health-summary]').textContent = result.summary;
    const issueHost = audioHealth.querySelector('[data-health-issues]');
    issueHost.hidden = !result.issues.length;
    issueHost.innerHTML = result.issues.map(issue => `<article data-issue-severity="${issue.severity}"><h4>${esc(issue.title)}</h4><p>${esc(issue.message)}</p><p><strong>What to do:</strong> ${esc(issue.action)}</p></article>`).join('');
    audioHealth.querySelector('[data-health-facts]').innerHTML = result.items.map(item =>
      `<div data-fact-state="${item.state}"><dt>${esc(item.label)}</dt><dd>${esc(item.value)}</dd></div>`).join('');
  }
  audioHealth.querySelector('[data-health-refresh]').addEventListener('click', () => { audioHealthState.deviceChanged = false; ctx(); refreshAudioHealth(); });
  audioHealth.querySelector('[data-recording-trim]').addEventListener('change', event => {
    const trim = clamp(Math.round(Number(event.target.value) || 0), -250, 250);
    project.audioSettings ||= {};
    project.audioSettings.recordingTrimMs = trim;
    event.target.value = trim;
    commit();
    status(trim ? `Future microphone takes will move ${Math.abs(trim)} ms ${trim > 0 ? 'earlier' : 'later'}.` : 'Future microphone takes will use automatic timing.');
  });
  audioHealth.querySelector('[data-latency-mode]').addEventListener('change', event => {
    project.audioSettings ||= {};
    project.audioSettings.latencyMode = event.target.value === 'low' ? 'low' : 'balanced';
    commit();
    status(project.audioSettings.latencyMode === 'low' ? 'Low-latency keyboard response is on.' : 'Balanced keyboard response is on.');
  });
  navigator.mediaDevices?.addEventListener?.('devicechange', () => {
    audioHealthState.deviceChanged = true;
    diagnostics?.record('audio-device-changed', 'notice', AudioRuntime.facts(audio.ctx));
    refreshAudioHealth();
  });

  // ── DOM: tracks + timeline ───────────────────────────────────────────────
  let rulerCanvas = null, playheadEl = null, loopEl = null;

  function timelineBeats() {
    const bar = barBeats();
    // Always leave a full screen of grid ahead of the playhead, or the timeline looks like it ends mid-take.
    const screen = Math.max(0, R.scroll.clientWidth - HEAD_W) / ui.pxPerBeat;
    const reach = Math.max(ui.playhead, R.scroll.scrollLeft / ui.pxPerBeat) + screen;
    return Math.max(bar * 32, Math.ceil((songEnd() + bar * 8) / bar) * bar, Math.ceil((reach + bar * 4) / bar) * bar);
  }

  function renderMarkers() {
    const host = root.querySelector('[data-marker-list]');
    if (!host) return;
    host.innerHTML = (project.markers || []).map((m, i) => `<span class="daw-marker">
      <button type="button" class="daw-btn" data-act="marker-go" data-i="${i}" title="Jump to ${esc(m.name)}">▸ ${formatPos(m.b)}</button>
      <input type="text" data-marker-name="${i}" value="${esc(m.name)}" maxlength="24" aria-label="Marker ${i + 1} name">
      <button type="button" class="daw-mini" data-act="marker-loop" data-i="${i}" title="Loop this section">🔁</button>
      <button type="button" class="daw-mini daw-del" data-act="marker-del" data-i="${i}" aria-label="Delete marker ${esc(m.name)}">✕</button></span>`).join('') || '<span class="daw-note">No markers yet.</span>';
  }
  root.addEventListener('change', (e) => {
    const i = e.target.dataset?.markerName;
    if (i === undefined || !project.markers?.[i]) return;
    project.markers[i].name = e.target.value.trim().slice(0, 24) || project.markers[i].name;
    commit();
  });

  function render() {
    window.dispatchEvent(new Event('music-patch-update'));
    renderMarkers();
    R.bpm.value = project.bpm;
    R.sig.value = project.sig.join('/');
    R.master.value = project.masterVolume;
    if (document.activeElement !== R.name) R.name.value = project.name;
    R.snap.value = String(ui.snap);
    audioHealth.querySelector('[data-latency-mode]').value = project.audioSettings?.latencyMode === 'low' ? 'low' : 'balanced';
    if (document.activeElement !== audioHealth.querySelector('[data-recording-trim]')) audioHealth.querySelector('[data-recording-trim]').value = project.audioSettings?.recordingTrimMs || 0;
    renderTracks();
    renderEditor();
    renderDock();
    updateTransportUi();
  }

  // Phones get narrow track headers (name, instrument, M S ●); everything else
  // about a track is one tap away in the Mix tab.
  function measureLayout() {
    const w = R.scroll.clientWidth || root.clientWidth || 800;
    compactHeads = w < 560;
    HEAD_W = compactHeads ? 92 : 210;
    const minimum = compactHeads || COARSE ? 64 : trackDensity === 'fit' ? 32 : 56;
    TRACK_H = quConsole || trackDensity === 'detailed' ? (compactHeads ? 64 : (COARSE ? 122 : 96))
      : trackDensity === 'fit' ? clamp(Math.floor((R.scroll.clientHeight - 30) / Math.max(1, project.tracks.length + 1)), minimum, COARSE ? 122 : 96)
      : minimum;
    KEYS_W = compactHeads ? 52 : 80;
  }

  function setTimelineVars() {
    const ppb = ui.pxPerBeat, bar = barBeats();
    R.tracks.style.setProperty('--daw-head', HEAD_W + 'px');
    R.tracks.style.setProperty('--daw-width', timelineBeats() * ppb + 'px');
    R.tracks.style.setProperty('--daw-beat', ppb + 'px');
    R.tracks.style.setProperty('--daw-bar', ppb * bar + 'px');
    R.tracks.style.setProperty('--daw-track-h', TRACK_H + 'px');
  }

  // Zoom without rebuilding the DOM, so a pinch in progress keeps its touch targets.
  function relayoutTimeline() {
    setTimelineVars();
    R.tracks.querySelectorAll('.daw-clip[data-clip]').forEach((el) => {
      const f = findClip(el.dataset.clip);
      if (!f) return;
      el.style.left = f.clip.start * ui.pxPerBeat + 'px';
      el.style.width = Math.max(6, clipBeats(f.clip) * ui.pxPerBeat) + 'px';
    });
    drawRuler();
    drawPlayhead();
    drawTimeSelection();
  }

  function renderTracks() {
    measureLayout();
    setTimelineVars();
    root.classList.toggle('is-compact', compactHeads);
    root.classList.toggle('has-dense-rows', !quConsole && TRACK_H < (COARSE ? 122 : 96));
    const rows = project.tracks.map((t, i) => trackRowHtml(t, i)).join('');
    R.tracks.innerHTML = `
      <div class="daw-corner"><span>${project.tracks.length} track${project.tracks.length === 1 ? '' : 's'}</span><output data-time-cursor aria-label="Timeline cursor"></output></div>
      <div class="daw-ruler" data-ruler><canvas></canvas></div>
      ${rows}
      <div class="daw-th daw-th-add">
        <button type="button" class="daw-btn" data-act="quick-instrument">＋ Instrument</button>
        <button type="button" class="daw-btn" data-act="add-audio">＋ Audio</button>
      </div>
      <div class="daw-lane daw-lane-add" data-hint><span class="daw-hint">${!project.tracks.length ? 'Add a track to begin, or import audio/MIDI files'
        : COARSE ? 'Double-tap an instrument lane to add a clip · pinch to zoom · tap a clip, then drag it'
          : 'Double-click a lane for a clip · drag the ruler or Shift-drag a lane to select time · Ctrl/⌘ for fine timing'}</span></div>
      <div class="daw-loop" hidden></div>
      <div class="daw-time-selection" hidden></div>
      <div class="daw-playhead"></div>
    `;
    renderSelBar();
    rulerCanvas = R.tracks.querySelector('.daw-ruler canvas');
    playheadEl = R.tracks.querySelector('.daw-playhead');
    loopEl = R.tracks.querySelector('.daw-loop');
    R.tracks.querySelectorAll('canvas[data-clip]').forEach(drawClipCanvas);
    drawRuler();
    drawPlayhead();
    drawTimeSelection();
    drawLiveTake();
  }

  function drawTimeSelection() {
    const el = R.tracks.querySelector('.daw-time-selection');
    if (!el) return;
    const range = ui.timeSelection;
    el.hidden = !range || range.end <= range.start;
    if (el.hidden) return;
    el.style.left = `${HEAD_W + range.start * ui.pxPerBeat}px`;
    el.style.width = `${(range.end - range.start) * ui.pxPerBeat}px`;
  }

  function drawLiveTake() {
    const take = transport.take;
    const track = take && findTrack(take.track);
    const lane = track && R.tracks.querySelector(`.daw-lane[data-lane="${track.id}"]`);
    if (!lane || !transport.recording) return;
    let el = lane.querySelector('.daw-live-take');
    if (!el) {
      el = document.createElement('div');
      el.className = 'daw-live-take';
      el.innerHTML = `<span class="daw-clip-name"></span><canvas aria-hidden="true"></canvas>`;
      lane.append(el);
    }
    const beats = Math.max(0, ui.playhead - transport.recStart);
    el.querySelector('.daw-clip-name').textContent = ui.playhead < transport.recStart ? 'Count-in' : `● Recording ${track.kind === 'audio' ? 'audio' : 'notes'}`;
    el.style.left = `${transport.recStart * ui.pxPerBeat}px`;
    el.style.width = `${Math.max(6, beats * ui.pxPerBeat)}px`;
    const canvas = el.querySelector('canvas');
    const width = Math.min(4000, Math.max(6, beats * ui.pxPerBeat));
    const height = Math.max(24, TRACK_H - 22);
    if (!canvas || width < 7) return;
    const g = fitCanvas(canvas, width, height);
    const mid = height / 2;
    g.fillStyle = 'rgba(255,255,255,.9)';
    if (track.kind === 'audio') {
      const duration = Math.max(0.025, beats * spb());
      for (let x = 0; x < width; x++) {
        const a = Math.floor(x / width * duration / 0.025);
        const b = Math.max(a + 1, Math.floor((x + 1) / width * duration / 0.025));
        let peak = 0;
        for (let i = a; i < b; i++) peak = Math.max(peak, liveTake.peaks[i] || 0);
        const amp = Math.max(0.5, Math.min(1, peak) * (mid - 2));
        g.fillRect(x, mid - amp, 1, amp * 2);
      }
    } else {
      const notes = take.notes.concat([...take.open.values()].map(n => ({ pitch: n.key, start: n.beat, duration: ui.playhead - n.beat })));
      for (const note of notes) {
        const x = (note.start - transport.recStart) * ui.pxPerBeat;
        const y = 5 + ((108 - note.pitch) % 18 + 18) % 18 / 18 * (height - 12);
        g.fillRect(x, y, Math.max(3, note.duration * ui.pxPerBeat), 5);
      }
    }
  }

  function renderSelBar() {
    const t = findTrack(ui.selTrack) || project.tracks[0];
    selBar.hidden = !compactHeads || !t;
    if (selBar.hidden) { selBar.innerHTML = ''; return; }
    const refocus = selBar.contains(document.activeElement) ? document.activeElement.dataset.tr : null;
    selBar.dataset.track = t.id;
    selBar.style.setProperty('--tc', t.color);
    selBar.innerHTML = `
      <span class="daw-selbar-name"><i aria-hidden="true"></i>${esc(t.name)}</span>
      <button type="button" class="daw-btn daw-selbar-btn" data-tr="mute" aria-label="Mute ${esc(t.name)}" aria-pressed="${t.mute}">M</button>
      <button type="button" class="daw-btn daw-selbar-btn" data-tr="solo" aria-label="Solo ${esc(t.name)}" aria-pressed="${t.solo}">S</button>
      <button type="button" class="daw-btn daw-selbar-btn daw-arm" data-tr="arm" aria-label="Arm ${esc(t.name)} for recording" aria-pressed="${t.armed}">●</button>
      <button type="button" class="daw-btn daw-selbar-btn daw-danger" data-tr="delete" aria-label="Delete ${esc(t.name)}">🗑</button>`;
    if (refocus) selBar.querySelector(`[data-tr="${refocus}"]`)?.focus({ preventScroll: true });
  }

  // ── DOM: dock (Edit / Play / Mix / FX tabs) ─────────────────────────────
  function setTab(id, focus) {
    if (!DOCK_TABS.some(([t]) => t === id)) return;
    if (root.dataset.view === 'channels' && id !== 'mix') setWorkspaceView('instrument');
    const changed = ui.tab !== id;
    if (changed) silenceLive();
    ui.tab = id;
    renderDock();
    if (id === 'edit' && changed) drawRoll();
    if (focus) root.querySelector(`[data-tab="${id}"]`).focus();
  }

  function renderDock() {
    root.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === ui.tab;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    $('tools').hidden = ui.tab !== 'tools';
    if (ui.tab === 'tools') renderChannel();
    else disposeExperiences();
    R.editor.hidden = ui.tab !== 'edit';
    R.play.hidden = ui.tab !== 'play';
    R.mixer.hidden = ui.tab !== 'mix';
    R.effects.hidden = ui.tab !== 'fx';
    if (ui.tab === 'play') renderPlay();
    if (ui.tab === 'mix') renderMixer();
    if (ui.tab === 'fx') renderEffects();
  }

  root.querySelector('.daw-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) setTab(b.dataset.tab);
  });
  root.querySelector('.daw-tabs').addEventListener('keydown', (e) => {
    const ids = DOCK_TABS.map(([t]) => t), i = ids.indexOf(ui.tab);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ids.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    setTab(ids[(next + ids.length) % ids.length], true);
  });

  // Re-rendering a panel rebuilds its controls; keep keyboard focus on the same one.
  function keepFocus(host, fn) {
    const a = document.activeElement;
    const key = a && host.contains(a) ? a.dataset.focus : null;
    fn();
    if (key) { const el = host.querySelector(`[data-focus="${key}"]`); if (el) el.focus({ preventScroll: true }); }
  }

  // ── Play tab: on-screen keyboard / drum pads ────────────────────────────
  function playTarget() {
    const armed = armedTrack();
    if (armed && hasInstrumentExperience(armed)) return armed;
    const chosen = findTrack(ui.playTrack);
    if (chosen && hasInstrumentExperience(chosen)) return chosen;
    const sel = findTrack(ui.selTrack);
    if (sel && sel.kind === 'instrument') return hasInstrumentExperience(sel) ? sel : null;
    return project.tracks.find(hasInstrumentExperience) || null;
  }

  // Arms the instrument track the keys play, without re-rendering the Play tab
  // under the fingers that are pressing it.
  function armForPlay(track) {
    if (track.armed || !hasInstrumentExperience(track)) return;
    void prepareSamples(ctx(), [track]);
    if (transport.recording || finishingTake) return;
    ++armRequest;
    silenceLive();
    project.tracks.forEach((t) => { t.armed = t === track; });
    releaseMic();
    setAudioSession();
    renderTracks();
    const who = R.play.querySelector('[data-play-armed]');
    if (who) who.textContent = 'armed';
  }

  function renderPlay() {
    keepFocus(R.play, () => {
      const track = playTarget();
      const instruments = project.tracks.filter(hasInstrumentExperience);
      if (!track) {
        R.play.innerHTML = '<p class="daw-note">Add an instrument experience to a channel to play it here. <button type="button" class="daw-btn" data-act="channel-tools" data-focus="add">Open channel rack</button></p>';
        return;
      }
      ui.playTrack = track.id;
      const drums = track.instrument === 'drums';
      ui.playOct=Number(track.experienceState?.keyboard?.octave ?? track.experienceState?.controllerOctave ?? 4);
      const audioArmed = project.tracks.find((t) => t.armed && t.kind === 'audio');
      R.play.innerHTML = `
        <div class="daw-bar daw-ed-bar daw-play-bar"><div class="daw-group">
          <label class="daw-field"><span>Play</span><select data-play="track" data-focus="track" aria-label="Track the on-screen keys play">
            ${instruments.map((t) => `<option value="${t.id}"${t === track ? ' selected' : ''}>${esc(t.name)} · ${INSTRUMENTS[t.instrument]}</option>`).join('')}
          </select></label>
          ${drums ? '' : `<button type="button" class="daw-btn" data-play="oct" data-by="-1" data-focus="oct-" aria-label="Octave down">− Oct</button>
          <span class="daw-oct" aria-live="polite">C${ui.playOct}</span>
          <button type="button" class="daw-btn" data-play="oct" data-by="1" data-focus="oct+" aria-label="Octave up">Oct +</button>`}
          <button type="button" class="daw-btn daw-rec" data-act="record" data-focus="rec" title="Record what you play on this track">⏺ Record</button>
        </div></div>
        <p class="daw-note">${audioArmed ? `“${esc(audioArmed.name)}” is armed for the microphone; touching the keys switches recording to “${esc(track.name)}”. `
          : track.armed ? `“${esc(track.name)}” is <span data-play-armed>armed</span>. ` : `Touching a key arms “${esc(track.name)}”. `}
          ${drums ? 'Several fingers at once work. Tap nearer the bottom of a pad to hit harder.' : 'Slide across keys to glide · press lower on a key to play louder · several fingers make chords.'}</p>
        ${drums ? padsHtml() : keysHtml()}`;
    });
  }

  function padsHtml() {
    return `<div class="daw-pads" data-keys role="group" aria-label="Drum pads">${PADS.map(([key, label]) =>
      `<button type="button" class="daw-pad" data-pitch="${key}" data-drum="1" aria-label="${label}">${label}</button>`).join('')}</div>`;
  }

  function keysHtml() {
    const width = R.play.clientWidth || root.clientWidth || 360;
    const whites = clamp(Math.floor(width / (COARSE ? 46 : 40)), 7, 24);
    const startPitch = 12 * (ui.playOct + 1);
    const keys = [];
    let p = startPitch, w = 0;
    while (w < whites) {
      const black = [1, 3, 6, 8, 10].includes(p % 12);
      if (!black) w++;
      keys.push({ p, black, left: w - 1 });   // for a black key: the white key to its left
      p++;
    }
    const pct = 100 / whites;
    return `<div class="daw-keys" data-keys role="group" aria-label="Keyboard, ${noteLabel(startPitch)} to ${noteLabel(keys[keys.length - 1].p)}" style="--whites:${whites}">
      ${keys.filter((k) => !k.black).map((k) => `<button type="button" class="daw-key" data-pitch="${k.p}" aria-label="${noteLabel(k.p)}">${k.p % 12 === 0 ? noteLabel(k.p) : ''}</button>`).join('')}
      ${keys.filter((k) => k.black).map((k) => `<button type="button" class="daw-key is-black" data-pitch="${k.p}" aria-label="${noteLabel(k.p)}" style="left:calc(${(k.left + 1) * pct}% - ${pct * 0.3}%);width:${pct * 0.6}%"></button>`).join('')}
    </div>`;
  }

  // Multi-touch: every finger is its own note; sliding moves that finger's note.
  const fingers = new Map();   // pointerId → { pitch, el, drum }
  function keyVelocity(el, clientY) {
    const r = el.getBoundingClientRect();
    return clamp(0.35 + 0.65 * ((clientY - r.top) / Math.max(1, r.height)), 0.2, 1);
  }
  function fingerOn(id, el, clientY) {
    const track = playTarget();
    if (!track) return;
    armForPlay(track);
    if (!track.armed) return;
    const pitch = Number(el.dataset.pitch), drum = !!el.dataset.drum;
    noteOn(pitch, keyVelocity(el, clientY), drum);
    el.classList.add('is-down');
    fingers.set(id, { pitch, el, drum });
  }
  function fingerOff(id) {
    const f = fingers.get(id);
    if (!f) return;
    fingers.delete(id);
    if (![...fingers.values()].some((o) => o.pitch === f.pitch)) { noteOff(f.pitch); f.el.classList.remove('is-down'); }
  }
  R.play.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('[data-pitch]');
    if (!el || e.button > 0) return;
    e.preventDefault();
    try { el.releasePointerCapture(e.pointerId); } catch (_e) { /* not captured */ }
    fingerOn(e.pointerId, el, e.clientY);
  });
  R.play.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f || f.drum) return;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    const el = under && under.closest && under.closest('.daw-keys [data-pitch]');
    if (!el || el === f.el) return;
    fingerOff(e.pointerId);
    fingerOn(e.pointerId, el, e.clientY);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => R.play.addEventListener(type, (e) => {
    if (type === 'pointerleave' && e.pointerType !== 'mouse') return;
    fingerOff(e.pointerId);
  }));
  // Keyboard users: Enter/Space on a focused key plays it.
  R.play.addEventListener('keydown', (e) => {
    const el = e.target.closest('[data-pitch]');
    if (!el || (e.key !== 'Enter' && e.key !== ' ') || e.repeat) return;
    e.preventDefault();
    e.stopPropagation();
    fingerOn('key', el, el.getBoundingClientRect().bottom - 4);
  });
  R.play.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') fingerOff('key'); });
  window.addEventListener('pointerup', e => fingerOff(e.pointerId));
  window.addEventListener('pointercancel', e => fingerOff(e.pointerId));
  R.play.addEventListener('focusout', e => { if (e.target.matches('[data-pitch]')) fingerOff('key'); });
  R.play.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-pitch]')) e.preventDefault(); });
  R.play.addEventListener('change', (e) => {
    if (e.target.dataset.play !== 'track') return;
    const t = findTrack(e.target.value);
    if (!t) return;
    ui.playTrack = t.id;
    armForPlay(t);
    renderPlay();
  });
  R.play.addEventListener('click', (e) => {
    const b = e.target.closest('[data-play="oct"]');
    if (!b) return;
    ui.playOct = clamp(ui.playOct + Number(b.dataset.by), 1, 6);
    const track=playTarget();if(track){track.experienceState ||= {};if(track.tools.includes('keyboard')){track.experienceState.keyboard ||= {};track.experienceState.keyboard.octave=ui.playOct;}else track.experienceState.controllerOctave=ui.playOct;scheduleSave();}
    renderPlay();
  });

  // ── Mix tab: one channel strip per track + master ───────────────────────
  const toDb = (g) => (g <= 0.0001 ? '−∞' : (20 * Math.log10(g)).toFixed(1));
  const panLabel = (p) => (Math.abs(p) < 0.025 ? 'C' : (p < 0 ? 'L' : 'R') + Math.round(Math.abs(p) * 100));

  function consoleFader(track) {
    const send = ui.mixBank !== 'main', index = Number(ui.mixBank);
    const value = send ? (track.sends?.[index] || 0) : track.volume;
    const name = send ? `FX ${index ? 'B' : 'A'} send` : 'Main LR';
    return `<label class="daw-strip-fader qu-main-fader"><span>${name}</span><input type="range" data-mx="${send ? 'send' : 'volume'}" ${send ? `data-send="${index}"` : ''} data-focus="${track.id}-console" min="0" max="${send ? 1 : 1.2}" step="0.01" value="${value}" aria-label="${esc(track.name)} ${name}"><output>${send ? Math.round(value * 100) + '%' : toDb(value) + ' dB'}</output></label>`;
  }
  function renderMixer() {
    keepFocus(R.mixer, () => {
      R.mixer.innerHTML = `${root.dataset.view === 'channels' ? '<div class="daw-console-toolbar"><strong>Channel desk</strong><span>Arm a channel, then use Record in the master transport. All clips play in their arrangement positions.</span><button type="button" class="daw-btn" data-act="quick-instrument">＋ Instrument</button><button type="button" class="daw-btn" data-act="add-audio">＋ Audio</button></div>' : ''}${quConsole ? `<div class="qu-bank" role="group" aria-label="Fader assignment"><strong>FADERS →</strong><button type="button" class="daw-btn" data-act="qu-soundcheck">＋ Soundcheck band</button>${[['main','Main LR'],['0','FX A sends'],['1','FX B sends']].map(([id,name]) => `<button type="button" class="daw-btn" data-qu-bank="${id}" aria-pressed="${ui.mixBank === id}">${name}</button>`).join('')}<span>FX sends are post-fader effects buses, not separate monitor outputs.</span></div>` : ''}<div class="daw-strips">${project.tracks.map((t) => `
        <div class="daw-strip${t.id === ui.selTrack ? ' is-selected' : ''}" data-strip="${t.id}" style="--tc:${t.color}">
          <div class="daw-strip-head">
            <input class="daw-th-name" data-mx="name" data-focus="${t.id}-name" value="${esc(t.name)}" maxlength="40" aria-label="${esc(t.name)} name">
            ${t.kind === 'instrument'
              ? hasInstrumentExperience(t) ? `<select data-mx="instrument" data-focus="${t.id}-inst" aria-label="${esc(t.name)} instrument">${instrumentOptions(t.instrument)}</select>` : '<button type="button" class="daw-btn" data-mx="tools">Add instrument experience</button>'
              : '<span class="daw-tag">🎙 Audio</span>'}
          </div>
          ${root.dataset.view === 'channels' ? `<div class="daw-channel-clips" aria-label="${esc(t.name)} recorded clips"><span class="daw-console-label">${t.clips.length} clip${t.clips.length === 1 ? '' : 's'}</span>${t.clips.length ? t.clips.map(c => `<button type="button" class="daw-console-clip${c.muted ? ' is-muted' : ''}" data-mx="clip" data-console-clip="${c.id}" title="Edit ${esc(c.name)}">${c.type === 'audio' ? '≋' : '♫'} ${esc(c.name)}</button>`).join('') : '<span class="daw-console-empty">Arm this channel,<br>then press Record.</span>'}</div><button type="button" class="daw-btn daw-console-detail" data-mx="tools">Channel / EQ</button>` : ''}
          ${quConsole ? `<button type="button" class="daw-btn qu-sel" data-mx="select" aria-label="Select ${esc(t.name)} channel" aria-pressed="${t.id === ui.selTrack}">SEL · Channel</button><button type="button" class="daw-btn qu-safe" data-mx="safe" aria-label="Scene safe ${esc(t.name)}" aria-pressed="${!!t.mixSafe}">SAFE</button>` : ''}
          <div class="daw-strip-btns">
            <button type="button" class="daw-mini" data-mx="mute" data-focus="${t.id}-m" aria-label="Mute ${esc(t.name)}" aria-pressed="${t.mute}">M</button>
            <button type="button" class="daw-mini" data-mx="solo" data-focus="${t.id}-s" aria-label="Solo ${esc(t.name)}" aria-pressed="${t.solo}">S</button>
            <button type="button" class="daw-mini daw-arm" data-mx="arm" data-focus="${t.id}-a" aria-label="Arm ${esc(t.name)} for recording" aria-pressed="${t.armed}">●</button>
            <button type="button" class="daw-btn daw-fx-btn" data-mx="fx" data-focus="${t.id}-fx" aria-label="Effects on ${esc(t.name)}">FX${(t.effects || []).length ? ' ' + t.effects.length : ''}</button>
            <button type="button" class="daw-mini daw-del" data-mx="delete" data-focus="${t.id}-del" aria-label="Delete ${esc(t.name)}">✕</button>
          </div>
          ${quConsole ? consoleFader(t) : `<label class="daw-strip-fader daw-console-volume"><span>Vol</span><input type="range" data-mx="volume" data-focus="${t.id}-vol" min="0" max="1.2" step="0.01" value="${t.volume}" aria-label="${esc(t.name)} volume"><output>${toDb(t.volume)} dB</output></label>`}
          <label class="daw-strip-fader"><span>Pan</span><input type="range" data-mx="pan" data-focus="${t.id}-pan" min="-1" max="1" step="0.05" value="${t.pan}" aria-label="${esc(t.name)} pan"><output>${panLabel(t.pan)}</output></label>
          ${quConsole ? '' : (project.returns || []).map((r, i) => `<label class="daw-strip-fader"><span>${esc(r.id)}</span><input type="range" data-mx="send" data-send="${i}" data-focus="${t.id}-send${i}" min="0" max="1" step="0.01" value="${t.sends?.[i] || 0}" aria-label="${esc(t.name)} send to ${esc(r.name)}"><output>${Math.round((t.sends?.[i] || 0) * 100)}%</output></label>`).join('')}
          <span class="daw-meter daw-strip-meter" aria-hidden="true"><i data-strip-meter="${t.id}"></i></span>
        </div>`).join('')}
        ${(project.returns || []).map((r, i) => `<div class="daw-strip daw-strip-return" data-return="${i}">
          <div class="daw-strip-head"><input class="daw-th-name" data-rt="name" data-focus="ret${i}-name" value="${esc(r.name)}" maxlength="24" aria-label="Return ${esc(r.id)} name">
            <select data-rt="type" data-focus="ret${i}-type" aria-label="Return ${esc(r.id)} effect">${ProjectModel.RETURN_TYPES.map(type => `<option value="${type}"${type === r.type ? ' selected' : ''}>${esc(window.AudioEffects.registry[type]?.name || type)}</option>`).join('')}</select></div>
          <span class="daw-tag">Return ${esc(r.id)} · tracks feed it with their ${esc(r.id)} send</span>
          <label class="daw-strip-fader daw-console-volume"><span>Vol</span><input type="range" data-rt="volume" data-focus="ret${i}-vol" min="0" max="1.2" step="0.01" value="${r.volume}" aria-label="Return ${esc(r.id)} volume"><output>${toDb(r.volume)} dB</output></label>
        </div>`).join('')}
        <div class="daw-strip daw-strip-master">
          <div class="daw-strip-head"><strong>Master</strong><span class="daw-tag">Everything you hear and export</span></div>
          <label class="daw-strip-fader daw-console-volume"><span>Vol</span><input type="range" data-mx="master" data-focus="master" min="0" max="1.2" step="0.01" value="${project.masterVolume}" aria-label="Master volume"><output>${toDb(project.masterVolume)} dB</output></label>
          <span class="daw-meter daw-strip-meter" aria-hidden="true"><i data-strip-meter="master"></i></span>
        </div>
      </div>
      <div class="daw-bar daw-snapshots" aria-label="Mix scenes and snapshots">
        <button type="button" class="daw-btn" data-act="snap-save" title="Remember every fader, pan, send, mute, solo, EQ and effect setting">${quConsole ? 'Store mix scene' : '📸 Save mix snapshot'}</button>
        ${(project.mixSnapshots || []).map((m, i) => `<span class="daw-marker"><button type="button" class="daw-btn" data-act="snap-recall" data-i="${i}" title="Recall ${esc(m.name)}">${esc(m.name)}</button><button type="button" class="daw-mini daw-del" data-act="snap-del" data-i="${i}" aria-label="Delete ${esc(m.name)}">✕</button></span>`).join('')}
        <span class="daw-note">Compare two mixes: save A, change things, save B, then flip between them.</span>
      </div>
      <div class="daw-analysis">
        <figure><canvas data-spectrum width="600" height="140" aria-label="Spectrum of the master output"></canvas><figcaption>Spectrum (20 Hz – 20 kHz): where the mix's energy sits. A big bump down low is mud; a spike is a ringing note.</figcaption></figure>
        <figure><canvas data-stereo width="140" height="140" aria-label="Stereo image of the master output"></canvas><figcaption>Stereo: correlation <output data-correlation>—</output>. Near +1 is mono-safe; below 0 parts cancel on a phone speaker.</figcaption></figure>
      </div>
      <p class="daw-note">Sends (A, B) feed the shared return buses at the right: one reverb for the whole song. Solo (S) plays only the soloed tracks; mute (M) silences one. Meters turn red when a track is too loud — pull its fader down.</p>`;
    });
  }

  R.mixer.addEventListener('click', (e) => {
    const bank = e.target.closest('[data-qu-bank]');
    if (bank) { ui.mixBank = bank.dataset.quBank; renderMixer(); return; }
    const b = e.target.closest('button[data-mx]'), strip = e.target.closest('[data-strip]');
    const track = strip && findTrack(strip.dataset.strip);
    if (!b || !track) return;
    const what = b.dataset.mx;
    if (what === 'clip') { const clip = track.clips.find(c => c.id === b.dataset.consoleClip); if (clip) { select(track.id, clip.id); setPlayhead(clip.start); setTab('edit'); } return; }
    if (what === 'select') { ui.selTrack = track.id; setTab('tools'); }
    else if (what === 'safe') { track.mixSafe = !track.mixSafe; commit(); }
    else if (what === 'mute' || what === 'solo') { track[what] = !track[what]; commit(); }
    else if (what === 'arm') setArmed(track, !track.armed);
    else if (what === 'delete') deleteTrack(track.id);
    else if (what === 'tools') {ui.selTrack=track.id;setTab('tools');}
    else if (what === 'fx') { effectsTrack = track.id; setTab('fx'); }
  });
  R.mixer.addEventListener('input', (e) => {
    const el = e.target, what = el.dataset.mx, out = el.parentElement.querySelector('output');
    if (what === 'master') {
      project.masterVolume = Number(el.value);
      R.master.value = el.value;
      if (out) out.textContent = toDb(project.masterVolume) + ' dB';
      applyMix();
      return;
    }
    const ret = el.closest('[data-return]');
    if (ret && el.dataset.rt === 'volume') {
      project.returns[Number(ret.dataset.return)].volume = Number(el.value);
      if (out) out.textContent = toDb(Number(el.value)) + ' dB';
      applyMix();
      return;
    }
    const track = findTrack(el.closest('[data-strip]') && el.closest('[data-strip]').dataset.strip);
    if (track && what === 'send') {
      track.sends ||= [0, 0];
      track.sends[Number(el.dataset.send)] = Number(el.value);
      if (out) out.textContent = Math.round(Number(el.value) * 100) + '%';
      // The console bank and the small send control represent the same parameter.
      el.closest('[data-strip]').querySelectorAll(`[data-mx="send"][data-send="${el.dataset.send}"]`).forEach(other => {
        if (other === el) return;
        other.value = el.value;
        other.parentElement.querySelector('output').textContent = Math.round(Number(el.value) * 100) + '%';
      });
      applyMix();
      return;
    }
    if (!track || (what !== 'volume' && what !== 'pan')) return;
    track[what] = Number(el.value);
    if (out) out.textContent = what === 'volume' ? toDb(track.volume) + ' dB' : panLabel(track.pan);
    applyMix();
  });
  R.mixer.addEventListener('change', (e) => {
    const el = e.target, what = el.dataset.mx;
    if (what === 'master') { commit(); return; }
    const ret = el.closest('[data-return]');
    if (ret) {
      const r = project.returns[Number(ret.dataset.return)];
      if (el.dataset.rt === 'name') r.name = el.value.trim().slice(0, 24) || r.name;
      if (el.dataset.rt === 'type' && ProjectModel.RETURN_TYPES.includes(el.value)) { r.type = el.value; r.params = {}; }
      commit();
      return;
    }
    const track = findTrack(el.closest('[data-strip]') && el.closest('[data-strip]').dataset.strip);
    if (!track) return;
    if (what === 'name') track.name = el.value.trim().slice(0, 40) || track.name;
    if (what === 'instrument') { if (transport.recording || finishingTake) { renderMixer(); return; } silenceLive(); track.instrument = el.value; syncInstrumentExperience(track); }
    commit();
  });

  // Learning modules attach to a channel; their notes use the same clips as the roll.
  let mountedExperiences = [];
  function stopExperiences() { mountedExperiences.forEach(module => module.stop()); }
  function disposeExperiences() { mountedExperiences.forEach(module => module.dispose()); mountedExperiences = []; }
  function hasInstrumentExperience(track) { return track?.kind === 'instrument' && (track.tools || []).some(id => window.MusicChannelExperiences.registry[id]?.role === 'instrument'); }
  function syncInstrumentExperience(track, create = false) {
    if (!create && !hasInstrumentExperience(track)) return;
    if (audio.ctx) void prepareSamples(audio.ctx, [track]);
    const id=track.instrument==='drums'?'drumkit':track.instrument==='pluck'?'guitar':track.instrument==='synth'?'synthlab':'keyboard';
    track.tools=track.tools.filter(key=>window.MusicChannelExperiences.registry[key]?.role!=='instrument');track.tools.push(id);
  }
  const CHANNEL_TOOLS = {
    ...window.MusicChannelExperiences.registry,
    notation: { name: 'Sheet notation + note list', accepts: t => t.kind === 'instrument' && t.instrument !== 'drums', lesson: 'lessons/music/theory/sheet-music-trainer.html' },
    rhythm: { name: 'Drum step sequencer', accepts: t => t.instrument === 'drums', lesson: 'lessons/music/instruments/drums.html' },
  };
  const TOOL_LABEL = {
    keyboard: ['Piano', 'Keys with octave shift'], guitar: ['Guitar', 'Fretboard, strum the strings'],
    drumkit: ['Drum kit', 'Pads: kick, snare, hats'], synthlab: ['Synth', 'Shape the envelope, play'],
    harmony: ['Chords', 'Chord shapes + circle of fifths'], theory: ['Scales', 'Scales + interval ear training'],
    notation: ['Notation', 'Staff view + note list'], rhythm: ['Step sequencer', '16-step drum grid'],
  };
  function toolTile(id, track) {
    const d = CHANNEL_TOOLS[id], [label, blurb] = TOOL_LABEL[id] || [d.name, ''];
    const on = (track.tools || []).includes(id);
    return `<button type="button" class="daw-tile${on ? ' is-on' : ''}" data-tool-add="${id}" aria-label="Add ${esc(d.name)}${on ? ' (installed)' : ''}" ${on ? 'disabled' : ''}><strong>${esc(label)}</strong><small>${on ? '✓ In use' : esc(blurb)}</small></button>`;
  }
  function channelTarget() { return findTrack(ui.selTrack) || project.tracks[0]; }
  function channelClip(track) { const sel = selected(); return sel?.track === track ? sel.clip : track.clips.find(c => c.type === 'midi'); }
  function ensureChannelClip(track) {
    let clip = channelClip(track);
    if (!clip) clip = newMidiClip(track, floorTo(Math.max(0, ui.playhead), barBeats()), barBeats());
    select(track.id, clip.id);
    return clip;
  }
  function notationSvg(clip) {
    const mn = window.MusicNotation;
    if (!mn || !clip.notes.length) return '<p class="daw-note">Add notes below, draw in Edit, or record a performance.</p>';
    const notes = [...clip.notes].sort((a,b) => a.start-b.start).slice(0, 64), width = Math.max(320, clip.length * 75 + 100);
    let out = [0,1,2,3,4].map(i => `<line x1="12" x2="${width-12}" y1="${80+i*12}" y2="${80+i*12}" stroke="currentColor"/>`).join('') + mn.clef('treble', 18, 128, 6);
    notes.forEach(n => {
      const pitch = mn.fromMidi(n.pitch), step = pitch.diatonic - mn.clefs.treble.bottom, x = 85+n.start*75, y = 128-step*6;
      mn.ledgerSteps(step).forEach(k => { out += `<line x1="${x-12}" x2="${x+12}" y1="${128-k*6}" y2="${128-k*6}" stroke="currentColor"/>`; });
      if (pitch.a) out += mn.accidental(pitch.a, x-25, y, 12);
      const dur = [4,2,1,.5,.25].reduce((a,b) => Math.abs(b-n.duration)<Math.abs(a-n.duration)?b:a);
      out += mn.note(x,y,12,dur,false,step<4,'',step%2===0);
    });
    const ys=notes.map(n=>128-(mn.fromMidi(n.pitch).diatonic-mn.clefs.treble.bottom)*6), top=Math.min(50,...ys)-50, bottom=Math.max(145,...ys)+50;
    return `<div class="daw-score"><svg viewBox="0 ${top} ${width} ${bottom-top}" width="${width}" height="240" role="img" aria-label="Treble staff preview. Exact pitches and timings are editable in the note list below.">${out}</svg></div><p class="daw-note">Staff preview uses sharp spellings and the nearest basic duration; chords share an onset. The note list preserves exact timing. First 64 notes shown.</p>`;
  }
  let lessonCatalog = [];
  fetch(siteURL('data/lessons.json')).then(r => r.json()).then(data => {
    lessonCatalog = (data.lessons || []).filter(l => l.url?.startsWith('lessons/music/') || (l.url?.startsWith('lessons/technical-elements/') && /audio|acoustic|microphone|eq-|cymatic/.test(l.url)));
    if (ui.tab === 'tools') renderChannel();
  }).catch(() => {});

  // ── Channel console: an analog-style strip (preamp → EQ → inserts → fader) ──
  const MK = window.MusicDawControls;
  const FLOW_LESSONS = { input: 'lessons/technical-elements/audio-engineering/live-audio-signal-chain.html', eq: 'lessons/technical-elements/audio-engineering/eq-problem-frequency.html', inserts: 'lessons/technical-elements/audio-engineering/audio-compression.html', output: 'lessons/technical-elements/audio-engineering/audio-mixer-signal-flow.html' };
  const decimalsOf = step => (String(step).split('.')[1] || '').length;
  const eqDisplay = { source: 'both', smoothing: .75, peaks: true, freeze: false };
  let eqCanvas = null, eqView = null, analysingEQ = null;
  function drawChannelEQ() {
    const canvas = ui.tab === 'tools' && !document.hidden ? $('tools').querySelector('[data-channel-spectrum]') : null;
    const track = canvas && channelTarget();
    const rect = canvas?.getBoundingClientRect();
    const visible = rect?.width && rect.bottom >= 0 && rect.top <= innerHeight;
    const processor = visible && track && audio.mix?.strips.get(track.id)?.eq;
    if (analysingEQ && analysingEQ !== processor) { analysingEQ.releaseAnalysis(); analysingEQ = null; }
    if (!visible || !track) return;
    if (canvas !== eqCanvas) { eqCanvas = canvas; eqView = ChannelEQ.view(canvas); }
    analysingEQ = processor || null;
    eqView.draw(processor, ProjectModel.normalizeStrip(track.strip), eqDisplay, rect);
  }
  function eqPanelHtml(strip) {
    const L = ProjectModel.STRIP_LIMITS;
    const knob = (key, label, short, def, fmt = 'db') => MK.knob({ key, label, short, min: L[key][0], max: L[key][1], step: fmt === 'hz' ? 0 : fmt === 'db' ? .5 : .1, def, value: strip[key], fmt, scale: fmt === 'hz' ? 'log' : 'lin', bipolar: fmt === 'db', size: 'sm', attrs: 'data-scope="strip"' });
    const band = (name, color, knobs) => `<fieldset class="mc-eq-band" style="--band-color:${color}"><legend>${name}</legend><div class="mc-knobs">${knobs}</div></fieldset>`;
    const p = ChannelEQ.presets[strip.eqPreset];
    return `<div class="mc-eq-patch">
      <label>Sound preset<select data-eq-preset><option value="custom" disabled ${strip.eqPreset === 'custom' ? 'selected' : ''}>Custom · edited</option>${Object.entries(ChannelEQ.presets).map(([id, preset]) => `<option value="${id}" ${strip.eqPreset === id ? 'selected' : ''}>${esc(preset.name)}</option>`).join('')}</select></label>
      <label>Rack faceplate<select data-eq-style>${[['studio', 'Studio metal'], ['amber', 'Amber Analog · wood & charcoal'], ['crystal', 'Crystal FM · teal & membrane'], ['slate', 'Slate Console · console grey']].map(([id, name]) => `<option value="${id}" ${strip.eqStyle === id ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select></label>
    </div>
    <p class="mc-hint mc-eq-description">${esc(p?.note || 'Your own tone settings. Choose a sound preset for a new starting point, or keep shaping each band.')}</p>
    <figure class="mc-eq-screen">
      <canvas data-channel-spectrum role="img" aria-label="Channel frequency analyser, 20 Hz to 20 kHz. Input and output spectrum use the left dBFS scale; EQ response uses the right plus or minus 18 dB scale. ${strip.eqOn ? 'EQ in circuit.' : 'EQ bypassed.'}"></canvas>
      <figcaption><span class="mc-trace-input">Input</span><span class="mc-trace-output">Output</span><span class="mc-trace-curve">EQ curve (right scale)</span><span class="mc-trace-peaks">Peak hold</span></figcaption>
    </figure>
    <div class="mc-eq-display">
      <label>Trace<select data-eq-display="source"><option value="both" ${eqDisplay.source === 'both' ? 'selected' : ''}>Input + output</option><option value="input" ${eqDisplay.source === 'input' ? 'selected' : ''}>Input</option><option value="output" ${eqDisplay.source === 'output' ? 'selected' : ''}>Output</option></select></label>
      <label>Response<select data-eq-display="smoothing">${[[.3, 'Fast'], [.75, 'Smooth'], [.92, 'Slow']].map(([v, label]) => `<option value="${v}" ${eqDisplay.smoothing === v ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
      <label><input type="checkbox" data-eq-display="peaks" ${eqDisplay.peaks ? 'checked' : ''}>Peak hold</label>
      <button type="button" class="mk-btn" data-eq-freeze aria-pressed="${eqDisplay.freeze}">${eqDisplay.freeze ? 'Resume display' : 'Freeze display'}</button>
    </div>
    <div class="mc-eq-bands">
      ${band('Low shelf', '#efb477', knob('lo', 'Low shelf gain', 'Gain', 0) + knob('loF', 'Low shelf frequency', 'Freq', 100, 'hz'))}
      ${band('Low mid', '#83c69c', knob('mid', 'Mid bell gain', 'Gain', 0) + knob('midF', 'Mid frequency', 'Freq', 1000, 'hz') + knob('midQ', 'Low mid bandwidth Q', 'Q', 1, ''))}
      ${band('High mid', '#85c9e1', knob('upper', 'High mid gain', 'Gain', 0) + knob('upperF', 'High mid frequency', 'Freq', 3000, 'hz') + knob('upperQ', 'High mid bandwidth Q', 'Q', 1, ''))}
      ${band('High shelf', '#d8b0e8', knob('hi', 'High shelf gain', 'Gain', 0) + knob('hiF', 'High shelf frequency', 'Freq', 8000, 'hz'))}
    </div>
    <div class="mc-eq-filter">
      <div class="mc-switches">${MK.sw({ attrs: 'data-ch-switch="eqOn"', on: strip.eqOn, tone: 'green', text: 'EQ <small>In</small>', label: 'EQ in circuit', title: 'Bypass all four bands and the resonant filter to compare' })}</div>
      ${MK.sw({ attrs: 'data-ch-switch="lowpass"', on: strip.lowpass, tone: 'amber', text: 'Low-pass <small>24 dB/oct</small>', label: 'Resonant low-pass filter in circuit' })}
      <div class="mc-knobs">${knob('cutoff', 'Low-pass cutoff frequency', 'Cutoff', 20000, 'hz')}${knob('resonance', 'Low-pass resonance emphasis', 'Emphasis', .707, '')}</div>
      <p class="mc-hint">Lower Cutoff for a darker tone. Emphasis lifts the edge of the filter.</p>
    </div>`;
  }
  // Teaching panels that sit above an insert's knobs (compressor curve, reverb decay screen).
  function insertPanelHtml(effect, params, index) {
    if (effect.type === 'punch-compressor') return window.MusicLabCompressor.panel(params, index, effect.bypass);
    if (effect.type === 'studio-reverb') return window.MusicLabReverb.panel(params, index, effect.bypass);
    return '';
  }
  function insertKnob(effectIndex, definition, control, params) {
    const log = control.scale ? control.scale === 'log' : control.min > 0 && control.max / control.min >= 50;
    if (definition === window.AudioEffects.registry['studio-reverb']) return `<div class="mr-fader"><span>${control.short || control.label}</span>${MK.fader({ key: control.key, label: `Studio Reverb ${control.label}`, min: control.min, max: control.max, step: control.step, def: control.value, value: params[control.key], scale: log ? 'log' : 'lin', fmt: control.fmt || (control.unit === 'Hz' ? 'hz' : ''), unit: control.unit, digits: decimalsOf(control.step), attrs: `data-scope="fx" data-fx-i="${effectIndex}"` })}</div>`;
    return MK.knob({ key: control.key, label: `${definition.name} ${control.label}`, short: control.short || control.label, min: control.min, max: control.max, step: log ? 0 : control.step, def: control.value, value: params[control.key],
      scale: log ? 'log' : 'lin', fmt: control.fmt || (control.unit === 'Hz' ? 'hz' : ''), unit: control.unit === 'value' ? '' : control.unit, digits: decimalsOf(control.step), size: 'sm', attrs: `data-scope="fx" data-fx-i="${effectIndex}"` });
  }
  function eqFaceHtml(effect, params, index, rack = false) {
    const definition = window.AudioEffects.registry.eq;
    const knob = (key, short) => {
      const c = definition.controls.find(item => item.key === key);
      if (!rack) return insertKnob(index, definition, { ...c, short }, params);
      return MK.knob({ key, label: c.label, short, min: c.min, max: c.max, step: c.step, def: c.value, value: params[key], scale: c.unit === 'Hz' ? 'log' : 'lin', fmt: c.unit === 'Hz' ? 'hz' : '', unit: c.unit, digits: decimalsOf(c.step), size: 'sm', attrs: `data-fx-param="${key}"` });
    };
    const bands = [['LOW MID', 'green', 'lowMidGain', 'lowMidFrequency', 'lowMidQ'], ['MID', 'blue', 'gain', 'frequency', 'Q'], ['HIGH MID', 'green', 'highMidGain', 'highMidFrequency', 'highMidQ'], ['LF SHELF', 'yellow', 'lowGain', 'lowFrequency'], ['HF SHELF', 'yellow', 'highGain', 'highFrequency']];
    return `<div class="mc-parametric-face"><div class="mc-parametric-title"><span>MUSIC LAB · TONE WORKSHOP</span><strong>PARAMETRIC EQUALIZER</strong><span>FIVE-BAND EQ</span></div><div class="mc-parametric-bands">${bands.map(([name, color, gain, frequency, q]) => `<section class="mc-parametric-band" data-cap="${color}" aria-label="${name}"><h4>${name}</h4><span class="mc-parametric-scale" aria-hidden="true">−18 · 0 · +18</span>${knob(gain, 'Level')}${knob(frequency, 'Corner freq')}${q ? knob(q, 'Q / bandwidth') : '<span class="mc-parametric-shelf">SHELVING<br>────╱────</span>'}</section>`).join('')}</div><div class="mc-knobs">${knob("proportional", "Proportional Q")}${knob("trim", "Output trim")}</div><p class="mc-hint">Original educational design. Generic layout; digital biquads, not a hardware emulation. Proportional Q narrows the bells as boost or cut increases; Q sets the base width. Trim restores headroom.</p><div class="mc-parametric-footer"><span>5 BANDS · SERIAL FILTERS</span><span>BOOST / CUT · dB &nbsp; FREQUENCY · Hz</span></div></div>`;
  }
  // A dedicated chorus faceplate; all four controls retain the existing audio routing.
  function chorusFaceHtml(effect, params, index, rack = false) {
    const definition = window.AudioEffects.registry.chorus;
    const control = (key, short) => {
      const c = definition.controls.find(item => item.key === key);
      if (rack) return `<label class="daw-field"><span>${short}</span><input type="number" data-fx-param="${key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${params[key]}" aria-label="Chorus ${short}"><small>${c.unit || '0–1'}</small></label>`;
      return insertKnob(index, definition, { ...c, short }, params);
    };
    const mix = rack
      ? `<label class="daw-field"><span>Rack mix</span><input type="number" data-fx-wet min="0" max="100" step="1" value="${Math.round((effect.wet ?? 1) * 100)}" aria-label="Chorus rack mix percent"><small>%</small></label>`
      : MK.knob({ key: 'wet', label: 'Chorus rack mix', short: 'Rack mix', min: 0, max: 1, step: .01, def: 1, value: effect.wet ?? 1, fmt: 'pct', size: 'sm', attrs: `data-scope="fxwet" data-fx-i="${index}"` });
    const bank = (title, subtitle, contents) => `<div class="mc-chorus-bank"><h4><i aria-hidden="true"></i>${title}</h4><div class="mc-knobs">${contents}</div><span class="mc-chorus-legend">${subtitle}</span></div>`;
    return `<div class="mc-chorus-face">
      <div class="mc-chorus-brand"><span>MUSIC LAB <small>MOTION WORKSHOP</small></span><strong>CHORUS <small>STEREO MODULATION</small></strong></div>
      <div class="mc-chorus-banks">${bank('CHORUS', 'MODULATION DEPTH', control('depth', 'Intensity'))}${bank('MOTION', 'SWEEP SPEED', control('rate', 'Rate') + control('tone', 'Wet tone'))}${bank('BALANCE', 'DRY ↔ CHORUS', control('wet', 'Chorus level'))}${bank('OUTPUT', 'INSERT BLEND', mix)}</div>
      <div class="mc-chorus-patch" aria-hidden="true"><span><i></i> INPUT</span><b>DIRECT + MODULATED SIGNAL</b><span>OUTPUT <i></i></span></div>
      <p class="mc-chorus-note">Original educational design. Opposite-phase left/right delay modulation creates stereo motion; wet-path high-pass and low-pass filters shape the shimmer. No BBD circuit, compander or hardware emulation.</p>
    </div>`;
  }
  // Compact effect picker + reorder helpers, shared by the channel console and the FX rack.
  const FX_GROUPS = [
    ['Dynamics', ['compressor', 'browser-opto-2a', 'punch-compressor', 'limiter']],
    ['Tone & Preamp', ['browser-pultec-eq', 'eq', 'browser-neve-pre', 'distortion', 'browser-tape-color']],
    ['Space & Motion', ['delay', 'reverb', 'studio-reverb', 'chorus', 'browser-pulse-tremolo']],
  ];
  let lastFxPick = '';
  function fxPickerHtml(track, btnClass, addAttr) {
    const registry = window.AudioEffects.registry, count = (track.effects || []).length, full = count >= 8, seen = new Set();
    const groups = FX_GROUPS.map(([label, types]) => { const ok = types.filter(t => registry[t]); ok.forEach(t => seen.add(t)); return [label, ok]; });
    const rest = Object.keys(registry).filter(t => !seen.has(t));
    if (rest.length) groups.push(['More', rest]);
    return `<div class="mc-fxpick" data-fx-picker>
      <select data-fx-pick aria-label="Effect to add to ${esc(track.name)}" ${full ? 'disabled' : ''}>${groups.filter(g => g[1].length).map(([label, types]) => `<optgroup label="${label}">${types.map(t => `<option value="${t}" ${t === lastFxPick ? 'selected' : ''}>${esc(registry[t].name)}</option>`).join('')}</optgroup>`).join('')}</select>
      <button type="button" class="${btnClass}" ${addAttr} ${full ? 'disabled' : ''}>＋ Add</button>
      <span class="mc-fxcount" aria-label="${count} of 8 insert slots used">${count}/8</span></div>`;
  }
  function moveEffect(track, from, to) {
    const list = track.effects || [];
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return false;
    list.splice(to, 0, list.splice(from, 1)[0]);
    return true;
  }
  const gripHtml = name => `<span class="mc-grip" data-fx-grip role="img" aria-label="Drag ${esc(name)} to reorder" title="Drag to reorder">⠿</span>`;
  // Pointer-driven drag handle: works with mouse, pen and touch. The ▲▼ buttons stay for keyboards.
  function enableFxSorting(host, itemSel, getTrack, indexOf) {
    host.addEventListener('pointerdown', e => {
      const grip = e.target.closest('[data-fx-grip]'); if (!grip || e.button > 0) return;
      const item = grip.closest(itemSel), list = item?.parentElement, track = getTrack();
      if (!item || !list || !track) return;
      e.preventDefault();
      const items = [...list.children].filter(n => n.matches(itemSel)), others = items.filter(n => n !== item), from = items.indexOf(item), startY = e.clientY;
      let to = from;
      item.classList.add('is-dragging'); list.classList.add('is-sorting');
      try { grip.setPointerCapture(e.pointerId); } catch {}
      const mark = () => { items.forEach(n => n.classList.remove('drop-before', 'drop-after')); if (to < others.length) others[to].classList.add('drop-before'); else others.at(-1)?.classList.add('drop-after'); };
      const move = ev => {
        item.style.transform = `translateY(${ev.clientY - startY}px)`;
        to = others.filter(n => { const r = n.getBoundingClientRect(); return ev.clientY > r.top + r.height / 2; }).length;
        mark();
      };
      const done = ev => {
        grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', done); grip.removeEventListener('pointercancel', done);
        items.forEach(n => n.classList.remove('drop-before', 'drop-after', 'is-dragging')); item.style.transform = ''; list.classList.remove('is-sorting');
        if (ev.type === 'pointerup' && moveEffect(track, indexOf(item), to)) commit();
      };
      grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', done); grip.addEventListener('pointercancel', done);
    });
  }
  function insertsHtml(track) {
    const registry = window.AudioEffects.registry, total = (track.effects || []).length;
    const list = (track.effects || []).map((e, i) => {
      const d = registry[e.type];
      if (!d) return `<li class="mc-insert is-missing" data-insert="${i}"><div class="mc-insert-head"><strong>Missing plugin: ${esc(e.type)}</strong><span class="mc-chip">safely bypassed</span></div></li>`;
      const params = window.AudioEffects.parameters(e.type, e.params);
      return `<li class="mc-insert${e.bypass ? ' is-bypassed' : ''}" data-insert="${i}" data-effect-type="${esc(e.type)}">
        <div class="mc-insert-head">${gripHtml(d.name)}<span class="mc-slot-no" aria-hidden="true">${i + 1}</span><strong>${esc(d.name)}</strong>
          <span class="mc-mv"><button type="button" class="mc-mvbtn" data-ch-fx-move="-1" aria-label="Move ${esc(d.name)} earlier" title="Earlier in the chain" ${i === 0 ? 'disabled' : ''}>▲</button><button type="button" class="mc-mvbtn" data-ch-fx-move="1" aria-label="Move ${esc(d.name)} later" title="Later in the chain" ${i === total - 1 ? 'disabled' : ''}>▼</button><button type="button" class="mc-mvbtn mc-mvbtn-x" data-ch-fx-remove aria-label="Remove ${esc(d.name)}" title="Remove">✕</button></span>
          ${MK.sw({ attrs: `data-ch-fx-bypass="${i}"`, on: !e.bypass, tone: 'green', text: 'IN', label: `${d.name} in circuit`, title: 'In circuit (lit) or bypassed (dark), like the bypass switch on a hardware unit' })}</div>
        ${insertPanelHtml(e, params, i)}
        ${window.MusicHardwareVst?.faceplate(e, params, i, false, { insertKnob, MK, decimalsOf }) || (e.type === 'eq' ? eqFaceHtml(e, params, i) : e.type === 'chorus' ? chorusFaceHtml(e, params, i) : `<div class="mc-knobs">${d.controls.map(c => insertKnob(i, d, c, params)).join('')}${MK.knob({ key: 'wet', label: `${d.name} wet mix`, short: 'Mix', min: 0, max: 1, step: .01, def: 1, value: e.wet ?? 1, fmt: 'pct', size: 'sm', attrs: `data-scope="fxwet" data-fx-i="${i}"` })}</div>`)}</li>`;
    }).join('');
    return `${fxPickerHtml(track, 'mk-btn mk-btn-primary', 'data-ch-fx-add-picked')}
      ${list ? `<ol class="mc-inserts">${list}</ol>` : '<p class="mc-empty"><strong>Straight wire.</strong> Add a compressor to even out loud and soft notes, or add delay for an echo.</p>'}
      <p class="mc-hint">Signal flows from top to bottom. Drag <b>⠿</b> or use the arrow buttons to reorder effects. Desktop plugins open in the <button type="button" class="mc-link" data-ch-open-fx>FX rack</button>. Knobs apply when you let go.</p>`;
  }
  function flowHtml(track, strip) {
    const registry = window.AudioEffects.registry, live = (track.effects || []).filter(e => !e.bypass && registry[e.type]).length;
    const eqOn = strip.eqOn && (strip.lo || strip.mid || strip.upper || strip.hi || strip.lowpass);
    const sourceName = track.kind === 'audio' ? 'Mic / file' : 'Instrument', sourceNote = track.kind === 'audio' ? 'analog in' : (hasInstrumentExperience(track) ? INSTRUMENTS[track.instrument] : 'pick a sound');
    const stages = [
      { name: sourceName, note: sourceNote, on: track.kind === 'audio' || hasInstrumentExperience(track) },
      { name: 'Preamp', note: `trim ${MK.fmtDb(Math.pow(10, strip.trim / 20))} dB${strip.phase ? ' · ø' : ''}${strip.hpf ? ' · low-cut' : ''}`, on: true, jump: 'input' },
      { name: 'EQ', note: eqOn ? 'shaping tone' : strip.eqOn ? 'flat' : 'out', on: !!eqOn, jump: 'eq' },
      { name: 'Inserts', note: live ? `${live} in circuit` : 'none', on: live > 0, jump: 'inserts' },
      { name: 'Fader · Pan', note: track.mute ? 'muted' : `${MK.fmtDb(track.volume)} dB · ${MK.panText(track.pan)}`, on: audible(track), jump: 'output' },
      { name: 'Master', note: 'to speakers', on: true },
    ];
    return `<ol class="mc-flow" aria-label="Signal path, in the order sound travels">${stages.map(st => {
      const inner = `<span class="mc-flow-lamp" aria-hidden="true"></span><strong>${esc(st.name)}</strong><small>${esc(st.note)}</small><span class="sr-only">${st.on ? ', active' : ', inactive'}</span>`;
      return `<li class="${st.on ? 'is-on' : ''}">${st.jump ? `<button type="button" data-flow-jump="${st.jump}">${inner}</button>` : `<div>${inner}</div>`}</li>`;
    }).join('')}</ol>`;
  }
  function channelConsoleHtml(track, sub, clipCount) {
    const strip = ProjectModel.normalizeStrip(track.strip), L = ProjectModel.STRIP_LIMITS, uid2 = track.id;
    const sec = (id, num, title, caption, body, extra = '') => `<section class="mc-sec mc-s-${id}" data-mc-section="${id}" aria-labelledby="mc-${id}-${uid2}">
      <header><span class="mc-num" aria-hidden="true">${num}</span><h4 id="mc-${id}-${uid2}" tabindex="-1">${title}</h4>${FLOW_LESSONS[id] ? `<a class="mc-learn" href="${siteURL(FLOW_LESSONS[id])}" aria-label="Lesson: ${esc(title)}">Learn ↗</a>` : ''}</header>
      <p class="mc-cap">${caption}</p>${body}${extra}</section>`;
    const noSound = track.kind === 'instrument' && !hasInstrumentExperience(track);
    const strips = [
      sec('input', 1, 'Input · Preamp', 'Sets how hot the signal enters the strip, like the gain pot on a mic preamp. Watch the lamps: PEAK should only blink on your loudest notes.',
        `<div class="mc-leds" role="group" aria-label="Input level lamps"><span class="mc-led" data-led="sig"><i></i>SIG</span><span class="mc-led mc-led-red" data-led="peak"><i></i>PEAK</span></div>
         <div class="mc-knobs">${MK.knob({ key: 'trim', label: 'Input trim', short: 'Trim', min: L.trim[0], max: L.trim[1], step: .5, def: 0, value: strip.trim, fmt: 'db', bipolar: true, size: 'lg', attrs: 'data-scope="strip"' })}</div>
         <div class="mc-switches">${MK.sw({ attrs: 'data-ch-switch="phase"', on: strip.phase, tone: 'amber', text: 'ø <small>Polarity</small>', label: 'Polarity flip', title: 'Flip the waveform upside down. Fixes two mics cancelling each other.' })}${MK.sw({ attrs: 'data-ch-switch="hpf"', on: strip.hpf, tone: 'amber', text: 'Low-cut <small>80 Hz</small>', label: 'Low-cut filter 80 hertz', title: 'High-pass filter: removes rumble and thumps below 80 Hz' })}</div>`),
      sec('eq', 2, 'Equalizer · spectrum', 'Shape this channel, then switch EQ out to compare. The spectrum shows the signal before the inserts and fader.', eqPanelHtml(strip)),
      sec('inserts', 3, 'Inserts', 'Effects process the signal in order. Turn off an effect’s IN switch to bypass it.', insertsHtml(track)),
      sec('output', 4, 'Output · Fader', 'The fader sets the level sent to the master bus. Pan places the sound between the left and right speakers. Mute silences the channel. Solo lets you hear it in isolation.',
        `<div class="mc-out-grid">
          <div class="mc-knobs">${MK.knob({ key: 'pan', label: 'Pan', short: 'Pan', min: -1, max: 1, step: .05, def: 0, value: track.pan, fmt: 'pan', bipolar: true, attrs: 'data-scope="mix"' })}</div>
          <div class="mc-switches mc-switches-col">${MK.sw({ attrs: 'data-ch-switch="mute"', on: track.mute, tone: 'amber', text: 'Mute', label: `Mute ${track.name}` })}${MK.sw({ attrs: 'data-ch-switch="solo"', on: track.solo, tone: 'yellow', text: 'Solo', label: `Solo ${track.name}` })}${MK.sw({ attrs: 'data-channel-arm', on: track.armed, tone: 'red', text: 'Rec <small>Arm</small>', label: track.armed ? 'Disarm recording' : 'Arm recording', title: noSound ? 'Choose a sound first' : 'Arm this channel, then press ⏺ to record' })}</div>
          ${MK.fader({ key: 'volume', label: 'Channel fader', min: 0, max: 1.2, def: 1, value: track.volume, scale: 'fader', fmt: 'gain', meter: track.id, attrs: 'data-scope="mix"' })}</div>`)
    ].join('');
    return `<div class="mc" data-hardware="${strip.eqStyle}" style="--tc:${track.color}">
      <div class="mc-head"><i class="mc-swatch" aria-hidden="true"></i>
        <div class="mc-id"><input class="mc-name" data-channel-name value="${esc(track.name)}" maxlength="40" aria-label="Channel name"><span class="mc-sub">${sub} · ${clipCount} clip${clipCount === 1 ? '' : 's'}</span></div>
        <label class="mc-pick"><span>Channel</span><select data-channel aria-label="Channel rack">${project.tracks.map(t => `<option value="${t.id}" ${t === track ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
        ${hasInstrumentExperience(track) ? '<button type="button" class="mk-btn" data-channel-open="play">🎹 Play</button>' : ''}</div>
      ${noSound ? '<p class="mc-callout"><span>No sound on this channel yet.</span><button type="button" class="mk-btn mk-btn-primary" data-open-catalog>Choose a sound ↓</button></p>' : ''}
      ${flowHtml(track, strip)}
      <div class="mc-strip">${strips}</div>
      <p class="mc-hint mc-keys"><b>Knobs &amp; faders:</b> drag up/down (hold Shift for fine) · arrow keys · PageUp/PageDown · double-click or Enter resets · Home/End for the ends.</p>
    </div>`;
  }
  // Knob/fader events: audio and model update live; history, save and re-render settle after you let go.
  let settleTimer = 0, settleKey = null;
  function updateLiveInsert(track, index) {
    const insert = track.effects?.[index];
    const instance = audio.mix?.strips.get(track.id)?.effects.find(effect => effect.insertIndex === index);
    if (!insert || !instance) return;
    instance.update?.(window.AudioEffects.parameters(insert.type, insert.params));
    instance.setWet?.(insert.wet ?? 1);
  }
  function setConsoleValue(t, el, value) {
    const key = el.dataset.key, scope = el.dataset.scope;
    if (scope === 'strip') {
      t.strip = ProjectModel.normalizeStrip(t.strip); t.strip[key] = value;
      if (key !== 'trim') {
        t.strip.eqPreset = 'custom';
        const preset = $('tools').querySelector('[data-eq-preset]');
        if (preset) preset.value = 'custom';
        const description = $('tools').querySelector('.mc-eq-description');
        if (description) description.textContent = 'Your own tone settings. Choose a sound preset for a new starting point, or keep shaping each band.';
      }
      applyMix();
    }
    else if (scope === 'mix') { t[key] = value; applyMix(); }
    else if (scope === 'fx') { const i = Number(el.dataset.fxI), e = (t.effects || [])[i]; if (e) { e.params = { ...e.params, [key]: value }; updateLiveInsert(t, i); } }
    else if (scope === 'fxwet') { const i = Number(el.dataset.fxI), e = (t.effects || [])[i]; if (e) { e.wet = value; updateLiveInsert(t, i); } }
  }
  function settleConsole() {
    clearTimeout(settleTimer); settleTimer = 0;
    const host = $('tools'), keep = settleKey && host.contains(document.activeElement);
    commit();
    if (keep) host.querySelector(`[data-ctl][data-key="${settleKey.key}"][data-scope="${settleKey.scope}"]${settleKey.fx != null ? `[data-fx-i="${settleKey.fx}"]` : ''}`)?.focus({ preventScroll: true });
  }
  MK.mount($('tools'), {
    onInput(key, value, el) { const t = channelTarget(); if (t) setConsoleValue(t, el, value); },
    onCommit(key, value, el) {
      const t = channelTarget(); if (!t) return;
      setConsoleValue(t, el, value);
      settleKey = { key, scope: el.dataset.scope, fx: el.dataset.fxI ?? null };
      clearTimeout(settleTimer); settleTimer = setTimeout(settleConsole, 250);
    },
  });
  function renderChannel() {
    disposeExperiences();
    const host = $('tools'), track = channelTarget();
    if (!track) { host.innerHTML = '<p>Add a channel with ＋ Track to begin.</p>'; return; }
    ui.selTrack = track.id;
    const clip = channelClip(track);
    const arrange = selected()?.track === track ? selected().clip : track.clips[0];
    const accepted = Object.keys(CHANNEL_TOOLS).filter(id => CHANNEL_TOOLS[id].accepts(track));
    const sounds = accepted.filter(id => CHANNEL_TOOLS[id].role === 'instrument'), learning = accepted.filter(id => CHANNEL_TOOLS[id].role !== 'instrument');
    const clipCount = track.clips.length;
    const sub = track.kind === 'audio' ? '🎙 Audio channel' : hasInstrumentExperience(track) ? `Instrument · ${INSTRUMENTS[track.instrument]}` : 'Instrument · no sound yet';
    host.innerHTML = `<h3 class="daw-rack-title">${esc(track.name)} · channel rack</h3>
      ${channelConsoleHtml(track, sub, clipCount)}
      <details class="daw-channel-options"><summary>Mix · effects · presets · delete</summary><div class="daw-opt-grid"><button type="button" class="daw-btn" data-channel-open="mix">Open the mixer</button><button type="button" class="daw-btn" data-channel-open="fx">Open the FX rack</button><button type="button" class="daw-btn" data-channel-preset="save">Save preset</button><button type="button" class="daw-btn" data-channel-preset="load">Load preset</button><button type="button" class="daw-btn daw-danger" data-channel-delete>🗑 Delete channel</button></div>
      <p class="daw-note">${track.kind==='audio'?'Microphone / imported audio → trim → EQ → inserts → fader / pan → master.':'Instrument → trim → EQ → inserts → fader / pan → master.'} Strip settings, tools and effects travel in saved .mlab.zip projects.</p>
      </details>
      ${(track.tools||[]).filter(id => Object.hasOwn(CHANNEL_TOOLS,id) && CHANNEL_TOOLS[id].accepts(track)).map(id => `<section class="daw-module" data-installed-tool="${id}"><div class="daw-group"><h4>${CHANNEL_TOOLS[id].name}</h4><a href="${siteURL(CHANNEL_TOOLS[id].lesson)}">Lesson counterpart</a><button type="button" class="daw-btn" data-tool-remove="${id}">Remove experience</button></div>
      ${window.MusicChannelExperiences.registry[id]?`<div data-experience="${id}"></div>`:`<label class="daw-field">Note clip<select data-channel-clip aria-label="Channel note clip"><option value="">Choose / create clip</option>${track.clips.filter(c => c.type==='midi').map(c => `<option value="${c.id}" ${c===clip?'selected':''}>${esc(c.name)} · beat ${c.start+1}</option>`).join('')}</select></label>
      ${id==='rhythm'?rhythmHtml(clip):`${clip?notationSvg(clip):''}<button type="button" class="daw-btn" data-note-add>Add note</button>${noteListHtml(clip)}`}`}</section>`).join('')}
      <details class="daw-module daw-arrange"><summary>Arrange clips precisely</summary><label class="daw-field">Clip<select data-arrange-clip aria-label="Clip to arrange"><option value="">Select a clip</option>${track.clips.map(c=>`<option value="${c.id}" ${c===arrange?'selected':''}>${esc(c.name)} · beat ${c.start+1}</option>`).join('')}</select></label>
      ${arrange?`<label class="daw-field">Start (beat)<input type="number" data-arrange-start data-arrange-id="${arrange.id}" value="${arrange.start+1}" min="1" step="0.25" aria-label="Clip start beat"></label><button type="button" class="daw-btn" data-arrange-edit="${arrange.id}">Edit selected clip</button>`:'<p class="daw-note">Record a take, import a file, or add a note clip to arrange it here.</p>'}</details>
      ${accepted.length ? `<details class="daw-experience-catalog" ${hasInstrumentExperience(track)?'':'open'}><summary>${hasInstrumentExperience(track) ? 'Change sound · add learning tools' : 'Choose a sound · add learning tools'}</summary>
        ${sounds.length ? `<h4 class="daw-tile-title">Sound <span>one per channel; switching keeps your clips</span></h4><div class="daw-tool-catalog">${sounds.map(id => toolTile(id, track)).join('')}</div>` : ''}
        ${learning.length ? `<h4 class="daw-tile-title">Learning tools <span>${track.instrument === 'drums' ? 'sequencing lives on drum channels' : 'notation and theory live on melodic channels'}</span></h4><div class="daw-tool-catalog">${learning.map(id => toolTile(id, track)).join('')}</div>` : ''}</details>`
        : '<div class="daw-audio-note">Audio channels play and record sound as-is. Process them in <strong>FX</strong>, balance them in <strong>Mix</strong>, or add an Instrument channel for keys, drums and more.</div>'}
      <details class="daw-lesson-browser"><summary>Music + audio engineering lesson library</summary><p class="daw-note">Learn a technique, then apply it to this channel. Historical and listening lessons are references; sound processors appear in FX.</p><div class="daw-lesson-links">${lessonCatalog.map(l => `<a href="${esc(siteURL(l.url))}">${esc(l.title)}</a>`).join('')}</div></details>`;
    window.MusicDawControls.init(host);
    host.querySelectorAll('[data-experience]').forEach(element => {
      const id=element.dataset.experience;
      const module=window.MusicChannelExperiences.mount(element,track,id,{
        instruments:Object.entries(INSTRUMENTS),
        connectMidi(){ return connectMidiKeyboard(track); },
        begin(){ if(transport.recording && transport.take?.track!==track.id){status('Finish the take before playing another channel.');return false;} armForPlay(track);return track.armed; },
        noteOn, noteOff, canConfigure(){return !transport.recording&&!finishingTake;},
        sound(value){ if(transport.recording||finishingTake)return;silenceLive();track.instrument=value;syncInstrumentExperience(track);commit();restartIfPlaying(); },
        drum(name,options){if(transport.recording&&transport.take?.track!==track.id)return;armForPlay(track);if(track.armed)drumPad(name);},
        store:scheduleSave,
        changed(){ if(transport.recording||finishingTake)return;const active=document.activeElement;const key=active?.dataset.experienceParam;const label=active?.getAttribute('aria-label');commit();restartIfPlaying();const next=key?$('tools').querySelector(`[data-experience="${id}"] [data-experience-param="${key}"]`):label?[...$('tools').querySelectorAll(`[data-experience="${id}"] [aria-label]`)].find(node=>node.getAttribute('aria-label')===label):null;next?.focus({preventScroll:true}); }
      });
      mountedExperiences.push(module);
    });
    host.querySelectorAll('[data-experience] input, [data-experience] select, [data-experience-config]').forEach(node=>{node.disabled=transport.recording||finishingTake;});
  }
  function rhythmHtml(clip) {
    return `<p class="daw-note">One bar in the current meter, divided into sixteenths. Changes edit the selected clip directly; duplicate it in Edit to repeat.</p><div class="daw-step-scroll">${[[36,'Kick'],[38,'Snare'],[42,'Closed hat'],[46,'Open hat']].map(([pitch,name]) => `<div class="daw-step-row"><strong>${name}</strong>${Array.from({length: Math.round(barBeats()*4)}, (_,i) => { const on=clip?.notes.some(n => n.pitch===pitch&&Math.abs(n.start-i/4)<.01); return `<button type="button" class="daw-step" data-step="${i}" data-step-pitch="${pitch}" aria-label="${name}, beat ${i/4+1}" aria-pressed="${!!on}">${i+1}</button>`; }).join('')}</div>`).join('')}</div>`;
  }
  function noteListHtml(clip) {
    if (!clip?.notes.length) return '';
    return `<div class="daw-note-list">${clip.notes.map((n,i) => `<div class="daw-note-row" data-note-index="${i}"><strong>${noteLabel(n.pitch)}</strong>${[['pitch','MIDI pitch',21,108,1],['start','Onset (beat)',0,clip.length,.25],['duration','Length (beats)',.05,64,.25],['velocity','Velocity',.01,1,.05]].map(([k,label,min,max,step]) => `<label>${label}<input type="number" data-note-param="${k}" aria-label="Note ${i+1} ${label}" value="${n[k]}" min="${min}" max="${max}" step="${step}"></label>`).join('')}<button type="button" class="daw-btn" data-note-remove="${i}" aria-label="Remove note ${i+1}">Remove</button></div>`).join('')}</div>`;
  }
  $('tools').addEventListener('click', async e => {
    const b=e.target.closest('button'), t=channelTarget(); if (!b||b.disabled||!t) return;
    if (applyCompressorPreset(b, t, $('tools')) || applyReverbPreset(b, t, $('tools')) || window.MusicHardwareVst?.handleClick(b, t, $('tools'), commit)) return;
    if (b.hasAttribute('data-eq-freeze')) { eqDisplay.freeze = !eqDisplay.freeze; b.setAttribute('aria-pressed', String(eqDisplay.freeze)); b.textContent = eqDisplay.freeze ? 'Resume display' : 'Freeze display'; return; }
    if (b.dataset.flowJump) { const target=$('tools').querySelector(`[data-mc-section="${b.dataset.flowJump}"]`);target?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});target?.querySelector('h4')?.focus({preventScroll:true});return; }
    if (b.hasAttribute('data-ch-open-fx')) { effectsTrack=t.id; setTab('fx', true); return; }
    if (b.hasAttribute('data-open-catalog')) { const d=$('tools').querySelector('.daw-experience-catalog');if(d){d.open=true;d.scrollIntoView({block:'start'});d.querySelector('[data-tool-add]:not(:disabled)')?.focus({preventScroll:true});}return; }
    if (b.dataset.chSwitch) {
      const key=b.dataset.chSwitch;
      if (key==='mute'||key==='solo') t[key]=!t[key]; else { t.strip=ProjectModel.normalizeStrip(t.strip); t.strip[key]=!t.strip[key]; }
      if (key === 'lowpass') t.strip.eqPreset = 'custom';
      commit(); $('tools').querySelector(`[data-ch-switch="${key}"]`)?.focus({preventScroll:true}); return;
    }
    if (b.dataset.chFxBypass!==undefined) { const i=Number(b.dataset.chFxBypass), e=(t.effects||[])[i]; if(e){e.bypass=!e.bypass;commit();$('tools').querySelector(`[data-ch-fx-bypass="${i}"]`)?.focus({preventScroll:true});} return; }
    if (b.dataset.chFxMove) {
      const li = b.closest('[data-insert]'), i = Number(li?.dataset.insert), dir = Number(b.dataset.chFxMove);
      if (moveEffect(t, i, i + dir)) { commit(); const nl = $('tools').querySelector(`[data-insert="${i + dir}"]`); (nl?.querySelector(`[data-ch-fx-move="${dir}"]:not(:disabled)`) || nl?.querySelector('[data-ch-fx-move]:not(:disabled)'))?.focus({ preventScroll: true }); }
      return;
    }
    if (b.hasAttribute('data-ch-fx-remove')) { const i = Number(b.closest('[data-insert]')?.dataset.insert); if (t.effects?.[i]) { t.effects.splice(i, 1); commit(); $('tools').querySelector('[data-fx-pick]')?.focus({ preventScroll: true }); } return; }
    if (b.hasAttribute('data-ch-fx-add-picked')) {
      const type = b.closest('[data-fx-picker]').querySelector('select').value; lastFxPick = type; t.effects ||= [];
      if (t.effects.length < 8 && window.AudioEffects.registry[type]) { t.effects.push({ type, params: window.AudioEffects.parameters(type), bypass: false, wet: 1 }); commit(); $('tools').querySelector('[data-fx-pick]')?.focus({ preventScroll: true }); }
      return;
    }
    if (b.dataset.chFxAdd) { t.effects ||= []; if(t.effects.length<8){t.effects.push({type:b.dataset.chFxAdd,params:window.AudioEffects.parameters(b.dataset.chFxAdd),bypass:false,wet:1});commit();$('tools').querySelector(`[data-ch-fx-add="${b.dataset.chFxAdd}"]`)?.focus({preventScroll:true});} return; }
    if (b.dataset.arrangeEdit) { select(t.id,b.dataset.arrangeEdit); renderEditor();setTab('edit');return; }
    if (b.hasAttribute('data-channel-arm')) { await setArmed(t,!t.armed); return; }
    if (b.hasAttribute('data-channel-delete')) { deleteTrack(t.id); return; }
    if (b.dataset.channelOpen) { if(b.dataset.channelOpen==='play')armForPlay(t);ui.playTrack=t.id; effectsTrack=t.id; setTab(b.dataset.channelOpen, true); return; }
    if (transport.recording || finishingTake) { status('Finish the take before editing channel tools.'); return; }
    if (b.dataset.channelPreset === 'save') {
      saveBlob(new Blob([JSON.stringify({format:'MusicLabChannel',version:1,kind:t.kind,strip:t.strip,instrument:t.instrument,tools:t.tools||[],effects:t.effects||[],experienceState:t.experienceState||{},drumState:t.drumState||null},null,2)],{type:'application/json'}), `${fileSafe(t.name)}.mlchannel.json`);
      status('Saved channel sound, tools and inserts. Load this preset on a compatible channel in another song.'); return;
    }
    if (b.dataset.channelPreset === 'load') { presetTrack=t.id; presetInput.value='';presetInput.click();return; }
    t.tools ||= [];
    if (b.dataset.toolAdd) {
      const definition=CHANNEL_TOOLS[b.dataset.toolAdd];
      if(definition.role==='instrument') { silenceLive();t.tools=t.tools.filter(id=>CHANNEL_TOOLS[id]?.role!=='instrument');t.instrument=definition.instrument; }
      t.tools.push(b.dataset.toolAdd);
    }
    else if (b.dataset.toolRemove) { if(CHANNEL_TOOLS[b.dataset.toolRemove]?.role==='instrument'){silenceLive();t.armed=false;}t.tools=t.tools.filter(id => id!==b.dataset.toolRemove); }
    else if (b.hasAttribute('data-note-add')) { const c=ensureChannelClip(t); c.notes.push({pitch:60,start:0,duration:1,velocity:.8}); }
    else if (b.hasAttribute('data-note-remove')) { channelClip(t)?.notes.splice(Number(b.dataset.noteRemove),1); ui.selNotes.clear(); }
    else if (b.hasAttribute('data-step')) {
      const c=ensureChannelClip(t), pitch=Number(b.dataset.stepPitch), start=Number(b.dataset.step)/4;
      const i=c.notes.findIndex(n => n.pitch===pitch&&Math.abs(n.start-start)<.01);
      if(i>=0){c.notes.splice(i,1);ui.selNotes.clear();}else c.notes.push({pitch,start,duration:.25,velocity:.8});
    } else return;
    const selector=b.hasAttribute('data-step')?`[data-step="${b.dataset.step}"][data-step-pitch="${b.dataset.stepPitch}"]`:b.dataset.toolAdd?`[data-tool-remove="${b.dataset.toolAdd}"]`:'[data-channel]';
    commit(); restartIfPlaying(); $('tools').querySelector(selector)?.focus({preventScroll:!b.dataset.toolAdd});
  });
  $('tools').addEventListener('change', e => {
    const el=e.target,t=channelTarget(); if(!t)return;
    if (el.dataset.eqDisplay) { const key = el.dataset.eqDisplay; eqDisplay[key] = key === 'peaks' ? el.checked : key === 'smoothing' ? Number(el.value) : el.value; return; }
    if (el.hasAttribute('data-eq-preset')) {
      if (!ChannelEQ.presets[el.value]) return;
      t.strip = ProjectModel.normalizeStrip(ChannelEQ.preset(ProjectModel.normalizeStrip(t.strip), el.value));
      commit(); $('tools').querySelector('[data-eq-preset]')?.focus({preventScroll:true});
      status(`Applied ${ChannelEQ.presets[el.value].name} to “${t.name}”. Adjust the knobs or switch EQ out to compare.`); return;
    }
    if (el.hasAttribute('data-eq-style')) { t.strip = { ...ProjectModel.normalizeStrip(t.strip), eqStyle: el.value }; commit(); $('tools').querySelector('[data-eq-style]')?.focus({preventScroll:true}); return; }
    if(el.hasAttribute('data-channel-name')) { t.name=el.value.trim().slice(0,40)||t.name; commit(); return; }
    if(el.hasAttribute('data-channel')) { ui.selTrack=el.value; ui.selClip=null; renderDock(); $('tools').querySelector('[data-channel]').focus(); return; }
    if(el.hasAttribute('data-arrange-clip')) { select(t.id,el.value||null);renderChannel();$('tools').querySelector('[data-arrange-clip]').focus();return; }
    if(el.hasAttribute('data-channel-clip')) { select(t.id,el.value||null); renderChannel(); return; }
    if(transport.recording||finishingTake){renderChannel();status('Finish the take before editing.');return;}
    if(el.hasAttribute('data-arrange-start')) { const c=findClip(el.dataset.arrangeId)?.clip;if(c){c.start=Math.max(0,(Number(el.value)||1)-1);commit();restartIfPlaying();$('tools').querySelector('[data-arrange-start]')?.focus();}return; }
    if(el.hasAttribute('data-channel-sound')) { silenceLive();t.instrument=el.value; syncInstrumentExperience(t); }
    else if(el.dataset.noteParam) {
      const i=Number(el.closest('[data-note-index]').dataset.noteIndex),c=channelClip(t),n=c?.notes[i];if(!n)return;
      n[el.dataset.noteParam]=clamp(Number(el.value)||Number(el.min),Number(el.min),Number(el.max));
      c.length=Math.max(c.length,n.start+n.duration);
      const key=el.dataset.noteParam;commit();restartIfPlaying();$('tools').querySelector(`[data-note-index="${i}"] [data-note-param="${key}"]`)?.focus();return;
    }else return;
    commit();restartIfPlaying();
  });
  let presetTrack = null;
  const presetInput = document.createElement('input');
  presetInput.type='file';presetInput.accept='.json';presetInput.hidden=true;presetInput.setAttribute('aria-label','Load Music Lab channel preset');root.append(presetInput);
  presetInput.addEventListener('change', async () => {
    const t=findTrack(presetTrack),file=presetInput.files[0];if(!t||!file)return;
    try {
      const data=JSON.parse(await file.text());
      if(transport.recording||finishingTake)throw new Error('Finish the take first.');
      if(data.format!=='MusicLabChannel'||data.version!==1||data.kind!==t.kind)throw new Error('Choose a preset matching this channel type.');
      if(t.kind==='instrument'&&!INSTRUMENTS[data.instrument])throw new Error('Unknown instrument.');
      if(!Array.isArray(data.effects)||data.effects.length>8||data.effects.some(e=>!window.AudioEffects.registry[e.type]))throw new Error('Unsupported effects.');
      silenceLive();
      t.instrument=t.kind==='instrument'?data.instrument:null;
      if (data.strip) t.strip = ProjectModel.normalizeStrip(data.strip);
      t.effects=data.effects.map(e=>({type:e.type,params:window.AudioEffects.parameters(e.type,e.params||{}),bypass:!!e.bypass,wet:clamp(e.wet??1,0,1)}));
      t.experienceState=data.experienceState&&typeof data.experienceState==='object'?data.experienceState:{};
      t.drumState=data.drumState&&typeof data.drumState==='object'?data.drumState:null;
      t.tools=Array.isArray(data.tools)?[...new Set(data.tools)].filter(id=>Object.hasOwn(CHANNEL_TOOLS,id)&&CHANNEL_TOOLS[id].accepts(t)):[];
      let instrumentFound=false;t.tools=t.tools.filter(id=>{if(CHANNEL_TOOLS[id].role!=='instrument')return true;if(instrumentFound)return false;instrumentFound=true;return true;});syncInstrumentExperience(t);
      commit();restartIfPlaying();status(`Loaded preset on “${t.name}”.`);
    }catch(err){status(`Could not load preset: ${err.message}`);}
  });
  root.querySelector('.daw-region').addEventListener('change', e => {
    const el=e.target, value=Number(el.value)-1;
    if(!Number.isFinite(value)||value<0)return;
    if(el.hasAttribute('data-position')) { if(transport.recording)status('Stop recording before seeking.');else setPlayhead(value);return; }
    const key=el.dataset.loopBound;if(!key)return;
    if((key==='end'&&value<=project.loop.start)||(key==='start'&&value>=project.loop.end)){status('Loop end must be later than loop start.');el.value=project.loop[key]+1;return;}
    project.loop[key]=value;commit();restartIfPlaying();
  });

  let effectsTrack = null;
  const vstBridge = window.MusicVstBridge?.createClient();
  const vstState = { connected: false, busy: false, open: false, message: 'Companion not connected', plugins: [], readiness: null };
  function vstPanel(track) {
    const linked = (track.pluginChain || []).filter(plugin => plugin.format === 'native');
    const savedIds = new Set(linked.map(plugin => plugin.pluginId));
    const rows = vstState.plugins.map(plugin => `<li><span><strong>${esc(plugin.name)}</strong> <span class="daw-plugin-badge">${esc(plugin.format)} · ${esc(plugin.source)}</span></span><span class="daw-group"><button type="button" class="daw-btn" data-vst-launch="${esc(plugin.id)}">Open in Carla</button><button type="button" class="daw-btn" data-vst-link="${esc(plugin.id)}" ${savedIds.has(plugin.id) ? 'disabled' : ''}>${savedIds.has(plugin.id) ? 'Shortcut saved' : 'Save shortcut'}</button></span></li>`).join('');
    const assignments = linked.map((plugin, index) => {
      const available = vstState.plugins.some(item => item.id === plugin.pluginId), condition = !vstState.connected ? 'Not checked' : available ? 'Available' : 'Missing';
      return `<li data-native-index="${index}"><span><strong>${esc(plugin.name)}</strong> <span class="daw-plugin-badge">${condition}</span></span><span class="daw-group"><button type="button" class="daw-btn" data-vst-launch="${esc(plugin.pluginId)}" ${!vstState.connected || !available ? 'disabled' : ''}>Open in Carla</button><button type="button" class="daw-btn" data-vst-assignment="remove">Remove</button></span></li>`;
    }).join('');
    return `<details class="daw-vst-companion" ${vstState.open ? 'open' : ''}><summary>Desktop VST companion <span class="daw-plugin-badge">${vstState.connected ? 'Connected' : 'Optional'}</span></summary>
      <p class="daw-note">Open desktop plugins in Carla. Music Lab playback and exports use the browser effects rack.</p>
      <div class="daw-group"><label class="daw-field"><span>Pairing code</span><input type="password" data-vst-token autocomplete="off" aria-label="VST companion pairing code"></label><button type="button" class="daw-btn" data-vst-connect ${vstState.busy ? 'disabled' : ''}>${vstState.busy ? 'Connecting…' : 'Connect and scan'}</button></div>
      <p class="daw-note" role="status">${esc(vstState.message)}</p>
      ${vstState.readiness ? `<p class="daw-note"><strong>Preflight:</strong> ${vstState.readiness.ready ? 'ready' : 'needs attention'} · Carla ${vstState.readiness.carlaAvailable ? 'found' : 'missing'} · ${vstState.readiness.scanRoots} scan folder${vstState.readiness.scanRoots === 1 ? '' : 's'} · ${vstState.readiness.safeMode ? 'safe mode on' : 'launching enabled'}</p>` : ''}
      ${assignments ? `<h4>Desktop shortcuts for ${esc(track.name)}</h4><ul class="daw-vst-list">${assignments}</ul>` : '<p class="daw-note">Save a plugin shortcut with this track to reopen it in Carla.</p>'}
      ${rows ? `<ul class="daw-vst-list">${rows}</ul>` : ''}
      <p class="daw-note"><code>npm run music:vst-bridge</code> starts the loopback companion and prints a new pairing code.</p>
    </details>`;
  }
  async function connectVst() {
    if (!vstBridge || vstState.busy) return;
    const token = $('effects').querySelector('[data-vst-token]')?.value || '';
    vstBridge.setToken(token); vstState.busy = true; vstState.open = true; vstState.message = 'Checking the local companion…'; renderEffects();
    try {
      const [result, readiness] = await Promise.all([vstBridge.plugins(), vstBridge.readiness()]);
      vstState.plugins = Array.isArray(result.plugins) ? result.plugins : [];
      vstState.readiness = readiness;
      vstState.connected = true; vstState.message = `Found ${vstState.plugins.length} approved VST3 plugin${vstState.plugins.length === 1 ? '' : 's'}.`;
    } catch (error) {
      vstState.connected = false; vstState.plugins = []; vstState.readiness = null; vstState.message = `Could not connect: ${error.message}`;
    } finally { vstState.busy = false; renderEffects(); window.dispatchEvent(new Event('music-patch-update')); }
  }
  async function launchVst(id) {
    try { const result = await vstBridge.launch(id); vstState.message = `Opened ${result.plugin?.name || 'the plugin'} in Carla.`; }
    catch (error) { vstState.message = `Could not open plugin: ${error.message}`; }
    renderEffects();
  }
  function applyCompressorPreset(button, track, host) {
    const preset = window.MusicLabCompressor?.presets[button.dataset.compressorPreset];
    if (!preset) return false;
    const index = Number(button.closest('[data-compressor-index]').dataset.compressorIndex);
    const effect = track.effects?.[index];
    if (effect?.type !== 'punch-compressor') return false;
    effect.params = { ...preset.params };
    commit();
    host.querySelector(`[data-compressor-index="${index}"] [data-compressor-preset="${button.dataset.compressorPreset}"]`)?.focus({ preventScroll: true });
    return true;
  }
  function applyReverbPreset(button, track, host) {
    const preset = window.MusicLabReverb?.presets[button.dataset.reverbPreset];
    if (!preset) return false;
    const index = Number(button.closest('[data-reverb-index]').dataset.reverbIndex);
    const effect = track.effects?.[index];
    if (effect?.type !== 'studio-reverb') return false;
    effect.params = { ...preset.params };
    commit();
    host.querySelector(`[data-reverb-index="${index}"] [data-reverb-preset="${button.dataset.reverbPreset}"]`)?.focus({ preventScroll: true });
    return true;
  }
  function renderEffects() {
    const host = $('effects'), registry = window.AudioEffects.registry;
    const track = findTrack(effectsTrack) || findTrack(ui.selTrack) || project.tracks[0];
    if (!track) { host.innerHTML = '<h3>Plugins + effects</h3><p>Add a track to begin.</p>'; return; }
    effectsTrack = track.id;
    host.innerHTML = `<h3>Plugins + effects</h3>
      <p class="daw-note">Sound flows through this rack from top to bottom, then volume and pan. Browser plugins are lightweight and included in playback and exports. The optional desktop companion can discover and open installed VST3 plugins in Carla.</p>
      <div class="daw-group daw-fx-bar"><label class="daw-field"><span>Channel</span><select data-fx-channel aria-label="Effects channel">${project.tracks.map(t => `<option value="${t.id}" ${t === track ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
      ${fxPickerHtml(track, 'daw-btn daw-fx-addbtn', 'data-fx-add-picked')}</div>
      <ol class="daw-fx-list mc mc-rack" data-hardware="${ProjectModel.normalizeStrip(track.strip).eqStyle}">${(track.effects || []).map((e, i, all) => {
        const d = registry[e.type];
        if (!d) return `<li class="is-missing" data-fx-index="${i}"><div class="daw-group"><strong>Missing plugin: ${esc(e.type)}</strong><span class="daw-plugin-badge">Safely bypassed</span><button type="button" class="daw-btn" data-fx-action="remove" aria-label="Remove missing plugin ${esc(e.type)}">Remove</button></div><p class="daw-note">The song data is preserved. Reinstall the locally approved plugin to recover its settings.</p></li>`;
        const params = window.AudioEffects.parameters(e.type, e.params);
        return `<li class="mc-insert${e.bypass ? ' is-bypassed' : ''}" data-fx-index="${i}" data-effect-type="${esc(e.type)}"><div class="daw-group mc-insert-head">${gripHtml(d.name)}<span class="mc-slot-no" aria-hidden="true">${i + 1}</span><strong>${esc(d.name)}</strong>
          <span class="daw-plugin-badge" title="${d.format === 'browser' ? `Browser plugin · ${esc(d.cpu)} CPU · offline ready` : 'Built in'}">${d.format === 'browser' ? 'Browser' : 'Built in'}</span>
          <span class="mc-mv"><button type="button" class="daw-btn mc-mvbtn" data-fx-action="up" aria-label="Move ${esc(d.name)} earlier" title="Earlier in the chain" ${i === 0 ? 'disabled' : ''}>▲</button><button type="button" class="daw-btn mc-mvbtn" data-fx-action="down" aria-label="Move ${esc(d.name)} later" title="Later in the chain" ${i === all.length - 1 ? 'disabled' : ''}>▼</button><button type="button" class="daw-btn mc-mvbtn mc-mvbtn-x" data-fx-action="remove" aria-label="Remove ${esc(d.name)}" title="Remove">✕</button></span>
          <button type="button" class="daw-btn" data-fx-action="bypass" aria-pressed="${!!e.bypass}">Bypass</button>
          ${d.lesson ? `<a href="${siteURL(`lessons/technical-elements/audio-engineering/${d.lesson}`)}">Learn</a>` : ''}</div>
          ${d.description ? `<p class="daw-plugin-description">${esc(d.description)}</p>` : ''}
          ${insertPanelHtml(e, params, i)}
          ${window.MusicHardwareVst?.faceplate(e, params, i, true, { insertKnob, MK, decimalsOf }) || (e.type === 'eq' ? eqFaceHtml(e, params, i) : e.type === 'chorus' ? chorusFaceHtml(e, params, i, true) : `<div class="daw-fx-controls"><label class="daw-field"><span>Rack mix (%)</span><input type="number" data-fx-wet min="0" max="100" step="1" value="${Math.round((e.wet ?? 1) * 100)}" aria-label="Insert ${i + 1} wet mix percent"></label>${d.controls.map(c => `<label class="daw-field"><span>${c.label} (${c.unit || 'value'})</span><input type="number" data-fx-param="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${params[c.key]}" aria-label="Insert ${i + 1} ${c.label}"></label>`).join('')}</div>`)}</li>`;
      }).join('')}</ol>${(track.effects || []).length ? '' : '<p class="daw-note">No inserts: this channel is unprocessed. Add an EQ or compressor above.</p>'}${vstPanel(track)}`;
    MK.init(host);
  }
  $('effects').addEventListener('click', e => {
    const b = e.target.closest('button'), track = findTrack(effectsTrack); if (!b || b.disabled) return;
    if (b.hasAttribute('data-vst-connect')) { connectVst(); return; }
    if (b.dataset.vstLaunch) { launchVst(b.dataset.vstLaunch); return; }
    if (!track) return;
    if (applyCompressorPreset(b, track, $('effects')) || applyReverbPreset(b, track, $('effects')) || window.MusicHardwareVst?.handleClick(b, track, $('effects'), commit)) return;
    if (b.dataset.vstLink) {
      const plugin = vstState.plugins.find(item => item.id === b.dataset.vstLink);
      if (plugin) {
        track.pluginChain ||= [];
        track.pluginChain.push({ id: uid(), format: 'native', pluginId: plugin.id, name: plugin.name, vendor: plugin.source, state: { bypass: false, wet: 1, parameters: {} }, latencySamples: 0, compatibility: 'launcher-only' });
        vstState.message = `Saved a shortcut to ${plugin.name} for ${track.name}.`;
        commit();
      }
      return;
    }
    if (b.dataset.vstAssignment === 'remove') {
      const plugins = (track.pluginChain || []).filter(plugin => plugin.format === 'native'), plugin = plugins[Number(b.closest('[data-native-index]').dataset.nativeIndex)];
      if (!plugin) return;
      track.pluginChain.splice(track.pluginChain.indexOf(plugin), 1);
      commit(); return;
    }
    const picked = b.hasAttribute('data-fx-add-picked') ? b.closest('[data-fx-picker]').querySelector('select').value : null;
    if (picked) lastFxPick = picked;
    const addType = picked || b.dataset.fxAdd, focus = addType ? '[data-fx-pick]' : '[data-fx-channel]';
    track.effects ||= []; let refocus = '';
    if (addType && track.effects.length < 8 && window.AudioEffects.registry[addType]) track.effects.push({ type: addType, params: window.AudioEffects.parameters(addType), bypass: false, wet: 1 });
    else if (b.dataset.fxAction) {
      const i = Number(b.closest('[data-fx-index]').dataset.fxIndex), action = b.dataset.fxAction;
      if (action === 'remove') track.effects.splice(i, 1);
      if (action === 'bypass') track.effects[i].bypass = !track.effects[i].bypass;
      if (action === 'up' || action === 'down') { const j = action === 'up' ? i - 1 : i + 1; if (moveEffect(track, i, j)) refocus = `[data-fx-index="${j}"] [data-fx-action="${action}"]:not(:disabled), [data-fx-index="${j}"] [data-fx-action="${action === 'up' ? 'down' : 'up'}"]:not(:disabled)`; }
    }
    commit(); $('effects').querySelector(refocus || focus)?.focus();
  });
  MK.mount($('effects'), {
    onInput(key, value, el) { const track = findTrack(effectsTrack); if (track) setConsoleValue(track, el, value); },
    onCommit(key, value, el) { const track = findTrack(effectsTrack); if (track) { setConsoleValue(track, el, value); commit(); } },
  });
  enableFxSorting($('tools'), '.mc-insert[data-insert]', channelTarget, li => Number(li.dataset.insert));
  enableFxSorting($('effects'), 'li[data-fx-index]', () => findTrack(effectsTrack), li => Number(li.dataset.fxIndex));
  $('effects').addEventListener('change', e => {
    const el = e.target;
    if (el.matches('[data-fx-channel]')) { effectsTrack = el.value; renderEffects(); $('effects').querySelector('[data-fx-channel]').focus(); return; }
    if (!el.dataset.fxParam && !el.hasAttribute('data-fx-wet')) return;
    const track = findTrack(effectsTrack), i = Number(el.closest('[data-fx-index]').dataset.fxIndex), effect = track.effects[i];
    if (el.hasAttribute('data-fx-wet')) effect.wet = clamp(Number(el.value) / 100, 0, 1);
    else effect.params = window.AudioEffects.parameters(effect.type, { ...effect.params, [el.dataset.fxParam]: el.value });
    const selector = el.hasAttribute('data-fx-wet') ? '[data-fx-wet]' : `[data-fx-param="${el.dataset.fxParam}"]`;
    commit(); $('effects').querySelector(`[data-fx-index="${i}"] ${selector}`)?.focus();
  });

  function clipInk(color) {
    if (!/^#[\da-f]{6}$/i.test(color)) return '#1f211e';
    const rgb = color.slice(1).match(/../g).map(v => parseInt(v, 16) / 255)
      .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722 > .179 ? '#10120f' : '#ffffff';
  }

  function trackRowHtml(t, i) {
    const sel = t.id === ui.selTrack ? ' is-selected' : '';
    const instrument = t.kind === 'instrument'
      ? hasInstrumentExperience(t) ? `<select data-tr="instrument" aria-label="${esc(t.name)} instrument">${instrumentOptions(t.instrument)}</select>` : '<button type="button" class="daw-mini" data-tr="tools" aria-label="Add instrument experience">＋</button>'
      : '<span class="daw-tag">Audio</span>';
    const clips = t.clips.map((c) => clipHtml(t, c)).join('');
    const lane = `<div class="daw-lane${sel}${t.mute || !audible(t) ? ' is-silent' : ''}" data-lane="${t.id}" data-kind="${t.kind}" style="--tc:${t.color};--clip-ink:${clipInk(t.color)}">${clips}${automationHtml(t)}</div>`;
    const swatch = quConsole ? '' : `<input type="color" class="daw-track-color" data-tr="color" value="${esc(t.color)}" aria-label="Color for ${esc(t.name)}" title="Color for ${esc(t.name)}">`;
    if (compactHeads) {
      const flags = [t.mute && 'M', t.solo && 'S', t.armed && '●'].filter(Boolean).join(' ');
      return `
      <div class="daw-th is-compact${sel}${t.armed ? ' is-armed' : ''}" data-track="${t.id}" style="--tc:${t.color}">
        <button type="button" class="daw-th-pick" data-tr="select" aria-pressed="${t.id === ui.selTrack}" aria-label="Select ${esc(t.name)}${t.mute ? ', muted' : ''}${t.solo ? ', solo' : ''}${t.armed ? ', armed' : ''}">
          <span class="daw-th-label">${esc(t.name)}</span>
          <span class="daw-th-sub">${t.kind === 'instrument' ? hasInstrumentExperience(t) ? INSTRUMENTS[t.instrument] : 'No sound' : '🎙 Audio'}</span>
          ${flags ? `<span class="daw-th-flags" aria-hidden="true">${flags}</span>` : ''}
        </button>${swatch}
      </div>${lane}`;
    }
    if (!quConsole && TRACK_H < 56) {
      return `<div class="daw-th is-overview${sel}${t.armed ? ' is-armed' : ''}" data-track="${t.id}" style="--tc:${t.color}">
        ${swatch}<input class="daw-th-name" data-tr="name" value="${esc(t.name)}" maxlength="40" aria-label="Track ${i + 1} name">
        <button type="button" class="daw-mini" data-tr="mute" aria-label="Mute ${esc(t.name)}" aria-pressed="${t.mute}" title="Mute">M</button>
        <button type="button" class="daw-mini" data-tr="solo" aria-label="Solo ${esc(t.name)}" aria-pressed="${t.solo}" title="Solo">S</button>
        <button type="button" class="daw-mini daw-arm" data-tr="arm" aria-label="Arm ${esc(t.name)} for recording" aria-pressed="${t.armed}" title="Arm for recording">●</button>
      </div>${lane}`;
    }
    return `
      <div class="daw-th${sel}${t.armed ? ' is-armed' : ''}" data-track="${t.id}" style="--tc:${t.color}">
        <div class="daw-th-row">
          ${swatch}
          <input class="daw-th-name" data-tr="name" value="${esc(t.name)}" maxlength="40" aria-label="Track ${i + 1} name">
          <button type="button" class="daw-mini daw-del" data-tr="delete" aria-label="Delete ${esc(t.name)}" title="Delete track">✕</button>
        </div>
        <div class="daw-th-row">
          <button type="button" class="daw-mini" data-tr="mute" aria-label="Mute ${esc(t.name)}" aria-pressed="${t.mute}" title="Mute">M</button>
          <button type="button" class="daw-mini" data-tr="solo" aria-label="Solo ${esc(t.name)}" aria-pressed="${t.solo}" title="Solo">S</button>
          <button type="button" class="daw-mini daw-arm" data-tr="arm" aria-label="Arm ${esc(t.name)} for recording" aria-pressed="${t.armed}" title="${t.kind === 'audio' ? 'Arm for microphone recording' : 'Arm: play and record this instrument from the keyboard'}">●</button>
          <button type="button" class="daw-mini${ui.auto.get(t.id) ? ' is-on' : ''}" data-tr="auto" aria-label="Automation lane for ${esc(t.name)}: ${ui.auto.get(t.id) || 'hidden'}" title="Automation: off → volume → pan">${ui.auto.get(t.id) === 'pan' ? 'A·P' : ui.auto.get(t.id) === 'volume' ? 'A·V' : 'A'}</button>
          ${instrument}
        </div>
        <div class="daw-th-row daw-th-mix">
          <label title="Volume"><span class="sr-only">${esc(t.name)} volume</span><input type="range" data-tr="volume" min="0" max="1.2" step="0.01" value="${t.volume}"></label>
          <label title="Pan (left–right)"><span class="sr-only">${esc(t.name)} pan</span><input type="range" class="daw-pan" data-tr="pan" min="-1" max="1" step="0.05" value="${t.pan}"></label>
          ${t.armed && t.kind === 'audio' ? '<span class="daw-meter daw-mic" aria-hidden="true"><i data-ref="mic"></i></span>' : ''}
        </div>
      </div>
      ${lane}
    `;
  }

  function clipHtml(t, c) {
    const left = c.start * ui.pxPerBeat, width = Math.max(6, clipBeats(c) * ui.pxPerBeat);
    const sel = c.id === ui.selClip ? ' is-selected' : '';
    return `<div class="daw-clip daw-clip-${c.type}${sel}${c.muted ? ' is-muted' : ''}" data-clip="${c.id}" style="left:${left}px;width:${width}px" title="${esc(c.name || t.name)}">
      <span class="daw-clip-name">${esc(c.name || t.name)}</span>
      <canvas data-clip="${c.id}" aria-hidden="true"></canvas>
      <span class="daw-clip-h daw-clip-l" data-handle="l"></span><span class="daw-clip-h daw-clip-r" data-handle="r"></span>
    </div>`;
  }

  function fitCanvas(canvas, w, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    }
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    return g;
  }

  function drawClipCanvas(canvas) {
    const found = findClip(canvas.dataset.clip);
    if (!found) return;
    const { clip } = found;
    const fullW = Math.max(6, clipBeats(clip) * ui.pxPerBeat);
    const w = Math.min(fullW, 4000), h = TRACK_H - 22;
    const g = fitCanvas(canvas, w, h);
    canvas.style.width = fullW + 'px';
    g.fillStyle = clip.type === 'midi' ? clipInk(found.track.color) : 'rgba(10, 14, 24, 0.82)';
    if (clip.type === 'midi') {
      const notes = clip.notes.filter((n) => n.start < clip.length);
      if (!notes.length) return;
      let lo = Math.min(...notes.map((n) => n.pitch)), hi = Math.max(...notes.map((n) => n.pitch));
      if (hi - lo < 12) { const mid = (hi + lo) / 2; lo = mid - 6; hi = mid + 6; }
      const scale = w / clip.length, rowH = Math.max(1.5, Math.min(5, (h - 6) / (hi - lo + 1)));
      notes.forEach((n) => {
        const y = h - 3 - ((n.pitch - lo + 1) / (hi - lo + 1)) * (h - 6);
        g.fillRect(n.start * scale, y, Math.max(1.5, Math.min(n.duration, clip.length - n.start) * scale - 1), rowH);
      });
    } else {
      const e = buffers.get(clip.bufferId);
      if (!e) return;
      const { data, step, rate } = e.peaks;
      const startIdx = clip.offset * rate / step, perPx = (clip.duration * rate / step) / w;
      const mid = h / 2;
      g.beginPath();
      for (let x = 0; x < w; x++) {
        const a = Math.floor(startIdx + x * perPx), b = Math.max(a + 1, Math.floor(startIdx + (x + 1) * perPx));
        let m = 0;
        for (let i = a; i < b && i < data.length; i++) if (data[i] > m) m = data[i];
        const amp = Math.min(1, m * (clip.gain || 1)) * (mid - 2);
        g.rect(x, mid - amp, 1, amp * 2 + 0.5);
      }
      g.fill();
    }
  }

  function drawRuler() {
    if (!rulerCanvas) return;
    const view = R.scroll.clientWidth - HEAD_W;
    if (view <= 0) return;
    const h = 28, g = fitCanvas(rulerCanvas, view, h);
    const sl = R.scroll.scrollLeft, ppb = ui.pxPerBeat, bar = barBeats(), pal = canvasPalette();
    g.fillStyle = pal.rulerBg; g.fillRect(0, 0, view, h);
    if (project.loop.end > project.loop.start) {
      g.fillStyle = project.loop.on ? pal.loopOn : pal.loopOff;
      g.fillRect(project.loop.start * ppb - sl, 0, (project.loop.end - project.loop.start) * ppb, 7);
    }
    if (ui.timeSelection) {
      const { start, end } = ui.timeSelection;
      g.fillStyle = pal.sel;
      g.fillRect(start * ppb - sl, 23, Math.max(1, (end - start) * ppb), 5);
    }
    (project.markers || []).forEach((m) => {
      const x = m.b * ppb - sl;
      if (x < -200 || x > view) return;
      g.fillStyle = pal.marker; g.fillRect(x, 0, 2, h);
      g.font = '700 10px system-ui, sans-serif'; g.textBaseline = 'top'; g.fillText(m.name, x + 4, 1);
    });
    const first = Math.floor(sl / ppb), last = Math.ceil((sl + view) / ppb);
    const barEvery = Math.max(1, 2 ** Math.ceil(Math.log2(48 / (ppb * bar))));
    g.font = '600 11px "IBM Plex Mono", ui-monospace, monospace';
    g.textBaseline = 'middle';
    for (let b = Math.max(0, first - (first % 1)); b <= last; b++) {
      const x = b * ppb - sl, isBar = Math.abs(b / bar - Math.round(b / bar)) < 1e-6;
      const barNo = Math.round(b / bar);
      if (isBar) {
        g.fillStyle = pal.barTick; g.fillRect(x, 8, 1, h - 8);
        if (barNo % barEvery === 0) { g.fillStyle = pal.barText; g.fillText(String(barNo + 1), x + 4, 18); }
      } else if (ppb >= 10) {
        g.fillStyle = pal.beatTick; g.fillRect(x, h - 7, 1, 7);
      }
    }
  }

  function drawPlayhead() {
    if (!playheadEl) return;
    playheadEl.style.transform = `translateX(${HEAD_W + ui.playhead * ui.pxPerBeat}px)`;
    const L = project.loop;
    loopEl.hidden = !(L.on && L.end > L.start);
    loopEl.style.left = HEAD_W + L.start * ui.pxPerBeat + 'px';
    loopEl.style.width = (L.end - L.start) * ui.pxPerBeat + 'px';
    drawRoll();
  }

  function updateLcd() {
    const position = formatPos(ui.playhead), time = formatTime(ui.playhead * spb());
    if (R.pos.textContent !== position) R.pos.textContent = position;
    if (R.time.textContent !== time) R.time.textContent = time;
  }

  function updateTransportUi() {
    const play = root.querySelector('[data-act="play"]');
    const mode = transport.recording ? 'Recording' : transport.playing ? 'Playing' : 'Stopped';
    const state = $('transport-state');
    state.textContent = mode;
    state.dataset.mode = mode.toLowerCase();
    play.textContent = transport.playing ? '⏸' : '▶';
    play.setAttribute('aria-label', transport.playing ? 'Pause' : 'Play');
    play.classList.toggle('is-on', transport.playing);
    root.querySelectorAll('[data-act="record"]').forEach(b => { b.classList.toggle('is-on', transport.recording); b.setAttribute('aria-pressed', String(transport.recording)); b.disabled = finishingTake; });
    root.querySelectorAll('[data-loop-bound]').forEach(el => { if (document.activeElement !== el) el.value = project.loop[el.dataset.loopBound] + 1; });
    const set = (act, on) => root.querySelector(`[data-act="${act}"]`).setAttribute('aria-pressed', String(on));
    set('loop', project.loop.on);
    set('metronome', project.metronome);
    set('countin', project.countIn);
    set('punch', !!project.punch);
    const norm = root.querySelector('[data-act="export-normalize"]');
    if (norm) { norm.setAttribute('aria-pressed', String(!!project.exportNormalize)); norm.textContent = `Normalize mixes to −14 LUFS: ${project.exportNormalize ? 'on' : 'off'}`; }
    root.querySelector('[data-act="undo"]').disabled = !history.undo.length;
    root.querySelector('[data-act="redo"]').disabled = !history.redo.length;
    $('tools').querySelectorAll('[data-experience] input, [data-experience] select, [data-experience-config]').forEach(node=>{node.disabled=transport.recording||finishingTake;});
    R.bpm.disabled=transport.recording||finishingTake;R.sig.disabled=transport.recording||finishingTake;
    const position=root.querySelector('[data-position]');if(document.activeElement!==position)position.value=Number((Math.max(0,ui.playhead)+1).toFixed(2));
    root.classList.toggle('is-recording', transport.recording);
    updateInputUi();
    updateLcd();
  }

  // ── DOM: editor (piano roll / audio clip) ────────────────────────────────
  let roll = null;   // { scroll, canvas, spacer, rows, clip, track }

  function rollRows(track) {
    if (track.instrument === 'drums') return Object.keys(IO.DRUM_LABELS).map(Number).sort((a, b) => b - a);
    const rows = [];
    for (let p = 108; p >= 21; p--) rows.push(p);
    return rows;
  }

  function renderEditor() {
    const sel = selected();
    roll = null;
    if (!sel) {
      R.editor.innerHTML = COARSE ? `<div class="daw-editor-empty">
        <strong>Getting started</strong>
        <ol>
          <li>Open <b>🎹 Play</b> and touch the keys or drum pads; press <b>⏺</b> to record what you play. Arm (<b>●</b>) an audio track to record your voice.</li>
          <li>Double-tap an instrument lane (or <b>Add note clip</b> under Track &amp; project tools) and tap notes into the piano roll that opens here.</li>
          <li>Tap a clip to select it, then drag it to move it or drag its edges to trim. Pinch the tracks to zoom; drag along the ruler to set a loop.</li>
          <li><b>Export</b> a WAV mix, stems or MIDI, then share it to Files, AirDrop or GarageBand. <b>⛶</b> fills the screen.</li>
        </ol></div>` : `<div class="daw-editor-empty">
        <strong>Getting started</strong>
        <ol>
          <li>Press <b>●</b> on a track to arm it, then <b>⏺</b> to record from the keyboard, your QWERTY keys, a MIDI keyboard, the <b>🎹 Play</b> tab or a microphone.</li>
          <li>Press Add note clip or double-click an instrument lane to draw a clip, then click notes into the piano roll that opens here.</li>
          <li>Drag clips to move them, drag their edges to trim. Drag across the ruler to set a loop.</li>
          <li><b>Import</b> audio stems or a .mid file; <b>Export</b> a WAV mix, stems or MIDI when you’re done.</li>
        </ol></div>`;
      return;
    }
    const { track, clip } = sel;
    const common = `
      <label class="daw-field daw-name"><span>Clip</span><input type="text" data-ed="name" value="${esc(clip.name || '')}" maxlength="40" aria-label="Clip name"></label>
      <button type="button" class="daw-btn" data-act="split" title="Split at the playhead (Ctrl/⌘+E)">✂ Split</button>
      <button type="button" class="daw-btn" data-act="duplicate" title="Duplicate after this clip (Ctrl/⌘+D)">⧉ Duplicate</button>
      <button type="button" class="daw-btn" data-act="loop-clip" title="Loop playback over this clip">🔁 Loop clip</button>
      <button type="button" class="daw-btn" data-act="delete-clip" title="Delete clip (Delete)">🗑 Delete</button>
      <button type="button" class="daw-btn daw-toggle" data-act="clip-mute" aria-pressed="${!!clip.muted}" title="Silence this clip without deleting it">${clip.muted ? 'Unmute clip' : 'Mute clip'}</button>
      ${takeGroup(track, clip).length > 1 ? `<span class="daw-field">Take ${takeGroup(track, clip).indexOf(clip) + 1}/${takeGroup(track, clip).length}</span><button type="button" class="daw-btn" data-act="take" data-by="-1" aria-label="Previous take">◀ Take</button><button type="button" class="daw-btn" data-act="take" data-by="1" aria-label="Next take">Take ▶</button>` : ''}`;
    if (clip.type === 'audio') {
      const e = buffers.get(clip.bufferId);
      R.editor.innerHTML = `
        <div class="daw-bar daw-ed-bar"><div class="daw-group">${common}</div></div>
        <div class="daw-bar daw-ed-bar"><div class="daw-group">
          <label class="daw-field"><span>Clip gain</span><input type="range" data-ed="gain" min="0" max="2" step="0.01" value="${clip.gain || 1}" aria-label="Clip gain"></label>
          <button type="button" class="daw-btn" data-act="normalize" title="Turn the clip up until its loudest peak just fits">Normalize</button>
          <label class="daw-field"><span>Fade in</span><input type="number" data-ed="fadeIn" min="0" max="${(clip.duration / 2).toFixed(2)}" step="0.05" value="${clip.fadeIn || 0}" aria-label="Fade in seconds"> s</label>
          <label class="daw-field"><span>Fade out</span><input type="number" data-ed="fadeOut" min="0" max="${(clip.duration / 2).toFixed(2)}" step="0.05" value="${clip.fadeOut || 0}" aria-label="Fade out seconds"> s</label>
          <button type="button" class="daw-btn" data-act="reverse">⇆ Reverse</button>
        </div></div>
        <div class="daw-bar daw-ed-bar"><div class="daw-group">
          <label class="daw-field"><span>Speed</span><input type="number" data-ed="speed" min="25" max="400" step="1" value="100" aria-label="Speed percent"> %</label>
          <button type="button" class="daw-btn" data-act="stretch" title="Change the length without changing the pitch">Stretch</button>
          <label class="daw-field"><span>Pitch</span><input type="number" data-ed="semis" min="-24" max="24" step="1" value="0" aria-label="Pitch change in semitones"> st</label>
          <button type="button" class="daw-btn" data-act="pitch" title="Change the pitch without changing the length">Shift pitch</button>
          <span class="daw-note">${esc(e ? e.name : '')} · ${clip.duration.toFixed(2)} s · ${e ? (e.buffer.numberOfChannels === 1 ? 'mono' : 'stereo') + ' · ' + e.buffer.sampleRate / 1000 + ' kHz' : ''}</span>
        </div></div>
        <canvas class="daw-wave" aria-label="Waveform of ${esc(clip.name || 'clip')}"></canvas>`;
      drawBigWave(R.editor.querySelector('.daw-wave'), clip);
      return;
    }
    const gridSel = gridOptions.map(([v, l]) => `<option value="${v}"${Math.abs(v - ui.rollGrid) < 1e-6 ? ' selected' : ''}>${l}</option>`).join('');
    R.editor.innerHTML = `
      <div class="daw-bar daw-ed-bar"><div class="daw-group">${common}</div>
        <div class="daw-group">
          <div class="daw-seg" role="group" aria-label="Piano roll tool">
            ${[['draw', 'Draw', 'Tap to add notes, drag to lengthen; drag a note to move it'], ['select', 'Select', 'Tap notes to select them, or drag a box around several'], ['erase', 'Erase', 'Tap or swipe over notes to delete them']]
              .map(([id, label, title]) => `<button type="button" class="daw-btn daw-toggle" data-act="roll-tool" data-tool="${id}" aria-pressed="${ui.rollTool === id}" title="${title}">${label}</button>`).join('')}
          </div>
          <button type="button" class="daw-btn" data-act="select-all" title="Select every note (Ctrl/⌘+A)">All</button>
          <button type="button" class="daw-btn" data-act="delete-notes" title="Delete the selected notes (Delete)">🗑 Notes</button>
        </div>
      </div>
      <div class="daw-bar daw-ed-bar">
        <div class="daw-group">
          <label class="daw-field"><span>Grid</span><select data-ed="grid" aria-label="Piano roll grid">${gridSel}</select></label>
          <output class="daw-cursor-readout" data-roll-cursor aria-label="Piano roll cursor">Move the mouse over the grid</output>
          <button type="button" class="daw-btn" data-act="quantize" title="Snap the selected notes (or all notes) to the grid">Quantize</button>
          <label class="daw-field"><span>Strength</span><input type="number" data-ed="qstrength" min="0" max="100" step="5" value="${ui.qStrength}" aria-label="Quantize strength percent"> %</label>
          <label class="daw-field"><span>Swing</span><input type="number" data-ed="swing" min="0" max="100" step="5" value="${ui.swing}" aria-label="Swing percent (100 = triplet feel)"> %</label>
          <button type="button" class="daw-btn" data-act="humanize" title="Nudge timing and velocity slightly so it sounds played">Humanize</button>
        </div>
        <div class="daw-group">
          <label class="daw-field"><span>Key</span><select data-ed="keyroot" aria-label="Key root">${NOTE_NAMES.map((n, i) => `<option value="${i}"${(project.key?.root || 0) === i ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="daw-field"><span>Scale</span><select data-ed="scale" aria-label="Scale">${Object.keys(SCALES).map((k) => `<option value="${k}"${(project.key?.scale || 'chromatic') === k ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
          <button type="button" class="daw-btn daw-toggle" data-act="scale-snap" aria-pressed="${!!project.key?.snap}" title="New notes land only on notes of the scale">Snap to scale</button>
          <button type="button" class="daw-btn" data-act="fit-scale" title="Move the selected notes (or all notes) to the nearest note in the scale">Fit to scale</button>
          <label class="daw-field"><span>Draw</span><select data-ed="chord" aria-label="Chord to draw">${Object.entries(CHORDS).map(([k, l]) => `<option value="${k}"${ui.chord === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="daw-field"><span>Arp</span><select data-ed="arp" aria-label="Arpeggio pattern">${['up', 'down', 'up-down', 'random'].map((k) => `<option${ui.arp === k ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
          <button type="button" class="daw-btn" data-act="arpeggiate" title="Turn chords into arpeggios at the grid rate">Arpeggiate</button>
          <button type="button" class="daw-btn" data-act="transpose" data-by="-12" title="Down an octave">−8va</button>
          <button type="button" class="daw-btn" data-act="transpose" data-by="-1" title="Down a semitone">−1</button>
          <button type="button" class="daw-btn" data-act="transpose" data-by="1" title="Up a semitone">+1</button>
          <button type="button" class="daw-btn" data-act="transpose" data-by="12" title="Up an octave">+8va</button>
          <label class="daw-field"><span>Velocity</span><input type="range" data-ed="velocity" min="0.05" max="1" step="0.01" value="${selectedVelocity(clip)}" aria-label="Velocity of selected notes"></label>
          <button type="button" class="daw-btn" data-act="roll-zoom-out" aria-label="Zoom piano roll out">−</button>
          <button type="button" class="daw-btn" data-act="roll-zoom-in" aria-label="Zoom piano roll in">＋</button>
        </div>
      </div>
      <p class="daw-note">${track.instrument === 'drums' ? 'Each row is one drum. ' : ''}${COARSE
        ? 'Draw: tap to add a note, drag to make it longer · drag a note to move it, its right end to resize · double-tap a note to delete it · two fingers scroll, pinch to zoom.'
        : 'Hover to see the note and beat · click to add, drag to lengthen · Ctrl/⌘ while dragging for fine timing · drag a note to move it, its right edge to resize · right-click to delete · Shift-click or Select picks several.'}</p>
      <div class="daw-roll" tabindex="0" aria-label="Piano roll for ${esc(clip.name || track.name)}: ${clip.notes.length} notes">
        <div class="daw-roll-spacer"><canvas></canvas></div>
      </div>`;
    const scroll = R.editor.querySelector('.daw-roll');
    roll = { scroll, spacer: scroll.firstElementChild, canvas: scroll.querySelector('canvas'), rows: rollRows(track), clip, track };
    sizeRoll();
    // Open on the notes (or around middle C) instead of the top of the keyboard.
    const pitches = clip.notes.map((n) => n.pitch);
    const centre = pitches.length ? (Math.max(...pitches) + Math.min(...pitches)) / 2 : (track.instrument === 'drums' ? 42 : 66);
    const idx = roll.rows.findIndex((p) => p <= centre);
    scroll.scrollTop = Math.max(0, (idx < 0 ? roll.rows.length / 2 : idx) * ROW_H - scroll.clientHeight / 2);
    scroll.addEventListener('scroll', drawRoll);
    attachRollEvents(scroll);
    drawRoll();
  }

  function selectedVelocity(clip) {
    const notes = clip.notes.filter((_, i) => ui.selNotes.has(i));
    const list = notes.length ? notes : clip.notes;
    return list.length ? (list.reduce((s, n) => s + n.velocity, 0) / list.length).toFixed(2) : 0.8;
  }

  function rollBeats(clip) { return clip.length + barBeats() * 2; }

  function sizeRoll() {
    if (!roll) return;
    roll.spacer.style.width = KEYS_W + rollBeats(roll.clip) * ui.rollPx + 'px';
    roll.spacer.style.height = roll.rows.length * ROW_H + 'px';
  }

  function drawRoll() {
    if (!roll || !roll.scroll.isConnected) return;
    const { scroll, canvas, rows, clip, track } = roll;
    const w = scroll.clientWidth, h = scroll.clientHeight;
    if (!w || !h) return;
    const g = fitCanvas(canvas, w, h);
    const sx = scroll.scrollLeft, sy = scroll.scrollTop, px = ui.rollPx, bar = barBeats(), pal = canvasPalette();
    const drums = track.instrument === 'drums';
    g.fillStyle = pal.rollBg; g.fillRect(0, 0, w, h);
    const r0 = Math.floor(sy / ROW_H), r1 = Math.min(rows.length - 1, Math.ceil((sy + h) / ROW_H));
    for (let r = r0; r <= r1; r++) {
      const p = rows[r], y = r * ROW_H - sy;
      const black = [1, 3, 6, 8, 10].includes(p % 12);
      g.fillStyle = drums ? (r % 2 ? pal.rowOdd : pal.rowEven) : (black ? pal.rowBlack : pal.rowWhite);
      g.fillRect(KEYS_W, y, w, ROW_H);
      if (!drums && p % 12 === 0) { g.fillStyle = pal.octaveLine; g.fillRect(KEYS_W, y + ROW_H - 1, w, 1); }
    }
    // Beyond the clip end: shaded, notes there don't play.
    const endX = KEYS_W + clip.length * px - sx;
    if (endX < w) { g.fillStyle = pal.beyondClip; g.fillRect(Math.max(KEYS_W, endX), 0, w, h); }
    const b0 = Math.floor(sx / px / ui.rollGrid) * ui.rollGrid;
    for (let b = b0; b * px - sx < w; b += ui.rollGrid) {
      const x = KEYS_W + b * px - sx;
      if (x < KEYS_W) continue;
      const isBar = Math.abs(b / bar - Math.round(b / bar)) < 1e-6, isBeat = Math.abs(b - Math.round(b)) < 1e-6;
      g.fillStyle = isBar ? pal.gridBar : isBeat ? pal.gridBeat : pal.gridSub;
      g.fillRect(Math.round(x), 0, 1, h);
    }
    // Notes
    const color = track.color;
    clip.notes.forEach((n, i) => {
      const r = rows.indexOf(n.pitch);
      if (r < 0) return;
      const x = KEYS_W + n.start * px - sx, y = r * ROW_H - sy, nw = Math.max(4, n.duration * px - 1);
      if (y + ROW_H < 0 || y > h || x + nw < KEYS_W || x > w) return;
      g.globalAlpha = 0.45 + 0.55 * n.velocity;
      g.fillStyle = ui.selNotes.has(i) ? pal.noteSel : color;
      g.fillRect(x, y + 1, nw, ROW_H - 2);
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(0,0,0,0.42)';
      g.fillRect(x + nw - 3, y + 3, 2, ROW_H - 6);
    });
    if (roll.hover && !roll.marquee) {
      const hover = roll.hover;
      const x = KEYS_W + hover.beat * px - sx;
      const y = hover.row * ROW_H - sy;
      if (x >= KEYS_W && x <= w) {
        g.fillStyle = 'rgba(88, 184, 214, .85)';
        g.fillRect(Math.round(x), 0, 1, h);
        if (ui.rollTool === 'draw' && hover.hit < 0) {
          g.fillStyle = 'rgba(88, 184, 214, .32)';
          g.fillRect(x, y + 1, Math.max(4, ui.noteLen * px - 1), ROW_H - 2);
          g.strokeStyle = '#58b8d6';
          g.strokeRect(x + .5, y + 1.5, Math.max(4, ui.noteLen * px - 1), ROW_H - 3);
        }
      }
    }
    // Selection box (Select tool)
    if (roll.marquee) {
      const m = roll.marquee;
      const x0 = KEYS_W + Math.min(m.b0, m.b1) * px - sx, x1 = KEYS_W + Math.max(m.b0, m.b1) * px - sx;
      const y0 = Math.min(m.r0, m.r1) * ROW_H - sy, y1 = (Math.max(m.r0, m.r1) + 1) * ROW_H - sy;
      g.fillStyle = 'rgba(88, 184, 214, 0.16)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      g.strokeStyle = '#58b8d6'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, y1 - y0 - 1);
    }
    // Playhead
    if (ui.playhead >= clip.start && ui.playhead <= clip.start + rollBeats(clip)) {
      const x = KEYS_W + (ui.playhead - clip.start) * px - sx;
      if (x >= KEYS_W) { g.fillStyle = pal.playhead; g.fillRect(x, 0, 2, h); }
    }
    // Keys (drawn last so they cover the scrolled grid)
    g.font = '10px "IBM Plex Mono", ui-monospace, monospace';
    g.textBaseline = 'middle';
    for (let r = r0; r <= r1; r++) {
      const p = rows[r], y = r * ROW_H - sy;
      const black = [1, 3, 6, 8, 10].includes(p % 12);
      g.fillStyle = drums ? pal.keyDrumBg : black ? pal.keyBlack : pal.keyWhite;
      g.fillRect(0, y, KEYS_W, ROW_H);
      g.fillStyle = pal.keyLine; g.fillRect(0, y + ROW_H - 1, KEYS_W, 1);
      const label = drums ? IO.DRUM_LABELS[p] : (p % 12 === 0 ? noteLabel(p) : '');
      if (label) { g.fillStyle = drums ? pal.keyTextDrum : pal.keyText; g.fillText(label, 4, y + ROW_H / 2); }
    }
  }

  function drawBigWave(canvas, clip) {
    const e = buffers.get(clip.bufferId);
    const w = Math.max(200, R.editor.clientWidth - 4), h = 120;
    const g = fitCanvas(canvas, w, h);
    g.fillStyle = canvasPalette().waveBg; g.fillRect(0, 0, w, h);
    if (!e) return;
    const d = e.buffer.getChannelData(0), sr = e.buffer.sampleRate;
    const a = Math.floor(clip.offset * sr), n = Math.floor(clip.duration * sr), per = n / w;
    g.fillStyle = findClip(clip.id).track.color;
    for (let x = 0; x < w; x++) {
      let lo = 0, hi = 0;
      const s = a + Math.floor(x * per), t = Math.min(d.length, a + Math.floor((x + 1) * per));
      for (let i = s; i < t; i += Math.max(1, Math.floor(per / 64))) { const v = d[i] * (clip.gain || 1); if (v < lo) lo = v; if (v > hi) hi = v; }
      g.fillRect(x, h / 2 - Math.min(1, hi) * h / 2, 1, Math.max(1, (Math.min(1, hi) - Math.max(-1, lo)) * h / 2));
    }
  }

  // ── Piano roll interaction ───────────────────────────────────────────────
  function previewNote(track, pitch, vel) {
    if(!hasInstrumentExperience(track)){status('Add an instrument experience to this channel to hear its notes.');return;}
    const c = ctx(), out = audio.mix.strip(track).input;
    if (track.instrument === 'drums') { drumHit(c, out, pitch, vel, c.currentTime, track); return; }
    startVoice(c, out, track.instrument, pitch, vel, c.currentTime, track).release(c.currentTime + 0.25);
  }

  function rollHit(e) {
    const rect = roll.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    const beat = (x - KEYS_W + roll.scroll.scrollLeft) / ui.rollPx;
    const row = clamp(Math.floor((y + roll.scroll.scrollTop) / ROW_H), 0, roll.rows.length - 1);
    const pitch = roll.rows[row];
    const finger = !!e.pointerType && e.pointerType !== 'mouse';
    const edgePx = finger ? 14 : 7;
    let hit = -1, edge = false;
    roll.clip.notes.forEach((n, i) => {
      if (n.pitch === pitch && beat >= n.start && beat <= n.start + n.duration + (finger ? 6 / ui.rollPx : 0)) {
        hit = i;
        edge = (n.start + n.duration - beat) * ui.rollPx < edgePx;
      }
    });
    return { x, beat, row, pitch, hit, edge, onKeys: x < KEYS_W };
  }

  // One finger edits with the current tool (mouse: right-click/Alt erases,
  // Shift selects); two fingers scroll the roll and pinch zooms it.
  function attachRollEvents(scroll) {
    let drag = null, pinch = null, lastTap = null, lastType = 'mouse';
    const pts = new Map();
    scroll.addEventListener('contextmenu', (e) => e.preventDefault());

    function showRollCursor(e) {
      if (!roll || e.pointerType !== 'mouse') return;
      const h = rollHit(e);
      const beat = e.ctrlKey || e.metaKey ? Math.max(0, h.beat) : floorTo(Math.max(0, h.beat), ui.rollGrid);
      roll.hover = h.onKeys ? null : { beat, row: h.row, hit: h.hit };
      const readout = R.editor.querySelector('[data-roll-cursor]');
      if (readout) readout.textContent = h.onKeys ? `${noteLabel(h.pitch)} · preview` : `${noteLabel(h.pitch)} · beat ${(beat + 1).toFixed(2)}${e.ctrlKey || e.metaKey ? ' · fine' : ''}`;
      scroll.classList.toggle('is-note-resize', h.hit >= 0 && h.edge);
      scroll.classList.toggle('is-note-move', h.hit >= 0 && !h.edge && ui.rollTool !== 'erase');
      drawRoll();
    }
    scroll.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse' || !roll || drag) return;
      roll.hover = null;
      scroll.classList.remove('is-note-resize', 'is-note-move');
      const readout = R.editor.querySelector('[data-roll-cursor]');
      if (readout) readout.textContent = 'Move the mouse over the grid';
      drawRoll();
    });

    function cancelDrag() {
      if (!drag || !roll) { drag = null; return; }
      roll.clip.notes = drag.orig;
      roll.marquee = null;
      ui.selNotes = new Set(drag.sel);
      drag = null;
    }
    function startPinch() {
      const [a, b] = [...pts.values()];
      const rect = roll.canvas.getBoundingClientRect();
      pinch = {
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, px: ui.rollPx, left: rect.left,
        midY: (a.y + b.y) / 2, top: scroll.scrollTop,
        beat: ((a.x + b.x) / 2 - rect.left - KEYS_W + scroll.scrollLeft) / ui.rollPx,
      };
    }
    function movePinch() {
      const [a, b] = [...pts.values()];
      ui.rollPx = clamp(pinch.px * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.dist, 16, 320);
      sizeRoll();
      scroll.scrollLeft = pinch.beat * ui.rollPx - ((a.x + b.x) / 2 - pinch.left - KEYS_W);
      scroll.scrollTop = pinch.top - ((a.y + b.y) / 2 - pinch.midY);
      drawRoll();
    }
    function eraseAt(h) {
      if (h.hit < 0) return;
      roll.clip.notes.splice(h.hit, 1);
      ui.selNotes.clear();
      drag.moved = true;
      drawRoll();
    }

    scroll.addEventListener('pointerdown', (e) => {
      if (transport.recording || finishingTake || !roll || e.target !== roll.canvas) return;
      lastType = e.pointerType;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { scroll.setPointerCapture(e.pointerId); } catch (_e) { /* pointer already gone */ }
      if (pts.size === 2) { cancelDrag(); startPinch(); drawRoll(); return; }
      if (pts.size > 2) return;
      const h = rollHit(e);
      showRollCursor(e);
      const { clip, track } = roll;
      const touch = e.pointerType !== 'mouse';
      scroll.focus({ preventScroll: true });
      if (h.onKeys) { previewNote(track, h.pitch, 0.8); return; }
      const base = { beat: h.beat, pitch: h.pitch, orig: clip.notes.map((x) => ({ ...x })), sel: [...ui.selNotes], moved: false, x0: e.clientX };
      if (e.button === 2 || e.altKey || ui.rollTool === 'erase') {
        drag = { ...base, mode: 'erase' };
        eraseAt(h);
        return;
      }
      if (e.button !== 0) return;
      if (h.hit >= 0) {
        // Double-tap a note to delete it (iOS doesn't send dblclick reliably).
        if (touch && lastTap && lastTap.note === h.hit && e.timeStamp - lastTap.t < DOUBLE_TAP_MS) {
          lastTap = null;
          clip.notes.splice(h.hit, 1);
          ui.selNotes.clear();
          commitKeepRoll();
          return;
        }
        lastTap = touch ? { note: h.hit, t: e.timeStamp } : null;
        if ((e.shiftKey || ui.rollTool === 'select') && !h.edge) {
          // Select tool: a tap toggles the note; a drag moves the whole selection.
          const was = ui.selNotes.has(h.hit);
          ui.selNotes.add(h.hit);
          drag = { ...base, mode: 'move', note: h.hit, toggleOff: was };
          drawRoll();
          return;
        }
        if (!ui.selNotes.has(h.hit)) { ui.selNotes.clear(); ui.selNotes.add(h.hit); }
        const n = clip.notes[h.hit];
        drag = { ...base, mode: h.edge ? 'resize' : 'move', note: h.hit };
        if (!h.edge) previewNote(track, n.pitch, n.velocity);
      } else if (ui.rollTool === 'select' || e.shiftKey) {
        drag = { ...base, mode: 'marquee', add: e.shiftKey };
        roll.marquee = { b0: h.beat, b1: h.beat, r0: h.row, r1: h.row };
      } else {
        lastTap = null;
        const start = e.ctrlKey || e.metaKey ? Math.max(0, h.beat) : floorTo(Math.max(0, h.beat), ui.rollGrid);
        const drums = track.instrument === 'drums';
        const root = drums ? h.pitch : fitPitch(h.pitch);
        const pitches = drums ? [root] : chordPitches(root, ui.chord);
        ui.selNotes.clear();
        const chordIdx = pitches.map((pitch) => { clip.notes.push({ pitch, start, duration: ui.noteLen, velocity: 0.8 }); ui.selNotes.add(clip.notes.length - 1); return clip.notes.length - 1; });
        drag = { ...base, mode: 'draw', beat: start, note: chordIdx[0], chord: chordIdx, moved: true };
        previewNote(track, h.pitch, 0.8);
      }
      roll.hover = null;
      drawRoll();
    });

    scroll.addEventListener('pointermove', (e) => {
      if (!roll) return;
      if (!drag && !pinch) showRollCursor(e);
      const p = pts.get(e.pointerId);
      if (p) { p.x = e.clientX; p.y = e.clientY; }
      if (pinch) { if (pts.size >= 2) movePinch(); return; }
      if (!drag) return;
      const h = rollHit(e), clip = roll.clip, grid = ui.rollGrid;
      if (drag.mode === 'erase') { eraseAt(h); return; }
      if (drag.mode === 'marquee') { roll.marquee.b1 = h.beat; roll.marquee.r1 = h.row; drawRoll(); return; }
      if (drag.mode === 'draw') {
        if (Math.abs(e.clientX - drag.x0) < 5) return;
        const n = clip.notes[drag.note];
        n.duration = e.ctrlKey || e.metaKey ? Math.max(0.05, h.beat - n.start) : Math.max(grid, snapTo(h.beat - n.start, grid) || grid);
        (drag.chord || []).forEach((i) => { if (clip.notes[i]) clip.notes[i].duration = n.duration; });
        ui.noteLen = n.duration;
      } else if (drag.mode === 'resize') {
        const fine = e.ctrlKey || e.metaKey;
        const dBeat = fine ? h.beat - drag.beat : snapTo(h.beat - drag.beat, grid);
        ui.selNotes.forEach((i) => { if (clip.notes[i] && drag.orig[i]) clip.notes[i].duration = Math.max(fine ? 0.05 : grid, drag.orig[i].duration + dBeat); });
        if (clip.notes[drag.note]) ui.noteLen = clip.notes[drag.note].duration;
        drag.moved = true;
      } else {
        const dBeat = e.ctrlKey || e.metaKey ? h.beat - drag.beat : snapTo(h.beat - drag.beat, grid);
        const dRow = roll.rows.indexOf(h.pitch) - roll.rows.indexOf(drag.pitch);
        if (dBeat || dRow) drag.moved = true;
        let pitchChanged = false;
        ui.selNotes.forEach((i) => {
          const o = drag.orig[i];
          if (!o || !clip.notes[i]) return;
          const r = clamp(roll.rows.indexOf(o.pitch) + dRow, 0, roll.rows.length - 1);
          const pitch = roll.rows[r];
          if (clip.notes[i].pitch !== pitch && i === drag.note) pitchChanged = true;
          clip.notes[i].pitch = pitch;
          clip.notes[i].start = Math.max(0, o.start + dBeat);
        });
        if (pitchChanged && clip.notes[drag.note]) previewNote(roll.track, clip.notes[drag.note].pitch, clip.notes[drag.note].velocity);
      }
      drawRoll();
    });

    const end = (e) => {
      pts.delete(e.pointerId);
      if (pinch) { if (!pts.size) pinch = null; return; }
      if (!drag || !roll) { drag = null; return; }
      const clip = roll.clip, d = drag;
      drag = null;
      if (d.mode === 'marquee') {
        const m = roll.marquee;
        roll.marquee = null;
        const b0 = Math.min(m.b0, m.b1), b1 = Math.max(m.b0, m.b1), r0 = Math.min(m.r0, m.r1), r1 = Math.max(m.r0, m.r1);
        if (!d.add) ui.selNotes.clear();
        if (b1 - b0 > 1e-6) {
          clip.notes.forEach((n, i) => {
            const r = roll.rows.indexOf(n.pitch);
            if (r >= r0 && r <= r1 && n.start < b1 && n.start + n.duration > b0) ui.selNotes.add(i);
          });
        }
        syncVelocity(clip);
        drawRoll();
        return;
      }
      if (!d.moved) {
        if (d.toggleOff) ui.selNotes.delete(d.note);
        syncVelocity(clip);
        drawRoll();
        return;
      }
      // Drawing past the end of a clip makes the clip longer.
      const last = clip.notes.length ? Math.max(...clip.notes.map((n) => n.start + n.duration)) : 0;
      if (last > clip.length) clip.length = Math.ceil(last / barBeats() - 1e-9) * barBeats();
      sortNotes(clip);
      commitKeepRoll();
    };
    scroll.addEventListener('pointerup', end);
    scroll.addEventListener('pointercancel', end);
    scroll.addEventListener('dblclick', (e) => {
      if (!roll || lastType !== 'mouse') return;
      const h = rollHit(e);
      if (h.hit >= 0 && !h.onKeys) { roll.clip.notes.splice(h.hit, 1); ui.selNotes.clear(); commitKeepRoll(); }
    });
  }

  // The velocity slider shows the selected notes' average.
  function syncVelocity(clip) {
    const v = R.editor.querySelector('[data-ed="velocity"]');
    if (v) v.value = selectedVelocity(clip);
  }

  // Keeps the selection pointing at the same notes after sorting.
  function sortNotes(clip) {
    const tagged = clip.notes.map((n, i) => ({ n, sel: ui.selNotes.has(i) }));
    tagged.sort((a, b) => a.n.start - b.n.start || a.n.pitch - b.n.pitch);
    clip.notes = tagged.map((t) => t.n);
    ui.selNotes = new Set(tagged.map((t, i) => (t.sel ? i : -1)).filter((i) => i >= 0));
  }

  // Commit without rebuilding the roll, so its scroll position and focus stay put.
  function commitKeepRoll() {
    const keep = roll;
    const top = keep ? keep.scroll.scrollTop : 0, left = keep ? keep.scroll.scrollLeft : 0;
    commit();
    if (roll && keep) {
      roll.scroll.scrollTop = top; roll.scroll.scrollLeft = left;
      roll.scroll.focus({ preventScroll: true });
      drawRoll();
    }
  }

  function editNotes(fn) {
    const sel = selected();
    if (!sel || sel.clip.type !== 'midi') return;
    const idx = ui.selNotes.size ? Array.from(ui.selNotes) : sel.clip.notes.map((_, i) => i);
    idx.forEach((i) => { if (sel.clip.notes[i]) fn(sel.clip.notes[i], sel.clip); });
    sortNotes(sel.clip);
    commitKeepRoll();
  }

  // ── Timeline interaction ─────────────────────────────────────────────────
  function beatFromClientX(clientX) {
    const rect = R.tracks.getBoundingClientRect();
    return (clientX - rect.left - HEAD_W) / ui.pxPerBeat;
  }

  // Touch rules: a swipe always scrolls the tracks. Tap a clip to select it;
  // only a selected clip drags (CSS gives it touch-action: none). Taps on a lane
  // move the playhead, and a double-tap adds a clip there.
  let clipDrag = null, laneTap = null, lastLaneTap = null, lastTlType = 'mouse';
  const clipActions = document.createElement('div');
  clipActions.className = 'daw-clip-actions';
  clipActions.setAttribute('popover', 'auto');
  clipActions.setAttribute('role', 'group');
  clipActions.setAttribute('aria-label', 'Clip actions');
  clipActions.innerHTML = `
    <button type="button" data-act="duplicate">Duplicate</button>
    <button type="button" data-act="split">Split at playhead</button>
    <button type="button" data-act="loop-clip">Loop clip</button>
    <button type="button" data-act="delete-clip">Delete clip</button>`;
  if (typeof clipActions.showPopover === 'function') {
    root.append(clipActions);
    R.tracks.addEventListener('contextmenu', event => {
      const item = event.target.closest('.daw-clip');
      const target = item && findClip(item.dataset.clip);
      if (!target || transport.recording) return;
      event.preventDefault();
      select(target.track.id, target.clip.id);
      markTrack(target.track.id);
      const cut = snapTo(ui.playhead, snapGrid() || 0.25);
      clipActions.querySelector('[data-act="split"]').disabled =
        cut <= target.clip.start + 1e-6 || cut >= clipEnd(target.clip) - 1e-6;
      clipActions.showPopover();
      clipActions.style.left = Math.max(0, Math.min(event.clientX, innerWidth - clipActions.offsetWidth)) + 'px';
      clipActions.style.top = Math.max(0, Math.min(event.clientY, innerHeight - clipActions.offsetHeight)) + 'px';
      clipActions.querySelector('button').focus({ preventScroll: true });
    });
    clipActions.addEventListener('click', event => {
      if (event.target.closest('button')) clipActions.hidePopover();
    });
    clipActions.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        clipActions.hidePopover();
        R.scroll.focus({ preventScroll: true });
      }
    });
  }

  R.tracks.addEventListener('pointerdown', (e) => {
    if (transport.recording || finishingTake) return;
    const ruler = e.target.closest('[data-ruler]');
    if (ruler) { startRulerDrag(e); return; }
    if (pinchTl) return;
    const clipEl = e.target.closest('.daw-clip');
    const lane = e.target.closest('.daw-lane[data-lane]');
    const touch = e.pointerType !== 'mouse';
    lastTlType = e.pointerType;
    if (clipEl) {
      if (e.button !== 0) return;
      const found = findClip(clipEl.dataset.clip);
      if (!found) return;
      const changed = ui.selClip !== found.clip.id;
      select(found.track.id, found.clip.id);
      markTrack(found.track.id);
      if (changed && ui.tab !== 'play') setTab('edit');
      if (touch && changed) { renderEditor(); return; }
      clipEl.setPointerCapture(e.pointerId);
      clipDrag = {
        el: clipEl, found, origTrack: found.track, mode: e.target.dataset.handle || 'move', x: e.clientX, y: e.clientY,
        orig: JSON.parse(JSON.stringify(found.clip)), moved: false, changed,
      };
      e.preventDefault();
      return;
    }
    if (lane && e.button === 0) {
      if (!touch && e.shiftKey) { startRulerDrag(e); return; }
      if (touch) { laneTap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, lane: lane.dataset.lane }; return; }
      laneClick(lane, e.clientX);
    }
  });

  function timelineCursor(beat, range = ui.timeSelection) {
    const output = R.tracks.querySelector('[data-time-cursor]');
    if (!output) return;
    output.textContent = range && range.end > range.start
      ? `${cursorBeat(range.start)}–${cursorBeat(range.end)}`
      : Number.isFinite(beat) ? cursorBeat(Math.max(0, beat)) : '';
  }

  R.tracks.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || clipDrag || e.buttons) return;
    if (e.target.closest('[data-ruler], .daw-lane[data-lane]')) timelineCursor(beatFromClientX(e.clientX), null);
  });
  R.tracks.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') timelineCursor(NaN); });

  function laneClick(lane, clientX) {
    ui.selClip = null;
    ui.selNotes.clear();
    setPlayhead(snapTo(Math.max(0, beatFromClientX(clientX)), snapGrid()));
    markTrack(lane.dataset.lane);
    renderEditor();
  }

  R.tracks.addEventListener('pointerup', (e) => {
    const tap = laneTap;
    laneTap = null;
    if (!tap || tap.id !== e.pointerId || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) return;
    const lane = R.tracks.querySelector(`.daw-lane[data-lane="${tap.lane}"]`);
    if (!lane) return;
    const prev = lastLaneTap;
    if (prev && prev.lane === tap.lane && e.timeStamp - prev.t < DOUBLE_TAP_MS && Math.abs(e.clientX - prev.x) < 30) {
      lastLaneTap = null;
      addClipAt(lane, e.clientX);
      return;
    }
    lastLaneTap = { lane: tap.lane, t: e.timeStamp, x: e.clientX };
    laneClick(lane, e.clientX);
  });
  R.tracks.addEventListener('pointercancel', (e) => { if (laneTap && laneTap.id === e.pointerId) laneTap = null; });

  R.tracks.addEventListener('pointermove', (e) => {
    if (!clipDrag) return;
    const d = clipDrag, clip = d.found.clip, o = d.orig;
    const dx = (e.clientX - d.x) / ui.pxPerBeat;
    if (!d.moved && Math.abs(e.clientX - d.x) < 3 && Math.abs(e.clientY - d.y) < 3) return;
    d.moved = true;
    const grid = snapGrid();
    if (d.mode === 'move') {
      clip.start = Math.max(0, snapTo(o.start + dx, grid));
      // Dragging up/down moves the clip to another track of the same kind.
      const under = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el.matches && el.matches('.daw-lane[data-lane]'));
      if (under && under.dataset.kind === d.found.track.kind && under.dataset.lane !== d.found.track.id) {
        moveClipToTrack(d, findTrack(under.dataset.lane), under);
      }
    } else if (d.mode === 'r') {
      if (clip.type === 'audio') {
        const e2 = buffers.get(clip.bufferId), maxDur = e2 ? e2.buffer.duration - clip.offset : o.duration;
        const endBeat = snapTo(o.start + o.duration / spb() + dx, grid);
        clip.duration = clamp((endBeat - o.start) * spb(), 0.05, maxDur);
      } else {
        clip.length = Math.max(grid || 0.25, snapTo(o.length + dx, grid) || 0.25);
      }
    } else if (d.mode === 'l') {
      const end = o.start + (clip.type === 'audio' ? o.duration / spb() : o.length);
      let start = clamp(snapTo(o.start + dx, grid), 0, end - 0.125);
      if (clip.type === 'audio') start = Math.max(start, o.start - o.offset / spb());
      const delta = start - o.start;
      clip.start = start;
      if (clip.type === 'audio') {
        clip.offset = o.offset + delta * spb();
        clip.duration = o.duration - delta * spb();
      } else {
        clip.length = o.length - delta;
        clip.notes = o.notes.map((n) => ({ ...n, start: n.start - delta }));
      }
    }
    d.el.style.left = clip.start * ui.pxPerBeat + 'px';
    d.el.style.width = Math.max(6, clipBeats(clip) * ui.pxPerBeat) + 'px';
  });

  function moveClipToTrack(d, target, laneEl) {
    const clip = d.found.clip;
    d.found.track.clips = d.found.track.clips.filter((c) => c !== clip);
    target.clips.push(clip);
    d.found = { track: target, clip };
    ui.selTrack = target.id;
    if (laneEl) laneEl.appendChild(d.el);
  }

  // A cancelled drag (a second finger landed, or the OS took the touch) puts the clip back.
  function cancelClipDrag() {
    const d = clipDrag;
    clipDrag = null;
    if (!d || !d.moved) return;
    if (d.found.track !== d.origTrack) moveClipToTrack(d, d.origTrack, R.tracks.querySelector(`.daw-lane[data-lane="${d.origTrack.id}"]`));
    Object.assign(d.found.clip, JSON.parse(JSON.stringify(d.orig)));
    d.el.style.left = d.found.clip.start * ui.pxPerBeat + 'px';
    d.el.style.width = Math.max(6, clipBeats(d.found.clip) * ui.pxPerBeat) + 'px';
  }

  function endClipDrag(e) {
    if (!clipDrag) return;
    if (e && e.type === 'pointercancel') { cancelClipDrag(); return; }
    const d = clipDrag;
    clipDrag = null;
    if (d.mode === 'l' && d.found.clip.type === 'midi') {
      // Notes trimmed off the front are dropped, not hidden.
      d.found.clip.notes = d.found.clip.notes.filter((n) => n.start >= 0);
    }
    if (d.moved) { commit(); if (d.found.clip.type === 'audio') restartIfPlaying(); }
    else if (d.changed) { renderEditor(); }
  }
  R.tracks.addEventListener('pointerup', endClipDrag);
  R.tracks.addEventListener('pointercancel', endClipDrag);

  function addClipAt(lane, clientX) {
    const track = findTrack(lane.dataset.lane);
    if (!track) return;
    if (track.kind === 'audio') { status('Audio tracks hold recordings: arm the track and press ⏺, or import an audio file.'); return; }
    const start = floorTo(Math.max(0, beatFromClientX(clientX)), barBeats());
    const clip = newMidiClip(track, start, track.instrument === 'drums' ? barBeats() : barBeats() * 2);
    select(track.id, clip.id);
    ui.tab = 'edit';
    commit();
    status(COARSE ? 'Clip added. Tap the piano roll below to add notes.' : 'Clip added. Click the piano roll below to add notes.');
    if (roll) roll.scroll.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  R.tracks.addEventListener('dblclick', (e) => {
    if (lastTlType !== 'mouse') return;   // touch/pen double-taps are handled on pointerup
    const lane = e.target.closest('.daw-lane[data-lane]');
    if (!lane || e.target.closest('.daw-clip')) {
      if (e.target.closest('.daw-clip') && roll) { setTab('edit'); roll.scroll.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      return;
    }
    addClipAt(lane, e.clientX);
  });

  // Pinch the tracks to zoom (anchored between the fingers); two-finger drag scrolls.
  let pinchTl = null, pinchFrame = 0;
  R.scroll.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 2) return;
    fitSongWidth = false;
    cancelClipDrag();
    laneTap = null;
    const [a, b] = e.touches, rect = R.scroll.getBoundingClientRect();
    const midX = (a.clientX + b.clientX) / 2 - rect.left - HEAD_W;
    pinchTl = {
      dist: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, ppb: ui.pxPerBeat,
      beat: (R.scroll.scrollLeft + midX) / ui.pxPerBeat, top: R.scroll.scrollTop,
      midY: (a.clientY + b.clientY) / 2, left: rect.left,
    };
  }, { passive: true });
  R.scroll.addEventListener('touchmove', (e) => {
    if (!pinchTl || e.touches.length !== 2) return;
    e.preventDefault();
    const [a, b] = e.touches;
    const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1;
    const midX = (a.clientX + b.clientX) / 2 - pinchTl.left - HEAD_W, midY = (a.clientY + b.clientY) / 2;
    cancelAnimationFrame(pinchFrame);
    pinchFrame = requestAnimationFrame(() => {
      ui.pxPerBeat = clamp(pinchTl.ppb * dist / pinchTl.dist, .25, 200);
      relayoutTimeline();
      R.scroll.scrollLeft = pinchTl.beat * ui.pxPerBeat - midX;
      R.scroll.scrollTop = pinchTl.top - (midY - pinchTl.midY);
      drawRuler();
    });
  }, { passive: false });
  const endPinch = (e) => {
    if (!pinchTl || e.touches.length >= 2) return;
    pinchTl = null;
    renderTracks();   // redraw clip contents at the new zoom
  };
  R.scroll.addEventListener('touchend', endPinch);
  R.scroll.addEventListener('touchcancel', endPinch);
  // Safari's own pinch gesture would zoom the whole page instead.
  ['gesturestart', 'gesturechange'].forEach((type) => R.scroll.addEventListener(type, (e) => e.preventDefault()));

  function startRulerDrag(e) {
    if (transport.recording) { status('Finish the take before seeking or changing the loop.'); return; }
    if (e.button !== 0) return;
    e.preventDefault();
    const priorSelection = ui.timeSelection;
    const x0 = e.clientX, b0 = Math.max(0, beatFromClientX(e.clientX));
    let dragging = false;
    const snapped = (beat, ev) => ev.ctrlKey || ev.metaKey ? Math.max(0, beat) : snapTo(Math.max(0, beat), snapGrid());
    const move = (ev) => {
      if (!dragging && Math.abs(ev.clientX - x0) < 5) return;
      dragging = true;
      const b1 = Math.max(0, beatFromClientX(ev.clientX));
      ui.timeSelection = { start: snapped(Math.min(b0, b1), ev), end: snapped(Math.max(b0, b1), ev) };
      timelineCursor(NaN);
      drawTimeSelection(); drawRuler();
    };
    const up = (event) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (event?.type === 'pointercancel') { ui.timeSelection = priorSelection; drawTimeSelection(); drawRuler(); return; }
      if (dragging && ui.timeSelection.end > ui.timeSelection.start) {
        project.loop = { on: true, ...ui.timeSelection };
        commit();
        restartIfPlaying();
        timelineCursor(NaN);
        status(`Selected ${cursorBeat(ui.timeSelection.start)} to ${cursorBeat(ui.timeSelection.end)}. Loop playback uses this range.`);
      } else {
        ui.timeSelection = priorSelection;
        setPlayhead(snapped(b0, event || e));
        drawTimeSelection(); drawRuler(); timelineCursor(ui.playhead);
      }
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  // Selects a track by toggling classes, so a header input being clicked survives.
  function markTrack(id) {
    ui.selTrack = id;
    effectsTrack = id;
    renderDock();
    R.tracks.querySelectorAll('.is-selected').forEach((el) => el.classList.remove('is-selected'));
    R.tracks.querySelectorAll(`[data-track="${id}"], [data-lane="${id}"]`).forEach((el) => el.classList.add('is-selected'));
    R.tracks.querySelectorAll(`[data-clip="${ui.selClip}"]`).forEach((el) => el.classList.add('is-selected'));
    R.tracks.querySelectorAll('.daw-th-pick').forEach((el) => el.setAttribute('aria-pressed', String(el.closest('[data-track]').dataset.track === id)));
    renderSelBar();
  }

  function trackAction(track, what) {
    if (what === 'tools') { ui.selTrack = track.id; setTab('tools'); return; }
    if (what === 'delete') { deleteTrack(track.id); return; }
    if (what === 'mute' || what === 'solo') { track[what] = !track[what]; commit(); return; }
    if (what === 'arm') { setArmed(track, !track.armed); }
    if (what === 'auto') {
      const next = { undefined: 'volume', volume: 'pan', pan: undefined }[ui.auto.get(track.id)];
      if (next) ui.auto.set(track.id, next); else ui.auto.delete(track.id);
      renderTracks();
      if (next) status(`Automation: ${next} for “${track.name}”. Click the lane to add a point, drag to move, double-click a point to delete it.`);
    }
  }

  // ── Automation lane editor ───────────────────────────────────────────────
  function automationHtml(t) {
    const key = ui.auto.get(t.id);
    if (!key) return '';
    const [min, max] = ProjectModel.AUTOMATION[key], h = TRACK_H, w = timelineBeats() * ui.pxPerBeat;
    const pts = t.automation?.[key] || [], fallback = key === 'volume' ? t.volume : t.pan;
    const y = (v) => (1 - (v - min) / (max - min)) * (h - 8) + 4;
    const line = pts.length
      ? [`0,${y(pts[0].v)}`, ...pts.map(p => `${p.b * ui.pxPerBeat},${y(p.v)}`), `${w},${y(pts[pts.length - 1].v)}`].join(' ')
      : `0,${y(fallback)} ${w},${y(fallback)}`;
    return `<svg class="daw-auto" data-auto="${t.id}" data-param="${key}" width="${w}" height="${h}" aria-label="${esc(t.name)} ${key} automation">
      <polyline points="${line}" fill="none" stroke="#fde047" stroke-width="2"${pts.length ? '' : ' stroke-dasharray="4 4"'}/>
      ${pts.map((p, i) => `<circle data-pt="${i}" cx="${p.b * ui.pxPerBeat}" cy="${y(p.v)}" r="5" fill="#fde047" stroke="#111" stroke-width="1.5"><title>Beat ${(p.b + 1).toFixed(2)} · ${key === 'volume' ? toDb(p.v) + ' dB' : panLabel(p.v)}</title></circle>`).join('')}
    </svg>`;
  }
  function autoPointFromEvent(lane, key, e) {
    const [min, max] = ProjectModel.AUTOMATION[key], rect = lane.getBoundingClientRect();
    let beat = Math.max(0, (e.clientX - rect.left) / ui.pxPerBeat);
    if (!e.ctrlKey && !e.metaKey) { const g = snapGrid() / 4; beat = Math.round(beat / g) * g; }
    const v = min + (1 - Math.max(0, Math.min(1, (e.clientY - rect.top - 4) / (rect.height - 8)))) * (max - min);
    return { b: beat, v: Math.round(v * 100) / 100 };
  }
  R.tracks.addEventListener('pointerdown', (e) => {
    const svg = e.target.closest('svg.daw-auto');
    if (!svg) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const track = findTrack(svg.dataset.auto), key = svg.dataset.param;
    if (!track) return;
    track.automation ||= { volume: [], pan: [] };
    const pts = track.automation[key];
    let point;
    const hit = e.target.closest('circle[data-pt]');
    if (hit) point = pts[Number(hit.dataset.pt)];
    const lane = svg.parentElement;
    if (!hit) { point = autoPointFromEvent(lane, key, e); pts.push(point); pts.sort((a, b) => a.b - b.b); }
    if (e.altKey && hit) { pts.splice(pts.indexOf(point), 1); commit(); return; }
    const move = (ev) => {
      const p = autoPointFromEvent(lane, key, ev); point.b = p.b; point.v = p.v; pts.sort((a, b) => a.b - b.b);
      lane.querySelector('svg.daw-auto')?.remove(); lane.insertAdjacentHTML('beforeend', automationHtml(track));
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); commit(); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }, true);
  R.tracks.addEventListener('dblclick', (e) => {
    const hit = e.target.closest('svg.daw-auto circle[data-pt]');
    if (!hit) return;
    e.stopImmediatePropagation();
    const svg = hit.closest('svg'), track = findTrack(svg.dataset.auto);
    track.automation[svg.dataset.param].splice(Number(hit.dataset.pt), 1);
    commit();
  }, true);

  // Track header controls
  R.tracks.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tr]');
    const head = e.target.closest('.daw-th[data-track]');
    if (!head) return;
    const track = findTrack(head.dataset.track);
    if (!track) return;
    if (ui.selTrack !== track.id) markTrack(track.id);
    if (!btn || btn.tagName !== 'BUTTON') return;
    trackAction(track, btn.dataset.tr);
  });
  selBar.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-tr]');
    const track = findTrack(selBar.dataset.track);
    if (btn && track) trackAction(track, btn.dataset.tr);
  });
  R.tracks.addEventListener('input', (e) => {
    const el = e.target, head = el.closest('.daw-th[data-track]');
    if (!head) return;
    const track = findTrack(head.dataset.track);
    if (!track) return;
    if (el.dataset.tr === 'volume' || el.dataset.tr === 'pan') { track[el.dataset.tr] = Number(el.value); applyMix(); }
  });
  R.tracks.addEventListener('change', (e) => {
    const el = e.target, head = el.closest('.daw-th[data-track]');
    if (!head) return;
    const track = findTrack(head.dataset.track);
    if (!track) return;
    if (el.dataset.tr === 'name') track.name = el.value.trim().slice(0, 40) || track.name;
    if (el.dataset.tr === 'color' && /^#[\da-f]{6}$/i.test(el.value)) track.color = el.value;
    if (el.dataset.tr === 'instrument') { if (transport.recording || finishingTake) { renderTracks(); return; } silenceLive(); track.instrument = el.value; syncInstrumentExperience(track); }
    const refocus = el.dataset.tr;
    commit();
    if (refocus === 'color') R.tracks.querySelector(`[data-track="${track.id}"] [data-tr="color"]`)?.focus({ preventScroll: true });
  });

  // ── Toolbar actions ──────────────────────────────────────────────────────
  function closeMenus(restoreFocus = false) {
    const trigger = root.querySelector('[data-menu][aria-expanded="true"]');
    if (restoreFocus) trigger?.focus({ preventScroll: true });
    root.querySelectorAll('[data-menu-panel]').forEach((m) => { m.hidden = true; });
    root.querySelectorAll('[data-menu]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  }

  root.addEventListener('click', (e) => {
    const menuBtn = e.target.closest('[data-menu]');
    if (menuBtn) {
      const panel = root.querySelector(`[data-menu-panel="${menuBtn.dataset.menu}"]`);
      const open = panel.hidden;
      closeMenus();
      panel.hidden = !open;
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) panel.querySelector('button').focus();
      return;
    }
    const btn = e.target.closest('[data-act]');
    if (!e.target.closest('.daw-menu')) closeMenus();
    if (!btn || btn.disabled) return;
    closeMenus(!!btn.closest('.daw-menu'));
    const act = btn.dataset.act;
    if ((transport.recording || finishingTake) && !['play','stop','record','studio','metronome','zoom-in','zoom-out','fit-song'].includes(act)) { status('Finish the take before editing the arrangement.'); return; }
    switch (act) {
      case 'channel-tools': setTab('tools'); break;
      case 'home': if (!transport.recording) setPlayhead(0); break;
      case 'play': togglePlay(); break;
      case 'stop': stop(); break;
      case 'record': record(); break;
      case 'monitor':
        if (mic.node) { mic.monitorOn = !mic.monitorOn; connectMicMonitor(); }
        break;
      case 'studio': toggleStudio(); break;
      case 'roll-tool':
        ui.rollTool = btn.dataset.tool;
        root.querySelectorAll('[data-act="roll-tool"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === ui.rollTool)));
        drawRoll();
        break;
      case 'select-all':
        if (roll) { ui.selNotes = new Set(roll.clip.notes.map((_, i) => i)); syncVelocity(roll.clip); drawRoll(); }
        break;
      case 'delete-notes':
        if (roll && ui.selNotes.size) {
          roll.clip.notes = roll.clip.notes.filter((_, i) => !ui.selNotes.has(i));
          ui.selNotes.clear();
          commitKeepRoll();
        } else status('Select notes first (Select tool, or All).');
        break;
      case 'loop':
        if (project.loop.end <= project.loop.start) project.loop = { on: true, start: floorTo(ui.playhead, barBeats()), end: floorTo(ui.playhead, barBeats()) + barBeats() * 4 };
        else project.loop.on = !project.loop.on;
        commit(); restartIfPlaying(); break;
      case 'metronome': project.metronome = !project.metronome; commit(); break;
      case 'countin': project.countIn = !project.countIn; commit(); break;
      case 'export-normalize': project.exportNormalize = !project.exportNormalize; commit(); status(project.exportNormalize ? 'Song and loop exports will be normalized to −14 LUFS (streaming loudness), peaks kept under −1 dBFS.' : 'Exports keep the mix level.'); break;
      case 'bounce': {
        const t = findTrack(ui.selTrack);
        if (!t || !t.clips.length) { status('Select a track with clips to bounce.'); break; }
        busy(`Bouncing “${t.name}” to audio…`, async () => {
          const range = exportRange();
          const plain = { ...t, sends: [0, 0] };   // the return buses stay live on the new track
          const channels = await renderOffline(range.from, range.to, [plain], false);
          const sr = ctxRate(), buffer = new AudioBuffer({ length: channels[0].length, numberOfChannels: channels.length, sampleRate: sr });
          channels.forEach((d, ch) => buffer.copyToChannel(d, ch));
          const nt = addTrack('audio');
          nt.name = `${t.name} (bounce)`.slice(0, 40); nt.sends = [...(t.sends || [0, 0])];
          // The bounce already has the source's fader, pan, EQ and inserts printed in.
          nt.volume = 1; nt.pan = 0;
          const id = addBuffer(buffer, nt.name, null, { sourceSampleRate: sr, sourceKind: 'recording' });
          nt.clips.push({ id: uid(), type: 'audio', name: nt.name, bufferId: id, start: range.from, offset: 0, duration: buffer.duration, gain: 1 });
          t.mute = true;
          commit();
          status(`Bounced “${t.name}” to a new audio track and muted the original (unmute it to compare). This frees the CPU its instrument and effects used.`);
        });
        break;
      }
      case 'qu-soundcheck': {
        if (!quConsole) break;
        if (transport.recording || finishingTake) { status('Finish the take before adding the soundcheck band.'); break; }
        if (transport.playing) pause();
        const start = Math.ceil(songEnd() / 4) * 4;
        const parts = [
          ['Soundcheck drums', 'drums', 'rock-beat', 0.5],
          ['Soundcheck bass', 'bass', 'bass-roots', 0.45],
          ['Soundcheck keys', 'piano', 'pop-chords', 0.45],
        ];
        // Append, never replace: the current song and its tempo stay intact.
        parts.forEach(([name, instrument, loopId, volume], i) => {
          const loop = LOOPS[loopId];
          if (!loop) return;
          const track = templateTrack('instrument', name, instrument, project.tracks.length, { volume, sends: i === 2 ? [0.2, 0] : [0, 0] });
          project.tracks.push(track);
          const clip = newMidiClip(track, start, 16);
          clip.name = 'Soundcheck';
          const phrase = loop.notes(IO.DRUM_KEYS, project.key?.root || 0);
          clip.notes = [];
          for (let offset = 0; offset < 16; offset += loop.bars * 4) phrase.forEach(([pitch, beat, duration]) => {
            clip.notes.push({ pitch, start: offset + beat, duration: duration || 0.25, velocity: 0.75 });
          });
          ui.selTrack = track.id;
        });
        ui.playhead = start;
        project.loop = { on: true, start, end: start + 16 };
        commit();
        status('Soundcheck band appended: drums, bass and keys. Press Play, ride the faders, select a channel for EQ, then save a mix scene. Undo removes the band.');
        break;
      }
      case 'snap-save': {
        project.mixSnapshots ||= [];
        if (project.mixSnapshots.length >= 6) { status('Six snapshots is the limit: delete one first.'); break; }
        const tracks = {};
        project.tracks.forEach((t) => { tracks[t.id] = JSON.parse(JSON.stringify({ volume: t.volume, pan: t.pan, mute: t.mute, solo: t.solo, sends: t.sends, strip: t.strip, effects: t.effects })); });
        const name = `Mix ${'ABCDEF'[project.mixSnapshots.length]}`;
        project.mixSnapshots.push({ name, masterVolume: project.masterVolume, returns: JSON.parse(JSON.stringify(project.returns || [])), tracks });
        commit(); renderMixer(); status(`Saved ${name}. Recall it any time from the Mix tab; Undo works across recalls.`);
        break;
      }
      case 'snap-recall': {
        const m = project.mixSnapshots?.[Number(btn.dataset.i)];
        if (!m) break;
        project.masterVolume = m.masterVolume; project.returns = JSON.parse(JSON.stringify(m.returns));
        project.tracks.forEach((t) => { const v = m.tracks[t.id]; if (v && !t.mixSafe) Object.assign(t, JSON.parse(JSON.stringify(v))); });
        commit(); status(`Recalled ${m.name}. Scene-safe channels kept their settings.${project.tracks.some((t) => !m.tracks[t.id]) ? ' Tracks added after it kept their settings.' : ''}`);
        break;
      }
      case 'snap-del': { project.mixSnapshots?.splice(Number(btn.dataset.i), 1); commit(); renderMixer(); break; }
      case 'add-marker': {
        project.markers ||= [];
        const b = Math.max(0, Math.round(ui.playhead * 4) / 4);
        if (project.markers.some((m) => Math.abs(m.b - b) < 1e-6)) { status('There is already a marker here.'); break; }
        const names = ['Intro', 'Verse', 'Chorus', 'Verse 2', 'Chorus 2', 'Bridge', 'Chorus 3', 'Outro'];
        project.markers.push({ b, name: names[project.markers.length] || `Section ${project.markers.length + 1}` });
        project.markers.sort((x, y) => x.b - y.b);
        commit(); renderMarkers(); status('Marker added. Rename it in Loop region + seek; click its name to jump there.');
        break;
      }
      case 'marker-go': { const m = project.markers?.[Number(btn.dataset.i)]; if (m) setPlayhead(m.b); break; }
      case 'marker-loop': {
        const list = project.markers || [], i = Number(btn.dataset.i), m = list[i];
        if (!m) break;
        const end = list[i + 1]?.b ?? Math.max(m.b + barBeats() * 4, Math.ceil(songEnd() / barBeats()) * barBeats());
        project.loop = { ...project.loop, start: m.b, end, on: true };
        commit(); status(`Looping “${m.name}”.`);
        break;
      }
      case 'marker-del': { project.markers?.splice(Number(btn.dataset.i), 1); commit(); renderMarkers(); break; }
      case 'punch': project.punch = !project.punch; commit(); status(project.punch ? 'Punch is on: recording runs only between the loop markers, after a one-bar pre-roll.' : 'Punch is off.'); break;
      case 'take': {
        const sel = selected();
        if (!sel) break;
        const group = takeGroup(sel.track, sel.clip), i = group.indexOf(sel.clip);
        const next = group[(i + Number(btn.dataset.by) + group.length) % group.length];
        activateTake(sel.track, next); select(sel.track.id, next.id); commit();
        status(`Playing “${next.name}” (take ${group.indexOf(next) + 1} of ${group.length}).`);
        break;
      }
      case 'clip-mute': { const sel = selected(); if (sel) { sel.clip.muted = !sel.clip.muted; commit(); } break; }
      case 'play-instrument':
        if (prepareInstrument(root.querySelector('[data-quick-sound]').value)) {
          transportSettings.open = false;
          root.querySelector('[data-tab="play"]').focus();
        }
        break;
      case 'connect-midi': connectMidiKeyboard(); break;
      case 'add-instrument':
        if (prepareInstrument(btn.dataset.instrument)) {
          fileTools.open = false;
          root.querySelector('[data-tab="play"]').focus();
        }
        break;
      case 'quick-instrument': prepareInstrument('piano'); break;
      case 'add-audio': addTrack('audio'); commit(); break;
      case 'new-clip': {
        const track = findTrack(ui.selTrack) || project.tracks.find(t => t.kind === 'instrument');
        if (!track || track.kind !== 'instrument') { status('Select an instrument track to add a note clip.'); break; }
        const clip = newMidiClip(track, floorTo(ui.playhead, barBeats()), barBeats());
        select(track.id, clip.id);
        if (root.dataset.view === 'tracks') showPanelView();
        ui.tab = 'edit';
        fileTools.open = false;
        commit();
        root.querySelector('[data-tab="edit"]').focus();
        status('Note clip added. Select a spot on the piano roll to add a note.');
        break;
      }
      case 'import': R.file.value = ''; R.file.click(); break;
      case 'open': R.file.value = ''; R.file.click(); break;
      case 'export-mix': exportMix(false); break;
      case 'export-loop':
        if (!(project.loop.end > project.loop.start)) status('Set a loop first: drag across the ruler.');
        else exportMix(true);
        break;
      case 'export-stems': exportStems(); break;
      case 'export-midi': exportMidi(); break;
      case 'save': saveProject(); break;
      case 'new': newProject(); break;
      case 'share-link': shareLink(); break;
      case 'template': newFromTemplate(btn.dataset.template); break;
      case 'loop-insert': insertLoop(btn.dataset.loop); break;
      case 'undo': undo(); break;
      case 'redo': redo(); break;
      case 'zoom-in': zoom(1.4); break;
      case 'zoom-out': zoom(1 / 1.4); break;
      case 'fit-song': fitSong(); break;
      case 'split': splitClip(); break;
      case 'duplicate': duplicateClip(); break;
      case 'delete-clip': deleteClip(); break;
      case 'loop-clip': loopClip(); break;
      case 'quantize': {
        // Strength pulls part way to the grid; swing delays every other grid step (100% = triplet feel).
        const g = ui.rollGrid, k = ui.qStrength / 100;
        editNotes((n) => {
          const step = Math.round(n.start / g);
          const target = step * g + (step % 2 ? (ui.swing / 100) * g / 3 : 0);
          n.start = Math.max(0, n.start + (target - n.start) * k);
          if (k >= 1) n.duration = Math.max(g, snapTo(n.duration, g));
        });
        break;
      }
      case 'scale-snap': project.key = { root: 0, scale: 'major', ...(project.key || {}), snap: !project.key?.snap }; if (project.key.snap && project.key.scale === 'chromatic') project.key.scale = 'major'; commitKeepRoll(); renderEditor(); break;
      case 'fit-scale': if (roll?.track.instrument === 'drums') break; editNotes((n) => { n.pitch = fitPitch(n.pitch, true); }); break;
      case 'arpeggiate': {
        const sel = selected();
        if (!sel || sel.clip.type !== 'midi') break;
        const clip = sel.clip, g = ui.rollGrid;
        const idx = ui.selNotes.size ? Array.from(ui.selNotes) : clip.notes.map((_, i) => i);
        const chosen = idx.map((i) => clip.notes[i]).filter(Boolean), groups = new Map();
        chosen.forEach((n) => { const k = Math.round(n.start / 1e-3); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n); });
        const made = [], used = new Set();
        groups.forEach((chord) => {
          if (chord.length < 2) return;
          chord.sort((a, b) => a.pitch - b.pitch);
          const order = ui.arp === 'down' ? [...chord].reverse() : ui.arp === 'up-down' ? chord.concat(chord.slice(1, -1).reverse()) : chord;
          const span = Math.max(...chord.map((n) => n.duration)), steps = Math.max(1, Math.round(span / g));
          for (let i = 0; i < steps; i++) {
            const n = ui.arp === 'random' ? chord[Math.floor(Math.random() * chord.length)] : order[i % order.length];
            made.push({ pitch: n.pitch, start: chord[0].start + i * g, duration: g, velocity: n.velocity ?? 0.8 });
          }
          chord.forEach((n) => used.add(n));
        });
        if (!made.length) { status('Arpeggiate needs chords: notes that start together.'); break; }
        clip.notes = clip.notes.filter((n) => !used.has(n)).concat(made);
        sortNotes(clip); ui.selNotes.clear(); commitKeepRoll();
        status(`Arpeggiated ${groups.size} chord${groups.size === 1 ? '' : 's'} (${ui.arp}).`);
        break;
      }
      case 'humanize': editNotes((n) => {
        n.start = Math.max(0, n.start + (Math.random() - 0.5) * 0.04);
        n.velocity = clamp((n.velocity ?? 0.8) * (0.92 + Math.random() * 0.16), 0.05, 1);
      }); break;
      case 'transpose': {
        const by = Number(btn.dataset.by);
        const drums = roll && roll.track.instrument === 'drums';
        editNotes((n) => {
          if (drums) {
            const r = clamp(roll.rows.indexOf(n.pitch) - Math.sign(by), 0, roll.rows.length - 1);
            n.pitch = roll.rows[r];
          } else n.pitch = clamp(n.pitch + by, 21, 108);
        });
        break;
      }
      case 'roll-zoom-in': ui.rollPx = Math.min(320, ui.rollPx * 1.4); sizeRoll(); drawRoll(); break;
      case 'roll-zoom-out': ui.rollPx = Math.max(16, ui.rollPx / 1.4); sizeRoll(); drawRoll(); break;
      case 'normalize': {
        const sel = selected(), e2 = sel && buffers.get(sel.clip.bufferId);
        if (!e2) break;
        const { data, step, rate } = e2.peaks;
        let peak = 0;
        const a = Math.floor(sel.clip.offset * rate / step), b = Math.ceil((sel.clip.offset + sel.clip.duration) * rate / step);
        for (let i = a; i < b && i < data.length; i++) peak = Math.max(peak, data[i]);
        if (peak > 0) { sel.clip.gain = Math.min(8, 0.95 / peak); commit(); }
        break;
      }
      case 'stretch': case 'pitch': {
        const sel = selected(), e2 = sel && buffers.get(sel.clip.bufferId);
        if (!e2 || transport.recording) break;
        const host = btn.closest('.daw-group');
        const speed = clamp(Number(host.querySelector('[data-ed="speed"]')?.value) || 100, 25, 400);
        const semis = clamp(Number(host.querySelector('[data-ed="semis"]')?.value) || 0, -24, 24);
        const act = btn.dataset.act;
        if ((act === 'stretch' && speed === 100) || (act === 'pitch' && !semis)) { status(act === 'stretch' ? 'Set a speed other than 100% first.' : 'Set a pitch change in semitones first.'); break; }
        const clip = sel.clip, src = e2.buffer, sr = src.sampleRate;
        busy(act === 'stretch' ? 'Stretching the clip…' : 'Shifting the pitch…', async () => {
          await new Promise(r => setTimeout(r, 20));   // let the status paint first
          const a = Math.floor(clip.offset * sr), z = Math.min(src.length, Math.ceil((clip.offset + clip.duration) * sr));
          const parts = Array.from({ length: src.numberOfChannels }, (_, ch) => src.getChannelData(ch).subarray(a, z));
          const out = act === 'stretch' ? Stretch.stretchChannels(parts, 100 / speed, sr) : Stretch.pitchShiftChannels(parts, semis, sr);
          const buffer = new AudioBuffer({ length: out[0].length, numberOfChannels: out.length, sampleRate: sr });
          out.forEach((d, ch) => buffer.copyToChannel(d, ch));
          const label = act === 'stretch' ? `${speed}%` : `${semis > 0 ? '+' : ''}${semis} st`;
          clip.bufferId = addBuffer(buffer, `${e2.name} (${label})`, null, { sourceSampleRate: e2.sourceSampleRate, sourceKind: e2.sourceKind });
          clip.offset = 0; clip.duration = buffer.duration;
          commit();
          status(act === 'stretch' ? `Clip played at ${speed}% speed with the same pitch. Undo restores it.` : `Clip shifted ${label} with the same length. Undo restores it.`);
        });
        break;
      }
      case 'reverse': {
        const sel = selected(), e2 = sel && buffers.get(sel.clip.bufferId);
        if (!e2) break;
        const src = e2.buffer;
        const rev = new AudioBuffer({ length: src.length, numberOfChannels: src.numberOfChannels, sampleRate: src.sampleRate });
        for (let ch = 0; ch < src.numberOfChannels; ch++) rev.copyToChannel(src.getChannelData(ch).slice().reverse(), ch);
        sel.clip.bufferId = addBuffer(rev, e2.name + ' (reversed)', null, { sourceSampleRate: e2.sourceSampleRate, sourceKind: e2.sourceKind });
        sel.clip.offset = src.duration - sel.clip.offset - sel.clip.duration;
        commit();
        break;
      }
      default: break;
    }
  });

  function zoom(f) {
    fitSongWidth = false;
    const centreBeat = (R.scroll.scrollLeft + (R.scroll.clientWidth - HEAD_W) / 2) / ui.pxPerBeat;
    ui.pxPerBeat = clamp(ui.pxPerBeat * f, .25, 200);
    renderTracks();
    R.scroll.scrollLeft = centreBeat * ui.pxPerBeat - (R.scroll.clientWidth - HEAD_W) / 2;
    drawRuler();
  }

  let fitSongWidth = false;
  function fitSong(announce = true) {
    measureLayout();
    const end = Math.max(songEnd(), project.loop.on ? project.loop.end : 0, barBeats() * 4);
    const beats = Math.ceil(end / barBeats()) * barBeats();
    ui.pxPerBeat = clamp((R.scroll.clientWidth - HEAD_W - 24) / beats, 0.25, 200);
    fitSongWidth = true;
    R.scroll.scrollLeft = 0;
    renderTracks();
    if (announce) status('Song fitted to the timeline width. Use + or − to zoom.');
  }

  R.bpm.addEventListener('change', () => {
    if (transport.recording || finishingTake) { R.bpm.value=project.bpm;status('Finish the take before changing tempo.');return; }
    const v = clamp(Math.round(Number(R.bpm.value) || project.bpm), 40, 240);
    if (v === project.bpm) { R.bpm.value = v; return; }
    const pos = transport.playing ? beatAt(audio.ctx.currentTime) : null;
    project.bpm = v;
    commit();
    if (pos !== null && !transport.recording) play(Math.max(0, pos));
  });
  R.sig.addEventListener('change', () => {
    if (transport.recording || finishingTake) { R.sig.value=project.sig.join('/');status('Finish the take before changing meter.');return; }
    project.sig = R.sig.value.split('/').map(Number);
    commit();
  });
  R.master.addEventListener('input', () => { project.masterVolume = Number(R.master.value); applyMix(); });
  R.master.addEventListener('change', () => commit());
  R.name.addEventListener('change', () => { project.name = R.name.value.trim().slice(0, 60) || 'My Song'; commit(); });
  R.snap.addEventListener('change', () => { ui.snap = R.snap.value === 'bar' ? 'bar' : Number(R.snap.value); });
  R.file.addEventListener('change', () => importFiles(R.file.files));

  R.editor.addEventListener('change', (e) => {
    const sel = selected();
    if (!sel) return;
    const el = e.target;
    if (el.dataset.ed === 'name') { sel.clip.name = el.value.trim().slice(0, 40); commit(); }
    if (el.dataset.ed === 'grid') { ui.rollGrid = Number(el.value); ui.noteLen = Math.max(ui.rollGrid, snapTo(ui.noteLen, ui.rollGrid)); drawRoll(); }
    if (el.dataset.ed === 'gain') commit();
    if (el.dataset.ed === 'fadeIn' || el.dataset.ed === 'fadeOut') { sel.clip[el.dataset.ed] = clamp(Number(el.value) || 0, 0, sel.clip.duration / 2); commit(); }
    if (el.dataset.ed === 'keyroot' || el.dataset.ed === 'scale') {
      project.key = { root: 0, scale: 'chromatic', snap: false, ...(project.key || {}) };
      if (el.dataset.ed === 'keyroot') project.key.root = clamp(Number(el.value) || 0, 0, 11); else if (SCALES[el.value]) project.key.scale = el.value;
      commitKeepRoll();
    }
    if (el.dataset.ed === 'chord' && CHORDS[el.value]) ui.chord = el.value;
    if (el.dataset.ed === 'arp') ui.arp = el.value;
    if (el.dataset.ed === 'qstrength') ui.qStrength = clamp(Number(el.value) || 0, 0, 100);
    if (el.dataset.ed === 'swing') ui.swing = clamp(Number(el.value) || 0, 0, 100);
    if (el.dataset.ed === 'velocity') commitKeepRoll();
  });
  R.editor.addEventListener('input', (e) => {
    if (transport.recording || finishingTake) return;
    const sel = selected();
    if (!sel) return;
    const el = e.target;
    if (el.dataset.ed === 'gain') {
      sel.clip.gain = Number(el.value);
      const c = R.tracks.querySelector(`canvas[data-clip="${sel.clip.id}"]`);
      if (c) drawClipCanvas(c);
      drawBigWave(R.editor.querySelector('.daw-wave'), sel.clip);
    }
    if (el.dataset.ed === 'velocity') {
      const v = Number(el.value);
      const idx = ui.selNotes.size ? Array.from(ui.selNotes) : sel.clip.notes.map((_, i) => i);
      idx.forEach((i) => { if (sel.clip.notes[i]) sel.clip.notes[i].velocity = v; });
      drawRoll();
    }
  });

  R.scroll.addEventListener('scroll', drawRuler, { passive: true });
  // Rotating an iPhone/iPad, or resizing a window, can switch the header layout.
  let resizeFrame = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      const wasCompact = compactHeads;
      measureLayout();
      if (wasCompact !== compactHeads) renderTracks(); else drawRuler();
      if (ui.tab === 'play') renderPlay();
      drawRoll();
    });
  });
  // Native vertical resizing and fullscreen/view changes also resize the grid.
  // Observe the viewport only; rebuilding its contents must not trigger a loop.
  let timelineResizeFrame = 0;
  const timelineObserver = new ResizeObserver(() => {
    cancelAnimationFrame(timelineResizeFrame);
    timelineResizeFrame = requestAnimationFrame(() => {
      if (!R.scroll.clientWidth || !R.scroll.clientHeight) return;
      if (fitSongWidth) fitSong(false); else renderTracks();
    });
  });
  if (!quConsole) timelineObserver.observe(R.scroll);

  // ── Full-screen studio ───────────────────────────────────────────────────
  // CSS pins the studio over the page (works on iPhone, which has no element
  // fullscreen); where the Fullscreen API exists (iPad, desktop) it also hides
  // the browser's toolbars.
  const pillar = root.closest('.pillar-daw') || root;
  // Border handles stay outside the scrolling panels so they remain reachable.
  if (!quConsole) {
    const dock = root.querySelector('.daw-dock');
    const handles = ['tracks', 'panels', 'split'].map(kind => {
      const handle = document.createElement('div');
      handle.className = 'daw-resize-border';
      handle.dataset.resize = kind;
      handle.tabIndex = 0;
      handle.setAttribute('role', 'separator');
      handle.setAttribute('aria-label', kind === 'split' ? 'Resize split width' : `Resize ${kind} height`);
      handle.title = 'Drag to resize · arrow keys to adjust · double-click to reset';
      root.append(handle);
      return handle;
    });
    let borderFrame = 0;
    function positionBorders() {
      const box = root.getBoundingClientRect(), tracks = R.scroll.getBoundingClientRect(), panels = dock.getBoundingClientRect();
      const visibleTracks = !!R.scroll.clientHeight, visiblePanels = !!dock.clientHeight;
      const sideBySide = visibleTracks && visiblePanels && panels.left >= tracks.right - 2;
      handles.forEach(handle => {
        const kind = handle.dataset.resize, horizontal = kind === 'split';
        handle.hidden = horizontal ? !sideBySide : kind === 'tracks' ? !visibleTracks : !visiblePanels;
        if (handle.hidden) return;
        const target = kind === 'panels' ? panels : tracks;
        handle.setAttribute('aria-orientation', horizontal ? 'vertical' : 'horizontal');
        handle.setAttribute('aria-valuenow', Math.round(horizontal ? tracks.width : target.height));
        Object.assign(handle.style, {
          left: `${(horizontal ? tracks.right : target.left) - box.left + root.scrollLeft - (horizontal ? 5 : 0)}px`,
          top: `${(horizontal ? tracks.top : target.bottom) - box.top + root.scrollTop - (horizontal ? 0 : 5)}px`,
          width: horizontal ? '10px' : `${target.width}px`,
          height: horizontal ? `${tracks.height}px` : '10px',
          cursor: horizontal ? 'col-resize' : 'row-resize',
        });
      });
    }
    function queueBorders() {
      cancelAnimationFrame(borderFrame);
      borderFrame = requestAnimationFrame(positionBorders);
    }
    function resizePanel(kind, amount) {
      const target = kind === 'panels' ? dock : R.scroll;
      if (kind === 'split') {
        const total = root.clientWidth;
        const width = clamp(R.scroll.getBoundingClientRect().width + amount, Math.min(220, total * .3), total - Math.min(280, total * .3));
        root.style.gridTemplateColumns = `minmax(0, ${width}px) minmax(0, 1fr)`;
      } else if (pillar.classList.contains('is-studio')) {
        const rows = getComputedStyle(root).gridTemplateRows.split(' ');
        const row = Number(getComputedStyle(target).gridRowStart) - 1;
        if (row >= 0 && row < rows.length) rows[row] = `${clamp(target.clientHeight + amount, 120, innerHeight * .75)}px`;
        root.style.gridTemplateRows = rows.join(' ');
      } else {
        target.style.height = `${clamp(target.clientHeight + amount, 140, innerHeight * .85)}px`;
        target.classList.add('has-custom-height');
      }
      queueBorders();
    }
    handles.forEach(handle => {
      const kind = handle.dataset.resize;
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
        let last = kind === 'split' ? event.clientX : event.clientY;
        const move = e => {
          const next = kind === 'split' ? e.clientX : e.clientY;
          resizePanel(kind, next - last); last = next;
        };
        const finish = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('lostpointercapture', finish); root.classList.remove('is-resizing-panels'); };
        root.classList.add('is-resizing-panels');
        handle.addEventListener('pointermove', move);
        handle.addEventListener('lostpointercapture', finish);
      });
      handle.addEventListener('keydown', event => {
        const delta = kind === 'split' ? { ArrowLeft: -20, ArrowRight: 20 } : { ArrowUp: -20, ArrowDown: 20 };
        if (delta[event.key]) { event.preventDefault(); resizePanel(kind, delta[event.key]); }
      });
      handle.addEventListener('dblclick', () => {
        root.style.removeProperty(kind === 'split' ? 'grid-template-columns' : 'grid-template-rows');
        const target = kind === 'panels' ? dock : R.scroll;
        target.style.removeProperty('height'); target.classList.remove('has-custom-height'); queueBorders();
      });
    });
    const borderObserver = new ResizeObserver(queueBorders);
    [root, R.scroll, dock].forEach(element => borderObserver.observe(element));
    new MutationObserver(() => {
      root.style.removeProperty('grid-template-columns');
      root.style.removeProperty('grid-template-rows');
      queueBorders();
    }).observe(root, { attributes: true, attributeFilter: ['data-view'] });
    const resetPanelGrid = () => {
      root.style.removeProperty('grid-template-columns'); root.style.removeProperty('grid-template-rows'); queueBorders();
    };
    new MutationObserver(resetPanelGrid).observe(pillar, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', resetPanelGrid);
  }
  let realFullscreen = false;
  function studioOn() { return pillar.classList.contains('is-studio'); }
  function toggleStudio() {
    const on = !studioOn();
    commandStrip.querySelectorAll(':scope > details[open]').forEach(details => { details.open = false; });
    closeMenus();
    pillar.classList.toggle('is-studio', on);
    document.documentElement.classList.toggle('daw-studio-open', on);
    root.querySelector('[data-act="studio"]').setAttribute('aria-pressed', String(on));
    root.querySelector('[data-act="studio"]').setAttribute('aria-label', on ? 'Leave full-screen studio' : 'Full-screen studio');
    root.querySelector('[data-act="studio"] span').textContent = on ? 'Exit' : 'Expand';
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (on && !fsEl) {
      const req = pillar.requestFullscreen || pillar.webkitRequestFullscreen;
      if (req) {
        try {
          const p = req.call(pillar);
          realFullscreen = true;
          if (p && p.catch) p.catch(() => { realFullscreen = false; });
        } catch (_e) { realFullscreen = false; }
      }
    } else if (!on && fsEl && realFullscreen) {
      realFullscreen = false;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) { try { const p = exit.call(document); if (p && p.catch) p.catch(() => {}); } catch (_e) { /* already out */ } }
    }
    if (!on) pillar.scrollIntoView({ block: 'start' });
    requestAnimationFrame(() => { renderTracks(); renderDock(); drawRoll(); });
  }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((type) => document.addEventListener(type, () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fsEl && realFullscreen) { realFullscreen = false; if (studioOn()) toggleStudio(); }
  }));

  // Drag and drop files
  let dragDepth = 0;
  root.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
    e.preventDefault();
    dragDepth++;
    root.classList.add('is-dropping');
  });
  root.addEventListener('dragover', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types).includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  root.addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; root.classList.remove('is-dropping'); } });
  root.addEventListener('drop', (e) => {
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    dragDepth = 0;
    root.classList.remove('is-dropping');
    const overTimeline = e.target.closest && e.target.closest('.daw-lane');
    const at = overTimeline ? snapTo(Math.max(0, beatFromClientX(e.clientX)), snapGrid() || 1) : ui.playhead;
    importFiles(e.dataTransfer.files, at);
  });

  // Keyboard shortcuts — only while focus is inside the studio, and never over
  // letter keys, which stay free for the QWERTY piano.
  root.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = t.isContentEditable || t.closest('input, textarea, select, [role="slider"]');
    const mod = e.ctrlKey || e.metaKey;
    if (e.key === 'Escape') {
      const disclosure = t.closest('.daw-command-strip > details[open]');
      if (root.querySelector('.daw-menu:not([hidden])')) closeMenus(true);
      else if (disclosure) {
        disclosure.open = false;
        disclosure.querySelector('summary').focus();
      } else if (studioOn()) {
        toggleStudio();
        root.querySelector('[data-act="studio"]').focus({ preventScroll: true });
      }
      return;
    }
    if (typing) return;
    if (e.code === 'Space' && !t.closest('button, input, summary, a, [role="slider"]')) {
      e.preventDefault(); e.stopPropagation(); if (!e.repeat) togglePlay(); return;
    }
    if (mod && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); e.stopPropagation(); toggleStudio(); return; }
    if (!quConsole && e.shiftKey && !mod && !e.altKey) {
      const viewByCode = { Digit1: 'tracks', Digit2: 'channels', Digit3: 'split', Digit4: 'instrument' }[e.code];
      if (viewByCode) {
        e.preventDefault(); e.stopPropagation(); silenceLive(); setWorkspaceView(viewByCode);
        requestAnimationFrame(() => { renderTracks(); if (ui.tab === 'edit') { sizeRoll(); drawRoll(); } });
        return;
      }
    }
    if (!mod && !e.altKey && !e.shiftKey && !t.closest('button, input, summary, a, select, [role="slider"]')) {
      if (e.key === '[') { e.preventDefault(); zoom(1 / 1.4); return; }
      if (e.key === ']') { e.preventDefault(); zoom(1.4); return; }
    }
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopPropagation(); e.shiftKey ? redo() : undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); e.stopPropagation(); redo(); return; }
    if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); e.stopPropagation(); duplicateClip(); return; }
    if (mod && e.key.toLowerCase() === 'e') { e.preventDefault(); e.stopPropagation(); splitClip(); return; }
    if (e.key === 'Home') { e.preventDefault(); if (!transport.recording) setPlayhead(0); return; }
    const inRoll = roll && t === roll.scroll;
    if (inRoll && mod && e.key.toLowerCase() === 'a') {
      e.preventDefault(); e.stopPropagation();
      ui.selNotes = new Set(roll.clip.notes.map((_, i) => i));
      drawRoll();
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (t.matches('input')) return;
      e.preventDefault();
      if (inRoll && ui.selNotes.size) {
        roll.clip.notes = roll.clip.notes.filter((_, i) => !ui.selNotes.has(i));
        ui.selNotes.clear();
        commitKeepRoll();
      } else if (ui.selClip) deleteClip();
      return;
    }
    if (inRoll && ui.selNotes.size && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault(); e.stopPropagation();
      const drums = roll.track.instrument === 'drums';
      const oct = e.shiftKey ? 12 : 1;
      editNotes((n) => {
        if (e.key === 'ArrowLeft') n.start = Math.max(0, n.start - ui.rollGrid);
        else if (e.key === 'ArrowRight') n.start += ui.rollGrid;
        else if (drums) {
          const r = clamp(roll.rows.indexOf(n.pitch) + (e.key === 'ArrowUp' ? -1 : 1), 0, roll.rows.length - 1);
          n.pitch = roll.rows[r];
        } else n.pitch = clamp(n.pitch + (e.key === 'ArrowUp' ? oct : -oct), 21, 108);
      });
    }
  });

  // ── Animation: playhead, meters ──────────────────────────────────────────
  const stripData = new Float32Array(512);
  let micMeterData;
  let nextPlayheadFrame = 0, nextMeterFrame = 0;

  // Carry the scheduled deadline forward to avoid dropping to half speed
  // when the display's frame interval jitters around the target interval.
  function nextVisualFrame(now, deadline, fps) {
    const interval = 1000 / fps;
    return deadline + interval > now ? deadline + interval : now + interval;
  }

  // Channel console meters: post-fader LED ladder, plus SIG / PEAK lamps on the preamp.
  const LADDER_DB = [-48, -42, -36, -30, -24, -20, -16, -12, -9, -6, -4, -2, -1, 0];
  const consoleMeter = { data: new Float32Array(512), level: 0, peakUntil: 0 };
  const peakOf = (analyser) => { analyser.getFloatTimeDomainData(consoleMeter.data); let p = 0; for (let i = 0; i < consoleMeter.data.length; i++) p = Math.max(p, Math.abs(consoleMeter.data[i])); return p; };
  function updateConsoleMeters() {
    const host = $('tools'), ladder = host.querySelector('[data-ladder]');
    if (!ladder) return;
    const s = audio.mix.strips.get(ladder.dataset.ladder);
    if (!s || !s.meter) return;
    const peak = peakOf(s.meter);
    consoleMeter.level = Math.max(peak, consoleMeter.level * 0.9);
    const db = consoleMeter.level > 0.00001 ? 20 * Math.log10(consoleMeter.level) : -99;
    ladder.querySelectorAll('i').forEach((seg, i) => seg.classList.toggle('is-lit', db > LADDER_DB[i]));
    if (s.preMeter) {
      const pre = peakOf(s.preMeter), now = performance.now();
      if (pre > 0.89) consoleMeter.peakUntil = now + 700;
      host.querySelector('[data-led="sig"]')?.classList.toggle('is-lit', pre > 0.01);
      host.querySelector('[data-led="peak"]')?.classList.toggle('is-lit', now < consoleMeter.peakUntil);
    }
  }
  const analysisBufs = {};
  function drawAnalysis() {
    const spec = R.mixer.querySelector('[data-spectrum]'), st = R.mixer.querySelector('[data-stereo]');
    if (!spec || !audio.spec) return;
    const pal = canvasPalette();
    const g = spec.getContext('2d'), W = spec.width, H = spec.height, sr = audio.ctx.sampleRate;
    const bins = analysisBufs.spec ||= new Float32Array(audio.spec.frequencyBinCount);
    audio.spec.getFloatFrequencyData(bins);
    g.fillStyle = pal.specBg; g.fillRect(0, 0, W, H);
    g.strokeStyle = pal.specGrid; g.fillStyle = pal.specText; g.font = '10px system-ui, sans-serif';
    const xOf = (f) => Math.log10(f / 20) / 3 * W;
    [50, 100, 200, 500, 1000, 2000, 5000, 10000].forEach((f) => { const x = xOf(f); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.fillText(f >= 1000 ? f / 1000 + 'k' : String(f), x + 2, H - 3); });
    g.beginPath(); g.strokeStyle = pal.specLine; g.lineWidth = 1.5;
    for (let x = 0; x < W; x++) {
      const f = 20 * Math.pow(10, 3 * x / W), i = Math.min(bins.length - 1, Math.round(f / (sr / 2) * bins.length));
      const y = H - Math.max(0, Math.min(H, (bins[i] + 100) / 90 * H));
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke(); g.lineWidth = 1;
    if (!st || !audio.anL) return;
    const L = analysisBufs.L ||= new Float32Array(audio.anL.fftSize), Rr = analysisBufs.R ||= new Float32Array(audio.anR.fftSize);
    audio.anL.getFloatTimeDomainData(L); audio.anR.getFloatTimeDomainData(Rr);
    const s2 = st.getContext('2d'), S = st.width;
    s2.fillStyle = pal.stereoBg; s2.fillRect(0, 0, S, S);
    s2.strokeStyle = pal.specGrid; s2.beginPath(); s2.moveTo(S / 2, 0); s2.lineTo(S / 2, S); s2.moveTo(0, S / 2); s2.lineTo(S, S / 2); s2.stroke();
    s2.fillStyle = pal.stereoDot;
    let lr = 0, ll = 0, rr = 0;
    for (let i = 0; i < L.length; i++) {
      lr += L[i] * Rr[i]; ll += L[i] * L[i]; rr += Rr[i] * Rr[i];
      if (i % 2) continue;
      // Goniometer: mid up, side across.
      const m = (L[i] + Rr[i]) * 0.7071, sd = (Rr[i] - L[i]) * 0.7071;
      s2.fillRect(S / 2 + sd * S * 0.45, S / 2 - m * S * 0.45, 1.2, 1.2);
    }
    const out = R.mixer.querySelector('[data-correlation]');
    if (out) out.textContent = ll > 1e-9 && rr > 1e-9 ? (lr / Math.sqrt(ll * rr)).toFixed(2) : '—';
  }

  function frame(now) {
    if (window.SimKit) SimKit.frame(root, frame); else requestAnimationFrame(frame);
    if (document.hidden) return;
    if (transport.playing && audio.ctx && now + 0.5 >= nextPlayheadFrame) {
      nextPlayheadFrame = nextVisualFrame(now, nextPlayheadFrame, 60);
      const beat = beatAt(audio.ctx.currentTime - (audio.ctx.outputLatency || 0));
      ui.playhead = beat;
      updateLcd();
      if (playheadEl) {
        drawPlayhead();
        if (transport.recording && performance.now() - liveTake.lastDraw > 80) { drawLiveTake(); liveTake.lastDraw = performance.now(); }
        if (ui.follow && beat >= 0) {
          const x = beat * ui.pxPerBeat, view = R.scroll.clientWidth - HEAD_W;
          if (x > R.scroll.scrollLeft + view - 40 || x < R.scroll.scrollLeft) R.scroll.scrollLeft = Math.max(0, x - 40);
        }
      }
      if (beat + Math.max(0, R.scroll.clientWidth - HEAD_W) / ui.pxPerBeat > timelineBeats() - barBeats() * 2) {
        // Only the width changes: don't rebuild every row and redraw every waveform mid-take.
        setTimelineVars();
        drawRuler();
      }
    }
    // Meter and analyser work should not scale with a 120 Hz display.
    if (now + 0.5 < nextMeterFrame) return;
    nextMeterFrame = nextVisualFrame(now, nextMeterFrame, 30);
    if (audio.meter) {
      audio.meter.getFloatTimeDomainData(audio.meterData);
      let peak = 0;
      for (let i = 0; i < audio.meterData.length; i++) peak = Math.max(peak, Math.abs(audio.meterData[i]));
      R.meter.style.transform = `scaleX(${Math.min(1, peak)})`;
      R.meter.classList.toggle('is-hot', peak > 0.98);
      if (ui.tab === 'mix') {
        drawAnalysis();
        R.mixer.querySelectorAll('[data-strip-meter]').forEach((el) => {
          const id = el.dataset.stripMeter;
          let level = peak;
          if (id !== 'master') {
            const s = audio.mix.strips.get(id);
            level = 0;
            if (s && s.meter) {
              s.meter.getFloatTimeDomainData(stripData);
              for (let i = 0; i < stripData.length; i++) level = Math.max(level, Math.abs(stripData[i]));
            }
          }
          el.style.transform = `scaleX(${Math.min(1, level)})`;
          el.classList.toggle('is-hot', level > 0.98);
        });
      }
    }
    if (ui.tab === 'tools' && audio.mix) updateConsoleMeters();
    if (ui.tab === 'tools' || ui.tab === 'fx') {
      const track = ui.tab === 'fx' ? findTrack(effectsTrack) : channelTarget();
      const host = ui.tab === 'fx' ? $('effects') : $('tools'), instances = audio.mix?.strips.get(track?.id)?.effects;
      window.MusicLabCompressor?.draw(host, track, instances);
      window.MusicLabReverb?.draw(host, track, instances);
      window.MusicHardwareVst?.draw(host, track, instances);
    }
    drawChannelEQ();
    if (mic.analyser) {
      const el = root.querySelector('[data-ref="mic"]');
      const inputMeter = $('input-meter');
      if (el || inputMeter) {
        if (micMeterData?.length !== mic.analyser.fftSize) micMeterData = new Float32Array(mic.analyser.fftSize);
        const d = micMeterData;
        mic.analyser.getFloatTimeDomainData(d);
        let peak = 0;
        for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
        const level = Math.min(1, peak * 1.5);
        if (el) el.style.transform = `scaleX(${level})`;
        if (inputMeter) inputMeter.style.transform = `scaleX(${level})`;
        $('input-level')?.setAttribute('aria-valuenow', String(Math.round(level * 100)));
      }
    }
  }

  // ── Public API (used by music-lab.js) ────────────────────────────────────
  // Step sequencer → Track Studio: drops the current 16-step pattern on a drum track.
  function addDrumPattern(names, grid, bpm) {
    if (transport.recording || finishingTake) { status('Finish the take before adding a drum pattern.'); return; }
    let track = findTrack(ui.selTrack);
    if (!track || track.instrument !== 'drums') track = project.tracks.find((t) => t.instrument === 'drums');
    if (!track) track = addTrack('instrument', 'drums');
    if (!project.tracks.some((t) => t.clips.length) && bpm) project.bpm = bpm;
    const start = floorTo(ui.playhead, barBeats());
    const notes = [];
    grid.forEach((row, r) => row.forEach((on, step) => {
      if (!on) return;
      const voice = (window.DrumEngine && window.DrumEngine.aliases[names[r]]) || names[r];
      notes.push({ pitch: IO.DRUM_KEYS[voice] || IO.DRUM_KEYS.perc, start: step * 0.25, duration: 0.25, velocity: step % 4 === 0 ? 0.9 : 0.75 });
    }));
    const clip = newMidiClip(track, start, Math.max(barBeats(), Math.ceil(grid[0].length * 0.25 / barBeats()) * barBeats()));
    clip.name = 'Beat';
    clip.notes = notes.sort((a, b) => a.start - b.start);
    select(track.id, clip.id);
    commit();
    status(`Added the sequencer pattern to “${track.name}” at bar ${Math.round(start / barBeats()) + 1}. Duplicate it (Ctrl/⌘+D) to fill more bars.`);
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // A take keeps running when the window loses focus or the tab is hidden: the scheduler
  // is on a Worker clock and the recorder is an AudioWorklet, so neither is throttled.
  // Without a Worker (fallback timer) a hidden tab would starve the scheduler, so stop then.
  const clockIsThrottled = () => !ticker?.worker;
  window.addEventListener('blur', () => { silenceLive(); if (transport.recording && clockIsThrottled()) pause(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      silenceLive();
      if (transport.playing && (!transport.recording || clockIsThrottled())) pause();
      runSave();   // the tab may never come back: write pending edits now
    }
  });
  window.addEventListener('pagehide', () => { runSave(); });

  window.MusicDaw = { patchState() {
      return { tracks: project.tracks.map(t => ({ id: t.id, name: t.name, kind: t.kind, armed: t.armed, ready: hasInstrumentExperience(t), main: t.patchMain !== false, sends: [...(t.sends || [0, 0])],
        instrument: INSTRUMENTS[t.instrument] || 'Audio recorder', tools:[...(t.tools || [])], inserts:(t.effects || []).map((e,index) => ({index,type:e.type,name:window.AudioEffects.registry[e.type]?.name || e.type,bypass:!!e.bypass})), native:(t.pluginChain || []).filter(p => p.format === 'native' || p.format === 'wam').map(p => ({name:p.name,format:p.format})) })),
        returns: (project.returns || []).map(r => r.name), connections:project.patchConnections || [],
        devices:Object.entries(window.AudioEffects.registry).map(([type,def]) => ({type,name:def.name,controls:def.controls,params:window.AudioEffects.parameters(type,project.patchParameters?.[type])})),
        native:vstState.plugins.map(p => ({name:p.name,format:p.format})),
        routingError:window.MusicPatchRouting?.validate(project.patchConnections || [],project.tracks,Object.keys(window.AudioEffects.registry)) || '' };
    },
    patchParameter(type,key,value) {
      if (transport.recording || finishingTake) return 'Stop recording before changing rack settings.';
      const def = window.AudioEffects.registry[type]; if (!def?.controls.some(c => c.key === key)) return 'Unknown processor control.';
      project.patchParameters ||= {}; project.patchParameters[type] = window.AudioEffects.parameters(type,{...project.patchParameters[type],[key]:Number(value)});
      commit(); return def.name + ' updated.';
    },
    patch(source, destination, connected) {
      if (transport.recording || finishingTake) return 'Stop recording before changing patches.';
      const connections = project.patchConnections || [];
      const t = findTrack(source === 'midi' ? destination : source);
      if (source !== 'midi' && !(t && ['main','aux0','aux1'].includes(destination))) {
        const next = connections.filter(e => (e.from !== source || e.to !== destination) && !(connected && e.to === destination && !['main','aux0','aux1'].includes(destination) && !destination.endsWith('@input')));
        if (connected) next.push({from:source,to:destination});
        const error = window.MusicPatchRouting.validate(next,project.tracks,Object.keys(window.AudioEffects.registry));
        if (error) return error;
        project.patchConnections = next; commit(); return connected ? 'Cable connected. Processor and insert routes are live.' : 'Cable unplugged. Normalled paths restore automatically.';
      }
      if (!t) return 'That channel is no longer available.';
      if (source === 'midi') {
        if (t.kind !== 'instrument' || !hasInstrumentExperience(t)) return 'Add an instrument experience to this channel first.';
        silenceLive(); setArmed(t, connected); return connected ? 'MIDI patched to ' + t.name + '. Channel armed; Record starts a take.' : 'MIDI unplugged. Channel disarmed.';
      }
      const proposed = project.tracks.map(track => track === t ? { ...track, patchMain:destination === 'main' ? connected : track.patchMain, sends:destination.startsWith('aux') ? [0,1].map(i => destination === 'aux'+i ? (connected ? .25 : 0) : track.sends?.[i] || 0) : track.sends } : track);
      const error = window.MusicPatchRouting.validate(connections,proposed,Object.keys(window.AudioEffects.registry));
      if (error) return error;
      if (destination === 'main') t.patchMain = connected;
      else if (destination === 'aux0' || destination === 'aux1') { t.sends ||= [0, 0]; t.sends[Number(destination.slice(-1))] = connected ? 0.25 : 0; }
      else return 'Incompatible patch: choose an audio input.';
      commit(); return connected ? 'Audio patched. New effects sends start at 25%; adjust them in the mixer.' : 'Audio cable removed.';
    }, noteOn, noteOff, controlChange, pitchBend, drumPad, addDrumPattern, allNotesOff(){stopExperiences();silenceLive();}, keyboardBase(){const t=armedTrack();return (Number(t?.experienceState?.keyboard?.octave??4)+1)*12;} };

  // iOS only lets audio start inside a touch, so wake (or create) the shared
  // context on the first touch in the studio, before any button handler runs.
  root.addEventListener('pointerdown', () => {
    if (!audio.ctx || audio.ctx.state !== 'running') ctx();
  }, { capture: true });

  document.querySelectorAll('[data-studio-link]').forEach(link => link.addEventListener('click', async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    if (transport.recording || finishingTake) { status('Stop recording before switching workspaces.'); return; }
    pause();
    await runSave();
    if (saveFailing) { status('Save failed. Export your project before switching workspaces.'); return; }
    location.assign(link.href);
  }));

  // ── Boot ─────────────────────────────────────────────────────────────────
  (async () => {
    let restored = false;
    try { restored = await loadAutosave(); } catch (_e) { restored = false; }
    const prev = snapshot(), shared = await openShareLink();
    if (shared) history.undo.push(prev);
    history.last = snapshot();
    render();
    refreshAudioHealth();
    if (shared) { status(`Opened the shared song “${project.name}”. It is now saved in this browser; Undo returns to your previous song.`); scheduleSave(); requestAnimationFrame(frame); return; }
    status(restored ? `Welcome back — “${project.name}” was restored from this browser.` : (quConsole ? 'Click ＋ Soundcheck band in the fader bank or press Play to audition tracks, use SEL for EQ/compression, and switch FADERS between Main LR and FX sends.' : 'Choose Add & play to start an instrument, or Connect MIDI keyboard for your USB keyboard. Press Record when you are ready to keep a take.'));
    requestAnimationFrame(frame);
  })();
})();
