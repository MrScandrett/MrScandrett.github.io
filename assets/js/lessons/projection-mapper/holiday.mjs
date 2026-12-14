/* Stage Mapper holiday looks: snowfall, a Christmas Eve house with Santa's sleigh across the moon,
 * stockings by the fireplace, the nativity under the star, and Nutcracker ambience (the growing
 * tree, the Waltz of the Snowflakes, the Sugar Plum Fairy, the Land of Sweets).
 * Drawn in a 1024 × 576 design space. The hearth uses a credited 1912 book illustration.
 * Nothing flashes faster than once a second (photosensitivity: stay under 3 per second). */

import { texture, lunar, milkyWay, timber, horizon } from './winter.mjs';
import { noise } from './scenes.mjs';
import { snowfall, starField, shiningStar, drawGarland, makeCanvas } from './lettering.mjs';

const TAU = Math.PI * 2;
const W = 1024, H = 576;

function scene(label, group, draw, params = [], extra = {}) {
  return {
    label, group, params, ...extra,
    draw(ctx, w, h, t, p, st) {
      ctx.save();
      ctx.scale(w / W, h / H);
      draw(ctx, t, p, st);
      ctx.restore();
    },
  };
}

const lin = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const glow = (c, x, y, r, col, a = 1) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
};
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

function nightSky(c, t, st, top = '#020515', mid = '#0b1a44', bottom = '#24386b') {
  c.fillStyle = lin(c, 0, H, [[0, top], [0.6, mid], [1, bottom]]);
  c.fillRect(0, 0, W, H);
  starField(c, W, H, t, st, 200, 0.75);
}

function moon(c, x, y, r) {
  glow(c, x, y, r * 4, 'rgba(210,225,255,A)', 0.35);
  c.fillStyle = '#f4f2e6'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  const photo = lunar();
  if (photo) {
    c.save(); c.clip(); c.globalAlpha = 0.62;
    c.drawImage(photo, x-r, y-r, 2*r, 2*r); c.restore();
  }
}

function snowGround(c, y, color = '#dfe8f5', shade = '#9fb3d1') {
  c.fillStyle = lin(c, y - 30, H, [[0, color], [1, shade]]);
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 32) c.lineTo(x, y + Math.sin(x * 0.011) * 14 + Math.sin(x * 0.037) * 5);
  c.lineTo(W, H); c.closePath(); c.fill();
}

function pine(c, x, base, hgt, col = '#0c2418', snow = true) {
  const tiers = 4;
  for (let i = 0; i < tiers; i++) {
    const y0 = base - hgt * (i / tiers) * 0.85, y1 = y0 - hgt * 0.42, wd = hgt * 0.36 * (1 - i / (tiers + 1));
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x - wd, y0); c.lineTo(x, y1); c.lineTo(x + wd, y0); c.closePath(); c.fill();
    if (snow) {
      c.fillStyle = 'rgba(235,242,255,0.85)';
      c.beginPath(); c.moveTo(x - wd * 0.9, y0 - 2); c.quadraticCurveTo(x, y0 - hgt * 0.08, x + wd * 0.9, y0 - 2); c.quadraticCurveTo(x, y0 - hgt * 0.02, x - wd * 0.9, y0 - 2); c.fill();
    }
  }
  c.fillStyle = '#2a1a10'; c.fillRect(x - hgt * 0.03, base - 2, hgt * 0.06, hgt * 0.08);
}

function cottage(c, x, base, s, t, seed) {
  c.fillStyle = '#4c6489';
  c.beginPath(); c.ellipse(x, base, 80*s, 7*s, 0, 0, TAU); c.fill();
  const wd = 90 * s, ht = 60 * s;
  c.fillStyle = '#1a1424'; c.fillRect(x - wd / 2, base - ht, wd, ht);
  c.beginPath(); c.moveTo(x - wd * 0.62, base - ht); c.lineTo(x, base - ht - 46 * s); c.lineTo(x + wd * 0.62, base - ht); c.closePath(); c.fill();
  c.fillStyle = '#eef3fb';
  c.beginPath(); c.moveTo(x - wd * 0.66, base - ht + 2); c.lineTo(x, base - ht - 50 * s); c.lineTo(x + wd * 0.66, base - ht + 2); c.lineTo(x + wd * 0.5, base - ht + 6); c.lineTo(x, base - ht - 38 * s); c.lineTo(x - wd * 0.5, base - ht + 6); c.closePath(); c.fill();
  const flick = 0.85 + 0.15 * Math.sin(t * 2.1 + seed * 5);
  for (const dx of [-0.25, 0.25]) {
    glow(c, x + dx * wd, base - ht * 0.55, 22 * s, 'rgba(255,190,90,A)', 0.45 * flick);
    c.fillStyle = `rgba(255,${200 + 20 * flick},${110 + 30 * flick},1)`;
    c.fillRect(x + dx * wd - 9 * s, base - ht * 0.7, 18 * s, 18 * s);
  }
}

function smoke(c, x, y, t, s = 1) {
  for (let i = 0; i < 9; i++) {
    const u = ((t * 0.08 + i / 9) % 1);
    const px = x + Math.sin(u * 6 + i) * 14 * s + u * 60 * s, py = y - u * 160 * s;
    c.fillStyle = `rgba(200,210,230,${0.22 * (1 - u)})`;
    c.beginPath(); c.arc(px, py, (8 + u * 26) * s, 0, TAU); c.fill();
  }
}

/* Santa's sleigh and nine reindeer as one silhouette, drawn facing right. */
function sleigh(c, x, y, s, t) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = '#0a0d18'; c.strokeStyle = '#0a0d18'; c.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const rx = 70 + i * 34 + (i % 2) * 4, ry = -8 - i * 3 + Math.sin(t * 6 + i) * 2;
    const leg = Math.sin(t * 8 + i) * 5;
    c.beginPath(); c.ellipse(rx, ry, 12, 5.5, -0.15, 0, TAU); c.fill();              // body
    c.beginPath(); c.moveTo(rx + 9, ry - 2); c.lineTo(rx + 16, ry - 12); c.lineTo(rx + 21, ry - 11); c.lineTo(rx + 14, ry - 1); c.fill(); // neck/head
    c.beginPath(); c.moveTo(rx + 17, ry - 12); c.lineTo(rx + 15, ry - 20); c.moveTo(rx + 16, ry - 16); c.lineTo(rx + 20, ry - 21); c.moveTo(rx + 18, ry - 12); c.lineTo(rx + 23, ry - 18); c.stroke(); // antlers
    c.beginPath(); c.moveTo(rx - 8, ry + 3); c.lineTo(rx - 12 - leg, ry + 13); c.moveTo(rx + 7, ry + 3); c.lineTo(rx + 11 + leg, ry + 13); c.stroke();
    if (i === 8) glow(c, rx + 22, ry - 9, 9, 'rgba(255,40,40,A)', 0.95);               // the red nose
  }
  c.beginPath(); c.moveTo(56, -6); c.lineTo(370, -36); c.stroke();                      // reins
  // Sleigh body with a curled runner, a sack and Santa.
  c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(-48, -26, -30, -30); c.lineTo(20, -20); c.quadraticCurveTo(40, -18, 46, -30); c.quadraticCurveTo(58, -10, 40, 2); c.closePath(); c.fill();
  c.lineWidth = 3; c.beginPath(); c.moveTo(-50, 10); c.lineTo(48, 10); c.quadraticCurveTo(66, 10, 62, -2); c.stroke();
  c.beginPath(); c.moveTo(-30, 2); c.lineTo(-30, 10); c.moveTo(30, 2); c.lineTo(30, 10); c.stroke();
  c.beginPath(); c.arc(-24, -36, 15, 0, TAU); c.fill();                                // sack
  c.beginPath(); c.arc(10, -36, 10, 0, TAU); c.fill();                                 // Santa
  c.beginPath(); c.arc(12, -52, 7, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(6, -56); c.lineTo(18, -57); c.lineTo(4, -68); c.fill();
  c.restore();
}

/* ── 'Twas the Night Before Christmas ─────────────────────────────── */
function christmasEve(c, t, p, st) {
  nightSky(c, t, st);
  milkyWay(c, 0.82, t);
  const mx = 760, my = 120;
  if (p.moon !== 0) moon(c, mx, my, 58);
  // The sleigh crosses in front of the moon every `every` seconds.
  const every = p.sleigh;
  if (every > 0) {
    const u = (t % every) / Math.min(every, 14);
    if (u < 1) sleigh(c, -420 + u * 1700, 230 - u * 170 + Math.sin(u * 9) * 8, 0.55, t);
  }
  // Far hills and village.
  horizon(c, makeCanvas, hash);
  snowGround(c, 414, '#879fc3', '#304771');
  cottage(c, 216, 430, 0.56, t, 2);
  cottage(c, 881, 431, 0.48, t, 3);
  // The house.
  const hx = 512, base = 470;
  c.fillStyle = '#231a2c'; c.fillRect(hx - 170, base - 170, 340, 170);
  timber(c);
  c.fillRect(hx + 70, base - 300, 46, 110);                                                  // chimney
  c.fillStyle = '#1a1322';
  c.beginPath(); c.moveTo(hx - 205, base - 168); c.lineTo(hx, base - 300); c.lineTo(hx + 205, base - 168); c.closePath(); c.fill();
  c.fillStyle = lin(c, 164, 320, [[0,'#fffaff'],[0.7,'#aac3e5'],[1,'#6b8ab5']]);
  c.beginPath(); c.moveTo(hx - 212, base - 164); c.lineTo(hx, base - 306); c.lineTo(hx + 212, base - 164);
  for (let x = hx + 200; x > hx - 205; x -= 20) c.lineTo(x, base - 160 + (x % 40 ? 6 : 12)); c.closePath(); c.fill();
  c.fillRect(hx + 66, base - 306, 54, 10);
  // Recessed gable, attic light and warm bulbs under the snowy fascia.
  c.fillStyle = '#221929'; c.beginPath(); c.moveTo(335,316);
  c.lineTo(512,194); c.lineTo(689,316); c.fill();
  c.fillStyle = '#ffcb80'; c.beginPath(); c.arc(512,265,21,0,TAU); c.fill();
  c.fillStyle = '#341d1e'; c.fillRect(510,243,4,44); c.fillRect(490,263,44,4);
  glow(c,512,265,60,'rgba(255,153,56,A)',0.5);
  for (let i = -10; i <= 10; i++) {
    const x = 512 + i * 18, y = 199 + Math.abs(i) * 12;
    const light = (p.lights ?? 1) * (0.8 + 0.2 * Math.sin(t * 1.6 + i));
    glow(c,x,y,17,'rgba(255,164,60,A)',light);
    c.fillStyle = `rgba(255,241,186,${light})`;
    c.beginPath(); c.arc(x,y,3,0,TAU); c.fill();
  }
  smoke(c, hx + 93, base - 310, t, 1);
  // Windows: warm light, a tree in the left one.
  const flick = 0.9 + 0.1 * Math.sin(t * 3.1) * Math.sin(t * 1.7);
  for (const wx of [hx - 110, hx + 110]) {
    glow(c, wx, base - 95, 90, 'rgba(255,180,80,A)', 0.35 * flick);
    c.fillStyle = lin(c, base - 130, base - 60, [[0, '#ffe2a0'], [1, '#f2a24a']]);
    c.fillRect(wx - 38, base - 132, 76, 72);
    c.strokeStyle = '#231a2c'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(wx, base - 132); c.lineTo(wx, base - 60); c.moveTo(wx - 38, base - 96); c.lineTo(wx + 38, base - 96); c.stroke();
    c.fillStyle = '#eef3fb'; c.fillRect(wx - 44, base - 62, 88, 7);
  }
  c.fillStyle = '#1f5a2e';
  c.beginPath(); c.moveTo(hx - 130, base - 64); c.lineTo(hx - 110, base - 122); c.lineTo(hx - 90, base - 64); c.fill();
  for (let i = 0; i < 6; i++) { c.fillStyle = ['#ff4040', '#ffd040', '#40a0ff'][(i + Math.floor(t)) % 3]; c.beginPath(); c.arc(hx - 118 + (i % 3) * 8, base - 75 - Math.floor(i / 3) * 18, 2.4, 0, TAU); c.fill(); }
  // Door with a wreath.
  c.fillStyle = '#4a1a1a'; c.fillRect(hx - 30, base - 110, 60, 110);
  c.strokeStyle = '#1f6a35'; c.lineWidth = 9; c.beginPath(); c.arc(hx, base - 72, 16, 0, TAU); c.stroke();
  c.fillStyle = '#d3122a'; c.beginPath(); c.arc(hx, base - 56, 5, 0, TAU); c.fill();
  glow(c, hx, base - 120, 26, 'rgba(255,210,140,A)', 0.6);
  snowGround(c, base);
  c.fillStyle = '#7792ba77'; c.beginPath(); c.moveTo(482,459);
  c.bezierCurveTo(497,500,362,502,318,H); c.lineTo(518,H);
  c.bezierCurveTo(489,523,568,507,542,459); c.fill();
  for (const x of [402,622]) glow(c,x,469,80,'rgba(255,182,81,A)',0.48*flick);
  snowfall(c, W, H, t, st, p.snow, p.wind ?? 0.12);
}

function snowfallLook(c, t, p, st) {
  const bg = p.sky;
  if (bg === 'black') { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); }
  else if (bg === 'dusk') { c.fillStyle = lin(c, 0, H, [[0, '#1b1b48'], [0.6, '#5a4a8a'], [1, '#d99aa8']]); c.fillRect(0, 0, W, H); }
  else {
    nightSky(c, t, st);
    milkyWay(c, 0.82, t);
    if (bg === 'village') {
      horizon(c, makeCanvas, hash);
      snowGround(c, 408, '#92aace', '#334975');
      [[222, 429, 0.55, 1], [347, 451, 0.86, 2], [515, 426, 0.53, 3], [658, 463, 1.12, 4], [796, 422, 0.61, 5]].forEach(([x, b, s, k]) => cottage(c, x, b, s, t, k));
      snowGround(c, 470);
      c.fillStyle = '#291f30'; c.fillRect(675, 363, 12, 25);
      smoke(c, 681, 365, t, 0.65);
      for (const x of [347,658]) glow(c,x,465,78,'rgba(255,188,100,A)',0.35);
    }
  }
  snowfall(c, W, H, t, st, p.amount, p.wind);
}

/* ── The stockings were hung by the chimney with care ─────────────── */
let stockingPrint;

function hearth(c, t, p, st) {
  if (!stockingPrint) {
    stockingPrint = new Image();
    stockingPrint.src = new URL('../../../images/projection-scenes/stockings-hearth-cutout.webp', import.meta.url);
  }
  c.clearRect(0, 0, W, H);
  if (!stockingPrint.complete || !stockingPrint.naturalWidth) return;
  // Keep the scan's proportions. The outer margin is transparent on every frame.
  const scale = H / 403;
  c.save();
  c.translate(W / 2, H / 2);
  c.scale(scale, scale);
  c.translate(-325, -275.5);
  c.drawImage(stockingPrint, 55, 78, 540, 395);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = 'rgba(12,9,12,' + (1 - p.pageLight) + ')';
  c.fillRect(55, 78, 540, 395);
  if (!p.fire) { c.restore(); return; }

  const phase = (t % 60) / 60;
  const breath = noise(phase * 2, 0.68);
  glow(c, 324, 424, 142, 'rgba(238,128,45,A)', p.fire * (0.12 + 0.18 * breath));
  c.globalCompositeOperation = 'screen';
  // The two long stockings hang in front of the reconstructed fireback.
  c.beginPath(); c.rect(179, 302, 285, 144);
  c.moveTo(324, 301); c.lineTo(355, 301); c.lineTo(351, 356);
  c.lineTo(354, 386); c.lineTo(351, 403); c.lineTo(342, 404);
  c.lineTo(340, 369); c.lineTo(336, 401); c.lineTo(325, 404);
  c.lineTo(323, 390); c.lineTo(328, 355); c.closePath(); c.clip('evenodd');

  if (!st.flame) {
    st.flame = makeCanvas(174, 56).getContext('2d');
    st.heat = st.flame.createImageData(174, 56);
  }
  const {width, height, data} = st.heat;
  for (let y = 0, i = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++, i += 4) {
      const u = (x + 0.5) / width;
      const base = 0.81 + 0.05 * Math.sin(9 * u);
      const rise = base - v;
      const draft = noise(u * 1.4, v * 0.52 + phase * 5);
      const fuel = noise(u * 2.6 + draft * 0.52, v * 0.6 + phase * 10);
      const envelope = Math.sin(Math.PI * u) ** 0.7;
      const wick = 0.5 + 0.5 * Math.sin(TAU * (7 * u + 0.75 * draft + 0.28 * fuel));
      const tip = (0.15 + 0.83 * wick ** 1.8) * (0.50 + fuel * 0.7) * envelope * p.fire;
      const heat = Math.max(0, Math.min(1, (tip - Math.max(0, rise)) * 4.5 + (fuel - 0.47) * 1.8));
      const coals = Math.exp(-Math.abs(rise) * 25) * (0.3 + fuel);
      const fade = Math.max(0, Math.min(1, (rise + 0.12) * 9));
      data[i] = 162 + 90 * heat;
      data[i+1] = 47 + 154 * heat * heat;
      data[i+2] = 19 + 88 * heat ** 3;
      data[i+3] = 235 * p.fire * envelope * fade * Math.min(1, heat ** 1.6 + coals);
    }
  }
  st.flame.putImageData(st.heat, 0, 0);
  c.drawImage(st.flame.canvas, 195, 350, 254, 96);
  // Each cinder fades out before its path repeats.
  for (let i = 0; i < 8; i++) {
    const age = (phase * (9 + i % 3) + hash(i + 23)) % 1;
    const x = 211 + hash(i + 41) * 213 + Math.sin(TAU * (age + i)) * 3;
    c.fillStyle = 'rgba(255,184,97,' + (p.fire * 0.60 * Math.sin(Math.PI * age) ** 2) + ')';
    c.beginPath(); c.arc(x, 426 - age * (23 + hash(i + 9) * 31), 0.68, 0, TAU); c.fill();
  }
  c.restore();
}

/* ── Nativity: the star over Bethlehem ─────────────────────────────── */
// A rider and dromedary in profile. The feet meet the same ridge as the
// landscape, with opposite pairs of legs taking turns carrying the weight.
function magus(c, x, ground, scale, phase, index) {
  c.save();
  c.translate(x, ground(x)); c.scale(scale,scale);
  c.fillStyle = c.strokeStyle = '#090d21';
  c.lineCap = 'round';
  const bob = Math.cos(phase*2)*1.2;
  for (let leg=0; leg<4; leg++) {
    const hip = leg<2 ? -19 : 18;
    const angle = phase + [0,Math.PI,Math.PI*.8,Math.PI*1.8][leg];
    const lift = Math.max(0,Math.sin(angle));
    // A planted hoof travels backward at ground speed. Lift it on return.
    const step = (angle/TAU)%1;
    const foot = hip + (step < .5 ? -10*Math.cos(angle) : 10-40*(step-.5));
    const y = (ground(x+foot*scale)-ground(x))/scale - lift*6;
    const knee = hip + (foot-hip)*.44 + (hip<0 ? -4 : 4)*lift;
    c.lineWidth=5;
    c.beginPath(); c.moveTo(hip,-38+bob); c.lineTo(knee,-19-lift*3); c.stroke();
    c.lineWidth=3;
    c.beginPath(); c.moveTo(knee,-19-lift*3); c.lineTo(foot,y); c.lineTo(foot+5,y); c.stroke();
  }
  c.translate(0,bob);
  c.beginPath(); c.moveTo(-26,-37);
  c.bezierCurveTo(-30,-54,-17,-47,-10,-58);
  c.bezierCurveTo(0,-73,10,-49,20,-49);
  c.bezierCurveTo(38,-39,31,-66,42,-67);
  c.lineTo(40,-73); c.lineTo(46,-67);
  c.quadraticCurveTo(60,-62,55,-58); c.lineTo(45,-58);
  c.bezierCurveTo(38,-51,42,-29,21,-34);
  c.quadraticCurveTo(-5,-23,-26,-37); c.fill();
  c.lineWidth=2;
  c.beginPath(); c.moveTo(-23,-45); c.quadraticCurveTo(-31,-41,-29+3*Math.sin(phase),-23); c.stroke();
  // Cloak, head covering and reins.
  c.beginPath(); c.moveTo(-19,-48); c.lineTo(-10,-77);
  c.quadraticCurveTo(-5,-84,2,-77); c.lineTo(10,-45); c.lineTo(-2,-37); c.fill();
  c.beginPath(); c.ellipse(-4,-84,6,8,0,0,TAU); c.fill();
  c.beginPath(); c.ellipse(-5,-88,8,4+index,-.18,0,TAU); c.fill();
  c.lineWidth=4; c.beginPath(); c.moveTo(-4,-75); c.lineTo(12,-63); c.stroke();
  c.lineWidth=1; c.beginPath(); c.moveTo(12,-63); c.quadraticCurveTo(30,-48,49,-61); c.stroke();
  c.restore();
}

function journey(c,t,p,st) {
  // Track the three riders. Integrate speed changes so pausing holds the
  // current stride instead of sending the caravan back to its starting pose.
  const elapsed = Math.max(0,t-(st.journeyTime ?? 0));
  st.journeyTime = t;
  st.journeyCycle = ((st.journeyCycle ?? 0) + elapsed*(p.travel ?? 1)/30) % 1;
  const phase = TAU*st.journeyCycle;
  const far = p.view==='ridge';
  const scale = far ? .55 : 1.23;
  // Ten strides carry the ground through one complete terrain repeat.
  const distance = 400*scale;
  const sway = 15*Math.sin(phase);
  const ridge = x => {
    const u = TAU*(x-sway)/distance + phase;
    return (far ? 368 : 431) - .095*x + scale*(10*Math.sin(u) + 3*Math.sin(2*u+.7));
  };
  function hill(yAt, color) {
    c.fillStyle=color; c.beginPath(); c.moveTo(0,H);
    for(let x=0;x<=W;x+=4) c.lineTo(x,yAt(x));
    c.lineTo(W,H); c.fill();
  }
  hill(x=>372+32*Math.sin(x*.007)+11*Math.sin(x*.024),'#444264');
  hill(x=>403+35*Math.cos(x*.011),'#262948');
  // Lamps on the distant hill beneath the guiding star.
  for(let i=0;i<32;i++) {
    const x=678+i*7, y=(far ? 293 : 329)+Math.abs(x-790)*.32-hash(i+41)*27;
    c.fillStyle='#191c37'; c.fillRect(x,y,15,150);
    if(i%6===0) { c.beginPath(); c.arc(x+7.5,y,7.5,Math.PI,0); c.fill(); }
    if(i%3) { glow(c,x+6,y+9,8,'rgba(255,174,72,A)',.35); c.fillStyle='#ffdc97'; c.fillRect(x+5,y+7,2,4); }
  }
  for(let i=0;i<3;i++) {
    const x=388+sway+(1-i)*100*scale;
    magus(c,x,ridge,scale,phase*10+i*2.1,i);
  }
  hill(ridge,'#090d21');
  // Faster foreground contours give parallax without a cut or a second group.
  hill(x=>431+scale*41+22*Math.sin(TAU*x/(distance*1.4)+phase)
    +8*Math.sin(TAU*x/(distance*.7)+phase*2+.9),'#06091a');
  hill(x=>525+25*Math.sin(TAU*x/(distance*2)+phase+1)
    +5*Math.cos(TAU*x/distance+phase*2),'#030513');
}

// Profiles in stage coordinates. Keep the lit gaps between faces, hands and
// cradle open so the poses remain readable from the back of the house.
function holyFamily(c) {
  c.save();
  const ink = '#05071a', edge = '#ffc97999';
  const shape = (path, color = ink) => {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  };
  const line = (path, width, color = ink) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(new Path2D(path));
  };
  c.lineCap = c.lineJoin = 'round';
  glow(c, 512, 436, 91, 'rgba(255,179,77,A)', .48);
  glow(c, 515, 440, 37, 'rgba(255,233,162,A)', .88);

  // Joseph leans on a crooked staff, chin tucked into his beard.
  line('M475 480 Q474 449 477 421 L479 388 Q482 376 489 381 Q492 384 489 388', 3.2);
  shape(`M421 481 L427 465 Q431 443 429 424 Q427 405 437 391
    L445 384 Q446 373 451 369 C457 364 467 367 470 374
    L471 379 469 382 470 387 467 387 466 390 465 390 Q465 394 459 397
    L455 391 452 395 Q458 403 458 416 L461 441 460 457
    L465 474 Q472 475 472 480 L450 480 446 474 444 480 Z`);
  shape(`M444 377 Q452 355 470 370 L473 377 Q462 372 455 380
    L447 397 433 405 Q436 394 444 377`);
  shape(`M443 395 Q449 393 454 400 L462 414 473 410
    Q477 404 481 408 L482 413 480 417 475 417 459 429
    Q449 425 441 415 Z`);
  line('M454 400 L462 414 472 410 M470 380 L469 382 470 387 467 387 M459 431 L461 451', 1, edge);
  line('M448 395 Q440 404 443 416 L454 428 M449 433 Q446 459 439 472 M458 376 Q450 380 446 391', 1.6, '#473242');

  // Mary's bowed profile, falling veil, folded legs and outstretched hand.
  shape(`M544 480 Q541 469 551 463 L565 455 Q565 446 562 436
    L561 424 556 419 Q551 422 549 417 L547 415 544 415
    L545 410 543 407 C541 396 553 390 563 396
    C576 401 580 416 585 429 Q591 441 590 456
    Q589 466 603 471 L614 478 609 481 Z`);
  shape(`M545 413 C536 397 553 386 565 394
    C579 403 580 422 594 437 L587 437 600 458
    Q580 451 572 430 L558 401 Q549 402 545 413`);
  shape(`M571 414 Q563 418 558 432 L545 439 537 438
    Q534 438 532 440 L530 441 Q529 443 532 443 L537 442 Q540 442 546 445 566 442 576 431 Z`);
  line('M545 409 L544 415 547 415 550 419 M561 426 L558 432 545 439 537 438 M561 457 Q543 465 544 476', 1, edge);
  line('M548 400 Q557 394 562 404 Q569 420 578 425 M550 445 L567 441 574 433 M567 455 Q583 464 585 473', 1.5, '#493442');

  // Swaddled infant resting in straw on a crossed timber stand.
  for (const x of [496, 528]) {
    line(`M${x-8} 457 l17 23 M${x+8} 457 l-17 23`, 4);
  }
  for (let i=0; i<32; i++) {
    const x = 485 + i*1.75;
    line(`M${x} 452 l${(hash(i+91)-.5)*14} ${-4-hash(i)*6}`, 1, '#74411e');
  }
  shape('M493 448 Q496 440 504 440 L517 442 Q525 447 522 451 H493 Z', '#fff0c4');
  shape('M516 445 L517 442 Q516 440 519 440 L520 439 520 437.5 Q520 437 522 438 C527 436 532 439 531 444 Q531 450 524 450 Z', '#fff7d9');
  line('M505 441 Q511 444 512 449 M517 444 L515 448', 1, '#d59955');
  shape('M481 449 L543 449 536 463 489 463 Z');
  line('M482 449 H542', 1.5, '#ffd18c');
  line('M488 454 L537 455', 1, '#53352b');
  c.restore();
}

function nativity(c, t, p, st) {
  const traveling = p.view==='ridge' || p.view==='close';
  const sx = traveling ? 790 : 512, sy = 110, b = p.bright;
  ambientSky(c,t,p,st);
  const skyTime=t*(p.pace ?? 1);
  c.fillStyle=lin(c,160,450,[[0,'#5963aa00'],[.66,'#7371af88'],[1,'#fab57dee']]);
  c.fillRect(0,160,W,310);
  glow(c,sx,360,235,'rgba(255,184,107,A)',.34*b);
  glow(c,sx,sy,126,'rgba(255,226,159,A)',.23*b*(1+.05*Math.sin(skyTime*.55)));
  if (p.beam) {
    const g = c.createLinearGradient(0, sy, 0, 470);
    g.addColorStop(0, `rgba(255,245,200,${0.35 * b * p.beam})`); g.addColorStop(1, 'rgba(255,245,200,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(sx - 6, sy); c.lineTo(sx + 6, sy); c.lineTo(sx + 90, 470); c.lineTo(sx - 90, 470); c.closePath(); c.fill();
  }
  c.save(); c.globalAlpha = Math.min(1, b);
  shiningStar(c, sx, sy, 16 * (0.6 + b * 0.6), skyTime * 0.35);
  c.restore();
  if (traveling) return journey(c,t,p,st);
  // Hills, the town on the far hill, the stable.
  c.fillStyle = '#0d1230';
  c.beginPath(); c.moveTo(0, 420); for (let x = 0; x <= W; x += 32) c.lineTo(x, 380 - Math.sin(x * 0.004 + 0.6) * 60); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.fillStyle = '#080b22';
  const town = [[60, 330, 40, 40], [100, 320, 30, 50], [135, 335, 46, 35], [170, 312, 22, 58], [880, 334, 44, 36], [930, 322, 30, 48], [960, 340, 40, 30]];
  for (const [x, y, ww, hh] of town) { c.fillRect(x, y, ww, H - y); }
  c.beginPath(); c.arc(181, 312, 11, Math.PI, 0); c.fill();
  for (const [x, y] of [[70, 345], [145, 350], [895, 350], [940, 335]]) { c.fillStyle = 'rgba(255,200,110,0.8)'; c.fillRect(x, y, 6, 8); c.fillStyle = '#080b22'; }
  c.fillStyle = '#05071a';
  c.beginPath(); c.moveTo(0, 480); for (let x = 0; x <= W; x += 32) c.lineTo(x, 470 - Math.sin(x * 0.008 + 2) * 20); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  // Palms.
  for (const [px, ph] of [[180, 150], [860, 170]]) {
    c.strokeStyle = '#05071a'; c.lineWidth = 9; c.beginPath(); c.moveTo(px, 480); c.quadraticCurveTo(px + 20, 480 - ph / 2, px + 8, 480 - ph); c.stroke();
    c.fillStyle = '#05071a';
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.45 + Math.sin(t * 0.5 + i) * 0.03;
      c.beginPath(); c.moveTo(px + 8, 480 - ph);
      c.quadraticCurveTo(px + 8 + Math.cos(a) * 50, 480 - ph + Math.sin(a) * 50 - 10, px + 8 + Math.cos(a) * 80, 480 - ph + Math.sin(a) * 50 + 30);
      c.quadraticCurveTo(px + 8 + Math.cos(a) * 40, 480 - ph + Math.sin(a) * 30, px + 8, 480 - ph); c.fill();
    }
  }
  // The stable, lit from within.
  const x0 = 380, x1 = 644, roof = 360, floor = 480;
  glow(c, 512, 445, 170, 'rgba(255,190,100,A)', 0.5 * (0.92 + 0.08 * Math.sin(t * 2.2)));
  c.fillStyle = '#05071a';
  c.beginPath(); c.moveTo(x0 - 30, roof + 14); c.lineTo(512, roof - 40); c.lineTo(x1 + 30, roof + 14); c.lineTo(x1 + 30, roof + 24); c.lineTo(512, roof - 26); c.lineTo(x0 - 30, roof + 24); c.fill();
  c.fillRect(x0, roof + 10, 12, floor - roof); c.fillRect(x1 - 12, roof + 10, 12, floor - roof); c.fillRect(505, roof - 30, 14, 40);
  c.fillRect(x0, floor-1, x1-x0, 11);
  if (p.figures) holyFamily(c);
  // Sheep on the near hill.
  c.fillStyle = '#05071a';
  for (const [x, y] of [[250, 505], [290, 512], [760, 508]]) { c.beginPath(); c.ellipse(x, y, 16, 10, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + 15, y - 4, 6, 5, 0.3, 0, TAU); c.fill(); }
}

/* ── The Nutcracker ────────────────────────────────────────────────── */
const PALETTES = {
  sugarplum: { bg: ['#1b0b2e', '#4a1d5e', '#a14f8f'], orbs: [[255, 170, 220], [200, 150, 255], [255, 220, 240]], dust: [255, 225, 250] },
  sweets: { bg: ['#2a0d24', '#7a2050', '#f29bb5'], orbs: [[255, 120, 160], [120, 230, 200], [255, 230, 140]], dust: [255, 245, 220] },
  snow: { bg: ['#020a1f', '#0f2d5c', '#5b8fc9'], orbs: [[180, 220, 255], [230, 245, 255], [150, 190, 255]], dust: [235, 248, 255] },
};

function fairy(c, t, p, st) {
  const pal = PALETTES[p.palette] || PALETTES.sugarplum;
  c.fillStyle = lin(c, 0, H, [[0, pal.bg[0]], [0.6, pal.bg[1]], [1, pal.bg[2]]]); c.fillRect(0, 0, W, H);
  // Soft out-of-focus orbs drifting up.
  for (let i = 0; i < 28; i++) {
    const [r, g, b] = pal.orbs[i % pal.orbs.length];
    const u = (hash(i) + t * (0.01 + hash(i + 9) * 0.015)) % 1;
    const x = hash(i + 3) * W + Math.sin(t * 0.3 + i) * 30, y = H + 60 - u * (H + 120), rad = 20 + hash(i + 5) * 50;
    const a = 0.18 * Math.sin(u * Math.PI);
    glow(c, x, y, rad, `rgba(${r},${g},${b},A)`, a);
  }
  // The fairy's path: a slow figure-of-eight trailing glitter (dance of the celesta).
  const path = (s) => [512 + Math.sin(s * 0.55) * 360, 280 + Math.sin(s * 1.1) * 130];
  const [dr, dg, db] = pal.dust;
  const trail = Math.round(90 * p.sparkle);
  for (let i = trail; i >= 0; i--) {
    const s = t - i * 0.035, [x, y] = path(s);
    const a = (1 - i / (trail + 1)) ** 1.6;
    const jx = (hash(i + Math.floor(t * 4)) - 0.5) * 18 * (i / trail), jy = (hash(i * 3 + 1) - 0.5) * 18 * (i / trail) + i * 0.6;
    c.fillStyle = `rgba(${dr},${dg},${db},${a * 0.8})`;
    c.beginPath(); c.arc(x + jx, y + jy, 1 + 2.4 * a, 0, TAU); c.fill();
  }
  const [hx, hy] = path(t);
  glow(c, hx, hy, 60, `rgba(${dr},${dg},${db},A)`, 0.55);
  shiningStar(c, hx, hy, 6, t * 3, `rgb(${dr},${dg},${db})`);
  // Falling sparkles everywhere, twinkling about once a second at most.
  st.sp ||= Array.from({ length: 140 }, (_, i) => [hash(i * 7), hash(i * 11), 0.5 + hash(i * 13) * 1.5, hash(i * 17) * TAU]);
  const n = Math.round(st.sp.length * p.sparkle);
  for (let i = 0; i < n; i++) {
    const [x0, y0, s, ph] = st.sp[i];
    const y = ((y0 + t * 0.02 * s) % 1) * H, x = x0 * W + Math.sin(t * 0.5 + ph) * 20;
    const a = Math.max(0, Math.sin(t * 1.5 * s + ph)) ** 6;
    if (a < 0.05) continue;
    c.globalAlpha = a; shiningStar(c, x, y, 1.5 + s * 1.5, t, `rgb(${dr},${dg},${db})`); c.globalAlpha = 1;
  }
  if (p.palette === 'sweets') candies(c, t);
}

function candies(c, t) {
  for (let i = 0; i < 9; i++) {
    const u = (hash(i + 40) + t * 0.012 * (1 + hash(i + 41))) % 1;
    const x = 60 + hash(i + 42) * 900, y = H + 40 - u * (H + 80), r = 16 + hash(i + 43) * 14, rot = t * 0.3 * (i % 2 ? 1 : -1) + i;
    c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = 0.75 * Math.sin(u * Math.PI);
    if (i % 3 === 0) { // peppermint
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.fillStyle = '#e0203a';
      for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, k * TAU / 6, k * TAU / 6 + TAU / 12); c.fill(); }
    } else if (i % 3 === 1) { // wrapped bonbon
      c.fillStyle = ['#7be0c8', '#ffd36e', '#c79bff'][i % 3];
      c.beginPath(); c.ellipse(0, 0, r, r * 0.65, 0, 0, TAU); c.fill();
      for (const k of [-1, 1]) { c.beginPath(); c.moveTo(k * r * 0.9, 0); c.lineTo(k * r * 1.6, -r * 0.5); c.lineTo(k * r * 1.6, r * 0.5); c.fill(); }
    } else { // gumdrop
      c.fillStyle = ['#ff6f91', '#6fd3ff', '#b6f36f'][i % 3];
      c.beginPath(); c.moveTo(-r, r * 0.6); c.quadraticCurveTo(-r, -r, 0, -r); c.quadraticCurveTo(r, -r, r, r * 0.6); c.fill();
    }
    c.restore();
  }
  c.globalAlpha = 1;
}

function snowWaltz(c, t, p, st) {
  c.fillStyle = lin(c, 0, H, [[0, '#04102c'], [0.6, '#123a6e'], [1, '#6ea2d6']]); c.fillRect(0, 0, W, H);
  glow(c, 512, 140, 420, 'rgba(200,225,255,A)', 0.25);
  for (const [x, b, h, col] of [[60, 470, 260, '#163a5e'], [180, 480, 320, '#163a5e'], [850, 470, 300, '#163a5e'], [980, 480, 250, '#163a5e'],
    [120, 520, 220, '#0b2442'], [300, 530, 180, '#0b2442'], [720, 530, 200, '#0b2442'], [920, 530, 230, '#0b2442']]) pine(c, x, b, h, col);
  snowGround(c, 520, '#e8f0fb', '#a9c2e2');
  // 3/4 time: snow swirls a little harder on each downbeat (about 1.2 s a bar).
  const beat = 0.5 + 0.5 * Math.max(0, Math.cos((t % 1.25) / 1.25 * TAU));
  snowfall(c, W, H, t, st, p.amount, 0.05, 0.5 + beat * p.swirl);
}

// Build the transparent fir once at double resolution. Each spray is a
// separate twig, reused at different angles and depths around the trunk.
let fir;
function buildFir() {
  const layer = makeCanvas(800, 1060), c = layer.getContext('2d');
  c.scale(2, 2); c.translate(200, 0);
  let seed = 1225;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const sprays = ['#0b271f','#174332','#276047','#427552','#799452'].map((tone, depth) => {
    const twig = makeCanvas(104, 48), g = twig.getContext('2d');
    g.strokeStyle = '#473727'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0,24); g.lineTo(90,24); g.stroke();
    for (let i=0; i<180; i++) {
      const x = rand()*89, y = (i%2 ? 1 : -1)*(4+rand()*18)*(1-x/155);
      g.strokeStyle = i%4 ? tone : depth>2 ? '#a3af69' : '#071f1a';
      g.lineWidth = 1+rand();
      g.beginPath(); g.moveTo(x,24); g.lineTo(x+5+rand()*10,24+y); g.stroke();
    }
    return twig;
  });
  c.fillStyle = '#402516'; c.fillRect(-8,110,16,357);
  for (let row=37; row>=0; row--) {
    const u=row/37, y=44+u*364;
    for (let b=0; b<12; b++) {
      const dir=b%2 ? 1 : -1;
      const length=(10+164*u**.86)*(.68+.32*rand())*(1-.05*b);
      const drop=(16+u*62)*(.5+.5*rand());
      const depth=Math.floor(rand()*2+b/6);
      for (let n=0; n<=length; n+=2.6) {
        const f=n/length, size=(.45+rand()*.55)*(.5+.5*u);
        c.save();
        c.translate(dir*n,y+drop*(f*1.3-.42*f**5)+rand()*9);
        c.scale(dir*size,size);
        c.rotate(rand()*2-1.25-.48*f**5);
        c.drawImage(sprays[depth+(rand()<.14 ? 1 : 0)],0,-12,52,24);
        c.restore();
      }
    }
  }
  const lights=[];
  for (let row=0; row<10; row++) {
    const u=row/9, width=14+132*u;
    for(let j=0; j<=5+row*2; j++) {
      const v=j/(5+row*2);
      const x=(2*v-1)*width+rand()*9-5;
      const y=72+u*316+Math.sin(v*Math.PI)*width*.2+rand()*13;
      lights.push([x,y,rand()*TAU]);
      if (j%3!==1) continue;
      const r=5+rand()*6;
      const [bright,mid,dark]=[['#ff9b71','#b6131c','#36020d'],['#fff5ba','#d19536','#502607'],['#f4ffff','#b8c4c9','#263940']][(row+Math.floor(j/3))%3];
      c.fillStyle='#c79852'; c.fillRect(x-2,y+5,4,6);
      const cy=y+10+r, ball=c.createRadialGradient(x-r*.37,cy-r*.48,0,x,cy,r);
      for(const [pos,col] of [[0,'white'],[.15,bright],[.55,mid],[.87,dark],[1,mid]]) ball.addColorStop(pos,col);
      c.fillStyle=ball; c.beginPath(); c.arc(x,cy,r,0,TAU); c.fill();
    }
  }
  return {layer,lights};
}

function treeLook(c,t,p,st) {
  fir ||= buildFir();
  const wood=texture('images/lessons/design3d-visuals/wood-base-color.webp');
  c.clearRect(0,0,W,H);
  if (p.backdrop==='room') {
    c.fillStyle=lin(c,0,H,[[0,'#120910'],[1,'#51201b']]); c.fillRect(0,0,W,H);
    for(let i=0;i<W;i+=64) {
      const fold=c.createLinearGradient(i,0,i+64,0);
      fold.addColorStop(0,'#0008'); fold.addColorStop(.6,'#bd423122'); fold.addColorStop(1,'#0008');
      c.fillStyle=fold; c.fillRect(i,0,64,490);
    }
    glow(c,512,340,465,'rgba(255,153,51,A)',.27);
    if(wood) c.drawImage(wood,0,0,wood.naturalWidth,wood.naturalHeight*.35,0,490,W,86);
    c.fillStyle='#210c09b8'; c.fillRect(0,490,W,86);
    c.fillStyle='#100805aa'; c.beginPath(); c.ellipse(512,535,164,17,0,0,TAU); c.fill();
  } else if (p.backdrop==='black') {
    c.fillStyle='black'; c.fillRect(0,0,W,H);
  }
  let k=Number(p.height);
  if(p.grow) {
    if(st.lastT==null || t<st.lastT || t-st.lastT>.25) st.start=t;
    st.lastT=t;
    const u=Math.min(1,(t-st.start)/p.grow);
    k+=(1-k)*u*u*(3-2*u);
  }
  c.save(); c.translate(512,538); c.scale(k,k); c.translate(0,-524);
  c.save(); c.beginPath(); c.moveTo(-46,466); c.lineTo(46,466); c.lineTo(38,524); c.lineTo(-38,524); c.clip();
  c.fillStyle='#885632'; c.fillRect(-46,466,92,58);
  if(wood) {
    const side=wood.naturalWidth;
    c.drawImage(wood,side*.2,side*.25,side*.6,side*.38,-46,466,92,58);
  }
  const shade=c.createLinearGradient(-46,0,46,0);
  shade.addColorStop(0,'#1a0802dd'); shade.addColorStop(.36,'#53240b44'); shade.addColorStop(1,'#130603ed');
  c.fillStyle=shade; c.fillRect(-46,466,92,58);
  c.fillStyle='#392413'; for(const y of [471,512]) c.fillRect(-46,y,92,5);
  c.restore();
  c.drawImage(fir.layer,-200,0,400,530);
  const palette=lampColors[p.colors] || lampColors.warm;
  const phase=t*TAU/12*(p.speed ?? 1);
  c.save(); c.globalCompositeOperation='lighter';
  fir.lights.forEach(([x,y,offset],i)=>{
    const a=.7+.26*Math.sin(phase*(1+i%3)+offset);
    glow(c,x,y,15,'rgba('+palette[i%palette.length]+',A)',a*.54);
    glow(c,x,y,4,'rgba(255,213,131,A)',a);
    c.fillStyle='#fff7d7'; c.beginPath(); c.arc(x,y,1.35,0,TAU); c.fill();
  });
  c.restore();
  if (p.gifts !== 'off') {
    for (const [x,y,w,h,color] of [[-130,468,69,54,'#952028'],[64,474,75,52,'#225047'],[-78,487,51,42,'#bd893b'],[25,495,64,35,'#8e1725']]) {
      c.save(); c.translate(x,y);
      c.fillStyle=color; c.fillRect(0,0,w,h);
      const paper=c.createLinearGradient(0,0,w,0);
      paper.addColorStop(0,'#fff2'); paper.addColorStop(.74,'#0001'); paper.addColorStop(.75,'#0006'); paper.addColorStop(1,'#0008');
      c.fillStyle=paper; c.fillRect(0,0,w,h);
      c.fillStyle='#170a0866'; c.fillRect(0,7,w,3);
      c.fillStyle='#edc471'; c.fillRect(w*.35,0,7,h);
      c.strokeStyle='#e8b658'; c.lineWidth=3;
      for(const side of [-1,1]) {
        c.beginPath(); c.ellipse(w*.35+3+side*7,-4,8,3,side*-.42,0,TAU); c.stroke();
      }
      c.restore();
    }
  }
  c.fillStyle='#ffd67e'; star5(c,0,32,22);
  shiningStar(c,0,32,7,phase);
  c.restore();
}

const lampColors = {
  multi: ['224,57,43', '255,173,53', '54,151,225', '75,184,95', '210,95,162'],
  warm: ['255,192,112'],
  redgreen: ['224,57,43', '75,184,95'],
};

// Cache the cut-glass envelope, ridged socket and illuminated glass separately.
// Only the light changes intensity; the hardware stays anchored to the cord.
function christmasLamp(rgb) {
  const glass = makeCanvas(160, 160), lit = makeCanvas(160, 160);
  const g = glass.getContext('2d'), l = lit.getContext('2d');
  for (const ctx of [g, l]) { ctx.scale(2, 2); ctx.translate(40, 26); }
  const shell = ctx => {
    ctx.beginPath(); ctx.moveTo(-3.6, 5);
    ctx.bezierCurveTo(-8, 8, -7.5, 15, -4, 21);
    ctx.quadraticCurveTo(-2, 25, 0, 26);
    ctx.bezierCurveTo(3, 25, 8, 16, 7, 11);
    ctx.quadraticCurveTo(6.8, 7, 3.5, 5); ctx.closePath();
  };
  const tint = g.createLinearGradient(-8, 0, 8, 0);
  tint.addColorStop(0, '#332a23'); tint.addColorStop(0.36, 'rgb(' + rgb + ')');
  tint.addColorStop(0.62, 'rgb(' + rgb + ')'); tint.addColorStop(1, '#49372d');
  shell(g); g.fillStyle = tint; g.fill();
  const socket = g.createLinearGradient(-5, 0, 5, 0);
  socket.addColorStop(0, '#14201a'); socket.addColorStop(0.35, '#58634a'); socket.addColorStop(1, '#19251e');
  g.fillStyle = socket; g.fillRect(-4.6, -1, 9.2, 7.8);
  g.fillStyle = '#17241e'; g.fillRect(-5, 4.8, 10, 1.4);
  for (let x = -3; x < 5; x += 2) g.fillRect(x, 0, 0.6, 4);
  glow(l, 0, 14, 37, 'rgba(' + rgb + ',A)', 0.38);
  glow(l, 0, 14, 16, 'rgba(' + rgb + ',A)', 0.65);
  l.save(); shell(l); l.clip();
  glow(l, 0, 14, 9, 'rgba(255,235,178,A)', 0.94);
  l.strokeStyle = '#fff1ce'; l.lineWidth = 0.9;
  l.beginPath(); l.moveTo(-2.2, 12); l.lineTo(-0.7, 15.5);
  l.lineTo(0.8, 12.5); l.lineTo(2, 15); l.stroke();
  l.restore();
  g.strokeStyle = 'rgba(255,250,228,0.78)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(-4.5, 9); g.quadraticCurveTo(-6, 12, -4.7, 15); g.stroke();
  return { glass, lit };
}

function twinkleLights(c, t, p, st) {
  c.clearRect(0, 0, W, H);
  const colors = lampColors[p.colors] || lampColors.multi;
  st.lamps ||= new Map();
  const rows = Math.max(1, Math.min(4, Math.round(p.rows)));
  const count = 16, speed = Number(p.speed);
  const cycle = (t * speed / 6) % 1;
  for (let row = 0; row < rows; row++) {
    const top = p.placement === 'valance';
    const band = (top ? H * 0.32 : H) / rows;
    const sag = Math.min(band * 0.24, top ? 28 : 60);
    const y0 = (top ? 8 : band * 0.42 - sag / 2) + row * band;
    const strand = c.createLinearGradient(0, y0 - 2, 0, y0 + sag + 3);
    strand.addColorStop(0, '#405342'); strand.addColorStop(1, '#20332b');
    c.beginPath(); c.moveTo(0, y0);
    for (let j = 0; j < 2; j++) c.quadraticCurveTo((j + 0.5) * W/2, y0 + 2*sag, (j + 1) * W/2, y0);
    c.strokeStyle = '#132119'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = strand; c.lineWidth = 1.6; c.stroke();
    // Draw neighboring bulbs too so their halos continue across adjacent flats.
    for (let i = -1; i <= count; i++) {
      const id = (i + count) % count, u = (i + 0.5) / count;
      const local = 2*u - Math.floor(2*u);
      const y = y0 + 4*sag*local*(1-local);
      const seed = hash(id + 37*row + 1);
      const color = colors[(id + row) % colors.length];
      if (!st.lamps.has(color)) st.lamps.set(color, christmasLamp(color));
      const lamp = st.lamps.get(color);
      const wave = p.motion === 'chase' ? Math.cos(TAU*(id/count*2 - 2*cycle)) :
        0.65*Math.sin(TAU*(cycle*(2 + id%3) + seed)) + 0.35*Math.sin(TAU*(cycle + seed*3));
      const level = speed === 0 || p.motion === 'steady' ? 0.9 : 0.64 + 0.34*wave;
      c.save(); c.translate(u*W, y); c.rotate((seed - 0.5)*0.30);
      c.drawImage(lamp.glass, -40, -26, 80, 80);
      c.globalAlpha = level; c.drawImage(lamp.lit, -40, -26, 80, 80);
      c.restore();
    }
  }
}

/* ── Blank starry night: a painted backdrop look (gradient, mottled cloth, sparkle stars, crescent) ── */
function valueNoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const h = (a, b) => hash(a * 57.31 + b * 311.7);
  const s = (v) => v * v * (3 - 2 * v);
  const top = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * s(xf);
  const bot = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * s(xf);
  return top + (bot - top) * s(yf);
}
const fbm = (x, y) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { v += a * valueNoise(x * f, y * f); f *= 2.03; a *= 0.5; } return v / 0.9375; };

function star5(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r;
    c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fill();
}

function sparkleStar(c, x, y, len, a = 1) {
  glow(c, x, y, len * 0.35, 'rgba(255,245,225,A)', 0.55 * a);
  c.save(); c.translate(x, y);
  c.fillStyle = `rgba(255,250,238,${a})`;
  for (const [l, wd, rot] of [[len, len * 0.035, 0], [len * 0.45, len * 0.03, Math.PI / 4]]) {
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(rot + i * Math.PI / 2);
      c.beginPath(); c.moveTo(0, -wd); c.lineTo(l, 0); c.lineTo(0, wd); c.closePath(); c.fill();
      c.restore();
    }
  }
  c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(0, 0, len * 0.07, 0, TAU); c.fill();
  c.restore();
}

function crescent(c, x, y, r) {
  const m = makeCanvas(Math.ceil(r * 3), Math.ceil(r * 3)), mc = m.getContext('2d'), o = r * 1.5;
  // Teal rim first, then the white face, then bite the inside out.
  mc.fillStyle = '#7fd6d6'; mc.beginPath(); mc.arc(o - r * 0.04, o, r, 0, TAU); mc.fill();
  mc.fillStyle = '#fbfbf2'; mc.beginPath(); mc.arc(o, o, r * 0.97, 0, TAU); mc.fill();
  const photo = lunar();
  if (photo) {
    mc.globalCompositeOperation = 'source-atop'; mc.globalAlpha = 0.48;
    mc.drawImage(photo,o-r,o-r,2*r,2*r); mc.globalAlpha = 1;
  }
  mc.globalCompositeOperation = 'destination-out';
  mc.beginPath(); mc.arc(o + r * 0.3, o - r * 0.17, r * 0.95, 0, TAU); mc.fill();
  glow(c, x, y, r * 2.2, 'rgba(200,230,255,A)', 0.18);
  c.save(); c.translate(x - o, y - o); c.rotate(0); c.drawImage(m, 0, 0); c.restore();
}

function starryLayer(p) {
  const L = makeCanvas(W, H), c = L.getContext('2d');
  c.fillStyle = lin(c, 0, H, [[0, '#0b1236'], [0.45, '#18307f'], [0.8, '#2552b8'], [1, '#1d3f95']]);
  c.fillRect(0, 0, W, H);
  // The glow and faint rays rising from the bottom centre, like light behind the drop.
  const g = c.createRadialGradient(512, 520, 10, 512, 470, 560);
  g.addColorStop(0, `rgba(70,140,255,${0.75 * p.glow})`); g.addColorStop(0.5, `rgba(45,100,230,${0.3 * p.glow})`); g.addColorStop(1, 'rgba(30,60,180,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (i - 6.5) * 0.12 + (hash(i + 70) - 0.5) * 0.05, wd = 0.015 + hash(i + 80) * 0.02;
    c.fillStyle = `rgba(120,170,255,${0.05 * p.glow})`;
    c.beginPath(); c.moveTo(512, 560);
    c.lineTo(512 + Math.cos(a - wd) * 700, 560 + Math.sin(a - wd) * 700);
    c.lineTo(512 + Math.cos(a + wd) * 700, 560 + Math.sin(a + wd) * 700); c.closePath(); c.fill();
  }
  // Mottled painted cloth: darker drifts and lighter flecks.
  const FW = 256, FH = 144, n = makeCanvas(FW, FH), nc = n.getContext('2d'), img = nc.createImageData(FW, FH), d = img.data;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const v = fbm(x / 22, y / 16), fleck = fbm(x / 4 + 40, y / 4) > 0.68 ? 1 : 0;
    const i = (y * FW + x) * 4, dark = Math.max(0, Math.min(1, (v - 0.48) * 3.2));
    d[i] = fleck ? 150 : 8; d[i + 1] = fleck ? 180 : 14; d[i + 2] = fleck ? 255 : 55;
    d[i + 3] = fleck ? 40 * (1 - y / FH) : dark * 120 * (1 - 0.6 * y / FH);
  }
  nc.putImageData(img, 0, 0);
  c.imageSmoothingEnabled = true; c.drawImage(n, 0, 0, W, H);
  // Darker top corners.
  const v = c.createRadialGradient(512, 420, 200, 512, 300, 760);
  v.addColorStop(0, 'rgba(0,0,20,0)'); v.addColorStop(1, 'rgba(4,6,28,0.55)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);

  // Leafy silhouettes along the bottom, faint, as on the painted drop.
  if (p.foliage) {
    // Leaves gather in a few faint bushes so they read as shapes in the paint, not confetti.
    for (let b = 0; b < 9; b++) {
      const bx = 40 + hash(b + 300) * 944, by = H - 20 - hash(b + 310) * 70, br = 50 + hash(b + 320) * 60;
      for (let i = 0; i < 70; i++) {
        const a = hash(b * 97 + i + 400) * Math.PI, rr = Math.sqrt(hash(b * 97 + i + 500)) * br;
        const x = bx + Math.cos(a) * rr * 1.3, y = by - Math.sin(a) * rr, r = 2.5 + hash(b * 97 + i + 600) * 4.5;
        c.fillStyle = `rgba(20,42,105,${0.18 + hash(b * 97 + i + 700) * 0.2})`;
        c.save(); c.translate(x, y); c.rotate(hash(b * 97 + i + 800) * TAU);
        c.beginPath(); c.ellipse(0, 0, r, r * 0.5, 0, 0, TAU); c.fill(); c.restore();
      }
    }
  }
  // Small painted five-point stars, fewer toward the bottom.
  for (let i = 0; i < 260; i++) {
    const x = hash(i + 1) * W, y = Math.pow(hash(i + 2), 1.25) * H * 0.92, r = 1.6 + hash(i + 3) * 3.2;
    c.fillStyle = `rgba(255,255,248,${0.6 + hash(i + 4) * 0.4})`;
    star5(c, x, y, r);
  }
  if (p.moon !== 'none') crescent(c, p.moon === 'right' ? 800 : 225, 135, 54);
  return L;
}

const SPARKLES = [[70, 175, 60], [192, 125, 42], [395, 280, 34], [470, 230, 22], [640, 115, 26], [655, 375, 38],
  [757, 225, 50], [845, 100, 30], [905, 255, 28], [960, 410, 46], [1010, 70, 24], [300, 420, 20], [560, 60, 18]];

function starryNight(c, t, p, st) {
  const key = `${p.moon}|${p.glow}|${p.foliage}|${!!lunar()}`;
  if (st.key !== key) { st.key = key; st.layer = starryLayer(p); }
  c.drawImage(st.layer, 0, 0, W, H);
  milkyWay(c, p.galaxy ?? 1, t);
  // Big sparkle stars breathe slowly; a few small ones twinkle (each well under one blink a second).
  SPARKLES.forEach(([x, y, len], i) => {
    const k = 1 - p.sparkle * 0.35 * (0.5 + 0.5 * Math.sin(t * (0.5 + hash(i) * 0.4) + i * 2));
    sparkleStar(c, x, y, len * k, 0.75 + 0.25 * k);
  });
  for (let i = 0; i < 40; i++) {
    const a = Math.max(0, Math.sin(t * (0.4 + hash(i + 900) * 0.5) + i * 3)) ** 8 * p.sparkle;
    if (a < 0.05) continue;
    sparkleStar(c, hash(i + 901) * W, hash(i + 902) * H * 0.8, 10, a);
  }
}

/* ── Star of Bethlehem: only the night sky and one great star ───────────────────── */
function bethlehemSky() {
  const L = makeCanvas(W, H), c = L.getContext('2d');
  c.fillStyle = lin(c, 0, H, [[0, '#010208'], [0.5, '#060b26'], [0.85, '#101a46'], [1, '#18245a']]);
  c.fillRect(0, 0, W, H);
  // A faint band of the Milky Way crossing the sky.
  const FW = 256, FH = 144, n = makeCanvas(FW, FH), nc = n.getContext('2d'), img = nc.createImageData(FW, FH), d = img.data;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const u = x / FW, v = y / FH, band = Math.exp(-(((v - 0.75 + u * 0.55) / 0.16) ** 2));
    const i = (y * FW + x) * 4, k = band * (0.4 + 0.6 * fbm(x / 14, y / 10));
    d[i] = 170; d[i + 1] = 180; d[i + 2] = 230; d[i + 3] = k * 46;
  }
  nc.putImageData(img, 0, 0);
  c.imageSmoothingEnabled = true; c.drawImage(n, 0, 0, W, H);
  // Hundreds of quiet stars: mostly white, some blue, some gold; a few big enough for tiny glints.
  for (let i = 0; i < 520; i++) {
    const x = hash(i + 1000) * W, y = hash(i + 2000) * H, m = hash(i + 3000) ** 3;
    const col = [[255, 255, 255], [200, 220, 255], [255, 236, 200]][i % 3];
    const r = 0.5 + m * 2.2, a = 0.35 + hash(i + 4000) * 0.6;
    c.fillStyle = `rgba(${col},${a})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    if (m > 0.55) {
      c.strokeStyle = `rgba(${col},${a * 0.6})`; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(x - r * 4, y); c.lineTo(x + r * 4, y); c.moveTo(x, y - r * 4); c.lineTo(x, y + r * 4); c.stroke();
    }
  }
  return L;
}

/* A tapered spike from the centre along +x, bright at the root, fading to nothing at the tip. */
function spike(c, len, wd, a) {
  const g = c.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, `rgba(255,252,240,${a})`); g.addColorStop(0.35, `rgba(255,240,205,${a * 0.55})`); g.addColorStop(1, 'rgba(255,230,180,0)');
  c.fillStyle = g;
  c.beginPath(); c.moveTo(0, -wd); c.quadraticCurveTo(len * 0.3, -wd * 0.25, len, 0); c.quadraticCurveTo(len * 0.3, wd * 0.25, 0, wd); c.closePath(); c.fill();
}

const STAR_SPOTS = { top: [512, 150], center: [512, 250], left: [300, 150], right: [724, 150] };

function ambientSky(c, t, p, st) {
  st.sky ||= bethlehemSky();
  c.drawImage(st.sky, 0, 0, W, H);
  // Glints stay registered to the stars already painted into the sky.
  const time = t * (p.pace ?? 1);
  for (let i = 0; i < 520 && p.twinkle > 0; i++) {
    const m = hash(i + 3000) ** 3;
    if (m < 0.32) continue;
    const wave = 0.5 + 0.32 * Math.sin(time * (0.36 + hash(i+5000)*0.48) + i*2.7)
      + 0.18 * Math.sin(time*0.27 + i*1.3);
    const x = hash(i+1000)*W, y = hash(i+2000)*H;
    const a = p.twinkle * wave * wave;
    glow(c,x,y,5+9*m,'rgba(215,230,255,A)',a*0.65);
    c.fillStyle = 'rgba(255,249,226,'+a+')';
    c.beginPath(); c.arc(x,y,0.65+m*2.4,0,TAU); c.fill();
  }
  return time;
}

function bethlehem(c, t, p, st) {
  const time = ambientSky(c,t,p,st);
  const [x, y] = STAR_SPOTS[p.place] || STAR_SPOTS.top, s = p.size;
  const breath = 1 + 0.026 * Math.sin(time * 0.44) + 0.012 * Math.sin(time * 0.79);
  if (p.beam) {
    // A soft column of light falling from the star, as if over the stable below.
    const g = c.createLinearGradient(0, y, 0, H);
    g.addColorStop(0, `rgba(255,240,200,${0.28 * p.beam})`); g.addColorStop(1, 'rgba(255,240,200,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x - 8 * s, y); c.lineTo(x + 8 * s, y); c.lineTo(x + 170 * s, H); c.lineTo(x - 170 * s, H); c.closePath(); c.fill();
  }
  // Wide warm halo, then a tighter white one.
  for (const [r, col, a] of [[340, '255,225,160', 0.3], [130, '255,248,225', 0.6]]) {
    const R = r * s * breath, g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.2, `rgba(${col},${a * 0.45})`);
    g.addColorStop(0.5, `rgba(${col},${a * 0.12})`); g.addColorStop(1, `rgba(${col},0)`);
    c.globalCompositeOperation = 'lighter';
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, TAU); c.fill();
    c.globalCompositeOperation = 'source-over';
  }
  c.save(); c.translate(x, y);
  // The glory: many hairline rays turning very slowly.
  if (p.glory > 0) {
    c.save(); c.rotate(time * 0.006);
    for (let i = 0; i < 36; i++) {
      const len = (90 + hash(i + 6000) * 170) * s * (0.93 + 0.07 * Math.sin(time * 0.36 + i));
      c.save(); c.rotate(i * TAU / 36 + hash(i + 6100) * 0.08); spike(c, len, 1.3 * s, 0.32 * p.glory); c.restore();
    }
    c.restore();
  }
  // The great cross: longest ray points down to the earth.
  const cross = [[Math.PI / 2, 400], [-Math.PI / 2, 190], [0, 250], [Math.PI, 250]];
  for (const [rot, len] of cross) {
    c.save(); c.rotate(rot);
    spike(c, len * s * breath, 16 * s, 0.35);     // soft outer
    spike(c, len * s * breath * 0.9, 5 * s, 0.95); // bright inner
    c.restore();
  }
  for (let i = 0; i < 4; i++) { c.save(); c.rotate(Math.PI / 4 + i * Math.PI / 2); spike(c, 110 * s * breath, 4 * s, 0.7); c.restore(); }
  // The core.
  glow(c, 0, 0, 34 * s, 'rgba(255,255,255,A)', 1);
  c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 9 * s, 0, TAU); c.fill();
  c.restore();
}

const G1 = "Holiday · 'Twas the Night Before Christmas";
const G2 = 'Holiday · The Nutcracker';
const range = (key, label, min, max, step, def) => ({ key, label, type: 'range', min, max, step, def });
const select = (key, label, options, def) => ({ key, label, type: 'select', options, def });

const treeSettings = [
  select('backdrop', 'Background', [['cutout', 'Transparent cutout'], ['black', 'Projector black'], ['room', 'Velvet curtains']], 'cutout'),
  select('gifts', 'Presents', [['on', 'Under the tree'], ['off', 'None']], 'on'),
  select('colors', 'Tree lights', [['warm', 'Warm white'], ['multi', 'Multicolor'], ['redgreen', 'Red and green']], 'warm'),
  range('speed', 'Twinkle speed', 0, 2, 0.05, 1),
];

export const holidayLooks = {
  starryNight: scene('Starry night (blank backdrop)', G1, starryNight, [
    select('moon', 'Crescent moon', [['left', 'Upper left'], ['right', 'Upper right'], ['none', 'No moon']], 'left'),
    range('galaxy', 'Milky Way', 0, 1, 0.05, 1),
    range('sparkle', 'Twinkle', 0, 1, 0.05, 0.6),
    range('glow', 'Blue glow from below', 0, 1, 0.05, 0.24),
    range('foliage', 'Leafy silhouettes at the bottom (0 off, 1 on)', 0, 1, 1, 1),
  ], { icon: '✦' }),
  xmasSnow: scene('Snowfall', G1, snowfallLook, [
    range('amount', 'How much snow', 0, 1, 0.05, 0.6),
    range('wind', 'Wind (− left, + right)', -1, 1, 0.05, 0.15),
    select('sky', 'Behind the snow', [['night', 'Starry night'], ['village', 'Snowy village'], ['dusk', 'Winter dusk'], ['black', 'Black (lay over another look with Screen)']], 'village'),
  ], { icon: '❄' }),
  xmasEve: scene('Christmas Eve: the house', G1, christmasEve, [
    range('lights', 'Roof lights', 0, 1, 0.05, 1),
    range('moon', 'Full moon', 0, 1, 1, 1),
    range('wind', 'Wind (− left, + right)', -1, 1, 0.05, 0.15),
    range('sleigh', "Santa's sleigh every … seconds (0 off)", 0, 60, 1, 18),
    range('snow', 'Falling snow', 0, 1, 0.05, 0.5),
  ], { icon: '🏠' }),
  xmasHearth: scene('Stockings by the chimney', G1, hearth, [
    range('fire', 'Fire intensity', 0, 1, 0.05, 0.75),
    range('pageLight', 'Fireplace light', 0.25, 1, 0.05, 0.65),
  ], { icon: '🧦', fps: 30 }),
  bethlehemStar: scene('Star of Bethlehem (stars only)', G1, bethlehem, [
    select('place', 'Where the star shines', [['top', 'Top centre'], ['center', 'Centre'], ['left', 'Upper left'], ['right', 'Upper right']], 'top'),
    range('size', 'Star size', 0.5, 1.6, 0.05, 1),
    range('glory', 'Fine rays around the star', 0, 1, 0.05, 0.7),
    range('beam', 'Beam of light down to the stage', 0, 1, 0.05, 0),
    range('twinkle', 'Twinkle of the other stars', 0, 1, 0.05, 0.65),
    range('pace', 'Sky motion', 0, 2, 0.05, 1),
  ], { icon: '✴' }),
  nativity: scene('Nativity: star over Bethlehem', G1, nativity, [
    select('view', 'Perspective', [['stable', 'Holy family at the stable'], ['ridge', 'Three wise men · distant ridge'], ['close', 'Three wise men · near caravan']], 'stable'),
    range('twinkle', 'Star twinkle', 0, 1, 0.05, 0.65),
    range('pace', 'Sky motion', 0, 2, 0.05, 1),
    range('travel', 'Caravan speed', 0, 2, 0.05, 1),
    range('bright', 'Star brightness', 0.2, 1.5, 0.05, 1),
    range('beam', 'Guiding beam', 0, 1, 0.05, 1),
    range('figures', 'Holy family in the stable (0 off, 1 on)', 0, 1, 1, 1),
  ], { icon: '★' }),
  xmasLights: scene('Twinkle lights', G1, twinkleLights, [
    select('colors', 'Bulbs', [['multi', 'Multicolor'], ['warm', 'Warm white'], ['redgreen', 'Red and green']], 'multi'),
    range('rows', 'Strings', 1, 4, 1, 2),
    select('placement', 'Placement', [['spread', 'Across the surface'], ['valance', 'Along the top edge']], 'spread'),
    select('motion', 'Lighting', [['twinkle', 'Gentle twinkle'], ['chase', 'Traveling chase'], ['steady', 'Steady glow']], 'twinkle'),
    range('speed', 'Twinkle / chase speed', 0, 1.5, 0.05, 0.4),
  ], { icon: '💡', fps: 30 }),
  nutTree: scene('Christmas tree (party)', G2, treeLook, [
    range('height', 'Tree size', 0.35, 1, 0.01, 1),
    ...treeSettings,
  ], { icon: '🎄' }),
  nutTreeGrow: scene('The tree grows (midnight)', G2, treeLook, [
    range('height', 'Starting size', 0.35, 1, 0.01, 0.6),
    range('grow', 'Grow to full size over … seconds', 1, 40, 1, 14),
    ...treeSettings,
  ], { icon: '🎄' }),
  nutSnow: scene('Waltz of the Snowflakes', G2, snowWaltz, [
    range('amount', 'How much snow', 0.1, 1, 0.05, 0.85),
    range('swirl', 'Swirl on the downbeat', 0, 2, 0.05, 1),
  ], { icon: '❅' }),
  nutFairy: scene('Sugar Plum Fairy', G2, fairy, [
    select('palette', 'Colors', [['sugarplum', 'Sugar plum (lilac and rose)'], ['sweets', 'Land of Sweets (with candies)'], ['snow', 'Snow kingdom (ice blue)']], 'sugarplum'),
    range('sparkle', 'Sparkle', 0.1, 1, 0.05, 0.8),
  ], { icon: '✧' }),
  nutSweets: scene('Land of Sweets', G2, fairy, [
    select('palette', 'Colors', [['sweets', 'Land of Sweets (with candies)'], ['sugarplum', 'Sugar plum (lilac and rose)'], ['snow', 'Snow kingdom (ice blue)']], 'sweets'),
    range('sparkle', 'Sparkle', 0.1, 1, 0.05, 0.6),
  ], { icon: '🍬' }),
};

