// Carnival Mini Games in 3D: joins the buttons, the games, the drawing and the sound.
import { createWorld, studioPage, toFile, validateScene } from './engine.mjs';
import { SKIES, buildFair } from './fair.mjs';
import { MODES, createGames } from './games.mjs';
import { createView } from './view.mjs';
import { createSound } from './sound.mjs';

const $ = (id) => document.getElementById(id), STEP = 1 / 60, canvas = $('view'), CONFETTI = ['#ffc44d', '#ff5a4d', '#4ca3ff', '#59b861', '#ffffff'];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches, low = touch || (navigator.hardwareConcurrency || 8) <= 4;
// Best scores are the ones the 2D carnival keeps, so they carry over both ways.
const KEYS = { ring: 'jack-ring-toss-best', wheel: 'carnival-wheel-best', sling: 'carnival-sling-best', strong: 'carnival-strong-best' };
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* full or private */ } } };
const sound = createSound(); let view, told = '';
const say = (words) => { if (words !== told) $('message').textContent = told = words; };

const HEAR = {
  best: (key) => store.set(KEYS[key], g.best[key]),
  ringed: ({ at, color, points }) => { sound.play('ringed'); view.spray(at, { n: points >= 25 ? 60 : 36, colors: [color, '#ffffff', '#ffe66b'], speed: 1.7, s: 0.035 }); const id = [...g.ring.hit].at(-1); view.hop(id); },
  clank: ({ power }) => sound.play('clank', power), thump: ({ power }) => sound.play('thump', power), down: ({ at }) => view.spray(at, { n: 6, colors: ['#ffe3a8'], speed: 1.1, s: 0.03, life: 0.6 }),
  prize: (p) => { sound.play(p.points >= 50 ? 'cheer' : p.points ? 'prize' : 'end'); if (p.points) view.spray([0, 3.9, -0.9], { n: p.points >= 50 ? 160 : 50, colors: [p.color, ...CONFETTI], speed: 2.6, s: 0.05, life: 2 }); },
  cheer: ({ at }) => { sound.play('cheer'); view.spray(at, { n: 180, colors: CONFETTI, speed: 3, s: 0.05, life: 2.2 }); },
  strike: ({ power }) => { sound.play('strike', 0.4 + power / 170); view.shake(power / 2200); view.spray([6.5, 0.4, -0.2], { n: 18, colors: ['#ffe45e', '#ffffff'], speed: 1.8, s: 0.035, life: 0.5 }); },
  bell: () => { sound.play('bell'); view.spray([6.5, 5.5, -1.3], { n: 170, colors: CONFETTI, speed: 3.2, s: 0.06, life: 2.4 }); },
  firework: ({ at, color }) => { sound.play('firework', 1, 0.3); if (onboard) at = [at[0], at[1] - 2, 30];   // where you are looking
    view.spray(at, { n: 110, colors: [color, color, '#ffffff'], speed: 9, s: 0.34, life: 2.1, fall: 2.2, up: 0, drag: 1.5 }); },
};
const g = createGames({ createWorld, validateScene }, { best: Object.fromEntries(Object.entries(KEYS).map(([k, key]) => [k, Number(store.get(key)) || 0])), say, on: (what, data) => { if (HEAR[what]) HEAR[what](data); else sound.play(what); } });
try { view = createView(canvas, g, { low, calm }); } catch (error) { console.error(error); $('loading').innerHTML = 'This browser can’t show 3D graphics. <a href="index.html">Play the 2D original</a>'; throw error; }

// ---- what the screen says ----
const NAMES = { home: 'Carnival Mini Games', ring: 'Ring Toss', wheel: 'Prize Wheel', sling: 'Ball Slingshot', strong: 'Strongman Hammer', ferris: 'Starlight Ferris Wheel', elephant: 'Flying Elephant Ride' };
let onboard = !calm; const metres = (y) => `${Math.max(0, Math.round(y))} m`;
function facts() {
  const { ring: r, wheel: w, sling: s, strong: h, ferris: f, elephant: e } = g;
  switch (g.mode) {
    case 'ring': return [['Score', r.score], ['Rings', r.left], ['Round', r.round], ['Best', g.best.ring]];
    case 'wheel': return [['Credits', w.credits], ['Spins', w.spins], ['Prize', w.last], ['Best', g.best.wheel]];
    case 'sling': return [['Score', s.score], ['Balls', s.left], ['Cans', g.standing()], ['Best', g.best.sling]];
    case 'strong': return [['Score', h.score], ['Swings', h.left], ['Combo', `×${h.combo}`], ['Best', g.best.strong]];
    case 'ferris': return [['Ride', f.stopping ? 'Stopping' : f.riding ? 'Moving' : 'Ready'], ['Trips', f.rides], ['Height', metres(g.carAt(0)[1] - 2.5)]];
    case 'elephant': return [['Ride', e.riding ? 'Flying' : 'Ready'], ['Trips', e.rides], ['Elephant', e.chosen + 1], ['Height', metres(g.elephantAt(e.chosen).pos[1] - 1.15)]];
    default: return [['Rings', g.best.ring], ['Wheel', g.best.wheel], ['Cans', g.best.sling], ['Hammer', g.best.strong]];
  }
}
function buttons() {
  switch (g.mode) {
    case 'ring': return ['New Round', `Helper: ${g.helper ? 'On' : 'Off'}`]; case 'sling': return ['Reset Cans', `Helper: ${g.helper ? 'On' : 'Off'}`]; case 'wheel': return ['Spin Wheel', 'Reset Wheel'];
    case 'strong': return [g.strong.left || g.strong.swing ? 'Swing Hammer' : 'Play Again', 'Reset']; case 'ferris': return [g.ferris.riding && !g.ferris.stopping ? 'Stop Ride' : 'Ride Ferris Wheel', `Fireworks: ${g.ferris.fireworks ? 'On' : 'Off'}`]; case 'elephant': return [g.elephant.riding ? 'Stop Ride' : 'Ride Elephants', 'Choose Elephant'];
    default: return ['Step Right Up', ''];
  }
}
const pills = [...document.querySelectorAll('#facts > div')], set = (el, words) => { if (el.textContent !== String(words)) el.textContent = words; };
function show() {
  const list = facts(), [main, second] = buttons(); set($('title'), NAMES[g.mode]); $('credit').hidden = g.mode !== 'home'; set($('facts-name'), g.mode === 'home' ? 'Best scores' : 'Score');
  pills.forEach((p, i) => { p.hidden = !list[i]; if (list[i]) { set(p.children[0], list[i][0]); set(p.children[1], list[i][1]); } }); set($('main'), main); set($('second'), second); $('second').hidden = !second;
  const rides = g.mode === 'ferris' || g.mode === 'elephant'; $('seat').hidden = !rides; set($('seat'), onboard ? 'View: On board' : 'View: From the ground'); $('levers').hidden = !(g.mode === 'elephant' && g.elephant.riding); $('throw').hidden = !(g.aimed() && byKey);
  for (const b of document.querySelectorAll('[data-game]')) b.setAttribute('aria-pressed', String(b.dataset.game === g.mode)); set($('sound'), `Sound: ${sound.muted ? 'Off' : 'On'}`); $('sound').setAttribute('aria-pressed', String(!sound.muted)); set($('sky'), `Sky: ${{ dusk: 'Dusk', night: 'Night', day: 'Day' }[view.sky]}`);
}
const measure = () => { view.inset = { top: $('top').getBoundingClientRect().bottom, bottom: innerHeight - $('bottom').getBoundingClientRect().top }; };
let byKey = false;
function go(mode) { if (mode === g.mode) return; sound.play('tap'); drag = null; byKey = false; g.go(mode); try { history.replaceState(null, '', mode === 'home' ? location.pathname : `#${mode}`); } catch { /* file: */ } show(); measure(); }
function setSky(name) { view.sky = name; store.set('carnival-sky', name); show(); }

for (const b of document.querySelectorAll('[data-game]')) b.onclick = () => go(b.dataset.game);
$('main').onclick = () => { if (g.mode === 'home') go('ring'); else g.main(); show(); }; $('second').onclick = () => { g.second(); show(); }; $('seat').onclick = () => { onboard = !onboard; show(); };
$('sound').onclick = () => { sound.muted = !sound.muted; show(); }; $('sky').onclick = () => { const all = Object.keys(SKIES); setSky(all[(all.indexOf(view.sky) + 1) % all.length]); }; $('throw').onclick = () => { byKey = false; g.throw(); show(); };
$('studio').href = studioPage; $('take').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([toFile(validateScene(buildFair(view.sky)))], { type: 'application/json' })); a.download = 'carnival-mini-games.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); };
for (const [id, way] of [['up', 1], ['down', -1]]) { const b = $(id), stop = () => { if (g.elephant.lever === way) g.elephant.lever = 0; }; b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); g.elephant.lever = way; }; b.onpointerup = b.onpointercancel = b.onblur = stop; b.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); g.elephant.lever = way; } }; b.onkeyup = stop; b.oncontextmenu = (e) => e.preventDefault(); }

// ---- pulling back, flinging the wheel, looking round ----
let drag = null; const angle = (e) => { const [x, y] = view.wheelCentre(); return Math.atan2(e.clientY - y, e.clientX - x); };
canvas.onpointerdown = (e) => {
  if (drag || e.button) return; const kind = g.canThrow() ? 'aim' : g.mode === 'wheel' && g.grabWheel() ? 'wheel' : g.mode === 'strong' ? 'swing' : ['ferris', 'elephant'].includes(g.mode) && onboard ? 'look' : null; if (!kind) return;
  if (kind === 'swing') { g.main(); return; } canvas.setPointerCapture(e.pointerId); drag = { id: e.pointerId, kind, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, a: angle(e), speed: 0, at: e.timeStamp }; byKey = false;
};
canvas.onpointermove = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (drag.kind === 'aim') {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, far = Math.hypot(dx, dy) / Math.min(300, Math.min(innerWidth, innerHeight) * 0.45); if (far < 0.08) { g.dropAim(); return; }
    const s = dy >= 0 ? -1 : 1; g.setAim(Math.atan2(dx * s, Math.max(20, Math.abs(dy))) * 0.45, far);   // pull back to throw forward, or push forward
  } else if (drag.kind === 'wheel') { const a = angle(e), by = Math.atan2(Math.sin(a - drag.a), Math.cos(a - drag.a)), dt = Math.max(1, e.timeStamp - drag.at) / 1000; g.turnWheel(by); drag.speed = drag.speed * 0.6 + by / dt * 0.4; Object.assign(drag, { a, at: e.timeStamp }); }
  else { view.lookRound((drag.px - e.clientX) * 0.005 * -1, (e.clientY - drag.py) * 0.004); drag.px = e.clientX; drag.py = e.clientY; }
};
canvas.onpointerup = (e) => { if (!drag || e.pointerId !== drag.id) return; const { kind, speed, at } = drag; drag = null; if (kind === 'aim' && g.aimed()) g.throw(); if (kind === 'wheel') g.letGo(e.timeStamp - at > 120 ? 0 : speed); show(); };
canvas.onpointercancel = canvas.onlostpointercapture = (e) => { if (!drag || e.pointerId !== drag.id) return; if (drag.kind === 'aim') g.dropAim(); if (drag.kind === 'wheel') g.letGo(0); drag = null; };

// ---- keys ----
const down = new Set(), ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const key = e.key.length === 1 ? e.key.toLowerCase() : e.key, onButton = e.target instanceof HTMLElement && e.target.closest('button, a, summary');
  if (key >= '1' && key <= '6') go(MODES[key - 1]); else if (key === '0' || key === 'Escape') go('home'); else if (key === 'm') $('sound').click(); else if (key === 'h') $('second').click(); else if (key === 'n' && (g.mode === 'ring' || g.mode === 'sling')) $('main').click(); else if (key === 'v') $('seat').click();
  else if (ARROWS[key]) { down.add(key); if (g.canThrow()) byKey = true; } else if ((key === ' ' || key === 'Enter') && !onButton) { if (e.repeat) { e.preventDefault(); return; } if (g.canThrow()) { byKey = false; g.throw(); } else $('main').click(); } else return;
  e.preventDefault(); show();
});
addEventListener('keyup', (e) => down.delete(e.key)); addEventListener('blur', () => { down.clear(); g.elephant.lever = 0; });
function keys(dt) {
  let x = 0, y = 0; for (const k of down) { x += ARROWS[k][0]; y += ARROWS[k][1]; } if (g.mode === 'elephant' && (x || y || keys.held)) { g.elephant.lever = y; keys.held = !!y; }
  if (!x && !y) return; if (g.canThrow()) g.nudge(x * 0.22 * dt, y * 0.32 * dt); else if (onboard && (g.mode === 'ferris' || (g.mode === 'elephant' && x))) view.lookRound(x * 1.2 * dt, g.mode === 'ferris' ? y * 0.8 * dt : 0);
}

let then = 0, lag = 0, clock = 0, showAt = 0;
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(0.25, (now - (then || now)) / 1000), dt = Math.min(real, 0.07); then = now; if (document.hidden) return;
  clock += dt; lag += dt; keys(dt); while (lag >= STEP) { g.step(STEP); lag -= STEP; } sound.organ((g.mode === 'ferris' && g.ferris.riding) || (g.mode === 'elephant' && g.elephant.riding)); view.draw(dt, clock, { a: lag / STEP, onboard: onboard && (g.mode === 'ferris' ? g.ferris.riding : g.elephant.riding) }); view.pace(real); if (now - showAt > 100) { showAt = now; show(); }
}
const first = location.hash.slice(1), hour = store.get('carnival-sky'); if (SKIES[hour]) view.sky = hour; if (MODES.includes(first)) g.go(first);
$('loading').hidden = true; for (const id of ['top', 'bottom']) $(id).hidden = false; show(); measure(); new ResizeObserver(measure).observe($('bottom')); addEventListener('resize', measure); requestAnimationFrame(frame);
if (location.hostname === 'localhost') window.carnival = { games: g, view };   // for the page check in tests/pages
