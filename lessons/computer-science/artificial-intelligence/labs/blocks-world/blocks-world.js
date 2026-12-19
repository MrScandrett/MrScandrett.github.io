(function () {
  const form = document.getElementById("bw-form");
  const commandInput = document.getElementById("bw-command");
  const outputEl = document.getElementById("bw-output");
  const logEl = document.getElementById("bw-log");
  const logCountEl = document.getElementById("bw-log-count");
  const worldEl = document.getElementById("bw-world");
  const stateTextEl = document.getElementById("bw-state-text");
  const blockDetailEl = document.getElementById("bw-block-detail");
  const resetBtn = document.getElementById("bw-reset");
  const undoBtn = document.getElementById("bw-undo");
  const examplesWrap = document.querySelector(".bw-examples");
  const grammarListEl = document.getElementById("bw-grammar-list");
  const normNoteEl = document.getElementById("bw-norm-note");
  const parsePillEl = document.getElementById("bw-parse-pill");
  const tokensEl = document.getElementById("bw-tokens");
  const grammarEl = document.getElementById("bw-grammar");
  const suggestionEl = document.getElementById("bw-suggestion");
  const suggestionTextEl = document.getElementById("bw-suggestion-text");
  const suggestionBtn = document.getElementById("bw-suggestion-btn");
  const parseRecordEl = document.getElementById("bw-parse-record");
  const glossEl = document.getElementById("bw-gloss");
  const preconditionsEl = document.getElementById("bw-preconditions");
  const parseFeedbackEl = document.getElementById("bw-parse-feedback");
  const parseTreeSvg = document.getElementById("bw-parse-tree");
  const traceInputEl = document.getElementById("bw-trace-input");
  const traceIntentEl = document.getElementById("bw-trace-intent");
  const traceObjectsEl = document.getElementById("bw-trace-objects");
  const traceDecisionEl = document.getElementById("bw-trace-decision");
  const traceStatusEl = document.getElementById("bw-trace-status");
  const challengeTabsWrap = document.querySelector(".bw-challenge-tabs");
  const missionTitleEl = document.getElementById("bw-mission-title");
  const targetEl = document.getElementById("bw-target");
  const guidedRunBtn = document.getElementById("bw-guided-run");
  const guidedLoadBtn = document.getElementById("bw-guided-load");
  const missionFeedbackEl = document.getElementById("bw-mission-feedback");
  const progressEl = document.getElementById("bw-progress");
  const coachStepEl = document.getElementById("bw-coach-step");
  const coachTitleEl = document.getElementById("bw-coach-title");
  const coachWhyEl = document.getElementById("bw-coach-why");
  const commandPreviewEl = document.getElementById("bw-command-preview");
  const checkScoreEl = document.getElementById("bw-check-score");

  const required = [
    form, commandInput, outputEl, logEl, worldEl, stateTextEl, resetBtn, undoBtn,
    examplesWrap, tokensEl, grammarEl, parseRecordEl, preconditionsEl, parseFeedbackEl,
    traceInputEl, traceIntentEl, traceObjectsEl, traceDecisionEl, traceStatusEl,
    guidedRunBtn, guidedLoadBtn, missionFeedbackEl, progressEl, coachStepEl,
    coachTitleEl, coachWhyEl, commandPreviewEl, targetEl
  ];
  if (required.some((node) => !node)) {
    throw new Error("Blocks World lab failed to initialize. Missing required DOM nodes.");
  }

  const BLOCKS = ["A", "B", "C", "D"];
  const BLOCK_NAMES = {
    A: "Red block A",
    B: "Blue block B",
    C: "Amber block C",
    D: "Green block D"
  };
  const INITIAL_ON = new Map([
    ["A", "B"],
    ["B", "table"],
    ["C", "table"],
    ["D", "C"]
  ]);
  const KNOWN_VERBS = new Set(["move", "put", "stack", "unstack", "clear", "show"]);
  const KNOWN_RELATIONS = new Set(["onto", "on", "to", "from"]);

  const state = {
    blocks: BLOCKS.slice(),
    on: new Map(),
    clear: new Set(),
    holding: null,
    handempty: true,
    stepCount: 0,
    selectedBlock: null,
    activeChallenge: "towers",
    history: []
  };

  let currentSuggestion = "";
  const quizResults = new Map();

  const grammarRules = [
    {
      id: "move_onto",
      pattern: /^(?:move|put) ([a-z]) (?:onto|on) ([a-z])$/,
      intent: "move_onto",
      label: "move|put + source + onto|on + destination",
      example: "move A onto B",
      getRoles: () => ["action", "source", "relation", "destination"]
    },
    {
      id: "move_table",
      pattern: /^(?:move|put) ([a-z]) (?:to|on|onto) (?:the )?table$/,
      intent: "move_table",
      label: "move|put + source + to|on|onto + [the] + table",
      example: "move A to table",
      getRoles: (words) => words.length === 5
        ? ["action", "source", "relation", "article", "destination"]
        : ["action", "source", "relation", "destination"]
    },
    {
      id: "stack_on",
      pattern: /^stack ([a-z]) (?:on|onto) ([a-z])$/,
      intent: "move_onto",
      label: "stack + source + on|onto + destination",
      example: "stack D on B",
      getRoles: () => ["action", "source", "relation", "destination"]
    },
    {
      id: "unstack_from",
      pattern: /^unstack ([a-z]) from ([a-z])$/,
      intent: "unstack_from",
      label: "unstack + source + from + support",
      example: "unstack A from B",
      getRoles: () => ["action", "source", "relation", "support"]
    },
    {
      id: "clear",
      pattern: /^clear ([a-z])$/,
      intent: "clear",
      label: "clear + target",
      example: "clear B",
      getRoles: () => ["action", "target"]
    },
    {
      id: "show_state",
      pattern: /^show state$/,
      intent: "show_state",
      label: "show + state",
      example: "show state",
      getRoles: () => ["action", "query"]
    }
  ];

  const CHALLENGES = {
    towers: {
      title: "Make these two towers",
      stacks: [["D", "B"], ["C", "A"]],
      goalCheck: () => state.on.get("D") === "B" && state.on.get("B") === "table" && state.on.get("C") === "A" && state.on.get("A") === "table",
      steps: [
        {
          check: () => state.on.get("A") === "table",
          command: "move A to table",
          title: "First, move A out of the way",
          why: "A sits on B, so B is not clear yet.",
          words: ["Move", "A", "to the table"]
        },
        {
          check: () => state.on.get("D") === "B",
          command: "move D onto B",
          title: "Now build the left tower",
          why: "B is open, so D can stack onto B.",
          words: ["Move", "D", "onto", "B"]
        },
        {
          check: () => state.on.get("C") === "A",
          command: "move C onto A",
          title: "Finish the right tower",
          why: "Both C and A are clear and ready.",
          words: ["Move", "C", "onto", "A"]
        }
      ]
    },
    swap: {
      title: "Reverse A and B",
      stacks: [["B", "A"], ["D", "C"]],
      goalCheck: () => state.on.get("B") === "A" && state.on.get("A") === "table",
      steps: [
        {
          check: () => state.on.get("A") === "table" || state.on.get("B") === "A",
          command: "unstack A from B",
          title: "Lift A off B first",
          why: "In the starting layout, A blocks B from moving.",
          words: ["Unstack", "A", "from", "B"]
        },
        {
          check: () => state.on.get("B") === "A",
          command: "stack B on A",
          title: "Place B on top of A",
          why: "Same two blocks, reversed jobs for source and destination.",
          words: ["Stack", "B", "on", "A"]
        }
      ]
    },
    spire: {
      title: "Build a 4-block spire",
      stacks: [["D", "C", "B", "A"]],
      goalCheck: () => state.on.get("A") === "table" && state.on.get("B") === "A" && state.on.get("C") === "B" && state.on.get("D") === "C",
      steps: [
        {
          check: () => state.clear.has("B") && state.clear.has("C"),
          command: "clear B",
          title: "Clear block B",
          why: "move A to table frees B so it can move onto A.",
          words: ["Clear", "B"]
        },
        {
          check: () => state.on.get("B") === "A",
          command: "move B onto A",
          title: "Stack B onto A",
          why: "A becomes the base of the spire.",
          words: ["Move", "B", "onto", "A"]
        },
        {
          check: () => state.clear.has("C"),
          command: "move D to table",
          title: "Uncover block C",
          why: "D sits on C, so C cannot move yet.",
          words: ["Move", "D", "to the table"]
        },
        {
          check: () => state.on.get("C") === "B",
          command: "move C onto B",
          title: "Stack C onto B",
          why: "Now only D remains.",
          words: ["Move", "C", "onto", "B"]
        },
        {
          check: () => state.on.get("D") === "C",
          command: "move D onto C",
          title: "Crown the spire with D",
          why: "All four blocks will form D → C → B → A.",
          words: ["Move", "D", "onto", "C"]
        }
      ]
    }
  };

  function cloneInitialOn() {
    return new Map(INITIAL_ON);
  }

  function snapshotState() {
    return {
      on: new Map(state.on),
      holding: state.holding
    };
  }

  function normalizeCommand(value) {
    return String(value || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  }

  function topOf(target) {
    for (const block of state.blocks) {
      if (state.on.get(block) === target) return block;
    }
    return null;
  }

  function underOf(block) {
    return state.on.get(block) || (state.holding === block ? "hand" : null);
  }

  function existsBlock(block) {
    return state.blocks.includes(block);
  }

  function deriveState() {
    const clearSet = new Set(state.blocks);
    for (const [, support] of state.on) {
      if (support && support !== "table") {
        clearSet.delete(support);
      }
    }
    state.clear = clearSet;
    state.handempty = state.holding === null;
  }

  function updateUndoButton() {
    undoBtn.disabled = state.history.length === 0;
  }

  function resetWorld() {
    state.on = cloneInitialOn();
    state.holding = null;
    state.handempty = true;
    state.stepCount = 0;
    state.history = [];
    state.selectedBlock = null;
    deriveState();
    renderWorld();
    renderStateText();
    renderBlockDetail();
    logEl.replaceChildren();
    if (logCountEl) logCountEl.textContent = "0";
    updateUndoButton();
    resetTrace();
    updateMission();
    setOutput("Ready! Inspect a command above or press Run.", "idle");
  }

  function undoLastMove() {
    if (!state.history.length) return;
    const prev = state.history.pop();
    state.on = prev.on;
    state.holding = prev.holding;
    deriveState();
    renderWorld();
    renderStateText();
    renderBlockDetail();
    updateUndoButton();
    updateMission();
    inspectCommand(commandInput.value);
    setOutput("Undid the last move.", "idle");
  }

  function predicateLines() {
    const lines = [];
    for (const block of state.blocks) {
      const support = state.on.get(block);
      if (support) {
        lines.push(`on(${block},${support})`);
      }
    }
    for (const block of state.blocks) {
      if (state.clear.has(block)) {
        lines.push(`clear(${block})`);
      }
    }
    if (state.holding) {
      lines.push(`holding(${state.holding})`);
    }
    lines.push(state.handempty ? "handempty" : "hand not empty");
    return lines;
  }

  function renderStateText() {
    stateTextEl.textContent = predicateLines().join("\n");
  }

  function renderBlockDetail() {
    if (!blockDetailEl) return;
    if (!state.selectedBlock) {
      const stacks = buildStacks().map((s) => s.slice().reverse().join(" on ")).join(" · ");
      blockDetailEl.textContent = `Current layout: ${stacks}. Click any block for its facts.`;
      return;
    }
    const b = state.selectedBlock;
    const support = underOf(b);
    const above = topOf(b);
    const isClear = state.clear.has(b);
    const parts = [
      `${BLOCK_NAMES[b]}:`,
      support === "hand" ? "held in hand" : `on(${b}, ${support})`,
      isClear ? `clear(${b}) ✓` : `blocked by ${above}`
    ];
    blockDetailEl.textContent = parts.join(" · ");
  }

  function buildStacks() {
    const bottoms = state.blocks.filter((block) => state.on.get(block) === "table");
    const stacks = [];
    for (const bottom of bottoms) {
      const stack = [bottom];
      let current = bottom;
      while (true) {
        const next = topOf(current);
        if (!next) break;
        stack.push(next);
        current = next;
      }
      stacks.push(stack);
    }
    return stacks;
  }

  function renderWorld(movedBlocks = []) {
    const stacks = buildStacks();
    worldEl.replaceChildren();

    // Robot arm / hand rail
    const rail = document.createElement("div");
    rail.className = "bw-rail";

    const hand = document.createElement("div");
    hand.className = state.holding ? "bw-hand is-holding" : "bw-hand";
    const arm = document.createElement("span");
    arm.className = "bw-arm";
    arm.setAttribute("aria-hidden", "true");
    const handLabel = document.createElement("span");
    handLabel.textContent = state.holding ? `Hand: holding ${state.holding}` : "Hand: empty";
    hand.append(arm, handLabel);
    rail.append(hand);

    const stacksWrap = document.createElement("div");
    stacksWrap.className = "bw-stacks";

    for (const stack of stacks) {
      const col = document.createElement("div");
      col.className = "bw-stack";

      for (const block of stack) {
        const blockEl = document.createElement("button");
        blockEl.type = "button";
        blockEl.className = "bw-block";
        blockEl.dataset.block = block;
        const isClear = state.clear.has(block);
        const support = state.on.get(block);
        const above = topOf(block);
        if (isClear) blockEl.classList.add("is-clear");
        if (state.selectedBlock === block) blockEl.classList.add("is-selected");
        blockEl.setAttribute(
          "aria-label",
          `${BLOCK_NAMES[block]}, on ${support}, ${isClear ? "clear on top" : `covered by ${above}`}`
        );
        blockEl.title = isClear ? `Block ${block} — clear (can move)` : `Block ${block} — covered by ${above}`;

        const letter = document.createElement("span");
        letter.className = "bw-block-letter";
        letter.textContent = block;
        blockEl.append(letter);

        if (isClear) {
          const badge = document.createElement("span");
          badge.className = "bw-block-badge";
          badge.textContent = "clear";
          badge.setAttribute("aria-hidden", "true");
          blockEl.append(badge);
        }

        blockEl.addEventListener("click", () => {
          state.selectedBlock = state.selectedBlock === block ? null : block;
          renderWorld();
          renderBlockDetail();
        });

        col.appendChild(blockEl);
      }

      stacksWrap.appendChild(col);
    }

    if (state.holding) {
      const holdStack = document.createElement("div");
      holdStack.className = "bw-stack is-held-stack";
      const holdBlock = document.createElement("button");
      holdBlock.type = "button";
      holdBlock.className = "bw-block is-clear";
      holdBlock.dataset.block = state.holding;
      holdBlock.setAttribute("aria-label", `${BLOCK_NAMES[state.holding]}, held in robot hand`);
      const letter = document.createElement("span");
      letter.className = "bw-block-letter";
      letter.textContent = state.holding;
      holdBlock.append(letter);
      holdStack.appendChild(holdBlock);
      stacksWrap.appendChild(holdStack);
    }

    const table = document.createElement("div");
    table.className = "bw-table";
    const tableLabel = document.createElement("span");
    tableLabel.textContent = "table";
    tableLabel.setAttribute("aria-hidden", "true");
    table.append(tableLabel);

    worldEl.append(rail, stacksWrap, table);
    const stackDescription = stacks.map((stack) => stack.slice().reverse().join(" on ")).join("; ");
    worldEl.setAttribute(
      "aria-label",
      `Blocks world. ${stackDescription || "No blocks on the table"}. ${handLabel.textContent}.`
    );

    if (movedBlocks.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      movedBlocks.forEach((b, idx) => {
        const el = worldEl.querySelector(`[data-block="${b}"]`);
        if (el && typeof el.animate === "function") {
          el.animate(
            [
              { transform: "translateY(-16px) scale(1.06)", offset: 0 },
              { transform: "translateY(2px) scale(0.99)", offset: 0.72 },
              { transform: "translateY(0) scale(1)", offset: 1 }
            ],
            { duration: 420, delay: idx * 75, easing: "cubic-bezier(.22,.8,.36,1)" }
          );
        }
      });
    }
  }

  function renderGrammarList(activeRuleId) {
    if (!grammarListEl) return;
    grammarListEl.replaceChildren();
    grammarRules.forEach((rule) => {
      const li = document.createElement("li");
      li.className = rule.id === activeRuleId ? "is-active-rule" : "";
      const btn = document.createElement("button");
      btn.type = "button";
      const code = document.createElement("code");
      code.textContent = rule.label;
      const ex = document.createElement("span");
      ex.textContent = rule.example;
      btn.append(code, ex);
      btn.addEventListener("click", () => {
        commandInput.value = rule.example;
        inspectCommand(rule.example);
        commandInput.focus();
      });
      li.append(btn);
      grammarListEl.append(li);
    });
  }

  function resetTrace() {
    traceInputEl.textContent = "—";
    traceIntentEl.textContent = "—";
    traceObjectsEl.textContent = "—";
    traceDecisionEl.textContent = "Run a command";
    traceStatusEl.textContent = "Waiting";
    traceStatusEl.className = "bw-trace-status is-idle";
  }

  function updateTrace(rawInput, parsed, result) {
    const friendlyIntents = {
      move_onto: "stack one block onto another",
      move_table: "move a block to the table",
      unstack_from: "take one block off another",
      clear: "clear blocks above a target",
      show_state: "show world memory"
    };
    traceInputEl.textContent = rawInput || "—";
    traceIntentEl.textContent = parsed.error ? "No grammar match" : friendlyIntents[parsed.intent];
    traceObjectsEl.textContent = parsed.error
      ? "—"
      : [parsed.x, parsed.y].filter(Boolean).join(", ") || "none";
    traceDecisionEl.textContent = parsed.error ? "Syntax failed; execution skipped." : result.message;
    traceStatusEl.textContent = parsed.error
      ? "Syntax error"
      : !result.ok
        ? (result.errorKind === "reference" ? "Reference error" : "Blocked")
        : "Executed";
    traceStatusEl.className = `bw-trace-status ${parsed.error || !result.ok ? "is-error" : "is-success"}`;
  }

  function renderTargetMini(stacks) {
    targetEl.replaceChildren();
    targetEl.style.gridTemplateColumns = `repeat(${Math.max(stacks.length, 1)}, 1fr)`;
    stacks.forEach((stack) => {
      const col = document.createElement("div");
      col.className = "bw-target-stack";
      stack.forEach((b) => {
        const chip = document.createElement("span");
        chip.dataset.block = b;
        chip.textContent = b;
        col.appendChild(chip);
      });
      targetEl.appendChild(col);
    });
    const table = document.createElement("div");
    table.className = "bw-target-table";
    targetEl.appendChild(table);
    const label = stacks.map((s) => s.join(" on ")).join(" and ");
    targetEl.setAttribute("aria-label", `Target arrangement: ${label}`);
  }

  function updateMission() {
    const ch = CHALLENGES[state.activeChallenge] || CHALLENGES.towers;
    missionTitleEl.textContent = ch.title;
    renderTargetMini(ch.stacks);

    const stepCount = ch.steps.length;
    const isComplete = ch.goalCheck();
    const firstIncomplete = ch.steps.findIndex((s) => !s.check());
    const nextIndex = isComplete ? stepCount : (firstIncomplete === -1 ? stepCount - 1 : firstIncomplete);

    progressEl.replaceChildren();
    progressEl.style.gridTemplateColumns = `repeat(${stepCount}, 1fr)`;
    ch.steps.forEach((step, idx) => {
      const dot = document.createElement("span");
      const done = isComplete || idx < nextIndex;
      dot.classList.toggle("is-complete", done);
      dot.classList.toggle("is-current", !isComplete && idx === nextIndex);
      dot.textContent = done ? "✓" : String(idx + 1);
      progressEl.appendChild(dot);
    });

    if (isComplete) {
      coachStepEl.textContent = "Challenge complete";
      coachTitleEl.textContent = "Layout matches the goal!";
      coachWhyEl.textContent = "Try another challenge tab above, or experiment freely in the workbench.";
      commandPreviewEl.replaceChildren();
      const doneTag = document.createElement("strong");
      doneTag.textContent = "Goal reached!";
      commandPreviewEl.append(doneTag);
      commandPreviewEl.setAttribute("aria-label", "Challenge complete");
      guidedRunBtn.disabled = true;
      guidedLoadBtn.disabled = true;
      guidedRunBtn.textContent = "✓ Finished";
      missionFeedbackEl.classList.add("is-complete");
      missionFeedbackEl.textContent = "Nice work! Reset or switch challenges.";
      progressEl.setAttribute("aria-label", "Challenge progress: complete");
      return;
    }

    const next = ch.steps[nextIndex];
    coachStepEl.textContent = `Step ${nextIndex + 1} of ${stepCount}`;
    coachTitleEl.textContent = next.title;
    coachWhyEl.textContent = next.why;
    commandPreviewEl.replaceChildren();
    next.words.forEach((word, index) => {
      const isBlock = /^[A-D]$/.test(word);
      const part = document.createElement(isBlock ? "strong" : "span");
      part.textContent = word;
      if (isBlock) part.dataset.block = word;
      commandPreviewEl.appendChild(part);
    });
    commandPreviewEl.setAttribute("aria-label", `Suggested command: ${next.command}`);
    guidedRunBtn.dataset.command = next.command;
    guidedLoadBtn.dataset.command = next.command;
    guidedRunBtn.disabled = false;
    guidedLoadBtn.disabled = false;
    guidedRunBtn.innerHTML = "<span aria-hidden='true'>▶</span> Run move";
    missionFeedbackEl.classList.remove("is-complete");
    missionFeedbackEl.textContent = nextIndex === 0
      ? "Load to inspect the parse, or run the move."
      : "Next move ready!";
    progressEl.setAttribute("aria-label", `Challenge progress: step ${nextIndex + 1} of ${stepCount}`);
  }

  function setOutput(message, kind) {
    outputEl.className = "bw-output";
    if (kind === "error") outputEl.classList.add("is-error");
    else if (kind === "success") outputEl.classList.add("is-success");
    else if (kind === "warning") outputEl.classList.add("is-warning");
    outputEl.textContent = message;
  }

  function appendLog(command, steps, kind) {
    state.stepCount += 1;
    const item = document.createElement("li");
    item.className = `bw-log-item is-${kind}`;

    const title = document.createElement("strong");
    title.textContent = `${state.stepCount}. ${command}`;
    const status = document.createElement("span");
    status.className = "bw-log-status";
    status.textContent = kind === "error" ? "error" : "ok";
    title.append(" ", status);

    const list = document.createElement("ul");
    list.className = "bw-log-steps";
    for (const step of steps) {
      const line = document.createElement("li");
      line.textContent = step;
      list.appendChild(line);
    }

    item.append(title, list);
    logEl.prepend(item);
    if (logCountEl) logCountEl.textContent = String(state.stepCount);
  }

  function buildGloss(parsed) {
    if (!parsed || parsed.error) return "";
    if (parsed.intent === "move_onto") return `Stack ${parsed.x} on top of ${parsed.y}`;
    if (parsed.intent === "move_table") return `Set ${parsed.x} onto the table`;
    if (parsed.intent === "unstack_from") return `Lift ${parsed.x} off ${parsed.y} onto table`;
    if (parsed.intent === "clear") return `Remove blocks above ${parsed.x}`;
    if (parsed.intent === "show_state") return "Read current world facts";
    return "";
  }

  function diagnoseParseFailure(raw, text, words) {
    if (!text) {
      return {
        error: "Type a command first. Example: move A onto B",
        errorKind: "empty",
        suggestion: "move A onto B",
        errorTokenIndex: -1
      };
    }

    // Trailing or embedded punctuation check
    const stripped = text.replace(/[.,!?;:"'()]+/g, "").replace(/\s+/g, " ").trim();
    if (stripped !== text) {
      const reparsed = parseCommandInternal(stripped, false);
      return {
        error: `Punctuation is not part of this grammar. Try removing punctuation marks.`,
        errorKind: "punctuation",
        suggestion: reparsed.error ? "" : stripped,
        errorTokenIndex: words.findIndex((w) => /[.,!?;:"'()]+/.test(w))
      };
    }

    const [w0, w1, w2, w3] = words;

    // Common swapped order: "move onto A B" or "stack on A B"
    if (KNOWN_VERBS.has(w0) && KNOWN_RELATIONS.has(w1) && /^[a-z]$/.test(w2 || "") && /^[a-z]$/.test(w3 || "") && words.length === 4) {
      const fixed = `${w0} ${w2.toUpperCase()} ${w1} ${w3.toUpperCase()}`;
      return {
        error: `Order error at word 2 ("${w1}"): expected a source block before "${w1}".`,
        errorKind: "word_order",
        suggestion: fixed,
        errorTokenIndex: 1,
        partialRoles: ["action", "unmatched", "source", "destination"]
      };
    }

    // Unknown verb
    if (!KNOWN_VERBS.has(w0)) {
      const hint = ["place", "set", "drop"].includes(w0)
        ? `put ${words.slice(1).join(" ")}`
        : ["grab", "lift", "take", "pickup"].includes(w0)
          ? (w1 && /^[a-z]$/.test(w1) ? `move ${w1} to table` : "")
          : "";
      return {
        error: `Unknown action word "${w0}". Supported verbs: move, put, stack, unstack, clear, show.`,
        errorKind: "unknown_verb",
        suggestion: hint && !parseCommandInternal(hint, false).error ? hint : "",
        errorTokenIndex: 0
      };
    }

    // Incomplete "move A" or "move A onto"
    if (["move", "put", "stack", "unstack"].includes(w0) && words.length < 4) {
      const nextHint = words.length === 1
        ? "a source block (A–D)"
        : words.length === 2
          ? (w0 === "unstack" ? `"from"` : `"onto", "on", or "to"`)
          : "a destination block (or \"table\")";
      return {
        error: `Incomplete command: after "${words.join(" ")}", the grammar expects ${nextHint}.`,
        errorKind: "missing_arg",
        suggestion: words.length === 2 && /^[a-z]$/.test(w1) ? `${w0} ${w1} to table` : "",
        errorTokenIndex: words.length - 1,
        partialRoles: ["action", "source", "relation"].slice(0, words.length)
      };
    }

    // Typo in "table"
    if ((w0 === "move" || w0 === "put") && /^[a-z]$/.test(w1 || "") && (w2 === "to" || w2 === "onto" || w2 === "on")) {
      const targetWord = words[words.length - 1];
      if (targetWord && targetWord.length > 1 && targetWord !== "table" && /^tab/.test(targetWord)) {
        const fixed = `${w0} ${w1} ${w2} ${words.length === 5 ? "the " : ""}table`;
        return {
          error: `Did you mean "table" instead of "${targetWord}"?`,
          errorKind: "typo",
          suggestion: fixed,
          errorTokenIndex: words.length - 1,
          partialRoles: words.length === 5
            ? ["action", "source", "relation", "article", "unmatched"]
            : ["action", "source", "relation", "unmatched"]
        };
      }
    }

    // "show" without "state"
    if (w0 === "show" && words.join(" ") !== "show state") {
      return {
        error: `Expected "show state" to inspect the robot's memory.`,
        errorKind: "no_match",
        suggestion: "show state",
        errorTokenIndex: 1,
        partialRoles: ["action", "unmatched"]
      };
    }

    // "clear" with extra words
    if (w0 === "clear" && words.length !== 2) {
      return {
        error: words.length === 1
          ? `Incomplete command: "clear" expects one block name (example: clear B).`
          : `Extra words after "${w1}". Rule is: clear + target.`,
        errorKind: words.length === 1 ? "missing_arg" : "extra_tokens",
        suggestion: words.length > 2 && /^[a-z]$/.test(w1) ? `clear ${w1}` : "clear B",
        errorTokenIndex: words.length > 2 ? 2 : 0,
        partialRoles: words.map((_, i) => i === 0 ? "action" : i === 1 && /^[a-z]$/.test(w1) ? "target" : "unmatched")
      };
    }

    // Generic extra tokens
    if (words.length > 4 && !(w0 === "move" || w0 === "put")) {
      return {
        error: `Too many words (${words.length}) for "${w0}". Check the grammar rules above.`,
        errorKind: "extra_tokens",
        suggestion: "",
        errorTokenIndex: 4
      };
    }

    return {
      error: `No grammar rule matched. Check word order and leave off punctuation.`,
      errorKind: "no_match",
      suggestion: "",
      errorTokenIndex: Math.min(words.length - 1, 1)
    };
  }

  function parseCommandInternal(raw, withDiagnostics = true) {
    const text = normalizeCommand(raw);
    const words = text ? text.split(" ").filter(Boolean) : [];
    if (!text) {
      return {
        error: "Type a command first. Example: move A onto B",
        errorKind: "empty",
        suggestion: "move A onto B",
        words
      };
    }
    for (const rule of grammarRules) {
      const match = text.match(rule.pattern);
      if (match) {
        return {
          intent: rule.intent,
          x: match[1] ? match[1].toUpperCase() : undefined,
          y: match[2] ? match[2].toUpperCase() : undefined,
          raw: text,
          words,
          rule,
          roles: rule.getRoles(words)
        };
      }
    }
    if (!withDiagnostics) return { error: "no_match", words };
    return { ...diagnoseParseFailure(raw, text, words), words };
  }

  function parseCommand(raw) {
    return parseCommandInternal(raw, true);
  }

  function computePreconditionChecks(parsed) {
    if (parsed.error) {
      return [{ label: "Syntax", status: "fail", detail: "Stopped at Stage 2 (no rule matched)" }];
    }
    const checks = [{ label: "Syntax", status: "pass", detail: `Matched ${parsed.rule.id}` }];

    if (parsed.intent === "show_state") {
      checks.push({ label: "World checks", status: "pass", detail: "None required" });
      return checks;
    }

    if (parsed.x) {
      const ok = existsBlock(parsed.x);
      checks.push({
        label: `exists(${parsed.x})`,
        status: ok ? "pass" : "fail",
        kind: "reference",
        detail: ok ? `${parsed.x} is on the table/hand` : `No block ${parsed.x} (use A–D)`
      });
      if (!ok) return checks;
    }

    if (parsed.y) {
      const ok = existsBlock(parsed.y);
      checks.push({
        label: `exists(${parsed.y})`,
        status: ok ? "pass" : "fail",
        kind: "reference",
        detail: ok ? `${parsed.y} is on the table/hand` : `No block ${parsed.y} (use A–D)`
      });
      if (!ok) return checks;
    }

    if (parsed.x && parsed.y && parsed.x === parsed.y) {
      checks.push({
        label: `${parsed.x} ≠ ${parsed.y}`,
        status: "fail",
        kind: "state",
        detail: `Can't stack ${parsed.x} on itself`
      });
      return checks;
    }

    if (parsed.intent === "move_onto") {
      const xClear = state.clear.has(parsed.x);
      const yClear = state.clear.has(parsed.y);
      const handOk = !state.holding || state.holding === parsed.x;
      checks.push({
        label: `clear(${parsed.x})`,
        status: xClear ? "pass" : "fail",
        kind: "state",
        detail: xClear ? "top is open" : `${topOf(parsed.x)} is on top`
      });
      checks.push({
        label: "hand",
        status: handOk ? "pass" : "fail",
        kind: "state",
        detail: handOk ? (state.holding ? `holding ${state.holding}` : "empty") : `holding ${state.holding}`
      });
      checks.push({
        label: `clear(${parsed.y})`,
        status: yClear ? "pass" : "fail",
        kind: "state",
        detail: yClear ? "open to stack on" : `${topOf(parsed.y)} is on top`
      });
    } else if (parsed.intent === "move_table") {
      const handOk = !state.holding || state.holding === parsed.x;
      checks.push({
        label: "hand",
        status: handOk ? "pass" : "fail",
        kind: "state",
        detail: handOk ? "ready" : `holding ${state.holding}`
      });
      if (state.holding !== parsed.x) {
        const xClear = state.clear.has(parsed.x);
        checks.push({
          label: `clear(${parsed.x})`,
          status: xClear ? "pass" : "fail",
          kind: "state",
          detail: xClear ? "top is open" : `${topOf(parsed.x)} is on top`
        });
        if (state.on.get(parsed.x) === "table") {
          checks.push({ label: `on(${parsed.x},table)`, status: "pass", detail: "already true (no-op)" });
        }
      }
    } else if (parsed.intent === "unstack_from") {
      const isOn = state.on.get(parsed.x) === parsed.y;
      checks.push({
        label: `on(${parsed.x},${parsed.y})`,
        status: isOn ? "pass" : "fail",
        kind: "state",
        detail: isOn ? "confirmed" : `${parsed.x} is on ${underOf(parsed.x)}`
      });
      if (isOn) {
        const xClear = state.clear.has(parsed.x);
        checks.push({
          label: `clear(${parsed.x})`,
          status: xClear ? "pass" : "fail",
          kind: "state",
          detail: xClear ? "top is open" : `${topOf(parsed.x)} is on top`
        });
      }
    } else if (parsed.intent === "clear") {
      checks.push({
        label: "handempty",
        status: state.handempty ? "pass" : "fail",
        kind: "state",
        detail: state.handempty ? "empty" : `holding ${state.holding}`
      });
      checks.push({
        label: `clear(${parsed.x})`,
        status: "pass",
        detail: state.clear.has(parsed.x) ? "already clear" : `will clear above ${parsed.x}`
      });
    }

    return checks;
  }

  function renderPreconditions(checks, parsed) {
    preconditionsEl.replaceChildren();
    checks.forEach((chk) => {
      const li = document.createElement("li");
      li.className = `bw-pre-chip is-${chk.status}`;
      const icon = document.createElement("span");
      icon.className = "bw-pre-icon";
      icon.textContent = chk.status === "pass" ? "✓" : "✗";
      icon.setAttribute("aria-hidden", "true");
      const name = document.createElement("strong");
      name.textContent = chk.label;
      const detail = document.createElement("small");
      detail.textContent = chk.detail;
      li.append(icon, name, detail);
      preconditionsEl.appendChild(li);
    });

    const firstFail = checks.find((c) => c.status === "fail");
    if (parsed.error) {
      parsePillEl.textContent = "Syntax error";
      parsePillEl.className = "bw-stage-pill is-error";
      parseFeedbackEl.textContent = parsed.error;
    } else if (firstFail && firstFail.kind === "reference") {
      parsePillEl.textContent = "Reference error";
      parsePillEl.className = "bw-stage-pill is-warn";
      parseFeedbackEl.textContent = `Syntax matched! Fails at Stage 4a because ${firstFail.detail}.`;
    } else if (firstFail) {
      parsePillEl.textContent = "Blocked by state";
      parsePillEl.className = "bw-stage-pill is-warn";
      parseFeedbackEl.textContent = `Syntax and blocks are valid! Fails at Stage 4b: ${firstFail.label} (${firstFail.detail}).`;
    } else {
      parsePillEl.textContent = "Ready to run";
      parsePillEl.className = "bw-stage-pill is-ok";
      parseFeedbackEl.textContent = "Syntax matched and all world preconditions pass. Press Run command!";
    }
  }

  function renderParseTree(words, parsed) {
    if (!parseTreeSvg) return;
    const ns = "http://www.w3.org/2000/svg";
    const mk = (tag, attrs, text) => {
      const n = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
      if (text != null) n.textContent = text;
      return n;
    };

    const matched = !parsed.error && Boolean(parsed.rule);
    const rootClass = matched ? "is-ok" : words.length ? "is-err" : "is-empty";
    const rootText = matched
      ? `COMMAND: ${parsed.intent.toUpperCase()}`
      : words.length
        ? "COMMAND: NO MATCH"
        : "COMMAND: EMPTY";

    const items = [
      mk("rect", { x: 165, y: 12, width: 210, height: 28, rx: 14, class: `bw-tree-root ${rootClass}` }),
      mk("text", { x: 270, y: 30, "text-anchor": "middle", class: `bw-tree-root-text ${rootClass}` }, rootText)
    ];

    const slice = words.slice(0, 6);
    if (slice.length) {
      const span = 512;
      const step = span / slice.length;
      const boxW = Math.min(98, Math.max(66, step - 10));
      slice.forEach((word, i) => {
        const cx = 14 + step * (i + 0.5);
        const role = matched
          ? (parsed.roles[i] || "relation")
          : (parsed.partialRoles?.[i] || "unmatched");
        const isErrNode = !matched && (role === "unmatched" || i === parsed.errorTokenIndex);
        const pathD = `M 270 40 C 270 54, ${cx} 50, ${cx} 68`;
        items.push(mk("path", {
          d: pathD,
          fill: "none",
          class: `bw-tree-branch ${isErrNode ? "is-err" : matched ? "is-ok" : ""}`
        }));
        items.push(mk("rect", {
          x: cx - boxW / 2,
          y: 68,
          width: boxW,
          height: 25,
          rx: 7,
          class: `bw-tree-role role-${role}${isErrNode ? " is-err" : ""}`
        }));
        items.push(mk("text", {
          x: cx,
          y: 84,
          "text-anchor": "middle",
          class: `bw-tree-role-text role-${role}${isErrNode ? " is-err" : ""}`
        }, role));
        items.push(mk("line", {
          x1: cx, y1: 93, x2: cx, y2: 114,
          class: `bw-tree-stem${isErrNode ? " is-err" : ""}`
        }));
        items.push(mk("rect", {
          x: cx - boxW / 2,
          y: 114,
          width: boxW,
          height: 30,
          rx: 7,
          class: `bw-tree-word${isErrNode ? " is-err" : ""}`
        }));
        items.push(mk("text", {
          x: cx,
          y: 133,
          "text-anchor": "middle",
          class: `bw-tree-word-text${isErrNode ? " is-err" : ""}`
        }, word.length > 10 ? `${word.slice(0, 9)}…` : word));
      });
      if (words.length > 6) {
        items.push(mk("text", { x: 270, y: 156, "text-anchor": "middle", class: "bw-tree-note" }, `+ ${words.length - 6} more token(s) not drawn`));
      }
    } else {
      items.push(mk("text", { x: 270, y: 98, "text-anchor": "middle", class: "bw-tree-note" }, "Type a command above to build the live parse tree."));
    }

    parseTreeSvg.replaceChildren(...items);
  }

  function inspectCommand(rawOverride) {
    const raw = rawOverride !== undefined ? String(rawOverride) : commandInput.value;
    const normalized = normalizeCommand(raw);
    const parsed = parseCommand(raw);
    const words = parsed.words;

    // Show normalization banner if raw text differed meaningfully
    if (normNoteEl) {
      const differs = raw.trim().length > 0 && raw !== normalized;
      normNoteEl.hidden = !differs;
      if (differs) {
        normNoteEl.textContent = `Normalized: "${raw}" → "${normalized}"`;
      }
    }

    // Tokens
    tokensEl.replaceChildren();
    words.forEach((word, index) => {
      const li = document.createElement("li");
      const role = parsed.rule
        ? (parsed.roles[index] || "relation")
        : (parsed.partialRoles?.[index] || "unmatched");
      li.dataset.role = role;
      if (parsed.error && index === parsed.errorTokenIndex) {
        li.classList.add("is-error-token");
      }
      const value = document.createElement("strong");
      value.textContent = word;
      const label = document.createElement("small");
      label.textContent = `${index + 1} · ${role}`;
      li.append(value, label);
      tokensEl.appendChild(li);
    });

    // Grammar rule + suggestion
    grammarEl.textContent = parsed.rule
      ? parsed.rule.label
      : "No rule matched. Try: move + source + onto + destination";
    grammarEl.classList.toggle("is-error", Boolean(parsed.error));
    renderGrammarList(parsed.rule?.id || null);

    if (suggestionEl && suggestionTextEl && suggestionBtn) {
      currentSuggestion = parsed.suggestion || "";
      suggestionEl.hidden = !parsed.error || !currentSuggestion;
      if (!suggestionEl.hidden) {
        suggestionTextEl.textContent = `Suggested fix: "${currentSuggestion}"`;
      }
    }

    // Structured instruction record
    const record = parsed.error ? null : { action: parsed.intent };
    if (record && parsed.x) record[parsed.intent === "clear" ? "target" : "source"] = parsed.x;
    if (record && parsed.y) record[parsed.intent === "unstack_from" ? "support" : "destination"] = parsed.y;
    if (record && parsed.intent === "move_table") record.destination = "table";
    parseRecordEl.textContent = record ? JSON.stringify(record, null, 2) : "No instruction built (parsing stopped).";
    parseRecordEl.classList.toggle("is-error", Boolean(parsed.error));
    if (glossEl) glossEl.textContent = buildGloss(parsed);

    // Parse tree & Stage 4 precondition preview
    renderParseTree(words, parsed);
    renderPreconditions(computePreconditionChecks(parsed), parsed);
  }

  function fail(steps, message, errorKind = "state") {
    steps.push(`Precondition failed: ${message}`);
    return { ok: false, message, errorKind };
  }

  function pickup(block, steps) {
    steps.push(`Action: pickup(${block})`);
    if (!state.handempty) return fail(steps, `hand is not empty (holding ${state.holding}).`);
    if (state.on.get(block) !== "table") return fail(steps, `${block} is not on the table.`);
    if (!state.clear.has(block)) return fail(steps, `${block} isn't clear (${topOf(block)} is on top of it).`);
    state.on.set(block, null);
    state.holding = block;
    deriveState();
    steps.push(`State change: holding(${block}), removed on(${block},table).`);
    return { ok: true };
  }

  function unstack(block, support, steps) {
    steps.push(`Action: unstack(${block},${support})`);
    if (!state.handempty) return fail(steps, `hand is not empty (holding ${state.holding}).`);
    if (state.on.get(block) !== support) return fail(steps, `${block} is not on ${support}.`);
    if (!state.clear.has(block)) return fail(steps, `${block} isn't clear (${topOf(block)} is on top of it).`);
    state.on.set(block, null);
    state.holding = block;
    deriveState();
    steps.push(`State change: holding(${block}), cleared top of ${support}.`);
    return { ok: true };
  }

  function putdown(block, steps) {
    steps.push(`Action: putdown(${block})`);
    if (state.holding !== block) return fail(steps, `hand is not holding ${block}.`);
    state.on.set(block, "table");
    state.holding = null;
    deriveState();
    steps.push(`State change: on(${block},table), handempty.`);
    return { ok: true };
  }

  function stack(block, support, steps) {
    steps.push(`Action: stack(${block},${support})`);
    if (block === support) return fail(steps, `You can't move ${block} onto itself.`);
    if (state.holding !== block) return fail(steps, `hand is not holding ${block}.`);
    if (!state.clear.has(support)) {
      const top = topOf(support);
      return fail(steps, `${support} isn't clear (${top} is on top of it). Try "move ${top} to table" first.`);
    }
    state.on.set(block, support);
    state.holding = null;
    deriveState();
    steps.push(`State change: on(${block},${support}), handempty.`);
    return { ok: true };
  }

  function ensureBlock(block, steps) {
    if (!existsBlock(block)) {
      return fail(steps, `Unknown block ${block}. Valid blocks are ${state.blocks.join(", ")}.`, "reference");
    }
    return { ok: true };
  }

  function clearBlock(block, steps, moved) {
    while (true) {
      const top = topOf(block);
      if (!top) break;
      const sub = clearBlock(top, steps, moved);
      if (!sub.ok) return sub;
      const support = state.on.get(top);
      if (support && support !== "table") {
        const u = unstack(top, support, steps);
        if (!u.ok) return u;
        const p = putdown(top, steps);
        if (!p.ok) return p;
        moved.push(top);
      }
    }
    return { ok: true };
  }

  function execute(parsed) {
    const steps = [`Parsed intent: ${parsed.intent}`];
    const moved = [];

    if (parsed.intent === "show_state") {
      const lines = predicateLines();
      steps.push("Preconditions: none");
      steps.push(`State snapshot: ${lines.join(" | ")}`);
      return { ok: true, steps, moved, mutated: false, message: lines.join(" · ") };
    }

    if (parsed.x) {
      const valid = ensureBlock(parsed.x, steps);
      if (!valid.ok) return { ok: false, errorKind: "reference", steps, moved, mutated: false, message: valid.message };
    }

    if (parsed.y) {
      const valid = ensureBlock(parsed.y, steps);
      if (!valid.ok) return { ok: false, errorKind: "reference", steps, moved, mutated: false, message: valid.message };
    }

    if (parsed.x && parsed.y && parsed.x === parsed.y) {
      const res = fail(steps, `You can't move ${parsed.x} onto ${parsed.y}.`);
      return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
    }

    if (parsed.intent === "move_onto") {
      const { x, y } = parsed;
      steps.push(`Precondition check: ${x} and ${y} are valid distinct blocks (pass).`);
      if (!state.clear.has(x)) {
        const top = topOf(x);
        const res = fail(steps, `${x} isn't clear (${top} is on top of it). Try "move ${top} to table" first.`);
        return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
      }
      steps.push(`Precondition check: clear(${x}) (pass).`);
      if (state.holding && state.holding !== x) {
        const res = fail(steps, `Hand is already holding ${state.holding}. Try "move ${state.holding} to table" first.`);
        return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
      }
      if (!state.clear.has(y)) {
        const top = topOf(y);
        const res = fail(steps, `${y} isn't clear (${top} is on top of it). Try "move ${top} to table" first.`);
        return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
      }
      steps.push(`Precondition check: clear(${y}) (pass).`);

      const snap = snapshotState();
      if (state.holding === x) {
        const s = stack(x, y, steps);
        if (!s.ok) return { ok: false, errorKind: "state", steps, moved, mutated: false, message: s.message };
      } else {
        const support = state.on.get(x);
        const lift = support === "table" ? pickup(x, steps) : unstack(x, support, steps);
        if (!lift.ok) return { ok: false, errorKind: "state", steps, moved, mutated: false, message: lift.message };
        const s = stack(x, y, steps);
        if (!s.ok) {
          state.on = snap.on;
          state.holding = snap.holding;
          deriveState();
          return { ok: false, errorKind: "state", steps, moved, mutated: false, message: s.message };
        }
      }
      state.history.push(snap);
      moved.push(x);
      return { ok: true, steps, moved, mutated: true, message: `Done: moved ${x} onto ${y}.` };
    }

    if (parsed.intent === "move_table") {
      const { x } = parsed;
      if (state.holding && state.holding !== x) {
        const res = fail(steps, `Hand is already holding ${state.holding}. Try "move ${state.holding} to table" first.`);
        return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
      }
      if (state.holding === x) {
        const snap = snapshotState();
        const p = putdown(x, steps);
        if (!p.ok) return { ok: false, errorKind: "state", steps, moved, mutated: false, message: p.message };
        state.history.push(snap);
        moved.push(x);
        return { ok: true, steps, moved, mutated: true, message: `Done: moved ${x} to table.` };
      }
      if (!state.clear.has(x)) {
        const top = topOf(x);
        const res = fail(steps, `${x} isn't clear (${top} is on top of it). Try "move ${top} to table" first.`);
        return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
      }
      const support = state.on.get(x);
      if (support === "table") {
        steps.push(`Precondition check: on(${x},table) already true.`);
        return { ok: true, steps, moved, mutated: false, message: `${x} is already on the table.` };
      }
      const snap = snapshotState();
      const u = unstack(x, support, steps);
      if (!u.ok) return { ok: false, errorKind: "state", steps, moved, mutated: false, message: u.message };
      const p = putdown(x, steps);
      if (!p.ok) return { ok: false, errorKind: "state", steps, moved, mutated: false, message: p.message };
      state.history.push(snap);
      moved.push(x);
      return { ok: true, steps, moved, mutated: true, message: `Done: moved ${x} to table.` };
    }

    if (parsed.intent === "unstack_from") {
      const { x, y } = parsed;
      if (state.on.get(x) !== y) {
        const res = fail(steps, `${x} is not on ${y}.`);
        return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
      }
      const snap = snapshotState();
      const u = unstack(x, y, steps);
      if (!u.ok) return { ok: false, errorKind: "state", steps, moved, mutated: false, message: u.message };
      const p = putdown(x, steps);
      if (!p.ok) return { ok: false, errorKind: "state", steps, moved, mutated: false, message: p.message };
      state.history.push(snap);
      moved.push(x);
      return { ok: true, steps, moved, mutated: true, message: `Done: unstacked ${x} from ${y} and placed it on the table.` };
    }

    if (parsed.intent === "clear") {
      const { x } = parsed;
      if (!state.handempty) {
        const res = fail(steps, `Hand is holding ${state.holding}. Try "move ${state.holding} to table" first.`);
        return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
      }
      if (state.clear.has(x)) {
        steps.push(`Precondition check: clear(${x}) already true.`);
        return { ok: true, steps, moved, mutated: false, message: `${x} is already clear.` };
      }
      const snap = snapshotState();
      const res = clearBlock(x, steps, moved);
      if (!res.ok) return { ok: false, errorKind: "state", steps, moved, mutated: false, message: res.message };
      state.history.push(snap);
      steps.push(`Result: clear(${x}) is now true.`);
      return { ok: true, steps, moved, mutated: true, message: `Done: cleared ${x} (moved ${moved.join(", ")} to table).` };
    }

    return {
      ok: false,
      errorKind: "syntax",
      steps: steps.concat("Parser could not map this command to a supported action."),
      moved,
      mutated: false,
      message: "Unsupported command. Open Grammar rules to see supported patterns."
    };
  }

  function runCommand(rawInput) {
    const parsed = parseCommand(rawInput);
    inspectCommand(rawInput);

    if (parsed.error) {
      const steps = ["Syntax check failed; execution skipped.", parsed.error];
      appendLog(rawInput, steps, "error");
      setOutput(parsed.error, "error");
      updateTrace(rawInput, parsed, { ok: false, errorKind: "syntax" });
      return;
    }

    const result = execute(parsed);
    deriveState();
    renderWorld(result.moved);
    renderStateText();
    renderBlockDetail();
    updateUndoButton();
    updateMission();
    updateTrace(rawInput, parsed, result);
    // Refresh Stage 4 precondition preview against the *new* state
    inspectCommand(rawInput);

    appendLog(parsed.raw, result.steps, result.ok ? "success" : "error");
    setOutput(result.message, result.ok ? "success" : "error");
  }

  function loadAndFocus(cmd, scrollToLab = false) {
    commandInput.value = cmd;
    inspectCommand(cmd);
    if (scrollToLab) {
      document.getElementById("blocks-live")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    commandInput.focus({ preventScroll: scrollToLab });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const command = commandInput.value.trim();
    if (!command) return;
    runCommand(command);
    commandInput.focus();
  });

  resetBtn.addEventListener("click", () => {
    resetWorld();
    commandInput.value = "move A to table";
    inspectCommand("move A to table");
    commandInput.focus();
  });

  undoBtn.addEventListener("click", () => {
    undoLastMove();
    commandInput.focus();
  });

  examplesWrap.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-example]");
    if (!btn) return;
    loadAndFocus(btn.getAttribute("data-example") || "");
  });

  suggestionBtn?.addEventListener("click", () => {
    if (!currentSuggestion) return;
    loadAndFocus(currentSuggestion);
  });

  guidedLoadBtn.addEventListener("click", () => {
    if (guidedLoadBtn.disabled) return;
    loadAndFocus(guidedLoadBtn.dataset.command || "");
  });

  guidedRunBtn.addEventListener("click", () => {
    if (guidedRunBtn.disabled) return;
    const cmd = guidedRunBtn.dataset.command || "";
    commandInput.value = cmd;
    runCommand(cmd);
    commandInput.focus();
  });

  challengeTabsWrap?.addEventListener("click", (event) => {
    const tab = event.target.closest("button[data-challenge]");
    if (!tab) return;
    const id = tab.getAttribute("data-challenge");
    if (!id || !CHALLENGES[id]) return;
    state.activeChallenge = id;
    challengeTabsWrap.querySelectorAll("button[data-challenge]").forEach((btn) => {
      const active = btn.getAttribute("data-challenge") === id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    updateMission();
  });

  document.querySelectorAll(".bw-exp-try").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.getAttribute("data-try") || "";
      loadAndFocus(cmd, true);
    });
  });

  document.querySelectorAll(".bw-check").forEach((card) => {
    const checkButton = card.querySelector(".bw-check-answer");
    const feedback = card.querySelector(".bw-check-feedback");
    checkButton.addEventListener("click", () => {
      const selected = card.querySelector("input[type='radio']:checked");
      if (!selected) {
        feedback.textContent = "Choose an answer first.";
        feedback.className = "bw-check-feedback is-error";
        return;
      }

      const correct = selected.value === card.dataset.answer;
      const explanations = {
        "bw-q1": "B follows “onto”, so B fills the destination slot. A fills the source slot.",
        "bw-q2": "The grammar expects a source block after “move”. Wrong word order stops parsing before execution.",
        "bw-q3": "Parsing checks structure. Execution separately checks block names and the current world state."
      };
      quizResults.set(selected.name, correct);
      feedback.textContent = `${correct ? "Correct. " : "Not yet. "}${explanations[selected.name]}`;
      feedback.className = `bw-check-feedback ${correct ? "is-correct" : "is-error"}`;
      card.classList.toggle("is-correct", correct);
      if (checkScoreEl) {
        const rightCount = Array.from(quizResults.values()).filter(Boolean).length;
        checkScoreEl.textContent = `${rightCount} / 3 correct`;
        checkScoreEl.classList.toggle("is-complete", rightCount === 3);
      }
    });
  });

  commandInput.addEventListener("input", () => inspectCommand());
  renderGrammarList(null);
  resetWorld();
  inspectCommand("move A to table");
})();
