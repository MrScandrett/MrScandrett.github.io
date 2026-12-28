import { createPropLibrary } from './prop-library.mjs';
/* rosetta3d/editor.mjs: the Build mode of Game Studio 3D. Wires the mouse, keys and panel to scene-edit.mjs.
 *
 *   const editor = await createEditor({ kit, view, canvas, levelView, world, say, onChange });
 *   editor.open(level); editor.enter(); editor.leave();
 *
 * Every change goes through commit(), so undo, autosave and the drawing can never disagree. `onChange(scene)` saves it.
 */
import { FLOOR, GAME_PIECES, MAX_THINGS, PHYSICS_PIECES, PIECES, START, addPiece, addProp, boundsOf, clearSpot, createHistory, drop, duplicate, expand, find, floats, group, groundAt, guessWeight, isPerson, isZone, join, LIGHT_PIECES, move, nameOf, patch, patchJoint, remove, resize, review, setFloor, setSky, slide, turn, ungroup, unjoin } from './scene-edit.mjs';
import { LIFT } from './controller.mjs';
import { LIGHT, SKIES, SKY, clock } from './lighting.mjs';
import { createLandTools } from './land-tools.mjs';
import { createQuestEditor } from './quest-editor.mjs';
import { createRuleEditor } from './rule-editor.mjs';
import { MAX_PEOPLE, PEOPLE_PIECES } from './minds.mjs';
import { createPanelEdits } from './panel-edits.mjs';
import { createPersonEditor } from './person-editor.mjs';
import { cleanTag } from './rules.mjs';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const DEG = 180 / Math.PI;

export async function createEditor({ kit, view, canvas, levelView, lights, world, say, onChange, onPlay, destinations }) {
  const { THREE, OrbitControls } = kit, { TransformControls } = await import('../../vendor/three-extras.min.js');
  let log = null, chosen = [], active = false, snap = 0.5, tool = 'translate', drag = null, press = null;
  const scene = () => log.now, edits = createPanelEdits(document.querySelector('.gs-panel-build'));

  /* Listener order matters: the handles get a press first, then dragging a selected object, then the camera. */
  const handles = new TransformControls(view.camera, canvas), proxy = new THREE.Object3D(), helper = handles.getHelper();
  handles.setSize(0.85); handles.enabled = false; helper.visible = false;
  view.scene.add(proxy, helper);
  canvas.addEventListener('pointerdown', onDown);
  const orbit = new OrbitControls(view.camera, canvas);
  Object.assign(orbit, { enabled: false, enableDamping: false, minDistance: 1.5, maxDistance: 120, maxPolarAngle: Math.PI * 0.95, zoomToCursor: false });
  let cameraHome = null;

  /* ── Selecting ─────────────────────────────────────────────────── */
  function select(ids, { add = false, single = false } = {}) {
    if (tool === 'land' && ids.length) setTool('translate');
    const whole = single ? ids : expand(scene(), ids);
    if (!add) chosen = whole;
    else if (whole.every((id) => chosen.includes(id))) chosen = chosen.filter((id) => !whole.includes(id));
    else chosen = [...new Set([...chosen, ...whole])];
    refresh();
  }
  const single = () => (chosen.length === 1 ? find(scene(), chosen[0]) : null);

  function placeHandles() {
    const t = single(), usable = active && tool !== 'land' && chosen.length && !(tool === 'scale' && !t?.size) && !(tool === 'rotate' && chosen.every((id) => isZone(scene(), id) || find(scene(), id).stop !== undefined));
    if (!usable) { handles.detach(); helper.visible = false; return; }
    const free = t && t.rot;   // one solid object may turn any way; groups turn about the upright axis
    proxy.scale.set(1, 1, 1);
    proxy.position.set(...(t ? t.pos : boundsOf(scene(), chosen).centre));
    proxy.rotation.set(...(free ? t.rot.map((r) => r / DEG) : [0, 0, 0]));
    proxy.updateMatrixWorld(true);
    handles.setMode(tool);
    handles.setSpace(tool === 'translate' ? 'world' : 'local');
    handles.setTranslationSnap(snap || null); handles.setRotationSnap(snap ? 15 / DEG : null);
    handles.showX = handles.showZ = tool !== 'rotate' || !!free; handles.showY = true;
    handles.attach(proxy); helper.visible = true;
  }

  /* ── Changing ──────────────────────────────────────────────────── */
  /* Shows a scene without recording it (mid-drag); commit() records it. */
  function preview(next) { world.load(next); levelView.sync(next); lights.sync(next); }
  function commit(next, key) {
    if (next === scene()) return;
    log.commit(next, key); chosen = chosen.filter((id) => find(next, id));
    preview(next); refresh(); onChange(next);
  }
  function attempt(fn) { try { fn(); } catch (error) { say(error.message); } }
  function step(which) {
    const was = scene(), next = log[which]();
    if (next === was) return;
    chosen = expand(next, chosen); preview(next); refresh(); onChange(next);
  }

  handles.addEventListener('dragging-changed', (e) => {
    orbit.enabled = active && !e.value;
    if (e.value) { drag = { from: scene(), next: scene(), pos: proxy.position.clone(), quat: proxy.quaternion.clone() }; return; }
    if (!drag) return;
    const next = drag.next; drag = null;
    if (next !== scene()) commit(next); else placeHandles();
  });
  handles.addEventListener('objectChange', () => {
    if (!drag) return;
    const t = single();
    if (tool === 'translate') drag.next = move(drag.from, chosen, proxy.position.clone().sub(drag.pos).toArray());
    else if (tool === 'scale') drag.next = resize(drag.from, chosen[0], find(drag.from, chosen[0]).size.map((n, i) => { const v = n * Math.abs(proxy.scale.getComponent(i)); return proxy.scale.getComponent(i) === 1 ? n : snap ? Math.max(Math.min(snap, n), Math.round(v / snap) * snap) : Math.max(0.05, v); }));
    else if (t?.rot) { const e = new THREE.Euler().setFromQuaternion(proxy.quaternion, 'XYZ'); drag.next = patch(drag.from, chosen, { rot: [e.x, e.y, e.z].map((r) => Math.round(r * DEG * 100) / 100) }); }
    else { const q = proxy.quaternion.clone().multiply(drag.quat.clone().invert()); drag.next = turn(drag.from, chosen, Math.round(2 * Math.atan2(q.y, q.w) * DEG * 100) / 100); }
    preview(drag.next); showFields(drag.next);
  });

  /* ── Mouse and touch ───────────────────────────────────────────── */
  const ray = new THREE.Raycaster();
  function aim(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), view.camera);
    return ray;
  }
  function onDown(e) {
    if (!active) return;
    canvas.focus({ preventScroll: true });
    if (press) { press.fingers++; if (tool === 'land') land.end(true); return; }   // a second finger means looking around, not sculpting
    if (tool === 'land') {
      if (e.button !== 0) return;
      press = { id: e.pointerId, fingers: 1, land: true };
      if (land.aim(aim(e).ray) && land.begin(e.shiftKey)) canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (handles.dragging || handles.axis || e.button !== 0) return;
    const hit = levelView.pick(aim(e));
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, hit, fingers: 1, moved: false, slide: null };
    // Only something already selected can be dragged, so turning the view never knocks a wall over by accident.
    if (hit && chosen.includes(hit.id) && !e.shiftKey) {
      press.slide = { from: scene(), next: scene(), plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -hit.point[1]), at: hit.point };
      orbit.enabled = false; canvas.setPointerCapture(e.pointerId);
    }
  }
  canvas.addEventListener('pointermove', (e) => {
    if (active && tool === 'land' && (!press || (press.id === e.pointerId && press.fingers === 1))) { land.aim(aim(e).ray); return; }
    if (!active || press?.land || !press || e.pointerId !== press.id) return;
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 5) press.moved = true;
    if (!press.moved || !press.slide) return;
    const s = press.slide, p = aim(e).ray.intersectPlane(s.plane, new THREE.Vector3());
    if (!p || p.distanceTo(view.camera.position) > 150) return;
    const by = [p.x - s.at[0], 0, p.z - s.at[2]].map((v) => (snap ? Math.round(v / snap) * snap : v));
    s.next = by[0] || by[2] ? slide(s.from, chosen, by) : s.from;
    preview(s.next); showFields(s.next);
  });
  function endPress(e, cancelled) {
    if (!press || e.pointerId !== press.id) return;
    const p = press; press = null;
    if (p.land) { land.end(cancelled); return; }
    if (!active) return;
    if (p.slide) {
      orbit.enabled = true;
      if (cancelled) { preview(scene()); refresh(); } else if (p.slide.next !== scene()) { commit(p.slide.next); return; }
    }
    if (!cancelled && !p.moved && p.fingers === 1) { if (p.hit && p.hit.id !== FLOOR) select([p.hit.id], { add: e.shiftKey }); else if (!e.shiftKey) select([]); }
  }
  window.addEventListener('pointerup', (e) => endPress(e, false));
  window.addEventListener('pointercancel', (e) => endPress(e, true));

  /* ── Commands ──────────────────────────────────────────────────── */
  const need = (fn) => () => { if (chosen.length) attempt(fn); else say('Select something first: click it, or pick it from the list.'); };
  const commands = {
    undo: () => step('undo'), redo: () => step('redo'),
    copy: need(() => {
      if (chosen.every((id) => id === START)) { say('A level has one start.'); return; }
      if (chosen.every((id) => find(scene(), id).stop !== undefined)) { say('Select the person and press “Add a stop” for another one.'); return; }
      const b = boundsOf(scene(), chosen), wide = Math.max(snap || 0.5, Math.ceil((b.max[0] - b.min[0]) / (snap || 0.5)) * (snap || 0.5));
      const made = duplicate(scene(), chosen, [wide, 0, 0]); chosen = made.ids; commit(made.scene);
    }),
    remove: need(() => { if (chosen.every((id) => id === START)) say('Every level needs a start. Move it instead.'); else commit(remove(scene(), chosen)); }),
    drop: need(() => { const next = drop(scene(), chosen); if (next === scene()) say('It is already resting on something, or there is nothing below it.', 2500); else commit(next); }),
    left: need(() => commit(turn(scene(), chosen, 90))), right: need(() => commit(turn(scene(), chosen, -90))),
    group: need(() => { if (chosen.filter((id) => id !== START).length < 2) say('Select two or more things to group. Shift-click adds to the selection.'); else commit(group(scene(), chosen)); }),
    ungroup: need(() => commit(ungroup(scene(), chosen))),
    focus: () => {
      const s = scene(), ids = chosen.length ? chosen : [...s.objects.filter((o) => o.id !== FLOOR), ...s.zones, ...(s.people || [])].map((t) => t.id).concat(START), { min, max, centre } = boundsOf(s, ids);
      const away = view.camera.position.clone().sub(orbit.target).normalize(), far = Math.min(90, Math.max(4, Math.hypot(...max.map((v, i) => v - min[i])) * 1.1));
      orbit.target.set(...centre); view.camera.position.copy(orbit.target).addScaledVector(away, far); orbit.update();
    },
  };
  for (const [name, fn] of Object.entries(commands)) for (const b of document.querySelectorAll(`[data-edit="${name}"]`)) b.addEventListener('click', fn);
  const land = createLandTools({ scene, preview, commit, attempt, world, levelView, say, active: () => active && tool === 'land', use: () => { if (tool !== 'land') setTool('land'); } });
  function setTool(name) {
    if (tool === 'land' && name !== 'land') land.off();
    tool = name;
    // Sculpting needs the left button (or one finger), so looking around moves to the right button (or two fingers).
    const { MOUSE, TOUCH } = THREE, sculpting = name === 'land';
    orbit.mouseButtons = sculpting ? { LEFT: null, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.ROTATE } : { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
    orbit.touches = sculpting ? { ONE: null, TWO: TOUCH.DOLLY_ROTATE } : { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
    document.querySelector('.gs').classList.toggle('gs-landing', sculpting);
    if (sculpting && chosen.length) { chosen = []; refresh(); } else land.refresh();
    for (const b of document.querySelectorAll('[data-tool]')) b.setAttribute('aria-pressed', String(b.dataset.tool === name));
    placeHandles();
    if (name === 'scale' && chosen.length > 1) say('Size works on one thing at a time. Ungroup first to resize a part.', 3500);
  }
  for (const b of document.querySelectorAll('[data-tool]')) b.addEventListener('click', () => { setTool(b.dataset.tool); canvas.focus({ preventScroll: true }); });
  $('gs-snap').addEventListener('change', () => { snap = Number($('gs-snap').value); placeHandles(); });

  /* The same letters as Unity, Unreal and Godot: W move, E turn, R size, F focus. T is for terrain. */
  document.addEventListener('keydown', (e) => {
    if (!active || e.defaultPrevented || e.target.closest?.('input, select, textarea, [contenteditable], dialog, [role="dialog"]')) return;
    const onStage = e.target === canvas, mod = e.metaKey || e.ctrlKey, key = e.key.toLowerCase();
    if (e.altKey || !(onStage || e.target === document.body || e.target.closest?.('.gs'))) return;
    const run = (fn) => { e.preventDefault(); fn(); };
    if (mod) {
      if (key === 'z') run(e.shiftKey ? commands.redo : commands.undo); else if (key === 'y') run(commands.redo); else if (key === 'd') run(commands.copy);
      else if (key === 'g') run(e.shiftKey ? commands.ungroup : commands.group);
      else if (key === 'a' && onStage) run(() => select([...scene().objects, ...scene().zones, ...(scene().people || [])].map((t) => t.id)));
      return;
    }
    if (key === 'delete' || key === 'backspace') { run(commands.remove); return; }
    if (!onStage) return;
    const nudge = snap || 0.1;
    // Arrows push away from, towards and across the view, snapped to the nearest grid direction.
    const view4 = Math.round(Math.atan2(orbit.target.x - view.camera.position.x, orbit.target.z - view.camera.position.z) / (Math.PI / 2)) * Math.PI / 2;
    const ahead = [Math.round(Math.sin(view4)), 0, Math.round(Math.cos(view4))], right = [-ahead[2], 0, ahead[0]];
    if (tool === 'land' && land.key(key, ahead.map((v) => v * 0.5), right.map((v) => v * 0.5), [orbit.target.x, orbit.target.z])) { e.preventDefault(); return; }
    const push = (dir, k) => { if (chosen.length) commit((dir[1] ? move : slide)(scene(), chosen, dir.map((v) => v * k * nudge)), 'nudge'); };
    const keys = {
      w: () => setTool('translate'), e: () => setTool('rotate'), r: () => setTool('scale'), t: () => setTool('land'), f: commands.focus, p: onPlay, q: commands.left, end: commands.drop, escape: () => select([]),
      arrowup: () => push(ahead, 1), arrowdown: () => push(ahead, -1), arrowright: () => push(right, 1), arrowleft: () => push(right, -1), pageup: () => push([0, 1, 0], 1), pagedown: () => push([0, 1, 0], -1),
    };
    if (keys[key]) run(keys[key]);
  });

  const library = createPropLibrary(kit, scene, (asset, length, solid) => {
    if (tool === 'land') setTool('translate');
    const { x, y, z } = orbit.target;
    const made = addProp(scene(), asset, [x, groundAt(scene(), x, z) ?? Math.round(y), z], length, solid, snap || .5);
    chosen = made.ids;
    commit(made.scene);
    canvas.focus({ preventScroll: true });
  });

  /* ── The panel ─────────────────────────────────────────────────── */
  for (const [box, list] of [['gs-pieces', PIECES], ['gs-physics-pieces', PHYSICS_PIECES], ['gs-light-pieces', LIGHT_PIECES], ['gs-people-pieces', PEOPLE_PIECES], ['gs-game-pieces', GAME_PIECES]]) $(box).replaceChildren(...Object.entries(list).map(([id, p]) => {
    const b = el('button', { type: 'button' }, el('span', { textContent: p.icon, ariaHidden: 'true' }), p.label);
    if (id === 'goal') b.id = 'gs-add-goal';
    b.addEventListener('click', () => attempt(() => {
      if (tool === 'land') setTool('translate');
      const s = scene(), level = groundAt(s, orbit.target.x, orbit.target.z) ?? Math.round(orbit.target.y), [x, y, z] = clearSpot(s, id, [orbit.target.x, level, orbit.target.z], snap || 0.5);
      const made = addPiece(s, id, [x, s.terrain ? groundAt(s, x, z) : y, z]);
      chosen = made.ids; commit(made.scene); canvas.focus({ preventScroll: true });
    }));
    return b;
  }));

  for (const b of document.querySelectorAll('[data-join]')) b.addEventListener('click', need(() => {
    const made = join(scene(), b.dataset.join, chosen); commit(made.scene); say({ hinge: 'Hinged. Set which way it turns below.', weld: 'Glued together.', rope: 'Tied. Set its length below.', spring: 'Sprung. Set its strength below.' }[b.dataset.join]);
  }));
  const WAYS = { 'Left to right (X)': [1, 0, 0], 'Upright, like a door (Y)': [0, 1, 0], 'Front to back (Z)': [0, 0, 1] };
  /* The joints of whatever is selected, each with its own settings. */
  function showJoints(s) {
    const mine = (s.joints || []).filter((j) => chosen.includes(j.a) || chosen.includes(j.b)), kinds = { hinge: 'Hinge', weld: 'Glue', rope: 'Rope', spring: 'Spring' }, some = mine.slice(0, 6);
    const rows = some.map((j) => {
      const set = (fields) => commit(patchJoint(scene(), j.id, fields)), row = line(`${kinds[j.type]}: ${nameOf(s, j.a)} to ${j.b ? nameOf(s, j.b) : 'the air'}`);
      if (j.type === 'hinge') {
        const names = Object.keys(WAYS), at = names.findIndex((n) => Math.abs(WAYS[n].reduce((t, v, i) => t + v * j.axis[i], 0)) > 0.99), pick = el('select'); pick.append(...names.map((n, i) => new Option(n, i, i === at, i === at))); if (at < 0) pick.prepend(new Option('Tilted', -1, true, true));
        pick.addEventListener('change', () => { if (Number(pick.value) >= 0) set({ axis: WAYS[names[pick.value]] }); });
        row.append(el('label', { className: 'gs-num gs-wide' }, el('span', { textContent: 'Turns' }), pick), number('Limit (°)', j.limit ?? 0, (v) => set({ limit: v || undefined }), { min: 0, max: 175, step: 5 }), number('Motor (°/s)', j.motor ?? 0, (v) => set({ motor: v || undefined }), { min: -720, max: 720, step: 15 }));
      }
      if (j.length !== undefined) row.append(number('Length (m)', j.length, (v) => set({ length: v }), { min: 0.05, max: 200 }));
      if (j.type === 'spring') row.append(number('Strength (N/m)', j.strength, (v) => set({ strength: v }), { min: 1, max: 1e6, step: 50 }));
      const cut = el('button', { type: 'button', textContent: 'Remove' }); cut.addEventListener('click', () => commit(unjoin(scene(), j.id))); row.append(cut); return row;
    });
    if (mine.length > some.length) rows.push(el('p', { className: 'gs-help', textContent: `And ${mine.length - some.length} more. Ungroup to see one part’s joints.` }));
    $('gs-joints').replaceChildren(...rows);
  }

  const later = (fn) => edits.later(() => { if (active) attempt(fn); });
  const rules = createRuleEditor({ later, scene, commit, attempt, chosen: () => chosen, redraw: () => showFields(), show: (ids) => { chosen = ids.filter((id) => find(scene(), id)); refresh(); commands.focus(); } });

  /* The sky. Sliders show their effect while they move; one drag is one step of undo. */
  const hours = [['time', (v) => clock(v)], ['turn', (v) => `${v}°`], ['fog', (v) => `${v} m`], ['fill', (v) => `${Math.round(v * 100)}%`]];
  $('gs-skies').replaceChildren(...Object.entries(SKIES).map(([id, k]) => {
    const b = el('button', { type: 'button' }, el('span', { textContent: k.icon, ariaHidden: 'true' }), k.label); b.dataset.sky = id;
    b.addEventListener('click', () => commit(setSky(scene(), { time: k.time, fog: k.fog, fill: 1 }))); return b;
  }));
  $('gs-sky').addEventListener('change', () => commit(setSky(scene(), $('gs-sky').checked ? {} : null)));
  for (const [key] of hours) $(`gs-sky-${key}`).addEventListener('input', (e) => { const next = setSky(scene(), { [key]: Number(e.target.value) }); log.commit(next, `sky ${key}`); preview(next); onChange(next); showSky(); showReview(); });
  $('gs-sky-day').addEventListener('change', () => commit(setSky(scene(), { day: Number($('gs-sky-day').value) })));
  $('gs-work-light').addEventListener('change', () => { lights.work = $('gs-work-light').checked; });
  function showSky() {
    const sky = scene().sky, now = sky || SKY; $('gs-sky').checked = !!sky; $('gs-sky-set').hidden = !sky;
    for (const b of document.querySelectorAll('[data-sky]')) { const k = SKIES[b.dataset.sky]; b.setAttribute('aria-pressed', String(!!sky && Math.abs(sky.time - k.time) < 0.01 && sky.fog === k.fog)); }
    for (const [key, words] of hours) { const input = $(`gs-sky-${key}`), v = now[key]; if (document.activeElement !== input || Number(input.value) !== v) { input.setAttribute('value', v); input.value = v; } $(`gs-sky-${key}-out`).textContent = words(v); input.setAttribute('aria-valuetext', words(v)); }
    const day = $('gs-sky-day'), own = String(now.day); if (![...day.options].some((o) => o.value === own)) day.add(new Option(`${own} seconds a day`, own)); day.value = own;
  }

  const number = (label, value, apply, { min, max, step: by = 0.1 } = {}) => {
    const input = el('input', { type: 'number', value: Math.round(value * 100) / 100, step: by, inputMode: 'decimal' });
    if (min !== undefined) input.min = min; if (max !== undefined) input.max = max;
    input.addEventListener('change', () => { const v = Number(input.value); if (input.value.trim() === '' || !Number.isFinite(v)) { refresh(); return; } later(() => apply(Math.min(max ?? 1000, Math.max(min ?? -1000, v)))); });
    return el('label', { className: 'gs-num' }, el('span', { textContent: label }), input);
  };
  const line = (title, ...inputs) => { const f = el('fieldset', { className: 'gs-line' }, el('legend', { textContent: title })); f.append(...inputs); return f; };
  const words = (label, value, apply, max = 60) => {
    const input = el('input', { type: 'text', value, maxLength: max, autocomplete: 'off' });
    input.addEventListener('change', () => later(() => apply(input.value.trim())));
    return el('label', { className: 'gs-word' }, el('span', { textContent: label }), input);
  };
  const tick = (label, on, apply) => {
    const input = el('input', { type: 'checkbox', checked: on }); input.addEventListener('change', () => apply(input.checked));
    return el('label', { className: 'gs-check' }, input, el('span', { textContent: label }));
  };
  const axes = (values, apply, names, limits) => names.map((n, i) => number(n, values[i], (v) => apply(values.map((old, k) => (k === i ? v : old))), limits));

  const quest = createQuestEditor({ later, scene, commit, attempt, redraw: () => showFields() });
  const person = createPersonEditor({ later, scene, commit, attempt, blocks: rules, ui: { number, line, words, tick, axes }, select: (ids) => { if (ids) { chosen = ids; refresh(); } else showFields(); },
    spot: () => { const s = scene(), snapped = (v) => (snap ? Math.round(v / snap) * snap : v), x = snapped(orbit.target.x), z = snapped(orbit.target.z); return [x, groundAt(s, x, z) ?? Math.round(orbit.target.y), z]; } });
  /* Who has to get to a goal: the player, or a loose object such as a ball. */

  function showFields(s = scene()) {
    showJoints(s);
    const box = $('gs-fields'), t = chosen.length === 1 ? find(s, chosen[0]) : null, solids = chosen.filter((id) => find(s, id)?.rot), out = [];
    const set = (fields, key) => commit(patch(scene(), chosen, fields), key);
    if (!chosen.length) { box.replaceChildren(el('p', { className: 'gs-help', textContent: 'Nothing selected. Click something in the scene or in the list below. Shift-click adds more.' })); return; }
    const shared = !t && chosen.every((id) => find(s, id).group && find(s, id).group === find(s, chosen[0]).group) ? find(s, chosen[0]).group : null;
    if (!t) out.push(el('p', { className: 'gs-name', textContent: shared || `${chosen.length} things` }));
    if (shared) out.push(words('Group name', shared, (v) => { if (v) commit(group(scene(), chosen, v)); else refresh(); }));
    if (t && t.id === START) out.push(el('p', { className: 'gs-name', textContent: 'Start' }), el('p', { className: 'gs-help', textContent: 'Players begin here, facing the arrow.' }));
    if (t?.rot) out.push(words('Name', nameOf(s, t.id), (v) => set({ name: v || undefined })));
    if (t && t.area) out.push(words('Area', t.label, (v) => set({ label: v || 'Area' }), 80), el('p', { className: 'gs-help', textContent: 'Players never see an area. Rules notice what goes in and out of it.' }));
    else if (t && isZone(s, t.id)) {
      const link = el('select', { id: 'gs-destination' });
      link.add(new Option('Stay here', ''));
      for (const option of destinations()) link.add(new Option(option.text, option.value));
      if (t.destination && ![...link.options].some(o => o.value === t.destination))
        link.add(new Option('Missing level · choose another', t.destination));
      link.value = t.destination || '';
      link.addEventListener('change', () => set({ destination: link.value || undefined }));
      out.push(words('Goal', t.label, v => set({ label: v || 'Reach this spot' }), 80),
        el('label', { className: 'gs-word' }, el('span', { textContent: 'Leads to' }), link),
        el('p', { className: 'gs-help', textContent: 'Finish this goal to unlock travel. The next level starts with its own hearts and bag.' }),
        words('Hint', t.hint, v => set({ hint: v }), 200), ...quest.goal(s, t, set));
    }
    const whole = t && isPerson(s, t.id);
    if (whole) out.push(...person(s, t));
    if (t?.stop !== undefined) { const back = el('button', { type: 'button', textContent: `Back to ${nameOf(s, t.person)}` }); back.addEventListener('click', () => select([t.person])); out.push(el('p', { className: 'gs-name', textContent: t.name }), back); }
    if (t && !whole) {
      out.push(line('Position (m)', ...axes(t.pos, (v) => set({ pos: v }), ['X', 'Y up', 'Z'])));
      if (t.type === 'ball') out.push(line('Size (m)', number('Across', t.size[0], (v) => commit(resize(scene(), t.id, [v, v, v])), { min: 0.05, max: 200 })));
      else if (t.size) out.push(line('Size (m)', ...axes(t.size, (v) => commit(resize(scene(), t.id, v)), ['Wide', 'High', 'Deep'], { min: 0.05, max: 200 })));
      if (t.rot) out.push(line('Turn (°)', ...axes(t.rot, (v) => set({ rot: v }), ['X', 'Y', 'Z'], { min: -360, max: 360, step: 5 })));
      if (t.id === START) out.push(line('Facing (°)', number('Turn', t.yaw, (v) => set({ yaw: v }), { min: -360, max: 360, step: 15 })));
    }
    if (solids.length) {
      const first = find(s, solids[0]), paint = (fields, key) => commit(patch(scene(), solids, fields), key);
      const color = el('input', { type: 'color', value: first.color }); color.addEventListener('input', () => { const next = patch(scene(), solids, { color: color.value }); log.commit(next, 'color'); preview(next); onChange(next); });
      out.push(el('label', { className: 'gs-word' }, el('span', { textContent: 'Colour' }), color));
      const tags = new Set(solids.map((id) => find(s, id).tag || ''));
      out.push(words('Tag', tags.size === 1 ? [...tags][0] : '', (v) => paint({ tag: cleanTag(v) || undefined }), 24));
      const free = solids.every((id) => find(s, id).physics);
      out.push(tick('Falls and rolls (loose)', free, (on) => { let next = scene(); for (const id of solids) next = patch(next, [id], on ? { physics: find(next, id).physics || { weight: guessWeight(find(next, id)), bounce: 0.1, grip: 0.6 }, motion: undefined, solid: true } : { physics: undefined }); commit(next); }));
      if (free) {
        const p = first.physics, tune = (fields) => { let next = scene(); for (const id of solids) next = patch(next, [id], { physics: { ...find(next, id).physics, ...fields } }); commit(next); };
        if (t?.type === 'box' && !t.prop) out.push(tick('Rover motor', !!p.drive, on =>
          tune({ drive: on ? { speed: 8, acceleration: 4, steering: 100 } : undefined })));
        if (t && p.drive) {
          const motor = (key, label, min, max) => number(label, p.drive[key], value =>
            tune({ drive: { ...p.drive, [key]: value } }), { min, max, step: 1 });
          out.push(line('Rover', motor('speed', 'Speed (m/s)', 1, 20),
            motor('acceleration', 'Acceleration (m/s²)', 1, 12), motor('steering', 'Turn (°/s)', 15, 180)));
          out.push(el('p', { className: 'gs-help', textContent: 'Step onto the deck and press X. The white lights mark the front. Try lowering grip and compare stopping distances.' }));
        }
        out.push(line('Physics', number('Weight (kg)', p.weight, (v) => tune({ weight: v }), { min: 0.1, max: 100000, step: 1 }), number('Bounce 0–1', p.bounce, (v) => tune({ bounce: v }), { min: 0, max: 1 }), number('Grip 0–2', p.grip, (v) => tune({ grip: v }), { min: 0, max: 2 })));
        if (t) out.push(el('p', { className: 'gs-help', textContent: `${floats(t) ? 'Lighter than water, so it floats.' : 'Heavier than water, so it sinks.'} ${p.weight <= LIFT ? 'Light enough to pick up.' : 'Too heavy to pick up.'}` }));
      } else out.push(tick('Solid (off: players walk through it)', solids.every((id) => find(s, id).solid), (on) => paint({ solid: on })));
      if (!free) out.push(tick('Moves back and forth', !!first.motion, (on) => paint({ motion: on ? { by: [0, 0, -4], period: 8 } : undefined })));
      out.push(tick('Gives light', !!first.light, (on) => paint({ light: on ? first.light || { ...LIGHT } : undefined })));
      if (first.light) {
        const lit = solids.filter((id) => find(s, id).light), shine = (fields) => { let next = scene(); for (const id of lit) next = patch(next, [id], { light: { ...find(next, id).light, ...fields } }); commit(next); }, l = first.light;
        const kind = el('select'); kind.append(new Option('All round', 'glow', false, l.kind === 'glow'), new Option('Down in a beam', 'spot', false, l.kind === 'spot')); kind.addEventListener('change', () => shine(kind.value === 'spot' ? { kind: 'spot', cone: l.cone || 60 } : { kind: 'glow', cone: undefined }));
        const tone = el('input', { type: 'color', value: l.color }); tone.addEventListener('change', () => shine({ color: tone.value }));
        out.push(line('Light', el('label', { className: 'gs-num gs-wide' }, el('span', { textContent: 'Shines' }), kind), number('Brightness', l.power, (v) => shine({ power: v }), { min: 0, max: 200, step: 2 }), number('Reach (m)', l.reach, (v) => shine({ reach: v }), { min: 0.5, max: 40, step: 1 }), ...(l.kind === 'spot' ? [number('Beam (°)', l.cone, (v) => shine({ cone: v }), { min: 10, max: 150, step: 5 })] : []), el('label', { className: 'gs-num' }, el('span', { textContent: 'Light colour' }), tone)),
          tick('Flickers like a flame', !!l.flicker, (on) => shine({ flicker: on || undefined })));
        if (l.kind === 'spot') out.push(el('p', { className: 'gs-help', textContent: 'Turn the object to aim the beam.' }));
      }
      if (first.motion) out.push(line('Moves by (m)', ...axes(first.motion.by, (v) => paint({ motion: { ...first.motion, by: v } }), ['X', 'Y up', 'Z'])), line('Round trip (s)', number('Time', first.motion.period, (v) => paint({ motion: { ...first.motion, period: v } }), { min: 1, max: 600, step: 1 })));
    }
    // Rebuilding a field someone is typing in would throw them out of it, so put the cursor back.
    const FIELD = 'button, input, select, textarea', at = [...box.querySelectorAll(FIELD)].indexOf(document.activeElement);
    box.replaceChildren(...out);
    if (at >= 0) { const field = box.querySelectorAll(FIELD)[at] || [...box.querySelectorAll(FIELD)].at(-1); field?.focus({ preventScroll: true }); if (/number|text/.test(field?.type)) field.select(); }
  }

  function showList() {
    const s = scene(), seen = new Set(), rows = [];
    const row = (icon, name, ids) => {
      const b = el('button', { type: 'button', ariaPressed: String(ids.every((id) => chosen.includes(id))) }, el('span', { textContent: icon, ariaHidden: 'true' }), name);
      b.addEventListener('click', (e) => { select(ids, { add: e.shiftKey || e.metaKey || e.ctrlKey }); });
      rows.push(el('li', {}, b));
    };
    row('🧍', 'Start', [START]);
    for (const p of s.people || []) row('🧑', p.name, [p.id]);
    for (const t of [...s.zones, ...s.objects]) {
      if (t.id === FLOOR || seen.has(t.group)) continue;
      if (t.group) { seen.add(t.group); const ids = [...s.objects, ...s.zones].filter((o) => o.group === t.group).map((o) => o.id); row('🗂️', `${t.group} (${ids.length})`, ids); } else row(t.rot ? (t.light ? '💡' : t.motion ? '↔️' : t.type === 'ball' ? '🔴' : t.physics ? '📦' : '⬛') : t.area ? '⬚' : '⭐', nameOf(s, t.id), [t.id]);
    }
    const list = $('gs-things'), at = [...list.querySelectorAll('button')].indexOf(document.activeElement), top = list.scrollTop;
    list.replaceChildren(...rows); list.scrollTop = top;
    if (at >= 0) list.querySelectorAll('button')[Math.min(at, rows.length - 1)]?.focus({ preventScroll: true });
    $('gs-thing-count').textContent = `${s.objects.length + s.zones.length} of ${MAX_THINGS} things${s.people ? ` and ${s.people.length} of ${MAX_PEOPLE} people` : ''} used. Shift-click to select several.`;
  }
  let reviewTimer;
  function showReview() {
    clearTimeout(reviewTimer);
    reviewTimer = setTimeout(() => {
      const found = review(scene());
      $('gs-review').replaceChildren(...(found.length ? found.map((f) => {
        const li = el('li', { className: `gs-${f.kind}` }, el('b', { textContent: f.kind === 'problem' ? 'Fix: ' : 'Tip: ' }), f.text);
        if (f.ids.length) { const b = el('button', { type: 'button', textContent: 'Show' }); b.addEventListener('click', () => { chosen = expand(scene(), f.ids); refresh(); commands.focus(); }); li.append(' ', b); }
        return li;
      }) : [el('li', { textContent: '✓ Ready to play.' })]));
    }, 250);
  }
  function refresh() {
    if (!active) return;
    library.refresh();
    levelView.select(chosen); placeHandles(); showFields(); showList(); showReview();
    land.refresh(); showSky(); rules.refresh(); quest.refresh(); edits.redrawn();
    const floor = find(scene(), FLOOR);
    $('gs-floor').checked = !!floor; $('gs-floor-size').disabled = $('gs-floor-color').disabled = !floor;
    if (floor) { $('gs-floor-size').value = floor.size[0]; $('gs-floor-color').value = floor.color; }
    for (const b of document.querySelectorAll('[data-edit="undo"]')) b.disabled = !log.canUndo;
    for (const b of document.querySelectorAll('[data-edit="redo"]')) b.disabled = !log.canRedo;
  }
  const floorNow = () => commit(setFloor(scene(), $('gs-floor').checked ? Math.min(200, Math.max(6, Number($('gs-floor-size').value) || 40)) : 0, $('gs-floor-color').value), 'floor');
  for (const id of ['gs-floor', 'gs-floor-size', 'gs-floor-color']) $(id).addEventListener('change', floorNow);

  return {
    get active() { return active; }, get scene() { return log?.now; }, get chosen() { return chosen; }, orbit, handles, commands, select,
    tick: land.tick,
    open(level) { land.end(true); log = createHistory(level); chosen = []; cameraHome = null; refresh(); },
    /* Returns the renamed scene. A name is part of the file but not something to undo. */
    rename(name) { log.rename(name); return scene(); },
    enter() {
      active = true; handles.enabled = orbit.enabled = true;
      if (cameraHome) { view.camera.position.copy(cameraHome.eye); orbit.target.copy(cameraHome.target); } else {
        const [x, y, z] = scene().spawn.pos, a = scene().spawn.yaw / DEG;
        orbit.target.set(x + Math.sin(a) * 6, y, z + Math.cos(a) * 6); view.camera.position.set(x - Math.sin(a) * 7 + 3, y + 9, z - Math.cos(a) * 7);
      }
      orbit.update(); levelView.setEditing(true); preview(scene()); refresh();
    },
    leave() {
      cameraHome = { eye: view.camera.position.clone(), target: orbit.target.clone() };
      if (drag) { drag = null; preview(scene()); }
      land.off(); press = null; active = handles.enabled = orbit.enabled = false; handles.detach(); helper.visible = false; levelView.setEditing(false);
    },
  };
}
