import { THREE } from '../../vendor/three-bundle.min.js';
import { weld } from './assets.mjs';

const V = THREE.Vector3;
const midpoint = (a,b) => a.clone().lerp(b, .5);
const normal = ([a,b,c]) => b.clone().sub(a).cross(c.clone().sub(a)).normalize();
const edges = ([a,b,c]) => [[a,b],[b,c],[c,a]];
export const limit = 20000;

export function topology(soup) {
  if (!soup.length || soup.length > limit * 9) throw Error('Edit meshes with 1–20,000 triangles.');
  const { vertices, triangles } = weld(soup);
  const points = Array.from({length: vertices.length / 3}, (_,i) => new V().fromArray(vertices,i*3));
  const faces = [];
  for (let i=0; i<triangles.length; i+=3) faces.push([0,1,2].map(k => points[triangles[i+k]]));
  return { points, faces, bounds: new THREE.Box3().setFromPoints(points) };
}

export function component(face, hit, mode) {
  if (mode === 'Face') return face;
  const choices = mode === 'Vertex' ? face.map(p => [p]) : edges(face);
  const distance = ([a,b]) => (b ? new THREE.Line3(a,b).closestPointToPoint(hit,true,new V()) : a).distanceToSquared(hit);
  return choices.sort((a,b) => distance(a)-distance(b))[0];
}

// Clip each triangle against the same plane. A loop retains both halves.
// For a bevel, only accept a supporting edge and a single convex cap.
function slice(mesh, n, level, bevel) {
  const output = [], rim = new Set(), cache = new Map();
  const eps = mesh.bounds.getSize(new V()).length()*1e-7;
  const distance = p => { const d = p.dot(n)-level; return Math.abs(d)<eps ? 0 : d; };
  const ids = new Map(mesh.points.map((p,i) => [p,i]));
  for (const face of mesh.faces) {
    const low = [], high = [];
    for (const [a,b] of edges(face)) {
      const x = distance(a), y = distance(b);
      if (x<=0) low.push(a);
      if (x>=0) high.push(a);
      if (!x) rim.add(a);
      if (x*y<0) {
        const key = [ids.get(a),ids.get(b)].sort().join('/');
        if (!cache.has(key)) cache.set(key,a.clone().lerp(b,x/(x-y)));
        const p = cache.get(key);
        low.push(p); high.push(p); rim.add(p);
      }
    }
    for (const polygon of bevel || low.length===3 && high.length===3 ? [low] : [low,high]) {
      for (let i=2;i<polygon.length;i++) output.push([polygon[0],polygon[i-1],polygon[i]]);
    }
  }
  if (!cache.size) throw Error('Choose a cut that crosses the mesh.');
  if (bevel) {
    const ring = [...rim];
    const center = ring.reduce((v,p)=>v.add(p),new V()).divideScalar(ring.length);
    const u = ring[0].clone().sub(center).normalize(), v = n.clone().cross(u);
    const angle = p => { const d = p.clone().sub(center); return Math.atan2(d.dot(v),d.dot(u)); };
    ring.sort((a,b)=>angle(a)-angle(b));
    for (let i=0;i<ring.length;i++) output.push([center,ring[i],ring[(i+1)%ring.length]]);
  }
  return output;
}

export function edit(mesh, selected, action, amount, axis=0) {
  if (!Number.isFinite(amount)) throw Error('Enter a distance.');
  let faces = mesh.faces;
  const [a,b,c] = selected;
  if (action==='Subdivide') {
    if (faces.length*4>limit) throw Error('Subdivision would exceed 20,000 triangles.');
    faces = faces.flatMap(([p,q,r])=>{
      const x=midpoint(p,q), y=midpoint(q,r), z=midpoint(r,p);
      return [[p,x,z],[x,q,y],[z,y,r],[x,y,z]];
    });
  } else if (action==='Loop cut') {
    faces = slice(mesh,new V().setComponent(axis,1),amount,false);
  } else if (action==='Move' && a) {
    const moved = new Map(selected.map(p=>[p,p.clone().setComponent(axis,p.getComponent(axis)+amount)]));
    faces = faces.map(f=>f.map(p=>moved.get(p)||p));
  } else if (action==='Extrude' && c && amount>0) {
    const delta = normal(selected).multiplyScalar(amount);
    const top = selected.map(p=>p.clone().add(delta));
    faces = faces.filter(f=>f!==selected);
    faces.push(top);
    for (let i=0;i<3;i++) {
      const j=(i+1)%3;
      faces.push([selected[i],selected[j],top[j]],[selected[i],top[j],top[i]]);
    }
  } else if (action==='Bevel' && b && !c && amount>0) {
    const adjacent = faces.filter(f=>f.includes(a)&&f.includes(b)).map(normal);
    if (adjacent.length!==2 || adjacent[0].dot(adjacent[1])>.99999) throw Error('Choose a crease between two faces.');
    const n = adjacent[0].add(adjacent[1]).normalize();
    const level = a.dot(n);
    const eps = mesh.bounds.getSize(new V()).length()*1e-6;
    if (mesh.points.some(p=>p!==a && p!==b && p.dot(n)>=level-amount-eps))
      throw Error('Use a smaller bevel on an outer edge.');
    faces = slice(mesh,n,level-amount,true);
  } else throw Error('Select the matching component and use a positive extrusion or bevel distance.');
  if (faces.length>limit) throw Error('This edit exceeds 20,000 triangles.');
  const soup = new Float32Array(faces.length*9);
  faces.forEach((f,i)=>f.forEach((p,j)=>p.toArray(soup,i*9+j*3)));
  if (!soup.every(Number.isFinite) || weld(soup).triangles.length!==faces.length*3)
    throw Error('That edit collapses a face. Try a smaller value.');
  return soup;
}
