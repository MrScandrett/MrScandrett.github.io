/**
 * Interactive Greenhouse Gas IR Absorption & Molecular Vibration Lab.
 * Demonstrates why symmetric diatomic N2 / O2 are IR-transparent while
 * triatomic/polyatomic CO2, H2O, and CH4 resonate with thermal infrared photons.
 */

const MOLECULES = {
  N2: {
    id: 'N2',
    formula: 'N₂',
    name: 'Nitrogen',
    share: '78% of atmosphere',
    absorbsIR: false,
    mode: 'Symmetric stretch only · Δμ = 0',
    summary: 'Two identical nitrogen atoms pull electrons equally. Stretching the bond creates zero net electric dipole change, so thermal IR photons pass straight through.',
  },
  O2: {
    id: 'O2',
    formula: 'O₂',
    name: 'Oxygen',
    share: '21% of atmosphere',
    absorbsIR: false,
    mode: 'Symmetric stretch only · Δμ = 0',
    summary: 'Like N₂, symmetrical O=O cannot couple to oscillating infrared electric fields. Together, N₂ and O₂ make up 99% of dry air yet produce virtually no greenhouse effect.',
  },
  CO2: {
    id: 'CO2',
    formula: 'CO₂',
    name: 'Carbon Dioxide',
    share: '~429 ppm (0.043%)',
    absorbsIR: true,
    mode: '15 μm bending & asymmetric stretch · Δμ ≠ 0',
    summary: 'When linear O=C=O bends or stretches asymmetrically, charge shifts across the molecule. It absorbs upwelling 15 μm IR and re-emits photons in all directions — roughly half back toward Earth.',
  },
  H2O: {
    id: 'H2O',
    formula: 'H₂O',
    name: 'Water Vapor',
    share: '0.1–4% (amplifying feedback)',
    absorbsIR: true,
    mode: 'Bent 104.5° polar dipole · Δμ ≠ 0',
    summary: 'Bent H₂O already has a permanent dipole moment, giving it broad IR absorption bands. Warmer air holds ~7% more H₂O per °C, doubling initial CO₂ warming.',
  },
  CH4: {
    id: 'CH4',
    formula: 'CH₄',
    name: 'Methane',
    share: '~1.9 ppm (~28× CO₂ GWP₁₀₀)',
    absorbsIR: true,
    mode: '7.7 μm tetrahedral asymmetric bend · Δμ ≠ 0',
    summary: 'Tetrahedral CH₄ vibrates asymmetrically in an infrared atmospheric window where H₂O and CO₂ absorb weakly, making each extra molecule potent at trapping heat.',
  },
};

function drawAtom(ctx, x, y, r, color, label, highlight = 0) {
  ctx.save();
  if (highlight > 0.02) {
    ctx.beginPath();
    ctx.arc(x, y, r + 6 + highlight * 5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(251, 146, 60, ${(0.28 * highlight).toFixed(3)})`;
    ctx.fill();
  }
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.15, x, y, r);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.28, color);
  grad.addColorStop(1, '#091529');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = `800 ${Math.max(9, Math.round(r * 0.72))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

function drawBond(ctx, x1, y1, x2, y2, order = 1) {
  ctx.save();
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.78)';
  ctx.lineCap = 'round';
  if (order === 1) {
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  } else if (order === 2) {
    ctx.lineWidth = 2.2;
    for (const s of [-2.8, 2.8]) {
      ctx.beginPath();
      ctx.moveTo(x1 + nx * s, y1 + ny * s);
      ctx.lineTo(x2 + nx * s, y2 + ny * s);
      ctx.stroke();
    }
  } else {
    ctx.lineWidth = 1.8;
    for (const s of [-3.6, 0, 3.6]) {
      ctx.beginPath();
      ctx.moveTo(x1 + nx * s, y1 + ny * s);
      ctx.lineTo(x2 + nx * s, y2 + ny * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawWavePacket(ctx, p, phase) {
  ctx.save();
  const len = 34;
  const vx = Math.cos(p.angle);
  const vy = Math.sin(p.angle);
  const nx = -vy;
  const ny = vx;
  const col = p.reemittedDown ? '#fb923c' : '#f87171';
  const glow = p.reemittedDown ? 'rgba(251, 146, 60, 0.35)' : 'rgba(248, 113, 113, 0.35)';

  ctx.strokeStyle = glow;
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const dist = (t - 0.5) * len;
    const env = Math.sin(t * Math.PI);
    const amp = Math.sin(t * Math.PI * 4 - phase * 10) * 5.5 * env;
    const x = p.x + vx * dist + nx * amp;
    const y = p.y + vy * dist + ny * amp;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.strokeStyle = col;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Arrow head at leading edge
  const tipX = p.x + vx * (len * 0.56);
  const tipY = p.y + vy * (len * 0.56);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX - vx * 7 + nx * 4, tipY - vy * 7 + ny * 4);
  ctx.lineTo(tipX - vx * 7 - nx * 4, tipY - vy * 7 - ny * 4);
  ctx.closePath();
  ctx.fill();

  if (p.label) {
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.fillStyle = p.reemittedDown ? '#fed7aa' : '#fecaca';
    ctx.textAlign = 'left';
    ctx.fillText(p.label, p.x + 14, p.y - 6);
  }
  ctx.restore();
}

export function initMoleculeLab(container) {
  if (!container || typeof window === 'undefined' || !window.SimKit) return null;

  container.innerHTML = `
    <div class="mol-head">
      <div>
        <h3>Interactive Molecular Resonance Lab</h3>
        <p class="mol-sub">Compare infrared-transparent diatomic gases (N₂, O₂) against greenhouse molecules (CO₂, H₂O, CH₄).</p>
      </div>
      <div class="mol-actions">
        <button type="button" class="mol-action-btn" id="mol-emit-btn">Emit IR Photon</button>
        <button type="button" class="mol-action-btn" id="mol-auto-btn" aria-pressed="true">Auto Pulse: On</button>
      </div>
    </div>
    <div class="mol-selector" role="group" aria-label="Select atmospheric molecule">
      ${Object.values(MOLECULES).map(m => `
        <button type="button" class="mol-btn${m.id === 'CO2' ? ' active' : ''}" data-mol="${m.id}" aria-pressed="${m.id === 'CO2'}">
          <span>${m.formula}</span>
          <small>${m.absorbsIR ? 'IR Active' : 'Transparent'}</small>
        </button>
      `).join('')}
    </div>
    <div class="mol-stage">
      <canvas id="mol-canvas" aria-label="Animation showing infrared photon interaction with the selected atmospheric molecule"></canvas>
    </div>
    <div class="mol-readout" id="mol-readout" aria-live="polite"></div>
  `;

  const canvas = container.querySelector('#mol-canvas');
  const readoutEl = container.querySelector('#mol-readout');
  const emitBtn = container.querySelector('#mol-emit-btn');
  const autoBtn = container.querySelector('#mol-auto-btn');
  const molBtns = Array.from(container.querySelectorAll('[data-mol]'));

  let activeId = 'CO2';
  let autoPulse = true;
  let excitedTimer = 0;
  let pulseTimer = 0.2;
  let emitCounter = 0;
  const photons = [];
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const surface = window.SimKit.canvas2d(canvas, { height: 210 });

  function updateReadout(extraNote = '') {
    const m = MOLECULES[activeId];
    const badgeCls = m.absorbsIR ? 'mol-tag active' : 'mol-tag pass';
    const badgeTxt = m.absorbsIR ? 'Absorbs & Re-emits IR' : 'Transparent to IR';
    readoutEl.innerHTML = `
      <div class="mol-readout-top">
        <strong>${m.formula} · ${m.name}</strong>
        <span class="${badgeCls}">${badgeTxt}</span>
        <span class="mol-mode">${m.mode}</span>
      </div>
      <p>${m.summary}${extraNote ? ` <em>${extraNote}</em>` : ''}</p>
    `;
  }

  function spawnPhoton() {
    const w = surface.width || 600;
    const h = surface.height || 210;
    photons.push({
      x: w * 0.5 + (Math.random() - 0.5) * 14,
      y: h - 22,
      angle: -Math.PI / 2,
      speed: 145,
      state: 'rising', // rising | passed | reemitted
      reemittedDown: false,
      label: '15 μm Thermal IR',
    });
  }

  molBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activeId = btn.dataset.mol;
      excitedTimer = 0;
      photons.length = 0;
      molBtns.forEach(b => {
        const isOn = b === btn;
        b.classList.toggle('active', isOn);
        b.setAttribute('aria-pressed', String(isOn));
      });
      updateReadout();
      spawnPhoton();
    });
  });

  emitBtn.addEventListener('click', () => {
    spawnPhoton();
  });

  autoBtn.addEventListener('click', () => {
    autoPulse = !autoPulse;
    autoBtn.setAttribute('aria-pressed', String(autoPulse));
    autoBtn.textContent = autoPulse ? 'Auto Pulse: On' : 'Auto Pulse: Off';
  });

  updateReadout();
  spawnPhoton();

  function drawMolecule(ctx, cx, cy, sec, excite) {
    const vib = excite > 0 ? Math.sin(sec * 34) * 10 * excite : Math.sin(sec * 2.2) * 1.4;
    const bend = excite > 0 ? Math.cos(sec * 28) * 11 * excite : 0;

    if (activeId === 'N2') {
      const dx = 28 + vib * 0.2;
      drawBond(ctx, cx - dx, cy, cx + dx, cy, 3);
      drawAtom(ctx, cx - dx, cy, 14, '#38bdf8', 'N', 0);
      drawAtom(ctx, cx + dx, cy, 14, '#38bdf8', 'N', 0);
    } else if (activeId === 'O2') {
      const dx = 30 + vib * 0.2;
      drawBond(ctx, cx - dx, cy, cx + dx, cy, 2);
      drawAtom(ctx, cx - dx, cy, 15, '#ef4444', 'O', 0);
      drawAtom(ctx, cx + dx, cy, 15, '#ef4444', 'O', 0);
    } else if (activeId === 'CO2') {
      const lx = cx - 44 - vib * 0.45;
      const rx = cx + 44 - vib * 0.45;
      const ly = cy + bend;
      const ry = cy + bend;
      const cyShift = cy - bend * 0.7;
      drawBond(ctx, lx, ly, cx, cyShift, 2);
      drawBond(ctx, cx, cyShift, rx, ry, 2);
      drawAtom(ctx, lx, ly, 15, '#ef4444', 'O', excite * 0.7);
      drawAtom(ctx, rx, ry, 15, '#ef4444', 'O', excite * 0.7);
      drawAtom(ctx, cx, cyShift, 17, '#64748b', 'C', excite);
    } else if (activeId === 'H2O') {
      const spread = 34 + bend * 0.55;
      const oy = cy - 10 - bend * 0.35;
      const h1x = cx - spread;
      const h2x = cx + spread;
      const hy = cy + 20 + vib * 0.45;
      drawBond(ctx, cx, oy, h1x, hy, 1);
      drawBond(ctx, cx, oy, h2x, hy, 1);
      drawAtom(ctx, cx, oy, 17, '#ef4444', 'O', excite);
      drawAtom(ctx, h1x, hy, 11, '#cbd5e1', 'H', excite * 0.7);
      drawAtom(ctx, h2x, hy, 11, '#cbd5e1', 'H', excite * 0.7);
    } else if (activeId === 'CH4') {
      const pts = [
        { x: cx, y: cy - 38 + bend * 0.5 },
        { x: cx - 36 - vib * 0.4, y: cy + 16 - bend * 0.3 },
        { x: cx + 36 - vib * 0.4, y: cy + 16 + bend * 0.3 },
        { x: cx + 12 + vib * 0.3, y: cy + 34 },
      ];
      pts.forEach(pt => drawBond(ctx, cx, cy, pt.x, pt.y, 1));
      pts.forEach(pt => drawAtom(ctx, pt.x, pt.y, 10.5, '#cbd5e1', 'H', excite * 0.65));
      drawAtom(ctx, cx, cy, 17, '#64748b', 'C', excite);
    }

    // Dipole indicator when vibrating in IR-active state
    if (excite > 0.1 && MOLECULES[activeId].absorbsIR) {
      ctx.save();
      ctx.fillStyle = '#fdba74';
      ctx.font = '700 10.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Resonant Dipole Vibration (Δμ ≠ 0)', cx, cy - 52);
      ctx.restore();
    } else if (!MOLECULES[activeId].absorbsIR) {
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '700 10.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Symmetric Charge · Δμ = 0 (IR Transparent)', cx, cy - 48);
      ctx.restore();
    }
  }

  function frame(dtRaw, ts) {
    const dt = reducedMotion ? 0 : Math.min(dtRaw, 0.05);
    const sec = ts * 0.001;
    const ctx = surface.ctx;
    const w = surface.width;
    const h = surface.height;
    if (!ctx || w <= 0 || h <= 0) return;

    const molX = w * 0.5;
    const molY = h * 0.48;
    const m = MOLECULES[activeId];

    if (autoPulse && !reducedMotion) {
      pulseTimer += dt;
      if (pulseTimer >= 2.2) {
        pulseTimer = 0;
        spawnPhoton();
      }
    }

    if (excitedTimer > 0) {
      excitedTimer = Math.max(0, excitedTimer - dt);
      if (excitedTimer === 0 && m.absorbsIR) {
        emitCounter += 1;
        const down = emitCounter % 2 === 1;
        const angle = down
          ? Math.PI / 2 + (Math.random() - 0.5) * 0.9
          : -Math.PI / 2 + (Math.random() - 0.5) * 1.1;
        photons.push({
          x: molX,
          y: molY,
          angle,
          speed: 145,
          state: 'reemitted',
          reemittedDown: down,
          label: down ? 'Back-radiation (warms surface)' : 'Escapes toward space',
        });
      }
    }

    for (let i = photons.length - 1; i >= 0; i--) {
      const p = photons[i];
      p.x += Math.cos(p.angle) * p.speed * dt;
      p.y += Math.sin(p.angle) * p.speed * dt;
      if (p.state === 'rising' && Math.hypot(p.x - molX, p.y - molY) < 22) {
        if (m.absorbsIR) {
          photons.splice(i, 1);
          excitedTimer = 0.85;
          continue;
        } else {
          p.state = 'passed';
          p.label = 'Passes through unaffected';
        }
      }
      if (p.y < -30 || p.y > h + 30 || p.x < -60 || p.x > w + 60) {
        photons.splice(i, 1);
      }
    }

    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#020816');
    bg.addColorStop(0.75, '#071732');
    bg.addColorStop(1, '#181412');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Space & Surface bands
    ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('▲ TO SPACE (OUTGOING IR)', 12, 16);

    ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
    ctx.fillRect(0, h - 22, w, 22);
    ctx.fillStyle = '#fdba74';
    ctx.fillText('EARTH SURFACE (THERMAL IR SOURCE)', 12, h - 8);

    const excite = clamp01(excitedTimer / 0.85);
    drawMolecule(ctx, molX, molY, sec, excite);

    for (const p of photons) {
      drawWavePacket(ctx, p, sec);
    }
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  const loopHandle = window.SimKit.loop(frame, { el: canvas });
  return {
    destroy() {
      loopHandle.stop?.();
      surface.destroy();
    },
  };
}
