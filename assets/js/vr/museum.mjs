import { surfaceMap } from '../rosetta3d/surface-map.mjs';
// Each wing is built looking down local -Z. Its doorway is eight metres from centre.
export function curate(projects) {
  const wings = [
    ['3D Design', 0x137879, ['3D']],
    ['Games', 0xb55335, ['Game']],
    ['Music & Art', 0x75528b, ['Art', 'Music', 'Animation']],
    ['Science & Web', 0x32649a, []]
  ].map(([name, color, categories], i) => ({
    name, color, categories, angle: i * Math.PI / 2, works: []
  }));
  for (const p of projects) {
    const wing = wings.find(w => w.categories.includes(p.category)) || wings.at(-1);
    wing.works.push(p);
  }
  for (const w of wings) w.length = Math.max(10, 4 + 2 * Math.ceil(w.works.length / 4));
  return wings;
}

export function buildMuseum(T, scene, wings, { frame, label, sculpture }) {
  const stone = 0xeee4d3, oak = 0x965634, brass = 0xd19a49, ink = 0x183543;
  const floors = [], walls = [];
  const boxGeo = new T.BoxGeometry();
  const materials = new Map();
  const stoneMap = surfaceMap(T,'stone',256);
  stoneMap.repeat.set(4,4);
  materials.set(brass,new T.MeshStandardMaterial({color:0xf1c574,roughness:.32,metalness:.36}));
  materials.set(oak,new T.MeshStandardMaterial({color:0x98582e,roughness:.65,map:surfaceMap(T,'oak')}));
  function box(parent, x, y, z, width, height, depth, color) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color }));
    const mesh = new T.Mesh(boxGeo, materials.get(color));
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function floor(parent, z, width, depth) {
    const slab = box(parent, 0, -0.06, z, width, 0.12, depth, 0xd7c6ac);
    // Bake the skylight grid into vertex colours once, avoiding XR shadow passes.
    if (parent === scene) {
      const tile = new T.PlaneGeometry(16,16,192,192);
      const pos = tile.attributes.position;
      const colors = [];
      for (let i=0; i<pos.count; i++) {
        const x = pos.getX(i), z = -pos.getY(i);
        const u = x+3.2, v = z+4;
        const edge = Math.min(8-Math.abs(u),8-Math.abs(v),
          Math.abs(Math.sin(u*Math.PI/2))-.08, Math.abs(Math.sin(v*Math.PI/2))-.08);
        const light = T.MathUtils.smoothstep(edge,0,.33);
        const shade = Math.min(Math.hypot(Math.abs(x)-2.32,z+3.6),Math.hypot(Math.max(0,Math.abs(x)-.94),z+3.93));
        const ao = .53+.47*T.MathUtils.smoothstep(shade,.25,1.25);
        colors.push(ao*(.48+.42*light),ao*(.44+.33*light),ao*(.39+.2*light));
      }
      tile.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      const marble = new T.Mesh(tile,new T.MeshBasicMaterial({vertexColors:true,map:stoneMap}));
      marble.rotation.x = -Math.PI/2;
      marble.position.y = .001;
      parent.add(marble);
      slab.position.y -= .01;
    } else {
      // Use the same two-metre tile spacing in all corridors, whatever their length.
      const map = stoneMap.clone();
      map.repeat.set(width/4,depth/4);
      slab.material = new T.MeshStandardMaterial({color:0xe2d2ba,map,roughness:.58});
    }
    const surface = new T.Mesh(new T.PlaneGeometry(width, depth), new T.MeshBasicMaterial({visible:false}));
    surface.rotation.x = -Math.PI / 2;
    surface.position.z = z;
    parent.add(surface);
    floors.push(surface);
  }
  scene.background = new T.Color(0xb9e3fa);
  scene.add(new T.HemisphereLight(0xfffaf0, 0xd3b79b, 1.85));
  const sun = new T.DirectionalLight(0xffebc6, 2.1);
  sun.position.set(4, 10, 5);
  scene.add(sun);
  floor(scene, 0, 16, 16);
  for (const radius of [3.7, 3.82, 6.2]) {
    const ring = new T.Mesh(new T.RingGeometry(radius, radius + .045, 96),
      new T.MeshBasicMaterial({color:brass}));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = .006;
    scene.add(ring);
  }
  // Clerestory with a glazed lattice and a circular brass oculus.
  for (let i = -4; i <= 4; i++) {
    box(scene, i*2, 8, 0, .1, .22, 16, ink);
    box(scene, 0, 8, i*2, 16, .22, .1, ink);
  }
  const halo = new T.Mesh(new T.TorusGeometry(3.6,.12,12,80), new T.MeshStandardMaterial({color:brass}));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 7.7;
  scene.add(halo);

  // Bake pools of warm exhibit light and darken the ceiling and baseboard seams.
  // Both walls share one mesh geometry per wing. No per-frame lights or shadows.
  const hitMaterial = new T.MeshBasicMaterial({visible:false});
  const plaster = new T.MeshStandardMaterial({color:stone, vertexColors:true});
  function galleryWall(length) {
    const geo = new T.BoxGeometry(1,1,1,1,24,Math.ceil(length*8));
    const pos = geo.attributes.position, colors = [];
    for (let i=0;i<pos.count;i++) {
      const y = (pos.getY(i)+.5)*4.5, d = (pos.getZ(i)+.5)*length;
      const edge = T.MathUtils.smoothstep(Math.min(y,4.5-y,d,length-d),0,.85);
      const spread = .32+.16*Math.max(0,3.25-y);
      const x = Math.sin(Math.PI*d/2)*.64;
      const light = Math.exp(-(x*x/(spread*spread) + (y-2.18)**2/1.24));
      const base = .42+.33*edge;
      colors.push(base+.62*light, base+.48*light, base+.29*light);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return geo;
  }
  for (const w of wings) {
    const hall = new T.Group();
    hall.rotation.y = w.angle;
    scene.add(hall);
    const end = 8 + w.length, mid = 8 + w.length/2;
    floor(hall, -mid, 6, w.length);
    const wallGeo = galleryWall(w.length);
    for (const side of [-1,1]) {
      walls.push(box(hall, side*5.5, 4, -8.1, 5, 8, .2, stone));
      box(hall, side*5.5, 3.7, -7.93, 3.6, 7.4, .15, w.color);
      box(hall, side*3.34, 4, -7.68, .58, 8, .64, oak);
      for (const y of [.18, 4.42, 7.7]) box(hall, side*3.34, y, -7.68, .74, .26, .8, brass);
      const wall = box(hall, side*3.1, 2.25, -mid, .2, 4.5, w.length, stone);
      // Raycast only the original twelve triangles, independent of light detail.
      wall.material = hitMaterial;
      const finish = new T.Mesh(wallGeo, plaster);
      finish.position.copy(wall.position);
      finish.scale.copy(wall.scale);
      hall.add(finish);
      walls.push(wall);
      box(hall, side*2.96, .2, -mid, .08, .4, w.length, oak);
      box(hall, side*2.94, 3.25, -mid, .12, .28, w.length, w.color);
      box(hall, side*2, 4.5, -mid, 2, .15, w.length, stone);
      box(hall, side*1.35, .004, -mid, .065, .008, w.length, w.color);
    }
    for (let d=8; d<=end; d+=2) box(hall,0,4.4,-d,6,.18,.12,oak);
    walls.push(box(hall,0,2.25,-end,6,4.5,.2,w.color));
    walls.push(box(hall,0,6.25,-8,6,3.5,.25,ink));
    box(hall,0,4.58,-7.85,16,.18,.45,brass);
    label(hall, w.name, 0, 3.84, -7.62, 0, 4.8, () => w.visit());
    label(hall, 'Return to atrium', 0, 1.6, -end+.15, 0, 3.4, () => wings.home());
    label(hall, 'Atrium', 0, 3.8, -8.3, Math.PI, 3, () => wings.home());
    w.works.forEach((p,i) => {
      const side = i%2 ? 1 : -1;
      frame(hall,p,side*2.92,i%4<2 ? 1.31 : 2.45,-10-2*Math.floor(i/4),-side*Math.PI/2);
    });
  }
  sculpture(-2.32, 'cade-a-ship-of-your-own', 'A Ship of Your Own.stl', 0x168987);
  sculpture(2.32, 'selena-3d-creation', '3D Creation.stl', 0xd56837);
  return { floors, walls, box };
}
