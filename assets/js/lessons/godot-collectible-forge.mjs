import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../../js/sim-kit-three.mjs';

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
  let textureMap = null;
  let haloMesh = null;

  const disposeModel = () => {
    if (!model) return;
    model.traverse(child => {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
      else child.material?.dispose();
    });
    modelRoot.remove(model);
    textureMap?.dispose();
    textureMap = null;
    haloMesh = null;
  };

  const makeTexture = (kind, color) => {
    if (kind === 'smooth') return null;
    const textureCanvas = document.createElement('canvas');
    textureCanvas.width = textureCanvas.height = 128;
    const context = textureCanvas.getContext('2d');
    context.fillStyle = color;
    context.fillRect(0, 0, 128, 128);
    context.globalAlpha = 0.28;
    context.strokeStyle = '#071e2c';
    context.fillStyle = '#ffffff';
    context.lineWidth = 7;
    if (kind === 'stripes') {
      for (let x = -128; x < 256; x += 34) {
        context.beginPath(); context.moveTo(x, 128); context.lineTo(x + 128, 0); context.stroke();
      }
    }
    if (kind === 'grid') {
      context.lineWidth = 3;
      for (let p = 0; p <= 128; p += 24) {
        context.beginPath(); context.moveTo(p, 0); context.lineTo(p, 128);
        context.moveTo(0, p); context.lineTo(128, p); context.stroke();
      }
    }
    if (kind === 'stone') {
      for (let i = 0; i < 90; i += 1) {
        const size = 1 + (i % 5);
        context.beginPath(); context.arc((i * 47) % 128, (i * 83) % 128, size, 0, Math.PI * 2); context.fill();
      }
    }
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
  };

  const normalizeShape = shape => {
    if (shape === 'diamond') return 'crystal';
    if (shape === 'coin') return 'sphere';
    if (shape === 'key') return 'capsule';
    return shape;
  };

  const geometryFor = shape => {
    const mapped = normalizeShape(shape);
    if (mapped === 'sphere') return new THREE.SphereGeometry(0.95, 32, 20);
    if (mapped === 'cube') return new THREE.BoxGeometry(1.58, 1.58, 1.58, 2, 2, 2);
    if (mapped === 'capsule') return new THREE.CapsuleGeometry(0.64, 0.96, 10, 24);
    if (mapped === 'ring') return new THREE.TorusGeometry(0.8, 0.27, 16, 42);
    return new THREE.OctahedronGeometry(1.12, 0);
  };

  const materialFor = (color = state.color, detail = false) => {
    if (!detail) textureMap = makeTexture(state.texture, state.color);
    return new THREE.MeshStandardMaterial({
      color,
      map: detail ? null : textureMap,
      roughness: detail ? 0.2 : state.roughness,
      metalness: detail ? 0.65 : Math.max(0.1, 0.52 - state.roughness * 0.35),
      emissive: state.glow ? new THREE.Color(color).multiplyScalar(detail ? 0.28 : 0.16) : new THREE.Color(0x000000),
      emissiveIntensity: state.glow ? 1.35 : 0
    });
  };

  const buildModel = () => {
    disposeModel();
    model = new THREE.Group();
    const body = new THREE.Mesh(geometryFor(state.shape), materialFor());
    body.castShadow = true;
    body.receiveShadow = true;
    model.add(body);
    rimLight.color.set(state.color);

    if (state.detail === 'halo') {
      haloMesh = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.08, 12, 48), materialFor('#ffd166', true));
      haloMesh.rotation.x = Math.PI / 2.7;
      model.add(haloMesh);
    }
    if (state.detail === 'core') {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), materialFor('#ffffff', true));
      model.add(core);
    }
    if (state.detail === 'fins') {
      [-1, 1].forEach(side => {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 4), materialFor('#ffd166', true));
        fin.position.x = side * 1.05;
        fin.rotation.z = side * Math.PI / 2;
        model.add(fin);
      });
    }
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
