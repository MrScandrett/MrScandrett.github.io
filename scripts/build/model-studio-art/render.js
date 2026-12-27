// Lights and photographs the models. Runs in the browser page that build-model-studio-art.mjs opens.
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MODELS as STUDIO } from './models.js';
import { TOOLS } from './tools.js';

const MODELS = { ...STUDIO, ...TOOLS };

const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.toneMapping = T.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const room = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

function stage(reach) {
  const scene = new T.Scene();
  scene.environment = room;
  scene.environmentIntensity = 0.62;
  const sun = new T.DirectionalLight(0xfff3e2, 2.3);
  sun.position.set(-3, 6, 4.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 7;
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach });
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.24 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(sun, floor);
  return scene;
}
/** One model, one unit in radius, standing on the floor and turning about its own middle. */
function place(id) {
  const model = MODELS[id](), turn = new T.Group(), inner = new T.Group();
  model.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
  inner.add(model); turn.add(inner);
  const b = new T.Box3().setFromObject(model), size = b.getSize(new T.Vector3()), mid = b.getCenter(new T.Vector3());
  model.position.sub(new T.Vector3(mid.x, b.min.y, mid.z));
  inner.scale.setScalar(2 / size.length() * 1.12 * (model.userData.scale ?? 1));
  turn.userData.height = size.y * inner.scale.x;
  return turn;
}
const shot = (scene, camera, w, h) => { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.render(scene, camera); return renderer.domElement; };

window.ids = Object.keys(MODELS);
window.tools = Object.keys(TOOLS);
/** `frames` pictures side by side, the model turning from left to right; one frame faces the front. */
window.picture = (id, size, frames) => {
  const scene = stage(2), turn = place(id), camera = new T.PerspectiveCamera(24, 1, 0.1, 50), sheet = document.createElement('canvas');
  scene.add(turn);
  const h = turn.userData.height;
  camera.position.set(0, h / 2 + 2.1, 5.2); camera.lookAt(0, h / 2 - 0.03, 0);
  sheet.width = size * frames; sheet.height = size;
  for (let i = 0; i < frames; i++) {
    turn.rotation.y = -0.48 + (frames > 1 ? (i / (frames - 1) - 0.5) * 1.5 : 0);
    sheet.getContext('2d').drawImage(shot(scene, camera, size * 2, size * 2), i * size, 0, size, size);
  }
  return sheet.toDataURL('image/png');
};
/** The opening picture: [id, x, z, scale, turn]. */
window.group = (cast, w, h) => {
  const scene = stage(5), camera = new T.PerspectiveCamera(22, w / h, 0.1, 60);
  for (const [id, x, z, scale, angle] of cast) { const o = place(id); o.position.set(x, 0, z); o.scale.setScalar(scale); o.rotation.y = angle; scene.add(o); }
  camera.position.set(0, 2.9, 11.5); camera.lookAt(0, 0.95, 0);
  const sheet = Object.assign(document.createElement('canvas'), { width: w, height: h });
  sheet.getContext('2d').drawImage(shot(scene, camera, w * 2, h * 2), 0, 0, w, h);
  return sheet.toDataURL('image/png');
};
window.ready = true;
