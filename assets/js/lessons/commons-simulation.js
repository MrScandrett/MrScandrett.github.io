(function () {
  'use strict';

  var pastureCanvas = document.getElementById('pastureCanvas');
  var graphCanvas = document.getElementById('commonsGraph');
  if (!pastureCanvas || !graphCanvas) return;
  var pctx = pastureCanvas.getContext('2d');
  var gctx = graphCanvas.getContext('2d');

  var f1Slider = document.getElementById('f1Slider');
  var f1Label = document.getElementById('f1Label');
  var herdEls = {
    f1: document.getElementById('f1Herd'),
    f2: document.getElementById('f2Herd'),
    f3: document.getElementById('f3Herd'),
    f4: document.getElementById('f4Herd'),
    f5: document.getElementById('f5Herd')
  };
  var healthFill = document.getElementById('healthFill');
  var healthPct = document.getElementById('healthPct');
  var advanceBtn = document.getElementById('advanceBtn');
  var resetBtn = document.getElementById('resetBtn');

  var FARMERS = ['f1', 'f2', 'f3', 'f4', 'f5'];
  var COLORS = { f1: '#b63e50', f2: '#a25b16', f3: '#157b91', f4: '#7950a3', f5: '#7e6b11' };
  var LINE_STYLES = [[], [9, 4], [3, 3], [10, 3, 2, 3], [2, 5]];

  // ── Model constants ──
  var CAPACITY = 100;
  var GROWTH_RATE = 0.6;
  var CONSUMPTION_PER_ANIMAL = 1;
  var PRICE_PER_ANIMAL = 10;
  var MAX_HERD = 10;
  var SUSTAINABLE_TOTAL = (GROWTH_RATE * CAPACITY / 4) / CONSUMPTION_PER_ANIMAL;
  var COOP_HERD = Math.max(1, Math.round(SUSTAINABLE_TOTAL / FARMERS.length));

  var ruleSelect = document.getElementById('commons-rule');
  var state, history, sheep, collapsed, lastBalance, finished;
  var SEASONS = 10;
  var GOALS = { health: 50, income: 150, group: 700 };
  var seed = Math.floor(Math.random() * 9000) + 1000;
  var completed = {};
  var quotaSlider = document.getElementById('commons-quota');
  var minusBtn = document.getElementById('herdMinus');
  var plusBtn = document.getElementById('herdPlus');
  var ruleNames = { open: 'Open access', quota: 'Fixed quota', council: 'Village council' };
  var ruleNotes = {
    open: 'No collective limits. Other farmers follow their own strategies.',
    quota: 'Everyone is limited to three sheep. The model assumes perfect enforcement.',
    council: 'Set a shared limit each season. All five farmers obey it; real councils must negotiate, monitor and enforce rules.'
  };
  function el(id) { return document.getElementById(id); }
  function set(id, value) { el(id).textContent = value; }
  function totalWealth(wealth) { return FARMERS.reduce(function (sum, f) { return sum + wealth[f]; }, 0); }
  function roundNumber(value) { return value.toFixed(1).replace(/\.0$/, ''); }
  function cap() { return ruleSelect.value === 'quota' ? 3 : ruleSelect.value === 'council' ? Number(quotaSlider.value) : MAX_HERD; }
  function growth() { return GROWTH_RATE * state.health * (1 - state.health / CAPACITY); }
  function nextHealth(total) { return Math.max(0, Math.min(CAPACITY, state.health + growth() - total * CONSUMPTION_PER_ANIMAL)); }
  // The trial number and season determine the random farmer's choice, independently of decisions.
  function trialChoice(round) {
    var n = (seed ^ Math.imul(round, 0x9e3779b1)) >>> 0;
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0;
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) % 6 + 1;
  }
  function proposedHerds(randomHerd) {
    var next = {
      f1: Number(f1Slider.value),
      f2: aiHerd('f2', state.herds),
      f3: aiHerd('f3', state.herds),
      f4: aiHerd('f4', state.herds),
      f5: randomHerd
    };
    FARMERS.forEach(function (f) { next[f] = Math.min(cap(), next[f]); });
    return next;
  }
  function herdTotal(herds) { return FARMERS.reduce(function (sum, f) { return sum + herds[f]; }, 0); }
  function rangeText(a, b) { return roundNumber(a) === roundNumber(b) ? roundNumber(a) : roundNumber(a) + '–' + roundNumber(b); }

  function updateForecast() {
    f1Slider.max = String(cap());
    if (Number(f1Slider.value) > cap()) f1Slider.value = String(cap());
    f1Label.textContent = f1Slider.value;
    set('commons-quota-label', quotaSlider.value);
    minusBtn.disabled = finished || Number(f1Slider.value) === 0;
    plusBtn.disabled = finished || Number(f1Slider.value) >= cap();
    quotaSlider.disabled = f1Slider.disabled = finished;
    if (finished) {
      ['income', 'grazing', 'growth', 'health'].forEach(function (key) { set('commons-forecast-' + key, '—'); });
      set('commons-forecast-note', 'The trial has ended.');
      el('commons-forecast').dataset.risk = 'safe';
      return;
    }
    var low = herdTotal(proposedHerds(1));
    var high = herdTotal(proposedHerds(6));
    var minHealth = nextHealth(high), maxHealth = nextHealth(low);
    set('commons-forecast-income', roundNumber(Number(f1Slider.value) * PRICE_PER_ANIMAL * state.health / CAPACITY));
    set('commons-forecast-grazing', rangeText(low, high) + ' sheep');
    set('commons-forecast-growth', roundNumber(growth()));
    set('commons-forecast-health', rangeText(minHealth, maxHealth));
    var risk = minHealth === 0 ? 'danger' : minHealth < state.health ? 'warning' : 'safe';
    el('commons-forecast').dataset.risk = risk;
    set('commons-forecast-note', minHealth === 0 ? 'Risk of collapse! Try reducing grazing.' : high > growth() ? 'Grazing may exceed regrowth this season.' : 'Regrowth can cover the forecast grazing.');
  }

  function updateGame() {
    var round = history.length - 1;
    set('commons-seed', 'Trial ' + seed);
    set('commons-season', 'Season ' + round + ' / ' + SEASONS);
    var pips = el('commons-season-pips');
    pips.replaceChildren();
    for (var i = 1; i <= SEASONS; i++) {
      var pip = document.createElement('span');
      if (i <= round) pip.className = 'is-played';
      else if (i === round + 1 && !finished) pip.className = 'is-next';
      pips.append(pip);
    }
    var group = totalWealth(state.wealth);
    [['health', state.health, GOALS.health], ['income', state.wealth.f1, GOALS.income], ['group', group, GOALS.group]].forEach(function (goal) {
      var target = el('commons-goal-' + goal[0]);
      target.textContent = roundNumber(goal[1]) + ' / ' + goal[2];
      target.dataset.met = String(goal[1] >= goal[2]);
    });
    FARMERS.forEach(function (f) {
      set(f + 'Wealth', roundNumber(state.wealth[f]) + ' income');
      set(f + 'Farm', FARM_STAGES[farmStage(state.wealth[f])]);
    });
    set('commons-turn-heading', finished ? 'Trial complete' : 'Plan season ' + (round + 1));
    advanceBtn.disabled = finished;
    advanceBtn.textContent = finished ? 'Game over' : 'Play season ' + (round + 1) + ' →';
    updateForecast();
  }

  function renderComparisons() {
    var tbody = el('commons-compare-results');
    tbody.replaceChildren();
    Object.keys(ruleNames).forEach(function (key) {
      var row = tbody.insertRow(), result = completed[key];
      var heading = document.createElement('th');
      heading.scope = 'row'; heading.textContent = ruleNames[key]; row.append(heading);
      (result ? [result.seed, result.round, roundNumber(result.health), roundNumber(result.income), roundNumber(result.group), result.outcome] : ['—', '—', '—', '—', '—', 'Not played']).forEach(function (value) { row.insertCell().textContent = value; });
    });
  }

  function finishGame() {
    finished = true;
    var group = totalWealth(state.wealth);
    var won = !collapsed && state.health >= GOALS.health && state.wealth.f1 >= GOALS.income && group >= GOALS.group;
    var outcome = collapsed ? 'Collapsed' : won ? 'All goals met' : 'Goals missed';
    var ending = el('commons-ending');
    ending.hidden = false;
    ending.dataset.result = won ? 'win' : 'loss';
    set('commons-ending-title', collapsed ? 'The commons has collapsed' : won ? 'A thriving village!' : 'The village survived — but at a cost');
    var rank = 1 + FARMERS.filter(function (f) { return state.wealth[f] > state.wealth.f1 + 0.00001; }).length;
    var unmet = [];
    if (state.health < GOALS.health) unmet.push('pasture health');
    if (state.wealth.f1 < GOALS.income) unmet.push('your income');
    if (group < GOALS.group) unmet.push('village income');
    set('commons-ending-detail', 'Season ' + (history.length - 1) + ' · Income rank ' + rank + ' of 5. ' + (won ? 'All three targets met. Compare another rule using the same trial.' : 'Targets missed: ' + unmet.join(', ') + '. Which choice or rule could change the outcome?'));
    completed[ruleSelect.value] = { seed: seed, round: history.length - 1, health: state.health, income: state.wealth.f1, group: group, outcome: outcome };
    renderComparisons();
    el('commons-feedback').textContent += ' ' + outcome + '. Trial complete.';
  }
  var sceneSky = document.createElement('canvas');
  var sceneBack = document.createElement('canvas');
  var sceneLight = document.createElement('canvas');
  var cloudSprites = [];
  var atmosphereTime = 0;
  var vergeBlades = [];
  // Turn numbers are abstract decision periods. This fixed illustrative
  // calendar is independent of both the model and the seeded farmer choices.
  var VISUAL_CALENDAR = [
    ['Early spring', 'Clear morning', 'spring', 'clear'],
    ['Spring', 'Light rain', 'spring', 'rain'],
    ['Late spring', 'Passing clouds', 'spring', 'cloudy'],
    ['Early summer', 'Bright sunshine', 'summer', 'clear'],
    ['Midsummer', 'Golden afternoon', 'summer', 'golden'],
    ['Late summer', 'Rain shower', 'summer', 'rain'],
    ['Early autumn', 'Warm evening', 'autumn', 'golden'],
    ['Autumn', 'Cool rain', 'autumn', 'rain'],
    ['Late autumn', 'Morning mist', 'autumn', 'mist'],
    ['Early winter', 'Morning frost', 'winter', 'frost'],
    ['Winter', 'Light snow', 'winter', 'snow']
  ];
  var SEASON_PALETTES = {
    spring: { hills:['#b4c9c4','#98b0a5','#9fb597','#789876','#8fa675','#a8b478'], ground:'#a9ad65',
      grass:[[88,125,52],[150,171,88]], leaves:['#a6b96b','#6c9952','#3e6845'], flowers:1 },
    summer: { hills:['#c1cbb3','#a9b79b','#a8b58d','#8f9f70','#9ca871','#b6b675'], ground:'#bcb56d',
      grass:[[104,133,52],[158,171,80]], leaves:['#a6b361','#678743','#3b6240'], flowers:.8 },
    autumn: { hills:['#c2bcb0','#ada58e','#baa77c','#9d916a','#b1a06d','#beb07b'], ground:'#bfb078',
      grass:[[107,128,57],[151,154,80]], leaves:['#dcb66c','#b78140','#77583a'], flowers:.12 },
    winter: { hills:['#c1cece','#aab9b9','#adb9b1','#929f9b','#a4b1a0','#b6c0af'], ground:'#c9d2c5',
      grass:[[102,124,79],[145,160,117]], leaves:['#adb8a0','#829079','#566957'], flowers:0 }
  };
  var WEATHER_LIGHT = {
    clear:  { sky:['#97c4e3','#d9e8e4','#f9efd0'], clouds:.72, sun:.19, glow:.94, shade:0, tint:'rgba(255,234,174,.035)' },
    cloudy: { sky:['#b4ccdb','#d1dedf','#f1ead8'], clouds:1.25, sun:.24, glow:.46, shade:.35, tint:'rgba(180,196,208,.09)' },
    rain:   { sky:['#8297ac','#a7b8c5','#d4d9d3'], clouds:1.38, sun:.22, glow:0, shade:.88, tint:'rgba(79,109,139,.11)' },
    golden: { sky:['#bfc8d9','#e8c7a2','#ffe0a1'], clouds:.8, sun:.82, glow:1, shade:.12, tint:'rgba(242,170,84,.12)' },
    mist:   { sky:['#bac9cd','#d8e0dd','#ecede1'], clouds:.68, sun:.25, glow:.25, shade:.6, tint:'rgba(201,216,215,.12)' },
    frost:  { sky:['#a3bdd6','#dbe5e8','#f7ecdb'], clouds:.45, sun:.2, glow:.65, shade:.3, tint:'rgba(207,226,240,.11)' },
    snow:   { sky:['#9eafc2','#c7d4db','#e3e9e6'], clouds:1.2, sun:.22, glow:0, shade:.65, tint:'rgba(180,205,225,.11)' }
  };
  var atmosphere;
  function calendarScene() {
    var entry = VISUAL_CALENDAR[Math.min(SEASONS, history.length - 1)];
    return { season:entry[0], weather:entry[1], period:entry[2], kind:entry[3],
      palette:SEASON_PALETTES[entry[2]], light:WEATHER_LIGHT[entry[3]] };
  }
  var sceneFront = document.createElement('canvas');
  var sceneRearFence = document.createElement('canvas');
  var village = [];
  var villageTime = 0;
  var FARM_STAGES = ['Cottage', 'Garden & shed', 'Storehouse', 'Supply cart'];
  // Decorative milestones, based on gross simulated income, not purchases.
  function farmStage(income) { return income >= 250 ? 3 : income >= 150 ? 2 : income >= 60 ? 1 : 0; }
  var motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  var motionPaused = motionPreference.matches;
  var motionBtn = document.getElementById('motionBtn');
  var animation;

  function initState() {
    state = {
      health: CAPACITY,
      herds: { f1: 3, f2: 3, f3: 3, f4: 3, f5: 3 },
      wealth: { f1: 0, f2: 0, f3: 0, f4: 0, f5: 0 }
    };
    history = [{ round: 0, health: 100, wealth: { f1: 0, f2: 0, f3: 0, f4: 0, f5: 0 } }];
    collapsed = false;
    finished = false;
    lastBalance = null;
    sheep = {};
    villageTime = 0;
    atmosphereTime = 0;
    FARMERS.forEach(function (f) { sheep[f] = []; });
    syncSheep();
  }

  function animalRandom(animal) {
    // Visual-only sequence: never consumes the trial's random choices.
    animal.randomStep += 1;
    return noise(91000 + animal.id * 1709 + animal.randomStep * 43);
  }

  function spawnSheep(id) {
    var existing = [];
    FARMERS.forEach(function (f) { existing.push.apply(existing, sheep[f]); });
    // Select a stable, spacious starting point; new arrivals do not appear
    // directly on top of existing flock members.
    var best = { x: .5, y: .5 }, bestScore = -Infinity;
    for (var i = 0; i < 28; i++) {
      var x = .04 + noise(id * 79 + i * 211 + 8127) * .92;
      var y = .04 + noise(id * 93 + i * 187 + 5271) * .92;
      var nearest = existing.reduce(function (distance, animal) {
        return Math.min(distance, Math.hypot((x - animal.x) * 3.6, y - animal.y));
      }, 2);
      if (nearest > bestScore) { bestScore = nearest; best = { x: x, y: y }; }
    }
    var heading = noise(id + 6680) * Math.PI * 2;
    var start = noise(id + 7044);
    return {
      id: id, x: best.x, y: best.y, heading: heading, facing: Math.cos(heading) >= 0 ? 1 : -1,
      vx: 0, vy: 0, targetX: best.x, targetY: best.y, randomStep: 0,
      action: start < .58 ? 'graze' : start < .87 ? 'look' : 'rest',
      remaining: 0.9 + noise(id + 7731) * 5.8,
      graze: start < .58 ? 1 : 0, rest: start >= .87 ? 1 : 0, walk: 0,
      phase: noise(id + 8425) * Math.PI * 2,
      age: noise(id + 9014) * 9,
      wool: Math.floor(noise(id + 9405) * 4),
      size: .94 + noise(id + 9827) * .13
    };
  }

  function syncSheep() {
    FARMERS.forEach(function (f, farmerIndex) {
      var arr = sheep[f];
      var n = state.herds[f];
      while (arr.length < n) {
        arr.push(spawnSheep(arr.length * FARMERS.length + farmerIndex));
      }
      arr.length = n;
    });
  }

  // ── AI strategies, driven off last round's herds ──
  function aiHerd(farmer, prevHerds) {
    if (farmer === 'f2') { // Greedy: always +1, up to the cap
      return Math.min(MAX_HERD, prevHerds.f2 + 1);
    }
    if (farmer === 'f3') { // Cooperative: holds the sustainable share
      return COOP_HERD;
    }
    if (farmer === 'f4') { // Tit-for-tat: mirrors overgrazing, de-escalates otherwise
      var others = ['f1', 'f2', 'f3', 'f5'].map(function (k) { return prevHerds[k]; });
      var maxOther = Math.max.apply(null, others);
      var cur = prevHerds.f4;
      if (maxOther > COOP_HERD + 1) return Math.min(MAX_HERD, cur + 1);
      if (cur > COOP_HERD) return cur - 1;
      return COOP_HERD;
    }
    if (farmer === 'f5') { // Random
      return trialChoice(history.length);
    }
    return prevHerds[farmer];
  }

  function advance() {
    if (finished) return;
    var previousIncome = state.wealth.f1;
    var startHealth = state.health;
    var newHerds = proposedHerds(trialChoice(history.length));

    var healthMultiplier = state.health / CAPACITY;
    FARMERS.forEach(function (f) {
      state.wealth[f] += newHerds[f] * PRICE_PER_ANIMAL * healthMultiplier;
    });

    var totalHerd = FARMERS.reduce(function (sum, f) { return sum + newHerds[f]; }, 0);
    var regen = growth();
    var consumption = totalHerd * CONSUMPTION_PER_ANIMAL;
    lastBalance = { start: state.health, regen: regen, consumption: consumption };
    state.health = Math.max(0, Math.min(CAPACITY, state.health + regen - consumption));
    state.herds = newHerds;

    history.push({
      round: history.length,
      health: state.health,
      wealth: { f1: state.wealth.f1, f2: state.wealth.f2, f3: state.wealth.f3, f4: state.wealth.f4, f5: state.wealth.f5 }
    });

    collapsed = state.health <= 0;
    var delta = state.health - startHealth;
    set('commons-feedback', 'Season ' + (history.length - 1) + ': you earned ' + roundNumber(state.wealth.f1 - previousIncome) + '. ' + (Math.abs(delta) < 0.00001 ? 'Grass held steady.' : 'Grass ' + (delta > 0 ? 'recovered ' : 'fell ') + roundNumber(Math.abs(delta)) + ' units.') +
      (collapsed ? ' The pasture is depleted.' : ''));
    if (collapsed || history.length - 1 >= SEASONS) finishGame();
    updateGame();
    syncSheep();
    updateHerdDisplays();
    updateHealthMeter();
    updateResults();
    atmosphereTime = 0;
    rebuildPasture();
    drawPasture(0);
    drawGraph();
  }

  function updateHerdDisplays() {
    FARMERS.forEach(function (f) {
      if (herdEls[f]) herdEls[f].textContent = state.herds[f];
    });
  }

  function updateHealthMeter() {
    var pct = Math.round(state.health);
    healthFill.style.width = pct + '%';
    healthPct.textContent = pct;
    healthFill.style.background = pct > 50 ? '#467a39' : pct > 25 ? '#9a6b24' : '#aa4436';
    document.getElementById('healthMeter').setAttribute('aria-valuenow', state.health.toFixed(1));
  }

  var pastureDims = { width: 0, height: 0 };
  var graphDims = { width: 0, height: 0 };
  var pastureView, graphView;
  function resizeAll() {
    if (pastureView) pastureView.resize();
    if (graphView) graphView.resize();
    drawGraph();
  }
  function pastureCondition() {
    var health = state.health, rising = !!lastBalance && health > lastBalance.start + .00001;
    if (health === 0) return { title: 'Pasture collapsed', note: 'No grass remains. This model cannot regenerate from zero.', tone: 'collapsed' };
    if (rising) return { title: health >= 95 ? 'Meadow recovering' : 'Regrowth returning', note: 'Fresh shoots reappear in former bare patches.', tone: 'recovering' };
    if (health >= 99.999) return { title: 'Full grass cover', note: 'Dense grass protects the soil.', tone: 'healthy' };
    if (health >= 80) return { title: 'Meadow under pressure', note: 'Grass is shortening and high-use areas are thinning.', tone: 'healthy' };
    if (health >= 60) return { title: 'Thinning meadow', note: 'Interrupted grass cover leaves patches of exposed soil.', tone: 'low' };
    if (health >= 35) return { title: 'Overgrazed pasture', note: 'Connected bare patches increase the risk of erosion.', tone: 'low' };
    return { title: 'Severely depleted pasture', note: 'Little vegetation remains to protect the exposed soil.', tone: 'critical' };
  }

  function updateResults() {
    var latest = history[history.length - 1];
    document.getElementById('commons-status').textContent = 'Season ' + latest.round + ': health ' + latest.health.toFixed(1) + ' of 100; your cumulative income ' + latest.wealth.f1.toFixed(1) + (latest.health === 0 ? '. Pasture collapsed; reset to try again.' : '.');
    var totalHerd = FARMERS.reduce(function (sum, f) { return sum + state.herds[f]; }, 0);

    document.getElementById('commons-total').textContent = totalHerd;
    var condition = pastureCondition();
    set('commons-condition', condition.title);
    set('commons-ecology-note', condition.note);
    var calendar = calendarScene();
    set('commons-weather', calendar.season + ' · ' + calendar.weather);
    el('commons-weather').dataset.weather = calendar.kind;
    document.querySelector('.commons-scene-bar').dataset.condition = condition.tone;
    pastureCanvas.setAttribute('aria-label', 'Season ' + latest.round + ': ' + totalHerd + ' numbered sheep in one shared pasture, with five numbered farmsteads outside its fence. Health ' + state.health.toFixed(1) + ' of 100. ' + condition.title + '. ' + condition.note + ' Illustrated weather: ' + calendar.season + ', ' + calendar.weather + '. Weather does not affect the model.');
    var balance = document.getElementById('commons-balance');
    balance.replaceChildren();
    if (lastBalance) {
      var parts = [lastBalance.start.toFixed(1) + ' starting', '+ ' + lastBalance.regen.toFixed(1) + ' regrown', '− ' + lastBalance.consumption + ' grazed', '= ' + state.health.toFixed(1) + ' remaining'];
      parts.forEach(function (part, index) {
        if (index) balance.append(' ');
        var strong = document.createElement('strong');
        strong.textContent = part;
        balance.append(strong);
      });
      if (state.health === 0) balance.append(' (minimum 0)');
    } else balance.textContent = 'Advance a season to compare regrowth with grazing.';
    var tbody = document.getElementById('commons-results');
    tbody.replaceChildren();
    history.slice(-10).forEach(function (entry) {
      var row = tbody.insertRow();
      var total = FARMERS.reduce(function (sum, f) { return sum + entry.wealth[f]; }, 0);
      [entry.round, entry.health.toFixed(1), entry.wealth.f1.toFixed(1), total.toFixed(1)].forEach(function (value) { row.insertCell().textContent = value; });
    });
  }

  function mixColor(a, b, t) {
    return 'rgb(' + a.map(function (value, i) { return Math.round(value + (b[i] - value) * t); }).join(',') + ')';
  }

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function polygon(ctx, points, color) {
    ctx.beginPath();
    points.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
    if (color) { ctx.fillStyle = color; ctx.fill(); }
  }

  function fieldPoint(x, y) {
    // The trapezoid is a perspective view of one undivided common pasture.
    var spread = 0.68 + 0.26 * y;
    return { x: pastureDims.width * (0.5 + (x - 0.5) * spread), y: pastureDims.height * (0.38 + y * 0.49) };
  }

  // Landscape art is procedurally painted in cached layers. A fixed spatial
  // seed keeps details in the same position when seasons advance or a trial resets.
  function gradient(ctx, x0, y0, x1, y1, stops) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (stop) { g.addColorStop(stop[0], stop[1]); });
    return g;
  }

  function stroke(ctx, points, color, width) {
    ctx.beginPath();
    points.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }

  function smoothNoise(x, y, seed) {
    var ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
    function sample(a, b) { return noise(seed + a * 271 + b * 619); }
    var upper = sample(ix, iy) * (1 - fx) + sample(ix + 1, iy) * fx;
    var lower = sample(ix, iy + 1) * (1 - fx) + sample(ix + 1, iy + 1) * fx;
    return upper * (1 - fy) + lower * fy;
  }

  function meadowPattern(u, v, detail) {
    // Broad coherent patches make exposed earth appear in related areas rather
    // than random speckles. The small independent component prevents hard edges.
    var coarse = smoothNoise(u * 7, v * 4, 720);
    var fine = smoothNoise(u * 19, v * 9, 1250);
    return Math.max(0, Math.min(1, 0.5 + (coarse - 0.5) * 0.94 + (fine - 0.5) * 0.5 + (detail - 0.5) * 0.40));
  }

  function cloud(ctx, x, y, size, seed, shade) {
    // Low-contrast, softly layered clouds keep the pasture the focal point.
    ctx.save(); ctx.translate(x, y); ctx.scale(size, size);
    var grad = gradient(ctx, 0, -19, 0, 14, [
      [0, mixColor([255,253,232],[188,204,215],shade)], [.52,mixColor([247,249,232],[122,144,164],shade)],
      [1, 'rgba(127,147,161,0)']
    ]);
    ctx.globalAlpha = .70 + shade * .18;
    for (var i = 0; i < 11; i++) {
      var px = -44 + i * 8 + noise(seed + i) * 7;
      var py = -Math.sin(i / 10 * Math.PI) * (4 + noise(seed + 50 + i) * 9);
      ellipse(ctx, px, py, 12 + noise(seed + 100 + i) * 9, 4 + noise(seed + 150 + i) * 5, grad);
    }
    ctx.restore();
  }

  function hill(ctx, w, h, level, amplitude, seed, colors) {
    var points = [];
    for (var i = 0; i <= 36; i++) {
      var u = i / 36;
      var y = h * (level + amplitude * (smoothNoise(u * 5, 0, seed) - 0.5) * 2
        + 0.012 * Math.sin(u * Math.PI * 4 + seed));
      points.push([u * w, y]);
    }
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (var j = 1; j < points.length - 1; j++) {
      ctx.quadraticCurveTo(points[j][0], points[j][1],
        (points[j][0] + points[j + 1][0]) / 2, (points[j][1] + points[j + 1][1]) / 2);
    }
    ctx.lineTo(w, points[points.length - 1][1]);
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    ctx.fillStyle = gradient(ctx, 0, h * (level - amplitude), w * 0.25, h * Math.min(0.7, level + 0.24),
      [[0, colors[0]], [1, colors[1]]]);
    ctx.fill();
    function heightAt(u) {
      var i = Math.max(0, Math.min(35, Math.floor(u * 36)));
      var t = u * 36 - i;
      return points[i][1] * (1 - t) + points[i + 1][1] * t;
    }
    // Soft directional ridges and hollows. The wash follows the landform and
    // never creates allotment divisions inside the playable commons.
    ctx.save();ctx.clip();
    for(var j=0;j<15;j++) {
      var u=noise(seed*3+j*19), x=u*w, y=heightAt(u)+h*(.018+noise(seed+j*27)*.105);
      var rx=w*(.035+noise(seed+j*31)*.085), ry=h*(.010+noise(seed+j*41)*.042);
      ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);ctx.translate(-x,-y);
      var wash=ctx.createRadialGradient(x,y,0,x,y,rx);
      wash.addColorStop(0,j%3?'rgba(50,80,61,.10)':'rgba(248,233,184,.20)');
      wash.addColorStop(1,'rgba(120,140,106,0)');
      ellipse(ctx,x,y,rx,rx,wash);ctx.restore();
    }
    for(var k=0;k<150;k++) {
      var uu=noise(seed+k*11+537), vv=noise(seed+k*5+579);
      var xx=uu*w, yy=heightAt(uu)+h*(.015+vv*.105);
      ellipse(ctx,xx,yy,.8+vv*2.6,.35+vv*.45,k%2?'rgba(73,102,79,.075)':'rgba(237,232,189,.12)');
    }
    ctx.restore();
    return heightAt;
  }

  function distantHedgerow(ctx, w, ridge, seed, color) {
    // Groups of rounded crowns with occasional narrow, taller silhouettes
    // soften the horizon. Scale and contrast reduce with distance.
    var winter=atmosphere.period==='winter', autumn=atmosphere.period==='autumn';
    var distance=seed===451?.68:1;
    for (var i=0;i<72;i++) {
      var u=(i+.5)/72+(noise(seed+i*11)-.5)*.014;
      if (smoothNoise(u*10,0,seed+30)<.42) continue;
      var x=u*w, y=ridge(u)+3*distance;
      var r=(2+noise(seed+i*17+500)*4.1)*distance;
      var trunk=winter?'rgba(106,110,100,.54)':'rgba(75,89,64,.40)';
      stroke(ctx,[[x,y],[x,y-r*1.6]],trunk,.55*distance);
      if(winter && i%4!==0) {
        stroke(ctx,[[x-r*.7,y-r],[x,y-r*.3],[x+r*.7,y-r*1.25]],trunk,.5);
      } else if(i%7===0) {
        polygon(ctx,[[x-r*.7,y],[x,y-r*2.45],[x+r*.7,y]],color);
      } else {
        var leaf=autumn&&i%3===0?'rgba(164,120,64,.35)':color;
        ellipse(ctx,x,y-r*.62,r*1.1,r*.80,leaf);
        ellipse(ctx,x-r*.38,y-r*.95,r*.72,r*.65,leaf);
        ellipse(ctx,x+r*.60,y-r*.45,r*.58,r*.47,leaf);
      }
    }
  }

  function paintDistantLane(ctx,w,h,ridge) {
    // The pale lane meanders across the distant hillside, behind all farms.
    // It never crosses or partitions the shared field.
    var x=w*.52, y=ridge(.52)+h*.013;
    ctx.save();ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.bezierCurveTo(w*.60,y+h*.02,w*.43,h*.27,w*.57,h*.322);
    ctx.strokeStyle='rgba(100,107,76,.17)';ctx.lineWidth=Math.max(1.5,w*.006);ctx.stroke();
    ctx.strokeStyle='rgba(218,205,162,.55)';ctx.lineWidth=Math.max(1,w*.003);ctx.stroke();
    ctx.restore();
  }

  function grassTuft(ctx, x, y, size, seed, light) {
    // Each clump bends differently and shares one root, rather than reading as
    // repeated grass symbols. Painted back-to-front in perspective.
    ctx.lineCap = 'round';
    for (var k = 0; k < 3; k++) {
      var len = size * (0.48 + noise(seed + k * 13) * 0.67);
      var bend = (noise(seed + k * 23 + 80) - 0.5) * size * 1.15;
      ctx.beginPath(); ctx.moveTo(x + (k - 1) * size * 0.08, y);
      ctx.quadraticCurveTo(x + bend * 0.15, y - len * 0.58, x + bend, y - len);
      ctx.lineWidth = Math.max(0.55, size * (k === 1 ? 0.11 : 0.075));
      ctx.strokeStyle = light ?
        (k === 1 ? 'rgba(216,219,135,.66)' : 'rgba(105,139,65,.65)') :
        (k === 1 ? 'rgba(132,155,78,.58)' : 'rgba(56,89,45,.55)');
      ctx.stroke();
    }
  }

  function wildflower(ctx, x, y, size, seed) {
    var stem = size * (0.9 + noise(seed + 4) * 0.5);
    var bend = (noise(seed + 2) - 0.5) * size * 0.65;
    var tipX = x + bend, tipY = y - stem;
    stroke(ctx, [[x, y], [x + bend * 0.35, y - stem * 0.5], [tipX, tipY]], '#607b43', Math.max(0.5, size * 0.12));
    ellipse(ctx, x + size * 0.2, y - stem * 0.42, size * 0.23, size * 0.11, '#80944e');
    var color = noise(seed) > 0.55 ? '#e7cc72' : '#f2edca';
    var r = size * 0.23;
    for (var j = 0; j < 5; j++) {
      var angle = j * Math.PI * 0.4;
      ellipse(ctx, tipX + Math.cos(angle) * r * 0.85, tipY + Math.sin(angle) * r * 0.62,
        r * 0.68, r * 0.56, color);
    }
    ellipse(ctx, tipX, tipY, r * 0.46, r * 0.36, '#b68139');
  }

  function groundTexture(ctx, w, h) {
    // Fields outside the common remain green: their condition is not part of the model.
    for (var i = 0; i < Math.min(950, Math.round(w * h / 230)); i++) {
      var u = noise(i * 7 + 30000), v = noise(i * 13 + 31000);
      var y = h * (0.28 + v * 0.72);
      var scale = 0.3 + v * 0.95;
      var x = u * w;
      ellipse(ctx, x, y, (4 + noise(i + 32000) * 15) * scale,
        (1.3 + noise(i + 33000) * 4.5) * scale,
        i % 3 ? 'rgba(78,108,53,.08)' : 'rgba(222,217,139,.13)');
    }
  }

  function paintPath(ctx, w, h) {
    // A worn approach curves through the foreground toward the gate. Its
    // outline and twin ruts widen consistently toward the viewer.
    var path = function () {
      ctx.beginPath(); ctx.moveTo(w * 0.471, h * 0.862);
      ctx.bezierCurveTo(w * 0.48, h * 0.925, w * 0.41, h * 0.95, w * 0.36, h);
      ctx.lineTo(w * 0.51, h);
      ctx.bezierCurveTo(w * 0.54, h * 0.957, w * 0.55, h * 0.915, w * 0.529, h * 0.862);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = gradient(ctx, 0, h * 0.86, 0, h, [[0, '#b6a07a'], [0.55, '#d0b58b'], [1, '#bea17c']]); ctx.fill();
    ctx.save(); ctx.clip();
    for (var i = 0; i < 65; i++) {
      var v = noise(42000 + i), y = h * (0.86 + 0.14 * v);
      var x = w * (0.35 + noise(43000 + i) * 0.22);
      var r = 0.35 + v * noise(44000 + i) * 2.5;
      ellipse(ctx, x, y, r * 1.8, r * 0.6, i % 2 ? 'rgba(111,85,57,.22)' : 'rgba(251,225,176,.45)');
    }
    ctx.beginPath(); ctx.moveTo(w * 0.488, h * 0.865);
    ctx.bezierCurveTo(w * 0.503, h * 0.916, w * 0.456, h * 0.96, w * 0.42, h);
    ctx.strokeStyle = 'rgba(111,85,60,.19)'; ctx.lineWidth = Math.max(1.4, w * 0.006); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.514, h * 0.865);
    ctx.bezierCurveTo(w * 0.535, h * 0.919, w * 0.502, h * 0.964, w * 0.478, h);
    ctx.stroke();
    ctx.restore();
  }

  // The ecology renderer is a spatial illustration of the scalar health
  // history, not a second ecological simulation. A fixed rank map reveals
  // coherent areas of vegetation loss and regrowth on the same ground.
  var meadowRanks = null;

  function trafficWear(u,v) {
    // Show the most vulnerable patches along an imagined high-use approach.
    // This is not measured hoof traffic and has no effect on model consumption.
    var bend = .50 + .08 * Math.sin((1-v)*3.7);
    var trail = Math.exp(-Math.pow((u-bend)/(.035+.085*v),2));
    var entrance = Math.exp(-Math.pow((u-.50)/.14,2)-Math.pow((v-.95)/.27,2));
    return .13*trail*(.3+.7*v)+.12*entrance;
  }

  function rawMeadowRank(u,v) {
    return meadowPattern(u,v,.5)+trafficWear(u,v);
  }

  function pastureCoverRank(u,v) {
    if (!meadowRanks) {
      meadowRanks=[];
      for(var row=0;row<35;row++) {
        for(var col=0;col<61;col++) {
          meadowRanks.push(rawMeadowRank((col+.5)/61,(row+.5)/35));
        }
      }
      meadowRanks.sort(function(a,b){return a-b;});
    }
    var value=rawMeadowRank(u,v), low=0, high=meadowRanks.length;
    // Rank normalization prevents a middle health value from making most of
    // the field instantly disappear due to uneven noise distribution.
    while(low<high) {
      var mid=(low+high)>>>1;
      if(meadowRanks[mid]<value) low=mid+1; else high=mid;
    }
    return low/meadowRanks.length;
  }

  function groundCover(u,v,health,detail) {
    if(health<=0) return 0;
    if(health>=1) return 1;
    var rank=pastureCoverRank(u,v)+(detail-.5)*.056;
    var t=clamp((health-rank+.05)/.10,0,1);
    return t*t*(3-2*t);
  }

  function ecologyVisualState() {
    var fraction=state.health/CAPACITY;
    var previous=lastBalance?lastBalance.start/CAPACITY:fraction;
    var wear=0, older=1;
    history.forEach(function(point) {
      var health=point.health/CAPACITY;
      // Soil scars linger through an illustrative recovery rather than
      // painting every formerly bare patch green in one instantaneous step.
      var stress=clamp((.67-health)/.67,0,1);
      wear=Math.max(stress,wear*(health>older?.84:.97));
      older=health;
    });
    return {health:fraction,previous:previous,wear:wear,recovering:fraction>previous+.00001};
  }

  function colorBlend(a,b,t) {
    t=clamp(t,0,1);
    return a.map(function(value,i){return value+(b[i]-value)*t;});
  }

  function rgbColor(c) { return 'rgb('+c.map(function(v){return Math.round(clamp(v,0,255));}).join(',')+')'; }

  function meadowMaterial(u,v,cover,eco,variation) {
    var earth=colorBlend([144,110,73],[190,154,109],eco.wear);
    if(atmosphere.kind==='rain') earth=colorBlend(earth,[113,93,74],.2);
    var turf=colorBlend(atmosphere.palette.grass[0],atmosphere.palette.grass[1],variation);
    // A thin fringe of yellowed dry grass separates green turf and open soil.
    var margin=colorBlend(earth,[167,149,84],Math.min(1,cover*2.9));
    var c=colorBlend(margin,turf,Math.pow(cover,1.65));
    var light=(variation-.5)*18+(v-.45)*15;
    // Directional grazing-surface relief: a shallow variation in light, not
    // the amount of cover. The grass/earth colors stay clearly distinct.
    var relief=smoothNoise(u*5.7,v*4.4,3090)-.5;
    light+=relief*8;
    return rgbColor(c.map(function(ch){return ch+light;}));
  }

  function paintGroundSurface(ctx,w,h,eco) {
    // Paint on a dense little perspective mesh using continuous spatial
    // noise; subsequent brush strokes soften the edges into irregular patches.
    var cols=Math.max(42,Math.min(78,Math.round(w/10))), rows=32;
    for(var row=0;row<rows;row++) {
      for(var col=0;col<cols;col++) {
        var u=(col+.5)/cols,v=(row+.5)/rows;
        var cover=groundCover(u,v,eco.health,.5);
        var variation=smoothNoise(u*12,v*7,13000);
        var a=fieldPoint(col/cols,row/rows);
        var b=fieldPoint((col+1)/cols,row/rows);
        var c=fieldPoint((col+1)/cols,(row+1)/rows);
        var d=fieldPoint(col/cols,(row+1)/rows);
        // Fractions of a pixel overlap avoids seams at high-DPR scaling.
        polygon(ctx,[[a.x-.4,a.y-.35],[b.x+.4,b.y-.35],[c.x+.4,c.y+.35],[d.x-.4,d.y+.35]],
          meadowMaterial(u,v,cover,eco,variation));
      }
    }
  }

  function erosionRills(ctx,w,eco) {
    if(eco.wear<.13) return;
    // Shallow branching rills and little sediment fans are shown only on
    // exposed soil after substantial depletion. They visually convey erosion
    // risk; there is no separate rainfall, runoff or soil mass equation.
    var severity=clamp((eco.wear-.13)/.87,0,1);
    for(var line=0;line<7;line++) {
      var center=.09+line*.135+noise(78000+line)*.025;
      var start=.12+noise(78100+line)*.23;
      var finish=.78+noise(78200+line)*.21;
      var points=[];
      for(var i=0;i<=34;i++) {
        var v=start+(finish-start)*i/34;
        var u=clamp(center+.025*Math.sin(v*12+line*1.8)+.013*Math.sin(v*29+line),.015,.985);
        points.push({u:u,v:v,p:fieldPoint(u,v)});
      }
      for(var seg=1;seg<points.length;seg++) {
        var a=points[seg-1],b=points[seg];
        var bare=1-Math.max(groundCover(a.u,a.v,eco.health,.5),groundCover(b.u,b.v,eco.health,.5));
        var strength=bare*severity;
        if(strength<.105) continue;
        var size=(.75+1.06*b.v)*(.42+strength*.9);
        stroke(ctx,[[a.p.x+.7,a.p.y],[b.p.x+.7,b.p.y]],'rgba(231,190,139,'+(strength*.46).toFixed(3)+')',size+1);
        stroke(ctx,[[a.p.x,a.p.y],[b.p.x,b.p.y]],'rgba(86,63,44,'+(strength*.62).toFixed(3)+')',Math.max(.7,size));
        if(seg%9===0&&strength>.3) {
          var ux=b.u+(line%2?-.035:.035);
          var vy=Math.min(.995,b.v+.045);
          if(groundCover(ux,vy,eco.health,.5)<.30) {
            var branch=fieldPoint(ux,vy);
            stroke(ctx,[[b.p.x,b.p.y],[branch.x,branch.y]],'rgba(95,69,45,'+(strength*.42).toFixed(3)+')',.8);
          }
        }
      }
      var end=points[points.length-1];
      if(groundCover(end.u,end.v,eco.health,.5)<.15 && severity>.26) {
        ellipse(ctx,end.p.x,end.p.y+1,Math.max(3,w*.009)*severity,1.5+severity,
          'rgba(222,183,125,'+(severity*.44).toFixed(3)+')');
      }
    }
  }

  function dryStubble(ctx,x,y,size,seed) {
    ctx.lineCap='round';
    for(var i=0;i<3;i++) {
      var bend=(noise(seed+7*i)-.5)*size*1.2;
      var len=size*(.45+noise(seed+13*i+30)*.65);
      ctx.beginPath();ctx.moveTo(x+(i-1)*.6,y);
      ctx.quadraticCurveTo(x+bend*.3,y-len*.55,x+bend,y-len);
      ctx.strokeStyle=i%2?'rgba(211,181,115,.76)':'rgba(112,91,49,.56)';
      ctx.lineWidth=Math.max(.55,size*.09);ctx.stroke();
    }
  }

  function freshShoot(ctx,x,y,size,seed) {
    // Short, distinctly green shoots occur on newly covered ground only.
    for(var i=0;i<3;i++) {
      var side=(i-1)*size*.46;
      var len=size*(.72+noise(seed+i*13)*.36);
      ctx.beginPath();ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+side*.35,y-len*.54,x+side,y-len);
      ctx.strokeStyle=i===1?'#b4cb75':'#699842';
      ctx.lineWidth=Math.max(.7,size*.15);ctx.stroke();
    }
  }

  function paintMeadow(ctx,corners,fraction,w,h) {
    var eco=ecologyVisualState();
    var outline=corners.map(function(p){return [p.x,p.y];});
    polygon(ctx,outline,gradient(ctx,0,h*.38,0,h*.87,[
      [0,mixColor([137,108,72],[99,137,67],fraction)],
      [1,mixColor([185,148,103],[153,176,91],fraction)]
    ]));
    ctx.save();ctx.clip();
    paintGroundSurface(ctx,w,h,eco);

    var area=w*h;
    var patches=Math.min(900,Math.max(360,Math.round(area/240)));
    for(var i=0;i<patches;i++) {
      var u=noise(10001+i*2),v=noise(10002+i*2);
      var p=fieldPoint(u,v);
      var local=groundCover(u,v,eco.health,noise(i+10810));
      var radius=Math.max(4,w*.019)*(.5+noise(i+10090))*(.65+v*.7);
      var variant=smoothNoise(u*9,v*5,13000);
      ctx.globalAlpha=.24+.11*noise(i+10290);
      ellipse(ctx,p.x,p.y,radius,radius*(.23+noise(i+10199)*.21),meadowMaterial(u,v,local,eco,variant));
      ctx.globalAlpha=1;
    }
    erosionRills(ctx,w,eco);

    var flecks=Math.min(1800,Math.max(420,Math.round(area/125)));
    for(var j=0;j<flecks;j++) {
      var fu=noise(15000+j*2),fv=noise(15001+j*2);
      var fp=fieldPoint(fu,fv);
      var cover=groundCover(fu,fv,eco.health,noise(j+16100));
      var rad=(.55+noise(j+16900)*1.9)*(.45+fv*.8);
      if(cover>.55) {
        ellipse(ctx,fp.x,fp.y,rad*1.55,rad*.42,j%2?'rgba(37,73,31,.14)':'rgba(235,225,151,.22)');
      } else {
        // Pebbles, specks of exposed earth and very subtle relief shadows.
        ellipse(ctx,fp.x+.4,fp.y+.35,rad*1.45,rad*.43,'rgba(91,69,45,.25)');
        ellipse(ctx,fp.x,fp.y,rad*1.3,rad*.37,j%2?'rgba(150,124,87,.46)':'rgba(237,202,157,.53)');
      }
    }

    var tuftCount=Math.min(1900,Math.max(470,Math.round(area/127)));
    for(var k=0;k<tuftCount;k++) {
      var gu=noise(23000+k*2),gv=k/tuftCount,detail=noise(k+25100);
      var living=groundCover(gu,gv,eco.health,detail);
      var before=groundCover(gu,gv,eco.previous,detail);
      var grass=fieldPoint(gu,gv);
      var size=(2.4+noise(k+27000)*4.7)*(.58+gv*.82)*(atmosphere.period==='winter'?.79:1);
      var density=noise(k+25899);
      if(living>.18&&density<living) {
        if(eco.recovering && living-before>.12) {
          freshShoot(ctx,grass.x,grass.y,size*(.55+living*.35),k+28000);
        } else {
          grassTuft(ctx,grass.x,grass.y,size*(.48+.52*living)*(.62+.38*eco.health),28000+k*11,k%4===0);
        }
        // Flowers only appear in healthy established turf; freshly returned
        // grass sprouts before it looks like a mature flower-rich meadow.
        var flowerPatch=smoothNoise(gu*9,gv*5,4100);
        if(eco.health>.43&&living>.82&&(!eco.recovering||living-before<.12)&&flowerPatch>.59&&k%17===0&&noise(k+28500)<eco.health*eco.health*atmosphere.palette.flowers) {
          wildflower(ctx,grass.x+1,grass.y,size*.76,k+29000);
        }
      } else if(eco.health>0&&eco.health<.83&&living<.75&&density<.18*(1-living)*Math.min(1,eco.health*2.6)) {
        dryStubble(ctx,grass.x,grass.y,size*.7,k+29100);
      }
    }
    ctx.restore();
  }

  function fencePosts(from,to,count,nearToFar) {
    var dx=to.x-from.x,dy=to.y-from.y,posts=[];
    for (var i = 0; i <= count; i++) {
      var t = i / count;
      var perspective = nearToFar ? 0.72 + 0.28 * t : 0.98;
      var x = from.x + dx * t, y = from.y + dy * t;
      var grain = noise(Math.round(x * 17 + y * 53));
      var height = (23 + grain * 5) * perspective;
      posts.push({ x: x, y: y, h: height, width: 5 * perspective, grain: grain });
    }
    return posts;
  }

  function sunProjection() {
    var light=atmosphere.light, golden=atmosphere.kind==='golden';
    return {x: golden?-.77:.41, y:golden?.38:.23, alpha:.18*(1-light.shade*.83)};
  }

  function fenceShadow(ctx,posts) {
    var sun=sunProjection();
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    function at(p,height) { return [p.x+sun.x*height,p.y+sun.y*height]; }
    // Rail and post shadows are projected onto the terrain before the flock.
    // A soft penumbra + narrow core gives depth without hiding grass cover.
    for(var pass=0;pass<2;pass++) {
      var alpha=sun.alpha*(pass===0?.35:.65);
      ctx.strokeStyle='rgba(48,54,40,'+alpha+')';
      ctx.lineWidth=pass===0?4.0:1.5;
      ctx.beginPath();
      posts.forEach(function(p,i) {
        var tip=at(p,p.h);
        ctx.moveTo(p.x,p.y);ctx.lineTo(tip[0],tip[1]);
        if(i>0) {
          var q=posts[i-1];
          [.36,.73].forEach(function(f) {
            var a=at(q,q.h*f), b=at(p,p.h*f);
            ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
          });
        }
      });
      ctx.stroke();
    }
    ctx.restore();
  }

  function fence(ctx, from, to, count, nearToFar) {
    var dx=to.x-from.x;
    var posts=fencePosts(from,to,count,nearToFar);
    ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round';
    posts.forEach(function(p) {
      ellipse(ctx,p.x,p.y+1,p.width*1.28,2,'rgba(43,48,31,.20)');
    });
    // Individual rough-hewn rails sag slightly between posts and show a narrow
    // sunlit upper edge and darker underside.
    for (var j = 0; j < count; j++) {
      var p = posts[j], q = posts[j + 1];
      for (var r = 0; r < 2; r++) {
        var factor = r === 0 ? 0.36 : 0.73;
        var y1 = p.y - p.h * factor, y2 = q.y - q.h * factor;
        var middle = (p.x + q.x) / 2, sag = 0.8 + p.grain * 0.8;
        ctx.beginPath(); ctx.moveTo(p.x, y1); ctx.quadraticCurveTo(middle, (y1 + y2) / 2 + sag, q.x, y2);
        ctx.strokeStyle = '#69583f'; ctx.lineWidth = 4.5 * ((p.width + q.width) / 10); ctx.stroke();
        ctx.strokeStyle = p.grain > 0.5 ? '#b3a17b' : '#c1af87'; ctx.lineWidth *= 0.66; ctx.stroke();
        stroke(ctx, [[p.x + (dx < 0 ? -2 : 2), y1 - .9], [q.x - (dx < 0 ? -2 : 2), y2 - .9]],
          'rgba(242,220,173,.54)', 0.65);
      }
    }
    posts.forEach(function (p) {
      var x = p.x, y = p.y, pw = p.width, ph = p.h;
      polygon(ctx, [[x - pw / 2, y], [x - pw / 2 - .25, y - ph + 2], [x, y - ph],
        [x + pw / 2, y - ph + 2], [x + pw / 2, y + 1]],
        gradient(ctx, x - pw / 2, y, x + pw / 2, y, [[0, '#c6b18a'], [.54, '#978464'], [1, '#69563e']]));
      stroke(ctx, [[x - pw * 0.2, y - ph + 4], [x - pw * 0.25, y - ph * .23]], 'rgba(87,66,41,.42)', .7);
      if(p.grain>.44) {
        ellipse(ctx,x+.2,y-ph*.58,pw*.24,1.8,'rgba(72,56,40,.39)');
        ellipse(ctx,x+.35,y-ph*.58,pw*.12,1.2,'#77634b');
      }
      if(atmosphere.period==='winter') stroke(ctx,[[x-pw*.4,y-ph+2],[x,y-ph],[x+pw*.4,y-ph+2]],'rgba(233,239,229,.78)',.8);
      stroke(ctx, [[x - pw * 0.37, y - ph + 3], [x - pw * .38, y - 3]], 'rgba(237,215,173,.58)', .65);
    });
    ctx.restore();
  }

  function tree(ctx, x, y, scale, seed) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    var sun=sunProjection();
    ellipse(ctx,sun.x*46,sun.y*46+1,30+Math.abs(sun.x)*14,8,'rgba(43,62,39,'+(sun.alpha*.72)+')');
    ellipse(ctx,0,1,11,3,'rgba(38,50,29,.24)');
    polygon(ctx, [[-4, 1], [-2, -18], [-5, -38], [-2, -54], [3, -45], [3, -22], [6, 0]],
      gradient(ctx, -5, 0, 6, 0, [[0, '#a08c65'], [.56, '#776b4a'], [1, '#524e38']]));
    stroke(ctx,[[-1,-3],[-12,2],[-19,3]],'#76684d',2.3);
    stroke(ctx,[[3,-4],[11,1],[17,2]],'#6f6048',1.8);
    stroke(ctx,[[-1,-2],[0,-19],[-2,-36]],'rgba(188,160,110,.52)',1.05);
    stroke(ctx, [[0, -22], [-11, -37], [-17, -44]], '#76664a', 3.3);
    stroke(ctx, [[2, -32], [12, -43], [16, -48]], '#695e42', 2.6);
    // Organic oak silhouette; avoid repeated circular treetops by overlapping
    // differently shaped foliage masses with directional warm highlights.
    var lobes = [[-19,-39,15,13],[-24,-52,14,17],[-11,-61,19,18],[5,-65,20,20],
      [20,-55,18,17],[24,-39,15,12],[7,-36,21,13],[-7,-45,24,18]];
    if (atmosphere.period === 'winter') {
      // An oak's bare scaffold remains recognizable in the cold season.
      for (var b=0;b<12;b++) {
        var side=b%2===0?-1:1, spread=12+noise(seed+b*7)*18;
        var baseY=-22-noise(seed+b*11)*19, tipY=-48-noise(seed+b*19)*26;
        var fork=side*spread*.54;
        stroke(ctx,[[0,baseY],[fork,(baseY+tipY)/2],[side*spread,tipY]],'#766b57',2.25-b*.095);
        stroke(ctx,[[fork,(baseY+tipY)/2],[side*(spread*.65+5),tipY-7]],'#8e806e',.9);
      }
      ctx.restore(); return;
    }
    var leaf=atmosphere.palette.leaves;
    lobes.forEach(function (lobe, i) {
      var light = gradient(ctx, lobe[0] - lobe[2] * .6, lobe[1] - lobe[3], lobe[0] + lobe[2] * .46, lobe[1] + lobe[3],
        [[0,leaf[0]], [.44,leaf[1]], [1,leaf[2]]]);
      ellipse(ctx, lobe[0], lobe[1], lobe[2], lobe[3], light);
    });
    for (var j = 0; j < 170; j++) {
      var u = noise(seed + j * 2), v = noise(seed + j * 2 + 1);
      var px = (u - 0.5) * 59, py = -34 - v * 47;
      if ((px / 29) ** 2 + ((py + 55) / 23) ** 2 > 0.98) continue;
      var radius = .7 + noise(seed + j + 200) * 2.8;
      var sunlit=(sun.x>0?px<4:px>-4)&&py<-43;
      ellipse(ctx,px,py,radius*1.25,radius*.66,sunlit&&j%3!==0?
        (atmosphere.period==='autumn'?'rgba(245,205,132,.48)':'rgba(209,224,140,.48)'):'rgba(43,61,38,.20)');
    }
    ctx.restore();
  }

  var FARM_DESIGNS = [
    { wall: '#d6c4a0', shade:'#9f825d', roof:'#a6674c', roofShade:'#774735', trim:'#725a3e', kind:'tile', masonry:'plaster', height:27, ridge:20 },
    { wall: '#c6a97d', shade:'#8f7651', roof:'#bfa26a', roofShade:'#887147', trim:'#6a5035', kind:'thatch', masonry:'timber', height:25, ridge:24 },
    { wall: '#bdbda9', shade:'#8e9382', roof:'#748b83', roofShade:'#526b65', trim:'#5a6955', kind:'slate', masonry:'stone', height:26, ridge:18 },
    { wall: '#dbd0b5', shade:'#9e886d', roof:'#975d56', roofShade:'#704444', trim:'#6b5242', kind:'tile', masonry:'timber', height:29, ridge:21 },
    { wall: '#c5b99c', shade:'#97886d', roof:'#8f955e', roofShade:'#69764d', trim:'#686047', kind:'thatch', masonry:'stone', height:25, ridge:19 }
  ];

  function villageLayout(w,h) {
    // The village is a continuous street behind the rear fence. Numbering
    // identifies households, not individual plots inside the commons.
    var positions = [.113,.307,.501,.695,.884];
    var baseYs = [.294,.282,.287,.281,.300];
    var size = Math.min(1.16,w/630,h/300);
    return FARMERS.map(function (farmer,i) {
      return { farmer:farmer, number:i+1, x:w*positions[i], y:h*baseYs[i],
        scale:size, design:FARM_DESIGNS[i], stage:farmStage(state.wealth[farmer]) };
    });
  }

  function villageRoad(ctx,w,h) {
    ctx.save(); ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(-8,h*.333);
    ctx.bezierCurveTo(w*.19,h*.31,w*.32,h*.329,w*.51,h*.323);
    ctx.bezierCurveTo(w*.72,h*.314,w*.82,h*.353,w+8,h*.344);
    ctx.strokeStyle='rgba(93,83,53,.22)'; ctx.lineWidth=Math.max(4,h*.045); ctx.stroke();
    ctx.strokeStyle='#bfa983'; ctx.lineWidth=Math.max(3,h*.032); ctx.stroke();
    ctx.strokeStyle='rgba(228,203,157,.57)'; ctx.lineWidth=Math.max(1,h*.012); ctx.stroke();
    // Tiny unpainted gaps and stones make a dirt road rather than a paved stripe.
    for (var i=0;i<Math.min(90,Math.round(w/8));i++) {
      var x=noise(63000+i)*w, y=h*(.318+noise(64000+i)*.024);
      ellipse(ctx,x,y,.9+noise(65000+i)*1.6,.55,i%3?'rgba(124,104,69,.22)':'rgba(236,220,176,.55)');
    }
    ctx.restore();
  }

  function garden(ctx,x,y,stage,seed) {
    // A small kitchen garden grows visually with the income milestone.
    var width=stage>0?23:17, depth=stage>0?12:9;
    var p=[[x-width/2,y-depth/2],[x+width/2,y-depth/2],[x+width/2+4,y+depth/2],[x-width/2-4,y+depth/2]];
    polygon(ctx,p,'#a0845d');
    stroke(ctx,p.concat(p.slice(0,1)),'rgba(218,196,142,.8)',1.1);
    var rows=stage>0?4:2;
    for(var j=0;j<rows;j++) {
      var ry=y-depth/2+1.9+j*(depth-3)/Math.max(1,rows-1);
      stroke(ctx,[[x-width*.43,ry],[x+width*.43,ry]],'#806344',1.1);
      for(var k=0;k<5;k++) {
        var px=x-width*.37+k*width*.18+(noise(seed+j*17+k)-.5)*1.2;
        ellipse(ctx,px,ry-1,1.65,.86,j%2?'#79984a':'#537b3e');
        ellipse(ctx,px-.6,ry-1.7,.9,1.05,'#a6b466');
        if(stage>1 && (j+k)%5===0) ellipse(ctx,px+.4,ry-.8,.7,.6,'#bc8252');
      }
    }
  }

  function farmWindow(ctx,x,y,trim,shutter) {
    ctx.fillStyle=trim; ctx.fillRect(x-1,y-1,9,10);
    ctx.fillStyle='#454d42'; ctx.fillRect(x,y,7,8);
    var lit=atmosphere.kind==='golden'||atmosphere.period==='winter';
    ctx.fillStyle=lit?'#e8c180':'#b6bfaa'; ctx.fillRect(x+.6,y+.7,2.3,2.7);
    ctx.fillStyle=lit?'#c89350':'#9da891'; ctx.fillRect(x+4,y+.7,2.1,2.7);
    stroke(ctx,[[x+3.5,y],[x+3.5,y+8]],'#c9b694',.75);
    stroke(ctx,[[x,y+3.8],[x+7,y+3.8]],'#c9b694',.75);
    if(shutter) {
      ctx.fillStyle=shutter; ctx.fillRect(x-3.4,y,2.1,8); ctx.fillRect(x+8.2,y,2.1,8);
      stroke(ctx,[[x-2.6,y+1],[x-2.6,y+7]],'rgba(238,214,174,.36)',.6);
      stroke(ctx,[[x+8.8,y+1],[x+8.8,y+7]],'rgba(238,214,174,.36)',.6);
    }
    ctx.fillStyle='#8b7860';ctx.fillRect(x-1.4,y+8.2,10,1.25);
  }

  function cottage(ctx,design,owner,index) {
    var H=design.height, roof=H+design.ridge, half=22, side=13;
    // Warm light on the street-facing facade, cooler shadows on the side.
    ellipse(ctx,8,2,31,5.3,'rgba(45,60,35,.24)');
    polygon(ctx,[[-half,0],[half,0],[half,-H],[-half,-H]],gradient(ctx,-half,-H,half,0,[[0,design.wall],[1,design.shade]]));
    polygon(ctx,[[half,0],[half+side,-7],[half+side,-H-7],[half,-H]],design.shade);
    // Varied historical-style masonry, timber studs or plaster.
    if(design.masonry==='stone') {
      for(var row=1;row<5;row++) {
        var yy=-row*H/5;
        stroke(ctx,[[-half,yy],[half,yy]],'rgba(101,93,73,.3)',.7);
        for(var col=0;col<5;col++) {
          var xx=-half+4+col*9+(row%2)*3;
          if(xx<half) {
            stroke(ctx,[[xx,yy],[xx,yy+H/5]],'rgba(116,104,84,.43)',.65);
            stroke(ctx,[[xx+.5,yy+.55],[Math.min(half,xx+7.4),yy+.55]],'rgba(233,224,193,.40)',.55);
          }
        }
      }
    } else if(design.masonry==='timber') {
      [-half+2,-9,9,half-2].forEach(function(x) { stroke(ctx,[[x,-H],[x,0]],design.trim,2.1); });
      stroke(ctx,[[-half,-H+3],[half,-H+3]],design.trim,2);
      stroke(ctx,[[-half+2,-H+4],[-10,-4]],design.trim,1.35);
      stroke(ctx,[[half-2,-H+4],[10,-4]],design.trim,1.35);
      [-half+2,-9,9,half-2].forEach(function(x){
        stroke(ctx,[[x-.5,-H+1],[x-.5,-2]],'rgba(226,183,127,.36)',.65);
        ellipse(ctx,x,-H+4,.42,.42,'#4f4537');
      });
    } else {
      for(var i=0;i<26;i++) {
        var px=-half+noise(66000+index*40+i)*44, py=-noise(67000+index*40+i)*H;
        ellipse(ctx,px,py,.7+noise(i+68000),.35,'rgba(114,90,61,.19)');
      }
      stroke(ctx,[[-half,-2],[half,-2]],'#947b59',2.4);
    }
    for(var j=0;j<3;j++) stroke(ctx,[[half+2,-6-j*7],[half+side-1,-13-j*7]],'rgba(74,66,47,.19)',.75);
    // Roof overhangs at the eaves; its texture varies by thatch, tile or slate.
    polygon(ctx,[[-half-3,-H],[0,-roof],[half+4,-H]],gradient(ctx,-half,-roof,half,-H,[[0,design.roof],[1,design.roofShade]]));
    polygon(ctx,[[0,-roof],[side,-roof-7],[half+side+4,-H-7],[half+4,-H]],
      gradient(ctx,0,-roof,half+side,-H,[[0,design.roof],[.56,design.roofShade],[1,design.roof]]));
    stroke(ctx,[[-half-3,-H],[0,-roof],[side,-roof-7]],'rgba(236,214,161,.57)',1.35);
    for(var r=1;r<=6;r++) {
      var t=r/7, yy=-roof+(roof-H)*t, left=(-half-2)*t,right=(half+3)*t;
      stroke(ctx,[[left,yy],[right,yy]],design.kind==='thatch'?'rgba(246,217,153,.29)':'rgba(68,54,45,.29)',.85);
      stroke(ctx,[[right,yy],[right+side,yy-7]],'rgba(234,209,170,.28)',.75);
      for(var k=0;k<=Math.floor(t*5);k++) {
        var x=left+(right-left)*(k+.5)/(Math.floor(t*5)+1);
        if(design.kind==='thatch') stroke(ctx,[[x,yy],[x+2,yy+3]],'rgba(99,78,46,.28)',.8);
        else stroke(ctx,[[x,yy],[x+.5,yy+2.1]],'rgba(67,54,45,.28)',.7);
      }
    }
    if(atmosphere.period==='winter') {
      stroke(ctx,[[-half-3,-H],[0,-roof],[side,-roof-7]],'rgba(235,244,239,.83)',1.9);
      stroke(ctx,[[side,-roof-7],[half+side+4,-H-7]],'rgba(233,241,236,.65)',1.6);
      if(atmosphere.kind==='snow') polygon(ctx,[[0,-roof],[side,-roof-7],[side+8,-roof+1],[8,-roof+7]],'rgba(235,242,239,.65)');
    }
    // Material-specific grain on the roof's front and oblique side.
    ctx.save();polygon(ctx,[[-half-3,-H],[0,-roof],[half+4,-H]]);ctx.clip();
    for(var tile=0;tile<90;tile++) {
      var tt=noise(84100+index*211+tile*7), tx=(noise(84300+index*103+tile*11)-.5)*51*tt;
      var ty=-roof+(roof-H)*tt;
      if(design.kind==='thatch') {
        stroke(ctx,[[tx,ty],[tx+tx*.06,ty+1.9]],tile%3?'rgba(63,54,38,.21)':'rgba(235,207,150,.40)',.55);
      } else {
        stroke(ctx,[[tx,ty],[tx+1.9,ty+.08]],tile%3?'rgba(230,216,186,.23)':'rgba(54,49,45,.28)',.5);
      }
    }
    ctx.restore();
    // Chimney is a stable anchor for subtle animated smoke.
    var chimneyX=10, chimneyY=-roof-5;
    ctx.fillStyle=design.trim; ctx.fillRect(chimneyX,chimneyY-7,5.5,12);
    ctx.fillStyle='#9c8870'; ctx.fillRect(chimneyX-.7,chimneyY-8,6.9,2);
    ctx.fillStyle='#d3b58e'; ctx.fillRect(chimneyX+.3,chimneyY-5,1.3,8);
    // Ownership is communicated by the door accent as well as the number.
    ctx.fillStyle=design.trim; ctx.fillRect(-5,-14,11,14);
    ctx.fillStyle=COLORS[owner]; ctx.fillRect(-3.8,-12.8,8.4,12.3);
    stroke(ctx,[[-3.5,-10],[4.2,-10]],'rgba(246,229,193,.44)',.6);
    ellipse(ctx,2.8,-5.9,.7,.7,'#e0c17d');
    farmWindow(ctx,-17,-18,design.trim,index%2?design.roofShade:null);
    farmWindow(ctx,10,-18,design.trim,index%2?null:design.roofShade);
    ctx.fillStyle='#d5c4a2'; ctx.fillRect(-7,0,15,2);
    ctx.fillStyle='#aca087';ctx.fillRect(-8,1.3,17,1.1);
    if(atmosphere.palette.flowers>.2) {
      ctx.fillStyle='#806746';ctx.fillRect(-18,-9,10,2);
      for(var bloom=0;bloom<5;bloom++) {
        ellipse(ctx,-17+bloom*1.9,-10.1,.9,1.4,'#658449');
        ellipse(ctx,-17+bloom*1.9,-11.0,.7,.6,bloom%2?'#e4c276':'#dca5a0');
      }
    }
    return {x:chimneyX+2.7,y:chimneyY-8};
  }

  function storageShed(ctx,x,y,stage,design) {
    var bigger=stage>=2, width=bigger?22:15, height=bigger?18:12;
    ellipse(ctx,x+2,y+1,width*.72,2.5,'rgba(55,63,37,.22)');
    polygon(ctx,[[x-width/2,y],[x+width/2,y],[x+width/2,y-height],[x-width/2,y-height]],'#9e8059');
    polygon(ctx,[[x+width/2,y],[x+width/2+6,y-3],[x+width/2+6,y-height-3],[x+width/2,y-height]],'#746247');
    for(var i=0;i<Math.floor(width/4);i++) stroke(ctx,[[x-width/2+3+i*4,y],[x-width/2+3+i*4,y-height]],'rgba(67,50,35,.42)',.65);
    polygon(ctx,[[x-width/2-2,y-height],[x,y-height-8],[x+width/2+2,y-height],[x+width/2+8,y-height-4],[x+6,y-height-12]],design.roofShade);
    stroke(ctx,[[x-width/2-2,y-height],[x,y-height-8],[x+6,y-height-12]],'#c2b18a',.8);
    ctx.fillStyle='#594b3a'; ctx.fillRect(x-3,y-height*.64,6,height*.64);
    if(bigger) { stroke(ctx,[[x-2.7,y-height*.6],[x+2.6,y-.7]],'#c3a985',.7); }
  }

  function barrel(ctx,x,y,s) {
    ctx.save(); ctx.translate(x,y);ctx.scale(s,s);
    ellipse(ctx,0,0,3.3,1.2,'rgba(54,51,34,.28)');
    ellipse(ctx,0,-3,3.1,4.3,'#9b7648');
    stroke(ctx,[[-2.6,-4.6],[2.6,-4.6]],'#67543a',1.1);
    stroke(ctx,[[-2.7,-1.8],[2.7,-1.8]],'#67543a',1);
    ellipse(ctx,0,-6.6,2.5,1,'#c5a479');
    ctx.restore();
  }

  function supplyCart(ctx,x,y,owner) {
    ctx.save();ctx.translate(x,y);
    ellipse(ctx,0,1,11,3,'rgba(57,61,35,.19)');
    stroke(ctx,[[7,-2],[15,-1]],'#6d543a',1.4);
    polygon(ctx,[[-8,-2],[8,-2],[7,-9],[-7,-9]],'#a7895d');
    for(var i=-5;i<=5;i+=4) stroke(ctx,[[i,-8],[i,-2]],'#715d40',.6);
    ellipse(ctx,-3,-9,4.8,2.8,'#c1a267');ellipse(ctx,4,-9,3.8,2.4,'#d1b87c');
    ellipse(ctx,-5,0,3.6,3.6,'#594c37');ellipse(ctx,5,0,3.6,3.6,'#594c37');
    ellipse(ctx,-5,0,2.5,2.5,'#c3a681');ellipse(ctx,5,0,2.5,2.5,'#c3a681');
    stroke(ctx,[[-5,-2.5],[-5,2.5]],'#715e44',.6);stroke(ctx,[[5,-2.5],[5,2.5]],'#715e44',.6);
    ctx.fillStyle=COLORS[owner];ctx.fillRect(-2,-5,4,2);
    ctx.restore();
  }

  function farmMarker(ctx,farm) {
    // A house-shaped color key distinguishes residences from round sheep tags.
    var x=farm.x, y=farm.y-(farm.design.height+farm.design.ridge+17)*farm.scale;
    var size=Math.max(6.5,8.5*farm.scale);
    polygon(ctx,[[x-size,y-size*.25],[x,y-size],[x+size,y-size*.25],[x+size,y+size*.75],[x-size,y+size*.75]],'#f3ead1');
    polygon(ctx,[[x-size+.8,y-size*.25],[x,y-size+1],[x+size-.8,y-size*.25],[x+size-.8,y+size*.65],[x-size+.8,y+size*.65]],COLORS[farm.farmer]);
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='800 '+Math.max(9,Math.round(size*1.38))+'px Inter, sans-serif';
    ctx.fillText(String(farm.number),x,y+.5);
  }

  function paintFarmstead(ctx,farm) {
    var scale=farm.scale, stage=farm.stage, owner=farm.farmer, i=farm.number;
    ctx.save();ctx.translate(farm.x,farm.y);ctx.scale(scale,scale);
    // Footpaths and all outbuildings sit outside the shared grazing boundary.
    ellipse(ctx,0,3,43,8,'rgba(108,103,64,.18)');
    stroke(ctx,[[0,-1],[0,6],[-4,13]],'#ccb88c',4.7);
    garden(ctx,-36,2,stage,71000+i*71);
    if(stage>=1) storageShed(ctx,36,0,stage,farm.design);
    if(stage>=2) { barrel(ctx,27,5,1.0);barrel(ctx,33,6,.85); }
    if(stage>=3) supplyCart(ctx,-23,12,owner);
    var chimney=cottage(ctx,farm.design,owner,i-1);
    farm.chimneyX=farm.x+chimney.x*scale;
    farm.chimneyY=farm.y+chimney.y*scale;
    ctx.restore();
  }

  function paintVillage(ctx,w,h) {
    village=villageLayout(w,h);
    villageRoad(ctx,w,h);
    // Tiny orchard trees at either edge provide a natural border without
    // obscuring the five numbered cottages.
    var treeScale=Math.min(.54,w/1300,h/570);
    tree(ctx,w*.026,h*.30,treeScale,800);
    tree(ctx,w*.974,h*.31,treeScale*.9,1820);
    var sun=sunProjection();
    village.forEach(function(farm) {
      var x=farm.x,y=farm.y,s=farm.scale,rise=farm.design.height+farm.design.ridge;
      var dx=sun.x*rise*s,dy=sun.y*rise*s;
      polygon(ctx,[[x-22*s,y],[x+22*s,y],[x+22*s+dx*.62,y+dy*.62],[x+dx,y+dy],[x-22*s+dx*.62,y+dy*.62]],
        'rgba(51,60,42,'+(sun.alpha*.78)+')');
    });
    village.forEach(function(farm){paintFarmstead(ctx,farm);});
  }

  function drawVillager(ctx,farm,t) {
    var s=farm.scale;
    // Relaxed loops between cottage and kitchen garden. Wealthier households
    // carry baskets beside their new storage areas; animation is illustrative.
    var phase=t*.33+farm.number*1.71;
    var progress=.5+.5*Math.sin(phase);
    var x=farm.x+(-32+progress*55)*s;
    var y=farm.y+(10+Math.sin(phase*2)*1.2)*s;
    var walking=Math.abs(Math.cos(phase)), direction=Math.cos(phase)>=0?1:-1;
    var gait=Math.sin(t*5.8+farm.number)*walking;
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    ellipse(ctx,1.7,1,4.5,1.45,'rgba(40,52,32,.25)');
    stroke(ctx,[[-1.6,-4],[-1.6+gait*1.6,.1]],'#514939',1.4);
    stroke(ctx,[[1.6,-4],[1.6-gait*1.6,.1]],'#514939',1.4);
    polygon(ctx,[[-2.4,-10],[2.4,-10],[3.3,-4],[-3.3,-4]],COLORS[farm.farmer]);
    stroke(ctx,[[-2,-9],[-3.6-direction*gait*.6,-5.7]],'#967c58',1.25);
    stroke(ctx,[[2,-9],[3.6+direction*gait*.6,-5.7]],'#967c58',1.25);
    ellipse(ctx,direction*.2,-11.7,2.0,2.3,'#c2a27b');
    ellipse(ctx,0,-13.4,3.1,1.15,'#806a46');
    ellipse(ctx,.1,-14.1,1.85,1.25,'#a18b5e');
    if(farm.stage>=1) {
      ellipse(ctx,direction*4,-5.3,2.2,1.8,'#a88b5d');
      stroke(ctx,[[direction*3,-6.3],[direction*5,-6.8]],'#d5b47c',.6);
    }
    ctx.restore();
  }

  function drawVillageMotion(t) {
    village.forEach(function(farm) {
      // Low-opacity wisps drift slowly away from chimneys. Frozen by the same
      // accessible scene-motion toggle as livestock.
      for(var i=0;i<3;i++) {
        var phase=((t*.12+i*.31+farm.number*.09)%1);
        var x=farm.chimneyX+phase*(atmosphere.kind==='rain'?17:9)*farm.scale+Math.sin(phase*3+farm.number)*1.5;
        var y=farm.chimneyY-phase*16*farm.scale;
        ellipse(pctx,x,y,(1.2+phase*3.0)*farm.scale,(1+phase*2.3)*farm.scale,
          'rgba(232,231,213,'+((1-phase)*.27).toFixed(3)+')');
      }
      drawVillager(pctx,farm,t);
    });
  }

  // Expensive sky, cloud, surface and illumination layers are rebuilt only
  // on a turn change or resize. Motion draws cached sprites and a small,
  // deterministic set of precipitation marks in CSS pixel coordinates.
  function buildSky(w,h,dpr) {
    var ctx=sceneSky.getContext('2d'), light=atmosphere.light;
    ctx.scale(dpr,dpr);
    ctx.fillStyle=gradient(ctx,0,0,0,h*.37,[[0,light.sky[0]],[.55,light.sky[1]],[1,light.sky[2]]]);
    ctx.fillRect(0,0,w,h);
    if(light.glow>0) {
      var sx=w*light.sun, sy=h*(atmosphere.kind==='golden'?.145:.058);
      var halo=ctx.createRadialGradient(sx,sy,1,sx,sy,Math.max(24,h*.27));
      halo.addColorStop(0,'rgba(255,245,185,'+light.glow+')');
      halo.addColorStop(.28,'rgba(255,235,189,'+(light.glow*.52)+')');
      halo.addColorStop(1,'rgba(255,235,189,0)');
      ctx.fillStyle=halo; ctx.fillRect(0,0,w,h*.38);
      if(light.shade<.4) ellipse(ctx,sx,sy,Math.max(3,h*.022),Math.max(3,h*.022),'rgba(255,251,214,.78)');
    }
    cloudSprites=[];
    var count=light.clouds>1?5:3;
    for(var i=0;i<count;i++) {
      var canvas=document.createElement('canvas');
      canvas.width=256;canvas.height=78;
      var c=canvas.getContext('2d');c.scale(2,2);
      cloud(c,64,24,1,310+i*203,light.shade);
      cloudSprites.push({image:canvas, u:(.32+i/count)%1, v:.038+noise(8100+i)*.10,
        scale:(.75+noise(8210+i)*.55)*light.clouds, speed:1.4+noise(8300+i)*1.4});
    }
  }

  function drawClouds(w,h,t) {
    var base=Math.min(1.5,w/550);
    cloudSprites.forEach(function(c) {
      var cw=128*c.scale*base,ch=39*c.scale*base;
      var span=w+cw;
      var x=((c.u*span+t*c.speed)%span)-cw;
      pctx.drawImage(c.image,x,h*c.v-ch*.35,cw,ch);
    });
  }

  function paintSeasonalSurfaces(ctx,w,h) {
    if(atmosphere.period==='winter') {
      // Frost rests on the outer verge and roof tops, not a blanket hiding
      // the modeled green/bare boundary inside the common.
      for(var i=0;i<230;i++) {
        var u=noise(80200+i*7),v=noise(80300+i*11);
        if(u>.34&&u<.57) continue;
        var x=w*u,y=h*(.885+v*.115),size=.6+v*1.5;
        ellipse(ctx,x,y,size*2.1,size*.46,'rgba(236,246,237,.52)');
      }
    } else if(atmosphere.period==='autumn') {
      for(var j=0;j<95;j++) {
        var side=j%2?1:-1;
        var x=w*(side===1?.88+.115*noise(80500+j):.115*noise(80500+j));
        var y=h*(.31+.22*noise(80600+j));
        ellipse(ctx,x,y,1.5+noise(80700+j)*1.8,.7,j%3?'rgba(177,119,53,.6)':'rgba(214,165,77,.7)');
      }
    }
    if(atmosphere.kind==='rain') {
      // Little wet patches sit in the approach; rain changes its appearance,
      // never the grass equation or the resource forecast.
      for(var k=0;k<4;k++) {
        var v=.92+k*.021, x=w*(.50-(v-.86)*.64+(noise(80800+k)-.5)*.036);
        var y=h*v, r=3+w*.008*noise(80900+k);
        ellipse(ctx,x,y,r+1,r*.25,'rgba(84,78,63,.22)');
        ellipse(ctx,x,y-.4,r,r*.21,'rgba(174,193,201,.57)');
        stroke(ctx,[[x-r*.7,y-.7],[x+r*.45,y-.7]],'rgba(230,239,235,.55)',.75);
      }
    }
  }

  function buildAtmosphereLight(w,h,dpr) {
    var ctx=sceneLight.getContext('2d');
    ctx.scale(dpr,dpr);
    // A near-transparent color wash binds the buildings, sheep and terrain
    // together. Ownership labels are deliberately not part of this layer.
    ctx.fillStyle=atmosphere.light.tint;ctx.fillRect(0,h*.12,w,h*.88);
    if(atmosphere.kind==='mist') {
      ctx.fillStyle=gradient(ctx,0,h*.08,0,h*.62,[
        [0,'rgba(231,239,233,0)'],[.24,'rgba(232,238,233,.45)'],
        [.49,'rgba(223,233,227,.29)'],[1,'rgba(223,233,227,0)']]);
      ctx.fillRect(0,h*.08,w,h*.54);
    }
    if(atmosphere.kind==='golden') {
      ctx.fillStyle=gradient(ctx,0,0,w,h*.85,[[0,'rgba(92,86,128,.10)'],[1,'rgba(255,205,119,.10)']]);
      ctx.fillRect(0,0,w,h);
    }
    // A restrained lens-like edge falloff adds depth without blurring,
    // obscuring livestock, or animating the camera.
    var radius=Math.hypot(w*.5,h*.5);
    var falloff=ctx.createRadialGradient(w*.5,h*.48,radius*.36,w*.5,h*.48,radius);
    falloff.addColorStop(0,'rgba(29,44,38,0)');falloff.addColorStop(.68,'rgba(29,44,38,.025)');
    falloff.addColorStop(1,'rgba(29,44,38,.105)');
    ctx.fillStyle=falloff;ctx.fillRect(0,0,w,h);
  }

  function drawWeather(w,h,t) {
    var kind=atmosphere.kind;
    if(kind!=='rain' && kind!=='snow') return;
    var rain=kind==='rain', count=Math.min(rain?110:75,Math.max(26,Math.round(w*h/(rain?2600:3900))));
    pctx.save();pctx.lineCap='round';
    // Stable particle seeds and absolute scene time give a repeatable,
    // ambient effect; pause and reduced motion freeze it with the flock.
    if(rain) {
      pctx.beginPath();
      for(var i=0;i<count;i++) {
        var v=(noise(90000+i*13)+t*(.27+.18*noise(90100+i)))%1;
        var u=(noise(90200+i*7)+v*.10+t*.029)%1;
        var x=u*w,y=v*h,len=5+v*6;
        pctx.moveTo(x,y);pctx.lineTo(x-len*.28,y-len);
      }
      pctx.lineWidth=.85;pctx.strokeStyle='rgba(223,239,247,.43)';pctx.stroke();
      // Expanding light ripples on the path, rather than in modeled grass.
      for(var j=0;j<4;j++) {
        var phase=(t*.7+j*.31)%1, v=.92+j*.021;
        pctx.beginPath();pctx.ellipse(w*(.50-(v-.86)*.64+(noise(80800+j)-.5)*.036),
          h*v,1+phase*4,.5+phase*.8,0,0,Math.PI*2);
        pctx.strokeStyle='rgba(229,242,246,'+(.35*(1-phase))+')';pctx.lineWidth=.6;pctx.stroke();
      }
    } else {
      for(var k=0;k<count;k++) {
        var depth=noise(91400+k), v=(noise(91500+k*13)+t*(.027+depth*.037))%1;
        var u=(noise(91600+k*7)+t*.008+.018*Math.sin(t*.55+k)+1)%1;
        var size=.65+depth*1.1;
        ellipse(pctx,u*w,v*h,size,size,'rgba(255,255,246,'+(.34+depth*.35)+')');
      }
    }
    pctx.restore();
  }

  function weatheredStone(ctx,x,y,s,seed) {
    ctx.save();ctx.translate(x,y);ctx.scale(s,s);
    ellipse(ctx,1,1,9,3,'rgba(44,54,37,.26)');
    polygon(ctx,[[-8,-1],[-5,-6],[0,-8],[5,-5],[9,-1],[3,2],[-3,2]],
      gradient(ctx,-4,-8,5,2,[[0,'#b3b6a3'],[.47,'#939987'],[1,'#616d61']]));
    polygon(ctx,[[-8,-1],[-5,-6],[0,-8],[1,-4],[-3,-1]],'rgba(219,218,194,.42)');
    stroke(ctx,[[-3,-1],[1,-4],[5,-5]],'rgba(74,84,75,.45)',.65);
    for(var i=0;i<12;i++) {
      var u=(noise(seed+i*3)-.5)*10,v=-noise(seed+i*7)*4;
      ellipse(ctx,u,v,.5+noise(seed+i*19)*.7,.40,i%3?'rgba(53,69,58,.24)':'rgba(219,219,192,.45)');
    }
    if(atmosphere.period==='winter') {
      stroke(ctx,[[-5,-6],[0,-8],[5,-5]],'rgba(236,244,237,.82)',.9);
    } else {
      ellipse(ctx,-2,-.2,3.8,1.05,'rgba(103,132,66,.56)');
      ellipse(ctx,3,-1,2.25,.95,'rgba(152,166,85,.50)');
    }
    ctx.restore();
  }

  function paintVerge(ctx,w,h) {
    // Deliberate foreground framing. All objects sit outside the fence; the
    // central gate/path and every numbered animal remain unobstructed.
    var size=Math.max(.55,Math.min(1.25,w/690,h/285));
    var winter=atmosphere.period==='winter';
    vergeBlades=[];
    var sites=[[.065,.971],[.16,.947],[.278,.984],[.706,.980],[.84,.955],[.943,.980]];
    sites.forEach(function(site,j) {
      var x=site[0]*w,y=site[1]*h;
      ellipse(ctx,x,y,24*size,5*size,winter?'rgba(218,230,219,.35)':'rgba(77,100,50,.19)');
      for(var rock=0;rock<2;rock++){
        var off=(noise(91700+j*21+rock*9)-.5)*26*size;
        weatheredStone(ctx,x+off,y-(rock?2.8:0)*size,size*(.44+noise(91750+j*17+rock)*.58),91800+j*31+rock);
      }
      for(var i=0;i<9;i++) {
        var px=x+(noise(92000+j*37+i*5)-.5)*44*size;
        var py=y+(noise(92300+j*19+i*7)-.5)*12*size;
        // Root positions are stable and remain on the lower verge, even
        // when a landscape changes state or the viewport is resized.
        py=Math.max(h*.925,Math.min(h-2,py));
        var len=(6+noise(92500+j*37+i)*9)*size*(winter?.67:1);
        grassTuft(ctx,px,py,len*.63,92600+j*47+i,i%3===0);
        vergeBlades.push({x:px,y:py,len:len,seed:92700+j*31+i*13});
        if(i%4===0&&noise(92900+j*11+i)<atmosphere.palette.flowers) {
          wildflower(ctx,px+(i%2?2:-2)*size,py,len*.61,93000+j*47+i*3);
        }
      }
    });
  }

  function drawVergeBreeze(t) {
    // Batch the curves by pigment. Gentle coherent gusts bend stems, with
    // stronger but still slow sway in rain, instead of moving the camera.
    var weather=atmosphere.kind, winter=atmosphere.period==='winter';
    var strength=weather==='rain'?1.9:weather==='mist'?.45:1;
    var pigments=winter?['rgba(90,113,92,.68)','rgba(218,230,208,.76)']:
      ['rgba(59,91,41,.72)','rgba(190,204,116,.78)'];
    pctx.save();pctx.lineCap='round';
    for(var pass=0;pass<2;pass++) {
      pctx.beginPath();
      vergeBlades.forEach(function(b) {
        var local=noise(b.seed+pass*17);
        var wave=(Math.sin(t*.82+b.x*.011)+Math.sin(t*.48+b.seed*.003)*.5)*strength;
        var bend=b.len*((local-.5)*.62+.15+wave*.12);
        var len=b.len*(pass?.78:1);
        var start=b.x+(pass?1.1:0);
        pctx.moveTo(start,b.y);
        pctx.quadraticCurveTo(start+bend*.12,b.y-len*.56,start+bend,b.y-len);
      });
      pctx.lineWidth=pass?.65:1.05;pctx.strokeStyle=pigments[pass];pctx.stroke();
    }
    pctx.restore();
  }

  function drawDistantBirds(w,h,t) {
    // Small migrating silhouettes, high above the village and below the sky
    // layer's clouds. No fast flashes or motion across the decision UI.
    if(atmosphere.kind==='rain'||atmosphere.kind==='snow'||atmosphere.kind==='mist') return;
    var span=w+55, x=((w*.12+t*3.5)%span)-30;
    var count=atmosphere.period==='autumn'?5:3;
    var size=Math.max(.6,Math.min(1.12,w/620));
    pctx.save();pctx.lineCap='round';pctx.strokeStyle='rgba(60,78,80,.55)';pctx.lineWidth=.75;
    pctx.beginPath();
    for(var i=0;i<count;i++) {
      var px=x-i*8.5*size,py=h*.052+(i%2?4:0)*size+Math.sin(t*.38+i*.9)*1.2;
      var wing=(.90+Math.sin(t*2.4+i*.78)*.65)*size;
      pctx.moveTo(px-2.8*size,py-wing);
      pctx.quadraticCurveTo(px-1.1*size,py-wing*.5,px,py+.55*size);
      pctx.quadraticCurveTo(px+1.1*size,py-wing*.5,px+2.8*size,py-wing);
    }
    pctx.stroke();pctx.restore();
  }

  function rebuildPasture() {
    var w = pastureDims.width, h = pastureDims.height;
    if (!w || !h) return;
    var dpr = pastureCanvas.width / w;
    [sceneSky, sceneBack, sceneRearFence, sceneFront, sceneLight].forEach(function (canvas) { canvas.width = pastureCanvas.width; canvas.height = pastureCanvas.height; });
    var ctx = sceneBack.getContext('2d');
    var front = sceneFront.getContext('2d');
    var rearFence = sceneRearFence.getContext('2d');
    ctx.scale(dpr, dpr); front.scale(dpr, dpr); rearFence.scale(dpr, dpr);
    var frac = state.health / CAPACITY;
    atmosphere = calendarScene();
    var palette = atmosphere.palette;
    buildSky(w,h,dpr);
    // Atmospheric perspective and leaf colors communicate the calendar;
    // grass coverage remains entirely determined by the ecology renderer.
    hill(ctx,w,h,.14,.049,127,['#c1cfd0','#aebfc0']);
    hill(ctx, w, h, .18, .072, 314, palette.hills.slice(0,2));
    var rear = hill(ctx, w, h, .255, .083, 846, palette.hills.slice(2,4));
    distantHedgerow(ctx, w, rear, 451, 'rgba(82,114,82,.30)');
    var near = hill(ctx, w, h, .30, .043, 1817, palette.hills.slice(4,6));
    distantHedgerow(ctx, w, near, 1040, 'rgba(67,96,55,.46)');
    paintDistantLane(ctx,w,h,near);
    ctx.save(); ctx.globalAlpha=.47;
    ctx.fillStyle=gradient(ctx,0,h*.34,0,h,[[0,'rgba(163,176,118,0)'],[1,palette.ground]]);
    ctx.fillRect(0,h*.34,w,h*.66); ctx.restore();
    groundTexture(ctx, w, h);
    paintPath(ctx, w, h);
    var corners = [fieldPoint(0,0), fieldPoint(1,0), fieldPoint(1,1), fieldPoint(0,1)];
    paintMeadow(ctx, corners, frac, w, h);
    // Soft contact shading along the fence line separates pasture from the
    // surrounding landscape without carving the field into a raised platform.
    stroke(ctx, corners.concat(corners.slice(0,1)).map(function (p) { return [p.x,p.y+2]; }), 'rgba(77,74,43,.19)', 3);
    // A few edge tufts and flowers outside the shared model anchor the scene.
    for (var i = 0; i < Math.min(190, Math.round(w / 3.1)); i++) {
      var v = noise(46000 + i), u = noise(47000 + i);
      var px = w * u, py = h * (.875 + v * .125);
      if (u > .34 && u < .57) continue;
      var scale = (2.5 + v * 4 + noise(48000+i)*2);
      grassTuft(ctx, px, py, scale, 49000 + i * 19, i % 3 === 0);
      if (i % 9 === 0 && noise(i+50100)<palette.flowers) wildflower(ctx, px + 1, py, scale * .94, 50000+i);
    }
    paintSeasonalSurfaces(ctx,w,h);
    paintVillage(ctx,w,h);
    var leftGate = fieldPoint(.46,1), rightGate = fieldPoint(.54,1);
    var rearCount=Math.max(6,Math.round(w/56)), nearCount=Math.max(3,Math.round(w/115));
    // Shadows are pre-rendered to the terrain layer, not stamped over animals.
    [[corners[0],corners[1],rearCount,false],
      [corners[0],corners[3],5,true],[corners[1],corners[2],5,true],
      [corners[3],leftGate,nearCount,false],[rightGate,corners[2],nearCount,false],
      [leftGate,rightGate,1,false]].forEach(function(edge) {
      fenceShadow(ctx,fencePosts(edge[0],edge[1],edge[2],edge[3]));
    });
    paintVerge(ctx,w,h);
    buildAtmosphereLight(w,h,dpr);
    fence(rearFence, corners[0], corners[1], rearCount, false);
    // Foreground fencing remains a cached separate layer, with gate aligned
    // to the approach. Sheep never appear in front of the boundary.
    fence(front, corners[0], corners[3], 5, true);
    fence(front, corners[1], corners[2], 5, true);
    fence(front, corners[3], leftGate, nearCount, false);
    fence(front, rightGate, corners[2], nearCount, false);
    fence(front, leftGate, rightGate, 1, false);
    stroke(front, [[leftGate.x+2,leftGate.y-9],[rightGate.x-2,rightGate.y-20]], '#8f7a58', 2.6);
    stroke(front, [[leftGate.x+2,leftGate.y-10],[rightGate.x-2,rightGate.y-21]], '#d1b88b', .9);
  }

  function noise(seed) {
    var value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  var woolSprites = [];
  var WOOL = [
    ['#f8f0d7', '#ddd2b6', '#a99e85'],
    ['#f6ecd9', '#e0d5c1', '#b0a28a'],
    ['#eae3d4', '#cfc6b7', '#9f988b'],
    ['#fff2d7', '#e2d1ad', '#b1a286']
  ];
  var TAU = Math.PI * 2;
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function approach(value, target, dt, rate) { return value + (target - value) * (1 - Math.exp(-dt * rate)); }

  function sheepPoint(animal) {
    // Extra ground clearance keeps the detailed silhouettes inside the rails.
    return fieldPoint(.065 + animal.x * .87, .16 + animal.y * .70);
  }

  function animalScale(count) {
    var w = pastureDims.width, h = pastureDims.height;
    var density = Math.sqrt(Math.max(1, w * .74 * h * .343 / Math.max(1, count)));
    return clamp(Math.min(w / 580, h / 245, density / 34), .62, 1.18);
  }

  function chooseWalk(animal, spanX, spanY) {
    // Search for a nearby patch of grass. The visual fertility pattern also
    // paints the land, but foraging never subtracts model resources in real time.
    var best = -Infinity, bestX = animal.x, bestY = animal.y;
    var relativeHealth = state.health / CAPACITY;
    for (var i = 0; i < 7; i++) {
      var angle = animalRandom(animal) * TAU;
      var radius = 25 + animalRandom(animal) * 53;
      var x = clamp(animal.x + Math.cos(angle) * radius / spanX, .035, .965);
      var y = clamp(animal.y + Math.sin(angle) * radius / spanY, .035, .965);
      var patch = pastureCoverRank(.065 + x * .87, .16 + y * .70);
      var grass = relativeHealth >= 1 || patch < relativeHealth;
      var score = (grass ? .65 : 0) + (1 - patch) * .35 + animalRandom(animal) * .34;
      // Don't select a clipped target only a step away from the animal.
      if (Math.hypot((x - animal.x) * spanX, (y - animal.y) * spanY) < 12) score -= 1;
      if (score > best) { best = score; bestX = x; bestY = y; }
    }
    animal.targetX = bestX; animal.targetY = bestY;
    animal.action = 'walk';
    animal.remaining = 2.8 + animalRandom(animal) * 4.4;
  }

  function chooseActivity(animal, spanX, spanY) {
    var choice = animalRandom(animal);
    var healthy = state.health / CAPACITY;
    if (animal.action === 'walk') {
      animal.action = healthy < .18 ? 'look' : 'graze';
      animal.remaining = 2.6 + animalRandom(animal) * 4.5;
      return;
    }
    if (choice < .40 + (1 - healthy) * .24) {
      chooseWalk(animal, spanX, spanY);
    } else if (choice < .82 && healthy > .18) {
      animal.action = 'graze';
      animal.remaining = 3.5 + animalRandom(animal) * 5.8;
    } else if (choice > .93) {
      animal.action = 'rest';
      animal.remaining = 3.8 + animalRandom(animal) * 5.2;
    } else {
      animal.action = 'look';
      animal.remaining = 1.4 + animalRandom(animal) * 2.7;
    }
  }

  function moveFlock(entries, dt, scale) {
    var spanX = Math.max(1, pastureDims.width * .70);
    var spanY = Math.max(1, pastureDims.height * .343);
    var spacing = Math.min(34 * scale, Math.sqrt(spanX * spanY / Math.max(1, entries.length)) * .91);
    var velocities = [];
    // Read the whole flock before writing positions: steering is symmetric
    // and doesn't depend on each animal's position in the farmer array.
    entries.forEach(function (entry) {
      var animal = entry.animal;
      animal.age += dt;
      animal.remaining -= dt;
      if (animal.remaining <= 0) chooseActivity(animal, spanX, spanY);
      var targetVx = 0, targetVy = 0;
      if (animal.action === 'walk') {
        var tx = (animal.targetX - animal.x) * spanX;
        var ty = (animal.targetY - animal.y) * spanY;
        var distance = Math.hypot(tx, ty);
        if (distance < 5 * scale) {
          chooseActivity(animal, spanX, spanY);
        } else {
          var pace = (9.5 + animal.size * 3.2 + (1 - state.health / CAPACITY) * 2.4) * scale;
          targetVx = tx / distance * pace; targetVy = ty / distance * pace;
        }
      }
      var ax = 0, ay = 0, cx = 0, cy = 0, alignX = 0, alignY = 0, neighbors = 0;
      entries.forEach(function (other) {
        if (other === entry) return;
        var dx = (animal.x - other.animal.x) * spanX;
        var dy = (animal.y - other.animal.y) * spanY;
        var d = Math.hypot(dx, dy);
        if (d < .001) {
          dx = animal.id < other.animal.id ? -1 : 1; dy = .2; d = Math.hypot(dx, dy);
        }
        if (d < spacing) {
          // Smooth personal-space force, including a gentle sidestep for
          // sheep that are standing still or grazing.
          var near = Math.pow(1 - d / spacing, 1.5);
          ax += dx / d * near;
          ay += dy / d * near;
        } else if (d < spacing * 2.15) {
          cx -= dx / d; cy -= dy / d;
          alignX += other.animal.vx; alignY += other.animal.vy;
          neighbors += 1;
        }
      });
      if (animal.action === 'walk' && neighbors) {
        // Weak cohesion and alignment allow short-lived mixed flocks without
        // forcing all five farmers' animals into a single dense pile.
        targetVx += cx / neighbors * 1.7 * scale + alignX / neighbors * .13;
        targetVy += cy / neighbors * 1.7 * scale + alignY / neighbors * .13;
      }
      targetVx += ax * 27 * scale;
      targetVy += ay * 27 * scale;
      // Ease away from the boundary as opposed to reflecting off a wall.
      var edge = .06;
      if (animal.x < edge) targetVx += (edge - animal.x) / edge * 9 * scale;
      if (animal.x > 1 - edge) targetVx -= (animal.x - 1 + edge) / edge * 9 * scale;
      if (animal.y < edge) targetVy += (edge - animal.y) / edge * 9 * scale;
      if (animal.y > 1 - edge) targetVy -= (animal.y - 1 + edge) / edge * 9 * scale;
      var length = Math.hypot(targetVx, targetVy);
      var max = 19 * scale;
      if (length > max) { targetVx *= max / length; targetVy *= max / length; }
      velocities.push({
        x: approach(animal.vx, targetVx, dt, 3.5),
        y: approach(animal.vy, targetVy, dt, 3.5)
      });
    });

    entries.forEach(function (entry, i) {
      var animal = entry.animal, velocity = velocities[i];
      var beforeX = animal.x, beforeY = animal.y;
      animal.x = clamp(beforeX + velocity.x * dt / spanX, 0, 1);
      animal.y = clamp(beforeY + velocity.y * dt / spanY, 0, 1);
      animal.vx = (animal.x - beforeX) * spanX / dt;
      animal.vy = (animal.y - beforeY) * spanY / dt;
      var speed = Math.hypot(animal.vx, animal.vy);
      var walking = clamp(speed / (10 * scale), 0, 1);
      if (speed > 1.6 * scale) {
        var desired = Math.atan2(animal.vy, animal.vx);
        var turn = Math.atan2(Math.sin(desired - animal.heading), Math.cos(desired - animal.heading));
        animal.heading += clamp(turn, -dt * 2.8, dt * 2.8);
        // A small deadband avoids rapid left/right flicker on vertical paths.
        if (Math.abs(Math.cos(animal.heading)) > .25) animal.facing = Math.cos(animal.heading) >= 0 ? 1 : -1;
      }
      animal.walk = approach(animal.walk, walking, dt, 5);
      animal.graze = approach(animal.graze, animal.action === 'graze' ? 1 - walking : 0, dt, 3.2);
      animal.rest = approach(animal.rest, animal.action === 'rest' ? 1 - walking : 0, dt, 2.1);
      animal.phase += speed / Math.max(1, scale * 14) * TAU * dt;
    });
  }

  function woolSprite(index) {
    if (woolSprites[index]) return woolSprites[index];
    var canvas = document.createElement('canvas');
    canvas.width = 120; canvas.height = 84;
    var ctx = canvas.getContext('2d');
    ctx.scale(3, 3); ctx.translate(20, 14);
    var palette = WOOL[index];
    // Painterly fleece is baked at 3x once per shade. Gait, head and legs
    // remain articulated rather than allocating gradients for every frame.
    ellipse(ctx, 0, 0, 15.6, 9.7, gradient(ctx, -8, -10, 3, 10,
      [[0, palette[0]], [.52, palette[1]], [1, palette[2]]]));
    var lobes = [[-12,-2,5.8,5.8],[-10,-6,5.4,4.8],[-3,-7,6.4,4.9],
      [5,-7,6,4.9],[11,-4,5.1,5.1],[12,2,4.5,5.5],
      [6,6,6.1,4.2],[-2,6.3,6,4],[-9,5,5.6,4.7],[-14,2,3.8,4.3]];
    lobes.forEach(function (lobe, i) {
      ellipse(ctx, lobe[0], lobe[1], lobe[2], lobe[3],
        gradient(ctx, lobe[0]-2, lobe[1]-lobe[3], lobe[0]+2, lobe[1]+lobe[3],
          [[0, palette[i < 5 ? 0 : 1]], [.5, palette[1]], [1, palette[2]]]));
    });
    // Light curl marks follow the fleece's volume; they are deliberately
    // subtle so it doesn't read as spotted wool at small screen sizes.
    for (var i = 0; i < 33; i++) {
      var x = (noise(6100 + index * 190 + i * 3) - .5) * 28;
      var y = (noise(6101 + index * 190 + i * 3) - .5) * 16;
      if ((x / 14.8) ** 2 + (y / 9) ** 2 > .91) continue;
      var r = .8 + noise(i + 9930) * 1.15;
      ctx.beginPath(); ctx.arc(x, y, r, Math.PI * .12, Math.PI * 1.25);
      ctx.strokeStyle = i % 2 ? 'rgba(133,115,90,.22)' : 'rgba(255,254,239,.60)';
      ctx.lineWidth = .68; ctx.stroke();
    }
    woolSprites[index] = canvas;
    return canvas;
  }

  function sheepLeg(ctx, x, y, phase, walking, resting, far) {
    var step = Math.sin(phase) * walking;
    var raise = Math.max(0, Math.cos(phase)) * walking * 2.6;
    var hoofX = x + step * 4.3 + resting * (x > 0 ? -4 : 4);
    var hoofY = 1.8 - raise - resting * 1.6;
    var kneeX = x + step * 1.8 + resting * (x > 0 ? 2.3 : -2.3);
    var kneeY = y + (hoofY - y) * (.56 - resting * .15);
    var color = far ? '#6e6a58' : '#494b3e';
    stroke(ctx, [[x,y],[kneeX,kneeY],[hoofX,hoofY]], color, far ? 2.1 : 2.6);
    ellipse(ctx, hoofX+.3, hoofY, 1.6, .9, far ? '#44463c' : '#30372e');
    if (!far) stroke(ctx, [[x-.58,y],[kneeX-.58,kneeY]], 'rgba(202,190,149,.28)', .65);
  }

  function sheepHead(ctx, animal, bodyY) {
    var drop = animal.graze;
    var chew = drop * Math.sin(animal.age * 7.4 + animal.id) * .32;
    var neckX = 10.5, neckY = bodyY - 1.7;
    var headX = 14 + drop * 3.0;
    var headY = bodyY - 3 + drop * (8.7 - animal.rest * 2) + chew;
    // Coat tapers to a short dark neck. The head nods towards the ground
    // while grazing and rises smoothly before a walk.
    stroke(ctx, [[neckX,neckY],[12.5,bodyY+.3*drop],[headX,headY]], '#736c59', 5.1);
    stroke(ctx, [[neckX-.45,neckY-1],[headX-.6,headY-.9]], 'rgba(231,218,189,.58)', 1.3);
    ctx.save(); ctx.translate(headX, headY); ctx.rotate(.11 + drop * .42);
    var twitch = Math.pow(Math.max(0, Math.sin(animal.age * 2.5 + animal.id * 2.1)), 10) * .42;
    ctx.save(); ctx.translate(-1.5,-2.4); ctx.rotate(-.44 + twitch);
    ellipse(ctx, -2.1, -.5, 3.2, 1.35, '#535346');
    ellipse(ctx, -2.4, -.5, 1.8, .55, '#948579');
    ctx.restore();
    ellipse(ctx, .7, .2, 5.3, 3.75, '#555548');
    ellipse(ctx, .15, -1.35, 3.65, 1.95, '#787363');
    ellipse(ctx, 4.45, 1.0, 2.8, 2.5 + Math.max(0,chew), '#3c443a');
    ellipse(ctx, 5.8, 1.1, .9, .55, '#252e27');
    ellipse(ctx, 2.0, -1.15, .93, .81, '#272d26');
    ellipse(ctx, 1.8, -1.43, .29, .29, '#faf0d5');
    ctx.save(); ctx.translate(-1.5,-.8); ctx.rotate(.54 - twitch * .65);
    ellipse(ctx, -2.0, 0, 2.9, 1.25, '#42483e');
    ellipse(ctx, -2.1, 0, 1.7, .51, '#a38b80');
    ctx.restore(); ctx.restore();
  }

  function drawSheep(animal, farmer, number, baseScale) {
    var p = sheepPoint(animal);
    var scale = baseScale * animal.size * (.84 + .23 * animal.y);
    var gait = animal.walk;
    var bob = Math.sin(animal.phase * 2) * gait * .55;
    var breathing = Math.sin(animal.age * 1.75 + animal.id) * .22;
    var bodyY = -10.6 + animal.rest * 5.7 + bob + breathing;
    var shortened = .82 + .18 * Math.abs(Math.cos(animal.heading));
    pctx.save(); pctx.translate(p.x, p.y); pctx.scale(scale, scale);
    var sun=sunProjection();
    ellipse(pctx,sun.x*14,sun.y*7, (14+Math.abs(sun.x)*8)*shortened,4.2,
      'rgba(40,55,35,'+(sun.alpha*.92)+')');
    ellipse(pctx, .8, 1, 11.2 * shortened, 2.5, 'rgba(39,50,30,.15)');
    pctx.scale(animal.facing * shortened, 1);
    pctx.lineCap = 'round'; pctx.lineJoin = 'round';
    // Four legs are phased diagonally, with far legs deliberately darker.
    sheepLeg(pctx,-8.8,bodyY+3.7,animal.phase+Math.PI,gait,animal.rest,true);
    sheepLeg(pctx,7.8,bodyY+3.7,animal.phase,gait,animal.rest,true);
    sheepLeg(pctx,-8.1,bodyY+5.2,animal.phase,gait,animal.rest,false);
    sheepLeg(pctx,8.5,bodyY+5.2,animal.phase+Math.PI,gait,animal.rest,false);
    var wag = Math.sin(animal.age * 3.9 + animal.id) * .22;
    pctx.save(); pctx.translate(-14,bodyY-1.4); pctx.rotate(-.45 + wag);
    ellipse(pctx,-2,1,3.6,2.05,WOOL[animal.wool][1]); pctx.restore();
    pctx.drawImage(woolSprite(animal.wool), -20, bodyY - 14, 40, 28);
    sheepHead(pctx,animal,bodyY);
    pctx.restore();
    // Badges sit above the coat so fleece, ears and grazing poses remain
    // legible. They are painted after the fencing and never mirror.
    return { x:p.x, y:p.y+(bodyY-11.6)*scale, radius:Math.max(5.5,6.0*scale), farmer:farmer, number:number };
  }

  function drawBadge(badge) {
    ellipse(pctx,badge.x+.4,badge.y+.7,badge.radius+1.0,badge.radius+1.0,'rgba(40,46,31,.32)');
    ellipse(pctx,badge.x,badge.y,badge.radius+.65,badge.radius+.65,'#f4ecd6');
    ellipse(pctx,badge.x,badge.y,badge.radius,badge.radius,COLORS[badge.farmer]);
    pctx.fillStyle='#fff'; pctx.textAlign='center'; pctx.textBaseline='middle';
    pctx.font='800 '+Math.max(9,Math.round(badge.radius*1.55))+'px Inter, sans-serif';
    pctx.fillText(badge.number,badge.x,badge.y+.4);
  }

  function drawPasture(dt) {
    var w = pastureDims.width, h = pastureDims.height;
    if (!w || !h || !sceneBack.width) return;
    var animals = [];
    FARMERS.forEach(function (f, index) {
      sheep[f].forEach(function (animal) { animals.push({ animal:animal, farmer:f, number:index+1 }); });
    });
    var scale = animalScale(animals.length);
    if (!motionPaused && dt > 0) {
      var step = Math.min(.05,dt);
      atmosphereTime += step;
      if (!collapsed) {
        moveFlock(animals, step, scale);
        villageTime += step;
      }
    }
    pctx.clearRect(0,0,w,h);
    pctx.drawImage(sceneSky,0,0,w,h);
    drawClouds(w,h,atmosphereTime);
    drawDistantBirds(w,h,atmosphereTime);
    pctx.drawImage(sceneBack,0,0,w,h);
    drawVillageMotion(villageTime);
    pctx.drawImage(sceneRearFence,0,0,w,h);
    animals.sort(function (a,b) { return a.animal.y-b.animal.y; });
    var badges = animals.map(function (entry) { return drawSheep(entry.animal,entry.farmer,entry.number,scale); });
    pctx.drawImage(sceneFront,0,0,w,h);
    drawVergeBreeze(atmosphereTime);
    pctx.drawImage(sceneLight,0,0,w,h);
    drawWeather(w,h,atmosphereTime);
    // Keep the ownership markers above atmospheric effects.
    village.forEach(function(farm){farmMarker(pctx,farm);});
    badges.forEach(drawBadge);
  }

  function drawGraph() {
    var w = graphDims.width, h = graphDims.height;
    if (!w || !h) return;
    var colors = SimKit.theme.colors();
    gctx.clearRect(0, 0, w, h);
    gctx.fillStyle = colors.bg; gctx.fillRect(0, 0, w, h);
    // Choose chart inks against the rendered theme surface, including custom themes.
    var surface = gctx.getImageData(0, 0, 1, 1).data;
    var dark = surface[0] * 0.2126 + surface[1] * 0.7152 + surface[2] * 0.0722 < 140;
    var inks = dark ? ['#ff8b9c', '#f6b671', '#73d4e4', '#c8a0ef', '#e2d174'] : FARMERS.map(function (f) { return COLORS[f]; });
    var healthInk = dark ? '#a7d387' : '#568e42';
    var left = 48, right = w - 18, plotWidth = right - left;
    var seasons = Math.max(10, history.length - 1);
    var maxWealth = 100;
    history.forEach(function (point) {
      FARMERS.forEach(function (f) { maxWealth = Math.max(maxWealth, point.wealth[f]); });
    });
    var magnitude = Math.pow(10, Math.floor(Math.log10(maxWealth)));
    maxWealth = Math.ceil(maxWealth / magnitude) * magnitude;
    function xFor(round) { return left + (round / seasons) * plotWidth; }
    function yFor(value, top, max) { return top + 96 - (value / max) * 96; }

    function axes(title, top, max) {
      gctx.fillStyle = colors.text; gctx.textAlign = 'left';
      gctx.font = '600 12px Inter, sans-serif'; gctx.fillText(title, 8, top - 15);
      [0, 0.5, 1].forEach(function (fraction) {
        var y = top + 96 - fraction * 96;
        gctx.globalAlpha = 0.14; gctx.strokeStyle = colors.text; gctx.lineWidth = 1;
        gctx.beginPath(); gctx.moveTo(left, y); gctx.lineTo(right, y); gctx.stroke();
        gctx.globalAlpha = 1; gctx.fillStyle = colors.text; gctx.textAlign = 'right';
        gctx.font = '11px Inter, sans-serif'; gctx.fillText(formatTick(fraction * max), left - 9, y + 4);
      });
      var ticks = w < 500 ? 2 : 5;
      for (var i = 0; i <= ticks; i++) {
        var round = Math.round(seasons * i / ticks);
        var x = xFor(round);
        gctx.textAlign = 'center'; gctx.fillStyle = colors.text;
        gctx.fillText(round, x, top + 113);
      }
      gctx.textAlign = 'right'; gctx.fillText('Season', right, top + 130);
    }

    axes('Pasture health (%)', 32, 100);
    axes('Cumulative income (model units)', 226, maxWealth);
    // Health has a fixed scale, separate from the income scale below it.
    gctx.beginPath(); gctx.moveTo(xFor(0), 128);
    history.forEach(function (point) { gctx.lineTo(xFor(point.round), yFor(point.health, 32, 100)); });
    gctx.lineTo(xFor(history.length - 1), 128); gctx.closePath();
    gctx.fillStyle = '#609a4a'; gctx.globalAlpha = 0.17; gctx.fill(); gctx.globalAlpha = 1;
    gctx.strokeStyle = healthInk; gctx.lineWidth = 2.5; gctx.beginPath();
    history.forEach(function (point, i) { var x = xFor(point.round), y = yFor(point.health, 32, 100); if (i) gctx.lineTo(x, y); else gctx.moveTo(x, y); });
    gctx.stroke();
    var latest = history[history.length - 1];
    ellipse(gctx, xFor(latest.round), yFor(latest.health, 32, 100), 3.5, 3.5, collapsed ? (dark ? '#ff9c8b' : '#b13e37') : healthInk);
    FARMERS.forEach(function (f, index) {
      gctx.strokeStyle = inks[index]; gctx.lineWidth = f === 'f1' ? 2.5 : 1.8;
      gctx.setLineDash(LINE_STYLES[index]); gctx.beginPath();
      history.forEach(function (point, i) { var x = xFor(point.round), y = yFor(point.wealth[f], 226, maxWealth); if (i) gctx.lineTo(x, y); else gctx.moveTo(x, y); });
      gctx.stroke(); gctx.setLineDash([]);
    });
    // The key includes both a farmer number and the line's distinct dash pattern.
    var legendY = 182;
    FARMERS.forEach(function (f, index) {
      var x = left + index * plotWidth / 5;
      gctx.strokeStyle = inks[index]; gctx.lineWidth = 2; gctx.setLineDash(LINE_STYLES[index]);
      gctx.beginPath(); gctx.moveTo(x, legendY); gctx.lineTo(x + 18, legendY); gctx.stroke(); gctx.setLineDash([]);
      gctx.fillStyle = colors.text; gctx.textAlign = 'left'; gctx.font = '11px Inter, sans-serif';
      gctx.fillText(index === 0 && w > 500 ? '1 You' : String(index + 1), x + 23, legendY + 4);
    });
    if (history.length === 1) {
      gctx.textAlign = 'center'; gctx.fillStyle = colors.text; gctx.font = '12px Inter, sans-serif';
      gctx.fillText(w < 450 ? 'Advance a season to begin.' : 'Advance a season to trace the outcome.', left + plotWidth / 2, 88);
    }
    if (collapsed) {
      gctx.fillStyle = colors.text; gctx.textAlign = 'right'; gctx.font = '600 11px Inter, sans-serif';
      gctx.fillText('Collapsed in season ' + latest.round, right, 20);
    }
  }

  function formatTick(value) {
    if (value >= 10000) return (value / 1000).toFixed(0) + 'k';
    if (value >= 1000) return (value / 1000).toFixed(1).replace('.0', '') + 'k';
    return String(Math.round(value));
  }

  function reset() {
    quotaSlider.value = '3';
    initState();
    f1Slider.max = String(cap());
    f1Slider.value = '3';
    el('commons-council').hidden = ruleSelect.value !== 'council';
    el('commons-ending').hidden = true;
    set('commons-rule-note', ruleNotes[ruleSelect.value]);
    set('commons-feedback', 'Balance your earnings against the shared grass supply.');
    updateGame();
    updateHerdDisplays();
    updateHealthMeter();
    resizeAll();
    updateResults();
    atmosphereTime = 0;
    rebuildPasture();
    drawPasture(0);
  }

  ruleSelect.addEventListener('change', reset);
  quotaSlider.addEventListener('input', updateForecast);
  f1Slider.addEventListener('input', updateForecast);
  minusBtn.addEventListener('click', function () { f1Slider.value = String(Math.max(0, Number(f1Slider.value) - 1)); updateForecast(); });
  plusBtn.addEventListener('click', function () { f1Slider.value = String(Math.min(cap(), Number(f1Slider.value) + 1)); updateForecast(); });
  advanceBtn.addEventListener('click', advance);
  resetBtn.addEventListener('click', reset);
  el('commons-replay').addEventListener('click', function () { reset(); advanceBtn.focus(); });
  el('newTrialBtn').addEventListener('click', function () { seed = 1000 + (seed - 1000 + 1 + Math.floor(Math.random() * 8999)) % 9000; reset(); });

  initState();
  pastureView = SimKit.canvas2d(pastureCanvas, { onResize: function (ctx, w, h) { pastureDims = { width: w, height: h }; rebuildPasture(); drawPasture(0); } });
  graphView = SimKit.canvas2d(graphCanvas, { height: 376, onResize: function (ctx, w, h) { graphDims = { width: w, height: h }; drawGraph(); } });
  resizeAll();
  reset();
  renderComparisons();
  SimKit.theme.onChange(drawGraph);
  function updateMotion() {
    motionBtn.setAttribute('aria-pressed', String(motionPaused));
    motionBtn.textContent = motionPaused ? 'Animate scene' : 'Pause scene';
    if (animation) { if (motionPaused) animation.pause(); else animation.resume(); }
    drawPasture(0);
  }
  motionBtn.addEventListener('click', function () { motionPaused = !motionPaused; updateMotion(); });
  motionPreference.addEventListener('change', function (event) { motionPaused = event.matches; updateMotion(); });
  animation = SimKit.loop(drawPasture, { el: pastureCanvas, maxDt: 0.05 });
  updateMotion();
}());
