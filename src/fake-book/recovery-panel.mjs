/* The Start tab of the Fake Book settings (presets, what changed, resets), the change counts on the tabs, the strip above
   the music that says a tune is not in its original form, and the undo and redo buttons with Ctrl/⌘+Z.
   All the rules are in settings.mjs; this file draws them and keeps presets and restore points in this browser. */
import {
  PRESETS, SETUP_KEYS, addPoint, changesFrom, cleanPoints, cleanSetups, clearTheory, countWork, createHistory, fromOriginal, isMusic, makePoint,
  originalArrangement, presetSettings, presetState, restorePoint, settingName, startingPoint, valueName, workFor, WORK,
} from './settings.mjs';
import { controlWords } from './guide-panel.mjs';
import { GUIDE, TABS, tabOf } from './settings-guide.mjs';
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
    // One tab's settings only. Nothing the student made is a setting, so it all stays.
    tab() {
      const id = tab(), rows = onTab(id), base = start();
      if (!rows.length) return;
      change(Object.fromEntries(rows.flatMap(r => r.keys).map(k => [k, base[k]])), 'Reset ' + TABS[id], 'Before resetting ' + TABS[id]);
      say(TABS[id] + ' is back to its starting settings. Undo brings your changes back.');
      root.querySelector('[data-fb-dock-tab="' + id + '"]').focus();
    },
    tune() {
      const n = countWork(workFor(saved(), tune().raw.id, ['chordEdits', 'pitchEdits']));
      change(originalArrangement(saved(), tune().raw, tune().bars), 'Restore original arrangement', 'Before restoring the original');
      say('Back to the original.' + (n ? ' Undo brings back your ' + n + (n === 1 ? ' edit.' : ' edits.') : ''));
    },
  };
  // Takes back one kind of edit on this tune: chord edits or note edits.
  function takeBack(key) {
    const mine = countWork(workFor(saved(), tune().raw.id, [key])), kept = originalArrangement(saved(), tune().raw, tune().bars)[key];
    change({ [key]: kept }, settingName(key) + 's', 'Before taking back ' + settingName(key).toLowerCase() + 's');
    say('Took back ' + counted(mine, key) + '. Undo brings ' + (mine === 1 ? 'it' : 'them') + ' back.');
  }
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

  /* ---- what is different, in words */
  const tab = () => root.querySelector('[data-fb-dock-tab][aria-selected="true"]')?.dataset.fbDockTab;
  const onTab = id => changesFrom(saved(), start()).filter(row => row.keys.some(k => tabOf(k) === id))
    .map(row => ({ ...row, keys: row.keys.filter(k => tabOf(k) === id) }));
  const counted = (n, key) => n + ' ' + settingName(key).toLowerCase() + (n === 1 ? '' : 's');
  const word = (key, value, other) => valueName(key, value, other) ?? controlWords(root, key, value);
  // ["F", "E♭"]: how it was, and how it is now. A row that stands for many settings only says how many.
  function beforeAfter(row, now, base) {
    const [key] = row.keys;
    if (row.keys.every(k => ['loop', 'from', 'to'].includes(k))) return [base, now].map(s => s.loop === false ? 'Off' : 'bars ' + s.from + '–' + s.to);
    if (row.keys.length > 1) return ['', row.keys.length + ' settings'];
    return [word(key, base[key], now[key]), word(key, now[key], base[key])];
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
  // Above the music, only while the tune is not in its original form.
  function strip() {
    const { rows, work, changed } = fromOriginal(saved(), tune().raw, tune().bars), bar = el('[data-changed-bar]');
    const names = [...rows.map(r => r.name), ...Object.keys(work).map(k => settingName(k) + 's')], more = names.length - 2;
    if (!changed && bar.contains(root.ownerDocument.activeElement)) el('[data-fb-undo]').focus();
    bar.hidden = !changed;
    el('[data-changed-text]').textContent = changed ? 'Changed from the original: ' + names.slice(0, 2).join(', ') + (more > 0 ? ' and ' + more + ' more' : '') : '';
  }
  // How many settings are changed on each tab, and the button that resets only the open one.
  function counts() {
    for (const node of root.querySelectorAll('[data-fb-dock-tab]')) {
      const id = node.dataset.fbDockTab, n = id === 'start' ? 0 : onTab(id).length, count = node.querySelector('[data-tab-count]');
      count.hidden = !n;
      count.replaceChildren(...(n ? [String(n), make('span', { className: 'fb-sr', textContent: ' changed' })] : []));
      if (id !== tab()) continue;
      const reset = el('[data-reset-scope="tab"]');
      reset.hidden = !n;
      reset.textContent = n ? 'Reset ' + TABS[id] + ' (' + n + ')' : '';
      el('[data-fb-sections]').hidden = !n && el('[data-section-list]').hidden;
    }
  }
  function changeRow(row, now, base) {
    const [was, is] = beforeAfter(row, now, base), entry = GUIDE.find(e => row.keys.includes(e.key));
    const name = entry ? make('button', { type: 'button', className: 'fb-link', textContent: row.name, title: 'Go to this setting' }) : make('strong', { textContent: row.name });
    if (entry) name.dataset.findGo = entry.id;
    const back = make('button', { type: 'button', className: 'fb-btn', textContent: 'Put back' });
    back.dataset.changeKeys = row.keys.join(' ');
    back.dataset.label = row.label;
    back.setAttribute('aria-label', 'Put back: ' + row.label);
    return make('li', {}, make('span', {}, name, ' ', ...(was ? [make('del', { textContent: was }), ' ', make('span', { textContent: '→', ariaHidden: 'true' }), ' '] : []), make('ins', { textContent: is })), back);
  }
  function workRow(key, n) {
    const row = make('li', {}, make('span', {}, make('strong', { textContent: counted(n, key) })));
    if (key === 'chordEdits' || key === 'pitchEdits') {
      const back = make('button', { type: 'button', className: 'fb-btn', textContent: 'Take back' });
      back.dataset.takeBack = key;
      back.setAttribute('aria-label', 'Take back ' + counted(n, key));
      row.append(back);
    } else row.append(make('small', { textContent: 'Kept by every reset' }));
    return row;
  }
  function render() {
    button('undo'); button('redo');
    if (!tune()) return;
    strip();
    if (el('[data-fb-dock]').hidden) return;
    counts();
    if (pane.hidden) return;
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
    const base = start(), work = WORK.map(key => [key, countWork(workFor(now, tune().raw.id, [key]))]).filter(([, n]) => n);
    const group = (title, rows) => rows.length ? [make('h3', { textContent: title }), make('ul', { className: 'fb-changed' }, ...rows)] : [];
    const row = c => changeRow(c, now, base), music = c => c.keys.every(isMusic);
    el('[data-changes-tip]').textContent = changes.length || work.length ? 'Each line shows how it was, then how it is now.' : 'Everything is as the tune came.';
    el('[data-changes]').replaceChildren(...group('The music', changes.filter(music).map(row)), ...group('The page and the sound', changes.filter(c => !music(c)).map(row)),
      ...group('Your own work on this tune', work.map(([key, n]) => workRow(key, n))));
    el('[data-points-none]').hidden = points.length > 0;
    el('[data-points]').replaceChildren(...points.map(p => {
      const back = make('button', { type: 'button' }, make('strong', { textContent: p.label }), ' ', make('small', { textContent: p.title + ' · ' + ago(p.at) }));
      back.dataset.point = p.id;
      return make('li', {}, back);
    }));
    // Redrawing replaced the button that was pressed, so hand focus to its successor.
    if (focus.preset) [...pane.querySelectorAll('[data-preset]')].find(b => b.dataset.preset === focus.preset)?.focus();
    else if (focus.point) [...pane.querySelectorAll('[data-point]')].find(b => b.dataset.point === focus.point)?.focus();
    else if (focus.changeKeys) (el('[data-change-keys]') || el('[data-reset-scope="settings"]')).focus();
    else if (focus.takeBack) (el('[data-take-back]') || el('[data-reset-scope="tune"]')).focus();
  }

  /* ---- wiring */
  root.addEventListener('click', event => {
    const hit = selector => event.target.closest?.(selector);
    let node;
    if (hit('[data-fb-undo]')) step('undo');
    else if (hit('[data-fb-redo]')) step('redo');
    else if ((node = hit('[data-preset]'))) usePreset(node.dataset.preset);
    else if ((node = hit('[data-reset-scope]'))) actions[node.dataset.resetScope]();
    else if (hit('[data-changed-see]')) root.dispatchEvent(new root.ownerDocument.defaultView.CustomEvent('fakebook:tools', { detail: { tab: 'start' } }));
    else if ((node = hit('[data-take-back]'))) takeBack(node.dataset.takeBack);
    else if ((node = hit('[data-change-keys]'))) {
      const base = start(), label = node.dataset.label;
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
