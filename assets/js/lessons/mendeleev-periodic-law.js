/* Interactive Labs, Practice & Quiz logic for Mendeleev and the Periodic Law */
(function () {
  "use strict";

  // --- 0. Opening prediction tracker ---
  const heroPredictBtns = document.querySelectorAll("[data-hero-predict]");
  const heroPredictStatus = document.getElementById("hero-predict-status");
  const reflectionPrediction = document.getElementById("reflection-prediction");

  const PREDICTION_LABELS = {
    swapped: "Swapped Te and I so chemical families lined up",
    forced: "Forced iodine into the oxygen column",
    deleted: "Deleted iodine as an experimental error",
    merged: "Put both elements into the same box",
  };

  heroPredictBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const choice = btn.dataset.heroPredict;
      heroPredictBtns.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === btn))
      );
      if (heroPredictStatus) {
        heroPredictStatus.textContent =
          "Prediction saved: “" +
          PREDICTION_LABELS[choice] +
          ".” Test the Te/I pair in Lab Tab 2 (Weight vs. Atomic Number) to check what Mendeleev did—and what Moseley discovered 44 years later!";
      }
      if (reflectionPrediction) {
        reflectionPrediction.innerHTML =
          "<strong>Your opening prediction:</strong> " +
          PREDICTION_LABELS[choice] +
          (choice === "swapped"
            ? " — Right on! Mendeleev trusted repeating chemical properties over raw atomic weight and placed Te before I. In 1913, Moseley's X-ray spectra proved why: Te has 52 protons and I has 53."
            : " — Compare that with the evidence: Mendeleev trusted chemical family behavior and <em>swapped</em> Te and I (assuming the atomic weight was off). Moseley later showed atomic number (Z = 52 vs. 53) naturally puts them in the right order.");
      }
    });
  });

  // --- 1. Lab Tabs ---
  const tabBtns = document.querySelectorAll("[data-lab-tab]");
  const tabPanels = document.querySelectorAll("[data-lab-panel]");

  function activateTab(tabId) {
    tabBtns.forEach((btn) => {
      const active = btn.dataset.labTab === tabId;
      btn.setAttribute("aria-selected", String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    tabPanels.forEach((panel) => {
      panel.hidden = panel.dataset.labPanel !== tabId;
    });
  }

  tabBtns.forEach((btn, idx) => {
    btn.addEventListener("click", () => activateTab(btn.dataset.labTab));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const dir = e.key === "ArrowRight" ? 1 : -1;
        const next = tabBtns[(idx + dir + tabBtns.length) % tabBtns.length];
        next.focus();
        activateTab(next.dataset.labTab);
      }
    });
  });

  // --- 2. Tab A: Eka-Element Gap Predictor ---
  const GAPS = {
    ekaAl: {
      id: "ekaAl",
      title: "Eka-aluminium → Gallium (Ga, discovered 1875)",
      shortName: "Eka-aluminium (?)",
      discovered: "Gallium (Ga, 1875 · Lecoq de Boisbaudran)",
      grid: {
        top: { sym: "Al", name: "Aluminium", mass: "27.0", prop: "d = 2.7 g/cm³ · Al₂O₃" },
        left: { sym: "Zn", name: "Zinc", mass: "65.4", prop: "d = 7.1 g/cm³ · ZnO" },
        center: { sym: "?", name: "Eka-Al", mass: "?", prop: "Predict below!" },
        right: { sym: "Ge*", name: "(Eka-Si)", mass: "~72", prop: "also unknown in 1871" },
        bottom: { sym: "In", name: "Indium", mass: "114.8", prop: "d = 7.3 g/cm³ · In₂O₃" },
      },
      clue:
        "Use the vertical average of Al (27.0) and In (114.8), plus the horizontal neighbor Zn (65.4). Note: Ge was not yet found in 1871—Mendeleev actually inferred both neighbors together! (In 1869, As = 74.9 was already known one more step right.)",
      massHint: "Between Zn (65.4) and As (74.9), and roughly midway between Al (27.0) and In (114.8): ~68–71.",
      massMin: 40,
      massMax: 95,
      massDefault: 66,
      massStep: 0.5,
      mendeleevMass: 68,
      actualMass: 69.7,
      oxideOptions: [
        { val: "EO", label: "EO (like ZnO)" },
        { val: "E2O3", label: "E₂O₃ (like Al₂O₃, In₂O₃)" },
        { val: "EO2", label: "EO₂ (like SiO₂)" },
      ],
      correctOxide: "E2O3",
      densityLabel: "Solid density (g/cm³)",
      mendeleevDensity: "5.9–6.0",
      actualDensity: "5.91",
      extraLabel: "Notable match",
      mendeleevExtra: "Low melting point; chloride Ea₂Cl₆",
      actualExtra: "Melts at 29.8 °C (in your hand!); Ga₂Cl₆",
      story:
        "When Lecoq de Boisbaudran first reported gallium's density as 4.7 g/cm³, Mendeleev wrote to him urging a re-measurement with a purer sample. The purified metal measured 5.91 g/cm³—vindicating the periodic gap!",
    },
    ekaSi: {
      id: "ekaSi",
      title: "Eka-silicon → Germanium (Ge, discovered 1886)",
      shortName: "Eka-silicon (?)",
      discovered: "Germanium (Ge, 1886 · Clemens Winkler)",
      grid: {
        top: { sym: "Si", name: "Silicon", mass: "28.1", prop: "d = 2.3 g/cm³ · SiO₂" },
        left: { sym: "Ga", name: "Gallium", mass: "69.7", prop: "found 1875 · Ga₂O₃" },
        center: { sym: "?", name: "Eka-Si", mass: "?", prop: "Predict below!" },
        right: { sym: "As", name: "Arsenic", mass: "74.9", prop: "d = 5.7 g/cm³ · As₂O₅" },
        bottom: { sym: "Sn", name: "Tin", mass: "118.7", prop: "d = 7.3 g/cm³ · SnO₂" },
      },
      clue:
        "Surrounded on all four sides once gallium was found! Average Si (28.1) and Sn (118.7) vertically, and Ga (69.7) and As (74.9) horizontally.",
      massHint: "Average of Ga (69.7) and As (74.9) is 72.3; vertical average of Si (28.1) and Sn (118.7) is 73.4.",
      massMin: 50,
      massMax: 100,
      massDefault: 70,
      massStep: 0.5,
      mendeleevMass: 72,
      actualMass: 72.6,
      oxideOptions: [
        { val: "E2O3", label: "E₂O₃ (like Al₂O₃)" },
        { val: "EO2", label: "EO₂ (like SiO₂, SnO₂)" },
        { val: "E2O5", label: "E₂O₅ (like As₂O₅)" },
      ],
      correctOxide: "EO2",
      densityLabel: "Solid density (g/cm³)",
      mendeleevDensity: "5.5",
      actualDensity: "5.35",
      extraLabel: "Chloride formula & boiling point",
      mendeleevExtra: "EsCl₄ (liquid boiling ≈ 100 °C)",
      actualExtra: "GeCl₄ (liquid boiling 86 °C)",
      story:
        "Germanium was Mendeleev's sharpest triumph. Nearly every predicted physical and chemical property—density, oxide formula, chloride formula, even color (dark gray)—matched Winkler's 1886 measurements.",
    },
    ekaB: {
      id: "ekaB",
      title: "Eka-boron → Scandium (Sc, discovered 1879)",
      shortName: "Eka-boron (?)",
      discovered: "Scandium (Sc, 1879 · Lars Fredrik Nilson)",
      grid: {
        top: { sym: "B", name: "Boron", mass: "10.8", prop: "B₂O₃ (Group III in 1871)" },
        left: { sym: "Ca", name: "Calcium", mass: "40.1", prop: "CaO (oxide d = 3.3 g/cm³)" },
        center: { sym: "?", name: "Eka-B", mass: "?", prop: "Predict below!" },
        right: { sym: "Ti", name: "Titanium", mass: "47.9", prop: "TiO₂ (oxide d = 4.2 g/cm³)" },
        bottom: { sym: "Y", name: "Yttrium", mass: "88.9", prop: "Y₂O₃ (Group III in 1871)" },
      },
      clue:
        "Sits neatly between Ca (40.1) and Ti (47.9) across Period 4! Notice the mass gap makes horizontal averaging sharper than vertical here.",
      massHint: "Midway between Ca (40.1) and Ti (47.9) is 44.0.",
      massMin: 28,
      massMax: 65,
      massDefault: 42,
      massStep: 0.5,
      mendeleevMass: 44,
      actualMass: 45.0,
      oxideOptions: [
        { val: "EO", label: "EO (like CaO)" },
        { val: "E2O3", label: "E₂O₃ (like B₂O₃, Y₂O₃)" },
        { val: "EO2", label: "EO₂ (like TiO₂)" },
      ],
      correctOxide: "E2O3",
      densityLabel: "Oxide density (g/cm³)",
      mendeleevDensity: "3.5 (Eb₂O₃)",
      actualDensity: "3.86 (Sc₂O₃)",
      extraLabel: "Important modern note",
      mendeleevExtra: "Placed under B in 1871 short-form table",
      actualExtra: "Modern table places Sc in Group 3 (d-block transition metal)",
      story:
        "Scandium confirms the predictive power—and shows how the table evolved. Because Mendeleev's 1871 short form stacked transition metals with main-group elements, he called it 'eka-boron'; the modern 18-column table separates boron (Group 13) from scandium (Group 3).",
    },
  };

  const gapSelect = document.getElementById("gap-select");
  const gapGrid = document.getElementById("gap-grid");
  const gapClue = document.getElementById("gap-clue");
  const gapMassSlider = document.getElementById("gap-mass-slider");
  const gapMassOut = document.getElementById("gap-mass-out");
  const gapOxideSelect = document.getElementById("gap-oxide-select");
  const gapCheckBtn = document.getElementById("gap-check-btn");
  const gapResult = document.getElementById("gap-result");

  function renderGapCell(data, cls, isCenter) {
    if (!data) return `<div class="gap-cell gap-empty" aria-hidden="true"></div>`;
    return `<div class="gap-cell ${cls}">
      <span class="gap-sym">${data.sym}</span>
      <span class="gap-name">${data.name}</span>
      <span class="gap-mass">${isCenter ? "mass: " + gapMassSlider.value : "mass: " + data.mass}</span>
      <span class="gap-prop">${data.prop}</span>
    </div>`;
  }

  function loadGap(id) {
    const g = GAPS[id];
    if (!g || !gapGrid) return;
    gapMassSlider.min = String(g.massMin);
    gapMassSlider.max = String(g.massMax);
    gapMassSlider.step = String(g.massStep);
    gapMassSlider.value = String(g.massDefault);
    gapMassOut.textContent = Number(gapMassSlider.value).toFixed(1);

    gapOxideSelect.innerHTML =
      `<option value="">Choose oxide formula…</option>` +
      g.oxideOptions.map((o) => `<option value="${o.val}">${o.label}</option>`).join("");

    gapClue.textContent = g.clue;
    gapResult.innerHTML = "";
    gapResult.hidden = true;

    gapGrid.innerHTML =
      renderGapCell(null, "", false) +
      renderGapCell(g.grid.top, "gap-neighbor", false) +
      renderGapCell(null, "", false) +
      renderGapCell(g.grid.left, "gap-neighbor", false) +
      renderGapCell(g.grid.center, "gap-target", true) +
      renderGapCell(g.grid.right, "gap-neighbor", false) +
      renderGapCell(null, "", false) +
      renderGapCell(g.grid.bottom, "gap-neighbor", false) +
      renderGapCell(null, "", false);
  }

  if (gapSelect && gapMassSlider && gapCheckBtn) {
    gapSelect.addEventListener("change", () => loadGap(gapSelect.value));
    gapMassSlider.addEventListener("input", () => {
      gapMassOut.textContent = Number(gapMassSlider.value).toFixed(1);
      const centerMass = gapGrid.querySelector(".gap-target .gap-mass");
      if (centerMass) centerMass.textContent = "mass: " + Number(gapMassSlider.value).toFixed(1);
    });
    gapCheckBtn.addEventListener("click", () => {
      const g = GAPS[gapSelect.value];
      const userMass = Number(gapMassSlider.value);
      const userOx = gapOxideSelect.value;
      const userErr = (Math.abs(userMass - g.actualMass) / g.actualMass) * 100;
      const mendErr = (Math.abs(g.mendeleevMass - g.actualMass) / g.actualMass) * 100;
      const oxOk = userOx === g.correctOxide;
      const oxMsg = !userOx
        ? "Not selected"
        : oxOk
        ? "✓ Matches column (" + g.oxideOptions.find((o) => o.val === g.correctOxide).label.split(" ")[0] + ")"
        : "✗ Try reading down the vertical column (" + g.oxideOptions.find((o) => o.val === g.correctOxide).label.split(" ")[0] + ")";

      gapResult.hidden = false;
      gapResult.innerHTML = `
        <h3 style="margin:0 0 .45rem;font-size:1rem">${g.discovered}</h3>
        <div class="pioneer-table-wrap" style="margin:0 0 .55rem">
          <table class="pioneer-table">
            <thead>
              <tr>
                <th scope="col">Property</th>
                <th scope="col">Your guess</th>
                <th scope="col">Mendeleev (1871)</th>
                <th scope="col">Measured reality</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Atomic mass</th>
                <td><strong>${userMass.toFixed(1)}</strong> (${userErr.toFixed(1)}% off)</td>
                <td>${g.mendeleevMass.toFixed(1)} (${mendErr.toFixed(1)}% off)</td>
                <td><strong>${g.actualMass.toFixed(1)}</strong></td>
              </tr>
              <tr>
                <th scope="row">Oxide formula</th>
                <td class="${oxOk ? "is-correct-cell" : "is-warn-cell"}">${oxMsg}</td>
                <td>${g.oxideOptions.find((o) => o.val === g.correctOxide).label.split(" ")[0]}</td>
                <td><strong>${g.oxideOptions.find((o) => o.val === g.correctOxide).label.split(" ")[0]}</strong></td>
              </tr>
              <tr>
                <th scope="row">${g.densityLabel}</th>
                <td>—</td>
                <td>${g.mendeleevDensity}</td>
                <td><strong>${g.actualDensity}</strong></td>
              </tr>
              <tr>
                <th scope="row">${g.extraLabel}</th>
                <td>—</td>
                <td>${g.mendeleevExtra}</td>
                <td>${g.actualExtra}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="pioneer-callout" style="margin:0"><strong>Historical note:</strong> ${g.story}</p>
      `;
    });
    loadGap("ekaAl");
  }

  // --- 3. Tab B: Atomic Weight vs. Atomic Number (Moseley's Fix) ---
  const INVERSIONS = [
    {
      label: "Pair 1 · Noble gas vs. alkali metal",
      weightOrder: [
        { sym: "K", name: "Potassium", z: 19, mass: "39.10", fam: "Alkali metal (+1)", col: "Lands in Grp 18!", bad: true },
        { sym: "Ar", name: "Argon", z: 18, mass: "39.95", fam: "Noble gas (unreactive)", col: "Lands in Grp 1!", bad: true },
      ],
      zOrder: [
        { sym: "Ar", name: "Argon", z: 18, mass: "39.95", fam: "Noble gas (unreactive)", col: "Group 18 ✓", bad: false },
        { sym: "K", name: "Potassium", z: 19, mass: "39.10", fam: "Alkali metal (+1)", col: "Group 1 ✓", bad: false },
      ],
      noteWeight: "Strict mass order puts reactive potassium under neon and inert argon under sodium—completely wrong!",
      noteZ: "Proton count (18 vs. 19) fixes the inversion automatically. Argon's heavier average mass comes from its most abundant isotope, Ar-40.",
    },
    {
      label: "Pair 2 · Transition metals",
      weightOrder: [
        { sym: "Ni", name: "Nickel", z: 28, mass: "58.69", fam: "Group 10 metal", col: "Lands in Grp 9!", bad: true },
        { sym: "Co", name: "Cobalt", z: 27, mass: "58.93", fam: "Group 9 metal", col: "Lands in Grp 10!", bad: true },
      ],
      zOrder: [
        { sym: "Co", name: "Cobalt", z: 27, mass: "58.93", fam: "Group 9 metal", col: "Group 9 ✓", bad: false },
        { sym: "Ni", name: "Nickel", z: 28, mass: "58.69", fam: "Group 10 metal", col: "Group 10 ✓", bad: false },
      ],
      noteWeight: "Because Ni averages slightly lighter than Co, atomic weight flips the two transition metals.",
      noteZ: "X-ray spectra showed Co has 27 protons and Ni has 28—resolving the famous Co/Ni puzzle.",
    },
    {
      label: "Pair 3 · Mendeleev's famous Te/I swap",
      weightOrder: [
        { sym: "I", name: "Iodine", z: 53, mass: "126.90", fam: "Halogen (−1)", col: "Lands in Grp 16!", bad: true },
        { sym: "Te", name: "Tellurium", z: 52, mass: "127.60", fam: "Chalcogen (−2)", col: "Lands in Grp 17!", bad: true },
      ],
      zOrder: [
        { sym: "Te", name: "Tellurium", z: 52, mass: "127.60", fam: "Chalcogen (−2)", col: "Group 16 ✓", bad: false },
        { sym: "I", name: "Iodine", z: 53, mass: "126.90", fam: "Halogen (−1)", col: "Group 17 ✓", bad: false },
      ],
      noteWeight: "Strict mass order forces iodine beneath sulfur and tellurium beneath bromine—violating chemical behavior.",
      noteZ: "Mendeleev guessed Te's weight was measured wrong and swapped them anyway. Moseley proved Te's weight was right—proton count (52 vs. 53) was the true law!",
    },
  ];

  const orderBtns = document.querySelectorAll("[data-order-mode]");
  const invContainer = document.getElementById("inversion-cards");
  const moseleySvg = document.getElementById("moseley-svg");
  const moseleyNote = document.getElementById("moseley-note");

  function renderMoseleyPlot(mode) {
    if (!moseleySvg) return;
    // Elements 17..20 (Cl, Ar, K, Ca) sorted by weight vs Z
    // Y value = relative √ν proportional to (Z - 1), illustrating Moseley's linear law
    const pts =
      mode === "weight"
        ? [
            { xIdx: 0, sym: "Cl", z: 17, mass: "35.5" },
            { xIdx: 1, sym: "K", z: 19, mass: "39.1" },
            { xIdx: 2, sym: "Ar", z: 18, mass: "39.9" },
            { xIdx: 3, sym: "Ca", z: 20, mass: "40.1" },
          ]
        : [
            { xIdx: 0, sym: "Cl", z: 17, mass: "35.5" },
            { xIdx: 1, sym: "Ar", z: 18, mass: "39.9" },
            { xIdx: 2, sym: "K", z: 19, mass: "39.1" },
            { xIdx: 3, sym: "Ca", z: 20, mass: "40.1" },
          ];

    const w = 520,
      h = 186,
      padL = 58,
      padR = 30,
      padT = 18,
      padB = 40;
    const xPos = (i) => padL + (i / 3) * (w - padL - padR);
    const yPos = (z) => padT + ((20.5 - z) / 4.2) * (h - padT - padB);
    const pathD = pts
      .map((p, i) => `${i === 0 ? "M" : "L"}${xPos(p.xIdx).toFixed(1)},${yPos(p.z).toFixed(1)}`)
      .join(" ");
    const stroke = mode === "weight" ? "#b45309" : "#15803d";

    let grid = "";
    [17, 18, 19, 20].forEach((z) => {
      const y = yPos(z).toFixed(1);
      grid += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>`;
      grid += `<text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="11" fill="#475569">${z - 1}</text>`;
    });

    const dots = pts
      .map((p) => {
        const cx = xPos(p.xIdx).toFixed(1);
        const cy = yPos(p.z).toFixed(1);
        const badDot = mode === "weight" && (p.sym === "K" || p.sym === "Ar");
        const fill = badDot ? "#c2410c" : "#6d28d9";
        const label = mode === "weight" ? `${p.sym} (${p.mass})` : `${p.sym} (Z=${p.z})`;
        return `<circle cx="${cx}" cy="${cy}" r="6.5" fill="${fill}" stroke="#fff" stroke-width="2"/>
          <text x="${cx}" y="${Number(cy) - 11}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${badDot ? "#9a3412" : "#2e1065"}">${p.sym}</text>
          <text x="${cx}" y="${h - 14}" text-anchor="middle" font-size="11" fill="#334155">${label}</text>`;
      })
      .join("");

    const title =
      mode === "weight"
        ? "Ordered by atomic weight → zigzag reversal between K and Ar!"
        : "Ordered by atomic number Z → straight Moseley line (√ν ∝ Z − 1)";
    const moseleyTitleEl = document.getElementById("moseley-title");
    if (moseleyTitleEl) {
      moseleyTitleEl.textContent = title;
      moseleyTitleEl.className = "chart-title " + (mode === "weight" ? "is-bad" : "is-ok");
    }

    moseleySvg.innerHTML = `
      ${grid}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="#475569" stroke-width="1.5"/>
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="#475569" stroke-width="1.5"/>
      <path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>
      ${dots}
      <text x="16" y="${(padT + h - padB) / 2}" text-anchor="middle" font-size="11" font-weight="700" fill="#475569" transform="rotate(-90 16 ${(padT + h - padB) / 2})">X-ray index (Z − 1)</text>
    `;
  }

  function renderInversions(mode) {
    if (!invContainer) return;
    invContainer.innerHTML = INVERSIONS.map((pair) => {
      const items = mode === "weight" ? pair.weightOrder : pair.zOrder;
      const note = mode === "weight" ? pair.noteWeight : pair.noteZ;
      return `<div class="inv-pair">
        <div class="inv-pair-head">${pair.label}</div>
        <div class="inv-tiles">
          ${items
            .map(
              (el) => `<div class="inv-tile ${el.bad ? "inv-bad" : "inv-ok"}">
                <div class="inv-tile-top"><span class="inv-z">Z = ${el.z}</span><span class="inv-mass">${el.mass}</span></div>
                <div class="inv-sym">${el.sym} <small>${el.name}</small></div>
                <div class="inv-fam">${el.fam}</div>
                <div class="inv-slot">${el.col}</div>
              </div>`
            )
            .join("")}
        </div>
        <p class="inv-note">${note}</p>
      </div>`;
    }).join("");
    renderMoseleyPlot(mode);
    if (moseleyNote) {
      moseleyNote.innerHTML =
        mode === "weight"
          ? "<strong>Old 1869 law (atomic weight):</strong> Three pairs clash with chemical families (shown in orange). Mendeleev noticed Te/I and Co/Ni and swapped them by hand, assuming the weights were inaccurate."
          : "<strong>Modern 1913 law (atomic number Z):</strong> Every single element locks into its chemical family in order of proton count—no manual swaps needed! Isotopes explain why Ar's average mass exceeds K's.";
    }
  }

  if (orderBtns.length) {
    orderBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.orderMode;
        orderBtns.forEach((b) =>
          b.setAttribute("aria-pressed", String(b === btn))
        );
        renderInversions(mode);
      });
    });
    renderInversions("weight");
  }

  // --- 4. Tab C: Periodic Wave Explorer (H → Ar, Z = 1..18) ---
  // Radius: calculated atomic radius (pm, Clementi & Raimondi 1967)
  // IE: first ionization energy (kJ/mol)
  // EN: Pauling electronegativity (null for noble gases He, Ne, Ar)
  // Valence: main-group outer-shell electron count
  const ELEMENTS_18 = [
    { z: 1, sym: "H", name: "Hydrogen", mass: 1.008, shells: "1", period: 1, group: 1, radius: 53, ie: 1312, en: 2.2, val: 1 },
    { z: 2, sym: "He", name: "Helium", mass: 4.003, shells: "2", period: 1, group: 18, radius: 31, ie: 2372, en: null, val: 2 },
    { z: 3, sym: "Li", name: "Lithium", mass: 6.94, shells: "2, 1", period: 2, group: 1, radius: 167, ie: 520, en: 0.98, val: 1 },
    { z: 4, sym: "Be", name: "Beryllium", mass: 9.012, shells: "2, 2", period: 2, group: 2, radius: 112, ie: 900, en: 1.57, val: 2 },
    { z: 5, sym: "B", name: "Boron", mass: 10.81, shells: "2, 3", period: 2, group: 13, radius: 87, ie: 801, en: 2.04, val: 3 },
    { z: 6, sym: "C", name: "Carbon", mass: 12.01, shells: "2, 4", period: 2, group: 14, radius: 67, ie: 1087, en: 2.55, val: 4 },
    { z: 7, sym: "N", name: "Nitrogen", mass: 14.01, shells: "2, 5", period: 2, group: 15, radius: 56, ie: 1402, en: 3.04, val: 5 },
    { z: 8, sym: "O", name: "Oxygen", mass: 16.0, shells: "2, 6", period: 2, group: 16, radius: 48, ie: 1314, en: 3.44, val: 6 },
    { z: 9, sym: "F", name: "Fluorine", mass: 19.0, shells: "2, 7", period: 2, group: 17, radius: 42, ie: 1681, en: 3.98, val: 7 },
    { z: 10, sym: "Ne", name: "Neon", mass: 20.18, shells: "2, 8", period: 2, group: 18, radius: 38, ie: 2081, en: null, val: 8 },
    { z: 11, sym: "Na", name: "Sodium", mass: 22.99, shells: "2, 8, 1", period: 3, group: 1, radius: 190, ie: 496, en: 0.93, val: 1 },
    { z: 12, sym: "Mg", name: "Magnesium", mass: 24.31, shells: "2, 8, 2", period: 3, group: 2, radius: 145, ie: 738, en: 1.31, val: 2 },
    { z: 13, sym: "Al", name: "Aluminium", mass: 26.98, shells: "2, 8, 3", period: 3, group: 13, radius: 118, ie: 578, en: 1.61, val: 3 },
    { z: 14, sym: "Si", name: "Silicon", mass: 28.09, shells: "2, 8, 4", period: 3, group: 14, radius: 111, ie: 787, en: 1.9, val: 4 },
    { z: 15, sym: "P", name: "Phosphorus", mass: 30.97, shells: "2, 8, 5", period: 3, group: 15, radius: 98, ie: 1012, en: 2.19, val: 5 },
    { z: 16, sym: "S", name: "Sulfur", mass: 32.06, shells: "2, 8, 6", period: 3, group: 16, radius: 88, ie: 1000, en: 2.58, val: 6 },
    { z: 17, sym: "Cl", name: "Chlorine", mass: 35.45, shells: "2, 8, 7", period: 3, group: 17, radius: 79, ie: 1251, en: 3.16, val: 7 },
    { z: 18, sym: "Ar", name: "Argon", mass: 39.95, shells: "2, 8, 8", period: 3, group: 18, radius: 71, ie: 1521, en: null, val: 8 },
  ];

  const METRICS = {
    ie: {
      key: "ie",
      label: "First ionization energy (kJ/mol)",
      unit: "kJ/mol",
      min: 0,
      max: 2600,
      ticks: [0, 500, 1000, 1500, 2000, 2500],
      takeaway:
        "Across a period (→), ionization energy rises sharply because more protons pull outer electrons tighter. At each new shell (Li, Na) it crashes back down! Notice the small dips at B/Al and O/S—evidence of quantum subshells (s, p) that Bohr rings alone miss.",
    },
    radius: {
      key: "radius",
      label: "Calculated atomic radius (pm)",
      unit: "pm",
      min: 0,
      max: 210,
      ticks: [0, 50, 100, 150, 200],
      takeaway:
        "Across a period (→), radius shrinks even as electrons are added—because extra protons in the nucleus pull the same shell closer. Starting a new shell (H→Li→Na) makes the atom jump sharply larger. (Clementi & Raimondi calculated radii.)",
    },
    en: {
      key: "en",
      label: "Electronegativity (Pauling scale)",
      unit: "",
      min: 0,
      max: 4.5,
      ticks: [0, 1, 2, 3, 4],
      takeaway:
        "Across a period (→), atoms pull harder on shared bonding electrons, peaking at fluorine (3.98). Down a group (↓), extra shells shield the pull so EN drops. Noble gases (He, Ne, Ar) have gaps because they rarely form covalent bonds.",
    },
    val: {
      key: "val",
      label: "Valence (outer-shell) electrons",
      unit: "e⁻",
      min: 0,
      max: 9,
      ticks: [0, 2, 4, 6, 8],
      takeaway:
        "The sawtooth behind every chemical family! Elements with the same outer-electron count (Li & Na = 1, Be & Mg = 2, F & Cl = 7, Ne & Ar = 8) land in the same column and show repeating oxide formulas and reactivity.",
    },
  };

  let currentMetric = "ie";
  let selectedZ = 11; // Sodium by default (great visual jump at start of Period 3)

  const waveBtns = document.querySelectorAll("[data-wave-metric]");
  const waveSvg = document.getElementById("wave-svg");
  const waveInspector = document.getElementById("wave-inspector");
  const waveTakeaway = document.getElementById("wave-takeaway");
  const waveElStrip = document.getElementById("wave-el-strip");

  function renderWaveInspector() {
    if (!waveInspector) return;
    const el = ELEMENTS_18.find((e) => e.z === selectedZ) || ELEMENTS_18[0];
    const m = METRICS[currentMetric];
    const raw = el[m.key];
    const valStr = raw === null ? "No standard value" : raw + (m.unit ? " " + m.unit : "");
    waveInspector.innerHTML = `
      <strong>${el.sym} · ${el.name}</strong> (Z = ${el.z}, mass ≈ ${el.mass}) ·
      Period ${el.period}, Group ${el.group} ·
      Electron shells: <code>${el.shells}</code> ·
      ${m.label}: <strong>${valStr}</strong>
    `;
  }

  function renderWaveElButtons() {
    if (!waveElStrip) return;
    waveElStrip.innerHTML = ELEMENTS_18.map(
      (el) =>
        `<button type="button" class="wave-el-btn" data-select-z="${el.z}" aria-pressed="${el.z === selectedZ}">${el.sym}</button>`
    ).join("");
    waveElStrip.querySelectorAll("[data-select-z]").forEach((b) => {
      b.addEventListener("click", () => {
        selectedZ = Number(b.dataset.selectZ);
        renderWaveChart();
      });
    });
  }

  function renderWaveChart() {
    if (!waveSvg) return;
    const m = METRICS[currentMetric];
    const w = 680,
      h = 264,
      padL = 56,
      padR = 24,
      padT = 28,
      padB = 50;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;
    const xOf = (z) => padL + ((z - 1) / 17) * innerW;
    const yOf = (val) => padT + ((m.max - val) / (m.max - m.min)) * innerH;

    // Shaded period bands with labels cleanly ABOVE the top gridline
    const band = (z1, z2, fill, lbl) => {
      const x1 = xOf(z1) - innerW / 34;
      const x2 = xOf(z2) + innerW / 34;
      const bx = Math.max(padL, x1);
      const bw = Math.min(w - padR, x2) - bx;
      return `<rect x="${bx.toFixed(1)}" y="${padT - 19}" width="${bw.toFixed(1)}" height="${innerH + 19}" fill="${fill}"/>
        <text x="${(bx + bw / 2).toFixed(1)}" y="${padT - 6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#475569">${lbl}</text>`;
    };

    let bg =
      band(1, 2, "rgba(124,58,237,0.06)", "P1") +
      band(3, 10, "rgba(14,165,233,0.07)", "Period 2 · shell n = 2") +
      band(11, 18, "rgba(124,58,237,0.06)", "Period 3 · shell n = 3");

    // Horizontal grid & Y ticks
    m.ticks.forEach((t) => {
      const y = yOf(t).toFixed(1);
      bg += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e2e8f0" stroke-width="1"/>
        <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10.5" fill="#475569">${t}</text>`;
    });

    // Build path segments (skip nulls cleanly for electronegativity)
    let segments = [];
    let current = [];
    ELEMENTS_18.forEach((el) => {
      const v = el[m.key];
      if (v === null) {
        if (current.length) {
          segments.push(current);
          current = [];
        }
      } else {
        current.push({ el, x: xOf(el.z), y: yOf(v) });
      }
    });
    if (current.length) segments.push(current);

    const paths = segments
      .map(
        (seg) =>
          `<path d="${seg
            .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(" ")}" fill="none" stroke="#6d28d9" stroke-width="2.6" stroke-linejoin="round"/>`
      )
      .join("");

    const dots = ELEMENTS_18.map((el) => {
      const v = el[m.key];
      const cx = xOf(el.z).toFixed(1);
      const isSel = el.z === selectedZ;
      const lbl = `<text x="${cx}" y="${h - 24}" text-anchor="middle" font-size="11" font-weight="${isSel ? "800" : "600"}" fill="${isSel ? "#6d28d9" : "#334155"}">${el.sym}</text>`;
      if (v === null) {
        return `<text x="${cx}" y="${(padT + innerH - 6).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="#64748b">—</text>${lbl}`;
      }
      const cy = yOf(v).toFixed(1);
      const fill = isSel ? "#d97706" : el.group === 1 ? "#0284c7" : el.group === 18 ? "#15803d" : "#6d28d9";
      return `<circle cx="${cx}" cy="${cy}" r="${isSel ? 7 : 4.5}" fill="${fill}" stroke="#fff" stroke-width="${isSel ? 2.5 : 1.5}" data-dot-z="${el.z}" style="cursor:pointer"/>${lbl}`;
    }).join("");

    const waveTitleEl = document.getElementById("wave-title");
    if (waveTitleEl) {
      waveTitleEl.textContent = `${m.label} · Elements H (1) → Ar (18)`;
    }

    waveSvg.innerHTML = `
      ${bg}
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="#475569" stroke-width="1.5"/>
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="#475569" stroke-width="1.5"/>
      ${paths}
      ${dots}
      <text x="${(padL + w - padR) / 2}" y="${h - 5}" text-anchor="middle" font-size="11" fill="#475569">Atomic number (Z)</text>
    `;

    waveSvg.querySelectorAll("[data-dot-z]").forEach((dot) => {
      dot.addEventListener("click", () => {
        selectedZ = Number(dot.dataset.dotZ);
        renderWaveChart();
      });
    });

    if (waveTakeaway) {
      waveTakeaway.innerHTML = `<strong>Pattern takeaway:</strong> ${m.takeaway}`;
    }
    renderWaveInspector();
    renderWaveElButtons();
  }

  if (waveBtns.length) {
    waveBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        currentMetric = btn.dataset.waveMetric;
        waveBtns.forEach((b) =>
          b.setAttribute("aria-pressed", String(b === btn))
        );
        renderWaveChart();
      });
    });
    renderWaveChart();
  }

  // --- 5. Practice Puzzles ---
  function parseNum(raw) {
    const cleaned = String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/,/g, "")
      .replace(/\s*(%|g|amu|u).*$/, "");
    if (!cleaned) return NaN;
    return Number(cleaned);
  }

  // Puzzle 1: Döbereiner Triad (Cl = 35.5, I = 126.9 → Br ≈ 81.2)
  const p1Input = document.getElementById("prob-1-input");
  const p1Btn = document.getElementById("prob-1-check");
  const p1Fb = document.getElementById("prob-1-feedback");
  if (p1Input && p1Btn && p1Fb) {
    const checkP1 = () => {
      const v = parseNum(p1Input.value);
      if (Number.isNaN(v)) {
        p1Fb.textContent = "Enter a number first (e.g. 75.0).";
        p1Fb.className = "pioneer-feedback is-wrong";
        return;
      }
      if (Math.abs(v - 81.2) <= 0.35) {
        p1Fb.textContent =
          "Correct! (35.5 + 126.9) / 2 = 81.2, remarkably close to bromine's measured atomic weight of 79.9 (about 1.6% off).";
        p1Fb.className = "pioneer-feedback is-correct";
      } else if (Math.abs(v - 162.4) <= 0.5) {
        p1Fb.textContent =
          "That's the SUM (35.5 + 126.9). Divide by 2 to find the triad average!";
        p1Fb.className = "pioneer-feedback is-wrong";
      } else if (Math.abs(v - 79.9) <= 0.35) {
        p1Fb.textContent =
          "79.9 is bromine's measured mass—calculate the triad AVERAGE of 35.5 and 126.9 instead: (35.5 + 126.9) ÷ 2.";
        p1Fb.className = "pioneer-feedback is-wrong";
      } else {
        p1Fb.textContent =
          "Take the mean of the two outer halogens: add 35.5 + 126.9, then divide by 2.";
        p1Fb.className = "pioneer-feedback is-wrong";
      }
    };
    p1Btn.addEventListener("click", checkP1);
    p1Input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        checkP1();
      }
    });
  }

  // Puzzle 2: % Error (|5.5 - 5.35| / 5.5 × 100 ≈ 2.7%)
  const p2Input = document.getElementById("prob-2-input");
  const p2Btn = document.getElementById("prob-2-check");
  const p2Fb = document.getElementById("prob-2-feedback");
  if (p2Input && p2Btn && p2Fb) {
    const checkP2 = () => {
      const v = parseNum(p2Input.value);
      if (Number.isNaN(v)) {
        p2Fb.textContent = "Enter a percentage first (e.g. 5.0).";
        p2Fb.className = "pioneer-feedback is-wrong";
        return;
      }
      if (Math.abs(v - 2.73) <= 0.15) {
        p2Fb.textContent =
          "Correct! |5.5 − 5.35| = 0.15 g/cm³. Dividing by 5.5 and multiplying by 100 gives ≈ 2.7%.";
        p2Fb.className = "pioneer-feedback is-correct";
      } else if (Math.abs(v - 0.15) <= 0.05) {
        p2Fb.textContent =
          "0.15 is the absolute difference (g/cm³). Now divide by the predicted 5.5 and multiply by 100 for percent.";
        p2Fb.className = "pioneer-feedback is-wrong";
      } else {
        p2Fb.textContent =
          "Formula: (|5.5 − 5.35| ÷ 5.5) × 100. Check your decimal place!";
        p2Fb.className = "pioneer-feedback is-wrong";
      }
    };
    p2Btn.addEventListener("click", checkP2);
    p2Input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        checkP2();
      }
    });
  }

  // Puzzle 3: Group 14 formula pattern
  const p3Select = document.getElementById("prob-3-select");
  const p3Btn = document.getElementById("prob-3-check");
  const p3Fb = document.getElementById("prob-3-feedback");
  if (p3Select && p3Btn && p3Fb) {
    p3Btn.addEventListener("click", () => {
      const v = p3Select.value;
      if (!v) {
        p3Fb.textContent = "Choose a formula pair first.";
        p3Fb.className = "pioneer-feedback is-wrong";
      } else if (v === "GeO2-GeCl4") {
        p3Fb.textContent =
          "Correct! Like C (CO₂, CCl₄) and Si (SiO₂, SiCl₄), Group 14 elements have 4 valence electrons, giving GeO₂ and GeCl₄—exactly what Mendeleev predicted for eka-silicon!";
        p3Fb.className = "pioneer-feedback is-correct";
      } else {
        p3Fb.textContent =
          "Read down Group 14: C gives CO₂ & CCl₄, Si gives SiO₂ & SiCl₄. Match that same 1:2 oxide and 1:4 chloride ratio for Ge.";
        p3Fb.className = "pioneer-feedback is-wrong";
      }
    });
  }

  // --- 6. Diagnostic Concept Quiz with Live Score ---
  const quizContainer = document.querySelector("[data-mendeleev-quiz]");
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
