/* The Presets & undo tab of the Fake Book settings, plus the undo and redo buttons and Ctrl/⌘+Z.
   All the rules are in settings.mjs; this file draws them and keeps presets and restore points in this browser. */
import {
  PRESETS, SETUP_KEYS, addPoint, changesFrom, cleanPoints, cleanSetups, clearTheory, countWork, createHistory, makePoint,
  originalArrangement, presetSettings, presetState, restorePoint, startingPoint, workFor,
} from './settings.mjs';
import { HARMONY_FLAGS } from './reharm.mjs';

const SETUPS = 'fakebook:setups:v1', POINTS = 'fakebook:restore:v1';
const read = key => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

export function ago(at, now = Date.now()) {
  const minutes = Math.floor((now - at) / 60000), plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's') + ' ago';
  if (minutes < 1) return 'just now';
  if (minutes < 60) return plural(minutes, 'minute');
  if (minutes < 60 * 24) return plural(Math.floor(minutes / 60), 'hour');
  return plural(Math.floor(minutes / 60 / 24), 'day');
}

/* saved: the settings as they are stored (guided practice borrows some of them for a while).
   put(settings): place these in the page and redraw everything that shows them. */
export function installRecovery(root, { saved, tune, put, live }) {
  const el = selector => root.querySelector(selector);
  const pane = el('[data-fb-pane="start"]'), status = el('[data-recover-status]');
  const history = createHistory(saved);
  let setups = cleanSetups(read(SETUPS)), points = cleanPoints(read(POINTS)), timer = 0, statusTimer = 0, opened = null, arrived = false;

  function say(text) {
    clearTimeout(statusTimer);
    status.textContent = text;
    status.title = text;
    if (!status.offsetParent) live(text);
    statusTimer = setTimeout(() => { status.textContent = status.title = ''; }, 7000);
  }
  function make(tag, props = {}, ...children) {
    const node = Object.assign(root.ownerDocument.createElement(tag), props);
    node.append(...children);
    return node;
  }

  /* ---- what the buttons do */
  function remember(label) {
    points = addPoint(points, makePoint(saved(), { label, tune: tune().raw, now: Date.now() }));
    write(POINTS, points);
  }
  // before: the restore point's name. A small change needs only undo, so it passes none.
  function change(settings, label, before) {
    history.commit();
    if (before) remember(before);
    put(settings);
    history.commit(label);
    render();
  }
  function step(direction) {
    history.commit();
    const done = history[direction]();
    if (!done) { say(direction === 'undo' ? 'Nothing to undo.' : 'Nothing to redo.'); return; }
    put(done.settings);
    history.rebase();
    render();
    say((direction === 'undo' ? 'Undone: ' : 'Redone: ') + done.label);
  }
  function usePreset(id) {
    const settings = presetSettings(id, setups);
    if (!settings) return;
    const name = presetState({ preset: id }, setups).label, next = { ...settings, preset: id };
    // Generated harmony plays through the band and shows on the lead sheet, so leave the printed score for it.
    if (HARMONY_FLAGS.some(flag => settings[flag])) {
      if (saved().mode === 'score') next.mode = 'all';
      next.sheetView = 'lead';
    }
    change(next, name + ' preset', 'Before the ' + name + ' preset');
    say(name + ' is on.');
  }
  const start = () => startingPoint(saved(), tune().raw, tune().bars);
  const actions = {
    settings() {
      change({ ...start(), preset: 'standard' }, 'Reset settings', 'Before resetting settings');
      say('Settings reset. Your edits are still here.');
    },
    theory() {
      change(clearTheory(), 'Clear theory enhancements', 'Before clearing theory enhancements');
      say('Automatic harmony is off.');
    },
    tune() {
      const n = countWork(workFor(saved(), tune().raw.id, ['chordEdits', 'pitchEdits']));
      change(originalArrangement(saved(), tune().raw, tune().bars), 'Restore original arrangement', 'Before restoring the original');
      say('Back to the original.' + (n ? ' Undo brings back your ' + n + (n === 1 ? ' edit.' : ' edits.') : ''));
    },
  };
  function saveSetup(name) {
    const old = setups.find(s => s.name.toLowerCase() === name.toLowerCase());
    const settings = Object.fromEntries(SETUP_KEYS.map(k => [k, saved()[k]])), id = old ? old.id : String(Date.now());
    const next = cleanSetups([...setups.filter(s => s !== old), { id, name, settings }]);
    if (!write(SETUPS, next)) { say('Could not save. This browser’s storage is full or blocked.'); return false; }
    setups = next;
    change({ preset: 'my:' + id }, 'Save ' + name);
    say((old ? 'Updated “' : 'Saved “') + name + '”.');
    return true;
  }

  /* ---- drawing */
  function button(which) {
    const label = history[which + 'Label'](), word = which === 'undo' ? 'Undo' : 'Redo';
    for (const node of root.querySelectorAll('[data-fb-' + which + ']')) {
      node.setAttribute('aria-disabled', String(!label));      // not `disabled`: that would drop keyboard focus mid-undo
      node.setAttribute('aria-label', label ? word + ': ' + label : word);
      node.title = label ? word + ': ' + label : 'Nothing to ' + which;
    }
  }
  function render() {
    button('undo'); button('redo');
    if (!tune() || pane.hidden || el('[data-fb-dock]').hidden) return;
    const now = saved(), state = presetState(now, setups);
    const all = [...Object.entries(PRESETS).map(([id, p]) => ({ id, ...p })), ...setups.map(s => ({ id: 'my:' + s.id, label: s.name, about: 'Your saved settings.', mine: s.id }))];
    const focus = pane.contains(root.ownerDocument.activeElement) ? root.ownerDocument.activeElement.dataset : {};
    el('[data-presets]').replaceChildren(...all.map(p => {
      const on = p.id === state.id, card = make('div', { className: 'fb-preset' + (on ? ' is-on' : '') });
      const pick = make('button', { type: 'button' }, make('strong', { textContent: p.label }), ' ', make('small', { textContent: p.about }));
      pick.dataset.preset = p.id;
      pick.setAttribute('aria-pressed', String(on));
      if (on) pick.append(' ', make('span', { className: 'fb-preset-state', textContent: state.modified ? 'On, with your changes. Press to put it back.' : 'On' }));
      card.append(pick);
      if (p.mine) {
        const remove = make('button', { type: 'button', className: 'fb-preset-delete', textContent: 'Delete' });
        remove.dataset.setupDelete = p.mine;
        remove.setAttribute('aria-label', 'Delete ' + p.label);
        card.append(remove);
      }
      return card;
    }));
    const changes = changesFrom(now, start());
    el('[data-changes-count]').textContent = changes.length ? changes.length + (changes.length === 1 ? ' change' : ' changes') : 'No changes';
    el('[data-changes-tip]').textContent = changes.length ? 'Different from the starting settings. Press one to put it back.' : 'Everything is at its starting settings.';
    el('[data-changes]').replaceChildren(...changes.map(c => {
      const chip = make('button', { type: 'button' }, c.label, make('span', { textContent: ' ×', ariaHidden: 'true' }));
      chip.dataset.changeKeys = c.keys.join(' ');
      chip.setAttribute('aria-label', 'Put back: ' + c.label);
      return make('li', {}, chip);
    }));
    el('[data-points-none]').hidden = points.length > 0;
    el('[data-points]').replaceChildren(...points.map(p => {
      const back = make('button', { type: 'button' }, make('strong', { textContent: p.label }), ' ', make('small', { textContent: p.title + ' · ' + ago(p.at) }));
      back.dataset.point = p.id;
      return make('li', {}, back);
    }));
    // Redrawing replaced the button that was pressed, so hand focus to its successor.
    if (focus.preset) [...pane.querySelectorAll('[data-preset]')].find(b => b.dataset.preset === focus.preset)?.focus();
    else if (focus.point) [...pane.querySelectorAll('[data-point]')].find(b => b.dataset.point === focus.point)?.focus();
    else if (focus.changeKeys) (el('[data-changes] button') || el('[data-reset-scope="settings"]')).focus();
  }

  /* ---- wiring */
  root.addEventListener('click', event => {
    const hit = selector => event.target.closest?.(selector);
    let node;
    if (hit('[data-fb-undo]')) step('undo');
    else if (hit('[data-fb-redo]')) step('redo');
    else if ((node = hit('[data-preset]'))) usePreset(node.dataset.preset);
    else if ((node = hit('[data-reset-scope]'))) actions[node.dataset.resetScope]();
    else if ((node = hit('[data-change-keys]'))) {
      const base = start(), label = node.firstChild.textContent;
      change(Object.fromEntries(node.dataset.changeKeys.split(' ').map(k => [k, base[k]])), label);
      say('Put back: ' + label);
    } else if ((node = hit('[data-point]'))) {
      const point = points.find(p => p.id === node.dataset.point);
      change(restorePoint(saved(), point, tune().raw.id), 'Go back');
      say('Restored: ' + point.label.toLowerCase() + '.');
    } else if ((node = hit('[data-setup-delete]'))) {
      if (node.dataset.sure !== '1') { node.dataset.sure = '1'; node.textContent = 'Really delete?'; return; }
      const next = setups.filter(s => s.id !== node.dataset.setupDelete);
      if (!write(SETUPS, next)) { say('Could not delete it in this browser.'); return; }
      setups = next;
      render();
      el('[data-presets] button').focus();
      say('Deleted.');
    }
  });
  el('[data-setup-save]').addEventListener('submit', event => {
    event.preventDefault();
    const field = event.target.querySelector('input'), name = field.value.trim();
    if (!name) { field.focus(); say('Type a name first.'); return; }
    if (saveSetup(name)) field.value = '';
  });
  root.ownerDocument.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey) || (key !== 'z' && key !== 'y') || (key === 'y' && event.shiftKey)) return;
    const at = event.target;
    if (at !== root.ownerDocument.body && !root.contains(at)) return;
    // Typing has its own undo; so does an open dialog.
    if (at.isContentEditable || at.closest('textarea, dialog, input:not([type=checkbox], [type=radio], [type=range])') || root.ownerDocument.querySelector('dialog[open]')) return;
    event.preventDefault();
    step(key === 'y' || event.shiftKey ? 'redo' : 'undo');
  });
  root.addEventListener('fakebook:tab', render);

  function settle() {
    timer = 0;
    history.commit();
    render();
  }
  return {
    say,
    // After every save. Waits for the handler to finish, so a control that sets three settings is one step.
    changed() { timer ||= setTimeout(settle, 0); },
    // The page changed this setting itself: not something to undo.
    absorb: key => history.absorb(key),
    opened() {
      if (opened === tune().raw.id) return;
      opened = tune().raw.id;
      history.commit();
      if (!arrived && changesFrom(saved(), start()).length) remember('When you opened the page');
      arrived = true;
      render();
    },
  };
}
