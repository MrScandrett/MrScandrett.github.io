/* Relativistic Black Hole Observatory & Astrophysics Field Guide */
(() => {
  'use strict';

  const SCRIPT_SRC = (document.currentScript && document.currentScript.src) || location.href;
  const TAU = Math.PI * 2;
  const REDUCE_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ========================================================================
   * A. TARGET CATALOG
   * ====================================================================== */
  const TARGETS = {
    sgr: {
      id: 'sgr',
      mode: 0,
      name: 'Sagittarius A*',
      kind: 'Supermassive · Milky Way Galactic Center',
      scale: '4.3 million Suns · 26,670 light-years away',
      massText: '4.3 × 10⁶ M☉',
      rsText: '12.7M km (0.085 AU)',
      shadowText: '~66M km (52 μas)',
      distanceText: '26,670 light-years',
      angle: 72,
      spin: 0.70,
      dist: 13.5,
      palette: ['#a8321b', '#ff9442', '#fff0bc'],
      note: 'At the center of our galaxy, S-stars orbit an unseen 4.3-million-solar-mass compact object. In 2022 the Event Horizon Telescope resolved a bright ring of 1.3 mm radio emission surrounding its dark central shadow.',
      source: 'https://www.eso.org/public/science/EHT-MilkyWay/',
      presetMassLog: Math.log10(4.3e6)
    },
    cygnus: {
      id: 'cygnus',
      mode: 1,
      name: 'Cygnus X-1',
      kind: 'Stellar-Mass X-Ray Binary · Cygnus',
      scale: '21.2 Suns · 7,200 light-years away',
      massText: '21.2 M☉',
      rsText: '62.6 km (city-scale)',
      shadowText: '~325 km across',
      distanceText: '7,200 light-years',
      angle: 42,
      spin: 0.92,
      dist: 15.2,
      palette: ['#4865c4', '#7dc1ff', '#f2f8ff'],
      note: 'A 21-solar-mass black hole locked in a 5.6-day orbit with the blue supergiant HDE 226868. Stellar wind captured from the companion spirals inward, heating to millions of degrees and shining brightly in X-rays.',
      source: 'https://svs.gsfc.nasa.gov/14149/',
      presetMassLog: Math.log10(21.2)
    },
    m87: {
      id: 'm87',
      mode: 2,
      name: 'M87*',
      kind: 'Supermassive · Virgo Cluster Core',
      scale: '6.5 billion Suns · 55 million light-years away',
      massText: '6.5 × 10⁹ M☉',
      rsText: '19.2B km (~128 AU)',
      shadowText: '~665 AU (42 μas)',
      distanceText: '55 million light-years',
      angle: 17,
      spin: 0.85,
      dist: 14.5,
      palette: ['#912814', '#ff7e26', '#ffe3a3'],
      note: 'At the heart of giant elliptical galaxy Messier 87, twisted magnetic fields near the event horizon launch a relativistic plasma jet 5,000 light-years long. In 2019 M87* became the first black hole shadow ever imaged.',
      source: 'https://www.eso.org/public/images/eso2208-eht-mwe/',
      presetMassLog: Math.log10(6.5e9)
    }
  };

  /* ========================================================================
   * B. SPACEENGINE-GRADE OBSERVATORY (WEBGL 1 GEODESIC RAY-TRACER + 2D FALLBACK)
   * ====================================================================== */
  function initObservatory(onTargetSync) {
    const deck = document.querySelector('.bh-deck');
    const canvas = document.getElementById('bh-canvas');
    const overlaySvg = document.getElementById('bh-anatomy-overlay');
    const destination = document.getElementById('destination');
    const slider = document.getElementById('flight');
    const spinSlider = document.getElementById('bh-spin');
    const incOut = document.getElementById('flight-out');
    const spinOut = document.getElementById('spin-out');

    const btnDoppler = document.getElementById('btn-doppler');
    const btnAnatomy = document.getElementById('btn-anatomy');
    const btnRadio = document.getElementById('btn-radio');
    const btnMotion = document.getElementById('motion');
    const btnReset = document.getElementById('btn-reset');
    const btnFull = document.getElementById('btn-fullscreen');

    const targetScaleEl = document.getElementById('target-scale');
    const targetNameEl = document.getElementById('target-name');
    const targetKindEl = document.getElementById('target-kind');
    const targetNoteEl = document.getElementById('target-note');
    const targetSourceEl = document.getElementById('target-source');

    const hudName = document.getElementById('hud-name');
    const hudMass = document.getElementById('hud-mass');
    const hudRs = document.getElementById('hud-rs');
    const hudShadow = document.getElementById('hud-shadow');
    const hudDist = document.getElementById('hud-dist');
    const hudView = document.getElementById('hud-view');

    const state = {
      targetKey: destination.value || 'sgr',
      inclination: Number(slider.value) || 72,
      spin: Number(spinSlider.value) || 0.70,
      azimuth: 0.36,
      dist: 13.5,
      doppler: true,
      anatomy: false,
      radio: false,
      running: !REDUCE_MOTION,
      time: 0,
      dirty: true,
      fovY: 46 * Math.PI / 180
    };

    // Sky texture
    const skyImg = new Image();
    skyImg.crossOrigin = 'anonymous';
    const skyUrl = new URL('../../textures/solar-system/milky-way-1k.webp', SCRIPT_SRC).href;

    // Try WebGL 1 initialization
    const gl = canvas.getContext('webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance'
    }) || canvas.getContext('experimental-webgl', {
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false
    });

    let renderer = null;
    if (gl) {
      renderer = createWebGLRenderer(gl, skyImg, () => { state.dirty = true; });
    }
    if (!renderer) {
      const fresh = canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      renderer = create2DFallbackRenderer(fresh, skyImg, () => { state.dirty = true; });
    }

    skyImg.onload = () => {
      renderer.uploadSky();
      state.dirty = true;
    };
    skyImg.src = skyUrl;

    function updateTelemetry() {
      const t = TARGETS[state.targetKey];
      const incDeg = Math.round(state.inclination);
      incOut.value = incDeg + '°';
      slider.value = String(incDeg);
      slider.setAttribute('aria-valuetext', incDeg + ' degrees inclination');

      const spinStr = state.spin.toFixed(2);
      spinOut.value = 'a* = ' + spinStr;
      spinSlider.value = spinStr;
      spinSlider.setAttribute('aria-valuetext', 'Spin parameter ' + spinStr);

      if (hudName) hudName.textContent = t.name;
      if (hudMass) hudMass.textContent = t.massText;
      if (hudRs) hudRs.textContent = t.rsText;
      if (hudShadow) hudShadow.textContent = t.shadowText;
      if (hudDist) hudDist.textContent = t.distanceText;
      if (hudView) hudView.textContent = incDeg + '° · a* ' + spinStr;

      btnDoppler.setAttribute('aria-pressed', String(state.doppler));
      btnDoppler.textContent = state.doppler ? 'Doppler: ON' : 'Doppler: OFF';
      btnAnatomy.setAttribute('aria-pressed', String(state.anatomy));
      btnRadio.setAttribute('aria-pressed', String(state.radio));
      btnMotion.textContent = state.running ? 'Pause' : 'Resume';
      btnMotion.setAttribute('aria-pressed', String(!state.running));
    }

    function updateAnatomyOverlay(cssW, cssH) {
      if (!overlaySvg) return;
      overlaySvg.toggleAttribute('hidden', !state.anatomy);
      if (!state.anatomy || cssW < 10 || cssH < 10) return;

      const f = 1 / Math.tan(state.fovY * 0.5);
      // Angular radii from Schwarzschild observer at distance D:
      // Event horizon apparent screen radius ~ 1.0 / sqrt(D^2 - 1) (unbent),
      // while the gravitational shadow edge has impact parameter b_crit = 2.598 r_s.
      const D = state.dist;
      const pxPerUnit = (cssH * 0.5) * f / D;
      const rShadow = 2.598 * pxPerUnit * (1 + 0.35 / D);
      const rPhoton = 1.50 * pxPerUnit * (1 + 0.55 / D);
      const rHorizon = 1.00 * pxPerUnit;
      const cx = cssW * 0.5;
      const cy = cssH * 0.5;

      const iscoR = (3.0 - 1.42 * state.spin) * pxPerUnit;
      const iscoRy = Math.max(4, iscoR * Math.cos(state.inclination * Math.PI / 180));
      const labelEdgeX = Math.max(198, cx - rShadow - 24);
      const pillW = 190;
      const pillX = labelEdgeX - pillW;
      const rows = [
        { y: Math.max(152, cy - 92), tx: cx - rHorizon * 0.707, ty: cy - rHorizon * 0.707, color: '#ff8a8a', label: 'Event Horizon (1.0 r_s)' },
        { y: Math.max(188, cy - 38), tx: cx - rPhoton * 0.92, ty: cy - rPhoton * 0.38, color: '#ffd98a', label: 'Photon Sphere (1.5 r_s)' },
        { y: Math.min(cssH - 134, cy + 20), tx: cx - rShadow * 0.97, ty: cy + rShadow * 0.24, color: '#8fd8ff', label: 'Shadow Edge (2.6 r_s)' },
        { y: Math.min(cssH - 96, cy + 74), tx: cx - iscoR * 0.80, ty: cy + iscoRy * 0.60, color: '#a9f5c8', label: 'Disk Inner Edge (ISCO)' }
      ];

      overlaySvg.setAttribute('viewBox', `0 0 ${cssW} ${cssH}`);
      overlaySvg.innerHTML = `
        <g fill="none" stroke-linecap="round">
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rHorizon.toFixed(1)}" stroke="#ff7a7a" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.92" />
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rPhoton.toFixed(1)}" stroke="#ffd98a" stroke-width="1.6" stroke-dasharray="6 4" opacity="0.95" />
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rShadow.toFixed(1)}" stroke="#8fd8ff" stroke-width="1.8" opacity="0.95" />
          <ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${iscoR.toFixed(1)}" ry="${iscoRy.toFixed(1)}" stroke="#a9f5c8" stroke-width="1.3" stroke-dasharray="3 4" opacity="0.82" />
        </g>
        <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" font-weight="600">
          ${rows.map((r) => `
            <line x1="${r.tx.toFixed(1)}" y1="${r.ty.toFixed(1)}" x2="${labelEdgeX.toFixed(1)}" y2="${r.y.toFixed(1)}" stroke="${r.color}" stroke-width="1.2" opacity="0.92" />
            <rect x="${pillX.toFixed(1)}" y="${(r.y - 11).toFixed(1)}" width="${pillW}" height="22" rx="5" fill="rgba(5, 11, 22, 0.90)" stroke="${r.color}" stroke-width="1" stroke-opacity="0.7" />
            <text x="${(labelEdgeX - 8).toFixed(1)}" y="${(r.y + 4).toFixed(1)}" text-anchor="end" fill="${r.color}">${r.label}</text>
          `).join('')}
        </g>
      `;
    }

    function applyTarget(key) {
      const t = TARGETS[key] || TARGETS.sgr;
      state.targetKey = t.id;
      state.inclination = t.angle;
      state.spin = t.spin;
      state.dist = t.dist;
      state.azimuth = t.id === 'cygnus' ? 0.42 : t.id === 'm87' ? 0.18 : 0.34;
      state.dirty = true;

      if (targetScaleEl) targetScaleEl.textContent = t.scale;
      if (targetNameEl) targetNameEl.textContent = t.name;
      if (targetKindEl) targetKindEl.textContent = t.kind;
      if (targetNoteEl) targetNoteEl.textContent = t.note;
      if (targetSourceEl) {
        targetSourceEl.href = t.source;
        targetSourceEl.textContent = t.id === 'cygnus' ? 'NASA Visualization Record' : 'ESO / EHT Observation Record';
      }
      canvas.setAttribute('aria-label', `${t.name} interactive relativistic black hole simulation`);

      updateTelemetry();
      if (onTargetSync) onTargetSync(t);
    }

    // Sizing
    function syncSize() {
      const box = canvas.parentElement;
      const cssW = Math.max(1, box.clientWidth);
      const cssH = Math.max(1, box.clientHeight);
      const maxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const maxPixels = 1280 * 720;
      const dpr = Math.min(maxDpr, Math.sqrt(maxPixels / (cssW * cssH)));
      const pw = Math.max(2, Math.floor(cssW * dpr));
      const ph = Math.max(2, Math.floor(cssH * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
        state.dirty = true;
      }
      return { cssW, cssH, pw, ph };
    }

    function drawFrame() {
      const { cssW, cssH } = syncSize();
      renderer.render(state, TARGETS[state.targetKey]);
      updateAnatomyOverlay(cssW, cssH);
      state.dirty = false;
    }

    // Controls wiring
    destination.addEventListener('change', () => applyTarget(destination.value));
    slider.addEventListener('input', () => {
      state.inclination = Number(slider.value);
      state.dirty = true;
      updateTelemetry();
      drawFrame();
    });
    spinSlider.addEventListener('input', () => {
      state.spin = Number(spinSlider.value);
      state.dirty = true;
      updateTelemetry();
      drawFrame();
    });
    btnDoppler.addEventListener('click', () => {
      state.doppler = !state.doppler;
      state.dirty = true;
      updateTelemetry();
      drawFrame();
    });
    btnAnatomy.addEventListener('click', () => {
      state.anatomy = !state.anatomy;
      state.dirty = true;
      updateTelemetry();
      drawFrame();
    });
    btnRadio.addEventListener('click', () => {
      state.radio = !state.radio;
      state.dirty = true;
      updateTelemetry();
      drawFrame();
    });
    btnMotion.addEventListener('click', () => {
      state.running = !state.running;
      updateTelemetry();
    });
    btnReset.addEventListener('click', () => {
      state.radio = false;
      state.doppler = true;
      applyTarget(state.targetKey);
      drawFrame();
    });

    // Fullscreen (native + fixed fallback)
    let isExpanded = false;
    function syncFullscreenLabel() {
      const full = document.fullscreenElement === deck || isExpanded;
      btnFull.textContent = full ? 'Exit full screen' : 'Full screen';
      btnFull.setAttribute('aria-pressed', String(full));
      state.dirty = true;
      requestAnimationFrame(drawFrame);
    }
    btnFull.addEventListener('click', async () => {
      if (isExpanded) {
        isExpanded = false;
        deck.classList.remove('is-full');
        syncFullscreenLabel();
        return;
      }
      if (document.fullscreenElement === deck) {
        try { await document.exitFullscreen(); } catch { /* ignore */ }
        return;
      }
      if (deck.requestFullscreen && document.fullscreenEnabled) {
        let timedOut = false;
        try {
          await Promise.race([
            deck.requestFullscreen().then(() => {
              if (timedOut && document.fullscreenElement === deck) {
                if (isExpanded) {
                  isExpanded = false;
                  deck.classList.remove('is-full');
                  syncFullscreenLabel();
                } else {
                  document.exitFullscreen().catch(() => {});
                }
              }
            }).catch(() => {}),
            new Promise((resolve) => setTimeout(() => { timedOut = true; resolve(); }, 120))
          ]);
          if (document.fullscreenElement === deck) {
            syncFullscreenLabel();
            return;
          }
        } catch { /* fallback below */ }
      }
      isExpanded = true;
      deck.classList.add('is-full');
      syncFullscreenLabel();
    });
    document.addEventListener('fullscreenchange', syncFullscreenLabel);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (isExpanded || document.fullscreenElement === deck)) {
        isExpanded = false;
        deck.classList.remove('is-full');
        if (document.fullscreenElement === deck) {
          document.exitFullscreen().catch(() => {});
        }
        syncFullscreenLabel();
      }
    });

    // Pointer drag orbit + wheel zoom + pinch zoom
    const pointers = new Map();
    let dragStart = null;
    let pinchStart = null;
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) {
        dragStart = { x: e.clientX, y: e.clientY, az: state.azimuth, inc: state.inclination };
        deck.classList.add('is-dragging');
      } else if (pointers.size === 2) {
        const pts = [...pointers.values()];
        pinchStart = { d: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), dist: state.dist };
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1 && dragStart) {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        state.azimuth = dragStart.az - dx * 0.0065;
        state.inclination = clamp(dragStart.inc + dy * 0.25, 5, 88);
        state.dirty = true;
        updateTelemetry();
        if (!state.running) drawFrame();
      } else if (pointers.size === 2 && pinchStart) {
        const pts = [...pointers.values()];
        const dNow = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (dNow > 10) {
          state.dist = clamp(pinchStart.dist * (pinchStart.d / dNow), 7.0, 24.0);
          state.dirty = true;
          if (!state.running) drawFrame();
        }
      }
    });
    function endPointer(e) {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStart = null;
      if (pointers.size === 0) {
        dragStart = null;
        deck.classList.remove('is-dragging');
      }
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      state.dist = clamp(state.dist * Math.exp(e.deltaY * 0.001), 7.0, 24.0);
      state.dirty = true;
      if (!state.running) drawFrame();
    }, { passive: false });

    canvas.addEventListener('keydown', (e) => {
      let handled = true;
      if (e.key === 'ArrowLeft') state.azimuth -= 0.08;
      else if (e.key === 'ArrowRight') state.azimuth += 0.08;
      else if (e.key === 'ArrowUp') state.inclination = clamp(state.inclination - 3, 5, 88);
      else if (e.key === 'ArrowDown') state.inclination = clamp(state.inclination + 3, 5, 88);
      else if (e.key === '=' || e.key === '+') state.dist = clamp(state.dist - 0.8, 7.0, 24.0);
      else if (e.key === '-' || e.key === '_') state.dist = clamp(state.dist + 0.8, 7.0, 24.0);
      else if (e.key === ' ') { state.running = !state.running; }
      else handled = false;
      if (handled) {
        e.preventDefault();
        state.dirty = true;
        updateTelemetry();
        drawFrame();
      }
    });

    new ResizeObserver(() => {
      state.dirty = true;
      drawFrame();
    }).observe(canvas.parentElement);

    // Boot target & loop
    applyTarget(state.targetKey);
    drawFrame();

    const raf = SimKit.raf(canvas);
    let lastTs = null;
    function tick(ts) {
      if (lastTs === null) lastTs = ts;
      const dt = Math.min((ts - lastTs) / 1000, 0.1);
      lastTs = ts;
      if (state.running) {
        state.time += dt;
        drawFrame();
      } else if (state.dirty) {
        drawFrame();
      }
      raf(tick);
    }
    raf(tick);

    return { applyTarget, state };
  }

  /* ---- WebGL 1 Shader Renderer ---- */
  function createWebGLRenderer(gl, skyImg, onSkyReady) {
    const VS = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const FS = `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif

      varying vec2 vUv;
      uniform vec2 uRes;
      uniform float uTime;
      uniform float uInc;
      uniform float uAz;
      uniform float uDist;
      uniform float uSpin;
      uniform float uDoppler;
      uniform float uRadio;
      uniform float uMode;
      uniform float uHasSky;
      uniform sampler2D uSky;

      const float PI = 3.14159265;
      const float TAU = 6.28318530;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float hash31(vec3 p) {
        p = fract(p * vec3(443.897, 441.423, 437.195));
        p += dot(p, p.yzx + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = rot * p * 2.04 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      vec3 sampleSky(vec3 dir) {
        vec3 d = normalize(dir);
        vec3 col = vec3(0.008, 0.012, 0.024);
        if (uHasSky > 0.5) {
          float u = fract(0.5 - atan(d.z, d.x + 1e-6) / TAU + 0.14 * uMode);
          float v = clamp(0.5 - asin(clamp(d.y, -1.0, 1.0)) / PI, 0.003, 0.997);
          vec3 tex = texture2D(uSky, vec2(u, v)).rgb;
          col += tex * tex * 0.88;
        } else {
          // Procedural galactic band fallback
          float band = exp(-abs(d.y * 0.8 + d.x * 0.35) * 4.5);
          float dust = fbm(vec2(atan(d.z, d.x + 1e-6) * 3.0, d.y * 6.0));
          col += vec3(0.09, 0.13, 0.22) * band * (0.4 + 0.8 * dust);
        }

        // Crisp multi-layer starfield bent along escaping geodesic
        vec3 cell = floor(d * 180.0);
        float rnd = hash31(cell);
        if (rnd > 0.986) {
          vec3 center = normalize(cell + 0.5 + (vec3(hash31(cell + 1.1), hash31(cell + 2.3), hash31(cell + 3.7)) - 0.5) * 0.6);
          float dist = length(d - center) * 180.0;
          float star = exp(-dist * dist * 5.5) * smoothstep(0.986, 1.0, rnd);
          vec3 tint = mix(vec3(1.0, 0.82, 0.68), vec3(0.74, 0.88, 1.0), hash31(cell + 7.9));
          col += tint * star * 2.4;
        }
        if (uRadio > 0.5) {
          col *= 0.18;
        }
        return col;
      }

      vec3 diskPalette(float temp, float gShift) {
        if (uRadio > 0.5) {
          // 230 GHz EHT interferometry false-color blackbody map
          vec3 c0 = vec3(0.18, 0.03, 0.01);
          vec3 c1 = vec3(0.86, 0.26, 0.04);
          vec3 c2 = vec3(1.00, 0.68, 0.18);
          vec3 c3 = vec3(1.00, 0.94, 0.72);
          float t = clamp(temp * gShift, 0.0, 1.3);
          if (t < 0.4) return mix(c0, c1, t / 0.4);
          if (t < 0.85) return mix(c1, c2, (t - 0.4) / 0.45);
          return mix(c2, c3, clamp((t - 0.85) / 0.45, 0.0, 1.0));
        }

        if (uMode > 0.5 && uMode < 1.5) {
          // Cygnus X-1 hot blue-white X-ray binary disk
          vec3 outerC = vec3(0.24, 0.44, 0.96);
          vec3 midC = vec3(0.55, 0.82, 1.00);
          vec3 hotC = vec3(0.96, 0.98, 1.00);
          vec3 col = mix(outerC, midC, smoothstep(0.0, 0.55, temp));
          col = mix(col, hotC, smoothstep(0.55, 1.0, temp));
          // Relativistic temperature shift
          vec3 redShift = vec3(0.98, 0.58, 0.42);
          vec3 blueShift = vec3(0.82, 0.94, 1.06);
          float shiftT = clamp((gShift - 0.65) / 0.85, 0.0, 1.0);
          return col * mix(redShift, blueShift, shiftT);
        }

        // Sagittarius A* & M87* hot synchrotron gold/amber disk
        vec3 outerC = uMode > 1.5 ? vec3(0.58, 0.13, 0.04) : vec3(0.68, 0.17, 0.05);
        vec3 midC = vec3(1.00, 0.54, 0.15);
        vec3 hotC = vec3(1.00, 0.93, 0.74);
        vec3 col = mix(outerC, midC, smoothstep(0.0, 0.52, temp));
        col = mix(col, hotC, smoothstep(0.52, 1.0, temp));
        vec3 redShift = vec3(1.05, 0.50, 0.25);
        vec3 blueShift = vec3(0.92, 0.98, 1.15);
        float shiftT = clamp((gShift - 0.65) / 0.85, 0.0, 1.0);
        return col * mix(redShift, blueShift, shiftT);
      }

      vec4 evalDisk(vec3 hit, vec3 rayDir, float rIn, float rOut) {
        float R = length(hit.xz);
        if (R < rIn || R > rOut) return vec4(0.0);

        float u = clamp((R - rIn) / (rOut - rIn), 0.0, 1.0);
        float edgeFade = smoothstep(0.0, 0.07, u) * smoothstep(1.0, 0.74, u);
        float phi = atan(hit.z, hit.x);
        float omega = 1.65 / pow(max(R, 1.1), 1.35);
        float swirl = phi - uTime * omega - 2.4 * log(R);
        vec2 sc = vec2(cos(swirl), sin(swirl));

        float ringBand = 0.55 + 0.45 * sin(R * 4.2 + fbm(vec2(R * 1.4, 0.0) + sc * 0.9) * 3.2);
        float spiral = fbm(sc * (1.2 + 0.55 * R)) * 0.72 + fbm(sc * (2.6 + 0.9 * R) - vec2(uTime * 0.35, 0.0)) * 0.28;
        float density = edgeFade * (0.28 + 0.72 * spiral) * (0.65 + 0.35 * ringBand);

        // Subtle orbital flare clumps for Sgr A*
        if (uMode < 0.5) {
          float flareAngle = swirl + 1.1;
          float flare = exp(-pow((R - (rIn + 0.9)) * 2.4, 2.0)) * pow(max(0.0, cos(flareAngle)), 10.0);
          density += flare * 0.42;
        }

        // Prograde tangent velocity (counter-clockwise in xz viewed from +y)
        vec3 tangent = normalize(vec3(-hit.z, 0.0, hit.x));
        float beta = min(0.62, sqrt(0.50 / max(0.55, R - 0.45)));
        float losBeta = dot(tangent * beta, -normalize(rayDir));
        float gravRedshift = sqrt(max(0.08, 1.0 - 1.0 / max(R, 1.08)));
        float dopplerFactor = sqrt(max(0.05, 1.0 - beta * beta)) / max(0.28, 1.0 - losBeta);
        float gShift = mix(1.0, dopplerFactor * gravRedshift, uDoppler);
        float beam = pow(clamp(gShift, 0.24, 2.1), uRadio > 0.5 ? 2.2 : 2.55);

        float temp = clamp(pow(1.0 - u, 0.82) * 1.12 + 0.15 * spiral, 0.0, 1.0);
        vec3 col = diskPalette(temp, gShift) * beam * (0.95 + 1.45 * (1.0 - u));

        if (uRadio > 0.5) {
          float smoothRing = exp(-pow((R - (rIn + 0.65)) * 1.35, 2.0));
          col = diskPalette(0.62 + 0.38 * smoothRing, gShift) * beam * (0.65 + 1.15 * smoothRing);
          density = edgeFade * (0.55 + 0.45 * smoothRing);
        }

        float alpha = clamp(density * (uRadio > 0.5 ? 0.86 : 0.92), 0.0, 0.95);
        return vec4(col * alpha, alpha);
      }

      void main() {
        vec2 ndc = (gl_FragCoord.xy / uRes) * 2.0 - 1.0;
        ndc.x *= uRes.x / uRes.y;

        float tanHalfFov = 0.42447; // tan(23 deg) -> 46 deg vertical FOV
        float incRad = clamp(uInc, 5.0, 88.0) * PI / 180.0;

        // Camera spherical position (inclination measured from disk +y axis)
        vec3 ro = vec3(
          uDist * sin(incRad) * sin(uAz),
          uDist * cos(incRad),
          uDist * sin(incRad) * cos(uAz)
        );

        vec3 forward = normalize(-ro);
        vec3 worldUp = vec3(0.0, 1.0, 0.0);
        vec3 right = normalize(cross(forward, worldUp));
        vec3 up = cross(right, forward);

        // Subtle target-specific camera roll for compositional polish
        float roll = uMode > 1.5 ? -0.14 : (uMode > 0.5 ? -0.09 : 0.06);
        float cr = cos(roll), sr = sin(roll);
        vec3 rRot = right * cr + up * sr;
        vec3 uRot = -right * sr + up * cr;

        vec3 rd = normalize(forward + ndc.x * tanHalfFov * rRot + ndc.y * tanHalfFov * uRot);

        // Conserved specific angular momentum h^2 = |x x v|^2
        vec3 L = cross(ro, rd);
        float h2 = dot(L, L);

        vec3 pos = ro;
        vec3 vel = rd;
        float rIn = mix(3.0, 1.58, clamp(uSpin, 0.0, 0.99));
        float rOut = uMode > 1.5 ? 6.8 : (uMode > 0.5 ? 8.6 : 7.6);

        vec3 accumCol = vec3(0.0);
        float trans = 1.0;
        bool captured = false;
        float minR = length(pos);
        vec3 jetAccum = vec3(0.0);
        float compGlow = 0.0;
        vec3 compColor = vec3(0.55, 0.78, 1.0);

        // Companion star position for Cygnus X-1 (orbiting outside the disk)
        float compAngle = uTime * 0.18 + 1.85;
        vec3 compPos = vec3(11.4 * cos(compAngle), 0.25, 11.4 * sin(compAngle));

        for (int i = 0; i < 96; i++) {
          float r = length(pos);
          minR = min(minR, r);

          if (r < 1.02) {
            captured = true;
            break;
          }
          if (r > 29.0 && dot(pos, vel) > 0.0) {
            break;
          }

          float dt = clamp(0.058 * r, 0.032, 0.55);
          vec3 prevPos = pos;

          // Velocity Verlet integration of Schwarzschild spatial null geodesic: a = -1.5 * h^2 * x / r^5
          float r5 = r * r * r * r * r;
          vec3 acc0 = -1.5 * h2 * pos / max(r5, 0.001);
          vec3 nextPos = pos + vel * dt + 0.5 * acc0 * dt * dt;
          float rNext = length(nextPos);
          float rNext5 = rNext * rNext * rNext * rNext * rNext;
          vec3 acc1 = -1.5 * h2 * nextPos / max(rNext5, 0.001);
          vec3 nextVel = vel + 0.5 * (acc0 + acc1) * dt;

          // Equatorial accretion disk crossing (y = 0 plane)
          if (prevPos.y * nextPos.y <= 0.0 && abs(prevPos.y - nextPos.y) > 1e-6) {
            float tHit = prevPos.y / (prevPos.y - nextPos.y);
            vec3 hit = mix(prevPos, nextPos, tHit);
            vec4 diskSample = evalDisk(hit, vel, rIn, rOut);
            if (diskSample.a > 0.001) {
              accumCol += trans * diskSample.rgb;
              trans *= (1.0 - diskSample.a);
            }
          }

          // M87* magnetized twin relativistic plasma jets along +/- y axis
          if (uMode > 1.5 && abs(pos.y) > 1.55 && abs(pos.y) < 13.5) {
            float rho = length(pos.xz);
            float coneR = 0.14 + 0.068 * abs(pos.y);
            if (rho < coneR * 2.3) {
              float radial = exp(-pow(rho / coneR, 2.0) * 2.2);
              float pulse = 0.65 + 0.35 * sin(abs(pos.y) * 2.8 - uTime * 3.4);
              float approach = dot(vec3(0.0, sign(pos.y), 0.0), -normalize(vel));
              float dirWeight = pos.y > 0.0 ? 1.0 : 0.22;
              float jetBeam = mix(1.0, 0.65 + 0.65 * max(0.0, approach), uDoppler) * dirWeight;
              float fadeY = smoothstep(1.55, 2.5, abs(pos.y)) * smoothstep(13.5, 4.0, abs(pos.y));
              vec3 jCol = uRadio > 0.5 ? vec3(0.95, 0.45, 0.14) : vec3(0.46, 0.78, 1.08);
              jetAccum += trans * jCol * radial * pulse * jetBeam * fadeY * dt * 0.78;
            }
          }

          // Cygnus X-1 blue supergiant companion star (HDE 226868)
          if (uMode > 0.5 && uMode < 1.5) {
            float dc = length(pos - compPos);
            if (dc < 1.38) {
              compGlow = max(compGlow, 1.0);
              compColor = vec3(0.88, 0.95, 1.05);
            } else if (dc < 4.2) {
              compGlow += exp(-(dc - 1.38) * 1.6) * dt * 0.22;
            }
          }

          pos = nextPos;
          vel = nextVel;
          if (trans < 0.015) break;
        }

        // Photon ring: razor-sharp glow from light grazing the photon sphere (r ~ 1.5 r_s)
        float ringDist = abs(minR - 1.52);
        float photonRing = exp(-ringDist * (uRadio > 0.5 ? 5.5 : 16.0)) * (captured ? 0.25 : 0.85);
        vec3 ringTint = uMode > 0.5 && uMode < 1.5 && uRadio < 0.5
          ? vec3(0.75, 0.90, 1.00)
          : vec3(1.00, 0.82, 0.50);
        accumCol += trans * ringTint * photonRing * (uRadio > 0.5 ? 0.55 : 0.72);

        // Escaping ray samples gravitationally lensed sky + stars
        if (!captured) {
          vec3 skyCol = sampleSky(vel);
          if (uMode > 0.5 && uMode < 1.5 && compGlow > 0.0) {
            skyCol += compColor * min(2.4, compGlow * 1.45);
          }
          accumCol += trans * skyCol;
        }

        accumCol += jetAccum;

        // Filmic tone mapping + gamma encoding
        vec3 mapped = 1.0 - exp(-accumCol * 1.38);
        mapped = pow(max(mapped, 0.0), vec3(1.0 / 2.2));
        gl_FragColor = vec4(mapped, 1.0);
      }
    `;

    function compile(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn('[black-holes] shader compile error:', gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[black-holes] program link error:', gl.getProgramInfoLog(prog));
      return null;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');

    const u = {
      res: gl.getUniformLocation(prog, 'uRes'),
      time: gl.getUniformLocation(prog, 'uTime'),
      inc: gl.getUniformLocation(prog, 'uInc'),
      az: gl.getUniformLocation(prog, 'uAz'),
      dist: gl.getUniformLocation(prog, 'uDist'),
      spin: gl.getUniformLocation(prog, 'uSpin'),
      doppler: gl.getUniformLocation(prog, 'uDoppler'),
      radio: gl.getUniformLocation(prog, 'uRadio'),
      mode: gl.getUniformLocation(prog, 'uMode'),
      hasSky: gl.getUniformLocation(prog, 'uHasSky'),
      sky: gl.getUniformLocation(prog, 'uSky')
    };

    const skyTex = gl.createTexture();
    let hasSky = 0.0;
    gl.bindTexture(gl.TEXTURE_2D, skyTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([4, 8, 16, 255]));

    return {
      uploadSky() {
        if (!skyImg.naturalWidth) return;
        try {
          gl.bindTexture(gl.TEXTURE_2D, skyTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skyImg);
          hasSky = 1.0;
          onSkyReady();
        } catch {
          hasSky = 0.0;
        }
      },
      render(state, target) {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        gl.uniform2f(u.res, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.uniform1f(u.time, state.time);
        gl.uniform1f(u.inc, state.inclination);
        gl.uniform1f(u.az, state.azimuth);
        gl.uniform1f(u.dist, state.dist);
        gl.uniform1f(u.spin, state.spin);
        gl.uniform1f(u.doppler, state.doppler ? 1.0 : 0.0);
        gl.uniform1f(u.radio, state.radio ? 1.0 : 0.0);
        gl.uniform1f(u.mode, target.mode);
        gl.uniform1f(u.hasSky, hasSky);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, skyTex);
        gl.uniform1i(u.sky, 0);

        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }

  /* ---- Upgraded 2D Fallback Renderer (only if WebGL 1 unavailable) ---- */
  function create2DFallbackRenderer(canvas, skyImg) {
    const ctx = canvas.getContext('2d');
    return {
      uploadSky() {},
      render(state, target) {
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#03060f';
        ctx.fillRect(0, 0, w, h);
        if (skyImg.naturalWidth && !state.radio) {
          ctx.save();
          ctx.globalAlpha = 0.55;
          const f = Math.max(w / skyImg.width, h / skyImg.height);
          ctx.drawImage(skyImg, (w - skyImg.width * f) * 0.5, (h - skyImg.height * f) * 0.5, skyImg.width * f, skyImg.height * f);
          ctx.restore();
        }
        const cx = w * 0.5;
        const cy = h * 0.5;
        const unit = Math.min(w, h) * 0.36 * (13.5 / state.dist);
        const tilt = state.inclination * Math.PI / 180;
        const flatten = Math.max(0.06, Math.cos(tilt));
        const pal = state.radio ? ['#8a2605', '#ff8f1f', '#ffebad'] : target.palette;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(unit, unit);
        // Outer glow
        const g = ctx.createRadialGradient(0, 0, 0.25, 0, 0, 1.3);
        g.addColorStop(0, pal[1] + '44');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fillRect(-1.4, -1.4, 2.8, 2.8);

        // Top & bottom lensed arches + direct disk
        function drawArcs(mode) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 240; i++) {
            const u = i / 240;
            const r = 0.34 + u * 0.72;
            const ph = i * 2.39996 + state.time * 0.45 / Math.pow(r, 1.4);
            const beam = state.doppler ? (0.72 - 0.34 * Math.sin(tilt) * Math.cos(ph)) : 0.72;
            ctx.strokeStyle = pal[u < 0.2 ? 2 : u < 0.6 ? 1 : 0];
            ctx.globalAlpha = beam * (1 - u) * 0.65;
            ctx.lineWidth = 0.015;
            ctx.beginPath();
            const rx = mode === 'disk' ? r : 0.30 + 0.32 * u;
            const ry = mode === 'disk' ? r * flatten : 0.31 + 0.29 * u;
            ctx.ellipse(0, 0, rx, ry, 0, ph, ph + 0.65);
            ctx.stroke();
          }
          ctx.restore();
        }
        drawArcs('arch');
        ctx.fillStyle = '#020205';
        ctx.beginPath();
        ctx.arc(0, 0, 0.30, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = pal[2] + 'aa';
        ctx.lineWidth = 0.008;
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.rect(-1.5, 0, 3.0, 1.5);
        ctx.clip();
        drawArcs('disk');
        ctx.restore();
        ctx.restore();
      }
    };
  }

  /* ========================================================================
   * C. INTERACTIVE LAB 1 — 2D SCHWARZSCHILD GEODESIC LIGHT-BENDING SANDBOX
   * ====================================================================== */
  function initRayLab() {
    const canvas = document.getElementById('ray-canvas');
    if (!canvas) return;
    let rayReady = false;
    const view = SimKit.canvas2d(canvas, { height: 320, onResize: () => { if (rayReady) draw(); } });
    const ctx = view.ctx;

    const bSlider = document.getElementById('ray-b');
    const bOut = document.getElementById('ray-b-out');
    const fanBtn = document.getElementById('ray-fan-btn');
    const presetBtns = document.querySelectorAll('[data-ray-b]');

    const outB = document.getElementById('ray-out-b');
    const outMinR = document.getElementById('ray-out-rmin');
    const outDeflect = document.getElementById('ray-out-deflect');
    const outFate = document.getElementById('ray-out-fate');

    let impactB = Number(bSlider.value) || 2.72;
    let showFan = true;
    let pulsePhase = 0;

    // Exact RK4 integration of d^2x/dl^2 = -1.5 * h^2 * x / r^5 (units r_s = 1)
    function traceRay(b) {
      const startX = -15.0;
      let x = startX;
      let y = b;
      const r0 = Math.hypot(x, y);
      const h = b; // v_x ~ 1 at y = b
      const h2 = h * h;
      const v0 = Math.sqrt(1 + h2 / (r0 * r0 * r0));
      let vx = v0;
      let vy = 0;

      const pts = [{ x, y }];
      let minR = r0;
      let captured = false;

      function accel(px, py) {
        const r2 = px * px + py * py;
        const r = Math.sqrt(r2);
        const f = -1.5 * h2 / (r2 * r2 * r);
        return [f * px, f * py];
      }

      for (let step = 0; step < 900; step++) {
        const r = Math.hypot(x, y);
        if (r < minR) minR = r;
        if (r <= 1.005) {
          captured = true;
          break;
        }
        if (r > 18.0 && step > 40) break;

        const dt = clamp(0.045 * r, 0.015, 0.22);
        const [ax1, ay1] = accel(x, y);
        const x2 = x + 0.5 * dt * vx, y2 = y + 0.5 * dt * vy;
        const vx2 = vx + 0.5 * dt * ax1, vy2 = vy + 0.5 * dt * ay1;
        const [ax2, ay2] = accel(x2, y2);

        const x3 = x + 0.5 * dt * vx2, y3 = y + 0.5 * dt * vy2;
        const vx3 = vx + 0.5 * dt * ax2, vy3 = vy + 0.5 * dt * ay2;
        const [ax3, ay3] = accel(x3, y3);

        const x4 = x + dt * vx3, y4 = y + dt * vy3;
        const vx4 = vx + dt * ax3, vy4 = vy + dt * ay3;
        const [ax4, ay4] = accel(x4, y4);

        x += (dt / 6) * (vx + 2 * vx2 + 2 * vx3 + vx4);
        y += (dt / 6) * (vy + 2 * vy2 + 2 * vy3 + vy4);
        vx += (dt / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4);
        vy += (dt / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4);
        pts.push({ x, y });
      }

      const endAngle = Math.atan2(vy, vx);
      const deflectDeg = Math.abs(endAngle * 180 / Math.PI);
      const nearPhoton = !captured && minR < 1.95;
      return { pts, minR, captured, nearPhoton, deflectDeg };
    }

    function updateReadouts(res) {
      bOut.value = impactB.toFixed(2) + ' r_s';
      outB.textContent = impactB.toFixed(2) + ' r_s';
      outMinR.textContent = res.captured ? 'Crossed horizon' : res.minR.toFixed(2) + ' r_s';
      outDeflect.textContent = res.captured ? '— (captured)' : res.deflectDeg.toFixed(1) + '°';
      if (res.captured) {
        outFate.textContent = 'Captured (shadow interior)';
      } else if (res.nearPhoton) {
        outFate.textContent = 'Photon-ring strong lens';
      } else {
        outFate.textContent = 'Escapes (lensed deflection)';
      }
    }

    function draw() {
      const w = view.width;
      const h = view.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle deep space grid
      ctx.fillStyle = '#030711';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.54;
      const cy = h * 0.5;
      const unit = Math.min(w / 22, h / 13.5);

      const toX = (wx) => cx + wx * unit;
      const toY = (wy) => cy - wy * unit;

      // Subtle coordinate grid
      ctx.strokeStyle = 'rgba(130, 175, 220, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = -12; gx <= 10; gx += 2) {
        ctx.beginPath();
        ctx.moveTo(toX(gx), 0);
        ctx.lineTo(toX(gx), h);
        ctx.stroke();
      }
      for (let gy = -6; gy <= 6; gy += 2) {
        ctx.beginPath();
        ctx.moveTo(0, toY(gy));
        ctx.lineTo(w, toY(gy));
        ctx.stroke();
      }

      // Critical capture cylinder guide (b_crit = 2.598 r_s)
      ctx.save();
      ctx.strokeStyle = 'rgba(143, 216, 255, 0.25)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(0, toY(2.598));
      ctx.lineTo(cx, toY(2.598));
      ctx.moveTo(0, toY(-2.598));
      ctx.lineTo(cx, toY(-2.598));
      ctx.stroke();
      ctx.restore();

      // Fan of background rays
      if (showFan) {
        const fanBs = [-5.4, -4.4, -3.5, -2.85, -2.3, -1.6, -0.8, 0.8, 1.6, 2.3, 2.85, 3.5, 4.4, 5.4];
        for (const fb of fanBs) {
          const r = traceRay(fb);
          ctx.beginPath();
          r.pts.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(toX(p.x), toY(p.y));
            else ctx.lineTo(toX(p.x), toY(p.y));
          });
          ctx.strokeStyle = r.captured
            ? 'rgba(255, 110, 110, 0.34)'
            : r.nearPhoton
              ? 'rgba(255, 215, 128, 0.48)'
              : 'rgba(130, 212, 255, 0.30)';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      }

      // Highlighted probe ray
      const probe = traceRay(impactB);
      ctx.beginPath();
      probe.pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(toX(p.x), toY(p.y));
        else ctx.lineTo(toX(p.x), toY(p.y));
      });
      ctx.strokeStyle = probe.captured ? '#ff7d7d' : probe.nearPhoton ? '#ffd98a' : '#7ee0ff';
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Animated photon pulse along probe ray
      if (probe.pts.length > 2) {
        const pIdx = Math.floor((pulsePhase % 1) * (probe.pts.length - 1));
        const pt = probe.pts[pIdx];
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(toX(pt.x), toY(pt.y), 4.2, 0, TAU);
        ctx.fill();
      }

      // Shadow boundary ring (2.598 r_s)
      ctx.save();
      ctx.strokeStyle = 'rgba(143, 216, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.598 * unit, 0, TAU);
      ctx.stroke();

      // Photon sphere (1.5 r_s)
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, 1.5 * unit, 0, TAU);
      ctx.stroke();
      ctx.restore();

      // Event horizon (1.0 r_s)
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(cx, cy, 1.0 * unit, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ff8c7a';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Clean legend & labels
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#c8dff5';
      ctx.fillText('b_crit = 2.60 r_s (shadow edge)', 12, 20);
      ctx.fillStyle = '#ffd98a';
      ctx.fillText('Photon sphere (1.5 r_s)', 12, 36);
      ctx.fillStyle = '#ff9c8f';
      ctx.fillText('Event horizon (1.0 r_s)', 12, 52);

      // Emitter handle on left
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(16, toY(impactB), 5.5, 0, TAU);
      ctx.fill();

      updateReadouts(probe);
    }

    bSlider.addEventListener('input', () => {
      impactB = Number(bSlider.value);
      draw();
    });

    fanBtn.addEventListener('click', () => {
      showFan = !showFan;
      fanBtn.setAttribute('aria-pressed', String(showFan));
      fanBtn.textContent = showFan ? 'Beam Fan: ON' : 'Beam Fan: OFF';
      draw();
    });

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        impactB = Number(btn.dataset.rayB);
        bSlider.value = String(impactB);
        draw();
      });
    });

    // Direct canvas drag to aim impact parameter b
    let aiming = false;
    function setFromPointer(e) {
      const rect = canvas.getBoundingClientRect();
      const py = e.clientY - rect.top;
      const cy = rect.height * 0.5;
      const unit = Math.min(rect.width / 22, rect.height / 13.5);
      impactB = clamp((cy - py) / unit, 0.40, 6.00);
      bSlider.value = impactB.toFixed(2);
      draw();
    }
    canvas.addEventListener('pointerdown', (e) => {
      aiming = true;
      canvas.setPointerCapture(e.pointerId);
      setFromPointer(e);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (aiming) setFromPointer(e);
    });
    canvas.addEventListener('pointerup', () => { aiming = false; });
    canvas.addEventListener('pointercancel', () => { aiming = false; });

    const raf = SimKit.raf(canvas);
    let last = null;
    function frame(ts) {
      if (last === null) last = ts;
      const dt = Math.min((ts - last) / 1000, 0.1);
      last = ts;
      if (!REDUCE_MOTION) {
        pulsePhase += dt * 0.45;
        draw();
      }
      raf(frame);
    }
    rayReady = true;
    draw();
    raf(frame);
  }

  /* ========================================================================
   * D. INTERACTIVE LAB 2 — MASS, SCALE, GRAVITATIONAL TIME DILATION & TIDES
   * ====================================================================== */
  function initScaleLab() {
    const scaleCanvas = document.getElementById('scale-canvas');
    const clockCanvas = document.getElementById('clock-canvas');
    if (!scaleCanvas || !clockCanvas) return;

    let scaleReady = false;
    const scaleView = SimKit.canvas2d(scaleCanvas, { height: 170, onResize: () => { if (scaleReady) drawScale(computePhysics()); } });
    const clockView = SimKit.canvas2d(clockCanvas, { height: 175, onResize: () => { if (scaleReady) drawClocks(computePhysics()); } });

    const massSlider = document.getElementById('bh-mass-log');
    const radiusSlider = document.getElementById('bh-probe-r');
    const massOut = document.getElementById('bh-mass-out');
    const radiusOut = document.getElementById('bh-probe-out');
    const presetBtns = document.querySelectorAll('[data-mass-log]');

    const outRs = document.getElementById('scale-out-rs');
    const outVesc = document.getElementById('scale-out-vesc');
    const outTime = document.getElementById('scale-out-time');
    const outTide = document.getElementById('scale-out-tide');

    let logMass = Number(massSlider.value) || Math.log10(4.3e6);
    let probeR = Number(radiusSlider.value) || 1.35; // in units of r_s
    let simSec = 0;

    function formatMass(mSolar) {
      if (mSolar < 1000) return mSolar.toFixed(1) + ' M☉';
      if (mSolar < 1e6) return (mSolar / 1e3).toFixed(1) + ' thousand M☉';
      if (mSolar < 1e9) return (mSolar / 1e6).toFixed(2) + ' million M☉';
      return (mSolar / 1e9).toFixed(2) + ' billion M☉';
    }

    function formatKm(km) {
      if (km < 1000) return km.toFixed(1) + ' km';
      if (km < 1e6) return (km / 1e3).toFixed(1) + ' thousand km';
      if (km < 1.496e8) return (km / 1e6).toFixed(2) + ' million km';
      return (km / 1.4959787e8).toFixed(1) + ' AU';
    }

    function formatG(gVal) {
      if (gVal < 0.01) return gVal.toExponential(1) + ' g (gentle)';
      if (gVal < 1000) return gVal.toFixed(1) + ' g';
      return gVal.toExponential(1) + ' g (spaghettification)';
    }

    function getReferenceObject(rsKm) {
      const refs = [
        { name: 'Manhattan (21.6 km)', km: 21.6, color: '#8bd6ff' },
        { name: 'Earth (12,742 km)', km: 12742, color: '#6cb8ff' },
        { name: 'Sun (1.39M km)', km: 1.3927e6, color: '#ffd17a' },
        { name: 'Mercury orbit (116M km dia.)', km: 1.158e8, color: '#c7b8a8' },
        { name: 'Earth orbit (2 AU dia.)', km: 2.992e8, color: '#84c9ff' },
        { name: 'Neptune orbit (60 AU dia.)', km: 8.976e9, color: '#7fa4ff' },
        { name: 'Voyager 1 span (330 AU)', km: 4.937e10, color: '#a9e6c7' }
      ];
      let best = refs[0];
      let bestDiff = Infinity;
      const targetDia = rsKm * 2;
      for (const ref of refs) {
        const diff = Math.abs(Math.log10(ref.km) - Math.log10(targetDia));
        if (diff < bestDiff) {
          bestDiff = diff;
          best = ref;
        }
      }
      return best;
    }

    function computePhysics() {
      const mSolar = Math.pow(10, logMass);
      const rsKm = 2.95325 * mSolar;
      const rsMeters = rsKm * 1000;
      const c = 299792458;
      // Tidal acceleration difference across 2 m height at the event horizon: da = (c^2 / r_s^2) * 2 m
      const tidalG = ((c * c) / (rsMeters * rsMeters) * 2.0) / 9.80665;
      const vEscFrac = Math.sqrt(1 / probeR);
      const clockSlow = Math.sqrt(Math.max(0.001, 1 - 1 / probeR));
      const gammaG = 1 / clockSlow;
      return { mSolar, rsKm, tidalG, vEscFrac, clockSlow, gammaG };
    }

    function drawScale(phys) {
      const ctx = scaleView.ctx;
      const w = scaleView.width;
      const h = scaleView.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#030711';
      ctx.fillRect(0, 0, w, h);

      const bhDiaKm = phys.rsKm * 2;
      const ref = getReferenceObject(phys.rsKm);
      const maxDia = Math.max(bhDiaKm, ref.km);
      const maxRpx = Math.min(w * 0.19, h * 0.34);

      const bhR = Math.max(4, maxRpx * (bhDiaKm / maxDia));
      const refR = Math.max(4, maxRpx * (ref.km / maxDia));

      // Black hole event horizon disk (left)
      const lx = w * 0.28;
      const cy = h * 0.52;
      const glow = ctx.createRadialGradient(lx, cy, bhR * 0.8, lx, cy, bhR * 1.9);
      glow.addColorStop(0, 'rgba(255, 168, 76, 0.5)');
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, cy, bhR * 1.9, 0, TAU);
      ctx.fill();

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(lx, cy, bhR, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#ffad66';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Reference object / orbit (right)
      const rx = w * 0.72;
      ctx.strokeStyle = ref.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rx, cy, refR, 0, TAU);
      if (ref.km < 2e6) {
        ctx.fillStyle = ref.color + '44';
        ctx.fill();
      }
      ctx.stroke();

      // Labels
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe2a8';
      ctx.fillText(`Horizon dia.: ${formatKm(bhDiaKm)}`, lx, 22);
      ctx.fillStyle = '#c8def4';
      ctx.fillText(ref.name, rx, 22);

      ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#9cc2e2';
      ctx.fillText(`Ratio: ${(bhDiaKm / ref.km).toPrecision(2)}× reference`, w * 0.5, h - 12);
    }

    function drawClocks(phys) {
      const ctx = clockView.ctx;
      const w = clockView.width;
      const h = clockView.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#030711';
      ctx.fillRect(0, 0, w, h);

      const earthSec = simSec;
      const probeSec = simSec * phys.clockSlow;

      function renderClock(cx, cy, radius, elapsed, title, rateText, accent) {
        ctx.fillStyle = '#0b1628';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, TAU);
        ctx.fill();
        ctx.stroke();

        // Tick marks
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU - Math.PI / 2;
          ctx.strokeStyle = 'rgba(200, 224, 248, 0.45)';
          ctx.lineWidth = i % 3 === 0 ? 2 : 1;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * (radius - 7), cy + Math.sin(a) * (radius - 7));
          ctx.lineTo(cx + Math.cos(a) * (radius - 2), cy + Math.sin(a) * (radius - 2));
          ctx.stroke();
        }

        // Second hand (12-second sweep for vivid visual speed comparison)
        const angle = (elapsed / 12) * TAU - Math.PI / 2;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(angle) * (radius - 10), cy + Math.sin(angle) * (radius - 10));
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, TAU);
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.font = '700 12px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#edf4ff';
        ctx.fillText(title, cx, 20);

        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = accent;
        ctx.fillText(`${elapsed.toFixed(1)} s (${rateText})`, cx, h - 12);
      }

      const r = Math.min(w * 0.16, h * 0.30);
      renderClock(w * 0.27, h * 0.51, r, probeSec, `Probe at ${probeR.toFixed(2)} r_s`, `${(phys.clockSlow * 100).toFixed(0)}% rate`, '#ffd98a');
      renderClock(w * 0.73, h * 0.51, r, earthSec, 'Distant Earth Clock', '100% rate', '#8fd8ff');
    }

    function updateAll() {
      const phys = computePhysics();
      massOut.value = formatMass(phys.mSolar);
      radiusOut.value = probeR.toFixed(2) + ' r_s';

      outRs.textContent = formatKm(phys.rsKm);
      outVesc.textContent = (phys.vEscFrac * 100).toFixed(1) + '% speed of light';
      outTime.textContent = `1 hr probe = ${phys.gammaG.toFixed(2)} hr Earth`;
      outTide.textContent = formatG(phys.tidalG);

      drawScale(phys);
      drawClocks(phys);
    }

    massSlider.addEventListener('input', () => {
      logMass = Number(massSlider.value);
      updateAll();
    });
    radiusSlider.addEventListener('input', () => {
      probeR = Number(radiusSlider.value);
      updateAll();
    });
    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        logMass = Number(btn.dataset.massLog);
        massSlider.value = logMass.toFixed(2);
        updateAll();
      });
    });

    const raf = SimKit.raf(clockCanvas);
    let last = null;
    function frame(ts) {
      if (last === null) last = ts;
      const dt = Math.min((ts - last) / 1000, 0.1);
      last = ts;
      if (!REDUCE_MOTION) {
        simSec += dt;
        drawClocks(computePhysics());
      }
      raf(frame);
    }

    scaleReady = true;
    updateAll();
    raf(frame);

    return {
      syncMass(newLog) {
        logMass = newLog;
        massSlider.value = logMass.toFixed(2);
        updateAll();
      }
    };
  }

  /* ========================================================================
   * E. BLACK HOLE ANATOMY EXPLORER + MISSION DEBRIEF QUIZ
   * ====================================================================== */
  function initAnatomyAndQuiz() {
    const ZONES = {
      singularity: {
        title: 'Central Singularity (r = 0)',
        radius: 'r → 0 (quantum-gravity frontier)',
        escape: 'General relativity predicts infinite curvature',
        fact: 'Inside the horizon, space and time swap roles so that moving forward in time inevitably leads toward r = 0. Modern physics expects a theory of quantum gravity to replace the classical singularity.',
        rNorm: 0.06,
        color: '#ffffff'
      },
      horizon: {
        title: 'Event Horizon (1.0 r_s)',
        radius: 'r_s = 2GM / c²',
        escape: 'v_esc = c (100% speed of light)',
        fact: 'Not a solid wall—it is a one-way causal boundary in spacetime. Even a beam of light aimed straight outward cannot climb past this radius.',
        rNorm: 0.22,
        color: '#ff7a7a'
      },
      photon: {
        title: 'Photon Sphere (1.5 r_s)',
        radius: '1.5 r_s (non-spinning Schwarzschild limit)',
        escape: 'Unstable circular light orbits',
        fact: 'At 1.5 Schwarzschild radii, gravity is strong enough to bend grazing light into closed loops. Photons that circle once or twice before escaping form the razor-sharp photon ring around the shadow.',
        rNorm: 0.34,
        color: '#ffd98a'
      },
      shadow: {
        title: 'Apparent Shadow Edge (2.60 r_s)',
        radius: 'b_crit = (3√3 / 2) r_s ≈ 2.60 r_s',
        escape: 'Boundary between capture and escape',
        fact: 'Because black hole gravity bends passing rays inward like a magnifying lens, the dark silhouette seen by a distant telescope appears 2.6 times wider in radius than the event horizon itself!',
        rNorm: 0.56,
        color: '#8fd8ff'
      },
      isco: {
        title: 'Innermost Stable Circular Orbit (ISCO)',
        radius: '3.0 r_s (non-spinning) down to 0.5 r_s (max spin)',
        escape: 'Inner edge of the glowing accretion disk',
        fact: 'Closer than the ISCO, matter can no longer hold a stable circular orbit and plunges rapidly across the horizon. A rapidly spinning Kerr black hole drags spacetime with it, allowing stable orbits much closer in.',
        rNorm: 0.68,
        color: '#a9f5c8'
      },
      disk: {
        title: 'Accretion Disk & Relativistic Jets',
        radius: '~3 r_s out to hundreds of r_s',
        escape: 'Magnetic turbulence & frame-dragging',
        fact: 'Infalling gas collides, compresses, and glows from radio waves to X-rays. Twisted magnetic fields around spinning black holes can channel part of the plasma out the poles as twin relativistic jets.',
        rNorm: 0.88,
        color: '#ffb066'
      }
    };

    const canvas = document.getElementById('anatomy-canvas');
    const tabs = [...document.querySelectorAll('[data-zone]')];
    const titleEl = document.getElementById('zone-title');
    const radiusEl = document.getElementById('zone-radius');
    const escapeEl = document.getElementById('zone-escape');
    const factEl = document.getElementById('zone-fact');

    let activeZone = 'shadow';
    let anatomyReady = false;
    const view = canvas ? SimKit.canvas2d(canvas, { height: 250, onResize: () => { if (anatomyReady) drawAnatomy(); } }) : null;

    function drawAnatomy() {
      if (!view) return;
      const ctx = view.ctx;
      const w = view.width;
      const h = view.height;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#030711';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const maxR = Math.min(w, h) * 0.44;

      // Accretion disk band (outermost)
      const diskGrad = ctx.createRadialGradient(cx, cy, maxR * 0.60, cx, cy, maxR * 0.96);
      diskGrad.addColorStop(0, 'rgba(255, 166, 74, 0.35)');
      diskGrad.addColorStop(0.6, 'rgba(255, 108, 42, 0.20)');
      diskGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = diskGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 0.96, 0, TAU);
      ctx.fill();

      const order = ['disk', 'isco', 'shadow', 'photon', 'horizon', 'singularity'];
      for (const key of order) {
        const z = ZONES[key];
        const r = z.rNorm * maxR;
        const selected = key === activeZone;
        ctx.save();
        if (key === 'horizon') {
          ctx.fillStyle = '#000000';
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, TAU);
          ctx.fill();
        }
        ctx.strokeStyle = z.color;
        ctx.lineWidth = selected ? 3.2 : 1.3;
        ctx.globalAlpha = selected ? 1.0 : 0.48;
        if (key === 'photon' || key === 'isco') ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.stroke();
        if (key === 'singularity') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cx, cy, selected ? 4.5 : 3, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

      // Active callout label
      const az = ZONES[activeZone];
      const ar = az.rNorm * maxR;
      ctx.font = '700 12px Inter, system-ui, sans-serif';
      ctx.fillStyle = az.color;
      ctx.textAlign = 'center';
      ctx.fillText(az.title, cx, Math.max(18, cy - ar - 10));
    }

    function selectZone(key) {
      if (!ZONES[key]) return;
      activeZone = key;
      const z = ZONES[key];
      tabs.forEach((tab) => {
        const on = tab.dataset.zone === key;
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
      });
      if (titleEl) titleEl.textContent = z.title;
      if (radiusEl) radiusEl.textContent = z.radius;
      if (escapeEl) escapeEl.textContent = z.escape;
      if (factEl) factEl.textContent = z.fact;
      drawAnatomy();
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectZone(tab.dataset.zone));
      tab.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = tabs[(idx + 1) % tabs.length];
          next.focus();
          selectZone(next.dataset.zone);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
          prev.focus();
          selectZone(prev.dataset.zone);
        }
      });
    });

    anatomyReady = true;
    selectZone(activeZone);

    // Quiz wiring
    document.querySelectorAll('.bh-quiz-item').forEach((item) => {
      const buttons = item.querySelectorAll('.bh-btn');
      const status = item.querySelector('.bh-quiz-status');
      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const correct = btn.dataset.correct === 'true';
          buttons.forEach((b) => {
            b.classList.remove('is-active');
            b.setAttribute('aria-pressed', 'false');
          });
          btn.classList.add('is-active');
          btn.setAttribute('aria-pressed', 'true');
          status.textContent = (correct ? 'Correct: ' : 'Not quite: ') + btn.dataset.explain;
          status.classList.toggle('is-correct', correct);
          status.classList.toggle('is-wrong', !correct);
        });
      });
    });
  }

  /* ========================================================================
   * BOOT
   * ====================================================================== */
  const scaleLab = initScaleLab();
  initObservatory((target) => {
    if (scaleLab && target && target.presetMassLog != null) {
      scaleLab.syncMass(target.presetMassLog);
    }
  });
  initRayLab();
  initAnatomyAndQuiz();
})();
