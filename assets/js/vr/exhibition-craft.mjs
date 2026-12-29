import { THREE as T } from '../../vendor/three-bundle.min.js';

// Small, repeatable relief maps. Reuse each across the whole building.
export function finishes() {
  const maps = new Map();
  function texture(kind) {
    if (maps.has(kind)) return maps.get(kind);
    const n = 256, bytes = new Uint8Array(n*n*4);
    let seed = 71;
    const random = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296;
    const tau = Math.PI*2;
    for (let j=0;j<n;j++) for (let i=0;i<n;i++) {
      const u=i/n*tau, v=j/n*tau, grain=random()-.5;
      let h;
      if (kind==='oak') {
        const phase = v*16+2*Math.sin(u+Math.sin(v))+Math.sin(3*u+v);
        h = 212+22*Math.sin(phase)+10*Math.sin(phase*3)+grain*22;
      } else if (kind==='scales') {
        const y=j/16, x=i/16+.5*(Math.floor(y)%2);
        const r=Math.hypot(x%1-.5,y%1-.5);
        h=177+63*Math.max(0,1-4*r*r)+grain*16;
      } else if (kind==='clay') {
        h=227+grain*35+6*Math.sin(52*v+Math.sin(u));
      } else {
        const vein = Math.sin(3*u+v+Math.sin(v*3)+.27*Math.sin(9*u+5*v));
        h=231+grain*21+9*Math.sin(2*v+Math.sin(u))-39*Math.exp(-vein*vein*85);
      }
      const k=4*(j*n+i);
      bytes[k]=bytes[k+1]=bytes[k+2]=h;
      bytes[k+3]=255;
    }
    const map = new T.DataTexture(bytes,n,n);
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.generateMipmaps=true;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;
    map.needsUpdate=true;
    maps.set(kind,map);
    return map;
  }
  return (color,kind,relief,roughness=.68) => {
    const map=texture(kind);
    return new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:relief,roughness});
  };
}

// Cross sections from the tip of the tail to the skull, in metres.
// Each ring has a centre height, vertical radius and half-width.
const sections = [
  [-3.75,1.04,.018,.016],[-3.25,1.09,.10,.09],[-2.7,1.18,.19,.16],
  [-1.65,1.37,.37,.31],[-.72,1.54,.67,.56],[-.14,1.54,.87,.72],
  [.5,1.46,.95,.76],[1.1,1.39,.84,.64],[1.57,1.33,.62,.47],
  [1.96,1.22,.36,.32],[2.4,1,.24,.21],[2.9,.88,.15,.15]
];
export function sectionAt(x) {
  const index = sections.findIndex(s=>s[0]>=x);
  if (index<0) return sections.at(-1);
  if (!index) return sections[0];
  const a=sections[index-1], b=sections[index];
  const t=(x-a[0])/(b[0]-a[0]);
  return a.map((v,k)=>v+(b[k]-v)*t);
}

export function torso() {
  const points=[], uv=[], colors=[], faces=[];
  const rings=100, sides=40;
  for (let i=0;i<=rings;i++) {
    const x=-3.75+6.65*i/rings;
    const [,y,h,w]=sectionAt(x);
    for (let j=0;j<=sides;j++) {
      const a=j/sides*Math.PI*2;
      const up=Math.cos(a), side=Math.sin(a);
      points.push(x,y+h*up,w*side);
      uv.push(i/rings*9,j/sides*6);
      const stripe=Math.pow(.5+.5*Math.cos(x*10+side*2),4)*Math.max(0,up);
      const belly=Math.max(0,-up);
      colors.push(1+belly*.86-stripe*.48,1+belly*.27-stripe*.42,1-stripe*.45);
      if (i && j) {
        const k=i*(sides+1)+j, prev=k-sides-1;
        faces.push(prev-1,prev,k,prev-1,k,k-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

// A lathed rectangular section gives the iron tire a flat running surface.
export function hoop(inner,outer,depth,arc=Math.PI*2) {
  const z=depth/2;
  const section=[[inner,-z],[outer,-z],[outer,z],[inner,z],[inner,-z]];
  const geo=new T.LatheGeometry(section.map(p=>new T.Vector2(...p)),Math.ceil(96*arc/(2*Math.PI)),0,arc);
  return geo.rotateX(Math.PI/2);
}
