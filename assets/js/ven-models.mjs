import { THREE as T } from '../vendor/three-bundle.min.js';

const brass=0xe9ac4e, light=0xffdf91, wood=0x773d22, ink=0x192735;
const brick=0xb55b40, stone=0xecd4aa, copper=0x437674;
function group(parent,x=0,y=0,z=0){
  const obj=new T.Group();
  parent.add(obj);
  obj.position.set(x,y,z);
  return obj;
}
function mesh(parent,geo,color,x,y,z){
  const metal=color===brass||color===light;
  const obj=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:metal?.46:0,roughness:metal?.32:.85}));
  parent.add(obj);
  obj.position.set(x,y,z);
  return obj;
}
const box=(p,c,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z);
const drum=(p,c,x,y,z,r,h,top=r,n=32)=>mesh(p,new T.CylinderGeometry(top,r,h,n),c,x,y,z);
const ball=(p,c,x,y,z,r)=>mesh(p,new T.SphereGeometry(r,16,12),c,x,y,z);
const rad=T.MathUtils.degToRad;

function scaleArc(p,r,degrees){
  mesh(p,new T.TorusGeometry(r,.072,12,degrees,rad(degrees)),brass,0,0,0);
  for(let i=0;i<=degrees;i++){
    const a=rad(i), len=i%10===0?.125:i%5===0?.085:.043;
    box(p,i%10?ink:light,r*Math.cos(a),r*Math.sin(a),.072,len,.012,.009).rotation.z=a;
  }
}
function sight(p,r){
  const arm=group(p,0,0,.12);
  box(arm,wood,r/2,0,0,r+.33,.11,.08);
  box(arm,light,r/2,0,.045,r+.32,.023,.016);
  for(const x of [.18,r-.16]) box(arm,brass,x,0,.13,.055,.21,.21);
  ball(arm,brass,0,0,.07,.16);
  return arm;
}
export function instrument(index){
  const root=new T.Group();
  let pointer;
  if(index===0){
    box(root,brick,0,0,-.32,4.6,4.6,.46);
    for(let i=-5;i<=5;i++){
      box(root,stone,0,i*.4,-.085,4.6,.018,.012);
      for(let j=-2;j<=2;j++) box(root,stone,j+(i%2)*.5,i*.4+.2,-.085,.016,.4,.012);
    }
    const frame=group(root,1.85,1.85);
    frame.rotation.z=Math.PI;
    scaleArc(frame,3.7,90);
    box(frame,brass,1.85,0,0,3.8,.1,.1);
    box(frame,brass,0,1.85,0,.1,3.8,.1);
    pointer=sight(frame,3.7);
  }else{
    drum(root,wood,0,-2.23,0,1.24,.23,1.12);
    drum(root,brass,0,-2.07,0,.85,.1);
    if(index===1){
      drum(root,wood,0,-1.83,0,.22,.45);
      const frame=group(root,-1.7,-1.52);
      scaleArc(frame,3.5,60);
      for(const a of [0,30,60]) {
        const beam=group(frame);
        beam.rotation.z=rad(a);
        box(beam,wood,1.75,0,0,3.5,.14,.1);
      }
      sight(frame,3.5);
      pointer=sight(frame,3.5);
      pointer.position.z=.32;
    }else{
      drum(root,wood,0,-1.94,0,.3,.36);
      const axis=group(root);
      axis.rotation.z=rad(-34);
      drum(axis,brass,0,0,0,.055,4.4);
      for(const y of [-2.2,2.2]) ball(axis,light,0,y,0,.12);
      scaleArc(axis,1.84,360);
      const equator=group(axis);
      equator.rotation.x=Math.PI/2;
      scaleArc(equator,1.68,360);
      pointer=group(axis);
      scaleArc(pointer,1.5,360);
      for(const x of [-1.5,1.5]) box(pointer,wood,x,0,.12,.18,.23,.14);
    }
  }
  batch(root,pointer);
  return {root,setAngle(value){pointer.rotation[index===2?'y':'z']=rad(value)}};
}

// Combine repeated masonry, garden details and scale divisions into instanced draws.
function batch(root,moving){
  root.updateMatrixWorld(true);
  const sets=new Map();
  root.traverse(o=>{
    if(!o.isMesh || o.parent===moving)return;
    const key=JSON.stringify([o.geometry.parameters,o.geometry.type,o.material.color.getHex()]);
    if(!sets.has(key))sets.set(key,[]);
    sets.get(key).push(o);
  });
  for(const items of sets.values()){
    if(items.length<2)continue;
    const first=items[0], instances=new T.InstancedMesh(first.geometry,first.material,items.length);
    items.forEach((o,i)=>{instances.setMatrixAt(i,o.matrixWorld);o.removeFromParent()});
    root.add(instances);
  }
}

function roof(parent,x,y,z,r,h){
  drum(parent,copper,x,y+h/2,z,r,h,.18,8);
  drum(parent,brass,x,y+h,z,.07,1.6);
  ball(parent,brass,x,y+h+.75,z,.25);
}
function house(parent,x,z,w,h){
  const base=group(parent,x,0,z);
  box(base,brick,0,h/2,0,w,h,w);
  for(const y of [.35,h/2,h]) box(base,stone,0,y,0,w+.4,.45,w+.4);
  drum(base,copper,0,h+w*.19,0,w*.77,w*.38,.2,4).rotation.y=Math.PI/4;
  for(let i=0;i<4;i++){
    const face=group(base);
    face.rotation.y=i*Math.PI/2;
    for(const a of [-.33,-.16,0,.16,.33]){
      for(const b of [.25,.75]){
        box(face,stone,w*a,h*b,w/2,w*.1,h*.31,.2);
        box(face,ink,w*a,h*b,w/2+.11,w*.076,h*.25,.08);
        box(face,stone,w*a,h*b,w/2+.16,.09,h*.25,.05);
      }
    }
  }
}
export function campus(){
  const root=new T.Group();
  box(root,0x78945b,0,-1,6,126,2,152);
  const walls=group(root);
  walls.rotation.y=Math.PI/4;
  for(let i=0;i<4;i++){
    const side=group(walls);
    side.rotation.y=i*Math.PI/2;
    box(side,0x998b73,0,2.5,39,69,5,4.5);
    box(side,0x658447,0,5,39,69,.5,4.6);
    for(let j=-4;j<=4;j++){
      const x=j*7;
      drum(side,wood,x,1,32,.24,2);
      ball(side,0x345635,x,3,32,1.65);
      ball(side,0x56773a,x+.4,3.8,32,1.1);
    }
    for(let j=-2;j<=2;j++){
      for(let k=0;k<2;k++){
        const x=j*7,z=18+k*7;
        if(Math.abs(x)+3>=z-3)continue;
        box(side,0x395c35,x,.36,z,6,.72,6);
        box(side,0x87603c,x,.73,z,5,.08,5);
        for(let l=-1;l<=1;l++)box(side,[0xd29c49,0x97ad55,0xb55950][l+1],x+l*1.5,.9,z,.96,.4,4.6);
      }
    }
  }
  for(const sign of [-1,1]){
    house(root,0,sign*48,8,6);
    const gate=group(root,sign*52,0,0);
    for(const z of [-3,3])box(gate,brick,0,3,z,5,6,2);
    box(gate,stone,0,6,0,5,2,8);
    roof(gate,0,7,0,5,4);
  }
  box(root,stone,0,.04,0,122,.08,4);
  box(root,stone,0,.04,0,4,.08,93);
  drum(root,stone,0,.09,0,16,.12);
  house(root,0,0,15,12);
  roof(root,0,17,0,2.2,4);
  for(const s of [-1,1]){
    const tower=group(root,0,0,s*8);
    drum(tower,brick,0,5,0,4.7,10);
    for(const y of [.4,5,10,13]) drum(tower,stone,0,y,0,5,.36);
    for(let j=0;j<16;j++){
      const bay=group(tower);
      bay.rotation.y=j*Math.PI/8;
      drum(bay,stone,0,11.5,4.55,.16,3);
      for(const y of [2.6,7.5])box(bay,ink,0,y,4.67,.9,2,.16);
    }
    roof(tower,0,13,0,5.2,3);
    for(const t of [-1,1]){
      drum(root,brick,s*7,6,t*7,1.45,12);
      roof(root,s*7,12,t*7,1.7,4);
    }
  }
  const star=group(root,0,0,68);
  box(star,stone,0,.12,0,22,.24,21);
  for(let i=0;i<5;i++){
    const x=7*Math.sin(i*2*Math.PI/5),z=7*Math.cos(i*2*Math.PI/5);
    drum(star,brick,x,.65,z,2.8,1.3);
    mesh(star,new T.SphereGeometry(2.8,24,12,0,Math.PI*2,0,Math.PI/2),copper,x,1.3,z).scale.y=.68;
    ball(star,brass,x,3.25,z,.18);
  }
  house(star,0,0,5,4);
  batch(root);
  return {root};
}
