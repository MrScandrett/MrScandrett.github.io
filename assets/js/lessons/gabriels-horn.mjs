// Gabriel's Horn lesson: the 3D horn, the paint-coat drawing, the long-horn bar and the power dial.
// All numbers come from horn-math.mjs.
import * as H from './horn-math.mjs';

const $ = (s) => document.querySelector(s);
const SimKit = window.SimKit;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const num = (v, d = 2) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const sig = (v) => Number(v.toPrecision(3)).toLocaleString('en-US', { maximumFractionDigits: 6 });
const press = (group, on) => group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === on)));

/** Ink and the two teaching colours, as the current theme shows them. */
function inks(el) {
  const s = getComputedStyle(el);
  return { ink: s.color, vol: s.getPropertyValue('--gh-vol').trim(), area: s.getPropertyValue('--gh-area').trim() };
}
const plots = [];
function plot(canvas, draw) {
  const kit = SimKit.canvas2d(canvas, { onResize: () => queueMicrotask(redraw) });
  function redraw() { kit.ctx.clearRect(0, 0, kit.width, kit.height); draw(kit.ctx, kit.width, kit.height, inks(canvas.parentElement)); }
  plots.push(redraw);
  return redraw;
}
SimKit.theme.onChange(() => setTimeout(() => plots.forEach((d) => d()), 60));

/* Volume and wall area against length. Each step across is ten times longer. */
function drawRace(c, w, h, k, { p, decades, yMax, b }) {
  const L = 38, R = 14, T = 16, B = 40, X = (d) => L + (w - L - R) * d / decades, Y = (v) => h - B - (h - T - B) * v / yMax;
  c.font = '13px system-ui, sans-serif'; c.lineWidth = 1; c.fillStyle = c.strokeStyle = k.ink;
  c.textAlign = 'center';
  for (let d = 0; d <= decades; d++) {
    c.globalAlpha = 0.16; c.beginPath(); c.moveTo(X(d), T); c.lineTo(X(d), h - B); c.stroke(); c.globalAlpha = 1;
    if (decades <= 3 || d % 2 === 0) c.fillText((10 ** d).toLocaleString('en-US'), Math.min(X(d), w - R - 22), h - B + 17);
  }
  c.fillText('length: the horn ends at x =', L + (w - L - R) / 2, h - 7);
  c.textAlign = 'right';
  for (let v = 0; v <= yMax; v += 10) {
    c.globalAlpha = 0.16; c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(w - R, Y(v)); c.stroke(); c.globalAlpha = 1;
    c.fillText(v, L - 7, Y(v) + 4);
  }
  c.save(); c.beginPath(); c.rect(L, T, w - L - R, h - T - B); c.clip();
  for (const [f, colour, dash] of [[H.area, k.area, []], [H.volume, k.vol, [9, 4]]]) {
    c.strokeStyle = colour; c.lineWidth = 3; c.setLineDash(dash); c.beginPath();
    for (let i = 0; i <= 120; i++) c.lineTo(X(decades * i / 120), Y(f(10 ** (decades * i / 120), p)));
    c.stroke();
  }
  c.setLineDash([]); c.restore();
  if (b) for (const [f, colour] of [[H.area, k.area], [H.volume, k.vol]]) {
    c.fillStyle = colour; c.beginPath(); c.arc(X(Math.log10(b)), Y(f(b, p)), 6, 0, 7); c.fill();
  }
  c.textAlign = 'left'; c.font = '600 14px system-ui, sans-serif';
  c.fillStyle = k.area; c.fillText('— Wall area', L + 10, T + 14);
  c.fillStyle = k.vol; c.fillText('- - Volume', L + 10, T + 33);
}

/* ── Lab 1: stretch the horn ─────────────────────────────────────── */
const horn = { b: 4, look: 'wall', view: 'mouth' };
const slider = $('#gh-length');
const redrawRace = plot($('#gh-race'), (c, w, h, k) => drawRace(c, w, h, k, { p: 1, decades: 3, yMax: 50, b: horn.b }));
let scene3d = null;

function showHorn() {
  const { b, view } = horn, v = H.volume(b);
  $('#gh-b').textContent = sig(b);
  slider.setAttribute('aria-valuetext', `Horn ends at x = ${sig(b)}`);
  $('#gh-v').textContent = num(v, 3);
  $('#gh-full').textContent = `${num(100 * v / Math.PI, 1)}%`;
  $('#gh-a').textContent = num(H.area(b));
  $('#gh-r').textContent = sig(1 / b);
  $('#gh-hud').textContent = view === 'tip'
    ? `At the tip, x = ${sig(b)}. Zoomed in ${sig(b)}×, because the horn is only ${sig(2 / b)} wide here.`
    : b > 20 ? `This horn runs off the screen to x = ${sig(b)}. Press “Fly to the tip” to see its end.` : `The whole horn, from x = 1 to x = ${sig(b)}. Drag to turn it.`;
  redrawRace();
  scene3d?.update();
}

async function buildScene() {
  const [{ THREE, OrbitControls }, { createScene }] = await Promise.all([import('../../vendor/three-bundle.min.js'), import('../sim-kit-three.mjs')]);
  const canvas = $('#gh-canvas');
  const { renderer, scene, camera, syncSize } = createScene(canvas, { THREE, fov: 34, near: 0.01, far: 5000, clearColor: 0x0c1424, preserveDrawingBuffer: true });
  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x30384c, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  scene.add(sun, sun.target);
  const brass = new THREE.MeshStandardMaterial({ color: 0xf0903e, roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide });
  const paint = new THREE.MeshStandardMaterial({ color: 0x3f8cf0, roughness: 0.5, side: THREE.DoubleSide });
  const discs = [paint, new THREE.MeshStandardMaterial({ color: 0xa9d0ff, roughness: 0.5, side: THREE.DoubleSide })];
  const group = new THREE.Group();
  scene.add(group);
  const controls = new OrbitControls(camera, canvas);
  controls.enableZoom = controls.enablePan = false;      // the page still scrolls over the horn
  canvas.style.touchAction = 'pan-y';

  // x runs along the horn. Geometry is built relative to `from` so the thousandth-wide tip keeps its precision.
  function surface(b, from, { turn = 2 * Math.PI, start = 0, shrink = 1, x0 = 1, x1 = b } = {}) {
    const rings = 180, sides = 72, pos = [], nor = [], idx = [];
    for (let i = 0; i <= rings; i++) {
      const x = x0 * (x1 / x0) ** (i / rings), r = shrink / x, slope = shrink / (x * x), len = Math.hypot(1, slope);
      for (let j = 0; j <= sides; j++) {
        const a = start + turn * j / sides, cy = Math.cos(a), sz = Math.sin(a);
        pos.push(x - from, r * cy, r * sz); nor.push(slope / len, cy / len, sz / len);
        if (i < rings && j < sides) { const n = i * (sides + 1) + j, m = n + sides + 1; idx.push(n, n + 1, m, m, n + 1, m + 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }
  function cap(x, from, r, material) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72), material);
    m.rotation.y = -Math.PI / 2; m.position.x = x - from;
    group.add(m);
  }

  function rebuild() {
    for (const m of group.children) m.geometry.dispose();
    group.clear();
    const { b, look, view } = horn, from = view === 'tip' ? b : 1;
    if (look === 'discs') {
      // Each disc is as wide as the curve at its middle; discs keep the same shape at the tip.
      const step = view === 'tip' ? 0.35 / b : 0.35, first = view === 'tip' ? Math.max(1, b - 60 * step) : 1, last = Math.min(b, first + 170 * step);
      for (let x = first, i = 0; x < last - step * 0.01; x += step, i++) {
        const w = Math.min(step, last - x), r = 1 / (x + w / 2);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 48), discs[i % 2]);
        m.rotation.z = Math.PI / 2; m.position.x = x + w / 2 - from;
        group.add(m);
      }
    } else if (look === 'paint') {
      // A window in the wall, with a whole band of brass left at the mouth and at the tip.
      const bell = b ** 0.22, lip = b - Math.min(0.5 / b, (b - 1) * 0.12);
      group.add(new THREE.Mesh(surface(b, from, { x1: bell }), brass));
      group.add(new THREE.Mesh(surface(b, from, { x0: bell, x1: lip, turn: Math.PI, start: Math.PI * 0.95 }), brass));
      group.add(new THREE.Mesh(surface(b, from, { x0: lip }), brass));
      group.add(new THREE.Mesh(surface(b, from, { shrink: 0.97 }), paint));
      cap(1, from, 0.97, paint); cap(b, from, 0.97 / b, paint);
    } else group.add(new THREE.Mesh(surface(b, from), brass));
  }

  let lastFrame = '';
  function frame() {
    const { b, view } = horn, aspect = camera.aspect || 1.6;
    camera.near = 0.01; camera.far = 5000; camera.updateProjectionMatrix();
    if (view === 'tip') {
      const r = 1 / b;
      controls.target.set(-1.2 * r, 0, 0);
      camera.position.set(4.6 * r, 2.4 * r, 6.5 * r).multiplyScalar(Math.max(1, 1.3 / aspect)).add(controls.target);
    } else {
      // Back away until the mouth and the far end (or as much of it as we show) are inside the picture.
      const seen = Math.min(b, 20) - 1, away = new THREE.Vector3(-0.55, 0.36, 0.9).normalize(), v = new THREE.Vector3();
      const edge = [[0, 1], [seen, 1 / (seen + 1)]].flatMap(([x, r]) => [[x, r, 0], [x, -r, 0], [x, 0, r], [x, 0, -r]]);
      controls.target.set(seen / 2, -0.2, 0);
      for (let d = 3; d < 200; d *= 1.06) {
        camera.position.copy(away).multiplyScalar(d).add(controls.target);
        camera.lookAt(controls.target); camera.updateMatrixWorld();
        if (edge.every((p) => { v.set(...p).applyMatrix4(camera.matrixWorldInverse); if (v.z > -0.5) return false; v.applyMatrix4(camera.projectionMatrix); return Math.abs(v.x) < 0.9 && v.y < 0.85 && v.y > -0.62; })) break;
      }
    }
    const d = camera.position.distanceTo(controls.target);
    camera.near = d / 200; camera.far = d * 400 + 40; camera.updateProjectionMatrix();
    controls.update();
  }
  function render() {
    sun.position.copy(camera.position); sun.position.y += camera.position.distanceTo(controls.target); sun.target.position.copy(controls.target);
    renderer.render(scene, camera);
  }
  controls.addEventListener('change', render);
  const refit = () => { if (syncSize()) { frame(); render(); } };
  new ResizeObserver(refit).observe(canvas);
  return {
    update() {
      syncSize(); rebuild();
      const key = `${horn.view}:${horn.view === 'tip' ? horn.b : Math.min(horn.b, 20)}`;
      if (key !== lastFrame) { lastFrame = key; frame(); }
      render();
    },
  };
}

function setLength(b) { horn.b = b; slider.value = Math.log10(b); showHorn(); }
const loop = SimKit.loop(tick, { el: SimKit.stage($('#gh-canvas')) });
loop.pause();
let flying = null;
const stretch = $('#gh-stretch');
function stopStretch() { flying = null; loop.pause(); stretch.textContent = '▶ Stretch it'; }
function tick(dt) {
  if (!flying) return;
  flying.d = Math.min(3, flying.d + Math.min(dt, 0.05) * 0.4);
  setLength(10 ** flying.d);
  if (flying.d >= 3) stopStretch();
}
stretch.addEventListener('click', () => {
  if (flying) return stopStretch();
  if (still.matches) return setLength(1000);
  flying = { d: horn.b >= 999 ? Math.log10(1.5) : Math.log10(horn.b) };
  stretch.textContent = '■ Stop'; loop.resume();
});
slider.addEventListener('input', () => { stopStretch(); horn.b = 10 ** Number(slider.value); showHorn(); });
for (const key of ['look', 'view']) {
  const group = $(`#gh-${key}`);
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    horn[key] = btn.value; press(group, btn); showHorn();
  });
}
showHorn();
buildScene().then((s) => { scene3d = s; showHorn(); }).catch(() => {
  $('#gh-hud').textContent = 'This browser can’t draw the 3D horn. The numbers and the graph below still work.';
});

/* ── Lab 2: a coat of paint ──────────────────────────────────────── */
const coat = { t: 0.2, side: 'in' };
const COAT_END = 12;
const redrawCoat = plot($('#gh-coat'), (c, w, h, k) => {
  const L = 14, R = 14, mid = h / 2 - 8, sx = (w - L - R) / (COAT_END - 1), sy = Math.min((h - 70) / 3.1, 90);
  const X = (x) => L + (x - 1) * sx, { t, side } = coat;
  const band = (outer, inner, colour) => {
    c.fillStyle = colour;
    for (const s of [-1, 1]) {
      c.beginPath();
      for (let x = 1; x <= COAT_END + 0.01; x += 0.05) c.lineTo(X(x), mid - s * outer(x) * sy);
      for (let x = COAT_END; x >= 0.99; x -= 0.05) c.lineTo(X(x), mid - s * inner(x) * sy);
      c.fill();
    }
  };
  if (side === 'in') band((x) => 1 / x, (x) => Math.max(0, 1 / x - t), k.vol);
  else band((x) => 1 / x + t, (x) => 1 / x, k.vol);
  c.strokeStyle = k.area; c.lineWidth = 2.5;
  for (const s of [-1, 1]) { c.beginPath(); for (let x = 1; x <= COAT_END; x += 0.05) c.lineTo(X(x), mid - s * sy / x); c.stroke(); }
  c.fillStyle = c.strokeStyle = k.ink; c.font = '13px system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 1;
  for (let x = 1; x <= COAT_END; x++) if (w > 480 || x % 3 === 0 || x === 1) c.fillText(x, X(x) + (x === 1 ? 4 : x === COAT_END ? -6 : 0), h - 9);
  if (side === 'in' && 1 / t < COAT_END) {
    const x = X(1 / t); c.setLineDash([5, 4]); c.beginPath(); c.moveTo(x, 34); c.lineTo(x, h - 24); c.stroke(); c.setLineDash([]);
    const text = `Full from x = ${sig(1 / t)}`, half = c.measureText(text).width / 2 + 4;
    c.fillText(text, Math.min(w - half, Math.max(half, x)), 24);
  }
});
function showCoat() {
  const { t, side } = coat, inside = side === 'in';
  $('#gh-t').textContent = num(t);
  $('#gh-coat-1').textContent = num(inside ? H.insideCoat(t, 1e3) : H.outsideCoat(t, 1e3));
  $('#gh-coat-2').textContent = num(inside ? H.insideCoat(t, 1e6) : H.outsideCoat(t, 1e6));
  $('#gh-coat-3').textContent = inside ? num(H.insideCoatLimit(t)) : 'No limit';
  $('#gh-coat-say').textContent = inside
    ? `Past x = ${sig(1 / t)} the horn is narrower than the coat, so the paint just fills it. The coat has to get thinner and thinner as the horn does, and that is why a finite amount is enough.`
    : 'Outside, nothing squeezes the coat. It stays this thick forever, so every extra unit of horn needs more paint and the total never settles.';
  redrawCoat();
}
$('#gh-thick').addEventListener('input', (e) => { coat.t = Number(e.target.value); showCoat(); });
$('#gh-side').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { coat.side = b.value; press(e.currentTarget, b); showCoat(); } });
showCoat();

/* ── Lab 3: a horn as long as… ───────────────────────────────────── */
$('#gh-places').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { press(e.currentTarget, b); showPlace(b); } });
function showPlace(btn) {
  const b = Number(btn.value), a = H.area(b), share = a / H.COURT_M2;
  $('#gh-far-a').textContent = `${num(a, 1)} m²`;
  $('#gh-far-v').textContent = `${Math.PI - H.volume(b) < 0.0001 ? 'just under ' : ''}${num(H.volume(b), 4)} m³`;
  $('#gh-bar').style.width = `${100 * share}%`;
  $('#gh-far-say').textContent = `${btn.textContent.trim()}: the wall would cover ${num(100 * share, 0)}% of a basketball court.`;
}
showPlace($('#gh-places [aria-pressed="true"]'));

/* ── Lab 4: change the power ─────────────────────────────────────── */
let power = 1;
const redrawPower = plot($('#gh-power'), (c, w, h, k) => drawRace(c, w, h, k, { p: power, decades: 6, yMax: 50 }));
function showPower() {
  const v = power > 0.5, a = H.areaIsFinite(power);
  $('#gh-p').textContent = num(power);
  $('#gh-p-v').textContent = v ? `Finite: ${num(H.volumeLimit(power))}` : 'Infinite';
  $('#gh-p-a').textContent = a ? 'Finite' : 'Infinite';
  $('#gh-p-say').textContent = a ? 'It narrows so fast that both totals settle. No paradox here.'
    : v ? 'A paradox horn: you could fill it, but its wall never ends.' : 'It narrows too slowly. Now even the volume grows without limit.';
  redrawPower();
}
$('#gh-power-slider').addEventListener('input', (e) => { power = Number(e.target.value); showPower(); });
showPower();

/* ── Check yourself ──────────────────────────────────────────────── */
for (const q of document.querySelectorAll('.gh-q')) q.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  press(q, b);
  q.querySelector('output').textContent = `${b.hasAttribute('data-right') ? '✓ Yes.' : '✗ Not quite.'} ${b.dataset.say}`;
});
