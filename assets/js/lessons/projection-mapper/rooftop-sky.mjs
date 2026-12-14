// Original procedural skydome, projected to the view over the Brooklyn flats.
import { noise } from './scenes.mjs';
import { makeCanvas } from './lettering.mjs';

const stops = [
  // Stage hour, zenith, horizon, cloud shadow, sunlit cloud.
  [0, 0x081022, 0x26344a, 0x101827, 0x35415a],
  [4.5, 0x111b36, 0x484461, 0x272c47, 0x65536a],
  [6, 0x666987, 0xffcf94, 0x766678, 0xffc99b],
  [8, 0x518bc0, 0xffe1b5, 0x8797ae, 0xffefd7],
  [12, 0x286db1, 0xc7e5ef, 0x899eaf, 0xfffdf4],
  [16, 0x4481b5, 0xe0dcba, 0x8c94a5, 0xffecd1],
  [18, 0x62698b, 0xffb977, 0x765f78, 0xffb482],
  [19.5, 0x263458, 0xca8590, 0x4b465e, 0xb47b8e],
  [21, 0x0c1730, 0x39465e, 0x172239, 0x49546b],
  [24, 0x081022, 0x26344a, 0x101827, 0x35415a],
];
const clamp = x => Math.max(0, Math.min(1, x));
const mix = (a, b, f) => a + (b - a) * f;
const rgb = n => [n >> 16, n >> 8 & 255, n & 255];
const blend = (a,b,f) => rgb(a).map((v,i)=>mix(v,rgb(b)[i],f));
let cloudField;

function clouds() {
  if (cloudField) return cloudField;
  const width=512, height=194, field=new Float32Array(width*height);
  for (let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const u=x/width, v=y/height;
    // Compress successive cloud banks toward the horizon.
    const depth=1/(1.55-v), px=(u-0.5)*depth*1.4, py=depth*1.2;
    const warp=noise(px*0.8+0.34,py*0.6);
    const mass=noise(px+0.36*warp,py+0.17*warp);
    field[y*width+x]=clamp((mass+0.17*noise(px*3,py*3)-0.49)*4.3);
  }
  cloudField={width,height,field};
  return cloudField;
}

export function rooftopLighting(hour) {
  const angle=(hour-6)*Math.PI/12;
  return {altitude:Math.sin(angle), sunX:512+500*Math.cos(angle)};
}

export function paintRooftopSky(c,hour,cloudLayer = null) {
  const index=stops.findIndex((s,i)=>i>0 && hour<=s[0]);
  const a=stops[index-1], b=stops[index], f=(hour-a[0])/(b[0]-a[0]);
  const [top,horizon,shade,light]=[1,2,3,4].map(i=>blend(a[i],b[i],f));
  const {altitude,sunX}=rooftopLighting(hour);
  const sunY=290-360*altitude, moon=altitude<0;
  const orbX=moon?1024-sunX:sunX, orbY=moon?312+255*altitude:sunY;
  const strength=clamp((Math.abs(altitude)+0.04)*8);
  const {width,height,field}=clouds(), sky=makeCanvas(width,height), ctx=sky.getContext('2d');
  const pixels=ctx.createImageData(width,height);
  const bank=cloudLayer?.createImageData(width,height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x, u=x*2, v=y*2, density=field[i];
    const dist=Math.hypot(u-orbX,v-orbY);
    const halo=(moon?0.13:0.48)*Math.exp(-dist/(moon?40:115))*strength;
    const skyMix=clamp((v+28)/350)**1.18;
    const side=field[y*width+Math.max(0,Math.min(width-1,x+(orbX>u?2:-2)))];
    const rim=clamp(0.53+2.2*(density-side)+(0.55-density)*0.66);
    for(let k=0;k<3;k++){
      let value=mix(top[k],horizon[k],skyMix);
      value=mix(value,moon?[201,218,246][k]:[255,239,196][k],halo);
      const color=mix(shade[k],light[k],rim);
      pixels.data[4*i+k]=bank ? value : mix(value,color,density*0.90);
      if(bank) bank.data[4*i+k]=color;
    }
    if(bank) bank.data[4*i+3]=230*density*clamp((height-y)/30);
    pixels.data[4*i+3]=255;
  }
  if(bank) cloudLayer.putImageData(bank,0,0);
  ctx.putImageData(pixels,0,0);
  c.fillStyle='rgb('+horizon.map(Math.round).join(',')+')';c.fillRect(0,0,1024,576);
  c.drawImage(sky,0,0,1024,388);
  const visibility=(x,y)=>bank ? 1 : 1-field[Math.max(0,Math.min(height-1,Math.floor(y/2)))*width+Math.max(0,Math.min(width-1,Math.floor(x/2)))];
  c.save();c.fillStyle='#e4ecff';
  const night=clamp((-altitude-0.12)*2);
  for(let i=1;i<=180 && night>0;i++){
    const x=(i*73.733+i*i*17.31)%1024,y=(i*39.27+i*i*7.617)%284;
    c.globalAlpha=night*visibility(x,y)*(0.2+0.52*(i%7)/6);
    c.fillRect(x,y,i%13?1:1.7,i%13?1:1.7);
  }
  c.globalAlpha=strength*visibility(orbX,orbY);
  c.fillStyle=moon?'#ede9d7':'#fff3ce';c.beginPath();c.arc(orbX,orbY,moon?8:12,0,Math.PI*2);c.fill();c.restore();
}
