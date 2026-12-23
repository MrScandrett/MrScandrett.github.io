import test from 'node:test';
import assert from 'node:assert/strict';
import { THREE } from '../assets/vendor/three-bundle.min.js';
import { buildSpecimen,disposeSpecimen } from '../assets/js/lessons/rock-specimen-models.mjs';
import { drawSoftware } from '../assets/js/lessons/rock-specimen-viewer.mjs';
import '../assets/js/lessons/rock-specimens-data.js';

test('all specimens have finite, bounded, renderable 3D geometry at multiple viewpoints', () => {
  for (const spec of globalThis.RockSpecimens.specimens) {
    const model=buildSpecimen(THREE,spec);
    const size=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
    assert.ok(size.length()>0 && size.length()<6,spec.id);
    model.traverse(obj=>{
      if(obj.isMesh) {
        assert.ok(obj.geometry.attributes.position.count>=3,spec.id);
        assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite),spec.id);
      }
    });
    let drawn=0;
    const ctx={clearRect(){drawn=0;},beginPath(){},moveTo(x,y){assert.ok(Number.isFinite(x+y));},lineTo(x,y){assert.ok(Number.isFinite(x+y));},closePath(){},fill(){drawn++;},stroke(){}};
    const camera=new THREE.PerspectiveCamera(38,1,.1,100);
    for(const pos of [[3.2,2.25,4.6],[-3.2,3,-4.6]]) {
      camera.position.set(...pos);camera.lookAt(0,0,0);
      assert.ok(drawSoftware(ctx,model,camera,320,320)>0,spec.id);
      assert.ok(drawn>0,spec.id);
    }
    disposeSpecimen(model);
  }
});
