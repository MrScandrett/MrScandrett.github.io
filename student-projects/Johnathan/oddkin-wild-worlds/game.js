import * as THREE from './vendor/three.module.min.js';
import { createPlayerBody } from './player-body.mjs';
import { drawPushable, placePushables } from './pushables.mjs';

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
const pond = [27,-22,9];
const volcanicPools = [pond,[-38,30,7],[44,34,6],[-20,-52,7]];
let activePools = [pond], terrainPlanet=PLANETS[0];
function shoreRadius(r,a) {
  return r*(1+.105*Math.sin(3*a+r)+.065*Math.cos(5*a)+.035*Math.sin(9*a));
}
function shoreDistance(x,z,[cx,cz,r]) {
  return Math.hypot(x-cx,z-cz)-shoreRadius(r,Math.atan2(z-cz,x-cx));
}
function terrainHeight(x,z) {
  for (const pool of activePools) {
    const [cx,cz,r]=pool;
    if (Math.abs(x-cx)>r+8 || Math.abs(z-cz)>r+8) continue;
    const d=shoreDistance(x,z,pool);
    if (d<6) {
      const bed=hillHeight(cx,cz)+.18+clamp(d*.19,-.48,.32);
      return lerp(bed,hillHeight(x,z),smoothstep(d,1.5,6));
    }
  }
  return hillHeight(x,z);
}

// Seamless, seeded grain at several scales. Reuse the texture across visits.
let soilMap;
function soilTexture() {
  if (soilMap) return soilMap;
  const n=256, data=new Uint8Array(n*n*4), rand=seeded(138);
  const layers=[4,12,32,96].map(size=>{
    const grid=Array.from({length:size*size},rand);
    const at=(x,y)=>grid[(y%size)*size+x%size];
    return (u,v)=>{
      const x=Math.floor(u*size), y=Math.floor(v*size);
      const a=smoothstep(u*size-x,0,1), b=smoothstep(v*size-y,0,1);
      return lerp(lerp(at(x,y),at(x+1,y),a),lerp(at(x,y+1),at(x+1,y+1),a),b);
    };
  });
  for(let i=0;i<n*n;i++){
    const u=i%n/n,v=Math.floor(i/n)/n;
    const moss=layers.reduce((sum,f)=>sum+f(u,v),0)/4;
    const c=clamp(110+175*moss+rand()*38,0,255);
    data.set([c,Math.min(255,c*(.89+.22*moss)),c*.91,255],4*i);
  }
  soilMap=new THREE.DataTexture(data,n,n);
  soilMap.wrapS=soilMap.wrapT=THREE.RepeatWrapping;
  soilMap.repeat.set(15,15);
  soilMap.generateMipmaps=true;
  soilMap.magFilter=THREE.LinearFilter;
  soilMap.minFilter=THREE.LinearMipmapLinearFilter;
  soilMap.needsUpdate=true;
  return soilMap;
}

function addBasin(root,p,[x,z,r]) {
  const vertices=[], indices=[], colors=[];
  const tint=new THREE.Color(p.water);
  for(let j=0;j<=10;j++) {
    const f=j/10;
    for(let i=0;i<96;i++) {
      const a=i*TAU/96, radius=f*shoreRadius(r,a);
      vertices.push(radius*Math.cos(a),0,radius*Math.sin(a));
      colors.push(1,1,1,p.lava ? 1 : .86-.63*smoothstep(f,.52,1));
      const k=j*96+i, next=j*96+(i+1)%96;
      if(j) indices.push(k-96,next,k);
      if(j>1) indices.push(k-96,next-96,next);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  g.setIndex(indices);
  g.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({
    color:tint,vertexColors:true,transparent:!p.lava,depthWrite:!!p.lava,
    roughness:p.lava ? .65 : .22,emissive:p.lava?0xff4108:p.glow?p.water:0,
    emissiveIntensity:p.lava?1.35:.32
  });
  const surface=mesh(g,material,false);
  surface.position.set(x,hillHeight(x,z)+.19,z);
  surface.userData.dispose=surface.userData.ownGeometry=surface.userData.ownMaterial=true;
  root.add(surface);
  if(p.lava) {
    const heat={value:0};
    material.onBeforeCompile=shader=>{
      shader.uniforms.heatTime=heat;
      shader.fragmentShader='uniform float heatTime;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        vec2 rockUV=cameraPosition.xz+(vec4(-vViewPosition,0.)*viewMatrix).xz;
        float drift=heatTime*.42;
        float crust=sin(rockUV.x*2.7+cos(rockUV.y*3.+drift))+cos(rockUV.y*2.3+sin(rockUV.x*4.-drift));
        outgoingLight=mix(outgoingLight*vec3(1.6,2.4,1.),vec3(.115,.017,.012),smoothstep(.15,.51,abs(crust)));
        #include <opaque_fragment>`);
    };
    return heat;
  }
  // Reflect the current sky at grazing angles, without a second camera pass.
  const clock={value:0};
  material.onBeforeCompile=shader=>{
    shader.uniforms.waveTime=clock;
    shader.uniforms.skyTint={value:scene.background};
    shader.fragmentShader='uniform float waveTime; uniform vec3 skyTint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec2 lake=cameraPosition.xz+(vec4(-vViewPosition,0.0)*viewMatrix).xz;
      float wave=sin(lake.x*3.2+lake.y*1.7+waveTime)+cos(lake.y*5.1-waveTime*1.3);
      float edge=1.0-abs(dot(normalize(vViewPosition),normal));
      outgoingLight=mix(outgoingLight,skyTint,clamp(.12+.62*edge*edge+.08*wave,0.,.82));
      outgoingLight+=skyTint*.32*smoothstep(1.72,2.,wave);
      #include <opaque_fragment>`);
  };
  return clock;
}

function addLandscape(sc,p) {
  const rand=seeded(315+state.planet), white=mat(0xffffff);
  const stone=geo('gravel',()=>new THREE.IcosahedronGeometry(1,0));
  const leaf=geo('frond',()=>new THREE.OctahedronGeometry(1));
  const twig=geo('wood',()=>new THREE.CylinderGeometry(.65,1,1,6));
  const y0=terrainHeight(0,0);
  for(let i=0;i<104;i++){
    const a=i*2.4, r=.84+rand()*.7, x=r*Math.cos(a),z=r*Math.sin(a);
    const y=y0+.11+(r-.84)*.43+rand()*.1;
    sc.add('wicker',twig,white,tm(x,y,z,0,-a+Math.PI/2,Math.PI/2,.048,.54+rand()*.52,.05),
      pick(rand,[0x744329,0xa16a3c,0xd39b58]));
    if(i%3===0) sc.add('lining',leaf,white,tm(x*.78,y-.05,z*.78,0,-a,.38,.39,.06,.14),p.accent);
    if(i<12) sc.add('shell',stone,white,tm(x*1.25,terrainHeight(x*1.25,z*1.25)+.055,z*1.25,rand(),a,0,.13,.045,.09),0xffe6bc);
  }
  for(let i=0;i<70;i++){
    const a=i*2.4,r=144+rand()*36,s=14+rand()*25;
    sc.add('ridge',geo('peak',()=>new THREE.ConeGeometry(1,1,7)),white,
      tm(r*Math.cos(a),-6,r*Math.sin(a),.15,a,.21,s,s*(.9+rand()),s*.8),p.rock,false);
  }
  for(let i=0;i<380;i++){
    const a=rand()*TAU,d=5+Math.sqrt(rand())*80;
    const x=d*Math.cos(a),z=d*Math.sin(a);
    if((p.glow && Math.abs(channelOffset(x,z))<2.5) || activePools.some(pool=>shoreDistance(x,z,pool)<1.8)) continue;
    for(let j=0;j<6;j++){
      const u=x+rand()*2-1,v=z+rand()*2-1,s=.04+rand()**3*.25;
      sc.add('gravel',stone,white,tm(u,terrainHeight(u,v),v,0,rand()*TAU,0,s,s*.58,s*.82),p.rock,false);
    }
    if(i%3===0) continue;
    const size=.32+rand()*.68;
    for(let j=0;j<10;j++){
      const b=j*2.4+a, h=size*(.5+rand()*.5), lean=i%2?.48:1.02;
      const u=x+Math.cos(b)*h*Math.cos(lean),v=z+Math.sin(b)*h*Math.cos(lean);
      sc.add('leaves',leaf,white,tm(u,terrainHeight(x,z)+h*Math.sin(lean),v,0,-b,lean,h,.058,h*(i%2?.29:.12)),
        new THREE.Color(p.ground).lerp(new THREE.Color(p.accent),.18+.52*rand()).getHex(),false);
      if(j<3 && i%2) sc.add('buds',stone,white,tm(u,terrainHeight(x,z)+h*.88,v,0,b,0,.1,.18,.1),pick(rand,p.flowers),false);
    }
  }
}

function channelOffset(x,z) {
  return x-27-7*Math.sin((z+22)*.105)-3*Math.sin((z+22)*.26);
}
function hillHeight(x, z) {
  const d=Math.hypot(x,z);
  const extra=terrainPlanet.tree==='cactus' ? 1.6*Math.sin(.17*x+.055*z+Math.sin(.14*z))
    : terrainPlanet.lava ? .58*Math.abs(Math.sin(.28*x)*Math.cos(.24*z))
    : terrainPlanet.glow ? -.72*Math.exp(-.14*channelOffset(x,z)**2) : 0;
  return extra*smoothstep(d,8,22)+Math.sin(x * 0.045) * 2 + Math.cos(z * 0.052) * 1.55 + Math.sin((x + z) * 0.025) * 1.2 + Math.sin(Math.hypot(x, z) * 0.07) * 0.65;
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
    for (const [key,set] of this.sets) {
      const im = new THREE.InstancedMesh(set.geometry, set.material, set.items.length);
      set.items.forEach((it, i) => { im.setMatrixAt(i, it.matrix); im.setColorAt(i, _c.set(it.color)); });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.name=key;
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
    const random=seeded(937+style);
    const specks=Array.from({length:128},()=>[random(),random(),.004+.013*random()]);
    for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
      const u=x/n, v=y/n;
      const spot = Math.hypot((u*10 + Math.floor(v*6)*.5)%1-.5, v*6%1-.5);
      const stripe = Math.cos(u*TAU*10+1.6*Math.sin(v*12));
      const mask = style===1 ? spot < .26 : style===2 ? stripe > .35 :
        style===3 ? Math.abs(spot-.28)<.055 : style===4 ? Math.sin(28*v+2*Math.cos(8*u*TAU))>0 : v<.48+.06*Math.cos(6*u*TAU);
      let k = mask ? 52 : 255;
      if(style===6) {
        k=235;
        for(const [a,b,r] of specks) {
          const dx=Math.abs(u-a);
          if(2*Math.min(dx,1-dx)**2+(v-b)**2<r*r) { k=73; break; }
        }
      } else if(style===7) {
        const row=v*13, col=(u*22+.5*Math.floor(row))%1-.5;
        const arc=(row%1)-.85+1.95*col*col;
        k=130+95*smoothstep(Math.abs(arc),0,.14)+29*col;
      } else if(style===8) {
        const strand=u*116+1.3*Math.sin(v*17+Math.sin(u*TAU*9));
        k=clamp(194+27*Math.sin(TAU*strand)+23*Math.sin(3*TAU*strand+v*38)+random()*22,0,255);
      }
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
  for (const [feature,names] of Object.entries({tail:['None','Whip','Curl','Plume'],eyes:['Round','Wide','Slit'],coat:['Solid','Spots','Stripes','Rings','Waves','Mantle','Freckles','Scales','Fur']})) {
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
      skin.bumpMap=base.map || skinGrain;
      skin.bumpScale=base.map ? .016 : .008;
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

function makeCreature(g, { scale = 1, mut = null, cheapShadows = false, juvenile = false } = {}) {
  const root = new THREE.Group();
  const torso = new THREE.Group();
  const rig=new THREE.Group();
  root.add(rig);
  rig.add(torso);
  const color = hexNum(g.color);
  const skin = hideMaterial(mat(color,.62),!cheapShadows);
  const dark = mat(0x173d35, 0.6);
  const white = mat(0xfffdf0, 0.3);
  const pupil = mat(0x081b22, .085);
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

  const ears=[], eyes=[], feelers=[];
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
    mount.userData={side,base:mount.rotation.z};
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
  if(juvenile) face.scale.multiplyScalar(1.24);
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
    socket.scale.setScalar(eyeSize*(juvenile ? 1.075 : 1));
    const eye=mesh(geo('eye',()=>new THREE.SphereGeometry(.28,20,14)),white);
    const iris=mesh(geo('iris',()=>new THREE.SphereGeometry(.197,16,12)),accent);
    iris.position.set(-side*.033,0,-.191);
    const dot=mesh(geo('pupil',()=>new THREE.SphereGeometry(.144,16,12)),pupil);
    dot.position.set(-side*.044,0,-.273);
    if(g.eyes===2) dot.scale.set(.48,1.24,1);
    const glint=mesh(geo('glint',()=>new THREE.SphereGeometry(.04,8,6)),white,false);
    glint.position.set(dot.position.x+.035,.063,-.396);
    glint.material=mat(0xffffff,.1,0xffffff,{glow:.75});
    const gaze=new THREE.Group();
    gaze.add(iris,dot,glint);
    socket.add(eye,gaze);
    socket.userData={side,gaze,dot};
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

  // Amber abdominal ridges mark Iron Gut ranks.
  for(let i=0;i<(mut?.gut || 0);i++){
    const y=-.58+i*.26;
    const band=mesh(geo('gut-band'+i,()=>{
      const r=Math.sqrt(1-y*y);
      const path=Array.from({length:15},(_,j)=>{
        const a=(j/14-.5)*2.45;
        return new THREE.Vector3(r*Math.sin(a)*(1-.26*y),y,.45*y-r*Math.cos(a)-.045);
      });
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),20,.082,7,false);
    }),mat(0xed8325,.42,0x853600),false);
    band.userData.trait='gut';
    belly.add(band);
  }

  // Evolution mutations
  if (mut) {
    for (let i = 0; i < mut.thorn * 3; i++) {
      const t = (i + 0.5) / (mut.thorn * 3);
      const thorn = mesh(geo('thorn', () => new THREE.ConeGeometry(0.1, 0.55, 5)), accent);
      const a = lerp(-1.1, 1.1, t);
      thorn.position.set(Math.sin(i * 2.4) * 0.35 * g.width, 1.55 + Math.cos(a) * 0.98, Math.sin(a) * radiusZ);
      thorn.rotation.x = a;
      thorn.userData.trait='thorn';
      torso.add(thorn);
    }
    if (mut.kindred) {
      for (let i = 0; i < 2 + mut.kindred; i++) {
        const feather = mesh(geo('feather', () => new THREE.ConeGeometry(0.07, 0.8, 4)), mat(0xff8bd1, 0.5, 0x5a1440));
        feather.position.set((i - (1 + mut.kindred) / 2) * 0.18, 2.62, -radiusZ * 0.25);
        feather.rotation.set(-0.35, 0, (i - (1 + mut.kindred) / 2) * 0.35);
        feather.scale.y = 0.8 + mut.kindred * 0.2;
        feather.userData.trait='kindred';
        torso.add(feather);
      }
    }
    if (mut.senses) {
      for (const side of [-1, 1]) {
        const stalk = mesh(geo('sensor', () => new THREE.CylinderGeometry(0.025, 0.035, 0.7, 6).translate(0,.35,0)), dark, false);
        stalk.position.set(side * .18, 2.36, -radiusZ * .43);
        stalk.rotation.set(-0.5, 0, side * -0.4);
        const bulb = mesh(geo('bulb', () => new THREE.SphereGeometry(0.1 + 0.02, 10, 8)), glow, false);
        bulb.position.set(0,.7,0);
        bulb.scale.setScalar(0.8 + mut.senses * 0.25);
        stalk.add(bulb);
        feelers.push(stalk);
        bulb.userData.trait='senses';
        stalk.userData.trait='senses';
        torso.add(stalk);
      }
    }
    if (mut.fang) {
      for (const side of [-1, 1]) {
        const tusk = mesh(geo('tusk', () => new THREE.ConeGeometry(0.08, 0.5, 6)), white);
        tusk.position.set(side*.33,-.415,-.34);
        tusk.rotation.set(-0.6, 0, side * 0.3);
        tusk.scale.setScalar(0.8 + mut.fang * 0.25);
        tusk.userData.trait='fang';
        face.add(tusk);
      }
    }
  }

  const height = g.height || 1;
  torso.scale.y = height;
  lift += .85*(1-height);
  torso.position.y = lift;
  root.scale.setScalar(scale);
  root.userData = { juvenile, feelers, restX:body.scale.x, pupilY:eyes[0].userData.dot.scale.y,
    bank:0, drive:0, focus:0, fear:0, interest:0, look:0, hungry:0,
    rig, height, jaw, jawY:jaw.scale.y, jawBase:jaw.position.y, bill:g.mouth===1, faceZ:face.position.z, cycle:0, torso, body, limbs, arms, lift, tail, eyes, ears, face, restY:body.scale.y, hop: g.legs === 2 };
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
  // A real leap (clip.real) poses from the body's flight; its height is already in the position.
  if (clip) clip.elapsed=clip.flight==null ? clip.elapsed+dt : durations.jump*(.16+.65*clip.flight);
  const p=clip ? clamp(clip.elapsed/durations[clip.name],0,1) : 0;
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
  u.air=u.aloft ?? air;
  rig.position.y=(clip?.real ? 0 : air*1.42)+fall*.44;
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
  if (!PLANETS[state.planet].lava && shoreDistance(x,z,pond)<1.25) return 'drink';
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
    brood.baby.userData.watch=state.player;
    animateCreature(brood.baby,time,0,1.6,true);
    return;
  }
  egg.rotation.z=.25*Math.sin(brood.age*17)*smoothstep(brood.age,8,12);
  if (brood.age<12) return;
  const {x,y,z}=egg.position;
  worldRoot.remove(egg);
  const baby=brood.baby=makeCreature({...brood.genome,stride:.78,spine:brood.genome.spine*.86},{scale:.38,juvenile:true});
  baby.position.set(x,y-.46,z);
  worldRoot.add(baby);
  playClip(baby,'jump');
  particles.burst(x,y,z,0xffefb5,20,2,2);
  toast('Hatched! Your little Oddkin lives at the nest.');
  tone(660,.22,'sine',.035,0,280);
}

// Keep attention and inertia on the rig so the editor and wildlife share one pose.
function expressCreature(obj,dt,t,stride,cycle) {
  const u=obj.userData, yaw=obj.rotation.y;
  const follow=1-Math.exp(-9*dt);
  const rate=dt ? angleDelta(u.prevYaw??yaw,yaw)/dt : 0;
  u.prevYaw=yaw;
  u.bank=lerp(u.bank,clamp(rate*.14,-1,1)*stride,follow);
  u.drive=lerp(u.drive,stride,1-Math.exp(-4*dt));
  const accel=stride-u.drive;
  const biting=u.clip?.name==='bite' && u.clip.elapsed<durations.bite;
  u.fear=lerp(u.fear,Number(u.mood==='flee'),follow);
  u.focus=lerp(u.focus,Number(u.mood==='chase'||biting),follow);
  u.interest=lerp(u.interest,Number(u.mood==='listen'||u.mood==='approach'||u.juvenile),follow);
  const {fear,focus,interest,bank}=u;
  let look=.22*Math.sin(1.3*t)+.11*Math.sin(3.7*t);
  if(u.pointer) look=-u.pointer.x;
  else if(u.watch) {
    const dx=u.watch.x-obj.position.x,dz=u.watch.z-obj.position.z;
    if(dx*dx+dz*dz<144) {
      const angle=angleDelta(yaw,Math.atan2(-dx,-dz));
      if(Math.abs(angle)<2.35) look=clamp(angle,-1,1);
    }
  }
  u.look=lerp(u.look,look,1-Math.exp(-13*dt));
  u.face.rotation.y=.24*u.look;
  u.face.rotation.z+=.16*interest*Math.sin(t*1.7)-.065*bank;
  u.face.rotation.x+=.11*interest-.14*u.hungry-.09*focus;
  u.torso.rotation.z+=.125*bank;
  u.torso.position.x=-.07*bank;
  u.torso.position.y-=.065*focus+.055*u.hungry;
  const blink=Math.min(1,Math.abs((t+1.1)%4.37-.115)/.105);
  for(const eye of u.eyes) {
    const {side,gaze,dot}=eye.userData;
    gaze.rotation.y=.36*u.look;
    gaze.rotation.x=.3*(u.pointer?.y ?? 0)+.09*interest-.11*u.hungry+.035*Math.sin(t*2);
    eye.rotation.z=side*.27*focus;
    eye.scale.y=eye.scale.x*(.07+.93*blink)*(1+.13*fear-.32*focus-.22*u.hungry);
    dot.scale.y=u.pupilY*(1+.12*fear+.06*interest-.15*focus);
  }
  for(const ear of u.ears) {
    const {side,base}=ear.userData;
    const flick=Math.pow(Math.max(0,Math.sin(t*1.8+side)),18)*Math.sin(t*23);
    ear.rotation.z=base-side*(.43*fear+.21*focus+.14*u.hungry-.13*interest)+.12*bank;
    ear.rotation.x=.08*Math.sin(t*2.6)+stride*.19*Math.sin(cycle-.5)+.25*flick+.28*accel;
  }
  for(const stalk of u.feelers) {
    stalk.rotation.x=-.5+.18*Math.sin(t*3+stalk.position.x)+.24*stride*Math.sin(cycle-.8)+.38*accel;
    stalk.rotation.z=-Math.sign(stalk.position.x)*.4+.24*bank;
  }
  return accel;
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
  const breath=Math.sin(t*(u.juvenile ? 3.4 : 2.1));
  u.torso.position.y=u.lift+bounce+breath*.022;
  u.torso.rotation.z=Math.sin(cycle)*.035*stride;
  u.torso.rotation.y=Math.cos(cycle)*.058*stride;
  u.body.scale.y=u.restY*(1+.017*breath);
  u.face.rotation.z=.026*Math.sin(t*1.7)-u.torso.rotation.z*.6;
  u.face.rotation.x=.026*Math.sin(cycle-.4)*stride;
  const accel=expressCreature(obj,dt,t,stride,cycle);
  u.body.scale.x=u.restX*(1+.014*breath+.019*stride*Math.cos(2*cycle)+.026*Math.abs(accel));
  if (u.tail) {
    u.tail.rotation.y=-.35*u.bank+.24*Math.sin(t*3.1)-.32*stride*Math.sin(cycle-.8);
    u.tail.rotation.x=.1*Math.sin(t*2.4)+.3*u.fear-.18*u.interest+.26*accel;
    const bend=.55*Math.sin(t*3.1-1.35)-.42*stride*Math.sin(cycle-2);
    const {trunk,fan}=u.tail.userData;
    trunk.morphTargetInfluences[0]=bend;
    if(fan) {
      fan.position.x=.32*bend;
      fan.rotation.z=-.32*bend+.12*Math.sin(t*4.1-cycle);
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
    if (onTerrain && u.floor===undefined) {
      const x=limb.position.x+limb.scale.x*foot.position.x, z=limb.position.z+foot.position.z;
      const wx=obj.position.x+size*(cos*x+sin*z), wz=obj.position.z+size*(cos*z-sin*x);
      ground=(terrainHeight(wx,wz)-obj.position.y)/size;
      if(u.aloft) ground=lerp(ground,0,smoothstep(u.aloft,0,.15));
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
  u.torso.rotation.x-=.13*accel;
  u.torso.scale.x=1+.075*(u.clip?.name==='jump' ? Math.max(0,1-u.torso.scale.y/u.height)*10 : 0);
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
      tail: i%4, head:(i+planetIndex)%4, coat:[6,8,1,7,3,2][i],
      eyes:temper==='predator' ? 2 : temper==='timid' ? 1 : 0,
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
      <i class="planet-orb" aria-hidden="true" style="--land:${p.color};--sea:#${p.ground.toString(16).padStart(6,'0')}"></i>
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
  $('#keep-exploring').addEventListener('click', () => { stopReveal(); $('#victory-growth').replaceChildren(); state.keepExploring = true; $('#victory-modal').classList.add('hidden'); state.paused = false; save(); });
  $('#victory-new').addEventListener('click', abandon);
  $('#mute-btn').addEventListener('click', toggleMute);
  updateMuteButton();
  refreshContinue();
  updateCreator();
}

function selectPlanet(i) {
  state.planet = i;
  $('#planet-screen').style.setProperty('--world',PLANETS[i].color);
  $('#planet-climate').textContent=['Rainforest · Abundant fruit','Calderas · Lava hazards','Twilight · Glowing streams','Dunes · Scarce water'][i];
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
      tail: Math.floor(rnd()*4), eyes: Math.floor(rnd()*3), coat: Math.floor(rnd()*9), height:.85+rnd()*.4, head: Math.floor(rnd() * 4), color: pick(rnd, COLORS), faceX: (rnd() - 0.5) * 30, faceY: (rnd() - 0.5) * 24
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
function freeView(){
  pv.fixed=false;
  $('#view-angle').value='free';
}
function resetView() {
  freeView();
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
  $('#gene-meter').max=limit;
  $('#gene-meter').value=limit-cost;
  for(const slider of $$('.shelf-scroll input[type=range]')){
    let out=slider.parentElement.querySelector('output');
    if(!out){
      out=document.createElement('output');
      out.setAttribute('for',slider.id);
      slider.after(out);
    }
    out.textContent=slider.value+'%';
  }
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
  key.shadow.radius=2.4;
  key.shadow.normalBias=.018;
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
  preview.addEventListener('pointerleave', () => { pv.tracking=false; });
  preview.addEventListener('pointermove', (e) => {
    pv.tracking=e.pointerType==='mouse';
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
      freeView();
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
  preview.addEventListener('dblclick', resetView);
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
    pv.creature.rotation.y = pv.yaw + (pv.drag || pv.fixed ? 0 : Math.sin(time * 0.35) * 0.08);
    // Orbit the camera instead of tipping the feet through the pedestal.
    const bob=pv.creature.userData.torso.position.y-pv.creature.userData.lift;
    pv.contact.rotation.z=pv.creature.rotation.y;
    pv.contact.scale.set(Math.min(4.3,2.2+state.genome.width),Math.min(4.3,2+state.genome.spine),1);
    pv.contact.material.opacity=clamp(.86-bob-(pv.creature.userData.air||0)*.45,.23,.92);
    const u=pv.creature.userData;
    u.pointer=pv.tracking && !pv.drag && Math.cos(pv.yaw)<-.25 ? pvPointer : null;
    if (durations[pv.action] && (!u.clip || u.clip.elapsed>durations[pv.action]+.55)) playClip(pv.creature,pv.action);
    animateCreature(pv.creature,time,pv.action==='run'?1.7:pv.action==='walk'?1:0);
    if (pv.egg) {
      pv.egg.visible=(u.clip?.elapsed||0)>durations.lay*.6;
      pv.egg.position.set(1.28,.49,.5);
    }
  }
  const mid = (pv.action==="jump" ? 2.32 : 1.6) + (state.genome.height-1)*1.15 + (state.genome.head ? .28 : 0) + state.tier*.08 + (state.genome.stride-1)*.55 + state.adapt.fleet*.07;
  const distance=pv.zoom*Math.max(mid*.65,1.12*h/w)*(pv.action==="jump"?1.12:1);
  const elevation=clamp(.1+pv.pitch,.05,1.1);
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
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 500);
const worldRoot = new THREE.Group();
scene.add(worldRoot);
const sky = { hemi: null, sun: null, day: 1, lastDay: 1 };
let body = null;   // the engine's body for the player; null falls back to simple walking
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
  sky.sun?.shadow.dispose();
  sky.drawLighting=null;
  updateHabitatDetails=null;
  brood=null; knockout=null; motion.lunge=motion.attackCd=0;
  worldRoot.traverse((o) => {
    if (o.userData.dispose) { o.dispose?.(); if (o.userData.ownGeometry) o.geometry.dispose(); if (o.userData.ownMaterial) o.material.dispose(); }
  });
  while (worldRoot.children.length) worldRoot.remove(worldRoot.children[0]);
  obstacles = [];
  body = null;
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
    for(let i=0;i<5;i++){
      const a=ry+i*TAU/5, dx=Math.cos(a)*s*.65, dz=Math.sin(a)*s*.65;
      const rise=terrainHeight(x+2*dx,z+2*dz)-y;
      sc.add('roots',geo('root',()=>new THREE.OctahedronGeometry(1)),mat(0xffffff),
        tm(x+dx,y+.09+rise*.5,z+dz,0,-a,Math.atan2(rise-.24,1.3*s),.91*s,.18*s,.16*s),p.trunk,false);
    }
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
  if (s > 0.9) obstacles.push({ x, z, top:y+4.4*s, r: (p.tree === 'cactus' ? 0.6 : 1.1) * s });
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

let animateHabitat, updateHabitatDetails;
// A single soft falloff shared by ground contacts and additive light halos.
let falloffMap;
function lightFalloff(){
  if(falloffMap) return falloffMap;
  const n=64, pixels=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)/32-1, y=(Math.floor(i/n)+.5)/32-1;
    pixels.set([255,255,255,255*Math.max(0,1-x*x-y*y)**3],4*i);
  }
  falloffMap=new THREE.DataTexture(pixels,n,n);
  falloffMap.minFilter=falloffMap.magFilter=THREE.LinearFilter;
  falloffMap.needsUpdate=true;
  return falloffMap;
}

// Bake soft occlusion into the ground grid only once per world.
function shadeGround(g){
  const colors=g.attributes.color, pos=g.attributes.position;
  const {width,widthSegments:n}=g.parameters;
  const step=width/n;
  for(const {x,z,r} of obstacles){
    const radius=r+1.65;
    const ix=Math.round(x/step+n/2), iz=Math.round(z/step+n/2), span=Math.ceil(radius/step);
    for(let j=Math.max(0,iz-span);j<=Math.min(n,iz+span);j++){
      for(let i=Math.max(0,ix-span);i<=Math.min(n,ix+span);i++){
        const k=j*(n+1)+i;
        const shade=1-.38*(1-smoothstep(dist(pos.getX(k),pos.getZ(k),x,z),0,radius));
        colors.setXYZ(k,colors.getX(k)*shade,colors.getY(k)*shade,colors.getZ(k)*shade);
      }
    }
  }
  colors.needsUpdate=true;
}

function creatureLighting(root,p){
  const lamps=[];
  if(p.glow) for(const obj of root.children){
    if(!obj.isInstancedMesh || obj.name!=='lamp') continue;
    for(let i=0;i<obj.count;i++){
      const a=obj.instanceMatrix.array, k=i*16;
      lamps.push(new THREE.Vector3(a[k+12],a[k+13],a[k+14]));
    }
  }
  function batch(count,glow){
    const material=new THREE.MeshBasicMaterial({
      map:lightFalloff(),transparent:true,depthWrite:false,fog:false,
      blending:glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      color:glow ? 0xffffff : 0x101322, toneMapped:false,
      polygonOffset:!glow,polygonOffsetFactor:-1,polygonOffsetUnits:-2
    });
    const group=new THREE.InstancedMesh(geo('lightQuad',()=>new THREE.PlaneGeometry(1,1)),material,count);
    group.frustumCulled=false;
    group.userData.dispose=group.userData.ownMaterial=true;
    group.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.renderOrder=glow ? 3 : 1;
    group.count=0;
    root.add(group);
    return group;
  }
  const contacts=batch(128,false), halos=batch(lamps.length+256,true);
  const matrix=new THREE.Matrix4(), center=new THREE.Vector3(), size=new THREE.Vector3();
  const up=new THREE.Vector3(0,0,1), normal=new THREE.Vector3(), rot=new THREE.Quaternion();
  const hue=new THREE.Color(), tip=new THREE.Vector3();
  function halo(point,radius,color){
    if(halos.count>=halos.instanceMatrix.count) return;
    const d=point.distanceTo(camera.position);
    if(d>46 || d<.6) return;
    const s=radius*(1-smoothstep(d,26,46));
    matrix.compose(point,camera.quaternion,size.set(s,s,1));
    halos.setMatrixAt(halos.count,matrix);
    halos.setColorAt(halos.count++,hue.setHex(color));
  }
  function creature(obj){
    if(!obj?.visible || obj.position.distanceToSquared(camera.position)>46*46) return;
    const {x,z}=obj.position;
    const air=obj.userData.air || 0;
    const s=obj.scale.x*(1-.43*air);
    if(contacts.count<contacts.instanceMatrix.count){
      const floor=obj.userData.floor;
      if(floor===undefined) normal.set(terrainHeight(x-.35,z)-terrainHeight(x+.35,z),.7,
        terrainHeight(x,z-.35)-terrainHeight(x,z+.35)).normalize();
      else normal.copy(up);
      rot.setFromUnitVectors(up,normal);
      center.set(x,(floor ?? terrainHeight(x,z))+.046,z);
      matrix.compose(center,rot,size.set(3.35*s,3.35*s,1));
      contacts.setMatrixAt(contacts.count++,matrix);
    }
    for(const stalk of obj.userData.feelers) halo(stalk.children[0].getWorldPosition(tip),1.1*s,0xe7ff70);
    for(const ear of obj.userData.ears){
      const bulb=ear.children[1];
      if(bulb?.material.emissiveIntensity>1) halo(bulb.getWorldPosition(tip),1.18*s,0xe7ff70);
    }
  }
  function pushable(item){
    if(item.away) return;
    for(const b of item.balls){
      const [x,y,z]=b.p, land=terrainHeight(x,z), s=2.7*b.r*(1-smoothstep(y-b.r-land,0,2.4));
      if(s<.05 || contacts.count>=contacts.instanceMatrix.count || center.set(x,land+.046,z).distanceToSquared(camera.position)>46*46) continue;
      normal.set(terrainHeight(x-.35,z)-terrainHeight(x+.35,z),.7,terrainHeight(x,z-.35)-terrainHeight(x,z+.35)).normalize();
      matrix.compose(center,rot.setFromUnitVectors(up,normal),size.set(s,s,1));
      contacts.setMatrixAt(contacts.count++,matrix);
    }
  }
  return ()=>{
    contacts.count=halos.count=0;
    creature(playerMesh);
    for(const item of body?.items || []) pushable(item);
    creature(brood?.baby);
    for(const e of state.entities){
      if(e.type==='creature'){ creature(e.mesh); creature(e.calf); }
      if(e.type==='bone' && !e.taken && e.mesh.visible) halo(e.mesh.position,3.1,0xffda70);
    }
    for(const point of lamps) halo(point,2.6,0x59fce7);
    contacts.material.opacity=.39+.13*sky.day;
    halos.material.opacity=.32-.18*sky.day;
    contacts.instanceMatrix.needsUpdate=halos.instanceMatrix.needsUpdate=true;
    if(halos.instanceColor) halos.instanceColor.needsUpdate=true;
  };
}

const lightAxis=new THREE.Vector3(), sunsetTint=new THREE.Color(0xff955a);
const moonFill=new THREE.Color(0x93baff), moonKey=new THREE.Color(0xa2c7ff);
const reduceFlashes=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
function lightCycle(p,phase,elev,day){
  const sun=sky.sun, hemi=sky.hemi;
  const golden=(1-smoothstep(Math.abs(elev),.02,.38))*day;
  const dusk=golden*(1-Math.cos(phase*TAU))*.5;
  const night=1-clamp(day,0,1);
  // One broad, low-contrast storm pulse. Freeze with the simulation clock.
  const storm=(state.clock+11)%43;
  sky.flash=(!reduceFlashes?.matches && (p.lava || p.tree==='round')) ?
    smoothstep(storm,0,.16)*(1-smoothstep(storm,.16,.95)) : 0;
  sky.golden=golden;
  scene.fog.color.lerp(sunsetTint,golden*(p.glow ? .15 : .48));
  scene.background.lerp(sunsetTint,golden*.16);
  hemi.color.set(p.glow ? 0x9eafff : 0xfff5df).lerp(moonFill,night);
  hemi.intensity=.97+1.11*day+.48*sky.flash;
  sun.color.set(0xfff4dc).lerp(sunsetTint,golden).lerp(moonKey,night);
  sun.intensity=.83+2.45*day+.85*sky.flash;
  const px=state.screen==='play' ? state.player.x : 0, pz=state.screen==='play' ? state.player.z : 0;
  lightAxis.set(Math.cos(phase*TAU),.23+Math.abs(elev)*1.27,.58).normalize();
  sun.target.position.set(px,0,pz);
  sun.position.copy(sun.target.position).addScaledVector(lightAxis,72);
  sky.fill.position.set(px-lightAxis.x*32,14,pz-32);
  sky.fill.intensity=(p.glow ? .65 : .28)+.28*night;
  sky.fill.color.set(p.glow ? 0x63fff1 : p.lava ? 0xff7041 : 0x91cbff).lerp(sunsetTint,dusk);
}


// The sky follows the camera in the vertex shader. Depth keeps the expensive
// cloud and moon shading behind the opaque terrain and in front of empty space.
function planetSky(root,p) {
  const uniforms={
    lightAxis:{value:lightAxis}, golden:{value:0}, stormFlash:{value:0},
    elapsed:{value:0}, daylight:{value:1}, horizon:{value:scene.fog.color},
    zenith:{value:scene.background}, satellite:{value:new THREE.Color(
      p.glow ? 0xb29bff : p.lava ? 0xff7538 : p.tree==='cactus' ? 0xffe59c : 0xdefaff)}
  };
  const material=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms,
    defines:{BIOME:PLANETS.indexOf(p)},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:`
      varying vec3 direction;
      uniform vec3 lightAxis;
      uniform float elapsed,daylight,golden,stormFlash;
      uniform vec3 horizon,zenith,satellite;
      float hash21(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float cloudNoise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
                   mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(direction);
        float h=max(0.,d.y),t=elapsed*.018;
        vec3 col=mix(horizon,zenith*vec3(.54,.71,1.),smoothstep(.01,.58,h));
        float lightDist=length(d-lightAxis);
        vec3 keyTint=mix(vec3(.44,.67,1.),vec3(1.,.91,.64),daylight);
        keyTint=mix(keyTint,vec3(1.,.42,.13),golden);
        col+=keyTint*(exp(-lightDist*7.)*(.2+daylight)+2.1*(1.-smoothstep(.032,.036,lightDist)));
        col+=vec3(.98,.27,.08)*golden*exp(-h*5.)*(.21+.49*max(0.,dot(d,lightAxis)));
        vec3 axis=normalize(vec3(.39,.215,1.));
        vec3 east=normalize(cross(axis,vec3(0,1,0)));
        vec2 q=vec2(dot(d,east),dot(d,cross(east,axis)));
        #if BIOME == 2
          q*=7.;
          float curtain=sin(d.x*12.+d.z*6.+t*2.)*.055+sin(d.z*17.-t)*.04;
          col+=vec3(.03,.52,.33)*exp(-14.*abs(h-.32-curtain))*(.35+.28*sin(d.x*95.+t));
        #elif BIOME == 1
          q*=11.;
          col+=satellite*.32*exp(-h*6.)*daylight;
        #elif BIOME == 3
          q*=13.;
          col+=satellite*.24*exp(-h*7.)*daylight;
        #else
          q*=16.;
        #endif
        if(dot(d,axis)>0.){
          float r=length(q);
          col+=satellite*.24*exp(-max(0.,r-1.)*2.6);
          if(r<1.){
            vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
            float light=max(0.,dot(n,normalize(vec3(.7,.38,.46))));
            float band=.88+.12*sin(q.y*29.+2.*sin(q.x*3.));
            col=satellite*band*(.22+light);
            #if BIOME == 1 || BIOME == 3
              col+=satellite*daylight*1.6;
            #endif
          }
          #if BIOME == 2
            float ring=length(vec2(q.x,(q.y-.29*q.x)*4.8));
            if(ring>1.25 && ring<2.24 && (r>1. || q.y<.29*q.x))
              col=mix(col,satellite,.45+.25*cos(ring*36.));
          #endif
        }
        #if BIOME == 0
          float shafts=pow(max(0.,sin(37.*d.x+11.*h+t*2.)*.5+.5),6.);
          col+=vec3(.22,.21,.12)*shafts*daylight*max(0.,d.z)*exp(-3.*h);
        #elif BIOME == 3
          float twin=length(d-normalize(vec3(-.56,.2,1.)));
          col+=vec3(.94,.41,.12)*(1.-smoothstep(.034,.036,twin));
        #endif
        vec2 uv=d.xz/(h+.09)+vec2(t,0.);
        float clouds=cloudNoise(uv*1.7)*.65+cloudNoise(uv*4.2-t)*.35;
        #if BIOME == 1
          col=mix(col,horizon*.26,smoothstep(.32,.8,clouds)*smoothstep(.02,.21,h));
        #else
          col=mix(col,zenith+vec3(.44)*daylight,smoothstep(.53,.84,clouds)*smoothstep(.02,.3,h)*.57);
        #endif
        col+=vec3(.47,.56,.72)*stormFlash*clouds*smoothstep(.025,.35,h);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const dome=new THREE.Mesh(geo('skyDome',()=>new THREE.SphereGeometry(1,32,20)),material);
  dome.frustumCulled=false;
  dome.renderOrder=100;
  dome.userData.dispose=dome.userData.ownMaterial=true;
  root.add(dome);
  return t=>{
    uniforms.elapsed.value=t;
    uniforms.daylight.value=sky.day;
    uniforms.golden.value=sky.golden || 0;
    uniforms.stormFlash.value=sky.flash || 0;
  };
}

function planetLandmarks(root,p) {
  const sc=new Scatter(), rand=seeded(546+state.planet), desert=p.tree==='cactus';
  const rock=geo('column',()=>new THREE.CylinderGeometry(.86,1,1,7));
  const slab=geo('slab',()=>new THREE.DodecahedronGeometry(1));
  const stone=mat(0xffffff,.93,0,{flat:true});
  const falls=[];
  for(let i=0;i<7;i++){
    const a=i*TAU/7-.3, x=99*Math.sin(a),z=99*Math.cos(a);
    const local=tm(x,0,z,0,a,0);
    const place=(key,g,m,matrix,color)=>sc.add(key,g,m,local.clone().multiply(matrix),color,false);
    if(desert){
      // Sandstone blocks taper toward the crown of the arch.
      for(let j=0;j<=18;j++){
        const b=j*Math.PI/18;
        place('sandstone',slab,stone,tm(15*Math.cos(b),22*Math.sin(b)-1,0,0,0,b,
          3.6+4*Math.abs(Math.cos(b)),5.4,6+rand()*2),j%3 ? 0xb66134 : 0xdb874a);
      }
    } else if(p.lava){
      const height=25+rand()*24;
      place('caldera',geo('caldera',()=>new THREE.CylinderGeometry(.23,1,1,13)),stone,
        tm(0,height/2-6,0,0,0,0,24,height,24),0x382631);
      place('vent',rock,mat(0xff7c27,.8,0xff3b05,{glow:2}),tm(0,height-6,0,0,0,0,5.8,1.4,5.8),0xffffff);
      for(let j=0;j<22;j++){
        const h=6+rand()*15;
        place('basalt',rock,stone,tm(j*2-21,h*.5-5,-9+rand()*7,0,0,0,2,h,2),p.rock);
      }
    } else if(p.glow){
      for(let j=0;j<6;j++){
        const h=12+rand()*26, u=rand()*25-12,v=rand()*10;
        place('gills',rock,stone,tm(u,h/2-4,v,0,0,0,1.7,h,1.7),0x8d80be);
        place('canopy',slab,mat(0xffffff,.55,0x5549cc,{glow:.7}),
          tm(u,h-4,v,0,0,rand()*.28,9,3.6,9),pick(rand,p.leaf));
      }
    } else {
      const h=18+rand()*14;
      for(let j=-4;j<=4;j++){
        const top=h+Math.abs(j)*2;
        place('cliff',rock,stone,tm(j*4,top/2-5,0,0,0,0,4,top,5),p.rock);
        place('moss',slab,stone,tm(j*4,top-5,0,0,0,0,5,2,6),pick(rand,p.leaf));
      }
      falls.push({a,x,z,h});
    }
  }
  // Shorter plants among the trees retain a clear view around the nest.
  for(let i=0;i<105;i++){
    const a=rand()*TAU,r=10+rand()*68,x=r*Math.sin(a),z=r*Math.cos(a);
    if((p.glow && Math.abs(channelOffset(x,z))<3) || activePools.some(pool=>shoreDistance(x,z,pool)<2)) continue;
    const y=terrainHeight(x,z);
    if(p.glow){
      for(let j=0;j<5;j++){
        const h=.35+rand()*1.3,u=x+rand()*1.6,v=z+rand()*1.6,b=terrainHeight(u,v);
        sc.add('hypha',rock,stone,tm(u,b+h/2,v,0,0,0,.07,h,.07),p.trunk,false);
        sc.add('lamp',slab,mat(0xffffff,.42,0x21ada6,{glow:1.3}),
          tm(u,b+h,v,0,0,.18,.41,.2,.41),pick(rand,p.leaf),false);
      }
    } else if(!p.lava && !desert){
      const tint=pick(rand,p.leaf);
      for(let j=0;j<7;j++){
        const b=j*2.4,base=tm(x,y,z,0,b,0),len=.8+rand()*.85;
        for(let k=1;k<=6;k++){
          const f=k/6;
          sc.add('fern',geo('pinna',()=>new THREE.OctahedronGeometry(1)),stone,
            base.clone().multiply(tm(f*len,Math.sin(f*2.4)*len*.78,0,0,0,1.25-2*f,.24*len,.045,.42*(1.1-f))),
            tint,false);
        }
      }
    }
  }
  sc.build(root);
  const weather=new THREE.InstancedMesh(geo('weather',()=>new THREE.OctahedronGeometry(1)),
    new THREE.MeshBasicMaterial({color:desert?0xffce82:p.glow?0x8dffff:p.lava?0x382732:0xb4f5ff,
      transparent:true,opacity:desert ? .43 : .65,depthWrite:false}),falls.length ? falls.length*48 : 288);
  weather.frustumCulled=false;
  weather.userData.dispose=weather.userData.ownMaterial=true;
  root.add(weather);
  const seeds=Array.from({length:weather.count},()=>[rand(),rand(),rand()]);
  const m=new THREE.Matrix4();
  return t=>{
    for(let i=0;i<seeds.length;i++){
      const [u,v,w]=seeds[i];
      if(falls.length){
        const {a,x,z,h}=falls[i%falls.length],f=(t*.67+v)%1,dx=(u-.5)*6,dz=5+2*f;
        m.makeScale(.85,3+w,.78).setPosition(x+dx*Math.cos(a)-dz*Math.sin(a),h-4-f*f*h,z-dx*Math.sin(a)-dz*Math.cos(a));
      } else if(desert){
        const a=i%3*TAU/3+t*.043,f=(v+t*.16)%1,b=t*4+u*TAU+f*5,r=(.32+f*2.6)*(.6+w*.6);
        const x=43*Math.sin(a)+r*Math.cos(b),z=43*Math.cos(a)+r*Math.sin(b);
        m.makeScale(.25,.09,.22).setPosition(x,terrainHeight(x,z)+f*9,z);
      } else {
        const f=(t*.094+w)%1, x=state.player.x+THREE.MathUtils.euclideanModulo(u*54+t*1.3-state.player.x,54)-27;
        const z=state.player.z+THREE.MathUtils.euclideanModulo(v*54-state.player.z,54)-27;
        const s=Math.sin(f*Math.PI)*(.04+.06*u);
        m.makeScale(s,s,s).setPosition(x,terrainHeight(x,z)+(p.lava?1-f:f)*14,z);
      }
      weather.setMatrixAt(i,m);
    }
    weather.instanceMatrix.needsUpdate=true;
  };
}


function createHabitat(root, p, pools, grass) {
  const rnd = seeded(173 + state.planet);
  const desert = p.tree === 'cactus';
  const ridge = new Scatter();
  for (let i = 0; i < 64; i++) {
    const a = i * TAU / 64, r = 135 + rnd() * 24;
    ridge.add('ridge', geo('ridge', () => new THREE.DodecahedronGeometry(1)),
      mat(0xffffff, 1, 0, { flat:true }),
      tm(Math.cos(a)*r, -7, Math.sin(a)*r, .2, a, rnd()*.4, 18 + rnd()*14,
        14 + rnd()*(p.lava ? 46 : desert ? 17 : 29), 18), i%3 ? p.rock : p.ground, false);
  }
  ridge.build(root);

  // Keep a copy of each blade's resting pose to shear only its tip.
  const rest = grass.instanceMatrix.array.slice();
  const push = new Float32Array(grass.count*2);
  const cells = new Map();
  const cellKey = (x,z)=>x*256+z;
  for(let i=0;i<grass.count;i++){
    const key=cellKey(Math.floor(rest[i*16+12]/3),Math.floor(rest[i*16+14]/3));
    if(!cells.has(key)) cells.set(key,[]);
    cells.get(key).push(i);
  }
  function partGrass(x,z) {
    const cx=Math.floor(x/3),cz=Math.floor(z/3);
    for(let u=cx-1;u<=cx+1;u++) for(let v=cz-1;v<=cz+1;v++){
      const blades=cells.get(cellKey(u,v));
      if(!blades) continue;
      for(const i of blades){
        const dx=rest[i*16+12]-x,dz=rest[i*16+14]-z,d=Math.hypot(dx,dz);
        if(d>=1.45) continue;
        const strength=(1-d/1.45)*rest[i*16+5]/Math.max(.12,d);
        push[2*i]=dx*strength;
        push[2*i+1]=dz*strength;
      }
    }
  }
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
      ring.position.set(x + Math.cos(i*3)*r*.3, hillHeight(x,z)+.21, z + Math.sin(i*3)*r*.3);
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
    const recover=Math.exp(-5*dt);
    for(let i=0;i<push.length;i++) push[i]*=recover;
    if(playing){
      partGrass(state.player.x,state.player.z);
      for(const e of state.entities) if(e.type==='creature' && !e.dead){
        partGrass(e.x,e.z);
        if(e.calf) partGrass(e.calf.position.x,e.calf.position.z);
      }
    }
    const m = grass.instanceMatrix.array;
    for (let j=0; j<rest.length; j+=16) {
      const bend = push[j/8]+(.09+.22*gust)*Math.sin(t*2.3-rest[j+12]*.45+rest[j+14]*.22)*rest[j+5];
      m[j+6]=rest[j+6]+push[j/8+1];
      m[j+14]=rest[j+14]+push[j/8+1]*.5;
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

// Where a rock can be stood on, measured from its drawn shape: a wide shoulder, then the crown.
function rockTiers(shape, x, z, r) {
  const rock = new THREE.Mesh(geoCache.get('rock'));
  rock.matrixWorld.copy(shape);
  const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), land = terrainHeight(x, z);
  const top = (dx, dz) => {
    ray.set(new THREE.Vector3(x + dx, land + 20, z + dz), down);
    return ray.intersectObject(rock)[0]?.point.y ?? land;
  };
  let shoulder = 0;
  for (let i = 0; i < 8; i++) shoulder += top(Math.cos(i * TAU / 8) * r * .68, Math.sin(i * TAU / 8) * r * .68) / 8;
  return [[r, shoulder], [r * .5, Math.max(shoulder, top(0, 0))]];
}
function startBody() {
  const p = PLANETS[state.planet];
  // Its own random numbers, so the trees, herds and bones stay where they always were.
  const loose = placePushables(state.planet, {
    rnd: seeded(9100 + state.planet * 77), ground: terrainHeight,
    open: (x, z, room) => !collides(x, z, room) && activePools.every((pool) => shoreDistance(x, z, pool) > 4 + room) && (!p.glow || Math.abs(channelOffset(x, z)) > 2 + room)
  });
  try { body = createPlayerBody({ ground: terrainHeight, obstacles, loose, radius: WORLD_RADIUS - .01, scale: playerScale() }); }
  catch (error) { console.warn('Oddkin: using simple movement.', error); body = null; return; }
  for (const item of body.items) {
    item.model = drawPushable(item, p, { geo, mat, mesh });
    worldRoot.add(item.model);
  }
  drawPushables();
}
let thumpCd = 0;
function drawPushables(dt = 0) {
  thumpCd -= dt;
  for (const item of body.items) {
    const [b] = item.balls;
    if (!item.away && b.awake && PLANETS[state.planet].lava && activePools.some((pool) => shoreDistance(b.p[0], b.p[2], pool) < -.8)) {
      particles.burst(b.p[0], b.p[1], b.p[2], 0xffa240, 18, 2.5, 4);
      body.remove(item);
    }
    item.model.visible = !item.away;
    item.model.position.set(...b.p);
    item.model.quaternion.set(...b.q);
    const far = dist(b.p[0], b.p[2], state.player.x, state.player.z);
    if (item.hit > 1.6 && thumpCd <= 0 && far < 20) {
      thumpCd = .14;
      tone(clamp(330 - 55 * Math.log(item.weight), 60, 300), .11, 'sine', Math.min(.09, item.hit * .016) * (1 - far / 20) + .001, 0, -35);
    }
  }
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
  sky.sun.shadow.mapSize.set(sky.shadowSize || 1024,sky.shadowSize || 1024);
  Object.assign(sky.sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, far: 160 });
  sky.sun.shadow.bias = -.00028;
  sky.sun.shadow.normalBias=.024;
  sky.sun.shadow.radius=2.65;
  sky.fill=new THREE.DirectionalLight(0x92caff,.35);
  sky.fill.target=sky.sun.target;
  worldRoot.add(sky.fill);
  worldRoot.add(sky.hemi, sky.sun, sky.sun.target);

  // Terrain with vertex-color noise
  terrainPlanet=p;
  const pools = activePools = p.lava ? volcanicPools : [pond];
  const g = new THREE.PlaneGeometry(190, 190, 220, 220);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, cols = [];
  const baseC = new THREE.Color(p.ground), light = baseC.clone().offsetHSL(0.025, 0.03, 0.09), darkC = baseC.clone().offsetHSL(-0.015, 0.02, -0.08);
  const lavaScorch = new THREE.Color(0x2a1612), nestClearing = new THREE.Color(p.ground).offsetHSL(0, -0.05, 0.12);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, terrainHeight(x, z));
    const n = Math.sin(x * 0.19) * Math.cos(z * 0.17) * 0.5 + 0.5;
    const c = darkC.clone().lerp(light, n * 0.7 + 0.15);
    for (const [lx, lz, lr] of (p.lava ? pools : [])) {
      const d = dist(x, z, lx, lz);
      if (d < lr + 5) c.lerp(lavaScorch, (1 - smoothstep(d, lr, lr + 5)) * 0.85);
    }
    if (dist(x, z, 0, 0) < 9) c.lerp(nestClearing, (1 - smoothstep(dist(x, z, 0, 0), 4, 9)) * 0.6);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const terrain = mesh(g, new THREE.MeshStandardMaterial({ map: soilTexture(), vertexColors: true, roughness: 0.95 }), false);
  terrain.userData.dispose = terrain.userData.ownGeometry = true;
  worldRoot.add(terrain);

  const skyFrame=planetSky(worldRoot,p);
  const weatherFrame=planetLandmarks(worldRoot,p);
  const flow={value:0}, warmth={value:1};
  terrain.material.onBeforeCompile=shader=>{
    shader.uniforms.flowTime=flow;
    shader.uniforms.sunWarmth=warmth;
    shader.fragmentShader='uniform float flowTime, sunWarmth;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
      vec2 groundXZ=cameraPosition.xz+(vec4(-vViewPosition,0.)*viewMatrix).xz;
      vec2 wind=groundXZ*.069+flowTime*vec2(.084,.027);
      float shade=sin(wind.x+.75*sin(wind.y))+cos(wind.y*1.7-.4*sin(wind.x*2.));
      outgoingLight*=1.-.22*sunWarmth*smoothstep(.12,1.59,shade);
      ${p.lava ? `
        float heat=sin(groundXZ.y*4.+flowTime*3.+sin(groundXZ.x*5.+flowTime));
        outgoingLight+=vec3(.062,.019,.004)*smoothstep(12.,48.,length(vViewPosition))*(1.+heat);
      ` : p.glow ? `
        float along=groundXZ.y+22.;
        float across=groundXZ.x-27.-7.*sin(along*.105)-3.*sin(along*.26);
        float stream=1.-smoothstep(.82,1.55,abs(across+.13*sin(along*3.+flowTime)));
        float current=.65+.18*sin(along*3.-flowTime*2.+sin(across*6.));
        outgoingLight=mix(outgoingLight,vec3(.04,.94,.81)*current,stream);
      ` : p.tree==='cactus' ? `
        float sand=groundXZ.x*11.+groundXZ.y*3.+sin(groundXZ.y*1.2)+2.*sin(groundXZ.x);
        float mirage=sin(groundXZ.y*3.+flowTime*3.+sin(groundXZ.x*2.+flowTime));
        outgoingLight=mix(outgoingLight,vec3(.56,.61,.64),sunWarmth*(.13+.07*mirage)*smoothstep(26.,65.,length(vViewPosition)));
        outgoingLight*=1.+.09*sin(sand)*(1.-smoothstep(6.,22.,length(vViewPosition)));
      ` : ''}
      #include <opaque_fragment>`);
  };
  terrain.material.customProgramCacheKey=()=>p.name;
  const waves = pools.map(pool=>addBasin(worldRoot,p,pool)).filter(Boolean);
  if(p.lava) for(const pool of pools) {
    const [x,z,r]=pool;
    hazards.push({x,z,r:r*1.21,pool});
  }

  nestRing = new THREE.Mesh(geo('nest-ring', () => new THREE.RingGeometry(NEST_RADIUS - 0.25, NEST_RADIUS, 64)), new THREE.MeshBasicMaterial({ color: p.accent, transparent: true, opacity: 0.35, depthWrite: false }));
  nestRing.rotation.x = -Math.PI / 2;
  const rim=nestRing.geometry.attributes.position;
  for(let i=0;i<rim.count;i++) rim.setZ(i,terrainHeight(rim.getX(i),-rim.getY(i))+.09);
  rim.needsUpdate=true;
  nestRing.userData.dispose=nestRing.userData.ownMaterial=true;
  worldRoot.add(nestRing);

  // Flora
  const sc = new Scatter();
  const clear = (x, z) => (!p.glow || Math.abs(channelOffset(x,z))>2) && dist(x, z, 0, 0) > 8 && !pools.some(([px, pz, pr]) => dist(x, z, px, pz) < pr + 2);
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
    const shape = tm(x, terrainHeight(x, z) + s * 0.1, z, rnd(), rnd() * TAU, rnd() * 0.3, s * 1.15, s * (0.45 + rnd() * 0.45), s * 0.9);
    sc.add('rock', geo('rock', () => new THREE.DodecahedronGeometry(1, 0)), mat(0xffffff, 0.9, 0, { flat: true }), shape,
      new THREE.Color(p.rock).offsetHSL(0, 0, (rnd() - 0.5) * 0.08).getHex());
    if (s > 1.1) obstacles.push({ x, z, top:terrainHeight(x,z)+s, r: s * 0.95, tiers: rockTiers(shape, x, z, s * 0.95) });
  }
  const grassMat = mat(0xffffff, 0.92, p.glow ? p.accent : 0, { glow: 0.35 });
  const grassCount = p.tree === 'cactus' ? 1300 : 4200;
  const grassBase = new THREE.Color(p.tree === 'cactus' ? 0xc9b36a : p.accent);
  for (let i = 0; i < grassCount; i++) {
    const a = rnd() * TAU, d = 3 + Math.sqrt(rnd()) * 84, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if((p.glow && Math.abs(channelOffset(x,z))<1.55) || pools.some(pool=>shoreDistance(x,z,pool)<.35)) continue;
    const h = 0.3 + rnd() * 0.72;
    sc.add('grass', geo('grass', () => new THREE.ConeGeometry(0.07, 1, 4)), grassMat,
      tm(x, terrainHeight(x, z) + h * 0.45, z, (rnd() - 0.5) * 0.3, rnd() * TAU, (rnd() - 0.5) * 0.3, 0.8, h, 0.5),
      grassBase.clone().offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.18).getHex(), false);
  }
  for (let i = 0; i < 160; i++) {
    const a = rnd() * TAU, d = 5 + Math.sqrt(rnd()) * 80, x = Math.cos(a) * d, z = Math.sin(a) * d;
    const y = terrainHeight(x, z), s = 0.7 + rnd() * 0.8;
    if((p.glow && Math.abs(channelOffset(x,z))<1.55) || pools.some(pool=>shoreDistance(x,z,pool)<.35)) continue;
    sc.add('stem', geo('stem', () => new THREE.CylinderGeometry(0.025, 0.035, 0.45, 5)), mat(0x4f994d), tm(x, y + 0.22 * s, z, 0, 0, 0, s), 0xffffff, false);
    sc.add('bloom', geo('bloom', () => new THREE.IcosahedronGeometry(0.16, 0)), mat(0xffffff, 0.6, p.glow || p.lava ? 0x444444 : 0, { flat: true, glow: 0.8 }),
      tm(x, y + 0.5 * s, z, rnd(), rnd(), 0, s, s * 0.7, s), pick(rnd, p.flowers), false);
  }
  addLandscape(sc,p);
  sc.build(worldRoot);
  shadeGround(g);
  sky.drawLighting=creatureLighting(worldRoot,p);
  const habitat = createHabitat(worldRoot, p, pools, worldRoot.children.find(o => o.geometry === geoCache.get('grass')));

  animateHabitat = dt => {
    habitat(dt);
    if (state.paused || document.hidden) return;
    flow.value+=dt;
    warmth.value=sky.day;
    skyFrame(flow.value);
    weatherFrame(flow.value);
    for (const wave of waves) wave.value=flow.value;
  };
  updateHabitatDetails=play ? habitatDetails(worldRoot,p) : null;
  if (play) { startBody(); spawnGameplay(); }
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
    nextRest:0, restUntil:0, mode: 'wander', mesh: obj, homeX: opts.homeX ?? x, homeZ: opts.homeZ ?? z, cd: 0, callCd: 0, cooldown: 0,
    ally: false, dead: false, dying: 0, provoked: 0, stride: 0, offset: Math.random() * 10, pop: 0
  };
  state.entities.push(e);
  return e;
}

function spawnHerd(sp, rnd, minD = 16) {
  const spot = randomSpot(rnd, sp.temper === 'predator' ? Math.max(28, minD) : minD, 78, sp.temper === 'predator' ? 24 : 12);
  const n = sp.herdSize[0] + Math.floor(rnd() * (sp.herdSize[1] - sp.herdSize[0] + 1));
  const mobile=sp.temper==='curious'||sp.temper==='timid';
  const herd=mobile ? {leg:0,until:state.clock+5+Math.random()*8,bearing:Math.atan2(spot.z,spot.x)} : null;
  for(let i=0;i<n;i++){
    const e=spawnCreature(sp,spot.x+(rnd()-.5)*5,spot.z+(rnd()-.5)*5,{homeX:spot.x,homeZ:spot.z});
    e.herd=herd;
    e.slot=i-(n-1)/2;
    if(herd && i===0 && n>=3){
      e.calf=makeCreature({...sp.genome,stride:.8,spine:sp.genome.spine*.85},
        {scale:sp.size*.57,juvenile:true,cheapShadows:true});
      e.calf.position.copy(e.mesh.position);
      worldRoot.add(e.calf);
    }
  }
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
  playerMesh.position.set(x, inExpedition && body ? body.y : terrainHeight(x, z), z);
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
  state.lineage=[formSnapshot()];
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
  camera.position.set(state.player.x,terrainHeight(state.player.x,state.player.z)+6,state.player.z-10);
  showScreen('play');
  updateHud();
}

function returnFromReshape() {
  const last=state.lineage.at(-1);
  if(JSON.stringify(last.genome)!==JSON.stringify(state.genome)) last.reshaped=true;
  last.genome={...state.genome};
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
    clock: data.clock, stats: { ...state.stats, observations:{}, ...data.stats }, journal: new Set(data.journal), victory: !!data.victory, keepExploring: !!data.keepExploring
  });
  state.player.x = state.player.z = 0;
  state.lineage=Array.isArray(data.lineage) && data.lineage.length ? data.lineage : [formSnapshot()];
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
  stopReveal();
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
  if(photo.active) return;
  if (state.screen !== 'play') return;
  if (!$('#evolve-modal').classList.contains('hidden') || !$('#victory-modal').classList.contains('hidden')) return;
  state.paused = on;
  clearInput();
  if (on) endCall(false);
  $('#pause-modal').classList.toggle('hidden', !on);
  if(on){
    renderJournal();
    $('#resume-btn').focus({preventScroll:true});
    $('.journal-card').scrollTop=0;
  }
}

// Store the build, not pixel data. The same rig draws previews and journal plates.
function formSnapshot(trait=null,alternatives=[]){
  return {tier:state.tier,genome:{...state.genome},adapt:{...state.adapt},trait,alternatives};
}
function evolutionChoices(){
  const rnd=seeded(77+state.tier*13+state.planet);
  return ADAPTATIONS.filter(a=>state.adapt[a.id]<MAX_RANK).sort(()=>rnd()-.5).slice(0,3);
}
function portraitStage(form){
  const model=makeCreature(form.genome,{mut:form.adapt});
  const scene=new THREE.Scene(), camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,35);
  const key=new THREE.DirectionalLight(0xffedd1,3.3), rim=new THREE.DirectionalLight(0x7ef7dc,2.2);
  key.position.set(-4,6,5);
  rim.position.set(3,4,-3);
  scene.add(model,key,rim,new THREE.HemisphereLight(0xfff9e2,0x759593,1.75));
  const bounds=new THREE.Box3().setFromObject(model,true);
  const center=bounds.getCenter(new THREE.Vector3()), size=bounds.getSize(new THREE.Vector3());
  const span=Math.max(3.8,size.y*1.23,Math.hypot(size.x,size.z)*1.09);
  function paint(canvas,yaw=.65,zoom=1){
    const w=canvas.width,h=canvas.height,aspect=w/h;
    camera.left=-aspect; camera.right=aspect;
    camera.zoom=2*zoom*Math.min(1,aspect)/span;
    camera.updateProjectionMatrix();
    model.rotation.y=Math.PI+yaw;
    camera.position.set(0,center.y+1.85,10);
    camera.lookAt(0,center.y,0);
    const renderer=pv.renderer,pr=renderer.getPixelRatio();
    if(renderer.domElement.width!==Math.floor(w*pr)||renderer.domElement.height!==Math.floor(h*pr))
      renderer.setSize(w,h,false);
    renderer.render(scene,camera);
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(renderer.domElement,0,0,w,h);
  }
  return {model,paint};
}
function plate(form,label,width=176,height=176){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',label);
  portraitStage(form).paint(canvas);
  return canvas;
}

const growthNotes={
  fleet:'Watch the legs lengthen as the hips rise.',
  thorn:'Look along the back for three new defensive spines.',
  kindred:'The pink crest fans out above the head.',
  fang:'Two tusks grow beneath the snout.',
  senses:'Glowing tips grow on the paired feelers.',
  gut:'A new amber band forms across the abdomen.'
};
function growthPose(model,trait,previous){
  const u=model.userData, source=previous.userData;
  const oldParts=[],changes=[];
  previous.traverse(o=>{ if(o.userData.trait===trait) oldParts.push(o); });
  model.traverse(o=>{
    if(o.userData.trait!==trait) return;
    const old=oldParts[changes.length];
    changes.push({
      o,from:old?.scale.clone() || new THREE.Vector3(.001,.001,.001),to:o.scale.clone(),
      anchor:old?.position.clone() || o.position.clone(),end:o.position.clone(),
      startRotation:old?.quaternion.clone() || o.quaternion.clone(),endRotation:o.quaternion.clone()
    });
  });
  const legs=u.limbs.map((l,i)=>[l,source.limbs[i].scale.y,l.scale.y]);
  const lift=u.lift;
  return progress=>{
    const f=smoothstep(progress,.12,.83);
    // Animate the leg skeleton before placing feet, keeping the soles planted.
    if(trait==='fleet'){
      u.lift=lerp(source.lift,lift,f);
      for(const [leg,from,to] of legs) leg.scale.y=lerp(from,to,f);
    }
    animateCreature(model,1.8*progress,0);
    changes.forEach(({o,from,to,anchor,end,startRotation,endRotation},i)=>{
      const start=trait==='thorn' ? .065*i : 0;
      const growth=smoothstep(progress,start,Math.min(.98,start+.46));
      o.scale.lerpVectors(from,to,growth);
      o.position.lerpVectors(anchor,end,f);
      if(trait!=='senses') o.quaternion.slerpQuaternions(startRotation,endRotation,f);
    });
    const swell=.055*Math.sin(Math.PI*f);
    u.body.scale.x*=1+swell;
    u.body.scale.y*=1+swell;
  };
}

let revealFrame=0;
function stopReveal(){
  cancelAnimationFrame(revealFrame);
  revealFrame=0;
}
function revealEvolution(host,before,after,a){
  stopReveal();
  host.replaceChildren();
  const stage=portraitStage(after), rank=after.adapt[a.id];
  const original=portraitStage(before);
  const pose=growthPose(stage.model,a.id,original.model);
  const angle=a.id==='thorn' ? 1.18 : a.id==='gut' ? .22 : .63;
  const pair=document.createElement('div');
  pair.className='evo-pair';
  pair.innerHTML='<figure><figcaption>BEFORE</figcaption></figure><figure><figcaption>AFTER</figcaption></figure>';
  const old=document.createElement('canvas');
  old.width=300;old.height=228;
  old.setAttribute('role','img');
  old.setAttribute('aria-label','Previous form');
  original.paint(old,angle);
  const live=old.cloneNode();
  live.setAttribute('aria-label',a.name+' rank '+rank);
  pair.firstElementChild.prepend(old);
  pair.lastElementChild.prepend(live);
  const note=document.createElement('p'), replay=document.createElement('button');
  replay.className='replay-growth';
  note.textContent=growthNotes[a.id]+' '+a.text;
  host.append(pair,note,replay);
  function draw(f){
    if(f===0){ original.paint(live,angle); return; }
    pose(f);
    stage.paint(live,angle+.6*Math.sin(Math.PI*f),1+.1*Math.sin(Math.PI*f));
  }
  function finish(){
    stopReveal();
    draw(1);
    replay.textContent='Replay growth';
  }
  function play(){
    const start=performance.now();
    replay.textContent='Skip animation';
    const tick=now=>{
      if(!host.isConnected||host.closest('.hidden')){ stopReveal(); return; }
      const f=clamp((now-start)/2200,0,1);
      if(f>=1){finish();return;}
      draw(f);
      revealFrame=requestAnimationFrame(tick);
    };
    tick(start);
  }
  replay.onclick=()=>revealFrame ? finish() : play();
  if(reduceFlashes?.matches) finish(); else play();
}

function renderLineage(){
  const list=$('#lineage-list'), detail=$('#lineage-detail');
  list.replaceChildren();
  const forms=state.lineage;
  const title=f=>ADAPTATIONS.find(a=>a.id===f.trait)?.name || (f.tier ? 'Saved form' : 'Hatchling');
  function select(index){
    const f=forms[index], previous=forms[index-1];
    for(const [i,b] of [...list.children].entries()) b.setAttribute('aria-pressed',String(i===index));
    detail.replaceChildren();
    const label=document.createElement('p');
    const a=ADAPTATIONS.find(a=>a.id===f.trait);
    label.textContent=a ? a.name+' · Rank '+f.adapt[a.id]+' — '+a.text :
      f.tier ? 'This expedition started before lineage tracking. Earlier forms are unavailable.' : 'The original form you designed in the Birth Pool.';
    if(f.reshaped) label.textContent+=' This form also includes your Birth Pool edits.';
    detail.append(label);
    if(previous){
      const compare=document.createElement('div');
      compare.className='lineage-compare';
      compare.append(plate(previous,'Tier '+previous.tier),document.createTextNode('→'),plate(f,'Tier '+f.tier));
      detail.prepend(compare);
    }
    const branches=ADAPTATIONS.filter(a=>f.alternatives?.includes(a.id));
    if(branches.length && previous){
      const choices=document.createElement('details');
      choices.innerHTML='<summary>Other paths at this stage</summary>';
      for(const option of branches){
        const alt={...previous,adapt:{...previous.adapt,[option.id]:previous.adapt[option.id]+1}};
        const branch=document.createElement('div'), text=document.createElement('span');
        text.textContent=option.name+' · '+option.text;
        branch.append(plate(alt,option.name),text);
        choices.append(branch);
      }
      detail.append(choices);
    }
  }
  forms.forEach((f,i)=>{
    const button=document.createElement('button');
    button.textContent='T'+f.tier+' · '+title(f);
    button.prepend(plate(f,title(f)));
    button.onclick=()=>select(i);
    list.append(button);
  });
  select(forms.length-1);
  const scrollToLatest=()=>{list.scrollLeft=list.scrollWidth;};
  $('.lineage').ontoggle=scrollToLatest;
  scrollToLatest();
}

function renderJournal() {
  const s = state.stats;
  const summary = [
    [`${state.tier}/${MAX_TIER}`, 'EVOLUTIONS'], [state.journal.size + '/' + state.species.length, 'SPECIES'],
    [s.friends, 'BEFRIENDED'], [s.defeats, 'DEFEATED']
  ];
  $('#journal-summary').innerHTML = summary.map(([v, k]) => `<div><b>${v}</b><small>${k}</small></div>`).join('');
  $('#journal-list').innerHTML = state.species.map((sp) => state.journal.has(sp.id)
    ? `<div class="journal-entry recorded" data-species="${sp.id}"><div><strong>${sp.name.toUpperCase()}</strong><em class="${sp.temper}">${TEMPER[sp.temper].label}</em><p class="specimen-code">No. 0${sp.id+1} · ${PLANETS[state.planet].name} · ${TRAITS.diet[sp.genome.diet][0]}</p><p>${speciesNote(sp)}</p><details><summary>Anatomy</summary><p>${BIOLOGY.body[sp.genome.body]} ${BIOLOGY.mouth[sp.genome.mouth]}</p></details>${observedNotes(sp)}</div></div>`
    : '<div class="journal-entry unknown"><i style="background:#bbb"></i><div><strong>UNKNOWN SPECIES</strong><p>Explore further to observe it.</p></div></div>').join('');
  for(const row of $$('.journal-entry.recorded')){
    const sp=state.species[+row.dataset.species];
    row.prepend(plate(sp,sp.name));
  }
  renderLineage();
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
  const options=evolutionChoices();
  $('#growth').replaceChildren();
  if (!options.length) { state.paused = false; toast('Every adaptation is maxed out. You are complete.', 'good'); return; }
  $('#evolve-eyebrow').textContent = state.tier >= MAX_TIER ? 'BONUS EVOLUTION' : `EVOLUTION ${state.tier + 1} OF ${MAX_TIER}`;
  $('#evolve-title').textContent = 'Choose an adaptation';
  $('#evolve-sub').textContent = 'Your discoveries have unlocked a permanent trait.';
  $('#evolution-options').innerHTML = options.map((o) =>
    `<button class="evolution-option" data-id="${o.id}"><span aria-hidden="true">${o.icon}</span><strong>${o.name} · RANK ${state.adapt[o.id] + 1}</strong><small>${o.text}</small></button>`).join('');
  $$('.evolution-option').forEach((b,i)=>{
    const a=options[i], form=formSnapshot();
    form.adapt[a.id]++;
    b.querySelector('span').replaceWith(plate(form,a.name));
    b.addEventListener('click',()=>applyEvolution(a));
  });
  $('#evolve-modal').classList.remove('hidden');
  $('.evolution-card').scrollTop=0;
  $('.evolution-option').focus();
}

function applyEvolution(a) {
  if(!a || state.bones<state.boneGoal || state.adapt[a.id]>=MAX_RANK) return;
  const before=formSnapshot(), alternatives=evolutionChoices().map(o=>o.id).filter(id=>id!==a.id);
  state.tier++;
  state.adapt[a.id]++;
  const after=formSnapshot(a.id,alternatives);
  state.lineage.push(after);
  capturePortrait();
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
    revealEvolution($('#victory-growth'),before,after,a);
    $('.victory-card').scrollTop=0;
    return;
  }
  revealEvolution($('#growth'),before,after,a);
  $('#evolve-eyebrow').textContent = `EVOLUTION ${state.tier} COMPLETE`;
  $('#evolve-title').textContent = `${a.name} awakened`;
  $('#evolve-sub').textContent = `You now have ${geneLimit()} genes (+10). Reshape your body in the Birth Pool, or head straight back out.`;
  $('#evolution-options').innerHTML = `
    <button class="evolution-option" data-next="reshape"><span aria-hidden="true">🧬</span><strong>RESHAPE</strong><small>Spend your new genes on diet, body, and limbs.</small></button>
    <button class="evolution-option wide" data-next="wild"><span aria-hidden="true">🌿</span><strong>BACK TO THE WILD</strong><small>Keep your current form. You can reshape at your next evolution.</small></button>`;
  $$('[data-next]').forEach((b) => b.addEventListener('click', () => {
    $('#evolve-modal').classList.add('hidden');
    stopReveal();
    $('#growth').replaceChildren();
    if (b.dataset.next === 'reshape') openCreator('evolve');
    else { state.paused = false; updateHud(); toast(`Evolution ${state.tier}: ${a.name} rank ${state.adapt[a.id]}!`, 'good'); }
  }));
  $('.evolution-option').focus({preventScroll:true});
  $('.evolution-card').scrollTop=0;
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
const isItem = (e) => (e.type === 'bone' || e.type === 'food') && !e.taken && !e.drop;

function interact(action) {
  if (state.screen !== 'play' || state.paused) return;
  const doing = playerMesh.userData.clip?.name;
  if (knockout || ['lay','drink'].includes(doing)) return;
  // The body keeps a press made just before landing, so jumps can be chained.
  if (action==='jump' && body && !call.active) { body.jump(); return; }
  if (doing==='jump') return;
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
  if(photo.active){if(e.code!=='KeyP'||!e.repeat) photoKeys(e);return;}
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
  if(e.code==='KeyP' && !e.repeat && state.screen==='play'){changePhoto(true);return;}
  if(e.code==='Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return;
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
  if (state.screen !== 'play' || (state.paused&&!photo.active)) return;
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
  motion.pitch = clamp(motion.pitch + dy * 0.004, photo.active ? -.12 : .12, photo.active ? 1.35 : .85);
});
const endLook = (e) => { motion.dragging = false; if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId); canvas.classList.remove('looking'); };
canvas.addEventListener('pointerup', endLook);
canvas.addEventListener('pointercancel', endLook);
canvas.addEventListener('wheel', (e) => {
  if (state.screen !== 'play') return;
  if(state.paused&&!photo.active) return;
  motion.distance = clamp(motion.distance + Math.sign(e.deltaY),photo.active ? 3 : 6.5,photo.active ? 25 : 16);
  if(photo.active) $('#photo-distance').value=motion.distance;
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
      v: 2, lineage:state.lineage, planet: state.planet, name: state.name, genome: state.genome, tier: state.tier, adapt: state.adapt,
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
  $('#photo-btn').disabled=!!(call.active||knockout);
  const reachable=state.target && dist(state.player.x,state.player.z,state.target.x,state.target.z)<3.8;
  const hint=state.hunger<25 ? 'Find food soon' : state.health<mh*.3 ? 'Return to the nest to heal' :
    action==='drink' ? 'Fresh water nearby' : reachable && state.target.type==='bone' ? 'Collect the glowing bone' :
    reachable && state.target.type==='food' && canEat(state.target.kind) ? 'Food within reach' : '';
  $('#field-hint').textContent=hint;
  $('#field-hint').hidden=!hint;
  $('.vitals').classList.toggle('critical',state.health<mh*.3||state.hunger<25);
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
    $('#target-mood').textContent = angry ? 'Hostile — it will attack!' : t.mode === 'flee' ? 'Fleeing' : fieldNotes[t.mode] || tmp.mood;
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
  body?.place(0, 0);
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
  if (sky.hemi) lightCycle(p,phase,elev,day);
  stars.position.copy(camera.position);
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

// Move the engine's body, then copy where it got to. Returns whether it is at the world's edge, or null with no body.
function moveBody(dt, maxSpeed) {
  if (!body) return null;
  const v = motion.velocity, u = playerMesh.userData;
  try { body.move(dt, v.x, v.z, maxSpeed, playerScale()); }
  catch (error) {
    console.warn('Oddkin: using simple movement.', error);
    for (const item of body.items) item.model.visible = false;
    body = null;
    u.aloft = u.floor = undefined;
    u.clip = null;
    return null;
  }
  drawPushables(dt);
  state.player.x = body.x;
  state.player.z = body.z;
  v.set(body.vx, 0, body.vz);
  if (body.tookOff) playClip(playerMesh, 'jump');
  if (body.airborne && !u.clip) playClip(playerMesh, 'jump');   // stepped off a rock
  if (u.clip?.name === 'jump') { u.clip.real = true; u.clip.flight = body.airborne ? body.flight : null; }
  u.aloft = body.airborne ? clamp((body.y - body.floor) / 1.6, 0, 1) : 0;
  u.floor = body.onLand ? undefined : body.floor;
  return body.edge || Math.hypot(body.x, body.z) >= WORLD_RADIUS - .5;
}
// Simple walking on the flat map, for when the engine cannot start.
function walk(dt) {
  const r = 0.45 * playerScale();
  const nx = state.player.x + motion.velocity.x * dt, nz = state.player.z + motion.velocity.z * dt;
  if (Math.hypot(nx, state.player.z) < WORLD_RADIUS && !collides(nx, state.player.z, r)) state.player.x = nx; else motion.velocity.x = 0;
  if (Math.hypot(state.player.x, nz) < WORLD_RADIUS && !collides(state.player.x, nz, r)) state.player.z = nz; else motion.velocity.z = 0;
  return Math.hypot(nx, nz) >= WORLD_RADIUS - .5;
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
  const atEdge = moveBody(dt, maxSpeed) ?? walk(dt);
  if (atEdge && input > 0 && hazardToast <= 0) { toast('The wilds end here — turn back.'); hazardToast = 3; }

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
    body ? body.y : terrainHeight(state.player.x, state.player.z),
    state.player.z - Math.cos(playerMesh.rotation.y) * lunge
  );

  const expression=playerMesh.userData;
  expression.hungry=1-smoothstep(state.hunger,5,32);
  expression.watch=state.target?.mesh?.position;
  expression.mood=state.target?.mode==='chase' ? 'flee' : state.target ? 'approach' : '';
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
    if (playerMesh.userData.air<.12 && shoreDistance(state.player.x,state.player.z,h.pool) < 0) {
      hurtPlayer(dt * 16, 'The lava was too much.');
      if (Math.random() < dt * 20) particles.burst(state.player.x, playerMesh.position.y + 0.3, state.player.z, 0xffa240, 2, 1.5, 2);
      if (hazardToast <= 0) { toast('Too hot! Get out of the lava!', 'bad'); hazardToast = 2.5; }
    }
  }
  return { sprinting, atNest };
}

// A bounded trail buffer and a single batch of insects per world.
function habitatDetails(root,p){
  const rnd=seeded(241+state.planet), blooms=[], trees=[];
  for(const o of root.children){
    if(!o.isInstancedMesh || !['bloom','trunk','stalk','cactus'].includes(o.name)) continue;
    const data=o.instanceMatrix.array;
    for(let k=0;k<data.length;k+=16){
      const x=data[k+12],y=data[k+13],z=data[k+14];
      if(o.name==='bloom') blooms.push({x,y,z});
      else if(Math.hypot(x,z)<78) trees.push({x,y,z});
    }
  }
  function batch(geometry,material,n){
    const obj=new THREE.InstancedMesh(geometry,material,n);
    obj.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    obj.frustumCulled=false;
    obj.userData.dispose=obj.userData.ownMaterial=true;
    root.add(obj);
    return obj;
  }
  const flies=batch(geo('wings',()=>new THREE.OctahedronGeometry(1)),
    new THREE.MeshBasicMaterial({color:p.glow ? 0x92fff8 : 0xffda72}),Math.min(blooms.length,42)*2);
  const marks=batch(geo('lightQuad',()=>new THREE.PlaneGeometry(1,1)),
    new THREE.MeshBasicMaterial({color:0x291c21,transparent:true,opacity:.62,depthWrite:false,map:lightFalloff(),polygonOffset:true,polygonOffsetFactor:-1}),384);
  marks.count=0;
  const prints=[],matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),axis=new THREE.Vector3(0,0,1);
  const pos=new THREE.Vector3(),normal=new THREE.Vector3(),scale=new THREE.Vector3();
  let cursor=0,nextDrop=3,elapsed=0,nextPlan=0;
  function track(obj){
    if(!obj?.visible || obj.userData.air>.08) return;
    const {x,z}=obj.position;
    if(dist(x,z,state.player.x,state.player.z)>25) return;
    const u=obj.userData,s=obj.scale.x;
    if(!u.print){u.print={x,z,side:1};return;}
    const last=u.print,d=dist(x,z,last.x,last.z);
    if(d<Math.max(.38,s*.84)) return;
    last.x=x; last.z=z;
    if(d>4 || activePools.some(pool=>shoreDistance(x,z,pool)<.2)) return;
    last.side*=-1;
    const a=obj.rotation.y;
    const dx=x+Math.cos(a)*s*.39*last.side, dz=z-Math.sin(a)*s*.39*last.side;
    normal.set(terrainHeight(dx-.2,dz)-terrainHeight(dx+.2,dz),.4,terrainHeight(dx,dz-.2)-terrainHeight(dx,dz+.2)).normalize();
    q.setFromUnitVectors(axis,normal);
    prints[cursor]={x:dx,y:terrainHeight(dx,dz)+.036,z:dz,q:q.clone(),a,s,born:elapsed};
    cursor=(cursor+1)%128;
  }
  function dropFruit(){
    if(state.entities.filter(e=>e.type==='food'&&!e.taken).length>=50) return;
    const nearby=trees.filter(o=>dist(o.x,o.z,state.player.x,state.player.z)<29);
    if(!nearby.length) return;
    const tree=pick(rnd,nearby), a=rnd()*TAU;
    const x=tree.x+Math.sin(a)*1.9,z=tree.z+Math.cos(a)*1.9;
    if(collides(x,z,.18)||activePools.some(pool=>shoreDistance(x,z,pool)<.4)) return;
    const fruit=spawnItem('food',x,z,'plant');
    fruit.drop={tree,t:0,height:Math.max(1.8,tree.y-terrainHeight(x,z)+1.2)};
  }
  return dt=>{
    elapsed+=dt;
    if(elapsed>=nextPlan){ planWildlife();nextPlan=elapsed+.25; }
    if(elapsed>nextDrop){dropFruit();nextDrop=elapsed+8+rnd()*7;}
    track(playerMesh);
    for(const e of state.entities) if(e.type==='creature'&&!e.dead){
      track(e.mesh);
      if(e.calf) track(e.calf);
    }
    marks.count=0;
    for(const f of prints){
      const fade=1-smoothstep(elapsed-f.born,8,19);
      if(!fade) continue;
      const size=f.s*fade;
      for(let j=-1;j<=1;j++){
        const ahead=j===0 ? 0 : -.19;
        pos.set(f.x+size*(j*.12*Math.cos(f.a)+ahead*Math.sin(f.a)),f.y,
          f.z+size*(ahead*Math.cos(f.a)-j*.12*Math.sin(f.a)));
        scale.setScalar(size*(j===0 ? .64 : .33));
        marks.setMatrixAt(marks.count++,matrix.compose(pos,f.q,scale));
      }
    }
    marks.instanceMatrix.needsUpdate=true;
    for(let i=0;i<flies.count/2;i++){
      const b=blooms[i], t=elapsed+i*7;
      const radius=.27+.64*Math.sin(t*.7)**4;
      const x=b.x+radius*Math.cos(t*2.3),z=b.z+radius*Math.sin(t*2.3);
      const y=b.y+.34+.19*Math.sin(t*3.2);
      for(let j=0;j<2;j++){
        const side=j*2-1;
        matrix.makeRotationZ(side*(.6+.59*Math.sin(t*29)));
        matrix.scale(scale.set(.093,.025,.064)).setPosition(x+side*.064,y,z);
        flies.setMatrixAt(2*i+j,matrix);
      }
    }
    flies.instanceMatrix.needsUpdate=true;
  };
}

function fallingFruit(e,dt){
  const drop=e.drop;
  drop.t+=dt;
  const t=Math.min(1,drop.t/.82),floor=terrainHeight(e.x,e.z)+.35;
  const bounce=t<.7 ? drop.height*(1-(t/.7)**2) : .34*Math.sin((t-.7)/.3*Math.PI);
  e.mesh.position.set(lerp(drop.tree.x,e.x,.36+.64*t),floor+bounce,lerp(drop.tree.z,e.z,.36+.64*t));
  if(t===1) e.drop=null;
}

// Herd decisions run four times per second. Steering and poses stay smooth.
const fieldNotes={
  travel:'Moving with the herd', graze:'Grazing', drink:'Drinking at the shore',
  groom:'Grooming', sleep:'Sleeping', stalk:'Stalking prey', escape:'Escaping a predator',
  guard:'Shielding a calf', retreat:'Backing away from a guarding adult', rest:'Resting'
};
function observe(e,d){
  if(d>14 || !fieldNotes[e.mode]) return;
  const notes=state.stats.observations ??= {};
  const id=e.sp.id;
  notes[id] ??= [];
  if(!notes[id].includes(e.mode)) notes[id].push(e.mode);
}
function observedNotes(sp){
  const seen=state.stats.observations?.[sp.id];
  if(!Array.isArray(seen)) return '';
  const labels=Object.keys(fieldNotes).filter(key=>seen.includes(key)).map(key=>fieldNotes[key]);
  return labels.length ? '<p>Observed · '+labels.join(' · ')+'</p>' : '';
}
function planWildlife(){
  const now=state.clock, wild=state.entities.filter(isWild);
  const hunters=wild.filter(e=>e.sp.temper==='predator');
  for(const e of wild){
    e.danger=null;
    e.prey=null;
    const herd=e.herd;
    if(!herd || herd.until>now || sky.day<.35) continue;
    herd.leg++;
    const water=!PLANETS[state.planet].lava && herd.leg%3===1;
    const a=herd.bearing+herd.leg*2.4;
    if(water){
      const r=shoreRadius(pond[2],a)+.55;
      herd.x=pond[0]+Math.cos(a)*r;
      herd.z=pond[1]+Math.sin(a)*r;
    } else {
      const r=24+18*Math.sin(a*1.7)**2;
      herd.x=Math.cos(a)*r;
      herd.z=Math.sin(a)*r;
    }
    herd.water=water;
    herd.until=now+12+dist(e.x,e.z,herd.x,herd.z)/(e.sp.speed*.64);
  }
  for(const hunter of hunters){
    if(now<hunter.cooldown || hunter.mode==='chase'||hunter.mode==='listen'||hunter.provoked>0) continue;
    let best=sky.day<.35 ? 24 : 17;
    for(const e of wild){
      if(!e.herd || Math.hypot(e.x,e.z)<NEST_RADIUS+3 || e.mode==='listen') continue;
      const d=dist(e.x,e.z,hunter.x,hunter.z);
      if(d<best){ best=d; hunter.prey=e; }
    }
    if(!hunter.prey) continue;
    const guard=wild.find(e=>e.herd===hunter.prey.herd && e.calf && e.mode==='guard'
      && dist(e.x,e.z,hunter.x,hunter.z)<5.5);
    if(guard){
      hunter.retreatAngle=Math.atan2(hunter.x-guard.x,hunter.z-guard.z);
      hunter.cooldown=now+9;
      hunter.prey=null;
      continue;
    }
    if(best<9){
      for(const e of wild) if(e.herd===hunter.prey.herd && dist(e.x,e.z,hunter.x,hunter.z)<12) e.danger=hunter;
    }
  }
}

function wildRoutine(e,night){
  const now=state.clock, herd=e.herd, speed=e.sp.speed;
  e.watch=null;
  const toward=(target,rate)=>{
    e.watch=target;
    return [Math.atan2(target.x-e.x,target.z-e.z),speed*rate];
  };
  if(now<e.cooldown-5){
    e.mode='retreat';
    return [e.retreatAngle,.72*speed];
  }
  if(e.danger && isWild(e.danger)){
    if(e.calf){
      e.mode='guard';
      const {x,z}=e.calf.position;
      const a=Math.atan2(e.danger.x-x,e.danger.z-z);
      const goal={x:x+2*Math.sin(a),z:z+2*Math.cos(a)};
      return dist(goal.x,goal.z,e.x,e.z)>.5 ? toward(goal,.88) : toward(e.danger,0);
    }
    e.mode='escape';
    const [a]=toward(e.danger,0);
    return [a+Math.PI,1.05*speed];
  }
  if(e.prey && isWild(e.prey)){
    e.mode='stalk';
    const d=dist(e.x,e.z,e.prey.x,e.prey.z);
    return toward(e.prey,d<3.5 ? 0 : d<8 ? .66 : .29);
  }
  if(herd && herd.leg>0 && !night){
    let target;
    if(herd.water){
      const a=herd.bearing+herd.leg*2.4+e.slot*.27;
      const r=shoreRadius(pond[2],a)+.6;
      target={x:pond[0]+r*Math.cos(a),z:pond[1]+r*Math.sin(a)};
    } else target={x:herd.x+e.slot*2.1,z:herd.z+Math.abs(e.slot)*1.6};
    if(dist(e.x,e.z,target.x,target.z)>.65){
      e.mode='travel';
      return toward(target,.69);
    }
    if(herd.water && shoreDistance(e.x,e.z,pond)<1.45){
      e.mode='drink';
      return toward({x:pond[0],z:pond[1]},0);
    }
  }
  if(now>=e.nextRest){
    const hungry=e.sp.genome.diet!==2;
    e.restMode=night && herd ? 'sleep' : Math.random()<.33 ? 'groom' : hungry ? 'graze' : 'rest';
    e.nextRest=now+4+Math.random()*5;
    e.restUntil=now+2.5+Math.random()*2;
    e.wanderAngle=Math.random()*TAU;
  }
  if(now<e.restUntil || (night && herd)){
    e.mode=night && herd ? 'sleep' : e.restMode;
    return [null,0];
  }
  return [!herd && dist(e.x,e.z,e.homeX,e.homeZ)>8 ? Math.atan2(e.homeX-e.x,e.homeZ-e.z) : e.wanderAngle,.27*speed];
}

function wildlifePose(e,t,dt){
  const u=e.mesh.userData, mode=e.mode;
  const easing=1-Math.exp(-7*dt);
  for(const key of ['sleep','groom','graze','stalk','drink']){
    u[key]=lerp(u[key]||0,Number(mode===key),easing);
  }
  const feed=u.graze+u.drink, nod=.5+.5*Math.sin(t*4+e.offset);
  u.torso.position.y-=.4*u.sleep+.18*u.stalk+.24*feed;
  u.torso.rotation.x-=.22*u.sleep+.12*u.stalk+(.31+.12*nod)*feed;
  u.face.rotation.x-=.22*u.sleep+.36*feed;
  u.face.rotation.y+=u.groom*(.75+.27*Math.sin(t*5));
  u.face.rotation.z+=u.groom*.43+u.sleep*.28;
  u.jaw.position.y-=.055*feed*nod;
  for(const eye of u.eyes) eye.scale.y*=1-.97*u.sleep;
  for(const arm of u.arms) arm.rotation.x+=u.groom*(1.14+.23*Math.sin(t*5));
}

function followParent(e,dt,t){
  const calf=e.calf;
  if(!calf) return;
  if(e.dead){
    const relative=state.entities.find(other=>other.herd===e.herd && isWild(other) && !other.calf);
    if(relative) relative.calf=calf;
    else worldRoot.remove(calf);
    e.calf=null;
    return;
  }
  calf.visible=e.mesh.visible;
  if(!calf.visible) return;
  const pos=calf.position;
  const angle=e.mode==='guard' && e.danger ? Math.atan2(e.danger.x-e.x,e.danger.z-e.z) : e.angle;
  const x=e.x-1.8*Math.sin(angle)+.62*Math.cos(angle), z=e.z-1.8*Math.cos(angle)-.62*Math.sin(angle);
  const d=dist(pos.x,pos.z,x,z), step=Math.min(d,dt*e.sp.speed*1.3);
  const heading=Math.atan2(x-pos.x,z-pos.z);
  if(d>.18){
    calf.rotation.y+=angleDelta(calf.rotation.y,heading+Math.PI)*(1-Math.exp(-9*dt));
    const nx=pos.x+step*Math.sin(heading), nz=pos.z+step*Math.cos(heading);
    if(!hazards.some(h=>shoreDistance(nx,nz,h.pool)<.3) && Math.hypot(nx,nz)<WORLD_RADIUS){
      pos.set(nx,terrainHeight(nx,nz),nz);
    }
  }
  if(d>7) pos.copy(e.mesh.position);
  calf.userData.watch=e;
  animateCreature(calf,t,Math.min(1.35,d*2),e.offset,true);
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
      if(e.drop){ fallingFruit(e,dt); continue; }
      e.mesh.rotation.y += dt * (e.type === 'bone' ? 1 : 0.55);
      e.mesh.position.y = terrainHeight(e.x, e.z) + (e.type === 'bone' ? 0.6 : 0.35) + Math.sin(time * 2 + e.phase) * (e.type === 'bone' ? 0.15 : 0.06);
      const d = dist(e.x, e.z, px, pz);
      if (d < nearD) { nearD = d; near = e; }
      continue;
    }
    if(e.calf && e.dead) followParent(e,dt,time);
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
    if (d > 95) { e.mesh.visible = false; if(e.calf) e.calf.visible=false; continue; }
    e.watch=null;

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
        [desired,speed]=wildRoutine(e,night);
        if(e.detour>0 && speed>0){ e.detour-=dt; desired=e.avoidAngle; }
      }
    }

    // Steering + movement
    if (desired != null) e.angle += angleDelta(e.angle, desired) * (1 - Math.exp(-5 * dt));
    if (speed > 0) {
      const nx = e.x + Math.sin(e.angle) * speed * dt, nz = e.z + Math.cos(e.angle) * speed * dt;
      const blocked = collides(nx, nz, 0.4 * sp.size) || Math.hypot(nx, nz) > WORLD_RADIUS - 1 || hazards.some((h) => dist(nx, nz, h.x, h.z) < h.r + 1);
      if (!blocked) { e.x = nx; e.z = nz; } else {
        e.angle+=1.4;
        e.avoidAngle=e.angle;
        e.detour=.68;
      }
    }
    e.stride = lerp(e.stride, Math.min(1.2, speed / 4), 1 - Math.exp(-8 * dt));
    e.mesh.position.set(e.x, terrainHeight(e.x, e.z), e.z);
    // Model faces -Z, movement angle is measured from +Z.
    e.mesh.rotation.y = e.angle + Math.PI;
    e.mesh.scale.setScalar(sp.size * (1 + e.pop * 0.12));
    e.mesh.userData.watch=e.foe || e.watch || state.player;
    e.mesh.userData.mood=(e.foe || e.mode==='stalk') ? 'chase' : e.mode==='escape' ? 'flee' : e.mode;
    animateCreature(e.mesh, time, e.stride, e.offset, true);
    wildlifePose(e,time+e.offset,dt);
    followParent(e,dt,time);
    if (d < 45) body?.nudge(e.x, e.z, .55 * sp.size);
    observe(e,d);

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
    if (body) {   // knocked out in the air: finish the fall
      motion.velocity.multiplyScalar(Math.exp(-8*dt));
      if (moveBody(dt,5.4)!==null) playerMesh.position.set(body.x,body.y,body.z);
    }
    animateCreature(playerMesh,time,0);
    knockout.remaining-=dt;
    if (knockout.remaining<=0) faint(knockout.message);
    return;
  }
  state.stats.time += dt;
  const ctx = updatePlayer(dt, time);
  if (knockout) return;
  updateBrood(dt,time);
  updateHabitatDetails?.(dt);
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
// Graphics preferences are device-local and independent of expedition saves.
const qualityLevels=[
  {label:'Light',ratio:1,shadow:512},
  {label:'Balanced',ratio:1.35,shadow:1024},
  {label:'High',ratio:1.75,shadow:2048}
];
const displayPrefs={quality:'auto',level:1,elapsed:0,frames:0,fast:0};
function applyQuality(level){
  const prefs=displayPrefs, config=qualityLevels[level];
  prefs.level=level;
  prefs.frames=prefs.elapsed=prefs.fast=0;
  renderer.setPixelRatio(Math.min(devicePixelRatio,config.ratio));
  renderer.setSize(innerWidth,innerHeight,false);
  sky.shadowSize=config.shadow;
  const shadow=sky.sun?.shadow;
  if(shadow && shadow.mapSize.x!==config.shadow){
    shadow.map?.dispose();
    shadow.map=null;
    shadow.mapSize.set(config.shadow,config.shadow);
  }
  for(const label of $$('[data-quality-status]')) label.textContent=config.label;
}
function monitorQuality(dt){
  const p=displayPrefs;
  if(p.quality!=='auto'||document.hidden||state.paused||state.screen!=='play'||dt<=0) return;
  p.frames++;
  p.elapsed+=dt;
  if(p.elapsed<3) return;
  const fps=p.frames/p.elapsed;
  p.frames=p.elapsed=0;
  p.fast=fps>54 ? p.fast+1 : 0;
  if(fps<32 && p.level>0) applyQuality(p.level-1);
  else if(p.fast>=4 && p.level<2) applyQuality(p.level+1);
}
function chooseQuality(value){
  displayPrefs.quality=value;
  for(const select of $$('[data-quality]')) select.value=value;
  const auto=innerWidth<800 || navigator.hardwareConcurrency<=4 ? 0 : 1;
  applyQuality(value==='auto' ? auto : Number(value));
  try { localStorage.setItem('oddkin-display',value); } catch {}
}

const photo={active:false,grid:true,saved:null};
function changePhoto(on){
  if(on===photo.active || state.screen!=='play' || (on && (state.paused||knockout||call.active))) return;
  photo.active=on;
  state.paused=on;
  clearInput();
  document.body.classList.toggle('photographing',on);
  $('#play-screen').inert=on;
  $('#photo-tools').classList.toggle('hidden',!on);
  $('#photo-grid').classList.toggle('hidden',!on||!photo.grid);
  if(on){
    photo.saved={yaw:motion.yaw,pitch:motion.pitch,distance:motion.distance};
    $('#photo-distance').value=motion.distance;
    $('#photo-status').textContent='Drag to orbit · Arrows to fine-tune';
    $('#photo-exit').focus();
  } else {
    Object.assign(motion,photo.saved);
    $('#photo-btn').focus({preventScroll:true});
  }
}
function takePhoto(){
  if(!photo.active) return;
  const status=$('#photo-status');
  // Read the WebGL buffer immediately after rendering. DOM overlays stay out.
  try {
    renderer.render(scene,camera);
    canvas.toBlob(blob=>{
      if(!blob){ status.textContent='Capture unavailable. Try again.'; return; }
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.download='Oddkin-'+PLANETS[state.planet].name+'-'+Date.now()+'.png';
      link.href=url;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      status.textContent='PNG requested · '+canvas.width+' × '+canvas.height;
    },'image/png');
  } catch { status.textContent='This browser could not capture the scene.'; }
}
function photoKeys(e){
  if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();changePhoto(false);return;}
  if(e.target instanceof HTMLInputElement) return;
  if(e.code==='ArrowLeft') motion.yaw+=.065;
  else if(e.code==='ArrowRight') motion.yaw-=.065;
  else if(e.code==='ArrowUp') motion.pitch=clamp(motion.pitch+.04,-.12,1.35);
  else if(e.code==='ArrowDown') motion.pitch=clamp(motion.pitch-.04,-.12,1.35);
  else return;
  e.preventDefault();
}

function initPresentation(){
  for(const select of $$('[data-quality]')){
    select.innerHTML='<option value="auto">Auto</option>'+qualityLevels.map((q,i)=>'<option value="'+i+'">'+q.label+'</option>').join('');
    select.onchange=()=>chooseQuality(select.value);
  }
  let stored;
  try {stored=localStorage.getItem('oddkin-display');} catch {}
  chooseQuality(['0','1','2'].includes(stored) ? stored : 'auto');
  $('#photo-btn').onclick=()=>changePhoto(true);
  $('#photo-exit').onclick=()=>changePhoto(false);
  $('#photo-save').onclick=takePhoto;
  $('#photo-distance').oninput=e=>{motion.distance=Number(e.target.value);};
  $('#photo-reset').onclick=()=>{
    Object.assign(motion,photo.saved);
    $('#photo-distance').value=motion.distance;
  };
  $('#photo-thirds').onclick=e=>{
    photo.grid=!photo.grid;
    e.currentTarget.setAttribute('aria-pressed',String(photo.grid));
    $('#photo-grid').classList.toggle('hidden',!photo.grid);
  };
  $('#view-angle').onchange=e=>{
    const view=e.target.value;
    if(view==='free'){pv.fixed=false;return;}
    pv.fixed=true;
    pv.yaw={front:Math.PI,side:Math.PI/2,back:0,above:Math.PI+.45}[view];
    pv.pitch=view==='above' ? .94 : .04;
    pv.zoomTarget=7;
  };
  $('#planet-list').onkeydown=e=>{
    const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.code];
    if(!step) return;
    e.preventDefault();
    const next=(state.planet+step+PLANETS.length)%PLANETS.length;
    selectPlanet(next);
    $$('.planet-option')[next].focus();
  };
}

// Intersect the focus-to-camera segment with nearby obstacle cylinders.
// Pull in immediately on obstruction and ease out as the sightline clears.
function cameraClearance(focus,desired){
  const dx=desired.x-focus.x,dz=desired.z-focus.z,dy=desired.y-focus.y;
  const span=Math.hypot(dx,dz);
  if(span<.01) return 1;
  let limit=1;
  for(const o of obstacles){
    const x=o.x-focus.x,z=o.z-focus.z,r=o.r+.36;
    const along=(x*dx+z*dz)/span;
    if(along<0||along>span+r) continue;
    const cross=(x*dz-z*dx)/span;
    if(Math.abs(cross)>r) continue;
    const enter=(along-Math.sqrt(r*r-cross*cross))/span;
    if(enter>=limit || enter<0) continue;
    if(focus.y+dy*enter<o.top+.32) limit=enter;
  }
  for(let i=1;i<=12;i++){
    const f=i/12;
    if(f>limit) break;
    if(focus.y+dy*f<terrainHeight(focus.x+dx*f,focus.z+dz*f)+.38){limit=(i-1)/12;break;}
  }
  return clamp(limit,Math.min(1,2.3/Math.hypot(dx,dy,dz)),1);
}
const orbitFocus=new THREE.Vector3(), orbitEnd=new THREE.Vector3();
function followCamera(dt){
  const {x,z}=state.player;
  const land=terrainHeight(x,z);
  // Ease after a leap instead of copying it, so the view stays steady.
  motion.lift=lerp(motion.lift||0,body ? body.y-land : 0,1-Math.exp(-5*dt));
  orbitFocus.set(x,land+motion.lift+1.45*playerScale()+.2,z);
  if(!photo.active) orbitFocus.addScaledVector(motion.velocity,.15);
  const distance=motion.distance*(.9+playerScale()*.12), h=Math.cos(motion.pitch)*distance;
  orbitEnd.set(orbitFocus.x+Math.sin(motion.yaw)*h,orbitFocus.y+Math.sin(motion.pitch)*distance,orbitFocus.z+Math.cos(motion.yaw)*h);
  orbitEnd.y=Math.max(orbitEnd.y,terrainHeight(orbitEnd.x,orbitEnd.z)+.55);
  orbitEnd.lerp(orbitFocus,1-cameraClearance(orbitFocus,orbitEnd));
  camera.position.lerp(orbitEnd,1-Math.exp(-10*dt));
  camera.position.lerp(orbitFocus,1-cameraClearance(orbitFocus,camera.position));
  camera.position.y=Math.max(camera.position.y,terrainHeight(camera.position.x,camera.position.z)+.45);
  camera.lookAt(orbitFocus);
}

let lastTime = performance.now(), frameCount = 0;
function animate(now) {
  requestAnimationFrame(animate);
  frameCount++;
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  monitorQuality(dt);
  const time = now / 1000;
  updateSky(dt);
  animateHabitat?.(dt);
  update(dt, time);
  if(!state.paused) particles.update(dt);

  if (state.screen === 'play' && playerMesh) {
    followCamera(dt);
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
  sky.drawLighting?.();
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
if (location.hash === '#debug') window.oddkin = { state, call, interact, openEvolution, applyEvolution, startCall, callPress, inZone, ADAPTATIONS, frames: () => frameCount, motion, body: () => body, obstacles: () => obstacles, player: () => playerMesh, terrainHeight, breakBody: () => { body.move = () => { throw new Error('test'); }; } };

initPreview3D();
initUI();
initPresentation();
buildWorld(false);
requestAnimationFrame(animate);
