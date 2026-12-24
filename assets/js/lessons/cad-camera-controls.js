// CAD Camera Controls: the orbit, pan and zoom practice view and its missions.
// Loaded by lessons/3d-design/cad-and-printing/cad-camera-controls.html
/* ═══════════════════════════════════════════════════════════════
   CAD CAMERA CONTROLS — upgraded engine
   - Two control schemes (Tinkercad / Fusion 360) with distinct
     mouse-button mappings and instruction text
   - Term-card focus locking (constrains canvas to one input type)
   - Orbit accumulator threshold for mission validation
   - Real-time telemetry bound from camera matrix
   - Mission completion pulse animation
═══════════════════════════════════════════════════════════════ */
  const canvas = document.getElementById('cadCanvas');
  const ctx = canvas.getContext('2d');

  /* ── DOM refs ─────────────────────────────────────────── */
  const termName        = document.getElementById('termName');
  const termDescription = document.getElementById('termDescription');
  const viewValue       = document.getElementById('viewValue');
  const projectionValue = document.getElementById('projectionValue');
  const zoomValue       = document.getElementById('zoomValue');
  const anglesValue     = document.getElementById('anglesValue');
  const focusBanner     = document.getElementById('focusBanner');
  const focusLockLabel  = document.getElementById('focusLockLabel');
  const unlockFocusBtn  = document.getElementById('unlockFocus');
  const canvasLockPill  = document.getElementById('canvasLockPill');
  const schemeHint      = document.getElementById('schemeHint');
  const viewerNote      = document.getElementById('viewerNote');
  const scOrbit         = document.getElementById('sc-orbit');
  const scPan           = document.getElementById('sc-pan');
  const scHome          = document.getElementById('sc-home');

  const labRoot          = document.querySelector('.d3-original-reference') || document;
  const modeButtons      = Array.from(labRoot.querySelectorAll('[data-mode]'));
  const actionButtons    = Array.from(labRoot.querySelectorAll('[data-action]'));
  const presetButtons    = Array.from(labRoot.querySelectorAll('[data-preset]'));
  const termCards        = Array.from(labRoot.querySelectorAll('.cadnav-term-card'));
  const missionItems     = Array.from(labRoot.querySelectorAll('[data-mission]'));
  const resetMissionBtn  = document.getElementById('resetMission');
  const schemeBtns       = Array.from(labRoot.querySelectorAll('[data-scheme]'));

  /* ── Control scheme definitions ───────────────────────── */
  const SCHEMES = {
    tinkercad: {
      name:         'Tinkercad',
      orbitButton:  0,     // left mouse button = orbit
      panButton:    2,     // right mouse button = pan
      panModifier:  null,  // no modifier needed
      note:         'Tinkercad: left-drag to orbit · right-drag to pan · scroll to zoom. Click a Core Terms card to isolate and lock that control.',
      schemeHint:   'Left-drag: Orbit · Right-drag: Pan · Scroll: Zoom',
      scOrbit:      '<kbd>L-drag</kbd> Orbit',
      scPan:        '<kbd>R-drag</kbd> Pan',
      scHome:       '<kbd>4</kbd> Home',
    },
    fusion: {
      name:         'Fusion 360',
      orbitButton:  1,     // middle mouse button = orbit
      panButton:    1,     // middle mouse + Shift = pan
      panModifier:  'shift',
      note:         'Fusion 360: middle-drag to orbit · Shift+middle-drag to pan · scroll to zoom. Click a Core Terms card to isolate that control.',
      schemeHint:   'Mid-drag: Orbit · Shift+Mid-drag: Pan · Scroll: Zoom',
      scOrbit:      '<kbd>Mid-drag</kbd> Orbit',
      scPan:        '<kbd>Shift</kbd>+<kbd>Mid</kbd> Pan',
      scHome:       '<kbd>Home</kbd> key',
    },
  };

  /* ── Engine state ─────────────────────────────────────── */
  const state = {
    mode:       'orbit',
    yaw:        -0.75,
    pitch:      -0.52,
    zoom:       1.08,
    panX:       0,
    panY:       0,
    projection: 'perspective',
    dragging:   false,
    activeTerm: 'orbit',
  };

  let currentScheme = 'tinkercad';   // 'tinkercad' | 'fusion'
  let focusLock     = null;          // null | 'orbit' | 'pan' | 'zoom'
  let orbitAccum    = 0;             // cumulative radians orbited this session
  const ORBIT_THRESHOLD = 0.48;      // ~27° — meaningful orbit for mission credit

  /* ── Mission state ────────────────────────────────────── */
  const missions = { orbit: false, pan: false, zoom: false, preset: false, home: false };

  const viewport = { width: 0, height: 0 };

  /* ── Preset views ─────────────────────────────────────── */
  const presets = {
    front: { label: 'Front',      yaw: 0,              pitch: 0                   },
    right: { label: 'Right',      yaw: Math.PI / 2,    pitch: 0                   },
    left:  { label: 'Left',       yaw: -Math.PI / 2,   pitch: 0                   },
    back:  { label: 'Back',       yaw: Math.PI,        pitch: 0                   },
    top:   { label: 'Top',        yaw: 0,              pitch: -Math.PI / 2 + 0.001 },
    iso:   { label: 'Isometric',  yaw: -0.75,          pitch: -0.52               },
    home:  { label: 'Home',       yaw: -0.75,          pitch: -0.52               },
  };

  /* ── Term copy ────────────────────────────────────────── */
  const termCopy = {
    orbit:  { title: 'Orbit',             description: 'Orbit rotates the camera around the model so you can inspect it from new angles without changing the model itself.' },
    pan:    { title: 'Pan',               description: 'Pan slides the camera window left, right, up, or down. Use it when the angle is correct but the part is not centred.' },
    zoom:   { title: 'Zoom',              description: 'Zoom changes your distance from the model. Move in for detail inspection, move out for a full-part overview.' },
    home:   { title: 'Home View',         description: 'Home view returns the camera to a safe reference angle — the quick recovery move when the part feels lost in space.' },
    cube:   { title: 'Orientation Cube',  description: 'The orientation cube snaps the camera to standard views like front, top, and right so work starts from a known direction.' },
    axis:   { title: 'Axes',              description: 'X, Y, and Z axes show left-right, up-down, and depth. Watch the coloured fins on the calibration part as you orbit.' },
    matcap: { title: 'Matcap',            description: 'A matcap (material capture) is a sphere image that wraps onto a 3D mesh using surface normals to simulate lighting and reflection without a full render. Used in Blender, ZBrush, and Nomad Sculpt.' },
    mesh:   { title: 'Polygon Mesh',      description: 'A polygon mesh is the set of vertices, edges, and faces defining a 3D shape. Surface normals on each face point outward and determine how light and matcaps interact with the surface.' },
  };

  /* ══ CALIBRATION BRACKET GEOMETRY ═══════════════════════
     An asymmetrical L-bracket with explicit X/Y/Z axis fins
     so orientation changes are immediately obvious.
  ═══════════════════════════════════════════════════════ */
  function cuboid(minX, minY, minZ, maxX, maxY, maxZ, fills) {
    const vertices = [
      { x: minX, y: minY, z: minZ }, { x: maxX, y: minY, z: minZ },
      { x: maxX, y: maxY, z: minZ }, { x: minX, y: maxY, z: minZ },
      { x: minX, y: minY, z: maxZ }, { x: maxX, y: minY, z: maxZ },
      { x: maxX, y: maxY, z: maxZ }, { x: minX, y: maxY, z: maxZ },
    ];
    const faces = [
      { indices: [4,5,6,7], fill: fills.front  },
      { indices: [0,1,2,3], fill: fills.back   },
      { indices: [0,4,7,3], fill: fills.left   },
      { indices: [1,5,6,2], fill: fills.right  },
      { indices: [3,2,6,7], fill: fills.top    },
      { indices: [0,1,5,4], fill: fills.bottom },
    ];
    return { vertices, faces };
  }

  const solids = [
    // ── Base plate (blue-steel) ──────────────────────────
    cuboid(-92, -60, -70, 92, -8, 70, {
      front: '#5e8bad', back: '#274155', left: '#36586f',
      right: '#487494', top: '#8dd1ff', bottom: '#243544',
    }),
    // ── Raised tower on right-back (amber) — asymmetrical ─
    cuboid(18, -8, -70, 92, 52, -22, {
      front: '#af7a39', back: '#6f4d1e', left: '#8b622d',
      right: '#9d6e31', top: '#f4bb6f', bottom: '#62451b',
    }),
    // ── Step block on left (teal) ────────────────────────
    cuboid(-92, -8, 20, -28, 18, 70, {
      front: '#56b6ae', back: '#1f5f5a', left: '#2b7f78',
      right: '#3a9b91', top: '#7ce1d7', bottom: '#1c4845',
    }),
    // ── Mounting ear front-right (warm grey) ─────────────
    cuboid(60, -8, 30, 92, 6, 70, {
      front: '#8fa8b8', back: '#3d5464', left: '#5c7888',
      right: '#6e8ea0', top: '#c4dae8', bottom: '#2e3f4c',
    }),

    /* ── AXIS INDICATOR FINS ──────────────────────────────
       Thin slabs anchored at model centre, one per axis.
       Their colour and direction make orientation obvious.
    ─────────────────────────────────────────────────────── */
    // X-axis fin — red, runs along X from –92 to +92
    cuboid(-92, -52, -7, 92, -44, 7, {
      front: '#ff4444', back: '#991a1a', left: '#cc2222',
      right: '#ff3333', top: '#ff6666', bottom: '#661111',
    }),
    // Y-axis fin — green, runs along Y (up) from base to top
    cuboid(-7, -60, -7, 7, 56, 7, {
      front: '#22dd55', back: '#0d5522', left: '#19aa44',
      right: '#1acc55', top: '#55ff88', bottom: '#0a3318',
    }),
    // Z-axis fin — blue, runs along Z from –70 to +70
    cuboid(-7, -52, -70, 7, -44, 70, {
      front: '#3399ff', back: '#1a3d7a', left: '#2266cc',
      right: '#2277ee', top: '#66bbff', bottom: '#142d5c',
    }),
  ];

  /* ── Helpers ──────────────────────────────────────────── */
  function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }

  function angleDistance(a, b) {
    let diff = (a - b) % (Math.PI * 2);
    if (diff > Math.PI)  diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff);
  }

  /* ── Scheme management ────────────────────────────────── */
  function applyScheme(key) {
    currentScheme = key;
    const s = SCHEMES[key];
    schemeBtns.forEach(b => b.classList.toggle('is-active', b.dataset.scheme === key));
    schemeHint.textContent  = s.schemeHint;
    viewerNote.textContent  = s.note;
    scOrbit.innerHTML = s.scOrbit;
    scPan.innerHTML   = s.scPan;
    scHome.innerHTML  = s.scHome;
  }

  schemeBtns.forEach(btn => {
    btn.addEventListener('click', () => applyScheme(btn.dataset.scheme));
  });

  /* ── Focus lock management ────────────────────────────── */
  function setFocusLock(lock) {
    focusLock = lock;
    const lockNames = { orbit: 'Orbit only', pan: 'Pan only', zoom: 'Zoom only (scroll)' };
    if (lock) {
      focusLockLabel.textContent = lockNames[lock] || lock;
      focusBanner.hidden = false;
      canvasLockPill.textContent = lockNames[lock];
      canvasLockPill.classList.add('visible');
    } else {
      focusBanner.hidden = true;
      canvasLockPill.classList.remove('visible');
    }
  }

  unlockFocusBtn.addEventListener('click', () => {
    setFocusLock(null);
    termCards.forEach(c => c.classList.remove('is-locked'));
  });

  /* ── Term card interaction with focus lock ────────────── */
  function setActiveTerm(termKey) {
    const entry = termCopy[termKey];
    if (!entry) return;
    state.activeTerm = termKey;
    termName.textContent = entry.title;
    termDescription.textContent = entry.description;
    termCards.forEach(card => card.classList.toggle('is-active', card.dataset.term === termKey));
  }

  termCards.forEach(card => {
    const activate = () => {
      const term = card.dataset.term;
      setActiveTerm(term);

      // Lockable terms: orbit, pan, zoom
      if (['orbit','pan','zoom'].includes(term)) {
        const alreadyLocked = focusLock === term;
        termCards.forEach(c => c.classList.remove('is-locked'));
        if (alreadyLocked) {
          setFocusLock(null);       // click same card = unlock
        } else {
          setFocusLock(term);
          card.classList.add('is-locked');
        }
      } else {
        setFocusLock(null);         // home/cube/axis = unlock
        termCards.forEach(c => c.classList.remove('is-locked'));
      }
    };

    card.addEventListener('click', activate);
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
    });
  });

  /* ── Mission state machine ────────────────────────────── */
  function markMission(key) {
    if (!(key in missions) || missions[key]) return;
    missions[key] = true;
    // Animate only the newly-completed item
    const item = missionItems.find(el => el.dataset.mission === key);
    if (item) {
      item.classList.remove('is-done');            // reset to re-trigger animation
      void item.offsetWidth;                       // force reflow
      item.classList.add('is-done');
    }
  }

  function resetMissions() {
    Object.keys(missions).forEach(k => { missions[k] = false; });
    orbitAccum = 0;
    missionItems.forEach(el => el.classList.remove('is-done'));
  }

  resetMissionBtn.addEventListener('click', resetMissions);

  /* ── Canvas resize ────────────────────────────────────── */
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr  = window.devicePixelRatio || 1;
    viewport.width  = rect.width;
    viewport.height = rect.height;
    canvas.width  = Math.round(rect.width  * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawScene();
  }

  /* ── 3D projection ────────────────────────────────────── */
  function rotatePoint(point) {
    const cy = Math.cos(state.yaw),   sy = Math.sin(state.yaw);
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    const x1 = point.x * cy - point.z * sy;
    const z1 = point.x * sy + point.z * cy;
    return { x: x1, y: point.y * cp - z1 * sp, z: point.y * sp + z1 * cp };
  }

  function projectRotated(rotated) {
    const cx = viewport.width  / 2 + state.panX;
    const cy = viewport.height / 2 + state.panY;
    if (state.projection === 'orthographic') {
      const sc = 1.3 * state.zoom;
      return { x: cx + rotated.x * sc, y: cy - rotated.y * sc, depth: rotated.z };
    }
    const dist  = 420;
    const focal = 230 * state.zoom;
    const depth = dist + rotated.z;
    const sc    = focal / depth;
    return { x: cx + rotated.x * sc, y: cy - rotated.y * sc, depth: rotated.z };
  }

  function transformPoint(point) {
    const rotated    = rotatePoint(point);
    const projected  = projectRotated(rotated);
    return { x: projected.x, y: projected.y, depth: projected.depth, rotated };
  }

  /* ── Draw helpers ─────────────────────────────────────── */
  function drawPolygon(points, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
  }

  function drawWorkplane() {
    const plane = [
      transformPoint({x:-220,y:-60,z:-220}), transformPoint({x:220,y:-60,z:-220}),
      transformPoint({x:220,y:-60,z:220}),   transformPoint({x:-220,y:-60,z:220}),
    ];
    drawPolygon(plane, 'rgba(20,33,47,0.52)', 'rgba(118,149,174,0.18)', 1.2);
    ctx.strokeStyle = 'rgba(149,183,210,0.15)'; ctx.lineWidth = 1;
    for (let s = -180; s <= 180; s += 30) {
      const a = transformPoint({x:s,y:-60,z:-180}), b = transformPoint({x:s,y:-60,z:180});
      ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
      const c = transformPoint({x:-180,y:-60,z:s}), d = transformPoint({x:180,y:-60,z:s});
      ctx.beginPath(); ctx.moveTo(c.x,c.y); ctx.lineTo(d.x,d.y); ctx.stroke();
    }
  }

  function drawSolids() {
    const faces = [];
    solids.forEach(solid => {
      const tx = solid.vertices.map(transformPoint);
      solid.faces.forEach(face => {
        const pts = face.indices.map(i => tx[i]);
        const depth = pts.reduce((s,p) => s + p.depth, 0) / pts.length;
        faces.push({ pts, depth, fill: face.fill });
      });
    });
    faces.sort((a,b) => a.depth - b.depth);
    faces.forEach(f => drawPolygon(f.pts, f.fill, 'rgba(7,14,22,0.44)', 1.1));
  }

  function drawAxes() {
    const origin = transformPoint({x:0,y:-60,z:0});
    const axes = [
      { pt: transformPoint({x:140,y:-60,z:0}),  col: '#ff6644', label: 'X' },
      { pt: transformPoint({x:0,y:80,z:0}),      col: '#44ee77', label: 'Y' },
      { pt: transformPoint({x:0,y:-60,z:140}),   col: '#44aaff', label: 'Z' },
    ];
    axes.forEach(ax => {
      ctx.beginPath(); ctx.moveTo(origin.x,origin.y); ctx.lineTo(ax.pt.x,ax.pt.y);
      ctx.strokeStyle = ax.col; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = ax.col;
      ctx.beginPath(); ctx.arc(ax.pt.x,ax.pt.y,4.5,0,Math.PI*2); ctx.fill();
      ctx.font = '700 13px system-ui,sans-serif';
      ctx.fillText(ax.label, ax.pt.x+8, ax.pt.y-8);
    });
  }

  /* ── Live telemetry ───────────────────────────────────── */
  function detectViewLabel() {
    const cands = Object.values(presets);
    let best = { label: 'Custom', score: Infinity };
    cands.forEach(p => {
      const score = angleDistance(state.yaw, p.yaw) + Math.abs(state.pitch - p.pitch);
      if (score < best.score) best = { label: p.label, score };
    });
    if (best.score < 0.24) {
      if (best.label === 'Isometric' && Math.abs(state.panX) < 3 && Math.abs(state.panY) < 3 && Math.abs(state.zoom - 1.08) < 0.04) return 'Home';
      return best.label;
    }
    return 'Custom';
  }

  function updateStatus() {
    const viewLabel = detectViewLabel();

    // Bind camera matrix → sidebar telemetry
    viewValue.textContent       = viewLabel;
    projectionValue.textContent = state.projection === 'perspective' ? 'Perspective' : 'Orthographic';
    zoomValue.textContent       = `${Math.round(state.zoom * 100)}%`;
    anglesValue.textContent     = `${Math.round(state.yaw * 180 / Math.PI)}° / ${Math.round(state.pitch * 180 / Math.PI)}°`;

    modeButtons.forEach(b => b.classList.toggle('is-active', b.dataset.mode === state.mode));
    presetButtons.forEach(b => {
      const p = presets[b.dataset.preset];
      const active = p && (p.label === viewLabel || (b.dataset.preset === 'home' && viewLabel === 'Home'));
      b.classList.toggle('is-active', Boolean(active));
    });

    canvas.classList.toggle('is-panning',  state.mode === 'pan' && !state.dragging);
    canvas.classList.toggle('is-dragging', state.dragging);
  }

  /* ── Render loop ──────────────────────────────────────── */
  function drawScene() {
    if (!viewport.width || !viewport.height) return;
    ctx.clearRect(0, 0, viewport.width, viewport.height);

    const bg = ctx.createLinearGradient(0, 0, 0, viewport.height);
    bg.addColorStop(0, '#101924'); bg.addColorStop(1, '#152536');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, viewport.width, viewport.height);

    ctx.fillStyle = 'rgba(115,168,207,0.1)';
    ctx.beginPath();
    ctx.ellipse(viewport.width/2, viewport.height*0.18, viewport.width*0.34, viewport.height*0.24, 0, 0, Math.PI*2);
    ctx.fill();

    drawWorkplane();
    drawSolids();
    drawAxes();
    updateStatus();
  }

  /* ── Camera actions ───────────────────────────────────── */
  function setMode(mode) {
    state.mode = mode;
    setActiveTerm(mode === 'pan' ? 'pan' : 'orbit');
    updateStatus();
  }

  function setPreset(name) {
    const p = presets[name];
    state.yaw   = p.yaw;
    state.pitch = p.pitch;
    state.panX  = 0;
    state.panY  = 0;
    if (name === 'home' || name === 'iso') state.zoom = 1.08;
    setActiveTerm(name === 'home' ? 'home' : 'cube');
    markMission('preset');
    if (name === 'home') markMission('home');
    drawScene();
  }

  function changeZoom(mult) {
    if (focusLock && focusLock !== 'zoom') return;  // locked to another mode
    state.zoom = clamp(state.zoom * mult, 0.55, 2.6);
    setActiveTerm('zoom');
    markMission('zoom');
    drawScene();
  }

  function fitView() {
    state.panX = 0; state.panY = 0; state.zoom = 1.08;
    setActiveTerm('home');
    drawScene();
  }

  function toggleProjection() {
    state.projection = state.projection === 'perspective' ? 'orthographic' : 'perspective';
    drawScene();
  }

  /* ── Pointer input — scheme-aware, focus-locked ───────── */
  /* Resolve what drag action a pointerdown event maps to,
     given the current scheme and focus lock state.           */
  function resolvePointerAction(event) {
    const sc = SCHEMES[currentScheme];

    if (currentScheme === 'tinkercad') {
      if (event.button === sc.orbitButton) {   // left button
        if (focusLock === 'zoom') return null;
        if (focusLock === 'pan' || (focusLock !== 'orbit' && state.mode === 'pan')) return 'pan';
        return 'orbit';
      }
      if (event.button === sc.panButton || event.button === 1) { // right or middle = pan
        if (focusLock === 'orbit' || focusLock === 'zoom') return null;
        return 'pan';
      }
      return null;
    }

    // Fusion 360
    if (event.button === 0 && (focusLock === 'pan' || (focusLock !== 'orbit' && focusLock !== 'zoom' && state.mode === 'pan'))) {
      return 'pan';
    }
    if (event.button === 1) {                 // middle button
      if (event.shiftKey) {
        if (focusLock === 'orbit' || focusLock === 'zoom') return null;
        return 'pan';
      }
      if (focusLock === 'pan' || focusLock === 'zoom') return null;
      return 'orbit';
    }
    return null;
  }

  let dragOrigin  = null;
  let dragAction  = null;    // resolved action for current drag

  canvas.addEventListener('contextmenu', e => e.preventDefault());

  canvas.addEventListener('pointerdown', event => {
    dragAction = resolvePointerAction(event);
    if (!dragAction) return;

    dragOrigin = { x: event.clientX, y: event.clientY };
    state.mode = dragAction;
    state.dragging = true;
    try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
    updateStatus();
  });

  canvas.addEventListener('pointermove', event => {
    if (!state.dragging || !dragOrigin || !dragAction) return;
    const dx = event.clientX - dragOrigin.x;
    const dy = event.clientY - dragOrigin.y;
    dragOrigin = { x: event.clientX, y: event.clientY };

    if (dragAction === 'orbit') {
      const dyaw   = dx * 0.012;
      const dpitch = dy * 0.012;
      state.yaw   += dyaw;
      state.pitch  = clamp(state.pitch + dpitch, -1.45, 1.45);
      orbitAccum  += Math.abs(dyaw) + Math.abs(dpitch);
      setActiveTerm('orbit');
      if (orbitAccum >= ORBIT_THRESHOLD) markMission('orbit');
    } else {
      state.panX += dx;
      state.panY += dy;
      setActiveTerm('pan');
      // Pan mission: must slide part noticeably off-centre
      if (Math.abs(state.panX) > 30 || Math.abs(state.panY) > 30) markMission('pan');
    }
    drawScene();
  });

  function endDrag(event) {
    if (!state.dragging) return;
    state.dragging = false;
    dragOrigin     = null;
    dragAction     = null;
    try { canvas.releasePointerCapture(event.pointerId); } catch (_) {}
    updateStatus();
  }

  canvas.addEventListener('pointerup',     endDrag);
  canvas.addEventListener('pointerleave',  endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    changeZoom(event.deltaY < 0 ? 1.08 : 0.92);
  }, { passive: false });

  /* ── Toolbar buttons ──────────────────────────────────── */
  modeButtons.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  actionButtons.forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.action;
    if (a === 'zoom-in')    changeZoom(1.12);
    if (a === 'zoom-out')   changeZoom(0.89);
    if (a === 'fit')        fitView();
    if (a === 'projection') toggleProjection();
    if (a === 'home')       setPreset('home');
  }));

  presetButtons.forEach(b => b.addEventListener('click', () => setPreset(b.dataset.preset)));

  /* ── Keyboard shortcuts ───────────────────────────────── */
  const refDetails = document.querySelector('.d3-original-reference');
  window.addEventListener('keydown', event => {
    if (refDetails && !refDetails.open) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"], [data-creation-app]')) return;

    const orbitAllowed = !focusLock || focusLock === 'orbit';
    const panAllowed   = !focusLock || focusLock === 'pan';

    if (event.shiftKey && event.key === 'ArrowLeft')  { if (!panAllowed) return; event.preventDefault(); state.panX -= 12; setActiveTerm('pan'); markMission('pan'); drawScene(); return; }
    if (event.shiftKey && event.key === 'ArrowRight') { if (!panAllowed) return; event.preventDefault(); state.panX += 12; setActiveTerm('pan'); markMission('pan'); drawScene(); return; }
    if (event.shiftKey && event.key === 'ArrowUp')    { if (!panAllowed) return; event.preventDefault(); state.panY -= 12; setActiveTerm('pan'); markMission('pan'); drawScene(); return; }
    if (event.shiftKey && event.key === 'ArrowDown')  { if (!panAllowed) return; event.preventDefault(); state.panY += 12; setActiveTerm('pan'); markMission('pan'); drawScene(); return; }

    if (event.key === 'ArrowLeft')  { if (!orbitAllowed) return; event.preventDefault(); state.yaw -= 0.08; orbitAccum += 0.08; setActiveTerm('orbit'); if (orbitAccum >= ORBIT_THRESHOLD) markMission('orbit'); drawScene(); }
    if (event.key === 'ArrowRight') { if (!orbitAllowed) return; event.preventDefault(); state.yaw += 0.08; orbitAccum += 0.08; setActiveTerm('orbit'); if (orbitAccum >= ORBIT_THRESHOLD) markMission('orbit'); drawScene(); }
    if (event.key === 'ArrowUp')    { if (!orbitAllowed) return; event.preventDefault(); state.pitch = clamp(state.pitch-0.08,-1.45,1.45); orbitAccum += 0.08; setActiveTerm('orbit'); if (orbitAccum >= ORBIT_THRESHOLD) markMission('orbit'); drawScene(); }
    if (event.key === 'ArrowDown')  { if (!orbitAllowed) return; event.preventDefault(); state.pitch = clamp(state.pitch+0.08,-1.45,1.45); orbitAccum += 0.08; setActiveTerm('orbit'); if (orbitAccum >= ORBIT_THRESHOLD) markMission('orbit'); drawScene(); }

    if (event.key === '+' || event.key === '=') { event.preventDefault(); changeZoom(1.08); }
    if (event.key === '-')  { event.preventDefault(); changeZoom(0.92); }
    if (event.key === '1')  { event.preventDefault(); setPreset('front'); }
    if (event.key === '2')  { event.preventDefault(); setPreset('right'); }
    if (event.key === '3')  { event.preventDefault(); setPreset('top');   }
    if (event.key === '4')  { event.preventDefault(); setPreset('home');  }
    if (event.key === 'Home') { event.preventDefault(); setPreset('home'); }  // Fusion 360 key
    if (event.key === 'f' || event.key === 'F') { event.preventDefault(); fitView(); } // Tinkercad fit
  });

  /* ── Toolbar "More tools" progressive disclosure ─────── */
  const toolbarMoreBtn = document.getElementById('toolbarMoreBtn');
  const toolbarSecondary = document.getElementById('toolbarSecondary');
  if (toolbarMoreBtn && toolbarSecondary) {
    toolbarMoreBtn.addEventListener('click', () => {
      const open = toolbarSecondary.classList.toggle('is-open');
      toolbarMoreBtn.setAttribute('aria-expanded', String(open));
      toolbarMoreBtn.textContent = open ? 'Less tools ▴' : 'More tools ▾';
    });
  }

  /* ── Init ─────────────────────────────────────────────── */
  window.addEventListener('resize', resizeCanvas);
  if (refDetails) {
    refDetails.addEventListener('toggle', () => {
      if (refDetails.open) {
        SimKit.frame('#cadCanvas', resizeCanvas);
      }
    });
  }
  applyScheme('tinkercad');
  setActiveTerm('orbit');
  resetMissions();
  resizeCanvas();
