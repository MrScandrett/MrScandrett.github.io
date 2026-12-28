/* The 3D stage behind the labs in lessons 3 to 6 of the Game Studio 3D pathway. It is the engine's own view: the same level
 * drawing, sky, lamps, shadows and character as game-studio.html, at the same scale (1 unit = 1 m, floor squares are 1 m).
 *
 *   const stage = await openStage(canvas, scene);
 *   stage.world                         // the engine's world: collisions, slides, lamps
 *   stage.people([{ id, color, body }], dt);   stage.speak(id, 'Hey!');
 *   stage.fit(points, direction, target);      // move the camera back until every point is in view
 *   stage.render(dt, { focus });  stage.px([x, y, z])  // where a place is on screen, for labels drawn on stage.ctx
 */
import { createWorld } from '../rosetta3d/controller.mjs';
import { createCrowdView } from '../rosetta3d/crowd-view.mjs';
import { createLevelView } from '../rosetta3d/level-view.mjs';
import { createLightView } from '../rosetta3d/light-view.mjs';
import { FORMAT, validateScene } from '../rosetta3d/scene.mjs';

const FIGURE = new URL('../../models/animation-studio/quaternius-human.glb', import.meta.url).href;
export const LABEL = '700 12px "JetBrains Mono", ui-monospace, monospace';

export const box = (id, pos, size, color, more = {}) => ({ id, type: 'box', pos, size, color, ...more });
/* A block given by its footprint centre and the height of its top. */
export const block = (id, x, z, w, d, top, color, more) => box(id, [x, top / 2, z], [w, top, d], color, more);
export const makeScene = (name, objects, more = {}) => validateScene({ format: FORMAT, version: 1, name, units: 'm', up: 'Y', bounds: 60, spawn: { pos: [0, 0, 0], yaw: 0 }, objects, zones: [], ...more });
/* A body for the crowd view, for figures a lab moves itself. */
export const makeBody = (config = {}) => ({ pos: [0, 0, 0], vel: [0, 0, 0], yaw: 0, speed: 0, state: 'idle', grounded: true, crouched: false, landings: 0, config: { walkSpeed: 1.8, runSpeed: 4.5, ...config } });

function notice(canvas, text) {
  const p = document.createElement('p');
  p.className = 'gs-stage-note'; p.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;margin:0;padding:1.5rem;color:#d9efff;text-align:center;pointer-events:none'; p.setAttribute('role', 'status'); p.textContent = text;
  canvas.parentElement.append(p);
  return p;
}

export async function openStage(canvas, scene, { fov = 38 } = {}) {
  const note = notice(canvas, 'Loading the 3D view…');
  let kit, view;
  try {
    const [bundle, { createScene }] = await Promise.all([import('../../vendor/three-bundle.min.js'), import('../sim-kit-three.mjs')]);
    kit = bundle; view = createScene(canvas, { THREE: kit.THREE, fov, near: 0.05, far: 200 });
  } catch (error) {
    note.textContent = 'This lab needs 3D graphics, and this browser has them switched off. The lesson below still works.';
    throw error;
  }
  const { THREE } = kit, { camera, renderer } = view;
  const world = createWorld(scene), folk = new THREE.Group(), extras = new THREE.Group();
  view.scene.add(folk, extras);
  const levelView = createLevelView(THREE, view.scene, { isDone: () => false });
  levelView.sync(scene);
  const lights = createLightView(THREE, view, levelView); lights.sync(scene);
  const crowd = createCrowdView(kit, folk, FIGURE);

  // Labels go on a flat canvas over the 3D one, so they stay sharp and the same size.
  const top = document.createElement('canvas');
  top.className = 'gs-stage-labels'; top.style.cssText = 'position:absolute;inset:0;pointer-events:none'; top.setAttribute('aria-hidden', 'true');
  canvas.after(top);
  const labels = window.SimKit.canvas2d(top, { box: canvas.parentElement });
  const at = new THREE.Vector3(), ray = new THREE.Raycaster();
  let seconds = 0;
  note.remove();

  const stage = {
    THREE, view, camera, renderer, world, extras, folk, levelView,
    get ctx() { return labels.ctx; }, get width() { return labels.width; }, get height() { return labels.height; },
    load(next) { world.load(next); levelView.sync(next); lights.sync(next); },
    people(list, dt, alpha = 1) { crowd.draw(list.map((p) => ({ away: false, still: false, ...p, data: { id: p.id, color: p.color, height: p.height || 1.7 } })), dt, { alpha }); },
    speak: crowd.speak,
    look(eye, target) { camera.position.set(...eye); camera.lookAt(...target); },
    /* Stand in `direction` from the target, just far enough back to see every point. */
    fit(points, direction, target, margin = 0.96) {
      const length = Math.hypot(...direction), way = direction.map((v) => v / length);
      let near = 2, far = 90;
      for (let i = 0; i < 18; i++) {
        const mid = (near + far) / 2;
        stage.look(target.map((v, k) => v + way[k] * mid), target); camera.updateMatrixWorld();
        const seen = points.every((p) => { at.set(...p).project(camera); return at.z < 1 && Math.abs(at.x) < margin && Math.abs(at.y) < margin; });
        if (seen) far = mid; else near = mid;
      }
      stage.look(target.map((v, k) => v + way[k] * far), target); camera.updateMatrixWorld();
    },
    px(point) { at.set(...point).project(camera); return { x: (at.x + 1) / 2 * labels.width, y: (1 - at.y) / 2 * labels.height, front: at.z < 1 }; },
    /* What is under the pointer: { from, dir } for world.raycast, plus where that ray meets the floor. */
    ray(event) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((event.clientX - r.left) / r.width * 2 - 1, 1 - (event.clientY - r.top) / r.height * 2), camera);
      const from = ray.ray.origin.toArray(), dir = ray.ray.direction.toArray(), t = dir[1] < 0 ? -from[1] / dir[1] : 0;
      return { from, dir, floor: from.map((v, i) => v + dir[i] * t) };
    },
    /* Call before placing the camera. True when the shape of the view has changed. */
    size() { return view.syncSize(); },
    render(dt, { focus = [0, 0, 0] } = {}) {
      seconds += dt; levelView.showParts(world.parts); levelView.moveMovers(world.movers, 1);
      lights.update(dt, { focus, seconds });
      renderer.render(view.scene, camera);
      labels.ctx.clearRect(0, 0, labels.width, labels.height);
    },
    /* A label with a dark plate behind it, readable over any picture. */
    label(text, x, y, { color = '#eaf6ff', plate = 'rgba(8,24,36,.78)', align = 'center' } = {}) {
      const g = labels.ctx; g.font = LABEL; g.textAlign = 'left'; g.textBaseline = 'middle';
      const wide = g.measureText(text).width + 12, left = Math.min(labels.width - wide - 4, Math.max(4, align === 'center' ? x - wide / 2 : x));
      g.fillStyle = plate; g.beginPath(); g.roundRect(left, y - 10, wide, 20, 6); g.fill();
      g.fillStyle = color; g.fillText(text, left + 6, y + 0.5);
    },
    paint: (color, more = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, ...more }),
    add(geometry, material) { const mesh = new THREE.Mesh(geometry, material); extras.add(mesh); return mesh; },
    /* A round bar between two places: a sight line or a camera arm. */
    rod(color, radius = 0.03) {
      const mesh = stage.add(new THREE.CylinderGeometry(radius, radius, 1, 8), stage.paint(color)), up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3();
      return { mesh, set(a, b) { way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = way.length(); mesh.visible = l > 0.01; if (!mesh.visible) return; mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); mesh.scale.y = l; mesh.quaternion.setFromUnitVectors(up, way.divideScalar(l)); } };
    },
    /* A flat band painted on the floor along a list of [x, z] points. */
    ribbon(color, width = 0.12, most = 80, height = 0.05) {
      const spots = new Float32Array(most * 18), geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(spots, 3));
      const mesh = stage.add(geometry, stage.paint(color, { side: THREE.DoubleSide })); mesh.frustumCulled = false;
      return { mesh, set(points) {
        let n = 0;
        for (let i = 1; i < points.length && n < most; i++) {
          const [ax, az] = points[i - 1], [bx, bz] = points[i], l = Math.hypot(bx - ax, bz - az); if (l < 1e-3) continue;
          const x = -(bz - az) / l * width / 2, z = (bx - ax) / l * width / 2;
          spots.set([ax + x, height, az + z, bx + x, height, bz + z, bx - x, height, bz - z, ax + x, height, az + z, bx - x, height, bz - z, ax - x, height, az - z], n++ * 18);
        }
        geometry.setDrawRange(0, n * 6); geometry.attributes.position.needsUpdate = true;
      } };
    },
  };
  return stage;
}
