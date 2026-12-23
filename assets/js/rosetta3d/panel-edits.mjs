/* rosetta3d/panel-edits.mjs: lets a panel that redraws itself after every edit still be clicked in a hurry.
 *
 * Typing in a field and pressing a button makes the field's `change` fire first. That redraws the panel, so the button under the
 * finger is gone before the click arrives, or its click works from the old values and undoes the typing. So: edits wait a
 * moment (Tab reaches the next field first), a click runs waiting edits before anything else, and a press on something that
 * was redrawn carries on with its replacement.
 *
 *   const edits = createPanelEdits(panel);
 *   edits.later(fn);      // apply an edit, soon
 *   edits.redrawn();      // call after redrawing
 */
const PRESSABLE = 'button, select, input, textarea, summary';

/* Puts the cursor back after a redraw. The text is selected, as Tab does, so typing replaces it instead of adding to it. */
export function refocus(box, at) {
  const all = [...box.querySelectorAll(PRESSABLE)], field = all[at] || all.at(-1); field?.focus({ preventScroll: true });
  if (field?.matches('input[type="number"], input[type="text"]')) field.select();
}

export function createPanelEdits(panel) {
  let waiting = [], press = null;
  const flush = () => { const now = waiting; waiting = []; for (const job of now) { clearTimeout(job.timer); job.fn(); } };
  const nameOf = (n) => n.getAttribute('aria-label') || n.ariaLabel || (n.closest('label') || n).querySelector('span')?.textContent || n.textContent;
  /* How to find the same control again after a redraw: its name, and which one of that name it is. */
  function keyOf(node) {
    const box = node.parentElement.closest('[id]'), name = nameOf(node), tag = node.tagName, same = (b) => [...b.querySelectorAll(tag)].filter((n) => nameOf(n) === name);
    const at = same(box).indexOf(node); return () => { const now = same(box); return now[Math.min(at, now.length - 1)] || null; };
  }
  function redrawn() {
    if (!press || press.node.isConnected) return;
    const twin = press.find(); if (!twin) { press = null; return; }
    press.node = twin; press.redrawn = true;
    if (twin.matches('button, summary, input[type="checkbox"]')) return;   // its click comes when the button is let go
    press = null; twin.focus({ preventScroll: true });
    if (twin.tagName === 'SELECT') try { twin.showPicker(); } catch { /* it has the focus: a second press opens it */ }
  }
  panel.addEventListener('pointerdown', (e) => { const node = e.target.closest(PRESSABLE) || e.target.closest('label')?.querySelector(PRESSABLE); press = node && e.button === 0 ? { node, find: keyOf(node) } : null; }, true);
  window.addEventListener('pointerup', () => { const p = press; press = null; if (p?.redrawn && p.node.isConnected && !p.node.disabled) p.node.click(); });
  window.addEventListener('pointercancel', () => { press = null; });
  panel.addEventListener('click', (e) => {
    const node = e.target.closest('button'); if (!waiting.length || !node) return;
    const find = keyOf(node); e.stopImmediatePropagation(); e.preventDefault(); press = null; flush();
    const twin = node.isConnected ? node : find(); if (twin && !twin.disabled) twin.click();
  }, true);
  return { redrawn, flush, later(fn) { const job = { fn }; job.timer = setTimeout(() => { waiting = waiting.filter((j) => j !== job); fn(); }, 0); waiting.push(job); } };
}
