// Underfoot — renderer, controls and UI. The simulation lives in sim.mjs.
import * as Sim from "./sim.mjs";
import { createSoilLife, drawSoilLife, inspectSoil } from "./soil-life.mjs";
let soilLife=[];

const { WORLD, NEST, ROOM_TYPES } = Sim;
const CS = 16; // nest cell size in nest-world pixels
const NEST_W = NEST.cols * CS;
const NEST_H = NEST.rows * CS;
const STEP = 1 / 30;
const COLORS = ["#262019", "#b3381f", "#c98a16"];
const GRAPH_COLORS = ["#e8f0f8", "#ff6a4a", "#ffc23a"];

const $ = (id) => document.getElementById(id);
const canvas = $("view");
const ctx = canvas.getContext("2d");
const viewport = $("viewport");

let game = null;
let speed = 1;
let view = "yard";
let tool = "hand";
let showScent = false;
let selectedId = 0;
let follow = false;
let started = false;
let bannerTimer = 0;

const cams = {
  yard: { x: 620, y: 720, zoom: 1.1 },
  nest: { x: NEST_W / 2, y: NEST_H / 2, zoom: 1 },
};
const pointer = { x: 0, y: 0, inside: false, down: false, panning: false, painting: false, lastX: 0, lastY: 0, moved: 0, button: 0 };
const keys = new Set();

// ---------------------------------------------------------------- sound

const sound = (() => {
  let ac = null;
  let on = localStorage.getItem("underfoot:sound") !== "off";
  function ctxA() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function tone(freq, dur, type = "square", vol = 0.05, slide = 0, delay = 0) {
    if (!on) return;
    const a = ctxA();
    if (!a) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator();
    const gn = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gn.gain.setValueAtTime(vol, t);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  return {
    get on() { return on; },
    toggle() { on = !on; localStorage.setItem("underfoot:sound", on ? "on" : "off"); return on; },
    click() { tone(900, 0.04, "square", 0.03); },
    place() { tone(520, 0.08, "triangle", 0.06); tone(780, 0.08, "triangle", 0.05, 0, 0.06); },
    squish() { tone(180, 0.25, "sawtooth", 0.09, -140); tone(90, 0.3, "sine", 0.12, -40); },
    crumbs() { [880, 1100, 1320, 1560].forEach((f, i) => tone(f, 0.07, "triangle", 0.04, 0, i * 0.05)); },
    good() { [660, 830, 990].forEach((f, i) => tone(f, 0.12, "triangle", 0.06, 0, i * 0.09)); },
    bad() { tone(330, 0.18, "square", 0.05); tone(250, 0.25, "square", 0.05, 0, 0.18); },
    dig() { tone(140 + Math.random() * 60, 0.05, "triangle", 0.03); },
    win() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.18, "triangle", 0.07, 0, i * 0.14)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, "sawtooth", 0.05, 0, i * 0.22)); },
  };
})();

// ---------------------------------------------------------------- art: backgrounds

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

let yardBg = null;
let scentCanvas = null;
let scentImg = null;
let soilBg = null;
let tunnelLayer = null;
let shadowMask = null;
let tunnelVersion = -1;

function buildYardBg(seed) {
  const rnd = Sim.mulberry32(seed * 7 + 3);
  const c = makeCanvas(WORLD.w, WORLD.h);
  const x = c.getContext("2d");
  x.fillStyle = "#77964a";
  x.fillRect(0, 0, WORLD.w, WORLD.h);
  // Mottled lawn.
  for (let i = 0; i < 260; i++) {
    const px = rnd() * WORLD.w, py = rnd() * WORLD.h, r = 40 + rnd() * 140;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    const tone = rnd() < 0.5 ? "rgba(221,202,90," : "rgba(16,69,54,";
    g.addColorStop(0, tone + (0.12 + rnd() * 0.12) + ")");
    g.addColorStop(1, tone + "0)");
    x.fillStyle = g;
    x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  // Bare dirt by each nest.
  for (const col of game.colonies) {
    const { x: ex, y: ey } = col.entrance;
    const g = x.createRadialGradient(ex, ey, 10, ex, ey, 90);
    g.addColorStop(0, "rgba(124,86,48,0.95)");
    g.addColorStop(0.6, "rgba(116,84,46,0.6)");
    g.addColorStop(1, "rgba(116,84,46,0)");
    x.fillStyle = g;
    x.beginPath();
    x.ellipse(ex, ey, 95, 80, 0, 0, Math.PI * 2);
    x.fill();
  }
  // Flower bed.
  x.fillStyle = "rgba(78,52,30,0.75)";
  x.beginPath();
  x.ellipse(280, 290, 205, 175, 0.2, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "rgba(170,150,120,0.8)";
  x.lineWidth = 6;
  x.setLineDash([14, 6]);
  x.stroke();
  x.setLineDash([]);
  // Grass blades.
  const greens = ["#567a39", "#829f48", "#99b653", "#456d3b", "#adbf64"];
  x.lineCap = "round";
  for (let i = 0; i < 34000; i++) {
    const px = rnd() * WORLD.w, py = rnd() * WORLD.h;
    if (game.colonies.some((col) => (px - col.entrance.x) ** 2 + (py - col.entrance.y) ** 2 < 60 * 60)) continue;
    if (((px - 280) / 205) ** 2 + ((py - 290) / 175) ** 2 < 1) continue;
    x.strokeStyle = greens[(rnd() * greens.length) | 0];
    x.lineWidth = 1 + rnd() * 1.2;
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.2, len = 4 + rnd() * 7;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
    x.stroke();
  }
  // Clover patches follow the same light direction as the stones.
  for (let i = 0; i < 135; i++) {
    const cx = rnd() * WORLD.w, cy = rnd() * WORLD.h;
    if (game.colonies.some(col => Math.hypot(cx-col.entrance.x, cy-col.entrance.y) < 105)) continue;
    for (let j = 0; j < 7; j++) {
      const px = cx + rnd()*58-29, py = cy + rnd()*42-21;
      const r = 3 + rnd()*7;
      x.save();
      x.translate(px, py);
      x.rotate(rnd()*6);
      for (let k = 0; k < 3; k++) {
        x.rotate(Math.PI*2/3);
        oval(x, 0, -r*.8, r*.65, r*.83, "#213e2980");
        oval(x, 0, -r, r*.63, r*.8, k === 1 ? "#477b41" : "#598c43");
        oval(x, -r*.23, -r, r*.26, r*.69, "#b9d76270");
        oval(x, 0, -r, .45, r*.73, "#e6efad88");
      }
      x.restore();
    }
    if (i%4 === 0) blossom(x, cx, cy, 9+rnd()*6);
  }
  // Stepping-stone path.
  for (let i = 0; i < 9; i++) {
    const px = 120 + i * 95 + Math.sin(i) * 30, py = 1150 - i * 62 + Math.cos(i * 1.3) * 20;
    stone(x, px, py, 34 + rnd() * 8, 24 + rnd() * 6, rnd() * 3, "#9a9a92");
  }
  // Pebbles.
  for (let i = 0; i < 90; i++) {
    const px = rnd() * WORLD.w, py = rnd() * WORLD.h;
    if (game.colonies.some((col) => (px - col.entrance.x) ** 2 + (py - col.entrance.y) ** 2 < 40 * 40)) continue;
    const s = 3 + rnd() * 7;
    stone(x, px, py, s, s * (0.6 + rnd() * 0.3), rnd() * 3, ["#8c877d", "#a59e8e", "#77736b", "#b8ae98"][(rnd() * 4) | 0]);
  }
  // Picnic blanket.
  x.save();
  x.translate(960, 620);
  x.rotate(-0.09);
  x.fillStyle = "rgba(0,0,0,0.25)";
  x.fillRect(-122, -88, 252, 186);
  const sq = 20;
  for (let r = 0; r < 9; r++) {
    for (let cc = 0; cc < 12; cc++) {
      x.fillStyle = ["#fff0cd", "#e78d74", "#b83632"][(r%2)+(cc%2)];
      x.fillRect(-120 + cc * sq, -90 + r * sq, sq, sq);
    }
  }
  x.strokeStyle = "rgba(255,255,255,0.25)";
  x.lineWidth = 1;
  for (let r = 0; r < 9; r++) { x.beginPath(); x.moveTo(-120, -90 + r * sq + 10); x.lineTo(120, -90 + r * sq + 10); x.stroke(); }
  x.restore();
  // Wooden fence along the top.
  for (let px = 0; px < WORLD.w; px += 26) {
    const g = x.createLinearGradient(px, 0, px + 24, 0);
    g.addColorStop(0, "#b98c55");
    g.addColorStop(0.5, "#d9ab70");
    g.addColorStop(1, "#9a6f3c");
    x.fillStyle = g;
    x.fillRect(px, 0, 24, 30);
    x.fillStyle = "#6b4a24";
    x.fillRect(px + 10, 22, 4, 4);
  }
  x.fillStyle = "rgba(0,0,0,0.25)";
  x.fillRect(0, 30, WORLD.w, 8);
  // Beehive (a straw skep).
  const { x: hx, y: hy } = game.hive;
  x.fillStyle = "rgba(0,0,0,0.3)";
  x.beginPath();
  x.ellipse(hx + 10, hy + 12, 48, 40, 0, 0, Math.PI * 2);
  x.fill();
  for (let ring = 5; ring >= 0; ring--) {
    const r = 12 + ring * 7;
    const g = x.createRadialGradient(hx - 8, hy - 8, 2, hx, hy, r);
    g.addColorStop(0, "#f1d27a");
    g.addColorStop(1, ring % 2 ? "#b98a2f" : "#a3741f");
    x.fillStyle = g;
    x.beginPath();
    x.arc(hx, hy, r, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = "rgba(90,60,10,0.5)";
    x.lineWidth = 1.5;
    x.stroke();
  }
  x.fillStyle = "#2a1a06";
  x.beginPath();
  x.ellipse(hx + 6, hy + 30, 9, 5, 0, 0, Math.PI * 2);
  x.fill();
  // A few dandelions.
  for (let i = 0; i < 26; i++) {
    const px = 500 + rnd() * 1250, py = 60 + rnd() * 1100;
    x.fillStyle = "#f4d33a";
    x.beginPath();
    x.arc(px, py, 3 + rnd() * 2, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = "#c79d14";
    x.beginPath();
    x.arc(px, py, 1.3, 0, Math.PI * 2);
    x.fill();
  }
  // Cache the canopy shadows once, underneath all moving pieces.
  for (let i=0; i<55; i++) {
    const px=rnd()*WORLD.w, py=rnd()*WORLD.h;
    for (let j=0; j<12; j++) {
      const a=px+rnd()*240, b=py+rnd()*170, r=35+rnd()*76;
      const shade=x.createRadialGradient(a,b,0,a,b,r);
      shade.addColorStop(0,"#082f3230");
      shade.addColorStop(1,"#082f3200");
      x.fillStyle=shade;
      x.fillRect(a-r,b-r,r*2,r*2);
    }
  }
  return c;
}

function oval(x, a, b, w, h, color) {
  x.fillStyle=color;
  x.beginPath();
  x.ellipse(a,b,w,h,0,0,Math.PI*2);
  x.fill();
}

function blossom(x, a, b, r) {
  x.save();
  x.translate(a,b);
  oval(x,2,3,r,r*.94,"#233c2759");
  for(let i=0;i<12;i++) {
    x.rotate(Math.PI/6);
    oval(x,0,-r*.62,r*.17,r*.46,i%2 ? "#ffe4a4" : "#fff9db");
  }
  oval(x,0,0,r*.38,r*.38,"#bc601e");
  oval(x,-1,-1,r*.31,r*.3,"#ffc634");
  x.restore();
}

function stone(x, px, py, rx, ry, rot, color) {
  x.fillStyle = "rgba(0,0,0,0.28)";
  x.beginPath();
  x.ellipse(px + 2, py + 3, rx, ry, rot, 0, Math.PI * 2);
  x.fill();
  const g = x.createRadialGradient(px - rx * 0.3, py - ry * 0.4, 1, px, py, rx);
  g.addColorStop(0, "#e4e0d6");
  g.addColorStop(0.35, color);
  g.addColorStop(1, "#4f4c46");
  x.fillStyle = g;
  x.beginPath();
  x.ellipse(px, py, rx, ry, rot, 0, Math.PI * 2);
  x.fill();
}

// Trace exposed edges clockwise. At diagonal contacts, turn right to keep
// distinct cavities separate. Holes wind the other way, preserving dirt islands.
function terrainOutline(inside, seed, rock) {
  const stride = NEST.cols + 1;
  const edges = new Map();
  const step = [1, stride, -1, -stride];
  function edge(v,d) { edges.set(v,(edges.get(v)||0) | (1<<d)); }
  for (let r=0;r<NEST.rows;r++) for (let c=0;c<NEST.cols;c++) {
    if (!inside(c,r)) continue;
    const v=r*stride+c;
    if (!inside(c,r-1)) edge(v,0);
    if (!inside(c+1,r)) edge(v+1,1);
    if (!inside(c,r+1)) edge(v+stride+1,2);
    if (!inside(c-1,r)) edge(v+stride,3);
  }
  const path=new Path2D();
  for (const start of edges.keys()) while (edges.get(start)) {
    const points=[];
    let v=start, d=31-Math.clz32(edges.get(start));
    do {
      edges.set(v,edges.get(v) & ~(1<<d));
      const a=(v%stride)*CS, b=Math.floor(v/stride)*CS;
      // Local seeds keep existing walls still when a distant tile is dug.
      const rnd=Sim.mulberry32(seed ^ Math.imul(v*4+d,2654435761));
      const dx=[1,0,-1,0][d], dy=[0,1,0,-1][d];
      const count=rock ? 3 : 5;
      for(let j=0;j<count;j++) {
        const along=(j+.28+rnd()*.44)*CS/count;
        const inset=(rock ? .3 : .6)+(rnd()-.5)*(rock ? 4 : 3)
          + Math.sin((a+b+along)*.105+seed%71)*1.05;
        points.push([a+along*dx-inset*dy,b+along*dy+inset*dx]);
      }
      v+=step[d];
      const mask=edges.get(v);
      d=[(d+1)%4,d,(d+3)%4].find(k=>mask & (1<<k));
    } while(v!==start);
    // Smooth the underlying contour while leaving a chipped outer edge.
    const n=points.length;
    for(let i=0;i<n;i++) {
      // Broader erosion on stone softens stair steps across tile corners.
      const radius=rock ? 4 : 5;
      let a=0,b=0,total=0;
      for(let j=-radius;j<=radius;j++) {
        const [u,w]=points[(i+j+n)%n];
        const weight=radius+1-Math.abs(j);
        a+=u*weight; b+=w*weight; total+=weight;
      }
      const relief=rock ? .23 : .28;
      a=a/total*(1-relief)+points[i][0]*relief;
      b=b/total*(1-relief)+points[i][1]*relief;
      if(i===0) path.moveTo(a,b);
      else path.lineTo(a,b);
    }
    path.closePath();
  }
  return path;
}

// Blend coarse and fine grains once per landscape, outside the render loop.
let earthGrain;
function makeEarthGrain(seed) {
  const rnd=Sim.mulberry32(seed^71827);
  const grain=makeCanvas(NEST_W,NEST_H), brush=grain.getContext("2d");
  for(const size of [32,12,5,2,1]) {
    const patch=makeCanvas(Math.ceil(NEST_W/size),Math.ceil(NEST_H/size));
    const p=patch.getContext("2d"), img=p.createImageData(patch.width,patch.height);
    for(let i=0;i<img.data.length;i+=4) {
      const value=rnd()*255;
      img.data[i]=img.data[i+1]=img.data[i+2]=value;
      img.data[i+3]=255;
    }
    p.putImageData(img,0,0);
    brush.globalAlpha=size===32 ? 1 : size<=2 ? .13 : .32;
    brush.drawImage(patch,0,0,NEST_W,NEST_H);
  }
  return grain;
}

function weatheredStone(x,rnd) {
  const rock=terrainOutline((c,r)=>c>=0 && c<NEST.cols && r>=0 && r<NEST.rows &&
    game.nest.cells[r*NEST.cols+c]===Sim.ROCK,game.seed,true);
  x.save();
  x.shadowColor="#1f0e15"; x.shadowBlur=8; x.shadowOffsetY=4;
  x.fillStyle="#716b61"; x.fill(rock);
  x.restore();
  x.save();
  x.clip(rock);
  // Broken mineral seams with fine pale inclusions and branching fractures.
  for(let i=0;i<260;i++) {
    let a=rnd()*NEST_W,b=rnd()*NEST_H;
    const angle=rnd()*Math.PI*2;
    const vein=new Path2D();
    vein.moveTo(a,b);
    for(let j=0;j<12;j++) {
      a+=Math.cos(angle)*6+rnd()*6-3;
      b+=Math.sin(angle)*6+rnd()*6-3;
      vein.lineTo(a,b);
      if(rnd()<.18) {
        vein.lineTo(a+10*rnd()-5,b+12*rnd()-6);
        vein.moveTo(a,b);
      }
    }
    x.strokeStyle=i%3 ? "#241f257a" : "#ffe8bb94";
    x.lineWidth=.45+rnd()*1.15; x.stroke(vein);
  }
  x.globalCompositeOperation="overlay";
  x.globalAlpha=.72;
  x.drawImage(earthGrain,0,0);
  x.globalAlpha=1;
  x.globalCompositeOperation="source-over";
  for(const [dy,width,tint] of [[-3,6,"#221b24a3"],[2,4,"#f4deb566"],[0,2,"#36262796"]]) {
    x.save(); x.translate(0,dy); x.lineJoin="round";
    x.lineWidth=width; x.strokeStyle=tint; x.stroke(rock); x.restore();
  }
  x.restore();
}

function buildSoilBg(seed) {
  const rnd = Sim.mulberry32(seed * 13 + 5);
  const c = makeCanvas(NEST_W, NEST_H);
  const x = c.getContext("2d");
  const top = NEST.surfaceRows * CS;
  // Sky and lawn strip.
  const sky = x.createLinearGradient(0, 0, 0, top);
  sky.addColorStop(0, "#69aca6");
  sky.addColorStop(1, "#ffedb2");
  x.fillStyle = sky;
  x.fillRect(0, 0, NEST_W, top);
  // Paint whole horizons across the grid. Unequal slopes expose lenses of clay.
  const soils = ["#422e24","#68402b","#905433","#ac6940","#85452e",
    "#71372b","#8a4632","#663531","#503033","#402831","#32232b"];
  for (let i=0; i<soils.length; i++) {
    const base = top + [0,18,49,99,157,215,246,317,383,462,537][i];
    x.fillStyle = soils[i];
    x.beginPath();
    x.moveTo(0,NEST_H);
    for (let a=0; a<=NEST_W; a+=4) {
      const wave = 12*Math.sin(a/96+i*.84) + 5*Math.cos(a/33+i) + rnd()*3;
      x.lineTo(a,base + (i ? wave : 0));
    }
    x.lineTo(NEST_W,NEST_H);
    x.fill();
  }
  // Diffuse patches, gravel and thin streaks of mineral sediment.
  for (let i=0; i<380; i++) {
    const a=rnd()*NEST_W, b=top+rnd()*(NEST_H-top), r=14+rnd()*78;
    const shade=x.createRadialGradient(a,b,0,a,b,r);
    shade.addColorStop(0,i%3 ? "#1b0b1929" : "#ffbd6338");
    shade.addColorStop(1,"transparent");
    x.fillStyle=shade;
    x.fillRect(a-r,Math.max(top,b-r),2*r,b+r-Math.max(top,b-r));
  }
  for (let i=0;i<12500;i++) {
    const a=rnd()*NEST_W, b=top+3+rnd()*(NEST_H-top), r=.45+Math.pow(rnd(),6)*3;
    oval(x,a,b,r*1.35,r*.78,i%3 ? "#1d101631" : "#ffdc9b33");
    if (r>2.4) oval(x,a-.6,b-1,r,.55,"#ffcc8044");
  }
  const hair=Sim.mulberry32(seed^1977);
  // Tapered root systems, with finer branches near the tips.
  function root(a,b,angle,length,width) {
    for(let j=0;j<9;j++) {
      angle=angle*.88+(rnd()-.5)*.58;
      const u=a+Math.sin(angle)*length/9, v=b+Math.cos(angle)*length/9;
      x.lineWidth=width*(1-j/10);
      x.strokeStyle=width>1.5 ? "#ca9059ba" : "#e5b77d91";
      x.beginPath(); x.moveTo(a,b); x.lineTo(u,v); x.stroke();
      if(width<1.1 && j>2) {
        x.lineWidth=.45; x.strokeStyle="#ffe6a57a";
        for(const side of [-1,1]) {
          x.beginPath(); x.moveTo(u,v);
          x.quadraticCurveTo(u+side*2,v,u+side*(2+hair()*3),v+hair()*4); x.stroke();
        }
      }
      if (width>1 && j%3===1) root(u,v,angle+(j===4 ? -1 : 1),length*.39,width*.42);
      a=u; b=v;
    }
  }
  x.lineCap="round";
  for(let i=0;i<49;i++) root(rnd()*NEST_W,top,rnd()-.5,22+rnd()**3*150,1+rnd()*3);
  // Silhouettes behind the turf and flowering stems at the cut edge.
  for(let a=0;a<NEST_W;a+=8) oval(x,a,top-6,13,6+rnd()*16,"#5e873b55");
  for(let a=0;a<NEST_W;a+=2) {
    const h=4+rnd()*17;
    x.fillStyle=["#294d36","#537031","#92ac41","#b1bc52"][Math.floor(rnd()*4)];
    x.beginPath(); x.moveTo(a-3,top+2);
    x.quadraticCurveTo(a,top-5,a+rnd()*12-6,top-h);
    x.lineTo(a+2,top+3); x.fill();
    oval(x,a,top+2+rnd()*4,3,2,"#415428");
    if (rnd()<.023 && Math.abs(a-NEST.entranceCol*CS)>48) {
      x.fillStyle="#49672c"; x.fillRect(a,top-30,2,26);
      blossom(x,a,top-30,5+rnd()*4);
    }
  }
  earthGrain=makeEarthGrain(seed);
  x.save();
  x.beginPath(); x.rect(0,top,NEST_W,NEST_H-top); x.clip();
  x.globalCompositeOperation="overlay";
  x.globalAlpha=.53;
  x.drawImage(earthGrain,0,0);
  x.restore();
  weatheredStone(x,rnd);
  return c;
}

// Cache light that depends on geometry. Only its intensity varies with the clock.
const shaftX=(NEST.entranceCol+.5)*CS;
const groundY=NEST.surfaceRows*CS;
const shaftLight=makeCanvas(128,CS*11);
const condensation=[];
const subtleMotion=window.matchMedia("(prefers-reduced-motion: reduce)");

function bakeEntrance(cut) {
  const m=shaftLight.getContext("2d");
  m.clearRect(0,0,shaftLight.width,shaftLight.height);
  m.save();
  m.translate(64-shaftX,-groundY);
  m.clip(cut);
  m.translate(shaftX,groundY);
  // The narrow entrance admits a shaft of light that fades into the first chamber.
  const falloff=m.createLinearGradient(0,0,0,CS*9);
  falloff.addColorStop(0,"#fffedabf");
  falloff.addColorStop(.47,"#ffe49a66");
  falloff.addColorStop(1,"#ffd48200");
  m.fillStyle=falloff;
  m.beginPath(); m.moveTo(-5,0); m.lineTo(5,0);
  m.lineTo(11,CS*9); m.lineTo(-9,CS*9); m.fill();
  const bounce=m.createRadialGradient(0,CS*7,1,0,CS*7,46);
  bounce.addColorStop(0,"#ffde8757"); bounce.addColorStop(1,"#ffce7000");
  m.fillStyle=bounce; m.fillRect(-48,CS*4,96,96);
  m.restore();
}

function drawNestLight(g) {
  const {daylight,hour,minute}=Sim.clock(g);
  const night=1-daylight;
  const dusk=Math.max(0,1-Math.abs(daylight-.5)*3.4);
  ctx.save();
  const air=ctx.createLinearGradient(0,0,0,groundY+CS*10);
  air.addColorStop(0,"rgba(9,16,53,"+night*.86+")");
  air.addColorStop(.23,"rgba(24,19,52,"+night*.58+")");
  air.addColorStop(1,"rgba(37,20,45,0)");
  ctx.fillStyle=air;
  ctx.fillRect(0,0,NEST_W,groundY+CS*10);
  if(dusk>0) {
    const horizon=ctx.createLinearGradient(0,0,0,groundY*2);
    horizon.addColorStop(0,"#ff955500");
    horizon.addColorStop(.42,hour<12?"#ffbe7166":"#fa763f70");
    horizon.addColorStop(1,"#ff975000");
    ctx.globalAlpha=dusk; ctx.fillStyle=horizon;
    ctx.fillRect(0,0,NEST_W,groundY*2);
  }
  ctx.globalAlpha=daylight;
  ctx.drawImage(shaftLight,shaftX-64,groundY);
  // Low, directional light along the exposed rim of the mound.
  const offset=Math.max(-1,Math.min(1,(hour+minute/60-12)/6))*17;
  const rim=ctx.createRadialGradient(shaftX+offset,groundY-11,0,shaftX+offset,groundY-11,32);
  rim.addColorStop(0,"#ffdf8c8a"); rim.addColorStop(1,"#ffc36100");
  ctx.fillStyle=rim;
  ctx.fillRect(shaftX-52,groundY-44,104,78);
  ctx.globalAlpha=1;
  for(const d of condensation) {
    const glint=subtleMotion.matches ? .45 : Math.pow(.5+.5*Math.cos(g.t*.95+d.phase),5);
    ctx.globalAlpha=.35+.6*glint;
    oval(ctx,d.x-.42,d.y-.5,.55+glint*.39,.43,"#e9ffff");
  }
  ctx.restore();
}

function rebuildTunnels() {
  if (!tunnelLayer) tunnelLayer = makeCanvas(NEST_W, NEST_H);
  const x = tunnelLayer.getContext("2d");
  x.clearRect(0, 0, NEST_W, NEST_H);
  x.drawImage(soilBg, 0, 0);
  const cells = game.nest.cells;
  const open = (c, r) => c >= 0 && r >= 0 && c < NEST.cols && r < NEST.rows && cells[r * NEST.cols + c] === Sim.OPEN;
  const cut=terrainOutline(open,game.seed,false);
  bakeEntrance(cut);
  condensation.length=0;
  // Cool the soil progressively, keeping excavated clay light enough for silhouettes.
  const depth=x.createLinearGradient(0,groundY,0,NEST_H);
  depth.addColorStop(0,"#271a3000");
  depth.addColorStop(.52,"#24172b29");
  depth.addColorStop(1,"#130f234f");
  x.fillStyle=depth;
  x.fillRect(0,groundY,NEST_W,NEST_H-groundY);
  const floors=[];
  for(let r=0;r<NEST.rows;r++) for(let c=0;c<NEST.cols;c++) {
    if(open(c,r) && !open(c,r+1)) floors.push([c*CS,r*CS]);
  }
  x.save();
  x.lineJoin="round";
  for (const [width,tint] of [[10,"#210e163d"],[5,"#381b1ac0"],[2,"#80412a"]]) {
    x.lineWidth=width; x.strokeStyle=tint; x.stroke(cut);
  }
  x.clip(cut);
  const clay=x.createLinearGradient(0,0,0,NEST_H);
  clay.addColorStop(0,"#ffc77d");
  clay.addColorStop(.45,"#da9358");
  clay.addColorStop(.74,"#c4845d");
  clay.addColorStop(1,"#ac7664");
  x.fillStyle=clay; x.fillRect(0,0,NEST_W,NEST_H);
  for(const room of game.nest.rooms) {
    if (!room.built) continue;
    x.save(); x.clip(roomPath(room));
    const a=(room.c+room.w/2)*CS, b=(room.r+room.h/2)*CS;
    const glow=x.createRadialGradient(a,b,3,a,b,Math.max(room.w,room.h)*CS*.55);
    glow.addColorStop(0,ROOM_STYLE[room.type].light);
    glow.addColorStop(1,"transparent");
    x.fillStyle=glow;
    x.fillRect(room.c*CS,room.r*CS,room.w*CS,room.h*CS);
    const floor=(room.r+room.h)*CS-5;
    const fibers=Sim.mulberry32(game.seed+room.c+room.r*NEST.cols);
    for (let i=0;i<room.w*4;i++) {
      const u=room.c*CS+5+fibers()*(room.w*CS-10);
      const v=floor-fibers()*4;
      if (room.type==="barracks") {
        oval(x,u,v,3,2,"#78372a");
        oval(x,u-1,v-1,2,1,"#bd7451");
      } else {
        x.strokeStyle=i%2 ? "#ffdf9bb8" : "#95522982";
        x.lineWidth=.85;
        x.beginPath(); x.moveTo(u-4,v);
        x.quadraticCurveTo(u,v+2,u+5,v-fibers()*3); x.stroke();
      }
    }
    x.restore();
  }
  x.save();
  x.globalCompositeOperation="overlay";
  x.globalAlpha=.49;
  x.drawImage(earthGrain,0,0);
  x.restore();
  // Cast the ceiling shadow from the outside of the merged silhouette.
  // Reuse the inverse mask as excavation progresses.
  if (!shadowMask) shadowMask=makeCanvas(NEST_W,NEST_H);
  const m=shadowMask.getContext("2d");
  m.globalCompositeOperation="source-over";
  m.fillStyle="#34171a"; m.fillRect(0,0,NEST_W,NEST_H);
  m.globalCompositeOperation="destination-out"; m.fill(cut);
  // The inverse mask shades tight corners from every direction. A second,
  // offset pass darkens ceilings and catches reflected light at the floor.
  for(const [color,blur,dy] of [["#260f2299",12,0],["#451b18bf",4,2.2],["#ffbf6580",3,-1.8]]) {
    x.shadowColor=color; x.shadowBlur=blur; x.shadowOffsetY=dy;
    x.drawImage(shadowMask,0,0);
  }
  x.shadowColor="transparent";
  x.shadowOffsetY=x.shadowBlur=0;
  // Deposits cling to exposed ceilings and sidewalls, never across open floors.
  for(let r=12;r<NEST.rows;r++) for(let c=0;c<NEST.cols;c++) {
    if(!open(c,r)) continue;
    const rnd=Sim.mulberry32(game.seed ^ (r*NEST.cols+c)*7919);
    const ceiling=!open(c,r-1);
    const side=!open(c-1,r) ? -1 : !open(c+1,r) ? 1 : 0;
    if((!ceiling && !side) || rnd()>.09+.42*r/NEST.rows) continue;
    const px=c*CS+8+(ceiling ? rnd()*6-3 : side*5);
    const py=r*CS+(ceiling ? 3.4 : 6+rnd()*5);
    const radius=.82+rnd()*1.04;
    oval(x,px,py,radius,radius*1.35,"#3836389e");
    oval(x,px,py+.38,radius*.82,radius,"#9fcdd799");
    oval(x,px+.2,py+radius*.88,radius*.6,.36,"#dbf2dcc2");
    condensation.push({x:px,y:py,phase:rnd()*Math.PI*2});
  }
  for(const [a,b] of floors) {
    const grit=Sim.mulberry32(game.seed+a+b*NEST_W);
    for(let j=0;j<8;j++) {
      const u=a+grit()*16,v=b+12+grit()*3;
      oval(x,u,v,.5+grit()*1.7,.4+grit(),j%2 ? "#6c37289c" : "#ffe29a95");
    }
  }
  x.restore();
  // Entrance mound on the lawn.
  const ex = NEST.entranceCol * CS + CS / 2, ey = NEST.surfaceRows * CS;
  const mg = x.createRadialGradient(ex, ey, 2, ex, ey, 34);
  mg.addColorStop(0, "#9a6a3c");
  mg.addColorStop(1, "#6e4626");
  x.fillStyle = mg;
  x.beginPath();
  x.ellipse(ex, ey, 34, 14, 0, Math.PI, 0);
  x.fill();
  x.fillStyle = "#1c0f07";
  x.beginPath();
  x.ellipse(ex, ey - 1, 7, 4, 0, 0, Math.PI * 2);
  x.fill();
  tunnelVersion = game.nest.version;
}

// ---------------------------------------------------------------- art: creatures

// Cache the cuticle at field-guide resolution. Legs and feelers move independently.
const antBodies = new Map();
function antBody(color, queen, major) {
  const key = color + (queen ? "queen" : major ? "major" : "worker");
  if (antBodies.has(key)) return antBodies.get(key);
  const c = makeCanvas(288, 96);
  const x = c.getContext("2d");
  x.setTransform(16, 0, 0, 16, 144, 48);
  function shell(cx, w, h) {
    const light = x.createLinearGradient(0, -h, 0, h);
    light.addColorStop(0, "#170e0a");
    light.addColorStop(.23, color);
    light.addColorStop(.6, color);
    light.addColorStop(1, "#130e0d");
    oval(x, cx, 0, w, h, light);
    x.lineWidth = .12;
    x.strokeStyle = "#160b08ba";
    x.stroke();
    oval(x, cx - w*.12, -h*.49, w*.61, h*.23, "#ffdfab38");
    oval(x, cx - w*.32, -h*.55, w*.23, h*.08, "#fff2cc88");
  }
  // One waist node connects the mesosoma to the gaster.
  const w = queen ? 3.1 : 2.05, h = queen ? 2.26 : 1.52;
  const center = -2.43 - w;
  oval(x, -1.95, 0, 1.16, .32, color);
  shell(center, w, h);
  for (const offset of [-.55, -.14, .3]) {
    const r = h * Math.sqrt(1-offset*offset);
    const a = center + offset*w;
    x.beginPath();
    x.moveTo(a,-r);
    x.quadraticCurveTo(a-.66,0,a,r);
    x.strokeStyle = "#ffcf853b";
    x.stroke();
  }
  shell(-1.99,.45,.54);
  shell(-.18,1.46,queen ? 1.43 : .87);
  shell(.86,.82,queen ? 1.25 : 1.02);
  shell(major ? 3.26 : 2.94,major ? 1.84 : 1.45,major ? 2.03 : 1.34);
  for (const sign of [-1,1]) {
    const y = sign*(major ? 1.72 : 1.09);
    oval(x,3.25,y,.36,.26,"#090709");
    oval(x,3.34,y-.06,.1,.08,"#fff6c9");
  }
  antBodies.set(key,c);
  return c;
}

function drawAnt(x, px, py, heading, color, scale, walk, opts = {}) {
  const { queen = false, soldier = false, sense = walk } = opts;
  x.save();
  x.translate(px, py);
  x.rotate(heading);
  x.scale(scale, scale);
  if (opts.shadow !== false) oval(x,-.7,1.1,6,2,"#21130540");
  x.lineCap = x.lineJoin = "round";
  x.strokeStyle = color;
  x.lineWidth = .52;
  x.beginPath();
  // Front and hind legs move together with the opposite middle leg.
  for (let pair=-1; pair<=1; pair++) {
    for (const side of [-1,1]) {
      const phase = side * (pair === 0 ? -1 : 1);
      const stride = queen ? 0 : Math.sin(walk*2)*phase;
      const lift = queen ? 0 : Math.max(0, Math.cos(walk*2)*phase);
      const foot = pair*3.58 + stride*1.16;
      const reach = side*(4.65 - .54*Math.abs(pair) - lift*.72);
      x.moveTo(pair*.97,0);
      x.lineTo(pair*1.25,side*1.24);
      x.lineTo(pair*2.36 + stride*.61 + .4,side*2.8);
      x.lineTo(foot,reach);
      x.lineTo(foot + pair*.8-.25,reach+side*.32);
    }
  }
  x.stroke();
  const tip = soldier ? 4.68 : 4.04;
  for (const side of [-1,1]) {
    x.beginPath();
    x.lineWidth = soldier ? .64 : .38;
    x.moveTo(tip-.23,side*.66);
    x.quadraticCurveTo(tip+(soldier ? 1.7 : 1.03),side*.84,tip+(soldier ? 1.46 : .92),side*.09);
    x.stroke();
  }
  x.drawImage(antBody(color,queen,soldier),-9,-3,18,6);
  x.lineWidth = .32;
  for (const side of [-1,1]) {
    const sweep = Math.sin(sense*3.2 + side*1.2);
    x.beginPath();
    x.moveTo(tip-.38, side*.54);
    x.lineTo(tip+.8, side*(2.64+sweep*.44));
    x.quadraticCurveTo(tip+2.14, side*(2.54+sweep*.84),tip+3.12,side*(1.64+sweep*1.13));
    x.stroke();
  }
  if (opts.carry) {
    oval(x,tip+1.66,0,1.6,1.22,opts.carryColor || "#e9c481");
    x.lineWidth=.25;
    x.strokeStyle="#593117";
    x.stroke();
    oval(x,tip+1.33,-.46,.8,.28,"#fff1bb");
  }
  x.restore();
}

function drawSpider(x, s, t) {
  x.save();
  x.translate(s.x, s.y);
  x.fillStyle = "rgba(0,0,0,0.25)";
  x.beginPath(); x.ellipse(4, 6, 26, 20, s.heading, 0, Math.PI * 2); x.fill();
  x.rotate(s.heading);
  x.strokeStyle = "#3a2412";
  x.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    for (const side of [-1, 1]) {
      const sw = Math.sin(s.walk * 1.6 + i * 1.7 + (side > 0 ? 1.2 : 0)) * 4;
      const base = 3 - i * 2.2;
      x.lineWidth = 2.4;
      x.beginPath();
      x.moveTo(base, side * 3);
      const kx = base + (i - 1.5) * 6 + sw, ky = side * 15;
      x.lineTo(kx, ky);
      x.lineWidth = 1.7;
      x.lineTo(kx + (i - 1.5) * 7 + sw * 0.6, side * 24);
      x.stroke();
    }
  }
  // Abdomen with stripes.
  const g = x.createRadialGradient(-12, -3, 2, -11, 0, 12);
  g.addColorStop(0, "#8a6440");
  g.addColorStop(1, "#3b2613");
  x.fillStyle = g;
  x.beginPath(); x.ellipse(-11, 0, 12, 9, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = "rgba(225,200,150,0.6)";
  x.beginPath(); x.ellipse(-11, 0, 9, 2, 0, 0, Math.PI * 2); x.fill();
  // Head-thorax.
  x.fillStyle = "#4b311a";
  x.beginPath(); x.ellipse(3, 0, 8, 7, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = "rgba(225,200,150,0.55)";
  x.beginPath(); x.ellipse(3, 0, 6, 1.6, 0, 0, Math.PI * 2); x.fill();
  // Eyes.
  x.fillStyle = "#0b0502";
  for (const [ex, ey, r] of [[9, -2.2, 1.6], [9, 2.2, 1.6], [10.5, -1, 1], [10.5, 1, 1]]) { x.beginPath(); x.arc(ex, ey, r, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = "rgba(255,255,255,0.7)";
  x.beginPath(); x.arc(8.6, -2.6, 0.5, 0, Math.PI * 2); x.arc(8.6, 1.8, 0.5, 0, Math.PI * 2); x.fill();
  x.restore();
  if (s.hp < s.maxHp) healthBar(x, s.x, s.y - 30, 34, s.hp / s.maxHp, "#e0446a");
  if (s.state === "eat") label(x, "crunch!", s.x, s.y - 38, "#ffe6c4", 10);
  void t;
}

function drawBee(x, b, t) {
  const flying = b.state !== "sting";
  const lift = flying ? 14 : 2;
  x.fillStyle = "rgba(0,0,0,0.2)";
  x.beginPath(); x.ellipse(b.x + lift * 0.6, b.y + lift, 5, 3, 0, 0, Math.PI * 2); x.fill();
  x.save();
  x.translate(b.x, b.y);
  const ang = b.state === "dive" && b.target ? Math.atan2(b.target.y - b.y, b.target.x - b.x) : Math.sin(b.phase * 3) * 0.6;
  x.rotate(ang);
  const flap = Math.sin(t * 60 + b.id) * 0.5;
  x.fillStyle = "rgba(230,245,255,0.75)";
  x.strokeStyle = "rgba(90,110,140,0.6)";
  x.lineWidth = 0.5;
  for (const side of [-1, 1]) {
    x.beginPath(); x.ellipse(0, side * 4, 4.5, 2.4, side * (0.6 + flap), 0, Math.PI * 2); x.fill(); x.stroke();
  }
  x.fillStyle = "#f5c518";
  x.beginPath(); x.ellipse(0, 0, 6, 3.6, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#1e1608";
  x.fillRect(-3, -3.5, 1.6, 7);
  x.fillRect(0.2, -3.6, 1.6, 7.2);
  x.beginPath(); x.arc(5, 0, 2.2, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.moveTo(-6, 0); x.lineTo(-8.5, 0); x.lineWidth = 1; x.strokeStyle = "#1e1608"; x.stroke();
  x.restore();
}

function drawHuman(x, h, t) {
  if (h.phase === "warn") return;
  const S = 2.6; // sneaker scale: a person towers over the lawn
  // Old footprints.
  for (const b of h.boots) {
    const a = Math.max(0, 1 - b.t / 4);
    if (a <= 0) continue;
    x.save();
    x.translate(b.x, b.y);
    x.rotate(b.a);
    x.scale(S, S);
    x.fillStyle = `rgba(60,40,20,${0.25 * a})`;
    sneakerPath(x, 1);
    x.fill();
    x.restore();
  }
  // The giant: a huge soft shadow and two sneakers.
  const sx = h.x, sy = h.y;
  const g = x.createRadialGradient(sx, sy, 20, sx, sy, 260);
  g.addColorStop(0, "rgba(0,0,0,0.45)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.beginPath(); x.ellipse(sx, sy, 260, 190, h.heading, 0, Math.PI * 2); x.fill();
  const phase = Math.max(0, Math.min(1, h.stepT / 0.9));
  for (const side of [-1, 1]) {
    const lifted = (side > 0) !== Boolean(h.foot);
    const lift = lifted && h.phase !== "spray" ? Math.sin(phase * Math.PI) * 26 : 0;
    const reach = lifted ? Sim.BOOT_REACH * 0.2 : Sim.BOOT_REACH;
    const fx2 = sx + Math.cos(h.heading + Math.PI / 2) * Sim.BOOT_SPREAD * side + Math.cos(h.heading) * reach;
    const fy2 = sy + Math.sin(h.heading + Math.PI / 2) * Sim.BOOT_SPREAD * side + Math.sin(h.heading) * reach;
    x.save();
    x.translate(fx2, fy2 - lift);
    x.rotate(h.heading);
    const sc = S * (1 + lift * 0.008);
    x.scale(sc, sc);
    x.fillStyle = "rgba(0,0,0,0.3)";
    x.save(); x.translate(4, 6 + lift); sneakerPath(x, 1); x.fill(); x.restore();
    const sg = x.createLinearGradient(0, -10, 0, 10);
    sg.addColorStop(0, "#f3f3f0");
    sg.addColorStop(1, "#b9bcc2");
    x.fillStyle = sg;
    sneakerPath(x, 1);
    x.fill();
    x.strokeStyle = "#5a5f68";
    x.lineWidth = 1.2;
    x.stroke();
    x.fillStyle = "#2d6fc0";
    x.beginPath(); x.ellipse(2, 0, 10, 4, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = "#fff";
    x.lineWidth = 1;
    for (let k = -2; k <= 6; k += 4) { x.beginPath(); x.moveTo(k, -3); x.lineTo(k + 2, 3); x.stroke(); }
    x.restore();
  }
  // Spray mist.
  if (h.spraying > 0) {
    const nx = sx + Math.cos(h.heading) * 120, ny = sy + Math.sin(h.heading) * 120;
    const mg = x.createRadialGradient(nx, ny, 4, nx, ny, 90);
    mg.addColorStop(0, `rgba(220,255,160,${0.6 * h.spraying})`);
    mg.addColorStop(1, "rgba(220,255,160,0)");
    x.fillStyle = mg;
    x.beginPath(); x.arc(nx, ny, 90, 0, Math.PI * 2); x.fill();
  }
  label(x, "⚠ EXTERMINATOR", sx, sy - 120, "#ffe14a", 18, true);
  void t;
}

function sneakerPath(x) {
  x.beginPath();
  x.moveTo(-20, -7);
  x.quadraticCurveTo(-24, 0, -20, 7);
  x.lineTo(12, 9);
  x.quadraticCurveTo(26, 8, 26, 0);
  x.quadraticCurveTo(26, -8, 12, -9);
  x.closePath();
}

function healthBar(x, px, py, w, frac, color) {
  x.fillStyle = "rgba(0,0,0,0.6)";
  x.fillRect(px - w / 2 - 1, py - 1, w + 2, 5);
  x.fillStyle = color;
  x.fillRect(px - w / 2, py, w * Math.max(0, frac), 3);
}

function label(x, text, px, py, color = "#fff", size = 11, bold = false) {
  x.font = `${bold ? "bold " : ""}${size}px Verdana, Tahoma, sans-serif`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.lineWidth = 3;
  x.strokeStyle = "rgba(0,0,0,0.75)";
  x.strokeText(text, px, py);
  x.fillStyle = color;
  x.fillText(text, px, py);
}

// ---------------------------------------------------------------- art: food & things

const FOOD_COLORS = { nectar: "#ffe36e", crumbs: "#e2c07e", seed: "#8a5a2b", berry: "#9c1f4a", sugar: "#ffffff", beetle: "#2c5a3a", corpse: "#3b2a1c", bee: "#f5c518", spider: "#4b311a", sandwich: "#e8c88a", apple: "#d9e7a0", cookie: "#b4793a", larder: "#c9a35d" };

function drawFood(x, f, t) {
  const amt = Math.max(0, f.amount);
  const s = Math.sqrt(amt + 1);
  const { x: px, y: py } = f;
  switch (f.kind) {
    case "nectar": {
      const hue = [330, 280, 45, 200, 15, 300][f.id % 6];
      x.fillStyle = "rgba(0,0,0,0.2)";
      x.beginPath(); x.arc(px + 3, py + 4, 15, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#3d6b22"; x.lineWidth = 3;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + 10, py + 18); x.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + f.id;
        x.fillStyle = `hsl(${hue} 75% ${62 + (k % 2) * 8}%)`;
        x.beginPath(); x.ellipse(px + Math.cos(a) * 8, py + Math.sin(a) * 8, 7, 4.5, a, 0, Math.PI * 2); x.fill();
      }
      const full = amt / (f.max || 14);
      const g = x.createRadialGradient(px, py, 0, px, py, 6);
      g.addColorStop(0, `rgba(255,250,170,${0.4 + full * 0.6})`);
      g.addColorStop(1, `rgba(230,170,20,${0.5 + full * 0.5})`);
      x.fillStyle = g;
      x.beginPath(); x.arc(px, py, 4 + full * 2.5, 0, Math.PI * 2); x.fill();
      return;
    }
    case "sugar": {
      const w = 4 + s * 1.6;
      x.fillStyle = "rgba(0,0,0,0.25)"; x.fillRect(px - w / 2 + 2, py - w / 2 + 3, w, w);
      x.fillStyle = "#fdfdfb"; x.fillRect(px - w / 2, py - w / 2, w, w);
      x.fillStyle = "#e3e6ea"; x.fillRect(px - w / 2, py + w / 2 - 3, w, 3);
      x.fillStyle = "rgba(255,255,255,0.9)";
      for (let k = 0; k < 5; k++) x.fillRect(px - w / 2 + ((k * 7) % w), py - w / 2 + ((k * 5) % w), 1.5, 1.5);
      return;
    }
    case "berry": {
      const r = 3 + s * 0.9;
      x.fillStyle = "rgba(0,0,0,0.25)"; x.beginPath(); x.arc(px + 2, py + 3, r, 0, Math.PI * 2); x.fill();
      const g = x.createRadialGradient(px - r * 0.4, py - r * 0.4, 0.5, px, py, r);
      g.addColorStop(0, "#ff7aa6"); g.addColorStop(0.4, "#b0215a"); g.addColorStop(1, "#4e0624");
      x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#3d6b22"; x.beginPath(); x.ellipse(px, py - r, 3, 1.5, 0.3, 0, Math.PI * 2); x.fill();
      return;
    }
    case "sandwich": {
      const r = 6 + s * 2;
      x.fillStyle = "rgba(0,0,0,0.25)"; tri(x, px + 3, py + 4, r); x.fill();
      x.fillStyle = "#6fb83a"; tri(x, px, py, r + 2); x.fill();
      x.fillStyle = "#e9c98e"; tri(x, px, py, r); x.fill();
      x.strokeStyle = "#a87a3a"; x.lineWidth = 2.5; tri(x, px, py, r); x.stroke();
      return;
    }
    case "apple": {
      const r = 4 + s * 1.2;
      x.fillStyle = "rgba(0,0,0,0.25)"; x.beginPath(); x.ellipse(px + 3, py + 4, r * 0.8, r * 1.3, 0.4, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#c9302c"; x.beginPath(); x.ellipse(px, py - r * 0.9, r * 0.9, r * 0.45, 0.4, 0, Math.PI * 2); x.ellipse(px, py + r * 0.9, r * 0.9, r * 0.45, 0.4, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#f2efc0"; x.beginPath(); x.ellipse(px, py, r * 0.55, r * 1.05, 0.4, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#3a1f0c"; x.beginPath(); x.ellipse(px, py, 1.4, 2.4, 0.4, 0, Math.PI * 2); x.fill();
      return;
    }
    case "cookie": {
      const r = 4 + s * 1.3;
      x.fillStyle = "rgba(0,0,0,0.25)"; x.beginPath(); x.arc(px + 2, py + 3, r, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#c78a45"; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#3e2410";
      for (let k = 0; k < 6; k++) { const a = k * 2.4; x.beginPath(); x.arc(px + Math.cos(a) * r * 0.55, py + Math.sin(a) * r * 0.55, 1.4, 0, Math.PI * 2); x.fill(); }
      return;
    }
    case "beetle":
    case "corpse":
    case "bee":
    case "spider": {
      const r = f.kind === "spider" ? 12 : f.kind === "beetle" ? 6 : 3;
      x.strokeStyle = f.kind === "bee" ? "#1e1608" : "#20150c";
      x.lineWidth = f.kind === "spider" ? 2 : 0.8;
      for (let k = 0; k < (f.kind === "spider" ? 8 : 6); k++) {
        const a = (k / (f.kind === "spider" ? 8 : 6)) * Math.PI * 2 + f.id;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * r * 1.7, py + Math.sin(a) * r * 1.7); x.stroke();
      }
      x.fillStyle = FOOD_COLORS[f.kind];
      x.beginPath(); x.ellipse(px, py, r, r * 0.75, f.id, 0, Math.PI * 2); x.fill();
      if (f.kind === "beetle") { x.fillStyle = "rgba(160,255,200,0.35)"; x.beginPath(); x.ellipse(px - 1, py - 1, r * 0.5, r * 0.3, f.id, 0, Math.PI * 2); x.fill(); }
      return;
    }
    default: {
      // Crumbs, seeds, larders: a little heap of bits.
      const n = Math.min(14, 2 + Math.ceil(amt / 2.5));
      const color = FOOD_COLORS[f.kind] || "#e2c07e";
      for (let k = 0; k < n; k++) {
        const a = k * 2.399 + f.id, rr = Math.sqrt(k) * 2.4;
        const qx = px + Math.cos(a) * rr, qy = py + Math.sin(a) * rr;
        x.fillStyle = "rgba(0,0,0,0.25)";
        x.fillRect(qx + 1, qy + 1.5, 3, 2.4);
        x.fillStyle = color;
        if (f.kind === "seed") { x.beginPath(); x.ellipse(qx, qy, 2.2, 1.3, a, 0, Math.PI * 2); x.fill(); }
        else x.fillRect(qx - 1.5, qy - 1.2, 3, 2.4);
      }
    }
  }
  void t;
}

function tri(x, px, py, r) {
  x.beginPath();
  x.moveTo(px - r, py + r * 0.7);
  x.lineTo(px + r, py + r * 0.7);
  x.lineTo(px, py - r);
  x.closePath();
}

function drawMound(x, col, t) {
  const { x: px, y: py } = col.entrance;
  if (!col.alive) {
    x.fillStyle = "rgba(40,25,12,0.7)";
    x.beginPath(); x.ellipse(px, py, 22, 14, 0.3, 0, Math.PI * 2); x.fill();
    label(x, `${col.name.replace(" colony", "")} (fallen)`, px, py - 26, "#d8d0c0", 10);
    return;
  }
  x.fillStyle = "rgba(0,0,0,0.3)";
  x.beginPath(); x.ellipse(px + 4, py + 6, 30, 24, 0, 0, Math.PI * 2); x.fill();
  const g = x.createRadialGradient(px - 8, py - 8, 2, px, py, 30);
  g.addColorStop(0, "#b98b58");
  g.addColorStop(0.7, "#8a5f34");
  g.addColorStop(1, "#6a4524");
  x.fillStyle = g;
  x.beginPath(); x.arc(px, py, 28, 0, Math.PI * 2); x.fill();
  x.fillStyle = "rgba(60,35,15,0.6)";
  for (let k = 0; k < 26; k++) {
    const a = k * 2.4, r = 10 + ((k * 37) % 17);
    x.fillRect(px + Math.cos(a) * r, py + Math.sin(a) * r, 2, 2);
  }
  x.fillStyle = "#120a04";
  x.beginPath(); x.ellipse(px, py, 7, 6, 0, 0, Math.PI * 2); x.fill();
  // Colour flag so you can tell the nests apart.
  x.strokeStyle = "#3a2a1a";
  x.lineWidth = 1.5;
  x.beginPath(); x.moveTo(px + 20, py - 4); x.lineTo(px + 20, py - 34); x.stroke();
  x.fillStyle = col.isPlayer ? "#f3f3f3" : col.color;
  const wave = Math.sin(t * 3 + col.id) * 2;
  x.beginPath(); x.moveTo(px + 20, py - 34); x.lineTo(px + 36, py - 30 + wave); x.lineTo(px + 20, py - 25); x.fill();
  label(x, col.isPlayer ? "Your nest" : col.name.replace(" colony", ""), px, py + 40, col.isPlayer ? "#fff" : col.id === 1 ? "#ffb39f" : "#ffe08a", 11, true);
  if (col.nestHp < 99.5) healthBar(x, px, py + 50, 44, col.nestHp / 100, "#4c8fd1");
  if (col.sieged) {
    x.strokeStyle = `rgba(255,60,30,${0.5 + 0.5 * Math.sin(t * 8)})`;
    x.lineWidth = 3;
    x.beginPath(); x.arc(px, py, 38, 0, Math.PI * 2); x.stroke();
  }
}

function drawFlag(x, m, color, t, text) {
  const { x: px, y: py } = m;
  const pulse = (t * 1.2) % 1;
  x.strokeStyle = color;
  x.globalAlpha = 1 - pulse;
  x.lineWidth = 2;
  x.beginPath(); x.ellipse(px, py, 10 + pulse * 40, 6 + pulse * 24, 0, 0, Math.PI * 2); x.stroke();
  x.globalAlpha = 1;
  x.fillStyle = "rgba(0,0,0,0.3)";
  x.beginPath(); x.ellipse(px + 3, py + 2, 6, 3, 0, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "#e8e2d0";
  x.lineWidth = 2;
  x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - 34); x.stroke();
  const wave = Math.sin(t * 4) * 3;
  x.fillStyle = color;
  x.beginPath(); x.moveTo(px, py - 34); x.quadraticCurveTo(px + 12, py - 34 + wave, px + 22, py - 28); x.quadraticCurveTo(px + 12, py - 22 - wave, px, py - 22); x.fill();
  x.strokeStyle = "rgba(0,0,0,0.5)"; x.lineWidth = 1; x.stroke();
  label(x, text, px, py + 12, "#fff", 10, true);
}

// ---------------------------------------------------------------- render: yard

function camFor(v) { return cams[v]; }

function screenToWorld(sx, sy, v = view) {
  const cam = camFor(v);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  return { x: cam.x + (sx - w / 2) / cam.zoom, y: cam.y + (sy - h / 2) / cam.zoom };
}

function applyCam(v) {
  const cam = camFor(v);
  const dpr = canvas.width / Math.max(1, canvas.clientWidth);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, dpr * (w / 2 - cam.x * cam.zoom), dpr * (h / 2 - cam.y * cam.zoom));
}

function clampCam(v) {
  const cam = camFor(v);
  const W = v === "yard" ? WORLD.w : NEST_W, H = v === "yard" ? WORLD.h : NEST_H;
  const minZoom = v === "yard" ? 0.35 : 0.5;
  cam.zoom = Math.min(3, Math.max(minZoom, cam.zoom));
  const halfW = canvas.clientWidth / 2 / cam.zoom, halfH = canvas.clientHeight / 2 / cam.zoom;
  cam.x = halfW * 2 >= W ? W / 2 : Math.min(W - halfW + 40, Math.max(halfW - 40, cam.x));
  cam.y = halfH * 2 >= H ? H / 2 : Math.min(H - halfH + 40, Math.max(halfH - 40, cam.y));
}

function renderYard(t) {
  const g = game;
  applyCam("yard");
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(yardBg, 0, 0);

  // Night falls over the yard.
  const light = Sim.clock(g).daylight;
  if (light < 0.98) {
    ctx.fillStyle = `rgba(12,20,60,${(1 - light) * 0.36})`;
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  }

  if (showScent) {
    // One pixel per scent cell, scaled up with smoothing: soft glowing trails.
    const sg = Sim.scentGrid(g, 0);
    if (!scentCanvas) { scentCanvas = makeCanvas(sg.cols, sg.rows); scentImg = scentCanvas.getContext("2d").createImageData(sg.cols, sg.rows); }
    const px = scentImg.data;
    for (let i = 0; i < sg.data.length; i++) {
      const v = sg.data[i];
      px[i * 4] = 140; px[i * 4 + 1] = 255; px[i * 4 + 2] = 120;
      px[i * 4 + 3] = v < 0.04 ? 0 : Math.min(200, 40 + v * 60);
    }
    scentCanvas.getContext("2d").putImageData(scentImg, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(scentCanvas, 0, 0, sg.cols * sg.cell, sg.rows * sg.cell);
  }

  for (const c of g.clouds) {
    const a = Math.min(1, c.life / 3) * 0.55;
    const cg = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, c.r);
    cg.addColorStop(0, `rgba(190,240,90,${a})`);
    cg.addColorStop(0.7, `rgba(150,210,60,${a * 0.6})`);
    cg.addColorStop(1, "rgba(150,210,60,0)");
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = `rgba(80,110,20,${a})`;
    for (let k = 0; k < 5; k++) {
      const ang = k * 1.26 + t * 0.4;
      ctx.beginPath(); ctx.arc(c.x + Math.cos(ang) * c.r * 0.5, c.y + Math.sin(ang) * c.r * 0.5, 2, 0, Math.PI * 2); ctx.fill();
    }
    label(ctx, "☠", c.x, c.y, "rgba(40,60,0,0.8)", 14);
  }

  for (const col of g.colonies) drawMound(ctx, col, t);
  for (const f of g.foods) drawFood(ctx, f, t);

  for (const e of g.fx) {
    if (e.layer === "nest") continue;
    const k = e.t / e.life;
    if (e.kind === "dead") {
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = COLORS[e.col] || "#222";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(e.x - 3, e.y - 3); ctx.lineTo(e.x + 3, e.y + 3); ctx.moveTo(e.x + 3, e.y - 3); ctx.lineTo(e.x - 3, e.y + 3); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  // Ants (rivals first, yours on top).
  for (let pass = 0; pass < 2; pass++) {
    for (const a of g.ants) {
      if (a.layer !== "surface" || a.dead) continue;
      if ((a.col === 0) !== (pass === 1)) continue;
      const soldier = a.caste === "soldier";
      drawAnt(ctx, a.x, a.y, a.heading, COLORS[a.col], soldier ? 1.6 : 1.2, a.walk, { soldier, sense: t+a.id, carry: a.carry > 0 });
      if (a.id === selectedId) {
        ctx.strokeStyle = "#ffe14a";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(a.x, a.y, 10, 0, Math.PI * 2); ctx.stroke();
      }
      if (a.hp < a.maxHp && (soldier || a.engaged)) healthBar(ctx, a.x, a.y - 9, 12, a.hp / a.maxHp, "#78e05a");
    }
  }

  if (g.spider) drawSpider(ctx, g.spider, t);
  for (const b of g.bees) if (!b.dead) drawBee(ctx, b, t);
  if (g.human) drawHuman(ctx, g.human, t);

  if (g.markers.forage) drawFlag(ctx, g.markers.forage, "#47c23a", t, "Forage");
  if (g.markers.rally) drawFlag(ctx, g.markers.rally, "#e0341f", t, "Rally");

  for (const e of g.fx) {
    if (e.layer === "nest") continue;
    const k = e.t / e.life;
    if (e.kind === "squish") {
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = "rgba(60,30,20,0.5)";
      ctx.beginPath(); ctx.ellipse(e.x, e.y, 24, 20, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,220,190,0.8)";
      ctx.lineWidth = 1;
      for (let r = 4; r < 22; r += 4) { ctx.beginPath(); ctx.ellipse(e.x, e.y, r, r * 0.8, 0.4, 0, Math.PI * 2); ctx.stroke(); }
      if (k < 0.5) label(ctx, "SQUISH!", e.x, e.y - 32 - k * 20, "#ffd23a", 16, true);
      ctx.globalAlpha = 1;
    } else if (e.kind === "stomp") {
      ctx.strokeStyle = `rgba(230,210,170,${1 - k})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x, e.y, 10 + k * 26, 0, Math.PI * 2); ctx.stroke();
    } else if (e.kind === "sting") {
      label(ctx, "✶", e.x, e.y - k * 10, `rgba(255,240,80,${1 - k})`, 16);
    } else if (e.kind === "crumbs") {
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785;
        ctx.fillStyle = `rgba(255,240,170,${1 - k})`;
        ctx.fillRect(e.x + Math.cos(a) * k * 30, e.y + Math.sin(a) * k * 30 - (1 - k) * 30, 3, 3);
      }
    } else if (e.kind === "fallen") {
      ctx.fillStyle = `rgba(180,140,90,${0.6 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(e.x, e.y, 20 + k * 70, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Tool preview.
  if (pointer.inside && !pointer.panning) {
    const w = screenToWorld(pointer.x, pointer.y);
    if (tool === "squish") {
      const ready = g.powers.squish.cd <= 0;
      ctx.strokeStyle = ready ? "rgba(255,80,60,0.9)" : "rgba(160,160,160,0.7)";
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w.x, w.y, 24, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else if (tool === "crumbs") {
      ctx.strokeStyle = "rgba(255,230,140,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(w.x, w.y, 10, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // Off-screen warning arrow for the exterminator's van.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (g.human && g.human.phase === "warn") {
    const dpr = canvas.width / Math.max(1, canvas.clientWidth);
    const left = g.human.x < 0;
    const sy = (canvas.height / 2);
    ctx.save();
    ctx.scale(dpr, dpr);
    const yy = sy / dpr;
    ctx.fillStyle = `rgba(255,${120 + 100 * Math.sin(t * 10)},40,0.95)`;
    const xx = left ? 14 : canvas.clientWidth - 14;
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx + (left ? 22 : -22), yy - 16);
    ctx.lineTo(xx + (left ? 22 : -22), yy + 16);
    ctx.fill();
    label(ctx, `Exterminator in ${Math.ceil(g.human.t)}s`, left ? 110 : canvas.clientWidth - 110, yy + 30, "#ffe14a", 12, true);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- render: nest

const ROOM_STYLE = {
  queen: { light: "#ffe6a1ca", line: "#ffd27a", icon: "👑" },
  granary: { light: "#ffcd4cba", line: "#f2cf6a", icon: "🌾" },
  nursery: { light: "#ffe4d8de", line: "#f6c4cf", icon: "🥚" },
  barracks: { light: "#cd513a9c", line: "#ff8b74", icon: "🛡️" },
};

let reach = new Uint8Array(0);
let reachKey = "";
let planPaths=[];
let sketch=null;
const roomPaths=new WeakMap();
function roomPath(room) {
  if(!roomPaths.has(room)) roomPaths.set(room,terrainOutline((c,r)=>Sim.inRoom(room,c,r),game.seed,false));
  return roomPaths.get(room);
}

function extendSketch(sx,sy) {
  const p=screenToWorld(sx,sy,"nest"), prev=sketch.end || p;
  const steps=Math.max(1,Math.ceil(Math.hypot(p.x-prev.x,p.y-prev.y)/3));
  const room=ROOM_TYPES[tool];
  const canPaint=(c,r)=>c>0 && c<NEST.cols-1 && r>NEST.surfaceRows && r<NEST.rows-1 &&
    game.nest.cells[Sim.nestIndex(c,r)]!==Sim.ROCK && (!room || !Sim.roomAt(game.nest,c,r));
  const add=(c,r)=>{
    if(canPaint(c,r)) sketch.tiles.add(Sim.nestIndex(c,r));
  };
  for(let j=1;j<=steps;j++) {
    const x=(prev.x+(p.x-prev.x)*j/steps)/CS,y=(prev.y+(p.y-prev.y)*j/steps)/CS;
    const c=Math.floor(x),r=Math.floor(y);
    if(room) {
      for(let u=c-2;u<=c+2;u++) for(let v=r-2;v<=r+2;v++) {
        if(Math.hypot(u+.5-x,v+.5-y)<=1.68) add(u,v);
      }
    } else {
      // Workers travel on four neighbors. Bridge diagonal samples without cutting rock.
      const last=sketch.last;
      if(last && last.c!==c && last.r!==r && canPaint(c,r) && canPaint(last.c,last.r)) {
        if(canPaint(c,last.r)) add(c,last.r);
        else add(last.c,r);
      }
      add(c,r);
    }
    sketch.last={c,r};
  }
  sketch.end=p;
  if(!sketch.points.length || Math.hypot(p.x-prev.x,p.y-prev.y)>0) sketch.points.push(p);
  sketch.outline=null;
  sketch.connected=null;
}

function issueSketch(click) {
  const {tiles}=sketch;
  sketch=null;
  if(ROOM_TYPES[tool]) {
    if(click) return false;
    const result=Sim.placeDrawnRoom(game,tool,tiles);
    if(!result.ok) { flash(result.reason,"bad"); sound.bad(); }
    else {
      tunnelVersion=-1;
      sound.place();
      flash(result.connected ? ROOM_TYPES[tool].name+" planned." : "Draw a tunnel to connect this room.",result.connected?"info":"warn");
    }
    return true;
  }
  let changed=false;
  for(const i of tiles) {
    if(Sim.designate(game,i%NEST.cols,Math.floor(i/NEST.cols),tool==="dig")) changed=true;
  }
  if(changed && tool==="dig") sound.dig();
  return tool==="dig" || !click;
}

function drawSketch() {
  const {tiles,points}=sketch;
  const spec=ROOM_TYPES[tool];
  const connected=!spec || (sketch.connected ??= Sim.isConnectedTiles(tiles));
  const ready=!spec || (tiles.size>=spec.w*spec.h && connected);
  const color=tool==="fill"?"#ff9074":ready?"#a4ffd1":"#ffdc80";
  ctx.save();
  sketch.outline ??= terrainOutline((c,r)=>c>=0 && c<NEST.cols && tiles.has(Sim.nestIndex(c,r)),game.seed,false);
  ctx.fillStyle=color+"48";ctx.strokeStyle=color;ctx.lineWidth=1.5;
  ctx.fill(sketch.outline);ctx.stroke(sketch.outline);
  ctx.clip(sketch.outline);
  ctx.beginPath();ctx.lineJoin=ctx.lineCap="round";
  for(const p of points) ctx.lineTo(p.x,p.y);
  ctx.lineWidth=2.6;ctx.stroke();
  ctx.restore();
}



// Side elevation. Local +x points toward the jaws and +y toward the foothold.
function profileAnt(a,px,py,t) {
  const queen=!a, major=a?.caste==="soldier";
  const scale=queen ? 2.65 : major ? 1.38 : 1.16;
  const phase=queen ? 0 : a.walk*1.6;
  const sense=t*3.4+(a?.id || 0);
  const digging=a && a.digCell>=0 && !a.path;
  const angle=queen ? 0 : a.heading;
  let flip=Math.cos(angle)<0 ? -1 : 1;
  if(a) {
    const c=Math.floor(a.cx), r=Math.floor(a.cy);
    const open=(dc,dr)=>game.nest.cells[Sim.nestIndex(c+dc,r+dr)]===Sim.OPEN;
    if(Math.abs(Math.sin(angle))>.7) {
      // Climb the nearer solid wall, keeping the feet on the same side on descent.
      flip=(open(1,0) ? -1 : 1)*(Math.sin(angle)>0 ? -1 : 1);
    } else if(!open(0,-1) && open(0,1)) flip*=-1;
  }
  ctx.save();
  ctx.translate(px,py); ctx.rotate(angle); ctx.scale(scale,scale*flip);
  ctx.translate(0,queen ? 0 : 1.75);
  // Contact follows the local walking surface, including inverted ants.
  oval(ctx,-.8,3.5,queen ? 6.8 : 4.8,.84,"#38171632");
  oval(ctx,-.45,3.52,3.45,.42,"#2a151548");
  ctx.lineJoin=ctx.lineCap="round";
  const line=(color,width,...pts)=>{
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.beginPath();
    ctx.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2) ctx.lineTo(pts[i],pts[i+1]);
    ctx.stroke();
  };
  function legs(side) {
    for(let i=-1;i<=1;i++) {
      const group=side*(i===0 ? -1 : 1);
      const swing=group*Math.sin(phase);
      const lift=Math.max(0,group*Math.cos(phase))*(queen ? 0 : 1.15);
      const foot=i*3.5+swing*1.25+side*.48;
      const y=3.55-lift+(side<0 ? -.45 : 0);
      const knee=i*2.48+swing*.62+side*.45;
      const color=side<0 ? "#734432" : "#211415";
      line(color,.46,i*.82,.45,knee,-.48-lift*.48,foot,y-.38,foot+(i<0 ? -.76 : .69),y);
      oval(ctx,knee,-.48-lift*.48,.31,.3,color);
    }
  }
  legs(-1);
  function plate(x,y,w,h) {
    const g=ctx.createLinearGradient(0,y-h,0,y+h);
    g.addColorStop(0,"#160f10"); g.addColorStop(.26,"#694335");
    g.addColorStop(.55,"#2b1919"); g.addColorStop(1,"#100d11");
    oval(ctx,x,y,w,h,g);
    oval(ctx,x-w*.17,y-h*.5,w*.45,h*.13,"#ffdda67a");
  }
  ctx.save();
  ctx.translate(-1.62,-.1);
  ctx.rotate((queen ? .19+.05*Math.sin(t*1.8) : .29+.04*Math.sin(phase)));
  const w=queen ? 3.45 : 2.36, h=queen ? 2.04 : 1.48;
  plate(-w-.64,0,w,h);
  for(let j=-1;j<=1;j++) {
    const x=-w-.64+j*w*.43;
    ctx.beginPath();ctx.moveTo(x,-h*.83);ctx.quadraticCurveTo(x-.71,0,x,h*.83);
    ctx.strokeStyle="#d5aa746e";ctx.lineWidth=.16;ctx.stroke();
  }
  plate(-.33,0,.63,.59);
  ctx.restore();
  plate(0,-.1,1.68,queen ? 1.42 : .98);
  legs(1);
  ctx.save();
  ctx.translate(1.42,0);
  const groom=queen && t%8<1.7;
  ctx.rotate(digging ? .24*Math.sin(t*15) : groom ? .21+.1*Math.sin(t*9) : .06);
  const jaw=major ? 3.56 : 2.83;
  for(const side of [-1,1]) {
    const sweep=Math.sin(sense+side*1.3);
    line(side<0 ? "#734432" : "#291a16",.26,jaw-.52,-.55,jaw+.66,-2.64+side*.38,
      jaw+2.1,-2.44+sweep*.62,jaw+3.15,-1.13+sweep*1.23);
    line("#2e1813",major ? .54 : .34,jaw-.37,.52,jaw+.85,.55+side*.35,jaw+1.12,.48);
  }
  plate(major ? 1.78 : 1.4,0,major ? 1.92 : 1.49,major ? 1.78 : 1.3);
  oval(ctx,1.75,-.35,.48,.46,"#09090a");
  oval(ctx,1.86,-.49,.14,.14,"#fff1cd");
  if(groom) line("#211415",.38,-.68,.6,1.52,1.4,jaw+.6,-2.2+.5*Math.sin(t*11));
  if(a?.brood) drawBrood(ctx,jaw+2,.46,a.brood.stage);
  else if(a?.soilUntil>t || digging && a.digT>.65) {
    oval(ctx,jaw+1.7,.45,1.42,1.21,"#713b21");
    oval(ctx,jaw+1.55,.11,1.1,.77,"#b97943");
    oval(ctx,jaw+2,-.31,.42,.31,"#e4ad68");
  }
  ctx.restore(); ctx.restore();
}

function renderNest(t) {
  const g = game;
  if (tunnelVersion !== g.nest.version) rebuildTunnels();
  applyCam("nest");
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(tunnelLayer, 0, 0);
  drawSoilLife(ctx,soilLife,g,subtleMotion.matches);
  drawNestLight(g);

  // Dig marks: yellow if diggers can reach them, red if no tunnel leads there yet.
  const { marks, cells, claims } = g.nest;
  const key = `${g.nest.version}:${g.nest.markVersion}`;
  if (reachKey !== key) {
    reach=Sim.reachableMarks(g);
    reachKey=key;
    planPaths=[false,true].map(ok=>terrainOutline((c,r)=>{
      if(c<0 || c>=NEST.cols) return false;
      const i=Sim.nestIndex(c,r);
      return marks[i] && cells[i]===Sim.DIRT && Boolean(reach[i])===ok;
    },g.seed,false));
  }
  ctx.save();
  ctx.setLineDash([5,3]);
  planPaths.forEach((path,i)=>{
    ctx.strokeStyle=i?"#ffe494":"#ff957f";
    ctx.fillStyle=i?"#ffdc5552":"#ff522d66";
    ctx.lineWidth=1.35;ctx.fill(path);ctx.stroke(path);
  });
  for(const i of claims.keys()) if(marks[i]) {
    oval(ctx,(i%NEST.cols+.5)*CS,(Math.floor(i/NEST.cols)+.5)*CS,2.5,2.5,"#fff4bd");
  }
  ctx.restore();

  // Rooms.
  const col = g.colonies[0];
  for (const room of g.nest.rooms) {
    const st = ROOM_STYLE[room.type];
    const px = room.c * CS, py = room.r * CS, w = room.w * CS, h = room.h * CS;
    if (!room.built) {
      let dug = 0;
      for (let r = room.r; r < room.r + room.h; r++) for (let c = room.c; c < room.c + room.w; c++) if (Sim.inRoom(room,c,r) && cells[r * NEST.cols + c] === Sim.OPEN) dug++;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = st.line;
      ctx.lineWidth = 1.5;
      ctx.stroke(roomPath(room));
      ctx.setLineDash([]);
      label(ctx, `${Math.round((dug / (room.tiles?.length || room.w * room.h)) * 100)}%`, px + w / 2, py + h / 2, "#fff4c8", 10, true);
      if (!room.connectedCache || room.connectedT !== key) {
        room.connectedCache = Sim.roomConnected(g, room) ? "yes" : "no";
        room.connectedT = key;
      }
      if (room.connectedCache === "no") label(ctx, "needs a tunnel", px + w / 2, py + h + 8, "#ffb08a", 9, true);
    }
    ctx.font = "11px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    if (room.type === "granary" && room.built) {
      const fill = Math.min(1, col.food / Sim.foodCap(g));
      const n = Math.round(fill * 22);
      for (let k = 0; k < n; k++) {
        const tile=room.tiles[room.tiles.length-1-(k%room.tiles.length)];
        const qx=(tile%NEST.cols+.5)*CS+Math.sin(k*7)*3, qy=(Math.floor(tile/NEST.cols)+.65)*CS-Math.floor(k/room.tiles.length)*4;
        ctx.fillStyle = ["#e8c46a", "#c98d3a", "#f2dc9a"][k % 3];
        ctx.beginPath(); ctx.ellipse(qx, qy, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Labels on top of the rooms.
  for (const room of g.nest.rooms) {
    if (cams.nest.zoom < 0.45) break;
    label(ctx, ROOM_TYPES[room.type].name, room.c * CS + room.w * CS / 2, room.r * CS - 6, room.built ? "#fff" : "#ffe6a0", 9, true);
  }

  // Queen.
  const queenRoom = g.nest.rooms[0];
  const qx = (queenRoom.c + queenRoom.w / 2) * CS, qy = (queenRoom.r + queenRoom.h / 2) * CS + 4;
  profileAnt(null,qx,qy,t);

  // Brood.
  let qi = 0;
  for (const b of col.brood) {
    if (b.carrier) continue;
    let bx, by;
    if (b.loc === 0) {
      const a = qi * 1.1;
      bx = qx - 26 + (qi % 5) * 6 + Math.cos(a) * 1.5;
      by = qy + 10 - Math.floor(qi / 5) * 5;
      qi++;
    } else {
      const cell = Sim.broodCell(g, b);
      bx = cell.c * CS + CS / 2;
      by = cell.r * CS + CS / 2 + 2;
    }
    oval(ctx,bx+.5,by+1.5,2.5+b.stage,1.2,"#361c174a");
    drawBrood(ctx, bx, by, b.stage);
  }

  // Dust follows simulation time, including pause and speed changes.
  for(const e of g.fx) {
    if(e.layer!=="nest" || e.kind!=="dig") continue;
    const k=e.t/e.life;
    const rnd=Sim.mulberry32(Math.floor(e.x*CS+e.y*CS*NEST_W));
    ctx.save();
    ctx.globalAlpha=1-k;
    const a=e.x*CS, b=e.y*CS;
    oval(ctx,a,b-3*k,4+6*k,3+4*k,"#ffd69052");
    for(let i=0;i<12;i++) {
      const dx=(rnd()-.5)*14, lift=4+rnd()*9;
      const u=a+dx*(.6+k), v=b-4-lift*k+21*k*k;
      oval(ctx,u,v,.55+rnd(),.45+rnd()*.72,i%3 ? "#65351e" : "#ffde9a");
    }
    ctx.restore();
  }

  // Nest ants.
  for (const a of g.ants) {
    if (a.layer !== "nest" || a.dead) continue;
    const px = a.cx * CS, py = a.cy * CS;
    profileAnt(a,px,py,t);
    if (a.digCell >= 0 && !a.path) {
      const k = (t * 6 + a.id) % 1;
      ctx.fillStyle = `rgba(170,120,70,${1 - k})`;
      ctx.fillRect(px + Math.cos(a.heading) * 8 + (k - 0.5) * 6, py - k * 8, 2, 2);
    }
    if (a.id === selectedId) {
      ctx.strokeStyle = "#ffe14a";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.stroke();
    }
  }

  if(sketch) drawSketch();
  else if(pointer.inside && !pointer.panning && tool!=="hand") {
    const p=screenToWorld(pointer.x,pointer.y);
    ctx.strokeStyle=tool==="fill"?"#ff9a79":"#ffe7a0";
    ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(p.x,p.y,ROOM_TYPES[tool]?CS*1.68:CS*.48,0,Math.PI*2);ctx.stroke();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function drawBrood(x, px, py, stage) {
  if (stage === 0) {
    x.fillStyle = "#fbf8ec";
    x.beginPath(); x.ellipse(px, py, 2, 1.4, 0.4, 0, Math.PI * 2); x.fill();
  } else if (stage === 1) {
    x.fillStyle = "#f4ead0";
    x.strokeStyle = "rgba(150,120,80,0.6)";
    x.lineWidth = 0.6;
    x.beginPath(); x.ellipse(px, py, 3.6, 2.4, 0.3, 0, Math.PI * 2); x.fill(); x.stroke();
    for (let k = -2; k <= 2; k += 1.4) { x.beginPath(); x.moveTo(px + k, py - 2); x.lineTo(px + k, py + 2); x.stroke(); }
  } else {
    x.fillStyle = "#d9b77e";
    x.strokeStyle = "rgba(110,80,40,0.7)";
    x.lineWidth = 0.6;
    x.beginPath(); x.ellipse(px, py, 4.2, 2.6, 0.3, 0, Math.PI * 2); x.fill(); x.stroke();
  }
}

// ---------------------------------------------------------------- minimap & graph

const mini = $("minimap");
const mctx = mini.getContext("2d");
const graph = $("graph");
const gctx = graph.getContext("2d");

function renderMinimap() {
  const sx = mini.width / WORLD.w, sy = mini.height / WORLD.h;
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  if (yardBg) mctx.drawImage(yardBg, 0, 0, mini.width, mini.height);
  mctx.fillStyle = "rgba(0,0,0,0.25)";
  mctx.fillRect(0, 0, mini.width, mini.height);
  for (const f of game.foods) {
    mctx.fillStyle = f.flower ? "#ff9ad8" : "#ffe36e";
    mctx.fillRect(f.x * sx - 1, f.y * sy - 1, 2, 2);
  }
  const dots = ["#f4f4f4", "#ff6a4a", "#ffc23a"];
  for (const a of game.ants) {
    if (a.layer !== "surface") continue;
    mctx.fillStyle = dots[a.col];
    mctx.fillRect(a.x * sx, a.y * sy, 1.4, 1.4);
  }
  for (const col of game.colonies) {
    mctx.fillStyle = col.alive ? dots[col.id] : "#6b5a48";
    mctx.strokeStyle = "#000";
    mctx.beginPath(); mctx.arc(col.entrance.x * sx, col.entrance.y * sy, 4, 0, Math.PI * 2); mctx.fill(); mctx.stroke();
  }
  if (game.spider) { mctx.fillStyle = "#ff2a2a"; mctx.font = "bold 10px sans-serif"; mctx.textAlign = "center"; mctx.textBaseline = "middle"; mctx.fillText("✱", game.spider.x * sx, game.spider.y * sy); }
  if (game.human && game.human.phase !== "warn") { mctx.fillStyle = "rgba(255,230,60,0.9)"; mctx.beginPath(); mctx.arc(game.human.x * sx, game.human.y * sy, 5, 0, Math.PI * 2); mctx.fill(); }
  for (const c of game.clouds) { mctx.fillStyle = "rgba(180,240,80,0.5)"; mctx.beginPath(); mctx.arc(c.x * sx, c.y * sy, c.r * sx, 0, Math.PI * 2); mctx.fill(); }
  if (game.markers.rally) { mctx.fillStyle = "#ff3a20"; mctx.fillRect(game.markers.rally.x * sx - 2, game.markers.rally.y * sy - 6, 4, 6); }
  if (game.markers.forage) { mctx.fillStyle = "#6cff4a"; mctx.fillRect(game.markers.forage.x * sx - 2, game.markers.forage.y * sy - 6, 4, 6); }
  if (view === "yard") {
    const cam = cams.yard;
    const w = canvas.clientWidth / cam.zoom, h = canvas.clientHeight / cam.zoom;
    mctx.strokeStyle = "#fff";
    mctx.lineWidth = 1;
    mctx.strokeRect((cam.x - w / 2) * sx, (cam.y - h / 2) * sy, w * sx, h * sy);
  }
}

function renderGraph() {
  const h = game.history;
  gctx.setTransform(1, 0, 0, 1, 0, 0);
  gctx.fillStyle = "#0f2316";
  gctx.fillRect(0, 0, graph.width, graph.height);
  gctx.strokeStyle = "rgba(141,252,122,0.12)";
  gctx.lineWidth = 1;
  for (let y = 0; y < graph.height; y += 16) { gctx.beginPath(); gctx.moveTo(0, y + 0.5); gctx.lineTo(graph.width, y + 0.5); gctx.stroke(); }
  for (let x = 0; x < graph.width; x += 24) { gctx.beginPath(); gctx.moveTo(x + 0.5, 0); gctx.lineTo(x + 0.5, graph.height); gctx.stroke(); }
  if (h.length < 2) return;
  const n = Math.min(h.length, 120);
  const slice = h.slice(-n);
  const max = Math.max(20, ...slice.flatMap((e) => e.pops));
  for (let ci = 2; ci >= 0; ci--) {
    gctx.strokeStyle = GRAPH_COLORS[ci];
    gctx.lineWidth = ci === 0 ? 2 : 1.3;
    gctx.beginPath();
    slice.forEach((e, i) => {
      const x = (i / (n - 1)) * (graph.width - 4) + 2;
      const y = graph.height - 4 - (e.pops[ci] / max) * (graph.height - 10);
      if (i) gctx.lineTo(x, y); else gctx.moveTo(x, y);
    });
    gctx.stroke();
  }
  gctx.fillStyle = "#8dfc7a";
  gctx.font = "9px monospace";
  gctx.textAlign = "right";
  gctx.fillText(String(max), graph.width - 3, 9);
}

// ---------------------------------------------------------------- tools

const TOOLS = {
  yard: [
    { id: "hand", ico: "✋", name: "Inspect", tip: "Click an ant to inspect it. Drag to move around." },
    { id: "forage", ico: "🍃", name: "Forage", tip: "Plant a forage flag. Foragers head here first. Click the flag again to remove it." },
    { id: "rally", ico: "⚔️", name: "Rally", tip: "Plant a rally flag. Soldiers march here and fight. Put it on a rival nest to attack it." },
  ],
  nest: [
    { id: "hand", ico: "✋", name: "Inspect", tip: "Click an ant to inspect it. Drag to move around." },
    { id: "dig", ico: "⛏️", name: "Dig", tip: "Paint tunnels for your diggers to dig out." },
    { id: "fill", ico: "🧹", name: "Cancel", tip: "Erase dig marks, or click a room plan to cancel it." },
    { id: "granary", ico: "🌾", name: "Granary", tip: "Plan a granary: +100 food storage." },
    { id: "nursery", ico: "🥚", name: "Nursery", tip: "Plan a nursery: brood grows twice as fast. Build it near the queen." },
    { id: "barracks", ico: "🛡️", name: "Barracks", tip: "Plan barracks: +8 soldiers, and stronger bites." },
  ],
};
const POWERS = [
  { id: "squish", ico: "👆", name: "Squish", tip: "Flatten everything in a small circle: spiders, bees, rival ants… and your own ants." },
  { id: "crumbs", ico: "🍪", name: "Crumbs", tip: "Drop a pile of 30 food anywhere in the yard." },
];

function buildToolbar() {
  const box = $("tools");
  box.innerHTML = "";
  for (const t of TOOLS[view]) box.appendChild(toolButton(t));
  $("toolsLabel").textContent = view === "yard" ? "Yard tools" : "Nest tools";
  const pbox = $("powers");
  pbox.innerHTML = "";
  for (const p of POWERS) {
    const b = toolButton(p);
    const cd = document.createElement("span");
    cd.className = "cd";
    cd.style.transform = "scaleY(0)";
    b.appendChild(cd);
    pbox.appendChild(b);
  }
  syncTools();
}

function toolButton(t) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tool";
  b.dataset.tool = t.id;
  b.title = t.tip;
  b.setAttribute("aria-pressed", "false");
  b.innerHTML = `<span class="ico" aria-hidden="true">${t.ico}</span><span>${t.name}</span>`;
  b.addEventListener("click", () => { setTool(t.id); sound.click(); });
  return b;
}

function setTool(id) {
  resetGesture();
  if ((id === "squish" || id === "crumbs") && view !== "yard") setView("yard");
  tool = id;
  syncTools();
}

function syncTools() {
  for (const b of document.querySelectorAll(".tool")) b.setAttribute("aria-pressed", String(b.dataset.tool === tool));
  canvas.classList.toggle("pan", tool === "hand");
  const hint=$("planHint");
  hint.hidden=view!=="nest";
  hint.textContent=tool==="hand" ? "Tap soil life to identify it. Drag to pan." : ROOM_TYPES[tool] ? "Drag to shape a room. Tap for standard size." :
    tool==="dig" ? "Draw a tunnel. Release to order. Esc cancels." : "Brush over a route or tap a room to cancel.";
}

function setView(v) {
  if (view === v) return;
  resetGesture();
  view = v;
  $("tabYard").setAttribute("aria-selected", String(v === "yard"));
  $("tabNest").setAttribute("aria-selected", String(v === "nest"));
  const valid = [...TOOLS[v].map((t) => t.id), ...(v === "yard" ? POWERS.map((p) => p.id) : [])];
  if (!valid.includes(tool)) tool = "hand";
  follow = false;
  buildToolbar();
  clampCam(v);
}

// ---------------------------------------------------------------- input

function localPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

canvas.addEventListener("pointerdown", (e) => {
  if (!started || pointer.down) return;
  e.preventDefault();
  pointer.id=e.pointerId;
  canvas.focus({preventScroll:true});
  canvas.setPointerCapture(e.pointerId);
  const p = localPos(e);
  Object.assign(pointer, { x: p.x, y: p.y, lastX: p.x, lastY: p.y, down: true, moved: 0, button: e.button, inside: true });
  if (e.button === 1 || e.button === 2 || tool === "hand") {
    pointer.panning = true;
    canvas.classList.add("panning");
    return;
  }
  if (view === "nest" && (tool === "dig" || tool === "fill" || ROOM_TYPES[tool])) {
    follow=false;
    pointer.painting=true;
    sketch={tiles:new Set(),points:[]};
    extendSketch(p.x,p.y);
  }
});

canvas.addEventListener("pointermove", (e) => {
  if(pointer.down && pointer.id!==e.pointerId) return;
  const p = localPos(e);
  pointer.inside = true;
  const dx = p.x - pointer.lastX, dy = p.y - pointer.lastY;
  pointer.x = p.x;
  pointer.y = p.y;
  if (pointer.down) pointer.moved += Math.abs(dx) + Math.abs(dy);
  if (pointer.panning) {
    const cam = camFor(view);
    cam.x -= dx / cam.zoom;
    cam.y -= dy / cam.zoom;
    follow = false;
    clampCam(view);
  } else if (pointer.painting) {
    extendSketch(p.x,p.y);
  }
  pointer.lastX = p.x;
  pointer.lastY = p.y;
  updateCursorTip();
});

canvas.addEventListener("pointerup", (e) => {
  if(!pointer.down || pointer.id!==e.pointerId) return;
  const p = localPos(e);
  const wasPan = pointer.panning;
  const click = pointer.moved+Math.hypot(p.x-pointer.lastX,p.y-pointer.lastY)<6;
  pointer.down = false;
  pointer.panning = false;
  pointer.painting = false;
  canvas.classList.remove("panning");
  if(sketch) {
    extendSketch(p.x,p.y);
    $("cursorTip").hidden=true;
    if(issueSketch(click)) return;
  }
  if (!started || !click) return;
  if (pointer.button === 2) { rightClick(p.x, p.y); return; }
  if (wasPan && tool !== "hand") return;
  leftClick(p.x, p.y);
});

canvas.addEventListener("pointerleave", () => { pointer.inside = false; $("cursorTip").hidden = true; });

canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  const p = localPos(e);
  zoomAt(p.x, p.y, e.deltaY < 0 ? 1.12 : 1 / 1.12);
}, { passive: false });

function zoomAt(sx, sy, factor) {
  const cam = camFor(view);
  const before = screenToWorld(sx, sy);
  cam.zoom *= factor;
  clampCam(view);
  const after = screenToWorld(sx, sy);
  cam.x += before.x - after.x;
  cam.y += before.y - after.y;
  clampCam(view);
}

$("zoomIn").addEventListener("click", () => zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, 1.25));
$("zoomOut").addEventListener("click", () => zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, 0.8));

function resetGesture() {
  sketch=null;
  pointer.painting=pointer.down=pointer.panning=false;
  canvas.classList.remove("panning");
  $("cursorTip").hidden=true;
}
for(const event of ["lostpointercapture","pointercancel"]) canvas.addEventListener(event,e=>{
  if(pointer.down && e.pointerId===pointer.id) resetGesture();
});

function leftClick(sx, sy) {
  const g = game;
  const w = screenToWorld(sx, sy);
  if (view === "yard") {
    if (tool === "hand") return select(Sim.antAt(g, "surface", w.x, w.y, 14 / cams.yard.zoom + 4));
    if (tool === "forage" || tool === "rally") {
      const m = g.markers[tool];
      if (m && Math.hypot(m.x - w.x, m.y - w.y) < 24) {
        Sim.setMarker(g, tool, null);
        flash(`${tool === "forage" ? "Forage" : "Rally"} flag removed.`);
      } else {
        Sim.setMarker(g, tool, w.x, w.y);
        const target = g.colonies.find((c) => !c.isPlayer && c.alive && Math.hypot(c.entrance.x - w.x, c.entrance.y - w.y) < 80);
        flash(tool === "rally"
          ? target ? `Soldiers, attack the ${target.name}!` : "Soldiers are marching to the rally flag."
          : "Foragers will search around the forage flag.");
      }
      sound.place();
      return;
    }
    if (tool === "squish" || tool === "crumbs") {
      if (Sim.usePower(g, tool, w.x, w.y)) {
        if (tool === "squish") sound.squish(); else sound.crumbs();
      } else {
        flash(`${tool === "squish" ? "Squish" : "Crumbs"} is recharging: ${Math.ceil(g.powers[tool].cd)}s`);
      }
    }
    return;
  }
  // Nest view.
  const c = Math.floor(w.x / CS), r = Math.floor(w.y / CS);
  if (tool === "hand") {
    const note=inspectSoil(soilLife,w);
    if(note) {
      select(null);
      flash(note);
      bannerTimer=6;
      return;
    }
    return select(Sim.antAt(g, "nest", w.x / CS, w.y / CS, 14 / cams.nest.zoom + 6));
  }
  if (tool === "fill") {
    const room = Sim.roomAt(g.nest, c, r);
    if (room && !room.built && Sim.cancelRoom(g, room.id)) { flash(`${ROOM_TYPES[room.type].name} plan cancelled.`); sound.click(); }
    return;
  }
  if (ROOM_TYPES[tool]) {
    const spec = ROOM_TYPES[tool];
    const res = Sim.placeRoom(g, tool, c - Math.floor(spec.w / 2), r - Math.floor(spec.h / 2));
    if (!res.ok) { flash(res.reason, "bad"); sound.bad(); return; }
    sound.place();
    tunnelVersion=-1;
    flash(res.connected
      ? `${spec.name} planned. Your diggers will start on it.`
      : `${spec.name} planned, but no tunnel reaches it yet. Dig a tunnel to it!`, res.connected ? "info" : "warn");
  }
}

function rightClick(sx, sy) {
  // Right-click removes a flag in the yard.
  if (view !== "yard") return;
  const w = screenToWorld(sx, sy);
  for (const k of ["forage", "rally"]) {
    const m = game.markers[k];
    if (m && Math.hypot(m.x - w.x, m.y - w.y) < 24) { Sim.setMarker(game, k, null); flash(`${k === "forage" ? "Forage" : "Rally"} flag removed.`); }
  }
}

function select(a) {
  selectedId = a ? a.id : 0;
  follow = Boolean(a);
  if (a) sound.click();
}

function updateCursorTip() {
  const tip = $("cursorTip");
  let text = "";
  if(view==="nest" && tool==="hand" && pointer.inside && !pointer.panning) {
    text=inspectSoil(soilLife,screenToWorld(pointer.x,pointer.y)).split(" · ")[0];
  } else if (view === "nest" && ROOM_TYPES[tool] && pointer.inside) {
    const w = screenToWorld(pointer.x, pointer.y);
    const spec = ROOM_TYPES[tool];
    const problem = Sim.roomProblem(game, tool, Math.floor(w.x / CS) - Math.floor(spec.w / 2), Math.floor(w.y / CS) - Math.floor(spec.h / 2));
    if (sketch) {
      const connected = (sketch.connected ??= Sim.isConnectedTiles(sketch.tiles));
      text = sketch.tiles.size >= spec.w * spec.h
        ? (connected ? "Release to plan" : "Keep chamber connected")
        : "Keep drawing · " + Math.floor(100 * sketch.tiles.size / (spec.w * spec.h)) + "%";
    } else {
      text = problem ? "Drag to shape around obstacles" : "Drag to shape · Tap for standard room";
    }
  } else if (view === "yard" && (tool === "squish" || tool === "crumbs") && pointer.inside) {
    const cd = game.powers[tool].cd;
    text = cd > 0 ? `Recharging… ${Math.ceil(cd)}s` : tool === "squish" ? "Click to squish!" : "Click to drop crumbs";
  }
  if (text) {
    tip.textContent = text;
    tip.hidden = false;
    const left = Math.max(4, Math.min(pointer.x + 16, canvas.clientWidth - tip.offsetWidth - 4));
    const below = pointer.y + 18;
    const top = below + tip.offsetHeight + 4 <= canvas.clientHeight
      ? below
      : Math.max(4, pointer.y - tip.offsetHeight - 10);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  } else {
    tip.hidden = true;
  }
}

window.addEventListener("keydown", (e) => {
  if (!$("helpOverlay").hidden) { if (e.key === "Escape") closeHelp(); return; }
  if (!started || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLInputElement && e.target.type === "range") return;
  const k = e.key;
  if (k === "Tab") { e.preventDefault(); setView(view === "yard" ? "nest" : "yard"); return; }
  if (k === " ") { e.preventDefault(); setSpeed(speed === 0 ? lastSpeed : 0); return; }
  if (k === "1") setSpeed(1);
  else if (k === "2") setSpeed(2);
  else if (k === "3") setSpeed(4);
  else if (k === "r" || k === "R") toggleRecall();
  else if (k === "t" || k === "T") { showScent = !showScent; $("scentToggle").checked = showScent; }
  else if (k === "h" || k === "H" || k === "?") openHelp();
  else if (k === "+" || k === "=") zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, 1.2);
  else if (k === "-" || k === "_") zoomAt(canvas.clientWidth / 2, canvas.clientHeight / 2, 1 / 1.2);
  else if (k === "Escape") {
    if (sketch) { resetGesture(); return; }
    setTool("hand");
    select(null);
  }
  else if (/^(Arrow|[wasdWASD]$)/.test(k)) { keys.add(k.toLowerCase()); if (k.startsWith("Arrow")) e.preventDefault(); }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());

function panKeys(dt) {
  const cam = camFor(view);
  const v = (500 / cam.zoom) * dt;
  let moved = false;
  if (keys.has("arrowleft") || keys.has("a")) { cam.x -= v; moved = true; }
  if (keys.has("arrowright") || keys.has("d")) { cam.x += v; moved = true; }
  if (keys.has("arrowup") || keys.has("w")) { cam.y -= v; moved = true; }
  if (keys.has("arrowdown") || keys.has("s")) { cam.y += v; moved = true; }
  if (moved) { follow = false; clampCam(view); }
}

mini.addEventListener("pointerdown", (e) => {
  if (!started) return;
  e.preventDefault();
  const jump = (ev) => {
    const r = mini.getBoundingClientRect();
    setView("yard");
    cams.yard.x = ((ev.clientX - r.left) / r.width) * WORLD.w;
    cams.yard.y = ((ev.clientY - r.top) / r.height) * WORLD.h;
    follow = false;
    clampCam("yard");
  };
  jump(e);
  mini.setPointerCapture(e.pointerId);
  const move = (ev) => { if (ev.pointerId === e.pointerId) jump(ev); };
  const end = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    mini.removeEventListener("pointermove", move);
    mini.removeEventListener("pointerup", end);
    mini.removeEventListener("pointercancel", end);
    mini.removeEventListener("lostpointercapture", end);
  };
  mini.addEventListener("pointermove", move);
  mini.addEventListener("pointerup", end);
  mini.addEventListener("pointercancel", end);
  mini.addEventListener("lostpointercapture", end);
});

for (const tab of document.querySelectorAll(".tab")) tab.addEventListener("click", () => { setView(tab.dataset.view); sound.click(); });

let lastSpeed = 1;
function setSpeed(s) {
  if (s > 0) lastSpeed = s;
  speed = s;
  for (const b of document.querySelectorAll(".speed button")) {
    const on = Number(b.dataset.speed) === s;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  }
}
for (const b of document.querySelectorAll(".speed button")) b.addEventListener("click", () => { setSpeed(Number(b.dataset.speed)); sound.click(); });

function toggleRecall() {
  Sim.setRecall(game, !game.recall);
  $("recallBtn").setAttribute("aria-pressed", String(game.recall));
  sound.click();
}
$("recallBtn").addEventListener("click", toggleRecall);
$("scentToggle").addEventListener("change", (e) => { showScent = e.target.checked; });

// Job sliders: the three always add up to 100%.
const jobSliders = { forage: $("sForage"), dig: $("sDig"), nurse: $("sNurse") };
for (const [job, input] of Object.entries(jobSliders)) {
  input.addEventListener("input", () => {
    const val = Number(input.value);
    const others = Object.keys(jobSliders).filter((k) => k !== job);
    const rest = others.reduce((s, k) => s + Number(jobSliders[k].value), 0);
    const left = 100 - val;
    for (const k of others) {
      const share = rest > 0 ? Number(jobSliders[k].value) / rest : 0.5;
      jobSliders[k].value = String(Math.round(left * share));
    }
    // Fix rounding so the total is exactly 100.
    const total = Object.values(jobSliders).reduce((s, el) => s + Number(el.value), 0);
    if (total !== 100) jobSliders[others[0]].value = String(Number(jobSliders[others[0]].value) + 100 - total);
    Sim.setAlloc(game, { forage: +jobSliders.forage.value, dig: +jobSliders.dig.value, nurse: +jobSliders.nurse.value });
    syncSliderLabels();
  });
}
$("sSoldier").addEventListener("input", (e) => { Sim.setSoldierShare(game, Number(e.target.value) / 100); syncSliderLabels(); });

function syncSliderLabels() {
  $("vForage").textContent = `${jobSliders.forage.value}%`;
  $("vDig").textContent = `${jobSliders.dig.value}%`;
  $("vNurse").textContent = `${jobSliders.nurse.value}%`;
  $("vSoldier").textContent = `${$("sSoldier").value}%`;
}

// ---------------------------------------------------------------- HUD

function flash(text, kind = "info") {
  const el = $("alertBanner");
  el.textContent = text;
  el.className = `alert-banner ${kind}`;
  el.hidden = false;
  bannerTimer = 3.5;
}

let hudT = 0;
function updateHud(dt) {
  const g = game;
  hudT -= dt;
  // News.
  if (g.log.length && g.log[g.log.length - 1] !== lastLogEntry) {
    const idx = lastLogEntry ? g.log.indexOf(lastLogEntry) : -1;
    // If our last-seen entry scrolled out of the log, only show the newest one.
    const fresh = lastLogEntry && idx < 0 ? g.log.slice(-1) : g.log.slice(idx + 1);
    for (const entry of fresh) {
      const tk = $("ticker");
      tk.textContent = entry.text;
      tk.className = `ticker ${entry.kind}`;
      if (entry.kind === "bad") { sound.bad(); flash(entry.text, "bad"); }
      else if (entry.kind === "good" || entry.kind === "goal") { sound.good(); if (entry.kind === "goal" || /fallen|finished/.test(entry.text)) flash(entry.text, "good"); }
    }
    lastLogEntry = g.log[g.log.length - 1];
  }
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) $("alertBanner").hidden = true; }

  // Power cooldowns.
  for (const b of document.querySelectorAll("#powers .tool")) {
    const p = g.powers[b.dataset.tool];
    b.querySelector(".cd").style.transform = `scaleY(${p.cd / p.max})`;
  }
  updateCursorTip();
  if (hudT > 0) return;
  hudT = 0.25;

  const col = g.colonies[0];
  const counts = Sim.colonyCounts(g, 0);
  const cap = Sim.foodCap(g);
  setBar("foodBar", col.food / cap, `${Math.floor(col.food)}/${cap}`, "foodVal", col.food < 8);
  setBar("queenBar", col.queenHp / 100, `${Math.ceil(col.queenHp)}%`, "queenVal", col.queenHp < 50);
  setBar("nestBar", col.nestHp / 100, `${Math.ceil(col.nestHp)}%`, "nestVal", col.sieged);
  $("workersVal").textContent = counts.workers;
  $("soldiersVal").textContent = counts.soldiers;
  $("broodVal").textContent = col.brood.length;
  const eff = Sim.efficiency(g);
  const grade = $("grade");
  grade.textContent = g.t < 30 ? "–" : eff.grade;
  grade.className = `grade ${g.t < 30 ? "" : eff.grade}`;
  $("gatherVal").textContent = `${eff.perMin.toFixed(1)}/min`;
  const eat = $("eatVal");
  eat.textContent = `${eff.upkeepMin.toFixed(1)}/min`;
  eat.style.color = eff.upkeepMin > eff.perMin && g.t > 60 ? "#b52318" : "";
  $("perVal").textContent = eff.perForager.toFixed(2);
  $("jobCounts").textContent = `${counts.forage}·${counts.dig}·${counts.nurse}`;
  const sc = Sim.soldierCap(g);
  const unreachable = g.nest.marks.some((m, i) => m && g.nest.cells[i] === Sim.DIRT && reachKey && !reach[i]);
  $("capLine").textContent = `${unreachable && view === "nest" ? "Red dig marks aren't joined to a tunnel. " : ""}Soldier space ${counts.soldiers}/${sc} · Brood space ${col.brood.length}/${Sim.broodCap(g)}${g.nest.marks.some((m, i) => m && g.nest.cells[i] === Sim.DIRT) ? "" : " · Diggers need a plan!"}`;

  const ck = Sim.clock(g);
  $("clockText").textContent = `Day ${ck.day} · ${String(ck.hour).padStart(2, "0")}:${String(ck.minute).padStart(2, "0")}`;
  $("sunIcon").textContent = ck.daylight > 0.3 ? "☀" : "☾";

  const goals = $("goals");
  const html = g.objectives.map((o) => `<li class="${o.done ? "done" : ""}">${o.text}</li>`).join("");
  if (goals.innerHTML !== html) goals.innerHTML = html;

  // Selection readout.
  const sel = g.ants.find((a) => a.id === selectedId && !a.dead);
  if (selectedId && !sel) { selectedId = 0; follow = false; }
  $("selection").textContent = sel ? describeAnt(sel) : view === "nest" ? "Nest view · paint tunnels and plan rooms" : "Yard view · Tab for the nest";

  renderGraph();
  if (g.over && $("overOverlay").hidden) showGameOver();
}

let lastLogEntry = null;

function setBar(barId, frac, text, valId, warn) {
  const bar = $(barId);
  bar.style.width = `${Math.max(0, Math.min(1, frac)) * 100}%`;
  bar.parentElement.classList.toggle("warn", Boolean(warn));
  $(valId).textContent = text;
}

function describeAnt(a) {
  const owner = a.col === 0 ? "Your" : game.colonies[a.col].name.replace(" colony", "");
  const role = a.caste === "soldier" ? "soldier" : a.job === "forage" ? "forager" : a.job === "dig" ? "digger" : a.job === "nurse" ? "nurse" : "worker";
  const doing = a.layer === "nest"
    ? a.brood ? "carrying an egg" : a.digCell >= 0 ? "digging" : "underground"
    : a.carry ? "carrying food home" : a.state === "toFood" ? "found food!" : a.caste === "soldier" ? "on patrol" : "searching";
  const age = Math.floor(a.age / 60);
  return `${owner} ${role} · ${doing} · HP ${Math.ceil(a.hp)}/${a.maxHp} · age ${age}m`;
}

function showGameOver() {
  const g = game;
  const win = g.over.win;
  $("overTitle").textContent = win ? "The yard is yours!" : "The colony has fallen";
  $("overText").textContent = g.over.text;
  const eff = Sim.efficiency(g);
  const ck = Sim.clock(g);
  const peak = Math.max(0, ...g.history.map((h) => h.pops[0]));
  const rows = [
    ["Survived", `${ck.day} day${ck.day > 1 ? "s" : ""} (${Math.floor(g.t / 60)}m)`],
    ["Food gathered", g.stats.gathered],
    ["Ants hatched", g.stats.hatched],
    ["Peak population", peak],
    ["Tunnel cells dug", g.stats.dug],
    ["Enemy ants beaten", g.stats.rivalsKilled],
    ["Spiders slain", g.stats.spiders],
    ["Goals", `${g.objectives.filter((o) => o.done).length}/${g.objectives.length}`],
    ["Last grade", eff.grade],
  ];
  $("overStats").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  $("overOverlay").hidden = false;
  if (win) sound.win(); else sound.lose();
}

// ---------------------------------------------------------------- game lifecycle

function setChromeInert(locked) {
  for (const el of document.querySelectorAll(".toolbox, .side, .statusbar")) el.inert = locked;
  $("newBtn").disabled = locked;
}

function resetTitleUi() {
  resetGesture();
  selectedId = 0;
  follow = false;
  lastLogEntry = null;
  bannerTimer = 0;
  acc = 0;
  $("alertBanner").hidden = true;
  $("helpOverlay").hidden = true;
  view = "nest";
  setView("yard");
  setTool("hand");
  $("recallBtn").setAttribute("aria-pressed", "false");
  jobSliders.forage.value = "60"; jobSliders.dig.value = "25"; jobSliders.nurse.value = "15";
  $("sSoldier").value = "25";
  syncSliderLabels();
  setSpeed(1);
  setBar("foodBar", 0, "0", "foodVal", false);
  setBar("queenBar", 1, "100", "queenVal", false);
  setBar("nestBar", 1, "100", "nestVal", false);
  $("workersVal").textContent = "0";
  $("soldiersVal").textContent = "0";
  $("broodVal").textContent = "0";
  $("grade").textContent = "–";
  $("grade").className = "grade";
  $("gatherVal").textContent = "0/min";
  $("eatVal").textContent = "0/min";
  $("eatVal").style.color = "";
  $("perVal").textContent = "0";
  $("jobCounts").textContent = "";
  $("capLine").textContent = "";
  $("clockText").textContent = "Day 1 · 06:00";
  $("sunIcon").textContent = "☀";
  $("ticker").textContent = "";
  $("ticker").className = "ticker";
  $("selection").textContent = "";
  $("goals").innerHTML = "";
  gctx.setTransform(1, 0, 0, 1, 0, 0);
  gctx.fillStyle = "#0f2316";
  gctx.fillRect(0, 0, graph.width, graph.height);
}

function newGame(difficulty) {
  resetGesture(); reachKey="";
  acc = 0; bannerTimer = 0; $("alertBanner").hidden = true;
  const seed = (Date.now() % 100000) + 1;
  game = Sim.createGame({ seed, difficulty });
  yardBg = buildYardBg(seed);
  soilBg = buildSoilBg(seed);
  soilLife=createSoilLife(game,CS);
  tunnelVersion = -1;
  cams.yard = { x: game.colonies[0].entrance.x + 60, y: game.colonies[0].entrance.y - 40, zoom: 1.9 };
  cams.nest = { x: NEST_W / 2, y: NEST_H / 2 - 40, zoom: 1 };
  selectedId = 0;
  follow = false;
  lastLogEntry = null;
  view = "nest";
  setView("yard");
  setTool("hand");
  jobSliders.forage.value = "60"; jobSliders.dig.value = "25"; jobSliders.nurse.value = "15";
  $("sSoldier").value = "25";
  syncSliderLabels();
  $("recallBtn").setAttribute("aria-pressed", "false");
  $("overOverlay").hidden = true;
  $("ticker").textContent = "";
  $("ticker").className = "ticker";
  setSpeed(1);
  fitNestCam();
  clampCam("yard");
  setChromeInert(false);
  started = true;
}

function fitNestCam() {
  const z = Math.min(canvas.clientWidth / NEST_W, canvas.clientHeight / NEST_H);
  cams.nest.zoom = Math.max(0.5, Math.min(1.6, z * 1.15));
  cams.nest.x = NEST.entranceCol * CS;
  cams.nest.y = 14 * CS;
  clampCam("nest");
}

function selectedDifficulty() {
  const el = document.querySelector('input[name="diff"]:checked');
  return el ? el.value : "normal";
}

$("startBtn").addEventListener("click", () => {
  newGame(selectedDifficulty());
  $("startOverlay").hidden = true;
  sound.good();
  flash("Welcome, colony spirit! Your foragers are already searching the lawn.", "good");
  canvas.focus({preventScroll:true});
});
function backToTitle() {
  $("overOverlay").hidden = true;
  $("startOverlay").hidden = false;
  started = false;
  resetTitleUi();
  setChromeInert(true);
  demo();
}
$("againBtn").addEventListener("click", backToTitle);
$("newBtn").addEventListener("click", () => {
  if (started && !game.over && !confirm("Abandon this colony and start a new one?")) return;
  backToTitle();
});

let helpPrevSpeed = 1;
function openHelp() {
  const overlay = $("helpOverlay");
  if (!overlay.hidden) return;
  helpPrevSpeed = speed;
  if (started) setSpeed(0);
  overlay.hidden = false;
  overlay.scrollTop = 0;
  $("helpTitle").focus({ preventScroll: true });
}
function closeHelp() {
  const overlay = $("helpOverlay");
  if (overlay.hidden) return;
  overlay.hidden = true;
  if (started) {
    setSpeed(helpPrevSpeed);
    canvas.focus({ preventScroll: true });
  } else {
    $("helpBtn").focus({ preventScroll: true });
  }
}
$("helpBtn").addEventListener("click", openHelp);
$("helpClose").addEventListener("click", closeHelp);

const soundBtn = $("soundBtn");
function syncSoundBtn() { soundBtn.textContent = `Sound: ${sound.on ? "on" : "off"}`; soundBtn.setAttribute("aria-pressed", String(sound.on)); }
soundBtn.addEventListener("click", () => { sound.toggle(); syncSoundBtn(); });
syncSoundBtn();

// ---------------------------------------------------------------- splash art

function drawSplash() {
  const c = $("splashCanvas");
  const x = c.getContext("2d");
  x.setTransform(2,0,0,2,0,0);
  const W = 520, H = 150;
  const sky = x.createLinearGradient(0, 0, 0, 52);
  sky.addColorStop(0, "#599f99");
  sky.addColorStop(1, "#ffe398");
  x.fillStyle = sky;
  x.fillRect(0, 0, W, 52);
  const soil = x.createLinearGradient(0, 52, 0, H);
  soil.addColorStop(0, "#8b5e35");
  soil.addColorStop(1, "#4a2e1b");
  x.fillStyle = soil;
  x.fillRect(0, 52, W, H - 52);
  const rnd = Sim.mulberry32(42);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,220,170,${rnd() * 0.12})`; x.fillRect(rnd() * W, 52 + rnd() * (H - 52), 2, 2); }
  for (let px = 0; px < W; px += 2) { x.strokeStyle = ["#4f7d2a", "#6c9c3b", "#7fb045"][(rnd() * 3) | 0]; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, 54); x.lineTo(px + (rnd() - 0.5) * 5, 40 - rnd() * 14); x.stroke(); }
  oval(x,388,20,16,16,"#fff6bd");
  for (let i=0;i<90;i++) {
    const a=rnd()*W;
    oval(x,a,52,5+rnd()*15,5+rnd()*15,"#42683268");
  }
  for (const a of [12,35,330,421,509]) {
    const b=10+rnd()*18;
    x.fillStyle="#345630";
    x.fillRect(a,b,2,55-b);
    oval(x,a-5,b+14,6,3,"#688832");
    blossom(x,a,b,9+rnd()*6);
  }
  for (let i=0;i<28;i++) {
    const a=rnd()*W;
    x.strokeStyle="#e5a55b80";
    x.lineWidth=1.2;
    x.beginPath();
    x.moveTo(a,53);
    x.bezierCurveTo(a-13,67,a+18,69,a+rnd()*25,67+rnd()*40);
    x.stroke();
  }
  // Tunnels.
  x.strokeStyle = "#291516";
  x.lineWidth = 11;
  x.lineCap = "round";
  x.beginPath();
  x.moveTo(260, 52); x.bezierCurveTo(255, 80, 280, 88, 300, 98); x.lineTo(380, 100);
  x.moveTo(300, 98); x.bezierCurveTo(240, 110, 190, 112, 140, 118);
  x.moveTo(380, 100); x.bezierCurveTo(420, 110, 440, 125, 470, 128);
  x.stroke();
  x.fillStyle = "#b46c39";
  for (const [cx, cy, rx, ry] of [[380, 102, 32, 13], [130, 120, 36, 14], [470, 130, 30, 12]]) { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); x.fill(); }
  // Queen and brood.
  drawAnt(x, 130, 120, 0.1, "#2e2118", 2.6, 1, { shadow: false, queen: true });
  for (let i = 0; i < 6; i++) drawBrood(x, 360 + i * 7, 106 - (i % 2) * 3, i % 3);
  // Marching ants above and below.
  for (let i = 0; i < 7; i++) drawAnt(x, 40 + i * 30, 48, 0, "#1d1710", 1.6, i, {});
  for (let i = 0; i < 3; i++) drawAnt(x, 220 + i * 32, 106 - i*3, 0, "#d29456", 1.5, i * 2, { shadow: false });
  drawAnt(x, 300, 46, 0.1, "#b3381f", 1.9, 3, { soldier: true });
  // A spider lurking on the right.
  drawSpider(x, { x: 470, y: 30, heading: Math.PI + 0.3, walk: 2, hp: 1, maxHp: 1, state: "wander" }, 0);
}

// ---------------------------------------------------------------- main loop

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = viewport.clientWidth, h = viewport.clientHeight;
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
  if (game) { clampCam("yard"); clampCam("nest"); }
}
new ResizeObserver(resize).observe(viewport);
resize();

let lastFrame = performance.now();
let acc = 0;
function frame(now) {
  const real = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!started && game && !game.over) {
    // Attract mode: the demo colony keeps living behind the start screen.
    acc += real;
    while (acc >= STEP) { Sim.step(game, STEP); acc -= STEP; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#213516";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    renderYard(now / 1000);
    renderMinimap();
  } else if (started && game) {
    panKeys(real);
    acc += real * speed;
    let steps = 0;
    while (acc >= STEP && steps < 10) { Sim.step(game, STEP); acc -= STEP; steps++; }
    if (steps >= 10) acc = 0;
    if (follow && selectedId) {
      const a = game.ants.find((b) => b.id === selectedId);
      if (a && a.layer === "surface" && view === "yard") { cams.yard.x += (a.x - cams.yard.x) * 0.1; cams.yard.y += (a.y - cams.yard.y) * 0.1; clampCam("yard"); }
      if (a && a.layer === "nest" && view === "nest") { cams.nest.x += (a.cx * CS - cams.nest.x) * 0.1; cams.nest.y += (a.cy * CS - cams.nest.y) * 0.1; clampCam("nest"); }
    }
    const t = now / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#213516";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (view === "yard") renderYard(t); else renderNest(game.t);
    if (speed === 0) {
      const dpr = canvas.width / Math.max(1, canvas.clientWidth);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      label(ctx, "❚❚ PAUSED", canvas.clientWidth / 2, canvas.clientHeight - 24, "#fff", 16, true);
    }
    renderMinimap();
    updateHud(real);
  }
  requestAnimationFrame(frame);
}

// Build a quiet demo colony behind the start screen so the window isn't empty.
function demo() {
  game = Sim.createGame({ seed: 4242 });
  yardBg = buildYardBg(4242);
  soilBg = buildSoilBg(4242);
  for (let i = 0; i < 30 * 40; i++) Sim.step(game, STEP);
  cams.yard = { x: 760, y: 700, zoom: 1.3 };
  clampCam("yard");
}

// A read-only handle for automated checks (tests/underfoot-browser checks read it).
window.__underfoot = {
  get game() { return game; },
  get view() { return view; },
  cams,
  cellSize: CS,
  sim: Sim,
};

for (const c of document.querySelectorAll("[data-ant]")) {
  const kind = c.dataset.ant;
  drawAnt(c.getContext("2d"), 180, 86, 0, COLORS[0],
    kind === "queen" ? 17 : kind === "major" ? 14 : 11, .3,
    { soldier: kind === "major", queen: kind === "queen", shadow: false });
}
drawSplash();
buildToolbar();
syncSliderLabels();
demo();
setChromeInert(true);
requestAnimationFrame(frame);
