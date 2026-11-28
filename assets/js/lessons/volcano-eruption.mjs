// Eruption particle pools, volumetric plume core, lightning, and lazy-loaded
// LiquidEngine DepthField + CloudEngine textures for the Volcano Simulator.

import { lerp } from './volcano-physics.mjs';

function fbmNoise(x, y, octaves) {
  return window.SimKit?.noise?.fbm ? window.SimKit.noise.fbm(x, y, octaves) : 0.5;
}

const GRAVITY = 4.5;
const LAVA_N = 101;
const LAVA_STEP = 0.4;
const LAVA_RENDER_MAX = 900;
const MAX_LIGHTNING_SEGS = 64;

function makeSpriteTexture(THREE, inner, outer, noise = false) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  const grad = g.createRadialGradient(cx, cy, 0, cx, cy, size / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  if (noise) {
    const imgData = g.getImageData(0, 0, size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const x = (i / 4) % size;
      const y = Math.floor((i / 4) / size);
      const r = Math.hypot(x - cx, y - cy);
      if (r < size / 2) {
        d[i + 3] *= 0.5 + Math.random() * 0.5;
      }
    }
    g.putImageData(imgData, 0, 0);
  }

  const tex = new THREE.CanvasTexture(c);
  if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

class ParticlePool {
  constructor(THREE, scene, maxN, mat) {
    this.max = maxN;
    this.pos = new Float32Array(maxN * 3);
    this.vel = new Float32Array(maxN * 3);
    this.age = new Float32Array(maxN);
    this.life = new Float32Array(maxN);
    this.alive = new Uint8Array(maxN);
    this.col = new Float32Array(maxN * 3);
    this.sz = new Float32Array(maxN);
    this.cursor = 0;
    this.activeCount = 0;

    this.geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(this.col, 3);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);
    this.szAttr = new THREE.BufferAttribute(this.sz, 1);
    this.szAttr.setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', this.posAttr);
    this.geo.setAttribute('color', this.colAttr);
    this.geo.setAttribute('size', this.szAttr);
    this.mat = mat;
    this.pts = new THREE.Points(this.geo, mat);
    this.pts.frustumCulled = false;
    this.pts.visible = false;
    scene.add(this.pts);
  }

  findDead() {
    for (let k = 0; k < this.max; k++) {
      const idx = (this.cursor + k) % this.max;
      if (!this.alive[idx]) {
        this.cursor = (idx + 1) % this.max;
        return idx;
      }
    }
    return -1;
  }

  emit(px, py, pz, vx, vy, vz, life, r, g, b, size) {
    const i = this.findDead();
    if (i < 0) return -1;
    this.alive[i] = 1;
    this.activeCount++;
    this.pts.visible = true;
    this.age[i] = 0;
    this.life[i] = life;
    this.pos[i * 3] = px;
    this.pos[i * 3 + 1] = py;
    this.pos[i * 3 + 2] = pz;
    this.vel[i * 3] = vx;
    this.vel[i * 3 + 1] = vy;
    this.vel[i * 3 + 2] = vz;
    this.col[i * 3] = r;
    this.col[i * 3 + 1] = g;
    this.col[i * 3 + 2] = b;
    this.sz[i] = size;
    return i;
  }

  clear() {
    if (this.activeCount === 0 && !this.pts.visible) return;
    for (let i = 0; i < this.max; i++) {
      this.alive[i] = 0;
      this.pos[i * 3 + 1] = -9999;
    }
    this.cursor = 0;
    this.activeCount = 0;
    this.pts.visible = false;
    this.posAttr.needsUpdate = true;
  }

  update(dt, onTick) {
    if (this.activeCount === 0) {
      if (this.pts.visible) this.pts.visible = false;
      return;
    }
    let aliveNow = 0;
    for (let i = 0; i < this.max; i++) {
      if (!this.alive[i]) {
        this.pos[i * 3 + 1] = -9999;
        continue;
      }
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) {
        this.alive[i] = 0;
        this.pos[i * 3 + 1] = -9999;
        continue;
      }
      aliveNow++;
      const t = this.age[i] / this.life[i];
      onTick(i, t, this, dt);
    }
    this.activeCount = aliveNow;
    this.pts.visible = aliveNow > 0;
    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
    this.szAttr.needsUpdate = true;
  }
}

function createVolumetricPointsMaterial(THREE, fallbackMap, options = {}) {
  const isEmissive = !!options.isEmissive;
  const isSteam = !!options.isSteam;
  const isAdditive = !!options.additive;
  const isPyroclastic = !!options.isPyroclastic;
  const alphaCutoff = options.alphaTest || 0.02;

  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: options.map || fallbackMap },
      sunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3) },
      sunColor: { value: new THREE.Color(0xffecd0) },
      ambientColor: { value: new THREE.Color(0x352824) },
      craterPos: { value: new THREE.Vector3(0, 10, 0) },
      lavaGlow: { value: 0.0 },
      time: { value: 0.0 },
      opacity: { value: options.opacity || 0.88 },
    },
    vertexShader: `
      uniform vec3 sunDir;
      attribute float size;
      attribute vec3 color;
      varying vec3 vColor;
      varying vec3 vWorldPos;
      varying vec3 vSunDirView;
      varying vec3 vUpView;

      void main() {
        vColor = color;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;

        vSunDirView = normalize((viewMatrix * vec4(sunDir, 0.0)).xyz);
        vUpView = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);

        float pSize = size * (340.0 / max(0.1, -mvPosition.z));
        gl_PointSize = clamp(pSize, 1.0, 480.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      uniform vec3 sunColor;
      uniform vec3 ambientColor;
      uniform vec3 craterPos;
      uniform float lavaGlow;
      uniform float opacity;
      varying vec3 vColor;
      varying vec3 vWorldPos;
      varying vec3 vSunDirView;
      varying vec3 vUpView;

      void main() {
        vec2 uv = gl_PointCoord;
        vec4 texCol = texture2D(map, uv);
        if (texCol.a < ${alphaCutoff.toFixed(3)}) discard;

        vec2 p = uv * 2.0 - 1.0;
        float r2 = dot(p, p);
        if (r2 > 1.0) discard;
        float z = sqrt(max(0.0, 1.0 - r2));
        vec3 normalView = vec3(p.x, -p.y, z);

        float wrapLight = max(0.0, (dot(normalView, vSunDirView) + 0.38) / 1.38);

        vec3 toCrater = craterPos - vWorldPos;
        float craterDist2 = dot(toCrater, toCrater);
        float craterLight = clamp(lavaGlow * (6.0 / (craterDist2 + 4.0)), 0.0, 0.75);
        float underside = max(0.0, -dot(normalView, vUpView));
        vec3 lavaUplight = vec3(1.15, 0.35, 0.04) * craterLight * (0.2 + underside * 0.8);

        ${isEmissive ? `
          vec3 finalColor = vColor * (1.6 + texCol.rgb * 1.4);
          float alpha = texCol.a * opacity * (1.0 - r2 * 0.25);
          gl_FragColor = vec4(finalColor, alpha);
        ` : isSteam ? `
          float forwardScatter = pow(max(0.0, dot(normalView, vSunDirView)), 2.5) * 0.55;
          vec3 diffuse = vColor * (ambientColor * 1.8 + sunColor * (0.35 + wrapLight * 0.95 + forwardScatter));
          vec3 finalColor = diffuse + lavaUplight * 0.5;
          float alpha = texCol.a * opacity * (1.0 - smoothstep(0.72, 1.0, r2));
          gl_FragColor = vec4(finalColor, alpha);
        ` : isPyroclastic ? `
          float coreDist = r2;
          float heat = clamp(vColor.r, 0.0, 1.0);
          vec3 hotWhite = vec3(1.2, 1.1, 0.9);
          vec3 moltenOrange = vec3(1.4, 0.45, 0.06);
          vec3 cherryRed = vec3(0.75, 0.14, 0.03);
          vec3 incandescentCore = mix(cherryRed, mix(moltenOrange, hotWhite, smoothstep(0.65, 1.0, heat)), heat);

          vec3 ashAlbedo = vec3(0.24, 0.20, 0.18) * (texCol.rgb * 1.5 + 0.12);
          vec3 litAsh = ashAlbedo * (ambientColor * 2.4 + sunColor * (0.32 + wrapLight * 1.4));

          float coreReveal = (1.0 - smoothstep(0.0, 0.72, coreDist)) * heat;
          vec3 finalColor = mix(litAsh, incandescentCore * 2.2, coreReveal * 0.92) + lavaUplight * 0.85;
          float alpha = min(1.0, texCol.a * 1.6) * opacity * (1.0 - smoothstep(0.80, 1.0, r2));
          gl_FragColor = vec4(finalColor, alpha);
        ` : `
          vec3 ashAlbedo = vColor * (texCol.rgb * 1.5 + 0.04);
          vec3 litAsh = ashAlbedo * (ambientColor * 2.2 + sunColor * (0.35 + wrapLight * 1.35));
          vec3 finalColor = litAsh + lavaUplight;
          float alpha = min(1.0, texCol.a * 1.4) * opacity * (1.0 - smoothstep(0.82, 1.0, r2));
          gl_FragColor = vec4(finalColor, alpha);
        `}
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: isAdditive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

function createPlumeCore(THREE, scene) {
  const geo = new THREE.CylinderGeometry(1, 1, 1, 64, 72, true);
  geo.translate(0, 0.5, 0);

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true,
    uniforms: {
      craterPos: { value: new THREE.Vector3(0, 10, 0) },
      plumeHeight: { value: 20.0 },
      ventRadius: { value: 0.8 },
      umbrellaRadius: { value: 12.0 },
      intensity: { value: 0.7 },
      time: { value: 0.0 },
      wind: { value: new THREE.Vector2(0, 0) },
      sunDir: { value: new THREE.Vector3(0.5, 0.8, 0.3) },
      sunColor: { value: new THREE.Color(0xffecd0) },
      ambientColor: { value: new THREE.Color(0x352824) },
      lavaGlow: { value: 0.0 },
    },
    vertexShader: `
      uniform vec3 craterPos;
      uniform float plumeHeight;
      uniform float ventRadius;
      uniform float umbrellaRadius;
      uniform float intensity;
      uniform float time;
      uniform vec2 wind;

      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying float vNormY;
      varying float vCraterGlow;
      varying float vBillow;

      float hash(vec3 p) {
        p = fract((p + vec3(71.17, 31.41, 19.83)) * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }

      float noise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
              mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
              mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }

      float fbm(vec3 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = p * 2.05 + vec3(0.15, -0.25, 0.35);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        float yNorm = clamp(position.y, 0.0, 1.0);
        vNormY = yNorm;

        float R = ventRadius;
        float trunkTopR = ventRadius + umbrellaRadius * 0.22;
        float ny = 0.0;

        if (yNorm < 0.65) {
          float tTrunk = yNorm / 0.65;
          R = mix(ventRadius, trunkTopR, pow(tTrunk, 0.85));
          ny = -0.15;
        } else if (yNorm < 0.88) {
          float tUmb = (yNorm - 0.65) / 0.23;
          float expansion = sin(tUmb * 1.5707963);
          R = mix(trunkTopR, umbrellaRadius, expansion);
          ny = -0.55 * (1.0 - tUmb);
        } else {
          float tDome = (yNorm - 0.88) / 0.12;
          float contraction = cos(tDome * 1.5707963);
          R = umbrellaRadius * contraction;
          ny = 0.85 * tDome;
        }

        vec2 radialDir = normalize(position.xz);
        if (length(position.xz) < 0.0001) radialDir = vec2(1.0, 0.0);

        float worldY = craterPos.y + yNorm * plumeHeight;
        vec3 unperturbedPos = vec3(craterPos.x + radialDir.x * R, worldY, craterPos.z + radialDir.y * R);

        float flowSpeed = time * (1.6 + intensity * 2.4);
        vec3 turbCoord1 = vec3(unperturbedPos.x * 0.22, worldY * 0.28 - flowSpeed, unperturbedPos.z * 0.22);
        vec3 turbCoord2 = turbCoord1 * 2.2 + vec3(5.2, 1.8, 8.4);
        float billow1 = fbm(turbCoord1);
        float billow2 = fbm(turbCoord2);
        float billow = billow1 * 0.68 + billow2 * 0.32;
        vBillow = billow;

        float billowAmp = 0.45 + R * 0.28;
        float rDisplace = (billow - 0.44) * billowAmp;
        float effectiveR = max(0.2, R + rDisplace);

        vec3 basePos = vec3(craterPos.x + radialDir.x * effectiveR, worldY, craterPos.z + radialDir.y * effectiveR);
        basePos.y += (billow - 0.45) * (0.6 + R * 0.25);

        float windShear = pow(clamp((yNorm - 0.18) / 0.82, 0.0, 1.0), 1.4);
        basePos.x += wind.x * windShear * (3.8 + plumeHeight * 0.28);
        basePos.z += wind.y * windShear * (3.8 + plumeHeight * 0.28);

        vWorldPos = basePos;
        vec3 nPerturb = vec3(
          radialDir.x * 0.85 + (billow1 - 0.5) * 0.55,
          ny + (billow2 - 0.5) * 0.65,
          radialDir.y * 0.85 + (billow1 - 0.5) * 0.55
        );
        vNormal = normalize(nPerturb);
        vCraterGlow = clamp((1.0 - yNorm / 0.18), 0.0, 1.0) * intensity;

        gl_Position = projectionMatrix * viewMatrix * vec4(basePos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform vec3 ambientColor;
      uniform vec3 craterPos;
      uniform float lavaGlow;
      uniform float intensity;

      varying vec3 vNormal;
      varying vec3 vWorldPos;
      varying float vNormY;
      varying float vCraterGlow;
      varying float vBillow;

      void main() {
        if (intensity <= 0.01) discard;

        vec3 norm = normalize(vNormal);
        vec3 sunD = normalize(sunDir);

        float NdotL = dot(norm, sunD);
        float wrapLight = max(0.0, (NdotL + 0.32) / 1.32);
        float creviceShadow = smoothstep(-0.25, 0.45, NdotL);

        vec3 juvenileBasalt = vec3(0.18, 0.17, 0.16);
        vec3 weatheredTephra = vec3(0.32, 0.30, 0.28);
        vec3 pumiceAloft = vec3(0.55, 0.52, 0.49);

        vec3 ashAlbedo;
        if (vNormY < 0.35) {
          ashAlbedo = mix(juvenileBasalt, weatheredTephra, vNormY / 0.35);
        } else {
          ashAlbedo = mix(weatheredTephra, pumiceAloft, (vNormY - 0.35) / 0.65);
        }

        vec3 litAsh = ashAlbedo * (ambientColor * 2.2 + sunColor * (0.24 + wrapLight * 1.15 * creviceShadow));

        vec3 toCrater = craterPos - vWorldPos;
        float cDist2 = dot(toCrater, toCrater);
        float cLight = clamp((lavaGlow + 1.2) * (18.0 / (cDist2 + 2.5)), 0.0, 1.2);
        vec3 throatIncandescence = vec3(2.6, 0.80, 0.08) * vCraterGlow * 1.5;
        vec3 undersideGlow = vec3(1.4, 0.42, 0.05) * cLight * max(0.0, -norm.y);

        vec3 finalColor = litAsh + throatIncandescence + undersideGlow;
        float alpha = clamp(intensity * 1.5, 0.0, 0.98);
        gl_FragColor = vec4(finalColor, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, mat };
}

function createLavaDepositMat(THREE) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      time: { value: 0 },
      fluidity: { value: 0.5 },
      threshold: { value: 0.018 },
    },
    vertexShader: `
      varying vec2 flowUV;
      varying vec2 lavaState;
      attribute vec2 deposit;
      void main() {
        flowUV = uv;
        lavaState = deposit;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time;
      uniform float fluidity;
      uniform float threshold;
      varying vec2 flowUV;
      varying vec2 lavaState;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1,0)), f.x),
                   mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
      }
      void main() {
        if (lavaState.x < threshold) discard;
        float heatLevel = clamp(lavaState.y, 0.0, 1.0);
        vec2 p = flowUV * 2.4;
        p.y -= time * 0.16 * heatLevel * fluidity;

        float n1 = noise(p + noise(p * 0.5) * 2.2);
        float n2 = noise(p * 2.8 + vec2(time * 0.08, -time * 0.12));
        float n = mix(n1, n2, 0.35);

        float crackDist = abs(n - 0.5);
        float cracks = 1.0 - smoothstep(0.012, 0.10, crackDist);
        float coreCrack = 1.0 - smoothstep(0.004, 0.035, crackDist);

        vec3 chilledCrust = mix(vec3(0.012, 0.011, 0.014), vec3(0.040, 0.034, 0.032), n);
        vec3 deepRedMolten = vec3(1.1, 0.10, 0.01);
        vec3 vividOrange = vec3(2.5, 0.72, 0.05);
        vec3 whiteHotCore = vec3(3.5, 2.4, 0.95);

        float heat = heatLevel * (0.22 + cracks * 0.78);
        vec3 moltenColor = mix(deepRedMolten, vividOrange, smoothstep(0.2, 0.7, heat));
        moltenColor = mix(moltenColor, whiteHotCore, coreCrack * heatLevel);

        vec3 finalColor = mix(chilledCrust, moltenColor, smoothstep(0.12, 0.75, heat));
        gl_FragColor = vec4(finalColor, 1.0);
      }
    `,
  });
}

export function createEruptionSystem({
  THREE,
  scene,
  state,
  wind,
  craterPos,
  getActiveEruption,
  getTerrainHeightAt,
  getSlopeDir,
  getTerrainSlope,
  getGridHeights,
  getCustomVents,
  onPdcImpact,
  onResetEnvironments,
  loadClassicScript,
  terrainSize,
  terrainSegs,
}) {
  let assetsReady = false;
  let assetsPromise = null;
  let pendingLavaRebuild = false;

  let plumeCore = null;
  let ashPool = null;
  let bombPool = null;
  let pyroPool = null;
  let pyroSurgePool = null;
  let steamPool = null;

  let lavaField = null;
  let lavaDeposit = null;
  let lavaFlow = null;
  let lavaRenderPoints = null;
  let lavaRenderGeo = null;
  let lavaRenderMat = null;
  let lavaRenderPos = null;
  let lavaRenderCol = null;
  let lavaRenderSize = null;
  const lavaStreamGroup = new THREE.Group();
  scene.add(lavaStreamGroup);

  // Lightning system
  const lightningGeo = new THREE.BufferGeometry();
  const lightningPos = new Float32Array(MAX_LIGHTNING_SEGS * 2 * 3);
  lightningGeo.setAttribute('position', new THREE.BufferAttribute(lightningPos, 3));
  const lightningMat = new THREE.LineBasicMaterial({
    color: 0x9be8ff,
    linewidth: 2.0,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
  });
  const lightningMesh = new THREE.LineSegments(lightningGeo, lightningMat);
  lightningMesh.frustumCulled = false;
  lightningMesh.visible = false;
  scene.add(lightningMesh);

  const lightningLight = new THREE.PointLight(0x8ae0ff, 0, 35, 2);
  scene.add(lightningLight);

  let lightningTimer = 0;
  let lightningDuration = 0;
  let spawnAcc = 0;

  // O(1) bilinear lookup into the cached 201x201 terrain heights Float32Array
  function fastGroundAt(x, z) {
    const heights = getGridHeights();
    if (!heights) return getTerrainHeightAt(x, z);
    const half = terrainSize * 0.5;
    const fx = ((x + half) / terrainSize) * terrainSegs;
    const fz = ((z + half) / terrainSize) * terrainSegs;
    if (fx < 0 || fz < 0 || fx > terrainSegs || fz > terrainSegs) {
      return getTerrainHeightAt(x, z);
    }
    const ix0 = Math.min(terrainSegs - 1, Math.floor(fx));
    const iz0 = Math.min(terrainSegs - 1, Math.floor(fz));
    const tx = fx - ix0;
    const tz = fz - iz0;
    const row = terrainSegs + 1;
    const i00 = iz0 * row + ix0;
    const h00 = heights[i00];
    const h10 = heights[i00 + 1];
    const h01 = heights[i00 + row];
    const h11 = heights[i00 + row + 1];
    return lerp(lerp(h00, h10, tx), lerp(h01, h11, tx), tz);
  }

  function ensureAssets() {
    if (assetsReady) return Promise.resolve();
    if (assetsPromise) return assetsPromise;
    assetsPromise = Promise.all([
      loadClassicScript('../../assets/js/cloud-engine.js'),
      loadClassicScript('../../assets/js/liquid-engine.js'),
      import('../liquid-engine-three.mjs'),
    ]).then(([, , liquidThree]) => {
      const hasCloud = typeof window !== 'undefined' && window.CloudEngine && typeof window.CloudEngine.createThreeTexture === 'function';
      const fallbackTex = makeSpriteTexture(THREE, 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0)', true);
      const smokeTex = hasCloud ? window.CloudEngine.createThreeTexture(THREE, 'mono', 128) : fallbackTex;
      const ashTex = hasCloud ? window.CloudEngine.createThreeTexture(THREE, 'ash', 128) : smokeTex;
      const pyroTex = hasCloud ? window.CloudEngine.createThreeTexture(THREE, 'pyroclastic', 128) : smokeTex;
      const steamTex = hasCloud ? window.CloudEngine.createThreeTexture(THREE, 'steam_3d', 128) : smokeTex;
      const emberTex = makeSpriteTexture(THREE, 'rgba(255,210,140,0.95)', 'rgba(255,80,20,0)', false);

      plumeCore = createPlumeCore(THREE, scene);

      ashPool = new ParticlePool(THREE, scene, 4800, createVolumetricPointsMaterial(THREE, smokeTex, {
        map: ashTex, opacity: 0.88, alphaTest: 0.03,
      }));
      bombPool = new ParticlePool(THREE, scene, 600, createVolumetricPointsMaterial(THREE, smokeTex, {
        map: emberTex, isEmissive: true, additive: true, opacity: 0.95, alphaTest: 0.04,
      }));
      pyroPool = new ParticlePool(THREE, scene, 2400, createVolumetricPointsMaterial(THREE, smokeTex, {
        map: pyroTex, isPyroclastic: true, opacity: 0.92, alphaTest: 0.03,
      }));
      pyroSurgePool = new ParticlePool(THREE, scene, 2800, createVolumetricPointsMaterial(THREE, smokeTex, {
        map: pyroTex, isPyroclastic: true, opacity: 0.76, alphaTest: 0.02,
      }));
      steamPool = new ParticlePool(THREE, scene, 1200, createVolumetricPointsMaterial(THREE, smokeTex, {
        map: steamTex, isSteam: true, opacity: 0.65, alphaTest: 0.02,
      }));

      lavaField = new window.LiquidEngine.DepthField({ material: 'lava', cols: LAVA_N, cellSize: LAVA_STEP });
      const lavaDepositMat = createLavaDepositMat(THREE);
      lavaDeposit = liquidThree.createDepthFieldMesh(THREE, lavaField, { subdivisions: 2, material: lavaDepositMat });
      lavaStreamGroup.add(lavaDeposit.mesh);

      lavaRenderPos = new Float32Array(LAVA_RENDER_MAX * 3);
      lavaRenderCol = new Float32Array(LAVA_RENDER_MAX * 3);
      lavaRenderSize = new Float32Array(LAVA_RENDER_MAX);
      lavaRenderGeo = new THREE.BufferGeometry();
      lavaRenderGeo.setAttribute('position', new THREE.BufferAttribute(lavaRenderPos, 3));
      lavaRenderGeo.setAttribute('color', new THREE.BufferAttribute(lavaRenderCol, 3));
      lavaRenderGeo.setAttribute('size', new THREE.BufferAttribute(lavaRenderSize, 1));
      lavaRenderMat = createVolumetricPointsMaterial(THREE, smokeTex, {
        map: emberTex, isEmissive: true, additive: true, opacity: 0.95, alphaTest: 0.03,
      });
      lavaRenderPoints = new THREE.Points(lavaRenderGeo, lavaRenderMat);
      lavaRenderPoints.frustumCulled = false;
      lavaRenderPoints.visible = false;
      scene.add(lavaRenderPoints);

      lavaFlow = window.LiquidEngine?.createFlowParticles({
        material: 'lava',
        max: LAVA_RENDER_MAX,
        gravity: 4.5,
        groundAt: (x, z) => fastGroundAt(x, z),
        slopeAt: (x, z) => getSlopeDir(x, z),
        bounds: { left: -19, right: 19, front: -19, back: 19 },
      });

      assetsReady = true;
      if (pendingLavaRebuild || getGridHeights()) {
        pendingLavaRebuild = false;
        rebuildLavaStreams();
      }
    });
    return assetsPromise;
  }

  function syncLavaField() {
    if (!assetsReady || !lavaDeposit || !lavaField) return;
    lavaDeposit.sync();
    const { covered, hot, maxDepth, volume, supplied, balanceError } = lavaField.stats();
    const status = document.getElementById('lava-flow-status');
    if (status) {
      status.textContent = covered === 0
        ? 'No lava deposited yet.'
        : `${covered} model cells covered · ${hot} still hot · crust remains as lava cools.`;
    }
    const diag = document.getElementById('lava-diagnostics');
    if (diag) {
      diag.textContent = `${covered} covered cells · ${hot} hot cells · max depth ${maxDepth.toFixed(2)} model units · supplied ${supplied.toFixed(3)} · stored ${volume.toFixed(3)} model volume units · balance error ${balanceError.toExponential(2)}`;
    }
    lavaDeposit.mesh.userData.diagnostics = { covered, hot, maxDepth, volume };
  }

  function rebuildLavaStreams() {
    if (!assetsReady) {
      pendingLavaRebuild = true;
      return;
    }
    lavaField.setGround(fastGroundAt);
    lavaDeposit.setGround(fastGroundAt);
    lavaField.clearSources();
    const rimRadius = state.vtype === 'super' ? 9 : state.vtype === 'caldera' ? 2.7 : 1.5;
    for (let sector = 0; sector < 5; sector++) {
      let best = null;
      let high = -Infinity;
      for (let j = 0; j < 14; j++) {
        const angle = (sector + j / 14) * Math.PI * 2 / 5;
        for (let r = rimRadius * 0.75; r <= rimRadius * 1.25; r += LAVA_STEP) {
          const x = Math.cos(angle) * r;
          const z = Math.sin(angle) * r;
          const ground = lavaField.ground[lavaField.cellAt(x, z)];
          if (ground > high) { high = ground; best = [x, z]; }
        }
      }
      if (best) lavaField.addSource(best[0], best[1], 1.2);
    }
    syncLavaField();
  }

  function resetLavaField() {
    if (!assetsReady) {
      const status = document.getElementById('lava-flow-status');
      if (status) status.textContent = 'No lava deposited yet.';
      const diag = document.getElementById('lava-diagnostics');
      if (diag) diag.textContent = '0 covered cells · 0 hot cells · max depth 0.00 model units · supplied 0.000 · stored 0.000 model volume units · balance error 0.00e+0';
      return;
    }
    lavaField.reset();
    lavaFlow?.clear();
    syncLavaField();
  }

  function resetPdcField() {
    if (assetsReady) {
      pyroPool?.clear();
      pyroSurgePool?.clear();
    }
    onResetEnvironments();
  }

  function syncLavaParticles() {
    if (!lavaRenderPoints || !lavaFlow) return;
    const count = lavaFlow.particles.length;
    if (count === 0) {
      if (lavaRenderPoints.visible) {
        lavaRenderPoints.visible = false;
        lavaRenderPos.fill(-9999);
        lavaRenderSize.fill(0);
        lavaRenderGeo.attributes.position.needsUpdate = true;
        lavaRenderGeo.attributes.size.needsUpdate = true;
      }
      return;
    }
    lavaRenderPoints.visible = true;
    for (let i = 0; i < LAVA_RENDER_MAX; i++) {
      const particle = lavaFlow.particles[i];
      const p3 = i * 3;
      if (!particle) {
        lavaRenderPos[p3 + 1] = -9999;
        lavaRenderSize[i] = 0;
        continue;
      }
      lavaRenderPos[p3] = particle.x;
      lavaRenderPos[p3 + 1] = particle.y;
      lavaRenderPos[p3 + 2] = particle.z;
      const heat = particle.temperature;
      lavaRenderCol[p3] = 1;
      lavaRenderCol[p3 + 1] = 0.16 + heat * 0.72;
      lavaRenderCol[p3 + 2] = 0.02 + heat * 0.12;
      lavaRenderSize[i] = particle.size * (0.8 + heat * 1.8);
    }
    lavaRenderGeo.attributes.position.needsUpdate = true;
    lavaRenderGeo.attributes.color.needsUpdate = true;
    lavaRenderGeo.attributes.size.needsUpdate = true;
  }

  function triggerVolcanicLightning() {
    if (state.intensity < 40 || state.column < 8) return;
    const count = 12 + Math.floor(Math.random() * 16);
    let idx = 0;
    let curX = (Math.random() - 0.5) * 1.5;
    let curY = craterPos.y + 2.5 + Math.random() * 2.0;
    let curZ = (Math.random() - 0.5) * 1.5;
    const colTop = craterPos.y + (state.column / 45) * 22;

    for (let s = 0; s < count && idx < MAX_LIGHTNING_SEGS * 2; s++) {
      const nextX = curX + (Math.random() - 0.5) * 2.2;
      const nextY = Math.min(colTop, curY + 0.8 + Math.random() * 2.2);
      const nextZ = curZ + (Math.random() - 0.5) * 2.2;

      lightningPos[idx * 3] = curX;
      lightningPos[idx * 3 + 1] = curY;
      lightningPos[idx * 3 + 2] = curZ;
      lightningPos[(idx + 1) * 3] = nextX;
      lightningPos[(idx + 1) * 3 + 1] = nextY;
      lightningPos[(idx + 1) * 3 + 2] = nextZ;
      idx += 2;

      if (Math.random() > 0.55 && idx < MAX_LIGHTNING_SEGS * 2) {
        lightningPos[idx * 3] = nextX;
        lightningPos[idx * 3 + 1] = nextY;
        lightningPos[idx * 3 + 2] = nextZ;
        lightningPos[(idx + 1) * 3] = nextX + (Math.random() - 0.5) * 1.8;
        lightningPos[(idx + 1) * 3 + 1] = nextY + (Math.random() - 0.2) * 1.5;
        lightningPos[(idx + 1) * 3 + 2] = nextZ + (Math.random() - 0.5) * 1.8;
        idx += 2;
      }
      curX = nextX; curY = nextY; curZ = nextZ;
    }

    for (let j = idx * 3; j < MAX_LIGHTNING_SEGS * 2 * 3; j++) lightningPos[j] = 0;
    lightningGeo.attributes.position.needsUpdate = true;

    lightningDuration = 0.08 + Math.random() * 0.12;
    lightningMat.opacity = 1.0;
    lightningMesh.visible = true;
    lightningLight.position.set(curX, (craterPos.y + curY) * 0.5, curZ);
    lightningLight.intensity = 8.5 + (state.intensity / 100) * 10.0;
  }

  function spawnAsh(intensity, column) {
    const colNorm = column / 45;
    const n = Math.round((22 + colNorm * 28) * intensity);
    const targetH = Math.max(2.0, colNorm * 22.0);
    const ventRadius = 0.35 + intensity * 0.45;
    const umbrellaRadius = Math.max(1.2, colNorm * 14.5 * Math.pow(intensity, 0.45));

    for (let i = 0; i < n; i++) {
      const pRegime = Math.random();
      if (pRegime < 0.45) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * ventRadius;
        const vx = Math.cos(ang) * (0.3 + intensity * 0.6);
        const vz = Math.sin(ang) * (0.3 + intensity * 0.6);
        const vy = (7.5 + colNorm * 11.0) * (0.85 + Math.random() * 0.4);
        const lifetime = 3.8 + colNorm * 3.5 + Math.random() * 2.0;
        ashPool.emit(
          craterPos.x + Math.cos(ang) * r, craterPos.y + 0.1, craterPos.z + Math.sin(ang) * r,
          vx, vy, vz, lifetime, 0.88, 0.85, 0.82, 2.8 + intensity * 1.6
        );
      } else if (pRegime < 0.75 && colNorm > 0.1) {
        const colFrac = 0.15 + Math.random() * 0.52;
        const trunkY = targetH * colFrac;
        const trunkR = (ventRadius + (ventRadius + umbrellaRadius * 0.22) * Math.pow(colFrac, 0.85)) * (0.8 + Math.random() * 0.45);
        const ang = Math.random() * Math.PI * 2;
        const billowSpd = (3.5 + colNorm * 6.0) * (0.8 + Math.random() * 0.4);
        const vx = Math.cos(ang) * (billowSpd * 0.35) + (Math.random() - 0.5) * 1.5;
        const vz = Math.sin(ang) * (billowSpd * 0.35) + (Math.random() - 0.5) * 1.5;
        const vy = billowSpd * 0.75;
        const lifetime = 4.2 + colNorm * 3.8 + Math.random() * 2.2;
        ashPool.emit(
          craterPos.x + Math.cos(ang) * trunkR, craterPos.y + trunkY, craterPos.z + Math.sin(ang) * trunkR,
          vx, vy, vz, lifetime, 1.05, 1.02, 0.98, 4.5 + colNorm * 5.0 + Math.random() * 2.5
        );
      } else if (colNorm > 0.12) {
        const uAlt = targetH * (0.72 + Math.random() * 0.20);
        const uAng = Math.random() * Math.PI * 2;
        const uDist = Math.pow(Math.random(), 0.55) * (umbrellaRadius * 0.85);
        const spreadSpeed = (3.2 + colNorm * 5.5) * (0.75 + Math.random() * 0.5);
        const vx = Math.cos(uAng) * spreadSpeed;
        const vz = Math.sin(uAng) * spreadSpeed;
        const vy = (Math.random() - 0.45) * 0.8;
        const lifetime = 4.8 + colNorm * 4.2 + Math.random() * 2.5;
        ashPool.emit(
          craterPos.x + Math.cos(uAng) * uDist, craterPos.y + uAlt, craterPos.z + Math.sin(uAng) * uDist,
          vx, vy, vz, lifetime, 1.22, 1.18, 1.14, 9.5 + colNorm * 10.5 + Math.random() * 5.0
        );
      }
    }
  }

  function spawnBomb(intensity) {
    if (Math.random() > intensity * 0.8 + 0.08) return;
    const count = 1 + Math.floor(Math.random() * (1 + intensity * 3));
    for (let k = 0; k < count; k++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 4.5 + intensity * 6.5 + Math.random() * 3.5;
      const elev = 0.70 + Math.random() * 0.50;
      bombPool.emit(
        (Math.random() - 0.5) * 0.35, craterPos.y + 0.1, (Math.random() - 0.5) * 0.35,
        Math.cos(ang) * spd * Math.cos(elev), spd * Math.sin(elev), Math.sin(ang) * spd * Math.cos(elev),
        2.0 + Math.random() * 1.5, 1.0, 0.75 + Math.random() * 0.25, 0.12, 0.75 + Math.random() * 0.45
      );
    }
  }

  function spawnPyroclastic(pyro, intensity) {
    const activeEruption = getActiveEruption();
    const isStHelensBlast = activeEruption === 'sthelenr1980' && state.timeline >= 0.15 && state.timeline <= 0.32;

    if (isStHelensBlast) {
      const count = Math.round(6 + intensity * 9);
      for (let k = 0; k < count; k++) {
        const spread = (-Math.PI / 2) + (Math.random() - 0.5) * (Math.PI * 0.60);
        const spd = 20 + intensity * 22 + Math.random() * 12;
        const blastY = craterPos.y - 0.2 + Math.random() * 1.4;
        const px = (Math.random() - 0.5) * 1.8;
        const pz = -0.5 - Math.random() * 1.0;
        const vx = Math.cos(spread) * spd;
        const vz = Math.sin(spread) * spd;
        const vy = (Math.random() - 0.25) * 3.5;
        pyroPool.emit(px, blastY, pz, vx, vy, vz, 5.2 + Math.random() * 3.0, 1.0, 0.45, 0.15, 2.4 + Math.random() * 1.6);
        if (Math.random() < 0.65) {
          pyroSurgePool.emit(
            px + (Math.random() - 0.5) * 1.2, blastY + 0.5, pz,
            vx * 0.85, 3.5 + Math.random() * 4.5, vz * 0.85,
            6.5 + Math.random() * 3.5, 0.55, 0.35, 0.25, 4.5 + Math.random() * 3.0
          );
        }
      }
      return;
    }

    if (pyro < 0.08 || Math.random() > pyro * 0.90 + 0.10) return;

    const collapseHeight = craterPos.y + (1.2 + 2.8 * (intensity / 100)) * (pyro / 100);
    const ringRadius = 0.45 + (pyro / 100) * 1.4;
    const count = Math.round(4 + pyro * 8 + intensity * 4);

    for (let k = 0; k < count; k++) {
      const ang = Math.random() * Math.PI * 2;
      const radialSpd = 3.5 + pyro * 7.5 + intensity * 4.2;
      const vx = Math.cos(ang) * radialSpd + (Math.random() - 0.5) * 1.5;
      const vz = Math.sin(ang) * radialSpd + (Math.random() - 0.5) * 1.5;
      const vy = -(2.0 + pyro * 4.0 + Math.random() * 2.5);
      const px = craterPos.x + Math.cos(ang) * ringRadius + (Math.random() - 0.5) * 0.6;
      const pz = craterPos.z + Math.sin(ang) * ringRadius + (Math.random() - 0.5) * 0.6;
      const py = collapseHeight + (Math.random() - 0.5) * 0.8;

      pyroPool.emit(px, py, pz, vx, vy, vz, 5.5 + Math.random() * 4.0, 1.0, 0.55, 0.15, 2.2 + Math.random() * 1.4);
      if (Math.random() < 0.45) {
        pyroSurgePool.emit(px, py + 0.8, pz, vx * 0.65, 1.8 + Math.random() * 3.5, vz * 0.65, 6.0 + Math.random() * 4.0, 0.65, 0.40, 0.28, 3.8 + Math.random() * 2.5);
      }
    }
  }

  function spawnSteam(intensity) {
    const isEyjaIceMelt = getActiveEruption() === 'eyja2010' && state.timeline >= 0.14 && state.timeline <= 0.35;
    const chance = isEyjaIceMelt ? 0.95 : (intensity * 0.55 + 0.15);
    if (Math.random() > chance) return;
    const count = isEyjaIceMelt ? 4 : 2;
    for (let k = 0; k < count; k++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = isEyjaIceMelt ? (0.4 + Math.random() * 1.8) : 0.85;
      steamPool.emit(
        Math.cos(ang) * rad, craterPos.y - 0.25, Math.sin(ang) * rad,
        Math.cos(ang) * 0.6, 3.0 + Math.random() * 2.8, Math.sin(ang) * 0.6,
        4.8 + Math.random() * 2.8, 0.88, 0.90, 0.94,
        isEyjaIceMelt ? (2.4 + Math.random() * 1.5) : (1.8 + Math.random() * 1.2)
      );
    }
  }

  function spawnSecondaryVentPuff(vent, intensity) {
    if (Math.random() > intensity * 0.5 + 0.12) return;
    const vx = vent.normalizedX * 8.5;
    const vz = Math.sin(vent.normalizedX * 9.7) * 1.5;
    const vy = fastGroundAt(vx, vz) + 0.15;
    const spd = 3.0 + intensity * 4.0;

    ashPool.emit(
      vx + (Math.random() - 0.5) * 0.35, vy, vz + (Math.random() - 0.5) * 0.35,
      (Math.random() - 0.5) * 0.7, spd, (Math.random() - 0.5) * 0.7,
      3.2 + Math.random() * 2.2, 0.90, 0.88, 0.85, 2.0 + Math.random() * 1.0
    );

    if (Math.random() < 0.45) {
      steamPool.emit(
        vx, vy, vz,
        (Math.random() - 0.5) * 0.5, 4.0 + Math.random() * 2.2, (Math.random() - 0.5) * 0.5,
        3.6 + Math.random() * 2.4, 0.90, 0.92, 0.96, 2.2 + Math.random() * 1.0
      );
    }
  }

  function spawnLava(intensity) {
    if (!lavaFlow || intensity < 0.025) return;
    const fluidity = 1 - state.viscosity / 100;
    const count = Math.max(1, Math.round(2 + intensity * (4 + fluidity * 6)));
    for (let n = 0; n < count; n++) {
      const ang = Math.random() * Math.PI * 2;
      const radius = 0.08 + Math.random() * 0.42;
      const x = Math.cos(ang) * radius;
      const z = Math.sin(ang) * radius;
      const slope = getSlopeDir(x, z);
      const radial = 0.35 + Math.random() * 0.9;
      const speed = (0.45 + fluidity * 1.8) * (0.7 + Math.random() * 0.6);
      const fountain = intensity * (0.7 + Math.random() * 2.4) * (0.45 + fluidity * 0.7);
      lavaFlow.emit({
        x, z, y: fastGroundAt(x, z) + 0.14,
        vx: slope.x * speed + Math.cos(ang) * radial * intensity,
        vy: fountain,
        vz: slope.z * speed + Math.sin(ang) * radial * intensity,
        life: 3.5 + fluidity * 4.5 + Math.random() * 2.5,
        size: 0.11 + Math.random() * (0.07 + fluidity * 0.1),
        temperature: 0.82 + Math.random() * 0.18,
      });
    }
  }

  let simTimeRef = 0;

  function tickAsh(i, t, pool, dt) {
    const px = pool.pos[i * 3];
    const py = pool.pos[i * 3 + 1];
    const pz = pool.pos[i * 3 + 2];
    const altitude = Math.max(0, py - craterPos.y);
    const colNorm = state.column / 45;
    const targetColumnH = Math.max(2.0, colNorm * 22.0);
    const nblH = targetColumnH * 0.74;

    let buoyancy;
    if (altitude < nblH) {
      const buoyantFrac = 1.0 - (altitude / nblH);
      buoyancy = 8.5 * Math.pow(buoyantFrac, 0.75) - GRAVITY * 0.15;
    } else {
      const overshoot = (altitude - nblH) / (targetColumnH * 0.28 + 0.1);
      buoyancy = -GRAVITY * (0.8 + overshoot * 1.5);
    }
    if (t > 0.55 && altitude > targetColumnH * 0.4) {
      buoyancy -= GRAVITY * 0.45 * (t - 0.55);
    }
    pool.vel[i * 3 + 1] += buoyancy * dt;

    const turbScale = 0.18;
    const nx = fbmNoise(py * turbScale - simTimeRef * 0.65, pz * turbScale, 2) - 0.5;
    const ny = fbmNoise(pz * turbScale - simTimeRef * 0.65, px * turbScale, 2) - 0.5;
    const nz = fbmNoise(px * turbScale - simTimeRef * 0.65, py * turbScale, 2) - 0.5;
    const turbAmp = 4.2 + (t * 5.5);
    pool.vel[i * 3] += nx * turbAmp * dt;
    pool.vel[i * 3 + 1] += ny * (turbAmp * 0.4) * dt;
    pool.vel[i * 3 + 2] += nz * turbAmp * dt;

    if (altitude > targetColumnH * 0.60) {
      const dx = px - craterPos.x;
      const dz = pz - craterPos.z;
      const dist = Math.hypot(dx, dz) + 0.01;
      const radialSpeed = (4.8 + colNorm * 6.5) / Math.max(1.0, Math.sqrt(dist));
      pool.vel[i * 3] += (dx / dist) * radialSpeed * dt;
      pool.vel[i * 3 + 2] += (dz / dist) * radialSpeed * dt;
    }

    const drag = 1.0 - 0.38 * dt;
    pool.vel[i * 3] *= drag;
    pool.vel[i * 3 + 1] *= drag;
    pool.vel[i * 3 + 2] *= drag;

    const windFactor = Math.min(2.8, Math.max(0.1, altitude / 4.8));
    pool.vel[i * 3] += wind.x * windFactor * 3.2 * dt;
    pool.vel[i * 3 + 2] += wind.z * windFactor * 3.2 * dt;

    pool.pos[i * 3] += pool.vel[i * 3] * dt;
    pool.pos[i * 3 + 1] += pool.vel[i * 3 + 1] * dt;
    pool.pos[i * 3 + 2] += pool.vel[i * 3 + 2] * dt;

    const ashTint = lerp(0.85, 1.25, Math.min(1.0, altitude / (targetColumnH * 0.8 + 0.1)));
    pool.col[i * 3] = ashTint * 1.02;
    pool.col[i * 3 + 1] = ashTint * 0.98;
    pool.col[i * 3 + 2] = ashTint * 0.94;

    pool.sz[i] += (2.5 + colNorm * 3.8) * dt;
    if (pool.sz[i] > 26.0) pool.sz[i] = 26.0;
  }

  function tickBomb(i, t, pool, dt) {
    pool.vel[i * 3 + 1] -= GRAVITY * 2.2 * dt;
    pool.vel[i * 3] *= (1.0 - 0.15 * dt);
    pool.vel[i * 3 + 2] *= (1.0 - 0.15 * dt);

    pool.pos[i * 3] += pool.vel[i * 3] * dt;
    pool.pos[i * 3 + 1] += pool.vel[i * 3 + 1] * dt;
    pool.pos[i * 3 + 2] += pool.vel[i * 3 + 2] * dt;

    const gx = pool.pos[i * 3];
    const gz = pool.pos[i * 3 + 2];
    const ground = fastGroundAt(gx, gz) + 0.08;
    if (pool.pos[i * 3 + 1] <= ground) {
      pool.pos[i * 3 + 1] = ground;
      pool.vel[i * 3 + 1] = Math.abs(pool.vel[i * 3 + 1]) * 0.25;
      const slope = getSlopeDir(gx, gz);
      pool.vel[i * 3] += slope.x * GRAVITY * 0.8 * dt;
      pool.vel[i * 3 + 2] += slope.z * GRAVITY * 0.8 * dt;
    }

    const heat = Math.max(0, 1.0 - t * 1.35);
    pool.col[i * 3] = 1.0;
    pool.col[i * 3 + 1] = heat * 0.85;
    pool.col[i * 3 + 2] = heat * heat * 0.25;
    pool.sz[i] = lerp(0.85, 0.35, t);
  }

  function tickPyroBasal(i, t, pool, dt) {
    const gx = pool.pos[i * 3];
    const gz = pool.pos[i * 3 + 2];
    const ground = fastGroundAt(gx, gz) + 0.12;
    const distToGround = pool.pos[i * 3 + 1] - ground;

    if (distToGround <= 0.28) {
      pool.pos[i * 3 + 1] = ground;
      pool.vel[i * 3 + 1] *= 0.08;

      const slope = getSlopeDir(gx, gz);
      const slopeMag = getTerrainSlope(gx, gz);
      const gravAcc = GRAVITY * (2.8 + slopeMag * 2.2);
      pool.vel[i * 3] += slope.x * gravAcc * dt;
      pool.vel[i * 3 + 2] += slope.z * gravAcc * dt;

      const eps = 0.35;
      const vx = pool.vel[i * 3];
      const vz = pool.vel[i * 3 + 2];
      const vLen = Math.hypot(vx, vz) || 1e-4;
      const normX = -vz / vLen;
      const normZ = vx / vLen;
      const hL = fastGroundAt(gx + normX * eps, gz + normZ * eps);
      const hR = fastGroundAt(gx - normX * eps, gz - normZ * eps);
      const valleyCrossSlope = (hR - hL) / (eps * 2.0);
      pool.vel[i * 3] += normX * valleyCrossSlope * GRAVITY * 1.4 * dt;
      pool.vel[i * 3 + 2] += normZ * valleyCrossSlope * GRAVITY * 1.4 * dt;

      const fluidFriction = Math.max(0.12, 0.32 - (state.pyro / 100) * 0.14);
      const drag = Math.max(0.0, 1.0 - fluidFriction * dt);
      pool.vel[i * 3] *= drag;
      pool.vel[i * 3 + 2] *= drag;

      if (Math.random() < 0.20 && t > 0.05 && t < 0.80) {
        pyroSurgePool.emit(
          gx, ground + 0.25, gz,
          pool.vel[i * 3] * 0.45 + (Math.random() - 0.5) * 1.5,
          3.2 + Math.random() * 4.0,
          pool.vel[i * 3 + 2] * 0.45 + (Math.random() - 0.5) * 1.5,
          5.2 + Math.random() * 3.5, pool.col[i * 3] * 0.7, 0.32, 0.22, 3.2 + Math.random() * 2.0
        );
      }

      onPdcImpact(gx, gz, vLen);
    } else {
      pool.vel[i * 3 + 1] -= GRAVITY * 1.8 * dt;
      pool.vel[i * 3] *= (1.0 - 0.12 * dt);
      pool.vel[i * 3 + 2] *= (1.0 - 0.12 * dt);
    }

    pool.pos[i * 3] += pool.vel[i * 3] * dt;
    pool.pos[i * 3 + 1] += pool.vel[i * 3 + 1] * dt;
    pool.pos[i * 3 + 2] += pool.vel[i * 3 + 2] * dt;

    const heat = Math.max(0.0, 1.0 - Math.pow(t, 0.65) * 1.25);
    pool.col[i * 3] = heat;
    pool.col[i * 3 + 1] = lerp(0.20, 0.45, 1.0 - heat);
    pool.col[i * 3 + 2] = lerp(0.12, 0.38, 1.0 - heat);

    pool.sz[i] += (3.2 + state.pyro / 22) * dt;
    if (pool.sz[i] > 20.0) pool.sz[i] = 20.0;
  }

  function tickPyroSurge(i, t, pool, dt) {
    const gx = pool.pos[i * 3];
    const gz = pool.pos[i * 3 + 2];
    const ground = fastGroundAt(gx, gz) + 0.2;

    const buoyancy = (4.8 * Math.max(0.0, 1.0 - t * 0.85)) + (t < 0.25 ? 2.5 : 0.0);
    pool.vel[i * 3 + 1] += buoyancy * dt;
    pool.vel[i * 3] += ((Math.random() - 0.5) * 3.8 + wind.x * 2.0) * dt;
    pool.vel[i * 3 + 2] += ((Math.random() - 0.5) * 3.8 + wind.z * 2.0) * dt;

    const drag = Math.max(0.0, 1.0 - 0.28 * dt);
    pool.vel[i * 3] *= drag;
    pool.vel[i * 3 + 1] *= Math.max(0.0, 1.0 - 0.16 * dt);
    pool.vel[i * 3 + 2] *= drag;

    pool.pos[i * 3] += pool.vel[i * 3] * dt;
    pool.pos[i * 3 + 1] += pool.vel[i * 3 + 1] * dt;
    pool.pos[i * 3 + 2] += pool.vel[i * 3 + 2] * dt;

    if (pool.pos[i * 3 + 1] < ground) {
      pool.pos[i * 3 + 1] = ground;
      pool.vel[i * 3 + 1] = Math.max(0.0, pool.vel[i * 3 + 1]) + 1.2;
    }

    pool.sz[i] += (4.5 + (1.0 - t) * 6.0) * dt;
    if (pool.sz[i] > 38.0) pool.sz[i] = 38.0;

    const surgeHeat = Math.max(0.0, (1.0 - t * 2.4) * 0.6);
    pool.col[i * 3] = surgeHeat;
    pool.col[i * 3 + 1] = lerp(0.24, 0.42, t);
    pool.col[i * 3 + 2] = lerp(0.20, 0.38, t);
  }

  function tickSteam(i, t, pool, dt) {
    pool.vel[i * 3 + 1] += (9.5 - t * 4.0) * dt;
    pool.vel[i * 3] += (Math.random() - 0.5) * 1.8 * dt + wind.x * 2.5 * dt;
    pool.vel[i * 3 + 2] += (Math.random() - 0.5) * 1.8 * dt + wind.z * 2.5 * dt;

    const drag = 1.0 - 0.4 * dt;
    pool.vel[i * 3] *= drag;
    pool.vel[i * 3 + 1] *= drag;
    pool.vel[i * 3 + 2] *= drag;

    pool.pos[i * 3] += pool.vel[i * 3] * dt;
    pool.pos[i * 3 + 1] += pool.vel[i * 3 + 1] * dt;
    pool.pos[i * 3 + 2] += pool.vel[i * 3 + 2] * dt;

    pool.sz[i] += 2.2 * dt;
    if (pool.sz[i] > 18.0) pool.sz[i] = 18.0;

    const fade = Math.min(1.0, t * 4.0) * Math.max(0.0, 1.0 - t * 1.2);
    const c = 0.88 * fade + 0.6 * (1.0 - fade);
    pool.col[i * 3] = pool.col[i * 3 + 1] = pool.col[i * 3 + 2] = c;
  }

  function hasActiveActivity() {
    if (state.intensity > 0 || lightningDuration > 0) return true;
    if (!assetsReady) return false;
    return (
      ashPool.activeCount > 0 ||
      bombPool.activeCount > 0 ||
      pyroPool.activeCount > 0 ||
      pyroSurgePool.activeCount > 0 ||
      steamPool.activeCount > 0 ||
      (lavaFlow && lavaFlow.particles.length > 0) ||
      (lavaDeposit && lavaDeposit.mesh.visible) ||
      (plumeCore && plumeCore.mesh.visible)
    );
  }

  function step(dt, simTime) {
    simTimeRef = simTime;
    const i = state.intensity / 100;
    if (i > 0.02 && !assetsReady) {
      ensureAssets();
    }

    if (assetsReady) {
      spawnAcc += dt;
      const tickRate = 0.04;
      if (spawnAcc >= tickRate) {
        spawnAcc = 0;
        const pi = state.pyro / 100;
        if (i > 0.02) {
          spawnLava(i);
          spawnAsh(i, state.column);
          spawnBomb(i);
          spawnSteam(i);
          if (pi > 0.1) spawnPyroclastic(pi, i);
          const customVents = getCustomVents();
          if (state.mode === 'exploration' && customVents.length > 0) {
            for (const vent of customVents) {
              if (Math.abs(vent.normalizedX) > 0.15) {
                spawnSecondaryVentPuff(vent, i);
              }
            }
          }
        }
      }

      ashPool.update(dt, tickAsh);
      bombPool.update(dt, tickBomb);
      pyroPool.update(dt, tickPyroBasal);
      pyroSurgePool.update(dt, tickPyroSurge);
      steamPool.update(dt, tickSteam);
      lavaFlow?.update(dt);
      syncLavaParticles();

      if (state.intensity > 0 || lavaDeposit.mesh.visible) {
        lavaField.fluidity = 1 - state.viscosity / 100;
        lavaField.supply = i;
        if (lavaField.update(dt)) syncLavaField();
      }
      lavaDeposit.uniforms.time.value = simTime;
    }

    if (lightningDuration > 0) {
      lightningDuration -= dt;
      lightningMat.opacity = Math.max(0.0, lightningDuration / 0.12);
      lightningLight.intensity = (lightningDuration / 0.12) * (10.0 + i * 12.0);
      if (lightningDuration <= 0) {
        lightningMat.opacity = 0.0;
        lightningLight.intensity = 0.0;
        lightningMesh.visible = false;
      }
    } else if (state.intensity >= 45 && state.column >= 10) {
      lightningTimer += dt;
      const lightningInterval = Math.max(0.35, 3.2 - i * 1.8 - (state.column / 45) * 1.2);
      if (lightningTimer >= lightningInterval) {
        lightningTimer = 0;
        if (Math.random() < 0.75) triggerVolcanicLightning();
      }
    }
  }

  function syncLighting({ sunDir, sunColor, ambientColor, glowVal, simTime }) {
    if (!assetsReady) return;
    for (const pool of [ashPool, bombPool, pyroPool, pyroSurgePool, steamPool]) {
      if (!pool || !pool.pts.visible) continue;
      const u = pool.mat.uniforms;
      u.sunDir.value.copy(sunDir);
      u.sunColor.value.copy(sunColor);
      u.ambientColor.value.copy(ambientColor);
      u.lavaGlow.value = glowVal;
      u.craterPos.value.copy(craterPos);
      u.time.value = simTime;
    }
    if (lavaRenderMat && lavaRenderPoints && lavaRenderPoints.visible) {
      lavaRenderMat.uniforms.sunDir.value.copy(sunDir);
      lavaRenderMat.uniforms.lavaGlow.value = glowVal;
      lavaRenderMat.uniforms.craterPos.value.copy(craterPos);
    }
    if (plumeCore) {
      const visible = state.intensity > 1 && state.column > 0.5;
      plumeCore.mesh.visible = visible;
      if (visible) {
        const colNorm = state.column / 45;
        const intNorm = state.intensity / 100;
        const plumeH = Math.max(1.0, colNorm * 22.0);
        const ventR = 0.35 + intNorm * 0.55;
        const umbrellaR = Math.max(1.2, colNorm * 14.5 * Math.pow(intNorm, 0.45));
        const u = plumeCore.mat.uniforms;
        u.craterPos.value.copy(craterPos);
        u.plumeHeight.value = plumeH;
        u.ventRadius.value = ventR;
        u.umbrellaRadius.value = umbrellaR;
        u.intensity.value = intNorm;
        u.time.value = simTime;
        u.wind.value.set(wind.x, wind.z);
        u.sunDir.value.copy(sunDir);
        u.sunColor.value.copy(sunColor);
        u.ambientColor.value.copy(ambientColor);
        u.lavaGlow.value = glowVal;
      }
    }
  }

  return {
    ensureAssets,
    rebuildLavaStreams,
    resetLavaField,
    resetPdcField,
    step,
    syncLighting,
    hasActiveActivity,
  };
}
