export function samplePeak(node, data) {
  if (!node) return 0;
  node.getFloatTimeDomainData(data);
  let peak=0;
  for (let i=0;i<data.length;i++) peak=Math.max(peak,Math.abs(data[i]));
  return Number.isFinite(peak) ? peak : 0;
}
export class Peak {
  bar=-100; high=-100; marker=-100; until=0; last=null;
  read(gain,now) {
    const db=gain>0 && Number.isFinite(gain) ? Math.max(-100,20*Math.log10(gain)) : -100;
    const dt=Math.max(0,now-(this.last??now));
    this.bar=Math.max(db,this.bar-.03*dt);
    this.high=Math.max(db,this.high);
    if (db>=this.marker) { this.marker=db; this.until=now+950; }
    else this.marker=Math.max(this.bar,this.marker-.018*Math.max(0,Math.min(dt,now-this.until)));
    this.last=now;
  }
}
export function stereoDisplay(id) {
  return `<button type="button" class="desk-peak daw-strip-meter" data-strip-meter="${id}" title="Stereo sample peaks in dBFS. Click to reset." aria-label="Clear stereo peak hold"><canvas width="300" height="40" aria-hidden="true"></canvas></button>`;
}
export function displayPeak(button, pair, left, right, now) {
  pair[0].read(left,now);
  pair[1].read(right,now);
  const ctx=button.firstElementChild.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle='#08110f';ctx.fillRect(0,0,300,40);
  ctx.font='bold 15px monospace';
  for (let side=0;side<2;side++) {
    const m=pair[side], y=side*20;
    ctx.fillStyle='#ccdbd2';ctx.fillText(side?'R':'L',4,y+15);
    for (let k=0;k<=30;k++) {
      const active=m.bar>=-60+2*k;
      ctx.fillStyle=k===30 && m.high>=0 ? '#ff5347' :
        k<30 && m.marker>=-60 && m.marker<0 && k===Math.floor((m.marker+60)/2) ? '#ffffe4' :
        !active ? '#22302d' : k>=26 ? '#ffbb50' : '#65dda3';
      ctx.fillRect(19+7*k,y+3,5,14);
    }
    ctx.fillStyle=m.high>=0?'#ff8173':'#e3e9df';
    ctx.fillText(m.high>=0?'CLIP':m.high<=-99?'--':m.high.toFixed(1),241,y+15);
  }
  const clipped=pair.some(m=>m.high>=0);
  if (clipped!==button.hasAttribute('data-clip')) {
    button.toggleAttribute('data-clip',clipped);
    button.setAttribute('aria-label',clipped?'Clipped. Clear stereo peak hold':'Clear stereo peak hold');
  }
}
