// Plunder Blocks — a pirate block-stacking game by Nathan.
// Drag loot onto the deck, fill rows and columns to plunder doubloons.

const N = 8;                       // deck is 8 × 8
const W = 420, H = 562;            // canvas drawing size
const CELL = 49;
const BX = 14, BY = 14;            // top-left of the deck
const BOARD = CELL * N;            // 392
const TRAY_Y = BY + BOARD + 18;    // loot tray under the deck
const TRAY_H = H - TRAY_Y;
const SLOT_W = W / 3;
const MINI = 25;                   // piece cell size while it waits in the tray

const LOOT = [
  { name: "gold", color: "#f2c14e" },
  { name: "ruby", color: "#d64550" },
  { name: "emerald", color: "#2fa36b" },
  { name: "sapphire", color: "#3a7bd5" },
  { name: "amethyst", color: "#9b5de5" },
  { name: "crate", color: "#b8804a" },
];

// ---------- Piece shapes ----------
// Each base shape is expanded into all of its rotations; the weight is shared between them.
const BASES = [
  { cells: [[0, 0]], weight: 2 },
  { cells: [[0, 0], [0, 1]], weight: 3 },
  { cells: [[0, 0], [0, 1], [0, 2]], weight: 3 },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], weight: 3 },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], weight: 2 },
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], weight: 3 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], weight: 2 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], weight: 1 },
  { cells: [[0, 0], [1, 0], [1, 1]], weight: 3 },
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], weight: 2 },
  { cells: [[0, 1], [1, 1], [2, 1], [2, 0]], weight: 2 },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], weight: 2 },
  { cells: [[0, 1], [0, 2], [1, 0], [1, 1]], weight: 1 },
  { cells: [[0, 0], [0, 1], [1, 1], [1, 2]], weight: 1 },
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], weight: 1 },
];

function normalize(cells) {
  const minR = Math.min(...cells.map((c) => c[0]));
  const minC = Math.min(...cells.map((c) => c[1]));
  return cells
    .map(([r, c]) => [r - minR, c - minC])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function rotate(cells) {
  return normalize(cells.map(([r, c]) => [c, -r]));
}

const SHAPES = [];
for (const base of BASES) {
  const seen = new Set();
  const forms = [];
  let cur = normalize(base.cells);
  for (let i = 0; i < 4; i++) {
    const key = JSON.stringify(cur);
    if (!seen.has(key)) { seen.add(key); forms.push(cur); }
    cur = rotate(cur);
  }
  for (const cells of forms) SHAPES.push({ cells, weight: base.weight / forms.length });
}
const TOTAL_WEIGHT = SHAPES.reduce((s, sh) => s + sh.weight, 0);

function randomShape() {
  let roll = Math.random() * TOTAL_WEIGHT;
  for (const sh of SHAPES) {
    roll -= sh.weight;
    if (roll <= 0) return sh;
  }
  return SHAPES[SHAPES.length - 1];
}

function makePiece() {
  const sh = randomShape();
  return {
    cells: sh.cells,
    rows: Math.max(...sh.cells.map((c) => c[0])) + 1,
    cols: Math.max(...sh.cells.map((c) => c[1])) + 1,
    loot: LOOT[Math.floor(Math.random() * LOOT.length)],
  };
}

// ---------- Game state ----------
const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlay = document.getElementById("overlay");
const live = document.getElementById("live");
const BEST_KEY = "plunder-blocks:best";
const SOUND_KEY = "plunder-blocks:sound";

let grid, coins, tray, score, shownScore, combo, over;
let best = Number(localStorage.getItem(BEST_KEY)) || 0;
let drag = null;     // { idx, x, y, lift }
let kbd = null;      // { idx, r, c } keyboard placement cursor
let effects = [];    // clearing blocks
let sparks = [];     // coin particles
let floaters = [];   // floating words
let shake = 0;

function newGame() {
  grid = Array.from({ length: N }, () => Array(N).fill(null));
  coins = new Set();
  score = 0;
  shownScore = 0;
  combo = 0;
  over = false;
  drag = null;
  kbd = null;
  effects = [];
  sparks = [];
  floaters = [];
  dropCoin();
  dealTray();
  overlay.hidden = true;
  updateHud();
  kick();
}

function dealTray() {
  // Deal three pieces, re-dealing a few times if none of them would fit.
  for (let tries = 0; tries < 30; tries++) {
    tray = [makePiece(), makePiece(), makePiece()];
    if (tray.some((p) => canPlaceAnywhere(p))) return;
  }
}

function fits(piece, r0, c0) {
  for (const [r, c] of piece.cells) {
    const rr = r0 + r, cc = c0 + c;
    if (rr < 0 || cc < 0 || rr >= N || cc >= N || grid[rr][cc]) return false;
  }
  return true;
}

function canPlaceAnywhere(piece) {
  for (let r = 0; r <= N - piece.rows; r++)
    for (let c = 0; c <= N - piece.cols; c++)
      if (fits(piece, r, c)) return true;
  return false;
}

function firstFit(piece) {
  // Start the keyboard cursor near the middle of the deck.
  const spots = [];
  for (let r = 0; r <= N - piece.rows; r++)
    for (let c = 0; c <= N - piece.cols; c++)
      if (fits(piece, r, c)) spots.push([r, c]);
  if (!spots.length) return [0, 0];
  const mid = (N - 1) / 2;
  spots.sort((a, b) =>
    Math.hypot(a[0] + piece.rows / 2 - mid, a[1] + piece.cols / 2 - mid) -
    Math.hypot(b[0] + piece.rows / 2 - mid, b[1] + piece.cols / 2 - mid));
  return spots[0];
}

function linesFilledBy(piece, r0, c0) {
  // Which rows and columns would be full if this piece landed here?
  const filled = (r, c) => grid[r][c] || piece.cells.some(([pr, pc]) => pr + r0 === r && pc + c0 === c);
  const rows = [], cols = [];
  for (let i = 0; i < N; i++) {
    let rowFull = true, colFull = true;
    for (let j = 0; j < N; j++) {
      if (!filled(i, j)) rowFull = false;
      if (!filled(j, i)) colFull = false;
    }
    if (rowFull) rows.push(i);
    if (colFull) cols.push(i);
  }
  return { rows, cols };
}

function dropCoin() {
  if (coins.size >= 3) return;
  const empty = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      if (!grid[r][c] && !coins.has(r + "," + c)) empty.push(r + "," + c);
  if (empty.length) coins.add(empty[Math.floor(Math.random() * empty.length)]);
}

const SHOUTS = ["", "Yo ho!", "Shiver me timbers!", "Blow me down!", "Kraken-sized plunder!"];

function place(idx, r0, c0) {
  const piece = tray[idx];
  if (!piece || !fits(piece, r0, c0)) return false;

  for (const [r, c] of piece.cells) grid[r0 + r][c0 + c] = { color: piece.loot.color };
  tray[idx] = null;
  let gained = piece.cells.length;

  const { rows, cols } = linesFilledBy({ cells: [] }, 0, 0);
  const lines = rows.length + cols.length;
  const centerX = BX + (c0 + piece.cols / 2) * CELL;
  const centerY = BY + (r0 + piece.rows / 2) * CELL;

  if (lines) {
    combo++;
    const clear = new Set();
    rows.forEach((r) => { for (let c = 0; c < N; c++) clear.add(r + "," + c); });
    cols.forEach((c) => { for (let r = 0; r < N; r++) clear.add(r + "," + c); });

    let coinCount = 0;
    for (const key of clear) {
      const [r, c] = key.split(",").map(Number);
      effects.push({ r, c, color: grid[r][c].color, t: 0, delay: (Math.abs(r - (r0 + 1)) + Math.abs(c - (c0 + 1))) * 0.025 });
      grid[r][c] = null;
      if (coins.has(key)) {
        coins.delete(key);
        coinCount++;
        burst(BX + (c + 0.5) * CELL, BY + (r + 0.5) * CELL, 14);
      }
    }

    const mult = Math.min(1 + 0.5 * (combo - 1), 4);
    const lineScore = Math.round((20 * lines + 20 * lines * (lines - 1)) * mult);
    gained += lineScore + coinCount * 50;

    floaters.push({ text: SHOUTS[Math.min(lines, 4)], x: centerX, y: centerY - 10, t: 0, big: true });
    if (combo > 1) floaters.push({ text: `Broadside ×${combo}!`, x: centerX, y: centerY + 22, t: -0.15 });
    if (coinCount) floaters.push({ text: `+${coinCount * 50} 🪙`, x: centerX, y: centerY + 50, t: -0.3 });

    if (grid.every((row) => row.every((cell) => !cell))) {
      gained += 300;
      floaters.push({ text: "Clean deck! +300", x: W / 2, y: BY + BOARD / 2, t: -0.45, big: true });
      burst(W / 2, BY + BOARD / 2, 40);
    }

    shake = Math.min(4 + lines * 3, 14);
    sfxClear(lines, combo);
    say(`${SHOUTS[Math.min(lines, 4)]} Cleared ${lines} line${lines > 1 ? "s" : ""}. ${gained} doubloons.`);
    if (Math.random() < 0.55) dropCoin();
  } else {
    combo = 0;
    sfxPlace();
  }

  score += gained;
  floaters.push({ text: `+${gained}`, x: centerX, y: centerY - 40, t: 0, small: true });

  if (tray.every((p) => !p)) dealTray();
  if (!tray.some((p) => p && canPlaceAnywhere(p))) endGame();

  updateHud();
  kick();
  return true;
}

function endGame() {
  over = true;
  drag = null;
  kbd = null;
  const isBest = score > best;
  if (isBest) {
    best = score;
    localStorage.setItem(BEST_KEY, String(best));
  }
  document.getElementById("finalScore").textContent = score;
  document.getElementById("rank").textContent = "Rank: " + rankFor(score);
  document.getElementById("newBest").hidden = !isBest;
  setTimeout(() => {
    sfxSink();
    overlay.hidden = false;
    document.getElementById("againBtn").focus();
  }, 700);
  say(`No room left on deck. You plundered ${score} doubloons.`);
}

function rankFor(s) {
  if (s >= 6000) return "👑 Pirate King";
  if (s >= 3000) return "🏴‍☠️ Captain";
  if (s >= 1500) return "🗡️ First Mate";
  if (s >= 700) return "⚓ Bosun";
  if (s >= 250) return "💣 Powder Monkey";
  return "🧽 Deckhand";
}

function updateHud() {
  bestEl.textContent = Math.max(best, score);
}

function say(text) { live.textContent = text; }

// ---------- Particles ----------
function burst(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 80 + Math.random() * 180;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, life: 0.8 + Math.random() * 0.5, spin: Math.random() * 6 });
  }
}

// ---------- Drawing ----------
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBlock(x, y, s, color, alpha = 1) {
  const pad = Math.max(1.5, s * 0.05);
  const bx = x + pad, by = y + pad, bs = s - pad * 2;
  const r = bs * 0.18;
  ctx.save();
  ctx.globalAlpha = alpha;
  // body
  const g = ctx.createLinearGradient(bx, by, bx, by + bs);
  g.addColorStop(0, shade(color, 0.28));
  g.addColorStop(1, shade(color, -0.25));
  ctx.fillStyle = g;
  roundRect(bx, by, bs, bs, r);
  ctx.fill();
  // bevel
  ctx.lineWidth = Math.max(1, s * 0.06);
  ctx.strokeStyle = shade(color, -0.45);
  ctx.stroke();
  // gem facet
  const inset = bs * 0.24;
  ctx.fillStyle = shade(color, 0.12);
  roundRect(bx + inset, by + inset, bs - inset * 2, bs - inset * 2, r * 0.6);
  ctx.fill();
  // shine
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.beginPath();
  ctx.ellipse(bx + bs * 0.32, by + bs * 0.26, bs * 0.16, bs * 0.08, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoin(x, y, rad, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(x - rad * 0.3, y - rad * 0.3, rad * 0.1, x, y, rad);
  g.addColorStop(0, "#fff1b0");
  g.addColorStop(0.6, "#f2c14e");
  g.addColorStop(1, "#b07d17");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rad, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#8a5d0c";
  ctx.lineWidth = Math.max(1, rad * 0.14);
  ctx.beginPath();
  ctx.arc(x, y, rad * 0.68, 0, Math.PI * 2);
  ctx.stroke();
  // crossed bones on the face
  ctx.lineWidth = Math.max(1, rad * 0.16);
  ctx.lineCap = "round";
  const k = rad * 0.35;
  ctx.beginPath();
  ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k);
  ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k);
  ctx.stroke();
  ctx.restore();
}

function drawDeck() {
  // wooden frame
  ctx.fillStyle = "#4a2d17";
  roundRect(BX - 8, BY - 8, BOARD + 16, BOARD + 16, 14);
  ctx.fill();
  ctx.strokeStyle = "#c8913e";
  ctx.lineWidth = 3;
  ctx.stroke();

  // planks
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const x = BX + c * CELL, y = BY + r * CELL;
      ctx.fillStyle = (r + c) % 2 ? "#5b3a22" : "#644028";
      ctx.fillRect(x, y, CELL, CELL);
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, CELL - 1);
      // wood grain
      ctx.strokeStyle = "rgba(255,220,170,0.07)";
      ctx.beginPath();
      ctx.moveTo(x + 4, y + CELL * 0.35);
      ctx.lineTo(x + CELL - 4, y + CELL * 0.32);
      ctx.moveTo(x + 4, y + CELL * 0.7);
      ctx.lineTo(x + CELL - 4, y + CELL * 0.72);
      ctx.stroke();
    }
  }

  // corner nails
  ctx.fillStyle = "#c8913e";
  for (const [x, y] of [[BX - 2, BY - 2], [BX + BOARD + 2, BY - 2], [BX - 2, BY + BOARD + 2], [BX + BOARD + 2, BY + BOARD + 2]]) {
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  // doubloons waiting on empty planks
  for (const key of coins) {
    const [r, c] = key.split(",").map(Number);
    if (!grid[r][c]) drawCoin(BX + (c + 0.5) * CELL, BY + (r + 0.5) * CELL, CELL * 0.26);
  }
}

function drawPlaced() {
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++)
      if (grid[r][c]) {
        drawBlock(BX + c * CELL, BY + r * CELL, CELL, grid[r][c].color);
        if (coins.has(r + "," + c)) drawCoin(BX + (c + 0.78) * CELL, BY + (r + 0.24) * CELL, CELL * 0.14);
      }
}

function drawGhost(piece, r0, c0, ok) {
  if (ok) {
    const { rows, cols } = linesFilledBy(piece, r0, c0);
    ctx.save();
    ctx.fillStyle = piece.loot.color;
    ctx.globalAlpha = 0.28;
    for (const r of rows) ctx.fillRect(BX, BY + r * CELL, BOARD, CELL);
    for (const c of cols) ctx.fillRect(BX + c * CELL, BY, CELL, BOARD);
    ctx.restore();
    for (const [r, c] of piece.cells) drawBlock(BX + (c0 + c) * CELL, BY + (r0 + r) * CELL, CELL, piece.loot.color, 0.45);
  } else {
    ctx.save();
    ctx.strokeStyle = "rgba(255,90,90,0.9)";
    ctx.lineWidth = 3;
    for (const [r, c] of piece.cells) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
      ctx.strokeRect(BX + cc * CELL + 4, BY + rr * CELL + 4, CELL - 8, CELL - 8);
    }
    ctx.restore();
  }
}

function slotCenter(i) {
  return { x: SLOT_W * (i + 0.5), y: TRAY_Y + TRAY_H / 2 };
}

function drawTray() {
  // treasure chest tray
  ctx.fillStyle = "rgba(40,20,8,0.55)";
  roundRect(6, TRAY_Y - 6, W - 12, TRAY_H - 2, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(200,145,62,0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  tray.forEach((piece, i) => {
    if (!piece) return;
    if (drag && drag.idx === i) return;
    const { x, y } = slotCenter(i);
    const fitsSomewhere = canPlaceAnywhere(piece);
    const selected = kbd && kbd.idx === i;
    const s = MINI;
    const ox = x - (piece.cols * s) / 2, oy = y - (piece.rows * s) / 2;
    if (selected) {
      ctx.strokeStyle = "#ffd36b";
      ctx.lineWidth = 2;
      roundRect(SLOT_W * i + 10, TRAY_Y + 2, SLOT_W - 20, TRAY_H - 18, 10);
      ctx.stroke();
    }
    for (const [r, c] of piece.cells) drawBlock(ox + c * s, oy + r * s, s, piece.loot.color, fitsSomewhere ? 1 : 0.3);
    ctx.fillStyle = "rgba(255,240,210,0.45)";
    ctx.font = "bold 12px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), SLOT_W * i + 18, TRAY_Y + 14);
  });
}

function dragAnchor() {
  const piece = tray[drag.idx];
  const left = drag.x - (piece.cols * CELL) / 2;
  const top = drag.y - drag.lift - (piece.rows * CELL) / 2;
  return {
    left, top,
    r0: Math.round((top - BY) / CELL),
    c0: Math.round((left - BX) / CELL),
  };
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

  drawDeck();
  drawPlaced();

  // ghost preview
  if (drag) {
    const a = dragAnchor();
    const piece = tray[drag.idx];
    const onBoard = a.left > BX - CELL && a.left < BX + BOARD && a.top > BY - CELL && a.top < BY + BOARD;
    if (onBoard) drawGhost(piece, a.r0, a.c0, fits(piece, a.r0, a.c0));
  } else if (kbd && tray[kbd.idx]) {
    drawGhost(tray[kbd.idx], kbd.r, kbd.c, fits(tray[kbd.idx], kbd.r, kbd.c));
  }

  // clearing blocks pop and fade
  for (const e of effects) {
    const t = Math.max(0, e.t - e.delay);
    const k = Math.min(1, t / 0.35);
    const s = CELL * (1 + k * 0.35);
    const off = (CELL - s) / 2;
    if (k < 1) drawBlock(BX + e.c * CELL + off, BY + e.r * CELL + off, s, e.t < e.delay ? e.color : "#fff3cf", 1 - k);
  }

  ctx.restore();

  drawTray();

  // piece being dragged
  if (drag) {
    const piece = tray[drag.idx];
    const a = dragAnchor();
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    for (const [r, c] of piece.cells) drawBlock(a.left + c * CELL, a.top + r * CELL, CELL, piece.loot.color);
    ctx.restore();
  }

  // coins flying
  for (const p of sparks) {
    const a = 1 - p.t / p.life;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(Math.abs(Math.cos(p.t * p.spin)) * 0.8 + 0.2, 1);
    drawCoin(0, 0, 7, a);
    ctx.restore();
  }

  // floating words
  ctx.textAlign = "center";
  for (const f of floaters) {
    if (f.t < 0) continue;
    const a = f.t < 0.15 ? f.t / 0.15 : 1 - Math.max(0, f.t - 0.7) / 0.5;
    const y = f.y - f.t * 40;
    const size = f.big ? 30 : f.small ? 16 : 22;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = `bold ${size}px Georgia, serif`;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#3b1d08";
    const x = Math.min(W - 20, Math.max(20, f.x));
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.small ? "#fff3cf" : "#ffd36b";
    ctx.fillText(f.text, x, y);
    ctx.restore();
  }
}

// ---------- Animation loop (only runs while something moves) ----------
let rafId = 0;
let last = 0;

function busy() {
  return drag || effects.length || sparks.length || floaters.length || shake > 0.2 ||
    shownScore !== score;
}

function kick() {
  if (!rafId) rafId = requestAnimationFrame(tick);
}

function tick(now) {
  rafId = 0;
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
  last = now;

  for (const e of effects) e.t += dt;
  effects = effects.filter((e) => e.t - e.delay < 0.35);
  for (const p of sparks) {
    p.t += dt;
    p.vy += 420 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  sparks = sparks.filter((p) => p.t < p.life);
  for (const f of floaters) f.t += dt;
  floaters = floaters.filter((f) => f.t < 1.2);
  shake *= Math.pow(0.02, dt);

  if (shownScore !== score) {
    const step = Math.max(1, Math.ceil((score - shownScore) * Math.min(1, dt * 8)));
    shownScore = Math.min(score, shownScore + step);
    scoreEl.textContent = shownScore;
  }

  draw();
  if (busy() && !document.hidden) kick();
  else last = 0;
}

document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });

// ---------- Pointer input ----------
function toCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) * W) / rect.width,
    y: ((e.clientY - rect.top) * H) / rect.height,
  };
}

canvas.addEventListener("pointerdown", (e) => {
  if (over) return;
  unlockAudio();
  const { x, y } = toCanvas(e);
  if (y < TRAY_Y - 10) return;
  const idx = Math.min(2, Math.max(0, Math.floor(x / SLOT_W)));
  if (!tray[idx]) return;
  const piece = tray[idx];
  kbd = null;
  drag = {
    idx, x, y,
    // Lift the piece above a finger so you can see where it goes.
    lift: e.pointerType === "touch" ? (piece.rows * CELL) / 2 + 46 : 0,
  };
  canvas.setPointerCapture(e.pointerId);
  sfxPick();
  e.preventDefault();
  kick();
});

canvas.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const { x, y } = toCanvas(e);
  drag.x = x;
  drag.y = y;
  kick();
});

function endDrag() {
  if (!drag) return;
  const a = dragAnchor();
  const idx = drag.idx;
  drag = null;
  if (!place(idx, a.r0, a.c0)) sfxNope();
  kick();
}

canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", () => { drag = null; kick(); });

// ---------- Keyboard input ----------
canvas.addEventListener("keydown", (e) => {
  if (over) return;
  if (["1", "2", "3"].includes(e.key)) {
    const idx = Number(e.key) - 1;
    if (!tray[idx]) return;
    unlockAudio();
    const [r, c] = firstFit(tray[idx]);
    kbd = { idx, r, c };
    sfxPick();
    e.preventDefault();
    kick();
    return;
  }
  if (!kbd) {
    if (["Enter", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      const idx = tray.findIndex((p) => p && canPlaceAnywhere(p));
      if (idx >= 0) {
        const [r, c] = firstFit(tray[idx]);
        kbd = { idx, r, c };
        e.preventDefault();
        kick();
      }
    }
    return;
  }
  const piece = tray[kbd.idx];
  const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (move) {
    kbd.r = Math.max(0, Math.min(N - piece.rows, kbd.r + move[0]));
    kbd.c = Math.max(0, Math.min(N - piece.cols, kbd.c + move[1]));
    e.preventDefault();
  } else if (e.key === "Enter" || e.key === " ") {
    unlockAudio();
    if (place(kbd.idx, kbd.r, kbd.c)) {
      const next = tray.findIndex((p) => p && canPlaceAnywhere(p));
      if (next >= 0 && !over) {
        const [r, c] = firstFit(tray[next]);
        kbd = { idx: next, r, c };
      } else kbd = null;
    } else sfxNope();
    e.preventDefault();
  } else if (e.key === "Escape") {
    kbd = null;
  }
  kick();
});

// ---------- Sound (made with the Web Audio API, no files) ----------
let actx = null;
let soundOn = localStorage.getItem(SOUND_KEY) !== "off";
const soundBtn = document.getElementById("soundBtn");

function syncSoundBtn() {
  soundBtn.textContent = soundOn ? "🔊 Sound" : "🔇 Sound";
  soundBtn.setAttribute("aria-pressed", String(soundOn));
}

function unlockAudio() {
  if (!soundOn) return;
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    actx = new AC();
  }
  if (actx.state === "suspended") actx.resume();
}

function tone(freq, dur, { type = "triangle", vol = 0.12, when = 0, slide = 0 } = {}) {
  if (!soundOn || !actx) return;
  const t = actx.currentTime + when;
  const osc = actx.createOscillator();
  const gain = actx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(actx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

const sfxPick = () => tone(520, 0.06, { type: "square", vol: 0.04 });
const sfxPlace = () => { tone(140, 0.12, { type: "sine", vol: 0.25, slide: 0.6 }); tone(90, 0.1, { type: "triangle", vol: 0.12 }); };
const sfxNope = () => tone(180, 0.15, { type: "sawtooth", vol: 0.05, slide: 0.7 });
function sfxClear(lines, streak) {
  // A little sea-shanty arpeggio, higher for bigger clears.
  const scale = [392, 440, 494, 523, 587, 659, 698, 784, 880];
  const start = Math.min(streak - 1, 4);
  for (let i = 0; i < 3 + lines; i++) {
    tone(scale[Math.min(scale.length - 1, start + i)], 0.18, { when: i * 0.07, vol: 0.1 });
  }
  tone(110, 0.25, { type: "sine", vol: 0.25, slide: 0.5 });
}
function sfxSink() {
  [392, 370, 349, 294].forEach((f, i) => tone(f, 0.35, { type: "triangle", when: i * 0.22, vol: 0.12, slide: 0.97 }));
}

soundBtn.addEventListener("click", () => {
  soundOn = !soundOn;
  localStorage.setItem(SOUND_KEY, soundOn ? "on" : "off");
  syncSoundBtn();
  if (soundOn) { unlockAudio(); sfxPick(); }
});

// ---------- Buttons ----------
document.getElementById("newBtn").addEventListener("click", () => { newGame(); canvas.focus(); });
document.getElementById("againBtn").addEventListener("click", () => { newGame(); canvas.focus(); });

// ---------- Sharp drawing on high-DPI screens ----------
function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const rect = canvas.getBoundingClientRect();
  const scale = Math.max(1, (rect.width / W) * dpr);
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  kick();
}

new ResizeObserver(fitCanvas).observe(canvas);
syncSoundBtn();
newGame();
fitCanvas();
