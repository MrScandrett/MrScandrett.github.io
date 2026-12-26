// Run from the repo root with node scripts/bake/bake-theme-material.mjs.
// Periodic material fields keep the relief and its lighting continuous at tile edges.
import sharp from 'sharp';

const size = 1536, count = size * size;
let seed = 713;
const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);
const wrap = (x, n) => (x % n + n) % n;
const index = (x,y) => wrap(y,size)*size + wrap(x,size);
const field = () => new Float32Array(count);
const material = {height: field(), roughness: field(), albedo: new Float32Array(count*3)};

function noise(n) {
  const grid = Float32Array.from({length:n*n}, () => random()*2-1);
  const at = (x,y) => grid[wrap(y,n)*n+wrap(x,n)];
  return (x,y) => {
    x *= n/size;
    y *= n/size;
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x-i), v = smooth(y-j);
    return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v;
  };
}

function cobblestone({height, roughness, albedo}) {
  const [cloud,warp,vein,chip,pit,grain] = [6,14,39,95,245,660].map(noise);
  // Vary course height, joint alignment, stone width, face tilt and mineral tint.
  const rows = [0,146,331,450,590,806,936,1100,1280,1395,size];
  const stones = [];
  for(let j=0;j<rows.length-1;j++){
    const h = rows[j+1]-rows[j], n = 5+Math.floor(random()*4), w = size/n;
    const offset = random()*w;
    const edges = Array.from({length:n},(_,k)=>offset+w*(k+0.48*(random()-.5)));
    edges.push(edges[0]+size);
    for(let k=0;k<n;k++){
      const x = wrap((edges[k]+edges[k+1])/2,size), y = rows[j]+h/2;
      stones.push({x,y,a:(edges[k+1]-edges[k])/2,b:h/2,r:12+random()*29,
        tone:122+random()*61,warm:random()*21-8,tilt:random()*8-4,
        lift:12+random()*9,slope:random()-.5,fissure:random()<.28});
    }
  }
  for(let y=0;y<size;y++){
    const nearby = stones.filter(s=>Math.abs(wrap(y-s.y+size/2,size)-size/2)<s.b+65);
    for(let x=0;x<size;x++){
      const i = y*size+x, c = cloud(x,y), w = warp(x,y), v = vein(x,y);
      const p = pit(x,y), g = grain(x,y), t = chip(x,y), grit = random()-.5;
      const X = x+19*w+6*v+2*t, Y = y+23*c+10*warp(y,x)+4*vein(y,x)+2*chip(y,x);
      let best = -Infinity, stone, dx, dy;
      for(const s of nearby){
        const a = wrap(X-s.x+size/2,size)-size/2;
        const b = wrap(Y-s.y+size/2,size)-size/2;
        const u = Math.abs(a)-s.a+s.r, z = Math.abs(b)-s.b+s.r;
        const d = s.r-Math.min(0,Math.max(u,z))-Math.sqrt(Math.max(0,u)**2+Math.max(0,z)**2);
        if(d>best){ best=d; stone=s; dx=a; dy=b; }
      }
      const s = stone, d = best-3+3*t+1.6*p+g-9*Math.max(0,v+t-.88);
      const face = smooth(clamp(d/7)), bevel = Math.sqrt(1-(1-clamp(d/22))**2);
      const crack = s.fissure ? clamp(1-Math.abs(dx+s.slope*dy+14*v+6*t+2*p)/2.3)*clamp(.65+dy/s.b) : 0;
      const holes = Math.max(0,p+g*.6-.65);
      const moss = clamp((c-w*.7+t*.34+p*.25-.46)*2)*clamp(1-d/24);
      const salt = clamp((v+p*.3+g*.2-.69)*3);
      height[i] = bevel*(s.lift+s.tilt*dx/s.a+3*w+2*v)+t+.84*p+.42*g+.44*grit-3*crack-2*holes;
      roughness[i] = .95-.23*face+.06*p;
      const tone = 105+(s.tone-105)*face+13*w+9*v+7*t+10*p+10*g+18*grit+23*salt-35*crack-27*holes-36*moss;
      albedo[i*3] = tone+s.warm*face+3;
      albedo[i*3+1] = tone+11*moss;
      albedo[i*3+2] = tone-s.warm*face-4-22*moss;
    }
  }
}

// Central differences for normals, horizon samples for occlusion and sunlight.
function bake({height,roughness,albedo}) {
  const rgb = Buffer.alloc(count*3);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i = index(x,y), h = height[i];
    const nx = (height[index(x-2,y)]-height[index(x+2,y)])/4;
    const ny = (height[index(x,y-2)]-height[index(x,y+2)])/4;
    const light = Math.max(0,(.68-.49*nx-.54*ny)/Math.hypot(nx,ny,1));
    let occlusion = 0, shadow = 0;
    for(const r of [4,10,18]){
      const avg = (height[index(x-r,y)]+height[index(x+r,y)]+height[index(x,y-r)]+height[index(x,y+r)])/4;
      occlusion = Math.max(occlusion,clamp((avg-h)/(r+4)));
      shadow = Math.max(shadow,clamp((height[index(x-r,y-r)]-h-r*.87)/6));
    }
    const sun = light*(1-shadow);
    const glint = (1-roughness[i])*95*sun**8;
    for(let k=0;k<3;k++){
      const value = albedo[3*i+k]*(.54+.025*k+sun*(.76-.05*k))*(1-.48*occlusion)+glint;
      rgb[i*3+k] = Math.round(255*clamp(value/255));
    }
  }
  return sharp(rgb,{raw:{width:size,height:size,channels:3}});
}

// A stretched, warped cellular field splits the trunk into overlapping scales.
// The gap between the two nearest seeds controls the depth of each fissure.
function bark({height, roughness, albedo}) {
  const [bend, drift, curl, split, flake, pore, dust] = [4,11,26,57,104,245,650].map(noise);
  const cols = 21, rows = 6;
  const cells = Array.from({length:cols*rows}, () => ({
    x:random(), y:random(), lift:random()*7, tint:random()*24-12
  }));
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const i=y*size+x;
    const a=bend(x,y), b=drift(x,y), c=curl(x,y), d=split(x,y);
    const p=pore(x,y), f=flake(x,y), g=dust(x,y), grit=random()-.5;
    const u=x+43*a+18*b+8*c+3*d+1.6*f+p;
    const v=y+31*drift(y,x)+14*c+6*d+3*f;
    const X=u*cols/size, Y=v*rows/size;
    let first=Infinity, second=Infinity, cell;
    for(let j=Math.floor(Y)-2;j<=Math.floor(Y)+2;j++){
      for(let k=Math.floor(X)-2;k<=Math.floor(X)+2;k++){
        const s=cells[wrap(j,rows)*cols+wrap(k,cols)];
        const dist=(X-k-s.x)**2+(Y-j-s.y)**2;
        if(dist<first){ second=first; first=dist; cell=s; }
        else if(dist<second) second=dist;
      }
    }
    const gap=Math.sqrt(second)-Math.sqrt(first);
    const plate=1-Math.exp(-Math.max(0,gap-.016)*7);
    const grain=split(u*3,v)+.48*flake(u*4,v)+.25*pore(u*3,v);
    const seam=clamp(1-Math.abs(curl(u*3,v)+.18*grain)*6)*clamp(.53+d+b);
    const peel=clamp(3*(grain+.42*d-.56));
    const lichen=clamp(5*(a*.46+b*.42+c*.28+f*.19+p*.23+g*.16-.69))*plate;
    height[i]=plate*(11+cell.lift+3*b+2*c+2*d+grain*2-4*seam+1.4*peel)
      +f+.68*p+.44*g+.42*grit+lichen;
    roughness[i]=.95-.24*peel+.04*p;
    const tone=27+plate*(60+cell.tint+12*a+9*c+7*d+11*grain-24*seam)
      +7*f+8*p+10*g+13*grit;
    albedo[3*i]=tone+23*peel+27*lichen;
    albedo[3*i+1]=tone*.78+8*peel+59*lichen;
    albedo[3*i+2]=tone*.59+5-4*peel+39*lichen;
  }
}

const theme = process.argv[2] || 'cobblestone';
if (theme === 'bark') bark(material);
else if (theme === 'cobblestone') cobblestone(material);
else throw new Error('Choose bark or cobblestone');
await bake(material).resize(1024).webp({quality:80}).toFile(`assets/images/theme-patterns/${theme}.webp`);
