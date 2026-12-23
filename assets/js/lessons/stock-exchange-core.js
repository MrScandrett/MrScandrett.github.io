(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.StockExchangeCore = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const COMPANY_DEFS = {
    TSPK: {
      name: 'TechSpark',
      sector: 'Consumer Tech',
      sectorKey: 'tech',
      tagline: 'Smartphones, laptops & smart devices',
      start: 142.50,
      vol: 0.007,
      volLabel: 'Moderate',
      volTier: 2,
      betaHint: 'Moves strongly with product launches & interest rates',
      analogy: 'Think Apple / Google',
      color: '#7c3aed'
    },
    GRLE: {
      name: 'GreenLeaf Energy',
      sector: 'Clean Energy',
      sectorKey: 'energy',
      tagline: 'Electric vehicles & solar panels',
      start: 67.80,
      vol: 0.011,
      volLabel: 'High',
      volTier: 3,
      betaHint: 'Sensitive to oil prices, subsidies & factory timelines',
      analogy: 'Think Tesla / NextEra',
      color: '#10b981'
    },
    MGMT: {
      name: 'MegaMart',
      sector: 'Retail & Logistics',
      sectorKey: 'retail',
      tagline: 'Online store & next-day delivery',
      start: 221.40,
      vol: 0.005,
      volLabel: 'Low',
      volTier: 1,
      betaHint: 'Steady cash flow; usually smaller swings than pharma or EVs',
      analogy: 'Think Amazon / Walmart',
      color: '#f59e0b'
    },
    BCHE: {
      name: 'BioCore Health',
      sector: 'Pharmaceuticals',
      sectorKey: 'pharma',
      tagline: 'Medicines, vaccines & clinical trials',
      start: 54.30,
      vol: 0.014,
      volLabel: 'Very High',
      volTier: 4,
      betaHint: 'Binary FDA/trial news can trigger huge single-day swings',
      analogy: 'Think Pfizer / J&J',
      color: '#0ea5e9'
    }
  };

  const NEWS_POOL = [
    /* TechSpark positive */
    { h: 'TechSpark unveils its thinnest smartphone yet — pre-orders shatter records', t: 'TSPK', i: 0.07, dir: 'up', tag: 'Product', w: 'Strong product launches attract buyers, boosting expected revenue.' },
    { h: 'TechSpark reports 28% revenue growth in quarterly earnings call', t: 'TSPK', i: 0.09, dir: 'up', tag: 'Earnings', w: 'Higher earnings mean the company is worth more to investors.' },
    { h: 'TechSpark wins landmark AI patent — analysts raise price targets', t: 'TSPK', i: 0.05, dir: 'up', tag: 'Innovation', w: 'Patents protect future revenue streams, making the stock more valuable.' },
    { h: 'TechSpark announces $30B share buyback program — investors cheer', t: 'TSPK', i: 0.06, dir: 'up', tag: 'Finance', w: 'Buybacks reduce the number of shares, making each remaining share worth more.' },
    /* TechSpark negative */
    { h: 'TechSpark supply chain disrupted — holiday deliveries at risk', t: 'TSPK', i: -0.06, dir: 'down', tag: 'Operations', w: 'Supply problems mean fewer products sold and lower revenue.' },
    { h: 'Regulators open antitrust investigation into TechSpark', t: 'TSPK', i: -0.08, dir: 'down', tag: 'Policy', w: "Legal risk makes investors uncertain about the company's future." },
    { h: 'TechSpark flagship device earns poor safety review — recall possible', t: 'TSPK', i: -0.05, dir: 'down', tag: 'Recall', w: 'Recalls are expensive and damage consumer trust.' },
    { h: 'Key TechSpark engineer departs to rival company', t: 'TSPK', i: -0.04, dir: 'down', tag: 'Talent', w: 'Losing top talent can slow product development and innovation.' },
    /* GreenLeaf positive */
    { h: 'GreenLeaf Energy wins $12B government clean energy contract', t: 'GRLE', i: 0.11, dir: 'up', tag: 'Contract', w: 'Government contracts guarantee revenue for years ahead.' },
    { h: 'GreenLeaf battery achieves 40% efficiency breakthrough in lab', t: 'GRLE', i: 0.08, dir: 'up', tag: 'Innovation', w: 'Better technology creates a competitive edge and future sales.' },
    { h: 'New federal clean energy bill passes — GreenLeaf expansion fast-tracked', t: 'GRLE', i: 0.10, dir: 'up', tag: 'Policy', w: 'Favorable laws create business opportunities and reduce costs.' },
    { h: 'GreenLeaf EV deliveries beat expectations by 18% this quarter', t: 'GRLE', i: 0.07, dir: 'up', tag: 'Earnings', w: 'Beating delivery targets signals strong demand and execution.' },
    /* GreenLeaf negative */
    { h: 'GreenLeaf recalls 50,000 home batteries after fire risk discovered', t: 'GRLE', i: -0.12, dir: 'down', tag: 'Recall', w: 'Recalls are expensive and damage brand trust, scaring away customers.' },
    { h: 'Falling oil prices reduce demand for GreenLeaf electric vehicles', t: 'GRLE', i: -0.07, dir: 'down', tag: 'Sector', w: 'Cheap oil makes gas cars more competitive, hurting EV sales.' },
    { h: 'GreenLeaf delays new factory opening by 18 months — costs triple', t: 'GRLE', i: -0.09, dir: 'down', tag: 'Operations', w: 'Delays cost money and signal operational problems to investors.' },
    { h: 'Rival launches competing EV at significantly lower price point', t: 'GRLE', i: -0.06, dir: 'down', tag: 'Competition', w: "New competition threatens GreenLeaf's market share." },
    /* MegaMart positive */
    { h: 'MegaMart same-day delivery expands to 400 new cities', t: 'MGMT', i: 0.06, dir: 'up', tag: 'Expansion', w: 'More delivery coverage means more potential customers and revenue.' },
    { h: 'MegaMart reports record holiday sales — up 31% year over year', t: 'MGMT', i: 0.08, dir: 'up', tag: 'Earnings', w: 'Record sales mean higher profits for the company.' },
    { h: 'MegaMart acquires popular grocery chain, doubling food market share', t: 'MGMT', i: 0.07, dir: 'up', tag: 'M&A', w: 'Acquisitions expand the business into profitable new markets.' },
    { h: 'MegaMart cloud division revenue surges 47% — analysts upgrade stock', t: 'MGMT', i: 0.09, dir: 'up', tag: 'Earnings', w: "A fast-growing division increases the company's overall value." },
    /* MegaMart negative */
    { h: 'MegaMart faces antitrust investigation for market dominance', t: 'MGMT', i: -0.06, dir: 'down', tag: 'Policy', w: 'Antitrust risk could force the company to change its business model.' },
    { h: 'Major MegaMart data breach exposes 40 million customer records', t: 'MGMT', i: -0.09, dir: 'down', tag: 'Security', w: 'Data breaches cost billions in fines and lose customer trust.' },
    { h: 'MegaMart workers launch nationwide strike over wages', t: 'MGMT', i: -0.05, dir: 'down', tag: 'Labor', w: 'Strikes disrupt operations and increase costs for the company.' },
    { h: 'MegaMart warehouse automation project scrapped after $2B write-off', t: 'MGMT', i: -0.06, dir: 'down', tag: 'Operations', w: 'Writing off failed investments destroys shareholder value.' },
    /* BioCore positive */
    { h: "BioCore's cancer drug gets fast-track FDA approval — a landmark moment", t: 'BCHE', i: 0.18, dir: 'up', tag: 'FDA', w: 'FDA approval allows BioCore to sell the drug, creating massive new revenue.' },
    { h: "BioCore announces breakthrough Alzheimer's treatment in Phase 3 trials", t: 'BCHE', i: 0.13, dir: 'up', tag: 'Trials', w: 'Promising trial results signal a future approved drug worth billions.' },
    { h: 'BioCore wins government contract to supply the national flu vaccine', t: 'BCHE', i: 0.09, dir: 'up', tag: 'Contract', w: 'Government contracts guarantee large, reliable revenue.' },
    { h: "BioCore's rare disease drug earns orphan drug status and tax incentives", t: 'BCHE', i: 0.07, dir: 'up', tag: 'Policy', w: 'Tax breaks and market exclusivity improve future profitability.' },
    /* BioCore negative */
    { h: "BioCore's best-selling drug linked to serious side effects in new study", t: 'BCHE', i: -0.14, dir: 'down', tag: 'Safety', w: 'Safety issues can pull a drug from the market, eliminating its revenue.' },
    { h: 'BioCore faces $8B lawsuit over clinical trial misconduct', t: 'BCHE', i: -0.11, dir: 'down', tag: 'Legal', w: 'Major lawsuits can cost more than years of company profits.' },
    { h: "BioCore's new drug fails Phase 3 trials — years of research wasted", t: 'BCHE', i: -0.16, dir: 'down', tag: 'Trials', w: 'Failed trials mean billions spent on R&D produce no revenue.' },
    { h: 'BioCore loses patent protection on top drug — generics flood market', t: 'BCHE', i: -0.10, dir: 'down', tag: 'Patent', w: "Without patent protection, cheap copies reduce the drug's price and BioCore's profit." },
    /* Priced-in / Expectation-gap events */
    { h: 'TechSpark beats sales by 2%, matching rumors investors already bought on all month', t: 'TSPK', i: -0.004, dir: 'flat', tag: 'Priced In', w: 'When good news is already expected, traders may sell to lock in profits — leaving the stock flat or slightly lower.' },
    { h: 'MegaMart updates its store logo and mobile app font — sales guidance unchanged', t: 'MGMT', i: 0.003, dir: 'flat', tag: 'Routine', w: 'Cosmetic updates rarely change expected future profits, so long-term investors barely react.' },
    /* Market-wide */
    { h: 'Federal Reserve raises interest rates — borrowing costs rise for all companies', t: null, i: -0.03, dir: 'down', tag: 'Macro', w: 'Higher rates make borrowing expensive, reducing business investment across all sectors.' },
    { h: 'Inflation cools to a two-year low — markets rally broadly', t: null, i: 0.04, dir: 'up', tag: 'Macro', w: 'Low inflation means stable prices and confident consumers — good for all businesses.' },
    { h: 'Major trade deal signed with key overseas partners — businesses gain market access', t: null, i: 0.05, dir: 'up', tag: 'Macro', w: 'New trade deals open doors to customers in other countries.' },
    { h: 'Recession fears grow as jobs data disappoints — broad market sell-off', t: null, i: -0.05, dir: 'down', tag: 'Macro', w: 'A potential recession means consumers spend less, hurting revenues across all sectors.' },
    { h: 'Strong consumer confidence report signals a spending surge ahead', t: null, i: 0.04, dir: 'up', tag: 'Macro', w: 'Confident consumers buy more — great for businesses in every sector.' },
    { h: 'Geopolitical tensions escalate — investors flee to safer assets', t: null, i: -0.04, dir: 'down', tag: 'Macro', w: 'Uncertainty causes investors to sell stocks and move into cash or bonds.' }
  ];

  const SCENARIOS = {
    sandbox: {
      id: 'sandbox',
      shortLabel: 'Free Play',
      label: 'Free Play Week',
      difficulty: 'Starter',
      summary: 'A balanced 5-day market with live company news, macro events, and analyst forecast checks.',
      goalHint: 'Diversify across 3+ sectors and try to beat the $10,000 Classroom Index.',
      badgeId: null,
      scriptedEvents: []
    },
    earnings: {
      id: 'earnings',
      shortLabel: 'Earnings Week',
      label: 'Earnings Season',
      difficulty: 'Intermediate',
      summary: 'Every company reports quarterly results. Watch how surprises drive big moves — and how sectors differ in volatility.',
      goalHint: 'Notice which stocks swing hardest on earnings news (hint: compare MGMT vs BCHE).',
      badgeId: 'earnings_reader',
      scriptedEvents: [
        { tick: 4, h: 'MegaMart beats holiday delivery targets — steady profit growth of 11%', t: 'MGMT', i: 0.055, dir: 'up', tag: 'Earnings', w: 'MegaMart is a lower-volatility retailer: solid beats produce steady, moderate gains.' },
        { tick: 10, h: 'TechSpark posts record laptop revenue, raises full-year forecast', t: 'TSPK', i: 0.085, dir: 'up', tag: 'Earnings', w: 'Raising future guidance lifts what investors expect TechSpark to earn next year.' },
        { tick: 16, h: 'GreenLeaf misses EV margin target as battery costs spike unexpectedly', t: 'GRLE', i: -0.095, dir: 'down', tag: 'Earnings', w: 'Even growing companies drop if profits per unit shrink below what investors expected.' },
        { tick: 24, h: 'BioCore Phase 3 trial delivers clear statistical victory — FDA review ahead', t: 'BCHE', i: 0.165, dir: 'up', tag: 'FDA', w: 'Binary clinical trial outcomes create huge swings in pharmaceutical stocks.' },
        { tick: 32, h: 'Federal Reserve signals steady interest rates — relief rally across all sectors', t: null, i: 0.038, dir: 'up', tag: 'Macro', w: 'Predictable borrowing costs boost confidence across the entire market.' }
      ]
    },
    hype: {
      id: 'hype',
      shortLabel: 'Hype Cycle',
      label: 'Rumor vs. Priced In',
      difficulty: 'Advanced',
      summary: 'Why can good news still make a stock drop? Experience "buy the rumor, sell the news" firsthand.',
      goalHint: 'Watch for headlines that reveal whether the news was a surprise or already expected!',
      badgeId: 'expectation_pro',
      scriptedEvents: [
        { tick: 3, h: 'Rumors swirl that TechSpark will announce a breakthrough AI headset this week', t: 'TSPK', i: 0.09, dir: 'up', tag: 'Rumor', w: 'Anticipation alone pushes prices up before any actual product is confirmed.' },
        { tick: 9, h: 'TechSpark confirms AI headset — solid specs, but no surprise beyond rumors', t: 'TSPK', i: -0.055, dir: 'down', tag: 'Priced In', w: 'Classic "buy the rumor, sell the news": traders who bought early cashed out once reality matched the hype.' },
        { tick: 15, h: 'GreenLeaf announces routine warehouse paint & branding refresh', t: 'GRLE', i: 0.002, dir: 'flat', tag: 'Routine', w: 'Investors focus on future profits, not headlines that barely affect revenue or costs.' },
        { tick: 21, h: 'Analysts expected BioCore revenue to fall 15%; it only fell 3%', t: 'BCHE', i: 0.105, dir: 'up', tag: 'Surprise', w: '"Less bad than feared" is a positive surprise! Stocks move vs. expectations, not just headlines.' },
        { tick: 29, h: 'MegaMart posts record profit — but warns next quarter could be slower', t: 'MGMT', i: -0.065, dir: 'down', tag: 'Guidance', w: 'Stock prices look forward, not backward. Weak future guidance can outweigh great past earnings.' }
      ]
    },
    crash: {
      id: 'crash',
      shortLabel: 'Crash Test',
      label: 'Crash & Recovery',
      difficulty: 'Challenge',
      summary: 'A sudden mid-week shock hits every sector. Will you diversify, panic-sell at the bottom, or stay disciplined?',
      goalHint: 'Try to finish Week 1 without panic-selling into the crash — earn the Steady Hands badge!',
      badgeId: 'steady_hands',
      scriptedEvents: [
        { tick: 5, h: 'Strong consumer spending lifts optimism ahead of mid-week jobs report', t: null, i: 0.035, dir: 'up', tag: 'Macro', w: 'Bullish mood can make investors overconfident right before a surprise shock.' },
        { tick: 11, h: 'SHOCK: Global credit freeze sparks broad panic — forced selling hits every sector', t: null, i: -0.105, dir: 'down', tag: 'Crash', w: 'During a crisis, investors rush for cash at the same time, driving almost all stocks down together.' },
        { tick: 17, h: 'Fear peaks: analysts debate recession depth as headlines turn gloomy', t: 'BCHE', i: -0.08, dir: 'down', tag: 'Panic', w: 'This is when emotional panic-selling happens most — right when prices are near their lowest.' },
        { tick: 22, h: 'Central bank launches emergency liquidity plan to stabilize credit markets', t: null, i: 0.065, dir: 'up', tag: 'Policy', w: 'Stabilizing interventions reduce fear and invite patient buyers back into the market.' },
        { tick: 30, h: 'Corporate earnings stabilize; patient investors see broad market rebound', t: null, i: 0.06, dir: 'up', tag: 'Recovery', w: 'Historically, investors who avoided panic-selling recovered far better than those who sold at the bottom.' }
      ]
    }
  };

  const SCENARIO_ORDER = ['sandbox', 'earnings', 'hype', 'crash'];

  const MISSIONS = [
    {
      id: 'first_trade',
      icon: '🎯',
      title: 'First Share',
      desc: 'Buy your first share in any company.',
      xp: 40,
      check: function (state) { return state.buyCount >= 1; },
      progress: function (state) { return Math.min(1, state.buyCount) + '/1'; }
    },
    {
      id: 'diversify',
      icon: '🧺',
      title: 'Sector Spreader',
      desc: 'Hold shares in 3+ different sectors at the same time.',
      xp: 75,
      check: function (state) { return state.maxSectorsHeld >= 3; },
      progress: function (state) { return Math.min(3, state.maxSectorsHeld) + '/3'; }
    },
    {
      id: 'limit_order',
      icon: '⏱️',
      title: 'Planner, Not Chaser',
      desc: 'Queue a limit order to automate a target price.',
      xp: 50,
      check: function (state) { return state.limitOrderPlacedCount >= 1; },
      progress: function (state) { return Math.min(1, state.limitOrderPlacedCount) + '/1'; }
    },
    {
      id: 'news_analyst',
      icon: '🧠',
      title: 'News Analyst',
      desc: 'Correctly forecast 2 Breaking Alert reactions.',
      xp: 75,
      check: function (state) { return state.alertsCorrect >= 2; },
      progress: function (state) { return Math.min(2, state.alertsCorrect) + '/2'; }
    },
    {
      id: 'rebalance',
      icon: '⚖️',
      title: 'Lock It In',
      desc: 'Sell shares to take a profit or rebalance a position.',
      xp: 50,
      check: function (state) { return state.sellCount >= 1; },
      progress: function (state) { return Math.min(1, state.sellCount) + '/1'; }
    },
    {
      id: 'closing_bell',
      icon: '🔔',
      title: 'Closing Bell',
      desc: 'Complete a full 5-day trading week (Mon–Fri).',
      xp: 100,
      check: function (state) { return state.weekCompleted; },
      progress: function (state) { return state.weekCompleted ? 'Done' : ('Day ' + (state.day + 1) + '/5'); }
    },
    {
      id: 'beat_index',
      icon: '🏆',
      title: 'Beat the Index',
      desc: 'Finish a 5-day week ahead of the Classroom Index.',
      xp: 125,
      check: function (state) {
        if (!state.weekCompleted) return false;
        return computePortfolioTotals(state).totalValue > computeIndexValue(state);
      },
      progress: function (state) {
        const diff = computePortfolioTotals(state).totalValue - computeIndexValue(state);
        return (diff >= 0 ? '+$' : '-$') + Math.abs(diff).toFixed(0);
      }
    }
  ];

  const RANKS = [
    { level: 1, name: 'Observer', minXp: 0 },
    { level: 2, name: 'Apprentice', minXp: 100 },
    { level: 3, name: 'Market Analyst', minXp: 250 },
    { level: 4, name: 'Portfolio Strategist', minXp: 450 },
    { level: 5, name: 'Exchange Fellow', minXp: 700 }
  ];

  const QUIZ_QUESTIONS = [
    {
      id: 'price_vs_value',
      prompt: 'MegaMart trades at $221/share while GreenLeaf trades at $68/share. Which statement is true?',
      options: [
        'MegaMart is automatically riskier because each share costs more.',
        'Share price alone does not tell you risk or company quality — percentage change and volatility do.',
        'GreenLeaf is always a better bargain because $68 is smaller than $221.'
      ],
      correct: 1,
      explain: 'A stock’s dollar price depends on how many shares exist (and past splits). What matters for your $1,000 investment is percentage movement and business quality.'
    },
    {
      id: 'priced_in',
      prompt: 'A tech company announces 20% profit growth, yet its stock immediately drops 4%. Why can that happen?',
      options: [
        'The stock exchange software made a math error.',
        'Higher profits always cause stocks to fall.',
        'Investors were already expecting 25–30% growth, so the "good" news was a disappointment.'
      ],
      correct: 2,
      explain: 'Markets are forward-looking: prices reflect expectations before news arrives. When reality falls short of hype, traders sell ("buy the rumor, sell the news").'
    },
    {
      id: 'diversification',
      prompt: 'Why did the Classroom Index spread $2,500 into each of the 4 sectors instead of putting $10,000 into BioCore?',
      options: [
        'Diversification reduces the damage if one company suffers a surprise setback like a failed drug trial.',
        'Exchanges ban buying more than $2,500 of one stock.',
        'Putting all cash in one stock guarantees zero profit.'
      ],
      correct: 0,
      explain: 'One stock can boom faster, but it can also drop 15–20% on a single headline. Spreading across unrelated sectors smooths out severe losses.'
    }
  ];

  const TICKERS = ['TSPK', 'GRLE', 'MGMT', 'BCHE'];
  const HOURS = ['9:00am', '10:00am', '11:00am', '12:00pm', '1:00pm', '2:00pm', '3:00pm', '4:00pm'];
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const START_CASH = 10000;
  const MAX_CANDLES = 40;
  const WEEK_TOTAL_TICKS = (DAYS.length * HOURS.length) - 1; // 39 steps from Day 1 9am to Day 5 4pm
  const sectorSentimentDefaults = { tech: 1, energy: 1, retail: 1, pharma: 1 };

  function getRankForXp(xp) {
    const safeXp = Math.max(0, Number(xp) || 0);
    let current = RANKS[0];
    let next = null;
    for (let i = 0; i < RANKS.length; i++) {
      if (safeXp >= RANKS[i].minXp) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const span = next ? next.minXp - current.minXp : 1;
    const progressPct = next ? Math.min(100, Math.round(((safeXp - current.minXp) / span) * 100)) : 100;
    return { level: current.level, name: current.name, xp: safeXp, nextMinXp: next ? next.minXp : null, progressPct: progressPct };
  }

  function makeSeedSeries(def) {
    const ohlcHistory = [];
    const sparkHistory = [];
    let price = def.start;
    for (let i = 0; i < 18; i++) {
      const open = price;
      const close = Math.max(1, open + (Math.random() - 0.5) * open * def.vol * 1.2 + (def.start - open) * 0.02);
      const wickSwing = open * def.vol * (0.5 + Math.random() * 1.1);
      const high = Math.max(open, close) + wickSwing * Math.random();
      const low = Math.max(1, Math.min(open, close) - wickSwing * Math.random());
      const candle = { o: open, h: high, l: low, c: close };
      ohlcHistory.push(candle);
      sparkHistory.push(close);
      price = close;
    }
    return { price: price, ohlcHistory: ohlcHistory, sparkHistory: sparkHistory, currentCandle: { o: price, h: price, l: price, c: price } };
  }

  function buildState(scenarioId) {
    const activeScenario = SCENARIOS[scenarioId] ? scenarioId : 'sandbox';
    const companies = {};
    const indexShares = {};
    const allocationPerTicker = START_CASH / TICKERS.length;

    TICKERS.forEach(function (t) {
      const d = COMPANY_DEFS[t];
      const seeded = makeSeedSeries(d);
      companies[t] = Object.assign({}, d, {
        price: seeded.price,
        openRef: seeded.price,
        ohlcHistory: seeded.ohlcHistory,
        currentCandle: seeded.currentCandle,
        sparkHistory: seeded.sparkHistory,
        holdings: 0,
        avgCost: 0,
        markers: []
      });
      indexShares[t] = allocationPerTicker / seeded.price;
    });

    return {
      scenarioId: activeScenario,
      companies: companies,
      indexShares: indexShares,
      portfolioHistory: [START_CASH],
      indexHistory: [START_CASH],
      cash: START_CASH,
      day: 0,
      hour: 0,
      running: false,
      speed: 1,
      selected: 'TSPK',
      tickInterval: null,
      nextNewsIn: 3 + Math.floor(Math.random() * 2),
      tickCount: 0,
      weekCompleted: false,
      continueAfterBell: false,
      limitOrders: [],
      orderSeq: 1,
      sectorSentiment: Object.assign({}, sectorSentimentDefaults),
      /* Educational & gamification telemetry */
      realizedPnl: 0,
      tradeHistory: [],
      tradeCount: 0,
      buyCount: 0,
      sellCount: 0,
      limitOrderPlacedCount: 0,
      panicSellCount: 0,
      peakValue: START_CASH,
      maxDrawdownPct: 0,
      peakDiversification: 0,
      maxSectorsHeld: 0,
      alertMode: true,
      pendingAlert: null,
      alertsAnswered: 0,
      alertsCorrect: 0,
      alertStreak: 0,
      bestAlertStreak: 0,
      completedMissions: {},
      scriptedFired: {},
      usedNewsIndices: [],
      lastEventWasNegative: {}
    };
  }

  function computeIndexValue(state) {
    if (!state || !state.indexShares || !state.companies) return START_CASH;
    let total = 0;
    TICKERS.forEach(function (t) {
      const c = state.companies[t];
      const sh = state.indexShares[t] || 0;
      if (c) total += c.price * sh;
    });
    return total;
  }

  function computeDiversification(state) {
    const totals = computePortfolioTotals(state);
    const investedValue = totals.holdingsValue;
    const weights = totals.holdings.map(function (h) {
      const c = state.companies[h.ticker];
      return {
        ticker: h.ticker,
        name: c.name,
        sector: c.sector,
        color: c.color,
        value: h.value,
        pct: totals.totalValue > 0 ? (h.value / totals.totalValue) * 100 : 0,
        investedPct: investedValue > 0 ? (h.value / investedValue) * 100 : 0
      };
    }).sort(function (a, b) { return b.value - a.value; });

    const sectorCount = weights.length;
    if (investedValue <= 0) {
      return {
        score: 0,
        investedValue: 0,
        investedPct: 0,
        sectorCount: 0,
        maxWeightPct: 0,
        topTicker: null,
        label: 'All Cash (Uninvested)',
        tone: 'neutral',
        weights: []
      };
    }

    // Normalized HHI across invested positions: 1 stock = 0, 4 equal stocks = 100
    let hhi = 0;
    weights.forEach(function (w) {
      const share = w.value / investedValue;
      hhi += share * share;
    });
    const minHhi = 1 / TICKERS.length; // 0.25
    const score = Math.max(0, Math.min(100, Math.round(((1 - hhi) / (1 - minHhi)) * 100)));
    const maxWeightPct = weights[0].investedPct;
    let label = 'High Risk (Concentrated)';
    let tone = 'warn';
    if (score >= 80 && sectorCount >= 3) {
      label = 'Well Diversified';
      tone = 'good';
    } else if (score >= 45 && sectorCount >= 2) {
      label = 'Balanced Start';
      tone = 'mid';
    }

    return {
      score: score,
      investedValue: investedValue,
      investedPct: totals.totalValue > 0 ? (investedValue / totals.totalValue) * 100 : 0,
      sectorCount: sectorCount,
      maxWeightPct: maxWeightPct,
      topTicker: weights[0].ticker,
      label: label,
      tone: tone,
      weights: weights
    };
  }

  function recordPortfolioSnapshot(state) {
    const totals = computePortfolioTotals(state);
    const idxVal = computeIndexValue(state);
    state.portfolioHistory.push(totals.totalValue);
    state.indexHistory.push(idxVal);
    if (state.portfolioHistory.length > 80) state.portfolioHistory.shift();
    if (state.indexHistory.length > 80) state.indexHistory.shift();

    if (totals.totalValue > state.peakValue) state.peakValue = totals.totalValue;
    if (state.peakValue > 0) {
      const dd = ((state.peakValue - totals.totalValue) / state.peakValue) * 100;
      if (dd > state.maxDrawdownPct) state.maxDrawdownPct = dd;
    }

    const div = computeDiversification(state);
    if (div.score > state.peakDiversification) state.peakDiversification = div.score;
    if (div.sectorCount > state.maxSectorsHeld) state.maxSectorsHeld = div.sectorCount;
  }

  function applyTrade(state, action, ticker, shares, priceOverride) {
    const c = state && state.companies && state.companies[ticker];
    if (!c) return { ok: false, message: 'Unknown ticker.' };
    const count = parseInt(shares, 10) || 0;
    if (count <= 0) return { ok: false, message: 'Enter a valid number of shares.' };
    const executionPrice = priceOverride == null ? c.price : priceOverride;
    const cost = count * executionPrice;

    if (action === 'buy') {
      if (cost > state.cash) {
        return { ok: false, message: 'Not enough cash. Try fewer shares.' };
      }
      const prev = c.holdings * c.avgCost;
      c.holdings += count;
      c.avgCost = (prev + cost) / c.holdings;
      state.cash -= cost;
      state.tradeCount = (state.tradeCount || 0) + 1;
      state.buyCount = (state.buyCount || 0) + 1;

      const entry = {
        id: state.tradeCount,
        day: state.day + 1,
        time: HOURS[state.hour] || '9:00am',
        action: 'buy',
        ticker: ticker,
        shares: count,
        price: executionPrice,
        realizedPnl: null
      };
      state.tradeHistory = state.tradeHistory || [];
      state.tradeHistory.unshift(entry);
      if (state.tradeHistory.length > 40) state.tradeHistory.pop();

      c.markers = c.markers || [];
      c.markers.push({
        tick: state.tickCount,
        candleIdx: c.ohlcHistory.length - 1,
        price: executionPrice,
        type: 'buy',
        label: 'B',
        detail: 'Bought ' + count + ' ' + ticker + ' @ $' + executionPrice.toFixed(2)
      });
      if (c.markers.length > 30) c.markers.shift();

      const div = computeDiversification(state);
      if (div.score > (state.peakDiversification || 0)) state.peakDiversification = div.score;
      if (div.sectorCount > (state.maxSectorsHeld || 0)) state.maxSectorsHeld = div.sectorCount;

      return {
        ok: true,
        ticker: ticker,
        action: 'buy',
        shares: count,
        executionPrice: executionPrice,
        message: 'Bought ' + count + ' share' + (count > 1 ? 's' : '') + ' of ' + ticker + ' at $' + executionPrice.toFixed(2) + '.'
      };
    }

    if (count > c.holdings) {
      return {
        ok: false,
        message: 'You only own ' + c.holdings + ' share' + (c.holdings !== 1 ? 's' : '') + '. Sell less.'
      };
    }
    const realized = (executionPrice - c.avgCost) * count;
    const pctVsCost = c.avgCost > 0 ? ((executionPrice - c.avgCost) / c.avgCost) * 100 : 0;
    const sentiment = (state.sectorSentiment && state.sectorSentiment[c.sectorKey]) || 1;
    const isPanic = pctVsCost <= -4 && (sentiment < 0.96 || (state.lastEventWasNegative && state.lastEventWasNegative[ticker]));

    c.holdings -= count;
    if (c.holdings === 0) c.avgCost = 0;
    state.cash += cost;
    state.realizedPnl = (state.realizedPnl || 0) + realized;
    state.tradeCount = (state.tradeCount || 0) + 1;
    state.sellCount = (state.sellCount || 0) + 1;
    if (isPanic) state.panicSellCount = (state.panicSellCount || 0) + 1;

    const entry = {
      id: state.tradeCount,
      day: state.day + 1,
      time: HOURS[state.hour] || '9:00am',
      action: 'sell',
      ticker: ticker,
      shares: count,
      price: executionPrice,
      realizedPnl: realized,
      panic: isPanic
    };
    state.tradeHistory = state.tradeHistory || [];
    state.tradeHistory.unshift(entry);
    if (state.tradeHistory.length > 40) state.tradeHistory.pop();

    c.markers = c.markers || [];
    c.markers.push({
      tick: state.tickCount,
      candleIdx: c.ohlcHistory.length - 1,
      price: executionPrice,
      type: 'sell',
      label: 'S',
      detail: 'Sold ' + count + ' ' + ticker + ' @ $' + executionPrice.toFixed(2) + ' (' + (realized >= 0 ? '+$' : '-$') + Math.abs(realized).toFixed(2) + ')'
    });
    if (c.markers.length > 30) c.markers.shift();

    const plHint = realized >= 0
      ? ' (Gain: +$' + realized.toFixed(2) + ')'
      : ' (Loss: -$' + Math.abs(realized).toFixed(2) + (isPanic ? ' — sold during drop!' : '') + ')';

    return {
      ok: true,
      ticker: ticker,
      action: 'sell',
      shares: count,
      executionPrice: executionPrice,
      realizedPnl: realized,
      panic: isPanic,
      message: 'Sold ' + count + ' share' + (count > 1 ? 's' : '') + ' of ' + ticker + ' at $' + executionPrice.toFixed(2) + plHint
    };
  }

  function queueLimitOrder(state, spec) {
    const ticker = spec && spec.ticker ? spec.ticker : state.selected;
    const type = spec && spec.type;
    const price = Number(spec && spec.price);
    const shares = parseInt(spec && spec.shares, 10) || 0;
    const company = state && state.companies && state.companies[ticker];
    if (!company || (type !== 'buy' && type !== 'sell')) {
      return { ok: false, message: 'Unknown order target.' };
    }
    if (!(price > 0) || shares <= 0) {
      return { ok: false, message: 'Enter a valid price and share count.' };
    }
    if (type === 'buy' && price * shares > state.cash) {
      return { ok: false, message: 'This buy limit would cost more cash than you have.' };
    }
    if (type === 'sell' && shares > company.holdings) {
      return {
        ok: false,
        message: 'You only own ' + company.holdings + ' share' + (company.holdings === 1 ? '' : 's') + ' of ' + ticker + '.'
      };
    }

    const order = {
      id: state.orderSeq++,
      ticker: ticker,
      type: type,
      price: price,
      shares: shares
    };
    state.limitOrders.push(order);
    state.limitOrderPlacedCount = (state.limitOrderPlacedCount || 0) + 1;
    return {
      ok: true,
      order: order,
      message: 'Queued ' + type.toUpperCase() + ' ' + shares + ' ' + ticker + ' @ $' + price.toFixed(2) + '.'
    };
  }

  function cancelLimitOrderById(state, id) {
    const before = state.limitOrders.length;
    state.limitOrders = state.limitOrders.filter(function (order) { return order.id !== id; });
    return state.limitOrders.length !== before;
  }

  function evaluateLimitOrders(state) {
    const executed = [];
    const expired = [];
    state.limitOrders = state.limitOrders.filter(function (order) {
      const currentPrice = state.companies[order.ticker].price;
      const triggered = order.type === 'buy' ? currentPrice <= order.price : currentPrice >= order.price;
      if (!triggered) return true;
      if (order.type === 'buy' && order.shares * currentPrice > state.cash) {
        expired.push({ order: order, reason: 'Buy limit for ' + order.ticker + ' expired: cash is now too low.' });
        return false;
      }
      if (order.type === 'sell' && order.shares > state.companies[order.ticker].holdings) {
        expired.push({ order: order, reason: 'Sell limit for ' + order.ticker + ' expired: shares are no longer available.' });
        return false;
      }
      const trade = applyTrade(state, order.type, order.ticker, order.shares, currentPrice);
      executed.push({ order: order, executionPrice: currentPrice, trade: trade });
      return false;
    });
    return { executed: executed, expired: expired };
  }

  function computePortfolioTotals(state) {
    let holdingsValue = 0;
    const holdings = [];
    TICKERS.forEach(function (t) {
      const c = state.companies[t];
      if (!c) return;
      if (c.holdings > 0) {
        const value = c.holdings * c.price;
        holdingsValue += value;
        holdings.push({
          ticker: t,
          shares: c.holdings,
          price: c.price,
          avgCost: c.avgCost,
          value: value,
          pnl: (c.price - c.avgCost) * c.holdings,
          pnlPct: c.avgCost > 0 ? ((c.price - c.avgCost) / c.avgCost) * 100 : 0
        });
      }
    });
    const totalValue = state.cash + holdingsValue;
    const totalPnl = totalValue - START_CASH;
    const totalPnlPct = (totalPnl / START_CASH) * 100;
    return {
      holdingsValue: holdingsValue,
      totalValue: totalValue,
      totalPnl: totalPnl,
      totalPnlPct: totalPnlPct,
      holdings: holdings
    };
  }

  function pickNextNewsEvent(state) {
    const scenario = SCENARIOS[state.scenarioId] || SCENARIOS.sandbox;
    if (scenario.scriptedEvents && scenario.scriptedEvents.length) {
      for (let idx = 0; idx < scenario.scriptedEvents.length; idx++) {
        const ev = scenario.scriptedEvents[idx];
        const key = state.scenarioId + ':' + ev.tick;
        if (!state.scriptedFired[key] && state.tickCount >= ev.tick) {
          state.scriptedFired[key] = true;
          return Object.assign({}, ev, { scripted: true });
        }
      }
    }

    // Check if there is a due dynamic news event
    if (state.nextNewsIn > 0) return null;

    if (state.usedNewsIndices.length >= NEWS_POOL.length) {
      state.usedNewsIndices = [];
    }
    const available = [];
    for (let i = 0; i < NEWS_POOL.length; i++) {
      if (state.usedNewsIndices.indexOf(i) === -1) available.push(i);
    }
    const chosenIndex = available[Math.floor(Math.random() * available.length)];
    state.usedNewsIndices.push(chosenIndex);
    const chosen = NEWS_POOL[chosenIndex];
    return Object.assign({}, chosen, { scripted: false });
  }

  function classifyImpact(impact) {
    if (impact >= 0.018) return 'up';
    if (impact <= -0.018) return 'down';
    return 'flat';
  }

  function evaluateMissions(state) {
    const newlyCompleted = [];
    const list = MISSIONS.map(function (m) {
      const wasDone = Boolean(state.completedMissions && state.completedMissions[m.id]);
      const isNowDone = wasDone || Boolean(m.check(state));
      if (!wasDone && isNowDone) {
        state.completedMissions[m.id] = true;
        newlyCompleted.push(m);
      }
      return {
        id: m.id,
        icon: m.icon,
        title: m.title,
        desc: m.desc,
        xp: m.xp,
        done: isNowDone,
        progress: m.progress(state)
      };
    });
    return {
      newlyCompleted: newlyCompleted,
      all: list,
      doneCount: list.filter(function (m) { return m.done; }).length,
      totalCount: list.length
    };
  }

  function gradeFromScore(score) {
    if (score >= 88) return 'A';
    if (score >= 76) return 'B';
    if (score >= 62) return 'C';
    if (score >= 48) return 'D';
    return 'Needs Practice';
  }

  function buildWeekReport(state) {
    const totals = computePortfolioTotals(state);
    const indexValue = computeIndexValue(state);
    const indexPnl = indexValue - START_CASH;
    const indexPnlPct = (indexPnl / START_CASH) * 100;
    const alpha = totals.totalValue - indexValue;
    const alphaPct = totals.totalPnlPct - indexPnlPct;
    const beatIndex = totals.totalValue > indexValue;
    const div = computeDiversification(state);
    const scenario = SCENARIOS[state.scenarioId] || SCENARIOS.sandbox;

    const riskScore = Math.min(100, Math.round(
      state.peakDiversification * 0.65 +
      (state.maxDrawdownPct <= 4 ? 35 : state.maxDrawdownPct <= 8 ? 25 : state.maxDrawdownPct <= 14 ? 15 : 8)
    ));
    const readingScore = state.alertsAnswered > 0
      ? Math.round((state.alertsCorrect / state.alertsAnswered) * 100)
      : (state.tradeCount > 0 ? 60 : 50);
    const disciplineScore = Math.max(30, Math.min(100,
      82
      - state.panicSellCount * 18
      + (state.limitOrderPlacedCount > 0 ? 14 : 0)
      - (state.tradeCount > 18 ? 14 : state.tradeCount > 12 ? 6 : 0)
    ));

    const coaching = [];
    if (state.peakDiversification >= 75) {
      coaching.push('Strong diversification: you spread risk across sectors instead of betting everything on one headline.');
    } else if (state.buyCount === 0) {
      coaching.push('You stayed in 100% cash — safe from drops, but notice how cash misses out when companies grow (or falls behind inflation in real life).');
    } else {
      coaching.push('Your peak diversification was ' + state.peakDiversification + '/100. Spreading capital across 3–4 sectors cushions surprise drops.');
    }

    if (beatIndex) {
      coaching.push('You beat the passive Classroom Index by $' + Math.abs(alpha).toFixed(2) + ' (' + (alphaPct >= 0 ? '+' : '') + alphaPct.toFixed(2) + '%). Ask yourself: was it your strategy, luck on a big headline, or both?');
    } else {
      coaching.push('The passive Classroom Index finished $' + Math.abs(alpha).toFixed(2) + ' ahead. Even professional Wall Street fund managers lose to a simple index fund most years!');
    }

    if (state.panicSellCount > 0) {
      coaching.push('You panic-sold ' + state.panicSellCount + ' time' + (state.panicSellCount > 1 ? 's' : '') + ' during a drop. Notice whether prices later stabilized or bounced back.');
    } else if (state.scenarioId === 'crash') {
      coaching.push('Steady hands! You avoided panic-selling through the crash scenario — one of the hardest skills in real investing.');
    }

    if (state.tradeCount > 16) {
      coaching.push('Overtrading alert (' + state.tradeCount + ' trades): in real markets, bid-ask spreads, taxes, and slippage slowly eat active profits.');
    }

    let reflectionPrompt = 'What was the single best or worst trade you made this week, and did news or emotion drive it?';
    if (state.scenarioId === 'hype') {
      reflectionPrompt = 'Find one moment where good news dropped a price (or bad news raised it). Why do markets react to surprises rather than raw headlines?';
    } else if (state.scenarioId === 'crash') {
      reflectionPrompt = 'During the mid-week credit freeze, what did your instincts tell you to do? How would diversification change how you slept at night?';
    } else if (!beatIndex) {
      reflectionPrompt = 'Why do you think a boring equal-weight Index Fund beat your active trading this week?';
    }

    const steadyHandsEarned = state.scenarioId === 'crash' && state.panicSellCount === 0 && state.weekCompleted;

    return {
      scenario: scenario,
      finalValue: totals.totalValue,
      totalPnl: totals.totalPnl,
      totalPnlPct: totals.totalPnlPct,
      indexValue: indexValue,
      indexPnl: indexPnl,
      indexPnlPct: indexPnlPct,
      alpha: alpha,
      alphaPct: alphaPct,
      beatIndex: beatIndex,
      realizedPnl: state.realizedPnl,
      peakDiversification: state.peakDiversification,
      currentDiversification: div.score,
      maxSectorsHeld: state.maxSectorsHeld,
      maxDrawdownPct: state.maxDrawdownPct,
      tradeCount: state.tradeCount,
      panicSellCount: state.panicSellCount,
      limitOrderPlacedCount: state.limitOrderPlacedCount,
      alertsAnswered: state.alertsAnswered,
      alertsCorrect: state.alertsCorrect,
      overtradingWarning: state.tradeCount > 16,
      steadyHandsEarned: steadyHandsEarned,
      grades: {
        risk: gradeFromScore(riskScore),
        reading: gradeFromScore(readingScore),
        discipline: gradeFromScore(disciplineScore)
      },
      coaching: coaching,
      reflectionPrompt: reflectionPrompt
    };
  }

  return {
    COMPANY_DEFS: COMPANY_DEFS,
    NEWS_POOL: NEWS_POOL,
    SCENARIOS: SCENARIOS,
    SCENARIO_ORDER: SCENARIO_ORDER,
    MISSIONS: MISSIONS,
    RANKS: RANKS,
    QUIZ_QUESTIONS: QUIZ_QUESTIONS,
    TICKERS: TICKERS,
    HOURS: HOURS,
    DAYS: DAYS,
    START_CASH: START_CASH,
    MAX_CANDLES: MAX_CANDLES,
    WEEK_TOTAL_TICKS: WEEK_TOTAL_TICKS,
    sectorSentimentDefaults: sectorSentimentDefaults,
    getRankForXp: getRankForXp,
    makeSeedSeries: makeSeedSeries,
    buildState: buildState,
    computeIndexValue: computeIndexValue,
    computeDiversification: computeDiversification,
    recordPortfolioSnapshot: recordPortfolioSnapshot,
    applyTrade: applyTrade,
    queueLimitOrder: queueLimitOrder,
    cancelLimitOrderById: cancelLimitOrderById,
    evaluateLimitOrders: evaluateLimitOrders,
    computePortfolioTotals: computePortfolioTotals,
    pickNextNewsEvent: pickNextNewsEvent,
    classifyImpact: classifyImpact,
    evaluateMissions: evaluateMissions,
    buildWeekReport: buildWeekReport
  };
});
