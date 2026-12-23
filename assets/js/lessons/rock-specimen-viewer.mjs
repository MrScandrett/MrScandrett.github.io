import { THREE, OrbitControls } from '../../vendor/three-bundle.min.js';
import { createScene } from '../sim-kit-three.mjs';
import { buildSpecimen, disposeSpecimen } from './rock-specimen-models.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const textureCache = new Map();
const loader = new THREE.TextureLoader();
function textureFor(name) {
  if(!textureCache.has(name)) {
    const url=new URL('../../images/lessons/rocks-and-soil/materials/'+name+'.webp',import.meta.url);
    textureCache.set(name,new Promise((resolve,reject)=>loader.load(url.href,t=>{
      t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;resolve(t);
    },undefined,reject)).catch(()=>null));
  }
  return textureCache.get(name);
}

/* Lightweight painter's-algorithm fallback, sharing the actual 3D geometry and
 * orbit camera. It draws shaded facets (without image maps) if WebGL is absent. */
export function drawSoftware(ctx, root, camera, width, height) {
  ctx.clearRect(0,0,width,height);
  if(!root)return 0;
  root.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const faces=[], light=new THREE.Vector3(-.5,.85,.62).normalize();
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),u=new THREE.Vector3(),v=new THREE.Vector3();
  const normal=new THREE.Vector3(),mid=new THREE.Vector3(),view=new THREE.Vector3();
  const ca=new THREE.Color(),cb=new THREE.Color(),cc=new THREE.Color();
  root.traverse(obj=>{
    if(!obj.isMesh)return;
    const geo=obj.geometry,p=geo.getAttribute('position'),colors=geo.getAttribute('color'),ix=geo.index;
    const count=ix?ix.count:p.count;
    for(let i=0;i<count;i+=3){
      const ia=ix?ix.getX(i):i,ib=ix?ix.getX(i+1):i+1,ic=ix?ix.getX(i+2):i+2;
      a.fromBufferAttribute(p,ia).applyMatrix4(obj.matrixWorld);
      b.fromBufferAttribute(p,ib).applyMatrix4(obj.matrixWorld);
      c.fromBufferAttribute(p,ic).applyMatrix4(obj.matrixWorld);
      normal.crossVectors(u.subVectors(b,a),v.subVectors(c,a)).normalize();
      mid.copy(a).add(b).add(c).multiplyScalar(1/3);
      if(normal.dot(view.subVectors(camera.position,mid))<=0)continue;
      if(colors&&obj.material.vertexColors){
        ca.fromBufferAttribute(colors,ia);cb.fromBufferAttribute(colors,ib);cc.fromBufferAttribute(colors,ic);
        ca.add(cb).add(cc).multiplyScalar(1/3);
      } else ca.copy(obj.material.color);
      ca.multiplyScalar(.57+Math.max(0,normal.dot(light))*.57);
      a.project(camera);b.project(camera);c.project(camera);
      const p2=q=>[(q.x+1)*width/2,(1-q.y)*height/2];
      faces.push({pts:[p2(a),p2(b),p2(c)],depth:(a.z+b.z+c.z)/3,color:ca.getStyle()});
    }
  });
  faces.sort((a,b)=>b.depth-a.depth);
  for(const f of faces){
    const [a,b,c]=f.pts;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.closePath();
    ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle=f.color;ctx.lineWidth=.6;ctx.stroke();
  }
  return faces.length;
}

export function makeSpecimenViewer({canvas,fallback,status}) {
  let kit=null;
  try {kit=createScene(canvas,{THREE,alpha:true,clearColor:0x000000,clearAlpha:0,fov:38,maxDpr:1.75,maxPixels:1100000});}
  catch { /* A software view remains fully rotatable. */ }
  let scene=kit?.scene??new THREE.Scene();
  const camera=kit?.camera??new THREE.PerspectiveCamera(38,1,.1,100);
  let root=null,controls=null,scheduled=false,disposed=false;
  const initial=new THREE.Vector3(3.2,2.25,4.6);
  let surface=kit?canvas:fallback;
  let ctx=kit?null:fallback.getContext('2d');
  if(!kit&&!ctx)throw new Error('Both WebGL and Canvas 2D are unavailable');
  canvas.hidden=!kit;fallback.hidden=!!kit;
  if(kit){
    kit.renderer.outputColorSpace=THREE.SRGBColorSpace;
    scene.add(new THREE.HemisphereLight(0xf7eee0,0x554f3d,2.1));
    const sun=new THREE.DirectionalLight(0xffebd2,2.5);sun.position.set(-3,5,4);scene.add(sun);
    const fill=new THREE.DirectionalLight(0xd3e8f2,1.15);fill.position.set(4,1,-3);scene.add(fill);
  }
  function requestRender(){
    if(scheduled||disposed)return;scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;if(disposed)return;render();});
  }
  function bindControls(){
    controls?.dispose();
    controls=new OrbitControls(camera,surface);
    controls.enableDamping=false;controls.enablePan=false;
    controls.minDistance=2.55;controls.maxDistance=9.5;
    controls.addEventListener('change',requestRender);
    controls.target.set(0,0,0);controls.update();
  }
  function render(){
    if(!surface.clientWidth||!surface.clientHeight||(!kit&&!ctx))return;
    if(kit){kit.syncSize();kit.renderer.render(scene,camera);}
    else {
      const ratio=Math.min(window.devicePixelRatio||1,1.5);
      const width=surface.clientWidth,height=surface.clientHeight;
      const dw=Math.round(width*ratio),dh=Math.round(height*ratio);
      if(surface.width!==dw||surface.height!==dh){surface.width=dw;surface.height=dh;}
      camera.aspect=width/height;camera.updateProjectionMatrix();
      ctx.setTransform(ratio,0,0,ratio,0,0);
      drawSoftware(ctx,root,camera,width,height);
    }
  }
  function reset(){
    camera.position.copy(initial);camera.lookAt(0,0,0);controls?.update();requestRender();
  }
  reset();bindControls();
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(requestRender):null;
  observer?.observe(canvas.parentElement);
  window.addEventListener('resize',requestRender);
  function lost(event) {
    event.preventDefault();
    if(!kit)return;
    kit.dispose();kit=null;
    canvas.hidden=true;fallback.hidden=false;surface=fallback;
    ctx=fallback.getContext('2d');
    if(!ctx){status.textContent='3D context lost. Use the specimen information below.';return;}
    bindControls();status.textContent='Software 3D view · shaded geometry';requestRender();
  }
  canvas.addEventListener('webglcontextlost',lost);
  function select(spec){
    if(root){scene.remove(root);disposeSpecimen(root);}
    root=buildSpecimen(THREE,spec);scene.add(root);reset();
    status.textContent=kit?'3D specimen · drag to orbit':'Software 3D · drag to orbit';
    if(kit) {
      const selectedRoot=root;
      root.traverse(obj=>{
        if(!obj.isMesh||!obj.userData.materialMap)return;
        textureFor(obj.userData.materialMap).then(t=>{
          if(!t||disposed||selectedRoot!==root||!kit)return;
          obj.material.map=t;obj.material.vertexColors=false;obj.material.color.set('#ffffff');
          obj.material.bumpMap=t;obj.material.bumpScale=.028;
          obj.material.needsUpdate=true;requestRender();
        });
      });
    }
    requestRender();
  }
  function orbit(yaw,pitch){
    const sphere=new THREE.Spherical().setFromVector3(camera.position);
    sphere.theta+=yaw;sphere.phi=clamp(sphere.phi+pitch,.12,Math.PI-.12);
    camera.position.setFromSpherical(sphere);controls.update();requestRender();
  }
  function zoom(factor){const radius=clamp(camera.position.length()*factor,2.55,9.5);camera.position.setLength(radius);controls.update();requestRender();}
  function detail(on){camera.position.setLength(on?3.2:initial.length());controls.update();requestRender();}
  return {select,orbit,zoom,reset,detail,dispose(){
    disposed=true;observer?.disconnect();window.removeEventListener('resize',requestRender);
    canvas.removeEventListener('webglcontextlost',lost);controls?.dispose();disposeSpecimen(root);kit?.dispose();
  }};
}
