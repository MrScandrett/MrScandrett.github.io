/* Interactive Lab & Practice logic for Lavoisier and the Conservation of Mass */
(function () {
  "use strict";

  const REACTIONS = {
    iron: {
      id: "iron",
      label: "Steel wool (iron) heated in air",
      equation: "4 Fe (s) + 3 O₂ (g) → 2 Fe₂O₃ (s)",
      shortEq: "Iron + Oxygen → Iron oxide (rust)",
      kind: "gain", // gas enters in open system
      solidBefore: 55.9,
      gasReactant: 24.0,
      solidAfter: 79.9,
      gasEscaped: 0,
      solidBeforeLabel: "55.9 g Fe (steel wool)",
      gasBeforeLabel: "24.0 g O₂ (gas)",
      solidAfterLabel: "79.9 g Fe₂O₃ (rust)",
      gasAfterLabel: "0.0 g gas left",
      solidColorBefore: "#475569",
      solidColorAfter: "#b45309",
      gasColor: "#0284c7",
      atoms: [
        { el: "Fe", before: 4, after: 4 },
        { el: "O", before: 6, after: 6 },
      ],
      gasName: "O₂",
      noteSealed:
        "All 24.0 g of oxygen was already sealed inside the flask. When it bonds to the iron, atoms rearrange into rust, so the balance reading does not budge.",
      noteOpen:
        "The open pan starts holding only the steel wool (55.9 g). During heating, 24.0 g of O₂ from the room air bonds to the iron, making the pan heavier (+24.0 g). Nothing was created from nowhere.",
    },
    magnesium: {
      id: "magnesium",
      label: "Magnesium heated in air",
      equation: "2 Mg (s) + O₂ (g) → 2 MgO (s)",
      shortEq: "Magnesium + Oxygen → Magnesium oxide",
      kind: "gain",
      solidBefore: 24.3,
      gasReactant: 16.0,
      solidAfter: 40.3,
      gasEscaped: 0,
      solidBeforeLabel: "24.3 g Mg (ribbon)",
      gasBeforeLabel: "16.0 g O₂ (gas)",
      solidAfterLabel: "40.3 g MgO (white ash)",
      gasAfterLabel: "0.0 g gas left",
      solidColorBefore: "#94a3b8",
      solidColorAfter: "#e2e8f0",
      gasColor: "#0284c7",
      atoms: [
        { el: "Mg", before: 2, after: 2 },
        { el: "O", before: 2, after: 2 },
      ],
      gasName: "O₂",
      noteSealed:
        "In a sealed flask (just like Lavoisier's heated tin and mercury retorts), the 16.0 g of oxygen is already on the pan before lighting. Total mass stays 40.3 g.",
      noteOpen:
        "Wait—white ash weighs MORE than the shiny ribbon! That baffled phlogiston theorists. The extra 16.0 g came from oxygen gas in the room combining with magnesium.",
    },
    carbon: {
      id: "carbon",
      label: "Carbon (charcoal) burning",
      equation: "C (s) + O₂ (g) → CO₂ (g)",
      shortEq: "Carbon + Oxygen → Carbon dioxide",
      kind: "loss", // gas leaves in open system
      solidBefore: 12.0,
      gasReactant: 32.0,
      solidAfter: 0.0,
      gasEscaped: 44.0,
      solidBeforeLabel: "12.0 g C (charcoal)",
      gasBeforeLabel: "32.0 g O₂ (gas)",
      solidAfterLabel: "0.0 g solid left",
      gasAfterLabel: "44.0 g CO₂ (gas)",
      solidColorBefore: "#1e293b",
      solidColorAfter: "#64748b",
      gasColor: "#ea580c",
      atoms: [
        { el: "C", before: 1, after: 1 },
        { el: "O", before: 2, after: 2 },
      ],
      gasName: "CO₂",
      noteSealed:
        "The charcoal disappears, yet the scale stays pinned at 44.0 g! All 12.0 g of carbon and 32.0 g of oxygen are still trapped inside the flask as colorless CO₂ gas.",
      noteOpen:
        "On an open pan, the charcoal seems to vanish into nothing (12.0 g → 0.0 g). Actually, it combined with 32.0 g of room oxygen to form 44.0 g of invisible CO₂ gas that drifted away.",
    },
    bakingsoda: {
      id: "bakingsoda",
      label: "Baking soda + vinegar",
      equation: "NaHCO₃ + CH₃COOH → NaCH₃COO + H₂O + CO₂ (g)",
      shortEq: "Baking soda + Vinegar → Solution + CO₂ gas",
      kind: "loss",
      solidBefore: 68.4,
      gasReactant: 0.0,
      solidAfter: 64.0,
      gasEscaped: 4.4,
      solidBeforeLabel: "8.4 g baking soda + 60.0 g vinegar",
      gasBeforeLabel: "0.0 g room gas needed",
      solidAfterLabel: "64.0 g solution left",
      gasAfterLabel: "4.4 g CO₂ (gas)",
      solidColorBefore: "#f1f5f9",
      solidColorAfter: "#cbd5e1",
      gasColor: "#ea580c",
      atoms: [
        { el: "Na", before: 1, after: 1 },
        { el: "C", before: 3, after: 3 },
        { el: "H", before: 5, after: 5 },
        { el: "O", before: 5, after: 5 },
      ],
      gasName: "CO₂",
      isLiquid: true,
      noteSealed:
        "The fizzing bubbles CO₂ out of the liquid, but the stopper traps every gram inside the flask. Before: 68.4 g. After: 68.4 g.",
      noteOpen:
        "No oxygen from the air is needed here—the gas comes from inside the baking soda. In an open beaker, 4.4 g of CO₂ escapes into the room, so the scale drops from 68.4 g to 64.0 g.",
    },
  };

  // --- Opening prediction tracker ---
  const heroPredictBtns = document.querySelectorAll("[data-hero-predict]");
  const heroPredictStatus = document.getElementById("hero-predict-status");
  const reflectionPrediction = document.getElementById("reflection-prediction");
  let savedPrediction = null;

  const PREDICTION_LABELS = {
    "up-same": "Open dish goes UP · Sealed flask stays the SAME",
    "down-same": "Open dish goes DOWN · Sealed flask stays the SAME",
    "same-same": "Both stay the SAME",
    "down-down": "Both go DOWN",
  };

  heroPredictBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.dataset.heroPredict;
      savedPrediction = choice;
      heroPredictBtns.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn))
      );
      if (heroPredictStatus) {
        heroPredictStatus.textContent =
          "Prediction saved: “" +
          PREDICTION_LABELS[choice] +
          ".” Now test steel wool in the Balance Lab below to check your thinking!";
      }
      if (reflectionPrediction) {
        reflectionPrediction.innerHTML =
          "<strong>Your opening prediction:</strong> " +
          PREDICTION_LABELS[choice] +
          (choice === "up-same"
            ? " — Spot on! Oxygen entered from the room in the open dish, while the sealed flask trapped every atom."
            : " — Compare that with your lab data: when iron rusts in an open dish it <em>gains</em> mass by bonding with O₂ from air, while the sealed flask stays <em>constant</em>.");
      }
    });
  });

  // --- Interactive Balance Lab ---
  const rxSelect = document.getElementById("rx-select");
  const modeBtns = document.querySelectorAll("[data-sys-mode]");
  const runBtn = document.getElementById("lab-run");
  const resetBtn = document.getElementById("lab-reset");
  const noiseToggle = document.getElementById("lab-noise");
  const labStatus = document.getElementById("lab-status");
  const labEq = document.getElementById("lab-equation");
  const labNote = document.getElementById("lab-note");
  const labAtoms = document.getElementById("lab-atoms");
  const outBefore = document.getElementById("out-before");
  const outAfter = document.getElementById("out-after");
  const outDelta = document.getElementById("out-delta");
  const outTotal = document.getElementById("out-total");

  const svgBeam = document.getElementById("balance-beam");
  const svgLeftPan = document.getElementById("left-pan-group");
  const svgRightPan = document.getElementById("right-pan-group");
  const svgStopper = document.getElementById("vessel-stopper");
  const svgLiquid = document.getElementById("vessel-liquid");
  const svgSolid = document.getElementById("vessel-solid");
  const svgGasLayer = document.getElementById("vessel-gas-layer");
  const svgArrowLayer = document.getElementById("vessel-arrow-layer");
  const svgGasBadge = document.getElementById("lab-gas-badge");
  const svgGasBadgeText = document.getElementById("lab-gas-badge-text");
  const svgLeftLabel = document.getElementById("left-pan-readout");
  const svgRightLabel = document.getElementById("right-pan-readout");
  const svgVesselCaption = document.getElementById("vessel-caption");

  const state = {
    rxId: "iron",
    mode: "sealed", // "sealed" | "open"
    reacted: false,
    progress: 0, // 0..1
    noise: false,
    noiseBefore: 0,
    noiseAfter: 0,
    animId: null,
  };

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function fmt(n) {
    return n.toFixed(1) + " g";
  }

  function fmtDelta(d) {
    const rounded = Math.round(d * 10) / 10;
    if (Math.abs(rounded) < 0.05) return "0.0 g";
    return (rounded > 0 ? "+" : "−") + Math.abs(rounded).toFixed(1) + " g";
  }

  function randNoise() {
    if (!state.noise) return 0;
    return (Math.floor(Math.random() * 5) - 2) * 0.1; // -0.2 .. +0.2 g
  }

  function computeMasses(rx, mode, p) {
    const totalSystem = rx.solidBefore + rx.gasReactant;
    let startPan, endPan;
    if (mode === "sealed") {
      startPan = totalSystem;
      endPan = totalSystem;
    } else {
      startPan = rx.solidBefore;
      endPan = rx.solidAfter;
    }
    const trueStart = startPan;
    const trueCurrent = startPan + (endPan - startPan) * p;
    const displayedStart = Math.max(0, trueStart + state.noiseBefore);
    const displayedCurrent = Math.max(
      0,
      trueCurrent + (p > 0.02 ? state.noiseAfter * p : state.noiseBefore)
    );
    return {
      totalSystem,
      startPan: displayedStart,
      endPan: Math.max(0, endPan + state.noiseAfter),
      currentPan: displayedCurrent,
      delta: displayedCurrent - displayedStart,
      trueDelta: endPan - startPan,
    };
  }

  function setBeamGeometry(angleDeg) {
    const clamped = Math.max(-10, Math.min(10, angleDeg));
    const rad = (clamped * Math.PI) / 180;
    const cx = 320;
    const cy = 92;
    const arm = 152;
    const lx = cx - arm * Math.cos(rad);
    const ly = cy - arm * Math.sin(rad);
    const rx = cx + arm * Math.cos(rad);
    const ry = cy + arm * Math.sin(rad);
    svgBeam.setAttribute("transform", `rotate(${clamped.toFixed(2)} ${cx} ${cy})`);
    svgLeftPan.setAttribute("transform", `translate(${lx.toFixed(1)} ${ly.toFixed(1)})`);
    svgRightPan.setAttribute("transform", `translate(${rx.toFixed(1)} ${ry.toFixed(1)})`);
  }

  function interpolateHex(a, b, t) {
    const pa = parseInt(a.slice(1), 16);
    const pb = parseInt(b.slice(1), 16);
    const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * t);
    const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * t);
    const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * t);
    return `rgb(${r},${g},${bl})`;
  }

  function renderParticles(rx, mode, p) {
    // Stopper visibility
    svgStopper.style.display = mode === "sealed" ? "" : "none";
    svgVesselCaption.textContent = mode === "sealed" ? "Sealed flask" : "Open dish";

    // Liquid vs dry solid rendering
    if (rx.isLiquid) {
      svgLiquid.style.display = "";
      svgSolid.setAttribute("opacity", (1 - p * 0.85).toFixed(2));
      svgSolid.setAttribute("fill", "#ffffff");
      svgSolid.setAttribute("stroke", "#94a3b8");
      svgSolid.setAttribute("d", "M-22 104 Q0 96 22 104 L18 110 L-18 110 Z");
    } else {
      svgLiquid.style.display = "none";
      const color = interpolateHex(rx.solidColorBefore, rx.solidColorAfter, p);
      svgSolid.setAttribute("fill", color);
      svgSolid.setAttribute("stroke", "#334155");
      if (rx.id === "carbon") {
        // Carbon shrinks as it burns into CO2 gas
        const s = Math.max(0.08, 1 - p * 0.92);
        svgSolid.setAttribute("opacity", (1 - p * 0.9).toFixed(2));
        svgSolid.setAttribute(
          "d",
          `M${(-22 * s).toFixed(1)} 109 Q0 ${(92 + 17 * (1 - s)).toFixed(1)} ${(22 * s).toFixed(1)} 109 Z`
        );
      } else {
        // Iron & Mg grow slightly as oxygen bonds to the solid
        const h = 92 - p * 7;
        svgSolid.setAttribute("opacity", "1");
        svgSolid.setAttribute("d", `M-24 109 Q-12 ${h.toFixed(1)} 0 ${(h + 2).toFixed(1)} Q14 ${(h - 2).toFixed(1)} 24 109 Z`);
      }
    }

    // Gas particles
    const gasDots = [];
    const arrowEls = [];
    if (svgGasBadge) svgGasBadge.style.display = "none";
    const seeds = [
      [-18, 66],
      [14, 62],
      [-4, 52],
      [20, 78],
      [-20, 82],
      [6, 74],
    ];

    if (rx.kind === "gain") {
      if (mode === "sealed") {
        // O2 molecules inside sealed flask decrease as they bond into the solid
        const visibleCount = Math.max(0, Math.round(6 * (1 - p)));
        for (let i = 0; i < visibleCount; i++) {
          const [bx, by] = seeds[i];
          const dy = by + p * 22;
          gasDots.push(
            `<circle cx="${bx}" cy="${dy.toFixed(1)}" r="4.5" fill="${rx.gasColor}" opacity="0.88"/>`
          );
        }
      } else if (p > 0.05) {
        // Open dish: O2 enters downward from room air
        const count = p < 1 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const x = -22 + i * 15;
          const y = 18 + ((p * 60 + i * 16) % 52);
          gasDots.push(
            `<circle cx="${x}" cy="${y.toFixed(1)}" r="4" fill="${rx.gasColor}" opacity="${p < 1 ? "0.9" : "0.45"}"/>`
          );
        }
        arrowEls.push(
          `<path d="M-12 6 v24 m-5 -6 l5 6 l5 -6" fill="none" stroke="${rx.gasColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
          `<path d="M12 6 v24 m-5 -6 l5 6 l5 -6" fill="none" stroke="${rx.gasColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
        );
        if (svgGasBadge && svgGasBadgeText) {
          svgGasBadge.style.display = "";
          svgGasBadgeText.setAttribute("fill", "#0369a1");
          svgGasBadgeText.textContent = `O₂ enters (+${rx.gasReactant.toFixed(1)} g)`;
        }
      }
    } else {
      // kind === "loss" (CO2 produced)
      if (mode === "sealed") {
        // CO2 builds up inside the sealed flask
        const visibleCount = rx.id === "carbon" ? 6 : Math.round(p * 6);
        for (let i = 0; i < visibleCount; i++) {
          const [bx, by] = seeds[i];
          const color =
            rx.id === "carbon"
              ? interpolateHex("#0284c7", "#ea580c", p)
              : "#ea580c";
          gasDots.push(
            `<circle cx="${bx}" cy="${by}" r="4.5" fill="${color}" opacity="0.9"/>`
          );
        }
      } else if (p > 0.05) {
        // Open dish: CO2 rises out into room air
        for (let i = 0; i < 4; i++) {
          const x = -21 + i * 14;
          const y = 78 - ((p * 68 + i * 15) % 62);
          gasDots.push(
            `<circle cx="${x}" cy="${y.toFixed(1)}" r="4.2" fill="#ea580c" opacity="${p < 1 ? "0.9" : "0.45"}"/>`
          );
        }
        arrowEls.push(
          `<path d="M-12 32 v-24 m-5 6 l5 -6 l5 6" fill="none" stroke="#ea580c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
          `<path d="M12 32 v-24 m-5 6 l5 -6 l5 6" fill="none" stroke="#ea580c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`
        );
        if (svgGasBadge && svgGasBadgeText) {
          svgGasBadge.style.display = "";
          svgGasBadgeText.setAttribute("fill", "#c2410c");
          svgGasBadgeText.textContent = `${rx.gasName} escapes (−${rx.gasEscaped.toFixed(1)} g)`;
        }
      }
    }

    svgGasLayer.innerHTML = gasDots.join("");
    svgArrowLayer.innerHTML = arrowEls.join("");
  }

  function renderLab() {
    const rx = REACTIONS[state.rxId];
    const m = computeMasses(rx, state.mode, state.progress);

    // Angle: positive delta (left heavier) tips left down => negative deg
    const angle = state.mode === "sealed" && !state.noise ? 0 : -Math.max(-10, Math.min(10, m.delta * 0.45));
    setBeamGeometry(angle);
    renderParticles(rx, state.mode, state.progress);

    svgLeftLabel.textContent = fmt(m.currentPan);
    svgRightLabel.textContent = fmt(m.startPan);

    labEq.innerHTML = `<strong>${rx.equation}</strong> <span class="lab-eq-sub">(${rx.shortEq})</span>`;

    outBefore.textContent = fmt(m.startPan);
    outAfter.textContent = state.progress > 0.01 ? fmt(m.currentPan) : "—";
    outDelta.textContent = state.progress > 0.01 ? fmtDelta(m.delta) : "—";
    outTotal.textContent = fmt(m.totalSystem) + " → " + fmt(m.totalSystem);

    // Highlight delta tone
    outDelta.className = "readout-val";
    if (state.progress > 0.01) {
      if (Math.abs(m.trueDelta) < 0.05) outDelta.classList.add("val-same");
      else if (m.trueDelta > 0) outDelta.classList.add("val-gain");
      else outDelta.classList.add("val-loss");
    }

    // Atom tally strip
    labAtoms.innerHTML = rx.atoms
      .map(
        (a) =>
          `<span class="atom-pill"><strong>${a.el}:</strong> ${a.before} → ${a.after}</span>`
      )
      .join("");

    // Dynamic explanation
    if (state.progress < 0.05) {
      labNote.innerHTML =
        `<strong>Ready:</strong> The counterweight on the right matches the starting pan reading (<strong>${fmt(m.startPan)}</strong>). ` +
        `Click <strong>Run reaction</strong> to see what happens to the balance in a <em>${state.mode === "sealed" ? "sealed flask" : "open dish"}</em>.`;
    } else {
      const baseNote = state.mode === "sealed" ? rx.noteSealed : rx.noteOpen;
      const noiseNote =
        state.noise && Math.abs(state.noiseAfter - state.noiseBefore) > 0.01
          ? ` <em>(Simulated ±0.2 g balance noise makes the reading shift by ${fmtDelta(state.noiseAfter - state.noiseBefore)}—that is measurement uncertainty, not lost matter.)</em>`
          : "";
      labNote.innerHTML = `<strong>What happened:</strong> ${baseNote}${noiseNote}`;
    }

    runBtn.disabled = state.reacted;
    runBtn.textContent = state.reacted ? "Reaction complete" : "Run reaction";
  }

  function stopAnim() {
    if (state.animId !== null) {
      cancelAnimationFrame(state.animId);
      state.animId = null;
    }
  }

  function resetLab() {
    stopAnim();
    state.reacted = false;
    state.progress = 0;
    state.noiseBefore = randNoise();
    state.noiseAfter = state.noiseBefore;
    renderLab();
    labStatus.textContent = "Balance reset. Ready to run the reaction.";
  }

  function runLab() {
    if (state.reacted) return;
    stopAnim();
    state.reacted = true;
    state.noiseAfter = randNoise();

    const rx = REACTIONS[state.rxId];
    if (prefersReducedMotion) {
      state.progress = 1;
      renderLab();
      const m = computeMasses(rx, state.mode, 1);
      labStatus.textContent = `Reaction complete (${state.mode}). Scale reading went from ${fmt(m.startPan)} to ${fmt(m.currentPan)} (${fmtDelta(m.delta)}). Total matter stayed ${fmt(m.totalSystem)}.`;
      return;
    }

    const startTime = performance.now();
    const duration = 1200;
    function step(now) {
      const t = Math.min(1, (now - startTime) / duration);
      // ease-out cubic
      state.progress = 1 - Math.pow(1 - t, 3);
      renderLab();
      if (t < 1) {
        state.animId = requestAnimationFrame(step);
      } else {
        state.animId = null;
        const m = computeMasses(rx, state.mode, 1);
        labStatus.textContent = `Reaction complete (${state.mode}). Scale reading went from ${fmt(m.startPan)} to ${fmt(m.currentPan)} (${fmtDelta(m.delta)}). Total matter stayed ${fmt(m.totalSystem)}.`;
      }
    }
    state.animId = requestAnimationFrame(step);
  }

  rxSelect.addEventListener("change", () => {
    state.rxId = rxSelect.value;
    resetLab();
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.sysMode;
      modeBtns.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn))
      );
      resetLab();
    });
  });

  noiseToggle.addEventListener("change", () => {
    state.noise = noiseToggle.checked;
    state.noiseBefore = randNoise();
    state.noiseAfter = state.reacted ? randNoise() : state.noiseBefore;
    renderLab();
  });

  runBtn.addEventListener("click", runLab);
  resetBtn.addEventListener("click", resetLab);

  renderLab();

  // --- Tiered Quantitative Mass Problems ---
  function parseMass(raw) {
    const cleaned = String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/,/g, "")
      .replace(/\s*g(rams?)?\.?$/, "");
    if (!cleaned) return NaN;
    return Number(cleaned);
  }

  const PROBLEMS = {
    1: {
      answer: 44.0,
      ok: "Correct! In a sealed vessel, 12.0 g + 32.0 g = 44.0 g of CO₂. The atoms rearrange; no mass leaves.",
      hint(val) {
        if (Math.abs(val - 20) < 0.2)
          return "You subtracted 32.0 − 12.0. In a sealed vessel, BOTH reactants stay inside, so add their masses.";
        return "Add the masses of both reactants trapped inside the sealed vessel: 12.0 g + 32.0 g.";
      },
      revealSvg() {
        const t = document.getElementById("p1-product-mass");
        if (t) t.textContent = "44.0 g";
        const box = document.getElementById("p1-product-box");
        if (box) box.setAttribute("stroke", "#166534");
      },
    },
    2: {
      answer: 16.0,
      ok: "Correct! 40.3 g MgO − 24.3 g Mg = 16.0 g of oxygen gas combined with the magnesium.",
      hint(val) {
        if (Math.abs(val - 64.6) < 0.2)
          return "Careful: 40.3 g is already the TOTAL product mass. Subtract the starting 24.3 g of magnesium to find the oxygen.";
        return "Total product mass (40.3 g) equals magnesium (24.3 g) plus oxygen. Subtract 24.3 from 40.3.";
      },
    },
    3: {
      answer: 4.4,
      ok: "Correct! 8.4 g + 60.0 g = 68.4 g started in the beaker. Only 64.0 g remained, so 68.4 − 64.0 = 4.4 g of CO₂ escaped.",
      hint(val) {
        if (Math.abs(val - 68.4) < 0.2)
          return "68.4 g is the starting total. Subtract the 64.0 g left in the beaker to find the mass of the escaped gas.";
        if (Math.abs(val - 55.6) < 0.2)
          return "Add the baking soda and vinegar first (8.4 + 60.0 = 68.4 g), then subtract the 64.0 g remaining.";
        return "Step 1: Find starting total (8.4 + 60.0). Step 2: Subtract the mass left in the open beaker (64.0).";
      },
    },
  };

  Object.keys(PROBLEMS).forEach((key) => {
    const cfg = PROBLEMS[key];
    const input = document.getElementById(`prob-${key}-input`);
    const btn = document.getElementById(`prob-${key}-check`);
    const out = document.getElementById(`prob-${key}-feedback`);
    if (!input || !btn || !out) return;

    function check() {
      const val = parseMass(input.value);
      if (Number.isNaN(val)) {
        out.textContent = "Enter a number in grams first (for example, 12.5).";
        out.classList.remove("is-correct");
        out.classList.add("is-wrong");
        return;
      }
      if (Math.abs(val - cfg.answer) <= 0.11) {
        out.textContent = cfg.ok;
        out.classList.remove("is-wrong");
        out.classList.add("is-correct");
        if (cfg.revealSvg) cfg.revealSvg();
      } else {
        out.textContent = cfg.hint(val);
        out.classList.remove("is-correct");
        out.classList.add("is-wrong");
      }
    }

    btn.addEventListener("click", check);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        check();
      }
    });
  });

  // --- Diagnostic Quiz with Live Score ---
  const quizContainer = document.querySelector("[data-lavoisier-quiz]");
  const quizScoreEl = document.getElementById("quiz-score");
  const quizResults = {};
  const totalQuestions = quizContainer
    ? quizContainer.querySelectorAll("fieldset[data-qid]").length
    : 0;

  if (quizContainer) {
    quizContainer.querySelectorAll("fieldset[data-qid]").forEach((fs) => {
      const qid = fs.dataset.qid;
      const fb = fs.querySelector(".q-feedback");
      fs.querySelectorAll("button[data-answer]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ok = btn.dataset.answer === "yes";
          fs.querySelectorAll("button[data-answer]").forEach((b) =>
            b.setAttribute("aria-pressed", String(b === btn))
          );
          if (!(qid in quizResults)) {
            quizResults[qid] = ok;
          } else if (ok) {
            quizResults[qid] = true;
          }
          if (fb) {
            fb.textContent = (ok ? "Correct. " : "Not quite. ") + (btn.dataset.msg || "");
            fb.classList.toggle("is-correct", ok);
            fb.classList.toggle("is-wrong", !ok);
          }
          const answered = Object.keys(quizResults).length;
          const correct = Object.values(quizResults).filter(Boolean).length;
          if (quizScoreEl) {
            quizScoreEl.textContent = `Score: ${correct} / ${totalQuestions} (${answered} answered)`;
          }
        });
      });
    });
  }
})();
