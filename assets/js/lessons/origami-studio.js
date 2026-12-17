import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import {
  sheet,
  foldPanels,
  commit,
  validFold,
  rotate,
  flipPanels,
  creasePanels,
  extractCreasePattern
} from './origami/paper.mjs';

const $ = id => document.getElementById(`og-${id}`), canvas = $('paper-canvas');
const KEY = 'origami-paper-studio-v2';
let setup;
try { setup = createScene(canvas, { THREE, clearColor: 0x173c3b, preserveDrawingBuffer: true }); }
catch { $('fold-status').textContent = '3D graphics are unavailable. Enable WebGL and reload to use Paper Studio.'; }

if (setup) {
  const { scene, camera, renderer, syncSize } = setup;
  camera.up.set(0, 0, 1); camera.position.set(0, -.01, 29); camera.lookAt(0, 0, 0);
  const controls = new OrbitControls(camera, canvas);
  controls.enableRotate = false; controls.enablePan = false; controls.minDistance = 12; controls.maxDistance = 65; controls.target.set(0, 0, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x54736c, 2.5));
  const light = new THREE.DirectionalLight(0xfff4de, 3); light.position.set(-8, -10, 20); scene.add(light);
  const grid = new THREE.GridHelper(250, 200, 0x416963, 0x294e49); grid.rotation.x = Math.PI / 2; grid.position.z = -.65; scene.add(grid);
  const group = new THREE.Group(); scene.add(group);
  const snapMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.36, 24),
    new THREE.MeshBasicMaterial({ color: 0x8ee9e0, transparent: true, opacity: 0.9, depthTest: false })
  );
  snapMarker.visible = false;
  snapMarker.renderOrder = 12;
  scene.add(snapMarker);

  let steps = [], cursor = 0, panels = sheet(), pending = null, angle = 0, side = 1, top = true, animation = null, drag = null, showCp = false;

  const recipes = {
    book: [{ a: [0, -7.5], b: [0, 7.5], side: 1, direction: 'valley', layers: 'all', name: 'Match the left edge to the right edge.' }],
    kite: [
      { a: [7.5, 7.5], b: [-7.5, 1.2867965644], side: -1, direction: 'valley', layers: 'all', name: 'Bring the top edge onto the diagonal center line.' },
      { a: [7.5, 7.5], b: [1.2867965644, -7.5], side: 1, direction: 'valley', layers: 'all', name: 'Bring the right edge onto the same center line.' }
    ],
    accordion: [
      { a: [-3.75, -7.5], b: [-3.75, 7.5], side: 1, direction: 'valley', layers: 'all', name: 'Valley fold the left quarter to the first grid line.' },
      { a: [0, -7.5], b: [0, 7.5], side: 1, direction: 'mountain', layers: 'all', name: 'Mountain fold the stack backward across the middle.' },
      { a: [3.75, -7.5], b: [3.75, 7.5], side: 1, direction: 'valley', layers: 'all', name: 'Valley fold the stack forward at the last quarter line.' }
    ],
    bookmark: [
      { a: [-7.5, 7.5], b: [7.5, -7.5], side: -1, direction: 'valley', layers: 'all', name: 'Fold the bottom-left corner up to meet the top-right corner.' },
      { a: [0, 7.5], b: [7.5, 0], side: 1, direction: 'valley', layers: 'top', name: 'Fold the top layer of the apex down to the center edge to make a pocket.' },
      { a: [0, -7.5], b: [0, 7.5], side: 1, direction: 'valley', layers: 'all', name: 'Fold the left corner over to meet the apex.' },
      { a: [-7.5, 0], b: [7.5, 0], side: -1, direction: 'valley', layers: 'all', name: 'Fold the bottom corner up to finish the corner bookmark.' }
    ],
    fox: [
      { a: [-7.5, 7.5], b: [7.5, -7.5], side: -1, direction: 'valley', layers: 'all', name: 'Fold the bottom-left corner up to form a triangle.' },
      { a: [0, 0], b: [-1.5, 7.5], side: -1, direction: 'valley', layers: 'all', name: 'Fold the left corner diagonally upward to form the left ear.' },
      { a: [0, 0], b: [7.5, -1.5], side: -1, direction: 'valley', layers: 'all', name: 'Fold the right corner diagonally upward to form the right ear.' },
      { type: 'flip', name: 'Flip paper over to see the fox face!' }
    ]
  };

  const status = t => ($('fold-status').textContent = t);
  const FIRST = { a: [-7.5, 7.5], b: [7.5, -7.5], side: -1, direction: 'valley', layers: 'all', name: 'Diagonal fold · corner to corner' };
  const CORNER = [-7.5, -7.5], TARGET = [7.5, 7.5];
  let guide = false, cornerDrag = null, pulseRing = null;

  function startGuide() {
    stop(); steps = []; cursor = 0; panels = sheet(); guide = true; view(true); pending = { ...FIRST }; angle = 0;
    $('first').hidden = false;
    $('first-text').textContent = 'Drag the glowing corner onto the ring.';
    status('First fold: press the glowing corner and drag it onto the ring in the opposite corner.');
    $('real-help').textContent = 'With real paper: lift the bottom-left corner, lay it exactly on the top-right corner, then press the crease from the middle outward.';
    draw();
  }
  function endGuide() { guide = false; cornerDrag = null; $('first').hidden = true; try { localStorage.setItem(KEY + ':first-done', '1'); } catch {} }
  function finishGuide() { angle = 180; keep(); }
  const guideDone = () => status('You made a triangle: a diagonal valley fold. The crease runs corner to corner. Next, try Guided folds → Kite base, or pick any crease.');
  function guideProgress(p) {
    const vx = TARGET[0] - CORNER[0], vy = TARGET[1] - CORNER[1];
    return Math.max(0, Math.min(1, ((p[0] - CORNER[0]) * vx + (p[1] - CORNER[1]) * vy) / (vx * vx + vy * vy)));
  }
  function stop() { animation = null; $('replay').textContent = '▶ Replay my folds'; $('preview').textContent = '▶ Preview fold'; }

  function apply(source, f, a = 180, flat = false) {
    if (f.type === 'flip') return (flat || a >= 90) ? flipPanels(source) : source;
    if (f.type === 'crease') {
      if (f.layers !== 'top') return flat ? creasePanels(source, f) : foldPanels(source, f, a);
      const rest = source.slice(0, -1), last = source.slice(-1);
      return [...rest, ...(flat ? creasePanels(last, f) : foldPanels(last, f, a))];
    }
    if (f.layers !== 'top') return flat ? commit(source, f) : foldPanels(source, f, a);
    const rest = source.slice(0, -1), last = source.slice(-1);
    return [...rest, ...(flat ? commit(last, f) : foldPanels(last, f, a))];
  }

  function rebuild() { panels = sheet(); for (const f of steps.slice(0, cursor)) panels = apply(panels, f, 180, true); }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ version: 2, steps, cursor, color: $('color').value }));
      $('saved').textContent = 'Saved on this device';
    } catch {
      $('saved').textContent = 'Use Save project to keep your work';
    }
  }
  function clearGroup() {
    pulseRing = null;
    for (const child of [...group.children]) {
      group.remove(child);
      child.geometry?.dispose();
      child.material?.dispose();
    }
  }

  function renderCpOverlay() {
    const overlay = $('cp-overlay');
    if (!overlay) return;
    if (!showCp) { overlay.hidden = true; return; }
    overlay.hidden = false;
    const cp = extractCreasePattern(steps.slice(0, cursor));
    const mapX = x => 15 + ((x + 7.5) / 15) * 130;
    const mapY = y => 145 - ((y + 7.5) / 15) * 130;
    const lines = cp.segments.map(s => {
      const m = s.direction === 'mountain';
      return `<line x1="${mapX(s.a[0]).toFixed(1)}" y1="${mapY(s.a[1]).toFixed(1)}" x2="${mapX(s.b[0]).toFixed(1)}" y2="${mapY(s.b[1]).toFixed(1)}" stroke="${m ? '#dc2626' : '#2563eb'}" stroke-width="2" stroke-dasharray="${m ? '6 2 2 2' : '5 3'}"/>`;
    }).join('');
    overlay.innerHTML = `<div class="og-cp-head"><strong>Unfolded Crease Pattern</strong><span>${cp.mountains.length}M · ${cp.valleys.length}V</span></div>
      <svg viewBox="0 0 160 160" width="160" height="160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Unfolded 15 by 15 cm crease pattern">
        <rect x="15" y="15" width="130" height="130" fill="#fffaf0" stroke="#1e293b" stroke-width="1.5"/>
        ${lines || '<text x="80" y="84" text-anchor="middle" font-size="10" fill="#64748b">No creases yet</text>'}
      </svg>
      <p class="og-cp-legend"><span class="og-cp-m">―·― Mountain</span> <span class="og-cp-v">--- Valley</span></p>`;
  }

  function draw() {
    clearGroup();
    const visible = pending ? apply(panels, pending, angle) : panels;
    visible.forEach((p, i) => {
      const positions = [];
      for (let j = 1; j < p.points.length - 1; j++) for (const k of [0, j, j + 1]) {
        const v = p.points[k]; positions.push(v[0], v[1], (v[2] || 0) + i * .018);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.computeVertexNormals();
      for (const face of [0, 1]) {
        const mat = new THREE.MeshStandardMaterial({
          color: face === p.face ? $('color').value : '#fff5dc',
          roughness: .94,
          side: face === 0 ? THREE.FrontSide : THREE.BackSide,
          polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
        });
        group.add(new THREE.Mesh(geometry.clone(), mat));
      }
      geometry.dispose();
      const edgePoints = p.points.map(v => new THREE.Vector3(v[0], v[1], (v[2] || 0) + i * .018));
      edgePoints.push(edgePoints[0]);
      group.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(edgePoints),
        new THREE.LineBasicMaterial({ color: p.moving ? 0xffdf82 : 0x6f533e })
      ));
      (p.creases || []).forEach(s => {
        const zA = (s.a[2] || 0) + i * .018 + .008;
        const zB = (s.b[2] || 0) + i * .018 + .008;
        const cLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(s.a[0], s.a[1], zA),
            new THREE.Vector3(s.b[0], s.b[1], zB)
          ]),
          new THREE.LineDashedMaterial({
            color: s.direction === 'mountain' ? 0xdc2626 : 0x2563eb,
            dashSize: s.direction === 'mountain' ? .5 : .35,
            gapSize: .22
          })
        );
        cLine.computeLineDistances();
        group.add(cLine);
      });
    });

    if (pending && pending.type !== 'flip') {
      const a = pending.a, b = pending.b, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(cx - dx / l * 15, cy - dy / l * 15, .4), new THREE.Vector3(cx + dx / l * 15, cy + dy / l * 15, .4)]),
        new THREE.LineDashedMaterial({ color: 0x8ee9e0, dashSize: .35, gapSize: .2 })
      );
      line.computeLineDistances(); group.add(line);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffdf82 }));
      dot.position.set(cx - dy / l * pending.side * 2, cy + dx / l * pending.side * 2, .5); group.add(dot);
    }

    if (guide && pending) {
      const c = rotate(CORNER, pending, angle);
      const ring = (at, r, color, z) => {
        const m = new THREE.Mesh(new THREE.RingGeometry(r * .72, r, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthTest: false }));
        m.position.set(at[0], at[1], z); m.renderOrder = 10; group.add(m); return m;
      };
      ring(TARGET, 1.25, 0x8ee9e0, .6);
      pulseRing = ring([c[0], c[1]], angle ? .9 : 1.0, 0xffdf82, (c[2] || 0) + .7);
      if (angle < 170) {
        const arrow = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(c[0], c[1], (c[2] || 0) + .6), new THREE.Vector3(TARGET[0], TARGET[1], .6)]),
          new THREE.LineDashedMaterial({ color: 0xffffff, dashSize: .5, gapSize: .35, depthTest: false })
        );
        arrow.computeLineDistances(); arrow.renderOrder = 10; group.add(arrow);
      }
    }

    $('angle').value = angle; $('angle-value').textContent = `${Math.round(angle)}°`;
    $('count').textContent = cursor; $('panels').textContent = visible.length;
    $('commit').disabled = !pending;
    if ($('unfold-crease')) $('unfold-crease').disabled = !pending;
    $('preview').disabled = !pending; $('cancel').disabled = !pending; $('angle').disabled = !pending;
    $('undo').disabled = !cursor && !pending; $('redo').disabled = cursor >= steps.length;
    $('timeline').max = steps.length; $('timeline').value = cursor;
    $('history').replaceChildren(...steps.map((f, i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      const tag = f.type === 'flip' ? 'flip' : f.type === 'crease' ? `${f.direction} crease` : f.direction;
      b.textContent = `${String(i + 1).padStart(2, '0')} · ${f.name || 'Custom crease'} · ${tag}`;
      b.setAttribute('aria-current', i === cursor - 1 ? 'step' : 'false');
      b.onclick = () => seek(i + 1);
      li.append(b); return li;
    }));
    renderCpOverlay();
  }

  function seek(n) {
    stop(); cursor = n; pending = null; angle = 0; rebuild(); draw(); save();
    status(`Showing ${cursor} of ${steps.length} kept folds. Undo and redo or scrub to rehearse.`);
  }
  function begin(f) {
    stop(); if (guide) endGuide();
    if (steps.length >= 80 && cursor >= 80) { status('This sheet has 80 folds. Save it and start a new sheet.'); return; }
    f = { direction: $('direction').value, layers: $('layers').value, side, ...f };
    const source = f.layers === 'top' ? panels.slice(-1) : panels;
    if (!validFold(source, f)) { status('That crease misses the selected paper or lies on its edge. Place it through the paper.'); return; }
    pending = f; angle = 0; draw();
    status('Crease ready. Move the angle slider, preview the motion, then click Keep fold.');
    $('real-help').textContent = `${f.name || 'Custom fold'}. Move the marked side ${f.direction === 'valley' ? 'toward you' : 'away from you'}. Check alignment before pressing the crease.`;
  }
  function keep() {
    if (!pending) return;
    const wasGuide = guide; stop(); steps = steps.slice(0, cursor); steps.push({ ...pending });
    cursor++; pending = null; angle = 0; rebuild(); draw(); save();
    status('Fold kept. Place another crease or replay your steps with real paper.');
    if (wasGuide) { endGuide(); guideDone(); }
  }
  function unfoldCrease() {
    if (!pending) return;
    if (guide) endGuide();
    stop(); steps = steps.slice(0, cursor);
    steps.push({ ...pending, type: 'crease' });
    cursor++; pending = null; angle = 0; rebuild(); draw(); save();
    status('Pre-crease marked and unfolded. Use the crease line as a guide.');
  }
  function flipOver(label = 'Flip paper over') {
    if (guide) endGuide();
    if (steps.length >= 80 && cursor >= 80) { status('This sheet has 80 steps. Save it and start a new sheet.'); return; }
    stop(); pending = null; angle = 0;
    steps = steps.slice(0, cursor);
    steps.push({ type: 'flip', name: label });
    cursor++; rebuild(); draw(); save();
    status('Paper flipped over. Reverse side is now facing up.');
  }

  function view(isTop) {
    top = isTop; controls.enableRotate = !top;
    if (!top) snapMarker.visible = false;
    camera.position.set(...(top ? [0, -.01, 29] : [14, -19, 22]));
    controls.target.set(0, 0, 0); controls.update();
    $('view-label').textContent = top ? 'TOP VIEW' : 'ORBIT VIEW';
    $('top').setAttribute('aria-pressed', top); $('orbit').setAttribute('aria-pressed', !top);
  }
  $('top').onclick = () => view(true); $('orbit').onclick = () => view(false); $('fit').onclick = () => view(top);
  if ($('cp-toggle')) {
    $('cp-toggle').onclick = () => {
      showCp = !showCp;
      $('cp-toggle').setAttribute('aria-pressed', String(showCp));
      renderCpOverlay();
    };
  }
  $('new').onclick = () => {
    stop(); endGuide(); steps = []; cursor = 0; pending = null; angle = 0; panels = sheet(); draw(); save();
    status('Fresh 15 cm sheet ready.'); if ($('recipe').value === 'first') startGuide();
  };
  $('undo').onclick = () => { if (guide) { startGuide(); return; } if (pending) { stop(); pending = null; angle = 0; draw(); } else seek(Math.max(0, cursor - 1)); };
  $('redo').onclick = () => seek(Math.min(steps.length, cursor + 1));
  $('angle').oninput = () => { stop(); if (top) view(false); angle = Number($('angle').value); draw(); };
  $('commit').onclick = keep;
  if ($('unfold-crease')) $('unfold-crease').onclick = unfoldCrease;
  if ($('flip')) $('flip').onclick = () => flipOver();
  $('cancel').onclick = () => { stop(); if (guide) { angle = 0; draw(); return; } pending = null; angle = 0; draw(); };
  $('preview').onclick = () => {
    if (animation) { stop(); return; } if (!pending) return;
    if (top) view(false); angle = 0; animation = { type: 'fold', start: performance.now() };
    $('preview').textContent = 'Pause preview';
  };
  $('direction').onchange = () => { if (pending) { stop(); pending.direction = $('direction').value; draw(); } };
  $('layers').onchange = () => { if (pending) begin({ ...pending, layers: $('layers').value }); };
  $('side').onclick = () => { side *= -1; if (pending) { stop(); pending.side *= -1; draw(); } status('Moving side switched. Look for the gold marker.'); };
  $('color').oninput = () => { draw(); save(); };

  const preset = { horizontal: [[-7.5, 0], [7.5, 0]], vertical: [[0, -7.5], [0, 7.5]], diagonal: [[-7.5, -7.5], [7.5, 7.5]], other: [[-7.5, 7.5], [7.5, -7.5]] };
  for (const b of document.querySelectorAll('[data-crease]')) b.onclick = () => { const [a, c] = preset[b.dataset.crease]; begin({ a, b: c, name: b.textContent }); };
  $('rotation').oninput = () => ($('rotation-value').textContent = `${$('rotation').value}°`);
  $('place').onclick = () => {
    const t = Number($('rotation').value) * Math.PI / 180, o = Number($('offset').value);
    if (!Number.isFinite(o) || Math.abs(o) > 10) { status('Choose an offset between −10 and 10 cm.'); return; }
    const x = -Math.sin(t) * o, y = Math.cos(t) * o;
    begin({ a: [x - Math.cos(t) * 15, y - Math.sin(t) * 15], b: [x + Math.cos(t) * 15, y + Math.sin(t) * 15], name: `${$('rotation').value}° crease at ${o} cm` });
  };

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  function snapTargets() {
    const pts = [];
    for (const p of panels) {
      for (let i = 0; i < p.points.length; i++) {
        const a = p.points[i], b = p.points[(i + 1) % p.points.length];
        pts.push([a[0], a[1]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      }
    }
    return pts;
  }
  function rawPoint(e) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const p = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, p) ? [p.x, p.y] : null;
  }
  function point(e) {
    const raw = rawPoint(e);
    if (!raw) return null;
    if (!$('snap').checked) return raw;
    let best = null, bestDist = 0.85;
    for (const t of snapTargets()) {
      const d = Math.hypot(raw[0] - t[0], raw[1] - t[1]);
      if (d < bestDist) { bestDist = d; best = t; }
    }
    if (best) return best;
    return [Math.round(raw[0] / 3.75) * 3.75, Math.round(raw[1] / 3.75) * 3.75];
  }

  canvas.onpointerdown = e => {
    if (guide && e.button === 0) {
      if (!top) view(true);
      const p = rawPoint(e), c = rotate(CORNER, pending, angle);
      if (p && Math.hypot(p[0] - c[0], p[1] - c[1]) < 3) {
        stop(); cornerDrag = true; canvas.setPointerCapture(e.pointerId);
        $('first-text').textContent = 'Keep going: lay the corner on the ring.';
      } else status('Press right on the glowing corner (bottom left), then drag it to the ring.');
      return;
    }
    if (!top || e.button !== 0) return;
    drag = point(e); canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = e => {
    if (cornerDrag) {
      const p = rawPoint(e);
      if (p) { angle = Math.acos(1 - 2 * guideProgress(p)) * 180 / Math.PI; draw(); }
      return;
    }
    if (top && !guide && !animation) {
      const sp = point(e);
      if (sp && Math.abs(sp[0]) <= 9 && Math.abs(sp[1]) <= 9) {
        snapMarker.position.set(sp[0], sp[1], 0.55);
        snapMarker.visible = true;
      } else snapMarker.visible = false;
    } else snapMarker.visible = false;

    if (!drag) return;
    const b = point(e);
    if (b && Math.hypot(b[0] - drag[0], b[1] - drag[1]) > .2) {
      pending = { a: drag, b, side, direction: $('direction').value, layers: $('layers').value, name: 'Hand-placed crease' };
      angle = 0; draw();
    }
  };
  canvas.onpointerleave = () => { snapMarker.visible = false; };
  canvas.onpointerup = e => {
    if (cornerDrag) {
      cornerDrag = null;
      if (angle >= 150) finishGuide();
      else {
        $('first-text').textContent = angle > 20 ? 'Almost: drag all the way until the corners meet.' : 'Drag the glowing corner onto the ring.';
        animation = { type: 'spring', start: performance.now(), from: angle };
      }
      return;
    }
    if (!drag) return;
    const a = drag, b = point(e); drag = null; pending = null;
    if (b) begin({ a, b, name: 'Hand-placed crease' });
  };
  canvas.onpointercancel = () => {
    if (cornerDrag) { cornerDrag = null; angle = 0; draw(); return; }
    drag = null; pending = null; draw();
  };

  $('recipe').onchange = () => {
    $('new').click();
    $('recipe-help').textContent = $('recipe').value === 'first'
      ? 'Drag one corner onto the opposite corner.'
      : $('recipe').value === 'free'
        ? 'Draw your own crease or use the precise controls.'
        : 'Load one step, preview it, and keep it before loading the next.';
  };

  function setupNextRecipeStep() {
    if (guide) { status('Finish the first fold, or press Skip.'); return; }
    if (pending) { status('Keep or cancel the current preview first.'); return; }
    const recipe = recipes[$('recipe').value];
    if (!recipe) { status('Choose a recipe to load a guided fold.'); return; }
    if (cursor >= recipe.length) { status('Recipe complete. Inspect the shape in orbit view, then make it in paper.'); return; }
    const f = recipe[cursor];
    if (f.type === 'flip') {
      flipOver(f.name);
      $('recipe-help').textContent = `${cursor} / ${recipe.length}: ${f.name}`;
      return;
    }
    const dir = f.direction || 'valley';
    const lay = f.layers || 'all';
    $('direction').value = dir;
    $('layers').value = lay;
    begin({ ...f, direction: dir, layers: lay });
    if (pending) $('recipe-help').textContent = `${cursor + 1} / ${recipe.length}: ${f.name}`;
  }
  $('next').onclick = setupNextRecipeStep;

  window.addEventListener('origami:load-recipe', e => {
    const key = e.detail?.recipe;
    if (!key || !recipes[key]) return;
    $('recipe').value = key;
    $('recipe').dispatchEvent(new Event('change'));
    const details = $('recipe').closest('details');
    if (details) details.open = true;
    setupNextRecipeStep();
  });

  $('timeline').oninput = () => seek(Number($('timeline').value));
  $('replay').onclick = () => {
    if (animation) { stop(); return; }
    if (!steps.length) { status('Keep at least one fold to replay it.'); return; }
    view(false); cursor = 0; panels = sheet(); pending = steps[0]; angle = 0;
    animation = { type: 'replay', start: performance.now() };
    $('replay').textContent = 'Pause replay';
    status('Follow each movement with your real sheet. Pause whenever you need.');
    draw();
  };

  function download(name, data, type) {
    const url = URL.createObjectURL(new Blob([data], { type })), a = document.createElement('a');
    a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  let printKernel;
  $('stl').onclick = async () => {
    stop();
    const pose = (pending ? apply(panels, pending, angle) : panels).map(p => ({ ...p, points: p.points.map(v => [...v]) }));
    const options = { size: Number($('print-size').value), thickness: Number($('print-thickness').value) };
    $('stl').disabled = true; status('Building a solid STL…');
    try {
      const { printablePaper } = await import('./origami/print.mjs');
      if (!printKernel) { const { default: Module } = await import('../../vendor/manifold/manifold.js'); printKernel = await Module(); printKernel.setup(); }
      const result = printablePaper(printKernel, pose, options);
      download('origami-sculpture.stl', result.buffer, 'model/stl');
      status(`STL exported in mm: ${result.size.map(v => v.toFixed(1)).join(' × ')}. Shell ${options.thickness} mm. ${result.components > 1 ? `${result.components} separate solids; check connections in your slicer. ` : ''}Check supports and bed fit in your slicer.`);
    } catch (error) { status(`STL export failed: ${error.message}`); }
    finally { $('stl').disabled = false; }
  };

  $('save').onclick = () => download('origami-project.json', JSON.stringify({ version: 2, steps, cursor, color: $('color').value }, null, 2), 'application/json');
  function load(data) {
    if (data.version !== 2 || !Array.isArray(data.steps) || data.steps.length > 80) throw Error('Invalid project');
    let check = sheet();
    for (const f of data.steps) {
      if (f.type === 'flip') { check = flipPanels(check); continue; }
      if (!['valley', 'mountain'].includes(f.direction) || ![1, -1].includes(f.side) || !['all', 'top'].includes(f.layers) ||
          ![f.a, f.b].every(p => Array.isArray(p) && p.length === 2 && p.every(v => Number.isFinite(v) && Math.abs(v) <= 100)) ||
          !validFold(f.layers === 'top' ? check.slice(-1) : check, f) || check.length > 4000) throw Error('Invalid fold');
      check = apply(check, f, 180, true);
    }
    stop();
    steps = data.steps.map(f => ({ ...f, name: String(f.name || (f.type === 'flip' ? 'Flip paper over' : 'Custom crease')).slice(0, 150) }));
    cursor = Number.isInteger(data.cursor) ? Math.max(0, Math.min(steps.length, data.cursor)) : steps.length;
    if (/^#[0-9a-f]{6}$/i.test(data.color)) $('color').value = data.color;
    pending = null; angle = 0; rebuild(); draw(); save();
  }
  $('open').onclick = () => $('file').click();
  $('file').onchange = async () => {
    try {
      const file = $('file').files[0]; if (!file) return;
      if (file.size > 200000) throw Error();
      load(JSON.parse(await file.text()));
      status('Project opened. Scrub the history to rehearse.');
    } catch { status('Could not open this project. Choose a Paper Studio project JSON file.'); }
    $('file').value = '';
  };
  $('export').onclick = () => download(
    'origami-fold-guide.txt',
    `PAPER STUDIO · 15 × 15 cm\nColored side up. Coordinates in cm from sheet center; +x right, +y up.\nStraight crease lines extend through the paper.\n\n${steps.slice(0, cursor).map((f, i) => f.type === 'flip'
      ? `${i + 1}. ${f.name}\n   Flip the entire sheet over left-to-right.\n`
      : `${i + 1}. ${f.name}\n   Line: (${f.a.map(v => v.toFixed(2))}) to (${f.b.map(v => v.toFixed(2))}).\n   ${f.direction}, ${f.layers === 'top' ? 'top panel' : 'whole stack'}, moving side ${f.side === 1 ? 'left' : 'right'} when looking from first point to second. ${f.type === 'crease' ? 'Crease and unfold.' : 'Fold 180°.'}\n`).join('\n')}\nCheck layers and alignment with real paper. Rigid-panel preview does not check collisions.`,
    'text/plain'
  );
  canvas.addEventListener('keydown', e => { if (e.key === 'Escape') $('cancel').click(); if (e.key === 'Enter') keep(); });
  $('first-auto').onclick = () => { if (!guide) return; view(false); angle = 0; animation = { type: 'guide', start: performance.now() }; $('first-text').textContent = 'Watch the corner travel to the ring.'; };
  $('first-skip').onclick = () => { stop(); endGuide(); pending = null; angle = 0; draw(); status('Free folding: pick a crease or draw one in top view.'); };
  try { const saved = localStorage.getItem(KEY); if (saved) load(JSON.parse(saved)); } catch { status('Start a fresh sheet; the saved project could not be restored.'); }
  view(true); draw();
  let firstDone = false; try { firstDone = localStorage.getItem(KEY + ':first-done') === '1'; } catch {}
  if (!steps.length && !firstDone) startGuide();

  SimKit.loop((dt, now) => {
    syncSize(); controls.update();
    if (animation?.type === 'spring') {
      const k = Math.min(1, (now - animation.start) / 350);
      angle = animation.from * (1 - k) * (1 - k);
      if (k >= 1) { animation = null; angle = 0; }
      draw(); renderer.render(scene, camera); return;
    }
    if (pulseRing && guide && !animation && !cornerDrag && angle === 0) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const s = reduce ? 1 : 0.92 + 0.14 * Math.sin(now / 260);
      pulseRing.scale.set(s, s, 1);
    }
    if (animation) {
      const progress = Math.max(0, Math.min(1, (now - animation.start) / Number($('speed').value)));
      if (pending?.type === 'crease') angle = (progress < 0.5 ? progress * 2 : (1 - progress) * 2) * 180;
      else angle = progress * 180;
      draw();
      if (progress >= 1) {
        if (animation.type === 'replay') {
          cursor++; panels = apply(panels, pending, 180, true);
          if (cursor < steps.length) { pending = steps[cursor]; animation.start = now + 500; angle = 0; }
          else { pending = null; angle = 0; stop(); save(); status('Replay complete. Your fold history is ready to rehearse again.'); }
          draw();
        } else {
          const type = animation.type; stop();
          if (type === 'guide' && guide) finishGuide();
        }
      } else if (progress < 0) { angle = 0; draw(); }
    }
    renderer.render(scene, camera);
  }, { el: canvas });
}
