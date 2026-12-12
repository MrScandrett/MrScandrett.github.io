import * as THREE from './vendor/three.module.min.js';

/* =====================================================================
   Oddkin: Wild Worlds
   Build a creature, land on a world, and evolve five times by
   befriending, outcompeting, and out-surviving the local species.
   ===================================================================== */

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------
const PLANETS = [
  {
    name: 'Verdara', biome: 'Lush · Gentle', danger: 1, color: '#68b976',
    blurb: 'Rolling meadows and plenty of fruit. Most locals are curious, not hungry.',
    sky: 0x9bd5ca, nightSky: 0x172a3d, fog: 0xb8ddd0, nightFog: 0x1b3140,
    ground: 0x4c985c, accent: 0xd8ef66, water: 0x7fd6c8,
    leaf: [0x5fae55, 0x74c062, 0x4e9a4a, 0x86c95b], trunk: 0x6a4d34, rock: 0x70847b,
    flowers: [0xf9d56e, 0xf58a9d, 0xc9a5ff, 0xffffff], tree: 'round',
    predators: 0.12, hunger: 1, dayLight: 1
  },
  {
    name: 'Emberune', biome: 'Volcanic · Fierce', danger: 3, color: '#e56d43',
    blurb: 'Lava pools scorch the careless and predators hunt in the ash. Fortune favors the bold.',
    sky: 0x8a5249, nightSky: 0x241012, fog: 0x8a544a, nightFog: 0x2a1413,
    ground: 0x6d3923, accent: 0xffa240, water: 0xff5a1f,
    leaf: [0xbd4939, 0xd0643a, 0x9c3a30, 0xe07a3c], trunk: 0x3b2320, rock: 0x57403a,
    flowers: [0xffb347, 0xff7043], tree: 'spire',
    predators: 0.45, hunger: 1.1, dayLight: 0.9, lava: true
  },
  {
    name: 'Lumora', biome: 'Biolume · Strange', danger: 2, color: '#5b70cf',
    blurb: 'Endless twilight. Glowing fungi feed skittish, strange life that startles easily.',
    sky: 0x2b4078, nightSky: 0x0b1030, fog: 0x324b73, nightFog: 0x111a3a,
    ground: 0x31486f, accent: 0x6ff4d0, water: 0x6ff4d0,
    leaf: [0x53d8b5, 0x7ae0ff, 0xb18cff, 0x53d8b5], trunk: 0xcfd6ff, rock: 0x4b5a86,
    flowers: [0x6ff4d0, 0xb18cff, 0x7ae0ff], tree: 'mushroom', glow: true,
    predators: 0.28, hunger: 1, dayLight: 0.55
  },
  {
    name: 'Aridia', biome: 'Desert · Sparse', danger: 2, color: '#dcad5e',
    blurb: 'Blazing dunes where hunger bites fast. The oasis is your lifeline.',
    sky: 0xe8bf82, nightSky: 0x221d3a, fog: 0xd6aa6b, nightFog: 0x2a2440,
    ground: 0xb98542, accent: 0xd5e968, water: 0x5cc3d6,
    leaf: [0x578d4b, 0x6b9e52, 0x4f8045], trunk: 0x8a6a45, rock: 0x9b7548,
    flowers: [0xff8fb1, 0xffd166], tree: 'cactus',
    predators: 0.3, hunger: 1.45, dayLight: 1.05
  }
];

const TRAITS = {
  diet: [['Herbivore', '🌿', 0], ['Omnivore', '🍎', 12], ['Carnivore', '🦷', 18]],
  body: [['Cephalized', '●', 0], ['Fusiform', '⬭', 10], ['Osteoderms', '⬢', 22]],
  mouth: [['Grinding', '◡', 0], ['Keratin Beak', '◇', 8], ['Carnassial', '⋀', 18]],
  legs: [['Plantigrade', '∩', 0], ['Digitigrade', '⟋', 14], ['Saltatorial', '⌁', 18]]
};
const BIOLOGY = {
  diet: ['Herbivores digest plant tissue only, but social species are easier to befriend.', 'Omnivores eat anything, though each meal is a little less efficient.', 'Carnivores gain the most from meat and hit harder, but timid prey flee sooner.'],
  body: ['Cephalization concentrates sensory structures at the anterior end.', 'A fusiform profile reduces drag and supports efficient forward locomotion.', 'Osteoderms are dermal bone plates that trade flexibility and speed for protection.'],
  mouth: ['Broad grinding surfaces process fibrous plant tissue.', 'A keratinized beak shears food without mineralized teeth.', 'Carnassial-like edges concentrate force for slicing animal tissue.'],
  legs: ['Plantigrade feet contact the ground from heel to toe for stability.', 'Digitigrade posture elevates the heel and lengthens effective stride.', 'Saltatorial hindlimbs store and release elastic energy for jumping.']
};
const COLORS = ['#d8ef66', '#ff8b62', '#75ded1', '#a993e9', '#f2d7a0', '#e95d72', '#6fb2ff', '#f5b84b'];
const WILD_COLORS = ['#d8ef66', '#ff8b62', '#75ded1', '#a993e9', '#f2d7a0', '#e95d72', '#8fd46b', '#f5b84b', '#6fb2ff', '#c77dff', '#ffd166', '#4ecdc4'];

const ADAPTATIONS = [
  { id: 'fleet', name: 'Fleet Feet', icon: '⚡', text: '+18% move speed per rank. Longer, springier legs.' },
  { id: 'thorn', name: 'Thorn Hide', icon: '✦', text: 'Take 25% less damage per rank. Grows dorsal thorns.' },
  { id: 'kindred', name: 'Kindred Call', icon: '♫', text: 'Wider harmony window and +1 pack size per rank. Grows a crest.' },
  { id: 'fang', name: 'Apex Jaw', icon: '⚔', text: '+2 bite damage per rank for you and your pack. Grows tusks.' },
  { id: 'senses', name: 'Keen Senses', icon: '◉', text: '+40% radar range per rank. Grows glowing antennae.' },
  { id: 'gut', name: 'Iron Gut', icon: '♨', text: 'Hunger drains 25% slower per rank. Rank 2 digests anything.' }
];
const MAX_RANK = 3;
const MAX_TIER = 5;
const BASE_GENES = 100;
const WORLD_RADIUS = 84;
const NEST_RADIUS = 7;
const DAY_LENGTH = 240;
const SAVE_KEY = 'oddkin-wild-worlds-save-v2';
const TEMPER = {
  curious: { label: 'CURIOUS', mood: 'Curious about you', window: 1.35, hostile: false },
  timid: { label: 'TIMID', mood: 'Skittish, ready to bolt', window: 1.0, hostile: false },
  territorial: { label: 'TERRITORIAL', mood: 'Guarding its ground', window: 0.85, hostile: true },
  predator: { label: 'PREDATOR', mood: 'Sizing you up as prey', window: 0.62, hostile: true }
};

const defaultGenome = () => ({ tail: 0, reach: 1, stride: 1, height: 1, eyes: 0, coat: 0, head: 0, diet: 0, body: 0, mouth: 0, legs: 0, arms: 0, legPairs: 1, spine: 1, width: 1, color: COLORS[0], faceX: 0, faceY: 0 });
const freshAdapt = () => Object.fromEntries(ADAPTATIONS.map((a) => [a.id, 0]));

const state = {
  screen: 'planet', planet: 0, name: 'Pip', genome: defaultGenome(),
  tier: 0, adapt: freshAdapt(), bones: 0, boneGoal: 5,
  health: 100, hunger: 100, clock: DAY_LENGTH * 0.08,
  player: { x: 0, z: 0 }, entities: [], species: [], journal: new Set(),
  stats: { friends: 0, defeats: 0, bones: 0, time: 0 },
  paused: false, creatorMode: 'new', victory: false, keepExploring: false
};

// ---------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------
function seeded(seed) { return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296; }
const pick = (rnd, arr) => arr[Math.floor(rnd() * arr.length)];
const hexNum = (c) => (typeof c === 'string' ? parseInt(c.slice(1), 16) : c);
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const angleDelta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function terrainHeight(x, z) {
  return Math.sin(x * 0.045) * 2 + Math.cos(z * 0.052) * 1.55 + Math.sin((x + z) * 0.025) * 1.2 + Math.sin(Math.hypot(x, z) * 0.07) * 0.65;
}

const geoCache = new Map();
function geo(key, make) {
  let g = geoCache.get(key);
  if (!g) { g = make(); geoCache.set(key, g); }
  return g;
}
const matCache = new Map();
function mat(color, rough = 0.78, emissive = 0, opts = {}) {
  const key = [color, rough, emissive, opts.flat ? 1 : 0, opts.opacity ?? 1, opts.glow ?? 0.6].join('|');
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color, roughness: rough, metalness: 0, emissive, emissiveIntensity: emissive ? opts.glow ?? 0.6 : 0,
      flatShading: !!opts.flat, transparent: (opts.opacity ?? 1) < 1, opacity: opts.opacity ?? 1
    });
    matCache.set(key, m);
  }
  return m;
}
function mesh(g, m, cast = true) {
  const o = new THREE.Mesh(g, m);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
function tm(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
}

/** Batches repeated props into one InstancedMesh per part type. */
class Scatter {
  constructor() { this.sets = new Map(); }
  add(key, geometry, material, matrix, color = 0xffffff, cast = true) {
    let set = this.sets.get(key);
    if (!set) { set = { geometry, material, cast, items: [] }; this.sets.set(key, set); }
    set.items.push({ matrix, color });
  }
  build(parent) {
    for (const set of this.sets.values()) {
      const im = new THREE.InstancedMesh(set.geometry, set.material, set.items.length);
      set.items.forEach((it, i) => { im.setMatrixAt(i, it.matrix); im.setColorAt(i, _c.set(it.color)); });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = set.cast;
      im.receiveShadow = true;
      im.computeBoundingSphere();
      im.userData.dispose = true;
      parent.add(im);
    }
  }
}

// ---------------------------------------------------------------------
// Sound (tiny WebAudio synth — no files)
// ---------------------------------------------------------------------
const audio = { ctx: null, muted: false };
try { audio.muted = localStorage.getItem('oddkin-muted') === '1'; } catch { /* storage blocked */ }
function tone(freq, dur = 0.12, type = 'sine', vol = 0.12, when = 0, slide = 0) {
  if (audio.muted) return;
  try {
    audio.ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    const ctx = audio.ctx, t = ctx.currentTime + when;
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch { /* audio unavailable */ }
}
const sfx = {
  pickup: () => { tone(660, 0.1, 'triangle'); tone(990, 0.14, 'triangle', 0.1, 0.07); },
  eat: () => { tone(320, 0.08, 'square', 0.05); tone(260, 0.1, 'square', 0.05, 0.08); },
  bite: () => tone(220, 0.12, 'sawtooth', 0.07, 0, -120),
  hurt: () => tone(140, 0.25, 'sawtooth', 0.09, 0, -60),
  beat: (n) => tone([523, 659, 784][n] || 784, 0.18, 'sine', 0.14),
  miss: () => tone(160, 0.18, 'square', 0.06, 0, -40),
  friend: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.1, i * 0.08)),
  evolve: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.6, 'sine', 0.08, i * 0.05)),
  discover: () => { tone(880, 0.1, 'sine', 0.07); tone(1320, 0.18, 'sine', 0.06, 0.09); }
};

// ---------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------
function geneLimit() { return BASE_GENES + state.tier * 10; }
function buildCost(g = state.genome) {
  return ['diet', 'body', 'mouth', 'legs'].reduce((sum, t) => sum + TRAITS[t][g[t]][2], 0) + g.arms * 10 + (g.legPairs - 1) * 12;
}
function getStats() {
  const g = state.genome, a = state.adapt;
  return {
    speed: 4 + g.legs * 2 + a.fleet * 2 - (g.body === 2 ? 1 : 0),
    social: 5 + (g.mouth === 0 ? 2 : 0) + (g.diet === 0 ? 1 : 0) + g.arms + a.kindred * 2,
    attack: 2 + g.mouth * 2 + g.body + (g.diet === 2 ? 1 : 0) + a.fang * 2,
    health: 5 + g.body * 2 + (g.legPairs - 1)
  };
}
const maxHealth = () => 60 + getStats().health * 8;
const packMax = () => 3 + state.adapt.kindred;
const radarRange = () => 34 * (1 + state.adapt.senses * 0.4);
const playerScale = () => 0.85 + state.tier * 0.07;
function canEat(kind) {
  const d = state.genome.diet;
  return d === 1 || state.adapt.gut >= 2 || (d === 0 && kind === 'plant') || (d === 2 && kind === 'meat');
}

// ---------------------------------------------------------------------
// Creature model
// ---------------------------------------------------------------------
function mutationsFromAdapt(a) { return { ...a }; }

// Grayscale masks tint the actual torso and the catalog models alike.
const coats = new Map();
function coatMaterial(color, style) {
  if (!style) return mat(color, .62);
  if (!coats.has(style)) {
    const n = 256, pixels = new Uint8Array(n*n*4);
    for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
      const u=x/n, v=y/n;
      const spot = Math.hypot((u*10 + Math.floor(v*6)*.5)%1-.5, v*6%1-.5);
      const stripe = Math.cos(u*TAU*10+1.6*Math.sin(v*12));
      const mask = style===1 ? spot < .26 : style===2 ? stripe > .35 :
        style===3 ? Math.abs(spot-.28)<.055 : style===4 ? Math.sin(28*v+2*Math.cos(8*u*TAU))>0 : v<.48+.06*Math.cos(6*u*TAU);
      const k = mask ? 52 : 255;
      pixels.set([k,k,k,255],4*(x+y*n));
    }
    const map = new THREE.DataTexture(pixels,n,n);
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearMipmapLinearFilter;
    map.generateMipmaps = map.needsUpdate = true;
    coats.set(style,{map, materials:new Map()});
  }
  const {map,materials} = coats.get(style);
  if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,map,roughness:.64}));
  return materials.get(color);
}

// Photograph the real meshes with the preview renderer, without extra WebGL contexts.
function partIcons() {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-2,2,1.55,-1.55,.1,30);
  const key = new THREE.DirectionalLight(0xfff3ce,3);
  key.position.set(-3,6,4);
  scene.add(key,new THREE.HemisphereLight(0xffffff,0x887766,2));
  pv.renderer.setSize(144,112,false);
  for (const b of $$('.trait-btn:not([data-type="diet"]),[data-head],[data-feature]')) {
    const type = b.dataset.type || b.dataset.feature || 'head';
    const g = {...defaultGenome(),color:'#81dec5',[type]:Number(b.dataset.i ?? b.dataset.head)};
    const model = makeCreature(g);
    scene.add(model);
    const [height,zoom,yaw] = ({tail:[1.6,.83,2.05],head:[2.45,1.22,.4],eyes:[1.98,1.9,.18],mouth:[1.46,2,.5],legs:[.6,1.55,1.05],coat:[1.56,1.2,2.22]})[type] || [1.36,.96,.94];
    model.rotation.y = Math.PI+yaw;
    camera.position.set(0,height+.9,9);
    camera.lookAt(0,height,0);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    pv.renderer.render(scene,camera);
    const icon = document.createElement('canvas');
    icon.width=144; icon.height=112;
    icon.getContext('2d').drawImage(pv.renderer.domElement,0,0,144,112);
    b.querySelector('span')?.remove();
    b.prepend(icon);
    scene.remove(model);
  }
}

function initShelves() {
  for (const [feature,names] of Object.entries({tail:['None','Whip','Curl','Plume'],eyes:['Round','Wide','Slit'],coat:['Solid','Spots','Stripes','Rings','Waves','Mantle']})) {
    $('#'+feature+'-options').innerHTML = names.map((name,i) =>
      `<button data-feature="${feature}" data-i="${i}">${name}</button>`).join('');
  }
  $$('[data-feature]').forEach(b => b.onclick = () => {
    state.genome[b.dataset.feature] = +b.dataset.i;
    genomeChanged();
  });
  $$('[data-page]').forEach(b => b.onclick = () => {
    $$('[data-page]').forEach(tab => {
      tab.setAttribute('aria-pressed',String(tab===b));
      $('#'+tab.dataset.page).hidden = tab!==b;
    });
    $('.shelf-scroll').scrollTop=0;
    setSculpt(false);
    updateCreator();
  });
  $('#sculpt').onclick = () => setSculpt(!pv.sculpt);
  for (const key of ['height','reach','stride']) $('#'+key+'-slider').oninput = e => {
    sliderStart ||= snapshot();
    state.genome[key] = +e.target.value/100;
    genomeChanged();
  };
  let dragged;
  $$('.option-grid button,.swatch').forEach(b => {
    b.draggable = true;
    b.ondragstart = e => {
      dragged=b;
      e.dataTransfer.setData('text/plain',b.textContent);
      preview.classList.add('receiving');
    };
    b.ondragend = () => { dragged=null; preview.classList.remove('receiving'); };
  });
  preview.ondragover = e => { if (dragged) e.preventDefault(); };
  preview.ondrop = e => { e.preventDefault(); dragged?.click(); };
}
function setSculpt(on) {
  pv.sculpt=on;
  $('#sculpt').setAttribute('aria-pressed',String(on));
  $('.preview-help').textContent = on ? 'Drag sideways for width · Up for height' : 'Drag to rotate · Drag the face to move it';
}

// Shared, tileable skin grain. Keep the small-scale relief on close-up models.
const skinGrain = (() => {
  const size = 128, samples = new Uint8Array(size*size), rnd = seeded(504);
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    const u=x/size*TAU, v=y/size*TAU;
    const ridges = Math.cos(16*u+1.8*Math.sin(v*8))*Math.cos(12*v);
    samples[y*size+x]=128+54*ridges+54*(rnd()-.5);
  }
  const tex=new THREE.DataTexture(samples,size,size,THREE.RedFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.repeat.set(3,2);
  tex.magFilter=THREE.LinearFilter;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
})();
const surfaceCache = new Map();
function hideMaterial(base, detailed, tinted=false) {
  const key=base.id+'-'+detailed+'-'+tinted;
  if (!surfaceCache.has(key)) {
    const skin=base.clone();
    skin.vertexColors=tinted;
    if (detailed) {
      skin.bumpMap=skinGrain;
      skin.bumpScale=.008;
    }
    surfaceCache.set(key,skin);
  }
  return surfaceCache.get(key);
}

// Weld the lighting across each UV seam without welding texture coordinates.
function smoothRings(geometry, rings, sides) {
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal, n=new THREE.Vector3(), m=new THREE.Vector3();
  for (let row=0;row<=rings;row++) {
    const i=row*(sides+1);
    n.fromBufferAttribute(normals,i).add(m.fromBufferAttribute(normals,i+sides)).normalize();
    if (n.lengthSq()<.01) n.set(0,row===0?1:-1,0);
    for(const j of [i,i+sides]) normals.setXYZ(j,n.x,n.y,n.z);
  }
}

// The upper leg stays attached while the ankle moves in two independent axes.
// Store relative displacements once per leg type, shared across all creatures.
function legFlex(geometry,rings,sides) {
  const rest=geometry.attributes.position;
  const positions=[], normals=[];
  for (const axis of ['travel','lift']) {
    const target=new THREE.BufferGeometry();
    const pos=rest.clone();
    target.setIndex(geometry.index);
    target.setAttribute('position',pos);
    for(let i=0;i<pos.count;i++) {
      const y=rest.getY(i), weight=smoothstep(-y,-.02,.85);
      const knee=Math.exp(-(((y+.35)/.21)**2));
      if(axis==='travel') pos.setZ(i,pos.getZ(i)+.48*weight);
      else {
        pos.setY(i,y+.24*weight);
        pos.setZ(i,pos.getZ(i)-.12*knee);
      }
    }
    smoothRings(target,rings,sides);
    const normal=target.attributes.normal;
    for(let i=0;i<pos.array.length;i++) {
      pos.array[i]-=rest.array[i];
      normal.array[i]-=geometry.attributes.normal.array[i];
    }
    positions.push(pos);
    normals.push(normal);
  }
  geometry.morphTargetsRelative=true;
  geometry.morphAttributes.position=positions;
  geometry.morphAttributes.normal=normals;
}

// Warp a closed UV surface so the painted coat follows the silhouette.
// Cache by anatomy only. Individual proportions are applied on the mesh.
function organicShape(key, shape, segments=24, rows=18) {
  return geo('organic-'+key, () => {
    const geometry = new THREE.SphereGeometry(1,segments,rows);
    const pos = geometry.attributes.position;
    for (let i=0; i<pos.count; i++) {
      pos.setXYZ(i,...shape(pos.getX(i),pos.getY(i),pos.getZ(i)));
    }
    smoothRings(geometry,rows,segments);
    if (key.startsWith('body')) {
      const tint=[];
      for(let i=0;i<pos.count;i++) {
        const back=smoothstep(pos.getY(i),-.65,.85);
        const flank=Math.abs(pos.getX(i));
        const value=1-.33*back-.085*flank;
        tint.push(value,value*(.93+.07*back),value*(.8+.2*back));
      }
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));
    }
    return geometry;
  });
}

// Each station describes a center and radius along a flexible appendage.
function sweep(key, stations) {
  return geo('sweep-'+key, () => {
    const path=new THREE.CatmullRomCurve3(stations.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    const rings=(stations.length-1)*3, sides=10;
    const geometry=new THREE.TubeGeometry(path,rings,1,sides,false);
    const pos=geometry.attributes.position, normal=geometry.attributes.normal;
    const center=new THREE.Vector3();
    for(let i=0;i<=rings;i++) {
      const t=path.getUtoTmapping(i/rings);
      path.getPoint(t,center);
      const s=t*(stations.length-1), j=Math.min(Math.floor(s),stations.length-2);
      const r=lerp(stations[j][3],stations[j+1][3],smoothstep(s-j,0,1));
      for(let k=i*(sides+1); k<(i+1)*(sides+1); k++) {
        pos.setXYZ(k,center.x+r*normal.getX(k),center.y+r*normal.getY(k),center.z+r*normal.getZ(k));
      }
    }
    smoothRings(geometry,rings,sides);
    if (key.startsWith('leg')) legFlex(geometry,rings,sides);
    if (key.startsWith('tail')) {
      // A traveling bend increases toward the tip, with zero motion at the socket.
      const delta=pos.clone();
      for(let i=0;i<pos.count;i++) {
        const u=Math.floor(i/(sides+1))/rings;
        delta.setXYZ(i,.41*u*u,0,0);
      }
      geometry.morphTargetsRelative=true;
      geometry.morphAttributes.position=[delta];
    }
    return geometry;
  });
}

function makeCreature(g, { scale = 1, mut = null, cheapShadows = false } = {}) {
  const root = new THREE.Group();
  const torso = new THREE.Group();
  const rig=new THREE.Group();
  root.add(rig);
  rig.add(torso);
  const color = hexNum(g.color);
  const skin = hideMaterial(mat(color,.62),!cheapShadows);
  const dark = mat(0x173d35, 0.6);
  const white = mat(0xfffdf0, 0.3);
  const pupil = mat(0x102a26, 0.25);
  const accent = mat(new THREE.Color(color).offsetHSL(0.02, -0.08, -0.2).getHex(), 0.7);
  const glow = mat(0xe7ff70, 0.4, 0xe7ff70, { glow: 1.2 });
  const legScale = (g.stride || 1) + (mut?.fleet || 0) * 0.12;
  let lift = (legScale - 1) * 1.05;
  const shadow = (o) => { o.castShadow = !cheapShadows; return o; };

  // Body
  const bodyGeo = organicShape('body'+g.body,(x,y,z)=>{
    const chest = Math.exp(-((y-.44)**2)*7);
    const taper = g.body===1 ? 1-.28*z : g.body===2 ? 1-.15*y : 1-.21*y+.11*chest;
    const arch = g.body===1 ? -.19*z : g.body===2 ? .13*(1-z*z) : -.09*z;
    return [x*taper, y+arch, z*(1-.08*y)-.14*chest];
  },32,24);
  const base = [[1.06,1,1.03],[.81,.89,1.32],[1.18,.95,1.08]][g.body];
  const radiusZ = base[2]*g.spine;
  const body = shadow(mesh(bodyGeo, hideMaterial(coatMaterial(color,g.coat),!cheapShadows,true)));
  body.scale.set(base[0]*g.width,base[1]*(.85+.15*g.spine),radiusZ);
  body.position.y=1.55;
  torso.add(body);

  const cream = mat(new THREE.Color(color).lerp(new THREE.Color(0xffebba),.52).getHex(),.74);
  const belly = mesh(organicShape('bib',(x,y,z)=>[x*(1-.26*y),y,z+.45*y]),cream,false);
  belly.scale.set(body.scale.x*.69,.67,radiusZ*.39);
  belly.position.set(0,1.29,-radiusZ*.65);
  torso.add(belly);

  const ears=[], eyes=[];
  let tail=null;
  if (g.tail) {
    tail=new THREE.Group();
    tail.position.set(0,1.39,radiusZ*.64);
    const curl=g.tail===2;
    const trunk=shadow(mesh(sweep('tail'+g.tail,[
      [0,0,0,.23],[0,-.06,.45,.28],[0,-.12,.84,.19],
      [0,.04,1.2,.14],[0,.34,1.38,.1],
      [0,.62,curl?1.28:1.55,.07],[0,.74,curl ? .99 : 1.76,0]
    ]),skin));
    tail.add(trunk);
    tail.userData.trunk=trunk;
    if (g.tail===3) {
      const fan=mesh(organicShape('plume',(x,y,z)=>[x*(1-y*.45),y,z]),accent);
      fan.position.set(0,.62,1.63);
      fan.scale.set(.33,.56,.12);
      fan.rotation.x=.79;
      tail.add(fan);
      tail.userData.fan=fan;
    }
    torso.add(tail);
  }

  // Cosmetic parts follow the torso through every gait and evolution.
  if (g.head) for (const side of [-1, 1]) {
    const mount = new THREE.Group();
    const rx = body.scale.x;
    mount.position.set(side * rx * 0.48, 1.55 + body.scale.y * 0.72, -radiusZ * 0.22);
    mount.rotation.z = -side * (g.head === 2 ? 1.12 : 0.42);
    const oval = (material, x, y, z, height, depth) => {
      const part = mesh(geo('headOval', () => new THREE.SphereGeometry(1, 16, 12)), material);
      part.scale.set(x, height, depth);
      part.position.set(0, y, z);
      mount.add(part);
      return part;
    };
    if (g.head === 1) {
      oval(skin, .23, .36, 0, .54, .15);
      oval(accent, .145, .42, -.085, .37, .08);
    } else if (g.head === 2) {
      for (const i of [-1, 0, 1]) {
        oval(i ? skin : accent, .16, .33, i * .18, i ? .45 : .54, .15).rotation.x = i * .45;
      }
    } else {
      oval(dark, .045, .34, 0, .56, .045);
      oval(glow, .13, .86, 0, .15, .13);
    }
    ears.push(mount);
    torso.add(mount);
  }

  // Legs
  const limbs = [];
  for (let pair = 0; pair < g.legPairs; pair++) {
    for (const side of [-1, 1]) {
      const limb = new THREE.Group();
      const row = g.legPairs === 1 ? 0 : (pair / (g.legPairs - 1) - 0.5) * 1.15 * g.spine;
      limb.position.set(side * .43 * body.scale.x, 1.08*legScale, row);
      limb.scale.set(side,legScale,1);
      const hop=g.legs===2, runner=g.legs===1;
      const leg=shadow(mesh(sweep('leg'+g.legs,[
        [0,.31,0,0],[.025,.08,0,hop ? .32:.245],
        [hop ? .26:.13,-.32,hop?-.32:-.13,hop ? .255:.18],
        [.19,-.56,runner?.2:hop ? .24:.03,.132],
        [.18,-.8,runner?.16:.02,.108],[.18,-.99,-.045,.15],[.18,-1.025,-.1,0]
      ]),skin));
      const foot=shadow(mesh(organicShape('paw',(x,y,z)=>{
        const toes=Math.cos(x*8)*Math.max(0,-z)**2;
        return [x*(1-.21*z),y<0?y*.64:y+.13*toes,z-.15*toes];
      },24,12),accent));
      foot.scale.set(g.legs===0 ? .32:.23,.155,hop ? .47:.33);
      foot.position.set(.18,-.98,-.14);
      limb.add(leg,foot);
      limb.userData={leg,foot};
      // Hoppers (saltatorial) push off with both legs together; walkers alternate.
      limb.userData.phase = g.legs === 2 ? pair * 0.6 : (side > 0 ? 0 : Math.PI) + pair * Math.PI;
      limbs.push(limb);
      rig.add(limb);
    }
  }

  // Arms
  const arms = [];
  for (let pair = 0; pair < g.arms; pair++) {
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.scale.setScalar(g.reach || 1);
      arm.position.set(side*.78*body.scale.x,1.72+pair*.26,(-.24+pair*.37)*radiusZ);
      arm.scale.x*=side;
      // Splay long arms outward when a short stance leaves little clearance.
      arm.rotation.z=side*(.1+.62*Math.max(0,(g.reach||1)-1)+.54*Math.max(0,1-legScale));
      const bone=shadow(mesh(sweep('forearm',[
        [-.16,.08,0,0],[.04,0,0,.19],[.32,-.17,.06,.154],
        [.45,-.35,.07,.106],[.49,-.53,-.1,.13],[.47,-.66,-.21,.09],[.47,-.73,-.24,0]
      ]),skin));
      const hand=shadow(mesh(organicShape('hand',(x,y,z)=>[x,y+.12*Math.cos(8*x)*Math.min(0,y),z]),accent));
      hand.scale.set(.15,.216,.17);
      hand.position.set(.47,-.74,-.24);
      arm.add(bone,hand);
      arm.userData.phase = side > 0 ? Math.PI : 0;
      arms.push(arm);
      torso.add(arm);
    }
  }

  // Face
  const fx = g.faceX / 105, fy = g.faceY / 100;
  const face = new THREE.Group();
  face.position.set(fx,1.78-fy,-radiusZ*1.03);
  const faceScale=clamp(body.scale.x,.76,1.16);
  face.scale.set(faceScale,1,1);
  torso.add(face);
  const brow=shadow(mesh(organicShape('brow',(x,y,z)=>[x*(1+.16*y),y,z]),skin));
  brow.scale.set(.78,.59,.43);
  brow.position.set(0,.06,.19);
  face.add(brow);
  const muzzle=mesh(organicShape('muzzle',(x,y,z)=>[x,y-.13*x*x,z]),cream);
  muzzle.position.set(0,-.27,-.08);
  muzzle.scale.set(.52,.31,.32);
  face.add(muzzle);
  for (const side of [-1,1]) {
    const socket=new THREE.Group();
    socket.position.set(side*.342,.22,-.16);
    const eyeSize=g.eyes===1?1.17:1;
    socket.scale.setScalar(eyeSize);
    const eye=mesh(geo('eye',()=>new THREE.SphereGeometry(.28,20,14)),white);
    const iris=mesh(geo('iris',()=>new THREE.SphereGeometry(.197,16,12)),accent);
    iris.position.set(-side*.033,0,-.191);
    const dot=mesh(geo('pupil',()=>new THREE.SphereGeometry(.144,16,12)),pupil);
    dot.position.set(-side*.044,0,-.273);
    if(g.eyes===2) dot.scale.set(.48,1.24,1);
    const glint=mesh(geo('glint',()=>new THREE.SphereGeometry(.04,8,6)),white,false);
    glint.position.set(dot.position.x+.035,.063,-.396);
    socket.add(eye,iris,dot,glint);
    eyes.push(socket);
    face.add(socket);
  }
  let jaw;
  if (g.mouth===1) {
    const beak=mesh(organicShape('bill',(x,y,z)=>[x*(1+.6*z),y-.72*z*z,z]),mat(0xffb547));
    beak.position.set(0,-.22,-.39);
    beak.scale.set(.28,.155,.41);
    jaw=beak;
    face.add(beak);
  } else {
    const mouth=mesh(organicShape('smile',(x,y,z)=>[x,y+1.12*x*x,z+.82*x*x]),dark);
    mouth.scale.set(.3,g.mouth===2 ? .115:.045,.067);
    mouth.position.set(0,-.345,-.39);
    jaw=mouth;
    face.add(mouth);
    for(const side of [-1,1]) {
      const nose=mesh(geo('nostril',()=>new THREE.SphereGeometry(.033,8,6)),accent,false);
      nose.position.set(side*.091,-.174,-.379);
      face.add(nose);
      if(g.mouth===2) {
        const tooth=mesh(geo('tooth',()=>new THREE.ConeGeometry(.057,.18,10)),white,false);
        tooth.rotation.x=Math.PI;
        tooth.position.set(side*.154,-.323,-.443);
        face.add(tooth);
      }
    }
  }
  face.traverse(o=>{ if(o.isMesh) o.userData.editPart='face'; });

  // Osteoderm plates
  if (g.body === 2) {
    for (let i = -2; i <= 2; i++) {
      const plate = shadow(mesh(geo('plate', () => new THREE.ConeGeometry(0.13, 0.42, 5)), dark));
      plate.position.set(0, 2.5 - Math.abs(i) * 0.05, i * 0.32 * g.spine);
      torso.add(plate);
    }
  }

  // Evolution mutations
  if (mut) {
    for (let i = 0; i < mut.thorn * 3; i++) {
      const t = (i + 0.5) / (mut.thorn * 3);
      const thorn = mesh(geo('thorn', () => new THREE.ConeGeometry(0.1, 0.55, 5)), accent);
      const a = lerp(-1.1, 1.1, t);
      thorn.position.set(Math.sin(i * 2.4) * 0.35 * g.width, 1.55 + Math.cos(a) * 0.98, Math.sin(a) * radiusZ);
      thorn.rotation.x = a;
      torso.add(thorn);
    }
    if (mut.kindred) {
      for (let i = 0; i < 2 + mut.kindred; i++) {
        const feather = mesh(geo('feather', () => new THREE.ConeGeometry(0.07, 0.8, 4)), mat(0xff8bd1, 0.5, 0x5a1440));
        feather.position.set((i - (1 + mut.kindred) / 2) * 0.18, 2.62, -radiusZ * 0.25);
        feather.rotation.set(-0.35, 0, (i - (1 + mut.kindred) / 2) * 0.35);
        feather.scale.y = 0.8 + mut.kindred * 0.2;
        torso.add(feather);
      }
    }
    if (mut.senses) {
      for (const side of [-1, 1]) {
        const stalk = mesh(geo('stalk', () => new THREE.CylinderGeometry(0.025, 0.035, 0.7, 6)), dark, false);
        stalk.position.set(side * 0.3, 2.65, -radiusZ * 0.55);
        stalk.rotation.set(-0.5, 0, side * -0.4);
        const bulb = mesh(geo('bulb', () => new THREE.SphereGeometry(0.1 + 0.02, 10, 8)), glow, false);
        bulb.position.set(side * 0.44, 2.95, -radiusZ * 0.72);
        bulb.scale.setScalar(0.8 + mut.senses * 0.25);
        torso.add(stalk, bulb);
      }
    }
    if (mut.fang) {
      for (const side of [-1, 1]) {
        const tusk = mesh(geo('tusk', () => new THREE.ConeGeometry(0.08, 0.5, 6)), white);
        tusk.position.set(side*.33,-.415,-.34);
        tusk.rotation.set(-0.6, 0, side * 0.3);
        tusk.scale.setScalar(0.8 + mut.fang * 0.25);
        face.add(tusk);
      }
    }
  }

  const height = g.height || 1;
  torso.scale.y = height;
  lift += .85*(1-height);
  torso.position.y = lift;
  root.scale.setScalar(scale);
  root.userData = { rig, height, jaw, jawY:jaw.scale.y, jawBase:jaw.position.y, bill:g.mouth===1, faceZ:face.position.z, cycle:0, torso, body, limbs, arms, lift, tail, eyes, ears, face, restY:body.scale.y, hop: g.legs === 2 };
  return root;
}

// Pose clips run in simulation time, independent of camera and world heading.
const durations = { eat:1.15, bite:.48, drink:1.65, jump:.94, lay:1.85, fall:1.35, call:.72, hurt:.34 };
function playClip(obj,name,kind='plant') {
  const u=obj.userData;
  u.prop?.removeFromParent();
  u.prop=null;
  if (name==='eat' || name==='drink') {
    u.prop=name==='eat' ? makeFood(kind) :
      mesh(geo('sip',()=>new THREE.SphereGeometry(.08,10,8)),mat(0x8beeff,.18,0x2989bb),false);
    u.prop.visible=false;
    u.face.add(u.prop);
  }
  u.clip={name,elapsed:0};
}
function poseClip(u,dt,run,cycle) {
  const {rig,torso,face,jaw,clip}=u;
  const p=clip ? clamp((clip.elapsed+=dt)/durations[clip.name],0,1) : 0;
  const pulse=(a,b,c)=>smoothstep(p,a,b)*(1-smoothstep(p,b,c));
  const active=name=>clip?.name===name;
  const envelope=smoothstep(p,0,.18)*(1-smoothstep(p,.78,1));
  const chew=active('eat')?envelope*(.5-.5*Math.cos(8*Math.PI*p)):0;
  const sip=active('drink')?envelope:0;
  const swallow=sip*(.5-.5*Math.cos(6*Math.PI*p));
  const snap=active('bite')?pulse(.18,.43,1):0;
  const windup=active('bite')?pulse(0,.17,.39):0;
  const sing=active('call')?envelope:0;
  const lay=active('lay')?envelope:0;
  const fall=active('fall')?smoothstep(p,.08,.65):0;
  const recoil=active('hurt')?pulse(0,.22,1):0;
  const flight=active('jump')?clamp((p-.16)/.65,0,1):0;
  const air=4*flight*(1-flight);
  const squat=active('jump')?pulse(0,.12,.24)+pulse(.72,.84,1):0;
  const open=chew*.75+swallow*.45+sing+(active('bite')?pulse(0,.25,.48):0);
  if (u.prop) {
    u.prop.visible=p<.94;
    const lip=u.bill ? -.83 : -.54;
    if (active('eat')) {
      const lift=smoothstep(p,0,.25);
      u.prop.position.set(0,-.36-.44*(1-lift)-.05*chew,lip-.34*(1-lift));
      u.prop.scale.setScalar(.61*(1-smoothstep(p,.21,.94)));
    } else {
      const drop=(p*5)%1;
      u.prop.position.set(0,-.34-.48*(1-drop),lip);
      u.prop.scale.set(1,1.55,1).multiplyScalar(sip*Math.sin(Math.PI*drop));
    }
    if (!clip || p>=1) { u.prop.removeFromParent(); u.prop=null; }
  }
  u.air=air;
  rig.position.y=air*1.42+fall*.44;
  rig.position.z=.16*windup-.46*snap+.15*recoil;
  rig.rotation.z=fall*1.39;
  rig.rotation.x=air*(flight-.5)*.72;
  torso.position.y-=.24*squat+.28*lay+.24*sip+.12*chew+.22*fall;
  torso.rotation.x=-.14*run-.32*sip-.13*chew-.19*snap+.14*windup+.12*sing+.15*lay+.24*recoil;
  torso.scale.y=u.height*(1-.10*squat-.09*lay-.13*fall+.04*air);
  face.rotation.x+=-.27*sip+.11*swallow-.16*chew+.22*sing+.12*windup;
  face.position.z=u.faceZ-.21*snap-.08*sing;
  jaw.scale.y=u.jawY*(1+(u.bill ? .38:1.05)*open);
  jaw.position.y=u.jawBase-.065*open;
  for(const eye of u.eyes) eye.scale.y*=1-.96*fall-.63*recoil;
  if(u.tail) u.tail.rotation.x-=lay*.88+air*.3;
  for(const a of u.arms) a.rotation.x+=.67*air+.63*snap+.42*chew-.48*run+.45*sing;
  for(const l of u.limbs) {
    const tuck=.48*air+.33*fall;
    l.rotation.x=tuck;
    l.userData.leg.morphTargetInfluences[1]+=.65*tuck;
    l.userData.foot.position.y+=.156*tuck;
  }
  if (p>=1 && !active('fall') && !u.preview) u.clip=null;
}

function makeEgg(g) {
  const egg=mesh(organicShape('egg',(x,y,z)=>[x*(1-.18*y),y,z*(1-.18*y)]),coatMaterial(hexNum(g.color),1));
  egg.scale.set(.32,.46,.32);
  return egg;
}
let brood=null, knockout=null;
function contextAction() {
  const {x,z}=state.player;
  if (!brood && Math.hypot(x,z)<NEST_RADIUS) return 'lay';
  if (!PLANETS[state.planet].lava && Math.hypot(x-27,z+22)<10) return 'drink';
  return '';
}
function nestOrDrink() {
  const action=contextAction();
  if (!action) { toast('Drink at the pond or lay an egg at an empty nest.'); return; }
  if (action==='drink') playerMesh.rotation.y=Math.atan2(state.player.x-27,state.player.z+22);
  playClip(playerMesh,action);
}
function updateBrood(dt,time) {
  const clip=playerMesh.userData.clip;
  if (clip && !clip.done && clip.elapsed>durations[clip.name]*.6) {
    clip.done=true;
    if (clip.name==='drink') {
      state.health=Math.min(maxHealth(),state.health+5);
      particles.burst(state.player.x,playerMesh.position.y+.55,state.player.z,0x8eefff,10,1,2);
      tone(420,.18,'sine',.04,0,270);
      toast('Fresh water · +5 health');
    }
    if (clip.name==='lay' && !brood) {
      const egg=makeEgg(state.genome);
      const x=state.player.x+Math.sin(playerMesh.rotation.y)*1.1;
      const z=state.player.z+Math.cos(playerMesh.rotation.y)*1.1;
      egg.position.set(x,terrainHeight(x,z)+.46,z);
      worldRoot.add(egg);
      brood={egg,age:0,genome:{...state.genome}};
      toast('Your egg will hatch in 12 seconds.');
    }
  }
  if (!brood) return;
  const {egg}=brood;
  brood.age+=dt;
  if (brood.baby) {
    animateCreature(brood.baby,time,0,1.6,true);
    return;
  }
  egg.rotation.z=.25*Math.sin(brood.age*17)*smoothstep(brood.age,8,12);
  if (brood.age<12) return;
  const {x,y,z}=egg.position;
  worldRoot.remove(egg);
  const baby=brood.baby=makeCreature(brood.genome,{scale:.38});
  baby.position.set(x,y-.46,z);
  worldRoot.add(baby);
  playClip(baby,'jump');
  particles.burst(x,y,z,0xffefb5,20,2,2);
  toast('Hatched! Your little Oddkin lives at the nest.');
  tone(660,.22,'sine',.035,0,280);
}

function animateCreature(obj, time, stride, offset = 0, onTerrain = false) {
  const u = obj.userData;
  const t = time + offset;
  const dt=clamp(time-(u.lastTime??time),0,.08);
  u.lastTime=time;
  const run=smoothstep(stride,1,1.6);
  stride=Math.min(stride,1.22);
  u.cycle=(u.cycle+dt*(7+stride*5+3*run)*(u.hop ? .55:1))%TAU;
  const cycle=u.cycle+offset;
  const bounce=.12*run*Math.sin(cycle)**2+(u.hop ? .28*Math.max(0,Math.sin(cycle)) : .055*Math.sin(cycle)**2)*stride;
  const breath=Math.sin(t*2.1);
  u.torso.position.y=u.lift+bounce+breath*.022;
  u.torso.rotation.z=Math.sin(cycle)*.035*stride;
  u.torso.rotation.y=Math.cos(cycle)*.058*stride;
  u.body.scale.y=u.restY*(1+.017*breath);
  u.face.rotation.z=.026*Math.sin(t*1.7)-u.torso.rotation.z*.6;
  u.face.rotation.x=.026*Math.sin(cycle-.4)*stride;
  const blink=Math.min(1,Math.abs((t+1.1)%4.37-.115)/.105);
  for (const eye of u.eyes) eye.scale.y=eye.scale.x*(.07+.93*blink);
  for (const ear of u.ears) ear.rotation.x=.08*Math.sin(t*2.6)+stride*.19*Math.sin(cycle-.5);
  if (u.tail) {
    u.tail.rotation.y=.24*Math.sin(t*3.1)-.32*stride*Math.sin(cycle-.8);
    u.tail.rotation.x=.1*Math.sin(t*2.4);
    const bend=.55*Math.sin(t*3.1-1.35)-.42*stride*Math.sin(cycle-2);
    const {trunk,fan}=u.tail.userData;
    trunk.morphTargetInfluences[0]=bend;
    if(fan) {
      fan.position.x=.32*bend;
      fan.rotation.z=-.32*bend;
    }
  }
  const yaw=obj.rotation.y, sin=Math.sin(yaw), cos=Math.cos(yaw), size=obj.scale.x;
  for(const limb of u.limbs) {
    const {phase,foot,leg}=limb.userData;
    const angle=cycle+phase;
    const swing=Math.max(0,Math.sin(angle));
    const travel=Math.cos(angle)*stride*(u.hop ? .52:1);
    foot.position.z=-.14+.48*travel;
    let ground=0;
    if (onTerrain) {
      const x=limb.position.x+limb.scale.x*foot.position.x, z=limb.position.z+foot.position.z;
      const wx=obj.position.x+size*(cos*x+sin*z), wz=obj.position.z+size*(cos*z-sin*x);
      ground=(terrainHeight(wx,wz)-obj.position.y)/size;
    }
    const stepHeight=ground+(u.hop?bounce:.205*swing*stride)-bounce*.55;
    const rise=clamp(stepHeight/limb.scale.y,-.23,.29);
    // Move the hip slightly when the slope exceeds the knee's bend range.
    const residual=clamp(stepHeight-rise*limb.scale.y,-.12,.12);
    limb.position.y=1.08*limb.scale.y+bounce*.55+residual;
    leg.morphTargetInfluences[0]=travel;
    leg.morphTargetInfluences[1]=rise/.24;
    foot.position.y=-.98+rise;
    foot.rotation.x=-.24*swing*stride*Math.cos(angle);
  }
  for (const a of u.arms) a.rotation.x=Math.cos(cycle+a.userData.phase)*.4*stride+Math.sin(t*1.6)*.06;
  poseClip(u,dt,run,cycle);
}

// ---------------------------------------------------------------------
// Species
// ---------------------------------------------------------------------
const NAME_A = ['Moss', 'Nib', 'Brum', 'Zig', 'Tuff', 'Glim', 'Snor', 'Plum', 'Vex', 'Wob', 'Quill', 'Fen'];
const NAME_B = ['whisk', 'ble', 'snout', 'kin', 'aroo', 'hopper', 'munch', 'ling', 'beak', 'tail', 'fang', 'drift'];

function makeSpecies(planetIndex) {
  const planet = PLANETS[planetIndex];
  const rnd = seeded(1300 + planetIndex * 977);
  const list = [];
  for (let i = 0; i < 6; i++) {
    const temper = i === 0 ? 'curious' : i === 1 ? 'timid' : i === 5 ? 'predator'
      : rnd() < planet.predators ? 'predator' : pick(rnd, ['curious', 'timid', 'territorial']);
    const diet = temper === 'predator' ? 2 : temper === 'timid' ? 0 : Math.floor(rnd() * 2);
    const genome = {
      diet,
      body: temper === 'territorial' ? 2 : Math.floor(rnd() * 3),
      mouth: diet === 2 ? 2 : diet === 0 ? 0 : 1,
      legs: temper === 'timid' ? 1 + Math.floor(rnd() * 2) : Math.floor(rnd() * 3),
      arms: rnd() < 0.3 ? 1 : 0,
      tail: i%4,
      legPairs: rnd() < 0.25 ? 2 : 1,
      spine: 0.8 + rnd() * 0.7,
      width: 0.8 + rnd() * 0.45,
      color: pick(rnd, WILD_COLORS),
      faceX: (rnd() - 0.5) * 20,
      faceY: (rnd() - 0.5) * 16
    };
    const name = NAME_A[(i * 7 + planetIndex * 3 + Math.floor(rnd() * 3)) % NAME_A.length] + NAME_B[(i * 5 + planetIndex) % NAME_B.length];
    list.push({
      id: i, name, genome, temper,
      size: temper === 'predator' ? 0.95 + rnd() * 0.3 : temper === 'territorial' ? 0.85 + rnd() * 0.2 : 0.55 + rnd() * 0.3,
      hp: { curious: 7, timid: 6, territorial: 13, predator: 16 }[temper],
      attack: { curious: 3, timid: 0, territorial: 7, predator: 10 }[temper],
      speed: { curious: 3, timid: 5.2, territorial: 3.6, predator: 4.6 }[temper],
      herds: temper === 'predator' ? 2 : 3,
      herdSize: temper === 'predator' ? [1, 2] : [2, 4]
    });
  }
  return list;
}
function speciesNote(sp) {
  const g = sp.genome;
  const diet = TRAITS.diet[g.diet][0].toLowerCase();
  return `A ${diet} with ${TRAITS.body[g.body][0].toLowerCase()} build and ${TRAITS.legs[g.legs][0].toLowerCase()} legs. ${BIOLOGY.legs[g.legs]}`;
}

// ---------------------------------------------------------------------
// UI: planet select + creator
// ---------------------------------------------------------------------
function initUI() {
  initShelves();
  $('#planet-list').innerHTML = PLANETS.map((p, i) => `
    <button class="planet-option" role="radio" aria-checked="${i === 0}" data-i="${i}">
      <i class="planet-orb" style="background:${p.color}"></i>
      <span><strong>${p.name.toUpperCase()}</strong><small>${p.biome} · <span class="danger-pips" aria-label="Danger ${p.danger} of 3">${'▲'.repeat(p.danger)}</span></small><span class="blurb">${p.blurb}</span></span>
      <b>0${i + 1}</b>
    </button>`).join('');
  $$('.planet-option').forEach((b) => b.addEventListener('click', () => selectPlanet(+b.dataset.i)));

  for (const type of ['diet', 'body', 'mouth', 'legs']) {
    $(`#${type}-options`).innerHTML = TRAITS[type].map((t, i) =>
      `<button class="trait-btn" data-type="${type}" data-i="${i}"><span aria-hidden="true">${t[1]}</span>${t[0]}<small>${t[2] ? `${t[2]} genes` : 'FREE'}</small></button>`).join('');
  }
  $('#color-options').innerHTML = COLORS.map((c, i) => `<button class="swatch" data-i="${i}" style="background:${c}" aria-label="Color ${i + 1}"></button>`).join('');
  $$('.trait-btn').forEach((b) => b.addEventListener('click', () => selectTrait(b.dataset.type, +b.dataset.i)));
  $$('.swatch').forEach((b) => b.addEventListener('click', () => { state.genome.color = COLORS[+b.dataset.i]; genomeChanged(); }));
  $$('[data-head]').forEach(b => b.onclick = () => {
    state.genome.head = +b.dataset.head;
    genomeChanged();
  });
  $('#jump-btn').onclick=()=>interact('jump');
  $('#context-btn').onclick=()=>interact('context');
  $('#motion-preview').onchange=e=>previewMotion(e.target.value);
  $('#walk-test').onclick=()=>previewMotion(pv.action?'':'walk');
  $('#reset-view').onclick = resetView;
  $('#undo-build').onclick = () => {
    const prior = edits.pop();
    if (!prior) return;
    Object.assign(state.genome, prior.genome);
    $('#creature-name').value = prior.name;
    genomeChanged();
  };
  $('.creator-panel').addEventListener('click', e => {
    if (e.target.closest('.trait-btn,.swatch,[data-counter],[data-head],[data-feature],#randomize-btn')) rememberBuild();
  }, true);
  $$('.sculpt-row input').forEach(input => input.addEventListener('change', () => {
    if (sliderStart) rememberBuild(sliderStart);
    sliderStart = null;
  }));
  $('#spine-slider').addEventListener('input', (e) => { sliderStart ||= snapshot(); state.genome.spine = +e.target.value / 100; genomeChanged(); });
  $('#width-slider').addEventListener('input', (e) => { sliderStart ||= snapshot(); state.genome.width = +e.target.value / 100; genomeChanged(); });
  $$('[data-counter]').forEach((b) => b.addEventListener('click', () => changeCounter(b.dataset.counter, +b.dataset.delta)));
  $('#randomize-btn').addEventListener('click', randomizeGenome);

  $('#choose-planet').addEventListener('click', () => openCreator('new'));
  $('#continue-btn').addEventListener('click', continueGame);
  $('#back-planets').addEventListener('click', () => showScreen('planet'));
  $('#begin-game').addEventListener('click', () => (state.creatorMode === 'evolve' ? returnFromReshape() : startGame()));
  $('#pause-btn').addEventListener('click', () => pause(true));
  $('#resume-btn').addEventListener('click', () => pause(false));
  $('#restart-btn').addEventListener('click', abandon);
  $('#evolve-btn').addEventListener('click', openEvolution);
  $('#keep-exploring').addEventListener('click', () => { state.keepExploring = true; $('#victory-modal').classList.add('hidden'); state.paused = false; save(); });
  $('#victory-new').addEventListener('click', abandon);
  $('#mute-btn').addEventListener('click', toggleMute);
  updateMuteButton();
  refreshContinue();
  updateCreator();
}

function selectPlanet(i) {
  state.planet = i;
  $$('.planet-option').forEach((x) => x.setAttribute('aria-checked', String(+x.dataset.i === i)));
  $('#selected-name').textContent = PLANETS[i].name.toUpperCase();
  buildWorld(false);
}

function selectTrait(type, i) {
  const previous = state.genome[type];
  state.genome[type] = i;
  if (buildCost() > geneLimit()) { state.genome[type] = previous; toast('That adaptation exceeds your gene budget', 'bad'); return; }
  genomeChanged();
}
function changeCounter(key, delta) {
  const [min, max] = key === 'arms' ? [0, 2] : [1, 3];
  const previous = state.genome[key];
  state.genome[key] = clamp(previous + delta, min, max);
  if (buildCost() > geneLimit()) { state.genome[key] = previous; toast('Not enough genes left for another limb set', 'bad'); return; }
  genomeChanged();
}
function randomizeGenome() {
  const rnd = Math.random;
  const g = state.genome;
  for (let tries = 0; tries < 40; tries++) {
    Object.assign(g, {
      diet: Math.floor(rnd() * 3), body: Math.floor(rnd() * 3), mouth: Math.floor(rnd() * 3), legs: Math.floor(rnd() * 3),
      arms: Math.floor(rnd() * 3), legPairs: 1 + Math.floor(rnd() * 3), spine: 0.7 + rnd(), width: 0.7 + rnd() * 0.75,
      tail: Math.floor(rnd()*4), eyes: Math.floor(rnd()*3), coat: Math.floor(rnd()*6), height:.85+rnd()*.4, head: Math.floor(rnd() * 4), color: pick(rnd, COLORS), faceX: (rnd() - 0.5) * 30, faceY: (rnd() - 0.5) * 24
    });
    if (buildCost() <= geneLimit()) break;
  }
  while (buildCost() > geneLimit()) { if (g.arms) g.arms--; else if (g.legPairs > 1) g.legPairs--; else g.body = 0; }
  const names = ['Pip', 'Ziggle', 'Mox', 'Tuft', 'Bramble', 'Quibble', 'Nox', 'Jinx', 'Puddle', 'Snorkel', 'Wisp', 'Gumbo'];
  if (state.creatorMode === 'new') $('#creature-name').value = pick(rnd, names);
  genomeChanged();
}
const edits = [];
let sliderStart = null;
const snapshot = () => ({ genome: { ...state.genome }, name: $('#creature-name').value });
function rememberBuild(build = snapshot()) {
  edits.push(build);
  if (edits.length > 40) edits.shift();
  $('#undo-build').disabled = false;
}
function resetView() {
  Object.assign(pv, PREVIEW_DEFAULT, { zoomTarget: PREVIEW_DEFAULT.zoom });
}
function genomeChanged() { updateCreator(); refreshPreview3D(); refreshPlayer(); }

function updateCreator() {
  const g = state.genome, limit = geneLimit(), cost = buildCost();
  $('#undo-build').disabled = !edits.length;
  $$('[data-head]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.head === g.head)));
  for (const key of ['height','reach','stride']) $('#'+key+'-slider').value = Math.round(g[key]*100);
  $('#reach-slider').disabled = !g.arms;
  $$('[data-feature]').forEach(b => b.setAttribute('aria-pressed',String(g[b.dataset.feature]===+b.dataset.i)));
  $('#budget-value').textContent = limit - cost;
  $('.budget').classList.toggle('low', limit - cost < 15);
  $$('.trait-btn').forEach((b) => {
    const type = b.dataset.type, i = +b.dataset.i;
    const affordable = cost - TRAITS[type][g[type]][2] + TRAITS[type][i][2] <= limit;
    b.classList.toggle('selected', i === g[type]);
    b.setAttribute('aria-pressed', String(i === g[type]));
    b.disabled = !affordable;
    b.title = BIOLOGY[type][i];
  });
  $$('.swatch').forEach((b) => b.classList.toggle('selected', COLORS[+b.dataset.i] === g.color));
  $$('[data-counter]').forEach((b) => {
    const key = b.dataset.counter, delta = +b.dataset.delta;
    const [min, max] = key === 'arms' ? [0, 2] : [1, 3];
    const next = clamp(g[key] + delta, min, max);
    b.disabled = next === g[key] || cost + (key === 'arms' ? 10 : 12) * (next - g[key]) > limit;
  });
  $('#arms-count').textContent = g.arms;
  $('#leg-pairs-count').textContent = g.legPairs;
  $('#spine-slider').value = Math.round(g.spine * 100);
  $('#width-slider').value = Math.round(g.width * 100);
  const stats = getStats();
  $('#stats').innerHTML = Object.entries(stats).map(([k, v]) =>
    `<div class="stat"><span>${k.toUpperCase()}</span><div><i style="width:${Math.min(v, 12) / 12 * 100}%"></i></div><b>${v}</b></div>`).join('');
  const page = $('[data-page][aria-pressed="true"]').dataset.page;
  $('#anatomy-note').textContent = {
    shape: BIOLOGY.body[g.body] + ' Tap a part or drag it onto the stage.',
    face: BIOLOGY.mouth[g.mouth] + ' ' + BIOLOGY.diet[g.diet],
    move: BIOLOGY.legs[g.legs] + ' Try Walk to see the gait.',
    paint: 'Choose a color and a coat. Both travel with you into the wild.'
  }[page];
}

function openCreator(mode) {
  edits.length = 0;
  sliderStart = null;
  resetView();
  previewMotion('');
  state.creatorMode = mode;
  const evolve = mode === 'evolve';
  $('#creator-heading').textContent = evolve ? 'Reshape' : 'Birth Pool';
  $('[data-page="shape"]').click();
  if (!pv.iconsReady) { partIcons(); pv.iconsReady=true; }
  $('#back-planets').classList.toggle('hidden', evolve);
  $('#creature-name').disabled = evolve;
  $('#begin-game').innerHTML = evolve ? 'RETURN <b>→</b>' : 'HATCH <b>→</b>';
  if (!evolve) { state.tier = 0; state.adapt = freshAdapt(); }
  updateCreator();
  refreshPreview3D();
  showScreen('creator');
}

function showScreen(name) {
  state.screen = name;
  $$('.screen').forEach((s) => s.classList.remove('active'));
  $(`#${name}-screen`).classList.add('active');
  if (playerMesh) playerMesh.visible = name !== 'creator';
  if (name === 'planet') refreshContinue();
}

// ---------------------------------------------------------------------
// Creator preview (separate small renderer)
// ---------------------------------------------------------------------
const preview = $('#preview');
const PREVIEW_DEFAULT = { yaw: Math.PI + 0.35, pitch: 0.08, zoom: 7 };
const pv = { renderer: null, scene: null, camera: null, creature: null, yaw: PREVIEW_DEFAULT.yaw, pitch: PREVIEW_DEFAULT.pitch, zoom: PREVIEW_DEFAULT.zoom, zoomTarget: PREVIEW_DEFAULT.zoom, drag: false, mode: 'rotate', last: { x: 0, y: 0 } };
const pvRay = new THREE.Raycaster(), pvPointer = new THREE.Vector2();

function initPreview3D() {
  pv.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  pv.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  pv.renderer.shadowMap.enabled = true;
  pv.renderer.outputColorSpace = THREE.SRGBColorSpace;
  pv.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  pv.renderer.toneMappingExposure = 1.15;
  preview.appendChild(pv.renderer.domElement);
  pv.scene = new THREE.Scene();
  pv.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30);
  pv.scene.add(new THREE.HemisphereLight(0xfff7df, 0x24443c, 3));
  const key = new THREE.DirectionalLight(0xffefc9, 4);
  key.position.set(-4, 7, -4);
  key.castShadow = true;
  pv.scene.add(key);
  const rim = new THREE.DirectionalLight(0x83ffd7, 2);
  rim.position.set(5, 3, 4);
  pv.scene.add(rim);
  const platform = mesh(new THREE.CylinderGeometry(2.25, 2.5, 0.28, 48), mat(0x254d44, 0.72));
  platform.position.y = -0.15;
  pv.scene.add(platform);
  const deck = mesh(new THREE.CylinderGeometry(2.21,2.24,.06,64),mat(0x94b89a));
  deck.position.y = -.015;
  pv.scene.add(deck);
  const shade = new Uint8Array(64*64*4);
  for (let i=0;i<64*64;i++) {
    const r=Math.hypot(i%64-31.5,Math.floor(i/64)-31.5)/32;
    shade.set([10,30,26,Math.round(208*Math.max(0,1-r*r)**3)],4*i);
  }
  const penumbra=new THREE.DataTexture(shade,64,64);
  penumbra.magFilter=THREE.LinearFilter;
  penumbra.needsUpdate=true;
  pv.contact=new THREE.Mesh(new THREE.PlaneGeometry(1,1),
    new THREE.MeshBasicMaterial({map:penumbra,transparent:true,depthWrite:false}));
  pv.contact.rotation.x=-Math.PI/2;
  pv.contact.position.y=.022;
  pv.scene.add(pv.contact);
  for (const radius of [1.91,2.13]) {
    const trim = mesh(new THREE.TorusGeometry(radius,.022,6,72),mat(0xf8df99));
    trim.rotation.x = Math.PI/2;
    trim.position.y = .02;
    pv.scene.add(trim);
  }
  refreshPreview3D();

  const hitsFace = () => pvRay.intersectObject(pv.creature, true).some((h) => h.object.userData.editPart === 'face');
  const setPointer = (e) => {
    const r = preview.getBoundingClientRect();
    pvPointer.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1));
    pvRay.setFromCamera(pvPointer, pv.camera);
  };
  const endDrag = () => { pv.faceEdited = false; pv.drag = false; pv.mode = 'rotate'; delete preview.dataset.mode; preview.classList.remove('dragging'); };
  preview.addEventListener('pointerdown', (e) => {
    setPointer(e);
    pv.mode = pv.sculpt ? 'sculpt' : hitsFace() ? 'face' : 'rotate';
    pv.drag = true;
    pv.last = { x: e.clientX, y: e.clientY };
    preview.dataset.mode = pv.mode;
    preview.classList.add('dragging');
    preview.setPointerCapture(e.pointerId);
  });
  preview.addEventListener('pointermove', (e) => {
    if (!pv.drag) { setPointer(e); preview.dataset.hover = hitsFace() ? 'face' : 'body'; return; }
    const dx = e.clientX - pv.last.x, dy = e.clientY - pv.last.y;
    if (pv.mode === 'sculpt') {
      if (!pv.faceEdited) { rememberBuild(); pv.faceEdited=true; }
      const g = state.genome;
      g.width = clamp(g.width + dx*.005,.7,1.45);
      g.height = clamp(g.height - dy*.005,.8,1.35);
      genomeChanged();
    } else if (pv.mode === 'face') {
      if (!pv.faceEdited) { rememberBuild(); pv.faceEdited = true; }
      // Rotate screen drag into the creature's local frame so the face follows the pointer from any angle.
      const facingCamera = Math.cos(pv.yaw) < 0 ? 1 : -1;
      state.genome.faceX = clamp(state.genome.faceX - dx * 0.55 * facingCamera, -30, 30);
      state.genome.faceY = clamp(state.genome.faceY + dy * 0.45, -24, 24);
      refreshPreview3D();
      refreshPlayer();
    } else {
      pv.yaw += dx * 0.009;
      pv.pitch = clamp(pv.pitch + dy * 0.006, -0.35, 0.45);
    }
    pv.last = { x: e.clientX, y: e.clientY };
  });
  preview.addEventListener('pointerleave', () => delete preview.dataset.hover);
  preview.addEventListener('pointerup', (e) => { endDrag(); if (preview.hasPointerCapture(e.pointerId)) preview.releasePointerCapture(e.pointerId); });
  preview.addEventListener('pointercancel', endDrag);
  preview.addEventListener('wheel', (e) => {
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? preview.clientHeight : 1;
    pv.zoomTarget = clamp(pv.zoomTarget + clamp(e.deltaY * unit, -100, 100) * 0.0035, 5.6, 9);
    e.preventDefault();
  }, { passive: false });
  preview.addEventListener('dblclick', () => { pv.yaw = PREVIEW_DEFAULT.yaw; pv.pitch = PREVIEW_DEFAULT.pitch; pv.zoomTarget = PREVIEW_DEFAULT.zoom; });
}
function previewMotion(action) {
  pv.action=action;
  $('#motion-preview').value=action;
  $('#walk-test').setAttribute('aria-pressed',String(!!action));
  $('#walk-test').textContent=action?'Stop':'Walk';
  if (!pv.creature) return;
  pv.creature.userData.clip=null;
  if (durations[action]) playClip(pv.creature,action);
  if (pv.egg) pv.scene.remove(pv.egg);
  pv.egg=null;
  if (action==='lay') {
    pv.egg=makeEgg(state.genome);
    pv.egg.visible=false;
    pv.scene.add(pv.egg);
  }
}
function refreshPreview3D() {
  if (!pv.scene) return;
  if (pv.creature) pv.scene.remove(pv.creature);
  const s = 1.15 * (state.creatorMode === 'evolve' ? 1 + state.tier * 0.03 : 1);
  pv.creature = makeCreature(state.genome, { scale: s, mut: mutationsFromAdapt(state.adapt) });
  pv.creature.position.y = 0.05;
  pv.creature.userData.preview=true;
  pv.scene.add(pv.creature);
  previewMotion(pv.action || "");
}
function renderPreview(time) {
  if (!pv.renderer || state.screen !== 'creator') return;
  const r = preview.getBoundingClientRect(), w = Math.max(1, r.width), h = Math.max(1, r.height), pr = pv.renderer.getPixelRatio();
  if (pv.renderer.domElement.width !== Math.floor(w * pr) || pv.renderer.domElement.height !== Math.floor(h * pr)) {
    pv.renderer.setSize(w, h, false);
    pv.camera.aspect = w / h;
    pv.camera.updateProjectionMatrix();
  }
  pv.zoom = lerp(pv.zoom, pv.zoomTarget, 0.16);
  if (pv.creature) {
    pv.creature.rotation.y = pv.yaw + (pv.drag ? 0 : Math.sin(time * 0.35) * 0.08);
    // Orbit the camera instead of tipping the feet through the pedestal.
    const bob=pv.creature.userData.torso.position.y-pv.creature.userData.lift;
    pv.contact.rotation.z=pv.creature.rotation.y;
    pv.contact.scale.set(Math.min(4.3,2.2+state.genome.width),Math.min(4.3,2+state.genome.spine),1);
    pv.contact.material.opacity=clamp(.86-bob-(pv.creature.userData.air||0)*.45,.23,.92);
    const u=pv.creature.userData;
    if (durations[pv.action] && (!u.clip || u.clip.elapsed>durations[pv.action]+.55)) playClip(pv.creature,pv.action);
    animateCreature(pv.creature,time,pv.action==='run'?1.7:pv.action==='walk'?1:0);
    if (pv.egg) {
      pv.egg.visible=(u.clip?.elapsed||0)>durations.lay*.6;
      pv.egg.position.set(1.28,.49,.5);
    }
  }
  const mid = (pv.action==="jump" ? 2.32 : 1.6) + (state.genome.height-1)*1.15 + (state.genome.head ? .28 : 0) + state.tier*.08 + (state.genome.stride-1)*.55 + state.adapt.fleet*.07;
  const distance=pv.zoom*Math.max(mid*.65,1.12*h/w)*(pv.action==="jump"?1.12:1);
  const elevation=clamp(.1+pv.pitch,.05,.55);
  pv.camera.position.set(0,mid+distance*Math.sin(elevation),distance*Math.cos(elevation));
  pv.camera.lookAt(0, mid, 0);
  pv.renderer.render(pv.scene, pv.camera);
}
/** Snapshot of the creature for the HUD badge. */
function capturePortrait() {
  if (!pv.renderer) return;
  const saved = { yaw: pv.yaw, pitch: pv.pitch };
  refreshPreview3D();
  pv.renderer.setSize(160, 160, false);
  pv.camera.aspect = 1;
  pv.camera.updateProjectionMatrix();
  pv.creature.rotation.set(0, Math.PI + 0.45, 0);
  pv.camera.position.set(0, 2.2, 5.6);
  pv.camera.lookAt(0, 1.5, 0);
  pv.renderer.render(pv.scene, pv.camera);
  try { $('#portrait').src = pv.renderer.domElement.toDataURL('image/png'); } catch { /* ignore */ }
  pv.renderer.domElement.width = 0; // forces a resize on next preview frame
  Object.assign(pv, saved);
}

// ---------------------------------------------------------------------
// World
// ---------------------------------------------------------------------
const canvas = $('#game');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch {
  $('#webgl-error').classList.remove('hidden');
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 500);
const worldRoot = new THREE.Group();
scene.add(worldRoot);
const sky = { hemi: null, sun: null, day: 1, lastDay: 1 };
let inExpedition = false, playerMesh = null, obstacles = [], hazards = [], nestRing = null;
const keys = {};
const motion = { velocity: new THREE.Vector3(), yaw: Math.PI, pitch: 0.38, distance: 10.5, dragging: false, lastX: 0, lastY: 0, lunge: 0, attackCd: 0 };

// Stars (visible at night)
const stars = (() => {
  const rnd = seeded(42), pts = [];
  for (let i = 0; i < 700; i++) {
    const u = rnd() * TAU, v = rnd() * 0.9 + 0.08;
    const r = 260;
    pts.push(Math.cos(u) * Math.cos(v * Math.PI / 2) * r, Math.sin(v * Math.PI / 2) * r, Math.sin(u) * Math.cos(v * Math.PI / 2) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const m = new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  const p = new THREE.Points(g, m);
  scene.add(p);
  return p;
})();

// Particles (one instanced mesh, recycled)
const particles = (() => {
  const COUNT = 220;
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), COUNT);
  im.frustumCulled = false;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const list = Array.from({ length: COUNT }, () => ({ life: 0, max: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), size: 1 }));
  for (let i = 0; i < COUNT; i++) { im.setMatrixAt(i, tm(0, -999, 0, 0, 0, 0, 0)); im.setColorAt(i, _c.set(0xffffff)); }
  scene.add(im);
  let cursor = 0;
  return {
    burst(x, y, z, color, n = 14, speed = 3, up = 3) {
      for (let k = 0; k < n; k++) {
        const p = list[cursor];
        p.life = p.max = 0.6 + Math.random() * 0.5;
        p.pos.set(x, y, z);
        p.vel.set((Math.random() - 0.5) * speed, Math.random() * up + 1, (Math.random() - 0.5) * speed);
        p.size = 0.7 + Math.random() * 1.1;
        im.setColorAt(cursor, _c.set(color));
        cursor = (cursor + 1) % COUNT;
      }
      im.instanceColor.needsUpdate = true;
    },
    update(dt) {
      for (let i = 0; i < COUNT; i++) {
        const p = list[i];
        if (p.life <= 0) continue;
        p.life -= dt;
        p.vel.y -= 7 * dt;
        p.pos.addScaledVector(p.vel, dt);
        const s = Math.max(0, p.life / p.max) * p.size;
        im.setMatrixAt(i, p.life > 0 ? tm(p.pos.x, p.pos.y, p.pos.z, 0, 0, 0, s) : tm(0, -999, 0, 0, 0, 0, 0));
      }
      im.instanceMatrix.needsUpdate = true;
    }
  };
})();

function clearWorld() {
  brood=null; knockout=null; motion.lunge=motion.attackCd=0;
  worldRoot.traverse((o) => {
    if (o.userData.dispose) { o.dispose?.(); if (o.userData.ownGeometry) o.geometry.dispose(); if (o.userData.ownMaterial) o.material.dispose(); }
  });
  while (worldRoot.children.length) worldRoot.remove(worldRoot.children[0]);
  obstacles = [];
  hazards = [];
  state.entities = [];
  playerMesh = null;
}

function addTree(sc, p, rnd, x, z) {
  const s = 0.7 + rnd() * 1.2, ry = rnd() * TAU, y = terrainHeight(x, z);
  const root = tm(x, y, z, 0, ry, 0, s);
  const part = (key, g, m, local, color, cast = true) => sc.add(key, g, m, root.clone().multiply(local), color, cast);
  const leaf = () => new THREE.Color(pick(rnd, p.leaf)).offsetHSL((rnd() - 0.5) * 0.03, 0, (rnd() - 0.5) * 0.08).getHex();
  if (p.tree === 'round') {
    part('trunk', geo('trunk', () => new THREE.CylinderGeometry(0.2, 0.42, 2.8, 7)), mat(0xffffff, 0.9, 0, { flat: true }), tm(0, 1.4, 0, 0, 0, (rnd() - 0.5) * 0.12), p.trunk);
    const crowns = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < crowns; i++) {
      const a = (i / crowns) * TAU + rnd();
      const cs = 0.9 + rnd() * 0.5;
      part('crown', geo('crown', () => new THREE.IcosahedronGeometry(1, 0)), mat(0xffffff, 0.88, 0, { flat: true }),
        tm(Math.cos(a) * 0.65, 3 + rnd() * 0.7, Math.sin(a) * 0.55, rnd(), rnd(), 0, cs * 1.1, cs * 0.9, cs), leaf());
    }
  } else if (p.tree === 'spire') {
    part('trunk', geo('trunk', () => new THREE.CylinderGeometry(0.2, 0.42, 2.8, 7)), mat(0xffffff, 0.9, 0, { flat: true }), tm(0, 1.4, 0, 0, 0, (rnd() - 0.5) * 0.2), p.trunk);
    for (let i = 0; i < 2; i++) {
      part('spire', geo('spire', () => new THREE.ConeGeometry(1, 2.2, 6)), mat(0xffffff, 0.7, 0x5a1800, { flat: true, glow: 0.5 }),
        tm((rnd() - 0.5) * 0.3, 2.9 + i * 1.1, 0, 0, rnd(), 0, 1 - i * 0.3), leaf());
    }
  } else if (p.tree === 'mushroom') {
    part('stalk', geo('stalk-m', () => new THREE.CylinderGeometry(0.22, 0.34, 2.4, 8)), mat(0xffffff, 0.6, 0x223355, { glow: 0.4 }), tm(0, 1.2, 0, 0, 0, (rnd() - 0.5) * 0.2), p.trunk);
    part('cap', geo('cap', () => new THREE.SphereGeometry(1.4, 14, 8, 0, TAU, 0, Math.PI / 2)), mat(0xffffff, 0.45, 0x1a7a66, { flat: true, glow: 0.9 }),
      tm(0, 2.3, 0, 0, 0, 0, 1, 0.6 + rnd() * 0.3, 1), leaf());
  } else {
    const c = leaf();
    part('cactus', geo('cactus', () => new THREE.CapsuleGeometry(0.34, 2.1, 6, 10)), mat(0xffffff, 0.8, 0, { flat: true }), tm(0, 1.4, 0), c);
    for (const side of [-1, 1]) {
      if (rnd() < 0.3) continue;
      const h = 1.1 + rnd() * 0.8;
      part('cactus-arm', geo('cactus-arm', () => new THREE.CapsuleGeometry(0.2, 0.7, 6, 8)), mat(0xffffff, 0.8, 0, { flat: true }), tm(side * 0.6, h + 0.35, 0), c);
      part('cactus-arm', geo('cactus-arm', () => new THREE.CapsuleGeometry(0.2, 0.7, 6, 8)), mat(0xffffff, 0.8, 0, { flat: true }), tm(side * 0.35, h, 0, 0, 0, Math.PI / 2, 0.8), c);
    }
  }
  if (s > 0.9) obstacles.push({ x, z, r: (p.tree === 'cactus' ? 0.6 : 1.1) * s });
}

// One looping noise source, shaped by the same gusts that move the meadow.
function startWind() {
  if (audio.muted) return;
  try {
    const ctx = audio.ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume().catch(() => {});
    if (audio.wind) return;
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'bandpass';
    filter.Q.value = 0.65;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    audio.wind = { filter, gain };
  } catch { /* World stays playable without Web Audio. */ }
}
function quietWind() {
  if (audio.wind) audio.wind.gain.gain.setTargetAtTime(0, audio.ctx.currentTime, .04);
}
document.addEventListener('visibilitychange', quietWind);

let animateHabitat;
function createHabitat(root, p, pools, grass) {
  const rnd = seeded(173 + state.planet);
  const desert = p.tree === 'cactus';
  const ridge = new Scatter();
  for (let i = 0; i < 64; i++) {
    const a = i * TAU / 64, r = 116 + rnd() * 24;
    ridge.add('ridge', geo('ridge', () => new THREE.DodecahedronGeometry(1)),
      mat(0xffffff, 1, 0, { flat:true }),
      tm(Math.cos(a)*r, -7, Math.sin(a)*r, .2, a, rnd()*.4, 18 + rnd()*14,
        14 + rnd()*(p.lava ? 46 : desert ? 17 : 29), 18), i%3 ? p.rock : p.ground, false);
  }
  ridge.build(root);

  // Keep a copy of each blade's resting pose to shear only its tip.
  const rest = grass.instanceMatrix.array.slice();
  grass.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const motes = new THREE.InstancedMesh(geo('mote', () => new THREE.OctahedronGeometry(1)),
    new THREE.MeshBasicMaterial({color:p.lava ? 0xffaa46 : desert ? 0xffdfa3 : p.glow ? p.accent : 0xfff6ac,
      transparent:true, opacity:.8, depthWrite:false}), 140);
  motes.userData.dispose = motes.userData.ownMaterial = true;
  motes.frustumCulled = false;
  const seeds = Array.from({length:motes.count}, () => [rnd()*40, rnd()*40, rnd(), rnd()*TAU]);
  root.add(motes);
  const rings = [];
  if (!p.lava) for (const [x,z,r] of pools) {
    for (let i=0; i<4; i++) {
      const ring = new THREE.Mesh(geo('ripple', () => new THREE.RingGeometry(.975,1,48)),
        new THREE.MeshBasicMaterial({color:0xe3ffff, transparent:true, depthWrite:false}));
      ring.userData.dispose = ring.userData.ownMaterial = true;
      ring.rotation.x = -Math.PI/2;
      ring.position.set(x + Math.cos(i*3)*r*.3, terrainHeight(x,z)+.2, z + Math.sin(i*3)*r*.3);
      root.add(ring);
      rings.push(ring);
    }
  }
  let t = 0, nextCall = 3, nextWind = 0;
  const matrix = new THREE.Matrix4();
  return dt => {
    const playing = state.screen === 'play' && !state.paused && !document.hidden;
    const audible = playing && !audio.muted && audio.wind;
    if (!audible && nextWind) { quietWind(); nextWind = 0; }
    if (state.paused || document.hidden) return;
    t += dt;
    const gust = .5 + .3*Math.sin(t*.61) + .2*Math.cos(t*1.17);
    if (audible && t >= nextWind) {
      const now = audio.ctx.currentTime;
      audible.filter.frequency.setTargetAtTime((p.lava ? 125 : desert ? 620 : p.glow ? 340 : 460) * (.7+gust),now,.18);
      audible.gain.gain.setTargetAtTime(.028 + gust*.046,now,.18);
      nextWind = t + .12;
      if (t >= nextCall && !p.lava) {
        const night = sky.day < .25;
        const f = (night ? 3200 : p.glow ? 900 : 1850) * (.85 + rnd()*.3);
        tone(f,.13,'sine',.012,0,night ? 120 : 600);
        tone(f*1.18,.18,'sine',.009,.19,-350);
        nextCall = t + (desert ? 12 : 5) + rnd()*7;
      }
    }
    const m = grass.instanceMatrix.array;
    for (let j=0; j<rest.length; j+=16) {
      const bend = (.09+.22*gust)*Math.sin(t*2.3-rest[j+12]*.45+rest[j+14]*.22)*rest[j+5];
      m[j+4] = rest[j+4]+bend;
      m[j+12] = rest[j+12]+bend*.5;
    }
    grass.instanceMatrix.needsUpdate = true;
    rings.forEach((ring,i) => {
      const phase = (t*.29+i*.25)%1;
      ring.scale.setScalar(.15+phase*2.5);
      ring.material.opacity = .45*Math.sin(Math.PI*phase);
    });
    const px = playing ? state.player.x : 0, pz = playing ? state.player.z : 0;
    for (let i=0;i<seeds.length;i++) {
      const [u,v,s,a] = seeds[i];
      const x = px + THREE.MathUtils.euclideanModulo(u+t*(desert ? 3 : .55)+Math.sin(a+t)-px,40)-20;
      const z = pz + THREE.MathUtils.euclideanModulo(v+Math.cos(a+t*.7)-pz,40)-20;
      const life = (s+t*(p.lava ? .24 : .1))%1;
      const y = terrainHeight(x,z)+.24+(desert ? .7*s : p.lava ? life*5 : s*3+.22*Math.sin(t+a));
      const fade = clamp((19-Math.hypot(x-px,z-pz))/5,0,1);
      const size = fade*Math.sin(Math.PI*life)*(p.glow || p.lava ? .06 : desert ? .022 : .05-.025*sky.day);
      matrix.makeScale(size*(desert ? 4 : 1),size,size).setPosition(x,y,z);
      motes.setMatrixAt(i,matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
  };
}

function buildWorld(play = true) {
  clearWorld();
  inExpedition = play;
  const p = PLANETS[state.planet];
  const rnd = seeded(800 + state.planet * 541);
  scene.background = new THREE.Color(p.sky);
  scene.fog = new THREE.FogExp2(p.fog, 0.0095);

  sky.hemi = new THREE.HemisphereLight(0xfff4d6, p.ground, 2.2);
  sky.sun = new THREE.DirectionalLight(0xfff0c2, 3.2);
  sky.sun.castShadow = true;
  sky.sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sky.sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, far: 160 });
  sky.sun.shadow.bias = -0.0006;
  worldRoot.add(sky.hemi, sky.sun, sky.sun.target);

  // Terrain with vertex-color noise
  const g = new THREE.PlaneGeometry(190, 190, 110, 110);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, cols = [];
  const baseC = new THREE.Color(p.ground), light = baseC.clone().offsetHSL(0.025, 0.03, 0.09), darkC = baseC.clone().offsetHSL(-0.015, 0.02, -0.08);
  const lavaScorch = new THREE.Color(0x2a1612), nestClearing = new THREE.Color(p.ground).offsetHSL(0, -0.05, 0.12);
  const lavaSpots = p.lava ? [[27, -22, 9], [-38, 30, 7], [44, 34, 6], [-20, -52, 7]] : [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, terrainHeight(x, z));
    const n = Math.sin(x * 0.19) * Math.cos(z * 0.17) * 0.5 + 0.5;
    const c = darkC.clone().lerp(light, n * 0.7 + 0.15);
    for (const [lx, lz, lr] of lavaSpots) {
      const d = dist(x, z, lx, lz);
      if (d < lr + 5) c.lerp(lavaScorch, (1 - smoothstep(d, lr, lr + 5)) * 0.85);
    }
    if (dist(x, z, 0, 0) < 9) c.lerp(nestClearing, (1 - smoothstep(dist(x, z, 0, 0), 4, 9)) * 0.6);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const terrain = mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), false);
  terrain.userData.dispose = terrain.userData.ownGeometry = true;
  worldRoot.add(terrain);

  // Water / lava
  const pools = p.lava ? lavaSpots : [[27, -22, 9]];
  for (const [x, z, r] of pools) {
    const poolMat = p.lava
      ? mat(0xff6a2a, 0.4, 0xff3a00, { glow: 1.4 })
      : new THREE.MeshPhysicalMaterial({ color: p.water, transparent: true, opacity: 0.7, roughness: 0.12, emissive: p.glow ? p.water : 0, emissiveIntensity: p.glow ? 0.35 : 0 });
    const pool = mesh(geo(`pool${r}`, () => new THREE.CircleGeometry(r, 40)), poolMat, false);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, terrainHeight(x, z) + 0.18, z);
    if (!p.lava) pool.userData.dispose = pool.userData.ownMaterial = true;
    worldRoot.add(pool);
    if (p.lava) hazards.push({ x, z, r: r - 0.6 });
  }

  // Nest (safe zone)
  const nest = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const stick = mesh(geo('stick', () => new THREE.CylinderGeometry(0.06, 0.08, 2.3, 5)), mat(0x745131));
    stick.rotation.set(Math.PI / 2, (i % 3) * 0.2, (i / 18) * TAU);
    stick.position.set(Math.cos((i / 18) * TAU) * 1.2, 0.1, Math.sin((i / 18) * TAU) * 1.2);
    nest.add(stick);
  }
  nest.position.set(0, terrainHeight(0, 0) + 0.1, 0);
  worldRoot.add(nest);
  nestRing = new THREE.Mesh(geo('nest-ring', () => new THREE.RingGeometry(NEST_RADIUS - 0.25, NEST_RADIUS, 64)), new THREE.MeshBasicMaterial({ color: p.accent, transparent: true, opacity: 0.35, depthWrite: false }));
  nestRing.rotation.x = -Math.PI / 2;
  nestRing.position.set(0, terrainHeight(0, 0) + 0.6, 0);
  worldRoot.add(nestRing);

  // Flora
  const sc = new Scatter();
  const clear = (x, z) => dist(x, z, 0, 0) > 8 && !pools.some(([px, pz, pr]) => dist(x, z, px, pz) < pr + 2);
  const treeCount = p.tree === 'cactus' ? 70 : 130;
  for (let i = 0; i < treeCount; i++) {
    const a = rnd() * TAU, d = 10 + Math.sqrt(rnd()) * 78, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (clear(x, z)) addTree(sc, p, rnd, x, z);
  }
  // Ring of trees/rocks marking the world edge
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * TAU + rnd() * 0.05, d = WORLD_RADIUS + 4 + rnd() * 5;
    addTree(sc, p, rnd, Math.cos(a) * d, Math.sin(a) * d);
  }
  for (let i = 0; i < 55; i++) {
    const a = rnd() * TAU, d = 9 + Math.sqrt(rnd()) * 80, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (!clear(x, z)) continue;
    const s = 0.6 + rnd() * 1.6;
    sc.add('rock', geo('rock', () => new THREE.DodecahedronGeometry(1, 0)), mat(0xffffff, 0.9, 0, { flat: true }),
      tm(x, terrainHeight(x, z) + s * 0.1, z, rnd(), rnd() * TAU, rnd() * 0.3, s * 1.15, s * (0.45 + rnd() * 0.45), s * 0.9),
      new THREE.Color(p.rock).offsetHSL(0, 0, (rnd() - 0.5) * 0.08).getHex());
    if (s > 1.1) obstacles.push({ x, z, r: s * 0.95 });
  }
  const grassMat = mat(0xffffff, 0.92, p.glow ? p.accent : 0, { glow: 0.35 });
  const grassCount = p.tree === 'cactus' ? 700 : 1700;
  const grassBase = new THREE.Color(p.tree === 'cactus' ? 0xc9b36a : p.accent);
  for (let i = 0; i < grassCount; i++) {
    const a = rnd() * TAU, d = 3 + Math.sqrt(rnd()) * 84, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const h = 0.5 + rnd() * 0.9;
    sc.add('grass', geo('grass', () => new THREE.ConeGeometry(0.07, 1, 4)), grassMat,
      tm(x, terrainHeight(x, z) + h * 0.45, z, (rnd() - 0.5) * 0.3, rnd() * TAU, (rnd() - 0.5) * 0.3, 0.8, h, 0.5),
      grassBase.clone().offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.18).getHex(), false);
  }
  for (let i = 0; i < 160; i++) {
    const a = rnd() * TAU, d = 5 + Math.sqrt(rnd()) * 80, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const y = terrainHeight(x, z), s = 0.7 + rnd() * 0.8;
    sc.add('stem', geo('stem', () => new THREE.CylinderGeometry(0.025, 0.035, 0.45, 5)), mat(0x4f994d), tm(x, y + 0.22 * s, z, 0, 0, 0, s), 0xffffff, false);
    sc.add('bloom', geo('bloom', () => new THREE.IcosahedronGeometry(0.16, 0)), mat(0xffffff, 0.6, p.glow || p.lava ? 0x444444 : 0, { flat: true, glow: 0.8 }),
      tm(x, y + 0.5 * s, z, rnd(), rnd(), 0, s, s * 0.7, s), pick(rnd, p.flowers), false);
  }
  sc.build(worldRoot);
  animateHabitat = createHabitat(worldRoot, p, pools, worldRoot.children.find(o => o.geometry === geoCache.get('grass')));

  if (play) spawnGameplay();
  else {
    playerMesh = makeCreature(state.genome, { scale: 2, mut: mutationsFromAdapt(state.adapt) });
    playerMesh.position.set(0, terrainHeight(0, 0), 0);
    worldRoot.add(playerMesh);
  }
}

// ---------------------------------------------------------------------
// Entities
// ---------------------------------------------------------------------
function randomSpot(rnd, minD, maxD, avoidNest = 10) {
  for (let t = 0; t < 30; t++) {
    const a = rnd() * TAU, d = minD + Math.sqrt(rnd()) * (maxD - minD), x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (dist(x, z, 0, 0) < avoidNest) continue;
    if (hazards.some((h) => dist(x, z, h.x, h.z) < h.r + 2)) continue;
    if (obstacles.some((o) => dist(x, z, o.x, o.z) < o.r + 1)) continue;
    return { x, z };
  }
  return { x: minD, z: 0 };
}

function spawnCreature(sp, x, z, opts = {}) {
  const tierHp = 1 + state.tier * 0.18;
  const obj = makeCreature(sp.genome, { scale: sp.size, cheapShadows: true });
  obj.position.set(x, terrainHeight(x, z), z);
  worldRoot.add(obj);
  const e = {
    type: 'creature', sp, x, z, angle: Math.random() * TAU, hp: Math.round(sp.hp * tierHp), maxHp: Math.round(sp.hp * tierHp),
    mode: 'wander', mesh: obj, homeX: opts.homeX ?? x, homeZ: opts.homeZ ?? z, cd: 0, callCd: 0, turnT: 0,
    ally: false, dead: false, dying: 0, provoked: 0, stride: 0, offset: Math.random() * 10, pop: 0
  };
  state.entities.push(e);
  return e;
}

function spawnHerd(sp, rnd, minD = 16) {
  const spot = randomSpot(rnd, sp.temper === 'predator' ? Math.max(28, minD) : minD, 78, sp.temper === 'predator' ? 24 : 12);
  const n = sp.herdSize[0] + Math.floor(rnd() * (sp.herdSize[1] - sp.herdSize[0] + 1));
  for (let i = 0; i < n; i++) spawnCreature(sp, spot.x + (rnd() - 0.5) * 5, spot.z + (rnd() - 0.5) * 5, { homeX: spot.x, homeZ: spot.z });
}

function makeBone() {
  const g = new THREE.Group(), ivory = mat(0xfff0bd, 0.45, 0x594712);
  const shaft = mesh(geo('bone-shaft', () => new THREE.CylinderGeometry(0.14, 0.14, 1.2, 10)), ivory);
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  for (const x of [-0.64, 0.64]) for (const z of [-0.13, 0.13]) {
    const end = mesh(geo('bone-end', () => new THREE.SphereGeometry(0.22, 12, 9)), ivory);
    end.position.set(x, 0, z);
    g.add(end);
  }
  const ring = mesh(geo('bone-ring', () => new THREE.TorusGeometry(0.9, 0.035, 8, 30)), new THREE.MeshBasicMaterial({ color: 0xe7ff70, transparent: true, opacity: 0.7 }), false);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.28;
  g.add(ring);
  // Tall faint beacon so bones read from a distance.
  const beam = new THREE.Mesh(geo('beam', () => new THREE.CylinderGeometry(0.12, 0.12, 14, 6, 1, true)), new THREE.MeshBasicMaterial({ color: 0xe7ff70, transparent: true, opacity: 0.16, depthWrite: false, fog: false }));
  beam.position.y = 7;
  beam.visible = false;
  g.add(beam);
  g.userData.beam = beam;
  g.scale.setScalar(1.2);
  return g;
}
function makeFood(kind) {
  const g = new THREE.Group();
  const p = PLANETS[state.planet];
  if (kind === 'plant') {
    const fruit = mesh(geo('fruit', () => new THREE.SphereGeometry(0.32, 16, 12)), p.glow ? mat(0x7ae0ff, 0.4, 0x1a8aa0, { glow: 0.9 }) : mat(0xe45b66, 0.55));
    fruit.scale.y = 0.82;
    const leafM = mesh(geo('fruit-leaf', () => new THREE.SphereGeometry(0.18, 10, 7)), mat(0x4f9c50), false);
    leafM.scale.set(1.5, 0.25, 0.75);
    leafM.position.set(0.12, 0.32, 0);
    g.add(fruit, leafM);
  } else {
    const meat = mesh(geo('meat', () => new THREE.CapsuleGeometry(0.22, 0.55, 8, 12)), mat(0xd97868, 0.62));
    meat.rotation.z = Math.PI / 2;
    const bone = mesh(geo('meat-bone', () => new THREE.CylinderGeometry(0.07, 0.07, 0.95, 7)), mat(0xf2dfb7), false);
    bone.rotation.z = Math.PI / 2;
    g.add(meat, bone);
  }
  return g;
}
function spawnItem(type, x, z, kind) {
  const obj = type === 'bone' ? makeBone() : makeFood(kind);
  obj.position.set(x, terrainHeight(x, z) + 0.5, z);
  worldRoot.add(obj);
  const e = { type, kind, x, z, taken: false, mesh: obj, phase: Math.random() * TAU, age: 0 };
  state.entities.push(e);
  return e;
}

function spawnGameplay() {
  const rnd = seeded(4200 + state.planet * 131 + state.tier * 17);
  state.species = makeSpecies(state.planet);
  motion.velocity.set(0, 0, 0);
  playerMesh = makeCreature(state.genome, { scale: playerScale(), mut: mutationsFromAdapt(state.adapt) });
  playerMesh.position.set(state.player.x, terrainHeight(state.player.x, state.player.z), state.player.z);
  worldRoot.add(playerMesh);

  for (const sp of state.species) for (let h = 0; h < sp.herds; h++) spawnHerd(sp, rnd);
  for (let i = 0; i < Math.min(state.tier, 3); i++) spawnHerd(state.species[5], rnd, 30);

  spawnItem('bone', 4, 0);
  for (let i = 0; i < 20; i++) { const s = randomSpot(rnd, 8, 78, 6); spawnItem('bone', s.x, s.z); }
  const p = PLANETS[state.planet];
  for (let i = 0; i < 44; i++) {
    // Aridia's fruit clusters around the oasis
    const s = p.tree === 'cactus' && i < 16 ? { x: 27 + Math.cos(i) * (10 + rnd() * 5), z: -22 + Math.sin(i) * (10 + rnd() * 5) } : randomSpot(rnd, 5, 78, 4);
    spawnItem('food', s.x, s.z, rnd() > 0.68 ? 'meat' : 'plant');
  }
}

function refreshPlayer() {
  if (!playerMesh) return;
  const { x, z } = playerMesh.position, ry = playerMesh.rotation.y;
  worldRoot.remove(playerMesh);
  playerMesh = makeCreature(state.genome, { scale: inExpedition ? playerScale() : 2, mut: mutationsFromAdapt(state.adapt) });
  playerMesh.position.set(x, terrainHeight(x, z), z);
  playerMesh.rotation.y = ry;
  playerMesh.visible = state.screen !== 'creator';
  worldRoot.add(playerMesh);
}

// ---------------------------------------------------------------------
// Game flow
// ---------------------------------------------------------------------
function resetRun() {
  Object.assign(state, { tier: 0, adapt: freshAdapt(), bones: 0, boneGoal: 5, clock: DAY_LENGTH * 0.08, victory: false, keepExploring: false });
  state.stats = { friends: 0, defeats: 0, bones: 0, time: 0 };
  state.journal = new Set();
  state.player.x = state.player.z = 0;
}

function startGame() {
  state.name = $('#creature-name').value.trim() || 'Pip';
  resetRun();
  state.health = maxHealth();
  state.hunger = 100;
  buildWorld(true);
  enterPlay();
  toast(`Welcome to ${PLANETS[state.planet].name}, ${state.name}! Your first bone glows near the nest.`, 'good');
  save();
}

function enterPlay() {
  startWind();
  state.paused = false;
  capturePortrait();
  motion.yaw = Math.PI;
  camera.position.set(state.player.x, 12, state.player.z + 12);
  showScreen('play');
  updateHud();
}

function returnFromReshape() {
  state.health = Math.min(state.health, maxHealth());
  refreshPlayer();
  enterPlay();
  toast(`${state.name} returns, reshaped.`, 'good');
  save();
}

function continueGame() {
  const data = loadSave();
  if (!data) return;
  Object.assign(state, {
    planet: data.planet, name: data.name, genome: { ...defaultGenome(), ...data.genome }, tier: data.tier,
    adapt: { ...freshAdapt(), ...data.adapt }, bones: data.bones, boneGoal: data.boneGoal, health: data.health, hunger: data.hunger,
    clock: data.clock, stats: { ...state.stats, ...data.stats }, journal: new Set(data.journal), victory: !!data.victory, keepExploring: !!data.keepExploring
  });
  state.player.x = state.player.z = 0;
  $('#creature-name').value = state.name;
  state.creatorMode = 'new';
  buildWorld(true);
  for (const id of data.allies || []) {
    const sp = state.species[id];
    if (!sp) continue;
    const e = spawnCreature(sp, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    befriend(e, true);
  }
  enterPlay();
  toast(`Welcome back, ${state.name}. Day ${Math.floor(state.clock / DAY_LENGTH) + 1} on ${PLANETS[state.planet].name}.`, 'good');
}

function abandon() {
  clearSave();
  state.paused = false;
  $$('.modal').forEach((m) => m.classList.add('hidden'));
  endCall(false);
  resetRun();
  state.genome = defaultGenome();
  $('#creature-name').value = 'Pip';
  state.health = 100;
  buildWorld(false);
  showScreen('planet');
  updateCreator();
}

function pause(on) {
  if (state.screen !== 'play') return;
  if (!$('#evolve-modal').classList.contains('hidden') || !$('#victory-modal').classList.contains('hidden')) return;
  state.paused = on;
  clearInput();
  if (on) { endCall(false); renderJournal(); }
  $('#pause-modal').classList.toggle('hidden', !on);
  if (on) $('#resume-btn').focus();
}

function renderJournal() {
  const s = state.stats;
  const summary = [
    [`${state.tier}/${MAX_TIER}`, 'EVOLUTIONS'], [state.journal.size + '/' + state.species.length, 'SPECIES'],
    [s.friends, 'BEFRIENDED'], [s.defeats, 'DEFEATED']
  ];
  $('#journal-summary').innerHTML = summary.map(([v, k]) => `<div><b>${v}</b><small>${k}</small></div>`).join('');
  $('#journal-list').innerHTML = state.species.map((sp) => state.journal.has(sp.id)
    ? `<div class="journal-entry"><i style="background:${sp.genome.color}"></i><div><strong>${sp.name.toUpperCase()}</strong><em class="${sp.temper}">${TEMPER[sp.temper].label}</em><p>${speciesNote(sp)}</p></div></div>`
    : '<div class="journal-entry unknown"><i style="background:#bbb"></i><div><strong>UNKNOWN SPECIES</strong><p>Explore further to observe it.</p></div></div>').join('');
}

// ---------------------------------------------------------------------
// Evolution
// ---------------------------------------------------------------------
function openEvolution() {
  if (knockout || ['jump','lay','drink'].includes(playerMesh?.userData.clip?.name)) return;
  if (state.bones < state.boneGoal || state.screen !== 'play' || state.paused) return;
  endCall(false);
  state.paused = true;
  clearInput();
  const rnd = seeded(77 + state.tier * 13 + state.planet);
  const options = ADAPTATIONS.filter((a) => state.adapt[a.id] < MAX_RANK).sort(() => rnd() - 0.5).slice(0, 3);
  if (!options.length) { state.paused = false; toast('Every adaptation is maxed out. You are complete.', 'good'); return; }
  $('#evolve-eyebrow').textContent = state.tier >= MAX_TIER ? 'BONUS EVOLUTION' : `EVOLUTION ${state.tier + 1} OF ${MAX_TIER}`;
  $('#evolve-title').textContent = 'Choose an adaptation';
  $('#evolve-sub').textContent = 'Your discoveries have unlocked a permanent trait.';
  $('#evolution-options').innerHTML = options.map((o) =>
    `<button class="evolution-option" data-id="${o.id}"><span aria-hidden="true">${o.icon}</span><strong>${o.name} · RANK ${state.adapt[o.id] + 1}</strong><small>${o.text}</small></button>`).join('');
  $$('.evolution-option').forEach((b) => b.addEventListener('click', () => applyEvolution(ADAPTATIONS.find((a) => a.id === b.dataset.id))));
  $('#evolve-modal').classList.remove('hidden');
  $('.evolution-option').focus();
}

function applyEvolution(a) {
  state.tier++;
  state.adapt[a.id]++;
  state.bones -= state.boneGoal;
  state.boneGoal += 2;
  const mh = maxHealth();
  state.health = mh;
  refreshPlayer();
  sfx.evolve();
  const pp = playerMesh.position;
  particles.burst(pp.x, pp.y + 2, pp.z, 0xe7ff70, 40, 6, 5);
  // The world pushes back: another predator pack moves in.
  spawnHerd(state.species[5], Math.random, 30);
  save();

  if (state.tier >= MAX_TIER && !state.victory) {
    $('#evolve-modal').classList.add('hidden');
    showVictory();
    return;
  }
  $('#evolve-eyebrow').textContent = `EVOLUTION ${state.tier} COMPLETE`;
  $('#evolve-title').textContent = `${a.name} awakened`;
  $('#evolve-sub').textContent = `You now have ${geneLimit()} genes (+10). Reshape your body in the Birth Pool, or head straight back out.`;
  $('#evolution-options').innerHTML = `
    <button class="evolution-option" data-next="reshape"><span aria-hidden="true">🧬</span><strong>RESHAPE</strong><small>Spend your new genes on diet, body, and limbs.</small></button>
    <button class="evolution-option wide" data-next="wild"><span aria-hidden="true">🌿</span><strong>BACK TO THE WILD</strong><small>Keep your current form. You can reshape at your next evolution.</small></button>`;
  $$('[data-next]').forEach((b) => b.addEventListener('click', () => {
    $('#evolve-modal').classList.add('hidden');
    if (b.dataset.next === 'reshape') openCreator('evolve');
    else { state.paused = false; updateHud(); toast(`Evolution ${state.tier}: ${a.name} rank ${state.adapt[a.id]}!`, 'good'); }
  }));
  $('.evolution-option').focus();
  updateHud();
}

function showVictory() {
  state.victory = true;
  state.paused = true;
  const s = state.stats, p = PLANETS[state.planet];
  $('#victory-title').textContent = `Apex of ${p.name}`;
  const pack = state.entities.filter((e) => e.ally && !e.dead).length;
  $('#victory-sub').textContent = `${state.name} has evolved five times and now shapes life on ${p.name}. ${pack ? `A pack of ${pack} runs at your side.` : 'You made it alone — a true solitary apex.'}`;
  $('#victory-stats').innerHTML = [
    [Math.floor(s.time / 60) + 'm', 'EXPEDITION'], [s.friends, 'BEFRIENDED'], [s.defeats, 'DEFEATED'], [`${state.journal.size}/${state.species.length}`, 'SPECIES']
  ].map(([v, k]) => `<div><b>${v}</b><small>${k}</small></div>`).join('');
  $('#victory-modal').classList.remove('hidden');
  $('#keep-exploring').focus();
  save();
}

// ---------------------------------------------------------------------
// Interactions
// ---------------------------------------------------------------------
function nearest(filter, radius) {
  let best = null, bestD = radius;
  for (const e of state.entities) {
    if (!filter(e)) continue;
    const d = dist(e.x, e.z, state.player.x, state.player.z);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}
const isWild = (e) => e.type === 'creature' && !e.dead && !e.ally;
const isItem = (e) => (e.type === 'bone' || e.type === 'food') && !e.taken;

function interact(action) {
  if (state.screen !== 'play' || state.paused) return;
  if (knockout || ['jump','lay','drink'].includes(playerMesh.userData.clip?.name)) return;
  if (action==='jump' && !call.active) playClip(playerMesh,'jump');
  else if (action==='context' && !call.active) nestOrDrink();
  else if (action === 'collect') collect();
  else if (action === 'friend') call.active ? callPress() : startCall();
  else if (action === 'attack') attack();
}

function collect() {
  const t = nearest(isItem, 3.8);
  if (!t) { toast('Move closer to food or a glowing bone'); return; }
  if (t.type === 'bone') {
    t.taken = true;
    t.mesh.visible = false;
    awardBone('Evolution bone collected!');
    sfx.pickup();
    particles.burst(t.x, t.mesh.position.y, t.z, 0xe7ff70, 18);
    return;
  }
  if (!canEat(t.kind)) { toast(`Your ${TRAITS.diet[state.genome.diet][0].toLowerCase()} gut can't digest that`, 'bad'); return; }
  t.taken = true;
  t.mesh.visible = false;
  const d = state.genome.diet;
  const gain = d === 1 || (state.adapt.gut >= 2 && !((d === 0 && t.kind === 'plant') || (d === 2 && t.kind === 'meat'))) ? 24 : t.kind === 'meat' ? 36 : 30;
  state.hunger = Math.min(100, state.hunger + gain);
  state.health = Math.min(maxHealth(), state.health + 8);
  playerMesh.rotation.y=Math.atan2(state.player.x-t.x,state.player.z-t.z);
  playClip(playerMesh,'eat',t.kind);
  sfx.eat();
  particles.burst(t.x, t.mesh.position.y, t.z, t.kind === 'plant' ? 0x9be36b : 0xff9a7a, 10, 2, 2);
  toast(t.kind === 'plant' ? `Fruit! +${gain} hunger` : `Protein! +${gain} hunger`);
}

function awardBone(message) {
  state.bones++;
  state.stats.bones++;
  if (message) toast(state.bones === state.boneGoal ? 'Your DNA is ready — press V to evolve!' : message, 'good');
  updateHud();
}

function attack() {
  if (motion.attackCd > 0) return;
  motion.attackCd = 0.5;
  motion.lunge = 1;
  const t = nearest(isWild, 3.4 + playerScale());
  if (t) playerMesh.rotation.y=Math.atan2(state.player.x-t.x,state.player.z-t.z);
  playClip(playerMesh,'bite');
  sfx.bite();
  if (!t) return;
  const dmg = getStats().attack + Math.floor(Math.random() * 3);
  damageCreature(t, dmg, true);
}

function damageCreature(t, dmg, byPlayer) {
  t.hp -= dmg;
  t.provoked = 12;
  playClip(t.mesh,'hurt');
  particles.burst(t.x, t.mesh.position.y + 1.5 * t.sp.size, t.z, 0xffffff, 8, 3, 2);
  // Herd reacts: fighters rally, prey scatter.
  for (const o of state.entities) {
    if (o !== t && isWild(o) && o.sp === t.sp && dist(o.x, o.z, t.x, t.z) < 12) o.provoked = 10;
  }
  if (t.hp > 0) return;
  t.dead = true;
  t.dying = durations.fall;
  playClip(t.mesh,'fall');
  state.stats.defeats++;
  spawnItem('food', t.x, t.z, 'meat');
  awardBone(`${t.sp.name} defeated. DNA gained.`);
  if (byPlayer && state.target === t) state.target = null;
}

// Harmony call: press F while the pulse sweeps through the green arc.
const call = { active: false, target: null, angle: 0, speed: 3.4, zone: 0, width: 1, hits: 0, misses: 0, flash: 0, flashColor: '' };
const callCanvas = $('#call-canvas'), callCtx = callCanvas.getContext('2d');

function startCall() {
  const t = nearest(isWild, 5.5);
  if (!t) { toast('Get closer to a wild creature to call to it'); return; }
  if (state.entities.filter((e) => e.ally && !e.dead).length >= packMax()) { toast(`Your pack is full (${packMax()}). Evolve Kindred Call for more room.`, 'bad'); return; }
  if (t.callCd > 0) { toast(`${t.sp.name} is ignoring you for now`); return; }
  if (t.mode === 'chase' && t.provoked > 0) { toast(`${t.sp.name} is too riled up to listen!`, 'bad'); return; }
  const social = getStats().social;
  Object.assign(call, {
    active: true, target: t, angle: -Math.PI / 2, hits: 0, misses: 0, flash: 0,
    speed: 3.2 + (TEMPER[t.sp.temper].hostile ? 0.8 : 0) + state.tier * 0.1,
    width: clamp(TEMPER[t.sp.temper].window + social * 0.045 + state.adapt.kindred * 0.18, 0.45, 2.2)
  });
  call.zone = call.angle + 1.6 + Math.random() * 2.4;
  t.mode = 'listen';
  $('#call').classList.remove('hidden');
  $('#call-text').innerHTML = `Calling ${t.sp.name}: press <b>F</b> in the green`;
}
function inZone() {
  const d = angleDelta(call.zone, call.angle);
  return Math.abs(d) <= call.width / 2;
}
function callPress() {
  if (!call.active) return;
  if (inZone()) {
    playClip(playerMesh,'call');
    sfx.beat(call.hits);
    call.hits++;
    call.flash = 1; call.flashColor = '#d5f164';
    particles.burst(call.target.x, call.target.mesh.position.y + 2.2, call.target.z, 0xff8bd1, 6, 1.5, 2);
    if (call.hits >= 3) { befriend(call.target); endCall(true); return; }
    call.zone = call.angle + 1.4 + Math.random() * 2.8;
  } else {
    sfx.miss();
    call.misses++;
    call.flash = 1; call.flashColor = '#ff7058';
    if (call.misses >= 2) {
      const t = call.target;
      endCall(false);
      t.callCd = 8;
      if (TEMPER[t.sp.temper].hostile) { t.provoked = 8; toast(`${t.sp.name} took that as a threat!`, 'bad'); }
      else { t.provoked = 5; toast(`${t.sp.name} lost interest.`, 'bad'); }
    }
  }
}
function endCall() {
  if (call.target && call.target.mode === 'listen') call.target.mode = 'wander';
  call.active = false;
  call.target = null;
  $('#call').classList.add('hidden');
}
function drawCall(dt) {
  if (!call.active) return;
  call.angle += call.speed * dt;
  call.flash = Math.max(0, call.flash - dt * 3);
  const c = callCtx, W = callCanvas.width, cx = W / 2, r = W * 0.36;
  c.clearRect(0, 0, W, W);
  c.lineCap = 'round';
  c.lineWidth = 22;
  c.strokeStyle = 'rgba(7,27,25,.6)';
  c.beginPath(); c.arc(cx, cx, r, 0, TAU); c.stroke();
  c.strokeStyle = '#7fffc4';
  c.beginPath(); c.arc(cx, cx, r, call.zone - call.width / 2, call.zone + call.width / 2); c.stroke();
  c.fillStyle = '#fff';
  const px = cx + Math.cos(call.angle) * r, py = cx + Math.sin(call.angle) * r;
  c.beginPath(); c.arc(px, py, 16, 0, TAU); c.fill();
  if (call.flash > 0) {
    c.globalAlpha = call.flash;
    c.fillStyle = call.flashColor;
    c.beginPath(); c.arc(cx, cx, r - 26, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 3; i++) {
    c.fillStyle = i < call.hits ? '#d5f164' : 'rgba(255,255,255,.3)';
    c.beginPath(); c.arc(cx + (i - 1) * 34, cx, 11, 0, TAU); c.fill();
  }
  c.fillStyle = '#ff7058';
  for (let i = 0; i < call.misses; i++) { c.beginPath(); c.arc(cx + (i - 0.5) * 26, cx + 40, 6, 0, TAU); c.fill(); }
  const t = call.target;
  if (!t || t.dead || dist(t.x, t.z, state.player.x, state.player.z) > 8) { endCall(); toast('The call faded.'); }
}

function befriend(e, silent = false) {
  e.ally = true;
  e.mode = 'follow';
  e.provoked = 0;
  if (silent) return;
  state.stats.friends++;
  sfx.friend();
  particles.burst(e.x, e.mesh.position.y + 2, e.z, 0xff8bd1, 22, 3, 4);
  awardBone(`${e.sp.name} joined your pack!`);
  save();
}

// ---------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------
const touch = { x: 0, y: 0, id: null, sprint: false };
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'Escape' && state.screen === 'play') { e.preventDefault(); pause(!state.paused); return; }
  if (e.code === 'KeyM' && state.screen === 'play') { toggleMute(); return; }
  if (state.screen !== 'play' || state.paused) return;
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'KeyJ') interact('jump');
  if (e.code === 'KeyR') interact('context');
  if (e.code === 'KeyE') interact('collect');
  if (e.code === 'KeyF') interact('friend');
  if (e.code === 'Space') interact('attack');
  if (e.code === 'KeyV') openEvolution();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => { if (document.hidden && state.screen === 'play' && !state.paused) pause(true); });

canvas.addEventListener('pointerdown', (e) => {
  if (state.screen !== 'play') return;
  motion.dragging = true;
  motion.lastX = e.clientX;
  motion.lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('looking');
});
canvas.addEventListener('pointermove', (e) => {
  if (!motion.dragging) return;
  const dx = e.clientX - motion.lastX, dy = e.clientY - motion.lastY;
  motion.lastX = e.clientX;
  motion.lastY = e.clientY;
  motion.yaw -= dx * 0.006;
  motion.pitch = clamp(motion.pitch + dy * 0.004, 0.12, 0.85);
});
const endLook = (e) => { motion.dragging = false; if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); canvas.classList.remove('looking'); };
canvas.addEventListener('pointerup', endLook);
canvas.addEventListener('pointercancel', endLook);
canvas.addEventListener('wheel', (e) => {
  if (state.screen !== 'play') return;
  motion.distance = clamp(motion.distance + Math.sign(e.deltaY), 6.5, 16);
  e.preventDefault();
}, { passive: false });

function clearInput() {
  for (const k of Object.keys(keys)) keys[k] = false;
  motion.dragging = false;
  touch.x = touch.y = 0;
  canvas.classList.remove('looking');
}

// Touch: virtual stick + action buttons
function enableTouchMode() { document.body.classList.add('touch-mode'); }
if (matchMedia('(pointer: coarse)').matches) enableTouchMode();
addEventListener('touchstart', enableTouchMode, { once: true, passive: true });
const stick = $('#stick'), knob = $('#stick-knob');
stick.addEventListener('pointerdown', (e) => { touch.id = e.pointerId; stick.setPointerCapture(e.pointerId); moveStick(e); });
stick.addEventListener('pointermove', (e) => { if (e.pointerId === touch.id) moveStick(e); });
const releaseStick = () => { touch.id = null; touch.x = touch.y = 0; knob.style.transform = ''; };
stick.addEventListener('pointerup', releaseStick);
stick.addEventListener('pointercancel', releaseStick);
function moveStick(e) {
  const r = stick.getBoundingClientRect(), max = r.width / 2;
  let dx = e.clientX - (r.left + max), dy = e.clientY - (r.top + max);
  const len = Math.hypot(dx, dy);
  if (len > max) { dx *= max / len; dy *= max / len; }
  touch.x = dx / max;
  touch.y = -dy / max;
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
}
$$('.touch-actions button').forEach((b) => b.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  const a = b.dataset.action;
  if (a === 'sprint') { touch.sprint = !touch.sprint; b.classList.toggle('on', touch.sprint); }
  else interact(a);
}));

function toggleMute() {
  audio.muted = !audio.muted;
  if (audio.muted) quietWind();
  else if (state.screen === 'play') startWind();
  try { localStorage.setItem('oddkin-muted', audio.muted ? '1' : '0'); } catch { /* ignore */ }
  updateMuteButton();
}
function updateMuteButton() {
  const b = $('#mute-btn');
  b.setAttribute('aria-pressed', String(audio.muted));
  b.setAttribute('aria-label', audio.muted ? 'Unmute sound' : 'Mute sound');
}

// ---------------------------------------------------------------------
// Save / load
// ---------------------------------------------------------------------
function save() {
  if (knockout) return;
  if (state.screen !== 'play' && state.creatorMode !== 'evolve') return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 2, planet: state.planet, name: state.name, genome: state.genome, tier: state.tier, adapt: state.adapt,
      bones: state.bones, boneGoal: state.boneGoal, health: Math.round(state.health), hunger: Math.round(state.hunger),
      clock: state.clock, stats: state.stats, journal: [...state.journal], victory: state.victory, keepExploring: state.keepExploring,
      allies: state.entities.filter((e) => e.ally && !e.dead).map((e) => e.sp.id)
    }));
  } catch { /* storage blocked */ }
}
function loadSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    return d && d.v === 2 && PLANETS[d.planet] ? d : null;
  } catch { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ } }
function refreshContinue() {
  const d = loadSave();
  $('#continue-btn').classList.toggle('hidden', !d);
  if (d) $('#continue-label').textContent = `${d.name.toUpperCase()} · ${PLANETS[d.planet].name.toUpperCase()} · TIER ${d.tier}`;
}

// ---------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------
function toast(text, tone = '') {
  const el = $('#toast');
  el.textContent = text;
  el.className = `toast show ${tone}`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => el.classList.remove('show'), 2600);
}
function updateHud() {
  const action=contextAction();
  $('#context-btn').hidden=!action;
  $('#context-btn span').textContent=action==='lay'?'Lay egg':'Drink';
  const mh = maxHealth();
  $('#hud-name').textContent = state.name.toUpperCase();
  $('#hud-diet').textContent = TRAITS.diet[state.genome.diet][0].toUpperCase();
  $('#hud-tier').textContent = state.victory ? 'APEX SPECIES' : `EVOLUTION ${state.tier} OF ${MAX_TIER}`;
  $('#pack-count').textContent = state.entities.filter((e) => e.ally && !e.dead).length;
  $('#pack-max').textContent = packMax();
  $('#bone-count').textContent = state.bones;
  $('#bone-goal').textContent = state.boneGoal;
  const n = Math.min(state.bones, state.boneGoal), ready = n >= state.boneGoal;
  $('#objective-progress').style.width = `${(n / state.boneGoal) * 100}%`;
  $('#objective-text').textContent = ready ? 'Your DNA is ready — evolve!'
    : state.victory ? 'Apex reached. The world is yours to explore.'
      : n === 0 && state.tier === 0 ? 'Find your first bone'
        : `Gather ${state.boneGoal - n} more evolution bone${state.boneGoal - n === 1 ? '' : 's'}`;
  $('#evolve-btn').classList.toggle('hidden', !ready);
  $('.bones').classList.toggle('ready', ready);
  $('#health-bar').style.width = `${(state.health / mh) * 100}%`;
  $('#health-text').textContent = Math.ceil(state.health);
  $('#hunger-bar').style.width = `${state.hunger}%`;
  $('#hunger-text').textContent = Math.ceil(state.hunger);
  $('#hunger-bar').style.background = state.hunger < 25 ? 'var(--coral)' : '';
}

let lastTargetKey = '';
function updateTargetCard() {
  const t = state.target;
  const card = $('#target-card');
  if (!t) { card.classList.add('hidden'); lastTargetKey = ''; return; }
  card.classList.remove('hidden');
  const creature = t.type === 'creature';
  const hpEl = $('#target-hp');
  hpEl.classList.toggle('hidden', !creature);
  if (creature) hpEl.firstElementChild.style.width = `${Math.max(0, t.hp / t.maxHp) * 100}%`;
  const key = creature ? `${t.sp.id}:${t.mode}:${t.provoked > 0}` : `${t.type}:${t.kind}`;
  if (key === lastTargetKey) return;
  lastTargetKey = key;
  if (t.type === 'bone') {
    $('#target-kind').textContent = 'ANCIENT REMAINS';
    $('#target-name').textContent = 'EVOLUTION BONE';
    $('#target-mood').textContent = 'Glowing with old DNA';
    $('#target-actions').innerHTML = '<b>E</b> Collect';
    card.classList.remove('hostile');
  } else if (t.type === 'food') {
    const ok = canEat(t.kind);
    $('#target-kind').textContent = 'EDIBLE FIND';
    $('#target-name').textContent = t.kind === 'plant' ? 'WILD FRUIT' : 'FRESH MEAT';
    $('#target-mood').textContent = ok ? 'You can digest this' : `Your ${TRAITS.diet[state.genome.diet][0].toLowerCase()} gut can't digest this`;
    $('#target-actions').innerHTML = ok ? '<b>E</b> Eat' : '';
    card.classList.toggle('hostile', !ok);
  } else {
    const tmp = TEMPER[t.sp.temper];
    const angry = t.mode === 'chase' || (tmp.hostile && t.provoked > 0);
    $('#target-kind').textContent = `${tmp.label} · ${TRAITS.diet[t.sp.genome.diet][0].toUpperCase()}`;
    $('#target-name').textContent = t.sp.name.toUpperCase();
    $('#target-mood').textContent = angry ? 'Hostile — it will attack!' : t.mode === 'flee' ? 'Fleeing' : tmp.mood;
    $('#target-actions').innerHTML = '<b>F</b> Call <b>SPACE</b> Bite';
    card.classList.toggle('hostile', angry);
  }
}

const radar = $('#radar'), rctx = radar.getContext('2d');
function drawRadar() {
  const W = radar.width, c = W / 2, range = radarRange();
  rctx.clearRect(0, 0, W, W);
  rctx.save();
  rctx.beginPath(); rctx.arc(c, c, c - 2, 0, TAU); rctx.clip();
  rctx.strokeStyle = 'rgba(255,255,255,.12)';
  rctx.lineWidth = 2;
  for (const f of [0.33, 0.66]) { rctx.beginPath(); rctx.arc(c, c, (c - 2) * f, 0, TAU); rctx.stroke(); }
  // Rotate so "up" is the camera's forward direction.
  const cos = Math.cos(motion.yaw), sin = Math.sin(motion.yaw);
  const plot = (x, z, color, r) => {
    const dx = x - state.player.x, dz = z - state.player.z;
    const rx = dx * cos - dz * sin, rz = dx * sin + dz * cos;
    let px = rx / range * (c - 10), py = rz / range * (c - 10);
    const len = Math.hypot(px, py);
    if (len > c - 10) { if (color !== '#e7ff70') return; px *= (c - 10) / len; py *= (c - 10) / len; r *= 0.7; }
    rctx.fillStyle = color;
    rctx.beginPath(); rctx.arc(c + px, c + py, r, 0, TAU); rctx.fill();
  };
  plot(0, 0, 'rgba(213,241,100,.35)', NEST_RADIUS / range * (c - 10));
  for (const e of state.entities) {
    if (e.type === 'bone' && !e.taken) plot(e.x, e.z, '#e7ff70', 7);
    else if (e.type === 'food' && !e.taken && canEat(e.kind)) plot(e.x, e.z, 'rgba(255,255,255,.55)', 3.5);
    else if (e.type === 'creature' && !e.dead) plot(e.x, e.z, e.ally ? '#7fffc4' : e.sp.temper === 'predator' ? '#ff7058' : e.sp.temper === 'territorial' ? '#f1bd54' : '#cfe7ff', 6);
  }
  rctx.restore();
  rctx.fillStyle = '#fff';
  rctx.beginPath(); rctx.moveTo(c, c - 12); rctx.lineTo(c - 8, c + 8); rctx.lineTo(c + 8, c + 8); rctx.closePath(); rctx.fill();
}

// ---------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------
function collides(x, z, r = 0.5) { return obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + r); }

let hudTimer = 0, hurtTimer = 0, hazardToast = 0, saveTimer = 0, respawnTimer = 0;
function hurtPlayer(amount, message) {
  if (knockout) return;
  if (!playerMesh.userData.clip && amount>1) playClip(playerMesh,'hurt');
  const dmg = Math.max(1, amount * Math.pow(0.75, state.adapt.thorn));
  state.health = Math.max(0, state.health - dmg);
  $('#vignette').classList.add('hurt');
  clearTimeout(hurtTimer);
  hurtTimer = setTimeout(() => $('#vignette').classList.remove('hurt'), 220);
  if (state.health <= 0) {
    knockout={message,remaining:durations.fall};
    playClip(playerMesh,'fall');
    endCall();
    clearInput();
  }
}
function faint(message) {
  knockout=null;
  playerMesh.userData.clip=null;
  playerMesh.position.set(0,terrainHeight(0,0),0);
  animateCreature(playerMesh,playerMesh.userData.lastTime,0);
  const lost = Math.floor(state.bones / 2);
  state.bones -= lost;
  state.health = maxHealth() * 0.6;
  state.hunger = Math.max(state.hunger, 55);
  state.player.x = state.player.z = 0;
  motion.velocity.set(0, 0, 0);
  endCall();
  for (const e of state.entities) if (e.type === 'creature' && e.mode === 'chase') { e.mode = 'wander'; e.provoked = 0; }
  sfx.hurt();
  toast(`${message} You woke at the nest${lost ? ` and dropped ${lost} bone${lost > 1 ? 's' : ''}` : ''}.`, 'bad');
  updateHud();
}

function updateSky(dt) {
  const p = PLANETS[state.planet];
  if (state.screen === 'play' && !state.paused) state.clock += dt;
  const phase = (state.clock / DAY_LENGTH) % 1;
  const elev = Math.sin(phase * TAU);
  const day = smoothstep(elev + 0.3, -0.1, 0.4) * p.dayLight;
  sky.day = day;
  const nightSky = new THREE.Color(p.nightSky), daySky = new THREE.Color(p.sky);
  scene.background.copy(nightSky).lerp(daySky, Math.min(1, day));
  scene.fog.color.copy(new THREE.Color(p.nightFog)).lerp(new THREE.Color(p.fog), Math.min(1, day));
  if (sky.hemi) {
    sky.hemi.intensity = lerp(0.75, 2.2, Math.min(1, day));
    sky.sun.intensity = lerp(0.35, 3.2, Math.min(1, day));
    sky.sun.color.set(day > 0.5 ? 0xfff0c2 : 0xffc7a0).lerp(new THREE.Color(0x9fb4ff), 1 - Math.min(1, day * 1.6));
    const px = state.screen === 'play' ? state.player.x : 0, pz = state.screen === 'play' ? state.player.z : 0;
    const a = phase * TAU;
    sky.sun.position.set(px + Math.cos(a) * 45, Math.max(18, Math.abs(Math.sin(a)) * 60), pz + 28);
    sky.sun.target.position.set(px, 0, pz);
  }
  stars.material.opacity = clamp(1 - day * 1.6, 0, 1);
  if (nestRing) nestRing.material.opacity = 0.2 + (1 - day) * 0.3;
  const dayNum = Math.floor(state.clock / DAY_LENGTH) + 1;
  const label = day > 0.8 ? 'DAY' : day < 0.2 ? 'NIGHT' : Math.cos(phase * TAU) > 0 ? 'DAWN' : 'DUSK';
  const text = `DAY ${dayNum} · ${label}${day < 0.2 ? ' · PREDATORS PROWL' : ''}`;
  if (text !== updateSky.last) { $('#clock-label').textContent = text; updateSky.last = text; }
  // Bone beacons at night or with Keen Senses
  const beacons = day < 0.35 || state.adapt.senses > 0;
  for (const e of state.entities) if (e.type === 'bone' && e.mesh.userData.beam) e.mesh.userData.beam.visible = beacons && !e.taken;
}

function updatePlayer(dt, time) {
  const resting=['lay','drink'].includes(playerMesh.userData.clip?.name);
  if (resting) motion.velocity.set(0,0,0);
  const inCall = call.active || resting;
  const side = inCall ? 0 : (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + touch.x;
  const forward = inCall ? 0 : (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + touch.y;
  const input = Math.min(1, Math.hypot(side, forward));
  const camF = new THREE.Vector3(-Math.sin(motion.yaw), 0, -Math.cos(motion.yaw));
  const camR = new THREE.Vector3(-camF.z, 0, camF.x);
  const wish = new THREE.Vector3().addScaledVector(camF, forward).addScaledVector(camR, side);
  if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(input);
  const sprinting = (keys.ShiftLeft || keys.ShiftRight || touch.sprint) && input > 0.1;
  const stats = getStats();
  const maxSpeed = (sprinting ? 9.2 : 5.4) * (1 + state.adapt.fleet * 0.18) * (0.84 + stats.speed * 0.03);
  motion.velocity.lerp(wish.multiplyScalar(maxSpeed), 1 - Math.exp(-(input > 0 ? 11 : 8) * dt));
  if (motion.velocity.length() < 0.035) motion.velocity.set(0, 0, 0);
  const r = 0.45 * playerScale();
  const nx = state.player.x + motion.velocity.x * dt, nz = state.player.z + motion.velocity.z * dt;
  if (Math.hypot(nx, state.player.z) < WORLD_RADIUS && !collides(nx, state.player.z, r)) state.player.x = nx; else motion.velocity.x = 0;
  if (Math.hypot(state.player.x, nz) < WORLD_RADIUS && !collides(state.player.x, nz, r)) state.player.z = nz; else motion.velocity.z = 0;
  if (Math.hypot(nx, nz) >= WORLD_RADIUS - 0.5 && input > 0 && hazardToast <= 0) { toast('The wilds end here — turn back.'); hazardToast = 3; }

  const speed = motion.velocity.length();
  if (speed > 0.2) {
    const target = Math.atan2(-motion.velocity.x, -motion.velocity.z);
    playerMesh.rotation.y += angleDelta(playerMesh.rotation.y, target) * (1 - Math.exp(-13 * dt));
  } else if (call.active && call.target) {
    const target = Math.atan2(-(call.target.x - state.player.x), -(call.target.z - state.player.z));
    playerMesh.rotation.y += angleDelta(playerMesh.rotation.y, target) * (1 - Math.exp(-8 * dt));
  }
  const stride = Math.min(sprinting?1.7:1, speed / 5.4);
  motion.lunge = Math.max(0, motion.lunge - dt * 4);
  motion.attackCd = Math.max(0, motion.attackCd - dt);
  const lunge = Math.sin(motion.lunge * Math.PI) * 0.6;
  playerMesh.position.set(
    state.player.x - Math.sin(playerMesh.rotation.y) * lunge,
    terrainHeight(state.player.x, state.player.z),
    state.player.z - Math.cos(playerMesh.rotation.y) * lunge
  );

  animateCreature(playerMesh, time, stride, 0, true);

  // Hunger, hazards, healing
  const p = PLANETS[state.planet];
  const drain = (input > 0 ? (sprinting ? 0.72 : 0.38) : 0.19) * p.hunger * Math.pow(0.75, state.adapt.gut);
  state.hunger = Math.max(0, state.hunger - dt * drain);
  if (state.hunger === 0) hurtPlayer(dt * 4, 'Hunger got the better of you.');
  const atNest = Math.hypot(state.player.x, state.player.z) < NEST_RADIUS;
  if (atNest) state.health = Math.min(maxHealth(), state.health + dt * 8);
  else if (state.hunger > 60) state.health = Math.min(maxHealth(), state.health + dt * 0.6);
  hazardToast -= dt;
  for (const h of hazards) {
    if (playerMesh.userData.air<.12 && dist(state.player.x, state.player.z, h.x, h.z) < h.r) {
      hurtPlayer(dt * 16, 'The lava was too much.');
      if (Math.random() < dt * 20) particles.burst(state.player.x, playerMesh.position.y + 0.3, state.player.z, 0xffa240, 2, 1.5, 2);
      if (hazardToast <= 0) { toast('Too hot! Get out of the lava!', 'bad'); hazardToast = 2.5; }
    }
  }
  return { sprinting, atNest };
}

function updateCreatures(dt, time, ctx) {
  const px = state.player.x, pz = state.player.z;
  const night = sky.day < 0.35;
  const allies = [];
  let near = null, nearD = 5.2;
  let hostileNear = null, hostileD = 12;

  for (const e of state.entities) {
    if (e.type === 'bone' || e.type === 'food') {
      if (e.taken) continue;
      e.mesh.rotation.y += dt * (e.type === 'bone' ? 1 : 0.55);
      e.mesh.position.y = terrainHeight(e.x, e.z) + (e.type === 'bone' ? 0.6 : 0.35) + Math.sin(time * 2 + e.phase) * (e.type === 'bone' ? 0.15 : 0.06);
      const d = dist(e.x, e.z, px, pz);
      if (d < nearD) { nearD = d; near = e; }
      continue;
    }
    if (e.dead) {
      if (e.dying > 0) {
        e.dying -= dt;
        animateCreature(e.mesh,time,0,e.offset,true);
        e.mesh.scale.setScalar(e.sp.size*Math.max(.01,smoothstep(e.dying,0,.42)));
        if (e.dying <= 0) { e.mesh.visible = false; worldRoot.remove(e.mesh); }
      }
      continue;
    }
    e.cd = Math.max(0, e.cd - dt);
    e.callCd = Math.max(0, e.callCd - dt);
    e.provoked = Math.max(0, e.provoked - dt);
    e.pop = Math.max(0, e.pop - dt * 5);
    const dx = px - e.x, dz = pz - e.z, d = Math.hypot(dx, dz);
    const toPlayer = Math.atan2(dx, dz);
    const sp = e.sp, tmp = sp.temper;
    let desired = null, speed = 0;

    if (!e.mesh.visible && d < 90) e.mesh.visible = true;
    if (d > 95) { e.mesh.visible = false; continue; }

    if (e.ally) {
      allies.push(e);
      // Fight whatever is threatening the player, otherwise follow.
      const foe = e.foe && !e.foe.dead && dist(e.foe.x, e.foe.z, px, pz) < 16 ? e.foe : null;
      if (foe) {
        const fd = dist(foe.x, foe.z, e.x, e.z);
        desired = Math.atan2(foe.x - e.x, foe.z - e.z);
        speed = fd > 1.8 + foe.sp.size ? sp.speed * 1.5 : 0;
        if (fd < 2.2 + foe.sp.size && e.cd <= 0) {
          e.cd = 1.1;
          e.pop = 1;
          playClip(e.mesh,"bite");
          damageCreature(foe, 2 + state.adapt.fang * 2 + Math.round(sp.attack * 0.3), false);
        }
      } else {
        const slot = allies.length * 1.3;
        const fx = px + Math.sin(playerMesh.rotation.y + 2.4 + slot) * 3.2, fz = pz + Math.cos(playerMesh.rotation.y + 2.4 + slot) * 3.2;
        const fd = dist(fx, fz, e.x, e.z);
        if (fd > 1) { desired = Math.atan2(fx - e.x, fz - e.z); speed = Math.min(sp.speed * 1.8, fd * 1.6); }
        if (d > 40) { e.x = px + (Math.random() - 0.5) * 4; e.z = pz + (Math.random() - 0.5) * 4; }
      }
    } else if (e.mode === 'listen') {
      desired = null;
      e.angle += angleDelta(e.angle, toPlayer) * (1 - Math.exp(-6 * dt));
    } else {
      let mode = 'wander';
      const homeD = dist(e.x, e.z, e.homeX, e.homeZ);
      if (tmp === 'predator') {
        const aggro = (10 + state.tier * 1.5) * (night ? 1.5 : 1) * (ctx.sprinting ? 1.2 : 1);
        if ((d < aggro || (e.provoked > 0 && d < 30)) && !ctx.atNest) mode = 'chase';
      } else if (tmp === 'territorial') {
        if ((dist(px, pz, e.homeX, e.homeZ) < 7 || e.provoked > 0) && !ctx.atNest && d < 20) mode = 'chase';
      } else if (tmp === 'timid') {
        const fear = (ctx.sprinting ? 10 : 6) + (state.genome.diet === 2 ? 3 : 0);
        if (d < fear || e.provoked > 0) mode = 'flee';
      } else if (tmp === 'curious') {
        if (e.provoked > 0) mode = 'flee';
        else if (d < 12 && d > 3.4) mode = 'approach';
        else if (d <= 3.4) mode = 'idle';
      }
      if (mode === 'chase' && dist(e.x, e.z, 0, 0) < NEST_RADIUS + 1.5) mode = 'wander';
      e.mode = mode;

      if (mode === 'chase') {
        desired = toPlayer;
        speed = d > 1.8 + sp.size ? sp.speed * (1 + state.tier * 0.06) * (night ? 1.1 : 1) : 0;
        if (d < 2.3 + sp.size * 0.8 && e.cd <= 0) {
          e.cd = 1.25;
          playClip(e.mesh,"bite");
          sfx.hurt();
          hurtPlayer(sp.attack * (1 + state.tier * 0.12), `${sp.name} knocked you out!`);
          particles.burst(px, playerMesh.position.y + 1.4, pz, 0xff7058, 8, 3, 2);
        }
        if (!hostileNear || d < hostileD) { hostileNear = e; hostileD = d; }
      } else if (mode === 'flee') {
        desired = toPlayer + Math.PI;
        speed = sp.speed;
      } else if (mode === 'approach') {
        desired = toPlayer;
        speed = sp.speed * 0.5;
      } else if (mode === 'wander') {
        e.turnT -= dt;
        if (e.turnT <= 0) { e.turnT = 2 + Math.random() * 4; e.wanderAngle = homeD > 8 ? Math.atan2(e.homeX - e.x, e.homeZ - e.z) : Math.random() * TAU; e.resting = Math.random() < 0.35; }
        desired = e.wanderAngle;
        speed = e.resting ? 0 : sp.speed * 0.3;
      }
    }

    // Steering + movement
    if (desired != null) e.angle += angleDelta(e.angle, desired) * (1 - Math.exp(-5 * dt));
    if (speed > 0) {
      const nx = e.x + Math.sin(e.angle) * speed * dt, nz = e.z + Math.cos(e.angle) * speed * dt;
      const blocked = collides(nx, nz, 0.4 * sp.size) || Math.hypot(nx, nz) > WORLD_RADIUS - 1 || hazards.some((h) => dist(nx, nz, h.x, h.z) < h.r + 1);
      if (!blocked) { e.x = nx; e.z = nz; } else { e.angle += 1.4; e.turnT = 0; }
    }
    e.stride = lerp(e.stride, Math.min(1.2, speed / 4), 1 - Math.exp(-8 * dt));
    e.mesh.position.set(e.x, terrainHeight(e.x, e.z), e.z);
    // Model faces -Z, movement angle is measured from +Z.
    e.mesh.rotation.y = e.angle + Math.PI;
    e.mesh.scale.setScalar(sp.size * (1 + e.pop * 0.12));
    animateCreature(e.mesh, time, e.stride, e.offset, true);

    if (!e.ally && d < nearD) { nearD = d; near = e; }
  }

  // Allies pick a foe: whoever is chasing the player, else the player's last bite target.
  for (const a of allies) {
    if (!a.foe || a.foe.dead) a.foe = hostileNear || (state.target && state.target.type === 'creature' && state.target.provoked > 0 && !state.target.ally ? state.target : null);
  }
  state.target = near;
}

function updateDiscovery() {
  for (const e of state.entities) {
    if (e.type !== 'creature' || e.dead || state.journal.has(e.sp.id)) continue;
    if (dist(e.x, e.z, state.player.x, state.player.z) < 14) {
      state.journal.add(e.sp.id);
      sfx.discover();
      toast(`New species logged: ${e.sp.name} (${TEMPER[e.sp.temper].label.toLowerCase()})`, e.sp.temper === 'predator' ? 'bad' : '');
    }
  }
}

function respawn(dt) {
  respawnTimer -= dt;
  if (respawnTimer > 0) return;
  respawnTimer = 15;
  const rnd = Math.random;
  // Cull collected items so the entity list doesn't grow forever.
  state.entities = state.entities.filter((e) => {
    if ((e.type === 'bone' || e.type === 'food') && e.taken) { worldRoot.remove(e.mesh); return false; }
    if (e.type === 'creature' && e.dead && e.dying <= 0) return false;
    return true;
  });
  const far = () => { for (let t = 0; t < 20; t++) { const s = randomSpot(rnd, 10, 78, 6); if (dist(s.x, s.z, state.player.x, state.player.z) > 25) return s; } return randomSpot(rnd, 10, 78, 6); };
  const count = (type) => state.entities.filter((e) => e.type === type && !e.taken).length;
  while (count('bone') < 8) { const s = far(); spawnItem('bone', s.x, s.z); }
  if (count('food') < 30) for (let i = 0; i < 6; i++) { const s = far(); spawnItem('food', s.x, s.z, rnd() > 0.65 ? 'meat' : 'plant'); }
  const wild = state.entities.filter((e) => e.type === 'creature' && !e.dead && !e.ally).length;
  if (wild < 22) spawnHerd(pick(rnd, state.species), rnd, 30);
}

function update(dt, time) {
  if (state.screen !== 'play' || state.paused || !playerMesh) return;
  if (knockout) {
    animateCreature(playerMesh,time,0);
    knockout.remaining-=dt;
    if (knockout.remaining<=0) faint(knockout.message);
    return;
  }
  state.stats.time += dt;
  const ctx = updatePlayer(dt, time);
  if (knockout) return;
  updateBrood(dt,time);
  updateCreatures(dt, time, ctx);
  updateDiscovery();
  respawn(dt);
  drawCall(dt);
  updateTargetCard();
  hudTimer -= dt;
  if (hudTimer <= 0) { hudTimer = 0.1; drawRadar(); updateHud(); }
  saveTimer -= dt;
  if (saveTimer <= 0) { saveTimer = 10; save(); }
}

// ---------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------
let lastTime = performance.now(), frameCount = 0;
function animate(now) {
  requestAnimationFrame(animate);
  frameCount++;
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  const time = now / 1000;
  updateSky(dt);
  animateHabitat?.(dt);
  update(dt, time);
  particles.update(dt);
  if (nestRing) nestRing.rotation.z += dt * 0.1;

  if (state.screen === 'play' && playerMesh) {
    const focusY = terrainHeight(state.player.x, state.player.z) + 1.45 * playerScale() + 0.2;
    const focus = new THREE.Vector3(state.player.x, focusY, state.player.z);
    const dist3 = motion.distance * (0.9 + playerScale() * 0.12);
    const h = Math.cos(motion.pitch) * dist3;
    const desired = new THREE.Vector3(focus.x + Math.sin(motion.yaw) * h, focus.y + Math.sin(motion.pitch) * dist3, focus.z + Math.cos(motion.yaw) * h);
    desired.y = Math.max(desired.y, terrainHeight(desired.x, desired.z) + 1.1);
    camera.position.lerp(desired, 1 - Math.exp(-7 * dt));
    camera.lookAt(focus.add(motion.velocity.clone().multiplyScalar(0.22)));
  } else {
    if (playerMesh && state.screen === 'planet') animateCreature(playerMesh, time, 0);
    if (state.screen === 'creator') {
      camera.position.set(0,3.6,9);
      camera.lookAt(0,3.3,-8);
    } else {
    camera.position.set(Math.sin(time * 0.08) * 18, 10, Math.cos(time * 0.08) * 18);
    camera.lookAt(0, 1.5, 0);
    }
  }
  renderer.render(scene, camera);
  renderPreview(time);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
});
renderer.setSize(innerWidth, innerHeight, false);

// Test hook: open with #debug to drive the game from devtools or Playwright.
if (location.hash === '#debug') window.oddkin = { state, call, interact, openEvolution, applyEvolution, startCall, callPress, inZone, ADAPTATIONS, frames: () => frameCount };

initPreview3D();
initUI();
buildWorld(false);
requestAnimationFrame(animate);
