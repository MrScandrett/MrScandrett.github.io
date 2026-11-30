import { THREE as T } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

function buildStudio(){
  const canvas=document.createElement('canvas');
  canvas.className='station-model';
  canvas.setAttribute('aria-hidden','true');
  const {renderer,scene,camera,syncSize}=createScene(canvas,{THREE:T,alpha:true,maxDpr:1.5,fov:31});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene.add(new T.HemisphereLight(0xfff5dd,0x968e83,2.1));
  const light=new T.DirectionalLight(0xffecc5,2.4);
  light.position.set(-3,6,5);scene.add(light);
  light.castShadow=true;
  light.shadow.mapSize.set(512,512);
  Object.assign(light.shadow.camera,{left:-2.4,right:2.4,top:2.7,bottom:-2.2,near:1,far:14});
  light.shadow.normalBias=.013;
  const floor=new T.Mesh(new T.PlaneGeometry(12,12),new T.ShadowMaterial({opacity:.22}));
  floor.rotation.x=-Math.PI/2;floor.position.y=-.035;floor.receiveShadow=true;scene.add(floor);
  camera.position.set(1.5,2.8,6.5);camera.lookAt(0,.85,0);
  const models={}, materials=new Map(), box=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(1,1,1,40), sphere=new T.SphereGeometry(1,40,24);
  const wood=0x92603e, gold=0xc99a44, ivory=0xfff2d4, dark=0x33434c;
  // A small shared grain tile follows the UVs on the cabinet, easel and bases.
  const grain=document.createElement('canvas');grain.width=256;grain.height=96;
  const pen=grain.getContext('2d');pen.fillStyle='#fff2d9';pen.fillRect(0,0,256,96);
  for(let row=0;row<48;row++){
    pen.beginPath();
    for(let x=0;x<=256;x+=4){
      const y=row*2+Math.sin(x*Math.PI/128+row*.34)*1.6+Math.sin(x*Math.PI/64)*.7;
      if(x===0)pen.moveTo(x,y);else pen.lineTo(x,y);
    }
    pen.strokeStyle=row%4===0?'#ba936c':'#e6cfaf';pen.lineWidth=.65;pen.stroke();
  }
  const timber=new T.CanvasTexture(grain);timber.colorSpace=T.SRGBColorSpace;
  function mesh(parent,geometry,color,x,y,z,w,h,d,metal=0){
    const key=color+'-'+metal;
    if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,metalness:metal,roughness:metal>.3?.32:.58,map:color===wood?timber:null}));
    const obj=new T.Mesh(geometry,materials.get(key));
    obj.castShadow=true;obj.receiveShadow=true;
    obj.position.set(x,y,z);obj.scale.set(w,h,d);parent.add(obj);return obj;
  }
  function group(parent){const g=new T.Group();parent.add(g);return g}
  for(const name of ['globe','piano','drum','balance','lamp','easel'])models[name]=group(scene);
  const globe=models.globe;
  mesh(globe,cylinder,wood,0,.09,0,.55,.17,.55);
  mesh(globe,cylinder,gold,0,.36,0,.095,.55,.095,.45);
  const axis=group(globe);axis.position.y=1.37;axis.rotation.z=-.41;
  mesh(axis,new T.TorusGeometry(.89,.038,10,64,Math.PI),gold,0,0,0,1,1,1,.5).rotation.z=-Math.PI/2;
  const earth=mesh(axis,sphere,0xffffff,0,0,0,.79,.79,.79);
  earth.material=earth.material.clone();
  for(const sign of [-1,1])mesh(axis,cylinder,gold,0,sign*.84,0,.045,.14,.045,.6);
  for(let j=0;j<=12;j++){
    const a=j*Math.PI/12-Math.PI/2;
    mesh(axis,box,ivory,.89*Math.cos(a),.89*Math.sin(a),.035,j%3===0?.063:.032,.009,.012).rotation.z=a;
  }
  mesh(globe,cylinder,gold,0,.17,0,.41,.025,.41,.55);
  const piano=models.piano, keys=[];
  mesh(piano,box,wood,0,.45,0,2.75,.48,1.25);
  mesh(piano,box,0x74443c,0,.89,-.48,2.75,.65,.35);
  for(let i=0;i<5;i++){
    const key=mesh(piano,box,ivory,(i-2)*.51,.75,.12,.49,.18,1.02);
    key.userData.action=i;keys.push(key);
    if([0,1,3].includes(i))mesh(piano,box,dark,(i-1.5)*.51,.88,-.12,.18,.16,.55);
  }
  for(const side of [-1,1]){
    mesh(piano,box,wood,side*1.31,.77,.05,.11,.23,1.07);
    for(const depth of [-.4,.4])mesh(piano,box,wood,side*1.14,.13,depth,.18,.25,.18);
  }
  mesh(piano,box,gold,0,1.22,-.47,2.77,.04,.39,.45);
  mesh(piano,box,0xa74b51,0,.865,-.30,2.49,.035,.04);
  const kit=models.drum,heads=[];
  for(let i=0;i<3;i++){
    const x=(i-1)*.89,y=[.48,.81,1.22][i],r=[.51,.42,.47][i];
    mesh(kit,cylinder,dark,x,y/2,0,.045,y,.045,.5);
    mesh(kit,cylinder,dark,x,.05,0,.28,.08,.28);
    if(i<2){
      mesh(kit,cylinder,[0xb34e41,0x507f86][i],x,y,0,r,.45,r).userData.action=i;
      for(const offset of [-.216,.216])mesh(kit,cylinder,0xb9c3c6,x,y+offset,0,r+.018,.035,r+.018,.65);
      for(let j=0;j<8;j++)mesh(kit,cylinder,gold,x+r*Math.cos(j*Math.PI/4),y,r*Math.sin(j*Math.PI/4),.018,.42,.018,.6);
    }
    const head=mesh(kit,i===2?sphere:cylinder,i===2?gold:ivory,x,y+.24,0,r+.025,.07,r+.025,i===2?.5:0);
    head.userData.action=i;heads.push(head);
  }
  mesh(kit,sphere,gold,.89,1.37,0,.48,.04,.48,.5).userData.action=2;
  mesh(kit,cylinder,dark,.89,1.54,0,.035,.10,.035,.55);
  const balance=models.balance;
  mesh(balance,cylinder,wood,0,.09,0,.57,.16,.45);
  mesh(balance,cylinder,gold,0,.64,0,.09,1.05,.09,.5);
  const beam=group(balance);beam.position.y=1.12;
  mesh(beam,box,wood,0,0,0,2.55,.12,.14);
  mesh(balance,cylinder,gold,0,1.12,.09,.112,.14,.112,.55).rotation.x=Math.PI/2;
  mesh(balance,box,ivory,0,1.36,-.09,.45,.24,.045);
  for(const x of [-.15,0,.15])mesh(balance,box,dark,x,1.39,-.06,.012,.075,.008);
  mesh(beam,box,0xbf5544,0,.16,0,.026,.32,.032);
  const blocks=[];
  for(const side of [-1,1]){
    mesh(beam,cylinder,gold,side,.09,0,.43,.13,.43,.4).userData.action=side<0?0:1;
    for(let i=0;i<6;i++){
      const b=mesh(beam,box,side<0?0x398788:0xde7d4b,side+(i%2-.5)*.25,.27+Math.floor(i/2)*.24,0,.23,.23,.23);
      b.userData.action=side<0?0:1;blocks.push(b);
    }
  }
  const easel=models.easel,tiles=[];
  for(const side of [-1,1])mesh(easel,box,wood,side*.61,1,0,.12,2,.14).rotation.z=side*.13;
  mesh(easel,box,wood,0,.83,-.32,.15,1.7,.16).rotation.x=.35;
  mesh(easel,box,gold,0,1.2,.11,1.69,1.69,.12);
  for(let i=0;i<36;i++){
    const tile=mesh(easel,box,ivory,(i%6-2.5)*.25,1.2+(2.5-Math.floor(i/6))*.25,.2,.246,.246,.09);
    tile.material=tile.material.clone();tile.userData.action=i;tiles.push(tile);
  }
  mesh(easel,box,wood,0,.36,.19,1.88,.10,.37);
  mesh(easel,box,dark,0,2.04,.18,.33,.12,.10,.45);
  mesh(easel,cylinder,gold,.46,.45,.25,.028,.55,.028).rotation.z=1.45;
  mesh(easel,sphere,0x62778e,.78,.46,.25,.11,.036,.032);
  const lamp=models.lamp;
  mesh(lamp,box,wood,0,.12,0,2.65,.22,1.45);
  for(const x of [-.87,.87])mesh(lamp,box,0x376b70,x,.25,0,.055,.055,.98);
  for(const z of [-.46,.46])mesh(lamp,box,0x376b70,0,.25,z,1.8,.055,.055);
  mesh(lamp,cylinder,dark,-.85,.44,0,.17,.58,.17).rotation.x=Math.PI/2;
  mesh(lamp,cylinder,gold,.83,.42,.03,.24,.34,.24,.5);
  const bulb=mesh(lamp,sphere,ivory,.83,.85,.03,.35,.42,.35);bulb.material=bulb.material.clone();
  for(const z of [-.245,.24])mesh(lamp,cylinder,0xc98946,-.85,.44,z,.173,.08,.173,.48).rotation.x=Math.PI/2;
  for(const y of [.34,.40,.46,.52])mesh(lamp,cylinder,0x9d7948,.83,y,.03,.205,.028,.205,.52);
  for(const x of [-.30,.27])mesh(lamp,cylinder,gold,x,.29,.47,.075,.13,.075,.5);
  bulb.material.transparent=true;bulb.material.opacity=.72;bulb.material.roughness=.18;bulb.castShadow=false;
  const filament=mesh(lamp,new T.TorusGeometry(.094,.012,8,20,Math.PI),0xf2a337,.83,.83,.05,1,1,1);
  for(const x of [.735,.925])mesh(lamp,cylinder,dark,x,.70,.05,.009,.26,.009);
  const lever=group(lamp);lever.position.set(-.3,.32,.47);
  mesh(lever,box,0xc66043,.27,0,0,.6,.1,.16);
  lamp.traverse(o=>{if(o.isMesh)o.userData.action=0});
  let surface,active,lastHit=-1,release;
  function show(name){for(const [id,m] of Object.entries(models))m.visible=id===name}
  function update(){
    if(!surface)return;
    const state=window.classroomModelState();
    earth.rotation.y=T.MathUtils.degToRad(state.angle-90);
    beam.rotation.z=T.MathUtils.degToRad(Math.max(-14,Math.min(14,(state.left-state.right)*4)));
    blocks.forEach((b,i)=>b.visible=i%6<(i<6?state.left:state.right));
    tiles.forEach((t,i)=>t.material.color.set(state.pixels[i]));
    filament.material.emissive.setHex(state.lit?0xffa723:0);
    bulb.material.emissive.setHex(state.lit?0xffc448:0);lever.rotation.z=state.lit?0:.65;
    keys.forEach((k,i)=>k.position.y=i===lastHit?.68:.75);
    heads.forEach((k,i)=>k.scale.y=i===lastHit?.035:.07);
    syncSize();camera.aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);camera.updateProjectionMatrix();camera.position.z=Math.max(6.5,6/camera.aspect);camera.lookAt(0,.9,0);renderer.render(scene,camera);
  }
  function icon(name){
    show(name);renderer.setPixelRatio(1);renderer.setSize(176,120,false);
    camera.aspect=176/120;camera.updateProjectionMatrix();camera.position.z=5.3;camera.lookAt(0,1,0);
    renderer.render(scene,camera);
    const el=document.querySelector('[data-trip="'+name+'"] .object');
    el.style.backgroundImage='url('+canvas.toDataURL()+')';el.classList.add('modeled');
  }
  blocks.forEach(b=>b.visible=false);
  Object.keys(models).filter(name=>name!=='globe').forEach(icon);
  new T.TextureLoader().load(window.EarthEngine.textures.day,texture=>{
    texture.colorSpace=T.SRGBColorSpace;earth.material.map=texture;earth.material.needsUpdate=true;
    // Generate the shelf view before restoring the active camera and viewport.
    icon('globe');mount();
  });
  const observer=new ResizeObserver(update);
  function mount(){
    clearTimeout(release);lastHit=-1;observer.disconnect();
    surface=document.querySelector('.worktable');active=surface?.dataset.station;
    if(!surface)return;
    if(active==='globe' && !earth.material.map){surface.classList.remove('with-model');surface=null;return}
    show(active);surface.prepend(canvas);surface.classList.add('with-model');
    renderer.setSize(1,1,false);observer.observe(surface);update();
  }
  const ray=new T.Raycaster();
  canvas.onpointerdown=e=>{
    if(active==='globe'){canvas.setPointerCapture(e.pointerId);canvas.dataset.x=e.clientX;return}
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera);
    const hit=ray.intersectObjects(models[active].children,true).find(h=>h.object.visible&&h.object.userData.action!==undefined);
    if(!hit)return;
    const selector={piano:':scope > button',drum:':scope > button',lamp:':scope > button',balance:'.weights button',easel:'.paper button'}[active];
    surface.querySelectorAll(selector)[hit.object.userData.action]?.click();
  };
  canvas.onpointermove=e=>{
    if(active==='globe'&&canvas.hasPointerCapture(e.pointerId)){window.turnClassroomGlobe((e.clientX-Number(canvas.dataset.x))*.8);canvas.dataset.x=e.clientX}
  };
  document.addEventListener('classroom-station-change',mount);
  document.addEventListener('classroom-model-change',()=>{
    if(surface?.dataset.note!==undefined){
      lastHit=Number(surface.dataset.note);delete surface.dataset.note;
      clearTimeout(release);release=setTimeout(()=>{lastHit=-1;update()},150);
    }
    update();
  });
  mount();
}
try{buildStudio()}catch(error){console.warn('Using classroom illustrations.',error)}
