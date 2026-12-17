/* ═════════════════════════════════════════════════════════════
   LemonadeEngine: the finished game used by the Tycoon Lab.
   Self-contained on purpose: "Download as a game file" serialises this
   function with toString(), so it must not reach for anything outside itself.
   ═════════════════════════════════════════════════════════════ */
function LemonadeEngine(root, cfg) {
  if (root._lemon) root._lemon.destroy();
  var C = JSON.parse(JSON.stringify(cfg));
  function need(ok, msg) { if (!ok) throw new Error(msg); }
  function isNum(v, min) { return typeof v === 'number' && isFinite(v) && v >= min; }

  // ---- validate, with messages a student can act on ----
  need(typeof C.title === 'string' && C.title, '"title" must be a phrase in quotes.');
  need(isNum(C.days, 1), '"days" must be a number of 1 or more.');
  need(isNum(C.goal, 1), '"goal" must be a number above 0.');
  need(isNum(C.startCash, 0), '"startCash" must be a number, 0 or more.');
  need(isNum(C.cost, 0.01), '"cost" (what one item costs you) must be a number above 0.');
  need(isNum(C.topPrice, 0.01) && C.topPrice > C.cost, '"topPrice" must be higher than "cost", or no price can ever make a profit.');
  need(isNum(C.baseCustomers, 1), '"baseCustomers" must be a number above 0.');
  var rent = C.rent == null ? 0 : C.rent;
  need(isNum(rent, 0), '"rent" must be a number, 0 or more.');
  var acc = C.forecastAccuracy == null ? 0.75 : C.forecastAccuracy;
  need(isNum(acc, 0) && acc <= 1, '"forecastAccuracy" must be between 0 and 1.');
  var chance = C.eventChance == null ? 0.4 : C.eventChance;
  need(isNum(chance, 0) && chance <= 1, '"eventChance" must be between 0 and 1.');
  var I = Object.assign({ name: 'cup', plural: 'cups', icon: '🍋' }, C.item || {});
  var cur = C.currency || '$';
  need(Array.isArray(C.weather) && C.weather.length >= 1, '"weather" must be a list with at least one kind of day.');
  C.weather.forEach(function (w, n) {
    need(typeof w.name === 'string' && isNum(w.weight, 0.001) && isNum(w.demand, 0), 'Weather ' + (n + 1) + ' needs a "name", a "weight" above 0 and a "demand" of 0 or more.');
  });
  var EVENTS = C.events || [];
  EVENTS.forEach(function (e, n) {
    need(typeof e.text === 'string' && isNum(e.weight, 0.001), 'Event ' + (n + 1) + ' needs "text" and a "weight" above 0.');
    need(e.demand == null || isNum(e.demand, 0), 'Event ' + (n + 1) + ': "demand" must be a number of 0 or more.');
    need(e.cost == null || typeof e.cost === 'number', 'Event ' + (n + 1) + ': "cost" must be a number.');
    need(e.cash == null || typeof e.cash === 'number', 'Event ' + (n + 1) + ': "cash" must be a number.');
  });
  var UPS = C.upgrades || [];
  UPS.forEach(function (u, n) {
    need(typeof u.name === 'string' && isNum(u.cost, 0) && isNum(u.demand, 0.01), 'Upgrade ' + (n + 1) + ' needs a "name", a "cost" and a "demand" multiplier above 0.');
  });

  // ---- tiny seeded random, so a bug can be replayed ----
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rng = (C.seed != null) ? mulberry(C.seed) : Math.random;

  // ---- styles (injected once, scoped with .lm-) ----
  if (!document.getElementById('lm-style')) {
    var st = document.createElement('style'); st.id = 'lm-style';
    st.textContent = [
      '.lm{position:relative;background:#fffbe6;color:#3b2f0b;border:2px solid #a16207;border-radius:14px;padding:.8rem;font:14px/1.45 system-ui,sans-serif;box-sizing:border-box}',
      '.lm *{box-sizing:border-box}',
      '.lm h3{margin:0;font-size:1.05rem;color:#713f12}.lm-top{display:flex;justify-content:space-between;gap:.5rem;flex-wrap:wrap;align-items:baseline}',
      '.lm-chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:.5rem 0}.lm-chip{background:#fff;border:1px solid #d4a017;border-radius:8px;padding:.15rem .5rem;font-weight:600;font-size:.82rem}',
      '.lm-goal{height:10px;border-radius:5px;background:#f1e3a6;overflow:hidden;margin-bottom:.5rem}.lm-goal i{display:block;height:100%;width:0;background:#16a34a;transition:width .3s}',
      '.lm-day{background:#fff;border:1px solid #d4a017;border-radius:10px;padding:.5rem .65rem;margin-bottom:.5rem}',
      '.lm-day b{font-size:1rem}.lm-day small{display:block;color:#713f12;font-size:.76rem}.lm-news{color:#9a3412;font-weight:600;font-size:.82rem;margin-top:.15rem}',
      '.lm-ctl{display:flex;flex-wrap:wrap;gap:.45rem;align-items:center;margin-bottom:.4rem}.lm-ctl label{font-size:.78rem;font-weight:700;display:flex;gap:.3rem;align-items:center}',
      '.lm input[type=number]{font:inherit;font-size:.85rem;width:5.2rem;padding:.25rem .35rem;border:1px solid #d4a017;border-radius:6px;background:#fff;color:#3b2f0b}',
      '.lm button{font:inherit;font-size:.82rem;font-weight:700;border:0;border-radius:8px;padding:.4rem .8rem;background:#a16207;color:#fff;cursor:pointer}',
      '.lm button:disabled{opacity:.45;cursor:not-allowed}.lm button.alt{background:#fff;color:#713f12;border:1.5px solid #d4a017}',
      '.lm button:focus-visible,.lm input:focus-visible,.lm summary:focus-visible{outline:3px solid #2563eb;outline-offset:2px}',
      '.lm-msg{min-height:1.3em;font-size:.8rem;font-weight:600;color:#b91c1c;margin:0 0 .3rem}',
      '.lm-res{background:#fff;border:1px dashed #d4a017;border-radius:10px;padding:.45rem .65rem;margin-bottom:.5rem;font-size:.82rem;min-height:3.2rem}.lm-res .good{color:#15803d;font-weight:700}.lm-res .bad{color:#b91c1c;font-weight:700}',
      '.lm-ups{display:flex;flex-wrap:wrap;gap:.35rem;margin-bottom:.5rem}',
      '.lm details{margin-bottom:.5rem;font-size:.8rem}.lm summary{cursor:pointer;font-weight:700;color:#713f12}.lm svg{width:100%;height:auto;display:block;margin-top:.3rem}',
      '.lm-log{background:#fff;border:1px solid #d4a017;border-radius:8px;padding:.4rem .6rem;height:8rem;overflow:auto;font-size:.78rem}.lm-log div{padding:1px 0}',
      '.lm-modal{position:absolute;inset:0;background:rgba(59,47,11,.8);border-radius:12px;display:flex;align-items:center;justify-content:center;padding:.8rem;z-index:5}',
      '.lm-box{background:#fffbe6;border:2px solid #a16207;border-radius:12px;padding:1rem;max-width:26rem;width:100%}.lm-box h4{margin:0 0 .35rem;font-size:1.1rem;color:#713f12}.lm-box p{margin:0 0 .7rem}'
    ].join('');
    document.head.appendChild(st);
  }

  // ---- state ----
  var S, el = {}, destroyed = false;
  function h(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function money(n) { return (n < 0 ? '-' : '') + cur + Math.abs(n).toFixed(2); }
  function cents(n) { return Math.round(n * 100) / 100; }
  function weighted(list) {
    var roll = rng() * list.reduce(function (s, e) { return s + e.weight; }, 0);
    for (var i = 0; i < list.length; i++) { roll -= list[i].weight; if (roll <= 0) return list[i]; }
    return list[list.length - 1];
  }
  // how many people want one at this price
  function wanted(price, w, extra, boost) {
    return Math.round(C.baseCustomers * w.demand * boost * extra * Math.max(0, 1 - price / C.topPrice));
  }
  function say(t, cls) { S.log.unshift({ t: 'Day ' + Math.min(S.day, C.days) + ': ' + t, c: cls || '' }); if (S.log.length > 60) S.log.pop(); }

  function morning() {
    var w = weighted(C.weather);
    var f = rng() < acc ? w : weighted(C.weather);
    var ev = (EVENTS.length && rng() < chance) ? weighted(EVENTS) : null;
    S.today = { w: w, f: f, ev: ev, cost: C.cost + (ev && ev.cost || 0), extra: ev && ev.demand != null ? ev.demand : 1 };
    if (ev) say('News: ' + ev.text);
  }
  function newGame() {
    S = { day: 1, cash: C.startCash, boost: 1, owned: [], log: [], over: false, last: null, today: null };
    say('Your ' + (I.name === 'cup' ? 'stand' : 'business') + ' opens! Goal: ' + money(C.goal) + ' in ' + C.days + ' days.');
    morning(); build(); draw();
  }

  // ---- UI ----
  function build() {
    root.replaceChildren();
    var box = h('div', 'lm'); root.appendChild(box); el.box = box;
    var top = h('div', 'lm-top'); top.appendChild(h('h3', null, C.title)); el.day = h('span'); top.appendChild(el.day); box.appendChild(top);
    el.chips = h('div', 'lm-chips'); box.appendChild(el.chips);
    var g = h('div', 'lm-goal'); el.goal = h('i'); g.appendChild(el.goal); g.setAttribute('aria-hidden', 'true'); box.appendChild(g);
    el.today = h('div', 'lm-day'); el.today.setAttribute('aria-live', 'polite'); box.appendChild(el.today);

    var ctl = h('div', 'lm-ctl');
    var lp = h('label', null, 'Price '); el.price = h('input'); el.price.type = 'number'; el.price.min = '0.05'; el.price.step = '0.05'; el.price.value = String(cents(C.topPrice / 2)); lp.appendChild(el.price); ctl.appendChild(lp);
    var lq = h('label', null, 'Make '); el.qty = h('input'); el.qty.type = 'number'; el.qty.min = '0'; el.qty.step = '1'; el.qty.value = String(Math.max(1, Math.round(C.baseCustomers * 0.4))); lq.appendChild(el.qty); lq.appendChild(document.createTextNode(' ' + I.plural)); ctl.appendChild(lq);
    el.open = h('button', null, '▶ Open for the day'); ctl.appendChild(el.open); box.appendChild(ctl);
    el.msg = h('p', 'lm-msg'); el.msg.setAttribute('role', 'status'); box.appendChild(el.msg);

    el.res = h('div', 'lm-res'); el.res.setAttribute('aria-live', 'polite'); box.appendChild(el.res);
    el.ups = h('div', 'lm-ups'); box.appendChild(el.ups);

    var det = h('details'); det.appendChild(h('summary', null, "Analyst's chart: profit at every price"));
    el.chartNote = h('p'); el.chartNote.style.margin = '.3rem 0 0'; det.appendChild(el.chartNote);
    el.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); el.svg.setAttribute('viewBox', '0 0 320 120'); el.svg.setAttribute('role', 'img'); det.appendChild(el.svg);
    box.appendChild(det);

    el.log = h('div', 'lm-log'); el.log.setAttribute('role', 'log'); box.appendChild(el.log);

    el.open.addEventListener('click', openDay);
    el.price.addEventListener('input', chart); el.qty.addEventListener('input', chart);
    [el.price, el.qty].forEach(function (i) { i.addEventListener('keydown', function (e) { if (e.key === 'Enter') openDay(); }); });
  }

  function chart() {
    if (!el.svg || !S || !S.today) return;
    var T = S.today, qty = Math.max(0, Math.floor(Number(el.qty.value)) || 0), W = 320, H = 120, L = 6, B = 16, N = 60, pts = [], best = null;
    for (var i = 0; i <= N; i++) {
      var p = C.topPrice * i / N, sold = Math.min(wanted(p, T.f, T.extra, S.boost), qty);
      var prof = sold * p - qty * T.cost - rent; pts.push([p, prof]); if (!best || prof > best[1]) best = [p, prof];
    }
    var lo = Math.min(0, Math.min.apply(null, pts.map(function (q) { return q[1]; }))), hi = Math.max(1, best[1]);
    function X(p) { return L + (W - 2 * L) * p / C.topPrice; }
    function Y(v) { return 6 + (H - B - 6) * (1 - (v - lo) / (hi - lo)); }
    var cur_p = parseFloat(el.price.value);
    var d = pts.map(function (q, k) { return (k ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join(' ');
    el.svg.innerHTML = '<line x1="' + L + '" x2="' + (W - L) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#a8a29e" stroke-dasharray="3 3"/>' +
      '<path d="' + d + '" fill="none" stroke="#a16207" stroke-width="2.5"/>' +
      '<circle cx="' + X(best[0]) + '" cy="' + Y(best[1]) + '" r="4.5" fill="#16a34a"/>' +
      (cur_p > 0 && cur_p <= C.topPrice ? '<line x1="' + X(cur_p) + '" x2="' + X(cur_p) + '" y1="4" y2="' + (H - B) + '" stroke="#2563eb" stroke-width="1.5"/>' : '') +
      '<text x="' + L + '" y="' + (H - 3) + '" font-size="9" fill="#713f12">' + cur + '0</text>' +
      '<text x="' + (W - L) + '" y="' + (H - 3) + '" font-size="9" fill="#713f12" text-anchor="end">' + cur + C.topPrice + ' price →</text>';
    el.svg.setAttribute('aria-label', 'Expected profit for each price if you make ' + qty + ' ' + I.plural + '. Best price about ' + money(best[0]) + '.');
    el.chartNote.textContent = 'Using the forecast (' + T.f.name + ') and ' + qty + ' ' + I.plural + ': the green dot is the best price (about ' + money(best[0]) + '), the blue line is yours. The forecast can be wrong!';
  }

  function draw() {
    if (destroyed) return;
    var T = S.today;
    el.day.textContent = S.over ? 'Season over' : 'Day ' + Math.min(S.day, C.days) + ' of ' + C.days;
    el.chips.replaceChildren();
    [['💰 ' + money(S.cash), 'Cash'], ['🎯 Goal ' + money(C.goal)], ['👥 Customers ×' + S.boost.toFixed(2)], [I.icon + ' costs ' + money(T.cost) + ' each']].forEach(function (c) { el.chips.appendChild(h('span', 'lm-chip', c[0])); });
    el.goal.style.width = Math.max(0, Math.min(100, S.cash / C.goal * 100)) + '%';
    el.today.replaceChildren();
    if (!S.over) {
      var b = h('b', null, (T.f.icon || '☁️') + ' Forecast: ' + T.f.name); el.today.appendChild(b);
      el.today.appendChild(h('small', null, 'Right about ' + Math.round(acc * 100) + '% of the time. Rent today: ' + money(rent) + '.'));
      if (T.ev) el.today.appendChild(h('div', 'lm-news', 'News: ' + T.ev.text));
    } else el.today.appendChild(h('b', null, 'Final cash: ' + money(S.cash)));
    el.res.replaceChildren();
    if (S.last) {
      var L = S.last;
      el.res.appendChild(h('div', null, 'Yesterday was actually ' + L.w.name + (L.w === L.f ? ', just as forecast.' : ' (the forecast said ' + L.f.name + ').')));
      el.res.appendChild(h('div', null, L.want + ' people wanted one at ' + money(L.price) + '. You made ' + L.qty + ' and sold ' + L.sold + '. ' + L.walked + ' walked away, ' + L.wasted + ' wasted.'));
      el.res.appendChild(h('div', L.profit >= 0 ? 'good' : 'bad', 'Sales ' + money(L.earned) + ' − ingredients ' + money(L.spend) + ' − rent ' + money(rent) + (L.bill ? ' ' + (L.bill < 0 ? '− ' : '+ ') + money(Math.abs(L.bill)) + ' news' : '') + ' = ' + money(L.profit)));
    } else el.res.appendChild(h('div', null, 'Choose a price and how many ' + I.plural + ' to make, then open for the day.'));
    el.ups.replaceChildren();
    UPS.forEach(function (u) {
      var owned = S.owned.indexOf(u.name) >= 0;
      var btn = h('button', 'alt', (owned ? '✓ ' : '') + u.name + ' (' + money(u.cost) + ', ' + (u.demand >= 1 ? '+' : '') + Math.round((u.demand - 1) * 100) + '% customers)');
      btn.disabled = S.over || owned || S.cash < u.cost;
      btn.addEventListener('click', function () { buy(u); });
      el.ups.appendChild(btn);
    });
    el.log.replaceChildren();
    S.log.forEach(function (l) { el.log.appendChild(h('div', l.c, l.t)); });
    el.open.disabled = S.over;
    chart();
  }

  function msg(t) { el.msg.textContent = t; }

  function buy(u) {
    if (S.over || S.owned.indexOf(u.name) >= 0 || S.cash < u.cost) return;
    S.cash = cents(S.cash - u.cost); S.boost *= u.demand; S.owned.push(u.name);
    say('Bought ' + u.name + '. Customers ×' + u.demand + ' from now on.', 'good'); msg(''); draw();
  }

  function openDay() {
    if (S.over || destroyed) return;
    var price = parseFloat(el.price.value), qty = Math.floor(Number(el.qty.value));
    if (!(price > 0)) return msg('Type a price above 0.');
    if (!(qty >= 0)) return msg('Type how many ' + I.plural + ' to make (0 or more).');
    var T = S.today, spend = cents(qty * T.cost);
    if (spend > S.cash + 1e-9) return msg('You can only afford ' + Math.floor(S.cash / T.cost) + ' ' + I.plural + ' today (' + money(S.cash) + ' ÷ ' + money(T.cost) + ').');
    msg('');
    var want = wanted(price, T.w, T.extra, S.boost), sold = Math.min(want, qty);
    var earned = cents(sold * price), bill = T.ev && T.ev.cash || 0, profit = cents(earned - spend - rent + bill);
    S.cash = cents(S.cash + profit);
    S.last = { w: T.w, f: T.f, want: want, qty: qty, sold: sold, price: price, walked: Math.max(0, want - qty), wasted: Math.max(0, qty - want), earned: earned, spend: spend, bill: bill, profit: profit };
    say(T.w.name + ': sold ' + sold + ' of ' + want + ' wanted. Profit ' + money(profit) + '.', profit >= 0 ? 'good' : 'bad');
    S.day++;
    if (S.cash < 0) finish('Bankrupt!', "You couldn't pay the bills. Try fewer " + I.plural + ' or a better price.', false);
    else if (S.day > C.days) {
      var win = S.cash >= C.goal;
      finish(win ? 'You win!' : 'Season over', win ? 'You finished with ' + money(S.cash) + ', past the ' + money(C.goal) + ' goal.' : 'You finished with ' + money(S.cash) + ', short of the ' + money(C.goal) + ' goal.', win);
    } else morning();
    draw();
  }

  function finish(title, text, win) {
    S.over = true; say(title + ' ' + text, win ? 'good' : 'bad');
    var m = h('div', 'lm-modal'), bx = h('div', 'lm-box');
    bx.setAttribute('role', 'dialog'); bx.setAttribute('aria-label', title);
    bx.appendChild(h('h4', null, (win ? '🏆 ' : '📉 ') + title)); bx.appendChild(h('p', null, text));
    var again = h('button', null, 'Play again'); again.addEventListener('click', function () { newGame(); });
    bx.appendChild(again); m.appendChild(bx); el.box.appendChild(m);
    setTimeout(function () { if (!destroyed) again.focus(); }, 0);
  }

  root._lemon = { destroy: function () { destroyed = true; root.replaceChildren(); root._lemon = null; }, state: function () { return S; }, open: openDay };
  newGame();
}

/* ─────────────────────────────────────────────────────────────
   Presets. Balanced by simulating thousands of seasons: the best
   price plus the right upgrades wins most of the time, careless
   pricing almost never.
   ───────────────────────────────────────────────────────────── */
var LEMON_PRESETS = {
  lemonade: { label: '🍋 Lemonade stand', config: {
    title: 'Lemonade Stand', item: { name: 'cup', plural: 'cups', icon: '🍋' }, currency: '$',
    days: 14, goal: 300, startCash: 20, rent: 2, cost: 0.3, baseCustomers: 60, topPrice: 2,
    forecastAccuracy: 0.75, eventChance: 0.4,
    weather: [
      { name: 'Sunny', icon: '☀️', weight: 4, demand: 1.3 },
      { name: 'Cloudy', icon: '⛅', weight: 3, demand: 1 },
      { name: 'Rainy', icon: '🌧️', weight: 2, demand: 0.4 },
      { name: 'Heat wave', icon: '🔥', weight: 1, demand: 1.8 }
    ],
    events: [
      { text: 'A school fair is down the street!', weight: 2, demand: 1.5 },
      { text: 'Sugar got expensive today.', weight: 2, cost: 0.1 },
      { text: 'The health inspector fined you $5.', weight: 1, cash: -5 }
    ],
    upgrades: [
      { name: 'Painted sign', cost: 15, demand: 1.2 },
      { name: 'Cooler with ice', cost: 25, demand: 1.15 }
    ] } },
  store: { label: '🍪 School store', config: {
    title: 'The Corner Store', item: { name: 'snack', plural: 'snacks', icon: '🍪' }, currency: '$',
    days: 20, goal: 480, startCash: 30, rent: 0, cost: 0.6, baseCustomers: 50, topPrice: 3,
    forecastAccuracy: 0.75, eventChance: 0.4,
    weather: [
      { name: 'Normal day', icon: '🏫', weight: 4, demand: 1 },
      { name: 'Game night', icon: '🏀', weight: 2, demand: 1.3 },
      { name: 'Rainy lunch', icon: '🌧️', weight: 2, demand: 0.5 },
      { name: 'Spirit week', icon: '🎉', weight: 1, demand: 1.6 }
    ],
    events: [
      { text: 'A teacher ordered snacks for the whole class!', weight: 2, demand: 1.5 },
      { text: 'The supplier raised prices.', weight: 2, cost: 0.15 },
      { text: 'The freezer broke. Repairs cost $8.', weight: 1, cash: -8 }
    ],
    upgrades: [{ name: 'Bigger display', cost: 20, demand: 1.2 }] } },
  print: { label: '🖨️ 3D-print farm', config: {
    title: 'Print Farm', item: { name: 'print', plural: 'prints', icon: '🧩' }, currency: '$',
    days: 12, goal: 520, startCash: 100, rent: 10, cost: 1.5, baseCustomers: 30, topPrice: 9,
    forecastAccuracy: 0.7, eventChance: 0.4,
    weather: [
      { name: 'Steady orders', icon: '📦', weight: 4, demand: 1 },
      { name: 'Science-fair rush', icon: '🔬', weight: 3, demand: 1.3 },
      { name: 'Slow week', icon: '🐢', weight: 2, demand: 0.6 },
      { name: 'Viral model', icon: '🚀', weight: 1, demand: 1.8 }
    ],
    events: [
      { text: 'A school ordered a big batch.', weight: 2, demand: 1.6 },
      { text: 'Filament prices spiked.', weight: 2, cost: 0.5 },
      { text: 'A nozzle clogged. Repairs cost $25.', weight: 1, cash: -25 }
    ],
    upgrades: [{ name: 'Second printer', cost: 60, demand: 1.25 }] } },
  pizzeria: { label: '🍕 Neighborhood pizzeria', config: {
    title: "Matthew's Pizzeria", item: { name: 'pizza', plural: 'pizzas', icon: '🍕' }, currency: '$',
    days: 14, goal: 800, startCash: 45, rent: 9, cost: 2.5, baseCustomers: 28, topPrice: 15,
    forecastAccuracy: 0.75, eventChance: 0.4,
    weather: [
      { name: 'Steady neighborhood', icon: '🏠', weight: 4, demand: 1 },
      { name: 'Lunch rush', icon: '🏃', weight: 3, demand: 1.25 },
      { name: 'Rainy evening', icon: '🌧️', weight: 2, demand: 0.65 },
      { name: 'Block party', icon: '🎉', weight: 1, demand: 1.65 }
    ],
    events: [
      { text: 'Family night filled the tables!', weight: 2, demand: 1.45 },
      { text: 'Ingredient shortage raised crate prices.', weight: 2, cost: 0.75 },
      { text: 'Oven thermostat repair cost $15.', weight: 1, cash: -15 }
    ],
    upgrades: [
      { name: 'Fast oven', cost: 35, demand: 1.18 },
      { name: 'Ad board', cost: 45, demand: 1.2 }
    ] } }
};
