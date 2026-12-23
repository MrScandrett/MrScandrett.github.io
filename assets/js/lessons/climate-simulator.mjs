import { mountEarthConsole } from './earth-console.mjs';
import {setupAudio} from './earth-observatory.mjs';
import {scenarioPicker,startSandbox,startTimeline,isTimeline} from './earth-scenarios.mjs';
import { createStation } from './earth-station.mjs';
import { startCampaign } from './mother-earth.mjs';
import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import {
  PRESETS,
  MISSIONS,
  computeClimate,
  computeEnergyBudget,
  computeLocalProbe,
  evaluateMissions,
  evaluateTippingPoints,
  getMissionProgress,
} from './climate-model.mjs';
import { initMoleculeLab } from './climate-molecule-lab.mjs';

(function () {
  'use strict';

  const campaign = document.body.classList.contains('campaign');
  let syncCampaignGlobe, startingWorld;
  let station, syncProbe, clearProbe;
  if (campaign) {
    station = createStation((lat, lon) => syncProbe?.(lat, lon));
    setupAudio(document.getElementById('obs-audio'));
    const scenario = scenarioPicker();
    const updateWorld = (world, turn, actions, step = 0) => {
      if (!syncCampaignGlobe) startingWorld = world;
      if (!turn && !step && actions !== null) clearProbe?.();
      station.record(world, turn, actions, step);
      syncCampaignGlobe?.(world, actions !== null, step % 4);
    };
    const pause = isTimeline(scenario) ? startTimeline(scenario,updateWorld,station.regions)
      : scenario === 'campaign' ? startCampaign(updateWorld, station.inspectRegion, station.regions, (lat, lon) => syncProbe?.(lat, lon)) : startSandbox(scenario,updateWorld);
    station.bindFieldwork(pause);
    mountEarthConsole();
    document.getElementById('world-open').onclick = () => {
      pause();
      document.getElementById('world-picker').showModal();
    };
  }

  const { fbm } = SimKit.noise;
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function syncRangeVisual(el) {
    if (!el) return;
    const min = parseFloat(el.min);
    const max = parseFloat(el.max);
    const val = parseFloat(el.value);
    const lo = Number.isFinite(min) ? min : 0;
    const hi = Number.isFinite(max) ? max : 100;
    const v = Number.isFinite(val) ? val : lo;
    const pct = hi === lo ? 0 : clamp(((v - lo) / (hi - lo)) * 100, 0, 100);
    el.style.setProperty('--cos-range-progress', pct.toFixed(3) + '%');
  }

  /* ══════════════════════════════════════════
     EARTH TEXTURES & SHADER
  ══════════════════════════════════════════ */
  let earthMesh, cloudMesh, atmMesh, atmUniforms, earthUniforms, auroraUniforms, cloudUniforms;
  let graticuleGroup, subsolarMesh;
  let meltFrontVisibility = 1.0;

  // Accurate Natural Earth land is available immediately, even offline.
  function makeFallbackDayTex() {
    const cnv = EarthEngine.landCanvas(512, 256, { ocean: '#0b2e6b', land: '#3b6e38' });
    const tex = new THREE.CanvasTexture(cnv);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  // Binary land/ocean mask from Natural Earth 50m so shaders and Click-to-Probe distinguish continents from ocean
  const landMaskCanvas = EarthEngine.landCanvas(720, 360, { ocean: '#000000', land: '#ffffff' });
  const landMaskCtx = landMaskCanvas.getContext('2d', { willReadFrequently: true });
  function makeLandMaskTex() {
    const tex = new THREE.CanvasTexture(landMaskCanvas);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function sampleIsLand(lon, lat) {
    const uv = EarthEngine.lonLatToUV(lon, lat);
    const px = clamp(Math.floor(uv.u * landMaskCanvas.width), 0, landMaskCanvas.width - 1);
    const py = clamp(Math.floor(uv.v * landMaskCanvas.height), 0, landMaskCanvas.height - 1);
    return landMaskCtx.getImageData(px, py, 1, 1).data[0] > 128;
  }

  // No invented lights when the historical NASA night composite is absent.
  function makeFallbackNightTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 32;
    c.getContext('2d').fillStyle = '#020408';
    c.getContext('2d').fillRect(0, 0, 64, 32);
    return new THREE.CanvasTexture(c);
  }

  // Neutral 4x4 fallback until assets/data/rayleigh-benard.png loads
  function makeNeutralRbTex() {
    const c = document.createElement('canvas'); c.width = 4; c.height = 4;
    c.getContext('2d').fillStyle = '#808080';
    c.getContext('2d').fillRect(0, 0, 4, 4);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const cloudCanvasCache = new Map();
  // Noise is invariant across seasons. Only the latitude bands need recomputing.
  let noiseField;
  function buildCloudTexture(month = 9) {
    if (cloudCanvasCache.has(month)) return cloudCanvasCache.get(month);
    const W = 512, H = 256;
    const cnv = document.createElement('canvas');
    cnv.width = W; cnv.height = H;
    const ctx = cnv.getContext('2d');
    const img = ctx.createImageData(W, H);
    const d = img.data;
    const buildNoise = !noiseField;
    if (buildNoise) noiseField = new Float32Array(W*H);
    for (let py = 0; py < H; py++) {
      const ny = py / H;
      const lat = (0.5 - ny) * 180;
      const absLat = Math.abs(lat);
      const itczCenter = 7 * Math.sin((month - 3) * Math.PI / 6);
      const itcz       = Math.exp(-Math.pow((lat - itczCenter) / 7.5, 2)) * 0.42;
      const stormTrack = Math.exp(-Math.pow((absLat - 50) / 11, 2)) * 0.34;
      const polarFront = Math.exp(-Math.pow((absLat - 67) /  7, 2)) * 0.22;
      const dryBelt    = Math.exp(-Math.pow((absLat - 26) /  7, 2)) * 0.32;
      const latBias = (itcz + stormTrack + polarFront) * (1 - dryBelt) + 0.04;
      const zonalShear = Math.sin(lat * Math.PI / 60) * 0.08;
      for (let px = 0; px < W; px++) {
        const pixel = py*W+px;
        if (buildNoise) {
          const theta = (px/W + zonalShear) * Math.PI * 2;
          const cx = Math.cos(theta), sx = Math.sin(theta);
          const warp = fbm(cx*3+55,sx*3+ny*6+47,3);
          noiseField[pixel] = fbm(cx*5+120+warp,sx*5+ny*12+240,5)
            + fbm(cx*13+310,sx*13-ny*19+410,3)*0.15;
        }
        const alpha = clamp((noiseField[pixel]-0.50+latBias*0.22)/0.22*(0.68+latBias*0.65),0,1);
        const lum = Math.round(alpha * 255);
        const idx = (py * W + px) * 4;
        d[idx] = lum; d[idx + 1] = lum; d[idx + 2] = lum; d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    cloudCanvasCache.set(month, cnv);
    return cnv;
  }

  /* ══════════════════════════════════════════
     THREE.JS SCENE
  ══════════════════════════════════════════ */
  const canvas = document.getElementById('earth-canvas');
  const globe = document.getElementById('globe-outer');

  const { renderer, scene, camera, syncSize } = createScene(canvas, {
    THREE, fov: 42, near: 0.1, far: 1000, maxDpr: campaign ? 1.5 : 2, antialias: true, alpha: true
  });
  const camDist = campaign ? 7.25 : 5.2;
  camera.position.set(0, 1.05, camDist);
  camera.lookAt(0, 0, 0);

  // Stars — multiple groups with varying sizes and warm/cool color tints
  (function () {
    const groups = [
      { count: 2200, size: 0.13, color: 0xffffff, opacity: 0.80 },
      { count: 700,  size: 0.24, color: 0xfff8e8, opacity: 0.65 },
      { count: 400,  size: 0.09, color: 0xaad0ff, opacity: 0.55 },
      { count: 200,  size: 0.32, color: 0xffe0a0, opacity: 0.50 },
    ];
    groups.forEach(({ count, size, color, opacity }) => {
      const geo = new THREE.BufferGeometry();
      const verts = [];
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = 90 + Math.random() * 30;
        verts.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
      }
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity: campaign ? opacity*0.19 : opacity })));
    });
  })();

  // Lighting
  const sunLight = new THREE.DirectionalLight(0xfff5e8, 1.4);
  sunLight.position.set(5, 2, 4);
  scene.add(sunLight);
  scene.add(new THREE.AmbientLight(0x1a2850, 0.6));
  const fillLight = new THREE.DirectionalLight(0x4466cc, 0.25);
  fillLight.position.set(-4, -1, -3);
  scene.add(fillLight);

  // Earth — GPU ShaderMaterial with relief shading, landMask, ocean sun-glint, Rayleigh-Bénard convection,
  // polar/land amplified GISTEMP anomaly heat map, Energy Absorption view, and aerosol veil
  const earthGeo = new THREE.SphereGeometry(2, 64, 32);
  let surfaceVersion = -1;
  const regionalMap = campaign ? new THREE.CanvasTexture(station.surface.canvas) : null;
  if (regionalMap) {
    regionalMap.wrapS = THREE.RepeatWrapping;
    regionalMap.premultiplyAlpha = true;
    regionalMap.generateMipmaps = false;
    regionalMap.minFilter = THREE.LinearFilter;
  }
  earthUniforms = {
    regionalMap: { value: regionalMap },
    surfaceMode: { value: 0 },
    dayMap:       { value: makeFallbackDayTex() },
    nightMap:     { value: makeFallbackNightTex() },
    landMask:     { value: makeLandMaskTex() },
    rbMap:        { value: makeNeutralRbTex() },
    hasRb:        { value: 0.0 },
    uTime:        { value: 0.0 },
    sunDir:       { value: new THREE.Vector3(5, 2, 4).normalize() },
    sunIntensity: { value: 0.88 },
    sunColor:     { value: new THREE.Color(1.0, 0.96, 0.91) },
    iceLevel:     { value: 0.60 },
    tempAnomaly:  { value: 1.34 },
    deforest:     { value: 0.30 },
    oceanHeat:    { value: 0.70 },
    aerosolLevel: { value: 0.0 },
    heatMap:      { value: 0.0 },
    energyMode:   { value: 0.0 },
    cityLights:   { value: startingWorld?.sandbox ? 0 : 1 },
    uniformLit:   { value: 0.0 },
  };
  const earthMat = new THREE.ShaderMaterial({
    uniforms: earthUniforms,
    defines: campaign ? { OBSERVATORY: 1 } : {},
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      precision highp float;
      #ifdef OBSERVATORY
      uniform sampler2D regionalMap;
      uniform float surfaceMode;
      #endif
      uniform sampler2D dayMap;
      uniform float cityLights;
      uniform sampler2D nightMap;
      uniform sampler2D landMask;
      uniform sampler2D rbMap;
      uniform float hasRb;
      uniform float uTime;
      uniform vec3  sunDir;
      uniform float sunIntensity;
      uniform vec3  sunColor;
      uniform float iceLevel;
      uniform float tempAnomaly;
      uniform float deforest;
      uniform float oceanHeat;
      uniform float aerosolLevel;
      uniform float heatMap;
      uniform float energyMode;
      uniform float uniformLit;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      // Diverging NASA GISTEMP temperature anomaly palette (-2°C .. +6°C)
      vec3 gistempColor(float degC) {
        float x = clamp((degC + 2.0) / 8.0, 0.0, 1.0); // 0.25 = 0°C
        vec3 cCold2 = vec3(0.17, 0.51, 0.73); // -2°C deep cool blue
        vec3 cCold1 = vec3(0.50, 0.80, 0.76); // -0.8°C cyan
        vec3 cZero  = vec3(0.95, 0.96, 0.96); //  0.0°C neutral white
        vec3 cWarm1 = vec3(0.99, 0.86, 0.48); // +1.2°C warm yellow-amber
        vec3 cWarm2 = vec3(0.96, 0.43, 0.26); // +2.8°C orange-red
        vec3 cHot1  = vec3(0.72, 0.09, 0.17); // +4.5°C crimson
        vec3 cHot2  = vec3(0.45, 0.00, 0.16); // +6.0°C deep maroon
        if (x < 0.15) return mix(cCold2, cCold1, x / 0.15);
        if (x < 0.25) return mix(cCold1, cZero,  (x - 0.15) / 0.10);
        if (x < 0.42) return mix(cZero,  cWarm1, (x - 0.25) / 0.17);
        if (x < 0.62) return mix(cWarm1, cWarm2, (x - 0.42) / 0.20);
        if (x < 0.82) return mix(cWarm2, cHot1,  (x - 0.62) / 0.20);
        return mix(cHot1, cHot2, (x - 0.82) / 0.18);
      }

      // Surface absorption palette for Energy mode (0 = reflective ice .. 1 = hot absorbed surface)
      vec3 energyPalette(float t) {
        vec3 cReflect = vec3(0.58, 0.78, 0.99);
        vec3 cCool    = vec3(0.22, 0.74, 0.97);
        vec3 cMid     = vec3(0.06, 0.65, 0.91);
        vec3 cWarm    = vec3(0.96, 0.62, 0.04);
        vec3 cHot     = vec3(0.94, 0.27, 0.27);
        if (t < 0.28) return mix(cReflect, cCool, t / 0.28);
        if (t < 0.50) return mix(cCool, cMid, (t - 0.28) / 0.22);
        if (t < 0.76) return mix(cMid, cWarm, (t - 0.50) / 0.26);
        return mix(cWarm, cHot, (t - 0.76) / 0.24);
      }

      void main() {
        vec3  norm   = normalize(vWorldNormal);
        vec3  viewDir= normalize(cameraPosition - vWorldPos);
        float sunDot = dot(norm, sunDir);
        float dayMix = mix(smoothstep(-0.10, 0.12, sunDot), 1.0, uniformLit);

        vec4  dayTex   = texture2D(dayMap,   vUv);
        vec4  nightTex = texture2D(nightMap, vUv);
        float land     = texture2D(landMask, vUv).r; // 1.0 = continent, 0.0 = ocean

        // Subtle terrain relief gradient on continents
        float reliefShift = 0.0;
        #ifndef OBSERVATORY
        if (land > 0.5) {
          float lR = dot(texture2D(dayMap, vUv + vec2(0.0018, 0.0)).rgb, vec3(0.3, 0.6, 0.1));
          float lL = dot(texture2D(dayMap, vUv - vec2(0.0018, 0.0)).rgb, vec3(0.3, 0.6, 0.1));
          float lU = dot(texture2D(dayMap, vUv + vec2(0.0, 0.0036)).rgb, vec3(0.3, 0.6, 0.1));
          float lD = dot(texture2D(dayMap, vUv - vec2(0.0, 0.0036)).rgb, vec3(0.3, 0.6, 0.1));
          reliefShift = clamp(((lR - lL) * sunDir.x + (lU - lD) * sunDir.y) * 1.4, -0.14, 0.14);
        }

        // Rayleigh-Bénard convection cells (The Well) over ocean
        vec2  rbUv1 = vec2(vUv.x * 2.5 + uTime * 0.003, vUv.y * 1.5 - uTime * 0.0015);
        vec2  rbUv2 = vec2(vUv.x * 4.0 - uTime * 0.002, vUv.y * 2.5 + uTime * 0.002);
        float rbSample = mix(texture2D(rbMap, rbUv1).r, texture2D(rbMap, rbUv2).r, 0.35);
        float rbActive = hasRb * (1.0 - land) * clamp((max(0.0, tempAnomaly) * 0.16 + oceanHeat * 0.25), 0.0, 0.75);

        // Ocean thermal tint & RB convection cell structure on day texture
        vec3 dayRgb = dayTex.rgb;
        if (land < 0.45) {
          float convShift = (rbSample - 0.5) * rbActive * 0.22;
          float warmSea   = clamp(tempAnomaly / 5.5, -0.3, 1.0) * (1.0 - abs(vUv.y * 2.0 - 1.0) * 0.65);
          dayRgb.r = clamp(dayRgb.r + warmSea * 0.04 + convShift * 0.4, 0.0, 1.0);
          dayRgb.g = clamp(dayRgb.g + warmSea * 0.03 + convShift * 0.7, 0.0, 1.0);
          dayRgb.b = clamp(dayRgb.b - warmSea * 0.03 + convShift * 0.9, 0.0, 1.0);
        }

        #else
        // Preserve the reflectance and terrain detail in Blue Marble.
        vec3 dayRgb = dayTex.rgb;
        float rbSample = 0.5;
        float rbActive = 0.0;
        #endif

        // Deforestation & heat-drought dieback — strictly on LAND
        float latNorm    = vUv.y * 2.0 - 1.0; // -1 south pole .. +1 north pole
        float pole       = abs(latNorm);
        float vegBelt    = 1.0 - smoothstep(0.15, 0.72, pole);
        float heatStress = clamp(max(0.0, tempAnomaly - 0.8) / 4.5, 0.0, 1.0);
        float greenness  = clamp((dayRgb.g - dayRgb.r * 0.65) * 3.0, 0.25, 1.0);
        float dfShift    = land * vegBelt * greenness * clamp(deforest * 0.85 + heatStress * 0.40, 0.0, 1.0) * 0.42;
        #ifdef OBSERVATORY
        dfShift = 0.0;
        vec4 regional = texture2D(regionalMap,vUv);
        if (surfaceMode < 0.5) dayRgb = dayRgb*(1.0-regional.a) + regional.rgb;
        #endif
        dayRgb.r = min(1.0, dayRgb.r + dfShift * 0.58);
        dayRgb.g = max(0.0, dayRgb.g - dfShift * 0.30);
        dayRgb.b = max(0.0, dayRgb.b - dfShift * 0.22);

        // Lambertian diffuse + terrain relief + twilight terminator warm Rayleigh scatter
        float NdotL      = max(0.0, sunDot + reliefShift * 0.65);
        float shadeBase  = sqrt(clamp(NdotL * sunIntensity + 0.048, 0.0, 1.0));
        float shadeFlat  = clamp(0.76 + NdotL * 0.24 * sunIntensity, 0.68, 1.0);
        float shade      = mix(shadeBase, shadeFlat, uniformLit);
        float termArg    = (sunDot - 0.02) / 0.085;
        float terminator = exp(-(termArg * termArg)) * 0.058 * (1.0 - uniformLit);
        vec3  twilightCol= vec3(1.0, 0.52, 0.22) * terminator * sunIntensity;

        // Cryosphere: Continental ice sheets vs. Polar sea-ice pack with North Atlantic warmth & floe texture
        float lonRad     = vUv.x * 6.2831853;
        float lonDeg     = vUv.x * 360.0 - 180.0;
        float nAtlWarm   = exp(-pow(abs(lonDeg + 10.0) / 28.0, 2.0)) * smoothstep(0.52, 0.90, latNorm) * 0.055;
        float waveMod    = (sin(lonRad * 5.0 + 1.2) * 0.022 + cos(lonRad * 11.0 - 0.7) * 0.014 + sin(lonRad * 23.0) * 0.008);
        float landIceBias= land * 0.045;
        float iceLatDeg  = 75.0 - iceLevel * 25.0 + tempAnomaly * 3.5;
        float iceEdge    = clamp(iceLatDeg / 90.0 - landIceBias + waveMod + nAtlWarm, 0.05, 0.985);
        float iceMask    = smoothstep(iceEdge - 0.055, iceEdge + 0.035, pole);
        float packLeads  = (1.0 - land) * (1.0 - smoothstep(iceEdge - 0.02, iceEdge + 0.06, pole)) * (0.85 + 0.15 * sin(lonRad * 31.0 + pole * 40.0));
        float finalIce   = clamp(iceMask * mix(1.0, packLeads, 0.35), 0.0, 1.0);

        #ifdef OBSERVATORY
        // Ice and flooding are already encoded by the regional model.
        finalIce = 0.0;
        #endif
        // Ocean specular sun-glint
        vec3  halfVec    = normalize(sunDir + viewDir);
        float NdotH      = clamp(dot(norm, halfVec), 0.0, 1.0);
        float NdotV      = clamp(dot(norm, viewDir), 0.0, 1.0);
        float fresnel    = 0.04 + 0.96 * pow(1.0 - NdotV, 4.0);
        float specGlint  = (pow(NdotH, 145.0) + 0.18 * pow(NdotH, 22.0)) * (0.46 + 0.54 * fresnel) * (1.0 - land) * (1.0 - finalIce) * smoothstep(-0.02, 0.25, sunDot);
        vec3  glintCol   = sunColor * specGlint * sunIntensity * 0.65;

        vec3  litDay     = dayRgb * sunColor * shade + twilightCol + glintCol;
        vec3  litNight   = nightTex.rgb * cityLights * (0.92 * (1.0 - finalIce * 0.85)) + dayRgb * 0.035;
        vec3  baseRgb    = mix(litNight, litDay, dayMix);

        // Apply polar ice albedo across both day and night hemispheres
        float iceLit     = mix(clamp(NdotL * sunIntensity * 1.06 + 0.12, 0.08, 1.0), 0.95, uniformLit);
        vec3  iceTint    = mix(vec3(0.83, 0.92, 1.0), vec3(0.95, 0.98, 1.0), land);
        vec3  iceCol     = iceTint * iceLit;
        baseRgb          = mix(baseRgb, iceCol, finalIce);

        #ifdef OBSERVATORY
        // Optical path length increases toward the limb.
        float path = pow(1.0-NdotV, 2.6);
        baseRgb = mix(baseRgb, vec3(0.32,0.62,0.97), path * dayMix * 0.56);
        #endif

        // Volcanic sulfate aerosol veil
        if (aerosolLevel > 0.01) {
          float veil = aerosolLevel * (0.14 + 0.20 * (1.0 - NdotV));
          baseRgb = mix(baseRgb, vec3(0.76, 0.84, 0.94) * max(0.25, shade), veil);
        }

        // Heat Map mode — NASA GISTEMP diverging anomaly scale with Arctic & Continental Amplification
        if (heatMap > 0.5) {
          float northPolar = smoothstep(0.35, 0.92, latNorm) * 1.05;
          float southPolar = smoothstep(0.45, 0.92, -latNorm) * 0.55;
          float polarAmp   = 0.82 + northPolar + southPolar;
          float landAmp    = mix(0.88, 1.24, land);
          float spatialMod = 1.0 + 0.10 * sin(lonRad * 3.0 + latNorm * 4.0) + (rbSample - 0.5) * rbActive * 0.35;
          float localDegC  = tempAnomaly * polarAmp * landAmp * spatialMod;

          vec3  anomCol    = gistempColor(localDegC);
          float anomWeight = clamp(abs(localDegC) / 3.2, 0.18, 0.78);
          float lum        = dot(baseRgb, vec3(0.299, 0.587, 0.114));
          vec3  shadedAnom = anomCol * (0.42 + 0.68 * clamp(lum + 0.18, 0.0, 1.0));
          baseRgb          = mix(baseRgb, shadedAnom, anomWeight);
        }

        // Energy Balance mode — Albedo reflection vs. Absorbed Shortwave & Trapped IR
        if (energyMode > 0.5) {
          float localAlb   = mix(mix(0.07, 0.22 + deforest * 0.06, land), mix(0.62, 0.78, land), finalIce);
          float insolation = clamp(cos(latNorm * 1.45), 0.12, 1.0);
          float netAbsorb  = (1.0 - localAlb) * insolation * (1.0 - aerosolLevel * 0.18);
          float irTrapBoost= clamp(tempAnomaly / 6.0, -0.15, 0.32);
          float energyIdx  = clamp(netAbsorb * 0.92 + irTrapBoost * 0.35, 0.0, 1.0);
          vec3  eCol       = energyPalette(energyIdx);
          float lum        = dot(baseRgb, vec3(0.299, 0.587, 0.114));
          baseRgb          = mix(baseRgb, eCol * (0.46 + 0.64 * clamp(lum + 0.18, 0.0, 1.0)), 0.68);
        }

        #ifdef OBSERVATORY
        if (surfaceMode > 1.5) baseRgb = nightTex.rgb;
        else if (surfaceMode > 0.5) baseRgb = dayTex.rgb*(1.0-regional.a)+regional.rgb;
        #endif
        gl_FragColor = vec4(clamp(baseRgb, 0.0, 1.0), 1.0);
      }
    `,
  });
  earthMesh = new THREE.Mesh(earthGeo, earthMat);
  scene.add(earthMesh);

  // Load NASA textures & Rayleigh-Bénard convection dataset (non-blocking)
  const texLoader = new THREE.TextureLoader();
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texLoader.load('../../assets/textures/earth/blue-marble.jpg',
    tex => {
      tex.anisotropy = maxAniso;
      tex.wrapS = THREE.RepeatWrapping;
      earthUniforms.dayMap.value = tex;
    }, undefined, () => {}
  );
  texLoader.load('../../assets/textures/earth/black-marble.jpg',
    tex => {
      tex.anisotropy = maxAniso;
      tex.wrapS = THREE.RepeatWrapping;
      earthUniforms.nightMap.value = tex;
    }, undefined, () => {}
  );
  if (!campaign) texLoader.load('../../assets/data/rayleigh-benard.png',
    tex => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      earthUniforms.rbMap.value = tex;
      earthUniforms.hasRb.value = 1.0;
      const badge = document.getElementById('rb-badge');
      if (badge) badge.style.display = 'block';
    }, undefined, () => {}
  );

  // Clouds — day/night shaded ShaderMaterial drifting gently eastward relative to surface
  const cloudGeo = new THREE.SphereGeometry(2.006, 64, 32);
  const cloudTex = new THREE.CanvasTexture(buildCloudTexture(campaign ? 2 : 9));
  cloudTex.wrapS = THREE.RepeatWrapping;
  cloudUniforms = {
    cloudMap:     { value: cloudTex },
    sunDir:       { value: earthUniforms.sunDir.value },
    sunIntensity: { value: 0.88 },
    cloudOpacity: { value: 0.54 },
    aerosolLevel: { value: 0.0 },
    uniformLit:   { value: 0.0 },
  };
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: cloudUniforms,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform sampler2D cloudMap;
      uniform vec3  sunDir;
      uniform float sunIntensity;
      uniform float cloudOpacity;
      uniform float aerosolLevel;
      uniform float uniformLit;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        float coarse = texture2D(cloudMap, vUv).r;
        float fine = texture2D(cloudMap, vec2(vUv.x*5.0,fract(vUv.y*4.0))).r;
        float cAlpha = smoothstep(0.12,1.0,coarse*0.82+fine*0.28);
        float sDot = dot(normalize(vWorldNormal), sunDir);
        float daySide = mix(clamp(sDot * 1.1 + 0.16, 0.10, 1.0), 0.94, uniformLit);
        float term = exp(-pow(abs(sDot - 0.02) / 0.18, 2.0)) * 0.25 * (1.0 - uniformLit);
        vec3 col = mix(vec3(0.95, 0.98, 1.0), vec3(0.84, 0.89, 0.96), aerosolLevel * 0.5) * daySide * max(0.75, sunIntensity);
        col += vec3(1.0, 0.56, 0.28) * term;
        gl_FragColor = vec4(col, cAlpha * cloudOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  scene.add(cloudMesh);

  // CloudEngine billows painted into a transparent satellite-style storm atlas (locked to Earth rotation)
  const stormCanvas = document.createElement('canvas');
  stormCanvas.width = 2048;
  stormCanvas.height = 1024;
  const stormTexture = new THREE.CanvasTexture(stormCanvas);
  stormTexture.wrapS = THREE.RepeatWrapping;
  stormTexture.minFilter = THREE.LinearMipmapLinearFilter;
  const stormMat = new THREE.MeshPhongMaterial({
    map: stormTexture,
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
    emissive: new THREE.Color(0x9fc4ff),
    emissiveIntensity: 0.12,
  });
  const stormMesh = new THREE.Mesh(new THREE.SphereGeometry(2.041, 64, 32), stormMat);
  if (!campaign) scene.add(stormMesh);

  function paintStormAtlas() {
    if (campaign) return;
    const ctx = stormCanvas.getContext('2d');
    const W = stormCanvas.width, H = stormCanvas.height;
    ctx.clearRect(0, 0, W, H);
    const body = CloudEngine.getSprite('cumulus_body');
    const highlight = CloudEngine.getSprite('cumulus_highlight');
    const shadow = CloudEngine.getSprite('cumulus_shadow');
    const drawPuff = (sprite, x, y, size, alpha) => {
      ctx.globalAlpha = alpha;
      for (const offset of [-W, 0, W]) {
        if (x + offset > -size && x + offset < W + size) {
          ctx.drawImage(sprite, x + offset - size / 2, y - size / 2, size, size);
        }
      }
    };
    weather.basins.forEach((basin, index) => {
      const uv = EarthEngine.lonLatToUV(basin.lon, basin.lat);
      const cx = uv.u * W, cy = uv.v * H;
      const radius = 56 + basin.season * 12;
      const spin = basin.hemisphere === 'north' ? -1 : 1;
      const phase = index * 1.73 + 0.4;
      for (let arm = 0; arm < 3; arm++) {
        for (let step = 0; step < 63; step++) {
          const t = step / 62;
          const theta = phase + arm * Math.PI * 2 / 3 + spin * t * Math.PI * 2.0;
          const r = 9 + t * radius;
          const wobble = 2.7 * Math.sin(step * 1.37 + arm * 2.9 + index);
          const x = cx + (r + wobble) * Math.cos(theta);
          const y = cy + (r + wobble) * Math.sin(theta);
          const width = 14 + 10 * t + 3 * Math.sin(step * 0.71 + arm);
          const opacity = (0.50 + 0.28 * Math.sin(Math.PI * t)) * basin.season;
          drawPuff(shadow, x + 2, y + 3, width * 1.48, opacity * 0.52);
          drawPuff(body, x, y, width, opacity);
          if (step % 3 === 0) drawPuff(highlight, x - 2, y - 2, width * 0.75, opacity * 0.42);
        }
      }
      for (let i = 0; i < 34; i++) {
        const a = i * Math.PI * 2 / 34;
        drawPuff(body, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 16, 0.87 * basin.season);
        if (i % 2 === 0) drawPuff(highlight, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 11, 0.42 * basin.season);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 0.94 * basin.season;
      ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    stormTexture.needsUpdate = true;
  }

  // 3D Graticule (Equator, Tropics, Polar Circles, 30° meridians) attached to earthMesh
  graticuleGroup = new THREE.Group();
  (function buildGraticule() {
    const r = 2.008;
    const fineVerts = [];
    const majorVerts = [];
    const segs = 96;

    const pushLatRing = (latDeg, target) => {
      for (let i = 0; i < segs; i++) {
        const lon1 = -180 + (i / segs) * 360;
        const lon2 = -180 + ((i + 1) / segs) * 360;
        const p1 = EarthEngine.lonLatToVector(lon1, latDeg, r);
        const p2 = EarthEngine.lonLatToVector(lon2, latDeg, r);
        target.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      }
    };

    [-60, -30, 30, 60].forEach(lat => pushLatRing(lat, fineVerts));
    [0, 23.44, -23.44, 66.56, -66.56].forEach(lat => pushLatRing(lat, majorVerts));

    for (let lon = -180; lon < 180; lon += 30) {
      const target = lon === 0 ? majorVerts : fineVerts;
      for (let j = 0; j < 48; j++) {
        const lat1 = -85 + (j / 48) * 170;
        const lat2 = -85 + ((j + 1) / 48) * 170;
        const p1 = EarthEngine.lonLatToVector(lon, lat1, r);
        const p2 = EarthEngine.lonLatToVector(lon, lat2, r);
        target.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z);
      }
    }

    const fineGeo = new THREE.BufferGeometry();
    fineGeo.setAttribute('position', new THREE.Float32BufferAttribute(fineVerts, 3));
    graticuleGroup.add(new THREE.LineSegments(fineGeo, new THREE.LineBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.24
    })));

    const majorGeo = new THREE.BufferGeometry();
    majorGeo.setAttribute('position', new THREE.Float32BufferAttribute(majorVerts, 3));
    graticuleGroup.add(new THREE.LineSegments(majorGeo, new THREE.LineBasicMaterial({
      color: 0x7dd3fc, transparent: true, opacity: 0.55
    })));

    graticuleGroup.visible = false;
    earthMesh.add(graticuleGroup);
  })();

  // Subsolar point indicator
  subsolarMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.88 })
  );
  if (!campaign) scene.add(subsolarMesh);

  // Atmosphere — Rayleigh limb-glow + solar forward-scattering phase function
  const atmGeo = new THREE.SphereGeometry(campaign ? 2.037 : 2.155, 64, 32);
  atmUniforms = {
    atmColor:    { value: new THREE.Color(0x2870ff) },
    sunDir:      { value: new THREE.Vector3(5, 2, 4).normalize() },
    rimStrength: { value: 0.74 },
    uniformLit:  { value: 0.0 },
  };
  const atmMat = new THREE.ShaderMaterial({
    uniforms: atmUniforms,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying vec3 vWorldNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3  atmColor;
      uniform vec3  sunDir;
      uniform float rimStrength;
      uniform float uniformLit;
      varying vec3  vNormal;
      varying vec3  vViewDir;
      varying vec3  vWorldNormal;
      void main() {
        float rim = 1.0 - abs(dot(vNormal, vViewDir));
        rim = pow(clamp(rim, 0.0, 1.0), 3.0);
        float sDot = dot(vWorldNormal, sunDir);
        float sunFacing = mix(smoothstep(-0.35, 0.65, sDot), 1.0, uniformLit);
        float twArg = sDot / 0.25;
        float twilight  = exp(-(twArg * twArg)) * 0.35 * (1.0 - uniformLit);
        vec3  col = mix(atmColor * 0.35, atmColor, sunFacing) + vec3(1.0, 0.45, 0.15) * twilight;
        gl_FragColor = vec4(col * rimStrength, rim * (0.45 + 0.55 * sunFacing));
      }
    `,
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  atmMesh = new THREE.Mesh(atmGeo, atmMat);
  scene.add(atmMesh);

  // Polar Auroral Curtains — vertical ribbon cylinders around ~67° geomagnetic ovals
  auroraUniforms = {
    uTime:     { value: 0.0 },
    intensity: { value: 0.35 },
  };
  function makeAuroraCurtain(isNorth) {
    const rTop = isNorth ? 0.76 : 0.82;
    const rBot = isNorth ? 0.82 : 0.76;
    const geo = new THREE.CylinderGeometry(rTop, rBot, 0.22, 96, 1, true);
    const mat = new THREE.ShaderMaterial({
      uniforms: auroraUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        uniform float uTime;
        uniform float intensity;
        varying vec2 vUv;
        void main() {
          float angle = vUv.x * 6.2831853;
          float rays  = 0.5 + 0.5 * sin(angle * 18.0 + uTime * 1.4 + sin(angle * 5.0 - uTime * 0.7) * 2.5);
          rays *= 0.5 + 0.5 * sin(angle * 31.0 - uTime * 2.1);
          float vert  = smoothstep(0.0, 0.22, vUv.y) * pow(clamp(1.0 - vUv.y, 0.0, 1.0), 1.5);
          vec3  lowCol  = vec3(0.10, 1.00, 0.55);
          vec3  highCol = vec3(0.55, 0.25, 0.95);
          vec3  col     = mix(lowCol, highCol, clamp(vUv.y * 1.15, 0.0, 1.0));
          float alpha   = rays * vert * intensity;
          gl_FragColor  = vec4(col, clamp(alpha, 0.0, 0.85));
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(0, isNorth ? 1.92 : -1.92, 0);
    mesh.rotation.z = isNorth ? 0.06 : -0.06;
    scene.add(mesh);
    return mesh;
  }
  if (!campaign) { makeAuroraCurtain(true); makeAuroraCurtain(false); }

  // Ice melt-front — thin pulsing ring at each hemisphere's mean ice edge latitude
  const meltFrontGeo = new THREE.TorusGeometry(1, 0.007, 6, 80);
  const meltFrontNorth = new THREE.Mesh(meltFrontGeo, new THREE.MeshBasicMaterial({
    color: 0xcdeaff, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  meltFrontNorth.rotation.x = Math.PI / 2;
  if (!campaign) scene.add(meltFrontNorth);
  const meltFrontSouth = new THREE.Mesh(meltFrontGeo, meltFrontNorth.material.clone());
  meltFrontSouth.rotation.x = Math.PI / 2;
  if (!campaign) scene.add(meltFrontSouth);

  function updateMeltFront(iceLevel01, tempAnomaly) {
    const iceLatDeg = clamp(75 - iceLevel01 * 25 + tempAnomaly * 3.5, 5, 89);
    meltFrontVisibility = clamp((88 - iceLatDeg) / 6, 0, 1);
    const latRad = iceLatDeg * Math.PI / 180;
    const ringR = 2.008 * Math.cos(latRad);
    const y = 2.008 * Math.sin(latRad);
    meltFrontNorth.scale.set(ringR, ringR, 1);
    meltFrontNorth.position.y = y;
    meltFrontSouth.scale.set(ringR, ringR, 1);
    meltFrontSouth.position.y = -y;
    meltFrontNorth.visible = meltFrontVisibility > 0.02;
    meltFrontSouth.visible = meltFrontVisibility > 0.02;
  }

  // Sun glow — radial gradient sprite positioned along seasonal solar declination
  const sunSprite = (function () {
    const cnv = document.createElement('canvas');
    cnv.width = 64; cnv.height = 64;
    const ctx2d = cnv.getContext('2d');
    const grad = ctx2d.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0,   'rgba(255,245,190,1)');
    grad.addColorStop(0.2, 'rgba(255,210,90,0.7)');
    grad.addColorStop(0.6, 'rgba(255,150,25,0.2)');
    grad.addColorStop(1,   'rgba(255,100,0,0)');
    ctx2d.fillStyle = grad;
    ctx2d.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cnv);
    const mat = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(7, 7, 1);
    scene.add(sprite);
    return sprite;
  })();

  function updateSolarDeclination(monthNum) {
    // 23.44° axial tilt: ~+23.4° in June (month 6), ~-23.4° in December (month 12)
    const declRad = (23.44 * Math.PI / 180) * Math.sin((monthNum - 3) * Math.PI / 6);
    const sunVec = new THREE.Vector3(
      Math.cos(declRad) * 0.78,
      Math.sin(declRad),
      Math.cos(declRad) * 0.62
    ).normalize();
    sunLight.position.copy(sunVec).multiplyScalar(8);
    earthUniforms.sunDir.value.copy(sunVec);
    atmUniforms.sunDir.value.copy(sunVec);
    cloudUniforms.sunDir.value.copy(sunVec);
    sunSprite.position.copy(sunVec).multiplyScalar(88);
    subsolarMesh.position.copy(sunVec).multiplyScalar(2.035);
  }
  updateSolarDeclination(campaign ? 2 : 9);

  /* ══════════════════════════════════════════
     ORBIT CONTROLS & CAMERA PRESETS
  ══════════════════════════════════════════ */
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = 10;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = Math.PI - 0.28;
  controls.autoRotate = !campaign || !matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotateSpeed = campaign ? 0.25 : 0.55;
  controls.target.set(0, 0, 0);

  let camAnim = null;
  const CAM_PRESETS = {
    global:     { lat: 12,  dist: camDist },
    arctic:     { lat: 74,  dist: 4.3 },
    tropics:    { lat: 4,   dist: 4.6 },
    antarctica: { lat: -74, dist: 4.3 },
  };
  controls.addEventListener('start', () => { camAnim = null; });

  function animateCameraTo(presetKey) {
    const cfg = CAM_PRESETS[presetKey];
    if (!cfg) return;
    const curSph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const targetPhi = clamp((90 - cfg.lat) * Math.PI / 180, controls.minPolarAngle, controls.maxPolarAngle);
    camAnim = {
      startPhi: curSph.phi,
      startTheta: curSph.theta,
      startDist: curSph.radius,
      targetPhi,
      targetTheta: null,
      targetDist: cfg.dist,
      progress: 0,
      duration: 0.55,
    };
    document.querySelectorAll('[data-cam]').forEach(b => {
      b.classList.toggle('active', b.dataset.cam === presetKey);
    });
  }

  function flyToLatLon(lat, lon, dist = 4.2) {
    earthMesh.updateMatrixWorld();
    const localPos = EarthEngine.lonLatToVector(lon, lat, dist);
    const worldVec = new THREE.Vector3(localPos.x, localPos.y, localPos.z).applyMatrix4(earthMesh.matrixWorld);
    const targetSph = new THREE.Spherical().setFromVector3(worldVec);
    const curSph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const targetPhi = clamp(targetSph.phi, controls.minPolarAngle, controls.maxPolarAngle);
    let deltaTheta = targetSph.theta - curSph.theta;
    while (deltaTheta > Math.PI) deltaTheta -= Math.PI * 2;
    while (deltaTheta < -Math.PI) deltaTheta += Math.PI * 2;
    camAnim = {
      startPhi: curSph.phi,
      startTheta: curSph.theta,
      startDist: curSph.radius,
      targetPhi,
      targetTheta: curSph.theta + deltaTheta,
      targetDist: clamp(dist, controls.minDistance, controls.maxDistance),
      progress: 0,
      duration: 0.65,
    };
    document.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('active'));
  }

  canvas.addEventListener('keydown', e => {
    const rotateStep = 0.12, zoomStep = 0.4;
    const offset = camera.position.clone().sub(controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    let handled = true;
    switch (e.key) {
      case 'ArrowLeft':  spherical.theta -= rotateStep; break;
      case 'ArrowRight': spherical.theta += rotateStep; break;
      case 'ArrowUp':    spherical.phi = clamp(spherical.phi - rotateStep, controls.minPolarAngle, controls.maxPolarAngle); break;
      case 'ArrowDown':  spherical.phi = clamp(spherical.phi + rotateStep, controls.minPolarAngle, controls.maxPolarAngle); break;
      case '+': case '=': spherical.radius = clamp(spherical.radius - zoomStep, controls.minDistance, controls.maxDistance); break;
      case '-': case '_': spherical.radius = clamp(spherical.radius + zoomStep, controls.minDistance, controls.maxDistance); break;
      default: handled = false;
    }
    if (!handled) return;
    e.preventDefault();
    camAnim = null;
    spherical.makeSafe();
    offset.setFromSpherical(spherical);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  });

  /* ══════════════════════════════════════════
     SVG PARTICLE & PROBE SYSTEM
  ══════════════════════════════════════════ */
  const pRoot = document.getElementById('particle-root');
  const probeRoot = document.getElementById('probe-root');
  const svg = document.getElementById('particle-svg');
  let svgW = Math.max(1, globe.clientWidth || 800);
  let svgH = Math.max(1, globe.clientHeight || 600);
  let mode = 'weather';
  let showLabels = true;
  let persistentParticles = [];
  let transientParticles = [];
  let activeProbe = null; // { lat, lon, isLand, el }

  const geoPoints = {
    industry: [
      { lat: 35, lon: 115, label: 'East Asia' },
      { lat: 40, lon: -84, label: 'N. America' },
      { lat: 51, lon:   9, label: 'Europe' },
      { lat: 22, lon:  79, label: 'South Asia' },
      { lat: -23, lon: -46, label: 'S. America' },
      { lat: -26, lon:  28, label: 'S. Africa' },
    ],
    permafrost: [
      { lat: 67, lon:  88, label: 'Siberian Tundra' },
      { lat: 68, lon: -133, label: 'Mackenzie Delta' },
      { lat: 64, lon: 152, label: 'Kolyma Basin' },
    ],
    sinks: [
      { lat: -4, lon: -62, kind: 'forest', label: 'Amazon Sink' },
      { lat:  1, lon:  22, kind: 'forest', label: 'Congo Sink' },
      { lat: 58, lon:  98, kind: 'forest', label: 'Boreal Taiga' },
      { lat: -1, lon: 114, kind: 'forest', label: 'SE Asia' },
      { lat: 54, lon: -32, kind: 'ocean',  label: 'N. Atlantic' },
      { lat: -52, lon:  20, kind: 'ocean', label: 'Southern Ocean' },
    ],
    currents: [
      { lat: 34, lon: -66, dLat: 10, dLon: 22, name: 'Gulf Stream' },
      { lat: 30, lon: 142, dLat:  8, dLon: 24, name: 'Kuroshio' },
      { lat:  8, lon: -135, dLat: 0, dLon: -26, name: 'Trade Drift' },
      { lat: -12, lon:  75, dLat: -2, dLon: -24, name: 'S. Equatorial' },
      { lat: -54, lon: -45, dLat:  0, dLon: 28, name: 'Circumpolar' },
    ],
    heat: [
      { lat: 74, lon:  40, polar: true,  label: 'Barents-Kara' },
      { lat: 72, lon: -110, polar: true, label: 'Can. Arctic' },
      { lat: 24, lon:  46, polar: false, label: 'Arabia' },
      { lat: -4, lon: -58, polar: false, label: 'Amazonia' },
      { lat: 15, lon:  20, polar: false, label: 'Sahel' },
      { lat: -25, lon: 134, polar: false, label: 'Australia' },
    ],
    energyZones: [
      { lat: 76, lon: -42, kind: 'reflect', label: 'Ice Albedo (~78%)' },
      { lat: -78, lon: 35, kind: 'reflect', label: 'Antarctic Sheet' },
      { lat: 23, lon:  12, kind: 'reflect', label: 'Sahara (~35%)' },
      { lat:  0, lon: -135, kind: 'absorb', label: 'Solar Warm Pool' },
      { lat: 14, lon: -45, kind: 'absorb', label: 'Atlantic Basin' },
      { lat: -10, lon: 75, kind: 'absorb', label: 'Indian Ocean Sink' },
    ],
  };

  function geoToSVG(lat, lon) {
    const position = EarthEngine.lonLatToVector(lon, lat, 2);
    const vec = new THREE.Vector3(position.x, position.y, position.z);
    earthMesh.updateMatrixWorld();
    vec.applyMatrix4(earthMesh.matrixWorld);

    const camDir = camera.position.clone().normalize();
    const surfNorm = vec.clone().normalize();
    const facing = surfNorm.dot(camDir);
    if (vec.dot(camera.position) <= vec.lengthSq()) return null;

    vec.project(camera);
    return {
      x: (vec.x + 1) * svgW / 2,
      y: (-vec.y + 1) * svgH / 2,
      depth: facing
    };
  }

  function svgEl(tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  function appendLabel(parent, text, offsetX = 11, offsetY = 3) {
    if (!text) return null;
    const lg = svgEl('g', { class: 'p-label-group' });
    const w = Math.max(38, text.length * 5.7 + 10);
    lg.innerHTML = `
      <rect x="${offsetX}" y="${offsetY - 10}" width="${w.toFixed(0)}" height="14" rx="4" class="p-label-bg"/>
      <text x="${offsetX + 5}" y="${offsetY}" class="p-label-txt">${text}</text>
    `;
    parent.appendChild(lg);
    return lg;
  }

  function makeCO2Particle(x, y, size = 1, isMethane = false) {
    const g = svgEl('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})`, filter: 'url(#glow)' });
    const cMain = isMethane ? 'rgba(195,110,255,0.9)'  : 'rgba(255,130,40,0.9)';
    const cSub  = isMethane ? 'rgba(155,75,240,0.75)'  : 'rgba(255,100,20,0.75)';
    const cTop  = isMethane ? 'rgba(225,165,255,0.65)' : 'rgba(255,160,60,0.6)';
    g.innerHTML = `
      <circle r="${(3 * size).toFixed(1)}" fill="${cMain}"/>
      <circle cx="${(5.2*size).toFixed(1)}" cy="${(-2*size).toFixed(1)}" r="${(2*size).toFixed(1)}" fill="${cSub}"/>
      <circle cx="${(-5.2*size).toFixed(1)}" cy="${(-2*size).toFixed(1)}" r="${(2*size).toFixed(1)}" fill="${cSub}"/>
      <circle cx="0" cy="${(-5.8*size).toFixed(1)}" r="${(1.5*size).toFixed(1)}" fill="${cTop}"/>
    `;
    const dx = (Math.random() - 0.5) * 28;
    const dur = 2.4 + Math.random() * 1.6;
    g.style.cssText = `animation: floatUp ${dur.toFixed(2)}s ease-out forwards; --dx:${dx.toFixed(1)}px; --dy:${(-52 - Math.random() * 35).toFixed(1)}px;`;
    return { el: g, maxAge: dur };
  }

  function makeEnergyRay(x, y, kind = 'solar') {
    const g = svgEl('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})`, filter: 'url(#glow)' });
    const dur = 1.6 + Math.random() * 0.9;
    let color = '#fde047';
    let dy = -48;
    let dx = (Math.random() - 0.5) * 18;
    if (kind === 'reflect') {
      color = '#bae6fd';
      dy = -56;
    } else if (kind === 'ir-down') {
      color = '#fb923c';
      dy = 36;
      dx = (Math.random() - 0.5) * 12;
    } else if (kind === 'ir-up') {
      color = '#f87171';
      dy = -44;
    }
    const dirSign = dy >= 0 ? 1 : -1;
    g.innerHTML = `
      <line x1="0" y1="${-dirSign * 10}" x2="0" y2="${dirSign * 10}" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
      <polygon points="0,${dirSign * 13} -3.5,${dirSign * 6} 3.5,${dirSign * 6}" fill="${color}"/>
    `;
    g.style.cssText = `animation: floatUp ${dur.toFixed(2)}s ease-out forwards; --dx:${dx.toFixed(1)}px; --dy:${dy.toFixed(1)}px;`;
    return { el: g, maxAge: dur };
  }

  function reticleMarkup(r, color, withCircle = true) {
    const t = Math.max(2, r * 0.22);
    const circle = withCircle
      ? `<circle r="${r.toFixed(1)}" fill="none" stroke="${color}" stroke-width="1" stroke-dasharray="2,3" opacity="0.55"/>`
      : '';
    return `
      ${circle}
      <line x1="0" y1="${(-r-t).toFixed(1)}" x2="0" y2="${(-r+t).toFixed(1)}" stroke="${color}" stroke-width="1"/>
      <line x1="0" y1="${(r-t).toFixed(1)}" x2="0" y2="${(r+t).toFixed(1)}" stroke="${color}" stroke-width="1"/>
      <line x1="${(-r-t).toFixed(1)}" y1="0" x2="${(-r+t).toFixed(1)}" y2="0" stroke="${color}" stroke-width="1"/>
      <line x1="${(r-t).toFixed(1)}" y1="0" x2="${(r+t).toFixed(1)}" y2="0" stroke="${color}" stroke-width="1"/>
    `;
  }

  function makeHeatRing(x, y, scale, isPolar = false, label = '') {
    const g = svgEl('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
    const dur = 1.5 + Math.random() * 0.8;
    const delay = Math.random() * 1.5;
    const stroke1 = isPolar ? 'rgba(255,70,90,0.70)'  : 'rgba(255,105,30,0.62)';
    const stroke2 = isPolar ? 'rgba(255,50,110,0.38)' : 'rgba(255,80,20,0.32)';
    g.innerHTML = `
      <circle r="6" fill="none" stroke="${stroke1}" stroke-width="1.6"
              style="animation:heatRing ${dur.toFixed(2)}s ease-in-out ${delay.toFixed(2)}s infinite"/>
      <circle r="12" fill="none" stroke="${stroke2}" stroke-width="1"
              style="animation:heatRing ${(dur+0.4).toFixed(2)}s ease-in-out ${(delay+0.2).toFixed(2)}s infinite"/>
      ${reticleMarkup(9 * scale, isPolar ? 'rgba(255,120,150,0.48)' : 'rgba(255,140,70,0.42)', false)}
    `;
    const labelEl = appendLabel(g, label, 12, 3);
    return { el: g, labelEl };
  }

  function makeEnergyMarker(x, y, scale, kind = 'absorb', label = '') {
    const g = svgEl('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
    const isReflect = kind === 'reflect';
    const col = isReflect ? 'rgba(147, 197, 253, 0.85)' : 'rgba(251, 146, 60, 0.85)';
    g.innerHTML = `
      <circle r="${(5.5 * scale).toFixed(1)}" fill="none" stroke="${col}" stroke-width="1.4" stroke-dasharray="${isReflect ? '2,2' : 'none'}"/>
      <circle r="2.5" fill="${col}"/>
      ${reticleMarkup(9 * scale, col, false)}
    `;
    const labelEl = appendLabel(g, label, 12, 3);
    return { el: g, labelEl };
  }

  function makeCarbonSink(x, y, scale, kind = 'forest', health = 1, label = '') {
    const g = svgEl('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})`, filter: 'url(#glow)' });
    if (kind === 'ocean') {
      g.innerHTML = `
        <circle r="${(6.5*scale).toFixed(1)}" fill="rgba(40,150,235,0.28)" stroke="rgba(90,195,255,0.75)" stroke-width="1.3" stroke-dasharray="3,2"/>
        <circle r="${(2.6*scale).toFixed(1)}" fill="rgba(120,215,255,0.85)"/>
        ${reticleMarkup(8.5 * scale, 'rgba(90,195,255,0.38)', false)}
      `;
    } else {
      const s = scale * (0.55 + 0.45 * health);
      const green = Math.round(115 + 75 * health);
      const red   = Math.round(140 - 95 * health);
      g.innerHTML = `
        <g style="animation:leafSway 2.5s ease-in-out infinite; transform-origin:0 4px">
          <ellipse rx="${(7*s).toFixed(1)}" ry="${(5*s).toFixed(1)}" fill="rgba(${red},${green},55,0.78)" transform="rotate(-30)"/>
          <line x1="0" y1="0" x2="0" y2="${(6*s).toFixed(1)}" stroke="rgba(${red},${Math.max(80, green-30)},45,0.85)" stroke-width="1.1"/>
        </g>
        ${reticleMarkup(9 * scale, 'rgba(100,220,120,0.35)', false)}
      `;
    }
    const labelEl = appendLabel(g, label, 11, 3);
    return { el: g, labelEl };
  }

  function makeOceanCurrent(x, y, angleDeg = 0, vigor = 1, label = '') {
    const g = svgEl('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
    const arrow = svgEl('g', { transform: `rotate(${angleDeg.toFixed(1)})` });
    const w = 32;
    const dur = (2.6 - vigor * 1.1).toFixed(2);
    arrow.innerHTML = `
      <path d="M-${w/2},0 Q-${w/4},-6 0,0 T${w/2},0" fill="none"
            stroke="rgba(95,195,255,0.62)" stroke-width="1.6" stroke-dasharray="6,6"
            style="animation:streamFlow ${dur}s linear infinite"/>
      <polygon points="${w/2},0 ${w/2-5},-3 ${w/2-5},3" fill="rgba(120,210,255,0.72)"/>
    `;
    g.appendChild(arrow);
    const labelEl = appendLabel(g, label, 12, -8);
    return { el: g, arrowEl: arrow, labelEl };
  }

  function makeBasinMarker(x, y, label = '') {
    const g = svgEl('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
    g.innerHTML = `<circle r="3" fill="rgba(125,211,252,0.75)" stroke="rgba(255,255,255,0.6)" stroke-width="0.9"/>`;
    const labelEl = appendLabel(g, label, 8, 3);
    return { el: g, labelEl };
  }

  function clearParticles() {
    while (pRoot.firstChild) pRoot.removeChild(pRoot.firstChild);
    persistentParticles = [];
    transientParticles = [];
  }

  function spawnPersistent() {
    if (campaign) return;
    clearParticles();

    if (mode === 'weather') {
      const vigor = clamp(state.ocean / 100, 0.2, 1);
      geoPoints.currents.forEach(pt => {
        const pos = geoToSVG(pt.lat, pt.lon);
        const { el, arrowEl, labelEl } = makeOceanCurrent(pos ? pos.x : 0, pos ? pos.y : 0, 0, vigor, pt.name);
        if (!pos) el.style.opacity = '0';
        pRoot.appendChild(el);
        persistentParticles.push({ el, arrowEl, labelEl, lat: pt.lat, lon: pt.lon, dLat: pt.dLat, dLon: pt.dLon, type: 'current' });
      });
      weather.basins.forEach(basin => {
        const pos = geoToSVG(basin.lat, basin.lon);
        const { el, labelEl } = makeBasinMarker(pos ? pos.x : 0, pos ? pos.y : 0, basin.name);
        if (!pos) el.style.opacity = '0';
        pRoot.appendChild(el);
        persistentParticles.push({ el, labelEl, lat: basin.lat, lon: basin.lon, type: 'basin' });
      });

    } else if (mode === 'carbon') {
      const forestHealth = clamp(1 - state.deforest / 100, 0.1, 1);
      geoPoints.sinks.forEach(pt => {
        const pos = geoToSVG(pt.lat, pt.lon);
        const { el, labelEl } = makeCarbonSink(pos ? pos.x : 0, pos ? pos.y : 0, pos ? (0.7 + pos.depth * 0.45) : 0.85, pt.kind, forestHealth, pt.label);
        if (!pos) el.style.opacity = '0';
        pRoot.appendChild(el);
        persistentParticles.push({ el, labelEl, lat: pt.lat, lon: pt.lon, type: 'sink' });
      });

    } else if (mode === 'temperature') {
      geoPoints.heat.forEach(pt => {
        const pos = geoToSVG(pt.lat, pt.lon);
        const { el, labelEl } = makeHeatRing(pos ? pos.x : 0, pos ? pos.y : 0, pos ? (0.7 + pos.depth * 0.55) : 0.85, pt.polar, pt.label);
        if (!pos) el.style.opacity = '0';
        pRoot.appendChild(el);
        persistentParticles.push({ el, labelEl, lat: pt.lat, lon: pt.lon, type: 'heat' });
      });
      geoPoints.industry.forEach(pt => {
        const pos = geoToSVG(pt.lat, pt.lon);
        const { el, labelEl } = makeHeatRing(pos ? pos.x : 0, pos ? pos.y : 0, 0.52, false, '');
        if (!pos) el.style.opacity = '0';
        pRoot.appendChild(el);
        persistentParticles.push({ el, labelEl, lat: pt.lat, lon: pt.lon, type: 'heat' });
      });

    } else if (mode === 'energy') {
      geoPoints.energyZones.forEach(pt => {
        const pos = geoToSVG(pt.lat, pt.lon);
        const { el, labelEl } = makeEnergyMarker(pos ? pos.x : 0, pos ? pos.y : 0, pos ? (0.7 + pos.depth * 0.45) : 0.85, pt.kind, pt.label);
        if (!pos) el.style.opacity = '0';
        pRoot.appendChild(el);
        persistentParticles.push({ el, labelEl, lat: pt.lat, lon: pt.lon, type: 'energy' });
      });
    }
  }

  function updatePersistentPositions() {
    persistentParticles.forEach(p => {
      const pos = geoToSVG(p.lat, p.lon);
      if (pos) {
        p.el.setAttribute('transform', `translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)})`);
        if (p.type === 'current' && p.arrowEl && (p.dLat || p.dLon)) {
          const p2 = geoToSVG(p.lat + p.dLat * 0.35, p.lon + p.dLon * 0.35);
          const deg = p2 ? Math.atan2(p2.y - pos.y, p2.x - pos.x) * 180 / Math.PI : 0;
          p.arrowEl.setAttribute('transform', `rotate(${deg.toFixed(1)})`);
        }
        p.el.style.opacity = (pos.depth * 0.9 + 0.1).toFixed(2);
        if (p.labelEl) {
          p.labelEl.style.display = showLabels && pos.depth > 0.35 ? '' : 'none';
        }
      } else {
        p.el.style.opacity = '0';
      }
    });

    if (activeProbe && activeProbe.el) {
      const pos = geoToSVG(activeProbe.lat, activeProbe.lon);
      if (pos) {
        activeProbe.el.setAttribute('transform', `translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)})`);
        activeProbe.el.style.opacity = '1';
      } else {
        activeProbe.el.style.opacity = '0';
      }
    }
  }

  let spawnTimer = 0;
  function spawnTransient(climateObj, dt) {
    for (let i = transientParticles.length - 1; i >= 0; i--) {
      const tp = transientParticles[i];
      tp.age += dt;
      if (tp.age >= tp.maxAge) {
        if (tp.el.parentNode === pRoot) pRoot.removeChild(tp.el);
        transientParticles.splice(i, 1);
      }
    }

    spawnTimer += dt;
    if (spawnTimer < 0.20) return;
    spawnTimer = 0;

    if (mode === 'carbon') {
      const co2Rate = clamp((state.co2 - 280) / 300, 0, 1);
      if (Math.random() < co2Rate * 0.85 + 0.12) {
        const src = geoPoints.industry[Math.floor(Math.random() * geoPoints.industry.length)];
        const pos = geoToSVG(src.lat + (Math.random() - 0.5) * 5, src.lon + (Math.random() - 0.5) * 5);
        if (pos) {
          const { el, maxAge } = makeCO2Particle(pos.x, pos.y, 0.6 + pos.depth * 0.5, false);
          pRoot.appendChild(el);
          transientParticles.push({ el, age: 0, maxAge });
        }
      }
      const ch4Rate = clamp((state.ch4 - 722) / 2500, 0, 1);
      if ((state.ch4 > 1400 || climateObj.tempAnomaly > 1.8) && Math.random() < ch4Rate * 0.65) {
        const pool = climateObj.tempAnomaly > 1.8 ? geoPoints.permafrost : geoPoints.industry;
        const src = pool[Math.floor(Math.random() * pool.length)];
        const pos = geoToSVG(src.lat + (Math.random() - 0.5) * 4, src.lon + (Math.random() - 0.5) * 4);
        if (pos) {
          const { el, maxAge } = makeCO2Particle(pos.x, pos.y, 0.55 + pos.depth * 0.45, true);
          pRoot.appendChild(el);
          transientParticles.push({ el, age: 0, maxAge });
        }
      }
    } else if (mode === 'energy') {
      const eb = computeEnergyBudget(state, climateObj);
      const src = geoPoints.energyZones[Math.floor(Math.random() * geoPoints.energyZones.length)];
      const pos = geoToSVG(src.lat + (Math.random() - 0.5) * 6, src.lon + (Math.random() - 0.5) * 6);
      if (pos) {
        let kind = src.kind === 'reflect' ? 'reflect' : 'ir-up';
        if (src.kind === 'absorb' && Math.random() < clamp(eb.greenhouseTrapped / 220, 0.35, 0.78)) {
          kind = 'ir-down';
        }
        const { el, maxAge } = makeEnergyRay(pos.x, pos.y, kind);
        pRoot.appendChild(el);
        transientParticles.push({ el, age: 0, maxAge });
      }
    }
  }

  /* ══════════════════════════════════════════
     RESIZE
  ══════════════════════════════════════════ */
  function onResize() {
    if (globe.hidden) return;
    syncSize();
    if (campaign) {
      // Preserve the horizontal framing when a tall tablet is rotated.
      camera.fov = THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(21*Math.PI/180)/Math.min(1,camera.aspect)));
      camera.updateProjectionMatrix();
    }
    svgW = Math.max(1, globe.clientWidth);
    svgH = Math.max(1, globe.clientHeight);
    svg.setAttribute('viewBox', `0 0 ${svgW} ${svgH}`);
    updatePersistentPositions();
  }
  if (window.ResizeObserver) {
    new ResizeObserver(onResize).observe(globe);
  }
  window.addEventListener('resize', onResize);

  /* ══════════════════════════════════════════
     UI STATE & BINDINGS
  ══════════════════════════════════════════ */
  const state = { ...PRESETS.today };
  delete state.label;
  let climate = computeClimate(state);
  let month = campaign ? 2 : 9;
  let weather = ClimateWeather.conditions(month, climate.tempAnomaly);
  paintStormAtlas();
  let feedbackDriftEnabled = false;
  let activePreset = 'today';
  let userInteracted = false;
  let probedArctic = false;
  let probedTropics = false;
  let lastArcticProbe = null;
  let lastTropicsProbe = null;
  let pinnedBaseline = null;
  let completedMissions = new Set();

  const labels = {
    co2: document.getElementById('v-co2'),
    solar: document.getElementById('v-solar'),
    ice: document.getElementById('v-ice'),
    deforest: document.getElementById('v-deforest'),
    ch4: document.getElementById('v-ch4'),
    ocean: document.getElementById('v-ocean'),
    aerosols: document.getElementById('v-aerosols'),
  };
  const outs = {
    temp: document.getElementById('out-temp'),
    sea:  document.getElementById('out-sea'),
    ph:   document.getElementById('out-ph'),
    storm: document.getElementById('out-storm'),
    forcing: document.getElementById('out-forcing'),
    icecover: document.getElementById('out-icecover'),
  };
  const alertBar = document.getElementById('alert-bar');
  const statusLinesEl = document.getElementById('status-lines');
  const modeBadge = document.getElementById('mode-badge');
  const heatmapLegend = document.getElementById('heatmap-legend');
  const energyLegend = document.getElementById('energy-legend');
  const feedbackToggleBtn = document.getElementById('feedback-toggle');
  const feedbackStateLbl = document.getElementById('feedback-state');
  const feedbackRatesEl = document.getElementById('feedback-rates');
  const probeCard = document.getElementById('probe-card');
  const probeCompareEl = document.getElementById('probe-compare');
  const missionListEl = document.getElementById('mission-list');
  const missionBadgeEl = document.getElementById('mission-badge');
  const tippingGridEl = document.getElementById('tipping-grid');
  const tippingNoteEl = document.getElementById('tipping-note');
  const pinBaselineBtn = document.getElementById('btn-pin-baseline');

  function fmt(n, dec = 1) { return n.toFixed(dec); }
  function fmtSign(n, dec = 1) { return (n >= 0 ? '+' : '') + n.toFixed(dec); }

  function setAlert(cls, label, detail) {
    alertBar.className = 'alert-bar ' + cls;
    alertBar.innerHTML = `<span class="alert-dot"></span><span class="alert-label">${label}</span><span class="alert-detail">${detail}</span>`;
  }

  function statusLine(tag, cls, text) {
    return `<div class="status-line"><span class="status-tag ${cls}">${tag}</span><span class="status-text">${text}</span></div>`;
  }

  function updateStatusPanel(c) {
    const lines = [];

    if (c.iceLeft > 70) lines.push(statusLine('Ice', 'blue', 'Polar ice sheets and seasonal sea-ice pack stable or expanding.'));
    else if (c.iceLeft > 40) lines.push(statusLine('Ice', 'warm', 'Arctic sea ice retreating; polar amplification accelerating.'));
    else if (c.iceLeft > 15) lines.push(statusLine('Ice', 'hot', 'Major cryosphere loss — summer Arctic sea ice near collapse.'));
    else lines.push(statusLine('Ice', 'critical', 'Greenland and West Antarctic ice sheets in critical decline.'));

    if (state.aerosols > 15) {
      lines.push(statusLine('Haze', 'blue', `Stratospheric aerosols reflect sunlight (${c.aerosolForce.toFixed(1)} W/m² temporary cooling mask).`));
    }

    lines.push(statusLine('Weather', 'blue', `${weather.basins.length} seasonally favored basin examples; cloud symbols are not active storms.`));
    lines.push(statusLine('Moisture', weather.moistureFactor < 1.15 ? 'neutral' : 'warm', `Warmer air can hold about ${Math.round((weather.moistureFactor - 1) * 100)}% more water vapor in this approximation; actual rainfall also depends on circulation.`));

    if (c.oceanPH > 8.08) lines.push(statusLine('Ocean', 'neutral', 'Carbonate chemistry near pre-industrial equilibrium; reefs healthy.'));
    else if (c.oceanPH > 7.95) lines.push(statusLine('Ocean', 'warm', 'Aragonite saturation dropping — coral calcification slowing.'));
    else lines.push(statusLine('Ocean', 'acid', 'Severe ocean acidification — reef and pteropod shell dissolution risk.'));

    const bioStress = state.deforest + clamp(c.tempAnomaly / 6, 0, 1) * 35;
    if (bioStress < 30) lines.push(statusLine('Biome', 'neutral', 'Terrestrial forest carbon sinks intact (~2.6 Gt C/yr uptake).'));
    else if (bioStress < 60) lines.push(statusLine('Biome', 'warm', 'Deforestation and heat stress weakening tropical carbon sinks.'));
    else lines.push(statusLine('Biome', 'hot', 'Severe forest dieback and permafrost thaw — land sinks flipping to source.'));

    if (c.seaLevel < 0) lines.push(statusLine('Coast', 'blue', `Glacial ice sheets locking ocean water (${fmtSign(c.seaLevel, 1)} m sea level drop).`));
    else if (c.seaLevel < 0.35) lines.push(statusLine('Coast', 'blue', 'Thermosteric and meltwater sea level rise within adaptive range.'));
    else if (c.seaLevel < 1.0) lines.push(statusLine('Coast', 'warm', 'Chronic king-tide flooding and coastal erosion accelerating.'));
    else lines.push(statusLine('Coast', 'critical', 'Multi-meter sea level commitment — low-lying coastlines inundated.'));

    statusLinesEl.innerHTML = lines.join('');
  }

  function updateEnergyBudgetUI() {
    const eb = computeEnergyBudget(state, climate);
    const incEl = document.getElementById('eb-incoming');
    if (!incEl) return;

    incEl.textContent = `${eb.incomingSolar.toFixed(1)} W/m²`;
    document.getElementById('eb-albedo').textContent = `${Math.round(eb.albedo * 100)}%`;
    document.getElementById('eb-reflected').textContent = `${eb.reflectedSolar.toFixed(1)} W/m²`;
    document.getElementById('eb-absorbed').textContent = `${eb.absorbedSolar.toFixed(1)} W/m²`;
    document.getElementById('eb-surface-ir').textContent = `${eb.surfaceIR.toFixed(1)} W/m²`;
    document.getElementById('eb-backrad').textContent = `${eb.backRadiation.toFixed(1)} W/m²`;
    document.getElementById('eb-outgoing').textContent = `${eb.outgoingIR.toFixed(1)} W/m²`;

    const gapEl = document.getElementById('eb-temp-gap');
    if (gapEl) {
      gapEl.textContent = `Effective radiating temp: ${fmtSign(eb.effectiveTempC, 1)}°C · Surface: ${fmtSign(eb.surfaceTempC, 1)}°C · Greenhouse lift: +${eb.greenhouseWarmingC.toFixed(1)}°C`;
    }

    const imbEl = document.getElementById('eb-imbalance');
    imbEl.textContent = `Net Imbalance: ${fmtSign(eb.netImbalance, 1)} W/m²`;
    imbEl.className = 'eb-imbalance ' + (eb.netImbalance > 0.25 ? 'warming' : eb.netImbalance < -0.25 ? 'cooling' : '');

    const fillEl = document.getElementById('eb-meter-fill');
    const pct = clamp(Math.abs(eb.netImbalance) / 8.0, 0, 1) * 50;
    if (eb.netImbalance >= 0) {
      fillEl.style.left = '50%';
      fillEl.style.width = `${pct.toFixed(1)}%`;
      fillEl.style.backgroundColor = eb.netImbalance > 3.5 ? '#ef4444' : '#fb923c';
    } else {
      fillEl.style.left = `${(50 - pct).toFixed(1)}%`;
      fillEl.style.width = `${pct.toFixed(1)}%`;
      fillEl.style.backgroundColor = '#38bdf8';
    }

    const sumEl = document.getElementById('eb-summary');
    if (Math.abs(eb.netImbalance) < 0.25) {
      sumEl.textContent = 'Planetary radiative equilibrium: absorbed solar energy closely balances outgoing thermal infrared radiation.';
    } else if (eb.netImbalance > 0) {
      sumEl.textContent = `Earth absorbs ${eb.netImbalance.toFixed(1)} W/m² more energy than it radiates to space, driving warming until outgoing IR catches up.`;
    } else {
      sumEl.textContent = `Earth radiates ${Math.abs(eb.netImbalance).toFixed(1)} W/m² more energy than it absorbs, cooling the surface and expanding ice cover.`;
    }

    const barsEl = document.getElementById('eb-forcing-bars');
    if (barsEl) {
      const items = [
        { label: 'CO₂', val: climate.co2Force },
        { label: 'Methane CH₄', val: climate.ch4Force },
        { label: 'Solar TSI', val: climate.solarForce },
        { label: 'Ice Albedo', val: climate.albedoForce },
        { label: 'Deforestation', val: climate.defoForce },
        { label: 'Aerosols', val: climate.aerosolForce },
      ];
      barsEl.innerHTML = items.map(it => {
        const w = clamp(Math.abs(it.val) / 6.0, 0, 1) * 50;
        const left = it.val >= 0 ? 50 : 50 - w;
        const color = it.val >= 0 ? '#fb923c' : '#38bdf8';
        return `
          <div class="eb-f-row">
            <span class="eb-f-lbl">${it.label}</span>
            <div class="eb-f-track">
              <div class="eb-f-zero"></div>
              <div class="eb-f-fill" style="left:${left.toFixed(1)}%;width:${w.toFixed(1)}%;background:${color};"></div>
            </div>
            <span class="eb-f-val">${fmtSign(it.val, 2)}</span>
          </div>
        `;
      }).join('');
    }
  }

  function updateProbeCard() {
    if (!activeProbe || !probeCard) return;
    const p = campaign ? station.probe(activeProbe.lat,activeProbe.lon) : computeLocalProbe({
      lat: activeProbe.lat,
      lon: activeProbe.lon,
      isLand: activeProbe.isLand,
      state,
      climate,
    });
    if (p.lat >= 60) lastArcticProbe = p;
    if (Math.abs(p.lat) <= 25) lastTropicsProbe = p;

    const latStr = `${Math.abs(p.lat).toFixed(1)}°${p.lat >= 0 ? 'N' : 'S'}`;
    const lonStr = `${Math.abs(p.lon).toFixed(1)}°${p.lon >= 0 ? 'E' : 'W'}`;
    document.getElementById('probe-coords').textContent = `${latStr}, ${lonStr}`;
    const regionEl = document.getElementById('probe-region');
    if (regionEl) regionEl.textContent = p.regionName;
    document.getElementById('probe-surface').textContent = p.surfaceType;
    document.getElementById('probe-temp').textContent = `${fmtSign(p.localAnomaly, 1)}°C`;
    document.getElementById('probe-amp').textContent = `${p.multiplier.toFixed(2)}×`;
    document.getElementById('probe-albedo').textContent = `${Math.round(p.localAlbedo * 100)}%`;

    const phWrap = document.getElementById('probe-ph-wrap');
    const phVal = document.getElementById('probe-ph');
    if (phWrap && phVal) {
      if (p.localPH != null) {
        phWrap.hidden = false;
        phVal.textContent = p.localPH.toFixed(2);
      } else {
        phWrap.hidden = true;
      }
    }

    document.getElementById('probe-note').textContent = campaign ? station.reading(p.lat,p.lon) : p.note;

    if (probeCompareEl) {
      if (lastArcticProbe && lastTropicsProbe) {
        const aNow = computeLocalProbe({ lat: lastArcticProbe.lat, lon: lastArcticProbe.lon, isLand: lastArcticProbe.isLand, state, climate });
        const tNow = computeLocalProbe({ lat: lastTropicsProbe.lat, lon: lastTropicsProbe.lon, isLand: lastTropicsProbe.isLand, state, climate });
        const ratio = aNow.multiplier / Math.max(0.1, tNow.multiplier);
        probeCompareEl.hidden = false;
        probeCompareEl.textContent = `Arctic vs. Tropics: ${fmtSign(aNow.localAnomaly, 1)}°C vs ${fmtSign(tNow.localAnomaly, 1)}°C (${ratio.toFixed(1)}× ratio)`;
      } else {
        probeCompareEl.hidden = true;
      }
    }

    probeCard.hidden = false;
  }

  function updateTippingPointsUI() {
    if (!tippingGridEl) return;
    const points = evaluateTippingPoints(state, climate);
    const statusText = { safe: 'Stable', stressed: 'Stressed', crossed: 'Threshold Crossed' };
    tippingGridEl.innerHTML = points.map(tp => `
      <button type="button" class="tipping-pill ${tp.status}" data-tip-id="${tp.id}" title="${tp.name}: ${tp.thresholdLabel}">
        <span class="tipping-pill-name">${tp.shortName}</span>
        <span class="tipping-pill-state">${statusText[tp.status]}</span>
      </button>
    `).join('');
  }

  if (tippingGridEl) {
    tippingGridEl.addEventListener('click', e => {
      const btn = e.target.closest('[data-tip-id]');
      if (!btn) return;
      const points = evaluateTippingPoints(state, climate);
      const tp = points.find(item => item.id === btn.dataset.tipId);
      if (!tp) return;
      if (tippingNoteEl) {
        tippingNoteEl.textContent = `${tp.name} (${tp.thresholdLabel}): ${tp.detail}`;
      }
      flyToLatLon(tp.lat, tp.lon, 4.1);
    });
  }

  function renderMissions() {
    if (!missionListEl || !missionBadgeEl) return;
    missionBadgeEl.textContent = `${completedMissions.size}/${MISSIONS.length}`;
    const progressMap = getMissionProgress({
      state,
      climate,
      mode,
      feedbackDriftEnabled,
      probedArctic,
      probedTropics,
      userInteracted,
    });
    missionListEl.innerHTML = MISSIONS.map(m => {
      const done = completedMissions.has(m.id);
      const prog = progressMap[m.id];
      const checksHtml = prog?.checks?.length
        ? `<div class="mission-checks">${prog.checks.map(ch => `<span class="mission-check${ch.met ? ' met' : ''}">${ch.met ? '✓ ' : ''}${ch.label}</span>`).join('')}</div>`
        : '';
      const actionHtml = !done && prog?.action
        ? `<button type="button" class="mission-action-btn" data-mission-action="${prog.action.type}" data-mission-val="${prog.action.value}">${prog.action.label}</button>`
        : '';
      return `
        <article class="mission-card${done ? ' done' : ''}" data-mission="${m.id}">
          <div class="mission-head">
            <h4 class="mission-title">${m.title}</h4>
            <span class="mission-status">${done ? '✓ Complete' : (prog?.summary || 'In Progress')}</span>
          </div>
          <p class="mission-goal">${m.goal}</p>
          ${checksHtml}
          <p class="mission-hint"><strong>Tip:</strong> ${m.hint}</p>
          ${actionHtml}
        </article>
      `;
    }).join('');
  }

  if (missionListEl) {
    missionListEl.addEventListener('click', e => {
      const act = e.target.closest('[data-mission-action]');
      if (!act) return;
      const type = act.dataset.missionAction;
      const val = act.dataset.missionVal;
      if (type === 'preset') applyPreset(val, true);
      else if (type === 'mode') {
        const modeBtn = document.querySelector(`#mode-tabs [data-mode="${val}"]`);
        if (modeBtn) modeBtn.click();
      }
    });
  }

  function refreshMissions() {
    const next = evaluateMissions({
      state,
      climate,
      mode,
      feedbackDriftEnabled,
      probedArctic,
      probedTropics,
      userInteracted,
      completedIds: completedMissions,
    });
    completedMissions = next;
    renderMissions();
  }

  function updateFeedbackRatesUI() {
    if (!feedbackRatesEl) return;
    if (!feedbackDriftEnabled) {
      feedbackRatesEl.hidden = true;
      return;
    }
    feedbackRatesEl.hidden = false;
    const parts = [];
    if (state.deforest > 35 && state.co2 < 700) {
      const rate = ((state.deforest - 35) / 65) * 4.5;
      parts.push(`CO₂ +${rate.toFixed(1)} ppm/s`);
    }
    if (climate.tempAnomaly > 1.6 && state.ch4 < 4000) {
      const rate = (climate.tempAnomaly - 1.6) * 18.0;
      parts.push(`CH₄ +${rate.toFixed(0)} ppb/s`);
    }
    if (climate.tempAnomaly > 1.3 && state.ice > 5) {
      const rate = (climate.tempAnomaly - 1.3) * 0.55;
      parts.push(`Ice −${rate.toFixed(2)}%/s`);
    }
    feedbackRatesEl.textContent = parts.length
      ? `Active drift: ${parts.join(' · ')}`
      : 'Holding steady — raise Deforestation >35% or ΔT >1.3°C to trigger drift.';
  }

  function updateDeltaChip(id, diff, dec, unit, eps = 0.005) {
    const el = document.getElementById(id);
    if (!el) return;
    if (!pinnedBaseline) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    if (Math.abs(diff) < eps) {
      el.textContent = `vs pin: 0`;
      el.className = 'readout-delta';
      return;
    }
    el.textContent = `vs pin: ${diff >= 0 ? '+' : ''}${diff.toFixed(dec)}${unit}`;
    el.className = 'readout-delta ' + (diff > 0 ? 'up' : 'down');
  }

  function updateTelemetryOverlay(c) {
    const tEl = document.getElementById('gt-temp');
    const cEl = document.getElementById('gt-co2');
    const fEl = document.getElementById('gt-forcing');
    const sEl = document.getElementById('gt-sea');
    if (tEl) tEl.textContent = fmtSign(c.tempAnomaly) + '°C';
    if (cEl) cEl.textContent = Math.round(state.co2) + ' ppm';
    if (fEl) fEl.textContent = fmtSign(c.totalForcing, 1) + ' W/m²';
    if (sEl) sEl.textContent = fmtSign(c.seaLevel, 2) + ' m';
  }

  function updateReadouts() {
    const c = climate;
    if (campaign) {
      updateTelemetryOverlay(c);
      updateProbeCard();
      return;
    }
    const t = c.tempAnomaly;

    outs.temp.textContent = fmtSign(t) + '°C';
    outs.sea.textContent  = fmtSign(c.seaLevel, 2) + ' m';
    outs.ph.textContent   = fmt(c.oceanPH, 2);
    outs.storm.textContent = fmt(weather.moistureFactor, 2) + '×';
    outs.forcing.textContent = fmtSign(c.totalForcing, 1) + ' W/m²';
    outs.icecover.textContent = fmt(c.iceLeft, 0) + '%';

    if (pinnedBaseline) {
      updateDeltaChip('delta-temp', t - pinnedBaseline.climate.tempAnomaly, 1, '°C', 0.05);
      updateDeltaChip('delta-sea', c.seaLevel - pinnedBaseline.climate.seaLevel, 2, ' m', 0.005);
      updateDeltaChip('delta-ph', c.oceanPH - pinnedBaseline.climate.oceanPH, 2, '', 0.005);
      updateDeltaChip('delta-storm', weather.moistureFactor - pinnedBaseline.moistureFactor, 2, '×', 0.005);
      updateDeltaChip('delta-forcing', c.totalForcing - pinnedBaseline.climate.totalForcing, 1, ' W/m²', 0.05);
      updateDeltaChip('delta-icecover', c.iceLeft - pinnedBaseline.climate.iceLeft, 0, '%', 0.5);
    } else {
      ['delta-temp', 'delta-sea', 'delta-ph', 'delta-storm', 'delta-forcing', 'delta-icecover'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.hidden = true;
      });
    }

    const eqEl = document.getElementById('out-eq-temp');
    if (eqEl) {
      eqEl.textContent = `Committed Equilibrium: ${fmtSign(c.equilibriumTemp, 1)}°C (ocean lag ${fmtSign(c.oceanLagC, 1)}°C)`;
    }

    const tempClass = t < 0 ? 'blue' : t < 1.5 ? 'neutral' : t < 2.5 ? 'warm' : t < 4 ? 'hot' : 'critical';
    outs.temp.className = 'readout-val ' + tempClass;
    outs.ph.className   = 'readout-val ' + (c.oceanPH > 8.05 ? 'neutral' : c.oceanPH > 7.93 ? 'warm' : 'acid');
    outs.storm.className = 'readout-val ' + (weather.moistureFactor < 1.15 ? 'neutral' : weather.moistureFactor < 1.3 ? 'warm' : 'hot');
    outs.icecover.className = 'readout-val ' + (c.iceLeft > 50 ? 'blue' : c.iceLeft > 25 ? 'warm' : 'hot');
    outs.forcing.className  = 'readout-val ' + (c.totalForcing < 0 ? 'blue' : c.totalForcing < 2.2 ? 'neutral' : c.totalForcing < 4.2 ? 'warm' : 'hot');

    if (t < -1.0) {
      setAlert('safe', 'Threat Level: Glacial', 'Ice-albedo cooling locks water in continental ice sheets.');
    } else if (t < 1.5) {
      setAlert('safe', 'Threat Level: Nominal', 'Within the 1.5°C Paris guardband — rapid decarbonization can stabilize warming.');
    } else if (t < 2.5) {
      setAlert('warning', 'Threat Level: Elevated', 'Exceeding 1.5°C — coral reef die-off, glacier retreat, and extreme heat waves.');
    } else if (t < 4) {
      setAlert('danger', 'Threat Level: Severe', 'Severe radiative imbalance — multi-system tipping points and ice-sheet instability.');
    } else {
      setAlert('critical', 'Threat Level: Critical', 'Hothouse Earth trajectory — cascading biosphere and cryosphere collapse.');
    }

    updateTelemetryOverlay(c);
    updateStatusPanel(c);
    updateEnergyBudgetUI();
    updateProbeCard();
    updateTippingPointsUI();
    updateFeedbackRatesUI();
    refreshMissions();

    window.dispatchEvent(new CustomEvent('climate:update', {
      detail: { state: { ...state }, climate: { ...climate }, preset: activePreset }
    }));
  }

  function syncVisualUniforms() {
    const aer = (state.aerosols || 0) / 100;
    earthUniforms.iceLevel.value     = state.ice / 100;
    earthUniforms.tempAnomaly.value  = climate.tempAnomaly;
    earthUniforms.deforest.value     = state.deforest / 100;
    earthUniforms.oceanHeat.value    = state.ocean / 100;
    earthUniforms.aerosolLevel.value = aer;
    cloudUniforms.aerosolLevel.value = aer;

    const t = campaign ? 0 : clamp(climate.tempAnomaly / 6, 0, 1);
    const r = lerp(lerp(0.16, 0.65, t), 0.72, aer * 0.45);
    const g = lerp(lerp(0.44, 0.24, t), 0.80, aer * 0.45);
    const b = lerp(lerp(1.00, 0.12, t), 0.94, aer * 0.45);
    atmUniforms.atmColor.value.setRGB(r, g, b);
    atmUniforms.rimStrength.value = lerp(0.72, 1.12, t) + aer * 0.16;

    updateMeltFront(state.ice / 100, climate.tempAnomaly);
    cloudUniforms.cloudOpacity.value = cloudOpacityFor(state.ocean);
  }

  function cloudOpacityFor(ocean) {
    const moisture = clamp((weather.moistureFactor - 1) / 0.5, 0, 1);
    return clamp((campaign ? 0.53 : 0.38) + moisture * 0.13 + (ocean / 100) * 0.07, 0.3, 0.62);
  }

  function onParamChange(rebuildParticles = true) {
    climate = computeClimate(state);
    weather = ClimateWeather.conditions(month, climate.tempAnomaly);
    document.getElementById('weather-explainer').textContent = `${weather.basins.map(b => b.name).join(', ') || 'No featured tropical basin'}: seasonally favored examples. Warm water alone cannot produce a cyclone; wind shear and a disturbance matter. These are not active storms.`;
    updateReadouts();
    syncVisualUniforms();
    if (rebuildParticles) spawnPersistent();
  }

  function setActivePresetButton(presetName) {
    activePreset = presetName;
    document.querySelectorAll('#preset-row .preset-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.preset === presetName);
    });
  }

  const SLIDER_FORMATTERS = {
    co2:      v => Math.round(v) + ' ppm',
    solar:    v => v.toFixed(1) + '%',
    ice:      v => Math.round(v) + '%',
    deforest: v => Math.round(v) + '%',
    ch4:      v => Math.round(v).toLocaleString() + ' ppb',
    ocean:    v => Math.round(v) + '%',
    aerosols: v => Math.round(v) + '%',
  };

  let applyingPreset = false;
  function bindSlider(id, key) {
    const el = document.getElementById('s-' + id);
    const lbl = labels[id];
    if (!el || !lbl) return;
    el.addEventListener('input', () => {
      userInteracted = true;
      state[key] = parseFloat(el.value);
      lbl.textContent = SLIDER_FORMATTERS[key](state[key]);
      syncRangeVisual(el);
      if (!applyingPreset) {
        setActivePresetButton(null);
        onParamChange(true);
      }
    });
  }

  bindSlider('co2',     'co2');
  bindSlider('solar',   'solar');
  bindSlider('ice',     'ice');
  bindSlider('deforest','deforest');
  bindSlider('ch4',     'ch4');
  bindSlider('ocean',   'ocean');
  bindSlider('aerosols','aerosols');

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  document.getElementById('s-month').addEventListener('input', e => {
    month = Number(e.target.value);
    cloudTex.image = buildCloudTexture(month);
    cloudTex.needsUpdate = true;
    updateSolarDeclination(month);
    document.getElementById('v-month').textContent = monthNames[month - 1];
    syncRangeVisual(e.target);
    weather = ClimateWeather.conditions(month, climate.tempAnomaly);
    paintStormAtlas();
    document.getElementById('weather-explainer').textContent = `${weather.basins.map(b => b.name).join(', ') || 'No featured tropical basin'}: seasonally favored examples. Warm water alone cannot produce a cyclone; wind shear and a disturbance matter. These are not active storms.`;
    updateReadouts();
    spawnPersistent();
  });

  function applyPreset(presetKey, syncCompareChart = true) {
    const preset = PRESETS[presetKey];
    if (!preset) return;
    userInteracted = true;
    applyingPreset = true;
    Object.keys(SLIDER_FORMATTERS).forEach(id => {
      const el = document.getElementById('s-' + id);
      if (!el) return;
      el.value = preset[id] ?? 0;
      state[id] = preset[id] ?? 0;
      labels[id].textContent = SLIDER_FORMATTERS[id](state[id]);
      syncRangeVisual(el);
    });
    applyingPreset = false;
    setActivePresetButton(presetKey);
    onParamChange(true);

    if (syncCompareChart) {
      const pathBtn = document.querySelector(`#climate-p3-actions [data-climate-path="${presetKey}"]`);
      if (pathBtn) pathBtn.click();
    }
  }

  document.getElementById('preset-row').addEventListener('click', e => {
    const btn = e.target.closest('.preset-btn');
    if (!btn) return;
    applyPreset(btn.dataset.preset, true);
  });

  const compareActions = document.getElementById('climate-p3-actions');
  if (compareActions) {
    compareActions.addEventListener('click', e => {
      const btn = e.target.closest('[data-climate-path]');
      if (!btn) return;
      const pathKey = btn.dataset.climatePath;
      if (PRESETS[pathKey] && activePreset !== pathKey) {
        applyPreset(pathKey, false);
      }
    });
  }

  if (pinBaselineBtn) {
    pinBaselineBtn.addEventListener('click', () => {
      if (pinnedBaseline) {
        pinnedBaseline = null;
        pinBaselineBtn.setAttribute('aria-pressed', 'false');
        pinBaselineBtn.textContent = '📌 Pin Baseline';
      } else {
        pinnedBaseline = {
          state: { ...state },
          climate: { ...climate },
          moistureFactor: weather.moistureFactor,
        };
        pinBaselineBtn.setAttribute('aria-pressed', 'true');
        pinBaselineBtn.textContent = '✕ Clear Pin';
      }
      updateReadouts();
    });
  }

  if (feedbackToggleBtn) {
    feedbackToggleBtn.addEventListener('click', () => {
      userInteracted = true;
      feedbackDriftEnabled = !feedbackDriftEnabled;
      feedbackToggleBtn.setAttribute('aria-pressed', String(feedbackDriftEnabled));
      feedbackStateLbl.textContent = feedbackDriftEnabled ? 'Active' : 'Hold Steady';
      updateFeedbackRatesUI();
      refreshMissions();
    });
  }

  // Mode switching (Weather, Carbon, Heat Map, Energy)
  document.getElementById('mode-tabs').addEventListener('click', e => {
    const btn = e.target.closest('.mode-tab');
    if (!btn) return;
    document.querySelectorAll('.mode-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    mode = btn.dataset.mode;
    stormMesh.visible = mode === 'weather';
    document.getElementById('weather-season-card').hidden = mode !== 'weather';

    const modeLabels = {
      weather: '🌪️ Seasonal storm regions',
      carbon: '♻️ Carbon Cycle',
      temperature: '🌡️ Heat Map',
      energy: '⚡ Energy Balance & Albedo',
    };
    modeBadge.textContent = modeLabels[mode];
    if (heatmapLegend) heatmapLegend.classList.toggle('visible', mode === 'temperature');
    if (energyLegend) energyLegend.classList.toggle('visible', mode === 'energy');

    earthUniforms.heatMap.value = mode === 'temperature' ? 1.0 : 0.0;
    earthUniforms.energyMode.value = mode === 'energy' ? 1.0 : 0.0;
    spawnPersistent();
    refreshMissions();
  });

  // Globe HUD controls (Spin, Lighting, Labels, Grid, Full screen, Camera Presets)
  if (campaign) {
    const clouds = document.getElementById('obs-clouds');
    clouds.onclick = () => {
      cloudMesh.visible = !cloudMesh.visible;
      clouds.setAttribute('aria-pressed',String(cloudMesh.visible));
      clouds.textContent = cloudMesh.visible ? 'Clouds on' : 'Clouds off';
    };
  }
  const btnSpin = document.getElementById('btn-spin');
  const btnLighting = document.getElementById('btn-lighting');
  const btnLabels = document.getElementById('btn-labels');
  const btnGrid = document.getElementById('btn-grid');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  if (btnSpin) {
    btnSpin.setAttribute('aria-pressed',String(controls.autoRotate));
    btnSpin.textContent = controls.autoRotate ? 'Stop spin' : 'Spin';
    btnSpin.addEventListener('click', () => {
      controls.autoRotate = !controls.autoRotate;
      btnSpin.setAttribute('aria-pressed', String(controls.autoRotate));
      btnSpin.textContent = controls.autoRotate ? 'Stop spin' : 'Spin';
    });
  }
  if (btnLighting) {
    btnLighting.addEventListener('click', () => {
      const next = earthUniforms.uniformLit.value < 0.5 ? 1.0 : 0.0;
      earthUniforms.uniformLit.value = next;
      atmUniforms.uniformLit.value = next;
      cloudUniforms.uniformLit.value = next;
      stormMat.emissiveIntensity = next > 0.5 ? 0.55 : 0.12;
      subsolarMesh.visible = next < 0.5;
      btnLighting.setAttribute('aria-pressed', String(next > 0.5));
      btnLighting.textContent = next > 0.5 ? 'Even light' : 'Day/night';
    });
  }
  if (btnLabels) {
    btnLabels.addEventListener('click', () => {
      showLabels = !showLabels;
      btnLabels.setAttribute('aria-pressed', String(showLabels));
      updatePersistentPositions();
    });
  }
  if (btnGrid) {
    btnGrid.addEventListener('click', () => {
      const next = !graticuleGroup.visible;
      graticuleGroup.visible = next;
      btnGrid.setAttribute('aria-pressed', String(next));
    });
  }

  function syncFullscreenBtn() {
    if (!btnFullscreen) return;
    const isFs = document.fullscreenElement === globe || globe.classList.contains('globe-expanded');
    btnFullscreen.setAttribute('aria-pressed', String(isFs));
    btnFullscreen.textContent = isFs ? 'Exit full screen' : 'Full screen';
    requestAnimationFrame(onResize);
  }

  if (btnFullscreen) {
    btnFullscreen.addEventListener('click', async () => {
      const isExpanded = globe.classList.contains('globe-expanded');
      if (isExpanded) {
        globe.classList.remove('globe-expanded');
        syncFullscreenBtn();
        return;
      }
      if (document.fullscreenElement === globe) {
        try { await document.exitFullscreen(); } catch {}
        syncFullscreenBtn();
        return;
      }
      if (globe.requestFullscreen && document.fullscreenEnabled) {
        try {
          await globe.requestFullscreen();
          if (document.fullscreenElement === globe) {
            syncFullscreenBtn();
            return;
          }
        } catch { /* fallback to CSS expansion */ }
      }
      globe.classList.add('globe-expanded');
      syncFullscreenBtn();
    });
    document.addEventListener('fullscreenchange', syncFullscreenBtn);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && globe.classList.contains('globe-expanded')) {
        globe.classList.remove('globe-expanded');
        syncFullscreenBtn();
      }
    });
  }

  document.querySelectorAll('[data-cam]').forEach(btn => {
    btn.addEventListener('click', () => animateCameraTo(btn.dataset.cam));
  });

  // Click-to-Probe 3D Earth Raycaster
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();
  let downPos = null;

  function placeProbePin(lat, lon) {
    while (probeRoot.firstChild) probeRoot.removeChild(probeRoot.firstChild);
    const g = svgEl('g', {});
    g.innerHTML = `
      <circle r="6" fill="none" stroke="#38bdf8" stroke-width="1.6" class="p-probe-ring" style="animation:probePulse 1.6s ease-in-out infinite"/>
      <circle r="3.2" fill="#7dd3fc" stroke="#082f49" stroke-width="1.2"/>
    `;
    probeRoot.appendChild(g);
    const isLand = sampleIsLand(lon, lat);
    activeProbe = { lat, lon, isLand, el: g };
    station?.locate(lat, lon);

    if (lat >= 60) probedArctic = true;
    if (Math.abs(lat) <= 25) probedTropics = true;

    updateProbeCard();
    updatePersistentPositions();
    refreshMissions();
  }

  canvas.addEventListener('pointerdown', e => {
    downPos = { x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener('pointerup', e => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 6) return; // ignore orbit drags

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(pointerNDC, camera);
    earthMesh.updateMatrixWorld();
    const hits = raycaster.intersectObject(earthMesh, false);
    if (!hits.length) return;

    const localPt = earthMesh.worldToLocal(hits[0].point.clone());
    const [lon, lat] = EarthEngine.vectorToLonLat(localPt);
    placeProbePin(lat, lon);
    if (campaign && controls.autoRotate) btnSpin.click();
  });

  clearProbe = () => {
    activeProbe = null;
    while (probeRoot.firstChild) probeRoot.removeChild(probeRoot.firstChild);
    if (probeCard) probeCard.hidden = true;
  };

  const probeCloseBtn = document.getElementById('probe-close');
  if (probeCloseBtn) {
    probeCloseBtn.addEventListener('click', () => {
      clearProbe();
      station?.clearSite();
    });
  }

  /* ══════════════════════════════════════════
     ANIMATION LOOP
  ══════════════════════════════════════════ */
  let feedbackSyncAccum = 0;
  let cloudDrift = 0;
  // Reuse the vector for the dense overlay. The renderer already updated the matrices.
  const fieldVector = new THREE.Vector3();
  function projectField(lat,lon) {
    const v = EarthEngine.lonLatToVector(lon,lat,2);
    fieldVector.set(v.x,v.y,v.z).applyMatrix4(earthMesh.matrixWorld);
    if (fieldVector.dot(camera.position) <= fieldVector.lengthSq()) return null;
    fieldVector.project(camera);
    return {x:(fieldVector.x+1)*svgW/2,y:(1-fieldVector.y)*svgH/2};
  }
  function animate(dtRaw, ts) {
    if (globe.hidden) return;
    if (campaign && surfaceVersion!==station.surface.version) {
      surfaceVersion = station.surface.version;
      regionalMap.needsUpdate = true;
      const layer = station.surface.layer;
      earthUniforms.surfaceMode.value = layer==='day' ? 0 : layer==='night' ? 2 : 1;
      const analytical = layer!=='day';
      const clouds = document.getElementById('obs-clouds');
      clouds.disabled = btnLighting.disabled = analytical;
      cloudMesh.visible = !analytical && clouds.getAttribute('aria-pressed')==='true';
      clouds.textContent = analytical ? 'Clouds hidden' : (cloudMesh.visible ? 'Clouds on' : 'Clouds off');
      clouds.title = analytical ? 'Clouds are hidden on data layers' : 'Toggle clouds';
      updateProbeCard();
    }
    const dt = Math.min(dtRaw, 0.05);
    const sec = ts * 0.001;

    if (camAnim) {
      const camDt = Math.min(dtRaw, 0.25);
      camAnim.progress = Math.min(1, camAnim.progress + camDt / camAnim.duration);
      const ease = 1 - Math.pow(1 - camAnim.progress, 3);
      const curSph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      curSph.phi = lerp(camAnim.startPhi, camAnim.targetPhi, ease);
      if (camAnim.targetTheta !== null) {
        curSph.theta = lerp(camAnim.startTheta, camAnim.targetTheta, ease);
      }
      curSph.radius = lerp(camAnim.startDist, camAnim.targetDist, ease);
      curSph.makeSafe();
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(curSph));
      if (camAnim.progress >= 1) camAnim = null;
    }

    controls.update(dt);

    // Weather cloud layer drifts subtly eastward; storm atlas stays locked to Earth's basins.
    if (!campaign) earthMesh.rotation.y += dt * 0.015;
    cloudDrift += dt * (campaign ? 0.002 : 0.008);
    cloudMesh.rotation.y = earthMesh.rotation.y + cloudDrift;
    stormMesh.rotation.y = earthMesh.rotation.y;
    earthUniforms.uTime.value = sec;
    auroraUniforms.uTime.value = sec;

    // Solar irradiance — update scene light and Earth shader
    const solarFactor = state.solar / 100;
    sunLight.intensity = 1.4 * solarFactor;
    const sunSat = clamp(0.15 * (1 - (solarFactor - 1) * 5), 0.02, 0.35);
    sunLight.color.setHSL(0.1, sunSat, 0.95);
    earthUniforms.sunIntensity.value = 0.88 * solarFactor;
    earthUniforms.sunColor.value.setHSL(0.1, sunSat, 0.95);
    cloudUniforms.sunIntensity.value = 0.88 * solarFactor;

    // Polar aurora intensity driven by Solar Irradiance
    const solarActivity = clamp((state.solar - 94) / 11, 0.15, 1.0);
    auroraUniforms.intensity.value = solarActivity * (0.28 + 0.14 * Math.sin(sec * 1.3));

    // Melt-front ring — slow pulse scaled by visibility so ice-free poles have no phantom ring
    const meltPulse = (0.28 + 0.22 * Math.sin(sec * 1.8)) * meltFrontVisibility;
    meltFrontNorth.material.opacity = meltPulse;
    meltFrontSouth.material.opacity = meltPulse * 0.85;

    // Coupled Earth-system feedback loop
    if (feedbackDriftEnabled) {
      let changed = false;
      if (state.deforest > 35 && state.co2 < 700) {
        const co2Rate = ((state.deforest - 35) / 65) * 4.5;
        state.co2 = Math.min(700, state.co2 + co2Rate * dt);
        const co2El = document.getElementById('s-co2');
        co2El.value = Math.round(state.co2);
        syncRangeVisual(co2El);
        labels.co2.textContent = SLIDER_FORMATTERS.co2(state.co2);
        changed = true;
      }
      if (climate.tempAnomaly > 1.6 && state.ch4 < 4000) {
        const ch4Rate = (climate.tempAnomaly - 1.6) * 18.0;
        state.ch4 = Math.min(4000, state.ch4 + ch4Rate * dt);
        const ch4El = document.getElementById('s-ch4');
        ch4El.value = Math.round(state.ch4);
        syncRangeVisual(ch4El);
        labels.ch4.textContent = SLIDER_FORMATTERS.ch4(state.ch4);
        changed = true;
      }
      if (climate.tempAnomaly > 1.3 && state.ice > 5) {
        const meltRate = (climate.tempAnomaly - 1.3) * 0.55;
        state.ice = Math.max(0, state.ice - meltRate * dt);
        const iceEl = document.getElementById('s-ice');
        iceEl.value = Math.round(state.ice);
        syncRangeVisual(iceEl);
        labels.ice.textContent = SLIDER_FORMATTERS.ice(state.ice);
        changed = true;
      }
      if (changed) {
        setActivePresetButton(null);
        feedbackSyncAccum += dt;
        climate = computeClimate(state);
        weather = ClimateWeather.conditions(month, climate.tempAnomaly);
        syncVisualUniforms();
        if (feedbackSyncAccum > 0.25) {
          feedbackSyncAccum = 0;
          updateReadouts();
        }
      }
    }

    updatePersistentPositions();
    if (!campaign) spawnTransient(climate, dt);

    renderer.render(scene, camera);
    station?.renderGlobe(projectField,svgW,svgH,camera.matrixWorld.elements);
  }

  /* ══════════════════════════════════════════
     INIT
  ══════════════════════════════════════════ */
  function openDesktopPanel() {
    if (window.innerWidth > 960 && window.LessonLayout?.openPanel) {
      window.LessonLayout.openPanel(true);
      requestAnimationFrame(onResize);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(openDesktopPanel, 0));
  } else {
    setTimeout(openDesktopPanel, 0);
  }

  const panelEl = document.querySelector('.ll-panel');
  if (panelEl) {
    panelEl.addEventListener('ll:panel', () => setTimeout(onResize, 260));
  }

  if (!campaign) initMoleculeLab(document.getElementById('ir-molecule-lab'));

  onResize();
  renderMissions();
  onParamChange(true);
  syncProbe = (lat,lon) => {
    placeProbePin(lat,lon);
    if (controls.autoRotate) btnSpin.click();
    flyToLatLon(lat,lon,camDist);
  };
  syncCampaignGlobe = (world, rebuild, season) => {
    const nextMonth = 2 + season*3;
    const changed = nextMonth !== month;
    month = nextMonth;
    if (changed) {
      updateSolarDeclination(month);
      cloudTex.image = buildCloudTexture(month);
      cloudTex.needsUpdate = true;
    }
    Object.assign(state, world);
    onParamChange(rebuild || changed);
    if (changed) paintStormAtlas();
  };
  if (startingWorld?.sandbox || startingWorld?.timeline) syncCampaignGlobe(startingWorld,true,0);
  SimKit.loop(animate, { el: document.getElementById('earth-canvas') });

})();
