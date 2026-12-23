/**
 * Pure game-theory solver, tournament engine, sequential game models,
 * and mechanism design (auction & Gale-Shapley matching) algorithms.
 * UMD module exported as `window.GameTheoryCore` and `module.exports`.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.GameTheoryCore = api;
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PRESETS = {
    pd: {
      name: 'Prisoner’s Dilemma',
      story: 'Makerspace cleanup: helping costs effort, while a clean room benefits both. Temptation to hold back (5 > 3) and fear of working alone (1 > 0) collide.',
      rowPlayer: 'You',
      colPlayer: 'Partner',
      rowTitle: 'You ↓',
      colTitle: 'Partner →',
      rows: ['Help', 'Hold back'],
      cols: ['Help', 'Hold back'],
      matrix: [
        [[3, 3], [0, 5]],
        [[5, 0], [1, 1]]
      ],
      takeaway: 'Both players have a strictly dominant action (Hold back), trapping them at (1, 1) even though mutual Help (3, 3) makes both strictly better off.',
      transforms: [
        {
          id: 'pd-stag',
          label: '+2 Teamwork bonus (→ Stag Hunt)',
          matrix: [[ [5, 5], [0, 5] ], [ [5, 0], [1, 1] ]]
        },
        {
          id: 'pd-guilt',
          label: '−2 Guilt cost for holding back',
          matrix: [[ [3, 3], [0, 3] ], [ [3, 0], [-1, -1] ]]
        },
        {
          id: 'pd-double',
          label: 'Raise stakes 2×',
          matrix: [[ [6, 6], [0, 10] ], [ [10, 0], [2, 2] ]]
        }
      ]
    },
    stag: {
      name: 'Stag Hunt (Assurance Game)',
      story: 'Robotics build vs. solo worksheet: building a joint robot pays (4, 4) only if both commit. Working solo pays a guaranteed 2, even if your partner bails.',
      rowPlayer: 'You',
      colPlayer: 'Partner',
      rowTitle: 'You ↓',
      colTitle: 'Partner →',
      rows: ['Team build', 'Solo task'],
      cols: ['Team build', 'Solo task'],
      matrix: [
        [[4, 4], [0, 3]],
        [[3, 0], [2, 2]]
      ],
      takeaway: 'Two pure Nash equilibria exist: (Team build, Team build) and (Solo task, Solo task). Greed is not the problem here—lack of mutual assurance is.',
      transforms: [
        {
          id: 'stag-insurance',
          label: '+2 Backup safety net (Solo fallback)',
          matrix: [[ [4, 4], [2, 3] ], [ [3, 2], [2, 2] ]]
        },
        {
          id: 'stag-tempt',
          label: '+2 Temptation to coast (→ Dilemma)',
          matrix: [[ [4, 4], [0, 5] ], [ [5, 0], [2, 2] ]]
        }
      ]
    },
    coord: {
      name: 'Pure Coordination',
      story: 'Shared file format: neither teammate cares whether you pick Format A or Format B—only that you match each other so the project compiles.',
      rowPlayer: 'You',
      colPlayer: 'Partner',
      rowTitle: 'You ↓',
      colTitle: 'Partner →',
      rows: ['Format A', 'Format B'],
      cols: ['Format A', 'Format B'],
      matrix: [
        [[2, 2], [0, 0]],
        [[0, 0], [2, 2]]
      ],
      takeaway: 'Both matched outcomes are Nash equilibria and Pareto efficient. A quick message or shared standard settles it because neither side gains from breaking the agreement.',
      transforms: [
        {
          id: 'coord-focal',
          label: 'Make Format A slightly better (+1)',
          matrix: [[ [3, 3], [0, 0] ], [ [0, 0], [2, 2] ]]
        },
        {
          id: 'coord-bos',
          label: 'Asymmetric preference (Battle of Standards)',
          matrix: [[ [3, 2], [0, 0] ], [ [0, 0], [2, 3] ]]
        }
      ]
    },
    chicken: {
      name: 'Hawk–Dove / Chicken',
      story: 'Narrow bridge merge: yielding lets the other driver pass first (1, 4), yielding together shares time (2, 2), and both pushing forward crashes (-3, -3).',
      rowPlayer: 'You',
      colPlayer: 'Other driver',
      rowTitle: 'You ↓',
      colTitle: 'Other driver →',
      rows: ['Yield', 'Push forward'],
      cols: ['Yield', 'Push forward'],
      matrix: [
        [[2, 2], [1, 4]],
        [[4, 1], [-3, -3]]
      ],
      takeaway: 'Anti-coordination: the best response is the opposite of your rival. Two asymmetric pure equilibria exist, plus a risky mixed equilibrium where crashes still happen.',
      transforms: [
        {
          id: 'chicken-mild',
          label: 'Lower crash penalty (−3 → −1)',
          matrix: [[ [2, 2], [1, 4] ], [ [4, 1], [-1, -1] ]]
        },
        {
          id: 'chicken-sign',
          label: 'Fine for pushing into occupied bridge',
          matrix: [[ [2, 2], [1, 1] ], [ [1, 1], [-5, -5] ]]
        }
      ]
    },
    zero: {
      name: 'Penalty Kick (Zero-Sum)',
      story: 'Kicker vs. goalkeeper: the kicker wants to shoot opposite the dive (+1, -1); the goalkeeper wants to match the kick (-1, +1). Total points always sum to 0.',
      rowPlayer: 'Kicker',
      colPlayer: 'Keeper',
      rowTitle: 'Kicker ↓',
      colTitle: 'Keeper →',
      rows: ['Kick Left', 'Kick Right'],
      cols: ['Dive Left', 'Dive Right'],
      matrix: [
        [[-1, 1], [1, -1]],
        [[1, -1], [-1, 1]]
      ],
      takeaway: 'Zero pure Nash equilibria exist because any predictable pattern is exploited. Only a 50% / 50% mixed strategy prevents the opponent from gaining an edge.',
      transforms: [
        {
          id: 'zero-strong-right',
          label: 'Kicker stronger shooting Right (+2)',
          matrix: [[ [-1, 1], [1, -1] ], [ [2, -2], [-1, 1] ]]
        }
      ]
    }
  };

  /**
   * Solve a 2x2 payoff matrix for best responses, dominance, pure/mixed Nash equilibria, and Pareto efficiency.
   */
  function solve2x2(matrix) {
    const a00 = matrix[0][0][0], a01 = matrix[0][1][0], a10 = matrix[1][0][0], a11 = matrix[1][1][0];
    const b00 = matrix[0][0][1], b01 = matrix[0][1][1], b10 = matrix[1][0][1], b11 = matrix[1][1][1];

    const rowBR = [
      a00 === a10 ? [0, 1] : [a00 > a10 ? 0 : 1],
      a01 === a11 ? [0, 1] : [a01 > a11 ? 0 : 1]
    ];
    const colBR = [
      b00 === b01 ? [0, 1] : [b00 > b01 ? 0 : 1],
      b10 === b11 ? [0, 1] : [b10 > b11 ? 0 : 1]
    ];

    let rowDom = null;
    if (a00 > a10 && a01 > a11) rowDom = 0;
    else if (a10 > a00 && a11 > a01) rowDom = 1;

    let colDom = null;
    if (b00 > b01 && b10 > b11) colDom = 0;
    else if (b01 > b00 && b11 > b10) colDom = 1;

    let rowWeakDom = null;
    if (rowDom === null) {
      if (a00 >= a10 && a01 >= a11 && (a00 > a10 || a01 > a11)) rowWeakDom = 0;
      else if (a10 >= a00 && a11 >= a01 && (a10 > a00 || a11 > a01)) rowWeakDom = 1;
    }

    let colWeakDom = null;
    if (colDom === null) {
      if (b00 >= b01 && b10 >= b11 && (b00 > b01 || b10 > b11)) colWeakDom = 0;
      else if (b01 >= b00 && b11 >= b10 && (b01 > b00 || b11 > b10)) colWeakDom = 1;
    }

    const pureNE = [];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        if (rowBR[c].includes(r) && colBR[r].includes(c)) pureNE.push([r, c]);
      }
    }

    const denomQ = (a00 - a01 - a10 + a11);
    const denomP = (b00 - b10 - b01 + b11);
    let mixed = null;
    if (denomQ !== 0 && denomP !== 0) {
      const q = (a11 - a01) / denomQ;
      const p = (b11 - b10) / denomP;
      if (p > 0 && p < 1 && q > 0 && q < 1) {
        const euRow = p * (q * a00 + (1 - q) * a01) + (1 - p) * (q * a10 + (1 - q) * a11);
        const euCol = q * (p * b00 + (1 - p) * b10) + (1 - q) * (p * b01 + (1 - p) * b11);
        mixed = { p, q, euRow, euCol };
      }
    }

    const pareto = [];
    const cells = [[0, 0], [0, 1], [1, 0], [1, 1]];
    for (const [r, c] of cells) {
      const [u1, u2] = matrix[r][c];
      const dominated = cells.some(([r2, c2]) => {
        const [v1, v2] = matrix[r2][c2];
        return v1 >= u1 && v2 >= u2 && (v1 > u1 || v2 > u2);
      });
      if (!dominated) pareto.push([r, c]);
    }

    return { rowBR, colBR, rowDom, colDom, rowWeakDom, colWeakDom, pureNE, mixed, pareto };
  }

  /**
   * Inspect unilateral deviation incentives for a given cell [r, c].
   */
  function inspectCell(matrix, r, c) {
    const analysis = solve2x2(matrix);
    const [uRow, uCol] = matrix[r][c];
    const altRow = matrix[1 - r][c][0];
    const altCol = matrix[r][1 - c][1];
    return {
      r,
      c,
      uRow,
      uCol,
      altRow,
      altCol,
      rowGain: altRow - uRow,
      colGain: altCol - uCol,
      isNash: analysis.pureNE.some(([nr, nc]) => nr === r && nc === c),
      isPareto: analysis.pareto.some(([pr, pc]) => pr === r && pc === c)
    };
  }

  /**
   * Expected payoff for each row action given Column player plays Col 0 with probability q.
   */
  function expectedPayoffsVsMix(matrix, q) {
    const row0 = q * matrix[0][0][0] + (1 - q) * matrix[0][1][0];
    const row1 = q * matrix[1][0][0] + (1 - q) * matrix[1][1][0];
    return { row0, row1 };
  }

  /* ================================================================
     Repeated-Dilemma Strategies & Tournament Engine
     ================================================================ */
  const STRATEGIES = {
    mirror: {
      name: 'Tit for Tat',
      style: 'Nice · Provocable · Forgiving',
      choose: (myHist, oppHist) => (oppHist.length === 0 ? 'help' : oppHist[oppHist.length - 1])
    },
    tf2t: {
      name: 'Tit for Two Tats',
      style: 'Nice · Very Forgiving',
      choose: (myHist, oppHist) => {
        const n = oppHist.length;
        if (n >= 2 && oppHist[n - 1] === 'hold' && oppHist[n - 2] === 'hold') return 'hold';
        return 'help';
      }
    },
    grim: {
      name: 'Grim Trigger',
      style: 'Nice · Unforgiving',
      choose: (myHist, oppHist) => (oppHist.includes('hold') ? 'hold' : 'help')
    },
    pavlov: {
      name: 'Pavlov (Win-Stay)',
      style: 'Nice · Opportunistic',
      choose: (myHist, oppHist) => {
        const n = myHist.length;
        if (n === 0) return 'help';
        return oppHist[n - 1] === 'help' ? myHist[n - 1] : (myHist[n - 1] === 'help' ? 'hold' : 'help');
      }
    },
    stft: {
      name: 'Suspicious Tit for Tat',
      style: 'Unkind · Provocable · Forgiving',
      choose: (myHist, oppHist) => (oppHist.length === 0 ? 'hold' : oppHist[oppHist.length - 1])
    },
    help: {
      name: 'Always Help',
      style: 'Unconditionally Nice',
      choose: () => 'help'
    },
    hold: {
      name: 'Always Hold Back',
      style: 'Always Exploitative',
      choose: () => 'hold'
    },
    random: {
      name: 'Coin Flip (50/50)',
      style: 'Unpredictable · Noisy',
      choose: (myHist, oppHist, rng) => ((typeof rng === 'function' ? rng() : 0.5) < 0.5 ? 'help' : 'hold')
    }
  };

  function pdPayoff(a, b) {
    if (a === 'help') return b === 'help' ? [3, 3] : [0, 5];
    return b === 'help' ? [5, 0] : [1, 1];
  }

  function strategyNextHint(key, partnerObsHist, yourObsHist) {
    const n = yourObsHist.length;
    if (n === 0) return '';
    const lastYou = yourObsHist[n - 1];
    const lastPartner = partnerObsHist[n - 1];
    if (key === 'mirror' || key === 'stft') {
      return `Next round, ${STRATEGIES[key].name} will mirror your last move (${lastYou === 'help' ? 'Help' : 'Hold back'}).`;
    }
    if (key === 'tf2t') {
      const twoHolds = n >= 2 && yourObsHist[n - 1] === 'hold' && yourObsHist[n - 2] === 'hold';
      if (twoHolds) return 'Next round, Tit for Two Tats will hold back because you held back twice in a row.';
      if (lastYou === 'hold') return 'Next round, Tit for Two Tats will forgive this single hold-back and still help.';
      return 'Next round, Tit for Two Tats will help.';
    }
    if (key === 'grim') {
      return yourObsHist.includes('hold')
        ? 'Grim Trigger is locked: because you held back once, it will hold back on every remaining round.'
        : 'Grim Trigger has seen no betrayal yet, so it will help next round.';
    }
    if (key === 'pavlov') {
      const lastPts = pdPayoff(lastPartner, lastYou)[0];
      const nextMove = lastYou === 'help' ? lastPartner : (lastPartner === 'help' ? 'hold' : 'help');
      return `Partner scored ${lastPts} (${lastPts >= 3 ? 'win → stay' : 'loss → switch'}), so Pavlov plans to ${nextMove === 'help' ? 'help' : 'hold back'} next round.`;
    }
    if (key === 'help') return 'Next round, Always Help will help unconditionally.';
    if (key === 'hold') return 'Next round, Always Hold Back will hold back unconditionally.';
    if (key === 'random') return 'Next round, Coin Flip chooses Help or Hold back with 50/50 odds.';
    return '';
  }

  function seededRng(init) {
    let s = init >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function playPair(keyA, keyB, rounds, noise, seedBase) {
    const stratA = STRATEGIES[keyA];
    const stratB = STRATEGIES[keyB];
    const needsTrials = noise > 0 || keyA === 'random' || keyB === 'random';
    const trials = needsTrials ? 12 : 1;
    let totalA = 0;
    let totalB = 0;

    for (let t = 0; t < trials; t++) {
      const rng = seededRng((seedBase || 1) + t * 7919);
      const histA = [];
      const histB = [];
      for (let r = 0; r < rounds; r++) {
        let moveA = stratA.choose(histA, histB, rng);
        let moveB = stratB.choose(histB, histA, rng);
        if (noise > 0 && rng() < noise) moveA = moveA === 'help' ? 'hold' : 'help';
        if (noise > 0 && rng() < noise) moveB = moveB === 'help' ? 'hold' : 'help';
        const [pA, pB] = pdPayoff(moveA, moveB);
        totalA += pA;
        totalB += pB;
        histA.push(moveA);
        histB.push(moveB);
      }
    }
    return [totalA / (trials * rounds), totalB / (trials * rounds)];
  }

  function buildPayoffMatrix(keys, rounds, noise) {
    const n = keys.length;
    const avg = Array.from({ length: n }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        const [a, b] = playPair(keys[i], keys[j], rounds, noise, (i + 1) * 131 + (j + 1) * 977);
        avg[i][j] = a;
        avg[j][i] = b;
      }
    }
    return avg;
  }

  function summarizeRoundRobin(keys, matrix) {
    const n = keys.length;
    const rows = keys.map((key, i) => {
      const mean = matrix[i].reduce((sum, v) => sum + v, 0) / n;
      let wins = 0;
      let ties = 0;
      let losses = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const diff = matrix[i][j] - matrix[j][i];
        if (diff > 1e-6) wins++;
        else if (diff < -1e-6) losses++;
        else ties++;
      }
      return {
        index: i,
        key,
        name: STRATEGIES[key].name,
        style: STRATEGIES[key].style,
        score: mean,
        wins,
        ties,
        losses
      };
    }).sort((a, b) => b.score - a.score);

    const paradoxDetected = rows.length > 0 && rows[0].wins === 0;
    return { rows, paradoxDetected };
  }

  function runEvolution(matrix, keys, generations) {
    const gens = generations || 12;
    let shares = Array(keys.length).fill(1 / keys.length);
    const history = [shares.slice()];

    for (let g = 0; g < gens; g++) {
      const fitness = shares.map((_, i) =>
        shares.reduce((acc, sJ, j) => acc + sJ * matrix[i][j], 0)
      );
      const avgFit = shares.reduce((acc, sI, i) => acc + sI * fitness[i], 0) || 1;
      shares = shares.map((sI, i) => (sI * fitness[i]) / avgFit);
      history.push(shares.slice());
    }

    return { history, finalShares: shares, generations: gens };
  }

  /* ================================================================
     Sequential Game Trees & Backward Induction Models
     ================================================================ */
  function getSequentialModel(scenario, toggleOn) {
    if (scenario === 'entry') {
      const warPayoff = toggleOn ? [-1, 3] : [-1, -1];
      const spneBranch = toggleOn ? 'out' : 'enter-share';
      const incumbentBest = toggleOn ? 'war' : 'share';
      return {
        scenario: 'entry',
        toggleLabel: 'Add Binding Commitment (Schelling device)',
        warPayoff,
        spneBranch,
        incumbentBest,
        leaves: {
          out: [0, 4],
          'enter-share': [2, 2],
          'enter-war': warPayoff
        }
      };
    }

    if (scenario === 'ultimatum') {
      // With fairness/inequity aversion toggled on, accepting a harsh 9/1 split imposes a -2 dignity cost on Responder (effective 1 - 2 = -1 < 0 reject).
      const spneBranch = toggleOn ? '73-acc' : '91-acc';
      const accept91 = toggleOn ? [9, -1] : [9, 1];
      return {
        scenario: 'ultimatum',
        toggleLabel: 'Add Fairness Preference (Dignity cost on 9/1)',
        spneBranch,
        fairnessActive: Boolean(toggleOn),
        offers: [
          { id: '91', label: 'Offer 9 / 1', acc: [9, 1], effAcc: accept91, rej: [0, 0], responderAccepts: !toggleOn },
          { id: '73', label: 'Offer 7 / 3', acc: [7, 3], effAcc: [7, 3], rej: [0, 0], responderAccepts: true },
          { id: '55', label: 'Offer 5 / 5', acc: [5, 5], effAcc: [5, 5], rej: [0, 0], responderAccepts: true }
        ]
      };
    }

    // Trust / Investment Game
    const keepAllPayoff = toggleOn ? [0, 5] : [0, 12];
    const trusteeBest = toggleOn ? 'split' : 'betray';
    const spneBranch = toggleOn ? 'invest-split' : 'keep';
    return {
      scenario: 'trust',
      toggleLabel: 'Add Repeated Reputation Stakes (−7 betrayal penalty)',
      keepAllPayoff,
      trusteeBest,
      spneBranch,
      leaves: {
        keep: [4, 4],
        'invest-split': [6, 6],
        'invest-betray': keepAllPayoff
      }
    };
  }

  /* ================================================================
     Mechanism Design 1: Auctions (First-Price vs. Vickrey Second-Price)
     ================================================================ */
  function evaluateAuctionBid(rule, trueValue, bid) {
    // Deterministic distribution of 91 rival highest bids from $40 to $130 (step $1).
    let wins = 0;
    let priceSum = 0;
    let surplusSum = 0;
    let overpayCount = 0;
    let missedWinCount = 0;
    const totalRivals = 91;

    for (let rival = 40; rival <= 130; rival++) {
      if (bid > rival) {
        const price = rule === 'second' ? rival : bid;
        const surplus = trueValue - price;
        wins += 1;
        priceSum += price;
        surplusSum += surplus;
        if (price > trueValue) overpayCount += 1;
      } else if (bid === rival) {
        const price = rule === 'second' ? rival : bid;
        const surplus = trueValue - price;
        wins += 0.5;
        priceSum += 0.5 * price;
        surplusSum += 0.5 * surplus;
        if (price > trueValue) overpayCount += 0.5;
      } else {
        if (rival < trueValue) missedWinCount += 1;
      }
    }

    return {
      bid,
      winRate: wins / totalRivals,
      avgPricePaid: wins > 0 ? priceSum / wins : 0,
      avgSurplus: surplusSum / totalRivals,
      overpayCount,
      missedWinCount
    };
  }

  function simulateAuction(opts) {
    const rule = opts && opts.rule === 'first' ? 'first' : 'second';
    const trueValue = opts && Number.isFinite(opts.trueValue) ? opts.trueValue : 100;
    const bid = opts && Number.isFinite(opts.bid) ? opts.bid : 100;

    const current = evaluateAuctionBid(rule, trueValue, bid);
    const curve = [];
    let optimalBid = 50;
    let optimalSurplus = -Infinity;

    for (let b = 50; b <= 140; b += 5) {
      const point = evaluateAuctionBid(rule, trueValue, b);
      curve.push(point);
      if (point.avgSurplus > optimalSurplus + 1e-9) {
        optimalSurplus = point.avgSurplus;
        optimalBid = b;
      }
    }

    return {
      rule,
      trueValue,
      bid,
      winRate: current.winRate,
      avgPricePaid: current.avgPricePaid,
      avgSurplus: current.avgSurplus,
      overpayCount: current.overpayCount,
      missedWinCount: current.missedWinCount,
      optimalBid,
      optimalSurplus,
      curve
    };
  }

  /* ================================================================
     Mechanism Design 2: Gale-Shapley Deferred Acceptance
     ================================================================ */
  const DEFAULT_MATCHING_CASE = {
    students: ['Maya', 'Noah', 'Priya'],
    clubs: ['Robotics', 'Debate', 'Studio'],
    studentPrefs: {
      Maya: ['Robotics', 'Debate', 'Studio'],
      Noah: ['Robotics', 'Studio', 'Debate'],
      Priya: ['Debate', 'Robotics', 'Studio']
    },
    clubPrefs: {
      Robotics: ['Priya', 'Noah', 'Maya'],
      Debate: ['Maya', 'Priya', 'Noah'],
      Studio: ['Noah', 'Maya', 'Priya']
    }
  };

  function findBlockingPairs(matching, studentPrefs, clubPrefs) {
    const clubToStudent = {};
    Object.entries(matching).forEach(([student, club]) => {
      if (club) clubToStudent[club] = student;
    });

    const blocking = [];
    Object.keys(studentPrefs).forEach(student => {
      const assignedClub = matching[student];
      const sList = studentPrefs[student];
      const assignedRank = assignedClub ? sList.indexOf(assignedClub) : Infinity;

      sList.forEach((club, rank) => {
        if (rank >= assignedRank) return;
        const cList = clubPrefs[club];
        const currentHolder = clubToStudent[club] || null;
        const holderRank = currentHolder ? cList.indexOf(currentHolder) : Infinity;
        const studentRank = cList.indexOf(student);
        if (studentRank !== -1 && studentRank < holderRank) {
          blocking.push({ student, club });
        }
      });
    });

    return blocking;
  }

  function runGaleShapley(studentPrefs, clubPrefs) {
    const students = Object.keys(studentPrefs);
    const clubs = Object.keys(clubPrefs);
    const nextIdx = {};
    students.forEach(s => { nextIdx[s] = 0; });

    const heldByClub = {};
    clubs.forEach(c => { heldByClub[c] = null; });

    const freeStudents = new Set(students);
    const steps = [];
    let round = 0;

    while (freeStudents.size > 0 && round < 20) {
      round++;
      const proposals = [];
      const rejections = [];
      const incoming = {};
      clubs.forEach(c => { incoming[c] = []; });

      [...freeStudents].forEach(student => {
        const list = studentPrefs[student] || [];
        if (nextIdx[student] >= list.length) {
          freeStudents.delete(student);
          return;
        }
        const target = list[nextIdx[student]++];
        proposals.push({ student, club: target });
        incoming[target].push(student);
      });

      if (proposals.length === 0) break;

      clubs.forEach(club => {
        const candidates = incoming[club].slice();
        if (heldByClub[club]) candidates.push(heldByClub[club]);
        if (candidates.length === 0) return;

        const pref = clubPrefs[club];
        candidates.sort((a, b) => pref.indexOf(a) - pref.indexOf(b));
        const winner = candidates[0];
        const prev = heldByClub[club];

        heldByClub[club] = winner;
        freeStudents.delete(winner);

        candidates.slice(1).forEach(loser => {
          freeStudents.add(loser);
          rejections.push({ student: loser, club, displacedBy: winner, wasHeld: loser === prev });
        });
      });

      const snapshotHolds = {};
      Object.entries(heldByClub).forEach(([club, student]) => {
        snapshotHolds[club] = student;
      });

      const propStr = proposals.map(p => `${p.student} → ${p.club}`).join(', ');
      const rejStr = rejections.length
        ? rejections.map(r => `${r.club} rejects ${r.student}`).join('; ')
        : 'no rejections';

      steps.push({
        round,
        proposals,
        holds: snapshotHolds,
        rejections,
        summary: `Round ${round}: Proposals (${propStr}). Outcome: ${rejStr}.`
      });
    }

    const matching = {};
    students.forEach(s => { matching[s] = null; });
    Object.entries(heldByClub).forEach(([club, student]) => {
      if (student) matching[student] = club;
    });

    const blockingPairs = findBlockingPairs(matching, studentPrefs, clubPrefs);
    return { steps, matching, blockingPairs };
  }

  return {
    PRESETS,
    solve2x2,
    inspectCell,
    expectedPayoffsVsMix,
    STRATEGIES,
    pdPayoff,
    strategyNextHint,
    seededRng,
    playPair,
    buildPayoffMatrix,
    summarizeRoundRobin,
    runEvolution,
    getSequentialModel,
    simulateAuction,
    DEFAULT_MATCHING_CASE,
    findBlockingPairs,
    runGaleShapley
  };
}));
