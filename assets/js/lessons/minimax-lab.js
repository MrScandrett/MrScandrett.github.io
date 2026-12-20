// Minimax & Alpha-Beta Lab — ClassroomOS
// Supports: Plain Minimax, Alpha-Beta Pruning, live side-by-side node comparison,
// terminal-only depth-aware scoring, interactive SVG game tree with pruned cutoffs,
// candidate move table, board presets, undo, game modes, blunder feedback, and
// copyable reflection snapshots.

const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

// Each winning line's SVG endpoints on a 300×300 board viewBox.
const WIN_COORDS = [
  [24, 50, 276, 50],
  [24, 150, 276, 150],
  [24, 250, 276, 250],
  [50, 24, 50, 276],
  [150, 24, 150, 276],
  [250, 24, 250, 276],
  [28, 28, 272, 272],
  [272, 28, 28, 272]
];

const PRESETS = {
  empty: {
    name: "Empty Board",
    board: Array(9).fill(null),
    turn: "X",
    note: "Classic 9-square opening. Compare Plain Minimax vs Alpha-Beta node counts."
  },
  winningShot: {
    name: "Winning Shot",
    board: ["X", "X", null, "O", "O", null, "X", "O", null],
    turn: "X",
    note: "Matches the Worked Example below: C1 wins (+1), C2 draws (0), C3 loses (−1)."
  },
  forkTrap: {
    name: "Fork Trap",
    board: ["X", null, null, null, "O", null, null, null, "X"],
    turn: "O",
    note: "Famous opposite-corners trap! Taking a corner loses (+1); any edge holds a draw (0)."
  },
  doubleThreat: {
    name: "Double Threat",
    board: ["X", null, null, "O", "X", null, null, null, "O"],
    turn: "X",
    note: "Find the forcing lines: B1 and C1 win (+1), while C2, A3, and B3 only draw (0)."
  }
};

// DOM references
const boardEl = document.getElementById("mm-board");
const winLineSvgEl = document.getElementById("mm-win-line");
const resetBtn = document.getElementById("mm-reset");
const undoBtn = document.getElementById("mm-undo");
const aiMoveBtn = document.getElementById("mm-ai-move");
const copySnapshotBtn = document.getElementById("mm-copy-snapshot");
const copyFeedbackEl = document.getElementById("mm-copy-feedback");

const modeButtons = Array.from(document.querySelectorAll("[data-mm-mode]"));
const presetButtons = Array.from(document.querySelectorAll("[data-mm-preset]"));
const viewTabs = Array.from(document.querySelectorAll("[data-mm-tab]"));
const viewPanes = Array.from(document.querySelectorAll("[data-mm-pane]"));
const codeTabs = Array.from(document.querySelectorAll("[data-mm-code-tab]"));
const codePanes = Array.from(document.querySelectorAll("[data-mm-code-pane]"));

const depthSelect = document.getElementById("mm-depth");
const alphaBetaToggle = document.getElementById("mm-alpha-beta");
const autoReplyToggle = document.getElementById("mm-auto-reply");
const fastWinsToggle = document.getElementById("mm-fast-wins");
const hintsToggle = document.getElementById("mm-hints");
const treeDepthBtn = document.getElementById("mm-tree-depth");

const turnRoleEl = document.getElementById("mm-turn-role");
const aiChoiceEl = document.getElementById("mm-ai-choice");
const blunderBannerEl = document.getElementById("mm-blunder-banner");
const gaugeNeedleEl = document.getElementById("mm-gauge-needle");
const tensionLabelEl = document.getElementById("mm-tension-label");
const dustLayerEl = document.getElementById("mm-dust-layer");
const eraserEl = document.getElementById("mm-eraser");

const scoreXEl = document.getElementById("mm-score-x");
const scoreDEl = document.getElementById("mm-score-d");
const scoreOEl = document.getElementById("mm-score-o");

const metricNodesEl = document.getElementById("mm-metric-nodes");
const metricPrunedEl = document.getElementById("mm-metric-pruned");
const metricSavedEl = document.getElementById("mm-metric-saved");
const metricSavedBarEl = document.getElementById("mm-metric-saved-bar");
const metricBranchEl = document.getElementById("mm-metric-branching");
const metricCompareNoteEl = document.getElementById("mm-metric-compare-note");

const treeWrapEl = document.getElementById("mm-tree-wrap");
const treeCaptionEl = document.getElementById("mm-tree-caption");
const treeInspectorEl = document.getElementById("mm-tree-inspector");
const candidatesBodyEl = document.getElementById("mm-candidates-body");
const evalLogEl = document.getElementById("mm-eval-log");
const logFilterSelect = document.getElementById("mm-log-filter");
const logClearBtn = document.getElementById("mm-log-clear");

const required = [
  boardEl,
  winLineSvgEl,
  resetBtn,
  undoBtn,
  aiMoveBtn,
  depthSelect,
  alphaBetaToggle,
  autoReplyToggle,
  fastWinsToggle,
  hintsToggle,
  turnRoleEl,
  aiChoiceEl,
  gaugeNeedleEl,
  tensionLabelEl,
  metricNodesEl,
  metricPrunedEl,
  metricSavedEl,
  metricBranchEl,
  treeWrapEl,
  treeInspectorEl,
  candidatesBodyEl,
  evalLogEl
];

if (required.some((node) => !node)) {
  throw new Error("Minimax lab could not initialize. Missing required DOM nodes.");
}

// Application state
const state = {
  board: Array(9).fill(null),
  turn: "X",
  mode: "play-x", // 'play-x' | 'play-o' | 'ai-vs-ai'
  preset: "empty",
  winner: null,
  winLineIndex: -1,
  lastMove: null,
  aiHighlight: null,
  hoverCell: null,
  aiPending: false,
  pendingTimer: null,
  thinkingInterval: null,
  history: [], // snapshots for Undo
  scoreboard: { X: 0, D: 0, O: 0 },
  scoredThisGame: false,
  preferFasterWins: false,
  useAlphaBeta: true,
  autoReply: true,
  showHints: true,
  treePlyLimit: 2,
  selectedNodeId: null,
  lastNodeMap: new Map(),
  lastBlunder: null,
  candidates: [],
  candidateBestMoves: [],
  candidateBestScore: 0,
  lastSearch: {
    depth: 0,
    nodes: 0,
    plainNodes: 0,
    abNodes: 0,
    cutoffs: 0,
    branching: 0,
    move: null,
    score: 0,
    usedAlphaBeta: true,
    player: "O"
  },
  logFilter: "all",
  evalLog: []
};

// Pure helpers
function moveLabel(index) {
  const row = Math.floor(index / 3) + 1;
  const col = "ABC"[index % 3];
  return `${col}${row}`;
}

function boardKey(board) {
  return board.map((c) => c || ".").join("");
}

function boardPretty(board) {
  return `${board[0] || "."}${board[1] || "."}${board[2] || "."}/${board[3] || "."}${board[4] || "."}${board[5] || "."}/${board[6] || "."}${board[7] || "."}${board[8] || "."}`;
}

function opposite(player) {
  return player === "X" ? "O" : "X";
}

function availableMoves(board) {
  const moves = [];
  for (let i = 0; i < 9; i += 1) {
    if (!board[i]) moves.push(i);
  }
  return moves;
}

function getWinInfo(board) {
  for (let i = 0; i < WIN_LINES.length; i += 1) {
    const [a, b, c] = WIN_LINES[i];
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], lineIndex: i };
    }
  }
  if (board.every(Boolean)) return { winner: "D", lineIndex: -1 };
  return null;
}

function getWinner(board) {
  const info = getWinInfo(board);
  return info ? info.winner : null;
}

// Terminal-only depth scoring:
//   - Draws & cutoffs are ALWAYS strictly 0 (never drifted!).
//   - X win: +1 (or 1 - depth * 0.05 when depth-aware, so faster wins score higher)
//   - O win: -1 (or -1 + depth * 0.05 when depth-aware, so faster wins score lower)
function evaluateTerminal(winner, depth, preferFaster) {
  if (winner === "D") return 0;
  if (!preferFaster) return winner === "X" ? 1 : -1;
  const penalty = Math.min(0.45, depth * 0.05);
  return winner === "X" ? Number((1 - penalty).toFixed(4)) : Number((-1 + penalty).toFixed(4));
}

function formatScore(score) {
  if (Math.abs(score) < 1e-6) return "0";
  const rounded = Math.abs(score - Math.round(score)) < 1e-6 ? String(Math.round(score)) : score.toFixed(2);
  return score > 0 ? `+${rounded}` : rounded.replace("-", "−");
}

function scoreTagShort(score, preferFaster) {
  if (Math.abs(score) < 1e-6) return "0";
  if (!preferFaster) return score > 0 ? "+1" : "−1";
  const plies = score > 0
    ? Math.round((1 - score) / 0.05)
    : Math.round((1 + score) / 0.05);
  if (plies <= 0) return score > 0 ? "+1" : "−1";
  return `${score > 0 ? "+1" : "−1"}·${plies}p`;
}

function describeScore(score, preferFaster) {
  if (Math.abs(score) < 1e-6) return "Draw";
  const side = score > 0 ? "X wins" : "O wins";
  if (!preferFaster) return side;
  const plies = score > 0
    ? Math.round((1 - score) / 0.05)
    : Math.round((1 + score) / 0.05);
  if (plies <= 1) return `${side} in 1`;
  return `${side} in ${plies}`;
}

function isHumanTurn() {
  if (state.winner || state.aiPending) return false;
  if (state.mode === "play-x") return state.turn === "X";
  if (state.mode === "play-o") return state.turn === "O";
  return false;
}

function isAiTurn() {
  if (state.winner) return false;
  if (state.mode === "ai-vs-ai") return true;
  if (state.mode === "play-x") return state.turn === "O";
  if (state.mode === "play-o") return state.turn === "X";
  return false;
}

function currentDepthLimit() {
  return Math.max(1, Math.min(9, Number(depthSelect.value) || 9));
}

// Core search algorithm supporting both Plain Minimax and Alpha-Beta Pruning.
function searchMinimax(board, player, depth, depthLimit, opts) {
  const { useAlphaBeta = false, preferFaster = false, stats = null, alpha = -Infinity, beta = Infinity } = opts;

  if (stats) {
    stats.nodes += 1;
    if (depth > stats.maxDepth) stats.maxDepth = depth;
  }

  const winner = getWinner(board);
  if (winner) {
    const score = evaluateTerminal(winner, depth, preferFaster);
    if (stats && stats.log && stats.log.length < 240) {
      stats.log.push({
        type: "terminal",
        depth,
        board: boardPretty(board),
        score,
        text: `d${depth} ${boardPretty(board)} => ${formatScore(score)} (${winner === "D" ? "Draw" : `${winner} wins`})`
      });
    }
    return { score, move: null };
  }

  if (depth >= depthLimit) {
    if (stats && stats.log && stats.log.length < 240) {
      stats.log.push({
        type: "cutoff",
        depth,
        board: boardPretty(board),
        score: 0,
        text: `d${depth} ${boardPretty(board)} => 0 (depth cutoff)`
      });
    }
    return { score: 0, move: null };
  }

  const moves = availableMoves(board);
  if (stats) {
    stats.branchTotal += moves.length;
    stats.branchSamples += 1;
  }

  let a = alpha;
  let b = beta;
  let bestScore = player === "X" ? -Infinity : Infinity;
  let bestMove = moves[0];

  for (let i = 0; i < moves.length; i += 1) {
    const move = moves[i];
    board[move] = player;
    const child = searchMinimax(board, opposite(player), depth + 1, depthLimit, {
      useAlphaBeta,
      preferFaster,
      stats,
      alpha: a,
      beta: b
    });
    board[move] = null;

    if (player === "X") {
      if (child.score > bestScore) {
        bestScore = child.score;
        bestMove = move;
      }
      if (useAlphaBeta) a = Math.max(a, bestScore);
    } else {
      if (child.score < bestScore) {
        bestScore = child.score;
        bestMove = move;
      }
      if (useAlphaBeta) b = Math.min(b, bestScore);
    }

    if (useAlphaBeta && b <= a) {
      if (stats) {
        stats.cutoffs += 1;
        const skipped = moves.slice(i + 1).map(moveLabel);
        if (stats.log && skipped.length && stats.log.length < 240) {
          stats.log.push({
            type: "prune",
            depth,
            board: boardPretty(board),
            score: bestScore,
            text: `d${depth} PRUNE after ${moveLabel(move)}: α=${formatScore(a)} ≥ β=${formatScore(b)} (skipped ${skipped.join(", ")})`
          });
        }
      }
      break;
    }
  }

  return { score: bestScore, move: bestMove };
}

function makeStats(withLog = false) {
  return {
    nodes: 0,
    cutoffs: 0,
    maxDepth: 0,
    branchTotal: 0,
    branchSamples: 0,
    log: withLog ? [] : null
  };
}

// Compute comparison metrics for both Plain Minimax & Alpha-Beta on the same board.
function evaluatePositionMetrics(board, player, depthLimit) {
  const plainStats = makeStats(!state.useAlphaBeta);
  const abStats = makeStats(state.useAlphaBeta);

  const plainRes = searchMinimax(board.slice(), player, 0, depthLimit, {
    useAlphaBeta: false,
    preferFaster: state.preferFasterWins,
    stats: plainStats
  });

  const abRes = searchMinimax(board.slice(), player, 0, depthLimit, {
    useAlphaBeta: true,
    preferFaster: state.preferFasterWins,
    stats: abStats
  });

  const activeStats = state.useAlphaBeta ? abStats : plainStats;
  const activeRes = state.useAlphaBeta ? abRes : plainRes;

  return {
    depth: activeStats.maxDepth,
    nodes: activeStats.nodes,
    plainNodes: plainStats.nodes,
    abNodes: abStats.nodes,
    cutoffs: abStats.cutoffs,
    branching: activeStats.branchSamples ? activeStats.branchTotal / activeStats.branchSamples : 0,
    move: activeRes.move,
    score: activeRes.score,
    usedAlphaBeta: state.useAlphaBeta,
    player,
    log: activeStats.log || []
  };
}

// Evaluate every legal move at root (for hints & Candidate Table).
function computeCandidates(board, player, depthLimit) {
  const moves = availableMoves(board);
  const rows = [];
  let bestScore = player === "X" ? -Infinity : Infinity;

  for (const move of moves) {
    const next = board.slice();
    next[move] = player;
    const stats = makeStats(false);
    const res = searchMinimax(next, opposite(player), 1, depthLimit, {
      useAlphaBeta: state.useAlphaBeta,
      preferFaster: state.preferFasterWins,
      stats
    });
    rows.push({
      move,
      label: moveLabel(move),
      score: res.score,
      nodes: stats.nodes,
      cutoffs: stats.cutoffs,
      outcome: describeScore(res.score, state.preferFasterWins)
    });
    if (player === "X") bestScore = Math.max(bestScore, res.score);
    else bestScore = Math.min(bestScore, res.score);
  }

  const bestMoves = rows
    .filter((r) => Math.abs(r.score - bestScore) < 1e-6)
    .map((r) => r.move);

  const ranked = rows
    .map((r) => ({ ...r, isBest: bestMoves.includes(r.move) }))
    .sort((a, b) => (player === "X" ? b.score - a.score : a.score - b.score) || a.move - b.move);

  return {
    rows: ranked,
    byMove: Object.fromEntries(rows.map((r) => [r.move, r])),
    bestMoves,
    bestScore: Number.isFinite(bestScore) ? bestScore : 0
  };
}

// Build a capped visual game tree for SVG rendering, preserving pruned siblings!
function buildVisualTree(board, player, depth, displayLimit, evalLimit, alpha, beta, useAlphaBeta, preferFaster, pathId, moveFromParent) {
  const node = {
    id: pathId,
    board: board.slice(),
    player,
    depth,
    move: moveFromParent,
    score: 0,
    alphaIn: alpha,
    betaIn: beta,
    alphaOut: alpha,
    betaOut: beta,
    terminal: null,
    pruned: false,
    pruneReason: "",
    bestChildId: null,
    children: [],
    onBestPath: false
  };

  const winner = getWinner(board);
  if (winner) {
    node.score = evaluateTerminal(winner, depth, preferFaster);
    node.terminal = winner === "D" ? "Draw" : `${winner} wins`;
    return node;
  }

  if (depth >= evalLimit) {
    node.score = 0;
    node.terminal = "Cutoff";
    return node;
  }

  const moves = availableMoves(board);
  let a = alpha;
  let b = beta;
  let bestScore = player === "X" ? -Infinity : Infinity;
  let bestChildId = null;
  let prunedAfter = false;
  let pruneMsg = "";

  // Limit how many visible children keep the SVG legible; still compute exact value for all.
  const canExpand = depth < displayLimit;

  for (let i = 0; i < moves.length; i += 1) {
    const move = moves[i];

    if (prunedAfter) {
      if (canExpand) {
        const ghostBoard = board.slice();
        ghostBoard[move] = player;
        node.children.push({
          id: `${pathId}-${move}`,
          board: ghostBoard,
          player: opposite(player),
          depth: depth + 1,
          move,
          score: null,
          alphaIn: a,
          betaIn: b,
          alphaOut: a,
          betaOut: b,
          terminal: null,
          pruned: true,
          pruneReason: pruneMsg,
          bestChildId: null,
          children: [],
          onBestPath: false
        });
      }
      continue;
    }

    board[move] = player;
    const child = canExpand
      ? buildVisualTree(
          board,
          opposite(player),
          depth + 1,
          displayLimit,
          evalLimit,
          a,
          b,
          useAlphaBeta,
          preferFaster,
          `${pathId}-${move}`,
          move
        )
      : (() => {
          const res = searchMinimax(board, opposite(player), depth + 1, evalLimit, {
            useAlphaBeta,
            preferFaster,
            alpha: a,
            beta: b
          });
          return { score: res.score, id: null };
        })();
    board[move] = null;

    if (canExpand) node.children.push(child);

    if (player === "X") {
      if (child.score > bestScore) {
        bestScore = child.score;
        bestChildId = child.id;
      }
      if (useAlphaBeta) a = Math.max(a, bestScore);
    } else {
      if (child.score < bestScore) {
        bestScore = child.score;
        bestChildId = child.id;
      }
      if (useAlphaBeta) b = Math.min(b, bestScore);
    }

    if (useAlphaBeta && b <= a) {
      prunedAfter = true;
      pruneMsg = `Pruned because α (${formatScore(a)}) ≥ β (${formatScore(b)}) after ${moveLabel(move)}`;
    }
  }

  node.score = bestScore;
  node.alphaOut = a;
  node.betaOut = b;
  node.bestChildId = bestChildId;
  return node;
}

function markBestPath(node) {
  node.onBestPath = true;
  if (!node.bestChildId) return;
  const best = node.children.find((c) => c.id === node.bestChildId && !c.pruned);
  if (best) markBestPath(best);
}

// Clear timers safely
function clearTimers() {
  if (state.pendingTimer) {
    window.clearTimeout(state.pendingTimer);
    state.pendingTimer = null;
  }
  if (state.thinkingInterval) {
    window.clearInterval(state.thinkingInterval);
    state.thinkingInterval = null;
  }
}

// Chalk dust particle burst on placement
function spawnChalkDust(index) {
  const cell = boardEl.querySelector(`[data-index="${index}"]`);
  if (!cell || !dustLayerEl) return;
  const layerRect = dustLayerEl.getBoundingClientRect();
  const cellRect = cell.getBoundingClientRect();
  const cx = cellRect.left - layerRect.left + cellRect.width / 2;
  const cy = cellRect.top - layerRect.top + cellRect.height / 2;

  for (let i = 0; i < 6; i += 1) {
    const p = document.createElement("span");
    p.className = "mm-dust";
    p.style.left = `${cx + (Math.random() * 26 - 13)}px`;
    p.style.top = `${cy + (Math.random() * 18 - 9)}px`;
    p.style.animationDelay = `${i * 22}ms`;
    dustLayerEl.appendChild(p);
    window.setTimeout(() => p.remove(), 680);
  }
}

function animateResetBoard(onClear) {
  if (!eraserEl || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    onClear();
    return;
  }
  eraserEl.classList.add("is-active");
  window.setTimeout(() => onClear(), 300);
  window.setTimeout(() => eraserEl.classList.remove("is-active"), 720);
}

// Rendering functions
function tensionLabel(score) {
  if (score >= 0.5) return "X has a forced win";
  if (score <= -0.5) return "O has a forced win";
  return "Balanced (Draw)";
}

function updateTensionMeter(score) {
  const clamped = Math.max(-1, Math.min(1, score));
  const angle = clamped * 64;
  // Positive score tilts needle LEFT toward X pressure; negative tilts RIGHT toward O.
  gaugeNeedleEl.style.transform = `rotate(${-angle}deg)`;
  tensionLabelEl.textContent = tensionLabel(clamped);
}

function renderScoreboard() {
  scoreXEl.textContent = String(state.scoreboard.X);
  scoreDEl.textContent = String(state.scoreboard.D);
  scoreOEl.textContent = String(state.scoreboard.O);
}

function renderTurnRole() {
  if (state.winner) {
    turnRoleEl.className = "mm-turn-pill is-terminal";
    turnRoleEl.textContent = state.winner === "D" ? "Draw!" : `${state.winner} wins!`;
    return;
  }
  if (state.turn === "X") {
    turnRoleEl.className = "mm-turn-pill is-max";
    turnRoleEl.textContent = "X · Maximizer";
  } else {
    turnRoleEl.className = "mm-turn-pill is-min";
    turnRoleEl.textContent = "O · Minimizer";
  }
}

function renderWinLine() {
  winLineSvgEl.innerHTML = "";
  if (state.winLineIndex < 0 || !WIN_COORDS[state.winLineIndex]) return;
  const [x1, y1, x2, y2] = WIN_COORDS[state.winLineIndex];
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
  line.setAttribute("x1", x1);
  line.setAttribute("y1", y1);
  line.setAttribute("x2", x2);
  line.setAttribute("y2", y2);
  line.setAttribute("class", "mm-win-stroke");
  winLineSvgEl.appendChild(line);
}

function renderBlunderBanner() {
  if (!blunderBannerEl) return;
  if (!state.lastBlunder) {
    blunderBannerEl.hidden = true;
    blunderBannerEl.textContent = "";
    return;
  }
  blunderBannerEl.hidden = false;
  blunderBannerEl.innerHTML = "";
  const msg = document.createElement("span");
  msg.textContent = `Suboptimal move ${state.lastBlunder.label}: ${formatScore(state.lastBlunder.fromScore)} (${state.lastBlunder.fromOutcome}) → ${formatScore(state.lastBlunder.toScore)} (${state.lastBlunder.toOutcome}). Better: ${state.lastBlunder.bestLabels}.`;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "mm-inline-link";
  btn.textContent = "Undo";
  btn.addEventListener("click", () => undoLastMove());
  blunderBannerEl.append(msg, btn);
}

function renderBoard() {
  const byMove = Object.fromEntries(state.candidates.map((c) => [c.move, c]));
  const humanCanClick = isHumanTurn();

  // Keep button nodes mounted when already built so focus & hover survive updates.
  if (boardEl.children.length !== 9) {
    boardEl.innerHTML = "";
    for (let i = 0; i < 9; i += 1) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mm-cell";
      btn.dataset.index = String(i);
      btn.addEventListener("click", () => onCellClick(i));
      btn.addEventListener("keydown", (event) => onCellKeydown(event, i));
      btn.addEventListener("mouseenter", () => {
        state.hoverCell = i;
      });
      btn.addEventListener("mouseleave", () => {
        if (state.hoverCell === i) state.hoverCell = null;
      });
      boardEl.appendChild(btn);
    }
  }

  for (let i = 0; i < 9; i += 1) {
    const btn = boardEl.children[i];
    const val = state.board[i];
    const cand = byMove[i];
    const classes = ["mm-cell"];

    btn.innerHTML = "";

    if (val) {
      classes.push(val === "X" ? "is-max" : "is-min");
      const mark = svgEl("svg", {
        viewBox: "0 0 100 100",
        class: `mm-mark ${val === "X" ? "is-x" : "is-o"}`,
        "aria-hidden": "true"
      });
      if (val === "X") {
        mark.appendChild(svgEl("path", {
          d: "M24 23 C40 42 58 60 77 77",
          class: "mm-chalk-stroke"
        }));
        mark.appendChild(svgEl("path", {
          d: "M76 22 C58 43 41 60 23 78",
          class: "mm-chalk-stroke"
        }));
      } else {
        mark.appendChild(svgEl("path", {
          d: "M51 20 C72 19 82 34 80 52 C78 72 65 82 48 80 C29 78 19 65 21 47 C23 30 35 21 51 20 Z",
          class: "mm-chalk-stroke"
        }));
      }
      btn.appendChild(mark);
    } else if (state.aiPending) {
      const think = document.createElement("span");
      think.className = "mm-thinking-mark";
      think.textContent = Math.random() > 0.5 ? "X" : "O";
      btn.appendChild(think);
    } else if (state.showHints && !state.winner && cand) {
      classes.push("has-hint");
      if (cand.isBest) classes.push("is-best-hint");
      const badge = document.createElement("span");
      badge.className = "mm-hint";
      if (cand.score > 0) badge.classList.add("is-x-win");
      else if (cand.score < 0) badge.classList.add("is-o-win");
      else badge.classList.add("is-draw");
      badge.textContent = scoreTagShort(cand.score, state.preferFasterWins);
      btn.appendChild(badge);
    }

    if (state.lastMove === i) classes.push("is-last");
    if (state.aiHighlight === i) classes.push("is-ai-pick");
    if (state.lastBlunder && state.lastBlunder.move === i) classes.push("is-mistake");
    if (state.winLineIndex >= 0 && WIN_LINES[state.winLineIndex].includes(i)) {
      classes.push("is-win-cell");
    }

    btn.className = classes.join(" ");
    btn.disabled = Boolean(val) || !humanCanClick;

    const desc = val
      ? `${moveLabel(i)}, ${val}`
      : cand && state.showHints
        ? `${moveLabel(i)}, empty, minimax ${formatScore(cand.score)} (${cand.outcome})${cand.isBest ? ", optimal" : ""}`
        : `${moveLabel(i)}, empty`;
    btn.setAttribute("aria-label", desc);
  }

  renderWinLine();
  aiMoveBtn.disabled = Boolean(state.winner) || state.aiPending || !isAiTurn();
  undoBtn.disabled = state.history.length === 0 || state.aiPending;
  renderScoreboard();
  renderBlunderBanner();
}

function renderMetrics() {
  const s = state.lastSearch;
  metricNodesEl.textContent = s.nodes.toLocaleString();
  metricPrunedEl.textContent = state.useAlphaBeta ? s.cutoffs.toLocaleString() : "off";
  metricBranchEl.textContent = `${s.depth} / ${s.branching.toFixed(1)}`;

  if (s.plainNodes > 0) {
    const pct = Math.max(0, Math.round((1 - s.abNodes / s.plainNodes) * 100));
    metricSavedEl.textContent = `${pct}%`;
    if (metricSavedBarEl) metricSavedBarEl.style.width = `${pct}%`;
    metricCompareNoteEl.textContent = state.useAlphaBeta
      ? `α-β visited ${s.abNodes.toLocaleString()} vs ${s.plainNodes.toLocaleString()} plain nodes (${pct}% saved).`
      : `Plain minimax visited ${s.plainNodes.toLocaleString()} nodes. Enable α-β to cut to ${s.abNodes.toLocaleString()} (${pct}% saved).`;
  } else {
    metricSavedEl.textContent = "—";
    if (metricSavedBarEl) metricSavedBarEl.style.width = "0%";
    metricCompareNoteEl.textContent = "Play or preset a board to compare Plain Minimax vs α-β node counts.";
  }
}

function renderCandidatesTable() {
  candidatesBodyEl.innerHTML = "";
  if (state.winner || !state.candidates.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.className = "mm-empty-row";
    td.textContent = state.winner ? "Game over — reset or choose a preset to analyze a new position." : "No legal moves.";
    tr.appendChild(td);
    candidatesBodyEl.appendChild(tr);
    return;
  }

  for (const row of state.candidates) {
    const tr = document.createElement("tr");
    if (row.isBest) tr.className = "is-best";

    const tdMove = document.createElement("td");
    const moveBtn = document.createElement("button");
    moveBtn.type = "button";
    moveBtn.className = "mm-table-move";
    moveBtn.textContent = row.label;
    moveBtn.title = `Highlight or play ${row.label}`;
    moveBtn.disabled = !isHumanTurn();
    moveBtn.addEventListener("mouseenter", () => highlightCell(row.move));
    moveBtn.addEventListener("mouseleave", () => highlightCell(null));
    moveBtn.addEventListener("click", () => {
      highlightCell(null);
      if (isHumanTurn()) commitHumanMove(row.move);
    });
    tdMove.appendChild(moveBtn);

    const tdScore = document.createElement("td");
    tdScore.className = "mm-mono";
    tdScore.textContent = formatScore(row.score);

    const tdOutcome = document.createElement("td");
    tdOutcome.textContent = row.outcome;

    const tdNodes = document.createElement("td");
    tdNodes.className = "mm-mono";
    tdNodes.textContent = row.nodes.toLocaleString();

    const tdTag = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = `mm-verdict ${row.isBest ? "is-opt" : Math.abs(row.score - state.candidateBestScore) >= 0.9 ? "is-bad" : "is-alt"}`;
    pill.textContent = row.isBest ? "Optimal" : Math.abs(row.score - state.candidateBestScore) >= 0.9 ? "Blunder" : "Subopt.";
    tdTag.appendChild(pill);

    tr.append(tdMove, tdScore, tdOutcome, tdNodes, tdTag);
    candidatesBodyEl.appendChild(tr);
  }
}

function highlightCell(index) {
  state.aiHighlight = index;
  Array.from(boardEl.children).forEach((el, i) => {
    el.classList.toggle("is-ai-pick", i === index);
  });
}

function renderEvalLog() {
  const filter = state.logFilter;
  const filtered = state.evalLog.filter((item) => filter === "all" || item.type === filter);
  evalLogEl.innerHTML = "";
  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "mm-log-empty";
    empty.textContent = filter === "prune" && !state.useAlphaBeta
      ? "Enable Alpha-Beta Pruning to record branch cutoffs."
      : "No matching events yet.";
    evalLogEl.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  for (const item of filtered) {
    const div = document.createElement("div");
    div.className = `mm-log-line is-${item.type}`;
    div.textContent = item.text;
    frag.appendChild(div);
  }
  evalLogEl.appendChild(frag);
}

// Interactive SVG Game Tree renderer
function svgEl(tag, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function drawMiniBoard(group, board, x, y, size) {
  const cell = size / 3;
  group.appendChild(svgEl("rect", {
    x,
    y,
    width: size,
    height: size,
    rx: 3,
    class: "mm-mini-bg"
  }));
  for (let i = 1; i <= 2; i += 1) {
    group.appendChild(svgEl("line", {
      x1: x + i * cell, y1: y + 1.5, x2: x + i * cell, y2: y + size - 1.5, class: "mm-mini-grid"
    }));
    group.appendChild(svgEl("line", {
      x1: x + 1.5, y1: y + i * cell, x2: x + size - 1.5, y2: y + i * cell, class: "mm-mini-grid"
    }));
  }
  for (let idx = 0; idx < 9; idx += 1) {
    const val = board[idx];
    if (!val) continue;
    const cx = x + (idx % 3) * cell + cell / 2;
    const cy = y + Math.floor(idx / 3) * cell + cell / 2;
    const txt = svgEl("text", {
      x: cx,
      y: cy + 3.2,
      "text-anchor": "middle",
      class: `mm-mini-mark ${val === "X" ? "is-x" : "is-o"}`
    });
    txt.textContent = val;
    group.appendChild(txt);
  }
}

function renderNodeInspector(node) {
  if (!node) {
    treeInspectorEl.textContent = "Click any node in the tree to inspect its board, α/β window, and backed-up score.";
    return;
  }
  const label = node.move === null ? "Root" : `Move ${moveLabel(node.move)}`;
  const role = node.player === "X" ? "MAX (X)" : "MIN (O)";
  const bounds = state.useAlphaBeta
    ? ` · α=${formatScore(node.alphaIn)} β=${formatScore(node.betaIn)}`
    : "";
  if (node.pruned) {
    treeInspectorEl.textContent = `${label} · PRUNED — ${node.pruneReason}. Skipped without expanding!`;
    return;
  }
  const detail = node.terminal
    ? `${node.terminal} → score ${formatScore(node.score)}`
    : `Backed-up ${formatScore(node.score)} (${describeScore(node.score, state.preferFasterWins)})`;
  const best = node.bestChildId
    ? node.children.find((c) => c.id === node.bestChildId)
    : null;
  const pick = best && best.move !== null ? ` · Best reply: ${moveLabel(best.move)}` : "";
  treeInspectorEl.textContent = `${label} (${role}) · ${detail}${pick}${bounds}`;
}

function renderVisualTree() {
  const depthLimit = currentDepthLimit();
  const displayLimit = Math.min(state.treePlyLimit, depthLimit);
  const openCount = availableMoves(state.board).length;
  // On very wide openings, auto-limit to ply 1 (root + 9 children) unless user picks a smaller board,
  // keeping the SVG readable and crisp without 80 cramped boxes.
  const effectiveDisplay = openCount > 6 && displayLimit > 1 ? 1 : openCount > 4 && displayLimit > 2 ? 2 : displayLimit;

  const root = buildVisualTree(
    state.board.slice(),
    state.turn,
    0,
    effectiveDisplay,
    depthLimit,
    -Infinity,
    Infinity,
    state.useAlphaBeta,
    state.preferFasterWins,
    "root",
    null
  );
  markBestPath(root);

  // Collect nodes per level and store for inspector clicks.
  const levels = [];
  state.lastNodeMap = new Map();
  (function walk(node) {
    state.lastNodeMap.set(node.id, node);
    if (!levels[node.depth]) levels[node.depth] = [];
    levels[node.depth].push(node);
    for (const c of node.children) walk(c);
  })(root);

  // Assign horizontal positions using leaf-count layout for zero overlap.
  const NODE_W = 58;
  const NODE_H = 66;
  const H_GAP = 10;
  const V_GAP = 32;
  const PAD_X = 14;
  const PAD_Y = 12;

  function countLeaves(node) {
    if (!node.children.length) {
      node._leaves = 1;
      return 1;
    }
    let total = 0;
    for (const c of node.children) total += countLeaves(c);
    node._leaves = total;
    return total;
  }

  const totalLeaves = countLeaves(root);
  const contentW = totalLeaves * NODE_W + (totalLeaves - 1) * H_GAP;
  const svgW = Math.max(460, contentW + PAD_X * 2);
  const depthCount = levels.length;
  const svgH = depthCount * NODE_H + (depthCount - 1) * V_GAP + PAD_Y * 2;

  const offsetX = Math.max(PAD_X, (svgW - contentW) / 2);

  function layout(node, startX) {
    const span = node._leaves * NODE_W + (node._leaves - 1) * H_GAP;
    node._x = startX + span / 2;
    node._y = PAD_Y + node.depth * (NODE_H + V_GAP);
    let cursor = startX;
    for (const c of node.children) {
      const childSpan = c._leaves * NODE_W + (c._leaves - 1) * H_GAP;
      layout(c, cursor);
      cursor += childSpan + H_GAP;
    }
  }
  layout(root, offsetX);

  const svg = svgEl("svg", {
    viewBox: `0 0 ${svgW} ${svgH}`,
    width: svgW,
    height: svgH,
    class: "mm-tree-svg",
    role: "img",
    "aria-label": `Interactive minimax game tree showing ${depthCount - 1} plies ahead`
  });

  // 1. Edges first
  const edgeGroup = svgEl("g");
  (function drawEdges(node) {
    for (const child of node.children) {
      const x1 = node._x;
      const y1 = node._y + NODE_H;
      const x2 = child._x;
      const y2 = child._y;
      const my = (y1 + y2) / 2;
      const d = `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
      const cls = child.pruned
        ? "mm-edge is-pruned"
        : node.onBestPath && child.onBestPath
          ? "mm-edge is-best"
          : "mm-edge";
      edgeGroup.appendChild(svgEl("path", { d, class: cls }));
      drawEdges(child);
    }
  })(root);
  svg.appendChild(edgeGroup);

  // 2. Nodes
  const nodeGroup = svgEl("g");
  for (const level of levels) {
    for (const node of level) {
      const left = node._x - NODE_W / 2;
      const top = node._y;
      const g = svgEl("g", {
        class: [
          "mm-tnode",
          node.pruned ? "is-pruned" : node.terminal ? "is-terminal" : node.player === "X" ? "is-max" : "is-min",
          node.onBestPath && !node.pruned ? "is-best" : "",
          state.selectedNodeId === node.id ? "is-selected" : ""
        ].filter(Boolean).join(" "),
        tabindex: "0",
        role: "button",
        "aria-label": node.pruned
          ? `${moveLabel(node.move)} pruned branch`
          : `${node.move === null ? "Root" : moveLabel(node.move)}, score ${formatScore(node.score)}`
      });

      g.appendChild(svgEl("rect", {
        x: left,
        y: top,
        width: NODE_W,
        height: NODE_H,
        rx: 7,
        class: "mm-tnode-box"
      }));

      // Header label (move / root)
      const headText = svgEl("text", {
        x: node._x,
        y: top + 11.5,
        "text-anchor": "middle",
        class: "mm-tnode-head"
      });
      headText.textContent = node.move === null
        ? (node.player === "X" ? "ROOT MAX" : "ROOT MIN")
        : node.pruned
          ? `${moveLabel(node.move)} CUT`
          : moveLabel(node.move);
      g.appendChild(headText);

      // Mini 3x3 board
      drawMiniBoard(g, node.board, node._x - 16.5, top + 15.5, 33);

      // Score footer
      const footText = svgEl("text", {
        x: node._x,
        y: top + 60,
        "text-anchor": "middle",
        class: "mm-tnode-score"
      });
      footText.textContent = node.pruned ? "PRUNED" : formatScore(node.score);
      g.appendChild(footText);

      const selectNode = () => {
        state.selectedNodeId = node.id;
        renderNodeInspector(node);
        svg.querySelectorAll(".mm-tnode.is-selected").forEach((el) => el.classList.remove("is-selected"));
        g.classList.add("is-selected");
        if (node.move !== null && node.depth === 1) {
          highlightCell(node.move);
        }
      };
      g.addEventListener("click", selectNode);
      g.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectNode();
        }
      });

      nodeGroup.appendChild(g);
    }
  }
  svg.appendChild(nodeGroup);

  treeWrapEl.innerHTML = "";
  treeWrapEl.appendChild(svg);

  // Caption explaining ply cap when wide opening is truncated for readability.
  if (openCount > 6 && state.treePlyLimit > 1) {
    treeCaptionEl.textContent = `Showing ply 1 (root + ${openCount} moves) to keep the board readable. Play moves or choose a preset to expand deeper!`;
  } else {
    treeCaptionEl.textContent = `Showing ${effectiveDisplay} ${effectiveDisplay === 1 ? "ply" : "plies"} (full eval depth ${depthLimit}). Gold path = optimal · dashed red = α-β pruned.`;
  }

  if (treeDepthBtn) {
    treeDepthBtn.textContent = state.treePlyLimit >= 2 ? "Tree: Ply 2" : "Tree: Ply 1";
  }

  const selected = state.selectedNodeId ? state.lastNodeMap.get(state.selectedNodeId) : root;
  renderNodeInspector(selected || root);
}

// Recompute candidates, metrics, tension meter, and update UI.
function refreshAnalysis() {
  const depthLimit = currentDepthLimit();
  const winInfo = getWinInfo(state.board);
  state.winner = winInfo ? winInfo.winner : null;
  state.winLineIndex = winInfo ? winInfo.lineIndex : -1;

  if (state.winner) {
    state.candidates = [];
    state.candidateBestMoves = [];
    state.candidateBestScore = evaluateTerminal(state.winner, 0, false);
    if (!state.scoredThisGame) {
      state.scoreboard[state.winner] += 1;
      state.scoredThisGame = true;
    }
    updateTensionMeter(state.candidateBestScore);
  } else {
    const evals = computeCandidates(state.board, state.turn, depthLimit);
    state.candidates = evals.rows;
    state.candidateBestMoves = evals.bestMoves;
    state.candidateBestScore = evals.bestScore;
    updateTensionMeter(evals.bestScore);

    const metrics = evaluatePositionMetrics(state.board, state.turn, depthLimit);
    state.lastSearch = metrics;
    state.evalLog = metrics.log;
  }

  renderTurnRole();
  renderMetrics();
  renderBoard();
  renderCandidatesTable();
  renderEvalLog();
  renderVisualTree();
}

function pushHistory() {
  state.history.push({
    board: state.board.slice(),
    turn: state.turn,
    lastMove: state.lastMove,
    lastBlunder: state.lastBlunder ? { ...state.lastBlunder } : null
  });
}

function placeMark(index, player) {
  state.board[index] = player;
  state.lastMove = index;
  spawnChalkDust(index);
  const winInfo = getWinInfo(state.board);
  state.winner = winInfo ? winInfo.winner : null;
  state.winLineIndex = winInfo ? winInfo.lineIndex : -1;
  if (!state.winner) {
    state.turn = opposite(player);
  }
}

function maybeScheduleAi() {
  clearTimers();
  if (state.winner || !isAiTurn()) return;
  if (state.mode === "ai-vs-ai") {
    state.pendingTimer = window.setTimeout(() => runAiMove(), 550);
  } else if (state.autoReply) {
    state.pendingTimer = window.setTimeout(() => runAiMove(), 180);
  }
}

function commitHumanMove(index) {
  if (!isHumanTurn() || state.board[index]) return;

  // Check if the chosen move drops minimax value (Blunder feedback!)
  const cand = state.candidates.find((c) => c.move === index);
  const bestScore = state.candidateBestScore;
  const bestLabels = state.candidateBestMoves.map(moveLabel).join(", ");

  pushHistory();

  if (cand && !state.candidateBestMoves.includes(index) && Math.abs(cand.score - bestScore) >= 0.05) {
    state.lastBlunder = {
      move: index,
      label: moveLabel(index),
      fromScore: bestScore,
      fromOutcome: describeScore(bestScore, state.preferFasterWins),
      toScore: cand.score,
      toOutcome: cand.outcome,
      bestLabels
    };
  } else {
    state.lastBlunder = null;
  }

  state.aiHighlight = null;
  state.selectedNodeId = null;
  placeMark(index, state.turn);
  refreshAnalysis();

  if (state.winner) {
    aiChoiceEl.textContent = state.winner === "D"
      ? "Game over: Perfect draw!"
      : `Game over: ${state.winner} (${state.winner === "X" ? "MAX" : "MIN"}) wins.`;
    return;
  }

  aiChoiceEl.textContent = state.autoReply
    ? "AI is searching..."
    : `Paused on ${state.turn} (${state.turn === "X" ? "MAX" : "MIN"}). Click "Run AI Move" to step.`;
  maybeScheduleAi();
}

function runAiMove() {
  if (state.winner || state.aiPending || !isAiTurn()) return;
  clearTimers();
  state.aiPending = true;

  const depthLimit = currentDepthLimit();
  const mover = state.turn;
  const metrics = evaluatePositionMetrics(state.board, mover, depthLimit);
  state.lastSearch = metrics;
  state.evalLog = metrics.log;

  if (!Number.isInteger(metrics.move)) {
    state.aiPending = false;
    refreshAnalysis();
    return;
  }

  const chosen = metrics.move;
  state.aiHighlight = chosen;
  renderBoard();

  const duration = state.mode === "ai-vs-ai" ? 360 : 320;
  const start = performance.now();
  state.thinkingInterval = window.setInterval(() => {
    const progress = Math.min(1, (performance.now() - start) / duration);
    metricNodesEl.textContent = Math.max(1, Math.round(metrics.nodes * progress)).toLocaleString();
  }, 60);

  state.pendingTimer = window.setTimeout(() => {
    clearTimers();
    state.aiPending = false;
    pushHistory();
    state.aiHighlight = null;
    state.selectedNodeId = null;
    placeMark(chosen, mover);

    const saved = metrics.plainNodes > 0
      ? Math.max(0, Math.round((1 - metrics.abNodes / metrics.plainNodes) * 100))
      : 0;

    refreshAnalysis();

    if (state.winner) {
      aiChoiceEl.textContent = state.winner === "D"
        ? `AI played ${moveLabel(chosen)} → Draw!`
        : `AI played ${moveLabel(chosen)} → ${state.winner} wins!`;
    } else {
      aiChoiceEl.textContent = state.useAlphaBeta
        ? `AI (${mover}) chose ${moveLabel(chosen)} (${formatScore(metrics.score)} · ${metrics.abNodes.toLocaleString()} nodes, ${saved}% pruned).`
        : `AI (${mover}) chose ${moveLabel(chosen)} (${formatScore(metrics.score)} · ${metrics.plainNodes.toLocaleString()} nodes).`;
    }

    if (state.mode === "ai-vs-ai" && !state.winner) {
      maybeScheduleAi();
    }
  }, duration);
}

function undoLastMove() {
  clearTimers();
  state.aiPending = false;
  if (!state.history.length) return;

  // In Play vs AI mode, undo back to the human's turn so the user doesn't get immediately overwritten.
  if (state.mode !== "ai-vs-ai" && state.history.length >= 2 && isHumanTurn()) {
    state.history.pop();
  }
  const snap = state.history.pop();
  state.board = snap.board.slice();
  state.turn = snap.turn;
  state.lastMove = snap.lastMove;
  state.lastBlunder = null;
  state.aiHighlight = null;
  state.selectedNodeId = null;
  state.scoredThisGame = false;
  aiChoiceEl.textContent = "Rewound move. Inspect or choose a different branch.";
  refreshAnalysis();
}

function loadPreset(presetKey, { animate = true } = {}) {
  const preset = PRESETS[presetKey] || PRESETS.empty;
  clearTimers();
  state.aiPending = false;
  state.preset = presetKey;

  presetButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.mmPreset === presetKey);
    btn.setAttribute("aria-pressed", String(btn.dataset.mmPreset === presetKey));
  });

  const apply = () => {
    state.board = preset.board.slice();
    state.turn = preset.turn;
    state.winner = null;
    state.winLineIndex = -1;
    state.lastMove = null;
    state.aiHighlight = null;
    state.lastBlunder = null;
    state.selectedNodeId = null;
    state.history = [];
    state.scoredThisGame = false;
    aiChoiceEl.textContent = preset.note;
    refreshAnalysis();
    maybeScheduleAi();
  };

  if (animate) animateResetBoard(apply);
  else apply();
}

function setMode(mode) {
  state.mode = mode;
  modeButtons.forEach((btn) => {
    const active = btn.dataset.mmMode === mode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });
  clearTimers();
  state.aiPending = false;
  refreshAnalysis();
  if (isAiTurn()) {
    aiChoiceEl.textContent = mode === "ai-vs-ai"
      ? "Watching AI vs AI — optimal search from both sides."
      : `AI plays ${state.turn}. Evaluating opening...`;
    maybeScheduleAi();
  } else {
    aiChoiceEl.textContent = `Your turn as ${state.turn} (${state.turn === "X" ? "MAX" : "MIN"}).`;
  }
}

function switchTab(tabs, panes, attr, targetId) {
  tabs.forEach((tab) => {
    const active = tab.getAttribute(attr) === targetId;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  panes.forEach((pane) => {
    const active = pane.dataset.mmPane === targetId || pane.dataset.mmCodePane === targetId;
    pane.hidden = !active;
    pane.classList.toggle("is-active", active);
  });
}

function onCellKeydown(event, index) {
  const row = Math.floor(index / 3);
  const col = index % 3;
  let next = -1;
  if (event.key === "ArrowRight") next = row * 3 + ((col + 1) % 3);
  else if (event.key === "ArrowLeft") next = row * 3 + ((col + 2) % 3);
  else if (event.key === "ArrowDown") next = ((row + 1) % 3) * 3 + col;
  else if (event.key === "ArrowUp") next = ((row + 2) % 3) * 3 + col;
  if (next >= 0) {
    event.preventDefault();
    boardEl.children[next]?.focus();
  }
}

function buildReflectionSnapshot() {
  const s = state.lastSearch;
  const savedPct = s.plainNodes > 0 ? Math.round((1 - s.abNodes / s.plainNodes) * 100) : 0;
  const lines = [
    "Minimax & Alpha-Beta Lab Snapshot",
    `Board: ${boardPretty(state.board)} (turn: ${state.turn === "X" ? "X MAX" : "O MIN"})`,
    `Depth limit: ${currentDepthLimit()} · Faster wins: ${state.preferFasterWins ? "ON" : "OFF"} · α-β: ${state.useAlphaBeta ? "ON" : "OFF"}`,
    `Best move: ${Number.isInteger(s.move) ? moveLabel(s.move) : "—"} (score ${formatScore(s.score)}, ${describeScore(s.score, state.preferFasterWins)})`,
    `Plain Minimax nodes: ${s.plainNodes.toLocaleString()} | Alpha-Beta nodes: ${s.abNodes.toLocaleString()} (${savedPct}% pruned, ${s.cutoffs.toLocaleString()} cutoffs)`,
    `Max depth reached: ${s.depth} | Avg branching factor: ${s.branching.toFixed(2)}`
  ];
  return lines.join("\n");
}

// Event bindings
resetBtn.addEventListener("click", () => loadPreset(state.preset, { animate: true }));
undoBtn.addEventListener("click", () => undoLastMove());
aiMoveBtn.addEventListener("click", () => runAiMove());

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => setMode(btn.dataset.mmMode));
});

presetButtons.forEach((btn) => {
  btn.addEventListener("click", () => loadPreset(btn.dataset.mmPreset, { animate: true }));
});

viewTabs.forEach((tab) => {
  tab.addEventListener("click", () => switchTab(viewTabs, viewPanes, "data-mm-tab", tab.dataset.mmTab));
});

codeTabs.forEach((tab) => {
  tab.addEventListener("click", () => switchTab(codeTabs, codePanes, "data-mm-code-tab", tab.dataset.mmCodeTab));
});

depthSelect.addEventListener("change", () => {
  refreshAnalysis();
});

alphaBetaToggle.addEventListener("change", () => {
  state.useAlphaBeta = alphaBetaToggle.checked;
  refreshAnalysis();
});

autoReplyToggle.addEventListener("change", () => {
  state.autoReply = autoReplyToggle.checked;
  if (state.autoReply && isAiTurn()) maybeScheduleAi();
});

fastWinsToggle.addEventListener("change", () => {
  state.preferFasterWins = fastWinsToggle.checked;
  refreshAnalysis();
});

hintsToggle.addEventListener("change", () => {
  state.showHints = hintsToggle.checked;
  renderBoard();
});

if (treeDepthBtn) {
  treeDepthBtn.addEventListener("click", () => {
    state.treePlyLimit = state.treePlyLimit >= 2 ? 1 : 2;
    renderVisualTree();
  });
}

if (logFilterSelect) {
  logFilterSelect.addEventListener("change", () => {
    state.logFilter = logFilterSelect.value;
    renderEvalLog();
  });
}

if (logClearBtn) {
  logClearBtn.addEventListener("click", () => {
    state.evalLog = [];
    renderEvalLog();
  });
}

if (copySnapshotBtn) {
  copySnapshotBtn.addEventListener("click", async () => {
    const text = buildReflectionSnapshot();
    try {
      await navigator.clipboard.writeText(text);
      if (copyFeedbackEl) copyFeedbackEl.textContent = "Copied snapshot to clipboard!";
    } catch {
      if (copyFeedbackEl) copyFeedbackEl.textContent = text;
    }
    window.setTimeout(() => {
      if (copyFeedbackEl && copyFeedbackEl.textContent === "Copied snapshot to clipboard!") {
        copyFeedbackEl.textContent = "";
      }
    }, 2600);
  });
}

function onCellClick(index) {
  commitHumanMove(index);
}

// Helpful keyboard shortcuts (ignore when typing in inputs/selects)
document.addEventListener("keydown", (event) => {
  if (event.target.matches("input, select, textarea, [contenteditable]")) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === "u") undoLastMove();
  else if (key === "r") loadPreset(state.preset, { animate: true });
  else if (key === "m" && isAiTurn() && !state.aiPending) runAiMove();
});

// Boot!
state.useAlphaBeta = alphaBetaToggle.checked;
state.autoReply = autoReplyToggle.checked;
state.preferFasterWins = fastWinsToggle.checked;
state.showHints = hintsToggle.checked;
loadPreset("winningShot", { animate: false });
