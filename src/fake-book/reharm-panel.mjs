import { harmonize } from './reharm.mjs';
import { LEVELS, KIND, moveChange, whyChange } from './reharm-plan.mjs';
import { chordName, shiftChord } from './chords.mjs';
import { pcOf } from './harmony-fit.mjs';

/* The "Reharmonize the tune" box in the Harmony tab: what the level does, then every bar it changed with the reason, and
   a way back for each. Everything is worked out by reharm-plan.mjs. */
const SHOWN = 4;

// One entry per changed bar, in the written key: { bar, before, after, why: [{ kind, text }] }. Chords the student wrote are left out.
export function changedBars({ tune, opts, view }) {
  if (!view || !tune || !view.reharm.length) return [];
  const written = chords => chords.map(c => shiftChord(c, tune.key, view.writtenKey));
  const after = written(harmonize(tune, opts, view.around)), before = written(harmonize(tune, { ...opts, reharm: 'off' }, view.around));
  // Other settings may have enriched a chord since (Am → Am9), so call it what the sheet does.
  const named = chart => c => { const x = c && chart.find(y => Math.abs(y.start - c.start) < 1e-6 && pcOf(y) === pcOf(c)); return x ? chordName(x) : null; };
  const now = named(after), then = named(before), rows = new Map();
  for (const change of view.reharm) {
    if (view.editedBars.has(change.bar)) continue;
    const moved = moveChange(change, tune.key, view.writtenKey);
    const row = rows.get(change.bar) || { bar: change.bar, why: [], before: before.filter(c => c.bar === change.bar), after: after.filter(c => c.bar === change.bar) };
    const still = moved.parts.every(p => now(p));                       // false when another setting replaced it again
    row.why.push({ kind: KIND[change.kind], text: still ? whyChange(moved, view.writtenKey, c => (c === moved.old ? then(c) : now(c)) || chordName(c)) : 'Another harmony setting changed this chord again.' });
    rows.set(change.bar, row);
  }
  return [...rows.values()];
}

export function installReharmPanel(root, state, { another, keep }) {
  const box = root.querySelector('[data-fb-reharm]'), doc = root.ownerDocument;
  const about = box.querySelector('[data-fb-reharm-about]'), next = box.querySelector('[data-fb-reharm-next]'), list = box.querySelector('[data-fb-reharm-list]');
  let all = false, rows = [], tuneId = null;
  const live = text => { const node = root.querySelector('[data-fb-live]'); if (node) node.textContent = text; };
  const add = (parent, tag, cls, text) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    parent.append(node); return node;
  };
  next.addEventListener('click', () => {
    if (another()) live('Another version. ' + rows.length + ' bars have new chords.');
    else { about.textContent = 'This tune has only one version at this level.'; live(about.textContent); }
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.reharmAll) { all = !all; update(); list.querySelector('[data-reharm-all]')?.focus(); return; }
    const row = rows.find(r => r.bar === Number(button.dataset.bar)), at = rows.indexOf(row);
    if (!row) return;
    if (button.dataset.reharmKeep) {
      keep(row.bar, row.before);
      (list.querySelectorAll('[data-reharm-keep]')[Math.min(at, rows.length - 1)] || next).focus({ preventScroll: true });
    } else root.dispatchEvent(new CustomEvent('fakebook:preview-bar', { detail: row.bar }));
  });
  function update() {
    const now = state(), level = LEVELS[now.opts.reharm] || LEVELS.off, on = !!level.depth;
    if (now.tune && now.tune.id !== tuneId) { all = false; tuneId = now.tune.id; }
    rows = on ? changedBars(now) : [];
    next.hidden = !on;
    list.replaceChildren();
    about.textContent = !on ? 'Pick a level to hear the tune with new chords. The melody stays the same.' :
      level.about + (rows.length ? ' ' + rows.length + (rows.length === 1 ? ' bar has' : ' bars have') + ' new chords here.' : ' No new chord fits this tune at this level.') +
      (now.view && now.view.around.bass ? ' This tune’s written bass line stays, so fewer chords can change.' : '');
    if (!rows.length) return;
    const ol = add(list, 'ol', 'fb-reharm-list');
    for (const row of all ? rows : rows.slice(0, SHOWN)) {
      const li = add(ol, 'li'), head = add(li, 'button', 'fb-reharm-bar fb-theory-live');
      head.type = 'button'; head.dataset.bar = row.bar;
      head.setAttribute('aria-label', 'Show bar ' + row.bar + ': ' + row.before.map(chordName).join(' ') + ' became ' + row.after.map(chordName).join(' '));
      add(head, 'small', '', 'Bar ' + row.bar);
      const was = add(head, 'span', 'fb-chord-before'), names = row.before.map(chordName);
      names.forEach(n => add(was, 'b', '', n));
      add(head, 'span', 'fb-chord-arrow', '→');
      const is = add(head, 'span', 'fb-chord-after');
      row.after.map(chordName).forEach(n => add(is, 'b', names.includes(n) ? '' : 'is-new', n));
      for (const why of row.why) { const p = add(li, 'p', 'fb-reharm-why'); add(p, 'strong', '', why.kind + '. '); p.append(why.text); }
      const back = add(li, 'button', 'fb-reharm-keep', 'Keep the original here');
      back.type = 'button'; back.dataset.reharmKeep = 'yes'; back.dataset.bar = row.bar;
      back.setAttribute('aria-label', 'Keep the original chords in bar ' + row.bar);
    }
    if (rows.length > SHOWN) {
      const more = add(list, 'button', 'fb-btn fb-reharm-more', all ? 'Show fewer' : 'Show all ' + rows.length + ' bars');
      more.type = 'button'; more.dataset.reharmAll = 'yes'; more.setAttribute('aria-expanded', String(all));
    }
  }
  return update;
}
