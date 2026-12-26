// Bandsaw Design: flip cards, technique tabs, the blade simulator and the pattern drawings.
// Loaded by lessons/applied-physics-materials/bandsaw-design.html
/* ── Flip cards ── */
document.querySelectorAll('.bs-flip-card').forEach(card => {
  const toggle = () => card.classList.toggle('flipped');
  card.addEventListener('click', toggle);
  card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
});

/* ── Technique tabs ── */
document.querySelectorAll('.bs-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.bs-tab').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.bs-tab-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

/* ── Blade simulator ── */
const bsCanvas = document.getElementById('bs-canvas');
const bsCtx = bsCanvas.getContext('2d');
const WIDTHS = ['1/8″', '1/4″', '3/8″', '1/2″', '3/4″'];
const MIN_CURVES = ['~3/8″', '~5/8″', '~1.5″', '~3″', 'Straight'];
const WIDTH_PX = [1, 4, 6, 8, 12];

function drawBandsawSim() {
  const w = bsCanvas.width, h = bsCanvas.height;
  const widthIdx = parseInt(document.getElementById('bs-width').value);
  const tpi = parseInt(document.getElementById('bs-tpi').value);
  const thick = parseFloat(document.getElementById('bs-thick').value);
  const mat = document.getElementById('bs-material').value;

  document.getElementById('bs-width-val').textContent = WIDTHS[widthIdx];
  document.getElementById('bs-tpi-val').textContent = tpi;
  document.getElementById('bs-thick-val').textContent = thick + '″';

  const curveR = [12, 20, 48, 96, 200][widthIdx];
  const speedScore = Math.max(0, (6 - tpi / 3));
  const surfaceScore = Math.min(100, tpi * 5);

  document.getElementById('bs-stat-curve').textContent = MIN_CURVES[widthIdx];
  document.getElementById('bs-stat-speed').textContent = speedScore > 4 ? 'Fast' : speedScore > 2 ? 'Medium' : 'Slow';
  document.getElementById('bs-stat-surface').textContent = surfaceScore > 75 ? 'Smooth' : surfaceScore > 45 ? 'Fair' : 'Rough';
  document.getElementById('bs-stat-depth').textContent = widthIdx === 0 ? '~6″' : widthIdx === 1 ? '~10″' : '~12″';

  bsCtx.clearRect(0, 0, w, h);
  bsCtx.fillStyle = '#0a0600';
  bsCtx.fillRect(0, 0, w, h);

  /* grid */
  bsCtx.strokeStyle = 'rgba(139,90,43,0.12)';
  bsCtx.lineWidth = 1;
  for (let x = 0; x < w; x += 40) { bsCtx.beginPath(); bsCtx.moveTo(x, 0); bsCtx.lineTo(x, h); bsCtx.stroke(); }
  for (let y = 0; y < h; y += 40) { bsCtx.beginPath(); bsCtx.moveTo(0, y); bsCtx.lineTo(w, y); bsCtx.stroke(); }

  /* wood block */
  const woodH = Math.min(thick / 10 * h * 0.7, h * 0.6);
  const woodY = (h - woodH) / 2;
  const matColors = { pine: '#f5c87a', oak: '#b87a3a', plywood: '#d4a85a', mdf: '#c8b090', balsa: '#f0e0b0' };
  bsCtx.fillStyle = matColors[mat] || '#f5c87a';
  bsCtx.beginPath(); bsCtx.roundRect(60, woodY, w - 120, woodH, 6); bsCtx.fill();
  bsCtx.strokeStyle = 'rgba(100,60,10,0.3)'; bsCtx.lineWidth = 1.5;
  bsCtx.beginPath(); bsCtx.roundRect(60, woodY, w - 120, woodH, 6); bsCtx.stroke();

  /* wood grain lines */
  bsCtx.strokeStyle = 'rgba(100,60,10,0.15)'; bsCtx.lineWidth = 1;
  for (let gy = woodY + 12; gy < woodY + woodH - 8; gy += 14) {
    bsCtx.beginPath(); bsCtx.moveTo(65, gy + Math.sin(gy * 0.2) * 3);
    for (let gx = 65; gx < w - 65; gx += 4) { bsCtx.lineTo(gx, gy + Math.sin(gy * 0.2 + gx * 0.04) * 3); }
    bsCtx.stroke();
  }

  /* blade */
  const bladeW = WIDTH_PX[widthIdx];
  const bladeX = w / 2;
  bsCtx.strokeStyle = '#d4d4d4'; bsCtx.lineWidth = bladeW;
  bsCtx.beginPath(); bsCtx.moveTo(bladeX, 0); bsCtx.lineTo(bladeX, h); bsCtx.stroke();
  bsCtx.strokeStyle = 'rgba(255,255,255,0.25)'; bsCtx.lineWidth = 1;
  bsCtx.beginPath(); bsCtx.moveTo(bladeX - bladeW/2, 0); bsCtx.lineTo(bladeX - bladeW/2, h); bsCtx.stroke();

  /* teeth on blade edge */
  const toothSpacing = Math.max(4, Math.round(20 / tpi * 4));
  bsCtx.fillStyle = '#bbb';
  for (let ty = 0; ty < h; ty += toothSpacing) {
    bsCtx.beginPath();
    bsCtx.moveTo(bladeX + bladeW/2, ty);
    bsCtx.lineTo(bladeX + bladeW/2 + 4, ty + toothSpacing/2);
    bsCtx.lineTo(bladeX + bladeW/2, ty + toothSpacing);
    bsCtx.fill();
  }

  /* kerf line */
  bsCtx.strokeStyle = 'rgba(255,140,40,0.5)'; bsCtx.lineWidth = 1; bsCtx.setLineDash([4, 4]);
  bsCtx.beginPath(); bsCtx.moveTo(bladeX - bladeW/2 - 1, woodY); bsCtx.lineTo(bladeX - bladeW/2 - 1, woodY + woodH); bsCtx.stroke();
  bsCtx.beginPath(); bsCtx.moveTo(bladeX + bladeW/2 + 1, woodY); bsCtx.lineTo(bladeX + bladeW/2 + 1, woodY + woodH); bsCtx.stroke();
  bsCtx.setLineDash([]);

  /* min curve radius arc indicator */
  if (widthIdx < 4) {
    bsCtx.strokeStyle = 'rgba(52,199,89,0.55)'; bsCtx.lineWidth = 1.5; bsCtx.setLineDash([3, 3]);
    bsCtx.beginPath(); bsCtx.arc(bladeX - curveR - bladeW/2, woodY + woodH / 2, curveR, 0, Math.PI * 2);
    bsCtx.stroke(); bsCtx.setLineDash([]);
    bsCtx.fillStyle = 'rgba(52,199,89,0.65)'; bsCtx.font = '10px system-ui'; bsCtx.textAlign = 'center';
    bsCtx.fillText('min curve', bladeX - curveR - bladeW/2, woodY + woodH / 2 - curveR - 6);
  }

  /* labels */
  bsCtx.fillStyle = 'rgba(212,180,120,0.7)'; bsCtx.font = 'bold 10px system-ui'; bsCtx.textAlign = 'left';
  bsCtx.fillText('Blade: ' + WIDTHS[widthIdx] + ' · ' + tpi + ' TPI', 8, 18);
  bsCtx.textAlign = 'right';
  bsCtx.fillText('Kerf ← → ' + (bladeW < 4 ? 'narrow' : bladeW < 8 ? 'medium' : 'wide'), w - 8, 18);

  /* surface quality indicator (wavy cut line) */
  const roughness = Math.max(0.5, 5 - tpi * 0.25);
  bsCtx.strokeStyle = 'rgba(255,200,80,0.55)'; bsCtx.lineWidth = 1.5;
  bsCtx.beginPath(); bsCtx.moveTo(bladeX, woodY);
  for (let sy = woodY; sy <= woodY + woodH; sy += 2) {
    const noise = (Math.random() - 0.5) * roughness;
    bsCtx.lineTo(bladeX + noise, sy);
  }
  bsCtx.stroke();

  /* advice */
  const adviceMap = {
    '0': 'Perfect for scrollwork, fish fins, and tight animal details. Very delicate — feed slowly.',
    '1': 'All-purpose curve blade. Great starting point for most animal and character projects.',
    '2': 'Good for gentle curves and medium-detail shapes. Handles thicker stock well.',
    '3': 'Straight cuts and resawing. Use this to slice thick blocks before switching to a narrower blade.',
    '4': 'Heavy-duty straight cuts only. Use for prepping large blanks before detail work.'
  };
  document.getElementById('bs-advice').textContent = adviceMap[widthIdx];
}

['bs-width','bs-tpi','bs-thick','bs-material'].forEach(id => {
  document.getElementById(id).addEventListener('input', drawBandsawSim);
});
drawBandsawSim();

/* ── Pattern canvas ── */
const pc = document.getElementById('bs-pattern-canvas');
const pctx = pc.getContext('2d');
let drawing = false, mode = 'draw', drawColor = '#2d1500', brushSize = 3;

pctx.fillStyle = '#fffdf7'; pctx.fillRect(0, 0, pc.width, pc.height);
pctx.strokeStyle = 'rgba(139,90,43,0.1)'; pctx.lineWidth = 1;
for (let x = 0; x < pc.width; x += 20) { pctx.beginPath(); pctx.moveTo(x,0); pctx.lineTo(x,pc.height); pctx.stroke(); }
for (let y = 0; y < pc.height; y += 20) { pctx.beginPath(); pctx.moveTo(0,y); pctx.lineTo(pc.width,y); pctx.stroke(); }

function getPos(e) {
  const r = pc.getBoundingClientRect();
  const scaleX = pc.width / r.width, scaleY = pc.height / r.height;
  if (e.touches) return { x: (e.touches[0].clientX - r.left) * scaleX, y: (e.touches[0].clientY - r.top) * scaleY };
  return { x: (e.clientX - r.left) * scaleX, y: (e.clientY - r.top) * scaleY };
}

pc.addEventListener('mousedown', e => { drawing = true; const p = getPos(e); pctx.beginPath(); pctx.moveTo(p.x, p.y); });
pc.addEventListener('mousemove', e => {
  if (!drawing) return;
  const p = getPos(e);
  if (mode === 'erase') { pctx.clearRect(p.x - brushSize*3, p.y - brushSize*3, brushSize*6, brushSize*6); pctx.fillStyle = '#fffdf7'; pctx.fillRect(p.x - brushSize*3, p.y - brushSize*3, brushSize*6, brushSize*6); }
  else { pctx.lineTo(p.x, p.y); pctx.strokeStyle = drawColor; pctx.lineWidth = brushSize; pctx.lineCap = 'round'; pctx.lineJoin = 'round'; pctx.stroke(); }
});
pc.addEventListener('mouseup', () => drawing = false);
pc.addEventListener('mouseleave', () => drawing = false);
pc.addEventListener('touchstart', e => { e.preventDefault(); drawing = true; const p = getPos(e); pctx.beginPath(); pctx.moveTo(p.x, p.y); }, { passive: false });
pc.addEventListener('touchmove', e => { e.preventDefault(); if (!drawing) return; const p = getPos(e); pctx.lineTo(p.x, p.y); pctx.strokeStyle = drawColor; pctx.lineWidth = brushSize; pctx.lineCap = 'round'; pctx.lineJoin = 'round'; pctx.stroke(); }, { passive: false });
pc.addEventListener('touchend', () => drawing = false);

document.getElementById('btn-draw').addEventListener('click', () => { mode = 'draw'; drawColor = document.getElementById('btn-color').value; document.querySelectorAll('.bs-pat-btn').forEach(b => b.classList.remove('active')); document.getElementById('btn-draw').classList.add('active'); });
document.getElementById('btn-erase').addEventListener('click', () => { mode = 'erase'; document.querySelectorAll('.bs-pat-btn').forEach(b => b.classList.remove('active')); document.getElementById('btn-erase').classList.add('active'); });
document.getElementById('btn-relief').addEventListener('click', () => { mode = 'draw'; drawColor = '#cc2200'; document.querySelectorAll('.bs-pat-btn').forEach(b => b.classList.remove('active')); document.getElementById('btn-relief').classList.add('active'); });
document.getElementById('btn-clear').addEventListener('click', () => { pctx.fillStyle = '#fffdf7'; pctx.fillRect(0, 0, pc.width, pc.height); pctx.strokeStyle = 'rgba(139,90,43,0.1)'; pctx.lineWidth = 1; for (let x = 0; x < pc.width; x += 20) { pctx.beginPath(); pctx.moveTo(x,0); pctx.lineTo(x,pc.height); pctx.stroke(); } for (let y = 0; y < pc.height; y += 20) { pctx.beginPath(); pctx.moveTo(0,y); pctx.lineTo(pc.width,y); pctx.stroke(); } });
document.getElementById('btn-color').addEventListener('input', e => { drawColor = e.target.value; if (mode !== 'erase') { document.querySelectorAll('.bs-pat-btn').forEach(b => b.classList.remove('active')); document.getElementById('btn-draw').classList.add('active'); } mode = 'draw'; });
document.getElementById('btn-size').addEventListener('input', e => brushSize = parseInt(e.target.value));

/* ── Project mini canvases ── */
function drawFish(id, bg) {
  const c = document.getElementById(id);
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);
  ctx.fillStyle = '#4aa8d8';
  ctx.beginPath(); ctx.ellipse(w*0.42, h*0.5, w*0.28, h*0.32, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#2888b8';
  ctx.beginPath(); ctx.moveTo(w*0.72, h*0.5); ctx.lineTo(w*0.92, h*0.22); ctx.lineTo(w*0.92, h*0.78); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#88d0f0';
  ctx.beginPath(); ctx.ellipse(w*0.32, h*0.42, w*0.1, h*0.12, -0.3, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(w*0.22, h*0.48, h*0.07, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(w*0.2, h*0.45, h*0.03, 0, Math.PI*2); ctx.fill();
}

function drawFrog(id, bg) {
  const c = document.getElementById(id);
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);
  ctx.fillStyle = '#4caf50';
  ctx.beginPath(); ctx.ellipse(w*0.5, h*0.6, w*0.22, h*0.3, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#388e3c';
  ctx.beginPath(); ctx.ellipse(w*0.5, h*0.38, w*0.16, h*0.22, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#4caf50';
  ctx.beginPath(); ctx.arc(w*0.33, h*0.28, h*0.14, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(w*0.67, h*0.28, h*0.14, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(w*0.33, h*0.26, h*0.06, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(w*0.67, h*0.26, h*0.06, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(w*0.31, h*0.24, h*0.025, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(w*0.65, h*0.24, h*0.025, 0, Math.PI*2); ctx.fill();
}

function drawChar(id, bg) {
  const c = document.getElementById(id);
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);
  ctx.fillStyle = '#ff9800';
  ctx.beginPath(); ctx.roundRect(w*0.38, h*0.15, w*0.24, h*0.3, 6); ctx.fill();
  ctx.fillStyle = '#f57c00';
  ctx.beginPath(); ctx.roundRect(w*0.35, h*0.43, w*0.3, h*0.42, 4); ctx.fill();
  ctx.fillStyle = '#ff9800';
  ctx.beginPath(); ctx.roundRect(w*0.22, h*0.44, w*0.12, h*0.28, 4); ctx.fill();
  ctx.beginPath(); ctx.roundRect(w*0.66, h*0.44, w*0.12, h*0.28, 4); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(w*0.45, h*0.27, h*0.06, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(w*0.55, h*0.27, h*0.06, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(w*0.5, h*0.36, h*0.06, 0.1, Math.PI - 0.1); ctx.stroke();
}

function drawBird(id, bg) {
  const c = document.getElementById(id);
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);
  const colors = ['#9c27b0','#3f51b5','#e91e63','#009688','#ff5722'];
  colors.forEach((col, i) => {
    const bx = w * (0.1 + i * 0.18), by = h * 0.55 - i * 4;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(bx, by, w*0.07, h*0.28, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(bx - w*0.05, by - h*0.2); ctx.lineTo(bx - w*0.12, by - h*0.3); ctx.lineTo(bx + w*0.05, by - h*0.18); ctx.fill();
    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc(bx - w*0.02, by - h*0.22, 3, 0, Math.PI*2); ctx.fill();
  });
}

function drawDragon(id, bg) {
  const c = document.getElementById(id);
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);
  ctx.fillStyle = '#c62828';
  ctx.beginPath(); ctx.ellipse(w*0.5, h*0.62, w*0.3, h*0.28, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#b71c1c';
  ctx.beginPath(); ctx.ellipse(w*0.5, h*0.35, w*0.16, h*0.2, 0, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#e53935';
  ctx.beginPath(); ctx.moveTo(w*0.34, h*0.3); ctx.lineTo(w*0.22, h*0.08); ctx.lineTo(w*0.42, h*0.26); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w*0.66, h*0.3); ctx.lineTo(w*0.78, h*0.08); ctx.lineTo(w*0.58, h*0.26); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w*0.2, h*0.65); ctx.lineTo(w*0.05, h*0.85); ctx.lineTo(w*0.3, h*0.7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w*0.8, h*0.65); ctx.lineTo(w*0.95, h*0.85); ctx.lineTo(w*0.7, h*0.7); ctx.fill();
  ctx.fillStyle = '#ffd600';
  ctx.beginPath(); ctx.arc(w*0.43, h*0.32, h*0.07, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(w*0.57, h*0.32, h*0.07, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(w*0.43, h*0.33, h*0.04, 0, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(w*0.57, h*0.33, h*0.04, 0, Math.PI*2); ctx.fill();
}

function drawAquarium(id, bg) {
  const c = document.getElementById(id);
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);
  const creatures = [
    { x: 0.15, y: 0.45, col: '#ff9800', size: 0.14 },
    { x: 0.38, y: 0.6,  col: '#e91e63', size: 0.11 },
    { x: 0.6,  y: 0.38, col: '#4caf50', size: 0.16 },
    { x: 0.8,  y: 0.56, col: '#9c27b0', size: 0.13 },
    { x: 0.25, y: 0.72, col: '#2196f3', size: 0.1  },
  ];
  creatures.forEach(cr => {
    ctx.fillStyle = cr.col;
    ctx.beginPath(); ctx.ellipse(cr.x*w, cr.y*h, cr.size*w, cr.size*0.6*h, 0, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cr.x*w + cr.size*w, cr.y*h); ctx.lineTo((cr.x + cr.size*0.6)*w, (cr.y - cr.size*0.5)*h); ctx.lineTo((cr.x + cr.size*0.6)*w, (cr.y + cr.size*0.5)*h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.arc((cr.x - cr.size*0.5)*w, (cr.y - 0.01)*h, h*0.025, 0, Math.PI*2); ctx.fill();
  });
  ctx.fillStyle = '#1b5e20';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo((0.04+i*0.2)*w, h); for (let gy = h; gy > h*0.4; gy -= 5) { ctx.lineTo((0.04+i*0.2)*w + Math.sin(gy*0.1)*8, gy); } ctx.lineWidth = 4; ctx.strokeStyle = '#1b5e20'; ctx.stroke(); }
}

drawFish('fish-canvas', '#e8f4ff');
drawFrog('frog-canvas', '#f0ffe8');
drawChar('char-canvas', '#fff3e0');
drawBird('bird-canvas', '#f3e8ff');
drawDragon('dragon-canvas', '#ffe8e8');
drawAquarium('aquarium-canvas', '#e8ffe8');

/* ── Quiz ── */
document.querySelectorAll('.bs-quiz-opts').forEach(opts => {
  const block = opts.closest('.bs-quiz-block');
  const fb = block.querySelector('.bs-quiz-feedback');
  opts.querySelectorAll('.bs-quiz-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      if (block.classList.contains('answered')) return;
      block.classList.add('answered');
      const isCorrect = !!opt.dataset.correct;
      opt.classList.add(isCorrect ? 'correct' : 'wrong');
      if (!isCorrect) {
        opts.querySelector('[data-correct]').classList.add('correct');
        fb.textContent = 'Not quite — see the highlighted answer above.';
      } else {
        fb.textContent = 'Correct! Great work.';
      }
      fb.style.color = isCorrect ? '#1a5c2a' : '#6b0f0a';
    });
  });
});
