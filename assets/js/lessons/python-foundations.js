/* ── Python Foundations · Interactive Engine ─────────────────────────
   Zero-dependency runtime powering:
   - Unified line-by-line code tracers (active line, typed memory, terminal)
   - Interactive Try-It micro-labs (Variables, Operators, Conditionals,
     range(), Lists, print vs return)
   - Honest mastery tracking (first-try / retry / revealed) + localStorage
   - Smart fill-in checks (quote-aware whitespace + multi-line diff)
   - Parsons code-ordering puzzle
   ─────────────────────────────────────────────────────────────────── */
(function () {
  "use strict";

  const STORE_KEY = "classroomos:python-foundations:v2";
  const STATIONS = [
    { id: "variables",    short: "1", label: "Variables" },
    { id: "types",        short: "2", label: "Types" },
    { id: "operators",    short: "3", label: "Operators" },
    { id: "conditionals", short: "4", label: "If / Else" },
    { id: "loops",        short: "5", label: "Loops" },
    { id: "lists",        short: "6", label: "Lists" },
    { id: "functions",    short: "7", label: "Functions" },
    { id: "debug",        short: "8", label: "Bug Hunt" },
    { id: "challenge",    short: "★", label: "Challenge" }
  ];

  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, ch => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }

  function pyRepr(val) {
    if (val === null) return "None";
    if (typeof val === "boolean") return val ? "True" : "False";
    if (typeof val === "string") return JSON.stringify(val);
    if (Array.isArray(val)) return "[" + val.map(pyRepr).join(", ") + "]";
    return String(val);
  }

  function pyType(val) {
    if (val === null) return "NoneType";
    if (typeof val === "boolean") return "bool";
    if (typeof val === "string") return "str";
    if (Array.isArray(val)) return "list";
    if (typeof val === "number") return Number.isInteger(val) ? "int" : "float";
    return typeof val;
  }

  /* ── Side Panel Tabs ───────────────────────────────────────────── */
  (function initPanelTabs() {
    const tabs = document.querySelectorAll(".ll-tab");
    function showPane(id) {
      document.querySelectorAll(".ll-pane").forEach(p => p.classList.remove("ll-active"));
      const pane = document.getElementById(id);
      if (pane) pane.classList.add("ll-active");
      tabs.forEach(t => t.setAttribute("aria-selected", t.dataset.pane === id ? "true" : "false"));
    }
    tabs.forEach(tab => tab.addEventListener("click", () => showPane(tab.dataset.pane)));
  })();

  /* ── Progress / Mastery Store ──────────────────────────────────── */
  let state = {};
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) state = saved;
  } catch { state = {}; }

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
  }

  const allExercises = [...document.querySelectorAll("[data-exercise]")];
  allExercises.forEach((el, idx) => {
    if (!el.dataset.exId) el.dataset.exId = "ex-" + (idx + 1);
  });

  const scoreRing = document.getElementById("scoreRing");
  const scoreText = document.getElementById("scoreText");
  const scoreMastery = document.getElementById("scoreMastery");
  const stationDotsEl = document.getElementById("pfStationDots");
  const summaryEl = document.getElementById("pfSummary");
  const nextUnfinishedBtn = document.getElementById("pfNextUnfinished");
  const resetProgressBtn = document.getElementById("pfResetProgress");

  if (stationDotsEl) {
    stationDotsEl.innerHTML = STATIONS.map(st =>
      `<a class="pf-st-dot" href="#${st.id}" data-dot-station="${st.id}" title="Jump to ${st.label}">${st.short}</a>`
    ).join("");
  }

  function recordResult(el, outcome) {
    // outcome: "first" | "retry" | "revealed"
    if (!el || !el.dataset.exId) return;
    if (state[el.dataset.exId]) return;
    state[el.dataset.exId] = outcome;
    el.dataset.outcome = outcome;
    saveState();
    // Unlock any tracer gated on this exercise
    document.querySelectorAll(`[data-tracer-gate="${el.dataset.exId}"]`).forEach(w => {
      w.dataset.locked = "false";
      const gate = w.querySelector(".pf-predict-gate");
      if (gate) gate.hidden = true;
    });
    updateProgressUI();
  }

  function stationStats(stationId) {
    const sec = document.getElementById(stationId);
    if (!sec) return { total: 0, done: 0, first: 0, retry: 0, revealed: 0 };
    const exs = [...sec.querySelectorAll("[data-exercise]")];
    let done = 0, first = 0, retry = 0, revealed = 0;
    for (const ex of exs) {
      const o = state[ex.dataset.exId];
      if (!o) continue;
      done++;
      if (o === "first") first++;
      else if (o === "retry") retry++;
      else revealed++;
    }
    return { total: exs.length, done, first, retry, revealed };
  }

  function updateProgressUI() {
    const total = allExercises.length;
    let done = 0, first = 0, revealed = 0;
    for (const ex of allExercises) {
      const o = state[ex.dataset.exId];
      if (!o) continue;
      done++;
      if (o === "first") first++;
      if (o === "revealed") revealed++;
    }
    const pct = total ? Math.round((done / total) * 100) : 0;
    if (scoreRing) scoreRing.textContent = pct + "%";
    if (scoreText) scoreText.textContent = `${done} of ${total} checked`;
    if (scoreMastery) {
      scoreMastery.textContent = done
        ? `★ ${first} first-try` + (revealed ? ` · ${revealed} shown` : "")
        : "Try each station to build mastery";
    }

    const revisit = [];
    for (const st of STATIONS) {
      const s = stationStats(st.id);
      const isDone = s.total > 0 && s.done === s.total;
      const isPartial = s.done > 0 && s.done < s.total;
      if (s.revealed > 0 || s.retry > 0) revisit.push(st.label);

      const dot = document.querySelector(`[data-dot-station="${st.id}"]`);
      if (dot) {
        dot.classList.toggle("is-done", isDone);
        dot.classList.toggle("is-partial", isPartial);
        dot.setAttribute("aria-label", `${st.label}: ${s.done} of ${s.total} checked`);
      }

      const ladderLink = document.querySelector(`.pf-step[data-station="${st.id}"]`);
      if (ladderLink) {
        ladderLink.classList.toggle("is-done", isDone);
        const num = ladderLink.querySelector(".pf-step-n");
        if (num && isDone) num.textContent = "✓";
        else if (num) num.textContent = ladderLink.dataset.stepNum || st.short;
      }

      const sec = document.getElementById(st.id);
      const badge = sec && sec.querySelector("[data-station-badge]");
      if (badge) {
        badge.classList.toggle("is-done", isDone);
        badge.textContent = isDone
          ? (s.first === s.total ? "★ Mastered" : "✓ Complete")
          : `${s.done}/${s.total}`;
      }
    }

    if (summaryEl) {
      if (done === total && total > 0) {
        summaryEl.hidden = false;
        const msg = first === total
          ? "You answered every single check on the first try — your Python mental model is rock solid."
          : revisit.length
            ? `Strong work finishing all ${total} checks! You got ${first} on the first try. Consider re-tracing: <strong>${revisit.join(", ")}</strong>.`
            : `All ${total} checks complete (${first} first-try)!`;
        summaryEl.innerHTML = `
          <h3>All Stations Complete — ${first}/${total} First-Try Mastery</h3>
          <p>${msg}</p>
          <p style="margin-top:0.45rem;">Ready to see these exact variables, loops, and functions animate a game? <a href="../graphics-and-games/pygame-game-loop.html">Open Pygame: The Game Loop →</a></p>
        `;
      } else {
        summaryEl.hidden = true;
      }
    }
  }

  if (nextUnfinishedBtn) {
    nextUnfinishedBtn.addEventListener("click", () => {
      const next = allExercises.find(ex => !state[ex.dataset.exId]);
      const target = next || document.getElementById("challenge");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        const focusEl = target.querySelector("button:not(:disabled), input, textarea");
        if (focusEl) setTimeout(() => focusEl.focus({ preventScroll: true }), 350);
      }
    });
  }

  if (resetProgressBtn) {
    resetProgressBtn.addEventListener("click", () => {
      state = {};
      saveState();
      location.reload();
    });
  }

  /* ── Unified Line-by-Line Code Tracers ─────────────────────────── */
  document.querySelectorAll(".pf-tracer[data-tracer-spec]").forEach(host => {
    let spec;
    try { spec = JSON.parse(host.dataset.tracerSpec); } catch { return; }
    const lines = spec.lines || [];
    const steps = spec.steps || [];
    const doneMsg = spec.done || "Program finished.";
    let stepIdx = 0;

    host.innerHTML = `
      <div class="pf-tracer-bar">
        <div class="pf-tracer-controls">
          <button class="pf-trace-btn is-secondary" type="button" data-t-back disabled>◂ Back</button>
          <button class="pf-trace-btn" type="button" data-t-step>Step ▸</button>
          <button class="pf-trace-btn is-secondary" type="button" data-t-all>Run All</button>
          <button class="pf-trace-btn is-secondary" type="button" data-t-reset>Reset ↺</button>
        </div>
        <span class="pf-trace-status" data-t-status>Ready (0/${steps.length})</span>
      </div>
      <div class="pf-tracer-grid">
        <div class="pf-tracer-code">${lines.map((ln, idx) =>
          `<div class="pf-tline" data-t-line="${idx + 1}"><span class="pf-tline-num">${idx + 1}</span><span>${ln}</span></div>`
        ).join("")}</div>
        <div class="pf-tracer-side">
          <div class="pf-tracer-pane">
            <span class="pf-tracer-kicker">Memory (Variables)</span>
            <div class="pf-mem-list" data-t-mem><span class="pf-term-empty">Empty until a variable is assigned</span></div>
          </div>
          <div class="pf-tracer-pane">
            <span class="pf-tracer-kicker">Terminal Output</span>
            <div class="pf-term-out" data-t-out><span class="pf-term-empty">Nothing printed yet</span></div>
          </div>
        </div>
      </div>
      <div class="pf-term-note" data-t-note>Click <strong>Step ▸</strong> to execute line by line.</div>
    `;

    const backBtn = host.querySelector("[data-t-back]");
    const stepBtn = host.querySelector("[data-t-step]");
    const allBtn = host.querySelector("[data-t-all]");
    const resetBtn = host.querySelector("[data-t-reset]");
    const statusEl = host.querySelector("[data-t-status]");
    const memEl = host.querySelector("[data-t-mem]");
    const outEl = host.querySelector("[data-t-out]");
    const noteEl = host.querySelector("[data-t-note]");
    const lineEls = host.querySelectorAll("[data-t-line]");

    function render() {
      lineEls.forEach(el => el.classList.remove("is-active"));
      backBtn.disabled = stepIdx === 0;
      stepBtn.disabled = stepIdx >= steps.length;
      allBtn.disabled = stepIdx >= steps.length;
      statusEl.textContent = stepIdx === 0
        ? `Ready (0/${steps.length})`
        : `Step ${stepIdx}/${steps.length}`;

      if (stepIdx === 0) {
        memEl.innerHTML = '<span class="pf-term-empty">Empty until a variable is assigned</span>';
        outEl.innerHTML = '<span class="pf-term-empty">Nothing printed yet</span>';
        noteEl.className = "pf-term-note";
        noteEl.innerHTML = "Click <strong>Step ▸</strong> to execute line by line.";
        return;
      }

      const cur = steps[stepIdx - 1];
      const activeEl = host.querySelector(`[data-t-line="${cur.line}"]`);
      if (activeEl) activeEl.classList.add("is-active");

      const memEntries = Object.entries(cur.vars || {});
      const changed = new Set(cur.changed || []);
      memEl.innerHTML = memEntries.length
        ? memEntries.map(([k, v]) => {
            const t = v && typeof v === "object" && "t" in v ? v.t : pyType(v);
            const raw = v && typeof v === "object" && "v" in v ? v.v : pyRepr(v);
            return `<span class="pf-mem-chip${changed.has(k) ? " is-updated" : ""}"><span class="pf-mem-name">${escHtml(k)}</span> = <span>${escHtml(raw)}</span><span class="pf-mem-type" data-t="${escHtml(t)}">${escHtml(t)}</span></span>`;
          }).join("")
        : '<span class="pf-term-empty">No variables yet</span>';

      const outs = [];
      for (let k = 0; k < stepIdx; k++) {
        if (steps[k].out !== undefined && steps[k].out !== null && steps[k].out !== "") {
          outs.push(steps[k].out);
        }
      }
      outEl.innerHTML = outs.length
        ? outs.map(line => escHtml(line)).join("\n")
        : '<span class="pf-term-empty">Nothing printed yet</span>';

      noteEl.className = "pf-term-note" + (stepIdx >= steps.length ? " is-done" : "");
      noteEl.textContent = stepIdx >= steps.length ? `${cur.note} — ${doneMsg}` : cur.note;
    }

    stepBtn.addEventListener("click", () => { if (stepIdx < steps.length) { stepIdx++; render(); } });
    backBtn.addEventListener("click", () => { if (stepIdx > 0) { stepIdx--; render(); } });
    allBtn.addEventListener("click", () => { stepIdx = steps.length; render(); });
    resetBtn.addEventListener("click", () => { stepIdx = 0; render(); });
  });

  /* Unlock buttons for predict-first tracer gates */
  document.querySelectorAll("[data-unlock-tracer]").forEach(btn => {
    btn.addEventListener("click", () => {
      const wrap = btn.closest(".pf-tracer-wrap");
      if (!wrap) return;
      wrap.dataset.locked = "false";
      const gate = wrap.querySelector(".pf-predict-gate");
      if (gate) gate.hidden = true;
    });
  });

  /* ── Try-It Lab 1: Variables & print() ─────────────────────────── */
  (function initVarLab() {
    const nameIn = document.getElementById("varLabName");
    const battIn = document.getElementById("varLabBattery");
    const battVal = document.getElementById("varLabBattVal");
    const codeOut = document.getElementById("varLabOut");
    const explain = document.getElementById("varLabExplain");
    if (!nameIn || !battIn || !codeOut) return;

    function render() {
      const name = nameIn.value.trim() || "Byte";
      const batt = Number(battIn.value);
      const safeName = name.replace(/"/g, "'");
      if (battVal) battVal.textContent = `${batt}%`;
      codeOut.innerHTML =
        `<span class="cm"># Code</span>\n` +
        `<span class="va">robot_name</span> = <span class="st">"${escHtml(safeName)}"</span>\n` +
        `<span class="va">battery</span> = <span class="nm">${batt}</span>\n` +
        `<span class="fn">print</span>(<span class="va">robot_name</span>, <span class="st">"is at"</span>, <span class="va">battery</span>, <span class="st">"percent."</span>)\n\n` +
        `<span class="cm"># Terminal Output</span>\n` +
        `<span class="pf-lab-result">&gt;&gt; ${escHtml(safeName)} is at ${batt} percent.</span>`;
      if (explain) {
        explain.textContent = `Same print() line — changing the variables updates the output automatically. robot_name is a str ("${safeName}"); battery is an int (${batt}).`;
      }
    }
    nameIn.addEventListener("input", render);
    battIn.addEventListener("input", render);
    render();
  })();

  /* ── Try-It Lab 2: Operators & Type Trap ───────────────────────── */
  (function initOpLab() {
    const aIn = document.getElementById("opLabA");
    const bIn = document.getElementById("opLabB");
    const opSel = document.getElementById("opLabOp");
    const qABtn = document.getElementById("opLabQuoteA");
    const qBBtn = document.getElementById("opLabQuoteB");
    const out = document.getElementById("opLabOut");
    const explain = document.getElementById("opLabExplain");
    if (!aIn || !bIn || !opSel || !out) return;

    function render() {
      const rawA = aIn.value.trim() === "" ? "0" : aIn.value.trim();
      const rawB = bIn.value.trim() === "" ? "0" : bIn.value.trim();
      const isStrA = qABtn.getAttribute("aria-pressed") === "true";
      const isStrB = qBBtn.getAttribute("aria-pressed") === "true";
      const op = opSel.value;

      const valA = isStrA ? rawA : Number(rawA);
      const valB = isStrB ? rawB : Number(rawB);
      const exprA = isStrA ? JSON.stringify(rawA) : (Number.isNaN(valA) ? rawA : String(valA));
      const exprB = isStrB ? JSON.stringify(rawB) : (Number.isNaN(valB) ? rawB : String(valB));

      let resultHtml = "";
      let note = "";
      const isBadNum = (!isStrA && Number.isNaN(valA)) || (!isStrB && Number.isNaN(valB));

      if (isBadNum) {
        resultHtml = `<span class="pf-lab-error">NameError / SyntaxError: wrap text in quotes!</span>`;
        note = "Without quotes, Python thinks letters are variable names instead of text.";
      } else if (op === "==") {
        const res = isStrA === isStrB && valA === valB;
        resultHtml = `<span class="pf-lab-result">${res ? "True" : "False"}</span>  <span class="cm"># type: bool</span>`;
        note = isStrA !== isStrB
          ? `A str (${exprA}) and an int (${exprB}) are different types, so == is always False.`
          : `Both sides are ${pyType(valA)} — Python compares their values.`;
      } else if (op === "!=") {
        const res = !(isStrA === isStrB && valA === valB);
        resultHtml = `<span class="pf-lab-result">${res ? "True" : "False"}</span>  <span class="cm"># type: bool</span>`;
        note = "!= asks 'are these NOT equal?' and returns a bool.";
      } else if (op === "+") {
        if (isStrA && isStrB) {
          const res = valA + valB;
          resultHtml = `<span class="pf-lab-result">${escHtml(JSON.stringify(res))}</span>  <span class="cm"># type: str</span>`;
          note = "Both values are strings, so + glues (concatenates) them together instead of adding math.";
        } else if (!isStrA && !isStrB) {
          const res = valA + valB;
          resultHtml = `<span class="pf-lab-result">${res}</span>  <span class="cm"># type: ${pyType(res)}</span>`;
          note = "Both values are numbers, so + does regular addition.";
        } else {
          resultHtml = `<span class="pf-lab-error">TypeError: can only concatenate str (not "${pyType(valB)}") to str</span>`;
          note = `You can't mix str and ${isStrA ? pyType(valB) : pyType(valA)} with +. Convert one first with str() or int()!`;
        }
      } else if (op === "*") {
        if (isStrA && !isStrB && Number.isInteger(valB) && valB >= 0 && valB <= 10) {
          const res = valA.repeat(valB);
          resultHtml = `<span class="pf-lab-result">${escHtml(JSON.stringify(res))}</span>  <span class="cm"># type: str</span>`;
          note = `Python shortcut: multiplying a string by an integer repeats the string ${valB} times!`;
        } else if (!isStrA && !isStrB) {
          const res = valA * valB;
          resultHtml = `<span class="pf-lab-result">${res}</span>  <span class="cm"># type: ${pyType(res)}</span>`;
          note = "Numeric multiplication.";
        } else {
          resultHtml = `<span class="pf-lab-error">TypeError: can't multiply sequence by non-int</span>`;
          note = "Strings can only be multiplied by a whole number (like \"ha\" * 3).";
        }
      } else if (isStrA || isStrB) {
        resultHtml = `<span class="pf-lab-error">TypeError: unsupported operand type(s) for ${escHtml(op)}</span>`;
        note = `The ${op} operator only works on numbers (int or float), not strings.`;
      } else if ((op === "/" || op === "//" || op === "%") && valB === 0) {
        resultHtml = `<span class="pf-lab-error">ZeroDivisionError: division by zero</span>`;
        note = "No number can be divided by 0 in Python.";
      } else if (op === "/") {
        const res = valA / valB;
        resultHtml = `<span class="pf-lab-result">${Number.isInteger(res) ? res.toFixed(1) : +res.toFixed(4)}</span>  <span class="cm"># type: float</span>`;
        note = "Single slash / ALWAYS returns a float in Python 3, even when it divides evenly.";
      } else if (op === "//") {
        const res = Math.floor(valA / valB);
        resultHtml = `<span class="pf-lab-result">${res}</span>  <span class="cm"># type: int</span>`;
        note = `Floor division drops the fractional part and rounds down toward negative infinity.`;
      } else if (op === "%") {
        const res = ((valA % valB) + valB) % valB;
        resultHtml = `<span class="pf-lab-result">${res}</span>  <span class="cm"># type: ${pyType(res)}</span>`;
        note = `Modulo keeps only the remainder: ${valA} = ${Math.floor(valA / valB)} × ${valB} + ${res}.`;
      } else if (op === "**") {
        const res = Math.pow(valA, Math.min(valB, 10));
        resultHtml = `<span class="pf-lab-result">${res}</span>  <span class="cm"># type: ${pyType(res)}</span>`;
        note = `Exponent operator: ${valA} to the power of ${Math.min(valB, 10)}.`;
      } else if (op === ">") {
        const res = valA > valB;
        resultHtml = `<span class="pf-lab-result">${res ? "True" : "False"}</span>  <span class="cm"># type: bool</span>`;
        note = "Comparison operators always produce a bool (True or False).";
      }

      out.innerHTML = `&gt;&gt;&gt; ${escHtml(exprA)} ${escHtml(op)} ${escHtml(exprB)}\n${resultHtml}`;
      if (explain) explain.textContent = note;
    }

    [qABtn, qBBtn].forEach(btn => {
      btn.addEventListener("click", () => {
        const on = btn.getAttribute("aria-pressed") === "true";
        btn.setAttribute("aria-pressed", String(!on));
        btn.textContent = !on ? 'Quotes ON (str)' : 'Quotes OFF (num)';
        render();
      });
    });
    aIn.addEventListener("input", render);
    bIn.addEventListener("input", render);
    opSel.addEventListener("change", render);
    render();
  })();

  /* ── Try-It Lab 3: Conditionals Waterfall ──────────────────────── */
  (function initCondLab() {
    const slider = document.getElementById("condScore");
    const scoreLbl = document.getElementById("condScoreVal");
    const bugBtn = document.getElementById("condSwapBug");
    const branchesEl = document.getElementById("condBranches");
    const outEl = document.getElementById("condOut");
    const explain = document.getElementById("condExplain");
    if (!slider || !branchesEl) return;

    function render() {
      const score = Number(slider.value);
      const swapped = bugBtn.getAttribute("aria-pressed") === "true";
      if (scoreLbl) scoreLbl.textContent = String(score);

      const checks = swapped
        ? [
            { kw: "if", cond: "score >= 70:", ok: score >= 70, print: "B" },
            { kw: "elif", cond: "score >= 90:", ok: score >= 90, print: "A" },
            { kw: "else", cond: "", ok: true, print: "Keep practicing" }
          ]
        : [
            { kw: "if", cond: "score >= 90:", ok: score >= 90, print: "A" },
            { kw: "elif", cond: "score >= 70:", ok: score >= 70, print: "B" },
            { kw: "else", cond: "", ok: true, print: "Keep practicing" }
          ];

      let taken = false;
      let printed = "";
      branchesEl.innerHTML = checks.map(c => {
        let cls = "pf-branch";
        let tag = "";
        if (taken) {
          cls += " is-skipped";
          tag = "SKIPPED";
        } else if (c.ok) {
          taken = true;
          printed = c.print;
          cls += " is-taken";
          tag = c.kw === "else" ? "TAKEN (fallback)" : "TRUE → TAKEN";
        } else {
          cls += " is-false";
          tag = "FALSE";
        }
        return `<div class="${cls}"><span>${c.kw} ${c.cond}  print("${c.print}")</span><span class="pf-branch-tag">${tag}</span></div>`;
      }).join("");

      if (outEl) outEl.innerHTML = `<span class="cm"># Terminal Output</span>\n<span class="pf-lab-result">&gt;&gt; ${printed}</span>`;
      if (explain) {
        explain.textContent = swapped && score >= 90
          ? `BUG! A score of ${score} printed "B" because score >= 70 matched FIRST and skipped score >= 90. Always put the strictest check first!`
          : swapped
            ? `Try dragging the score slider to 95 with the order bug ON to see what breaks!`
            : `Python checked from top to bottom and stopped at the first True branch.`;
      }
    }

    slider.addEventListener("input", render);
    bugBtn.addEventListener("click", () => {
      const on = bugBtn.getAttribute("aria-pressed") === "true";
      bugBtn.setAttribute("aria-pressed", String(!on));
      bugBtn.textContent = !on ? "Order bug: ON (>= 70 first)" : "Order bug: OFF (>= 90 first)";
      render();
    });
    render();
  })();

  /* ── Try-It Lab 4: range() Visualizer ──────────────────────────── */
  (function initRangeLab() {
    const startIn = document.getElementById("rngStart");
    const stopIn = document.getElementById("rngStop");
    const stepIn = document.getElementById("rngStep");
    const codeEl = document.getElementById("rngCode");
    const seqEl = document.getElementById("rngSeq");
    const explain = document.getElementById("rngExplain");
    if (!startIn || !stopIn || !stepIn || !seqEl) return;

    function render() {
      const start = parseInt(startIn.value, 10) || 0;
      const stop = parseInt(stopIn.value, 10) || 0;
      let step = parseInt(stepIn.value, 10);
      if (!step) step = 1;

      const vals = [];
      if (step > 0) {
        for (let x = start; x < stop && vals.length < 16; x += step) vals.push(x);
      } else {
        for (let x = start; x > stop && vals.length < 16; x += step) vals.push(x);
      }

      const call = (start === 0 && step === 1)
        ? `range(${stop})`
        : step === 1
          ? `range(${start}, ${stop})`
          : `range(${start}, ${stop}, ${step})`;
      if (codeEl) codeEl.textContent = `for i in ${call}:`;
      seqEl.innerHTML = vals.length
        ? vals.map(v => `<span class="pf-seq-pill">${v}</span>`).join("") +
          `<span class="pf-seq-stop" title="Stop value is NOT included">${stop}</span>`
        : `<span class="pf-term-empty" style="color:var(--pf-ink-muted)">Empty loop (0 iterations) — start already passed stop!</span>`;
      if (explain) {
        explain.textContent = vals.length
          ? `${vals.length} iteration${vals.length === 1 ? "" : "s"}: starts at ${vals[0]}, steps by ${step > 0 ? "+" + step : step}, and stops BEFORE ${stop}.`
          : `With step ${step > 0 ? "+" + step : step}, ${start} never reaches ${stop} before crossing it, so the loop runs 0 times.`;
      }
    }

    [startIn, stopIn, stepIn].forEach(el => el.addEventListener("change", render));
    [startIn, stopIn, stepIn].forEach(el => el.addEventListener("input", render));
    render();
  })();

  /* ── Try-It Lab 5: List Box Visualizer ─────────────────────────── */
  (function initListLab() {
    const slotsEl = document.getElementById("listSlots");
    const addIn = document.getElementById("listAddInput");
    const addBtn = document.getElementById("listAddBtn");
    const popBtn = document.getElementById("listPopBtn");
    const idxIn = document.getElementById("listIdxInput");
    const outEl = document.getElementById("listLabOut");
    const resetBtn = document.getElementById("listResetBtn");
    if (!slotsEl || !outEl) return;

    let pets = ["cat", "dog", "fish"];

    function render() {
      const idx = parseInt(idxIn.value, 10);
      const valid = !Number.isNaN(idx) && idx >= -pets.length && idx < pets.length;
      const resolved = valid ? (idx < 0 ? pets.length + idx : idx) : -1;

      slotsEl.innerHTML = pets.length
        ? pets.map((item, i) => `
          <div class="pf-slot${i === resolved ? " is-selected" : ""}">
            <span class="pf-slot-idx">index ${i}</span>
            <span class="pf-slot-val">"${escHtml(item)}"</span>
            <span class="pf-slot-neg">or ${i - pets.length}</span>
          </div>`).join("")
        : `<span class="pf-term-empty" style="color:var(--pf-ink-muted)">List is empty: []</span>`;

      const lookupLine = valid
        ? `<span class="pf-lab-result">pets[${idx}] → "${escHtml(pets[resolved])}"</span>`
        : `<span class="pf-lab-error">pets[${Number.isNaN(idx) ? "?" : idx}] → IndexError: list index out of range</span>`;
      outEl.innerHTML =
        `pets = ${escHtml(pyRepr(pets))}\n` +
        `len(pets) → <span class="pf-lab-result">${pets.length}</span>\n` +
        lookupLine;
    }

    addBtn.addEventListener("click", () => {
      const val = (addIn.value.trim() || "turtle").replace(/"/g, "");
      if (pets.length >= 7) return;
      pets.push(val);
      addIn.value = "";
      render();
    });
    popBtn.addEventListener("click", () => { if (pets.length) { pets.pop(); render(); } });
    resetBtn.addEventListener("click", () => { pets = ["cat", "dog", "fish"]; idxIn.value = "1"; render(); });
    idxIn.addEventListener("input", render);
    render();
  })();

  /* ── Try-It Lab 6: print() vs return Split Lab ─────────────────── */
  (function initFnLab() {
    const input = document.getElementById("fnLabN");
    const retOut = document.getElementById("fnLabRetOut");
    const prtOut = document.getElementById("fnLabPrtOut");
    if (!input || !retOut || !prtOut) return;

    function render() {
      const n = Number(input.value) || 0;
      const d = n * 2;
      retOut.innerHTML =
        `<span class="k">def</span> <span class="fn">double_ret</span>(<span class="va">x</span>):\n` +
        `    <span class="k">return</span> <span class="va">x</span> * <span class="nm">2</span>\n\n` +
        `<span class="va">result</span> = <span class="fn">double_ret</span>(<span class="nm">${n}</span>) + <span class="nm">1</span>\n` +
        `<span class="fn">print</span>(<span class="va">result</span>)\n` +
        `<span class="pf-lab-result">&gt;&gt; ${d + 1}</span>  <span class="cm"># ${d} handed back, then + 1!</span>`;

      prtOut.innerHTML =
        `<span class="k">def</span> <span class="fn">double_prt</span>(<span class="va">x</span>):\n` +
        `    <span class="fn">print</span>(<span class="va">x</span> * <span class="nm">2</span>)\n\n` +
        `<span class="va">result</span> = <span class="fn">double_prt</span>(<span class="nm">${n}</span>) + <span class="nm">1</span>\n` +
        `<span class="pf-lab-result">&gt;&gt; ${d}</span>  <span class="cm"># shown on screen only</span>\n` +
        `<span class="pf-lab-error">TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'</span>`;
    }
    input.addEventListener("input", render);
    render();
  })();

  /* ── Type Sorter (Station 2) ───────────────────────────────────── */
  (function initTypeSorter() {
    const types = ["str", "int", "float", "bool", "list"];
    const fb = document.getElementById("typeSorterFb");
    const defaultHint = fb ? fb.textContent : "";

    document.querySelectorAll("#typeSorter .pf-sort-item").forEach(item => {
      const answer = item.dataset.answer;
      const why = item.dataset.why || "";
      const choices = item.querySelector(".pf-sort-choices");
      const exId = choices.dataset.exId;
      let wrongCount = 0;

      const btns = types.map(t => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pf-type-btn";
        btn.textContent = t;
        btn.addEventListener("click", () => {
          if (item.dataset.done) return;
          if (t === answer) {
            btn.classList.add("correct");
            btns.forEach(b => { if (b !== btn) b.disabled = true; });
            item.dataset.done = "1";
            item.classList.add("is-done");
            if (fb) {
              fb.className = "pf-fb";
              fb.textContent = `Correct! ${item.querySelector("code").textContent} is ${answer}. ${why}`;
            }
            recordResult(choices, wrongCount === 0 ? "first" : "retry");
          } else {
            wrongCount++;
            btn.classList.add("wrong");
            if (fb) {
              fb.className = "pf-fb err";
              fb.textContent = `${item.querySelector("code").textContent} isn't ${t}. ${t === "bool" ? "Only True/False or comparisons produce a bool." : t === "str" ? "Strings must be wrapped in quotes." : t === "int" ? "Whole numbers only — no quotes or decimals." : t === "float" ? "Floats have a decimal point." : "Lists use square brackets [ ]."}`;
            }
            setTimeout(() => btn.classList.remove("wrong"), 650);
          }
        });
        choices.appendChild(btn);
        return btn;
      });

      // Restore saved state
      if (state[exId]) {
        const correctBtn = btns.find(b => b.textContent === answer);
        if (correctBtn) correctBtn.classList.add("correct");
        btns.forEach(b => { if (b !== correctBtn) b.disabled = true; });
        item.dataset.done = "1";
        item.classList.add("is-done");
      }
    });

    if (fb && !fb.textContent) fb.textContent = defaultHint;
  })();

  /* ── Multiple-Choice Checking ──────────────────────────────────── */
  document.querySelectorAll(".pf-mc[data-exercise]").forEach(mc => {
    const fb = mc.nextElementSibling;
    const hint = fb ? fb.textContent : "";
    let wrongAttempts = 0;

    function lockDone(outcome) {
      const correctBtn = mc.querySelector("[data-correct]");
      if (correctBtn) correctBtn.classList.add("correct");
      mc.querySelectorAll(".pf-choice").forEach(b => { b.disabled = true; });
      mc.dataset.done = "1";
      recordResult(mc, outcome);
      if (fb) {
        fb.classList.remove("neutral", "err");
        fb.textContent = (outcome === "revealed"
          ? `Answer shown: "${correctBtn.textContent.replace(/\n/g, " / ")}" — `
          : outcome === "first" ? "★ First try! " : "Got it! ") + hint;
      }
    }

    // Restore saved state
    if (state[mc.dataset.exId]) {
      const saved = state[mc.dataset.exId];
      mc.dataset.outcome = saved;
      lockDone(saved);
    }

    mc.querySelectorAll(".pf-choice").forEach(btn => {
      btn.addEventListener("click", () => {
        if (mc.dataset.done) return;
        if (btn.hasAttribute("data-correct")) {
          lockDone(wrongAttempts === 0 ? "first" : "retry");
        } else {
          wrongAttempts++;
          btn.classList.add("wrong");
          if (wrongAttempts >= 2) {
            lockDone("revealed");
          } else if (fb) {
            fb.textContent = btn.dataset.wrong || "Not quite — try one more option.";
            fb.classList.remove("neutral");
            fb.classList.add("err");
            setTimeout(() => btn.classList.remove("wrong"), 650);
          }
        }
      });
    });
  });

  /* ── Smart Fill-in-the-Blank Checking ──────────────────────────── */
  function normalizeOutsideQuotes(s) {
    // Strip spaces around +, (, ), commas outside string literals, keep spaces inside quotes!
    const parts = s.trim().match(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^"']+/g) || [];
    return parts.map(p => {
      if ((p.startsWith('"') && p.endsWith('"')) || (p.startsWith("'") && p.endsWith("'"))) {
        return p;
      }
      return p.replace(/\s*\+\s*/g, "+").replace(/\s+/g, " ");
    }).join("").trim();
  }

  document.querySelectorAll("[data-exercise][data-type='fill']").forEach(row => {
    const input = row.querySelector("[data-fill]");
    const checkBtn = row.querySelector("[data-check]");
    const fb = row.nextElementSibling;
    const hint = fb ? fb.textContent : "";
    const isMulti = row.dataset.multiline === "true";
    const diffEl = row.parentElement.querySelector(`[data-diff-for="${row.dataset.exId}"]`);
    const rawAnswers = row.dataset.answer.split("|");
    let wrongAttempts = 0;

    function finish(outcome, valueToShow) {
      row.dataset.done = "1";
      if (valueToShow !== undefined) input.value = valueToShow;
      input.classList.remove("is-err");
      input.classList.add("is-ok");
      input.disabled = true;
      checkBtn.disabled = true;
      recordResult(row, outcome);
      if (fb) {
        fb.classList.remove("neutral", "err");
        fb.textContent = (outcome === "revealed"
          ? `Answer shown: ${rawAnswers[0].replace(/\n/g, " / ")} — `
          : outcome === "first" ? "★ First try! " : "Got it! ") + hint;
      }
    }

    // Restore saved state
    if (state[row.dataset.exId]) {
      finish(state[row.dataset.exId], rawAnswers[0]);
    }

    function attempt() {
      if (row.dataset.done) return;
      const val = input.value;
      if (!val.trim()) {
        if (fb) { fb.className = "pf-fb err"; fb.textContent = "Type your answer first, then click Check."; }
        return;
      }

      if (isMulti) {
        const expectedLines = rawAnswers[0].split("\n").map(l => l.trim()).filter(Boolean);
        const userLines = val.split("\n").map(l => l.trim().replace(/\s+/g, " ")).filter(Boolean);
        const allMatch = userLines.length === expectedLines.length &&
          expectedLines.every((exp, i) => userLines[i].toLowerCase() === exp.toLowerCase());

        if (diffEl) {
          diffEl.innerHTML = expectedLines.map((exp, i) => {
            const got = userLines[i];
            const ok = got && got.toLowerCase() === exp.toLowerCase();
            return `<div class="pf-diff-line ${ok ? "is-ok" : "is-err"}">Line ${i + 1}: ${
              ok
                ? `✓ ${escHtml(got)}`
                : got
                  ? `got "${escHtml(got)}" (check the value or spelling)`
                  : `(missing — expected another print() line)`
            }</div>`;
          }).join("");
        }

        if (allMatch) {
          finish(wrongAttempts === 0 ? "first" : "retry");
        } else {
          wrongAttempts++;
          input.classList.add("is-err");
          if (wrongAttempts >= 2) {
            finish("revealed", rawAnswers[0]);
          } else if (fb) {
            fb.className = "pf-fb err";
            fb.textContent = "Close! Check the line-by-line feedback below and try once more.";
          }
        }
        return;
      }

      const normVal = normalizeOutsideQuotes(val);
      const caseSensitive = row.dataset.caseSensitive === "true";
      const matched = rawAnswers.some(ans => {
        const normAns = normalizeOutsideQuotes(ans);
        return caseSensitive ? normVal === normAns : normVal.toLowerCase() === normAns.toLowerCase();
      });

      if (matched) {
        finish(wrongAttempts === 0 ? "first" : "retry");
      } else {
        wrongAttempts++;
        input.classList.add("is-err");
        // Helpful targeted diagnostic for common near-misses
        let tip = "Not quite yet — check spelling, quotes, and symbols, then try again.";
        if (row.dataset.nearMiss === "hi-space" && /"Hi,"|'Hi,'/i.test(val)) {
          tip = 'Almost! Notice the space after the comma in "Hi, Nova!" — try "Hi, " (with a space).';
        } else if (rawAnswers[0] === "==" && val.trim() === "=") {
          tip = "A single = assigns a variable. Use == to compare two values!";
        }
        if (wrongAttempts >= 2) {
          finish("revealed", rawAnswers[0]);
        } else if (fb) {
          fb.className = "pf-fb err";
          fb.textContent = tip;
        }
      }
    }

    checkBtn.addEventListener("click", attempt);
    input.addEventListener("keydown", e => {
      if (e.key === "Enter" && input.tagName !== "TEXTAREA") {
        e.preventDefault();
        attempt();
      }
    });
  });

  /* ── Parsons Code-Ordering Challenge ───────────────────────────── */
  document.querySelectorAll("[data-parsons]").forEach(container => {
    const checkBtn = container.parentElement.querySelector("[data-parsons-check]");
    const fb = container.parentElement.querySelector("[data-parsons-fb]");
    const exId = container.dataset.exId;
    const items = JSON.parse(container.dataset.parsons);
    let order = items.map((_, i) => i);
    let wrongAttempts = 0;

    function isSolved() {
      return order.every((itemIdx, pos) => items[itemIdx].order === pos);
    }

    function render(showFeedback) {
      const done = Boolean(container.dataset.done);
      container.innerHTML = order.map((itemIdx, pos) => {
        const it = items[itemIdx];
        const rowCls = showFeedback
          ? (it.order === pos ? " is-ok" : " is-err")
          : "";
        return `<div class="pf-parsons-row${rowCls}">
          <span class="pf-parsons-code">${escHtml(it.code)}</span>
          <span class="pf-parsons-btns">
            <button type="button" class="pf-order-btn" data-mv="-1" data-pos="${pos}" aria-label="Move line up" ${done || pos === 0 ? "disabled" : ""}>▲</button>
            <button type="button" class="pf-order-btn" data-mv="1" data-pos="${pos}" aria-label="Move line down" ${done || pos === order.length - 1 ? "disabled" : ""}>▼</button>
          </span>
        </div>`;
      }).join("");

      container.querySelectorAll("[data-mv]").forEach(btn => {
        btn.addEventListener("click", () => {
          const p = Number(btn.dataset.pos);
          const d = Number(btn.dataset.mv);
          const next = p + d;
          if (next < 0 || next >= order.length) return;
          [order[p], order[next]] = [order[next], order[p]];
          render(false);
        });
      });
    }

    function finish(outcome) {
      order = items.map((_, i) => i).sort((a, b) => items[a].order - items[b].order);
      container.dataset.done = "1";
      if (checkBtn) checkBtn.disabled = true;
      recordResult(container, outcome);
      render(true);
      if (fb) {
        fb.classList.remove("neutral", "err");
        fb.textContent = outcome === "revealed"
          ? "Order shown: setup → input check → update position → boundary check → draw!"
          : (outcome === "first" ? "★ First try! " : "Got it! ") +
            "That exact Setup → Input → Update → Render pattern powers Pygame: The Game Loop.";
      }
    }

    if (state[exId]) {
      finish(state[exId]);
    } else {
      render(false);
    }

    if (checkBtn) {
      checkBtn.addEventListener("click", () => {
        if (container.dataset.done) return;
        if (isSolved()) {
          finish(wrongAttempts === 0 ? "first" : "retry");
        } else {
          wrongAttempts++;
          render(true);
          if (wrongAttempts >= 2) {
            finish("revealed");
          } else if (fb) {
            fb.className = "pf-fb err";
            fb.textContent = "Green lines are in the right spot; red lines need to move! Hint: create variables first, update position, check the edge, then draw.";
          }
        }
      });
    }
  });

  // Unlock tracers whose gated exercise was already completed in a prior session
  allExercises.forEach(el => {
    if (state[el.dataset.exId]) {
      document.querySelectorAll(`[data-tracer-gate="${el.dataset.exId}"]`).forEach(w => {
        w.dataset.locked = "false";
        const gate = w.querySelector(".pf-predict-gate");
        if (gate) gate.hidden = true;
      });
    }
  });

  updateProgressUI();
})();
