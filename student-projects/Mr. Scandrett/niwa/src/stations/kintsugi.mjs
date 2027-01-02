/* stations/kintsugi.mjs: break a tea bowl, fit it together, paint the joins with lacquer and dust them with gold.
 * Every shard is the whole bowl drawn with the other pieces left out, so neighbours match along the break exactly. */
import { THREE } from '../../../../../assets/vendor/three-bundle.min.js';
import { BOWL_PRICE, MOST_BOWLS } from '../estate.mjs';
import { TABLES } from '../level.mjs';
import { PIECES, SEAM, onBowl, pieceAt, profile, seams, shatter } from '../pottery.mjs';
import { bumps } from '../materials.mjs';
import { button, el, slider } from '../ui.mjs';

const WIDE = 0.56, LAYERS = 7, U = 120, V = 44, clampV = (v) => Math.min(1, Math.max(0, v));
/* Seven nested shells from the outside to the inside, plus the rim. `aOn` is the same place on every shell, so the cracks go straight through. */
function bowlShape() {
  const pos = [], on = [], uv = [], lay = [], index = [], n = new THREE.Vector2();
  for (let s = 0; s < LAYERS; s++) { const deep = s / (LAYERS - 1) * 0.034, start = pos.length / 3; for (let j = 0; j <= V; j++) { const v = j / V, [r, y] = profile(v), [r0, y0] = profile(clampV(v - 0.01)), [r1, y1] = profile(clampV(v + 0.01)); n.set(y1 - y0, -(r1 - r0)).normalize(); const rr = Math.max(0, r - n.x * deep), yy = y - n.y * deep * (v > 0.93 ? 1 - (v - 0.93) / 0.07 * 0.6 : 1); for (let i = 0; i <= U; i++) { const a = i / U * Math.PI * 2, p = onBowl(i / U, v); pos.push(Math.cos(a) * rr, yy, Math.sin(a) * rr); on.push(...p); uv.push(i / U, v); lay.push(s / (LAYERS - 1)); } }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = start + j * (U + 1) + i, b = a + U + 1; index.push(a, b, a + 1, a + 1, b, b + 1); } if (s) { const q = start + V * (U + 1); for (let i = 0; i < U; i++) index.push(q - (V + 1) * (U + 1) + i, q + i, q - (V + 1) * (U + 1) + i + 1, q - (V + 1) * (U + 1) + i + 1, q + i, q + i + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aOn', new THREE.Float32BufferAttribute(on, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aLayer', new THREE.Float32BufferAttribute(lay, 1)); g.setIndex(index); g.computeVertexNormals(); return g;
}
export function createKintsugi(app) {
  const [tx, ty, tz] = TABLES.kintsugi, shape = bowlShape(), group = new THREE.Group(), table = new THREE.Vector3(tx, ty + 0.002, tz); app.scene.add(group); group.position.copy(table); group.scale.setScalar(WIDE);
  const mask = document.createElement('canvas'); mask.width = 1024; mask.height = 512; const ink = mask.getContext('2d', { willReadFrequently: true }), tex = new THREE.CanvasTexture(mask); tex.flipY = false; tex.wrapS = THREE.RepeatWrapping;
  const u = { uStarts: { value: Array.from({ length: PIECES }, () => new THREE.Vector3()) }, uMask: { value: tex }, uGrain: { value: bumps }, uWhole: { value: 0 }, uShow: { value: 0 } };
  const glaze = (piece) => { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uPiece: { value: piece } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aOn; attribute float aLayer; varying vec3 vOn; varying float vLayer; varying vec2 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vOn = aOn; vLayer = aLayer; vAt = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vOn; varying float vLayer; varying vec2 vAt; uniform vec3 uStarts[ ${PIECES} ]; uniform float uPiece, uWhole, uShow; uniform sampler2D uMask, uGrain; float gilt = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 p = vOn, w = vec3( p.x + 0.022 * sin( p.y * 17.0 + p.z * 9.0 ) + 0.01 * sin( p.y * 41.0 + 2.0 ), p.y + 0.022 * sin( p.z * 15.0 + p.x * 11.0 ) + 0.01 * sin( p.x * 37.0 + 1.0 ), p.z + 0.022 * sin( p.x * 16.0 + p.y * 8.0 ) + 0.01 * sin( p.y * 43.0 + 4.0 ) );
        float d1 = 9.0, d2 = 9.0, which = 0.0; for ( int i = 0; i < ${PIECES}; i++ ) { float d = distance( w, uStarts[ i ] ); if ( d < d1 ) { d2 = d1; d1 = d; which = float( i ); } else if ( d < d2 ) d2 = d; }
        float crack = d2 - d1; if ( uWhole < 0.5 && abs( which - uPiece ) > 0.5 ) discard; if ( uWhole > 0.5 && uPiece > 0.5 ) discard;
        float skin = step( vLayer, 0.01 ) + step( 0.99, vLayer ), n1 = texture2D( uGrain, vAt * vec2( 5.0, 2.0 ) ).r, n2 = texture2D( uGrain, vAt * vec2( 1.0, 0.4 ) + 0.3 ).r;
        vec3 pot = mix( vec3( 0.022, 0.032, 0.036 ), vec3( 0.075, 0.105, 0.1 ), smoothstep( 0.35, 0.75, n2 + 0.25 * n1 ) ); pot = mix( pot, vec3( 0.2, 0.13, 0.075 ), smoothstep( 0.9, 1.0, vAt.y + 0.05 * n1 ) * 0.7 ); pot = mix( pot, vec3( 0.16, 0.1, 0.06 ), smoothstep( 0.2, 0.12, vAt.y ) * ( 1.0 - step( 0.99, vLayer ) ) );
        diffuseColor.rgb = mix( vec3( 0.36, 0.25, 0.16 ), pot, skin );
        if ( uWhole < 0.5 ) { vec4 m = texture2D( uMask, vAt ); float band = smoothstep( ${(SEAM + 0.004).toFixed(3)}, ${(SEAM - 0.003).toFixed(3)}, crack + 0.006 * ( n1 - 0.5 ) ); gilt = band * m.g; float lac = band * m.r;
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.0 ), smoothstep( 0.004, 0.001, crack ) * 0.85 * skin ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.025, 0.015 ), lac ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.95, 0.6, 0.16 ) * ( 0.8 + 0.4 * n1 ), gilt ); diffuseColor.rgb += vec3( 0.5, 0.2, 0.08 ) * uShow * smoothstep( ${SEAM.toFixed(3)}, 0.0, crack ) * ( 1.0 - max( lac * ( 2.0 - uShow ), gilt ) ) * 0.35 * skin; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( mix( 0.9, 0.28, step( vLayer, 0.01 ) + step( 0.99, vLayer ) ), 0.3, gilt );').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = 0.35 * gilt;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3( 0.3, 0.16, 0.02 ) * gilt;'); }; return m; };
  const parts = Array.from({ length: PIECES }, (_, i) => { const hold = new THREE.Group(), mesh = new THREE.Mesh(shape, glaze(i)); mesh.castShadow = mesh.receiveShadow = true; hold.add(mesh); group.add(hold); return { hold, mesh, home: true, from: null, to: null, k: 1, spots: [] }; });
  const solid = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide })); { const g = shape.clone(), per = V * U * 6; g.setIndex(Array.from(shape.index.array.slice(0, per))); solid.geometry = g; group.add(solid); }
  let stage = 'whole', starts = [], dots = [], got = null, ui = {}, turning = 0.4, brush = null, tally = 0, seedNow = 0.5;
  const tint = { lacquer: 'r', gold: 'g' }, still = new THREE.Vector3(), q0 = new THREE.Quaternion();
  function setup(seed) {
    seedNow = seed; starts = shatter(seed); starts.forEach((s, i) => u.uStarts.value[i].set(...s)); dots = seams(starts); ink.globalCompositeOperation = 'source-over'; ink.fillStyle = '#000'; ink.fillRect(0, 0, 1024, 512); tex.needsUpdate = true; got = new Uint8Array(dots.length); tally = 0;
    for (const p of parts) p.spots = []; for (let j = 0; j <= 16; j++) for (let i = 0; i < 40; i++) { const at = onBowl(i / 40, j / 16); parts[pieceAt(at, starts).piece].spots.push(new THREE.Vector3(...at)); }
  }
  /* Where each shard comes to rest: spread in a ring, tipped, its lowest point on the table. */
  function scatter() { parts.forEach((p, i) => { const mid = p.spots.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, p.spots.length)), a = i === 0 ? 1.57 : Math.atan2(mid.z, mid.x), far = i === 0 ? 0.12 : 0.62, q = new THREE.Quaternion().setFromEuler(new THREE.Euler((i % 2 ? 0.5 : -0.3) * Math.sin(a), 0.5 - i * 0.37, (i % 2 ? -0.45 : 0.55) * Math.cos(a))), to = new THREE.Vector3(Math.cos(a) * far * 1.5, 0, Math.sin(a) * far * 0.85); let low = 9; for (const s of p.spots) low = Math.min(low, s.clone().sub(mid).applyQuaternion(q).y); to.y = -low + 0.012; p.mid = mid; p.rest = { q, at: to.sub(mid.clone().applyQuaternion(q)) }; p.home = false; }); }
  const travel = (p, rest) => { p.from = { q: p.hold.quaternion.clone(), at: p.hold.position.clone() }; p.to = rest; p.k = 0; };
  function smash() { if (!app.state.estate.kits || app.state.estate.bowls.length >= MOST_BOWLS) return; setup(Math.random()); scatter(); u.uWhole.value = 0; stage = 'pieces'; group.rotation.y = 0; app.alcove.take('bowl'); app.audio.shatter(); parts.forEach((p) => travel(p, p.rest)); app.say('Oh. Well, now it can become something else.'); ui.draw(); }
  function fit(i) { const p = parts[i]; if (!p || p.home || stage !== 'pieces') return; p.home = true; travel(p, { q: q0, at: still.set(0, 0, 0).clone() }); setTimeout(() => app.audio.clink(), 420); if (parts.every((o) => o.home)) { stage = 'lacquer'; app.say('All seven pieces. Paint lacquer along every crack.'); } ui.draw(); }
  function dab(at, wide = 26) { const c = tint[stage]; if (!c) return; const [x, y] = [at.x * 1024, at.y * 512]; ink.globalCompositeOperation = 'lighter'; ink.strokeStyle = ink.fillStyle = c === 'r' ? '#f00' : '#0f0'; ink.lineWidth = wide * 2; ink.lineCap = 'round'; const last = brush && Math.abs(brush.x - x) < 400 ? brush : { x, y }; for (const o of [-1024, 0, 1024]) { ink.beginPath(); ink.moveTo(last.x + o, last.y); ink.lineTo(x + o + 0.01, y); ink.stroke(); } tex.needsUpdate = true;
    const dx = x - last.x, dy = y - last.y, l2 = dx * dx + dy * dy; dots.forEach(([du, dv], i) => { if (got[i]) return; for (const o of [-1024, 0, 1024]) { const px = du * 1024 + o - last.x, py = dv * 512 - last.y, t = l2 ? clampV((px * dx + py * dy) / l2) : 0; if (Math.hypot(px - dx * t, py - dy * t) < wide) { got[i] = 1; tally++; break; } } }); brush = { x, y }; ui.bar?.(); if (tally / dots.length > 0.93) finish(); }
  function finish() { const c = tint[stage]; if (!c) return; ink.globalCompositeOperation = 'lighter'; ink.fillStyle = c === 'r' ? '#f00' : '#0f0'; ink.fillRect(0, 0, 1024, 512); tex.needsUpdate = true; got.fill(0); tally = 0; brush = null; if (stage === 'lacquer') { stage = 'gold'; app.say('The lacquer is tacky. Real urushi needs days in a damp box. Now dust on the gold.'); app.audio.chime([3, 5]); } else done(); ui.draw?.(); }
  function done() { stage = 'mended'; app.state.mended++; app.trade('mend', seedNow); app.changed(); app.learn('kintsugi'); setTimeout(() => app.learn('wabisabi'), 7200); app.audio.chime([5, 7, 8, 10]); app.say('Mended. The breaks are the best part of it now.'); exhibit(); }
  function exhibit() { const g = new THREE.Group(); parts.forEach((p) => { const m = new THREE.Mesh(shape, p.mesh.material); m.castShadow = true; g.add(m); }); g.scale.setScalar(0.34); app.alcove.put('bowl', g, { turn: 0.5 }); }
  const fresh = () => { stage = 'whole'; u.uWhole.value = 1; parts.forEach((p) => { p.k = 1; p.home = true; p.hold.position.set(0, 0, 0); p.hold.quaternion.identity(); }); };
  const mended = (seed) => { setup(seed); ink.fillStyle = '#ff0'; ink.fillRect(0, 0, 1024, 512); tex.needsUpdate = true; u.uWhole.value = 0; stage = 'mended'; exhibit(); };
  /* The bowl on show was sold or has a tree in it now: show the next one on the shelf, or an unbroken one. */
  function sync() { const { bowls } = app.state.estate; if (stage === 'mended' && !bowls.includes(seedNow)) { if (bowls.length) mended(bowls.at(-1)); else { app.alcove.take('bowl'); fresh(); } } ui.draw?.(); }
  if (app.state.estate.bowls.length) mended(app.state.estate.bowls.at(-1)); else { setup(0.37); u.uWhole.value = 1; }
  const steps = [['whole', 'A tea bowl', 'This bowl has been used for a hundred years. Someone will knock it off the shelf sooner or later.'], ['pieces', 'Fit the pieces', 'Tap a piece to put it back.'], ['lacquer', 'Paint the lacquer', 'Drag the brush along the cracks. Urushi is tree sap: it glues the pieces and hardens like stone.'], ['gold', 'Dust the gold', 'Go over the cracks again. Gold powder sticks where the lacquer is wet.'], ['mended', 'Mended', 'It is in the alcove behind you, in the best place in the house. Sell it as it is, or plant a bonsai in it: a tree in a gold-mended bowl sells for much more.']];
  return {
    id: 'kintsugi', title: 'Kintsugi', jp: '金継ぎ', get stage() { return stage; }, sync, smash, fit, finish,
    view: () => ({ eye: [tx, ty + 0.98, tz + 1.02], look: [tx, ty + (stage === 'pieces' ? 0.05 : 0.14), tz], fit: stage === 'pieces' ? [1.35, 0.9] : [0.86, 0.74] }),
    open(body) {
      ui.draw = () => {
        if (!body.isConnected) return; const at = steps.findIndex(([s]) => s === stage), [, title, text] = steps[at]; body.replaceChildren(el('p', 'lede', `${at + 1} of 5. ${title}`), el('p', '', text)); const row = el('div', 'stack'); body.append(row); ui.bar = null;
        const e = app.state.estate, supplies = () => { row.append(el('p', 'fine', `Mending kits: ${e.kits}. A kit is an old bowl, lacquer and gold powder, enough for one.`)); if (!e.kits) row.append(button('Order a mending kit', () => app.go('computer', 'Crafts'), { main: stage === 'whole' })); };
        if (stage === 'whole') { if (e.kits) row.append(button('Let it fall', smash, { main: true })); supplies(); } if (stage === 'pieces') { const left = parts.filter((p) => !p.home).length; row.append(el('p', 'fine', `${left} piece${left === 1 ? '' : 's'} to go.`), button('Fit the next piece', () => fit(parts.findIndex((p) => !p.home)), { main: true })); }
        if (tint[stage]) { const m = el('div', 'meter'), t = el('span', 'track'), i = el('i'), b = el('b'); t.append(i); m.append(el('span', '', stage === 'gold' ? 'Gold' : 'Lacquer'), t, b); ui.bar = () => { const v = tally / dots.length; i.style.setProperty('--v', v); b.textContent = `${Math.round(v * 100)}%`; }; ui.bar(); row.append(m, slider('Turn the bowl', { min: -180, max: 180, value: Math.round(turning * 57.3) % 180, unit: '°' }, (v) => { turning = v / 57.3; }), button('Finish the rest for me', finish)); }
        if (stage === 'mended') row.append(el('p', '', 'Kintsugi began in the 1400s. One story says a shogun sent a broken bowl to China and it came back held with ugly metal staples, so Japanese craftsmen looked for something better.'), button('Plant a bonsai in it', () => app.openShop('Crafts'), { main: true }), button(`Sell it as it is · ${BOWL_PRICE}`, () => { if (app.trade('sellbowl', seedNow)) app.say(`Sold for ${BOWL_PRICE} coins. The buyer asked you not to fix anything else about it.`); }), ...(e.kits ? [button('Mend another bowl', () => { fresh(); app.say(''); ui.draw(); }, { disabled: e.bowls.length >= MOST_BOWLS })] : [])), stage === 'mended' && supplies(); app.look();
      }; ui.draw();
    },
    close() { ui = {}; brush = null; },
    hover(ray, caster) { if (stage === 'pieces') return this.pick(caster) >= 0; return !!tint[stage] && caster.intersectObject(solid).length > 0; },
    pick(caster) { let best = -1, near = 9; for (const [i, p] of parts.entries()) { if (p.home) continue; for (const s of p.spots) { const w = p.hold.localToWorld(s.clone()), d = caster.ray.distanceToPoint(w); if (d < 0.045 && d < near) { near = d; best = i; } } } return best; },
    down(ray, caster) { if (stage === 'pieces') { const i = this.pick(caster); if (i >= 0) fit(i); return i >= 0; } if (!tint[stage]) return false; const h = caster.intersectObject(solid)[0]; if (!h) return false; brush = null; dab(h.uv); return true; },
    move(ray, caster) { if (!tint[stage]) return; const h = caster.intersectObject(solid)[0]; if (h) dab(h.uv); else brush = null; }, up() { brush = null; }, drag(dx) { if (stage !== 'pieces') turning += dx * 0.01; },
    step(dt, active, time) {
      const want = stage === 'pieces' ? 0 : turning; group.rotation.y += Math.atan2(Math.sin(want - group.rotation.y), Math.cos(want - group.rotation.y)) * (1 - Math.exp(-7 * dt)); u.uShow.value = active && tint[stage] ? (0.7 + 0.3 * Math.sin(time * 2.4)) : 0;
      for (const p of parts) if (p.k < 1) { p.k = Math.min(1, p.k + dt / (app.calm.matches ? 0.01 : 0.55)); const e = 1 - (1 - p.k) ** 3; p.hold.position.lerpVectors(p.from.at, p.to.at, e); p.hold.position.y += Math.sin(p.k * Math.PI) * 0.22; p.hold.quaternion.slerpQuaternions(p.from.q, p.to.q, e); }
    },
  };
}
