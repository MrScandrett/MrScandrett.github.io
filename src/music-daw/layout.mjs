function installStudioLayout({ root, quConsole, R, clamp, commandStrip, closeMenus, redraw }) {
  // ── Full-screen studio ───────────────────────────────────────────────────
  // CSS pins the studio over the page (works on iPhone, which has no element
  // fullscreen); where the Fullscreen API exists (iPad, desktop) it also hides
  // the browser's toolbars.
  const pillar = root.closest('.pillar-daw') || root;
  // Border handles stay outside the scrolling panels so they remain reachable.
  if (!quConsole) {
    const dock = root.querySelector('.daw-dock');
    const handles = ['tracks', 'panels', 'split'].map(kind => {
      const handle = document.createElement('div');
      handle.className = 'daw-resize-border';
      handle.dataset.resize = kind;
      handle.tabIndex = 0;
      handle.setAttribute('role', 'separator');
      handle.setAttribute('aria-label', kind === 'split' ? 'Resize split width' : `Resize ${kind} height`);
      handle.title = 'Drag to resize · arrow keys to adjust · double-click to reset';
      root.append(handle);
      return handle;
    });
    let borderFrame = 0;
    function positionBorders() {
      const box = root.getBoundingClientRect(), tracks = R.scroll.getBoundingClientRect(), panels = dock.getBoundingClientRect();
      const visibleTracks = !!R.scroll.clientHeight, visiblePanels = !!dock.clientHeight;
      const sideBySide = visibleTracks && visiblePanels && panels.left >= tracks.right - 2;
      handles.forEach(handle => {
        const kind = handle.dataset.resize, horizontal = kind === 'split';
        handle.hidden = horizontal ? !sideBySide : kind === 'tracks' ? !visibleTracks : !visiblePanels;
        if (handle.hidden) return;
        const target = kind === 'panels' ? panels : tracks;
        handle.setAttribute('aria-orientation', horizontal ? 'vertical' : 'horizontal');
        handle.setAttribute('aria-valuenow', Math.round(horizontal ? tracks.width : target.height));
        Object.assign(handle.style, {
          left: `${(horizontal ? tracks.right : target.left) - box.left + root.scrollLeft - (horizontal ? 5 : 0)}px`,
          top: `${(horizontal ? tracks.top : target.bottom) - box.top + root.scrollTop - (horizontal ? 0 : 5)}px`,
          width: horizontal ? '10px' : `${target.width}px`,
          height: horizontal ? `${tracks.height}px` : '10px',
          cursor: horizontal ? 'col-resize' : 'row-resize',
        });
      });
    }
    function queueBorders() {
      cancelAnimationFrame(borderFrame);
      borderFrame = requestAnimationFrame(positionBorders);
    }
    function resizePanel(kind, amount) {
      const target = kind === 'panels' ? dock : R.scroll;
      if (kind === 'split') {
        const total = root.clientWidth;
        const width = clamp(R.scroll.getBoundingClientRect().width + amount, Math.min(220, total * .3), total - Math.min(280, total * .3));
        root.style.gridTemplateColumns = `minmax(0, ${width}px) minmax(0, 1fr)`;
      } else if (pillar.classList.contains('is-studio')) {
        const rows = getComputedStyle(root).gridTemplateRows.split(' ');
        const row = Number(getComputedStyle(target).gridRowStart) - 1;
        if (row >= 0 && row < rows.length) rows[row] = `${clamp(target.clientHeight + amount, 120, innerHeight * .75)}px`;
        root.style.gridTemplateRows = rows.join(' ');
      } else {
        target.style.height = `${clamp(target.clientHeight + amount, 140, innerHeight * .85)}px`;
        target.classList.add('has-custom-height');
      }
      queueBorders();
    }
    handles.forEach(handle => {
      const kind = handle.dataset.resize;
      handle.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        event.preventDefault();
        handle.setPointerCapture(event.pointerId);
        let last = kind === 'split' ? event.clientX : event.clientY;
        const move = e => {
          const next = kind === 'split' ? e.clientX : e.clientY;
          resizePanel(kind, next - last); last = next;
        };
        const finish = () => { handle.removeEventListener('pointermove', move); handle.removeEventListener('lostpointercapture', finish); root.classList.remove('is-resizing-panels'); };
        root.classList.add('is-resizing-panels');
        handle.addEventListener('pointermove', move);
        handle.addEventListener('lostpointercapture', finish);
      });
      handle.addEventListener('keydown', event => {
        const delta = kind === 'split' ? { ArrowLeft: -20, ArrowRight: 20 } : { ArrowUp: -20, ArrowDown: 20 };
        if (delta[event.key]) { event.preventDefault(); resizePanel(kind, delta[event.key]); }
      });
      handle.addEventListener('dblclick', () => {
        root.style.removeProperty(kind === 'split' ? 'grid-template-columns' : 'grid-template-rows');
        const target = kind === 'panels' ? dock : R.scroll;
        target.style.removeProperty('height'); target.classList.remove('has-custom-height'); queueBorders();
      });
    });
    const borderObserver = new ResizeObserver(queueBorders);
    [root, R.scroll, dock].forEach(element => borderObserver.observe(element));
    new MutationObserver(() => {
      root.style.removeProperty('grid-template-columns');
      root.style.removeProperty('grid-template-rows');
      queueBorders();
    }).observe(root, { attributes: true, attributeFilter: ['data-view'] });
    const resetPanelGrid = () => {
      root.style.removeProperty('grid-template-columns'); root.style.removeProperty('grid-template-rows'); queueBorders();
    };
    new MutationObserver(resetPanelGrid).observe(pillar, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', resetPanelGrid);
  }
  let realFullscreen = false;
  function studioOn() { return pillar.classList.contains('is-studio'); }
  function toggleStudio() {
    const on = !studioOn();
    commandStrip.querySelectorAll(':scope > details[open]').forEach(details => { details.open = false; });
    closeMenus();
    pillar.classList.toggle('is-studio', on);
    document.documentElement.classList.toggle('daw-studio-open', on);
    root.querySelector('[data-act="studio"]').setAttribute('aria-pressed', String(on));
    root.querySelector('[data-act="studio"]').setAttribute('aria-label', on ? 'Leave full-screen studio' : 'Full-screen studio');
    root.querySelector('[data-act="studio"] span').textContent = on ? 'Exit' : 'Expand';
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (on && !fsEl) {
      const req = pillar.requestFullscreen || pillar.webkitRequestFullscreen;
      if (req) {
        try {
          const p = req.call(pillar);
          realFullscreen = true;
          if (p && p.catch) p.catch(() => { realFullscreen = false; });
        } catch (_e) { realFullscreen = false; }
      }
    } else if (!on && fsEl && realFullscreen) {
      realFullscreen = false;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) { try { const p = exit.call(document); if (p && p.catch) p.catch(() => {}); } catch (_e) { /* already out */ } }
    }
    if (!on) pillar.scrollIntoView({ block: 'start' });
    requestAnimationFrame(redraw);
  }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((type) => document.addEventListener(type, () => {
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (!fsEl && realFullscreen) { realFullscreen = false; if (studioOn()) toggleStudio(); }
  }));

  return { studioOn, toggleStudio };
}

export { installStudioLayout };
