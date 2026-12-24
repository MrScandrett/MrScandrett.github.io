/* Finding your way around the Fake Book settings: the search box, the three levels, the parts of each tab, and Explain.
   What each control is called and does, and its level, is in settings-guide.mjs; this file only draws it.

   A level never removes anything and never changes the music: it marks what is tucked away with [data-view-hidden]. A setting the student has
   changed always shows, and one that is changed while you look at it stays until you next open the tab. */
import { GUIDE, LEVELS, TABS, cleanGuide, findSettings, inLevel } from './settings-guide.mjs';
import { changesFrom, startingPoint } from './settings.mjs';

const STORE = 'fakebook:guide:v1', CONTROL = 'input, select, textarea, button, summary';
const GROUPS = 'fieldset, .fb-grid, .fb-row, .fb-chips, .fb-set-open, .fb-more-grid, .fb-guitar-form-wrap, .fb-engine-subcontrols, .fb-theory-options, .fb-part, .fb-panel';

// The name over a group of settings, without a count that follows it ("What you changed: 3 changes").
const title = heading => (heading?.firstChild?.textContent || '').trim().replace(/:$/, '');

/* A setting's value in the words of its own control: the option a menu shows, the name on a card. */
export function controlWords(root, key, value) {
  for (const entry of GUIDE.filter(e => e.key === key)) for (const node of root.querySelectorAll(entry.at)) {
    if (node.matches('select')) {
      const option = [...node.options].find(o => o.value === String(value));
      if (option) return option.text.trim();
    }
    if (node.matches('input[type=range]')) return value + (node.max === '100' || node.max === '200' ? '%' : '');
  }
  return String(value);
}

export function installGuide(root, { saved, tune, say, absorb, newcomer }) {
  const doc = root.ownerDocument, el = selector => root.querySelector(selector);
  const dock = el('[data-fb-dock]'), body = dock.querySelector('.fb-drawer-body'), field = el('[data-find]'), results = el('[data-find-results]');
  const singerPanel = el('#fbSingerControls'), found = new Set();
  let state, parts, timer = 0, flashed = 0, used = new Set();
  try { state = cleanGuide(JSON.parse(localStorage.getItem(STORE)), newcomer); } catch { state = cleanGuide(null, newcomer); }
  const keep = () => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* storage unavailable */ } };
  const current = () => dock.querySelector('[data-fb-dock-tab][aria-selected="true"]')?.dataset.fbDockTab;
  const within = (node, set) => { for (let n = node; n && n !== body; n = n.parentElement) if (set.has(n)) return true; return false; };

  // Where every entry lives on the page. Made once, after the other panels have built their cards.
  function locate() {
    parts ||= GUIDE.filter(e => e.tab !== 'top').map(entry => {
      const nodes = [...dock.querySelectorAll(entry.at)], own = nodes.map(n => (entry.box && n.closest(entry.box)) || n.closest('label') || n);
      const also = entry.also ? [...dock.querySelectorAll(entry.also)].map(n => n.closest('label') || n) : [];
      return { entry, nodes, boxes: [...own, ...also] };
    });
    return parts;
  }

  /* ---- levels */
  // Not on offer just now: the page hides it for this tune or instrument. A closed panel doesn't count.
  function unavailable(node) {
    if (node.disabled) return true;
    for (let n = node; n && n !== body; n = n.parentElement) {
      if (n.matches('[data-fb-pane], select[data-seg], [data-engine-sub]') || n === singerPanel) continue;
      if (n.hidden || n.style.display === 'none' || n.classList.contains('is-off')) return true;
    }
    return false;
  }
  function refresh(tidy) {
    timer = 0;
    if (!tune()) return;
    used = new Set(changesFrom(saved(), startingPoint(saved(), tune().raw, tune().bars)).flatMap(row => row.keys));
    const hide = new Set(), show = new Set(), away = new Set();
    for (const { entry, boxes } of locate()) {
      const on = inLevel(entry, state.level, used) || found.has(entry.id) || (!tidy && boxes.some(b => !b.closest('[data-view-hidden]')));
      if (!on) away.add(entry.id);
      for (const box of boxes) (on ? show : hide).add(box);
    }
    // The explorer's three tools share one switch, so it shows whenever any of them does.
    if ([...show].some(box => box.closest('[data-engine-sub]'))) {
      away.delete('theory-tool');
      for (const box of locate().find(p => p.entry.id === 'theory-tool').boxes) show.add(box);
    }
    for (const box of show) hide.delete(box);
    // A note goes with the controls it describes, and a group goes when nothing in it is left.
    for (const note of body.querySelectorAll('[id]')) {
      const about = body.querySelectorAll('[aria-describedby~="' + note.id + '"]');
      if (!note.classList.contains('fb-why') && about.length && [...about].every(c => within(c, hide))) hide.add(note);
    }
    for (const note of body.querySelectorAll('[data-guide-with]')) if (away.has(note.dataset.guideWith)) hide.add(note);
    for (const group of [...body.querySelectorAll(GROUPS)].reverse()) {
      const controls = [...group.querySelectorAll(CONTROL)].filter(c => !c.closest('.fb-choices'));
      if (controls.some(c => within(c, hide)) && controls.every(c => within(c, hide) || unavailable(c))) hide.add(group);
    }
    for (const node of body.querySelectorAll('[data-view-hidden]')) if (!hide.has(node)) node.removeAttribute('data-view-hidden');
    for (const node of hide) if (!node.hasAttribute('data-view-hidden')) node.setAttribute('data-view-hidden', '');
    const waiting = locate().filter(p => p.entry.tab === current() && away.has(p.entry.id) && p.nodes.some(n => !unavailable(n)));
    for (const button of dock.querySelectorAll('[data-view]')) {
      const level = Number(button.dataset.view), more = waiting.filter(p => p.entry.level <= level).length, count = button.querySelector('[data-guide-more]');
      button.setAttribute('aria-pressed', String(level === state.level));
      if (count) count.textContent = level > state.level && more ? '+' + more : '';
    }
    sections();
  }
  function setLevel(level) {
    state.level = level;
    found.clear();
    keep();
    refresh(true);
    say(level === 3 ? 'Showing every setting.' : 'Showing the ' + LEVELS[level].toLowerCase() + ' settings, and any you have changed. The music stays the same.');
  }

  /* ---- the parts of this tab: one press to each heading, so nothing waits behind page turns */
  function sections() {
    const pane = el('[data-fb-pane="' + current() + '"]'), bar = el('[data-section-list]');
    const heads = !pane ? [] : [...pane.querySelectorAll('.fb-panel > h2, [data-jump]')].filter(h => {
      const away = h.closest('[data-view-hidden], [hidden]');                        // a folded or simpler view has fewer parts
      return !away || away === pane || !pane.contains(away);
    });
    const key = heads.map(h => h.id).join();
    if (bar.dataset.heads !== key) {
      bar.dataset.heads = key;
      bar.replaceChildren(...heads.map(h => {
        const jump = doc.createElement('button');
        jump.type = 'button';
        jump.dataset.sectionGo = h.id;
        jump.textContent = h.dataset.jump || title(h);
        return jump;
      }));
    }
    bar.hidden = heads.length < 2;
    el('[data-fb-sections]').hidden = bar.hidden && el('[data-reset-scope="tab"]').hidden;
  }
  function jump(id) {
    const head = el('#' + id);
    head.tabIndex = -1;
    head.focus({ preventScroll: true });                       // the wide layout turns to its page by itself
    if (root.classList.contains('fb-scrolls')) head.scrollIntoView({ block: 'start' });
  }

  /* ---- Explain: one sentence in each label. Screen readers always get it; on screen it is a choice. */
  function explainAll() {
    for (const { entry, nodes } of locate()) nodes.forEach((node, i) => {
      const label = node.closest('label');
      const told = (node.getAttribute('aria-describedby') || '').split(' ').some(id => id && body.querySelector('small[id="' + id + '"]'));
      if (!label || told || entry.quiet || node.closest('.fb-theory-row')) return;
      const why = doc.createElement('small');
      why.id = 'fb-why-' + entry.id + (i ? '-' + i : '');
      why.className = 'fb-why';
      why.textContent = entry.what;
      why.setAttribute('aria-hidden', 'true');                 // a description, not part of the control's name
      label.append(why);
      node.setAttribute('aria-describedby', [node.getAttribute('aria-describedby'), why.id].filter(Boolean).join(' '));
    });
  }
  function showWhy() {
    dock.classList.toggle('is-explaining', state.explain);
    for (const why of dock.querySelectorAll('.fb-why')) why.hidden = !state.explain;
    el('[data-guide-explain]').setAttribute('aria-pressed', String(state.explain));
  }

  /* ---- search */
  // The words on the choices themselves, so "bossa" finds Band style.
  const choices = entry => [...root.querySelectorAll(entry.at)].flatMap(n => n.matches('select') ? [...n.options].map(o => o.text) :
    n.matches('[role="radiogroup"]') ? [...n.querySelectorAll('strong, .fb-chip')].map(c => c.textContent) : []);
  function setTo(node) {
    if (node.matches('[type=checkbox]')) return node.checked ? 'On' : 'Off';
    if (node.matches('select')) return node.selectedOptions[0]?.text || '';
    if (node.matches('[type=range]')) return node.closest('label')?.querySelector('output')?.textContent || node.value;
    if (node.matches('[role="radiogroup"]')) { const on = node.querySelector('input:checked')?.closest('label'); return (on?.querySelector('strong') || on)?.textContent.trim() || ''; }
    return node.matches('[type=number]') ? node.value : '';
  }
  // Some controls have a twin above the music. An entry for a tab means the one in that tab.
  const pick = entry => { const nodes = [...(entry.tab === 'top' ? root : el('[data-fb-pane="' + entry.tab + '"]')).querySelectorAll(entry.at)]; return nodes.find(n => !unavailable(n)) || nodes[0]; };
  const needs = (entry, node) => node.closest('[data-fb-staff-toggles][hidden]') ? 'you are in Fake Book view' : entry.needs || 'the tune and instrument can use it';
  function add(parent, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    node.textContent = text;
    parent.append(' ', node);
    return node;
  }
  function find() {
    const query = field.value.trim(), list = query ? findSettings(query, { more: choices }) : [];
    dock.classList.toggle('is-finding', !!query);
    results.hidden = !query;
    results.scrollTop = 0;
    el('[data-find-none]').hidden = !!list.length;
    el('[data-find-status]').textContent = !query ? '' : !list.length ? 'No settings found' : list.length + (list.length === 1 ? ' setting' : ' settings') + ' found';
    el('[data-find-list]').replaceChildren(...list.map(entry => {
      const item = doc.createElement('li'), go = doc.createElement('button'), node = pick(entry), top = entry.tab === 'top';
      const off = !top && unavailable(node), value = off ? '' : setTo(node);
      go.type = 'button';
      go.dataset.findGo = entry.id;
      add(go, 'strong', '', entry.name);
      if (value) add(go, 'span', 'fb-find-value', value);
      add(go, 'small', '', entry.what);
      add(go, 'small', 'fb-find-where', (dock.contains(node) && top ? 'Here in Settings' : TABS[entry.tab]) + (top ? '' : ' › ' + title(node.closest('.fb-panel')?.querySelector('h2'))) +
        (entry.key && used.has(entry.key) ? ' · changed' : '') +
        (off ? ' · works when ' + needs(entry, node) : ''));
      item.append(go);
      return item;
    }));
  }
  function stopFinding() {
    if (!field.value && results.hidden) return;
    field.value = '';
    find();
  }
  // Put the reader on the control itself, wherever it is, and mark it for a moment.
  function land(node, box) {
    const target = node.matches('select[data-seg]') ? node.closest('label').querySelector('.fb-choices [aria-pressed="true"]') || node :
      node.matches(CONTROL) ? node : node.querySelector('[aria-pressed="true"], input:checked') || node.querySelector(CONTROL) || node;
    if (!target.matches(CONTROL)) target.tabIndex = -1;
    if (!dock.contains(target)) target.scrollIntoView({ block: 'center' });
    target.focus({ preventScroll: !dock.contains(target) });
    target.dispatchEvent(new root.ownerDocument.defaultView.CustomEvent('fakebook:show', { bubbles: true }));
    clearTimeout(flashed);
    root.querySelectorAll('.is-found').forEach(n => n.classList.remove('is-found'));
    box.classList.add('is-found');
    flashed = setTimeout(() => box.classList.remove('is-found'), 2600);
  }
  function go(entry) {
    const node = pick(entry), box = (entry.box && node.closest(entry.box)) || node.closest('label') || node;
    stopFinding();
    if (entry.tab !== 'top') {
      if (!unavailable(node)) found.add(entry.id);
      dock.querySelector('[data-fb-dock-tab="' + entry.tab + '"]').click();
      if (singerPanel.hidden && singerPanel.contains(node)) el('[data-singer-expand]').click();
      const tool = node.closest('[data-engine-sub][hidden]');
      if (tool) {
        dock.querySelector('input[name="fb-engine-mode"][value="' + tool.dataset.engineSub + '"]').click();
        absorb('engineMode');                                  // looking for something is not a change to undo
      }
    } else if (!dock.contains(node) && !node.offsetParent) {
      el('[data-fb-tools-close]').click();                     // Settings covers the page, so step out to it
      if (node.closest('#fbMore, .fb-practice-controls, .fb-stand-toggle') && !root.classList.contains('fb-front-expanded')) el('[data-front-more]').click();
    }
    for (let n = node; n && n !== root; n = n.parentElement) if (n.localName === 'details' && !node.matches('summary')) n.open = true;
    if (unavailable(node)) {
      say(entry.name + ' works when ' + needs(entry, node) + '.');
      if (dock.contains(node)) dock.querySelector('[data-fb-dock-tab][aria-selected="true"]').focus();
      return;
    }
    say('');
    // The Explore tab redraws its choices just after it opens; land once they are there.
    if (entry.tab === 'top') land(node, box); else setTimeout(() => land(node, box), 0);
  }

  field.addEventListener('input', find);
  dock.addEventListener('keydown', event => {
    const list = [...results.querySelectorAll('button')], at = list.indexOf(event.target);
    if (event.target !== field && at < 0) return;
    if (event.key === 'Escape' && field.value) { event.preventDefault(); event.stopPropagation(); stopFinding(); field.focus(); }
    else if (event.key === 'Enter' && event.target === field) { event.preventDefault(); list[0]?.click(); }
    else if (event.key === 'ArrowDown' && list.length) { event.preventDefault(); list[Math.min(at + 1, list.length - 1)].focus(); }
    else if (event.key === 'ArrowUp' && at >= 0) { event.preventDefault(); (list[at - 1] || field).focus(); }
  });
  dock.addEventListener('click', event => {
    const view = event.target.closest('[data-view]'), result = event.target.closest('[data-find-go]'), part = event.target.closest('[data-section-go]');
    if (view) setLevel(Number(view.dataset.view));
    else if (part) jump(part.dataset.sectionGo);
    else if (result) go(GUIDE.find(e => e.id === result.dataset.findGo));
    else if (event.target.closest('[data-guide-explain]')) { state.explain = !state.explain; keep(); showWhy(); }
  });
  root.addEventListener('fakebook:tab', event => {
    if (event.detail.show) found.add(event.detail.show);       // opened for one thing, so that shows at any level
    stopFinding();
    refresh(true);
  });
  keep();                                                      // so a newcomer is still in Essentials next time
  explainAll();
  showWhy();
  return { changed() { if (!dock.hidden) timer ||= setTimeout(refresh, 0); } };
}
