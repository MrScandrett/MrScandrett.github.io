import {worldNames,routeDistance,terrainNoise} from './world-layout.mjs';
// Color the edited slopes and anchor vegetation to the same height samples.
export function dressLandscape(T, surface, mesh, base) {
  const large=Object.hasOwn(worldNames,base);
  const layout=base;
  if(large) base=base.slice(6);
  if (!['alpine', 'coast', 'forest'].includes(base)) return;
  const ground = surface.geometry;
  const { position, normal } = ground.attributes;
  const sea = base === 'forest' ? .15 : .17;
  const wet = base !== 'alpine';
  const grass = new T.Color(base === 'forest' ? '#81a943' : '#778044');
  const rock = new T.Color('#81796b'), sand = new T.Color('#d7bd88');
  const color = new T.Color(), colors = [], foliage = [], foliageColors = [];
  const snow = new T.Color('#e5edf0'), moss = new T.Color('#495e32');
  const deep = new T.Color('#235677'), shallow = new T.Color('#79b9aa');
  const dirt=new T.Color('#b39b72');
  const trunk = new T.CylinderGeometry(.011,.017,.17,5).toNonIndexed();
  const crown = new T.ConeGeometry(.085,.24,7).toNonIndexed();
  const broadleaf = new T.IcosahedronGeometry(.11,0);
  function plant(part, x, y, z, scale, tint) {
    color.set(tint);
    const vertices = part.attributes.position;
    for (let j=0; j<vertices.count; j++) {
      foliage.push(x+scale*vertices.getX(j), y+scale*vertices.getY(j), z+scale*vertices.getZ(j));
      foliageColors.push(color.r,color.g,color.b);
    }
  }
  for (let i=0; i<position.count; i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    const slope=1-normal.getY(i);
    const grain=Math.sin(43*x+18*z)*Math.cos(31*z-17*x);
    color.copy(grass).lerp(rock,T.MathUtils.clamp(3*slope+.22*y+.12*grain,0,1));
    const patch = terrainNoise(1.6*x,1.6*z);
    color.lerp(moss, .32*patch*(1-slope));
    if (base === 'alpine') {
      const snowline = (large ? 2.1 : .91) + .23*(patch-.5);
      color.lerp(snow,T.MathUtils.clamp((y-snowline)*(large ? 2 : 6)-2.8*slope,0,1));
    }
    if (wet) color.lerp(sand,T.MathUtils.clamp((sea+.12-y)*9,0,1));
    color.multiplyScalar(.96+.11*grain);
    const path=large ? routeDistance(layout,x,z) : Infinity;
    if(path<.27 && (!wet || y>sea+.04)) color.lerp(dirt,.85*(1-path/.27));
    colors.push(color.r,color.g,color.b);
    const hash=Math.sin(i*127.1+9.2)*43758.5453;
    const chance=hash-Math.floor(hash);
    const grove=large ? (.34+.23*Math.sin(.93*x+.4*z)+.21*Math.cos(1.2*z)) : 1;
    const density=(base==='forest' ? .053 : .015)*grove;
    if (chance>=density || slope>.25 || y<sea+.13 || y>(large?2.3:.88) || path<.36 || Math.max(Math.abs(x),Math.abs(z))>(large?7.91:1.91)) continue;
    const size=.65+.5*chance/density;
    plant(trunk,x,y+.075*size,z,size,'#675038');
    if (base==='forest' && i%3===0) {
      plant(broadleaf,x,y+.20*size,z,size,i%2?'#aa7736':'#7b973e');
    } else {
      plant(crown,x,y+.20*size,z,size,'#376344');
      plant(crown,x,y+.29*size,z,size*.74,'#467952');
    }
  }
  for (const part of [trunk,crown,broadleaf]) part.dispose();
  ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  surface.material.color.set('#ffffff');
  surface.material.vertexColors=true;
  if (foliage.length) {
    const trees=new T.BufferGeometry();
    trees.setAttribute('position',new T.Float32BufferAttribute(foliage,3));
    trees.setAttribute('color',new T.Float32BufferAttribute(foliageColors,3));
    trees.computeVertexNormals();
    mesh(trees,0,0,0,'#ffffff').material.vertexColors=true;
  }
  if (wet) {
    const span = ground.parameters.width;
    const divisions = ground.parameters.widthSegments;
    const waterGeometry = new T.PlaneGeometry(span,span,divisions,divisions);
    const shades = new Float32Array(position.count*3);
    for (let i=0; i<position.count; i++) {
      const depth = Math.max(0,sea-position.getY(i));
      color.copy(shallow).lerp(deep,1-Math.exp(-3.6*depth));
      color.toArray(shades,3*i);
    }
    waterGeometry.setAttribute('color',new T.BufferAttribute(shades,3));
    const water=mesh(waterGeometry,0,sea,0,'#ffffff');
    water.material.vertexColors=true;
    water.rotation.x=-Math.PI/2;
    water.material.roughness=.32;
  }
}
