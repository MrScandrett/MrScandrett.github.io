/* ============================================================================
   TRANSPIRATION EXPLORER (#transpiration-explorer — Live Biological Canvas)
   ============================================================================ */

function initTranspirationExplorer() {
    const canvas = document.getElementById('transpiration-canvas');
    if (!canvas) return;
    const root = document.getElementById('transpiration-explorer');
    const humidity = root.querySelector('#transpiration-humidity');
    const soil = root.querySelector('#transpiration-soil');
    const stomata = root.querySelector('#transpiration-stomata');

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tpRunning = !prefersReduced;
    let selectedStep = 0;
    let tpTime = 0;
    let tpW = 900;
    let tpH = 520;

    // Seeded soil grains (deterministic so zero flicker)
    const soilGrains = Array.from({ length: 48 }, (_, i) => {
        const s1 = Math.sin(i * 19.37 + 1.2) * 43758.5453;
        const s2 = Math.sin(i * 43.11 + 2.8) * 43758.5453;
        return {
            x: 16 + (s1 - Math.floor(s1)) * 260,
            y: 356 + (s2 - Math.floor(s2)) * 144,
            r: 4.5 + (i % 4) * 2.1
        };
    });

    const osmosisDrops = Array.from({ length: 12 }, (_, i) => ({
        t: (i * 0.17) % 1,
        branch: i % 4
    }));

    const leafVapor = Array.from({ length: 18 }, (_, i) => ({
        x: 660 + ((i * 29) % 110),
        y: 200 + ((i * 19) % 85),
        vx: ((i % 2 === 0 ? 1 : -1) * (12 + (i % 3) * 6)),
        vy: 14 + (i % 4) * 7,
        escaped: i < 5
    }));

    const ambientAirVapor = Array.from({ length: 24 }, (_, i) => ({
        x: 560 + ((i * 41) % 300),
        y: 345 + ((i * 23) % 125),
        vx: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 5),
        vy: (i % 3 === 0 ? 1 : -1) * (6 + (i % 3) * 4)
    }));

    const co2Molecules = Array.from({ length: 8 }, (_, i) => ({
        x: 590 + i * 32,
        y: 440 - (i % 3) * 24,
        phase: i * 0.9
    }));

    const explanations = [
        ['Roots · liquid water enters', 'Root hairs absorb water from moist soil films by osmosis. Connected roots deliver it to the plant’s water-carrying tissue.'],
        ['Xylem · a continuous water pathway', 'Water travels through lignified xylem vessels in roots, stems, and leaf veins. Evaporation from leaves creates tension that pulls water upward while hydrogen-bond cohesion holds the column together.'],
        ['Leaves · liquid becomes gas', 'Water evaporates from moist spongy mesophyll cell surfaces inside the leaf. Vapor diffuses through stomatal guard-cell pores into surrounding air, while CO₂ enters for photosynthesis.']
    ];

    function selectStep(index) {
        selectedStep = index;
        root.querySelectorAll('[data-transpiration-step]').forEach((button) => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.transpirationStep) === index));
        });
        const panel = root.querySelector('#transpiration-explanation');
        panel.replaceChildren();
        const title = document.createElement('strong');
        title.textContent = explanations[index][0];
        const description = document.createElement('span');
        description.textContent = explanations[index][1];
        panel.append(title, description);
        drawTranspiration(0);
    }

    root.querySelectorAll('[data-transpiration-step]').forEach((button) => {
        button.addEventListener('click', () => selectStep(Number(button.dataset.transpirationStep)));
    });

    canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        const lx = ((e.clientX - rect.left) / rect.width) * 900;
        if (lx < 302) selectStep(0);
        else if (lx < 528) selectStep(1);
        else selectStep(2);
    });

    let tpReady = false;
    const tpHelper = window.SimKit?.canvas2d(canvas, {
        box: canvas.parentElement,
        onResize: (_, w, h) => {
            tpW = w;
            tpH = h;
            if (tpReady) drawTranspiration(0);
        }
    });
    const ctx = tpHelper?.ctx || canvas.getContext('2d');
    tpReady = true;

    function getParams() {
        const h = Number(humidity.value);
        const water = Number(soil.value);
        const opening = Number(stomata.value);
        const rate = Math.round((1 - h / 100) * water * opening);
        return { h, water, opening, rate };
    }

    function drawTranspiration(dt) {
        if (!ctx) return;
        const { h, water, opening, rate } = getParams();
        tpTime += dt;
        const flowSpeed = rate / 100;
        const wilt = Math.max(0, (35 - water) / 35); // 0 healthy -> 1 severely wilted

        ctx.save();
        ctx.clearRect(0, 0, tpW, tpH);
        ctx.scale(tpW / 900, tpH / 520);

        // Backdrop sky reacting to outside humidity
        const sky = ctx.createLinearGradient(0, 0, 0, 520);
        sky.addColorStop(0, '#d8ecec');
        sky.addColorStop(1, '#f4f9f1');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 900, 520);

        if (h > 45) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(h - 45) / 140})`;
            ctx.fillRect(0, 0, 300, 345);
        }

        // === PANEL 1: ROOTS & LIVING PLANT (0..298) ===
        ctx.save();
        ctx.globalAlpha = selectedStep === 0 ? 1 : 0.88;

        // Soil cross-section
        const soilGrad = ctx.createLinearGradient(0, 342, 0, 520);
        soilGrad.addColorStop(0, water < 20 ? '#c4aa82' : '#9c7e54');
        soilGrad.addColorStop(1, water < 20 ? '#9c8360' : '#634c32');
        ctx.fillStyle = soilGrad;
        ctx.beginPath();
        ctx.moveTo(0, 348);
        ctx.quadraticCurveTo(145, 334, 296, 348);
        ctx.lineTo(296, 520);
        ctx.lineTo(0, 520);
        ctx.closePath();
        ctx.fill();

        // Dry drought cracks when soil <= 20%
        if (water <= 20) {
            ctx.strokeStyle = 'rgba(72, 52, 32, 0.55)';
            ctx.lineWidth = 2;
            [[48, 350, 58, 392], [218, 346, 206, 388]].forEach(([x1, y1, x2, y2]) => {
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo((x1 + x2) / 2 - 4, (y1 + y2) / 2);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            });
        }

        // Soil grains + glistening blue capillary water films
        const waterAlpha = (water / 100) * 0.72;
        soilGrains.forEach((g) => {
            if (water > 5) {
                ctx.fillStyle = `rgba(56, 189, 248, ${waterAlpha})`;
                ctx.beginPath();
                ctx.arc(g.x, g.y, g.r + 2.2 * (water / 100), 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#8b6f4a';
            ctx.beginPath();
            ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
            ctx.fill();
        });

        // Root network + fine root hairs
        ctx.strokeStyle = '#7c5a38';
        ctx.lineCap = 'round';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(154, 346); ctx.quadraticCurveTo(104, 398, 48, 464);
        ctx.moveTo(154, 346); ctx.quadraticCurveTo(192, 401, 264, 472);
        ctx.moveTo(154, 352); ctx.lineTo(154, 492);
        ctx.moveTo(106, 400); ctx.lineTo(82, 484);
        ctx.moveTo(202, 417); ctx.lineTo(220, 490);
        ctx.stroke();

        // Animated osmosis droplets entering roots
        if (water > 0) {
            osmosisDrops.forEach((od) => {
                if (dt > 0) od.t = (od.t + dt * (0.2 + flowSpeed * 0.75)) % 1;
                const paths = [
                    [48, 464, 154, 346],
                    [264, 472, 154, 346],
                    [82, 484, 154, 346],
                    [220, 490, 154, 346]
                ];
                const [x1, y1, x2, y2] = paths[od.branch];
                const px = x1 + (x2 - x1) * od.t;
                const py = y1 + (y2 - y1) * od.t;
                ctx.fillStyle = `rgba(14, 165, 233, ${0.4 + (water / 100) * 0.55})`;
                ctx.beginPath();
                ctx.arc(px, py, 3.4, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // Plant stem (curves slightly when wilted)
        const sway = Math.sin(tpTime * 1.4) * (1 - wilt * 0.7) * 3;
        ctx.strokeStyle = wilt > 0.5 ? '#6d7c4c' : '#4a7c44';
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(154, 348);
        ctx.quadraticCurveTo(154 + wilt * 8, 240, 154 + sway + wilt * 18, 138 + wilt * 16);
        ctx.stroke();

        // Botanical veined leaves (droop physically under drought wilt!)
        const leafCol = wilt > 0.5 ? '#7ca15e' : '#3a8c56';
        const leafHighlight = wilt > 0.5 ? '#9ab878' : '#65ad6e';
        function drawPlantLeaf(bx, by, angle, len) {
            ctx.save();
            ctx.translate(bx, by);
            ctx.rotate(angle + wilt * (angle < 0 ? -0.45 : 0.45));
            const lg = ctx.createLinearGradient(0, 0, len, 0);
            lg.addColorStop(0, leafCol);
            lg.addColorStop(1, leafHighlight);
            ctx.fillStyle = lg;
            ctx.strokeStyle = '#255c3c';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(len * 0.48, -32, len, 0);
            ctx.quadraticCurveTo(len * 0.48, 32, 0, 0);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = 'rgba(210, 242, 198, 0.72)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(4, 0);
            ctx.lineTo(len * 0.86, 0);
            ctx.stroke();
            ctx.restore();
        }
        drawPlantLeaf(148, 260, -2.55, 108);
        drawPlantLeaf(160, 214, -0.45, 112);
        drawPlantLeaf(154 + sway * 0.5, 155 + wilt * 8, -1.68, 92);

        // Subtle vapor wisps rising from plant leaves when transpiring
        if (rate > 5) {
            ctx.strokeStyle = `rgba(19, 110, 155, ${0.15 + flowSpeed * 0.35})`;
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const rise = (tpTime * (15 + flowSpeed * 30) + i * 16) % 45;
                const vx = 78 + i * 72 + Math.sin(tpTime * 2 + i) * 6;
                const vy = 150 - rise;
                ctx.globalAlpha = Math.max(0, 1 - rise / 45) * 0.7;
                ctx.beginPath();
                ctx.moveTo(vx, vy + 10);
                ctx.quadraticCurveTo(vx + 5, vy + 3, vx - 3, vy - 5);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }

        ctx.fillStyle = '#1b4332';
        ctx.font = '700 17px system-ui, sans-serif';
        ctx.fillText('01 · Roots absorb', 22, 34);
        ctx.font = '600 13.5px system-ui, sans-serif';
        ctx.fillStyle = '#34584b';
        ctx.fillText('Root hairs', 18, 308);
        ctx.fillText('absorb soil water', 18, 326);
        ctx.restore();

        // Dashed sightlines linking Plant -> Xylem & Leaf -> Cross-section
        ctx.save();
        ctx.strokeStyle = 'rgba(92, 128, 114, 0.65)';
        ctx.setLineDash([4, 5]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(162, 260); ctx.lineTo(312, 224);
        ctx.moveTo(255, 145); ctx.lineTo(542, 118);
        ctx.stroke();
        ctx.restore();

        // === PANEL 2: MAGNIFIED XYLEM VESSEL (310..518) ===
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = selectedStep === 1 ? '#136e9b' : '#b4cdc4';
        ctx.lineWidth = selectedStep === 1 ? 3 : 1.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(310, 48, 208, 440, 14) : ctx.rect(310, 48, 208, 440);
        ctx.fill();
        ctx.stroke();

        // Lignified xylem walls with helical secondary thickenings
        ctx.fillStyle = '#d9f1fa';
        ctx.fillRect(386, 134, 56, 268);
        ctx.fillStyle = '#b2956c';
        ctx.fillRect(370, 134, 16, 268);
        ctx.fillRect(442, 134, 16, 268);

        ctx.strokeStyle = '#8b6e48';
        ctx.lineWidth = 2;
        for (let py = 148; py < 395; py += 26) {
            ctx.beginPath();
            ctx.moveTo(386, py);
            ctx.lineTo(442, py - 10);
            ctx.stroke();
        }

        // Cohesive water column rising under tension
        const stepPx = 42;
        const offsetPx = rate > 0 ? (tpTime * (22 + flowSpeed * 70)) % stepPx : 0;
        const colX = 414;
        const dropletsY = [];
        for (let y = 392 - offsetPx; y >= 146; y -= stepPx) {
            dropletsY.push(y);
        }

        // Hydrogen-bond cohesion bridges between water droplets
        ctx.strokeStyle = 'rgba(19, 110, 155, 0.45)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 2.4;
        for (let i = 0; i < dropletsY.length - 1; i++) {
            ctx.beginPath();
            ctx.moveTo(colX, dropletsY[i]);
            ctx.lineTo(colX, dropletsY[i + 1]);
            ctx.stroke();
        }
        ctx.setLineDash([]);

        // Droplets + adhesion menisci clinging to vessel walls
        dropletsY.forEach((dy) => {
            const dg = ctx.createRadialGradient(colX - 3, dy - 3, 1, colX, dy, 11);
            dg.addColorStop(0, '#e0f7ff');
            dg.addColorStop(0.6, '#38bdf8');
            dg.addColorStop(1, '#0369a1');
            ctx.fillStyle = dg;
            ctx.beginPath();
            ctx.arc(colX, dy, 10.5, 0, Math.PI * 2);
            ctx.fill();

            // Wall adhesion curves
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(386, dy - 6); ctx.quadraticCurveTo(395, dy, 386, dy + 6);
            ctx.moveTo(442, dy - 6); ctx.quadraticCurveTo(433, dy, 442, dy + 6);
            ctx.stroke();
        });

        // Cavitation bubbles if soil is 0% and stomata open
        if (water === 0 && opening > 0) {
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 1.6;
            [220, 290, 340].forEach((cy, idx) => {
                ctx.beginPath();
                ctx.arc(colX + (idx % 2 === 0 ? -10 : 10), cy, 5, 0, Math.PI * 2);
                ctx.stroke();
            });
        }

        // Tension pull arrow
        ctx.strokeStyle = '#136e9b';
        ctx.fillStyle = '#136e9b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(414, 130);
        ctx.lineTo(414, 105);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(414, 98); ctx.lineTo(408, 109); ctx.lineTo(420, 109); ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#1b4332';
        ctx.font = '700 17px system-ui, sans-serif';
        ctx.fillText('02 · Xylem pulls', 328, 80);
        ctx.font = '500 14px system-ui, sans-serif';
        ctx.fillStyle = '#34584b';
        ctx.fillText('Cohesion holds water', 328, 434);
        ctx.fillText('together under tension', 328, 456);
        ctx.restore();

        // === PANEL 3: MAGNIFIED LEAF CROSS-SECTION & STOMATA (540..884) ===
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = selectedStep === 2 ? '#136e9b' : '#b4cdc4';
        ctx.lineWidth = selectedStep === 2 ? 3 : 1.5;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(540, 48, 344, 440, 14) : ctx.rect(540, 48, 344, 440);
        ctx.fill();
        ctx.stroke();

        // Upper epidermis & waxy cuticle
        ctx.fillStyle = '#78ad70';
        ctx.strokeStyle = '#3c7950';
        ctx.lineWidth = 1.5;
        ctx.fillRect(560, 142, 304, 26);
        ctx.strokeRect(560, 142, 304, 26);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(560, 138, 304, 4);

        // Palisade mesophyll cells with chloroplasts
        for (let px = 576; px <= 848; px += 44) {
            ctx.fillStyle = '#8ec27b';
            ctx.strokeStyle = '#4e8a52';
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(px, 174, 34, 48, 8) : ctx.rect(px, 174, 34, 48);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#2d6a3e';
            [184, 198, 211].forEach((cy, ci) => {
                ctx.beginPath();
                ctx.arc(px + 11 + (ci % 2) * 12, cy, 3.2, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        // Spongy mesophyll cells + glistening liquid evaporation film
        const spongy = [
            [600, 260, 27, 20], [656, 254, 22, 20], [780, 256, 27, 20], [842, 260, 20, 20]
        ];
        spongy.forEach(([sx, sy, rx, ry]) => {
            if (water > 5) {
                ctx.strokeStyle = `rgba(56, 189, 248, ${0.25 + (water / 100) * 0.55})`;
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.ellipse(sx, sy, rx + 2, ry + 2, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.fillStyle = '#a6c78b';
            ctx.strokeStyle = '#5e965f';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });

        // Lower epidermis flanking the stomatal pore
        const poreHalf = 11 * opening;
        const leftGuardX = 712 - poreHalf - 16;
        const rightGuardX = 712 + poreHalf + 16;
        ctx.fillStyle = '#78ad70';
        ctx.strokeStyle = '#3c7950';
        ctx.lineWidth = 1.5;
        ctx.fillRect(560, 300, leftGuardX - 560, 22);
        ctx.strokeRect(560, 300, leftGuardX - 560, 22);
        ctx.fillRect(rightGuardX, 300, 864 - rightGuardX, 22);
        ctx.strokeRect(rightGuardX, 300, 864 - rightGuardX, 22);

        // Stomatal pore opening
        if (poreHalf > 0.5) {
            ctx.fillStyle = '#153a30';
            ctx.beginPath();
            ctx.ellipse(712, 311, poreHalf + 1, 11, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Turgid / flaccid bean-shaped guard cells
        [leftGuardX, rightGuardX].forEach((gx, side) => {
            ctx.fillStyle = opening > 0 ? '#3e8d59' : '#658569';
            ctx.strokeStyle = '#1d4d31';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(gx, 311, 18, 12 + opening * 2, side === 0 ? -0.1 * opening : 0.1 * opening, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });

        // Micro-particle physics inside substomatal air cavity & outside air
        leafVapor.forEach((vp) => {
            if (dt > 0) {
                const spd = 0.35 + flowSpeed * 1.4;
                vp.x += vp.vx * spd * dt;
                vp.y += vp.vy * spd * dt;
                if (vp.x < 670 || vp.x > 754) vp.vx *= -1;
                if (!vp.escaped) {
                    if (vp.y < 235) vp.vy = Math.abs(vp.vy);
                    if (vp.y > 296) {
                        if (opening > 0 && Math.abs(vp.x - 712) < poreHalf + 4 && rate > 0) {
                            vp.escaped = true;
                        } else {
                            vp.vy = -Math.abs(vp.vy);
                        }
                    }
                } else if (vp.y > 432) {
                    vp.escaped = false;
                    vp.x = 678 + Math.random() * 68;
                    vp.y = 248;
                }
            }
            ctx.fillStyle = water > 0 ? 'rgba(14, 165, 233, 0.85)' : 'rgba(148, 163, 184, 0.45)';
            ctx.beginPath();
            ctx.arc(vp.x, vp.y, 3.2, 0, Math.PI * 2);
            ctx.fill();
        });

        // Outside ambient humidity vapor particles (more crowded when humidity is high!)
        const activeAmbient = Math.round((h / 100) * ambientAirVapor.length);
        for (let i = 0; i < activeAmbient; i++) {
            const av = ambientAirVapor[i];
            if (dt > 0) {
                av.x += av.vx * dt;
                av.y += av.vy * dt;
                if (av.x < 556 || av.x > 868) av.vx *= -1;
                if (av.y < 335 || av.y > 435) av.vy *= -1;
            }
            ctx.fillStyle = 'rgba(56, 189, 248, 0.48)';
            ctx.beginPath();
            ctx.arc(av.x, av.y, 2.8, 0, Math.PI * 2);
            ctx.fill();
        }

        // Tiny golden CO2 molecules diffusing inward when stomata are open
        if (opening > 0) {
            co2Molecules.forEach((cm, ci) => {
                const cycle = ((tpTime * 0.25 * opening + cm.phase) % 1);
                const cx = 712 + Math.sin(ci * 2.1 + tpTime) * (8 + (1 - cycle) * 45);
                const cy = 420 - cycle * 155;
                ctx.fillStyle = 'rgba(217, 119, 6, 0.82)';
                ctx.beginPath();
                ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        ctx.fillStyle = '#1b4332';
        ctx.font = '700 17px system-ui, sans-serif';
        ctx.fillText('03 · Leaf releases', 562, 80);
        ctx.font = '500 14px system-ui, sans-serif';
        ctx.fillStyle = '#34584b';
        ctx.fillText('Leaf cross-section · magnified', 562, 114);
        ctx.fillText('Guard cells', 564, 354);
        ctx.fillText('Evaporation inside → vapor out (CO₂ in)', 562, 464);
        ctx.restore();

        // Bottom caption strip
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(14, 492, 120, 22, 8);
        else ctx.rect(14, 492, 120, 22);
        ctx.fill();
        ctx.fillStyle = '#1b4332';
        ctx.font = '700 12.5px system-ui, sans-serif';
        ctx.fillText('LIQUID WATER', 24, 507);
        ctx.fillStyle = '#34584b';
        ctx.fillText('INVISIBLE VAPOR IN AIR', 602, 507);
        ctx.restore();
    }

    const tpLoop = window.SimKit?.loop((dt) => {
        if (!tpRunning) return;
        drawTranspiration(Math.min(dt, 0.05));
    }, { el: window.SimKit?.stage(canvas), maxDt: 0.05 });

    let savedFlow = null;
    function render() {
        const { h, water, opening, rate } = getParams();
        root.querySelector('#transpiration-humidity-value').textContent = `${h}%`;
        root.querySelector('#transpiration-soil-value').textContent = `${water}%`;
        root.querySelector('#transpiration-rate').textContent = `Relative flow: ${rate} / 100`;
        root.querySelector('#transpiration-meter').value = rate;

        if (savedFlow) {
            root.querySelector('#transpiration-comparison').textContent = `Saved: ${savedFlow.h}% humidity, ${savedFlow.water}% soil water, ${savedFlow.label} pores → ${savedFlow.rate}/100. Now: ${rate}/100 (${rate - savedFlow.rate > 0 ? '+' : ''}${rate - savedFlow.rate} points).`;
        }
        root.querySelector('#transpiration-feedback').textContent =
            opening === 0 ? 'Stomatal flow stops in this model. The pore is closed.' :
            water === 0 ? 'No soil water is available to sustain the modeled flow.' :
            water <= 20 ? 'Water supply limits flow. Real plants often close stomata during drought.' :
            h >= 70 ? 'Humid air reduces the difference in water vapor concentration between leaf and air.' :
            'Drier air favors vapor loss when soil water and open stomata support the flow.';
        drawTranspiration(0);
    }

    root.querySelector('#transpiration-save')?.addEventListener('click', () => {
        savedFlow = {
            h: Number(humidity.value),
            water: Number(soil.value),
            label: stomata.selectedOptions[0].textContent.toLowerCase(),
            rate: Number(root.querySelector('#transpiration-meter').value)
        };
        render();
    });

    [humidity, soil, stomata].forEach((control) => control.addEventListener('input', render));
    root.querySelectorAll('[data-transpiration-preset]').forEach((button) => {
        button.addEventListener('click', () => {
            if (button.dataset.transpirationPreset === 'reset') {
                savedFlow = null;
                root.querySelector('#transpiration-comparison').textContent = 'Save a baseline, change one condition, then explain the difference.';
                selectStep(0);
            }
            humidity.value = button.dataset.transpirationPreset === 'humid' ? '90' : '40';
            soil.value = button.dataset.transpirationPreset === 'drought' ? '10' : '80';
            stomata.value = button.dataset.transpirationPreset === 'drought' ? '0.35' : '1';
            render();
        });
    });

    const motionBtn = root.querySelector('#transpiration-motion');
    motionBtn?.addEventListener('click', (event) => {
        tpRunning = !tpRunning;
        event.currentTarget.setAttribute('aria-pressed', String(!tpRunning));
        event.currentTarget.textContent = tpRunning ? 'Pause flow animation' : 'Resume flow animation';
        if (tpRunning) tpLoop?.resume();
        else tpLoop?.pause();
    });

    if (!tpRunning && motionBtn) {
        motionBtn.setAttribute('aria-pressed', 'true');
        motionBtn.textContent = 'Resume flow animation';
        tpLoop?.pause();
    }

    selectStep(0);
    render();
}

export { initTranspirationExplorer };
