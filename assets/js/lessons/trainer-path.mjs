// "Your path" on the Sheet Music Trainer: draws trainer-curriculum.mjs and sends students into the practice rooms.
import { GRADES, GRADE_FOCUS, STRANDS, gradeName, TRACKS, skills, skillsIn, trackSkills, evidence, status, isMet, nextSteps, profile,
  createPlacement } from './trainer-curriculum.mjs';

const STORE = 'classroomos:music-path:v1';
const RATING = 'steam.music.skills.v1.';   // shared with music-progress.mjs
const root = new URL('../../../', import.meta.url);
const $ = id => document.getElementById(id);
const trainer = window.SheetMusicTrainer;
const memory = new Map();                  // stands in when the browser blocks storage

function read(key) {
  try { return localStorage.getItem(key) ?? memory.get(key) ?? null; } catch { return memory.get(key) ?? null; }
}
function write(key, value) {
  memory.set(key, value);
  try { localStorage.setItem(key, value); } catch { /* kept in memory for this visit */ }
}
function loadPlan() {
  let saved = null;
  try { saved = JSON.parse(read(STORE)); } catch { /* damaged: begin again */ }
  const valid = g => Number.isInteger(g) && g >= 0 && g < GRADES.length;
  const starts = {};
  for (const id of Object.keys(STRANDS)) if (valid(saved?.starts?.[id])) starts[id] = saved.starts[id];
  return { grade: valid(saved?.grade) ? saved.grade : 0, starts, instrument: Object.hasOwn(TRACKS, saved?.instrument) ? saved.instrument : '' };
}
let plan = loadPlan();
let shown = plan.grade;
const savePlan = () => write(STORE, JSON.stringify(plan));
const context = () => ({ ...plan, stats: trainer.stats(),
  ratings: Object.fromEntries(Object.values(skills).filter(s => s.practice.kind === 'self').map(s => [s.id, read(RATING + s.id)])) });

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(child => child != null));
  return node;
}
const STATUS = { ready: 'Shown', placed: 'Starting point is higher', assumed: 'Below your start', practicing: 'Practicing',
  weak: 'Needs another look', new: 'Not started' };
const WHERE = { drill: 'Practice', rhythm: 'Open rhythm', notation: 'Open notation', bells: 'Play', ear: 'Open ear training', sight: 'Open sight-reading', inst: 'Open instrument reading', self: 'How to practice' };

function hrefFor(skill) {
  if (skill.practice.kind !== 'self') return '?skill=' + skill.id + '#trainer';
  const url = new URL(skill.practice.page, root);
  if (skill.practice.map && url.pathname.endsWith('/steam-lessons.html')) url.searchParams.set('musicSkill', skill.id);
  return url.href;
}
function open(skill) {
  const p = skill.practice;
  if (p.kind === 'drill') trainer.practiceSkill({ id: skill.id, title: skill.title, drill: p.drill, level: p.level, set: p.set });
  else if (p.kind === 'rhythm') window.RhythmPractice.open(p.set, p.mode, p.bars);
  else if (p.kind === 'notation') window.NotationPractice.open(p.set);
  else if (p.kind === 'bells') window.BellRoom.open(p.set);
  else if (p.kind === 'ear') window.EarRoom.open(p.set);
  else if (p.kind === 'inst') window.InstrumentRoom.open(p.set);
  else if (p.kind === 'sight') window.SightReading.open(p.level);
  else reveal(skill);
}
// Show a skill in the grade list; self-checked ones open their instructions.
function reveal(skill) {
  if (!skill.track) shown = skill.grade;
  else if (plan.instrument !== skill.track) { plan.instrument = skill.track; savePlan(); }
  render();
  const row = $(skill.track ? 'tpTrack' : 'tpSkills').querySelector('[data-skill="' + skill.id + '"]');
  const more = row.querySelector('details');
  if (more) more.open = true;
  row.scrollIntoView({ block: 'center' });
  (more?.querySelector('summary') || row.querySelector('a'))?.focus({ preventScroll: true });
}
function practiceLink(skill, className) {
  return el('a', { className, href: skill.practice.kind === 'self' ? '#path' : hrefFor(skill), textContent: WHERE[skill.practice.kind],
    ariaLabel: WHERE[skill.practice.kind] + ': ' + skill.title, onclick(event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      open(skill);
    } });
}

function renderNow(ctx, steps) {
  const active = skills[trainer.activeSkill()], host = $('tpNow');
  const next = steps.find(step => step.skill !== active);
  const link = skill => {
    const a = practiceLink(skill, 'tp-go');
    a.replaceChildren(el('small', { textContent: 'Up next · ' + gradeName(skill.grade) }), el('strong', { textContent: skill.title }));
    a.ariaLabel = 'Up next: ' + skill.title;
    return a;
  };
  if (!active) { host.replaceChildren(...(next ? [link(next.skill)] : [])); return; }
  const ready = status(active, ctx) === 'ready';
  host.replaceChildren(
    el('p', {}, el('small', { textContent: ready ? 'Skill shown ✓' : 'Working on · ' + gradeName(active.grade) }), el('strong', { textContent: active.title })),
    ...(ready && next ? [link(next.skill)] : []),
    el('button', { type: 'button', textContent: 'Free practice', onclick: () => trainer.freePractice() }));
}
function renderSteps(steps) {
  $('tpNext').replaceChildren(...steps.map(({ skill, reason }) => el('li', {},
    el('small', { textContent: STRANDS[skill.strand] + ' · ' + gradeName(skill.grade) }),
    el('strong', { textContent: skill.title }), el('span', { textContent: reason }), practiceLink(skill, 'stb-btn'))));
  if (!steps.length) $('tpNext').append(el('li', {}, el('strong', { textContent: 'You have shown every skill on the path.' }),
    el('span', { textContent: 'Choose a piece you love and prepare it for an audience.' })));
}
function renderStrands(ctx) {
  $('tpStrands').replaceChildren(...profile(ctx).map(s => el('li', {},
    el('strong', { textContent: s.name }),
    el('span', { textContent: s.grade === null ? 'Complete' : 'Working at ' + gradeName(s.grade) }),
    el('progress', { max: s.total, value: s.shown, ariaLabel: s.name + ' skills shown' }),
    el('small', { textContent: s.shown + ' of ' + s.total + ' skills shown' }))));
}
function selfCheck(skill) {
  const id = 'tpRate-' + skill.id;
  const rating = el('select', { id, onchange() { write(RATING + skill.id, rating.value); render(); $(id)?.focus(); } });
  for (const [value, text] of [['', 'Haven’t tried yet'], ['trying', 'Still practicing'], ['help', 'I can do it with help'], ['independent', 'I can do it on my own']]) {
    rating.add(new Option(text, value));
  }
  rating.value = read(RATING + skill.id) || '';
  return el('details', {}, el('summary', { textContent: 'How to practice' }),
    el('p', { textContent: skill.practice.task }),
    el('p', {}, el('strong', { textContent: 'Check yourself: ' }), skill.practice.check),
    el('div', { className: 'tp-self' }, el('a', { className: 'stb-btn', href: hrefFor(skill), textContent: 'Go to the lesson' }),
      el('label', { htmlFor: id, textContent: 'How did it go?' }), rating));
}
function skillRow(skill, ctx) {
  const state = status(skill, ctx), detail = evidence(skill, ctx).text;
  const missing = skill.requires.map(id => skills[id]).filter(s => !isMet(s, ctx));
  const row = el('li', {},
    el('div', {}, el('small', { textContent: skill.track ? gradeName(skill.grade) : STRANDS[skill.strand] }), el('strong', { textContent: skill.title }),
      missing.length ? el('span', { className: 'tp-first' }, 'Try first: ', ...missing.flatMap((s, i) => [i ? ', ' : null,
        el('button', { type: 'button', textContent: s.title, onclick: () => reveal(s) })])) : null),
    el('span', { className: 'tp-status is-' + state, textContent: STATUS[state] + (detail && detail !== STATUS[state] ? ' · ' + detail : '') }),
    skill.practice.kind === 'self' ? selfCheck(skill) : practiceLink(skill, 'stb-btn'));
  row.dataset.skill = skill.id;
  return row;
}
// Redraw a list without closing the instructions someone has open.
function fill(list, rows) {
  const open = new Set([...list.querySelectorAll('details[open]')].map(d => d.closest('li').dataset.skill));
  list.replaceChildren(...rows);
  for (const row of rows) if (open.has(row.dataset.skill)) row.querySelector('details').open = true;
}
function renderTrack(ctx) {
  const track = TRACKS[plan.instrument];
  $('tpInstrument').value = plan.instrument;
  $('tpTrackNote').replaceChildren(...(track ? ['Your ' + track.name.toLowerCase() + ' steps, from first sounds to performing. These main-path skills help most: ',
    ...track.also.flatMap((id, i) => [i ? ', ' : null, el('button', { type: 'button', className: 'tp-link', textContent: skills[id].title, onclick: () => reveal(skills[id]) })]).filter(Boolean), '.'] :
    ['Choose an instrument, or voice, to add its own reading steps to your path.']));
  fill($('tpTrack'), trackSkills(plan.instrument || null).map(s => skillRow(s, ctx)));
}
function renderSkills(ctx) {
  $('tpGradeTitle').textContent = gradeName(shown) + ' skills';
  $('tpGradeFocus').textContent = GRADE_FOCUS[shown] + '.';
  $('tpShow').value = String(shown);
  fill($('tpSkills'), skillsIn(shown).map(s => skillRow(s, ctx)));
}
function render() {
  const ctx = context(), steps = nextSteps(ctx);
  $('tpGrade').value = String(plan.grade);
  const measured = Object.entries(plan.starts);
  $('tpStartNote').textContent = measured.length ? 'Your check set: ' + measured.map(([id, g]) => STRANDS[id] + ', ' + gradeName(g)).join(' · ') + '.' : '';
  renderNow(ctx, steps); renderSteps(steps); renderStrands(ctx); renderTrack(ctx); renderSkills(ctx);
}

/* ---------- Placement ---------- */
let quiz = null;
function placeIntro() {
  quiz = null;
  $('tpPlaceStep').textContent = '';
  $('tpPlaceBody').replaceChildren(
    el('p', { textContent: 'You’ll read notes, count rhythms, then name keys, intervals and chords. Each part has about 4 to 9 questions. They get harder when you’re right and easier when you’re not.' }),
    el('p', { textContent: 'Guessing sends you too far ahead, so press “I don’t know yet” whenever that’s true. Singing, playing and composing aren’t tested here; those begin at your chosen grade.' }),
    el('button', { type: 'button', className: 'stb-btn stb-btn-primary', textContent: 'Start with ' + gradeName(plan.grade) + ' questions',
      onclick() { quiz = createPlacement({ grade: plan.grade }); ask(); } }));
}
function ask() {
  if (quiz.done) return placeDone();
  const { strand, number, of, skill } = quiz.current, p = skill.practice;
  const q = p.kind === 'rhythm' ? window.RhythmPractice.question(p.set) : p.kind === 'notation' ? window.NotationPractice.question(p.set) :
    trainer.quizQuestion({ id: skill.id, drill: p.drill, level: p.level, set: p.set });
  $('tpPlaceStep').textContent = 'Part ' + number + ' of ' + of + ' · ' + STRANDS[strand] + ' · Question ' + (quiz.asked + 1);
  const paper = el('div', { className: 'tp-paper' });
  paper.dataset.nightKeep = '';
  paper.innerHTML = q.svg;                 // built by the trainer's own staff and rhythm renderers
  const reply = ok => { quiz.answer(ok); ask(); };
  const choices = el('div', { className: 'tp-choices' }, ...q.choices.map(c =>
    el('button', { type: 'button', textContent: c.label, onclick: () => reply(c.id === q.correct) })));
  const prompt = el('p', { className: 'tp-ask', tabIndex: -1, textContent: q.prompt });
  $('tpPlaceBody').replaceChildren(prompt, paper, choices, el('div', { className: 'tp-place-foot' },
    el('button', { type: 'button', className: 'stb-btn', textContent: 'I don’t know yet', onclick: () => reply(false) }),
    el('button', { type: 'button', className: 'stb-btn', textContent: 'Stop here', onclick() { quiz.stop(); placeDone(); } })));
  prompt.focus({ preventScroll: true });
}
function placeDone() {
  const found = Object.entries(quiz.starts);
  $('tpPlaceStep').textContent = found.length ? 'Here’s where to begin' : 'Not enough answers yet';
  if (found.length) { plan.starts = { ...plan.starts, ...quiz.starts }; savePlan(); render(); }
  $('tpPlaceBody').replaceChildren(
    found.length ? el('ul', { className: 'tp-found' }, ...found.map(([id, g]) => el('li', {}, el('strong', { textContent: STRANDS[id] + ': ' }), gradeName(g)))) :
      el('p', { textContent: 'Answer at least two questions the same way so the check can settle on a grade.' }),
    found.length ? el('p', { textContent: 'These are places to start, not scores. It’s normal for them to differ.' }) : null,
    el('div', { className: 'tp-place-foot' },
      el('button', { type: 'button', className: 'stb-btn stb-btn-primary', textContent: found.length ? 'See my next steps' : 'Try again',
        onclick() { if (!found.length) return placeIntro(); $('tpPlace').close(); $('path').scrollIntoView(); } })));
  $('tpPlaceBody').querySelector('.stb-btn-primary').focus();
}

/* ---------- Wiring ---------- */
if (trainer && $('path')) {
  GRADES.forEach((_, g) => { $('tpGrade').add(new Option(gradeName(g), g)); $('tpShow').add(new Option(gradeName(g), g)); });
  $('tpInstrument').add(new Option('No instrument yet', ''));
  for (const [id, t] of Object.entries(TRACKS)) $('tpInstrument').add(new Option(t.name, id));
  $('tpInstrument').onchange = () => { plan.instrument = $('tpInstrument').value; savePlan(); render(); };
  $('tpGrade').onchange = () => { plan = { ...plan, grade: +$('tpGrade').value, starts: {} }; shown = plan.grade; savePlan(); render(); };
  $('tpShow').onchange = () => { shown = +$('tpShow').value; render(); };
  $('tpPlaceOpen').onclick = () => { placeIntro(); $('tpPlace').showModal(); };
  $('tpPlaceClose').onclick = () => $('tpPlace').close();
  $('tpReset').onclick = () => {
    const button = $('tpReset');
    if (button.dataset.confirm) {
      delete button.dataset.confirm;
      button.textContent = 'Start my path over';
      plan = { ...plan, grade: 0, starts: {} }; shown = 0;
      savePlan();
      trainer.clearSkills();
      return;
    }
    button.dataset.confirm = 'true';
    button.textContent = 'Confirm: clear my starting point and trainer results on this path';
  };
  $('tpReset').onblur = () => { delete $('tpReset').dataset.confirm; $('tpReset').textContent = 'Start my path over'; };
  document.addEventListener('trainer:progress', render);
  window.addEventListener('storage', render);
  window.addEventListener('pageshow', event => { if (event.persisted) render(); });
  trainer.whenReady(() => {
    render();
    const asked = new URLSearchParams(location.search).get('skill');
    if (Object.hasOwn(skills, asked)) open(skills[asked]);
  });
}
