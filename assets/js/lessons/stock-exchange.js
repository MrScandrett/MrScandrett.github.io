(function () {
  'use strict';

  const core = window.StockExchangeCore;
  if (!core || typeof SimKit === 'undefined') return;

  const {
    SCENARIOS,
    QUIZ_QUESTIONS,
    TICKERS,
    HOURS,
    DAYS,
    MAX_CANDLES,
    WEEK_TOTAL_TICKS,
    getRankForXp,
    buildState,
    computeIndexValue,
    computeDiversification,
    recordPortfolioSnapshot,
    applyTrade,
    queueLimitOrder,
    cancelLimitOrderById,
    evaluateLimitOrders,
    computePortfolioTotals,
    pickNextNewsEvent,
    classifyImpact,
    evaluateMissions,
    buildWeekReport
  } = core;

  const STORAGE_KEY = 'classroomos_sx_progress_v1';

  function loadProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { xp: 0, badges: {}, quizDone: {} };
      const parsed = JSON.parse(raw);
      return {
        xp: Math.max(0, Number(parsed.xp) || 0),
        badges: parsed.badges && typeof parsed.badges === 'object' ? parsed.badges : {},
        quizDone: parsed.quizDone && typeof parsed.quizDone === 'object' ? parsed.quizDone : {}
      };
    } catch (_) {
      return { xp: 0, badges: {}, quizDone: {} };
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch (_) {}
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const progress = loadProgress();
  let state = buildState('sandbox');
  let chartView = 'candles';
  let wasRunningBeforeAlert = false;
  let newsFeedEntries = [];
  let lastResolvedAlert = null;
  let hoverIndex = -1;
  let toastTimer = null;

  /* ── Toast & XP ───────────────────────────────────────── */
  function showToast(msg) {
    const el = document.getElementById('sx-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3200);
  }

  function awardXp(amount, label) {
    if (!amount) return;
    const prevRank = getRankForXp(progress.xp);
    progress.xp += amount;
    saveProgress();
    const nextRank = getRankForXp(progress.xp);
    renderRank();
    if (nextRank.level > prevRank.level) {
      showToast('🎉 Level Up! Lv ' + nextRank.level + ' ' + nextRank.name + ' (+' + amount + ' XP)');
    } else if (label) {
      showToast(label + ' (+' + amount + ' XP)');
    }
  }

  function renderRank() {
    const r = getRankForXp(progress.xp);
    const lvEl = document.getElementById('sx-rank-lv');
    const nameEl = document.getElementById('sx-rank-name');
    const fillEl = document.getElementById('sx-xp-fill');
    const numEl = document.getElementById('sx-xp-num');
    if (lvEl) lvEl.textContent = 'LVL ' + r.level;
    if (nameEl) nameEl.textContent = r.name;
    if (fillEl) fillEl.style.width = r.progressPct + '%';
    if (numEl) numEl.textContent = r.xp + ' XP';
  }

  /* ── Playback & Clock ─────────────────────────────────── */
  function setMarketBadge(text, cls) {
    const badge = document.getElementById('sx-market-badge');
    if (!badge) return;
    badge.textContent = text;
    badge.className = 'sx-market-badge ' + cls;
  }

  function setToggleUi(isOpen) {
    const btn = document.getElementById('sx-toggle-btn');
    if (!btn) return;
    if (isOpen) {
      btn.textContent = '⏸ Pause';
      btn.className = 'sx-btn amber';
      setMarketBadge('Market Open', 'open');
    } else {
      btn.textContent = state.tickCount > 0 ? '▶ Resume' : '▶ Open Market';
      btn.className = 'sx-btn primary';
      if (state.pendingAlert) {
        setMarketBadge('Alert Paused', 'paused-alert');
      } else if (state.weekCompleted && !state.continueAfterBell) {
        setMarketBadge('Closing Bell', 'closed');
      } else {
        setMarketBadge(state.tickCount > 0 ? 'Market Paused' : 'Market Closed', 'closed');
      }
    }
  }

  function scheduleInterval() {
    clearInterval(state.tickInterval);
    state.tickInterval = null;
    if (!state.running || state.pendingAlert || document.hidden) return;
    const ms = { 1: 2000, 2: 1000, 4: 500 }[state.speed] || 2000;
    state.tickInterval = setInterval(tick, ms);
  }

  function toggleMarket() {
    if (state.pendingAlert) {
      showToast('Answer the Breaking Alert prediction first (or click Skip).');
      activateSideTab('news');
      return;
    }
    if (state.weekCompleted && !state.continueAfterBell) {
      openReportModal();
      return;
    }
    if (state.running) {
      state.running = false;
      clearInterval(state.tickInterval);
      state.tickInterval = null;
      setToggleUi(false);
    } else {
      state.running = true;
      setToggleUi(true);
      scheduleInterval();
    }
  }

  function setSpeed(s, btn) {
    state.speed = s;
    document.querySelectorAll('.sx-speed-btn').forEach(function (b) { b.classList.remove('active'); });
    if (btn) btn.classList.add('active');
    if (state.running) scheduleInterval();
  }

  function stepOneHour() {
    if (state.pendingAlert) {
      showToast('Predict the Breaking Alert before stepping forward.');
      activateSideTab('news');
      return;
    }
    if (state.weekCompleted && !state.continueAfterBell) {
      openReportModal();
      return;
    }
    if (state.running) {
      state.running = false;
      clearInterval(state.tickInterval);
      state.tickInterval = null;
      setToggleUi(false);
    }
    runSingleTick();
  }

  function switchScenario(scenarioId) {
    if (!SCENARIOS[scenarioId]) return;
    resetSimulation(scenarioId);
  }

  function resetSimulation(scenarioIdOverride) {
    const nextScenario = scenarioIdOverride || state.scenarioId || 'sandbox';
    const keepAlertMode = state ? state.alertMode : true;
    clearInterval(state.tickInterval);
    state = buildState(nextScenario);
    state.alertMode = keepAlertMode;
    wasRunningBeforeAlert = false;
    lastResolvedAlert = null;
    hoverIndex = -1;
    newsFeedEntries = [];

    document.querySelectorAll('.sx-scenario-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.scenario === nextScenario);
    });
    const sc = SCENARIOS[nextScenario];
    const hintEl = document.getElementById('sx-scenario-hint');
    if (hintEl && sc) {
      hintEl.innerHTML = '<strong>' + esc(sc.label) + ':</strong> ' + esc(sc.goalHint);
    }
    document.querySelectorAll('.sx-speed-btn').forEach(function (b, i) { b.classList.toggle('active', i === 0); });
    const alertToggle = document.getElementById('sx-alert-mode-toggle');
    if (alertToggle) alertToggle.checked = state.alertMode;

    closeReportModal();
    setToggleUi(false);
    renderAlertSlot();
    renderNewsList();
    renderAll();
    selectTicker(state.selected);
  }

  /* ── Tick Engine ──────────────────────────────────────── */
  function tick() {
    if (document.hidden || !state.running || state.pendingAlert) return;
    runSingleTick();
  }

  function runSingleTick() {
    state.hour++;
    if (state.hour >= HOURS.length) {
      state.hour = 0;
      state.day++;
      if (state.day >= DAYS.length) {
        state.day = 0;
      }
    }

    Object.keys(state.sectorSentiment).forEach(function (key) {
      state.sectorSentiment[key] += (1 - state.sectorSentiment[key]) * 0.08;
    });

    TICKERS.forEach(function (t) {
      const c = state.companies[t];
      const sentiment = state.sectorSentiment[c.sectorKey] || 1;
      const open = c.price;
      const drift = (c.start - c.price) * 0.005;
      const noise = (Math.random() - 0.5) * c.price * c.vol * sentiment;
      const close = Math.max(1, c.price + drift + noise);
      const wickSwing = close * c.vol * (0.6 + Math.abs(sentiment - 1) * 1.6);
      const high = Math.max(open, close) + wickSwing * Math.random();
      const low = Math.max(1, Math.min(open, close) - wickSwing * Math.random());
      c.price = close;
      c.currentCandle = { o: open, h: high, l: low, c: close };
      c.ohlcHistory.push(Object.assign({}, c.currentCandle));
      if (c.ohlcHistory.length > MAX_CANDLES) {
        c.ohlcHistory.shift();
        if (c.markers && c.markers.length) {
          c.markers = c.markers
            .map(function (m) { return Object.assign({}, m, { candleIdx: m.candleIdx - 1 }); })
            .filter(function (m) { return m.candleIdx >= 0; });
        }
      }
      c.sparkHistory.push(close);
      if (c.sparkHistory.length > 90) c.sparkHistory.shift();
    });

    state.tickCount++;
    state.nextNewsIn--;

    const nextEvent = pickNextNewsEvent(state);
    if (nextEvent) {
      if (!nextEvent.scripted) {
        state.nextNewsIn = 3 + Math.floor(Math.random() * 3);
      } else {
        state.nextNewsIn = Math.max(state.nextNewsIn, 3);
      }
      handleNewsEvent(nextEvent);
    }

    checkLimitOrders();
    recordPortfolioSnapshot(state);
    checkMissions();

    // Closing Bell check (end of Day 5 Friday 4pm = 39 ticks)
    if (!state.weekCompleted && state.tickCount >= WEEK_TOTAL_TICKS) {
      state.weekCompleted = true;
      state.running = false;
      clearInterval(state.tickInterval);
      state.tickInterval = null;
      if (state.pendingAlert) {
        // Resolve pending alert silently at the bell
        const ev = state.pendingAlert.event;
        const imp = state.pendingAlert.impact;
        state.pendingAlert = null;
        applyNewsImpact(ev, imp);
      }
      checkMissions();
      setToggleUi(false);
      renderAll();
      openReportModal();
      return;
    }

    renderAll();
  }

  function handleNewsEvent(event) {
    const jitter = event.dir === 'flat' ? 0 : (Math.random() - 0.5) * 0.016;
    const impact = event.i + jitter;
    const dir = event.dir || classifyImpact(impact);

    if (state.alertMode && !state.weekCompleted) {
      wasRunningBeforeAlert = state.running;
      state.running = false;
      clearInterval(state.tickInterval);
      state.tickInterval = null;
      state.pendingAlert = { event: event, impact: impact, dir: dir };
      lastResolvedAlert = null;
      setToggleUi(false);
      const dot = document.getElementById('sx-alert-dot');
      if (dot) dot.style.display = 'inline-block';
      activateSideTab('news');
      renderAlertSlot();
      showToast('⚡ Breaking Alert! Predict how the market will react.');
      return;
    }

    applyNewsImpact(event, impact);
  }

  function resolvePendingAlert(prediction) {
    if (!state.pendingAlert) return;
    const pending = state.pendingAlert;
    state.pendingAlert = null;
    const dot = document.getElementById('sx-alert-dot');
    if (dot) dot.style.display = 'none';

    applyNewsImpact(pending.event, pending.impact);

    if (prediction !== 'skip') {
      state.alertsAnswered++;
      const actualDir = pending.dir;
      const isRight = prediction === actualDir;
      if (isRight) {
        state.alertsCorrect++;
        state.alertStreak++;
        if (state.alertStreak > state.bestAlertStreak) state.bestAlertStreak = state.alertStreak;
        const bonus = state.alertStreak >= 3 ? 15 : 0;
        awardXp(25 + bonus, state.alertStreak >= 3 ? 'Streak ×' + state.alertStreak + '!' : 'Sharp forecast!');
      } else {
        state.alertStreak = 0;
      }

      lastResolvedAlert = {
        headline: pending.event.h,
        ticker: pending.event.t || 'ALL',
        prediction: prediction,
        actualDir: actualDir,
        impactPct: (pending.impact * 100).toFixed(1),
        why: pending.event.w,
        correct: isRight
      };
      checkMissions();
    } else {
      lastResolvedAlert = null;
    }

    renderAlertSlot();
    checkLimitOrders();
    renderAll();

    if (wasRunningBeforeAlert && !state.weekCompleted) {
      wasRunningBeforeAlert = false;
      state.running = true;
      setToggleUi(true);
      scheduleInterval();
    }
  }

  function applyNewsImpact(event, impact) {
    if (event.t) {
      const c = state.companies[event.t];
      c.price = Math.max(1, c.price * (1 + impact));
      c.currentCandle.h = Math.max(c.currentCandle.h, c.price);
      c.currentCandle.l = Math.min(c.currentCandle.l, c.price);
      c.currentCandle.c = c.price;
      syncLatestCandle(event.t);
      const sectorBoost = 1 + impact * 0.35;
      state.sectorSentiment[c.sectorKey] = Math.max(0.72, Math.min(1.4, state.sectorSentiment[c.sectorKey] * sectorBoost));
      state.lastEventWasNegative[event.t] = impact < -0.025;
      pushNewsMarker(event.t, event, impact);
      flashCard(event.t, impact >= 0);
    } else {
      TICKERS.forEach(function (t) {
        const c = state.companies[t];
        c.price = Math.max(1, c.price * (1 + impact));
        c.currentCandle.h = Math.max(c.currentCandle.h, c.price);
        c.currentCandle.l = Math.min(c.currentCandle.l, c.price);
        c.currentCandle.c = c.price;
        syncLatestCandle(t);
        state.lastEventWasNegative[t] = impact < -0.025;
        pushNewsMarker(t, event, impact);
        flashCard(t, impact >= 0);
      });
      Object.keys(state.sectorSentiment).forEach(function (key) {
        state.sectorSentiment[key] = Math.max(0.72, Math.min(1.4, state.sectorSentiment[key] * (1 + impact * 0.22)));
      });
    }
    addNewsItem(event, impact);
  }

  function pushNewsMarker(ticker, event, impact) {
    const c = state.companies[ticker];
    if (!c) return;
    c.markers = c.markers || [];
    const sign = impact >= 0 ? '+' : '';
    c.markers.push({
      tick: state.tickCount,
      candleIdx: c.ohlcHistory.length - 1,
      price: c.price,
      type: 'news',
      impact: impact,
      label: 'N',
      detail: '[' + (event.tag || 'News') + ' ' + sign + (impact * 100).toFixed(1) + '%] ' + event.h
    });
    if (c.markers.length > 30) c.markers.shift();
  }

  function flashCard(ticker, isUp) {
    const card = document.getElementById('sx-card-' + ticker);
    if (!card) return;
    card.classList.remove('sx-flash-green', 'sx-flash-red');
    void card.offsetWidth;
    card.classList.add(isUp ? 'sx-flash-green' : 'sx-flash-red');
    setTimeout(function () { card.classList.remove('sx-flash-green', 'sx-flash-red'); }, 700);
  }

  function addNewsItem(event, impact) {
    const dir = event.dir || classifyImpact(impact);
    const timeStr = 'D' + (state.day + 1) + ' ' + (HOURS[state.hour] || '9:00am');
    newsFeedEntries.unshift({
      time: timeStr,
      ticker: event.t || 'ALL',
      tag: event.tag || 'News',
      dir: dir,
      impactPct: (impact * 100).toFixed(1),
      impact: impact,
      headline: event.h,
      why: event.w
    });
    if (newsFeedEntries.length > 24) newsFeedEntries.pop();
    renderNewsList();
  }

  function renderNewsList() {
    const list = document.getElementById('sx-news-list');
    if (!list) return;
    if (!newsFeedEntries.length) {
      list.innerHTML =
        '<div class="sx-news-item flat">' +
          '<div class="sx-news-meta">READY <span class="sx-news-tag">Briefing</span></div>' +
          '<div class="sx-news-headline">Press <strong>Open Market</strong> (or <strong>+1 Hr</strong>) to start the trading week.</div>' +
          '<div class="sx-news-why">Tip: Pick a company card above, buy shares across 3+ sectors, and watch Breaking Alerts test your instincts.</div>' +
        '</div>';
      return;
    }
    list.innerHTML = newsFeedEntries.map(function (item) {
      const sign = item.impact >= 0 ? '+' : '';
      const cls = item.dir === 'up' ? 'sx-up' : item.dir === 'down' ? 'sx-down' : 'sx-flat';
      return (
        '<div class="sx-news-item ' + esc(item.dir) + '">' +
          '<div class="sx-news-meta">' +
            '<span>' + esc(item.time) + '</span>' +
            '<strong class="' + cls + '">' + esc(item.ticker) + ' ' + sign + esc(item.impactPct) + '%</strong>' +
            '<span class="sx-news-tag">' + esc(item.tag) + '</span>' +
          '</div>' +
          '<div class="sx-news-headline">' + esc(item.headline) + '</div>' +
          '<div class="sx-news-why">' + esc(item.why) + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderAlertSlot() {
    const slot = document.getElementById('sx-alert-slot');
    if (!slot) return;
    if (state.pendingAlert) {
      const ev = state.pendingAlert.event;
      const target = ev.t || 'ALL SECTORS';
      slot.innerHTML =
        '<div class="sx-alert-card" role="region" aria-label="Breaking news forecast">' +
          '<div class="sx-alert-kicker">' +
            '<span>⚡ Breaking Alert · ' + esc(target) + '</span>' +
            '<button type="button" class="sx-chip-btn" id="sx-alert-skip" style="background:transparent;border-color:var(--sx-border);color:var(--sx-muted);">Skip</button>' +
          '</div>' +
          '<div class="sx-alert-headline">' + esc(ev.h) + '</div>' +
          '<div class="sx-alert-actions">' +
            '<button type="button" class="sx-pred-btn up" data-predict="up">↑ Rise</button>' +
            '<button type="button" class="sx-pred-btn" data-predict="flat">↔ Flat</button>' +
            '<button type="button" class="sx-pred-btn down" data-predict="down">↓ Drop</button>' +
          '</div>' +
        '</div>';
      slot.querySelectorAll('[data-predict]').forEach(function (btn) {
        btn.addEventListener('click', function () { resolvePendingAlert(btn.dataset.predict); });
      });
      const skipBtn = document.getElementById('sx-alert-skip');
      if (skipBtn) skipBtn.addEventListener('click', function () { resolvePendingAlert('skip'); });
      return;
    }

    if (lastResolvedAlert) {
      const r = lastResolvedAlert;
      const labelMap = { up: '↑ Rise', flat: '↔ Flat', down: '↓ Drop' };
      const sign = Number(r.impactPct) >= 0 ? '+' : '';
      slot.innerHTML =
        '<div class="sx-alert-card resolved">' +
          '<div class="sx-alert-kicker">' +
            '<span>' + (r.correct ? '✅ Forecast Spot-On!' : '💡 Market Lesson') + ' · ' + esc(r.ticker) + ' ' + sign + esc(r.impactPct) + '%</span>' +
            '<button type="button" class="sx-chip-btn" id="sx-alert-dismiss" style="background:transparent;border-color:var(--sx-border);color:var(--sx-muted);">Hide</button>' +
          '</div>' +
          '<div class="sx-alert-result">' +
            'You picked <strong>' + esc(labelMap[r.prediction] || r.prediction) + '</strong>; market moved <strong>' + esc(labelMap[r.actualDir] || r.actualDir) + '</strong>. ' +
            esc(r.why) +
          '</div>' +
        '</div>';
      const dismiss = document.getElementById('sx-alert-dismiss');
      if (dismiss) dismiss.addEventListener('click', function () { lastResolvedAlert = null; renderAlertSlot(); });
      return;
    }

    slot.innerHTML = '';
  }

  /* ── Missions ─────────────────────────────────────────── */
  function checkMissions() {
    const res = evaluateMissions(state);
    res.newlyCompleted.forEach(function (m) {
      awardXp(m.xp, m.icon + ' Quest Complete: ' + m.title);
    });
    renderMissions(res);
  }

  function renderMissions(cached) {
    const res = cached || evaluateMissions(state);
    const badge = document.getElementById('sx-mission-badge');
    if (badge) badge.textContent = res.doneCount + '/' + res.totalCount;
    const list = document.getElementById('sx-mission-list');
    if (!list) return;
    list.innerHTML = res.all.map(function (m) {
      return (
        '<div class="sx-mission-item' + (m.done ? ' done' : '') + '">' +
          '<div class="sx-mission-icon">' + (m.done ? '✅' : m.icon) + '</div>' +
          '<div class="sx-mission-body">' +
            '<div class="sx-mission-title"><span>' + esc(m.title) + '</span><span class="sx-mission-xp">+' + m.xp + ' XP</span></div>' +
            '<div class="sx-mission-desc">' + esc(m.desc) + '</div>' +
            '<div class="sx-mission-prog">' + (m.done ? 'Completed' : 'Progress: ' + esc(m.progress)) + '</div>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  /* ── Trades & Limit Orders ────────────────────────────── */
  function executeTrade(action, ticker, sharesOverride, priceOverride) {
    const targetTicker = ticker || state.selected;
    const inputEl = document.getElementById('sx-shares-input');
    const shares = sharesOverride == null
      ? (parseInt(inputEl.value, 10) || 0)
      : sharesOverride;
    const res = applyTrade(state, action, targetTicker, shares, priceOverride);
    showMsg(res.message, res.ok ? 'ok' : 'err');
    if (res.ok) {
      checkMissions();
      renderAll();
    }
  }

  function applyQuickQty(preset) {
    const c = state.companies[state.selected];
    const inputEl = document.getElementById('sx-shares-input');
    if (!c || !inputEl) return;
    if (preset === '1' || preset === '5' || preset === '10') {
      inputEl.value = preset;
    } else if (preset === 'pct25') {
      const qty = Math.max(1, Math.floor((state.cash * 0.25) / c.price));
      inputEl.value = String(qty);
    } else if (preset === 'max') {
      const qty = Math.max(1, Math.floor(state.cash / c.price));
      inputEl.value = String(qty);
    } else if (preset === 'all') {
      if (c.holdings > 0) {
        inputEl.value = String(c.holdings);
        executeTrade('sell', state.selected, c.holdings);
        return;
      } else {
        showMsg('You own 0 shares of ' + state.selected + '.', 'err');
        return;
      }
    }
    updateTradeCost();
  }

  function showMsg(txt, type) {
    const el = document.getElementById('sx-trade-msg');
    if (!el) return;
    el.textContent = txt;
    el.className = 'sx-trade-msg ' + type;
    clearTimeout(el._t);
    el._t = setTimeout(function () {
      el.textContent = '';
      el.className = 'sx-trade-msg';
    }, 4500);
  }

  function updateTradeCost() {
    const inputEl = document.getElementById('sx-shares-input');
    const costEl = document.getElementById('sx-trade-cost');
    if (!inputEl || !costEl) return;
    const shares = parseInt(inputEl.value, 10) || 0;
    const c = state.companies[state.selected];
    const cost = shares * c.price;
    const totalVal = computePortfolioTotals(state).totalValue || 10000;
    const pct = ((cost / totalVal) * 100).toFixed(1);
    costEl.textContent = 'est. $' + cost.toFixed(2) + ' (' + pct + '% of port.)';
  }

  function syncLatestCandle(ticker) {
    const c = state.companies[ticker];
    if (c.ohlcHistory.length) {
      c.ohlcHistory[c.ohlcHistory.length - 1] = Object.assign({}, c.currentCandle);
    }
    if (c.sparkHistory.length) {
      c.sparkHistory[c.sparkHistory.length - 1] = c.price;
    }
  }

  function showLimitMsg(txt, type) {
    const el = document.getElementById('sx-limit-msg');
    if (!el) return;
    el.textContent = txt;
    el.className = 'sx-limit-msg ' + type;
    clearTimeout(el._t);
    el._t = setTimeout(function () {
      el.textContent = '';
      el.className = 'sx-limit-msg';
    }, 4000);
  }

  function placeLimitOrder() {
    const res = queueLimitOrder(state, {
      ticker: state.selected,
      type: document.getElementById('sx-limit-type').value,
      price: parseFloat(document.getElementById('sx-limit-price').value),
      shares: parseInt(document.getElementById('sx-limit-shares').value, 10) || 0
    });
    showLimitMsg(res.message, res.ok ? 'ok' : 'err');
    if (res.ok) {
      checkMissions();
      renderLimitOrders();
      drawChart(state.selected);
    }
  }

  function applyLimitPreset(kind) {
    const c = state.companies[state.selected];
    if (!c) return;
    const typeEl = document.getElementById('sx-limit-type');
    const priceEl = document.getElementById('sx-limit-price');
    if (kind === 'dip') {
      typeEl.value = 'buy';
      priceEl.value = (c.price * 0.97).toFixed(2);
    } else if (kind === 'target') {
      typeEl.value = 'sell';
      priceEl.value = (c.price * 1.05).toFixed(2);
    }
  }

  function cancelLimitOrder(id) {
    cancelLimitOrderById(state, id);
    renderLimitOrders();
    drawChart(state.selected);
  }

  function checkLimitOrders() {
    const res = evaluateLimitOrders(state);
    res.expired.forEach(function (item) { showLimitMsg(item.reason, 'err'); });
    res.executed.forEach(function (item) {
      showToast('⏱️ Limit filled: ' + item.order.type.toUpperCase() + ' ' + item.order.shares + ' ' + item.order.ticker + ' @ $' + item.executionPrice.toFixed(2));
      addNewsItem({
        h: 'Limit order filled: ' + item.order.type.toUpperCase() + ' ' + item.order.shares + ' ' + item.order.ticker + ' @ $' + item.executionPrice.toFixed(2),
        t: item.order.ticker,
        tag: 'Order',
        dir: 'flat',
        w: 'Automated target orders execute without requiring you to stare at every tick.'
      }, 0);
    });
    renderLimitOrders();
  }

  function renderLimitOrders() {
    const countEl = document.getElementById('sx-limit-count');
    if (countEl) countEl.textContent = String(state.limitOrders.length);
    const list = document.getElementById('sx-limit-list');
    if (!list) return;
    const orders = state.limitOrders.filter(function (order) { return order.ticker === state.selected; });
    if (!orders.length) {
      list.innerHTML = '<div class="sx-limit-empty">No queued orders for ' + esc(state.selected) + '.</div>';
      return;
    }
    list.innerHTML = orders.map(function (order) {
      return (
        '<div class="sx-limit-item">' +
          '<div>' +
            '<strong>' + esc(order.type.toUpperCase()) + '</strong> ' +
            '<span>' + order.shares + ' ' + esc(order.ticker) + ' @ $' + order.price.toFixed(2) + '</span>' +
          '</div>' +
          '<button type="button" class="sx-chip-btn" data-cancel-limit="' + order.id + '">Cancel</button>' +
        '</div>'
      );
    }).join('');
  }

  function renderTradeLog() {
    const countEl = document.getElementById('sx-log-count');
    if (countEl) countEl.textContent = String(state.tradeHistory.length);
    const list = document.getElementById('sx-log-list');
    if (!list) return;
    if (!state.tradeHistory.length) {
      list.innerHTML = '<div class="sx-limit-empty">Your executed buys and sells will appear here with realized gain/loss.</div>';
      return;
    }
    list.innerHTML = state.tradeHistory.slice(0, 20).map(function (t) {
      const cls = t.action === 'buy' ? 'sx-up' : (t.realizedPnl >= 0 ? 'sx-up' : 'sx-down');
      const pnlStr = t.realizedPnl == null
        ? '—'
        : ((t.realizedPnl >= 0 ? '+$' : '-$') + Math.abs(t.realizedPnl).toFixed(2) + (t.panic ? ' ⚠' : ''));
      return (
        '<div class="sx-log-row">' +
          '<span>D' + t.day + ' ' + esc(t.time) + ' · <strong class="' + (t.action === 'buy' ? 'sx-up' : 'sx-down') + '">' + t.action.toUpperCase() + '</strong> ' + t.shares + ' ' + esc(t.ticker) + ' @ $' + t.price.toFixed(2) + '</span>' +
          '<span class="' + cls + '">' + esc(pnlStr) + '</span>' +
        '</div>'
      );
    }).join('');
  }

  /* ── Ticker Tape (seamless duplicate loop) ────────────── */
  function updateTickerTape() {
    const tape = document.getElementById('sx-ticker-tape');
    if (!tape) return;
    const chunk = TICKERS.map(function (t) {
      const c = state.companies[t];
      const change = ((c.price - c.start) / c.start) * 100;
      const color = change >= 0 ? '#34d399' : '#f87171';
      return (
        '<span class="sx-ticker-item" style="color:' + color + ';">' +
          esc(t) + ' <em>$' + c.price.toFixed(2) + '</em> ' + (change >= 0 ? '+' : '') + change.toFixed(2) + '% ' +
          '<em>· ' + esc(c.sector) + '</em>' +
        '</span>'
      );
    }).join('');
    tape.innerHTML = chunk + chunk + chunk;
  }

  function sentimentBadgeMarkup(company) {
    const sentiment = state.sectorSentiment[company.sectorKey] || 1;
    const cls = sentiment > 1.04 ? 'bullish' : sentiment < 0.96 ? 'bearish' : 'neutral';
    const label = sentiment > 1.04 ? 'Sector Bullish' : sentiment < 0.96 ? 'Sector Cautious' : 'Sector Balanced';
    return '<span class="sx-sector-badge ' + cls + '">' + label + '</span>';
  }

  /* ── Selection & Rendering ────────────────────────────── */
  function selectTicker(t) {
    if (!state.companies[t]) return;
    state.selected = t;
    TICKERS.forEach(function (tk) {
      const card = document.getElementById('sx-card-' + tk);
      if (card) card.classList.toggle('selected', tk === t);
    });
    const c = state.companies[t];
    document.getElementById('sx-sel-name').innerHTML =
      esc(c.name) + ' <span style="font-size:0.75rem;font-weight:600;color:var(--sx-muted);">(' + esc(t) + ')</span>';
    document.getElementById('sx-sel-sector').innerHTML =
      esc(c.sector) + ' · ' + esc(c.analogy || '') + ' ' + sentimentBadgeMarkup(c);
    document.getElementById('sx-trade-ticker').textContent = t;
    document.getElementById('sx-limit-price').value = (c.price * 0.98).toFixed(2);
    hoverIndex = -1;
    updateTradeCost();
    renderLimitOrders();
    drawChart(t);
  }

  function renderAll() {
    document.getElementById('sx-clock-day').textContent = 'Day ' + (state.day + 1) + ' · ' + DAYS[state.day];
    document.getElementById('sx-clock-time').textContent = HOURS[state.hour];
    const weekFill = document.getElementById('sx-week-fill');
    if (weekFill) {
      const pct = Math.min(100, Math.max(2, (state.tickCount / WEEK_TOTAL_TICKS) * 100));
      weekFill.style.width = pct + '%';
    }

    TICKERS.forEach(function (t) {
      const c = state.companies[t];
      const chg = ((c.price - c.start) / c.start) * 100;
      const sign = chg >= 0 ? '+' : '';
      const cls = chg > 0.05 ? 'sx-up' : chg < -0.05 ? 'sx-down' : 'sx-flat';
      document.getElementById('sx-price-' + t).textContent = '$' + c.price.toFixed(2);
      const chgEl = document.getElementById('sx-change-' + t);
      chgEl.textContent = sign + chg.toFixed(2) + '%';
      chgEl.className = 'sx-stock-change ' + cls;

      const ownedEl = document.getElementById('sx-owned-' + t);
      if (ownedEl) {
        ownedEl.textContent = c.holdings + ' sh';
        ownedEl.classList.toggle('show', c.holdings > 0);
      }
      drawSparkline(t);
    });

    const sc = state.companies[state.selected];
    const schg = ((sc.price - sc.start) / sc.start) * 100;
    const ssign = schg >= 0 ? '+' : '';
    const scls = schg > 0.05 ? 'sx-up' : schg < -0.05 ? 'sx-down' : 'sx-flat';
    document.getElementById('sx-sel-price').textContent = '$' + sc.price.toFixed(2);
    const schgEl = document.getElementById('sx-sel-change');
    schgEl.textContent = ssign + schg.toFixed(2) + '%';
    schgEl.className = 'sx-selected-change ' + scls;
    document.getElementById('sx-sel-sector').innerHTML =
      esc(sc.sector) + ' · ' + esc(sc.analogy || '') + ' ' + sentimentBadgeMarkup(sc);

    drawChart(state.selected);
    renderPortfolio();
    updateTradeCost();
    renderLimitOrders();
    renderTradeLog();
    renderMissions();
    renderRank();
    updateTickerTape();
  }

  function renderPortfolio() {
    const totals = computePortfolioTotals(state);
    const idxVal = computeIndexValue(state);
    const alpha = totals.totalValue - idxVal;
    const alphaPct = ((totals.totalValue - idxVal) / 10000) * 100;
    const div = computeDiversification(state);

    const plSign = totals.totalPnl >= 0 ? '+' : '';
    const plCls = totals.totalPnl > 0.01 ? 'sx-up' : totals.totalPnl < -0.01 ? 'sx-down' : 'sx-flat';
    const idxPnl = idxVal - 10000;
    const idxCls = idxPnl > 0.01 ? 'sx-up' : idxPnl < -0.01 ? 'sx-down' : 'sx-flat';

    // Header metrics
    const hvEl = document.getElementById('sx-header-value');
    hvEl.textContent = '$' + totals.totalValue.toFixed(2);
    hvEl.className = 'sx-hmetric-val ' + plCls;
    const hiEl = document.getElementById('sx-header-index');
    hiEl.textContent = '$' + idxVal.toFixed(2);
    hiEl.className = 'sx-hmetric-val ' + idxCls;

    // Mini sticky summary
    document.getElementById('sx-port-total').textContent = '$' + totals.totalValue.toFixed(2);
    const plEl = document.getElementById('sx-port-pl');
    plEl.textContent = plSign + '$' + Math.abs(totals.totalPnl).toFixed(2) + ' (' + plSign + totals.totalPnlPct.toFixed(2) + '%)';
    plEl.className = 'sx-port-pl ' + plCls;
    document.getElementById('sx-port-cash').textContent = 'Cash: $' + state.cash.toFixed(2);
    document.getElementById('sx-div-mini').textContent = 'Div: ' + div.score + '/100 · ' + div.sectorCount + ' sect.';

    // Full portfolio tab
    document.getElementById('sx-port-total-full').textContent = '$' + totals.totalValue.toFixed(2);
    const plFull = document.getElementById('sx-port-pl-full');
    plFull.textContent = plSign + '$' + Math.abs(totals.totalPnl).toFixed(2) + ' (' + plSign + totals.totalPnlPct.toFixed(2) + '%)';
    plFull.className = 'sx-port-pl ' + plCls;
    document.getElementById('sx-port-cash-full').textContent = 'Cash: $' + state.cash.toFixed(2);
    document.getElementById('sx-port-realized').textContent = 'Realized: ' + (state.realizedPnl >= 0 ? '+$' : '-$') + Math.abs(state.realizedPnl).toFixed(2);
    document.getElementById('sx-port-alpha').textContent = 'vs Index: ' + (alpha >= 0 ? '+$' : '-$') + Math.abs(alpha).toFixed(2) + ' (' + (alphaPct >= 0 ? '+' : '') + alphaPct.toFixed(2) + '%)';
    document.getElementById('sx-port-drawdown').textContent = 'Max Dip: ' + state.maxDrawdownPct.toFixed(1) + '%';

    document.getElementById('sx-div-score-full').textContent = div.score + ' / 100';
    const barEl = document.getElementById('sx-div-bar-full');
    barEl.innerHTML = div.weights.map(function (w) {
      return '<div class="sx-div-seg" style="width:' + w.investedPct.toFixed(1) + '%;background:' + w.color + ';" title="' + esc(w.ticker + ' ' + w.investedPct.toFixed(0) + '%') + '"></div>';
    }).join('');
    const capEl = document.getElementById('sx-div-caption-full');
    capEl.textContent = div.label + (div.topTicker ? ' (top: ' + div.topTicker + ' ' + div.maxWeightPct.toFixed(0) + '%)' : '');
    capEl.className = 'sx-div-caption ' + (div.tone === 'good' ? 'good' : div.tone === 'warn' ? 'warn' : '');

    const holdEl = document.getElementById('sx-holdings');
    if (totals.holdings.length === 0) {
      holdEl.innerHTML = '<div class="sx-limit-empty">No positions yet. Select a stock and buy shares to begin.</div>';
    } else {
      holdEl.innerHTML = totals.holdings.map(function (h) {
        const holdPlCls = h.pnl > 0.01 ? 'sx-up' : h.pnl < -0.01 ? 'sx-down' : 'sx-flat';
        const holdSign = h.pnl >= 0 ? '+' : '';
        const wt = totals.totalValue > 0 ? ((h.value / totals.totalValue) * 100).toFixed(0) : '0';
        return (
          '<button type="button" class="sx-holding-row" data-pick-holding="' + esc(h.ticker) + '">' +
            '<div>' +
              '<div class="sx-holding-name">' + esc(h.ticker) + ' <span style="font-weight:500;color:var(--sx-muted);">' + wt + '%</span></div>' +
              '<div class="sx-holding-detail">' + h.shares + ' sh · avg $' + h.avgCost.toFixed(2) + '</div>' +
            '</div>' +
            '<div style="text-align:right;">' +
              '<div class="sx-holding-detail" style="color:var(--sx-text);font-weight:700;">$' + h.value.toFixed(2) + '</div>' +
              '<div class="sx-holding-detail ' + holdPlCls + '">' + holdSign + '$' + Math.abs(h.pnl).toFixed(2) + '</div>' +
            '</div>' +
          '</button>'
        );
      }).join('');
      holdEl.querySelectorAll('[data-pick-holding]').forEach(function (btn) {
        btn.addEventListener('click', function () { selectTicker(btn.dataset.pickHolding); });
      });
    }
  }

  /* ── Canvas Charts (Candlesticks + Me vs Index) ───────── */
  const chartEl = document.getElementById('sx-chart');
  if (!chartEl) return;

  let chartSimCanvas = null;
  chartSimCanvas = SimKit.canvas2d(chartEl, {
    height: 176,
    dpr: 2,
    onResize: function () { drawChart(state.selected); }
  });

  const sparkCanvases = {};
  TICKERS.forEach(function (t) {
    const el = document.getElementById('sx-spark-' + t);
    if (el) sparkCanvases[t] = SimKit.canvas2d(el, { height: 28, dpr: 2 });
  });

  function drawChart(ticker) {
    if (!chartSimCanvas) return;
    if (chartView === 'compare') {
      drawCompareChart();
      return;
    }
    const ctx = chartSimCanvas.ctx;
    const c = state.companies[ticker];
    if (!c) return;
    const hist = c.ohlcHistory.slice(-MAX_CANDLES);
    const W = chartSimCanvas.width;
    const H = chartSimCanvas.height;
    const PADR = 12;
    const PADL = 52;
    const PADT = 16;
    const PADB = 20;
    const colors = SimKit.theme.colors();

    ctx.clearRect(0, 0, W, H);
    if (hist.length < 2) return;

    const prices = hist.flatMap(function (d) { return [d.h, d.l]; });
    prices.push(c.start);
    if (c.holdings > 0 && c.avgCost > 0) prices.push(c.avgCost);
    const tickerLimits = state.limitOrders.filter(function (o) { return o.ticker === ticker; });
    tickerLimits.forEach(function (o) { prices.push(o.price); });

    const minP = Math.min.apply(null, prices) * 0.992;
    const maxP = Math.max.apply(null, prices) * 1.008;
    const rng = maxP - minP || 1;

    function fx(i) { return PADL + (i / Math.max(hist.length - 1, 1)) * (W - PADL - PADR); }
    function fy(p) { return PADT + (1 - (p - minP) / rng) * (H - PADT - PADB); }

    const isDark = document.documentElement.getAttribute('data-lighting') === 'night' ||
      ['vaporwave', 'bark'].indexOf(document.documentElement.getAttribute('data-theme') || '') !== -1;
    const axisInk = isDark ? 'rgba(241, 245, 249, 0.82)' : 'rgba(30, 41, 59, 0.78)';
    const gridInk = isDark ? 'rgba(241, 245, 249, 0.12)' : 'rgba(15, 23, 42, 0.1)';

    // Grid
    for (let g = 0; g < 4; g++) {
      const p = minP + (g / 3) * rng;
      const y = fy(p);
      ctx.strokeStyle = gridInk;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(PADL, y);
      ctx.lineTo(W - PADR, y);
      ctx.stroke();

      ctx.fillStyle = axisInk;
      ctx.font = '10px "DM Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('$' + p.toFixed(0), PADL - 6, y + 3.5);
    }

    // Start price dashed line
    const startY = fy(c.start);
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = colors.text;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(PADL, startY);
    ctx.lineTo(W - PADR, startY);
    ctx.stroke();
    ctx.restore();

    // Avg cost line (when holding shares)
    if (c.holdings > 0 && c.avgCost > 0) {
      const acY = fy(c.avgCost);
      ctx.save();
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(PADL, acY);
      ctx.lineTo(W - PADR, acY);
      ctx.stroke();
      ctx.fillStyle = '#0ea5e9';
      ctx.font = 'bold 9px "DM Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('AVG $' + c.avgCost.toFixed(2), PADL + 4, Math.max(PADT + 9, acY - 4));
      ctx.restore();
    }

    // Queued limit order lines
    tickerLimits.forEach(function (o) {
      const ly = fy(o.price);
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(PADL, ly);
      ctx.lineTo(W - PADR, ly);
      ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.font = 'bold 9px "DM Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(o.type.toUpperCase() + ' $' + o.price.toFixed(2), W - PADR - 3, Math.max(PADT + 9, ly - 3));
      ctx.restore();
    });

    // Hover crosshair
    if (hoverIndex >= 0 && hoverIndex < hist.length) {
      const hx = fx(hoverIndex);
      ctx.save();
      ctx.strokeStyle = colors.text;
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, PADT);
      ctx.lineTo(hx, H - PADB);
      ctx.stroke();
      ctx.restore();
    }

    // Candlesticks
    const candleWidth = Math.max(4, Math.min(14, ((W - PADL - PADR) / hist.length) - 3));
    hist.forEach(function (d, i) {
      const x = fx(i) - candleWidth / 2;
      const isBull = d.c >= d.o;
      const color = isBull ? '#22c55e' : '#ef4444';
      const yOpen = fy(d.o);
      const yClose = fy(d.c);
      const yHigh = fy(d.h);
      const yLow = fy(d.l);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + candleWidth / 2, yHigh);
      ctx.lineTo(x + candleWidth / 2, yLow);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillRect(x, Math.min(yOpen, yClose), candleWidth, Math.max(1.5, Math.abs(yOpen - yClose)));
    });

    // Trade & News markers
    (c.markers || []).forEach(function (m) {
      if (m.candleIdx < 0 || m.candleIdx >= hist.length) return;
      const mx = fx(m.candleIdx);
      const my = fy(m.price);
      if (m.type === 'news') {
        const isPos = m.impact >= 0;
        const pinY = Math.max(PADT + 6, Math.min(H - PADB - 6, my - 12));
        ctx.beginPath();
        ctx.arc(mx, pinY, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = isPos ? '#10b981' : '#ef4444';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('N', mx, pinY + 2.5);
      } else {
        const isBuy = m.type === 'buy';
        const dotY = isBuy ? Math.min(H - PADB - 5, my + 10) : Math.max(PADT + 5, my - 10);
        ctx.beginPath();
        ctx.arc(mx, dotY, 6, 0, Math.PI * 2);
        ctx.fillStyle = isBuy ? '#0b8057' : '#dc2626';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 7.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(isBuy ? 'B' : 'S', mx, dotY + 2.5);
      }
    });
  }

  function drawCompareChart() {
    const ctx = chartSimCanvas.ctx;
    const W = chartSimCanvas.width;
    const H = chartSimCanvas.height;
    const PADR = 14;
    const PADL = 56;
    const PADT = 18;
    const PADB = 20;
    const colors = SimKit.theme.colors();

    ctx.clearRect(0, 0, W, H);
    const pHist = state.portfolioHistory;
    const iHist = state.indexHistory;
    if (pHist.length < 2) {
      ctx.fillStyle = colors.textMuted;
      ctx.font = '12px "DM Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Open the market or click +1 Hr to compare your Portfolio vs the Classroom Index.', W / 2, H / 2);
      return;
    }

    const all = pHist.concat(iHist, [10000]);
    const minV = Math.min.apply(null, all) * 0.992;
    const maxV = Math.max.apply(null, all) * 1.008;
    const rng = maxV - minV || 100;

    function fx(i) { return PADL + (i / Math.max(pHist.length - 1, 1)) * (W - PADL - PADR); }
    function fy(v) { return PADT + (1 - (v - minV) / rng) * (H - PADT - PADB); }

    const isDarkCmp = document.documentElement.getAttribute('data-lighting') === 'night' ||
      ['vaporwave', 'bark'].indexOf(document.documentElement.getAttribute('data-theme') || '') !== -1;
    const axisInkCmp = isDarkCmp ? 'rgba(241, 245, 249, 0.85)' : 'rgba(30, 41, 59, 0.78)';
    const gridInkCmp = isDarkCmp ? 'rgba(241, 245, 249, 0.12)' : 'rgba(15, 23, 42, 0.1)';

    for (let g = 0; g < 4; g++) {
      const v = minV + (g / 3) * rng;
      const y = fy(v);
      ctx.strokeStyle = gridInkCmp;
      ctx.beginPath();
      ctx.moveTo(PADL, y);
      ctx.lineTo(W - PADR, y);
      ctx.stroke();

      ctx.fillStyle = axisInkCmp;
      ctx.font = '10px "DM Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('$' + v.toFixed(0), PADL - 6, y + 3.5);
    }

    // $10k baseline
    const baseY = fy(10000);
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = colors.text;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(PADL, baseY);
    ctx.lineTo(W - PADR, baseY);
    ctx.stroke();
    ctx.restore();

    // Index Fund line
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    iHist.forEach(function (v, i) {
      if (i === 0) ctx.moveTo(fx(i), fy(v));
      else ctx.lineTo(fx(i), fy(v));
    });
    ctx.stroke();

    // My Portfolio line
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    pHist.forEach(function (v, i) {
      if (i === 0) ctx.moveTo(fx(i), fy(v));
      else ctx.lineTo(fx(i), fy(v));
    });
    ctx.stroke();
  }

  function updateChartLegend() {
    const leg = document.getElementById('sx-chart-legend');
    if (!leg) return;
    if (chartView === 'compare') {
      leg.innerHTML =
        '<span class="sx-legend-item"><span class="sx-leg-swatch" style="background:#10b981;"></span> My Portfolio</span>' +
        '<span class="sx-legend-item"><span class="sx-leg-swatch" style="background:#0ea5e9;"></span> Classroom Index ($2,500 each stock, buy &amp; hold)</span>' +
        '<span class="sx-legend-item" style="margin-left:auto;">Can active trading beat passive diversification?</span>';
    } else {
      leg.innerHTML =
        '<span class="sx-legend-item"><span class="sx-leg-swatch" style="background:#22c55e;"></span> Up</span>' +
        '<span class="sx-legend-item"><span class="sx-leg-swatch" style="background:#ef4444;"></span> Down</span>' +
        '<span class="sx-legend-item"><span class="sx-leg-swatch" style="background:#0ea5e9;"></span> Avg Cost</span>' +
        '<span class="sx-legend-item"><span class="sx-leg-swatch" style="background:#f59e0b;"></span> Limit</span>' +
        '<span class="sx-legend-item"><span class="sx-leg-dot" style="background:#0b8057;"></span> B Buy · <span class="sx-leg-dot" style="background:#dc2626;"></span> S Sell · <span class="sx-leg-dot" style="background:#ef4444;"></span> N News</span>' +
        '<span class="sx-legend-item" style="margin-left:auto;">Hover chart to inspect</span>';
    }
  }

  function handleChartHover(event) {
    const tip = document.getElementById('sx-chart-tooltip');
    if (!tip || chartView !== 'candles') {
      if (tip) tip.style.display = 'none';
      return;
    }
    const rect = chartEl.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const PADL = 52;
    const PADR = 12;
    const c = state.companies[state.selected];
    const hist = c.ohlcHistory.slice(-MAX_CANDLES);
    if (hist.length < 2) return;
    const ratio = (x - PADL) / (rect.width - PADL - PADR);
    if (ratio < -0.02 || ratio > 1.02) {
      hoverIndex = -1;
      tip.style.display = 'none';
      drawChart(state.selected);
      return;
    }
    const idx = Math.max(0, Math.min(hist.length - 1, Math.round(ratio * (hist.length - 1))));
    hoverIndex = idx;
    const d = hist[idx];
    const notes = (c.markers || []).filter(function (m) { return m.candleIdx === idx; }).map(function (m) {
      return '<div style="margin-top:3px;color:#fcd34d;">' + esc(m.detail) + '</div>';
    }).join('');
    tip.innerHTML =
      '<strong>' + esc(state.selected) + ' Candle</strong><br/>' +
      'O $' + d.o.toFixed(2) + ' · H $' + d.h.toFixed(2) + '<br/>' +
      'L $' + d.l.toFixed(2) + ' · C $' + d.c.toFixed(2) +
      notes;
    tip.style.display = 'block';
    const leftPos = Math.min(rect.width - 210, Math.max(8, x + 12));
    tip.style.left = leftPos + 'px';
    tip.style.top = '10px';
    drawChart(state.selected);
  }

  function drawSparkline(ticker) {
    if (!sparkCanvases[ticker]) return;
    const canvas = sparkCanvases[ticker];
    const ctx = canvas.ctx;
    const c = state.companies[ticker];
    const hist = c.sparkHistory.slice(-24);
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (hist.length < 2) return;
    const min = Math.min.apply(null, hist);
    const max = Math.max.apply(null, hist);
    const rng = max - min || 1;
    ctx.strokeStyle = c.price >= c.start ? '#10b981' : '#ef4444';
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    hist.forEach(function (p, i) {
      const px = (i / (hist.length - 1)) * W;
      const py = H - 2 - ((p - min) / rng) * (H - 4);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  /* ── Closing Bell Report Card ─────────────────────────── */
  function openReportModal() {
    const modal = document.getElementById('sx-report-modal');
    const body = document.getElementById('sx-report-body');
    if (!modal || !body) return;
    const r = buildWeekReport(state);
    const alphaSign = r.alpha >= 0 ? '+' : '';
    const pnlSign = r.totalPnl >= 0 ? '+' : '';
    const idxSign = r.indexPnl >= 0 ? '+' : '';

    if (r.steadyHandsEarned && !progress.badges.steady_hands) {
      progress.badges.steady_hands = true;
      awardXp(100, '🛡 Steady Hands Badge Unlocked!');
    }

    body.innerHTML =
      '<p style="margin:0 0 0.75rem;font-size:0.84rem;color:var(--sx-secondary);">Scenario: <strong>' + esc(r.scenario.label) + '</strong> · ' + (r.beatIndex ? '🏆 You beat the Classroom Index!' : '📊 The Classroom Index edged you out this week.') + '</p>' +
      '<div class="sx-report-kpis">' +
        '<div class="sx-kpi">' +
          '<div class="sx-kpi-label">Your Final Value</div>' +
          '<div class="sx-kpi-val ' + (r.totalPnl >= 0 ? 'sx-up' : 'sx-down') + '">$' + r.finalValue.toFixed(2) + '</div>' +
          '<div class="sx-kpi-sub">' + pnlSign + '$' + Math.abs(r.totalPnl).toFixed(2) + ' (' + pnlSign + r.totalPnlPct.toFixed(2) + '%)</div>' +
        '</div>' +
        '<div class="sx-kpi">' +
          '<div class="sx-kpi-label">Classroom Index</div>' +
          '<div class="sx-kpi-val">$' + r.indexValue.toFixed(2) + '</div>' +
          '<div class="sx-kpi-sub">' + idxSign + '$' + Math.abs(r.indexPnl).toFixed(2) + ' (' + idxSign + r.indexPnlPct.toFixed(2) + '%)</div>' +
        '</div>' +
        '<div class="sx-kpi">' +
          '<div class="sx-kpi-label">vs. Index (Alpha)</div>' +
          '<div class="sx-kpi-val ' + (r.alpha >= 0 ? 'sx-up' : 'sx-down') + '">' + alphaSign + '$' + Math.abs(r.alpha).toFixed(2) + '</div>' +
          '<div class="sx-kpi-sub">' + r.tradeCount + ' trades · ' + r.alertsCorrect + '/' + r.alertsAnswered + ' forecasts</div>' +
        '</div>' +
      '</div>' +
      '<div class="sx-grades-row">' +
        '<div class="sx-grade-pill"><span>Risk Control</span><strong>' + esc(r.grades.risk) + '</strong></div>' +
        '<div class="sx-grade-pill"><span>Market Reading</span><strong>' + esc(r.grades.reading) + '</strong></div>' +
        '<div class="sx-grade-pill"><span>Discipline</span><strong>' + esc(r.grades.discipline) + '</strong></div>' +
      '</div>' +
      '<ul class="sx-coaching-list">' +
        r.coaching.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') +
      '</ul>' +
      '<div class="sx-report-reflect"><strong>Reflection Prompt:</strong> ' + esc(r.reflectionPrompt) + '</div>';

    modal.dataset.summaryText =
      'Stock Exchange Simulator Report — ' + r.scenario.label + '\n' +
      'Final Value: $' + r.finalValue.toFixed(2) + ' (' + pnlSign + r.totalPnlPct.toFixed(2) + '%)\n' +
      'Classroom Index: $' + r.indexValue.toFixed(2) + ' (' + idxSign + r.indexPnlPct.toFixed(2) + '%)\n' +
      'Peak Diversification: ' + r.peakDiversification + '/100 | Max Dip: ' + r.maxDrawdownPct.toFixed(1) + '%\n' +
      'Trades: ' + r.tradeCount + ' | Forecasts Correct: ' + r.alertsCorrect + '/' + r.alertsAnswered + '\n' +
      'Grades — Risk: ' + r.grades.risk + ', Reading: ' + r.grades.reading + ', Discipline: ' + r.grades.discipline + '\n' +
      'Reflection: ' + r.reflectionPrompt;

    modal.classList.add('open');
  }

  function closeReportModal() {
    const modal = document.getElementById('sx-report-modal');
    if (modal) modal.classList.remove('open');
  }

  /* ── Interactive Concept Quiz ─────────────────────────── */
  function renderQuiz() {
    const grid = document.getElementById('sx-quiz-grid');
    if (!grid) return;
    grid.innerHTML = QUIZ_QUESTIONS.map(function (q) {
      const doneVal = progress.quizDone[q.id];
      const answered = typeof doneVal === 'number';
      return (
        '<div class="sx-quiz-card" data-quiz-id="' + esc(q.id) + '">' +
          '<div class="sx-quiz-q">' + esc(q.prompt) + '</div>' +
          q.options.map(function (opt, idx) {
            let cls = 'sx-quiz-opt';
            if (answered) {
              if (idx === q.correct) cls += ' correct';
              else if (idx === doneVal && idx !== q.correct) cls += ' wrong';
            }
            return '<button type="button" class="' + cls + '" data-choice="' + idx + '"' + (answered ? ' disabled' : '') + '>' + esc(opt) + '</button>';
          }).join('') +
          (answered ? '<div class="sx-quiz-feedback"><strong>' + (doneVal === q.correct ? '✅ Correct!' : '💡 Good try:') + '</strong> ' + esc(q.explain) + '</div>' : '') +
        '</div>'
      );
    }).join('');

    grid.querySelectorAll('.sx-quiz-card').forEach(function (card) {
      const qid = card.dataset.quizId;
      const q = QUIZ_QUESTIONS.find(function (item) { return item.id === qid; });
      if (!q) return;
      card.querySelectorAll('[data-choice]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const choice = Number(btn.dataset.choice);
          progress.quizDone[qid] = choice;
          saveProgress();
          if (choice === q.correct) {
            awardXp(25, 'Myth Busted!');
          }
          renderQuiz();
        });
      });
    });
  }

  /* ── Tab Helpers ──────────────────────────────────────── */
  function activateSideTab(name) {
    document.querySelectorAll('[data-side-tab]').forEach(function (b) {
      const active = b.dataset.sideTab === name;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.sx-side-pane').forEach(function (pane) {
      pane.classList.toggle('active', pane.id === 'sx-side-' + name);
    });
    const mini = document.getElementById('sx-port-mini');
    if (mini) mini.style.display = name === 'portfolio' ? 'none' : '';
  }

  function activateTicketTab(name) {
    document.querySelectorAll('[data-ticket-tab]').forEach(function (b) {
      const active = b.dataset.ticketTab === name;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.sx-ticket-pane').forEach(function (pane) {
      pane.classList.toggle('active', pane.id === 'sx-pane-' + name);
    });
  }

  /* ── Event Wiring ─────────────────────────────────────── */
  document.getElementById('sx-toggle-btn')?.addEventListener('click', toggleMarket);
  document.getElementById('sx-step-btn')?.addEventListener('click', stepOneHour);
  document.getElementById('sx-reset-btn')?.addEventListener('click', function () { resetSimulation(); });

  document.getElementById('sx-alert-mode-toggle')?.addEventListener('change', function (e) {
    state.alertMode = Boolean(e.target.checked);
    if (!state.alertMode && state.pendingAlert) {
      resolvePendingAlert('skip');
    }
  });

  document.querySelectorAll('[data-scenario]').forEach(function (btn) {
    btn.addEventListener('click', function () { switchScenario(btn.dataset.scenario); });
  });

  document.querySelectorAll('[data-speed]').forEach(function (btn) {
    btn.addEventListener('click', function () { setSpeed(Number(btn.dataset.speed) || 1, btn); });
  });

  document.querySelectorAll('[data-ticker]').forEach(function (card) {
    card.addEventListener('click', function () { selectTicker(card.dataset.ticker); });
    card.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectTicker(card.dataset.ticker);
      }
    });
  });

  document.querySelectorAll('[data-chart-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      chartView = btn.dataset.chartView;
      document.querySelectorAll('[data-chart-view]').forEach(function (b) {
        b.classList.toggle('active', b.dataset.chartView === chartView);
      });
      hoverIndex = -1;
      const tip = document.getElementById('sx-chart-tooltip');
      if (tip) tip.style.display = 'none';
      updateChartLegend();
      drawChart(state.selected);
    });
  });

  document.querySelectorAll('[data-side-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () { activateSideTab(btn.dataset.sideTab); });
  });

  document.querySelectorAll('[data-ticket-tab]').forEach(function (btn) {
    btn.addEventListener('click', function () { activateTicketTab(btn.dataset.ticketTab); });
  });

  document.getElementById('sx-shares-input')?.addEventListener('input', updateTradeCost);
  document.querySelectorAll('[data-qty]').forEach(function (btn) {
    btn.addEventListener('click', function () { applyQuickQty(btn.dataset.qty); });
  });
  document.querySelectorAll('[data-trade]').forEach(function (btn) {
    btn.addEventListener('click', function () { executeTrade(btn.dataset.trade); });
  });

  document.querySelectorAll('[data-limit-preset]').forEach(function (btn) {
    btn.addEventListener('click', function () { applyLimitPreset(btn.dataset.limitPreset); });
  });
  document.getElementById('sx-place-limit-btn')?.addEventListener('click', placeLimitOrder);
  document.getElementById('sx-limit-list')?.addEventListener('click', function (event) {
    const btn = event.target.closest('[data-cancel-limit]');
    if (!btn) return;
    cancelLimitOrder(Number(btn.dataset.cancelLimit));
  });

  chartEl.addEventListener('mousemove', handleChartHover);
  chartEl.addEventListener('mouseleave', function () {
    hoverIndex = -1;
    const tip = document.getElementById('sx-chart-tooltip');
    if (tip) tip.style.display = 'none';
    drawChart(state.selected);
  });

  document.getElementById('sx-report-close')?.addEventListener('click', closeReportModal);
  document.getElementById('sx-report-replay')?.addEventListener('click', function () { resetSimulation(); });
  document.getElementById('sx-report-continue')?.addEventListener('click', function () {
    state.continueAfterBell = true;
    closeReportModal();
    setToggleUi(false);
    showToast('Week 2+ unlocked — keep testing your strategy!');
  });
  document.getElementById('sx-report-copy')?.addEventListener('click', function () {
    const modal = document.getElementById('sx-report-modal');
    const txt = modal ? modal.dataset.summaryText || '' : '';
    if (navigator.clipboard && txt) {
      navigator.clipboard.writeText(txt).then(function () {
        showToast('Report summary copied!');
      }).catch(function () {
        showToast('Could not copy automatically — select text to copy.');
      });
    }
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeReportModal();
  });

  document.addEventListener('visibilitychange', function () {
    if (!state.running) return;
    if (document.hidden) {
      clearInterval(state.tickInterval);
      state.tickInterval = null;
    } else {
      scheduleInterval();
    }
  });

  SimKit.theme.onChange(renderAll);
  if (typeof MutationObserver !== 'undefined') {
    const lightObserver = new MutationObserver(function () {
      drawChart(state.selected);
    });
    lightObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-lighting', 'data-theme'] });
  }

  renderRank();
  renderQuiz();
  updateChartLegend();
  selectTicker(state.selected);
  renderAll();
})();
