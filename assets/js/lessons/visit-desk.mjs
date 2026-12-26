/* Visit desk: the screens of a small business that drives to its clients. Rules and arithmetic live in
   visit-desk-core.mjs; everything particular to one business is its profile (power-paws.mjs, music-lessons.mjs).
   data-lab.js mounts it in the lesson, and /power-paws/ and /music-lessons/ are the same thing as apps. */
import { createDesk } from './visit-desk-core.mjs';
import { workbook } from './visit-desk-workbook.mjs';
import { createFileKeeper } from './visit-desk-file.mjs';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const HOUSE = '<svg viewBox="0 0 64 54" aria-hidden="true"><path d="M10 24h44v29H10Z" fill="var(--wall)"/><path d="M32 24h22v29H32Z" fill="#5c2d00" opacity=".1"/><path d="M3 27 32 4l29 23Z" fill="var(--roof)"/><path d="M32 4l29 23H32Z" fill="#2a1420" opacity=".2"/><path d="M15 34h18v19H15Z" fill="#fff"/><path d="M15 39h18M15 44h18M15 49h18" stroke="#c9bfae" stroke-width="1.3"/><rect x="39" y="34" width="10" height="9" rx="1.5" fill="#8fd3f5"/><path d="M39 43l10-9v7.5a1.5 1.5 0 0 1-1.5 1.5Z" fill="#fff" opacity=".45"/></svg>';

/** options: `home` is the address of the app's own page; `standalone` is true on that page and in the downloaded file. */
export function mount(root, profile, { home = new URL(`../../../${profile.folder}/`, import.meta.url).href, standalone = false } = {}) {
  const P = createDesk(profile), W = profile.words, { art, proof } = profile, face = art.portrait, off = new AbortController(), { signal } = off;
  const mark = (cls = '') => `<svg class="vd-mark ${cls}" viewBox="0 0 24 24" aria-hidden="true">${art.mark}</svg>`;
  const [body, trim, dark] = art.van;
  const VAN = `<svg viewBox="0 0 96 54" aria-hidden="true"><path d="M3 43V14q0-7 7-7h54q5 0 8 5l9 13 10 4q3 1 3 5v9Z" fill="${body}"/><path d="M3 14q0-7 7-7h54q3 0 5 2H12q-6 0-6 6v18H3Z" fill="#fff" opacity=".45"/><path d="M3 32h91v11H3Z" fill="${trim}"/><path d="M3 38h91v5H3Z" fill="${dark}" opacity=".45"/><path d="M63 12h4l9 14H63Z" fill="#a9defa"/><path d="M63 12h4l3 5-7 7Z" fill="#fff" opacity=".5"/><g transform="translate(23 8) scale(.95)" fill="${trim}">${art.mark}</g><g fill="#26232b"><circle cx="24" cy="43" r="8.5"/><circle cx="74" cy="43" r="8.5"/></g><g fill="#d5d8de"><circle cx="24" cy="43" r="4"/><circle cx="74" cy="43" r="4"/></g></svg>`;
  const runs = n => `${n} ${n === 1 ? W.visit : W.visits}`, people = n => `${n} ${n === 1 ? W.client : W.clients}`;
  const business = () => book.settings.business;
  root.dataset.business = profile.id;

  let book, view = 'today', day = P.isoDay(), month = day.slice(0, 7), clientFilter = 'all', search = '', chosen = '', before = null, toastTimer, blocked = false, drawn = '';
  const today = () => P.isoDay();
  const $ = s => root.querySelector(s);

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(P.STORAGE_KEY); } catch { return P.sampleBook(today()); }
    if (!raw) return P.sampleBook(today());
    try { return P.readBook(JSON.parse(raw)); }
    catch {
      // Never write over records we could not read: they may be the only copy.
      blocked = true;
      return P.sampleBook(today());
    }
  }
  function save() {
    if (blocked) return false;
    book.savedAt = Date.now();
    keeper.write(book);
    try { localStorage.setItem(P.STORAGE_KEY, JSON.stringify(book)); return true; } catch { return false; }
  }
  /** Every change goes through here, so every change can be undone. */
  function change(message, edit) {
    before = JSON.stringify(book);
    edit(book);
    const kept = save();
    render();
    toast(kept ? message : 'This browser could not save that. Download a backup from Set up before you close the page.', kept);
  }
  function toast(message, undo = false) {
    const t = $('.vd-toast');
    t.querySelector('span').textContent = message;
    t.querySelector('button').hidden = !undo;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 9000);
  }
  const planName = id => P.PLANS.find(p => p.id === id).name;
  const costOf = id => P.COSTS.find(c => c.id === id);
  const phoneLink = client => P.phoneDigits(client.phone);
  const button = (act, label, cls = '', data = '') => `<button type="button" class="vd-btn ${cls}" data-do="${act}" ${data}>${label}</button>`;
  const textButton = (client, body, label, cls = '') => phoneLink(client) ? `<a class="vd-btn ${cls}" href="${esc(P.textLink(client.phone, body))}">${label}</a>` : '';

  /* ---------- windows ----------
     The workspace fills the screen and each area scrolls in its own window. Narrow screens show
     one window at a time, picked with the switch above them. */
  const showing = { today: 'stops', money: 'summary', setup: 'prices' };
  const pane = (id, title, body, tools = '') => `<section class="vd-pane" data-pane="${id}"${showing[view] && showing[view] !== id ? ' data-away' : ''}><div class="vd-head"><h3 id="vd-t-${id}">${title}</h3>${tools}</div>
      <div class="vd-scroll" tabindex="0" role="region" aria-labelledby="vd-t-${id}">${body}</div></section>`;
  const paneSwitch = list => `<div class="vd-switch" role="group" aria-label="Show">${list.map(([id, label]) => `<button type="button" data-do="pane" data-id="${id}" aria-pressed="${showing[view] === id}">${label}</button>`).join('')}</div>`;
  const narrow = matchMedia('(max-width: 900px)');
  /** Room left on the screen below the site's own rows, or the whole screen on a phone. */
  function fit() {
    if (root.hidden || standalone) return; // the app's own page is one screen tall in CSS
    const app = root.closest('[data-creation-app]'), full = app?.matches(':fullscreen, .creation-avd-expanded');
    const top = full ? root.getBoundingClientRect().top - app.getBoundingClientRect().top + app.scrollTop : root.getBoundingClientRect().top + scrollY;
    const screen = full ? app.clientHeight : innerHeight, rest = screen - top - 14;
    root.style.setProperty('--vd-height', Math.round(!full && (narrow.matches || rest < 560) ? Math.max(480, screen - 12) : Math.max(480, rest)) + 'px');
  }

  /* ---------- pieces ---------- */
  function punches(client) {
    const c = P.punchCard(book, client.id);
    if (!c.card) return `<div class="vd-punch is-empty"><b>${c.left < 0 ? `${-c.left} to bill` : `No ${W.visits} left`}</b></div>`;
    const { size, used } = c.card, extra = c.left - (size - used);
    return `<div class="vd-punch" role="img" aria-label="${used} of ${size} ${W.visits} used${extra ? `, ${extra} more on the next plan` : ''}">
      <span class="vd-marks">${Array.from({ length: Math.min(size, 24) }, (_, i) => mark(i < used ? 'is-used' : '')).join('')}</span>
      <b>${c.left} left</b></div>`;
  }
  function proofChip(client, on) {
    if (!proof) return '';
    const v = P.proofReport(client, on);
    if (!v.canBoard) return `<span class="vd-tag is-stop">✕ ${esc(v.blocked.map(x => x.name).join(', '))} ${v.blocked.every(x => x.state === 'missing') ? 'missing' : 'not current'}</span>`;
    if (v.soon.length) return `<span class="vd-tag is-soon">! ${esc(v.soon.map(x => x.name).join(', '))} ends soon</span>`;
    return `<span class="vd-tag is-ok">✓ ${proof.chip}</span>`;
  }

  /* ---------- today ---------- */
  const ORDER = { booked: 0, done: 1, skipped: 2 }; // what is left to do comes first
  function todayView() {
    const list = P.runsOn(book, day), live = list.filter(r => r.status !== 'skipped'), done = live.filter(r => r.status === 'done').length;
    const next = live.find(r => r.status === 'booked'), isToday = day === today();
    const nextClient = next && P.clientOf(book, next.clientId);
    const headline = !live.length ? (isToday ? `No ${W.visits} today` : 'Nothing booked')
      : done === live.length ? `All ${live.length === 1 ? 'done' : runs(live.length) + ' done'}. ${W.praise}`
      : isToday ? `Next up: ${nextClient.name}` : `${runs(live.length)} on the route`;
    const sub = next ? `${P.sayTime(next.time)}${nextClient.area ? ' in ' + nextClient.area : ''} · ${done} of ${live.length} done`
      : live.length ? W.parked : `Book a ${W.visit} and it shows up here.`;
    const worth = live.reduce((n, r) => n + P.runValue(book, r.clientId), 0);
    const week = P.weekOf(day);
    const van = next ? live.indexOf(next) : live.length - 1;
    const todo = P.toDo(book, today()), routes = P.routeLinks(book, day, narrow.matches ? 4 : 10);
    return `
      <div class="vd-week" role="group" aria-label="Pick a day">
        ${button('week', '‹', 'vd-round', 'data-n="-7" aria-label="Week before"')}
        <div class="vd-days">${week.map(d => {
          const n = P.runsOn(book, d).filter(r => r.status !== 'skipped').length;
          return `<button type="button" class="vd-day${d === today() ? ' is-today' : ''}" data-do="day" data-day="${d}" aria-pressed="${d === day}" aria-label="${P.sayDay(d, { weekday: 'long', month: 'long', day: 'numeric' })}, ${runs(n)}">
            <span>${P.sayDay(d, { weekday: 'short' })}</span><b>${Number(d.slice(8))}</b><i>${n ? mark() + n : '&nbsp;'}</i></button>`;
        }).join('')}</div>
        ${button('week', '›', 'vd-round', 'data-n="7" aria-label="Week after"')}
      </div>
      <section class="vd-route" aria-label="Route for ${P.sayDay(day)}">
        <div class="vd-route-top"><div><p>${isToday ? 'Today, ' : ''}${P.sayDay(day, { weekday: 'long', month: 'long', day: 'numeric' })}</p><h2>${esc(headline)}</h2><p>${esc(sub)}</p></div>
          <div class="vd-route-side">${isToday ? '' : button('day', 'Back to today', 'is-light', `data-day="${today()}"`)}${routes.length ? `<span class="vd-acts">${routes.map((l, i) => `<a class="vd-btn is-main" href="${esc(l)}" target="_blank" rel="noopener noreferrer">Drive ${routes.length > 1 ? `part ${i + 1}` : 'the route'}</a>`).join('')}</span>` : ''}${worth ? `<span>About <b>${P.dollars(worth, { whole: true })}</b> in ${W.visits}</span>` : ''}</div></div>
        ${live.length ? `<div class="vd-road" tabindex="0" role="group" aria-label="Stops along the road">${live.map((r, i) => {
          const d = P.clientOf(book, r.clientId);
          return `<button type="button" class="vd-stop is-${r.status}" data-do="jump" data-id="${r.id}" style="--roof:${['#c92f1e', '#1b6fb8', '#7a4b9a', '#0f8a6a'][i % 4]};--wall:${['#fff7dc', '#ffe9e2', '#eaf6ff'][i % 3]}" aria-label="${esc(d.name)}, ${P.sayTime(r.time)}, ${r.status === 'done' ? 'done' : 'booked'}">
            <span class="vd-house">${HOUSE}${r.status === 'done' ? `<em>${mark()}</em>` : ''}</span>${i === van ? `<span class="vd-van">${VAN}</span>` : '<span class="vd-van"></span>'}
            <b>${esc(d.name)}</b></button>`;
        }).join('')}</div>` : `<div class="vd-parked">${VAN}</div>`}
      </section>
      ${paneSwitch([['stops', `Stops <b>${live.length}</b>`], ['needs', `Needs a hand <b>${todo.length}</b>`]])}
      <div class="vd-panes is-today">
        ${pane('stops', 'Stops', list.length ? [...list].sort((x, y) => ORDER[x.status] - ORDER[y.status]).map(stopCard).join('') : `<div class="vd-blank">${mark()}<p>The road is clear ${isToday ? 'today' : 'on ' + P.sayDay(day)}.</p></div>`, button('book', `+ Book a ${W.visit}`, 'is-main'))}
        ${pane('needs', 'Needs a hand', todo.length ? `<ul class="vd-todo">${todo.map(todoRow).join('')}</ul>` : `<div class="vd-blank">${mark()}<p>${W.caughtUp}</p></div>`, todo.length ? `<span class="vd-count">${todo.length}</span>` : '')}
      </div>`;
  }
  function stopCard(r) {
    const d = P.clientOf(book, r.clientId), v = P.proofReport(d, r.date), id = `data-id="${r.id}"`, c = P.punchCard(book, d.id);
    const last = book.runs.filter(x => x.clientId === d.id && x.status === 'done' && x.note && x.date < r.date).sort((a, b) => b.date.localeCompare(a.date))[0];
    if (r.status === 'done') return `<article class="vd-card vd-ticket is-done" id="vd-run-${r.id}"><div class="vd-time"><b>${P.sayTime(r.time)}</b><span>✓ Done</span></div>
      <div class="vd-who">${face(d)}<div><h4>${esc(d.name)}</h4><p>${esc([r.minutes && r.minutes + ' min', r.effort].filter(Boolean).join(' · ') || `${W.Visit} finished`)}</p>${r.note ? `<p class="vd-quote">“${esc(r.note)}”</p>` : ''}</div></div>
      <div class="vd-acts">${textButton(d, P.messages.recap(d, business(), r, c.left), `Text the ${W.recap}`, 'is-main')}${button('finish', 'Edit', '', id)}${button('reopen', 'Not done yet', 'is-quiet', id)}</div></article>`;
    if (r.status === 'skipped') return `<article class="vd-card vd-ticket is-skipped" id="vd-run-${r.id}"><div class="vd-time"><b>${P.sayTime(r.time)}</b><span>Skipped</span></div>
      <div class="vd-who">${face(d)}<div><h4>${esc(d.name)}</h4><p>No ${W.visit} was used.</p></div></div><div class="vd-acts">${button('reopen', 'Put it back', '', id)}${button('unbook', 'Remove', 'is-quiet', id)}</div></article>`;
    return `<article class="vd-card vd-ticket" id="vd-run-${r.id}"><div class="vd-time"><b>${P.sayTime(r.time)}</b></div>
      <div class="vd-who">${face(d)}<div><h4><button type="button" class="vd-link" data-do="client" data-id="${d.id}">${esc(d.name)}</button></h4><p>${esc([d.kind, d.owner].filter(Boolean).join(' · '))}</p><p>${esc(d.address || d.area ? P.fullAddress(d) : 'No address yet')}</p></div></div>
      <div class="vd-line">${punches(d)}${proofChip(d, r.date)}</div>
      ${d.notes || last ? `<div class="vd-note">${d.notes ? `<p>${esc(d.notes)}</p>` : ''}${last ? `<p><b>${W.last}:</b> ${esc(last.note)}</p>` : ''}</div>` : ''}
      <div class="vd-acts">${v.canBoard ? button('finish', `Finish ${W.visit}`, 'is-main', id) : button('proofs', proof.add, 'is-main', `data-id="${d.id}"`)}
        ${textButton(d, P.messages.way(d, business()), 'On my way')}${d.address ? `<a class="vd-btn" href="${esc(P.mapLink(d))}" target="_blank" rel="noopener noreferrer">Directions</a>` : ''}${phoneLink(d) ? `<a class="vd-btn" href="tel:${esc(phoneLink(d))}">Call</a>` : ''}
        ${button('move', 'Change', 'is-quiet', id)}</div></article>`;
  }
  function todoRow(t) {
    const id = `data-id="${t.client.id}"`, d = t.client;
    const names = P.proofReport(d, today()).list.filter(v => v.state !== 'ok').map(v => v.name).join(' and ');
    const acts = { proof: () => textButton(d, P.messages.proof(d, business(), names), 'Ask') + button('proofs', 'Update', '', id), soon: () => textButton(d, P.messages.proof(d, business(), names), 'Ask') + button('proofs', 'Update', '', id),
      renew: () => textButton(d, P.messages.renew(d, business()), 'Ask') + button('sell', 'Sell a plan', '', id), owed: () => textButton(d, P.messages.owed(d, business(), t.amount), 'Remind') + button('collect', 'Got paid', '', id) }[t.kind]();
    return `<li class="is-${t.kind}">${face(d)}<p><b>${esc(d.name)}</b> ${esc(t.text)}</p><div>${acts}</div></li>`;
  }

  /* ---------- clients ---------- */
  const FILTERS = { all: ['Everyone', d => !d.past], ...(proof && { proof: [proof.filter, d => !d.past && P.proofReport(d, today()).list.some(v => v.state !== 'ok')] }),
    renew: ['Time to renew', d => !d.past && P.punchCard(book, d.id).left <= 1], owed: ['Owes money', d => P.owedBy(book, d.id) > 0], past: ['Past clients', d => d.past] };
  function matches() {
    const q = search.trim().toLowerCase();
    return book.clients.filter(FILTERS[clientFilter][1]).filter(d => !q || [d.name, d.kind, art.kindOf(d.kind)?.name, art.kindOf(d.kind)?.also.replaceAll('|', ' '), d.owner, d.phone, P.fullAddress(d)].join(' ').toLowerCase().includes(q)).sort((a, b) => a.name.localeCompare(b.name));
  }
  function clientList() {
    const found = matches();
    return found.length ? found.map(d => {
      const owed = P.owedBy(book, d.id), next = book.runs.filter(r => r.clientId === d.id && r.status === 'booked' && r.date >= today()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
      return `<button type="button" class="vd-card vd-client${d.id === chosen ? ' is-chosen' : ''}" data-do="client" data-id="${d.id}">${face(d)}<strong>${esc(d.name)}</strong><span class="vd-sub">${esc(d.kind || W.noKind)}${d.owner && d.owner !== d.name ? ' · ' + esc(d.owner) : ''}</span>${punches(d)}
        <span class="vd-line">${proofChip(d, today())}${owed ? `<span class="vd-tag is-soon">$ Owes ${P.dollars(owed)}</span>` : ''}</span><span class="vd-sub">${next ? `Next ${W.visit} ${next.date === today() ? 'today' : P.sayDay(next.date)}, ${P.sayTime(next.time)}` : `No ${W.visit} booked`}</span></button>`;
    }).join('') : `<div class="vd-blank">${mark()}<p>${book.clients.length ? `No ${W.clients} match that.` : W.empty}</p></div>`;
  }
  /** Kinds to suggest: the ones in use when searching, every one we can draw when adding a client. */
  const kindList = (id, own) => `<datalist id="${id}">${(own ? [...new Set(book.clients.map(d => d.kind).filter(Boolean))] : art.kinds.map(b => b.name)).sort().map(b => `<option value="${esc(b)}">`).join('')}</datalist>`;
  const clientsView = () => `<div class="vd-head"><h2>${W.group}</h2><div class="vd-acts">${button('paste', 'Paste from Excel')}${button('new-client', `+ New ${W.client}`, 'is-main')}</div></div>
      <div class="vd-tools"><input type="search" class="vd-input" id="vdSearch" placeholder="${W.Kind}, name or address" aria-label="Find by ${W.kind}, name, ${W.Owner.toLowerCase()} or address" list="vdKinds" autocomplete="off" value="${esc(search)}">${kindList('vdKinds', true)}
      ${Object.entries(FILTERS).map(([k, [label, test]]) => { const n = book.clients.filter(test).length; return k === 'past' && !n ? '' : `<button type="button" class="vd-chip" data-do="filter" data-id="${k}" aria-pressed="${k === clientFilter}">${label} <b>${n}</b></button>`; }).join('')}</div>
      <div class="vd-panes is-clients"><section class="vd-pane"><div class="vd-scroll" tabindex="0" role="region" aria-label="${W.Clients}"><div class="vd-list" id="vdList">${clientList()}</div></div></section>
      <section class="vd-pane vd-side"><div class="vd-scroll" tabindex="0" role="region" aria-label="${W.Client} details" id="vdDetail">${clientDetail()}</div></section></div>`;
  function clientDetail() {
    const d = P.clientOf(book, chosen);
    return d ? `<div class="vd-body"><h2>${esc(d.name)}</h2>${clientBody(d)}</div>` : `<div class="vd-blank">${mark()}<p>Type ${/^[aeiou]/.test(W.kind) ? 'an' : 'a'} ${W.kind} or pick a ${W.client}, and the account opens here.</p></div>`;
  }

  /* ---------- money ---------- */
  function moneyView() {
    const m = P.monthMoney(book, month), goal = book.settings.goal, share = m.cameIn / goal, months = Array.from({ length: 6 }, (_, i) => P.monthMoney(book, P.addMonths(month, i - 5)));
    const top = Math.max(1, ...months.flatMap(x => [x.cameIn, x.wentOut])), owed = P.waiting(book), ahead = P.stillToRun(book), all = P.activity(book, month), list = all.filter(a => a.type !== 'miles'), drives = all.filter(a => a.type === 'miles'), biggest = m.byCost[0]?.amount || 1;
    return `<div class="vd-head"><div class="vd-month">${button('month', '‹', 'vd-round', 'data-n="-1" aria-label="Month before"')}<h2>${P.sayMonth(month)}</h2>${button('month', '›', 'vd-round', 'data-n="1" aria-label="Month after"')}</div>
        <div class="vd-acts">${button('cost', '+ Cost', '')}${button('miles', '+ Miles', '')}${button('sell', '+ Sell a plan', 'is-main')}</div></div>
      ${paneSwitch([['summary', 'Summary'], ['charts', 'Charts'], ['payments', `Payments${owed.length ? ` <b>${owed.length}</b>` : ''}`]])}
      <div class="vd-panes is-money">
        ${pane('summary', 'How it’s going', `<section class="vd-card vd-goal"><div>${art.gauge(Math.max(0, Math.min(1, share)))}</div><div><p>You kept</p><strong class="vd-huge">${P.dollars(m.kept, { whole: true })}</strong>
          <p>${P.dollars(m.cameIn, { whole: true })} came in, ${P.dollars(m.wentOut, { whole: true })} went out. Before taxes.</p>
          <p class="vd-goal-line"><b>${share >= 1 ? W.full : ''}${Math.round(share * 100)}%</b> of the ${P.dollars(goal, { whole: true })} goal for money in</p></div></section>
        <section class="vd-card vd-facts"><div><b>${m.runs}</b><span>${W.visits} finished</span></div><div><b>${m.runs ? P.dollars(Math.round(m.wentOut / m.runs)) : '–'}</b><span>cost per ${W.visit}</span></div><div><b>${m.miles.toLocaleString('en-US')}</b><span>miles driven</span></div>
          <p>${ahead.runs ? `<b>${runs(ahead.runs)} ${ahead.runs === 1 ? 'is' : 'are'} already paid for</b> and still to do. That is ${P.dollars(ahead.value, { whole: true })} banked for work ahead.` : `No paid ${W.visits} are waiting to be done.`}</p></section>`)}
        ${pane('charts', 'Where it goes', `<section class="vd-card"><h3>Six months</h3><p class="vd-legend"><span><i class="is-in"></i>Came in</span><span><i class="is-out"></i>Went out</span></p>
          <div class="vd-chart"><span class="vd-top">${P.dollars(top, { whole: true })}</span>${months.map(x => `<button type="button" data-do="to-month" data-id="${x.month}" aria-current="${x.month === month}" aria-label="${P.sayMonth(x.month)}: ${P.dollars(x.cameIn, { whole: true })} came in, ${P.dollars(x.wentOut, { whole: true })} went out">
            <span class="vd-bars"><i class="is-in" style="height:${x.cameIn / top * 100}%"></i><i class="is-out" style="height:${x.wentOut / top * 100}%"></i></span><b>${P.sayMonth(x.month, 'short')}</b>
            <span class="vd-tip" aria-hidden="true"><b>${P.sayMonth(x.month)}</b>In ${P.dollars(x.cameIn, { whole: true })}<br>Out ${P.dollars(x.wentOut, { whole: true })}<br>Kept ${P.dollars(x.kept, { whole: true })}</span></button>`).join('')}</div>
          <details><summary>See the numbers</summary><table><thead><tr><th>Month</th><th>In</th><th>Out</th><th>Kept</th></tr></thead><tbody>${months.map(x => `<tr><td>${P.sayMonth(x.month)}</td><td>${P.dollars(x.cameIn)}</td><td>${P.dollars(x.wentOut)}</td><td>${P.dollars(x.kept)}</td></tr>`).join('')}</tbody></table></details></section>
        <section class="vd-card"><h3>Where it went</h3>${m.byCost.length ? `<ul class="vd-went">${m.byCost.map(c => `<li><span>${costOf(c.id).icon}</span><b>${costOf(c.id).name}</b><em>${P.dollars(c.amount)}</em><i><u style="width:${Math.max(2, c.amount / biggest * 100)}%"></u></i></li>`).join('')}</ul>` : '<p>No costs logged this month.</p>'}</section>
        <section class="vd-card"><h3>Where it came from</h3>${m.byPlan.length ? `<ul class="vd-went is-in">${m.byPlan.map(c => `<li><span>${mark()}</span><b>${planName(c.id)}</b><em>${P.dollars(c.amount)}</em><i><u style="width:${Math.max(2, c.amount / m.byPlan[0].amount * 100)}%"></u></i></li>`).join('')}</ul>` : '<p>No payments yet this month.</p>'}</section>`)}
        ${pane('payments', 'Payments and costs', `<section class="vd-card"><h3>Waiting to be paid ${owed.length ? `<span class="vd-count">${P.dollars(owed.reduce((n, p) => n + p.price, 0))}</span>` : ''}</h3>${owed.length ? `<ul class="vd-rows">${owed.map(p => { const d = P.clientOf(book, p.clientId); return `<li>${face(d)}<p><b>${esc(d.name)}</b><span>${planName(p.plan)}, sold ${P.sayDay(p.date, { month: 'short', day: 'numeric' })}</span></p><strong>${P.dollars(p.price)}</strong>${button('paid', 'Got paid', 'is-main', `data-id="${p.id}"`)}</li>`; }).join('')}</ul>` : '<p>Nobody owes you anything. Nice.</p>'}</section>
        <section class="vd-card"><h3>Everything in ${P.sayMonth(month)}</h3>${list.length ? `<ul class="vd-rows">${list.map(logRow).join('')}</ul>` : '<p>Nothing yet. Sell a plan or log a cost to get started.</p>'}${drives.length ? `<details><summary>Driving log: ${drives.length} ${drives.length === 1 ? 'day' : 'days'}, ${m.miles.toLocaleString('en-US')} miles</summary><ul class="vd-rows">${drives.map(logRow).join('')}</ul></details>` : ''}</section>`)}
      </div>`;
  }
  function logRow(a) {
    const when = P.sayDay(a.date, { month: 'short', day: 'numeric' }), id = `data-id="${a.id}"`;
    if (a.type === 'pack') { const d = P.clientOf(book, a.item.clientId); return `<li>${face(d)}<p><b>${esc(d.name)}, ${planName(a.item.plan)}</b><span>${when} · ${a.item.method}</span></p><strong class="is-plus">+${P.dollars(a.amount)}</strong>${button('edit-pack', 'Edit', 'is-quiet', id + ` aria-label="Edit ${esc(d.name)}’s payment"`)}</li>`; }
    if (a.type === 'cost') { const c = costOf(a.item.kind); return `<li><span class="vd-icon">${c.icon}</span><p><b>${esc(a.item.note || c.name)}</b><span>${when} · ${c.name}</span></p><strong>${P.dollars(a.amount)}</strong>${button('cost', 'Edit', 'is-quiet', id + ` aria-label="Edit ${esc(a.item.note || c.name)}"`)}</li>`; }
    return `<li><span class="vd-icon">🛣️</span><p><b>${a.item.miles} miles</b><span>${when}</span></p><strong></strong>${button('miles', 'Edit', 'is-quiet', id + ` aria-label="Edit ${a.item.miles} miles"`)}</li>`;
  }

  /* ---------- set up ---------- */
  function setupView() {
    const s = book.settings, files = [['money', 'Money', 'Payments and costs, ready for an accountant'], ['clients', W.Clients, `Phones, addresses and ${W.visits} left`], ['runs', W.Visits, `Every ${W.visit} with its ${W.recap}`], ['miles', 'Miles', 'Your driving log']];
    return `${paneSwitch([['prices', 'Goal and prices'], ['records', 'Your records']])}<div class="vd-panes is-setup">
      ${pane('prices', 'Goal and prices', `<form class="vd-card vd-form" data-form="settings">${field('Money in, goal each month', `<input class="vd-input" name="goal" inputmode="decimal" required value="${s.goal / 100}">`, '$')}
        ${field('Business name, used in your texts', `<input class="vd-input" name="business" maxlength="40" required autocomplete="off" value="${esc(s.business)}">`)}
        ${field('Where your day starts (address)', `<input class="vd-input" name="home" maxlength="200" autocomplete="off" value="${esc(s.home)}">`)}
        ${field('Minutes to keep between homes', `<input class="vd-input" name="slot" type="number" min="10" max="240" required value="${s.slot}">`)}
        <div class="vd-two">${P.PLANS.map(p => field(p.name, `<input class="vd-input" name="${p.id}" inputmode="decimal" required value="${s.prices[p.id] / 100}">`, '$')).join('')}</div>
        <p class="vd-hint">New prices apply to plans you sell from now on.</p><p class="vd-error" role="alert"></p><button class="vd-btn is-main">Save</button></form>`)}
      ${pane('records', 'Your records', `<section class="vd-card"><h3>Excel workbook</h3><p>Every ${W.client}, address, ${W.visit} and dollar, with live formulas: look up a ${W.client} to get the house number and map, plan a route stop by stop, and see totals by month and by city.</p><div class="vd-acts">${button('excel', 'Download for Excel', 'is-main')}</div>
        <details><summary>Plain lists (CSV)</summary><ul class="vd-rows">${files.map(([k, n, about]) => `<li><p><b>${n}</b><span>${about}</span></p>${button('csv', 'Download', '', `data-id="${k}" aria-label="Download ${n.toLowerCase()}"`)}</li>`).join('')}</ul></details></section>
      <section class="vd-card"><h3>Save to a file on this computer</h3>${keeper.supported ? { off: `<p>Pick a file once, and every change is written to it from then on.</p><div class="vd-acts">${button('file-new', 'Create my records file', 'is-main')}${button('file-open', 'Use a file I have')}</div>`,
          ask: `<p><b>${esc(keeper.name)}</b> is waiting. The browser asks for your OK each time it restarts.</p><div class="vd-acts">${button('file-resume', 'Keep saving to it', 'is-main')}${button('file-stop', 'Stop using it', 'is-quiet')}</div>`,
          on: `<p>✓ Saving to <b>${esc(keeper.name)}</b> after every change.</p><div class="vd-acts">${button('file-stop', 'Stop using it', 'is-quiet')}</div>`,
          error: `<p><b>${esc(keeper.name)}</b> could not be written. Was it moved or renamed? Your records are still safe in the app.</p><div class="vd-acts">${button('file-resume', 'Try again', 'is-main')}${button('file-stop', 'Stop using it', 'is-quiet')}</div>` }[keeper.state] : '<p>Chrome and Edge on a computer can do this. Here, use the backup below.</p>'}</section>
      <section class="vd-card"><h3>Backup</h3><p>Records stay on this device and are never uploaded, so clearing the browser erases them. Download a backup every week, and use it to move to another phone or computer.</p>
        <p><b>Last backup:</b> ${book.backedUp ? P.sayDay(book.backedUp) : 'never'}</p><div class="vd-acts">${button('backup', 'Download backup')}<label class="vd-btn">Open a backup<input type="file" accept=".json,application/json" id="vdOpen" class="vd-file"></label></div></section>
      <section class="vd-card"><h3>Start over</h3><p>${book.sample ? `You are looking at pretend ${W.clients}. Clear them out when you are ready for your own.` : `Erase every ${W.client}, ${W.visit} and dollar here and start from nothing.`}</p><div class="vd-acts">${button('fresh', book.sample ? `Start with my own ${W.clients}` : 'Erase everything', book.sample ? 'is-main' : '')}${book.sample || book.clients.length ? '' : button('sample', `Show me the pretend ${W.clients}`)}</div></section>`)}</div>`;
  }

  /* ---------- forms ---------- */
  const field = (label, input, lead = '') => `<label class="vd-field"><span>${label}</span>${lead ? `<span class="vd-lead"><i>${lead}</i>${input}</span>` : input}</label>`;
  const options = (list, chosen) => list.map(([v, l]) => `<option value="${esc(v)}"${v === chosen ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const radios = (name, list, chosen, cls = '') => `<div class="vd-tiles ${cls}">${list.map(([v, l]) => `<label><input type="radio" name="${name}" value="${esc(v)}" required${v === chosen ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
  const clientPicker = chosen => field(W.Client, `<select class="vd-input" name="clientId" required>${chosen ? '' : '<option value="">Pick a ${W.client}</option>'}${options(book.clients.filter(d => !d.past || d.id === chosen).sort((a, b) => a.name.localeCompare(b.name)).map(d => [d.id, d.owner && d.owner !== d.name ? `${d.name} (${d.owner})` : d.name]), chosen)}</select>`);
  const dateField = (name, label, value, required = true) => field(label, `<input class="vd-input" type="date" name="${name}" value="${value}"${required ? ' required' : ''}>`);

  /** Open a sheet. submit(values) returns an error to show, or nothing when it worked. */
  function sheet(title, body, { submit, label = 'Save', extra = '', ready } = {}) {
    const box = $('.vd-sheet');
    box.innerHTML = `<form class="vd-form" novalidate><div class="vd-head"><h2 id="vdSheetTitle">${title}</h2><button type="button" class="vd-btn vd-round" data-do="close" aria-label="Close">✕</button></div>
      <div class="vd-body">${body}</div><p class="vd-error" role="alert"></p>${submit ? `<div class="vd-foot">${extra}<button class="vd-btn is-main">${label}</button></div>` : ''}</form>`;
    const form = box.firstElementChild;
    form.onsubmit = e => {
      e.preventDefault();
      if (!submit) return;
      const bad = [...form.elements].find(el => el.willValidate && !el.validity.valid);
      const problem = bad ? (bad.type === 'radio' ? 'Pick one of the choices.' : `Check “${bad.closest('label')?.querySelector('span')?.textContent ?? 'this'}”.`) : submit(Object.fromEntries(new FormData(form)));
      if (problem) { form.querySelector('.vd-error').textContent = problem; bad?.focus(); }
      else box.close();
    };
    if (!box.open) box.showModal();
    box.scrollTop = 0;
    ready?.(form);
  }
  const needClients = () => book.clients.some(d => !d.past) || (clientForm(), toast(`Add a ${W.client} first.`), false);

  function clientForm(client) {
    const d = client || { name: '', kind: '', owner: '', phone: '', address: '', area: '', state: profile.state, zip: '', notes: '', coat: '', proofs: {} };
    sheet(client ? `Edit ${esc(d.name)}` : `New ${W.client}`, `<div class="vd-hero"><div id="vdPreview">${face(d)}</div><div class="vd-grow">${field(W.name, `<input class="vd-input" name="name" required maxlength="40" value="${esc(d.name)}" autocomplete="off">`)}${field(W.Kind, `<input class="vd-input" name="kind" maxlength="60" value="${esc(d.kind)}" list="vdAllKinds" autocomplete="off" placeholder="Start typing">`)}${kindList('vdAllKinds')}</div></div>
      <fieldset><legend>${W.color}</legend>${radios('coat', [['', W.colorAuto], ...profile.colors.map(([c, name]) => [c, `<i style="background:${c}"></i><span class="vd-sr">${name}</span>`])], d.coat, 'is-dots')}</fieldset>
      <div class="vd-two">${field(W.Owner, `<input class="vd-input" name="owner" maxlength="60" value="${esc(d.owner)}" list="vdOwners" autocomplete="off">`)}${field('Phone', `<input class="vd-input" name="phone" type="tel" maxlength="30" value="${esc(d.phone)}" autocomplete="off">`)}</div><datalist id="vdOwners">${[...new Set(book.clients.map(x => x.owner).filter(Boolean))].map(o => `<option value="${esc(o)}">`).join('')}</datalist>
      ${field('House number and street', `<input class="vd-input" name="address" maxlength="200" value="${esc(d.address)}" autocomplete="off" placeholder="104 Sample Lane">`)}<p class="vd-hint">Paste a whole address here and it fills in the rest.</p>
      <div class="vd-three">${field('City', `<input class="vd-input" name="area" maxlength="60" value="${esc(d.area)}" list="vdAreas" autocomplete="off">`)}${field('State', `<input class="vd-input" name="state" maxlength="20" value="${esc(d.state)}" autocomplete="off">`)}${field('ZIP', `<input class="vd-input" name="zip" maxlength="12" inputmode="numeric" value="${esc(d.zip)}" autocomplete="off">`)}</div><datalist id="vdAreas">${P.AREAS.map(a => `<option value="${a}">`).join('')}</datalist>
      ${proof ? `<fieldset><legend>${proof.legend}</legend><div class="vd-three">${P.PROOFS.map(([k, n]) => dateField(k, n, d.proofs[k] || '', false)).join('')}</div><p class="vd-hint">${proof.hint}</p></fieldset>` : ''}
      ${field(W.notes, `<textarea class="vd-input" name="notes" rows="2" maxlength="600">${esc(d.notes)}</textarea>`)}`, {
      label: client ? 'Save' : `Add to ${W.join}`,
      ready(form) {
        form.elements.owner.addEventListener('change', () => {
          const match = book.clients.find(x => x.owner && x.owner.toLowerCase() === form.elements.owner.value.trim().toLowerCase());
          if (match) for (const k of ['phone', 'address', 'area', 'zip']) form.elements[k].value ||= match[k];
        });
        form.elements.address.addEventListener('change', e => {
          const a = P.splitAddress(e.target.value);
          if (a.area) for (const k of ['address', 'area', 'state', 'zip']) if (a[k]) form.elements[k].value = a[k];
        });
        form.addEventListener('input', e => { if (['kind', 'coat'].includes(e.target.name)) form.querySelector('#vdPreview').innerHTML = face({ kind: form.elements.kind.value, coat: form.elements.coat.value }); });
      },
      submit(v) {
        if (!v.name.trim()) return `Every ${W.client} needs a name.`;
        const made = { name: v.name.trim(), kind: v.kind.trim(), owner: v.owner.trim(), phone: v.phone.trim(), address: v.address.trim(), area: v.area.trim(), state: v.state.trim(), zip: v.zip.trim(), notes: v.notes.trim(), coat: v.coat, proofs: Object.fromEntries(P.PROOFS.map(([k]) => [k, v[k]])) };
        change(client ? `${made.name} is up to date.` : `Welcome to ${W.join}, ${made.name}!`, b => {
          if (client) Object.assign(P.clientOf(b, client.id), made); else b.clients.push({ id: P.newId(), past: false, ...made });
        });
      }
    });
  }
  function pasteForm() {
    let read = { clients: [] };
    sheet('Paste from Excel', `<p>In Excel, Numbers or Google Sheets, select your client list with its headings, copy it, and paste it here.</p>
      ${field('Your list', '<textarea class="vd-input" name="list" rows="7" required spellcheck="false"></textarea>')}<p class="vd-hint">Headings it knows: ${[W.Client, W.Kind, 'Owner or Parent', 'Phone', 'Address', 'City', 'State', 'ZIP', 'Notes', ...P.PROOFS.map(x => x[1])].join(', ')}. A whole address in one column is fine.</p><div class="vd-heads-up" role="status"></div>`, {
      label: `Add these ${W.clients}`,
      ready(form) { form.elements.list.addEventListener('input', e => {
        read = P.readList(e.target.value, book);
        const n = read.clients.length, notes = [n ? `${people(n)} ready: ${read.clients.slice(0, 5).map(d => d.name + (d.address ? `, ${P.fullAddress(d)}` : '')).join('; ')}${n > 5 ? '…' : ''}` : `No new ${W.clients} found in that yet.`, read.repeats && `${read.repeats} already on your list, so left alone.`, read.skipped && `${read.skipped} without a name, so left out.`];
        form.querySelector('.vd-heads-up').innerHTML = notes.filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('');
      }); },
      submit() { if (!read.clients.length) return `There are no new ${W.clients} in that list.`; change(`${people(read.clients.length)} added.`, b => { b.clients.push(...read.clients); }); }
    });
  }

  /* ---------- on the owner's own devices ---------- */
  const isFile = location.protocol === 'file:', installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let installer = null;
  function appSheet() {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), mac = /Mac/.test(navigator.userAgent) && !apple, safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
    const how = apple ? 'In Safari, tap the Share button, then <b>Add to Home Screen</b>.' : /Android/.test(navigator.userAgent) ? 'In Chrome, open the ⋮ menu and tap <b>Add to Home screen</b> or <b>Install app</b>.'
      : mac && safari ? 'In the menu bar choose <b>File</b>, then <b>Add to Dock</b>.' : 'In Chrome or Edge, press the install icon at the right end of the address bar.';
    sheet(`Put ${esc(profile.name)} on your device`, `<p>It opens like any other app, works with no internet, and keeps your records on the device.</p>
      <div class="vd-card"><h3>Phone, tablet or computer</h3>${standalone ? (installer ? button('install', 'Install the app', 'is-main') : `<p>${how}</p>`) : `<p>Open the app’s own page, then install it from there. The records you have here come along.</p><a class="vd-btn is-main" href="${esc(home)}">Open the app page</a>`}</div>
      <div class="vd-card"><h3>One file for a Mac or PC</h3><p>Save it anywhere and double-click to open. Phones can’t run it this way, so install there instead.</p><div class="vd-acts">${button('get-file', 'Download the app')}${!book.sample && book.clients.length ? button('get-file', 'Download it with my records', '', 'data-id="mine"') : ''}</div></div>
      <p class="vd-hint">Each device keeps its own records. To move them, use a backup, or keep the records file in a folder both computers share.</p>`);
  }
  async function getFile(mine) {
    try {
      const answer = await fetch(home + 'index.html');
      if (!answer.ok) throw new Error();
      const seed = mine ? JSON.stringify(book).replaceAll('<', '\\u003c') : 'null', page = await answer.text();
      const made = page.replace(/(<script[^>]*vdSeed[^>]*>)[^<]*/, (all, tag) => tag + seed);
      if (made === page && mine) throw new Error();
      download(`${profile.name}.html`, made, 'text/html');
      toast(`Downloaded. Double-click “${profile.name}.html” to open it.`);
    } catch { toast('The app could not be downloaded. Check your connection and try again.'); }
  }
  const keeper = createFileKeeper({ id: profile.id, name: profile.name, onChange: () => { if (drawn) render(); } });
  /** Records file and browser disagree: the newer one wins, but only after asking. */
  async function useFile(found) {
    let theirs = null;
    if (found) { try { theirs = P.readBook(JSON.parse(found)); } catch { keeper.forget(); toast(`That file is not a ${profile.name} records file, so it was left alone.`); return; } }
    if (theirs && (book.sample || theirs.savedAt > book.savedAt)) {
      sheet('Use the records in this file?', `<p>The file has ${people(theirs.clients.length)} and ${runs(theirs.runs.length)}${theirs.savedAt ? `, saved ${new Date(theirs.savedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}. ${book.sample ? 'The pretend ones here will go away.' : 'That is newer than what is on this device, which will be replaced.'}</p>`, { label: 'Use the file',
        submit() { blocked = false; keeper.ready(); change('Records opened from your file.', b => Object.assign(b, theirs)); } });
    } else { keeper.ready(); save(); render(); toast('Every change now saves to your file too.'); }
  }
  function proofForm(client) {
    sheet(`${esc(client.name)}’s ${proof.Title.toLowerCase()}`, `<p>${esc(proof.rule(client))}</p>${P.PROOFS.map(([k, n]) => dateField(k, `${n}, good until`, client.proofs[k], false)).join('')}`,
      { submit(v) { change(`${client.name}’s ${proof.Title.toLowerCase()} are updated.`, b => { for (const [k] of P.PROOFS) P.clientOf(b, client.id).proofs[k] = v[k]; }); } });
  }
  function bookForm({ clientId = '', run } = {}) {
    if (!needClients()) return;
    const last = P.runsOn(book, day).at(-1);
    let suggested = '09:00';
    if (last) { const [h, m] = last.time.split(':').map(Number), t = Math.min(h * 60 + m + 60, 1080); suggested = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; }
    sheet(run ? `Change this ${W.visit}` : `Book a ${W.visit}`, `${clientPicker(run?.clientId || clientId)}<div class="vd-two">${dateField('date', 'Day', run?.date || (day < today() ? today() : day))}${field('Time', `<input class="vd-input" type="time" name="time" required value="${run?.time || suggested}">`)}</div>
      ${run ? '' : field('Repeat', `<select class="vd-input" name="repeat">${options([['1', 'Just this once'], ['4', 'Every week, 4 times'], ['8', 'Every week, 8 times'], ['12', 'Every week, 12 times']], '1')}</select>`)}<div class="vd-heads-up" role="status"></div>`, {
      label: run ? 'Save' : 'Book it', extra: run ? button('unbook', 'Remove', 'is-quiet', `data-id="${run.id}"`) + button('skip', 'Skip this one', '', `data-id="${run.id}"`) : '',
      ready(form) {
        const check = () => {
          const v = Object.fromEntries(new FormData(form)), client = P.clientOf(book, v.clientId), notes = [];
          if (client && v.date && v.time) {
            const days = Array.from({ length: Number(v.repeat || 1) }, (_, i) => P.addDays(v.date, i * 7));
            for (const d of days) for (const c of P.clashes(book, { date: d, time: v.time, clientId: client.id, id: run?.id })) notes.push(`${P.sayDay(d)}: ${P.clientOf(book, c.clientId).name} is at ${P.sayTime(c.time)}. ${W.tight}`);
            const vax = P.proofReport(client, days.at(-1)).blocked;
            if (vax.length) notes.push(`${client.name} needs current ${vax.map(x => x.name).join(' and ')} proof by ${P.sayDay(days.at(-1))}.`);
            const c = P.punchCard(book, client.id), short = c.booked + (run ? 0 : days.length) - Math.max(0, c.left);
            if (short > 0) notes.push(`${short} of ${client.name}’s booked ${W.visits} ${short === 1 ? 'is' : 'are'} not covered by a plan yet.`);
          }
          form.querySelector('.vd-heads-up').innerHTML = notes.slice(0, 4).map(n => `<p>${esc(n)}</p>`).join('');
        };
        form.addEventListener('input', check);
        check();
      },
      submit(v) {
        const name = P.clientOf(book, v.clientId).name;
        day = v.date;
        view = 'today';
        change(run ? `${W.Visit} changed.` : `${name} is booked${v.repeat > 1 ? ` for ${v.repeat} weeks` : ` for ${P.sayDay(v.date)}`}.`, b => {
          if (run) Object.assign(b.runs.find(r => r.id === run.id), { clientId: v.clientId, date: v.date, time: v.time });
          else for (let i = 0; i < Number(v.repeat); i++) b.runs.push({ id: P.newId() + i, clientId: v.clientId, date: P.addDays(v.date, i * 7), time: v.time, status: 'booked', minutes: 0, effort: '', note: '' });
        });
      }
    });
  }
  function finishForm(run) {
    const client = P.clientOf(book, run.clientId), usual = book.runs.filter(r => r.clientId === client.id && r.minutes).sort((a, b) => a.date.localeCompare(b.date)).at(-1)?.minutes || profile.minutes;
    sheet(`${esc(client.name)}’s ${W.recap}`, `<div class="vd-hero">${face(client)}</div>${field(W.minutes, `<input class="vd-input" type="number" name="minutes" min="0" max="240" inputmode="numeric" value="${run.minutes || usual}" required>`)}
      <fieldset><legend>${W.how}</legend>${radios('effort', P.EFFORTS.map(e => [e, e]), run.effort || P.EFFORTS[1])}</fieldset>${field(W.note, `<textarea class="vd-input" name="note" rows="3" maxlength="400" placeholder="${W.notePlace}">${esc(run.note)}</textarea>`)}`, {
      label: `Finish ${W.visit}`,
      submit(v) { change(W.finished(client.name), b => Object.assign(b.runs.find(r => r.id === run.id), { status: 'done', minutes: Number(v.minutes), effort: v.effort, note: v.note.trim() })); }
    });
  }
  function sellForm({ clientId = '', pack } = {}) {
    if (!needClients()) return;
    const newcomer = clientId && !P.packsOf(book, clientId).length, start = pack?.plan || (newcomer ? profile.starter : (clientId && P.packsOf(book, clientId).filter(p => p.plan !== profile.starter).at(-1)?.plan) || profile.usual);
    sheet(pack ? 'Edit this sale' : 'Sell a plan', `${clientPicker(pack?.clientId || clientId)}<fieldset><legend>Plan</legend>${radios('plan', P.PLANS.map(p => [p.id, `<b>${p.short}</b><em>${P.dollars(book.settings.prices[p.id])}</em><small>${P.dollars(Math.round(book.settings.prices[p.id] / p.runs))} a ${W.visit}</small>`]), start, 'is-plans')}</fieldset>
      <div class="vd-two">${field('Price', `<input class="vd-input" name="price" inputmode="decimal" required value="${(pack ? pack.price : book.settings.prices[start]) / 100}">`, '$')}${dateField('date', 'Sold on', pack?.date || today())}</div>
      <fieldset><legend>Paid?</legend>${radios('paidNow', [['yes', 'Paid'], ['no', 'Not yet']], pack && !pack.paid ? 'no' : 'yes')}</fieldset><div class="vd-two" data-paid>${dateField('paid', 'Paid on', pack?.paid || today())}${field('How', `<select class="vd-input" name="method">${options(P.METHODS.map(m => [m, m]), pack?.method || 'Card')}</select>`)}</div>`, {
      label: pack ? 'Save' : 'Sell it', extra: pack ? button('drop-pack', 'Delete', 'is-quiet', `data-id="${pack.id}"`) : '',
      ready(form) {
        form.addEventListener('change', e => {
          if (e.target.name === 'plan') form.elements.price.value = book.settings.prices[e.target.value] / 100;
          form.querySelector('[data-paid]').hidden = form.elements.paidNow.value === 'no';
        });
        form.querySelector('[data-paid]').hidden = form.elements.paidNow.value === 'no';
      },
      submit(v) {
        const price = P.toCents(v.price), plan = P.PLANS.find(p => p.id === v.plan);
        if (price === null) return 'Write the price like 200 or 47.50.';
        const made = { clientId: v.clientId, plan: v.plan, runs: pack?.plan === v.plan ? pack.runs : plan.runs, price, date: v.date, paid: v.paidNow === 'yes' ? v.paid : '', method: v.method };
        change(pack ? 'Sale updated.' : `${P.clientOf(book, v.clientId).name} has ${plan.runs} more ${plan.runs === 1 ? W.visit : W.visits} to look forward to.`, b => {
          if (pack) Object.assign(b.packs.find(p => p.id === pack.id), made); else b.packs.push({ id: P.newId(), ...made });
        });
      }
    });
  }
  function paidForm(packs) {
    const total = packs.reduce((n, p) => n + p.price, 0), client = P.clientOf(book, packs[0].clientId);
    sheet(`${P.dollars(total)} from ${esc(client.owner || client.name)}`, `<fieldset><legend>How did they pay?</legend>${radios('method', P.METHODS.map(m => [m, m]), packs[0].method)}</fieldset>${dateField('paid', 'Paid on', today())}`, {
      label: 'Got paid', submit(v) { change(`${P.dollars(total)} ${W.paid}`, b => { for (const p of packs) Object.assign(b.packs.find(x => x.id === p.id), { paid: v.paid, method: v.method }); }); } });
  }
  const defaultDate = () => month === today().slice(0, 7) || view !== 'money' ? today() : month + '-01';
  function costForm(cost) {
    sheet(cost ? 'Edit cost' : 'Log a cost', `<fieldset><legend>What was it for?</legend>${radios('kind', P.COSTS.map(c => [c.id, `<b aria-hidden="true">${c.icon}</b>${c.name}`]), cost?.kind || '', 'is-costs')}</fieldset>
      <div class="vd-two">${field('How much', `<input class="vd-input" name="amount" inputmode="decimal" required placeholder="52.40" value="${cost ? cost.amount / 100 : ''}">`, '$')}${dateField('date', 'When', cost?.date || defaultDate())}</div>${field('Note (optional)', `<input class="vd-input" name="note" maxlength="140" value="${esc(cost?.note)}">`)}`, {
      extra: cost ? button('drop-cost', 'Delete', 'is-quiet', `data-id="${cost.id}"`) : '',
      submit(v) {
        const amount = P.toCents(v.amount);
        if (!amount) return 'Write the amount like 52.40.';
        const made = { kind: v.kind, amount, date: v.date, note: v.note.trim() };
        change(`${P.dollars(amount)} logged under ${costOf(v.kind).name}.`, b => { if (cost) Object.assign(b.costs.find(c => c.id === cost.id), made); else b.costs.push({ id: P.newId(), ...made }); });
      }
    });
  }
  function milesForm(row) {
    sheet(row ? 'Edit miles' : 'Log miles', `<div class="vd-two">${field('Miles driven', `<input class="vd-input" type="number" name="miles" min="0.1" max="2000" step="0.1" inputmode="decimal" required value="${row?.miles ?? ''}">`)}${dateField('date', 'Day', row?.date || defaultDate())}</div><p class="vd-hint">A simple log to hand to whoever does your taxes.</p>`, {
      extra: row ? button('drop-miles', 'Delete', 'is-quiet', `data-id="${row.id}"`) : '',
      submit(v) { change(`${v.miles} miles logged.`, b => { const made = { miles: Number(v.miles), date: v.date }; if (row) Object.assign(b.miles.find(m => m.id === row.id), made); else b.miles.push({ id: P.newId(), ...made }); }); }
    });
  }
  const clientSheet = d => sheet(esc(d.name), clientBody(d));
  function clientBody(d) {
    const id = `data-id="${d.id}"`, owed = P.owedBy(book, d.id), all = book.runs.filter(r => r.clientId === d.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const coming = all.filter(r => r.status === 'booked' && r.date >= today()).reverse(), past = all.filter(r => r.status === 'done');
    return `<div class="vd-hero">${face(d)}<div><p>${esc(d.kind || W.noKind)}</p>${punches(d)}${proofChip(d, today())}</div></div>
      <div class="vd-acts">${button('book', `Book a ${W.visit}`, 'is-main', id)}${button('sell', 'Sell a plan', '', id)}${phoneLink(d) ? `<a class="vd-btn" href="sms:${esc(phoneLink(d))}">Text</a><a class="vd-btn" href="tel:${esc(phoneLink(d))}">Call</a>` : ''}${d.address ? `<a class="vd-btn" href="${esc(P.mapLink(d))}" target="_blank" rel="noopener noreferrer">Directions</a>` : ''}</div>
      <dl class="vd-account">${[[W.Owner, d.owner], ['Phone', d.phone], ['House number', P.houseNumber(d.address)], ['Street', d.address.replace(P.houseNumber(d.address), '').trim()], ['City', d.area], ['State', d.state], ['ZIP', d.zip], ['Balance', owed ? `Owes ${P.dollars(owed)}` : 'Paid up']].map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '–')}</dd></div>`).join('')}</dl>
      ${owed ? `<div class="vd-heads-up"><p>${P.dollars(owed)} still to collect. ${button('collect', 'Got paid', '', id)}</p></div>` : ''}${d.notes ? `<p class="vd-note">${esc(d.notes)}</p>` : ''}
      ${proof ? `<h3>${proof.Title}</h3><ul class="vd-vax">${P.proofReport(d, today()).list.map(v => `<li class="is-${v.state}"><b>${v.name}</b><span>${{ missing: '✕ No proof yet', expired: '✕ Ended ', soon: '! Until ', ok: '✓ Until ' }[v.state]}${v.expires ? P.sayDay(v.expires, { month: 'short', day: 'numeric', year: 'numeric' }) : ''}</span></li>`).join('')}</ul>${button('proofs', proof.update, '', id)}` : ''}
      <h3>Coming up</h3>${coming.length ? `<ul class="vd-plain">${coming.slice(0, 6).map(r => `<li>${P.sayDay(r.date)}, ${P.sayTime(r.time)}</li>`).join('')}</ul>` : '<p>Nothing booked.</p>'}
      <h3>${runs(past.length)} so far</h3>${past.length ? `<ul class="vd-plain">${past.slice(0, 8).map(r => `<li><b>${P.sayDay(r.date, { month: 'short', day: 'numeric' })}</b> ${esc([r.minutes && r.minutes + ' min', r.effort, r.note].filter(Boolean).join(' · '))}</li>`).join('')}</ul>` : `<p>${W.firstOne}</p>`}
      <div class="vd-acts">${button('edit-client', 'Edit details', '', id)}${button('past', d.past ? 'Bring back' : 'Move to past clients', 'is-quiet', id)}</div>`;
  }

  /* ---------- draw ---------- */
  const TABS = [['today', 'Today'], ['clients', W.Clients], ['money', 'Money'], ['setup', 'Set up']];
  function render() {
    const at = document.activeElement, key = root.contains(at) && at.dataset.do ? `[data-do="${at.dataset.do}"]${at.dataset.id ? `[data-id="${at.dataset.id}"]` : ''}${at.dataset.day ? `[data-day="${at.dataset.day}"]` : ''}${at.dataset.n ? `[data-n="${at.dataset.n}"]` : ''}` : '';
    const stale = keeper.state !== 'on' && !book.sample && book.clients.length && (!book.backedUp || P.daysBetween(book.backedUp, today()) >= 7);
    $('.vd-tabs').innerHTML = TABS.map(([id, label]) => `<button type="button" data-do="view" data-id="${id}" aria-pressed="${id === view}">${label}</button>`).join('');
    $('.vd-banner').innerHTML = blocked ? `<p><b>Your saved records could not be read.</b> They have not been touched. These are pretend ${W.clients}, and changes will not be saved. Open your latest backup in Set up.</p>`
      : keeper.state === 'ask' ? `<p><b>Your records file is waiting.</b></p>${button('file-resume', 'Keep saving to it')}`
      : book.sample ? `<p><b>Pretend ${W.clients}</b></p>${button('fresh', 'Use my own')}`
      : stale ? `<p><b>Time for a backup.</b></p>${button('backup', 'Back up')}` : '';
    $('.vd-banner').hidden = !$('.vd-banner').innerHTML;
    const spots = new Map([...root.querySelectorAll('.vd-scroll')].map(x => [x.getAttribute('aria-labelledby') || x.getAttribute('aria-label'), x.scrollTop])), same = drawn === view + day + month;
    drawn = view + day + month;
    $('.vd-view').dataset.view = view;
    $('.vd-view').innerHTML = { today: todayView, clients: clientsView, money: moneyView, setup: setupView }[view]();
    if (same) for (const x of root.querySelectorAll('.vd-scroll')) x.scrollTop = spots.get(x.getAttribute('aria-labelledby') || x.getAttribute('aria-label')) || 0;
    const road = $('.vd-road'), next = road?.querySelector('.is-booked');
    if (next) road.scrollLeft = next.offsetLeft - road.clientWidth / 2 + next.offsetWidth / 2;
    fit();
    if (key && document.activeElement === document.body) root.querySelector(key)?.focus({ preventScroll: true });
  }
  function download(name, body, type) {
    const url = URL.createObjectURL(new Blob([body], { type })), a = Object.assign(document.createElement('a'), { href: url, download: name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const find = (list, id) => book[list].find(x => x.id === id);
  const drop = (list, id, message) => { $('.vd-sheet').close(); change(message, b => { b[list] = b[list].filter(x => x.id !== id); }); };
  function confirmFresh() {
    sheet(book.sample ? `Ready for your own ${W.clients}?` : 'Erase everything?', book.sample ? `<p>This clears the pretend ${W.clients}, ${W.visits} and money. Anything you added yourself stays, and so do your prices and goal.</p>`
      : `<p>This erases every ${W.client}, ${W.visit} and dollar saved in this browser. Download a backup first if you might want it back.</p>`, {
      label: book.sample ? 'Clear them out' : 'Erase everything', extra: book.sample ? '' : button('backup', 'Download backup'),
      submit() { const mine = book.sample; view = 'clients'; change(`Fresh start. Add your own ${W.clients}.`, b => Object.assign(b, P.freshBook(b, mine))); }
    });
  }

  const acts = {
    view: t => { view = t.dataset.id; if (view === 'today') day = today(); if (view === 'money') month = today().slice(0, 7); render(); },
    day: t => { day = t.dataset.day; render(); }, week: t => { day = P.addDays(day, Number(t.dataset.n)); render(); },
    month: t => { month = P.addMonths(month, Number(t.dataset.n)); render(); }, 'to-month': t => { month = t.dataset.id; render(); },
    jump: t => {
      if (showing.today !== 'stops') { showing.today = 'stops'; render(); }
      const card = root.querySelector('#vd-run-' + CSS.escape(t.dataset.id)), box = card.closest('.vd-scroll');
      box.scrollTo({ top: card.offsetTop - box.offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      card.querySelector('a,button')?.focus({ preventScroll: true });
    },
    pane: t => { showing[view] = t.dataset.id; render(); },
    filter: t => { clientFilter = t.dataset.id; render(); }, close: () => $('.vd-sheet').close(),
    client: t => {
      chosen = t.dataset.id;
      if (view === 'clients' && !narrow.matches) { render(); $('#vdDetail').scrollTop = 0; } else clientSheet(find('clients', chosen));
    }, 'new-client': () => clientForm(), 'edit-client': t => clientForm(find('clients', t.dataset.id)), proofs: t => proofForm(find('clients', t.dataset.id)),
    past: t => { const d = find('clients', t.dataset.id); $('.vd-sheet').close(); change(d.past ? `Welcome back, ${d.name}!` : `${d.name} moved to past clients. Booked ${W.visits} were removed.`, b => {
      const x = P.clientOf(b, d.id); x.past = !x.past; if (x.past) b.runs = b.runs.filter(r => r.clientId !== d.id || r.status !== 'booked'); }); },
    book: t => bookForm({ clientId: t.dataset.id }), move: t => bookForm({ run: find('runs', t.dataset.id) }), finish: t => finishForm(find('runs', t.dataset.id)),
    skip: t => { $('.vd-sheet').close(); change(`Skipped. No ${W.visit} was used.`, b => { b.runs.find(r => r.id === t.dataset.id).status = 'skipped'; }); },
    reopen: t => change('Back on the route.', b => { b.runs.find(r => r.id === t.dataset.id).status = 'booked'; }), unbook: t => drop('runs', t.dataset.id, `${W.Visit} removed.`),
    sell: t => sellForm({ clientId: t.dataset.id }), 'edit-pack': t => sellForm({ pack: find('packs', t.dataset.id) }), 'drop-pack': t => drop('packs', t.dataset.id, 'Sale deleted.'),
    paid: t => paidForm([find('packs', t.dataset.id)]), collect: t => paidForm(book.packs.filter(p => p.clientId === t.dataset.id && !p.paid)),
    cost: t => costForm(t.dataset.id && find('costs', t.dataset.id)), 'drop-cost': t => drop('costs', t.dataset.id, 'Cost deleted.'), miles: t => milesForm(t.dataset.id && find('miles', t.dataset.id)), 'drop-miles': t => drop('miles', t.dataset.id, 'Miles deleted.'),
    csv: t => download(`${profile.id}-${t.dataset.id}-${today()}.csv`, '\ufeff' + P.exportsFor[t.dataset.id](book), 'text/csv;charset=utf-8'),
    backup: () => { book.backedUp = today(); save(); download(`${profile.id}-backup-${today()}.json`, JSON.stringify(book), 'application/json'); render(); toast('Backup downloaded. Keep it somewhere safe.'); },
    paste: pasteForm, 'get-app': appSheet, 'get-file': t => getFile(t.dataset.id === 'mine'),
    install: async () => { const asked = installer; installer = null; $('.vd-sheet').close(); await asked?.prompt(); },
    excel: () => { download(`${profile.id}-${today()}.xlsx`, workbook(profile, book, today()), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); toast('Downloaded. Open it in Excel, Numbers or Google Sheets.'); },
    'file-new': async () => { if (await keeper.create(`${profile.name} records.json`)) useFile(null); }, 'file-open': async () => { const found = await keeper.open(); if (found !== null) useFile(found); },
    'file-resume': async () => { const found = await keeper.resume(); if (found !== null) useFile(found); }, 'file-stop': () => { keeper.forget(); render(); },
    fresh: confirmFresh, sample: () => change(`The pretend ${W.clients} are back.`, b => Object.assign(b, P.sampleBook(today()))),
    undo: () => { if (before) { book = P.readBook(JSON.parse(before)); before = null; save(); render(); toast('Undone.'); } }
  };
  root.innerHTML = `<div class="vd-bar"><h1>${mark()}<span>${esc(profile.name)}<small>${esc(profile.tagline)}</small></span></h1><div class="vd-tabs" role="group" aria-label="Screens"></div><div class="vd-banner" hidden></div>${installed || isFile ? '' : button('get-app', 'Get the app', 'is-get')}</div>
    <div class="vd-view"></div><div class="vd-toast" role="status"><span></span><button type="button" class="vd-btn" data-do="undo">Undo</button></div><dialog class="vd-sheet" aria-labelledby="vdSheetTitle"></dialog>`;
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-do]');
    if (t && root.contains(t)) acts[t.dataset.do](t);
    else if (e.target === $('.vd-sheet')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); }
  }, { signal });
  root.addEventListener('input', e => { if (e.target.id !== 'vdSearch') return;
    search = e.target.value;
    const found = search.trim() ? matches() : [];
    if (found.length === 1 && !narrow.matches) { chosen = found[0].id; $('#vdDetail').innerHTML = clientDetail(); }
    $('#vdList').innerHTML = clientList(); });
  // Enter opens the account: the only match, or the first of several.
  root.addEventListener('keydown', e => {
    if (e.target.id !== 'vdSearch' || e.key !== 'Enter') return;
    const [d] = matches();
    if (d) acts.client({ dataset: { id: d.id } });
  }, { signal });
  root.addEventListener('change', async e => {
    if (e.target.id !== 'vdOpen' || !e.target.files[0]) return;
    try {
      const next = P.readBook(JSON.parse(await e.target.files[0].text()));
      sheet('Open this backup?', `<p>It has ${people(next.clients.length)}, ${runs(next.runs.length)} and ${next.packs.length} sales. It replaces what is on screen now.</p>`, { label: 'Open it', submit() { blocked = false; change('Backup opened.', b => Object.assign(b, next)); } });
    } catch (err) { toast(err instanceof SyntaxError ? 'That file could not be read.' : err.message); }
    e.target.value = '';
  }, { signal });
  root.addEventListener('submit', e => {
    if (e.target.dataset.form !== 'settings') return;
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target)), goal = P.toCents(v.goal), prices = Object.fromEntries(P.PLANS.map(p => [p.id, P.toCents(v[p.id])]));
    if (!goal || goal < 100 || Object.values(prices).includes(null)) { e.target.querySelector('.vd-error').textContent = 'Write amounts like 3000 or 47.50.'; return; }
    change('Saved.', b => { b.settings = { goal, slot: Number(v.slot), home: v.home.trim(), business: v.business.trim() || profile.name, prices }; });
  }, { signal });
  // Another tab changed the records: show those, so this tab can't write old ones back.
  window.addEventListener('storage', e => { if (e.key === P.STORAGE_KEY || e.key === null) { if ($('.vd-sheet').open) $('.vd-sheet').close(); before = null; book = load(); render(); } }, { signal });

  for (const [on, type] of [[window, 'resize'], [document, 'fullscreenchange'], [document, 'creation-avd-resize']]) on.addEventListener(type, fit, { signal });
  const row = root.previousElementSibling;
  const bar = row?.parentElement.querySelector('.switch'), watcher = bar && window.ResizeObserver ? new ResizeObserver(fit) : null;
  watcher?.observe(bar);
  document.fonts?.ready.then(fit);
  // Left open overnight, "today" has to move on by itself.
  let seen = today();
  const tick = () => { if (seen === today()) return; if (day === seen) day = today(); if (month === seen.slice(0, 7)) month = today().slice(0, 7); seen = today(); if (!$('.vd-sheet').open) render(); };
  document.addEventListener('visibilitychange', tick, { signal });
  const clock = setInterval(tick, 60000);
  addEventListener('beforeinstallprompt', e => { if (standalone) { e.preventDefault(); installer = e; } }, { signal });
  if (standalone) navigator.storage?.persist?.().catch(() => {});

  book = load();
  // A downloaded copy can carry its owner's records. They are used once, only when this computer has none.
  const seed = document.getElementById('vdSeed')?.textContent.trim();
  if (seed && seed !== 'null' && !blocked) {
    let none = false;
    try { none = !localStorage.getItem(P.STORAGE_KEY); if (none) { book = P.readBook(JSON.parse(seed)); save(); } } catch { /* the pretend clients are already loaded */ }
  }
  render();
  // The file may have been changed from another computer since this one last looked.
  keeper.restore().then(found => { if (found === null || signal.aborted) return; let at = 0; try { at = JSON.parse(found).savedAt || 0; } catch { /* rewritten below */ } if (at > book.savedAt) useFile(found); else { keeper.ready(); render(); } });
  /** Take the workspace off the page. Its records are already saved. */
  return () => { off.abort(); clearInterval(clock); clearTimeout(toastTimer); watcher?.disconnect(); root.replaceChildren(); };
}
