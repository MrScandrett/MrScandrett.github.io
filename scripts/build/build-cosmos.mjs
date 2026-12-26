// Run from repo root with node scripts/build/build-cosmos.mjs. Credits in solar-system/README.md.
import sharp from 'sharp';
const base = 'assets/textures/solar-system/';
async function map(file) {
  const {data,info:{width,height}} = await sharp(base+file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  return (u,v,c) => data[4*(Math.floor(v*height)*width+Math.floor(u*width))+c];
}
const rings = await map('saturn-rings.png');
const clouds = await map('earth-clouds-1k.webp');
for (const name of ['saturn','earth','jupiter','mars','moon']) {
  const surface = await map((({earth:'earth-day-1k',moon:'moon-512'})[name] || name+'-1k')+'.webp');
  const sat = name==='saturn', earth = name==='earth';
  const r = name==='moon'?96:480, width = sat?2304:2*r, height = 2*r;
  const ringLayer = sat && Buffer.alloc(width*height*4);
  const pixels = Buffer.alloc(width*height*4);
  // Orthographic sphere tilted toward the viewer. Positive z faces camera.
  const tilt = sat?.32:.12, cos = Math.cos(tilt), sin = Math.sin(tilt);
  const lx=-.81, ly=-.39, lz=Math.sqrt(1-lx*lx-ly*ly);
  for(let j=0;j<height;j++) for(let i=0;i<width;i++){
    const x=(i+.5-width/2)/r, y=(j+.5-r)/r, z2=1-x*x-y*y;
    const p=4*(j*width+i), rz=y*cos/sin, radius=Math.hypot(x,y/sin);
    if(z2>=0){
      const z=Math.sqrt(z2), lat=y*cos-z*sin;
      const u=(1.5+Math.atan2(x,y*sin+z*cos)/(2*Math.PI))%1;
      const v=.5+Math.asin(lat)/Math.PI;
      const sun=Math.max(0,x*lx+y*ly+z*lz);
      let light=.075+1.22*Math.sqrt(sun);
      if(sat && lat>0){
        const d=lat/(lz*sin-ly*cos), hit=Math.hypot(x+d*lx,(y+d*ly)/sin);
        if(hit>=1.171 && hit<2.331) light*=1-.8*rings((hit-1.171)/1.16,0,3)/255;
      }
      const cloud=earth?clouds(u,v,0)/255:0;
      const rim=Math.pow(1-z,4)*Math.sqrt(sun);
      for(let c=0;c<3;c++){
        const color=surface(u,v,c)*(1-cloud)+255*cloud;
        pixels[p+c]=Math.min(255,color*light+[3,5,13][c]+rim*(earth?[75,195,255][c]:32));
      }
      pixels[p+3]=255;
    }
    if(sat && radius>=1.171 && radius<2.331 && (z2<0 || rz>0)){
      const u=(radius-1.171)/1.16;
      const dot=x*lx+y*ly+rz*lz;
      const shadow=dot<0 && radius*radius-dot*dot<1;
      const alpha=rings(u,0,3);
      const blend=z2>=0?alpha/255:1;
      for(let c=0;c<3;c++) pixels[p+c]=pixels[p+c]*(1-blend)+blend*Math.min(255,rings(u,0,c)*(shadow?.19:1.35));
      if(z2<0) pixels[p+3]=alpha;
      for(let c=0;c<3;c++) ringLayer[p+c]=Math.min(255,rings(u,0,c)*(shadow?.19:1.35));
      ringLayer[p+3]=alpha;
    }
  }
  if(sat) await sharp(ringLayer,{raw:{width,height,channels:4}}).resize(width/2)
    .webp({quality:88}).toFile(base+'orbit-rings.webp');
  await sharp(pixels,{raw:{width,height,channels:4}}).resize(width/2).webp({quality:91}).toFile(base+'orbit-'+name+'.webp');
}

// Soft edge for additive blending against the all-sky panorama.
const size = 768;
const dust = await sharp('assets/images/orion-nebula-hubble.jpg')
  .resize(size,size).removeAlpha().raw().toBuffer();
for(let y=0;y<size;y++) for(let x=0;x<size;x++){
  const radius = Math.hypot(2*x/size-1,2*y/size-1);
  const weight = Math.max(0,1-radius*radius)**2;
  for(let c=0;c<3;c++) dust[(y*size+x)*3+c] *= weight;
}
await sharp(dust,{raw:{width:size,height:size,channels:3}})
  .webp({quality:85}).toFile(base+'orbit-orion.webp');

// Feather telescope image boundaries for screen blending without rectangular seams.
for (const [name,path,width] of [
  ['andromeda','roman-space-telescope/andromeda-spitzer.jpg',768],
  ['deep-field','universe-expansion/hubble-ultra-deep-field.jpg',640]
]) {
  const {data,info:{height}} = await sharp('assets/images/lessons/'+path)
    .resize(width).removeAlpha().raw().toBuffer({resolveWithObject:true});
  for(let y=0;y<height;y++) for(let x=0;x<width;x++){
    const edge=Math.min(x/width,1-x/width,y/height,1-y/height);
    const weight=Math.sin(Math.min(1,edge*5)*Math.PI/2)**2;
    for(let c=0;c<3;c++) data[(y*width+x)*3+c]*=weight;
  }
  await sharp(data,{raw:{width,height,channels:3}}).webp({quality:87})
    .toFile(base+'orbit-'+name+'.webp');
}

// Trace the antennae and dish of the NASA/JPL artist's concept in source coordinates.
const matte = Buffer.from(`<svg width="720" height="596" viewBox="0 0 240 199">
  <g fill="white">
    <ellipse cx="89" cy="78.5" rx="10.6" ry="24.6"/>
    <path d="M52 41L58 39 76 47 84 62 81 96 79 111 74 111 71 93 54 87 54 79 57 65 77 69 74 56 62 50 57 56Z"/>
    <path stroke="white" stroke-width="2.6" d="M95 94L197 152 M97 79L103 79"/>
    <path stroke="white" stroke-width=".85" d="M73 93L31 159 M68 92L50 127"/>
  </g></svg>`);
await sharp('assets/images/pale-blue-dot/voyager-spacecraft.webp')
  .resize(720,596,{fit:'fill'}).composite([{input:matte,blend:'dest-in'}])
  .webp({quality:93}).toFile(base+'orbit-voyager.webp');
