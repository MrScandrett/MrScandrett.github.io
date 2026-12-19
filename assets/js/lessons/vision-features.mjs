// Fixed Sobel filters on a 24×24 frame. Repeat the border pixels at the edges.
export function features(rgba) {
  const gray = Float32Array.from({length:576}, (_,i) =>
    (rgba[4*i]+rgba[4*i+1]+rgba[4*i+2])/765);
  const pixel = (x,y) => gray[Math.max(0,Math.min(y,23))*24+Math.max(0,Math.min(x,23))];
  const edges = new Float32Array(576);
  const pooled = new Float32Array(36);
  const color = new Float32Array(108);
  for (let y=0;y<24;y++) for (let x=0;x<24;x++) {
    const i=y*24+x, cell=(y>>2)*6+(x>>2);
    let dx=0,dy=0;
    for (let d=-1;d<=1;d++) {
      const w=d===0?2:1;
      dx += w*(pixel(x+1,y+d)-pixel(x-1,y+d));
      dy += w*(pixel(x+d,y+1)-pixel(x+d,y-1));
    }
    edges[i]=Math.min(1,Math.hypot(dx,dy)/4);
    pooled[cell]=Math.max(pooled[cell],edges[i]);
    for (let c=0;c<3;c++) color[3*cell+c]+=rgba[4*i+c]/4080;
  }
  return {edges,pooled,color};
}

export function distances(frame, groups, mode) {
  const mse = (a,b) => a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length;
  return groups.map(group => Math.min(...group.map(example => {
    const edge=mse(frame.pooled,example.pooled);
    const color=mse(frame.color,example.color);
    return Math.sqrt(mode==='edges'?edge:mode==='color'?color:(edge+color)/2);
  })));
}
