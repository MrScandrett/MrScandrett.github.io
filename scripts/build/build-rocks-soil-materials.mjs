/**
 * Rebuild the illustrated geological material swatches for Rocks & Soil.
 * These are deterministic procedural diagrams, not photographs or specimens.
 * Run: node scripts/build/build-rocks-soil-materials.mjs
 */
import { createCanvas } from '@napi-rs/canvas';
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const out = new URL('../../assets/images/lessons/rocks-and-soil/materials/', import.meta.url);
await mkdir(out, { recursive: true });
const W = 480, H = 288;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
function hash(x, y, salt) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1597334677) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, seed) {
  const ix = Math.floor(x), iy = Math.floor(y), a = smooth(x - ix), b = smooth(y - iy);
  return mix(mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), a),
    mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), a), b);
}
function rng(seed) {
  let i = 0;
  return () => hash(i++, seed, 109);
}
// Voronoi grain interiors and their seam depth; used for sand and crystalline rock.
function cell(x, y, size, seed) {
  const X = x / size, Y = y / size, i = Math.floor(X), j = Math.floor(Y);
  let first = Infinity, second = Infinity, color = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const a = i + dx, b = j + dy;
    const px = a + hash(a, b, seed), py = b + hash(a, b, seed + 1);
    const d = (X - px) ** 2 + (Y - py) ** 2;
    if (d < first) { second = first; first = d; color = hash(a, b, seed + 2); }
    else if (d < second) second = d;
  }
  return [color, Math.sqrt(second) - Math.sqrt(first)];
}

const specs = {
  'organic': { base:[62,43,29], seed:11, rough:90, grain:7, clasts:0, leaves:100, roots:11 },
  'topsoil': { base:[90,65,43], seed:22, rough:95, grain:8, clasts:0, roots:17 },
  'leached': { base:[172,155,128], seed:33, rough:60, grain:4, clasts:0, roots:4 },
  'subsoil': { base:[132,76,47], seed:44, rough:75, grain:12, clasts:18, roots:5 },
  'parent': { base:[126,112,91], seed:55, rough:65, grain:8, clasts:56 },
  'bedrock': { base:[106,108,105], seed:66, rough:58, grain:4, joints:true },
  'sand': { base:[185,147,94], seed:73, rough:46, grain:10, sand:true },
  'silt': { base:[150,124,91], seed:84, rough:38, grain:3 },
  'clay': { base:[145,82,53], seed:95, rough:54, grain:2, joints:true },
  'granite': { base:[153,145,136], seed:101, rough:45, grain:12, crystal:true },
  'limestone': { base:[181,177,159], seed:112, rough:53, grain:3, strata:true },
  'basalt': { base:[66,70,65], seed:123, rough:48, grain:4, vesicles:17 },
  'sandstone': { base:[161,111,65], seed:134, rough:56, grain:4, strata:true }
};

function polygon(ctx, x, y, rx, ry, random, fill, stroke) {
  const n = 5 + Math.floor(random() * 4);
  ctx.beginPath();
  for(let i=0;i<n;i++){
    const theta = i / n * Math.PI * 2 + random()*.27;
    const f = .62 + random()*.4;
    const px = x + Math.cos(theta)*rx*f, py = y + Math.sin(theta)*ry*f;
    if(!i) ctx.moveTo(px,py); else ctx.lineTo(px,py);
  }
  ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}
}

function drawMaterial(spec) {
  const c = createCanvas(W,H), ctx = c.getContext('2d');
  const img = ctx.createImageData(W,H), p = img.data;
  const {base, seed, rough, grain} = spec;
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const broad = noise(x/65,y/44,seed)-.5;
    const medium = noise(x/15,y/13,seed+7)-.5;
    const micro = noise(x/grain,y/grain,seed+14)-.5;
    const dust = hash(x,y,seed+19)-.5;
    // Multiscale color and shallow relief from directional differences.
    let n = broad*rough*.65 + medium*rough*.82 + micro*rough*.7 + dust*rough*.43;
    n += (noise((x+1.7)/grain,(y+1)/grain,seed+14)-noise(x/grain,y/grain,seed+14))*18;
    let rgb=base;
    if(spec.crystal || spec.sand){
      const [k,seam]=cell(x,y,grain,seed+37);
      if(spec.crystal) rgb = k < .17 ? [58,56,52] : k < .44 ? [208,201,181] : k < .74 ? [159,139,125] : [178,177,168];
      else rgb = [mix(155,217,k),mix(111,177,k),mix(66,126,k)];
      n += clamp(seam*82,0,14)-11 + (k-.5)*20;
    }
    if(spec.strata) {
      const wave = Math.sin(x*.022+seed)*2.6 + noise(x/90, y/90,seed+31)*8;
      n += Math.sin((y+wave)*.13)*9 + Math.sin((y+wave)*.43)*5;
    }
    // Light is incident from upper left; colors are illustrative rather than diagnostic.
    const i = (y*W+x)*4;
    for(let j=0;j<3;j++) p[i+j]=clamp(rgb[j]+n,0,255);
    p[i+3]=255;
  }
  ctx.putImageData(img,0,0);
  const random = rng(seed);
  if (spec.clasts) {
    for(let i=0;i<spec.clasts;i++){
      const x=random()*W,y=random()*H;
      const size = (spec===specs.parent?7:4) + random()*(spec===specs.parent?36:12);
      const lab = 85 + Math.round(random()*70);
      const g=ctx.createLinearGradient(x-size,y-size,x+size,y+size);
      g.addColorStop(0,`rgb(${lab+26},${lab+20},${lab+10})`);
      g.addColorStop(.42,`rgb(${lab},${lab-4},${lab-12})`);
      g.addColorStop(1,`rgb(${lab-34},${lab-35},${lab-37})`);
      ctx.lineWidth=1.2;
      polygon(ctx,x,y,size,size*(.42+random()*.55),random,g,'#241e185c');
    }
  }
  if(spec.leaves){
    for(let i=0;i<spec.leaves;i++){
      const x=random()*W,y=random()*H,len=5+random()*28;
      ctx.save();ctx.translate(x,y);ctx.rotate(random()*Math.PI*2);
      ctx.beginPath();ctx.moveTo(-len/2,0);ctx.quadraticCurveTo(0,-len*.4,len/2,0);ctx.quadraticCurveTo(0,len*.3,-len/2,0);
      ctx.fillStyle=['#7f512b','#443023','#a17c42','#5f432b'][Math.floor(random()*4)];ctx.fill();
      ctx.strokeStyle='#c6a57a55';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(-len/2,0);ctx.lineTo(len/2,0);ctx.stroke();ctx.restore();
    }
  }
  if(spec.roots){
    for(let i=0;i<spec.roots;i++){
      let x=random()*W,y=-8;
      const len=30+random()*(H-25),a=1+random()*2;
      ctx.strokeStyle=i%3===0?'#806346':'#c1a17b'; ctx.lineWidth=a;
      ctx.beginPath();ctx.moveTo(x,y);
      while(y<len){x+=(random()-.47)*18;y+=5+random()*12;ctx.lineTo(x,y);}
      ctx.stroke();
    }
  }
  if(spec.joints){
    const count=spec===specs.bedrock?8:17;
    for(let i=0;i<count;i++){
      let x=random()*W,y=-15+random()*H*.4;
      const length=70+random()*180, dir=(random()-.5)*35;
      ctx.lineWidth=spec===specs.bedrock?2.3:1.25;
      ctx.strokeStyle=spec===specs.bedrock?'#242724cc':'#64351faa';
      ctx.beginPath();ctx.moveTo(x,y);
      for(let step=0;step<length/15;step++){x+=dir+(random()-.5)*18;y+=12+random()*6;ctx.lineTo(x,y);}
      ctx.stroke();
    }
  }
  if(spec.vesicles){
    for(let i=0;i<spec.vesicles;i++){
      const x=random()*W,y=random()*H,r=2+random()*7;
      const g=ctx.createRadialGradient(x+r*.3,y+r*.3,1,x,y,r);
      g.addColorStop(0,'#1c211f');g.addColorStop(.72,'#343a35');g.addColorStop(1,'#89908366');
      ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,r,r*.7,random()*Math.PI,0,Math.PI*2);ctx.fill();
    }
  }
  return c;
}

await Promise.all(Object.entries(specs).map(async ([name,spec])=>{
  const c=drawMaterial(spec);
  await sharp(c.toBuffer('image/png')).webp({quality:86}).toFile(fileURLToPath(new URL(name+'.webp',out)));
}));
console.log('Generated '+Object.keys(specs).length+' deterministic geological material illustrations.');
