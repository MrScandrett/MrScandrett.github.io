import { claySurface } from './clay-surface.mjs';
import { studioSky } from './studio-sky.mjs';
import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { writeBinaryStl, writeObj } from '../fab-io.mjs';
import { ACCEPT, readMesh, UNIT_MM } from '../mesh-import.mjs';
import { sendAndOpen } from '../handoff.mjs';
import { clayGeometry, clayGlb, potGeometry, prepareClayExport, prepareClayImport, readGlb } from './clay-mesh.mjs';
import {
  BODIES, FINISHES, STAGES, POT_PRESETS, SCULPT_PRESETS, newPot, addCoil,
  shapePot, newSculpture, importClay, brushClay, saveClay, openClay,
  interpolateSmooth, potMetrics,
} from './clay-core.mjs';

const POT_TOOLS = {
  center: ['Center', 'Start the wheel, then press and drag on the clay to center it.'],
  open: ['Open', 'With the wheel spinning, press into the centered clay to make a hollow.'],
  pull: ['Pull wall', 'Start the wheel and drag up to lift the wall. Drag outward to widen, or inward to collar.'],
  pinch: ['Pinch', 'Stop the wheel and drag on a section of the wall to pinch it thinner.'],
  groove: ['Cord / Groove', 'Press decorative rings or Jōmon cord marks around the wall (wet or leather-hard).'],
  rib: ['Smooth rib', 'Brush over coil seams, grooves, and rings to blend and even the profile.'],
  trim: ['Trim foot', 'At leather-hard, turn the wheel and brush low on the vessel to carve a foot ring.'],
};
const SCULPT_TOOLS = {
  join: ['Join clay', 'Drag to attach fresh clay and build connected masses. On real clay, score both surfaces and add slip before joining.'],
  press: ['Press', 'Press a soft hollow into wet clay. Drag for a crease. Pen pressure controls depth.'],
  thumb: ['Build', 'Build and blend shallow masses with the broad pressure of a thumb.'],
  loop: ['Cut with loop', 'Drag to scoop clay from the surface. Use a small tool to incise details.'],
  rib: ['Smooth rib', 'Draw the rib across seams and tool marks to smooth them.'],
};
const MAX_IMPORT_BYTES = 24 * 1024 * 1024;
const DRAFT_DB = 'classroomos-clay-drafts';
const DRAFT_STORE = 'drafts';

function openDraftDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) { reject(new Error('no-idb')); return; }
    const req = indexedDB.open(DRAFT_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DRAFT_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function writeDraft(mode, json) {
  try {
    const db = await openDraftDb();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE, 'readwrite');
        tx.objectStore(DRAFT_STORE).put(json, mode);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    } finally { db.close(); }
  } catch {}
}

async function readDraft(mode) {
  try {
    const db = await openDraftDb();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE, 'readonly');
        const req = tx.objectStore(DRAFT_STORE).get(mode);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } finally { db.close(); }
  } catch { return null; }
}

function saveFile(data, name, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

class ClayStudio {
  constructor(root) {
    this.root = root;
    this.mode = root.dataset.clayStudio === 'pottery' ? 'pottery' : 'sculpture';
    this.isPottery = this.mode === 'pottery';
    this.ui = Object.fromEntries([...root.querySelectorAll('[data-control]')].map(element => [element.dataset.control, element]));
    this.history = [];
    this.redoHistory = [];
    this.tool = this.isPottery ? 'pull' : 'join';
    this.project = this.isPottery ? newPot('greek') : newSculpture('bust');
    this.rotating = false;
    this.wheelVelocity = 0;
    this.symmetry = false;
    this.silhouette = false;
    this.raking = false;
    this.cutaway = false;
    this.showWetGhost = false;
    this.firingAnim = null;
    this.request = 0;

    const view = createScene(this.ui.canvas, { THREE, clearColor: 0x211d1a, maxDpr: 1.65 });
    Object.assign(this, view);
    this.camera.position.set(3.7, 3.3, 5.5);
    this.sky = studioSky(THREE);
    this.scene.background = this.sky;
    this.part = new THREE.Group();
    this.scene.add(this.part);
    this.material = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.84,
      clearcoat: 0,
      clearcoatRoughness: 0.25,
    });
    this.model = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
    this.part.add(this.model);
    this.wetGhost = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xffd7ad, wireframe: true, transparent: true, opacity: 0.22, depthWrite: false }),
    );
    this.wetGhost.visible = false;
    this.part.add(this.wetGhost);
    this.hemiLight = new THREE.HemisphereLight(0xffead4, 0x554339, 2.15);
    this.keyLight = new THREE.DirectionalLight(0xffdfbe, 2.45);
    this.keyLight.position.set(3, 6, 4);
    this.rimLight = new THREE.DirectionalLight(0xc3d8e8, 1.5);
    this.rimLight.position.set(-3, 3, -4);
    this.kilnLight = new THREE.PointLight(0xff7424, 0, 12, 1.5);
    this.kilnLight.position.set(1.8, 1.5, 2.4);
    this.scene.add(this.hemiLight, this.keyLight, this.rimLight, this.kilnLight);

    if (this.isPottery) {
      this.buildWheelRig();
    } else {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.08, 0.14, 96), new THREE.MeshStandardMaterial({ color: 0x575053, roughness: 0.8 }));
      wheel.position.y = -0.072;
      this.part.add(wheel);
      this.relief = claySurface(THREE, this.material);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.autoUpdate = false;
      this.keyLight.castShadow = true;
      Object.assign(this.keyLight.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3, near: 0.1, far: 14 });
      this.keyLight.shadow.camera.updateProjectionMatrix();
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.normalBias = 0.012;
      this.model.castShadow = this.model.receiveShadow = wheel.receiveShadow = true;
      for (const radius of [1.78, 1.94, 2.06]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.008, 6, 96), new THREE.MeshStandardMaterial({ color: 0x88807a }));
        ring.rotation.x = Math.PI / 2;
        this.part.add(ring);
      }
    }

    this.cursor = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffdeab, side: THREE.DoubleSide, depthWrite: false }));
    this.cursor.material.depthTest = false;
    this.cursor.renderOrder = 2;
    this.cursor.visible = false;
    this.mirrorCursor = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 48), new THREE.MeshBasicMaterial({ color: 0x99d6ff, side: THREE.DoubleSide, depthWrite: false }));
    this.mirrorCursor.visible = false;
    const potRingGeo = new THREE.TorusGeometry(1, 0.015, 8, 72);
    potRingGeo.rotateX(Math.PI / 2);
    this.potRing = new THREE.Mesh(potRingGeo, new THREE.MeshBasicMaterial({ color: 0xffdeab, transparent: true, opacity: 0.85, depthWrite: false }));
    this.potRing.visible = false;
    this.scene.add(this.cursor, this.mirrorCursor, this.potRing);

    this.initClayBits();

    this.orbit = new OrbitControls(this.camera, this.ui.canvas);
    this.orbit.target.set(0, 1.15, 0);
    this.orbit.minDistance = 0.9;
    this.orbit.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
    this.orbit.rotateSpeed = 0.7;
    this.orbit.zoomSpeed = 0.8;
    this.orbit.maxDistance = 13;
    this.orbit.maxPolarAngle = Math.PI * 0.52;
    this.orbit.update();
    this.ray = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.populate();
    this.bind();
    this.refresh();
    this.rebuild();
    this.setView('reset');
    this.restoreDraft();
    let last = 0;
    this.renderer.setAnimationLoop(now => {
      if (document.hidden || !this.ui.canvas.clientWidth) return;
      const delta = Math.min(0.045, (now - last) / 1000);
      last = now;
      this.syncSize();
      const targetSpeed = this.rotating ? this.targetWheelSpeed() : 0;
      this.wheelVelocity += (targetSpeed - this.wheelVelocity) * Math.min(1, delta * 7);
      if (Math.abs(this.wheelVelocity) > 0.005) {
        this.part.rotation.y += delta * this.wheelVelocity;
      } else if (!this.rotating) {
        this.wheelVelocity = 0;
      }
      if (this.firingAnim) {
        const elapsed = now - this.firingAnim.start;
        const p = Math.min(1, elapsed / this.firingAnim.duration);
        const eased = 1 - Math.pow(1 - p, 3);
        const s = this.firingAnim.from + (this.firingAnim.to - this.firingAnim.from) * eased;
        this.model.scale.setScalar(s);
        this.kilnLight.intensity = Math.sin(p * Math.PI) * 10;
        if (p >= 1) {
          this.firingAnim = null;
          this.kilnLight.intensity = 0;
          this.model.scale.setScalar(this.scale());
        }
      }
      this.updateClayBits(delta);
      if (this.dirty) this.rebuild();
      this.renderer.render(this.scene, this.camera);
    });
  }

  targetWheelSpeed() {
    const raw = Number(this.ui.speed?.value ?? 55);
    return 1.5 + (Math.max(15, Math.min(100, raw)) - 15) / 85 * 5.3;
  }

  buildWheelRig() {
    const headMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: 0.45, roughness: 0.36 });
    const head = new THREE.Mesh(new THREE.CylinderGeometry(2.14, 2.1, 0.12, 96), headMat);
    head.position.y = -0.062;
    this.part.add(head);
    const grooveMat = new THREE.MeshStandardMaterial({ color: 0x5c6166, metalness: 0.3, roughness: 0.5 });
    for (const radius of [0.55, 0.95, 1.35, 1.72, 1.98]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.007, 6, 96), grooveMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.001;
      this.part.add(ring);
    }
    const pinMat = new THREE.MeshStandardMaterial({ color: 0xd0a85c, metalness: 0.7, roughness: 0.3 });
    for (const x of [-1.62, 1.62]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.055, 16), pinMat);
      pin.position.set(x, 0.025, 0);
      this.part.add(pin);
    }
    const tickMat = new THREE.MeshBasicMaterial({ color: 0x5c6166 });
    for (const z of [-1.85, 1.85]) {
      const tick = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.004, 0.24), tickMat);
      tick.position.set(0, 0.002, z);
      this.part.add(tick);
    }

    this.wheelBase = new THREE.Group();
    const panProfile = [
      new THREE.Vector2(2.2, -0.14),
      new THREE.Vector2(2.2, 0.04),
      new THREE.Vector2(2.46, 0.06),
      new THREE.Vector2(2.54, -0.34),
      new THREE.Vector2(2.16, -0.34),
    ];
    const pan = new THREE.Mesh(
      new THREE.LatheGeometry(panProfile, 72),
      new THREE.MeshStandardMaterial({ color: 0x353235, roughness: 0.72 }),
    );
    const bench = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6, 5.6, 0.16, 48),
      new THREE.MeshStandardMaterial({ color: 0x45372d, roughness: 0.88 }),
    );
    bench.position.y = -0.43;
    this.wheelBase.add(pan, bench);
    this.scene.add(this.wheelBase);
  }

  initClayBits() {
    const count = 48;
    this.bitData = Array.from({ length: count }, () => ({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0 }));
    const positions = new Float32Array(count * 3);
    positions.fill(-10);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.bitsMat = new THREE.PointsMaterial({ size: 0.048, color: 0xc27c5c, transparent: true, opacity: 0.9 });
    this.bits = new THREE.Points(geo, this.bitsMat);
    this.bits.frustumCulled = false;
    this.scene.add(this.bits);
  }

  spawnClayBits(origin, count = 4) {
    if (!this.bitData) return;
    const body = BODIES[this.project.body];
    this.bitsMat.color.set(body.wet);
    let spawned = 0;
    for (const b of this.bitData) {
      if (b.life > 0) continue;
      const angle = Math.random() * Math.PI * 2;
      const out = 0.65 + Math.random() * 0.9;
      b.x = origin.x;
      b.y = origin.y;
      b.z = origin.z;
      b.vx = Math.cos(angle) * out;
      b.vy = 0.45 + Math.random() * 0.8;
      b.vz = Math.sin(angle) * out;
      b.life = 0.55 + Math.random() * 0.35;
      if (++spawned >= count) break;
    }
  }

  updateClayBits(delta) {
    if (!this.bitData) return;
    const pos = this.bits.geometry.attributes.position;
    let active = false;
    for (let i = 0; i < this.bitData.length; i++) {
      const b = this.bitData[i];
      if (b.life <= 0) {
        pos.setXYZ(i, 0, -10, 0);
        continue;
      }
      active = true;
      b.life -= delta;
      b.vy -= 5.8 * delta;
      b.x += b.vx * delta;
      b.y = Math.max(-0.28, b.y + b.vy * delta);
      b.z += b.vz * delta;
      pos.setXYZ(i, b.x, b.y, b.z);
    }
    if (active) pos.needsUpdate = true;
  }

  populate() {
    const presets = this.isPottery ? POT_PRESETS : SCULPT_PRESETS;
    for (const [id, preset] of Object.entries(presets)) this.ui.preset.add(new Option(preset.label ?? preset, id));
    this.ui.preset.value = this.isPottery ? 'greek' : 'bust';
    for (const [id, body] of Object.entries(BODIES)) this.ui.body.add(new Option(body.label, id));
    for (const [id, finish] of Object.entries(FINISHES)) this.ui.finish.add(new Option(finish.label, id));
    this.ui.file.accept = ACCEPT + ',.glb,.clay';
  }

  bind() {
    const { ui } = this;
    ui.start.addEventListener('click', () => {
      const id = ui.preset.value;
      this.cutaway = false;
      this.showWetGhost = false;
      this.firingAnim = null;
      this.replace(this.isPottery ? newPot(id) : newSculpture(id), 'Started a new piece.');
      this.tool = !this.isPottery ? 'join' : id === 'lump' ? 'center' : id === 'pinch' || id === 'coil' ? 'pinch' : 'pull';
      this.refresh();
      if (this.isPottery) {
        if (this.dirty) this.rebuild();
        this.setView('reset', { announce: false });
      }
    });
    ui.undo.addEventListener('click', () => {
      if (!this.history.length) return;
      this.request++;
      const kind = this.project.kind;
      this.redoHistory.push(structuredClone(this.project));
      if (this.redoHistory.length > 14) this.redoHistory.shift();
      this.project = this.history.pop();
      if (kind !== this.project.kind) {
        this.tool = this.project.kind === 'pot' ? 'pull' : 'join';
        this.rotating = false;
        this.part.rotation.y = 0;
      }
      if (!this.canUse(this.tool)) this.tool = 'look';
      this.firingAnim = null;
      this.dirty = true;
      this.scheduleSave();
      this.announce('Undid the last change.');
      this.refresh();
    });
    ui.redo?.addEventListener('click', () => {
      if (!this.redoHistory.length) return;
      this.request++;
      const kind = this.project.kind;
      this.history.push(structuredClone(this.project));
      if (this.history.length > 14) this.history.shift();
      this.project = this.redoHistory.pop();
      if (kind !== this.project.kind) {
        this.tool = this.project.kind === 'pot' ? 'pull' : 'join';
        this.rotating = false;
        this.part.rotation.y = 0;
      }
      if (!this.canUse(this.tool)) this.tool = 'look';
      this.firingAnim = null;
      this.dirty = true;
      this.scheduleSave();
      this.announce('Restored the undone change.');
      this.refresh();
    });
    ui.symmetry?.addEventListener('click', () => {
      this.symmetry = !this.symmetry;
      this.mirrorCursor.visible = false;
      this.refresh();
      this.announce(this.symmetry ? 'X-axis mirror symmetry on.' : 'X-axis mirror symmetry off.');
    });
    ui.silhouette?.addEventListener('click', () => {
      this.silhouette = !this.silhouette;
      this.applyInspection();
      this.refresh();
      this.announce(this.silhouette ? 'Silhouette view: read the outline from multiple angles.' : 'Clay surface view restored.');
    });
    ui.raking?.addEventListener('click', () => {
      this.raking = !this.raking;
      this.applyInspection();
      this.refresh();
      this.announce(this.raking ? 'Raking light: low angle exaggerates form and texture.' : 'Studio lighting restored.');
    });
    ui.cutaway?.addEventListener('click', () => {
      this.cutaway = !this.cutaway;
      this.dirty = true;
      this.refresh();
      this.announce(this.cutaway ? 'Cutaway view: inspect wall thickness and interior floor.' : 'Full 360° vessel restored.');
    });
    ui.ghost?.addEventListener('click', () => {
      this.showWetGhost = !this.showWetGhost;
      this.applyInspection();
      this.refresh();
      this.announce(this.showWetGhost ? 'Showing pre-fired wet clay outline.' : 'Pre-fired outline hidden.');
    });
    for (const button of this.root.querySelectorAll('[data-view]')) {
      button.addEventListener('click', () => this.setView(button.dataset.view));
    }
    ui.spin.addEventListener('click', () => {
      this.rotating = !this.rotating;
      this.cursor.visible = false;
      this.mirrorCursor.visible = false;
      this.refresh();
    });
    ui.coil.addEventListener('click', () => {
      if (this.project.stage !== 0 || this.project.kind !== 'pot') return;
      const next = structuredClone(this.project);
      if (!addCoil(next.pot)) return this.announce('Open the lump first, or finish the vessel at its current height.');
      this.checkpoint();
      this.project = next;
      this.dirty = true;
      this.refresh();
      this.announce('Added a coil to the lip. Blend the seam with the rib.');
    });
    ui.advance.addEventListener('click', () => {
      if (this.project.stage >= 3) return;
      if (!this.model.visible) return this.announce('Shape a piece before drying it.');
      this.checkpoint();
      this.project.stage++;
      if (!this.canUse(this.tool)) {
        this.tool = this.project.stage === 1 ? (this.project.kind === 'pot' ? 'trim' : 'loop') : 'look';
      }
      const body = BODIES[this.project.body];
      if (this.project.stage === 3) {
        this.firingAnim = { start: performance.now(), duration: 1100, from: 1, to: 1 - body.shrink };
        this.showWetGhost = false;
      }
      this.dirty = true;
      this.refresh();
      const firedMsg = `Fired at ${body.cone} · shrunk ${Math.round(body.shrink * 100)}%.`;
      this.announce(['', 'Leather-hard clay holds detail. Trim a foot or carve grooves now.', 'Bone-dry clay is ready for the kiln.', firedMsg][this.project.stage]);
    });
    for (const key of ['body', 'finish', 'height']) ui[key].addEventListener('change', () => {
      this.checkpoint();
      const value = ui[key].value;
      if (key === 'height') this.project.heightMm = Math.max(20, Math.min(500, Number(value) || 120));
      else this.project[key] = value;
      this.dirty = true;
      this.refresh();
    });
    ui.open.addEventListener('click', () => ui.file.click());
    ui.file.addEventListener('change', async () => {
      const [file] = ui.file.files;
      ui.file.value = '';
      if (file) await this.load(file);
    });
    ui.save.addEventListener('click', () => saveFile(saveClay(this.project), this.filename() + '.clay', 'application/json'));
    ui.export.addEventListener('click', () => this.exportModel());
    ui.printprep?.addEventListener('click', () => this.sendToPrintPrep());
    ui.bobble?.addEventListener('click', () => this.sendToBobble());
    document.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.altKey) return;
      if (this.root.offsetParent === null) return;
      if (event.target.closest('input, select, textarea, [contenteditable="true"]')) return;
      if (event.code === 'Space' && !event.metaKey && !event.ctrlKey && this.isPottery && this.project.kind === 'pot') {
        if (event.target.closest('button, a')) return;
        event.preventDefault();
        ui.spin.click();
        return;
      }
      if ((event.key === '[' || event.key === ']') && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        const current = Number(ui.size.value);
        ui.size.value = String(Math.max(0, Math.min(100, current + (event.key === '[' ? -8 : 8))));
        return;
      }
      if (!(event.metaKey || event.ctrlKey)) return;
      const key = event.key.toLowerCase();
      if (key === 'z' && !event.shiftKey && !ui.undo.disabled) { event.preventDefault(); ui.undo.click(); }
      else if (((key === 'z' && event.shiftKey) || key === 'y') && ui.redo && !ui.redo.disabled) { event.preventDefault(); ui.redo.click(); }
      else if (key === 's') { event.preventDefault(); ui.save.click(); }
    });
    ui.canvas.addEventListener('keydown', event => {
      const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-'];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      const offset = this.camera.position.clone().sub(this.orbit.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      if (event.key === 'ArrowLeft') spherical.theta -= 0.14;
      if (event.key === 'ArrowRight') spherical.theta += 0.14;
      if (event.key === 'ArrowUp') spherical.phi = Math.max(0.08, spherical.phi - 0.12);
      if (event.key === 'ArrowDown') spherical.phi = Math.min(this.orbit.maxPolarAngle, spherical.phi + 0.12);
      if (event.key === '+' || event.key === '=') spherical.radius = Math.max(this.orbit.minDistance, spherical.radius * 0.9);
      if (event.key === '-') spherical.radius = Math.min(this.orbit.maxDistance, spherical.radius * 1.1);
      this.camera.position.setFromSpherical(spherical).add(this.orbit.target);
      this.orbit.update();
    });

    ui.canvas.addEventListener('contextmenu', event => event.preventDefault());
    ui.pressure?.addEventListener('input', () => { ui.force.value = ui.pressure.value + '%'; });
    ui.canvas.addEventListener('pointerdown', event => this.pointerDown(event), { capture: true });
    ui.canvas.addEventListener('pointermove', event => this.pointerMove(event), { capture: true });
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      ui.canvas.addEventListener(name, event => {
        if (this.stroke?.id !== event.pointerId) return;
        this.stroke.surface?.geometry.dispose();
        this.stroke = null;
        if (event.pointerType === 'touch') this.cursor.visible = this.mirrorCursor.visible = false;
        this.scheduleSave();
        this.refresh();
      }, { capture: true });
    }
    ui.canvas.addEventListener('pointerleave', () => {
      this.cursor.visible = false;
      this.mirrorCursor.visible = false;
      this.potRing.visible = false;
    });
  }

  async restoreDraft() {
    const startRequest = this.request;
    const saved = await readDraft(this.mode);
    if (!saved || this.request !== startRequest) return;
    try {
      const loaded = openClay(saved);
      this.project = loaded;
      this.tool = loaded.kind === 'pot' ? 'pull' : 'join';
      if (!this.canUse(this.tool)) this.tool = 'look';
      this.dirty = true;
      this.refresh();
      this.announce('Restored your saved browser draft.');
    } catch {}
  }

  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => writeDraft(this.mode, saveClay(this.project)), 450);
  }

  setView(name, { announce = true } = {}) {
    const views = { front: [0, 1.8, 6.6], side: [6.6, 1.8, 0], top: [0.01, 8.2, 0.35], reset: [3.7, 3.3, 5.5] };
    const pos = views[name] || views.reset;
    this.orbit.target.set(0, 1.15, 0);
    this.camera.position.set(...pos);
    if (this.model.geometry.attributes.position) {
      this.syncSize();
      this.model.geometry.computeBoundingSphere();
      const sphere = this.model.geometry.boundingSphere;
      if (sphere && sphere.radius > 0.01) {
        const direction = this.camera.position.clone().sub(this.orbit.target).normalize();
        const halfFov = THREE.MathUtils.degToRad(this.camera.fov / 2);
        const angle = Math.min(halfFov, Math.atan(Math.tan(halfFov) * this.camera.aspect));
        this.orbit.target.copy(this.model.localToWorld(sphere.center.clone()));
        const pad = this.isPottery ? 1.38 : 1.22;
        this.camera.position.copy(this.orbit.target).addScaledVector(direction, pad * sphere.radius / Math.sin(angle));
      }
    }
    this.orbit.update();
    if (announce) this.announce(name === 'reset' ? 'Default camera view restored.' : `${name[0].toUpperCase() + name.slice(1)} view.`);
  }

  applyInspection() {
    this.keyLight.position.set(...(this.raking ? [7, 1.8, 1.5] : [3, 6, 4]));
    this.keyLight.intensity = this.raking ? 3.1 : 2.45;
    this.hemiLight.intensity = this.raking ? 0.65 : 2.15;
    this.rimLight.intensity = this.raking ? 0.5 : 1.5;
    this.scene.background = this.silhouette ? new THREE.Color(0xf2ece2) : this.sky;
    if (this.wheelBase) this.wheelBase.visible = !this.silhouette;
    if (this.silhouette) {
      this.material.color.setHex(0x000000);
      this.material.vertexColors = false;
      this.material.roughness = 1;
      this.material.clearcoat = 0;
    } else {
      this.material.color.setHex(0xffffff);
      this.material.vertexColors = true;
      const { project } = this;
      if (project.stage === 3) {
        const fin = FINISHES[project.finish];
        this.material.roughness = fin.roughness;
        this.material.clearcoat = fin.clearcoat ?? 0;
        this.material.clearcoatRoughness = fin.clearcoatRoughness ?? 0.2;
      } else if (project.stage === 0) {
        this.material.roughness = 0.48;
        this.material.clearcoat = 0.26;
        this.material.clearcoatRoughness = 0.45;
      } else if (project.stage === 1) {
        this.material.roughness = 0.74;
        this.material.clearcoat = 0.05;
        this.material.clearcoatRoughness = 0.5;
      } else {
        this.material.roughness = 0.94;
        this.material.clearcoat = 0;
      }
    }
    this.wetGhost.visible = this.showWetGhost && this.project.stage === 3 && this.project.kind === 'pot' && !this.silhouette;
    if (this.relief) {
      this.relief.value = this.silhouette ? 0 : [0.85, 1, 1.15, this.material.clearcoat ? 0.18 : 0.8][this.project.stage];
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.material.needsUpdate = true;
  }

  filename() {
    return this.isPottery ? 'pottery-study' : 'clay-sculpture';
  }

  announce(text) {
    this.ui.status.textContent = text;
  }

  checkpoint() {
    this.history.push(structuredClone(this.project));
    if (this.history.length > 14) this.history.shift();
    this.redoHistory.length = 0;
    this.request++;
    this.scheduleSave();
  }

  replace(project, status) {
    this.checkpoint();
    this.project = project;
    this.rotating = false;
    this.wheelVelocity = 0;
    this.part.rotation.y = 0;
    this.firingAnim = null;
    this.tool = project.kind === 'pot' ? 'pull' : 'join';
    this.dirty = true;
    this.refresh();
    this.announce(status);
  }

  refresh() {
    const { ui, project } = this;
    const pottery = project.kind === 'pot';
    if (this.toolKind !== project.kind) {
      this.toolKind = project.kind;
      const tools = pottery ? POT_TOOLS : SCULPT_TOOLS;
      ui.tools.replaceChildren(...Object.entries({ ...tools, look: ['Orbit', 'Drag to orbit. Scroll or pinch to zoom.'] }).map(([id, [name, help]]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = name;
        button.title = help;
        button.dataset.tool = id;
        button.addEventListener('click', () => {
          this.tool = id;
          this.cursor.visible = false;
          this.potRing.visible = false;
          this.refresh();
        });
        return button;
      }));
    }
    for (const button of ui.tools.children) {
      button.setAttribute('aria-pressed', String(button.dataset.tool === this.tool));
      button.disabled = !this.canUse(button.dataset.tool);
    }
    ui.hint.textContent = (pottery ? POT_TOOLS : SCULPT_TOOLS)[this.tool]?.[1] ?? 'Drag to orbit. Scroll or pinch to zoom.';
    ui.spin.hidden = !pottery;
    ui.spin.textContent = this.rotating ? 'Stop wheel' : 'Start wheel';
    ui.spin.setAttribute('aria-pressed', String(this.rotating));
    ui.coil.hidden = !pottery;
    ui.coil.disabled = project.stage !== 0 || !project.pot?.open || project.pot.height >= 3.3;
    if (ui.speed) ui.speed.disabled = !pottery;
    if (ui.symmetry) {
      ui.symmetry.hidden = pottery;
      ui.symmetry.setAttribute('aria-pressed', String(this.symmetry));
    }
    if (ui.cutaway) {
      ui.cutaway.hidden = !pottery;
      ui.cutaway.setAttribute('aria-pressed', String(this.cutaway));
    }
    if (ui.ghost) {
      ui.ghost.hidden = !pottery || project.stage !== 3;
      ui.ghost.setAttribute('aria-pressed', String(this.showWetGhost));
    }
    if (ui.stages) {
      [...ui.stages.children].forEach((item, index) => {
        item.dataset.state = index < project.stage ? 'done' : index === project.stage ? 'active' : 'todo';
      });
    }
    ui.silhouette?.setAttribute('aria-pressed', String(this.silhouette));
    ui.raking?.setAttribute('aria-pressed', String(this.raking));
    ui.advance.textContent = ['Firm to leather-hard', 'Dry completely', 'Fire in kiln', 'Fired'][project.stage];
    ui.advance.disabled = project.stage >= 3;
    ui.undo.disabled = !this.history.length;
    if (ui.redo) ui.redo.disabled = !this.redoHistory.length;
    ui.size.disabled = this.tool === 'look';
    if (ui.pressure) ui.pressure.disabled = ui.size.disabled || pottery;
    ui.body.value = project.body;
    ui.body.disabled = project.stage >= 3;
    ui.finish.value = project.finish;
    ui.finish.disabled = project.stage >= 3;
    ui.height.value = project.heightMm;
    this.metrics();
  }

  canUse(tool) {
    const { project } = this;
    if (tool === 'look') return true;
    if (project.stage >= 2) return false;
    if (project.kind === 'pot') {
      if (tool === 'trim') return project.stage === 1;
      if (tool === 'rib' || tool === 'groove') return true;
      if (project.stage !== 0) return false;
      if (tool === 'center') return true;
      if (tool === 'open') return !project.pot.open;
      return project.pot.open;
    }
    return project.stage === 0 || tool === 'loop' || tool === 'rib';
  }

  scale() {
    return this.project.stage === 3 ? 1 - BODIES[this.project.body].shrink : 1;
  }

  metrics() {
    const { project, ui } = this;
    const finishedHeight = project.heightMm * this.scale();
    ui.stage.textContent = STAGES[project.stage];
    if (project.kind !== 'pot') {
      ui.measure.textContent = `${Math.round(finishedHeight)} mm tall`;
      if (project.stage === 3) ui.measure.textContent += ` · ${Math.round((1 - this.scale()) * 100)}% shrinkage`;
      return;
    }
    const m = potMetrics(project.pot, project.heightMm, this.scale());
    const parts = [`${Math.round(m.heightMm)} mm H × ${Math.round(m.maxDiameterMm)} mm Ø`];
    if (project.stage === 3) parts.push(`${Math.round((1 - this.scale()) * 100)}% shrunk`);
    if (project.pot.open) {
      parts.push(`~${m.minWallMm.toFixed(1)} mm wall`);
      parts.push(`~${Math.round(m.volumeMl)} mL`);
    }
    ui.measure.textContent = parts.join(' · ');
    if (project.pot.open && m.minWallMm < 2.0) {
      const warn = document.createElement('span');
      warn.className = 'clay-warn';
      warn.textContent = ' · thin wall';
      ui.measure.append(' ', warn);
    } else if (project.stage === 0 && project.pot.wobble > 0.06) {
      const warn = document.createElement('span');
      warn.className = 'clay-warn';
      warn.textContent = ' · off-center';
      ui.measure.append(' ', warn);
    }
  }

  tint(geometry) {
    const { project } = this;
    const body = BODIES[project.body], finish = FINISHES[project.finish];
    const fired = project.stage === 3;
    const baseColor = new THREE.Color(fired ? (finish.color || body.fired) : body.wet);
    if (project.stage === 2) baseColor.lerp(new THREE.Color(0xffdfc7), 0.23);
    const p = geometry.attributes.position;
    const cutMask = geometry.attributes.cutMask;
    const colors = new Float32Array(p.count * 3);
    const shade = new THREE.Color();
    const cutColor = new THREE.Color(body.wet).lerp(new THREE.Color(0xf2dec8), 0.32);
    const accent = new THREE.Color();
    const isPot = project.kind === 'pot';
    const potHeight = isPot ? project.pot.height : 1;
    for (let i = 0; i < p.count; i++) {
      if (cutMask && cutMask.getX(i) > 0.5) {
        const y = p.getY(i);
        const striation = Math.sin(y * 140) * 0.025;
        shade.copy(cutColor).multiplyScalar(1 + striation);
        shade.toArray(colors, i * 3);
        continue;
      }
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const grain = Math.sin(93 * x + 117 * y) * Math.cos(83 * z + 111 * y);
      const speckle = body.speckle && Math.sin(197 * x + 239 * y + 271 * z) > 0.88 ? -0.24 : 0;
      const rings = isPot ? Math.sin(y * 210) * 0.028 : 0;
      shade.copy(baseColor);
      if (fired && isPot && finish.pattern) {
        const u = Math.max(0, Math.min(1, y / potHeight));
        if (finish.pattern === 'burnished') {
          const matteBand = u > 0.45 && u < 0.7 ? 0.16 : 0;
          shade.lerp(accent.setHex(0x1f1b19), 0.25 - matteBand);
        } else if (finish.pattern === 'cobalt') {
          const band = (u > 0.52 && u < 0.6) || (u > 0.9 && u < 0.97);
          const brush = Math.sin(Math.atan2(x, z) * 8 + u * 24) > 0.2 && u > 0.62 && u < 0.84;
          if (band || brush) shade.lerp(accent.setHex(0x234785), 0.82);
        } else if (finish.pattern === 'tenmoku') {
          if (u > 0.93) shade.lerp(accent.setHex(0x9a4b25), (u - 0.93) / 0.07 * 0.85);
          else if (u < 0.09) shade.lerp(accent.set(body.fired), 0.7);
        } else if (finish.pattern === 'celadon') {
          if (u > 0.95) shade.lerp(accent.set(body.fired), 0.35);
          else shade.multiplyScalar(0.94 + u * 0.1);
        } else if (finish.pattern === 'attic') {
          const isBlack = u < 0.16 || u > 0.72 || (u > 0.44 && u < 0.49);
          if (isBlack) shade.setHex(0x211d1a);
        } else if (finish.pattern === 'ash') {
          const drip = Math.sin(Math.atan2(x, z) * 5) * 0.06 + u * 0.12;
          shade.lerp(accent.setHex(0x9e8c72), Math.max(0, 0.35 - drip));
        }
      }
      shade.multiplyScalar(1 + grain * 0.046 + rings + speckle);
      shade.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  rebuild() {
    const { project } = this;
    const geometry = project.kind === 'pot'
      ? potGeometry(project.pot, { cutaway: this.cutaway })
      : clayGeometry(project.field);
    if (geometry) {
      this.tint(geometry);
      this.model.geometry.dispose();
      this.model.geometry = geometry;
      if (project.kind === 'pot') {
        const ghostGeo = this.cutaway ? potGeometry(project.pot, { cutaway: false }) : geometry.clone();
        this.wetGhost.geometry.dispose();
        this.wetGhost.geometry = ghostGeo;
      }
    }
    this.model.visible = !!geometry;
    if (!this.firingAnim) this.model.scale.setScalar(this.scale());
    this.applyInspection();
    this.dirty = false;
    this.metrics();
  }

  hit(event) {
    if (!this.model.visible) return null;
    const rect = this.ui.canvas.getBoundingClientRect();
    this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    this.model.updateWorldMatrix(true, false);
    this.ray.setFromCamera(this.pointer, this.camera);
    return this.ray.intersectObject(this.stroke?.surface ?? this.model)[0] ?? null;
  }

  potPointerPlane(event) {
    const rect = this.ui.canvas.getBoundingClientRect();
    this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
    const normal = this.camera.position.clone().sub(this.orbit.target);
    normal.y = 0;
    if (normal.lengthSq() < 1e-6) normal.set(0, 0, 1);
    else normal.normalize();
    const plane = new THREE.Plane(normal, 0);
    const out = new THREE.Vector3();
    return this.ray.ray.intersectPlane(plane, out);
  }

  potScreenSide(clientX, worldY) {
    const rect = this.ui.canvas.getBoundingClientRect();
    const axis = new THREE.Vector3(0, worldY, 0).project(this.camera);
    const axisX = rect.left + (axis.x * 0.5 + 0.5) * rect.width;
    return clientX >= axisX ? 1 : -1;
  }

  updatePotRing(localY) {
    if (!this.potRing || this.project.kind !== 'pot' || this.tool === 'look' || !this.canUse(this.tool)) {
      if (this.potRing) this.potRing.visible = false;
      return;
    }
    const { pot } = this.project;
    const s = this.scale();
    const y = Math.max(0, Math.min(pot.height, localY));
    const r = interpolateSmooth(pot.radius, y / pot.height) * s;
    this.potRing.visible = true;
    this.potRing.position.set(0, y * s, 0);
    this.potRing.scale.set(r + 0.025, 1, r + 0.025);
  }

  pointerDown(event) {
    if (event.button !== 0 || this.tool === 'look' || this.stroke) return;
    event.stopImmediatePropagation();
    if (!this.canUse(this.tool)) {
      this.announce('Choose a tool suitable for this clay stage, or switch to Orbit.');
      return;
    }
    const pottery = this.project.kind === 'pot';
    if (pottery && ['center', 'open', 'pull', 'trim'].includes(this.tool) && !this.rotating) {
      this.announce('Start the wheel to use this tool.');
      return;
    }
    if (pottery && this.tool === 'pinch' && this.rotating) {
      this.announce('Stop the wheel before pinching the wall.');
      return;
    }
    if (pottery && this.tool === 'open' && this.project.pot.wobble > 0.06) {
      this.announce('Center the lump before opening it.');
      return;
    }
    const hit = this.hit(event);
    if (!hit) return;
    this.checkpoint();
    const point = this.model.worldToLocal(hit.point.clone());
    const s = this.scale();
    this.stroke = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      targetY: hit.point.y / s,
      angle: Math.atan2(point.x, point.z),
      side: pottery ? this.potScreenSide(event.clientX, hit.point.y) : 1,
    };
    // Sample the original surface throughout a stroke so fresh clay cannot climb toward the camera.
    if (!this.isPottery && this.project.kind === 'volume') {
      const surface = new THREE.Mesh(this.model.geometry.clone(), this.material);
      surface.matrixAutoUpdate = false;
      surface.matrixWorld.copy(this.model.matrixWorld);
      this.stroke.surface = surface;
    }
    this.ui.canvas.setPointerCapture(event.pointerId);
    this.mark(hit, 0, 0, event);
    if (pottery && this.tool === 'open') {
      this.announce('Opened the lump. Use Pull wall to lift the clay.');
      this.tool = 'pull';
    } else if (pottery && this.tool === 'center' && this.project.pot.wobble === 0) {
      this.announce('Centered! Switch to Open to hollow the lump.');
    }
    this.refresh();
  }

  pointerMove(event) {
    const stroke = this.stroke;
    if (stroke && stroke.id !== event.pointerId) return;
    if (stroke && this.project.kind === 'pot') {
      const dx = event.clientX - stroke.x, dy = stroke.y - event.clientY;
      if (Math.hypot(dx, dy) < 2) return;
      const planeHit = this.potPointerPlane(event);
      if (planeHit) {
        stroke.targetY = Math.max(0, Math.min(this.project.pot.height + 0.35, planeHit.y / this.scale()));
      } else {
        stroke.targetY = Math.max(0, stroke.targetY + dy * 0.004);
      }
      const across = dx * stroke.side;
      this.mark({ point: { y: stroke.targetY * this.scale() } }, across, dy);
      this.updatePotRing(stroke.targetY);
      if (this.tool === 'trim' || (this.tool === 'pull' && this.rotating && Math.abs(dy) > 3)) {
        const s = this.scale();
        const r = interpolateSmooth(this.project.pot.radius, Math.min(1, stroke.targetY / this.project.pot.height)) * s;
        this.spawnClayBits(new THREE.Vector3(r * stroke.side, stroke.targetY * s, 0), this.tool === 'trim' ? 4 : 2);
      }
      if (this.tool === 'center' && this.project.pot.wobble === 0) {
        this.announce('Centered! Switch to Open to hollow the lump.');
      }
      stroke.x = event.clientX;
      stroke.y = event.clientY;
      return;
    }
    const hit = this.tool !== 'look' && this.canUse(this.tool) ? this.hit(event) : null;
    if (this.project.kind === 'pot') {
      this.cursor.visible = false;
      this.mirrorCursor.visible = false;
      if (hit && event.pointerType !== 'touch') this.updatePotRing(hit.point.y / this.scale());
      else if (this.potRing) this.potRing.visible = false;
    } else {
      if (this.potRing) this.potRing.visible = false;
      this.cursor.visible = !!hit && (event.pointerType !== 'touch' || !!stroke);
      this.cursor.material.color.setHex(['press', 'loop'].includes(this.tool) ? 0x97eaff : 0xffdeab);
      const { footprint } = this.brush(event);
      this.mirrorCursor.visible = this.cursor.visible && this.symmetry;
      if (this.cursor.visible) {
        const normal = (hit.normal ?? hit.face.normal).clone().transformDirection(this.model.matrixWorld);
        this.cursor.position.copy(hit.point).addScaledVector(normal, 0.014);
        this.cursor.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        this.cursor.scale.setScalar(footprint);
        if (this.mirrorCursor.visible) {
          const localPoint = this.model.worldToLocal(hit.point.clone());
          localPoint.x = -localPoint.x;
          const worldMirror = this.model.localToWorld(localPoint);
          const mirrorNormal = (hit.normal ?? hit.face.normal).clone();
          mirrorNormal.x = -mirrorNormal.x;
          mirrorNormal.transformDirection(this.model.matrixWorld);
          this.mirrorCursor.position.copy(worldMirror).addScaledVector(mirrorNormal, 0.014);
          this.mirrorCursor.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), mirrorNormal);
          this.mirrorCursor.scale.setScalar(footprint);
        }
      }
    }
    if (!stroke) return;
    if (!hit) {
      stroke.last = null;
      return;
    }
    this.mark(hit, 0, 0, event);
  }

  brush(event) {
    const radius = 0.11 + Number(this.ui.size.value) * 0.0059;
    const pen = event.pointerType === 'pen' && event.pressure > 0 ? 0.35 + event.pressure : 1;
    const force = Math.min(1, Number(this.ui.pressure?.value ?? 65) / 100 * pen);
    const [offset, strength] = {
      join: [0.35, 0.51 + force * 0.46],
      thumb: [0, 0.24 + force * 0.4],
      loop: [0.51, 0.57 + force * 0.36],
      press: [0.72, 0.76 + force * 0.34],
    }[this.tool] ?? [0, force];
    const footprint = this.tool === 'rib' ? radius : radius * Math.sqrt(strength ** 2 - offset ** 2);
    return { radius, strength, footprint };
  }

  mark(hit, dx, dy, event) {
    const size = Number(this.ui.size.value) / 100;
    if (this.project.kind === 'pot') {
      const amount = this.tool === 'center'
        ? (dx === 0 && dy === 0 ? 0.45 : 0.3)
        : this.tool === 'groove'
          ? (this.project.stage === 0 ? 'cord' : 'groove')
          : 1;
      shapePot(this.project.pot, this.tool, hit.point.y / this.scale(), dx, dy, size, this.stroke.angle, amount);
    } else {
      const point = this.model.worldToLocal(hit.point.clone());
      const normal = hit.normal ?? hit.face.normal;
      const { radius, strength, footprint } = this.brush(event);
      const last = this.stroke.last;
      const distance = last ? point.distanceTo(last.point) : 0;
      const spacing = Math.max(0.025, footprint * 0.28);
      if (last && distance < spacing) return;
      // Don't bridge gaps between separate limbs or opposite sides of a fold.
      const continuous = last && distance < Math.max(0.45, radius * 2) && last.normal.dot(normal) > 0.35;
      const count = continuous ? Math.ceil(distance / spacing) : 1;
      for (let i = 1; i <= count; i++) {
        const t = i / count;
        const p = continuous ? last.point.clone().lerp(point, t) : point;
        const n = continuous ? last.normal.clone().lerp(normal, t).normalize() : normal;
        const power = continuous ? THREE.MathUtils.lerp(last.strength, strength, t) : strength;
        brushClay(this.project.field, this.tool, p.toArray(), n.toArray(), radius, power);
        if (this.symmetry && Math.abs(p.x) > 0.02) {
          brushClay(this.project.field, this.tool, [-p.x, p.y, p.z], [-n.x, n.y, n.z], radius, power);
        }
      }
      this.stroke.last = { point, normal, strength };
    }
    this.dirty = true;
  }

  async load(file) {
    const request = ++this.request;
    this.announce(`Opening ${file.name}…`);
    try {
      if (file.size > MAX_IMPORT_BYTES) throw new Error('Choose a file smaller than 24 MB.');
      let project;
      let message;
      if (/\.clay$/i.test(file.name)) {
        project = openClay(await file.text());
        message = 'Editable clay project opened.';
      } else {
        const buffer = await file.arrayBuffer();
        let data;
        if (/\.glb$/i.test(file.name)) data = await readGlb(buffer);
        else {
          const mesh = await readMesh(buffer, file.name);
          data = { positions: mesh.positions, up: 'z', mm: mesh.units.certain || mesh.format !== 'stl' ? UNIT_MM[mesh.units.unit] : 1 };
        }
        const { positions, heightMm } = prepareClayImport(data);
        project = importClay(positions, data.up);
        project.heightMm = heightMm >= 20 && heightMm <= 500 ? Math.round(heightMm) : 120;
        message = 'Model opened as editable clay. Fine details may soften during remeshing.';
      }
      if (request === this.request) {
        this.cutaway = false;
        this.showWetGhost = false;
        this.replace(project, message);
      }
    } catch (error) {
      if (request === this.request) this.announce(error.message || 'That file could not be opened.');
    }
  }

  exportSourceGeometry() {
    if (this.cutaway && this.project.kind === 'pot') {
      const geometry = potGeometry(this.project.pot, { cutaway: false });
      this.tint(geometry);
      return { geometry, owned: true };
    }
    return { geometry: this.model.geometry, owned: false };
  }

  /* The sculpture, as it would export, into Forge as the head of a bobble head. Forge cuts it flat,
     drills the balance hole up through its centre of mass, and checks that it balances. */
  async sendToBobble() {
    let refined;
    let source;
    try {
      if (this.dirty) this.rebuild();
      if (!this.model.visible) throw new Error('Shape some clay before making a bobble head.');
      source = this.exportSourceGeometry();
      const prepared = prepareClayExport(source.geometry, this.project.heightMm * this.scale(), this.project.field);
      refined = prepared.refined;
      if (!prepared.edges.watertight) throw new Error('This sculpture is not a closed solid yet, so Forge could not drill it. Smooth any paper-thin parts and try again.');
      const name = this.filename();
      await sendAndOpen(new URL('../../../forge.html?part=bobble-head', location.href).href, { bytes: new Uint8Array(writeBinaryStl(prepared.printable, name)), filename: name + '.stl', from: 'Clay Studio' });
      this.announce('Opened in Forge as a bobble head.');
    } catch (error) {
      this.announce(error.message || 'The sculpture could not be sent to Forge.');
    } finally {
      if (source?.owned) source.geometry.dispose();
      refined?.dispose();
    }
  }

  async sendToPrintPrep() {
    let refined;
    let source;
    try {
      if (this.dirty) this.rebuild();
      if (!this.model.visible) throw new Error('Shape some clay before sending to Print Prep.');
      source = this.exportSourceGeometry();
      const height = this.project.heightMm * this.scale();
      const prepared = prepareClayExport(source.geometry, height, this.project.field);
      refined = prepared.refined;
      const name = `${this.filename()}-${Math.round(height)}mm`;
      await sendAndOpen(new URL('../../../print-prep.html', location.href).href, {
        bytes: new Uint8Array(writeBinaryStl(prepared.printable, name)),
        filename: name + '.stl',
        from: this.isPottery ? 'Pottery Studio' : 'Clay Studio',
      });
      this.announce('Opened in Print Prep.');
    } catch (error) {
      this.announce(error.message || 'The model could not be sent to Print Prep.');
    } finally {
      if (source?.owned) source.geometry.dispose();
      refined?.dispose();
    }
  }

  async exportModel() {
    const { ui } = this;
    let precise;
    let source;
    const wasSilhouette = this.silhouette;
    try {
      if (this.dirty) this.rebuild();
      if (!this.model.visible) throw new Error('Shape some clay before exporting.');
      if (wasSilhouette) { this.silhouette = false; this.applyInspection(); }
      const format = ui.format.value;
      const height = this.project.heightMm * this.scale();
      source = this.exportSourceGeometry();
      const { printable, edges, refined } = prepareClayExport(source.geometry, height, this.project.field);
      precise = refined;
      if (precise && format === 'glb') this.tint(precise);
      const geometry = precise || source.geometry;
      const name = this.filename();
      if (format === 'stl') saveFile(writeBinaryStl(printable, name), name + '.stl', 'model/stl');
      if (format === 'obj') saveFile(writeObj([{ positions: printable, name }]), name + '.obj', 'model/obj');
      if (format === 'glb') {
        const result = await clayGlb(geometry, this.material, height, name);
        saveFile(result, name + '.glb', 'model/gltf-binary');
      }
      this.announce(edges.watertight ? `${format.toUpperCase()} exported · ${Math.round(height)} mm tall · closed mesh.` :
        `${format.toUpperCase()} exported. Repair open or non-manifold edges in your slicer or 3D editor.`);
    } catch (error) {
      this.announce(error.message || 'The model could not be exported.');
    } finally {
      if (wasSilhouette) { this.silhouette = true; this.applyInspection(); }
      if (source?.owned) source.geometry.dispose();
      precise?.dispose();
    }
  }
}

for (const root of document.querySelectorAll('[data-clay-studio]')) {
  try {
    new ClayStudio(root);
  } catch (error) {
    root.querySelector('[data-control="status"]').textContent = 'The 3D viewport needs WebGL. Open this lesson in a browser with hardware acceleration enabled.';
    console.error(error);
  }
}
