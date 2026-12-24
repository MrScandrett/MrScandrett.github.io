import {features, distances} from './vision-features.mjs';
import weights from './vision-weights.mjs';

const $ = id => document.getElementById(id);
const labels = ['Circle', 'Square', 'Triangle'];
const filterRoles = [
  'Diagonal ↘',
  'Top edge',
  'Apex / peak',
  'Bright fill',
  'Right edge',
  'Mid band',
  'Notch',
  'Dark border'
];
const presets = {
  vedge: [-1, 0, 1, -1, 0, 1, -1, 0, 1],
  hedge: [-1, -1, -1, 0, 0, 0, 1, 1, 1],
  diag: [-1, -1, 0, -1, 0, 1, 0, 1, 1],
  sharpen: [0, -1, 0, -1, 5, -1, 0, -1, 0],
  blur: [0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11, 0.11],
  zero: [0, 0, 0, 0, 0, 0, 0, 0, 0]
};
const stages = [
  ['Pixels', 'Inspect the center pixel of the white box. The model averages red, green, and blue into one brightness value from 0 to 1.'],
  ['Convolution', 'Move the box across an edge. Each weight multiplies one pixel. Their nine products add up to one map value.'],
  ['Feature maps', 'Select any map 1–8 to inspect its learned filter. Edit weights, try a preset, or toggle Filter on to watch scores react.'],
  ['ReLU', 'Compare with Feature maps. Negative responses are clipped to 0; positive responses keep their exact value.'],
  ['Max pool', 'Each 2 × 2 block (gold outline) shrinks to its single maximum. Exact position inside the block disappears.'],
  ['Deep layer', 'Select any of the 12 deep maps. Each combines patterns from all 8 earlier maps; toggle Deep map on to ablate it.'],
  ['Softmax', 'The final 12 × 4 × 4 = 192 values feed three raw class logits. Softmax forces all three outputs to sum to 100%.']
];

let stage = 0;
let selected = 0;
let selected2 = 0;
let mode = 'inspect';
let x = 11;
let y = 3;
let baseline = null;
let rgb = null;
let input = null;
let result = null;
let isInverted = false;
let scanTimer = null;
let drawing = false;
let lastDraw = null;

const filters = weights[0].slice();
const enabled = Array(8).fill(true);
const enabled2 = Array(12).fill(true);

const buffer = document.createElement('canvas');
buffer.width = buffer.height = 24;
const ctx = buffer.getContext('2d', { willReadFrequently: true });

// Channel-major storage matches scripts/bake/train-vision.mjs. Keep raw, relu, and pool for inspection.
function block(values, size, w, count, mask) {
  const n = size - 2;
  const side = n >> 1;
  const channels = values.length / (size * size);
  const raw = new Float64Array(count * n * n);
  const pool = new Float64Array(count * side * side);
  for (let f = 0; f < count; f++) {
    if (mask && !mask[f]) continue;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let c = 0; c < channels; c++) {
          for (let v = 0; v < 3; v++) {
            for (let u = 0; u < 3; u++) {
              sum += values[(c * size + j + v) * size + i + u] * w[(f * channels + c) * 9 + v * 3 + u];
            }
          }
        }
        raw[(f * n + j) * n + i] = sum;
        if (j < side * 2 && i < side * 2) {
          const k = (f * side + (j >> 1)) * side + (i >> 1);
          pool[k] = Math.max(pool[k], sum);
        }
      }
    }
  }
  return { raw, relu: raw.map(z => Math.max(0, z)), pool };
}

function predict(useOriginal = false) {
  const w0 = useOriginal ? weights[0] : filters;
  const m1 = useOriginal ? null : enabled;
  const m2 = useOriginal ? null : enabled2;
  const first = block(input, 24, w0, 8, m1);
  const second = block(first.pool, 11, weights[1], 12, m2);
  const contrib = Array.from({ length: 12 }, (_, f) =>
    labels.map((__, i) => {
      let s = 0;
      for (let m = 0; m < 16; m++) {
        s += second.pool[f * 16 + m] * weights[2][192 * i + f * 16 + m];
      }
      return s;
    })
  );
  const scores = labels.map((_, i) =>
    contrib.reduce((sum, row) => sum + row[i], 0)
  );
  const maxScore = Math.max(...scores);
  const exp = scores.map(z => Math.exp(z - maxScore));
  const expSum = exp.reduce((a, b) => a + b, 0);
  return {
    first,
    second,
    contrib,
    scores,
    exp,
    expSum,
    p: exp.map(z => (100 * z) / expSum)
  };
}

function setInput(resetFilters = false) {
  rgb = ctx.getImageData(0, 0, 24, 24).data;
  input = Float64Array.from({ length: 576 }, (_, i) => (rgb[i * 4] + rgb[i * 4 + 1] + rgb[i * 4 + 2]) / 765);
  if (teaching) {
    frame = features(rgb);
    baseline = null;
    inspect();
    compare();
    return;
  }
  if (resetFilters) {
    reset();
  } else {
    baseline = predict(true).p;
    sync();
    render();
  }
}

function drawSample(choice) {
  isInverted = false;
  ctx.fillStyle = '#071221';
  ctx.fillRect(0, 0, 24, 24);
  ctx.fillStyle = '#7bf5da';
  ctx.strokeStyle = '#7bf5da';
  ctx.beginPath();
  if (choice === 0) {
    ctx.arc(12, 12, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (choice === 1) {
    ctx.rect(4, 4, 16, 16);
    ctx.fill();
  } else if (choice === 2) {
    ctx.moveTo(12, 3);
    ctx.lineTo(21, 21);
    ctx.lineTo(3, 21);
    ctx.closePath();
    ctx.fill();
  } else if (choice === 3) {
    for (let i = 0; i < 24; i += 4) ctx.rect(i, 0, 2, 24);
    ctx.fill();
  } else if (choice === 4) {
    const cx = 12, cy = 12.5, outer = 9.5, inner = 4.2;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (choice === 5) {
    ctx.lineWidth = 2.6;
    ctx.arc(12, 12, 7.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  setInput(false);
}

function weightColors(v) {
  if (Math.abs(v) < 0.05) {
    return { bg: '#142b40', border: '#3c5b75' };
  }
  const t = Math.min(1, Math.abs(v) / 1.5);
  if (v > 0) {
    const r = Math.round(20 - 8 * t);
    const g = Math.round(43 + 52 * t);
    const b = Math.round(64 + 21 * t);
    return { bg: `rgb(${r},${g},${b})`, border: '#4fd8c4' };
  }
  const r = Math.round(20 + 105 * t);
  const g = Math.round(43 - 6 * t);
  const b = Math.round(64 - 32 * t);
  return { bg: `rgb(${r},${g},${b})`, border: '#f28b79' };
}

function detectRole(f) {
  const orig = weights[0].slice(f * 9, f * 9 + 9);
  const cur = filters.slice(f * 9, f * 9 + 9);
  const matchesOrig = cur.every((v, i) => Math.abs(v - orig[i]) < 1e-4);
  if (matchesOrig) return filterRoles[f];
  for (const [key, arr] of Object.entries(presets)) {
    if (cur.every((v, i) => Math.abs(v - arr[i]) < 1e-4)) {
      return $('preset').querySelector(`option[value="${key}"]`)?.textContent || 'Custom';
    }
  }
  return 'Custom';
}

function inspect() {
  const sourceCanvas = $('source');
  const c = sourceCanvas.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(buffer, 0, 0, 240, 240);
  if (teaching) {
    const col = (x+1)>>2, row = (y+1)>>2;
    const cell = row*6+col;
    c.strokeStyle = '#ffcd65';
    c.lineWidth = 2;
    c.strokeRect(col*40+1,row*40+1,38,38);
    c.strokeStyle = 'white';
    c.strokeRect((x+1)*10+1,(y+1)*10+1,8,8);
    $('bench').style.setProperty('--cell-x',col*100/6+'%');
    $('bench').style.setProperty('--cell-y',row*100/6+'%');
    const edge = frame.edges[(y+1)*24+x+1];
    $('edge-readout').textContent = 'Edge '+edge.toFixed(2)+' · Patch max '+frame.pooled[cell].toFixed(2);
    return;
  }

  // Subtle pixel grid so 24x24 cells read clearly
  c.strokeStyle = 'rgba(148, 197, 224, 0.14)';
  c.lineWidth = 1;
  for (let g = 1; g < 24; g++) {
    c.beginPath();
    c.moveTo(g * 10 + 0.5, 0);
    c.lineTo(g * 10 + 0.5, 240);
    c.moveTo(0, g * 10 + 0.5);
    c.lineTo(240, g * 10 + 0.5);
    c.stroke();
  }

  if (stage < 5) {
    if (stage === 4) {
      const bx = (x >> 1) * 2;
      const by = (y >> 1) * 2;
      if (bx < 22 && by < 22) {
        c.save();
        c.setLineDash([4, 3]);
        c.strokeStyle = '#ffdf63';
        c.lineWidth = 2;
        c.strokeRect(bx * 10 + 1, by * 10 + 1, 40 - 2, 40 - 2);
        c.restore();
      }
    }
    c.strokeStyle = '#071221';
    c.lineWidth = 4;
    c.strokeRect(x * 10, y * 10, 30, 30);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 2;
    c.strokeRect(x * 10, y * 10, 30, 30);
    c.lineWidth = 1;
    for (let j = 0; j < 3; j++) {
      for (let u = 0; u < 3; u++) {
        c.strokeRect((x + u) * 10 + 0.5, (y + j) * 10 + 0.5, 9, 9);
      }
    }
  }

  const centerIdx = (y + 1) * 24 + x + 1;
  $('rgb').textContent = `Patch (${x},${y}) · RGB ${rgb.slice(centerIdx * 4, centerIdx * 4 + 3).join('·')} → ${input[centerIdx].toFixed(2)}`;

  if (stage < 5) {
    const tile = $('maps').children[selected]?.firstChild;
    if (tile) {
      const data = stage === 4 ? result.first.pool : stage === 3 ? result.first.relu : result.first.raw;
      const size = stage === 4 ? 11 : 22;
      paint(tile, data, size, selected, Math.max(0.00001, ...data.map(Math.abs)));
      const pen = tile.getContext('2d');
      pen.fillStyle = '#ffdf63';
      pen.fillRect(stage === 4 ? x >> 1 : x, stage === 4 ? y >> 1 : y, 1, 1);
    }

    const prodNodes = $('products').children;
    for (let v = 0; v < 3; v++) {
      for (let u = 0; u < 3; u++) {
        const idx = v * 3 + u;
        const pxVal = input[(y + v) * 24 + (x + u)];
        const wVal = filters[selected * 9 + idx];
        const prod = pxVal * wVal;
        const cell = prodNodes[idx];
        if (cell) {
          cell.className = 'hms-prod' + (prod > 0.005 ? ' is-pos' : prod < -0.005 ? ' is-neg' : '');
          cell.innerHTML = `<span>${pxVal.toFixed(2)}×${wVal.toFixed(1)}</span>${prod >= 0 ? '+' : ''}${prod.toFixed(2)}`;
        }
      }
    }

    const z = result.first.raw[selected * 484 + y * 22 + x];
    const reluVal = Math.max(0, z);
    const px = x >> 1;
    const py = y >> 1;
    const poolVal = result.first.pool[selected * 121 + py * 11 + px];

    if (!enabled[selected]) {
      $('math').innerHTML = `<span class="hms-math-warn">Filter ${selected + 1} disabled</span> — all values forced to 0.`;
    } else if (stage === 4 && px < 11 && py < 11) {
      const bx = px * 2;
      const by = py * 2;
      const vals = [
        result.first.relu[selected * 484 + by * 22 + bx],
        result.first.relu[selected * 484 + by * 22 + bx + 1],
        result.first.relu[selected * 484 + (by + 1) * 22 + bx],
        result.first.relu[selected * 484 + (by + 1) * 22 + bx + 1]
      ];
      const maxIdx = vals.indexOf(Math.max(...vals));
      const formatted = vals.map((v, idx) => (idx === maxIdx ? `<strong>${v.toFixed(2)}★</strong>` : v.toFixed(2))).join(', ');
      $('math').innerHTML = `2×2 block [${formatted}] → <strong>${poolVal.toFixed(2)}</strong>`;
    } else {
      const clipNote = z < 0 ? ' <span class="hms-math-warn">(clipped)</span>' : '';
      $('math').innerHTML = `Sum <strong>${z.toFixed(3)}</strong> → ReLU <strong>${reluVal.toFixed(3)}</strong>${clipNote} → Pool ${poolVal.toFixed(3)}`;
    }
  }
}

function paint(canvas, data, n, f, scale) {
  canvas.width = canvas.height = n;
  const c = canvas.getContext('2d');
  const image = c.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = data[f * n * n + i] / scale;
    const t = Math.sqrt(Math.abs(v));
    image.data.set(
      v < 0
        ? [20 + 226 * t, 16 + 87 * t, 40 + 67 * t, 255]
        : [10 + 95 * t, 19 + 230 * t, 38 + 186 * t, 255],
      4 * i
    );
  }
  c.putImageData(image, 0, 0);
}

function renderDeepInspector() {
  $('enabled2').checked = enabled2[selected2];
  const row = result.contrib[selected2];
  const maxAbs = Math.max(0.05, ...result.contrib.flat().map(Math.abs));
  $('deep-contrib').innerHTML = labels.map((name, i) => {
    const val = row[i];
    const pct = Math.min(100, (Math.abs(val) / maxAbs) * 100);
    return `<div class="hms-contrib-row">
      <span>${name}</span>
      <div class="hms-contrib-track"><div class="hms-contrib-fill${val < 0 ? ' is-neg' : ''}" style="width:${pct.toFixed(1)}%"></div></div>
      <span class="hms-contrib-val">${val >= 0 ? '+' : ''}${val.toFixed(2)}</span>
    </div>`;
  }).join('');

  if (stage === 6) {
    const parts = labels.map((name, i) =>
      `${name}: e<sup>${result.scores[i].toFixed(1)}</sup>=${result.exp[i].toFixed(2)} → <strong>${result.p[i].toFixed(1)}%</strong>`
    );
    $('softmax-math').innerHTML = `<div>Softmax (shifted by max):</div>${parts.join('<br>')}`;
  } else {
    const activeCount = enabled2.filter(Boolean).length;
    $('softmax-math').innerHTML = `<strong>${activeCount}/12</strong> deep maps active → ${activeCount * 16} of 192 final features feeding dense logits.`;
  }
}

function render() {
  result = predict(false);
  baseline ??= predict(true).p;

  const { first, second, p, scores } = result;
  const deep = stage >= 5;
  const n = [22, 22, 22, 22, 11, 9, 4][stage];
  const count = deep ? 12 : 8;
  const data = [first.raw, first.raw, first.raw, first.relu, first.pool, second.relu, second.pool][stage];
  const scale = Math.max(0.00001, ...data.map(Math.abs));

  $('layer').textContent = `${deep ? 'Layer 2' : 'Layer 1'} · ${count} maps · ${n} × ${n}`;
  $('feat-count').textContent = `${(count * n * n).toLocaleString()} values`;

  $('l1-panel').hidden = deep;
  $('l2-panel').hidden = !deep;
  if (deep) {
    $('filter').textContent = `Layer 2 · Deep Map ${selected2 + 1}`;
    $('filter-role').textContent = enabled2[selected2] ? '9×9×8 kernel' : 'Disabled';
    renderDeepInspector();
  } else {
    $('filter').textContent = `Layer 1 · Filter ${selected + 1}`;
    $('filter-role').textContent = enabled[selected] ? detectRole(selected) : 'Disabled';
  }

  const maps = $('maps');
  if (maps.childElementCount !== count || maps.dataset.deep !== String(deep)) {
    maps.dataset.deep = String(deep);
    maps.replaceChildren();
    for (let f = 0; f < count; f++) {
      const el = document.createElement('button');
      el.type = 'button';
      el.innerHTML = `<canvas aria-label="${deep ? 'Deep Map' : 'Map'} ${f + 1}"></canvas><span class="hms-map-idx">${f + 1}</span><span class="hms-map-off" hidden>OFF</span>`;
      el.onclick = () => {
        if (deep) selected2 = f;
        else selected = f;
        sync();
        render();
      };
      maps.append(el);
    }
  }

  Array.from(maps.children).forEach((el, f) => {
    const isSel = deep ? f === selected2 : f === selected;
    const isOff = deep ? !enabled2[f] : !enabled[f];
    el.setAttribute('aria-pressed', String(isSel));
    el.classList.toggle('is-off', isOff);
    el.querySelector('.hms-map-off').hidden = !isOff;
    paint(el.firstChild, data, n, f, scale);
  });

  $('swatch').classList.toggle('is-relu', stage >= 3);
  $('legend').textContent = `${stage < 3 ? 'Coral − · ' : ''}Mint + · Dark 0 · ±${scale.toFixed(2)}${deep ? '' : ' · Gold = patch'}`;

  const topIdx = p.indexOf(Math.max(...p));
  $('winner').textContent = `${labels[topIdx]} · ${p[topIdx].toFixed(1)}%`;

  $('scores').innerHTML = labels.map((name, i) => {
    const delta = p[i] - baseline[i];
    const sign = delta >= 0 ? '+' : '';
    return `<div class="hms-score-card${i === topIdx ? ' is-top' : ''}">
      <div class="hms-score-top"><span>${name}</span><b>${p[i].toFixed(1)}%</b></div>
      <progress aria-label="${name} probability" max="100" value="${p[i].toFixed(2)}"></progress>
      <div class="hms-score-meta"><span>Logit ${scores[i].toFixed(2)}</span><span>${sign}${delta.toFixed(1)} pts</span></div>
    </div>`;
  }).join('');

  const choice = $('sample').selectedIndex;
  const ood = $('ood-note');
  if (isInverted) {
    ood.classList.add('is-alert');
    ood.textContent = 'Inverted contrast: the network trained only on bright shapes over dark backgrounds, so dark-on-light flips its edge signs.';
  } else if (choice >= 3) {
    ood.classList.add('is-alert');
    ood.textContent = 'Out-of-distribution input: never seen in training, yet Softmax forces Circle + Square + Triangle to sum to 100%.';
  } else {
    ood.classList.remove('is-alert');
    ood.textContent = 'Trained on 20,000 bright shapes on dark backgrounds. Edit filters or draw to test what changes predictions.';
  }

  inspect();
}

function sync() {
  if (stage < 5) {
    $('filter').textContent = `Layer 1 · Filter ${selected + 1}`;
    $('enabled').checked = enabled[selected];
    $('filter-role').textContent = enabled[selected] ? detectRole(selected) : 'Disabled';
    Array.from($('kernel').children).forEach((el, i) => {
      const v = filters[9 * selected + i];
      el.value = +v.toFixed(3);
      const { bg, border } = weightColors(v);
      el.style.setProperty('--w-bg', bg);
      el.style.setProperty('--w-border', border);
    });
    const cur = filters.slice(selected * 9, selected * 9 + 9);
    const orig = weights[0].slice(selected * 9, selected * 9 + 9);
    let matched = 'learned';
    if (!cur.every((v, i) => Math.abs(v - orig[i]) < 1e-4)) {
      matched = '';
      for (const [key, arr] of Object.entries(presets)) {
        if (cur.every((v, i) => Math.abs(v - arr[i]) < 1e-4)) {
          matched = key;
          break;
        }
      }
    }
    $('preset').value = matched;
  } else {
    $('filter').textContent = `Layer 2 · Deep Map ${selected2 + 1}`;
    $('enabled2').checked = enabled2[selected2];
    $('filter-role').textContent = enabled2[selected2] ? '9×9×8 kernel' : 'Disabled';
  }
}

function reset() {
  stopScan();
  enabled.fill(true);
  enabled2.fill(true);
  filters.splice(0, 72, ...weights[0]);
  baseline = predict(true).p;
  sync();
  render();
}

function setMode(nextMode) {
  mode = nextMode;
  if (mode !== 'inspect') stopScan();
  document.querySelectorAll('[data-mode]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
  });
  const src = $('source');
  src.classList.toggle('is-draw', mode === 'draw');
  src.classList.toggle('is-erase', mode === 'erase');
}

function stopScan() {
  if (scanTimer) {
    clearInterval(scanTimer);
    scanTimer = null;
  }
  const btn = $('fx-scan');
  if (btn) {
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = 'Scan';
  }
}

function startScan() {
  if (scanTimer) {
    stopScan();
    return;
  }
  setMode('inspect');
  if (stage >= 5) go(1);
  const btn = $('fx-scan');
  btn.setAttribute('aria-pressed', 'true');
  btn.textContent = 'Pause';
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  scanTimer = setInterval(() => {
    if (stage >= 5) {
      stopScan();
      return;
    }
    x += 1;
    if (x > 21) {
      x = 0;
      y = (y + 2) % 22;
    }
    inspect();
  }, reduced ? 260 : 105);
}

// Build 3x3 kernel inputs and 3x3 live product tiles
for (let i = 0; i < 9; i++) {
  const el = document.createElement('input');
  el.type = 'number';
  el.step = '0.05';
  el.min = -5;
  el.max = 5;
  el.setAttribute('aria-label', `Weight ${i + 1} from −5 to 5`);
  el.oninput = () => {
    if (el.value !== '' && el.validity.valid) {
      filters[selected * 9 + i] = el.valueAsNumber;
      const { bg, border } = weightColors(el.valueAsNumber);
      el.style.setProperty('--w-bg', bg);
      el.style.setProperty('--w-border', border);
      render();
    }
  };
  el.onchange = () => {
    sync();
    render();
  };
  $('kernel').append(el);

  const pTile = document.createElement('div');
  pTile.className = 'hms-prod';
  $('products').append(pTile);
}

function go(i) {
  const animatePool = i === 4 && stage === 3 && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  stage = i;
  if (stage >= 5) stopScan();
  Array.from($('steps').children).forEach((el, j) => el.setAttribute('aria-pressed', String(j === i)));
  $('hint').textContent = stages[i][1];
  $('back').disabled = !i;
  $('next').textContent = i === 6 ? 'Start over' : 'Next →';
  sync();
  render();
  if (animatePool) {
    for (const tile of $('maps').querySelectorAll('canvas')) {
      tile.animate?.(
        [{ transform: 'scale(1)' }, { transform: 'scale(.55)', offset: 0.55 }, { transform: 'scale(1)' }],
        { duration: 550 }
      );
    }
  }
}

stages.forEach(([name], i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = `${i + 1} ${name}`;
  b.onclick = () => go(i);
  $('steps').append(b);
});

$('next').onclick = () => go((stage + 1) % 7);
$('back').onclick = () => go(stage - 1);
$('enabled').onchange = e => {
  enabled[selected] = e.target.checked;
  sync();
  render();
};
$('enabled2').onchange = e => {
  enabled2[selected2] = e.target.checked;
  sync();
  render();
};
$('preset').onchange = e => {
  const key = e.target.value;
  if (key === 'learned') {
    filters.splice(selected * 9, 9, ...weights[0].slice(selected * 9, selected * 9 + 9));
  } else if (presets[key]) {
    filters.splice(selected * 9, 9, ...presets[key]);
  }
  sync();
  render();
};
$('reset').onclick = reset;
$('sample').onchange = () => {
  stop();
  stopScan();
  $('notice').textContent = '';
  const idx = $('sample').selectedIndex;
  if (idx <= 5) drawSample(idx);
};

document.querySelectorAll('[data-mode]').forEach(btn => {
  btn.onclick = () => setMode(btn.dataset.mode);
});

$('fx-scan').onclick = startScan;

$('fx-invert').onclick = () => {
  const img = ctx.getImageData(0, 0, 24, 24);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = 255 - img.data[i];
    img.data[i + 1] = 255 - img.data[i + 1];
    img.data[i + 2] = 255 - img.data[i + 2];
  }
  ctx.putImageData(img, 0, 0);
  isInverted = !isInverted;
  setInput(false);
};

$('fx-shift').onclick = () => {
  const src = ctx.getImageData(0, 0, 24, 24);
  const dst = ctx.createImageData(24, 24);
  for (let row = 0; row < 24; row++) {
    for (let col = 0; col < 24; col++) {
      const sr = (row - 2 + 24) % 24;
      const sc = (col - 3 + 24) % 24;
      const di = (row * 24 + col) * 4;
      const si = (sr * 24 + sc) * 4;
      dst.data[di] = src.data[si];
      dst.data[di + 1] = src.data[si + 1];
      dst.data[di + 2] = src.data[si + 2];
      dst.data[di + 3] = 255;
    }
  }
  ctx.putImageData(dst, 0, 0);
  setInput(false);
};

$('fx-noise').onclick = () => {
  const img = ctx.getImageData(0, 0, 24, 24);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 56;
    img.data[i] = Math.max(0, Math.min(255, img.data[i] + n));
    img.data[i + 1] = Math.max(0, Math.min(255, img.data[i + 1] + n));
    img.data[i + 2] = Math.max(0, Math.min(255, img.data[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
  setInput(false);
};

$('fx-clear').onclick = () => {
  stop();
  stopScan();
  isInverted = false;
  ctx.fillStyle = '#071221';
  ctx.fillRect(0, 0, 24, 24);
  const opt = $('sample').options[6];
  opt.disabled = false;
  $('sample').selectedIndex = 6;
  $('notice').textContent = 'Draw mode · Paint on the 24 × 24 grid to test custom shapes.';
  setMode('draw');
  setInput(false);
};

const clamp = v => Math.max(0, Math.min(21, v));
const clampPx = v => Math.max(0, Math.min(23, v));
const source = $('source');

function paintBrush(px, py, erase) {
  ctx.fillStyle = erase ? '#071221' : '#7bf5da';
  const bx = Math.max(0, Math.min(22, px));
  const by = Math.max(0, Math.min(22, py));
  ctx.fillRect(bx, by, 2, 2);
}

function pointerAction(e) {
  const r = source.getBoundingClientRect();
  if (mode === 'inspect') {
    x = clamp(Math.floor(((e.clientX - r.left) * 24) / r.width) - 1);
    y = clamp(Math.floor(((e.clientY - r.top) * 24) / r.height) - 1);
    inspect();
    return;
  }
  const px = clampPx(Math.floor(((e.clientX - r.left) * 24) / r.width));
  const py = clampPx(Math.floor(((e.clientY - r.top) * 24) / r.height));
  const erase = mode === 'erase' || e.shiftKey || e.buttons === 2;
  if (lastDraw) {
    const steps = Math.max(Math.abs(px - lastDraw[0]), Math.abs(py - lastDraw[1]), 1);
    for (let s = 0; s <= steps; s++) {
      const ix = Math.round(lastDraw[0] + ((px - lastDraw[0]) * s) / steps);
      const iy = Math.round(lastDraw[1] + ((py - lastDraw[1]) * s) / steps);
      paintBrush(ix, iy, erase);
    }
  } else {
    paintBrush(px, py, erase);
  }
  lastDraw = [px, py];
  const drawOpt = $('sample').options[6];
  drawOpt.disabled = false;
  $('sample').selectedIndex = 6;
  setInput(false);
}

source.onpointerdown = e => {
  stopScan();
  source.setPointerCapture(e.pointerId);
  drawing = true;
  lastDraw = null;
  pointerAction(e);
};

source.onpointermove = e => {
  if (source.hasPointerCapture(e.pointerId) && drawing) {
    pointerAction(e);
  }
};

source.onpointerup = source.onpointercancel = () => {
  drawing = false;
  lastDraw = null;
};

source.onkeydown = e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (d) {
    e.preventDefault();
    stopScan();
    setMode('inspect');
    x = clamp(x + d[0]);
    y = clamp(y + d[1]);
    inspect();
  }
};

function photo(img, w, h) {
  isInverted = false;
  const s = Math.min(w, h);
  ctx.fillStyle = '#071221';
  ctx.fillRect(0, 0, 24, 24);
  ctx.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 24, 24);
  const photoOpt = $('sample').options[7];
  photoOpt.disabled = false;
  $('sample').selectedIndex = 7;
  $('notice').textContent = teaching ? 'Photo loaded · Center crop, 24 × 24 pixels.' : 'Photo loaded · Predictions compare only Circle, Square, and Triangle.';
  setInput(false);
}

$('upload').onclick = () => {
  stop();
  stopScan();
  $('file').click();
};

$('file').onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const img = await createImageBitmap(file);
    photo(img, img.width, img.height);
    img.close();
  } catch {
    $('notice').textContent = 'Could not read this image. Try a JPEG or PNG.';
  }
  e.target.value = '';
};

const video = document.createElement('video');
video.muted = true;
video.playsInline = true;
video.className = 'hms-video';
source.before(video);
video.hidden = true;

// Object teaching uses fixed features, independent of edits to the shape CNN.
let teaching = false, frame, liveTimer, cameraRequest = 0;
const groups = [[],[]];
const rows = groups.map((group,i) => {
  const letter = i ? 'B' : 'A';
  const row = document.createElement('div');
  row.innerHTML = `<input aria-label="Name of class ${letter}" maxlength="24" value="Class ${letter}">
    <button type="button" aria-label="Add example to class ${letter}"></button>
    <meter min="0" max="1" aria-label="Distance to class ${letter}"></meter><small></small>`;
  $('teaching').append(row);
  row.querySelector('input').oninput = compare;
  row.querySelector('button').onclick = () => {
    if (!frame || group.length>=24) return;
    group.push({color:frame.color,pooled:frame.pooled});
    compare();
  };
  return row;
});
function compare() {
  if (!frame) return;
  const mode = $('representation').value;
  const scores = distances(frame,groups,mode);
  rows.forEach((row,i) => {
    const add = row.querySelector('button');
    add.textContent = '+ Add · '+groups[i].length+'/24';
    add.disabled = groups[i].length>=24;
    row.querySelector('meter').value = Number.isFinite(scores[i]) ? scores[i] : 0;
    row.querySelector('small').textContent = Number.isFinite(scores[i]) ? scores[i].toFixed(3) : '—';
  });
  const best = scores[0]<scores[1]?0:1;
  const name = rows[best].querySelector('input').value.trim() || (best?'Class B':'Class A');
  $('match').textContent = groups.some(g=>!g.length) ? 'Add both classes' :
    scores[0]===scores[1] ? 'Equal distance' : 'Closest · '+name;
  $('feature-note').textContent = mode==='edges' ? 'Each cell keeps the strongest edge in a 4 × 4 patch.' :
    mode==='color' ? 'Each cell averages 16 RGB pixels.' : 'Color shows average RGB. Strong edges brighten each cell. Both features have equal weight.';
  for (const id of ['sobel','pooled']) {
    const canvas = $(id), pen = canvas.getContext('2d');
    const image = pen.createImageData(canvas.width,canvas.height);
    const values = id==='sobel'?frame.edges:frame.pooled;
    values.forEach((v,i) => {
      for (let c=0;c<3;c++) {
        const color = frame.color[3*i+c];
        image.data[4*i+c] = 255*(id==='sobel'||mode==='edges'?v:mode==='color'?color:color*(1-v)+v);
      }
      image.data[4*i+3]=255;
    });
    pen.putImageData(image,0,0);
  }
}
$('representation').onchange = compare;
$('forget').onclick = () => { groups.forEach(g=>g.length=0); compare(); };
function switchView(next) {
  stop();
  stopScan();
  teaching = next;
  setMode('inspect');
  $('bench').classList.toggle('teaching',next);
  $('cnn-view').setAttribute('aria-pressed',String(!next));
  $('object-view').setAttribute('aria-pressed',String(next));
  $('notice').textContent = '';
  setInput();
}
$('cnn-view').onclick = () => switchView(false);
$('object-view').onclick = () => switchView(true);
function liveFrame() {
  if (!video.videoWidth || video.readyState<2) return;
  isInverted = false;
  const s = Math.min(video.videoWidth,video.videoHeight);
  ctx.drawImage(video,(video.videoWidth-s)/2,(video.videoHeight-s)/2,s,s,0,0,24,24);
  $('sample').options[7].disabled=false;
  $('sample').selectedIndex=7;
  setInput();
}

function stop() {
  cameraRequest++;
  clearInterval(liveTimer);
  $('bench').classList.remove('streaming');
  if (video.srcObject) $('notice').textContent = '';
  video.srcObject?.getTracks().forEach(track => track.stop());
  video.srcObject = null;
  video.hidden = true;
  source.hidden = false;
  $('camera').textContent = 'Camera';
}

$('camera').onclick = async () => {
  stopScan();
  if (video.srcObject) {
    if (teaching) liveFrame();
    else if (video.videoWidth) photo(video, video.videoWidth, video.videoHeight);
    stop();
    return;
  }
  $('camera').disabled = true;
  const request = ++cameraRequest;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    if (request !== cameraRequest || document.hidden) {
      stream.getTracks().forEach(track=>track.stop());
      return;
    }
    video.srcObject = stream;
    video.hidden = false;
    source.hidden = true;
    await video.play();
    if (request !== cameraRequest) return;
    if (teaching) {
      $('bench').classList.add('streaming');
      $('camera').textContent = 'Stop camera';
      $('notice').textContent = 'Live · 4 frames per second · Processed on this device';
      liveFrame();
      liveTimer = setInterval(liveFrame,250);
      return;
    }
    $('camera').textContent = 'Take photo';
    $('notice').textContent = 'Live preview · Click Take photo to run the network.';
  } catch {
    stop();
    $('notice').textContent = 'Camera unavailable. Open a photo, draw, or choose a sample.';
  } finally {
    $('camera').disabled = false;
  }
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stopScan(); stop(); }
});
window.addEventListener('pagehide', () => {
  stop();
  stopScan();
});

// Below-the-fold Missions
const missionConfig = {
  m1: { sample: 2, stage: 1, filter: 0, x: 12, y: 6, note: 'Mission 1: Triangle loaded in Convolution. Drag the white patch across sloping edges vs. the flat interior.' },
  m2: { sample: 1, stage: 2, filter: 4, x: 18, y: 8, note: 'Mission 2: Square loaded with Filter 5 (Right edge). Toggle Filter on to see how predictions shift.' },
  m3: { sample: 0, stage: 3, filter: 0, x: 11, y: 3, note: 'Mission 3: Circle loaded in ReLU. Try Shift first, then click Invert to see contrast sensitivity.' },
  m4: { sample: 4, stage: 6, filter: 0, x: 11, y: 3, note: 'Mission 4: Star loaded in Softmax. Notice how high confidence does not mean the network knows Star!' }
};

document.querySelectorAll('[data-mission]').forEach(btn => {
  btn.addEventListener('click', () => {
    const cfg = missionConfig[btn.dataset.mission];
    if (!cfg) return;
    if (teaching) switchView(false);
    stop();
    stopScan();
    setMode('inspect');
    enabled.fill(true);
    enabled2.fill(true);
    filters.splice(0, 72, ...weights[0]);
    $('sample').selectedIndex = cfg.sample;
    drawSample(cfg.sample);
    selected = cfg.filter;
    selected2 = 0;
    x = cfg.x;
    y = cfg.y;
    $('notice').textContent = cfg.note;
    go(cfg.stage);
    $('bench').scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
});

// Persist mission checkboxes
const missionStorageKey = 'hms-missions-v1';
let savedMissions = {};
try {
  savedMissions = JSON.parse(localStorage.getItem(missionStorageKey) || '{}') || {};
} catch {
  savedMissions = {};
}
document.querySelectorAll('[data-mission-done]').forEach(box => {
  const id = box.dataset.missionDone;
  box.checked = Boolean(savedMissions[id]);
  box.addEventListener('change', () => {
    savedMissions[id] = box.checked;
    try {
      localStorage.setItem(missionStorageKey, JSON.stringify(savedMissions));
    } catch {
      // Ignore private-browsing storage limits
    }
  });
});

// Quick Concept Check Quiz
document.querySelectorAll('[data-quiz]').forEach(item => {
  const feedback = item.querySelector('.hms-quiz-feedback');
  const buttons = item.querySelectorAll('button[data-correct]');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(other => {
        other.classList.remove('is-correct', 'is-wrong');
        other.setAttribute('aria-pressed', 'false');
      });
      const ok = btn.dataset.correct === 'true';
      btn.classList.add(ok ? 'is-correct' : 'is-wrong');
      btn.setAttribute('aria-pressed', 'true');
      feedback.textContent = btn.dataset.explain || (ok ? 'Correct!' : 'Try another option.');
    });
  });
});

drawSample(0);
go(0);
