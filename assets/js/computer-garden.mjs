import { THREE } from '../vendor/three-bundle.min.js';
import { createScene } from './sim-kit-three.mjs';

const canvas = document.querySelector('#garden-scene');
const targets = document.querySelector('#yard');
function startGarden() {
  const { renderer, scene, camera, syncSize } = createScene(canvas, { THREE, maxDpr: 1.5, fov: 40 });
  scene.background = new THREE.Color(0xbfe8ee);
  scene.fog = new THREE.FogExp2(0xcbeaea, .046);
  camera.position.set(0, 3, 10);
  camera.lookAt(0, 1.1, 0);
  scene.add(new THREE.HemisphereLight(0xfff7da, 0xa4bbaa, 2));
  const sun = new THREE.DirectionalLight(0xffe9b3, 2.1);
  sun.position.set(-4, 8, 5);
  scene.add(sun);

  const sphere = new THREE.SphereGeometry(1, 16, 12);
  const bark = new THREE.CylinderGeometry(.7, 1, 1, 12);
  const materials = new Map();
  function shape(parent, color, x, y, z, w, h, d, geometry = sphere) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .85 }));
    const mesh = new THREE.Mesh(geometry, materials.get(color));
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  }
  function group(parent) {
    const result = new THREE.Group();
    parent.add(result);
    return result;
  }
  shape(scene, 0x89bb67, 0,-2,0, 40,2,24);
  for (let i=-4;i<=4;i++) {
    shape(scene, i%2 ? 0x79b59b : 0x9cc591, i*5,-1,-9-Math.abs(i%3), 5,3+(i*i%3),4);
    const x=i*3.4+.7, z=-4-(i*i%3);
    shape(scene,0x946749,x,.6,z,.18,1.5,.18,bark);
    shape(scene,i%2 ? 0x5d9e78 : 0x91bb64,x,1.9,z,.95,1.2,.85);
  }
  // Rounded stepping stones lead from the window into the orchard.
  for(let i=0;i<8;i++){
    const z=2-i*.89;
    shape(scene,i%2?0xb5afa0:0xc7b79e,2.7+Math.sin(i*.53)*.85,-.025,z,.51,.11,.30).rotation.y=i*.68;
  }
  const flowers = Array.from({length:9},(_,i)=>{
    const plant=group(scene);
    plant.position.set((i-4)*.85,-.03,1.5+Math.cos(i)*.4);
    shape(plant,0x47834a,0,.34,0,.04,.68,.04,bark);
    shape(plant,0x67a34d,.12,.3,0,.19,.07,.08).rotation.z=.45;
    shape(plant,0x559848,-.10,.44,.015,.16,.055,.07).rotation.z=-.48;
    for(let j=0;j<5;j++){
      const a=j*Math.PI*2/5;
      shape(plant,[0xffa8a3,0xffdd76,0xc9a9ea][i%3],Math.sin(a)*.17,.7+Math.cos(a)*.17,0,.14,.14,.08);
    }
    shape(plant,0xf0a739,0,.7,.1,.11,.11,.08);
    plant.scale.setScalar(.001);
    return plant;
  });
  const bee=group(scene), seed=group(scene), pot=group(scene);
  // Sweep bands around the abdomen so the stripes follow its tapered silhouette.
  const abdomenGeometry=new THREE.SphereGeometry(1,32,24);
  const positions=abdomenGeometry.attributes.position;
  const coat=[], amber=new THREE.Color(0xeaa33b), umber=new THREE.Color(0x513729);
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i);
    const stripe=x<-.78 || (x>-.56 && x<-.29) || (x>-.04 && x<.21) || x>.70;
    const tint=stripe?umber:amber;
    coat.push(tint.r,tint.g,tint.b);
    const taper=.92+.16*x;
    positions.setXYZ(i,x,positions.getY(i)*taper,positions.getZ(i)*taper);
  }
  abdomenGeometry.setAttribute('color',new THREE.Float32BufferAttribute(coat,3));
  abdomenGeometry.computeVertexNormals();
  const abdomen=new THREE.Mesh(abdomenGeometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.87}));
  abdomen.scale.set(.35,.23,.24);abdomen.position.set(-.25,-.025,0);bee.add(abdomen);
  shape(bee,0xbb762c,.055,.035,0,.225,.245,.24);
  // Overlapping ochre tufts give the collar a soft edge without transparent fur cards.
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    shape(bee,i%2?0xe6a740:0xf0b653,.10,.045+.186*Math.cos(a),.18*Math.sin(a),.108,.077,.077);
  }
  shape(bee,0xf6bf57,.315,.07,0,.235,.235,.225);
  const wings=[];
  for(const side of [-1,1]){
    const z=side*.177;
    const eye=shape(bee,0x352b32,.392,.115,z,.105,.126,.065);
    eye.material.roughness=.24;
    shape(bee,0xfff8df,.423,.16,side*.226,.034,.035,.022);
    shape(bee,0xd08a54,.411,.005,side*.168,.054,.023,.033);
    shape(bee,0x594030,.332,.308,side*.085,.017,.14,.017,bark).rotation.z=.43;
    shape(bee,0x624331,.285,.374,side*.085,.034,.044,.033);
    for(let j=0;j<3;j++){
      const x=.16-j*.115;
      shape(bee,0x69492e,x,-.171,side*.127,.024,.126,.026,bark).rotation.z=-.35;
      shape(bee,0x69492e,x-.032,-.235,side*.143,.060,.024,.024);
    }
    const hinge=group(bee);hinge.position.set(.025,.18,side*.10);
    for(const [x,length,width] of [[-.09,.33,.12],[-.21,.22,.086]]){
      const wing=shape(hinge,0xd8f5fa,x,length*.68,side*.018,width,length,.024);
      wing.rotation.z=.45;
      wing.material.transparent=true;wing.material.opacity=.69;wing.material.depthWrite=false;
      shape(hinge,0x9ac5c2,x,length*.7,side*.044,.009,length*.76,.009).rotation.z=.45;
    }
    wings.push({hinge,side});
  }
  bee.rotation.y=-.29;
  shape(seed,0xc29362,.015,-.09,.158,.023,.201,.015).rotation.z=-.18;
  shape(seed,0xa06b40,0,-.08,0,.21,.29,.17);
  shape(seed,0x5da74e,.12,.2,0,.23,.1,.1).rotation.z=.5;
  shape(seed,0x89c75d,-.12,.19,0,.2,.09,.1).rotation.z=-.5;
  const clay=new THREE.CylinderGeometry(.43,.29,.5,24);
  shape(pot,0xd77a50,0,-.05,0,1,1,1,clay);
  shape(pot,0xee9864,0,.19,0,.46,.13,.46,new THREE.CylinderGeometry(1,1,1,24));
  shape(pot,0x654439,0,.26,0,.4,.04,.4);
  for(const y of [-.21,-.14,-.07]){
    const radius=.29+(y+.30)*.28;
    shape(pot,0xcf794f,0,y,0,1,1,1,new THREE.TorusGeometry(radius,.009,6,28)).rotation.x=Math.PI/2;
  }
  for(let j=0;j<7;j++){
    const a=j*2.4,r=.10+.08*(j%3);
    shape(pot,j%2?0x967152:0x49372f,r*Math.cos(a),.29,r*Math.sin(a),.032,.016,.025);
  }
  const point=new THREE.Vector3();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let time=0;
  function place(model,button,area,bob=0){
    model.visible=Boolean(button);
    if(!button)return;
    const rect=button.getBoundingClientRect();
    point.set(2*(rect.left+rect.width/2-area.left)/area.width-1,1-2*(rect.top+rect.height/2-area.top)/area.height,.5).unproject(camera);
    point.sub(camera.position);
    model.position.copy(camera.position).addScaledVector(point,(2-camera.position.z)/point.z);
    model.position.y+=bob;
    model.scale.setScalar(model.position.distanceTo(camera.position)*Math.tan(THREE.MathUtils.degToRad(20))*105/area.height);
  }
  const animation = SimKit.loop(dt=>{
    syncSize();
    camera.updateMatrixWorld();
    const area=canvas.getBoundingClientRect();
    if(!area.height || renderer.getContext().isContextLost())return;
    if(!reduced.matches)time+=dt;
    place(bee,targets.querySelector('[aria-label="Bee"]'),area,Math.sin(time*3)*.045);
    place(seed,targets.querySelector('.seed'),area);
    place(pot,targets.querySelector('.pot'),area);
    for(const {hinge,side} of wings)hinge.rotation.x=side*(.82+Math.sin(time*23)*.48);
    bee.rotation.z=.045+Math.sin(time*3)*.045;
    flowers.forEach((plant,i)=>{
      plant.position.x=(i-4)*Math.min(.85,camera.aspect*.52);
      const amount=i<Number(targets.dataset.flowers)?1:i===Number(targets.dataset.flowers)?Number(targets.dataset.sprout):0;
      const goal=Math.max(.001,amount);
      plant.scale.setScalar(THREE.MathUtils.lerp(plant.scale.x,goal,reduced.matches?1:1-Math.exp(-dt*8)));
      plant.rotation.z=Math.sin(time*1.7+i)*.055;
    });
    renderer.render(scene,camera);
    canvas.parentElement.classList.add('ready');
  },{el:canvas,maxDt:.05});
  function syncPlayback(){
    if(canvas.closest('.game').hidden) animation.pause();
    else animation.resume();
  }
  document.addEventListener('garden-visibility',syncPlayback);
  if(canvas.closest('.game').hidden) animation.pause();
}
try {startGarden()} catch(error){console.warn('Using the flat garden.',error)}
canvas.addEventListener('webglcontextlost',()=>canvas.parentElement.classList.remove('ready'));
