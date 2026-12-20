// Original teaching reconstructions. Dimensions are specified by the scene data;
// building details not established by the biblical text or excavation are illustrative.
import {THREE, OrbitControls} from '../vendor/three-bundle.min.js';
import {createScene} from './sim-kit-three.mjs';

export function createMaterialWorld(canvas, config) {
  const temple=config.sceneId==='temple';
  const {scene,renderer,camera,syncSize,dispose}=createScene(canvas,{THREE,fov:40,near:.05,far:temple?430:130,clearColor:0xb6cbd1,maxDpr:1.6,maxPixels:1500000});
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.22;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const orbit=new OrbitControls(camera,canvas);
  orbit.enableDamping=false;
  orbit.enablePan=false;
  orbit.minDistance=temple?15:2.8;
  orbit.maxDistance=temple?190:37;
  orbit.maxPolarAngle=Math.PI/2-.04;
  const hemi=new THREE.HemisphereLight(0xfff3d7,0xa18962,2);
  const sun=new THREE.DirectionalLight(0xffefd6,2.7);
  const fill=new THREE.DirectionalLight(0xd2e4ef,.6);
  sun.position.set(temple?75:15,temple?95:20,temple?50:10);
  fill.position.set(-20,12,-20);
  sun.castShadow=true;
  const range=temple?61:13;
  Object.assign(sun.shadow.camera,{left:-range,right:range,top:range,bottom:-range,near:1,far:temple?220:55});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0004;sun.shadow.normalBias=temple?.16:.025;
  scene.add(hemi,sun,fill);
  scene.background=new THREE.Color(0xb6cbd1);
  const world=new THREE.Group();scene.add(world);
  const geometries=new Set(), materials=new Set();
  const mat=(color,roughness=.85,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.add(m);return m};
  const mesh=(g,m,x,y,z,parent=world)=>{geometries.add(g);const obj=new THREE.Mesh(g,m);obj.position.set(x,y,z);obj.castShadow=true;obj.receiveShadow=true;parent.add(obj);return obj};
  const box=(w,h,d,m,x,y,z,p)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,p);
  const cyl=(a,b,h,m,x,y,z,p,segments=24)=>mesh(new THREE.CylinderGeometry(a,b,h,segments),m,x,y,z,p);
  const sphere=(r,m,x,y,z,p,scale)=>{const s=mesh(new THREE.SphereGeometry(r,16,10),m,x,y,z,p);if(scale)s.scale.set(...scale);return s};
  const group=(p=world)=>{const g=new THREE.Group();p.add(g);return g};
  const rod=(from,to,r,m,p)=>{const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),dir=b.clone().sub(a);const o=cyl(r,r,dir.length(),m,...a.clone().add(b).multiplyScalar(.5).toArray(),p,10);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return o};
  let seed=62;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  const stones=(w,h,d,x,y,z,p,palette,along='x',row=.47,span=.86)=>{
    // Instancing keeps masonry detailed without thousands of independent draw calls.
    const count=Math.ceil(h/row)*Math.ceil((along==='x'?w:d)/span);
    const geom=new THREE.BoxGeometry(1,1,1);geometries.add(geom);
    const base=mat(0xffffff);
    const inst=new THREE.InstancedMesh(geom,base,count);const dummy=new THREE.Object3D();
    const rows=Math.ceil(h/row), columns=Math.ceil((along==='x'?w:d)/span);
    const length=along==='x'?w:d;
    let i=0;
    for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){
      const l=length/columns, rh=h/rows, v=(c+.5)*l-length/2;
      dummy.position.set(x+(along==='x'?v:0),y+(r+.5)*rh-h/2,z+(along==='z'?v:0));
      dummy.rotation.set(0,(rand()-.5)*.035,0);
      dummy.scale.set(along==='x'?l*.96:w,rh*.93,along==='x'?d:l*.96);
      dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);
      const color=new THREE.Color(palette[Math.floor(rand()*palette.length)]);color.multiplyScalar(.90+rand()*.15);inst.setColorAt(i++,color);
    }
    inst.castShadow=true;inst.receiveShadow=true;p.add(inst);return inst;
  };
  const ground=mat(temple?0xc8b78f:0xb9a57e);
  const dirt=box(temple?155:36,.4,temple?122:30,ground,0,-.27,0);
  dirt.castShadow=false;
  const wood=mat(0x85583d), darkWood=mat(0x584537), bronze=mat(0xb48543,.41,.55), gold=mat(0xc8a34c,.3,.72);
  const cutGroups=[];
  const stonePal=temple?[0xdacbb0,0xd2c1a4,0xbbaa91,0xe1d6c3]:[0x625e56,0x767169,0x554e48,0x8a8071,0x706a60];
  let lamps=[], lampLight=null;
  if(temple){
    const lime=mat(0xe3d3b5), plaster=mat(0xc6ae8a), cedar=mat(0x935e39), panel=mat(0xbd985b,.58,.12), ivory=mat(0xe1d3ad);
    const plinth=box(89,1.2,41,lime,3,.53,0);
    for(let i=0;i<5;i++)box(2.4,.23*(5-i),23,lime,47+i*2,.14*(5-i),0);
    // Main floor footprint: exactly 60 by 20 cubits; height 30.
    box(60,.25,20,cedar,0,1.28,0);
    box(10,.25,20,ivory,35,1.28,0);
    const fixed=group(), removable=group();cutGroups.push(removable);
    stones(60,30,1.1,0,16.5,-10.55,fixed,stonePal,'x',1.25,2.5);
    stones(1.1,30,21,-30.55,16.5,0,fixed,stonePal,'z',1.25,2.5);
    stones(60,2.1,1.1,0,2.55,10.55,fixed,stonePal,'x',1.05,2.5);
    stones(60,27.9,1.1,0,17.55,10.55,removable,stonePal,'x',1.25,2.5);
    // Entrance wall, with a central opening and lintel.
    for(const sign of [-1,1])stones(1.1,30,6.2,30.55,16.5,sign*6.9,removable,stonePal,'z',1.25,2);
    box(1.1,19,7.6,lime,30.55,22,0,removable);
    box(61.8,1.2,22.8,lime,0,32,0,removable);
    box(62.7,.45,23.8,plaster,0,32.8,0,removable);
    // Cedar and gold-colored wall panels on the far interior.
    for(let x=-29;x<30;x+=2.8)box(2.63,18,.13,x,10.7,-9.83,panel,fixed);
    for(let x=-29;x<30;x+=4)box(.22,21,.24,x,12,-9.69,cedar,fixed);
    for(let x=-28;x<29;x+=5){
      const med=mesh(new THREE.TorusGeometry(.57,.105,8,24),gold,x,13,-9.53,fixed);
      box(.15,2.2,.13,gold,x,11.6,-9.52,fixed);
    }
    // 20 x 20 x 20 inner room and distinct floor level.
    box(20,.17,19.65,gold,-20,1.47,0);
    box(.36,20,19.8,panel,-10,11.5,0,removable);
    box(20,.24,19.8,panel,-20,21.5,0,removable);
    box(.26,.22,20,cedar,-10,1.54,0);
    box(19.8,20,.16,panel,-20,11.5,-9.59);
    box(.16,20,19.75,panel,-29.87,11.5,0);
    for(let z=-7.5;z<=7.5;z+=5){
      const med=mesh(new THREE.TorusGeometry(.58,.10,8,24),gold,-29.74,13,z);med.rotation.y=Math.PI/2;
      box(.14,2.2,.14,gold,-29.73,11.6,z);
    }
    // Small-scale ark and abstract cherubim, not a claim about their visual likeness.
    box(2.5,1.5,1.5,gold,-20,2.23,0);
    box(2.65,.15,1.65,gold,-20,3.05,0);
    for(const sign of [-1,1]){
      rod([-22.2,2.05,sign*.95],[-17.8,2.05,sign*.95],.09,gold);
      const b=sphere(.25,gold,-20+sign*.85,3.35,0);
      const wing=box(.95,.13,.41,gold,-20+sign*.5,3.55,0);wing.rotation.z=sign*.45;
      cyl(.32,.51,4.8,cedar,-20,3.9,sign*6.1);
      sphere(.6,gold,-20,6.6,sign*6.1);
      const span=box(.65,.28,7.9,gold,-20,6.1,sign*4.8);span.rotation.x=sign*.15;
    }
    // Side rooms are schematic, low and outside the main measured interior.
    for(let i=0;i<10;i++){
      box(5.75,6,4.6,plaster,-27+i*6,4.5,-13.2);
      box(5.72,6,4.6,plaster,-27+i*6,4.5,13.2,removable);
    }
    // Porch: free-standing bronze shafts with capitals.
    for(const z of [-6.8,6.8]){
      cyl(1.45,1.65,.7,bronze,36,1.85,z);
      cyl(1.06,1.15,18,bronze,36,11.2,z);
      cyl(1.58,1.07,3.6,bronze,36,22,z);
      cyl(1.65,1.65,.25,bronze,36,24,z);
      for(let a=0;a<12;a++){const t=a*Math.PI/6;sphere(.18,gold,36+1.45*Math.cos(t),22.5,z+1.45*Math.sin(t));}
    }
    // Main hall furnishings function as illustrative spatial context.
    for(const z of [-5.5,5.5]){
      box(3,.18,1.6,gold,8,2.75,z);
      for(const x of [6.7,9.3])for(const dz of [-.62,.62])box(.17,1.4,.17,gold,x,2,z+dz);
      for(let i=0;i<4;i++){
        const x=16-i*5;
        cyl(.76,1.05,.25,gold,x,1.67,z);
        rod([x,1.8,z],[x,4.5,z],.12,gold);
        for(const sign of [-1,1]){rod([x,3.2,z],[x+sign*.8,4.1,z],.10,gold);cyl(.25,.16,.2,gold,x+sign*.8,4.3,z);}
        cyl(.25,.16,.2,gold,x,4.65,z);
      }
    }
    // Ground texture and dry-stone edging; no invented archaeological site map.
    const scrub=mat(0x8b9067);
    for(let i=0;i<28;i++){const x=(rand()-.5)*133,z=(rand()-.5)*100;if(Math.abs(x)>56||Math.abs(z)>27)sphere(.42+rand()*.55,scrub,x,.06,z,world,[1,.42,1]);}
  }else{
    const mort=mat(0x80776d), earth=mat(0xb4a385), clay=mat(0xa9673e), clay2=mat(0x8e4d36), ochre=mat(0xd1a46f);
    const matReed=mat(0xb09a5a), fabric=mat(0x746a4a), leaf=mat(0x697847);
    // Courtyard with two rear rooms and an adjoining working area.
    box(16,.17,13,earth,0,.02,0);
    stones(16,2.8,.47,0,1.48,-6.4,world,stonePal,'x');
    stones(.48,2.8,12,-7.75,1.48,0,world,stonePal,'z');
    stones(.48,2.8,12,7.75,1.48,0,world,stonePal,'z');
    // Low street wall leaves entry path in the center.
    for(const sign of [-1,1])stones(6.4,1.25,.5,sign*4.5,.75,6.25,world,stonePal,'x');
    const roof=group(), partitions=group();cutGroups.push(roof,partitions);
    for(const cx of [-4,4]){
      box(7.3,.07,5.2,earth,cx,.15,-3.75);
      // Rear room face with a doorway. In cutaway the front wall is hidden.
      for(const dx of [-2.22,2.22])stones(2.8,2.6,.44,cx+dx,1.42,-1.12,partitions,stonePal,'x');
      box(1.82,.28,.48,wood,cx,2.5,-1.12,partitions);
      for(let j=0;j<9;j++)box(.13,.15,5.55,wood,cx-3.4+j*.85,2.76,-3.79,roof);
      box(7.5,.16,5.65,matReed,cx,2.88,-3.79,roof);
      // Individual reed lines suggest construction material without animated texture.
      for(let j=0;j<23;j++)box(7.45,.04,.035,darkWood,cx,2.98,-6.48+j*.242,roof);
      box(7.55,.18,5.73,earth,cx,3.08,-3.79,roof);
      box(7.55,.33,.24,mort,cx,3.32,-6.5,roof);
      box(7.55,.33,.24,mort,cx,3.32,-1.05,roof);
    }
    stones(.4,2.8,5.3,0,1.48,-3.9,world,stonePal,'z');
    // A short side stair, representative rather than excavated at this exact position.
    for(let i=0;i<10;i++)box(.82,(i+1)*.29,.41,mort,-6.7,(i+1)*.145,-.75+i*.41);
    // Cobble paving in open courtyard.
    const cobbleGeo=new THREE.BoxGeometry(1,1,1);geometries.add(cobbleGeo);
    const cobbles=new THREE.InstancedMesh(cobbleGeo,mat(0xffffff),22*11);
    const dummy=new THREE.Object3D();
    for(let x=0;x<22;x++)for(let z=0;z<11;z++){
      const i=x*11+z;
      dummy.position.set(-6.3+x*.6,.12,-.5+z*.53);dummy.rotation.set(0,rand()*.45,0);
      dummy.scale.set(.57*(.8+rand()*.2),.13+rand()*.04,.50*(.8+rand()*.2));
      dummy.updateMatrix();cobbles.setMatrixAt(i,dummy.matrix);cobbles.setColorAt(i,new THREE.Color(stonePal[Math.floor(rand()*stonePal.length)]));
    }
    cobbles.receiveShadow=true;world.add(cobbles);
    // Simple thrown vessel profiles. The dark opening is modeled, not painted.
    function jar(x,y,z,s=1,color=clay){
      const p=[new THREE.Vector2(.15,0),new THREE.Vector2(.36,.18),new THREE.Vector2(.43,.45),new THREE.Vector2(.31,.74),new THREE.Vector2(.15,.83),new THREE.Vector2(.16,.96),new THREE.Vector2(.22,.98),new THREE.Vector2(.22,1.04),new THREE.Vector2(.11,1.04),new THREE.Vector2(.10,.83)];
      const v=mesh(new THREE.LatheGeometry(p,24),color,x,y,z);v.scale.setScalar(s);
      cyl(.105*s,.105*s,.025,darkWood,x,y+.81*s,z);
      return v;
    }
    for(const [x,z,s] of [[5.9,-4.8,1.08],[4.9,-5,.82],[5.8,-3.8,.70],[2.7,2.3,.65],[-6,-5,.75],[-3.9,-5.3,.48]])jar(x,.19,z,s);
    // Stone hand mill, bowl, basket, and a clay oven in the work courtyard.
    cyl(.62,.76,.19,mort,3.3,.29,1.5);
    cyl(.55,.58,.19,mat(0x6f655b),3.3,.49,1.5);
    rod([3.55,.55,1.75],[3.55,.92,1.75],.055,wood);
    cyl(.22,.36,.12,ochre,2.5,.25,2.4);
    cyl(.28,.18,.16,clay,4.1,.28,2.1);
    cyl(.8,.95,.7,clay2,6.0,.52,3.2);
    cyl(.54,.74,.34,clay,6,1.04,3.2);
    cyl(.42,.42,.04,darkWood,6,1.22,3.2);
    const awning=group();for(const x of [2,6.7])for(const z of [3.7,5.5])box(.12,2.1,.12,wood,x,1.2,z,awning);
    box(4.9,.07,2.1,matReed,4.35,2.29,4.65,awning);
    for(let i=0;i<11;i++)box(.035,.05,2.15,wood,1.98+i*.47,2.33,4.65,awning);
    // Woven sleeping mats and low stand where a hand lamp can sit.
    for(const [x,z] of [[-5.9,-4.65],[-3.25,-4.7]]){
      box(1.25,.045,2.2,matReed,x,.20,z);
      for(let j=0;j<12;j++)box(1.25,.015,.035,fabric,x,.235,z-1+j*.18);
    }
    box(.72,.13,.66,wood,-4.9,.92,-3.2);
    for(const offset of [-.27,.27])for(const dz of [-.25,.25])box(.09,.75,.09,wood,-4.9+offset,.52,-3.2+dz);
    const lm=mat(0xd28a4b);
    sphere(.29,lm,-4.9,1.08,-3.2,world,[1,.34,.75]);
    sphere(.12,lm,-4.64,1.08,-3.2,world,[1,.38,.6]);
    cyl(.08,.08,.024,darkWood,-4.9,1.18,-3.2,world,14);
    const flameMat=new THREE.MeshBasicMaterial({color:0xffbf58});materials.add(flameMat);
    const flame=sphere(.072,flameMat,-4.55,1.21,-3.2,world,[.7,1.75,.7]);flame.visible=false;lamps.push(flame);
    lampLight=new THREE.PointLight(0xffa24c,8,6,1.9);lampLight.position.set(-4.55,1.33,-3.2);lampLight.visible=false;scene.add(lampLight);
    // Small foliage and landscape context at the village edge.
    for(const [x,z] of [[-10,-4],[10,-3],[-10,5],[11,6]]){
      rod([x,.0,z],[x,2.1,z],.14,darkWood);
      for(let i=0;i<5;i++){const t=i*Math.PI*2/5;rod([x,1.3,z],[x+.75*Math.cos(t),2.3,z+.75*Math.sin(t)],.07,wood);sphere(.8,leaf,x+.75*Math.cos(t),2.55,z+.75*Math.sin(t),world,[1.4,.62,1]);}
    }
    const water=mat(0x7a9fa2,.55);
    box(35,.03,5,water,0,-.02,-12.5);
  }
  let current=0, cutaway=false, evening=false, destroyed=false;
  const sizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>render()):null;
  const render=()=>{if(destroyed||!canvas.isConnected||!canvas.clientWidth||!canvas.clientHeight)return;syncSize();renderer.render(scene,camera);};
  function setCutaway(state){cutaway=Boolean(state);cutGroups.forEach(g=>g.visible=!cutaway);render();}
  function setEvening(state){
    evening=!temple&&Boolean(state);
    scene.background.set(evening?0x344554:0xb6cbd1);
    hemi.intensity=evening?.30:2;
    hemi.color.set(evening?0x9cb3d7:0xfff3d7);
    sun.intensity=evening?.10:2.7;
    fill.intensity=evening?.15:.6;
    lamps.forEach(l=>l.visible=evening);if(lampLight)lampLight.visible=evening;
    render();
  }
  function resetView(){
    const s=config.stations[current];
    orbit.target.set(...s.target);
    const offset=new THREE.Vector3(1.12,.9,1.55).normalize().multiplyScalar(s.distance);
    camera.position.copy(orbit.target).add(offset);orbit.update();render();
  }
  function station(index){current=Math.max(0,Math.min(config.stations.length-1,index));setCutaway(config.stations[current].cutaway);resetView();}
  function rotate(degrees){const v=camera.position.clone().sub(orbit.target);v.applyAxisAngle(new THREE.Vector3(0,1,0),degrees*Math.PI/180);camera.position.copy(orbit.target).add(v);orbit.update();render();}
  function zoom(scale){const v=camera.position.clone().sub(orbit.target),len=THREE.MathUtils.clamp(v.length()*scale,orbit.minDistance,orbit.maxDistance);camera.position.copy(orbit.target).add(v.setLength(len));orbit.update();render();}
  orbit.addEventListener('change',render);sizeObserver?.observe(canvas);
  station(0);
  canvas.dataset.engine='three.js r'+THREE.REVISION;
  return {station,setCutaway,setEvening,rotate,zoom,resetView,render,get cutaway(){return cutaway},get evening(){return evening},dispose(){destroyed=true;sizeObserver?.disconnect();orbit.dispose();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());dispose();}};
}
