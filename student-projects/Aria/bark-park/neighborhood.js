import { surfaceMap } from "../../../assets/js/rosetta3d/surface-map.mjs";
import { THREE as T } from "../../../assets/vendor/three-bundle.min.js";

const ponds = [[0,15],[-20,-10]];
const smooth = T.MathUtils.smoothstep;
export function land(x,z) {
  const hills = .95 * (1-smooth(Math.max(Math.abs(x),Math.abs(z)),24,33)) *
    smooth(Math.abs(x),5,14) * Math.pow(Math.sin(x*.19)*Math.cos(z*.17),2);
  for (const [a,b] of ponds) {
    const d = Math.hypot((x-a)/6,(z-b)/4);
    if (d<1.55) return hills*smooth(d,1,1.55)-.46*(1-smooth(d,.65,1));
  }
  return hills;
}
export function floorAt({x,z}) {
  for (const [a,b] of ponds) {
    if (Math.abs(x-a)<1.55 && Math.abs(z-b)<5)
      return .09+.32*Math.cos((z-b)*Math.PI/10);
  }
  return Math.max(-.22,land(x,z));
}

export function neighborhood(scene,ground,trees,sky) {
  const cube = new T.BoxGeometry(), pose = new T.Object3D(), blocks = [];
  function box(x,y,z,w,h,d,color,angle=0,batch=blocks) {
    pose.position.set(x,y,z);
    pose.rotation.set(0,0,angle);
    pose.scale.set(w,h,d);
    pose.updateMatrix();
    batch.push([pose.matrix.clone(),new T.Color(color)]);
  }
  const boards=[];
  const oak=0x996038, white=0xffefcc, blue=0x34688c;
  const water = new T.MeshStandardMaterial({vertexColors:true,roughness:.24,metalness:.08});
  // Shared shallow-water shelf and bridge shade, baked once for both ponds.
  const basin=new T.RingGeometry(0,1,64,18);
  const vertices=basin.attributes.position, tint=[];
  const deep=new T.Color(0x176688), shallows=new T.Color(0x81d7bc);
  for(let i=0;i<vertices.count;i++){
    const u=vertices.getX(i), v=vertices.getY(i);
    const depth=smooth(Math.hypot(u,v),.28,.96);
    const shade=.58+.42*smooth(Math.abs(u-.035),.22,.36);
    tint.push(...deep.clone().lerp(shallows,depth).multiplyScalar(shade).toArray());
  }
  basin.setAttribute("color",new T.Float32BufferAttribute(tint,3));
  const ripples=[];
  for (const [x,z] of ponds) {
    const pool=new T.Mesh(basin,water);
    pool.scale.set(5.95,3.95,1);
    pool.rotation.x=-Math.PI/2;
    pool.position.set(x,-.035,z);
    scene.add(pool);
    // Cattails share the town instance batch. Keep both bridge approaches open.
    for(const a of [.25,.85,2.4,3.55,5.52]){
      for(let j=-3;j<=3;j++){
        const angle=a+j*.046, h=.32+.34*Math.abs(Math.sin(j*3.7+a));
        const px=x+5.46*Math.cos(angle), pz=z+3.64*Math.sin(angle);
        box(px,h/2-.12,pz,.052,h,.052,j%2?0x537e44:0x89a849);
        if(j%3===0) box(px,h-.09,pz,.088,.17,.088,0x864a28);
      }
    }
    const shine=new T.MeshBasicMaterial({color:0xc5f5ea});
    for(let j=0;j<24;j++){
      const line=new T.Mesh(cube,shine);
      line.position.set(x+(j%2?1:-1)*(2+1.9*Math.abs(Math.sin(j*7))),-.025,z+2.1*Math.sin(j*2.4));
      line.scale.set(.4,.01,.045);
      scene.add(line);
      ripples.push(line);
    }
    for(let i=-10;i<=10;i++){
      const y=floorAt({x,z:z+i*.49});
      box(x,y-.075,z+i*.49,3.1,.15,.47,i%2?0xcc8e54:0xe3ac6d,0,boards);
      for(const side of [-1,1]){
        box(x+side*1.27,y+.004,z+i*.49,.056,.012,.056,0x514338);
        if(i%5===0) box(x+side*1.53,y+.27,z+i*.49,.17,1.34,.17,oak);
        box(x+side*1.53,y+.82,z+i*.49,.13,.14,.51,white);
      }
    }
  }
  const cars=[];
  for(const side of [-1,1]){
    const road=side*40;
    box(0,.015,road,98,.06,5,0x65737b);
    for(let i=-46;i<=46;i+=5) box(i,.053,road,2,.015,.1,white);
    for(let i=-3;i<=3;i++){
      const x=12*i, z=side*48, face=z-side*3.1;
      box(x,1.9,z,8,5,6,[0xf4bd77,0x88c7be,0xe68f78,0xb9bfde][(i+3) % 4]);
      for(const s of [-1,1]){
        box(x+s*2.2,5.08,z,5.1,.42,7,0x75464a,-s*.39);
        box(x+s*2.4,2.55,face,1.65,1.65,.2,white);
        box(x+s*2.4,2.55,face-side*.12,1.35,1.38,.1,blue);
        box(x+s*2.4,2.55,face-side*.2,.09,1.4,.1,white);
      }
      box(x,4.68,z,4.9,1,6,white);
      box(x,5.35,z,2,.62,6,white);
      box(x+2.7,5.52,z+1,1,2,1,oak);
      box(x,1.32,face,1.48,2.64,.3,0x315469);
    }
    const car=new T.Group();
    function body(y,w,h,d,color,x=0,z=0){
      const panel=new T.Mesh(cube,new T.MeshStandardMaterial({color}));
      panel.scale.set(w,h,d); panel.position.set(x,y,z);car.add(panel);
    }
    body(.71,3.8,.78,1.7,side>0?0xf45c40:0xffbc37);
    body(1.36,2.34,.66,1.55,0x254860);
    body(1.74,2.45,.14,1.62,white);
    for(const x of [-1.24,1.24]) for(const z of [-.83,.83]){
      const wheel=new T.Mesh(new T.CylinderGeometry(.39,.39,.22,14),new T.MeshStandardMaterial({color:0x28313e}));
      wheel.rotation.x=Math.PI/2; wheel.position.set(x,.42,z); car.add(wheel);
    }
    car.position.z=road; scene.add(car); cars.push(car);
  }
  for(const [x,z] of [[-11,15],[21,-17]]){
    const y=land(x,z);
    box(x,y+.9,z,3,.16,1.4,oak);
    for(const s of [-1,1]){
      box(x,y+.5,z+s,3,.14,.45,0xd89350);
      for(const k of [-1,1]) box(x+k,y+.38,z+s*.56,.18,1,.22,oak);
    }
    box(x,y+1.6,z,.13,3.2,.13,oak);
    const shade=new T.Mesh(new T.ConeGeometry(3,.98,12),new T.MeshStandardMaterial({color:0xee664b,side:T.DoubleSide}));
    shade.position.set(x,y+3.32,z);scene.add(shade);
  }
  const rails=[-3,-11,-19];
  for(const z of rails){
    for(const s of [-1,1]){
      box(s*2,.86,z,.23,1.72,.26,blue);
      box(s*2,1.78,z,.34,.2,.34,0xffb434);
      box(s*2,.1,z,.68,.2,1.1,blue);
    }
    for(let i=-4;i<=4;i++)box(i*.44,.58,z,.44,.16,.17,i%2?white:0xec542d);
  }
  const bridge = new T.InstancedMesh(cube,new T.MeshStandardMaterial({
    map:surfaceMap(T,'oak'),roughness:.76
  }),boards.length);
  boards.forEach(([matrix,color],i)=>{bridge.setMatrixAt(i,matrix);bridge.setColorAt(i,color);});
  bridge.castShadow=bridge.receiveShadow=true;
  scene.add(bridge);
  const town=new T.InstancedMesh(cube,new T.MeshStandardMaterial(),blocks.length);
  blocks.forEach(([matrix,color],i)=>{town.setMatrixAt(i,matrix);town.setColorAt(i,color);});
  town.castShadow=town.receiveShadow=true;
  scene.add(town);
  const label=document.getElementById("course");
  let progress=0, previous=6, time=0, messageUntil=0;
  const still=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const season=document.getElementById("season");
  const palettes=[[0xffebff,0xffadca,0x93bd54],[0x569c36,0x82bc44,0x348654],[0xf09b34,0xc84d27,0xffcb47],[0xc7e3ed,0xffffff,0x679b94]];
  function changeSeason(){
    const i=season.selectedIndex;
    trees.forEach(tree=>tree.children.slice(1).forEach((leaf,j)=>leaf.material.color.setHex(palettes[i][j%3])));
    ground.material.color.setHex([0xfffaff,0xffffff,0xffbb85,0xffffff][i]);
    const {summer,winter,meadow}=ground.userData;
    ground.geometry.setAttribute("color",i===3?winter:summer);
    meadow.visible=i!==3;
    water.color.setHex([0xeaffff,0xffffff,0xffe8cf,0xc3eaff][i]);
  }
  season.onchange=changeSeason;
  changeSeason();
  return (dt,pos,playing,award)=>{
    time+=dt;
    sky.time=[13,14,15,14][season.selectedIndex]+(still?0:2.6*Math.sin(time*.023));
    const breeze=still?0:Math.sin(time*1.5);
    ground.userData.wind.value=still?0:time;
    trees.forEach((tree,i)=>tree.rotation.z=still?0:.028*Math.sin(time*1.5+i*.6)+.012*breeze);
    cars.forEach((car,i)=>car.position.x=(i?1:-1)*(((still?0:time)*(5+i)+32+i*38)%96-48));
    ripples.forEach((r,i)=>r.scale.x=.38+.29*Math.sin((still?0:time*2)+i));
    if(!playing)return;
    if(messageUntil && time>=messageUntil){
      label.textContent="Return to the bridge end to try again";
      messageUntil=0;
    }
    if(time>=messageUntil && previous>rails[progress] && pos.z<=rails[progress]){
      if(Math.abs(pos.x)<1.9 && pos.y>.66){
        progress++;
        if(progress===3){
          award(); progress=0; messageUntil=time+4;
          label.textContent="Clean run! +30 treats";
        }else label.textContent="Hurdles "+progress+"/3 · Keep going!";
      }else{
        progress=0; label.textContent="Missed! Start at the first rail";
      }
    }
    if(time>=messageUntil && pos.z>0 && (progress || !label.textContent.startsWith("Jump"))){
      progress=0;label.textContent="Jump 3 striped rails in a row · +30 treats";
    }
    previous=pos.z;
  };
}
