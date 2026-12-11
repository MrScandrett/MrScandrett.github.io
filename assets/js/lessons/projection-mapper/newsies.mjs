/* Scenic drops drawn in a common 1024 × 576 design space. */
import { paintRooftopSky, rooftopLighting } from './rooftop-sky.mjs';
import { makeCanvas } from './lettering.mjs';
import { newsiesPaperLook } from './newsies-paper.mjs';

function look(label, paint, params = []) {
  return {
    label, group: 'Newsies Jr. · New York, 1899', still: true, params,
    draw(ctx, w, h, t, p) {
      ctx.save();
      ctx.scale(w / 1024, h / 576);
      paint(ctx, p);
      ctx.restore();
    },
  };
}

function sky(c, top, bottom) {
  const wash = c.createLinearGradient(0, 0, 0, 500);
  wash.addColorStop(0, top);
  wash.addColorStop(1, bottom);
  c.fillStyle = wash;
  c.fillRect(0, 0, 1024, 576);
}

let rooftopPlate;
const TAU = Math.PI * 2;

function rooftops(c, w, h, t, p, st) {
  if (!rooftopPlate) {
    rooftopPlate = new Image();
    rooftopPlate.src = new URL('../../../images/projection-scenes/brooklyn-rooftops-foreground.webp', import.meta.url);
  }
  c.save(); c.scale(w / 1024, h / 576);
  const hour = Math.max(0, Math.min(24, Number(p.hour ?? 6))) % 24;
  const ready = rooftopPlate.complete && rooftopPlate.naturalWidth > 0;
  const daylight = Math.max(0, Math.min(1, (rooftopLighting(hour).altitude + 0.2)*1.8));
  if (st.hour !== hour || st.ready !== ready) {
    st.back ||= makeCanvas(1024,576);
    const back = st.back.getContext('2d');
    paintRooftopSky(back,hour);
    if (ready) {
      st.city ||= makeCanvas(1024,576);
      const city=st.city.getContext('2d');
      city.clearRect(0,0,1024,576);
      city.drawImage(rooftopPlate,0,0,1024,576);
      // Grade only the masonry, keeping the alpha of the bridge cables.
      city.globalCompositeOperation='source-atop';
      city.fillStyle='rgba(10,18,39,'+((1-daylight)*0.77)+')';city.fillRect(0,0,1024,576);
      city.globalCompositeOperation='source-over';
      back.drawImage(st.city,0,0);
    }
    st.hour=hour; st.ready=ready;
  }
  c.drawImage(st.back,0,0);
  c.globalAlpha=0.32+0.68*daylight;
  const phase = (t % 72) / 72, wind = Number(p.breeze);
  // Each plume starts at its chimney cap and dissolves before wrapping.
  for (const [x,y,size] of [[200,312,1],[902,347,0.83],[53,476,1.16]]) {
    for (let i=0;i<14;i++) {
      const age=(phase*6+i/14)%1;
      const px=x+wind*(age*75 + age*9*Math.sin(TAU*(phase*3+age+i/14)));
      const py=y-67*age*size, r=(3+16*age)*size;
      const mist=c.createRadialGradient(px,py,0,px,py,r);
      mist.addColorStop(0,'rgba(192,177,167,' + (0.20 * Math.sin(Math.PI*age) * p.smoke) + ')');
      mist.addColorStop(1,'rgba(192,177,167,0)');
      c.fillStyle=mist;c.fillRect(px-r,py-r,r*2,r*2);
    }
  }
  // Pegs stay on the sagging line while the free hems lift in the breeze.
  const left=136, span=267;
  const lineY=u=>404+42*u+52*u*(1-u);
  c.lineWidth=2;c.strokeStyle='#443a39';
  c.beginPath();c.moveTo(left,459);c.lineTo(left,lineY(0)-2);
  c.moveTo(left+span,498);c.lineTo(left+span,lineY(1)-2);c.stroke();
  c.lineWidth=1.3;c.beginPath();c.moveTo(left,lineY(0));
  c.quadraticCurveTo(left+span/2,451,left+span,lineY(1));c.stroke();
  const linen=['#b2a69b','#8d9293','#c3b7a3','#95837d'];
  for(let i=0;i<4;i++){
    const u=0.17+i*0.172, x=left+u*span,y=lineY(u);
    const width=[27,19,34,20][i],height=[27,19,31,21][i];
    const tilt=lineY(u+width/span)-y;
    const gust=wind*(3+4*Math.sin(TAU*(phase*7+i/4))+2*Math.sin(TAU*(phase*11+u)));
    const shade=c.createLinearGradient(x,y,x+width,y+5);
    shade.addColorStop(0,linen[i]);shade.addColorStop(0.38,'#817c79');shade.addColorStop(0.61,linen[i]);shade.addColorStop(1,'#a09587');
    c.fillStyle=shade;c.beginPath();c.moveTo(x,y);c.lineTo(x+width,y+tilt);
    c.quadraticCurveTo(x+width+gust*0.4,y+height*0.7,x+width+gust,y+height+tilt);
    c.quadraticCurveTo(x+width*0.55+gust,y+height+5,x+gust,y+height);c.closePath();c.fill();
    c.fillStyle='#69523b';c.fillRect(x+2,y-2,2,5);c.fillRect(x+width-4,y+tilt-2,2,5);
  }
  c.restore();
}

function bridge(c) {
  sky(c, '#17283e', '#db9d85');
  c.fillStyle = '#304758';
  c.fillRect(0, 424, 1024, 152);
  for (let i = 0; i < 84; i++) {
    c.fillStyle = i % 3 ? '#50616a' : '#99817a';
    c.fillRect(i * 137 % 1024, 435 + i * 23 % 140, 11 + i % 42, 2);
  }
  c.fillStyle = c.strokeStyle = '#27313d';
  for (const x of [206, 736]) {
    c.fillRect(x, 171, 82, 17);
    for (const dx of [0, 34, 70]) {
      c.fillRect(x + dx, 156, 12, 269);
    }
  }
  for (const [start, end, left, right, sag] of [[-240, 247, 180, 180, 145], [247, 777, 180, 180, 148], [777, 1264, 180, 180, 145]]) {
    const cableY = t => left * (1 - t) + right * t + 4 * sag * t * (1 - t);
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(start, left);
    c.quadraticCurveTo((start + end) / 2, (left + right) / 2 + 2 * sag, end, right); c.stroke();
    c.lineWidth = 2;
    for (let x = start + 14; x < end; x += 14) {
      c.beginPath(); c.moveTo(x, cableY((x - start) / (end - start))); c.lineTo(x, 350); c.stroke();
    }
  }
  c.fillRect(0, 349, 1024, 13);
}

export const newsiesLooks = {
  newsiesRoof: {
    ...look('Tenement rooftops at dawn', rooftops, [
      { key: 'hour', label: 'Time of day', type: 'range', min: 0, max: 24, step: 0.25, def: 6, format: value => {
        const minutes = Math.round(Number(value)*60) % 1440;
        return (Math.floor(minutes/60)%12 || 12) + ':' + String(minutes%60).padStart(2,'0') + (minutes<720?' AM':' PM');
      } },
      { key: 'breeze', label: 'Clothesline breeze', type: 'range', min: 0, max: 1, step: 0.05, def: 0.65 },
      { key: 'smoke', label: 'Chimney smoke', type: 'range', min: 0, max: 1, step: 0.05, def: 0.75 },
    ]),
    still: false, fps: 24, draw: rooftops,
  },
  newsiesBridge: look('Brooklyn Bridge at dusk', bridge),
  newsiesPaper: newsiesPaperLook,
};
