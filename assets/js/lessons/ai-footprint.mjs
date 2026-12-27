import { TASKS, GRIDS, COOLING, RULERS, footprint, place, amount, number, comparison } from './ai-footprint-core.mjs';

const $ = id => document.getElementById(id);
const form = $('aif-form');
const USES = [1, 2, 5, 10, 20, 50, 100, 200];
const DEFAULTS = { task: 'text', perDay: 20, people: 1, days: 180, grid: 'world', cooling: 'mixed', plantWater: false, ownWh: null };
let pinned = null;

for (const [id, list, extra] of [['aif-grid', GRIDS, g => ` · ${g.g} g/kWh`], ['aif-cooling', COOLING, () => '']])
  $(id).replaceChildren(...Object.entries(list).map(([key, v]) => new Option(v.label + extra(v), key)));

for (const kind of ['energy', 'water', 'carbon']) {
  const ruler = RULERS[kind];
  $(`aif-${kind}-marks`).replaceChildren(...ruler.marks.map(m => {
    const el = document.createElement('span');
    el.className = m.minor ? 'aif-mark aif-mark-minor' : 'aif-mark';
    el.style.left = place(ruler, m.value) + '%';
    el.textContent = m.label;
    return el;
  }));
}

function read() {
  return {
    task: form.querySelector('[name="aif-task"]:checked').value,
    perDay: USES[$('aif-uses').value],
    people: Number($('aif-people').value),
    days: Number($('aif-days').value),
    grid: $('aif-grid').value,
    cooling: $('aif-cooling').value,
    plantWater: $('aif-plant').checked,
    ownWh: $('aif-own').valueAsNumber,
  };
}

function write(s) {
  form.querySelector(`[name="aif-task"][value="${s.task}"]`).checked = true;
  $('aif-people').value = s.people;
  $('aif-days').value = s.days;
  $('aif-grid').value = s.grid;
  $('aif-cooling').value = s.cooling;
  $('aif-plant').checked = s.plantWater;
  $('aif-own').value = s.ownWh ?? '';
  $('aif-uses').value = USES.indexOf(s.perDay);
  $('aif-uses').dispatchEvent(new Event('input', { bubbles: true })); // redraws, and moves the site's slider fill
}

function span(kind, r) {
  return r.low === r.high ? amount(kind, r.low) : `${amount(kind, r.low)} to ${amount(kind, r.high)}`;
}

function band(el, kind, r) {
  const a = place(RULERS[kind], r.low), b = place(RULERS[kind], r.high);
  el.hidden = !(r.high > 0);
  el.style.left = a + '%';
  el.style.width = Math.max(0.8, b - a) + '%';
}

function describe(s) {
  const t = TASKS[s.task], own = s.ownWh > 0 ? ` at ${number(s.ownWh)} Wh each` : '';
  return `${number(footprint(s).uses)} ${footprint(s).uses === 1 ? t.one : t.many}${own} · ${GRIDS[s.grid].label} · ${COOLING[s.cooling].label}${s.plantWater ? ' + power-plant water' : ''}`;
}

function draw() {
  const s = read(), f = footprint(s), t = TASKS[s.task];
  const saved = pinned && footprint(pinned);
  $('aif-uses').setAttribute('aria-valuetext', `${s.perDay} a day`);
  $('aif-uses-out').textContent = `${s.perDay} a day`;
  $('aif-why').textContent = s.ownWh > 0 ? `Using your own number, ${number(s.ownWh)} Wh for each use.` : `${number(t.low)} to ${number(t.high)} Wh each. ${t.why}`;
  $('aif-source').textContent = s.ownWh > 0 ? '' : `Source: ${t.source}`;
  $('aif-now').textContent = describe(s);
  for (const kind of ['energy', 'water', 'carbon']) {
    const r = f[kind];
    $(`aif-${kind}-value`).textContent = r.high > 0 ? span(kind, r) : 'None evaporated on site';
    $(`aif-${kind}-like`).textContent = comparison(kind, r) || 'Dry cooling uses more electricity instead. Power plants may still use water.';
    band($(`aif-${kind}-band`), kind, r);
    const mid = $(`aif-${kind}-mid`);
    mid.hidden = !(r.high > 0);
    mid.style.left = place(RULERS[kind], r.middle) + '%';
    const ghost = $(`aif-${kind}-ghost`);
    const before = $(`aif-${kind}-before`);
    before.hidden = ghost.hidden = !saved;
    if (saved) {
      band(ghost, kind, saved[kind]);
      before.textContent = 'Saved · ' + (saved[kind].high ? span(kind, saved[kind]) : 'None evaporated on site');
    }
  }
  $('aif-pinned').hidden = !pinned;
  if (pinned) $('aif-pinned-text').textContent = describe(pinned);
}

form.addEventListener('input', draw);
$('aif-pin').addEventListener('click', () => { pinned = read(); draw(); });
$('aif-unpin').addEventListener('click', () => { pinned = null; draw(); $('aif-pin').focus(); });
$('aif-reset').addEventListener('click', () => { pinned = null; write(DEFAULTS); draw(); });

// "Set it up" buttons in the investigations. data-pin fills the outlined bar first.
for (const button of document.querySelectorAll('[data-aif-set]')) button.addEventListener('click', () => {
  pinned = button.dataset.aifPin ? { ...DEFAULTS, ...JSON.parse(button.dataset.aifPin) } : null;
  write({ ...DEFAULTS, ...JSON.parse(button.dataset.aifSet) });
  draw();
  $('aif-calculator').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  $('aif-results-title').focus({ preventScroll: true });
});

// Choice questions: one press shows that choice's feedback.
for (const group of document.querySelectorAll('[data-aif-ask]')) group.addEventListener('click', e => {
  const button = e.target.closest('button[data-say]');
  if (!button) return;
  for (const b of group.querySelectorAll('button[data-say]')) b.setAttribute('aria-pressed', String(b === button));
  const out = group.querySelector('[role="status"]');
  out.dataset.good = button.hasAttribute('data-good');
  out.textContent = button.dataset.say;
});

write(DEFAULTS);
draw();
