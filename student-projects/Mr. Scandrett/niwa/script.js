/* Niwa: a Japanese garden you walk through and look after.
 *
 * It runs on the site's own game engine, Game Studio 3D (assets/js/rosetta3d): the same character, camera, rules, people, sky and lamps
 * that levels made in the studio use. This file ties the garden together; each station is in src/stations/. */
import { DRACOLoader, GLTFLoader, MeshoptDecoder, THREE } from '../../../assets/vendor/three-bundle.min.js';
import { createScene } from '../../../assets/js/sim-kit-three.mjs';
import { createCamera } from '../../../assets/js/rosetta3d/camera.mjs';
import { loadCharacter } from '../../../assets/js/rosetta3d/character.mjs';
import { createCharacter, createWorld } from '../../../assets/js/rosetta3d/controller.mjs';
import { clothe, createCrowdView, standing as standingPeople } from '../../../assets/js/rosetta3d/crowd-view.mjs';
import { createGame } from '../../../assets/js/rosetta3d/game.mjs';
import { createLightView } from '../../../assets/js/rosetta3d/light-view.mjs';
import { skyAt } from '../../../assets/js/rosetta3d/lighting.mjs';
import { nursery } from './src/nursery.mjs';
import { call, due, sites, tend, trade } from './src/estate.mjs';
import { stream, compose } from './src/idle.mjs';
import { createAudio } from './src/audio.mjs';
import { SPECIES, YEAR_DAYS, catchUp, needs, newTree, step as growTree } from './src/bonsai.mjs';
import { TERMS, ageWords, rains, seasonOf, signs, termOf } from './src/calendar.mjs';
import { KURA, POND, STATIONS, ground, makeLevel } from './src/level.mjs';
import * as garden from './src/save.mjs';
import { paint } from './src/materials.mjs';
import { createScenery } from './src/scenery.mjs';
import { createBonsai } from './src/stations/bonsai.mjs';
import { createAlcove } from './src/alcove.mjs';
import { createComputer } from './src/stations/computer.mjs';
import { createPatch } from './src/stations/patch.mjs';
import { createKintsugi } from './src/stations/kintsugi.mjs';
import { createKirie } from './src/stations/kirie.mjs';
import { createKoto } from './src/stations/koto.mjs';
import { createOrigami } from './src/stations/origami.mjs';
import { createPrint } from './src/stations/print.mjs';
import { createSandStation } from './src/stations/sand.mjs';
import { portrait } from './src/faces.mjs';
import { $, button, el } from './src/ui.mjs';
import { WORDS, WORD_IDS } from './src/words.mjs';

const ASSETS = '../../assets/', FIGURE = `${ASSETS}models/animation-studio/quaternius-human.glb`;
const STEP = 1 / 60, DAY_SECONDS = [Infinity, 60, 12, 3], LIGHTS = { day: ['Afternoon', 15.4], gold: ['Golden hour', 17.35], night: ['Night', 21.2] };
const SPOTS = { bonsai: [-9.4, -6.3, 180], sand: [-1.5, 1.4, 270], koto: [11, -7.75, 180], origami: [-4.3, -10.6, 180], kintsugi: [0, -10.6, 180], kirie: [4.3, -10.6, 180], print: [12.7, 13.75, 0], computer: [15.75, 13.8, 0], patch: [8, 14.1, 0] };
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', KeyQ: 'turnL', KeyE: 'turnR' };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), calm = matchMedia('(prefers-reduced-motion: reduce)');

const state = garden.load(), canvas = $('view');
start().catch((error) => { console.error(error); $('gate').hidden = true; $('broken').hidden = false; });

async function start() {
  /* ── The engine ──────────────────────────────────────────────────── */
  const view = createScene(canvas, { THREE, fov: 50, near: 0.08, far: 420 }), { scene, camera, renderer, constrained } = view, kit = { THREE, GLTFLoader, DRACOLoader, MeshoptDecoder };
  globalThis.studioPlayer ??= { decoder: {} };   // the engine looks here for a mesh decoder; this figure is not compressed
  const plan = () => makeLevel({ stones: state.stones, stands: state.estate.rows.filter((r) => r.site !== null).map((r) => [sites[r.site].x, sites[r.site].z]) });
  const level = plan(), world = createWorld(level), player = createCharacter(world), cam = createCamera(world), people = new THREE.Group(); scene.add(people);
  let noteLeft = 0, seenUse = {};
  const note = (text, seconds = 5) => { const n = $('note'); n.textContent = text; n.hidden = !text; noteLeft = seconds; };
  const game = createGame(world, player, { says: (id, text) => crowd.speak(id, text), say: (text) => note(text) });
  cam.setMode('follow'); cam.setDistance(innerHeight > innerWidth ? 6 : 4.4); cam.yaw = Math.PI; game.reset();
  const lampMeshes = new Map(level.objects.filter((o) => o.light).map((o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...o.size), new THREE.MeshStandardMaterial({ color: o.color, roughness: 0.9 })); m.position.set(...o.pos); scene.add(m); return [o.id, m]; }));
  const lights = createLightView(THREE, { scene, renderer, constrained }, { meshOf: (id) => lampMeshes.get(id) }); lights.sync(level);
  // Reuse the garden's sun and sky fill. PCF allows a wider filter at the same map size.
  const sun = scene.children.find(o => o.isDirectionalLight);
  const fill = scene.children.find(o => o.isHemisphereLight);
  if (!constrained) {
    renderer.shadowMap.type = THREE.PCFShadowMap;
    sun.shadow.radius = 1.65;
  }
  const amber = new THREE.Color('#ffba75'), cool = new THREE.Color('#a5caff');
  function gardenLight(sky) {
    // LightView restores the base colors and power before each pass.
    const day = 1 - sky.night;
    const low = day * (1 - THREE.MathUtils.smoothstep(sky.height, 5, 38));
    if (sky.height > 0) {
      sun.color.lerp(amber, 0.18 + 0.24 * low);
      sun.intensity *= 1.12;
    }
    fill.color.lerp(cool, 0.32 * day);
    fill.intensity *= 1 - 0.1 * day;
    // Keep close work clear and let the far garden fade into the sky at dusk.
    scene.fog.near = 9 - 3 * low;
    scene.fog.far = 75 - 20 * low - 10 * sky.night;
  }
  const lamp = new THREE.PointLight('#ffe6c2', 0, 5, 1.6); scene.add(lamp);   // a soft light over whatever you are working on
  const crowd = createCrowdView(kit, people, FIGURE), audio = createAudio(state.sound), scenery = createScenery(scene, { constrained });
  const cloths = []; scene.traverse((o) => { if (o.name === 'noren') cloths.push(o); });
  let figure = null; fetch(FIGURE).then((r) => r.arrayBuffer()).then((b) => loadCharacter(kit, new Uint8Array(b))).then((m) => { m.setHeight(1.66); clothe(THREE, m, { id: 'you', color: '#2c4a6e' }); scene.add(m.root); figure = m; hat(m.root); }).catch((e) => console.error(e));

  /* Straw hats, held over whichever head they belong to. */
  const hatShape = new THREE.LatheGeometry([[0.001, 0.15], [0.07, 0.128], [0.2, 0.05], [0.31, -0.03], [0.315, -0.042], [0.2, 0.035], [0.001, 0.12]].map((p) => new THREE.Vector2(...p)).reverse(), 36), straw = new THREE.MeshStandardMaterial({ color: '#dcc28c', roughness: 0.95, side: THREE.DoubleSide, map: paint(256, 64, (g) => { for (let i = 0; i < 256; i += 2) { g.fillStyle = `hsl(41 48% ${74 + (i * 37 % 20)}%)`; g.fillRect(i, 0, 2, 64); } for (let y = 4; y < 64; y += 9) { g.fillStyle = 'rgba(110,78,30,.3)'; g.fillRect(0, y, 256, 1.5); } }) }), hats = [], headAt = new THREE.Vector3();
  const hat = (root) => { let bone = null; root.traverse((o) => { if (!bone && o.isBone && /head/i.test(o.name)) bone = o; }); if (!bone) return; const m = new THREE.Mesh(hatShape, straw); m.castShadow = true; scene.add(m); hats.push({ root, bone, m }); };
  const wear = () => { for (const r of people.children[0]?.children || []) if (r.isGroup && !hats.some((h) => h.root === r)) hat(r); for (const { root, bone, m } of hats) { m.visible = root.visible; if (!m.visible) continue; bone.updateWorldMatrix(true, false); bone.getWorldPosition(headAt); m.position.set(headAt.x, headAt.y + 0.17, headAt.z); m.rotation.set(0.09, root.rotation.y, 0, 'YXZ'); } };

  /* ── What the stations can ask for ───────────────────────────────── */
  let dirty = false, active = null, marks = [], glide = 1, stale = false;
  const from = { eye: new THREE.Vector3(), look: new THREE.Vector3() }, now = { eye: new THREE.Vector3(), look: new THREE.Vector3() };
  const app = {
    state, scene, camera, renderer, audio, constrained, kit, lampMeshes, ASSETS, calm,
    say(text) { $('panel-say').textContent = text; }, note, changed() { dirty = true; },
    learn(id) { if (state.words.includes(id)) return; state.words.push(id); dirty = true; const w = WORDS[id]; $('book-count').textContent = state.words.length; note(`New in your notebook: ${w[1]} ${w[0]}. ${w[2]}.`, 7); audio.chime([5, 8]); },
    /* Move the camera to where the station now wants it. */
    look(quick = false) { if (!quick) { from.eye.copy(now.eye); from.look.copy(now.look); glide = calm.matches ? 1 : 0; } },
    marks(list) { marks = list.map((m) => { const b = button(m.text, m.go, { cls: 'mark' }); b.setAttribute('aria-label', m.label); return { ...m, b }; }); $('marks').replaceChildren(...marks.map((m) => m.b)); },
    sandChanged() { stale = true; }, stonesMoved() { stale = true; }, refreshPanel() { if (active) enter(active.id); },
    photo: () => new Promise((done) => { renderer.render(scene, camera); canvas.toBlob(done, 'image/png'); }),
    learnCount: () => state.words.length,
    /* A station buys, makes or sells something. True if it happened. */
    trade(...what) { const had = state.estate.seal; if (!trade(state, ...what)) return false; audio.knock(); dirty = true; shop.sync(); crafts(); if (state.estate.seal && !had) sealed(); return true; },
    /* To another station, with a button to come back to this one. */
    go(id, topic) { const was = active?.id; stations[id].topic?.(topic); enter(id, was); },
    openShop(tab) { held.clear(); shop.open(tab); $('nursery').showModal(); $('nursery').scrollTop = 0; },
  };
  const bonsai = createBonsai(app), sand = createSandStation(app); app.alcove = createAlcove(app);
  const stations = Object.fromEntries([bonsai, sand, createKoto(app), createOrigami(app), createKintsugi(app), createKirie(app), createPatch(app), createPrint(app), createComputer(app)].map((s) => [s.id, s]));

  /* ── Coming and going ────────────────────────────────────────────── */
  function rebuild() {   // stones were moved: the engine needs to know what you can bump into
    stale = false; const at = [...player.pos], yaw = player.yaw * 180 / Math.PI; world.load(plan()); game.reset();
    const close = state.estate.rows.map((r) => sites[r.site]).find((p) => p && Math.hypot(p.x - at[0], p.z - at[2]) < 0.75); if (close) { at[0] = close.x; at[2] = close.z + 0.95; }   // a tree was just put down where you stand
    player.moveTo(at, yaw); seenUse = {};
  }
  function enter(id, was = null) {
    if (idle) listen(false);
    const s = stations[id]; if (!s) return; leave(true); const [x, z, yaw] = SPOTS[id]; player.moveTo([x, standing(x, z), z], yaw); cam.yaw = yaw * Math.PI / 180; cam.cut(); last.splice(0, 3, ...player.pos); seen.splice(0, 3, ...player.pos);
    $('note').hidden = true; active = s; document.body.classList.add('at-station'); document.body.dataset.station = id; held.clear(); $('panel').hidden = false; $('panel-jp').textContent = s.jp; $('panel-title').textContent = s.title; back = was === id ? null : was; $('return').hidden = !back; if (back) $('return').textContent = `Back to ${stations[back].title}`; app.say(''); $('panel-body').replaceChildren(); s.open($('panel-body')); $('panel').scrollTop = 0; $('panel-title').focus({ preventScroll: true }); app.look();
  }
  function leave(moving = false) {
    if (!active) return; active.close(); active = null; app.marks([]); document.body.classList.remove('at-station'); delete document.body.dataset.station; $('panel').hidden = true; canvas.style.cursor = ''; if (stale) rebuild(); if (!moving) { app.look(); canvas.focus({ preventScroll: true }); } save();
  }
  const standing = (x, z) => { const hit = world.raycast([x, 2.3, z], [0, -1, 0], 4, true); return hit ? 2.3 - hit.t : ground(x, z); };
  let back = null; $('leave').addEventListener('click', () => leave()); $('return').addEventListener('click', () => enter(back));

  /* ── Input ───────────────────────────────────────────────────────── */
  const held = new Set(), stick = { x: 0, z: 0 }, fingers = new Map(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let pinch = 0, working = false;
  const aim = (e) => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); return ray.ray; };
  const typing = (e) => e.target.closest?.('input,select,textarea') && e.target.type !== 'radio' || document.querySelector('dialog[open]') || !document.body.classList.contains('inside');
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
    if (active) { if (e.code === 'Escape') leave(); else if (active.key?.(e)) e.preventDefault(); return; }
    if (guest?.talk) { if (e.code === 'Escape') goodbye(); return; }
    if (game.talk) { if (e.code === 'Escape') { game.hangUp(); drawTalk(); } return; }
    if (KEYS[e.code] && !(e.target.type === 'radio' && e.code.startsWith('Arrow'))) { held.add(KEYS[e.code]); e.preventDefault(); } if (e.code === 'KeyF' && !e.repeat) use();
  });
  addEventListener('keyup', (e) => { held.delete(KEYS[e.code]); active?.keyUp?.(e); }); addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (e) => { audio.wake(); canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); working = !!active && fingers.size === 1 && !!active.down?.(aim(e), ray); });
  canvas.addEventListener('pointermove', (e) => {
    const p = fingers.get(e.pointerId); if (!p) { if (active) { const c = active.hover?.(aim(e), ray); canvas.style.cursor = c === true ? 'pointer' : ''; } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY;
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.zoom(pinch / d); pinch = d; return; }
    if (working) active?.move?.(aim(e), ray); else if (active) active.drag?.(dx, dy); else cam.turn(dx * 0.0052, dy * 0.004);
  });
  const lift = (e) => { if (!fingers.delete(e.pointerId)) return; pinch = 0; if (working) { active?.up?.(aim(e), ray); working = false; } }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (!active) cam.zoom(e.deltaY > 0 ? 1.1 : 0.91); }, { passive: false });
  { const pad = $('stick'), knob = pad.firstElementChild; let id = null; const set = (e) => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.z = -y / l; knob.style.translate = `${stick.x * 34}px ${-stick.z * 34}px`; };
    pad.addEventListener('pointerdown', (e) => { id = e.pointerId; pad.setPointerCapture(id); audio.wake(); set(e); }); pad.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); }); const end = () => { id = null; stick.x = stick.z = 0; knob.style.translate = ''; }; pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); }
  function read() {
    if (active || game.talk || guest?.talk) return { x: 0, z: 0 }; let sx = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0) + stick.x, sz = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0) + stick.z; const l = Math.hypot(sx, sz); if (l > 1) { sx /= l; sz /= l; }
    const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); return { x: s * sz - c * sx, z: c * sz + s * sx, side: sx, run: held.has('run') || Math.hypot(stick.x, stick.z) > 0.92 };
  }
  const use = () => { audio.wake(); if (guestNear(2.6) && !guest.talk) { hear(); return; } if (guest?.talk) return; game.use(); watch(); drawTalk(); }; $('use').addEventListener('click', () => { use(); });
  /* The level's rules count each use; a count that went up opens that station. */
  function watch() { for (const id of [...STATIONS, 'bridge']) { const n = game.values.get(id) || 0; if (n > (seenUse[id] || 0)) { seenUse[id] = n; if (id === 'bridge') { app.learn('shakkei'); } else enter(id); } } }
  /* Menus work like a console game's: up and down move the cursor, Enter chooses. */
  addEventListener('keydown', (e) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.code], box = document.querySelector('dialog[open]') || (!$('talk').hidden && $('talk')); if (!step || !box || e.target.matches?.('select,input')) return;
    const items = [...box.querySelectorAll('button:not(:disabled),select')], at = items.indexOf(document.activeElement); if (!items.length) return; e.preventDefault(); items[at < 0 ? 0 : (at + step + items.length) % items.length].focus();
  });
  $('talk').addEventListener('click', () => $('talk').classList.add('said'));
  let spoken = null;
  function drawTalk() {
    const t = guest?.talk || game.talk; if (t === spoken) return; spoken = t; $('talk').hidden = !t; $('talk').classList.remove('said'); if (!t) { canvas.focus({ preventScroll: true }); return; } $('talk-name').textContent = t.name; $('talk-face').innerHTML = portrait(t.name); $('talk-text').replaceChildren(...t.text.split(' ').flatMap((w, i) => { const s = el('span', 'word', w); s.style.setProperty('--i', i); return [s, ' ']; })); $('talk-choices').replaceChildren(...t.choices.map((c, i) => button(c.text, () => { if (c.go) c.go(); else game.choose(i); drawTalk(); }))); $('talk-choices').firstElementChild?.focus({ preventScroll: true });
  }

  /* ── The chips and lists ─────────────────────────────────────────── */
  const list = $('places-list'); for (const s of Object.values(stations)) { const li = el('li'); li.append(button(s.title, () => { $('places').close(); enter(s.id); }, { jp: s.jp })); list.append(li); }
  { const li = el('li'); li.append(button('The gate', () => { $('places').close(); leave(true); player.moveTo([0, 0, 13.4], 180); cam.yaw = Math.PI; cam.cut(); }, { jp: '鳥居' })); list.append(li); }
  const dialog = (open, id, fill) => $(open).addEventListener('click', () => { held.clear(); fill?.(); $(id).showModal(); $(id).scrollTop = 0; }); dialog('open-places', 'places'); dialog('open-help', 'help'); dialog('open-book', 'book', drawBook);
  const shop = nursery(state, scene, {
    commit() { audio.knock(); save(); crafts(); }, go: app.go, moved() { rebuild(); },
    work() { wellSince = state.tree.day; worst = 0; chipLeft = 0; bonsai.refresh(1); enter('bonsai'); },
    sealed,
  });
  function sealed() { audio.chime([1, 3, 5, 8]); note('The family seal is yours. You did everything Sōbei asked, and nobody can take the garden now.', 10); }
  const crafts = () => { stations.kintsugi.sync(); stations.origami.sync(); };
  dialog('open-nursery', 'nursery', () => shop.open());

  /* ── The family ────────────────────────────────────────────────────
   * Now and then a relative comes to the gate. They wait a while for you to walk over (or tap their name), say their piece, and go. */
  const GUEST = [1.15, 11.4]; let guest = null;
  function familyVisit(dt) {
    if (guest) {
      guest.person.body.yaw = Math.atan2(player.pos[0] - GUEST[0], player.pos[2] - GUEST[1]);
      if (guest.talk) { if (guestNear(5)) return; hush(); } guest.left -= dt; if (guest.left <= 0) goodbye(); return;
    }
    if (idle || !due(state.estate, dt) || active || game.talk || document.querySelector('dialog[open]')) return;
    const { name, color, lines, settled, why } = call(state.estate), [x, z] = GUEST, [person] = standingPeople({ people: [{ id: 'relative', name, color, pos: [x, ground(x, z), z], yaw: 0, height: 1.65, walk: 1, run: 2 }] });
    guest = { name, lines, why, at: 0, talk: null, heard: false, left: 90, person: { ...person, still: false } };
    $('guest-name').textContent = `${name} is at the gate, furious`; $('guest').hidden = false; shop.sync(); dirty = true;
    if (settled?.coins) note(settled.won ? `You won the family’s dare: ${settled.coins} coins.` : `You missed the family’s dare. The fee is ${settled.coins} coins.`, 8);
    if (settled?.won) audio.chime([5, 8]); else audio.bell(1); crowd.speak('relative', 'You! Come here!');
  }
  const guestNear = (far) => !!guest && Math.hypot(player.pos[0] - GUEST[0], player.pos[2] - GUEST[1]) < far;
  const hush = () => { guest.talk = null; $('guest').hidden = false; drawTalk(); };
  function goodbye() { const { name, heard } = guest; guest = null; drawTalk(); $('guest').hidden = true; if (!heard) note(`${name} gave up waiting and left. What they want is written in the Nursery.`, 7); }
  function hear(at = 0) {
    if (!guest) return; guest.heard = true; guest.left = Math.max(guest.left, 12); $('guest').hidden = true; $('note').hidden = true; crowd.quiet();
    if (at === 0) cam.yaw = Math.atan2(GUEST[0] - player.pos[0], GUEST[1] - player.pos[2]) - (innerHeight > innerWidth ? 0.27 : 0.6);   // look past your own shoulder
    const last = at >= guest.lines.length - 1;
    guest.talk = { name: guest.name, text: at === 'why' ? guest.why : guest.lines[at], choices: at !== 'why' && !last ? [{ text: 'Go on', go: () => hear(at + 1) }] : [{ text: 'I will get to work', go: goodbye }, ...(at === 'why' ? [] : [{ text: 'Why are you so angry?', go: () => hear('why') }])] }; drawTalk();
  }
  $('guest').addEventListener('click', () => { if (!guest || game.talk) return; audio.wake(); leave(true); if (!guestNear(2.6)) { player.moveTo([GUEST[0] - 0.3, ground(GUEST[0], 9.6), 9.6], 0); cam.cut(); last.splice(0, 3, ...player.pos); seen.splice(0, 3, ...player.pos); } hear(); });
  function drawBook() {
    const shelf = $('songbook');
    shelf.replaceChildren(el('h3','','Otone’s songs'));
    if (!state.songs.length) shelf.append(el('p','','Start Idle garden to collect Otone’s compositions.'));
    for (const seed of state.songs) {
      shelf.append(button('▶ '+compose(seed).title,()=>{
        $('book').close(); listen(true,seed);
      }));
    }
    $('book-lede').textContent = `${state.words.length} of ${WORD_IDS.length} ideas. Each one opens when you do it, not just read it.`;
    $('book-list').replaceChildren(...WORD_IDS.map((id) => { const [jp, romaji, means, text, how] = WORDS[id], known = state.words.includes(id), li = el('li', known ? 'known' : ''), h = el('h3'), j = el('span', 'jp', jp); j.lang = 'ja'; h.append(j, ` ${romaji}`); li.append(h, el('p', 'means', means), el('p', '', known ? text : how)); return li; }));
    const past = $('book-past'); past.replaceChildren(); if (state.past.length) { past.append(el('h3', '', 'Trees you have kept')); const ul = el('ul', 'plain'); for (const p of state.past) ul.append(el('li', '', `${SPECIES[p.species]?.name || 'Tree'}: ${ageWords(p.age)}. Died of ${p.cause || 'neglect'}.`)); past.append(ul); }
  }
  $('tree-chip').addEventListener('click', () => { audio.wake(); enter('bonsai'); });
  for (const i of document.querySelectorAll('[name=speed]')) { i.checked = Number(i.value) === state.speed; i.addEventListener('change', () => { state.speed = Number(i.value); dirty = true; if (state.speed === 3) note('A day every three seconds. Keep an eye on the tree.'); }); }
  const showLight = () => { $('light').textContent = LIGHTS[state.light][0]; $('light').setAttribute('aria-label', `Light: ${LIGHTS[state.light][0].toLowerCase()}`); }; showLight(); $('light').addEventListener('click', () => { const ids = Object.keys(LIGHTS); state.light = ids[(ids.indexOf(state.light) + 1) % 3]; showLight(); dirty = true; });
  const showSound = () => { $('sound').textContent = state.sound ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', String(state.sound)); }; showSound(); $('sound').addEventListener('click', () => { state.sound = !state.sound; audio.set(state.sound); showSound(); dirty = true; });
  $('book-count').textContent = state.words.length;
  let idle = false, timer = null;
  const radio = stream(audio, song => {
    state.songs = [song.seed,...state.songs.filter(k=>k!==song.seed)].slice(0,12);
    $('song-name').textContent = song.title;
    dirty = true;
    if (document.hidden) save();
  });
  function listen(on,seed=Math.floor(Math.random()*4294967296)) {
    clearInterval(timer);
    idle = on;
    document.body.classList.toggle('listening',on);
    $('idle').setAttribute('aria-pressed',String(on));
    $('idle').textContent = on ? 'End idle' : 'Idle garden';
    $('listening').hidden = !on;
    if (!on) { radio.stop(); stations.koto.listen(null); return; }
    if (!state.sound) { state.sound = true; audio.set(true); showSound(); }
    audio.wake();
    $('sound-mode').textContent = 'Otone · Dream koto';
    $('nature-only').textContent = 'Nature only';
    $('next-song').hidden = false;
    radio.begin(seed); stations.koto.listen(radio);
    timer = setInterval(radio.pump,1000);
    note('Hana tends the tree. Minimize this window to listen. Songs are saved in Notebook.',6);
  }
  $('idle').addEventListener('click',()=>listen(!idle));
  $('nature-only').addEventListener('click',()=>{
    if (!radio.current) { listen(true); return; }
    clearInterval(timer); radio.stop(); stations.koto.listen(null);
    $('sound-mode').textContent = 'Nature only';
    $('song-name').textContent = 'Garden sounds';
    $('nature-only').textContent = 'Add koto';
    $('next-song').hidden = true;
  });
  $('next-song').addEventListener('click',()=>listen(true));

  /* ── Garden time ─────────────────────────────────────────────────── */
  let worst = 0, shownTerm = -1, chipLeft = 0, rung = 0, wellSince = state.tree.day, hadSeason = null;
  function live(dt) {
    const t = state.tree, was = t.alive, days = $('nursery').open ? 0 : dt / (idle ? 60 : DAY_SECONDS[state.speed]); if (days) growTree(t, days, idle ? Math.min(t.health,0.35) : 0);
    if (was && !t.alive) { audio.bell(3); state.speed = 0; $('time').querySelector('[value="0"]').checked = true; note(`Your tree has died of ${t.cause}. Time has stopped.`, 9); app.learn('mononoaware'); dirty = true; if (active?.id === 'bonsai') bonsai.show(); }
    familyVisit(dt);
    const s = signs(t.day), term = termOf(t.day); scenery.season(s, rains(t.day) && Math.floor(t.day) >= 0);
    if (s.blossom > 0.2 && s.blossom < 0.9 && t.day % YEAR_DAYS > 17) app.learn('mononoaware');
    if (t.health < 0.55 || !t.alive) wellSince = t.day; else if (t.day - wellSince >= 24) app.learn('shugyo');
    chipLeft -= dt; rung -= dt; if (chipLeft > 0 && term === shownTerm) return; chipLeft = 0.25; tend(state); shop.season();
    if (term !== shownTerm) { shownTerm = term; $('season-jp').textContent = TERMS[term].jp; $('season-en').textContent = TERMS[term].en; const id = seasonOf(t.day).id; if (hadSeason !== id) { hadSeason = id; if (!state.seasons.includes(id)) { state.seasons.push(id); dirty = true; } if (state.seasons.length === 4) app.learn('sekki'); } }
    $('season-day').textContent = `${seasonOf(t.day).en}, day ${Math.floor(t.day % YEAR_DAYS) + 1} of ${YEAR_DAYS}${rains(t.day) ? ', rain' : ''}`;
    const list = needs(t), top = list[0], level = top?.level || 0; $('tree-chip').className = `chip tree l${level}${t.alive ? '' : ' gone'}`; $('tree-name').textContent = SPECIES[t.species].name; $('tree-need').textContent = top ? top.text : 'Doing well'; $('tree-face').style.setProperty('--v', t.alive ? t.health : 0);
    if (!idle && level === 2 && t.alive && (worst < 2 || rung <= 0)) { audio.bell(2); rung = 14; if (active?.id !== 'bonsai') note(`The wind bell is ringing. ${top.text}.`, 5); } worst = level;
  }

  /* ── Saving ──────────────────────────────────────────────────────── */
  let saveLeft = 4, warned = false;
  function save() { if (!state.begun) return; if (idle && hiddenAt) settleAway(); tend(state); dirty = false; saveLeft = 4; if (!garden.store(state) && !warned) { warned = true; note('This browser is not letting the garden save. It will be new next time.'); } }
  let hiddenAt = 0;
  function settleAway() {
    if (!hiddenAt) return;
    const elapsed = Math.max(0,Date.now()-hiddenAt);
    if (idle && state.tree.alive) growTree(state.tree,Math.min(6,elapsed/60000),Math.min(state.tree.health,0.35));
    else catchUp(state.tree,elapsed);
    hiddenAt = document.hidden ? Date.now() : 0;
  }
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); save(); held.clear(); }
    else if (hiddenAt) { settleAway(); if (idle) radio.pump(); }
  });

  /* ── The gate ────────────────────────────────────────────────────── */
  let chosen = state.tree.species; const pick = $('gate-trees');
  if (state.begun) { const { days, looked } = catchUp(state.tree, Date.now() - state.at); pick.hidden = true; const list = needs(state.tree); $('gate-text').textContent = `${!state.tree.alive ? 'Your tree did not make it. ' : looked ? `Welcome back. ${Math.round(days) || 1} garden day${Math.round(days) > 1 ? 's' : ''} went by, and Hana kept your ${SPECIES[state.tree.species].name.toLowerCase()} alive. ` : 'Welcome back. '}${list.length && state.tree.alive ? `${list[0].text}.` : state.tree.alive ? 'The tree is doing well.' : 'There is a seedling waiting.'}`; }
  else for (const [id, s] of Object.entries(SPECIES)) { const l = el('label'), i = el('input'), j = el('span', 'jp', s.jp); i.type = 'radio'; i.name = 'tree'; i.checked = id === chosen; i.addEventListener('change', () => { chosen = id; state.tree = newTree({ species: id, day: 14 }); wellSince = state.tree.day; }); j.lang = 'ja'; const body = el('span', 'card'); body.append(j, el('b', '', s.name), el('small', '', s.about)); l.append(i, body); pick.append(l); }
  const enterButton = $('enter'); enterButton.disabled = false; enterButton.textContent = state.begun ? 'Go in' : 'Enter the garden';
  enterButton.addEventListener('click', () => { audio.wake(); audio.chime([5, 7, 8, 9]); state.begun = true; document.body.classList.remove('at-gate'); document.body.classList.add('inside'); $('gate').hidden = true; canvas.focus({ preventScroll: true }); app.look(); save(); if (state.words.length === 0) note(matchMedia('(pointer: coarse)').matches ? 'Drag the circle to walk, and the garden to look round. “Places” goes straight to a station.' : 'W A S D to walk, drag to look, F to use things. “Places” goes straight to a station.', 9); });

  /* ── Every frame ─────────────────────────────────────────────────── */
  const last = [...player.pos], seen = [...player.pos], eye = new THREE.Vector3(), look = new THREE.Vector3(), flat = new THREE.Vector3(); let lag = 0, time = 0, then = performance.now(), foot = 0;
  const groundAt = (x, y, z, down, up = 0.66) => { const hit = world.raycast([x, y + up, z], [0, -1, 0], up + down); return hit && hit.normal[1] > 0.6 ? { y: y + up - hit.t, normal: hit.normal } : null; };
  /* The free part of the window: what the panel does not cover. */
  function room() { const w = canvas.clientWidth, h = canvas.clientHeight, p = active && !$('panel').hidden ? $('panel').getBoundingClientRect() : null; if (!p) return { w, h, dx: 0, dy: 0 }; return p.width > w * 0.7 ? { w, h: Math.max(120, h - p.height - 62), dx: 0, dy: (p.height - 62) / 2 } : { w: w - p.width, h: h - 74, dx: p.width / 2, dy: 37 }; }
  function place(dt) {
    const free = room(), w = canvas.clientWidth, h = canvas.clientHeight;
    if (active) { const v = active.view(free); look.set(...v.look); eye.set(...v.eye); if (v.fit) { const d = eye.distanceTo(look), tall = 2 * Math.tan(camera.fov * Math.PI / 360) / h, need = Math.max(v.fit[0] / (free.w * tall), v.fit[1] / (free.h * tall)); eye.sub(look).multiplyScalar(need / d).add(look); } }
    else if (!state.begun || document.body.classList.contains('at-gate')) { const a = calm.matches ? 0 : Math.sin(time * 0.05) * 0.14; eye.set(-1.2 + a * 9, 3.3, 11.6); look.set(1.6 + a * 2, 1.9, -4); }
    else { const v = cam.view(seen, { height: player.config.height, tall: player.tall }, dt); eye.set(...v.eye); look.set(...v.look); if (figure) figure.root.visible = !v.hide; }
    if (glide < 1) { glide = Math.min(1, glide + dt / 1.1); const k = glide * glide * (3 - 2 * glide); now.eye.lerpVectors(from.eye, eye, k); now.look.lerpVectors(from.look, look, k); } else { now.eye.copy(eye); now.look.copy(look); }
    camera.position.copy(now.eye); camera.lookAt(now.look); const sx = free.dx, sy = free.dy; if (sx || sy) camera.setViewOffset(w, h, sx, sy, w, h); else if (camera.view) camera.clearViewOffset(); camera.updateMatrixWorld();
  }
  function frame(ms) {
    requestAnimationFrame(frame); const real = (ms - then) / 1000; then = ms; const dt = clamp(real, 0, 0.1); if (document.hidden) return; time += dt;
    const inside = document.body.classList.contains('inside'), input = inside ? read() : { x: 0, z: 0 }; const turn = (held.has('turnR') ? 1 : 0) - (held.has('turnL') ? 1 : 0); if (turn && !active) cam.turn(turn * 1.9 * dt, 0); else if (!fingers.size && input.side) cam.yaw -= input.side * 0.7 * dt;
    lag += dt; while (lag >= STEP) { last.splice(0, 3, ...player.pos); world.step(STEP); player.step(STEP, input); game.step(STEP); lag -= STEP; } watch(); drawTalk();
    const a = lag / STEP; for (const i of [0, 2]) seen[i] = last[i] + (player.pos[i] - last[i]) * a; const y = last[1] + (player.pos[1] - last[1]) * a; seen[1] = !player.grounded || Math.abs(y - seen[1]) > 0.6 ? y : seen[1] + (y - seen[1]) * (1 - Math.exp(-22 * dt));
    if (inside) { live(dt); noteLeft -= dt; if (noteLeft <= 0 && !$('note').hidden) $('note').hidden = true; } else scenery.season(signs(state.tree.day), false);
    const wanted = LIGHTS[state.light][1]; level.sky.time += (wanted - level.sky.time) * (1 - Math.exp(-1.6 * dt)); const sky = skyAt(level.sky);
    if (figure) { figure.root.position.set(...seen); figure.root.rotation.y = player.yaw; figure.update(dt, player, { ground: groundAt }); if (active) figure.root.visible = false; }
    crowd.draw(guest ? [...game.people.list, guest.person] : game.people.list, dt, { alpha: a, ground: groundAt, eye: now.eye.toArray() });
    const moving = Math.hypot(player.vel[0], player.vel[2]); if (moving > 0.4 && player.grounded && !active) { foot += moving * dt; if (foot > 0.72) { foot = 0; audio.step(player.pos[1] > 0.15); } } sand.walk(player.pos, player.yaw, player.grounded && !active);
    for (const s of Object.values(stations)) s.step?.(dt, s === active, time);
    { const home = Math.abs(player.pos[0] - KURA.x) < KURA.w / 2 && Math.abs(player.pos[2] - KURA.z) < KURA.d / 2 + 0.2; for (const c of cloths) c.visible = !home; }   // the door curtain would hide you from a camera outside
    place(dt); wear(); { const work = { koto: 0.7, origami: 1.5, kintsugi: 1.9, kirie: 1, print: 2.2, bonsai: 0.9, computer: 0.7, patch: 0.4 }[active?.id] || 0; lamp.intensity += (work - lamp.intensity) * (1 - Math.exp(-4 * dt)); if (active) lamp.position.set(now.look.x + 0.55, now.look.y + 1.15, now.look.z + (['print', 'computer', 'patch'].includes(active.id) ? -0.9 : 0.5)); } if (scenery.step(dt, time, sky) && (!active || active.id !== 'koto')) audio.knock();
    audio.air(dt, { raining: rains(state.tree.day), pondNear: idle ? 0.78 : clamp(1.4 - Math.hypot(now.eye.x - POND.x, now.eye.z - POND.z) / 12, 0, 1), season: seasonOf(state.tree.day).id, night: sky.night > 0.5 });
    lights.update(dt, { focus: active ? now.look.toArray() : seen, seconds: time });
    gardenLight(sky);
    const ready = inside && !active && !game.talk && !guest?.talk && (guestNear(2.6) ? { label: `Talk to ${guest.name}` } : game.ready); $('use').hidden = !ready; if (ready && $('use-label').textContent !== ready.label) $('use-label').textContent = ready.label;
    for (const m of marks) { flat.copy(m.at()).project(camera); m.b.style.translate = `${((flat.x + 1) / 2 * canvas.clientWidth).toFixed(1)}px ${((1 - flat.y) / 2 * canvas.clientHeight).toFixed(1)}px`; m.b.hidden = flat.z > 1; m.b.classList.toggle('hot', !!m.hot?.()); }
    view.syncSize();
    renderer.render(scene, camera);
    saveLeft -= dt; if (inside && (saveLeft <= 0 || (dirty && saveLeft < 3))) save();
  }
  scenery.season(signs(state.tree.day), false); bonsai.refresh(1); requestAnimationFrame((ms) => { then = ms; frame(ms); });
  globalThis.niwa = { state, player, game, cam, enter, leave, stations, app, world, renderer, get active() { return active; }, get guest() { return guest; } };   // for checks and the curious
}
