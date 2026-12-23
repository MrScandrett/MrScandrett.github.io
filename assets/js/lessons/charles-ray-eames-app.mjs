import {
  FINISHES,
  PLY_COUNTS,
  STUDIES,
  VENEER_THICKNESS_MM,
  getStudyById,
} from './charles-ray-eames-data.mjs';
import { createEamesStudio3D } from './charles-ray-eames-3d.mjs';

const root = document.getElementById('eames-lab');
if (root) {
  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];

  const canvas = $('#eames-canvas');
  const fallback = $('#eames-svg-fallback');
  const tabsWrap = $('#eames-study-tabs');
  const camBtns = $$('[data-eames-cam]');
  const morphInput = $('#eames-morph');
  const morphOut = $('#eames-morph-out');
  const morphLabelText = $('#eames-morph-label-text');
  const explodeInput = $('#eames-explode');
  const explodeOut = $('#eames-explode-out');
  const swatchesWrap = $('#eames-swatches');
  const plyGroup = $('#eames-ply-group');
  const heatmapBtn = $('#eames-heatmap-btn');
  const heatmapLegend = $('#eames-heatmap-legend');
  const wireframeBtn = $('#eames-wireframe-btn');
  const shuffleBtn = $('#eames-shuffle-btn');
  const orbitBtn = $('#eames-orbit-btn');
  const resetBtn = $('#eames-reset-btn');
  const readout = $('#eames-readout');

  const plateNumber = $('#eames-plate-number');
  const plateCat = $('#eames-plate-cat');
  const inspEyebrow = $('#eames-insp-badge');
  const inspTitle = $('#eames-insp-title');
  const inspSubtitle = $('#eames-insp-subtitle');
  const inspTagline = $('#eames-insp-tagline');
  const inspSpecs = $('#eames-insp-specs');
  const inspPrinciple = $('#eames-insp-principle');
  const inspConstraint = $('#eames-insp-constraint');
  const inspRights = $('#eames-insp-rights');

  const goalStudies = $('#eames-goal-studies');
  const goalMorph = $('#eames-goal-morph');
  const goalExplode = $('#eames-goal-explode');
  const goalHeatmap = $('#eames-goal-heatmap');

  const state = {
    studyId: 'plywood',
    morph: 100,
    explode: 0,
    plies: 5,
    finish: 'walnut',
    heatmap: false,
    wireframe: false,
    autoOrbit: false,
    paletteIdx: 0,
    visitedStudies: new Set(['plywood']),
    usedMorph: false,
    usedExplode: false,
    usedHeatmap: false,
  };

  // Build numbered editorial plate tabs
  STUDIES.forEach((study, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `eames-study-tab${idx === 0 ? ' is-active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
    btn.setAttribute('tabindex', idx === 0 ? '0' : '-1');
    btn.dataset.eamesStudy = study.id;
    btn.innerHTML = `<span class="em-num">${study.plate}</span><span>${study.shortLabel}</span>`;
    tabsWrap.appendChild(btn);
  });

  // Build ply count text links
  PLY_COUNTS.forEach((count) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `eames-link-btn${count === state.plies ? ' is-active' : ''}`;
    btn.dataset.eamesPly = String(count);
    btn.setAttribute('aria-pressed', count === state.plies ? 'true' : 'false');
    btn.textContent = `${count}`;
    plyGroup.appendChild(btn);
  });

  const engine = createEamesStudio3D(canvas);
  if (!engine) {
    canvas.hidden = true;
    fallback.hidden = false;
  }

  function renderSwatches(study) {
    swatchesWrap.innerHTML = '';
    const label = document.createElement('span');
    label.className = 'eames-bar-label';
    label.textContent = 'Finish';
    swatchesWrap.appendChild(label);

    study.finishes.forEach((fid) => {
      const f = FINISHES[fid];
      if (!f) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `eames-swatch-btn${state.finish === fid ? ' is-active' : ''}`;
      btn.style.setProperty('--swatch', f.swatch);
      btn.title = f.label;
      btn.setAttribute('aria-label', f.label);
      btn.setAttribute('aria-pressed', state.finish === fid ? 'true' : 'false');
      btn.dataset.eamesFinish = fid;
      swatchesWrap.appendChild(btn);
    });

    const active = FINISHES[state.finish];
    const cap = document.createElement('span');
    cap.className = 'eames-swatch-caption';
    cap.id = 'eames-swatch-caption';
    cap.textContent = active ? active.label : '';
    swatchesWrap.appendChild(cap);
  }

  function updateReadout() {
    const study = getStudyById(state.studyId);
    const finish = FINISHES[state.finish] || FINISHES.walnut;
    const parts = [`Plate ${study.plate} / 04`];
    if (study.hasPlies) {
      const totalMm = (state.plies * VENEER_THICKNESS_MM).toFixed(1);
      parts.push(`${state.plies}-ply · ${totalMm} mm`);
    }
    if (study.id === 'pavilion') {
      parts.push(`Composition ${state.paletteIdx + 1}`);
      parts.push(`Expansion ${state.morph}%`);
    } else {
      parts.push(`Form ${state.morph}%`);
    }
    if (state.explode > 0) parts.push(`Exploded ${state.explode}%`);
    parts.push(state.heatmap ? 'Curvature Heatmap' : finish.label);
    readout.textContent = parts.join('  —  ');
  }

  function updateGoals() {
    if (goalStudies) goalStudies.dataset.ok = String(state.visitedStudies.size >= STUDIES.length);
    if (goalMorph) goalMorph.dataset.ok = String(state.usedMorph);
    if (goalExplode) goalExplode.dataset.ok = String(state.usedExplode);
    if (goalHeatmap) goalHeatmap.dataset.ok = String(state.usedHeatmap);
  }

  function updateInspector(study) {
    if (plateNumber) plateNumber.textContent = `Plate No. ${study.plate}`;
    if (plateCat) plateCat.textContent = study.category;
    if (inspEyebrow) inspEyebrow.textContent = study.badge;
    if (inspTitle) inspTitle.textContent = study.title;
    if (inspSubtitle) inspSubtitle.textContent = study.subtitle;
    if (inspTagline) inspTagline.textContent = study.tagline;
    if (inspSpecs) {
      const rows = [...study.specs, { key: 'Scale', value: study.dimensions }];
      inspSpecs.innerHTML = rows
        .map((r) => `<li><span class="eames-spec-key">${r.key}</span><span class="eames-spec-val">${r.value}</span></li>`)
        .join('');
    }
    if (inspPrinciple) inspPrinciple.textContent = study.principle;
    if (inspConstraint) inspConstraint.textContent = study.constraint;
    if (inspRights) inspRights.textContent = study.rightsNote;
  }

  function syncFallback(study) {
    if (!engine) {
      fallback.innerHTML = study.fallbackSvg;
    }
  }

  function selectStudy(id) {
    const study = getStudyById(id);
    state.studyId = study.id;
    state.visitedStudies.add(study.id);

    $$('.eames-study-tab').forEach((btn) => {
      const active = btn.dataset.eamesStudy === study.id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
      btn.setAttribute('tabindex', active ? '0' : '-1');
    });

    state.morph = study.morphDefault;
    morphInput.value = String(state.morph);
    morphOut.textContent = `${state.morph}%`;
    morphLabelText.textContent = study.morphLabel;

    state.explode = 0;
    explodeInput.value = '0';
    explodeOut.textContent = '0%';

    state.finish = study.finishes.includes(state.finish) && state.studyId !== 'pavilion'
      ? state.finish
      : study.defaultFinish;

    if (!study.hasHeatmap && state.heatmap) {
      state.heatmap = false;
      heatmapBtn.setAttribute('aria-pressed', 'false');
      heatmapLegend.hidden = true;
      engine?.setHeatmap(false);
    }

    plyGroup.hidden = !study.hasPlies;
    heatmapBtn.hidden = !study.hasHeatmap;
    shuffleBtn.hidden = !study.hasShuffle;
    heatmapLegend.hidden = !(study.hasHeatmap && state.heatmap);

    camBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.eamesCam === 'hero'));

    renderSwatches(study);
    updateInspector(study);
    syncFallback(study);
    updateReadout();
    updateGoals();

    if (engine) {
      engine.setFinish(state.finish);
      engine.setMorph(state.morph / 100);
      engine.setExplode(0);
      engine.setStudy(study.id);
    }
  }

  tabsWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-eames-study]');
    if (!btn) return;
    selectStudy(btn.dataset.eamesStudy);
  });

  tabsWrap.addEventListener('keydown', (e) => {
    const tabs = $$('.eames-study-tab');
    const idx = tabs.indexOf(document.activeElement);
    if (idx < 0) return;
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    tabs[next].focus();
    selectStudy(tabs[next].dataset.eamesStudy);
  });

  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.eamesCam;
      camBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      engine?.setCameraPreset(preset);
    });
  });

  morphInput.addEventListener('input', () => {
    state.morph = Number(morphInput.value);
    morphOut.textContent = `${state.morph}%`;
    if (state.morph !== getStudyById(state.studyId).morphDefault) state.usedMorph = true;
    engine?.setMorph(state.morph / 100);
    updateReadout();
    updateGoals();
  });

  explodeInput.addEventListener('input', () => {
    state.explode = Number(explodeInput.value);
    explodeOut.textContent = `${state.explode}%`;
    if (state.explode >= 35) state.usedExplode = true;
    engine?.setExplode(state.explode / 100);
    updateReadout();
    updateGoals();
  });

  swatchesWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-eames-finish]');
    if (!btn) return;
    state.finish = btn.dataset.eamesFinish;
    $$('[data-eames-finish]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const cap = $('#eames-swatch-caption');
    if (cap && FINISHES[state.finish]) cap.textContent = FINISHES[state.finish].label;
    engine?.setFinish(state.finish);
    updateReadout();
  });

  plyGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-eames-ply]');
    if (!btn) return;
    state.plies = Number(btn.dataset.eamesPly);
    $$('[data-eames-ply]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    engine?.setPlies(state.plies);
    updateReadout();
  });

  heatmapBtn.addEventListener('click', () => {
    state.heatmap = !state.heatmap;
    if (state.heatmap) state.usedHeatmap = true;
    heatmapBtn.setAttribute('aria-pressed', state.heatmap ? 'true' : 'false');
    heatmapLegend.hidden = !state.heatmap;
    engine?.setHeatmap(state.heatmap);
    updateReadout();
    updateGoals();
  });

  wireframeBtn.addEventListener('click', () => {
    state.wireframe = !state.wireframe;
    wireframeBtn.setAttribute('aria-pressed', state.wireframe ? 'true' : 'false');
    engine?.setWireframe(state.wireframe);
  });

  shuffleBtn.addEventListener('click', () => {
    if (!engine) return;
    state.paletteIdx = engine.shufflePavilionPalette();
    updateReadout();
  });

  orbitBtn.addEventListener('click', () => {
    state.autoOrbit = !state.autoOrbit;
    orbitBtn.setAttribute('aria-pressed', state.autoOrbit ? 'true' : 'false');
    engine?.setAutoOrbit(state.autoOrbit);
  });

  resetBtn.addEventListener('click', () => {
    state.heatmap = false;
    state.wireframe = false;
    heatmapBtn.setAttribute('aria-pressed', 'false');
    wireframeBtn.setAttribute('aria-pressed', 'false');
    heatmapLegend.hidden = true;
    engine?.setHeatmap(false);
    engine?.setWireframe(false);
    selectStudy(state.studyId);
  });

  selectStudy('plywood');
}
