import { createSlimeBody } from './slime-body.mjs';
import { THREE as T } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

const lab = document.querySelector('#mixlab');
const get = selector => lab.querySelector(selector);
const canvas = get('canvas');
const status = get('.status');
const recipe = get('#recipe'), mold = get('#mold'), dye = get('#dye');
const amount = get('#amount'), extra = get('#extra');
const recipes = [
  ['Activator', 'Lotion', '#bc79ff', 'Glue forms a stretchy network. Increase activator to tighten it, then compare the stretch.'],
  ['Cornstarch', 'Conditioner', '#41dfc1', 'More conditioner lets the starch paste spread. Try the same press with less conditioner.'],
  ['Flour', 'Water', '#ffb044', 'Water softens the flour mixture. Compare two batches with the same flour level.'],
  ['Cornstarch', 'Water', '#51bfff', 'Compare a tap with a slow press. Rapid motion crowds the particles together and resists the tap.'],
  ['Firmness', 'Slow recovery', '#ff819e', 'Change the recovery setting while keeping firmness fixed. How long does the dent last?']
];
const hint = 'Hold to press · Drag up to stretch · Drag the tray to turn';
status.textContent = '3D requires WebGL 2. Try a browser with hardware acceleration enabled.';
const { scene, renderer, camera, syncSize } = createScene(canvas, { THREE:T, fov:34, maxDpr:1.6 });
scene.background = new T.Color(0xdceaff);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.transmissionResolutionScale=.65;
scene.add(new T.HemisphereLight(0xfffaff, 0xe3c4ae, 1.48));
for (const [x,y,z,intensity] of [[-4,7,4,2],[4,3,-4,2.4]]) {
  const light = new T.DirectionalLight(0xffffff,intensity);
  light.position.set(x,y,z);
  if(x<0){
    light.castShadow=true;
    light.shadow.mapSize.set(1024,1024);
    light.shadow.normalBias=.018;
    light.shadow.bias=-.00035;
    light.shadow.radius=3;
  }else light.color.set(0xd9edff);
  scene.add(light);
}
function mesh(geo,mat,y) {
  const obj = new T.Mesh(geo,mat);
  obj.position.y = y;
  obj.receiveShadow=true;
  scene.add(obj);
  return obj;
}
const solid = color => new T.MeshStandardMaterial({color});
mesh(new T.CylinderGeometry(2.32,2.25,.18,96),solid(0x938cca),-.12);
mesh(new T.CylinderGeometry(2.32,2.32,.05,96),solid(0xf8f6ff),-.025);
for (const radius of [2.3,2.05,1.8]) {
  const ring = mesh(new T.TorusGeometry(radius,radius===2.3?.055:.009,8,128),solid(0xbdb8e3),.005);
  ring.rotation.x = Math.PI/2;
}
function texture(width,height,paint) {
  const c = document.createElement('canvas');
  c.width=width; c.height=height;
  paint(c.getContext('2d'));
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
const shade = texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#301665aa'); g.addColorStop(1,'#30166500');
  c.fillStyle=g; c.fillRect(0,0,128,128);
});
const shadow = mesh(new T.PlaneGeometry(3.6,3.6),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),.018);
shadow.rotation.x=-Math.PI/2;
// A laminated maple desk and a reusable silicone measuring mat.
const wood=texture(1024,512,c=>{
  c.fillStyle='#e4b783'; c.fillRect(0,0,1024,512);
  for(let i=0;i<900;i++){
    const y=Math.random()*512;
    c.strokeStyle=i%2?'#98532b22':'#fff3cc44';
    c.beginPath();
    for(let x=0;x<=1024;x+=16) c.lineTo(x,y+3*Math.sin(x*.009+y*.08)+Math.random());
    c.stroke();
  }
  c.fillStyle='#77432944';
  for(let y=0;y<512;y+=128)c.fillRect(0,y,1024,2);
});
wood.wrapS=wood.wrapT=T.RepeatWrapping;
wood.repeat.set(4,8);
mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({map:wood}),-.215).rotation.x=-Math.PI/2;
function contact(x,z,w,d){
  const s=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),-.21);
  s.rotation.x=-Math.PI/2;
  s.position.set(x,-.21,z);
}
contact(.1,.1,6.7,6.7);
function part(parent,geometry,color,x,y,z){
  const p=new T.Mesh(geometry,solid(color));
  parent.add(p); p.position.set(x,y,z);
  return p;
}
const cylinder=(r,h)=>new T.CylinderGeometry(r,r,h,40);
for(const [x,z,color] of [[-3,-1.6,0x37b7ae],[-3.55,-.55,0xfdad45],[3.15,-2,0xb48be4]]){
  contact(x+.1,z+.08,1.65,1.6);
  const jar=mesh(cylinder(.46,1.12),solid(0xfff9e9),.35);
  jar.position.set(x,.35,z);
  part(jar,cylinder(.48,.19),color,0,.62,0);
  part(jar,cylinder(.465,.38),color,0,0,0);
  for(let i=0;i<3;i++)part(jar,cylinder(.468,.018),0xffffff,0,.27+i*.06,0);
}
const page=texture(512,640,c=>{
  c.fillStyle='#fffdf2'; c.fillRect(0,0,512,640);
  c.fillStyle='#a0cad6';
  for(let y=115;y<640;y+=45)c.fillRect(0,y,512,2);
  c.fillStyle='#314575'; c.font='bold 44px sans-serif'; c.fillText('Lab notes',52,83);
  c.font='32px sans-serif';
  ['1. Mix','2. Press','3. Time recovery'].forEach((s,i)=>c.fillText(s,52,198+90*i));
});
const pad=mesh(new T.BoxGeometry(2, .13,2.5),solid(0x296468),-.14);
pad.position.set(3.75,-.14,.48); pad.rotation.y=-.31;
const paper=new T.Mesh(new T.PlaneGeometry(1.91,2.4),new T.MeshBasicMaterial({map:page}));
pad.add(paper); paper.rotation.x=-Math.PI/2; paper.position.y=.07;
const pencil=part(pad,cylinder(.055,1.94),0xf1aa22,0,.14,.76);
pencil.rotation.z=1.43;
part(pencil,new T.ConeGeometry(.055,.19,12),0xd7a472,0,1.06,0);
part(pencil,cylinder(.056,.14),0xee8580,0,-.97,0);

// Clear mixing bowl, rolled lip and a dispenser pivoting around its opening.
const bowl=mesh(new T.CylinderGeometry(2.18,1.93,1.06,96,1,true),
  new T.MeshPhongMaterial({color:0x92deff,transparent:true,opacity:.17,side:T.DoubleSide,depthWrite:false}),.54);
const lip=part(bowl,new T.TorusGeometry(2.18,.035,10,96),0xd5fcff,0,.53,0);
lip.rotation.x=Math.PI/2;
const bottle=new T.Group();
scene.add(bottle);
const cap=part(bottle,cylinder(.14,.26),0x239aca,0,.13,0);
const shoulder=part(bottle,new T.CylinderGeometry(.34,.14,.24,32),0xfff8e9,0,.38,0);
const body=part(bottle,cylinder(.34,.91),0xfff8e9,0,.95,0);
const band=part(bottle,cylinder(.344,.43),0x239aca,0,.95,0);
const stream=mesh(cylinder(1,1),new T.MeshPhongMaterial({shininess:90}),0);
const grains=new T.InstancedMesh(new T.SphereGeometry(1,7,5),solid(0xfff4df),110);
grains.frustumCulled=false;
scene.add(grains);
const bead=new T.Object3D();
const smooth=(v,a,b)=>T.MathUtils.smoothstep(v,a,b);
const powderName=name=>['Flour','Cornstarch'].includes(name);
function dispense(name,t,level){
  const powder=powderName(name);
  const thick=['Glue','Lotion','Conditioner'].includes(name);
  const color=name==='Dye'?base:thick?0xfff9e8:0x79ceef;
  const lift=smooth(t,0,.21)-smooth(t,.76,1);
  bottle.position.set(.64+2.8*(1-lift),2.18+.4*(1-lift),.12);
  bottle.rotation.z=-1.9+.94*lift;
  cap.visible=shoulder.visible=!powder;
  body.position.y=band.position.y=powder?.46:.95;
  cap.material.color.set(color); band.material.color.set(thick?0x269a90:powder?0xffad38:color);
  const head=smooth(t,.17,.4), tail=smooth(t,.7,.93);
  stream.visible=!powder && head>tail;
  const radius=(thick?.085:.042)*(.6+level*.1);
  stream.material.color.set(color);
  stream.scale.set(radius,2.02*(head-tail),radius);
  stream.position.set(.64,2.18-1.01*(head+tail),.12);
  let count=0;
  for(let i=0;i<(powder?110:20);i++){
    const age=(t-.17-.52*i/(powder?110:20))/.27;
    if(age<0||age>1)continue;
    const spread=(powder?.22:radius)*(1+age)*Math.abs(Math.sin(i*19));
    bead.position.set(.64+spread*Math.cos(i*7),2.18-2*age*age,.12+spread*Math.sin(i*7));
    bead.scale.setScalar((powder?.038:radius*.63)*(.65+.35*Math.cos(i)));
    bead.updateMatrix(); grains.setMatrixAt(count++,bead.matrix);
  }
  grains.material.color.set(powder?0xfff4df:color);
  grains.count=count; grains.instanceMatrix.needsUpdate=true;
}

// Paint on the sphere's UVs so the expression follows the stretching surface.
const face = texture(2048,1024,c=>{
  c.fillStyle='white'; c.fillRect(0,0,2048,1024);
  c.translate(512,463);
  function dot(x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  for(const side of [-1,1]) {
    dot(side*148,40,25,'#ff98aa');
    dot(side*104,0,22,'#221733');
    dot(side*104-5,-7,7,'white');
  }
  c.beginPath(); c.arc(0,9,31,.15,Math.PI-.15);
  c.strokeStyle='#221733'; c.lineWidth=11; c.lineCap='round'; c.stroke();
});
const geometry = new T.SphereGeometry(1,96,64);
const positions = geometry.attributes.position;
const original = positions.array.slice();
const pigment=new T.BufferAttribute(new Float32Array(positions.array.length).fill(1),3);
geometry.setAttribute('color',pigment);
const gel=createSlimeBody(T,original);
// Linear HDR reflection panorama. Only the sample and tools see the window
// and ceiling strips, so the desk keeps its calibrated diffuse lighting.
function classroomLight(){
  const w=512,h=256,data=new Uint16Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h;
    const pane=u>.54&&u<.78&&v>.48&&v<.8&&
      (u-.54)%.08>.006&&(v-.48)%.16>.009;
    const strip=v>.83&&v<.875&&(u<.21||u>.82);
    const bounce=v<.48?[.21,.14,.09]:[.15,.18,.23];
    const rgb=pane?[3.4,4,4.6]:strip?[7,6,5]:bounce;
    const i=(y*w+x)*4;
    for(let k=0;k<3;k++)data[i+k]=T.DataUtils.toHalfFloat(rgb[k]);
    data[i+3]=T.DataUtils.toHalfFloat(1);
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}
const room=classroomLight();
// Tileable height fields remain attached to the UVs during stretching.
function relief(kind){
  const map=texture(512,256,c=>{
    c.fillStyle='#888';c.fillRect(0,0,512,256);
    let seed=27;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const pores=kind==='foam',liquid=kind==='gel';
    for(let i=0;i<(pores?3200:liquid?250:18000);i++){
      const x=random()*512,y=random()*256;
      const r=(.25+random())*(pores?3:liquid?13:1.6);
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,pores?'#151515':random()<.5?'#444':'#ccc');
      g.addColorStop(.7,pores?'#999':'#8888');
      g.addColorStop(1,'#8880');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
  });
  map.colorSpace=T.NoColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.setScalar(kind==='gel'?1:2);
  return map;
}
const grain=relief('grain'), pores=relief('foam'), waves=relief('gel');
const skin=new T.MeshPhysicalMaterial({vertexColors:true,map:face,transmissionMap:face,envMap:room});
const dropSkin=new T.MeshPhysicalMaterial({envMap:room,roughness:.11,ior:1.35,
  transmission:.48,thickness:.36,attenuationDistance:.8,clearcoat:.55,clearcoatRoughness:.1});
function finish(i){
  const slime=i===0,foam=i===4;
  const sheen=[.62,.03,.09,.44,0][i];
  skin.roughness=[.16-.085*wet+.1*brittle,.82,.66,.24,.94][i];
  skin.clearcoat=sheen;
  skin.clearcoatRoughness=slime?.09:.23;
  skin.ior=slime?1.36:1.45;
  skin.transmission=slime?.33+.32*wet-.2*brittle:0;
  skin.attenuationColor.set(dye.value).lerp(new T.Color(0xffffff),.28);
  skin.attenuationDistance=1.25;
  skin.envMapIntensity=slime?.74:.35;
  skin.bumpMap=foam?pores:slime||i===3?waves:grain;
  skin.bumpScale=[.012,.32,.21,.035,.64][i];
  skin.sheen=foam?.17:i===1?.17:0;
  skin.sheenColor.set(dye.value);
  skin.sheenRoughness=.8;
  dropSkin.attenuationColor.copy(skin.attenuationColor);
  dropSkin.roughness=skin.roughness;
  dropSkin.transmission=skin.transmission;
}
const sample = mesh(geometry,skin,0);
const spoon = mesh(new T.CapsuleGeometry(.085,1.7,6,16),solid(0xf4b552),1);
part(spoon,new T.SphereGeometry(1,24,16),0xe29739,0,-.77,0).scale.set(.23,.36,.09);
sample.castShadow=spoon.castShadow=true;
spoon.children[0].castShadow=true;
const base = new T.Color();
let gelTop=0, testHeight=0;
let angle=0, compression=0, stretch=0, drag=0, pointer=null;
let action='', elapsed=0, recovery=0, peak=0;
let softness, flow, tau, reach;
let doses=[], fullBatch=false;
const inputs=[amount,extra];
const previous=new Map();
// Reduced-order gel model. The recipe controls creep and the load the neck
// can carry. Detached pieces keep their own velocity and flatten on contact.
let wet=0, brittle=0, sag=0, neck=0, broken=false, split=0;
let lastLoad=0;

const drops=Array.from({length:7},()=>{
  const blob=mesh(new T.SphereGeometry(1,28,18),dropSkin,0);
  blob.castShadow=true;
  const spot=mesh(new T.PlaneGeometry(1,1),shadow.material,.022);
  spot.rotation.x=-Math.PI/2;
  return {blob,spot};
});
// A tapered bridge hangs from the lifted fragment until its neck drains.
const bridge=mesh(new T.CylinderGeometry(1,1,1,12,24,true),dropSkin,0);
const strand=bridge.geometry.attributes.position;
const strandUV=strand.array.slice();
const origin=new T.Vector3(), end=new T.Vector3(), axis=new T.Vector3();
const vertical=new T.Vector3(0,1,0);
const volumes=[.38,.31,.245,.18,.14,.11,.09];
const total=volumes.reduce((s,r)=>s+r**3,0);
let age=0, remaining=0, fatigue=0;
function updateBridge(){
  const life=.17+.48*wet;
  const tip=drops[0].blob;
  bridge.visible=broken&&tip.visible&&age<life;
  if(!bridge.visible)return;
  origin.set(0,restHeight()*1.35,0);
  end.copy(tip.position);
  axis.subVectors(end,origin);
  const length=axis.length();
  bridge.position.lerpVectors(origin,end,.5);
  bridge.quaternion.setFromUnitVectors(vertical,axis.normalize());
  const bend=axis.copy(vertical).applyQuaternion(bridge.quaternion.clone().invert());
  for(let i=0;i<strandUV.length;i+=3){
    const t=strandUV[i+1]+.5, belly=4*t*(1-t);
    const radius=(.18-.12*belly)*(1-age/life)/Math.sqrt(Math.max(.5,length));
    const drop=.34*belly*age/life;
    strand.setXYZ(i/3,strandUV[i]*radius-bend.x*drop,strandUV[i+1]*length-bend.y*drop,
      strandUV[i+2]*radius-bend.z*drop);
  }
  strand.needsUpdate=true;
  bridge.geometry.computeVertexNormals();
  bridge.geometry.computeBoundingSphere();
}
const down=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
function joinDrops(dt){
  for(const d of drops){
    if(!d.blob.visible||!d.landed||pointer?.piece===d)continue;
    const p=d.blob.position;
    for(const other of drops){
      if(other===d||!other.blob.visible||!other.landed||pointer?.piece===other)continue;
      const q=other.blob.position;
      if(Math.hypot(p.x-q.x,p.z-q.z)>d.blob.scale.x+other.blob.scale.x)continue;
      const volume=d.radius**3+other.radius**3;
      p.lerp(q,other.radius**3/volume);
      d.radius=Math.cbrt(volume);
      other.blob.visible=other.spot.visible=false;
    }
    // Probe against the actual deformed surface, including off-center grabs.
    down.ray.origin.set(p.x,6,p.z);
    const touching=down.intersectObject(sample,false).length>0;
    d.contact=touching?d.contact+dt:0;
    if(d.contact>.16+.28*brittle){
      remaining=Math.max(0,remaining-d.radius**3/total);
      d.blob.visible=d.spot.visible=false;
    }
  }
  if(remaining<1e-6){
    broken=false;remaining=neck=lastLoad=fatigue=peak=testHeight=0;
    action='';pointer=null;
  }
}

// Short, gesture-triggered sounds. No autoplay, downloads or microphone.
let audio, bus, noise, sound=false, nextSound=0;
const soundButton=get('#sound-toggle');
soundButton.onclick=async()=>{
  try{
    if(!audio){
      audio=new AudioContext();
      bus=audio.createGain();bus.connect(audio.destination);
      noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    await audio.resume();
    sound=!sound;
    bus.gain.setTargetAtTime(sound?.48:0,audio.currentTime,.01);
    soundButton.textContent=sound?'Sound on':'Sound off';
    soundButton.setAttribute('aria-pressed',String(sound));
    if(sound)effect('pop');
  }catch{
    soundButton.textContent='Audio unavailable';
    soundButton.disabled=true;
  }
};
function effect(kind){
  if(!sound||audio.state!=='running'||audio.currentTime<nextSound)return;
  const now=audio.currentTime;
  const [start,end,duration,level]={
    pop:[480,1160,.065,.16],tear:[920,145,.19,.43],powder:[4500,2300,.16,.18],
    pour:[1550,570,.14,.29],stir:[340,980,.17,.36],roll:[250,110,.2,.48],
    squish:[610,115,.22,.46],tap:[230,78,.1,.22]
  }[kind];
  nextSound=now+duration*.55;
  const env=audio.createGain(),pitch=.84+Math.random()*.32;
  env.gain.setValueAtTime(.0001,now);
  env.gain.exponentialRampToValueAtTime(level,now+.009);
  env.gain.exponentialRampToValueAtTime(.0001,now+duration);
  env.connect(bus);
  const tonal=kind==='pop'||kind==='tap';
  const source=tonal?audio.createOscillator():audio.createBufferSource();
  const filter=tonal?source:audio.createBiquadFilter();
  if(!tonal){
    source.buffer=noise;
    source.connect(filter);
    filter.type='bandpass';filter.Q.value=kind==='powder'?.7:2.6;
  }
  filter.frequency.setValueAtTime(start*pitch,now);
  filter.frequency.exponentialRampToValueAtTime(end*pitch,now+duration);
  filter.connect(env);
  if(tonal)source.start(now);else source.start(now,Math.random()*.6);
  source.stop(now+duration);
}

// Each air pocket follows a surface vertex. Stretch the lens under tension,
// then expand a thin ring at the local point of rupture.
const bubbleMap=texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#ffffff04');g.addColorStop(.63,'#ffffff18');
  g.addColorStop(.82,'#64366845');g.addColorStop(.91,'#ffffffbb');g.addColorStop(1,'#ffffff00');
  c.fillStyle=g;c.fillRect(0,0,128,128);
  c.fillStyle='#ffffffec';c.beginPath();c.arc(43,37,10,0,Math.PI*2);c.fill();
});
const lens=new T.MeshBasicMaterial({map:bubbleMap,transparent:true,depthWrite:false});
const bubbles=new T.InstancedMesh(new T.PlaneGeometry(1,1),lens,56);
const rings=new T.InstancedMesh(new T.RingGeometry(.46,.49,20),
  new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,depthWrite:false}),56);
for(const group of [bubbles,rings]){
  group.frustumCulled=false;group.count=0;scene.add(group);
}
const pockets=Array.from({length:56},(_,i)=>({
  index:(6+(i*13)%37)*97+(i*37)%96,size:.038+.104*((i*17)%29)/29,
  popped:false,time:0
}));
const lensPose=new T.Object3D();
let popping=false,popDelay=0;
const film=new T.MeshPhysicalMaterial({roughness:.22,clearcoat:.46,transparent:true,opacity:.66,depthWrite:false});
const marks=new T.InstancedMesh(new T.SphereGeometry(1,16,8),film,36);
marks.frustumCulled=false;marks.count=0;scene.add(marks);
let markIndex=0;
function smear(x,z,r){
  if(Math.hypot(x,z)>2.22)return;
  lensPose.position.set(x,.028,z);
  lensPose.rotation.set(0,Math.atan2(-z,x)+.54*Math.sin(markIndex*13),0);
  lensPose.scale.set(r,.013,r*(.55+.26*Math.cos(markIndex*7)));
  lensPose.updateMatrix();
  marks.setMatrixAt(markIndex++%36,lensPose.matrix);
  marks.count=Math.min(markIndex,36);marks.instanceMatrix.needsUpdate=true;
}
const coating=new T.Mesh(new T.SphereGeometry(1,20,12),film);
coating.scale.set(.239,.26,.105);coating.position.y=-.86;spoon.add(coating);
const cling=new T.Mesh(new T.SphereGeometry(1,12,10),film);
cling.position.y=-1.1;spoon.add(cling);
let dyeAngle=.18,previousMotion=0;
function refreshDetails(){
  for(const b of pockets){b.popped=false;b.time=0;}
  popping=false;popDelay=markIndex=marks.count=0;
  film.color.copy(base);dyeAngle=.18;previousMotion=0;
}
function details(dt,mixing,blend,pressing,stirTime){
  const slime=recipe.selectedIndex===0;
  coating.visible=cling.visible=spoon.visible&&stirTime>.18;
  cling.scale.set(.068,.09+.21*smooth(stirTime,1.3,1.78),.068);
  bubbles.count=rings.count=0;popping=false;
  if(!slime)return;
  popDelay-=dt;
  const pressure=Math.max(compression,stretch*.4,stage==='roll'?.45:0);
  const count=mixing?Math.floor(blend*pockets.length):pockets.length;
  const local=new T.Vector3();
  for(let i=0;i<count;i++){
    const b=pockets[i];
    local.fromBufferAttribute(positions,b.index);
    if(showFace&&!mixing&&Math.abs(local.x)<.68&&local.z>.25&&Math.abs(local.y-gelTop*.5)<.38)continue;
    if(!b.popped&&popDelay<=0&&pressure>.14+b.size&&
       (pressing||stretch>.45||(stage==='roll'&&Math.abs(local.z-tool.z)<.25))){
      b.popped=true;b.time=.13;popDelay=.085;effect('pop');
    }
    if(b.popped&&b.time<=0)continue;
    lensPose.position.copy(local).applyMatrix4(sample.matrixWorld);
    lensPose.quaternion.copy(camera.quaternion);
    lensPose.position.addScaledVector(vertical,.008);
    const scale=b.size*(b.popped?1+1.5*(1-b.time/.13):1);
    lensPose.scale.set(scale*(1+compression*.46),scale*(1+stretch*.46-compression*.5),1);
    lensPose.updateMatrix();
    const group=b.popped?rings:bubbles;
    group.setMatrixAt(group.count++,lensPose.matrix);
    if(b.popped){popping=true;b.time=Math.max(0,b.time-dt);}
  }
  bubbles.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true;
}

function clearGel(){
  refreshDetails();
  bridge.visible=false;
  remaining=fatigue=age=0;
  gel.reset();
  sag=neck=split=lastLoad=0;
  broken=false;
  for(const d of drops)d.blob.visible=d.spot.visible=false;
}
function tear(){
  effect("tear");
  broken=true;age=0;remaining=1;
  const tip=pointer?.local?.clone().applyAxisAngle(vertical,angle)??new T.Vector3(0,restHeight()*2,0);
  tip.x+=drag;tip.y=Math.min(2.82,tip.y+stretch);
  if(pointer){pointer.tearX=pointer.side;pointer.tearY=pointer.up;}
  dropSkin.color.copy(base);
  drops.forEach((d,i)=>{
    const a=i*2.4+angle;
    d.radius=volumes[i];d.contact=0;
    d.blob.visible=d.spot.visible=true;
    d.blob.position.copy(tip);d.blob.position.y+=i*.025;
    d.velocity=new T.Vector3(Math.cos(a)*(2.45+i*.23),.4+i*.12,Math.sin(a)*(2.45+i*.23));
    d.flat=1;
    d.landed=false;
  });
}
function stepGel(dt,pressing){
  const load=stretch+Math.abs(drag)*.72;
  // A held strand slowly thins. A quick tug is harder on stiff gel.
  const rate=Math.max(0,load-lastLoad)/Math.max(.001,dt);
  lastLoad=load;
  const stress=load/(1.72-1.04*wet-1.17*brittle)+Math.min(.25,rate*.025)*brittle;
  neck=T.MathUtils.damp(neck,broken?0:Math.min(1.4,stress),stress>neck?4:9,dt);
  fatigue=Math.max(0,fatigue+dt*(stress>.8?(stress-.8)*(.55+wet):-.6));
  if(!broken && neck+fatigue>=.94)tear();
  const target=wet*(.77+.23*wet);
  sag=T.MathUtils.damp(sag,target,.85+wet*1.3+(pressing?2:0),dt);
  if(Math.abs(target-sag)<.001)sag=target;
  if(!load&&neck<.001)neck=0;
  if(broken)age+=dt;
  split=T.MathUtils.damp(split,remaining,9,dt);
  if(Math.abs(split-remaining)<.001)split=remaining;
  // Keep detached droplet collisions stable on slower devices.
  const steps=Math.max(1,Math.ceil(dt*120)), h=dt/steps;
  for(let n=0;n<steps;n++){
    if(!broken)continue;
    for(const d of drops){
      if(!d.blob.visible)continue;
      const p=d.blob.position,v=d.velocity;
      const suspended=d===drops[0]&&(action==='hold'||action==='pull')&&age<.32+.48*wet;
      if(suspended){
        v.set(1.9,-.3,0);
        if(pointer){
          p.x+=(pointer.side-pointer.tearX)*reach;
          p.y=Math.min(2.82,p.y+(pointer.up-pointer.tearY)*reach);
          pointer.tearX=pointer.side;pointer.tearY=pointer.up;
        }else p.x+=h*.63;
        p.y-=h*age*.9;
      }else if(pointer?.piece===d){
        p.copy(pointer.target);v.setScalar(0);
      }else{
        if(action==='press'&&d.landed){v.x-=p.x*h*19;v.z-=p.z*h*19;}

        v.y-=12*h;
        p.addScaledVector(v,h);
      }
      if(p.y<=d.radius*d.flat+.025){
        if(!d.landed&&v.y<-.6){smear(p.x,p.z,d.radius*.72);effect('pop');}
        if(!d.landed&&v.y<-.6)v.y*=-.28*(1-wet);
        else {v.y=0;d.landed=true;}
        v.x*=Math.exp(-9*h);v.z*=Math.exp(-9*h);
        d.flat=T.MathUtils.damp(d.flat,.76-.57*wet,11,h);
        p.y=d.radius*d.flat+.025;
      }
      const r=d.radius/Math.sqrt(d.flat);
      const limit=2.28-r,dist=Math.hypot(p.x,p.z);
      if(dist>limit){
        p.x*=limit/dist;p.z*=limit/dist;
        v.x*=-.12;v.z*=-.12;
      }
      d.blob.scale.set(r,d.flat*d.radius,r);
      d.spot.position.set(p.x,.022,p.z);
      d.spot.scale.setScalar(3.4*r);
    }
  }
  if(broken)joinDrops(dt);
  updateBridge();
}

function tune() {
  const i=recipe.selectedIndex;
  const [a,b,,note]=recipes[i];
  get('#ingredient').textContent=a+' · '+amount.value;
  get('#additive').textContent=b+' · '+extra.value;
  inputs.forEach((input,i)=>{
    previous.set(input,+input.value);
    for(const button of input.parentElement.querySelectorAll('button')){
      const more=button.dataset.step==='1';
      button.disabled=+input.value===(more?9:1);
      button.setAttribute('aria-label',(more?'Increase ':'Decrease ')+(i?b:a));
    }
  });
  get('#prediction').textContent=note;
  get('#mix').textContent=i===4?'Mold foam':'Mix & mold';
  const firm=(amount.value-1)/8, liquid=(extra.value-1)/8;
  softness=.28+.43*(1-firm)+(i===4?0:.18*liquid);
  flow=[.34,.14,.11,.72,0][i]*(.7+liquid-.48*firm);
  tau=[.24+.6*(1-firm),.68,1.05,.32,.18+liquid*1.55][i];
  reach=[1.05,.48,.59,.24,.32][i]*softness;
  wet=i===0?smooth(4.7+3.4*(liquid-.375)-Number(amount.value),0,4):0;
  brittle=i===0?smooth(Number(amount.value)-2*liquid,5.6,8):0;
  if(i===0){
    reach=1.23+.45*wet-.4*brittle;
    tau=.24+.47*wet;
    get('#prediction').textContent=wet>.55?'Runny slime · Watch it spread, then stretch until it tears. Try more activator.':
      brittle>.55?'Stiff slime · Try a gentle pull, then a sharp tug. Less activator makes it stretchier.':
      'Try activator 1 and lotion 9 for a puddle. Compare with activator 9 and lotion 1.';
  }
  finish(i);
  base.set(dye.value);
}
function start(next) {
  pointer=null;
  if(action==='hold'||action==='pull'||action==='press'||action==='tap')gel.resetGrab();
  testHeight=['hold','pull','tap','press'].includes(next)?gelTop:0;
  if(next==='tap')effect('tap');
  if(['press','pull','hold'].includes(next))effect(recipe.selectedIndex===4?'roll':'squish');
  action=next;
  elapsed=recovery=peak=0;
  if (!next || next==='mix') {
    clearGel();
    angle=compression=stretch=drag=0;
    status.textContent=hint;
  }
}
// Hands-on mode drives the same recipe timeline as automatic mixing.
// Each dose is metered. Circular travel blends dye, rolling travel molds it.
const manual=get('#manual'), step=get('#step');
const pin=new T.Group();
scene.add(pin);
pin.rotation.z=Math.PI/2;
const barrel=part(pin,cylinder(.21,2.55),0xe2ac6b,0,0,0);
barrel.castShadow=true;
for(const side of [-1,1]){
  part(pin,cylinder(.095,.52),0x84452c,0,side*1.5,0);
  part(pin,cylinder(.218,.055),0xa96330,0,side*1.16,0);
}
let hands=false,stage='',turns=0,travel=0,autoStep=false;
const tool=new T.Vector3();
const toolPlane=new T.Plane(vertical,-.35);
function setStage(next){
  stage=next;
  autoStep=false;pointer=null;
  tool.set(next==='stir'?.85:next==='pour'?.64:0,0,next==='roll'?-.95:.12);
  step.textContent=next==='pour'?'Pour dose':next==='stir'?'Stir':'Knead';
}
function manualMode(on){
  hands=on;
  manual.textContent=on?'Cancel':'Hands-on';
  manual.disabled=recipe.selectedIndex===4;
  step.hidden=!on;
  get('#mix').hidden=on;
  for(const input of [mold,dye,...inputs,get('#turn'),get('#tap'),get('#press'),get('#pull')])input.disabled=on;
  for(const input of inputs)for(const b of input.parentElement.querySelectorAll('button')){
    b.disabled=on||+input.value===(b.dataset.step==='1'?9:1);
  }
  if(!on){stage='';autoStep=false;pointer=null;return;}
  batch();
  turns=travel=0;
  setStage('pour');
}
manual.onclick=()=>{
  if(hands){manualMode(false);start('');}
  else manualMode(true);
};
step.onclick=()=>{autoStep=true;pointer=null;};
function moveTool(e,first){
  const box=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-box.left)/box.width-1,y:1-2*(e.clientY-box.top)/box.height},camera);
  const p=ray.ray.intersectPlane(toolPlane,new T.Vector3());
  if(!p)return;
  p.y=0;
  p.clampLength(0,1.25);
  if(stage==='stir'&&!first&&p.length()>.27&&tool.length()>.27){
    const delta=Math.atan2(tool.x*p.z-tool.z*p.x,tool.dot(p));
    turns+=Math.min(.65,Math.abs(delta))/(2*Math.PI);
  }
  if(stage==='roll'&&!first)travel+=Math.abs(tool.z-p.z);
  tool.copy(p);
}
function handTick(dt){
  const n=doses.length;
  if(stage==='pour'){
    const i=Math.floor(elapsed);
    if(pointer||autoStep)elapsed+=dt/(.65+doses[i][1]*.135);
    if(elapsed>=i+1){
      elapsed=i+1;
      setStage(elapsed===n?'stir':'pour');
    }
  }else if(stage==='stir'){
    if(autoStep){
      turns+=dt*.85;
      tool.set(.89*Math.cos(turns*Math.PI*2),0,.89*Math.sin(turns*Math.PI*2));
    }
    elapsed=n+1.32*Math.min(1,turns/2);
    if(turns>=2){
      if(recipe.selectedIndex===3){manualMode(false);elapsed=n+1.78;}
      else setStage('roll');
    }
  }else if(stage==='roll'){
    if(autoStep){
      const z=-.95*Math.cos(travel*Math.PI/1.9);
      tool.set(0,0,z);
      travel+=dt*2;
    }
    elapsed=n+1.33+.48*Math.min(1,travel/5.7);
    if(travel>=5.7)manualMode(false);
  }
}
function guidance(){
  if(stage==='pour')return 'Hold & drag to pour '+doses[Math.floor(elapsed)][0]+' · '+Math.floor(elapsed%1*100)+'%';
  if(stage==='stir')return 'Circle the spoon twice · '+Math.min(100,Math.floor(turns*50))+'%';
  return 'Roll back and forth to knead · '+Math.min(100,Math.floor(travel/5.7*100))+'%';
}

function reset() {
  manualMode(false);
  dye.value=recipes[recipe.selectedIndex][2];
  amount.value=5; extra.value=4; mold.selectedIndex=0;
  tune(); start('');
}
recipe.onchange=reset;
get('#reset').onclick=reset;
function batch(single){
  const i=recipe.selectedIndex;
  fullBatch=!single;
  doses=i===4?[]:single?[single]:[
    ...(i===0?[['Glue',6]]:[]),
    ...inputs.map((input,k)=>[recipes[i][k],+input.value]),
    ['Dye',2]
  ];
  start('mix');
}
inputs.forEach((input,k)=>{
  for(const button of input.parentElement.querySelectorAll('button')){
    button.onclick=()=>{
      input.stepUp(+button.dataset.step);
      input.oninput();
    };
  }
  input.oninput=()=>{
    const increase=+input.value>previous.get(input);
    tune();
    if(increase||recipe.selectedIndex===4) batch([recipes[recipe.selectedIndex][k],+input.value]);
    else start('');
  };
});
dye.oninput=()=>{tune();start('')};
dye.onchange=()=>batch(['Dye',2]);
mold.onchange=()=>start('');
get('#mix').onclick=()=>batch();
for(const id of ['tap','press','pull']) get('#'+id).onclick=()=>start(id);
get('#turn').onclick=()=>angle+=Math.PI/4;
reset();

const ray = new T.Raycaster();
const tray=new T.Plane(vertical,0);
canvas.onpointerdown=e=>{
  if(pointer)return;
  if(hands){
    autoStep=false;pointer={id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
    moveTool(e,true);
    return;
  }
  if(action==='mix')return;
  const rect=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
  const hit=ray.intersectObject(sample)[0];
  const picked=broken&&ray.intersectObjects(drops.filter(d=>d.blob.visible&&d.landed).map(d=>d.blob),false)[0];
  const piece=picked&&drops.find(d=>d.blob===picked.object);
  start(piece?'moveDrop':hit?'hold':'turn');
  if(hit&&recipe.selectedIndex===0&&!broken)gel.grab(sample.worldToLocal(hit.point.clone()));
  canvas.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,angle,up:0,side:0,piece,
    target:piece?piece.blob.position.clone():null,local:hit?.point.clone().applyAxisAngle(vertical,-angle)};
};
canvas.onpointermove=e=>{
  if(pointer?.id!==e.pointerId) return;
  if(hands){moveTool(e,false);return;}
  const dx=e.clientX-pointer.x;
  if(pointer.piece){
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera);
    ray.ray.intersectPlane(tray,pointer.target);
    pointer.target.y=pointer.piece.radius*pointer.piece.flat+.02;
  }else if(action==='turn') angle=pointer.angle+dx*.014;
  else {
    pointer.up=T.MathUtils.clamp((pointer.y-e.clientY)/100,0,1);
    pointer.side=T.MathUtils.clamp(dx/130,-1,1);
  }
};
canvas.onlostpointercapture=e=>{
  if(pointer?.id===e.pointerId) {pointer=null;if(!hands)action='';}
};

function restHeight(){return (1.02-flow*.65)*(1-.79*sag)*(1-.25*split)}

function shape(mix,stir,tint,physical) {
  const squeeze=physical?0:compression, lift=physical?0:stretch;
  const exponent=mold.selectedIndex===0?.65+.35*sag:1;
  const round=v=>Math.sign(v)*Math.abs(v)**exponent;
  const height=restHeight()*(1-squeeze)*(1-mix*.77);
  const width=Math.min(1.92-.53*split,1.08*(1-.32*split)/Math.sqrt(height+.23*lift));
  shadow.scale.setScalar(width);
  for(let j=0;j<original.length;j+=3) {
    const x=original[j],y=original[j+1],z=original[j+2];
    const t=(round(y)+1)*.5;
    const theta=Math.atan2(z,x);
    const lobes=mold.selectedIndex===2?.11*Math.cos(6*theta)*(1-y*y):0;
    const swirl=stir*.1*Math.sin(3*theta-12*elapsed+4*y);
    const ripple=stir*.08*t*(1-y*y)*Math.sin(3*theta-12*elapsed+9*y);
    // A spot under the nozzle winds into ribbons as the spoon turns.
    if(tint>0){
      const winding=Math.max(0,elapsed-doses.length);
      const phase=theta-dyeAngle-winding*(5+12*y+2*Math.sin(7*y));
      const spot=Math.exp(-5*(1-Math.cos(phase))-12*(y-.91)**2);
      const ribbons=(.5+.5*Math.cos(phase*2+Math.sin(phase*3+8*y)))**3;
      const concentration=tint*t*(spot+(ribbons-spot)*smooth(winding,0,.4));
      pigment.setXYZ(j/3,1-concentration*(1-base.r),1-concentration*(1-base.g),1-concentration*(1-base.b));
    }
    const puddle=sag*(.08*Math.sin(3*theta+.5)+.047*Math.cos(5*theta))*(1-y*y);
    const pinch=.94*Math.min(1,neck)*Math.exp(-32*(t-.67)**2);
    const r=width*(1+lobes*(1-sag)+swirl+puddle-.13*y)*(1-.24*lift*t)*(1-pinch);
    positions.array[j]=round(x)*r+(physical?0:drag*t*t);
    const press=stage==='roll'?.35*Math.exp(-12*(round(z)*r-tool.z)**2):0;
    positions.array[j+1]=(2*height*t+lift*t*t+ripple)*(1-press);
    positions.array[j]*=1+.14*press;
    positions.array[j+2]=round(z)*r;
  }
  if(physical)gelTop=gel.deform(positions.array);
  if(!tint) pigment.array.fill(1);
  pigment.needsUpdate=true;
  positions.needsUpdate=true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  sample.rotation.y=angle;
}
const white=new T.Color(0xffffff);
let lastFrame='',showFace=true;
get('#face-toggle').onclick=()=>{
  showFace=!showFace;
  get('#face-toggle').setAttribute('aria-pressed',String(showFace));
  get('#face-toggle').textContent=showFace?'Hide face':'Show face';
};
SimKit.loop(dt=>{
  const resized=syncSize(!!pointer);
  const distance=Math.max(7.6,8.5/camera.aspect);
  camera.position.set(0,1+distance*.43,distance*.903);
  camera.lookAt(0,1,0);
  if(hands)handTick(dt);else elapsed+=dt;
  const foam=recipe.selectedIndex===4;
  const pouring=action==='mix' && elapsed<doses.length;
  const stirTime=elapsed-doses.length;
  const duration={press:5,tap:.19,pull:1.4,mix:doses.length+(foam?1.65:2.15)}[action];
  if(elapsed>=duration) action='';
  const mixing=action==='mix';
  const blend=mixing?smooth(stirTime,0,1.32):1;
  const mix=mixing?(foam?Math.sin(Math.PI*elapsed/1.65)**2:
    (hands?1:smooth(elapsed,0,.24))*(1-smooth(stirTime,1.33,2.15))):0;
  // Grow the pool by the proportion of measured ingredients already added.
  let fill=1;
  if(stage==='pour'){
    const total=doses.reduce((sum,d)=>sum+d[1],0);
    fill=doses.reduce((sum,d,i)=>sum+d[1]*smooth(elapsed-i,.22,.87),0)/total;
  }
  sample.visible=shadow.visible=fill>0;
  sample.scale.set(Math.sqrt(fill),.4+.6*fill,Math.sqrt(fill));
  bowl.visible=mixing&&!foam&&stage!=='roll';
  pin.visible=stage==='roll';
  if(pin.visible){
    pin.position.set(tool.x*.26,.21+2*restHeight()*(1-mix*.77)*(.71-.13*Math.abs(tool.z)),tool.z);
    pin.rotation.x=tool.z/.21;
  }
  bottle.visible=grains.visible=pouring;
  stream.visible=false;
  const dose=doses[Math.floor(elapsed)];
  if(pouring) dispense(dose[0],elapsed%1,dose[1]);
  spoon.visible=mixing&&!foam&&!pouring&&stirTime<1.78;
  const spin=stirTime*8;
  spoon.position.set(.82*Math.cos(spin),1.13+1.9*(1-smooth(stirTime,0,.28)+smooth(stirTime,1.32,1.78)),.82*Math.sin(spin));
  if(stage==='pour'){
    const dx=tool.x-.64,dz=tool.z-.12;
    bottle.position.set(tool.x,2.18,tool.z);
    bottle.rotation.z=pointer||autoStep?-.96:-1.88;
    stream.position.x+=dx;stream.position.z+=dz;
    grains.position.set(dx,0,dz);
    if(!pointer&&!autoStep)stream.visible=grains.visible=false;
  }else grains.position.setScalar(0);
  if(stage==='stir')spoon.position.set(tool.x,1.13,tool.z);
  if(stage==='roll')spoon.visible=false;
  spoon.rotation.z=-spoon.position.x*.48;
  skin.color.copy(base).lerp(white,foam?0:(1-blend)*(fullBatch?.94:.24));
  if(pouring&&dose[0]==='Dye'&&hands)dyeAngle=Math.atan2(tool.z,tool.x);
  if(mixing&&elapsed!==previousMotion){
    if(pouring&&(stream.visible||grains.count))effect(powderName(dose[0])?'powder':'pour');
    else if(pin.visible)effect('roll');
    else if(spoon.visible)effect('stir');
    if(!foam&&stirTime>.22&&stirTime<1.32&&Math.floor(stirTime*14)!==Math.floor((previousMotion-doses.length)*14)){
      const a=hands?Math.atan2(tool.z,tool.x):spin;
      const phase=Math.floor(stirTime*14);
      if(Math.sin(phase*17)>.21){
        const r=1.58+.36*Math.sin(11*stirTime);
        const size=.058+.068*blend;
        smear(Math.cos(a)*r,Math.sin(a)*r,size);
        smear(Math.cos(a+.07)*(r+.14),Math.sin(a+.07)*(r+.14),size*.36);
      }
    }
  }
  previousMotion=elapsed;
  const decal=mixing||!showFace?null:face;
  if(skin.map!==decal){
    skin.map=decal;
    skin.transmissionMap=decal;
    skin.needsUpdate=true;
  }
  const up=broken?0:action==='pull'?1:pointer?.up||0;
  const pressing=!(broken&&action==='hold')&&['hold','press','tap'].includes(action);
  const jam=recipe.selectedIndex===3 && action==='tap';
  const target=pressing?softness*(1-up)*(jam?.15:1):0;
  const physical=!mixing&&recipe.selectedIndex===0;
  compression=T.MathUtils.damp(compression,target,pressing?(action==='tap'?28:6):1/tau,dt);
  stretch=T.MathUtils.damp(stretch,up*reach,broken?15:up?9:1/tau,dt);
  drag=T.MathUtils.damp(drag,(broken?0:pointer?.side||0)*reach,9,dt);
  let moving=false;
  if(physical){
    stepGel(dt,pressing);
    const height=restHeight();
    gel.configure(height,Math.min(1.92-.53*split,1.08*(1-.32*split)/Math.sqrt(height)),
      mold.selectedIndex===0?.65+.35*sag:1,mold.selectedIndex===2?.11*(1-sag):0);
    const lifting=up>0||Math.abs(pointer?.side||0)>.05;
    moving=gel.advance(dt,!broken&&(pressing||up>0),drag*Math.cos(angle),
      lifting?stretch:-compression*height*1.6,drag*Math.sin(angle),wet,brittle);
  }
  const frame=[showFace,sag,neck,split,angle,compression,stretch,drag,flow,mold.selectedIndex,base.getHex(),recipe.selectedIndex].join('/');
  const falling=broken&&(pointer?.piece||drops.some(d=>d.blob.visible&&(!d.landed||d.contact||d.velocity.lengthSq()>.000001||Math.abs(d.flat-(.76-.57*wet))>.001)));
  const manualFrame=hands?[stage,elapsed,tool.x,tool.z,!!pointer,autoStep,showFace].join('/'):'';
  const redraw=resized||moving||falling||popping||(hands?manualFrame!==lastFrame:mixing||frame!==lastFrame);
  if(redraw){
    lastFrame=hands?manualFrame:mixing?'':frame;
    const tint=mixing&&doses.at(-1)?.[0]==='Dye'?smooth(stirTime,-.62,-.32)*(1-blend):0;
    shape(mix,foam||pouring||stage==='roll'?0:mix,tint,physical);
    shadow.scale.multiplyScalar(Math.sqrt(fill));
    skin.thickness=Math.max(.07,(physical?gelTop:restHeight())*(mixing?.3:.72));
    sample.updateMatrixWorld();
    details(dt,mixing,blend,pressing,stirTime);
    renderer.render(scene,camera);
  }
  // Express vertical displacement relative to the resting sample height.
  if(!action && Math.max(compression,stretch,Math.abs(drag))<.0001) compression=stretch=drag=0;
  const strain=physical?(testHeight?Math.abs(gelTop/testHeight-1):0):Math.abs(stretch/(2*restHeight())-compression);
  peak=Math.max(peak,strain);
  let message=physical?'Grab any spot · Drag up or sideways · Release to drop':hint;
  if(hands)message=guidance();
  else if(mixing) message=pouring?
    (powderName(dose[0])?'Sprinkling ':'Pouring ')+dose[0]+' · '+(Math.floor(elapsed)+1)+' of '+doses.length:
    (foam?(elapsed<.825?'Compressing foam':'Releasing foam'):stirTime<1.33?'Stirring':'Shaping')+' · '+Math.round(elapsed/duration*100)+'%';
  else if(broken) message=bridge.visible?'Strand thinning under gravity…':
    action==='press'?'Gathering pieces…':'Drag pieces together or use Press 5s to gather them';
  else if(neck>.62&&wet+brittle>.25) message='Thinning strand · Release now or keep pulling to tear';
  else if(pressing||up) message=(up?'Stretching':'Pressing')+' · '+elapsed.toFixed(1)+' s · '+Math.round(strain*100)+'% height change';
  else if(peak>.001) {
    if(strain>peak*.1) recovery+=dt;
    message='Peak deformation '+Math.round(peak*100)+'% · '+(strain>peak*.1?'Recovering…':'90% recovered in '+recovery.toFixed(2)+' s');
  }
  else if(sag>.4) message='Slumping · '+Math.round(79*sag)+'% height lost · Try Stretch';
  if(status.textContent!==message) status.textContent=message;
},{el:canvas,maxDt:.08});
