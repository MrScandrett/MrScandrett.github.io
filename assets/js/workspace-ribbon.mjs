// Enhance existing controls in place so selection, command handlers and shortcuts survive.
export function mountRibbon(root) {
  const document = root.ownerDocument;
  const view = document.defaultView;
  const quick = root.querySelector('[data-quick]');
  const panels = [...root.querySelectorAll('[data-panel]')];
  const mobile = view.matchMedia?.('(max-width: 760px), (max-height: 540px) and (orientation: landscape)');
  const key = () => 'workspace.ribbon.' + root.dataset.ribbon + (mobile?.matches ? '.mobile' : '');
  const choices = document.createElement('div');
  choices.className = 'ribbon-choices';
  choices.role = 'group';
  choices.setAttribute('aria-label', 'Tool groups');
  quick.prepend(choices);

  function button(label, parent) {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = label;
    parent.append(item);
    return item;
  }

  const home = panels.find(panel => panel.dataset.panel === 'Home') || panels[0];
  let current = home;
  let collapsed = false;
  function readFold() {
    let saved;
    try { saved = view.localStorage.getItem(key()); } catch { /* storage unavailable */ }
    return saved ? saved === 'closed' : !!mobile?.matches;
  }
  collapsed = readFold();
  const buttons = panels.map(panel => {
    panel.id ||= root.dataset.ribbon + '-' + panel.dataset.panel.toLowerCase();
    const item = button(panel.dataset.panel, choices);
    item.setAttribute('aria-controls', panel.id);
    item.addEventListener('click', () => show(panel, false));
    panel.addEventListener('workspace:reveal', () => show(panel, false, false));
    return item;
  });
  const fold = button('', quick);
  fold.className = 'ribbon-fold';
  fold.setAttribute('aria-controls', panels.map(panel => panel.id).join(' '));
  fold.addEventListener('click', () => show(current, !collapsed));

  function show(panel, close, remember = true) {
    if (current !== panel) panel.scrollLeft = 0;
    current = panel;
    collapsed = close;
    panels.forEach((group, i) => {
      group.hidden = close || group !== panel;
      buttons[i].setAttribute('aria-pressed', String(!group.hidden));
    });
    fold.textContent = close ? 'Show tools' : 'Hide tools';
    fold.setAttribute('aria-expanded', String(!close));
    if (remember) {
      try { view.localStorage.setItem(key(), close ? 'closed' : 'open'); } catch { /* session only */ }
    }
  }

  choices.addEventListener('keydown', event => {
    const available = buttons.filter(item => !item.hidden);
    const index = available.indexOf(event.target);
    const next = { ArrowRight:index + 1, ArrowLeft:index - 1, Home:0, End:available.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const item = available[(next + available.length) % available.length];
    item.focus();
    item.click();
  });

  const app = root.closest('[data-creation-primary]');
  mobile?.addEventListener('change', () => show(current, readFold(), false));
  const target = app?.querySelector('.of-outline, .of-notes, .ds-formula');
  if (target) {
    const outline = target.matches('.of-outline');
    const formula = target.matches('.ds-formula');
    const toggle = button(outline ? 'Outline' : formula ? 'Actions' : 'Notes', formula ? target : quick);
    toggle.className = 'office-disclosure';
    const items = formula ? [...target.querySelectorAll('button:not(.office-disclosure)')] : [target];
    if (formula) target.querySelector('.ds-fx').after(toggle);
    else choices.after(toggle);
    for (const item of items) item.id ||= app.id + '-secondary';
    toggle.setAttribute('aria-controls', items.map(item => item.id).join(' '));
    function expand(open) {
      toggle.setAttribute('aria-expanded', String(open));
      target.toggleAttribute('data-office-open', open);
    }
    expand(false);
    toggle.addEventListener('click', () => expand(!target.hasAttribute('data-office-open')));
    target.addEventListener('workspace:reveal', () => expand(true));
    target.addEventListener('keydown', e => {
      if (mobile?.matches && e.key === 'Escape' && target.hasAttribute('data-office-open')) {
        e.preventDefault();
        expand(false);
        toggle.focus();
      }
    });
    if (outline) target.addEventListener('click', e => {
      if (mobile?.matches && e.target.closest('button')) {
        expand(false);
        toggle.focus({preventScroll:true});
      }
    });
  }
  function syncLevel() {
    panels.forEach((panel, i) => {
      buttons[i].hidden = panel.hasAttribute('data-advanced-tools') && app?.dataset.level === 'Beginner';
    });
    show(buttons[panels.indexOf(current)].hidden ? home : current, collapsed, false);
  }
  if (app) new view.MutationObserver(syncLevel).observe(app, { attributes:true, attributeFilter:['data-level'] });
  syncLevel();
}

globalThis.document?.querySelectorAll('[data-ribbon]').forEach(mountRibbon);

// Canvas editors keep their tool rail visible while the optional dock is closed.
export function mountDock(button) {
  const doc = button.ownerDocument;
  const view = doc.defaultView;
  const panels = button.getAttribute('aria-controls').split(/\s+/).map(id => doc.getElementById(id));
  if (panels.some(panel => !panel)) return;
  const narrow = view.matchMedia?.('(max-width: 760px)');
  const key = () => 'workspace.dock.' + button.dataset.dock + (narrow?.matches ? '.mobile' : '');
  let open = true;
  function restore() {
    open = true;
    try { open = view.localStorage.getItem(key()) !== 'closed'; } catch { /* private browsing */ }
    render();
  }
  narrow?.addEventListener('change', restore);
  function render() {
    button.setAttribute('aria-expanded', String(open));
    for (const panel of panels) panel.toggleAttribute('data-dock-closed', !open);
  }
  button.addEventListener('click', () => {
    open = !open;
    render();
    doc.dispatchEvent(new view.CustomEvent('creation-app-resize'));
    try { view.localStorage.setItem(key(), open ? 'open' : 'closed'); } catch { /* session only */ }
  });
  for (const panel of panels) {
    panel.addEventListener('keydown', event => {
      if (!open || event.defaultPrevented || event.key !== 'Escape' || event.target.closest('dialog,select')) return;
      event.preventDefault();
      button.click();
      button.focus();
    });
  }
  restore();
}
globalThis.document?.querySelectorAll('button[data-dock]').forEach(mountDock);

export function mountExportMenu(menu) {
  const summary = menu.querySelector('summary');
  function close() {
    menu.open = false;
    summary.focus();
  }
  menu.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      event.preventDefault();
      close();
    }
  });
  menu.addEventListener('click', event => {
    if (event.target.closest('button')) close();
  });
  menu.ownerDocument.addEventListener('pointerdown', event => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  menu.addEventListener('focusout', event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
}
globalThis.document?.querySelectorAll('details.studio-export').forEach(mountExportMenu);
