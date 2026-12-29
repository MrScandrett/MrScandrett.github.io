import { THREE as T } from '/assets/vendor/three-bundle.min.js';
import { buildHabitat } from '/assets/js/student-fishtank-habitat.mjs';

export function createReef(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(44,2,.1,160);
  camera.position.z=17;
  scene.fog=new T.FogExp2(0x174552,.03);
  const green=new T.Color(0x568638);
  const habitat=buildHabitat({THREE:T,scene});
  const sky=new T.HemisphereLight(0xcaffff,0x8e7563,2);
  const sun=new T.DirectionalLight(0xffefce,2.6);
  sun.position.set(-5,12,5);
  scene.add(sky,sun);

  // Share geometry across the entire school. Bands follow the curved flank.
  const sphere=new T.SphereGeometry(1,20,14);
  const shapes=['#ff7929','#168cec','#7cabc1'].map((base,i)=>{
    const geo=new T.SphereGeometry(1,48,28), p=geo.attributes.position;
    const colors=[];
    for(let j=0;j<p.count;j++){
      const x=p.getX(j), y=p.getY(j);
      const stripe=i===0?Math.abs(x+.18)<.12 || Math.abs(x-.47)<.09 || x<-.73:
        i===1?Math.abs(y-.24*Math.cos(x*4))<.2 && x<.52:
        y>-.25 && x<.48 && Math.cos(x*17)>0;
      const color=new T.Color(stripe?(i===0?'#fff6de':'#102442'):base);
      color.lerp(new T.Color('#f5fbdd'),Math.max(0,-y-.38));
      colors.push(color.r,color.g,color.b);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return geo;
  });
  const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.42});
  const material=color=>new T.MeshStandardMaterial({color});
  const fins=['#ff9540','#ffd844','#345870'].map(material);
  const black=material('#081729'), white=material('#fffbd6');
  const pool=new Map();
  function model(type){
    const root=new T.Group(),tail=new T.Group(),flippers=[];
    scene.add(root);root.add(tail);
    function part(parent,mat,x,y,z,a,b,d,geo=sphere){
      const mesh=new T.Mesh(geo,mat);
      mesh.position.set(x,y,z);mesh.scale.set(a,b,d);parent.add(mesh);return mesh;
    }
    const h=[.34,.41,.26][type],fin=fins[type];
    part(root,skin,0,0,0,.66,h,.22,shapes[type]);
    part(root,fin,-.1,h*.84,0,.32,.14,.045).rotation.z=-.18;
    tail.position.x=-.53;
    for(const side of [-1,1]){
      part(tail,fin,-.16,side*.115,0,.255,.095,.04).rotation.z=-side*.72;
      part(root,white,.39,.075,side*.173,.089,.089,.04);
      part(root,black,.41,.075,side*.206,.058,.058,.025);
      flippers.push(part(root,fin,-.08,-.08,side*.21,.19,.085,.032));
    }
    root.scale.setScalar([.92,1.08,1.55][type]);
    return {root,tail,flippers};
  }
  const dummy=new T.Object3D();
  function dots(mat,count){
    const group=new T.InstancedMesh(sphere,mat,count);
    group.frustumCulled=false;scene.add(group);return group;
  }
  const bubbles=dots(new T.MeshPhongMaterial({color:0xafffff,transparent:true,opacity:.42}),32);
  const pellets=dots(material('#ffb455'),40);
  let width,height;
  return function render({school,predator,food,water,options,time,W}){
    if(width!==canvas.clientWidth || height!==canvas.clientHeight){
      width=canvas.clientWidth;height=canvas.clientHeight;
      if(!width || !height)return;
      renderer.setSize(width,height,false);
      camera.aspect=width/height;camera.updateProjectionMatrix();
    }
    habitat.update(time);
    sun.intensity=options.light?2.6:.12;
    sky.intensity=options.light?2:.65;
    scene.fog.density=.022+.024*water.waste+.032*water.algae;
    scene.fog.color.setHex(0x174552).lerp(green,water.algae);
    canvas.style.filter=options.light?'none':'brightness(.72) hue-rotate(22deg)';
    // Project simulation coordinates onto each depth plane to preserve tap and food hits.
    function place(obj,x,y,z){
      const unit=(17-z)*Math.tan(22*Math.PI/180)/200;
      obj.position.set((x-W/2)*unit,(200-y)*unit,z);
    }
    const active=options.hunter?[...school,predator]:school;
    for(const [fish,m] of pool)if(!active.includes(fish)){scene.remove(m.root);pool.delete(fish)}
    for(const f of active){
      if(!pool.has(f))pool.set(f,model(f.type));
      const {root,tail,flippers}=pool.get(f);
      place(root,f.x,f.y,f.z);
      root.rotation.order='YXZ';
      root.rotation.y=f.yaw+.085*Math.sin(f.phase);
      root.rotation.z=Math.atan2(-f.vy,Math.abs(f.vx)+18);
      tail.rotation.y=.62*Math.sin(f.phase-.7);
      flippers.forEach((fin,i)=>fin.rotation.y=(i?1:-1)*(.42+.32*Math.sin(f.phase*.68)));
    }
    function particle(group,i,x,y,z,r){
      place(dummy,x,y,z);dummy.scale.setScalar(r);dummy.updateMatrix();group.setMatrixAt(i,dummy.matrix);
    }
    bubbles.count=options.air?32:0;
    for(let i=0;i<bubbles.count;i++)particle(bubbles,i,W*.14+9*Math.sin(time+i),352-(time*55+i*83)%370,2,.035+i%4*.019);
    pellets.count=food.length;
    food.forEach((p,i)=>particle(pellets,i,p.x,p.y,3,.09));
    bubbles.instanceMatrix.needsUpdate=pellets.instanceMatrix.needsUpdate=true;
    renderer.render(scene,camera);
  };
}
