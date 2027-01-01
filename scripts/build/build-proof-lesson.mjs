// Records the proofs for lessons/mathematics/foundations/what-is-a-proof.html.
// Every move a student can choose, right or wrong, is run through Lean here, and Lean's own reply is saved.
// The page only replays the recording, so visitors and the deploy never need Lean.
//
//   npm run build:proofs              run Lean and write assets/js/lessons/what-is-a-proof-data.mjs
//   npm run build:proofs -- --check   fail if the recording no longer matches what Lean says
//
// Needs elan, the Lean version manager (brew install elan-init). Uses nothing outside core Lean: no Mathlib.
// The version is pinned because its wording is part of the recording; raise it on purpose, then reread the replies.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LEAN = '+leanprover/lean4:v4.37.1';
const OUT = fileURLToPath(new URL('../../assets/js/lessons/what-is-a-proof-data.mjs', import.meta.url));

// In each step the first choice is the one that moves the proof forward. `then` explains what happened.
const PROOFS = [
  {
    id: 'even', tab: 'Even + even', method: 'Direct proof',
    claim: 'If you add two even numbers, the answer is always even.',
    meaning: '“Even” means “2 times some whole number”. That definition is all we need.',
    defs: 'def IsEven (n : Nat) : Prop := ∃ k, n = 2 * k',
    statement: 'theorem even_add_even (a b : Nat) (ha : IsEven a) (hb : IsEven b) : IsEven (a + b)',
    steps: [
      [
        { say: 'Use the meaning of “a is even”: call its half j', lean: 'obtain ⟨j, hj⟩ := ha', then: 'Now we know exactly what a looks like: it is 2 × j.' },
        { say: 'Try an example: 2 + 4 is even', lean: 'have example_1 : IsEven (2 + 4) := ⟨3, rfl⟩', then: 'That is true, and Lean adds it to the list. But look at the goal: it hasn’t changed. One example says nothing about every a and b.' },
        { say: 'It’s obvious. Ask Lean to finish', lean: 'omega', then: 'Lean’s arithmetic helper doesn’t know what “IsEven” means yet. “Obvious” isn’t a reason.' },
      ],
      [
        { say: 'Do the same for b: call its half k', lean: 'obtain ⟨k, hk⟩ := hb', then: 'Both numbers are now written as 2 × something.' },
        { say: 'Do the same for b: call its half j too', lean: 'obtain ⟨j, hk⟩ := hb', then: 'You used the name j twice. Lean keeps them apart by marking the old one j✝, because a and b may have different halves. On paper this slip would quietly say that a and b are equal. Use a new letter.' },
        { say: 'Replace b with the word “even”', lean: 'rw [hb]', then: 'You can only swap two things that are equal. “b is even” is a fact about b, not an equation.' },
      ],
      [
        { say: 'Claim that half of a + b is j + k', lean: 'refine ⟨j + k, ?_⟩', then: 'To show a + b is even, name its half. Now the goal is a plain equation.' },
        { say: 'Claim that half of a + b is j × k', lean: 'refine ⟨j * k, ?_⟩', then: 'Lean lets you claim it, but then you owe it a proof of the new goal, and that goal is false for most numbers. Try j = 1 and k = 3.' },
        { say: 'Claim that half of a + b is a + b', lean: 'refine ⟨a + b, ?_⟩', then: 'Read the new goal. A number equals twice itself only when it is 0, so this is a dead end.' },
      ],
      [
        { say: 'Swap a for 2 × j, and b for 2 × k', lean: 'rw [hj, hk]', then: 'The goal now uses only j and k.' },
        { say: 'Say both sides are the same already', lean: 'rfl', then: 'Lean can’t see that yet. Nothing in the goal says what a and b are.' },
        { say: 'Use the fact about a', lean: 'exact hj', then: 'That fact is true, but it isn’t the thing we have to show.' },
      ],
      [
        { say: 'Finish with arithmetic', lean: 'omega', then: '2j + 2k and 2(j + k) are equal for every j and k. Nothing is left to show.' },
        { say: 'Use the fact about b', lean: 'exact hk', then: 'That fact is about b alone. The goal is about the total.' },
        { say: 'Try an example: j = 1, k = 2', lean: 'have example_2 : 2 * 1 + 2 * 2 = 2 * (1 + 2) := rfl', then: 'True again, and no help again. The goal is still there, because it is about every j and k.' },
      ],
    ],
  },
  {
    id: 'biggest', tab: 'No biggest number', method: 'Proof by contradiction',
    claim: 'There is no biggest whole number.',
    meaning: 'We can’t check every number, so we do something sneaky. We suppose there is a biggest one, and show that this leads to nonsense.',
    defs: '',
    statement: 'theorem no_biggest : ¬ ∃ m : Nat, ∀ n : Nat, n ≤ m',
    steps: [
      [
        { say: 'Suppose there is a biggest number', lean: 'intro h', then: 'The goal is now “False”. We have to show that our assumption breaks something.' },
        { say: 'Name a huge number: one million', lean: 'exact ⟨1000000, by omega⟩', then: 'A huge number doesn’t help. We need to show that none of them is the biggest.' },
        { say: 'Let the computer check every number', lean: 'decide', then: 'There are endless numbers to check, so a computer can’t simply try them all.' },
      ],
      [
        { say: 'Give that biggest number a name: m', lean: 'obtain ⟨m, hm⟩ := h', then: 'hm says that every number n is at most m. That is a very strong claim, so it should be easy to break.' },
        { say: 'Say it’s nonsense already', lean: 'omega', then: 'It is nonsense, but we haven’t shown why. Lean wants the reason.' },
        { say: 'Use the assumption on one million', lean: 'have big := h 1000000', then: 'We can’t use it on a number yet. First we need a name for the biggest number.' },
      ],
      [
        { say: 'Ask about the number m + 1', lean: 'have oops := hm (m + 1)', then: 'If m is the biggest, then m + 1 must be at most m. That can’t be right!' },
        { say: 'Ask about the number m', lean: 'have oops := hm m', then: 'm is at most m. True, but not surprising. We need something that breaks.' },
        { say: 'Ask about the number 0', lean: 'have oops := hm 0', then: '0 is at most m. True, and no problem for anyone. We need something that breaks.' },
      ],
      [
        { say: 'Point out that m + 1 ≤ m is impossible', lean: 'omega', then: 'The assumption led to nonsense, so it was wrong. There is no biggest number.' },
        { say: 'Say that m + 1 ≤ m is what we wanted', lean: 'exact oops', then: 'Close, but the goal is “False”. You still have to say why m + 1 ≤ m can’t happen.' },
        { say: 'Say both sides are the same', lean: 'rfl', then: 'There are no two sides here. The goal is “False”.' },
      ],
    ],
  },
  {
    id: 'pattern', tab: 'Break the pattern', method: 'Counterexample',
    claim: 'It is not true that n × n + n + 41 is always prime.',
    meaning: 'This is the rule from Lab 1. To prove that a rule fails, one bad case is enough.',
    defs: 'def IsPrime (p : Nat) : Prop := 2 ≤ p ∧ ∀ d, d ∣ p → d = 1 ∨ d = p',
    statement: 'theorem not_always_prime : ¬ ∀ n : Nat, IsPrime (n * n + n + 41)',
    steps: [
      [
        { say: 'Suppose the rule always works', lean: 'intro h', then: 'Now h says the rule works for every n. We have to break it.' },
        { say: 'Let the computer check every n', lean: 'decide', then: '“Every n” never ends, so a computer can’t try them all.' },
        { say: 'It’s obvious. Ask Lean to finish', lean: 'omega', then: 'It wasn’t obvious in Lab 1. It looked true 40 times in a row!' },
      ],
      [
        { say: 'Look at n = 40', lean: 'have h40 := h 40', then: 'If the rule always works, this number has to be prime. You know from Lab 1 that it isn’t.' },
        { say: 'Look at n = 39', lean: 'have h39 := h 39', then: 'This one really is prime, so it can’t break the rule.' },
        { say: 'Look at n = 0', lean: 'have h0 := h 0', then: '41 really is prime, so it can’t break the rule.' },
      ],
      [
        { say: 'Use the meaning of “prime”', lean: 'obtain ⟨big, only⟩ := h40', then: '“only” says that nothing divides this number except 1 and itself.' },
        { say: 'Say it’s nonsense already', lean: 'omega', then: 'Lean’s arithmetic helper doesn’t know what “IsPrime” means. Use the definition first.' },
        { say: 'Use the fact about 40 as the answer', lean: 'exact h40', then: 'The goal is “False”, and this fact says something else.' },
      ],
      [
        { say: 'Show that 41 divides it, because it is 41 × 41', lean: 'have bad := only 41 ⟨41, rfl⟩', then: 'If the number is prime, then 41 must be 1, or 41 must be 1,681. Neither is true.' },
        { say: 'Show that 40 divides it, because it is 40 × 40', lean: 'have bad := only 40 ⟨40, rfl⟩', then: '40 × 40 is 1,600, not 1,681. Lean did the sum and caught it.' },
        { say: 'Show that 1 divides it', lean: 'have bad := only 1 ⟨1681, rfl⟩', then: 'True, but 1 divides everything, even primes. We need a divisor that isn’t allowed.' },
      ],
      [
        { say: 'Point out that both options are impossible', lean: 'omega', then: '41 isn’t 1 and 41 isn’t 1,681. The rule is broken, and one case was enough.' },
        { say: 'Say that this is what we wanted', lean: 'exact bad', then: 'Almost, but the goal is “False”. You still have to say why neither option can happen.' },
        { say: 'Choose the left side: 41 = 1', lean: 'exact absurd bad (by decide : ¬ (41 = 1))', then: 'You ruled out 41 = 1, but there were two options. A proof has to cover both.' },
      ],
    ],
  },
  {
    id: 'odds', tab: 'Odd numbers make squares', method: 'Proof by induction',
    claim: 'Add up the first n odd numbers and you always get n × n.',
    meaning: '1 = 1×1. 1 + 3 = 2×2. 1 + 3 + 5 = 3×3. To prove it for every n we use dominoes: the first one falls, and each one knocks over the next.',
    defs: 'def oddSum : Nat → Nat\n  | 0 => 0\n  | n + 1 => oddSum n + (2 * n + 1)',
    statement: 'theorem odd_sum_square (n : Nat) : oddSum n = n * n',
    steps: [
      [
        { say: 'Set up the dominoes', lean: 'induction n with\n  | zero => ?_\n  | succ k ih => ?_', then: 'Two goals now. First show it for 0. Then show that if it works for k, it works for k + 1.' },
        { say: 'Just calculate both sides', lean: 'rfl', then: 'There is nothing to calculate until we know what n is, and n could be anything.' },
        { say: 'Try an example: n = 5', lean: 'have example_5 : oddSum 5 = 5 * 5 := rfl', then: 'True: 1 + 3 + 5 + 7 + 9 = 25. But the goal hasn’t moved. It is about every n.' },
      ],
      [
        { say: 'First domino: no odd numbers add up to 0 × 0', lean: 'rfl', then: 'The first domino falls. One goal left.' },
        { say: 'Use ih, the fact about k', lean: 'exact ih', then: 'There is no k here. We are still on the first domino, and nothing came before it.' },
        { say: 'Use the adding-up helper', lean: 'omega', then: 'Lean’s arithmetic helper doesn’t know what oddSum means. Look up its definition instead: the sum of no numbers is 0.' },
      ],
      [
        { say: 'Split off the last odd number', lean: 'rw [oddSum]', then: 'The first k + 1 odd numbers are the first k of them, plus one more: 2k + 1.' },
        { say: 'Use ih straight away', lean: 'rw [ih]', then: 'ih is about the first k odd numbers, and the goal is about k + 1 of them. They don’t match yet.' },
        { say: 'Say both sides are the same already', lean: 'rfl', then: 'They are equal, but that is what we have to show. Lean can’t see it yet.' },
      ],
      [
        { say: 'Use ih: swap the first k odd numbers for k × k', lean: 'rw [ih]', then: 'This is the domino push. We used “it works for k” to help with k + 1.' },
        { say: 'Say that ih is the answer', lean: 'exact ih', then: 'ih is about k. The goal is about k + 1. That’s the gap we are trying to cross.' },
        { say: 'Finish with arithmetic', lean: 'omega', then: 'Too soon. The goal still says “oddSum k”, and arithmetic doesn’t know what that is. Use ih first.' },
      ],
      [
        { say: 'Multiply out (k + 1) × (k + 1) and compare', lean: 'grind', then: 'Both sides are k² + 2k + 1. Every domino falls, so it is true for every n.' },
        { say: 'Say that ih is the answer', lean: 'exact ih', then: 'We have already used ih. The goal now is plain algebra.' },
        { say: 'Use the adding-up helper', lean: 'omega', then: 'This helper, omega, only does adding and multiplying by fixed numbers. It can’t handle k × k.' },
      ],
    ],
  },
];

// The famous false proof that 2 = 1. Each line is its own small theorem, using only what came before.
const FAKE = [
  { line: 'a = b', why: 'Let a and b be the same number, bigger than 0.' },
  { line: 'a × a = a × b', why: 'Multiply both sides by a.', lean: 'example (a b : Int) (h : a = b) : a * a = a * b := by rw [h]' },
  { line: 'a × a − b × b = a × b − b × b', why: 'Take b × b away from both sides.', lean: 'example (a b : Int) (h : a * a = a * b) : a * a - b * b = a * b - b * b := by rw [h]' },
  { line: '(a + b) × (a − b) = b × (a − b)', why: 'Factor both sides.', lean: 'example (a b : Int) (h : a * a - b * b = a * b - b * b) : (a + b) * (a - b) = b * (a - b) := by grind' },
  { line: 'a + b = b', why: 'Divide both sides by (a − b).', lean: 'example (a b : Int) (same : a = b) (h : (a + b) * (a - b) = b * (a - b)) : a + b = b := by\n  refine Int.eq_of_mul_eq_mul_right ?_ h\n  done' },
  { line: '2 × b = b', why: 'a and b are the same, so swap a for b.', lean: 'example (a b : Int) (same : a = b) (h : a + b = b) : 2 * b = b := by omega' },
  { line: '2 = 1', why: 'Divide both sides by b, which is bigger than 0.', lean: 'example (b : Int) (pos : b > 0) (h : 2 * b = b) : (2 : Int) = 1 := by omega' },
];

// Two things Lean accepts that should make you careful.
const CAREFUL = {
  sorry: 'theorem two_is_one : (2 : Int) = 1 := by sorry',
  typo: 'def IsEven (n : Nat) : Prop := ∃ k, n = k\n\ntheorem seven_is_even : IsEven 7 := ⟨7, rfl⟩',
};

const indent = (code) => code.split('\n').map((l) => `  ${l}`).join('\n');
const fullSource = (p) => `${p.defs ? `${p.defs}\n\n` : ''}${p.statement} := by\n${p.steps.map((s) => indent(s[0].lean)).join('\n')}\n`;

/* ── Write one Lean file holding every case, remembering which lines belong to which ── */
const lines = [];
const cases = new Map();
function add(key, code) {
  const from = lines.length + 1;
  lines.push(`namespace C${cases.size}`, ...code.split('\n'), `end C${cases.size}`, '');
  cases.set(key, { from, to: lines.length });
}
for (const p of PROOFS) {
  const head = `${p.defs}\n${p.statement} := by`;
  add(`${p.id}/start`, `${head}\n  trace_state\n  sorry`);
  p.steps.forEach((choices, s) => {
    const before = p.steps.slice(0, s).map((c) => indent(c[0].lean));
    choices.forEach((c, i) => add(`${p.id}/${s}/${i}`, [head, ...before, indent(c.lean), '  trace_state', '  all_goals sorry'].join('\n')));
  });
  add(`${p.id}/full`, `${fullSource(p)}\n#print axioms ${p.statement.split(' ')[1]}`);
}
FAKE.forEach((f, i) => f.lean && add(`fake/${i}`, f.lean));
for (const [k, code] of Object.entries(CAREFUL)) add(`careful/${k}`, code);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proof-lesson-'));
const file = path.join(dir, 'Proofs.lean');
fs.writeFileSync(file, lines.join('\n'));
const version = execFileSync('lean', [LEAN, '--version'], { encoding: 'utf8' }).match(/version ([\d.]+)/)[1];
const run = spawnSync('lean', [LEAN, '--json', file], { encoding: 'utf8', maxBuffer: 1 << 26 });
fs.rmSync(dir, { recursive: true, force: true });
const messages = run.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));

function said(key) {
  const { from, to } = cases.get(key);
  return messages.filter((m) => m.pos.line >= from && m.pos.line <= to);
}
const clean = (text) => text.replace(/\bC\d+\./g, '').trim();
const firstError = (key) => said(key).find((m) => m.severity === 'error');

/** Lean's printed state, as a list of goals: what we know, and what is left to show. */
function goals(text) {
  if (!text.trim() || /^no goals/.test(text.trim())) return [];
  return clean(text).split(/\n\n+/).map((block) => {
    const know = [];
    let show = null;
    for (const line of block.split('\n')) {
      if (line.startsWith('case ')) continue;
      if (line.startsWith('⊢')) show = line.slice(2);
      else if (/^\s/.test(line)) { if (show !== null) show += ` ${line.trim()}`; else know[know.length - 1] += ` ${line.trim()}`; }
      else know.push(line);
    }
    return { know, show };
  });
}
const stateOf = (key) => {
  const m = said(key).find((x) => x.severity === 'information');
  if (!m) throw new Error(`Lean printed no state for ${key}`);
  return goals(m.data);
};

const fail = [];
const proofs = PROOFS.map((p) => {
  const full = said(`${p.id}/full`);
  if (full.some((m) => m.severity !== 'information')) fail.push(`${p.id}: the whole proof isn't accepted: ${full.map((m) => m.data).join(' | ')}`);
  return {
    id: p.id, tab: p.tab, method: p.method, claim: p.claim, meaning: p.meaning, source: fullSource(p),
    start: stateOf(`${p.id}/start`),
    steps: p.steps.map((choices, s) => choices.map((c, i) => {
      const key = `${p.id}/${s}/${i}`, err = firstError(key);
      if (i === 0 && err) fail.push(`${key}: the right move failed: ${err.data}`);
      return { say: c.say, lean: c.lean, then: c.then, ...(err ? { error: clean(err.data) } : { goals: stateOf(key) }) };
    })),
  };
});
for (const p of proofs) if (!fail.length && p.steps.at(-1)[0].goals.length) fail.push(`${p.id}: goals left at the end`);

const fake = FAKE.map((f, i) => {
  const err = f.lean && firstError(`fake/${i}`);
  return { ...f, ...(err ? { error: clean(err.data) } : {}) };
});
const broken = fake.filter((f) => f.error);
if (broken.length !== 1 || broken[0] !== fake[4]) fail.push(`fake proof: Lean should reject line 5 only, got ${broken.map((f) => f.line)}`);

const careful = Object.fromEntries(Object.entries(CAREFUL).map(([k, source]) => {
  if (firstError(`careful/${k}`)) fail.push(`careful/${k}: ${firstError(`careful/${k}`).data}`);
  return [k, { source, reply: said(`careful/${k}`).map((m) => `${m.severity}: ${clean(m.data)}`).join('\n') }];
}));
if (fail.length) { console.error(fail.join('\n')); process.exit(1); }

const text = `// Generated by scripts/build/build-proof-lesson.mjs (npm run build:proofs). Don't edit by hand.
// Every goal and error below is what Lean ${version} printed.
export const LEAN_VERSION = ${JSON.stringify(version)};
export const PROOFS = ${JSON.stringify(proofs, null, 1)};
export const FAKE = ${JSON.stringify(fake, null, 1)};
export const CAREFUL = ${JSON.stringify(careful, null, 1)};
`;
const moves = proofs.flatMap((p) => p.steps.flat());
const summary = `${proofs.length} proofs, ${moves.length} moves (${moves.filter((m) => m.error).length} rejected by Lean ${version})`;
if (process.argv.includes('--check')) {
  if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('The recorded proofs are out of date. Run npm run build:proofs.'); process.exit(1); }
  console.log(`Proof recording matches Lean: ${summary}.`);
} else {
  fs.writeFileSync(OUT, text);
  console.log(`Wrote ${summary}.`);
}
