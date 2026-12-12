(function () {
  /* ── Sorting Visualiser ────────────────────────────── */
  const canvas  = document.getElementById('sa-canvas');
  const ctx     = canvas.getContext('2d');
  const rAlgo   = document.getElementById('sa-r-algo');
  const rSteps  = document.getElementById('sa-r-steps');
  const rComps  = document.getElementById('sa-r-comps');
  const speedEl = document.getElementById('sa-speed');
  const sizeEl  = document.getElementById('sa-size');
  const startBtn= document.getElementById('sa-start-btn');
  const rDone   = document.getElementById('sa-r-done');

  const RACE_KEYS  = ['bubble', 'merge', 'quick'];
  const RACE_NAMES = { bubble: 'Bubble Sort', merge: 'Merge Sort', quick: 'Quicksort' };
  const RACE_COLORS= { bubble: '#ff3b30', merge: '#34c759', quick: '#5856d6' };
  const raceCanvases = {};
  const raceCtx = {};
  RACE_KEYS.forEach(k => {
    raceCanvases[k] = document.getElementById('race-canvas-' + k);
    raceCtx[k] = raceCanvases[k].getContext('2d');
  });

  let arr = [], N = 20, algo = 'bubble', mode = 'single';
  let steps = [], stepIdx = 0, comparisons = 0, stepCount = 0;
  let running = false, rafId = null, lastTime = 0;

  let raceSteps = { bubble: [], merge: [], quick: [] };
  let raceIdx = { bubble: 0, merge: 0, quick: 0 };
  let raceComparisons = { bubble: 0, merge: 0, quick: 0 };
  let raceDone = { bubble: false, merge: false, quick: false };
  let raceRunning = false, raceRafId = null, raceLastTime = 0;

  function resizeCanvas(cv) {
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(cv.clientWidth * scale), h = Math.round(cv.clientHeight * scale);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    cv.getContext('2d').setTransform(scale,0,0,scale,0,0);
  }

  function resize() { resizeCanvas(canvas); }

  function randomArr(n) {
    const a = [];
    for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 90) + 10);
    return a;
  }

  // ── Generate all steps for chosen algorithm ──
  function generateBubbleSteps(a) {
    const s = [], arr = a.slice();
    const sorted = new Set();
    for (let i = 0; i < arr.length; i++) {
      let swapped = false;
      for (let j = 0; j < arr.length - i - 1; j++) {
        s.push({ arr: arr.slice(), comparing: [j, j+1], sorted: new Set(sorted) });
        if (arr[j] > arr[j+1]) {
          [arr[j], arr[j+1]] = [arr[j+1], arr[j]];
          swapped = true;
        }
      }
      sorted.add(arr.length - i - 1);
      if (!swapped) break;
    }
    for (let i = 0; i < arr.length; i++) sorted.add(i);
    s.push({ arr: arr.slice(), comparing: [], sorted: new Set(sorted) });
    return s;
  }

  function generateMergeSteps(inputArr) {
    const s = [];
    const arr = inputArr.slice();
    const sorted = new Set();

    function merge(arr, l, m, r, sortedSet) {
      const left  = arr.slice(l, m+1);
      const right = arr.slice(m+1, r+1);
      let i = 0, j = 0, k = l;
      while (i < left.length && j < right.length) {
        s.push({ arr: [...arr.slice(0,k), ...left.slice(i), ...right.slice(j), ...arr.slice(r+1)], comparing: [k, k+left.length-i], sorted: new Set(sortedSet) });
        if (left[i] <= right[j]) { arr[k++] = left[i++]; }
        else                     { arr[k++] = right[j++]; }
      }
      while (i < left.length)  { arr[k++] = left[i++]; }
      while (j < right.length) { arr[k++] = right[j++]; }

    }

    function mergeSort(arr, l, r, sortedSet) {
      if (l >= r) return;
      const m = Math.floor((l + r) / 2);
      mergeSort(arr, l, m, sortedSet);
      mergeSort(arr, m+1, r, sortedSet);
      merge(arr, l, m, r, sortedSet);
    }

    mergeSort(arr, 0, arr.length - 1, sorted);
    for (let i = 0; i < arr.length; i++) sorted.add(i);
    s.push({ arr: arr.slice(), comparing: [], sorted: new Set(sorted) });
    return s;
  }

  function generateQuickSteps(inputArr) {
    const s = [];
    const arr = inputArr.slice();
    const sorted = new Set();

    function partition(arr, lo, hi) {
      const pivot = arr[hi];
      let i = lo - 1;
      for (let j = lo; j < hi; j++) {
        s.push({ arr: arr.slice(), comparing: [j, hi], sorted: new Set(sorted) });
        if (arr[j] <= pivot) {
          i++;
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
      }
      [arr[i+1], arr[hi]] = [arr[hi], arr[i+1]];
      return i + 1;
    }

    function quickSort(arr, lo, hi) {
      if (lo >= hi) {
        if (lo === hi) sorted.add(lo);
        return;
      }
      const p = partition(arr, lo, hi);
      sorted.add(p);
      quickSort(arr, lo, p - 1);
      quickSort(arr, p + 1, hi);
    }

    quickSort(arr, 0, arr.length - 1);
    for (let i = 0; i < arr.length; i++) sorted.add(i);
    s.push({ arr: arr.slice(), comparing: [], sorted: new Set(sorted) });
    return s;
  }

  function buildSteps() {
    if (algo === 'bubble') steps = generateBubbleSteps(arr);
    else if (algo === 'merge') steps = generateMergeSteps(arr);
    else steps = generateQuickSteps(arr);
    stepIdx = 0;
    comparisons = 0;
    stepCount = 0;
    rSteps.textContent = '0';
    rComps.textContent = '0';
  }

  function drawBars(c, cv, n, state) {
    const W = cv.clientWidth, H = cv.clientHeight;
    if (!W || !H) return;
    const pitch = (W - 20) / n, width = pitch * .79;
    const labels = cv === canvas && pitch >= 21;
    const base = H - 9, height = base - (labels ? 24 : 8);
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#ffffff20';
    for (let i = 0; i <= 4; i++) c.fillRect(10, base - Math.round(height*i/4), W-20, 1);
    c.font = 'bold 12px monospace';
    c.textAlign = 'center';
    state.arr.forEach((v, i) => {
      const x = 10 + (i + .5) * pitch;
      const h = height * v / 100;
      const active = state.comparing.includes(i);
      const gradient = c.createLinearGradient(0,base-h,0,base);
      const colors = active ? ['#ffdc78','#ff8038'] : state.sorted.has(i)
        ? ['#89ffcf','#12ac86'] : ['#8adfff','#7365ee'];
      gradient.addColorStop(0, colors[0]);
      gradient.addColorStop(1, colors[1]);
      c.fillStyle = gradient;
      c.beginPath();
      c.roundRect(x-width/2,base-h,width,h,Math.min(5,width/2));
      c.fill();
      c.fillStyle = active ? '#ffdc78' : '#e6edff';
      if (labels) c.fillText(String(v),x,base-h-6);
      if (active) c.fillRect(x-width/2,base+3,width,3);
    });
  }

  function draw(state) {
    resize();
    drawBars(ctx, canvas, N, state);
  }

  // ── Race mode: run all three on the identical array ──
  function buildRaceSteps() {
    raceSteps.bubble = generateBubbleSteps(arr);
    raceSteps.merge  = generateMergeSteps(arr);
    raceSteps.quick  = generateQuickSteps(arr);
    RACE_KEYS.forEach(k => {
      raceIdx[k] = 0;
      raceComparisons[k] = 0;
      raceDone[k] = false;
      document.getElementById('race-lane-' + k).classList.remove('is-done');
      document.getElementById('race-stat-' + k).textContent = '0 comparisons';
    });
    document.getElementById('sa-race-result').hidden = true;
  }

  function drawRaceState(k, state) {
    resizeCanvas(raceCanvases[k]);
    drawBars(raceCtx[k], raceCanvases[k], N, state);
  }

  function drawRaceInitial() {
    RACE_KEYS.forEach(k => drawRaceState(k, { arr: arr.slice(), comparing: [], sorted: new Set() }));
  }

  function raceTick(ts) {
    if (!raceRunning) return;
    const delay = (11 - parseInt(speedEl.value)) * 30;
    if (ts - raceLastTime < delay) { raceRafId = requestAnimationFrame(raceTick); return; }
    raceLastTime = ts;

    let allDone = true;
    RACE_KEYS.forEach(k => {
      if (raceDone[k]) return;
      const laneSteps = raceSteps[k];
      if (raceIdx[k] >= laneSteps.length) {
        raceDone[k] = true;
        document.getElementById('race-lane-' + k).classList.add('is-done');
        return;
      }
      allDone = false;
      const state = laneSteps[raceIdx[k]];
      drawRaceState(k, state);
      if (state.comparing && state.comparing.length > 0) raceComparisons[k]++;
      document.getElementById('race-stat-' + k).textContent = raceComparisons[k] + ' comparisons';
      raceIdx[k]++;
    });

    if (allDone) {
      raceRunning = false;
      startBtn.textContent = 'Start';
      showRaceResult();
      return;
    }
    raceRafId = requestAnimationFrame(raceTick);
  }

  function showRaceResult() {
    const max = Math.max(raceComparisons.bubble, raceComparisons.merge, raceComparisons.quick, 1);
    const fastestKey = RACE_KEYS.reduce((a, b) => raceComparisons[b] < raceComparisons[a] ? b : a);
    const ratio = fastestKey !== 'bubble' && raceComparisons[fastestKey] > 0
      ? (raceComparisons.bubble / raceComparisons[fastestKey]).toFixed(1)
      : null;

    const headline = document.getElementById('sa-race-headline');
    headline.textContent = ratio
      ? 'On this array of ' + N + ' items, Bubble Sort needed ' + raceComparisons.bubble + ' comparisons — ' + ratio + '× more than ' + RACE_NAMES[fastestKey] + '’s ' + raceComparisons[fastestKey] + '.'
      : 'Final comparisons — Bubble: ' + raceComparisons.bubble + ', Merge: ' + raceComparisons.merge + ', Quick: ' + raceComparisons.quick + '.';

    const barsEl = document.getElementById('sa-race-bars');
    barsEl.innerHTML = RACE_KEYS.map(k => {
      const pct = Math.max(2, Math.round(raceComparisons[k] / max * 100));
      return '<div class="cl-race-bar-row">' +
        '<span>' + RACE_NAMES[k].split(' ')[0] + '</span>' +
        '<div class="cl-race-bar-track"><div class="cl-race-bar-fill" style="width:' + pct + '%;background:' + RACE_COLORS[k] + ';"></div></div>' +
        '<span class="cl-race-bar-label">' + raceComparisons[k] + '</span>' +
      '</div>';
    }).join('');

    document.getElementById('sa-race-result').hidden = false;
    rDone.textContent = headline.textContent;
  }

  function tick(ts) {
    if (!running) return;
    const delay = (11 - parseInt(speedEl.value)) * 30;
    if (ts - lastTime < delay) { rafId = requestAnimationFrame(tick); return; }
    lastTime = ts;

    if (stepIdx >= steps.length) {
      running = false;
      startBtn.textContent = 'Start';
      if (steps.length > 0) draw(steps[steps.length - 1]);
      rDone.textContent = 'Sort complete after ' + stepCount + ' steps and ' + comparisons + ' comparisons.';
      return;
    }

    advance();
    rafId = requestAnimationFrame(tick);
  }

  function advance() {
    const state = steps[stepIdx];
    draw(state);
    if (state.comparing && state.comparing.length > 0) comparisons++;
    stepCount++;
    rSteps.textContent = stepCount;
    rComps.textContent = comparisons;
    stepIdx++;
  }

  window.saReset = function() {
    saStop();
    rDone.textContent = '';
    if (mode === 'race') {
      buildRaceSteps();
      drawRaceInitial();
    } else {
      buildSteps();
      draw({arr, comparing: [], sorted: new Set()});
    }
  };

  window.saStep = function() {
    saStop();
    if (stepIdx >= steps.length) window.saReset();
    advance();
    rDone.textContent = stepIdx === steps.length ? 'Sort complete.' : 'Step ' + stepIdx;
  };

  // ── Public controls ──
  window.saSetAlgo = function(name) {
    algo = name;
    document.getElementById('sa-tip').textContent = {
      bubble: 'Compare neighbors. If the left bar is taller, swap them. Watch the largest value travel right.',
      merge: 'Combine two sorted groups by taking the smaller front bar each time. Watch the groups grow.',
      quick: 'The right orange bar is the pivot. Values at or below it move to the left side of the partition.'
    }[name];
    ['bubble','merge','quick'].forEach(a => {
      const btn = document.getElementById('sa-btn-' + a);
      btn.setAttribute('aria-pressed', String(a === name));
      btn.style.background = a === name ? '#5856d6' : '';
      btn.style.color = a === name ? '#fff' : '';
    });
    rAlgo.textContent = name.charAt(0).toUpperCase() + name.slice(1);
    saStop();
    rDone.textContent = '';
    buildSteps();
    draw({ arr: arr.slice(), comparing: [], sorted: new Set() });
  };

  window.saSetMode = function(name) {
    if (mode === name) return;
    saStop();
    mode = name;
    document.getElementById('sa-step').hidden = name === 'race';

    ['single', 'race'].forEach((m) => {
      const btn = document.getElementById('sa-mode-' + m);
      btn.classList.toggle('ll-active', m === name);
      btn.setAttribute('aria-pressed', String(m === name));
    });

    document.getElementById('sa-single-view').hidden = name !== 'single';
    document.getElementById('sa-race-view').hidden = name !== 'race';
    document.getElementById('sa-algo-picker').hidden = name === 'race';
    document.getElementById('sa-readouts').hidden = name === 'race';
    rDone.textContent = '';

    if (name === 'race') {
      buildRaceSteps();
      drawRaceInitial();
    } else {
      buildSteps();
      draw({ arr: arr.slice(), comparing: [], sorted: new Set() });
    }
  };

  window.saShuffle = function() {
    saStop();
    N = parseInt(sizeEl.value);
    arr = randomArr(N);
    if (mode === 'race') {
      buildRaceSteps();
      drawRaceInitial();
    } else {
      buildSteps();
      draw({ arr: arr.slice(), comparing: [], sorted: new Set() });
    }
  };

  window.saToggle = function() {
    if (mode === 'race') {
      if (raceRunning) { saStop(); return; }
      if (RACE_KEYS.every(k => raceIdx[k] >= raceSteps[k].length)) buildRaceSteps();
      rDone.textContent = '';
      raceRunning = true;
      startBtn.textContent = 'Pause';
      raceLastTime = 0;
      raceRafId = requestAnimationFrame(raceTick);
      return;
    }
    if (running) { saStop(); }
    else {
      if (stepIdx >= steps.length) {
        buildSteps();
      }
      rDone.textContent = '';
      running = true;
      startBtn.textContent = 'Pause';
      lastTime = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  function saStop() {
    running = false;
    raceRunning = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (raceRafId) { cancelAnimationFrame(raceRafId); raceRafId = null; }
    startBtn.textContent = 'Start';
  }

  speedEl.addEventListener('input', () => {
    document.getElementById('sa-speed-val').textContent = speedEl.value;
  });
  sizeEl.addEventListener('input', () => {
    document.getElementById('sa-size-val').textContent = sizeEl.value;
    window.saShuffle();
  });

  // Init
  N = 20;
  arr = randomArr(N);
  rAlgo.textContent = 'Bubble';
  buildSteps();
  resize();
  draw({ arr: arr.slice(), comparing: [], sorted: new Set() });
  function redrawCurrent() {
    if (mode === 'race') {
      RACE_KEYS.forEach(k => {
        const idx = raceIdx[k] - 1;
        const state = raceSteps[k][idx] || { arr: arr.slice(), comparing: [], sorted: new Set() };
        drawRaceState(k, state);
      });
    } else if (steps.length > 0 && stepIdx > 0) {
      draw(steps[Math.max(0, stepIdx-1)]);
    } else {
      draw({ arr: arr.slice(), comparing: [], sorted: new Set() });
    }
  }
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  canvas.addEventListener('keydown', (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      window.saToggle();
    } else if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      window.saStep();
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      window.saReset();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (running || raceRunning)) saStop();
  });
  new ResizeObserver(redrawCurrent).observe(document.getElementById('sort-lab'));
  window.addEventListener('resize', redrawCurrent);
  new MutationObserver(redrawCurrent).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme', 'data-lighting']
  });

  /* ── Practice checkers ────────────────────────────── */
  window.saCheck = function(n, correct, tol) {
    const input = document.getElementById('saans-' + n);
    const fb    = document.getElementById('safb-' + n);
    const hint  = document.getElementById('sahint-' + n);
    const val   = parseFloat(input.value);
    fb.className = 'cl-feedback';
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.classList.add('err'); return; }
    if (Math.abs(val - correct) <= tol) {
      fb.textContent = '✓ Correct!'; fb.classList.add('ok');
      hint.style.display = 'none'; input.style.borderColor = '#34c759';
    } else {
      fb.textContent = '✗ Try again'; fb.classList.add('err');
      hint.style.display = 'block'; input.style.borderColor = '#ff3b30';
    }
  };

  window.saCheckText = function(n, correct) {
    const input = document.getElementById('saans-' + n);
    const fb    = document.getElementById('safb-' + n);
    const hint  = document.getElementById('sahint-' + n);
    fb.className = 'cl-feedback';
    if (!input.value) { fb.textContent = 'Make a selection.'; fb.classList.add('err'); return; }
    if (input.value === correct) {
      fb.textContent = '✓ Correct!'; fb.classList.add('ok');
      hint.style.display = 'none'; input.style.borderColor = '#34c759';
    } else {
      fb.textContent = '✗ Try again'; fb.classList.add('err');
      hint.style.display = 'block'; input.style.borderColor = '#ff3b30';
    }
  };

})();
