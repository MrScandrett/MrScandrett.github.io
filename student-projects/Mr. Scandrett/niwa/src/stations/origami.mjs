/* stations/origami.mjs: fold along. Pull the paper over with your hand, or let the button do it. The geometry is folds.mjs. */
import { THREE } from '../../../../../assets/vendor/three-bundle.min.js';
import { DESIGNS, SIZES, workPrice } from '../estate.mjs';
import { MODELS, R, after, bend, crease, upright } from '../folds.mjs';
import { PAPERS } from '../cutpaper.mjs';
import { TABLES } from '../level.mjs';
import { paint, rng } from '../materials.mjs';
import { button, choice, el, slider } from '../ui.mjs';

const S = 0.37 / R, THICK = 0.0011, fibre = () => paint(256, 256, (g) => { const r = rng(12); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 500; i++) { g.strokeStyle = `rgba(90,70,40,${r() * 0.07})`; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 24, y + (r() - 0.5) * 24); g.stroke(); } });
/* Dyed paper with a woodblock pattern on it. Every pattern tiles. */
function printPaper(color, design) {
  return paint(512, 512, (g) => {
    g.fillStyle = color; g.fillRect(0, 0, 512, 512); const pale = new THREE.Color(color).getHSL({}).l > 0.6, ink = pale ? 'rgba(150,60,40,.55)' : 'rgba(255,246,222,.72)'; g.strokeStyle = g.fillStyle = ink; g.lineWidth = 3; const r = rng(31);
    if (design === 'ichimatsu') for (let y = 0; y < 8; y++) for (let x = y % 2; x < 8; x += 2) g.fillRect(x * 64, y * 64, 64, 64);
    if (design === 'seigaiha') for (let y = 0; y <= 17; y++) for (let x = -1; x <= 8; x++) { const cx = x * 64 + (y % 2) * 32, cy = y * 32; for (const q of [32, 22, 12]) { g.beginPath(); g.arc(cx, cy, q, 0, Math.PI * 2); g.fillStyle = color; g.fill(); g.stroke(); } }
    if (design === 'asanoha') { const a = 64, h = a * Math.sqrt(3) / 2, n = 512 / (Math.round(512 / (2 * h)) * 2 * h); g.scale(1, n); for (let y = 0; y < 12; y++) for (let x = -1; x < 9; x++) for (const up of [1, -1]) { const x0 = x * a + (y % 2) * a / 2 + (up < 0 ? a / 2 : 0), base = up > 0 ? (y + 1) * h : y * h, tip = up > 0 ? y * h : (y + 1) * h, P = [[x0, base], [x0 + a, base], [x0 + a / 2, tip]], m = [x0 + a / 2, (base * 2 + tip) / 3]; for (const p of P) { g.beginPath(); g.moveTo(...p); g.lineTo(...m); g.stroke(); } g.beginPath(); P.forEach((p) => g.lineTo(...p)); g.closePath(); g.stroke(); } }
    if (design === 'sakura') for (let i = 0; i < 26; i++) { const x = r() * 440 + 36, y = r() * 440 + 36, s = 13 + r() * 17, t = r() * 6; for (let k = 0; k < 5; k++) { const a = t + k * Math.PI * 0.4; g.beginPath(); g.ellipse(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.55, s * 0.36, a, 0, Math.PI * 2); g.fill(); } }
    if (design === 'kinpaku') for (let i = 0; i < 170; i++) { const s = 5 + r() ** 3 * 46; g.save(); g.translate(r() * 512, r() * 512); g.rotate(r() * 3); g.fillStyle = `hsl(${40 + r() * 8} ${62 + r() * 20}% ${52 + r() * 18}%)`; g.fillRect(-s / 2, -s / 2, s, s * (0.5 + r() * 0.5)); g.restore(); }
  });
}
export function createOrigami(app) {
  const [tx, ty, tz] = TABLES.origami, grain = fibre(), group = new THREE.Group(), line = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#b53a22' })); group.position.set(tx, ty + 0.004, tz); app.scene.add(group); line.renderOrder = 2;
  let id = 'kabuto', step = 0, angle = 0, goal = null, drag = null, color = null, design = 'plain', size = 'medium', finished = null, ui = {}, open = false; const hit = new THREE.Vector3(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ty - 0.01);
  /* `c` is a place in PAPERS, or the model's own color when it is null. */
  const colorOf = (c, which = id) => (c === null ? MODELS[which].color : PAPERS[c][0]), prints = new Map();
  const printed = (c, d) => { const key = `${c}${d}`; if (!prints.has(key)) prints.set(key, printPaper(c, d)); return prints.get(key); };
  const mats = (c, d = 'plain') => [THREE.FrontSide, THREE.BackSide].flatMap((side) => [c, '#f7f1e2'].map((k, i) => { const art = !i && d !== 'plain' ? printed(c, d) : null; return new THREE.MeshStandardMaterial({ color: art ? '#ffffff' : k, side, map: art || grain, roughness: d === 'kinpaku' && !i ? 0.55 : 0.92, emissive: art ? '#ffffff' : k, emissiveMap: art, emissiveIntensity: 0.1 }); }));   // front colored, front plain, back colored, back plain
  const FACES = { dog: [[-0.19, -0.29, 0.032, 0.045], [0.19, -0.29, 0.032, 0.045], [0, -0.62, 0.07, 0.042]], cat: [[-0.2, 0.28, 0.03, 0.05], [0.2, 0.28, 0.03, 0.05], [0, 0.17, 0.035, 0.022], ...[-1, 1].flatMap((s) => [0.2, 0.14].map((y) => [s * 0.38, y, 0.1, 0.006]))] };
  const face = ((kind) => { const g = new THREE.Group(), ink = new THREE.MeshStandardMaterial({ color: '#211c1a', roughness: 0.8 }); for (const [x, y, rx, ry] of FACES[kind]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), ink); m.scale.set(rx * R * S, 1, ry * R * S); m.position.set(x * R * S, 0.014, -y * R * S); g.add(m); } return g; });
  /* The paper as triangles. `panels` come bottom sheet first; anything lifted sits above the rest in the order it will land. */
  function paper(panels, flatPanels, materials, turn, into) {
    into.clear(); const piles = [[], [], [], []], still = panels.filter((p) => !p.moving).length, moving = panels.length - still; let a = 0, b = 0;
    panels.forEach((p, i) => {
      const flat = (flatPanels[i] || p).points, twist = flat.reduce((n, v, k) => { const w = flat[(k + 1) % flat.length], [x0, y0] = upright(v), [x1, y1] = upright(w); return n + x0 * y1 - x1 * y0; }, 0) > 0 ? 1 : -1, colored = p.face === 1 ? 0 : 1;
      const level = !p.moving ? i : turn < 90 ? still + (moving - 1 - b++) : still + b++; a = level; const pts = p.points.map((v, k) => { const [x, y, z] = upright(v), on = p.uv?.[k] || v; return [x * S, z * S + a * THICK, -y * S, on[0] / 15 + 0.5, on[1] / 15 + 0.5]; }); if (twist < 0) pts.reverse();
      for (let k = 1; k + 1 < pts.length; k++) for (const list of [piles[colored], piles[2 + (1 - colored)]]) list.push(pts[0], pts[k], pts[k + 1]);
    });
    piles.forEach((list, i) => { if (!list.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((v) => v.slice(0, 3)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(list.flatMap((v) => v.slice(3)), 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, materials[i]); m.castShadow = m.receiveShadow = true; into.add(m); });
  }
  let ink = mats(colorOf(color)); const sheets = new THREE.Group(), faces = { dog: face('dog'), cat: face('cat') }; group.add(sheets, line, ...Object.values(faces));
  const need = () => SIZES[size].sheets, paperLeft = () => app.state.estate.paper, repaint = () => { ink.forEach((m) => m.dispose()); ink = mats(colorOf(color), design); group.scale.set(SIZES[size].scale, 1, SIZES[size].scale); draw(); };
  function draw() {
    const m = MODELS[id], f = m.steps[step], base = after(id, step); for (const [k, g] of Object.entries(faces)) g.visible = m.face === k && !f; if (!f) { paper(base, base, ink, 0, sheets); line.visible = false; return; } const flat = bend(base, f, 0); paper(angle ? bend(base, f, angle) : base, angle ? flat : base, ink, angle, sheets);
    const c = angle < 20 && crease(base, f); line.visible = !!c; if (!c) return; const [[x0, y0], [x1, y1]] = c.map((p) => upright(p)), l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(l / 0.75)), pos = [], w = 0.06; const [dx, dy] = [(x1 - x0) / l, (y1 - y0) / l];
    for (let i = 0; i < n; i++) { const a = (i + 0.2) / n * l, b = (i + 0.8) / n * l, q = (t, s) => [(x0 + dx * t - dy * s * w) * S, 0.017, -(y0 + dy * t + dx * s * w) * S], A = q(a, -1), B = q(b, -1), C = q(b, 1), D = q(a, 1); pos.push(...A, ...B, ...C, ...A, ...C, ...D); } line.geometry.dispose(); line.geometry = new THREE.BufferGeometry(); line.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); line.material.side = THREE.DoubleSide;
  }
  function land() { angle = 0; goal = null; drag = null; step++; app.audio.paper(0.16); draw(); if (step === MODELS[id].steps.length) { app.learn('origami'); if (!app.state.folded.includes(id)) app.state.folded.push(id); if (app.trade('fold', { model: id, size, design, color })) finished = app.state.estate.works.at(-1); app.audio.chime([5, 7, 8]); app.say(`${MODELS[id].en} finished. It is in the alcove behind you.`); } else app.say(''); ui.draw?.(); }
  function exhibit(slot, w) { const g = new THREE.Group(), body = new THREE.Group(), base = after(w.model, 99), big = (w.model === 'kabuto' ? 0.85 : w.model === 'fuji' ? 0.46 : 0.6) * (0.7 + 0.3 * SIZES[w.size].scale); paper(base, base, mats(colorOf(w.color, w.model), w.design), 0, body); body.scale.setScalar(big); if (MODELS[w.model].face) { const f = face(MODELS[w.model].face); f.scale.setScalar(big); g.add(f); } g.add(body); const box = new THREE.Box3().setFromObject(g), stand = new THREE.Group(); g.position.z = -box.max.z; stand.add(g); app.alcove.put(slot, stand, { tilt: 1.32 }); }
  /* The alcove shows the newest three pieces in stock. */
  let onShow = ''; function sync() { const list = app.state.estate.works.slice(-3), now = JSON.stringify(list); if (now !== onShow) { onShow = now; ['paper0', 'paper1', 'paper2'].forEach((slot, i) => (list[i] ? exhibit(slot, list[i]) : app.alcove.take(slot))); } if (!drag && goal === null) ui.draw?.(); }
  const short = () => { if (paperLeft() >= need()) return false; app.say(`You need ${need() === 1 ? 'a sheet' : 'two sheets'} of paper for this. Order some first.`); return true; };
  const fold = () => { if (step < MODELS[id].steps.length && goal === null && !short()) { goal = 180; app.audio.paper(); } };
  function begin(which) { id = which; step = 0; angle = 0; goal = null; repaint(); app.say('Start with the plain side up.'); ui.draw?.(); }
  sync(); draw();
  return {
    id: 'origami', title: 'Origami', jp: '折り紙', get folds() { return step; }, fold, sync,
    view: () => ({ eye: [tx, ty + 1.35, tz + 0.72], look: [tx, ty, tz + 0.02], fit: [0.98, 0.86].map((n) => n * Math.max(1, SIZES[size].scale)) }),
    open(body) {
      open = true; if (step === MODELS[id].steps.length) begin(id);
      ui.draw = () => {
        if (!body.isConnected) return; const m = MODELS[id], done = step === m.steps.length, list = el('ol', 'steps'); m.steps.forEach((f, i) => { const li = el('li', i < step ? 'done' : i === step ? 'now' : '', f.text); if (i === step) li.setAttribute('aria-current', 'step'); list.append(li); });
        ui.slide = slider('Fold by hand', { min: 0, max: 180, value: 0, unit: '°' }, (v) => { goal = null; angle = v; draw(); if (v === 180) land(); }); ui.slide.input.disabled = done || paperLeft() < need();
        const row = el('div', 'grid'); row.append(done ? button('Fold another', () => begin(id), { main: true }) : button('Fold it', fold, { main: true, disabled: paperLeft() < need() }), button('Back one step', () => { if (!step && !angle) return; if (!angle) step--; angle = 0; goal = null; draw(); ui.draw(); }, { disabled: !step || done }));
        const e = app.state.estate, made = done ? e.works.indexOf(finished) : -1, sold = made >= 0 ? workPrice(app.state, e.works[made]) : 0; if (made >= 0) row.append(button(`Sell it · ${sold}`, () => { if (app.trade('sellwork', made)) { begin(id); app.say(`Sold for ${sold} coins.`); } }), button('Keep it', () => begin(id)));
        const supply = el('div', 'grid'); supply.append(el('p', 'fine', `Paper: ${e.paper} sheet${e.paper === 1 ? '' : 's'}`), button('Order paper', () => app.go('computer', 'Crafts'), { main: e.paper < need() }));
        const sizes = choice('Paper size', Object.entries(SIZES).map(([k, s]) => [k, s.name, `${s.across}, ${s.sheets === 1 ? 'one sheet' : 'two sheets'}`]), size, (v) => { size = v; repaint(); ui.draw(); app.look(); });
        const printsRow = el('fieldset', 'pick small'); printsRow.append(el('legend', '', 'Printed pattern')); for (const [k, d] of Object.entries(DESIGNS)) { const mine = e.designs.includes(k); printsRow.append(button(mine ? d.name : `${d.name} · order`, () => { if (!mine) { app.go('computer', 'Crafts'); return; } design = k; repaint(); ui.draw(); }, { jp: d.jp, pressed: mine ? design === k : undefined, title: mine ? '' : 'Order the woodblock on the shed computer' })); }
        const dyes = el('div', 'dyes'); dyes.setAttribute('role', 'group'); dyes.setAttribute('aria-label', 'Paper color'); for (const [i, [c, name]] of PAPERS.entries()) { const b = button('', () => { color = color === i ? null : i; repaint(); ui.draw(); }, { pressed: color === i }); b.style.background = c; b.setAttribute('aria-label', name); b.title = name; dyes.append(b); }
        const link = el('a', '', 'Fold a crane in the full Origami Studio'); link.href = '../../lessons/design/origami.html'; link.target = '_blank'; link.rel = 'noopener';
        body.replaceChildren(choice('Model', Object.entries(MODELS).map(([k, v]) => [k, v.en, v.name]), id, begin), supply, el('p', 'lede', `${m.jp} ${m.name}. ${done ? 'Finished.' : `Step ${step + 1} of ${m.steps.length}`}`), ...(done ? [] : [el('p', '', m.steps[step].text)]), ...(done ? [el('p', '', m.about)] : []), row, ui.slide, sizes, printsRow, dyes, list, link);
      }; ui.draw(); app.say('Drag the paper across the red line, or press “Fold it”. Fold real paper at the same time.');
    },
    close() { open = false; drag = null; ui = {}; },
    down(ray) { const f = MODELS[id].steps[step], p = ray.intersectPlane(plane, hit), k = S * SIZES[size].scale; if (!f || !p || goal !== null) return false; const at = [(p.x - tx) / k, -(p.z - tz) / k], [ax, ay] = upright(f.a), [bx, by] = upright(f.b), l = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / l, ny = (bx - ax) / l, d = (at[0] - ax) * nx + (at[1] - ay) * ny; if (Math.hypot(...at) > R * 1.15 || short()) return false;
      const lift = bend(after(id, step), f, 0).filter((q) => q.moving).flatMap((q) => q.points.map((v) => { const [x, y] = upright(v); return (x - ax) * nx + (y - ay) * ny; })), side = Math.sign(lift.reduce((n, v) => n + v, 0)) || 1, far = Math.max(...lift.map(Math.abs)); drag = { from: at, n: [nx, ny], side, reach: Math.max(R * 0.12, d * side > 0 ? Math.abs(d) : far) }; return true; },
    move(ray) { const p = ray.intersectPlane(plane, hit); const k = S * SIZES[size].scale; if (!drag || !p) return; const at = [(p.x - tx) / k, -(p.z - tz) / k], went = -((at[0] - drag.from[0]) * drag.n[0] + (at[1] - drag.from[1]) * drag.n[1]) * drag.side; angle = Math.acos(1 - Math.min(2, Math.max(0, went / drag.reach))) * 180 / Math.PI; ui.slide?.set(angle); draw(); },
    up() { if (!drag) return; drag = null; goal = angle > 85 ? 180 : 0; },
    step(dt) { if (goal === null) return; const way = goal > angle ? 1 : -1; angle += way * dt * (app.calm.matches ? 2000 : 210); if ((goal - angle) * way <= 0) { angle = goal; if (goal === 180) { land(); return; } goal = null; } ui.slide?.set(angle); draw(); },
    key(e) { if (e.code === 'ArrowRight' && e.target.type !== 'range' && e.target.type !== 'radio') { fold(); return true; } return false; }, get isOpen() { return open; },
  };
}
