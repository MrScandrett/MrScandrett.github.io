// Three.js 3D volcano surface scene, sky/lighting, terrain mesh, worker bridge,
// instanced vegetation/settlements + PDC spatial blast grid, and orbit controls.

import {
  lerp,
  clamp,
  computeEnvironmentPlacements,
} from './volcano-physics.mjs';

const TERRAIN_SEGS = 200;
const TERRAIN_SIZE = 40;
const GRID_SIZE = 8;
const GRID_CELL = TERRAIN_SIZE / GRID_SIZE;
const SLOPE_EPS = 0.25;

function fbmNoise(x, y, octaves) {
  return window.SimKit?.noise?.fbm ? window.SimKit.noise.fbm(x, y, octaves) : 0.5;
}

function makePlaceholderCanvas(r, g, b) {
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 2;
  const ctx = c.getContext('2d');
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 2, 2);
  return c;
}

function rgbaToCanvas(rgba, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.putImageData(new ImageData(rgba, size, size), 0, 0);
  return c;
}

export function createVolcanoScene({
  THREE,
  canvas,
  outer,
  state,
  getActiveEruption,
  getEruptions,
  getCustomVents,
  getCurrentView,
  isPlayingFn,
  onTimelineStep,
  loadClassicScript,
  onFirstFrame,
}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.physicallyCorrectLights = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x0b0606, 1);

  const gl = renderer.getContext();
  let glRendererName = '';
  if (gl) {
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    glRendererName = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
  }
  const isSoftwareGL = /SwiftShader|llvmpipe|Software|Mesa/i.test(glRendererName);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x180805, 0.018);

  let currentMaxH = 10;
  let simTime = 0;
  const wind = { x: 0, z: 0 };
  let lavaBase = 0;
  let sceneDirty = true;
  let hasTerrainData = false;
  let hasRenderedFirstFrame = false;
  let spinRenderAccumMs = 0;
  let lastRenderDurMs = 0;
  let lastShadowSunKey = '';

  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 800);
  let camTheta = 0.5;
  let camPhi = 1.12;
  const targetLookAt = new THREE.Vector3(0, 3, 0);
  const currentLookAt = new THREE.Vector3(0, 3, 0);
  let userDistOffset = 0;

  let isAutoSpin = true;
  let isCamLerping = false;
  let targetCamTheta = 0.5;
  let targetCamPhi = 1.12;
  let targetDistOffset = 0;
  let targetYOffset = 0;

  const camPresets = {
    orbit: { theta: 0.5, phi: 1.12, distOffset: 0, yOffset: 0 },
    vent: { theta: 0.0, phi: 0.55, distOffset: -16, yOffset: 5.0 },
    flank: { theta: 1.57, phi: 1.32, distOffset: -4, yOffset: 1.2 },
    plume: { theta: 0.35, phi: 1.38, distOffset: 12, yOffset: 15.0 },
    flow: { theta: -1.42, phi: 1.42, distOffset: -10, yOffset: -1.8 },
  };

  function setCameraPreset(mode) {
    document.querySelectorAll('.cam-btn:not(#btn-cam-spin)').forEach((b) => {
      b.classList.toggle('active', b.dataset.cam === mode);
    });
    const preset = camPresets[mode];
    if (!preset) return;
    targetCamTheta = preset.theta;
    targetCamPhi = preset.phi;
    targetDistOffset = preset.distOffset;
    targetYOffset = preset.yOffset;
    isCamLerping = true;
    sceneDirty = true;
  }

  function updateCam() {
    const colNorm = clamp(state.column / 45, 0, 1);
    const intensityNorm = clamp(state.intensity / 100, 0, 1);
    const targetY = lerp(2.8 + targetYOffset, currentMaxH * 0.45 + colNorm * 7.5 + targetYOffset, intensityNorm);
    const baseDist = lerp(30, 40 + colNorm * 14, intensityNorm);
    const effDist = clamp(baseDist + userDistOffset, 8, 85);

    targetLookAt.set(0, targetY, 0);
    currentLookAt.lerp(targetLookAt, 0.08);

    camera.position.set(
      currentLookAt.x + effDist * Math.sin(camPhi) * Math.sin(camTheta),
      currentLookAt.y + effDist * Math.cos(camPhi),
      currentLookAt.z + effDist * Math.sin(camPhi) * Math.cos(camTheta)
    );
    camera.lookAt(currentLookAt);
  }
  updateCam();

  // Orbit controls
  let isDrag = false;
  let lastMX = 0;
  let lastMY = 0;
  canvas.addEventListener('mousedown', (e) => {
    isDrag = true;
    isCamLerping = false;
    lastMX = e.clientX;
    lastMY = e.clientY;
    sceneDirty = true;
  });
  window.addEventListener('mouseup', () => { isDrag = false; });
  canvas.addEventListener('mousemove', (e) => {
    if (!isDrag) return;
    camTheta -= (e.clientX - lastMX) * 0.009;
    camPhi = clamp(camPhi - (e.clientY - lastMY) * 0.007, 0.22, 1.4);
    lastMX = e.clientX;
    lastMY = e.clientY;
    updateCam();
    sceneDirty = true;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    isCamLerping = false;
    userDistOffset = clamp(userDistOffset + e.deltaY * 0.04, -22, 45);
    updateCam();
    sceneDirty = true;
  }, { passive: false });

  let lTD = 0;
  let lTX = 0;
  let lTY = 0;
  canvas.addEventListener('touchstart', (e) => {
    isCamLerping = false;
    if (e.touches.length === 1) {
      isDrag = true;
      lTX = e.touches[0].clientX;
      lTY = e.touches[0].clientY;
    }
    if (e.touches.length === 2) {
      lTD = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    }
    sceneDirty = true;
  }, { passive: true });
  canvas.addEventListener('touchend', () => { isDrag = false; });
  canvas.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1 && isDrag) {
      camTheta -= (e.touches[0].clientX - lTX) * 0.012;
      camPhi = clamp(camPhi - (e.touches[0].clientY - lTY) * 0.009, 0.22, 1.4);
      lTX = e.touches[0].clientX;
      lTY = e.touches[0].clientY;
      updateCam();
      sceneDirty = true;
    }
    if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      userDistOffset = clamp(userDistOffset - (d - lTD) * 0.04, -22, 45);
      lTD = d;
      updateCam();
      sceneDirty = true;
    }
  }, { passive: true });

  function onResize() {
    const W = outer.clientWidth;
    const H = outer.clientHeight;
    if (W > 0 && H > 0) {
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      sceneDirty = true;
    }
  }
  window.addEventListener('resize', onResize);
  onResize();

  // Lighting
  const sunLight = new THREE.DirectionalLight(0xffecd0, 1.35);
  sunLight.position.set(8, 16, 6);
  sunLight.castShadow = true;
  const shadowSize = isSoftwareGL ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 70;
  sunLight.shadow.camera.left = -22;
  sunLight.shadow.camera.right = 22;
  sunLight.shadow.camera.top = 22;
  sunLight.shadow.camera.bottom = -22;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  const ambientLight = new THREE.AmbientLight(0x2d1c14, 0.9);
  scene.add(ambientLight);
  const fillLight = new THREE.DirectionalLight(0x758bc6, 0.25);
  fillLight.position.set(-6, 12, -5);
  scene.add(fillLight);

  const lavaLight = new THREE.PointLight(0xff5205, 0, 24, 2);
  lavaLight.position.set(0, 6, 0);
  scene.add(lavaLight);

  const rimLight = new THREE.DirectionalLight(0xff3a10, 0);
  rimLight.position.set(0, -2, -8);
  scene.add(rimLight);

  // Atmospheric Sky & Horizon Shader
  const skyGeo = new THREE.SphereGeometry(220, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      ashAmount: { value: 0.0 },
      sunBrightness: { value: 1.0 },
      sunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3) },
      time: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldDirection;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldDirection = normalize(worldPosition.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float ashAmount;
      uniform float sunBrightness;
      uniform vec3 sunDir;
      uniform float time;
      varying vec3 vWorldDirection;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDirection);
        float elevation = clamp(dir.y, 0.0, 1.0);

        vec3 zenithDay = vec3(0.09, 0.22, 0.52);
        vec3 horizonDay = vec3(0.65, 0.72, 0.82);
        vec3 skyDay = mix(horizonDay, zenithDay, pow(elevation, 0.45));

        float cosSun = dot(dir, normalize(sunDir));
        float sunDisc = smoothstep(0.9993, 0.9998, cosSun) * sunBrightness * (1.0 - ashAmount * 0.95);
        float sunHalo = pow(max(0.0, cosSun), 16.0) * 0.65 * sunBrightness * (1.0 - ashAmount * 0.8);
        vec3 sunColor = vec3(1.0, 0.92, 0.78) * (sunDisc * 8.0 + sunHalo * 1.5);

        float sunElev = normalize(sunDir).y;
        float sunsetFactor = clamp(1.0 - abs(sunElev) * 2.5, 0.0, 1.0);
        vec3 sunsetHorizon = vec3(0.85, 0.42, 0.15);
        skyDay = mix(skyDay, sunsetHorizon, sunsetFactor * (1.0 - elevation));

        vec3 nightSky = vec3(0.015, 0.022, 0.035);
        if (elevation > 0.04 && sunBrightness < 0.3) {
          float starN = hash(floor(dir.xz * 180.0));
          if (starN > 0.985) {
            float twinkle = 0.5 + 0.5 * sin(time * 6.0 + starN * 62.0);
            nightSky += vec3(0.75, 0.85, 1.0) * twinkle * (1.0 - sunBrightness * 3.3) * (elevation * 1.5);
          }
        }

        vec3 ambientSky = mix(nightSky, skyDay + sunColor, clamp(sunBrightness * 1.2, 0.0, 1.0));

        vec3 zenithAsh = vec3(0.018, 0.014, 0.012);
        vec3 horizonAsh = vec3(0.42, 0.18, 0.07);
        float ashNoise = noise(dir.xz * 4.5 + vec2(time * 0.02, 0.0)) * 0.18;
        vec3 ashSkyColor = mix(horizonAsh, zenithAsh, clamp(pow(elevation, 0.55) + ashNoise, 0.0, 1.0));

        vec3 finalColor = mix(ambientSky, ashSkyColor, clamp(ashAmount * 1.45, 0.0, 1.0));

        if (dir.y >= 0.0 && dir.y < 0.075) {
          float mH = sin(dir.x * 22.0) * 0.012 + sin(dir.x * 9.0 + 1.2) * 0.018 + 0.022;
          if (dir.y < mH) {
            float mDist = (dir.y / mH);
            vec3 ridgeColor = mix(vec3(0.12, 0.15, 0.20), horizonDay * 0.6, 0.45);
            if (ashAmount > 0.2) ridgeColor = mix(ridgeColor, horizonAsh * 0.4, ashAmount);
            finalColor = mix(ridgeColor, finalColor, mDist * 0.65);
          }
        }

        gl_FragColor = vec4(finalColor, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // Volcanic detail textures: tiny placeholders initially, populated asynchronously by Worker
  const detailTex = new THREE.CanvasTexture(makePlaceholderCanvas(128, 64, 128));
  detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping;
  detailTex.repeat.set(16, 16);

  const normalTex = new THREE.CanvasTexture(makePlaceholderCanvas(128, 128, 255));
  normalTex.wrapS = normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.repeat.set(16, 16);

  const roughnessTex = new THREE.CanvasTexture(makePlaceholderCanvas(200, 200, 200));
  roughnessTex.wrapS = roughnessTex.wrapT = THREE.RepeatWrapping;
  roughnessTex.repeat.set(16, 16);

  const volcanicMaps = { detailMap: detailTex, normalMap: normalTex, roughnessMap: roughnessTex };

  // Heightmaps and Colormaps
  const heightmaps = {};
  const heightmapPromises = {};
  const imgLoader = new THREE.ImageLoader();

  function fetchHeightmap(id) {
    if (!id) return Promise.resolve(null);
    if (heightmaps[id]) return Promise.resolve(heightmaps[id]);
    if (heightmapPromises[id]) return heightmapPromises[id];
    heightmapPromises[id] = new Promise((resolve) => {
      imgLoader.load(
        `../../assets/images/lessons/volcano-simulator/${id}-height.png`,
        (img) => {
          const c = document.createElement('canvas');
          c.width = img.width;
          c.height = img.height;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0);
          const data = ctx.getImageData(0, 0, img.width, img.height).data;
          const hData = new Float32Array(img.width * img.height);
          for (let i = 0; i < data.length; i += 4) hData[i / 4] = data[i] / 255.0;
          heightmaps[id] = { width: img.width, height: img.height, data: hData };
          resolve(heightmaps[id]);
        },
        undefined,
        () => resolve(null)
      );
    });
    return heightmapPromises[id];
  }

  const colormaps = {};
  const colormapPromises = {};
  const imgTexLoader = new THREE.TextureLoader();

  function fetchColormap(id) {
    if (!id) return Promise.resolve(null);
    if (colormaps[id]) return Promise.resolve(colormaps[id]);
    if (colormapPromises[id]) return colormapPromises[id];
    colormapPromises[id] = new Promise((resolve) => {
      imgTexLoader.load(
        `../../assets/images/lessons/volcano-simulator/${id}-color.jpg`,
        (tex) => {
          if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          colormaps[id] = tex;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
    return colormapPromises[id];
  }

  // Lazy main-thread terrain fallback (only loaded if Web Worker fails)
  let fallbackTerrain = null;
  let fallbackGrid = null;
  let fallbackOut = null;
  let fallbackModPromise = null;
  function loadFallbackModules() {
    if (!fallbackModPromise) {
      fallbackModPromise = Promise.all([
        import('./volcano-noise.mjs'),
        import('./volcano-terrain.mjs'),
      ]).then(([noiseMod, terrainMod]) => {
        if (!fallbackTerrain) {
          fallbackTerrain = terrainMod.createVolcanoTerrain({ size: TERRAIN_SIZE, fbm: fbmNoise });
        }
        return { noiseMod, terrainMod };
      });
    }
    return fallbackModPromise;
  }

  function activeHeightmap() {
    const activeEruption = getActiveEruption();
    const isProcedural = state.mode === 'exploration' && !activeEruption;
    return !isProcedural ? heightmaps[activeEruption] || null : null;
  }

  function terrainHeightAt(x, z) {
    if (lastGridHeights) {
      const half = TERRAIN_SIZE * 0.5;
      const fx = ((x + half) / TERRAIN_SIZE) * TERRAIN_SEGS;
      const fz = ((z + half) / TERRAIN_SIZE) * TERRAIN_SEGS;
      if (fx >= 0 && fz >= 0 && fx <= TERRAIN_SEGS && fz <= TERRAIN_SEGS) {
        const ix0 = Math.min(TERRAIN_SEGS - 1, Math.floor(fx));
        const iz0 = Math.min(TERRAIN_SEGS - 1, Math.floor(fz));
        const tx = fx - ix0;
        const tz = fz - iz0;
        const row = TERRAIN_SEGS + 1;
        const i00 = iz0 * row + ix0;
        return lerp(
          lerp(lastGridHeights[i00], lastGridHeights[i00 + 1], tx),
          lerp(lastGridHeights[i00 + row], lastGridHeights[i00 + row + 1], tx),
          tz
        );
      }
    }
    return fallbackTerrain ? fallbackTerrain.height(x, z, state.vtype, state.timeline, activeHeightmap(), getActiveEruption()) : 0;
  }

  function terrainSlope(x, z) {
    const hL = terrainHeightAt(x - SLOPE_EPS, z);
    const hR = terrainHeightAt(x + SLOPE_EPS, z);
    const hD = terrainHeightAt(x, z - SLOPE_EPS);
    const hU = terrainHeightAt(x, z + SLOPE_EPS);
    return Math.hypot((hR - hL) / (SLOPE_EPS * 2.0), (hU - hD) / (SLOPE_EPS * 2.0));
  }

  function slopeDir(x, z) {
    const hL = terrainHeightAt(x - SLOPE_EPS, z);
    const hR = terrainHeightAt(x + SLOPE_EPS, z);
    const hD = terrainHeightAt(x, z - SLOPE_EPS);
    const hU = terrainHeightAt(x, z + SLOPE_EPS);
    const sx = hL - hR;
    const sz = hD - hU;
    const l = Math.hypot(sx, sz) || 1e-5;
    return { x: sx / l, z: sz / l };
  }

  // Ocean, Caldera lake, Regional skirt
  const oceanGeo = new THREE.PlaneGeometry(TERRAIN_SIZE * 3.2, TERRAIN_SIZE * 3.2, 1, 1);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0c3254, roughness: 0.14, metalness: 0.75, transparent: true, opacity: 0.90,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  ocean.visible = false;
  scene.add(ocean);

  const calderaLakeGeo = new THREE.CircleGeometry(6.2, 48);
  calderaLakeGeo.rotateX(-Math.PI / 2);
  const calderaLakeMat = new THREE.MeshStandardMaterial({
    color: 0x127b72, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.88,
  });
  const calderaLake = new THREE.Mesh(calderaLakeGeo, calderaLakeMat);
  calderaLake.visible = false;
  scene.add(calderaLake);

  const skirtGeo = new THREE.PlaneGeometry(TERRAIN_SIZE * 3.5, TERRAIN_SIZE * 3.5, 32, 32);
  skirtGeo.rotateX(-Math.PI / 2);
  const skirtPos = skirtGeo.attributes.position;
  for (let k = 0; k < skirtPos.count; k++) {
    const sx = skirtPos.getX(k);
    const sz = skirtPos.getZ(k);
    const sDist = Math.max(Math.abs(sx), Math.abs(sz));
    const sEdge = Math.max(0, (sDist - TERRAIN_SIZE * 0.48) / (TERRAIN_SIZE * 0.7));
    skirtPos.setY(k, 0.08 - sEdge * 1.8);
  }
  skirtGeo.computeVertexNormals();
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x2e3028,
    roughness: 0.92,
    metalness: 0.02,
    normalMap: volcanicMaps.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughnessMap: volcanicMaps.roughnessMap,
  });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.receiveShadow = true;
  scene.add(skirtMesh);

  const texLoader = new THREE.TextureLoader();
  const rockTex = texLoader.load('../../assets/images/lessons/rock-cycle/gneiss.webp', () => {
    sceneDirty = true;
  });
  rockTex.wrapS = rockTex.wrapT = THREE.RepeatWrapping;
  rockTex.repeat.set(12, 12);
  if (THREE.sRGBEncoding) rockTex.encoding = THREE.sRGBEncoding;
  skirtMat.map = rockTex;

  let terrainMesh = null;
  let lastGridHeights = null;
  const craterPos = new THREE.Vector3(0, 10, 0);

  let treeTrunkMesh = null;
  let treeCanopyMesh = null;
  let houseBodyMesh = null;
  let houseRoofMesh = null;
  let envData = [];
  let envSpatialGrid = [];
  let envDirty = false;
  let envsAtRest = true;

  const tmpDummy = new THREE.Object3D();
  const tmpUp = new THREE.Vector3(0, 1, 0);
  const skyDayFog = new THREE.Color(0xa2b2c4);
  const skyAshFog = new THREE.Color(0x281810);
  const skyNightFog = new THREE.Color(0x02040a);
  const tmpBaseFog = new THREE.Color();
  const tmpSunDir = new THREE.Vector3();

  function buildSpatialGrid() {
    envSpatialGrid = Array.from({ length: GRID_SIZE * GRID_SIZE }, () => []);
    for (const env of envData) {
      const cx = clamp(Math.floor((env.x + TERRAIN_SIZE / 2) / GRID_CELL), 0, GRID_SIZE - 1);
      const cz = clamp(Math.floor((env.z + TERRAIN_SIZE / 2) / GRID_CELL), 0, GRID_SIZE - 1);
      envSpatialGrid[cz * GRID_SIZE + cx].push(env);
    }
  }

  function checkPdcEnvironmentalImpact(px, pz, speed) {
    if (speed < 2.5) return;
    const dynPressureKPa = (0.5 * 1.8 * speed * speed) * 0.12;
    if (dynPressureKPa < 2.5) return;

    const cx = clamp(Math.floor((px + TERRAIN_SIZE / 2) / GRID_CELL), 0, GRID_SIZE - 1);
    const cz = clamp(Math.floor((pz + TERRAIN_SIZE / 2) / GRID_CELL), 0, GRID_SIZE - 1);

    const impactRadius = 1.6;
    for (let dz = -1; dz <= 1; dz++) {
      const gz = cz + dz;
      if (gz < 0 || gz >= GRID_SIZE) continue;
      for (let dx = -1; dx <= 1; dx++) {
        const gx = cx + dx;
        if (gx < 0 || gx >= GRID_SIZE) continue;
        const cell = envSpatialGrid[gz * GRID_SIZE + gx];
        if (!cell) continue;
        for (let k = 0; k < cell.length; k++) {
          const env = cell[k];
          if (env.fallen && env.roofDestroyed) continue;
          const distSq = (env.x - px) * (env.x - px) + (env.z - pz) * (env.z - pz);
          if (distSq < impactRadius * impactRadius) {
            if (env.type === 'tree' && !env.fallen) {
              env.fallen = true;
              const d = Math.hypot(env.x - craterPos.x, env.z - craterPos.z) || 1;
              env.fallDirX = (env.x - craterPos.x) / d;
              env.fallDirZ = (env.z - craterPos.z) / d;
              envDirty = true;
            } else if (env.type === 'house' && dynPressureKPa > 8.0 && !env.roofDestroyed) {
              env.roofDestroyed = true;
              envDirty = true;
            }
          }
        }
      }
    }
  }

  function applyEnvironmentsFromWorker({ trees, treeCount, houses, houseCount }) {
    if (treeTrunkMesh) {
      scene.remove(treeTrunkMesh, treeCanopyMesh, houseBodyMesh, houseRoofMesh);
      treeTrunkMesh.geometry.dispose();
      treeCanopyMesh.geometry.dispose();
      houseBodyMesh.geometry.dispose();
      houseRoofMesh.geometry.dispose();
    }
    envData = [];

    const trunkGeo = new THREE.CylinderGeometry(0.03, 0.05, 0.3, 5);
    trunkGeo.translate(0, 0.15, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 1.0 });

    const canopyGeo = new THREE.ConeGeometry(0.22, 0.65, 6);
    canopyGeo.translate(0, 0.45, 0);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x183b15, roughness: 0.9 });

    const bodyGeo = new THREE.BoxGeometry(0.35, 0.25, 0.45);
    bodyGeo.translate(0, 0.125, 0);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xd8c8b8, roughness: 0.95 });

    const roofGeo = new THREE.ConeGeometry(0.35, 0.2, 4);
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.translate(0, 0.35, 0);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x9b4a32, roughness: 0.8 });

    treeTrunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, Math.max(1, treeCount));
    treeCanopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, Math.max(1, treeCount));
    houseBodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, Math.max(1, houseCount));
    houseRoofMesh = new THREE.InstancedMesh(roofGeo, roofMat, Math.max(1, houseCount));

    for (let i = 0; i < treeCount; i++) {
      const off = i * 5;
      const x = trees[off];
      const y = trees[off + 1];
      const z = trees[off + 2];
      const s = trees[off + 3];
      const r = trees[off + 4];
      tmpDummy.position.set(x, y, z);
      tmpDummy.scale.setScalar(s);
      tmpDummy.rotation.set(0, r, 0);
      tmpDummy.updateMatrix();
      treeTrunkMesh.setMatrixAt(i, tmpDummy.matrix);
      treeCanopyMesh.setMatrixAt(i, tmpDummy.matrix);
      envData.push({ type: 'tree', id: i, x, y, z, s, r, fallen: false, fallDirX: 0, fallDirZ: 0, charFrac: 0 });
    }

    for (let i = 0; i < houseCount; i++) {
      const off = i * 5;
      const x = houses[off];
      const y = houses[off + 1];
      const z = houses[off + 2];
      const s = houses[off + 3];
      const r = houses[off + 4];
      tmpDummy.position.set(x, y, z);
      tmpDummy.scale.setScalar(s);
      tmpDummy.rotation.set(0, r, 0);
      tmpDummy.updateMatrix();
      houseBodyMesh.setMatrixAt(i, tmpDummy.matrix);
      houseRoofMesh.setMatrixAt(i, tmpDummy.matrix);
      envData.push({ type: 'house', id: i, x, y, z, s, r, roofDestroyed: false, charFrac: 0 });
    }

    treeTrunkMesh.count = treeCanopyMesh.count = treeCount;
    houseBodyMesh.count = houseRoofMesh.count = houseCount;

    [treeTrunkMesh, treeCanopyMesh, houseBodyMesh, houseRoofMesh].forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
    });

    envsAtRest = true;
    envDirty = false;
    buildSpatialGrid();
    renderer.shadowMap.needsUpdate = true;
    sceneDirty = true;
  }

  function updateEnvironments(stage) {
    if (!treeTrunkMesh) return;
    if (!envDirty && stage <= 0.3 && envsAtRest) return;

    const activeEruption = getActiveEruption();
    let tDirty = false;
    let hDirty = false;

    for (const env of envData) {
      const h = terrainHeightAt(env.x, env.z);
      let scale = env.s;
      let rotX = 0;
      let rotZ = 0;
      let canopyScale = scale;

      if (env.fallen) {
        rotX = env.fallDirZ * (Math.PI / 2.15);
        rotZ = -env.fallDirX * (Math.PI / 2.15);
        canopyScale = scale * 0.05;
      } else if (stage > 0.3) {
        const destroyFrac = Math.min(1, (stage - 0.3) * 2.5);
        if (activeEruption === 'sthelenr1980' && env.z < 0) {
          rotX = destroyFrac * Math.PI / 2.2;
          canopyScale = scale * Math.max(0.05, 1 - destroyFrac);
        } else {
          scale = env.s * Math.max(0.1, 1 - destroyFrac * 0.8);
          canopyScale = scale;
        }
      }

      tmpDummy.position.set(env.x, h, env.z);
      tmpDummy.rotation.set(rotX, env.r, rotZ);
      tmpDummy.scale.setScalar(scale);
      tmpDummy.updateMatrix();

      if (env.type === 'tree') {
        treeTrunkMesh.setMatrixAt(env.id, tmpDummy.matrix);
        tmpDummy.scale.setScalar(canopyScale);
        tmpDummy.updateMatrix();
        treeCanopyMesh.setMatrixAt(env.id, tmpDummy.matrix);
        tDirty = true;
      } else {
        if (env.roofDestroyed || stage > 0.4) {
          tmpDummy.position.y -= Math.min(0.5, (stage - 0.4) * 2);
          tmpDummy.updateMatrix();
        }
        houseBodyMesh.setMatrixAt(env.id, tmpDummy.matrix);
        if (!env.roofDestroyed) {
          houseRoofMesh.setMatrixAt(env.id, tmpDummy.matrix);
        } else {
          tmpDummy.scale.set(0.01, 0.01, 0.01);
          tmpDummy.updateMatrix();
          houseRoofMesh.setMatrixAt(env.id, tmpDummy.matrix);
        }
        hDirty = true;
      }
    }

    if (tDirty) {
      treeTrunkMesh.instanceMatrix.needsUpdate = true;
      treeCanopyMesh.instanceMatrix.needsUpdate = true;
    }
    if (hDirty) {
      houseBodyMesh.instanceMatrix.needsUpdate = true;
      houseRoofMesh.instanceMatrix.needsUpdate = true;
    }
    envsAtRest = stage <= 0.3 && !envData.some((e) => e.fallen || e.roofDestroyed);
    if (tDirty || hDirty) {
      renderer.shadowMap.needsUpdate = true;
      sceneDirty = true;
    }
  }

  function resetEnvironments() {
    for (const env of envData) {
      env.fallen = false;
      env.roofDestroyed = false;
      env.charFrac = 0;
    }
    envDirty = true;
    updateEnvironments(state.timeline);
  }

  let eruptionSystem = null;
  let eruptionPromise = null;
  function ensureEruptionSystem() {
    if (eruptionSystem) return eruptionSystem.ensureAssets();
    if (eruptionPromise) return eruptionPromise;
    eruptionPromise = import('./volcano-eruption.mjs').then(({ createEruptionSystem }) => {
      eruptionSystem = createEruptionSystem({
        THREE,
        scene,
        state,
        wind,
        craterPos,
        getActiveEruption,
        getTerrainHeightAt: terrainHeightAt,
        getSlopeDir: slopeDir,
        getTerrainSlope: terrainSlope,
        getGridHeights: () => lastGridHeights,
        getCustomVents,
        onPdcImpact: checkPdcEnvironmentalImpact,
        onResetEnvironments: resetEnvironments,
        loadClassicScript,
        terrainSize: TERRAIN_SIZE,
        terrainSegs: TERRAIN_SEGS,
      });
      if (lastGridHeights) eruptionSystem.rebuildLavaStreams();
      sceneDirty = true;
      return eruptionSystem.ensureAssets();
    });
    return eruptionPromise;
  }

  function updateSky(intensity) {
    const t = intensity / 100;
    skyMat.uniforms.ashAmount.value = t;
    let r, g, b;
    if (t < 0.22) {
      const f = t / 0.22;
      r = lerp(0.65, 0.55, f); g = lerp(0.72, 0.50, f); b = lerp(0.82, 0.40, f);
    } else if (t < 0.6) {
      const f = (t - 0.22) / 0.38;
      r = lerp(0.55, 0.42, f); g = lerp(0.50, 0.22, f); b = lerp(0.40, 0.12, f);
    } else {
      const f = (t - 0.6) / 0.4;
      r = lerp(0.42, 0.18, f); g = lerp(0.22, 0.08, f); b = lerp(0.12, 0.04, f);
    }
    scene.fog.color.setRGB(r, g, b);
    scene.fog.density = lerp(0.008, 0.030, t);
    sceneDirty = true;
  }

  function updateLighting(t) {
    const flow = 1 - state.viscosity / 100;
    lavaBase = t * (1.6 + flow * 3.2);
    lavaLight.color.setRGB(1.0, 0.35 + t * 0.25, 0.05);
    rimLight.intensity = t * 0.65;

    let currentHour = 12;
    const activeEruption = getActiveEruption();
    const ev = getEruptions().find((e) => e.id === activeEruption);
    if (ev && ev.timeOfDay !== undefined) {
      currentHour = (ev.timeOfDay + state.timeline * ev.duration) % 24;
    }

    const sunAngle = ((currentHour - 12) / 24) * Math.PI * 2;
    sunLight.position.set(Math.sin(sunAngle) * 20, Math.cos(sunAngle) * 20, 6);
    const sunKey = `${activeEruption || state.vtype}:${Math.round(currentHour * 20)}`;
    if (sunKey !== lastShadowSunKey) {
      lastShadowSunKey = sunKey;
      renderer.shadowMap.needsUpdate = true;
    }

    const sunH = Math.cos(sunAngle);
    const sunBrightness = clamp(sunH * 2.5 + 0.2, 0.0, 1.0);

    const ambientBrightness = sunBrightness * (1.0 - Math.min(t, 1.0) * 0.7);
    ambientLight.intensity = lerp(0.5, 0.85, ambientBrightness);
    sunLight.intensity = lerp(1.1, 0.1, t * 0.7) * sunBrightness;
    fillLight.intensity = lerp(0.2, 0.05, t) * sunBrightness + (1.0 - sunBrightness) * 1.4;

    tmpBaseFog.copy(skyNightFog).lerp(skyDayFog, sunBrightness);
    const ashFogFactor = Math.min(1.0, (state.intensity / 100) * (state.column / 16));
    tmpBaseFog.lerp(skyAshFog, ashFogFactor * 0.75);
    scene.fog.color.copy(tmpBaseFog);

    tmpSunDir.copy(sunLight.position).normalize();
    skyMat.uniforms.sunBrightness.value = sunBrightness;
    skyMat.uniforms.sunDir.value.copy(tmpSunDir);
    skyMat.uniforms.ashAmount.value = Math.min(1.0, (state.intensity / 100) * (state.column / 15));
    skyMat.uniforms.time.value = simTime;

    const glowVal = lavaBase * (1.0 + (1.0 - sunBrightness) * 2.5);
    eruptionSystem?.syncLighting({
      sunDir: tmpSunDir,
      sunColor: sunLight.color,
      ambientColor: ambientLight.color,
      glowVal,
      simTime,
    });
    return sunBrightness;
  }

  function createTerrainMesh(vtype, hasColormap) {
    if (terrainMesh) {
      scene.remove(terrainMesh);
      terrainMesh.geometry.dispose();
    }

    const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, TERRAIN_SEGS, TERRAIN_SEGS);
    geo.rotateX(-Math.PI / 2);

    const activeEruption = getActiveEruption();
    const mapTex = hasColormap ? colormaps[activeEruption] : rockTex;
    if (mapTex) {
      mapTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    }

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: mapTex,
      normalMap: volcanicMaps.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: volcanicMaps.roughnessMap,
      roughness: 0.86,
      metalness: 0.03,
    });

    mat.userData.uniforms = {
      uTime: { value: 0 },
      uDetailTex: { value: volcanicMaps.detailMap },
      uHasColormap: { value: hasColormap ? 1.0 : 0.0 },
      uTimeline: { value: state.timeline },
      uIntensity: { value: state.intensity },
      uCraterPos: { value: craterPos.clone() },
      uWind: { value: new THREE.Vector2(wind.x, wind.z) },
      uMaxH: { value: currentMaxH },
      uPyroActivity: { value: state.pyro },
    };

    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, mat.userData.uniforms);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           varying vec3 vTerrainWorldPos;
           varying vec3 vTerrainWorldNormal;
           varying float vTerrainSlope;
          `
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec4 twp = modelMatrix * vec4(position, 1.0);
           vTerrainWorldPos = twp.xyz;
           vTerrainWorldNormal = normalize(mat3(modelMatrix) * normal);
           vTerrainSlope = 1.0 - clamp(vTerrainWorldNormal.y, 0.0, 1.0);
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uTime;
           uniform sampler2D uDetailTex;
           uniform float uHasColormap;
           uniform float uTimeline;
           uniform float uIntensity;
           uniform vec3 uCraterPos;
           uniform vec2 uWind;
           uniform float uMaxH;
           uniform float uPyroActivity;

           varying vec3 vTerrainWorldPos;
           varying vec3 vTerrainWorldNormal;
           varying float vTerrainSlope;
          `
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
           vec2 microUV1 = vTerrainWorldPos.xz * 0.45;
           vec2 microUV2 = vTerrainWorldPos.xz * 1.8;
           float rockGrit1 = texture2D(uDetailTex, microUV1).r;
           float rockGrit2 = texture2D(uDetailTex, microUV2).g;
           float microDetail = (rockGrit1 * 0.65 + rockGrit2 * 0.35);

           float strata = sin(vTerrainWorldPos.y * 6.5 + microDetail * 2.2) * 0.5 + 0.5;
           float cliffFactor = smoothstep(0.32, 0.75, vTerrainSlope);
           bool isSnowOrIce = (diffuseColor.r > 0.62 && diffuseColor.g > 0.65 && diffuseColor.b > 0.68);

           if (uHasColormap > 0.5) {
             diffuseColor.rgb *= (0.78 + microDetail * 0.44);
             if (isSnowOrIce) {
               vec3 glacierIce = vec3(0.55, 0.75, 0.90) * (0.88 + strata * 0.20);
               diffuseColor.rgb = mix(diffuseColor.rgb, glacierIce, cliffFactor * 0.35);
             } else {
               vec3 cliffRock = mix(vec3(0.18, 0.17, 0.17), vec3(0.38, 0.35, 0.32), strata);
               diffuseColor.rgb = mix(diffuseColor.rgb, cliffRock, cliffFactor * 0.55);
             }
           } else {
             diffuseColor.rgb *= (0.82 + microDetail * 0.36);
             if (isSnowOrIce) {
               vec3 glacierIce = vec3(0.58, 0.78, 0.92) * (0.88 + strata * 0.20);
               diffuseColor.rgb = mix(diffuseColor.rgb, glacierIce, cliffFactor * 0.35);
             } else {
               vec3 darkStrata = diffuseColor.rgb * (0.82 + strata * 0.36);
               diffuseColor.rgb = mix(diffuseColor.rgb, darkStrata, cliffFactor * 0.6);
             }
           }

           if (uTimeline > 0.22) {
             float ashAccum = clamp((uTimeline - 0.22) * 1.5, 0.0, 1.0);
             float upward = smoothstep(0.40, 0.85, vTerrainWorldNormal.y);
             vec2 windDir = normalize(uWind + vec2(0.001, 0.001));
             float downwind = clamp(dot(vTerrainWorldNormal.xz, windDir) * 0.5 + 0.5, 0.0, 1.0);
             float ashCoverage = ashAccum * upward * (0.65 + downwind * 0.35);
             vec3 ashColor = vec3(0.44, 0.41, 0.38);
             diffuseColor.rgb = mix(diffuseColor.rgb, ashColor, ashCoverage * 0.82);
           }

           if (uPyroActivity > 3.0 && uTimeline > 0.12) {
             float valleyBed = 1.0 - smoothstep(0.10, 0.55, vTerrainSlope);
             float dCrater = length(vTerrainWorldPos.xz - uCraterPos.xz);
             float runoutLimit = 4.0 + (uPyroActivity / 100.0) * 15.5;
             if (dCrater < runoutLimit) {
               float distFactor = clamp((runoutLimit - dCrater) / runoutLimit, 0.0, 1.0);
               float depositCoverage = distFactor * clamp((uTimeline - 0.12) * 2.2, 0.0, 1.0) * (uPyroActivity / 100.0);
               depositCoverage = clamp(depositCoverage, 0.0, 0.88);
               vec3 ignimbritePumice = vec3(0.40, 0.36, 0.30);
               vec3 scorchCharcoal = vec3(0.10, 0.08, 0.07);
               vec3 depositColor = mix(scorchCharcoal, ignimbritePumice, smoothstep(0.20, 0.75, distFactor));
               diffuseColor.rgb = mix(diffuseColor.rgb, depositColor, depositCoverage * (0.55 + valleyBed * 0.45));
             }
           }

           float dVent = length(vTerrainWorldPos.xz - uCraterPos.xz);
           if (dVent < 3.2 && uIntensity > 3.0) {
             float heatRadius = clamp(1.0 - dVent / 3.2, 0.0, 1.0);
             float heat = heatRadius * (uIntensity / 100.0);
             float crackNoise = abs(sin(vTerrainWorldPos.x * 5.0 + vTerrainWorldPos.z * 5.0 + microDetail * 4.0) - 0.5);
             float fissure = 1.0 - smoothstep(0.02, 0.15, crackNoise);
             vec3 deepMolten = vec3(1.8, 0.35, 0.04);
             vec3 hotCore = vec3(3.5, 1.8, 0.4);
             vec3 thermalColor = mix(deepMolten, hotCore, fissure);
             diffuseColor.rgb += thermalColor * (heat * 0.95 + fissure * heat * 0.6) * (0.85 + 0.15 * sin(uTime * 4.0));
           }
          `
        );
    };

    terrainMesh = new THREE.Mesh(geo, mat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    scene.add(terrainMesh);

    const isIsland = vtype === 'shield' || activeEruption === 'krakatoa1883' || activeEruption === 'maunaloa2022';
    ocean.visible = isIsland;
    ocean.position.y = -0.15;
    skirtMesh.visible = !isIsland;
    sceneDirty = true;
  }

  function applyTerrainResult({ maxH, changed, heights, colors, normals, vtype, stage, hasColormap, env }) {
    currentMaxH = maxH;
    const activeEruption = getActiveEruption();

    if (changed && terrainMesh) {
      const geo = terrainMesh.geometry;
      const pos = geo.attributes.position;
      const colorAttr = geo.attributes.color || new THREE.BufferAttribute(new Float32Array(pos.count * 3), 3);
      const normalAttr = geo.attributes.normal;
      for (let i = 0; i < pos.count; i++) pos.setY(i, heights[i]);
      colorAttr.array.set(colors);
      geo.setAttribute('color', colorAttr);
      pos.needsUpdate = true;
      colorAttr.needsUpdate = true;
      if (normals && normalAttr) {
        normalAttr.array.set(normals);
        normalAttr.needsUpdate = true;
      } else {
        geo.computeVertexNormals();
      }
      lastGridHeights = heights;
      hasTerrainData = true;
      renderer.shadowMap.needsUpdate = true;
      sceneDirty = true;
    }

    craterPos.set(0, maxH, 0);
    if (activeEruption === 'sthelenr1980' && stage >= 0.15) {
      const breachF = Math.min(1, (stage - 0.15) / 0.15);
      craterPos.z = -1.4 * breachF;
      craterPos.y = terrainHeightAt(0, craterPos.z) + 0.15;
    } else if ((activeEruption === 'tambora1815' || activeEruption === 'krakatoa1883') && stage > 0.5) {
      craterPos.y = terrainHeightAt(0, 0) + 0.15;
    } else if (vtype === 'caldera') {
      craterPos.y = terrainHeightAt(0, 0) + 0.15;
    }
    lavaLight.position.copy(craterPos).addScaledVector(tmpUp, 1.5);

    if (calderaLake) {
      const hasCalderaLake = (vtype === 'caldera' && !activeEruption) ||
        (activeEruption === 'pinatubo1991' && stage >= 0.76) ||
        (activeEruption === 'tambora1815' && stage >= 0.78);
      calderaLake.visible = hasCalderaLake;
      if (hasCalderaLake) {
        if (vtype === 'caldera') {
          calderaLake.position.set(0, 1.9, 0);
          calderaLake.scale.setScalar(1.0);
        } else if (activeEruption === 'pinatubo1991') {
          calderaLake.position.set(0, 4.3, 0);
          calderaLake.scale.setScalar(0.48);
        } else {
          calderaLake.position.set(0, 2.8, 0);
          calderaLake.scale.setScalar(0.75);
        }
      }
    }

    if (terrainMesh?.material?.userData?.uniforms) {
      const u = terrainMesh.material.userData.uniforms;
      u.uMaxH.value = maxH;
      u.uCraterPos.value.copy(craterPos);
      u.uTimeline.value = stage;
      u.uIntensity.value = state.intensity;
      u.uHasColormap.value = hasColormap ? 1.0 : 0.0;
      u.uPyroActivity.value = state.pyro;
      u.uWind.value.set(wind.x, wind.z);
    }

    if (changed) {
      eruptionSystem?.rebuildLavaStreams();
    }
    if (env) {
      if (!hasRenderedFirstFrame) {
        setTimeout(() => applyEnvironmentsFromWorker(env), 0);
      } else {
        applyEnvironmentsFromWorker(env);
      }
    }
    sceneDirty = true;
  }

  // Worker setup with main-thread fallback
  let worker = null;
  let workerReqId = 0;
  const workerCallbacks = new Map();
  const sentHeightmapsToWorker = new Set();

  try {
    worker = new Worker(new URL('./volcano-terrain-worker.mjs', import.meta.url), { type: 'module' });
    worker.onmessage = (e) => {
      const msg = e.data;
      if (!msg) return;
      if (msg.type === 'detailMaps') {
        detailTex.image = rgbaToCanvas(msg.detailRgba, msg.size);
        detailTex.needsUpdate = true;
        normalTex.image = rgbaToCanvas(msg.normalRgba, msg.size);
        normalTex.needsUpdate = true;
        roughnessTex.image = rgbaToCanvas(msg.roughRgba, msg.roughSize);
        roughnessTex.needsUpdate = true;
        sceneDirty = true;
        return;
      }
      const cb = workerCallbacks.get(msg.id);
      if (cb) {
        workerCallbacks.delete(msg.id);
        cb(msg);
      }
    };
    worker.onerror = () => {
      worker = null;
    };
    worker.postMessage({ id: ++workerReqId, type: 'detailMaps', size: 512 });
  } catch {
    worker = null;
  }

  if (!worker) {
    // Main-thread fallback if Worker is blocked
    loadFallbackModules().then(({ terrainMod }) => {
      const res = terrainMod.generateDetailMapBuffers(512, fbmNoise);
      detailTex.image = rgbaToCanvas(res.detailRgba, res.size);
      detailTex.needsUpdate = true;
      normalTex.image = rgbaToCanvas(res.normalRgba, res.size);
      normalTex.needsUpdate = true;
      roughnessTex.image = rgbaToCanvas(res.roughRgba, res.roughSize);
      roughnessTex.needsUpdate = true;
      sceneDirty = true;
    });
  }

  async function runTerrainSyncFallback(params) {
    const { noiseMod, terrainMod } = await loadFallbackModules();
    const pos = terrainMesh.geometry.attributes.position;
    if (!fallbackGrid || fallbackGrid.count !== pos.count) {
      const xs = new Float64Array(pos.count);
      const zs = new Float64Array(pos.count);
      for (let i = 0; i < pos.count; i++) { xs[i] = pos.getX(i); zs[i] = pos.getZ(i); }
      fallbackGrid = fallbackTerrain.createTerrainGrid(xs, zs);
      fallbackOut = { heights: new Float32Array(pos.count), colors: new Float32Array(pos.count * 3) };
    }
    const { maxH, changed } = fallbackGrid.update(params, fallbackOut);
    const heights = changed ? new Float32Array(fallbackOut.heights) : null;
    const normals = changed ? terrainMod.computeGridNormals(heights, TERRAIN_SEGS, TERRAIN_SIZE) : null;
    let env = null;
    if (params.includeEnvironments) {
      const seed = (typeof window !== 'undefined' && Number.isFinite(window.__VOLCANO_SEED)) ? window.__VOLCANO_SEED : 19790824;
      env = computeEnvironmentPlacements({
        size: TERRAIN_SIZE,
        vtype: params.vtype,
        stage: params.stage,
        hmap: params.hmap,
        eruption: params.eruption,
        maxH,
        craterX: 0,
        craterZ: 0,
        heightAt: (x, z) => fallbackTerrain.height(x, z, params.vtype, params.stage, params.hmap, params.eruption),
        slopeAt: (x, z) => {
          const hL = fallbackTerrain.height(x - SLOPE_EPS, z, params.vtype, params.stage, params.hmap, params.eruption);
          const hR = fallbackTerrain.height(x + SLOPE_EPS, z, params.vtype, params.stage, params.hmap, params.eruption);
          const hD = fallbackTerrain.height(x, z - SLOPE_EPS, params.vtype, params.stage, params.hmap, params.eruption);
          const hU = fallbackTerrain.height(x, z + SLOPE_EPS, params.vtype, params.stage, params.hmap, params.eruption);
          return Math.hypot((hR - hL) / (SLOPE_EPS * 2), (hU - hD) / (SLOPE_EPS * 2));
        },
        random: noiseMod.createSeededRandom(seed),
      });
    }
    return {
      maxH,
      changed,
      heights,
      colors: changed ? fallbackOut.colors : null,
      normals,
      trees: env?.trees || null,
      treeCount: env?.treeCount || 0,
      houses: env?.houses || null,
      houseCount: env?.houseCount || 0,
    };
  }

  let terrainUpdateSeq = 0;
  let workerTerrainBusy = false;
  let queuedTerrainUpdate = null;

  function dispatchTerrainWork(opts) {
    const { vtype, stage, eruption, hasColormap, force, includeEnvironments, reqSeq } = opts;
    const hmap = activeHeightmap();
    const hmapKey = hmap ? eruption : null;

    if (!worker) {
      runTerrainSyncFallback({
        vtype, stage, hmap, eruption, hasColormap, force, includeEnvironments,
      }).then((res) => {
        if (reqSeq !== terrainUpdateSeq) return;
        applyTerrainResult({
          ...res,
          vtype,
          stage,
          hasColormap,
          env: includeEnvironments ? { trees: res.trees, treeCount: res.treeCount, houses: res.houses, houseCount: res.houseCount } : null,
        });
      });
      return;
    }

    workerTerrainBusy = true;
    const id = ++workerReqId;
    const seed = (typeof window !== 'undefined' && Number.isFinite(window.__VOLCANO_SEED)) ? window.__VOLCANO_SEED : 19790824;
    const msg = {
      id,
      type: 'terrain',
      size: TERRAIN_SIZE,
      segs: TERRAIN_SEGS,
      vtype,
      stage,
      hmapKey,
      eruption,
      hasColormap,
      force,
      includeEnvironments,
      seed,
    };
    const transfer = [];
    if (hmap && hmapKey && !sentHeightmapsToWorker.has(hmapKey)) {
      sentHeightmapsToWorker.add(hmapKey);
      const copy = new Float32Array(hmap.data);
      msg.hmap = { width: hmap.width, height: hmap.height, data: copy };
      transfer.push(copy.buffer);
    }

    workerCallbacks.set(id, (res) => {
      workerTerrainBusy = false;
      if (queuedTerrainUpdate) {
        const next = queuedTerrainUpdate;
        queuedTerrainUpdate = null;
        dispatchTerrainWork(next);
      }
      if (reqSeq !== terrainUpdateSeq && !includeEnvironments) return;
      applyTerrainResult({
        ...res,
        vtype,
        stage,
        hasColormap,
        env: includeEnvironments ? { trees: res.trees, treeCount: res.treeCount, houses: res.houses, houseCount: res.houseCount } : null,
      });
      if (!hasRenderedFirstFrame) {
        setTimeout(() => { if (!hasRenderedFirstFrame) renderNow(); }, 0);
      }
    });
    worker.postMessage(msg, transfer);
  }

  function updateTerrain(vtype, _lavaIntensity, stage, { force = false, includeEnvironments = false } = {}) {
    if (!terrainMesh) return;
    const activeEruption = getActiveEruption();
    const hasColormap = !!(activeEruption && colormaps[activeEruption]);
    const isFresh = force || !terrainMesh.geometry.attributes.color;
    const reqSeq = ++terrainUpdateSeq;
    const opts = { vtype, stage, eruption: activeEruption, hasColormap, force: isFresh, includeEnvironments, reqSeq };
    if (workerTerrainBusy) {
      // Preserve includeEnvironments if a queued rebuild is waiting
      if (queuedTerrainUpdate?.includeEnvironments && !opts.includeEnvironments) {
        opts.includeEnvironments = true;
      }
      queuedTerrainUpdate = opts;
      return;
    }
    dispatchTerrainWork(opts);
  }

  let terrainRequest = 0;
  function rebuildTerrain() {
    const request = ++terrainRequest;
    const eruption = getActiveEruption();
    return Promise.all([
      fetchHeightmap(eruption),
      fetchColormap(eruption),
    ]).then(() => {
      if (request !== terrainRequest || eruption !== getActiveEruption()) return;
      const hasColormap = !!(eruption && colormaps[eruption]);
      createTerrainMesh(state.vtype, hasColormap);
      updateTerrain(state.vtype, 0, state.timeline, { force: true, includeEnvironments: true });
    });
  }

  function renderNow() {
    const t0 = performance.now();
    renderer.render(scene, camera);
    lastRenderDurMs = performance.now() - t0;
    sceneDirty = false;
    if (!hasRenderedFirstFrame) {
      hasRenderedFirstFrame = true;
      onFirstFrame?.();
    }
  }

  function animate(dt, ts) {
    dt = Math.min(dt, 0.05);
    const currentView = getCurrentView();
    const isPlaying = isPlayingFn();

    if (currentView !== 'cross-section') {
      if (!isDrag) {
        if (isAutoSpin) {
          camTheta += dt * 0.04;
        }
        if (isCamLerping) {
          camTheta = lerp(camTheta, targetCamTheta, 0.06);
          camPhi = lerp(camPhi, targetCamPhi, 0.06);
          userDistOffset = lerp(userDistOffset, targetDistOffset, 0.06);
          sceneDirty = true;
          if (Math.abs(camTheta - targetCamTheta) < 0.01 && Math.abs(camPhi - targetCamPhi) < 0.01) {
            isCamLerping = false;
          }
        }
      }
      updateCam();
    }

    if (isPlaying) {
      onTimelineStep(dt);
      sceneDirty = true;
    }

    simTime += dt;
    const i = state.intensity / 100;
    const windStrength = lerp(0.05, 0.75, i) + state.column / 120;
    wind.x = Math.sin(simTime * 0.35) * windStrength + 0.05;
    wind.z = Math.cos(simTime * 0.28 + 1.4) * windStrength;

    if (state.intensity > 0.02 || isPlaying) {
      ensureEruptionSystem();
    }
    eruptionSystem?.step(dt, simTime);
    if (envDirty) {
      envDirty = false;
      updateEnvironments(state.timeline);
    }

    const activeActivity = state.intensity > 0 || (eruptionSystem ? eruptionSystem.hasActiveActivity() : false);
    if (activeActivity) sceneDirty = true;

    const sunBrightness = updateLighting(i);

    const pulse = 0.76 + Math.sin(ts * 0.0031) * 0.13 + Math.sin(ts * 0.0079 + 1.4) * 0.07 + Math.sin(ts * 0.0017 + 2.9) * 0.04;
    const nightBoost = 1.0 + (1.0 - sunBrightness) * 4.0;
    lavaLight.intensity = lavaBase * pulse * nightBoost;

    if (terrainMesh?.material?.userData?.uniforms) {
      const u = terrainMesh.material.userData.uniforms;
      u.uTime.value = simTime;
      u.uTimeline.value = state.timeline;
      u.uIntensity.value = state.intensity;
    }

    if (currentView !== 'cross-section' && hasTerrainData) {
      const shouldRenderAlways = activeActivity || isPlaying || isDrag || isCamLerping || sceneDirty || !hasRenderedFirstFrame;
      if (shouldRenderAlways) {
        spinRenderAccumMs = 0;
        renderNow();
      } else if (isAutoSpin) {
        // On software WebGL / slow frames, pace quiescent idle spin so the main thread
        // stays responsive instead of saturating 4x-throttled CPUs on static frames.
        const needsPacing = isSoftwareGL || lastRenderDurMs > 45;
        spinRenderAccumMs += dt * 1000;
        if (!needsPacing || spinRenderAccumMs >= 200) {
          spinRenderAccumMs = 0;
          renderNow();
        }
      }
    }
  }

  return {
    animate,
    onResize,
    setCameraPreset,
    getAutoSpin: () => isAutoSpin,
    setAutoSpin(v) { isAutoSpin = !!v; sceneDirty = true; },
    markDirty() { sceneDirty = true; },
    rebuildTerrain,
    updateTerrain,
    updateEnvironments,
    updateSky,
    updateLighting,
    resetLavaField: () => {
      if (eruptionSystem) eruptionSystem.resetLavaField();
      else {
        const status = document.getElementById('lava-flow-status');
        if (status) status.textContent = 'No lava deposited yet.';
        const diag = document.getElementById('lava-diagnostics');
        if (diag) diag.textContent = '0 covered cells · 0 hot cells · max depth 0.00 model units · supplied 0.000 · stored 0.000 model volume units · balance error 0.00e+0';
      }
    },
    resetPdcField: () => {
      if (eruptionSystem) eruptionSystem.resetPdcField();
      else resetEnvironments();
    },
    ensureEruptionAssets: () => ensureEruptionSystem(),
    renderNow,
  };
}
