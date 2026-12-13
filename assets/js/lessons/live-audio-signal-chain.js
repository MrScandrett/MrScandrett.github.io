/* Live Audio Signal Chain & Gain Staging Workbench Controller */
(function () {
  'use strict';

  var M = window.SignalChainModel;
  if (!M) return;

  // ── Shared state ──────────────────────────────────────────────────────────
  var gainState = {
    sourceLevel: 50,
    micType: 'dynamic',
    phantomOn: false,
    padOn: false,
    preampGain: 28,
    hpfOn: true,
    channelMuted: false,
    channelFader: 0,
    masterFader: 0
  };

  var balState = {
    cableMode: 'balanced',
    diBox: false,
    lengthM: 30,
    interference: 75
  };

  var patchState = {
    source: 'mic',
    dest: 'preamp'
  };

  var activeTab = 'sc-panel-gain';
  var selectedStageIdx = 0;
  var scopeTap = 'compare'; // 'pre' | 'ch' | 'out' | 'compare'
  var animPhase = 0;

  var activeMissionId = 'sandbox';
  var completedMissions = {};
  var missionCtx = {
    safePhantomUsed: false,
    sawClipPropagated: false,
    faultsSolved: 0
  };

  // ── DOM references ────────────────────────────────────────────────────────
  var chainRow = document.getElementById('chain-row');
  var stageFact = document.getElementById('stage-fact');
  var wbTabs = document.querySelectorAll('#signal-chain-app .te-wb-tab[data-panel]');
  var wbPanels = document.querySelectorAll('#signal-chain-app .te-wb-panel');

  var sSrc = document.getElementById('s-src');
  var sGain = document.getElementById('s-gain');
  var sFader = document.getElementById('s-fader');
  var sMaster = document.getElementById('s-master');

  var vSrc = document.getElementById('v-src');
  var vGain = document.getElementById('v-gain');
  var vFader = document.getElementById('v-fader');
  var vMaster = document.getElementById('v-master');

  var micDynBtn = document.getElementById('sc-mic-dyn');
  var micCondBtn = document.getElementById('sc-mic-cond');
  var phantomBtn = document.getElementById('sc-phantom-btn');
  var padBtn = document.getElementById('sc-pad-btn');
  var hpfBtn = document.getElementById('sc-hpf-btn');
  var muteBtn = document.getElementById('sc-mute-btn');
  var sourceSel = document.getElementById('sc-audio-src');
  var toneBtn = document.getElementById('tone-btn');

  var presetIdealBtn = document.getElementById('sc-preset-ideal');
  var presetBeltBtn = document.getElementById('sc-preset-belt');
  var presetClipBtn = document.getElementById('sc-preset-clip');
  var presetStarveBtn = document.getElementById('sc-preset-starve');

  var tapButtons = document.querySelectorAll('.sc-tap-btn[data-tap]');
  var traceLabel = document.getElementById('sc-trace-label');

  var mPre = document.getElementById('m-pre'), dbPre = document.getElementById('db-pre'), clipPre = document.getElementById('clip-pre');
  var mCh = document.getElementById('m-ch'), dbCh = document.getElementById('db-ch'), clipCh = document.getElementById('clip-ch');
  var mOut = document.getElementById('m-out'), dbOut = document.getElementById('db-out'), clipOut = document.getElementById('clip-out');

  var statHeadroom = document.getElementById('stat-headroom');
  var statSnr = document.getElementById('stat-snr');
  var statLineout = document.getElementById('stat-lineout');
  var verdictEl = document.getElementById('verdict');

  var missionSel = document.getElementById('sc-mission');
  var missionProg = document.getElementById('sc-mission-prog');
  var missionBar = document.getElementById('sc-mission-bar');
  var missionPrompt = document.getElementById('sc-mission-prompt');
  var missionPills = document.getElementById('sc-mission-pills');
  var missionNextBtn = document.getElementById('sc-mission-next');

  // ── 8-Stage Chain Strip ───────────────────────────────────────────────────
  var stageButtons = [];

  function renderStageFact(res) {
    var st = M.STAGES[selectedStageIdx];
    var status = res && res.stageStates ? res.stageStates[st.id] : null;
    var badgeHtml = status ? '<span class="sc-stage-meta">' + st.domain + ' · ' + status.badge + '</span>' : '';
    stageFact.innerHTML = st.fact + badgeHtml;
  }

  function selectStage(idx) {
    selectedStageIdx = idx;
    stageButtons.forEach(function (btn, i) {
      btn.setAttribute('aria-selected', i === idx ? 'true' : 'false');
    });
    renderStageFact(M.computeGainChain(gainState));
  }

  M.STAGES.forEach(function (st, i) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chain-stage';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    btn.setAttribute('aria-controls', 'stage-fact');
    btn.setAttribute('aria-label', 'Stage ' + st.num + ': ' + st.name + ' (' + st.sub + ')');
    btn.innerHTML =
      '<div class="st-top"><span class="st-led" aria-hidden="true"></span><span class="st-icon">' + st.icon + '</span></div>' +
      '<div class="st-name">' + st.name + '</div>' +
      '<div class="st-badge" data-stage-badge="' + st.id + '">' + st.sub + '</div>';
    btn.addEventListener('click', function () { selectStage(i); });
    chainRow.appendChild(btn);
    stageButtons.push(btn);
  });

  function syncStageStrip(res) {
    M.STAGES.forEach(function (st, i) {
      var info = res.stageStates[st.id];
      var btn = stageButtons[i];
      if (!btn || !info) return;
      btn.dataset.state = info.state;
      var badgeEl = btn.querySelector('[data-stage-badge]');
      if (badgeEl) badgeEl.textContent = info.badge;
    });
  }

  // ── Helpers & formatting ──────────────────────────────────────────────────
  var SRC_WORDS = ['Silent', 'Whisper', 'Quiet', 'Medium', 'Strong', 'Belting'];
  function srcWord(v) {
    if (v <= 0) return SRC_WORDS[0];
    if (v < 20) return SRC_WORDS[1];
    if (v < 40) return SRC_WORDS[2];
    if (v < 60) return SRC_WORDS[3];
    if (v < 80) return SRC_WORDS[4];
    return SRC_WORDS[5];
  }

  function meterPct(db) {
    if (db === -Infinity || !Number.isFinite(db)) return 0;
    return Math.max(0, Math.min(100, ((db + 60) / 66) * 100));
  }

  function shortDb(db) {
    if (db === -Infinity || !Number.isFinite(db) || db <= -80) return '−∞';
    return (db > 0.05 ? '+' : '') + db.toFixed(1) + ' dB';
  }

  function dbToLin(db) {
    return db === -Infinity || !Number.isFinite(db) || db <= -80 ? 0 : Math.pow(10, db / 20);
  }

  // ── Sync controls from gainState ──────────────────────────────────────────
  function syncGainControls() {
    sSrc.value = gainState.sourceLevel;
    sGain.value = gainState.preampGain;
    sFader.value = gainState.channelFader;
    sMaster.value = gainState.masterFader;

    micDynBtn.setAttribute('aria-pressed', gainState.micType === 'dynamic' ? 'true' : 'false');
    micCondBtn.setAttribute('aria-pressed', gainState.micType === 'condenser' ? 'true' : 'false');
    phantomBtn.setAttribute('aria-pressed', gainState.phantomOn ? 'true' : 'false');
    phantomBtn.textContent = gainState.phantomOn ? '+48 V: ON' : '+48 V: OFF';
    padBtn.setAttribute('aria-pressed', gainState.padOn ? 'true' : 'false');
    hpfBtn.setAttribute('aria-pressed', gainState.hpfOn ? 'true' : 'false');
    muteBtn.setAttribute('aria-pressed', gainState.channelMuted ? 'true' : 'false');
    muteBtn.textContent = gainState.channelMuted ? 'Muted' : 'Mute';
  }

  function applyGainPreset(preset) {
    Object.keys(preset).forEach(function (k) {
      gainState[k] = preset[k];
    });
    syncGainControls();
    refreshAll();
  }

  // ── Meters, telemetry, verdict & missions ─────────────────────────────────
  var clipHold = { pre: -1e9, ch: -1e9, out: -1e9 };
  var lastVerdictText = '';
  var lastVerdictCls = '';

  function updateScopeLabel() {
    var modeName = toneOn ? 'Live' : 'Model';
    var tapText = scopeTap === 'pre'
      ? 'Preamp tap'
      : scopeTap === 'ch'
        ? 'Channel tap'
        : scopeTap === 'out'
          ? 'Master out'
          : 'Pre (dashed) vs Master (solid)';
    traceLabel.textContent = modeName + ' · ' + tapText;
  }

  function updateMetersAndTelemetry(res) {
    var preVal = res.preDb;
    var chVal = res.chDb;
    var outVal = res.masterDb;
    var preClip = res.preClipped;
    var chClip = res.chClipped;
    var outClip = res.masterClipped;

    if (toneOn && nodes) {
      var peaks = nodes.taps.map(function (tap) {
        tap.analyser.getFloatTimeDomainData(tap.samples);
        var peak = 0;
        for (var i = 0; i < tap.samples.length; i++) {
          var a = Math.abs(tap.samples[i]);
          if (a > peak) peak = a;
        }
        return peak > 1e-6 ? 20 * Math.log10(peak) : -Infinity;
      });
      // Combine real measured peaks with analytical pre-clip peak for accurate meter + clip LED readout
      preVal = res.preClipped ? res.preDb : peaks[0];
      chVal = res.chClipped ? res.chDb : peaks[1];
      outVal = res.masterClipped ? res.masterDb : peaks[2];
    }

    var now = performance.now();
    if (preClip) clipHold.pre = now;
    if (chClip) clipHold.ch = now;
    if (outClip) clipHold.out = now;

    mPre.style.height = meterPct(preVal) + '%';
    mCh.style.height = meterPct(chVal) + '%';
    mOut.style.height = meterPct(outVal) + '%';
    dbPre.textContent = shortDb(preVal);
    dbCh.textContent = shortDb(chVal);
    dbOut.textContent = shortDb(outVal);

    clipPre.classList.toggle('lit', now - clipHold.pre < 900);
    clipCh.classList.toggle('lit', now - clipHold.ch < 900);
    clipOut.classList.toggle('lit', now - clipHold.out < 900);

    vSrc.textContent = srcWord(gainState.sourceLevel);
    vGain.textContent = '+' + gainState.preampGain + ' dB';
    vFader.textContent = shortDb(gainState.channelFader <= -60 ? -Infinity : gainState.channelFader);
    vMaster.textContent = shortDb(gainState.masterFader <= -60 ? -Infinity : gainState.masterFader);

    statHeadroom.textContent = res.preClipped
      ? '0.0 dB (CLIP)'
      : (res.headroomDb === Infinity ? '∞' : res.headroomDb.toFixed(1) + ' dB');
    statSnr.textContent = res.snrDb === -Infinity ? '−' : res.snrDb.toFixed(0) + ' dB';
    statLineout.textContent = res.masterOutDb === -Infinity
      ? '−∞ (0 mV)'
      : (res.masterDbu >= 0 ? '+' : '') + res.masterDbu.toFixed(1) + ' dBu · ' + M.formatVoltage(res.masterVrms);

    if (res.verdict.text !== lastVerdictText || res.verdict.cls !== lastVerdictCls) {
      lastVerdictText = res.verdict.text;
      lastVerdictCls = res.verdict.cls;
      verdictEl.textContent = res.verdict.text;
      verdictEl.className = 'verdict' + (res.verdict.cls ? ' ' + res.verdict.cls : '');
    }
  }

  // ── Missions Engine ───────────────────────────────────────────────────────
  M.MISSIONS.forEach(function (ms) {
    var opt = document.createElement('option');
    opt.value = ms.id;
    opt.textContent = ms.title;
    missionSel.appendChild(opt);
  });

  function updateMissionStatus(gainRes, balRes) {
    if (gainRes.clipPropagated && gainRes.masterOutDb <= -12) {
      missionCtx.sawClipPropagated = true;
    }

    var solvedCount = Object.keys(completedMissions).length;
    missionProg.textContent = solvedCount + ' / ' + M.MISSIONS.length;

    if (activeMissionId === 'sandbox') {
      missionBar.hidden = true;
      return;
    }

    var ms = M.MISSIONS.find(function (m) { return m.id === activeMissionId; });
    if (!ms) {
      missionBar.hidden = true;
      return;
    }

    missionBar.hidden = false;
    var check = ms.check({
      gain: gainRes,
      balanced: balRes,
      safePhantomUsed: missionCtx.safePhantomUsed,
      sawClipPropagated: missionCtx.sawClipPropagated,
      faultsSolved: missionCtx.faultsSolved
    });

    if (check.done) completedMissions[ms.id] = true;
    missionProg.textContent = Object.keys(completedMissions).length + ' / ' + M.MISSIONS.length;

    missionPrompt.textContent = check.done ? '✅ Mission complete! ' + ms.title : ms.prompt;
    missionPills.innerHTML = '';
    check.criteria.forEach(function (c) {
      var span = document.createElement('span');
      span.className = 'sc-pill' + (c.ok ? ' ok' : '');
      span.textContent = (c.ok ? '✓ ' : '○ ') + c.label;
      missionPills.appendChild(span);
    });

    var idx = M.MISSIONS.findIndex(function (m) { return m.id === ms.id; });
    missionNextBtn.hidden = !(check.done && idx >= 0 && idx < M.MISSIONS.length - 1);
  }

  function startMission(id) {
    activeMissionId = id;
    missionSel.value = id;
    if (id === 'sandbox') {
      refreshAll();
      return;
    }
    var ms = M.MISSIONS.find(function (m) { return m.id === id; });
    if (!ms) return;
    if (id === 'm2') missionCtx.safePhantomUsed = false;
    if (id === 'm4') missionCtx.sawClipPropagated = false;

    if (ms.tab === 'gain' && ms.preset) {
      switchTab('sc-panel-gain');
      applyGainPreset(ms.preset);
    } else if (ms.tab === 'balanced' && ms.preset) {
      Object.keys(ms.preset).forEach(function (k) { balState[k] = ms.preset[k]; });
      syncBalControls();
      switchTab('sc-panel-balanced');
    } else if (ms.tab === 'cables') {
      switchTab('sc-panel-cables');
      setChallengeMode('fault');
    }
    refreshAll();
  }

  // ── Oscilloscope Canvas (#sc-scope) ───────────────────────────────────────
  var scopeCanvas = document.getElementById('sc-scope');
  var scopeFit = window.SimKit ? SimKit.canvas2d(scopeCanvas, {
    box: scopeCanvas.parentElement,
    onResize: function () { drawScope(M.computeGainChain(gainState)); }
  }) : null;

  function drawScope(res) {
    if (!scopeCanvas || activeTab !== 'sc-panel-gain') return;
    var c = scopeFit ? scopeFit.ctx : scopeCanvas.getContext('2d');
    var W = scopeFit ? scopeFit.width : scopeCanvas.width;
    var H = scopeFit ? scopeFit.height : scopeCanvas.height;
    if (!W || !H) return;

    c.clearRect(0, 0, W, H);
    var mid = H * 0.5;
    var ampPx = H * 0.36;
    var clipTop = H * 0.14;
    var clipBot = H * 0.86;
    var nomH = ampPx * 0.1259; // -18 dBFS amplitude fraction

    // -18 dBFS nominal band
    c.fillStyle = 'rgba(102, 210, 138, 0.08)';
    c.fillRect(0, mid - nomH, W, nomH * 2);

    // 0 dBFS clip rails + centerline
    c.strokeStyle = 'rgba(255, 118, 108, 0.45)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(0, clipTop); c.lineTo(W, clipTop);
    c.moveTo(0, clipBot); c.lineTo(W, clipBot);
    c.stroke();

    c.strokeStyle = 'rgba(180, 210, 190, 0.22)';
    c.beginPath();
    c.moveTo(0, mid); c.lineTo(W, mid);
    c.stroke();

    var hasClip = res.preClipped || res.chClipped || res.masterClipped;
    var mainColor = hasClip
      ? '#ff766c'
      : (res.micPowered && gainState.sourceLevel > 0 && !res.channelMuted ? '#6de08f' : '#738594');

    if (toneOn && nodes) {
      var preBuf = nodes.preTrace.samples;
      var chBuf = nodes.chTrace.samples;
      var outBuf = nodes.outTrace.samples;
      nodes.preTrace.analyser.getFloatTimeDomainData(preBuf);
      nodes.chTrace.analyser.getFloatTimeDomainData(chBuf);
      nodes.outTrace.analyser.getFloatTimeDomainData(outBuf);

      var refBuf = scopeTap === 'pre' ? preBuf : (scopeTap === 'ch' ? chBuf : outBuf);
      var start = 1;
      while (start < refBuf.length / 2 && !(refBuf[start - 1] <= 0 && refBuf[start] > 0)) start++;
      var count = Math.min(refBuf.length - start, Math.round(audioSys.ctx.sampleRate * 0.011));

      if (scopeTap === 'compare') {
        c.save();
        c.setLineDash([4, 3]);
        c.strokeStyle = res.preClipped ? 'rgba(255, 166, 94, 0.72)' : 'rgba(103, 211, 224, 0.58)';
        c.lineWidth = 1.5;
        c.beginPath();
        for (var p = 0; p < count; p++) {
          var py = mid - Math.max(-1.05, Math.min(1.05, preBuf[start + p])) * ampPx;
          if (p === 0) c.moveTo(0, py);
          else c.lineTo(p * W / (count - 1), py);
        }
        c.stroke();
        c.restore();
      }

      c.strokeStyle = mainColor;
      c.lineWidth = 2;
      c.beginPath();
      for (var j = 0; j < count; j++) {
        var sample = Math.max(-1.05, Math.min(1.05, refBuf[start + j]));
        var yPos = mid - sample * ampPx;
        if (j === 0) c.moveTo(0, yPos);
        else c.lineTo(j * W / (count - 1), yPos);
      }
      c.stroke();
      return;
    }

    // Analytical preview (accurately preserves flat-topped preamp clip after fader attenuation)
    var preLin = dbToLin(res.preDb);
    var chRatio = res.preOutDb === -Infinity || res.chDb === -Infinity ? 0 : dbToLin(res.chDb - res.preOutDb);
    var outRatio = res.chOutDb === -Infinity || res.masterDb === -Infinity ? 0 : dbToLin(res.masterDb - res.chOutDb);

    function sampleAt(t) {
      var raw = Math.sin(t) * 0.74 + Math.sin(t * 2.02) * 0.26;
      var sPre = Math.max(-1, Math.min(1, raw * preLin));
      var sCh = Math.max(-1, Math.min(1, sPre * chRatio));
      var sOut = Math.max(-1, Math.min(1, sCh * outRatio));
      return { pre: sPre, ch: sCh, out: sOut };
    }

    if (scopeTap === 'compare') {
      c.save();
      c.setLineDash([4, 3]);
      c.strokeStyle = res.preClipped ? 'rgba(255, 166, 94, 0.72)' : 'rgba(103, 211, 224, 0.58)';
      c.lineWidth = 1.5;
      c.beginPath();
      for (var x1 = 0; x1 <= W; x1 += 2) {
        var t1 = (x1 / W) * Math.PI * 4 + animPhase * 1.4;
        var y1 = mid - sampleAt(t1).pre * ampPx;
        if (x1 === 0) c.moveTo(x1, y1);
        else c.lineTo(x1, y1);
      }
      c.stroke();
      c.restore();
    }

    c.strokeStyle = mainColor;
    c.lineWidth = 2;
    c.beginPath();
    for (var x = 0; x <= W; x += 2) {
      var t = (x / W) * Math.PI * 4 + animPhase * 1.4;
      var vals = sampleAt(t);
      var val = scopeTap === 'pre' ? vals.pre : (scopeTap === 'ch' ? vals.ch : vals.out);
      var y = mid - val * ampPx;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }

  // ── Tab 2: Balanced Cable & Hum Lab ───────────────────────────────────────
  var balModeBalBtn = document.getElementById('bal-mode-bal');
  var balModeUnbalBtn = document.getElementById('bal-mode-unbal');
  var balDiBtn = document.getElementById('bal-di-btn');
  var balAudioBtn = document.getElementById('bal-audio-btn');
  var balLenInput = document.getElementById('bal-len');
  var balEmiInput = document.getElementById('bal-emi');
  var balLenOut = document.getElementById('bal-len-out');
  var balEmiOut = document.getElementById('bal-emi-out');
  var balCmrrEl = document.getElementById('bal-cmrr');
  var balHumEl = document.getElementById('bal-hum');
  var balRunEl = document.getElementById('bal-run');
  var balReadout = document.getElementById('bal-readout');

  var balCanvas = document.getElementById('sc-bal-canvas');
  var balFit = window.SimKit ? SimKit.canvas2d(balCanvas, {
    box: balCanvas.parentElement,
    onResize: function () { drawBalancedCanvas(M.computeBalancedLine(balState)); }
  }) : null;

  function syncBalControls() {
    balModeBalBtn.setAttribute('aria-pressed', balState.cableMode === 'balanced' ? 'true' : 'false');
    balModeUnbalBtn.setAttribute('aria-pressed', balState.cableMode === 'unbalanced' ? 'true' : 'false');
    balDiBtn.setAttribute('aria-pressed', balState.diBox ? 'true' : 'false');
    balLenInput.value = balState.lengthM;
    balEmiInput.value = balState.interference;
  }

  function updateBalReadout(balRes) {
    balLenOut.textContent = balState.lengthM + ' m';
    balEmiOut.textContent = balState.interference + '%';
    balCmrrEl.textContent = balRes.cmrrDb + ' dB';
    balHumEl.textContent = balRes.residualHumDb.toFixed(0) + ' dBFS';
    balRunEl.textContent = balRes.safeRunLabel;
    balReadout.textContent = balRes.verdict.text;
    balReadout.className = 'te-readout' + (balRes.verdict.cls ? ' ' + balRes.verdict.cls : '');
  }

  function drawBalancedCanvas(balRes) {
    if (!balCanvas || activeTab !== 'sc-panel-balanced') return;
    var c = balFit ? balFit.ctx : balCanvas.getContext('2d');
    var W = balFit ? balFit.width : balCanvas.width;
    var H = balFit ? balFit.height : balCanvas.height;
    if (!W || !H) return;

    c.clearRect(0, 0, W, H);
    var rows = [
      { y: H * 0.2, label: balRes.isBalanced ? 'PIN 2 HOT (+) + EMI' : 'TS TIP (+) + EMI', color: '#59c8d8' },
      { y: H * 0.5, label: balRes.isBalanced ? 'PIN 3 COLD (−) + EMI' : 'SHIELD / SLEEVE (0 V REF)', color: '#f0b448' },
      { y: H * 0.8, label: balRes.isBalanced ? 'PREAMP DIFF (PIN 2 − PIN 3)' : 'SINGLE-ENDED OUTPUT', color: balRes.isBalanced ? '#6de08f' : '#ff766c' }
    ];

    var emiAmp = Math.min(0.65, dbToLin(balRes.inducedDb) * 1.45);
    var sigAmp = 0.42;
    var rowScale = H * 0.11;

    rows.forEach(function (r, idx) {
      c.strokeStyle = 'rgba(148, 163, 184, 0.2)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, r.y); c.lineTo(W, r.y);
      c.stroke();

      c.fillStyle = '#c8d5df';
      c.font = '700 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      c.fillText(r.label, 8, r.y - rowScale - 4);

      c.strokeStyle = r.color;
      c.lineWidth = 2;
      c.beginPath();
      for (var x = 0; x <= W; x += 2) {
        var ph = (x / W) * Math.PI * 6 + animPhase * 1.6;
        var sig = Math.sin(ph) * sigAmp;
        var hum = (Math.sin(ph * 0.35 + animPhase * 0.9) * 0.72 + Math.sin(ph * 0.7 + animPhase * 1.8) * 0.28) * emiAmp;
        var val = 0;
        if (idx === 0) val = sig + hum;
        else if (idx === 1) val = balRes.isBalanced ? (-sig + hum) : 0;
        else val = balRes.isBalanced ? (sig + hum * 0.03) : (sig + hum);
        var py = r.y - Math.max(-1.15, Math.min(1.15, val)) * rowScale;
        if (x === 0) c.moveTo(x, py);
        else c.lineTo(x, py);
      }
      c.stroke();
    });
  }

  // ── Tab 3: Signal Levels & Patch Simulator ────────────────────────────────
  var patchSrcBtns = document.querySelectorAll('[data-patch-out]');
  var patchDstBtns = document.querySelectorAll('[data-patch-in]');
  var lvlSrcStat = document.getElementById('lvl-src-stat');
  var lvlDstStat = document.getElementById('lvl-dst-stat');
  var lvlDiffStat = document.getElementById('lvl-diff-stat');
  var patchVerdict = document.getElementById('patch-verdict');
  var patchDetail = document.getElementById('patch-detail');

  var levelsCanvas = document.getElementById('sc-levels-canvas');
  var levelsFit = window.SimKit ? SimKit.canvas2d(levelsCanvas, {
    box: levelsCanvas.parentElement,
    onResize: function () { drawLevelsCanvas(M.evaluatePatch(patchState.source, patchState.dest)); }
  }) : null;

  function updatePatchView() {
    var ev = M.evaluatePatch(patchState.source, patchState.dest);
    patchSrcBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.patchOut === patchState.source ? 'true' : 'false'); });
    patchDstBtns.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.patchIn === patchState.dest ? 'true' : 'false'); });

    lvlSrcStat.textContent = ev.source.level;
    lvlDstStat.textContent = ev.dest.label;
    var sign = ev.dbMismatch > 0 ? '+' : '';
    var ratioTxt = ev.voltageRatio >= 100
      ? Math.round(ev.voltageRatio).toLocaleString() + '× V'
      : (ev.voltageRatio < 0.01 ? ev.voltageRatio.toFixed(4) + '× V' : ev.voltageRatio.toFixed(2) + '× V');
    lvlDiffStat.textContent = sign + ev.dbMismatch + ' dB (' + ratioTxt + ')';

    patchVerdict.textContent = ev.headline;
    patchVerdict.className = 'verdict ' + (ev.status === 'match' ? 'good' : (ev.status === 'danger' ? 'bad' : 'warn'));
    patchDetail.innerHTML = '<strong>What happens:</strong> ' + ev.detail + '<br/><strong>Best practice:</strong> ' + ev.fix;
    drawLevelsCanvas(ev);
  }

  function drawLevelsCanvas(ev) {
    if (!levelsCanvas || activeTab !== 'sc-panel-levels') return;
    var c = levelsFit ? levelsFit.ctx : levelsCanvas.getContext('2d');
    var W = levelsFit ? levelsFit.width : levelsCanvas.width;
    var H = levelsFit ? levelsFit.height : levelsCanvas.height;
    if (!W || !H) return;

    c.clearRect(0, 0, W, H);
    var padX = 44;
    var axisY = H * 0.56;
    var minDb = -60, maxDb = 42;
    function xForDb(db) {
      return padX + ((db - minDb) / (maxDb - minDb)) * (W - padX * 2);
    }

    // Axis line and dBu ticks
    c.strokeStyle = 'rgba(180, 200, 215, 0.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(padX, axisY);
    c.lineTo(W - padX, axisY);
    c.stroke();

    [-50, -20, 4, 34].forEach(function (db, idx) {
      var x = xForDb(db);
      var lv = M.SIGNAL_LEVELS[idx];
      c.strokeStyle = 'rgba(180, 200, 215, 0.3)';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, axisY - 10);
      c.lineTo(x, axisY + 10);
      c.stroke();

      c.fillStyle = '#edf3ee';
      c.font = '700 11px sans-serif';
      c.textAlign = 'center';
      c.fillText(lv.name.split(' ')[0], x, axisY + 26);
      c.fillStyle = '#f0b448';
      c.font = '700 10px ui-monospace, monospace';
      c.fillText((db > 0 ? '+' : '') + db + ' dBu', x, axisY + 42);
      c.fillStyle = '#9db4c4';
      c.fillText(lv.vrmsApprox, x, axisY + 56);
    });

    // Source -> Destination arc
    var sx = xForDb(ev.source.dbu);
    var dx = xForDb(ev.dest.dbu);
    var arcColor = ev.status === 'match' ? '#6de08f' : (ev.status === 'danger' ? '#ff766c' : '#f59e0b');
    var midX = (sx + dx) * 0.5;
    var arcTop = Math.max(28, axisY - 24 - Math.abs(dx - sx) * 0.28);

    c.strokeStyle = arcColor;
    c.lineWidth = 3;
    c.beginPath();
    if (Math.abs(sx - dx) < 2) {
      c.arc(sx, axisY - 22, 16, 0, Math.PI * 2);
    } else {
      c.moveTo(sx, axisY - 8);
      c.quadraticCurveTo(midX, arcTop, dx, axisY - 8);
    }
    c.stroke();

    // Source and Destination markers
    c.fillStyle = '#59c8d8';
    c.beginPath();
    c.arc(sx, axisY, 7, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#edf3ee';
    c.font = '700 10px sans-serif';
    c.fillText('OUT', sx, axisY - 16);

    c.fillStyle = arcColor;
    c.beginPath();
    c.arc(dx, axisY, 7, 0, Math.PI * 2);
    c.fill();
    if (Math.abs(sx - dx) >= 2) {
      c.fillStyle = '#edf3ee';
      c.fillText('IN', dx, axisY - 16);
    }

    c.textAlign = 'center';
    c.fillStyle = arcColor;
    c.font = '800 12px sans-serif';
    c.fillText(ev.headline, W * 0.5, 22);
  }

  // ── Web Audio Engine (Tab 1 Gain Chain + Tab 2 Balanced Hum Demo) ─────────
  var audioSys = null;
  var nodes = null;
  var balNodes = null;
  var toneOn = false;
  var balToneOn = false;

  function ensureAudio() {
    var synth = window.AudioLabSynth;
    if (!audioSys && synth) {
      audioSys = synth.createContext({ gain: 0.34 });
    }
    if (!audioSys) return false;
    var ctx = audioSys.ctx;

    if (!nodes) {
      var vocalSrc = ctx.createBufferSource();
      vocalSrc.buffer = synth.createVocalPhraseBuffer(ctx);
      vocalSrc.loop = true;

      var drumSrc = ctx.createBufferSource();
      drumSrc.buffer = synth.createDrumLoopBuffer(ctx);
      drumSrc.loop = true;

      var keysSrc = ctx.createBufferSource();
      keysSrc.buffer = synth.createKeysPhraseBuffer(ctx);
      keysSrc.loop = true;

      var pinkSrc = ctx.createBufferSource();
      pinkSrc.buffer = synth.createNoiseBuffer(ctx, 2.0, 'pink');
      pinkSrc.loop = true;

      var toneOsc = ctx.createOscillator();
      toneOsc.type = 'sine';
      toneOsc.frequency.value = 196;

      // Console bus noise floor injected AFTER the preamp so starving preamp gain + boosting faders lifts hiss
      var hissSrc = ctx.createBufferSource();
      hissSrc.buffer = synth.createNoiseBuffer(ctx, 2.0, 'white', 777);
      hissSrc.loop = true;
      var hissGain = ctx.createGain();
      hissGain.gain.value = 0;

      var vocalBus = ctx.createGain(); vocalBus.gain.value = 1;
      var drumBus = ctx.createGain(); drumBus.gain.value = 0;
      var keysBus = ctx.createGain(); keysBus.gain.value = 0;
      var pinkBus = ctx.createGain(); pinkBus.gain.value = 0;
      var toneBus = ctx.createGain(); toneBus.gain.value = 0;

      var srcGain = ctx.createGain();
      var padGain = ctx.createGain();
      var trimGain = ctx.createGain();
      var preClip = ctx.createWaveShaper(); preClip.curve = new Float32Array([-1, 0, 1]);
      var hpfFilter = ctx.createBiquadFilter();
      hpfFilter.type = 'highpass';
      hpfFilter.frequency.value = 80;
      hpfFilter.Q.value = 0.707;
      var faderGain = ctx.createGain();
      var chClip = ctx.createWaveShaper(); chClip.curve = new Float32Array([-1, 0, 1]);
      var masterGain = ctx.createGain();
      var outClip = ctx.createWaveShaper(); outClip.curve = new Float32Array([-1, 0, 1]);
      var muteGate = ctx.createGain(); muteGate.gain.value = 0;

      vocalSrc.connect(vocalBus).connect(srcGain);
      drumSrc.connect(drumBus).connect(srcGain);
      keysSrc.connect(keysBus).connect(srcGain);
      pinkSrc.connect(pinkBus).connect(srcGain);
      toneOsc.connect(toneBus).connect(srcGain);

      srcGain.connect(padGain).connect(trimGain).connect(preClip).connect(hpfFilter).connect(faderGain);
      hissSrc.connect(hissGain).connect(faderGain);
      faderGain.connect(chClip).connect(masterGain).connect(outClip).connect(muteGate).connect(audioSys.input);

      vocalSrc.start(); drumSrc.start(); keysSrc.start(); pinkSrc.start(); toneOsc.start(); hissSrc.start();

      function tap(node) {
        var analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        node.connect(analyser);
        return { analyser: analyser, samples: new Float32Array(analyser.fftSize) };
      }

      nodes = {
        taps: [preClip, chClip, outClip].map(tap),
        preTrace: tap(preClip),
        chTrace: tap(chClip),
        outTrace: tap(outClip),
        vocalBus: vocalBus, drumBus: drumBus, keysBus: keysBus, pinkBus: pinkBus, toneBus: toneBus,
        srcGain: srcGain, padGain: padGain, trimGain: trimGain,
        hpfFilter: hpfFilter, hissGain: hissGain,
        faderGain: faderGain, masterGain: masterGain, muteGate: muteGate
      };
    }

    if (!balNodes) {
      var balKeys = ctx.createBufferSource();
      balKeys.buffer = synth.createKeysPhraseBuffer(ctx);
      balKeys.loop = true;
      var balSigGain = ctx.createGain();
      balSigGain.gain.value = 0.25;

      // 60 Hz + 120 Hz + 180 Hz AC/dimmer buzz oscillators
      var hum60 = ctx.createOscillator(); hum60.type = 'sine'; hum60.frequency.value = 60;
      var hum120 = ctx.createOscillator(); hum120.type = 'sawtooth'; hum120.frequency.value = 120;
      var hum60G = ctx.createGain(); hum60G.gain.value = 0.65;
      var hum120G = ctx.createGain(); hum120G.gain.value = 0.35;
      var humGain = ctx.createGain(); humGain.gain.value = 0;

      var balGate = ctx.createGain(); balGate.gain.value = 0;
      balKeys.connect(balSigGain).connect(balGate).connect(audioSys.input);
      hum60.connect(hum60G).connect(humGain);
      hum120.connect(hum120G).connect(humGain);
      humGain.connect(balGate);

      balKeys.start(); hum60.start(); hum120.start();
      balNodes = { humGain: humGain, balGate: balGate };
    }

    return true;
  }

  function triggerPhantomPop() {
    if (!audioSys || !nodes || !toneOn || gainState.channelMuted) return;
    var ctx = audioSys.ctx;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.08);
    g.gain.setValueAtTime(0.28, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09);
    osc.connect(g).connect(audioSys.input);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }

  function updateAudio(res, balRes) {
    if (!audioSys) return;
    var ctx = audioSys.ctx;
    var sm = window.AudioLabSynth.smooth;

    if (nodes) {
      var mode = sourceSel ? sourceSel.value : 'vocal';
      sm(nodes.vocalBus.gain, mode === 'vocal' ? 1 : 0, ctx, 0.02);
      sm(nodes.drumBus.gain, mode === 'drums' ? 1 : 0, ctx, 0.02);
      sm(nodes.keysBus.gain, mode === 'keys' ? 1 : 0, ctx, 0.02);
      sm(nodes.pinkBus.gain, mode === 'pink' ? 1 : 0, ctx, 0.02);
      sm(nodes.toneBus.gain, mode === 'tone' ? 1 : 0, ctx, 0.02);

      var micPowered = res.micPowered && gainState.sourceLevel > 0;
      var rawSrcDb = micPowered
        ? (-66 + (gainState.sourceLevel / 100) * 42 + (gainState.micType === 'condenser' ? 8 : 0))
        : -Infinity;
      sm(nodes.srcGain.gain, dbToLin(rawSrcDb), ctx, 0.02);
      sm(nodes.padGain.gain, gainState.padOn ? 0.1 : 1, ctx, 0.02);
      sm(nodes.trimGain.gain, dbToLin(gainState.preampGain), ctx, 0.02);

      nodes.hpfFilter.frequency.setTargetAtTime(gainState.hpfOn ? 80 : 12, ctx.currentTime, 0.02);

      // Console bus hiss audible when post-preamp faders are boosted
      var hissLevel = (micPowered && mode !== 'tone') ? 0.0055 : 0;
      sm(nodes.hissGain.gain, hissLevel, ctx, 0.02);

      var faderLin = (gainState.channelMuted || gainState.channelFader <= -60) ? 0 : dbToLin(gainState.channelFader);
      var masterLin = gainState.masterFader <= -60 ? 0 : dbToLin(gainState.masterFader);
      sm(nodes.faderGain.gain, faderLin, ctx, 0.02);
      sm(nodes.masterGain.gain, masterLin, ctx, 0.02);
      sm(nodes.muteGate.gain, (toneOn && !document.hidden && activeTab === 'sc-panel-gain') ? 1 : 0, ctx, 0.025);
    }

    if (balNodes) {
      sm(balNodes.humGain.gain, balRes.humLinear * 0.48, ctx, 0.025);
      sm(balNodes.balGate.gain, (balToneOn && !document.hidden && activeTab === 'sc-panel-balanced') ? 1 : 0, ctx, 0.025);
    }
  }

  // ── Tab 4: Cable ID & Stage Fault Finder ──────────────────────────────────
  var subtabCableBtn = document.getElementById('subtab-cable-quiz');
  var subtabFaultBtn = document.getElementById('subtab-fault-finder');
  var modeCableEl = document.getElementById('sc-mode-cable');
  var modeFaultEl = document.getElementById('sc-mode-fault');

  function setChallengeMode(mode) {
    var isCable = mode === 'cable';
    subtabCableBtn.setAttribute('aria-pressed', isCable ? 'true' : 'false');
    subtabFaultBtn.setAttribute('aria-pressed', !isCable ? 'true' : 'false');
    modeCableEl.hidden = !isCable;
    modeFaultEl.hidden = isCable;
  }

  subtabCableBtn.addEventListener('click', function () { setChallengeMode('cable'); });
  subtabFaultBtn.addEventListener('click', function () { setChallengeMode('fault'); });

  // Cable ID Challenge
  var CABLE_SVGS = {
    xlr: '<svg viewBox="0 0 96 64" role="img" aria-label="XLR 3-pin latching connector"><rect x="6" y="22" width="40" height="20" rx="5" fill="#3a3f4b"/><rect x="34" y="15" width="12" height="7" rx="2" fill="#9ca3af"/><circle cx="67" cy="32" r="22" fill="#2d3340" stroke="#8a95a8" stroke-width="2"/><circle cx="60" cy="24" r="4.5" fill="#f0b448"/><circle cx="74" cy="32" r="4.5" fill="#59c8d8"/><circle cx="60" cy="40" r="4.5" fill="#d8dee9"/><text x="60" y="26" font-size="5" text-anchor="middle" fill="#111" font-weight="800">1</text><text x="74" y="34" font-size="5" text-anchor="middle" fill="#111" font-weight="800">2</text><text x="60" y="42" font-size="5" text-anchor="middle" fill="#111" font-weight="800">3</text></svg>',
    trs: '<svg viewBox="0 0 96 64" role="img" aria-label="TRS quarter-inch plug with two dark insulator rings"><rect x="4" y="24" width="30" height="16" rx="5" fill="#3a3f4b"/><rect x="34" y="26" width="34" height="12" rx="2" fill="#d0d5df"/><rect x="45" y="26" width="5" height="12" fill="#12141a"/><rect x="57" y="26" width="5" height="12" fill="#12141a"/><path d="M68 26 h12 q10 6 0 12 h-12 z" fill="#d0d5df"/></svg>',
    ts: '<svg viewBox="0 0 96 64" role="img" aria-label="TS quarter-inch plug with one dark insulator ring"><rect x="4" y="24" width="30" height="16" rx="5" fill="#3a3f4b"/><rect x="34" y="26" width="34" height="12" rx="2" fill="#d0d5df"/><rect x="52" y="26" width="5" height="12" fill="#12141a"/><path d="M68 26 h12 q10 6 0 12 h-12 z" fill="#d0d5df"/></svg>',
    speakon: '<svg viewBox="0 0 96 64" role="img" aria-label="NL4 Speakon twist-lock loudspeaker connector"><rect x="8" y="20" width="36" height="24" rx="5" fill="#243247"/><circle cx="65" cy="32" r="21" fill="#182230" stroke="#38bdf8" stroke-width="2.5"/><circle cx="65" cy="32" r="10" fill="#0b1220" stroke="#38bdf8" stroke-width="1.2"/><rect x="45" y="14" width="12" height="6" rx="2" fill="#38bdf8"/></svg>'
  };

  var NAMES = { xlr: 'XLR (3-pin)', trs: 'TRS ¼″ (2 rings)', ts: 'TS ¼″ (1 ring)', speakon: 'NL4 Speakon' };
  var quizIdx = 0, quizScore = 0, quizAnswered = false;
  var cableGrid = document.getElementById('cable-grid');
  var quizQ = document.getElementById('quiz-q');
  var quizScoreEl = document.getElementById('quiz-score');
  var quizNextBtn = document.getElementById('sc-quiz-next');
  var connRefList = document.getElementById('connector-ref-list');

  M.CONNECTORS.forEach(function (conn) {
    var item = document.createElement('div');
    item.className = 'sc-conn-item';
    item.innerHTML = '<strong>' + conn.name + '</strong><small>' + conn.pins + ' · ' + conn.level + '</small>' + conn.summary;
    connRefList.appendChild(item);

    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'cable-card';
    card.dataset.key = conn.key;
    card.innerHTML = CABLE_SVGS[conn.key] + '<div class="cable-name">' + NAMES[conn.key] + '</div>';
    card.addEventListener('click', function () { answerQuiz(conn.key, card); });
    cableGrid.appendChild(card);
  });

  function renderQuestion() {
    quizAnswered = false;
    cableGrid.querySelectorAll('.cable-card').forEach(function (c) { c.className = 'cable-card'; });
    if (quizIdx >= M.CABLE_QUIZ.length) {
      quizQ.innerHTML = '🏁 <strong>Challenge complete — ' + quizScore + '/' + M.CABLE_QUIZ.length + '.</strong> ' +
        (quizScore === M.CABLE_QUIZ.length ? 'Clean sweep! Ready to patch the stage.' : 'Play again to lock in every connector.');
      quizScoreEl.textContent = 'Final score: ' + quizScore + '/' + M.CABLE_QUIZ.length;
      quizNextBtn.textContent = '↺ Play Again';
      quizNextBtn.hidden = false;
      return;
    }
    quizQ.textContent = 'Q' + (quizIdx + 1) + ' of ' + M.CABLE_QUIZ.length + ': ' + M.CABLE_QUIZ[quizIdx].q;
    quizScoreEl.textContent = 'Score: ' + quizScore + '/' + quizIdx;
    quizNextBtn.hidden = true;
    quizNextBtn.textContent = 'Next question →';
  }

  function answerQuiz(key, card) {
    if (quizAnswered || quizIdx >= M.CABLE_QUIZ.length) return;
    quizAnswered = true;
    var item = M.CABLE_QUIZ[quizIdx];
    var ok = key === item.a;
    if (ok) quizScore++;
    card.classList.add(ok ? 'correct' : 'wrong');
    if (!ok) {
      var right = cableGrid.querySelector('[data-key="' + item.a + '"]');
      if (right) right.classList.add('correct');
    }
    quizQ.innerHTML = (ok ? '✅ ' : '❌ ') + item.why;
    quizScoreEl.textContent = 'Score: ' + quizScore + '/' + (quizIdx + 1);
    quizIdx++;
    quizNextBtn.textContent = quizIdx >= M.CABLE_QUIZ.length ? 'See Final Score →' : 'Next question →';
    quizNextBtn.hidden = false;
  }

  quizNextBtn.addEventListener('click', function () {
    if (quizIdx >= M.CABLE_QUIZ.length && !quizAnswered) {
      quizIdx = 0;
      quizScore = 0;
    }
    renderQuestion();
  });

  // Stage Fault Finder
  var faultIdx = 0;
  var faultsDoneMap = {};
  var faultAnswered = false;
  var faultPrompt = document.getElementById('fault-prompt');
  var faultClue = document.getElementById('fault-clue');
  var faultChoices = document.getElementById('fault-choices');
  var faultScoreEl = document.getElementById('fault-score');
  var faultLoadLabBtn = document.getElementById('fault-load-lab');
  var faultNextBtn = document.getElementById('fault-next');

  function renderFault() {
    faultAnswered = false;
    var sc = M.FAULT_SCENARIOS[faultIdx];
    faultPrompt.innerHTML = '<strong>Case ' + (faultIdx + 1) + ' of ' + M.FAULT_SCENARIOS.length + ' · ' + sc.title + ':</strong> ' + sc.symptom;
    faultClue.textContent = 'Meter / Stage Clue: ' + sc.meterClue;
    faultChoices.innerHTML = '';
    sc.choices.forEach(function (choice, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = choice;
      btn.addEventListener('click', function () { answerFault(i, btn); });
      faultChoices.appendChild(btn);
    });
    faultLoadLabBtn.hidden = !sc.labState;
    faultNextBtn.hidden = true;
    faultScoreEl.textContent = 'Solved: ' + Object.keys(faultsDoneMap).length + '/' + M.FAULT_SCENARIOS.length;
  }

  function answerFault(idx, btn) {
    if (faultAnswered) return;
    faultAnswered = true;
    var sc = M.FAULT_SCENARIOS[faultIdx];
    var ok = idx === sc.answerIdx;
    var btns = faultChoices.querySelectorAll('button');
    btns.forEach(function (b, i) {
      if (i === sc.answerIdx) b.classList.add('correct');
      else if (i === idx && !ok) b.classList.add('wrong');
    });
    if (ok) {
      faultsDoneMap[sc.id] = true;
      missionCtx.faultsSolved = Object.keys(faultsDoneMap).length;
    }
    faultPrompt.innerHTML = (ok ? '✅ <strong>Diagnosed!</strong> ' : '❌ <strong>Check the earliest stage:</strong> ') + sc.explanation;
    faultScoreEl.textContent = 'Solved: ' + Object.keys(faultsDoneMap).length + '/' + M.FAULT_SCENARIOS.length;
    faultNextBtn.textContent = faultIdx >= M.FAULT_SCENARIOS.length - 1 ? '↺ First Case' : 'Next Fault →';
    faultNextBtn.hidden = false;
    refreshAll();
  }

  faultLoadLabBtn.addEventListener('click', function () {
    var sc = M.FAULT_SCENARIOS[faultIdx];
    if (!sc || !sc.labState) return;
    switchTab('sc-panel-gain');
    applyGainPreset(sc.labState);
  });

  faultNextBtn.addEventListener('click', function () {
    faultIdx = (faultIdx + 1) % M.FAULT_SCENARIOS.length;
    renderFault();
  });

  // ── Show-Day Checklist ────────────────────────────────────────────────────
  var dayChecks = document.querySelectorAll('.sc-day-check');
  var dayProg = document.getElementById('sc-check-prog');
  function updateChecklist() {
    var done = 0;
    dayChecks.forEach(function (cb) { if (cb.checked) done++; });
    if (dayProg) dayProg.textContent = done + ' / ' + dayChecks.length + ' complete';
  }
  dayChecks.forEach(function (cb) { cb.addEventListener('change', updateChecklist); });

  // ── Tab switching & resize ────────────────────────────────────────────────
  function switchTab(targetPanel) {
    activeTab = targetPanel;
    wbTabs.forEach(function (b) {
      b.setAttribute('aria-selected', b.dataset.panel === targetPanel ? 'true' : 'false');
    });
    wbPanels.forEach(function (p) {
      p.hidden = p.id !== targetPanel;
    });
    if (scopeFit) scopeFit.resize();
    if (balFit) balFit.resize();
    if (levelsFit) levelsFit.resize();
    refreshAll();
  }

  wbTabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.dataset.panel);
    });
  });

  // ── Refresh loop & Event wiring ───────────────────────────────────────────
  function refreshAll() {
    var gainRes = M.computeGainChain(gainState);
    var balRes = M.computeBalancedLine(balState);

    syncStageStrip(gainRes);
    renderStageFact(gainRes);
    updateMetersAndTelemetry(gainRes);
    updateBalReadout(balRes);
    updatePatchView();
    updateMissionStatus(gainRes, balRes);
    updateAudio(gainRes, balRes);

    drawScope(gainRes);
    drawBalancedCanvas(balRes);
  }

  // Gain controls
  sSrc.addEventListener('input', function () { gainState.sourceLevel = parseFloat(sSrc.value); refreshAll(); });
  sGain.addEventListener('input', function () { gainState.preampGain = parseFloat(sGain.value); refreshAll(); });
  sFader.addEventListener('input', function () { gainState.channelFader = parseFloat(sFader.value); refreshAll(); });
  sMaster.addEventListener('input', function () { gainState.masterFader = parseFloat(sMaster.value); refreshAll(); });

  micDynBtn.addEventListener('click', function () {
    gainState.micType = 'dynamic';
    syncGainControls();
    refreshAll();
  });
  micCondBtn.addEventListener('click', function () {
    gainState.micType = 'condenser';
    syncGainControls();
    refreshAll();
  });
  phantomBtn.addEventListener('click', function () {
    gainState.phantomOn = !gainState.phantomOn;
    if (gainState.phantomOn && gainState.channelMuted) {
      missionCtx.safePhantomUsed = true;
    }
    triggerPhantomPop();
    syncGainControls();
    refreshAll();
  });
  padBtn.addEventListener('click', function () {
    gainState.padOn = !gainState.padOn;
    syncGainControls();
    refreshAll();
  });
  hpfBtn.addEventListener('click', function () {
    gainState.hpfOn = !gainState.hpfOn;
    syncGainControls();
    refreshAll();
  });
  muteBtn.addEventListener('click', function () {
    gainState.channelMuted = !gainState.channelMuted;
    syncGainControls();
    refreshAll();
  });

  if (sourceSel) sourceSel.addEventListener('change', refreshAll);

  presetIdealBtn.addEventListener('click', function () {
    applyGainPreset({
      sourceLevel: 50,
      preampGain: gainState.micType === 'condenser' ? 20 : 28,
      padOn: false,
      channelMuted: false,
      channelFader: 0,
      masterFader: 0,
      phantomOn: gainState.micType === 'condenser' ? true : gainState.phantomOn
    });
  });

  presetBeltBtn.addEventListener('click', function () {
    applyGainPreset({
      sourceLevel: 94,
      micType: 'condenser',
      phantomOn: true,
      padOn: true,
      preampGain: 22,
      channelMuted: false,
      channelFader: 0,
      masterFader: 0
    });
  });

  presetClipBtn.addEventListener('click', function () {
    applyGainPreset({
      sourceLevel: 86,
      padOn: false,
      preampGain: 46,
      channelMuted: false,
      channelFader: 2,
      masterFader: 0,
      phantomOn: gainState.micType === 'condenser' ? true : gainState.phantomOn
    });
  });

  presetStarveBtn.addEventListener('click', function () {
    applyGainPreset({
      sourceLevel: 40,
      padOn: false,
      preampGain: 6,
      channelMuted: false,
      channelFader: 10,
      masterFader: 10,
      phantomOn: gainState.micType === 'condenser' ? true : gainState.phantomOn
    });
  });

  tapButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      scopeTap = btn.dataset.tap;
      tapButtons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      updateScopeLabel();
      refreshAll();
    });
  });

  missionSel.addEventListener('change', function () { startMission(missionSel.value); });
  missionNextBtn.addEventListener('click', function () {
    var idx = M.MISSIONS.findIndex(function (m) { return m.id === activeMissionId; });
    if (idx >= 0 && idx < M.MISSIONS.length - 1) startMission(M.MISSIONS[idx + 1].id);
  });

  toneBtn.addEventListener('click', function () {
    if (!ensureAudio()) return;
    audioSys.resume();
    toneOn = !toneOn;
    if (toneOn) {
      balToneOn = false;
      balAudioBtn.setAttribute('aria-pressed', 'false');
      balAudioBtn.textContent = '🔊 Hear Hum vs. Clean';
      balAudioBtn.classList.remove('audio-on');
    }
    toneBtn.textContent = toneOn ? '🔇 Stop Audio' : '🔊 Listen';
    toneBtn.classList.toggle('audio-on', toneOn);
    toneBtn.setAttribute('aria-pressed', toneOn ? 'true' : 'false');
    updateScopeLabel();
    refreshAll();
  });

  // Balanced Cable controls
  balModeBalBtn.addEventListener('click', function () { balState.cableMode = 'balanced'; syncBalControls(); refreshAll(); });
  balModeUnbalBtn.addEventListener('click', function () { balState.cableMode = 'unbalanced'; syncBalControls(); refreshAll(); });
  balDiBtn.addEventListener('click', function () { balState.diBox = !balState.diBox; syncBalControls(); refreshAll(); });
  balLenInput.addEventListener('input', function () { balState.lengthM = parseFloat(balLenInput.value); refreshAll(); });
  balEmiInput.addEventListener('input', function () { balState.interference = parseFloat(balEmiInput.value); refreshAll(); });

  balAudioBtn.addEventListener('click', function () {
    if (!ensureAudio()) return;
    audioSys.resume();
    balToneOn = !balToneOn;
    if (balToneOn) {
      toneOn = false;
      toneBtn.setAttribute('aria-pressed', 'false');
      toneBtn.textContent = '🔊 Listen';
      toneBtn.classList.remove('audio-on');
      updateScopeLabel();
    }
    balAudioBtn.textContent = balToneOn ? '🔇 Stop Audio' : '🔊 Hear Hum vs. Clean';
    balAudioBtn.classList.toggle('audio-on', balToneOn);
    balAudioBtn.setAttribute('aria-pressed', balToneOn ? 'true' : 'false');
    refreshAll();
  });

  // Signal Levels patcher controls
  patchSrcBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      patchState.source = btn.dataset.patchOut;
      updatePatchView();
    });
  });
  patchDstBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      patchState.dest = btn.dataset.patchIn;
      updatePatchView();
    });
  });

  // ── Init & animation loop ─────────────────────────────────────────────────
  syncGainControls();
  syncBalControls();
  selectStage(0);
  updateScopeLabel();
  renderQuestion();
  renderFault();
  updateChecklist();
  refreshAll();

  var loopTarget = document.getElementById('signal-chain-app');
  if (window.SimKit && SimKit.loop) {
    SimKit.loop(function (dt) {
      animPhase += dt * 4.2;
      var gainRes = M.computeGainChain(gainState);
      var balRes = M.computeBalancedLine(balState);
      if (activeTab === 'sc-panel-gain') {
        if (toneOn) updateMetersAndTelemetry(gainRes);
        drawScope(gainRes);
      } else if (activeTab === 'sc-panel-balanced') {
        drawBalancedCanvas(balRes);
      }
    }, { el: loopTarget, maxDt: 0.05 });
  }

  document.addEventListener('visibilitychange', function () {
    updateAudio(M.computeGainChain(gainState), M.computeBalancedLine(balState));
  });
})();
