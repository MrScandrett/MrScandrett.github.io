import {
  ALPHABET,
  BOMBE_INTERCEPTS,
  CAESAR_INTERCEPTS,
  ENGLISH_FREQ,
  ENIGMA_PRESETS,
  ENIGMA_ROTORS,
  QUIZ_QUESTIONS,
  RSA_PRESETS,
  bombeSearchChunk,
  bruteForceCaesar,
  caesarTransform,
  checkCribAlignment,
  createEnigmaConfig,
  encryptEnigmaChar,
  encryptEnigmaText,
  enigmaKeyspace,
  eveFactorAttack,
  findAllValidCribOffsets,
  generateRsaKeys,
  gradeQuiz,
  groupFiveLetters,
  letterFrequencies,
  positionsToString,
  rsaDecryptBlocks,
  rsaDecryptNumber,
  rsaEncryptNumber,
  rsaEncryptText,
  togglePlugPair,
} from './cryptography-enigma-engine.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';
const QWERTZ_ROWS = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'];
const PLUG_COLORS = [
  '#f5b841', '#38bdf8', '#f472b6', '#4ade80', '#a78bfa',
  '#fb923c', '#2dd4bf', '#f87171', '#facc15', '#818cf8',
];

function el(tag, attrs = {}, text = '') {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    node.setAttribute(k, String(v));
  }
  if (text) node.textContent = text;
  return node;
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    node.setAttribute(k, String(v));
  }
  if (text) node.textContent = text;
  return node;
}

function formatBigIntShort(val) {
  const s = val.toString();
  if (s.length <= 9) return Number(s).toLocaleString('en-US');
  const lead = `${s[0]}.${s.slice(1, 3)}`;
  return `${lead} x 10^${s.length - 1}`;
}

function initStudio() {
  const studio = document.getElementById('crypto-studio');
  if (!studio) return;

  /* ------------------------------------------------------------------------
   * Shared Challenges & Tab State
   * ------------------------------------------------------------------------ */
  const challengeFlags = {
    'caesar-crack': false,
    'enigma-reciprocal': false,
    'enigma-plugboard': false,
    'enigma-double-step': false,
    'bombe-stop': false,
    'rsa-eve-attack': false,
  };

  const tabBtns = Array.from(studio.querySelectorAll('[data-ce-tab]'));
  const tabPanels = new Map(
    Array.from(studio.querySelectorAll('[data-ce-panel]')).map((panel) => [panel.dataset.cePanel, panel]),
  );
  const challengePill = document.getElementById('ce-challenge-pill');
  const challengeDrawer = document.getElementById('ce-challenges-drawer');
  const challengeList = document.getElementById('ce-challenges-list');
  const challengeClose = document.getElementById('ce-challenges-close');

  let activeTab = 'enigma';
  let bombeRafId = null;

  function renderChallenges() {
    if (!challengePill || !challengeList) return;
    const total = Object.keys(challengeFlags).length;
    const doneCount = Object.values(challengeFlags).filter(Boolean).length;
    challengePill.textContent = `Challenges: ${doneCount} / ${total}`;
    challengePill.classList.toggle('is-complete', doneCount === total);

    const items = [
      ['caesar-crack', 'caesar', 'Crack a Caesar Intercept', 'Run Auto-Crack on an intercept and apply the winning shift.'],
      ['enigma-reciprocal', 'enigma', 'Prove Enigma Reciprocity', 'Encrypt 4+ letters, reset to your starting key, and decrypt them back.'],
      ['enigma-plugboard', 'enigma', 'Wire the Steckerbrett', 'Connect at least 2 plugboard pairs and encrypt a letter.'],
      ['enigma-double-step', 'enigma', 'Catch the Double-Step Anomaly', 'Load Double-Step Demo (ADU) and watch the middle rotor step twice.'],
      ['bombe-stop', 'bombe', 'Find a Bombe Stop', 'Align a crib with zero crashes and run the Bombe to crack the key.'],
      ['rsa-eve-attack', 'rsa', 'Break Small RSA as Eve', 'Encrypt a message, then run Eve\'s Factor N & Crack attack.'],
    ];

    challengeList.replaceChildren(...items.map(([id, tab, title, hint]) => {
      const done = challengeFlags[id];
      const card = el('div', { class: `ce-challenge-item${done ? ' is-done' : ''}` });
      const badge = el('span', { class: 'ce-challenge-badge', 'aria-hidden': 'true' }, done ? '✓' : '○');
      const body = el('div', { class: 'ce-challenge-copy' });
      body.append(el('strong', {}, title), el('p', {}, hint));
      const jump = el('button', { type: 'button', class: 'ce-mini-btn' }, done ? 'Done' : 'Open tab');
      jump.addEventListener('click', () => {
        switchTab(tab);
        toggleChallengesDrawer(false);
      });
      card.append(badge, body, jump);
      return card;
    }));
  }

  function unlockChallenge(id) {
    if (challengeFlags[id]) return;
    challengeFlags[id] = true;
    renderChallenges();
  }

  function toggleChallengesDrawer(force) {
    if (!challengeDrawer || !challengePill) return;
    const open = typeof force === 'boolean' ? force : challengeDrawer.hidden;
    challengeDrawer.hidden = !open;
    challengePill.setAttribute('aria-expanded', String(open));
  }

  if (challengePill) {
    challengePill.addEventListener('click', () => toggleChallengesDrawer());
  }
  if (challengeClose) {
    challengeClose.addEventListener('click', () => toggleChallengesDrawer(false));
  }

  function stopBombeLoop() {
    if (bombeRafId !== null) {
      cancelAnimationFrame(bombeRafId);
      bombeRafId = null;
    }
  }

  function switchTab(nextTab) {
    if (!tabPanels.has(nextTab)) return;
    if (activeTab === 'bombe' && nextTab !== 'bombe') {
      stopBombeLoop();
      updateBombeRunBtn(false);
    }
    activeTab = nextTab;
    for (const btn of tabBtns) {
      const isSelected = btn.dataset.ceTab === nextTab;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    }
    for (const [key, panel] of tabPanels.entries()) {
      panel.hidden = key !== nextTab;
    }
  }

  tabBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.ceTab));
    btn.addEventListener('keydown', (e) => {
      let targetIdx = -1;
      if (e.key === 'ArrowRight') targetIdx = (idx + 1) % tabBtns.length;
      else if (e.key === 'ArrowLeft') targetIdx = (idx + tabBtns.length - 1) % tabBtns.length;
      else if (e.key === 'Home') targetIdx = 0;
      else if (e.key === 'End') targetIdx = tabBtns.length - 1;
      if (targetIdx < 0) return;
      e.preventDefault();
      switchTab(tabBtns[targetIdx].dataset.ceTab);
      tabBtns[targetIdx].focus();
    });
  });

  /* ------------------------------------------------------------------------
   * Tab 1: Caesar Cipher & Frequency Breaker
   * ------------------------------------------------------------------------ */
  const caesarInterceptSel = document.getElementById('ce-caesar-intercept');
  const caesarCrackBtn = document.getElementById('ce-caesar-crack-btn');
  const caesarShiftRange = document.getElementById('ce-caesar-shift');
  const caesarShiftVal = document.getElementById('ce-caesar-shift-val');
  const caesarDecBtn = document.getElementById('ce-caesar-dec-btn');
  const caesarIncBtn = document.getElementById('ce-caesar-inc-btn');
  const caesarRot13Btn = document.getElementById('ce-caesar-rot13-btn');
  const caesarWheelSvg = document.getElementById('ce-caesar-wheel');
  const caesarFreqSvg = document.getElementById('ce-caesar-freq');
  const caesarPlainEl = document.getElementById('ce-caesar-plain');
  const caesarCipherEl = document.getElementById('ce-caesar-cipher');
  const caesarRepeatNote = document.getElementById('ce-caesar-repeat-note');
  const caesarCandidatesEl = document.getElementById('ce-caesar-candidates');

  let caesarWheelInnerGroup = null;
  let caesarWheelBadge = null;

  function buildCaesarWheel() {
    if (!caesarWheelSvg) return;
    caesarWheelSvg.replaceChildren();
    const cx = 120;
    const cy = 120;

    caesarWheelSvg.appendChild(svgEl('circle', {
      cx, cy, r: 112, fill: '#112128', stroke: '#4d737f', 'stroke-width': 2,
    }));
    caesarWheelSvg.appendChild(svgEl('circle', {
      cx, cy, r: 84, fill: '#172b34', stroke: '#f5b841', 'stroke-width': 1.5, 'stroke-opacity': 0.55,
    }));

    // Highlight top slot (A on outer ring)
    caesarWheelSvg.appendChild(svgEl('rect', {
      x: cx - 11, y: 5, width: 22, height: 50, rx: 5,
      fill: 'rgba(245, 184, 65, 0.16)', stroke: '#f5b841', 'stroke-width': 1.2,
    }));

    for (let i = 0; i < 26; i += 1) {
      const deg = (i * 360) / 26 - 90;
      const rad = (deg * Math.PI) / 180;
      const x = cx + Math.cos(rad) * 98;
      const y = cy + Math.sin(rad) * 98;
      caesarWheelSvg.appendChild(svgEl('text', {
        x: x.toFixed(1),
        y: (y + 3.5).toFixed(1),
        'text-anchor': 'middle',
        fill: i === 0 ? '#f5b841' : '#d6e7eb',
        'font-size': '10.5',
        'font-family': 'JetBrains Mono, monospace',
        'font-weight': '700',
      }, ALPHABET[i]));
    }

    caesarWheelInnerGroup = svgEl('g', { transform: 'rotate(0 120 120)' });
    for (let i = 0; i < 26; i += 1) {
      const deg = (i * 360) / 26 - 90;
      const rad = (deg * Math.PI) / 180;
      const x = cx + Math.cos(rad) * 69;
      const y = cy + Math.sin(rad) * 69;
      caesarWheelInnerGroup.appendChild(svgEl('text', {
        x: x.toFixed(1),
        y: (y + 3.5).toFixed(1),
        'text-anchor': 'middle',
        fill: '#2dd4bf',
        'font-size': '10',
        'font-family': 'JetBrains Mono, monospace',
        'font-weight': '700',
      }, ALPHABET[i]));
    }
    caesarWheelSvg.appendChild(caesarWheelInnerGroup);

    caesarWheelSvg.appendChild(svgEl('circle', {
      cx, cy, r: 44, fill: '#0c161b', stroke: 'rgba(148,198,206,0.3)', 'stroke-width': 1.5,
    }));
    caesarWheelSvg.appendChild(svgEl('text', {
      x: cx, y: cy - 8, 'text-anchor': 'middle', fill: '#9db8bf', 'font-size': '9', 'font-weight': '700',
    }, 'SHIFT'));
    caesarWheelBadge = svgEl('text', {
      x: cx, y: cy + 14, 'text-anchor': 'middle', fill: '#f5b841', 'font-size': '20',
      'font-family': 'JetBrains Mono, monospace', 'font-weight': '800',
    }, '+3');
    caesarWheelSvg.appendChild(caesarWheelBadge);
  }

  function renderCaesarFreqChart(text) {
    if (!caesarFreqSvg) return;
    const { percents } = letterFrequencies(text);
    const maxP = Math.max(16, ...percents, ...ENGLISH_FREQ);
    const w = 360;
    const h = 112;
    const padL = 8;
    const padB = 18;
    const padT = 14;
    const plotW = w - padL * 2;
    const plotH = h - padB - padT;
    const step = plotW / 26;

    caesarFreqSvg.replaceChildren();
    caesarFreqSvg.appendChild(svgEl('line', {
      x1: padL, y1: h - padB, x2: w - padL, y2: h - padB,
      stroke: 'rgba(148,198,206,0.3)', 'stroke-width': 1,
    }));

    for (let i = 0; i < 26; i += 1) {
      const x = padL + i * step + 1.5;
      const barW = Math.max(4, step - 3);
      const valH = (percents[i] / maxP) * plotH;
      const engY = h - padB - (ENGLISH_FREQ[i] / maxP) * plotH;

      if (valH > 0.5) {
        caesarFreqSvg.appendChild(svgEl('rect', {
          x: x.toFixed(1),
          y: (h - padB - valH).toFixed(1),
          width: barW.toFixed(1),
          height: valH.toFixed(1),
          rx: 1.5,
          fill: percents[i] >= 9 ? '#f5b841' : '#2dd4bf',
          opacity: '0.88',
        }));
      }

      // English reference tick
      caesarFreqSvg.appendChild(svgEl('line', {
        x1: x.toFixed(1), y1: engY.toFixed(1), x2: (x + barW).toFixed(1), y2: engY.toFixed(1),
        stroke: '#f8fafc', 'stroke-width': 1.4, 'stroke-opacity': 0.72,
      }));

      caesarFreqSvg.appendChild(svgEl('text', {
        x: (x + barW / 2).toFixed(1), y: h - 5, 'text-anchor': 'middle',
        fill: '#b1c8ce', 'font-size': '7.5', 'font-family': 'JetBrains Mono, monospace',
      }, ALPHABET[i]));
    }
  }

  function updateCaesarView() {
    if (!caesarShiftRange || !caesarPlainEl || !caesarCipherEl) return;
    const shift = parseInt(caesarShiftRange.value, 10) || 1;
    if (caesarShiftVal) caesarShiftVal.textContent = `+${shift}`;

    const plain = caesarPlainEl.value;
    const out = caesarTransform(plain, shift);
    caesarCipherEl.textContent = out || 'Type plaintext or load an intercept above.';

    if (caesarWheelInnerGroup) {
      const angle = -(shift * (360 / 26));
      caesarWheelInnerGroup.setAttribute('transform', `rotate(${angle.toFixed(2)} 120 120)`);
    }
    if (caesarWheelBadge) {
      caesarWheelBadge.textContent = `+${shift}`;
    }

    renderCaesarFreqChart(out);

    // Highlight repeated letters pattern preservation
    if (caesarRepeatNote) {
      const upper = plain.toUpperCase();
      const match = upper.match(/([A-Z])\1/);
      if (match) {
        const pair = match[0];
        const encPair = caesarTransform(pair, shift);
        caesarRepeatNote.textContent = `Pattern leak: "${pair}" stays doubled as "${encPair}". A -> ${ALPHABET[shift % 26]}.`;
      } else {
        caesarRepeatNote.textContent = `Current rule: A -> ${ALPHABET[shift % 26]} (inverse decrypt shift: +${26 - shift}).`;
      }
    }
  }

  function setCaesarShift(nextShift) {
    const wrapped = ((nextShift - 1 + 25) % 25) + 1;
    caesarShiftRange.value = String(wrapped);
    updateCaesarView();
  }

  if (caesarInterceptSel) {
    CAESAR_INTERCEPTS.forEach((item) => {
      caesarInterceptSel.appendChild(el('option', { value: item.id }, item.title));
    });
    caesarInterceptSel.addEventListener('change', () => {
      const item = CAESAR_INTERCEPTS.find((x) => x.id === caesarInterceptSel.value);
      if (!item) return;
      caesarPlainEl.value = item.ciphertext;
      caesarShiftRange.value = '1';
      updateCaesarView();
      if (caesarCandidatesEl) caesarCandidatesEl.replaceChildren();
    });
  }

  if (caesarShiftRange) caesarShiftRange.addEventListener('input', updateCaesarView);
  if (caesarPlainEl) caesarPlainEl.addEventListener('input', updateCaesarView);
  if (caesarDecBtn) caesarDecBtn.addEventListener('click', () => setCaesarShift(parseInt(caesarShiftRange.value, 10) - 1));
  if (caesarIncBtn) caesarIncBtn.addEventListener('click', () => setCaesarShift(parseInt(caesarShiftRange.value, 10) + 1));
  if (caesarRot13Btn) caesarRot13Btn.addEventListener('click', () => { caesarShiftRange.value = '13'; updateCaesarView(); });

  if (caesarCrackBtn && caesarCandidatesEl) {
    caesarCrackBtn.addEventListener('click', () => {
      const sourceText = caesarPlainEl.value.trim();
      if (!sourceText) return;
      const ranked = bruteForceCaesar(sourceText).slice(0, 5);
      caesarCandidatesEl.replaceChildren(...ranked.map((cand, idx) => {
        const row = el('button', {
          type: 'button',
          class: `ce-crack-row${idx === 0 ? ' is-best' : ''}`,
        });
        row.append(
          el('span', { class: 'ce-crack-meta' }, idx === 0 ? `Best · Decrypt +${cand.decryptShift}` : `Decrypt +${cand.decryptShift}`),
          el('span', { class: 'ce-crack-text' }, cand.plaintext.slice(0, 48)),
          el('span', { class: 'ce-crack-score' }, `χ² ${cand.score.toFixed(1)}`),
        );
        row.addEventListener('click', () => {
          caesarShiftRange.value = String(cand.decryptShift);
          updateCaesarView();
          if (idx === 0) unlockChallenge('caesar-crack');
        });
        return row;
      }));
    });
  }

  buildCaesarWheel();
  updateCaesarView();

  /* ------------------------------------------------------------------------
   * Tab 2: Enigma Machine Simulator
   * ------------------------------------------------------------------------ */
  let enigmaConfig = createEnigmaConfig(ENIGMA_PRESETS[0]);
  let enigmaStartPositions = [...enigmaConfig.positions];
  let enigmaInputHistory = '';
  let enigmaOutputHistory = '';
  let lastEncryptedOutputForReciprocity = '';
  let pendingPlugLetter = null;
  let releaseTimer = null;

  const enigmaPresetSel = document.getElementById('ce-enigma-preset');
  const rotorSelects = [0, 1, 2].map((i) => document.getElementById(`ce-rotor-sel-${i}`));
  const ringSelects = [0, 1, 2].map((i) => document.getElementById(`ce-ring-sel-${i}`));
  const reflectorSel = document.getElementById('ce-reflector-sel');
  const ringToggleBtn = document.getElementById('ce-enigma-ring-toggle');
  const ringsBar = document.getElementById('ce-enigma-rings-bar');
  const enigmaResetBtn = document.getElementById('ce-enigma-reset');
  const enigmaReciprocityBtn = document.getElementById('ce-enigma-reciprocity');
  const clearPlugsBtn = document.getElementById('ce-enigma-clear-plugs');
  const rotorValEls = [0, 1, 2].map((i) => document.getElementById(`ce-rotor-val-${i}`));
  const rotorNotchEls = [0, 1, 2].map((i) => document.getElementById(`ce-rotor-notch-${i}`));
  const rotorWindowEls = [0, 1, 2].map((i) => document.getElementById(`ce-rotor-box-${i}`));
  const svgPathEl = document.getElementById('ce-enigma-svg-path');
  const signalTextEl = document.getElementById('ce-signal-text');
  const lampboardEl = document.getElementById('ce-lampboard');
  const keyboardEl = document.getElementById('ce-keyboard');
  const batchInput = document.getElementById('ce-enigma-batch');
  const batchBtn = document.getElementById('ce-enigma-batch-btn');
  const inputTapeEl = document.getElementById('ce-enigma-input-tape');
  const outputTapeEl = document.getElementById('ce-enigma-output-tape');
  const plugboardGrid = document.getElementById('ce-plugboard-grid');
  const plugPairsList = document.getElementById('ce-plug-pairs-list');
  const plugStatusEl = document.getElementById('ce-plug-status');
  const keyspaceReadoutEl = document.getElementById('ce-keyspace-readout');

  const lampMap = {};
  const keyMap = {};
  const plugBtnMap = {};

  function populateRotorAndRingSelects() {
    rotorSelects.forEach((sel, idx) => {
      if (!sel) return;
      sel.replaceChildren(...Object.keys(ENIGMA_ROTORS).map((id) => el('option', { value: id }, id)));
      sel.value = enigmaConfig.rotors[idx];
      sel.addEventListener('change', () => {
        const chosen = sel.value;
        const otherIdx = enigmaConfig.rotors.findIndex((r, i) => i !== idx && r === chosen);
        if (otherIdx >= 0) {
          enigmaConfig.rotors[otherIdx] = enigmaConfig.rotors[idx];
          if (rotorSelects[otherIdx]) rotorSelects[otherIdx].value = enigmaConfig.rotors[otherIdx];
        }
        enigmaConfig.rotors[idx] = chosen;
        syncEnigmaUI();
      });
    });

    ringSelects.forEach((sel, idx) => {
      if (!sel) return;
      sel.replaceChildren(...Array.from({ length: 26 }, (_, n) => (
        el('option', { value: String(n) }, `${String(n + 1).padStart(2, '0')} (${ALPHABET[n]})`)
      )));
      sel.value = String(enigmaConfig.rings[idx]);
      sel.addEventListener('change', () => {
        enigmaConfig.rings[idx] = parseInt(sel.value, 10) || 0;
        syncEnigmaUI();
      });
    });
  }

  function renderSignalDiagram(trace = null) {
    if (!svgPathEl) return;
    svgPathEl.replaceChildren();

    const w = 680;
    const h = 114;
    const cols = [42, 146, 250, 354, 458, 594];
    const labels = [
      'KEY / LAMP',
      'STECKER',
      `R (${enigmaConfig.rotors[2]})`,
      `M (${enigmaConfig.rotors[1]})`,
      `L (${enigmaConfig.rotors[0]})`,
      `UKW-${enigmaConfig.reflector}`,
    ];

    // Top row: forward path (y = 29); Bottom row: return path (y = 85)
    const yTop = 29;
    const yBot = 85;

    // Connectors
    for (let i = 0; i < 5; i += 1) {
      svgPathEl.appendChild(svgEl('line', {
        x1: cols[i] + 18, y1: yTop, x2: cols[i + 1] - 18, y2: yTop,
        stroke: trace ? '#f5b841' : 'rgba(148,198,206,0.28)',
        'stroke-width': trace ? 2.2 : 1.3,
        'stroke-dasharray': trace ? '' : '3 3',
      }));
      svgPathEl.appendChild(svgEl('line', {
        x1: cols[i + 1] - 18, y1: yBot, x2: cols[i] + 18, y2: yBot,
        stroke: trace ? '#2dd4bf' : 'rgba(148,198,206,0.28)',
        'stroke-width': trace ? 2.2 : 1.3,
        'stroke-dasharray': trace ? '' : '3 3',
      }));
    }

    // Reflector U-turn arc on right
    svgPathEl.appendChild(svgEl('path', {
      d: `M ${cols[5]} ${yTop + 14} C ${cols[5] + 44} ${yTop + 14}, ${cols[5] + 44} ${yBot - 14}, ${cols[5]} ${yBot - 14}`,
      fill: 'none',
      stroke: trace ? '#f5b841' : 'rgba(148,198,206,0.32)',
      'stroke-width': trace ? 2.4 : 1.4,
    }));

    const fwdChars = trace ? trace.stages.slice(0, 6) : ['—', '—', '—', '—', '—', '—'];
    const bwdChars = trace
      ? [trace.stages[9], trace.stages[8], trace.stages[7], trace.stages[6], trace.stages[5]]
      : ['—', '—', '—', '—', '—'];

    for (let i = 0; i < 6; i += 1) {
      // Column label in middle
      svgPathEl.appendChild(svgEl('text', {
        x: cols[i], y: h / 2 + 3, 'text-anchor': 'middle',
        fill: '#9bb5bc', 'font-size': '9', 'font-family': 'JetBrains Mono, monospace', 'font-weight': '700',
      }, labels[i]));

      if (i < 5) {
        // Top pill
        svgPathEl.appendChild(svgEl('rect', {
          x: cols[i] - 16, y: yTop - 13, width: 32, height: 24, rx: 6,
          fill: trace ? 'rgba(245,184,65,0.16)' : '#101d23',
          stroke: trace ? '#f5b841' : 'rgba(148,198,206,0.3)',
          'stroke-width': 1.3,
        }));
        svgPathEl.appendChild(svgEl('text', {
          x: cols[i], y: yTop + 4, 'text-anchor': 'middle',
          fill: trace ? '#fde68a' : '#8aa5ad',
          'font-size': '12', 'font-family': 'JetBrains Mono, monospace', 'font-weight': '800',
        }, fwdChars[i]));

        // Bottom pill
        svgPathEl.appendChild(svgEl('rect', {
          x: cols[i] - 16, y: yBot - 13, width: 32, height: 24, rx: 6,
          fill: i === 0 && trace ? 'rgba(245,184,65,0.28)' : (trace ? 'rgba(45,212,191,0.14)' : '#101d23'),
          stroke: i === 0 && trace ? '#f5b841' : (trace ? '#2dd4bf' : 'rgba(148,198,206,0.3)'),
          'stroke-width': i === 0 && trace ? 2 : 1.3,
        }));
        svgPathEl.appendChild(svgEl('text', {
          x: cols[i], y: yBot + 4, 'text-anchor': 'middle',
          fill: i === 0 && trace ? '#fde68a' : (trace ? '#99f6e4' : '#8aa5ad'),
          'font-size': '12', 'font-family': 'JetBrains Mono, monospace', 'font-weight': '800',
        }, bwdChars[i]));
      } else {
        // Reflector single center-right pill
        svgPathEl.appendChild(svgEl('rect', {
          x: cols[5] - 18, y: yTop - 13, width: 36, height: 24, rx: 6,
          fill: trace ? 'rgba(245,184,65,0.22)' : '#101d23',
          stroke: trace ? '#f5b841' : 'rgba(148,198,206,0.3)',
          'stroke-width': 1.4,
        }));
        svgPathEl.appendChild(svgEl('text', {
          x: cols[5], y: yTop + 4, 'text-anchor': 'middle',
          fill: trace ? '#fde68a' : '#8aa5ad',
          'font-size': '12', 'font-family': 'JetBrains Mono, monospace', 'font-weight': '800',
        }, fwdChars[5]));

        svgPathEl.appendChild(svgEl('rect', {
          x: cols[5] - 18, y: yBot - 13, width: 36, height: 24, rx: 6,
          fill: trace ? 'rgba(45,212,191,0.18)' : '#101d23',
          stroke: trace ? '#2dd4bf' : 'rgba(148,198,206,0.3)',
          'stroke-width': 1.4,
        }));
        svgPathEl.appendChild(svgEl('text', {
          x: cols[5], y: yBot + 4, 'text-anchor': 'middle',
          fill: trace ? '#99f6e4' : '#8aa5ad',
          'font-size': '12', 'font-family': 'JetBrains Mono, monospace', 'font-weight': '800',
        }, fwdChars[5]));
      }
    }

    // Direction labels
    svgPathEl.appendChild(svgEl('text', {
      x: 8, y: 11, fill: '#f5b841', 'font-size': '8.5', 'font-weight': '700',
    }, 'FORWARD SIGNAL →'));
    svgPathEl.appendChild(svgEl('text', {
      x: 8, y: h - 3, fill: '#2dd4bf', 'font-size': '8.5', 'font-weight': '700',
    }, '← REFLECTED RETURN'));
  }

  function renderPlugboardUI() {
    if (!plugboardGrid) return;
    const colorByLetter = {};
    enigmaConfig.plugs.forEach((pair, idx) => {
      const col = PLUG_COLORS[idx % PLUG_COLORS.length];
      colorByLetter[pair[0]] = col;
      colorByLetter[pair[1]] = col;
    });

    for (const letter of ALPHABET) {
      const btn = plugBtnMap[letter];
      if (!btn) continue;
      const col = colorByLetter[letter];
      const armed = pendingPlugLetter === letter;
      btn.classList.toggle('is-paired', Boolean(col));
      btn.classList.toggle('is-armed', armed);
      btn.style.setProperty('--plug-color', col || '');
      const pair = enigmaConfig.plugs.find((p) => p.includes(letter));
      btn.setAttribute(
        'aria-label',
        pair ? `Plug ${letter}, paired with ${pair[0] === letter ? pair[1] : pair[0]}. Click to unplug.`
          : armed ? `Plug ${letter} selected. Click a second letter to connect.`
            : `Plug ${letter}, unpaired.`,
      );
    }

    if (plugPairsList) {
      if (!enigmaConfig.plugs.length) {
        plugPairsList.textContent = 'No cables plugged (0 / 10 pairs).';
      } else {
        plugPairsList.replaceChildren(...enigmaConfig.plugs.map((pair, idx) => {
          const chip = el('button', {
            type: 'button',
            class: 'ce-plug-chip',
            style: `--plug-color:${PLUG_COLORS[idx % PLUG_COLORS.length]}`,
            title: `Unplug ${pair[0]}↔${pair[1]}`,
          }, `${pair[0]}↔${pair[1]} ×`);
          chip.addEventListener('click', () => {
            enigmaConfig.plugs = togglePlugPair(enigmaConfig.plugs, pair[0], pair[1]);
            pendingPlugLetter = null;
            syncEnigmaUI();
          });
          return chip;
        }));
      }
    }

    if (plugStatusEl) {
      if (pendingPlugLetter) {
        plugStatusEl.textContent = `Plug ${pendingPlugLetter} armed — click a partner letter.`;
      } else {
        plugStatusEl.textContent = `${enigmaConfig.plugs.length} / 10 cable pairs active`;
      }
    }

    if (keyspaceReadoutEl) {
      const ks = enigmaKeyspace(enigmaConfig.plugs.length);
      keyspaceReadoutEl.textContent = `Keyspace: ${formatBigIntShort(ks.totalEffective)} effective keys`;
    }
  }

  function syncEnigmaUI(lastTrace = null) {
    for (let i = 0; i < 3; i += 1) {
      const ch = ALPHABET[enigmaConfig.positions[i]];
      if (rotorValEls[i]) rotorValEls[i].textContent = ch;
      const rotorSpec = ENIGMA_ROTORS[enigmaConfig.rotors[i]];
      if (rotorNotchEls[i]) {
        const atNotch = ch === rotorSpec.notch;
        rotorNotchEls[i].textContent = `${enigmaConfig.rotors[i]} · Notch ${rotorSpec.notch}`;
        rotorNotchEls[i].classList.toggle('is-at-notch', atNotch);
      }
      if (rotorSelects[i]) rotorSelects[i].value = enigmaConfig.rotors[i];
      if (ringSelects[i]) ringSelects[i].value = String(enigmaConfig.rings[i]);
    }
    if (reflectorSel) reflectorSel.value = enigmaConfig.reflector;
    if (inputTapeEl) inputTapeEl.textContent = groupFiveLetters(enigmaInputHistory) || '—';
    if (outputTapeEl) outputTapeEl.textContent = groupFiveLetters(enigmaOutputHistory) || '—';
    if (enigmaReciprocityBtn) {
      enigmaReciprocityBtn.disabled = !enigmaOutputHistory.length && !lastEncryptedOutputForReciprocity;
    }

    renderSignalDiagram(lastTrace);
    renderPlugboardUI();
  }

  function releaseEnigmaKeys() {
    Object.values(lampMap).forEach((l) => l.classList.remove('is-lit'));
    Object.values(keyMap).forEach((k) => k.classList.remove('is-pressed'));
  }

  function resetEnigmaTape(toPositions = enigmaStartPositions) {
    enigmaConfig.positions = [...toPositions];
    enigmaStartPositions = [...toPositions];
    enigmaInputHistory = '';
    enigmaOutputHistory = '';
    releaseEnigmaKeys();
    for (const box of rotorWindowEls) {
      if (box) box.classList.remove('is-double-stepped');
    }
    if (signalTextEl) {
      signalTextEl.textContent = `Rotors set to ${positionsToString(enigmaConfig.positions)}. Press any key or type A–Z.`;
    }
    syncEnigmaUI(null);
  }

  function handleEnigmaKeypress(char, animateLamp = true) {
    const clean = String(char || '').toUpperCase();
    if (!/^[A-Z]$/.test(clean)) return null;
    if (enigmaInputHistory.length === 0) {
      enigmaStartPositions = [...enigmaConfig.positions];
    }

    const trace = encryptEnigmaChar(enigmaConfig, clean);
    enigmaInputHistory += clean;
    enigmaOutputHistory += trace.output;

    if (trace.doubleStepped) {
      unlockChallenge('enigma-double-step');
      if (rotorWindowEls[1]) {
        rotorWindowEls[1].classList.remove('is-double-stepped');
        void rotorWindowEls[1].offsetWidth;
        rotorWindowEls[1].classList.add('is-double-stepped');
      }
    }
    if (enigmaConfig.plugs.length >= 2) {
      unlockChallenge('enigma-plugboard');
    }
    if (
      lastEncryptedOutputForReciprocity.length >= 4
      && enigmaInputHistory === lastEncryptedOutputForReciprocity
    ) {
      unlockChallenge('enigma-reciprocal');
    }

    if (animateLamp) {
      releaseEnigmaKeys();
      if (lampMap[trace.output]) lampMap[trace.output].classList.add('is-lit');
      if (keyMap[clean]) keyMap[clean].classList.add('is-pressed');
    }

    if (signalTextEl) {
      const dsNote = trace.doubleStepped ? ' [DOUBLE-STEP!]' : '';
      signalTextEl.textContent = `${positionsToString(trace.positionsBefore)} → ${positionsToString(trace.positionsAfter)}${dsNote} · ${trace.stages.join(' → ')}`;
    }
    syncEnigmaUI(trace);
    return trace;
  }

  // Build Enigma lampboard, keyboard, and plugboard
  if (lampboardEl && keyboardEl) {
    QWERTZ_ROWS.forEach((rowStr) => {
      const lRow = el('div', { class: 'ce-enigma-row' });
      const kRow = el('div', { class: 'ce-enigma-row' });
      for (const ch of rowStr) {
        const lamp = el('div', { class: 'ce-lamp', 'aria-hidden': 'true' }, ch);
        lampMap[ch] = lamp;
        lRow.appendChild(lamp);

        const key = el('button', { type: 'button', class: 'ce-key', 'aria-label': `Enigma key ${ch}` }, ch);
        keyMap[ch] = key;
        key.addEventListener('click', () => {
          handleEnigmaKeypress(ch, true);
          clearTimeout(releaseTimer);
          releaseTimer = setTimeout(releaseEnigmaKeys, 420);
        });
        kRow.appendChild(key);
      }
      lampboardEl.appendChild(lRow);
      keyboardEl.appendChild(kRow);
    });
  }

  if (plugboardGrid) {
    for (const ch of ALPHABET) {
      const btn = el('button', { type: 'button', class: 'ce-plug-btn' }, ch);
      plugBtnMap[ch] = btn;
      btn.addEventListener('click', () => {
        const existingPair = enigmaConfig.plugs.find((p) => p.includes(ch));
        if (existingPair && !pendingPlugLetter) {
          enigmaConfig.plugs = togglePlugPair(enigmaConfig.plugs, existingPair[0], existingPair[1]);
          syncEnigmaUI();
          return;
        }
        if (!pendingPlugLetter) {
          pendingPlugLetter = ch;
          renderPlugboardUI();
          return;
        }
        if (pendingPlugLetter === ch) {
          pendingPlugLetter = null;
          renderPlugboardUI();
          return;
        }
        enigmaConfig.plugs = togglePlugPair(enigmaConfig.plugs, pendingPlugLetter, ch);
        pendingPlugLetter = null;
        syncEnigmaUI();
      });
      plugboardGrid.appendChild(btn);
    }
  }

  // Manual rotor step buttons
  studio.querySelectorAll('[data-rotor-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.idx, 10);
      const dir = parseInt(btn.dataset.dir, 10);
      enigmaConfig.positions[idx] = (enigmaConfig.positions[idx] + dir + 26) % 26;
      if (enigmaInputHistory.length === 0) {
        enigmaStartPositions = [...enigmaConfig.positions];
      }
      syncEnigmaUI();
    });
  });

  if (enigmaPresetSel) {
    ENIGMA_PRESETS.forEach((p) => {
      enigmaPresetSel.appendChild(el('option', { value: p.id }, p.label));
    });
    enigmaPresetSel.addEventListener('change', () => {
      const preset = ENIGMA_PRESETS.find((p) => p.id === enigmaPresetSel.value);
      if (!preset) return;
      enigmaConfig = createEnigmaConfig(preset);
      pendingPlugLetter = null;
      resetEnigmaTape(enigmaConfig.positions);
    });
  }

  if (reflectorSel) {
    reflectorSel.addEventListener('change', () => {
      enigmaConfig.reflector = reflectorSel.value;
      syncEnigmaUI();
    });
  }

  if (ringToggleBtn && ringsBar) {
    ringToggleBtn.addEventListener('click', () => {
      const open = ringsBar.hidden;
      ringsBar.hidden = !open;
      ringToggleBtn.setAttribute('aria-expanded', String(open));
    });
  }

  if (enigmaResetBtn) {
    enigmaResetBtn.addEventListener('click', () => {
      resetEnigmaTape(enigmaStartPositions);
    });
  }

  if (clearPlugsBtn) {
    clearPlugsBtn.addEventListener('click', () => {
      enigmaConfig.plugs = [];
      pendingPlugLetter = null;
      syncEnigmaUI();
    });
  }

  if (enigmaReciprocityBtn) {
    enigmaReciprocityBtn.addEventListener('click', () => {
      const cipherText = enigmaOutputHistory || lastEncryptedOutputForReciprocity;
      if (!cipherText) return;
      lastEncryptedOutputForReciprocity = cipherText;
      resetEnigmaTape(enigmaStartPositions);
      let lastTrace = null;
      for (const ch of cipherText) {
        lastTrace = handleEnigmaKeypress(ch, false);
      }
      if (lastTrace && lampMap[lastTrace.output]) {
        lampMap[lastTrace.output].classList.add('is-lit');
        clearTimeout(releaseTimer);
        releaseTimer = setTimeout(releaseEnigmaKeys, 500);
      }
      if (cipherText.length >= 4) unlockChallenge('enigma-reciprocal');
    });
  }

  if (batchBtn && batchInput) {
    const runBatch = () => {
      const clean = batchInput.value.toUpperCase().replace(/[^A-Z]/g, '');
      if (!clean) return;
      let lastTrace = null;
      for (const ch of clean) {
        lastTrace = handleEnigmaKeypress(ch, false);
      }
      lastEncryptedOutputForReciprocity = enigmaOutputHistory;
      if (lastTrace && lampMap[lastTrace.output]) {
        lampMap[lastTrace.output].classList.add('is-lit');
        clearTimeout(releaseTimer);
        releaseTimer = setTimeout(releaseEnigmaKeys, 500);
      }
      batchInput.value = '';
    };
    batchBtn.addEventListener('click', runBatch);
    batchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runBatch();
      }
    });
  }

  // Physical keyboard support when Enigma tab is active
  document.addEventListener('keydown', (e) => {
    if (activeTab !== 'enigma') return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target;
    if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.isContentEditable)) {
      return;
    }
    const ch = e.key.toUpperCase();
    if (!keyMap[ch]) return;
    e.preventDefault();
    handleEnigmaKeypress(ch, true);
  });

  document.addEventListener('keyup', (e) => {
    if (activeTab !== 'enigma') return;
    const ch = e.key.toUpperCase();
    if (!keyMap[ch]) return;
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(releaseEnigmaKeys, 120);
  });

  populateRotorAndRingSelects();
  resetEnigmaTape(enigmaConfig.positions);

  /* ------------------------------------------------------------------------
   * Tab 3: Bletchley Bombe Crib Attack
   * ------------------------------------------------------------------------ */
  const bombeInterceptSel = document.getElementById('ce-bombe-intercept');
  const bombeSpeedBtn = document.getElementById('ce-bombe-speed');
  const bombeRunBtn = document.getElementById('ce-bombe-run');
  const bombeLoadEnigmaBtn = document.getElementById('ce-bombe-load-enigma');
  const cribSlider = document.getElementById('ce-crib-slider');
  const cribPrevBtn = document.getElementById('ce-crib-prev');
  const cribNextBtn = document.getElementById('ce-crib-next');
  const cribNextValidBtn = document.getElementById('ce-crib-next-valid');
  const cribOffsetValEl = document.getElementById('ce-crib-offset-val');
  const cribStatusEl = document.getElementById('ce-crib-status');
  const cribTapeEl = document.getElementById('ce-crib-tape');
  const bombeDrumEls = [0, 1, 2].map((i) => document.getElementById(`ce-bombe-drum-${i}`));
  const bombeProgressEl = document.getElementById('ce-bombe-progress');
  const bombeProgressLabelEl = document.getElementById('ce-bombe-progress-label');
  const bombeStopBadge = document.getElementById('ce-bombe-stop-badge');
  const bombeResultsEl = document.getElementById('ce-bombe-results');

  let currentIntercept = BOMBE_INTERCEPTS[0];
  let cribOffset = 0;
  let bombeInstant = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastBombeStop = null;

  function updateBombeSpeedBtn() {
    if (!bombeSpeedBtn) return;
    bombeSpeedBtn.textContent = bombeInstant ? 'Speed: Instant' : 'Speed: Animated';
    bombeSpeedBtn.setAttribute('aria-pressed', String(bombeInstant));
  }

  function updateBombeRunBtn(running) {
    if (!bombeRunBtn) return;
    bombeRunBtn.textContent = running ? 'Stop Bombe' : 'Run Bombe';
    bombeRunBtn.classList.toggle('is-running', running);
  }

  function setBombeDrums(posStr) {
    for (let i = 0; i < 3; i += 1) {
      if (bombeDrumEls[i]) bombeDrumEls[i].textContent = posStr[i] || 'A';
    }
  }

  function renderCribAlignment() {
    const cText = currentIntercept.ciphertext;
    const crib = currentIntercept.crib;
    const maxOff = cText.length - crib.length;
    cribOffset = Math.max(0, Math.min(maxOff, cribOffset));

    if (cribSlider) {
      cribSlider.max = String(maxOff);
      cribSlider.value = String(cribOffset);
    }
    if (cribOffsetValEl) {
      cribOffsetValEl.textContent = `Offset ${cribOffset} / ${maxOff}`;
    }

    const check = checkCribAlignment(cText, crib, cribOffset);
    if (cribStatusEl) {
      if (check.valid) {
        cribStatusEl.textContent = `0 crashes — valid alignment! Ready to run Bombe on ${currentIntercept.subtitle}.`;
        cribStatusEl.className = 'ce-crib-status is-valid';
      } else {
        const firstCol = check.collisions[0];
        const crashLetter = crib[firstCol];
        cribStatusEl.textContent = `${check.collisions.length} crash(es) (${crashLetter}=${crashLetter} at col ${cribOffset + firstCol + 1}). Impossible by reflector law — slide crib.`;
        cribStatusEl.className = 'ce-crib-status is-crash';
      }
    }

    if (bombeRunBtn) {
      bombeRunBtn.disabled = !check.valid && bombeRafId === null;
    }

    if (cribTapeEl) {
      const cols = [];
      for (let i = 0; i < cText.length; i += 1) {
        const inCrib = i >= cribOffset && i < cribOffset + crib.length;
        const cribCh = inCrib ? crib[i - cribOffset] : '';
        const crash = inCrib && cribCh === cText[i];
        const col = el('div', {
          class: `ce-tape-col${inCrib ? (crash ? ' is-crash' : ' is-aligned') : ''}`,
        });
        col.append(
          el('span', { class: 'ce-tape-cipher' }, cText[i]),
          el('span', { class: 'ce-tape-crib' }, cribCh || '·'),
        );
        cols.push(col);
      }
      cribTapeEl.replaceChildren(...cols);
    }
  }

  function renderBombeResults(stops, tested) {
    if (!bombeResultsEl) return;
    if (!stops.length) {
      lastBombeStop = null;
      if (bombeLoadEnigmaBtn) bombeLoadEnigmaBtn.disabled = true;
      if (bombeStopBadge) bombeStopBadge.hidden = true;
      bombeResultsEl.replaceChildren(
        el('p', { class: 'ce-bombe-empty' }, `Searched ${tested.toLocaleString('en-US')} rotor starts at offset ${cribOffset}: 0 stops. Try another valid crib offset!`),
      );
      return;
    }

    const best = stops[0];
    lastBombeStop = best;
    if (bombeLoadEnigmaBtn) bombeLoadEnigmaBtn.disabled = false;
    if (bombeStopBadge) bombeStopBadge.hidden = false;
    setBombeDrums(best.positionsStr);
    unlockChallenge('bombe-stop');

    const card = el('div', { class: 'ce-stop-card' });
    card.append(
      el('div', { class: 'ce-stop-head' }, `BOMBE STOP! Key ${best.positionsStr} (${currentIntercept.rotors.join('-')} · UKW-${currentIntercept.reflector})`),
      el('p', { class: 'ce-stop-plain' }, best.plaintext),
      el('p', { class: 'ce-stop-meta' }, `${stops.length} stop(s) across 17,576 start positions · ${currentIntercept.note}`),
    );
    bombeResultsEl.replaceChildren(card);
  }

  function selectBombeIntercept(id) {
    stopBombeLoop();
    updateBombeRunBtn(false);
    currentIntercept = BOMBE_INTERCEPTS.find((x) => x.id === id) || BOMBE_INTERCEPTS[0];
    cribOffset = 0;
    lastBombeStop = null;
    if (bombeLoadEnigmaBtn) bombeLoadEnigmaBtn.disabled = true;
    if (bombeStopBadge) bombeStopBadge.hidden = true;
    if (bombeProgressEl) bombeProgressEl.value = 0;
    if (bombeProgressLabelEl) bombeProgressLabelEl.textContent = '0 / 17,576';
    setBombeDrums('AAA');
    if (bombeResultsEl) {
      bombeResultsEl.replaceChildren(
        el('p', { class: 'ce-bombe-empty' }, 'Slide the crib until there are 0 crashes, then click Run Bombe.'),
      );
    }
    renderCribAlignment();
  }

  if (bombeInterceptSel) {
    BOMBE_INTERCEPTS.forEach((item) => {
      bombeInterceptSel.appendChild(el('option', { value: item.id }, item.title));
    });
    bombeInterceptSel.addEventListener('change', () => selectBombeIntercept(bombeInterceptSel.value));
  }

  if (cribSlider) {
    cribSlider.addEventListener('input', () => {
      cribOffset = parseInt(cribSlider.value, 10) || 0;
      renderCribAlignment();
    });
  }
  if (cribPrevBtn) {
    cribPrevBtn.addEventListener('click', () => {
      cribOffset = Math.max(0, cribOffset - 1);
      renderCribAlignment();
    });
  }
  if (cribNextBtn) {
    cribNextBtn.addEventListener('click', () => {
      cribOffset += 1;
      renderCribAlignment();
    });
  }
  if (cribNextValidBtn) {
    cribNextValidBtn.addEventListener('click', () => {
      const validList = findAllValidCribOffsets(currentIntercept.ciphertext, currentIntercept.crib);
      if (!validList.length) return;
      const next = validList.find((o) => o > cribOffset);
      cribOffset = next !== undefined ? next : validList[0];
      renderCribAlignment();
    });
  }

  if (bombeSpeedBtn) {
    bombeSpeedBtn.addEventListener('click', () => {
      bombeInstant = !bombeInstant;
      updateBombeSpeedBtn();
    });
    updateBombeSpeedBtn();
  }

  if (bombeRunBtn) {
    bombeRunBtn.addEventListener('click', () => {
      if (bombeRafId !== null) {
        stopBombeLoop();
        updateBombeRunBtn(false);
        return;
      }
      const check = checkCribAlignment(currentIntercept.ciphertext, currentIntercept.crib, cribOffset);
      if (!check.valid) return;

      if (bombeStopBadge) bombeStopBadge.hidden = true;
      if (bombeResultsEl) bombeResultsEl.replaceChildren(el('p', { class: 'ce-bombe-empty' }, 'Testing candidate rotor positions…'));

      if (bombeInstant) {
        const res = bombeSearchChunk({
          rotors: currentIntercept.rotors,
          reflector: currentIntercept.reflector,
          ciphertext: currentIntercept.ciphertext,
          crib: currentIntercept.crib,
          offset: cribOffset,
          startIndex: 0,
          chunkSize: 17576,
        });
        if (bombeProgressEl) bombeProgressEl.value = res.tested;
        if (bombeProgressLabelEl) bombeProgressLabelEl.textContent = `${res.tested.toLocaleString('en-US')} / 17,576`;
        renderBombeResults(res.stops, res.tested);
        return;
      }

      let cursor = 0;
      const allStops = [];
      updateBombeRunBtn(true);

      const stepFrame = () => {
        const chunk = bombeSearchChunk({
          rotors: currentIntercept.rotors,
          reflector: currentIntercept.reflector,
          ciphertext: currentIntercept.ciphertext,
          crib: currentIntercept.crib,
          offset: cribOffset,
          startIndex: cursor,
          chunkSize: 210,
        });
        cursor = chunk.nextIndex;
        allStops.push(...chunk.stops);
        setBombeDrums(chunk.currentPositionsStr);
        if (bombeProgressEl) bombeProgressEl.value = chunk.tested;
        if (bombeProgressLabelEl) bombeProgressLabelEl.textContent = `${chunk.tested.toLocaleString('en-US')} / 17,576`;

        if (chunk.stops.length > 0 || chunk.done) {
          bombeRafId = null;
          updateBombeRunBtn(false);
          renderBombeResults(allStops, chunk.tested);
          return;
        }
        bombeRafId = requestAnimationFrame(stepFrame);
      };

      bombeRafId = requestAnimationFrame(stepFrame);
    });
  }

  if (bombeLoadEnigmaBtn) {
    bombeLoadEnigmaBtn.addEventListener('click', () => {
      if (!lastBombeStop) return;
      enigmaConfig = createEnigmaConfig({
        rotors: currentIntercept.rotors,
        reflector: currentIntercept.reflector,
        positions: lastBombeStop.positions,
        rings: [0, 0, 0],
        plugs: [],
      });
      resetEnigmaTape(lastBombeStop.positions);
      for (const ch of currentIntercept.ciphertext) {
        handleEnigmaKeypress(ch, false);
      }
      switchTab('enigma');
    });
  }

  selectBombeIntercept(BOMBE_INTERCEPTS[0].id);

  /* ------------------------------------------------------------------------
   * Tab 4: RSA Public-Key Lab & Eve's Factoring Attack
   * ------------------------------------------------------------------------ */
  const rsaPresetsRow = document.getElementById('ce-rsa-presets');
  const rsaPInput = document.getElementById('ce-rsa-p');
  const rsaQInput = document.getElementById('ce-rsa-q');
  const rsaGenBtn = document.getElementById('ce-rsa-gen-btn');
  const rsaStatusEl = document.getElementById('ce-rsa-status');
  const rsaNEl = document.getElementById('ce-rsa-n');
  const rsaPhiEl = document.getElementById('ce-rsa-phi');
  const rsaEEl = document.getElementById('ce-rsa-e');
  const rsaDEl = document.getElementById('ce-rsa-d');
  const rsaCheckMathEl = document.getElementById('ce-rsa-check-math');
  const rsaModeBtns = Array.from(studio.querySelectorAll('[data-rsa-mode]'));
  const rsaMsgInput = document.getElementById('ce-rsa-msg');
  const rsaEncBtn = document.getElementById('ce-rsa-enc-btn');
  const rsaEncTraceEl = document.getElementById('ce-rsa-enc-trace');
  const rsaWireEl = document.getElementById('ce-rsa-wire');
  const rsaDecBtn = document.getElementById('ce-rsa-dec-btn');
  const rsaDecTraceEl = document.getElementById('ce-rsa-dec-trace');
  const rsaPlainOutEl = document.getElementById('ce-rsa-plain-out');
  const rsaEveBtn = document.getElementById('ce-rsa-eve-btn');
  const rsaEveOutEl = document.getElementById('ce-rsa-eve-out');
  const rsaBitBarEl = document.getElementById('ce-rsa-bitbar');

  let rsaKeys = null;
  let rsaMode = 'num';
  let rsaWirePayload = null;

  function clearRsaWire() {
    rsaWirePayload = null;
    if (rsaWireEl) rsaWireEl.textContent = '—';
    if (rsaEncTraceEl) rsaEncTraceEl.textContent = 'Encrypt a message to watch C = M^e mod N.';
    if (rsaDecTraceEl) rsaDecTraceEl.textContent = '—';
    if (rsaPlainOutEl) rsaPlainOutEl.textContent = '—';
    if (rsaEveOutEl) rsaEveOutEl.textContent = 'Eve sees only (e, N) and the intercepted wire ciphertext.';
    if (rsaDecBtn) rsaDecBtn.disabled = true;
    if (rsaEveBtn) rsaEveBtn.disabled = true;
  }

  function setRsaMode(nextMode) {
    rsaMode = nextMode;
    for (const btn of rsaModeBtns) {
      const active = btn.dataset.rsaMode === nextMode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    if (rsaMsgInput) {
      if (nextMode === 'ascii') {
        rsaMsgInput.type = 'text';
        rsaMsgInput.maxLength = 16;
        rsaMsgInput.placeholder = 'Short word (e.g. HI!)';
        if (/^\d+$/.test(rsaMsgInput.value) || !rsaMsgInput.value) rsaMsgInput.value = 'HELLO';
      } else {
        rsaMsgInput.type = 'number';
        rsaMsgInput.removeAttribute('maxlength');
        rsaMsgInput.placeholder = 'Number < N (e.g. 42)';
        if (!/^\d+$/.test(rsaMsgInput.value)) rsaMsgInput.value = '42';
      }
    }
    clearRsaWire();
  }

  function applyRsaKeygen() {
    const res = generateRsaKeys(rsaPInput ? rsaPInput.value : 11, rsaQInput ? rsaQInput.value : 13);
    if (!res.ok) {
      rsaKeys = null;
      if (rsaStatusEl) rsaStatusEl.textContent = res.error;
      [rsaNEl, rsaPhiEl, rsaEEl, rsaDEl, rsaCheckMathEl].forEach((n) => {
        if (n) n.textContent = '—';
      });
      if (rsaEncBtn) rsaEncBtn.disabled = true;
      clearRsaWire();
      return;
    }
    rsaKeys = res;
    if (rsaNEl) rsaNEl.textContent = res.n.toString();
    if (rsaPhiEl) rsaPhiEl.textContent = res.phi.toString();
    if (rsaEEl) rsaEEl.textContent = `(${res.e}, ${res.n})`;
    if (rsaDEl) rsaDEl.textContent = res.d.toString();
    if (rsaCheckMathEl) {
      const prod = (res.e * res.d) % res.phi;
      rsaCheckMathEl.textContent = `${res.e}×${res.d} mod ${res.phi} = ${prod}`;
    }
    if (rsaStatusEl) {
      rsaStatusEl.textContent = res.canEncodeAscii
        ? `Keys ready (N=${res.n}). Number & ASCII text modes enabled.`
        : `Keys ready (N=${res.n}). Pick 17×23 or larger for ASCII text mode.`;
    }
    if (rsaEncBtn) rsaEncBtn.disabled = false;
    const asciiBtn = rsaModeBtns.find((b) => b.dataset.rsaMode === 'ascii');
    if (asciiBtn) {
      asciiBtn.disabled = !res.canEncodeAscii;
      if (!res.canEncodeAscii && rsaMode === 'ascii') setRsaMode('num');
    }
    if (rsaBitBarEl) {
      const bits = res.n.toString(2).length;
      rsaBitBarEl.textContent = `Classroom key: ${bits}-bit modulus · Real HTTPS RSA uses 2,048+ bits`;
    }
    clearRsaWire();
  }

  if (rsaPresetsRow) {
    RSA_PRESETS.forEach((preset) => {
      const btn = el('button', { type: 'button', class: 'ce-mini-btn', 'data-rsa-preset': preset.id }, preset.label);
      btn.addEventListener('click', () => {
        if (rsaPInput) rsaPInput.value = String(preset.p);
        if (rsaQInput) rsaQInput.value = String(preset.q);
        applyRsaKeygen();
      });
      rsaPresetsRow.appendChild(btn);
    });
  }

  rsaModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      setRsaMode(btn.dataset.rsaMode);
    });
  });

  if (rsaGenBtn) rsaGenBtn.addEventListener('click', applyRsaKeygen);
  [rsaPInput, rsaQInput].forEach((inp) => {
    if (!inp) return;
    inp.addEventListener('input', () => {
      rsaKeys = null;
      if (rsaEncBtn) rsaEncBtn.disabled = true;
      clearRsaWire();
      if (rsaStatusEl) rsaStatusEl.textContent = 'Primes changed — click Generate Keypair.';
    });
  });

  if (rsaEncBtn) {
    rsaEncBtn.addEventListener('click', () => {
      if (!rsaKeys) return;
      const val = rsaMsgInput ? rsaMsgInput.value : '';
      if (rsaMode === 'ascii') {
        const res = rsaEncryptText(val, rsaKeys.e, rsaKeys.n);
        if (!res.ok) {
          if (rsaStatusEl) rsaStatusEl.textContent = res.error;
          return;
        }
        rsaWirePayload = { mode: 'ascii', blocks: res.blocks.map((b) => b.cipher) };
        if (rsaEncTraceEl) {
          const preview = res.blocks.slice(0, 3).map((b) => `'${b.char}'(${b.code})→${b.cipher}`).join(' · ');
          rsaEncTraceEl.textContent = `${preview}${res.blocks.length > 3 ? ' …' : ''}`;
        }
        if (rsaWireEl) rsaWireEl.textContent = rsaWirePayload.blocks.join(', ');
      } else {
        const res = rsaEncryptNumber(val, rsaKeys.e, rsaKeys.n);
        if (!res.ok) {
          if (rsaStatusEl) rsaStatusEl.textContent = res.error;
          return;
        }
        rsaWirePayload = { mode: 'num', cipher: res.c };
        if (rsaEncTraceEl) {
          rsaEncTraceEl.textContent = `C = ${res.m}^${rsaKeys.e} mod ${rsaKeys.n} = ${res.c}`;
        }
        if (rsaWireEl) rsaWireEl.textContent = res.c.toString();
      }
      if (rsaDecBtn) rsaDecBtn.disabled = false;
      if (rsaEveBtn) rsaEveBtn.disabled = false;
      if (rsaPlainOutEl) rsaPlainOutEl.textContent = '—';
      if (rsaDecTraceEl) rsaDecTraceEl.textContent = 'Ready for Alice\'s private key or Eve\'s factoring attack.';
    });
  }

  if (rsaDecBtn) {
    rsaDecBtn.addEventListener('click', () => {
      if (!rsaKeys || !rsaWirePayload) return;
      if (rsaWirePayload.mode === 'ascii') {
        const res = rsaDecryptBlocks(rsaWirePayload.blocks, rsaKeys.d, rsaKeys.n);
        if (rsaDecTraceEl) rsaDecTraceEl.textContent = `Applied d = ${rsaKeys.d} to ${rsaWirePayload.blocks.length} blocks`;
        if (rsaPlainOutEl) rsaPlainOutEl.textContent = res.text;
      } else {
        const res = rsaDecryptNumber(rsaWirePayload.cipher, rsaKeys.d, rsaKeys.n);
        if (rsaDecTraceEl) rsaDecTraceEl.textContent = `M = ${res.c}^${rsaKeys.d} mod ${rsaKeys.n} = ${res.m}`;
        if (rsaPlainOutEl) rsaPlainOutEl.textContent = res.m.toString();
      }
    });
  }

  if (rsaEveBtn) {
    rsaEveBtn.addEventListener('click', () => {
      if (!rsaKeys || !rsaWirePayload) return;
      const intercepted = rsaWirePayload.mode === 'ascii' ? rsaWirePayload.blocks : rsaWirePayload.cipher;
      const attack = eveFactorAttack(rsaKeys.n, rsaKeys.e, intercepted);
      if (!attack.ok) {
        if (rsaEveOutEl) rsaEveOutEl.textContent = attack.error;
        return;
      }
      if (rsaEveOutEl) {
        rsaEveOutEl.textContent = `Factored N=${rsaKeys.n} in ${attack.steps} trial step(s): p=${attack.p}, q=${attack.q} → d=${attack.d} → Recovered: "${attack.recovered}"`;
      }
      unlockChallenge('rsa-eve-attack');
    });
  }

  applyRsaKeygen();
  renderChallenges();

  /* ------------------------------------------------------------------------
   * Knowledge Check Quiz (in #lesson-reading)
   * ------------------------------------------------------------------------ */
  const quizForm = document.getElementById('ce-quiz');
  const quizResult = document.getElementById('ce-quiz-result');
  const quizResetBtn = document.getElementById('ce-quiz-reset');

  if (quizForm) {
    quizForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const answers = {};
      for (const q of QUIZ_QUESTIONS) {
        const picked = quizForm.querySelector(`input[name="${q.id}"]:checked`);
        if (picked) answers[q.id] = picked.value;
      }
      const graded = gradeQuiz(answers);
      graded.details.forEach((item) => {
        const fb = document.getElementById(`ce-quiz-fb-${item.id}`);
        if (!fb) return;
        fb.hidden = false;
        fb.className = `ce-quiz-fb ${item.correct ? 'is-ok' : 'is-bad'}`;
        fb.textContent = `${item.correct ? 'Correct.' : 'Review:'} ${item.explanation}`;
      });
      if (quizResult) {
        quizResult.textContent = `Score: ${graded.score} / ${graded.total}`;
      }
    });
  }

  if (quizResetBtn && quizForm) {
    quizResetBtn.addEventListener('click', () => {
      quizForm.reset();
      for (const q of QUIZ_QUESTIONS) {
        const fb = document.getElementById(`ce-quiz-fb-${q.id}`);
        if (fb) {
          fb.hidden = true;
          fb.textContent = '';
        }
      }
      if (quizResult) quizResult.textContent = '';
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initStudio, { once: true });
} else {
  initStudio();
}
