/* scenery.mjs: everything in the garden you look at but do not work on. Places come from level.mjs, so what you see is what you bump into. */
import { THREE } from '../../../../assets/vendor/three-bundle.min.js';
import { BRIDGE, COURT, HOUSE, LANTERNS, PATCH, PATCH_BEDS, POND, ROCKS, STAGE, STAND, TABLES, TREES, deck, ground, pondAt } from './level.mjs';
import { createShed } from './shed.mjs';
import { M, UNIT, builder, bumps, limb, noiseField, outdoor, paint, rng, rock, shared, tatami } from './materials.mjs';
import { createCards, createTree } from './tree-view.mjs';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const PATHS = [[[0, 19], [0.2, 10], [-0.9, 5], [-1, 0], [-0.4, -5], [0, -9]], [[-0.5, -5], [-4.5, -5.9], [-9.4, -6], [-12.6, -8.2]], [[0.1, 9.2], [4, 9.4], [9.5, 8.6], [13, 9], [16, 8.6]], [[9.5, -2.6], [9.4, -5.2], [4.6, -7.4], [0, -8.2]], [[9.4, -5.2], [11, -6.6]], [[14.2, 9], [14.2, 11.4]], [[8.9, 8.7], [8, 11], [8, 14]]];
const toLine = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const pathAt = (x, z) => { let d = 9; for (const p of PATHS) for (let i = 1; i < p.length; i++) d = Math.min(d, toLine(x, z, p[i - 1], p[i])); return d; };

function makeGround(constrained) {
  const N = constrained ? 768 : 1536, span = 48, big = noiseField(N, [[10, 0.5], [24, 0.35], [70, 0.3], [200, 0.25], [420, 0.25]], 11), r = rng(8);
  const moss = [[74, 92, 42], [112, 128, 58]], gravel = [[146, 138, 122], [196, 188, 170]], bed = [[58, 62, 48], [96, 94, 74]];
  const map = paint(N, N, (g) => {
    const d = g.createImageData(N, N), px = d.data;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) / N * span - 24, z = (j + 0.5) / N * span - 24, n = big[j * N + i], k = clamp((n - 0.3) * 2.4), way = 1 - ease(0.72, 1.0, pathAt(x, z) + (n - 0.5) * 0.9), wet = ease(-0.03, 0.12, pondAt(x, z) + (n - 0.5) * 0.08), speck = way * (r() - 0.5) * 46 + (r() - 0.5) * 12;
      const near = ease(0.5, 0.1, Math.max(Math.abs(x + 9) - 6, Math.abs(z - 0.5) - 3.5)) * 0.25, o = (j * N + i) * 4;
      for (let c = 0; c < 3; c++) { let v = moss[0][c] + (moss[1][c] - moss[0][c]) * k; v += (gravel[0][c] + (gravel[1][c] - gravel[0][c]) * k - v) * way; v += (bed[0][c] + (bed[1][c] - bed[0][c]) * k - v) * wet; px[o + c] = v * (1 - near) + speck; }
      px[o + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  });
  const C = 150, g = new THREE.PlaneGeometry(span, span, C, C); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)) - (Math.max(Math.abs(p.getX(i) + 9) - 5.7, Math.abs(p.getZ(i) - 0.5) - 3.2) < 0 ? 0.03 : 0)); g.computeVertexNormals();
  const bump = bumps.clone(); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(26, 26); bump.needsUpdate = true;
  const mesh = new THREE.Mesh(g, outdoor({ map, roughness: 1, bumpMap: bump, bumpScale: 5 }, { snow: 0.95 })); mesh.receiveShadow = true;
  // Modulate only direct light on submerged ground, preserving the bridge shadow.
  if (!constrained) {
    const material = mesh.material, weather = material.onBeforeCompile;
    material.customProgramCacheKey = () => 'niwa-pond-bed';
    material.onBeforeCompile = shader => {
      weather(shader);
      shader.vertexShader = 'varying vec3 bed;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bed = position;');
      shader.fragmentShader = 'varying vec3 bed; uniform float uTime, uWind;\n' + shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float depthBelow = ${POND.level} - bed.y;
        if (depthBelow > 0.0) {
          float drift = uTime * uWind * 0.72;
          vec2 q = bed.xz * 8.0;
          q += 1.35 * sin(q.yx * 0.65 + vec2(drift,-drift));
          float ridge = abs(sin(q.x + drift) + sin(q.y - drift) + 0.55 * cos(q.x - q.y));
          reflectedLight.directDiffuse *= 1.0 + 1.6 * smoothstep(0.0,0.22,depthBelow) * (1.0 - smoothstep(0.0,0.32,ridge));
        }`);
    };
  }
  return mesh;
}

/* A tiled hip roof with the slow upward curve of Japanese eaves. Centre of the eaves at the origin. */
const tiles = paint(128, 128, (g, w, h) => { for (let x = 0; x < w; x++) { const k = Math.abs(Math.sin(x / w * Math.PI * 2)) ** 0.6, v = 90 + 130 * k; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, 0, w, 5); g.fillRect(0, 64, w, 5); }, { repeat: [1, 1] });
const roofing = outdoor({ map: tiles, vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }, { snow: 0.95 });
export function roof(b, at, [w, d], rise, ridge, color = '#5a626c', { upturn = 0.28 } = {}) {
  const pos = [], uv = [], index = [], N = 12, K = 20, half = [w / 2, d / 2];
  const point = (side, u, v) => {   // side 0–3, u along the eaves -1 to 1, v from eaves 0 to ridge 1
    const long = side % 2 === 0, out = long ? half[1] : half[0], along = long ? half[0] : half[1], topAlong = long ? ridge / 2 : 0, topOut = long ? 0 : ridge / 2;
    const a = (along + (topAlong - along) * v) * u, o = out + (topOut - out) * v, y = rise * (0.62 * v + 0.38 * v * v) + upturn * (1 - v) ** 3 * Math.abs(u) ** 4;
    return [[a, y, o], [o, y, -a], [-a, y, -o], [-o, y, a]][side].concat([a, v]);
  };
  for (let side = 0; side < 4; side++) for (let i = 0; i <= K; i++) for (let j = 0; j <= N; j++) {
    const [x, y, z, a, v] = point(side, i / K * 2 - 1, j / N), k = pos.length / 3; pos.push(x, y, z); uv.push(a * 1.7, v * Math.hypot(rise, side % 2 ? (w - ridge) / 2 : d / 2) * 1.5);
    if (i < K && j < N) index.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  b.add(roofing, g, { at, color });
  b.bar(M.tile, [at[0] - ridge / 2 - 0.1, at[1] + rise + 0.05, at[2]], [at[0] + ridge / 2 + 0.1, at[1] + rise + 0.05, at[2]], 0.13, '#474e57');
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let j = 0; j < 8; j++) { const p = (v) => { const [x, y, z] = point(sz > 0 ? 0 : 2, sx * sz, v); return [at[0] + x, at[1] + y + 0.03, at[2] + z]; }; b.bar(M.tile, p(j / 8), p((j + 1) / 8), 0.075, '#4c535d'); }
  b.box(M.wood, [at[0], at[1] - 0.05, at[2]], [w - 0.5, 0.08, d - 0.5], '#6a5138');
}

function lantern(b, x, z, y, turn) {
  const s = '#8f9189', hex = (r0, r1, h, at, color = s) => b.add(M.stone, new THREE.CylinderGeometry(r1, r0, h, 6), { at: [x, y + at + h / 2, z], rot: [0, turn, 0], color });
  hex(0.3, 0.26, 0.12, 0); hex(0.2, 0.13, 0.08, 0.12); b.rod(M.stone, [x, y + 0.48, z], 0.095, 0.6, s); b.rod(M.stone, [x, y + 0.5, z], 0.115, 0.06, s); hex(0.13, 0.27, 0.12, 0.76); hex(0.27, 0.27, 0.05, 0.88);
  for (let i = 0; i < 6; i++) { const a = turn + (i + 0.5) / 6 * TAU; b.box(M.stone, [x + Math.sin(a) * 0.17, y + 1.06, z + Math.cos(a) * 0.17], [0.05, 0.28, 0.05], s, [0, a, 0]); }
  b.add(M.stone, new THREE.LatheGeometry([[0.0, 0.3], [0.07, 0.27], [0.16, 0.16], [0.3, 0.07], [0.42, 0.05], [0.42, 0], [0, 0]].map((p) => new THREE.Vector2(...p)).reverse(), 6), { at: [x, y + 1.2, z], rot: [0, turn, 0], color: '#83867c' });
  b.add(M.stone, UNIT.ball, { at: [x, y + 1.56, z], size: [0.07, 0.1, 0.07], color: s });
}

function makeHouse(b, root) {
  const { x, z, w, d, floor, roof: top } = HOUSE, back = z - d / 2, front = z + d / 2, dark = '#7a5a3e', wall = '#e6dcc4';
  b.box(M.wood, [x, floor - 0.06, z], [w, 0.12, d], '#9a7650'); for (let i = -6; i <= 6; i += 2) b.box(M.stone, [x + i, 0.1, front - 0.25], [0.3, 0.24, 0.3], '#8c8d86');
  b.box(M.stone, [x, 0.13, front + 0.55], [1.9, 0.2, 0.55], '#96978f');
  const mats = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.93, 1.86), tatami, 21), o = new THREE.Object3D(); mats.receiveShadow = true;
  for (let i = 0; i < 21; i++) { o.position.set(x - 5.72 + (i % 7) * 1.907, floor + 0.006, back + 0.75 + Math.floor(i / 7) * 0.93); o.rotation.set(-Math.PI / 2, 0, Math.PI / 2); o.scale.set(1, 1.025, 1); o.updateMatrix(); mats.setMatrixAt(i, o.matrix); } root.add(mats);
  b.box(M.plaster, [x, 1.7, back + 0.1], [w - 0.2, 2.75, 0.14], wall); b.box(M.wood, [x, 0.95, back + 0.19], [w - 0.2, 0.05, 0.05], dark); b.box(M.wood, [x, 2.45, back + 0.19], [w - 0.2, 0.08, 0.06], dark);
  for (const s of [-1, 1]) {   // paper screens down the sides
    const sx = x + s * (w / 2 - 0.12); for (let k = 0; k < 3; k++) { const pz = back + 0.75 + k * 1.1; b.box(M.paper, [sx, 1.35, pz], [0.02, 1.9, 1.02], '#ffffff'); for (let i = 0; i <= 4; i++) b.box(M.wood, [sx, 0.42 + i * 0.47, pz], [0.05, 0.03, 1.06], dark); for (let i = 0; i <= 3; i++) b.box(M.wood, [sx, 1.35, pz - 0.52 + i * 0.347], [0.05, 1.95, 0.028], dark); }
    b.box(M.plaster, [sx, 2.66, back + 1.85], [0.1, 0.7, 3.4], wall);
  }
  for (const px of [-6.5, -2.15, 2.15, 6.5]) { b.box(M.wood, [x + px, 1.72, front - 0.35], [0.15, 2.8, 0.15], dark); b.box(M.wood, [x + px, 1.72, back + 0.2], [0.15, 2.8, 0.15], dark); }
  b.box(M.wood, [x, 2.95, front - 0.35], [w, 0.2, 0.16], dark); b.box(M.wood, [x, 2.5, front - 0.35], [w, 0.07, 0.08], dark); for (let i = -12; i <= 12; i++) b.box(M.wood, [x + i * 0.53, 2.72, front - 0.35], [0.03, 0.38, 0.03], dark);
  roof(b, [x, top + 0.02, z], [w + 2.4, d + 2.3], 2.0, 7.4);
  // The tokonoma: an alcove for one scroll and one or two good things.
  const t = [x, floor, back + 0.55]; b.box(M.wood, [t[0], floor + 0.09, t[2]], [3.5, 0.18, 0.72], '#553722'); for (const s of [-1, 1]) b.add(M.wood, limb([{ p: [0, 0, 0], r: 0.085 }, { p: [0.02 * s, 1, 0.01], r: 0.075 }, { p: [-0.015, 2.5, 0], r: 0.07 }], 9), { at: [x + s * 1.72, floor, t[2] + 0.3], color: '#a98a62' }); b.box(M.wood, [x, 2.3, t[2] + 0.3], [3.5, 0.12, 0.1], dark);
  for (const [id, [tx, ty, tz]] of Object.entries(TABLES)) {   // low tables and cushions
    b.box(M.wood, [tx, ty - 0.03, tz], [1.7, 0.06, 1.05], id === 'kintsugi' ? '#8a6748' : '#a47c55'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(M.wood, [tx + sx * 0.72, (ty + floor) / 2 - 0.03, tz + sz * 0.4], [0.07, ty - floor - 0.06, 0.07], dark);
    b.add(M.matte, UNIT.ball, { at: [tx, floor + 0.05, tz + 0.95], size: [0.34, 0.06, 0.34], color: { origami: '#8d2f2a', kintsugi: '#2b3f5c', kirie: '#4d6a45' }[id] });
  }
}

function makeBridge(b) {
  const red = '#c23b24', w = BRIDGE.width / 2, N = 44; let last = null;
  for (let i = 0; i <= N; i++) { const p = deck(i / N); if (i < N) { const q = deck((i + 1) / N), tilt = Math.atan2(q.y - p.y, p.z - q.z); b.box(M.wood, [BRIDGE.x, (p.y + q.y) / 2 - 0.03, (p.z + q.z) / 2], [BRIDGE.width, 0.06, Math.hypot(p.z - q.z, p.y - q.y) * 0.93], i % 2 ? '#b08a62' : '#a27d57', [tilt, 0, 0]); } }
  for (const s of [-1, 1]) { const x = BRIDGE.x + s * (w - 0.05); last = null;
    for (let i = 0; i <= 16; i++) { const p = deck(i / 16), y = p.y; if (last) { for (const [h, r] of [[0.78, 0.05], [0.45, 0.032], [-0.1, 0.09]]) b.bar(M.lacquer, [x, last.y + h, last.z], [x, y + h, p.z], r, red); } if (i % 2 === 0) { const end = i === 0 || i === 16 || i === 8; b.box(M.lacquer, [x, y + 0.4, p.z], [0.1, end ? 1.0 : 0.82, 0.1], red); if (end) b.add(M.gold, UNIT.ball, { at: [x, y + 0.97, p.z], size: [0.075, 0.11, 0.075] }); } last = p; } }
  for (const t of [0.28, 0.72]) for (const s of [-1, 1]) { const p = deck(t); b.rod(M.lacquer, [BRIDGE.x + s * 0.62, p.y / 2 - 0.65, p.z], 0.09, p.y + 1.3, '#a8331f'); }
}

const WATER_FS = `uniform vec3 overhead, horizon, sunDir, sunColor; uniform float uTime, uWind, night; varying vec3 vW; uniform vec2 wake;
  uniform vec3 lanterns[2];
  float gleam(vec3 source, vec3 ray) {
    vec3 delta = source - vW;
    vec3 miss = delta - ray * max(0.0, dot(delta,ray));
    return 0.045 / (0.045 + dot(miss,miss));
  }
  vec2 wave( vec2 p, vec2 d, float f, float s, float a ) { return d * f * a * cos( dot( p, d ) * f + uTime * uWind * s ); }
  void main() {
    vec2 p = vW.xz, g = wave( p, vec2( 0.8, 0.6 ), 3.1, 0.9, 0.006 ) + wave( p, vec2( -0.5, 0.86 ), 5.3, 1.3, 0.0035 ) + wave( p, vec2( 0.2, -0.98 ), 9.1, 1.9, 0.0017 ) + wave( p, vec2( -0.94, -0.3 ), 14.0, 2.6, 0.0009 );
    vec2 offset = p - wake;
    float d = length(offset);
    g *= mix(0.32,1.0,uWind);
    g += offset / max(d,0.01) * sin(24.0*d - uTime*4.0*uWind) * 0.055
      * smoothstep(0.05,0.27,d) * (1.0-smoothstep(0.27,1.35,d)) * uWind;
    vec3 n = normalize( vec3( -g.x, 1.0, -g.y ) ), v = normalize( cameraPosition - vW ), r = reflect( -v, n );
    float f = 0.06 + 0.94 * pow( 1.0 - max( dot( n, v ), 0.0 ), 4.0 );
    vec3 sky = mix( horizon, overhead, smoothstep( 0.0, 0.7, r.y ) ); sky = mix( sky, vec3( 0.16, 0.22, 0.12 ), (1.0 - smoothstep( 0.08, 0.3, r.y )) * 0.6 * (1.0-night) );
    // Project the reflected ray onto the arched deck without rendering a second scene.
    #ifndef LIGHT_POND
      vec2 slope = r.xz / max(r.y,0.04);
      float h = ${(0.05-POND.level).toFixed(3)};
      float t = (${BRIDGE.z0} - (p.y + slope.y*h)) / ${(BRIDGE.z0-BRIDGE.z1).toFixed(3)};
      h += ${BRIDGE.rise} * sin(clamp(t,0.0,1.0)*3.14159);
      vec2 span = abs(p + slope*h - vec2(${BRIDGE.x},${((BRIDGE.z0+BRIDGE.z1)/2).toFixed(3)}));
      float edge = max(span.x - ${BRIDGE.width/2}, span.y - ${((BRIDGE.z0-BRIDGE.z1)/2).toFixed(3)});
      sky = mix(sky,vec3(0.13,0.055,0.032)*(1.0-0.85*night), (1.0-smoothstep(-0.06,0.06,edge))*smoothstep(0.0,0.08,r.y));
    #endif
    sky += night * vec3(2.5,1.15,0.38) * (gleam(lanterns[0],r) + gleam(lanterns[1],r));
    vec3 c = mix( vec3( 0.03, 0.085, 0.07 ) * ( 0.25 + 0.75 * ( 1.0 - night ) ), sky, clamp( f * 1.15, 0.0, 1.0 ) ) + sunColor * pow( max( dot( r, sunDir ), 0.0 ), 260.0 ) * 1.3;
    gl_FragColor = vec4( c, mix( 0.62, 0.97, f ) );
    #include <colorspace_fragment>
  }`;

const koiSkin = (seed) => paint(128, 64, (g) => { const r = rng(seed); g.fillStyle = ['#f6efe2', '#e2762d', '#f4ede1', '#d9a441'][seed % 4]; g.fillRect(0, 0, 128, 64); for (let i = 0; i < 7; i++) { g.fillStyle = seed % 4 === 1 ? '#f8f0e2' : i % 3 === 2 ? '#22242a' : '#d9521f'; g.beginPath(); g.ellipse(14 + r() * 100, r() * 64, 7 + r() * 14, 6 + r() * 13, r() * 3, 0, TAU); g.fill(); } });
function makeKoi() {
  const group = new THREE.Group(), fish = [];
  for (let i = 0; i < 9; i++) {
    const body = new THREE.SphereGeometry(1, 20, 12); body.rotateZ(Math.PI / 2); const p = body.attributes.position;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), t = (1 - x) / 2, thick = Math.sin(Math.min(1, t * 1.15 + 0.06) * Math.PI) ** 0.6 * (1 - t * 0.62); p.setXYZ(k, x, p.getY(k) * 0.26 * thick, p.getZ(k) * 0.24 * thick); }
    const tail = new THREE.Shape(); tail.moveTo(0, 0); tail.quadraticCurveTo(-0.3, 0.22, -0.62, 0.34); tail.quadraticCurveTo(-0.42, 0, -0.62, -0.34); tail.quadraticCurveTo(-0.3, -0.22, 0, 0);
    const fin = new THREE.ShapeGeometry(tail, 6); fin.rotateX(Math.PI / 2); fin.translate(-0.88, 0, 0);
    const phase = { value: i * 1.7 }, m = new THREE.MeshStandardMaterial({ map: koiSkin(i), roughness: 0.4, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, shared, { uPhase: phase }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWind, uPhase;').replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.z += ( 0.25 + 0.75 * uWind ) * 0.16 * pow( ( 1.0 - position.x ) * 0.5, 1.6 ) * sin( uTime * 4.2 + uPhase + position.x * 2.4 );'); };
    const f = new THREE.Group(); f.add(new THREE.Mesh(body, m), new THREE.Mesh(fin, m)); f.scale.setScalar(0.2 + (i % 4) * 0.035); group.add(f); fish.push({ f, a: i / 9 * TAU, r: 0.28 + (i * 37 % 10) / 10 * 0.36, speed: 0.07 + (i % 3) * 0.02, way: i % 2 ? 1 : -1, deep: 0.1 + (i % 3) * 0.06 });
  }
  return { group, step(t) { for (const k of fish) { const a = k.a + t * k.speed * k.way, wob = k.r + 0.1 * Math.sin(t * 0.11 + k.a * 3), at = (q) => [POND.x + Math.cos(q) * POND.rx * wob, POND.z + Math.sin(q) * POND.rz * wob], [x, z] = at(a), [nx, nz] = at(a + 0.02 * k.way); k.f.position.set(x, POND.level - k.deep, z); k.f.rotation.y = Math.atan2(-(nz - z), nx - x); } } };
}

/* Petals, leaves, rain or snow, falling round the eye. Every drop's path is worked out on the graphics card. */
function makeWeather(count) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), seed = new Float32Array(count * 4), r = rng(77); for (let i = 0; i < seed.length; i++) seed[i] = r();
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = count;
  const u = { ...shared, uKind: { value: 0 }, uMuch: { value: 0 }, uFall: { value: 0 }, uTint: { value: new THREE.Color('#ffd9e2') }, uLight: { value: 1 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 seed; uniform float uFall, uKind, uMuch, uTime; varying vec2 vUv; varying float vHide;
      void main() { vUv = uv; vHide = step( uMuch, seed.w ); bool rain = uKind > 2.5; vec3 box = vec3( 24.0, 9.0, 24.0 );
        vec3 p = vec3( seed.x * 24.0, seed.y * 9.0 - uFall * ( 0.8 + seed.z * 0.5 ), seed.z * 24.0 ); if ( !rain ) { p.x += uFall * 0.5 + sin( uFall * 1.3 + seed.w * 40.0 ) * 0.5; p.z += cos( uFall * 1.1 + seed.y * 40.0 ) * 0.4; }
        vec3 c = cameraPosition + vec3( 0.0, 1.5, 0.0 ); p = c + mod( p - c, box ) - box * 0.5;
        vec3 off; if ( rain ) { vec3 side = normalize( cross( cameraPosition - p, vec3( 0.0, 1.0, 0.0 ) ) ); off = side * position.x * 0.008 + vec3( 0.0, position.y * 0.42, 0.0 ); }
        else { float a = uFall * ( 1.5 + seed.x * 2.0 ) + seed.y * 30.0, b = uFall * 1.7 + seed.x * 20.0, s = uKind > 1.5 ? 0.035 : 0.06; vec2 k = position.xy * s; off = vec3( k.x * cos( a ), k.y * sin( b ) + k.x * sin( a ) * 0.5, k.y * cos( b ) ); }
        vec4 v = viewMatrix * vec4( p + off, 1.0 ); gl_Position = projectionMatrix * v; if ( v.z > -0.7 ) vHide = 1.0; }`,
    fragmentShader: `uniform vec3 uTint; uniform float uKind, uLight; varying vec2 vUv; varying float vHide;
      void main() { if ( vHide > 0.5 ) discard; vec2 p = vUv * 2.0 - 1.0; float a = uKind > 2.5 ? 0.22 * ( 1.0 - abs( p.y ) ) : smoothstep( 1.0, 0.7, length( p * vec2( uKind < 1.5 ? 1.45 : 1.0, 1.0 ) ) ) * 0.92; if ( a < 0.03 ) discard; gl_FragColor = vec4( uTint * uLight, a );
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; return { mesh, u };
}

export function createScenery(scene, { constrained = false } = {}) {
  const root = new THREE.Group(); scene.add(root); const b = builder(root), r = rng(31);
  root.add(makeGround(constrained)); makeHouse(b, root); makeBridge(b);
  const out = new THREE.Mesh(new THREE.RingGeometry(23.4, 190, 48).rotateX(-Math.PI / 2).translate(0, -0.12, 0), outdoor({ color: '#6b7a48', roughness: 1 })); root.add(out);

  for (const [cx, cz, w, d] of [[0, -19.4, 41.3, 0.34], [0, 18.4, 0, 0], [-20.4, -0.5, 0.34, 38], [20.4, -0.5, 0.34, 38]]) if (w) wall(cx, cz, w, d);   // the garden wall, open at the gate
  wall(-11.4, 18.4, 18.3, 0.34); wall(11.4, 18.4, 18.3, 0.34);
  function wall(cx, cz, w, d) { const long = w > d, l = long ? w : d; b.box(M.stone, [cx, 0.3, cz], [w + 0.1, 0.9, d + 0.1], '#85867c'); b.box(M.plaster, [cx, 1.45, cz], [w, 1.5, d], '#e4d9c0'); b.box(M.wood, [cx, 2.14, cz], [w + 0.06, 0.1, d + 0.06], '#5f4733');
    for (const s of [-1, 1]) b.box(M.tile, [cx + (long ? 0 : s * 0.21), 2.3, cz + (long ? s * 0.21 : 0)], long ? [w, 0.07, 0.5] : [0.5, 0.07, d], '#555c66', long ? [s * 0.5, 0, 0] : [0, 0, -s * 0.5]); for (let k = -l / 2; k <= l / 2; k += 0.34) for (const s of [-1, 1]) b.add(M.tile, UNIT.rod, { at: long ? [cx + k, 2.34, cz + s * 0.21] : [cx + s * 0.21, 2.34, cz + k], size: [0.05, 0.5, 0.05], rot: long ? [Math.PI / 2 + s * 0.5, 0, 0] : [Math.PI / 2, 0, Math.PI / 2 - s * 0.5].map((v, i) => (i === 0 ? 0 : v)), color: '#5f6771' });
    b.bar(M.tile, long ? [cx - w / 2, 2.44, cz] : [cx, 2.44, cz - d / 2], long ? [cx + w / 2, 2.44, cz] : [cx, 2.44, cz + d / 2], 0.09, '#474e57'); }
  { const red = '#c8402a', z = 13.4; for (const s of [-1, 1]) { b.add(M.lacquer, limb([{ p: [0, -0.1, 0], r: 0.2 }, { p: [-s * 0.14, 3.75, 0], r: 0.165 }], 18), { at: [s * 1.95, 0, z], color: red }); b.rod(M.matte, [s * 1.95, 0.14, z], 0.225, 0.3, '#26221f'); }
    b.box(M.lacquer, [0, 2.95, z], [4.7, 0.24, 0.16], red); b.box(M.lacquer, [0, 3.35, z], [0.26, 0.6, 0.12], red);
    const beam = (y, w, h, dz, color) => { const g = new THREE.BoxGeometry(w, h, dz, 28, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 0.3 * (Math.abs(p.getX(i)) / (w / 2)) ** 2.6); g.computeVertexNormals(); b.add(M.lacquer, g, { at: [0, y, z], color }); }; beam(3.72, 5.4, 0.2, 0.26, red); beam(3.89, 5.7, 0.15, 0.36, '#2a2522'); }

  const edge = '#8b8c84'; for (const [x, z, w, d] of [[COURT.x + COURT.width / 2, COURT.z - 0.09, COURT.width + 0.36, 0.18], [COURT.x + COURT.width / 2, COURT.z + COURT.depth + 0.09, COURT.width + 0.36, 0.18], [COURT.x - 0.09, COURT.z + COURT.depth / 2, 0.18, COURT.depth], [COURT.x + COURT.width + 0.09, COURT.z + COURT.depth / 2, 0.18, COURT.depth]]) b.box(M.stone, [x, 0.0, z], [w, 0.14, d], edge);
  // The rake rack beside the court.
  for (const s of [-1, 1]) b.box(M.wood, [-2.35, 0.55, 1.4 + s * 0.65], [0.08, 1.1, 0.08], '#8a6442'); b.box(M.wood, [-2.35, 0.95, 1.4], [0.06, 0.07, 1.4], '#8a6442');
  for (let i = 0; i < 3; i++) { const z = 1 + i * 0.4, wide = 0.24 + i * 0.1; b.bar(M.pale, [-2.18, 0.1, z], [-2.42, 1.75, z], 0.017, '#ffffff'); b.box(M.pale, [-2.17, 0.1, z], [0.05, 0.07, wide], '#e8d0a8'); for (let k = -2; k <= 2; k++) b.box(M.pale, [-2.16, 0.04, z + k * wide / 5], [0.03, 0.08, 0.02], '#e8d0a8'); }

  LANTERNS.forEach(([x, z], i) => lantern(b, x, z, ground(x, z), i * 0.7));
  ROCKS.forEach(([x, z, s], i) => b.add(M.stone, rock(i + 2), { at: [x, ground(x, z) + s * 0.3, z], size: [s * 0.8, s * 0.72, s * 0.75], rot: [0, i * 1.3, 0], color: ['#7b7d78', '#86837a', '#6f7472'][i % 3] }));
  for (let i = 0; i < 74; i++) { const a = i / 74 * TAU + r() * 0.05; let k = 1.25; while (pondAt(POND.x + Math.cos(a) * POND.rx * k, POND.z + Math.sin(a) * POND.rz * k) < 0.02) k -= 0.01; const x = POND.x + Math.cos(a) * POND.rx * k, z = POND.z + Math.sin(a) * POND.rz * k, s = 0.17 + r() * 0.24; if (Math.abs(x - BRIDGE.x) < 1.1) continue; b.add(M.stone, rock(i % 9 + 20), { at: [x, -0.1 + r() * 0.05, z], size: [s * 1.25, s * 0.8, s], rot: [r(), r() * 6, r()], color: ['#7f817c', '#8d8a80', '#6c716f'][i % 3] }); }
  for (const way of PATHS.slice(0, 4)) { let left = 0.4; for (let i = 1; i < way.length; i++) { const [a, c] = [way[i - 1], way[i]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let t = left; t < l; t += 0.78) { const x = a[0] + (c[0] - a[0]) * t / l + (r() - 0.5) * 0.3, z = a[1] + (c[1] - a[1]) * t / l + (r() - 0.5) * 0.3; if (z < -8.9 || pondAt(x, z) > -0.03) continue; b.add(M.stone, rock(i * 3 + Math.round(t * 2), 0.14), { at: [x, ground(x, z) - 0.008, z], size: [0.34 + r() * 0.08, 0.045, 0.27 + r() * 0.08], rot: [0, r() * 6, 0], color: r() < 0.5 ? '#9b9b93' : '#8b8a80' }); } } }

  // The bonsai corner: a stand in the sun, a roofed shelf, and two quiet neighbours on it.
  { const [x, y, z] = STAND.sun; b.box(M.wood, [x, y - 0.04, z], [1.15, 0.08, 0.75], '#7d5b3f'); for (const s of [-1, 1]) { b.box(M.wood, [x + s * 0.42, y / 2 - 0.04, z], [0.12, y - 0.08, 0.5], '#6a4b33'); } b.box(M.wood, [x, 0.25, z], [0.9, 0.06, 0.08], '#6a4b33');
    const [ex, ey, ez] = STAND.eaves; b.box(M.wood, [ex, ey - 0.04, ez], [2.5, 0.08, 0.75], '#8a6442'); b.box(M.wood, [ex, 0.3, ez], [2.4, 0.05, 0.6], '#8a6442'); for (const s of [-1, 1]) { b.box(M.wood, [ex + s * 1.1, ey / 2 - 0.04, ez], [0.08, ey - 0.08, 0.6], '#6a4b33'); for (const k of [-1, 1]) b.box(M.wood, [ex + s * 1.5, 1.2, ez + k * 0.75], [0.1, 2.5, 0.1], '#6a4b33'); } roof(b, [ex, 2.4, ez], [4, 2.5], 0.85, 1.9, '#66594a', { upturn: 0.12 }); }

  // The koto stage.
  { const { x, z, w, d, floor } = STAGE; b.box(M.pale, [x, floor - 0.05, z], [w, 0.1, d], '#e7c99c'); b.box(M.wood, [x, floor / 2 - 0.06, z], [w - 0.3, floor - 0.1, d - 0.3], '#5f4631'); b.box(M.stone, [x, 0.12, z + d / 2 + 0.4], [1.6, 0.18, 0.45], '#96978f'); for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(M.lacquer, [x + s * (w / 2 - 0.15), floor + (k < 0 ? 1.35 : 0.2), z + k * (d / 2 - 0.15)], [0.13, k < 0 ? 2.7 : 0.42, 0.13], '#8c2f22'); b.box(M.lacquer, [x, floor + 2.62, z - d / 2 + 0.15], [w, 0.14, 0.14], '#8c2f22');
    b.box(M.matte, [x, floor + 0.02, z + 0.35], [4.2, 0.03, 2.2], '#8f2b28'); b.box(M.matte, [x, floor + 0.024, z + 0.35], [4.0, 0.03, 2.0], '#b23a30'); }

  // The shed, and three raised beds for fruit.
  createShed(b, root, roof);
  for (const [x, z] of PATCH_BEDS) { b.box(M.matte, [x, PATCH.top / 2 - 0.02, z], [1.1, PATCH.top - 0.04, 1.1], '#4a3626'); for (const s of [-1, 1]) { b.box(M.wood, [x + s * 0.58, PATCH.top / 2, z], [0.07, PATCH.top + 0.04, 1.23], '#8a6442'); b.box(M.wood, [x, PATCH.top / 2, z + s * 0.58], [1.1, PATCH.top + 0.04, 0.07], '#8a6442'); } }
  for (const s of [-1, 0, 1]) b.bar(M.lacquer, [PATCH.x + s * 1.9, 0, PATCH.z + 0.85], [PATCH.x + s * 1.9, 1.35, PATCH.z + 0.85], 0.03, '#8a9a4a'); for (const y of [0.55, 0.9, 1.25]) b.bar(M.lacquer, [PATCH.x - 2.05, y, PATCH.z + 0.85], [PATCH.x + 2.05, y, PATCH.z + 0.85], 0.02, '#9aa355');

  // Bamboo along the north wall.
  const culms = [], leavesOf = []; for (let i = 0; i < 88; i++) { const west = i < 50, x = west ? -19.6 + r() * 8.5 : 11.8 + r() * 7.8, z = -18.9 + r() * (west ? 3 : 1.9); if (TREES.some(([, tx, tz]) => Math.hypot(x - tx, z - tz) < 1)) continue; const h = 5 + r() * 2.6, tip = [(r() - 0.5) * 1.1, (r() - 0.5) * 1.1], y = ground(x, z) - 0.1; culms.push({ x, y, z, h, tip }); for (let k = 0; k < 19; k++) { const t = 0.42 + 0.58 * r(), a = r() * TAU, d = 0.15 + r() * 0.5; leavesOf.push({ p: [x + tip[0] * t * t + Math.cos(a) * d, y + h * t, z + tip[1] * t * t + Math.sin(a) * d], n: [Math.cos(a), 0.5, Math.sin(a)], size: 0.42 + r() * 0.34, rand: r() }); } }
  for (const c of culms) { const g = limb(Array.from({ length: 7 }, (_, i) => { const t = i / 6; return { p: [c.tip[0] * t * t, c.h * t, c.tip[1] * t * t], r: 0.042 * (1 - 0.65 * t) }; }), 7); b.add(M.lacquer, g, { at: [c.x, c.y, c.z], color: r() < 0.4 ? '#8a9a4a' : '#6f8f45' }); }
  root.add(createCards('bamboo', leavesOf));
  // Clipped azaleas: soft green mounds.
  const hedge = []; for (const [x, z, s] of [[-16.4, 7.4, 0.8], [-15, 8.1, 0.6], [-6.9, -7.9, 0.55], [-17.9, -5.6, 0.7], [4.7, -4.2, 0.55], [17.4, -5.4, 0.7], [16.6, 2.8, 0.65], [2.9, 7.3, 0.5], [-4.9, 9.9, 0.6], [-10.2, 7.3, 0.7], [3.1, 13.9, 0.5], [4.6, 16.2, 0.75], [-2.9, 15.4, 0.6], [2.9, 15.6, 0.6], [-14.9, -11.6, 0.6], [6.9, -11.4, 0.55]]) for (let i = 0; i < 150; i++) { const y = 1 - 1.02 * (i + 0.5) / 150, q = Math.sqrt(1 - y * y), a = i * 2.39996; hedge.push({ p: [x + Math.cos(a) * q * s, ground(x, z) + y * s * 0.72, z + Math.sin(a) * q * s], n: [Math.cos(a) * q, y + 0.2, Math.sin(a) * q], size: 0.24 + r() * 0.1, rand: r() }); }
  root.add(createCards('leaf', hedge, ['#3d6233', '#567c3f']));

  const shishi = new THREE.Group(), sb = builder(shishi); { const at = [2.95, 0, 4.9]; b.add(M.stone, rock(40), { at: [at[0], 0.1, at[2]], size: [0.34, 0.24, 0.3], color: '#7b7d78' }); for (const s of [-1, 1]) b.bar(M.lacquer, [at[0] - 0.35, 0, at[2] + s * 0.13], [at[0] - 0.35, 0.62, at[2] + s * 0.13], 0.025, '#8a9a4a'); b.bar(M.lacquer, [at[0] - 1.1, 0.95, at[2]], [at[0] - 0.42, 0.78, at[2]], 0.025, '#9aa355'); b.bar(M.lacquer, [at[0] - 1.05, 0, at[2]], [at[0] - 1.05, 1.05, at[2]], 0.03, '#8a9a4a'); sb.bar(M.lacquer, [-0.28, 0, 0], [0.5, 0, 0], 0.045, '#a3ac5c'); shishi.position.set(at[0] - 0.35, 0.55, at[2]); sb.done(); root.add(shishi); }
  const pads = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20, 0.25, TAU - 0.5).rotateX(-Math.PI / 2), outdoor({ color: '#5f8a48', side: THREE.DoubleSide, roughness: 0.6 }), 26), o = new THREE.Object3D(); for (let i = 0; i < 26; i++) { const side = i < 15 ? [5.6, 4.1] : [13.4, 1.2]; o.position.set(side[0] + (r() - 0.5) * 2.6, POND.level + 0.012 + i * 0.0004, side[1] + (r() - 0.5) * 1.8); o.rotation.y = r() * 6; o.scale.setScalar(0.13 + r() * 0.17); o.updateMatrix(); pads.setMatrixAt(i, o.matrix); } pads.receiveShadow = true; root.add(pads);
  b.done();

  const trees = TREES.map(([kind, x, z, h, style, turn], i) => { const t = createTree({ kind, style, seed: i * 3 + 2, spread: kind === 'pine' ? 1.15 : 1.45, flat: kind === 'pine' ? 0.34 : 0.62, perPad: constrained ? 90 : kind === 'pine' ? 190 : 230, leaf: kind === 'pine' ? 0.13 : 0.1, girth: 0.9 }); t.root.position.set(x, ground(x, z) - 0.06, z); t.root.scale.setScalar(h); t.root.rotation.y = turn; root.add(t.root); return t; });

  // Mount Fuji, borrowed from far beyond the wall.
  const far = new THREE.Group(), cone = new THREE.CylinderGeometry(1, 1, 1, 72, 30, true), cp = cone.attributes.position; for (let i = 0; i < cp.count; i++) { const t = cp.getY(i) + 0.5, a = Math.atan2(cp.getZ(i), cp.getX(i)), rad = 12 + 150 * (1 - t) ** 1.9 + 1.5 * Math.sin(a * 9) * (1 - t); cp.setXYZ(i, Math.cos(a) * rad, t * 74 + (t > 0.97 ? 1.2 * Math.sin(a * 5) : 0), Math.sin(a) * rad); }
  const fujiU = { uHaze: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uCap: { value: new THREE.Color() } }, fuji = new THREE.Mesh(cone, new THREE.ShaderMaterial({ uniforms: fujiU, side: THREE.DoubleSide, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: `varying vec3 vP; uniform vec3 uHaze, uDeep, uCap; void main() { float a = atan( vP.z, vP.x ), h = vP.y / 74.0, line = 0.63 + 0.05 * sin( a * 11.0 ) + 0.035 * sin( a * 27.0 + 1.0 ) + 0.02 * sin( a * 53.0 ); vec3 c = mix( uDeep, uCap, smoothstep( line - 0.015, line + 0.03, h ) * ( 0.86 + 0.14 * sin( a * 23.0 ) ) ); gl_FragColor = vec4( mix( uHaze, c, 0.25 + 0.6 * smoothstep( 0.0, 0.5, h ) ), 1.0 );\n #include <colorspace_fragment>\n }` })); fuji.position.set(62, -6, -235); far.add(fuji);
  const hills = []; for (const [dist, tall, k] of [[150, 15, 0.55], [105, 8.5, 0.8]]) { const pos = [], ix = [], N = 160; for (let i = 0; i <= N; i++) { const a = i / N * TAU, h = tall * (0.5 + 0.28 * Math.sin(a * 5 + dist) + 0.22 * Math.sin(a * 11 + 2) + 0.05 * Math.sin(a * 41)); pos.push(Math.cos(a) * dist, -2, Math.sin(a) * dist, Math.cos(a) * dist, h, Math.sin(a) * dist); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false, side: THREE.DoubleSide, toneMapped: false })); far.add(m); hills.push([m, k]); }
  scene.add(far);

  const distanceToPond = ([x,z]) => Math.hypot(x-POND.x,z-POND.z);
  const lanterns = [...LANTERNS].sort((a,b) => distanceToPond(a)-distanceToPond(b)).slice(0,2)
    .map(([x,z]) => new THREE.Vector3(x,ground(x,z)+1.13,z));
  const waterU = { wake: { value: new THREE.Vector2() }, lanterns: { value: lanterns }, overhead: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunColor: { value: new THREE.Color() }, night: { value: 0 }, ...shared };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(POND.rx * 2.5, POND.rz * 2.5).rotateX(-Math.PI / 2).translate(POND.x, POND.level, POND.z), new THREE.ShaderMaterial({ uniforms: waterU, defines: constrained ? { LIGHT_POND: 1 } : {}, transparent: true, vertexShader: 'varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: WATER_FS })); water.renderOrder = 1; root.add(water);
  const koi = makeKoi(); root.add(koi.group); const weather = makeWeather(constrained ? 260 : 620); scene.add(weather.mesh);

  let fall = 0, tip = 0, knock = false; const rgb = (c, [x, y, z]) => c.setRGB(x, y, z, THREE.SRGBColorSpace), tint = new THREE.Color(), leafy = new THREE.Color('#5f7a4a');
  return {
    root, trees,
    /* The year: leaves, blossom and snow. `signs` from calendar.mjs. */
    season(signs, rain) {
      for (const t of trees) t.season(signs); shared.uSnow.value = signs.snow;
      const u = weather.u, [kind, much, color] = rain && signs.snow < 0.2 ? [3, 1, '#c9d6e4'] : signs.snow > 0.3 ? [2, rain ? 1 : 0.35, '#ffffff'] : signs.blossom > 0.25 ? [0, 0.3 * signs.blossom, '#f7c9d5'] : signs.turn > 0.5 && signs.leaf > 0.05 ? [1, 0.16, '#c9502a'] : [0, 0, '#ffffff'];
      u.uKind.value = kind; u.uMuch.value = much; u.uTint.value.set(color); weather.mesh.visible = much > 0;
    },
    /* Every frame. `sky` from the engine's skyAt(). */
    step(dt, time, sky) {
      const calm = shared.uWind.value; shared.uTime.value = time; koi.step(time * (0.3 + 0.7 * calm));
      const lead = koi.group.children[0].position;
      waterU.wake.value.set(lead.x, lead.z);
      fall += dt * (weather.u.uKind.value > 2.5 ? 7 : 0.75) * (calm || 0.35); weather.u.uFall.value = fall; weather.u.uLight.value = 1 - 0.6 * sky.night;
      rgb(waterU.overhead.value, sky.overhead); rgb(waterU.horizon.value, sky.horizon); waterU.sunDir.value.set(...sky.key.dir); rgb(waterU.sunColor.value, sky.key.color).multiplyScalar(sky.key.power / 2.8); waterU.night.value = sky.night;
      rgb(fujiU.uHaze.value, sky.horizon); rgb(tint, sky.overhead); fujiU.uDeep.value.copy(tint).lerp(fujiU.uHaze.value, 0.35); fujiU.uCap.value.set('#ffffff').lerp(fujiU.uHaze.value, 0.25 + 0.45 * sky.night);
      for (const [m, k] of hills) m.material.color.copy(leafy).multiplyScalar(1 - 0.75 * sky.night).lerp(fujiU.uHaze.value, k);
      // The deer scarer fills for eleven seconds, tips, and knocks on its stone.
      const t = time % 12; tip = t < 10.6 ? 0.22 - 0.05 * t / 10.6 : t < 11 ? 0.17 - 0.75 * ease(10.6, 11, t) : -0.58 + 0.8 * ease(11.1, 11.45, t); shishi.rotation.z = -tip; knock = t > 11.42 && t - dt <= 11.42;
      return knock;
    },
  };
}
export { createTree };
