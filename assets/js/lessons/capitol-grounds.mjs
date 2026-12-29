// Stylized exterior studies. Shared geometry keeps year changes allocation-free.
export function buildGrounds(T,scene){
  scene.background=new T.Color(0xc2e3ee);
  scene.fog=new T.Fog(0xd6e7dc,32,82);
  scene.add(new T.HemisphereLight(0xfffbef,0xb2bba8,1.8));
  const sun=new T.DirectionalLight(0xffe6bb,2.25);
  sun.position.set(-14,22,12);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:70});
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.bias=-.0004;
  sun.shadow.normalBias=.025;
  scene.add(sun);
  const cube=new T.BoxGeometry(), cylinder=new T.CylinderGeometry(.5,.5,1,24);
  const leaves=new T.DodecahedronGeometry(.5), materials=new Map();
  let parent=scene;
  function part(x,y,z,w,h,d,color,geometry=cube){
    if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:geometry===leaves}));
    const mesh=new T.Mesh(geometry,materials.get(color));
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }
  const cream=0xfff2cf,stone=0xd9c9af,glass=0x254658,roof=0x495662;
  part(0,-.18,0,180,.35,180,0x94ae65);
  part(0,0,16,3.1,.025,30,0xe0c393);
  part(0,0,8,60,.02,2,0xd3b383);
  for(let i=0;i<44;i++){
    const a=i*2.4,r=18+i%9,x=Math.sin(a)*r,z=Math.cos(a)*r;
    if(z>0&&Math.abs(x)<13)continue;
    part(x,1.7,z,.55,3.4,.55,0x715039,cylinder);
    for(let j=-1;j<=1;j++)part(x+j*1.5,4.8-Math.abs(j)+i%3,z+j*.7,5,4,5,[0x446e48,0x698945,0x305f48][j+1],leaves);
  }
  for(const side of [-1,1]){
    for(let i=0;i<8;i++)part(side*(3+i),.42,5,1.55,1.2,1.4,0x497243,leaves);
  }
  const models={};
  function begin(year){
    parent=models[year]=new T.Group();
    scene.add(parent);
  }
  function gable(width,depth,y,color,z=0){
    const triangle=new T.Shape();
    triangle.moveTo(-width/2,0);triangle.lineTo(0,1.15);triangle.lineTo(width/2,0);triangle.closePath();
    const prism=new T.ExtrudeGeometry(triangle,{depth,bevelEnabled:false});
    part(0,y,z-depth/2,1,1,1,color,prism);
    for(const side of [-1,1]){
      part(side*width/4,y+.6,z,Math.hypot(width/2,1.15)+.25,.15,depth+.32,roof).rotation.z=-side*Math.atan2(1.15,width/2);
    }
  }
  begin(1824);
  for(let i=0;i<11;i++){
    for(const side of [-1,1]){
      part(0,.13+i*.23,side*2,.265,6.45,.265,i%2?0x98603a:0xb37a49,cylinder).rotation.z=Math.PI/2;
      part(side*3,.13+i*.23,0,.265,4.45,.265,0x885634,cylinder).rotation.x=Math.PI/2;
    }
  }
  gable(6.4,4.4,2.5,0x956039);
  part(-2,2,-.6,.85,4,.9,0x925544);
  part(0,1,2.15,1.1,2,.12,0x533627);
  for(const x of [-1.9,1.9]){
    part(x,1.4,2.14,1,1,.1,cream);
    part(x,1.4,2.2,.84,.84,.05,glass);
  }
  for(const date of [1845,1902]){
    begin(date);
    const extended=date===1902;
    function block(x,w,d,bays){
      part(x,2.35,0,w,4.7,d,cream);
      part(x,.34,0,w+.2,.68,d+.2,stone);
      part(x,2.6,0,w+.16,.14,d+.16,stone);
      part(x,4.7,0,w+.44,.25,d+.44,cream);
      part(x,4.9,0,w+.38,.2,d+.38,roof);
      for(const side of [-1,1]){
        for(let i=0;i<bays;i++){
          const px=x+w*((i+.5)/bays-.5);
          for(const y of [1.62,3.62]){
            if(!px&&y<2)continue;
            part(px,y,side*(d/2+.04),.73,1.3,.1,glass);
            part(px,y,side*(d/2+.11),.76,.06,.06,cream);
            part(px,y-.68,side*(d/2+.1),.92,.11,.2,stone);
            if(extended)part(px,y+.68,side*(d/2+.24),.94,.1,.56,0xa74039).rotation.x=side*.25;
          }
        }
        for(const z of [-1.6,0,1.6])for(const y of [1.62,3.62])
          part(x+side*w/2,y,z,.09,1.3,.78,glass);
      }
    }
    block(0,11,5,9);
    part(0,1.52,2.56,1.18,1.94,.14,0x653b2b);
    for(let i=0;i<4;i++)part(0,.08+i*.16,3.8-i*.2,5.6,.16,3.1-i*.4,stone);
    for(const x of [-2.1,-.9,.9,2.1]){
      part(x,2.65,4,.36,4,.36,cream,cylinder);
      for(const y of [.77,4.51])part(x,y,4,.55,.27,.55,stone);
    }
    part(0,4.72,3.5,5.3,.28,2.3,cream);
    gable(5.3,7.1,4.86,cream,1.05);
    if(extended){
      for(const side of [-1,1])block(side*7.5,4,5.8,3);
      part(0,5.65,0,3.25,1.7,3.25,cream,cylinder);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        part(Math.sin(a)*1.62,6,Math.cos(a)*1.62,.32,.65,.08,glass).rotation.y=a;
      }
      part(0,6.45,0,3.6,.2,3.6,stone,cylinder);
      part(0,6.55,0,1.75,1.9,1.75,0x974c38,new T.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2));
      part(0,8.66,0,.74,.75,.74,cream,cylinder);
      part(0,9.23,0,1,.56,1,0x974c38,new T.ConeGeometry(.5,1,16));
      part(0,9.62,0,.08,.56,.08,0xc59739,cylinder);
    }
  }
  return models;
}
