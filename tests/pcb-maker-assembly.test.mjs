import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../assets/vendor/three-bundle.min.js';
import { boardProfile, maskGeometry, mountHardware } from '../assets/js/lessons/pcb-maker-3d.mjs';
import { clonePreset, PRESET_ORDER } from '../assets/js/lessons/pcb-maker-engine.js';
import { BOARD_THICKNESS } from '../assets/js/lessons/pcb-maker-shell.mjs';

test('mask and substrate share open bores and registered face coordinates on every preset', () => {
  const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  for (const key of PRESET_ORDER) {
    const project = clonePreset(key);
    const before = JSON.stringify(project);
    const { shape, drills } = boardProfile(project);
    assert.ok(drills.length);
    const mask = maskGeometry(shape, project.board);
    const core = new THREE.ExtrudeGeometry(shape, { depth: BOARD_THICKNESS, bevelEnabled: false, curveSegments: 8 });
    core.rotateX(Math.PI / 2);
    const { position, uv } = mask.attributes;
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(uv.getX(i) - .5 - position.getX(i)/project.board.width) < 1e-5);
      assert.ok(Math.abs(uv.getY(i) - .5 + position.getZ(i)/project.board.height) < 1e-5);
    }
    for (const geo of [mask, core]) {
      const mesh = new THREE.Mesh(geo, material);
      const cast = (x,z) => new THREE.Raycaster(new THREE.Vector3(x,10,z), new THREE.Vector3(0,-1,0)).intersectObject(mesh);
      for (const d of drills) assert.equal(cast(d.x,d.z).length, 0, key);
      assert.ok(cast(0, -project.board.height / 2 + .2).length);
      geo.dispose();
    }
    assert.equal(JSON.stringify(project), before);
  }
  material.dispose();
});

test('M3 post sits flush under the board with its screw on top', () => {
  const { drills } = boardProfile(clonePreset('blank'));
  assert.equal(drills.length, 4);
  const hardware = mountHardware(drills[0]);
  const post = new THREE.Box3().setFromObject(hardware.children[0]);
  assert.ok(Math.abs(post.max.y + BOARD_THICKNESS / 2) < 1e-6);
  assert.equal(post.max.y - post.min.y, 6);
  assert.equal(hardware.children[1].position.y, BOARD_THICKNESS / 2);
  assert.equal(hardware.userData.partId, 'h1');
});
