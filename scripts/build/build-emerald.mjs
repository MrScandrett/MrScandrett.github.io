// One continuous cut surface. Run with node scripts/build/build-emerald.mjs.
import { createCanvas } from '@napi-rs/canvas';
import sharp from 'sharp';

const width = 2400, height = 1600;
const canvas = createCanvas(width, height);
const ctx = canvas.getContext('2d');
let seed = 3917;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}

// Cleave a convex face along an oblique plane, sharing the intersection
// points between both halves so the facets meet without grout.
function cleave(points, depth, buried) {
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  const w = Math.max(...xs)-x, h = Math.max(...ys)-y;
  if (depth && w*h > (buried ? 8000 : 23000)*(1+random()*2)) {
    const angle = (w > h ? 0 : Math.PI/2) + (random()-.5)*1.85;
    const a = Math.cos(angle), b = Math.sin(angle);
    const distances = points.map(([u,v]) => a*u+b*v);
    const min = Math.min(...distances);
    const cut = min + (.23+random()*.54)*(Math.max(...distances)-min);
    const halves = [[],[]];
    points.forEach(([u,v],i) => {
      const j = (i+1)%points.length;
      const d = distances[i]-cut, e = distances[j]-cut;
      halves[Number(d>0)].push(points[i]);
      if (d*e < 0) {
        const f = d/(d-e);
        const hit = [u+(points[j][0]-u)*f, v+(points[j][1]-v)*f];
        halves.forEach(part => part.push(hit));
      }
    });
    halves.forEach(part => cleave(part,depth-1,buried));
    return;
  }
  const colors = ['#001f17','#003b24','#005932','#008547','#039f45','#29c961','#72ef8c','#edffdd'];
  const index = Math.floor(random()*6);
  const light = ctx.createLinearGradient(x,y+h*random(),x+w,y+h*random());
  light.addColorStop(0,colors[index]);
  light.addColorStop(1,colors[random()<.09 ? 7 : Math.floor(random()*7)]);
  ctx.beginPath();
  points.forEach(([u,v]) => ctx.lineTo(u,v));
  ctx.closePath();
  ctx.fillStyle = light;
  ctx.fill();
  ctx.strokeStyle = random()<.32 ? '#e4ffcc88' : '#00331e55';
  ctx.lineWidth = .4+random()*1.7;
  ctx.stroke();
}
const outline = [[0,0],[width,0],[width,height],[0,height]];
cleave(outline,14,false);
ctx.globalAlpha = .34;
cleave(outline,15,true);
ctx.globalAlpha = 1;

// Mineral clouds, fine fractures and dark inclusions beneath the polish.
const image = ctx.getImageData(0,0,width,height);
const data = image.data;
const noise = new Float32Array(width*height);
for (let step=512; step>=2; step/=2) {
  const stride = Math.ceil(width/step)+1;
  const field = Float32Array.from({length:stride*(Math.ceil(height/step)+1)},()=>random()-.5);
  for (let y=0; y<height; y++) {
    const fy = y%step/step;
    for (let x=0; x<width; x++) {
      const fx = x%step/step, i = Math.floor(y/step)*stride+Math.floor(x/step);
      noise[y*width+x] += ((field[i]*(1-fx)+field[i+1]*fx)*(1-fy)
        +(field[i+stride]*(1-fx)+field[i+stride+1]*fx)*fy)*step**.18;
    }
  }
}
for (let i=0; i<noise.length; i++) {
  const n = noise[i];
  const light = 1+n*.23+(random()-.5)*.12;
  const mist = Math.max(0, n-1.25)*35 + (Math.abs(n+.6)<.028 ? 27 : 0);
  for (let c=0;c<3;c++) data[i*4+c] = data[i*4+c]*light + mist;
}
ctx.putImageData(image,0,0);
for (let i=0; i<4200; i++) {
  const x=random()*width, y=random()*height, r=.4+random()**8*6;
  ctx.fillStyle = random()<.6 ? '#001f18aa' : '#efffdc88';
  ctx.beginPath();
  ctx.ellipse(x,y,r,r*.45,random()*3,0,Math.PI*2);
  ctx.fill();
}
const path = 'assets/images/theme-patterns/';
const gem = sharp(canvas.toBuffer('image/png')).removeAlpha();
await gem.clone().webp({quality:88}).toFile(path+'emerald.webp');
const pale = await gem.resize(960).png().toBuffer();
await sharp(pale).ensureAlpha(.18).webp({quality:74}).toFile(path+'emerald-facets.webp');
