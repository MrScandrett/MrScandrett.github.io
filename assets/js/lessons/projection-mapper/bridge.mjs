import { makeCanvas } from './lettering.mjs';
import { paintRooftopSky, rooftopLighting } from './rooftop-sky.mjs';

const clamp = n => Math.min(1, Math.max(0, n));
const river = 424;

function waterfront(c, day, lamps) {
  let seed = 1899;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  function line(x,y,u,v,color,width) {
    c.strokeStyle=color;
    c.lineWidth=width;
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
  }
  function lamp(x,y,r) {
    if (!lamps) return;
    c.save();
    c.globalAlpha*=lamps;
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#fffbd3'); glow.addColorStop(.2,'#ffce76aa'); glow.addColorStop(1,'#ff902000');
    c.fillStyle=glow; c.fillRect(x-r,y-r,r*2,r*2);
    c.restore();
  }

  for(let layer=0;layer<3;layer++) {
    c.globalAlpha=.48+layer*.24;
    for(let x=-10;x<1024;) {
      const w=10+random()*35, y=409-(1-layer*.32)*(22+random()*89+random()**8*94);
      c.fillStyle=['#364359','#293748','#162537'][layer];
      c.fillRect(x,y,w,river-y);
      c.fillRect(x+4,y-5,w*.47,6);
      if(random()<.35) c.fillRect(x+6,y-29,4,30);
      c.fillStyle='#ffcb88';
      for(let u=x+3;u<x+w-2;u+=5) for(let v=y+5;v<414;v+=7)
        if(random()<lamps*.33) c.fillRect(u,v,2,3);
      x+=w;
    }
  }
  c.globalAlpha=1;
  for(let x=10;x<1024;x+=39) lamp(x,419,7);

  const iron='#121c2a';
  for(const offset of [-18,18]) {
    for(let x=246-530+offset;x<1024;x+=530) {
      const cable=u=>154+595*u*(1-u);
      for(let i=0;i<53;i++) {
        const y=cable(i/53);
        line(x+i*10,y,x+i*10+10,cable((i+1)/53),iron,3);
        line(x+i*10,y,x+i*10,330,iron,.85);
      }
    }
  }
  for(const x of [246,776]) {
    for(const sign of [-1,1]) for(let i=0;i<12;i++)
      line(x+sign*26,164,x+sign*(57+i*13),331,iron,.94);
    c.save(); c.translate(x,0);
    // Cut two pointed portals through a coursed granite face.
    c.beginPath(); c.rect(-46,138,92,286);
    for(const a of [-20,20]) {
      c.moveTo(a-13,325); c.lineTo(a-13,214);
      c.quadraticCurveTo(a-13,192,a,181);
      c.quadraticCurveTo(a+13,192,a+13,214);
      c.lineTo(a+13,325); c.closePath();
    }
    c.clip('evenodd');
    c.fillStyle=iron; c.fillRect(-46,138,92,286);
    for(let y=139;y<424;y+=6) for(let u=-55;u<46;u+=15) {
      c.fillStyle='rgba(223,187,150,'+((.12+day*.6)*(.58+random()*.42))+')';
      c.fillRect(u+(y%12<6?7:0),y,14.6,5.6);
    }
    c.fillStyle='#07142488'; c.fillRect(31,138,15,286);
    c.fillStyle='#07142466'; c.fillRect(-46,348,92,16);
    c.restore();
    for(const [y,w,h] of [[132,49,7],[143,48,4],[166,48,6],[389,49,8],[399,53,25]]) {
      c.fillStyle=iron; c.fillRect(x-w,y,w*2,h);
      line(x-w,y,x+w,y,'#bba28c',1);
    }
    for(const u of [-38,0,38]) {
      c.fillStyle=iron; c.fillRect(x+u-7,125,14,9);
      lamp(x+u,124,10);
    }
  }
  c.fillStyle=iron; c.fillRect(0,328,1024,6); c.fillRect(0,345,1024,4);
  for(let x=0;x<1024;x+=12) {
    line(x,333,x+12,346,iron,2); line(x,346,x+12,333,iron,1.5);
    if(x%48===0) {
      line(x,328,x,315,iron,1.5); lamp(x,315,12);
    }
  }
}

// Mirror adjacent cloud tiles so the edges match as they cross the frame.
export function drawBridge(ctx,w,h,t,p={},st={}) {
  const hour=Number(p.hour ?? 17.5)%24;
  const {altitude}=rooftopLighting(hour);
  const day=clamp((altitude+.2)*1.6);
  if(st.bridgeHour!==hour) {
    st.sky ||= makeCanvas(1024,576);
    st.bank ||= makeCanvas(512,194);
    st.land ||= makeCanvas(1024,river);
    st.view ||= makeCanvas(1024,river);
    st.frame ||= makeCanvas(1024,576);
    paintRooftopSky(st.sky.getContext('2d'),hour,st.bank.getContext('2d'));
    const land=st.land.getContext('2d');
    land.clearRect(0,0,1024,river);
    waterfront(land,day,clamp(1-altitude*4));
    st.bridgeHour=hour;
  }
  const view=st.view.getContext('2d');
  view.drawImage(st.sky,0,0);
  view.save();
  view.globalAlpha=Number(p.clouds ?? .75);
  const drift=t*5*(p.wind ?? 1)%2048;
  for(let i=-2;i<=0;i++) {
    view.setTransform(i%2?-1:1,0,0,1,drift+(i%2?i+1:i)*1024,0);
    view.drawImage(st.bank,0,0,1024,388);
  }
  view.restore();
  view.drawImage(st.land,0,0);
  const c=st.frame.getContext('2d');
  c.drawImage(st.view,0,0);
  // Reflect the composited scene in strips. Longer waves toward the viewer.
  const chop=Number(p.waves ?? 1);
  for(let j=0;j<152;j++) {
    const depth=j/152, phase=80*Math.log(1+j/22);
    const dx=chop*(2+depth*10)*(Math.sin(phase+t*2)+.55*Math.sin(phase*3.7-t*3));
    const dy=chop*(2+depth*12)*Math.sin(phase*2.3+t*2.6);
    const y=Math.min(423,Math.round(423-j*2.45+dy));
    const stretch=chop*(4+depth*20);
    c.drawImage(st.view,0,y,1024,1,dx-stretch,river+j,1024+2*stretch,1);
  }
  const wash=c.createLinearGradient(0,river,0,576);
  wash.addColorStop(0,'rgba(9,36,55,.29)');
  wash.addColorStop(1,'rgba('+(4+8*day)+','+(19+38*day)+','+(39+41*day)+',.68)');
  c.fillStyle=wash; c.fillRect(0,river,1024,152);
  c.fillStyle='#fff3cf';
  for(let i=0;i<950;i++) {
    const d=(i*79.37%152)/152;
    c.globalAlpha=(.06+.25*day)*(.5+.5*Math.sin(i*13+t*chop*3))**3;
    c.fillRect(i*371.1%1024+chop*6*Math.sin(i+t),river+d*152,2+d*17,.5+d);
  }
  c.globalAlpha=1;
  ctx.drawImage(st.frame,0,0,w,h);
}
