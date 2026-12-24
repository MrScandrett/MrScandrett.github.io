// Seeded brilliant cuts. Run with node scripts/build/build-diamond.mjs.
import { createCanvas } from '@napi-rs/canvas';
import sharp from 'sharp';

const canvas = createCanvas(2400, 1600);
const ctx = canvas.getContext('2d');
let seed = 103;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const silver = ['#0b1120','#283142','#59616a','#959da6','#bcc6cf','#dce4ed','#f1ffff','#ffffff','#ffffff'];
function cut(a,b,c) {
  const g = ctx.createLinearGradient(...a,...c);
  const tone = Math.floor(random()*silver.length);
  g.addColorStop(0,silver[tone]);
  g.addColorStop(1,silver[random()<.56 ? tone : Math.floor(random()*silver.length)]);
  if (random()<.042) {
    const hue = random()*360;
    for (let i=0;i<5;i++) g.addColorStop(.05*i+.02,'hsl('+((hue+i*48)%360)+',95%,77%)');
  }
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.lineTo(...c);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = .7;
  ctx.strokeStyle = '#ffffff85';
  ctx.stroke();
}

// Stagger concentric rings inside each square. The outer vertices land on
// the same grid as the next cut, keeping the reflection field continuous.
ctx.fillStyle = '#c7cfd8';
ctx.fillRect(0,0,canvas.width,canvas.height);
const radius = 200;
for (let y=radius; y<canvas.height; y+=2*radius) {
  for (let x=radius; x<canvas.width; x+=2*radius) {
    const ring = (r,shift) => Array.from({length:16},(_,i)=>{
      const angle = (i+shift)*Math.PI/8;
      const u = Math.cos(angle), v = Math.sin(angle);
      const length = radius*r/Math.max(Math.abs(u),Math.abs(v));
      return [x+u*length,y+v*length];
    });
    const rings = [ring(.39,.5),ring(.72,0),ring(.85,.5),ring(1,0)];
    for (let i=0;i<16;i++) {
      const j=(i+1)%16;
      cut([x,y],rings[0][i],rings[0][j]);
      for (let k=1;k<rings.length;k++) {
        const inner=rings[k-1], outer=rings[k];
        const pivot = k%2 ? j : i;
        cut(inner[i],inner[j],outer[pivot]);
        cut(outer[i],outer[j],inner[pivot===i ? j : i]);
      }
    }
  }
}
const path = 'assets/images/theme-patterns/';
const gem = sharp(canvas.toBuffer('image/png')).removeAlpha();
await gem.clone().webp({quality:92}).toFile(path+'diamond.webp');
const pale = await gem.resize(960).png().toBuffer();
await sharp(pale).ensureAlpha(.2).webp({quality:80}).toFile(path+'diamond-facets.webp');
