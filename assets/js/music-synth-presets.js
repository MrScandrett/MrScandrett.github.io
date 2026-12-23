/* User & factory synth preset bank + portable .mlsynth.json / .mlsynthbank.json
 * serialization for Music Lab. Isomorphic (Node + browser) and DOM-free. */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MusicSynthPresets = api;
}(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  const STORAGE_KEY = 'music-lab-synth-presets-v1';
  const PATCH_FORMAT = 'MusicLabSynthPatch';
  const PATCH_VERSION = 1;
  const BANK_FORMAT = 'MusicLabSynthBank';
  const BANK_VERSION = 1;
  const MAX_USER_PRESETS = 120;

  const CLASSIC_WAVES = ['sine', 'triangle', 'sawtooth', 'square'];
  const CLASSIC_DEFAULTS = {
    wave: 'sawtooth',
    attack: 0.008,
    decay: 0.3,
    sustain: 0.7,
    release: 0.16,
    level: 1,
  };

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const clamp = (value, min, max, fallback) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  const cleanText = (value, fallback, maxLen) => {
    const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    return (text || fallback).slice(0, maxLen);
  };

  function resolveEngines(explicit) {
    if (explicit) return explicit;
    if (root && root.MusicSynthEngines) return root.MusicSynthEngines;
    if (typeof require === 'function') {
      try { return require('./music-synth-engines.js'); } catch (_) { return null; }
    }
    return null;
  }

  function resolveStorage(explicit) {
    if (explicit !== undefined) return explicit;
    try {
      return typeof localStorage !== 'undefined' ? localStorage : null;
    } catch (_) {
      return null;
    }
  }

  function mintUserId() {
    const ts = Date.now().toString(36);
    const rand = Math.random().toString(36).slice(2, 6).padEnd(4, '0');
    return `user-${ts}-${rand}`;
  }

  function stripPatchWires(params) {
    const out = clone(params);
    delete out.oscToVca;
    delete out.vcaToChannel;
    return out;
  }

  function normalizeClassicParams(raw = {}, keepWires = false) {
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const out = {
      wave: CLASSIC_WAVES.includes(src.wave) ? src.wave : CLASSIC_DEFAULTS.wave,
      attack: clamp(src.attack, 0.002, 3, CLASSIC_DEFAULTS.attack),
      decay: clamp(src.decay, 0.02, 4, CLASSIC_DEFAULTS.decay),
      sustain: clamp(src.sustain, 0, 1, CLASSIC_DEFAULTS.sustain),
      release: clamp(src.release, 0.02, 5, CLASSIC_DEFAULTS.release),
      level: clamp(src.level, 0, 1, CLASSIC_DEFAULTS.level),
    };
    if (keepWires) {
      if (typeof src.oscToVca === 'boolean') out.oscToVca = src.oscToVca;
      if (typeof src.vcaToChannel === 'boolean') out.vcaToChannel = src.vcaToChannel;
    }
    return out;
  }

  function createStore(options = {}) {
    const engines = resolveEngines(options.engines);
    const storage = resolveStorage(options.storage);
    const listeners = new Set();
    let userPresets = null;
    let lastError = null;

    function isKnownEngine(engineId) {
      if (engineId === 'classic') return true;
      return Boolean(engines && engines.has(engineId));
    }

    function normalizeEngineParams(engineId, raw = {}, { keepWires = false } = {}) {
      if (engineId === 'classic') return normalizeClassicParams(raw, keepWires);
      if (!engines || !engines.has(engineId)) return null;
      const normalized = engines.normalizeParams(engineId, raw);
      return keepWires ? normalized : stripPatchWires(normalized);
    }

    function engineDefaults(engineId) {
      if (engineId === 'classic') return { ...CLASSIC_DEFAULTS };
      if (!engines || !engines.has(engineId)) return null;
      return engines.defaults(engineId);
    }

    function factoryList() {
      if (!engines) return [];
      return engines.factoryPresets().map((p) => ({
        ...clone(p),
        source: 'factory',
      }));
    }

    function normalizeUserEntry(entry) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;
      const engine = String(entry.engine || '');
      if (!isKnownEngine(engine)) return null;
      const params = normalizeEngineParams(engine, entry.params || {}, { keepWires: false });
      if (!params) return null;
      const id = cleanText(entry.id, '', 64);
      if (!id) return null;
      return {
        id,
        engine,
        name: cleanText(entry.name, 'Custom Patch', 40),
        category: cleanText(entry.category, 'Custom', 24),
        source: 'user',
        updatedAt: Number.isFinite(Number(entry.updatedAt)) ? Number(entry.updatedAt) : Date.now(),
        params,
      };
    }

    function ensureLoaded() {
      if (userPresets !== null) return userPresets;
      userPresets = [];
      if (!storage || typeof storage.getItem !== 'function') return userPresets;
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (!raw) return userPresets;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return userPresets;
        const seen = new Set();
        for (const item of parsed) {
          const clean = normalizeUserEntry(item);
          if (clean && !seen.has(clean.id)) {
            seen.add(clean.id);
            userPresets.push(clean);
            if (userPresets.length >= MAX_USER_PRESETS) break;
          }
        }
      } catch (_) {
        userPresets = [];
      }
      return userPresets;
    }

    function persist() {
      lastError = null;
      if (!storage || typeof storage.setItem !== 'function') return { ok: true };
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(userPresets));
        return { ok: true };
      } catch (err) {
        lastError = err && err.message ? err.message : 'Could not save presets to browser storage.';
        return { ok: false, error: lastError };
      }
    }

    function notify() {
      const snapshot = list();
      listeners.forEach((fn) => {
        try { fn(clone(snapshot)); } catch (_) {}
      });
    }

    function list(filters = {}) {
      const user = ensureLoaded().map((p) => clone(p));
      const factory = factoryList();
      const source = filters.source || 'all';
      let combined = source === 'factory' ? factory : source === 'user' ? user : factory.concat(user);
      if (filters.engine) combined = combined.filter((p) => p.engine === filters.engine);
      if (filters.category) {
        const cat = String(filters.category).trim().toLowerCase();
        combined = combined.filter((p) => p.category.toLowerCase() === cat);
      }
      if (filters.query) {
        const q = String(filters.query).trim().toLowerCase();
        if (q) {
          combined = combined.filter((p) =>
            p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
          );
        }
      }
      return combined;
    }

    function get(id) {
      if (!id) return null;
      const factoryHit = factoryList().find((p) => p.id === id);
      if (factoryHit) return clone(factoryHit);
      const userHit = ensureLoaded().find((p) => p.id === id);
      return userHit ? clone(userHit) : null;
    }

    function save({ id, name, engine, category = 'Custom', params } = {}) {
      if (!isKnownEngine(engine)) throw new Error(`Unknown synth engine: ${engine}`);
      const listRef = ensureLoaded();
      const normalized = normalizeEngineParams(engine, params || {}, { keepWires: false });
      const cleanName = cleanText(name, 'Custom Patch', 40);
      const cleanCategory = cleanText(category, 'Custom', 24);
      const existingIdx = id ? listRef.findIndex((p) => p.id === id) : -1;
      const factoryHit = id && factoryList().some((p) => p.id === id);

      let saved;
      if (existingIdx >= 0 && !factoryHit) {
        saved = {
          id: listRef[existingIdx].id,
          engine,
          name: cleanName,
          category: cleanCategory,
          source: 'user',
          updatedAt: Date.now(),
          params: normalized,
        };
        listRef[existingIdx] = saved;
      } else {
        if (listRef.length >= MAX_USER_PRESETS) {
          throw new Error(`Preset bank is full (${MAX_USER_PRESETS} patches). Delete an old patch or export your bank first.`);
        }
        let nextId = mintUserId();
        while (listRef.some((p) => p.id === nextId)) nextId = mintUserId();
        saved = {
          id: nextId,
          engine,
          name: cleanName,
          category: cleanCategory,
          source: 'user',
          updatedAt: Date.now(),
          params: normalized,
        };
        listRef.push(saved);
      }
      persist();
      notify();
      return clone(saved);
    }

    function rename(id, newName) {
      const listRef = ensureLoaded();
      const entry = listRef.find((p) => p.id === id);
      if (!entry) return null;
      entry.name = cleanText(newName, entry.name, 40);
      entry.updatedAt = Date.now();
      persist();
      notify();
      return clone(entry);
    }

    function duplicate(id, newName) {
      const src = get(id);
      if (!src) return null;
      return save({
        name: newName ? cleanText(newName, `${src.name} Copy`, 40) : cleanText(`${src.name} Copy`, 'Custom Copy', 40),
        engine: src.engine,
        category: src.category,
        params: src.params,
      });
    }

    function remove(id) {
      const listRef = ensureLoaded();
      const idx = listRef.findIndex((p) => p.id === id);
      if (idx < 0) return false;
      listRef.splice(idx, 1);
      persist();
      notify();
      return true;
    }

    function initPatch(engineId = 'analog-mono') {
      if (!isKnownEngine(engineId)) throw new Error(`Unknown synth engine: ${engineId}`);
      return {
        id: null,
        engine: engineId,
        name: 'Init Patch',
        category: 'Init',
        params: engineDefaults(engineId),
      };
    }

    function randomize(engineId = 'analog-mono', rng = Math.random) {
      if (!isKnownEngine(engineId)) throw new Error(`Unknown synth engine: ${engineId}`);
      const rand = () => Math.max(0, Math.min(0.999999, Number(rng())));
      const between = (min, max) => min + rand() * (max - min);
      const logBetween = (min, max) => min * Math.pow(max / min, rand());
      const pick = (arr) => arr[Math.floor(rand() * arr.length)];
      const snap = (val, step) => Math.round(val / step) * step;

      if (engineId === 'classic') {
        return {
          id: null,
          engine: 'classic',
          name: 'Random Patch',
          category: 'Custom',
          params: normalizeClassicParams({
            wave: pick(CLASSIC_WAVES),
            attack: rand() < 0.2 ? between(0.15, 0.85) : between(0.003, 0.18),
            decay: between(0.12, 1.4),
            sustain: between(0.18, 0.88),
            release: between(0.06, 0.85),
            level: between(0.75, 0.9),
          }),
        };
      }

      const def = engines.get(engineId);
      const raw = {};
      for (const c of def.controls) {
        if (c.type === 'select') {
          raw[c.key] = pick(c.options)[0];
        } else if (c.key === 'level') {
          raw[c.key] = snap(between(0.72, 0.9), c.step || 0.02);
        } else if (c.key === 'cutoff' || c.key === 'brightness') {
          raw[c.key] = snap(logBetween(Math.max(260, c.min), Math.min(9500, c.max)), c.step || 10);
        } else if (c.key === 'hpf') {
          raw[c.key] = snap(logBetween(25, 420), c.step || 10);
        } else if (c.key === 'resonance') {
          raw[c.key] = snap(between(0.8, 8.5), c.step || 0.1);
        } else if (c.key === 'attack' || c.key === 'modAttack') {
          const val = rand() < 0.2 ? between(0.15, Math.min(0.85, c.max)) : between(c.min, 0.22);
          raw[c.key] = snap(val, c.step || 0.005);
        } else if (c.key === 'decay' || c.key === 'filterDecay' || c.key === 'modDecay' || c.key === 'modDecay2' || c.key === 'modDecay3') {
          raw[c.key] = snap(between(0.12, 1.4), c.step || 0.01);
        } else if (c.key === 'sustain') {
          raw[c.key] = snap(between(0.18, 0.88), c.step || 0.02);
        } else if (c.key === 'release') {
          raw[c.key] = snap(between(0.06, 0.85), c.step || 0.01);
        } else if (c.key === 'osc2Semi') {
          raw[c.key] = pick([-12, -7, 0, 0, 7, 12]);
        } else if (c.key === 'ratio2' || c.key === 'ratio3' || c.key === 'vco2Ratio') {
          raw[c.key] = pick([0.5, 1, 1.5, 2, 3, 3.5, 4, 7]);
        } else if (c.key === 'pitchSweep') {
          raw[c.key] = rand() < 0.65 ? 0 : pick([-12, -5, 5, 12]);
        } else {
          raw[c.key] = snap(between(c.min, c.max), c.step || 0.01);
        }
      }

      if (engineId === 'analog-mono') {
        if (raw.oscMix > 0.75) raw.oscMix = snap(between(0.35, 0.65), 0.02);
        if (raw.subLevel < 0.15 && raw.oscMix < 0.2) raw.subLevel = 0.35;
      } else if (engineId === 'vintage-poly') {
        if (raw.sawLevel < 0.3 && raw.pulseLevel < 0.3) raw.sawLevel = 0.7;
      } else if (engineId === 'semi-modular') {
        const sources = engines.MOD_SOURCES.map((s) => s.id);
        const targets = engines.MOD_TARGETS.map((t) => t.id);
        const count = rand() < 0.5 ? 2 : 3;
        const routes = [];
        const usedPairs = new Set();
        while (routes.length < count) {
          const from = pick(sources);
          const to = pick(targets);
          const pair = `${from}->${to}`;
          if (usedPairs.has(pair)) continue;
          usedPairs.add(pair);
          const sign = rand() < 0.25 ? -1 : 1;
          const amount = sign * Math.round(between(0.15, 0.85) * 100) / 100;
          routes.push({ from, to, amount });
        }
        raw.routes = routes;
      }

      return {
        id: null,
        engine: engineId,
        name: 'Random Patch',
        category: 'Custom',
        params: normalizeEngineParams(engineId, raw, { keepWires: false }),
      };
    }

    function applyToState(state, preset) {
      if (!preset || typeof preset !== 'object') throw new Error('Invalid preset.');
      const engineId = preset.engine || 'classic';
      if (!isKnownEngine(engineId)) throw new Error(`Unknown synth engine: ${engineId}`);
      const prev = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
      const nextParams = normalizeEngineParams(engineId, preset.params || {}, { keepWires: false });
      const out = {
        ...nextParams,
        engine: engineId,
        oscToVca: typeof prev.oscToVca === 'boolean' ? prev.oscToVca : true,
        vcaToChannel: typeof prev.vcaToChannel === 'boolean' ? prev.vcaToChannel : true,
        presetId: preset.id || null,
        presetName: cleanText(preset.name, 'Custom', 40),
        dirty: false,
      };
      if (prev.abSlot === 'A' || prev.abSlot === 'B') out.abSlot = prev.abSlot;
      if (prev.abOther && typeof prev.abOther === 'object') out.abOther = clone(prev.abOther);
      if (state && typeof state === 'object' && !Array.isArray(state)) {
        Object.keys(state).forEach((k) => { delete state[k]; });
        Object.assign(state, out);
        return state;
      }
      return out;
    }

    function extractFromState(state = {}) {
      const src = state && typeof state === 'object' && !Array.isArray(state) ? state : {};
      const engine = isKnownEngine(src.engine) ? src.engine : 'classic';
      const params = normalizeEngineParams(engine, src, { keepWires: false });
      return {
        engine,
        name: cleanText(src.presetName, 'Custom Patch', 40),
        category: 'Custom',
        params,
      };
    }

    function serializePatch(input = {}) {
      const engine = String(input.engine || '');
      if (!isKnownEngine(engine)) throw new Error(`Unknown synth engine: ${engine}`);
      const params = normalizeEngineParams(engine, input.params || {}, { keepWires: false });
      return JSON.stringify({
        format: PATCH_FORMAT,
        version: PATCH_VERSION,
        name: cleanText(input.name, 'Custom Patch', 40),
        engine,
        category: cleanText(input.category, 'Custom', 24),
        params,
      }, null, 2);
    }

    function parsePatch(input) {
      let data;
      try {
        data = typeof input === 'string' ? JSON.parse(input) : clone(input);
      } catch (_) {
        throw new Error('Synth patch file is not valid JSON.');
      }
      if (!data || typeof data !== 'object' || Array.isArray(data) || data.format !== PATCH_FORMAT) {
        throw new Error('This file is not a Music Lab synth patch (.mlsynth.json).');
      }
      const ver = Number(data.version);
      if (!Number.isFinite(ver) || ver < 1) throw new Error('Invalid synth patch version.');
      if (ver > PATCH_VERSION) throw new Error(`This patch needs a newer Music Lab (patch version ${ver}).`);
      const engine = String(data.engine || '');
      if (!isKnownEngine(engine)) throw new Error(`Unsupported synth engine: ${engine || 'unknown'}.`);
      const params = normalizeEngineParams(engine, data.params || {}, { keepWires: false });
      return {
        name: cleanText(data.name, 'Imported Patch', 40),
        engine,
        category: cleanText(data.category, 'Custom', 24),
        params,
      };
    }

    function serializeBank() {
      const user = ensureLoaded().map((p) => ({
        id: p.id,
        name: p.name,
        engine: p.engine,
        category: p.category,
        updatedAt: p.updatedAt,
        params: p.params,
      }));
      return JSON.stringify({
        format: BANK_FORMAT,
        version: BANK_VERSION,
        presets: user,
      }, null, 2);
    }

    function importBank(input, { merge = true } = {}) {
      let data;
      try {
        data = typeof input === 'string' ? JSON.parse(input) : clone(input);
      } catch (_) {
        throw new Error('Synth bank file is not valid JSON.');
      }
      if (!data || typeof data !== 'object' || Array.isArray(data) || data.format !== BANK_FORMAT || !Array.isArray(data.presets)) {
        throw new Error('This file is not a Music Lab synth bank (.mlsynthbank.json).');
      }
      const ver = Number(data.version);
      if (!Number.isFinite(ver) || ver < 1) throw new Error('Invalid synth bank version.');
      if (ver > BANK_VERSION) throw new Error(`This bank needs a newer Music Lab (bank version ${ver}).`);

      const current = ensureLoaded();
      const target = merge ? current.map((p) => clone(p)) : [];
      const factoryIds = new Set(factoryList().map((p) => p.id));
      let imported = 0;
      let skipped = 0;

      for (const rawEntry of data.presets) {
        if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) { skipped++; continue; }
        const engine = String(rawEntry.engine || '');
        if (!isKnownEngine(engine)) { skipped++; continue; }
        const params = normalizeEngineParams(engine, rawEntry.params || {}, { keepWires: false });
        if (!params) { skipped++; continue; }
        const name = cleanText(rawEntry.name, 'Imported Patch', 40);
        const category = cleanText(rawEntry.category, 'Custom', 24);
        const updatedAt = Number.isFinite(Number(rawEntry.updatedAt)) ? Number(rawEntry.updatedAt) : Date.now();

        let id = cleanText(rawEntry.id, '', 64);
        const existingIdx = id ? target.findIndex((p) => p.id === id) : -1;
        if (existingIdx >= 0) {
          const existing = target[existingIdx];
          const sameContent = existing.engine === engine && existing.name === name
            && JSON.stringify(existing.params) === JSON.stringify(params);
          if (sameContent) {
            target[existingIdx] = { id, engine, name, category, source: 'user', updatedAt, params };
            imported++;
            continue;
          }
          id = '';
        }

        if (target.length >= MAX_USER_PRESETS) { skipped++; continue; }
        if (!id || factoryIds.has(id) || target.some((p) => p.id === id)) {
          id = mintUserId();
          while (target.some((p) => p.id === id)) id = mintUserId();
        }
        target.push({ id, engine, name, category, source: 'user', updatedAt, params });
        imported++;
      }

      userPresets = target;
      persist();
      notify();
      return { imported, skipped, total: userPresets.length };
    }

    function onChange(listener) {
      if (typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    }

    return {
      STORAGE_KEY,
      PATCH_FORMAT,
      PATCH_VERSION,
      BANK_FORMAT,
      BANK_VERSION,
      MAX_USER_PRESETS,
      list,
      get,
      save,
      rename,
      duplicate,
      remove,
      initPatch,
      randomize,
      applyToState,
      extractFromState,
      serializePatch,
      parsePatch,
      serializeBank,
      importBank,
      normalizeEngineParams,
      onChange,
      get lastError() { return lastError; },
    };
  }

  const defaultStore = createStore();

  return {
    STORAGE_KEY,
    PATCH_FORMAT,
    PATCH_VERSION,
    BANK_FORMAT,
    BANK_VERSION,
    MAX_USER_PRESETS,
    createStore,
    list: defaultStore.list,
    get: defaultStore.get,
    save: defaultStore.save,
    rename: defaultStore.rename,
    duplicate: defaultStore.duplicate,
    remove: defaultStore.remove,
    initPatch: defaultStore.initPatch,
    randomize: defaultStore.randomize,
    applyToState: defaultStore.applyToState,
    extractFromState: defaultStore.extractFromState,
    serializePatch: defaultStore.serializePatch,
    parsePatch: defaultStore.parsePatch,
    serializeBank: defaultStore.serializeBank,
    importBank: defaultStore.importBank,
    normalizeEngineParams: defaultStore.normalizeEngineParams,
    onChange: defaultStore.onChange,
    get lastError() { return defaultStore.lastError; },
  };
}));
