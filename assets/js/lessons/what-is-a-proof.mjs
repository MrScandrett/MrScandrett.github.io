// "What Is a Proof?" (lessons/mathematics/foundations/what-is-a-proof.html)
// Lean's replies were recorded by scripts/build/build-proof-lesson.mjs; nothing here talks to a server.
import { PROOFS, FAKE, CAREFUL, LEAN_VERSION } from './what-is-a-proof-data.mjs';
import * as C from './what-is-a-proof-core.mjs';

const $ = (s) => document.querySelector(s);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const button = (text, className = 'wp-btn') => { const b = el('button', className, text); b.type = 'button'; return b; };
const press = (group, on) => group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
const num = (n) => n.toLocaleString('en-US');

/* ── Lab 1: a pattern that looks true ────────────────────────────── */
const LAST = 44;
const cells = Array.from({ length: LAST + 1 }, (_, n) => { const c = el('li', '', String(n)); $('#wp-cells').append(c); return c; });
let tested = 0;
function testNext() {
  const n = tested, value = C.pattern(n), factor = C.smallestFactor(value), prime = factor === value;
  tested += 1;
  cells[n].className = prime ? 'is-prime' : 'is-broken';
  cells[n].textContent = prime ? `${n} ✓` : `${n} ✗`;
  const sum = `n = ${n}: ${n} × ${n} + ${n} + 41 = ${num(value)}.`;
  $('#wp-result').textContent = prime
    ? `${sum} Prime! ${tested === 1 ? 'That is 1 for 1.' : n < 40 ? `That is ${tested} for ${tested}.` : ''}`
    : `${sum} Not prime: it is ${factor} × ${value / factor}. ${n === 40 ? 'After 40 successes in a row, the rule is broken.' : ''}`;
  $('#wp-one').disabled = $('#wp-ten').disabled = tested > LAST;
  return prime;
}
$('#wp-one').addEventListener('click', testNext);
$('#wp-ten').addEventListener('click', () => { for (let i = 0; i < 10 && tested <= LAST; i++) if (!testNext()) break; });
$('#wp-clear').addEventListener('click', () => {
  tested = 0;
  cells.forEach((c, n) => { c.className = ''; c.textContent = String(n); });
  $('#wp-one').disabled = $('#wp-ten').disabled = false;
  $('#wp-result').textContent = 'Nothing tested yet.';
});

/* ── Lab 2: build a proof ────────────────────────────────────────── */
const sessions = new Map(PROOFS.map((p) => [p.id, C.createSession(p)]));
let session = sessions.get(PROOFS[0].id);
let reply = null;

for (const p of PROOFS) {
  const b = button(p.tab);
  b.value = p.id;
  b.setAttribute('aria-pressed', String(p === PROOFS[0]));
  $('#wp-tabs').append(b);
}
$('#wp-tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  press(e.currentTarget, b);
  session = sessions.get(b.value);
  reply = null;
  render();
});

function goalCard(goal, index, count, fresh) {
  const card = el('div', 'wp-goal');
  if (count > 1) card.append(el('p', 'wp-goal-count', `Goal ${index + 1} of ${count}`));
  card.append(el('p', 'wp-label', 'What we know'));
  const list = el('ul', 'wp-know');
  for (const fact of goal.know) {
    const item = el('li');
    item.append(el('code', '', fact));
    if (fresh.includes(fact)) { item.className = 'is-new'; item.append(el('span', 'wp-new', 'new')); }
    list.append(item);
  }
  if (!goal.know.length) list.append(el('li', 'wp-none', 'Nothing yet'));
  card.append(list, el('p', 'wp-label', 'Still to show'));
  const show = el('p', 'wp-show');
  show.append(el('code', '', goal.show));
  card.append(show);
  return card;
}

const SAID = {
  forward: '✓ Lean accepts it, and the proof moves forward.',
  detour: '↩ Lean accepts it, but it doesn’t help.',
  rejected: '✗ Lean rejects it.',
};
function render() {
  const { proof, step, done, detour } = session;
  $('#wp-method').textContent = proof.method;
  $('#wp-claim').textContent = proof.claim;
  $('#wp-meaning').textContent = proof.meaning;
  $('#wp-progress').textContent = done ? 'Proof complete' : `Move ${step + 1} of ${proof.steps.length}`;

  const goals = session.goals;
  $('#wp-state').replaceChildren(...(goals.length
    ? goals.map((g, i) => goalCard(g, i, goals.length, session.fresh))
    : [el('p', 'wp-done', 'No goals left. Lean has checked every step, and the claim is proved.')]));

  const box = $('#wp-reply');
  box.replaceChildren();
  box.dataset.kind = reply?.kind || '';
  if (reply) {
    box.append(el('strong', '', SAID[reply.kind]), el('p', '', reply.move.then));
    if (reply.move.error) {
      const more = el('details');
      more.append(el('summary', '', 'Lean’s exact words'), el('pre', 'wp-code', reply.move.error));
      box.append(more);
    }
  }

  const choices = $('#wp-choices');
  choices.replaceChildren();
  if (detour) {
    const back = button('Take that move back', 'wp-btn wp-main');
    back.addEventListener('click', () => { session.undo(); reply = null; render(); $('#wp-ask').focus(); });
    choices.append(back);
  } else if (!done) {
    const options = proof.steps[step];
    for (const i of C.choiceOrder(proof.id, step, options.length)) {
      const b = button('', 'wp-choice');
      b.append(el('span', '', options[i].say), el('code', '', options[i].lean));
      if (reply?.kind === 'rejected' && reply.move === options[i]) b.classList.add('was-rejected');
      b.addEventListener('click', () => choose(i));
      choices.append(b);
    }
  }
  $('#wp-ask').textContent = detour ? 'This is a dead end' : done ? 'You did it' : 'What is your next move?';
  $('#wp-undo').disabled = !step && !detour;
  $('#wp-hint').disabled = done || Boolean(detour);
  $('#wp-again').disabled = !step && !detour;

  const moves = session.moves;
  $('#wp-moves').replaceChildren(...moves.map((m) => { const li = el('li', '', m.say); li.append(el('code', '', m.lean)); return li; }));
  $('#wp-sofar').hidden = !moves.length;
  $('#wp-full').hidden = !done;
  if (done) { $('#wp-source').textContent = proof.source; $('#wp-editor').href = C.editorLink(proof.source); }
}
function choose(i) {
  reply = session.choose(i);
  render();
  $('#wp-ask').focus({ preventScroll: true });
}
$('#wp-hint').addEventListener('click', () => choose(0));
$('#wp-undo').addEventListener('click', () => { session.undo(); reply = null; render(); });
$('#wp-again').addEventListener('click', () => { session.restart(); reply = null; render(); });
render();

/* ── The dominoes picture: odd numbers as L-shaped layers ────────── */
const NS = 'http://www.w3.org/2000/svg', SIZE = 8;
const dots = [];
for (let row = 0; row < SIZE; row++) for (let col = 0; col < SIZE; col++) {
  const layer = Math.max(row, col), dot = document.createElementNS(NS, 'circle');
  for (const [k, v] of Object.entries({ cx: col * 20 + 10, cy: (SIZE - 1 - row) * 20 + 10, r: 7 })) dot.setAttribute(k, v);
  dot.dataset.layer = layer;
  $('#wp-square').append(dot);
  dots.push(dot);
}
function showSquare() {
  const n = Number($('#wp-n').value), odds = Array.from({ length: n }, (_, i) => 2 * i + 1);
  for (const d of dots) {
    const layer = Number(d.dataset.layer);
    d.setAttribute('class', layer >= n ? 'is-off' : layer === n - 1 ? 'is-last' : layer % 2 ? 'is-odd' : 'is-even');
  }
  $('#wp-n-say').textContent = n;
  $('#wp-sum').textContent = `${odds.join(' + ')} = ${n * n} = ${n} × ${n}`;
}
$('#wp-n').addEventListener('input', showSquare);
showSquare();

/* ── Lab 3: find the broken line ─────────────────────────────────── */
const fakeList = $('#wp-fake');
FAKE.forEach((f, i) => {
  const li = el('li'), b = button('', 'wp-line');
  b.append(el('span', 'wp-line-math', f.line), el('span', 'wp-line-why', f.why));
  b.addEventListener('click', () => {
    b.dataset.verdict = f.error ? 'broken' : 'fine';
    const out = $('#wp-fake-say');
    out.replaceChildren();
    if (!f.error) {
      out.append(el('p', '', i ? `✓ Lean accepts line ${i + 1}. It does follow from the lines before it. Keep looking.` : '✓ Line 1 is where we start, so there is nothing to check. We are allowed to choose two equal numbers.'));
      return;
    }
    out.append(
      el('p', '', `✗ Line ${i + 1} is the broken one. Lean won’t accept it until you show one more thing:`),
      el('pre', 'wp-code', f.error.split('\n').at(-1)),
      el('p', '', 'In words: show that a − b isn’t 0. But a and b are equal, so a − b is 0. Line 5 divides by zero in disguise. Every line after it follows correctly, but from something false.'),
    );
  });
  li.append(b);
  fakeList.append(li);
});

/* ── Recorded snippets, and the handout version of the proofs ────── */
$('#wp-sorry').textContent = `${CAREFUL.sorry.source}\n\n-- Lean says:  ${CAREFUL.sorry.reply}`;
$('#wp-typo').textContent = `${CAREFUL.typo.source}\n\n-- Lean says:  nothing. It accepts this.`;
$('#wp-version').textContent = LEAN_VERSION;
$('#wp-print').append(...PROOFS.map((p) => {
  const part = el('div', 'wp-print-proof'), list = el('ol');
  for (const [move] of p.steps) list.append(el('li', '', `${move.say}. ${move.then}`));
  part.append(el('h3', '', `${p.claim} (${p.method})`), list);
  return part;
}));

/* ── Check yourself ──────────────────────────────────────────────── */
for (const q of document.querySelectorAll('.wp-q')) q.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  press(q, b);
  q.querySelector('output').textContent = `${b.hasAttribute('data-right') ? '✓ Yes.' : '✗ Not quite.'} ${b.dataset.say}`;
});
