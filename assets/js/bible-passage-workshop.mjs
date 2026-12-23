import { workshops } from './bible-passage-workshop-data.mjs';

const pathway = window.BiblePathway;
const here = location.pathname.split('/').pop();
const main = document.querySelector('main, .cl-page');
const key = 'bible-pathway-workshops:v1';
const make = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (name === 'class') node.className = value;
    else if (name === 'text') node.textContent = value;
    else node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
};
const bookName = slug => slug.split('-').map(s => s[0].toUpperCase() + s.slice(1)).join(' ');
const reference = ([book, chapter, start, end]) =>
  bookName(book) + ' ' + chapter + ':' + start + (end === start ? '' : '–' + end);
const readerUrl = passage => new URL('../../bible.html#/go/' + encodeURIComponent(reference(passage)), location.href).href;

function readStore() {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '{}');
    return value && !Array.isArray(value) && typeof value === 'object' ? value : {};
  } catch { return {}; }
}

function getDraft(id) {
  const source = readStore()[id] || {};
  const selected = workshops[id].passages.map(([, , first, last], i) => {
    const nums = Array.isArray(source.selected?.[i]) ? source.selected[i] : [];
    return [...new Set(nums.filter(n => Number.isInteger(n) && n >= first && n <= last))].sort((a,b) => a-b);
  });
  const response = typeof source.response === 'string' ? source.response : '';
  return {
    selected, response,
    complete: source.complete === true && selected.every(list => list.length) && !!response.trim(),
    updated: typeof source.updated === 'number' ? source.updated : 0
  };
}

const chapterCache = new Map();
async function getVerses([slug, chapter, first, last]) {
  if (!chapterCache.has(slug)) {
    chapterCache.set(slug, fetch(new URL('../data/bible/bsb/' + slug + '.json', import.meta.url))
      .then(response => {
        if (!response.ok) throw new Error('Passage unavailable');
        return response.json();
      }));
  }
  const book = await chapterCache.get(slug);
  const rows = book[chapter - 1]?.slice(first - 1, last);
  if (!rows || rows.length !== last-first+1 || rows.some(text => typeof text !== 'string' || !text.trim())) {
    throw new Error('Incomplete passage');
  }
  return rows.map((text, i) => ({ number: first+i, text }));
}

function buildWorkshop(lesson) {
  const data = workshops[lesson.id];
  const draft = getDraft(lesson.id);
  const section = make('section', { id: 'scripture-workshop', class: 'bpw bpw-workshop', 'aria-labelledby': 'bpw-title' });
  const head = make('header', { class: 'bpw-head' },
    make('div', {},
      make('p', { class: 'bpw-kicker', text: 'Scripture comparison · 10–15 min' }),
      make('h2', { id: 'bpw-title', text: data.title })),
    make('span', { class: 'bpw-status-chip', text: draft.complete ? 'Study complete' : 'Close reading' }));
  section.append(head, make('p', { class: 'bpw-question', text: data.question }),
    make('p', { class: 'bpw-intro', text: 'Read both passages, mark one or more verses from each as evidence, then explain the connection in your own words.' }));
  const passages = make('div', { class: 'bpw-passages' });
  const loaded = [false, false];
  const response = make('textarea', { id: 'bpw-response', rows: '4', placeholder: 'In the first passage… In the second passage… Together they show…' });
  response.value = draft.response;
  const printResponse = make('div', { class: 'bpw-print-response', text: draft.response });
  const evidence = make('p', { class: 'bpw-evidence', 'aria-live': 'polite' });
  const model = make('details', { class: 'bpw-model' },
    make('summary', { text: 'Compare with a sample explanation' }),
    make('p', { text: data.model }),
    make('p', {}, make('strong', {text: 'Discuss further: '}), data.extend));
  const status = make('p', { class: 'bpw-note', role: 'status', text: 'Your selected verses and response are saved in this browser.' });
  const complete = make('button', { type: 'button', class: 'bpw-done', text: 'Mark study complete' });
  const reopen = make('button', { type: 'button', class: 'bpw-reopen', text: 'Reopen study' });
  const reset = make('button', { type: 'button', class: 'bpw-reset', text: 'Clear selected verses' });

  function update() {
    evidence.textContent = draft.selected.map((nums, i) => {
      const [book, chapter] = data.passages[i];
      return bookName(book) + ' ' + chapter + ': ' + (nums.length ? nums.join(', ') : 'select evidence');
    }).join('  ·  ');
    complete.disabled = draft.complete || !loaded.every(Boolean) || !draft.selected.every(nums => nums.length) || !draft.response.trim();
    complete.textContent = draft.complete ? 'Study complete ✓' : 'Mark study complete';
    reopen.hidden = !draft.complete;
    head.querySelector('.bpw-status-chip').textContent = draft.complete ? 'Study complete' : 'Close reading';
    printResponse.textContent = draft.response;
  }
  function persist() {
    draft.updated = Date.now();
    const store = readStore();
    store[lesson.id] = draft;
    try {
      localStorage.setItem(key, JSON.stringify(store));
      status.textContent = draft.complete ? 'Study recorded. Completion tracks this exercise, not mastery of the lesson.' : 'Draft saved in this browser.';
    } catch {
      status.textContent = 'Browser storage is unavailable. Your work is only kept on this page.';
    }
    update();
  }
  data.passages.forEach((passage, i) => {
    const title = make('h3', { text: reference(passage) });
    const verses = make('div', { class: 'bpw-verses', 'aria-busy': 'true' }, make('p', { text: 'Loading Scripture…' }));
    const note = make('p', { class: 'bpw-observe', text: data.observations[i] });
    const article = make('article', { class: 'bpw-passage' },
      make('div', { class: 'bpw-passage-head' }, title, make('a', { href: readerUrl(passage), 'data-bible-ref': '', text: 'Read in context ↗' })),
      note, verses);
    passages.append(article);
    getVerses(passage).then(rows => {
      verses.replaceChildren();
      rows.forEach(({number,text}) => {
        const button = make('button', {type: 'button', class: 'bpw-verse-button', 'aria-pressed': String(draft.selected[i].includes(number)), 'aria-label': 'Mark ' + bookName(passage[0]) + ' ' + passage[1] + ':' + number + ' as evidence'}, String(number));
        const row = make('div', {class: 'bpw-verse'}, button, make('span', {text}));
        row.classList.toggle('is-marked', draft.selected[i].includes(number));
        button.addEventListener('click', () => {
          const existing = draft.selected[i].includes(number);
          draft.selected[i] = existing ? draft.selected[i].filter(n => n !== number) : [...draft.selected[i], number].sort((a,b) => a-b);
          button.setAttribute('aria-pressed', String(!existing));
          row.classList.toggle('is-marked', !existing);
          draft.complete = false;
          persist();
        });
        verses.append(row);
      });
      loaded[i] = true;
      update();
    }).catch(() => {
      verses.replaceChildren(make('p', {text: 'This local passage could not be loaded. Use “Read in context” or a printed Bible, and reload to try marking verses again.'}));
    }).finally(() => verses.setAttribute('aria-busy', 'false'));
  });
  section.append(passages, make('p', { class: 'bpw-credit', text: 'Scripture: Berean Standard Bible (public domain). Tap the verse numbers to mark evidence.' }),
    evidence, reset, make('label', {class: 'bpw-response-label', for: 'bpw-response', text: 'Explain the connection'}), response, printResponse, model,
    make('div', {class: 'bpw-actions'}, complete, reopen, status));
  response.addEventListener('input', () => {
    draft.response = response.value;
    draft.complete = false;
    persist();
  });
  complete.addEventListener('click', () => { draft.complete = true; persist(); });
  reopen.addEventListener('click', () => { draft.complete = false; persist(); });
  reset.addEventListener('click', () => {
    draft.selected = [[], []];
    draft.complete = false;
    section.querySelectorAll('.bpw-verse-button').forEach(button => button.setAttribute('aria-pressed','false'));
    section.querySelectorAll('.bpw-verse').forEach(row => row.classList.remove('is-marked'));
    persist();
  });
  update();

  // Preserve all existing lesson-specific simulations. Insert immediately before
  // the pathway continuation so this comparison serves as a synthesis exercise.
  const nav = main.querySelector(':scope > .bpn, :scope > .bpl-nav');
  if (nav) nav.before(section);
  else main.append(section);
  const quick = make('a', { class: 'bpw-jump', href: '#scripture-workshop', text: 'Practice reading two passages together ↓' });
  const existingRail = main.querySelector('.bpl-learning-flow, nav[data-bcp-sections]');
  if (existingRail) existingRail.append(make('a', {href: '#scripture-workshop', text: 'Compare Scripture'}));
  else {
    const header = main.querySelector(':scope > .dan-hero, :scope > .prophet-hero, :scope > .gen10-hero, :scope > header, :scope > section');
    if (header) header.after(quick);
    else main.prepend(quick);
  }
  if (location.hash === '#scripture-workshop') requestAnimationFrame(() => section.scrollIntoView({block: 'start'}));
}

function buildHub() {
  const items = pathway.lessons.filter(item => workshops[item.id]);
  const desk = document.getElementById('bfp-desk');
  if (!desk) return;
  const card = make('section', { id: 'bfp-study-progress', class: 'bpw bpw-hub', 'aria-labelledby': 'bpw-hub-title' });
  const label = make('p', {class: 'bpw-note', 'aria-live': 'polite'});
  const total = make('progress', { max: items.length, value: '0', 'aria-label': 'Scripture comparisons completed' });
  const resume = make('a', {class: 'bpw-done', href: items[0].href + '#scripture-workshop', text: 'Start a Scripture comparison →'});
  const stageGrid = make('div', {class: 'bpw-stage-grid'});
  card.append(make('header', {class: 'bpw-head'},
    make('div', {}, make('p', {class: 'bpw-kicker', text: 'Your study notebook'}), make('h2', {id: 'bpw-hub-title', text: 'Read across Scripture'})),
    resume), label, total, stageGrid,
    make('p', {class: 'bpw-credit', text: 'Each lesson has a paired-passage study. Select evidence and write a conclusion to record completion here. Progress is local to this browser, not a grade or account.'}));
  desk.after(card);
  function render() {
    const drafts = new Map(items.map(item => [item.id, getDraft(item.id)]));
    const finished = items.filter(item => drafts.get(item.id).complete);
    const started = items.filter(item => !drafts.get(item.id).complete && drafts.get(item.id).updated)
      .sort((a,b) => drafts.get(b.id).updated - drafts.get(a.id).updated);
    const next = started[0] || items.find(item => !drafts.get(item.id).complete && (item.kind === 'core' || item.kind === 'capstone')) || items.find(item => !drafts.get(item.id).complete);
    label.textContent = finished.length + ' of ' + items.length + ' Scripture comparisons completed';
    total.value = finished.length;
    resume.href = (next || items[0]).href + '#scripture-workshop';
    resume.textContent = next ? (started.length ? 'Resume: ' : 'Next study: ') + next.title + ' →' : 'Review Scripture comparisons →';
    stageGrid.replaceChildren();
    for (const [stageId, stage] of Object.entries(pathway.stages)) {
      const members = items.filter(item => item.stage === stageId);
      const done = members.filter(item => drafts.get(item.id).complete).length;
      const target = members.find(item => !drafts.get(item.id).complete) || members[0];
      stageGrid.append(make('a', {class:'bpw-stage', href: target.href + '#scripture-workshop'},
        make('strong', {text: stage.title}), make('span', {text: done + ' / ' + members.length + ' studies'}),
        make('progress', {max: members.length, value: done, 'aria-label': stage.title + ' studies completed'})));
    }
    document.querySelectorAll('#bfp-board-rows a, #foundation-grid .bfp-open-lesson').forEach(anchor => {
      const item = items.find(candidate => candidate.href === anchor.getAttribute('href'));
      if (!item) return;
      const draft = drafts.get(item.id);
      let marker = anchor.querySelector('.bpw-directory-state');
      if (draft.complete || draft.updated) {
        if (!marker) { marker = make('span', {class:'bpw-directory-state'}); (anchor.querySelector('.bfp-dir-body') || anchor).append(marker); }
        marker.textContent = draft.complete ? '✓ Study complete' : 'Study in progress';
      } else marker?.remove();
    });
  }
  render();
  window.addEventListener('pageshow', render);
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) render(); });
}

if (main && pathway) {
  const lesson = pathway.lessons.find(item => item.href === here && workshops[item.id]);
  if (lesson || here === 'bible-foundations-pathway.html') {
    document.head.append(make('link', {rel: 'stylesheet', href: new URL('../css/components/bible-passage-workshop.css', import.meta.url).href}));
    if (lesson) buildWorkshop(lesson);
    else buildHub();
  }
}
