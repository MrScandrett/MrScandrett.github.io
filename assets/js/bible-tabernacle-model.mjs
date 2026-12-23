// A measured teaching model, not a claim about the exact appearance of the sanctuary.
// All model coordinates are cubits. Exodus supplies the courtyard and furnishing
// dimensions; the tent plan, spacing, coverings and camp arrangement are interpretive.
import { THREE, OrbitControls } from '../vendor/three-bundle.min.js';
import { createScene } from './sim-kit-three.mjs';

export const TABERNACLE_DIMENSIONS = Object.freeze({
  court: Object.freeze([100, 50, 5]),
  gate: 20,
  altar: Object.freeze([5, 5, 3]),
  tent: Object.freeze([30, 10, 10]),
  holyPlace: 20,
  innerRoom: 10
});

const W = TABERNACLE_DIMENSIONS;
const points = [
  [53, 0, 25], [100, 0, 25], [78, 1.5, 25], [58, 1.3, 25],
  [32, 1, 25], [17, 1, 25]
];
const furniturePoints = [[37, 1, 28], [37, 1, 21.2], [23.5, 1, 25]];

export function createTabernacleModel(canvas) {
  const { scene, renderer, camera, syncSize, dispose } = createScene(canvas, {
    THREE, fov: 38, near: .1, far: 700, clearColor: 0xd9e4e6, maxDpr: 1.6
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = false;
  orbit.enablePan = false;
  orbit.minDistance = 10;
  orbit.maxDistance = 235;
  orbit.maxPolarAngle = Math.PI / 2 - .025;

  const hemisphere = new THREE.HemisphereLight(0xfff8e3, 0x927551, 2.5);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight(0xffeac5, 3.1);
  sun.position.set(125, 145, 75);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xd9e6ff, .55);
  fill.position.set(-40, 50, -50);
  scene.add(fill);

  const mat = (color, roughness = .8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const ground = mat(0xcbb58c);
  const courtSand = mat(0xe5ce9f);
  const linen = mat(0xf3e5c4);
  const nearLinen = mat(0xf3e5c4); nearLinen.transparent = true; nearLinen.opacity = .48; nearLinen.depthWrite = false;
  const wood = mat(0xa07042);
  const acacia = mat(0x755032);
  const bronze = mat(0x8e573c, .42, .68);
  const silver = mat(0x9eaeb2, .44, .65);
  const gold = mat(0xe4af43, .34, .72);
  const blue = mat(0x2d4b7e);
  const purple = mat(0x664365);
  const scarlet = mat(0x9b3e38);
  const outerCover = mat(0x9c6845);
  const roofCover = mat(0x775942);
  const innerFloor = mat(0xe6b967);
  const darkFloor = mat(0xbd8d9e);
  const water = mat(0x587e8c, .25, .35);
  const bread = mat(0xdac28b);
  const shadowMat = new THREE.MeshBasicMaterial({ color:0x625133, opacity:.13, transparent:true, depthWrite:false });
  const geometry = new Set();
  const materials = new Set([ground,courtSand,linen,nearLinen,wood,acacia,bronze,silver,gold,blue,purple,scarlet,outerCover,roofCover,innerFloor,darkFloor,water,bread,shadowMat]);
  function mesh(g, material, x,y,z, parent = scene) {
    geometry.add(g);
    const m = new THREE.Mesh(g, material);
    m.position.set(x,y,z); parent.add(m);
    return m;
  }
  function box(w,h,d,x,y,z,material,parent) {
    return mesh(new THREE.BoxGeometry(w,h,d),material,x,y,z,parent);
  }
  function cylinder(r1,r2,h,x,y,z,material,parent,segments=18) {
    return mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material,x,y,z,parent);
  }
  function rod(a,b,r,material,parent) {
    const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b), delta = bv.clone().sub(av);
    const obj = cylinder(r,r,delta.length(),0,0,0,material,parent,10);
    obj.position.copy(av.addScaledVector(delta,.5));
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), delta.normalize());
    return obj;
  }
  function shadow(w,d,x,z,parent=scene) {
    box(w,.025,d,x,.028,z,shadowMat,parent);
  }
  function clothStrip(w,h,d,x,y,z,material,parent) {
    box(w,h,d,x,y,z,material,parent);
  }
  const base = new THREE.Group(); scene.add(base);
  box(175,.55,125,48,-.3,25,ground,base);
  box(W.court[0],.045,W.court[1],50,.006,25,courtSand,base);
  // Sections are simplified post/linen bays, not a claim about fabric ornamentation.
  const nearCourt = new THREE.Group(); base.add(nearCourt);
  function fence(x1,z1,x2,z2,bays,parent,near=false) {
    const distance = Math.hypot(x2-x1,z2-z1), dx=(x2-x1)/bays,dz=(z2-z1)/bays;
    const horizontal=Math.abs(dx)>Math.abs(dz);
    for(let i=0;i<=bays;i++) {
      const x=x1+dx*i,z=z1+dz*i;
      cylinder(.13,.13,5.15,x,2.575,z,wood,parent,10);
      cylinder(.28,.32,.22,x,.11,z,bronze,parent,10);
      cylinder(.18,.18,.16,x,5.10,z,silver,parent,10);
      if(i===bays) continue;
      const length=distance/bays;
      clothStrip(horizontal?length-.17:.10,4.75,horizontal?.10:length-.17,x+dx/2,2.65,z+dz/2,near?nearLinen:linen,parent);
    }
  }
  fence(0,0,100,0,20,base);
  fence(0,50,100,50,20,nearCourt,true);
  fence(0,0,0,50,10,base);
  fence(100,0,100,15,3,base);
  fence(100,35,100,50,3,base);
  // Colored entrance curtain arranged in alternating panels as a teaching reconstruction.
  for(let i=0;i<10;i++) box(.10,4.75,1.94,100,2.65,16+i*2,i%3===0?blue:i%3===1?purple:scarlet,base);
  [15,20,25,30,35].forEach(z=>cylinder(.15,.15,5.2,100,2.6,z,wood,base,10));
  const camp = new THREE.Group(); base.add(camp);
  // Tent silhouettes set the sanctuary in a camp; counts, textiles, and placement are schematic.
  function campTent(x,z) {
    shadow(7,5,x,z,camp);
    const shape = new THREE.Shape(); shape.moveTo(-3,0); shape.lineTo(3,0); shape.lineTo(0,3.5); shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:4.5,bevelEnabled:false});
    mesh(g,outerCover,x,.03,z-2.25,camp);
    rod([x-3,.08,z-2.25],[x,3.5,z-2.25],.04,acacia,camp);
    rod([x+3,.08,z-2.25],[x,3.5,z-2.25],.04,acacia,camp);
  }
  for(const [x,z] of [[-10,6],[-10,20],[-10,39],[10,-10],[27,-10],[44,-10],[61,-10],[78,-10],[93,-10],[111,9],[111,41],[10,60],[27,60],[44,60],[61,60],[78,60],[93,60]]) campTent(x,z);

  const sanctuary = new THREE.Group(); scene.add(sanctuary);
  shadow(32,12,27,25,sanctuary);
  box(10,.14,10,17,.08,25,darkFloor,sanctuary);
  box(20,.14,10,32,.08,25,innerFloor,sanctuary);
  const covers = new THREE.Group(); sanctuary.add(covers);
  const farWall = new THREE.Group(); sanctuary.add(farWall);
  const veil = new THREE.Group(); sanctuary.add(veil);
  const planks = (parent,x,z,length,alongX,material) => {
    const count = Math.ceil(length/1.5);
    for(let i=0;i<count;i++) {
      const offset=(i+.5)*length/count;
      box(alongX?length/count-.035:.23,10,alongX?.23:length/count-.035,x+(alongX?offset:0),5,z+(alongX?0:offset),material,parent);
    }
  };
  // Cutaway retains short wall-footings and room divisions so locations remain readable.
  box(30,.22,.38,27,.11,20,wood,sanctuary);
  box(30,.22,.38,27,.11,30,wood,sanctuary);
  box(.38,.22,10,12,.11,25,wood,sanctuary);
  planks(farWall,12,20,30,true,gold);
  planks(farWall,12,20,10,false,gold);
  planks(covers,12,30,30,true,gold);
  box(30.8,.28,11.2,27,10.12,25,roofCover,covers);
  // Layered coverings over a reconstructed rectangular tent with slight overhangs.
  box(31.1,.13,11.55,27,10.34,25,outerCover,covers);
  for(let x=13;x<42;x+=2) box(.10,.08,11.6,x,10.44,25,acacia,covers);
  for(let i=0;i<9;i++) box(.12,9.6,1.07,42,4.9,20.5+i*1.1,i%3===0?blue:i%3===1?purple:scarlet,covers);
  for(let i=0;i<9;i++) box(.13,9.7,1.07,22,4.95,20.5+i*1.1,i%3===0?blue:i%3===1?purple:scarlet,veil);
  // A floor stripe represents the partition while the curtain is hidden for study.
  box(.13,.07,10,22,.19,25,purple,sanctuary);

  const altarGroup = new THREE.Group(); scene.add(altarGroup);
  shadow(5.8,5.8,78,25,altarGroup);
  box(W.altar[0],W.altar[2],W.altar[1],78,1.5,25,bronze,altarGroup);
  box(4.45,.07,4.45,78,3.055,25,acacia,altarGroup);
  for(const x of [75.8,80.2]) for(const z of [22.8,27.2]) box(.43,.43,.43,x,3.21,z,bronze,altarGroup);
  for(let i=-1.8;i<=1.8;i+=.45) box(4.3,.10,.055,78,3.13,25+i,bronze,altarGroup);
  rod([74.1,1.5,22.1],[81.9,1.5,22.1],.10,wood,altarGroup);
  rod([74.1,1.5,27.9],[81.9,1.5,27.9],.10,wood,altarGroup);

  const basin = new THREE.Group(); scene.add(basin);
  shadow(2.7,2.7,58,25,basin);
  cylinder(.52,.77,.7,58,.35,25,bronze,basin);
  cylinder(1.1,.45,.60,58,1.05,25,bronze,basin);
  cylinder(.93,.93,.045,58,1.365,25,water,basin);
  const lip=mesh(new THREE.TorusGeometry(1.05,.10,8,32),bronze,58,1.37,25,basin); lip.rotation.x=Math.PI/2;

  const lamp = new THREE.Group(); sanctuary.add(lamp);
  cylinder(.42,.52,.17,37,.26,28,gold,lamp);
  rod([37,.35,28],[37,2.05,28],.10,gold,lamp);
  for(const side of [-1,1]) {
    for(let i=1;i<=3;i++){
      const reach=i*.45;
      rod([37,1.18-.22*i,28],[37+side*reach,.99-.08*i,28],.08,gold,lamp);
      rod([37+side*reach,.99-.08*i,28],[37+side*reach,2.03,28],.08,gold,lamp);
      cylinder(.16,.11,.16,37+side*reach,2.08,28,gold,lamp,10);
    }
  }
  cylinder(.16,.11,.16,37,2.08,28,gold,lamp,10);
  const table = new THREE.Group(); sanctuary.add(table);
  box(2,.12,1,37,1.5,21.2,gold,table);
  for(const dx of [-.86,.86]) for(const dz of [-.36,.36]) box(.10,1.35,.10,37+dx,.78,21.2+dz,gold,table);
  for(const dx of [-.54,.54]) for(let n=0;n<6;n++) cylinder(.30,.30,.07,37+dx,1.61+n*.073,21.2,bread,table,20);
  const incense = new THREE.Group(); sanctuary.add(incense);
  box(1,2,1,23.5,1.05,25,gold,incense);
  for(const dx of [-.39,.39]) for(const dz of [-.39,.39]) box(.17,.24,.17,23.5+dx,2.16,25+dz,gold,incense);
  const ark = new THREE.Group(); sanctuary.add(ark);
  box(2.5,1.5,1.5,17,.81,25,gold,ark);
  box(2.64,.16,1.64,17,1.61,25,gold,ark);
  rod([14.85,.6,24.02],[19.15,.6,24.02],.07,wood,ark);
  rod([14.85,.6,25.98],[19.15,.6,25.98],.07,wood,ark);
  // Small abstract forms suggest the cherubim without proposing a precise likeness.
  for(const sign of [-1,1]){
    const x=17+sign*.88;
    mesh(new THREE.SphereGeometry(.17,12,10),gold,x,1.89,25,ark);
    const wing=box(.8,.07,.28,x-sign*.24,2.1,25,gold,ark); wing.rotation.z=sign*.53;
  }

  const focusMaterial = new THREE.MeshBasicMaterial({color:0xfef2a6,transparent:true,opacity:.93,depthTest:false});
  materials.add(focusMaterial);
  const focus=mesh(new THREE.TorusGeometry(2.7,.16,8,48),focusMaterial,50,.16,25);
  focus.rotation.x=-Math.PI/2;
  focus.renderOrder=50;

  let selectedStation=0, selectedFurniture=-1;
  let cutaway=false;
  let destroyed=false;
  function render() {
    if(destroyed || !canvas.isConnected || !canvas.clientWidth || !canvas.clientHeight) return;
    syncSize();
    renderer.render(scene,camera);
  }
  function setCutaway(open) {
    cutaway=Boolean(open);
    covers.visible=!cutaway;
    farWall.visible=!cutaway;
    veil.visible=!cutaway;
    nearCourt.visible=!cutaway;
    render();
  }
  function resetView() {
    const point=selectedStation===4 && selectedFurniture>=0?furniturePoints[selectedFurniture]:points[selectedStation];
    // The introductory overview fits the full camp. Later stations focus on their
    // own spatial context without animation or loss of the directional reference.
    const offset = selectedStation===0?[93,115,109]:
      selectedStation===1?[34,41,39]:
      selectedStation===2||selectedStation===3?[21,24,23]:
      selectedFurniture>=0&&selectedStation===4?[9,11,12]:[15,19,18];
    orbit.target.set(point[0],point[1],point[2]);
    camera.position.copy(orbit.target).add(new THREE.Vector3(...offset));
    orbit.update();
    render();
  }
  function setStation(index,furnishing=-1) {
    const changed=selectedStation!==index || selectedFurniture!==furnishing;
    selectedStation=index; selectedFurniture=furnishing;
    const p=index===4&&furnishing>=0?furniturePoints[furnishing]:points[index];
    focus.position.set(p[0],.18,p[2]);
    focus.scale.setScalar(index===0?2:index===4&&furnishing>=0?.65:index===5?.75:1);
    focus.visible=index!==0;
    if(changed) setCutaway(index>=4);
    if(changed) resetView();
    else render();
  }
  function rotate(degrees) {
    const angle=degrees*Math.PI/180;
    const offset=camera.position.clone().sub(orbit.target).applyAxisAngle(new THREE.Vector3(0,1,0),angle);
    camera.position.copy(orbit.target).add(offset); orbit.update(); render();
  }
  function zoom(scale) {
    const offset=camera.position.clone().sub(orbit.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length()*scale,orbit.minDistance,orbit.maxDistance));
    camera.position.copy(orbit.target).add(offset); orbit.update(); render();
  }
  const resize=new ResizeObserver(render);
  resize.observe(canvas);
  orbit.addEventListener('change',render);
  resetView();
  return {setStation,setCutaway,resetView,rotate,zoom,render,get cutaway(){return cutaway;},dispose(){
    destroyed=true;resize.disconnect();orbit.dispose();geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());dispose();
  }};
}
