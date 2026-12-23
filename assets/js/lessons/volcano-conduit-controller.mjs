// Subsurface Magma Conduit Cutaway controller: populates diagnostics & notes
// synchronously from VolcanoHistory + pure math, and lazily loads Three.js +
// VolcanoConduitEngine only when the user opens the Cutaway or Split view.

import { computeConduitDiagnostics } from './volcano-physics.mjs';

export function createConduitController({
  getState,
  getActiveEruption,
  loadThree,
  loadClassicScript,
  onVentChange,
}) {
  let engine = null;
  let enginePromise = null;
  let pendingTrueScale = false;
  let pendingTool = 'chamber';
  let pendingBrushSize = 0.6;
  let pendingCameraPreset = 'iso';

  function updateHUD(diag) {
    if (!diag) return;
    const depthEl = document.getElementById('hud-chamber-depth');
    const volEl = document.getElementById('hud-magma-vol');
    const pressEl = document.getElementById('hud-overpressure');
    const ventsEl = document.getElementById('hud-vents');

    if (depthEl) depthEl.textContent = `Depth: ${diag.primaryDepthKm} km`;
    if (volEl) volEl.textContent = `Reservoir: ${diag.totalVolumeKm3} km³`;
    if (pressEl) pressEl.textContent = `Lithostatic: ${diag.rockPressureMPa} MPa`;
    if (ventsEl) ventsEl.textContent = `Paths: ${diag.ventCount}`;

    const meltEl = document.getElementById('hud-melt-vol');
    if (meltEl) meltEl.textContent = `Melt: ${diag.meltVolumeKm3} km³`;
    const buoyEl = document.getElementById('hud-buoyancy');
    if (buoyEl) buoyEl.textContent = `Buoyancy: ${diag.buoyancyMPa} MPa`;
    const fluxEl = document.getElementById('hud-conduit-flux');
    if (fluxEl) fluxEl.textContent = diag.massFluxTps ? `Ascent: ${diag.massFluxTps} t/s` : 'Ascent: 0 t/s';
    const velEl = document.getElementById('hud-conduit-vel');
    if (velEl) velEl.textContent = diag.exitVel ? `Exit: ${diag.exitVel} m/s` : 'Exit: 0 m/s';
    const dreEl = document.getElementById('hud-erupted-dre');
    if (dreEl) dreEl.textContent = `Erupted DRE: ${diag.eruptedDRE ? diag.eruptedDRE.join('–') + ' km³' : 'unavailable'}`;

    const cardDepth = document.getElementById('card-ch-depth');
    const cardPress = document.getElementById('card-ch-pressure');
    const cardVol = document.getElementById('card-ch-vol');
    if (cardDepth) cardDepth.textContent = `${diag.primaryDepthKm} km`;
    if (cardPress) cardPress.textContent = `${diag.rockPressureMPa} MPa`;
    if (cardVol) cardVol.textContent = `${diag.totalVolumeKm3} km³`;
  }

  function updateNotesStatic(eruptionId, timeline, intensity, mode) {
    const id = eruptionId || 'vesuvius79';
    const record = window.VolcanoHistory?.[id];
    const profile = record?.conduit;
    if (!profile) return;

    const diag = computeConduitDiagnostics({ profile, eruptionId: id, timeline, intensity, mode });
    updateHUD(diag);

    const description = document.getElementById('cutaway-description');
    if (description) {
      description.textContent = `${profile.name}. ${diag.stageLabel}. Depth below ${profile.section.reference}. 3D Geological Block Diagram showing lithospheric stratigraphy, Transcrustal Magmatic System (TCMS) storage, and Poiseuille conduit fluid dynamics.`;
    }

    const notes = document.getElementById('cutaway-notes');
    if (notes && notes.dataset.preset !== id) {
      notes.dataset.preset = id;
      notes.replaceChildren();
      const add = (title, body, src, confidence) => {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        const text = document.createElement('p');
        summary.textContent = `${title} · ${confidence}`;
        text.textContent = body;
        details.append(summary, text);
        const source = profile.sources ? profile.sources[src] : null;
        if (source?.url) {
          const link = document.createElement('a');
          link.href = source.url;
          link.textContent = source.title;
          details.append(link);
        }
        notes.append(details);
      };
      (profile.annotations || []).forEach((n, i) => add(`${i + 1}. ${n.title}`, n.text, n.src, n.confidence));
      const titles = {
        composition: 'Composition',
        temperatureC: 'Temperature (°C)',
        depthRangeKm: 'Source storage depth (km)',
        meltFraction: 'Melt fraction (%)',
        reservoirVolumeKm3: 'Reservoir volume (km³)',
      };
      (profile.reservoirs || []).forEach((r) => {
        if (r.evidence) {
          Object.entries(r.evidence).forEach(([key, e]) => {
            const values = Array.isArray(e.value) ? Array.from(e.value) : [e.value];
            const display = values.map((v) => (key === 'meltFraction' ? Math.round(v * 100) : v));
            add(`${r.comp}: ${titles[key] || key}`, `${[...new Set(display)].join('–')}`, e.src, e.confidence);
          });
        }
      });
      add('Rock layers', (profile.layers || []).map((l) => l.name).join('; '), 'model', 'illustrative');
      add(
        'Erupted DRE',
        profile.eruptedDRE?.value
          ? profile.eruptedDRE.value.join('–') + ' km³ (independent deposit estimate)'
          : 'Unavailable; no supported DRE entered.',
        profile.eruptedDRE?.src,
        profile.eruptedDRE?.confidence
      );
    }
  }

  async function ensureEngine() {
    if (engine) return engine;
    if (enginePromise) return enginePromise;

    enginePromise = Promise.all([
      loadThree(),
      loadClassicScript('../../assets/js/volcano-conduit.js'),
    ]).then(([{ THREE, OrbitControls }]) => {
      const canvas = document.getElementById('conduit-canvas');
      if (!canvas || !window.VolcanoConduitEngine) return null;

      const state = getState();
      const eruptionId = getActiveEruption() || 'vesuvius79';
      engine = new window.VolcanoConduitEngine(canvas, {
        THREE,
        OrbitControls,
        mode: state.mode,
        eruptionId,
        onVentChange: (vents) => {
          onVentChange?.(vents);
        },
        onDiagnosticsChange: (diag) => {
          updateHUD(diag);
        },
      });
      engine.trueScale = pendingTrueScale;
      engine.setTool(pendingTool);
      engine.setBrushSize(pendingBrushSize);
      engine.setTimeline(state.timeline, state.intensity);
      if (pendingCameraPreset && pendingCameraPreset !== 'iso') {
        engine.setCameraPreset(pendingCameraPreset);
      }
      engine.onResize();
      engine.render(0);
      window.conduitEngine = engine;
      return engine;
    });
    return enginePromise;
  }

  function bindUI() {
    document.getElementById('btn-close-ann')?.addEventListener('click', () => {
      const card = document.getElementById('conduit-annotation-card');
      if (card) card.style.display = 'none';
    });

    document.querySelectorAll('.c-tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.c-tool-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        pendingTool = btn.dataset.tool;
        engine?.setTool(pendingTool);
      });
    });

    document.querySelectorAll('.c-brush-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.c-brush-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        pendingBrushSize = parseFloat(btn.dataset.size);
        engine?.setBrushSize(pendingBrushSize);
      });
    });

    document.getElementById('btn-conduit-undo')?.addEventListener('click', () => {
      engine?.undo();
    });

    document.getElementById('btn-conduit-reset')?.addEventListener('click', () => {
      engine?.resetCustom();
    });

    document.querySelectorAll('.c-cam-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.c-cam-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        pendingCameraPreset = btn.dataset.ccam;
        engine?.setCameraPreset(pendingCameraPreset);
      });
    });

    document.getElementById('cutaway-true-scale')?.addEventListener('click', function () {
      pendingTrueScale = !pendingTrueScale;
      this.setAttribute('aria-pressed', String(pendingTrueScale));
      if (engine) {
        engine.trueScale = pendingTrueScale;
        engine.render(0);
      }
    });
  }

  return {
    bindUI,
    ensureEngine,
    getEngine: () => engine,
    loadBaseline(id) {
      const state = getState();
      if (engine) engine.loadBaseline(id);
      else updateNotesStatic(id, state.timeline, state.intensity, state.mode);
    },
    setMode(mode) {
      if (engine) engine.setMode(mode);
      else {
        const state = getState();
        updateNotesStatic(getActiveEruption(), state.timeline, state.intensity, mode);
      }
    },
    setTimeline(tl, intensity) {
      if (engine) engine.setTimeline(tl, intensity);
      else {
        const state = getState();
        updateNotesStatic(getActiveEruption(), tl, intensity, state.mode);
      }
    },
    render(dt) {
      engine?.render(dt);
    },
    resize() {
      if (!engine) return;
      if (typeof engine.onResize === 'function') engine.onResize();
      else if (engine.surface?.resize) engine.surface.resize();
    },
  };
}
