// Creature Battleground 3D: joins the menu, the battle, the drawing and the sound.
import { createCamera, createCharacter, createWorld, packLand, studioPage, toFile, validateScene } from './engine.mjs';
import { KINDS, MOVES, WAVES, createMatch } from './match.mjs';
import { createView } from './view.mjs';
import { createSound } from './sound.mjs';

const $ = (id) => document.getElementById(id), STEP = 1 / 60, SPRITES = { godzilla: 'mossback', rodan: 'emberkite', mothra: 'glowfin', kong: 'boulderkin', mecha: 'gearpod' };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, low = touch || (navigator.hardwareConcurrency || 8) <= 4;
document.body.classList.toggle('touch', touch);
// Sparks and unlocks are the ones Dom's 2D game keeps, so progress carries over both ways.
const store = { get(k, usual) { try { return JSON.parse(localStorage.getItem(k)) ?? usual; } catch { return usual; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or private */ } } };
let bank = Number(store.get('kaiju_gcells', 0)) || 0, owned = store.get('kaiju_unlocked', ['godzilla']); if (!Array.isArray(owned)) owned = ['godzilla'];
const choice = { creature: 'godzilla', mode: 'survival', ultimate: 'thermo', sky: 'sunset', follow: true, ...store.get('kaiju_arena', {}) }; if (!KINDS[choice.creature] || !owned.includes(choice.creature)) choice.creature = 'godzilla';

let view; const sound = createSound(), studio = { createCharacter, createWorld, packLand, validateScene };
try { view = createView($('view'), { low, calm }); } catch (error) { console.error(error); $('loading').innerHTML = 'This browser can’t show 3D graphics. <a href="index.html">Play Dom’s 2D original</a>'; throw error; }

let mode = 'menu', match, cam, time = 0, lag = 0, paused = false, idle = 9, over = 0, told = 0, input = { x: 0, z: 0, jump: false, hold: false }, seen = [0, 0, 0];
const keys = new Set(), stick = { x: 0, y: 0 }, focusView = () => $('view').focus({ preventScroll: true });

// ---- menu ----
$('creatures').innerHTML = Object.entries(KINDS).map(([id, k]) => `<label><input type="radio" name="creature" value="${id}"><span><img src="assets/sprites/${SPRITES[id]}.svg" alt="">${k.name}<small></small></span></label>`).join('');
const form = $('setup').elements;
function showMenu() {
  $('bank').textContent = bank;
  for (const input of form.creature) { const have = owned.includes(input.value), k = KINDS[input.value]; input.parentElement.classList.toggle('locked', !have); input.parentElement.querySelector('small').textContent = have ? '' : k.price; }
  const id = form.creature.value, k = KINDS[id], have = owned.includes(id);
  $('about').textContent = have ? `${k.role}: ${k.hp} health. ${k.about}` : bank >= k.price ? `${k.role}. ${k.about}` : `${k.role}. ${k.about} You need ${k.price - bank} more Sparks.`;
  $('go').textContent = have ? 'Play' : `Unlock for ${k.price} Sparks`; $('go').disabled = !have && bank < k.price;
}
function stage() {   // the chosen creature stands in the plaza while you choose
  view.clear(); match = createMatch(studio, { ...choice }); match.events.length = 0; view.sync(match); pose();
}
function pose() { const f = match.add(form.creature.value, [0, 0.02, 0], { player: true }); match.fighters = [f]; match.player = f; f.char.step(STEP); f.char.step(STEP); f.char.yaw = Math.PI; if (choice.sky !== 'day') match.time = 1; }
form.creature.value = choice.creature; form.mode.value = choice.mode; form.ultimate.value = choice.ultimate; form.sky.value = choice.sky; $('follow').checked = choice.follow;
$('setup').addEventListener('change', (e) => { choice.mode = form.mode.value; choice.ultimate = form.ultimate.value; const sky = choice.sky; choice.sky = form.sky.value; if (e.target.name === 'creature') { if (owned.includes(form.creature.value)) choice.creature = form.creature.value; pose(); } if (sky !== choice.sky) stage(); store.set('kaiju_arena', choice); showMenu(); });
$('follow').addEventListener('change', () => { choice.follow = $('follow').checked; store.set('kaiju_arena', choice); });
$('setup').addEventListener('submit', (e) => {
  e.preventDefault(); const id = form.creature.value;
  if (!owned.includes(id)) { if (bank < KINDS[id].price) return; bank -= KINDS[id].price; owned.push(id); store.set('kaiju_gcells', bank); store.set('kaiju_unlocked', owned); choice.creature = id; store.set('kaiju_arena', choice); sound.play('sparks'); showMenu(); return; }
  begin();
});
function begin() {
  view.clear(); match = createMatch(studio, { ...choice }); view.sync(match); cam = createCamera(match.world); cam.setMode('follow'); cam.setDistance(9.5); cam.pitch = 0.3; cam.yaw = Math.PI;
  mode = 'fight'; paused = false; lag = 0; over = 0; idle = 9; keys.clear(); shown = {}; for (const b of bars) b.hidden = true; for (const t of texts) { t.life = 0; t.node.hidden = true; }
  for (const id of ['menu', 'pause', 'results']) $(id).hidden = true; $('hud').hidden = false; $('stick').hidden = !touch; $('who').textContent = match.player.name; $('boss').hidden = true; view.mark(match); focusView();
}
function toMenu() { mode = 'menu'; paused = false; for (const id of ['hud', 'pause', 'results', 'message']) $(id).hidden = true; $('menu').hidden = false; showMenu(); stage(); $('go').focus({ preventScroll: true }); }
function pause(on) { if (mode !== 'fight' || over) return; paused = on; keys.clear(); stick.x = stick.y = 0; $('pause').hidden = !on; if (on) $('resume').focus(); else focusView(); }
function finish() {
  mode = 'done'; const won = match.state === 'won'; $('results-title').textContent = won ? 'Victory!' : 'Knocked out';
  $('tally').innerHTML = [['Creatures beaten', match.beaten + (won ? 1 : 0)], ['Tower blocks smashed', match.blocks], ['Time', `${Math.floor(match.time / 60)}:${String(Math.floor(match.time % 60)).padStart(2, '0')}`], ['Sparks earned', match.sparks]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('message').hidden = true; $('results').hidden = false; $('again').focus();
}
$('resume').onclick = () => pause(false); $('pause-button').onclick = () => pause(true); $('restart').onclick = $('again').onclick = begin; $('quit').onclick = $('back').onclick = toMenu; $('studio').href = studioPage;
$('take').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toFile(match.level)], { type: 'application/json' })); a.download = 'creature-battleground-city.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
const showMute = () => { for (const b of document.querySelectorAll('[data-sound]')) b.textContent = sound.muted ? 'Sound: off' : 'Sound: on'; }, mute = () => { sound.muted = !sound.muted; showMute(); };
for (const b of document.querySelectorAll('[data-sound]')) b.onclick = mute; showMute();

// ---- controls ----
const BAR = [['tail', '1', 'Tailwhip'], ['stomp', '2', 'Stomp'], ['bite', '3', 'Bite'], ['beam', '4', 'Beam'], ['ultimate', '5', 'Ultimate'], ['grab', 'E', 'Pick up'], ...(touch ? [['jump', '', 'Jump']] : [])], slots = {};
for (const [name, key, label] of BAR) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<i></i><kbd>${key}</kbd><span>${label}</span>`; b.addEventListener('pointerdown', (e) => { e.preventDefault(); use(name); }); if (name === 'jump') for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => { input.hold = false; }); b.addEventListener('click', (e) => { if (!e.detail) use(name); }); $('moves').append(b); slots[name] = { b, fill: b.querySelector('i'), label: b.querySelector('span') }; }
function use(name) { if (mode !== 'fight' || paused) return; if (name === 'jump') { input.jump = input.hold = true; return; } match.command(name); }
const ACTS = { 1: 'tail', 2: 'stomp', 3: 'bite', 4: 'beam', 5: 'ultimate', e: 'grab' }, WALK = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'q', 'r']);
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || mode !== 'fight') return; const k = e.key.toLowerCase();
  if (k === 'escape' || k === 'p') { if (!e.repeat) { e.preventDefault(); pause(!paused); } return; }
  if (paused) return;
  if (k === ' ') { if (e.target.closest?.('button')) return; e.preventDefault(); if (!e.repeat) input.jump = true; input.hold = true; }
  if (WALK.has(k)) { e.preventDefault(); keys.add(k); }
  if (!e.repeat && ACTS[k]) use(ACTS[k]); if (!e.repeat && k === 'm') mute();
});
addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); keys.delete(k); if (k === ' ') input.hold = false; });
addEventListener('blur', () => pause(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });
let drag = null;
$('view').addEventListener('pointerdown', (e) => { if (mode !== 'fight' || drag) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('view').setPointerCapture(e.pointerId); focusView(); });
$('view').addEventListener('pointermove', (e) => { if (e.pointerId !== drag?.id) return; cam.turn((e.clientX - drag.x) * 0.006, (e.clientY - drag.y) * 0.004); drag.x = e.clientX; drag.y = e.clientY; idle = 0; });
for (const t of ['pointerup', 'pointercancel']) $('view').addEventListener(t, (e) => { if (e.pointerId === drag?.id) drag = null; });
$('view').addEventListener('wheel', (e) => { if (mode === 'fight') { e.preventDefault(); cam.zoom(Math.exp(e.deltaY * 0.001)); } }, { passive: false });
{ const pad = $('stick'), knob = pad.firstElementChild, move = (e) => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = -y / l; knob.style.transform = `translate(${stick.x * 42}px, ${-stick.y * 42}px)`; }, stop = () => { stick.x = stick.y = 0; knob.style.transform = ''; };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); move(e); }); pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture(e.pointerId)) move(e); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, stop); }
const PAD = { 2: 'bite', 1: 'tail', 3: 'beam', 7: 'stomp', 4: 'grab', 5: 'ultimate' }; let padWas = [];
function readPad(dt) {
  const g = navigator.getGamepads?.()[0]; if (!g) return null; const down = g.buttons.map((b) => b.pressed), hit = (i) => down[i] && !padWas[i];
  if (hit(9)) pause(!paused); if (!paused) { for (const i in PAD) if (hit(i)) use(PAD[i]); if (hit(0)) input.jump = true; if (down[0] !== !!padWas[0]) input.hold = down[0]; const [, , x = 0, y = 0] = g.axes; if (Math.hypot(x, y) > 0.2) { cam.turn(x * 2.4 * dt, y * 1.4 * dt); idle = 0; } }
  padWas = down; const [x = 0, y = 0] = g.axes; return Math.hypot(x, y) > 0.2 ? { x, y: -y } : null;
}
function readInput(dt) {
  const pad = readPad(dt), has = (...k) => (k.some((x) => keys.has(x)) ? 1 : 0), x = pad ? pad.x : stick.x + has('d', 'arrowright') - has('a', 'arrowleft'), y = pad ? pad.y : stick.y + has('w', 'arrowup') - has('s', 'arrowdown'), turn = has('r') - has('q');
  if (turn) { cam.turn(turn * 2.2 * dt, 0); idle = 0; }
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); input.x = s * y - c * x; input.z = c * y + s * x; return Math.hypot(x, y);
}

// ---- signs over heads ----
const bars = Array.from({ length: 4 }, () => { const n = document.createElement('div'); n.className = 'bar'; n.hidden = true; n.append(document.createElement('i')); $('labels').append(n); return n; });
const texts = Array.from({ length: 16 }, () => { const node = document.createElement('b'); node.hidden = true; $('labels').append(node); return { node, life: 0 }; }); let nextText = 0;
function float(at, text, color = '#fff') { const t = texts[nextText++ % texts.length]; Object.assign(t, { life: 0.9, at: [...at] }); t.node.textContent = text; t.node.style.color = color; }
function tell(text, seconds = 2) { $('message').textContent = text; $('message').hidden = false; told = seconds; }
let shown = {};
const set = (key, value, write) => { if (shown[key] !== value) { shown[key] = value; write(value); } };
function hud(dt) {
  const p = match.player, enemies = match.fighters.filter((f) => !f.player && !f.boss && !f.dead);
  set('hp', Math.ceil(p.hp), (v) => { const h = $('health'); h.firstElementChild.style.transform = `scaleX(${v / p.max})`; h.lastElementChild.textContent = `${v} / ${p.max}`; h.ariaValueNow = v; h.ariaValueMax = p.max; h.classList.toggle('low', v < p.max * 0.3); });
  set('charge', Math.round(p.thermo > 0 ? p.thermo * 10 : match.charge), (v) => { $('charge').firstElementChild.style.transform = `scaleX(${v / 100})`; $('charge').ariaValueNow = v; });
  set('ready', match.charge >= 100, (v) => { slots.ultimate.b.classList.toggle('ready', v); slots.ultimate.b.classList.toggle('wait', !v); $('charge').lastElementChild.textContent = v ? 'Ultimate ready' : 'Ultimate'; });
  set('won', bank, (v) => { $('won').textContent = v; });
  set('count', match.boss ? 'Boss' : `${Math.min(match.beaten, WAVES)} of ${WAVES} beaten`, (v) => { $('count').textContent = v; });
  if (match.boss) { $('boss').hidden = false; set('boss', Math.ceil(match.boss.hp), (v) => { const m = $('boss').lastElementChild; m.firstElementChild.style.transform = `scaleX(${v / match.boss.max})`; m.ariaValueNow = v; }); }
  for (const name in MOVES) { const left = Math.max(0, p.rest[name] || 0) / MOVES[name].rest; slots[name].fill.style.transform = `scaleY(${left.toFixed(2)})`; }
  set('held', p.char.carrying, (v) => { slots.grab.label.textContent = v ? 'Throw' : 'Pick up'; slots.grab.b.classList.toggle('ready', v); });
  bars.forEach((n, i) => { const f = enemies[i], at = f && view.project([f.char.pos[0], f.char.pos[1] + 3.5, f.char.pos[2]]); n.hidden = !at; if (at) { n.style.transform = `translate(${at[0]}px, ${at[1]}px)`; n.firstElementChild.style.transform = `scaleX(${f.hp / f.max})`; } });
  for (const t of texts) { t.life -= dt; if (t.life > 0) t.at[1] += dt * 1.5; const at = t.life > 0 && view.project(t.at); t.node.hidden = !at; if (at) { t.node.style.transform = `translate(${at[0]}px, ${at[1]}px) translate(-50%, -50%)`; t.node.style.opacity = Math.min(1, t.life * 2.5); } }
  if (told > 0) { told -= dt; if (told <= 0) $('message').hidden = true; }
}

// ---- what each thing that happens looks and sounds like ----
const near = (at) => Math.max(0, 1 - Math.hypot(at[0] - match.player.char.pos[0], at[2] - match.player.char.pos[2]) / 20);
const HAPPEN = {
  move: (e) => { if (e.name === 'tail') sound.play('tail'); }, snap: () => sound.play('snap'), beam: (e) => sound.play(e.big ? 'big' : 'beam'), charge: () => sound.play('charge'),
  hit: (e) => { float(e.at, e.damage, e.to.player ? '#ff9c8c' : e.by?.player ? '#fff' : '#ffd9a0'); sound.play('hit'); view.puff(e.at, { n: 5, color: [1, 0.86, 0.5], s: 0.25, grow: 0.7, life: 0.35, alpha: 0.8, out: 2 }); if (e.to.player) view.shake(e.damage / 90); else if (e.by?.player && e.damage > 15) view.shake(0.18); },
  slam: (e) => { sound.play('slam'); view.ring(e.at, e.r * 1.1, { color: e.who.boss ? '#ffb05a' : '#ffffff', time: 0.5 }); view.puff([e.at[0], e.at[1] + 0.2, e.at[2]], { n: 26, spread: e.r * 0.5, out: 3.2, rise: 0.7, s: 0.7, grow: 1.7 }); view.shake(0.4 * near(e.at) + (e.who.boss ? 0.1 : 0)); },
  shatter: (e) => { sound.play(e.block ? 'shatter' : 'thud', 0.09); view.burst(e.at, e.size, e.block ? (view.low ? 10 : 24) : 8, view.wallOf(e.id)); view.puff(e.at, { n: e.block ? 16 : 6, spread: e.size[0] * 0.5, s: 0.9, grow: 2, life: 1.4, out: 1.6 }); if (e.block) view.shake(0.22 * near(e.at)); },
  thud: (e) => { sound.play('thud', 0.12); view.puff(e.at, { n: e.big ? 7 : 3, spread: e.big ? 1.2 : 0.3, out: 1.5, rise: 0.5, s: 0.5 }); }, crash: (e) => { sound.play('slam', 0.15); view.puff(e.at, { n: 10, s: 0.6 }); view.shake(0.2); },
  fall: (e) => { view.puff(e.at, { n: 22, spread: e.who.wide, s: 0.9, grow: 1.8, life: 1.3, color: [0.85, 0.8, 0.7] }); if (e.who.boss) { sound.play('roar'); view.shake(0.5); } }, sparks: (e) => { bank += e.n; store.set('kaiju_gcells', bank); if (e.at) float([e.at[0], e.at[1] + 0.6, e.at[2]], `+${e.n} Sparks`, '#ffd24a'); sound.play('sparks'); },
  heal: (e) => float(e.at, '+5', '#8df47a'), warn: (e) => view.ring(e.at, e.r, { color: '#ff3d24', time: e.time, warn: true }), pulse: (e) => { sound.play('slam'); view.ring(e.at, e.r, { color: '#ff7a2f', time: 0.8 }); view.shake(0.15); },
  ultimate: (e) => { sound.play('roar'); tell(e.name === 'burning' ? 'Burning Breath!' : 'Thermo Pulse!', 1.2); }, throw: () => sound.play('tail'), grab: () => sound.play('pick'), empty: () => tell('Stand next to a car to pick it up', 1.4),
  wave: (e) => tell(e.n === 1 ? 'Three creatures are in the city' : `Wave ${e.n}`, 2.2), boss: (e) => { sound.play('roar'); view.shake(0.5); tell('Titan Mossback is here. Hide from its beam behind towers.', 4); if (cam) cam.setDistance(12); }, angry: () => { sound.play('roar'); view.shake(0.4); tell('The Titan is angry!', 2); },
  rebuilt: () => tell('Builders fixed the towers', 1.8), won: () => { sound.play('win'); tell('Victory!', 3); }, lost: () => { sound.play('lose'); tell('Knocked out', 3); },
};

function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(0.25, (now - (frame.last || now)) / 1000), dt = Math.min(real, 0.07); frame.last = now; if (document.hidden) return;
  if (mode === 'menu') {
    time += dt; const p = match.player.char, wide = innerWidth > 900, a = Math.PI + Math.sin(time * 0.25) * 0.55, side = wide ? -2.1 : 0, eye = [Math.sin(a) * 7.6, 2.7, Math.cos(a) * 7.6]; match.time = time;
    view.draw(match, dt, { time, eye, look: [side * Math.cos(a), 1.5, -side * Math.sin(a)], night: nightOf(), focus: p.pos }); return;
  }
  if (paused) { readPad(0); return; }
  const slow = match.state === 'fight' ? 1 : 0.45; time += dt * slow; view.pace(real);
  const going = readInput(dt); lag += dt * slow; let n = 0;
  while (lag >= STEP) { if (++n > 4) { lag = 0; break; } view.mark(match); match.step(STEP, input); input.jump = false; lag -= STEP; }
  for (const e of match.events.splice(0)) HAPPEN[e.type]?.(e);
  const p = match.player, a = Math.min(1, lag / STEP); for (const i of [0, 1, 2]) { const v = p.from[i] + (p.char.pos[i] - p.from[i]) * a; seen[i] = i === 1 && Math.abs(v - seen[1]) < 3 ? seen[1] + (v - seen[1]) * (1 - Math.exp(-14 * dt)) : v; }
  // Unless you are turning it yourself, the camera swings round to the nearest danger.
  idle += dt; const foes = match.fighters.filter((f) => !f.player && !f.dead), dist = (f) => Math.hypot(f.char.pos[0] - p.char.pos[0], f.char.pos[2] - p.char.pos[2]);
  if (choice.follow && idle > 1.1 && !drag && foes.length) { const t = foes.reduce((x, y) => (dist(x) < dist(y) ? x : y)), d = dist(t); if (d > 1.6) { const off = Math.atan2(t.char.pos[0] - p.char.pos[0], t.char.pos[2] - p.char.pos[2]) - cam.yaw, o = Math.atan2(Math.sin(off), Math.cos(off)); cam.yaw += Math.max(-1.9, Math.min(1.9, o * 1.8)) * dt * (Math.abs(o) < 0.12 ? 0.3 : 1) * (going ? 1 : 0.8); } }
  const c = cam.view(seen, { height: p.height, tall: p.height }, dt); if (c.eye[1] < 0.6) c.eye[1] = 0.6;
  view.draw(match, dt, { a, time, eye: c.eye, look: c.look, see: [match.chest(p), ...foes.filter((f) => dist(f) < 12).map((f) => match.chest(f))], night: nightOf(), focus: p.char.pos }); hud(dt);
  if (match.state !== 'fight') { over += real; if (over > 3 && mode === 'fight') finish(); }
}
function nightOf() { const s = match.level.sky, h = (s.time + (s.day ? match.time / s.day * 24 : 0)) % 24; return Math.min(1, Math.max(0, h < 12 ? (6.5 - h) / 1 : (h - 16.6) / 1.4)); }

showMenu(); stage(); $('loading').hidden = true; $('menu').hidden = false; requestAnimationFrame(frame);
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.arena = { get match() { return match; }, get cam() { return cam; }, view, begin, choice, get mode() { return mode; } };   // for the play test
