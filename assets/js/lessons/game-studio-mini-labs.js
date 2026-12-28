/* The labs that open lessons 7 and 8 of the Game Studio 3D pathway. Lessons 3 and 6 have 3D labs of their own: game-studio-movement-lab.mjs and
   game-studio-feedback-lab.mjs. Storage keys keep their old names so saved work carries over. */
(() => {
  'use strict';

  /* ── Lesson 7: what lasts, and for how long ────────────────────────── */
  function initStateLab(root) {
    const SAVE_KEY = 'classroomos-godot-signalrun-save-v1';
    const nodes = root.querySelectorAll('[data-fsm-node]');
    const runEl = root.querySelector('[data-fsm-runtime]'), keptEl = root.querySelector('[data-fsm-disk]'), logEl = root.querySelector('[data-fsm-log]');
    const read = () => { try { const v = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); return Number.isFinite(v?.best_time) && v.best_time < 999 ? v.best_time : null; } catch { return null; } };
    const fresh = () => ({ hearts: 3, cells: 0, bag: 'empty', place: 'start', time: 0 });
    let best = read(), run = fresh(), level = 1, now = 'READY', open = false;

    function render(msg) {
      nodes.forEach(n => n.classList.toggle('is-active', n.dataset.fsmNode === now));
      runEl.textContent = `Level:          ${level}\nHearts:         ${run.hearts} of 3\nCells:          ${run.cells}\nBag:            ${run.bag}\nComes back at:  ${run.place}\nClock:          ${run.time.toFixed(1)} s`;
      keptEl.textContent = `Your project:   signal-run.game3d\nLevels linked:  Level 1 → Level 2\nBest time:      ${best === null ? 'none yet' : `${best.toFixed(1)} s`}\nLevel 2:        ${open ? 'open' : 'locked'}`;
      if (msg) logEl.textContent = msg;
    }
    const acts = {
      start() { run = { ...fresh(), time: 4 }; now = 'PLAYING'; render('The level starts. Every variable is at its first value.'); },
      collect() { run.cells += 1; run.bag = '🔋 × ' + run.cells; run.time += 3.5; render('Picked up a cell. The variable and the bag belong to this run.'); },
      checkpoint() { run.place = 'checkpoint'; run.time += 5; render('Step: save the player’s place. It lasts until the level starts again.'); },
      damage() {
        run.time += 2; run.hearts -= 1;
        if (run.hearts > 0) { render(`Lost a heart. ${run.hearts} left.`); return; }
        run.hearts = 3; now = 'FAINTED'; render(`Out of hearts, so the player comes back at the ${run.place}. Cells and bag are kept.`);
      },
      restart() { run = fresh(); now = 'PLAYING'; render('R starts the level again: hearts, variables, bag and checkpoint all go back.'); },
      win() {
        run.time += 6; now = 'FINISHED'; if (level === 1) open = true;
        const better = best === null || run.time < best; if (better) { best = Number(run.time.toFixed(1)); try { localStorage.setItem(SAVE_KEY, JSON.stringify({ best_time: best })); } catch {} }
        render(better ? `Every goal is done. New best time: ${best.toFixed(1)} s, kept in this browser.` : 'Every goal is done. Your older best time was faster, so it stays.');
      },
      travel() {
        if (!open) { render('The next level opens when you finish the exit goal.'); return; }
        level = level === 1 ? 2 : 1; run = fresh(); now = 'PLAYING'; render(`Level ${level} starts with its own hearts, variables and bag. Nothing is carried across.`);
      },
      reopen() { run = fresh(); level = 1; open = false; now = 'READY'; best = read(); render('Closed and opened the page. The run is gone. The project and the best time are still here.'); },
      'reset-save'() { best = null; try { localStorage.removeItem(SAVE_KEY); } catch {} render('Best time cleared.'); }
    };
    const needsPlay = ['collect', 'checkpoint', 'damage', 'win'];
    root.querySelectorAll('[data-fsm-action]').forEach(btn => btn.addEventListener('click', () => {
      const act = btn.dataset.fsmAction;
      if (now === 'FAINTED' && needsPlay.includes(act)) now = 'PLAYING';
      if (needsPlay.includes(act) && now !== 'PLAYING') { render('Press Play first.'); return; }
      acts[act]();
    }));
    render('Press Play, then try to predict which panel each button changes.');
  }

  /* ── Lesson 8: export advisor and bug report ────────────────── */
  function initReleaseLab(root) {
    const BUG_KEY = 'classroomos-godot-bug-report-v1';
    const verdict = root.querySelector('[data-export-verdict]');
    const ADVICE = {
      play: ['Download playable HTML.', 'One file with the whole game: levels, rules, people and sound. It opens in a browser with no internet.'],
      showcase: ['Download playable HTML, then send it in from Showcase → Upload.', 'Add a title, your name and a one-sentence story first. They appear on the start screen.'],
      edit: ['Save project (.game3d).', 'The file holds every level, your character and your imported models. Open it in Game Studio 3D to keep building.'],
      engine: ['Godot 4 ZIP or Unity 6 ZIP.', 'You get a first-person starter with the scenery, basic physics and exits. Rules, people, hearts and conversations are not converted, so expect to rebuild those.']
    };
    const choices = root.querySelectorAll('[data-export-choice]');
    function updateVerdict() {
      const [what, why] = ADVICE[root.querySelector('[data-export-choice]:checked')?.value || 'play'];
      const strong = document.createElement('strong'); strong.textContent = `${what} `; verdict.replaceChildren(strong, why);
    }
    choices.forEach(c => c.addEventListener('change', updateVerdict));
    updateVerdict();

    const ids = ['bug-version', 'bug-platform', 'bug-expected', 'bug-actual', 'bug-steps', 'bug-evidence'];
    const preview = root.querySelector('[data-bug-preview]');
    const status = root.querySelector('[data-bug-status]');

    function getBugMarkdown() {
      const v = id => root.querySelector(`#${id}`)?.value.trim() || '(not provided)';
      return [
        `## Signal Run Bug Report`,
        `- **Game version:** ${v('bug-version')}`,
        `- **Browser and device:** ${v('bug-platform')}`,
        `- **Expected:** ${v('bug-expected')}`,
        `- **Actual:** ${v('bug-actual')}`,
        `- **Steps to reproduce:** ${v('bug-steps')}`,
        `- **Evidence:** ${v('bug-evidence')}`
      ].join('\n');
    }

    function saveAndRender() {
      const data = {};
      ids.forEach(id => { const el = root.querySelector(`#${id}`); if (el) data[id] = el.value; });
      try { localStorage.setItem(BUG_KEY, JSON.stringify(data)); } catch {}
      if (preview) preview.textContent = getBugMarkdown();
    }

    try {
      const saved = JSON.parse(localStorage.getItem(BUG_KEY) || '{}');
      ids.forEach(id => {
        const el = root.querySelector(`#${id}`);
        if (el && typeof saved[id] === 'string') el.value = saved[id];
      });
    } catch {}

    ids.forEach(id => {
      const el = root.querySelector(`#${id}`);
      if (el) { el.addEventListener('input', saveAndRender); el.addEventListener('change', saveAndRender); }
    });
    saveAndRender();

    root.querySelector('[data-bug-copy]')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(getBugMarkdown());
        if (status) status.textContent = 'Bug report copied as Markdown.';
      } catch {
        if (status) status.textContent = 'Copy unavailable — select text in the preview box.';
      }
      setTimeout(() => { if (status) status.textContent = 'Saved in this browser'; }, 1800);
    });
    root.querySelector('[data-bug-clear]')?.addEventListener('click', () => {
      ids.forEach(id => { const el = root.querySelector(`#${id}`); if (el && el.tagName !== 'SELECT') el.value = ''; });
      try { localStorage.removeItem(BUG_KEY); } catch {}
      saveAndRender();
      if (status) status.textContent = 'Cleared.';
    });
  }

  document.querySelectorAll('[data-gs-lab="state"]').forEach(initStateLab);
  document.querySelectorAll('[data-gs-lab="release"]').forEach(initReleaseLab);
})();
