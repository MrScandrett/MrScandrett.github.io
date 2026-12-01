import { THREE as T, OrbitControls, OBJLoader, STLLoader } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';

function imported(model) {
  const bytes=Uint8Array.from(atob(model.data), c=>c.charCodeAt(0));
  const obj=model.format==='obj' ? new OBJLoader().parse(new TextDecoder().decode(bytes)) :
    new T.Mesh(new STLLoader().parse(bytes.buffer),new T.MeshStandardMaterial({color:0xc7a882}));
  const bounds=new T.Box3().setFromObject(obj), size=bounds.getSize(new T.Vector3());
  if(bounds.isEmpty() || !Number.isFinite(size.length()) || !size.length())throw Error('The model has no measurable geometry.');
  obj.position.set(-(bounds.max.x+bounds.min.x)/2,-bounds.min.y,-(bounds.max.z+bounds.min.z)/2);
  const group=new T.Group(); group.add(obj);
  group.userData.size=size;
  return group;
}
function release(root){
  const resources=new Set();
  root.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)[o.material].flat().forEach(m=>resources.add(m));});
  resources.forEach(r=>r.dispose());
}
function block(parent,w,h,d,x,y,z,color){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));
  mesh.position.set(x,y+h/2,z);parent.add(mesh);
}
function schoolStage(stage,w,d,u){
  const h=Math.min(13*u,w*.55), apron=Math.min(2.4*u,d*.16);
  block(stage,w,apron,d,0,-apron,0,0xd7d1c5);
  block(stage,w,.38*u,d,0,-.38*u,0,0xd6a663);
  const rows=Math.ceil(d/(.55*u)), board=d/rows;
  const maple=[0xdfb67d,0xdcb078,0xe3ba80,0xd6aa70];
  for(let k=0;k<rows;k++){
    block(stage,w,.02*u,board*.996,0,-.018*u,-d/2+(k+.5)*board,maple[k%4]);
  }
  block(stage,w,h,d*.018,0,0,-d*.491,0x242428);
  for(let k=1;k<8;k++)block(stage,.08*u,h,.09*u,w*(k/8-.5),0,-d*.48,0x17171a);
  block(stage,w,.09*u,.09*u,0,h*.43,-d*.48,0x17171a);
  for(const side of [-1,1])for(const [z,color] of [[-.3125,0x1e1d24],[.3475,0x252541]]){
    const cloth=new T.Shape(), width=w*.08, depth=d*.035;
    for(let k=0;k<=48;k++){
      const x=width*(k/48-.5),fold=Math.cos(k*Math.PI/4)*depth*.45;
      if(k===0)cloth.moveTo(x,fold);else cloth.lineTo(x,fold);
    }
    cloth.lineTo(width/2,-depth/2);cloth.lineTo(-width/2,-depth/2);cloth.closePath();
    const drape=new T.Mesh(new T.ExtrudeGeometry(cloth,{depth:h,bevelEnabled:false}),new T.MeshStandardMaterial({color}));
    drape.rotation.x=-Math.PI/2;drape.position.set(side*w*.46,0,d*z);stage.add(drape);
  }
}
function scenery(i,unit){
  const g=new T.Group(), w=i.w,d=i.d,u=unit==='m'?.3048:1;
  const wood=0xbf925f, dark=0x344052;
  if(['table','bench','chair','prop_table','piano'].includes(i.type)){
    const h=(['chair','bench'].includes(i.type)?1.5:2.7)*u;
    block(g,w,.22*u,d,0,h,0,wood);
    for(const x of [-.41,.41])for(const z of [-.4,.4])block(g,w*.1,h,d*.12,w*x,0,d*z,dark);
    if(i.type==='chair')block(g,w,h,d*.12,0,h,-d*.44,wood);
  }else if(i.type==='actor'){
    const head=new T.Mesh(new T.SphereGeometry(.38*u,16,12),new T.MeshStandardMaterial({color:0xd1a482}));
    head.position.y=5.2*u;g.add(head);block(g,w*.8,4.8*u,d*.54,0,0,0,0x638db3);
  }else if(i.type==='front_stairs'||i.type==='wing_stairs'){
    const lanes=i.type==='front_stairs'?2:1;
    for(let k=0;k<4;k++){
      const h=(4-k)*.55*u,z=(k-1.5)*d/4;
      for(let lane=0;lane<lanes;lane++){
        const x=(lane+.5-lanes/2)*w/lanes;
        block(g,w/lanes*.993,h,d/4,x,0,z,0x36373a);
        block(g,w/lanes*.993,.035*u,d/4,x,h,z,0x212326);
        block(g,w/lanes*.11,.008*u,d*.022,x,h+.035*u,z+d*.075,lanes===1?0xc8d89b:0xe1ddd1);
      }
    }
  }else if(i.type==='skirted_riser'){
    const h=2.75*u;
    block(g,w*.99,h-.12*u,d*.98,0,0,0,0x24242a);
    for(let k=0;k<16;k++){
      block(g,w*.027,h-.14*u,d*.025,(k-7.5)*w/16,0,d*.483,0x303035);
    }
    block(g,w,.12*u,d,0,h-.12*u,0,0x47494b);
  }else if(i.type==='stairs'){
    for(let k=0;k<4;k++)block(g,w,(4-k)*.5*u,d/4,0,0,(k-1.5)*d/4,wood);
  }else{
    const heights={flat:8,screen:9,curtain:10,quick_change:7,speaker:2.5,mic:4,route:.05,clear:.04};
    const colors={curtain:0x97334b,screen:0xe1dfdb,route:0x49ab92,clear:0x6bbf9b,speaker:dark,mic:dark};
    block(g,w,(heights[i.type]??1)*u,d,0,0,0,colors[i.type]??wood);
  }
  return g;
}
/* Turn ring, after Workbench's Turn gizmo: a gold ring on the floor around the selected
   item with a knob that points along the item's upstage edge. Drag it to turn the item. */
function turnRing(i,unit){
  const u=unit==='m'?.3048:1, r=Math.hypot(i.w,i.d)/2+.7*u, band=.14*u;
  const g=new T.Group(), flat=geo=>{geo.rotateX(-Math.PI/2);return geo;};
  const paint=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,depthTest:false,transparent:true,opacity:.92});
  const ring=new T.Mesh(flat(new T.RingGeometry(r-band/2,r+band/2,72)),paint(0xffc66e));
  for(let k=0;k<24;k++){
    const a=k*Math.PI/12, long=k%6===0, tick=new T.Mesh(flat(new T.PlaneGeometry(.05*u,(long?.5:.28)*u)),paint(0xffe2ad));
    tick.position.set(Math.sin(a)*(r+band/2+(long?.25:.14)*u),0,-Math.cos(a)*(r+band/2+(long?.25:.14)*u));
    tick.rotation.y=-a;g.add(tick);
  }
  const knob=new T.Mesh(new T.SphereGeometry(.32*u,20,14),paint(0xff8a3d));knob.position.z=-r;
  // An invisible, wider band so the ring is easy to grab with a finger.
  const grab=new T.Mesh(flat(new T.RingGeometry(r-.55*u,r+.55*u,48)),new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false,depthWrite:false}));
  g.add(ring,knob,grab);g.userData={id:i.id,grab};
  g.position.y=.06*u;
  g.traverse(o=>{o.renderOrder=10;});
  return g;
}
export function createStage(canvas,select,move,turn){
  const {scene,camera,renderer,syncSize}=createScene(canvas,{THREE:T,far:4000,near:.01,clearColor:0x1b2d40});
  const orbit=new OrbitControls(camera,canvas);orbit.maxPolarAngle=Math.PI*.48;
  scene.add(new T.HemisphereLight(0xfff1dd,0x8e9eb3,2));
  const light=new T.DirectionalLight(0xffefd6,2);light.position.set(-5,12,8);scene.add(light);
  const ray=new T.Raycaster(), plane=new T.Plane(new T.Vector3(0,1,0),0);
  let stage,items,ring,state,drag,dimensions='';
  function draw(){if(state && canvas.clientWidth){syncSize();renderer.render(scene,camera);}}
  orbit.addEventListener('change',draw);new ResizeObserver(draw).observe(canvas);
  function frame(){
    syncSize();const span=Math.max(state.depth,state.width/Math.min(1.65,camera.aspect));
    orbit.target.set(0,0,0);camera.position.set(0,span,span*1.35);orbit.update();draw();
  }
  function update(plan,selected){
    state=plan;
    if(stage){release(stage);scene.remove(stage);}
    stage=new T.Group();items=new T.Group();ring=null;scene.add(stage);stage.add(items);
    const {width:w,depth:d}=state, thick=Math.min(w,d)*.035;
    if(state.venue==='champion')schoolStage(stage,w,d,state.unit==='m'?.3048:1);
    else {
    block(stage,w,thick,d,0,-thick,0,0x536476);
    block(stage,w,thick*.22,thick*.25,0,-thick*.4,d/2,0xffce80);
    }
    for(const i of state.items){
      let obj;
      if(i.model){
        try{
          obj=imported(state.models[i.model]);const size=obj.userData.size;
          const sx=size.x?i.w/size.x:1,sz=size.z?i.d/size.z:1;
          obj.scale.set(sx,Math.min(sx,sz),sz);
        }catch{obj=scenery(i,state.unit);}
      }else obj=scenery(i,state.unit);
      obj.position.set(i.x-w/2,0,d/2-i.y);obj.rotation.y=-T.MathUtils.degToRad(i.angle);
      obj.userData.id=i.id;items.add(obj);
      if(i.id===selected){
        const outline=new T.BoxHelper(obj,0xffc66e);stage.add(outline);
        ring=turnRing(i,state.unit);ring.position.x=obj.position.x;ring.position.z=obj.position.z;ring.rotation.y=obj.rotation.y;stage.add(ring);
      }
    }
    const key=[w,d].join('/');if(dimensions!==key){dimensions=key;frame();}else draw();
  }
  function aim(e){
    const r=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
    return ray.ray.intersectPlane(plane,new T.Vector3());
  }
  // Clockwise degrees from upstage, as the plan measures rotation.
  const bearing=(pt,o)=>Math.atan2(pt.x-o.x,-(pt.z-o.z))*180/Math.PI;
  const onRing=()=>ring && ray.intersectObject(ring.userData.grab,false).length>0;
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    const start=aim(e);
    if(start && onRing()){
      const obj=items.children.find(o=>o.userData.id===ring.userData.id);
      const angle=Math.round(-T.MathUtils.radToDeg(obj.rotation.y));
      drag={pointer:e.pointerId,turning:true,id:ring.userData.id,obj,from:bearing(start,obj.position),angle,last:angle};
      orbit.enabled=false;canvas.style.cursor='grabbing';turn(drag.id,angle,'start');
      canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();return;
    }
    let hit=ray.intersectObjects(items.children,true)[0]?.object;
    if(!hit||!start)return;while(hit.parent!==items)hit=hit.parent;
    const id=hit.userData.id;select(id);
    const obj=items.children.find(o=>o.userData.id===id);
    drag={pointer:e.pointerId,obj,id,start,origin:obj.position.clone()};orbit.enabled=false;
    canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(!drag){const pt=aim(e);canvas.style.cursor=pt&&onRing()?'grab':'';return;}
    if(drag.pointer!==e.pointerId)return;
    const pt=aim(e);if(!pt)return;
    if(drag.turning){
      // 15° steps while grid snapping is on (Workbench's turn snap); Shift flips it.
      const step=state.snap!==e.shiftKey?15:1;
      const angle=((Math.round((drag.angle+bearing(pt,drag.obj.position)-drag.from)/step)*step)%360+360)%360;
      if(angle!==drag.last){drag.last=angle;turn(drag.id,angle,'move');}
      return;
    }
    const pos=drag.obj.position;pos.copy(drag.origin).add(pt.sub(drag.start));
    const limit=state.unit==='ft'?300:91.44;
    function coordinate(v){return T.MathUtils.clamp(state.snap?Math.round(v/state.grid)*state.grid:v,-limit,2*limit);}
    pos.x=coordinate(pos.x+state.width/2)-state.width/2;
    pos.z=state.depth/2-coordinate(state.depth/2-pos.z);
    if(ring){ring.position.x=pos.x;ring.position.z=pos.z;}
    stage.children.find(o=>o.isLineSegments)?.update();draw();
  });
  function finish(e){
    if(drag?.pointer!==e.pointerId)return;
    if(drag.turning){
      const {id,last}=drag;drag=null;orbit.enabled=true;canvas.style.cursor='';
      turn(id,last,e.type==='pointerup'?'end':'cancel');return;
    }
    const {obj,id,origin}=drag;drag=null;orbit.enabled=true;
    if(e.type==='pointerup' && !obj.position.equals(origin))move(id,obj.position.x+state.width/2,state.depth/2-obj.position.z);
    else update(state,id);
  }
  canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);
  function rotate(item){
    const object=items.children.find(child=>child.userData.id===item.id);
    if(!object)return;
    object.rotation.y=-T.MathUtils.degToRad(item.angle);
    if(ring?.userData.id===item.id)ring.rotation.y=object.rotation.y;
    stage.children.find(child=>child.isLineSegments)?.update();
    draw();
  }
  return {frame,update,rotate,inspect(model){const obj=imported(model),s=obj.userData.size;release(obj);return (s.x||.001)/(s.z||.001);}};
}
