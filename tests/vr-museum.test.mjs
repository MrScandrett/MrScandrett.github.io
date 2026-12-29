import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THREE as T, STLLoader } from '../assets/vendor/three-bundle.min.js';
import { curate, buildMuseum } from '../assets/js/vr/museum.mjs';

test('museum hangs each work once, with reachable exhibits and real STL models', () => {
  const projects = JSON.parse(readFileSync('apps/manifest.json'));
  const wings = curate(projects);
  const scene = new T.Scene();
  const frames = [], models = [];
  const { floors, walls } = buildMuseum(T,scene,wings,{
    label() {},
    frame(parent,p,x,y,z,yaw) {
      const mesh = new T.Mesh(new T.PlaneGeometry(1.15,.72));
      mesh.position.set(x,y,z);
      mesh.rotation.y = yaw;
      parent.add(mesh);
      frames.push({mesh,p});
    },
    sculpture(x,slug,file) {
      assert.ok(projects.some(p => p.slug === slug));
      const data = readFileSync('apps/'+slug+'/assets/models/'+file);
      const geometry = new STLLoader().parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.length));
      geometry.center();
      assert.ok(geometry.boundingBox.getSize(new T.Vector3()).length()>0);
      models.push(slug);
    }
  });
  assert.equal(models.length,2);
  assert.deepEqual(frames.map(f=>f.p.slug).sort(),projects.map(p=>p.slug).sort());
  scene.updateMatrixWorld(true);
  for (const {mesh} of frames) {
    const origin = mesh.getWorldPosition(new T.Vector3());
    const normal = mesh.getWorldDirection(new T.Vector3());
    origin.addScaledVector(normal,2.92).setY(1.6);
    const down = new T.Raycaster(origin,new T.Vector3(0,-1,0));
    assert.equal(new Set(down.intersectObjects(floors).map(hit => hit.object)).size,1);
    const ray = new T.Raycaster(origin,mesh.getWorldPosition(new T.Vector3()).sub(origin).normalize());
    assert.ok(ray.intersectObjects([...walls,mesh])[0]?.object === mesh);
  }
});
