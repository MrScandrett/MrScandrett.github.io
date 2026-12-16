import { THREE as T, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { radius, wheelRadius } from '../robot-drive.mjs';

export function roverView(canvas,viewSelect) {
  let bot,boxes,target;
  const draw=canvas.getContext('webgl2',{antialias:true}) ? setup3D() : setupMap();
  return (state,course,range,dt,goal=[0,-1.5])=>{
    target=goal;
    bot=state;
    boxes=course;
    draw(range,dt);
  };

function setup3D() {
  const {scene,renderer,camera,syncSize}=createScene(canvas,{THREE:T,clearColor:0x152f42});
  const controls=new OrbitControls(camera,canvas);
  controls.enablePan=false;
  controls.maxPolarAngle=1.43;
  controls.minDistance=1;
  controls.maxDistance=13;
  scene.add(new T.HemisphereLight(0xf5fcff,0x8596ae,1.8));
  const sun=new T.DirectionalLight(0xfff2d9,2.1);
  sun.position.set(3,6,2);
  scene.add(sun);
  const cube=new T.BoxGeometry(), materials=new Map();
  function part(parent,color,x,y,z,w,h,d,geometry=cube) {
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.62}));
    const mesh=new T.Mesh(geometry,materials.get(color));
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    return mesh;
  }
  const ink=0x17293b, aqua=0x15bfb0, amber=0xffa527;
  part(scene,0xd5e2e8,0,-.07,0,4,.14,4);
  const grid=new T.GridHelper(4,8,0x597e98,0x8eabbc);
  grid.position.y=.002;
  scene.add(grid);
  let destination;
  for(const sign of [-1,1]){
    part(scene,0x47647a,2.035*sign,.055,0,.07,.11,4.14);
    part(scene,0x47647a,0,.055,2.035*sign,4,.11,.07);
    const ring=part(scene,sign===1?0x1378e0:0x0fac63,0,.005,1.5*sign,1,1,1,new T.RingGeometry(.255,.32,64));
    if(sign===-1) destination=ring;
    ring.rotation.x=-Math.PI/2;
  }
  const obstacles=new T.Group(), rover=new T.Group();
  scene.add(obstacles,rover);
  const cylinder=new T.CylinderGeometry(1,1,1,32);
  part(rover,ink,0,.105,0,.143,.09,.143,cylinder);
  part(rover,aqua,0,.163,0,.145,.04,.145,cylinder);
  part(rover,0xfafafa,0,.2,-.055,.2,.08,.11);
  for(const side of [-1,1]){
    part(rover,ink,side*.052,.2,-.115,.032,.021,.032,cylinder).rotation.x=Math.PI/2;
    part(rover,0x77eaff,side*.052,.2,-.13,.02,.012,.02,cylinder).rotation.x=Math.PI/2;
  }
  part(rover,amber,0,.194,.068,.064,.022,.045);
  const wheels=[-1,1].map(sign=>{
    const wheel=new T.Group();
    wheel.position.set(sign*.16,wheelRadius,0);
    rover.add(wheel);
    part(wheel,ink,0,0,0,wheelRadius,.052,wheelRadius,cylinder).rotation.z=Math.PI/2;
    part(wheel,amber,sign*.029,0,0,.055,.012,.055,cylinder).rotation.z=Math.PI/2;
    part(wheel,ink,sign*.036,.021,0,.005,.052,.012);
    return wheel;
  });
  const beam=part(rover,amber,0,.105,0,.014,.014,1);
  const path=new T.BufferGeometry();
  const points=new T.BufferAttribute(new Float32Array(3*2048),3);
  path.setAttribute('position',points);
  const line=new T.Line(path,new T.LineBasicMaterial({color:0x1265aa}));
  line.frustumCulled=false;
  scene.add(line);
  let lastBot,count=0,lastDistance=-1;
  let lastBoxes,lastView,lastFit,lastPose,dirty=true;
  controls.addEventListener('change',()=>{dirty=true;});
  return (range,dt)=>{
    const resized=syncSize();
    if(destination.position.x!==target[0] || destination.position.z!==target[1]){
      destination.position.set(target[0],.008,target[1]);
      dirty=true;
    }
    if(bot!==lastBot){
      lastBot=bot;
      count=0;
      lastDistance=-1;
      dirty=true;
      wheels.forEach(wheel=>wheel.rotation.x=0);
    }
    if(bot.distance-lastDistance>.02 && count<points.count){
      points.setXYZ(count++,bot.x,.012,bot.z);
      points.needsUpdate=true;
      path.setDrawRange(0,count);
      lastDistance=bot.distance;
    }
    const view=viewSelect.value;
    const pose=[bot.x,bot.z,bot.yaw].join(',');
    if(!dirty && !resized && lastBoxes===boxes && view===lastView && lastPose===pose && !(dt && (bot.left || bot.right))) return;
    lastPose=pose;
    if(lastBoxes!==boxes){
      obstacles.clear();
      for(const [x,z,w,d] of boxes){
        part(obstacles,ink,x,.15,z,w,.3,d);
        part(obstacles,amber,x,.305,z,w,.02,d);
        part(obstacles,0x46657a,x,.32,z,w-.07,.015,d-.07);
      }
      lastBoxes=boxes;
    }
    rover.position.set(bot.x,0,bot.z);
    rover.rotation.y=-bot.yaw;
    wheels[0].rotation.x-=bot.left*dt/wheelRadius;
    wheels[1].rotation.x-=bot.right*dt/wheelRadius;
    beam.scale.z=range;
    beam.position.z=-radius-range/2;
    controls.enabled=view==='orbit';
    const fit= Math.max(1,1/camera.aspect);
    if(view==='follow'){
      camera.position.set(bot.x-1.1*Math.sin(bot.yaw),.84,bot.z+1.1*Math.cos(bot.yaw));
      camera.lookAt(bot.x+.38*Math.sin(bot.yaw),.07,bot.z-.38*Math.cos(bot.yaw));
    } else if(view==='top'){
      camera.position.set(0,6.3*fit,.001);
      camera.lookAt(0,0,0);
    } else if(lastView!==view || fit!==lastFit){
      camera.position.set(0,5.1*fit,5.1*fit);
      controls.update();
    }
    lastView=view;
    lastFit=fit;
    renderer.render(scene,camera);
    dirty=false;
  };
}

// Keep the same model and controls available on classroom devices without WebGL.
function setupMap(){
  viewSelect.value='top';
  viewSelect.disabled=true;
  const mat=SimKit.canvas2d(canvas);
  const {ctx}=mat;
  let lastBot, trail=[];
  return range=>{
    if(bot!==lastBot){trail=[];lastBot=bot;}
    if(!trail.length || bot.distance-trail.at(-1).distance>.02){
      trail.push({...bot});
      if(trail.length>2048) trail.shift();
    }
    const w=canvas.width,h=canvas.height;
    const k=Math.min(w,h)/4.3;
    ctx.setTransform(k,0,0,k,w/2,h/2);
    ctx.clearRect(-w/k,-h/k,2*w/k,2*h/k);
    ctx.fillStyle='#dae5eb';ctx.fillRect(-2,-2,4,4);
    ctx.fillStyle='#98adbd';
    for(let i=-2;i<=2;i+=.5){ctx.fillRect(i,-2,.01,4);ctx.fillRect(-2,i,4,.01);}
    const disc=(x,z,r,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,z,r,0,2*Math.PI);ctx.fill();};
    disc(0,1.5,.32,'#1378e0');disc(target[0],target[1],.32,'#0fac63');
    ctx.fillStyle='#243e54';
    for(const [x,z,a,b] of boxes) ctx.fillRect(x-a/2,z-b/2,a,b);
    ctx.beginPath();
    for(const point of trail) ctx.lineTo(point.x,point.z);
    ctx.lineWidth=.018;ctx.strokeStyle='#1265aa';ctx.stroke();
    ctx.translate(bot.x,bot.z);ctx.rotate(bot.yaw);
    disc(0,0,radius,'#102537');
    ctx.fillStyle='#ffc34d';ctx.fillRect(-.015,-range-radius,.03,range+.2);
  };
}

}
