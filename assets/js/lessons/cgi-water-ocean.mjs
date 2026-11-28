/**
 * Lazy-loaded, dt-driven Three.js GPU Ocean simulator for the CGI Water lesson.
 *
 * Performance & correctness design:
 *  - Does not import `three-bundle.min.js` or `three-fx.min.js` until the canvas
 *    approaches the viewport (IntersectionObserver) or the student interacts.
 *  - Warms up shaders via `renderer.compileAsync` when supported and computes the
 *    sky PMREM reflection lazily once on startup.
 *  - Throttles sun-slider `input` events to animation frames and defers the costly
 *    `PMREMGenerator.fromScene(sky)` re-bake until drag settles or `change` fires,
 *    always disposing the previous `WebGLRenderTarget`.
 *  - Drives wave clock, OrbitControls auto-rotate, and OrbitControls damping by
 *    clamped real `dt` from `SimKit.raf`, so 60 Hz and 120 Hz screens match.
 *  - Halts rAF completely when off-screen (SimKit) or idle (paused + still camera).
 *  - Renders bloom at half resolution and adapts pixel ratio under load while
 *    keeping ⛶ present mode crisp.
 */

import {
  BASE_DAMPING_FACTOR,
  DEFAULT_MAX_DT,
  chooseAdaptivePixelRatio,
  clampDt,
  computeBloomResolution,
  computeDampingFactor,
  stepOceanTime,
  sunDirectionFromElevation,
} from './cgi-water-math.mjs';

const NORMAL_MAP_URL = 'https://threejs.org/examples/textures/waternormals.jpg';
const SUN_BAKE_DEBOUNCE_MS = 220;
const RESIZE_DEBOUNCE_MS = 100;

function initOceanController() {
  const canvas = document.getElementById('cgi-canvas');
  if (!canvas) return;

  const simWrap = canvas.closest('.cgi-sim-wrap');
  const poster = document.getElementById('cgi-poster');
  const fallback = document.getElementById('cgi-webgl-fallback');
  const statusEl = document.getElementById('cgi-ocean-status');

  const sunSlider = document.getElementById('cgi-sun');
  const sunVal = document.getElementById('cgi-sun-val');
  const choppySlider = document.getElementById('cgi-choppy');
  const choppyVal = document.getElementById('cgi-choppy-val');
  const speedSlider = document.getElementById('cgi-speed');
  const speedVal = document.getElementById('cgi-speed-val');

  const camH = document.getElementById('cgi-cam-horizon');
  const camO = document.getElementById('cgi-cam-overhead');
  const camHP = document.getElementById('cgi-cam-horizon-panel');
  const camOP = document.getElementById('cgi-cam-overhead-panel');
  const arBtn = document.getElementById('cgi-autorotate-btn');
  const playBtn = document.getElementById('cgi-play-btn');

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  const prefersReducedMotion = Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  // State shared before and after Three.js loads
  let sunDeg = sunSlider ? Number(sunSlider.value) : 45;
  let distortionScale = 3.7;
  let choppyTouched = false;
  let waveSpeed = speedSlider ? Number(speedSlider.value) : 1;
  let wavesPlaying = !prefersReducedMotion;
  let autoRotateEnabled = !prefersReducedMotion;
  let activeView = 'horizon';

  // WebGL / Three.js objects (populated lazily)
  let loadPromise = null;
  let loaded = false;
  let failed = false;
  let disposed = false;

  let THREE = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let sky = null;
  let water = null;
  let sunVec = null;
  let pmremGenerator = null;
  let envRT = null;
  let composer = null;
  let bloomPass = null;
  let waterNormalsPromise = null;
  let waterNormalsReady = false;

  // Loop, throttling, and telemetry state
  let rafGate = null;
  let rafId = null;
  let lastTimestamp = null;
  let dirty = true;
  let isDragging = false;
  let suppressChangeEvent = false;
  let avgFrameMs = 16;
  let currentDpr = 1;
  let lastBloomSize = { width: 0, height: 0 };

  let lastBakedSunDeg = null;
  let sunInputRafPending = false;
  let sunBakeTimer = null;
  let resizeTimer = null;

  let resizeObserver = null;
  let intersectionObserver = null;
  let presentObserver = null;

  let renderCount = 0;
  let pmremBakeCount = 0;
  let pmremDisposeCount = 0;

  function updateMotionUi() {
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', String(wavesPlaying));
      playBtn.textContent = wavesPlaying ? 'Pause Waves' : 'Play Waves';
      playBtn.classList.toggle('active', wavesPlaying);
    }
    if (arBtn) {
      arBtn.setAttribute('aria-pressed', String(autoRotateEnabled));
      arBtn.textContent = `Auto-Rotate: ${autoRotateEnabled ? 'On' : 'Off'}`;
      arBtn.classList.toggle('active', autoRotateEnabled);
    }
    if (statusEl) {
      if (!wavesPlaying && !autoRotateEnabled) {
        statusEl.textContent = prefersReducedMotion
          ? 'Paused (reduced motion) — press Play Waves to animate.'
          : 'Ocean paused. Drag to orbit or press Play Waves to resume.';
      } else if (!wavesPlaying) {
        statusEl.textContent = 'Waves paused; camera auto-rotating.';
      } else if (autoRotateEnabled) {
        statusEl.textContent = 'Ocean running with camera auto-rotate.';
      } else {
        statusEl.textContent = 'Ocean running (auto-rotate off).';
      }
    }
  }

  function setActiveCameraButtons(view) {
    activeView = view;
    if (camH) camH.classList.toggle('active', view === 'horizon');
    if (camO) camO.classList.toggle('active', view === 'overhead');
    if (camHP) camHP.classList.toggle('active', view === 'horizon');
    if (camOP) camOP.classList.toggle('active', view === 'overhead');
  }

  function isPresentMode() {
    return Boolean(simWrap && simWrap.classList.contains('sp-on'));
  }

  function getPresentZoom() {
    if (!simWrap) return 1;
    const z = parseFloat(simWrap.style.zoom);
    return Number.isFinite(z) && z > 0 ? z : 1;
  }

  function syncRotateSpeedForZoom() {
    if (!controls) return;
    const zoom = isPresentMode() ? getPresentZoom() : 1;
    controls.rotateSpeed = 1 / zoom;
  }

  function syncSize(forceDprUpdate = false) {
    if (!renderer || !camera || !composer || !bloomPass) return;
    const w = canvas.clientWidth || canvas.offsetWidth;
    const h = canvas.clientHeight || canvas.offsetHeight;
    if (!w || !h) return;

    const nextDpr = forceDprUpdate
      ? chooseAdaptivePixelRatio({
          currentDpr,
          baseDpr: window.devicePixelRatio || 1,
          avgFrameMs,
          presentMode: isPresentMode(),
          presentZoom: getPresentZoom(),
        })
      : currentDpr;

    if (nextDpr !== currentDpr || forceDprUpdate) {
      currentDpr = nextDpr;
      renderer.setPixelRatio(currentDpr);
    }

    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer.setSize(w, h);

    lastBloomSize = computeBloomResolution(w, h, currentDpr, 0.5);
    bloomPass.setSize(lastBloomSize.width, lastBloomSize.height);
    syncRotateSpeedForZoom();
    dirty = true;
  }

  function scheduleDebouncedResize() {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resizeTimer = null;
      syncSize(true);
      requestRender();
    }, RESIZE_DEBOUNCE_MS);
  }

  function applySunUniforms(elevationDeg) {
    if (!sky || !water || !sunVec) return;
    const dir = sunDirectionFromElevation(elevationDeg, 180);
    sunVec.set(dir.x, dir.y, dir.z);
    sky.material.uniforms['sunPosition'].value.copy(sunVec);
    water.material.uniforms['sunDirection'].value.copy(sunVec).normalize();
  }

  function bakeSkyEnvironment() {
    if (!pmremGenerator || !sky || !scene || disposed) return false;
    if (lastBakedSunDeg === sunDeg && envRT) return false;
    if (envRT) {
      envRT.dispose();
      pmremDisposeCount += 1;
    }
    envRT = pmremGenerator.fromScene(sky);
    scene.environment = envRT.texture;
    lastBakedSunDeg = sunDeg;
    pmremBakeCount += 1;
    dirty = true;
    return true;
  }

  function applyCameraPreset(view) {
    setActiveCameraButtons(view);
    if (!camera || !controls) return;
    const prevDamping = controls.enableDamping;
    controls.enableDamping = false;
    suppressChangeEvent = true;
    if (view === 'overhead') {
      camera.position.set(0, 250, 1);
      controls.target.set(0, 0, 0);
    } else {
      camera.position.set(30, 30, 100);
      controls.target.set(0, 10, 0);
    }
    controls.update(0);
    suppressChangeEvent = false;
    controls.enableDamping = prevDamping;
    requestRender();
  }

  function renderOnce() {
    if (!composer || disposed) return;
    const t0 = performance.now();
    composer.render();
    const frameMs = performance.now() - t0;
    renderCount += 1;
    avgFrameMs = avgFrameMs * 0.85 + frameMs * 0.15;

    const targetDpr = chooseAdaptivePixelRatio({
      currentDpr,
      baseDpr: window.devicePixelRatio || 1,
      avgFrameMs,
      presentMode: isPresentMode(),
      presentZoom: getPresentZoom(),
    });
    if (Math.abs(targetDpr - currentDpr) >= 0.1) {
      syncSize(true);
      composer.render();
    }
  }

  function queueFrame() {
    if (disposed || !loaded || rafId !== null) return;
    if (rafGate) {
      rafId = rafGate(tick);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function needsContinuousLoop() {
    return Boolean(wavesPlaying || (controls && controls.autoRotate) || isDragging || dirty);
  }

  function requestRender() {
    dirty = true;
    if (loaded && !disposed) {
      queueFrame();
    }
  }

  function tick(timestamp) {
    rafId = null;
    if (disposed || !loaded) return;

    if (lastTimestamp === null) {
      lastTimestamp = timestamp;
    }
    const rawDt = (timestamp - lastTimestamp) / 1000;
    lastTimestamp = timestamp;
    const dt = clampDt(rawDt, DEFAULT_MAX_DT);

    if (wavesPlaying && dt > 0) {
      water.material.uniforms['time'].value = stepOceanTime(
        water.material.uniforms['time'].value,
        dt,
        waveSpeed,
        true,
        DEFAULT_MAX_DT
      );
    }

    const controlDt = dt > 0 ? dt : 1 / 60;
    controls.dampingFactor = computeDampingFactor(BASE_DAMPING_FACTOR, controlDt);
    suppressChangeEvent = true;
    const cameraChanged = controls.update(controlDt);
    suppressChangeEvent = false;

    const shouldRender = dirty || wavesPlaying || controls.autoRotate || isDragging || cameraChanged;
    if (shouldRender) {
      renderOnce();
      dirty = false;
    }

    if (wavesPlaying || controls.autoRotate || isDragging || cameraChanged || dirty) {
      queueFrame();
    } else {
      // Nothing is animating: drop out of rAF until an interaction or resize wakes us.
      lastTimestamp = null;
    }
  }

  function showWebGLFallback() {
    failed = true;
    canvas.style.display = 'none';
    if (poster) poster.hidden = true;
    if (fallback) fallback.style.display = 'flex';
  }

  async function ensureLoaded() {
    if (loaded) return true;
    if (failed || disposed) return false;
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      try {
        const [bundleMod, fxMod] = await Promise.all([
          import('../../../assets/vendor/three-bundle.min.js'),
          import('../../../assets/vendor/three-fx.min.js'),
        ]);
        if (disposed) return false;

        THREE = bundleMod.THREE;
        const { OrbitControls } = bundleMod;
        const { Water, Sky, EffectComposer, RenderPass, UnrealBloomPass, OutputPass } = fxMod;

        try {
          renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: false,
            alpha: false,
            powerPreference: 'high-performance',
          });
        } catch {
          showWebGLFallback();
          return false;
        }

        currentDpr = chooseAdaptivePixelRatio({
          currentDpr: 1,
          baseDpr: window.devicePixelRatio || 1,
          avgFrameMs: 16,
          presentMode: isPresentMode(),
          presentZoom: getPresentZoom(),
        });
        renderer.setPixelRatio(currentDpr);
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.75;

        scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(0x001a30, 0.00035);

        camera = new THREE.PerspectiveCamera(55, 1, 1, 20000);
        camera.position.set(30, 30, 100);

        controls = new OrbitControls(camera, renderer.domElement);
        controls.maxPolarAngle = Math.PI * 0.493;
        controls.target.set(0, 10, 0);
        controls.minDistance = 20;
        controls.maxDistance = 350;
        controls.enableDamping = true;
        controls.dampingFactor = BASE_DAMPING_FACTOR;
        controls.autoRotate = autoRotateEnabled;
        controls.autoRotateSpeed = 0.5;
        controls.addEventListener('start', () => {
          isDragging = true;
          requestRender();
        });
        controls.addEventListener('end', () => {
          isDragging = false;
          requestRender();
        });
        controls.addEventListener('change', () => {
          if (!suppressChangeEvent) {
            requestRender();
          }
        });

        sky = new Sky();
        sky.scale.setScalar(10000);
        scene.add(sky);
        const skyUni = sky.material.uniforms;
        skyUni['turbidity'].value = 10;
        skyUni['rayleigh'].value = 2;
        skyUni['mieCoefficient'].value = 0.005;
        skyUni['mieDirectionalG'].value = 0.8;

        sunVec = new THREE.Vector3();
        pmremGenerator = new THREE.PMREMGenerator(renderer);

        const waterGeo = new THREE.PlaneGeometry(10000, 10000);
        const textureLoader = new THREE.TextureLoader();
        let waterNormals;
        waterNormalsPromise = new Promise((resolve) => {
          waterNormals = textureLoader.load(
            NORMAL_MAP_URL,
            (tex) => {
              tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
              waterNormalsReady = true;
              requestRender();
              resolve(true);
            },
            undefined,
            () => {
              waterNormalsReady = true;
              resolve(false);
            }
          );
        });

        water = new Water(waterGeo, {
          textureWidth: 256,
          textureHeight: 256,
          waterNormals,
          sunDirection: new THREE.Vector3(),
          sunColor: 0xffffff,
          waterColor: 0x001e0f,
          distortionScale: choppyTouched ? distortionScale : 3.7,
          fog: true,
        });
        water.rotation.x = -Math.PI / 2;
        scene.add(water);

        applySunUniforms(sunDeg);

        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));
        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(canvas.clientWidth || 720, canvas.clientHeight || 380),
          0.28,
          0.5,
          0.84
        );
        composer.addPass(bloomPass);
        composer.addPass(new OutputPass());

        syncSize(true);
        applyCameraPreset(activeView);

        // Compile shader programs asynchronously when supported before first render.
        if (typeof renderer.compileAsync === 'function') {
          await renderer.compileAsync(scene, camera);
        }
        if (disposed) return false;

        bakeSkyEnvironment();
        renderOnce();
        dirty = false;

        if (poster) poster.hidden = true;
        loaded = true;

        if (window.SimKit && window.SimKit.raf) {
          rafGate = window.SimKit.raf(canvas, {
            onChange: (live) => {
              lastTimestamp = null;
              if (live && needsContinuousLoop()) {
                queueFrame();
              }
            },
          });
        }

        if (window.ResizeObserver) {
          resizeObserver = new ResizeObserver(() => scheduleDebouncedResize());
          resizeObserver.observe(canvas);
        } else {
          window.addEventListener('resize', scheduleDebouncedResize);
        }

        if (simWrap && window.MutationObserver) {
          presentObserver = new MutationObserver(() => {
            syncSize(true);
            requestRender();
          });
          presentObserver.observe(simWrap, {
            attributes: true,
            attributeFilter: ['class', 'style'],
          });
        }

        if (needsContinuousLoop()) {
          queueFrame();
        }
        return true;
      } catch (err) {
        showWebGLFallback();
        console.error('CGI Water WebGL initialization failed:', err);
        return false;
      }
    })();

    return loadPromise;
  }

  // ── UI control bindings (active immediately, even before WebGL loads) ──
  if (sunSlider) {
    sunSlider.addEventListener('input', () => {
      sunDeg = Number(sunSlider.value);
      if (sunVal) sunVal.textContent = `${sunDeg}°`;
      ensureLoaded();

      if (!sunInputRafPending) {
        sunInputRafPending = true;
        window.requestAnimationFrame(() => {
          sunInputRafPending = false;
          applySunUniforms(sunDeg);
          requestRender();
        });
      }

      if (sunBakeTimer) clearTimeout(sunBakeTimer);
      sunBakeTimer = setTimeout(() => {
        sunBakeTimer = null;
        bakeSkyEnvironment();
        requestRender();
      }, SUN_BAKE_DEBOUNCE_MS);
    });

    sunSlider.addEventListener('change', () => {
      sunDeg = Number(sunSlider.value);
      if (sunVal) sunVal.textContent = `${sunDeg}°`;
      if (sunBakeTimer) {
        clearTimeout(sunBakeTimer);
        sunBakeTimer = null;
      }
      ensureLoaded().then((ok) => {
        if (!ok) return;
        applySunUniforms(sunDeg);
        bakeSkyEnvironment();
        requestRender();
      });
    });
  }

  if (choppySlider) {
    choppySlider.addEventListener('input', () => {
      choppyTouched = true;
      distortionScale = Number(choppySlider.value);
      if (choppyVal) choppyVal.textContent = choppySlider.value;
      ensureLoaded();
      if (water) {
        water.material.uniforms['distortionScale'].value = distortionScale;
        requestRender();
      }
    });
  }

  if (speedSlider) {
    speedSlider.addEventListener('input', () => {
      waveSpeed = Number(speedSlider.value);
      if (speedVal) speedVal.textContent = `${waveSpeed.toFixed(1)}×`;
      ensureLoaded();
      requestRender();
    });
  }

  [camH, camHP].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      ensureLoaded().then(() => applyCameraPreset('horizon'));
    });
  });

  [camO, camOP].forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      ensureLoaded().then(() => applyCameraPreset('overhead'));
    });
  });

  if (arBtn) {
    arBtn.addEventListener('click', () => {
      autoRotateEnabled = !autoRotateEnabled;
      if (controls) {
        controls.autoRotate = autoRotateEnabled;
        if (!autoRotateEnabled && !isDragging) {
          const prevDamping = controls.enableDamping;
          controls.enableDamping = false;
          suppressChangeEvent = true;
          controls.update(0);
          suppressChangeEvent = false;
          controls.enableDamping = prevDamping;
        }
      }
      updateMotionUi();
      ensureLoaded().then(() => requestRender());
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      wavesPlaying = !wavesPlaying;
      lastTimestamp = null;
      updateMotionUi();
      ensureLoaded().then(() => requestRender());
    });
  }

  // Trigger lazy WebGL creation when the ocean approaches the viewport or on first interaction.
  if (window.IntersectionObserver) {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          intersectionObserver.disconnect();
          intersectionObserver = null;
          ensureLoaded();
        }
      },
      { rootMargin: '250px' }
    );
    intersectionObserver.observe(canvas);
  } else {
    ensureLoaded();
  }

  if (simWrap) {
    const wakeOnce = () => {
      ensureLoaded();
    };
    simWrap.addEventListener('pointerdown', wakeOnce, { once: true, passive: true });
    simWrap.addEventListener('focusin', wakeOnce, { once: true });
  }

  document.addEventListener('fullscreenchange', () => {
    if (loaded) {
      syncSize(true);
      requestRender();
    }
  });

  updateMotionUi();
  setActiveCameraButtons('horizon');

  function dispose() {
    disposed = true;
    if (rafId !== null) {
      if (rafGate) rafGate.cancel(rafId);
      else window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (rafGate) rafGate.destroy();
    if (intersectionObserver) intersectionObserver.disconnect();
    if (resizeObserver) resizeObserver.disconnect();
    if (presentObserver) presentObserver.disconnect();
    if (sunBakeTimer) clearTimeout(sunBakeTimer);
    if (resizeTimer) clearTimeout(resizeTimer);
    if (envRT) {
      envRT.dispose();
      pmremDisposeCount += 1;
      envRT = null;
    }
    if (pmremGenerator) pmremGenerator.dispose();
    if (bloomPass) bloomPass.dispose();
    if (composer) composer.dispose();
    if (controls) controls.dispose();
    if (water) {
      water.geometry.dispose();
      water.material.dispose();
    }
    if (renderer) renderer.dispose();
  }

  window.__cgiWaterOcean = {
    ensureLoaded,
    isLoaded: () => loaded,
    getStats: () => ({
      loaded,
      failed,
      renderCount,
      pmremBakeCount,
      pmremDisposeCount,
      time: water ? water.material.uniforms['time'].value : 0,
      sunDeg,
      lastBakedSunDeg,
      distortionScale: water ? water.material.uniforms['distortionScale'].value : distortionScale,
      waveSpeed,
      wavesPlaying,
      autoRotate: controls ? controls.autoRotate : autoRotateEnabled,
      pixelRatio: renderer ? renderer.getPixelRatio() : 0,
      loopActive: rafId !== null,
      bloomSize: { ...lastBloomSize },
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      waterNormalsReady,
    }),
    setFixedState: async (opts = {}) => {
      const ok = await ensureLoaded();
      if (!ok) return null;
      if (opts.waitForNormals && waterNormalsPromise) {
        await waterNormalsPromise;
      }
      if (typeof opts.wavesPlaying === 'boolean') {
        wavesPlaying = opts.wavesPlaying;
      }
      if (typeof opts.autoRotate === 'boolean') {
        autoRotateEnabled = opts.autoRotate;
        controls.autoRotate = autoRotateEnabled;
      }
      if (typeof opts.waveSpeed === 'number') {
        waveSpeed = opts.waveSpeed;
        if (speedSlider) speedSlider.value = String(waveSpeed);
        if (speedVal) speedVal.textContent = `${waveSpeed.toFixed(1)}×`;
      }
      if (typeof opts.distortionScale === 'number') {
        choppyTouched = true;
        distortionScale = opts.distortionScale;
        water.material.uniforms['distortionScale'].value = distortionScale;
        if (choppySlider) choppySlider.value = String(distortionScale);
        if (choppyVal) choppyVal.textContent = String(distortionScale);
      }
      if (typeof opts.sunDeg === 'number') {
        sunDeg = opts.sunDeg;
        if (sunSlider) sunSlider.value = String(sunDeg);
        if (sunVal) sunVal.textContent = `${sunDeg}°`;
        applySunUniforms(sunDeg);
        bakeSkyEnvironment();
      }
      if (typeof opts.time === 'number') {
        water.material.uniforms['time'].value = opts.time;
      }
      if (opts.view === 'horizon' || opts.view === 'overhead') {
        applyCameraPreset(opts.view);
      }
      updateMotionUi();
      syncSize(true);
      renderOnce();
      dirty = false;
      return window.__cgiWaterOcean.getStats();
    },
    stepWithDt: (dtSeconds) => {
      if (!loaded || !water || !controls) return null;
      const dt = clampDt(dtSeconds, DEFAULT_MAX_DT);
      if (wavesPlaying && dt > 0) {
        water.material.uniforms['time'].value = stepOceanTime(
          water.material.uniforms['time'].value,
          dt,
          waveSpeed,
          true,
          DEFAULT_MAX_DT
        );
      }
      controls.dampingFactor = computeDampingFactor(BASE_DAMPING_FACTOR, dt || 1 / 60);
      suppressChangeEvent = true;
      controls.update(dt || 1 / 60);
      suppressChangeEvent = false;
      renderOnce();
      return window.__cgiWaterOcean.getStats();
    },
    dispose,
  };
}

initOceanController();
