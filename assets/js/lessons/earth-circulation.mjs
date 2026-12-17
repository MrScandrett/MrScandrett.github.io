// Illustrative circulation belts and subtropical gyres, not a weather forecast.
// Components point east and north. Speeds are relative, not measured velocities.
const bell = x => Math.exp(-x*x);
const rad = Math.PI/180;
const gyres = [
  [-43,29,34,20], [-160,30,55,21], [-16,-28,29,20],
  [-125,-28,47,20], [77,-28,35,20]
];

export function circulation(lat,lon,land,quarter,state,climate) {
  const summer = [-1,0,1,0][quarter];
  const monsoon = bell((lon-88)/36)*bell((lat-15)/20);
  const belt = lat - summer*(6+9*monsoon);
  const mid = bell((Math.abs(belt)-48)/17);
  const east = -0.68+1.8*mid+summer*monsoon;
  const north = -0.56*Math.tanh(belt/9)*(1-1.65*mid)+summer*monsoon;
  const convection = bell(belt/13);
  const moisture = land ? 0.86 - state.deforest*0.004 : 1;
  const rain = moisture*(0.35+6.8*convection+3*mid+2*Math.max(0,summer)*monsoon)
    *(1+0.02*climate.tempAnomaly);
  let driftE = 0, driftN = 0;
  if (!land) {
    driftE = 0.24*east + 0.85*bell((lat+56)/7);
    driftN = 0.12*north;
    for (const [x,y,w,h] of gyres) {
      const dx = ((lon-x+540)%360-180)/w;
      const dy = (lat-y)/h;
      const spin = Math.sign(y)*Math.exp(1-dx*dx-dy*dy);
      driftE += spin*dy;
      driftN -= spin*dx;
    }
  }
  return {east,north,rain,driftE,driftN};
}

function direction(e,n) {
  return ['N','NE','E','SE','S','SW','W','NW'][Math.round(Math.atan2(e,n)*4/Math.PI+8)%8];
}

export function describeFlow(f,land) {
  return 'Wind toward '+direction(f.east,f.north)+' · '+f.rain.toFixed(1)+' mm/day precipitation'+
    (land ? '' : ' · Current toward '+direction(f.driftE,f.driftN));
}

export function paintField(ctx,layer,project,isLand,sample,size) {
  ctx.save();
  ctx.lineCap = 'round';
  const rain = layer === 'rain';
  const spacing = rain ? 6 : 12;
  for (let lat=-78;lat<=78;lat+=spacing) {
    const step = 360/Math.round(360*Math.cos(lat*rad)/spacing);
    for(let lon=-180+step/2;lon<180;lon+=step) {
      const p = project(lat,lon);
      if (!p) continue;
      const land = isLand(lat,lon);
      if (layer==='current' && land) continue;
      const f = sample(lat,lon,land);
      if (rain) {
        ctx.fillStyle = f.rain<1?'#ffce75':f.rain<4?'#55ddf8':'#7491ff';
        ctx.beginPath();
        ctx.arc(p.x,p.y,size*(0.12+Math.min(8,f.rain)*0.042),0,2*Math.PI);
        ctx.fill();
        continue;
      }
      const [e,n] = layer==='wind'?[f.east,f.north]:[f.driftE,f.driftN];
      const end = project(lat+n,lon+e/Math.cos(lat*rad));
      if (!end) continue;
      const length = size*(0.55+Math.min(1.4,Math.hypot(e,n))*0.55);
      ctx.save();
      ctx.translate(p.x,p.y);
      ctx.rotate(Math.atan2(end.y-p.y,end.x-p.x));
      ctx.beginPath();
      ctx.moveTo(-length/2,0);
      ctx.lineTo(length/2,0);
      ctx.lineTo(length*0.14,-length*0.26);
      ctx.moveTo(length/2,0);
      ctx.lineTo(length*0.14,length*0.26);
      ctx.strokeStyle='#00162ece';
      ctx.lineWidth=size*0.29;
      ctx.stroke();
      ctx.strokeStyle=layer==='wind'?'#fff6c2':'#57ffed';
      ctx.lineWidth=size*0.14;
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}
