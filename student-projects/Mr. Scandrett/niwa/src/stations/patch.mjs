/* stations/patch.mjs: the tiny fruit garden. Sow, clamp a mold on while the fruit is small, and pick a square watermelon. The rules are in fruit.mjs and estate.mjs. */
import { THREE } from '../../../../../assets/vendor/three-bundle.min.js';
import { CROPS, MOST_FRUIT, SETS, SHAPES, TOO_BIG, canClamp, filled, fruitName, fruitPrice, growth, ring, skin } from '../fruit.mjs';
import { PATCH, PATCH_BEDS } from '../level.mjs';
import { rng } from '../materials.mjs';
import { createCards } from '../tree-view.mjs';
import { button, el, meter } from '../ui.mjs';

const NS = 'http://www.w3.org/2000/svg', clear = new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.26, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), rim = new THREE.MeshStandardMaterial({ color: '#8fa0b2', roughness: 0.35, metalness: 0.5 });
const C = (s) => new THREE.Color(s), DARK = C('#1d4a24'), PALE = C('#7fae52'), NET = C('#e4e6c4'), SKIN = C('#9fb56c'), CUKE = C('#3c7a34'), CUKE2 = C('#6aa34f');
/* The color at a place on the round fruit, measured from the middle, so the stripes stay straight when it fills a mold. */
function tint(crop, [x, y, z], out) {
  const round = Math.atan2(z, x), up = Math.atan2(y, Math.hypot(x, z)); if (crop === 'suika') return out.copy(Math.sin(round * 9 + 0.55 * Math.sin(up * 9 + round * 2)) > 0.12 ? DARK : PALE); if (crop === 'kyuri') return out.copy(CUKE).lerp(CUKE2, 0.5 + 0.5 * Math.sin(Math.atan2(y, x) * 9));
  const net = Math.min(Math.abs(Math.sin(round * 9 + 2 * Math.sin(up * 7))), Math.abs(Math.sin(up * 11 + 1.6 * Math.sin(round * 6)))); return out.copy(net < 0.17 ? NET : SKIN);
}
function body(crop, shape, t) {
  const U = 112, V = 72, pos = [], col = [], index = [], c = new THREE.Color(); for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const a = i / U * Math.PI * 2, p = j / V * Math.PI; pos.push(...skin(crop, shape, t, a, p)); tint(crop, skin(crop, shape, t, a, p), c).toArray(col, col.length); if (j < V && i < U) { const q = j * (U + 1) + i; index.push(q, q + U + 1, q + 1, q + 1, q + U + 1, q + U + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/* A clear tube with a metal band at each end. */
function casing(crop, shape) {
  const g = new THREE.Group(), deep = CROPS[crop].long * (CROPS[crop].long > 1 ? 0.96 : 0.92), line = ring(shape, 96, 1.03), wall = new THREE.ExtrudeGeometry(Object.assign(new THREE.Shape(line.map((p) => new THREE.Vector2(...p)))), { depth: deep * 2, bevelEnabled: false }).translate(0, 0, -deep), m = new THREE.Mesh(wall, clear); m.renderOrder = 3; g.add(m);
  const path = new THREE.CatmullRomCurve3(line.map(([x, y]) => new THREE.Vector3(x, y, 0)), true); for (const z of [-deep, 0, deep]) { const band = new THREE.Mesh(new THREE.TubeGeometry(path, 140, 0.035, 7, true), rim); band.position.z = z; band.castShadow = true; g.add(band); } for (const s of [-1, 1]) for (const z of [-0.55, 0.55]) { const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.13), rim); bolt.position.set(s * 1.1, shape === 'square' ? 0 : 0.34, z * deep); g.add(bolt); } return g;
}
/* One slice, for the list. */
function slice({ crop, shape }) {
  const s = document.createElementNS(NS, 'svg'), add = (d, fill, line) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', fill); if (line) { p.setAttribute('stroke', line); p.setAttribute('stroke-width', 2.4); } s.append(p); }, path = (r) => `M${ring(shape, 80, r).map(([x, y]) => `${(20 + x).toFixed(1)} ${(20 - y).toFixed(1)}`).join('L')}Z`, k = shape === 'square' ? 0.84 : 1; s.setAttribute('viewBox', '0 0 40 40'); s.setAttribute('class', 'slice'); s.setAttribute('aria-hidden', 'true'); add(path(17 * k), CROPS[crop].flesh, CROPS[crop].rind);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4; add(`M${20 + Math.cos(a) * 7} ${20 - Math.sin(a) * 7}m-1.1 0a1.1 1.5 0 1 0 2.2 0a1.1 1.5 0 1 0 -2.2 0`, crop === 'suika' ? '#1b1a1a' : '#fff6cf'); } return s;
}
export function createPatch(app) {
  const beds = PATCH_BEDS.map(([x, z], i) => { const g = new THREE.Group(), vine = new THREE.Group(), fruit = new THREE.Group(); g.position.set(x, PATCH.top, z); const r = rng(i + 3), leaves = Array.from({ length: 46 }, () => { const a = r() * 6.283, d = 0.16 + r() * 0.36; return { p: [Math.cos(a) * d * 1.05, 0.05 + r() * 0.13, 0.12 + Math.sin(a) * d * 1.1], n: [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4], size: 0.15 + r() * 0.1, rand: r() }; }); vine.add(createCards('leaf', leaves, ['#4f8a3c', '#79b054'])); g.add(vine, fruit); app.scene.add(g); return { g, vine, fruit, key: '' }; });
  let ui = null, glance = 0; const day = () => app.state.tree.day, e = app.state.estate, pick = { crop: 'suika' };
  function show(i) {
    const bed = e.beds[i], v = beds[i], grown = bed ? growth(bed, day()) : 0; v.vine.visible = !!bed; v.vine.scale.setScalar(0.25 + 0.75 * Math.min(1, grown / 0.45)); const key = bed ? `${bed.crop}${bed.mold}${Math.round(grown * 40)}` : ''; if (key === v.key) return; v.key = key;
    v.fruit.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.own) o.material.dispose(); } }); v.fruit.clear(); if (!bed || grown < SETS) return; const c = CROPS[bed.crop], full = c.size, size = full * (0.24 + 0.76 * Math.min(1, (grown - SETS) / (1 - SETS))), m = new THREE.Mesh(body(bed.crop, bed.mold, filled(bed, day())), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: bed.crop === 'meron' ? 0.8 : 0.42 })); m.userData.own = true; m.castShadow = m.receiveShadow = true; m.scale.setScalar(size); const hold = new THREE.Group(); hold.add(m); if (bed.mold) { const box = casing(bed.crop, bed.mold); box.scale.setScalar(full); hold.add(box); } hold.position.set(0, full * (bed.mold ? 1.02 : Math.max(0.4, size / full)), -0.14); if (c.long > 1) hold.rotation.y = 0.5; v.fruit.add(hold);
  }
  const sync = () => { beds.forEach((_, i) => show(i)); ui?.(); };
  const act = (...what) => { if (!app.trade(...what)) return false; sync(); return true; };
  const left = (bed, to) => Math.max(0, (to - growth(bed, day())) * CROPS[bed.crop].days), days = (n) => (n < 0.95 ? `${Math.max(1, Math.round(n * 24))} hours` : `${Math.round(n * 10) / 10} days`);
  return {
    id: 'patch', title: 'Fruit garden', jp: '果物', sync,
    view: (free) => ({ eye: [PATCH.x, free.h > free.w ? 3 : 2.1, PATCH.z - 2.6], look: [PATCH.x, PATCH.top + 0.14, PATCH.z - 0.1], fit: [3.9, 1.5] }),
    open(panel) {
      ui = () => {
        if (!panel.isConnected) return; const focused = panel.contains(document.activeElement) ? document.activeElement.dataset.key : null, out = [el('p', '', 'Katawaku saibai: put a mold on a young fruit, and it grows to fill it.')], key = (b, k) => { b.dataset.key = k; return b; };
        e.beds.forEach((bed, i) => {
          const card = el('section', 'bed'), row = el('div', 'estate-actions'); if (!bed) { card.append(el('h3', '', `Bed ${i + 1}: empty`)); const have = Object.keys(CROPS).filter((k) => e.fruitSeeds[k]); for (const k of have) row.append(key(button(`Sow ${CROPS[k].name.toLowerCase()} · ${e.fruitSeeds[k]}`, () => act('sow', i, k)), `sow${i}${k}`)); if (!have.length) row.append(key(button('Order seeds', () => app.go('computer', 'Fruit lab')), `seed${i}`)); card.append(row); out.push(card); return; }
          const c = CROPS[bed.crop], g = growth(bed, day()), ripe = g >= 1; card.append(el('h3', '', `Bed ${i + 1}: ${fruitName({ crop: bed.crop, shape: bed.mold }).toLowerCase()}`), meter('Grown', g, `${Math.floor(g * 100)}%`));
          if (ripe) row.append(key(button(`Pick it`, () => { const shape = bed.mold, crop = bed.crop; if (!act('harvest', i)) return; app.audio.snip(); if (shape) app.learn('katawaku'); app.say(crop === 'suika' && shape === 'square' ? 'A shikaku suika. It stacks! Nobody may eat it.' : shape ? `One ${fruitName({ crop, shape }).toLowerCase()}. The mold is ready to use again.` : `One ${c.name.toLowerCase()}, the usual shape.`); }, { main: true, disabled: e.fruits.length >= MOST_FRUIT }), `pick${i}`));
          else if (canClamp(bed, day())) { const have = Object.keys(SHAPES).filter((k) => e.molds[k]); card.append(el('p', '', `The fruit is small enough for a mold for another ${days(left(bed, TOO_BIG))}.`)); for (const k of have) row.append(key(button(`${SHAPES[k].name} mold`, () => { if (act('clamp', i, k)) { app.audio.clink(); app.say(`The ${SHAPES[k].name.toLowerCase()} mold is on. Now wait.`); } }, { jp: SHAPES[k].jp, main: true }), `clamp${i}${k}`)); if (!have.length) row.append(key(button('Print a mold', () => app.go('print', 'moldSquare'), { main: true }), `mold${i}`)); }
          else card.append(el('p', 'fine', bed.mold ? `Filling its mold. Ready in ${days(left(bed, 1))}.` : g < SETS ? `No fruit yet. You can put a mold on in ${days(left(bed, SETS))}.` : `Too big for a mold now. Ready in ${days(left(bed, 1))}.`)); card.append(row); out.push(card);
        });
        const shelf = el('section', 'bed'), owned = Object.entries(SHAPES).map(([k, s]) => `${s.name.toLowerCase()} ${e.molds[k]}`).join(', '), tools = el('div', 'estate-actions'); tools.append(key(button('Print molds', () => app.go('print', 'moldSquare')), 'molds'), key(button('Order seeds', () => app.go('computer', 'Fruit lab')), 'seeds')); shelf.append(el('h3', '', 'Your shelf'), el('p', 'fine', `Molds: ${owned}. You can also print them for real.`), tools); out.push(shelf);
        const piles = new Map(); e.fruits.forEach((f, i) => { const k = `${f.crop}${f.shape}`; if (!piles.has(k)) piles.set(k, { f, at: [] }); piles.get(k).at.push(i); }); for (const [k, { f, at }] of piles) { const row = el('div', 'estate-actions stock'); row.append(slice(f), el('span', '', `${fruitName(f)}${at.length > 1 ? ` × ${at.length}` : ''}`), key(button(`Sell · ${fruitPrice(f)}`, () => { if (act('sellfruit', at.at(-1))) app.say(f.shape ? 'The fruit parlor put it on a velvet cushion and bowed to it.' : 'Sold at the market. They asked if you had any square ones.'); }), `sell${k}`)); out.push(row); }
        panel.replaceChildren(...out); if (focused) panel.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
      }; sync();
    },
    close() { ui = null; },
    step(dt, active) { glance -= dt; if (glance > 0) return; glance = active ? 0.5 : 2; beds.forEach((_, i) => show(i)); if (active && !panelBusy()) ui?.(); },
  };
  /* Do not redraw a button out from under a finger. */
  function panelBusy() { return !!document.querySelector('#panel-body button:active'); }
}
