/* ============================================================================
   WATER-CYCLE WEATHER LAB (Canvas 2D + LiquidEngine + CloudEngine)
   ============================================================================ */

function initSimulation() {
    const canvas = document.getElementById('simulation-canvas');
    const diagramStage = document.getElementById('wc-diagram-stage');
    const particleStage = document.getElementById('wc-particle-stage');
    if (!canvas || !diagramStage) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = {
        sun: 65,
        temperature: 24,
        humidity: 55,
        season: 'Summer',
        playing: !prefersReduced,
        trackDrop: true,
        mode: 'diagram'
    };

    const el = {
        sun: document.getElementById('sun-strength-slider'),
        temp: document.getElementById('temperature-slider'),
        humidity: document.getElementById('humidity-slider'),
        season: document.getElementById('season-selector'),
        sunValue: document.getElementById('sun-strength-value'),
        tempValue: document.getElementById('temperature-value'),
        humidityValue: document.getElementById('humidity-value'),
        toggle: document.getElementById('animate-btn'),
        trackBtn: document.getElementById('wc-track-drop'),
        reset: document.getElementById('reset-btn'),
        atmosphere: document.getElementById('metric-atmosphere'),
        dewpoint: document.getElementById('metric-dewpoint'),
        oceans: document.getElementById('metric-oceans'),
        underground: document.getElementById('metric-underground'),
        explanation: document.getElementById('weather-explanation'),
        comparison: document.getElementById('weather-comparison'),
        btnDiagram: document.getElementById('wc-mode-diagram'),
        btnParticle: document.getElementById('wc-mode-particle'),
        particleBadge: document.getElementById('wc-particle-badge')
    };

    const PRESETS = {
        dry: { sun: 80, temperature: 30, humidity: 25, season: 'Summer' },
        humid: { sun: 80, temperature: 30, humidity: 90, season: 'Summer' },
        storm: { sun: 35, temperature: 14, humidity: 92, season: 'Fall' },
        cold: { sun: 25, temperature: -5, humidity: 70, season: 'Winter' }
    };
    const presetButtons = Array.from(document.querySelectorAll('.wc-scenarios [data-weather]'));

    let simW = 760;
    let simH = 420;
    let simTime = 0;
    let saved = null;
    let wcCloudSim = null;
    let particleStageVisible = false;
    let stormFlash = 0;
    let lightningTimer = 3.5;

    const liquidLake = window.LiquidEngine?.createSurface({
        material: 'water',
        width: 260,
        restY: 0,
        columns: 52,
        maxColumns: 64
    });

    const precipDrops = Array.from({ length: 120 }, (_, i) => ({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 1,
        depth: 0.5 + (i % 3) * 0.25,
        snow: false,
        sleet: false,
        phase: Math.random() * Math.PI * 2
    }));

    const splashes = Array.from({ length: 32 }, () => ({
        active: false,
        x: 0,
        y: 0,
        age: 0,
        life: 0.38,
        maxR: 9
    }));

    const fallLeaves = Array.from({ length: 10 }, (_, i) => ({
        xFrac: 0.39 + (i * 0.017) % 0.18,
        phase: i * 1.1,
        speed: 14 + (i % 4) * 4,
        hue: i % 2 === 0 ? '#d97706' : '#c2410c'
    }));

    // Deterministic seeded pebbles & sediment grains for zero-flicker subsurface geology
    const sedimentGrains = Array.from({ length: 85 }, (_, i) => {
        const s1 = Math.sin(i * 12.9898) * 43758.5453;
        const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
        const s3 = Math.sin(i * 39.425 + 4.1) * 43758.5453;
        return {
            u: 0.33 + (s1 - Math.floor(s1)) * 0.65,
            v: 0.725 + (s2 - Math.floor(s2)) * 0.23,
            r: 1.1 + (s3 - Math.floor(s3)) * 2.2,
            tone: i % 3 === 0 ? 'rgba(92, 72, 50, 0.35)' : i % 3 === 1 ? 'rgba(225, 205, 175, 0.35)' : 'rgba(65, 52, 38, 0.25)'
        };
    });

    const seepageDrops = Array.from({ length: 24 }, (_, i) => ({
        u: 0.38 + ((i * 0.137) % 0.38),
        progress: (i * 0.23) % 1,
        speed: 0.28 + (i % 4) * 0.06
    }));

    function makeMolecule(index) {
        const phases = ['evaporate', 'cloud', 'precipitate', 'runoff', 'infiltrate', 'transpire'];
        const startPhase = index === 0 ? 'evaporate' : phases[index % phases.length];
        return {
            index,
            phase: startPhase,
            t: (index * 0.13) % 1,
            lane: 0.18 + ((index * 0.37) % 0.72),
            x: 100,
            y: 250,
            tag: 'Evaporating',
            trail: []
        };
    }

    const molecules = Array.from({ length: 24 }, (_, idx) => makeMolecule(idx));

    function lerpRGB(c1, c2, t) {
        const k = Math.max(0, Math.min(1, t));
        return `rgb(${Math.round(c1[0] + (c2[0] - c1[0]) * k)}, ${Math.round(c1[1] + (c2[1] - c1[1]) * k)}, ${Math.round(c1[2] + (c2[2] - c1[2]) * k)})`;
    }

    function computeAtmosphere() {
        const T = state.temperature;
        const RH = Math.max(1, state.humidity);
        const a = 17.625;
        const b = 243.04;
        const gamma = Math.log(RH / 100) + (a * T) / (b + T);
        const dewC = state.humidity <= 0 ? -40 : Math.round(((b * gamma) / (a - gamma)) * 10) / 10;
        const spreadC = Math.max(0, T - dewC);
        const lclMeters = Math.max(120, Math.round(125 * spreadC));
        const tendency = Math.round((0.25 + state.sun / 133) * (T + 15) / 55 * (1 - state.humidity / 100) * 100);
        const precipRate = state.humidity < 65 ? 0 : (state.humidity - 65) / 35;
        const precipKind = state.humidity < 65 ? 'none' : T <= 0 ? 'snow' : T <= 2 ? 'sleet' : 'rain';
        return { T, RH, dewC, spreadC, lclMeters, tendency, precipRate, precipKind };
    }

    function syncPresetHighlight() {
        presetButtons.forEach((btn) => {
            const p = PRESETS[btn.dataset.weather];
            const match = p &&
                p.sun === state.sun &&
                p.temperature === state.temperature &&
                p.humidity === state.humidity &&
                p.season === state.season;
            btn.classList.toggle('is-active', Boolean(match));
            btn.setAttribute('aria-pressed', String(Boolean(match)));
        });
    }

    function buildExplanation(atmo) {
        if (atmo.T <= 0 && atmo.precipRate > 0) {
            return 'Below 0°C, moisture condensing in cold clouds falls as snow instead of rain, and the lake surface freezes. Low temperatures keep evaporation very slow.';
        }
        if (atmo.T <= 0) {
            return 'Freezing air holds very little water vapor and caps evaporation near the frozen lake surface. With strong sun and dry air, ice can still lose a trickle of vapor by sublimation.';
        }
        if (state.humidity >= 85) {
            return `At ${state.humidity}% relative humidity, the air is nearly saturated and the dew point (${atmo.dewC}°C) sits close to air temperature — forming low clouds around ${atmo.lclMeters.toLocaleString()} m while slowing net evaporation.`;
        }
        if (state.humidity <= 35 && state.sun >= 60) {
            return `Warm, dry air (${state.humidity}% humidity) and strong sunlight (${state.sun}%) create a steep moisture gradient, driving rapid evaporation and transpiration while keeping cloud bases high (~${atmo.lclMeters.toLocaleString()} m).`;
        }
        if (state.sun <= 25) {
            return `Weak solar energy (${state.sun}%) slows heating at the ocean and leaves, reducing evaporation even when air is fairly dry. Clouds form near ${atmo.lclMeters.toLocaleString()} m if air rises and cools.`;
        }
        return `Under moderate conditions, solar heating lifts vapor from the ocean and forest until rising air cools to ${atmo.dewC}°C (cloud base ~${atmo.lclMeters.toLocaleString()} m). Keep sun and temperature fixed and change humidity alone to compare.`;
    }

    function updateReadouts() {
        const atmo = computeAtmosphere();
        if (el.sunValue) el.sunValue.textContent = state.sun;
        if (el.tempValue) el.tempValue.textContent = state.temperature;
        if (el.humidityValue) el.humidityValue.textContent = state.humidity;

        if (el.atmosphere) {
            el.atmosphere.textContent = `${atmo.tendency < 20 ? 'Low' : atmo.tendency < 50 ? 'Moderate' : 'High'} · ${atmo.tendency}/100`;
        }
        if (el.dewpoint) {
            el.dewpoint.textContent = `Dew ${atmo.dewC}°C · Base ~${atmo.lclMeters.toLocaleString()} m`;
        }
        if (el.oceans) {
            el.oceans.textContent = state.humidity >= 90 ? 'Nearly saturated' : state.humidity >= 60 ? 'Humid air' : 'Drier air';
        }
        if (el.underground) {
            if (atmo.precipKind === 'snow') el.underground.textContent = 'Snowfall (frozen)';
            else if (atmo.precipKind === 'sleet') el.underground.textContent = 'Wintry mix / sleet';
            else if (atmo.precipRate > 0.55) el.underground.textContent = 'Heavy rain showers';
            else if (atmo.precipRate > 0) el.underground.textContent = 'Light rain showers';
            else if (atmo.T <= 0) el.underground.textContent = 'Freezing · light ice';
            else if (state.humidity >= 48) el.underground.textContent = 'Fair-weather cumulus';
            else el.underground.textContent = 'Mostly clear sky';
        }
        if (el.explanation) {
            el.explanation.textContent = buildExplanation(atmo);
        }
        document.getElementById('wc-current-meter').value = atmo.tendency;
        document.getElementById('wc-current-score').textContent = atmo.tendency + '/100';
        const baselineMeter = document.getElementById('wc-baseline-meter');
        baselineMeter.hidden = !saved;
        baselineMeter.value = saved?.index ?? 0;
        document.getElementById('wc-baseline-score').textContent = saved ? saved.index + '/100' : 'Unsaved';
        if (saved && el.comparison) {
            const variables = { sun: 'sunlight', temperature: 'temperature', humidity: 'humidity', season: 'season' };
            const changed = Object.keys(variables).filter(key => state[key] !== saved[key]);
            let guidance = 'Change one condition to test its effect.';
            if (changed.length === 1) guidance = 'You isolated ' + variables[changed[0]] + '.';
            if (changed.length > 1) guidance = 'You changed ' + changed.map(key => variables[key]).join(', ') + '. Restore all but one to isolate its effect.';
            const change = atmo.tendency - saved.index;
            el.comparison.textContent = `Baseline: ${saved.season}, ${saved.sun}% sun, ${saved.temperature}°C, ${saved.humidity}% humidity → ${saved.index}/100. Current tendency is ${change === 0 ? 'unchanged' : `${Math.abs(change)} points ${change > 0 ? 'higher' : 'lower'}`}. ${guidance}`;
        }
        syncPresetHighlight();
    }

    function syncCloudSim() {
        const atmo = computeAtmosphere();
        if (el.particleBadge) {
            const precipLabel = atmo.precipKind === 'none' ? 'Dry air (no rain)' : atmo.precipKind === 'snow' ? 'Snowfall active' : atmo.precipKind === 'sleet' ? 'Wintry mix active' : 'Rainfall active';
            el.particleBadge.textContent = `LCL ~${atmo.lclMeters.toLocaleString()} m (${Math.round(atmo.lclMeters * 3.28084).toLocaleString()} ft) · ${precipLabel} · Click/drag sky or ocean to launch a thermal updraft.`;
        }
        if (!wcCloudSim) return;
        const tempF = Math.round(state.temperature * 1.8 + 32);
        const dewF = Math.round(atmo.dewC * 1.8 + 32);
        wcCloudSim.setThermodynamics({ tempF, dewPointF: dewF });
        wcCloudSim.setTurbulence(0.35 + (state.sun / 100) * 0.95);
        wcCloudSim.setAtmosphere?.({
            sunStrength: state.sun / 100,
            humidity: state.humidity,
            precipRate: atmo.precipRate,
            precipKind: atmo.precipKind,
            evapScale: 0.35 + (atmo.tendency / 100) * 1.4,
            season: state.season
        });
    }

    let diagramReady = false;
    const canvasHelper = window.SimKit?.canvas2d(canvas, {
        box: diagramStage,
        onResize: (_, w, h) => {
            simW = w;
            simH = h;
            liquidLake?.configure(w * 0.34, 0, 52);
            if (diagramReady && state.mode === 'diagram') renderDiagram();
        }
    });
    const ctx = canvasHelper?.ctx || canvas.getContext('2d');
    diagramReady = true;

    // Interactive ocean ripples when clicking/dragging on the water surface
    let pointerDown = false;
    function triggerOceanRipple(clientX, clientY) {
        if (!liquidLake) return;
        const rect = canvas.getBoundingClientRect();
        const px = clientX - rect.left;
        const py = clientY - rect.top;
        if (px <= simW * 0.35 && py >= simH * 0.56) {
            liquidLake.impulse(px, -16, 22);
        }
    }
    canvas.addEventListener('pointerdown', (e) => {
        pointerDown = true;
        triggerOceanRipple(e.clientX, e.clientY);
    });
    canvas.addEventListener('pointermove', (e) => {
        if (pointerDown) triggerOceanRipple(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', () => { pointerDown = false; });

    function terrainY(x, w, h) {
        const u = x / w;
        if (u <= 0.32) return 0.70 * h;
        if (u <= 0.62) {
            const k = (u - 0.32) / 0.30;
            return (0.69 - Math.sin(k * Math.PI) * 0.032) * h;
        }
        if (u <= 0.80) {
            const k = (u - 0.62) / 0.18;
            return (0.68 - Math.pow(k, 1.25) * 0.38) * h;
        }
        const k = (u - 0.80) / 0.20;
        return (0.30 + k * 0.25) * h;
    }

    function riverPoint(t, w, h) {
        const x = (0.79 - t * 0.47) * w;
        const baseY = terrainY(x, w, h);
        return { x, y: baseY + Math.sin(t * Math.PI * 2.5) * 2.6 };
    }

    function spawnSplash(x, y, maxR = 8) {
        for (let i = 0; i < splashes.length; i++) {
            const s = splashes[i];
            if (!s.active) {
                s.active = true;
                s.x = x;
                s.y = y;
                s.age = 0;
                s.life = 0.34;
                s.maxR = maxR;
                break;
            }
        }
    }

    function stepParticles(dt, atmo) {
        const w = simW;
        const h = simH;
        const waterY = 0.70 * h;
        const lclNorm = Math.min(1, Math.max(0, (atmo.lclMeters - 120) / 2600));
        const lclY = (0.42 - lclNorm * 0.23) * h;

        // Occasional storm lightning
        if (state.humidity >= 88 && atmo.T > 8 && atmo.precipRate > 0.55) {
            if (stormFlash > 0) {
                stormFlash = Math.max(0, stormFlash - dt * 3.2);
            } else {
                lightningTimer -= dt;
                if (lightningTimer <= 0) {
                    stormFlash = 1.0;
                    lightningTimer = 4.5 + Math.random() * 6;
                }
            }
        } else {
            stormFlash = 0;
        }

        const spawnProb = atmo.precipRate > 0 ? dt * (14 + atmo.precipRate * 55) : 0;
        for (let n = 0; n < 3; n++) {
            if (Math.random() >= spawnProb) continue;
            for (let i = 0; i < precipDrops.length; i++) {
                const d = precipDrops[i];
                if (!d.active) {
                    d.active = true;
                    d.snow = atmo.precipKind === 'snow' || (atmo.precipKind === 'sleet' && i % 2 === 0);
                    d.sleet = atmo.precipKind === 'sleet' && !d.snow;
                    d.x = (0.34 + Math.random() * 0.45) * w;
                    d.y = lclY + 12 + Math.random() * 14;
                    d.vx = d.snow ? (Math.random() - 0.5) * 18 : -18 * d.depth;
                    d.vy = d.snow ? (38 + Math.random() * 26) * d.depth : (210 + Math.random() * 110) * d.depth;
                    d.size = d.snow ? (2.0 + Math.random() * 2.1) * d.depth : (8 + d.depth * 6);
                    break;
                }
            }
        }

        for (let i = 0; i < precipDrops.length; i++) {
            const d = precipDrops[i];
            if (!d.active) continue;
            d.x += (d.vx + (d.snow ? Math.sin(simTime * 2.5 + d.phase) * 18 : 0)) * dt;
            d.y += d.vy * dt;
            const ground = Math.min(waterY, terrainY(d.x, w, h));
            if (d.y >= ground) {
                if (!d.snow && Math.random() < 0.35) {
                    spawnSplash(d.x, ground, d.x < 0.34 * w ? 9 : 6);
                    if (d.x < 0.33 * w && liquidLake && atmo.T > 0) {
                        liquidLake.impulse(d.x, -4.5, 10);
                    }
                }
                d.active = false;
            }
        }

        for (let i = 0; i < splashes.length; i++) {
            const s = splashes[i];
            if (!s.active) continue;
            s.age += dt;
            if (s.age >= s.life) s.active = false;
        }

        for (let i = 0; i < seepageDrops.length; i++) {
            const sp = seepageDrops[i];
            const infRate = atmo.T <= -3 ? 0.03 : 0.1 + atmo.precipRate * 0.45;
            sp.progress = (sp.progress + dt * sp.speed * infRate) % 1;
        }

        const speedScale = 0.12 + (atmo.tendency / 100) * 0.22 + atmo.precipRate * 0.14;
        for (let i = 0; i < molecules.length; i++) {
            const m = molecules[i];
            const rate = m.phase === 'groundwater' ? speedScale * 0.48 : m.phase === 'precipitate' ? speedScale * 1.45 : speedScale;
            m.t += dt * rate;
            if (m.t >= 1) {
                m.t = 0;
                if (m.phase === 'evaporate' || m.phase === 'transpire') {
                    m.phase = 'cloud';
                    m.tag = 'Condensing';
                } else if (m.phase === 'cloud') {
                    if (state.humidity >= 50) {
                        m.phase = 'precipitate';
                        m.tag = atmo.T <= 0 ? 'Snowing' : 'Raining';
                    } else {
                        m.phase = m.index % 3 === 0 ? 'transpire' : 'evaporate';
                        m.tag = m.phase === 'transpire' ? 'Transpiring' : 'Evaporating';
                    }
                } else if (m.phase === 'precipitate') {
                    const roll = (m.index * 0.31 + simTime * 0.17) % 1;
                    if (roll < 0.48) {
                        m.phase = 'runoff';
                        m.tag = 'Runoff';
                    } else if (roll < 0.82) {
                        m.phase = 'infiltrate';
                        m.tag = 'Infiltrating';
                    } else {
                        m.phase = 'transpire';
                        m.tag = 'Transpiring';
                    }
                } else if (m.phase === 'runoff') {
                    m.phase = 'evaporate';
                    m.tag = atmo.T <= 0 ? 'Sublimating' : 'Evaporating';
                } else if (m.phase === 'infiltrate') {
                    m.phase = 'groundwater';
                    m.tag = 'Groundwater';
                } else if (m.phase === 'groundwater') {
                    m.phase = 'evaporate';
                    m.tag = atmo.T <= 0 ? 'Sublimating' : 'Evaporating';
                }
            }

            if (m.phase === 'evaporate') {
                const startX = (0.06 + m.lane * 0.22) * w;
                const endX = (0.37 + m.lane * 0.16) * w;
                m.x = startX + (endX - startX) * m.t + Math.sin(m.t * Math.PI * 3 + m.index) * 8;
                m.y = waterY - (waterY - lclY) * m.t;
                m.tag = atmo.T <= 0 ? 'Sublimating' : 'Evaporating';
            } else if (m.phase === 'transpire') {
                const treeX = (0.41 + m.lane * 0.12) * w;
                const startY = 0.56 * h;
                m.x = treeX + Math.sin(m.t * Math.PI * 2 + m.index) * 10;
                m.y = startY - (startY - lclY) * m.t;
                m.tag = 'Transpiring';
            } else if (m.phase === 'cloud') {
                m.x = (0.37 + m.t * 0.38) * w;
                m.y = lclY - 10 + Math.sin(m.t * Math.PI * 2 + m.index) * 8;
                m.tag = 'Condensing';
            } else if (m.phase === 'precipitate') {
                const dropX = (0.44 + m.lane * 0.34) * w;
                const landY = terrainY(dropX, w, h);
                m.x = dropX - m.t * 14 + (atmo.T <= 0 ? Math.sin(m.t * 10 + m.index) * 8 : 0);
                m.y = (lclY + 10) + (landY - lclY - 10) * m.t;
                m.tag = atmo.T <= 0 ? 'Snowing' : 'Raining';
            } else if (m.phase === 'runoff') {
                const pt = riverPoint(m.t, w, h);
                m.x = pt.x;
                m.y = pt.y;
                m.tag = 'Runoff';
            } else if (m.phase === 'infiltrate') {
                const infX = (0.45 + m.lane * 0.25) * w;
                const topY = terrainY(infX, w, h) + 4;
                const botY = 0.87 * h;
                m.x = infX;
                m.y = topY + (botY - topY) * m.t;
                m.tag = 'Infiltrating';
            } else if (m.phase === 'groundwater') {
                const startX = (0.50 + m.lane * 0.22) * w;
                const endX = 0.31 * w;
                m.x = startX + (endX - startX) * m.t;
                m.y = (0.86 + Math.sin(m.t * Math.PI) * 0.02) * h;
                m.tag = 'Groundwater';
            }

            if (i === 0) {
                m.trail.push({ x: m.x, y: m.y });
                if (m.trail.length > 16) m.trail.shift();
            }
        }
    }

    function drawTree(x, groundY, scale, season, temp, sunStrength) {
        const sway = Math.sin(simTime * 1.4 + x * 0.04) * (1.5 + sunStrength * 1.2) * scale;
        const trunkH = 26 * scale;

        // Subtle root tendrils extending into topsoil
        ctx.save();
        ctx.strokeStyle = 'rgba(72, 48, 28, 0.55)';
        ctx.lineWidth = 1.6 * scale;
        ctx.beginPath();
        ctx.moveTo(x - 2 * scale, groundY + 1);
        ctx.quadraticCurveTo(x - 10 * scale, groundY + 10 * scale, x - 16 * scale, groundY + 18 * scale);
        ctx.moveTo(x + 2 * scale, groundY + 1);
        ctx.quadraticCurveTo(x + 9 * scale, groundY + 12 * scale, x + 15 * scale, groundY + 19 * scale);
        ctx.stroke();

        // Tapered trunk
        ctx.fillStyle = '#5c4028';
        ctx.beginPath();
        ctx.moveTo(x - 4 * scale, groundY + 2);
        ctx.lineTo(x - 2.2 * scale + sway * 0.35, groundY - trunkH);
        ctx.lineTo(x + 2.2 * scale + sway * 0.35, groundY - trunkH);
        ctx.lineTo(x + 4 * scale, groundY + 2);
        ctx.closePath();
        ctx.fill();

        if (season === 'Winter') {
            ctx.strokeStyle = '#5c4028';
            ctx.lineWidth = 2.1 * scale;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x + sway * 0.25, groundY - trunkH * 0.7);
            ctx.lineTo(x - 14 * scale + sway * 0.65, groundY - trunkH * 1.25);
            ctx.moveTo(x + sway * 0.28, groundY - trunkH * 0.75);
            ctx.lineTo(x + 13 * scale + sway * 0.65, groundY - trunkH * 1.2);
            ctx.moveTo(x + sway * 0.35, groundY - trunkH);
            ctx.lineTo(x - 3 * scale + sway * 0.85, groundY - trunkH * 1.48);
            ctx.stroke();
            if (temp <= 2) {
                ctx.fillStyle = 'rgba(241, 245, 249, 0.92)';
                ctx.beginPath();
                ctx.ellipse(x - 10 * scale + sway * 0.6, groundY - trunkH * 1.23, 6.5 * scale, 2.4 * scale, -0.3, 0, Math.PI * 2);
                ctx.ellipse(x + 9 * scale + sway * 0.6, groundY - trunkH * 1.19, 6.5 * scale, 2.4 * scale, 0.3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
            return;
        }

        const palettes = {
            Spring: ['#389a56', '#56be74', '#86e09c'],
            Summer: ['#1c6438', '#2a844b', '#44aa68'],
            Fall: ['#a14315', '#d97706', '#f59e0b']
        };
        const [shadowCol, midCol, lightCol] = palettes[season] || palettes.Summer;
        const cx = x + sway * 0.85;
        const cy = groundY - trunkH - 16 * scale;

        const lobes = [
            [-11, 4, 13, 14, shadowCol],
            [11, 5, 13, 14, shadowCol],
            [0, -4, 17, 19, midCol],
            [-7, -11, 11, 12, lightCol],
            [7, -9, 10, 11, lightCol]
        ];
        lobes.forEach(([ox, oy, rx, ry, col]) => {
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.ellipse(cx + ox * scale, cy + oy * scale, rx * scale, ry * scale, 0, 0, Math.PI * 2);
            ctx.fill();
        });

        if (season === 'Spring') {
            ctx.fillStyle = '#fde2e4';
            [[-10, -4], [7, -14], [-3, -18], [10, 2], [-14, 5]].forEach(([dx, dy]) => {
                ctx.beginPath();
                ctx.arc(cx + dx * scale, cy + dy * scale, 2.2 * scale, 0, Math.PI * 2);
                ctx.fill();
            });
        }
        ctx.restore();
    }

    function drawCloudBank(w, h, lclY, atmo) {
        if (state.humidity < 15) return;
        const cloudDensity = Math.min(1, (state.humidity - 15) / 85);
        const cx = 0.56 * w;
        const spread = (0.19 + cloudDensity * 0.23) * w;
        const cloudH = (42 + cloudDensity * 52);

        // Soft virga / rain-curtain atmospheric haze beneath precipitating clouds
        if (atmo.precipRate > 0) {
            const curtainGrad = ctx.createLinearGradient(0, lclY + 6, 0, 0.68 * h);
            curtainGrad.addColorStop(0, `rgba(92, 124, 152, ${0.18 + atmo.precipRate * 0.25})`);
            curtainGrad.addColorStop(1, 'rgba(92, 124, 152, 0)');
            ctx.fillStyle = curtainGrad;
            ctx.beginPath();
            ctx.moveTo(cx - spread * 0.72, lclY + 10);
            ctx.lineTo(cx + spread * 0.72, lclY + 10);
            ctx.lineTo(cx + spread * 0.58, 0.68 * h);
            ctx.lineTo(cx - spread * 0.85, 0.68 * h);
            ctx.closePath();
            ctx.fill();
        }

        // Volumetric 3D cloud bank via CloudEngine
        if (window.CloudEngine?.renderCloudCluster) {
            const isStorm = atmo.precipRate > 0.32;
            const isGolden = state.temperature >= 29 && state.humidity < 50;
            window.CloudEngine.renderCloudCluster(ctx, cx, lclY - cloudH * 0.28, spread * 1.4, cloudH, {
                storm: isStorm,
                golden: isGolden,
                darkBase: true,
                opacity: 0.45 + cloudDensity * 0.55,
                time: simTime
            });

            // Secondary drifting cumulus puff over coastal foothills
            const driftX = ((0.35 + (simTime * 0.008) % 0.12) * w);
            window.CloudEngine.renderCloudCluster(ctx, driftX, lclY - cloudH * 0.18, spread * 0.65, cloudH * 0.62, {
                storm: isStorm,
                golden: isGolden,
                darkBase: cloudDensity > 0.4,
                opacity: (0.28 + cloudDensity * 0.45),
                time: simTime + 3.1
            });
        } else {
            ctx.fillStyle = 'rgba(245, 250, 255, 0.85)';
            ctx.beginPath();
            ctx.ellipse(cx, lclY - 12, spread * 0.7, 26, 0, 0, Math.PI * 2);
            ctx.fill();
        }

        // Internal storm lightning glow inside cloud core
        if (stormFlash > 0.05) {
            const flashGrad = ctx.createRadialGradient(cx, lclY - cloudH * 0.3, 4, cx, lclY - cloudH * 0.3, spread * 0.55);
            flashGrad.addColorStop(0, `rgba(255, 252, 224, ${stormFlash * 0.85})`);
            flashGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
            ctx.fillStyle = flashGrad;
            ctx.beginPath();
            ctx.arc(cx, lclY - cloudH * 0.3, spread * 0.55, 0, Math.PI * 2);
            ctx.fill();
        }

        // LCL dashed guide line
        ctx.save();
        ctx.strokeStyle = 'rgba(14, 74, 110, 0.48)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(0.32 * w, lclY + 10);
        ctx.lineTo(0.84 * w, lclY + 10);
        ctx.stroke();
        ctx.restore();
        drawLabel(`Cloud base (LCL) ~${atmo.lclMeters.toLocaleString()} m`, 14, Math.max(22, lclY + 14));
    }

    function drawLabel(text, x, y, align = 'left') {
        ctx.save();
        ctx.font = '700 11.5px system-ui, sans-serif';
        ctx.textAlign = align;
        const padX = 7;
        const tw = ctx.measureText(text).width;
        const bx = align === 'center' ? x - tw / 2 - padX : align === 'right' ? x - tw - padX : x - padX;
        ctx.fillStyle = 'rgba(248, 252, 255, 0.82)';
        ctx.strokeStyle = 'rgba(15, 53, 72, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, y - 13, tw + padX * 2, 18, 9);
        else ctx.rect(bx, y - 13, tw + padX * 2, 18);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f3548';
        ctx.fillText(text, x, y);
        ctx.restore();
    }

    function renderDiagram() {
        const w = simW;
        const h = simH;
        const atmo = computeAtmosphere();
        const waterY = 0.70 * h;
        const lclNorm = Math.min(1, Math.max(0, (atmo.lclMeters - 120) / 2600));
        const lclY = (0.42 - lclNorm * 0.23) * h;
        const sunStrength = state.sun / 100;

        ctx.clearRect(0, 0, w, h);

        // 1. Continuous Smooth RGB Sky Gradient
        const warmMix = Math.max(0, Math.min(1, (atmo.T - 4) / 30));
        const coldMix = Math.max(0, Math.min(1, (4 - atmo.T) / 14));
        const stormMix = Math.min(1, atmo.precipRate * 1.15);

        let topBase = [64, 158, 224];
        let botBase = [214, 242, 255];
        if (coldMix > 0) {
            topBase = [64 + 45 * coldMix, 158 + 20 * coldMix, 224 - 12 * coldMix];
            botBase = [214 + 22 * coldMix, 242, 255];
        } else if (warmMix > 0.5) {
            const k = (warmMix - 0.5) * 2;
            botBase = [214 + 40 * k, 242 - 14 * k, 255 - 56 * k];
        }
        const topSky = lerpRGB(topBase, [78, 102, 124], stormMix);
        const botSky = lerpRGB(botBase, [182, 202, 218], stormMix);

        const sky = ctx.createLinearGradient(0, 0, 0, h * 0.74);
        sky.addColorStop(0, topSky);
        sky.addColorStop(1, botSky);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Subtle high-altitude cirrus wisps in fair/moderate weather
        const cirrusSpr = window.CloudEngine?.getSprite?.('cirrus');
        if (cirrusSpr && state.humidity >= 18 && state.humidity <= 78 && atmo.precipRate < 0.25) {
            ctx.save();
            ctx.globalAlpha = 0.34 * (1 - atmo.precipRate * 2);
            const cx1 = ((0.18 + (simTime * 0.006) % 0.8) * w);
            const cx2 = ((0.58 + (simTime * 0.005) % 0.8) * w) % (w + 100) - 50;
            ctx.drawImage(cirrusSpr, cx1, 0.07 * h, 140, 46);
            ctx.drawImage(cirrusSpr, cx2, 0.12 * h, 120, 38);
            ctx.restore();
        }

        // 2. Multi-layered Sun + Volumetric God-Ray Shafts
        const sunAltMap = { Summer: 0.12, Spring: 0.15, Fall: 0.18, Winter: 0.22 };
        const sunX = 0.90 * w;
        const sunY = (sunAltMap[state.season] || 0.15) * h;
        const sunColors = { Summer: '#ffd54f', Spring: '#ffe066', Fall: '#ffb74d', Winter: '#fff0a6' };

        if (sunStrength > 0.06) {
            const dim = 1 - atmo.precipRate * 0.72;
            const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 44 + sunStrength * 74);
            halo.addColorStop(0, `rgba(255, 245, 185, ${0.72 * sunStrength * dim})`);
            halo.addColorStop(0.35, `rgba(255, 218, 92, ${0.34 * sunStrength * dim})`);
            halo.addColorStop(1, 'rgba(255, 218, 92, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(sunX, sunY, 44 + sunStrength * 74, 0, Math.PI * 2);
            ctx.fill();

            // Volumetric translucent solar shafts toward ocean & valley
            ctx.save();
            const shafts = [
                [0.08, 0.22],
                [0.24, 0.38],
                [0.44, 0.56]
            ];
            shafts.forEach(([leftFrac, rightFrac]) => {
                const shaftGrad = ctx.createLinearGradient(sunX, sunY, ((leftFrac + rightFrac) / 2) * w, waterY);
                shaftGrad.addColorStop(0, `rgba(255, 238, 168, ${0.14 * sunStrength * dim})`);
                shaftGrad.addColorStop(1, 'rgba(255, 238, 168, 0)');
                ctx.fillStyle = shaftGrad;
                ctx.beginPath();
                ctx.moveTo(sunX - 18, sunY + 12);
                ctx.lineTo(leftFrac * w, waterY);
                ctx.lineTo(rightFrac * w, waterY);
                ctx.closePath();
                ctx.fill();
            });
            ctx.restore();
        }
        ctx.save();
        ctx.fillStyle = sunColors[state.season] || '#ffd54f';
        ctx.globalAlpha = 0.35 + sunStrength * 0.65;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 20 + sunStrength * 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 253, 235, ${0.55 * sunStrength})`;
        ctx.beginPath();
        ctx.arc(sunX, sunY, 12 + sunStrength * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 3. Atmospheric-Perspective Distant Mountain Ranges
        ctx.fillStyle = atmo.T <= 0 ? 'rgba(138, 174, 198, 0.42)' : 'rgba(116, 158, 182, 0.34)';
        ctx.beginPath();
        ctx.moveTo(0.32 * w, 0.71 * h);
        ctx.lineTo(0.49 * w, 0.49 * h);
        ctx.lineTo(0.61 * w, 0.57 * h);
        ctx.lineTo(0.75 * w, 0.38 * h);
        ctx.lineTo(0.88 * w, 0.48 * h);
        ctx.lineTo(w, 0.36 * h);
        ctx.lineTo(w, 0.72 * h);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = atmo.T <= 0 ? 'rgba(115, 146, 168, 0.52)' : 'rgba(98, 134, 152, 0.44)';
        ctx.beginPath();
        ctx.moveTo(0.38 * w, 0.71 * h);
        ctx.lineTo(0.56 * w, 0.53 * h);
        ctx.lineTo(0.68 * w, 0.43 * h);
        ctx.lineTo(0.80 * w, 0.52 * h);
        ctx.lineTo(w, 0.42 * h);
        ctx.lineTo(w, 0.72 * h);
        ctx.closePath();
        ctx.fill();

        // Fair-weather seabirds gliding gracefully
        if (atmo.precipRate < 0.15 && atmo.T > 2) {
            ctx.save();
            ctx.strokeStyle = 'rgba(20, 52, 74, 0.55)';
            ctx.lineWidth = 1.4;
            [[0.16, 0.24, 0], [0.22, 0.28, 1.4], [0.28, 0.21, 2.7]].forEach(([bx, by, ph]) => {
                const birdX = ((bx * w + simTime * 11) % (w * 0.65)) + 0.04 * w;
                const birdY = by * h + Math.sin(simTime * 2.2 + ph) * 3;
                const flap = Math.sin(simTime * 5.2 + ph) * 2.5;
                ctx.beginPath();
                ctx.moveTo(birdX - 6, birdY - flap);
                ctx.quadraticCurveTo(birdX - 3, birdY - 3, birdX, birdY);
                ctx.quadraticCurveTo(birdX + 3, birdY - 3, birdX + 6, birdY - flap);
                ctx.stroke();
            });
            ctx.restore();
        }

        // 4. Main Coastal Mountain & Faceted Rock Shading
        const mtnGrad = ctx.createLinearGradient(0.62 * w, 0.30 * h, w, 0.72 * h);
        if (atmo.T <= 0) {
            mtnGrad.addColorStop(0, '#7c8e9c');
            mtnGrad.addColorStop(1, '#9fb0bd');
        } else {
            mtnGrad.addColorStop(0, '#6d5b49');
            mtnGrad.addColorStop(0.55, '#8c745c');
            mtnGrad.addColorStop(1, '#a58a6d');
        }
        ctx.fillStyle = mtnGrad;
        ctx.beginPath();
        ctx.moveTo(0.32 * w, h);
        ctx.lineTo(0.32 * w, terrainY(0.32 * w, w, h));
        for (let px = 0.33 * w; px <= w + 6; px += 6) {
            ctx.lineTo(Math.min(w, px), terrainY(Math.min(w, px), w, h));
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();

        // Mountain shaded western ridge facet
        ctx.save();
        ctx.fillStyle = 'rgba(24, 34, 48, 0.16)';
        ctx.beginPath();
        ctx.moveTo(0.62 * w, terrainY(0.62 * w, w, h));
        for (let px = 0.62 * w; px <= 0.80 * w; px += 6) {
            ctx.lineTo(px, terrainY(px, w, h));
        }
        ctx.lineTo(0.79 * w, 0.71 * h);
        ctx.lineTo(0.62 * w, 0.71 * h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Dynamic jagged mountain snowpack (descends below 10°C)
        const snowFrac = Math.max(0.14, Math.min(0.95, (10 - atmo.T) / 16));
        const snowLineY = (0.29 + snowFrac * 0.38) * h;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0.62 * w, terrainY(0.62 * w, w, h));
        for (let px = 0.63 * w; px <= w + 6; px += 6) {
            ctx.lineTo(Math.min(w, px), terrainY(Math.min(w, px), w, h));
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0.62 * w, h);
        ctx.closePath();
        ctx.clip();

        ctx.fillStyle = '#f2f8fc';
        ctx.beginPath();
        ctx.moveTo(0.60 * w, 0.24 * h);
        ctx.lineTo(w + 10, 0.24 * h);
        ctx.lineTo(w + 10, snowLineY + 6);
        for (let px = w; px >= 0.60 * w; px -= 12) {
            const jag = Math.sin(px * 0.14) * 5 + Math.cos(px * 0.08) * 3;
            ctx.lineTo(px, snowLineY + jag);
        }
        ctx.closePath();
        ctx.fill();

        // Subtle cool shadow on left slope of snowpack
        ctx.fillStyle = 'rgba(148, 192, 224, 0.32)';
        ctx.fillRect(0.60 * w, 0.24 * h, 0.195 * w, snowLineY - 0.20 * h);
        ctx.restore();

        // Coastal beach & grassy valley turf
        ctx.fillStyle = '#d6be96';
        ctx.beginPath();
        ctx.ellipse(0.325 * w, 0.702 * h, 18, 6, -0.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = atmo.T <= 0 ? '#eef6fb' : state.season === 'Fall' ? '#95913c' : state.season === 'Spring' ? '#58a852' : '#3d8643';
        ctx.lineWidth = 7.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let px = 0.33 * w; px <= 0.67 * w; px += 6) {
            const py = terrainY(px, w, h);
            if (px === 0.33 * w) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Spring wildflowers or lush grass tufts
        if (atmo.T > 2) {
            ctx.save();
            for (let gx = 0.36 * w; gx <= 0.63 * w; gx += 18) {
                const gy = terrainY(gx, w, h) - 3;
                const sway = Math.sin(simTime * 1.8 + gx * 0.1) * 1.8;
                ctx.strokeStyle = state.season === 'Fall' ? '#8c7e2c' : '#35783a';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(gx, gy + 2);
                ctx.lineTo(gx + sway, gy - 5);
                ctx.stroke();
                if (state.season === 'Spring' && Math.round(gx) % 36 < 18) {
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath();
                    ctx.arc(gx + sway, gy - 5, 1.8, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }

        // Subsurface Geological Cross-Section:
        // 4a. Dark organic topsoil band
        ctx.fillStyle = '#5c4632';
        ctx.beginPath();
        ctx.moveTo(0.32 * w, 0.705 * h);
        for (let px = 0.33 * w; px <= w + 6; px += 12) {
            ctx.lineTo(Math.min(w, px), terrainY(Math.min(w, px), w, h) + 5);
        }
        ctx.lineTo(w, 0.74 * h);
        ctx.lineTo(0.32 * w, 0.74 * h);
        ctx.closePath();
        ctx.fill();

        // 4b. Porous vadose soil & sandstone layer
        const soilGrad = ctx.createLinearGradient(0, 0.72 * h, 0, 0.96 * h);
        soilGrad.addColorStop(0, '#b99b72');
        soilGrad.addColorStop(0.65, '#9d7f59');
        soilGrad.addColorStop(1, '#786147');
        ctx.fillStyle = soilGrad;
        ctx.beginPath();
        ctx.moveTo(0.32 * w, 0.73 * h);
        ctx.lineTo(w, 0.73 * h);
        ctx.lineTo(w, h);
        ctx.lineTo(0.32 * w, h);
        ctx.closePath();
        ctx.fill();

        // Seeded pebbles & porous sediment texture
        for (let i = 0; i < sedimentGrains.length; i++) {
            const g = sedimentGrains[i];
            ctx.fillStyle = g.tone;
            ctx.beginPath();
            ctx.arc(g.u * w, g.v * h, g.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Animated infiltration seepage trickles from rain/snowmelt
        if (atmo.precipRate > 0.05 || atmo.T > 2) {
            ctx.save();
            const alpha = atmo.precipRate > 0 ? 0.42 + atmo.precipRate * 0.45 : 0.22;
            ctx.fillStyle = `rgba(56, 189, 248, ${alpha})`;
            for (let i = 0; i < seepageDrops.length; i++) {
                const sp = seepageDrops[i];
                const sx = sp.u * w + Math.sin(sp.progress * Math.PI * 4 + i) * 3;
                const topY = terrainY(sx, w, h) + 8;
                const sy = topY + (0.85 * h - topY) * sp.progress;
                ctx.beginPath();
                ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 4c. Deep Groundwater Aquifer + animated subterranean flow streamlines
        const aqLift = (state.humidity / 100) * 0.03 * h;
        const aqTop = 0.84 * h - aqLift;
        const aqGrad = ctx.createLinearGradient(0, aqTop, 0, 0.955 * h);
        aqGrad.addColorStop(0, 'rgba(56, 168, 238, 0.80)');
        aqGrad.addColorStop(1, 'rgba(16, 76, 128, 0.94)');
        ctx.fillStyle = aqGrad;
        ctx.beginPath();
        ctx.moveTo(0.31 * w, waterY + 12);
        ctx.quadraticCurveTo(0.55 * w, aqTop, 0.96 * w, aqTop - 8);
        ctx.lineTo(0.96 * w, 0.955 * h);
        ctx.lineTo(0.31 * w, 0.955 * h);
        ctx.closePath();
        ctx.fill();

        // Shimmering water-table rim + flow lines discharging toward coast
        ctx.save();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0.31 * w, waterY + 12);
        ctx.quadraticCurveTo(0.55 * w, aqTop, 0.96 * w, aqTop - 8);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(224, 247, 255, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([8, 12]);
        ctx.lineDashOffset = simTime * 16;
        [0.885, 0.92].forEach((yFrac) => {
            ctx.beginPath();
            ctx.moveTo(0.92 * w, yFrac * h);
            ctx.quadraticCurveTo(0.62 * w, yFrac * h + 3, 0.32 * w, (yFrac - 0.04) * h);
            ctx.stroke();
        });
        ctx.restore();

        // 4d. Dark fractured impermeable bedrock base
        ctx.fillStyle = '#3c3b42';
        ctx.fillRect(0.315 * w, 0.955 * h, 0.685 * w, 0.045 * h);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        for (let bx = 0.34 * w; bx < w; bx += 42) {
            ctx.beginPath();
            ctx.moveTo(bx, 0.955 * h);
            ctx.lineTo(bx - 12, h);
            ctx.stroke();
        }

        // Mountain River + Whitewater Shimmer + Delta Plume
        ctx.save();
        ctx.strokeStyle = 'rgba(60, 44, 28, 0.38)';
        ctx.lineWidth = 8.5 + atmo.precipRate * 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i <= 26; i++) {
            const pt = riverPoint(i / 26, w, h);
            if (i === 0) ctx.moveTo(pt.x, pt.y + 1.5);
            else ctx.lineTo(pt.x, pt.y + 1.5);
        }
        ctx.stroke();

        ctx.strokeStyle = atmo.T <= -4 ? '#bde3f7' : '#2a9cf2';
        ctx.lineWidth = 5 + atmo.precipRate * 3.5;
        ctx.beginPath();
        for (let i = 0; i <= 26; i++) {
            const pt = riverPoint(i / 26, w, h);
            if (i === 0) ctx.moveTo(pt.x, pt.y + 1);
            else ctx.lineTo(pt.x, pt.y + 1);
        }
        ctx.stroke();

        if (atmo.T > -4) {
            ctx.strokeStyle = 'rgba(224, 247, 255, 0.68)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 12]);
            ctx.lineDashOffset = -simTime * (28 + atmo.precipRate * 24);
            ctx.beginPath();
            for (let i = 0; i <= 26; i++) {
                const pt = riverPoint(i / 26, w, h);
                if (i === 0) ctx.moveTo(pt.x, pt.y + 0.5);
                else ctx.lineTo(pt.x, pt.y + 0.5);
            }
            ctx.stroke();
        }
        ctx.restore();

        // 5. Lifelike Ocean / Lake: Sloped Seabed, Caustics, Waves, Glints & Sea Ice
        // 5a. Seabed visible in shallow coastal margin
        ctx.fillStyle = '#9a8466';
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, 0.94 * h);
        ctx.quadraticCurveTo(0.24 * w, 0.89 * h, 0.34 * w, waterY + 2);
        ctx.lineTo(0.34 * w, h);
        ctx.closePath();
        ctx.fill();

        const lakeGrad = ctx.createLinearGradient(0, waterY, 0, h);
        lakeGrad.addColorStop(0, atmo.T <= 0 ? 'rgba(56, 152, 198, 0.88)' : 'rgba(56, 189, 228, 0.86)');
        lakeGrad.addColorStop(0.45, 'rgba(18, 114, 168, 0.92)');
        lakeGrad.addColorStop(1, 'rgba(12, 62, 98, 0.97)');
        ctx.fillStyle = lakeGrad;
        ctx.beginPath();
        ctx.moveTo(0, h);
        ctx.lineTo(0, waterY);
        const waveScale = atmo.T <= 0 ? 0.14 : 1;
        if (liquidLake) {
            liquidLake.columns.forEach((col, idx) => {
                const lx = (idx / (liquidLake.columns.length - 1)) * 0.34 * w;
                const ly = waterY + col.y * waveScale;
                ctx.lineTo(lx, ly);
            });
        } else {
            ctx.lineTo(0.34 * w, waterY);
        }
        ctx.lineTo(0.34 * w, h);
        ctx.closePath();
        ctx.fill();

        // 5b. Animated underwater sunlight caustics
        if (sunStrength > 0.12 && atmo.T > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, waterY + 4, 0.33 * w, h - waterY - 8);
            ctx.clip();
            const causticAlpha = 0.14 * sunStrength * (1 - atmo.precipRate * 0.65);
            ctx.strokeStyle = `rgba(186, 243, 255, ${causticAlpha})`;
            ctx.lineWidth = 1.6;
            for (let b = 0; b < 4; b++) {
                const cy = waterY + 18 + b * 22;
                ctx.beginPath();
                for (let cx = 4; cx < 0.32 * w; cx += 28) {
                    const wob = Math.sin(cx * 0.05 + simTime * 1.8 + b * 1.4) * 3.5;
                    ctx.moveTo(cx, cy + wob);
                    ctx.quadraticCurveTo(cx + 9, cy + wob - 3, cx + 18, cy + wob + 1);
                }
                ctx.stroke();
            }
            ctx.restore();
        }

        // 5c. Surface ripple meniscus highlight + whitecap foam crests + sun glints
        ctx.strokeStyle = 'rgba(228, 250, 255, 0.82)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (liquidLake) {
            liquidLake.columns.forEach((col, idx) => {
                const lx = (idx / (liquidLake.columns.length - 1)) * 0.34 * w;
                const ly = waterY + col.y * waveScale;
                if (idx === 0) ctx.moveTo(lx, ly);
                else ctx.lineTo(lx, ly);
            });
            ctx.stroke();

            // Sunlit sparkles & whitecap foam on steeper wave crests
            if (atmo.T > 0) {
                for (let idx = 2; idx < liquidLake.columns.length - 2; idx++) {
                    const yC = liquidLake.columns[idx].y;
                    if (yC < liquidLake.columns[idx - 1].y - 0.55 && yC < liquidLake.columns[idx + 1].y - 0.55) {
                        const lx = (idx / (liquidLake.columns.length - 1)) * 0.34 * w;
                        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
                        ctx.lineWidth = 2.2;
                        ctx.beginPath();
                        ctx.moveTo(lx - 5, waterY + yC);
                        ctx.lineTo(lx + 5, waterY + yC);
                        ctx.stroke();
                    }
                }
            }
        } else {
            ctx.stroke();
        }

        // Sun glitter path on ocean surface
        if (sunStrength > 0.15 && atmo.T > 0) {
            ctx.save();
            ctx.fillStyle = `rgba(255, 248, 210, ${0.42 * sunStrength * (1 - atmo.precipRate * 0.6)})`;
            for (let g = 0; g < 6; g++) {
                const gx = (0.12 + 0.17 * ((Math.sin(simTime * 1.4 + g * 1.9) + 1) * 0.5)) * w;
                const gy = waterY + 4 + g * 7;
                ctx.fillRect(gx, gy, 10 - g * 0.8, 1.4);
            }
            ctx.restore();
        }

        // 5d. Crystalline Ice Crust when freezing (<= 0°C)
        if (atmo.T <= 0) {
            const iceThick = Math.min(15, 5 + Math.abs(atmo.T) * 1.0);
            ctx.fillStyle = 'rgba(224, 247, 255, 0.86)';
            ctx.fillRect(0, waterY - 2, 0.33 * w, iceThick);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, waterY - 2);
            ctx.lineTo(0.33 * w, waterY - 2);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(125, 200, 232, 0.65)';
            ctx.lineWidth = 1;
            for (let ix = 18; ix < 0.30 * w; ix += 36) {
                ctx.beginPath();
                ctx.moveTo(ix, waterY - 1);
                ctx.lineTo(ix + 10, waterY + iceThick - 3);
                ctx.lineTo(ix + 18, waterY + 2);
                ctx.stroke();
            }
        }

        // 5e. Delicate curling evaporation mist wisps above ocean
        if (atmo.tendency > 18 && atmo.T > 0) {
            ctx.save();
            const mistAlpha = Math.min(0.34, 0.08 + (atmo.tendency / 100) * 0.28);
            ctx.strokeStyle = `rgba(255, 255, 255, ${mistAlpha})`;
            ctx.lineWidth = 2.4;
            ctx.lineCap = 'round';
            for (let e = 0; e < 5; e++) {
                const ex = (0.06 + e * 0.06) * w;
                const rise = (simTime * 16 + e * 11) % 44;
                const ey = waterY - 6 - rise;
                ctx.globalAlpha = Math.max(0, 1 - rise / 44);
                ctx.beginPath();
                ctx.moveTo(ex, ey + 14);
                ctx.bezierCurveTo(
                    ex + Math.sin(simTime * 2 + e) * 7, ey + 8,
                    ex - Math.cos(simTime * 1.8 + e) * 7, ey + 2,
                    ex + Math.sin(simTime * 1.4 + e) * 4, ey - 6
                );
                ctx.stroke();
            }
            ctx.restore();
        }

        // 6. Seasonal Trees (coastal valley) + Autumn Falling Leaves + Transpiration Plumes
        drawTree(0.41 * w, terrainY(0.41 * w, w, h), 0.92, state.season, atmo.T, sunStrength);
        drawTree(0.47 * w, terrainY(0.47 * w, w, h), 1.12, state.season, atmo.T, sunStrength);
        drawTree(0.53 * w, terrainY(0.53 * w, w, h), 0.85, state.season, atmo.T, sunStrength);

        if (state.season === 'Fall') {
            ctx.save();
            fallLeaves.forEach((lf) => {
                const ly = (0.52 * h) + ((simTime * lf.speed + lf.phase * 15) % (0.16 * h));
                const lx = lf.xFrac * w + Math.sin(simTime * 2.1 + lf.phase) * 9;
                ctx.fillStyle = lf.hue;
                ctx.beginPath();
                ctx.ellipse(lx, ly, 2.5, 1.4, simTime * 2 + lf.phase, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.restore();
        }

        if (state.season !== 'Winter' && atmo.tendency > 15 && atmo.T > 2) {
            ctx.save();
            ctx.strokeStyle = `rgba(220, 248, 255, ${Math.min(0.28, (atmo.tendency / 100) * 0.25)})`;
            ctx.lineWidth = 2;
            [0.41, 0.47, 0.53].forEach((tx, idx) => {
                const rise = (simTime * 14 + idx * 14) % 34;
                const y0 = terrainY(tx * w, w, h) - 48 - rise;
                ctx.globalAlpha = Math.max(0, 1 - rise / 34);
                ctx.beginPath();
                ctx.moveTo(tx * w, y0 + 10);
                ctx.quadraticCurveTo(tx * w + Math.sin(simTime * 2 + idx) * 6, y0 + 2, tx * w, y0 - 6);
                ctx.stroke();
            });
            ctx.restore();
        }

        // 7. Volumetric Clouds at LCL
        drawCloudBank(w, h, lclY, atmo);

        // 8. Multi-depth Precipitation + Splash Crowns
        for (let i = 0; i < precipDrops.length; i++) {
            const d = precipDrops[i];
            if (!d.active) continue;
            if (d.snow) {
                ctx.fillStyle = `rgba(255, 255, 255, ${0.6 + d.depth * 0.32})`;
                ctx.beginPath();
                ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
                ctx.fill();
            } else if (d.sleet) {
                ctx.fillStyle = 'rgba(210, 242, 255, 0.9)';
                ctx.fillRect(d.x, d.y, 2, 4);
            } else {
                ctx.strokeStyle = `rgba(218, 244, 255, ${0.42 + d.depth * 0.42})`;
                ctx.lineWidth = 1.1 + d.depth * 0.8;
                ctx.beginPath();
                ctx.moveTo(d.x, d.y);
                ctx.lineTo(d.x - 2.2 * d.depth, d.y + d.size);
                ctx.stroke();
            }
        }

        for (let i = 0; i < splashes.length; i++) {
            const s = splashes[i];
            if (!s.active) continue;
            const k = s.age / s.life;
            ctx.save();
            ctx.strokeStyle = `rgba(228, 248, 255, ${(1 - k) * 0.78})`;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.ellipse(s.x, s.y, 2 + k * s.maxR, 1 + k * (s.maxR * 0.34), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // 9. Clean Field-Guide Pill Labels
        drawLabel(atmo.T <= 0 ? 'Frozen Ocean / Lake' : 'Ocean / Lake', 16, h - 16);
        drawLabel('Evaporation ↑', 0.14 * w, 0.57 * h);
        drawLabel('Transpiration ↑', 0.42 * w, 0.52 * h);
        drawLabel('Runoff ↓', 0.62 * w, 0.51 * h);
        drawLabel('Groundwater Aquifer', 0.47 * w, 0.915 * h);

        // 10. Branching Water-Cycle Molecules + Comet Trail on Tracked Drop
        for (let i = molecules.length - 1; i >= 0; i--) {
            const m = molecules[i];
            const isVapor = m.phase === 'evaporate' || m.phase === 'transpire' || m.phase === 'cloud';
            const isIce = m.tag === 'Snowing';
            const isTracked = state.trackDrop && i === 0;

            if (isTracked && m.trail.length > 1) {
                for (let ti = 0; ti < m.trail.length - 1; ti++) {
                    const pt = m.trail[ti];
                    const frac = (ti + 1) / m.trail.length;
                    ctx.fillStyle = `rgba(246, 201, 76, ${frac * 0.45})`;
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, 1.8 + frac * 3.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            if (isTracked) {
                ctx.save();
                ctx.fillStyle = 'rgba(246, 201, 76, 0.38)';
                ctx.beginPath();
                ctx.arc(m.x, m.y, 12.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            ctx.fillStyle = isTracked ? '#f6c94c' : isIce ? '#e0f2fe' : isVapor ? 'rgba(255, 255, 255, 0.88)' : '#1e90ff';
            ctx.strokeStyle = isTracked ? '#082c42' : isVapor ? 'rgba(14, 116, 174, 0.65)' : '#0a4a79';
            ctx.lineWidth = isTracked ? 2.2 : 1.2;
            ctx.beginPath();
            ctx.arc(m.x, m.y, isTracked ? 6.5 : isVapor ? 3.8 : 4.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            if (isTracked) {
                ctx.save();
                ctx.font = '700 11px system-ui, sans-serif';
                const labelText = m.tag;
                const tw = ctx.measureText(labelText).width;
                const bx = Math.min(w - tw - 18, Math.max(8, m.x + 10));
                const by = Math.max(20, m.y - 10);
                ctx.fillStyle = 'rgba(8, 44, 66, 0.92)';
                ctx.beginPath();
                if (ctx.roundRect) ctx.roundRect(bx - 6, by - 12, tw + 12, 18, 9);
                else ctx.rect(bx - 6, by - 12, tw + 12, 18);
                ctx.fill();
                ctx.fillStyle = '#f8e299';
                ctx.fillText(labelText, bx, by + 1);
                ctx.restore();
            }
        }
    }

    const diagramLoop = window.SimKit?.loop((dt) => {
        if (!state.playing || state.mode !== 'diagram') return;
        const safeDt = Math.min(dt, 0.05);
        const atmo = computeAtmosphere();
        simTime += safeDt;
        liquidLake?.update(safeDt);
        if (liquidLake && atmo.T > 0 && Math.random() < safeDt * (0.9 + atmo.precipRate * 1.4)) {
            liquidLake.impulse(32 + Math.random() * (simW * 0.28), -7 - atmo.precipRate * 7, 24);
        }
        stepParticles(safeDt, atmo);
        renderDiagram();
    }, { el: window.SimKit?.stage(diagramStage), maxDt: 0.05 });

    function syncEnginePlayback() {
        if (state.mode === 'diagram' && state.playing) {
            diagramLoop?.resume();
        } else {
            diagramLoop?.pause();
        }

        if (wcCloudSim) {
            if (state.mode === 'particle' && state.playing && particleStageVisible) {
                if (wcCloudSim.simKitLoop && wcCloudSim.simKitLoop.resume) {
                    wcCloudSim.running = true;
                    wcCloudSim.simKitLoop.resume();
                } else {
                    wcCloudSim.start();
                }
            } else {
                wcCloudSim.stop();
            }
        }
    }

    if ('IntersectionObserver' in window && particleStage) {
        const obs = new IntersectionObserver((entries) => {
            particleStageVisible = entries.some((entry) => entry.isIntersecting);
            syncEnginePlayback();
        }, { rootMargin: '180px' });
        obs.observe(particleStage);
    } else {
        particleStageVisible = true;
    }

    [['input', el.sun, 'sun'], ['input', el.temp, 'temperature'], ['input', el.humidity, 'humidity'], ['change', el.season, 'season']].forEach(([type, node, key]) => {
        node?.addEventListener(type, (event) => {
            state[key] = type === 'change' ? event.target.value : Number(event.target.value);
            updateReadouts();
            syncCloudSim();
            if (state.mode === 'diagram') renderDiagram();
        });
    });

    presetButtons.forEach((button) => {
        button.addEventListener('click', () => {
            const p = PRESETS[button.dataset.weather];
            if (!p) return;
            Object.assign(state, p);
            if (el.sun) el.sun.value = String(p.sun);
            if (el.temp) el.temp.value = String(p.temperature);
            if (el.humidity) el.humidity.value = String(p.humidity);
            if (el.season) el.season.value = p.season;
            updateReadouts();
            syncCloudSim();
            if (state.mode === 'diagram') renderDiagram();
        });
    });

    document.getElementById('weather-save')?.addEventListener('click', () => {
        saved = { ...state, index: computeAtmosphere().tendency };
        updateReadouts();
    });

    el.toggle?.addEventListener('click', () => {
        state.playing = !state.playing;
        el.toggle.textContent = state.playing ? 'Pause Cycle' : 'Resume Cycle';
        el.toggle.setAttribute('aria-pressed', String(state.playing));
        syncEnginePlayback();
    });

    el.trackBtn?.addEventListener('click', () => {
        state.trackDrop = !state.trackDrop;
        el.trackBtn.textContent = state.trackDrop ? 'Follow 1 drop: On' : 'Follow 1 drop: Off';
        el.trackBtn.classList.toggle('is-active', state.trackDrop);
        el.trackBtn.setAttribute('aria-pressed', String(state.trackDrop));
        if (state.mode === 'diagram') renderDiagram();
    });

    el.reset?.addEventListener('click', () => {
        saved = null;
        simTime = 0;
        if (el.comparison) el.comparison.textContent = 'Save a result, change one variable, and compare.';
        state.sun = 65;
        state.temperature = 24;
        state.humidity = 55;
        state.season = 'Summer';
        state.playing = !prefersReduced;
        state.trackDrop = true;
        if (el.sun) el.sun.value = '65';
        if (el.temp) el.temp.value = '24';
        if (el.humidity) el.humidity.value = '55';
        if (el.season) el.season.value = 'Summer';
        if (el.toggle) {
            el.toggle.textContent = state.playing ? 'Pause Cycle' : 'Resume Cycle';
            el.toggle.setAttribute('aria-pressed', String(state.playing));
        }
        if (el.trackBtn) {
            el.trackBtn.textContent = 'Follow 1 drop: On';
            el.trackBtn.classList.add('is-active');
            el.trackBtn.setAttribute('aria-pressed', 'true');
        }
        updateReadouts();
        syncCloudSim();
        syncEnginePlayback();
        renderDiagram();
    });

    if (el.btnDiagram && el.btnParticle && particleStage) {
        el.btnDiagram.addEventListener('click', () => {
            state.mode = 'diagram';
            el.btnDiagram.classList.add('is-active');
            el.btnDiagram.setAttribute('aria-pressed', 'true');
            el.btnParticle.classList.remove('is-active');
            el.btnParticle.setAttribute('aria-pressed', 'false');
            diagramStage.hidden = false;
            particleStage.hidden = true;
            syncEnginePlayback();
            renderDiagram();
        });

        el.btnParticle.addEventListener('click', () => {
            state.mode = 'particle';
            el.btnParticle.classList.add('is-active');
            el.btnParticle.setAttribute('aria-pressed', 'true');
            el.btnDiagram.classList.remove('is-active');
            el.btnDiagram.setAttribute('aria-pressed', 'false');
            diagramStage.hidden = true;
            particleStage.hidden = false;
            particleStageVisible = true;

            let createdCloudSim = false;
            if (!wcCloudSim && window.CloudEngine) {
                wcCloudSim = window.CloudEngine.attach('wc-particle-canvas', {
                    preset: 'water_cycle_evaporation',
                    showLCL: true,
                    showAltitudeGuide: true,
                    interactive: true
                });
                createdCloudSim = true;
            } else if (wcCloudSim?.simKitHelper?.resize) {
                wcCloudSim.simKitHelper.resize();
            }
            syncCloudSim();
            if (createdCloudSim && wcCloudSim) {
                for (let k = 0; k < 55; k++) wcCloudSim.update(0.05);
                wcCloudSim.render();
            }
            syncEnginePlayback();
        });
    }

    if (!state.playing && el.toggle) el.toggle.textContent = 'Resume Cycle';
    el.toggle?.setAttribute('aria-pressed', String(state.playing));
    updateReadouts();
    syncCloudSim();
    renderDiagram();
    syncEnginePlayback();
}

export { initSimulation };
