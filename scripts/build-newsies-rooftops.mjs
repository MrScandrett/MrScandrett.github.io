// Generate the Newsies rooftop drop: original scenic drawing (CC0-1.0),
// with a public-domain Underwood & Underwood stereograph in the distance.
// Run from the repo root with node scripts/build-newsies-rooftops.mjs.
import { createCanvas, loadImage } from '@napi-rs/canvas';
import sharp from 'sharp';
import { noise } from '../assets/js/lessons/projection-mapper/scenes.mjs';

const W = 1024, H = 576, scale = 2;
const canvas = createCanvas(W*scale,H*scale), c = canvas.getContext('2d');
c.scale(scale,scale);
let seed = 1899;
const random = () => (seed = seed*16807 % 2147483647) / 2147483647;
const rect = (x,y,w,h,color) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
function polygon(points, color) {
  c.beginPath(); points.forEach(([x,y],i)=> i ? c.lineTo(x,y) : c.moveTo(x,y)); c.closePath(); c.fillStyle=color; c.fill();
}
function line(x,y,endX,endY,color,width=1) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(endX,endY); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
function wash(x,y,endX,endY,stops) {
  const g=c.createLinearGradient(x,y,endX,endY);
  stops.forEach(([s,color])=>g.addColorStop(s,color));
  return g;
}
rect(0,0,W,H,wash(0,0,110,400,[[0,'#535b7a'],[0.32,'#a48c98'],[0.62,'#ecb28c'],[0.82,'#ffdda3'],[1,'#be9387']]));
const sun=c.createRadialGradient(704,244,0,704,244,280);
sun.addColorStop(0,'#ffe9b8e8');sun.addColorStop(0.5,'#ffd09f72');sun.addColorStop(1,'#ffbe9100');
rect(0,0,W,H,sun);

// The left-eye photograph gives the perspective, cable lines and actual
// waterfront skyline. Remove the pale paper sky to admit the dawn wash.
const photo=await loadImage('assets/images/american-history/brooklyn-bridge-large.webp');
const plate=createCanvas(423,368), pc=plate.getContext('2d');
pc.drawImage(photo,73,43,423,368,0,0,423,368);
const ink=pc.getImageData(0,0,423,368);
for(let y=0;y<368;y++)for(let x=0;x<423;x++){
  const i=(y*423+x)*4, value=ink.data[i];
  const density=Math.max(0,Math.min(1,(196-value)/128));
  ink.data[i]=84; ink.data[i+1]=66; ink.data[i+2]=78;
  ink.data[i+3]=Math.round(171*density*Math.min(1,y/12,x/48));
}
const skyGrain=createCanvas(1024,345), sc=skyGrain.getContext('2d'), cloud=sc.createImageData(1024,345);
for(let y=0;y<345;y++)for(let x=0;x<1024;x++){
  const i=(y*1024+x)*4, n=noise(x/1650+0.09*noise(x/520,y/350),y/230);
  cloud.data.set([105,93,117,Math.max(0,n-0.33)*115],i);
}
sc.putImageData(cloud,0,0);c.drawImage(skyGrain,0,0);
pc.putImageData(ink,0,0); c.drawImage(plate,472,63,563,490);

// A low skyline seen through river haze. Keep each tier progressively darker.
for(let tier=0;tier<2;tier++){
  for(let x=-20;x<W;){
    const w=14+random()*35, y=305+tier*27+random()*32;
    const col=tier?'#7d6867':'#a08a83';
    rect(x,y,w,130,col); rect(x-1,y,w+2,2,'#ad9386');
    if(random()<0.65)rect(x+w*0.32,y-5-random()*9,3+random()*4,16,col);
    for(let yy=y+7;yy<410;yy+=12)for(let xx=x+3;xx<x+w-2;xx+=8)
      rect(xx,yy,2.6,4.5,random()<0.14?'#bc9a78':'#61576363');
    x+=w+2;
  }
}
function brickwork(x,y,w,h,base,bw,bh){
  rect(x,y,w,h,base);
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  for(let row=0;row*bh<h;row++){
    for(let xx=x-(row%2)*bw/2;xx<x+w;xx+=bw){
      const light=random()<0.5;
      rect(xx+0.5,y+row*bh+0.5,bw-0.8,bh-0.8,light?'rgba(241,177,137,'+random()*0.18+')':'rgba(31,25,32,'+random()*0.24+')');
    }
  }c.restore();
}
function chimney(x,y,w,h){
  brickwork(x,y-h,w,h,'#775246',7,3.6);
  polygon([[x+w,y-h],[x+w+5,y-h-3],[x+w+5,y-3],[x+w,y]],'#4b3b3b');
  rect(x-2,y-h-2,w+4,4,'#463735');rect(x-2,y-h-3,w+4,1.3,'#c49b77');
}
function facade(x,y,w,rows,base,depth){
  const side=depth*0.65;
  polygon([[x,y],[x+depth,y-13],[x+w+depth,y-13],[x+w,y]],'#605959');
  polygon([[x+w,y],[x+w+depth,y-13],[x+w+depth,H+30],[x+w,H+30]],'#493e42');
  brickwork(x,y,w,rows*51+35,base,12,4.4);
  const cols=Math.max(2,Math.floor(w/36)), cell=w/cols;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const xx=x+cell*(col+0.23), yy=y+18+row*51, ww=cell*0.51;
    rect(xx-2,yy-3,ww+4,32,'#372e31');
    rect(xx,yy,ww,26,random()<0.13?'#dba673':wash(xx,yy,xx+ww,yy+26,[[0,'#292a32'],[1,'#68616a']]));
    rect(xx+ww/2-0.6,yy,1.2,26,'#42383b');rect(xx,yy+12,ww,1.4,'#443b3b');
    rect(xx,yy,ww,2+random()*8,'#564849');rect(xx-3,yy+27,ww+6,2.2,'#b1907a');
    polygon([[xx-3,yy-3],[xx+ww/2,yy-6],[xx+ww+3,yy-3],[xx+ww+3,yy-1],[xx-3,yy-1]],'#aa8370');
  }
  for(let i=2;i<w;i+=8){rect(x+i,y+2,3,7,'#47383a');rect(x+i,y+2,1,5,'#ad8a72');}
  rect(x-4,y-2,w+8,5,'#493c3e');rect(x-5,y-3,w+10,1.6,'#d2a882');
  line(x+w+3,y-2,x+w+depth,y-14,'#a58a78',2);
  for(let j=9;j<side;j+=9)line(x+w+j,y-j*13/depth+14,x+w+j,H,'#463b3f77');
}
function ironEscape(x,y,w,count) {
  for(let r=0;r<count;r++){
    const yy=y+r*51;
    for(let i=0;i<w;i+=5)line(x+i,yy-10,x+i,yy,'#302f31',1.1);
    line(x-1,yy-11,x+w+1,yy-11,'#343134',1.5);
    line(x-3,yy+1,x+w+3,yy+1,'#29292b',3);
    line(x,yy+4,x+8,yy+12,'#363237',1.4);
    if(r===count-1)continue;
    const left=r%2?x+4:x+w-19;
    for(const dx of [0,9])line(left+dx,yy+3,left+dx+10,yy+40,'#292a2d',1.4);
    for(let j=0;j<7;j++)line(left+j*1.4,yy+5+j*5,left+9+j*1.4,yy+5+j*5,'#292a2d',1.3);
  }
}
for(const [x,y,w,base,d] of [[-45,336,147,'#705351',22],[99,353,139,'#855f53',18],[242,325,123,'#725653',20],[367,366,120,'#8a6657',23],[493,342,127,'#82615b',18],[628,363,157,'#765956',20],[800,323,116,'#7b5b50',21],[925,341,120,'#715252',18]]){
  facade(x,y,w,5,base,d); chimney(x+w*0.68,y-3,10,18);
}
facade(-48,359,297,6,'#725043',38); ironEscape(154,413,77,4);
facade(735,409,234,5,'#805545',35); ironEscape(762,461,76,3);
chimney(891,400,22,50);
function tank(x,y){
  for(const dx of [6,48,76]){line(x+dx,y+60,x+dx-1,y+92,'#393536',4);}
  line(x+6,y+88,x+72,y+61,'#463e3c',2);line(x+6,y+61,x+73,y+88,'#463e3c',2);
  rect(x,y,82,62,wash(x,y,x+82,y,[[0,'#3f3738'],[0.38,'#685345'],[0.76,'#846a53'],[1,'#ac8968']]));
  for(let i=3;i<82;i+=4)line(x+i,y,x+i,y+61,'#352d305e',1);
  for(const yy of [7,23,41,57]){line(x,y+yy,x+82,y+yy,'#302f32',2);line(x,y+yy+1,x+82,y+yy+1,'#a1886d',0.6);}
  polygon([[x-5,y],[x+39,y-21],[x+87,y],[x+80,y+3],[x+1,y+3]],'#554b49');
  line(x+39,y-21,x+86,y,'#caa684',1.8);
  for(const dx of [-4,2])line(x+dx,y+5,x+dx,y+72,'#363237',1);
  for(let yy=10;yy<72;yy+=6)line(x-4,y+yy,x+2,y+yy,'#51413d');
}
tank(59,257);
chimney(192,353,16,38);
// Foreground roof and coping, angled into the block; leave the bridge visible.
polygon([[0,507],[185,453],[444,503],[183,576],[0,576]],'#48444a');
for(let i=0;i<9;i++)line(i*36-45,525+i*5,166+i*34,455+i*7,'#655954',1.2);
polygon([[0,501],[186,448],[447,497],[444,505],[185,458],[0,514]],'#816c61');
line(0,500,186,447,'#d6ae87',2);line(186,447,447,497,'#ad8874',1.8);
polygon([[444,505],[444,576],[183,576]],'#564449');
chimney(32,534,42,55);
await sharp(canvas.toBuffer('image/png')).webp({quality:93}).toFile('assets/images/projection-scenes/brooklyn-rooftops-dawn.webp');
