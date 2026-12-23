import {THREE,OrbitControls,OBJLoader,STLLoader,GLTFLoader,MeshoptDecoder,DRACOLoader} from '../../vendor/three-bundle.min.js';
import {SkeletonUtils,PLYLoader,PLYExporter,OBJExporter,STLExporter,GLTFExporter} from '../../vendor/three-extras.min.js';
import {createScene} from '../sim-kit-three.mjs';

const decoderPath = new URL('../../vendor/draco/',import.meta.url).href;
const types = {glb:'model/gltf-binary',gltf:'model/gltf+json',obj:'model/obj',stl:'model/stl',ply:'application/octet-stream'};

export function disposeModel(root) {
  root.traverse(node=>{
    node.geometry?.dispose();
    for (const material of [node.material].flat()) {
      if (!material) continue;
      for (const value of Object.values(material)) if (value?.isTexture) {
        value.dispose();
        value.image?.close?.();
      }
      material.dispose();
    }
  });
}

async function loadGltf(file,extras) {
  const manager = new THREE.LoadingManager(), urls = new Map();
  const draco = new DRACOLoader().setDecoderPath(decoderPath);
  let missing = false;
  try {
    for (const asset of extras) {
      const key = asset.name.toLowerCase();
      if (urls.has(key)) throw Error('Duplicate companion filename');
      urls.set(key,URL.createObjectURL(asset));
    }
    manager.setURLModifier(path=>{
      if (/^(data:|blob:)/i.test(path)) return path;
      const name = decodeURIComponent(path).split(/[\\/]/).pop().toLowerCase();
      if (urls.has(name)) return urls.get(name);
      missing = true;
      throw Error('Missing local asset');
    });
    manager.onError = () => { missing=true; };
    const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(draco);
    const result = await loader.parseAsync(await file.arrayBuffer(),'');
    if (missing) {
      disposeModel(result.scene);
      throw Error('Missing local asset');
    }
    return result;
  } finally {
    draco.dispose();
    for (const url of urls.values()) URL.revokeObjectURL(url);
  }
}

export async function readModel(file,extras=[]) {
  const ext = file.name.split('.').pop().toLowerCase();
  let scene, animations = [];
  if (ext==='glb' || ext==='gltf') {
    ({scene,animations} = await loadGltf(file,extras));
  } else if (ext==='obj') {
    scene = new OBJLoader().parse(await file.text());
    scene.traverse(node=>{
      if (!node.isMesh) return;
      const standard = material => {
        const result = new THREE.MeshStandardMaterial({
          color:material.color, vertexColors:material.vertexColors,
          flatShading:material.flatShading, side:THREE.DoubleSide
        });
        material.dispose();
        return result;
      };
      node.material = Array.isArray(node.material) ? node.material.map(standard) : standard(node.material);
    });
  } else {
    const bytes = await file.arrayBuffer();
    if (ext==='ply') {
      const header = new TextDecoder().decode(bytes.slice(0,65536)).split('end_header')[0];
      if (!/element\s+face\s+[1-9]\d*/.test(header)) throw Error('Mesh required');
    }
    const geometry = (ext==='ply' ? new PLYLoader() : new STLLoader()).parse(bytes);
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const colored = !!geometry.attributes.color;
    const material = new THREE.MeshStandardMaterial({color:colored?0xffffff:0x91bad9,vertexColors:colored,side:THREE.DoubleSide});
    scene = new THREE.Group();
    scene.add(new THREE.Mesh(geometry,material));
  }
  const root = new THREE.Group();
  root.add(scene);
  try {
    let faces=0, meshes=0;
    root.traverse(node=>{
      if (!node.isMesh) return;
      const geo = node.geometry;
      const count = geo.index?.count ?? geo.attributes.position.count;
      if (count%3 || node.isInstancedMesh) throw Error('Unsupported mesh');
      faces+=count/3;
      meshes++;
    });
    if (!faces) throw Error('Mesh required');
    if (faces>1000000) throw RangeError();
    root.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(root,true);
    const size = bounds.getSize(new THREE.Vector3());
    if (!Number.isFinite(size.length()) || !size.length()) throw Error('Invalid dimensions');
    return {root,animations,faces,meshes,size,bounds};
  } catch (error) {
    disposeModel(root);
    throw error;
  }
}

// Bake object transforms and the current pose for static triangle formats.
function staticMesh(root,scale) {
  const group = new THREE.Group();
  const point = new THREE.Vector3();
  root.updateMatrixWorld(true);
  root.traverseVisible(node=>{
    if (!node.isMesh) return;
    const source = node.geometry;
    const position = source.attributes.position, color = source.attributes.color;
    const count = source.index?.count ?? position.count;
    const coords = new Float32Array(count*3);
    const colors = color && new Float32Array(count*3);
    const flip = node.matrixWorld.determinant()<0;
    for (let i=0;i<count;i++) {
      const j = flip && i%3 ? i+(i%3===1?1:-1) : i;
      const index = source.index ? source.index.getX(j) : j;
      node.getVertexPosition(index,point).applyMatrix4(node.matrixWorld).multiplyScalar(scale).toArray(coords,i*3);
      if (color) point.fromBufferAttribute(color,index).toArray(colors,i*3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(coords,3));
    if (color) geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo);
    mesh.name = 'Mesh_'+(group.children.length+1);
    group.add(mesh);
  });
  return group;
}

export async function writeModel(model,ext,scale=1) {
  let result;
  if (ext==='glb' || ext==='gltf') {
    const binary = ext==='glb';
    const wrapper = new THREE.Group();
    wrapper.scale.setScalar(scale);
    wrapper.add(model.root);
    try { result = await new GLTFExporter().parseAsync(wrapper,{binary,animations:model.animations}); }
    finally { wrapper.remove(model.root); }
    if (!binary) result = JSON.stringify(result);
  } else {
    const group = staticMesh(model.root,scale);
    try {
      if (ext==='stl') result = new STLExporter().parse(group,{binary:true});
      if (ext==='obj') result = new OBJExporter().parse(group);
      if (ext==='ply') result = new PLYExporter().parse(group,null,{binary:true,littleEndian:true});
    } finally { disposeModel(group); }
  }
  if (!result) throw Error('No output');
  return new Blob([result],{type:types[ext]});
}

export function previewModel(canvas,model) {
  const {scene,camera,renderer,syncSize,dispose} = createScene(canvas,{THREE,clearColor:0x172838,near:.01,far:200});
  const center = model.bounds.getCenter(new THREE.Vector3());
  const frame = new THREE.Group();
  frame.scale.setScalar(2/model.size.length());
  frame.position.copy(center).multiplyScalar(-frame.scale.x);
  frame.add(SkeletonUtils.clone(model.root));
  const light = new THREE.DirectionalLight(0xffffff,2.4);
  light.position.set(4,6,5);
  scene.add(frame,light,new THREE.HemisphereLight(0xf1f8ff,0x8b99b5,1.8));
  const controls = new OrbitControls(camera,canvas);
  controls.minDistance=.15;
  controls.maxDistance=50;
  const draw = () => { syncSize(); renderer.render(scene,camera); };
  const home = () => {
    syncSize();
    controls.target.set(0,0,0);
    camera.position.set(1,.7,1.5).setLength(3.3/Math.min(camera.aspect,1));
    controls.update();
    draw();
  };
  const wire = new THREE.MeshBasicMaterial({wireframe:true,color:0x72ebdd});
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  controls.addEventListener('change',draw);
  home();
  return {
    home,
    wire(enabled) { scene.overrideMaterial=enabled?wire:null; draw(); },
    close() {
      observer.disconnect();
      controls.dispose();
      frame.clear();
      wire.dispose();
      dispose();
    }
  };
}
