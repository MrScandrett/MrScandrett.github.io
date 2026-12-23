/* ============================================================================
   TWO ENGINES & FOLLOW ONE DROP JOURNEY SIMULATOR (#sun)
   ============================================================================ */

function initDropJourney() {
    const startSelect = document.getElementById('journey-start-select');
    const stepBtn = document.getElementById('journey-step-btn');
    const autoBtn = document.getElementById('journey-auto-btn');
    const resetBtn = document.getElementById('journey-reset-btn');
    const currentPill = document.getElementById('journey-current-pill');
    const reflection = document.getElementById('journey-reflection');
    const trail = document.getElementById('journey-trail');
    const jCanvas = document.getElementById('journey-canvas');
    if (!startSelect || !stepBtn || !trail) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const POOL_NAMES = {
        ocean: 'Ocean',
        atmosphere: 'Atmosphere',
        glacier: 'Glacier & Snowpack',
        river: 'River & Lake',
        soil: 'Soil Moisture',
        plant: 'Living Plant',
        groundwater: 'Groundwater Aquifer'
    };

    const POOL_STATES = {
        ocean: 'Liquid saltwater',
        atmosphere: 'Vapor & cloud droplets',
        glacier: 'Solid snow & ice',
        river: 'Liquid freshwater',
        soil: 'Capillary soil water',
        plant: 'Sap in roots & leaves',
        groundwater: 'Deep aquifer water'
    };

    const POOL_POS = {
        ocean: { x: 0.14, y: 0.68 },
        atmosphere: { x: 0.48, y: 0.19 },
        glacier: { x: 0.86, y: 0.31 },
        river: { x: 0.67, y: 0.56 },
        soil: { x: 0.44, y: 0.72 },
        plant: { x: 0.38, y: 0.54 },
        groundwater: { x: 0.62, y: 0.87 }
    };

    const TRANSITIONS = {
        ocean: [
            { to: 'atmosphere', process: 'Evaporation', driver: '☀️ Solar heat', weight: 0.65, days: 1100, mode: 'vapor' },
            { to: 'ocean', process: 'Circulates in ocean currents', driver: '☀️ Wind & currents', weight: 0.35, days: 365 * 400, mode: 'loop' }
        ],
        atmosphere: [
            { to: 'ocean', process: 'Precipitation over sea', driver: '⬇️ Gravity', weight: 0.45, days: 9, mode: 'rain' },
            { to: 'river', process: 'Rain onto streams/lakes', driver: '⬇️ Gravity', weight: 0.25, days: 9, mode: 'rain' },
            { to: 'soil', process: 'Rain soaking topsoil', driver: '⬇️ Gravity', weight: 0.18, days: 9, mode: 'rain' },
            { to: 'glacier', process: 'Snowfall on high peaks', driver: '⬇️ Gravity', weight: 0.12, days: 10, mode: 'snow' }
        ],
        glacier: [
            { to: 'river', process: 'Spring snowmelt runoff', driver: '☀️ Melt + ⬇️ Gravity', weight: 0.72, days: 365 * 45, mode: 'water' },
            { to: 'atmosphere', process: 'Sublimation into dry air', driver: '☀️ Solar energy', weight: 0.28, days: 365 * 18, mode: 'vapor' }
        ],
        river: [
            { to: 'ocean', process: 'Streamflow to coast', driver: '⬇️ Gravity', weight: 0.55, days: 14, mode: 'water' },
            { to: 'atmosphere', process: 'Surface evaporation', driver: '☀️ Solar energy', weight: 0.25, days: 10, mode: 'vapor' },
            { to: 'soil', process: 'Riverbank seepage', driver: '⬇️ Gravity', weight: 0.20, days: 16, mode: 'seep' }
        ],
        soil: [
            { to: 'plant', process: 'Root absorption', driver: '🌱 Osmosis & xylem pull', weight: 0.36, days: 22, mode: 'capillary' },
            { to: 'groundwater', process: 'Deep percolation', driver: '⬇️ Gravity', weight: 0.34, days: 90, mode: 'seep' },
            { to: 'atmosphere', process: 'Soil evaporation', driver: '☀️ Solar energy', weight: 0.30, days: 14, mode: 'vapor' }
        ],
        plant: [
            { to: 'atmosphere', process: 'Transpiration through stomata', driver: '☀️ Solar energy', weight: 1.0, days: 2, mode: 'vapor' }
        ],
        groundwater: [
            { to: 'river', process: 'Spring discharge to stream', driver: '⬇️ Gravity & pressure', weight: 0.45, days: 365 * 160, mode: 'water' },
            { to: 'ocean', process: 'Submarine coastal discharge', driver: '⬇️ Gravity', weight: 0.30, days: 365 * 450, mode: 'seep' },
            { to: 'groundwater', process: 'Stored slowly in aquifer', driver: '⬇️ Deep rock pores', weight: 0.25, days: 365 * 850, mode: 'loop' }
        ]
    };

    let currentPool = startSelect.value;
    let steps = [];
    let elapsedDays = 0;
    let jW = 680;
    let jH = 290;
    let jTime = 0;
    let activeAnim = null;
    let autoTimer = null;
    let arrivalSplash = null;

    function formatElapsed(days) {
        if (days <= 0) return '0 days';
        if (days < 60) return `${Math.round(days)} days`;
        if (days < 365) return `${Math.round(days / 30)} months`;
        return `${Math.round(days / 365).toLocaleString()} yrs`;
    }

    function pickTransition(pool) {
        const list = TRANSITIONS[pool] || TRANSITIONS.ocean;
        const total = list.reduce((sum, item) => sum + item.weight, 0);
        let r = Math.random() * total;
        for (const item of list) {
            r -= item.weight;
            if (r <= 0) return item;
        }
        return list[0];
    }

    function renderJourney() {
        const label = POOL_NAMES[currentPool] || currentPool;
        if (currentPill) currentPill.textContent = `Step ${steps.length} · In ${label} (${formatElapsed(elapsedDays)})`;

        trail.replaceChildren();
        if (!steps.length) {
            const li = document.createElement('li');
            li.className = 'wc-journey-chip';
            li.innerHTML = `<strong>Start:</strong> Drop begins in <strong>${label}</strong>`;
            trail.appendChild(li);
            if (reflection) reflection.textContent = 'Click "Next Step" to trace a probabilistic path driven by solar energy and gravity.';
            return;
        }

        steps.forEach((step, idx) => {
            const li = document.createElement('li');
            li.className = 'wc-journey-chip';
            li.innerHTML = `<strong>${idx + 1}.</strong> ${POOL_NAMES[step.from]} → <em>${step.process}</em> (${step.driver}) → <strong>${POOL_NAMES[step.to]}</strong>`;
            trail.appendChild(li);
        });

        const visited = new Set([steps[0].from, ...steps.map((s) => s.to)]);
        if (reflection) {
            reflection.textContent = `After ${steps.length} step${steps.length === 1 ? '' : 's'} (~${formatElapsed(elapsedDays)} simulated), this drop visited ${visited.size} unique pool${visited.size === 1 ? '' : 's'} — proving real water cycles through branching shortcuts rather than one fixed circle.`;
        }
    }

    function bezierCurvePoint(p0, p1, mode, t) {
        const isSelf = Math.hypot(p1.x - p0.x, p1.y - p0.y) < 0.02;
        if (isSelf) {
            const angle = t * Math.PI * 2;
            return { x: p0.x + Math.cos(angle) * 0.045, y: p0.y + Math.sin(angle) * 0.055 };
        }
        const mx = (p0.x + p1.x) * 0.5;
        let my = (p0.y + p1.y) * 0.5;
        if (mode === 'vapor') my -= 0.14;
        else if (mode === 'rain' || mode === 'snow') my -= 0.04;
        else if (mode === 'seep') my += 0.08;
        else my -= 0.07;

        const inv = 1 - t;
        return {
            x: inv * inv * p0.x + 2 * inv * t * mx + t * t * p1.x,
            y: inv * inv * p0.y + 2 * inv * t * my + t * t * p1.y
        };
    }

    function advanceOne(instant = false) {
        const choice = pickTransition(currentPool);
        const fromPool = currentPool;
        steps.push({ from: fromPool, to: choice.to, process: choice.process, driver: choice.driver, mode: choice.mode });
        elapsedDays += choice.days;
        currentPool = choice.to;

        if (!prefersReduced && !instant && jCanvas) {
            activeAnim = {
                from: fromPool,
                to: choice.to,
                mode: choice.mode,
                process: choice.process,
                progress: 0,
                duration: 0.92
            };
        } else {
            activeAnim = null;
        }
        renderJourney();
        drawJourneyScene();
    }

    function stopAuto() {
        if (autoTimer) {
            window.clearTimeout(autoTimer);
            autoTimer = null;
        }
        if (autoBtn) autoBtn.textContent = 'Auto 8-Step Trip';
    }

    function resetJourney() {
        stopAuto();
        currentPool = startSelect.value;
        steps = [];
        elapsedDays = 0;
        activeAnim = null;
        arrivalSplash = null;
        renderJourney();
        drawJourneyScene();
    }

    let jReady = false;
    const jHelper = jCanvas ? window.SimKit?.canvas2d(jCanvas, {
        box: jCanvas.parentElement,
        onResize: (_, w, h) => {
            jW = w;
            jH = h;
            if (jReady) drawJourneyScene();
        }
    }) : null;
    const jCtx = jHelper?.ctx || jCanvas?.getContext('2d');
    jReady = true;

    function drawJourneyScene() {
        if (!jCtx) return;
        const w = jW;
        const h = jH;
        jCtx.clearRect(0, 0, w, h);

        // Sky
        const sky = jCtx.createLinearGradient(0, 0, 0, h * 0.72);
        sky.addColorStop(0, '#3e9ad6');
        sky.addColorStop(1, '#d7f1fe');
        jCtx.fillStyle = sky;
        jCtx.fillRect(0, 0, w, h);

        // Sun glow
        const sunGrad = jCtx.createRadialGradient(0.14 * w, 0.16 * h, 4, 0.14 * w, 0.16 * h, 46);
        sunGrad.addColorStop(0, '#fff7cc');
        sunGrad.addColorStop(0.4, 'rgba(255, 224, 102, 0.75)');
        sunGrad.addColorStop(1, 'rgba(255, 224, 102, 0)');
        jCtx.fillStyle = sunGrad;
        jCtx.beginPath();
        jCtx.arc(0.14 * w, 0.16 * h, 46, 0, Math.PI * 2);
        jCtx.fill();

        // Distant ridges
        jCtx.fillStyle = 'rgba(104, 146, 170, 0.35)';
        jCtx.beginPath();
        jCtx.moveTo(0.28 * w, 0.68 * h);
        jCtx.lineTo(0.62 * w, 0.42 * h);
        jCtx.lineTo(0.84 * w, 0.25 * h);
        jCtx.lineTo(w, 0.36 * h);
        jCtx.lineTo(w, 0.72 * h);
        jCtx.closePath();
        jCtx.fill();

        // Land & mountain mass
        jCtx.fillStyle = '#8b7359';
        jCtx.beginPath();
        jCtx.moveTo(0.27 * w, h);
        jCtx.lineTo(0.27 * w, 0.65 * h);
        jCtx.quadraticCurveTo(0.50 * w, 0.60 * h, 0.66 * w, 0.55 * h);
        jCtx.lineTo(0.86 * w, 0.24 * h);
        jCtx.lineTo(w, 0.38 * h);
        jCtx.lineTo(w, h);
        jCtx.closePath();
        jCtx.fill();

        // Alpine glacier cap
        jCtx.fillStyle = '#f2f9fe';
        jCtx.beginPath();
        jCtx.moveTo(0.75 * w, 0.39 * h);
        jCtx.lineTo(0.86 * w, 0.24 * h);
        jCtx.lineTo(0.97 * w, 0.35 * h);
        jCtx.quadraticCurveTo(0.86 * w, 0.42 * h, 0.75 * w, 0.39 * h);
        jCtx.fill();

        // Green plain & soil layer
        jCtx.strokeStyle = '#3d8b47';
        jCtx.lineWidth = 6;
        jCtx.beginPath();
        jCtx.moveTo(0.27 * w, 0.65 * h);
        jCtx.quadraticCurveTo(0.50 * w, 0.60 * h, 0.66 * w, 0.55 * h);
        jCtx.stroke();

        jCtx.fillStyle = '#a88a63';
        jCtx.fillRect(0.27 * w, 0.69 * h, 0.73 * w, 0.31 * h);

        // Deep Aquifer
        const aqGrad = jCtx.createLinearGradient(0, 0.82 * h, 0, 0.96 * h);
        aqGrad.addColorStop(0, 'rgba(56, 168, 238, 0.82)');
        aqGrad.addColorStop(1, 'rgba(15, 76, 129, 0.94)');
        jCtx.fillStyle = aqGrad;
        jCtx.beginPath();
        jCtx.moveTo(0.27 * w, 0.78 * h);
        jCtx.quadraticCurveTo(0.60 * w, 0.80 * h, 0.94 * w, 0.78 * h);
        jCtx.lineTo(0.94 * w, 0.95 * h);
        jCtx.lineTo(0.27 * w, 0.95 * h);
        jCtx.closePath();
        jCtx.fill();

        // River & Lake (connects seamlessly into ocean edge)
        jCtx.strokeStyle = '#2d9cf2';
        jCtx.lineWidth = 5;
        jCtx.lineCap = 'round';
        jCtx.beginPath();
        jCtx.moveTo(0.79 * w, 0.38 * h);
        jCtx.quadraticCurveTo(0.71 * w, 0.51 * h, 0.66 * w, 0.56 * h);
        jCtx.quadraticCurveTo(0.48 * w, 0.62 * h, 0.25 * w, 0.65 * h);
        jCtx.stroke();

        // Ocean
        const ocGrad = jCtx.createLinearGradient(0, 0.63 * h, 0, h);
        ocGrad.addColorStop(0, '#38b6de');
        ocGrad.addColorStop(1, '#0d4c73');
        jCtx.fillStyle = ocGrad;
        jCtx.beginPath();
        jCtx.moveTo(0, h);
        jCtx.lineTo(0, 0.64 * h);
        for (let px = 0; px <= 0.28 * w; px += 10) {
            jCtx.lineTo(px, 0.64 * h + Math.sin(px * 0.05 + jTime * 2.2) * 2.2);
        }
        jCtx.lineTo(0.28 * w, h);
        jCtx.closePath();
        jCtx.fill();

        // Living Plant
        const pxPlant = POOL_POS.plant.x * w;
        const pyPlant = POOL_POS.plant.y * h + 22;
        jCtx.fillStyle = '#5c4028';
        jCtx.fillRect(pxPlant - 3, pyPlant - 24, 6, 24);
        jCtx.fillStyle = '#2c8a4b';
        jCtx.beginPath();
        jCtx.ellipse(pxPlant, pyPlant - 32, 16, 18, 0, 0, Math.PI * 2);
        jCtx.fill();
        jCtx.fillStyle = '#47ab68';
        jCtx.beginPath();
        jCtx.ellipse(pxPlant - 4, pyPlant - 36, 10, 11, 0, 0, Math.PI * 2);
        jCtx.fill();

        // Volumetric Cloud in Atmosphere
        if (window.CloudEngine?.renderCloudCluster) {
            window.CloudEngine.renderCloudCluster(jCtx, POOL_POS.atmosphere.x * w, POOL_POS.atmosphere.y * h, 145, 50, {
                darkBase: true,
                opacity: 0.92,
                time: jTime
            });
        } else {
            jCtx.fillStyle = '#ffffff';
            jCtx.beginPath();
            jCtx.ellipse(POOL_POS.atmosphere.x * w, POOL_POS.atmosphere.y * h, 52, 20, 0, 0, Math.PI * 2);
            jCtx.fill();
        }

        // Persistent branching pathway ribbons for visited hops
        steps.forEach((step, idx) => {
            const isActiveHop = activeAnim && idx === steps.length - 1;
            const p0 = POOL_POS[step.from];
            const p1 = POOL_POS[step.to];
            const ageFade = Math.max(0.24, 1 - (steps.length - 1 - idx) * 0.11);
            jCtx.save();
            jCtx.strokeStyle = `rgba(246, 201, 76, ${ageFade * 0.72})`;
            jCtx.lineWidth = isActiveHop ? 2.6 : 1.8;
            jCtx.setLineDash([5, 4]);
            jCtx.beginPath();
            const maxT = isActiveHop ? activeAnim.progress : 1;
            for (let k = 0; k <= 18; k++) {
                const pt = bezierCurvePoint(p0, p1, step.mode, (k / 18) * maxT);
                if (k === 0) jCtx.moveTo(pt.x * w, pt.y * h);
                else jCtx.lineTo(pt.x * w, pt.y * h);
            }
            jCtx.stroke();
            jCtx.restore();
        });

        // Pool anchor nodes & subtle labels
        Object.entries(POOL_POS).forEach(([id, pos]) => {
            const x = pos.x * w;
            const y = pos.y * h;
            const isCurrent = !activeAnim && currentPool === id;
            jCtx.fillStyle = isCurrent ? 'rgba(246, 201, 76, 0.92)' : 'rgba(255, 255, 255, 0.85)';
            jCtx.strokeStyle = isCurrent ? '#082c42' : 'rgba(15, 53, 72, 0.45)';
            jCtx.lineWidth = isCurrent ? 2 : 1.2;
            jCtx.beginPath();
            jCtx.arc(x, y, isCurrent ? 7 : 4.5, 0, Math.PI * 2);
            jCtx.fill();
            jCtx.stroke();

            jCtx.font = '700 10.5px system-ui, sans-serif';
            const lbl = POOL_NAMES[id].split(' & ')[0];
            jCtx.lineWidth = 3;
            jCtx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            jCtx.strokeText(lbl, x + 9, y + 3.5);
            jCtx.fillStyle = '#082c42';
            jCtx.fillText(lbl, x + 9, y + 3.5);
        });

        // Animated active drop with state-specific visual rendering
        const targetPos = activeAnim
            ? bezierCurvePoint(POOL_POS[activeAnim.from], POOL_POS[activeAnim.to], activeAnim.mode, activeAnim.progress)
            : POOL_POS[currentPool];
        const dx = targetPos.x * w;
        const dy = targetPos.y * h;

        jCtx.save();
        const halo = jCtx.createRadialGradient(dx, dy, 2, dx, dy, 18);
        halo.addColorStop(0, 'rgba(246, 201, 76, 0.65)');
        halo.addColorStop(1, 'rgba(246, 201, 76, 0)');
        jCtx.fillStyle = halo;
        jCtx.beginPath();
        jCtx.arc(dx, dy, 18, 0, Math.PI * 2);
        jCtx.fill();

        if (activeAnim?.mode === 'vapor') {
            jCtx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            jCtx.strokeStyle = '#d97706';
        } else if (activeAnim?.mode === 'snow' || currentPool === 'glacier') {
            jCtx.fillStyle = '#e0f2fe';
            jCtx.strokeStyle = '#0369a1';
        } else {
            jCtx.fillStyle = '#f6c94c';
            jCtx.strokeStyle = '#082c42';
        }
        jCtx.lineWidth = 2.2;
        jCtx.beginPath();
        jCtx.arc(dx, dy, 7.5, 0, Math.PI * 2);
        jCtx.fill();
        jCtx.stroke();
        jCtx.restore();

        // Arrival splash ring
        if (arrivalSplash) {
            const k = arrivalSplash.age / 0.45;
            jCtx.strokeStyle = `rgba(246, 201, 76, ${1 - k})`;
            jCtx.lineWidth = 2;
            jCtx.beginPath();
            jCtx.ellipse(arrivalSplash.x * w, arrivalSplash.y * h, 6 + k * 18, 3 + k * 8, 0, 0, Math.PI * 2);
            jCtx.stroke();
        }

        // HUD status bar
        jCtx.save();
        jCtx.fillStyle = 'rgba(8, 34, 52, 0.84)';
        jCtx.beginPath();
        if (jCtx.roundRect) jCtx.roundRect(10, 10, Math.min(w - 20, 395), 24, 12);
        else jCtx.rect(10, 10, Math.min(w - 20, 395), 24);
        jCtx.fill();
        jCtx.fillStyle = '#f8fafc';
        jCtx.font = '700 11px system-ui, sans-serif';
        const hudLabel = activeAnim
            ? `${activeAnim.process} → ${POOL_NAMES[activeAnim.to]}`
            : `In ${POOL_NAMES[currentPool]} · ${POOL_STATES[currentPool]} · ${formatElapsed(elapsedDays)}`;
        jCtx.fillText(hudLabel, 20, 26);
        jCtx.restore();
    }

    if (jCanvas) {
        window.SimKit?.loop((dt) => {
            const safeDt = Math.min(dt, 0.05);
            jTime += safeDt;
            if (activeAnim) {
                activeAnim.progress += safeDt / activeAnim.duration;
                if (activeAnim.progress >= 1) {
                    arrivalSplash = { x: POOL_POS[activeAnim.to].x, y: POOL_POS[activeAnim.to].y, age: 0 };
                    activeAnim = null;
                }
            }
            if (arrivalSplash) {
                arrivalSplash.age += safeDt;
                if (arrivalSplash.age >= 0.45) arrivalSplash = null;
            }
            drawJourneyScene();
        }, { el: window.SimKit?.stage(jCanvas), maxDt: 0.05 });
    }

    stepBtn.addEventListener('click', () => {
        stopAuto();
        advanceOne(false);
    });
    autoBtn?.addEventListener('click', () => {
        resetJourney();
        if (prefersReduced) {
            for (let i = 0; i < 8; i++) advanceOne(true);
            return;
        }
        let remaining = 8;
        autoBtn.textContent = 'Running trip…';
        function tickTrip() {
            if (remaining <= 0) {
                stopAuto();
                return;
            }
            advanceOne(false);
            remaining -= 1;
            if (remaining > 0) {
                autoTimer = window.setTimeout(tickTrip, 980);
            } else {
                stopAuto();
            }
        }
        tickTrip();
    });
    resetBtn?.addEventListener('click', resetJourney);
    startSelect.addEventListener('change', resetJourney);
    renderJourney();
    drawJourneyScene();
}

export { initDropJourney };
