import { readProgress, saveProgress, restorePicks } from './scene-progress.mjs';
import { sceneHud } from './scene-hud.mjs';
import { selectionAudio } from './selection-audio.mjs';
import { curate, buildMuseum } from './museum.mjs';
import { THREE, STLLoader } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { createRig, createPointer, mountVRButton, createPanel } from '../xr-kit.mjs';

const SITE = new URL('../../../', import.meta.url);
const FRAME_W = 1.15;
const FRAME_H = 0.72;
const BORDER = 0x2a3550;
const BORDER_HOVER = 0x7cc4ff;

const canvas = document.getElementById('vr-canvas');
const status = document.getElementById('vr-status');
const list = document.getElementById('project-list');
const count = document.getElementById('project-count');

const projectHref = p => new URL(`project.html?id=${encodeURIComponent(`app-${p.slug}`)}`, SITE).href;

async function loadProjects() {
  const res = await fetch(new URL('apps/manifest.json', SITE));
  if (!res.ok) throw new Error(`manifest ${res.status}`);
  const projects = await res.json();
  return projects
    .filter(p => p && p.slug && p.name)
    .sort((a, b) => String(b.date_added || '').localeCompare(String(a.date_added || '')));
}

function fillList(projects) {
  count.textContent = `${projects.length} projects, newest first.`;
  list.replaceChildren(...projects.map(p => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = projectHref(p);
    a.textContent = p.name;
    li.append(a, ` — ${p.student || 'Class project'}${p.category ? ` · ${p.category}` : ''}`);
    return li;
  }));
}

// Thumbnails are a mix of SVG, PNG, JPG and WebP at any size; letterbox each onto a
// fixed canvas so every frame shows the whole picture.
const compactFrames = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 ||
  (matchMedia('(pointer: coarse)').matches && !navigator.xr);

function thumbTexture({ thumbnail: url, name, category }) {
  const c = document.createElement('canvas');
  c.width = compactFrames ? 256 : 512;
  c.height = compactFrames ? 160 : 320;
  const g = c.getContext('2d');
  g.fillStyle = '#16203a';
  g.fillRect(0, 0, c.width, c.height);
  // Keep a readable exhibit while the preview loads or if it fails.
  g.save();
  g.scale(c.width / 512, c.height / 320);
  g.textAlign = 'center';
  g.fillStyle = '#f2c780';
  g.fillRect(212, 60, 88, 5);
  g.font = 'bold 24px system-ui';
  g.fillText((category || 'Student project').toUpperCase(), 256, 112, 450);
  g.fillStyle = '#fff6df';
  g.font = 'bold 56px system-ui';
  const words = name.trim().split(/\s+/);
  const split = Math.ceil(words.length / 2);
  const lines = g.measureText(name).width > 450 && words.length > 1
    ? [words.slice(0, split).join(' '), words.slice(split).join(' ')] : [name];
  lines.forEach((line, i) => g.fillText(line, 256, (lines.length === 1 ? 208 : 182) + i * 62, 456));
  g.restore();
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (!url) return texture;
  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const w = img.naturalWidth || 512;
    const h = img.naturalHeight || 320;
    const s = Math.min(c.width / w, c.height / h);
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, (c.width - w * s) / 2, (c.height - h * s) / 2, w * s, h * s);
    texture.needsUpdate = true;
  };
  img.src = new URL(url, SITE).href;
  return texture;
}

let view;
try {
  view = createScene(canvas, { THREE, clearColor: 0x0a0f1c, fov: 70, far: 120 });
} catch {
  status.textContent = '3D graphics are unavailable on this device. Every project is listed below.';
}

if (view) boot(view);
else loadProjects().then(fillList).catch(() => { count.textContent = 'Could not load the showcase list.'; });

async function boot({ renderer, scene, camera, syncSize }) {
  const rig = createRig(THREE, scene, camera);
  const cue = selectionAudio(THREE, renderer, camera);

  let projects = [];
  try {
    projects = await loadProjects();
    fillList(projects);
  } catch {
    count.textContent = 'Could not load the showcase list.';
  }

  const wings = curate(projects);
  const frames = [], actions = [];
  const nav = document.getElementById('museum-nav');
  const vector = (x,y,z) => new THREE.Vector3(x,y,z);

  function label(parent, title, x,y,z, yaw, width, action) {
    const panel = createPanel(THREE, { width: 1.38, height: .27, title, background:'#123143', accent:'#ffc875' });
    panel.scale.setScalar(width / 1.38);
    panel.position.set(x,y,z);
    panel.rotation.y = yaw;
    parent.add(panel);
    if (action) {
      panel.userData.action = action;
      actions.push(panel);
    }
    return panel;
  }

  function hang(parent,p,x,y,z,yaw) {
    const frame = new THREE.Group();
    frame.position.set(x,y,z);
    frame.rotation.y = yaw;
    const border = new THREE.Mesh(new THREE.BoxGeometry(FRAME_W + 0.08, FRAME_H + 0.08, 0.04), new THREE.MeshStandardMaterial({ color: BORDER, roughness: 0.6 }));
    const picture = new THREE.Mesh(new THREE.PlaneGeometry(FRAME_W, FRAME_H), new THREE.MeshBasicMaterial({ map: thumbTexture(p) }));
    picture.position.z = 0.022;
    frame.add(border, picture);
    frame.userData = { project: p, border };
    parent.add(frame);
    frames.push(frame);
    return frame;
  }

  const models = [];
  const surfaceButton = document.getElementById('surface-mode');
  const modes = ['Show triangles','Show normals','Restore finish'];
  const wire = new THREE.MeshBasicMaterial({color:0x95f4ed,wireframe:true});
  const normals = new THREE.MeshNormalMaterial({flatShading:true});
  const finishes = new Map();
  let mode = 0;
  function setFinish(model) {
    model.material = mode === 1 ? wire : mode === 2 ? normals : finishes.get(model);
  }
  const surfacePanels = [];
  function cycleFinish() {
    mode = (mode+1)%modes.length;
    models.forEach(setFinish);
    surfaceButton.textContent = modes[mode];
    for (const panel of surfacePanels) panel.userData.setText(modes[mode]);
    cue(null,530);
  }
  surfaceButton.onclick = cycleFinish;
  const turn = document.getElementById('turntables');
  let rotating = false;
  function toggleTurntables() {
    rotating = !rotating;
    turn.textContent = rotating ? 'Stop sculptures' : 'Rotate sculptures';
    turn.setAttribute('aria-pressed', String(rotating));
    turnPanel.userData.setText(turn.textContent, []);
    cue(turnPanel, 440);
  }
  const turnPanel = label(scene, 'Rotate sculptures', 0, .32, -3.77, 0, 1.84, toggleTurntables);
  turn.onclick = toggleTurntables;
  function sculpture(x, slug, file, color) {
    const p = projects.find(item => item.slug === slug);
    if (!p) return;
    const stand = new THREE.Group();
    stand.position.set(x,0,-3.6);
    stand.rotation.y = Math.atan2(-x, 5);
    scene.add(stand);
    const border = new THREE.Mesh(new THREE.CylinderGeometry(.69,.76,1.03,48),
      new THREE.MeshStandardMaterial({color:BORDER}));
    border.position.y = .515;
    stand.add(border);
    label(stand,p.student,0,.73,.74,0,1.16);
    surfacePanels.push(label(stand,modes[mode],0,.39,.77,0,1.25,cycleFinish));
    stand.userData = {project:p,border};
    frames.push(stand);
    new STLLoader().load(new URL('apps/'+slug+'/assets/models/'+encodeURIComponent(file), SITE).href, geo => {
      geo.rotateX(-Math.PI/2);
      geo.center();
      const size = geo.boundingBox.getSize(vector(0,0,0));
      const model = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.42}));
      model.scale.setScalar(1.35 / Math.max(size.x,size.y,size.z));
      model.position.y = 1.04 + size.y*model.scale.y/2;
      model.rotation.y = -.48;
      finishes.set(model,model.material);
      setFinish(model);
      stand.userData.inspect = () => {
        const copy = new THREE.Group();
        const miniature = model.clone();
        miniature.position.set(0,0,0);
        miniature.scale.multiplyScalar(.24/1.35);
        copy.add(miniature);
        return copy;
      };
      models.push(model);
      stand.add(model);
    }, undefined, () => hang(stand,p,0,1.55,0,0));
  }

  const { floors, walls, box } = buildMuseum(THREE,scene,wings,{frame:hang,label,sculpture});
  const featured = projects.filter(p => p.student && !['Mr. Scandrett','Unassigned'].includes(p.student)).slice(0,3);
  if (featured.length) {
    box(scene,0,1.29,-3.93,1.98,2.58,.2,0x965634);
    label(scene,'Student spotlight',0,2.31,-3.8,0,1.86);
    const exhibits = featured.map(p => {
      const f = hang(scene,p,0,1.55,-3.77,0);
      f.scale.setScalar(1.5);
      return f;
    });
    let index = 0;
    const next = label(scene,'',0,.69,-3.77,0,1.84,() => {
      index = (index+1)%exhibits.length;
      refresh();
    });
    function refresh() {
      exhibits.forEach((f,i) => { f.visible = i === index; });
      next.userData.setText(featured[index].student.slice(0,15)+'  ›',[]);
    }
    refresh();
  }

  // The card for the selected project, plus its Open button.
  const card = createPanel(THREE, { width: 1.2, height: 0.78 });
  const open = createPanel(THREE, { width: 1.1, height: 0.27, title: 'Open project ▶', lines: [], accent: '#5fe0a8', background: 'rgba(22,92,64,0.95)' });
  open.scale.setScalar(.65);
  card.visible = false;
  open.visible = false;
  scene.add(card, open);
  let current = null;

  const saved = readProgress('steam-gallery');
  const collection = restorePicks(wings,saved);
  let curator = saved.curator === true;
  const tourWings = wings.filter(w => w.works.length);
  const log = document.getElementById('curator-log');
  const questions = ['How does its shape help it work?', 'What choice does the player make?',
    'What creates the mood?', 'What problem does it solve?'];
  const progressHud = sceneHud(canvas, 'The student collection',
    'Choose one work from each wing to curate your exhibition.', 'Exhibition complete');
  function updateTour(changed = false) {
    progressHud(tourWings.map(w => ({name:w.name,done:collection.has(w)})), 'wings collected');
    const nextWing = tourWings.find(w => !collection.has(w));
    const picks = [...collection.values()].map(p => p.name).join(' · ');
    log.hidden = !tourWings.length;
    log.textContent = 'Curator challenge · ' + collection.size + '/' + tourWings.length +
      (nextWing ? ' — Select a work in each wing. Try ' + nextWing.name + ' next.' :
        ' — Your exhibition is ready! What connects these works?') + (picks ? ' Picks: ' + picks : '');
    if (!nextWing && tourWings.length) curator = true;
    if (curator) log.textContent += ' · ★ Curator';
    if (changed && !saveProgress('steam-gallery',{picks:[...collection.values()].map(p=>p.slug),curator})) {
      log.textContent += ' · Session only';
    }
    tourButton.hidden = !tourWings.length;
    tourButton.textContent = nextWing ? 'Visit ' + nextWing.name : 'New exhibition';
    tourButton.onclick = () => {
      if (nextWing) nextWing.visit();
      else { collection.clear(); updateTour(true); wings.home(); }
    };
  }
  const tourButton = document.createElement('button');
  tourButton.className = 'vr-button';
  tourButton.type = 'button';
  nav.append(tourButton);
  function showCard(frame) {
    cue(frame);
    const p = frame.userData.project;
    current = p;
    const wing = tourWings.find(w => w.works.includes(p));
    if (wing) {
      collection.set(wing,p);
      updateTour(true);
    }
    card.userData.setText(p.name, [
      `By ${p.student || 'the class'}${p.category ? ` · ${p.category}` : ''}`,
      (p.tech || []).length ? `Made with ${p.tech.join(', ')}` : '',
      wing ? (collection.size === tourWings.length ? 'Exhibition complete! What connects your works?' : collection.size + '/' + tourWings.length + ' · ' + questions[wings.indexOf(wing)]) : ''
    ].filter(Boolean));
    const eye = camera.getWorldPosition(vector(0,0,0));
    const direction = camera.getWorldDirection(vector(0,0,0)).setY(0).normalize();
    card.position.copy(eye).addScaledVector(direction,renderer.xr.isPresenting ? 1.35 : Math.max(1.35,1/camera.aspect));
    card.lookAt(eye);
    open.position.copy(card.position).addScaledVector(vector(-.26,-.52,0).applyQuaternion(card.quaternion),1);
    close.position.copy(card.position).add(vector(.36,-.52,0).applyQuaternion(card.quaternion));
    open.quaternion.copy(card.quaternion);
    close.quaternion.copy(card.quaternion);
    card.visible = open.visible = close.visible = true;
  }

  function dismiss() {
    current = null;
    card.visible = open.visible = close.visible = false;
  }
  const close = createPanel(THREE, {width:.7,height:.27,title:'Close'});
  close.userData.action = dismiss;
  close.scale.setScalar(.65);
  scene.add(close);
  close.visible = false;
  // Keep the selected kiosk readable even within arm’s reach of a wall.
  for (const panel of [card,open,close]) {
    panel.material.depthTest = false;
    panel.material.depthWrite = false;
    panel.renderOrder = 100;
  }

  async function openCurrent() {
    if (!current) return;
    const href = projectHref(current);
    const session = renderer.xr.getSession();
    if (session) await session.end().catch(() => {});
    location.href = href;
  }


  const targets = [...actions,...frames,...walls,...floors];
  const pointer = createPointer(THREE, renderer, {
    rig,
    camera,
    canvas,
    targets: () => current ? [open,close,card] : targets,
    onSelect: hit => {
      if (hit.object === open) openCurrent();
      else if (floors.includes(hit.object)) move(hit.point);
      else if (hit.object.userData.action) hit.object.userData.action();
      else if (hit.object.userData.project) showCard(hit.object);
    },
    onHover: obj => {
      for (const f of frames) f.userData.border.material.color.setHex(f === obj ? BORDER_HOVER : BORDER);
    }
  });
  function move(point) {
    const target = point.clone();
    const across = Math.abs(target.x) > Math.abs(target.z);
    const along = across ? 'x' : 'z';
    const side = across ? 'z' : 'x';
    const wing = across ? wings[target.x < 0 ? 1 : 3] : wings[target.z < 0 ? 0 : 2];
    if (Math.abs(target[along]) > 7.2 && Math.abs(target[side]) < 3) {
      target[side] = THREE.MathUtils.clamp(target[side],-2.2,2.2);
      target[along] = Math.sign(target[along])*Math.min(Math.abs(target[along]),7+wing.length);
    } else {
      target.clamp(vector(-7.1,-1,-7.1),vector(7.1,3,7.1));
      if (Math.abs(target.x)<3.2 && Math.abs(target.z+3.7)<1.05) target.z = target.z < -3.7 ? -4.8 : -2.6;
    }
    pointer.teleportTo(target);
  }
  canvas.addEventListener('keydown', e => {
    if (e.key === 'Escape') dismiss();
    if (['ArrowUp','ArrowDown'].includes(e.key)) {
      dismiss();
      move(rig.position);
    }
  });
  function visit(point, focus) {
    dismiss();
    pointer.teleportTo(point);
    if (!renderer.xr.isPresenting) pointer.face(focus);
    if (!renderer.xr.isPresenting && document.activeElement !== document.body) canvas.focus({preventScroll:true});
  }
  wings.home = () => visit(vector(0,0,1.8),vector(0,2.25,-4));
  function shortcut(title, fn) {
    const button = document.createElement('button');
    button.className = 'vr-button is-quiet';
    button.textContent = title;
    button.onclick = fn;
    nav.append(button);
  }
  shortcut('Atrium', wings.home);
  for (const w of wings) {
    const local = (x,y,z) => vector(x,y,z).applyAxisAngle(vector(0,1,0),w.angle);
    w.visit = () => visit(local(0,0,-10),local(-3,1.85,-10));
    shortcut(w.name+' · '+w.works.length,w.visit);
  }
  updateTour();
  wings.home();


  mountVRButton(renderer, { button: document.getElementById('vr-enter'), status, rig });

  let inView = true;
  new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }).observe(canvas);
  let lastFrame = 0;
  renderer.setAnimationLoop(now => {
    const dt = Math.min(.05, (now-lastFrame)/1000);
    lastFrame = now;
    if (!renderer.xr.isPresenting) {
      if (!inView || document.hidden) return;
      if (syncSize()) {
        // Include both pedestals in a portrait preview without altering headset optics.
        camera.fov = Math.min(104, Math.max(70, THREE.MathUtils.radToDeg(2*Math.atan(.62/camera.aspect))));
        camera.updateProjectionMatrix();
      }
    }
    if (current) {
      const toCard = card.position.clone().sub(camera.getWorldPosition(vector(0,0,0))).normalize();
      if (camera.getWorldDirection(vector(0,0,0)).dot(toCard) < .35) dismiss();
    }
    if (rotating && !current) {
      for (const model of models) model.rotation.y += dt * .26;
    }
    pointer.update();
    renderer.render(scene, camera);
  });
}
