import test from 'node:test';
import assert from 'node:assert/strict';
import { createDesk } from '../assets/js/lessons/visit-desk-core.mjs';
import powerPaws from '../assets/js/lessons/power-paws.mjs';
import music from '../assets/js/lessons/music-lessons.mjs';
import { BREEDS, kindOf as breedOf, portrait as dogFace } from '../assets/js/lessons/power-paws-dogs.mjs';
import { INSTRUMENTS, kindOf as instrumentOf, portrait as instrumentFace } from '../assets/js/lessons/music-lessons-instruments.mjs';
import { sheets, workbook, column } from '../assets/js/lessons/visit-desk-workbook.mjs';

const P = createDesk(powerPaws), M = createDesk(music);

const day = '2026-12-24';
const book = () => {
  const b = P.emptyBook();
  const proofs = { rabies: '2027-06-01', bordetella: '2027-06-01', dhpp: '2027-06-01' };
  b.clients = ['a', 'b', 'c'].map((id, i) => ({ id, name: 'Dog ' + id, kind: '', owner: i < 2 ? 'Jo Lee' : 'Sam Fox', phone: '(561) 555-0110', address: i < 2 ? '1 Oak' : '2 Elm', area: 'Jupiter', state: 'FL', zip: '33458', notes: '', coat: '', past: false, proofs: { ...proofs } }));
  return b;
};
const pack = (id, clientId, runs, price, date, paid = date) => ({ id, clientId, plan: 'm4', runs, price, date, paid, method: 'Cash' });
const run = (id, clientId, date, time = '09:00', status = 'done') => ({ id, clientId, date, time, status, minutes: 20, effort: '', note: '' });

test('prices match the published plans', () => {
  assert.deepEqual(P.PLANS.map(p => [p.runs, p.price]), [[2, 8000], [1, 5500], [4, 20000], [8, 38000], [12, 54000]]);
});

test('days cross months, years and clock changes', () => {
  assert.equal(P.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(P.addDays('2026-03-07', 2), '2026-03-09');
  assert.equal(P.addMonths('2026-01', -1), '2025-12');
  assert.equal(P.addMonths('2026-12', 1), '2027-01');
  assert.deepEqual([P.weekOf(day)[0], P.weekOf('2026-12-27')[6]], ['2026-12-21', '2026-12-27']);
  assert.equal(P.sayTime('00:05'), '12:05 AM');
});

test('money is read and written exactly', () => {
  for (const [s, c] of [['1,250.50', 125050], ['$47.50', 4750], ['.99', 99], ['19.99', 1999]]) assert.equal(P.toCents(s), c);
  for (const s of ['', '-5', '1e3', '12.345', 'abc', '1,2,3', '∞']) assert.equal(P.toCents(s), null, s);
  assert.equal(P.dollars(4750), '$47.50');
  assert.equal(P.dollars(-120000), '−$1,200');
});

test('a punch card uses the oldest plan first and only finished runs count', () => {
  const b = book();
  b.packs = [pack('p2', 'a', 4, 20000, '2026-12-01'), pack('p1', 'a', 2, 8000, '2026-11-01')];
  b.runs = [run('r1', 'a', '2026-11-02'), run('r2', 'a', '2026-11-09'), run('r3', 'a', '2026-12-02'), run('r4', 'a', '2026-12-09', '09:00', 'skipped'), run('r5', 'a', '2026-12-30', '09:00', 'booked')];
  const c = P.punchCard(b, 'a');
  assert.equal(c.left, 3);
  assert.deepEqual([c.card.size, c.card.used, c.booked, c.uncovered], [4, 1, 1, 0]);
  b.runs.push(...[1, 2, 3, 4].map(i => run('x' + i, 'a', '2026-12-1' + i)));
  assert.deepEqual([P.punchCard(b, 'a').left, P.punchCard(b, 'a').card, P.punchCard(b, 'a').uncovered], [-1, null, 1]);
});

test('a dog can board only when all three vaccines are good on the day of the run', () => {
  const [d] = book().clients;
  assert.equal(P.proofState('2026-12-24', day), 'soon');
  assert.equal(P.proofState('2026-12-23', day), 'expired');
  assert.equal(P.proofState('2027-01-23', day), 'soon');
  assert.equal(P.proofState('2027-01-24', day), 'ok');
  assert.ok(P.proofReport(d, day).canBoard);
  assert.ok(!P.proofReport(d, '2027-06-02').canBoard);
  d.proofs.dhpp = '';
  assert.deepEqual(P.proofReport(d, day).blocked.map(v => v.key), ['dhpp']);
});

test('overlapping stops are caught, except two dogs at one home', () => {
  const b = book();
  b.runs = [run('r1', 'a', day, '09:00', 'booked')];
  const at = (clientId, time) => P.clashes(b, { date: day, time, clientId }).length;
  assert.deepEqual([at('c', '09:30'), at('c', '09:45'), at('b', '09:15'), at('c', '08:16')], [1, 0, 0, 1]);
});

test('money in is counted on the day it is paid; unpaid plans wait', () => {
  const b = book();
  b.packs = [pack('p1', 'a', 4, 20000, '2026-11-28', '2026-12-02'), pack('p2', 'c', 8, 38000, '2026-12-05', '')];
  b.costs = [{ id: 'c1', date: '2026-12-03', kind: 'gas', amount: 5050, note: '' }];
  const m = P.monthMoney(b, '2026-12');
  assert.deepEqual([m.cameIn, m.wentOut, m.kept], [20000, 5050, 14950]);
  assert.equal(P.monthMoney(b, '2026-11').cameIn, 0);
  assert.deepEqual(P.waiting(b).map(p => p.id), ['p2']);
  // Only dog a's plan is paid for, so only those four runs are owed.
  assert.deepEqual(P.stillToRun(b), { runs: 4, value: 20000 });
  b.runs = [run('r1', 'a', '2026-12-04')];
  assert.deepEqual(P.stillToRun(b), { runs: 3, value: 15000 });
});

test('the to-do list puts a blocked run first', () => {
  const b = book();
  b.clients[2].proofs.rabies = '2026-01-01';
  b.runs = [run('r', 'c', day, '09:00', 'booked')];
  b.packs = [pack('p1', 'a', 1, 5500, day, '')];
  assert.deepEqual(P.toDo(b, day).map(t => t.kind), ['proof', 'owed', 'renew']);
  b.clients[2].past = true;
  assert.ok(!P.toDo(b, day).some(t => t.client.id === 'c'));
});

test('sample data hangs together on any day of the year', () => {
  for (const d of ['2026-12-24', '2027-01-01', '2028-02-29', '2027-03-31']) {
    const b = P.sampleBook(d);
    assert.deepEqual(P.readBook(JSON.parse(JSON.stringify(b))), b);
    assert.deepEqual(b.clients.map(x => P.punchCard(b, x.id).left), [5, 7, 1, 3, 6, 6, 9, 2]);
    assert.equal(P.runsOn(b, d).filter(r => r.status === 'done').length >= 2, true);
    assert.equal(P.runsOn(b, d).filter(r => r.status === 'booked').length, 4);
    for (const r of P.runsOn(b, d)) assert.deepEqual(P.clashes(b, r), []);
    assert.ok(b.clients.every(x => /555-01\d\d$/.test(x.phone)));
  }
});

test('a backup is rebuilt field by field', () => {
  assert.throws(() => P.readBook({ clients: [] }));
  assert.throws(() => P.readBook({ format: P.FORMAT, version: 2 }));
  const b = book();
  b.clients[0].evil = 1;
  b.clients.push({ id: '"><img>', name: 'x' }, { ...b.clients[0] });
  b.packs = [pack('p', 'nobody', 4, 1, day), pack('q', 'a', 4, -5, day)];
  b.costs = [{ id: 'c', date: '2026-02-31', kind: 'gas', amount: 5 }];
  const r = P.readBook(b);
  assert.equal(r.clients.length, 3);
  assert.ok(!('evil' in r.clients[0]));
  assert.deepEqual([r.packs, r.costs], [[], []]);
});

test('files for a spreadsheet are quoted and never run as formulas', () => {
  assert.equal(P.csv([['a,b', 'say "hi"', '=1+1', '-5.00', '-x']]), `"a,b","say ""hi""",'=1+1,-5.00,'-x`);
  const b = P.sampleBook(day), rows = P.exportsFor.money(b).split('\r\n');
  assert.equal(rows.length, 1 + b.packs.filter(p => p.paid).length + b.costs.length);
  assert.match(rows[0], /^Date,/);
  assert.ok(P.exportsFor.clients(b).includes('Biscuit') && P.exportsFor.runs(b) && P.exportsFor.miles(b));
});

test('text links carry the whole message', () => {
  const [d] = book().clients;
  assert.equal(P.phoneDigits('561.555.0110'), '+15615550110');
  assert.ok(decodeURIComponent(P.textLink(d.phone, P.messages.way(d, 'Power Paws'))).startsWith('sms:+15615550110?&body=Hi Jo!'));
  assert.equal(P.messages.recap(d, 'Power Paws', { minutes: 20, effort: 'Easy trot', note: 'Good boy' }, 0),
    'Dog a did great today! 20 minutes on the slatmill, pace: easy trot. Good boy. That was the last run on the plan. Want me to set up the next one? – Power Paws 🐾');
});

test('clearing the pretend dogs keeps anything real that was added early', () => {
  const b = P.sampleBook(day);
  b.settings.goal = 5;
  b.clients.push({ ...b.clients[0], id: 'mine', name: 'Real' });
  b.packs.push(pack('mp', 'mine', 4, 20000, day), pack('mq', b.clients[0].id, 4, 20000, day));
  const f = P.freshBook(b, true);
  assert.deepEqual([f.clients.map(d => d.name), f.packs.map(p => p.id), f.runs, f.sample, f.settings.goal], [['Real'], ['mp'], [], false, 5]);
  assert.equal(P.freshBook(b, false).clients.length, 0);
});

test('one pasted line becomes street, city, state and ZIP', () => {
  const as = l => Object.values(P.splitAddress(l));
  assert.deepEqual(as('12 Oak St, Jupiter, FL 33458'), ['12 Oak St', 'Jupiter', 'FL', '33458']);
  assert.deepEqual(as('12 Oak St, Apt 4, West Palm Beach, Florida 33401-1234, USA'), ['12 Oak St, Apt 4', 'West Palm Beach', 'FL', '33401-1234']);
  assert.deepEqual(as('12 Oak St\nJupiter FL 33458'), ['12 Oak St', 'Jupiter', 'FL', '33458']);
  assert.deepEqual(as('12 Oak St, Jupiter, FL, 33458'), ['12 Oak St', 'Jupiter', 'FL', '33458']);
  assert.deepEqual(as('12 Oak St, Wellington'), ['12 Oak St', 'Wellington', '', '']);
  assert.deepEqual(as('12 Oak St'), ['12 Oak St', '', '', '']);
  assert.deepEqual(as(''), ['', '', '', '']);
});

test('the route link visits every remaining home once, in order', () => {
  const b = book();
  b.settings.home = '1 Garage Way, Lake Worth, FL';
  b.runs = [run('1', 'a', day, '09:00', 'booked'), run('2', 'b', day, '09:20', 'booked'), run('3', 'c', day, '11:00', 'booked'), run('0', 'c', day, '08:00', 'done')];
  const [link, more] = P.routeLinks(b, day), q = new URL(link).searchParams;
  assert.equal(more, undefined);
  assert.deepEqual([q.get('origin'), q.get('waypoints'), q.get('destination')], ['1 Garage Way, Lake Worth, FL', '1 Oak, Jupiter, FL 33458', '2 Elm, Jupiter, FL 33458']);
  const legs = P.routeLinks(b, day, 1).map(l => new URL(l).searchParams);
  assert.deepEqual([legs.length, legs[1].get('origin')], [2, '1 Oak, Jupiter, FL 33458']);
  assert.deepEqual(P.routeLinks(b, '2030-01-01'), []);
});

test('a client list copied from Excel turns into dogs', () => {
  const b = book();
  const a = P.readList('Pet Name\tOwner\tCell\tFull Address\tRabies\nBella\tKim Ray\t561-555-0123\t"9 Pine Rd, Jupiter, FL 33458"\t6/1/2027\nDog a\tJo Lee\t\t\t\n\tNobody\t\t\t', b);
  assert.deepEqual([a.clients.length, a.repeats, a.skipped], [1, 1, 1]);
  assert.deepEqual([a.clients[0].name, a.clients[0].address, a.clients[0].area, a.clients[0].zip, a.clients[0].proofs.rabies], ['Bella', '9 Pine Rd', 'Jupiter', '33458', '2027-06-01']);
  const c = P.readList('Max,Pug,Al,5615550100,7 Elm,Boca Raton,FL,33431', b).clients[0];
  assert.deepEqual([c.name, c.address, c.area, c.zip], ['Max', '7 Elm', 'Boca Raton', '33431']);
  b.clients.push(...a.clients);
  assert.deepEqual(P.readBook(b).clients, b.clients);
});

test('each preset is its own business: own key, own format, own sample', () => {
  assert.notEqual(P.STORAGE_KEY, M.STORAGE_KEY);
  assert.throws(() => M.readBook(P.sampleBook(day)));
  for (const d of ['2026-12-24', '2028-02-29']) {
    const b = M.sampleBook(d);
    assert.deepEqual(M.readBook(JSON.parse(JSON.stringify(b))), b);
    assert.deepEqual(b.clients.map(c => M.punchCard(b, c.id).left), [5, 1, 3, 7, 2, 2, 6, 1]);
    for (const r of M.runsOn(b, d)) assert.deepEqual(M.clashes(b, r), []);
    assert.ok(b.clients.every(c => M.proofReport(c, d).canBoard));
    assert.ok(M.toDo(b, d).every(t => t.kind !== 'proof' && !/\bruns?\b/.test(t.text)));
  }
  for (const [name, p] of [['Power Paws', powerPaws], ['music', music]]) {
    const ids = p.plans.map(x => x.id);
    for (const id of ['single', p.starter, p.usual]) assert.ok(ids.includes(id), `${name}: ${id}`);
  }
});

test('a typed breed or instrument finds its portrait', () => {
  const says = (find, list) => list.map(x => find(x)?.name);
  assert.deepEqual(says(breedOf, ['lab', 'Black Lab mix', 'french bulldog', 'BULLDOG', 'Collie', 'mystery', '']), ['Labrador Retriever', 'Black Lab', 'French Bulldog', 'English Bulldog', 'Border Collie', undefined, undefined]);
  assert.deepEqual(says(instrumentOf, ['guitar', 'electric guitar', 'bass guitar', 'alto sax', 'singing', 'theremin']), ['Acoustic Guitar', 'Electric Guitar', 'Bass Guitar', 'Saxophone', 'Voice', undefined]);
  for (const [list, draw, colors] of [[BREEDS, dogFace, powerPaws.colors], [INSTRUMENTS, instrumentFace, music.colors]])
    for (const k of [...list, { name: 'unknown' }]) for (const coat of ['', colors[0][0]]) assert.doesNotMatch(draw({ kind: k.name, coat }), /undefined|NaN/, k.name);
});

test('the workbook lines up: every formula reads the column it means to', () => {
  for (const [p, desk] of [[powerPaws, P], [music, M]]) {
    const b = desk.sampleBook(day), list = sheets(p, b, day), by = Object.fromEntries(list.map(s => [s.name, s]));
    const clients = by[p.words.Clients], heads = clients.rows[0].map(c => c.v), at = h => column(heads.indexOf(h));
    for (const s of list.filter(x => x.table)) for (const row of s.rows) assert.ok(row.length <= s.rows[0].length, s.name);
    const first = clients.rows[1], cell = h => first[heads.indexOf(h)], V = p.words.Visits;
    assert.ok(cell(`${V} left`).f.includes(`${at(`${V} bought`)}2-${at(`${V} done`)}2`));
    assert.equal(cell(`${V} left`).v, desk.punchCard(b, b.clients.find(c => c.name === first[0]).id).left);
    assert.match(cell('House no.').v, /^\d+$/);
    const finder = by['Address finder'].rows, house = finder.find(x => x[0]?.v === 'House number');
    assert.ok(house[1].f.includes(`$${at('House no.')}$2`));
    assert.ok(finder.find(x => x[0]?.v === `${V} left`)[1].f.includes(`$${at(`${V} left`)}$2`));
    assert.equal(new TextDecoder().decode(workbook(p, b, day).slice(0, 2)), 'PK');
  }
});
