const icons = {
  pen: '<path d="m5 17-1 4 4-1L20 8l-3-3Z"/><path d="m14 8 3 3M4 21h7"/>',
  select: '<path d="m6 3 13 10-7 1-3 7Z"/>',
  shapes: '<path d="m4 4 8 1-4 8Z"/><rect x="13" y="13" width="8" height="8" rx="1"/><circle cx="18" cy="6" r="4"/>',
  ink: '<path d="M3 17c4-12 5-12 5-3s3-5 5-5-1 10 3 8l5-4"/>',
  erase: '<path d="m4 13 9-9a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-9 9H8l-4-4a2 2 0 0 1 0-3Z"/><path d="m10 7 7 7M11 20h10"/>',
  camera: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m16 10 6-3v10l-6-3"/>',
  undo: '<path d="M9 5 3 11l6 6M3 11h12a6 6 0 0 1 6 6v2"/>',
  settings: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7Z"/><path d="m3 7 9 5 9-5M12 12v10"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  triangle: '<path d="m12 3 10 18H2Z"/>',
  cylinder: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 19c0-4 16-4 16 0"/>',
  cone: '<path d="m12 2 9 17c0 4-18 4-18 0Z"/><ellipse cx="12" cy="19" rx="9" ry="3"/>',
  sphere: '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><ellipse cx="12" cy="12" rx="10" ry="4"/>',
  prism: '<path d="m4 6 8-4 8 4v12l-8 4-8-4ZM4 6l8 4 8-4M12 10v12"/>',
  joint: '<path d="m12 2 7 7H5Zm-7 9h14v9c-4 3-10 3-14 0ZM5 15h14"/>',
  grid: '<path d="M8 3v18M16 3v18M3 8h18M3 16h18"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',
  play: '<polygon points="6 4 20 12 6 20 6 4"/>',
  pause: '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (icons[name] || icons.shapes) + '</svg>';
}
function button(id, label, graphic) {
  const b = document.createElement('button');
  b.type = 'button';
  b.id = id;
  b.innerHTML = icon(graphic) + '<span>' + label + '</span>';
  return b;
}
function sep() {
  const s = document.createElement('span');
  s.className = 'bb-dock-sep';
  s.setAttribute('aria-hidden', 'true');
  return s;
}

import { initGeometryLabs } from './geometry-labs.mjs';
export function initBoardStudio(readState, actions = {}) {
  const app = document.getElementById('smart-blackboard-app');
  const $ = id => document.getElementById(id);
  const frame = app.querySelector('.bb-board-frame'), stage = $('stage-wrap');
  const dock = app.querySelector('.bb-toolbar'), inspector = app.querySelector('.bb-inspector');
  app.classList.add('bb-studio');

  const heading = document.createElement('div');
  heading.className = 'bb-board-heading';
  heading.innerHTML = '<span class="bb-studio-mark" aria-hidden="true">' + icon('cube') + '</span><div><span class="bb-eyebrow">CLASSROOM BLACKBOARD</span><h1>Geometry studio</h1></div>';
  frame.append(heading);
  initGeometryLabs(app);

  const shapeMenu = document.createElement('section');
  shapeMenu.id = 'bb-shape-menu';
  shapeMenu.className = 'bb-shape-menu';
  shapeMenu.hidden = true;
  shapeMenu.setAttribute('aria-label', 'Choose a shape');
  shapeMenu.innerHTML = '<div class="bb-flyout-title"><strong>Shapes &amp; solids</strong><span>Tap to place on the board</span></div>';
  const shapeGrid = document.createElement('div');
  shapeGrid.className = 'bb-shape-grid';
  const shapes = [
    ['triangle', 'Triangle', 'triangle'], ['circle', 'Circle', 'circle'],
    ['3d-cube', 'Cube', 'cube'], ['3d-cyl', 'Cylinder', 'cylinder'],
    ['3d-cone', 'Cone', 'cone'], ['3d-sphere', 'Sphere', 'sphere'],
    ['3d-prism', 'Prism', 'prism'], ['3d-conjoined', 'Composite', 'joint']
  ];
  shapes.forEach(([id, label, graphic]) => {
    const b = $('btn-mode-' + id);
    b.innerHTML = icon(graphic) + '<span>' + label + '</span>';
    b.removeAttribute('style');
    shapeGrid.append(b);
    b.addEventListener('click', () => { setPointerTool('select'); closeShapes(); });
  });
  shapeMenu.append(shapeGrid);
  frame.append(shapeMenu);

  const colors = document.createElement('div');
  colors.className = 'bb-color-rail';
  colors.setAttribute('role', 'group');
  colors.setAttribute('aria-label', 'Chalk colours');
  app.querySelectorAll('.bb-color-dot').forEach(b => colors.append(b));
  frame.append(colors);

  const draw = $('btn-mode-draw'); draw.innerHTML = icon('pen') + '<span>Pen</span>'; draw.removeAttribute('style');
  const undo = $('btn-undo'); undo.innerHTML = icon('undo') + '<span>Undo</span>'; undo.removeAttribute('style');
  const air = $('btn-air-chalk');
  air.innerHTML = icon('camera') + '<span>Camera Draw</span>';
  frame.insertBefore(air, stage);
  const clear = $('btn-clear'); clear.innerHTML = 'Clear board';
  const select = button('bb-select-tool', 'Select', 'select');
  const shapesButton = button('bb-shapes-toggle', 'Shapes', 'shapes');
  shapesButton.setAttribute('aria-expanded', 'false');
  shapesButton.setAttribute('aria-controls', shapeMenu.id);
  const ink = button('bb-ink-tool', 'Free Ink', 'ink');
  ink.title = 'Draw freehand with a mouse, pen or touch. Choose Camera Draw to use hand gestures.';
  const erase = button('bb-eraser-tool', 'Eraser', 'erase');
  const controls = button('bb-controls-toggle', 'Controls', 'settings');
  controls.setAttribute('aria-expanded', 'false');
  controls.setAttribute('aria-controls', 'bb-studio-panel');
  dock.replaceChildren(select, draw, shapesButton, ink, erase, sep(), undo, controls);

  function setPointerTool(tool) {
    app.dataset.pointerTool = tool;
    [[select, 'select'], [draw, 'geometry'], [ink, 'ink'], [erase, 'erase']].forEach(([b, name]) => {
      b.classList.toggle('bb-dock-selected', tool === name);
      b.setAttribute('aria-pressed', String(tool === name));
    });
  }
  function pickTool(tool) {
    if (readState().mode.startsWith('3d')) draw.click();
    $('air-tool').value = tool === 'select' ? 'geometry' : tool;
    $('air-tool').dispatchEvent(new Event('change'));
    setPointerTool(tool);
    closeShapes();
  }
  select.addEventListener('click', () => { setPointerTool('select'); closeShapes(); });
  draw.addEventListener('click', () => pickTool('geometry'));
  // Avoid recursively clicking Pen when switching out of a 3D mode.
  ink.addEventListener('click', () => pickTool('ink'));
  erase.addEventListener('click', () => pickTool('erase'));
  $('air-tool').addEventListener('change', () => setPointerTool($('air-tool').value === 'laser' ? 'select' : $('air-tool').value));
  shapesButton.addEventListener('click', () => {
    const opening = shapeMenu.hidden;
    shapeMenu.hidden = !opening;
    shapesButton.setAttribute('aria-expanded', String(opening));
    app.classList.toggle('bb-shapes-open', opening);
  });
  function closeShapes() {
    shapeMenu.hidden = true;
    shapesButton.setAttribute('aria-expanded', 'false');
    app.classList.remove('bb-shapes-open');
  }

  inspector.id = 'bb-studio-panel';
  inspector.hidden = true;
  inspector.setAttribute('aria-label', 'Board controls');
  const panelHeading = document.createElement('div');
  panelHeading.className = 'bb-panel-heading';
  panelHeading.innerHTML = '<strong>Board controls</strong>';
  const close = button('bb-panel-close', 'Close controls', 'close');
  close.setAttribute('aria-label', 'Close controls');
  panelHeading.append(close);
  const tabs = document.createElement('div');
  tabs.className = 'bb-panel-tabs';
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'Control sections');
  const panes = {};
  [['geometry', 'Geometry'], ['air', 'Air Chalk'], ['practice', 'Practice'], ['board', 'Board']].forEach(([id, label]) => {
    const tab = document.createElement('button');
    tab.type = 'button'; tab.textContent = label; tab.dataset.panel = id;
    tab.setAttribute('aria-pressed', 'false');
    tab.addEventListener('click', () => openPanel(id));
    tabs.append(tab);
    const pane = document.createElement('div');
    pane.className = 'bb-panel-pane'; pane.id = 'bb-pane-' + id; pane.hidden = true;
    panes[id] = pane;
  });
  const geometryNodes = [...inspector.children].filter(el => !el.querySelector('#investigation-title') && !el.querySelector('#air-tools-title') && el.id !== 'gesture-legend');
  const practice = $('investigation-title').closest('section'), airStudio = $('air-tools-title').closest('section');
  geometryNodes.forEach(el => panes.geometry.append(el));
  panes.practice.append(practice);
  panes.air.append(airStudio, $('gesture-legend'));
  panes.board.append(app.querySelector('.bb-board-options'), clear);
  inspector.replaceChildren(panelHeading, tabs, ...Object.values(panes));

  function openPanel(id = 'geometry') {
    const wasOpen = !inspector.hidden;
    inspector.hidden = false;
    app.classList.add('bb-panel-open');
    controls.setAttribute('aria-expanded', 'true');
    Object.entries(panes).forEach(([name, pane]) => { pane.hidden = name !== id; });
    tabs.querySelectorAll('button').forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.panel === id)));
    inspector.scrollTop = 0;
    closeShapes();
    if (!wasOpen && actions.onPanelToggle) actions.onPanelToggle();
  }
  function closePanel() {
    const wasOpen = !inspector.hidden;
    inspector.hidden = true;
    app.classList.remove('bb-panel-open');
    controls.setAttribute('aria-expanded', 'false');
    controls.focus({ preventScroll: true });
    if (wasOpen && actions.onPanelToggle) actions.onPanelToggle();
  }
  controls.addEventListener('click', () => (inspector.hidden ? openPanel() : closePanel()));
  close.addEventListener('click', closePanel);
  air.addEventListener('click', () => {
    if (inspector.hidden || air.getAttribute('aria-pressed') === 'true') return;
    closePanel();
    air.focus({ preventScroll: true });
  }, { capture: true });
  $('air-settings').addEventListener('click', () => {
    openPanel('air');
    $('air-tool').focus({ preventScroll: true });
  });

  const grid = button('bb-grid-toggle', 'Grid', 'grid');
  grid.className = 'bb-grid-toggle';
  grid.setAttribute('aria-pressed', 'false');
  frame.append(grid);
  grid.addEventListener('click', () => {
    app.classList.toggle('bb-grid-visible');
    grid.setAttribute('aria-pressed', String(app.classList.contains('bb-grid-visible')));
    window.dispatchEvent(new Event('resize'));
  });

  /* ── Stationary Contextual Teaching Bar ── */
  const contextBar = document.createElement('div');
  contextBar.className = 'bb-context-bar';
  contextBar.setAttribute('role', 'group');
  contextBar.setAttribute('aria-label', 'Active shape quick controls');

  const context = document.createElement('button');
  context.type = 'button';
  context.id = 'bb-object-controls';
  context.className = 'bb-object-controls';
  context.innerHTML = icon('settings') + '<span>Triangle</span><span class="bb-context-action">Properties</span>';
  context.addEventListener('click', () => openPanel('geometry'));
  contextBar.append(context);

  const quickControls = document.createElement('div');
  quickControls.className = 'bb-quick-controls';

  // Triangle quick controls
  const quickTri = document.createElement('div');
  quickTri.className = 'bb-quick-controls';
  quickTri.id = 'bb-quick-tri';
  const altBtn = document.createElement('button');
  altBtn.type = 'button';
  altBtn.id = 'bb-quick-alt';
  altBtn.className = 'bb-quick-btn';
  altBtn.textContent = 'Altitude';
  altBtn.setAttribute('aria-pressed', 'false');
  altBtn.addEventListener('click', () => {
    const chk = $('chk-altitude');
    if (!chk) return;
    chk.checked = !chk.checked;
    chk.dispatchEvent(new Event('change'));
  });
  const solveBtn = document.createElement('button');
  solveBtn.type = 'button';
  solveBtn.id = 'bb-quick-solve';
  solveBtn.className = 'bb-quick-btn';
  solveBtn.textContent = 'Solve: All';
  solveBtn.addEventListener('click', () => {
    const sel = $('sel-unknown');
    if (!sel) return;
    const order = ['none', 'side-c', 'angle-b', 'altitude-h'];
    const next = order[(order.indexOf(sel.value) + 1) % order.length];
    sel.value = next;
    sel.dispatchEvent(new Event('change'));
  });
  quickTri.append(altBtn, solveBtn);

  // 3D Unfold / Slice mode switch (Cylinder & Cone)
  let preferred3DTab = 'unfold';
  const modeSeg = document.createElement('div');
  modeSeg.className = 'bb-quick-seg';
  modeSeg.id = 'bb-quick-3d-seg';
  const segUnfold = document.createElement('button');
  segUnfold.type = 'button';
  segUnfold.textContent = 'Unfold';
  segUnfold.setAttribute('aria-pressed', 'true');
  const segSlice = document.createElement('button');
  segSlice.type = 'button';
  segSlice.textContent = 'Slice';
  segSlice.setAttribute('aria-pressed', 'false');
  segUnfold.addEventListener('click', () => {
    preferred3DTab = 'unfold';
    refresh();
  });
  segSlice.addEventListener('click', () => {
    preferred3DTab = 'slice';
    const unfoldEl = $('unfold-slider');
    if (unfoldEl && Number(unfoldEl.value) !== 0) {
      unfoldEl.value = 0;
      unfoldEl.dispatchEvent(new Event('input'));
    } else {
      refresh();
    }
  });
  modeSeg.append(segUnfold, segSlice);

  // 3D Play + Inline Scrubber
  const quick3D = document.createElement('div');
  quick3D.className = 'bb-quick-controls';
  quick3D.id = 'bb-quick-3d';
  const playBtn = document.createElement('button');
  playBtn.type = 'button';
  playBtn.id = 'bb-quick-play';
  playBtn.className = 'bb-quick-btn is-primary';
  playBtn.innerHTML = '<span>Unfold</span>';
  const scrubWrap = document.createElement('div');
  scrubWrap.className = 'bb-quick-scrub';
  const quickRange = document.createElement('input');
  quickRange.type = 'range';
  quickRange.id = 'bb-quick-range';
  quickRange.min = '0';
  quickRange.max = '100';
  quickRange.step = '1';
  quickRange.value = '0';
  quickRange.setAttribute('aria-label', 'Quick deconstruction slider');
  const quickVal = document.createElement('span');
  quickVal.className = 'bb-quick-val';
  quickVal.textContent = '0%';
  scrubWrap.append(quickRange, quickVal);
  quick3D.append(modeSeg, playBtn, scrubWrap);

  let activeQuickKind = 'unfold';
  playBtn.addEventListener('click', () => {
    if (activeQuickKind === 'slice') {
      const unfoldEl = $('unfold-slider');
      if (unfoldEl && Number(unfoldEl.value) !== 0) {
        unfoldEl.value = 0;
        unfoldEl.dispatchEvent(new Event('input'));
      }
    }
    if (actions.toggleAnimate) actions.toggleAnimate(activeQuickKind);
  });
  quickRange.addEventListener('input', () => {
    const targetId = activeQuickKind === 'unfold' ? 'unfold-slider' : activeQuickKind === 'slice' ? 'slice-slider' : 'joint-slider';
    const target = $(targetId);
    if (!target) return;
    if (activeQuickKind === 'slice') {
      const unfoldEl = $('unfold-slider');
      if (unfoldEl && Number(unfoldEl.value) !== 0) {
        unfoldEl.value = 0;
        unfoldEl.dispatchEvent(new Event('input'));
      }
    }
    target.value = quickRange.value;
    target.dispatchEvent(new Event('input'));
  });

  quickControls.append(quickTri, quick3D);
  contextBar.append(quickControls);
  stage.append(contextBar);

  const formula = document.createElement('div');
  formula.className = 'bb-board-equation';
  formula.setAttribute('aria-hidden', 'true');
  stage.append(formula);

  const reset = button('bb-orbit-reset', 'Reset view', 'reset');
  reset.className = 'bb-orbit-reset';
  reset.hidden = true;
  reset.addEventListener('click', () => $('bb-reset-view').click());
  stage.append(reset);

  const hint = document.createElement('div');
  hint.className = 'bb-board-hint';
  hint.textContent = 'Draw an idea. Make it precise.';
  frame.append(hint);

  // A single listener keeps the native camera lifecycle label in the compact dock.
  new MutationObserver(() => {
    const active = air.getAttribute('aria-pressed') === 'true';
    air.querySelector('span').textContent = air.disabled ? 'Starting…' : active ? 'Camera On' : 'Camera Draw';
  }).observe(air, { attributes: true, attributeFilter: ['aria-pressed', 'disabled'] });

  app.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (!shapeMenu.hidden) { event.preventDefault(); closeShapes(); shapesButton.focus(); }
      else if (!inspector.hidden) { event.preventDefault(); closePanel(); }
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!shapeMenu.hidden && !shapeMenu.contains(event.target) && !shapesButton.contains(event.target)) closeShapes();
  });

  setPointerTool('geometry');

  function formatEquationLines(state) {
    const three = state.mode.startsWith('3d');
    if (!three) {
      if (state.type === 'circle') {
        const r = state.circle.r / 25;
        return ['A = πr² = ' + (Math.PI * r * r).toFixed(1) + ' cm²', 'C = 2πr = ' + (2 * Math.PI * r).toFixed(1) + ' cm'];
      }
      const T = state.triangleMetrics;
      if (state.unknown === 'side-c' && T && T.valid) {
        return ['x² = a² + b² − 2ab cos C', 'x = ' + T.c.toFixed(2) + ' cm'];
      }
      if (state.unknown === 'angle-b' && T && T.valid) {
        return ['cos θ = (a² + c² − b²) / 2ac', 'θ = ' + T.angB.toFixed(1) + '°'];
      }
      if (state.unknown === 'altitude-h' && T && T.valid) {
        return ['h = b sin A = 2A / c', 'h = ' + T.h.toFixed(2) + ' cm'];
      }
      if (state.altitude && T && T.valid) {
        const op = T.footInside ? 'c = d₁ + d₂' : 'c = |d₁ − d₂|';
        return ['A = ½ch = ' + T.area.toFixed(1) + ' cm²', op + ' · h = ' + T.h.toFixed(2) + ' cm'];
      }
      return ['A = ½ch', '∠A + ∠B + ∠C = 180°'];
    }
    const u = state.unfold || 0;
    const s = state.slice || 0;
    const j = state.joint || 0;
    if (state.mode === '3d-cube') return ['S = 6s² = 24.0 cm²', u > 0 ? 'Net unfolded: ' + Math.round(u) + '%' : 'Six faces. One surface.'];
    if (state.mode === '3d-cyl') {
      if (u > 0) return ['Net width = 2πr = 7.54 cm', 'S = 2πrh + 2πr²'];
      if (preferred3DTab === 'slice') return ['Slice A = πr² = 4.52 cm²', 'Every height keeps radius r'];
      return ['S = 2πrh + 2πr²', 'Unroll the curved wall.'];
    }
    if (state.mode === '3d-cone') {
      if (u > 0) return ['θ = 360° × (r / L) = 171.5°', 'L² = r² + h² · Arc = 2πr'];
      if (preferred3DTab === 'slice') {
        const ratio = Math.max(0, Math.min(1, (100 - s) / 200));
        return ['r(y) = r · (½ − y/h) = ' + (1.3 * ratio).toFixed(2) + ' cm', 'Linear taper from base to apex'];
      }
      return ['L² = r² + h²', 'A sector becomes a cone.'];
    }
    if (state.mode === '3d-sphere') {
      const y = (s / 100) * 1.6;
      const rad = Math.sqrt(Math.max(0, 1.6 * 1.6 - y * y));
      return ['r(y) = √(R² − y²) = ' + rad.toFixed(2) + ' cm', 'SA = 4πR² · V = ⁴⁄₃πR³'];
    }
    if (state.mode === '3d-prism') return ['S = 2B + P·h', u > 0 ? 'Ribbon length = P (' + Math.round(u) + '%)' : 'Follow the folded edges.'];
    if (state.mode === '3d-conjoined') return ['S = S₁ + S₂ − 2A_joint', j > 0 ? 'Hidden joint revealed (' + Math.round(j) + '%)' : 'Shared face is hidden inside.'];
    return ['A = ½ch', ''];
  }

  function refresh() {
    const state = readState();
    const three = state.mode.startsWith('3d');
    app.classList.toggle('bb-mode-3d', three);
    reset.hidden = !three;

    const names = {
      '3d-cube': 'Cube', '3d-cyl': 'Cylinder', '3d-cone': 'Cone',
      '3d-sphere': 'Sphere', '3d-prism': 'Prism', '3d-conjoined': 'Composite'
    };
    context.querySelector('span').textContent = three ? names[state.mode] : (state.type === 'circle' ? 'Circle' : 'Triangle');

    // Quick controls visibility & sync
    if (!three && state.type === 'triangle') {
      quickControls.hidden = false;
      quickTri.hidden = false;
      quick3D.hidden = true;
      altBtn.setAttribute('aria-pressed', String(!!state.altitude));
      const solveLabels = { none: 'Solve: All', 'side-c': 'Find x', 'angle-b': 'Find θ', 'altitude-h': 'Find h' };
      solveBtn.textContent = solveLabels[state.unknown || 'none'] || 'Solve: All';
      solveBtn.setAttribute('aria-pressed', String((state.unknown || 'none') !== 'none'));
    } else if (!three) {
      quickControls.hidden = true;
    } else {
      quickControls.hidden = false;
      quickTri.hidden = true;
      quick3D.hidden = false;
      const hasBoth = state.mode === '3d-cyl' || state.mode === '3d-cone';
      modeSeg.hidden = !hasBoth;
      if (hasBoth && (state.unfold || 0) > 0) preferred3DTab = 'unfold';
      if (state.mode === '3d-sphere') activeQuickKind = 'slice';
      else if (state.mode === '3d-conjoined') activeQuickKind = 'joint';
      else if (hasBoth) activeQuickKind = preferred3DTab;
      else activeQuickKind = 'unfold';

      segUnfold.setAttribute('aria-pressed', String(activeQuickKind === 'unfold'));
      segSlice.setAttribute('aria-pressed', String(activeQuickKind === 'slice'));

      const isAnim = state.animating === activeQuickKind;
      if (activeQuickKind === 'unfold') {
        const v = Math.round(state.unfold || 0);
        quickRange.min = '0'; quickRange.max = '100'; quickRange.value = String(v);
        quickRange.setAttribute('aria-label', 'Unfold net percentage');
        quickVal.textContent = v + '%';
        playBtn.innerHTML = icon(isAnim ? 'pause' : 'play') + '<span>' + (isAnim ? 'Pause' : v >= 50 ? 'Fold' : 'Unfold') + '</span>';
      } else if (activeQuickKind === 'slice') {
        const v = Math.round(state.slice || 0);
        quickRange.min = '-100'; quickRange.max = '100'; quickRange.value = String(v);
        quickRange.setAttribute('aria-label', 'Slicing plane height');
        quickVal.textContent = $('slice-h') ? $('slice-h').textContent : String(v);
        playBtn.innerHTML = icon(isAnim ? 'pause' : 'play') + '<span>' + (isAnim ? 'Pause' : 'Sweep') + '</span>';
      } else {
        const v = Math.round(state.joint || 0);
        quickRange.min = '0'; quickRange.max = '100'; quickRange.value = String(v);
        quickRange.setAttribute('aria-label', 'Separate composite joint');
        quickVal.textContent = v + '%';
        playBtn.innerHTML = icon(isAnim ? 'pause' : 'play') + '<span>' + (isAnim ? 'Pause' : v >= 50 ? 'Join' : 'Separate') + '</span>';
      }
    }

    const eq = formatEquationLines(state);
    formula.replaceChildren();
    eq.forEach((text, i) => {
      if (!text) return;
      const line = document.createElement(i ? 'small' : 'span');
      line.textContent = text;
      formula.append(line);
    });
  }

  refresh();
  return { refresh, openPanel };
}
