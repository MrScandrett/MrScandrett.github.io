// Separate visual seed and clock keep colony behavior reproducible.
import { NEST, DIRT, mulberry32, nestIndex } from "./sim.mjs";

const notes = {
  worm: "Earthworm · Watch the bands contract in waves as the worm moves through soil.",
  water: "Water pocket · Water seeps through gaps in soil and collects above less permeable layers.",
  leaf: "Leaf litter · Dead leaves feed soil organisms and return nutrients to the soil.",
  fungus: "Fungus · Branching threads called hyphae spread through decaying plant material.",
  mite: "Soil mite · Count the eight legs. This tiny arachnid is a relative of spiders.",
  springtail: "Springtail · A forked structure under its body can launch it away from danger.",
  seed: "Buried seed · Stored food supports the seedling until its leaves can capture sunlight.",
  shell: "Beetle remains · The hard outer covering breaks down more slowly than soft tissue."
};

function dot(x,a,b,w,h,color,angle=0) {
  x.fillStyle=color;
  x.beginPath(); x.ellipse(a,b,w,h,angle,0,Math.PI*2); x.fill();
}
function line(x,color,width,...points) {
  x.strokeStyle=color; x.lineWidth=width;
  x.beginPath();
  for(let j=0;j<points.length;j+=2) x.lineTo(points[j],points[j+1]);
  x.stroke();
}

// Reserve continuous patches of soil for the full motion range of each animal.
export function createSoilLife(game,cs) {
  const rnd=mulberry32(game.seed^0x64de321);
  const sites=[];
  function scatter(kind,count,rx,ry,minRow,maxRow) {
    for(let j=0;j<count;j++) {
      for(let attempt=0;attempt<110;attempt++) {
        const a=cs+rx+rnd()*((NEST.cols-2)*cs-2*rx);
        const b=minRow*cs+ry+rnd()*((maxRow-minRow)*cs-2*ry);
        if(sites.some(s=>Math.abs(s.x-a)<s.rx+rx+6 && Math.abs(s.y-b)<s.ry+ry+4)) continue;
        const cells=[];
        for(let r=Math.floor((b-ry)/cs);r<=Math.floor((b+ry)/cs);r++)
          for(let c=Math.floor((a-rx)/cs);c<=Math.floor((a+rx)/cs);c++) cells.push(nestIndex(c,r));
        if(cells.some(i=>game.nest.cells[i]!==DIRT || game.nest.marks[i])) continue;
        sites.push({kind,x:a,y:b,rx,ry,cells,phase:rnd()*6.28,seed:Math.floor(rnd()*1e8)});
        break;
      }
    }
  }
  scatter("worm",4,76,26,5,28);
  scatter("water",4,46,22,23,38);
  scatter("fungus",6,39,23,6,31);
  scatter("leaf",8,21,13,4,16);
  scatter("seed",10,11,10,4,21);
  scatter("shell",5,14,11,7,28);
  return sites;
}

function litter(x,s) {
  const rand=mulberry32(s.seed);
  x.save(); x.rotate(Math.sin(s.phase)*.48);
  if(s.kind==="seed") {
    dot(x,0,1,7,3.8,"#43251b",-.45);
    dot(x,-.5,0,6,3,"#b08447",-.45);
    line(x,"#f4c774",.9,-5,2,-1,-.6,4,-2);
    line(x,"#d5c697",1.1,5,-2,7,0,7,4,9,6);
  } else if(s.kind==="shell") {
    dot(x,-1,1,8,5,"#27191b");
    for(const side of [-1,1]) {
      dot(x,-2,side*2.5,7,2.5,"#45463a",side*.19);
      line(x,"#a9a368",.8,-7,side*1.8,-3,side*3,3,side*3.6);
      line(x,"#281716",1,4,side*3,7,side*6,11,side*4);
    }
    dot(x,6,0,2.5,3,"#2d2420");
  } else {
    x.fillStyle="#744021";
    x.beginPath();x.moveTo(-16,0);
    for(let j=1;j<=16;j++) x.lineTo(-16+2*j,-Math.sin(j*Math.PI/16)*(5+rand()*4));
    for(let j=15;j>=0;j--) x.lineTo(-16+2*j,Math.sin(j*Math.PI/16)*(4+rand()*4));
    x.fill();
    line(x,"#d69648",1.2,-19,1,-4,0,15,0);
    for(let i=-10;i<9;i+=4) for(const side of [-1,1])
      line(x,"#be7835",.85,i,0,i+4,side*(5-Math.abs(i)*.19));
    for(let i=0;i<6;i++) dot(x,rand()*22-11,rand()*6-3,1.3,.9,"#402518aa");
  }
  x.restore();
}

function mycelium(x,s,t) {
  const rand=mulberry32(s.seed);
  const age=.58+.42*Math.min(1,t/100);
  function fork(a,b,angle,size,depth) {
    const u=a+Math.cos(angle)*size*age,v=b+Math.sin(angle)*size*.64*age;
    line(x,"#f2dda5ae",.4+depth*.24,a,b,(a+u)/2+rand()*3-1.5,(b+v)/2,u,v);
    if(!depth) return;
    fork(u,v,angle-rand()*.92,size*.71,depth-1);
    fork(u,v,angle+rand()*.94,size*.69,depth-1);
  }
  for(let i=0;i<8;i++) fork(0,0,i*Math.PI/4+s.phase,12,3);
}

function worm(x,s,t) {
  const step=t*.24+s.phase;
  const center=29*Math.sin(step)+2*Math.sin(step*3);
  const size=.72+.28*(s.seed%113)/112;
  const wave=t*3.1+s.phase;
  for(let j=0;j<=37;j++) {
    const a=center+(j-18.5)*1.95*size+1.6*Math.sin(wave-j*.5);
    const b=10*Math.sin(a*.058+s.phase)+4*Math.sin(a*.11+s.phase);
    const r=size*(3.45+.48*Math.cos(wave-j*.5))*Math.min(1,.58+Math.min(j,37-j)*.18);
    const band=j>=25 && j<=29;
    dot(x,a,b+.9,r*.8,r*1.1,"#351920");
    dot(x,a,b,r*.79,r,band?"#db9770":"#ac5550");
    dot(x,a-.1,b-r*.42,r*.44,r*.34,band?"#ffcc96":"#ed9681");
  }
  s.hitX=s.x+center; s.hitY=s.y;
}

function pool(x,s,t) {
  const rand=mulberry32(s.seed);
  x.scale((rand()<.5?-1:1)*(.66+.34*rand()),.68+rand()*.32);
  const damp=x.createRadialGradient(0,0,3,0,0,44);
  damp.addColorStop(0,"#180f1bce");damp.addColorStop(1,"#26112000");
  dot(x,0,0,45,21,damp);
  const water=x.createLinearGradient(0,0,0,16);
  water.addColorStop(0,"#699695");water.addColorStop(1,"#25303b");
  x.fillStyle="#261d22";x.beginPath();x.moveTo(-40,1);
  const slope=rand()*5;
  for(let a=-38;a<40;a+=2) {
    const height=(1-a*a/1600)*(11+3*Math.sin(a*.19+slope)+rand()*4);
    x.lineTo(a,-height);
  }
  x.lineTo(40,1);
  for(let a=40;a>=-40;a-=4) x.lineTo(a,(1-a*a/1600)*(12+rand()*5));
  x.closePath();x.fill();
  x.save();x.clip();x.fillStyle=water;x.fillRect(-41,0,82,20);
  line(x,"#a3c6bc",1,-40,.5,40,.5);
  for(let j=0;j<22;j++) {
    const a=rand()*78-39;
    dot(x,a,(1-a*a/1600)*12,1+rand()*4,1+rand()*2,j%2?"#37282c":"#514142");
  }
  line(x,"#bcdfda91",.7,-29,3,-20,3,-17,3.6);
  const k=(s.phase+t*.31)%1;
  if(k<.35) dot(x,-8,-14+14*(k/.35)**2,1.2,1.7,"#a1ccca");
  else {
    x.globalAlpha=(1-k)/.65;x.strokeStyle="#c7e3cd";x.lineWidth=.9;
    x.beginPath();x.ellipse(-8,1,(k-.35)*38,(k-.35)*4,0,0,Math.PI*2);x.stroke();
  }
  x.restore();
}

function microfauna(x,s,t,kind) {
  const mite=kind==="mite", cycle=(s.phase+t*.29)%1;
  const hop=mite || cycle>.14 ? 0 : Math.sin(Math.PI*cycle/.14);
  const a=20*Math.sin(s.phase+t*.37), b=(mite?10:-10)+3*Math.sin(t+s.phase)-7*hop;
  x.save();x.translate(a,b);x.scale(Math.cos(s.phase+t*.37)<0?-1:1,1);
  for(let j=0;j<(mite?4:3);j++) for(const sign of [-1,1]) {
    const u=j-(mite?1.5:1);
    line(x,mite?"#391818":"#ead7a5",.75,u,0,u*2,sign*2.9,u*2.8+Math.sin(t*7+j*3+sign),sign*4);
  }
  dot(x,0,0,mite?3.7:4,mite?2.9:1.65,mite?"#a1351c":"#c5ac80");
  dot(x,-.6,-.9,1.6,.7,mite?"#ff9b5d":"#fff1c6");
  dot(x,3.3,0,1.4,1.3,mite?"#4f2116":"#e3ce9e");
  if(!mite) for(const sign of [-1,1]) line(x,"#ddc28a",.6,4,0,7,sign*2.4);
  x.restore();
  s[kind]={x:s.x+a,y:s.y+b};
}

export function drawSoilLife(x,sites,g,still) {
  const t=still?0:g.t;
  x.save();x.lineCap="round";
  for(const s of sites) {
    s.visible=s.cells.every(i=>g.nest.cells[i]===DIRT);
    if(!s.visible) continue;
    x.save();x.translate(s.x,s.y);
    if(s.kind==="worm") worm(x,s,t);
    else if(s.kind==="water") pool(x,s,t);
    else {
      litter(x,s);
      if(s.kind==="fungus") {
        mycelium(x,s,t);
        microfauna(x,s,t,"mite");
        microfauna(x,s,t,"springtail");
      }
    }
    x.restore();
  }
  x.restore();
}

export function inspectSoil(sites,p) {
  for(const s of sites) {
    if(!s.visible) continue;
    for(const kind of ["mite","springtail"]) {
      const bug=s[kind];
      if(bug && Math.hypot(p.x-bug.x,p.y-bug.y)<8) return notes[kind];
    }
    const worm=s.kind==="worm";
    if(((p.x-(s.hitX??s.x))/(worm?42:s.rx))**2+((p.y-s.y)/(worm?19:s.ry))**2<=1) return notes[s.kind];
  }
  return "";
}
