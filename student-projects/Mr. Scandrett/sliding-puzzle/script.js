import { solvedBoard, isSolved, movableTiles, slide, shuffle, isSolvable, solveAStar } from "./rules.js";

const boardFrameEl = document.getElementById("boardFrame");
const trayWellsEl = document.getElementById("trayWells");
const tilesLayerEl = document.getElementById("tilesLayer");
const statusEl = document.getElementById("status");
const sizeButtons = Array.from(document.querySelectorAll(".seg-btn[data-size]"));
const movesEl = document.getElementById("moves");
const misplacedEl = document.getElementById("misplaced");
const homeCountEl = document.getElementById("homeCount");
const progressFillEl = document.getElementById("progressFill");
const shuffleBtn = document.getElementById("shuffleBtn");
const solveBtn = document.getElementById("solveBtn");
const solveBtnLabelEl = document.getElementById("solveBtnLabel");
const solveIconPlayEl = document.getElementById("solveIconPlay");
const solveIconStopEl = document.getElementById("solveIconStop");
const loydBtn = document.getElementById("loydBtn");
const reportEl = document.getElementById("searchReport");

const game = { n: 3, board: solvedBoard(3), moves: 0, timer: null, loyd: false };
let builtSize = 0;
const tileNodes = new Map();

function setStatus(text, tone = "") {
  statusEl.textContent = text;
  statusEl.dataset.tone = tone;
}

function updateSizeButtons(n) {
  for (const btn of sizeButtons) {
    btn.setAttribute("aria-pressed", Number(btn.dataset.size) === n ? "true" : "false");
  }
}

function setSolveRunning(running) {
  solveBtn.classList.toggle("is-running", running);
  solveBtnLabelEl.textContent = running ? "Stop A*" : "Solve with A*";
  solveIconPlayEl.hidden = running;
  solveIconStopEl.hidden = !running;
}

function rebuildBoardDOM(n) {
  builtSize = n;
  boardFrameEl.style.setProperty("--n", n);
  boardFrameEl.style.setProperty("--tile-gap", n === 4 ? "6px" : "8px");

  trayWellsEl.innerHTML = "";
  const total = n * n;
  for (let i = 0; i < total; i += 1) {
    const well = document.createElement("div");
    well.className = i === total - 1 ? "well well--goal" : "well";
    well.textContent = i === total - 1 ? "◇" : String(i + 1);
    trayWellsEl.appendChild(well);
  }

  tilesLayerEl.innerHTML = "";
  tileNodes.clear();
  for (let v = 1; v < total; v += 1) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile";
    tile.textContent = String(v);
    tile.dataset.value = String(v);
    tile.addEventListener("click", () => {
      const idx = Number(tile.dataset.index);
      clickTile(idx, tile);
    });
    tile.addEventListener("animationend", () => {
      tile.classList.remove("tile--blocked");
    });
    tileNodes.set(v, tile);
    tilesLayerEl.appendChild(tile);
  }
}

function directionTowardGap(index, gap, n) {
  const dr = Math.floor(gap / n) - Math.floor(index / n);
  const dc = (gap % n) - (index % n);
  if (dr === -1 && dc === 0) return "up";
  if (dr === 1 && dc === 0) return "down";
  if (dr === 0 && dc === -1) return "left";
  if (dr === 0 && dc === 1) return "right";
  return "";
}

function render() {
  const { n, board } = game;
  if (builtSize !== n) rebuildBoardDOM(n);

  const gap = board.indexOf(0);
  const movable = new Set(movableTiles(board, n));
  let misplacedCount = 0;

  board.forEach((v, i) => {
    if (!v) return;
    const tile = tileNodes.get(v);
    const isHome = v === i + 1;
    const isMovable = movable.has(i);
    if (!isHome) misplacedCount += 1;

    tile.dataset.index = String(i);
    tile.style.setProperty("--col", String(i % n));
    tile.style.setProperty("--row", String(Math.floor(i / n)));
    tile.classList.toggle("home", isHome);
    tile.classList.toggle("movable", isMovable);
    tile.classList.toggle("tile--loyd", game.loyd && (v === 14 || v === 15));

    if (isMovable) {
      tile.dataset.dir = directionTowardGap(i, gap, n);
    } else {
      delete tile.dataset.dir;
    }

    const parts = [`Tile ${v}`];
    if (isHome) parts.push("in home position");
    if (isMovable) parts.push("can slide");
    tile.setAttribute("aria-label", parts.join(", "));
  });

  const totalTiles = n * n - 1;
  const homeTotal = totalTiles - misplacedCount;
  movesEl.textContent = String(game.moves);
  misplacedEl.textContent = String(misplacedCount);
  homeCountEl.textContent = `${homeTotal} / ${totalTiles}`;
  progressFillEl.style.width = `${Math.round((homeTotal / totalTiles) * 100)}%`;
  boardFrameEl.classList.toggle("solved-glow", isSolved(board));
}

function clickTile(i, tileEl = null) {
  stopSolving();
  const next = slide(game.board, i, game.n);
  if (!next) {
    const targetTile = tileEl || tileNodes.get(game.board[i]);
    if (targetTile) {
      targetTile.classList.remove("tile--blocked");
      void targetTile.offsetWidth;
      targetTile.classList.add("tile--blocked");
    }
    setStatus("Only a tile next to the gap can slide.", "warn");
    return;
  }
  game.board = next;
  game.moves += 1;
  render();
  if (isSolved(game.board)) setStatus(`Solved in ${game.moves} moves!`, "win");
  else setStatus(game.loyd ? "Keep trying… (Loyd's puzzle)" : "Keep going.");
}

function newShuffle() {
  stopSolving();
  updateSizeButtons(game.n);
  // enough random slides to mix well, few enough that A* stays quick on 4 x 4
  game.board = shuffle(game.n, game.n === 3 ? 60 : 36);
  game.moves = 0;
  game.loyd = false;
  reportEl.textContent = "";
  render();
  setStatus("Put the tiles in order. Green tiles are already home.");
}

function stopSolving() {
  if (game.timer !== null) {
    window.clearTimeout(game.timer);
    game.timer = null;
  }
  setSolveRunning(false);
}

solveBtn.addEventListener("click", () => {
  if (game.timer !== null) {
    stopSolving();
    setStatus("A* playback paused.");
    return;
  }
  stopSolving();
  if (!isSolvable(game.board, game.n)) {
    reportEl.textContent = "A* checked the parity first: this arrangement can never be solved, so there is nothing to search for.";
    setStatus("Unsolvable! Two tiles are swapped, and no sequence of slides can swap them back.", "warn");
    return;
  }
  const { moves, explored } = solveAStar(game.board, game.n, 150000);
  if (!moves) {
    reportEl.textContent = `A* examined ${explored.toLocaleString()} positions and ran out of time. Try a new shuffle.`;
    return;
  }
  if (moves.length === 0) {
    reportEl.textContent = "Already solved in 0 moves.";
    setStatus("Already solved!", "win");
    return;
  }
  setSolveRunning(true);
  const queue = moves.slice();
  let step = 0;
  reportEl.textContent = `Step 0 of ${moves.length} · A* examined ${explored.toLocaleString()} positions.`;
  (function play() {
    if (!queue.length) {
      stopSolving();
      reportEl.textContent = `A* examined ${explored.toLocaleString()} positions and found the shortest solution: ${moves.length} moves.`;
      setStatus(`Solved by A* in ${moves.length} moves, the fewest possible.`, "win");
      return;
    }
    game.board = slide(game.board, queue.shift(), game.n);
    game.moves += 1;
    step += 1;
    reportEl.textContent = `Step ${step} of ${moves.length} · A* examined ${explored.toLocaleString()} positions.`;
    render();
    game.timer = window.setTimeout(play, 230);
  })();
});

loydBtn.addEventListener("click", () => {
  stopSolving();
  game.n = 4;
  updateSizeButtons(4);
  const board = solvedBoard(4);
  [board[13], board[14]] = [board[14], board[13]];
  game.board = board;
  game.moves = 0;
  game.loyd = true;
  reportEl.textContent = "";
  render();
  setStatus("Loyd's puzzle: only 14 and 15 are swapped. Can you fix it? (Press Solve with A* when you want the answer.)");
});

document.addEventListener("keydown", (event) => {
  if (event.target.closest("input, select, textarea")) return;
  const { n, board } = game;
  const gap = board.indexOf(0);
  // the arrow moves a tile in that direction, into the gap
  const from = { ArrowUp: gap + n, ArrowDown: gap - n, ArrowLeft: gap + 1, ArrowRight: gap - 1 }[event.key];
  if (from === undefined) return;
  if (movableTiles(board, n).includes(from)) {
    event.preventDefault();
    clickTile(from);
  }
});

shuffleBtn.addEventListener("click", newShuffle);
for (const btn of sizeButtons) {
  btn.addEventListener("click", () => {
    const nextSize = Number(btn.dataset.size);
    if (nextSize === game.n && !game.loyd) return;
    game.n = nextSize;
    newShuffle();
  });
}

newShuffle();
