/* Godot Game Developer Pathway — Interactive Studio Engine */
(() => {
  const CORE_KEY = 'classroomos-godot-pathway';
  const SHIP_KEY = 'classroomos-godot-pathway-ship-checks';
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const announcer = document.querySelector('[data-global-announcer]');
  const announce = (msg) => {
    if (!announcer) return;
    announcer.textContent = '';
    requestAnimationFrame(() => { announcer.textContent = msg; });
  };

  /* ------------------------------------------------------------------------
     1. INTERACTIVE CONSTELLATION RADAR (Hero)
     ------------------------------------------------------------------------ */
  const studioMeta = {
    inventory: {
      tag: 'STUDIO 09 · DATA → UI',
      title: 'Inventory',
      desc: 'Owns item IDs and counts, emits changed so the HUD redraws.',
      href: '#studio-inventory',
      studioId: 'studio-inventory'
    },
    crafting: {
      tag: 'STUDIO 14 · RULE → TRANSFORM',
      title: 'Crafting & recipes',
      desc: 'Checks every ingredient first, then transforms inputs into output once.',
      href: '#studio-crafting',
      studioId: 'studio-crafting'
    },
    quests: {
      tag: 'STUDIO 12 · EVENT → STORY',
      title: 'Quests & dialogue',
      desc: 'Tracks stable quest states so dialogue always picks the matching line.',
      href: '#studio-quests',
      studioId: 'studio-quests'
    },
    cutscenes: {
      tag: 'STUDIO 13 · TIME → FOCUS',
      title: 'Cutscenes',
      desc: 'Directs the camera and timeline, then restores control via one cleanup.',
      href: '#studio-cutscenes',
      studioId: 'studio-cutscenes'
    },
    saving: {
      tag: 'STUDIO 10 · DISK → STATE',
      title: 'Saving & loading',
      desc: 'Writes durable facts to JSON and validates missing keys on load.',
      href: '#studio-saving',
      studioId: 'studio-saving'
    },
    survival: {
      tag: 'STUDIO 11 · TIME → CHOICE',
      title: 'Survival needs',
      desc: 'Drains meters with delta time and clamps every recovery action.',
      href: '#studio-survival',
      studioId: 'studio-survival'
    }
  };

  const openAndRevealStudio = (studioId) => {
    const el = document.getElementById(studioId);
    if (!el) return;
    // Make sure studio is visible if filtered out
    const allFilter = document.querySelector('[data-studio-filter="all"]');
    if (el.hidden && allFilter) allFilter.click();
    el.open = true;
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    const summary = el.querySelector('summary');
    if (summary) summary.focus({ preventScroll: true });
  };

  const constellation = document.querySelector('[data-constellation]');
  if (constellation) {
    const nodes = [...constellation.querySelectorAll('[data-radar-node]')];
    const wires = [...constellation.querySelectorAll('[data-wire-for]')];
    const core = constellation.querySelector('[data-radar-core]');
    const tagEl = constellation.querySelector('[data-radar-tag]');
    const titleEl = constellation.querySelector('[data-radar-title]');
    const descEl = constellation.querySelector('[data-radar-desc]');
    const jumpEl = constellation.querySelector('[data-radar-jump]');

    const selectNode = (id, pulse = true) => {
      const info = studioMeta[id];
      if (!info) return;
      nodes.forEach((btn) => {
        const active = btn.dataset.radarNode === id;
        btn.classList.toggle('is-selected', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      wires.forEach((w) => w.classList.toggle('is-active', w.dataset.wireFor === id));
      if (tagEl) tagEl.textContent = info.tag;
      if (titleEl) titleEl.textContent = info.title;
      if (descEl) descEl.textContent = info.desc;
      if (jumpEl) jumpEl.setAttribute('href', info.href);
      if (pulse && core && !reducedMotion()) {
        core.classList.remove('is-pulsing');
        void core.offsetWidth;
        core.classList.add('is-pulsing');
        setTimeout(() => core.classList.remove('is-pulsing'), 340);
      }
    };

    nodes.forEach((btn) => {
      btn.addEventListener('click', () => selectNode(btn.dataset.radarNode));
      btn.addEventListener('focus', () => selectNode(btn.dataset.radarNode, false));
      btn.addEventListener('mouseenter', () => selectNode(btn.dataset.radarNode, false));
    });
    if (jumpEl) {
      jumpEl.addEventListener('click', (e) => {
        const target = jumpEl.getAttribute('href')?.slice(1);
        if (target) {
          e.preventDefault();
          openAndRevealStudio(target);
        }
      });
    }
    selectNode('inventory', false);
  }

  /* ------------------------------------------------------------------------
     2. CONSISTENT CORE PROGRESS LABEL + SPINE FILL + RESET
     ------------------------------------------------------------------------ */
  const syncCoreProgressUI = () => {
    let done = [];
    try { done = JSON.parse(localStorage.getItem(CORE_KEY) || '[]'); } catch { done = []; }
    const count = Array.isArray(done) ? done.length : 0;
    const pct = Math.round((count / 8) * 100);
    const label = document.querySelector('[data-progress-label][data-progress-scope="core"]');
    if (label) label.textContent = `${count} of 8 core lessons complete`;
    const pctEl = document.querySelector('[data-progress-pct]');
    if (pctEl) pctEl.textContent = `${pct}%`;
    const spineDone = document.querySelector('[data-spine-done]');
    if (spineDone) spineDone.textContent = String(count);
    const spineFill = document.querySelector('[data-spine-fill]');
    if (spineFill) spineFill.style.height = `${pct}%`;
    const resetBtn = document.querySelector('[data-reset-progress]');
    if (resetBtn) resetBtn.hidden = count === 0;

    document.querySelectorAll('[data-lesson-card]').forEach((card) => {
      const id = card.dataset.lessonCard;
      const complete = Array.isArray(done) && done.includes(id);
      const stateEl = card.querySelector('[data-lesson-state]');
      if (stateEl) stateEl.textContent = complete ? 'Done ✓' : 'Start';
      if (complete) {
        card.setAttribute('aria-label', `${card.querySelector('b')?.textContent || 'Lesson'}, completed`);
      } else {
        card.removeAttribute('aria-label');
      }
    });
  };
  syncCoreProgressUI();

  const resetProgressBtn = document.querySelector('[data-reset-progress]');
  if (resetProgressBtn) {
    let armed = false;
    let armTimer = null;
    resetProgressBtn.addEventListener('click', () => {
      if (!armed) {
        armed = true;
        resetProgressBtn.textContent = 'Confirm reset?';
        announce('Press again to reset saved lesson progress.');
        clearTimeout(armTimer);
        armTimer = setTimeout(() => {
          armed = false;
          resetProgressBtn.textContent = 'Reset progress';
        }, 4000);
        return;
      }
      armed = false;
      clearTimeout(armTimer);
      try { localStorage.removeItem(CORE_KEY); } catch {}
      document.querySelectorAll('[data-lesson-card]').forEach((c) => c.classList.remove('is-complete'));
      const bar = document.querySelector('[data-course-progress]');
      if (bar) {
        bar.style.width = '0%';
        bar.parentElement?.setAttribute('aria-valuenow', '0');
      }
      resetProgressBtn.textContent = 'Reset progress';
      syncCoreProgressUI();
      announce('Core lesson progress reset to 0 of 8.');
    });
  }

  /* ------------------------------------------------------------------------
     3. LIVE SIGNAL BUS SIMULATOR (overrides/enhances base lab)
     ------------------------------------------------------------------------ */
  const lab = document.querySelector('[data-event-lab]');
  if (lab) {
    const state = { berries: 0, quest: 'LOCKED', hunger: 72, saved: false };
    const wsBerries = lab.querySelector('[data-ws-berries]');
    const wsQuest = lab.querySelector('[data-ws-quest]');
    const wsHunger = lab.querySelector('[data-ws-hunger]');
    const wsSave = lab.querySelector('[data-ws-save]');
    const logEl = lab.querySelector('[data-console-log]');
    const sourceBox = lab.querySelector('[data-signal-source]');
    const busPaths = [...lab.querySelectorAll('.gd-bus-path')];
    const packets = [...lab.querySelectorAll('.gd-bus-packet')];

    const flashChip = (el) => {
      const wrap = el?.closest('span');
      if (!wrap) return;
      wrap.classList.remove('is-updated');
      void wrap.offsetWidth;
      wrap.classList.add('is-updated');
      setTimeout(() => wrap.classList.remove('is-updated'), 850);
    };

    const renderWorldState = (changed = []) => {
      if (wsBerries) wsBerries.textContent = String(state.berries);
      if (wsQuest) wsQuest.textContent = state.quest;
      if (wsHunger) wsHunger.textContent = `${state.hunger}%`;
      if (wsSave) wsSave.textContent = state.saved ? 'v1 written' : 'empty';
      if (changed.includes('berries')) flashChip(wsBerries);
      if (changed.includes('quest')) flashChip(wsQuest);
      if (changed.includes('hunger')) flashChip(wsHunger);
      if (changed.includes('save')) flashChip(wsSave);
    };

    const appendLog = (kind, text) => {
      if (!logEl) return;
      const li = document.createElement('li');
      li.className = `log-${kind}`;
      li.textContent = text;
      logEl.appendChild(li);
      while (logEl.children.length > 10) logEl.removeChild(logEl.firstElementChild);
      logEl.scrollTop = logEl.scrollHeight;
    };

    const animatePackets = () => {
      if (sourceBox) {
        sourceBox.classList.remove('is-firing');
        void sourceBox.offsetWidth;
        sourceBox.classList.add('is-firing');
        setTimeout(() => sourceBox.classList.remove('is-firing'), 650);
      }
      busPaths.forEach((p) => {
        p.classList.remove('is-firing');
        void p.offsetWidth;
        p.classList.add('is-firing');
        setTimeout(() => p.classList.remove('is-firing'), 700);
      });
      const receivers = [...lab.querySelectorAll('.gd-receiver')];
      if (reducedMotion()) {
        receivers.forEach((r) => r.classList.add('is-hit'));
        setTimeout(() => receivers.forEach((r) => r.classList.remove('is-hit')), 550);
        return;
      }
      busPaths.forEach((path, i) => {
        const pkt = packets[i];
        if (!pkt || typeof path.getTotalLength !== 'function') return;
        const len = path.getTotalLength();
        const start = performance.now() + i * 70;
        const dur = 420;
        const step = (now) => {
          const t = (now - start) / dur;
          if (t < 0) { requestAnimationFrame(step); return; }
          if (t >= 1) {
            pkt.style.opacity = '0';
            const r = receivers[i];
            if (r) {
              r.classList.add('is-hit');
              setTimeout(() => r.classList.remove('is-hit'), 420);
            }
            return;
          }
          const pt = path.getPointAtLength(t * len);
          pkt.setAttribute('cx', pt.x.toFixed(1));
          pkt.setAttribute('cy', pt.y.toFixed(1));
          pkt.style.opacity = '1';
          requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    };

    let currentEvent = 'berry';
    const triggerEvent = (id, mutate = true) => {
      currentEvent = id;
      const changed = [];
      if (mutate) {
        if (id === 'berry') {
          state.berries += 1;
          changed.push('berries');
          if (state.quest === 'ACTIVE' && state.berries >= 2) {
            state.quest = 'READY';
            changed.push('quest');
          }
          appendLog('emit', `[emit] item_collected("berry")`);
          appendLog('recv', `[recv] Inventory -> items["berry"] = ${state.berries}`);
          if (changed.includes('quest')) {
            appendLog('ok', `[recv] QuestLog -> repair_radio = READY`);
          } else {
            appendLog('recv', `[recv] HUD -> redraw_slot("berry", ${state.berries})`);
          }
        } else if (id === 'npc') {
          if (state.quest === 'LOCKED') {
            state.quest = 'ACTIVE';
            changed.push('quest');
            appendLog('emit', `[emit] interaction_started("mechanic")`);
            appendLog('ok', `[recv] QuestLog -> repair_radio = ACTIVE`);
          } else if (state.quest === 'READY') {
            state.quest = 'COMPLETE';
            changed.push('quest');
            appendLog('emit', `[emit] interaction_started("mechanic")`);
            appendLog('ok', `[recv] QuestLog -> repair_radio = COMPLETE`);
          } else {
            appendLog('emit', `[emit] interaction_started("mechanic")`);
            appendLog('recv', `[recv] Dialogue -> line for ${state.quest}`);
          }
        } else if (id === 'camp') {
          state.hunger = 100;
          state.saved = true;
          changed.push('hunger', 'save');
          appendLog('emit', `[emit] rest_requested("camp_01")`);
          appendLog('recv', `[recv] Survival -> hunger clamped to 100%`);
          appendLog('ok', `[recv] SaveManager -> wrote user://save.json`);
        } else if (id === 'gate') {
          appendLog('emit', `[emit] area_entered("launch_gate")`);
          if (state.quest === 'READY' || state.quest === 'COMPLETE') {
            appendLog('ok', `[recv] Gate -> unlocked! Cutscene.play("launch")`);
          } else {
            appendLog('warn', `[recv] Gate -> locked (quest is ${state.quest})`);
          }
        }
      }

      // Sync aria-pressed on buttons
      lab.querySelectorAll('[data-event]').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.event === id));
      });

      // Enhance receiver text dynamically for gate / quest feedback
      const rec = lab.querySelector('[data-lab-receivers]');
      if (rec && id === 'gate') {
        const unlocked = state.quest === 'READY' || state.quest === 'COMPLETE';
        const firstCard = rec.querySelector('.gd-receiver');
        if (firstCard) {
          const b = firstCard.querySelector('b');
          const sp = firstCard.querySelector('span');
          if (b) b.textContent = unlocked ? 'ACCESS GRANTED' : 'ACCESS LOCKED';
          if (sp) sp.textContent = unlocked
            ? 'Quest condition satisfied; triggers the launch sequence.'
            : 'Talk to the mechanic and collect 2 berries first.';
        }
      }

      renderWorldState(changed);
      animatePackets();
    };

    // Listen after base godot-pathway.js renders content
    lab.querySelectorAll('[data-event]').forEach((btn) => {
      btn.addEventListener('click', () => triggerEvent(btn.dataset.event, true));
    });
    lab.querySelector('[data-lab-replay]')?.addEventListener('click', () => {
      appendLog('emit', `[replay] ${currentEvent}`);
      animatePackets();
    });
    lab.querySelector('[data-lab-reset]')?.addEventListener('click', () => {
      state.berries = 0; state.quest = 'LOCKED'; state.hunger = 72; state.saved = false;
      if (logEl) logEl.innerHTML = '';
      appendLog('recv', '[reset] World state cleared to defaults.');
      renderWorldState(['berries', 'quest', 'hunger', 'save']);
      announce('Signal bus simulation reset.');
    });
    lab.querySelector('[data-console-clear]')?.addEventListener('click', () => {
      if (logEl) logEl.innerHTML = '';
    });

    // Seed initial state cleanly
    appendLog('emit', '[ready] Signal bus listening for player events.');
    renderWorldState();
  }

  /* ------------------------------------------------------------------------
     4. STUDIO TOOLBAR (Category filter + Expand/Collapse all)
     ------------------------------------------------------------------------ */
  const studioCards = [...document.querySelectorAll('.gd-studio[data-category]')];
  const filterButtons = [...document.querySelectorAll('[data-studio-filter]')];
  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.studioFilter;
      let shown = 0;
      studioCards.forEach((card) => {
        const match = cat === 'all' || card.dataset.category === cat;
        card.hidden = !match;
        if (match) shown += 1;
      });
      filterButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      announce(`Showing ${shown} system studio${shown === 1 ? '' : 's'}.`);
    });
  });
  document.querySelector('[data-studios-expand]')?.addEventListener('click', () => {
    studioCards.forEach((c) => { if (!c.hidden) c.open = true; });
    announce('Expanded visible studios.');
  });
  document.querySelector('[data-studios-collapse]')?.addEventListener('click', () => {
    studioCards.forEach((c) => { if (!c.hidden) c.open = false; });
    announce('Collapsed visible studios.');
  });

  /* ------------------------------------------------------------------------
     5. ENHANCED COPY BUTTONS (Accessible announcement)
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.gd-copy[data-copy-label]').forEach((btn) => {
    btn.addEventListener('click', () => {
      announce(`Copied ${btn.dataset.copyLabel} to clipboard.`);
    });
  });

  /* ------------------------------------------------------------------------
     6. STUDIO MICRO-SIMS (09 Inventory, 10 Save, 11 Survival, 12 Quests, 13 Cutscene, 14 Crafting)
     ------------------------------------------------------------------------ */
  const flashEmit = (el, text) => {
    if (!el) return;
    el.textContent = text;
    el.classList.remove('is-flash');
    void el.offsetWidth;
    el.classList.add('is-flash');
    setTimeout(() => el.classList.remove('is-flash'), 650);
  };

  // Studio 09: Inventory
  const invSim = document.querySelector('[data-inv-sim]');
  if (invSim) {
    let items = { berry: 2 };
    const slotsEl = invSim.querySelector('[data-inv-slots]');
    const noteEl = invSim.querySelector('[data-inv-note]');
    const emitEl = invSim.querySelector('[data-inv-emit]');
    const renderInv = (msg) => {
      const entries = Object.entries(items);
      if (slotsEl) {
        slotsEl.innerHTML = entries.length
          ? entries.map(([k, v]) => `<span class="gd-inv-slot"><span>${k}</span><b>×${v}</b></span>`).join('')
          : `<span class="gd-inv-empty">(empty dictionary)</span>`;
      }
      if (noteEl) noteEl.innerHTML = `${msg ? `${msg} · ` : ''}<code>${JSON.stringify(items)}</code>`;
    };
    invSim.querySelectorAll('[data-inv-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.invAdd;
        items[id] = (items[id] || 0) + 1;
        flashEmit(emitEl, 'changed.emit()');
        renderInv(`Added 1 ${id}`);
      });
    });
    invSim.querySelectorAll('[data-inv-rm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.invRm;
        if (!items[id]) {
          flashEmit(emitEl, 'returned false');
          renderInv(`No ${id} left`);
          return;
        }
        items[id] -= 1;
        if (items[id] === 0) delete items[id];
        flashEmit(emitEl, 'changed.emit()');
        renderInv(`Removed 1 ${id}`);
      });
    });
    invSim.querySelector('[data-inv-reset]')?.addEventListener('click', () => {
      items = { berry: 2 };
      flashEmit(emitEl, 'reset');
      renderInv('Reset');
    });
    renderInv();
  }

  // Studio 10: Saving & loading
  const saveSim = document.querySelector('[data-save-sim]');
  if (saveSim) {
    let savedJson = null;
    const previewEl = saveSim.querySelector('[data-save-preview]');
    const chipEl = saveSim.querySelector('[data-save-chip]');
    const noteEl = saveSim.querySelector('[data-save-note]');
    saveSim.querySelectorAll('[data-save-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.saveAct;
        if (act === 'save') {
          savedJson = { version: 1, inventory: { berry: 2 }, quests: { repair_radio: 'active' } };
          if (previewEl) previewEl.textContent = JSON.stringify(savedJson, null, 2);
          flashEmit(chipEl, 'saved v1');
          if (noteEl) noteEl.textContent = 'Wrote only durable facts (no velocity or timers).';
        } else if (act === 'load') {
          if (!savedJson) {
            flashEmit(chipEl, 'empty {}');
            if (noteEl) noteEl.textContent = 'No save file yet—safe loader returned {}.';
          } else {
            const safeVer = savedJson.version ?? 1;
            const safeQuest = savedJson.quests?.repair_radio ?? 'locked';
            flashEmit(chipEl, `loaded v${safeVer}`);
            if (noteEl) noteEl.textContent = `Validated v${safeVer}: repair_radio="${safeQuest}".`;
          }
        } else if (act === 'corrupt') {
          savedJson = { version: 1, inventory: { berry: 1 } };
          if (previewEl) previewEl.textContent = JSON.stringify(savedJson, null, 2);
          flashEmit(chipEl, 'missing key');
          if (noteEl) noteEl.textContent = 'Key "quests" is missing—defaulting repair_radio to "locked" without crashing.';
        }
      });
    });
  }

  // Studio 11: Enhance survival meter with color-coded bands
  const survivalDemo = document.querySelector('[data-survival-demo]');
  if (survivalDemo) {
    const meter = survivalDemo.querySelector('[data-hunger]');
    const bandEl = survivalDemo.querySelector('[data-hunger-band]');
    const labelEl = survivalDemo.querySelector('[data-hunger-label]');
    const syncBand = () => {
      const val = Number(meter?.value ?? 72);
      if (labelEl) labelEl.textContent = `${val} / 100`;
      let band = 'healthy', text = 'Healthy';
      if (val <= 30) { band = 'low'; text = 'Critical · seek food'; }
      else if (val <= 60) { band = 'caution'; text = 'Caution · getting low'; }
      survivalDemo.dataset.band = band;
      if (bandEl) {
        bandEl.textContent = text;
        bandEl.classList.toggle('is-caution', band === 'caution');
        bandEl.classList.toggle('is-low', band === 'low');
      }
    };
    survivalDemo.querySelectorAll('[data-survive]').forEach((b) => {
      b.addEventListener('click', () => setTimeout(syncBand, 0));
    });
    syncBand();
  }

  // Studio 12: Interactive quest state machine
  const questSim = document.querySelector('[data-quest-sim]');
  if (questSim) {
    const lines = {
      locked: '“Watch the ridge trail if you head north—there’s a storm rolling in.”',
      active: '“Bring the spare relay coil from the tower ridge and I’ll patch your radio.”',
      ready: '“You found the relay coil! Hand it over and we’ll test the launch gate.”',
      complete: '“Signal is crystal clear. Launch gate is unlocked whenever you’re ready.”'
    };
    const btns = [...questSim.querySelectorAll('[data-qstate]')];
    const lineEl = questSim.querySelector('[data-quest-line]');
    const chipEl = questSim.querySelector('[data-quest-chip]');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = btn.dataset.qstate;
        btns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-hot', active);
          b.setAttribute('aria-pressed', String(active));
        });
        if (lineEl) lineEl.innerHTML = `<strong>Mechanic:</strong> ${lines[s] || ''}`;
        flashEmit(chipEl, s.toUpperCase());
      });
    });
  }

  // Studio 13: Cutscene cleanup simulator
  const csSim = document.querySelector('[data-cutscene-sim]');
  if (csSim) {
    let csTimer = null;
    const chip = csSim.querySelector('[data-cs-chip]');
    const inp = csSim.querySelector('[data-cs-input]');
    const cam = csSim.querySelector('[data-cs-cam]');
    const bar = csSim.querySelector('[data-cs-bar]');
    const note = csSim.querySelector('[data-cs-note]');
    const finish = (reason) => {
      clearInterval(csTimer);
      if (bar) bar.value = 0;
      if (inp) { inp.textContent = 'true'; inp.classList.remove('is-locked'); }
      if (cam) cam.textContent = 'PlayerCamera';
      flashEmit(chip, 'player control');
      if (note) note.textContent = `${reason} → finish_cutscene() restored camera & input.`;
    };
    csSim.querySelectorAll('[data-cs-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.csAct;
        if (act === 'play') {
          clearInterval(csTimer);
          if (inp) { inp.textContent = 'false'; inp.classList.add('is-locked'); }
          if (cam) cam.textContent = 'CutsceneCamera';
          flashEmit(chip, 'playing intro');
          if (note) note.textContent = 'Player input locked while AnimationPlayer runs…';
          if (bar) bar.value = 0;
          csTimer = setInterval(() => {
            if (!bar) return;
            bar.value = Math.min(100, bar.value + (reducedMotion() ? 50 : 12));
            if (bar.value >= 100) finish('Timeline finished');
          }, 180);
        } else if (act === 'skip') {
          finish('Skipped early');
        } else {
          finish('Manual cleanup');
        }
      });
    });
  }

  // Studio 14: Atomic crafting bench
  const craftSim = document.querySelector('[data-craft-sim]');
  if (craftSim) {
    let berry = 1, water = 1, tonic = 0;
    const bEl = craftSim.querySelector('[data-craft-berry]');
    const wEl = craftSim.querySelector('[data-craft-water]');
    const tEl = craftSim.querySelector('[data-craft-tonic]');
    const chip = craftSim.querySelector('[data-craft-chip]');
    const note = craftSim.querySelector('[data-craft-note]');
    const render = () => {
      if (bEl) bEl.textContent = String(berry);
      if (wEl) wEl.textContent = String(water);
      if (tEl) tEl.textContent = String(tonic);
    };
    craftSim.querySelectorAll('[data-craft-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.craftAct;
        if (act === 'berry') { berry += 1; if (note) note.textContent = 'Added 1 berry.'; }
        if (act === 'water') { water += 1; if (note) note.textContent = 'Added 1 water.'; }
        if (act === 'reset') { berry = 1; water = 1; tonic = 0; flashEmit(chip, 'reset'); if (note) note.textContent = 'Reset to 1 berry and 1 water.'; }
        if (act === 'craft') {
          if (berry < 2 || water < 1) {
            flashEmit(chip, 'returned false');
            if (note) note.textContent = 'can_craft() returned false — nothing was removed!';
          } else {
            berry -= 2; water -= 1; tonic += 1;
            flashEmit(chip, 'crafted +1');
            if (note) note.textContent = 'Atomic swap complete: −2 berry, −1 water, +1 restore tonic.';
          }
        }
        render();
      });
    });
    render();
  }

  /* ------------------------------------------------------------------------
     7. PROJECT PLANNER ENHANCEMENTS (Scope meter, links, copy starter brief)
     ------------------------------------------------------------------------ */
  const plannerExtras = {
    adventure: {
      scopeText: 'Scope: 3 of 6 studios · Balanced starter',
      scopePct: 50,
      studios: [['studio-quests', '12 Quests'], ['studio-cutscenes', '13 Cutscenes'], ['studio-saving', '10 Saving']]
    },
    survival: {
      scopeText: 'Scope: 4 of 6 studios · Ambitious',
      scopePct: 67,
      studios: [['studio-survival', '11 Survival'], ['studio-inventory', '09 Inventory'], ['studio-saving', '10 Saving'], ['studio-crafting', '14 Crafting']]
    },
    rpg: {
      scopeText: 'Scope: 3 of 6 studios · Focused RPG',
      scopePct: 50,
      studios: [['studio-inventory', '09 Inventory'], ['studio-quests', '12 Quests'], ['studio-saving', '10 Saving']]
    },
    puzzle: {
      scopeText: 'Scope: 3 of 6 studios · Tight mystery',
      scopePct: 50,
      studios: [['studio-inventory', '09 Inventory'], ['studio-quests', '12 Quests'], ['studio-cutscenes', '13 Cutscenes']]
    }
  };
  const planner = document.querySelector('[data-project-planner]');
  if (planner) {
    const scopeLabel = planner.querySelector('[data-plan-scope-label]');
    const scopeFill = planner.querySelector('[data-plan-scope-fill]');
    const linksWrap = planner.querySelector('[data-plan-links]');
    const copyBrief = planner.querySelector('[data-copy-brief]');
    let activeGenre = 'adventure';

    const syncPlanner = (id) => {
      activeGenre = id;
      planner.querySelectorAll('[data-genre]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.genre === id));
      });
      const extra = plannerExtras[id];
      if (!extra) return;
      if (scopeLabel) scopeLabel.textContent = extra.scopeText;
      if (scopeFill) scopeFill.style.width = `${extra.scopePct}%`;
      if (linksWrap) {
        linksWrap.innerHTML = extra.studios.map(([sid, lbl]) =>
          `<a class="gd-plan-link" href="#${sid}" data-jump-studio="${sid}">${lbl}</a>`
        ).join('');
        linksWrap.querySelectorAll('[data-jump-studio]').forEach((a) => {
          a.addEventListener('click', (e) => {
            e.preventDefault();
            openAndRevealStudio(a.dataset.jumpStudio);
          });
        });
      }
    };
    planner.querySelectorAll('[data-genre]').forEach((btn) => {
      btn.addEventListener('click', () => syncPlanner(btn.dataset.genre));
    });
    copyBrief?.addEventListener('click', async () => {
      const title = planner.querySelector('[data-plan-title]')?.textContent || activeGenre;
      const reason = planner.querySelector('[data-plan-reason]')?.textContent || '';
      const items = [...planner.querySelectorAll('[data-plan-list] li')].map((li, i) => `${i + 1}. ${li.textContent}`).join('\n');
      const cut = planner.querySelector('[data-plan-cut]')?.textContent || '';
      const brief = `Signal Run Starter Brief — ${title}\n${reason}\n\nBuild First:\n${items}\n\nScope Lock:\n${cut}`;
      try {
        await navigator.clipboard.writeText(brief);
        copyBrief.textContent = 'Brief copied ✓';
        announce(`Copied ${title} starter brief to clipboard.`);
      } catch {
        copyBrief.textContent = 'Copy unavailable';
      }
      setTimeout(() => { copyBrief.textContent = 'Copy starter brief'; }, 2000);
    });
    syncPlanner('adventure');
  }

  /* ------------------------------------------------------------------------
     8. SHIP CHECKLIST PERSISTENCE + CELEBRATION BANNER
     ------------------------------------------------------------------------ */
  const shipList = document.querySelector('[data-ship-checklist]');
  if (shipList) {
    const inputs = [...shipList.querySelectorAll('input[type="checkbox"]')];
    const countEl = document.querySelector('[data-ship-count]');
    const fillEl = document.querySelector('[data-ship-fill]');
    const banner = document.querySelector('[data-ship-banner]');
    const loadShip = () => {
      try { return JSON.parse(localStorage.getItem(SHIP_KEY) || '[]'); } catch { return []; }
    };
    const saveShip = () => {
      const ids = inputs.filter((i) => i.checked).map((i) => i.dataset.shipItem);
      try { localStorage.setItem(SHIP_KEY, JSON.stringify(ids)); } catch {}
    };
    const updateShip = () => {
      const checked = inputs.filter((i) => i.checked).length;
      if (countEl) countEl.textContent = String(checked);
      if (fillEl) fillEl.style.width = `${(checked / inputs.length) * 100}%`;
      if (banner) banner.hidden = checked < inputs.length;
      if (checked === inputs.length) {
        announce('All six ship checks verified. Signal Run is ready to ship!');
      }
    };
    const saved = loadShip();
    inputs.forEach((inp) => {
      if (Array.isArray(saved) && saved.includes(inp.dataset.shipItem)) inp.checked = true;
      inp.addEventListener('change', () => { saveShip(); updateShip(); });
    });
    updateShip();
  }

  /* ------------------------------------------------------------------------
     9. ROUTE MAP SCROLL SPY
     ------------------------------------------------------------------------ */
  const spyNav = document.querySelector('[data-route-spy]');
  if (spyNav && 'IntersectionObserver' in window) {
    const links = [...spyNav.querySelectorAll('[data-spy-link]')];
    const sections = links.map((a) => document.getElementById(a.dataset.spyLink)).filter(Boolean);
    const setActive = (id) => {
      links.forEach((a) => {
        if (a.dataset.spyLink === id) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (vis?.target?.id) setActive(vis.target.id);
    }, { rootMargin: '-20% 0px -55% 0px', threshold: [0.1, 0.35] });
    sections.forEach((s) => io.observe(s));
  }
})();
