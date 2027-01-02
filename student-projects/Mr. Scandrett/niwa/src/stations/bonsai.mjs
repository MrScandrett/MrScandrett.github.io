/* stations/bonsai.mjs: the tree in your care. The pot can stand in the sun, under the eaves, or out on the raked sand. */
import { THREE } from '../../../../../assets/vendor/three-bundle.min.js';
import { SPECIES, STYLES, WIRE_BITES, WIRE_SETS, actions, ageOf, girth, needs, newTree, shape } from '../bonsai.mjs';
import { ageWords, rains, seasonOf, signs } from '../calendar.mjs';
import { clearBench, pots } from '../estate.mjs';
import { goldBowl } from '../gold-bowl.mjs';
import { COURT, STAND } from '../level.mjs';
import { M, outdoor, rng } from '../materials.mjs';
import { createTree } from '../tree-view.mjs';
import { button, el, meter } from '../ui.mjs';

const TALL = 0.72;
/* A rounded rectangular pot from a list of [half-width, half-depth, height]. */
function potShape(rings, n = 4.5) {
  const pos = [], index = [], S = 48; rings.forEach(([w, d, y], j) => { for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n); pos.push(c * k * w, y, s * k * d); if (j && i < S) { const p = (j - 1) * (S + 1) + i, q = p + S + 1; index.push(p, q, p + 1, p + 1, q, q + 1); } } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
const glaze = { pine: '#6b4534', maple: '#3f5c72', cherry: '#8a9a86' };

export function createBonsai(app) {
  const root = new THREE.Group(), turn = new THREE.Group(); root.add(turn); app.scene.add(root);
  let view = null, pot = null, soil = null, wire = null, drawn = {}, tool = null, since = 9, spin = 0, parts = {}, hover = 0;
  const t = () => app.state.tree, soilM = outdoor({ color: '#4a3a2a', roughness: 1, bumpMap: M.stone.bumpMap, bumpScale: 4 }, { snow: 0.7 }), copper = new THREE.MeshStandardMaterial({ color: '#b87445', roughness: 0.4, metalness: 0.6 }), r = rng(5);
  const bits = Array.from({ length: 60 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.02), new THREE.MeshBasicMaterial({ color: '#7f9a4c', side: THREE.DoubleSide })); m.visible = false; app.scene.add(m); return { m, v: new THREE.Vector3(), life: 0, heavy: 1 }; });
  const burst = (at, count, color, { up = 0.5, wide = 0.5, heavy = 1, size = 1 } = {}) => { let n = 0; for (const b of bits) { if (b.life > 0 || n >= count) continue; n++; b.life = 1.4; b.heavy = heavy; b.m.visible = true; b.m.material.color.set(color); b.m.scale.setScalar(size); b.m.position.copy(at).add(new THREE.Vector3((r() - 0.5) * 0.14, (r() - 0.5) * 0.05, (r() - 0.5) * 0.14)); b.v.set((r() - 0.5) * wide, r() * up, (r() - 0.5) * wide); } };
  const place = () => { const d = app.state.display; return d ? [COURT.x + d[0], 0.02, COURT.z + d[1]] : STAND[t().place === 'eaves' ? 'eaves' : 'sun']; };

  function build() {
    const k = t(); view?.dispose(); pot?.removeFromParent(); if (pot && !pot.userData.shared) { pot.geometry.dispose(); pot.material.dispose(); } soil?.removeFromParent(); soil?.geometry.dispose();
    view = createTree({ kind: k.species, style: k.style, from: k.from, bend: k.bend, girth: girth(k), seed: k.generation * 3 + k.species.length, perPad: app.constrained ? 130 : 230, leaf: k.species === 'pine' ? 0.1 : 0.075, flat: k.species === 'pine' ? 0.36 : 0.5, shoots: k.shoots, sides: 14 });
    const deep = k.style === 'kengai' || (k.from === 'kengai' && k.bend < 0.5), own = app.state.estate.bench, gold = own.pot === 'gold' ? goldBowl(own.bowl, 0.5) : null, rim = gold ? gold.rim : deep ? 0.36 : 0.11;
    pot = gold ? gold.mesh : new THREE.Mesh(potShape(deep ? [[0.1, 0.1, 0], [0.11, 0.11, 0.02], [0.15, 0.15, 0.33], [0.165, 0.165, 0.34], [0.165, 0.165, rim], [0.145, 0.145, rim], [0.14, 0.14, 0.32]] : [[0.19, 0.12, 0], [0.2, 0.13, 0.012], [0.235, 0.16, 0.085], [0.255, 0.18, 0.09], [0.255, 0.18, rim], [0.232, 0.157, rim], [0.228, 0.153, 0.08]], deep ? 3 : 5), new THREE.MeshStandardMaterial({ color: pots[own.pot]?.[1] || glaze[k.species], roughness: k.species === 'pine' ? 0.75 : 0.32, side: THREE.DoubleSide }));
    pot.castShadow = pot.receiveShadow = true; soil = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), soilM); soil.scale.set(gold ? 0.232 : deep ? 0.15 : 0.228, 0.022, gold ? 0.232 : deep ? 0.15 : 0.152); soil.position.y = rim - 0.024; soil.receiveShadow = true;
    view.root.scale.setScalar(TALL); view.root.position.y = rim - 0.012; turn.add(pot, soil, view.root); drawn = { tree: k, pot: own.pot, bowl: own.bowl, species: k.species, generation: k.generation, deep, style: k.style, bend: k.bend, girth: girth(k), shoots: [...k.shoots], look: '', wired: !!k.wire }; wrap(); since = 9;
  }
  /* Copper wire, wound at the 45° that holds best. */
  function wrap() {
    wire?.geometry.dispose(); wire?.removeFromParent(); wire = null; if (!t().wire) return;
    const line = view.body.trunk, pts = [], up = new THREE.Vector3(0.31, 0.2, 0.93).normalize(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < 260; i++) { const x = i / 259 * (line.length - 2), k = Math.floor(x), f = x - k, p = line[k], q = line[k + 1], g = i * 0.27; d.set(...q.p).sub(new THREE.Vector3(...p.p)).normalize(); a.crossVectors(up, d).normalize(); b.crossVectors(d, a); const rad = (p.r + (q.r - p.r) * f) * (1.1 - 0.16 * Math.min(1, Math.max(0, (t().wire - WIRE_BITES) / 8))); pts.push(new THREE.Vector3(...p.p.map((v, j) => v + (q.p[j] - v) * f)).addScaledVector(a, Math.cos(g) * rad).addScaledVector(b, Math.sin(g) * rad)); }
    wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 420, 0.0065, 6), copper); wire.castShadow = true; view.root.add(wire);
  }
  /* Redraws only what changed, and not more than a few times a second while time rushes. */
  function refresh(dt) {
    const k = t(); since += dt; root.position.set(...place());
    const deep = k.style === 'kengai' || (k.from === 'kengai' && k.bend < 0.5);
    if (!view || drawn.tree !== k || drawn.species !== k.species || drawn.generation !== k.generation || drawn.deep !== deep || drawn.pot !== app.state.estate.bench.pot || drawn.bowl !== app.state.estate.bench.bowl) { build(); return; }
    if (since > 0.3 && (drawn.style !== k.style || Math.abs(drawn.bend - k.bend) > 0.006 || Math.abs(drawn.girth - girth(k)) > 0.02)) { view.shape({ style: k.style, from: k.from, bend: k.bend, girth: girth(k), shoots: k.shoots }); Object.assign(drawn, { style: k.style, bend: k.bend, girth: girth(k), shoots: [...k.shoots] }); wrap(); since = 0; }
    else if (since > 0.3 && k.shoots.some((s, i) => Math.abs(s - drawn.shoots[i]) > 0.05)) { view.dress(k.shoots); drawn.shoots = [...k.shoots]; since = 0; }
    if (!!k.wire !== drawn.wired) { drawn.wired = !!k.wire; wrap(); }
    view.season(signs(k.day), k.health, k.alive); soilM.color.set('#8a7355').lerp(new THREE.Color('#33271c'), Math.min(1, k.water * 1.15));
  }

  /* ── The panel ───────────────────────────────────────────────────── */
  const worth = (v, words) => words[Math.min(words.length - 1, Math.floor(v * words.length))];
  function act(text, sound) { app.say(text); sound?.(); show(); app.changed(); }
  const padAt = (i) => view.root.localToWorld(new THREE.Vector3(...view.pads[i].p));
  function trim(i) { const long = t().shoots[i] > 0.5; burst(padAt(i), long ? 16 : 6, { pine: '#5c8a45', maple: '#94b84c', cherry: '#86ad52' }[t().species], { wide: 0.5 }); act(actions.trim(t(), i), app.audio.snip); view.dress(t().shoots); drawn.shoots = [...t().shoots]; marks(); }
  function marks() {
    app.marks(tool !== 'trim' || !view ? [] : view.pads.map((_, i) => ({ at: () => padAt(i), text: '✂', hot: () => t().shoots[i] > 0.5, label: `Trim branch ${i + 1}: ${t().shoots[i] > 0.8 ? 'very long' : t().shoots[i] > 0.5 ? 'long' : 'tidy'}`, go: () => trim(i) })));
  }
  function open(body) {
    tool = null; hover = 0; if (app.state.display) app.say('The tree is out on the sand, in full sun.');
    parts = { head: el('p', 'lede'), needs: el('ul', 'needs'), meters: el('div', 'meters'), tools: el('div', 'grid'), more: el('div', 'stack') }; body.append(parts.head, parts.needs, parts.meters, parts.tools, parts.more); show();
  }
  const wired = (k) => `On for ${ageWords(k.wire)}. It sets at ${WIRE_SETS} and bites at ${WIRE_BITES}.`;
  function show() {
    if (!parts.head?.isConnected) return; const k = t(), kind = SPECIES[k.species]; if (!k.alive) { farewell(); return; }
    const key = `${k.alive}${k.place}${!!k.wire}${!!app.state.display}${tool}${k.style}`; parts.head.textContent = `${kind.name}, ${ageWords(k.day - k.born)} in your care${k.generation > 1 ? `. Tree number ${k.generation}` : ''}.`;
    const list = needs(k); parts.needs.replaceChildren(...(list.length ? list : [{ level: 0, text: rains(k.day) && k.place === 'sun' ? 'Content. It is raining today.' : 'Content. Nothing to do but look.' }]).map((n) => el('li', `n${n.level}`, n.text)));
    parts.meters.replaceChildren(meter('Water', k.water, worth(k.water, ['bone dry', 'drying', 'moist', 'moist', 'wet', 'soggy']), k.water < 0.15 || k.water > 0.92), meter('Food', Math.min(1, k.food), k.food > 1 ? 'too much' : worth(k.food, ['starving', 'hungry', 'fed', 'well fed']), k.food < 0.1 || k.food > 1), meter('Health', k.health, worth(k.health, ['dying', 'weak', 'poorly', 'fair', 'strong', 'thriving']), k.health < 0.35), meter('Shape', shape(k), worth(shape(k), ['lost', 'wild', 'untidy', 'fair', 'good', 'beautiful'])));
    if (parts.wire && k.wire) parts.wire.textContent = wired(k);
    if (parts.key === key) return; parts.key = key;
    const b = (text, go, more) => button(text, go, more);
    parts.tools.replaceChildren(
      b('Water', () => { burst(root.position.clone().add(new THREE.Vector3(0, 0.75, 0)), 40, '#a9cbe0', { up: 0.1, wide: 0.25, heavy: 2.2, size: 0.6 }); act(actions.water(k), app.audio.pour); }),
      b('Feed', () => act(actions.feed(k), app.audio.knock)),
      b('Trim', () => { tool = tool === 'trim' ? null : 'trim'; marks(); app.say(tool ? 'Tap the scissors on a branch. Cut the long shoots and leave the tidy ones.' : ''); show(); }, { pressed: tool === 'trim' }),
      b('Rinse leaves', () => { burst(root.position.clone().add(new THREE.Vector3(0, 0.6, 0)), 40, '#d4e6ef', { up: 0.4, wide: 0.9, size: 0.45 }); act(actions.mist(k), app.audio.pour); }),
      b('Repot', () => act(actions.repot(k), app.audio.knock)),
      b(k.place === 'eaves' ? 'Move into the sun' : 'Move to the eaves', () => { app.state.display = null; act(actions.move(k, k.place === 'eaves' ? 'sun' : 'eaves'), app.audio.knock); app.look(); }));
    const shapes = el('fieldset', 'pick small'); shapes.append(el('legend', '', k.wire ? 'Wired' : 'Shape it with wire'));
    if (k.wire) shapes.append(parts.wire = el('p', 'fine', wired(k)), b('Take the wire off', () => { const set = k.bend >= 1; act(actions.unwire(k), app.audio.snip); if (set) app.learn('fukinsei'); }));
    else for (const [id, s] of Object.entries(STYLES)) if (id !== k.style) shapes.append(b(`${s.name}`, () => act(actions.wire(k, id), app.audio.clink), { title: s.about, jp: s.jp }));
    parts.more.replaceChildren(shapes, b(app.state.display ? 'Bring it back to its stand' : 'Set it in the sand garden', () => { app.state.display = app.state.display ? null : [7, 2.6]; k.place = 'sun'; act(app.state.display ? 'On the sand, among the stones. It is in full sun and any rain.' : 'Back on its stand.', app.audio.knock); app.sandChanged(); app.look(); }), el('p', 'fine', kind.about));
  }
  function farewell() {
    const k = t(); if (parts.key === 'gone') return; parts.key = 'gone'; tool = null; app.marks([]); parts.head.textContent = `Your ${SPECIES[k.species].name.toLowerCase()} lived ${ageWords(k.day - k.born)} with you. It died of ${k.cause}.`;
    parts.needs.replaceChildren(); parts.meters.replaceChildren(el('p', '', 'Every keeper loses trees. The old growers say the first hundred are your teachers. Hana has kept a seedling for you.')); parts.tools.replaceChildren();
    const pick = el('fieldset', 'pick'); pick.append(el('legend', '', 'Begin again with')); for (const [id, s] of Object.entries(SPECIES)) pick.append(button(s.name, () => { app.state.past.unshift({ species: k.species, age: k.day - k.born, cause: k.cause }); app.state.past.length = Math.min(12, app.state.past.length); clearBench(app.state.estate); app.state.tree = newTree({ species: id, day: k.day, generation: k.generation + 1, seed: k.seed + 1 }); app.state.display = null; parts.key = ''; app.say('A young tree, and a clean start.'); app.audio.chime([3, 5, 7]); app.changed(); show(); app.look(); }, { jp: s.jp, title: s.about })); parts.more.replaceChildren(pick);
  }
  return {
    id: 'bonsai', title: 'Bonsai', jp: '盆栽', word: 'shugyo', root, get tool() { return tool; }, refresh, show, place,
    get picture() { return view; },
    view() { const [x, y, z] = place(), ys = view ? view.pads.map((_, i) => padAt(i).y - y) : [0.8], top = Math.max(0.5, ...ys) + 0.16, foot = Math.min(-0.06, Math.min(...ys) - 0.14), low = (top + foot) / 2; return { eye: [x + Math.sin(spin) * 1.9, y + 0.72 + hover, z + Math.cos(spin) * 1.9], look: [x + (t().style === 'shakan' || t().style === 'kengai' ? 0.15 : 0), y + low, z], fit: [1.25, (top - foot) * 1.08] }; },
    open, close() { tool = null; app.marks([]); parts = {}; },
    drag(dx, dy) { spin -= dx * 0.006; hover = Math.min(1, Math.max(-0.5, hover + dy * 0.004)); app.look(true); },
    step(dt, active) { refresh(dt); if (active) show(); for (const b of bits) if (b.life > 0) { b.life -= dt; b.v.y -= 2.4 * b.heavy * dt; b.m.position.addScaledVector(b.v, dt); b.m.rotation.x += dt * 5; b.m.rotation.y += dt * 4; const ground = root.position.y + 0.01; if (b.m.position.y < ground && Math.abs(b.m.position.x - root.position.x) < 0.5) { b.m.position.y = ground; b.v.set(0, 0, 0); } b.m.visible = b.life > 0; } },
    season: () => seasonOf(t().day),
  };
}
