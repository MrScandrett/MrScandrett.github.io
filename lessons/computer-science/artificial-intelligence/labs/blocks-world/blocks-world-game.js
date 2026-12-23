(function () {
  const tabGame = document.getElementById("bw-tab-game");
  const tabLab = document.getElementById("bw-tab-lab");
  const panelGame = document.getElementById("bw-game-panel");
  const panelLab = document.getElementById("blocks-live");

  const levelPill = document.getElementById("bwg-level-pill");
  const levelDotsEl = document.getElementById("bwg-level-dots");
  const scoreEl = document.getElementById("bwg-score");
  const streakEl = document.getElementById("bwg-streak");
  const movesEl = document.getElementById("bwg-moves");
  const soundBtn = document.getElementById("bwg-sound");
  const undoBtn = document.getElementById("bwg-undo");
  const resetBtn = document.getElementById("bwg-reset");
  const speechEl = document.getElementById("bwg-speech");
  const popEl = document.getElementById("bwg-pop");
  const sceneSvg = document.getElementById("bwg-scene");
  const confettiEl = document.getElementById("bwg-confetti");
  const kindBadge = document.getElementById("bwg-kind-badge");
  const starsLiveEl = document.getElementById("bwg-stars-live");
  const titleEl = document.getElementById("bwg-title");
  const promptEl = document.getElementById("bwg-prompt");
  const goalEl = document.getElementById("bwg-goal");
  const hintBtn = document.getElementById("bwg-hint-btn");
  const inspectBtn = document.getElementById("bwg-inspect-btn");
  const hintTextEl = document.getElementById("bwg-hint-text");
  const winBanner = document.getElementById("bwg-win-banner");
  const winStarsEl = document.getElementById("bwg-win-stars");
  const winTitleEl = document.getElementById("bwg-win-title");
  const winSubEl = document.getElementById("bwg-win-sub");
  const nextBtn = document.getElementById("bwg-next-btn");
  const ctrlTipEl = document.getElementById("bwg-ctrl-tip");
  const modeTilesBtn = document.getElementById("bwg-mode-tiles");
  const modeTypeBtn = document.getElementById("bwg-mode-type");
  const tileControls = document.getElementById("bwg-tile-controls");
  const trackEl = document.getElementById("bwg-track");
  const bankEl = document.getElementById("bwg-bank");
  const clearTrackBtn = document.getElementById("bwg-clear-track");
  const sendTilesBtn = document.getElementById("bwg-send-tiles");
  const typeForm = document.getElementById("bwg-type-form");
  const typeInput = document.getElementById("bwg-type-input");
  const stTokens = document.getElementById("bwg-st-tokens");
  const stSyntax = document.getElementById("bwg-st-syntax");
  const stRef = document.getElementById("bwg-st-ref");
  const stState = document.getElementById("bwg-st-state");
  const trophyEl = document.getElementById("bwg-trophy");
  const trophyStatsEl = document.getElementById("bwg-trophy-stats");
  const playAgainBtn = document.getElementById("bwg-play-again");
  const openLabBtn = document.getElementById("bwg-open-lab");

  if (!tabGame || !tabLab || !panelGame || !panelLab || !sceneSvg || !trackEl || !bankEl) return;

  // ── Mode Tab Switcher ──────────────────────────────────────────
  function switchTab(mode, scrollTarget = null) {
    const isGame = mode === "game";
    tabGame.classList.toggle("is-active", isGame);
    tabGame.setAttribute("aria-selected", String(isGame));
    tabLab.classList.toggle("is-active", !isGame);
    tabLab.setAttribute("aria-selected", String(!isGame));
    panelGame.hidden = !isGame;
    panelLab.hidden = isGame;
    if (scrollTarget) {
      scrollTarget.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  tabGame.addEventListener("click", () => switchTab("game"));
  tabLab.addEventListener("click", () => switchTab("lab"));

  [tabGame, tabLab].forEach((tab) => {
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const next = tab === tabGame ? tabLab : tabGame;
        switchTab(next === tabGame ? "game" : "lab");
        next.focus();
      }
    });
  });

  // Expose helper for experiment cards & game handoff
  function openWorkbenchWith(command) {
    switchTab("lab", panelLab);
    const input = document.getElementById("bw-command");
    if (input) {
      input.value = command;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      setTimeout(() => input.focus({ preventScroll: true }), 180);
    }
  }

  document.querySelectorAll(".bw-exp-try").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopImmediatePropagation();
      openWorkbenchWith(btn.getAttribute("data-try") || "move A to table");
    }, true);
  });

  // ── Lightweight Web Audio Synth (optional, muted cleanly on toggle) ──
  let soundOn = true;
  let audioCtx = null;
  function tone(freq, dur = 0.08, type = "sine", vol = 0.08, delay = 0) {
    if (!soundOn) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const now = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch { /* ignore audio restrictions */ }
  }
  const sfxTile = () => tone(520, 0.055, "triangle", 0.06);
  const sfxPop = () => tone(340, 0.05, "sine", 0.05);
  const sfxError = () => { tone(190, 0.12, "sawtooth", 0.06); tone(145, 0.16, "sawtooth", 0.05, 0.09); };
  const sfxMove = () => { tone(392, 0.08, "triangle", 0.07); tone(523, 0.12, "triangle", 0.07, 0.07); };
  const sfxWin = () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", 0.08, i * 0.08)); };

  soundBtn.addEventListener("click", () => {
    soundOn = !soundOn;
    soundBtn.setAttribute("aria-pressed", String(soundOn));
    soundBtn.textContent = soundOn ? "🔊" : "🔇";
  });

  // ── Block Visual Palette ───────────────────────────────────────
  const BLOCKS = ["A", "B", "C", "D"];
  const BLOCK_STYLE = {
    A: { fill: "#f43f5e", top: "#fb7185", stroke: "#9f1239", text: "#ffffff" },
    B: { fill: "#3b82f6", top: "#60a5fa", stroke: "#1e40af", text: "#ffffff" },
    C: { fill: "#f59e0b", top: "#fcd34d", stroke: "#92400e", text: "#2a1800" },
    D: { fill: "#22c55e", top: "#4ade80", stroke: "#166534", text: "#052e16" }
  };

  // ── 5 Escalating Missions ──────────────────────────────────────
  const MISSIONS = [
    {
      id: "first-lift",
      kind: "Build",
      title: "First Lift",
      prompt: "Put block <strong>A</strong> on the table so the robot can reach <strong>B</strong>.",
      hint: "Try: move A to table",
      par: 1,
      initial: { A: "B", B: "table", C: "table", D: "C" },
      goalStacks: [["B"], ["A"], ["D", "C"]],
      goalCheck: (on) => on.get("A") === "table",
      bank: ["move", "A", "B", "to", "onto", "table"],
      preset: []
    },
    {
      id: "bug-fixer",
      kind: "Bug Fix",
      title: "Fix the Garbled Order",
      prompt: "A goofy bot scrambled the command! Repair word order to put <strong>D</strong> on top of <strong>A</strong>.",
      hint: "Tap “onto” to pull it out, then rebuild: move D onto A",
      par: 1,
      initial: { A: "table", B: "table", C: "table", D: "table" },
      goalStacks: [["D", "A"], ["B"], ["C"]],
      goalCheck: (on) => on.get("D") === "A",
      bank: ["move", "stack", "D", "A", "onto", "to", "table"],
      preset: ["move", "onto", "D", "A"]
    },
    {
      id: "ghost-trap",
      kind: "Debug",
      title: "Beware the Ghost Block",
      prompt: "Stack <strong>D</strong> onto <strong>B</strong>. Watch out — one tile in the bank isn't even on the table!",
      hint: "Skip Z! First clear B with “move A to table”, then “move D onto B”.",
      par: 2,
      initial: { A: "B", B: "table", C: "table", D: "C" },
      goalStacks: [["D", "B"], ["A"], ["C"]],
      goalCheck: (on) => on.get("D") === "B",
      bank: ["move", "A", "B", "D", "Z", "to", "onto", "table"],
      preset: []
    },
    {
      id: "flip-stack",
      kind: "Plan",
      title: "Flip A and B",
      prompt: "Right now A sits on B. Flip them so <strong>B</strong> sits on <strong>A</strong>!",
      hint: "Can't lift B while A is on it! Try “unstack A from B”, then “stack B on A”.",
      par: 2,
      initial: { A: "B", B: "table", C: "table", D: "C" },
      goalStacks: [["B", "A"], ["D", "C"]],
      goalCheck: (on) => on.get("B") === "A" && on.get("A") === "table",
      bank: ["unstack", "stack", "move", "A", "B", "from", "on", "to", "table"],
      preset: []
    },
    {
      id: "sky-spire",
      kind: "Master",
      title: "Sky Spire",
      prompt: "Build one giant 4-block tower: <strong>D</strong> on <strong>C</strong> on <strong>B</strong> on <strong>A</strong>!",
      hint: "Uncover B → move B onto A → uncover C → stack C onto B → stack D onto C. (Or type clear B!)",
      par: 5,
      initial: { A: "B", B: "table", C: "table", D: "C" },
      goalStacks: [["D", "C", "B", "A"]],
      goalCheck: (on) => on.get("A") === "table" && on.get("B") === "A" && on.get("C") === "B" && on.get("D") === "C",
      bank: ["move", "clear", "A", "B", "C", "D", "onto", "to", "table"],
      preset: []
    }
  ];

  // ── Game State ─────────────────────────────────────────────────
  const game = {
    missionIndex: 0,
    on: new Map(),
    history: [],
    track: [],
    inputMode: "tiles",
    moves: 0,
    mistakes: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    missionStars: new Map(),
    missionWon: false,
    busy: false,
    craneX: 280,
    cableLen: 26,
    holding: null,
    mood: "idle", // idle | happy | syntax | ref | blocked | win
    slotPositions: new Map()
  };

  // ── Grammar Parser (aligned with Workbench) ────────────────────
  const rules = [
    { id: "move_onto", pattern: /^(?:move|put) ([a-z]) (?:onto|on) ([a-z])$/, intent: "move_onto" },
    { id: "move_table", pattern: /^(?:move|put) ([a-z]) (?:to|on|onto) (?:the )?table$/, intent: "move_table" },
    { id: "stack_on", pattern: /^stack ([a-z]) (?:on|onto) ([a-z])$/, intent: "move_onto" },
    { id: "unstack_from", pattern: /^unstack ([a-z]) from ([a-z])$/, intent: "unstack_from" },
    { id: "clear", pattern: /^clear ([a-z])$/, intent: "clear" },
    { id: "show_state", pattern: /^show state$/, intent: "show_state" }
  ];

  const VERBS = new Set(["move", "put", "stack", "unstack", "clear", "show"]);
  const RELS = new Set(["onto", "on", "to", "from"]);

  function normalize(s) {
    return String(s || "").toLowerCase().trim().replace(/\s+/g, " ");
  }

  function parse(raw) {
    const text = normalize(raw);
    const words = text ? text.split(" ").filter(Boolean) : [];
    if (!text) return { error: "empty", words, msg: "Pick a few word tiles (or type a command) first!" };
    for (const r of rules) {
      const m = text.match(r.pattern);
      if (m) return { ok: true, intent: r.intent, x: m[1]?.toUpperCase(), y: m[2]?.toUpperCase(), raw: text, words };
    }
    const [w0, w1, w2, w3] = words;
    if (VERBS.has(w0) && RELS.has(w1) && /^[a-z]$/.test(w2 || "") && /^[a-z]$/.test(w3 || "")) {
      return { error: "syntax", words, msg: `Oops! "${w1}" came too soon. Try "${w0} ${w2.toUpperCase()} ${w1} ${w3.toUpperCase()}"!` };
    }
    if (!VERBS.has(w0)) {
      return { error: "syntax", words, msg: `I don't know the verb "${w0}". Start with move, put, stack, unstack, or clear!` };
    }
    return { error: "syntax", words, msg: `Grammar mismatch! Try: move A onto B, move A to table, or unstack A from B.` };
  }

  function topOf(target, onMap = game.on) {
    for (const b of BLOCKS) {
      if (onMap.get(b) === target) return b;
    }
    return null;
  }

  function isClear(block, onMap = game.on) {
    return topOf(block, onMap) === null;
  }

  function buildStacks(onMap = game.on) {
    const bottoms = BLOCKS.filter((b) => onMap.get(b) === "table");
    return bottoms.map((bottom) => {
      const stack = [bottom];
      let cur = bottom;
      while (true) {
        const next = topOf(cur, onMap);
        if (!next) break;
        stack.push(next);
        cur = next;
      }
      return stack;
    });
  }

  function roleForWord(word, index, totalWords) {
    const w = word.toLowerCase();
    if (index === 0 && VERBS.has(w)) return "action";
    if (RELS.has(w)) return "relation";
    if (w === "the") return "relation";
    if (w === "table") return "destination";
    if (/^[a-z]$/.test(w)) {
      if (index === 1) return "source";
      if (index === totalWords - 1) return "destination";
      return "source";
    }
    return "unmatched";
  }

  // ── SVG Arena Rendering ────────────────────────────────────────
  const TABLE_Y = 222;
  const BLOCK_W = 68;
  const BLOCK_H = 38;
  const STACK_GAP = 4;
  const LANE_X = [108, 222, 336, 450];

  function computeBlockCoords(onMap = game.on) {
    const stacks = buildStacks(onMap);
    const coords = new Map();
    const laneCount = stacks.length;
    const totalSpan = Math.max(laneCount - 1, 0) * 110;
    const startX = 280 - totalSpan / 2;

    stacks.forEach((stack, si) => {
      const cx = startX + si * 110;
      stack.forEach((b, hi) => {
        coords.set(b, {
          cx,
          y: TABLE_Y - (hi + 1) * BLOCK_H - hi * STACK_GAP
        });
      });
    });
    return coords;
  }

  function freeTableX() {
    const stacks = buildStacks();
    const used = stacks.map((_, si) => {
      const span = Math.max(stacks.length - 1, 0) * 110;
      return (280 - span / 2) + si * 110;
    });
    for (const candidate of LANE_X) {
      if (used.every((u) => Math.abs(u - candidate) > 85)) return candidate;
    }
    return 472;
  }

  function mkSvg(tag, attrs = {}, text) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (text != null) el.textContent = text;
    return el;
  }

  function renderScene(customCoords = null) {
    const coords = customCoords || computeBlockCoords();
    const items = [];

    // Subtle background floor glow & workshop grid lines
    for (let x = 70; x < 560; x += 70) {
      items.push(mkSvg("line", { x1: x, y1: 24, x2: x, y2: TABLE_Y, class: "bwg-bg-grid" }));
    }

    // Overhead gantry rail
    items.push(mkSvg("rect", { x: 18, y: 14, width: 524, height: 10, rx: 5, class: "bwg-rail-beam" }));
    items.push(mkSvg("rect", { x: 24, y: 24, width: 10, height: TABLE_Y - 24, rx: 3, class: "bwg-pillar" }));
    items.push(mkSvg("rect", { x: 526, y: 24, width: 10, height: TABLE_Y - 24, rx: 3, class: "bwg-pillar" }));

    // Table surface
    items.push(mkSvg("rect", { x: 20, y: TABLE_Y, width: 520, height: 22, rx: 7, class: "bwg-table-top" }));
    items.push(mkSvg("text", { x: 280, y: TABLE_Y + 15, "text-anchor": "middle", class: "bwg-table-txt" }, "TABLE"));

    // Cable & trolley robot head
    const cx = game.craneX;
    const clawY = 58 + game.cableLen;
    items.push(mkSvg("line", { x1: cx, y1: 52, x2: cx, y2: clawY, class: "bwg-cable" }));

    // Trolley body + expressive face
    items.push(mkSvg("rect", { x: cx - 32, y: 10, width: 64, height: 44, rx: 11, class: `bwg-bot-head mood-${game.mood}` }));
    items.push(mkSvg("rect", { x: cx - 24, y: 20, width: 48, height: 24, rx: 6, class: `bwg-bot-visor mood-${game.mood}` }));

    const faceMap = {
      idle: "• ◡ •",
      happy: "^ ◡ ^",
      win: "★ ◡ ★",
      syntax: "X _ X",
      ref: "? _ ?",
      blocked: "> _ <"
    };
    items.push(mkSvg("text", {
      x: cx,
      y: 36,
      "text-anchor": "middle",
      class: `bwg-bot-face mood-${game.mood}`
    }, faceMap[game.mood] || "• ◡ •"));
    // Antenna
    items.push(mkSvg("line", { x1: cx, y1: 10, x2: cx, y2: 3, class: "bwg-cable" }));
    items.push(mkSvg("circle", { cx, cy: 3, r: 2.6, class: `bwg-antenna mood-${game.mood}` }));

    // Claw pincers
    const spread = game.holding ? 35 : 22;
    items.push(mkSvg("rect", { x: cx - 14, y: clawY - 4, width: 28, height: 8, rx: 3, class: "bwg-claw-bar" }));
    items.push(mkSvg("path", { d: `M ${cx - 10} ${clawY + 4} L ${cx - spread} ${clawY + 18} L ${cx - spread + 7} ${clawY + 26}`, class: "bwg-claw-arm" }));
    items.push(mkSvg("path", { d: `M ${cx + 10} ${clawY + 4} L ${cx + spread} ${clawY + 18} L ${cx + spread - 7} ${clawY + 26}`, class: "bwg-claw-arm" }));

    // Blocks
    BLOCKS.forEach((b) => {
      const pos = coords.get(b);
      if (!pos) return;
      const st = BLOCK_STYLE[b];
      const clear = isClear(b) && game.holding !== b;
      const x = pos.cx - BLOCK_W / 2;
      const y = pos.y;

      const g = mkSvg("g", { class: clear ? "bwg-block is-clear" : "bwg-block" });
      if (clear) {
        g.appendChild(mkSvg("rect", { x: x - 3, y: y - 3, width: BLOCK_W + 6, height: BLOCK_H + 6, rx: 10, class: "bwg-clear-halo" }));
      }
      g.appendChild(mkSvg("rect", { x, y, width: BLOCK_W, height: BLOCK_H, rx: 8, fill: st.fill, stroke: st.stroke, "stroke-width": 2 }));
      g.appendChild(mkSvg("rect", { x: x + 4, y: y + 3, width: BLOCK_W - 8, height: 7, rx: 3.5, fill: st.top, opacity: "0.65" }));
      g.appendChild(mkSvg("text", { x: pos.cx, y: y + 25, "text-anchor": "middle", fill: st.text, class: "bwg-block-txt" }, b));
      if (clear) {
        g.appendChild(mkSvg("text", { x: x + BLOCK_W - 7, y: y + BLOCK_H - 5, "text-anchor": "end", fill: st.text, opacity: "0.82", class: "bwg-clear-tag" }, "CLEAR"));
      }
      items.push(g);
    });

    sceneSvg.replaceChildren(...items);
  }

  function animateTo(targetCraneX, targetCable, heldBlock, duration = 210) {
    return new Promise((resolve) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || duration <= 0) {
        game.craneX = targetCraneX;
        game.cableLen = targetCable;
        const coords = computeBlockCoords();
        if (heldBlock) {
          coords.set(heldBlock, { cx: game.craneX, y: 66 + game.cableLen });
        }
        renderScene(coords);
        return resolve();
      }
      const startX = game.craneX;
      const startCable = game.cableLen;
      const t0 = performance.now();
      function step(now) {
        const p = Math.min(1, (now - t0) / duration);
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        game.craneX = startX + (targetCraneX - startX) * e;
        game.cableLen = startCable + (targetCable - startCable) * e;
        const coords = computeBlockCoords();
        if (heldBlock) {
          coords.set(heldBlock, { cx: game.craneX, y: 66 + game.cableLen });
        }
        renderScene(coords);
        if (p < 1) requestAnimationFrame(step);
        else resolve();
      }
      requestAnimationFrame(step);
    });
  }

  async function animatePickAndPlace(block, newSupport) {
    const startCoords = computeBlockCoords();
    const fromPos = startCoords.get(block);
    if (!fromPos) return;

    // Predict destination coordinates
    const nextOn = new Map(game.on);
    nextOn.set(block, newSupport);
    const destCoords = computeBlockCoords(nextOn);
    const toPos = destCoords.get(block) || { cx: freeTableX(), y: TABLE_Y - BLOCK_H };

    const pickCable = Math.max(20, fromPos.y - 66);
    const dropCable = Math.max(20, toPos.y - 66);

    game.mood = "happy";
    await animateTo(fromPos.cx, 24, null, 190);
    await animateTo(fromPos.cx, pickCable, null, 140);
    game.holding = block;
    await animateTo(fromPos.cx, 22, block, 150);
    await animateTo(toPos.cx, 22, block, 240);
    await animateTo(toPos.cx, dropCable, block, 140);
    game.holding = null;
    game.on.set(block, newSupport);
    renderScene();
    await animateTo(toPos.cx, 24, null, 130);
  }

  function showSpeech(html, mood = "idle") {
    speechEl.innerHTML = html;
    speechEl.className = `bwg-speech mood-${mood}`;
    game.mood = mood;
  }

  function triggerPop(text, kind = "good") {
    popEl.textContent = text;
    popEl.className = `bwg-pop is-show is-${kind}`;
    setTimeout(() => { popEl.className = "bwg-pop"; }, 1050);
  }

  function fireConfetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    confettiEl.replaceChildren();
    const colors = ["#f43f5e", "#3b82f6", "#f59e0b", "#22c55e", "#a855f7"];
    for (let i = 0; i < 22; i++) {
      const sp = document.createElement("span");
      sp.className = "bwg-spark";
      sp.style.left = `${15 + Math.random() * 70}%`;
      sp.style.background = colors[i % colors.length];
      sp.style.setProperty("--dx", `${(Math.random() - 0.5) * 140}px`);
      sp.style.setProperty("--dy", `${-40 - Math.random() * 90}px`);
      sp.style.animationDelay = `${Math.random() * 180}ms`;
      confettiEl.appendChild(sp);
    }
    setTimeout(() => confettiEl.replaceChildren(), 1100);
  }

  function setStageLights(tok, syn, ref, sta) {
    const map = [
      [stTokens, tok],
      [stSyntax, syn],
      [stRef, ref],
      [stState, sta]
    ];
    map.forEach(([el, st]) => {
      el.className = `bwg-st${st ? ` is-${st}` : ""}`;
    });
  }

  function updateStagePreview() {
    const cmd = game.inputMode === "tiles" ? game.track.join(" ") : (typeInput.value || "");
    if (!cmd.trim()) {
      setStageLights("", "", "", "");
      return;
    }
    const p = parse(cmd);
    if (p.error) {
      setStageLights("pass", "fail", "", "");
      return;
    }
    if (p.intent === "show_state") {
      setStageLights("pass", "pass", "pass", "pass");
      return;
    }
    const badX = p.x && !BLOCKS.includes(p.x);
    const badY = p.y && !BLOCKS.includes(p.y);
    if (badX || badY) {
      setStageLights("pass", "pass", "fail", "");
      return;
    }
    if (p.x && p.y && p.x === p.y) {
      setStageLights("pass", "pass", "pass", "fail");
      return;
    }
    if (p.intent === "move_onto") {
      const ok = isClear(p.x) && isClear(p.y);
      setStageLights("pass", "pass", "pass", ok ? "pass" : "fail");
    } else if (p.intent === "move_table") {
      setStageLights("pass", "pass", "pass", isClear(p.x) ? "pass" : "fail");
    } else if (p.intent === "unstack_from") {
      const ok = game.on.get(p.x) === p.y && isClear(p.x);
      setStageLights("pass", "pass", "pass", ok ? "pass" : "fail");
    } else if (p.intent === "clear") {
      setStageLights("pass", "pass", "pass", "pass");
    }
  }

  function renderGoalMini(stacks) {
    goalEl.replaceChildren();
    goalEl.style.gridTemplateColumns = `repeat(${Math.max(stacks.length, 1)}, 1fr)`;
    stacks.forEach((stack) => {
      const col = document.createElement("div");
      col.className = "bwg-goal-stack";
      stack.forEach((b) => {
        const chip = document.createElement("span");
        chip.dataset.block = b;
        chip.textContent = b;
        col.appendChild(chip);
      });
      goalEl.appendChild(col);
    });
    const table = document.createElement("div");
    table.className = "bwg-goal-table";
    goalEl.appendChild(table);
  }

  function renderHud() {
    const m = MISSIONS[game.missionIndex];
    levelPill.textContent = `Mission ${game.missionIndex + 1} / ${MISSIONS.length}`;
    scoreEl.textContent = String(game.score);
    streakEl.textContent = String(game.streak);
    movesEl.textContent = `${game.moves} / ${m.par}`;
    undoBtn.disabled = game.history.length === 0 || game.busy;

    levelDotsEl.replaceChildren();
    MISSIONS.forEach((ms, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bwg-dot";
      if (i === game.missionIndex) btn.classList.add("is-current");
      if (game.missionStars.has(ms.id)) btn.classList.add("is-done");
      btn.textContent = game.missionStars.has(ms.id) ? "✓" : String(i + 1);
      btn.title = `Mission ${i + 1}: ${ms.title}`;
      btn.addEventListener("click", () => loadMission(i));
      levelDotsEl.appendChild(btn);
    });

    const earned = game.missionStars.get(m.id) || 0;
    starsLiveEl.textContent = "★".repeat(earned) + "☆".repeat(3 - earned);
  }

  function renderTrackAndBank() {
    const m = MISSIONS[game.missionIndex];
    trackEl.replaceChildren();
    if (!game.track.length) {
      const ph = document.createElement("span");
      ph.className = "bwg-track-empty";
      ph.textContent = "Tap word tiles below to build a command…";
      trackEl.appendChild(ph);
    } else {
      game.track.forEach((word, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const role = roleForWord(word, idx, game.track.length);
        btn.className = `bwg-tile is-in-track role-${role}`;
        btn.dataset.role = role;
        btn.title = "Click to remove this word";
        btn.textContent = word;
        btn.addEventListener("click", () => {
          if (game.busy || game.missionWon) return;
          sfxPop();
          game.track.splice(idx, 1);
          renderTrackAndBank();
          updateStagePreview();
        });
        trackEl.appendChild(btn);
      });
    }

    bankEl.replaceChildren();
    m.bank.forEach((word) => {
      const btn = document.createElement("button");
      btn.type = "button";
      const isBlock = /^[A-Z]$/.test(word);
      const cls = isBlock ? `bwg-tile is-block-${word}` : VERBS.has(word) ? "bwg-tile role-action" : RELS.has(word) ? "bwg-tile role-relation" : "bwg-tile role-destination";
      btn.className = cls;
      btn.textContent = word;
      btn.addEventListener("click", () => {
        if (game.busy || game.missionWon) return;
        if (game.track.length >= 6) return;
        sfxTile();
        game.track.push(word);
        renderTrackAndBank();
        updateStagePreview();
      });
      bankEl.appendChild(btn);
    });
  }

  function loadMission(index) {
    game.missionIndex = index;
    const m = MISSIONS[index];
    game.on = new Map(Object.entries(m.initial));
    game.history = [];
    game.track = m.preset.slice();
    game.moves = 0;
    game.mistakes = 0;
    game.holding = null;
    game.missionWon = false;
    game.mood = "idle";
    game.craneX = 280;
    game.cableLen = 24;

    trophyEl.hidden = true;
    winBanner.hidden = true;
    hintTextEl.hidden = true;
    hintTextEl.textContent = m.hint;
    kindBadge.textContent = m.kind;
    titleEl.textContent = m.title;
    promptEl.innerHTML = m.prompt;
    typeInput.value = m.preset.join(" ");

    showSpeech(
      m.preset.length
        ? "Uh-oh! A bot scrambled those words. Fix the order and hit <strong>Send</strong>!"
        : `Mission ${index + 1}: build a command and hit <strong>Send</strong>!`,
      m.preset.length ? "syntax" : "idle"
    );

    renderGoalMini(m.goalStacks);
    renderTrackAndBank();
    renderHud();
    renderScene();
    updateStagePreview();
  }

  async function submitCommand(rawInput) {
    if (game.busy || game.missionWon) return;
    const m = MISSIONS[game.missionIndex];
    const parsed = parse(rawInput);

    if (parsed.error) {
      game.mistakes += 1;
      game.streak = 0;
      sfxError();
      showSpeech(parsed.msg, "syntax");
      triggerPop("Syntax error!", "bad");
      setStageLights("pass", "fail", "", "");
      renderScene();
      renderHud();
      return;
    }

    if (parsed.intent === "show_state") {
      const facts = BLOCKS.map((b) => `${b}→${game.on.get(b)}`).join(" · ");
      showSpeech(`Memory: <code>${facts}</code>`, "happy");
      renderScene();
      return;
    }

    // Reference check
    const badBlock = [parsed.x, parsed.y].find((b) => b && !BLOCKS.includes(b));
    if (badBlock) {
      game.mistakes += 1;
      game.streak = 0;
      sfxError();
      showSpeech(`I understand the grammar, but <strong>block ${badBlock}</strong> doesn't exist! Only A, B, C, D are here.`, "ref");
      triggerPop(`No block ${badBlock}!`, "bad");
      setStageLights("pass", "pass", "fail", "");
      renderScene();
      renderHud();
      return;
    }

    // Self-stack check
    if (parsed.x && parsed.y && parsed.x === parsed.y) {
      game.mistakes += 1;
      game.streak = 0;
      sfxError();
      showSpeech(`Whoa! I can't stack <strong>${parsed.x}</strong> on top of itself!`, "blocked");
      triggerPop("Blocked!", "bad");
      setStageLights("pass", "pass", "pass", "fail");
      renderScene();
      renderHud();
      return;
    }

    // Precondition checks & execution
    const snap = new Map(game.on);
    game.busy = true;
    undoBtn.disabled = true;

    try {
      if (parsed.intent === "move_onto") {
        if (!isClear(parsed.x)) {
          game.mistakes += 1; game.streak = 0; sfxError();
          showSpeech(`Can't grab <strong>${parsed.x}</strong> — <strong>${topOf(parsed.x)}</strong> is sitting on top!`, "blocked");
          triggerPop("Blocked!", "bad");
          setStageLights("pass", "pass", "pass", "fail");
          renderScene(); return;
        }
        if (!isClear(parsed.y)) {
          game.mistakes += 1; game.streak = 0; sfxError();
          showSpeech(`Can't land on <strong>${parsed.y}</strong> — <strong>${topOf(parsed.y)}</strong> is already there!`, "blocked");
          triggerPop("Blocked!", "bad");
          setStageLights("pass", "pass", "pass", "fail");
          renderScene(); return;
        }
        sfxMove();
        showSpeech(`Moving <strong>${parsed.x}</strong> onto <strong>${parsed.y}</strong>…`, "happy");
        await animatePickAndPlace(parsed.x, parsed.y);
      } else if (parsed.intent === "move_table") {
        if (!isClear(parsed.x)) {
          game.mistakes += 1; game.streak = 0; sfxError();
          showSpeech(`Can't lift <strong>${parsed.x}</strong> — move <strong>${topOf(parsed.x)}</strong> first!`, "blocked");
          triggerPop("Blocked!", "bad");
          setStageLights("pass", "pass", "pass", "fail");
          renderScene(); return;
        }
        if (game.on.get(parsed.x) === "table") {
          showSpeech(`<strong>${parsed.x}</strong> is already resting on the table!`, "idle");
          renderScene(); return;
        }
        sfxMove();
        showSpeech(`Setting <strong>${parsed.x}</strong> down on the table…`, "happy");
        await animatePickAndPlace(parsed.x, "table");
      } else if (parsed.intent === "unstack_from") {
        if (game.on.get(parsed.x) !== parsed.y) {
          game.mistakes += 1; game.streak = 0; sfxError();
          showSpeech(`<strong>${parsed.x}</strong> isn't sitting on <strong>${parsed.y}</strong> right now!`, "blocked");
          triggerPop("Blocked!", "bad");
          setStageLights("pass", "pass", "pass", "fail");
          renderScene(); return;
        }
        if (!isClear(parsed.x)) {
          game.mistakes += 1; game.streak = 0; sfxError();
          showSpeech(`Can't unstack <strong>${parsed.x}</strong> — <strong>${topOf(parsed.x)}</strong> is on top!`, "blocked");
          triggerPop("Blocked!", "bad");
          setStageLights("pass", "pass", "pass", "fail");
          renderScene(); return;
        }
        sfxMove();
        showSpeech(`Unstacking <strong>${parsed.x}</strong> from <strong>${parsed.y}</strong>!`, "happy");
        await animatePickAndPlace(parsed.x, "table");
      } else if (parsed.intent === "clear") {
        if (isClear(parsed.x)) {
          showSpeech(`<strong>${parsed.x}</strong> is already clear!`, "idle");
          renderScene(); return;
        }
        sfxMove();
        showSpeech(`Clearing everything above <strong>${parsed.x}</strong>!`, "happy");
        while (!isClear(parsed.x)) {
          let top = topOf(parsed.x);
          while (topOf(top)) top = topOf(top);
          await animatePickAndPlace(top, "table");
        }
      }

      game.history.push(snap);
      game.moves += 1;
      game.streak += 1;
      game.bestStreak = Math.max(game.bestStreak, game.streak);
      game.score += 50;
      triggerPop("+50", "good");
      setStageLights("pass", "pass", "pass", "pass");
      showSpeech(`Nice! Command parsed and executed.`, "happy");

      if (m.goalCheck(game.on)) {
        const stars = game.mistakes === 0 && game.moves <= m.par ? 3 : game.moves <= m.par + 1 ? 2 : 1;
        const prevStars = game.missionStars.get(m.id) || 0;
        game.missionStars.set(m.id, Math.max(prevStars, stars));
        const bonus = stars === 3 ? 150 : stars === 2 ? 100 : 50;
        game.score += bonus;
        game.missionWon = true;
        game.mood = "win";
        sfxWin();
        fireConfetti();
        renderScene();

        winStarsEl.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
        winTitleEl.textContent = stars === 3 ? "Flawless Run!" : "Mission Clear!";
        winSubEl.textContent = `+${bonus} bonus · ${game.moves} move${game.moves === 1 ? "" : "s"} (par ${m.par})`;
        nextBtn.textContent = game.missionIndex < MISSIONS.length - 1 ? "Next Mission →" : "See Final Trophy 🏆";
        winBanner.hidden = false;
        showSpeech(`Woohoo! Goal reached in <strong>${game.moves}</strong> move${game.moves === 1 ? "" : "s"}!`, "win");
      } else {
        // Clear track cleanly for the next step
        game.track = [];
        typeInput.value = "";
        renderTrackAndBank();
      }
    } finally {
      game.busy = false;
      renderHud();
      updateStagePreview();
    }
  }

  function showTrophy() {
    let totalStars = 0;
    for (const s of game.missionStars.values()) totalStars += s;
    trophyStatsEl.innerHTML = `Score: <strong>${game.score}</strong> · Stars: <strong>${totalStars} / ${MISSIONS.length * 3}</strong> · Best streak: <strong>${game.bestStreak}</strong>`;
    trophyEl.hidden = false;
    winBanner.hidden = true;
    fireConfetti();
  }

  // ── Event Wiring ───────────────────────────────────────────────
  sendTilesBtn.addEventListener("click", () => submitCommand(game.track.join(" ")));
  clearTrackBtn.addEventListener("click", () => {
    if (game.busy) return;
    game.track = [];
    renderTrackAndBank();
    updateStagePreview();
  });

  typeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    submitCommand(typeInput.value);
  });
  typeInput.addEventListener("input", updateStagePreview);

  modeTilesBtn.addEventListener("click", () => {
    game.inputMode = "tiles";
    modeTilesBtn.classList.add("is-active");
    modeTilesBtn.setAttribute("aria-pressed", "true");
    modeTypeBtn.classList.remove("is-active");
    modeTypeBtn.setAttribute("aria-pressed", "false");
    tileControls.hidden = false;
    typeForm.hidden = true;
    ctrlTipEl.textContent = "Tap tiles in order to program the crane";
    updateStagePreview();
  });

  modeTypeBtn.addEventListener("click", () => {
    game.inputMode = "type";
    modeTypeBtn.classList.add("is-active");
    modeTypeBtn.setAttribute("aria-pressed", "true");
    modeTilesBtn.classList.remove("is-active");
    modeTilesBtn.setAttribute("aria-pressed", "false");
    tileControls.hidden = true;
    typeForm.hidden = false;
    typeInput.value = game.track.join(" ");
    ctrlTipEl.textContent = "Type any command and press Enter";
    typeInput.focus();
    updateStagePreview();
  });

  hintBtn.addEventListener("click", () => {
    hintTextEl.hidden = !hintTextEl.hidden;
  });

  inspectBtn.addEventListener("click", () => {
    const cmd = (game.inputMode === "tiles" ? game.track.join(" ") : typeInput.value).trim() || "move A to table";
    openWorkbenchWith(cmd);
  });

  nextBtn.addEventListener("click", () => {
    if (game.missionIndex < MISSIONS.length - 1) {
      loadMission(game.missionIndex + 1);
    } else {
      showTrophy();
    }
  });

  playAgainBtn.addEventListener("click", () => {
    game.score = 0;
    game.streak = 0;
    game.bestStreak = 0;
    game.missionStars.clear();
    loadMission(0);
  });

  openLabBtn.addEventListener("click", () => openWorkbenchWith("move A onto B"));

  undoBtn.addEventListener("click", () => {
    if (!game.history.length || game.busy) return;
    game.on = game.history.pop();
    game.moves = Math.max(0, game.moves - 1);
    game.missionWon = false;
    winBanner.hidden = true;
    renderScene();
    renderHud();
    updateStagePreview();
  });

  resetBtn.addEventListener("click", () => loadMission(game.missionIndex));

  // Boot directly into Mission 1
  loadMission(0);
})();
