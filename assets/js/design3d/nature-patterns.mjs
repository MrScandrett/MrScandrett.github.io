// Each recipe replays the same landscape or emission cycle for a given seed.
export function buildNature(T, group, p) {
 let seed = p.seed >>> 0;
 const random = () => ((seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296);
 const phase = random()*Math.PI*2;
 const material = (color, extras={}) => new T.MeshStandardMaterial({color,...extras});
 function add(geometry, surface) {
  const mesh = new T.Mesh(geometry,surface);
  group.add(mesh);
  return mesh;
 }
 if (p.shape >= 21) {
  const bubble=p.shape===21, steam=p.shape===22;
  const surface=bubble ? material(0xa9e8ff,{transparent:true,opacity:.38,roughness:.08,metalness:.28,depthWrite:false})
   : steam ? material(0xdde6ec,{transparent:true,opacity:.15,depthWrite:false})
   : material(0xff8228,{emissive:0xff4905,emissiveIntensity:.85});
  const geometry=bubble ? new T.SphereGeometry(1,18,12) : new T.IcosahedronGeometry(1,1);
  const particles=Array.from({length:p.count},()=>({
   mesh:add(geometry,bubble || steam ? surface : surface.clone()),offset:random(),angle:random()*Math.PI*2,
   radius:Math.sqrt(random())*p.spacing*.62,size:(.25+random()*.42)*p.width,
   speed:.17+random()*.15
  }));
  let time=0;
  group.userData.advanceNature=dt=>{
   time+=dt;
   for(const part of particles){
    const t=(part.offset+time*part.speed)%1;
    const angle=part.angle+t*(1+p.variation*3);
    const spread=part.radius*(steam?1+t:bubble?1:1-t);
    part.mesh.position.set(Math.cos(angle)*spread,t*p.height,Math.sin(angle)*spread);
    const envelope=Math.min(1,t*9,(1-t)*8);
    const size=part.size*envelope*(steam?.45+1.5*t:bubble?.8+.25*t:1.2-t);
    if(!bubble && !steam)part.mesh.material.emissive.setRGB(1,.48*(1-t)**2+.018,.006);
    part.mesh.scale.set(size,size*(bubble?1:steam?.8:2.6),size);
   }
  };
  group.userData.advanceNature(0);
  return;
 }
 const span=3.6*p.spacing, width=p.width;
 const path=x=>span*(.21*Math.sin(2.9*x/span+phase)+.1*Math.sin(6*x/span+phase*.5));
 const relief=(x,z)=>p.height*(.23+.09*Math.sin(1.7*x+phase)*Math.cos(z)+
   p.variation*(.17*Math.sin(x*.7+z*.8+phase)+.06*Math.cos(x*2.8-z*2.2)));
 const river=p.shape===20, trail=p.shape===19;
 function elevation(x,z){
  const d=Math.abs(z-path(x));
  if(river) return Math.min(1,Math.max(0,(d-width*.72)/width))*(.22+Math.abs(relief(x,z)));
  return relief(x,z)*(trail ? .35 : p.shape===18 ? .18 : 1);
 }
 const ground=new T.PlaneGeometry(span*2,span*2,80,80);
 ground.rotateX(-Math.PI/2);
 const pos=ground.attributes.position, colors=[];
 const moss=new T.Color(0x597345),stone=new T.Color(0x998a70),dirt=new T.Color(0xbea078);
 const tint=new T.Color();
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),y=elevation(x,z);
  pos.setY(i,y);
  tint.copy(moss).lerp(stone,Math.min(1,Math.abs(y)/p.height+.12*random()));
  if(trail)tint.lerp(dirt,Math.min(1,Math.max(0,(width-Math.abs(z-path(x)))*12)));
  colors.push(tint.r,tint.g,tint.b);
 }
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 ground.computeVertexNormals();
 add(ground,material(0xffffff,{vertexColors:true}));
 if(river){
  const vertices=[],faces=[];
  for(let i=0;i<=120;i++){
   const x=(i/60-1)*span;
   for(const side of [-1,1])vertices.push(x,.047,path(x)+side*width*.88);
   if(i){const a=2*i-2;faces.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const water=new T.BufferGeometry();
  water.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  water.setIndex(faces);water.computeVertexNormals();
  add(water,material(0x42999c,{roughness:.18,metalness:.16}));
 }
 const pebble=new T.IcosahedronGeometry(1,1);
 const surfaces=[0x756f65,0xb6a994,0x687571].map(c=>material(c));
 for(let i=0;i<p.count;i++){
  const x=trail?(2*(i+.5)/p.count-1)*span:(random()*1.9-.95)*span;
  const z=trail?path(x)+(random()-.5)*width*.5:river?path(x)+(i%2?1:-1)*width*(.8+.65*random()):(random()*1.9-.95)*span;
  const r=width*(.16+random()*.37)*(p.shape===17?.6:1);
  const rock=add(pebble,surfaces[i%3]);
  rock.position.set(x,elevation(x,z)+r*.12,z);
  rock.scale.set(r*(1+random()),r*(trail?.25:.48),r);
  rock.rotation.y=random()*Math.PI;
 }
}
