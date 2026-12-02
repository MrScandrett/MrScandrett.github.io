(() => {
  'use strict';

  const STORAGE_KEY = 'classroomos.shared-ssh.v1';
  const TMATE_URL_RE = /^https:\/\/tmate\.io\/t\/[A-Za-z0-9_-]+$/;
  const TMATE_FIND_RE = /https:\/\/tmate\.io\/t\/[A-Za-z0-9_-]+/;
  const SSH_CMD_RE = /\bssh\s+[^\s]+@[^\s]*tmate\.io\b/i;

  const MISSIONS = [
    {
      id: 'pair-session',
      title: 'Pair a host & viewer',
      detail: 'Start a session in Practice Lab (or Live Terminal) and connect the browser viewer.'
    },
    {
      id: 'predict-host',
      title: 'Predict remote hostname',
      detail: 'Predict which machine runs hostname, then execute it from the browser viewer.'
    },
    {
      id: 'ro-vs-rw',
      title: 'Compare Read-Only vs Read-Write',
      detail: 'Connect with the /t/ro- link in Practice Lab and observe keyboard input being blocked.'
    },
    {
      id: 'diagnose-slow',
      title: 'Diagnose the slow host',
      detail: 'Run top plus free -h or df -h / in Practice Lab, then select the true CPU bottleneck.'
    },
    {
      id: 'kill-session',
      title: 'Expire an old link',
      detail: 'Run tmate kill-session on the host, then test the old link to confirm it expired.'
    }
  ];

  let completedMissions = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved)) {
      saved.forEach(id => {
        if (MISSIONS.some(m => m.id === id)) completedMissions.add(id);
      });
    }
  } catch {
    // Ignore storage errors in restricted contexts.
  }

  function saveMissions() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...completedMissions]));
    } catch {
      // Ignore storage errors.
    }
  }

  function completeMission(id) {
    if (!MISSIONS.some(m => m.id === id) || completedMissions.has(id)) return;
    completedMissions.add(id);
    saveMissions();
    renderMissions();
  }

  // -------------------------------------------------------------------------
  // 1. Studio Tabs & Missions Drawer
  // -------------------------------------------------------------------------
  const tabButtons = [...document.querySelectorAll('[data-ssh-tab]')];
  const tabPanels = [...document.querySelectorAll('[data-ssh-panel]')];
  const missionPill = document.querySelector('#ssh-mission-pill');
  const missionsDrawer = document.querySelector('#ssh-missions-drawer');
  const missionsList = document.querySelector('#ssh-missions-list');
  const missionsClose = document.querySelector('#ssh-missions-close');
  const missionsReset = document.querySelector('#ssh-missions-reset');

  function renderMissions() {
    if (missionPill) {
      missionPill.textContent = `Missions: ${completedMissions.size} / ${MISSIONS.length}`;
    }
    if (!missionsList) return;
    missionsList.replaceChildren();
    MISSIONS.forEach((m, index) => {
      const done = completedMissions.has(m.id);
      const li = document.createElement('li');
      li.className = `ssh-mission-item${done ? ' is-done' : ''}`;

      const badge = document.createElement('span');
      badge.className = 'ssh-mission-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = done ? '✓' : String(index + 1);

      const copy = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = m.title;
      const detail = document.createElement('div');
      detail.textContent = m.detail;
      copy.append(title, detail);

      li.append(badge, copy);
      missionsList.append(li);
    });
  }

  function activateTab(tabId, focusTab = false) {
    tabButtons.forEach(btn => {
      const active = btn.dataset.sshTab === tabId;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
      btn.tabIndex = active ? 0 : -1;
      if (active && focusTab) btn.focus();
    });
    tabPanels.forEach(panel => {
      panel.hidden = panel.dataset.sshPanel !== tabId;
    });
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.sshTab, false));
    btn.addEventListener('keydown', event => {
      let nextIdx = null;
      if (event.key === 'ArrowRight') nextIdx = (idx + 1) % tabButtons.length;
      else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + tabButtons.length) % tabButtons.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = tabButtons.length - 1;
      if (nextIdx !== null) {
        event.preventDefault();
        activateTab(tabButtons[nextIdx].dataset.sshTab, true);
      }
    });
  });

  document.querySelectorAll('[data-jump-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      activateTab(btn.dataset.jumpTab, true);
    });
  });

  if (missionPill && missionsDrawer) {
    missionPill.addEventListener('click', () => {
      const willOpen = missionsDrawer.hidden;
      missionsDrawer.hidden = !willOpen;
      missionPill.setAttribute('aria-expanded', String(willOpen));
      if (willOpen && missionsClose) missionsClose.focus();
    });
  }
  if (missionsClose && missionsDrawer && missionPill) {
    missionsClose.addEventListener('click', () => {
      missionsDrawer.hidden = true;
      missionPill.setAttribute('aria-expanded', 'false');
      missionPill.focus();
    });
  }
  if (missionsReset) {
    missionsReset.addEventListener('click', () => {
      completedMissions.clear();
      saveMissions();
      renderMissions();
    });
  }
  renderMissions();

  // -------------------------------------------------------------------------
  // 2. Clipboard Copy Helper (Live Command Deck + Lesson Body)
  // -------------------------------------------------------------------------
  const liveCopyStatus = document.querySelector('#live-copy-status');

  async function copyText(text, triggerButton) {
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = false;
      }
    }
    if (!copied) {
      try {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.append(helper);
        helper.select();
        copied = document.execCommand('copy');
        helper.remove();
      } catch {
        copied = false;
      }
    }
    if (triggerButton) {
      const original = triggerButton.dataset.origLabel || triggerButton.textContent;
      triggerButton.dataset.origLabel = original;
      if (triggerButton.classList.contains('ssh-copy-btn')) {
        triggerButton.textContent = copied ? 'Copied' : 'Select & copy';
        setTimeout(() => {
          triggerButton.textContent = original;
        }, 1400);
      }
    }
    if (liveCopyStatus && triggerButton?.closest('.ssh-live-rail')) {
      liveCopyStatus.textContent = copied
        ? `Copied "${text}" to clipboard.`
        : `Clipboard unavailable; type "${text}" in the terminal.`;
    }
  }

  document.addEventListener('click', event => {
    const target = event.target.closest('[data-copy]');
    if (!target) return;
    copyText(target.dataset.copy, target);
  });

  // -------------------------------------------------------------------------
  // 3. Live tmate Terminal (#panel-live)
  // -------------------------------------------------------------------------
  const joinForm = document.querySelector('#join');
  const inviteInput = document.querySelector('#invite');
  const toggleInviteBtn = document.querySelector('#toggle-invite');
  const sessionBox = document.querySelector('#session');
  const screenArea = document.querySelector('#screen');
  const externalLink = document.querySelector('#external');
  const leaveBtn = document.querySelector('#leave');
  const liveStatus = document.querySelector('#status');
  const liveModePill = document.querySelector('#live-mode-pill');
  const liveTimerEl = document.querySelector('#live-timer');

  let liveTimerHandle = null;
  let liveStartedAt = 0;

  function formatDuration(seconds) {
    const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function stopLiveTimer() {
    if (liveTimerHandle !== null) {
      clearInterval(liveTimerHandle);
      liveTimerHandle = null;
    }
    if (liveTimerEl) liveTimerEl.textContent = '00:00';
  }

  function startLiveTimer() {
    stopLiveTimer();
    liveStartedAt = Date.now();
    liveTimerHandle = setInterval(() => {
      const elapsed = Math.floor((Date.now() - liveStartedAt) / 1000);
      if (liveTimerEl) liveTimerEl.textContent = formatDuration(elapsed);
    }, 1000);
  }

  function setLiveStatus(text, warn = false) {
    if (!liveStatus) return;
    liveStatus.textContent = text;
    liveStatus.classList.toggle('is-warn', warn);
  }

  if (toggleInviteBtn && inviteInput) {
    toggleInviteBtn.addEventListener('click', () => {
      const hidden = inviteInput.type === 'password';
      inviteInput.type = hidden ? 'text' : 'password';
      toggleInviteBtn.setAttribute('aria-pressed', String(hidden));
      toggleInviteBtn.textContent = hidden ? 'Hide link' : 'Show link';
    });
  }

  if (joinForm && inviteInput && sessionBox && screenArea && externalLink) {
    joinForm.addEventListener('submit', event => {
      event.preventDefault();
      const raw = inviteInput.value.trim();

      if (SSH_CMD_RE.test(raw) && !TMATE_FIND_RE.test(raw)) {
        setLiveStatus(
          'That looks like a native SSH command (ssh ...@tmate.io). Paste the HTTPS "web session" URL starting with https://tmate.io/t/ instead.',
          true
        );
        inviteInput.focus();
        return;
      }

      const match = raw.match(TMATE_FIND_RE);
      const url = match ? match[0] : '';

      if (!TMATE_URL_RE.test(url)) {
        setLiveStatus(
          'Paste the full https://tmate.io/t/ web session link from the host (you can also paste the entire "web session:" line).',
          true
        );
        inviteInput.focus();
        return;
      }

      const isReadOnly = url.startsWith('https://tmate.io/t/ro-');
      const frame = document.createElement('iframe');
      frame.title = isReadOnly ? 'Live tmate terminal (read-only)' : 'Live tmate terminal';
      frame.referrerPolicy = 'no-referrer';
      frame.src = url;

      externalLink.href = url;
      inviteInput.value = '';
      inviteInput.type = 'password';
      if (toggleInviteBtn) {
        toggleInviteBtn.setAttribute('aria-pressed', 'false');
        toggleInviteBtn.textContent = 'Show link';
      }

      joinForm.hidden = true;
      sessionBox.hidden = false;
      screenArea.replaceChildren(frame);

      if (liveModePill) {
        liveModePill.textContent = isReadOnly ? 'Read-Only View' : 'Read-Write Control';
        liveModePill.className = `ssh-pill ${isReadOnly ? 'ssh-pill--ro' : 'ssh-pill--rw'}`;
      }

      setLiveStatus(
        isReadOnly
          ? 'Read-only viewer opened. Keystrokes are disabled; watch the host screen.'
          : 'Writable viewer opened. Commands you type run on the host computer. Use "tmate kill-session" on the host when done.'
      );
      startLiveTimer();
      completeMission('pair-session');
      frame.focus();
    });
  }

  if (leaveBtn && screenArea && externalLink && sessionBox && joinForm && inviteInput) {
    leaveBtn.addEventListener('click', () => {
      screenArea.replaceChildren();
      externalLink.removeAttribute('href');
      sessionBox.hidden = true;
      joinForm.hidden = false;
      stopLiveTimer();
      if (liveModePill) {
        liveModePill.textContent = 'Disconnected';
        liveModePill.className = 'ssh-pill';
      }
      setLiveStatus('Viewer closed locally. Remember: the host must run "tmate kill-session" to end access for everyone.');
      inviteInput.focus();
    });
  }

  // -------------------------------------------------------------------------
  // 4. Dual-Screen Practice Lab (#panel-sim)
  // -------------------------------------------------------------------------
  const simHostLog = document.querySelector('#sim-host-log');
  const simBrowserLog = document.querySelector('#sim-browser-log');
  const simHostForm = document.querySelector('#sim-host-form');
  const simHostInput = document.querySelector('#sim-host-input');
  const simBrowserForm = document.querySelector('#sim-browser-form');
  const simBrowserInput = document.querySelector('#sim-browser-input');
  const simConnectRw = document.querySelector('#sim-connect-rw');
  const simConnectRo = document.querySelector('#sim-connect-ro');
  const simTestExpired = document.querySelector('#sim-test-expired');
  const simResetBtn = document.querySelector('#sim-reset-btn');
  const simConnPill = document.querySelector('#sim-conn-pill');
  const simRelayBadge = document.querySelector('#sim-relay-badge');
  const simPredictSelect = document.querySelector('#sim-predict-host');
  const simPredictFeedback = document.querySelector('#sim-predict-feedback');
  const simDiagSelect = document.querySelector('#sim-diag-pick');
  const simDiagFeedback = document.querySelector('#sim-diag-feedback');
  const simSendDiag = document.querySelector('#sim-send-diag');

  const SIM_RW_URL = 'https://tmate.io/t/sim-dell42';
  const SIM_RO_URL = 'https://tmate.io/t/ro-sim-dell42';

  const simState = {
    tmateRunning: false,
    sessionKilled: false,
    viewerMode: 'disconnected', // 'disconnected' | 'rw' | 'ro'
    lastExpiredAttempted: false,
    inspectedTop: false,
    inspectedResource: false,
    hostHistory: [],
    hostHistIdx: -1,
    browserHistory: [],
    browserHistIdx: -1
  };

  function appendLog(el, lines) {
    if (!el) return;
    const text = Array.isArray(lines) ? lines.join('\n') : String(lines);
    el.textContent += (el.textContent ? '\n' : '') + text;
    el.scrollTop = el.scrollHeight;
  }

  function updateSimBadges() {
    if (simConnectRw) simConnectRw.disabled = !simState.tmateRunning;
    if (simConnectRo) simConnectRo.disabled = !simState.tmateRunning;
    if (simTestExpired) simTestExpired.hidden = !simState.sessionKilled;

    if (simConnPill) {
      if (simState.viewerMode === 'rw') {
        simConnPill.textContent = 'Paired: Read-Write';
        simConnPill.className = 'ssh-pill ssh-pill--rw';
      } else if (simState.viewerMode === 'ro') {
        simConnPill.textContent = 'Paired: Read-Only';
        simConnPill.className = 'ssh-pill ssh-pill--ro';
      } else if (simState.sessionKilled) {
        simConnPill.textContent = 'Session Killed by Host';
        simConnPill.className = 'ssh-pill ssh-pill--dead';
      } else if (simState.tmateRunning) {
        simConnPill.textContent = 'Host Ready (Waiting for Viewer)';
        simConnPill.className = 'ssh-pill';
      } else {
        simConnPill.textContent = 'Not Paired';
        simConnPill.className = 'ssh-pill';
      }
    }

    if (simRelayBadge) {
      if (simState.viewerMode === 'rw') {
        simRelayBadge.textContent = 'Tunnel: Browser ↔ tmate Relay ↔ old-dell-lab';
      } else if (simState.viewerMode === 'ro') {
        simRelayBadge.textContent = 'Tunnel: old-dell-lab → tmate Relay → Browser (RO)';
      } else {
        simRelayBadge.textContent = 'Tunnel: Offline';
      }
    }
  }

  function resetSim() {
    simState.tmateRunning = false;
    simState.sessionKilled = false;
    simState.viewerMode = 'disconnected';
    simState.lastExpiredAttempted = false;
    simState.inspectedTop = false;
    simState.inspectedResource = false;

    if (simHostLog) {
      simHostLog.textContent =
        'Ubuntu 22.04.4 LTS · old-dell-lab (2 GiB RAM, 29 GiB SSD)\n' +
        'Tip: start with "command -v tmate" or "tmate" to open a shared session.';
    }
    if (simBrowserLog) {
      simBrowserLog.textContent =
        'ClassroomOS Browser Viewer (controller-chromebook)\n' +
        'Waiting for a tmate invitation from the host.\n' +
        'Run "tmate" on the left terminal, then click Connect or paste the link below.';
    }
    if (simPredictSelect) simPredictSelect.value = '';
    if (simPredictFeedback) {
      simPredictFeedback.textContent = 'Choose a prediction, then run hostname on the right.';
      simPredictFeedback.className = 'ssh-inline-feedback';
    }
    if (simDiagSelect) simDiagSelect.value = '';
    if (simDiagFeedback) {
      simDiagFeedback.textContent = 'Run top and free -h / df -h / first.';
      simDiagFeedback.className = 'ssh-inline-feedback';
    }
    updateSimBadges();
  }

  function connectSimViewer(modeOrUrl) {
    const trimmed = modeOrUrl.trim();
    if (simState.sessionKilled && (trimmed === SIM_RW_URL || trimmed === SIM_RO_URL || trimmed === 'expired')) {
      simState.lastExpiredAttempted = true;
      appendLog(simBrowserLog, [
        `> Opening ${trimmed === 'expired' ? SIM_RW_URL : trimmed}`,
        '404 / Session expired: the host closed this session with tmate kill-session.'
      ]);
      completeMission('kill-session');
      updateSimBadges();
      return;
    }

    if (!simState.tmateRunning) {
      appendLog(simBrowserLog, '[viewer] No active host session. Run "tmate" on the Old Host PC first.');
      return;
    }

    let mode = null;
    if (trimmed === 'rw' || trimmed === SIM_RW_URL) mode = 'rw';
    else if (trimmed === 'ro' || trimmed === SIM_RO_URL) mode = 'ro';
    else {
      appendLog(simBrowserLog, `[viewer] Invalid practice link. Use ${SIM_RW_URL} or ${SIM_RO_URL}.`);
      return;
    }

    simState.viewerMode = mode;
    if (mode === 'rw') {
      appendLog(simBrowserLog, [
        `[connected] ${SIM_RW_URL} · Read-Write control active.`,
        '[relay] Your keystrokes now run inside student@old-dell-lab:~'
      ]);
      appendLog(simHostLog, '[tmate] A web client joined (read-write).');
      completeMission('pair-session');
    } else {
      appendLog(simBrowserLog, [
        `[connected] ${SIM_RO_URL} · Read-Only view active.`,
        '[relay] You can watch output live, but keyboard input is blocked.'
      ]);
      appendLog(simHostLog, '[tmate] A web client joined (read-only).');
      completeMission('pair-session');
    }
    updateSimBadges();
  }

  function runHostCommand(rawCmd, source) {
    const cmd = rawCmd.trim();
    if (!cmd) return;

    const line = `student@old-dell-lab:~$ ${cmd}`;
    appendLog(simHostLog, line);
    if (simState.viewerMode !== 'disconnected') {
      const originNote = source === 'browser' ? '  [via browser]' : '  [typed at host]';
      appendLog(simBrowserLog, `${line}${originNote}`);
    }

    let out = [];
    if (cmd === 'clear') {
      simHostLog.textContent = '';
      if (simState.viewerMode !== 'disconnected') simBrowserLog.textContent = '';
      return;
    } else if (cmd === 'help') {
      out = [
        'Supported host commands:',
        '  command -v tmate   tmate              tmate show-messages   tmate kill-session',
        '  hostname           whoami             pwd                   ls / ls -la',
        '  cat /etc/os-release                   uname -m              echo <message>',
        '  uptime             top                free -h               df -h /',
        '  ip -br address     ip route           getent hosts tmate.io clear'
      ];
    } else if (cmd === 'command -v tmate') {
      out = ['/usr/bin/tmate'];
    } else if (cmd === 'tmate') {
      if (simState.tmateRunning) {
        out = [
          'tmate session already active.',
          `web session:           ${SIM_RW_URL}`,
          `web session read only: ${SIM_RO_URL}`
        ];
      } else {
        simState.tmateRunning = true;
        simState.sessionKilled = false;
        out = [
          '[tmate] Connecting outbound SSH tunnel to nyc1.tmate.io:22 ...',
          '[tmate] Session ready!',
          `web session:           ${SIM_RW_URL}`,
          `web session read only: ${SIM_RO_URL}`,
          'Tip: Click "Connect Read-Write" or "Connect Read-Only" above, or paste a URL into the Browser Viewer.'
        ];
      }
    } else if (cmd === 'tmate show-messages') {
      if (!simState.tmateRunning) {
        out = ['No active tmate session. Run "tmate" first.'];
      } else {
        out = [
          `web session:           ${SIM_RW_URL}`,
          `web session read only: ${SIM_RO_URL}`
        ];
      }
    } else if (cmd === 'tmate kill-session') {
      if (!simState.tmateRunning) {
        out = ['no server running on /tmp/tmate-1000/default'];
      } else {
        simState.tmateRunning = false;
        simState.sessionKilled = true;
        const wasConnected = simState.viewerMode !== 'disconnected';
        simState.viewerMode = 'disconnected';
        out = ['[tmate] Session killed. Both web invitations are now expired.'];
        if (wasConnected) {
          appendLog(simBrowserLog, '[disconnected] Session terminated by host (tmate kill-session).');
        }
      }
    } else if (cmd === 'hostname') {
      out = ['old-dell-lab'];
      if (source === 'browser' && simPredictSelect) {
        if (simPredictSelect.value === 'old-dell-lab') {
          if (simPredictFeedback) {
            simPredictFeedback.textContent = 'Correct! Even typed from the Chromebook browser, hostname ran on old-dell-lab.';
            simPredictFeedback.className = 'ssh-inline-feedback';
          }
          completeMission('predict-host');
        } else if (simPredictSelect.value === 'controller-chromebook') {
          if (simPredictFeedback) {
            simPredictFeedback.textContent = 'Surprise: it printed old-dell-lab, not controller-chromebook! Try choosing old-dell-lab and running hostname again.';
            simPredictFeedback.className = 'ssh-inline-feedback is-warn';
          }
        } else if (simPredictFeedback) {
          simPredictFeedback.textContent = 'Select a prediction first, then run hostname from the Browser Viewer.';
          simPredictFeedback.className = 'ssh-inline-feedback is-warn';
        }
      }
    } else if (cmd === 'whoami') {
      out = ['student'];
    } else if (cmd === 'pwd') {
      out = ['/home/student'];
    } else if (cmd === 'ls') {
      out = ['Desktop  Documents  Downloads  steam-notes.txt'];
    } else if (cmd === 'ls -la') {
      out = [
        'total 32',
        'drwxr-xr-x 5 student student 4096 Dec  2 10:15 .',
        'drwxr-xr-x 3 root    root    4096 Sep 14 08:00 ..',
        '-rw------- 1 student student  220 Sep 14 08:00 .bash_history',
        'drwxr-xr-x 2 student student 4096 Nov 18 14:22 Documents',
        '-rw-r--r-- 1 student student  412 Dec  1 09:40 steam-notes.txt'
      ];
    } else if (cmd === 'cat /etc/os-release') {
      out = [
        'PRETTY_NAME="Ubuntu 22.04.4 LTS"',
        'NAME="Ubuntu"',
        'VERSION_ID="22.04"'
      ];
    } else if (cmd === 'uname -m') {
      out = ['x86_64'];
    } else if (cmd === 'uptime') {
      out = [' 12:18:04 up 14 days,  3:22,  1 user,  load average: 2.84, 2.41, 1.95'];
    } else if (cmd === 'top') {
      simState.inspectedTop = true;
      out = [
        'top - 12:18:10 up 14 days,  1 user,  load average: 2.84, 2.41, 1.95',
        '%Cpu(s): 94.8 us,  3.1 sy,  0.0 ni,  2.1 id',
        'MiB Mem :   1944.0 total,    186.2 free,    847.4 used,   910.4 buff/cache',
        '  PID USER      %CPU %MEM    TIME+ COMMAND',
        ' 2418 student   94.2  8.4  41:17.3 update-indexer',
        ' 1104 student    1.8  3.1   0:42.1 tmate',
        '  412 root       0.4  1.2   0:11.0 systemd-journald',
        '(Pressed q automatically after two snapshots)'
      ];
    } else if (cmd === 'free -h') {
      simState.inspectedResource = true;
      out = [
        '               total        used        free      shared  buff/cache   available',
        'Mem:           1.9Gi       847Mi       186Mi        24Mi       910Mi       910Mi',
        'Swap:          2.0Gi        12Mi       1.9Gi'
      ];
    } else if (cmd === 'df -h /') {
      simState.inspectedResource = true;
      out = [
        'Filesystem      Size  Used Avail Use% Mounted on',
        '/dev/sda2        29G   10G   18G  38% /'
      ];
    } else if (cmd === 'ip -br address') {
      out = [
        'lo               UNKNOWN        127.0.0.1/8 ::1/128',
        'enp0s25          UP             192.168.1.47/24'
      ];
    } else if (cmd === 'ip route') {
      out = [
        'default via 192.168.1.1 dev enp0s25 proto dhcp metric 100',
        '192.168.1.0/24 dev enp0s25 proto kernel scope link src 192.168.1.47'
      ];
    } else if (cmd === 'getent hosts tmate.io') {
      out = ['138.197.69.124  tmate.io'];
    } else if (cmd.startsWith('echo ')) {
      out = [cmd.slice(5)];
    } else {
      out = [`bash: ${cmd.split(/\s+/)[0]}: command not found in practice lab (try "help")`];
    }

    if (out.length) {
      appendLog(simHostLog, out);
      if (simState.viewerMode !== 'disconnected') {
        appendLog(simBrowserLog, out);
      }
    }
    updateSimBadges();
  }

  function attachHistory(input, keyArr, idxKey) {
    if (!input) return;
    input.addEventListener('keydown', event => {
      const list = simState[keyArr];
      if (!list.length) return;
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (simState[idxKey] === -1) simState[idxKey] = list.length - 1;
        else if (simState[idxKey] > 0) simState[idxKey] -= 1;
        input.value = list[simState[idxKey]] || '';
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (simState[idxKey] === -1) return;
        if (simState[idxKey] < list.length - 1) {
          simState[idxKey] += 1;
          input.value = list[simState[idxKey]] || '';
        } else {
          simState[idxKey] = -1;
          input.value = '';
        }
      }
    });
  }

  attachHistory(simHostInput, 'hostHistory', 'hostHistIdx');
  attachHistory(simBrowserInput, 'browserHistory', 'browserHistIdx');

  if (simHostForm && simHostInput) {
    simHostForm.addEventListener('submit', event => {
      event.preventDefault();
      const val = simHostInput.value.trim();
      if (!val) return;
      simState.hostHistory.push(val);
      simState.hostHistIdx = -1;
      simHostInput.value = '';
      runHostCommand(val, 'host');
    });
  }

  if (simBrowserForm && simBrowserInput) {
    simBrowserForm.addEventListener('submit', event => {
      event.preventDefault();
      const val = simBrowserInput.value.trim();
      if (!val) return;
      simState.browserHistory.push(val);
      simState.browserHistIdx = -1;
      simBrowserInput.value = '';

      if (val.startsWith('https://tmate.io/t/')) {
        connectSimViewer(val);
        return;
      }

      if (simState.viewerMode === 'disconnected') {
        appendLog(simBrowserLog, '[viewer] Not connected. Paste a practice URL (or click Connect Read-Write) first.');
        return;
      }

      if (simState.viewerMode === 'ro') {
        if (val === 'clear') {
          simBrowserLog.textContent = '';
          return;
        }
        appendLog(simBrowserLog, `[read-only] Blocked "${val}" — /t/ro- sessions cannot send keystrokes to the host.`);
        completeMission('ro-vs-rw');
        return;
      }

      runHostCommand(val, 'browser');
    });
  }

  document.querySelectorAll('[data-sim-host-cmd]').forEach(btn => {
    btn.addEventListener('click', () => {
      runHostCommand(btn.dataset.simHostCmd, 'host');
      simHostInput?.focus();
    });
  });

  document.querySelectorAll('[data-sim-browser-cmd]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.simBrowserCmd;
      if (simState.viewerMode === 'disconnected') {
        appendLog(simBrowserLog, '[viewer] Not connected yet. Run "tmate" on the host, then click Connect Read-Write.');
      } else if (simState.viewerMode === 'ro') {
        appendLog(simBrowserLog, `[read-only] Blocked "${cmd}" — /t/ro- sessions cannot send keystrokes.`);
        completeMission('ro-vs-rw');
      } else {
        runHostCommand(cmd, 'browser');
      }
      simBrowserInput?.focus();
    });
  });

  if (simConnectRw) simConnectRw.addEventListener('click', () => connectSimViewer('rw'));
  if (simConnectRo) simConnectRo.addEventListener('click', () => connectSimViewer('ro'));
  if (simTestExpired) simTestExpired.addEventListener('click', () => connectSimViewer('expired'));
  if (simResetBtn) simResetBtn.addEventListener('click', resetSim);

  if (simDiagSelect && simDiagFeedback) {
    simDiagSelect.addEventListener('change', () => {
      const choice = simDiagSelect.value;
      if (!choice) {
        simDiagFeedback.textContent = 'Run top and free -h / df -h / first.';
        simDiagFeedback.className = 'ssh-inline-feedback';
        return;
      }
      if (!simState.inspectedTop || !simState.inspectedResource) {
        simDiagFeedback.textContent = 'Inspect the host first: run "top" and either "free -h" or "df -h /" to gather evidence.';
        simDiagFeedback.className = 'ssh-inline-feedback is-warn';
        return;
      }
      if (choice === 'cpu') {
        simDiagFeedback.textContent = 'Verified! update-indexer is pinning CPU at 94.2%, while RAM (910Mi avail) and Disk (18G avail) are healthy.';
        simDiagFeedback.className = 'ssh-inline-feedback';
        completeMission('diagnose-slow');
      } else if (choice === 'ram') {
        simDiagFeedback.textContent = 'Check free -h again: 910Mi of 1.9Gi is still available and swap is nearly unused (12Mi).';
        simDiagFeedback.className = 'ssh-inline-feedback is-warn';
      } else if (choice === 'disk') {
        simDiagFeedback.textContent = 'Check df -h / again: 18G is available (only 38% used). Look at top for the real culprit.';
        simDiagFeedback.className = 'ssh-inline-feedback is-warn';
      }
    });
  }

  resetSim();

  // -------------------------------------------------------------------------
  // 5. Relay & Security Visualizer (#panel-relay)
  // -------------------------------------------------------------------------
  const RELAY_SCENARIOS = {
    outbound: {
      title: 'Outbound SSH Tunnel (No Router Port Forwarding)',
      steps: [
        {
          tag: 'Step 1 of 3 · Host initiates',
          text: 'The old host PC runs "tmate". It opens an outbound SSH connection through the school or home NAT firewall to tmate.io.',
          browser: 'idle',
          relay: 'active',
          host: 'active',
          arrowHostRelay: 'active',
          arrowRelayBrowser: 'dim',
          packet: 'Outbound SSH →'
        },
        {
          tag: 'Step 2 of 3 · Relay assigns tokens',
          text: 'The tmate relay holds the encrypted session open and returns two unique HTTPS invitation tokens: one writable and one read-only.',
          browser: 'dim',
          relay: 'active',
          host: 'active',
          arrowHostRelay: 'active',
          arrowRelayBrowser: 'dim',
          packet: '← Session URLs'
        },
        {
          tag: 'Step 3 of 3 · Browser joins via HTTPS',
          text: 'You paste the HTTPS web link into this browser. Both devices meet at the relay without opening inbound firewall ports.',
          browser: 'active',
          relay: 'active',
          host: 'active',
          arrowHostRelay: 'active',
          arrowRelayBrowser: 'active',
          packet: 'HTTPS / WebSocket ↔'
        }
      ]
    },
    hostname: {
      title: 'Where Does "hostname" Execute?',
      steps: [
        {
          tag: 'Step 1 of 3 · Keystrokes leave browser',
          text: 'You type "hostname" on your Chromebook. Only raw keystrokes travel over HTTPS/WebSocket to the tmate relay.',
          browser: 'active',
          relay: 'active',
          host: 'dim',
          arrowHostRelay: 'dim',
          arrowRelayBrowser: 'active',
          packet: 'Keys: "hostname\\n" →'
        },
        {
          tag: 'Step 2 of 3 · Host CPU runs command',
          text: 'The relay forwards keystrokes over the SSH tunnel to old-dell-lab. The old computer’s shell and CPU execute hostname.',
          browser: 'dim',
          relay: 'active',
          host: 'active',
          arrowHostRelay: 'active',
          arrowRelayBrowser: 'dim',
          packet: 'Executes on old-dell-lab'
        },
        {
          tag: 'Step 3 of 3 · Output streams back',
          text: 'Text output ("old-dell-lab") travels back through the relay and is painted inside your browser viewer.',
          browser: 'active',
          relay: 'active',
          host: 'active',
          arrowHostRelay: 'active',
          arrowRelayBrowser: 'active',
          packet: '← Output: "old-dell-lab"'
        }
      ]
    },
    permissions: {
      title: 'Read-Only (/t/ro-) vs Read-Write Control',
      steps: [
        {
          tag: 'Step 1 of 3 · Host shares /t/ro- link',
          text: 'For a live class demo, the host shares only the "web session read only" URL containing /t/ro-.',
          browser: 'active',
          relay: 'active',
          host: 'active',
          arrowHostRelay: 'dim',
          arrowRelayBrowser: 'active',
          packet: 'Token: ro-… (view only)'
        },
        {
          tag: 'Step 2 of 3 · Relay blocks viewer input',
          text: 'If a viewer tries typing a command, the relay checks the token permission and drops keyboard writes before they reach the host.',
          browser: 'active',
          relay: 'warn',
          host: 'dim',
          arrowHostRelay: 'blocked',
          arrowRelayBrowser: 'warn',
          packet: 'Write blocked by relay!'
        },
        {
          tag: 'Step 3 of 3 · Host output still streams',
          text: 'Meanwhile, commands typed directly at the host keyboard still stream outward to every read-only viewer.',
          browser: 'active',
          relay: 'active',
          host: 'active',
          arrowHostRelay: 'active',
          arrowRelayBrowser: 'active',
          packet: '← Live stdout stream'
        }
      ]
    },
    kill: {
      title: 'Leave Terminal vs tmate kill-session',
      steps: [
        {
          tag: 'Step 1 of 3 · Clicking "Leave terminal"',
          text: 'Closing the viewer in this page only disconnects your browser tab. The relay tunnel from the host stays alive!',
          browser: 'dim',
          relay: 'active',
          host: 'active',
          arrowHostRelay: 'active',
          arrowRelayBrowser: 'dim',
          packet: 'Anyone with URL could still join'
        },
        {
          tag: 'Step 2 of 3 · Host runs tmate kill-session',
          text: 'When the host runs "tmate kill-session" (or exits the tmate shell), the host closes the SSH tunnel and tells the relay to destroy the session.',
          browser: 'dim',
          relay: 'warn',
          host: 'active',
          arrowHostRelay: 'blocked',
          arrowRelayBrowser: 'dim',
          packet: 'Tunnel closed by host'
        },
        {
          tag: 'Step 3 of 3 · Old links are dead',
          text: 'Anyone opening the old https://tmate.io/t/ link now gets an expired session error. Verify by testing the old link.',
          browser: 'dim',
          relay: 'dim',
          host: 'dim',
          arrowHostRelay: 'blocked',
          arrowRelayBrowser: 'blocked',
          packet: 'Session expired (404)'
        }
      ]
    }
  };

  const relayScenarioBtns = [...document.querySelectorAll('[data-relay-scenario]')];
  const relayStepTag = document.querySelector('#relay-step-tag');
  const relayTitleEl = document.querySelector('#relay-step-title');
  const relayTextEl = document.querySelector('#relay-step-text');
  const relayPrevBtn = document.querySelector('#relay-prev');
  const relayNextBtn = document.querySelector('#relay-next');
  const relayAutoBtn = document.querySelector('#relay-auto');
  const relayPacketText = document.querySelector('#relay-packet-text');
  const relayBoxBrowser = document.querySelector('#relay-node-browser');
  const relayBoxRelay = document.querySelector('#relay-node-relay');
  const relayBoxHost = document.querySelector('#relay-node-host');
  const relayLinkLeft = document.querySelector('#relay-link-left');
  const relayLinkRight = document.querySelector('#relay-link-right');

  let currentScenario = 'outbound';
  let currentStep = 0;
  let relayTimer = null;

  function applyBoxStyle(rect, state) {
    if (!rect) return;
    if (state === 'active') {
      rect.setAttribute('stroke', '#176b5e');
      rect.setAttribute('stroke-width', '3.5');
      rect.setAttribute('opacity', '1');
    } else if (state === 'warn') {
      rect.setAttribute('stroke', '#b45309');
      rect.setAttribute('stroke-width', '3.5');
      rect.setAttribute('opacity', '1');
    } else {
      rect.setAttribute('stroke', '#94a3b8');
      rect.setAttribute('stroke-width', '1.8');
      rect.setAttribute('opacity', '0.55');
    }
  }

  function applyLinkStyle(line, state) {
    if (!line) return;
    if (state === 'active') {
      line.setAttribute('stroke', '#176b5e');
      line.setAttribute('stroke-width', '4');
      line.removeAttribute('stroke-dasharray');
    } else if (state === 'warn') {
      line.setAttribute('stroke', '#b45309');
      line.setAttribute('stroke-width', '4');
      line.setAttribute('stroke-dasharray', '6 4');
    } else if (state === 'blocked') {
      line.setAttribute('stroke', '#b42318');
      line.setAttribute('stroke-width', '3');
      line.setAttribute('stroke-dasharray', '5 5');
    } else {
      line.setAttribute('stroke', '#94a3b8');
      line.setAttribute('stroke-width', '2');
      line.setAttribute('stroke-dasharray', '4 4');
    }
  }

  function renderRelay() {
    const scenario = RELAY_SCENARIOS[currentScenario];
    if (!scenario) return;
    const step = scenario.steps[currentStep];
    relayScenarioBtns.forEach(btn => {
      const active = btn.dataset.relayScenario === currentScenario;
      btn.setAttribute('aria-pressed', String(active));
    });
    if (relayStepTag) relayStepTag.textContent = step.tag;
    if (relayTitleEl) relayTitleEl.textContent = scenario.title;
    if (relayTextEl) relayTextEl.textContent = step.text;
    if (relayPacketText) relayPacketText.textContent = step.packet;
    applyBoxStyle(relayBoxBrowser, step.browser);
    applyBoxStyle(relayBoxRelay, step.relay);
    applyBoxStyle(relayBoxHost, step.host);
    applyLinkStyle(relayLinkLeft, step.arrowRelayBrowser);
    applyLinkStyle(relayLinkRight, step.arrowHostRelay);
  }

  function stopRelayAuto() {
    if (relayTimer !== null) {
      clearInterval(relayTimer);
      relayTimer = null;
    }
    if (relayAutoBtn) {
      relayAutoBtn.setAttribute('aria-pressed', 'false');
      relayAutoBtn.textContent = 'Auto-Play: Off';
    }
  }

  relayScenarioBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      currentScenario = btn.dataset.relayScenario;
      currentStep = 0;
      renderRelay();
    });
  });

  if (relayPrevBtn) {
    relayPrevBtn.addEventListener('click', () => {
      const total = RELAY_SCENARIOS[currentScenario].steps.length;
      currentStep = (currentStep - 1 + total) % total;
      renderRelay();
    });
  }
  if (relayNextBtn) {
    relayNextBtn.addEventListener('click', () => {
      const total = RELAY_SCENARIOS[currentScenario].steps.length;
      currentStep = (currentStep + 1) % total;
      renderRelay();
    });
  }
  if (relayAutoBtn) {
    relayAutoBtn.addEventListener('click', () => {
      if (relayTimer !== null) {
        stopRelayAuto();
        return;
      }
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const intervalMs = reduced ? 3600 : 2400;
      relayAutoBtn.setAttribute('aria-pressed', 'true');
      relayAutoBtn.textContent = 'Auto-Play: On';
      relayTimer = setInterval(() => {
        const total = RELAY_SCENARIOS[currentScenario].steps.length;
        currentStep = (currentStep + 1) % total;
        renderRelay();
      }, intervalMs);
    });
  }
  renderRelay();

  // -------------------------------------------------------------------------
  // 6. Interactive Host Setup Wizard (#panel-wizard)
  // -------------------------------------------------------------------------
  const WIZARD_DATA = {
    linux: {
      sub: null,
      steps: [
        { title: 'Check if tmate is already installed', desc: 'If it prints a path like /usr/bin/tmate, skip straight to running tmate.', cmd: 'command -v tmate' },
        { title: 'Check OS version and CPU architecture', desc: 'Confirm Debian/Ubuntu/Raspberry Pi OS release and whether it is x86_64 or arm.', cmd: 'cat /etc/os-release && uname -m' },
        { title: 'Verify free disk space and memory', desc: 'Look under Avail (disk) and available (RAM) before installing packages.', cmd: 'df -h / && free -h' },
        { title: 'Confirm network & tmate.io DNS reachability', desc: 'Verify an active interface, default route, and name resolution.', cmd: 'ip -br address && getent hosts tmate.io' },
        { title: 'Update package list and install tmate', desc: 'Review disk space prompted by apt before confirming.', cmd: 'sudo apt update && sudo apt install tmate' },
        { title: 'Launch tmate and share web session link', desc: 'Paste the writable web session link (or read-only link for demos) into Tab 1.', cmd: 'tmate' }
      ]
    },
    win10_wsl: {
      sub: 'wsl',
      steps: [
        { title: 'Verify Windows build number (19041+)', desc: 'Press Win + R, type cmd, and check OS Build in systeminfo.', cmd: 'systeminfo' },
        { title: 'Check existing WSL Ubuntu install', desc: 'Open PowerShell. If Ubuntu appears, start it with wsl -d Ubuntu.', cmd: 'wsl --list --verbose' },
        { title: 'Install Ubuntu on Windows (if missing)', desc: 'Open PowerShell as Administrator, restart when prompted, and create a Linux user.', cmd: 'wsl --install -d Ubuntu' },
        { title: 'Install tmate inside Ubuntu', desc: 'Windows files accessible to your account appear under /mnt/c.', cmd: 'sudo apt update && sudo apt install tmate' },
        { title: 'Start tmate inside Ubuntu', desc: 'Keep the window open and paste the web session link into Tab 1.', cmd: 'tmate' }
      ]
    },
    win10_usb: {
      sub: 'usb',
      steps: [
        { title: 'Inspect Windows drive & network first', desc: 'Run dir, tasklist, and ipconfig in Command Prompt before rebooting.', cmd: 'dir %SystemDrive%\\ && ipconfig' },
        { title: 'Prepare a Linux Live USB on the working PC', desc: 'Match the old PC processor and firmware. Writing erases the USB drive.', cmd: null },
        { title: 'Boot from USB and select "Try Ubuntu"', desc: 'Do not modify the internal Windows drive. Plug in Ethernet if possible.', cmd: null },
        { title: 'Install tmate in the temporary live terminal', desc: 'Live-session packages vanish on reboot; remove USB afterward to return to Windows.', cmd: 'sudo apt update && sudo apt install tmate' },
        { title: 'Run tmate and share the invitation', desc: 'Return to this working browser with the web session URL.', cmd: 'tmate' }
      ]
    },
    win7: {
      sub: null,
      steps: [
        { title: 'Open Command Prompt & inspect systeminfo', desc: 'Press Win + R, type cmd, and note OS version, RAM, and architecture.', cmd: 'systeminfo' },
        { title: 'Check free space, running tasks & IPv4', desc: 'Record free bytes, busy processes, and active network adapter.', cmd: 'dir %SystemDrive%\\ && tasklist && ipconfig' },
        { title: 'Create a Linux Live USB on the working device', desc: 'Windows 7/8/8.1 lack WSL2; use a bootable Linux live USB without wiping the disk.', cmd: null },
        { title: 'Boot Live USB, connect Ethernet, install tmate', desc: 'Run apt inside the live session and launch tmate to pair with this browser.', cmd: 'sudo apt update && sudo apt install tmate && tmate' }
      ]
    },
    mac: {
      sub: null,
      steps: [
        { title: 'Check if tmate is already installed', desc: 'If a path prints, jump right to tmate.', cmd: 'command -v tmate' },
        { title: 'Check macOS version and free disk space', desc: 'Ensure Homebrew supports your macOS release and storage is healthy.', cmd: 'sw_vers && df -h /' },
        { title: 'Verify Homebrew and install tmate', desc: 'Homebrew installs tmate cleanly on supported macOS versions.', cmd: 'command -v brew && brew install tmate' },
        { title: 'Start tmate and share web session link', desc: 'Keep the Mac terminal open; run tmate kill-session when finished.', cmd: 'tmate' }
      ]
    },
    unsure: {
      sub: null,
      steps: [
        { title: 'Look at the prompt or login screen', desc: 'Does it start with C:\\> (Windows cmd), PS C:\\> (PowerShell), or user@host:~$ (Linux/Mac)?', cmd: null },
        { title: 'On Linux or Mac: check shell & tmate', desc: 'Run uname -s to print Darwin (Mac) or Linux, and check tmate.', cmd: 'uname -s && command -v tmate' },
        { title: 'On Windows: check OS & build number', desc: 'Press Win + R, type cmd, and run systeminfo to see Windows version and build.', cmd: 'systeminfo' },
        { title: 'Switch to the matching platform tab above', desc: 'Select Linux, Windows 10/11, Windows 7/8, or macOS once identified.', cmd: null }
      ]
    }
  };

  const wizardBtns = [...document.querySelectorAll('[data-wizard-os]')];
  const wizardSubbar = document.querySelector('#wizard-win-sub');
  const wizardSubBtns = [...document.querySelectorAll('[data-wizard-win-route]')];
  const wizardStepsEl = document.querySelector('#wizard-steps');
  const wizardProgressEl = document.querySelector('#wizard-progress');

  let wizardOs = 'linux';
  let wizardWinRoute = 'wsl';
  const wizardChecked = new Set();

  function activeWizardKey() {
    if (wizardOs === 'win10') return wizardWinRoute === 'usb' ? 'win10_usb' : 'win10_wsl';
    return wizardOs;
  }

  function renderWizard() {
    wizardBtns.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.wizardOs === wizardOs));
    });
    if (wizardSubbar) wizardSubbar.hidden = wizardOs !== 'win10';
    wizardSubBtns.forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.wizardWinRoute === wizardWinRoute));
    });

    const key = activeWizardKey();
    const steps = WIZARD_DATA[key].steps;
    if (!wizardStepsEl) return;
    wizardStepsEl.replaceChildren();

    let checkedCount = 0;
    steps.forEach((step, idx) => {
      const checkId = `${key}-${idx}`;
      const isChecked = wizardChecked.has(checkId);
      if (isChecked) checkedCount += 1;

      const li = document.createElement('li');
      li.className = `ssh-wizard-card${isChecked ? ' is-checked' : ''}`;

      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = isChecked;
      box.addEventListener('change', () => {
        if (box.checked) wizardChecked.add(checkId);
        else wizardChecked.delete(checkId);
        renderWizard();
      });

      const titleSpan = document.createElement('span');
      titleSpan.textContent = `${idx + 1}. ${step.title}`;
      label.append(box, titleSpan);

      const desc = document.createElement('p');
      desc.textContent = step.desc;

      li.append(label, desc);

      if (step.cmd) {
        const cmdWrap = document.createElement('div');
        cmdWrap.className = 'ssh-wizard-cmd';
        const code = document.createElement('code');
        code.textContent = step.cmd;
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'ssh-mini-btn';
        copyBtn.dataset.copy = step.cmd;
        copyBtn.textContent = 'Copy';
        cmdWrap.append(code, copyBtn);
        li.append(cmdWrap);
      }

      wizardStepsEl.append(li);
    });

    if (wizardProgressEl) {
      wizardProgressEl.textContent = `${checkedCount} / ${steps.length} steps checked`;
    }
  }

  wizardBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      wizardOs = btn.dataset.wizardOs;
      renderWizard();
    });
  });

  wizardSubBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      wizardWinRoute = btn.dataset.wizardWinRoute;
      renderWizard();
    });
  });

  renderWizard();

  // -------------------------------------------------------------------------
  // 7. Diagnostic Observation Log & Knowledge Check
  // -------------------------------------------------------------------------
  const diagForm = document.querySelector('#diag-form');
  const diagFillBtn = document.querySelector('#diag-fill-sim');
  const diagStatus = document.querySelector('#diag-status');
  const diagHostField = document.querySelector('#diag-host');
  const diagCpuField = document.querySelector('#diag-cpu');
  const diagRamField = document.querySelector('#diag-ram');
  const diagDiskField = document.querySelector('#diag-disk');
  const diagBottleneckField = document.querySelector('#diag-bottleneck');
  const diagNotesField = document.querySelector('#diag-notes');

  if (simSendDiag) {
    simSendDiag.addEventListener('click', () => {
      if (diagHostField) diagHostField.value = 'old-dell-lab (student)';
      if (diagCpuField) diagCpuField.value = 'update-indexer · 94.2% CPU';
      if (diagRamField) diagRamField.value = '910 MiB available / 1.9 GiB';
      if (diagDiskField) diagDiskField.value = '18 GiB available (38% used)';
      if (diagBottleneckField) diagBottleneckField.value = 'CPU';
      if (diagNotesField) {
        diagNotesField.value = 'Verified via Practice Lab: high load average (2.84) caused by update-indexer; RAM and storage have headroom.';
      }
      if (diagStatus) diagStatus.textContent = 'Practice Lab measurements loaded into the Diagnostic Log below.';
      document.querySelector('#diag-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  if (diagFillBtn) {
    diagFillBtn.addEventListener('click', () => {
      if (diagHostField) diagHostField.value = 'old-dell-lab (student)';
      if (diagCpuField) diagCpuField.value = 'update-indexer · 94.2% CPU';
      if (diagRamField) diagRamField.value = '910 MiB available / 1.9 GiB';
      if (diagDiskField) diagDiskField.value = '18 GiB available (38% used)';
      if (diagBottleneckField) diagBottleneckField.value = 'CPU';
      if (diagNotesField) {
        diagNotesField.value = 'Load average 2.84; update-indexer stays above 94% across refreshes while RAM and disk remain healthy.';
      }
      if (diagStatus) diagStatus.textContent = 'Sample Practice Lab readings filled in.';
    });
  }

  if (diagForm) {
    diagForm.addEventListener('submit', event => {
      event.preventDefault();
      const report = [
        `Host: ${diagHostField?.value.trim() || 'Not recorded'}`,
        `Top CPU Process: ${diagCpuField?.value.trim() || 'Not recorded'}`,
        `Available RAM: ${diagRamField?.value.trim() || 'Not recorded'}`,
        `Free Disk (/): ${diagDiskField?.value.trim() || 'Not recorded'}`,
        `Primary Bottleneck: ${diagBottleneckField?.value || 'Not selected'}`,
        `Notes: ${diagNotesField?.value.trim() || 'None'}`
      ].join('\n');
      copyText(report, null);
      if (diagStatus) {
        diagStatus.textContent = 'Diagnostic summary prepared (and copied to clipboard if permitted).';
      }
    });
  }

  const QUIZ_ANSWERS = {
    q1: {
      correct: 'b',
      ok: 'Correct — keystrokes travel through the relay, and the host machine executes the command.',
      bad: 'Remember: the browser viewer only sends keystrokes and displays streamed text. The host runs hostname.'
    },
    q2: {
      correct: 'a',
      ok: 'Correct — the /t/ro- URL permits viewing live output while the relay blocks remote typing.',
      bad: 'Read-only links (/t/ro-) block keyboard input while streaming host output.'
    },
    q3: {
      correct: 'b',
      ok: 'Correct — outbound SSH from the host passes through NAT/firewalls to meet the browser at tmate.io.',
      bad: 'Because the host initiates an outbound SSH connection to tmate.io, router port forwarding is not required.'
    },
    q4: {
      correct: 'b',
      ok: 'Correct — Leave terminal only closes your local iframe; tmate kill-session ends the session for everyone.',
      bad: 'Leave terminal only closes your browser viewer. Only tmate kill-session on the host expires the invitation.'
    },
    q5: {
      correct: 'a',
      ok: 'Correct — checking top, free -h, and df -h / separates CPU, memory, and disk issues before making changes.',
      bad: 'Gather evidence with top, free -h, and df -h / before restarting services or deleting files.'
    }
  };

  const quizForm = document.querySelector('#ssh-quiz');
  const quizResult = document.querySelector('#ssh-quiz-result');
  if (quizForm && quizResult) {
    quizForm.addEventListener('submit', event => {
      event.preventDefault();
      let score = 0;
      const total = Object.keys(QUIZ_ANSWERS).length;
      Object.entries(QUIZ_ANSWERS).forEach(([qName, meta]) => {
        const picked = quizForm.querySelector(`input[name="${qName}"]:checked`)?.value || '';
        const noteEl = quizForm.querySelector(`[data-quiz-feedback="${qName}"]`);
        const isCorrect = picked === meta.correct;
        if (isCorrect) score += 1;
        if (noteEl) {
          noteEl.textContent = isCorrect ? meta.ok : meta.bad;
          noteEl.className = `ssh-quiz-note ${isCorrect ? 'is-ok' : 'is-bad'}`;
        }
      });
      quizResult.textContent = `Score: ${score} / ${total}${score === total ? ' — Ready to pair devices responsibly!' : ' — Review the feedback above and try again.'}`;
    });
  }
})();
