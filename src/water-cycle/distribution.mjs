import { svg } from "./svg.mjs";

/* ============================================================================
   THREE-LEVEL WATER DISTRIBUTION EXPLORER (#where)
   ============================================================================ */

function initDistributionChart() {
    const canvas = document.getElementById('distribution-chart');
    const tooltip = document.getElementById('distribution-tooltip');
    const detail = document.getElementById('distribution-detail');
    const levelButtons = Array.from(document.querySelectorAll('[data-dist-level]'));
    if (!canvas) return;

    const LEVELS = [
        {
            title: 'All Earth Water',
            subtitle: '100% Global Water',
            unitLabel: "of Earth's water",
            slices: [
                {
                    label: 'Oceans', value: 96.5, color: '#0f74b8', earthPct: '96.5%', bucket: '9,650 mL',
                    desc: 'Saline ocean water stores nearly all water on Earth and drives global weather through evaporation.'
                },
                {
                    label: 'Other saline water', value: 0.9, color: '#7c6bc4', earthPct: '0.9%', bucket: '90 mL',
                    desc: 'Saline groundwater and salt lakes (such as the Great Salt Lake and Dead Sea).'
                },
                {
                    label: 'Freshwater', value: 2.5, color: '#58c5dc', earthPct: '2.5%', bucket: '250 mL', zoomTo: 1,
                    desc: 'All non-salty water on Earth — most of it is frozen in glaciers or tucked deep underground.'
                }
            ]
        },
        {
            title: 'Freshwater',
            subtitle: '2.5% of Total',
            unitLabel: 'of freshwater',
            slices: [
                {
                    label: 'Glaciers & ice caps', value: 68.7, color: '#bfe7f7', earthPct: '1.72%', bucket: '172 mL',
                    desc: 'Frozen in Antarctic & Greenland ice sheets plus mountain glaciers — the largest freshwater pool.'
                },
                {
                    label: 'Groundwater', value: 30.1, color: '#2b7cc4', earthPct: '0.75%', bucket: '75 mL',
                    desc: 'Fresh liquid water stored in underground soil pores and permeable rock aquifers.'
                },
                {
                    label: 'Surface & other', value: 1.2, color: '#0891b2', earthPct: '0.03%', bucket: '3 mL', zoomTo: 2,
                    desc: 'Permafrost, lakes, soil moisture, atmosphere, wetlands, rivers, and living things combined.'
                }
            ]
        },
        {
            title: 'Surface & Other',
            subtitle: '1.2% of Fresh',
            unitLabel: 'of surface/other fresh',
            slices: [
                {
                    label: 'Ground ice & permafrost', value: 69.0, color: '#a5c8e8', earthPct: '0.021%', bucket: '2.07 mL',
                    desc: 'Frozen ground moisture locked beneath tundra and cold high-latitude landscapes.'
                },
                {
                    label: 'Lakes', value: 20.9, color: '#1d72b8', earthPct: '0.006%', bucket: '0.63 mL',
                    desc: 'Freshwater lakes hold the majority of visible liquid surface freshwater.'
                },
                {
                    label: 'Soil moisture', value: 3.8, color: '#d49a45', earthPct: '0.0011%', bucket: '0.11 mL',
                    desc: 'Moisture clinging around soil particles that plant roots absorb.'
                },
                {
                    label: 'Atmosphere', value: 3.0, color: '#84cced', earthPct: '0.0009%', bucket: '0.09 mL',
                    desc: 'Water vapor and cloud droplets floating in Earth’s atmosphere right now.'
                },
                {
                    label: 'Swamps & marshes', value: 2.6, color: '#2f9e66', earthPct: '0.0008%', bucket: '0.08 mL',
                    desc: 'Freshwater wetlands that store floodwater and filter pollutants.'
                },
                {
                    label: 'Rivers & living things', value: 0.75, color: '#e06d53', earthPct: '0.00023%', bucket: '0.023 mL',
                    desc: 'Rivers (0.49%) plus all living organisms (0.26%) — tiny at one snapshot, yet cycling rapidly!'
                }
            ]
        }
    ];

    let levelIndex = 0;
    let selectedSliceIndex = 0;
    const bucketCanvas = document.getElementById('bucket-canvas');
    let bW = 360;
    let bH = 185;
    let bTime = 0;
    let bucketInk = window.SimKit?.theme?.colors?.().text || '#0c436b';

    let bucketReady = false;
    const bucketHelper = bucketCanvas ? window.SimKit?.canvas2d(bucketCanvas, {
        box: bucketCanvas.parentElement,
        onResize: (_, w, h) => {
            bW = w;
            bH = h;
            if (bucketReady) drawBucketScene();
        }
    }) : null;
    const bCtx = bucketHelper?.ctx || bucketCanvas?.getContext('2d');
    bucketReady = true;

    window.SimKit?.theme?.onChange?.((colors) => {
        bucketInk = colors?.text || '#0c436b';
        drawBucketScene();
    });

    function drawBucketScene() {
        if (!bCtx) return;
        const w = bW;
        const h = bH;
        const level = LEVELS[levelIndex];
        const activeSlice = level?.slices[selectedSliceIndex];
        const activeLabel = activeSlice ? activeSlice.label.toLowerCase() : '';
        bCtx.clearRect(0, 0, w, h);

        // Glass beaker dimensions on the left
        const bx = w * 0.10;
        const by = 18;
        const bw = Math.min(115, w * 0.34);
        const bh = h - 32;
        const waterTop = by + 18;
        const waterH = bh - 18;
        const slosh = Math.sin(bTime * 1.9) * 2.2;

        // Ocean 9,650 mL body (96.5%)
        const oceanH = waterH * 0.965;
        const oceanY = by + bh - oceanH;
        const ocGrad = bCtx.createLinearGradient(bx, oceanY, bx + bw, by + bh);
        ocGrad.addColorStop(0, '#1282c4');
        ocGrad.addColorStop(1, '#083f6b');
        bCtx.fillStyle = ocGrad;
        bCtx.beginPath();
        bCtx.moveTo(bx + 3, by + bh - 4);
        bCtx.lineTo(bx + 3, oceanY);
        bCtx.quadraticCurveTo(bx + bw * 0.5, oceanY + slosh, bx + bw - 3, oceanY);
        bCtx.lineTo(bx + bw - 3, by + bh - 4);
        bCtx.closePath();
        bCtx.fill();

        // Subtle saline groundwater band (90 mL)
        bCtx.fillStyle = 'rgba(124, 107, 196, 0.78)';
        bCtx.fillRect(bx + 3, oceanY - 2, bw - 6, 3);

        // Floating glacier ice cap + groundwater layer (250 mL freshwater = 2.5%)
        const freshH = Math.max(5, waterH * 0.025);
        bCtx.fillStyle = '#38bdf8';
        bCtx.fillRect(bx + 3, oceanY - 2 - freshH, bw - 6, freshH);
        // Floating crystalline glacier cubes at the top rim
        bCtx.fillStyle = 'rgba(224, 247, 255, 0.92)';
        bCtx.fillRect(bx + 10, oceanY - 6 + slosh * 0.4, 24, 6);
        bCtx.fillRect(bx + 42, oceanY - 5 - slosh * 0.4, 20, 5);

        // Glass rim, highlight & graduated mL tick marks
        bCtx.strokeStyle = 'rgba(15, 74, 114, 0.55)';
        bCtx.lineWidth = 2;
        bCtx.beginPath();
        bCtx.roundRect ? bCtx.roundRect(bx, by, bw, bh, 8) : bCtx.rect(bx, by, bw, bh);
        bCtx.stroke();

        bCtx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        bCtx.fillRect(bx + 8, by + 6, 7, bh - 12);

        bCtx.strokeStyle = 'rgba(224, 247, 255, 0.55)';
        bCtx.lineWidth = 1;
        for (let m = 1; m <= 4; m++) {
            const ty = by + bh - (waterH * m) / 5;
            bCtx.beginPath();
            bCtx.moveTo(bx + bw - 14, ty);
            bCtx.lineTo(bx + bw - 4, ty);
            bCtx.stroke();
        }

        // Highlight ring around active portion
        if (activeLabel.includes('ocean')) {
            bCtx.strokeStyle = '#f6c94c';
            bCtx.lineWidth = 2.4;
            bCtx.strokeRect(bx + 1, oceanY, bw - 2, oceanH - 1);
        } else if (activeLabel.includes('fresh') || activeLabel.includes('glacier') || activeLabel.includes('groundwater')) {
            bCtx.strokeStyle = '#f6c94c';
            bCtx.lineWidth = 2.4;
            bCtx.strokeRect(bx + 1, oceanY - 8, bw - 2, 10);
        }

        // Beaker caption (reacts live to day/night lighting)
        const isNight = document.documentElement.dataset.lighting === 'night' ||
            (!document.documentElement.dataset.lighting && window.matchMedia('(prefers-color-scheme: dark)').matches);
        const labelInk = isNight ? '#bae6fd' : '#0c436b';
        bCtx.fillStyle = labelInk;
        bCtx.font = '700 10.5px system-ui, sans-serif';
        bCtx.fillText('10 L Total', bx + 4, by - 5);

        // Magnified dropper & ~14 accessible surface-freshwater drops on the right
        const lensX = Math.max(bx + bw + 85, w * 0.68);
        const lensY = h * 0.54;
        const lensR = Math.min(54, h * 0.30);

        // Leader dashed line from top freshwater sliver to magnified lens
        bCtx.save();
        bCtx.strokeStyle = 'rgba(8, 145, 178, 0.55)';
        bCtx.setLineDash([4, 4]);
        bCtx.lineWidth = 1.4;
        bCtx.beginPath();
        bCtx.moveTo(bx + bw, oceanY - 4);
        bCtx.lineTo(lensX - lensR, lensY - 12);
        bCtx.stroke();
        bCtx.restore();

        // Lens disc
        const lensBg = bCtx.createRadialGradient(lensX - 10, lensY - 10, 4, lensX, lensY, lensR);
        lensBg.addColorStop(0, '#ffffff');
        lensBg.addColorStop(1, '#dff4ff');
        bCtx.fillStyle = lensBg;
        bCtx.beginPath();
        bCtx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
        bCtx.fill();

        bCtx.strokeStyle = (activeLabel.includes('lake') || activeLabel.includes('river') || activeLabel.includes('surface') || activeLabel.includes('swamp')) ? '#f6c94c' : '#0891b2';
        bCtx.lineWidth = 2.5;
        bCtx.stroke();

        // Glass pipette tip + 14 sparkling drops inside lens
        bCtx.fillStyle = 'rgba(148, 163, 184, 0.45)';
        bCtx.beginPath();
        bCtx.moveTo(lensX - 5, lensY - lensR + 4);
        bCtx.lineTo(lensX + 5, lensY - lensR + 4);
        bCtx.lineTo(lensX + 1.5, lensY - lensR + 20);
        bCtx.lineTo(lensX - 1.5, lensY - lensR + 20);
        bCtx.closePath();
        bCtx.fill();

        const dropPhase = (bTime * 1.4) % 1;
        for (let i = 0; i < 14; i++) {
            const row = Math.floor(i / 5);
            const col = i % 5;
            const dx = lensX - 24 + col * 12 + (row % 2) * 5;
            const dy = lensY - 4 + row * 12 + Math.sin(bTime * 2.5 + i) * 1.2;
            const dGrad = bCtx.createRadialGradient(dx - 1, dy - 1, 0.5, dx, dy, 3.6);
            dGrad.addColorStop(0, '#e0f7ff');
            dGrad.addColorStop(1, '#0284c7');
            bCtx.fillStyle = dGrad;
            bCtx.beginPath();
            bCtx.arc(dx, dy, 3.4, 0, Math.PI * 2);
            bCtx.fill();
        }

        // Falling drop from pipette tip
        const fallY = (lensY - lensR + 22) + dropPhase * 16;
        bCtx.fillStyle = '#0ea5e9';
        bCtx.beginPath();
        bCtx.arc(lensX, fallY, 2.8, 0, Math.PI * 2);
        bCtx.fill();

        bCtx.fillStyle = labelInk;
        bCtx.font = '700 10.5px system-ui, sans-serif';
        bCtx.textAlign = 'center';
        bCtx.fillText('Lakes & rivers: ~0.7 mL (~14 drops!)', lensX, by - 5);
        bCtx.textAlign = 'left';
    }

    if (bucketCanvas) {
        window.SimKit?.loop((dt) => {
            bTime += Math.min(dt, 0.05);
            drawBucketScene();
        }, { el: window.SimKit?.stage(bucketCanvas), maxDt: 0.05 });
    }

    function renderDetail() {
        const level = LEVELS[levelIndex];
        const slice = level.slices[selectedSliceIndex] || level.slices[0];
        if (tooltip) {
            tooltip.textContent = `${slice.label}: ${slice.value}% ${level.unitLabel} (${slice.earthPct} of all Earth water).`;
        }
        drawBucketScene();
        if (!detail) return;
        detail.replaceChildren();
        const heading = document.createElement('h4');
        heading.textContent = `${slice.label} — ${slice.value}% ${level.unitLabel}`;
        const stats = document.createElement('p');
        stats.innerHTML = `<strong>Share of all Earth water:</strong> ${slice.earthPct} &nbsp;·&nbsp; <strong>In a 10 L bucket:</strong> ${slice.bucket}`;
        const desc = document.createElement('p');
        desc.textContent = slice.desc;
        detail.append(heading, stats, desc);

        if (typeof slice.zoomTo === 'number') {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sim-button';
            btn.textContent = `Zoom into ${slice.label} →`;
            btn.addEventListener('click', () => setLevel(slice.zoomTo));
            detail.appendChild(btn);
        }
    }

    function setLevel(nextLevel) {
        levelIndex = Math.max(0, Math.min(LEVELS.length - 1, nextLevel));
        selectedSliceIndex = 0;
        levelButtons.forEach((btn) => {
            const active = Number(btn.dataset.distLevel) === levelIndex;
            btn.classList.toggle('is-active', active);
            btn.classList.toggle('reset', !active);
            btn.setAttribute('aria-selected', String(active));
        });
        renderChart();
    }

    function renderChart() {
        const level = LEVELS[levelIndex];
        const legend = document.getElementById('distribution-legend');
        canvas.innerHTML = '';

        const defs = svg('defs');
        level.slices.forEach((slice, idx) => {
            const grad = svg('linearGradient', { id: `dist-grad-${levelIndex}-${idx}`, x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
            grad.appendChild(svg('stop', { offset: '0%', 'stop-color': slice.color, 'stop-opacity': '0.92' }));
            grad.appendChild(svg('stop', { offset: '100%', 'stop-color': slice.color, 'stop-opacity': '1' }));
            defs.appendChild(grad);
        });
        canvas.appendChild(defs);

        const cx = 210;
        const cy = 160;
        const radius = 108;
        let startAngle = -Math.PI / 2;
        const pendingLabels = [];

        level.slices.forEach((slice, idx) => {
            const sweep = (slice.value / 100) * Math.PI * 2;
            const endAngle = startAngle + sweep;
            const midAngle = startAngle + sweep / 2;
            const isSelected = idx === selectedSliceIndex;
            const offset = isSelected ? 6 : 0;
            const ox = Math.cos(midAngle) * offset;
            const oy = Math.sin(midAngle) * offset;

            const node = svg('path', {
                d: describeArcSlice(cx + ox, cy + oy, radius, startAngle, endAngle),
                fill: `url(#dist-grad-${levelIndex}-${idx})`,
                stroke: isSelected ? '#082c42' : '#ffffff',
                'stroke-width': isSelected ? 2.5 : 1.5,
                class: 'distribution-chart-slice',
                tabindex: 0,
                role: 'button',
                'aria-label': `${slice.label}: ${slice.value}% ${level.unitLabel}`
            });

            const selectSlice = () => {
                selectedSliceIndex = idx;
                renderChart();
            };

            node.addEventListener('mouseenter', () => {
                if (tooltip) tooltip.textContent = `${slice.label}: ${slice.value}% ${level.unitLabel} (${slice.earthPct} of all Earth water).`;
            });
            node.addEventListener('focus', selectSlice);
            node.addEventListener('click', selectSlice);
            node.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    selectSlice();
                }
            });
            canvas.appendChild(node);

            if (slice.value >= 12) {
                const labelRadius = radius - 26;
                const labelX = cx + ox + Math.cos(midAngle) * labelRadius;
                const labelY = cy + oy + Math.sin(midAngle) * labelRadius;
                pendingLabels.push({
                    x: labelX,
                    y: labelY,
                    label: slice.label === 'Ground ice & permafrost' ? 'Permafrost' : slice.label,
                    value: `${slice.value}%`
                });
            }

            startAngle = endAngle;
        });

        canvas.appendChild(svg('circle', { cx, cy, r: 52, fill: '#ffffff', stroke: '#cfe3f3', 'stroke-width': 1.5 }));
        canvas.appendChild(svg('text', { x: cx, y: cy - 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#0c436b' }, level.title));
        canvas.appendChild(svg('text', { x: cx, y: cy + 13, 'text-anchor': 'middle', 'font-size': 10, fill: '#4b6c84' }, level.subtitle));

        pendingLabels.forEach((item) => {
            canvas.appendChild(svg('text', {
                x: item.x, y: item.y, 'text-anchor': 'middle', 'font-size': 11.5, fill: '#0b2b40', 'font-weight': 700,
                'paint-order': 'stroke', stroke: '#f5fbff', 'stroke-width': 3.2
            }, item.label));
            canvas.appendChild(svg('text', {
                x: item.x, y: item.y + 14, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#1e4663', 'font-weight': 700,
                'paint-order': 'stroke', stroke: '#f5fbff', 'stroke-width': 3.2
            }, item.value));
        });

        if (legend) {
            legend.replaceChildren();
            level.slices.forEach((slice, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = `wc-legend-item${idx === selectedSliceIndex ? ' is-active' : ''}`;
                btn.setAttribute('role', 'listitem');
                btn.setAttribute('aria-pressed', String(idx === selectedSliceIndex));
                btn.innerHTML = `<span class="wc-legend-swatch" style="background:${slice.color}"></span><span>${slice.label} (${slice.value}%)</span>`;
                btn.addEventListener('click', () => {
                    selectedSliceIndex = idx;
                    renderChart();
                });
                legend.appendChild(btn);
            });
        }
        renderDetail();
    }

    levelButtons.forEach((btn) => {
        btn.addEventListener('click', () => setLevel(Number(btn.dataset.distLevel)));
    });
    setLevel(0);
}

function describeArcSlice(cx, cy, r, start, end) {
    const startX = cx + r * Math.cos(start);
    const startY = cy + r * Math.sin(start);
    const endX = cx + r * Math.cos(end);
    const endY = cy + r * Math.sin(end);
    const largeArc = end - start > Math.PI ? 1 : 0;
    return `M ${cx} ${cy} L ${startX} ${startY} A ${r} ${r} 0 ${largeArc} 1 ${endX} ${endY} Z`;
}

export { initDistributionChart };
