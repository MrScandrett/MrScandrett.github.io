// The practice coach: a list of passages worth practising, and a strip above the score that runs one of them at a rising speed with a
// count-in before every pass. practice.mjs decides what is hard, when to speed up and what counts as held; this file draws it.
import { hardSpots, startSpeed, rateOf, createRun, hold, statusOf, markedSpots, nameOf, today } from './practice.mjs';
import { barNumber } from './model.mjs';

const KEY = 'classroomos-score-practice', TOOLS = 'classroomos-score-beat', OPEN = 'classroomos-score-coach';
const read = k => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

// Count-in and click: one setting for the whole site, shown in Settings and in the coach.
export function beatTools(player) {
  const s = read(TOOLS), on = { countIn: s.countIn === true, click: s.click === true }, fns = [];
  const put = () => { player.countIn = on.countIn; player.click = on.click; }; put();
  return { get: k => on[k], onChange: fn => fns.push(fn), set(k, v) { on[k] = !!v; put(); write(TOOLS, on); fns.forEach(fn => fn()); } };
}

// api: { play(from, to, percent), end(), speed(percent), goTo(bar), current() → bar, marks() → saved measures, tools, player }
export function installCoach(fig, workspace, paper, box, before, model, found, api, el) {
  const id = model.score.id || model.id, last = model.count - 1;
  const button = (text, label, act, cls = '') => { const b = el('button', { type: 'button', class: 'se-listen-button ' + cls }, text); if (label) b.setAttribute('aria-label', label); b.addEventListener('click', act); return b; };
  const store = () => read(KEY)[id] || {}, save = change => { const all = read(KEY), mine = all[id] = { ...all[id] }; change(mine); write(KEY, all); };
  let run = null, spot = null, hard = [], part = store().part || 'all', own = null;

  // ── The strip over the score ──
  const strip = el('div', { class: 'se-coach-run', role: 'group', 'aria-label': 'Practice run', hidden: '' }), title = el('strong', {}), speed = el('span', { class: 'se-coach-speed' }), said = el('span', { class: 'se-coach-said', role: 'status' }), acts = el('div', { class: 'se-listen-tools' });
  strip.append(title, speed, said, acts); workspace.insertBefore(strip, paper);

  function begin(s, how) {
    const set = settings(), entry = store().spots?.[key(s)], rate = rateOf(model, s.from, s.to, plays()), goal = set.goal;
    const start = how === 'stay' ? goal : entry && statusOf(entry, today(), goal).kind !== 'part' ? goal : Math.min(goal, entry ? entry.best : startSpeed(rate));
    if (run) { run = null; api.end(); }
    spot = s; run = createRun({ start, goal, need: set.how === 'auto4' ? 4 : 2, how: how || (set.how === 'ask' ? 'ask' : 'auto') });
    strip.hidden = false; said.textContent = how === 'stay' ? 'Now in its place, with the bars around it.' : run.how === 'ask' ? 'Play along. After each pass, say how it went.' : 'Play along. It speeds up by itself every ' + run.need + ' times.';
    draw(); api.play(s.from, s.to, run.percent);
    // The list sits below the score: bring the notes and the strip back into view.
    const r = strip.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight * 0.6) strip.scrollIntoView({ block: 'start' });
  }
  function key(s) { return s.from + '-' + s.to; }
  // The speed changes where the next pass begins, so the one being played is left alone.
  function seam() { if (!run) return; const was = run.percent, r = run.pass(); api.speed(run.percent); if (r === 'up' && run.how === 'auto') said.textContent = 'Up from ' + was + '% to ' + run.percent + '%.'; draw(); }
  function good() {
    const at = run.percent, r = run.good();
    if (run.held === at && r !== 'same' && run.how === 'ask') { const now = today(); save(m => { m.spots = { ...m.spots, [key(spot)]: hold(m.spots?.[key(spot)], at, now) }; }); list(); }
    said.textContent = r === 'done' ? 'Held at ' + at + '%. Checkpoint saved.' : r === 'up' ? 'Held at ' + at + '%. Next time around: ' + run.percent + '%.' : 'Good. Once more like that.';
    draw(r === 'done');
  }
  function miss() { const r = run.miss(); said.textContent = r === 'down' ? 'Next time around: ' + run.percent + '%. Slower is how it gets clean.' : 'That is what practice is for. Same speed again.'; draw(); }
  function end() { if (!run) return; run = null; spot = null; strip.hidden = true; api.end(); }
  function draw(focus) {
    title.textContent = nameOf(model, spot.from, spot.to); speed.textContent = run.percent + '% speed' + (run.how === 'ask' && !run.done ? ' · ' + run.clean + ' of ' + run.need + ' clean' : '');
    const kind = run.done ? 'done' : run.how; if (acts.dataset.kind === kind + key(spot)) return; acts.dataset.kind = kind + key(spot);
    acts.replaceChildren();
    if (kind === 'ask') acts.append(button('✓ That was clean', '', good, 'se-coach-go'), button('Not yet', '', miss));
    if (kind === 'done') {
      const a = Math.max(0, spot.from - 2), b = Math.min(last, spot.to + 2), next = nextSpot();
      if (a < spot.from || b > spot.to) acts.append(button('Play it in place', 'Loop it with two bars either side', () => begin({ from: a, to: b }, 'stay'), 'se-coach-go'));
      if (next) acts.append(button('Next: ' + nameOf(model, next.from, next.to), '', () => begin(next)));
    }
    acts.append(button('End practice', '', end)); if (focus) acts.firstChild.focus({ preventScroll: true });
  }
  const nextSpot = () => { const s = store().spots || {}, goal = settings().goal; return [...mine(), ...hard].find(x => key(x) !== key(spot) && statusOf(s[key(x)], today(), goal).kind !== 'done') || null; };

  // ── The list under the score ──
  const panel = el('details', { class: 'se-coach' }), body = el('div', { class: 'se-coach-body' }), rows = el('ul', { class: 'se-coach-list' }), note = el('p', { class: 'se-coach-note' });
  panel.append(el('summary', {}, 'Practice coach: hard passages, step by step'), body);
  const select = (label, options, value, act) => { const l = el('label', {}, label + ' '), s = el('select', {}); options.forEach(([v, t]) => s.append(el('option', { value: v }, t))); s.value = value; if (s.selectedIndex < 0) s.selectedIndex = 0; s.addEventListener('change', () => act(s.value)); l.append(s); return l; };
  const settings = () => { const m = read(KEY).settings || {}; return { how: ['ask', 'auto2', 'auto4'].includes(m.how) ? m.how : 'ask', goal: [70, 80, 90, 100].includes(m.goal) ? m.goal : 100 }; };
  const set = (k, v) => { const all = read(KEY); all.settings = { ...settings(), [k]: v }; write(KEY, all); list(); };
  const options = el('div', { class: 'se-coach-options' }), partsList = (found ? found.parts : []).filter(p => p.kind !== 'role');
  function plays() { const p = partsList.find(x => x.id === part); return p ? ev => [...found.eventRoles(ev)].some(r => p.has(ev.staff, ev.voice, r)) : () => true; }
  if (partsList.length > 1) options.append(select('I play', [['all', 'Everything'], ...partsList.map(p => [p.id, p.label])], part, v => { part = v; save(m => { m.part = v; }); find(); }));
  options.append(select('Speed up', [['ask', 'when I say it was clean'], ['auto2', 'by itself, every 2 times'], ['auto4', 'by itself, every 4 times']], settings().how, v => set('how', v)),
    select('Aim for', [[70, '70% speed'], [80, '80% speed'], [90, '90% speed'], [100, 'full speed']], settings().goal, v => set('goal', +v)));
  const toggles = [['countIn', 'Count-in before Play'], ['click', 'Click on the beat']].map(([k, t]) => { const l = el('label', { class: 'se-check' }), i = el('input', { type: 'checkbox' }); i.addEventListener('change', () => api.tools.set(k, i.checked)); l.append(i, ' ' + t); options.append(l); return () => { i.checked = api.tools.get(k); }; });
  api.tools.onChange(() => toggles.forEach(f => f())); toggles.forEach(f => f());

  // Any bars at all: two numbers, starting from the bar in view.
  const field = label => { const i = el('input', { type: 'number', min: barNumber(model, 0), max: barNumber(model, last), inputmode: 'numeric', 'aria-label': label }); return i; };
  const a = field('First bar'), b = field('Last bar'), pick = el('form', { class: 'se-coach-pick' }), wrong = el('span', { role: 'status' });
  a.value = barNumber(model, 0); b.value = barNumber(model, Math.min(last, 3));
  const barOf = (n, end) => { const all = model.barStart.map((_, i) => i).filter(i => barNumber(model, i) === n); return all.length ? all[end ? all.length - 1 : 0] : -1; };
  pick.append(el('span', {}, 'Any bars:'), a, el('span', {}, 'to'), b, el('button', { type: 'submit', class: 'se-listen-button' }, '▶ Practice'), wrong);
  pick.addEventListener('submit', e => {
    e.preventDefault(); let x = barOf(+a.value), y = barOf(+b.value, true); if (x < 0 || y < 0 || a.value === '' || b.value === '') { wrong.textContent = 'Use bar numbers from ' + barNumber(model, 0) + ' to ' + barNumber(model, last) + '.'; return; }
    if (x > y) { x = barOf(+b.value); y = barOf(+a.value, true); } wrong.textContent = ''; own = { from: x, to: y }; list(); begin(own);
  });
  body.append(note, rows, pick, options); box.insertBefore(panel, before);
  try { panel.open = localStorage.getItem(OPEN) === 'open'; } catch { /* private mode */ }
  panel.addEventListener('toggle', () => { try { localStorage.setItem(OPEN, panel.open ? 'open' : 'closed'); } catch { /* private mode */ } if (panel.open) { if (!looked) find(); else list(); } });

  const mine = () => markedSpots(api.marks(), model.count);
  let looked = false;
  function find() { looked = true; hard = hardSpots(model, plays()); list(); }
  function list() {
    if (!looked) return; const s = store().spots || {}, now = today(), goal = settings().goal, seen = new Set(), all = [];
    const add = (x, why) => { if (x.from < 0 || x.to > last || x.from > x.to || seen.has(key(x))) return; seen.add(key(x)); all.push({ ...x, why, status: statusOf(s[key(x)], now, goal) }); };
    if (own) add(own, 'Bars you chose'); mine().forEach(x => add(x, 'You marked this in the score'));
    hard.forEach(x => add(x, cap(x.why.join('; ')) + '.' + (x.also.length ? ' Comes back in ' + x.also.map(o => nameOf(model, o.from, o.to).toLowerCase()).join(', ') + '.' : '')));
    Object.keys(s).filter(k => /^\d+-\d+$/.test(k)).forEach(k => { const [from, to] = k.split('-').map(Number); add({ from, to }, 'Practiced before'); });
    // What is due comes first, so a session starts with a check of what was learned.
    all.sort((x, y) => (y.status.kind === 'due') - (x.status.kind === 'due') || x.from - y.from);
    note.textContent = hard.length ? 'These bars ask the most, counted from the notes. Only you know which feel hard, so add your own.' : 'No bars here ask clearly more than the rest. Choose any that feel hard to you.';
    rows.replaceChildren(...all.map(x => { const li = el('li', { 'data-status': x.status.kind }), text = el('div', {}); text.append(el('strong', {}, nameOf(model, x.from, x.to)), el('span', {}, x.why), el('small', {}, x.status.text)); li.append(text, button('▶ Practice', 'Practice ' + nameOf(model, x.from, x.to).toLowerCase(), () => begin(x))); return li; }));
  }
  if (panel.open) find();
  const marked = () => { if (!fig.isConnected) return; list(); };
  addEventListener('score:practice-change', marked);
  // The speed slider still works during a run: the steps carry on from wherever it is put.
  const retune = percent => { if (!run) return; run.percent = Math.max(40, Math.min(run.goal, percent)); run.clean = 0; draw(); };
  return { begin, end, seam, retune, get run() { return run; }, get spots() { return hard; }, open() { panel.open = true; panel.scrollIntoView({ block: 'start' }); panel.firstChild.focus({ preventScroll: true }); }, destroy() { removeEventListener('score:practice-change', marked); } };
}
const cap = s => s && s[0].toUpperCase() + s.slice(1);
