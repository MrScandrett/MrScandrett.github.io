    (function () {
      const svgNS = "http://www.w3.org/2000/svg";

      function polarToCartesian(cx, cy, radius, angleDeg) {
        const radians = (angleDeg - 90) * (Math.PI / 180);
        return {
          x: cx + radius * Math.cos(radians),
          y: cy + radius * Math.sin(radians)
        };
      }

      function createDonutSegment(cx, cy, innerR, outerR, startAngle, endAngle) {
        const outerStart = polarToCartesian(cx, cy, outerR, startAngle);
        const outerEnd = polarToCartesian(cx, cy, outerR, endAngle);
        const innerEnd = polarToCartesian(cx, cy, innerR, endAngle);
        const innerStart = polarToCartesian(cx, cy, innerR, startAngle);
        const largeArc = endAngle - startAngle <= 180 ? "0" : "1";

        return [
          "M", outerStart.x, outerStart.y,
          "A", outerR, outerR, 0, largeArc, 1, outerEnd.x, outerEnd.y,
          "L", innerEnd.x, innerEnd.y,
          "A", innerR, innerR, 0, largeArc, 0, innerStart.x, innerStart.y,
          "Z"
        ].join(" ");
      }

      const LLULL_ENGINE = {
        rings: [
          [
            { text: "The Machine", lines: ["THE", "MACHINE"] },
            { text: "The Human", lines: ["THE", "HUMAN"] },
            { text: "The Mind", lines: ["THE", "MIND"] },
            { text: "The Soul", lines: ["THE", "SOUL"] }
          ],
          [
            { text: "is Good", lines: ["IS", "GOOD"] },
            { text: "is Great", lines: ["IS", "GREAT"] },
            { text: "is Eternal", lines: ["IS", "ETERNAL"] },
            { text: "is Ordered", lines: ["IS", "ORDERED"] }
          ],
          [
            { text: "and Knows", lines: ["AND", "KNOWS"] },
            { text: "and Loves", lines: ["AND", "LOVES"] },
            { text: "and Creates", lines: ["AND", "CREATES"] },
            { text: "and Calculates", lines: ["AND", "CALCULATES"] }
          ]
        ],
        currentRotation: [0, 0, 0],
        cumulativeDeg: [0, 0, 0],
        ringStepDeg: 90,
        explored: new Set(["0-0-0"]),
        shell: document.getElementById("logicWheelShell"),
        output: document.getElementById("proposition-output"),
        exploredEl: document.getElementById("logicExploredCount"),
        codeEl: document.getElementById("logicComboCode"),
        ticksGroup: document.getElementById("logic-bezel-ticks"),
        ringGroups: Array.from(document.querySelectorAll(".logic-wheel-ring"))
      };

      if (LLULL_ENGINE.ticksGroup) {
        for (let deg = 0; deg < 360; deg += 10) {
          const isMajor = deg % 30 === 0;
          const p1 = polarToCartesian(150, 150, isMajor ? 140 : 143, deg);
          const p2 = polarToCartesian(150, 150, 147, deg);
          const tick = document.createElementNS(svgNS, "line");
          tick.setAttribute("x1", p1.x);
          tick.setAttribute("y1", p1.y);
          tick.setAttribute("x2", p2.x);
          tick.setAttribute("y2", p2.y);
          tick.setAttribute("stroke", isMajor ? "rgba(138,94,20,0.75)" : "rgba(138,94,20,0.38)");
          tick.setAttribute("stroke-width", isMajor ? "1.3" : "0.75");
          LLULL_ENGINE.ticksGroup.appendChild(tick);
        }
      }

      function renderLogicWheel() {
        const ringConfig = [
          { inner: 106, outer: 138 },
          { inner: 70, outer: 103 },
          { inner: 34, outer: 67 }
        ];

        LLULL_ENGINE.ringGroups.forEach((group, ringIndex) => {
          const values = LLULL_ENGINE.rings[ringIndex];
          const cfg = ringConfig[ringIndex];
          group.innerHTML = "";
          values.forEach((item, idx) => {
            // Center index 0 squarely at 12 o'clock (-45° to +45°)
            const start = idx * LLULL_ENGINE.ringStepDeg - 45;
            const end = start + LLULL_ENGINE.ringStepDeg;
            const path = document.createElementNS(svgNS, "path");
            path.setAttribute("class", "logic-ring-path");
            path.setAttribute("d", createDonutSegment(150, 150, cfg.inner, cfg.outer, start, end));
            group.appendChild(path);

            const mid = start + LLULL_ENGINE.ringStepDeg / 2;
            const labelPos = polarToCartesian(150, 150, (cfg.inner + cfg.outer) / 2, mid);
            const anchor = document.createElementNS(svgNS, "g");
            anchor.setAttribute("class", "logic-label-anchor");
            anchor.dataset.cx = labelPos.x;
            anchor.dataset.cy = labelPos.y;
            anchor.setAttribute("transform", `rotate(0 ${labelPos.x} ${labelPos.y})`);

            const text = document.createElementNS(svgNS, "text");
            text.setAttribute("class", "logic-ring-label");
            text.setAttribute("x", labelPos.x);
            text.setAttribute("y", labelPos.y - 2);

            const tspan1 = document.createElementNS(svgNS, "tspan");
            tspan1.setAttribute("class", "logic-ring-label--sub");
            tspan1.setAttribute("x", labelPos.x);
            tspan1.setAttribute("dy", "-0.28em");
            tspan1.textContent = item.lines[0];

            const tspan2 = document.createElementNS(svgNS, "tspan");
            tspan2.setAttribute("x", labelPos.x);
            tspan2.setAttribute("dy", "1.28em");
            tspan2.textContent = item.lines[1];

            text.appendChild(tspan1);
            text.appendChild(tspan2);
            anchor.appendChild(text);
            group.appendChild(anchor);
          });
        });
      }

      function updateTruth(animatePulse) {
        const r = LLULL_ENGINE.currentRotation;
        const p1 = LLULL_ENGINE.rings[0][r[0]].text;
        const p2 = LLULL_ENGINE.rings[1][r[1]].text;
        const p3 = LLULL_ENGINE.rings[2][r[2]].text;

        const key = `${r[0]}-${r[1]}-${r[2]}`;
        LLULL_ENGINE.explored.add(key);

        if (LLULL_ENGINE.output) {
          LLULL_ENGINE.output.classList.remove("is-animating");
          void LLULL_ENGINE.output.offsetWidth;
          LLULL_ENGINE.output.textContent = `"${p1} ${p2} ${p3}."`;
          LLULL_ENGINE.output.classList.add("is-animating");
        }

        [p1, p2, p3].forEach((val, idx) => {
          const el = document.getElementById(`logicVal${idx}`);
          if (el) el.textContent = val;
        });

        if (LLULL_ENGINE.exploredEl) LLULL_ENGINE.exploredEl.textContent = String(LLULL_ENGINE.explored.size);
        if (LLULL_ENGINE.codeEl) LLULL_ENGINE.codeEl.textContent = `I-${r[0]} · II-${r[1]} · III-${r[2]}`;

        if (animatePulse && LLULL_ENGINE.shell) {
          LLULL_ENGINE.shell.classList.remove("is-pulsing");
          void LLULL_ENGINE.shell.offsetWidth;
          LLULL_ENGINE.shell.classList.add("is-pulsing");
          setTimeout(() => LLULL_ENGINE.shell.classList.remove("is-pulsing"), 240);
        }

        LLULL_ENGINE.ringGroups.forEach((group, ringIndex) => {
          const angle = LLULL_ENGINE.cumulativeDeg[ringIndex];
          group.style.transform = `rotate(${angle}deg)`;

          // Counter-rotate each label anchor so every word stays perfectly upright
          group.querySelectorAll(".logic-label-anchor").forEach((anchor) => {
            const cx = anchor.dataset.cx;
            const cy = anchor.dataset.cy;
            anchor.setAttribute("transform", `rotate(${-angle} ${cx} ${cy})`);
          });

          const paths = Array.from(group.querySelectorAll(".logic-ring-path"));
          paths.forEach((path, i) => {
            path.classList.toggle("is-active", i === r[ringIndex]);
          });
        });
      }

      function spinRing(ringIndex, steps = 1) {
        const len = LLULL_ENGINE.rings[ringIndex].length;
        LLULL_ENGINE.currentRotation[ringIndex] = (LLULL_ENGINE.currentRotation[ringIndex] + steps) % len;
        LLULL_ENGINE.cumulativeDeg[ringIndex] -= steps * LLULL_ENGINE.ringStepDeg;
        updateTruth(true);
      }

      renderLogicWheel();
      updateTruth(false);

      document.querySelectorAll("[data-logic-spin]").forEach((button) => {
        button.addEventListener("click", () => spinRing(Number(button.getAttribute("data-logic-spin")), 1));
      });

      const spinAllBtn = document.getElementById("logicSpinAllBtn");
      if (spinAllBtn) {
        spinAllBtn.addEventListener("click", () => {
          [0, 1, 2].forEach((ringIdx) => {
            const steps = 1 + Math.floor(Math.random() * 3);
            spinRing(ringIdx, steps);
          });
        });
      }

      const logicResetBtn = document.getElementById("logicResetBtn");
      if (logicResetBtn) {
        logicResetBtn.addEventListener("click", () => {
          LLULL_ENGINE.currentRotation = [0, 0, 0];
          LLULL_ENGINE.cumulativeDeg = [0, 0, 0];
          updateTruth(true);
        });
      }

      // Interactive philosophical fault line spectrum
      const philoNotes = [
        "<strong>Descartes (1637):</strong> Dualism separates the physical body from the thinking mind. Today's echo: \"An LLM can predict words, but does it actually <em>understand</em> anything?\"",
        "<strong>Hobbes (1651):</strong> Reasoning is adding and subtracting mental marks — pure physical computation. Today's echo: \"If thought is calculation, silicon can think too.\"",
        "<strong>Leibniz (1670s):</strong> Imagined a universal formal language (<em>calculus ratiocinator</em>) to solve arguments mechanically. Today's echo: formal logic, compilers, and symbolic AI.",
        "<strong>La Mettrie (1748):</strong> Erased the soul/body divide altogether: a mind is what complex organized matter does. Today's echo: neuroscience and artificial neural networks."
      ];
      const philoDetail = document.getElementById("philoSpectrumDetail");
      const philoStops = Array.from(document.querySelectorAll("[data-philo-stop]"));
      philoStops.forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-philo-stop"));
          philoStops.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
          if (philoDetail && philoNotes[idx]) philoDetail.innerHTML = philoNotes[idx];
        });
      });

      const turkCabinet = document.getElementById("turkCabinet");
      const turkRevealBtn = document.getElementById("turkRevealBtn");
      const turkMoveBtn = document.getElementById("turkMoveBtn");
      const turkXrayRange = document.getElementById("turkXrayRange");
      const turkXrayOut = document.getElementById("turkXrayOut");
      const turkStatusTag = document.getElementById("turkStatusTag");
      const turkRevealText = document.getElementById("turkRevealText");
      let turkMoveTimer = null;

      function syncTurkState(val) {
        if (!turkCabinet) return;
        const pct = Math.max(0, Math.min(100, Number(val)));
        turkCabinet.style.setProperty("--xray", String(pct / 100));
        if (turkXrayRange) turkXrayRange.value = String(pct);
        if (turkXrayOut) turkXrayOut.textContent = `${pct}%`;
        const revealed = pct >= 60;
        turkCabinet.classList.toggle("is-revealed", revealed);
        if (turkRevealBtn) {
          turkRevealBtn.setAttribute("aria-pressed", String(revealed));
          turkRevealBtn.textContent = revealed ? "Hide secret" : "Reveal secret";
        }
        if (turkStatusTag) {
          turkStatusTag.textContent = pct === 0 ? "Facade closed" : pct >= 90 ? "Operator exposed" : `X-ray ${pct}%`;
        }
        if (turkRevealText) {
          turkRevealText.textContent = pct >= 60
            ? "Inside the cabinet sits a real chess master by candlelight, steering the automaton's arm through brass pantograph levers. The gears on the right are pure stagecraft."
            : pct > 0
              ? "As the facade fades, notice two compartments: decoy brass gears meant to fool inspectors on the right, and a hidden stool and lantern on the left."
              : "From the outside, the Turk looks autonomous. That illusion is the point: the audience sees polished output, not the hidden person controlling the process.";
        }
      }

      if (turkRevealBtn) {
        turkRevealBtn.addEventListener("click", () => {
          const isOpen = turkCabinet && turkCabinet.classList.contains("is-revealed");
          syncTurkState(isOpen ? 0 : 100);
        });
      }

      if (turkXrayRange) {
        turkXrayRange.addEventListener("input", () => syncTurkState(turkXrayRange.value));
      }

      if (turkMoveBtn && turkCabinet) {
        turkMoveBtn.addEventListener("click", () => {
          clearTimeout(turkMoveTimer);
          const moving = turkCabinet.classList.toggle("is-moving");
          if (moving) {
            if (!turkCabinet.classList.contains("is-revealed")) syncTurkState(85);
            if (turkStatusTag) turkStatusTag.textContent = "Tracing lever → arm";
            if (turkRevealText) turkRevealText.textContent = "Watch the yellow trace: Operator hand pulls lever → pantograph rod pivots → automaton arm moves the Knight across the board.";
            turkMoveTimer = setTimeout(() => {
              turkCabinet.classList.remove("is-moving");
              if (turkStatusTag) turkStatusTag.textContent = "Operator exposed";
            }, 2200);
          }
        });
      }

      const ethicsCases = [
        {
          title: "Case 01: The Falling Brick",
          prompt: "A maintenance robot sees a brick falling toward a human. Another human orders the robot to stay put because the area is restricted.",
          hint: "Which law should the robot prioritize first?",
          loopText: "If the robot obeys the order, the human is harmed. If it disobeys, it violates direct command. The hierarchy seems clear, but the robot still needs a model of harm, timing, and acceptable force. That turns a clean rule into a messy judgment problem.",
          status: "Conflict: harm prevention beats obedience on paper, but the robot still needs interpretation to act safely."
        },
        {
          title: "Case 02: The Rescue Push",
          prompt: "A robot can save a pedestrian from a falling beam only by shoving them into a muddy trench hard enough to bruise them.",
          hint: "Does causing minor harm count as breaking the First Law if it prevents major harm?",
          loopText: "The robot injures a human to prevent worse injury. Asimov's First Law does not explain how to compare types of harm, so the robot enters a logic loop: any action causes some damage, but inaction causes more.",
          status: "Conflict: the robot must weigh harms, which means the law needs interpretation rather than simple execution."
        },
        {
          title: "Case 03: The Bridge Shutdown",
          prompt: "A bridge-control robot is ordered to keep traffic moving. Sensors also suggest the bridge might fail if overloaded, but the evidence is uncertain.",
          hint: "How much risk is enough to justify overriding human orders?",
          loopText: "If the robot shuts the bridge, it may violate orders and create panic. If it keeps traffic moving and the bridge fails, it allows humans to come to harm through inaction. The laws demand certainty the robot often cannot have.",
          status: "Conflict: ambiguous evidence makes it impossible to know when the First Law should interrupt the Second."
        }
      ];

      const ethicsScenarioTitle = document.getElementById("ethicsScenarioTitle");
      const ethicsScenarioHint = document.getElementById("ethicsScenarioHint");
      const ethicsCaseId = document.getElementById("ethicsCaseId");
      const ethicsPrompt = document.getElementById("ethicsPrompt");
      const ethicsResponse = document.getElementById("ethicsResponse");
      const ethicsStatus = document.getElementById("ethicsStatus");
      const ethicsNextBtn = document.getElementById("ethicsNextBtn");
      const ethicsPips = document.getElementById("ethicsPips");
      const ethicsLawMeters = document.getElementById("ethicsLawMeters");
      const ethicsChoiceButtons = Array.from(document.querySelectorAll("[data-law-choice]"));
      let ethicsIndex = 0;

      function updateEthicsMeters(selectedLaw) {
        if (!ethicsLawMeters) return;
        const conflicts = { 0: [1, 2], 1: [1], 2: [1, 2] };
        const hit = conflicts[ethicsIndex] || [1, 2];
        ethicsLawMeters.querySelectorAll("[data-meter]").forEach((m) => {
          const law = Number(m.getAttribute("data-meter"));
          m.classList.toggle("is-active", selectedLaw && law === selectedLaw);
          m.classList.toggle("is-conflict", selectedLaw && law !== selectedLaw && hit.includes(law));
        });
      }

      function renderEthicsPips() {
        if (!ethicsPips) return;
        ethicsPips.innerHTML = "";
        ethicsCases.forEach((_, idx) => {
          const pip = document.createElement("button");
          pip.type = "button";
          pip.className = "ethics-pip";
          pip.setAttribute("aria-label", `Jump to scenario ${idx + 1}`);
          if (idx === ethicsIndex) pip.setAttribute("aria-current", "true");
          pip.addEventListener("click", () => {
            ethicsIndex = idx;
            renderEthicsCase();
          });
          ethicsPips.appendChild(pip);
        });
      }

      function renderEthicsCase() {
        const item = ethicsCases[ethicsIndex];
        if (!item) return;
        if (ethicsScenarioTitle) ethicsScenarioTitle.textContent = item.title;
        if (ethicsScenarioHint) ethicsScenarioHint.textContent = item.hint;
        if (ethicsCaseId) ethicsCaseId.textContent = `Scenario ${ethicsIndex + 1}/${ethicsCases.length}`;
        if (ethicsPrompt) ethicsPrompt.textContent = item.prompt;
        ethicsChoiceButtons.forEach((b) => b.classList.remove("is-selected"));
        updateEthicsMeters(null);
        renderEthicsPips();
        if (ethicsResponse) {
          ethicsResponse.classList.remove("is-loop");
          ethicsResponse.innerHTML = "<span>Debugger output</span><p>Select a law to test the decision path.</p>";
        }
        if (ethicsStatus) {
          ethicsStatus.textContent = "Asimov's laws look clean as a hierarchy, but real situations often activate multiple laws at once.";
        }
      }

      ethicsChoiceButtons.forEach((button) => {
        button.addEventListener("click", () => {
          const item = ethicsCases[ethicsIndex];
          if (!item || !ethicsResponse || !ethicsStatus) return;
          const law = Number(button.getAttribute("data-law-choice"));
          const labels = {
            1: "First Law selected — collision detected",
            2: "Second Law selected — collision detected",
            3: "Third Law selected — collision detected"
          };
          ethicsChoiceButtons.forEach((b) => b.classList.toggle("is-selected", b === button));
          updateEthicsMeters(law);
          ethicsResponse.classList.add("is-loop");
          ethicsResponse.innerHTML = `<span>${labels[law] || "Debugger output"}</span><p>${item.loopText}</p>`;
          ethicsStatus.textContent = item.status;
        });
      });

      if (ethicsNextBtn) {
        ethicsNextBtn.addEventListener("click", () => {
          ethicsIndex = (ethicsIndex + 1) % ethicsCases.length;
          renderEthicsCase();
        });
      }
      renderEthicsCase();

      const claims = [
        {
          prompt: "Vaucanson's duck (1739) draws in grain, appears to digest it, and excretes waste from a mechanism the audience never sees inside.",
          correct: "hype",
          explanation: "The duck's gears really flapped its wings and moved its beak — that part was genuine. But the \"digestion\" was staged: waste was pre-loaded, not produced by real chemistry. The claim (biological digestion) overstated what the mechanism actually did."
        },
        {
          prompt: "The Mechanical Turk (1770) beats Napoleon and Benjamin Franklin at chess, with no visible operator anywhere near the board.",
          correct: "hidden",
          explanation: "A concealed chess master inside the cabinet controlled the figure's arm through levers. The output looked automated because the labor producing it was deliberately hidden from view."
        },
        {
          prompt: "The Jaquet-Droz Writer (1772) dips a quill, shakes off excess ink, and writes any 40-character message set by rearranging its internal cams — and you can watch it do this today in a museum in Neuchâtel.",
          correct: "genuine",
          explanation: "This one is verifiable and still runs. No hidden operator, no overstated claim — cams inside the torso really do encode and reproduce the handwriting motion, in full public view."
        },
        {
          prompt: "A company markets its \"24/7 fully automated\" customer support bot, but leaked transcripts show a remote worker typing the replies during a live investor demo.",
          correct: "hidden",
          explanation: "Same pattern as the Turk, 250 years later: the audience is shown an autonomous-looking output while a human quietly supplies the actual reasoning behind the curtain."
        },
        {
          prompt: "An app claims its AI can \"cure anxiety\" with no published clinical trials, no peer review, and no way for a doctor to check its reasoning.",
          correct: "hype",
          explanation: "There's no hidden operator here — the software probably does run as described. The problem is the gap between the claim (a cure) and the evidence (none). That gap is exactly what \"snake oil\" means."
        }
      ];
      const claimLabels = { genuine: "Genuine capability", hidden: "Hidden human labor", hype: "Overhyped snake oil" };

      const claimTitle = document.getElementById("claimTitle");
      const claimPrompt = document.getElementById("claimPrompt");
      const claimResponse = document.getElementById("claimResponse");
      const claimStatus = document.getElementById("claimStatus");
      const claimScoreTag = document.getElementById("claimScoreTag");
      const claimNextBtn = document.getElementById("claimNextBtn");
      const claimPips = document.getElementById("claimPips");
      const claimResetBtn = document.getElementById("claimResetBtn");
      const claimChoiceButtons = Array.from(document.querySelectorAll("[data-claim-choice]"));
      let claimIndex = 0;
      let claimScore = 0;
      let claimAnswered = false;
      const claimResults = new Array(claims.length).fill(null);

      function renderClaimPips() {
        if (!claimPips) return;
        claimPips.innerHTML = "";
        claims.forEach((_, idx) => {
          const pip = document.createElement("button");
          pip.type = "button";
          pip.className = "ethics-pip";
          if (claimResults[idx] === true) pip.classList.add("is-done");
          if (claimResults[idx] === false) pip.classList.add("is-missed");
          pip.setAttribute("aria-label", `Jump to claim ${idx + 1}`);
          if (idx === claimIndex) pip.setAttribute("aria-current", "true");
          pip.addEventListener("click", () => {
            claimIndex = idx;
            renderClaim();
          });
          claimPips.appendChild(pip);
        });
      }

      function renderClaim() {
        const item = claims[claimIndex];
        if (!item) return;
        claimAnswered = claimResults[claimIndex] !== null;
        if (claimTitle) claimTitle.textContent = `Claim ${claimIndex + 1} of ${claims.length}`;
        if (claimPrompt) claimPrompt.textContent = item.prompt;
        claimChoiceButtons.forEach((b) => {
          b.classList.remove("is-answer-right", "is-answer-wrong", "is-selected");
          if (claimAnswered && b.getAttribute("data-claim-choice") === item.correct) {
            b.classList.add("is-answer-right");
          }
        });
        if (claimResponse) {
          claimResponse.classList.remove("is-loop", "is-correct");
          if (claimAnswered) {
            claimResponse.classList.add(claimResults[claimIndex] ? "is-correct" : "is-loop");
            claimResponse.innerHTML = `<span>${claimResults[claimIndex] ? "Correct" : "Not quite"} — ${claimLabels[item.correct]}</span><p>${item.explanation}</p>`;
          } else {
            claimResponse.innerHTML = "<span>Verdict</span><p>Pick a category to check your reasoning.</p>";
          }
        }
        if (claimStatus) {
          claimStatus.textContent = "Ask: is the mechanism verifiable, is a hidden operator plausible, and does the marketing match the evidence?";
        }
        if (claimScoreTag) claimScoreTag.textContent = `Score: ${claimScore}/${claims.length}`;
        if (claimResetBtn) claimResetBtn.hidden = claimResults.every((r) => r === null);
        renderClaimPips();
      }

      claimChoiceButtons.forEach((button) => {
        button.addEventListener("click", () => {
          const item = claims[claimIndex];
          if (!item || !claimResponse || !claimStatus || claimAnswered) return;
          claimAnswered = true;
          const choice = button.getAttribute("data-claim-choice");
          const isCorrect = choice === item.correct;
          claimResults[claimIndex] = isCorrect;
          if (isCorrect) claimScore += 1;
          button.classList.add(isCorrect ? "is-answer-right" : "is-answer-wrong");
          if (!isCorrect) {
            const rightBtn = claimChoiceButtons.find((b) => b.getAttribute("data-claim-choice") === item.correct);
            if (rightBtn) rightBtn.classList.add("is-answer-right");
          }
          claimResponse.classList.remove("is-loop", "is-correct");
          claimResponse.classList.add(isCorrect ? "is-correct" : "is-loop");
          claimResponse.innerHTML = `<span>${isCorrect ? "✓ Correct" : "Not quite"} — ${claimLabels[item.correct]}</span><p>${item.explanation}</p>`;
          const answeredCount = claimResults.filter((r) => r !== null).length;
          claimStatus.textContent = answeredCount === claims.length
            ? `All ${claims.length} claims checked! Final score: ${claimScore}/${claims.length}.`
            : `You chose "${claimLabels[choice]}."`;
          if (claimScoreTag) claimScoreTag.textContent = `Score: ${claimScore}/${claims.length}`;
          if (claimResetBtn) claimResetBtn.hidden = false;
          renderClaimPips();
        });
      });

      if (claimResetBtn) {
        claimResetBtn.addEventListener("click", () => {
          claimIndex = 0;
          claimScore = 0;
          claimResults.fill(null);
          renderClaim();
        });
      }

      if (claimNextBtn) {
        claimNextBtn.addEventListener("click", () => {
          claimIndex = (claimIndex + 1) % claims.length;
          renderClaim();
        });
      }
      renderClaim();

      const halWave = document.getElementById("halWave");
      const halFigure = document.querySelector(".hal-figure");
      if (halWave && halFigure) {
        for (let i = 0; i < 12; i += 1) {
          const bar = document.createElement("span");
          bar.className = "hal-wave-bar";
          bar.style.height = `${14 + (i % 4) * 6}px`;
          halWave.appendChild(bar);
        }

        halFigure.addEventListener("mousemove", (event) => {
          const rect = halFigure.getBoundingClientRect();
          const xRatio = (event.clientX - rect.left) / rect.width;
          const yRatio = 1 - ((event.clientY - rect.top) / rect.height);
          Array.from(halWave.children).forEach((bar, index) => {
            const wave = Math.sin((index / 2) + xRatio * Math.PI * 2);
            const height = 12 + (wave + 1) * 10 + yRatio * 18;
            bar.style.height = `${Math.max(10, height)}px`;
            bar.style.opacity = `${0.5 + yRatio * 0.45}`;
          });
        });

        halFigure.addEventListener("mouseleave", () => {
          Array.from(halWave.children).forEach((bar, index) => {
            bar.style.height = `${14 + (index % 4) * 6}px`;
            bar.style.opacity = "0.8";
          });
        });
      }

      const chapterRail = document.getElementById("originsChapterRail");
      if (chapterRail) {
        const chapterLinks = Array.from(chapterRail.querySelectorAll("a"));
        const chapterSections = chapterLinks
          .map((link) => document.querySelector(link.getAttribute("href")))
          .filter(Boolean);

        const setActiveChapter = (id) => {
          chapterLinks.forEach((link) => {
            const isActive = link.getAttribute("href") === `#${id}`;
            link.classList.toggle("ll-step-active", isActive);
            if (isActive) link.setAttribute("aria-current", "location");
            else link.removeAttribute("aria-current");
          });
        };

        if ("IntersectionObserver" in window) {
          const observer = new IntersectionObserver(
            (entries) => {
              const visible = entries
                .filter((entry) => entry.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
              if (visible) setActiveChapter(visible.target.id);
            },
            { rootMargin: "-15% 0px -70% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] }
          );
          chapterSections.forEach((section) => observer.observe(section));
        }

        // Scroll progress indicator along the bottom edge of the chapter rail
        const updateRailProgress = () => {
          const mainEl = document.querySelector(".origins-main");
          if (!mainEl) return;
          const rect = mainEl.getBoundingClientRect();
          const total = Math.max(1, rect.height - window.innerHeight * 0.5);
          const progressed = Math.min(1, Math.max(0, -rect.top / total));
          chapterRail.style.setProperty("--rail-progress", `${(progressed * 100).toFixed(1)}%`);
        };
        window.addEventListener("scroll", updateRailProgress, { passive: true });
        window.addEventListener("resize", updateRailProgress, { passive: true });
        updateRailProgress();

        // Smooth scroll-reveal for chapter cards (skipped if reduced-motion is on)
        if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          document.body.classList.add("origins-reveal-ready");
          const revealObserver = new IntersectionObserver(
            (entries, obs) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  entry.target.classList.add("is-visible");
                  obs.unobserve(entry.target);
                }
              });
            },
            { rootMargin: "0px 0px -6% 0px", threshold: 0.04 }
          );
          document.querySelectorAll(".origins-section").forEach((sec) => {
            const rect = sec.getBoundingClientRect();
            if (rect.top < window.innerHeight) sec.classList.add("is-visible");
            else revealObserver.observe(sec);
          });
        }
      }
    })();
