import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../../js/sim-kit-three.mjs';
import { buildCollectible, normalizeShape } from './game-studio-collectible-model.mjs';

const forge = document.querySelector('[data-asset-forge]');
if (forge) {
  const canvas = forge.querySelector('[data-model-canvas]');
  const stage = createScene(canvas, { THREE, fov: 38, clearColor: 0x061824, maxDpr: 2 });
  const { renderer, scene, camera } = stage;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 3.2;
  controls.maxDistance = 8.2;
  controls.target.set(0, 0.12, 0);

  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    dimension: '2.5d',
    world: 'skyway',
    shape: 'crystal',
    detail: 'none',
    color: '#69e6ff',
    texture: 'smooth',
    width: 1,
    height: 1.2,
    depth: 0.65,
    twist: 15,
    roughness: 0.35,
    glow: true,
    showHitbox: false
  };

  scene.add(new THREE.HemisphereLight(0xc2ecff, 0x173244, 2.4));
  const keyLight = new THREE.DirectionalLight(0xffffff, 3.2);
  keyLight.position.set(4, 6, 5);
  keyLight.castShadow = true;
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x69e6ff, 18, 10);
  rimLight.position.set(-3.2, 1.8, 3);
  scene.add(rimLight);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 64),
    new THREE.MeshStandardMaterial({ color: 0x102f42, roughness: 0.92, metalness: 0.08 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.42;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(6.2, 16, 0x4e93b5, 0x20475e);
  grid.position.y = -1.4;
  scene.add(grid);

  const modelRoot = new THREE.Group();
  scene.add(modelRoot);

  // Translucent Area3D CollisionShape3D wireframe cage
  const hitboxGroup = new THREE.Group();
  const hitBoxGeo = new THREE.BoxGeometry(2.5, 2.6, 1.6);
  const hitEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(hitBoxGeo),
    new THREE.LineBasicMaterial({ color: 0x65e49b, transparent: true, opacity: 0.95 })
  );
  const hitFill = new THREE.Mesh(
    hitBoxGeo,
    new THREE.MeshBasicMaterial({ color: 0x65e49b, transparent: true, opacity: 0.08, depthWrite: false })
  );
  hitboxGroup.add(hitEdges, hitFill);
  hitboxGroup.visible = state.showHitbox;
  scene.add(hitboxGroup);

  let model = null;
  let made = null;
  let haloMesh = null;

  const buildModel = () => {
    made?.dispose();
    made = buildCollectible(THREE, state);
    model = made.group;
    haloMesh = made.halo;
    rimLight.color.set(state.color);
    modelRoot.add(model);
    updateTransform();
  };

  const updateTransform = () => {
    if (!model) return;
    const flatDepth = state.dimension === '2d' ? 0.12 : state.depth;
    model.scale.set(state.width, state.height, flatDepth);
    model.rotation.y = THREE.MathUtils.degToRad(state.twist);
    hitboxGroup.scale.set(
      Math.max(0.85, state.width * 0.92),
      Math.max(0.85, state.height * 0.95),
      Math.max(0.35, flatDepth * 1.15)
    );
  };

  const updateCamera = () => {
    controls.enabled = state.dimension !== '2d';
    controls.enableRotate = state.dimension !== '2d';
    if (state.dimension === '2d') camera.position.set(0, 0.1, 6.1);
    if (state.dimension === '2.5d') camera.position.set(4.1, 3.1, 5.4);
    if (state.dimension === '3d') camera.position.set(3.6, 2.3, 5.0);
    camera.lookAt(0, 0.12, 0);
    controls.target.set(0, 0.12, 0);
    controls.update();
    const viewMode = forge.querySelector('[data-view-mode]');
    const viewHint = forge.querySelector('[data-view-hint]');
    if (viewMode) viewMode.textContent = state.dimension === '2d' ? '2D FRONT VIEW' : state.dimension === '2.5d' ? '2.5D ISOMETRIC' : '3D ORBIT VIEW';
    if (viewHint) viewHint.textContent = state.dimension === '2d' ? 'Front view locked · scroll to zoom' : 'Drag to orbit · scroll to zoom';
    updateTransform();
  };

  const setActive = (selector, value, key) => {
    forge.querySelectorAll(selector).forEach(button => {
      const match = button.dataset[key] === value;
      button.classList.toggle('is-active', match);
      if (button.hasAttribute('aria-pressed')) button.setAttribute('aria-pressed', String(match));
    });
  };

  forge.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.shape) {
      state.shape = button.dataset.shape;
      setActive('[data-shape]', state.shape, 'shape');
      buildModel();
    }
    if (button.dataset.color) {
      state.color = button.dataset.color;
      forge.querySelector('[data-custom-color]').value = state.color;
      setActive('[data-color]', state.color, 'color');
      buildModel();
    }
    if (button.matches('[data-forge-hitbox]')) {
      state.showHitbox = !state.showHitbox;
      hitboxGroup.visible = state.showHitbox;
      button.setAttribute('aria-pressed', String(state.showHitbox));
    }
    if (button.matches('[data-deploy-model]')) {
      window.dispatchEvent(new CustomEvent('collectible-model-deployed', { detail: { ...state } }));
      const status = forge.querySelector('[data-deploy-status]');
      if (status) status.textContent = `${state.shape} deployed to the ${state.world} (${state.dimension}) runner!`;
      const prev = button.textContent;
      button.textContent = 'Deployed ✓';
      window.setTimeout(() => { button.textContent = prev === 'Deployed ✓' ? 'Deploy to Runner →' : prev; }, 1350);
    }
  });

  forge.addEventListener('input', event => {
    const input = event.target;
    if (input.dataset.mold) {
      state[input.dataset.mold] = Number(input.value);
      const output = forge.querySelector(`[data-output="${input.dataset.mold}"]`);
      if (output) output.textContent = input.dataset.mold === 'twist' ? `${input.value}°` : Number(input.value).toFixed(2);
      updateTransform();
    }
    if (input.dataset.material === 'roughness') {
      state.roughness = Number(input.value);
      const out = forge.querySelector('[data-output="roughness"]');
      if (out) out.textContent = state.roughness.toFixed(2);
      buildModel();
    }
    if (input.dataset.material === 'glow') {
      state.glow = input.checked;
      buildModel();
    }
    if (input.matches('[data-custom-color]')) {
      state.color = input.value;
      forge.querySelectorAll('[data-color]').forEach(b => b.classList.remove('is-active'));
      buildModel();
    }
  });

  forge.addEventListener('change', event => {
    const input = event.target;
    if (input.matches('[data-detail]')) { state.detail = input.value; buildModel(); }
    if (input.matches('[data-texture]')) { state.texture = input.value; buildModel(); }
  });

  // Sync from global studio controls (dimension / world / hitbox / code edits)
  window.addEventListener('collectible-dimension-change', event => {
    if (event.detail.dimension) { state.dimension = event.detail.dimension; updateCamera(); }
    if (event.detail.world) state.world = event.detail.world;
    if (typeof event.detail.showHitboxes === 'boolean') {
      state.showHitbox = event.detail.showHitboxes;
      hitboxGroup.visible = state.showHitbox;
      const btn = forge.querySelector('[data-forge-hitbox]');
      if (btn) btn.setAttribute('aria-pressed', String(state.showHitbox));
    }
  });

  window.addEventListener('collectible-code-synced', event => {
    const { color, shape } = event.detail || {};
    if (color && /^#[0-9a-f]{6}$/i.test(color)) {
      state.color = color.toLowerCase();
      const picker = forge.querySelector('[data-custom-color]');
      if (picker) picker.value = state.color;
      setActive('[data-color]', state.color, 'color');
    }
    if (shape) {
      state.shape = normalizeShape(shape);
      setActive('[data-shape]', state.shape, 'shape');
    }
    buildModel();
  });

  updateCamera();
  buildModel();

  let previous = performance.now();
  const animate = now => {
    const delta = Math.min((now - previous) / 1000, 0.05);
    previous = now;
    if (!forge.hidden && canvas.clientWidth > 0 && canvas.clientHeight > 0) {
      stage.syncSize();
      const rm = reducedMotion();
      if (model && !rm) {
        if (state.dimension === '3d') modelRoot.rotation.y += delta * 0.42;
        else modelRoot.rotation.y += (0 - modelRoot.rotation.y) * Math.min(1, delta * 6);
        modelRoot.position.y = Math.sin(now * 0.0024) * 0.09;
        hitboxGroup.position.y = modelRoot.position.y;
        if (haloMesh) haloMesh.rotation.z += delta * 0.9;
      } else {
        modelRoot.position.y = 0;
        hitboxGroup.position.y = 0;
      }
      controls.update();
      renderer.render(scene, camera);
    }
    (window.SimKit ? window.SimKit.frame(canvas, animate) : requestAnimationFrame(animate));
  };
  (window.SimKit ? window.SimKit.frame(canvas, animate) : requestAnimationFrame(animate));
}
