// Layout is local to the operator's browser. Never serialize it into show data.
const key = 'stage-mapper:workspace:v1';
const sides = ['left', 'right'];
const panels = ['surfaces', 'inspector', 'sources', 'cues'];
function layout(left, right, widths, hidden = []) {
  return { tabs: [left, right], active: [left[0], right[0]], widths, hidden };
}
const presets = {
  Beginner: layout(['surfaces', 'inspector'], ['sources', 'cues'], [240, 310]),
  Mapping: layout(['surfaces', 'cues'], ['inspector', 'sources'], [225, 285]),
  Design: layout(['inspector', 'surfaces'], ['sources', 'cues'], [275, 360]),
  Animation: layout(['sources', 'surfaces'], ['cues', 'inspector'], [355, 300]),
  Rehearsal: layout(['surfaces', 'inspector'], ['cues', 'sources'], [240, 355]),
  Showtime: layout(['surfaces', 'inspector', 'sources'], ['cues'], [245, 370], [0]),
  Calibration: layout(['surfaces', 'inspector'], ['cues', 'sources'], [240, 310], [0, 1])
};

function valid(d) {
  return Array.isArray(d?.tabs) && d.tabs.length === 2 && d.tabs.every(Array.isArray)
    && d.tabs.flat().length === panels.length && panels.every(p => d.tabs.flat().includes(p))
    && Array.isArray(d.hidden) && d.hidden.every(i => i === 0 || i === 1)
    && sides.every((_, i) => (d.tabs[i].length ? d.tabs[i].includes(d.active?.[i]) : !d.active?.[i])
      && Number.isFinite(d.widths?.[i]) && d.widths[i] >= 225 && d.widths[i] <= 480);
}

export function installWorkspace(root, fit, status) {
  const get = selector => root.querySelector(selector);
  const main = get('.pm-main');
  const picker = get('#pm-workspace');
  const docks = sides.map(side => get('#pm-' + side));
  const bars = docks.map(d => d.querySelector('.pm-rtabs'));
  const dividers = [...main.querySelectorAll('.pm-divider')];
  const toggles = sides.map(side => get('[data-side="' + side + '"]'));
  const buttons = Object.fromEntries(panels.map(p => [p, get('#pm-tab-btn-' + p)]));
  const contents = Object.fromEntries(panels.map(p => [p, get('#pm-tab-' + p)]));
  let state = structuredClone(presets.Beginner), saved, mode = 'Beginner';
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (valid(data?.saved)) saved = data.saved;
    if (valid(data?.state)) {
      state = data.state;
      mode = Object.hasOwn(presets, data.mode) || (saved && data.mode === 'Saved') ? data.mode : 'Custom';
    }
  } catch { /* Private browsing or an invalid preference. */ }

  for (const name of [...Object.keys(presets), 'Saved', 'Custom']) picker.add(new Option(name, name));
  picker.lastElementChild.disabled = true;
  const other = i => 1 - i;
  const sideOf = p => state.tabs[0].includes(p) ? 0 : 1;
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify({ state, saved, mode }));
      return true;
    } catch { return false; }
  }
  function size() {
    // Reserve a usable stage even when restoring a large-monitor layout on a laptop.
    const available = main.clientWidth - 350;
    const widths = state.widths.map((w, i) => docks[i].hidden ? 0 : w);
    const excess = Math.max(0, widths[0] + widths[1] - available);
    const slack = widths.map(w => Math.max(0, w - 225));
    widths.forEach((w, i) => {
      if (!w) return;
      const actual = Math.max(225, Math.round(w - excess * slack[i] / (slack[0] + slack[1] || 1)));
      main.style.setProperty('--dock-' + sides[i], actual + 'px');
      const divider = dividers[i];
      divider.setAttribute('aria-valuemin', 225);
      divider.setAttribute('aria-valuemax', Math.max(actual, Math.min(480, available - (widths[other(i)] ? 225 : 0))));
      divider.setAttribute('aria-valuenow', actual);
      divider.setAttribute('aria-valuetext', actual + ' pixels');
    });
  }

  function render() {
    picker.querySelector('[value="Saved"]').hidden = !saved;
    picker.value = mode;
    docks.forEach((dock, i) => {
      const hidden = state.hidden.includes(i);
      dock.hidden = dividers[i].hidden = hidden;
      toggles[i].setAttribute('aria-pressed', String(!hidden));
      const tabs = state.tabs[i];
      bars[i].hidden = !tabs.length;
      dock.querySelector('.pm-move-tab').hidden = !tabs.length;
      dock.querySelector('.pm-empty').hidden = !!tabs.length;
      tabs.forEach((p, index) => {
        const button = buttons[p], panel = contents[p];
        if (bars[i].children[index] !== button) bars[i].insertBefore(button, bars[i].children[index] || null);
        if (panel.parentElement !== dock) dock.append(panel);
        const active = state.active[i] === p;
        button.tabIndex = active ? 0 : -1;
        button.setAttribute('aria-selected', String(active));
        panel.hidden = !active;
      });
    });
    size();
    requestAnimationFrame(fit);
  }
  function activate(p, focus = false) {
    const i = sideOf(p);
    if (state.hidden.includes(i)) mode = 'Custom';
    state.active[i] = p;
    state.hidden = state.hidden.filter(n => n !== i);
    render();
    persist();
    buttons[p].dispatchEvent(new CustomEvent('workspace:reveal', { bubbles: true }));
    if (focus) buttons[p].focus();
  }
  function move(p, i) {
    if (!p) return;
    const from = sideOf(p);
    state.tabs[from] = state.tabs[from].filter(name => name !== p);
    if (state.active[from] === p) state.active[from] = state.tabs[from][0] || null;
    state.tabs[i].push(p);
    mode = 'Custom';
    activate(p, true);
  }
  function apply(name) {
    mode = name;
    state = structuredClone(name === 'Saved' ? saved : presets[name]);
    render();
    persist();
  }
  picker.onchange = () => apply(picker.value);
  get('#pm-layout-reset').onclick = () => apply('Beginner');
  get('#pm-layout-save').onclick = () => {
    saved = structuredClone(state);
    mode = 'Saved';
    render();
    status(persist() ? 'Layout saved in this browser. Choose Saved to restore it.' : 'Storage unavailable. Layout kept for this session only.');
  };

  let dragging;
  for (const p of panels) {
    const button = buttons[p];
    button.draggable = true;
    button.onclick = () => activate(p);
    button.ondragstart = e => {
      dragging = p;
      e.dataTransfer.setData('application/x-stage-panel', p);
      e.dataTransfer.effectAllowed = 'move';
    };
    button.ondragend = () => {
      dragging = null;
      docks.forEach(d => d.classList.remove('pm-drop'));
    };
    button.onkeydown = e => {
      const tabs = state.tabs[sideOf(p)];
      const delta = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!delta) return;
      e.preventDefault();
      activate(tabs[(tabs.indexOf(p) + delta + tabs.length) % tabs.length], true);
    };
  }
  docks.forEach((dock, i) => {
    const header = document.createElement('div');
    header.className = 'pm-dock-head';
    bars[i].before(header);
    const arrow = document.createElement('button');
    arrow.type = 'button';
    arrow.className = 'pm-move-tab';
    arrow.textContent = i ? '←' : '→';
    arrow.title = 'Move selected tab to ' + sides[other(i)] + ' dock';
    arrow.setAttribute('aria-label', arrow.title);
    arrow.onclick = () => move(state.active[i], other(i));
    header.append(bars[i], arrow);
    const empty = document.createElement('p');
    empty.className = 'pm-empty';
    empty.textContent = 'Drop a tab here or hide this dock.';
    header.after(empty);
    toggles[i].onclick = () => {
      state.hidden = dock.hidden ? state.hidden.filter(n => n !== i) : [...state.hidden, i];
      mode = 'Custom';
      render();
      persist();
    };
    dock.ondragover = e => {
      if (!dragging) return;
      e.preventDefault();
      dock.classList.add('pm-drop');
    };
    dock.ondragleave = e => {
      if (!dock.contains(e.relatedTarget)) dock.classList.remove('pm-drop');
    };
    dock.ondrop = e => {
      if (!dragging) return;
      e.preventDefault();
      dock.classList.remove('pm-drop');
      move(dragging, i);
    };

    const divider = dividers[i], sign = i ? -1 : 1;
    function resize(width) {
      const sibling = other(i);
      const limit = +divider.getAttribute('aria-valuemax');
      state.widths[i] = Math.max(225, Math.min(limit, Math.round(width)));
      if (!docks[sibling].hidden) {
        state.widths[sibling] = Math.max(225, Math.min(state.widths[sibling], main.clientWidth - 350 - state.widths[i]));
      }
      mode = picker.value = 'Custom';
      size();
    }
    let origin;
    divider.onpointerdown = e => {
      if (e.button !== 0) return;
      divider.setPointerCapture(e.pointerId);
      origin = { x: e.clientX, width: dock.offsetWidth };
    };
    divider.onpointermove = e => {
      if (origin && divider.hasPointerCapture(e.pointerId)) resize(origin.width + sign * (e.clientX - origin.x));
    };
    divider.onlostpointercapture = () => { origin = null; persist(); };
    divider.onkeydown = e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      resize(dock.offsetWidth + sign * (e.key === 'ArrowLeft' ? -10 : 10));
      persist();
    };
  });
  new ResizeObserver(size).observe(main);
  render();
  return activate;
}
