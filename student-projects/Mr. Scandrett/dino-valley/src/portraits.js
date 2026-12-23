/*
 * portraits — paints each species onto a stone disc in ochre, using the same
 * models that walk the valley, so the picture always matches the animal.
 */
import * as THREE from 'three';

const SIZE = 160;
const CHARCOAL = [44, 24, 14];
const OCHRE = [186, 92, 34];
const CREAM = [255, 226, 168];

const blend = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);

export function paintPortraits(renderer, templates) {
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(-2, 4, 2);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x555555, 1.1), key);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { samples: 4 });
  const pixels = new Uint8Array(SIZE * SIZE * 4);
  const clearColour = renderer.getClearColor(new THREE.Color());
  const clearAlpha = renderer.getClearAlpha();
  const portraits = {};

  renderer.setClearColor(0x000000, 0);
  for (const [kind, template] of Object.entries(templates)) {
    scene.add(template);
    const box = new THREE.Box3().setFromObject(template);
    const centre = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    // Three-quarter view from the front; every model faces −Z.
    camera.position.set(centre.x - 60, centre.y + 22, centre.z - 48);
    camera.lookAt(centre);
    const reach = Math.max(size.z * 0.44, size.y * 0.62, size.x * 0.6);
    Object.assign(camera, { left: -reach, right: reach, top: reach, bottom: -reach });
    camera.updateProjectionMatrix();

    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
    scene.remove(template);
    portraits[kind] = toPigment(pixels);
  }

  renderer.setRenderTarget(null);
  renderer.setClearColor(clearColour, clearAlpha);
  target.dispose();
  return portraits;
}

function toPigment(pixels) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext('2d');
  const image = context.createImageData(SIZE, SIZE);

  // Stretch each animal to the full range: some are dark all over.
  let low = 1;
  let high = 0;
  const tones = new Float32Array(SIZE * SIZE);
  for (let i = 0; i < tones.length; i += 1) {
    if (pixels[i * 4 + 3] < 200) continue;
    const light = (pixels[i * 4] * 0.3 + pixels[i * 4 + 1] * 0.59 + pixels[i * 4 + 2] * 0.11) / 255;
    tones[i] = Math.sqrt(light);
    low = Math.min(low, tones[i]);
    high = Math.max(high, tones[i]);
  }

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const from = (SIZE - 1 - y) * SIZE + x; // GPU rows run bottom to top
      const to = (y * SIZE + x) * 4;
      const tone = Math.min(1, Math.max(0, (tones[from] - low) / Math.max(0.05, high - low)));
      const [r, g, b] = tone < 0.45 ? blend(CHARCOAL, OCHRE, tone / 0.45) : blend(OCHRE, CREAM, (tone - 0.45) / 0.55);
      image.data[to] = r;
      image.data[to + 1] = g;
      image.data[to + 2] = b;
      image.data[to + 3] = pixels[from * 4 + 3];
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}
