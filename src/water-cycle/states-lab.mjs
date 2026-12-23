import { svg } from "./svg.mjs";

/* ============================================================================
   STATES OF WATER & H₂O MOLECULAR MOTION LAB (#states)
   ============================================================================ */

function initStatesLab() {
    const curveSvg = document.getElementById('phase-change-canvas');
    const molCanvas = document.getElementById('molecule-canvas');
    const slider = document.getElementById('phase-temp-slider');
    const tempOut = document.getElementById('phase-temp-value');
    const stateBadge = document.getElementById('phase-state-badge');
    const molReadout = document.getElementById('molecule-readout');
    const motionBtn = document.getElementById('molecule-motion-btn');
    const presetChips = Array.from(document.querySelectorAll('[data-phase-temp]'));
    if (!curveSvg || !molCanvas || !slider) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tempC = Number(slider.value) || 20;
    let molRunning = !prefersReduced;
    let molW = 360;
    let molH = 240;
    let molTime = 0;
    let themeColors = window.SimKit?.theme?.colors?.() || { text: '#1d1d1f', textMuted: '#6e6e73', accent: '#0071e3' };

    // 28-site open hexagonal ice crystal lattice (normalized coordinates)
    const hexPts = [
        [0.18, 0.34], [0.27, 0.25], [0.37, 0.34], [0.37, 0.49], [0.27, 0.58], [0.18, 0.49],
        [0.47, 0.25], [0.57, 0.34], [0.57, 0.49], [0.47, 0.58],
        [0.67, 0.25], [0.77, 0.34], [0.77, 0.49], [0.67, 0.58],
        [0.18, 0.67], [0.27, 0.76], [0.37, 0.67], [0.47, 0.76], [0.57, 0.67], [0.67, 0.76], [0.77, 0.67],
        [0.09, 0.42], [0.09, 0.57], [0.86, 0.42], [0.86, 0.57],
        [0.37, 0.17], [0.57, 0.17], [0.47, 0.85]
    ];

    const h2o = Array.from({ length: 28 }, (_, i) => ({
        x: (0.14 + (i % 7) * 0.12) * 360,
        y: (0.50 + Math.floor(i / 7) * 0.12) * 240,
        vx: (Math.random() - 0.5) * 65,
        vy: (Math.random() - 0.5) * 65,
        angle: (i * 1.1) % (Math.PI * 2),
        omega: (Math.random() - 0.5) * 2.4,
        isVapor: i < 2,
        trail: []
    }));

    const bubbles = Array.from({ length: 14 }, (_, i) => ({
        xFrac: 0.12 + ((i * 0.068) % 0.78),
        yFrac: 0.96 - ((i * 0.19) % 0.45),
        r: 2 + (i % 3) * 1.4,
        speed: 0.32 + (i % 4) * 0.08
    }));

    let swirlPulse = { active: false, x: 0, y: 0, age: 0 };

    function drawHeatingCurve() {
        const ink = themeColors.text || '#1d1d1f';
        const muted = themeColors.textMuted || '#6e6e73';
        const accent = themeColors.accent || '#0071e3';

        curveSvg.innerHTML = '';
        const x0 = 62;
        const x1 = 602;
        const yTop = 28;
        const yBot = 266;
        const toY = (c) => yBot - ((c + 25) / 150) * (yBot - yTop);

        const y100 = toY(100);
        const y0 = toY(0);
        curveSvg.appendChild(svg('rect', {
            x: x0, y: y100, width: x1 - x0, height: y0 - y100,
            fill: 'rgba(88, 197, 220, 0.14)'
        }));
        curveSvg.appendChild(svg('text', {
            x: x0 + 14, y: y100 + 24, 'text-anchor': 'start', 'font-size': 11.5, 'font-weight': 700, fill: accent
        }, 'Evaporation Zone (0–100°C):'));
        curveSvg.appendChild(svg('text', {
            x: x0 + 14, y: y100 + 40, 'text-anchor': 'start', 'font-size': 11, 'font-weight': 600, fill: muted
        }, 'click or drag curve to set temperature'));

        [0, 100].forEach((deg) => {
            const yy = toY(deg);
            curveSvg.appendChild(svg('line', {
                x1: x0, y1: yy, x2: x1, y2: yy,
                stroke: muted, 'stroke-opacity': 0.35, 'stroke-dasharray': '4 4'
            }));
            curveSvg.appendChild(svg('text', {
                x: x0 - 8, y: yy + 4, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 700, fill: ink
            }, `${deg}°C`));
        });

        curveSvg.appendChild(svg('line', { x1: x0, y1: yTop, x2: x0, y2: yBot, stroke: ink, 'stroke-width': 2 }));
        curveSvg.appendChild(svg('line', { x1: x0, y1: yBot, x2: x1, y2: yBot, stroke: ink, 'stroke-width': 2 }));
        curveSvg.appendChild(svg('text', { x: (x0 + x1) / 2, y: 296, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: ink }, 'Thermal Energy Added →'));
        curveSvg.appendChild(svg('text', { x: 18, y: (yTop + yBot) / 2, transform: `rotate(-90 18 ${(yTop + yBot) / 2})`, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: ink }, 'Temp (°C)'));

        const pStart = [x0 + 18, toY(-25)];
        const pMeltA = [x0 + 88, toY(0)];
        const pMeltB = [x0 + 168, toY(0)];
        const pBoilA = [x0 + 338, toY(100)];
        const pBoilB = [x0 + 468, toY(100)];
        const pEnd = [x0 + 528, toY(125)];

        const segments = [
            [pStart, pMeltA, '#38bdf8'],
            [pMeltA, pMeltB, '#f59e0b'],
            [pMeltB, pBoilA, '#0284c7'],
            [pBoilA, pBoilB, '#ea580c'],
            [pBoilB, pEnd, '#a855f7']
        ];
        segments.forEach(([a, b, stroke]) => {
            curveSvg.appendChild(svg('line', {
                x1: a[0], y1: a[1], x2: b[0], y2: b[1],
                stroke, 'stroke-width': 4.5, 'stroke-linecap': 'round'
            }));
        });

        curveSvg.appendChild(svg('text', { x: x0 + 38, y: toY(-15), 'font-size': 11, 'font-weight': 700, fill: ink }, 'Ice'));
        curveSvg.appendChild(svg('text', { x: (pMeltA[0] + pMeltB[0]) / 2, y: toY(0) + 17, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: muted }, 'Melt ↔ Freeze'));
        curveSvg.appendChild(svg('text', { x: (pMeltB[0] + pBoilA[0]) / 2 + 12, y: toY(52), 'font-size': 12, 'font-weight': 700, fill: ink }, 'Liquid Water'));
        curveSvg.appendChild(svg('text', { x: (pBoilA[0] + pBoilB[0]) / 2, y: toY(100) - 10, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: muted }, 'Boil ↔ Condense'));
        curveSvg.appendChild(svg('text', { x: x0 + 522, y: toY(112), 'font-size': 11, 'font-weight': 700, fill: ink }, 'Vapor'));

        curveSvg.appendChild(svg('path', {
            d: `M ${x0 + 70} ${toY(-8)} Q ${x0 + 380} ${toY(-6)} ${x0 + 510} ${toY(106)}`,
            fill: 'none', stroke: '#d97706', 'stroke-width': 2, 'stroke-dasharray': '5 5'
        }));
        curveSvg.appendChild(svg('text', {
            x: x0 + 390, y: toY(18), 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#b45309'
        }, 'Sublimation ↔ Deposition (skips liquid)'));

        let mx;
        let my;
        if (tempC < 0) {
            const frac = (tempC + 25) / 25;
            mx = pStart[0] + (pMeltA[0] - pStart[0]) * frac;
            my = toY(tempC);
        } else if (tempC === 0) {
            mx = (pMeltA[0] + pMeltB[0]) / 2;
            my = toY(0);
        } else if (tempC < 100) {
            const frac = tempC / 100;
            mx = pMeltB[0] + (pBoilA[0] - pMeltB[0]) * frac;
            my = toY(tempC);
        } else if (tempC === 100) {
            mx = (pBoilA[0] + pBoilB[0]) / 2;
            my = toY(100);
        } else {
            const frac = (tempC - 100) / 25;
            mx = pBoilB[0] + (pEnd[0] - pBoilB[0]) * frac;
            my = toY(tempC);
        }

        curveSvg.appendChild(svg('circle', { cx: mx, cy: my, r: 12, fill: 'rgba(246, 201, 76, 0.38)' }));
        curveSvg.appendChild(svg('circle', { cx: mx, cy: my, r: 6.5, fill: '#f6c94c', stroke: '#082c42', 'stroke-width': 2 }));
    }

    // Scrub temperature directly along the heating curve SVG
    let curveDragging = false;
    function scrubCurve(clientX, clientY) {
        const rect = curveSvg.getBoundingClientRect();
        const svgX = ((clientX - rect.left) / rect.width) * 640;
        const svgY = ((clientY - rect.top) / rect.height) * 310;
        const x0 = 62;
        const yTop = 28;
        const yBot = 266;
        let nextT;
        if (svgX >= x0 + 84 && svgX <= x0 + 172 && Math.abs(svgY - 226) < 26) {
            nextT = 0;
        } else if (svgX >= x0 + 334 && svgX <= x0 + 472 && Math.abs(svgY - 68) < 26) {
            nextT = 100;
        } else {
            nextT = Math.round(((yBot - svgY) / (yBot - yTop)) * 150 - 25);
        }
        tempC = Math.max(-25, Math.min(125, nextT));
        slider.value = String(tempC);
        updatePhaseUI();
    }
    curveSvg.addEventListener('pointerdown', (e) => {
        curveDragging = true;
        curveSvg.setPointerCapture?.(e.pointerId);
        scrubCurve(e.clientX, e.clientY);
    });
    curveSvg.addEventListener('pointermove', (e) => {
        if (curveDragging) scrubCurve(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', () => { curveDragging = false; });

    function drawH2OMolecule(ctx, x, y, angle, scale = 1, isVapor = false) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        const rO = 6.2 * scale;
        const rH = 3.6 * scale;
        const bond = 8.4 * scale;
        const halfAngle = (104.5 / 2) * (Math.PI / 180);

        const h1x = Math.cos(-halfAngle) * bond;
        const h1y = Math.sin(-halfAngle) * bond;
        const h2x = Math.cos(halfAngle) * bond;
        const h2y = Math.sin(halfAngle) * bond;

        ctx.strokeStyle = 'rgba(226, 244, 255, 0.78)';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(h1x, h1y);
        ctx.moveTo(0, 0);
        ctx.lineTo(h2x, h2y);
        ctx.stroke();

        // 3D-shaded oxygen sphere
        const oGrad = ctx.createRadialGradient(-rO * 0.35, -rO * 0.35, 1, 0, 0, rO);
        oGrad.addColorStop(0, isVapor ? '#bae6fd' : '#38bdf8');
        oGrad.addColorStop(0.65, isVapor ? '#0284c7' : '#0369a1');
        oGrad.addColorStop(1, '#082f49');
        ctx.fillStyle = oGrad;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, rO, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 3D-shaded hydrogen spheres
        [[h1x, h1y], [h2x, h2y]].forEach(([hx, hy]) => {
            const hGrad = ctx.createRadialGradient(hx - 1, hy - 1, 0.5, hx, hy, rH);
            hGrad.addColorStop(0, '#ffffff');
            hGrad.addColorStop(1, '#94a3b8');
            ctx.fillStyle = hGrad;
            ctx.beginPath();
            ctx.arc(hx, hy, rH, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();
    }

    let molReady = false;
    const molHelper = window.SimKit?.canvas2d(molCanvas, {
        box: molCanvas.parentElement,
        onResize: (_, w, h) => {
            molW = w;
            molH = h;
            if (molReady) renderMolecules(0);
        }
    });
    const mCtx = molHelper?.ctx || molCanvas.getContext('2d');
    molReady = true;

    molCanvas.addEventListener('pointerdown', (e) => {
        const rect = molCanvas.getBoundingClientRect();
        swirlPulse = { active: true, x: e.clientX - rect.left, y: e.clientY - rect.top, age: 0 };
        h2o.forEach((p) => {
            const dx = p.x - swirlPulse.x;
            const dy = p.y - swirlPulse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 75 && dist > 1) {
                p.vx += (dx / dist) * 55;
                p.vy += (dy / dist) * 55;
            }
        });
    });

    function renderMolecules(dt) {
        const w = molW;
        const h = molH;
        molTime += dt;
        mCtx.clearRect(0, 0, w, h);

        const bg = mCtx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, tempC >= 100 ? '#1b1628' : '#081826');
        bg.addColorStop(1, tempC >= 100 ? '#271722' : '#0e2b40');
        mCtx.fillStyle = bg;
        mCtx.fillRect(0, 0, w, h);

        const surfaceY = 0.43 * h;

        // Ambient frost vignette below 0°C
        if (tempC < 0) {
            const frost = mCtx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.7);
            frost.addColorStop(0, 'rgba(186, 230, 253, 0)');
            frost.addColorStop(1, 'rgba(186, 230, 253, 0.16)');
            mCtx.fillStyle = frost;
            mCtx.fillRect(0, 0, w, h);
        }

        // Liquid volume & undulating meniscus for 0..100°C
        if (tempC >= 0 && tempC <= 100) {
            const liqGrad = mCtx.createLinearGradient(0, surfaceY, 0, h);
            liqGrad.addColorStop(0, 'rgba(14, 116, 174, 0.34)');
            liqGrad.addColorStop(1, 'rgba(7, 59, 98, 0.56)');
            mCtx.fillStyle = liqGrad;
            mCtx.beginPath();
            mCtx.moveTo(0, h);
            for (let px = 0; px <= w + 10; px += 10) {
                const wave = Math.sin(px * 0.04 + molTime * (tempC === 100 ? 6 : 2.2)) * (tempC === 100 ? 4 : 2);
                mCtx.lineTo(px, surfaceY + wave);
            }
            mCtx.lineTo(w, h);
            mCtx.closePath();
            mCtx.fill();

            mCtx.strokeStyle = 'rgba(125, 211, 252, 0.6)';
            mCtx.lineWidth = 1.6;
            mCtx.beginPath();
            for (let px = 0; px <= w + 10; px += 10) {
                const wave = Math.sin(px * 0.04 + molTime * (tempC === 100 ? 6 : 2.2)) * (tempC === 100 ? 4 : 2);
                if (px === 0) mCtx.moveTo(px, surfaceY + wave);
                else mCtx.lineTo(px, surfaceY + wave);
            }
            mCtx.stroke();
        }

        // Glowing thermal base + nucleating boiling bubbles at 100°C
        if (tempC === 100) {
            const heatGlow = mCtx.createLinearGradient(0, h - 26, 0, h);
            heatGlow.addColorStop(0, 'rgba(249, 115, 22, 0)');
            heatGlow.addColorStop(1, 'rgba(249, 115, 22, 0.48)');
            mCtx.fillStyle = heatGlow;
            mCtx.fillRect(0, h - 26, w, 26);

            mCtx.save();
            bubbles.forEach((b) => {
                if (dt > 0) {
                    b.yFrac -= dt * b.speed;
                    if (b.yFrac < 0.44) b.yFrac = 0.97;
                }
                const bx = b.xFrac * w + Math.sin(molTime * 4 + b.r) * 3;
                const by = b.yFrac * h;
                const br = b.r * (1 + (0.97 - b.yFrac) * 1.4);
                mCtx.strokeStyle = 'rgba(224, 247, 255, 0.65)';
                mCtx.lineWidth = 1.1;
                mCtx.beginPath();
                mCtx.arc(bx, by, br, 0, Math.PI * 2);
                mCtx.stroke();
            });
            mCtx.restore();
        }

        const speedBoost = 0.42 + Math.max(0, (tempC + 25) / 150) * 1.95;
        const targetVapor = tempC < 0 ? 0 : tempC === 0 ? 1 : tempC >= 100 ? h2o.length : 1 + Math.floor((tempC / 100) * 7);

        // Physics step
        if (dt > 0) {
            for (let i = 0; i < h2o.length; i++) {
                const p = h2o[i];
                if (tempC < 0) {
                    const tx = hexPts[i][0] * w;
                    const ty = hexPts[i][1] * h;
                    p.x += (tx - p.x) * Math.min(1, dt * 8);
                    p.y += (ty - p.y) * Math.min(1, dt * 8);
                    p.angle = (i % 6) * (Math.PI / 3);
                } else if (tempC === 0 && i < 12) {
                    // Floating melting hexagonal ice cluster near top of liquid pool
                    const tx = (0.24 + (i % 4) * 0.14) * w + Math.sin(molTime * 0.6) * 10;
                    const ty = (0.37 + Math.floor(i / 4) * 0.11) * h + Math.cos(molTime * 0.8 + i) * 2;
                    p.x += (tx - p.x) * Math.min(1, dt * 6);
                    p.y += (ty - p.y) * Math.min(1, dt * 6);
                    p.angle = (i % 6) * (Math.PI / 3) + Math.sin(molTime + i) * 0.15;
                } else {
                    const isVapor = i < targetVapor;
                    p.isVapor = isVapor;
                    const minY = isVapor ? 28 : surfaceY + 14;
                    const maxY = isVapor ? (tempC >= 100 ? h - 18 : surfaceY - 12) : h - 18;
                    const velScale = (isVapor ? 1.65 : 0.78) * speedBoost;

                    p.x += p.vx * velScale * dt;
                    p.y += p.vy * velScale * dt;
                    p.angle += p.omega * speedBoost * dt;

                    if (p.x < 18) { p.x = 18; p.vx = Math.abs(p.vx); }
                    if (p.x > w - 18) { p.x = w - 18; p.vx = -Math.abs(p.vx); }
                    if (p.y < minY) { p.y = minY; p.vy = Math.abs(p.vy); }
                    if (p.y > maxY) { p.y = maxY; p.vy = -Math.abs(p.vy); }

                    if (tempC > 100) {
                        p.trail.push({ x: p.x, y: p.y });
                        if (p.trail.length > 5) p.trail.shift();
                    } else if (p.trail.length) {
                        p.trail.length = 0;
                    }
                }
            }

            // Soft-sphere pairwise repulsion in liquid/gas so molecules jostle instead of overlapping
            if (tempC >= 0) {
                const minDist = tempC > 100 ? 22 : 24;
                for (let i = 0; i < h2o.length; i++) {
                    if (tempC === 0 && i < 12) continue;
                    for (let j = i + 1; j < h2o.length; j++) {
                        if (tempC === 0 && j < 12) continue;
                        const a = h2o[i];
                        const b = h2o[j];
                        const dx = b.x - a.x;
                        const dy = b.y - a.y;
                        const dist = Math.hypot(dx, dy);
                        if (dist > 0.5 && dist < minDist) {
                            const push = (minDist - dist) * 1.4;
                            const nx = dx / dist;
                            const ny = dy / dist;
                            a.vx -= nx * push;
                            a.vy -= ny * push;
                            b.vx += nx * push;
                            b.vy += ny * push;
                        }
                    }
                    // Cap velocity so speeds stay smooth
                    const p = h2o[i];
                    const spd = Math.hypot(p.vx, p.vy);
                    if (spd > 95) {
                        p.vx = (p.vx / spd) * 95;
                        p.vy = (p.vy / spd) * 95;
                    }
                }
            }
        }

        // Dynamic proximity-based hydrogen bonds (H···O)
        const hBondDist = tempC < 0 ? 58 : tempC <= 100 ? 34 : 0;
        let activeHBonds = 0;
        if (hBondDist > 0) {
            mCtx.save();
            mCtx.setLineDash([3, 3]);
            mCtx.lineWidth = tempC < 0 ? 1.5 : 1.1;
            for (let i = 0; i < h2o.length; i++) {
                for (let j = i + 1; j < h2o.length; j++) {
                    const a = h2o[i];
                    const b = h2o[j];
                    if ((tempC > 0 && (a.isVapor || b.isVapor)) && tempC < 100) continue;
                    const dist = Math.hypot(b.x - a.x, b.y - a.y);
                    if (dist < hBondDist) {
                        activeHBonds++;
                        const alpha = tempC < 0 ? 0.55 : (1 - dist / hBondDist) * 0.45;
                        mCtx.strokeStyle = `rgba(147, 197, 253, ${alpha})`;
                        mCtx.beginPath();
                        mCtx.moveTo(a.x, a.y);
                        mCtx.lineTo(b.x, b.y);
                        mCtx.stroke();
                    }
                }
            }
            mCtx.restore();
        }

        // Draw molecules (+ vibration jitter for frozen crystal & trails for hot steam)
        const jitterAmp = tempC < 0 ? 1.0 + ((tempC + 25) / 25) * 1.6 : 0;
        h2o.forEach((p, idx) => {
            if (p.trail.length > 1 && tempC > 100) {
                mCtx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
                mCtx.lineWidth = 2;
                mCtx.beginPath();
                p.trail.forEach((pt, ti) => (ti === 0 ? mCtx.moveTo(pt.x, pt.y) : mCtx.lineTo(pt.x, pt.y)));
                mCtx.stroke();
            }
            const jx = jitterAmp ? Math.sin(molTime * 16 + idx * 1.9) * jitterAmp : 0;
            const jy = jitterAmp ? Math.cos(molTime * 18 + idx * 2.3) * jitterAmp : 0;
            const vaporDraw = tempC >= 100 || (tempC > 0 && idx < targetVapor);
            drawH2OMolecule(mCtx, p.x + jx, p.y + jy, p.angle, 0.9, vaporDraw);
        });

        // Pointer thermal ripple ring
        if (swirlPulse.active) {
            swirlPulse.age += dt;
            const k = swirlPulse.age / 0.55;
            if (k >= 1) swirlPulse.active = false;
            else {
                mCtx.strokeStyle = `rgba(246, 201, 76, ${1 - k})`;
                mCtx.lineWidth = 2;
                mCtx.beginPath();
                mCtx.arc(swirlPulse.x, swirlPulse.y, 10 + k * 48, 0, Math.PI * 2);
                mCtx.stroke();
            }
        }

        // Clean HUD badge inside molecule chamber
        mCtx.save();
        mCtx.fillStyle = 'rgba(7, 22, 34, 0.74)';
        mCtx.fillRect(0, 0, w, 24);
        mCtx.fillStyle = '#e0f2fe';
        mCtx.font = '600 11px system-ui, sans-serif';
        const hudText = tempC < 0
            ? `Hexagonal Ice Lattice · ${activeHBonds} H-bonds locked (floats ~9% less dense)`
            : tempC === 0
            ? `0°C Melting/Freezing · Ice cluster floats on liquid water`
            : tempC < 100
            ? `Liquid (${activeHBonds} fleeting H-bonds) + ${targetVapor} surface vapor escaping`
            : tempC === 100
            ? `100°C Boiling · Vapor bubbles nucleating throughout volume`
            : `Gas Vapor · H-bonds broken, rapid thermal motion`;
        mCtx.fillText(hudText, 10, 16);
        mCtx.restore();
    }

    const molLoop = window.SimKit?.loop((dt) => {
        if (!molRunning) return;
        renderMolecules(Math.min(dt, 0.05));
    }, { el: window.SimKit?.stage(molCanvas), maxDt: 0.05 });

    function updatePhaseUI() {
        const tempF = Math.round((tempC * 9) / 5 + 32);
        if (tempOut) tempOut.textContent = `${tempC}°C (${tempF}°F)`;

        let badge = 'Liquid · Water';
        let note = 'Liquid water molecules slide past neighbors. The fastest molecules near the surface still escape as invisible vapor.';
        if (tempC < 0) {
            badge = 'Solid · Ice Crystal';
            note = 'Below 0°C, H₂O locks into open hexagonal rings held by hydrogen bonds — leaving extra space so solid ice is ~9% less dense than liquid water and floats.';
        } else if (tempC === 0) {
            badge = 'Melting / Freezing · 0°C';
            note = 'At 0°C, added thermal energy breaks crystal bonds without raising temperature until all ice melts. Notice the ice cluster floating near the top!';
        } else if (tempC < 100) {
            badge = tempC >= 30 ? 'Warm Liquid · Fast Evaporation' : 'Liquid · Water';
            note = `At ${tempC}°C, transient hydrogen bonds break and reform while ${1 + Math.floor((tempC / 100) * 7)} high-energy molecules escape into the air as vapor.`;
        } else if (tempC === 100) {
            badge = 'Boiling / Condensing · 100°C';
            note = 'At 100°C (sea level), thermal energy turns liquid into vapor throughout the entire volume, forming rising bubbles.';
        } else {
            badge = 'Gas · Water Vapor';
            note = 'Above 100°C, H₂O molecules overcome intermolecular attractions completely, moving rapidly and filling the entire space.';
        }

        if (stateBadge) stateBadge.textContent = badge;
        if (molReadout) molReadout.textContent = note;

        presetChips.forEach((chip) => {
            chip.classList.toggle('is-active', Number(chip.dataset.phaseTemp) === tempC);
        });
        drawHeatingCurve();
        renderMolecules(0);
    }

    slider.addEventListener('input', (event) => {
        tempC = Number(event.target.value);
        updatePhaseUI();
    });

    presetChips.forEach((chip) => {
        chip.addEventListener('click', () => {
            tempC = Number(chip.dataset.phaseTemp);
            slider.value = String(tempC);
            updatePhaseUI();
        });
    });

    motionBtn?.addEventListener('click', () => {
        molRunning = !molRunning;
        motionBtn.textContent = molRunning ? 'Pause Molecules' : 'Resume Molecules';
        motionBtn.setAttribute('aria-pressed', String(!molRunning));
        if (molRunning) molLoop?.resume();
        else molLoop?.pause();
    });

    if (!molRunning && motionBtn) {
        motionBtn.textContent = 'Resume Molecules';
        motionBtn.setAttribute('aria-pressed', 'true');
        molLoop?.pause();
    }

    window.SimKit?.theme?.onChange((colors) => {
        themeColors = colors;
        drawHeatingCurve();
    });

    updatePhaseUI();
}

export { initStatesLab };
