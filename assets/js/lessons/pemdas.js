    (function () {
      /* ── 1. Jump-bar active step tracking ─────────────────── */
      const stepLinks = Array.prototype.slice.call(document.querySelectorAll('.pem-steps-nav a'));
      stepLinks.forEach(function (link) {
        link.addEventListener('click', function () {
          stepLinks.forEach(function (a) { a.classList.remove('ll-step-active'); });
          link.classList.add('ll-step-active');
        });
      });

      /* ── 2. Lab 1 · Interactive Expression Funnel ─────────── */
      const funnelPresets = [
        {
          id: 'classic',
          label: '6 + 3 × (8 - 4)² ÷ 2',
          answer: 30,
          steps: [
            {
              before: '6 + 3 × ', focus: '(8 - 4)', after: '² ÷ 2',
              stage: 'P',
              correctOp: '8 - 4',
              options: [
                { label: '6 + 3', trap: 'Wait! Addition is in the AS tier at the very end. Look for Parentheses (P) first.' },
                { label: '8 - 4', correct: true, explain: 'Spot on! Parentheses (P) come first: 8 - 4 = 4.' },
                { label: '(8 - 4)²', trap: 'Simplify inside the parentheses (8 - 4) before applying the exponent outside.' },
                { label: '3 × (8 - 4)', trap: 'Finish inside the parentheses and evaluate the exponent before multiplying.' }
              ]
            },
            {
              before: '6 + 3 × ', focus: '4²', after: ' ÷ 2',
              stage: 'E',
              correctOp: '4²',
              options: [
                { label: '6 + 3', trap: 'Addition waits until the AS tier. Check for Exponents (E) first!' },
                { label: '3 × 4', trap: 'Careful! The exponent applies to 4 before you multiply by 3.' },
                { label: '4²', correct: true, explain: 'Correct! Exponents (E) come before multiply/divide: 4² = 16.' },
                { label: '4 ÷ 2', trap: 'Evaluate the exponent 4² = 16 before dividing.' }
              ]
            },
            {
              before: '6 + ', focus: '3 × 16', after: ' ÷ 2',
              stage: 'MD',
              correctOp: '3 × 16',
              options: [
                { label: '6 + 3', trap: 'Multiply and divide before adding!' },
                { label: '3 × 16', correct: true, explain: 'Nice! Multiply and divide go left to right: 3 × 16 = 48.' },
                { label: '16 ÷ 2', trap: 'Multiplication and division are tied — work left to right starting with 3 × 16.' }
              ]
            },
            {
              before: '6 + ', focus: '48 ÷ 2', after: '',
              stage: 'MD',
              correctOp: '48 ÷ 2',
              options: [
                { label: '6 + 48', trap: 'Division beats addition! Divide 48 ÷ 2 before adding 6.' },
                { label: '48 ÷ 2', correct: true, explain: 'Correct! Division comes before addition: 48 ÷ 2 = 24.' }
              ]
            },
            {
              before: '', focus: '6 + 24', after: '',
              stage: 'AS',
              correctOp: '6 + 24',
              options: [
                { label: '6 + 24', correct: true, explain: 'Final step! 6 + 24 = 30. Funnel complete!' }
              ]
            }
          ]
        },
        {
          id: 'ltr-trap',
          label: '18 ÷ 3 × 2 + 4',
          answer: 16,
          steps: [
            {
              before: '', focus: '18 ÷ 3', after: ' × 2 + 4',
              stage: 'MD',
              correctOp: '18 ÷ 3',
              options: [
                { label: '18 ÷ 3', correct: true, explain: 'Yes! Division and multiplication are tied in priority, so we go left to right: 18 ÷ 3 = 6.' },
                { label: '3 × 2', trap: 'Classic PEMDAS trap! M does not beat D — they are tied. Since ÷ is on the left, do 18 ÷ 3 first.' },
                { label: '2 + 4', trap: 'Addition happens last after all multiplication and division.' }
              ]
            },
            {
              before: '', focus: '6 × 2', after: ' + 4',
              stage: 'MD',
              correctOp: '6 × 2',
              options: [
                { label: '6 × 2', correct: true, explain: 'Correct! Multiply before adding: 6 × 2 = 12.' },
                { label: '2 + 4', trap: 'Complete multiplication (6 × 2) before addition.' }
              ]
            },
            {
              before: '', focus: '12 + 4', after: '',
              stage: 'AS',
              correctOp: '12 + 4',
              options: [
                { label: '12 + 4', correct: true, explain: 'Final step: 12 + 4 = 16!' }
              ]
            }
          ]
        },
        {
          id: 'inner-exp',
          label: '20 - (3 + 2²) × 2',
          answer: 6,
          steps: [
            {
              before: '20 - (3 + ', focus: '2²', after: ') × 2',
              stage: 'P',
              correctOp: '2²',
              options: [
                { label: '3 + 2', trap: 'Inside parentheses, PEMDAS still applies! Evaluate the exponent 2² before adding 3.' },
                { label: '2²', correct: true, explain: 'Great eye! Inside the parentheses (3 + 2²), exponents come before addition: 2² = 4.' },
                { label: '20 - 3', trap: 'Solve the parentheses and multiplication before the subtraction outside.' }
              ]
            },
            {
              before: '20 - ', focus: '(3 + 4)', after: ' × 2',
              stage: 'P',
              correctOp: '3 + 4',
              options: [
                { label: '3 + 4', correct: true, explain: 'Finish the parentheses: 3 + 4 = 7.' },
                { label: '4 × 2', trap: 'Finish the addition inside the parentheses before multiplying outside.' }
              ]
            },
            {
              before: '20 - ', focus: '7 × 2', after: '',
              stage: 'MD',
              correctOp: '7 × 2',
              options: [
                { label: '20 - 7', trap: 'Multiply 7 × 2 before subtracting from 20!' },
                { label: '7 × 2', correct: true, explain: 'Correct! Multiply before subtracting: 7 × 2 = 14.' }
              ]
            },
            {
              before: '', focus: '20 - 14', after: '',
              stage: 'AS',
              correctOp: '20 - 14',
              options: [
                { label: '20 - 14', correct: true, explain: 'Subtract last: 20 - 14 = 6.' }
              ]
            }
          ]
        },
        {
          id: 'div-group',
          label: '24 ÷ (6 ÷ 2) - 1',
          answer: 7,
          steps: [
            {
              before: '24 ÷ ', focus: '(6 ÷ 2)', after: ' - 1',
              stage: 'P',
              correctOp: '6 ÷ 2',
              options: [
                { label: '24 ÷ 6', trap: 'Normally division goes left to right, but the parentheses force (6 ÷ 2) to go first!' },
                { label: '6 ÷ 2', correct: true, explain: 'Exactly! Parentheses override left-to-right order: 6 ÷ 2 = 3.' },
                { label: '2 - 1', trap: 'Parentheses and division come before subtraction.' }
              ]
            },
            {
              before: '', focus: '24 ÷ 3', after: ' - 1',
              stage: 'MD',
              correctOp: '24 ÷ 3',
              options: [
                { label: '24 ÷ 3', correct: true, explain: 'Divide before subtracting: 24 ÷ 3 = 8.' },
                { label: '3 - 1', trap: 'Do division (24 ÷ 3) before subtraction.' }
              ]
            },
            {
              before: '', focus: '8 - 1', after: '',
              stage: 'AS',
              correctOp: '8 - 1',
              options: [
                { label: '8 - 1', correct: true, explain: 'Final step: 8 - 1 = 7!' }
              ]
            }
          ]
        },
        {
          id: 'powers-md',
          label: '5 × 2³ - 12 ÷ 4',
          answer: 37,
          steps: [
            {
              before: '5 × ', focus: '2³', after: ' - 12 ÷ 4',
              stage: 'E',
              correctOp: '2³',
              options: [
                { label: '5 × 2', trap: 'Never multiply the base before applying its exponent! Evaluate 2³ = 8 first.' },
                { label: '2³', correct: true, explain: 'Correct! Exponents first: 2 × 2 × 2 = 8.' },
                { label: '12 ÷ 4', trap: 'Evaluate exponents (E) before the MD tier.' }
              ]
            },
            {
              before: '', focus: '5 × 8', after: ' - 12 ÷ 4',
              stage: 'MD',
              correctOp: '5 × 8',
              options: [
                { label: '5 × 8', correct: true, explain: 'Leftmost MD operation first: 5 × 8 = 40.' },
                { label: '8 - 12', trap: 'Subtraction waits until all multiplication and division are finished.' },
                { label: '12 ÷ 4', trap: 'Work multiplication and division from left to right: do 5 × 8 first.' }
              ]
            },
            {
              before: '40 - ', focus: '12 ÷ 4', after: '',
              stage: 'MD',
              correctOp: '12 ÷ 4',
              options: [
                { label: '40 - 12', trap: 'Division beats subtraction! Calculate 12 ÷ 4 first.' },
                { label: '12 ÷ 4', correct: true, explain: 'Correct! 12 ÷ 4 = 3.' }
              ]
            },
            {
              before: '', focus: '40 - 3', after: '',
              stage: 'AS',
              correctOp: '40 - 3',
              options: [
                { label: '40 - 3', correct: true, explain: 'Final step: 40 - 3 = 37!' }
              ]
            }
          ]
        },
        {
          id: 'paren-power-ltr',
          label: '(10 - 6)² ÷ 2 × 3',
          answer: 24,
          steps: [
            {
              before: '', focus: '(10 - 6)', after: '² ÷ 2 × 3',
              stage: 'P',
              correctOp: '10 - 6',
              options: [
                { label: '10 - 6', correct: true, explain: 'Parentheses first: 10 - 6 = 4.' },
                { label: '6²', trap: 'The exponent ² is outside the parentheses, so subtract 10 - 6 first.' },
                { label: '2 × 3', trap: 'Start with Parentheses (P), not multiplication at the right end.' }
              ]
            },
            {
              before: '', focus: '4²', after: ' ÷ 2 × 3',
              stage: 'E',
              correctOp: '4²',
              options: [
                { label: '4²', correct: true, explain: 'Exponents second: 4² = 16.' },
                { label: '4 ÷ 2', trap: 'Apply the exponent 4² before dividing by 2.' }
              ]
            },
            {
              before: '', focus: '16 ÷ 2', after: ' × 3',
              stage: 'MD',
              correctOp: '16 ÷ 2',
              options: [
                { label: '16 ÷ 2', correct: true, explain: 'Division and multiplication are tied — go left to right: 16 ÷ 2 = 8.' },
                { label: '2 × 3', trap: 'Trap alert! Do not multiply 2 × 3 first; division is on the left, so 16 ÷ 2 goes first.' }
              ]
            },
            {
              before: '', focus: '8 × 3', after: '',
              stage: 'MD',
              correctOp: '8 × 3',
              options: [
                { label: '8 × 3', correct: true, explain: 'Final step: 8 × 3 = 24!' }
              ]
            }
          ]
        }
      ];

      let currentPresetIndex = 0;
      let currentFunnelStep = 0;
      let funnelMode = 'find'; // 'find' or 'step'

      const funnelPresetsEl = document.getElementById('funnel-presets');
      const funnelStepStatusEl = document.getElementById('funnel-step-status');
      const funnelTierBadgeEl = document.getElementById('funnel-tier-badge');
      const funnelOpChipsEl = document.getElementById('funnel-op-chips');
      const funnelStackEl = document.getElementById('funnel-stack');
      const funnelCoachMsgEl = document.getElementById('funnel-coach-msg');
      const funnelStepBtn = document.getElementById('funnel-step-btn');
      const funnelAllBtn = document.getElementById('funnel-all-btn');
      const funnelResetBtn = document.getElementById('funnel-reset-btn');
      const modeFindBtn = document.getElementById('funnel-mode-find');
      const modeStepBtn = document.getElementById('funnel-mode-step');

      function renderFunnelPresets() {
        funnelPresetsEl.innerHTML = '';
        funnelPresets.forEach(function (preset, idx) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pem-preset-chip' + (idx === currentPresetIndex ? ' active' : '');
          btn.textContent = preset.label;
          btn.addEventListener('click', function () {
            currentPresetIndex = idx;
            currentFunnelStep = 0;
            renderFunnelPresets();
            renderFunnel();
          });
          funnelPresetsEl.appendChild(btn);
        });
      }

      function renderFunnel() {
        const preset = funnelPresets[currentPresetIndex];
        const totalSteps = preset.steps.length;
        const isDone = currentFunnelStep >= totalSteps;

        // Status header & badge
        if (isDone) {
          funnelStepStatusEl.textContent = 'Completed all ' + totalSteps + ' steps · Final value = ' + preset.answer;
          funnelTierBadgeEl.textContent = 'DONE · ' + preset.answer;
          funnelTierBadgeEl.setAttribute('data-stage', 'DONE');
        } else {
          const stepObj = preset.steps[currentFunnelStep];
          funnelStepStatusEl.textContent = 'Step ' + (currentFunnelStep + 1) + ' of ' + totalSteps +
            (funnelMode === 'find' ? ' · Click the operation that goes next' : ' · Ready to evaluate next tier');
          funnelTierBadgeEl.textContent = 'Tier: ' + stepObj.stage;
          funnelTierBadgeEl.setAttribute('data-stage', stepObj.stage);
        }

        // Operation chips for interactive "Click Next Operation" mode
        funnelOpChipsEl.innerHTML = '';
        if (isDone) {
          const doneSpan = document.createElement('span');
          doneSpan.className = 'pem-math';
          doneSpan.textContent = preset.label + ' = ' + preset.answer;
          funnelOpChipsEl.appendChild(doneSpan);
        } else {
          const stepObj = preset.steps[currentFunnelStep];
          stepObj.options.forEach(function (opt) {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'pem-op-btn';
            chip.textContent = opt.label;
            chip.addEventListener('click', function () {
              if (opt.correct) {
                chip.classList.add('correct-flash');
                funnelCoachMsgEl.className = 'pem-coach-msg good';
                funnelCoachMsgEl.textContent = opt.explain;
                setTimeout(function () {
                  currentFunnelStep += 1;
                  renderFunnel();
                }, 360);
              } else {
                chip.classList.add('wrong-flash');
                funnelCoachMsgEl.className = 'pem-coach-msg warn';
                funnelCoachMsgEl.textContent = opt.trap;
              }
            });
            funnelOpChipsEl.appendChild(chip);
          });
        }

        // Render funnel rows up to currentFunnelStep
        funnelStackEl.innerHTML = '';
        for (let s = 0; s <= Math.min(currentFunnelStep, totalSteps - 1); s++) {
          const st = preset.steps[s];
          const row = document.createElement('div');
          const widthPct = Math.max(54, 100 - s * (40 / Math.max(1, totalSteps)));
          row.className = 'pem-funnel-row' + (s === currentFunnelStep && !isDone ? ' is-current' : '');
          row.style.setProperty('--funnel-w', widthPct.toFixed(1) + '%');

          const expr = document.createElement('div');
          expr.className = 'pem-funnel-expr';
          const beforeNode = document.createTextNode(st.before);
          const focusSpan = document.createElement('span');
          focusSpan.className = 'pem-funnel-focus';
          focusSpan.textContent = st.focus;
          const afterNode = document.createTextNode(st.after);
          expr.appendChild(beforeNode);
          expr.appendChild(focusSpan);
          expr.appendChild(afterNode);

          const badge = document.createElement('span');
          badge.className = 'pem-funnel-badge';
          badge.setAttribute('data-stage', st.stage);
          badge.textContent = st.stage;

          row.appendChild(expr);
          row.appendChild(badge);
          funnelStackEl.appendChild(row);
        }

        if (isDone) {
          const finalRow = document.createElement('div');
          finalRow.className = 'pem-funnel-row is-final';
          finalRow.style.setProperty('--funnel-w', '46%');
          const finalExpr = document.createElement('div');
          finalExpr.className = 'pem-funnel-expr';
          finalExpr.textContent = '= ' + preset.answer;
          finalRow.appendChild(finalExpr);
          funnelStackEl.appendChild(finalRow);
        }

        funnelStepBtn.disabled = isDone;
        funnelAllBtn.disabled = isDone;
      }

      funnelStepBtn.addEventListener('click', function () {
        const preset = funnelPresets[currentPresetIndex];
        if (currentFunnelStep < preset.steps.length) {
          const stepObj = preset.steps[currentFunnelStep];
          const correctOpt = stepObj.options.find(function (o) { return o.correct; });
          funnelCoachMsgEl.className = 'pem-coach-msg good';
          funnelCoachMsgEl.textContent = correctOpt ? correctOpt.explain : '';
          currentFunnelStep += 1;
          renderFunnel();
        }
      });

      funnelAllBtn.addEventListener('click', function () {
        const preset = funnelPresets[currentPresetIndex];
        currentFunnelStep = preset.steps.length;
        funnelCoachMsgEl.className = 'pem-coach-msg good';
        funnelCoachMsgEl.textContent = 'Full funnel revealed! Notice how each line evaluates exactly one operation until ' + preset.answer + ' remains.';
        renderFunnel();
      });

      funnelResetBtn.addEventListener('click', function () {
        currentFunnelStep = 0;
        funnelCoachMsgEl.className = 'pem-coach-msg';
        funnelCoachMsgEl.textContent = 'Funnel reset. Click the operation chip that goes first or step forward.';
        renderFunnel();
      });

      modeFindBtn.addEventListener('click', function () {
        funnelMode = 'find';
        modeFindBtn.classList.add('active');
        modeStepBtn.classList.remove('active');
        renderFunnel();
      });

      modeStepBtn.addEventListener('click', function () {
        funnelMode = 'step';
        modeStepBtn.classList.add('active');
        modeFindBtn.classList.remove('active');
        renderFunnel();
      });

      renderFunnelPresets();
      renderFunnel();

      /* ── 3. Lab 2 · Parentheses Power Lab ─────────────────── */
      const parenBases = [
        {
          id: 'base-1',
          label: '2 + 3 × 4 - 1',
          variants: [
            {
              tag: 'No parentheses',
              expr: '2 + 3 × 4 - 1',
              steps: ['2 + 12 - 1', '14 - 1', '13'],
              value: 13,
              note: 'Multiplication 3 × 4 = 12 goes first, then left-to-right addition and subtraction.'
            },
            {
              tag: 'Group first addition',
              expr: '(2 + 3) × 4 - 1',
              steps: ['5 × 4 - 1', '20 - 1', '19'],
              value: 19,
              note: 'Parentheses force 2 + 3 = 5 before multiplying by 4.'
            },
            {
              tag: 'Group last subtraction',
              expr: '2 + 3 × (4 - 1)',
              steps: ['2 + 3 × 3', '2 + 9', '11'],
              value: 11,
              note: 'Parentheses force 4 - 1 = 3 first, then 3 × 3 = 9, then 2 + 9 = 11.'
            },
            {
              tag: 'Group both ends',
              expr: '(2 + 3) × (4 - 1)',
              steps: ['5 × (4 - 1)', '5 × 3', '15'],
              value: 15,
              note: 'Both groupings evaluate first (5 and 3), then multiply to make 15.'
            }
          ]
        },
        {
          id: 'base-2',
          label: '24 ÷ 6 ÷ 2 + 1',
          variants: [
            {
              tag: 'No parentheses (Left-to-Right)',
              expr: '24 ÷ 6 ÷ 2 + 1',
              steps: ['4 ÷ 2 + 1', '2 + 1', '3'],
              value: 3,
              note: 'Left-to-right division: 24 ÷ 6 = 4, then 4 ÷ 2 = 2, then 2 + 1 = 3.'
            },
            {
              tag: 'Group middle division',
              expr: '24 ÷ (6 ÷ 2) + 1',
              steps: ['24 ÷ 3 + 1', '8 + 1', '9'],
              value: 9,
              note: 'Grouping (6 ÷ 2) = 3 changes the divisor so 24 ÷ 3 = 8, then + 1 = 9.'
            },
            {
              tag: 'Group divisor + addition',
              expr: '24 ÷ (6 ÷ 2 + 1)',
              steps: ['24 ÷ (3 + 1)', '24 ÷ 4', '6'],
              value: 6,
              note: 'Inside parentheses, 6 ÷ 2 = 3 and 3 + 1 = 4; then 24 ÷ 4 = 6.'
            },
            {
              tag: 'Group first division + 1',
              expr: '(24 ÷ 6) ÷ (2 + 1)',
              steps: ['4 ÷ (2 + 1)', '4 ÷ 3', '4/3 ≈ 1.33'],
              value: 1.33,
              displayValue: '4/3',
              note: 'Grouping both (24 ÷ 6 = 4) and (2 + 1 = 3) produces the fraction 4/3!'
            }
          ]
        },
        {
          id: 'base-3',
          label: '12 - 4 × 2 + 3',
          variants: [
            {
              tag: 'No parentheses',
              expr: '12 - 4 × 2 + 3',
              steps: ['12 - 8 + 3', '4 + 3', '7'],
              value: 7,
              note: 'Multiply 4 × 2 = 8 first, then go left to right: 12 - 8 = 4, then 4 + 3 = 7.'
            },
            {
              tag: 'Group first subtraction',
              expr: '(12 - 4) × 2 + 3',
              steps: ['8 × 2 + 3', '16 + 3', '19'],
              value: 19,
              note: 'Parentheses make 12 - 4 = 8 happen before multiplying by 2.'
            },
            {
              tag: 'Group product & sum',
              expr: '12 - (4 × 2 + 3)',
              steps: ['12 - (8 + 3)', '12 - 11', '1'],
              value: 1,
              note: 'Everything inside (4 × 2 + 3) becomes 11, which is subtracted from 12.'
            },
            {
              tag: 'Two grouped pairs',
              expr: '(12 - 4) × (2 + 3)',
              steps: ['8 × (2 + 3)', '8 × 5', '40'],
              value: 40,
              note: 'Both parentheses evaluate first (8 and 5), then 8 × 5 = 40.'
            }
          ]
        }
      ];

      const parenChallenges = [
        { baseIdx: 0, targetVal: 19, targetLabel: '19', prompt: 'In 2 + 3 × 4 - 1, click the parenthesis placement that equals 19.' },
        { baseIdx: 0, targetVal: 11, targetLabel: '11', prompt: 'In 2 + 3 × 4 - 1, click the parenthesis placement that equals 11.' },
        { baseIdx: 1, targetVal: 9,  targetLabel: '9',  prompt: 'In 24 ÷ 6 ÷ 2 + 1, click the parenthesis placement that equals 9.' },
        { baseIdx: 1, targetVal: 6,  targetLabel: '6',  prompt: 'In 24 ÷ 6 ÷ 2 + 1, click the parenthesis placement that equals 6.' },
        { baseIdx: 2, targetVal: 40, targetLabel: '40', prompt: 'In 12 - 4 × 2 + 3, click the parenthesis placement that equals 40.' },
        { baseIdx: 2, targetVal: 1,  targetLabel: '1',  prompt: 'In 12 - 4 × 2 + 3, click the parenthesis placement that equals 1.' }
      ];

      let currentBaseIdx = 0;
      let activeVariantIdx = 0;
      let challengeIdx = 0;
      let challengeHits = 0;
      let challengeTries = 0;

      const parenBaseBarEl = document.getElementById('paren-base-bar');
      const parenCardsGridEl = document.getElementById('paren-cards-grid');
      const parenBarsEl = document.getElementById('paren-bars');
      const parenChallengePromptEl = document.getElementById('paren-challenge-prompt');
      const parenChallengeFeedbackEl = document.getElementById('paren-challenge-feedback');
      const parenChallengeScoreEl = document.getElementById('paren-challenge-score');
      const parenNextChallengeBtn = document.getElementById('paren-next-challenge');

      function renderParenLab() {
        const base = parenBases[currentBaseIdx];

        parenBaseBarEl.innerHTML = '';
        parenBases.forEach(function (b, idx) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pem-preset-chip' + (idx === currentBaseIdx ? ' active' : '');
          btn.textContent = b.label;
          btn.addEventListener('click', function () {
            currentBaseIdx = idx;
            activeVariantIdx = 0;
            renderParenLab();
          });
          parenBaseBarEl.appendChild(btn);
        });

        parenCardsGridEl.innerHTML = '';
        const maxVal = Math.max.apply(null, base.variants.map(function (v) { return v.value; }));

        base.variants.forEach(function (v, vIdx) {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'pem-paren-card' + (vIdx === activeVariantIdx ? ' active' : '');
          const shownVal = v.displayValue || String(v.value);
          card.innerHTML =
            '<div class="pem-paren-card-top">' +
              '<span class="pem-paren-label">' + v.tag + '</span>' +
              '<span class="pem-paren-val">= ' + shownVal + '</span>' +
            '</div>' +
            '<div class="pem-math">' + v.expr + '</div>' +
            '<div class="pem-paren-steps">&rarr; ' + v.steps.join(' &rarr; ') + '</div>' +
            '<div class="pem-note">' + v.note + '</div>';

          card.addEventListener('click', function () {
            activeVariantIdx = vIdx;
            checkParenChallenge(currentBaseIdx, v);
            renderParenLab();
          });
          parenCardsGridEl.appendChild(card);
        });

        parenBarsEl.innerHTML = '';
        base.variants.forEach(function (v) {
          const row = document.createElement('div');
          row.className = 'pem-bar-row';
          const pct = Math.max(8, Math.round((v.value / maxVal) * 100));
          const shownVal = v.displayValue || String(v.value);
          row.innerHTML =
            '<span class="pem-math" style="font-size:0.8rem;">' + v.expr + '</span>' +
            '<div class="pem-bar-track"><div class="pem-bar-fill" style="width:' + pct + '%;"></div></div>' +
            '<strong class="pem-math" style="text-align:right;font-size:0.84rem;">' + shownVal + '</strong>';
          parenBarsEl.appendChild(row);
        });
      }

      function syncChallengePrompt() {
        const ch = parenChallenges[challengeIdx % parenChallenges.length];
        parenChallengePromptEl.textContent = 'Target Challenge: ' + ch.prompt;
      }

      function checkParenChallenge(baseIdx, variant) {
        const ch = parenChallenges[challengeIdx % parenChallenges.length];
        if (baseIdx !== ch.baseIdx) return;
        challengeTries += 1;
        if (variant.value === ch.targetVal) {
          challengeHits += 1;
          parenChallengeFeedbackEl.textContent = 'Target hit! ' + variant.expr + ' evaluates to ' + ch.targetLabel + '. ' + variant.note;
        } else {
          parenChallengeFeedbackEl.textContent = 'That placement gives ' + (variant.displayValue || variant.value) + '. Try another grouping to hit ' + ch.targetLabel + '!';
        }
        parenChallengeScoreEl.textContent = challengeHits + '/' + challengeTries;
      }

      parenNextChallengeBtn.addEventListener('click', function () {
        challengeIdx = (challengeIdx + 1) % parenChallenges.length;
        const ch = parenChallenges[challengeIdx];
        currentBaseIdx = ch.baseIdx;
        activeVariantIdx = 0;
        syncChallengePrompt();
        parenChallengeFeedbackEl.textContent = 'Click the card above whose parenthesis placement produces the target value.';
        renderParenLab();
      });

      syncChallengePrompt();
      renderParenLab();

      /* ── 4. Interactive Check (8 problems) ────────────────── */
      const problems = [
        { expression: '18 / 3 x 2', answer: 12, choices: [3, 6, 12, 18], feedback: 'Division and multiplication are tied. Move left to right: 18 / 3 = 6, then 6 x 2 = 12.' },
        { expression: '4 + 5 x 3', answer: 19, choices: [27, 19, 15, 23], feedback: 'Multiply before adding: 5 x 3 = 15, then 4 + 15 = 19.' },
        { expression: '(7 + 2) x 4', answer: 36, choices: [15, 28, 36, 32], feedback: 'Parentheses come first: 7 + 2 = 9, then 9 x 4 = 36.' },
        { expression: '20 - 6 / 2', answer: 17, choices: [7, 17, 10, 14], feedback: 'Divide before subtracting: 6 / 2 = 3, then 20 - 3 = 17.' },
        { expression: '3 + 2^3 x 5', answer: 43, choices: [125, 43, 55, 35], feedback: 'Exponents before multiplication: 2^3 = 8, then 8 x 5 = 40, then 3 + 40 = 43.' },
        { expression: '24 - 8 + 4', answer: 20, choices: [12, 20, 16, 28], feedback: 'Subtraction and addition are tied! Move left to right: 24 - 8 = 16, then 16 + 4 = 20.' },
        { expression: '(10 - 4)^2 / 9', answer: 4, choices: [4, 6, 9, 12], feedback: 'Parentheses first (10 - 4 = 6), then exponent (6^2 = 36), then divide (36 / 9 = 4).' },
        { expression: '36 / (2 x 3) + 5', answer: 11, choices: [59, 11, 6, 17], feedback: 'Parentheses first (2 x 3 = 6), then divide (36 / 6 = 6), then add (6 + 5 = 11).' }
      ];

      const expression = document.getElementById('pem-expression');
      const options = document.getElementById('pem-options');
      const feedback = document.getElementById('pem-feedback');
      const score = document.getElementById('pem-score');
      const next = document.getElementById('pem-next');
      let index = 0;
      let correct = 0;
      let attempted = 0;
      let locked = false;

      function renderProblem() {
        const item = problems[index % problems.length];
        locked = false;
        expression.textContent = item.expression;
        options.innerHTML = '';
        feedback.textContent = 'Solve the expression, then choose the correct value.';
        item.choices.forEach(function (choice) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'pem-choice';
          button.textContent = choice;
          button.addEventListener('click', function () {
            if (locked) return;
            locked = true;
            attempted += 1;
            if (choice === item.answer) {
              correct += 1;
              button.classList.add('correct');
              feedback.textContent = 'Correct. ' + item.feedback;
            } else {
              button.classList.add('wrong');
              Array.prototype.forEach.call(options.children, function (option) {
                if (Number(option.textContent) === item.answer) option.classList.add('correct');
              });
              feedback.textContent = 'Not quite. ' + item.feedback;
            }
            score.textContent = correct + '/' + attempted;
          });
          options.appendChild(button);
        });
        score.textContent = correct + '/' + attempted;
      }

      next.addEventListener('click', function () {
        index += 1;
        renderProblem();
      });
      renderProblem();

      /* ── 5. Guided Practice (6 items with hints) ──────────── */
      document.querySelectorAll('.pem-practice-item').forEach(function (item) {
        const input = item.querySelector('input');
        const button = item.querySelector('.pem-check');
        const feedbackNode = item.querySelector('.pem-mini-feedback');
        button.addEventListener('click', function () {
          const raw = input.value.trim();
          const expected = Number(item.getAttribute('data-answer'));
          const actual = Number(raw);
          const hint = item.getAttribute('data-hint') || '';
          feedbackNode.className = 'pem-mini-feedback';
          if (raw !== '' && actual === expected) {
            feedbackNode.textContent = 'Correct!';
            feedbackNode.classList.add('ok');
            feedbackNode.title = hint;
          } else {
            feedbackNode.textContent = hint ? 'Try again · ' + hint : 'Try again';
            feedbackNode.classList.add('no');
          }
        });
        input.addEventListener('keydown', function (event) {
          if (event.key === 'Enter') button.click();
        });
      });
    })();
