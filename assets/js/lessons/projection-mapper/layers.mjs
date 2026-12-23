import { groupMembers, groupName, groupNames } from './snap.mjs';

// The renderer paints back to front. The operator sees the reverse order.
export function reorder(stack, moving, target, above) {
  if (moving.has(target) || !stack.includes(target)) return stack;
  const rest = stack.filter(s => !moving.has(s));
  rest.splice(rest.indexOf(target) + Number(above), 0, ...stack.filter(s => moving.has(s)));
  return rest;
}

export function installLayers(list, tools, { stack, current, select, remember, changed, visibility, label, inspect }) {
  const extras = new Set(), collapsed = new Set();
  let primary, multi = false, dragging;
  const picked = s => s === current() || (current() === primary && extras.has(s));
  const selection = () => stack().filter(picked);
  const linked = s => {
    const chosen = picked(s) ? selection() : [s];
    return [...new Set(chosen.flatMap(m => groupMembers(stack(), m)))];
  };
  const movers = s => linked(s).filter(m => !m.geometryLocked);
  function clear() {
    extras.clear();
    primary = current();
    multi = false;
  }
  function choose(items) {
    if (!items.length) return;
    primary = items[0];
    extras.clear();
    items.slice(1).forEach(m => extras.add(m));
    select(primary);
  }
  function pick(s, event) {
    if (event.shiftKey && current()) {
      const a = stack().indexOf(current()), b = stack().indexOf(s);
      choose([current(), ...stack().slice(Math.min(a,b), Math.max(a,b)+1).filter(m => m !== current())]);
    } else if (multi || event.ctrlKey || event.metaKey) {
      choose(picked(s) ? selection().filter(m => m !== s) : [s, ...selection()]);
    } else choose([s]);
  }
  function commit(fn) {
    remember();
    fn();
    changed(true);
  }
  function toggleLock(items) {
    const lock = !items.every(s => s.geometryLocked);
    commit(() => items.forEach(s => { s.geometryLocked = lock; }));
  }
  function arrange(items, target, above) {
    const next = reorder(stack(), new Set(items), target, above);
    if (next.some((s,i) => stack()[i] !== s)) commit(() => stack().splice(0, stack().length, ...next));
  }
  function canStep(up) {
    return stack().some((s,i) => {
      const neighbor = stack()[i + (up ? 1 : -1)];
      return picked(s) && neighbor && !picked(neighbor);
    });
  }
  function step(up) {
    if (!canStep(up)) return;
    // Move each run one position without closing gaps between separate runs.
    commit(() => {
      const rows = stack(), delta = up ? 1 : -1;
      for (let i = up ? rows.length - 2 : 1; i >= 0 && i < rows.length; i -= delta) {
        const j = i + delta;
        if (picked(rows[i]) && !picked(rows[j])) [rows[i], rows[j]] = [rows[j], rows[i]];
      }
    });
  }
  function button(parent, text, title, action, pressed) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.title = title;
    b.setAttribute('aria-label', title);
    if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
    b.onclick = action;
    parent.append(b);
    return b;
  }
  function renderTools() {
    tools.replaceChildren();
    const items = selection();
    if (!items.length) return;
    button(tools, multi ? 'Done' : 'Select +', 'Toggle multiple selection', () => {
      multi = !multi;
      if (!multi) extras.clear();
      render();
    }, multi);
    button(tools, '↑', 'Bring selection forward', () => step(true)).disabled = !canStep(true);
    button(tools, '↓', 'Send selection backward', () => step(false)).disabled = !canStep(false);
    button(tools, 'Edit', 'Inspect active surface', inspect);
    if (items.length > 1) {
      button(tools, 'Group ' + items.length, 'Group selected surfaces', () => {
        const names = groupNames(stack());
        let i = 1;
        while (names.includes('Group ' + i)) i++;
        const name = window.prompt('Group name (use an existing name to join it)', 'Group ' + i)?.trim().slice(0,40);
        if (!name) return;
        collapsed.delete(name);
        commit(() => items.forEach(m => { m.group = name; }));
      });
      button(tools, items.every(m => m.geometryLocked) ? 'Unlock' : 'Lock', 'Toggle geometry locks for selection', () => toggleLock(items));
      button(tools, 'Clear', 'Keep only the active surface selected', () => { clear(); render(); });
    }
    if (items.some(groupName)) button(tools, 'Ungroup', 'Remove selected surfaces from groups', () => {
      commit(() => items.forEach(m => { delete m.group; }));
    });
  }
  function dragRow(row, s) {
    row.draggable = true;
    row.ondragstart = e => {
      dragging = picked(s) ? selection() : [s];
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('application/x-stage-layer', 'move');
    };
    const above = e => e.clientY < row.getBoundingClientRect().top + row.offsetHeight / 2;
    row.ondragover = e => {
      if (!dragging || dragging.includes(s)) return;
      e.preventDefault();
      row.dataset.drop = above(e) ? 'above' : 'below';
    };
    row.ondragleave = () => delete row.dataset.drop;
    row.ondragend = () => { dragging = null; delete row.dataset.drop; };
    row.ondrop = e => {
      if (!dragging) return;
      e.preventDefault();
      const items = dragging;
      dragging = null;
      delete row.dataset.drop;
      arrange(items, s, above(e));
    };
  }
  function render() {
    if (primary !== current()) clear();
    const focus = document.activeElement;
    const index = [...tools.children].indexOf(focus);
    const rowFocus = focus?.closest?.('[data-row]')?.dataset.row;
    const col = focus?.parentElement ? [...focus.parentElement.children].indexOf(focus) : -1;
    renderTools();
    list.replaceChildren();
    // A group can straddle an unrelated mask. Repeat the heading at each run
    // instead of moving its members past that mask just to draw a folder.
    let last = '';
    for (const s of [...stack()].reverse()) {
      const name = groupName(s);
      if (name && name !== last) {
        const header = document.createElement('li');
        header.className = 'pm-folder';
        header.dataset.row = 'group-' + name;
        const members = groupMembers(stack(), s);
        const fold = button(header, (collapsed.has(name) ? '▸ ' : '▾ ') + name + ' · ' + members.length,
          'Toggle group ' + name, () => {
            if (collapsed.has(name)) collapsed.delete(name); else collapsed.add(name);
            render();
          });
        fold.setAttribute('aria-expanded', String(!collapsed.has(name)));
        button(header, 'All', 'Select group ' + name, () => { collapsed.delete(name); choose(members); });
        list.append(header);
      }
      last = name;
      if (name && collapsed.has(name)) continue;
      const row = document.createElement('li');
      row.dataset.row = 'layer-' + s.id;
      row.classList.toggle('is-selected', picked(s));
      row.classList.toggle('pm-child', !!name);
      const eye = document.createElement('input');
      eye.type = 'checkbox';
      eye.checked = s.visible;
      eye.setAttribute('aria-label', 'Show ' + s.name + ' and linked surfaces');
      eye.onchange = () => commit(() => linked(s).forEach(m => visibility(m, eye.checked)));
      row.append(eye);
      const pickButton = button(row, '', s.name + ' · Click to select, Shift for range, Ctrl or ⌘ to toggle', e => pick(s,e), picked(s));
      pickButton.innerHTML = label(s);
      if (s === current()) pickButton.setAttribute('aria-current','true');
      button(row, s.geometryLocked ? '🔒' : '🔓', 'Lock geometry of ' + s.name, () => toggleLock([s]), !!s.geometryLocked).className = 'pm-layer-lock';
      dragRow(row, s);
      list.append(row);
    }
    if (index >= 0) tools.children[index]?.focus({ preventScroll:true });
    if (rowFocus) [...list.children].find(row => row.dataset.row === rowFocus)?.children[col]?.focus({ preventScroll:true });
  }
  return { render, picked, movers, clear, step, toggleLock, pick };
}
