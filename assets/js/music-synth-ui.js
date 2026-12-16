/* Hardware synthesizer UI for Music Lab (Channel & Play tabs).
 * Renders vintage faceplates, rotary knobs, vertical faders, backlit LCD preset
 * management, Patch-20 CV patchbay cords, and Play-tab performance wheels + keybed. */
(function (root) {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));

  const CABLE_COLORS = ['#f59e0b', '#38bdf8', '#ef4444', '#4ade80', '#c084fc', '#fb7185', '#facc15', '#2dd4bf'];
  const CATEGORIES = ['Custom', 'Lead', 'Bass', 'Pad', 'Keys', 'Pluck', 'Brass', 'Bell', 'Arp', 'FX'];
  const CLASSIC_WAVES = ['sine', 'triangle', 'sawtooth', 'square'];
  const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const noteName = (pitch) => NOTE_NAMES[pitch % 12] + (Math.floor(pitch / 12) - 1);

  const fmtControlValue = (c, v) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return String(v ?? '');
    if (c.unit === 'Hz') return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, '')} kHz` : `${Math.round(n)} Hz`;
    if (c.unit === '' && c.min === 0 && c.max === 1) return `${Math.round(n * 100)}%`;
    const dec = (String(c.step || '').split('.')[1] || '').length;
    return `${n.toFixed(Math.min(2, dec))}${c.unit ? ' ' + c.unit : ''}`;
  };

  const ENGINE_LAYOUTS = {
    'analog-mono': {
      deck: 'mono',
      sections: [
        { title: 'Oscillators', keys: ['osc1Wave', 'osc2Wave', 'osc2Semi', 'osc2Detune', 'oscMix', 'subLevel', 'noiseLevel'], pairSelects: true },
        { title: '24dB Ladder Filter', keys: ['cutoff', 'resonance', 'drive', 'filterEnvAmt', 'filterDecay', 'keyTrack'] },
        { title: 'Contour & Out', keys: ['attack', 'decay', 'sustain', 'release', 'glide', 'level'] },
      ],
    },
    'vintage-poly': {
      deck: 'poly',
      sections: [
        { title: 'DCO', keys: ['sawLevel', 'pulseLevel', 'pulseWidth', 'subLevel', 'detune'] },
        { title: 'HPF / VCF', keys: ['hpf', 'cutoff', 'resonance', 'filterEnvAmt', 'filterDecay'] },
        { title: 'LFO & Chorus', keys: ['chorus', 'lfoRate', 'lfoPitch', 'lfoPwm', 'lfoCutoff'], headerControl: 'chorus' },
        { title: 'Env & Out', keys: ['attack', 'decay', 'sustain', 'release', 'level'] },
      ],
    },
    'retro-fm': {
      deck: 'fm',
      sections: [
        { title: 'Algo & Operators', keys: ['algorithm', 'ratio2', 'ratio3', 'index2', 'index3', 'detune'] },
        { title: 'Modulation & Tone', keys: ['modDecay2', 'modDecay3', 'modSustain', 'brightness', 'velToIndex'] },
        { title: 'Amp Envelope', keys: ['attack', 'decay', 'sustain', 'release', 'level'] },
      ],
    },
    chiptune: {
      deck: 'chip',
      sections: [
        { title: 'Chip & Arp', keys: ['channel', 'arpMode'] },
        { title: 'Pitch & Tone', keys: ['arpRate', 'pitchSweep', 'sweepTime', 'vibratoDepth', 'vibratoRate', 'crunch'] },
        { title: 'Filter & Amp', keys: ['cutoff', 'attack', 'decay', 'sustain', 'release', 'level'] },
      ],
    },
    'semi-modular': {
      deck: 'modular',
      sections: [
        { title: 'VCO & Shaper', keys: ['vco1Wave', 'vco2Wave', 'vco2Ratio', 'vcoMix', 'noiseLevel', 'fold', 'ringMod'] },
        { title: 'VCF & LFO', keys: ['filterMode', 'lfoWave', 'cutoff', 'resonance', 'lfoRate', 'modAttack', 'modDecay'] },
        { title: 'Amp Env', keys: ['attack', 'decay', 'sustain', 'release', 'level'] },
      ],
    },
  };

  function mount(host, track, api = {}, options = {}) {
    const Engines = root.MusicSynthEngines;
    const Presets = root.MusicSynthPresets;
    const Controls = root.MusicDawControls;
    if (!Engines || !Presets) return { dispose() {} };

    const mode = options.mode === 'play' ? 'play' : 'channel';
    const controller = new AbortController();
    const { signal } = controller;
    let disposed = false;
    let armedSource = null;
    let armedTarget = null;
    let inlineSaveMode = null; // null | 'saveas' | 'rename'
    let resizeObs = null;
    let cableRaf = 0;

    if (!track.experienceState || typeof track.experienceState !== 'object' || Array.isArray(track.experienceState)) {
      track.experienceState = {};
    }
    if (!track.experienceState.synthlab || typeof track.experienceState.synthlab !== 'object' || Array.isArray(track.experienceState.synthlab)) {
      track.experienceState.synthlab = {};
    }
    const state = track.experienceState.synthlab;

    // Initialize default engine when absent:
    // - Specific engine on track.instrument or options.defaultEngine -> load its 1st factory preset
    // - 'synth' in Play mode -> load analog-mono's 1st factory preset
    // - 'synth' in Channel mode -> preserve 'classic' compatibility unless user switches engine
    if (!state.engine) {
      const seedEngine = Engines.has(options.defaultEngine)
        ? options.defaultEngine
        : Engines.has(track.instrument)
          ? track.instrument
          : (mode === 'play' ? 'analog-mono' : 'classic');
      if (seedEngine !== 'classic') {
        const firstPreset = Engines.factoryPresets(seedEngine)[0] || Presets.initPatch(seedEngine);
        Presets.applyToState(state, firstPreset);
      } else {
        state.engine = 'classic';
        state.wave = CLASSIC_WAVES.includes(state.wave) ? state.wave : 'sawtooth';
        state.attack = Number.isFinite(Number(state.attack)) ? Math.max(0.002, Math.min(3, Number(state.attack))) : 0.008;
        state.decay = Number.isFinite(Number(state.decay)) ? Math.max(0.02, Math.min(4, Number(state.decay))) : 0.3;
        state.sustain = Number.isFinite(Number(state.sustain)) ? Math.max(0, Math.min(1, Number(state.sustain))) : 0.7;
        state.release = Number.isFinite(Number(state.release)) ? Math.max(0.02, Math.min(5, Number(state.release))) : 0.16;
        state.level = Number.isFinite(Number(state.level)) ? Math.max(0, Math.min(1, Number(state.level))) : 1;
        if (typeof state.oscToVca !== 'boolean') state.oscToVca = true;
        if (typeof state.vcaToChannel !== 'boolean') state.vcaToChannel = true;
      }
    }

    const activeEngineId = () => (Engines.has(state.engine) ? state.engine : 'classic');
    const isLocked = () => typeof api.canConfigure === 'function' && !api.canConfigure();

    const engineMeta = (id) => {
      if (id === 'classic') {
        return {
          id: 'classic',
          name: 'Classic Synth Lab',
          shortName: 'Classic',
          badge: 'LAB VCA',
          faceplate: 'classic',
          controls: [],
        };
      }
      return Engines.list().find((e) => e.id === id) || Engines.list()[0];
    };

    const userPresetsForEngine = (id) => Presets.list({ engine: id, source: 'user' });
    const isCurrentUserPreset = () => Boolean(state.presetId && userPresetsForEngine(activeEngineId()).some((p) => p.id === state.presetId));

    const markDirty = () => {
      state.dirty = true;
      const dirtyBadge = host.querySelector('[data-synth-dirty]');
      if (dirtyBadge) dirtyBadge.hidden = false;
    };

    const commitLive = () => {
      api.liveUpdate?.();
    };

    const commitQuiet = () => {
      if (typeof api.commitQuiet === 'function') api.commitQuiet();
      else api.store?.();
    };

    function switchEngine(nextId) {
      if (isLocked()) return;
      const current = activeEngineId();
      if (current === nextId) return;
      armedSource = null;
      armedTarget = null;
      inlineSaveMode = null;
      if (nextId === 'classic') {
        Presets.applyToState(state, Presets.initPatch('classic'));
        api.setSynthEngine?.('synth');
      } else {
        const first = Engines.factoryPresets(nextId)[0] || Presets.initPatch(nextId);
        Presets.applyToState(state, first);
        api.setSynthEngine?.(nextId);
      }
      render();
      commitLive();
      commitQuiet();
    }

    function loadPresetById(id) {
      if (isLocked()) return;
      const preset = Presets.get(id);
      if (!preset) return;
      armedSource = null;
      armedTarget = null;
      Presets.applyToState(state, preset);
      if (preset.engine !== 'classic') api.setSynthEngine?.(preset.engine);
      else api.setSynthEngine?.('synth');
      render();
      commitLive();
      commitQuiet();
    }

    function renderClassicBody() {
      const wave = CLASSIC_WAVES.includes(state.wave) ? state.wave : 'sawtooth';
      const aVal = Number(state.attack ?? 0.008);
      const dVal = Number(state.decay ?? 0.3);
      const sVal = Number(state.sustain ?? 0.7);
      const rVal = Number(state.release ?? 0.16);
      const lVal = Number(state.level ?? 1);
      const oscOn = state.oscToVca !== false;
      const vcaOn = state.vcaToChannel !== false;
      const shape = (x) => (wave === 'sine' ? Math.sin(x * 2 * Math.PI) : wave === 'square' ? (x % 1 < 0.5 ? 1 : -1) : wave === 'sawtooth' ? 2 * (x % 1) - 1 : 1 - 4 * Math.abs((x % 1) - 0.5));
      const path = Array.from({ length: 241 }, (_, i) => `${i ? 'L' : 'M'}${10 + i * 1.65},${45 - shape(i / 48) * 30}`).join(' ');
      const total = aVal + dVal + 1 + rVal;
      const aX = 10 + 395 * aVal / total;
      const dX = aX + 395 * dVal / total;
      const hX = dX + 395 / total;

      return `
        <div class="hw-module">
          <div class="hw-module-head"><span>Classic Oscillator &amp; VCA</span></div>
          <div class="daw-group">
            <label class="daw-field">Oscillator waveform
              <select aria-label="Oscillator waveform" data-classic-wave>
                ${CLASSIC_WAVES.map((w) => `<option value="${w}"${w === wave ? ' selected' : ''}>${w}</option>`).join('')}
              </select>
            </label>
            <button type="button" class="daw-btn daw-toggle" data-experience-config data-classic-wire="oscToVca" aria-pressed="${oscOn}">Oscillator → VCA</button>
            <button type="button" class="daw-btn daw-toggle" data-experience-config data-classic-wire="vcaToChannel" aria-pressed="${vcaOn}">VCA → channel</button>
          </div>
          ${(!oscOn || !vcaOn) ? '<p class="daw-note">Patch disconnected: this synth is silent. Recorded MIDI notes are kept; reconnect to hear them.</p>' : ''}
          <div class="daw-envelope">
            <svg viewBox="0 0 420 90" role="img" aria-label="Illustration of the ${esc(wave)} oscillator waveform, not a live oscilloscope">
              <path d="M10 45 H406" stroke="currentColor"/><path d="${path}" fill="none" stroke="#7dd3fc" stroke-width="2"/>
            </svg>
          </div>
          <div class="daw-experience-fields">
            ${[
              ['level', 'VCA level', 0, 1, 0.05, lVal],
              ['attack', 'Attack (seconds)', 0.002, 3, 0.01, aVal],
              ['decay', 'Decay (seconds)', 0.02, 4, 0.01, dVal],
              ['sustain', 'Sustain level', 0, 1, 0.05, sVal],
              ['release', 'Release (seconds)', 0.02, 5, 0.01, rVal],
            ].map(([key, label, min, max, step, val]) => `
              <label class="daw-field">${label}
                <input type="number" data-experience-param="${key}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${val}">
              </label>
            `).join('')}
          </div>
          <div class="daw-envelope">
            <svg viewBox="0 0 420 125" role="img" aria-label="ADSR envelope: attack rises, decay falls to sustain, release fades to silence">
              <path d="M10 105 H410 M10 15 V105" fill="none" stroke="currentColor"/>
              <path d="M10 105 L${aX} 20 L${dX} ${105 - sVal * 85} H${hX} L405 105" fill="none" stroke="#7dd3fc" stroke-width="3"/>
              <text x="25" y="120">Attack</text><text x="105" y="120">Decay</text><text x="200" y="120">Sustain</text><text x="320" y="120">Release</text>
            </svg>
          </div>
        </div>
      `;
    }

    function renderControl(c, face) {
      const val = state[c.key] ?? c.value;
      if (c.type === 'select') {
        return `
          <div class="hw-select-row">
            <span class="hw-select-label">${esc(c.label)}</span>
            <div class="hw-push-group" role="group" aria-label="${esc(c.label)}">
              ${c.options.map(([opt, label]) => `
                <button type="button" class="hw-push-btn" data-synth-select="${esc(c.key)}" data-synth-opt="${esc(opt)}" aria-pressed="${String(val === opt)}">${esc(label)}</button>
              `).join('')}
            </div>
          </div>
        `;
      }

      if (face === 'cobalt' && c.key === 'chorus') {
        const n = Number(val);
        const level = n >= 0.7 ? '2' : n >= 0.25 ? '1' : '0';
        return `
          <div class="hw-select-row">
            <span class="hw-select-label">BBD Chorus</span>
            <div class="hw-push-group" role="group" aria-label="BBD Chorus mode">
              <button type="button" class="hw-push-btn" data-synth-chorus="0" aria-pressed="${level === '0'}">OFF</button>
              <button type="button" class="hw-push-btn" data-synth-chorus="0.45" aria-pressed="${level === '1'}">I</button>
              <button type="button" class="hw-push-btn" data-synth-chorus="0.85" aria-pressed="${level === '2'}">II</button>
            </div>
          </div>
        `;
      }

      if (face === 'cobalt') {
        return `
          <div class="hw-vslider">
            <div class="hw-vslider-track">
              <input type="range" class="hw-vslider-input" data-synth-param="${esc(c.key)}" aria-label="${esc(c.label)}" min="${c.min}" max="${c.max}" step="${c.step}" value="${val}">
            </div>
            <span class="hw-vslider-label">${esc(c.label)}</span>
            <output class="hw-vslider-val" data-vslider-out="${esc(c.key)}">${esc(fmtControlValue(c, val))}</output>
          </div>
        `;
      }

      if (Controls && typeof Controls.knob === 'function') {
        const isLogHz = c.unit === 'Hz' && c.min >= 20 && c.max >= 1000 && ['cutoff', 'brightness', 'hpf'].includes(c.key);
        const isPct = c.unit === '' && c.min === 0 && c.max === 1;
        return Controls.knob({
          key: c.key,
          label: c.label,
          short: c.label,
          size: 'sm',
          min: c.min,
          max: c.max,
          step: c.step,
          def: c.value,
          value: Number(val),
          scale: isLogHz ? 'log' : 'lin',
          fmt: isLogHz ? 'hz' : isPct ? 'pct' : '',
          unit: isLogHz ? 'Hz' : isPct ? '%' : c.unit,
          bipolar: c.min < 0 && c.max > 0,
          attrs: `data-synth-knob="${esc(c.key)}"`,
        });
      }

      return `
        <label class="hw-select-row">${esc(c.label)}
          <input type="range" data-synth-param="${esc(c.key)}" min="${c.min}" max="${c.max}" step="${c.step}" value="${val}">
        </label>
      `;
    }

    function renderPatchbay(meta) {
      const routes = Engines.normalizeRoutes(state.routes);
      state.routes = routes;
      const patchedSources = new Set(routes.map((r) => r.from));
      const patchedTargets = new Set(routes.map((r) => r.to));

      return `
        <section class="hw-module hw-patchbay" aria-label="Patch-20 CV Patchbay">
          <div class="hw-module-head">
            <span>CV Patchbay (${routes.length}/8)</span>
            <small>${armedSource ? `Armed ${esc(armedSource)} — click a CV IN` : armedTarget ? `Armed ${esc(armedTarget)} — click a CV OUT` : 'Click OUT then IN jack to patch'}</small>
          </div>
          <div class="hw-patch-board" data-patch-board>
            <svg class="hw-patch-svg" data-patch-svg aria-hidden="true"></svg>
            <div class="hw-patch-col">
              <span class="hw-patch-col-title">CV OUT</span>
              ${meta.modSources.map((s) => `
                <button type="button" class="hw-jack${patchedSources.has(s.id) ? ' is-patched' : ''}" data-jack-kind="out" data-jack-id="${esc(s.id)}" aria-pressed="${String(armedSource === s.id)}" aria-label="CV output ${esc(s.label)}">
                  <span class="hw-jack-socket" aria-hidden="true"></span>
                  <span>${esc(s.label)}</span>
                </button>
              `).join('')}
            </div>
            <div class="hw-patch-col">
              <span class="hw-patch-col-title">CV IN</span>
              ${meta.modTargets.map((t) => `
                <button type="button" class="hw-jack${patchedTargets.has(t.id) ? ' is-patched' : ''}" data-jack-kind="in" data-jack-id="${esc(t.id)}" aria-pressed="${String(armedTarget === t.id)}" aria-label="CV input ${esc(t.label)}">
                  <span>${esc(t.label)}</span>
                  <span class="hw-jack-socket" aria-hidden="true"></span>
                </button>
              `).join('')}
            </div>
          </div>
          <div class="hw-patch-cables">
            ${routes.length === 0 ? '<p class="daw-note">No CV patch cords connected. Click an OUT jack and an IN jack above to route modulation.</p>' : routes.map((r, idx) => {
              const srcLabel = meta.modSources.find((s) => s.id === r.from)?.label || r.from;
              const tgtLabel = meta.modTargets.find((t) => t.id === r.to)?.label || r.to;
              const color = CABLE_COLORS[idx % CABLE_COLORS.length];
              return `
                <div class="hw-cable-row" data-cable-index="${idx}">
                  <span class="hw-cable-swatch" style="background:${color}" aria-hidden="true"></span>
                  <span>${esc(srcLabel)} → ${esc(tgtLabel)}</span>
                  <input type="range" min="-1" max="1" step="0.05" value="${r.amount}" data-cable-amount="${idx}" aria-label="${esc(srcLabel)} to ${esc(tgtLabel)} amount">
                  <output data-cable-val="${idx}">${Math.round(r.amount * 100)}%</output>
                  <button type="button" class="hw-bar-btn is-danger" data-cable-unplug="${idx}" aria-label="Unplug ${esc(srcLabel)} to ${esc(tgtLabel)}">Unplug</button>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `;
    }

    function renderChorusButtons(val) {
      const n = Number(val);
      const level = n >= 0.7 ? '2' : n >= 0.25 ? '1' : '0';
      return `
        <div class="hw-push-group hw-header-group" role="group" aria-label="BBD Chorus mode">
          <button type="button" class="hw-push-btn" data-synth-chorus="0" aria-pressed="${level === '0'}">OFF</button>
          <button type="button" class="hw-push-btn" data-synth-chorus="0.45" aria-pressed="${level === '1'}">I</button>
          <button type="button" class="hw-push-btn" data-synth-chorus="0.85" aria-pressed="${level === '2'}">II</button>
        </div>
      `;
    }

    function renderEngineBody(meta) {
      if (meta.id === 'classic') return renderClassicBody();
      const params = Engines.normalizeParams(meta.id, state);
      Object.assign(state, params);

      const byKey = new Map(meta.controls.map((c) => [c.key, c]));
      const layout = ENGINE_LAYOUTS[meta.id];
      const sections = layout
        ? layout.sections
        : [...new Set(meta.controls.map((c) => c.group))].map((g) => ({
            title: g,
            keys: meta.controls.filter((c) => c.group === g).map((c) => c.key),
          }));

      const modulesHtml = sections.map((sec) => {
        const items = sec.keys.map((k) => byKey.get(k)).filter(Boolean);
        const headerHtml = sec.headerControl === 'chorus'
          ? renderChorusButtons(state.chorus ?? 0.45)
          : '';
        const selects = items.filter((c) => c.type === 'select');
        const continuous = items.filter((c) => c.type === 'range' && c.key !== sec.headerControl);
        return `
          <section class="hw-module">
            <div class="hw-module-head"><span>${esc(sec.title)}</span>${headerHtml}</div>
            ${selects.length ? `<div class="${sec.pairSelects ? 'hw-select-pair' : 'hw-select-stack'}">${selects.map((c) => renderControl(c, meta.faceplate)).join('')}</div>` : ''}
            ${continuous.length ? `<div class="${meta.faceplate === 'cobalt' ? 'hw-vslider-bank' : 'hw-knob-bank'}">${continuous.map((c) => renderControl(c, meta.faceplate)).join('')}</div>` : ''}
          </section>
        `;
      }).join('');

      return `
        <div class="hw-synth-deck" data-deck="${esc(layout?.deck || 'auto')}">
          ${modulesHtml}
          ${meta.id === 'semi-modular' ? renderPatchbay(meta) : ''}
        </div>
      `;
    }

    function renderKeybed(meta) {
      if (mode === 'play') {
        return `
          <div class="hw-synth-keybed">
            <div class="hw-wheels" aria-label="Pitch and modulation wheels">
              <div class="hw-wheel-col">
                <div class="hw-wheel-well" role="slider" tabindex="0" data-wheel="pitch" aria-label="Pitch bend wheel" aria-valuemin="-1" aria-valuemax="1" aria-valuenow="0" style="--wheel:0">
                  <div class="hw-wheel-drum"></div><div class="hw-wheel-notch"></div>
                </div>
                <span class="hw-wheel-label">Pitch</span>
              </div>
              <div class="hw-wheel-col">
                <div class="hw-wheel-well" role="slider" tabindex="0" data-wheel="mod" aria-label="Modulation wheel" aria-valuemin="0" aria-valuemax="1" aria-valuenow="0" style="--wheel:-1">
                  <div class="hw-wheel-drum"></div><div class="hw-wheel-notch"></div>
                </div>
                <span class="hw-wheel-label">Mod</span>
              </div>
            </div>
            <div class="hw-keybed-main">
              <div class="hw-keybed-keys">${options.keysHtml || ''}</div>
            </div>
          </div>
        `;
      }

      return `
        <div class="hw-channel-preview">
          <div class="daw-group">
            <button type="button" class="daw-btn" data-open-play>🎹 Open full ${esc(meta.shortName)} on Play tab</button>
          </div>
          <div class="daw-synth-notes" data-channel-synth-keys>
            ${Array.from({ length: 13 }, (_, offset) => `<button type="button" class="daw-btn" data-experience-note="${60 + offset}">${noteName(60 + offset)}</button>`).join('')}
          </div>
        </div>
      `;
    }

    function drawPatchCables() {
      const board = host.querySelector('[data-patch-board]');
      const svg = host.querySelector('[data-patch-svg]');
      if (!board || !svg) return;
      const box = board.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const routes = Engines.normalizeRoutes(state.routes);
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      svg.innerHTML = routes.map((r, idx) => {
        const outEl = board.querySelector(`[data-jack-kind="out"][data-jack-id="${r.from}"] .hw-jack-socket`);
        const inEl = board.querySelector(`[data-jack-kind="in"][data-jack-id="${r.to}"] .hw-jack-socket`);
        if (!outEl || !inEl) return '';
        const o = outEl.getBoundingClientRect();
        const i = inEl.getBoundingClientRect();
        const x1 = o.left - box.left + o.width / 2;
        const y1 = o.top - box.top + o.height / 2;
        const x2 = i.left - box.left + i.width / 2;
        const y2 = i.top - box.top + i.height / 2;
        const sag = Math.min(72, 22 + Math.abs(x2 - x1) * 0.22 + idx * 5);
        const cx1 = x1 + (x2 - x1) * 0.25;
        const cx2 = x1 + (x2 - x1) * 0.75;
        const color = CABLE_COLORS[idx % CABLE_COLORS.length];
        return `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${cx1.toFixed(1)} ${(y1 + sag).toFixed(1)}, ${cx2.toFixed(1)} ${(y2 + sag).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round" opacity="0.9"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="4.5" fill="${color}" stroke="#090b0e" stroke-width="1.5"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="4.5" fill="${color}" stroke="#090b0e" stroke-width="1.5"/>`;
      }).join('');
    }

    function scheduleCableDraw() {
      cancelAnimationFrame(cableRaf);
      cableRaf = requestAnimationFrame(drawPatchCables);
    }

    function wireControls() {
      const chassis = host.querySelector('.hw-synth-chassis');
      if (!chassis) return;

      if (Controls && typeof Controls.init === 'function' && typeof Controls.mount === 'function') {
        Controls.init(chassis);
        Controls.mount(chassis, {
          onInput(key, value) {
            if (isLocked()) return;
            state[key] = value;
            markDirty();
            commitLive();
          },
          onCommit(key, value) {
            if (isLocked()) return;
            state[key] = value;
            markDirty();
            commitLive();
            commitQuiet();
          },
        });
      }

      // Vertical faders (Cobalt-60) & range fallback
      chassis.querySelectorAll('[data-synth-param]').forEach((input) => {
        const key = input.dataset.synthParam;
        const eng = engineMeta(activeEngineId());
        const ctrl = eng.controls?.find((c) => c.key === key);
        input.addEventListener('input', () => {
          if (isLocked()) return;
          state[key] = Number(input.value);
          const out = chassis.querySelector(`[data-vslider-out="${key}"]`);
          if (out && ctrl) out.textContent = fmtControlValue(ctrl, state[key]);
          markDirty();
          commitLive();
        }, { signal });
        input.addEventListener('change', () => {
          if (isLocked()) return;
          state[key] = Number(input.value);
          markDirty();
          commitLive();
          commitQuiet();
        }, { signal });
      });

      // Pushbutton select options
      chassis.querySelectorAll('[data-synth-select]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          const key = btn.dataset.synthSelect;
          const opt = btn.dataset.synthOpt;
          state[key] = opt;
          chassis.querySelectorAll(`[data-synth-select="${key}"]`).forEach((b) => {
            b.setAttribute('aria-pressed', String(b.dataset.synthOpt === opt));
          });
          markDirty();
          commitLive();
          commitQuiet();
        }, { signal });
      });

      // Cobalt-60 Chorus buttons
      chassis.querySelectorAll('[data-synth-chorus]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          const val = Number(btn.dataset.synthChorus);
          state.chorus = val;
          chassis.querySelectorAll('[data-synth-chorus]').forEach((b) => {
            b.setAttribute('aria-pressed', String(b === btn));
          });
          markDirty();
          commitLive();
          commitQuiet();
        }, { signal });
      });

      // Classic controls
      const classicWave = chassis.querySelector('[data-classic-wave]');
      if (classicWave) {
        classicWave.addEventListener('change', () => {
          if (isLocked()) return;
          state.wave = classicWave.value;
          markDirty();
          commitLive();
          commitQuiet();
          render();
        }, { signal });
      }
      chassis.querySelectorAll('[data-classic-wire]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          const key = btn.dataset.classicWire;
          state[key] = !(state[key] !== false);
          commitLive();
          commitQuiet();
          render();
        }, { signal });
      });
      chassis.querySelectorAll('[data-experience-param]').forEach((input) => {
        input.addEventListener('change', () => {
          if (isLocked()) return;
          const key = input.dataset.experienceParam;
          const min = Number(input.min), max = Number(input.max);
          state[key] = Math.max(min, Math.min(max, Number(input.value) || min));
          markDirty();
          commitLive();
          commitQuiet();
          render();
        }, { signal });
      });

      // Patch-20 CV jacks & cables
      chassis.querySelectorAll('[data-jack-kind]').forEach((jack) => {
        jack.addEventListener('click', () => {
          if (isLocked()) return;
          const kind = jack.dataset.jackKind;
          const id = jack.dataset.jackId;
          if (kind === 'out') {
            if (armedTarget) {
              connectCable(id, armedTarget);
            } else {
              armedSource = armedSource === id ? null : id;
              render();
            }
          } else if (kind === 'in') {
            if (armedSource) {
              connectCable(armedSource, id);
            } else {
              armedTarget = armedTarget === id ? null : id;
              render();
            }
          }
        }, { signal });
      });

      function connectCable(from, to) {
        const routes = Engines.normalizeRoutes(state.routes);
        if (!routes.some((r) => r.from === from && r.to === to)) {
          if (routes.length >= 8) {
            api.notify?.('Patchbay supports up to 8 cables. Unplug a cord first.');
          } else {
            routes.push({ from, to, amount: 0.5 });
          }
        }
        state.routes = Engines.normalizeRoutes(routes);
        armedSource = null;
        armedTarget = null;
        markDirty();
        render();
        commitLive();
        commitQuiet();
      }

      chassis.querySelectorAll('[data-cable-amount]').forEach((slider) => {
        const idx = Number(slider.dataset.cableAmount);
        slider.addEventListener('input', () => {
          if (isLocked() || !state.routes?.[idx]) return;
          state.routes[idx].amount = Number(slider.value);
          const out = chassis.querySelector(`[data-cable-val="${idx}"]`);
          if (out) out.textContent = `${Math.round(Number(slider.value) * 100)}%`;
          markDirty();
          commitLive();
        }, { signal });
        slider.addEventListener('change', () => {
          if (isLocked()) return;
          state.routes = Engines.normalizeRoutes(state.routes);
          commitLive();
          commitQuiet();
        }, { signal });
      });

      chassis.querySelectorAll('[data-cable-unplug]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          const idx = Number(btn.dataset.cableUnplug);
          state.routes = Engines.normalizeRoutes((state.routes || []).filter((_, i) => i !== idx));
          markDirty();
          render();
          commitLive();
          commitQuiet();
        }, { signal });
      });

      // Channel preview keys / Play link
      const openPlayBtn = chassis.querySelector('[data-open-play]');
      if (openPlayBtn) {
        openPlayBtn.addEventListener('click', () => api.openPlay?.(), { signal });
      }
      const chKeys = chassis.querySelector('[data-channel-synth-keys]');
      if (chKeys && options.noteController) options.noteController(chKeys);
      if (mode === 'channel' && options.midiControls) options.midiControls();

      // Play-tab Performance Wheels (Pitch spring-return, Mod sticky)
      chassis.querySelectorAll('[data-wheel]').forEach((wheel) => {
        const kind = wheel.dataset.wheel;
        let wheelVal = kind === 'pitch' ? 0 : (state._modWheel ?? 0);
        const applyWheel = (val) => {
          wheelVal = kind === 'pitch' ? Math.max(-1, Math.min(1, val)) : Math.max(0, Math.min(1, val));
          const cssPos = kind === 'pitch' ? wheelVal : wheelVal * 2 - 1;
          wheel.style.setProperty('--wheel', cssPos.toFixed(3));
          wheel.setAttribute('aria-valuenow', wheelVal.toFixed(2));
          if (kind === 'pitch') api.pitchBend?.(wheelVal);
          else {
            state._modWheel = wheelVal;
            api.controlChange?.(1, wheelVal);
          }
        };
        applyWheel(wheelVal);

        let dragging = false, startY = 0, startVal = 0;
        wheel.addEventListener('pointerdown', (e) => {
          if (e.button > 0) return;
          e.preventDefault();
          wheel.setPointerCapture(e.pointerId);
          dragging = true;
          startY = e.clientY;
          startVal = wheelVal;
        }, { signal });
        wheel.addEventListener('pointermove', (e) => {
          if (!dragging) return;
          const delta = (startY - e.clientY) / 48;
          applyWheel(startVal + delta * (kind === 'pitch' ? 1 : 0.8));
        }, { signal });
        const endDrag = () => {
          if (!dragging) return;
          dragging = false;
          if (kind === 'pitch') applyWheel(0);
        };
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => wheel.addEventListener(t, endDrag, { signal }));
        wheel.addEventListener('keydown', (e) => {
          const step = 0.1;
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); applyWheel(wheelVal + step); }
          else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); applyWheel(wheelVal - step); }
          else if (e.key === 'Home' || e.key === '0') { e.preventDefault(); applyWheel(0); }
        }, { signal });
      });
    }

    function wireTopAndPresets() {
      // Engine tabs
      host.querySelectorAll('[data-synth-engine]').forEach((btn) => {
        btn.addEventListener('click', () => switchEngine(btn.dataset.synthEngine), { signal });
      });

      // Preset select
      const sel = host.querySelector('[data-synth-preset]');
      if (sel) {
        sel.addEventListener('change', () => {
          if (sel.value) loadPresetById(sel.value);
        }, { signal });
      }

      // Preset toolbar actions
      host.querySelectorAll('[data-preset-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLocked()) return;
          const act = btn.dataset.presetAct;
          const engine = activeEngineId();
          if (act === 'save') {
            if (isCurrentUserPreset()) {
              const extracted = Presets.extractFromState(state);
              const existing = Presets.get(state.presetId);
              const saved = Presets.save({
                id: state.presetId,
                name: existing?.name || extracted.name,
                engine,
                category: existing?.category || 'Custom',
                params: extracted.params,
              });
              state.presetId = saved.id;
              state.presetName = saved.name;
              state.dirty = false;
              render();
              commitQuiet();
              api.notify?.(`Saved patch “${saved.name}”.`);
            } else {
              inlineSaveMode = 'saveas';
              render();
              host.querySelector('[data-save-name]')?.focus();
            }
          } else if (act === 'saveas') {
            inlineSaveMode = inlineSaveMode === 'saveas' ? null : 'saveas';
            render();
            if (inlineSaveMode) host.querySelector('[data-save-name]')?.focus();
          } else if (act === 'rename') {
            if (!isCurrentUserPreset()) return;
            inlineSaveMode = inlineSaveMode === 'rename' ? null : 'rename';
            render();
            if (inlineSaveMode) host.querySelector('[data-save-name]')?.focus();
          } else if (act === 'delete') {
            if (!isCurrentUserPreset()) return;
            const deletedName = state.presetName || 'patch';
            Presets.remove(state.presetId);
            state.presetId = null;
            state.dirty = true;
            inlineSaveMode = null;
            render();
            commitQuiet();
            api.notify?.(`Deleted user patch “${deletedName}”.`);
          } else if (act === 'init') {
            Presets.applyToState(state, Presets.initPatch(engine));
            render();
            commitLive();
            commitQuiet();
          } else if (act === 'random') {
            Presets.applyToState(state, Presets.randomize(engine));
            state.dirty = true;
            render();
            commitLive();
            commitQuiet();
          } else if (act === 'ab') {
            const currentSnapshot = {
              engine,
              presetId: state.presetId || null,
              presetName: state.presetName || 'Patch A',
              dirty: !!state.dirty,
              params: Presets.extractFromState(state).params,
            };
            const targetSlot = state.abSlot === 'B' ? 'A' : 'B';
            const other = state.abOther && typeof state.abOther === 'object' ? state.abOther : currentSnapshot;
            state.abOther = currentSnapshot;
            state.abSlot = targetSlot;
            Presets.applyToState(state, {
              id: other.presetId || null,
              name: other.presetName || 'Compare',
              engine: other.engine || engine,
              params: other.params || {},
            });
            state.dirty = !!other.dirty;
            if (other.engine && other.engine !== engine) {
              api.setSynthEngine?.(other.engine === 'classic' ? 'synth' : other.engine);
            }
            render();
            commitLive();
            commitQuiet();
          } else if (act === 'export') {
            const extracted = Presets.extractFromState(state);
            const existing = state.presetId ? Presets.get(state.presetId) : null;
            const json = Presets.serializePatch({
              name: existing?.name || extracted.name,
              engine: extracted.engine,
              category: existing?.category || extracted.category,
              params: extracted.params,
            });
            const slug = (existing?.name || extracted.name || engine).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'synth-patch';
            api.downloadFile?.(json, `${slug}.mlsynth.json`, 'application/json');
            api.notify?.(`Exported “${existing?.name || extracted.name}” (.mlsynth.json).`);
          } else if (act === 'import') {
            const input = host.querySelector('[data-synth-import]');
            if (input) { input.value = ''; input.click(); }
          }
        }, { signal });
      });

      const importInput = host.querySelector('[data-synth-import]');
      if (importInput) {
        importInput.addEventListener('change', async () => {
          const file = importInput.files?.[0];
          if (!file) return;
          try {
            const parsed = Presets.parsePatch(await file.text());
            const saved = Presets.save(parsed);
            Presets.applyToState(state, saved);
            api.setSynthEngine?.(saved.engine === 'classic' ? 'synth' : saved.engine);
            inlineSaveMode = null;
            render();
            commitLive();
            commitQuiet();
            api.notify?.(`Imported & saved “${saved.name}”.`);
          } catch (err) {
            api.notify?.(`Could not import synth patch: ${err.message}`);
          }
        }, { signal });
      }

      // Inline Save As / Rename confirmation
      const confirmBtn = host.querySelector('[data-save-confirm]');
      const cancelBtn = host.querySelector('[data-save-cancel]');
      const nameInput = host.querySelector('[data-save-name]');
      const catSelect = host.querySelector('[data-save-cat]');
      const submitInlineSave = () => {
        if (!nameInput) return;
        const name = nameInput.value.trim();
        if (!name) { nameInput.focus(); return; }
        const engine = activeEngineId();
        if (inlineSaveMode === 'rename' && isCurrentUserPreset()) {
          const updated = Presets.rename(state.presetId, name);
          if (updated) state.presetName = updated.name;
          api.notify?.(`Renamed patch to “${name}”.`);
        } else {
          const extracted = Presets.extractFromState(state);
          const saved = Presets.save({
            name,
            engine,
            category: catSelect?.value || 'Custom',
            params: extracted.params,
          });
          state.presetId = saved.id;
          state.presetName = saved.name;
          state.dirty = false;
          api.notify?.(`Saved “${saved.name}” to My Patches.`);
        }
        inlineSaveMode = null;
        render();
        commitQuiet();
      };
      if (confirmBtn) confirmBtn.addEventListener('click', submitInlineSave, { signal });
      if (nameInput) {
        nameInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); submitInlineSave(); }
          else if (e.key === 'Escape') { e.preventDefault(); inlineSaveMode = null; render(); }
        }, { signal });
      }
      if (cancelBtn) cancelBtn.addEventListener('click', () => { inlineSaveMode = null; render(); }, { signal });
    }

    function render() {
      if (disposed) return;
      const engine = activeEngineId();
      const meta = engineMeta(engine);
      const factoryList = Presets.list({ engine, source: 'factory' });
      const userList = Presets.list({ engine, source: 'user' });
      const currentName = state.presetName || (factoryList[0]?.name) || 'Init Patch';
      const userOwned = isCurrentUserPreset();
      const locked = isLocked();
      const engineTabs = [
        ...Engines.list().map((e) => [e.id, e.shortName]),
        ['classic', 'Classic'],
      ];

      host.innerHTML = `
        <div class="hw-synth" data-synth-face="${esc(meta.faceplate)}" data-synth-engine-active="${esc(engine)}">
          <div class="hw-synth-cheek" aria-hidden="true"></div>
          <div class="hw-synth-chassis">
            <header class="hw-synth-top">
              <div class="hw-synth-brand">
                <span class="hw-jewel${meta.faceplate === 'amber' ? ' hw-jewel-amber' : ''}" aria-hidden="true"></span>
                <span class="hw-synth-badge">${esc(meta.badge)}</span>
                <h4 class="hw-synth-title">${esc(meta.name)}</h4>
              </div>
              <div class="hw-engine-tabs" role="group" aria-label="Hardware synth models">
                ${engineTabs.map(([id, label]) => `
                  <button type="button" class="hw-engine-btn" data-synth-engine="${esc(id)}" aria-pressed="${String(id === engine)}"${locked ? ' disabled' : ''}>${esc(label)}</button>
                `).join('')}
              </div>
            </header>

            <div class="hw-preset-bar">
              <div class="hw-lcd-readout" aria-live="polite">
                <strong>${esc(currentName)}</strong>
                <span class="hw-lcd-dirty" data-synth-dirty${state.dirty ? '' : ' hidden'}>MOD</span>
              </div>
              <select class="hw-preset-select" data-synth-preset aria-label="Synth preset"${locked ? ' disabled' : ''}>
                ${(!state.presetId || state.dirty) ? `<option value="" selected>${esc(currentName)}${state.dirty ? ' *' : ''}</option>` : ''}
                ${factoryList.length ? `<optgroup label="Factory Presets">${factoryList.map((p) => `<option value="${esc(p.id)}"${state.presetId === p.id && !state.dirty ? ' selected' : ''}>${esc(p.name)} (${esc(p.category)})</option>`).join('')}</optgroup>` : ''}
                ${userList.length ? `<optgroup label="My Patches">${userList.map((p) => `<option value="${esc(p.id)}"${state.presetId === p.id && !state.dirty ? ' selected' : ''}>${esc(p.name)} (${esc(p.category)})</option>`).join('')}</optgroup>` : ''}
              </select>
              <div class="hw-preset-actions">
                <button type="button" class="hw-bar-btn" data-preset-act="save"${locked ? ' disabled' : ''}>Save</button>
                <button type="button" class="hw-bar-btn" data-preset-act="saveas"${locked ? ' disabled' : ''}>Save As</button>
                <button type="button" class="hw-bar-btn" data-preset-act="rename"${locked || !userOwned ? ' disabled' : ''}>Rename</button>
                <button type="button" class="hw-bar-btn is-danger" data-preset-act="delete"${locked || !userOwned ? ' disabled' : ''}>Del</button>
                <button type="button" class="hw-bar-btn" data-preset-act="init"${locked ? ' disabled' : ''}>Init</button>
                <button type="button" class="hw-bar-btn" data-preset-act="random"${locked ? ' disabled' : ''}>Rand</button>
                <button type="button" class="hw-bar-btn" data-preset-act="ab" aria-pressed="${String(state.abSlot === 'B')}"${locked ? ' disabled' : ''}>${state.abSlot === 'B' ? 'A / [B]' : '[A] / B'}</button>
                <button type="button" class="hw-bar-btn" data-preset-act="export">Export</button>
                <button type="button" class="hw-bar-btn" data-preset-act="import"${locked ? ' disabled' : ''}>Import</button>
              </div>
              <input type="file" data-synth-import accept=".json,.mlsynth.json" hidden aria-label="Import synth patch">
            </div>

            <div class="hw-inline-save"${inlineSaveMode ? '' : ' hidden'}>
              <label class="hw-select-label">${inlineSaveMode === 'rename' ? 'Rename patch' : 'Save patch as'}
                <input type="text" data-save-name maxlength="40" value="${esc(inlineSaveMode === 'rename' ? currentName : (state.presetId ? `${currentName} Custom` : currentName))}" aria-label="Patch name">
              </label>
              ${inlineSaveMode === 'saveas' ? `
                <label class="hw-select-label">Category
                  <select data-save-cat aria-label="Patch category">${CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}</select>
                </label>
              ` : ''}
              <button type="button" class="hw-bar-btn is-active" data-save-confirm>${inlineSaveMode === 'rename' ? 'Confirm Rename' : 'Save Patch'}</button>
              <button type="button" class="hw-bar-btn" data-save-cancel>Cancel</button>
            </div>

            ${renderEngineBody(meta)}
            ${renderKeybed(meta)}
          </div>
          <div class="hw-synth-cheek is-right" aria-hidden="true"></div>
        </div>
      `;

      wireTopAndPresets();
      wireControls();

      if (resizeObs) { resizeObs.disconnect(); resizeObs = null; }
      const board = host.querySelector('[data-patch-board]');
      if (board) {
        drawPatchCables();
        scheduleCableDraw();
        if (typeof ResizeObserver !== 'undefined') {
          resizeObs = new ResizeObserver(() => scheduleCableDraw());
          resizeObs.observe(board);
        }
      }
    }

    host.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (armedSource || armedTarget)) {
        armedSource = null;
        armedTarget = null;
        render();
      }
    }, { signal });

    render();

    return {
      render,
      dispose() {
        disposed = true;
        cancelAnimationFrame(cableRaf);
        if (resizeObs) resizeObs.disconnect();
        controller.abort();
      },
    };
  }

  root.MusicSynthUI = { mount };
}(typeof window !== 'undefined' ? window : globalThis));
