import test from 'node:test';
import assert from 'node:assert/strict';
import {readModel,writeModel,disposeModel} from '../assets/js/office/model-converter.mjs';

globalThis.self = globalThis;
globalThis.ProgressEvent ??= class extends Event {};
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
  async readAsDataURL(blob) {
    this.result = 'data:'+blob.type+';base64,'+Buffer.from(await blob.arrayBuffer()).toString('base64');
    this.onloadend();
  }
};
const source = new File(['v 1 0 0\nv 3 0 0\nv 1 3 0\nv 1 0 4\nf 1 3 2\nf 1 2 4\nf 2 3 4\nf 3 1 4\n'],'solid.obj');
const formats = ['stl','obj','ply','glb','gltf'];
for (const ext of formats) test(ext+' round trips to every mesh format',async()=>{
  const original = await readModel(source);
  const file = new File([await writeModel(original,ext,2)],'scaled.'+ext);
  const model = await readModel(file);
  assert.deepEqual(model.size.toArray(),[4,6,8]);
  for (const target of formats) {
    const saved = await writeModel(model,target,.5);
    const result = await readModel(new File([saved],'copy.'+target));
    assert.equal(result.faces,4);
    assert.deepEqual(result.size.toArray(),[2,3,4]);
    assert.equal(result.bounds.min.x,1);
    disposeModel(result.root);
  }
  disposeModel(original.root);
  disposeModel(model.root);
});
test('glTF reads a local companion buffer and rejects a missing one',async()=>{
  const model = await readModel(source);
  const data = JSON.parse(await (await writeModel(model,'gltf')).text());
  const bin = new File([Buffer.from(data.buffers[0].uri.split(',')[1],'base64')],'mesh.bin');
  data.buffers[0].uri = 'mesh.bin';
  const file = new File([JSON.stringify(data)],'asset.gltf');
  assert.equal((await readModel(file,[bin])).faces,4);
  await assert.rejects(readModel(file));
});
