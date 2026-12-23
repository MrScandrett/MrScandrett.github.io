import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('lessons/computer-science/security/digital-privacy.html');
const model = read('assets/js/lessons/digital-privacy-model.js');
const js = read('assets/js/lessons/digital-privacy.js');
(0, eval)(model);
const M = globalThis.DigitalPrivacyModel;

function page() {
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/lesson' });
  dom.window.eval(model);
  dom.window.eval(js);
  const doc = dom.window.document;
  const get = id => doc.getElementById(id);
  const choose = (name, value) => doc.querySelector(`input[name="${name}"][value="${value}"]`).click();
  return { dom, doc, get, choose, click: id => get(id).click() };
}

/* ---- the rules ---- */
test('guessing model: human patterns fall, random length wins', () => {
  const stolen = (recipe, size) => M.averageSeconds(M.space(recipe, size), M.RATES.stolen);
  assert.ok(stolen('pattern') < 1);
  assert.ok(stolen('words', 4) < 86400, 'four words fall within a day to a stolen file');
  assert.ok(stolen('words', 6) > 1e4 * 31557600);
  assert.ok(stolen('chars', 15) > 1e4 * 31557600);
  assert.equal(M.duration(M.averageSeconds(M.space('known'), M.RATES.login)), '10 hours');
  assert.equal(M.duration(1380), '23 minutes');
  assert.equal(M.duration(60), '1 minute');
});
test('leak model: only different passwords plus a second step on email hold the damage to one', () => {
  for (const strategy of ['reuse', 'variation', 'unique']) {
    for (const second of [false, true]) {
      assert.equal(M.worstCase(strategy, second) === 1, strategy === 'unique' && second);
    }
  }
  assert.equal(M.openedCount(M.spread('unique', false, 'game')), 1);
  assert.equal(M.openedCount(M.spread('unique', false, 'email')), 6);
  assert.equal(M.spread('unique', true, 'email').email, 'held');
});
test('messages: fair mix, one best action, and addresses that match the verdict', () => {
  const actions = M.ACTIONS.map(([id]) => id);
  const score = M.tally(M.MESSAGES.map(m => M.judge(m, m.best)));
  assert.deepEqual([score.traps, score.trapsHandled, score.real, score.realHandled], [5, 5, 5, 5]);
  assert.deepEqual([...new Set(M.MESSAGES.map(m => m.best))].sort(), [...actions].sort());
  for (const message of M.MESSAGES) {
    assert.ok(actions.includes(message.best) && message.safe.every(a => actions.includes(a) && a !== message.best));
    if (message.trap) assert.ok(!['use', 'optout'].some(a => message.best === a || message.safe.includes(a)), message.title);
    for (const address of [message.link?.to, message.from.includes('@') && message.from].filter(Boolean)) {
      assert.match(M.owner(address), /^[a-z-]+\.example$/, 'only reserved addresses');
    }
    if (message.link && message.from.includes('@') && !message.trap) assert.equal(M.owner(message.from), M.owner(message.link.to));
  }
  assert.equal(M.owner('help@lakeside-school.login-check.example'), 'login-check.example');
  // Always choosing the most suspicious answer must not score full marks.
  assert.ok(M.tally(M.MESSAGES.map(m => M.judge(m, 'report'))).realHandled < 5);
});
test('apps can be set exactly, and posts have a best answer of five', () => {
  for (const app of M.APPS) {
    const need = Object.fromEntries(Object.entries(app.asks).map(([id, ask]) => [id, ask.need]));
    assert.equal(M.reviewApp(app, need).done, true);
    for (const [id, ask] of Object.entries(app.asks)) if (ask.need) assert.ok(ask.breaks, app.name + ' ' + id);
  }
  assert.equal(M.mostPublicPosts(), 5);
  assert.equal(M.revealed(M.POSTS.map(p => p.id)).length, M.FACTS.length);
});
test('reset plan starts with email and never suggests more than three', () => {
  assert.deepEqual(M.startWith([]), []);
  assert.equal(M.startWith(['reuse', 'email'])[0], 'email');
  const all = M.startWith(M.SIGNS.map(s => s.id));
  assert.equal(new Set(all).size, 3);
  for (const sign of M.SIGNS) for (const id of sign.first) assert.ok(M.TASKS.some(t => t.id === id));
});

test('login codes match the published RFC 6238 values, and only a fresh matching code is accepted', () => {
  const secret = '12345678901234567890';
  for (const [time, code] of [[59, '94287082'], [1111111109, '07081804'], [1111111111, '14050471'], [1234567890, '89005924'], [2000000000, '69279037'], [20000000000, '65353130']]) {
    assert.equal(M.loginCode(secret, time, 8), code);
  }
  for (const time of [1.8e9, 1.8e9 + 29, 1.9e9 + 7]) {
    const accepted = M.CODE_TRIES.filter(t => M.acceptsCode(M.SITE_SECRET, time, M.loginCode(t.secret, time - t.lag))).map(t => t.id);
    assert.deepEqual(accepted, ['normal', 'offline']);
  }
});
test('second steps: only a passkey with a backup survives everything', () => {
  const survived = (method, backup) => M.EVENTS.filter(e => M.holds(method, backup, e.id).ok).length;
  for (const [method] of M.METHODS) for (const backup of [false, true]) {
    assert.equal(survived(method, backup) === 4, method === 'passkey' && backup);
  }
  M.MOVES.forEach((move, i) => {
    assert.equal(M.tryMove(i, move.id).ok, true);
    if (i) assert.ok(M.tryMove(0, move.id).why);
  });
});

/* ---- the page ---- */
test('passwords: predict, reveal, then build to the goal', () => {
  const { dom, doc, get, choose, click } = page();
  assert.doesNotMatch(get('dp-picks').textContent, /Guessed in/);
  doc.querySelector('.dp-pick').click();
  assert.equal(doc.querySelectorAll('.dp-pick[data-revealed]').length, 3);
  assert.match(get('dp-pick-result').textContent, /six random words/);
  assert.match(get('dp-example').textContent, /^[\w-]{10}$/);
  assert.match(get('dp-password-result').textContent, /Not there yet/);
  get('dp-length').value = '20';
  get('dp-length').dispatchEvent(new dom.window.Event('input'));
  assert.match(get('dp-example').textContent, /^[\w-]{20}$/);
  assert.match(get('dp-password-result').textContent, /Goal reached/);
  const old = get('dp-example').textContent;
  click('dp-generate');
  assert.notEqual(get('dp-example').textContent, old);
  choose('dp-recipe', 'words');
  assert.equal(get('dp-example').textContent.split(' ').length, 3);
  choose('dp-recipe', 'chars');
  assert.equal(get('dp-length').value, '20');
  dom.window.close();
});
test('one leak: tapping an account shows the damage, and the goal can be reached', () => {
  const { dom, doc, get, choose, click } = page();
  const open = () => doc.querySelectorAll('.dp-account[data-exposed=true]').length;
  const [game, email] = doc.querySelectorAll('.dp-account');
  game.click();
  assert.equal(open(), 6);
  choose('dp-strategy', 'unique');
  assert.equal(open(), 1);
  assert.doesNotMatch(get('dp-leak-result').textContent, /Goal reached/);
  email.click();
  assert.equal(open(), 6);
  click('dp-second-step');
  assert.equal(open(), 0);
  assert.match(get('dp-leak-result').textContent, /Goal reached/);
  assert.match(get('dp-vault-badge').textContent, /1 of 6/);
  click('dp-restore');
  assert.equal(email.getAttribute('aria-pressed'), 'false');
  dom.window.close();
});
test('codes and keys: all three activities respond and can be solved', () => {
  const { dom, doc, get, choose, click } = page();
  click('dp-tab-keys');
  assert.equal(get('dp-phone-code').textContent, get('dp-site-code').textContent);
  click('dp-code-send');
  assert.match(get('dp-code-result').textContent, /accepted/);
  choose('dp-code-try', 'slow');
  assert.notEqual(get('dp-phone-clock').textContent, get('dp-site-clock').textContent);
  assert.doesNotMatch(get('dp-code-result').textContent, /accepted|refused/);
  click('dp-code-send');
  assert.match(get('dp-code-result').textContent, /refused/);
  choose('dp-key-mode', 'events');
  assert.equal(get('dp-keys-codes').hidden, true);
  doc.querySelectorAll('.dp-event').forEach(card => card.click());
  assert.match(get('dp-keys-badge').textContent, /2 of 4/);
  choose('dp-method', 'passkey');
  assert.match(get('dp-keys-badge').textContent, /3 of 4/);
  click('dp-backup');
  assert.match(get('dp-event-result').textContent, /^All four/);
  choose('dp-key-mode', 'move');
  get('dp-moves').firstChild.click();
  assert.match(get('dp-move-result').textContent, /Locked out/);
  for (const move of M.MOVES) [...get('dp-moves').children].find(b => b.textContent === move.text).click();
  assert.match(get('dp-move-result').textContent, /Moved safely/);
  dom.window.close();
});
test('real or fake: evidence, results and retrying only the misses', () => {
  const { dom, doc, get, click } = page();
  const press = action => get('dp-message-options').querySelector(`[data-action=${action}]`).click();
  assert.equal(doc.querySelector('.dp-evidence-detail').hidden, true);
  doc.querySelector('.dp-inspect').click();
  assert.match(doc.querySelector('.dp-evidence-detail').textContent, /Owner: brightbeats\.example/);
  M.MESSAGES.forEach((message, i) => {
    press(i === 1 ? 'use' : message.best);
    assert.match(get('dp-message-feedback').textContent, i === 1 ? /That was a trap/ : /Trap avoided|Good call/);
    click('dp-message-next');
  });
  assert.match(get('dp-message-title').textContent, /4 of 5 traps avoided · 5 of 5 real/);
  click('dp-message-next');
  assert.equal(get('dp-message-count').textContent, '1 / 1');
  press('check');
  assert.match(get('dp-message-feedback').textContent, /^Safe\./);
  click('dp-message-next');
  assert.match(get('dp-message-title').textContent, /5 of 5 traps/);
  assert.equal(get('dp-message-next').disabled, true);
  click('dp-message-reset');
  assert.equal(get('dp-message-count').textContent, '1 / 10');
  dom.window.close();
});
test('apps and posts: both puzzles respond and can be solved', () => {
  const { dom, doc, get, choose, click } = page();
  assert.match(get('dp-permission-result').textContent, /more than it needs/);
  M.APPS.forEach((app, i) => {
    get('dp-app-list').children[i].click();
    for (const [id, ask] of Object.entries(app.asks)) choose('dp-perm-' + id, ask.need);
  });
  assert.match(get('dp-permission-result').textContent, /All three/);
  choose('dp-perm-mic', 0);
  assert.match(get('dp-permission-result').textContent, /can’t hear you/);
  choose('dp-data-mode', 'posts');
  assert.equal(get('dp-apps').hidden, true);
  assert.equal(doc.querySelectorAll('#dp-facts [data-state=open]').length, 4);
  for (const id of ['team', 'stop', 'dog']) doc.querySelector(`#dp-posts input[value=${id}]`).click();
  assert.match(get('dp-posts-result').textContent, /^Solved/);
  doc.querySelector('#dp-posts input[value=book]').click();
  assert.match(get('dp-posts-result').textContent, /hid more/);
  click('dp-data-reset');
  assert.equal(doc.querySelectorAll('#dp-posts input:checked').length, 8);
  dom.window.close();
});
test('reset plan reorders, keeps ticks, and stores nothing', () => {
  const { dom, doc, get, click } = page();
  const lastSign = doc.querySelectorAll('#dp-signs input')[4];
  doc.querySelector('#dp-checklist input').click();
  lastSign.click();
  assert.match(get('dp-checklist').firstChild.textContent, /Start here.*unused accounts/);
  assert.equal(get('dp-plan-count').textContent, '1 of 10 complete');
  doc.querySelectorAll('#dp-checklist input:not(:checked)').forEach(input => input.click());
  assert.equal(get('dp-plan-progress').value, 10);
  assert.equal(dom.window.localStorage.length, 0);
  assert.ok(get('dp-plan').closest('[data-memory-ignore]'), 'Save answers must skip the workspace');
  click('dp-plan-reset');
  assert.equal(get('dp-plan-progress').value, 0);
  assert.equal(doc.querySelectorAll('#dp-signs input:checked').length, 0);
  dom.window.close();
});
test('tab keyboard navigation and print action', () => {
  const { dom, get, click } = page();
  const key = (id, name) => get(id).dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: name, bubbles: true }));
  key('dp-tab-password', 'ArrowRight');
  assert.equal(get('dp-tab-vault').getAttribute('aria-selected'), 'true');
  assert.equal(get('dp-password').hidden, true);
  key('dp-tab-vault', 'End');
  assert.equal(get('dp-plan').hidden, false);
  let called = false;
  dom.window.print = () => { called = true; };
  click('dp-print');
  assert.equal(called, true);
  assert.equal(dom.window.document.body.classList.contains('dp-print-plan'), true);
  dom.window.dispatchEvent(new dom.window.Event('afterprint'));
  assert.equal(dom.window.document.body.classList.contains('dp-print-plan'), false);
  dom.window.close();
});
