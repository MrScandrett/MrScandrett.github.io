// Square sources map the full unit disc to a circle surface's four corner pins.
import { scenicLooks } from './scenes.mjs';

const TAU = Math.PI * 2;
const circle = { group: 'Circular sources', square: true, fps: 30 };
const choice = (key, label, def, options) => ({key, label, type: 'select', def, options});
const range = (key, label, min, max, def) => ({key, label, type: 'range', min, max, step: 1, def});

function disc(ctx, x, y, radius, color) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fillStyle = color; ctx.fill();
}

function brass(ctx, size) {
  const metal = ctx.createLinearGradient(0, 0, size, size);
  for (const [stop, color] of [[0,'#3e2d20'],[0.22,'#c99d5e'],[0.44,'#f1ce87'],[0.55,'#88683e'],[0.8,'#49392c'],[1,'#c39a60']]) {
    metal.addColorStop(stop, color);
  }
  return metal;
}

function clockFace(ctx, size) {
  const r = size / 2;
  disc(ctx, r, r, r * 0.994, '#392a21');
  disc(ctx, r, r, r * 0.979, brass(ctx, size));
  const enamel = ctx.createRadialGradient(r*0.8, r*0.6, 0, r, r, r);
  enamel.addColorStop(0, '#fffae9'); enamel.addColorStop(0.84, '#e5d8ba'); enamel.addColorStop(1, '#a89370');
  disc(ctx, r, r, r * 0.92, enamel);
  ctx.save(); ctx.translate(r, r);
  ctx.strokeStyle = '#3d3730'; ctx.fillStyle = '#302b26';
  ctx.font = '600 ' + r * 0.19 + 'px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 60; i++) {
    const a = TAU * i / 60, x = Math.sin(a), y = -Math.cos(a), hour = i % 5 === 0;
    ctx.lineWidth = r * (hour ? 0.014 : 0.006); ctx.beginPath();
    ctx.moveTo(x*r*0.88, y*r*0.88); ctx.lineTo(x*r*(hour ? 0.79 : 0.84), y*r*(hour ? 0.79 : 0.84)); ctx.stroke();
    if (hour) ctx.fillText(String(i / 5 || 12), x*r*0.67, y*r*0.67);
  }
  ctx.restore();
}

function clock(ctx, w, h, t, p, st) {
  if (!st.face) {
    st.face = ctx.canvas.ownerDocument?.createElement('canvas') ?? new OffscreenCanvas(w,h);
    st.face.width = w; st.face.height = h;
    clockFace(st.face.getContext('2d'), w);
  }
  if (st.mode !== p.mode || st.hour !== p.hour || st.minute !== p.minute) {
    Object.assign(st, { mode: p.mode, hour: p.hour, minute: p.minute, start: t });
  }
  const now = new Date();
  const seconds = p.mode === 'local' ? now.getHours()*3600 + now.getMinutes()*60 + now.getSeconds() + now.getMilliseconds()/1000
    : Number(p.hour)*3600 + Number(p.minute)*60 + (p.mode === 'run' ? t - st.start : 0);
  ctx.clearRect(0, 0, w, h); ctx.drawImage(st.face, 0, 0);
  const r = w/2;
  ctx.save(); ctx.translate(r,r); ctx.lineCap = 'round';
  for (const [period, length, width, color] of [[43200,0.45,0.044,'#302b27'],[3600,0.67,0.028,'#302b27'],[60,0.77,0.009,'#953e30']]) {
    const a = seconds * TAU / period, x = Math.sin(a), y = -Math.cos(a);
    ctx.strokeStyle = color; ctx.lineWidth = width*r; ctx.beginPath();
    ctx.moveTo(-x*r*0.10, -y*r*0.10); ctx.lineTo(x*r*length, y*r*length); ctx.stroke();
  }
  disc(ctx, 0, 0, r*0.035, '#b18c55'); ctx.restore();
}

let lunarImage;
function moon(ctx, w, h, t, p, st) {
  if (!lunarImage) {
    lunarImage = new Image();
    lunarImage.src = new URL('../../../images/lessons/seeing-light-lab/moon-nearside-lro.jpg', import.meta.url);
  }
  const phase = ((Number(p.phase)/100 + (p.motion === 'cycle' ? t/120 : 0)) % 1 + 1) % 1;
  const ready = lunarImage.complete && lunarImage.naturalWidth > 0;
  if (st.phase === phase && st.ready === ready) return;
  Object.assign(st, {phase, ready});
  const r = w*0.492;
  ctx.clearRect(0, 0, w, h); ctx.save(); ctx.translate(w/2, h/2);
  ctx.beginPath(); ctx.arc(0,0,r,0,TAU); ctx.clip();
  disc(ctx, 0, 0, r, '#b9b9b0');
  if (ready) ctx.drawImage(lunarImage, -r, -r, 2*r, 2*r);
  // In orthographic projection the terminator is half an ellipse. Shade the
  // left limb while waxing and the right limb while waning.
  const waxing = phase <= 0.5;
  ctx.scale(waxing ? 1 : -1, 1);
  const k = Math.cos(TAU * phase);
  ctx.beginPath(); ctx.arc(0,0,r,Math.PI/2,3*Math.PI/2);
  if (Math.abs(k) < 1e-6) ctx.lineTo(0,r);
  else ctx.ellipse(0,0,r*Math.abs(k),r,0,-Math.PI/2,Math.PI/2,k < 0);
  ctx.closePath(); ctx.fillStyle = 'rgba(3,6,12,0.965)'; ctx.fill();
  ctx.restore();
}

function porthole(ctx, w, h, t, p, st) {
  const r = w/2;
  ctx.clearRect(0,0,w,h);
  disc(ctx,r,r,r*0.994,'#292926');
  disc(ctx,r,r,r*0.979,brass(ctx,w));
  disc(ctx,r,r,r*0.868,'#42392d');
  ctx.save(); ctx.beginPath(); ctx.arc(r,r,r*0.844,0,TAU); ctx.clip();
  const key = Object.hasOwn(scenicLooks,p.weather) ? p.weather : 'rain';
  if (key !== st.key) { st.key = key; st.sky = {}; }
  scenicLooks[key].draw(ctx,w,h,t,{},st.sky);
  const glass = ctx.createRadialGradient(r,r,r*0.6,r,r,r*0.85);
  glass.addColorStop(0,'#10222a00'); glass.addColorStop(1,'#10161980');
  ctx.fillStyle = glass; ctx.fillRect(0,0,w,h); ctx.restore();
  for (let i=0; i<8; i++) {
    const a = TAU*(i+0.5)/8, x = r+r*0.923*Math.cos(a), y = r+r*0.923*Math.sin(a);
    disc(ctx,x,y,r*0.022,'#4c3b2f'); disc(ctx,x-r*0.003,y-r*0.005,r*0.014,'#caaa71');
  }
}

export const circularLooks = {
  stageClock: {...circle, label:'Clock', icon:'◷', draw:clock, params:[
    choice('mode','Clock mode','local',[['local','Live local time'],['hold','Hold at set time'],['run','Run from set time']]),
    range('hour','Set hour',1,12,10), range('minute','Set minute',0,59,10),
  ]},
  lunarDisc: {...circle, label:'Moon', icon:'☾', draw:moon, params:[
    range('phase','Lunar cycle (%) · 0 new · 25 first quarter · 50 full · 75 last quarter',0,100,50),
    choice('motion','Motion','hold',[['hold','Hold phase'],['cycle','Cycle every 2 minutes']]),
  ]},
  weatherWindow: {...circle, label:'Round weather window', icon:'◉', draw:porthole, params:[
    choice('weather','Weather outside','rain',[['clouds','Day sky'],['sunset','Sunset'],['nightsky','Night sky'],['rain','Rain'],['snow','Snow'],['lightning','Storm']]),
  ]},
};
