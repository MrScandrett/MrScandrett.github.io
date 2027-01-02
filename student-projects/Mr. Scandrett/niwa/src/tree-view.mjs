/* tree-view.mjs: draws a tree from its skeleton. The same code draws the bonsai and the full-size garden trees.
 * Leaves are small cards: every leaf knows a random number, so "60% of leaves are out" shows the same 60% each time. */
import { THREE } from '../../../../assets/vendor/three-bundle.min.js';
import { limb, M, outdoor, paint, rng, shared } from './materials.mjs';
import { grow, leaves } from './skeleton.mjs';

const TAU = Math.PI * 2;
const card = (draw) => paint(128, 128, (g) => { g.translate(64, 64); draw(g, rng(4)); });
const ART = {
  pine: card((g, r) => { g.lineCap = 'round'; for (let i = 0; i < 64; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 3.7, l = 34 + r() * 26; g.strokeStyle = `hsl(${92 + r() * 30} ${18 + r() * 22}% ${68 + r() * 30}%)`; g.lineWidth = 2.1; g.beginPath(); g.moveTo(0, 18); g.lineTo(Math.cos(a) * l, 18 + Math.sin(a) * l); g.stroke(); } }),
  maple: card((g, r) => { for (let n = 0; n < 4; n++) { g.save(); g.translate((r() - 0.5) * 58, (r() - 0.5) * 58); g.rotate(r() * TAU); g.fillStyle = `hsl(0 0% ${80 + r() * 20}%)`; g.beginPath(); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.62, l = [14, 23, 30, 34, 30, 23, 14][i]; g.lineTo(Math.sin(a - 0.3) * 9, -Math.cos(a - 0.3) * 9); g.lineTo(Math.sin(a) * l, -Math.cos(a) * l); } g.lineTo(2, 8); g.lineTo(0, 20); g.lineTo(-2, 8); g.fill(); g.restore(); } }),
  leaf: card((g, r) => { for (let n = 0; n < 8; n++) { g.save(); g.translate((r() - 0.5) * 70, (r() - 0.5) * 70); g.rotate(r() * TAU); g.fillStyle = `hsl(0 0% ${74 + r() * 26}%)`; g.beginPath(); g.moveTo(0, -23); g.quadraticCurveTo(13, -2, 0, 20); g.quadraticCurveTo(-13, -2, 0, -23); g.fill(); g.restore(); } }),
  bamboo: card((g, r) => { for (let n = 0; n < 13; n++) { g.save(); g.translate((r() - 0.5) * 60, (r() - 0.5) * 60); g.rotate(Math.PI + (r() - 0.5) * 2.2); g.fillStyle = `hsl(0 0% ${72 + r() * 28}%)`; g.beginPath(); g.moveTo(0, -30); g.quadraticCurveTo(6.5, -8, 0, 10); g.quadraticCurveTo(-6.5, -8, 0, -30); g.fill(); g.restore(); } }),
  blossom: card((g, r) => { for (let n = 0; n < 7; n++) { g.save(); g.translate((r() - 0.5) * 72, (r() - 0.5) * 72); g.rotate(r() * TAU); const s = 0.75 + r() * 0.4; g.scale(s, s); g.fillStyle = `hsl(345 ${40 + r() * 40}% ${90 + r() * 9}%)`; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.beginPath(); g.ellipse(0, -11, 7.4, 10, 0, 0, TAU); g.fill(); } g.fillStyle = '#c75f7f'; g.beginPath(); g.arc(0, 0, 3.6, 0, TAU); g.fill(); g.restore(); } }),
};
function foliage(map, { glow = 0.18 } = {}) {
  const u = { uOut: { value: 1 }, uTone: { value: new THREE.Color() }, uTone2: { value: new THREE.Color() } };
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82 }); m.userData.u = u;
  const grow = `float here = smoothstep( aRand * 0.9, aRand * 0.9 + 0.1, uOut ); transformed *= here;
    transformed.xy += uWind * 0.05 * vec2( sin( uTime * 1.7 + aRand * 40.0 ), sin( uTime * 2.3 + aRand * 70.0 ) );`;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRand; varying float vRand, vUp; uniform float uOut, uTime, uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vRand = aRand; ${grow}`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vUp = normalize( mat3( modelMatrix ) * mat3( instanceMatrix ) * objectNormal ).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vRand, vUp; uniform vec3 uTone, uTone2; uniform float uSnow;')
      .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;').replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix( uTone, uTone2, fract( vRand * 7.3 ) ) * ( 0.72 + 0.28 * vUp + 0.2 * fract( vRand * 31.0 ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.9, 0.93, 0.97 ), uSnow * 0.8 * smoothstep( 0.45, 0.9, vUp ) );`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${glow.toFixed(2)};`);
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, shared, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRand; uniform float uOut, uTime, uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>\n ${grow}`); };
  m.userData.depth = depth; return m;
}
/* A loose cloud of cards: { p, n, size, rand }. Used for bamboo and hedges. */
export function createCards(art, list, tones = ['#5f8a3c', '#88a94e']) {
  const m = foliage(ART[art]), mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, list.length), ra = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1), o = new THREE.Object3D(); mesh.customDepthMaterial = m.userData.depth;
  list.forEach((l, i) => { o.position.set(...l.p); o.lookAt(l.p[0] + l.n[0], l.p[1] + l.n[1], l.p[2] + l.n[2]); o.rotateZ((l.rand - 0.5) * (art === 'bamboo' ? 1.2 : TAU)); o.scale.setScalar(l.size); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); ra.array[i] = l.rand; });
  mesh.geometry.setAttribute('aRand', ra); m.userData.u.uOut.value = 1.2; m.userData.u.uTone.value.set(tones[0]); m.userData.u.uTone2.value.set(tones[1]); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; return mesh;
}
const bark = { pine: '#5b4636', maple: '#7d7365', cherry: '#5e4440' };
const QUAD = new THREE.PlaneGeometry(1, 1);

/* kind: pine, maple or cherry. `shoots` lengthen a pad's leaves. */
export function createTree({ kind = 'pine', style = 'moyogi', from, bend, girth, seed = 1, spread = 1, flat = 0.42, perPad = 150, leaf = 0.1, shoots = null, sides = 9 }) {
  const root = new THREE.Group(), wood = outdoor({ color: bark[kind], roughness: 0.95, bumpMap: M.stone.bumpMap, bumpScale: 3 }, { snow: 0.6 }), sets = [], pads = []; let body = null, trunk = null;
  const add = (art, count) => { const m = foliage(ART[art]), mesh = new THREE.InstancedMesh(QUAD.clone(), m, count); mesh.customDepthMaterial = m.userData.depth; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.geometry.setAttribute('aRand', new THREE.InstancedBufferAttribute(new Float32Array(count), 1)); root.add(mesh); sets.push({ art, mesh, u: m.userData.u }); };
  const total = 9 * perPad; add(kind === 'cherry' ? 'leaf' : kind, total); if (kind === 'cherry') add('blossom', total);
  const o = new THREE.Object3D(), n = new THREE.Vector3(), p = new THREE.Vector3();

  function shape(opt) {
    body = grow({ style, from, bend, girth, seed, spread, flat, ...opt });
    trunk?.geometry.dispose(); trunk?.removeFromParent();
    const list = [limb(body.trunk, sides), ...body.branches.map((b) => limb(b, Math.max(5, sides - 3)))], pos = [], nor = [], uv = [], index = []; let base = 0;
    for (const g of list) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); for (const i of g.index.array) index.push(i + base); base += g.attributes.position.count; g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    trunk = new THREE.Mesh(g, wood); trunk.castShadow = trunk.receiveShadow = true; root.add(trunk); pads.length = 0; pads.push(...body.pads); dress(opt?.shoots || shoots);
  }
  function dress(lengths) {
    sets.forEach(({ mesh, art }, s) => {
      let i = 0; const ra = mesh.geometry.attributes.aRand;
      body.pads.forEach((pad, k) => {
        const long = lengths ? lengths[k] : 0.25, wild = Math.max(0, long - 0.3), grown = { p: [pad.p[0], pad.p[1] + wild * 0.03, pad.p[2]], size: pad.size.map((v, a) => v * (1 + wild * (a === 1 ? 0.75 : 0.25)) * (long < 0.12 ? 0.88 : 1)) };
        for (const l of leaves(grown, perPad, seed * 9 + k * 5 + s * 50)) {
          p.set(...l.p); n.set(...l.n).normalize(); o.position.copy(p); if (wild && l.rand > 0.72) o.position.addScaledVector(n, wild * 0.12);
          o.up.set(0, 1, 0); o.lookAt(p.clone().add(n)); if (art !== 'pine') o.rotateZ(l.rand * TAU); else o.rotateX(-0.55);
          o.scale.setScalar(leaf * (0.75 + 0.5 * ((l.rand * 13.7) % 1)) * (wild && l.rand > 0.72 ? 1 + wild * 0.9 : 1)); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); ra.array[i] = l.rand; i++;
        }
      });
      mesh.instanceMatrix.needsUpdate = ra.needsUpdate = true;
    });
  }
  const tone = new THREE.Color(), sick = new THREE.Color('#a08a4c'), dead = new THREE.Color('#6d5334');
  const mixTo = (c, list) => list.forEach(([hex, k]) => c.lerp(tone.set(hex), k));
  /* signs from calendar.mjs; health 0 to 1. */
  function season({ blossom, leaf: out, turn }, health = 1, alive = true) {
    sets.forEach(({ art, u }) => {
      const a = u.uTone.value, b = u.uTone2.value;
      if (art === 'pine') { a.set('#3f6d3a'); b.set('#5c8a45'); u.uOut.value = 1; }
      if (art === 'maple') { a.set('#6ea23c'); b.set('#94b84c'); mixTo(a, [['#b3261a', turn]]); mixTo(b, [['#e0632a', turn]]); u.uOut.value = out; }
      if (art === 'leaf') { a.set('#5d9140'); b.set('#86ad52'); mixTo(a, [['#b5502c', turn]]); mixTo(b, [['#d99a3c', turn]]); u.uOut.value = out * (1 - blossom * 0.8); }
      if (art === 'blossom') { a.set('#f6c3d0'); b.set('#ffe9ee'); u.uOut.value = blossom; }
      const ill = Math.min(1, Math.max(0, (0.6 - health) / 0.5)); a.lerp(sick, ill * 0.85); b.lerp(sick, ill * 0.75);
      if (!alive) { a.copy(dead); b.copy(dead); u.uOut.value = Math.min(u.uOut.value, 0.3); } else u.uOut.value *= 1 - 0.55 * Math.min(1, Math.max(0, (0.35 - health) / 0.35));
    });
  }
  shape({});
  return { root, shape, dress, season, pads, get body() { return body; }, get trunk() { return trunk; }, dispose() { root.removeFromParent(); trunk.geometry.dispose(); wood.dispose(); sets.forEach(({ mesh }) => { mesh.geometry.dispose(); mesh.material.dispose(); mesh.customDepthMaterial.dispose(); mesh.dispose(); }); } };
}
