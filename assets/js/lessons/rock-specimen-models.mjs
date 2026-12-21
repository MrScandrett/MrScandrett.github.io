// Original schematic meshes. All dimensions are normalized display units, not specimen measurements.
// THREE is injected so the browser uses the vendored bundle and tests can inspect geometry without WebGL.
export function buildSpecimen(THREE, spec) {
  const group = new THREE.Group();
  const color = v => new THREE.Color(v);
  const seed = [...spec.id].reduce((n,c) => (Math.imul(n,31)+c.charCodeAt(0))|0, 137);
  const hash = (a,b,c=0) => {
    let n = Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791)^seed;
    n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967295;
  };
  const palette = spec.palette.map(color);
  const material = (value, params={}) => new THREE.MeshStandardMaterial({color:value, roughness:.83, metalness:0, ...params});
  function mesh(geo, mat, pos=[0,0,0], rot=[0,0,0]) {
    const m=new THREE.Mesh(geo,mat);
    m.position.set(...pos);m.rotation.set(...rot);group.add(m);
    return m;
  }
  function facets(geo, pick) {
    if(geo.index) geo=geo.toNonIndexed();
    const p=geo.getAttribute('position'), cols=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i+=3) {
      const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3;
      const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;
      const z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
      const c=pick(x,y,z,i/3);
      for(let j=0;j<3;j++) {cols[(i+j)*3]=c.r;cols[(i+j)*3+1]=c.g;cols[(i+j)*3+2]=c.b;}
    }
    geo.setAttribute('color',new THREE.BufferAttribute(cols,3));
    geo.computeVertexNormals();
    return geo;
  }
  function stone(sx,sy,sz,{detail=5,angular=.19,offset=0,pores=false,bands=false,marble=false,rough=.85,metal=0,map=false}={}) {
    const geo=new THREE.IcosahedronGeometry(1,detail);
    const p=geo.getAttribute('position');
    let cavities=[];
    if(pores) for(let i=0;i<34;i++){
      const y=hash(i,9,offset)*2-1,a=hash(i,14,offset)*Math.PI*2,r=Math.sqrt(1-y*y);
      cavities.push([r*Math.cos(a),y,r*Math.sin(a),.045+hash(i,19)*.06]);
    }
    function pit(x,y,z) {
      let depth=0;
      for(const [a,b,c,r] of cavities) {
        const d=(x-a)**2+(y-b)**2+(z-c)**2;
        if(d<r*2.4) depth=Math.max(depth,.24*Math.exp(-d/r*.95));
      }
      return depth;
    }
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      // Continuous noise across shared vertices keeps the surface watertight.
      const n=Math.sin(x*7.1+y*4.3+offset)*Math.cos(z*8.3-y*2.2+seed*.0001)*.52 +
        Math.sin(x*13.3-z*6.1+y*10.7)*.22;
      const dip=pit(x,y,z);
      const r=1+angular*n-dip;
      p.setXYZ(i,x*r*sx,y*r*sy,z*r*sz);
    }
    p.needsUpdate=true;
    const textured=facets(geo,(x,y,z,i)=>{
      let c;
      if(bands) {
        const wave=Math.sin(y*23 + Math.sin(x*5)*1.4+z*2);
        c=palette[wave>.32?1:wave<-.65?2:0].clone();
      } else if(marble) {
        const vein=Math.abs(Math.sin(x*10+y*4+Math.sin(z*6)*2));
        c=palette[vein<.15?2:vein<.5?1:0].clone();
      } else {
        const n=hash(Math.round(x*7),Math.round(y*7),Math.round(z*7)+offset);
        c=palette[Math.min(palette.length-1,Math.floor(n*palette.length))].clone();
        c.lerp(palette[0], map ? .58 : .3);
      }
      if(pores){
        const len=Math.hypot(x/sx,y/sy,z/sz)||1;
        c.multiplyScalar(1-Math.min(.72,pit(x/sx/len,y/sy/len,z/sz/len)*2.9));
      }
      return c.multiplyScalar(.92+hash(i,offset)*.16);
    });
    const m = mesh(textured,material('#ffffff',{vertexColors:true,flatShading:true,roughness:rough,metalness:metal}));
    if(map)m.userData.materialMap=spec.map;
    return m;
  }
  function block(params, pos, rot, shear=0, tint=palette[0]) {
    const g=new THREE.BoxGeometry(...params);
    const p=g.getAttribute('position');
    for(let i=0;i<p.count;i++) p.setXYZ(i,p.getX(i)+p.getY(i)*shear,p.getY(i),p.getZ(i)+p.getY(i)*shear*.47);
    g.computeVertexNormals();
    return mesh(g,material(tint,{roughness:.35}),pos,rot);
  }
  function crystal(radius,height,base,rotation,tint) {
    const body=mesh(new THREE.CylinderGeometry(radius,radius*.88,height,6,1),material(tint,{roughness:.26}),base,rotation);
    const axis=new THREE.Vector3(0,height/2+radius*.55,0).applyEuler(body.rotation);
    const tip=mesh(new THREE.ConeGeometry(radius,radius*1.1,6),material(tint.clone().multiplyScalar(1.06),{roughness:.22}),
      [base[0]+axis.x,base[1]+axis.y,base[2]+axis.z],rotation);
    return [body,tip];
  }
  switch(spec.shape) {
    case 'block': stone(1.12,.82,.86,{detail:5,angular:.28,map:true});break;
    case 'rough': stone(1.03,.92,.84,{detail:8,angular:.25,pores:true,map:true});break;
    case 'slab': stone(1.25,.53,.88,{detail:5,angular:.23,map:true});break;
    case 'shard': stone(1.18,.69,.77,{detail:2,angular:.31,rough:.17});break;
    case 'pumice': stone(1.04,.85,.91,{detail:14,angular:.15,pores:true});break;
    case 'banded': stone(1.22,.62,.94,{detail:12,angular:.19,bands:true});break;
    case 'marble': stone(1.12,.87,.82,{detail:9,angular:.24,marble:true});break;
    case 'quartz':
      crystal(.48,1.35,[.01,.12,0],[.05,.25,-.15],palette[0]);
      crystal(.31,.95,[-.52,-.28,.25],[.34,.12,.45],palette[1]);
      crystal(.28,.76,[.49,-.33,.1],[-.19,.35,-.58],palette[2]);
      stone(.8,.23,.58,{detail:3,angular:.35}).position.y=-.75; break;
    case 'feldspar':
      block([1.25,1.5,.9],[-.18,0,0],[.14,.21,-.17],.07,palette[0]);
      block([.78,1.05,.68],[.43,-.18,.18],[.28,-.37,.43],.07,palette[1]); break;
    case 'calcite':
      block([1.35,1.42,1.02],[0,0,0],[.12,.22,.1],.45,palette[0]);
      block([.72,.7,.65],[.58,-.36,.12],[.26,.12,-.1],.45,palette[1]); break;
    case 'mica':
      for(let i=0;i<13;i++){
        const g=new THREE.CylinderGeometry(1-i*.015,.98-i*.015,.062,6);
        const m=mesh(g,material(palette[i%3],{roughness:.3,metalness:.22}),[Math.sin(i*.64)*.05,i*.083-.55,Math.cos(i*.7)*.05],[.04*Math.sin(i),.19+(i%3)*.045,.04*Math.cos(i)]);
        m.scale.z=.72;
      } break;
    case 'olivine':
      for(let i=0;i<7;i++){
        const a=i/6*Math.PI*2, r=i===6?0:.61;
        const m=stone(.53,.59,.48,{detail:2,angular:.36,offset:i,rough:.31});
        m.position.set(Math.cos(a)*r, (i===6?.35:hash(i,37)*.28)-.19,Math.sin(a)*r);
        m.rotation.set(hash(i,10),hash(i,12)*2,hash(i,14));
      } break;
    case 'hematite':
      stone(1.1,.45,.79,{detail:4,angular:.21,rough:.47,metal:.3}).position.y=-.3;
      for(let i=0;i<9;i++){
        const a=i*.77, r=i===8?0:.66, size=.26+hash(i,21)*.26;
        const m=mesh(new THREE.SphereGeometry(size,16,10),material(palette[i%2],{roughness:.29,metalness:.63}),[Math.cos(a)*r,hash(i,33)*.23+.12,Math.sin(a)*r]);m.scale.y=.85;
      } break;
    default: stone(1,.8,.8);
  }
  // Common framing scale rather than a misleading physical specimen size.
  const box=new THREE.Box3().setFromObject(group), center=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3());
  const root=new THREE.Group();
  group.position.sub(center);
  root.add(group);
  root.scale.setScalar(2.3/Math.max(size.x,size.y,size.z));
  return root;
}

export function disposeSpecimen(root) {
  root?.traverse(obj=>{if(obj.isMesh){obj.geometry.dispose();obj.material.dispose();}});
}
