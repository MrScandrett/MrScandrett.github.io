/* Visit desk: the rules for a small business that drives to its clients, with no page code.
   What makes one business different (prices, words, art, sample data) is a profile: power-paws.mjs and
   music-lessons.mjs. createDesk(profile) returns everything here, set up for that business.
   Money is whole cents, days are "YYYY-MM-DD" strings in the owner's own time zone.
   A balance is visits bought minus visits finished, so undoing a finish needs nothing special. */

export const METHODS = ['Cash', 'Card', 'Zelle', 'Venmo', 'Check', 'Other'];
const STATES = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));

/* ---------- days and money ---------- */
const pad = n => String(n).padStart(2, '0');
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const utc = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fromUtc = d => d.toISOString().slice(0, 10);
export const addDays = (iso, n) => { const d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return fromUtc(d); };
export const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
export const weekday = iso => utc(iso).getUTCDay();
export const weekOf = iso => Array.from({ length: 7 }, (_, i) => addDays(iso, i - (weekday(iso) + 6) % 7));
export const addMonths = (month, n) => {
  const [y, m] = month.split('-').map(Number), i = y * 12 + m - 1 + n;
  return `${Math.floor(i / 12)}-${pad(i % 12 + 1)}`;
};
export const sayDay = (iso, options = { weekday: 'short', month: 'short', day: 'numeric' }) =>
  utc(iso).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
export const sayMonth = (month, style = 'long') => sayDay(month + '-01', style === 'long' ? { month: 'long', year: 'numeric' } : { month: 'short' });
export const sayTime = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
const minutes = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export function dollars(cents, { whole = false } = {}) {
  const n = Math.abs(cents) / 100, digits = whole || Number.isInteger(n) ? 0 : 2;
  return (cents < 0 && (!whole || Math.round(n)) ? '−$' : '$') +
    n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
/** "1,250.5" → 125050. null when it isn't a plain, non-negative amount. */
export function toCents(text) {
  const s = String(text ?? '').trim().replace(/^\$\s*/, '');
  if (!/^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$|^\.\d{1,2}$/.test(s)) return null;
  const cents = Math.round(Number(s.replaceAll(',', '')) * 100);
  return cents <= 1e9 ? cents : null;
}

/* ---------- checking what comes in ---------- */
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);

const text = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max) : '';
const isDay = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(utc(v).getTime()) && fromUtc(utc(v)) === v;
const isTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const isId = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const pick = (v, list, fallback) => list.includes(v) ? v : fallback;

/* ---------- clients and their plans ---------- */
export const clientOf = (book, id) => book.clients.find(d => d.id === id);
export const packsOf = (book, id) => book.packs.filter(p => p.clientId === id).sort((a, b) => a.date.localeCompare(b.date));
const count = (book, id, status) => book.runs.reduce((n, r) => n + (r.clientId === id && r.status === status), 0);

/** Where a client stands: visits left, the punch card being used now, and how many booked visits aren't covered. */
export function punchCard(book, id) {
  const packs = packsOf(book, id), done = count(book, id, 'done'), booked = count(book, id, 'booked');
  const left = packs.reduce((n, p) => n + p.runs, 0) - done;
  let used = done, card = null;
  for (const p of packs) {
    if (used < p.runs) { card = { size: p.runs, used, plan: p.plan }; break; }
    used -= p.runs;
  }
  return { left, card, booked, uncovered: Math.max(0, booked - Math.max(0, left)) };
}

/** 'missing' | 'expired' | 'soon' (30 days or less) | 'ok', judged on the day of the visit. */
export function proofState(expires, day) {
  if (!expires) return 'missing';
  const left = daysBetween(day, expires);
  return left < 0 ? 'expired' : left <= 30 ? 'soon' : 'ok';
}
export const owedBy = (book, id) => book.packs.reduce((n, p) => n + (p.clientId === id && !p.paid ? p.price : 0), 0);

/* ---------- addresses ---------- */
/** "104 Sample Lane" → "104". Empty when the street doesn't start with a number. */
export const houseNumber = street => /^\d+[a-z]?(?=\s|$)/i.exec(String(street).trim())?.[0] ?? '';

/* ---------- pasting a list from Excel ---------- */
function cells(textIn) {
  const s = String(textIn).replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'), sep = s.includes('\t') ? '\t' : ',', rows = [[]];
  let v = '', quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c === '"') { if (s[i + 1] === '"') { v += '"'; i++; } else quoted = false; } else v += c; }
    else if (c === '"' && !v) quoted = true;
    else if (c === sep) { rows.at(-1).push(v.trim()); v = ''; }
    else if (c === '\n') { rows.at(-1).push(v.trim()); v = ''; rows.push([]); }
    else v += c;
  }
  rows.at(-1).push(v.trim());
  return rows.filter(r => r.some(Boolean));
}
export function readDay(v) {
  if (isDay(v)) return v;
  const m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})$/.exec(String(v).trim());
  const iso = m ? `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}` : '';
  return isDay(iso) ? iso : '';
}

/* ---------- the route ---------- */
export const runsOn = (book, day) => book.runs.filter(r => r.date === day)
  .sort((a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id));

/** Visits that would overlap at a different home. Two clients at one address are one stop. */
export function clashes(book, { date, time, clientId, id }) {
  const home = d => d && (d.address || d.owner || d.id).toLowerCase();
  const here = home(clientOf(book, clientId));
  return runsOn(book, date).filter(r => r.id !== id && r.status !== 'skipped' &&
    Math.abs(minutes(r.time) - minutes(time)) < book.settings.slot && home(clientOf(book, r.clientId)) !== here);
}

/* ---------- money ---------- */
export function monthMoney(book, month) {
  const inMonth = d => d.startsWith(month);
  const paid = book.packs.filter(p => inMonth(p.paid)), costs = book.costs.filter(c => inMonth(c.date));
  const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
  const group = (list, key, f) => {
    const m = new Map();
    for (const x of list) m.set(key(x), (m.get(key(x)) || 0) + f(x));
    return [...m].map(([id, amount]) => ({ id, amount })).sort((a, b) => b.amount - a.amount);
  };
  const cameIn = sum(paid, p => p.price), wentOut = sum(costs, c => c.amount);
  return {
    month, cameIn, wentOut, kept: cameIn - wentOut,
    runs: book.runs.filter(r => r.status === 'done' && inMonth(r.date)).length,
    miles: Math.round(sum(book.miles.filter(m => inMonth(m.date)), m => m.miles) * 10) / 10,
    byCost: group(costs, c => c.kind, c => c.amount), byPlan: group(paid, p => p.plan, p => p.price)
  };
}
export const waiting = book => book.packs.filter(p => !p.paid).sort((a, b) => a.date.localeCompare(b.date));

/** Paid-for visits that haven't happened yet: money already banked for work still to do. */
export function stillToRun(book) {
  let runs = 0, value = 0;
  for (const client of book.clients) {
    let left = punchCard(book, client.id).left;
    for (const p of packsOf(book, client.id).reverse()) {
      if (left <= 0) break;
      const n = Math.min(left, p.runs);
      left -= n;
      if (p.paid) { runs += n; value += n * p.price / p.runs; }
    }
  }
  return { runs, value: Math.round(value) };
}
/** Payments and costs of a month, newest first. */
export function activity(book, month) {
  return [
    ...book.packs.filter(p => p.paid.startsWith(month)).map(p => ({ type: 'pack', id: p.id, date: p.paid, amount: p.price, item: p })),
    ...book.costs.filter(c => c.date.startsWith(month)).map(c => ({ type: 'cost', id: c.id, date: c.date, amount: -c.amount, item: c })),
    ...book.miles.filter(m => m.date.startsWith(month)).map(m => ({ type: 'miles', id: m.id, date: m.date, amount: 0, item: m }))
  ].sort((a, b) => b.date.localeCompare(a.date) || a.type.localeCompare(b.type));
}

/* ---------- words to send, files to keep ---------- */
export const phoneDigits = p => { const d = String(p).replace(/\D/g, ''); return d.length === 10 ? '+1' + d : d.length === 11 && d[0] === '1' ? '+' + d : d ? d : ''; };
export const textLink = (phone, body) => `sms:${phoneDigits(phone)}?&body=${encodeURIComponent(body)}`;
const cell = v => {
  let s = String(v ?? '');
  if (/^[=+\-@\t]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; // Excel would run it as a formula
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export const csv = rows => rows.map(r => r.map(cell).join(',')).join('\r\n');
const plain = cents => (cents / 100).toFixed(2);

/* ---------- one business ---------- */
export function createDesk(profile) {
  const { format: FORMAT, name, plans: PLANS, costs: COSTS, efforts: EFFORTS, proofs: PROOFS = [], areas: AREAS = [], state = '', words: W } = profile;
  const COATS = profile.colors.map(c => c[0]), single = 'single';
  function emptyBook() {
    return { format: FORMAT, version: 1, sample: false, backedUp: '', savedAt: 0, clients: [], packs: [], runs: [], costs: [], miles: [],
      settings: { goal: profile.goal, slot: 45, home: '', business: name, prices: Object.fromEntries(PLANS.map(p => [p.id, p.price])) } };
  }
  /** Rebuild a saved or imported book field by field. Throws when it isn't one of ours. */
  function readBook(raw) {
    if (!raw || raw.format !== FORMAT) throw new Error(`That file is not a ${name} records file.`);
    if (raw.version !== 1) throw new Error('That backup was made by a newer version of this workspace.');
    const book = emptyBook();
    const rows = (list, make) => {
      const seen = new Set();
      return (Array.isArray(list) ? list : []).slice(0, 50000).flatMap(r => {
        if (!r || !isId(r.id) || seen.has(r.id)) return [];
        const made = make(r);
        if (!made) return [];
        seen.add(r.id);
        return [{ id: r.id, ...made }];
      });
    };
    book.sample = raw.sample === true;
    book.savedAt = Number.isFinite(raw.savedAt) && raw.savedAt > 0 ? raw.savedAt : 0;
    book.backedUp = isDay(raw.backedUp) ? raw.backedUp : '';
    book.clients = rows(raw.clients, r => text(r.name, 40) && {
      name: text(r.name, 40), kind: text(r.kind, 60), owner: text(r.owner, 60), phone: text(r.phone, 30),
      address: text(r.address, 140), area: text(r.area, 60), state: text(r.state, 20), zip: text(r.zip, 12), notes: text(r.notes, 600),
      coat: pick(r.coat, COATS, ''), past: r.past === true,
      proofs: Object.fromEntries(PROOFS.map(([k]) => [k, isDay(r.proofs?.[k]) ? r.proofs[k] : '']))
    });
    const known = new Set(book.clients.map(d => d.id));
    book.packs = rows(raw.packs, r => known.has(r.clientId) && whole(r.runs, 1, 200) && whole(r.price, 0, 1e9) && isDay(r.date) && {
      clientId: r.clientId, plan: pick(r.plan, PLANS.map(p => p.id), single), runs: r.runs, price: r.price, date: r.date,
      paid: isDay(r.paid) ? r.paid : '', method: pick(r.method, METHODS, 'Other')
    });
    book.runs = rows(raw.runs, r => known.has(r.clientId) && isDay(r.date) && isTime(r.time) && {
      clientId: r.clientId, date: r.date, time: r.time, status: pick(r.status, ['booked', 'done', 'skipped'], 'booked'),
      minutes: whole(r.minutes, 0, 240) ? r.minutes : 0, effort: pick(r.effort, EFFORTS, ''), note: text(r.note, 400)
    });
    book.costs = rows(raw.costs, r => isDay(r.date) && whole(r.amount, 1, 1e9) && {
      date: r.date, kind: pick(r.kind, COSTS.map(c => c.id), 'other'), amount: r.amount, note: text(r.note, 140)
    });
    book.miles = rows(raw.miles, r => isDay(r.date) && typeof r.miles === 'number' && r.miles > 0 && r.miles <= 2000 && {
      date: r.date, miles: Math.round(r.miles * 10) / 10
    });
    const s = raw.settings || {};
    if (whole(s.goal, 100, 1e9)) book.settings.goal = s.goal;
    book.settings.home = text(s.home, 200);
    book.settings.business = text(s.business, 40) || name;
    if (whole(s.slot, 10, 240)) book.settings.slot = s.slot;
    for (const p of PLANS) if (whole(s.prices?.[p.id], 0, 1e9)) book.settings.prices[p.id] = s.prices[p.id];
    return book;
  }
  function proofReport(client, day) {
    const list = PROOFS.map(([key, name]) => ({ key, name, expires: client.proofs[key], state: proofState(client.proofs[key], day) }));
    const blocked = list.filter(v => v.state === 'missing' || v.state === 'expired');
    return { list, blocked, soon: list.filter(v => v.state === 'soon'), canBoard: !blocked.length };
  }
  const fullAddress = d => [d.address, d.area, [d.state || (d.address || d.area ? state : ''), d.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  /** "12 Oak St, Apt 4, Jupiter, FL 33458" → its parts. A line with no city comes back as just the street. */
  function splitAddress(line) {
    const parts = String(line).replace(/\s*\n\s*/g, ', ').split(',').map(s => s.trim()).filter(Boolean);
    if (/^(usa|united states)$/i.test(parts.at(-1) ?? '')) parts.pop();
    const out = { address: '', area: '', state: '', zip: '' };
    let end = /^(?:(.*\S)\s+)?(Florida|[A-Z]{2})(?:\s+(\d{5}(?:-\d{4})?))?$/i.exec(parts.at(-1) ?? '');
    if (end && end[2].length === 2 && !STATES.has(end[2].toUpperCase())) end = null; // "Oak St" is a street
    const zip = /^\d{5}(-\d{4})?$/.exec(parts.at(-1) ?? '');
    if (parts.length > 1 && zip) { out.zip = zip[0]; parts.pop(); return { ...splitAddress(parts.join(', ')), zip: out.zip }; }
    if (parts.length > 1 && end) {
      out.state = /^florida$/i.test(end[2]) ? 'FL' : end[2].toUpperCase();
      out.zip = end[3] || '';
      parts.pop();
      if (end[1]) parts.push(end[1]);
      if (parts.length > 1) out.area = parts.pop();
    } else if (parts.length > 1 && AREAS.some(a => a.toLowerCase() === parts.at(-1).toLowerCase())) out.area = parts.pop();
    out.address = parts.join(', ');
    return out;
  }
  /** Google Maps links that drive the day's remaining stops in order. Maps takes a limited number of
      stops per link (4 on a phone, 10 on a computer), so a long day comes back as several. */
  function routeLinks(book, day, perLink = 10) {
    const stops = [];
    for (const r of runsOn(book, day)) {
      const a = r.status === 'booked' && fullAddress(clientOf(book, r.clientId));
      if (a && a !== stops.at(-1)) stops.push(a);
    }
    const links = [];
    for (let i = 0; i < stops.length; i += perLink) {
      const leg = stops.slice(i, i + perLink), from = i ? stops[i - 1] : book.settings.home, q = new URLSearchParams({ api: '1' });
      if (from) q.set('origin', from);
      q.set('destination', leg.at(-1));
      if (leg.length > 1) q.set('waypoints', leg.slice(0, -1).join('|'));
      q.set('travelmode', 'driving');
      links.push('https://www.google.com/maps/dir/?' + q);
    }
    return links;
  }
  const COLUMNS = [['name', /^(dog|pet|student|child|name)$|(dog|pet|student|child).*name/], ['kind', /breed|instrument/], ['owner', /owner|client|customer|contact|parent/], ['phone', /phone|cell|mobile/],
    ['zip', /zip|postal/], ['state', /^(state|st)$/], ['area', /city|town|area/], ['address', /address|street/], ['notes', /note|comment/],
    ...PROOFS.map(([k, , find]) => [k, find])];
  /** Rows copied from a spreadsheet → new clients. Without a heading row the columns are read in the order the page asks for. */
  function readList(textIn, book) {
    const rows = cells(textIn);
    if (!rows.length) return { clients: [], repeats: 0, skipped: 0 };
    const used = new Set(), named = rows[0].map(h => { const hit = COLUMNS.find(([k, re]) => !used.has(k) && re.test(h.toLowerCase())); if (hit) used.add(hit[0]); return hit?.[0]; });
    const headed = used.has('name') && used.size > 1, keys = headed ? named : ['name', 'kind', 'owner', 'phone', 'address', 'area', 'state', 'zip', 'notes'];
    const seen = new Set(book.clients.map(d => (d.name + '|' + d.owner).toLowerCase())), clients = [];
    let repeats = 0, skipped = 0;
    for (const row of rows.slice(headed ? 1 : 0)) {
      const v = {};
      keys.forEach((k, i) => { if (k) v[k] = row[i] || ''; });
      if (!v.name) { skipped++; continue; }
      const id = (v.name + '|' + (v.owner || '')).toLowerCase();
      if (seen.has(id)) { repeats++; continue; }
      seen.add(id);
      const a = splitAddress(v.address || '');
      clients.push({ id: newId() + clients.length, name: text(v.name, 40), kind: text(v.kind, 60), owner: text(v.owner, 60), phone: text(v.phone, 30),
        address: text(v.area ? (a.area ? a.address : v.address) : a.address, 140), area: text(v.area || a.area, 60), state: text(v.state || a.state, 20), zip: text(v.zip || a.zip, 12), notes: text(v.notes, 600),
        coat: '', past: false, proofs: Object.fromEntries(PROOFS.map(([k]) => [k, readDay(v[k] || '')])) });
    }
    return { clients, repeats, skipped };
  }
  /** What one visit is worth: the newest plan's price per visit. */
  function runValue(book, clientId) {
    const p = packsOf(book, clientId).at(-1);
    return p ? Math.round(p.price / p.runs) : book.settings.prices[single];
  }
  /** Everything that needs a person, most urgent first. */
  function toDo(book, today) {
    const list = [];
    for (const client of book.clients) {
      if (client.past) continue;
      const next = book.runs.filter(r => r.clientId === client.id && r.status === 'booked' && r.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))[0];
      const v = proofReport(client, next?.date ?? today), names = l => l.map(x => x.name).join(' and ');
      if (!v.canBoard) list.push({ kind: 'proof', client, rank: next ? 0 : 3, text: `needs current ${names(v.blocked)} proof` + (next ? ` before ${next.date === today ? `today’s ${W.visit}` : sayDay(next.date)}` : '') });
      else if (v.soon.length) list.push({ kind: 'soon', client, rank: 4, text: `${names(v.soon)} ends ${sayDay(v.soon.map(x => x.expires).sort()[0], { month: 'short', day: 'numeric' })}` });
      const owed = owedBy(book, client.id);
      if (owed) list.push({ kind: 'owed', client, rank: 1, amount: owed, text: `${dollars(owed)} still to collect` });
      const { left } = punchCard(book, client.id);
      if (left < 0) list.push({ kind: 'renew', client, rank: 1, text: `had ${-left} ${left === -1 ? W.visit : W.visits} without a plan` });
      else if (left <= 1 && packsOf(book, client.id).length) list.push({ kind: 'renew', client, rank: 2, text: left ? `has 1 ${W.visit} left` : `is out of ${W.visits}` });
    }
    return list.sort((a, b) => a.rank - b.rank || a.client.name.localeCompare(b.client.name));
  }
  const mapLink = client => 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(fullAddress(client));
  const exportsFor = {
    money: book => csv([['Date', 'Type', 'Category', 'Details', 'Method', 'Money in', 'Money out'],
      ...book.packs.filter(p => p.paid).map(p => [p.paid, 'Payment', PLANS.find(x => x.id === p.plan).name, clientOf(book, p.clientId)?.name, p.method, plain(p.price), '']),
      ...book.costs.map(c => [c.date, 'Cost', COSTS.find(x => x.id === c.kind).name, c.note, '', '', plain(c.amount)])
    ].map((r, i) => [i, r]).sort(([a, x], [b, y]) => !a ? -1 : !b ? 1 : x[0].localeCompare(y[0])).map(([, r]) => r)),
    runs: book => csv([['Date', 'Time', W.Client, W.Owner, 'Status', 'Minutes', W.Effort, 'Note'],
      ...[...book.runs].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(r => {
        const d = clientOf(book, r.clientId); return [r.date, r.time, d.name, d.owner, r.status, r.minutes || '', r.effort, r.note]; })]),
    clients: book => csv([[W.Client, W.Kind, W.Owner, 'Phone', 'Address', 'City', 'State', 'ZIP', ...PROOFS.map(v => v[1] + ' good until'), W.Visits + ' left', 'Owes', 'Notes'],
      ...book.clients.map(d => [d.name, d.kind, d.owner, d.phone, d.address, d.area, d.state, d.zip, ...PROOFS.map(([k]) => d.proofs[k]), punchCard(book, d.id).left, plain(owedBy(book, d.id)), d.notes])]),
    miles: book => csv([['Date', 'Miles'], ...[...book.miles].sort((a, b) => a.date.localeCompare(b.date)).map(m => [m.date, m.miles])])
  };
  /** Empty the book but keep the settings. keepMine: only the sample's own rows go, so real clients added early survive. */
  function freshBook(book, keepMine) {
    const next = { ...emptyBook(), settings: book.settings, backedUp: book.sample ? '' : book.backedUp };
    if (!keepMine) return next;
    const mine = r => !r.id.startsWith('sample-') && !String(r.clientId ?? '').startsWith('sample-');
    for (const k of ['clients', 'packs', 'runs', 'costs', 'miles']) next[k] = book[k].filter(mine);
    return next;
  }
  /** A busy, invented month around `today`. Phone numbers are 555-01xx, which never belong to anyone. */
  function sampleBook(today = isoDay()) {
    const book = emptyBook();
    book.sample = true;
    const id = (() => { let n = 0; return k => `sample-${k}-${++n}`; })();
    const { cast, lines, minutes: length, costs } = profile.sample;
    cast.forEach(({ name, kind, owner, area, plan: planId, gap, bought, left, time, done, unpaid, proofs = [], notes = '', house }, i) => {
      const clientId = id('client'), plan = PLANS.find(p => p.id === planId), n = plan.runs * bought - left, sibling = cast.findIndex(c => c.owner === owner);
      book.clients.push({ id: clientId, name, kind, owner, phone: `(561) 555-01${pad(10 + sibling)}`, area, coat: '', past: false,
        address: `${house ?? 100 + sibling} Sample Lane`, state, zip: '', notes, proofs: Object.fromEntries(PROOFS.map(([k], j) => [k, addDays(today, proofs[j])])) });
      const days = Array.from({ length: n }, (_, k) => addDays(today, -(k + (done ? 0 : 1)) * gap)).reverse();
      days.forEach((date, k) => book.runs.push({ id: id('run'), clientId, date, time: time || '15:30', status: 'done',
        minutes: length(k, i), effort: EFFORTS[(k + i) % EFFORTS.length], note: lines[(k + i) % lines.length] }));
      for (let k = 0; k < bought; k++) {
        const date = days[k * plan.runs] ?? today, due = unpaid && k === bought - 1;
        book.packs.push({ id: id('pack'), clientId, plan: planId, runs: plan.runs, price: plan.price, date, paid: due ? '' : date, method: METHODS[(i + k) % 4] });
      }
      if (time && !done) book.runs.push({ id: id('run'), clientId, date: today, time, status: 'booked', minutes: 0, effort: '', note: '' });
      for (let k = 1; k <= (left > 2 ? 2 : 1); k++) book.runs.push({ id: id('run'), clientId, date: addDays(today, k * gap), time: time || '15:30', status: 'booked', minutes: 0, effort: '', note: '' });
    });
    for (let m = -3; m <= 0; m++) for (const [dayOf, kind, amount, note, only] of costs) {
      const date = `${addMonths(today.slice(0, 7), m)}-${dayOf}`;
      if (date <= today && (only === undefined || only === m)) book.costs.push({ id: id('cost'), date, kind, amount: amount + (kind === 'gas' ? (Number(dayOf) * 37 + (m + 3) * 113) % 1400 : 0), note });
    }
    for (let d = -60; d <= 0; d++) {
      const date = addDays(today, d);
      if (book.runs.some(r => r.date === date && r.status === 'done')) book.miles.push({ id: id('mile'), date, miles: 24 + (d * d) % 31 });
    }
    return book;
  }

  return { METHODS, FORMAT, PLANS, COSTS, EFFORTS, PROOFS, AREAS, COATS, STORAGE_KEY: profile.key, messages: profile.messages, W, isoDay, addDays, daysBetween, weekday, weekOf, addMonths, sayDay, sayMonth, sayTime,
    dollars, toCents, newId, clientOf, packsOf, punchCard, proofState, owedBy, houseNumber, readDay, runsOn, clashes, monthMoney, waiting, stillToRun, activity, phoneDigits, textLink, csv, emptyBook, readBook, proofReport, fullAddress, splitAddress, routeLinks, readList, runValue, toDo, mapLink, exportsFor, freshBook, sampleBook };
}
