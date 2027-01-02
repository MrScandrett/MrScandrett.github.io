/* stations/print.mjs: the workshop. Models are built as real solids in millimetres, shown on the printer, and saved as STL files a slicer accepts. */
import { THREE } from '../../../../../assets/vendor/three-bundle.min.js';
import { printerFit } from '../../../../../assets/js/fab-io.mjs';
import { sendAndOpen } from '../../../../../assets/js/handoff.mjs';
import { girth } from '../bonsai.mjs';
import { SHAPES } from '../fruit.mjs';
import { PRINTER } from '../level.mjs';
import { builder } from '../materials.mjs';
import { PRINTS, build, stl } from '../prints.mjs';
import { button, el, saveFile, slider } from '../ui.mjs';

const HOME = -0.3, MM = 0.0017, BED = 256 * MM, LAYER = 0.2, FILAMENT = { torii: '#c23b24', daruma: '#c0321f', kokeshi: '#d6b07a', asanoha: '#b98a56', seigaiha: '#2f6f8f', tray: '#8a6442', rake: '#c79a63', pot: '#5d6f78', pagoda: '#8f3a2a', mine: '#5c7a48', moldSquare: '#bfe3ee', moldHeart: '#bfe3ee', moldStar: '#bfe3ee', lantern: '#9a9c95' };
export function createPrint(app) {
  const [px, py, pz] = PRINTER, rig = new THREE.Group(), dark = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.45 }), b = builder(rig), half = BED / 2 + 0.03, tall = BED + 0.09; rig.position.set(px, py, pz + 0.02); app.scene.add(rig);
  b.box(dark, [0, 0.02, 0], [BED + 0.13, 0.04, BED + 0.1], '#2b3036'); for (const s of [-1, 1]) b.box(dark, [s * half, tall / 2, 0.16], [0.03, tall, 0.03], '#3a4048'); b.box(dark, [0, tall, 0.16], [BED + 0.1, 0.035, 0.035], '#3a4048'); b.box(dark, [0, 0.049, 0], [BED, 0.008, BED], '#59616a'); b.done();
  const spool = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.024, 12, 30), new THREE.MeshStandardMaterial({ color: '#c23b24', roughness: 0.5 })); spool.position.set(half + 0.055, tall - 0.05, 0.16); spool.rotation.y = Math.PI / 2; rig.add(spool);
  const gantry = new THREE.Group(), gb = builder(gantry); gb.box(dark, [0, 0.035, 0.13], [BED + 0.08, 0.022, 0.022], '#4a515a'); gb.done(); const head = new THREE.Group(), hb = builder(head); hb.box(dark, [0, 0.04, 0], [0.045, 0.055, 0.045], '#c8cdd2'); hb.add(dark, new THREE.ConeGeometry(0.008, 0.016, 12).rotateX(Math.PI), { at: [0, 0.008, 0], color: '#b0863a' }); hb.done(); gantry.add(head); rig.add(gantry);
  const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 99), part = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide, clippingPlanes: [cut] })); part.castShadow = part.receiveShadow = true; part.visible = false; rig.add(part); app.renderer.localClippingEnabled = true;
  let kernel = null, loading = null, id = 'lantern', scale = 100, made = null, printed = 1, printing = false, spin = 0.6, rise = 0.32, ui = {}, job = 0, later = 0, open = false;
  /* The solid-modelling kernel is large, so it is fetched the first time someone opens this station. */
  const ready = () => (loading ||= (async () => { const url = new URL(`${app.ASSETS}vendor/manifold/manifold.js`, location.href).href, mod = await new Function('u', 'return import(u)')(url); const k = await mod.default(); k.setup(); kernel = k; })().catch((e) => { loading = null; throw e; }));
  async function make() {
    const mine = ++job; app.say(kernel ? '' : 'Setting up the modelling kernel…'); try { await ready(); } catch (e) { console.error(e); app.say('The modelling tool did not load. Check your connection and open this station again.'); return; } if (mine !== job || !open) return;
    const t = app.state.tree; try { made = build(kernel, id, { scale, tree: { style: t.style, from: t.from, bend: t.bend, girth: girth(t), seed: t.generation * 3 + t.species.length, shoots: t.shoots } }); } catch (e) { made = null; part.visible = false; app.say(e.message); ui.draw?.(); return; }
    const g = new THREE.BufferGeometry(), p = new Float32Array(made.positions.length); for (let i = 0; i < p.length; i += 3) { p[i] = made.positions[i] * MM; p[i + 1] = made.positions[i + 2] * MM; p[i + 2] = -made.positions[i + 1] * MM; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()); g.translate(-c.x, 0, -c.z); g.computeVertexNormals(); part.geometry.dispose(); part.geometry = g; part.position.y = 0.053; part.visible = true; part.material.color.set(FILAMENT[id]); spool.material.color.set(FILAMENT[id]); app.say(''); ui.draw?.(); app.look();
  }
  const file = () => `niwa-${id}${scale === 100 ? '' : `-${scale}`}.stl`, bytes = () => stl(made, PRINTS[id].name);
  return {
    id: 'print', title: '3D printer', jp: '工房', topic(which) { if (PRINTS[which]) { id = which; scale = 100; made = null; } }, get made() { return made; },
    view() { const t = made ? made.size[2] * MM : 0.2, w = made ? Math.hypot(made.size[0], made.size[1]) * MM : 0.2, show = Math.max(0.2, t, w * 0.9) * 1.55; rig.rotation.y = HOME - spin; return { eye: [px - Math.sin(HOME) * 1.1, py + 0.1 + t / 2 + rise, pz - Math.cos(HOME) * 1.1], look: [px, py + 0.05 + t / 2, pz + 0.02], fit: [show * 1.15, show] }; },
    open(body) {
      open = true; printed = 1; printing = false;
      ui.draw = () => {
        if (!body.isConnected) return; const m = PRINTS[id], fit = made && printerFit(made.size); const list = el('fieldset', 'pick small'); list.append(el('legend', '', 'Model')); for (const [k, v] of Object.entries(PRINTS)) list.append(button(v.name, () => { id = k; scale = 100; made = null; printed = 1; printing = false; app.audio.motor(false); ui.draw(); make(); }, { pressed: k === id, jp: v.jp }));
        const size = slider('Size', { min: 50, max: 180, step: 5, value: scale, unit: '%' }, (v) => { scale = v; clearTimeout(later); later = setTimeout(make, 160); }); ui.facts ||= null; const facts = el('p', '', made ? `${made.size.map((v) => Math.round(v)).join(' × ')} mm. About ${Math.round(made.grams)} g if printed solid, much less with infill. ${fit.fits ? 'Fits a 256 mm printer.' : 'Too big for a 256 mm printer: make it smaller.'}` : 'Building the solid…');
        const row = el('div', 'grid'); row.append(button('Download STL', () => { saveFile(bytes(), file(), 'model/stl'); app.learn('mottainai'); app.say('Open the file in your slicer, or hand it to your teacher.'); }, { main: true, disabled: !made }), button('Open in Print Prep', () => { sendAndOpen('../../print-prep.html', { bytes: bytes(), filename: file(), from: 'Niwa' }).then(() => app.learn('mottainai')).catch((e) => { console.error(e); app.say('Print Prep did not open. Download the STL instead.'); }); }, { disabled: !made }), button(printing ? 'Stop' : m.mold ? 'Print one for the garden' : 'Watch it print', () => { printing = !printing; if (printing) printed = 0; else printed = 1; app.audio.motor(printing); ui.draw(); }, { disabled: !made || (!!m.mold && !printing && !app.state.estate.filament) }));
        const e = app.state.estate, garden = el('div', 'grid'); if (m.mold) garden.append(el('p', 'fine', `Filament for ${e.filament} mold${e.filament === 1 ? '' : 's'}. You have ${e.molds[m.mold]} ${SHAPES[m.mold].name.toLowerCase()} mold${e.molds[m.mold] === 1 ? '' : 's'}.`), button(e.molds[m.mold] ? 'Go to the fruit garden' : 'Order filament', () => (e.molds[m.mold] ? app.go('patch') : app.go('computer', 'Fruit lab'))));
        body.replaceChildren(el('p', 'lede', `${m.jp} ${m.romaji}`), el('p', '', m.about), row, ...(m.mold ? [garden] : []), size, facts, el('p', 'fine', m.support), list);
      }; ui.draw(); make();
    },
    close() { open = false; job++; printing = false; printed = 1; app.audio.motor(false); ui = {}; },
    drag(dx, dy) { spin -= dx * 0.008; rise = Math.min(0.9, Math.max(-0.02, rise + dy * 0.003)); app.look(true); },
    step(dt, active, time) {
      if (!made) { gantry.position.y = 0.3; return; } if (printing) { printed = Math.min(1, printed + dt / 14); if (printed === 1) { printing = false; app.audio.motor(false); const { mold } = PRINTS[id]; app.say(mold && app.trade('print', mold) ? `One ${SHAPES[mold].name.toLowerCase()} mold, ready for the garden. Download the STL to print a real one.` : 'Done. A real one this size takes a few hours.'); ui.draw?.(); } }
      const t = made.size[2] * MM, layers = Math.max(1, Math.round(made.size[2] / LAYER)), y = Math.ceil(printed * layers) / layers * t; cut.constant = py + 0.053 + (printed === 1 ? t + 0.01 : y); gantry.position.y = 0.053 + (printed === 1 ? Math.min(tall - 0.12, t + 0.06) : y); const wx = made.size[0] * MM / 2, wz = made.size[1] * MM / 2; head.position.set(printing ? Math.sin(time * 5.1) * wx * 0.8 : 0, 0, printing ? Math.sin(time * 1.9) * wz * 0.8 : 0.1);
    },
  };
}
