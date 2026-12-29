import { land } from "./neighborhood.js";
import { THREE } from "../../../assets/vendor/three-bundle.min.js";

// The playable hills share their height function with dogs and pickups.
export function landscape(scene, half, constrained) {
  let seed = 1729;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const { sin, cos, hypot, abs } = Math;
  function elevation(x,z) {
    const edge = Math.max(abs(x), abs(z)) - half - 2;
    if (edge <= 0) return land(x,z);
    return .52 * THREE.MathUtils.smoothstep(edge, 0, 36) *
      (13 + 5*sin(x*.12 + z*.08) + 4*cos(z*.17 - x*.07) + 2*sin(x*.34)*cos(z*.38));
  }
  const tile = document.createElement("canvas");
  tile.width = tile.height = 512;
  const ctx = tile.getContext("2d");
  ctx.fillStyle = "#faf6e5";
  ctx.fillRect(0,0,512,512);
  for (let i=0; i<32000; i++) {
    ctx.fillStyle = i%2 ? "#49663727" : "#fffffe80";
    ctx.fillRect(random()*512,random()*512,1+random()*2,2+random()*5);
  }
  const map = new THREE.CanvasTexture(tile);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18,18);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = constrained ? 2 : 8;
  const geo = new THREE.PlaneGeometry(216,216,216,216);
  geo.rotateX(-Math.PI/2);
  const p = geo.attributes.position, colors = [], snow = [];
  const path = (x,z) => abs(hypot(x,z*1.12) - 23 - 2*sin(x*.23) - cos(z*.32));
  const grass = new THREE.Color("#74b94d"), lime = new THREE.Color("#b1d965");
  const sand = new THREE.Color("#e6c58e"), ridge = new THREE.Color("#527f79");
  for (let i=0; i<p.count; i++) {
    const x=p.getX(i), z=p.getZ(i), y=elevation(x,z);
    p.setY(i,y);
    const tint = grass.clone().lerp(lime,.42+.19*sin(x*.5+z*.3)+.16*cos(z*.8)+.12*random());
    tint.lerp(sand,1-THREE.MathUtils.smoothstep(path(x,z)+random()*.4,.9,2.2));
    tint.lerp(ridge,THREE.MathUtils.smoothstep(y,0,13));
    const winter = new THREE.Color("#e6f1fb").lerp(sand,.72*(1-THREE.MathUtils.smoothstep(path(x,z),.9,2.2)));
    snow.push(winter.r,winter.g,winter.b);
    colors.push(tint.r,tint.g,tint.b);
  }
  geo.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,vertexColors:true,roughness:1}));
  ground.userData.summer = geo.attributes.color;
  ground.userData.winter = new THREE.Float32BufferAttribute(snow,3);
  scene.add(ground);

  // Batch the meadow and distant woodland by mesh, including individual tints.
  const pose = new THREE.Object3D();
  function grove(shape,count,place) {
    const batch = new THREE.InstancedMesh(shape,new THREE.MeshStandardMaterial({roughness:1}),count);
    for (let i=0; i<count; i++) {
      const [x,y,z,w,h,color] = place(i);
      pose.position.set(x,y,z);
      pose.scale.set(w,h,w);
      pose.rotation.y=random()*6.28;
      pose.updateMatrix();
      batch.setMatrixAt(i,pose.matrix);
      batch.setColorAt(i,new THREE.Color(color));
    }
    scene.add(batch);
    return batch;
  }
  const firs = Array.from({length:320},()=>{
    const a=random()*6.28, r=56+random()*26, x=r*cos(a), z=r*sin(a);
    return {x,z,y:elevation(x,z),h:2+random()*5,shade:random()<.5};
  });
  grove(new THREE.ConeGeometry(1,1,8),firs.length*3,i=>{
    const {x,z,y,h,shade}=firs[Math.floor(i/3)], tier=i%3;
    const tones=shade?["#285e51","#367862","#50856b"]:["#387555","#518c5b","#709f61"];
    return [x,y+h*(.19+tier*.25),z,h*(.31-tier*.061),h*.63,tones[tier]];
  });
  const meadow=grove(new THREE.ConeGeometry(1,1,3),constrained?4500:12000,()=>{
    const x=random()*68-34,z=random()*68-34,h=path(x,z)<1.6 || land(x,z)<0 ? .001 : .04+random()*.13;
    return [x,land(x,z)+h*.45,z,.038,h,random()<.5?"#639839":"#c7df70"];
  });
  ground.userData.meadow = meadow;
  const wind = ground.userData.wind = {value:0};
  meadow.material.onBeforeCompile = shader => {
    shader.uniforms.breeze = wind;
    shader.vertexShader = "uniform float breeze;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      if(position.y > 0.0 && breeze > 0.0) {
        transformed.x += .85*sin(instanceMatrix[3].x*.6 + instanceMatrix[3].z*.27 + breeze*2.3);
      }`);
  };
  return ground;
}
