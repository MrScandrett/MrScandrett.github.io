/* Shared fullscreen controls for creation tools, including browser-only fallback. */
(() => {
  'use strict';
  const portfolioParams = new URLSearchParams(location.search);
  const portfolioHome = new URL('../../creative-portfolio.html',document.currentScript.src);
  let expanded = null;
  const controls = new Map();
  let pending = false;
  let returnFocus = null;
  let scrollPosition = null;
  const focusable = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  function restoreFocus() {
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    if (scrollPosition) window.scrollTo(...scrollPosition);
    returnFocus = scrollPosition = null;
  }
  let resizeFrame;
  function resize() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = null;
      const viewport = window.visualViewport;
      if (expanded && viewport) {
        // Leave browser magnification alone. Follow the keyboard at normal scale.
        if (Math.abs(viewport.scale - 1) < .01) {
          expanded.style.setProperty('--workspace-height', viewport.height + 'px');
          expanded.style.setProperty('--workspace-top', viewport.offsetTop + 'px');
        }
        const field = document.activeElement;
        if (expanded.contains(field) && field.matches('input,textarea,[contenteditable=true]')) {
          const rect = field.getBoundingClientRect();
          if (rect.bottom > viewport.offsetTop + viewport.height || rect.top < viewport.offsetTop + 48)
            field.scrollIntoView({block:'nearest', inline:'nearest'});
        }
      }
      window.dispatchEvent(new Event('resize'));
      document.dispatchEvent(new CustomEvent('creation-app-resize'));
    });
  }
  function sync() {
    controls.forEach((button, app) => {
      const active = document.fullscreenElement === app || expanded === app;
      button.textContent = active ? 'Exit full screen' : 'Full screen';
      button.setAttribute('aria-pressed', String(active));
      button.title = active ? 'Exit full screen (Esc)' : 'Full screen (F)';
    });
    resize();
  }
  function exitExpanded() {
    if (!expanded) return;
    const app = expanded;
    if (app.hidePopover && app.matches(':popover-open')) app.hidePopover();
    app.removeAttribute('popover');
    app.classList.remove('creation-app-expanded');
    app.style.removeProperty('--workspace-height');
    app.style.removeProperty('--workspace-top');
    expanded = null;
    document.documentElement.classList.remove('creation-app-locked');
    sync();
    restoreFocus();
  }
  function protectControls(app, bar) {
    // Re-evaluate the original corner placement on width changes. Keeping a
    // reserved row until then prevents oscillation when content moves down.
    let width = -1;
    let frame;
    function check() {
      frame = null;
      if (app.matches(':fullscreen, .creation-app-expanded') || !app.clientWidth) return;
      if (width !== app.clientWidth) {
        width = app.clientWidth;
        bar.classList.remove('needs-row', 'is-compact', 'is-bare');
      }
      if (bar.classList.contains('needs-row')) return;
      if (getComputedStyle(bar).position !== 'absolute') {
        bar.classList.remove('is-compact', 'is-bare');
        return;
      }
      if (!collides()) return;
      // Give up My Work's words, then the link (it is in the site menu and in full
      // screen), before taking a row of its own, which pushes the work down.
      for (const step of ['is-compact', 'is-bare', 'needs-row']) {
        bar.classList.remove('is-compact', 'is-bare');
        bar.classList.add(step);
        if (step === 'needs-row' || !collides()) return;
      }
    }
    function collides() {
      const boxes = [...bar.children].flatMap(el => [...el.getClientRects()]);
      if (!boxes.length) return false;
      for (const el of app.querySelectorAll(focusable + ', summary, label, [role="button"], [role="tab"]')) {
        if (bar.contains(el) || getComputedStyle(el).visibility !== 'visible') continue;
        const r = el.getBoundingClientRect();
        if (r.width && r.height && boxes.some(b => r.left < b.right && r.right > b.left &&
            r.top < b.bottom && r.bottom > b.top)) return true;
      }
      return false;
    }
    function schedule() {
      frame ??= requestAnimationFrame(check);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(app);
    observer.observe(bar);
    window.addEventListener('resize', schedule);
    window.addEventListener('load', schedule);
    document.fonts?.ready.then(schedule);
    app.addEventListener('click', schedule);
    // Controls can appear or move without resizing the workspace. Sims rewrite
    // their readouts constantly, so ignore text and look at most 4 times a second.
    let timer;
    new MutationObserver(records => {
      if (timer || bar.classList.contains('needs-row') || records.every(r => bar.contains(r.target) ||
          (r.type === 'childList' && ![...r.addedNodes, ...r.removedNodes].some(n => n.nodeType === 1)))) return;
      timer = setTimeout(() => { timer = null; schedule(); }, 250);
    }).observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] });
    // Settle before the first paint, so the bar never flashes over a control.
    check();
  }
  // Keep the editor DOM in place. Native hidden flags still belong to each tool.
  const layouts = [
    ['.d3w-layout', '.d3w-stage', [['.d3w-controls', 'Design']]],
    ['.clay-grid', '.clay-view', [['.clay-controls', 'Clay tools']]],
    ['.plot-workspace', '.drawing-panel', [['.item-panel', 'Items']]],
    ['#starter-workshop .workbench, .workbench[data-creation-primary]', 'iframe', [['.source', 'Starter files']]],
    ['.es-studio-grid', '.es-studio-stage-col', [['.es-studio-palette', 'Parts'], ['.es-studio-inspector', 'Inspector']]],
    ['.pm-main', '.pm-views', [['.pm-left', 'Left'], ['.pm-right', 'Right']]]
  ];
  const compact = matchMedia('screen and (max-width: 1120px), screen and (pointer: coarse) and (max-width: 1366px)');
  const split = matchMedia('(min-width: 800px)');
  let panelId = 0;

  function mountDocks(app) {
    for (const [selector, stageSelector, groups] of layouts) {
      for (const grid of app.querySelectorAll(selector)) {
        if (grid.hasAttribute('data-touch-layout')) continue;
        const stage = grid.querySelector(':scope > ' + stageSelector);
        const panels = groups.map(([child]) => grid.querySelector(':scope > ' + child));
        if (!stage || panels.some(panel => !panel)) continue;
        const dock = document.createElement('div');
        dock.className = 'creation-dock';
        dock.setAttribute('role', 'group');
        dock.setAttribute('aria-label', 'Workspace panels');
        let current = null;
        let chosen = false;
        const buttons = panels.map((panel, i) => {
          panel.id ||= 'creation-panel-' + ++panelId;
          panel.dataset.touchPanel = '';
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = groups[i][1];
          button.addEventListener('click', () => {
            chosen = true;
            current = current === panel ? null : panel;
            render();
            resize();
          });
          dock.append(button);
          return button;
        });
        function render() {
          const enabled = compact.matches && !app.matches('[data-present="on"]');
          const available = panels.filter(panel => !panel.hidden);
          if (current?.hidden) current = null;
          const focused = available.find(panel => panel.contains(document.activeElement));
          if (!chosen) current = focused || (split.matches ? available[0] : null);
          grid.toggleAttribute('data-touch-active', enabled && !!available.length);
          grid.toggleAttribute('data-touch-split', split.matches && !!current);
          dock.hidden = !enabled || !available.length;
          panels.forEach((panel, i) => {
            const button = buttons[i];
            button.hidden = panel.hidden;
            button.setAttribute('aria-controls', panel.id);
            button.setAttribute('aria-expanded', String(current === panel));
            panel.toggleAttribute('data-touch-folded', current !== panel);
            // Projection tabs can move between docks while the show is running.
            const tabs = Array.from(panel.querySelectorAll('[data-rtab]'), el => el.dataset.rtab);
            if (tabs.length) button.textContent = tabs.map(name => name[0].toUpperCase() + name.slice(1)).join(' / ');
            else button.textContent = groups[i][1];
          });
        }
        // A vertical swipe on a dock button opens or closes its drawer.
        // Horizontal motion stays native for scrolling through tools.
        let swipe;
        dock.addEventListener('touchstart', event => {
          const button = event.target.closest('button');
          swipe = button && event.touches.length === 1 && !split.matches
            ? { button, point: event.touches[0] } : null;
        }, { passive: true });
        dock.addEventListener('touchcancel', () => { swipe = null; });
        dock.addEventListener('touchend', event => {
          if (!swipe) return;
          const { button, point } = swipe;
          swipe = null;
          const end = event.changedTouches[0];
          const dy = end.clientY - point.clientY;
          if (Math.abs(dy) < 32 || Math.abs(dy) < 1.5 * Math.abs(end.clientX - point.clientX)) return;
          event.preventDefault();
          if ((dy < 0) !== (button.getAttribute('aria-expanded') === 'true')) button.click();
        }, { passive: false });
        grid.dataset.touchLayout = '';
        stage.dataset.touchStage = '';
        panels[0].before(dock);
        grid.addEventListener('workspace:reveal', event => {
          const panel = panels.find(node => node.contains(event.target));
          if (!panel || !compact.matches || current === panel) return;
          chosen = true;
          current = panel;
          render();
          resize();
        });
        grid.addEventListener('keydown', event => {
          if (event.key !== 'Escape' || event.defaultPrevented || !current ||
              !grid.hasAttribute('data-touch-active') || event.target.closest('dialog,select,[role="combobox"]')) return;
          event.preventDefault();
          const button = buttons[panels.indexOf(current)];
          button.click();
          button.focus();
        });
        const observer = new MutationObserver(render);
        observer.observe(app, { attributes: true, attributeFilter: ['data-present'] });
        for (const panel of panels) {
          observer.observe(panel, { attributes: true, attributeFilter: ['hidden', 'id'] });
          const tabs = panel.querySelector('.pm-rtabs');
          if (tabs) observer.observe(tabs, { childList: true });
        }
        compact.addEventListener('change', render);
        split.addEventListener('change', render);
        render();
      }
    }
  }
  const workHome = new URL('my-work.html', portfolioHome);
  // Native controls retain their own confirmations, file pickers and export formats.
  const fileActions = [
    ['New', '[data-ws-new], #cs-new, #wb-new, [data-command="new"], .daw-menu [data-act="new"]'],
    ['Open project file', '[data-ws-open-file], #cs-open, #wb-open, #forge-open, [data-command="open"], .daw-menu [data-act="open"]'],
    ['Save a copy · Download', '[data-ws-save-file], #cs-save, #wb-save, #forge-save, [data-command="save"], .daw-menu [data-act="save"]'],
    ['Export website · ZIP', '[data-ws-export]'],
    ['Export picture · PNG', '#cs-export-png, [data-command="png"]'],
    ['Export comic · PDF', '#cs-export-pdf'],
    ['Export drawing · SVG', '[data-command="svg"]'],
    ['Export model…', '#wb-mode-export, #forge-export-open'],
    ['Export mix · WAV', '.daw-menu [data-act="export-mix"]'],
    ['Export notes · MIDI', '.daw-menu [data-act="export-midi"]']
  ];

  function mountFiles(app, bar) {
    const home = document.createElement('a');
    home.href = workHome.href;
    home.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20" width="16" height="16"><path fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" d="M2 5h6l2 2h8v9H2z"/></svg><span>My Work</span>';
    home.setAttribute('aria-label', 'My Work');
    home.title = 'My Work';
    home.className = 'creation-files-link';
    if (!app.querySelector('[data-ws-projects], #cs-app, #cs-save, #wb-save, #forge-save, [data-command="svg"], #pe-studio') &&
        !app.classList.contains('music-lab-wrap')) {
      bar.append(home);
      return;
    }
    const launch = document.createElement('button');
    launch.type = 'button';
    launch.className = 'creation-files-link';
    launch.textContent = 'File';
    launch.setAttribute('aria-haspopup', 'dialog');
    const dialog = document.createElement('dialog');
    dialog.className = 'creation-files';
    dialog.setAttribute('aria-label', 'File');
    bar.append(launch, dialog);
    const action = (label, run, disabled = false) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.textContent = label;
      item.disabled = disabled;
      item.onclick = () => {
        dialog.close();
        run();
      };
      dialog.append(item);
    };
    launch.onclick = () => {
      dialog.replaceChildren();
      const heading = document.createElement('strong');
      heading.textContent = 'File';
      dialog.append(heading);
      const commands = [];
      app.dispatchEvent(new CustomEvent('creation:files', { detail: { add: (label, run, disabled) => commands.push([label, run, disabled]) } }));
      for (const [label, selector] of fileActions) {
        const target = app.querySelector(selector);
        if (target) commands.push([label, () => target.click(), target.disabled]);
      }
      const order = ['New', 'Open', 'Save ·', 'Save As', 'Save a copy', 'Export'];
      const rank = label => order.findIndex(prefix => label.startsWith(prefix));
      commands.sort(([a], [b]) => rank(a) - rank(b));
      for (const command of commands) action(...command);
      dialog.append(home);
      action('Close', () => {});
      dialog.showModal();
      dialog.querySelector('button:last-child').focus({preventScroll:true});
      dialog.scrollTop = 0;
    };
  }

  document.querySelectorAll('[data-creation-app]').forEach((app, i) => {
    if (!app.id) app.id = `creation-workspace-${i + 1}`;
    const bar = document.createElement('div');
    bar.className = 'creation-app-toolbar';
    if (portfolioParams.has('portfolioChapter')) {
      const link = document.createElement('a');
      portfolioHome.searchParams.set('chapter',portfolioParams.get('portfolioChapter'));
      if (portfolioParams.has('portfolioProject')) portfolioHome.searchParams.set('project',portfolioParams.get('portfolioProject'));
      link.href = portfolioHome.href; link.textContent = 'Return to portfolio'; bar.append(link);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'creation-app-fullscreen';
    button.textContent = 'Full screen';
    button.setAttribute('aria-controls', app.id);
    button.setAttribute('aria-pressed', 'false');
    controls.set(app, button);
    button.title = 'Full screen (F)';
    button.setAttribute('aria-keyshortcuts', 'F');
    button.addEventListener('click', async () => {
      if (pending) return;
      if (expanded === app) { exitExpanded(); return; }
      if (document.fullscreenElement === app) {
        try { await document.exitFullscreen(); } catch { /* Keep the exit control available for retry. */ }
        return;
      }
      exitExpanded();
      returnFocus = document.activeElement;
      scrollPosition = [window.scrollX, window.scrollY];
      if (app.requestFullscreen && document.fullscreenEnabled) {
        pending = true;
        try { await app.requestFullscreen(); button.focus({ preventScroll: true }); sync(); return; }
        catch { /* Embedded/mobile browsers can reject fullscreen; expand in-page. */ }
        finally { pending = false; }
      }
      expanded = app;
      app.classList.add('creation-app-expanded');
      // The top layer keeps sticky site navigation from covering the exit control.
      if (app.showPopover) {
        app.setAttribute('popover', 'manual');
        try { app.showPopover(); }
        catch { app.removeAttribute('popover'); }
      }
      document.documentElement.classList.add('creation-app-locked');
      app.scrollTop = 0;
      button.focus({ preventScroll: true });
      sync();
    });
    mountFiles(app, bar);
    bar.append(button);
    app.prepend(bar);
    protectControls(app, bar);
    mountDocks(app);
    app.addEventListener('workspace:ready', () => mountDocks(app));
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !expanded) restoreFocus();
    sync();
  });
  window.visualViewport?.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('scroll', () => { if (expanded) resize(); });
  let rotationTimer;
  function rotate() {
    resize();
    clearTimeout(rotationTimer);
    rotationTimer = setTimeout(resize, 300);
  }
  window.addEventListener('orientationchange', rotate);
  window.screen.orientation?.addEventListener('change', rotate);
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape' && expanded && !document.querySelector('dialog[open]')) { event.preventDefault(); exitExpanded(); return; }
    // Let individual editors keep their own shortcuts; F only applies to the shared
    // control or workspace itself, never text fields or a nested editor.
    const app = event.target.closest?.('[data-creation-app]');
    if (event.key.toLowerCase() === 'f' && !event.ctrlKey && !event.metaKey && !event.altKey &&
        app && (event.target === app || event.target === controls.get(app))) {
      event.preventDefault(); controls.get(app).click();
    }
    if (event.key === 'Tab' && expanded && !document.querySelector('dialog[open]')) {
      const items = [...expanded.querySelectorAll(focusable)].filter(node => !node.disabled && !node.closest('[inert]') && node.getClientRects().length);
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && (event.target === first || !expanded.contains(event.target))) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && (event.target === last || !expanded.contains(event.target))) {
        event.preventDefault(); first?.focus();
      }
    }
  });
})();
