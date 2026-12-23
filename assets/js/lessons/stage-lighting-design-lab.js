import { THREE, OrbitControls, GLTFLoader } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

(function () {
  'use strict';

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rgbStr(r, g, b) { return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')'; }

  function hsvToRgb(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function rgbToHsv(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    if (d > 1e-4) {
      if (max === rn) h = 60 * (((gn - bn) / d) % 6);
      else if (max === gn) h = 60 * ((bn - rn) / d + 2);
      else h = 60 * ((rn - gn) / d + 4);
    }
    if (h < 0) h += 360;
    return { h: h, s: max === 0 ? 0 : d / max, v: max };
  }

  /* ═══════════════════════════════════════════════════════════════
     14-CHANNEL THEATRICAL RIG (7 GROUPS)
  ═══════════════════════════════════════════════════════════════ */
  const GROUPS = [
    { id: 'front',   label: 'Front',      ch: ['01', '02', '03'] },
    { id: 'high',    label: 'High Sides', ch: ['11', '12'] },
    { id: 'side',    label: 'Side Booms', ch: ['21', '22'] },
    { id: 'back',    label: 'Backlight',  ch: ['31', '32'] },
    { id: 'special', label: 'Specials',   ch: ['41', '42'] },
    { id: 'cyc',     label: 'Cyclorama',  ch: ['51', '52'] },
    { id: 'foot',    label: 'Footlight',  ch: ['61'] }
  ];

  const CHANNELS = [
    { ch: '01', name: 'Front SR',       group: 'Front',      dmx: '001–004', pos: [-4.0, 5.2, 6.2],  target: [0, 1.3, 0.2],  angle: 0.44, penumbra: 0.65, power: 68,  shadow: true,  goboCapable: false, r: 255, g: 198, b: 130, int: 18, on: true,  gobo: 'open' },
    { ch: '02', name: 'Front C',        group: 'Front',      dmx: '005–008', pos: [0.0,  5.5, 6.8],  target: [0, 1.3, 0.2],  angle: 0.56, penumbra: 0.72, power: 62,  shadow: false, goboCapable: false, r: 255, g: 240, b: 220, int: 0,  on: false, gobo: 'open' },
    { ch: '03', name: 'Front SL',       group: 'Front',      dmx: '009–012', pos: [4.0,  5.2, 6.2],  target: [0, 1.3, 0.2],  angle: 0.44, penumbra: 0.65, power: 68,  shadow: true,  goboCapable: false, r: 150, g: 198, b: 255, int: 16, on: true,  gobo: 'open' },
    { ch: '11', name: 'High Side SL',   group: 'High Sides', dmx: '013–016', pos: [5.0,  4.4, 0.4],  target: [0, 1.2, 0.2],  angle: 0.52, penumbra: 0.55, power: 65,  shadow: false, goboCapable: true,  r: 85,  g: 155, b: 255, int: 35, on: true,  gobo: 'open' },
    { ch: '12', name: 'High Side SR',   group: 'High Sides', dmx: '017–020', pos: [-5.0, 4.4, 0.4],  target: [0, 1.2, 0.2],  angle: 0.52, penumbra: 0.55, power: 65,  shadow: false, goboCapable: true,  r: 255, g: 175, b: 95,  int: 0,  on: false, gobo: 'open' },
    { ch: '21', name: 'Boom SL',        group: 'Side Booms', dmx: '021–024', pos: [5.2,  1.6, 0.5],  target: [0, 1.1, 0.2],  angle: 0.54, penumbra: 0.68, power: 62,  shadow: false, goboCapable: false, r: 70,  g: 160, b: 255, int: 0,  on: false, gobo: 'open' },
    { ch: '22', name: 'Boom SR',        group: 'Side Booms', dmx: '025–028', pos: [-5.2, 1.6, 0.5],  target: [0, 1.1, 0.2],  angle: 0.54, penumbra: 0.68, power: 68,  shadow: false, goboCapable: false, r: 255, g: 205, b: 42,  int: 88, on: true,  gobo: 'open' },
    { ch: '31', name: 'Back C Rim',     group: 'Backlight',  dmx: '029–032', pos: [0.0,  4.9, -2.5], target: [0, 0.9, 0.6],  angle: 0.50, penumbra: 0.50, power: 78,  shadow: true,  goboCapable: false, r: 255, g: 238, b: 195, int: 82, on: true,  gobo: 'open' },
    { ch: '32', name: 'Back Wash',      group: 'Backlight',  dmx: '033–036', pos: [0.0,  4.8, -3.1], target: [0, 0.6, 0.0],  angle: 0.78, penumbra: 0.75, power: 58,  shadow: false, goboCapable: false, r: 120, g: 155, b: 255, int: 25, on: true,  gobo: 'open' },
    { ch: '41', name: 'Center Special', group: 'Specials',   dmx: '037–040', pos: [0.0,  5.6, 2.2],  target: [0, 0.0, 0.3],  angle: 0.30, penumbra: 0.35, power: 76,  shadow: true,  goboCapable: true,  r: 255, g: 238, b: 160, int: 92, on: true,  gobo: 'open' },
    { ch: '42', name: 'Gobo Breakup',   group: 'Specials',   dmx: '041–044', pos: [-1.4, 5.4, 1.4],  target: [0, 0.0, 0.1],  angle: 0.78, penumbra: 0.22, power: 92,  shadow: false, goboCapable: true,  r: 85,  g: 170, b: 255, int: 82, on: true,  gobo: 'geometric' },
    { ch: '51', name: 'Cyc Top',        group: 'Cyclorama',  dmx: '045–048', isCyc: true,                                                                                   r: 25,  g: 52,  b: 255, int: 88, on: true,  gobo: 'open' },
    { ch: '52', name: 'Cyc Bottom',     group: 'Cyclorama',  dmx: '049–052', isCyc: true,                                                                                   r: 20,  g: 42,  b: 225, int: 74, on: true,  gobo: 'open' },
    { ch: '61', name: 'Footlight',      group: 'Footlight',  dmx: '053–056', pos: [0.0,  0.18, 2.8], target: [0, 1.5, 0.2],  angle: 0.72, penumbra: 0.85, power: 36,  shadow: false, goboCapable: false, r: 255, g: 210, b: 160, int: 0,  on: false, gobo: 'open' }
  ];

  const CH_MAP = new Map(CHANNELS.map(function (c, idx) { return [c.ch, idx]; }));

  const GELS = [
    { code: '3200K', name: 'Open Warm', r: 255, g: 232, b: 202 },
    { code: '5600K', name: 'Daylight',  r: 236, g: 245, b: 255 },
    { code: 'R02',   name: 'Amber',     r: 255, g: 196, b: 125 },
    { code: 'R05',   name: 'Rose',      r: 255, g: 188, b: 188 },
    { code: 'R26',   name: 'Red',       r: 255, g: 48,  b: 38  },
    { code: 'R33',   name: 'Pink',      r: 255, g: 120, b: 188 },
    { code: 'R54',   name: 'Lavender',  r: 188, g: 150, b: 255 },
    { code: 'L201',  name: 'Steel',     r: 148, g: 196, b: 255 },
    { code: 'R80',   name: 'Blue',      r: 44,  g: 98,  b: 255 },
    { code: 'R89',   name: 'Moss',      r: 64,  g: 218, b: 108 }
  ];

  const SKIN_TONES = {
    light:  0xf1c7ad,
    medium: 0xc28a68,
    deep:   0x6d4734
  };

  const COSTUMES = {
    neutral: { label: 'Neutral Cream', hex: 0xd8d2c6, rgb: [0.85, 0.82, 0.78] },
    red:     { label: 'Crimson Jacket',hex: 0xd82224, rgb: [0.88, 0.14, 0.14] },
    blue:    { label: 'Cobalt Coat',   hex: 0x2654d8, rgb: [0.15, 0.33, 0.85] },
    emerald: { label: 'Emerald Tunic', hex: 0x24b64e, rgb: [0.14, 0.72, 0.31] }
  };

  /* Looks use compact map of channel -> [r, g, b, int, on, optionalGobo] */
  const PRESETS = [
    {
      name: 'Sculptural Study', scene: 'sculptures', haze: 30,
      ch: {
        '01':[255,198,130,18,1], '02':[255,240,220,0,0], '03':[150,198,255,16,1],
        '11':[85,155,255,35,1,'open'], '12':[255,175,95,0,0,'open'],
        '21':[70,160,255,0,0], '22':[255,205,42,88,1],
        '31':[255,238,195,82,1], '32':[120,155,255,25,1],
        '41':[255,238,160,92,1,'open'], '42':[85,170,255,82,1,'geometric'],
        '51':[25,52,255,88,1], '52':[20,42,225,74,1], '61':[255,210,160,0,0]
      }
    },
    {
      name: 'Columns & Magenta', scene: 'columns', haze: 35,
      ch: {
        '01':[255,220,185,22,1], '02':[255,240,225,0,0], '03':[140,185,255,24,1],
        '11':[255,195,110,55,1,'open'], '12':[255,180,95,55,1,'open'],
        '21':[95,165,255,35,1], '22':[255,170,70,45,1],
        '31':[255,238,215,78,1], '32':[185,95,255,35,1],
        '41':[255,248,238,98,1,'open'], '42':[95,175,255,90,1,'geometric'],
        '51':[130,18,155,82,1], '52':[225,28,175,88,1], '61':[255,220,185,20,1]
      }
    },
    {
      name: 'Sunrise Arches', scene: 'arches', haze: 25,
      ch: {
        '01':[255,208,145,58,1], '02':[255,225,175,25,1], '03':[210,185,255,38,1],
        '11':[255,185,110,40,1,'open'], '12':[255,165,90,45,1,'open'],
        '21':[255,190,115,35,1], '22':[255,155,80,40,1],
        '31':[255,225,175,75,1], '32':[255,140,85,42,1],
        '41':[255,242,215,90,1,'open'], '42':[255,185,110,0,0,'open'],
        '51':[135,95,255,82,1], '52':[255,135,45,92,1], '61':[255,185,110,52,1]
      }
    },
    {
      name: 'McCandless 45°', haze: 25,
      ch: {
        '01':[255,196,125,86,1], '02':[255,240,220,0,0], '03':[148,196,255,58,1],
        '11':[255,215,170,22,1,'open'], '12':[165,205,255,22,1,'open'],
        '21':[148,196,255,0,0], '22':[255,196,125,0,0],
        '31':[255,240,220,52,1], '32':[90,130,225,28,1],
        '41':[255,232,195,0,0,'open'], '42':[148,196,255,0,0,'open'],
        '51':[38,65,175,62,1], '52':[75,115,215,52,1], '61':[255,225,190,18,1]
      }
    },
    {
      name: 'Dance Side-Light', scene: 'bare', haze: 55,
      ch: {
        '01':[255,220,190,0,0], '02':[255,240,220,0,0], '03':[148,196,255,0,0],
        '11':[70,205,255,48,1,'open'], '12':[255,90,195,48,1,'open'],
        '21':[55,210,255,92,1], '22':[255,85,195,92,1],
        '31':[215,210,255,65,1], '32':[75,55,195,35,1],
        '41':[255,240,220,0,0,'open'], '42':[135,175,255,40,1,'foliage'],
        '51':[28,22,82,52,1], '52':[52,25,120,46,1], '61':[255,220,200,0,0]
      }
    },
    {
      name: 'Pure Silhouette', haze: 45,
      ch: {
        '01':[0,0,0,0,0], '02':[0,0,0,0,0], '03':[0,0,0,0,0],
        '11':[0,0,0,0,0,'open'], '12':[0,0,0,0,0,'open'],
        '21':[0,0,0,0,0], '22':[0,0,0,0,0],
        '31':[255,165,75,95,1], '32':[255,115,45,58,1],
        '41':[0,0,0,0,0,'open'], '42':[0,0,0,0,0,'open'],
        '51':[175,48,25,84,1], '52':[255,135,45,88,1], '61':[0,0,0,0,0]
      }
    },
    {
      name: 'Moonlight Foliage', haze: 45,
      ch: {
        '01':[140,175,255,22,1], '02':[120,155,245,0,0], '03':[95,135,245,32,1],
        '11':[145,185,255,52,1,'foliage'], '12':[105,145,235,38,1,'foliage'],
        '21':[115,165,255,35,1], '22':[85,115,225,18,1],
        '31':[195,220,255,75,1], '32':[75,105,225,40,1],
        '41':[205,225,255,48,1,'open'], '42':[145,185,255,85,1,'foliage'],
        '51':[14,24,78,72,1], '52':[32,58,145,68,1], '61':[140,175,255,0,0]
      }
    },
    {
      name: 'Revolution Crimson', scene: 'arches', haze: 55,
      ch: {
        '01':[255,70,40,86,1], '02':[255,140,80,25,1], '03':[255,125,55,55,1],
        '11':[255,55,35,62,1,'open'], '12':[255,120,45,62,1,'open'],
        '21':[255,48,38,80,1], '22':[255,135,55,75,1],
        '31':[255,210,145,84,1], '32':[255,45,35,65,1],
        '41':[255,215,155,72,1,'open'], '42':[255,65,45,65,1,'window'],
        '51':[95,12,18,86,1], '52':[235,48,28,90,1], '61':[255,95,45,42,1]
      }
    },
    {
      name: 'Pirates Seashore', scene: 'pirates', haze: 28,
      ch: {
        '01':[255,205,135,84,1], '02':[255,235,205,20,1], '03':[148,205,255,60,1],
        '11':[255,210,140,35,1,'open'], '12':[140,200,255,30,1,'open'],
        '21':[135,200,255,28,1], '22':[255,195,120,35,1],
        '31':[255,238,205,65,1], '32':[70,155,245,45,1],
        '41':[255,225,175,55,1,'open'], '42':[125,210,255,40,1,'foliage'],
        '51':[35,125,225,84,1], '52':[115,205,245,78,1], '61':[255,215,165,24,1]
      }
    },
    {
      name: 'Factory Candy Pop', scene: 'arches', haze: 50,
      ch: {
        '01':[255,105,210,72,1], '02':[255,245,225,20,1], '03':[75,245,210,68,1],
        '11':[70,255,175,65,1,'stars'], '12':[255,190,65,65,1,'stars'],
        '21':[75,245,210,72,1], '22':[255,185,60,72,1],
        '31':[210,130,255,82,1], '32':[255,95,210,52,1],
        '41':[255,245,210,85,1,'open'], '42':[255,180,255,88,1,'stars'],
        '51':[95,35,195,86,1], '52':[255,75,185,84,1], '61':[255,220,145,25,1]
      }
    }
  ];

  /* ═══════════════════════════════════════════════════════════════
     STATE
  ═══════════════════════════════════════════════════════════════ */
  const selectedIds = new Set(['41']);
  let primaryCh = '41';
  let soloCh = null;
  let grandMaster = 1;
  let blackout = false;
  let haze = 0.30;
  let liveHaze = haze;
  let sceneId = 'sculptures';
  let camMode = 'audience';
  let skinId = 'medium';
  let costumeId = 'neutral';
  let actorX = 0;
  let goCount = 0;
  let activeDrawer = null;

  const live = CHANNELS.map(function (c) {
    return { r: c.r, g: c.g, b: c.b, amt: c.on ? c.int / 100 : 0, gobo: c.gobo };
  });

  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function effectiveAmt(idx, level) {
    if (blackout) return 0;
    const c = CHANNELS[idx];
    if (soloCh && c.ch !== soloCh) return 0;
    return (level ?? (c.on ? c.int / 100 : 0)) * grandMaster;
  }

  function primaryChannel() {
    return CHANNELS[CH_MAP.get(primaryCh) ?? 9];
  }

  function selectedList() {
    const out = [];
    selectedIds.forEach(function (ch) {
      const idx = CH_MAP.get(ch);
      if (idx !== undefined) out.push(CHANNELS[idx]);
    });
    return out.length ? out : [primaryChannel()];
  }

  /* ═══════════════════════════════════════════════════════════════
     THREE.JS 3D STAGE & RIG SETUP
  ═══════════════════════════════════════════════════════════════ */
  const canvas = document.getElementById('lx-canvas');
  const outer = document.getElementById('lx-outer');
  const boardMode = document.documentElement.hasAttribute('data-classroom-board');

  const threeCtx = createScene(canvas, {
    THREE,
    fov: 38,
    near: 0.2,
    far: 70,
    clearColor: 0x020306,
    maxDpr: boardMode ? 1 : 2
  });
  const { renderer, scene, camera, syncSize } = threeCtx;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 4;
  controls.maxDistance = 18;
  controls.enabled = false;

  const CAM_PRESETS = {
    audience: { pos: [0, 2.25, 9.7],  target: [0, 1.48, -0.4] },
    balcony:  { pos: [0, 5.2, 8.8],   target: [0, 1.05, -0.4] },
    orbit:    { pos: [2.8, 3.1, 8.8], target: [0, 1.35, -0.3] },
    plot:     { pos: [0, 13.8, 0.05], target: [0, 0.0, -0.4] }
  };

  function applyCameraPreset(mode) {
    camMode = mode;
    const p = CAM_PRESETS[mode] || CAM_PRESETS.audience;
    camera.position.set(p.pos[0], p.pos[1], p.pos[2]);
    controls.target.set(p.target[0], p.target[1], p.target[2]);
    controls.enabled = mode === 'orbit';
    controls.update();
    document.querySelectorAll('#cam-btns button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-cam') === mode));
    });
  }

  /* Subtle ambient dark theatrical fill */
  const ambientFill = new THREE.AmbientLight(0x131724, 0.22);
  scene.add(ambientFill);

  /* Stage floor with subtle matte marley boards texture */
  function makeFloorTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#20242c';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      g.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
      g.fillRect(0, y, 512, 31);
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(0, y + 31, 512, 1);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 3);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const floorGeo = new THREE.PlaneGeometry(17, 11);
  const floorMat = new THREE.MeshStandardMaterial({
    map: makeFloorTexture(),
    color: 0xd0d4dc,
    roughness: 0.72,
    metalness: 0.05
  });
  const stageFloor = new THREE.Mesh(floorGeo, floorMat);
  stageFloor.rotation.x = -Math.PI / 2;
  stageFloor.receiveShadow = true;
  scene.add(stageFloor);

  /* Black velour theatre masking (left wing walls, right wing walls, top border) */
  const maskingMat = new THREE.MeshStandardMaterial({ color: 0x050609, roughness: 0.96, metalness: 0 });
  function addMasking(w, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), maskingMat);
    m.position.set(x, y, z);
    scene.add(m);
  }
  addMasking(2.4, 6.2, 10, -7.2, 3.1, 0);
  addMasking(2.4, 6.2, 10,  7.2, 3.1, 0);
  addMasking(15,  1.2, 0.4, 0,   5.6, 3.4);

  /* Upstage Cyclorama Backdrop with dual-zone ShaderMaterial */
  const cycUniforms = {
    uTop: { value: new THREE.Color(0.1, 0.2, 1.0) },
    uBot: { value: new THREE.Color(0.08, 0.16, 0.85) }
  };
  const cycMat = new THREE.ShaderMaterial({
    uniforms: cycUniforms,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: [
      'uniform vec3 uTop;',
      'uniform vec3 uBot;',
      'varying vec2 vUv;',
      'void main(){',
      '  float edgeX = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);',
      '  float edgeY = smoothstep(0.0, 0.04, vUv.y) * smoothstep(1.0, 0.95, vUv.y);',
      '  vec3 col = mix(uBot, uTop, smoothstep(0.08, 0.92, vUv.y));',
      '  gl_FragColor = vec4(col * (0.35 + 0.65 * edgeX * edgeY), 1.0);',
      '}'
    ].join('\n')
  });
  const cycMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 5.2), cycMat);
  cycMesh.position.set(0, 2.65, -4.1);
  scene.add(cycMesh);

  /* Subtle cyc bounce light onto upstage floor */
  const cycBounce = new THREE.PointLight(0x2848ff, 1.5, 9.5, 1.5);
  cycBounce.position.set(0, 1.6, -3.2);
  scene.add(cycBounce);

  /* ═══════════════════════════════════════════════════════════════
     CACHED GOBO TEXTURES (5 PATTERNS)
  ═══════════════════════════════════════════════════════════════ */
  function createGoboTexture(kind) {
    if (kind === 'open') return null;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#000000';
    g.fillRect(0, 0, 256, 256);

    g.save();
    g.beginPath();
    g.arc(128, 128, 118, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = '#ffffff';

    if (kind === 'geometric') {
      for (let i = 0; i < 14; i++) {
        const x = ((i * 59) % 210) + 18;
        const y = ((i * 83) % 210) + 18;
        const sz = 16 + (i % 4) * 9;
        g.save();
        g.translate(x, y);
        g.rotate(i * 0.52);
        g.fillRect(-sz, -sz * 0.35, sz * 2, sz * 0.7);
        g.restore();
      }
      g.fillStyle = '#000000';
      g.fillRect(0, 114, 256, 18);
      g.fillRect(118, 0, 18, 256);
    } else if (kind === 'foliage') {
      for (let i = 0; i < 36; i++) {
        const ang = i * 0.618 * Math.PI * 2;
        const rad = Math.sqrt(i / 36) * 98;
        const x = 128 + Math.cos(ang) * rad;
        const y = 128 + Math.sin(ang) * rad;
        g.beginPath();
        g.ellipse(x, y, 12 + (i % 3) * 5, 7 + (i % 4) * 3, ang, 0, Math.PI * 2);
        g.fill();
      }
    } else if (kind === 'window') {
      g.fillRect(28, 28, 200, 200);
      g.fillStyle = '#000000';
      g.fillRect(118, 0, 20, 256);
      g.fillRect(0, 118, 256, 20);
      g.lineWidth = 24;
      g.strokeStyle = '#000000';
      g.strokeRect(18, 18, 220, 220);
    } else if (kind === 'stars') {
      for (let i = 0; i < 42; i++) {
        const ang = i * 2.399;
        const rad = Math.sqrt((i + 0.5) / 42) * 106;
        const x = 128 + Math.cos(ang) * rad;
        const y = 128 + Math.sin(ang) * rad;
        const r = i % 4 === 0 ? 7.5 : 4.2;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const GOBO_TEXTURES = {
    open: null,
    geometric: createGoboTexture('geometric'),
    foliage: createGoboTexture('foliage'),
    window: createGoboTexture('window'),
    stars: createGoboTexture('stars')
  };

  /* ═══════════════════════════════════════════════════════════════
     BUILD SPOTLIGHTS + VOLUMETRIC HAZE CONES
  ═══════════════════════════════════════════════════════════════ */
  const spotRig = {};
  const shadowSize = boardMode ? 512 : 1024;

  CHANNELS.forEach(function (c, idx) {
    if (c.isCyc) return;
    const light = new THREE.SpotLight(rgbStr(c.r, c.g, c.b), 0, 28, c.angle, c.penumbra, 1.25);
    light.position.set(c.pos[0], c.pos[1], c.pos[2]);
    light.target.position.set(c.target[0], c.target[1], c.target[2]);
    if (c.shadow) {
      light.castShadow = true;
      light.shadow.mapSize.width = shadowSize;
      light.shadow.mapSize.height = shadowSize;
      light.shadow.camera.near = 1.0;
      light.shadow.camera.far = 22;
      light.shadow.bias = -0.0005;
    }
    if (c.goboCapable && c.gobo !== 'open') {
      light.map = GOBO_TEXTURES[c.gobo] || null;
    }
    scene.add(light);
    scene.add(light.target);

    /* Soft volumetric beam cone with smooth edge & longitudinal falloff */
    const dist = light.position.distanceTo(light.target.position);
    const radius = Math.tan(c.angle * 0.70) * dist;
    const coneGeo = new THREE.ConeGeometry(radius, dist, 28, 1, true);
    coneGeo.translate(0, -dist * 0.5, 0);
    coneGeo.rotateX(-Math.PI / 2);
    const coneMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(c.r / 255, c.g / 255, c.b / 255) },
        uAlpha: { value: 0 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vNormalView;',
        'varying vec3 vViewPos;',
        'void main(){',
        '  vUv = uv;',
        '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
        '  vViewPos = -mvPos.xyz;',
        '  vNormalView = normalize(normalMatrix * normal);',
        '  gl_Position = projectionMatrix * mvPos;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColor;',
        'uniform float uAlpha;',
        'varying vec2 vUv;',
        'varying vec3 vNormalView;',
        'varying vec3 vViewPos;',
        'void main(){',
        '  float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 1.7);',
        '  float lengthFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.25, vUv.y);',
        '  gl_FragColor = vec4(uColor, uAlpha * fresnel * lengthFade);',
        '}'
      ].join('\n'),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.copy(light.position);
    cone.lookAt(light.target.position);
    scene.add(cone);

    spotRig[idx] = { light: light, cone: cone, coneMat: coneMat };
  });

  /* ═══════════════════════════════════════════════════════════════
     5 SWITCHABLE 3D SCENERY SETS
  ═══════════════════════════════════════════════════════════════ */
  const sceneryRoot = new THREE.Group();
  scene.add(sceneryRoot);
  const scenerySets = {};

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xb4bac4, roughness: 0.82, metalness: 0.04 });
  const woodMat    = new THREE.MeshStandardMaterial({ color: 0xc2aa88, roughness: 0.80, metalness: 0.02 });
  const stoneMat   = new THREE.MeshStandardMaterial({ color: 0xa6aab0, roughness: 0.88, metalness: 0.05 });

  function makeShadowMesh(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  /* 1. Sculptural Study: Cube, Cone, Cylinder, and Sculpted Open Hand */
  (function buildSculptures() {
    const g = new THREE.Group();
    g.add(makeShadowMesh(new THREE.BoxGeometry(1.45, 1.35, 1.35), plasterMat, -3.55, 0.675, -0.4));
    g.add(makeShadowMesh(new THREE.ConeGeometry(0.82, 2.55, 36), plasterMat, -1.95, 1.275, -0.8));
    g.add(makeShadowMesh(new THREE.CylinderGeometry(0.86, 0.86, 2.05, 36), plasterMat, 3.35, 1.025, -0.2));

    const hand = new THREE.Group();
    hand.position.set(1.75, 0.0, -1.15);
    hand.rotation.y = -0.22;
    const wrist = makeShadowMesh(new THREE.CylinderGeometry(0.42, 0.48, 0.55, 20), plasterMat, 0, 0.275, 0);
    const palm = makeShadowMesh(new THREE.BoxGeometry(1.12, 1.15, 0.34), plasterMat, 0, 1.05, 0);
    hand.add(wrist, palm);

    const fingerSpecs = [
      { x: -0.62, y: 1.05, rz:  0.65, len: 0.85, r: 0.125 },
      { x: -0.42, y: 1.62, rz:  0.16, len: 1.10, r: 0.11  },
      { x: -0.13, y: 1.66, rz:  0.04, len: 1.24, r: 0.115 },
      { x:  0.17, y: 1.64, rz: -0.07, len: 1.14, r: 0.11  },
      { x:  0.44, y: 1.56, rz: -0.20, len: 0.88, r: 0.095 }
    ];
    fingerSpecs.forEach(function (f) {
      const pivot = new THREE.Group();
      pivot.position.set(f.x, f.y, 0);
      pivot.rotation.z = f.rz;
      const seg = makeShadowMesh(new THREE.CapsuleGeometry(f.r, f.len - f.r * 2, 8, 16), plasterMat, 0, f.len * 0.5, 0);
      pivot.add(seg);
      hand.add(pivot);
    });
    g.add(hand);

    scenerySets.sculptures = g;
    sceneryRoot.add(g);
  })();

  /* 2. Classical Columns */
  (function buildColumns() {
    const g = new THREE.Group();
    [[-3.9, -0.4], [-2.2, -1.2], [2.2, -1.2], [3.9, -0.4]].forEach(function (pos) {
      const col = new THREE.Group();
      col.position.set(pos[0], 0, pos[1]);
      col.add(makeShadowMesh(new THREE.BoxGeometry(0.84, 0.28, 0.84), plasterMat, 0, 0.14, 0));
      col.add(makeShadowMesh(new THREE.CylinderGeometry(0.32, 0.36, 0.22, 20), plasterMat, 0, 0.39, 0));
      col.add(makeShadowMesh(new THREE.CylinderGeometry(0.24, 0.29, 3.35, 16), plasterMat, 0, 2.17, 0));
      col.add(makeShadowMesh(new THREE.CylinderGeometry(0.38, 0.26, 0.28, 20), plasterMat, 0, 3.98, 0));
      col.add(makeShadowMesh(new THREE.BoxGeometry(0.84, 0.18, 0.84), plasterMat, 0, 4.21, 0));
      g.add(col);
    });
    g.add(makeShadowMesh(new THREE.BoxGeometry(1.4, 0.42, 0.55), stoneMat, -1.5, 0.21, -0.35));
    g.add(makeShadowMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.92, 20), stoneMat, 1.55, 0.46, -0.25));
    g.visible = false;
    scenerySets.columns = g;
    sceneryRoot.add(g);
  })();

  /* 3. Timber Arches & Furniture */
  (function buildArches() {
    const g = new THREE.Group();
    const wallZ = -2.35;
    [-4.3, -2.05, 2.05, 4.3].forEach(function (px) {
      g.add(makeShadowMesh(new THREE.BoxGeometry(0.34, 3.4, 0.28), woodMat, px, 1.7, wallZ));
    });
    g.add(makeShadowMesh(new THREE.BoxGeometry(9.0, 0.38, 0.30), woodMat, 0, 3.55, wallZ));
    g.add(makeShadowMesh(new THREE.BoxGeometry(4.1, 0.55, 0.26), woodMat, 0, 3.05, wallZ));
    for (let sx = -3.9; sx <= -2.45; sx += 0.24) {
      g.add(makeShadowMesh(new THREE.BoxGeometry(0.06, 2.8, 0.08), woodMat, sx, 1.4, wallZ));
    }
    for (let sx = 2.45; sx <= 3.9; sx += 0.24) {
      g.add(makeShadowMesh(new THREE.BoxGeometry(0.06, 2.8, 0.08), woodMat, sx, 1.4, wallZ));
    }
    function addStool(x, z, h) {
      const s = new THREE.Group();
      s.position.set(x, 0, z);
      s.add(makeShadowMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 16), woodMat, 0, h, 0));
      [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(function (lp) {
        s.add(makeShadowMesh(new THREE.CylinderGeometry(0.028, 0.022, h, 8), woodMat, lp[0], h * 0.5, lp[1]));
      });
      g.add(s);
    }
    addStool(-3.1, -0.4, 0.52);
    addStool(-1.45, -1.2, 0.65);
    addStool(3.15, -0.3, 0.58);
    g.visible = false;
    scenerySets.arches = g;
    sceneryRoot.add(g);
  })();

  /* 4. Pirates Seashore (Cornwall R.C. Rocky Arch) */
  (function buildPirates() {
    const g = new THREE.Group();
    const rockA = makeShadowMesh(new THREE.DodecahedronGeometry(1.15, 0), stoneMat, -2.95, 0.95, -1.2);
    const rockB = makeShadowMesh(new THREE.DodecahedronGeometry(0.95, 0), stoneMat, -1.45, 0.85, -1.2);
    const archTop = makeShadowMesh(new THREE.DodecahedronGeometry(0.85, 0), stoneMat, -2.2, 2.15, -1.2);
    archTop.scale.set(1.5, 0.65, 0.9);
    const crate = makeShadowMesh(new THREE.BoxGeometry(0.85, 0.65, 0.85), woodMat, 2.4, 0.325, -0.8);
    const boulder = makeShadowMesh(new THREE.DodecahedronGeometry(0.62, 0), stoneMat, 3.25, 0.45, -1.1);
    g.add(rockA, rockB, archTop, crate, boulder);
    g.visible = false;
    scenerySets.pirates = g;
    sceneryRoot.add(g);
  })();

  /* 5. Black Box (dance wing legs) */
  (function buildBare() {
    const g = new THREE.Group();
    [-2.4, -0.6, 1.2].forEach(function (z) {
      g.add(makeShadowMesh(new THREE.BoxGeometry(0.15, 4.8, 0.95), maskingMat, -4.9, 2.4, z));
      g.add(makeShadowMesh(new THREE.BoxGeometry(0.15, 4.8, 0.95), maskingMat,  4.9, 2.4, z));
    });
    g.visible = false;
    scenerySets.bare = g;
    sceneryRoot.add(g);
  })();

  function setScenery(id) {
    sceneId = scenerySets[id] ? id : 'sculptures';
    Object.keys(scenerySets).forEach(function (k) {
      scenerySets[k].visible = k === sceneId;
    });
    document.querySelectorAll('#scene-btns button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-scene') === sceneId));
    });
  }

  /* ═══════════════════════════════════════════════════════════════
     TWO 3D PERFORMERS (INSTANT PLACEHOLDERS + quaternius-human.glb)
  ═══════════════════════════════════════════════════════════════ */
  const performersGroup = new THREE.Group();
  performersGroup.position.set(0, 0, 0.32);
  scene.add(performersGroup);

  const skinMat = new THREE.MeshStandardMaterial({ color: SKIN_TONES[skinId], roughness: 0.68, metalness: 0.02 });
  const costumeMat = new THREE.MeshStandardMaterial({ color: COSTUMES[costumeId].hex, roughness: 0.78, metalness: 0.02 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x262933, roughness: 0.85, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x221b18, roughness: 0.88, metalness: 0.02 });

  function buildProceduralPerformer(xOff, heightScale) {
    const p = new THREE.Group();
    p.position.set(xOff, 0, 0);
    p.scale.setScalar(heightScale);
    p.add(makeShadowMesh(new THREE.CylinderGeometry(0.08, 0.065, 0.82, 12), trouserMat, -0.11, 0.41, 0));
    p.add(makeShadowMesh(new THREE.CylinderGeometry(0.08, 0.065, 0.82, 12), trouserMat,  0.11, 0.41, 0));
    p.add(makeShadowMesh(new THREE.CylinderGeometry(0.18, 0.15, 0.62, 16), costumeMat, 0, 1.12, 0));
    p.add(makeShadowMesh(new THREE.CapsuleGeometry(0.055, 0.48, 6, 10), costumeMat, -0.25, 1.08, 0));
    p.add(makeShadowMesh(new THREE.CapsuleGeometry(0.055, 0.48, 6, 10), costumeMat,  0.25, 1.08, 0));
    p.add(makeShadowMesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat, -0.25, 0.77, 0));
    p.add(makeShadowMesh(new THREE.SphereGeometry(0.055, 10, 10), skinMat,  0.25, 0.77, 0));
    p.add(makeShadowMesh(new THREE.CylinderGeometry(0.055, 0.065, 0.14, 12), skinMat, 0, 1.48, 0));
    p.add(makeShadowMesh(new THREE.SphereGeometry(0.13, 16, 16), skinMat, 0, 1.64, 0));
    p.add(makeShadowMesh(new THREE.SphereGeometry(0.135, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat, 0, 1.66, -0.01));
    return p;
  }

  let actorA = buildProceduralPerformer(-0.44, 0.96);
  let actorB = buildProceduralPerformer( 0.44, 1.02);
  performersGroup.add(actorA, actorB);

  const actorVertMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.80, metalness: 0.04 });
  const glbSkinnedMeshes = [];

  function paintActorVertexColors(mesh) {
    const pos = mesh.geometry.attributes.position;
    if (!pos) return;
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const span = Math.max(0.001, maxY - minY);
    const colors = new Float32Array(pos.count * 3);
    const cSkin = new THREE.Color(SKIN_TONES[skinId] || SKIN_TONES.medium);
    const cCostume = new THREE.Color(COSTUMES[costumeId].hex).multiplyScalar(0.75);
    const cTrouser = new THREE.Color(0x232732);
    const cHair = new THREE.Color(0x1f1916);
    const cShoe = new THREE.Color(0x14161b);

    for (let i = 0; i < pos.count; i++) {
      const yf = (pos.getY(i) - minY) / span;
      let col;
      if (yf > 0.935) col = cHair;
      else if (yf > 0.845) col = cSkin;
      else if (yf > 0.495) col = cCostume;
      else if (yf > 0.07) col = cTrouser;
      else col = cShoe;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    mesh.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    mesh.geometry.attributes.color.needsUpdate = true;
  }

  function refreshAllActorColors() {
    glbSkinnedMeshes.forEach(paintActorVertexColors);
  }

  function loadQuaterniusActors() {
    const loader = new GLTFLoader();
    const url = new URL('../../models/animation-studio/quaternius-human.glb', import.meta.url).href;

    function loadOne(xOff, targetH, rotY, onReady) {
      loader.load(url, function (gltf) {
        const root = gltf.scene;
        const bones = {};
        root.traverse(function (child) {
          if (child.isBone) bones[child.name] = child;
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            child.geometry = child.geometry.clone();
            paintActorVertexColors(child);
            glbSkinnedMeshes.push(child);
            child.material = actorVertMat;
          }
        });
        if (bones.LeftArm) bones.LeftArm.rotation.z += 1.15;
        if (bones.RightArm) bones.RightArm.rotation.z -= 1.15;
        if (bones.LeftForeArm) bones.LeftForeArm.rotation.z += 0.14;
        if (bones.RightForeArm) bones.RightForeArm.rotation.z -= 0.14;

        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        if (size.y > 0.01) root.scale.setScalar(targetH / size.y);
        root.updateMatrixWorld(true);
        const fitted = new THREE.Box3().setFromObject(root);
        const center = fitted.getCenter(new THREE.Vector3());
        root.position.x -= center.x;
        root.position.z -= center.z;
        root.position.y -= fitted.min.y;
        root.position.x += xOff;
        root.rotation.y = rotY;
        onReady(root);
      }, undefined, function () { /* Keep procedural performers if offline/blocked */ });
    }

    loadOne(-0.44, 1.72, 0.12, function (model) {
      performersGroup.remove(actorA);
      actorA = model;
      performersGroup.add(actorA);
    });
    loadOne(0.44, 1.82, -0.10, function (model) {
      performersGroup.remove(actorB);
      actorB = model;
      performersGroup.add(actorB);
    });
  }
  loadQuaterniusActors();

  /* ═══════════════════════════════════════════════════════════════
     BOTTOM CIRCULAR CHANNEL BAR + UI SYNC
  ═══════════════════════════════════════════════════════════════ */
  const channelBar = document.getElementById('channel-bar');
  const chButtons = new Map();
  const grpButtons = new Map();

  GROUPS.forEach(function (grp) {
    const box = document.createElement('div');
    box.className = 'lx-ch-group';

    const row = document.createElement('div');
    row.className = 'lx-ch-circles';
    grp.ch.forEach(function (chCode) {
      const c = CHANNELS[CH_MAP.get(chCode)];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lx-ch-btn';
      btn.textContent = chCode;
      btn.title = 'Ch ' + chCode + ' ' + c.name + ' (DMX ' + c.dmx + ')';
      btn.setAttribute('aria-label', 'Channel ' + chCode + ' ' + c.name);
      btn.addEventListener('click', function (e) {
        if (e.shiftKey || e.metaKey || e.ctrlKey) {
          if (selectedIds.has(chCode) && selectedIds.size > 1) selectedIds.delete(chCode);
          else selectedIds.add(chCode);
        } else {
          selectedIds.clear();
          selectedIds.add(chCode);
        }
        primaryCh = chCode;
        syncUI();
      });
      chButtons.set(chCode, btn);
      row.appendChild(btn);
    });

    const gBtn = document.createElement('button');
    gBtn.type = 'button';
    gBtn.className = 'lx-grp-btn';
    gBtn.textContent = grp.label;
    gBtn.title = 'Select all ' + grp.label + ' channels';
    gBtn.addEventListener('click', function () {
      selectedIds.clear();
      grp.ch.forEach(function (chCode) { selectedIds.add(chCode); });
      primaryCh = grp.ch[0];
      syncUI();
    });
    grpButtons.set(grp.id, gBtn);

    box.append(row, gBtn);
    channelBar.appendChild(box);
  });

  const gelGrid = document.getElementById('gel-grid');
  GELS.forEach(function (gel) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gel-btn';
    btn.title = gel.code + ' ' + gel.name;
    btn.innerHTML = '<span class="gel-chip" style="background:' + rgbStr(gel.r, gel.g, gel.b) + '"></span><span>' + gel.code + '</span>';
    btn.addEventListener('click', function () {
      selectedList().forEach(function (c) {
        c.r = gel.r; c.g = gel.g; c.b = gel.b;
        if (!c.on) c.on = true;
        if (c.int === 0) c.int = 75;
      });
      cancelFade();
      syncUI();
    });
    gelGrid.appendChild(btn);
  });

  /* ═══════════════════════════════════════════════════════════════
     2D RAINBOW COLOR PICKER + VERTICAL INTENSITY FADER + GOBOS
  ═══════════════════════════════════════════════════════════════ */
  const wheel = document.getElementById('lx-color-wheel');
  const wCtx = wheel.getContext('2d');
  const vTrack = document.getElementById('lx-vtrack');
  const vFill = document.getElementById('lx-vfill');
  const vThumb = document.getElementById('lx-vthumb');
  const sInt = document.getElementById('s-int');
  const vInt = document.getElementById('v-int');
  const colorTarget = document.getElementById('color-target');
  const selSummary = document.getElementById('sel-summary');
  const mixText = document.getElementById('mix-text');
  const readoutEl = document.getElementById('stage-readout');
  const lookBadge = document.getElementById('look-badge');
  const fadeBar = document.getElementById('fade-bar');

  function paintWheel() {
    const W = wheel.width, H = wheel.height;
    const hGrad = wCtx.createLinearGradient(0, 0, W, 0);
    hGrad.addColorStop(0.00, '#ff0000');
    hGrad.addColorStop(0.17, '#ffff00');
    hGrad.addColorStop(0.33, '#00ff00');
    hGrad.addColorStop(0.50, '#00ffff');
    hGrad.addColorStop(0.67, '#0000ff');
    hGrad.addColorStop(0.83, '#ff00ff');
    hGrad.addColorStop(1.00, '#ff0000');
    wCtx.fillStyle = hGrad;
    wCtx.fillRect(0, 0, W, H);

    const sGrad = wCtx.createLinearGradient(0, 0, 0, H);
    sGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sGrad.addColorStop(1, 'rgba(255,255,255,1)');
    wCtx.fillStyle = sGrad;
    wCtx.fillRect(0, 0, W, H);

    const p = primaryChannel();
    const hsv = rgbToHsv(p.r, p.g, p.b);
    const ix = clamp((hsv.h / 360) * W, 3, W - 3);
    const iy = clamp((1 - hsv.s) * H, 3, H - 3);
    wCtx.strokeStyle = '#000000';
    wCtx.lineWidth = 3;
    wCtx.beginPath(); wCtx.arc(ix, iy, 5, 0, Math.PI * 2); wCtx.stroke();
    wCtx.strokeStyle = '#ffffff';
    wCtx.lineWidth = 1.6;
    wCtx.beginPath(); wCtx.arc(ix, iy, 5, 0, Math.PI * 2); wCtx.stroke();
  }

  function applyWheelAt(clientX, clientY) {
    const rect = wheel.getBoundingClientRect();
    const nx = clamp((clientX - rect.left) / rect.width, 0, 1);
    const ny = clamp((clientY - rect.top) / rect.height, 0, 1);
    const rgb = hsvToRgb(nx * 360, 1 - ny, 1);
    selectedList().forEach(function (c) {
      c.r = rgb[0]; c.g = rgb[1]; c.b = rgb[2];
      if (!c.on) c.on = true;
      if (c.int === 0) c.int = 75;
    });
    wheel.setAttribute('aria-valuenow', String(Math.round(nx * 360)));
    cancelFade();
    syncUI();
  }

  let pickingWheel = false;
  wheel.addEventListener('pointerdown', function (e) {
    pickingWheel = true;
    wheel.setPointerCapture(e.pointerId);
    applyWheelAt(e.clientX, e.clientY);
  });
  wheel.addEventListener('pointermove', function (e) { if (pickingWheel) applyWheelAt(e.clientX, e.clientY); });
  wheel.addEventListener('pointerup', function () { pickingWheel = false; });
  wheel.addEventListener('pointercancel', function () { pickingWheel = false; });

  function applyVerticalInt(clientY) {
    const rect = vTrack.getBoundingClientRect();
    const pct = Math.round(clamp(1 - (clientY - rect.top) / rect.height, 0, 1) * 100);
    selectedList().forEach(function (c) {
      c.int = pct;
      c.on = pct > 0;
    });
    cancelFade();
    syncUI();
  }
  let draggingFader = false;
  vTrack.addEventListener('pointerdown', function (e) {
    draggingFader = true;
    vTrack.setPointerCapture(e.pointerId);
    applyVerticalInt(e.clientY);
  });
  vTrack.addEventListener('pointermove', function (e) { if (draggingFader) applyVerticalInt(e.clientY); });
  vTrack.addEventListener('pointerup', function () { draggingFader = false; });
  vTrack.addEventListener('pointercancel', function () { draggingFader = false; });

  sInt.addEventListener('input', function () {
    const pct = parseInt(sInt.value, 10);
    selectedList().forEach(function (c) {
      c.int = pct;
      c.on = pct > 0;
    });
    cancelFade();
    syncUI();
  });

  document.querySelectorAll('[data-gobo]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const gobo = btn.getAttribute('data-gobo');
      selectedList().forEach(function (c) {
        if (c.goboCapable) {
          c.gobo = gobo;
          if (!c.on) { c.on = true; if (c.int === 0) c.int = 80; }
        }
      });
      if (!selectedList().some(function (c) { return c.goboCapable; })) {
        const gb = CHANNELS[CH_MAP.get('42')];
        gb.gobo = gobo; gb.on = true; if (gb.int === 0) gb.int = 80;
        selectedIds.clear(); selectedIds.add('42'); primaryCh = '42';
      }
      cancelFade();
      syncUI();
    });
  });

  const colorCard = document.getElementById('lx-color-card');
  const gelDrawer = document.getElementById('lx-gel-drawer');
  const gelToggleBtn = document.getElementById('gel-toggle-btn');

  gelToggleBtn.addEventListener('click', function () {
    const open = !gelDrawer.hidden;
    gelDrawer.hidden = open;
    gelToggleBtn.setAttribute('aria-expanded', String(!open));
  });

  document.getElementById('color-close-btn').addEventListener('click', function () {
    colorCard.hidden = true;
    document.getElementById('rail-color').setAttribute('aria-pressed', 'false');
  });

  document.getElementById('onoff-btn').addEventListener('click', function () {
    const targetOn = !primaryChannel().on;
    selectedList().forEach(function (c) { c.on = targetOn; });
    cancelFade();
    syncUI();
  });

  const soloBtn = document.getElementById('solo-btn');
  soloBtn.addEventListener('click', function () {
    soloCh = soloCh === primaryCh ? null : primaryCh;
    syncUI();
  });

  document.getElementById('zero-sel-btn').addEventListener('click', function () {
    selectedList().forEach(function (c) { c.int = 0; c.on = false; });
    cancelFade();
    syncUI();
  });

  /* ═══════════════════════════════════════════════════════════════
     RIGHT-EDGE ICON RAIL & DRAWERS
  ═══════════════════════════════════════════════════════════════ */
  const drawer = document.getElementById('lx-drawer');
  const drawerTitle = document.getElementById('drawer-title');
  const railMap = {
    cues:     { btn: 'rail-cues',     pane: 'drawer-cues',     title: 'Record & View Cues' },
    stage:    { btn: 'rail-stage',    pane: 'drawer-stage',    title: 'Stage Setting & Rig' },
    looks:    { btn: 'rail-looks',    pane: 'drawer-looks',    title: 'Looks & Starter Shows' },
    missions: { btn: 'rail-missions', pane: 'drawer-missions', title: 'Lighting Design Goals' }
  };

  function openDrawer(key) {
    if (activeDrawer === key && !drawer.hidden) {
      closeDrawer();
      return;
    }
    activeDrawer = key;
    drawer.hidden = false;
    colorCard.hidden = true;
    document.getElementById('rail-color').setAttribute('aria-pressed', 'false');
    Object.keys(railMap).forEach(function (k) {
      const m = railMap[k];
      const on = k === key;
      document.getElementById(m.btn).setAttribute('aria-pressed', String(on));
      document.getElementById(m.pane).hidden = !on;
      if (on) drawerTitle.textContent = m.title;
    });
  }

  function closeDrawer() {
    activeDrawer = null;
    drawer.hidden = true;
    Object.keys(railMap).forEach(function (k) {
      document.getElementById(railMap[k].btn).setAttribute('aria-pressed', 'false');
    });
  }

  document.getElementById('drawer-close').addEventListener('click', closeDrawer);
  Object.keys(railMap).forEach(function (k) {
    document.getElementById(railMap[k].btn).addEventListener('click', function () { openDrawer(k); });
  });

  document.getElementById('rail-color').addEventListener('click', function () {
    const show = colorCard.hidden;
    if (show) closeDrawer();
    colorCard.hidden = !show;
    document.getElementById('rail-color').setAttribute('aria-pressed', String(show));
  });

  document.getElementById('rail-release').addEventListener('click', function () {
    soloCh = null;
    blackout = false;
    document.getElementById('rail-dbo').setAttribute('aria-pressed', 'false');
    selectedIds.clear();
    selectedIds.add('41');
    primaryCh = '41';
    syncUI();
  });

  function toggleBlackout() {
    blackout = !blackout;
    document.getElementById('rail-dbo').setAttribute('aria-pressed', String(blackout));
    syncUI();
  }
  document.getElementById('rail-dbo').addEventListener('click', toggleBlackout);

  document.querySelectorAll('#scene-btns button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setScenery(btn.getAttribute('data-scene'));
      updateReadout();
    });
  });

  document.querySelectorAll('#cam-btns button').forEach(function (btn) {
    btn.addEventListener('click', function () { applyCameraPreset(btn.getAttribute('data-cam')); });
  });

  document.querySelectorAll('#skin-btns button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      skinId = btn.getAttribute('data-skin');
      skinMat.color.setHex(SKIN_TONES[skinId] || SKIN_TONES.medium);
      refreshAllActorColors();
      document.querySelectorAll('#skin-btns button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
    });
  });

  const costumeSel = document.getElementById('lx-costume');
  costumeSel.addEventListener('change', function () {
    costumeId = costumeSel.value;
    costumeMat.color.setHex(COSTUMES[costumeId].hex);
    refreshAllActorColors();
    updateReadout();
  });

  const hazeSlider = document.getElementById('s-haze');
  const hazeOut = document.getElementById('v-haze');
  hazeSlider.addEventListener('input', function () {
    haze = parseInt(hazeSlider.value, 10) / 100;
    if (activeFade) activeFade.fromHaze = activeFade.toHaze = haze;
    hazeOut.textContent = hazeSlider.value + '%';
    evaluateMissions();
  });

  const masterSlider = document.getElementById('s-master');
  const masterOut = document.getElementById('v-master');
  masterSlider.addEventListener('input', function () {
    grandMaster = parseInt(masterSlider.value, 10) / 100;
    masterOut.textContent = masterSlider.value + '%';
    syncUI();
  });

  const blockSlider = document.getElementById('s-block');
  const blockOut = document.getElementById('v-block');
  blockSlider.addEventListener('input', function () {
    const val = parseInt(blockSlider.value, 10);
    actorX = val / 100;
    performersGroup.position.x = actorX * 2.85;
    blockOut.textContent = Math.abs(val) < 5 ? 'Center' : (val < 0 ? 'SR ' + Math.abs(val) : 'SL ' + val);
  });

  /* ═══════════════════════════════════════════════════════════════
     UI SYNCHRONIZATION & DIAGNOSTICS
  ═══════════════════════════════════════════════════════════════ */
  function describeColor(r, g, b) {
    if (r + g + b < 40) return '<strong>Black.</strong> Zero light output.';
    const mx = Math.max(r, g, b);
    if (r > 215 && g > 215 && b > 215) return '<strong>Clean white.</strong> Balanced full-spectrum light.';
    if (r === mx && g > r * 0.55 && b < r * 0.58) return '<strong>Warm amber.</strong> Golden sunlight / R02 key.';
    if (b === mx && r < b * 0.72) return '<strong>Cool blue.</strong> Moonlight or rich sky wash.';
    if (r === mx && b > r * 0.6 && g < r * 0.6) return '<strong>Magenta.</strong> Saturated theatrical red + blue.';
    if (g === mx && b > g * 0.6 && r < g * 0.6) return '<strong>Cyan.</strong> Eerie green + blue mix.';
    if (r > 180 && g > 130 && b < 100) return '<strong>Gold.</strong> Additive red + green warmth.';
    if (g === mx) return '<strong>Green.</strong> Saturated emerald / supernatural.';
    if (r === mx) return '<strong>Crimson.</strong> High-tension dramatic red.';
    return '<strong>Custom mix.</strong> Watch skin and scenery shadows.';
  }

  function estimateCostumeEfficiency() {
    const ref = COSTUMES[costumeId].rgb;
    let inR = 0, inG = 0, inB = 0;
    CHANNELS.forEach(function (c, i) {
      if (c.isCyc) return;
      const w = effectiveAmt(i);
      inR += (c.r / 255) * w;
      inG += (c.g / 255) * w;
      inB += (c.b / 255) * w;
    });
    const inLum = 0.299 * inR + 0.587 * inG + 0.114 * inB;
    const outLum = 0.299 * (inR * ref[0]) + 0.587 * (inG * ref[1]) + 0.114 * (inB * ref[2]);
    return { inLum: inLum, ratio: inLum > 0.12 ? outLum / inLum : 1 };
  }

  function updateReadout() {
    const fSR = effectiveAmt(0), fC = effectiveAmt(1), fSL = effectiveAmt(2);
    const sSL = effectiveAmt(5), sSR = effectiveAmt(6), bk = effectiveAmt(7);
    const sp = effectiveAmt(9), gb = effectiveAmt(10);
    const total = CHANNELS.reduce(function (sum, _, idx) { return sum + effectiveAmt(idx); }, 0);
    let msg;

    if (blackout) {
      msg = '<strong>Dead Blackout (B):</strong> All 14 channels cut instantly while console faders hold their levels.';
    } else if (total < 0.04) {
      msg = '<strong>Blackout:</strong> Zero light on stage. Select any circular channel below to bring up a fixture.';
    } else {
      const abs = estimateCostumeEfficiency();
      if (costumeId !== 'neutral' && abs.inLum > 0.28 && abs.ratio < 0.26) {
        msg = '<strong>Color Absorption!</strong> The ' + COSTUMES[costumeId].label + ' absorbs this color spectrum and drops to muddy dark brown.';
      } else if (bk >= 0.45 && (fSR + fC + fSL + sSL + sSR + sp) < 0.14) {
        msg = '<strong>Pure Silhouette:</strong> Upstage backlight carves a rim around the performers and throws shadows forward.';
      } else if ((sSL >= 0.35 || sSR >= 0.35) && (fSR + fC + fSL) < 0.15) {
        msg = '<strong>Sculptural Side-Light:</strong> Wing booms wrap around curved forms and performers without flattening depth.';
      } else if (gb >= 0.45 && CHANNELS[10].gobo !== 'open') {
        msg = '<strong>Gobo Breakup Active:</strong> Textured light paints patterns across the stage floor and scenery.';
      } else if (fSR >= 0.3 && fSL >= 0.3) {
        msg = '<strong>McCandless 45° Balance:</strong> Dual front angles sculpt natural facial relief across both performers.';
      } else {
        msg = '<strong>Stage Picture Live:</strong> Use the circular channel bar below to sculpt groups or individual lights.';
      }
    }
    readoutEl.innerHTML = msg;
    canvas.setAttribute('aria-label', '3D virtual stage (' + sceneId + '). ' + readoutEl.textContent);
  }

  function syncUI() {
    const p = primaryChannel();
    const selCount = selectedIds.size;
    colorTarget.textContent = selCount > 1 ? selCount + ' channels selected' : 'Ch ' + p.ch + ' · ' + p.name;
    selSummary.textContent = selCount > 1
      ? selCount + ' ch selected · ' + p.int + '%'
      : 'Ch ' + p.ch + ' ' + p.name + ' · ' + (p.on ? p.int + '%' : 'OFF');

    sInt.value = p.int;
    vInt.textContent = p.int + '%';
    vFill.style.height = p.int + '%';
    vThumb.style.bottom = p.int + '%';
    vFill.style.background = 'linear-gradient(180deg, ' + rgbStr(p.r, p.g, p.b) + ', #495770)';

    document.getElementById('onoff-btn').textContent = p.on ? 'Turn Off' : 'Turn On';
    soloBtn.setAttribute('aria-pressed', String(soloCh === p.ch));
    mixText.innerHTML = describeColor(p.r, p.g, p.b);

    const activeGobo = p.goboCapable ? p.gobo : CHANNELS[CH_MAP.get('42')].gobo;
    document.querySelectorAll('[data-gobo]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-gobo') === activeGobo));
    });

    CHANNELS.forEach(function (c) {
      const btn = chButtons.get(c.ch);
      if (!btn) return;
      const muted = blackout || (soloCh && soloCh !== c.ch);
      const a = c.on && !muted ? c.int / 100 : 0;
      btn.style.setProperty('--ch-rgb', c.r + ',' + c.g + ',' + c.b);
      btn.style.setProperty('--ch-a', a.toFixed(2));
      btn.classList.toggle('is-selected', selectedIds.has(c.ch));
    });

    GROUPS.forEach(function (grp) {
      const gBtn = grpButtons.get(grp.id);
      if (!gBtn) return;
      const allSel = grp.ch.every(function (id) { return selectedIds.has(id); });
      gBtn.classList.toggle('is-group-selected', allSel);
    });

    paintWheel();
    updateReadout();
    evaluateMissions();
    renderPrintSchedule();
  }

  /* ═══════════════════════════════════════════════════════════════
     LOOK PRESETS & STARTER SHOWS
  ═══════════════════════════════════════════════════════════════ */
  function applyLook(preset) {
    soloCh = null;
    blackout = false;
    document.getElementById('rail-dbo').setAttribute('aria-pressed', 'false');
    CHANNELS.forEach(function (c) {
      const row = preset.ch[c.ch];
      if (!row) return;
      c.r = row[0]; c.g = row[1]; c.b = row[2]; c.int = row[3]; c.on = !!row[4];
      if (row[5] !== undefined) c.gobo = row[5];
    });
    if (preset.scene) setScenery(preset.scene);
    if (typeof preset.haze === 'number') {
      haze = preset.haze / 100;
      hazeSlider.value = String(preset.haze);
      hazeOut.textContent = preset.haze + '%';
    }
    cancelFade();
    lookBadge.textContent = preset.name;
    syncUI();
  }

  const presetGrid = document.getElementById('preset-grid');
  PRESETS.forEach(function (p) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    const rep = p.ch['51'] && p.ch['51'][4] ? p.ch['51'] : p.ch['01'];
    const dot = rep ? rgbStr(rep[0], rep[1], rep[2]) : '#202636';
    btn.innerHTML = '<span class="preset-dot" style="background:' + dot + '"></span><span>' + p.name + '</span>';
    btn.addEventListener('click', function () { applyLook(p); });
    presetGrid.appendChild(btn);
  });

  /* ═══════════════════════════════════════════════════════════════
     CUE STACK, PERSISTENCE & CUE SHEET BRIDGE
  ═══════════════════════════════════════════════════════════════ */
  const CUE_KEY = 'classroomos-lighting-lab-cues-v3';
  const SHEET_KEY = 'classroomos-theatre-cue-sheet-v1';

  let cues = [];
  let liveCue = -1;
  let standbyCue = -1;
  let activeFade = null;

  const cueList = document.getElementById('cue-list');
  const cueGo = document.getElementById('cue-go');
  const cueGoTop = document.getElementById('cue-go-top');
  const cueBack = document.getElementById('cue-back');
  const cueBackTop = document.getElementById('cue-back-top');
  const cueUpdate = document.getElementById('cue-update');
  const cueStatus = document.getElementById('cue-status');
  const fadeInput = document.getElementById('s-fade');
  const sendBtn = document.getElementById('cue-send');
  const sendStatus = document.getElementById('cue-send-status');

  function snapshot() {
    return CHANNELS.map(function (c) {
      return { ch: c.ch, r: c.r, g: c.g, b: c.b, int: c.int, on: c.on, gobo: c.gobo };
    });
  }

  function validCue(c) {
    return c && typeof c.name === 'string' && Number.isInteger(c.lx) && c.lx > 0 && Number.isFinite(c.fade) &&
      Array.isArray(c.snap) && c.snap.length === CHANNELS.length &&
      c.snap.every(function (s) { return s && [s.r, s.g, s.b, s.int].every(Number.isFinite); });
  }

  try {
    const saved = JSON.parse(localStorage.getItem(CUE_KEY));
    if (Array.isArray(saved) && saved.length <= 99 && saved.every(validCue)) {
      cues = saved;
      if (cues.length) standbyCue = 0;
    }
  } catch (e) { /* storage unavailable */ }

  function persist() {
    try { localStorage.setItem(CUE_KEY, JSON.stringify(cues)); } catch (e) { /* ignore */ }
  }

  function nextLx() {
    return cues.reduce(function (m, c) { return Math.max(m, c.lx); }, 0) + 1;
  }

  function readFadeSec() {
    const v = parseFloat(fadeInput.value);
    return Number.isFinite(v) ? clamp(v, 0, 30) : 2.0;
  }

  function saveCurrentCue() {
    const lx = nextLx();
    cues.push({ lx: lx, name: 'Look ' + lx, fade: readFadeSec(), haze: haze, snap: snapshot() });
    if (standbyCue < 0) standbyCue = cues.length - 1;
    renderCues();
  }

  document.getElementById('cue-save').addEventListener('click', saveCurrentCue);
  document.getElementById('cue-save-top').addEventListener('click', saveCurrentCue);

  cueUpdate.addEventListener('click', function () {
    const idx = standbyCue >= 0 ? standbyCue : liveCue;
    if (idx < 0 || !cues[idx]) return;
    cues[idx].snap = snapshot();
    cues[idx].haze = haze;
    cues[idx].fade = readFadeSec();
    renderCues();
    sendStatus.textContent = 'Updated LX ' + cues[idx].lx + ' "' + cues[idx].name + '".';
  });

  function stepBack() {
    if (!cues.length) return;
    standbyCue = standbyCue <= 0 ? cues.length - 1 : standbyCue - 1;
    renderCues();
  }
  cueBack.addEventListener('click', stepBack);
  cueBackTop.addEventListener('click', stepBack);

  function fireCueAt(index) {
    if (index < 0 || !cues[index]) return;
    const target = cues[index];
    goCount += 1;
    soloCh = null;
    if (typeof target.haze === 'number') {
      haze = clamp(target.haze, 0, 1);
      hazeSlider.value = String(Math.round(haze * 100));
      hazeOut.textContent = hazeSlider.value + '%';
    }
    fadeTo(target.snap, target.haze, reduceMotion ? 0 : target.fade * 1000);
    lookBadge.textContent = 'LX ' + target.lx + ' · ' + target.name;
    liveCue = index;
    standbyCue = (index + 1) % cues.length;
    renderCues();
    evaluateMissions();
  }

  cueGo.addEventListener('click', function () { fireCueAt(standbyCue); });
  cueGoTop.addEventListener('click', function () { fireCueAt(standbyCue); });

  function showStandby() {
    const next = cues[standbyCue];
    const label = next ? 'Next  ·  LX ' + next.lx + '  ' + next.name + '  ·  ' + next.fade + ' s'
      : 'Mix a look, then press ＋ Cue to record it.';
    const display = document.getElementById('lx-next');
    display.textContent = display.title = label;
    cueStatus.textContent = next ? label : '';
    cueUpdate.textContent = next ? 'Update LX ' + next.lx : 'Update';
  }

  function renderCues() {
    showStandby();
    persist();
    cueList.innerHTML = '';
    const hasCues = cues.length > 0;
    sendBtn.disabled = !hasCues;
    cueBack.disabled = cues.length < 2;
    cueBackTop.disabled = cues.length < 2;
    cueUpdate.disabled = !hasCues;
    cueGo.disabled = standbyCue < 0;
    cueGoTop.disabled = standbyCue < 0;

    if (!hasCues) {
      cueList.innerHTML = '<p class="cue-empty">No cues yet. Mix a look, then press <strong>＋ Save</strong> or <strong>＋ Cue</strong>.</p>';
      cueStatus.textContent = '';
      renderPrintSchedule();
      evaluateMissions();
      return;
    }

    cues.forEach(function (cue, i) {
      const item = document.createElement('div');
      item.className = 'lx-cue-item' + (i === liveCue ? ' live' : '') + (i === standbyCue ? ' standby' : '');

      const num = document.createElement('span');
      num.className = 'cue-num';
      num.textContent = (i === liveCue ? '● ' : (i === standbyCue ? '▸ ' : '')) + 'LX ' + cue.lx;
      item.appendChild(num);

      const chips = document.createElement('span');
      chips.className = 'cue-chips';
      [0, 6, 9, 11].forEach(function (idx) {
        const s = cue.snap[idx];
        const chip = document.createElement('span');
        chip.className = 'cue-chip';
        chip.style.background = (s && s.on && s.int > 0) ? rgbStr(s.r, s.g, s.b) : '#131924';
        chips.appendChild(chip);
      });
      item.appendChild(chips);

      const nameInput = document.createElement('input');
      nameInput.className = 'cue-name-input';
      nameInput.value = cue.name;
      nameInput.setAttribute('aria-label', 'LX ' + cue.lx + ' name');
      nameInput.addEventListener('change', function () {
        cue.name = nameInput.value.trim() || ('Look ' + cue.lx);
        persist();
        showStandby();
        renderPrintSchedule();
      });
      nameInput.addEventListener('click', function (e) { e.stopPropagation(); });
      item.appendChild(nameInput);

      const fade = document.createElement('input');
      fade.className = 'cue-fade-input';
      fade.type = 'number'; fade.min = '0'; fade.max = '30'; fade.step = '0.5';
      fade.value = cue.fade;
      fade.setAttribute('aria-label', 'LX ' + cue.lx + ' fade seconds');
      fade.addEventListener('change', function () {
        const v = parseFloat(fade.value);
        cue.fade = Number.isFinite(v) ? clamp(v, 0, 30) : cue.fade;
        fade.value = cue.fade;
        persist();
        showStandby();
        renderPrintSchedule();
        evaluateMissions();
      });
      fade.addEventListener('click', function (e) { e.stopPropagation(); });
      item.appendChild(fade);

      const tools = document.createElement('span');
      tools.className = 'cue-row-tools';

      const goOne = document.createElement('button');
      goOne.type = 'button'; goOne.className = 'cue-mini'; goOne.textContent = '▶';
      goOne.setAttribute('aria-label', 'Run LX ' + cue.lx + ' now');
      goOne.addEventListener('click', function (e) { e.stopPropagation(); fireCueAt(i); });

      const del = document.createElement('button');
      del.type = 'button'; del.className = 'cue-mini cue-del'; del.textContent = '✕';
      del.setAttribute('aria-label', 'Delete LX ' + cue.lx);
      del.addEventListener('click', function (e) {
        e.stopPropagation();
        cues.splice(i, 1);
        if (liveCue === i) liveCue = -1; else if (liveCue > i) liveCue -= 1;
        if (standbyCue > i) standbyCue -= 1;
        if (standbyCue >= cues.length) standbyCue = cues.length ? 0 : -1;
        renderCues();
      });

      tools.append(goOne, del);
      item.appendChild(tools);
      item.addEventListener('click', function () { standbyCue = i; renderCues(); });
      cueList.appendChild(item);
    });

    renderPrintSchedule();
    evaluateMissions();
  }

  function presetToSnap(preset) {
    return CHANNELS.map(function (c) {
      const row = preset.ch[c.ch];
      return {
        ch: c.ch,
        r: row ? row[0] : c.r,
        g: row ? row[1] : c.g,
        b: row ? row[2] : c.b,
        int: row ? row[3] : 0,
        on: row ? !!row[4] : false,
        gobo: row && row[5] !== undefined ? row[5] : c.gobo
      };
    });
  }

  function loadStarterShow(list, sceneChoice) {
    cues = list.map(function (entry, idx) {
      return { lx: idx + 1, name: entry.label, fade: entry.fade, haze: entry.haze, snap: entry.snap };
    });
    liveCue = -1;
    standbyCue = 0;
    setScenery(sceneChoice);
    renderCues();
    fireCueAt(0);
    openDrawer('cues');
  }

  document.getElementById('load-show-pirates').addEventListener('click', function () {
    loadStarterShow([
      { label: 'House to Half / Moon',    fade: 4,   haze: 0.35, snap: presetToSnap(PRESETS[6]) },
      { label: 'Rocky Shore Daylight',    fade: 3,   haze: 0.28, snap: presetToSnap(PRESETS[8]) },
      { label: 'Pirate King Special',     fade: 2,   haze: 0.32, snap: presetToSnap(PRESETS[0]) },
      { label: 'Act I Finale Silhouette', fade: 0.5, haze: 0.45, snap: presetToSnap(PRESETS[5]) }
    ], 'pirates');
  });

  document.getElementById('load-show-story').addEventListener('click', function () {
    loadStarterShow([
      { label: 'Carrying the Banner', fade: 4, haze: 0.25, snap: presetToSnap(PRESETS[2]) },
      { label: 'The World Will Know', fade: 1, haze: 0.55, snap: presetToSnap(PRESETS[7]) },
      { label: 'Factory Reveal',      fade: 2, haze: 0.50, snap: presetToSnap(PRESETS[9]) },
      { label: 'Bucket Shack',        fade: 5, haze: 0.45, snap: presetToSnap(PRESETS[6]) }
    ], 'arches');
  });

  document.getElementById('cue-export').addEventListener('click', function () {
    const payload = { version: 3, scene: sceneId, costume: costumeId, skin: skinId, cues: cues };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'stage-lighting-show.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    sendStatus.textContent = 'Saved ' + cues.length + ' cue(s) to stage-lighting-show.json.';
  });

  const importFile = document.getElementById('lx-import-file');
  document.getElementById('cue-import').addEventListener('click', function () { importFile.click(); });
  importFile.addEventListener('change', function () {
    const file = importFile.files && importFile.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(String(reader.result || ''));
        if (data && Array.isArray(data.cues) && data.cues.every(validCue)) {
          cues = data.cues.slice(0, 99);
          liveCue = -1;
          standbyCue = cues.length ? 0 : -1;
          if (data.scene) setScenery(data.scene);
          if (data.costume && COSTUMES[data.costume]) {
            costumeId = data.costume; costumeSel.value = costumeId;
            costumeMat.color.setHex(COSTUMES[costumeId].hex);
          }
          renderCues();
          sendStatus.textContent = 'Loaded ' + cues.length + ' cue(s).';
        } else {
          sendStatus.textContent = 'File format did not match a 14-channel show.';
        }
      } catch (err) {
        sendStatus.textContent = 'Could not parse JSON file.';
      }
      importFile.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('cue-print').addEventListener('click', function () {
    renderPrintSchedule();
    window.print();
  });

  function plainColor(s) {
    return describeColor(s.r, s.g, s.b).replace(/^<strong>([^<]*?)\.?<\/strong>.*$/, '$1');
  }
  function cueAction(cue) {
    const parts = cue.snap.map(function (s, i) {
      return s.on && s.int > 0 ? 'Ch ' + CHANNELS[i].ch + ' ' + plainColor(s).toLowerCase() + ' ' + s.int + '%' : null;
    }).filter(Boolean);
    return cue.name + ': ' + (parts.length ? parts.join(', ') : 'blackout') + '. Fade ' + cue.fade + ' s.';
  }

  sendBtn.addEventListener('click', function () {
    const blankRow = function () { return { id: '', department: 'Audio', location: '', owner: '', standby: '', trigger: '', action: '', notes: '' }; };
    const isBlank = function (c) { return ['id', 'location', 'owner', 'standby', 'trigger', 'action', 'notes'].every(function (f) { return !String(c[f] || '').trim(); }); };
    let sheet;
    try { sheet = JSON.parse(localStorage.getItem(SHEET_KEY)); } catch (e) { sheet = null; }
    if (!sheet || sheet.version !== 1 || !Array.isArray(sheet.cues)) sheet = { version: 1, meta: {}, notes: '', cues: [] };
    sheet.cues = sheet.cues.filter(function (c) { return c && !isBlank(c); });
    let added = 0, updated = 0;
    cues.forEach(function (cue) {
      const id = 'LX ' + cue.lx;
      const row = sheet.cues.find(function (c) { return String(c.id).trim().toUpperCase() === id; });
      if (row) { row.action = cueAction(cue); row.department = 'Lighting'; updated++; return; }
      const r = blankRow();
      r.id = id; r.department = 'Lighting'; r.owner = 'Lighting op'; r.action = cueAction(cue);
      r.notes = 'Sent from 3D Stage Lighting Lab. Add standby and exact script GO trigger.';
      sheet.cues.push(r); added++;
    });
    if (sheet.cues.length > 300) { sendStatus.textContent = 'Cue sheet is full (300 rows).'; return; }
    try {
      localStorage.setItem(SHEET_KEY, JSON.stringify(sheet));
      sendStatus.innerHTML = '';
      sendStatus.append(document.createTextNode((added ? added + ' added' : '') + (added && updated ? ', ' : '') + (updated ? updated + ' updated' : '') + ' · '));
      const a = document.createElement('a');
      a.href = 'theatre-cue-sheets.html#builder';
      a.textContent = 'Open Cue Sheet →';
      sendStatus.appendChild(a);
    } catch (e) {
      sendStatus.textContent = 'Browser storage blocked; print the schedule below instead.';
    }
  });

  function renderPrintSchedule() {
    const instBody = document.getElementById('print-instrument-rows');
    const cueBody = document.getElementById('print-cue-rows');
    if (!instBody || !cueBody) return;
    instBody.innerHTML = CHANNELS.map(function (c) {
      return '<tr><td>' + c.ch + '</td><td>' + c.name + '</td><td>' + c.group + '</td><td>' + c.dmx +
        '</td><td>' + c.r + ', ' + c.g + ', ' + c.b + '</td><td>' + (c.on ? c.int + '%' : 'OFF') + '</td></tr>';
    }).join('');
    cueBody.innerHTML = cues.length
      ? cues.map(function (c) {
          return '<tr><td>LX ' + c.lx + '</td><td>' + c.name.replace(/</g, '&lt;') + '</td><td>' + c.fade + '</td><td>' + cueAction(c).replace(/</g, '&lt;') + '</td></tr>';
        }).join('')
      : '<tr><td colspan="4">No cues programmed yet.</td></tr>';
  }

  /* ═══════════════════════════════════════════════════════════════
     LIVE MISSIONS (5 DESIGN CHALLENGES)
  ═══════════════════════════════════════════════════════════════ */
  const MISSIONS = [
    {
      title: '1. McCandless 45° Sculpt',
      desc: 'Set Ch 01 (Front SR) warm and Ch 03 (Front SL) cool (or vice versa), both ≥ 35%, Master ≥ 50%.',
      test: function () {
        if (blackout || grandMaster < 0.5) return false;
        const c1 = CHANNELS[0], c3 = CHANNELS[2];
        if (!c1.on || !c3.on) return false;
        const wc = (c1.r - c1.b >= 40 && c1.int >= 45) && (c3.b - c3.r >= 25 && c3.int >= 35);
        const cw = (c3.r - c3.b >= 40 && c3.int >= 45) && (c1.b - c1.r >= 25 && c1.int >= 35);
        return wc || cw;
      }
    },
    {
      title: '2. Pure Silhouette',
      desc: 'Cut Fronts (01–03), Booms (21–22), and Special (41) to 0%; drive Back C Rim (31) ≥ 70%.',
      test: function () {
        if (blackout) return false;
        return effectiveAmt(0) < 0.02 && effectiveAmt(1) < 0.02 && effectiveAmt(2) < 0.02 &&
          effectiveAmt(5) < 0.02 && effectiveAmt(6) < 0.02 && effectiveAmt(9) < 0.02 &&
          CHANNELS[7].on && CHANNELS[7].int >= 70;
      }
    },
    {
      title: '3. Dance Side-Light',
      desc: 'Kill Fronts (01–03); light contrasting Boom SL (21) & Boom SR (22) ≥ 55% with Haze ≥ 25%.',
      test: function () {
        if (blackout || haze < 0.25) return false;
        const b1 = CHANNELS[5], b2 = CHANNELS[6];
        const dist = Math.hypot(b1.r - b2.r, b1.g - b2.g, b1.b - b2.b);
        return effectiveAmt(0) < 0.02 && effectiveAmt(1) < 0.02 && effectiveAmt(2) < 0.02 &&
          b1.on && b1.int >= 55 && b2.on && b2.int >= 55 && dist >= 90;
      }
    },
    {
      title: '4. Gobo Storytelling',
      desc: 'Run Ch 41 or 42 ≥ 65% with a gobo pattern while keeping Fronts (01–03) total ≤ 50%.',
      test: function () {
        if (blackout) return false;
        const frontSum = (CHANNELS[0].on ? CHANNELS[0].int : 0) + (CHANNELS[1].on ? CHANNELS[1].int : 0) + (CHANNELS[2].on ? CHANNELS[2].int : 0);
        const goboActive = (CHANNELS[9].on && CHANNELS[9].int >= 65 && CHANNELS[9].gobo !== 'open') ||
                           (CHANNELS[10].on && CHANNELS[10].int >= 65 && CHANNELS[10].gobo !== 'open');
        return goboActive && frontSum <= 50;
      }
    },
    {
      title: '5. Run a 3-Cue Show',
      desc: 'Save ≥ 3 cues (with one ≥ 3 s fade and one ≤ 1 s snap) and fire GO at least twice.',
      test: function () {
        const hasSlow = cues.some(function (c) { return c.fade >= 3; });
        const hasFast = cues.some(function (c) { return c.fade <= 1; });
        return cues.length >= 3 && hasSlow && hasFast && goCount >= 2;
      }
    }
  ];

  const missionListEl = document.getElementById('mission-list');
  const missionPill = document.getElementById('mission-pill');

  function evaluateMissions() {
    let passed = 0;
    missionListEl.innerHTML = '';
    MISSIONS.forEach(function (m) {
      const done = m.test();
      if (done) passed += 1;
      const card = document.createElement('div');
      card.className = 'lx-mission' + (done ? ' is-done' : '');
      card.innerHTML = '<div class="lx-mission-top"><span>' + m.title + '</span><span class="lx-mission-state">' + (done ? '✓ Done' : 'Goal') + '</span></div><p>' + m.desc + '</p>';
      missionListEl.appendChild(card);
    });
    missionPill.textContent = passed + '/' + MISSIONS.length;
  }

  document.getElementById('demo-absorption').addEventListener('click', function () {
    costumeId = 'red';
    costumeSel.value = 'red';
    costumeMat.color.setHex(COSTUMES.red.hex);
    refreshAllActorColors();
    soloCh = null;
    blackout = false;
    document.getElementById('rail-dbo').setAttribute('aria-pressed', 'false');
    CHANNELS.forEach(function (c) { c.int = 0; c.on = false; });
    [0, 2, 9].forEach(function (idx) {
      CHANNELS[idx].r = 32; CHANNELS[idx].g = 235; CHANNELS[idx].b = 65; CHANNELS[idx].int = 88; CHANNELS[idx].on = true;
    });
    CHANNELS[11].r = 18; CHANNELS[11].g = 62; CHANNELS[11].b = 42; CHANNELS[11].int = 48; CHANNELS[11].on = true;
    CHANNELS[12].r = 14; CHANNELS[12].g = 48; CHANNELS[12].b = 34; CHANNELS[12].int = 42; CHANNELS[12].on = true;
    cancelFade();
    lookBadge.textContent = 'Color Absorption Test';
    syncUI();
  });

  /* ═══════════════════════════════════════════════════════════════
     FADE ENGINE & THREE.JS RENDER LOOP
  ═══════════════════════════════════════════════════════════════ */
  const hold = document.getElementById('lx-hold');
  const clock = document.getElementById('lx-clock');
  hold.addEventListener('click', function () {
    if (!activeFade) return;
    const now = performance.now();
    if (activeFade.pausedAt == null) {
      activeFade.pausedAt = now;
      hold.textContent = 'Resume';
    } else {
      activeFade.start += now - activeFade.pausedAt;
      activeFade.pausedAt = null;
      hold.textContent = 'Hold';
    }
  });

  function cancelFade() {
    hold.disabled = true;
    hold.textContent = 'Hold';
    clock.textContent = '';
    activeFade = null;
    fadeBar.hidden = true;
  }

  function fadeTo(snap, targetHaze, ms) {
    cancelFade();
    const from = live.map(function (l) { return { r: l.r, g: l.g, b: l.b, amt: l.amt }; });
    const to = snap.map(function (s) {
      return { r: s.r, g: s.g, b: s.b, amt: s.on ? s.int / 100 : 0 };
    });
    snap.forEach(function (s, i) {
      CHANNELS[i].r = s.r; CHANNELS[i].g = s.g; CHANNELS[i].b = s.b;
      CHANNELS[i].int = s.int; CHANNELS[i].on = s.on;
      if (s.gobo !== undefined) {
        CHANNELS[i].gobo = s.gobo;
        live[i].gobo = s.gobo;
      }
    });
    syncUI();

    if (ms <= 0) {
      cancelFade();
      live.forEach(function (l, i) { l.r = to[i].r; l.g = to[i].g; l.b = to[i].b; l.amt = to[i].amt; });
      if (typeof targetHaze === 'number') liveHaze = targetHaze;
      return;
    }

    activeFade = {
      start: performance.now(),
      ms: ms,
      from: from,
      to: to,
      fromHaze: liveHaze,
      toHaze: typeof targetHaze === 'number' ? targetHaze : liveHaze
    };
    hold.disabled = false;
    fadeBar.hidden = false;
    fadeBar.style.setProperty('--k', '0');
  }

  function stepLiveState(now) {
    if (!activeFade) {
      CHANNELS.forEach(function (c, i) {
        live[i].r = c.r; live[i].g = c.g; live[i].b = c.b;
        live[i].amt = c.on ? c.int / 100 : 0;
        live[i].gobo = c.gobo;
      });
      liveHaze = haze;
      return;
    }
    if (activeFade.pausedAt != null) now = activeFade.pausedAt;
    const t = clamp((now - activeFade.start) / activeFade.ms, 0, 1);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    live.forEach(function (l, i) {
      l.r = lerp(activeFade.from[i].r, activeFade.to[i].r, e);
      l.g = lerp(activeFade.from[i].g, activeFade.to[i].g, e);
      l.b = lerp(activeFade.from[i].b, activeFade.to[i].b, e);
      l.amt = lerp(activeFade.from[i].amt, activeFade.to[i].amt, e);
    });
    liveHaze = lerp(activeFade.fromHaze, activeFade.toHaze, e);
    const remaining = ((1 - t) * activeFade.ms / 1000).toFixed(1) + ' s';
    if (clock.textContent !== remaining) clock.textContent = remaining;
    fadeBar.style.setProperty('--k', t.toFixed(3));
    if (t >= 1) cancelFade();
  }

  function updateThreeLights() {
    CHANNELS.forEach(function (c, idx) {
      const l = live[idx];
      l.output = effectiveAmt(idx, l.amt);
      if (c.isCyc) return;
      const rig = spotRig[idx];
      if (!rig) return;
      const col = rig.light.color.setRGB(l.r / 255, l.g / 255, l.b / 255);
      rig.light.intensity = l.output * c.power;
      if (c.goboCapable) {
        const desiredMap = GOBO_TEXTURES[l.gobo] || null;
        if (rig.light.map !== desiredMap) rig.light.map = desiredMap;
      }
      rig.coneMat.uniforms.uColor.value.copy(col);
      const coneAlpha = clamp(l.output * liveHaze * 0.08, 0, 0.055);
      rig.coneMat.uniforms.uAlpha.value = coneAlpha;
      rig.cone.visible = coneAlpha > 0.002;
    });

    const cycT = live[11], cycB = live[12];
    cycUniforms.uTop.value.setRGB((cycT.r / 255) * cycT.output, (cycT.g / 255) * cycT.output, (cycT.b / 255) * cycT.output);
    cycUniforms.uBot.value.setRGB((cycB.r / 255) * cycB.output, (cycB.g / 255) * cycB.output, (cycB.b / 255) * cycB.output);
    cycBounce.color.setRGB(
      clamp(((cycT.r * cycT.output + cycB.r * cycB.output) * 0.5) / 255, 0, 1),
      clamp(((cycT.g * cycT.output + cycB.g * cycB.output) * 0.5) / 255, 0, 1),
      clamp(((cycT.b * cycT.output + cycB.b * cycB.output) * 0.5) / 255, 0, 1)
    );
    cycBounce.intensity = (cycT.output + cycB.output) * 1.4;
  }

  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target.isContentEditable) return;
    if (e.repeat && !e.key.startsWith('Arrow')) return;
    if (e.code === 'Space' && e.target.closest('button, a, [role="slider"]')) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.code === 'Space' && cues.length) {
      e.preventDefault();
      cueGoTop.click();
    } else if (e.key.toLowerCase() === 'b' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      toggleBlackout();
    } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      soloBtn.click();
    } else if (e.key >= '1' && e.key <= '7') {
      e.preventDefault();
      const grp = GROUPS[parseInt(e.key, 10) - 1];
      if (grp) grpButtons.get(grp.id).click();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      actorX = clamp(actorX - 0.1, -0.85, 0.85);
      performersGroup.position.x = actorX * 2.85;
      blockSlider.value = String(Math.round(actorX * 100));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      actorX = clamp(actorX + 0.1, -0.85, 0.85);
      performersGroup.position.x = actorX * 2.85;
      blockSlider.value = String(Math.round(actorX * 100));
    }
  });

  const ro = new ResizeObserver(function () { syncSize(); });
  ro.observe(outer);
  window.addEventListener('resize', syncSize);
  document.addEventListener('creation-app-resize', syncSize);

  const raf = window.SimKit.raf(canvas);
  function renderFrame(now) {
    raf(renderFrame);
    syncSize();
    stepLiveState(now);
    updateThreeLights();
    if (controls.enabled) controls.update();
    renderer.render(scene, camera);
  }

  applyCameraPreset('audience');
  setScenery('sculptures');
  syncUI();
  renderCues();
  raf(renderFrame);
})();
