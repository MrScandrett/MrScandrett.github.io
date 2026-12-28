import { bakeProp, propGeometry, MAX_FACES } from './props.mjs';
import { listLevels, loadLevel } from './level-store.mjs';

// Strip texture and camera references before parsing. Only the local binary buffer is allowed.
function staticGLB(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 28 || view.getUint32(0,true) !== 0x46546c67 || view.getUint32(4,true) !== 2 ||
      view.getUint32(8,true) !== buffer.byteLength || view.getUint32(16,true) !== 0x4e4f534a)
    throw new Error('Choose a glTF 2 binary (.glb) file.');
  const end = 20 + view.getUint32(12,true);
  const doc = JSON.parse(new TextDecoder().decode(buffer.slice(20,end)));
  if (doc.buffers?.length !== 1 || doc.buffers[0].uri !== undefined || end+8 > buffer.byteLength ||
      view.getUint32(end+4,true) !== 0x004e4942 || doc.extensionsRequired?.length ||
      doc.skins?.length || doc.nodes?.length > 2000 || doc.accessors?.some(a => a.count > MAX_FACES*3 || a.sparse))
    throw new Error('Export a packed, uncompressed static GLB without rigs or required extensions.');
  delete doc.animations; delete doc.images; delete doc.textures; delete doc.samplers;
  delete doc.extensions; delete doc.extensionsUsed;
  for (const node of doc.nodes || []) { delete node.extensions; delete node.camera; }
  for (const mesh of doc.meshes || []) for (const part of mesh.primitives) {
    if (part.mode != null && part.mode !== 4) throw new Error('Export triangle faces.');
    delete part.extensions; delete part.targets;
  }
  doc.materials = (doc.materials || []).map(m => ({ pbrMetallicRoughness: { baseColorFactor: m.pbrMetallicRoughness?.baseColorFactor || [1,1,1,1] } }));
  const json = new TextEncoder().encode(JSON.stringify(doc)), length = Math.ceil(json.length/4)*4;
  const out = new Uint8Array(20+length+buffer.byteLength-end);
  out.set(new Uint8Array(buffer,0,20)); out.fill(32,20,20+length); out.set(json,20);
  out.set(new Uint8Array(buffer,end),20+length);
  const header = new DataView(out.buffer);
  header.setUint32(8,out.length,true); header.setUint32(12,length,true);
  return out.buffer;
}

export async function importProp(kit, file) {
  if (file.size > 8*1024*1024) throw new Error('Choose a file under 8 MB.');
  const manager = new kit.THREE.LoadingManager();
  manager.setURLModifier(() => { throw new Error('External resources are not supported.'); });
  let root;
  if (/\.glb$/i.test(file.name)) root = (await new kit.GLTFLoader(manager).parseAsync(staticGLB(await file.arrayBuffer()), '')).scene;
  else if (/\.obj$/i.test(file.name)) root = new kit.OBJLoader(manager).parse(await file.text());
  else throw new Error('Choose .glb or .obj.');
  return bakeProp(kit.THREE, root, file.name.replace(/\.[^.]+$/, ''));
}

function samples(T) {
  const pine = new T.Group();
  function part(shape, color, y) {
    const mesh = new T.Mesh(shape, new T.MeshBasicMaterial({color}));
    mesh.position.y = y; pine.add(mesh);
  }
  part(new T.CylinderGeometry(.13,.17,1,8),0x915539,.5);
  part(new T.ConeGeometry(.78,1.5,9),0x266750,1.35);
  part(new T.ConeGeometry(.6,1.3,9),0x40956a,1.95);
  const one = (shape, color, name) => bakeProp(T,new T.Mesh(shape,new T.MeshBasicMaterial({color})),name);
  return [bakeProp(T,pine,'Pine tree'),one(new T.DodecahedronGeometry(1),0x8898ae,'Boulder'),one(new T.OctahedronGeometry(1),0x46cadd,'Crystal')];
}

// A small orthographic preview without a second WebGL context.
function preview(T, canvas, asset) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if (!asset) return;
  const geometry = propGeometry(T, asset, asset.ratio);
  geometry.rotateY(-.6).rotateX(.36);
  const { position, color, normal } = geometry.attributes;
  const faces = [];
  for (let i=0; i<position.count; i+=3) faces.push({i, z: position.getZ(i)+position.getZ(i+1)+position.getZ(i+2)});
  const tint = new T.Color(), sun = new T.Vector3(-.4,.75,.5).normalize(), n = new T.Vector3();
  for (const { i } of faces.sort((a,b) => a.z-b.z)) {
    n.fromBufferAttribute(normal, i);
    ctx.fillStyle = tint.fromBufferAttribute(color,i).multiplyScalar(.4+.7*Math.abs(n.dot(sun))).getStyle();
    ctx.beginPath();
    for (let j=i; j<i+3; j++) ctx.lineTo(240+position.getX(j)*170,130-position.getY(j)*170);
    ctx.closePath(); ctx.fill();
  }
  geometry.dispose();
}

export function createPropLibrary(kit, scene, place) {
  const el = id => document.getElementById('gs-prop-' + id);
  const panel = document.getElementById('gs-assets'), input = el('file'), search = el('search');
  const menu = el('choice'), note = el('note'), add = document.getElementById('gs-place-prop');
  const load = document.getElementById('gs-import-prop');
  const stock = samples(kit.THREE);
  let imported, saved = [], options = [], previous;
  function draw() {
    const asset = options[menu.selectedIndex];
    add.disabled = !asset;
    preview(kit.THREE, el('preview'), asset);
    note.textContent = asset ? asset.name + ' · ' + (asset.data.length / 36).toLocaleString() + ' triangles' : 'No matching models.';
  }
  function refresh(force = false) {
    if (!panel.open || !scene()) return;
    if (!force && previous === scene().props) return;
    previous = scene().props;
    const before = options[menu.selectedIndex];
    const models = [imported, ...Object.values(previous || {}), ...saved, ...stock].filter(Boolean);
    options = models.filter((a,i) => a.name.toLowerCase().includes(search.value.trim().toLowerCase()) &&
      models.findIndex(b => b.data === a.data && b.name === a.name && b.ratio.join() === a.ratio.join()) === i);
    menu.replaceChildren(...options.map((a,i) => new Option(a.name, i)));
    if (options.includes(before)) menu.selectedIndex = options.indexOf(before);
    draw();
  }
  panel.addEventListener('toggle', () => {
    if (!panel.open) return;
    saved = listLevels().flatMap(item => Object.values(loadLevel(item.id)?.props || {}));
    refresh(true);
  });
  search.oninput = () => refresh(true);
  menu.onchange = draw;
  load.onclick = () => input.click();
  input.onchange = async () => {
    const file = input.files[0]; input.value = '';
    if (!file) return;
    load.disabled = add.disabled = true;
    note.textContent = 'Reading model…';
    try {
      imported = await importProp(kit, file);
      search.value = ''; options = []; refresh(true);
    } catch (error) { note.textContent = 'Could not import. ' + error.message; }
    finally { load.disabled = false; add.disabled = !options.length; }
  };
  add.onclick = () => {
    const size = el('length');
    if (!size.value || !size.reportValidity()) { note.textContent = 'Choose a length from 0.1 to 50 m.'; return; }
    try {
      const asset = options[menu.selectedIndex];
      place(asset, size.valueAsNumber, el('solid').checked);
      note.textContent = asset.name + ' placed. Move it with the handles.';
    } catch (error) { note.textContent = error.message; }
  };
  return { refresh };
}
