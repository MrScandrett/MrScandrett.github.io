(() => {
  'use strict';

  const Core = window.GameTheoryCore;
  if (!Core) return;

  const {
    PRESETS,
    solve2x2,
    inspectCell,
    expectedPayoffsVsMix,
    STRATEGIES,
    pdPayoff,
    strategyNextHint,
    buildPayoffMatrix,
    summarizeRoundRobin,
    runEvolution,
    getSequentialModel,
    simulateAuction,
    DEFAULT_MATCHING_CASE,
    runGaleShapley
  } = Core;

  /* ================================================================
     Shared Theme Helpers (SimKit + high-contrast palettes)
     ================================================================ */
  const LIGHT_PALETTE = ['#0071e3', '#c2410c', '#15803d', '#7e22ce', '#0f766e', '#b91c1c', '#a16207', '#be185d'];
  const DARK_PALETTE = ['#38bdf8', '#fb923c', '#4ade80', '#c084fc', '#2dd4bf', '#f87171', '#facc15', '#e879f9'];

  function getThemeColors() {
    return window.SimKit ? window.SimKit.theme.colors() : {
      bg: '#f5f5f7', text: '#1d1d1f', textMuted: '#6e6e73', accent: '#0071e3'
    };
  }

  function isDarkTheme(colors) {
    if (document.documentElement.dataset.lighting === 'night') return true;
    const bg = (colors && colors.bg) || '';
    const m = bg.match(/^#([0-9a-f]{6})$/i);
    if (m) {
      const n = parseInt(m[1], 16);
      const r = (n >> 16) & 255;
      const g = (n >> 8) & 255;
      const b = n & 255;
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.4;
    }
    return false;
  }

  function getLinePalette(colors) {
    return isDarkTheme(colors) ? DARK_PALETTE : LIGHT_PALETTE;
  }

  /* ================================================================
     1. 2x2 Strategic Matrix Explorer & Mixed-Strategy Chart
     ================================================================ */
  (() => {
    const table = document.getElementById('matrix-table');
    if (!table) return;

    let currentPresetKey = 'pd';
    let currentGame = structuredClone(PRESETS.pd);
    let isCustom = false;
    let inspectSide = 'partner';
    let fixedIdx = 0;
    let showSolutions = true;
    let selectedCell = null;

    const presetButtons = document.querySelectorAll('[data-preset]');
    const sideButtons = document.querySelectorAll('[data-inspect-side]');
    const fixedButtons = document.querySelectorAll('[data-fixed-idx]');
    const toggleSolBtn = document.getElementById('toggle-matrix-solutions');
    const storyEl = document.getElementById('preset-story');
    const bestRespEl = document.getElementById('best-response');
    const deviationEl = document.getElementById('cell-deviation-readout');
    const customShiftsEl = document.getElementById('custom-shifts');

    const mixSlider = document.getElementById('mix-q-slider');
    const mixLabel = document.getElementById('mix-q-label');
    const mixReadout = document.getElementById('mix-q-readout');
    const mixCanvas = document.getElementById('mixed-chart');

    const inputIds = [
      ['payoff-00-r', 'payoff-00-c'],
      ['payoff-01-r', 'payoff-01-c'],
      ['payoff-10-r', 'payoff-10-c'],
      ['payoff-11-r', 'payoff-11-c']
    ];

    let mixSurface = null;
    let themeColors = getThemeColors();

    function syncInputsFromMatrix() {
      const coords = [[0, 0], [0, 1], [1, 0], [1, 1]];
      coords.forEach(([r, c], idx) => {
        const elR = document.getElementById(inputIds[idx][0]);
        const elC = document.getElementById(inputIds[idx][1]);
        if (elR) elR.value = currentGame.matrix[r][c][0];
        if (elC) elC.value = currentGame.matrix[r][c][1];
      });
      const labels = [
        `${currentGame.rows[0]} / ${currentGame.cols[0]}`,
        `${currentGame.rows[0]} / ${currentGame.cols[1]}`,
        `${currentGame.rows[1]} / ${currentGame.cols[0]}`,
        `${currentGame.rows[1]} / ${currentGame.cols[1]}`
      ];
      ['custom-label-00', 'custom-label-01', 'custom-label-10', 'custom-label-11'].forEach((id, i) => {
        const el = document.getElementById(id);
        if (el) el.textContent = labels[i];
      });
    }

    function renderQuickTransforms() {
      if (!customShiftsEl) return;
      customShiftsEl.replaceChildren();
      const transforms = PRESETS[currentPresetKey]?.transforms || [];
      transforms.forEach(tr => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = tr.label;
        btn.addEventListener('click', () => {
          currentGame.matrix = structuredClone(tr.matrix);
          isCustom = true;
          syncInputsFromMatrix();
          renderMatrix();
        });
        customShiftsEl.append(btn);
      });
    }

    function updateInspectorControls() {
      const rName = currentGame.rowPlayer || 'You';
      const cName = currentGame.colPlayer || 'Partner';
      sideButtons.forEach(btn => {
        const side = btn.dataset.inspectSide;
        btn.setAttribute('aria-pressed', String(side === inspectSide));
        btn.textContent = side === 'partner' ? `Hold ${cName}’s move fixed` : `Hold ${rName}’s move fixed`;
      });
      fixedButtons.forEach((btn, idx) => {
        btn.setAttribute('aria-pressed', String(idx === fixedIdx));
        if (inspectSide === 'partner') {
          btn.textContent = `${cName}: ${currentGame.cols[idx]}`;
          btn.dataset.partner = idx === 0 ? 'help' : 'hold';
        } else {
          btn.textContent = `${rName}: ${currentGame.rows[idx]}`;
        }
      });
    }

    function renderDeviationBox() {
      if (!deviationEl) return;
      if (!selectedCell) {
        deviationEl.textContent = 'Click any cell above to test whether either player can gain by switching moves alone.';
        return;
      }
      const [r, c] = selectedCell;
      const info = inspectCell(currentGame.matrix, r, c);
      const rName = currentGame.rowPlayer || 'You';
      const cName = currentGame.colPlayer || 'Partner';
      const rowChoice = currentGame.rows[r];
      const altRowChoice = currentGame.rows[1 - r];
      const colChoice = currentGame.cols[c];
      const altColChoice = currentGame.cols[1 - c];

      const rowVerb = info.rowGain > 0
        ? `gains +${info.rowGain} by switching to ${altRowChoice}`
        : info.rowGain < 0
          ? `loses ${Math.abs(info.rowGain)} by switching to ${altRowChoice}`
          : `ties (${info.altRow}) by switching to ${altRowChoice}`;
      const colVerb = info.colGain > 0
        ? `gains +${info.colGain} by switching to ${altColChoice}`
        : info.colGain < 0
          ? `loses ${Math.abs(info.colGain)} by switching to ${altColChoice}`
          : `ties (${info.altCol}) by switching to ${altColChoice}`;

      const verdict = info.isNash
        ? 'Result: Nash equilibrium — neither player can improve by deviating alone.'
        : 'Result: Not a Nash equilibrium — at least one player has an incentive to switch.';

      deviationEl.textContent =
        `Selected (${rowChoice}, ${colChoice}) → (${info.uRow}, ${info.uCol}): ` +
        `${rName} ${rowVerb}; ${cName} ${colVerb}. ${verdict}`;
    }

    function drawMixedChart(analysis) {
      if (!mixSlider || !mixLabel || !mixReadout) return;
      const qPct = Number(mixSlider.value);
      const q = qPct / 100;
      const cName = currentGame.colPlayer || 'Partner';
      const rName = currentGame.rowPlayer || 'You';
      mixLabel.textContent = `${cName} mixes: ${qPct}% ${currentGame.cols[0]} / ${100 - qPct}% ${currentGame.cols[1]}`;

      const ev = expectedPayoffsVsMix(currentGame.matrix, q);
      const diff = ev.row0 - ev.row1;
      let mixChoiceText = '';
      if (Math.abs(diff) < 0.02) {
        mixChoiceText = `${rName} is indifferent between ${currentGame.rows[0]} and ${currentGame.rows[1]}!`;
      } else if (diff > 0) {
        mixChoiceText = `${rName}’s best response is ${currentGame.rows[0]}.`;
      } else {
        mixChoiceText = `${rName}’s best response is ${currentGame.rows[1]}.`;
      }
      const eqNote = analysis.mixed
        ? ` Indifference point q* = ${Math.round(analysis.mixed.q * 100)}% ${currentGame.cols[0]}.`
        : ' Lines do not cross strictly inside (0%, 100%).';
      mixReadout.textContent =
        `Expected payoff for ${rName}: ${currentGame.rows[0]} = ${ev.row0.toFixed(2)}, ${currentGame.rows[1]} = ${ev.row1.toFixed(2)}. ${mixChoiceText}${eqNote}`;

      if (!mixSurface || !mixCanvas) return;
      const { ctx, width, height } = mixSurface;
      if (width < 10 || height < 10) return;

      const palette = getLinePalette(themeColors);
      const c0 = palette[0];
      const c1 = palette[1];

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = themeColors.bg;
      ctx.fillRect(0, 0, width, height);

      const pad = { top: 30, right: 20, bottom: 30, left: 46 };
      const plotW = Math.max(40, width - pad.left - pad.right);
      const plotH = Math.max(40, height - pad.top - pad.bottom);

      const vals = [
        currentGame.matrix[0][0][0],
        currentGame.matrix[0][1][0],
        currentGame.matrix[1][0][0],
        currentGame.matrix[1][1][0]
      ];
      let yMin = Math.min(...vals, 0);
      let yMax = Math.max(...vals, 1);
      if (yMax - yMin < 2) { yMin -= 1; yMax += 1; }
      const yPad = (yMax - yMin) * 0.12;
      yMin -= yPad;
      yMax += yPad;

      const xPos = prob => pad.left + prob * plotW;
      const yPos = v => pad.top + plotH - ((v - yMin) / (yMax - yMin)) * plotH;

      // Grid lines
      ctx.strokeStyle = themeColors.textMuted;
      ctx.lineWidth = 1;
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      for (let i = 0; i <= 4; i++) {
        const val = yMin + ((yMax - yMin) * i) / 4;
        const y = yPos(val);
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = themeColors.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(val.toFixed(1).replace(/\.0$/, ''), pad.left - 8, y);
      }

      // X-axis ticks
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      [0, 0.25, 0.5, 0.75, 1].forEach(prob => {
        ctx.fillStyle = themeColors.textMuted;
        ctx.fillText(`${Math.round(prob * 100)}%`, xPos(prob), pad.top + plotH + 7);
      });

      // Row 0 expected payoff line
      const r0Start = currentGame.matrix[0][1][0]; // q = 0
      const r0End = currentGame.matrix[0][0][0];   // q = 1
      ctx.strokeStyle = c0;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(xPos(0), yPos(r0Start));
      ctx.lineTo(xPos(1), yPos(r0End));
      ctx.stroke();

      // Row 1 expected payoff line
      const r1Start = currentGame.matrix[1][1][0]; // q = 0
      const r1End = currentGame.matrix[1][0][0];   // q = 1
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(xPos(0), yPos(r1Start));
      ctx.lineTo(xPos(1), yPos(r1End));
      ctx.stroke();

      // Slider vertical marker
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = themeColors.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(xPos(q), pad.top);
      ctx.lineTo(xPos(q), pad.top + plotH);
      ctx.stroke();
      ctx.restore();

      // Dots at slider q
      ctx.fillStyle = c0;
      ctx.beginPath();
      ctx.arc(xPos(q), yPos(ev.row0), 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(xPos(q), yPos(ev.row1), 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Indifference crossover q*
      if (analysis.mixed) {
        const qStar = analysis.mixed.q;
        const euStar = analysis.mixed.euRow;
        ctx.fillStyle = themeColors.text;
        ctx.beginPath();
        ctx.arc(xPos(qStar), yPos(euStar), 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '700 11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = qStar > 0.72 ? 'right' : 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(`q*=${Math.round(qStar * 100)}%`, xPos(qStar) + (qStar > 0.72 ? -8 : 8), yPos(euStar) - 6);
      }

      // Top legend
      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c0;
      ctx.fillRect(pad.left, 13, 12, 4);
      ctx.fillStyle = themeColors.text;
      ctx.fillText(`E(${currentGame.rows[0]})`, pad.left + 16, 15);

      const offset2 = pad.left + Math.max(96, currentGame.rows[0].length * 7 + 44);
      ctx.fillStyle = c1;
      ctx.fillRect(offset2, 13, 12, 4);
      ctx.fillStyle = themeColors.text;
      ctx.fillText(`E(${currentGame.rows[1]})`, offset2 + 16, 15);
    }

    function renderMatrix() {
      const analysis = solve2x2(currentGame.matrix);
      const rName = currentGame.rowPlayer || 'You';
      const cName = currentGame.colPlayer || 'Partner';

      document.getElementById('row-player-title').textContent = currentGame.rowTitle;
      document.getElementById('col-player-title').textContent = currentGame.colTitle;
      document.getElementById('row-label-0').textContent = currentGame.rows[0];
      document.getElementById('row-label-1').textContent = currentGame.rows[1];
      document.getElementById('col-label-0').textContent = currentGame.cols[0];
      document.getElementById('col-label-1').textContent = currentGame.cols[1];
      storyEl.textContent = isCustom
        ? `Custom Payoff Matrix (based on ${currentGame.name}): edit any payoff below to test how incentives reshape equilibria.`
        : currentGame.story;

      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const cell = table.querySelector(`td[data-r="${r}"][data-c="${c}"]`);
          if (!cell) continue;
          const scoreEl = cell.querySelector('.gt-cell-score');
          const badgesEl = cell.querySelector('.gt-cell-badges');

          scoreEl.replaceChildren();
          const spanR = document.createElement('span');
          spanR.className = 'gt-payoff-num';
          if (showSolutions && analysis.rowBR[c].includes(r)) spanR.classList.add('is-br');
          spanR.textContent = String(currentGame.matrix[r][c][0]);

          const spanC = document.createElement('span');
          spanC.className = 'gt-payoff-num';
          if (showSolutions && analysis.colBR[r].includes(c)) spanC.classList.add('is-br');
          spanC.textContent = String(currentGame.matrix[r][c][1]);

          scoreEl.append(spanR, document.createTextNode(', '), spanC);
          badgesEl.replaceChildren();

          const isNash = analysis.pureNE.some(([nr, nc]) => nr === r && nc === c);
          const isPareto = analysis.pareto.some(([pr, pc]) => pr === r && pc === c);

          if (showSolutions && isNash) {
            const b = document.createElement('span');
            b.className = 'gt-badge gt-badge-nash';
            b.textContent = '★ Nash';
            badgesEl.append(b);
          }
          if (showSolutions && isPareto) {
            const b = document.createElement('span');
            b.className = 'gt-badge';
            b.textContent = '✓ Pareto';
            badgesEl.append(b);
          }

          const highlighted = inspectSide === 'partner' ? c === fixedIdx : r === fixedIdx;
          cell.classList.toggle('gt-selected', highlighted);
          const isPicked = selectedCell && selectedCell[0] === r && selectedCell[1] === c;
          cell.classList.toggle('gt-cell-active', Boolean(isPicked));
          cell.setAttribute('aria-label', `${currentGame.rows[r]}, ${currentGame.cols[c]}: ${rName} ${currentGame.matrix[r][c][0]}, ${cName} ${currentGame.matrix[r][c][1]}`);
        }
      }

      if (inspectSide === 'partner') {
        const s0 = currentGame.matrix[0][fixedIdx][0];
        const s1 = currentGame.matrix[1][fixedIdx][0];
        const br = analysis.rowBR[fixedIdx];
        const brLabel = br.length === 2
          ? `either ${currentGame.rows[0]} or ${currentGame.rows[1]} (tie)`
          : currentGame.rows[br[0]];
        const domSuffix = analysis.rowDom !== null
          ? ` ${currentGame.rows[analysis.rowDom]} is strictly dominant in this matrix.`
          : analysis.rowWeakDom !== null
            ? ` ${currentGame.rows[analysis.rowWeakDom]} is weakly dominant.`
            : '';
        bestRespEl.textContent =
          `Compare ${rName}’s points against ${cName}’s "${currentGame.cols[fixedIdx]}": ${currentGame.rows[0]} earns ${s0}; ${currentGame.rows[1]} earns ${s1}. Best response: ${brLabel}.${domSuffix}`;
      } else {
        const s0 = currentGame.matrix[fixedIdx][0][1];
        const s1 = currentGame.matrix[fixedIdx][1][1];
        const br = analysis.colBR[fixedIdx];
        const brLabel = br.length === 2
          ? `either ${currentGame.cols[0]} or ${currentGame.cols[1]} (tie)`
          : currentGame.cols[br[0]];
        bestRespEl.textContent =
          `Compare ${cName}’s points against ${rName}’s "${currentGame.rows[fixedIdx]}": ${currentGame.cols[0]} earns ${s0}; ${currentGame.cols[1]} earns ${s1}. ${cName}’s best response: ${brLabel}.`;
      }

      document.getElementById('diag-dom-you').textContent =
        analysis.rowDom !== null
          ? `${currentGame.rows[analysis.rowDom]} (strict)`
          : analysis.rowWeakDom !== null
            ? `${currentGame.rows[analysis.rowWeakDom]} (weak)`
            : 'None';
      document.getElementById('diag-dom-partner').textContent =
        analysis.colDom !== null
          ? `${currentGame.cols[analysis.colDom]} (strict)`
          : analysis.colWeakDom !== null
            ? `${currentGame.cols[analysis.colWeakDom]} (weak)`
            : 'None';
      document.getElementById('diag-pure-ne').textContent =
        analysis.pureNE.length
          ? analysis.pureNE.map(([r, c]) => `(${currentGame.rows[r]}, ${currentGame.cols[c]})`).join(' · ')
          : 'None (no pure NE)';
      document.getElementById('diag-mixed-ne').textContent =
        analysis.mixed
          ? `${rName} ${Math.round(analysis.mixed.p * 100)}% ${currentGame.rows[0]} · ${cName} ${Math.round(analysis.mixed.q * 100)}% ${currentGame.cols[0]} (E=${analysis.mixed.euRow.toFixed(2)}, ${analysis.mixed.euCol.toFixed(2)})`
          : 'None (pure dominance / boundary)';
      document.getElementById('diag-pareto').textContent =
        analysis.pareto.map(([r, c]) => `(${currentGame.rows[r]}, ${currentGame.cols[c]})`).join(' · ');

      const takeawayEl = document.getElementById('diag-takeaway');
      if (!isCustom) {
        takeawayEl.textContent = currentGame.takeaway;
      } else if (analysis.pureNE.length === 0 && analysis.mixed) {
        takeawayEl.textContent = 'Custom analysis: no pure Nash equilibrium exists, so players must randomize via the mixed equilibrium above to avoid exploitation.';
      } else if (analysis.pureNE.length === 2) {
        takeawayEl.textContent = 'Custom analysis: two pure equilibria exist. Check whether both yield equal payoffs (Coordination), one dominates both players (Stag Hunt), or players prefer opposite moves (Hawk–Dove).';
      } else if (analysis.pureNE.length === 1) {
        const [nr, nc] = analysis.pureNE[0];
        const neIsPareto = analysis.pareto.some(([pr, pc]) => pr === nr && pc === nc);
        takeawayEl.textContent = neIsPareto
          ? `Custom analysis: the unique Nash equilibrium (${currentGame.rows[nr]}, ${currentGame.cols[nc]}) is also Pareto efficient—individual and collective incentives align.`
          : `Custom analysis: (${currentGame.rows[nr]}, ${currentGame.cols[nc]}) is a Nash equilibrium yet NOT Pareto efficient—a classic social dilemma gap!`;
      } else {
        takeawayEl.textContent = 'Custom analysis updated above.';
      }

      renderDeviationBox();
      drawMixedChart(analysis);
    }

    function applyCustomFromInputs() {
      const coords = [[0, 0], [0, 1], [1, 0], [1, 1]];
      coords.forEach(([r, c], idx) => {
        const vR = Number(document.getElementById(inputIds[idx][0]).value);
        const vC = Number(document.getElementById(inputIds[idx][1]).value);
        currentGame.matrix[r][c] = [Number.isFinite(vR) ? vR : 0, Number.isFinite(vC) ? vC : 0];
      });
      isCustom = true;
      renderMatrix();
    }

    function loadPreset(key) {
      currentPresetKey = key;
      currentGame = structuredClone(PRESETS[key]);
      isCustom = false;
      selectedCell = null;
      presetButtons.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.preset === key)));
      syncInputsFromMatrix();
      renderQuickTransforms();
      updateInspectorControls();
      renderMatrix();
    }

    if (mixCanvas && window.SimKit) {
      mixSurface = window.SimKit.canvas2d(mixCanvas, {
        height: 195,
        onResize: () => drawMixedChart(solve2x2(currentGame.matrix))
      });
      window.SimKit.theme.onChange(colors => {
        themeColors = colors;
        drawMixedChart(solve2x2(currentGame.matrix));
      });
    }

    presetButtons.forEach(btn => {
      btn.addEventListener('click', () => loadPreset(btn.dataset.preset));
    });

    toggleSolBtn?.addEventListener('click', () => {
      showSolutions = !showSolutions;
      toggleSolBtn.setAttribute('aria-pressed', String(showSolutions));
      toggleSolBtn.textContent = showSolutions ? 'Show best responses & Nash' : 'Hide solutions (quiz mode)';
      renderMatrix();
    });

    table.querySelectorAll('td[data-r][data-c]').forEach(td => {
      const pick = () => {
        selectedCell = [Number(td.dataset.r), Number(td.dataset.c)];
        renderMatrix();
      };
      td.addEventListener('click', pick);
      td.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pick();
        }
      });
    });

    sideButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        inspectSide = btn.dataset.inspectSide;
        updateInspectorControls();
        renderMatrix();
      });
    });

    fixedButtons.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        fixedIdx = idx;
        updateInspectorControls();
        renderMatrix();
      });
    });

    mixSlider?.addEventListener('input', () => drawMixedChart(solve2x2(currentGame.matrix)));

    inputIds.flat().forEach(id => {
      document.getElementById(id)?.addEventListener('input', applyCustomFromInputs);
    });
    document.getElementById('apply-custom')?.addEventListener('click', applyCustomFromInputs);
    document.getElementById('reset-preset')?.addEventListener('click', () => loadPreset(currentPresetKey));

    loadPreset('pd');
  })();

  /* ================================================================
     2. Repeated Dilemma Lab + SimKit Trajectory Canvas
     ================================================================ */
  (() => {
    const partnerEl = document.getElementById('opponent');
    const horizonEl = document.getElementById('game-horizon');
    const noiseEl = document.getElementById('game-noise');
    const historyEl = document.getElementById('history');
    const statusEl = document.getElementById('game-status');
    const insightEl = document.getElementById('game-insight');
    const roundsBar = document.getElementById('rounds-bar');
    const helpBtn = document.getElementById('help');
    const holdBtn = document.getElementById('hold');
    const chartCanvas = document.getElementById('repeated-chart');
    if (!partnerEl || !historyEl || !helpBtn || !holdBtn) return;

    const labels = { help: 'Help', hold: 'Hold back' };
    let round = 0;
    let maxRounds = 8;
    let finished = false;
    let yours = 0;
    let theirs = 0;
    let yourObsHist = [];
    let partnerObsHist = [];
    let trajectory = [{ r: 0, you: 0, partner: 0 }];

    let seed = 1337;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    function computeHorizon() {
      if (horizonEl && horizonEl.value === 'indefinite') {
        let len = 6;
        while (len < 16 && rand() < 0.75) len++;
        return len;
      }
      return 8;
    }

    let chartSurface = null;
    let themeColors = getThemeColors();

    function drawChart() {
      if (!chartSurface || !chartCanvas) return;
      const { ctx, width, height } = chartSurface;
      if (width < 10 || height < 10) return;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = themeColors.bg;
      ctx.fillRect(0, 0, width, height);

      const compactLegend = width < 390;
      const pad = { top: compactLegend ? 46 : 34, right: 24, bottom: 34, left: 48 };
      const plotW = Math.max(40, width - pad.left - pad.right);
      const plotH = Math.max(40, height - pad.top - pad.bottom);

      // Never leak hidden maxRounds when indefinite mode is still in progress.
      const isIndef = horizonEl && horizonEl.value === 'indefinite';
      const maxX = isIndef
        ? (finished ? Math.max(8, round) : Math.max(8, round + 2))
        : 8;
      const maxVal = Math.max(24, maxX * 3, ...trajectory.map(d => Math.max(d.you, d.partner)));
      const yMax = Math.ceil(maxVal / 6) * 6;

      const xPos = r => pad.left + (r / maxX) * plotW;
      const yPos = v => pad.top + plotH - (v / yMax) * plotH;

      ctx.strokeStyle = themeColors.textMuted;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1;
      for (let t = 0; t <= 4; t++) {
        const val = (yMax * t) / 4;
        const y = yPos(val);
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = themeColors.textMuted;
      ctx.font = '12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let t = 0; t <= 4; t++) {
        const val = Math.round((yMax * t) / 4);
        ctx.fillText(String(val), pad.left - 8, yPos(val));
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let r = 0; r <= maxX; r += maxX > 10 ? 2 : 1) {
        ctx.fillText(String(r), xPos(r), pad.top + plotH + 8);
      }

      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = themeColors.textMuted;
      ctx.lineWidth = 1.75;
      ctx.beginPath();
      ctx.moveTo(xPos(0), yPos(0));
      ctx.lineTo(xPos(maxX), yPos(maxX * 3));
      ctx.stroke();
      ctx.restore();

      ctx.font = '600 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const legY = 15;
      ctx.fillStyle = themeColors.accent;
      ctx.fillRect(pad.left, legY - 3, 14, 4);
      ctx.fillStyle = themeColors.text;
      ctx.fillText('You', pad.left + 19, legY);

      ctx.fillStyle = themeColors.text;
      ctx.fillRect(pad.left + 64, legY - 3, 14, 4);
      ctx.fillText('Partner', pad.left + 83, legY);

      ctx.fillStyle = themeColors.textMuted;
      if (compactLegend) {
        ctx.fillText('--- Mutual Help (3/rd)', pad.left, legY + 18);
      } else {
        ctx.fillText('--- Mutual Help (3/rd)', pad.left + 148, legY);
      }

      if (trajectory.length <= 1) {
        ctx.fillStyle = themeColors.textMuted;
        ctx.textAlign = 'center';
        ctx.font = '13px system-ui, -apple-system, sans-serif';
        ctx.fillText('Play Round 1 to trace scores against the Mutual-Help benchmark.', pad.left + plotW / 2, pad.top + plotH / 2);
        return;
      }

      ctx.strokeStyle = themeColors.text;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      trajectory.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(xPos(pt.r), yPos(pt.partner));
        else ctx.lineTo(xPos(pt.r), yPos(pt.partner));
      });
      ctx.stroke();

      ctx.strokeStyle = themeColors.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      trajectory.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(xPos(pt.r), yPos(pt.you));
        else ctx.lineTo(xPos(pt.r), yPos(pt.you));
      });
      ctx.stroke();

      trajectory.forEach(pt => {
        ctx.fillStyle = themeColors.text;
        ctx.beginPath();
        ctx.arc(xPos(pt.r), yPos(pt.partner), 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = themeColors.accent;
        ctx.beginPath();
        ctx.arc(xPos(pt.r), yPos(pt.you), 4, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (chartCanvas && window.SimKit) {
      chartSurface = window.SimKit.canvas2d(chartCanvas, {
        height: 240,
        onResize: drawChart
      });
      window.SimKit.theme.onChange(colors => {
        themeColors = colors;
        drawChart();
      });
    }

    function syncRoundsBar() {
      if (!roundsBar) return;
      const dotsNeeded = horizonEl && horizonEl.value === 'indefinite' ? Math.max(8, round + (finished ? 0 : 1)) : 8;
      if (roundsBar.children.length !== dotsNeeded) {
        roundsBar.replaceChildren();
        for (let i = 0; i < dotsNeeded; i++) {
          roundsBar.append(document.createElement('span'));
        }
      }
      [...roundsBar.children].forEach((dot, idx) => {
        dot.toggleAttribute('data-played', idx < round);
      });
      const labelTotal = horizonEl && horizonEl.value === 'indefinite'
        ? (finished ? `${round}` : `${round}+`)
        : '8';
      roundsBar.setAttribute('aria-label', `${round} of ${labelTotal} rounds completed`);
    }

    function updateDisplay(action, other, note) {
      document.getElementById('your-total').textContent = yours;
      document.getElementById('partner-total').textContent = theirs;
      document.getElementById('shared-total').textContent = yours + theirs;
      syncRoundsBar();
      drawChart();

      if (!round) {
        insightEl.textContent = 'Make your first move. Watch how today’s choice changes your partner’s next response.';
        return;
      }

      const outcomes = {
        'help-help': 'Mutual help: 6 shared points. Both players benefit together.',
        'help-hold': 'You helped; your partner held back. The 5 shared points went to your partner.',
        'hold-help': 'You held back; your partner helped. You gained 5, while the shared total slipped below mutual help.',
        'hold-hold': 'Both held back: just 2 shared points. Individually safe can be collectively costly.'
      };
      const nextHint = !finished
        ? ` ${strategyNextHint(partnerEl.value, partnerObsHist, yourObsHist)}`
        : '';
      const endSummary = finished
        ? ` Experiment total: ${yours + theirs}; ${round} rounds of mutual help would total ${round * 6}.`
        : '';
      const noiseMsg = note ? ` (${note})` : '';
      insightEl.textContent = outcomes[`${action}-${other}`] + noiseMsg + nextHint + endSummary;
    }

    function reset() {
      round = 0;
      yours = 0;
      theirs = 0;
      finished = false;
      yourObsHist = [];
      partnerObsHist = [];
      trajectory = [{ r: 0, you: 0, partner: 0 }];
      seed = (Date.now() ^ (partnerEl.selectedIndex * 997)) >>> 0 || 4242;
      maxRounds = computeHorizon();
      historyEl.replaceChildren();
      helpBtn.disabled = holdBtn.disabled = false;
      const targetStr = horizonEl && horizonEl.value === 'indefinite' ? '6+ (uncertain end)' : '8';
      statusEl.textContent = `Round 0 of ${targetStr}. Your score: 0. Partner’s score: 0.`;
      updateDisplay();
    }

    function play(intendedYou) {
      if (finished) return;
      const strat = STRATEGIES[partnerEl.value] || STRATEGIES.mirror;
      const intendedOther = strat.choose(partnerObsHist, yourObsHist, rand);

      const noiseProb = noiseEl ? Number(noiseEl.value) : 0;
      let actualYou = intendedYou;
      let actualOther = intendedOther;
      const notes = [];

      if (noiseProb > 0 && rand() < noiseProb) {
        actualYou = intendedYou === 'help' ? 'hold' : 'help';
        notes.push(`Your move slipped to ${labels[actualYou]}`);
      }
      if (noiseProb > 0 && rand() < noiseProb) {
        actualOther = intendedOther === 'help' ? 'hold' : 'help';
        notes.push(`Partner slipped to ${labels[actualOther]}`);
      }

      const points = pdPayoff(actualYou, actualOther);
      round++;
      yours += points[0];
      theirs += points[1];
      yourObsHist.push(actualYou);
      partnerObsHist.push(actualOther);
      trajectory.push({ r: round, you: yours, partner: theirs });

      finished = round >= maxRounds;

      const row = document.createElement('tr');
      const noteText = notes.length ? notes.join('; ') : 'Clear';
      [round, labels[actualYou], labels[actualOther], points.join(', '), noteText].forEach(val => {
        const cell = document.createElement('td');
        cell.textContent = val;
        row.append(cell);
      });
      historyEl.append(row);

      const targetStr = horizonEl && horizonEl.value === 'indefinite'
        ? (finished ? String(round) : '6+')
        : '8';
      statusEl.textContent =
        `Round ${round} of ${targetStr}. You: ${labels[actualYou]}. Partner: ${labels[actualOther]}. Your score: ${yours}. Partner’s score: ${theirs}.` +
        (finished ? ' Experiment complete. Reset to test another strategy.' : '');

      helpBtn.disabled = holdBtn.disabled = finished;
      updateDisplay(actualYou, actualOther, notes.join('; '));
    }

    helpBtn.addEventListener('click', () => play('help'));
    holdBtn.addEventListener('click', () => play('hold'));
    partnerEl.addEventListener('change', reset);
    horizonEl?.addEventListener('change', reset);
    noiseEl?.addEventListener('change', reset);
    document.getElementById('reset-game')?.addEventListener('click', reset);
    reset();
  })();

  /* ================================================================
     3. Axelrod Round-Robin, Head-to-Head Matrix & Evolution
     ================================================================ */
  (() => {
    const lab = document.getElementById('tournament-lab');
    const canvas = document.getElementById('tournament-chart');
    const chartWrap = document.getElementById('tournament-chart-wrap');
    const h2hWrap = document.getElementById('tournament-h2h-wrap');
    const paradoxEl = document.getElementById('tournament-paradox');
    const summaryEl = document.getElementById('tournament-summary');
    const tableHead = document.getElementById('tournament-table-head');
    const tableBody = document.getElementById('tournament-table-body');
    const rrBtn = document.getElementById('run-round-robin');
    const h2hBtn = document.getElementById('run-head-to-head');
    const evoBtn = document.getElementById('run-evolution');
    const roundsSel = document.getElementById('tourney-rounds');
    const noiseSel = document.getElementById('tourney-noise');
    const gensSel = document.getElementById('tourney-gens');
    if (!lab || !canvas || !summaryEl || !tableBody) return;

    let mode = 'roundrobin'; // 'roundrobin' | 'h2h' | 'evolution'
    let lastData = null;

    let chartSurface = null;
    let themeColors = getThemeColors();

    function selectedStrategies() {
      return [...lab.querySelectorAll('input[name="tourney-strat"]:checked')].map(el => el.value);
    }

    function renderH2HMatrix(keys, M, rrSummary) {
      if (!h2hWrap) return;
      h2hWrap.replaceChildren();
      const tbl = document.createElement('table');
      tbl.className = 'gt-h2h-table';

      const cap = document.createElement('caption');
      cap.textContent = 'Head-to-head average points per round (row strategy vs. column strategy)';
      tbl.append(cap);

      const thead = document.createElement('thead');
      const headRow = document.createElement('tr');
      const corner = document.createElement('th');
      corner.scope = 'col';
      corner.textContent = 'Row vs. Col';
      headRow.append(corner);

      keys.forEach(k => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = STRATEGIES[k].name.replace('Tit for Two Tats', 'TF2T').replace('Suspicious Tit for Tat', 'Susp. TFT').replace('Always Hold Back', 'Hold Back').replace('Always Help', 'All Help');
        headRow.append(th);
      });
      const avgTh = document.createElement('th');
      avgTh.scope = 'col';
      avgTh.textContent = 'Avg';
      headRow.append(avgTh);
      const wtlTh = document.createElement('th');
      wtlTh.scope = 'col';
      wtlTh.textContent = 'W–T–L';
      headRow.append(wtlTh);
      thead.append(headRow);
      tbl.append(thead);

      const tbody = document.createElement('tbody');
      const rowMetaByKey = Object.fromEntries(rrSummary.rows.map(r => [r.key, r]));

      keys.forEach((keyI, i) => {
        const tr = document.createElement('tr');
        const rh = document.createElement('th');
        rh.scope = 'row';
        rh.textContent = STRATEGIES[keyI].name;
        tr.append(rh);

        keys.forEach((_, j) => {
          const td = document.createElement('td');
          const myPts = M[i][j];
          const oppPts = M[j][i];
          td.textContent = myPts.toFixed(2);
          if (i !== j) {
            if (myPts - oppPts > 1e-6) td.className = 'gt-h2h-win';
            else if (oppPts - myPts > 1e-6) td.className = 'gt-h2h-loss';
            else td.className = 'gt-h2h-tie';
          }
          tr.append(td);
        });

        const meta = rowMetaByKey[keyI];
        const avgTd = document.createElement('td');
        avgTd.textContent = meta.score.toFixed(2);
        avgTd.style.fontWeight = '700';
        tr.append(avgTd);

        const wtlTd = document.createElement('td');
        wtlTd.textContent = `${meta.wins}–${meta.ties}–${meta.losses}`;
        tr.append(wtlTd);
        tbody.append(tr);
      });

      tbl.append(tbody);
      h2hWrap.append(tbl);
    }

    function computeTournament() {
      const keys = selectedStrategies();
      if (keys.length < 2) {
        summaryEl.textContent = 'Select at least 2 strategies to run a tournament.';
        if (paradoxEl) paradoxEl.hidden = true;
        if (h2hWrap) h2hWrap.hidden = true;
        if (chartWrap) chartWrap.hidden = false;
        tableBody.replaceChildren();
        lastData = { empty: true };
        drawTournamentChart();
        return;
      }

      const rounds = Number(roundsSel.value) || 20;
      const noise = Number(noiseSel.value) || 0;
      const gens = Number(gensSel?.value) || 12;
      const M = buildPayoffMatrix(keys, rounds, noise);
      const rrSummary = summarizeRoundRobin(keys, M);

      if (paradoxEl) {
        if (rrSummary.paradoxDetected && mode !== 'evolution') {
          const top = rrSummary.rows[0];
          paradoxEl.hidden = false;
          paradoxEl.textContent =
            `Axelrod’s Paradox spotted: ${top.name} won the overall tournament (${top.score.toFixed(2)} pts/round) with ${top.wins} individual matchup wins! You never need to “beat” a single partner to win a non-zero-sum tournament—you win by earning 3.0 together instead of 1.0.`;
        } else {
          paradoxEl.hidden = true;
        }
      }

      if (mode === 'roundrobin' || mode === 'h2h') {
        const rows = rrSummary.rows;
        lastData = { mode, rows };
        summaryEl.textContent =
          `${mode === 'h2h' ? 'Head-to-Head & ' : ''}Round-Robin winner (${rounds} rounds/pair, ${Math.round(noise * 100)}% noise): ${rows[0].name} (${rows[0].score.toFixed(2)} pts/round, W–T–L: ${rows[0].wins}–${rows[0].ties}–${rows[0].losses}).`;

        if (chartWrap) chartWrap.hidden = mode === 'h2h';
        if (h2hWrap) {
          h2hWrap.hidden = mode !== 'h2h';
          if (mode === 'h2h') renderH2HMatrix(keys, M, rrSummary);
        }

        tableHead.innerHTML = '<tr><th scope="col">Rank</th><th scope="col">Strategy</th><th scope="col">Avg pts / round</th><th scope="col">W–T–L</th><th scope="col">Style</th></tr>';
        tableBody.replaceChildren();
        rows.forEach((row, idx) => {
          const tr = document.createElement('tr');
          [idx + 1, row.name, row.score.toFixed(2), `${row.wins}–${row.ties}–${row.losses}`, row.style].forEach(val => {
            const td = document.createElement('td');
            td.textContent = String(val);
            tr.append(td);
          });
          tableBody.append(tr);
        });
      } else {
        if (chartWrap) chartWrap.hidden = false;
        if (h2hWrap) h2hWrap.hidden = true;

        const evo = runEvolution(M, keys, gens);
        const palette = getLinePalette(themeColors);
        const finalRows = keys.map((key, i) => ({
          key,
          name: STRATEGIES[key].name,
          style: STRATEGIES[key].style,
          share: evo.finalShares[i],
          color: palette[i % palette.length]
        })).sort((a, b) => b.share - a.share);

        lastData = { mode: 'evolution', keys, history: evo.history, gens, finalRows };
        summaryEl.textContent =
          `After ${gens} evolutionary generations (${rounds} rounds/pair, ${Math.round(noise * 100)}% noise), ${finalRows[0].name} holds ${Math.round(finalRows[0].share * 100)}% of the population.`;

        tableHead.innerHTML = '<tr><th scope="col">Rank</th><th scope="col">Strategy</th><th scope="col">Final share</th><th scope="col">Style</th></tr>';
        tableBody.replaceChildren();
        finalRows.forEach((row, idx) => {
          const tr = document.createElement('tr');
          [idx + 1, row.name, `${(row.share * 100).toFixed(1)}%`, row.style].forEach(val => {
            const td = document.createElement('td');
            td.textContent = String(val);
            tr.append(td);
          });
          tableBody.append(tr);
        });
      }

      if (mode !== 'h2h') {
        if (chartSurface && chartSurface.width === 0) chartSurface.resize();
        drawTournamentChart();
      }
    }

    function drawTournamentChart() {
      if (!chartSurface || !canvas || !lastData || mode === 'h2h') return;
      const { ctx, width, height } = chartSurface;
      if (width < 10 || height < 10) return;

      const palette = getLinePalette(themeColors);

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = themeColors.bg;
      ctx.fillRect(0, 0, width, height);

      if (lastData.empty) {
        ctx.fillStyle = themeColors.textMuted;
        ctx.font = '14px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Select at least 2 strategies to plot tournament results.', width / 2, height / 2);
        return;
      }

      if (lastData.mode === 'roundrobin') {
        const rows = lastData.rows;
        const leftPad = Math.min(148, Math.max(112, Math.round(width * 0.28)));
        const pad = { top: 26, right: 56, bottom: 24, left: leftPad };
        const plotW = Math.max(40, width - pad.left - pad.right);
        const plotH = Math.max(40, height - pad.top - pad.bottom);
        const step = plotH / rows.length;
        const barH = Math.min(24, step * 0.65);

        const x3 = pad.left + (3 / 5) * plotW;
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = themeColors.textMuted;
        ctx.beginPath();
        ctx.moveTo(x3, pad.top - 6);
        ctx.lineTo(x3, pad.top + plotH);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = themeColors.textMuted;
        ctx.font = '11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('3.0 (Mutual Help)', x3, pad.top - 12);

        rows.forEach((row, idx) => {
          const y = pad.top + idx * step + (step - barH) / 2;
          const barW = Math.max(2, (row.score / 5) * plotW);
          ctx.fillStyle = idx === 0 ? themeColors.accent : themeColors.text;
          ctx.globalAlpha = idx === 0 ? 1 : 0.72;
          ctx.fillRect(pad.left, y, barW, barH);
          ctx.globalAlpha = 1;

          ctx.fillStyle = themeColors.text;
          ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          const shortName = row.name.replace('Suspicious Tit for Tat', 'Suspicious TFT').replace('Always Hold Back', 'Hold Back');
          ctx.fillText(shortName, pad.left - 8, y + barH / 2);

          ctx.textAlign = 'left';
          ctx.fillText(row.score.toFixed(2), pad.left + barW + 8, y + barH / 2);
        });
      } else {
        const { keys, history, gens } = lastData;

        // Pre-calculate legend layout rows so legend never overlaps plot area.
        const legendItems = [];
        let lx = 48;
        let rowIdx = 0;
        keys.forEach((key, i) => {
          const label = STRATEGIES[key].name;
          const itemW = Math.max(94, label.length * 6.5 + 24);
          if (lx + itemW > width - 14 && lx > 48) {
            lx = 48;
            rowIdx++;
          }
          legendItems.push({ key, label, x: lx, row: rowIdx, color: palette[i % palette.length] });
          lx += itemW;
        });

        const legendRows = rowIdx + 1;
        const pad = { top: 14 + legendRows * 18 + 8, right: 24, bottom: 32, left: 48 };
        const plotW = Math.max(40, width - pad.left - pad.right);
        const plotH = Math.max(40, height - pad.top - pad.bottom);
        const xPos = g => pad.left + (g / gens) * plotW;
        const yPos = share => pad.top + plotH - share * plotH;

        ctx.strokeStyle = themeColors.textMuted;
        ctx.font = '11px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        [0, 0.25, 0.5, 0.75, 1].forEach(frac => {
          const y = yPos(frac);
          ctx.globalAlpha = 0.22;
          ctx.beginPath();
          ctx.moveTo(pad.left, y);
          ctx.lineTo(pad.left + plotW, y);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.fillStyle = themeColors.textMuted;
          ctx.fillText(`${Math.round(frac * 100)}%`, pad.left - 8, y);
        });

        const stepG = gens > 25 ? 5 : (gens > 12 ? 5 : 2);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let g = 0; g <= gens; g += stepG) {
          ctx.fillStyle = themeColors.textMuted;
          ctx.fillText(`G${g}`, xPos(g), pad.top + plotH + 8);
        }

        keys.forEach((key, i) => {
          const color = palette[i % palette.length];
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          history.forEach((genShares, g) => {
            if (g === 0) ctx.moveTo(xPos(g), yPos(genShares[i]));
            else ctx.lineTo(xPos(g), yPos(genShares[i]));
          });
          ctx.stroke();
        });

        legendItems.forEach(item => {
          const ly = 14 + item.row * 18;
          ctx.fillStyle = item.color;
          ctx.fillRect(item.x, ly - 3, 10, 4);
          ctx.fillStyle = themeColors.text;
          ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(item.label, item.x + 14, ly);
        });
      }
    }

    if (window.SimKit) {
      chartSurface = window.SimKit.canvas2d(canvas, {
        height: 270,
        onResize: drawTournamentChart
      });
      window.SimKit.theme.onChange(colors => {
        themeColors = colors;
        drawTournamentChart();
      });
    }

    function setMode(nextMode) {
      mode = nextMode;
      rrBtn?.setAttribute('aria-pressed', String(mode === 'roundrobin'));
      h2hBtn?.setAttribute('aria-pressed', String(mode === 'h2h'));
      evoBtn?.setAttribute('aria-pressed', String(mode === 'evolution'));
      computeTournament();
    }

    rrBtn?.addEventListener('click', () => setMode('roundrobin'));
    h2hBtn?.addEventListener('click', () => setMode('h2h'));
    evoBtn?.addEventListener('click', () => setMode('evolution'));

    lab.querySelectorAll('input[name="tourney-strat"]').forEach(cb => {
      cb.addEventListener('change', computeTournament);
    });
    roundsSel?.addEventListener('change', computeTournament);
    noiseSel?.addEventListener('change', computeTournament);
    gensSel?.addEventListener('change', computeTournament);

    computeTournament();
  })();

  /* ================================================================
     4. Sequential Game Tree Lab (SVG + Backward Induction)
     ================================================================ */
  (() => {
    const svg = document.getElementById('game-tree-svg');
    const readout = document.getElementById('tree-readout');
    const controls = document.getElementById('tree-move-controls');
    const commitBtn = document.getElementById('tree-commitment');
    const backBtn = document.getElementById('tree-backward');
    const resetBtn = document.getElementById('tree-reset');
    const scenarioBtns = document.querySelectorAll('[data-tree-scenario]');
    if (!svg || !readout || !controls) return;

    let scenario = 'entry';
    let toggleOn = false;
    let backward = false;
    let selectedPath = null;

    function svgEl(tag, attrs, text) {
      const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
      Object.entries(attrs || {}).forEach(([k, v]) => el.setAttribute(k, String(v)));
      if (text !== undefined) el.textContent = text;
      return el;
    }

    function addLeaf(lf, isActive, onClick) {
      const g = svgEl('g', {
        class: `gt-tree-leaf${isActive ? ' is-active' : ''}`,
        'data-leaf-id': lf.id
      });
      g.append(svgEl('rect', { x: lf.x, y: lf.y - (lf.h || 34) / 2, width: lf.w || 92, height: lf.h || 34 }));
      g.append(svgEl('text', {
        x: lf.x + (lf.w || 92) / 2,
        y: lf.y + 5,
        'text-anchor': 'middle',
        class: 'gt-tree-payoff'
      }, lf.text));
      g.addEventListener('click', onClick);
      svg.append(g);
    }

    function renderMoveButtons(options) {
      controls.replaceChildren();
      options.forEach(opt => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = opt.label;
        btn.setAttribute('aria-pressed', String(selectedPath === opt.id));
        btn.addEventListener('click', () => {
          selectedPath = opt.id;
          renderTree();
        });
        controls.append(btn);
      });
    }

    function renderEntryTree(model) {
      const { warPayoff, spneBranch, incumbentBest } = model;
      const root = { x: 85, y: 170 };
      const outLeaf = { x: 290, y: 74 };
      const incNode = { x: 320, y: 240 };
      const shareLeaf = { x: 580, y: 170 };
      const warLeaf = { x: 580, y: 282 };

      const edges = [
        {
          x1: root.x, y1: root.y, x2: outLeaf.x, y2: outLeaf.y,
          lx: 172, ly: 98, label: 'Stay Out',
          active: selectedPath === 'out' || (backward && spneBranch === 'out'),
          pruned: backward && spneBranch !== 'out'
        },
        {
          x1: root.x, y1: root.y, x2: incNode.x, y2: incNode.y,
          lx: 180, ly: 225, label: 'Enter',
          active: (selectedPath && selectedPath.startsWith('enter')) || (backward && spneBranch.startsWith('enter')),
          pruned: backward && !spneBranch.startsWith('enter')
        },
        {
          x1: incNode.x, y1: incNode.y, x2: shareLeaf.x, y2: shareLeaf.y,
          lx: 445, ly: 186, label: 'Share Market',
          active: selectedPath === 'enter-share' || (backward && incumbentBest === 'share'),
          pruned: backward && incumbentBest !== 'share'
        },
        {
          x1: incNode.x, y1: incNode.y, x2: warLeaf.x, y2: warLeaf.y,
          lx: 445, ly: 280, label: toggleOn ? 'Price War (Locked)' : 'Price War',
          active: selectedPath === 'enter-war' || (backward && incumbentBest === 'war'),
          pruned: backward && incumbentBest !== 'war'
        }
      ];

      edges.forEach(e => {
        svg.append(svgEl('line', {
          x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2,
          class: `gt-tree-edge${e.active ? ' is-active' : ''}${e.pruned ? ' is-pruned' : ''}`
        }));
        svg.append(svgEl('text', {
          x: e.lx, y: e.ly, 'text-anchor': 'middle',
          class: `gt-tree-label${e.pruned ? ' is-pruned' : ''}`
        }, e.label));
      });

      [
        { id: 'out', x: outLeaf.x, y: outLeaf.y, text: '(0, 4)' },
        { id: 'enter-share', x: shareLeaf.x, y: shareLeaf.y, text: '(2, 2)' },
        { id: 'enter-war', x: warLeaf.x, y: warLeaf.y, text: `(${warPayoff[0]}, ${warPayoff[1]})` }
      ].forEach(lf => {
        const active = selectedPath === lf.id || (backward && spneBranch === lf.id);
        addLeaf(lf, active, () => { selectedPath = lf.id; renderTree(); });
      });

      [
        { x: root.x, y: root.y, name: 'Challenger', r: 22, active: true },
        { x: incNode.x, y: incNode.y, name: 'Incumbent', r: 22, active: (selectedPath && selectedPath.startsWith('enter')) || backward }
      ].forEach(n => {
        const g = svgEl('g', { class: `gt-tree-node${n.active ? ' is-active' : ''}` });
        g.append(svgEl('circle', { cx: n.x, cy: n.y, r: n.r }));
        g.append(svgEl('text', { x: n.x, y: n.y - 30, 'text-anchor': 'middle', class: 'gt-tree-label' }, n.name));
        svg.append(g);
      });

      renderMoveButtons([
        { id: 'out', label: 'Challenger: Stay Out → (0, 4)' },
        { id: 'enter-share', label: 'Enter → Incumbent Shares → (2, 2)' },
        { id: 'enter-war', label: `Enter → Price War → (${warPayoff[0]}, ${warPayoff[1]})` }
      ]);

      if (backward) {
        readout.textContent = toggleOn
          ? 'Backward induction with Binding Commitment: If Challenger enters, Incumbent now prefers War (3 > 2). Foreseeing (-1), Challenger chooses Stay Out → Subgame-Perfect Equilibrium: (0, 4).'
          : 'Backward induction (no commitment): At Incumbent’s node, Share (2) beats Price War (-1), so the threat is a bluff. Foreseeing (2 > 0), Challenger enters → Subgame-Perfect Equilibrium: (2, 2).';
      } else if (selectedPath === 'out') {
        readout.textContent = 'Challenger stayed out (0, 4). Ask: would the Incumbent actually fight if challenged, or was the threat bluffing?';
      } else if (selectedPath === 'enter-share') {
        readout.textContent = 'Challenger entered and Incumbent shared the market (2, 2). Both avoid a destructive war.';
      } else if (selectedPath === 'enter-war') {
        readout.textContent = toggleOn
          ? 'With the binding contract active, fighting earns the Incumbent 3 while hurting the Challenger (-1).'
          : 'Price war (-1, -1): without a commitment device, fighting hurts the Incumbent too—making the threat non-credible.';
      } else {
        readout.textContent = 'Payoffs are (Challenger, Incumbent). Click a leaf or button, or click "Solve by Backward Induction" to prune non-credible branches.';
      }
    }

    function renderUltimatumTree(model) {
      const root = { x: 85, y: 170 };
      const ys = [64, 170, 276];

      model.offers.forEach((o, idx) => {
        const oy = ys[idx];
        const respX = 325;
        const leafX = 565;
        const accId = `${o.id}-acc`;
        const rejId = `${o.id}-rej`;
        const isSpneBranch = model.spneBranch === accId;
        const branchSelected = selectedPath && selectedPath.startsWith(o.id);

        svg.append(svgEl('line', {
          x1: root.x, y1: root.y, x2: respX, y2: oy,
          class: `gt-tree-edge${(branchSelected || (backward && isSpneBranch)) ? ' is-active' : ''}${backward && !isSpneBranch ? ' is-pruned' : ''}`
        }));
        svg.append(svgEl('text', {
          x: 195, y: oy + (oy < 170 ? -10 : oy > 170 ? 18 : -10),
          'text-anchor': 'middle',
          class: `gt-tree-label${backward && !isSpneBranch ? ' is-pruned' : ''}`
        }, o.label));

        const accY = oy - 24;
        const rejY = oy + 24;
        const accPruned = backward && !o.responderAccepts;
        const rejPruned = backward && o.responderAccepts;

        svg.append(svgEl('line', {
          x1: respX, y1: oy, x2: leafX, y2: accY,
          class: `gt-tree-edge${(selectedPath === accId || (backward && isSpneBranch)) ? ' is-active' : ''}${accPruned ? ' is-pruned' : ''}`
        }));
        svg.append(svgEl('text', {
          x: 455, y: accY - 6, 'text-anchor': 'middle',
          class: `gt-tree-label${accPruned ? ' is-pruned' : ''}`
        }, 'Accept'));

        svg.append(svgEl('line', {
          x1: respX, y1: oy, x2: leafX, y2: rejY,
          class: `gt-tree-edge${selectedPath === rejId ? ' is-active' : ''}${rejPruned ? ' is-pruned' : ''}`
        }));
        svg.append(svgEl('text', {
          x: 455, y: rejY + 15, 'text-anchor': 'middle',
          class: `gt-tree-label${rejPruned ? ' is-pruned' : ''}`
        }, 'Reject'));

        const gNode = svgEl('g', { class: `gt-tree-node${(branchSelected || (backward && isSpneBranch)) ? ' is-active' : ''}` });
        gNode.append(svgEl('circle', { cx: respX, cy: oy, r: 16 }));
        gNode.append(svgEl('text', { x: respX, y: oy + 4, 'text-anchor': 'middle', class: 'gt-tree-label' }, 'R'));
        svg.append(gNode);

        const accLabel = model.fairnessActive && o.id === '91'
          ? '(9, 1 | −1 eq.)'
          : `(${o.acc[0]}, ${o.acc[1]})`;

        addLeaf(
          { id: accId, x: leafX, y: accY, w: model.fairnessActive && o.id === '91' ? 112 : 82, h: 28, text: accLabel },
          selectedPath === accId || (backward && isSpneBranch),
          () => { selectedPath = accId; renderTree(); }
        );
        addLeaf(
          { id: rejId, x: leafX, y: rejY, w: 82, h: 28, text: '(0, 0)' },
          selectedPath === rejId,
          () => { selectedPath = rejId; renderTree(); }
        );
      });

      const gRoot = svgEl('g', { class: 'gt-tree-node is-active' });
      gRoot.append(svgEl('circle', { cx: root.x, cy: root.y, r: 22 }));
      gRoot.append(svgEl('text', { x: root.x, y: root.y - 30, 'text-anchor': 'middle', class: 'gt-tree-label' }, 'Proposer'));
      svg.append(gRoot);

      renderMoveButtons([
        { id: '91-acc', label: '9 / 1 → Accept' },
        { id: '91-rej', label: '9 / 1 → Reject (0, 0)' },
        { id: '73-acc', label: '7 / 3 → Accept (7, 3)' },
        { id: '73-rej', label: '7 / 3 → Reject (0, 0)' },
        { id: '55-acc', label: '5 / 5 → Accept (5, 5)' },
        { id: '55-rej', label: '5 / 5 → Reject (0, 0)' }
      ]);

      if (backward) {
        readout.textContent = model.fairnessActive
          ? 'Backward induction with Fairness Preference: A harsh 9/1 offer gives Responder −1 net utility after dignity cost, so Responder rejects (0 > −1). Foreseeing rejection, Proposer raises the offer to 7 / 3 → SPNE: (7, 3).'
          : 'Textbook backward induction: Since 1 > 0, Responder accepts 9/1—making (9, 1) the unique Subgame-Perfect Equilibrium. Toggle Fairness Preference above to model why real Responders reject 9/1 offers!';
      } else {
        readout.textContent = 'Proposer splits 10 tokens; Responder accepts or rejects (leaving 0, 0). Compare money-only math with fairness preferences.';
      }
    }

    function renderTrustTree(model) {
      const { keepAllPayoff, trusteeBest, spneBranch } = model;
      const root = { x: 85, y: 170 };
      const keepLeaf = { x: 290, y: 74 };
      const trNode = { x: 320, y: 240 };
      const splitLeaf = { x: 580, y: 170 };
      const betrayLeaf = { x: 580, y: 282 };

      const edges = [
        {
          x1: root.x, y1: root.y, x2: keepLeaf.x, y2: keepLeaf.y,
          lx: 172, ly: 98, label: 'Keep ($4)',
          active: selectedPath === 'keep' || (backward && spneBranch === 'keep'),
          pruned: backward && spneBranch !== 'keep'
        },
        {
          x1: root.x, y1: root.y, x2: trNode.x, y2: trNode.y,
          lx: 180, ly: 225, label: 'Invest (3× → 12)',
          active: (selectedPath && selectedPath.startsWith('invest')) || (backward && spneBranch.startsWith('invest')),
          pruned: backward && !spneBranch.startsWith('invest')
        },
        {
          x1: trNode.x, y1: trNode.y, x2: splitLeaf.x, y2: splitLeaf.y,
          lx: 445, ly: 186, label: 'Split Fairly',
          active: selectedPath === 'invest-split' || (backward && trusteeBest === 'split'),
          pruned: backward && trusteeBest !== 'split'
        },
        {
          x1: trNode.x, y1: trNode.y, x2: betrayLeaf.x, y2: betrayLeaf.y,
          lx: 445, ly: 280, label: toggleOn ? 'Keep All (−7 rep.)' : 'Keep All',
          active: selectedPath === 'invest-betray' || (backward && trusteeBest === 'betray'),
          pruned: backward && trusteeBest !== 'betray'
        }
      ];

      edges.forEach(e => {
        svg.append(svgEl('line', {
          x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2,
          class: `gt-tree-edge${e.active ? ' is-active' : ''}${e.pruned ? ' is-pruned' : ''}`
        }));
        svg.append(svgEl('text', {
          x: e.lx, y: e.ly, 'text-anchor': 'middle',
          class: `gt-tree-label${e.pruned ? ' is-pruned' : ''}`
        }, e.label));
      });

      [
        { id: 'keep', x: keepLeaf.x, y: keepLeaf.y, text: '(4, 4)' },
        { id: 'invest-split', x: splitLeaf.x, y: splitLeaf.y, text: '(6, 6)' },
        { id: 'invest-betray', x: betrayLeaf.x, y: betrayLeaf.y, text: `(${keepAllPayoff[0]}, ${keepAllPayoff[1]})` }
      ].forEach(lf => {
        const active = selectedPath === lf.id || (backward && spneBranch === lf.id);
        addLeaf(lf, active, () => { selectedPath = lf.id; renderTree(); });
      });

      [
        { x: root.x, y: root.y, name: 'Investor', r: 22, active: true },
        { x: trNode.x, y: trNode.y, name: 'Trustee', r: 22, active: (selectedPath && selectedPath.startsWith('invest')) || backward }
      ].forEach(n => {
        const g = svgEl('g', { class: `gt-tree-node${n.active ? ' is-active' : ''}` });
        g.append(svgEl('circle', { cx: n.x, cy: n.y, r: n.r }));
        g.append(svgEl('text', { x: n.x, y: n.y - 30, 'text-anchor': 'middle', class: 'gt-tree-label' }, n.name));
        svg.append(g);
      });

      renderMoveButtons([
        { id: 'keep', label: 'Investor: Keep → (4, 4)' },
        { id: 'invest-split', label: 'Invest → Trustee Splits → (6, 6)' },
        { id: 'invest-betray', label: `Invest → Trustee Keeps All → (${keepAllPayoff[0]}, ${keepAllPayoff[1]})` }
      ]);

      if (backward) {
        readout.textContent = toggleOn
          ? 'Backward induction with Reputation Stakes: Betraying costs −7 in lost future deals (12 − 7 = 5 < 6), so Trustee prefers Split Fairly (6). Foreseeing 6 > 4, Investor invests → SPNE: (6, 6).'
          : 'One-shot Trust Game: Once Investor sends the money, Trustee earns 12 by keeping it all instead of 6 by splitting. Foreseeing (0, 12), Investor stays safe at Keep → SPNE: (4, 4).';
      } else {
        readout.textContent = 'Payoffs are (Investor, Trustee). Mutual trust creates 12 total value instead of 8—see how one-shot incentives block it unless reputation or contracts protect splitting.';
      }
    }

    function renderTree() {
      svg.replaceChildren();
      const model = getSequentialModel(scenario, toggleOn);
      if (commitBtn) {
        commitBtn.textContent = model.toggleLabel;
        commitBtn.setAttribute('aria-pressed', String(toggleOn));
      }
      backBtn?.setAttribute('aria-pressed', String(backward));
      scenarioBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.treeScenario === scenario)));

      if (scenario === 'entry') renderEntryTree(model);
      else if (scenario === 'ultimatum') renderUltimatumTree(model);
      else renderTrustTree(model);
    }

    scenarioBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        scenario = btn.dataset.treeScenario;
        selectedPath = null;
        renderTree();
      });
    });

    commitBtn?.addEventListener('click', () => {
      toggleOn = !toggleOn;
      renderTree();
    });

    backBtn?.addEventListener('click', () => {
      backward = !backward;
      renderTree();
    });

    resetBtn?.addEventListener('click', () => {
      selectedPath = null;
      backward = false;
      toggleOn = false;
      renderTree();
    });

    renderTree();
  })();

  /* ================================================================
     5. Mechanism Design Studio (Vickrey Auction + Gale-Shapley)
     ================================================================ */
  (() => {
    const lab = document.getElementById('mechanism-lab');
    if (!lab) return;

    const tabBtns = lab.querySelectorAll('[data-mech-tab]');
    const auctionPanel = document.getElementById('mech-panel-auction');
    const matchingPanel = document.getElementById('mech-panel-matching');

    // --- Auction Lab ---
    let auctionRule = 'second';
    const bidSlider = document.getElementById('auction-bid');
    const bidLabel = document.getElementById('auction-bid-label');
    const winEl = document.getElementById('auction-win-rate');
    const priceEl = document.getElementById('auction-avg-price');
    const surplusEl = document.getElementById('auction-surplus');
    const auctionReadout = document.getElementById('auction-readout');
    const auctionCanvas = document.getElementById('auction-chart');
    const ruleBtns = lab.querySelectorAll('[data-auction-rule]');
    const presetBidBtns = lab.querySelectorAll('[data-auction-preset]');

    let auctionSurface = null;
    let themeColors = getThemeColors();
    let lastSim = null;

    function drawAuctionChart() {
      if (!auctionSurface || !auctionCanvas || !lastSim) return;
      const { ctx, width, height } = auctionSurface;
      if (width < 10 || height < 10) return;

      const palette = getLinePalette(themeColors);
      const curveColor = palette[0];
      const optColor = palette[2];

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = themeColors.bg;
      ctx.fillRect(0, 0, width, height);

      const pad = { top: 28, right: 24, bottom: 32, left: 48 };
      const plotW = Math.max(40, width - pad.left - pad.right);
      const plotH = Math.max(40, height - pad.top - pad.bottom);

      const minB = 50;
      const maxB = 140;
      const surpluses = lastSim.curve.map(pt => pt.avgSurplus);
      const yMin = Math.min(0, Math.floor(Math.min(...surpluses) / 5) * 5);
      const yMax = Math.max(25, Math.ceil(Math.max(...surpluses) / 5) * 5);

      const xPos = b => pad.left + ((b - minB) / (maxB - minB)) * plotW;
      const yPos = s => pad.top + plotH - ((s - yMin) / (yMax - yMin)) * plotH;

      // Grid & zero line
      ctx.strokeStyle = themeColors.textMuted;
      ctx.font = '11px system-ui, -apple-system, sans-serif';
      for (let i = 0; i <= 4; i++) {
        const val = yMin + ((yMax - yMin) * i) / 4;
        const y = yPos(val);
        ctx.globalAlpha = Math.abs(val) < 0.01 ? 0.55 : 0.2;
        ctx.lineWidth = Math.abs(val) < 0.01 ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = themeColors.textMuted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`$${Math.round(val)}`, pad.left - 8, y);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      [50, 75, 100, 125, 140].forEach(b => {
        ctx.fillStyle = themeColors.textMuted;
        ctx.fillText(`$${b}`, xPos(b), pad.top + plotH + 7);
      });

      // True Value vertical guide at $100
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = themeColors.textMuted;
      ctx.beginPath();
      ctx.moveTo(xPos(100), pad.top);
      ctx.lineTo(xPos(100), pad.top + plotH);
      ctx.stroke();
      ctx.restore();

      // Surplus curve
      ctx.strokeStyle = curveColor;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      lastSim.curve.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(xPos(pt.bid), yPos(pt.avgSurplus));
        else ctx.lineTo(xPos(pt.bid), yPos(pt.avgSurplus));
      });
      ctx.stroke();

      // Optimal bid marker
      const optPt = lastSim.curve.find(pt => pt.bid === lastSim.optimalBid);
      if (optPt) {
        ctx.fillStyle = optColor;
        ctx.beginPath();
        ctx.arc(xPos(optPt.bid), yPos(optPt.avgSurplus), 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // User bid marker
      ctx.fillStyle = themeColors.accent;
      ctx.beginPath();
      ctx.arc(xPos(lastSim.bid), yPos(lastSim.avgSurplus), 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = themeColors.bg;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '600 11.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = themeColors.text;
      ctx.fillText(`Peak surplus: $${lastSim.optimalBid} (+$${lastSim.optimalSurplus.toFixed(2)})`, pad.left, 14);
    }

    function updateAuction() {
      const bid = Number(bidSlider?.value || 100);
      lastSim = simulateAuction({ rule: auctionRule, trueValue: 100, bid });

      ruleBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.auctionRule === auctionRule)));
      if (bidLabel) bidLabel.textContent = `Your sealed bid: $${bid} (True value: $100)`;
      if (winEl) winEl.textContent = `${Math.round(lastSim.winRate * 100)}%`;
      if (priceEl) priceEl.textContent = lastSim.winRate > 0 ? `$${lastSim.avgPricePaid.toFixed(2)}` : '—';
      if (surplusEl) {
        const sign = lastSim.avgSurplus >= 0 ? '+' : '−';
        surplusEl.textContent = `${sign}$${Math.abs(lastSim.avgSurplus).toFixed(2)}`;
      }

      if (auctionReadout) {
        if (auctionRule === 'second') {
          if (bid === 100) {
            auctionReadout.textContent =
              `Second-Price (Vickrey) at true value ($100): You win ${Math.round(lastSim.winRate * 100)}% of auctions, never overpay, and capture the maximum expected surplus (+$${lastSim.avgSurplus.toFixed(2)}). Truth-telling is weakly dominant.`;
          } else if (bid < 100) {
            auctionReadout.textContent =
              `Shading down to $${bid} in a Vickrey auction does NOT lower the price when you win (you still pay the rival’s bid), and it causes you to miss ${lastSim.missedWinCount} profitable auctions where the rival bid between $${bid} and $99!`;
          } else {
            auctionReadout.textContent =
              `Overbidding at $${bid} in a Vickrey auction only wins extra auctions when the rival bid between $101 and $${bid}—forcing you to overpay in ${Math.round(lastSim.overpayCount)} cases and pulling expected surplus down.`;
          }
        } else {
          auctionReadout.textContent =
            `First-Price Sealed at $${bid}: Because you pay your own bid if you win, bidding your full $100 yields $0 profit even when you win! Under these rules, shading down toward $${lastSim.optimalBid} maximizes expected surplus (+$${lastSim.optimalSurplus.toFixed(2)}).`;
        }
      }

      drawAuctionChart();
    }

    if (auctionCanvas && window.SimKit) {
      auctionSurface = window.SimKit.canvas2d(auctionCanvas, {
        height: 195,
        onResize: drawAuctionChart
      });
      window.SimKit.theme.onChange(colors => {
        themeColors = colors;
        drawAuctionChart();
      });
    }

    bidSlider?.addEventListener('input', updateAuction);
    ruleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        auctionRule = btn.dataset.auctionRule;
        updateAuction();
      });
    });
    presetBidBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        if (bidSlider) bidSlider.value = btn.dataset.auctionPreset;
        updateAuction();
      });
    });

    // --- Gale-Shapley Stable Matching Lab ---
    const prefsGrid = document.getElementById('gs-prefs-grid');
    const boardEl = document.getElementById('gs-board');
    const stabilityEl = document.getElementById('gs-stability');
    const logEl = document.getElementById('gs-log');
    const stepBtn = document.getElementById('gs-step');
    const runAllBtn = document.getElementById('gs-run-all');
    const resetGsBtn = document.getElementById('gs-reset');
    const lieBtn = document.getElementById('gs-lie');

    let mayaLies = false;
    let gsResult = null;
    let gsStepIdx = 0; // 0 = before round 1

    function currentStudentPrefs() {
      const prefs = structuredClone(DEFAULT_MATCHING_CASE.studentPrefs);
      if (mayaLies) {
        prefs.Maya = ['Debate', 'Robotics', 'Studio'];
      }
      return prefs;
    }

    function recomputeMatching() {
      const sPrefs = currentStudentPrefs();
      gsResult = runGaleShapley(sPrefs, DEFAULT_MATCHING_CASE.clubPrefs);
      gsStepIdx = 0;
      renderMatching();
    }

    function renderMatching() {
      if (!prefsGrid || !boardEl || !stabilityEl || !logEl || !gsResult) return;
      const sPrefs = currentStudentPrefs();
      const cPrefs = DEFAULT_MATCHING_CASE.clubPrefs;

      prefsGrid.replaceChildren();
      const sCard = document.createElement('div');
      sCard.className = 'gt-gs-card';
      sCard.innerHTML = '<h4>Student rankings (proposers)</h4>';
      const sUl = document.createElement('ul');
      DEFAULT_MATCHING_CASE.students.forEach(st => {
        const li = document.createElement('li');
        li.textContent = `${st}: ${sPrefs[st].join(' > ')}${st === 'Maya' && mayaLies ? ' (misreported!)' : ''}`;
        sUl.append(li);
      });
      sCard.append(sUl);

      const cCard = document.createElement('div');
      cCard.className = 'gt-gs-card';
      cCard.innerHTML = '<h4>Club priority lists</h4>';
      const cUl = document.createElement('ul');
      DEFAULT_MATCHING_CASE.clubs.forEach(cl => {
        const li = document.createElement('li');
        li.textContent = `${cl}: ${cPrefs[cl].join(' > ')}`;
        cUl.append(li);
      });
      cCard.append(cUl);
      prefsGrid.append(sCard, cCard);

      const currentHolds = gsStepIdx === 0
        ? Object.fromEntries(DEFAULT_MATCHING_CASE.clubs.map(c => [c, null]))
        : gsResult.steps[gsStepIdx - 1].holds;

      boardEl.replaceChildren();
      DEFAULT_MATCHING_CASE.clubs.forEach(club => {
        const slot = document.createElement('div');
        const holder = currentHolds[club];
        slot.className = `gt-gs-slot${holder ? ' is-held' : ''}`;
        const title = document.createElement('strong');
        title.textContent = club;
        const val = document.createElement('span');
        val.textContent = holder ? `${holder} (${gsStepIdx >= gsResult.steps.length ? 'Matched' : 'Tentative hold'})` : 'Open';
        slot.append(title, val);
        boardEl.append(slot);
      });

      logEl.replaceChildren();
      for (let i = 0; i < gsStepIdx; i++) {
        const li = document.createElement('li');
        li.textContent = gsResult.steps[i].summary;
        logEl.append(li);
      }

      const done = gsStepIdx >= gsResult.steps.length;
      if (stepBtn) stepBtn.disabled = done;
      if (runAllBtn) runAllBtn.disabled = done;
      if (lieBtn) lieBtn.setAttribute('aria-pressed', String(mayaLies));

      if (!done) {
        stabilityEl.textContent = `Step ${gsStepIdx} of ${gsResult.steps.length}: Click "Next proposal round" to see how clubs tentatively hold top applicants and reject lower-ranked ones.`;
      } else {
        const blockCount = gsResult.blockingPairs.length;
        const mayaMatch = gsResult.matching.Maya;
        const lieNote = mayaLies
          ? ` Notice: lying put Maya in ${mayaMatch}, which is the same or worse than telling the truth (Debate)! In student-proposing Deferred Acceptance, truth-telling is dominant.`
          : '';
        stabilityEl.textContent =
          `Stable match reached in ${gsResult.steps.length} rounds! Blocking pairs under submitted preferences: ${blockCount} (Stable). Final: Maya → ${gsResult.matching.Maya}, Noah → ${gsResult.matching.Noah}, Priya → ${gsResult.matching.Priya}.${lieNote}`;
      }
    }

    stepBtn?.addEventListener('click', () => {
      if (gsResult && gsStepIdx < gsResult.steps.length) {
        gsStepIdx++;
        renderMatching();
      }
    });
    runAllBtn?.addEventListener('click', () => {
      if (gsResult) {
        gsStepIdx = gsResult.steps.length;
        renderMatching();
      }
    });
    resetGsBtn?.addEventListener('click', () => {
      gsStepIdx = 0;
      renderMatching();
    });
    lieBtn?.addEventListener('click', () => {
      mayaLies = !mayaLies;
      recomputeMatching();
      gsStepIdx = gsResult.steps.length;
      renderMatching();
    });

    // Tab switching
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.mechTab;
        tabBtns.forEach(b => {
          const active = b.dataset.mechTab === target;
          b.setAttribute('aria-selected', String(active));
          b.setAttribute('aria-pressed', String(active));
        });
        if (auctionPanel) auctionPanel.hidden = target !== 'auction';
        if (matchingPanel) matchingPanel.hidden = target !== 'matching';
        if (target === 'auction' && auctionSurface) {
          auctionSurface.resize();
          drawAuctionChart();
        }
      });
    });

    updateAuction();
    recomputeMatching();
  })();

  /* ================================================================
     6. Redesign the Game Incentive Lever Lab
     ================================================================ */
  (() => {
    const scenarioEl = document.getElementById('redesign-scenario');
    const lab = document.getElementById('redesign-lab');
    const bannerEl = document.getElementById('redesign-banner');
    const shiftEl = document.getElementById('redesign-shift');
    const mechEl = document.getElementById('redesign-mechanism');
    const riskEl = document.getElementById('redesign-risk');
    if (!scenarioEl || !lab || !shiftEl || !mechEl || !riskEl) return;

    const SCENARIOS = {
      makerspace: {
        baseTag: 'Baseline: One-Shot Prisoner’s Dilemma',
        baseShift: 'Prisoner’s Dilemma (baseline: hold back to save time)',
        baseMech: 'Without rules, each student saves effort by leaving cleanup to others.',
        baseRisk: 'Shared tools vanish or stay messy, hurting the whole class.',
        leverNotes: {
          roles: 'Assign clear tool zones (soldering bench, 3D shelf, floor) so gaps are obvious.',
          repeated: 'Keep the same cleanup pods across the unit so reciprocity sticks.',
          visibility: 'Post a 30-second end-of-period zone sign-off.',
          safeguard: 'Allow a quick "stuck on late build" swap so overloaded peers are not shamed.'
        }
      },
      slides: {
        baseTag: 'Baseline: Unequal-Load Dilemma',
        baseShift: 'Prisoner’s Dilemma / Unequal Load',
        baseMech: 'One conscientious teammate finishes the deck while others coast on the shared grade.',
        baseRisk: 'Resentment builds and less experienced students miss practice.',
        leverNotes: {
          roles: 'Split essential modules (research lead, visuals, presenter) like a Stag Hunt.',
          repeated: 'Pair stable feedback partners across milestones.',
          visibility: 'Use version-history check-ins showing draft ownership early.',
          safeguard: 'Hold a 2-minute mid-project calibration check before grading.'
        }
      },
      printer: {
        baseTag: 'Baseline: Commons Queue Dilemma',
        baseShift: 'Commons Dilemma (overuse of shared queue)',
        baseMech: 'Everyone submits large prints before deadlines, jamming the queue for small fixes.',
        baseRisk: 'Late-night bottlenecks cause failed or abandoned jobs.',
        leverNotes: {
          roles: 'Separate fast-print (<45 min) vs. overnight slots.',
          repeated: 'Track multi-week filament budgets per team.',
          visibility: 'Display live queue wait times so students see the external cost.',
          safeguard: 'Reserve emergency teacher override for broken prototype parts.'
        }
      },
      merge: {
        baseTag: 'Baseline: Hawk–Dove / Coordination Tension',
        baseShift: 'Hawk–Dove / Coordination Tension',
        baseMech: 'Without signals or right-of-way norms, people hesitate together or push at once.',
        baseRisk: 'Near-collisions or slow gridlock.',
        leverNotes: {
          roles: 'Paint lane arrows and zipper-merge markers as focal points.',
          repeated: 'Daily hallway commuters learn predictable passing norms.',
          visibility: 'Clear sightlines and mirrors remove blind corners.',
          safeguard: 'Priority space for wheelchairs, carts, and slower walkers.'
        }
      }
    };

    function updateRedesign() {
      const base = SCENARIOS[scenarioEl.value] || SCENARIOS.makerspace;
      const levers = new Set([...lab.querySelectorAll('input[name="redesign-lever"]:checked')].map(c => c.value));

      if (levers.size === 0) {
        if (bannerEl) bannerEl.textContent = base.baseTag;
        shiftEl.textContent = base.baseShift;
        mechEl.textContent = base.baseMech;
        riskEl.textContent = base.baseRisk;
        return;
      }

      const shifts = [];
      const mechs = [];
      const risks = [];

      if (levers.has('roles')) {
        shifts.push('Stag Hunt / Threshold Coordination');
        mechs.push(base.leverNotes.roles);
        risks.push('If a teammate is absent, rigid roles can stall the whole group without a backup plan.');
      }
      if (levers.has('repeated')) {
        shifts.push('Repeated Interaction');
        mechs.push(base.leverNotes.repeated);
        risks.push('Fixed cliques can exclude newcomers unless teams rotate occasionally.');
      }
      if (levers.has('visibility')) {
        shifts.push('Public Accountability');
        mechs.push(base.leverNotes.visibility);
        risks.push('Metric trap (Goodhart’s Law): people may pad visible chores while ignoring invisible care.');
      }
      if (levers.has('safeguard')) {
        shifts.push('Supportive Safety Net');
        mechs.push(base.leverNotes.safeguard);
        risks.push('Needs brief human conversation—not just an automated dashboard.');
      }

      if (bannerEl) bannerEl.textContent = `${base.baseTag} → ${shifts.join(' + ')}`;
      shiftEl.textContent = `${base.baseShift} → ${shifts.join(' + ')}`;
      mechEl.textContent = mechs.join(' ');
      riskEl.textContent = risks.join(' ');
    }

    scenarioEl.addEventListener('change', updateRedesign);
    lab.querySelectorAll('input[name="redesign-lever"]').forEach(cb => cb.addEventListener('change', updateRedesign));
    updateRedesign();
  })();

  /* ================================================================
     7. Whose Scoreboard Lab & Scoreboard Agreement Builder
     ================================================================ */
  (() => {
    const feedback = document.getElementById('score-feedback');
    const panel = document.getElementById('score-reveal');
    const rule = document.getElementById('club-rule');
    const reveal = document.getElementById('reveal-score');
    const respFeedback = document.getElementById('club-response-feedback');
    const respBtns = document.querySelectorAll('[data-club-response]');
    if (!feedback || !panel || !rule || !reveal) return;

    const selected = () => document.querySelector('input[name="club-choice"]:checked');
    const names = {
      drill: 'repeat familiar cards',
      build: 'build a difficult project',
      mentor: 'mentor newcomers'
    };
    let first = null;

    const descriptions = {
      cards: 'Completed cards: quick cards 120 points; project 30; mentoring 10. This rule rewards volume, regardless of what participants learn.',
      learning: 'Learning lens: the difficult project exposes conceptual gaps; mentoring deepens explanations; familiar cards consolidate basics. Ask what members can now explain or build—there is no single computed winner.',
      process: 'Experience lens: ask what felt absorbing, playful, frustrating, or welcoming. Different participants will report different experiences; no numerical ranking is supplied.'
    };

    const responseAnalyses = {
      optimize: 'Optimizing for 120 points secures sponsor funding in the short term—yet if students start believing quick card repetition IS learning, value capture has taken hold.',
      'care-score': 'Inventing a "Care Score" (e.g., +15 points per question answered) creates Goodhart’s Law in a new coat: members may stage quick, shallow questions just to earn care points.',
      portfolio: 'Negotiating portfolio demos and short student narratives keeps card counts as limited background evidence while defending space for difficult projects and unhurried mentoring.'
    };

    function describe() {
      document.getElementById('rule-feedback').textContent = descriptions[rule.value];
    }

    reveal.addEventListener('click', () => {
      if (!selected()) {
        feedback.textContent = 'Choose an approach before revealing the scoreboard.';
        return;
      }
      first = selected().value;
      panel.hidden = false;
      reveal.disabled = true;
      describe();
      feedback.textContent = `Your first choice was to ${names[first]}. Now examine the scoreboard, choose again if you wish, and compare.`;
    });

    document.getElementById('compare-score')?.addEventListener('click', () => {
      if (!first) {
        feedback.textContent = 'Make a first choice and reveal the scoreboard before comparing.';
        return;
      }
      const now = selected().value;
      feedback.textContent =
        `Before: ${names[first]}. After: ${names[now]}. ` +
        (first === now
          ? 'Your choice stayed the same. What helped you keep your purpose in view?'
          : 'Your choice changed. Was that a practical response to sponsor pressure, or did your idea of a good club meeting shift?') +
        ' Neither result alone establishes value capture.';
    });

    respBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.clubResponse;
        respBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        if (respFeedback) respFeedback.textContent = responseAnalyses[key] || '';
      });
    });

    rule.addEventListener('change', describe);

    document.getElementById('reset-score')?.addEventListener('click', () => {
      first = null;
      panel.hidden = true;
      reveal.disabled = false;
      rule.value = 'cards';
      document.querySelectorAll('input[name="club-choice"]').forEach(input => {
        input.checked = false;
      });
      respBtns.forEach(b => b.setAttribute('aria-pressed', 'false'));
      if (respFeedback) respFeedback.textContent = '';
      document.getElementById('protected-value').value = '';
      feedback.textContent = 'Choose an approach, then reveal the points.';
    });
  })();

  (() => {
    const preview = document.getElementById('agreement-preview');
    const statusEl = document.getElementById('agree-status');
    if (!preview) return;

    const fields = [
      { id: 'agree-purpose', label: 'Purpose', fallback: 'Name a purpose that resists simple counting.', sample: 'Genuine curiosity, honest debugging, and helping teammates feel safe asking questions.' },
      { id: 'agree-evidence', label: 'Limited evidence', fallback: 'Specify what a metric may inform, and what it must never decide alone.', sample: 'Weekly check-ins track pacing; they never replace code reviews or curiosity.' },
      { id: 'agree-agency', label: 'Agency protection', fallback: 'Note when to pause a streak, hide counts, or challenge a rule.', sample: 'Hide leaderboard rankings during drafting weeks and invite rule edits at mid-term.' },
      { id: 'agree-process', label: 'Unscored space', fallback: 'Reserve regular time to experiment without rankings.', sample: 'Friday 30-minute open sandbox with zero points or completion quotas.' },
      { id: 'agree-review', label: 'Weekly check-in', fallback: 'Ask whether the metric helped your purpose or quietly reshaped it.', sample: 'Next Friday: did our checklist support deeper work or create busywork?' }
    ];

    function getSummaryLines() {
      return fields.map(f => {
        const input = document.getElementById(f.id);
        const val = input && input.value.trim() ? input.value.trim() : f.fallback;
        return { label: f.label, val };
      });
    }

    function renderAgreement() {
      preview.replaceChildren();
      const title = document.createElement('h4');
      title.textContent = 'Draft Scoreboard Agreement (local-only preview)';
      const ul = document.createElement('ul');

      getSummaryLines().forEach(item => {
        const li = document.createElement('li');
        const strong = document.createElement('strong');
        strong.textContent = `${item.label}: `;
        li.append(strong, document.createTextNode(item.val));
        ul.append(li);
      });
      preview.append(title, ul);
    }

    fields.forEach(f => {
      document.getElementById(f.id)?.addEventListener('input', renderAgreement);
    });

    document.getElementById('agree-sample')?.addEventListener('click', () => {
      fields.forEach(f => {
        const el = document.getElementById(f.id);
        if (el) el.value = f.sample;
      });
      renderAgreement();
      if (statusEl) statusEl.textContent = 'Sample charter loaded—edit any line to match your group.';
    });

    document.getElementById('agree-copy')?.addEventListener('click', async () => {
      const text = 'Scoreboard Agreement\n' + getSummaryLines().map(item => `- ${item.label}: ${item.val}`).join('\n');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          if (statusEl) statusEl.textContent = 'Agreement copied to clipboard.';
        } else if (statusEl) {
          statusEl.textContent = 'Clipboard unavailable here—select and copy from the preview card below.';
        }
      } catch {
        if (statusEl) statusEl.textContent = 'Could not access clipboard—select and copy from the preview card below.';
      }
    });

    document.getElementById('agree-clear')?.addEventListener('click', () => {
      fields.forEach(f => {
        const el = document.getElementById(f.id);
        if (el) el.value = '';
      });
      renderAgreement();
      if (statusEl) statusEl.textContent = 'Draft cleared.';
    });

    renderAgreement();
  })();
})();
