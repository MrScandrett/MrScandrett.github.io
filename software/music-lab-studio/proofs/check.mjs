// Proves the audio formulas in Music Lab Studio with Lean, and checks that the C++ they were copied from hasn't changed.
//
//   npm run check:audio-proofs
//
// Two things can fail:
//   1. Lean rejects a proof, or a proof leans on something unproved.
//   2. The C++ quoted in a .lean file is no longer in the source, so the proof may be about old code.
// Needs elan, the Lean version manager (brew install elan-init). No Mathlib: everything uses core Lean.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const LEAN = '+leanprover/lean4:v4.37.1';
const ALLOWED = new Set(['propext', 'Classical.choice', 'Quot.sound']); // Lean's own three axioms

const dir = path.dirname(fileURLToPath(import.meta.url));
const studio = path.join(dir, '..');

const squash = (text) => text.replace(/\s+/g, '');
const lineAt = (text, index) => text.slice(0, index).split('\n').length;
const problems = [];

/** Every C++ quote in a proof file, with the source file it came from. */
function quotes(text, name) {
  const found = [];
  let file = null;
  for (const m of text.matchAll(/^Copied from (\S+):$|^```cpp\n([\s\S]*?)^```$/gm)) {
    if (m[1]) file = m[1];
    else if (!file) problems.push(`${name}:${lineAt(text, m.index)}  this C++ doesn't say which file it was copied from`);
    else found.push({ file, code: m[2].trim(), line: lineAt(text, m.index) + 1 });
  }
  return found;
}

/** Theorems in order, each with its plain-English note if it has one. */
const theorems = (text) => [...text.matchAll(/(?:^\/-- ((?:(?!-\/)[\s\S])*?) -\/\n)?^theorem (\S+)/gm)]
  .map((m) => ({ name: m[2], says: m[1]?.replace(/\s+/g, ' ') }));

const sources = new Map();
function source(file) {
  if (!sources.has(file)) {
    const full = path.join(studio, file);
    sources.set(file, fs.existsSync(full) ? squash(fs.readFileSync(full, 'utf8')) : null);
  }
  return sources.get(file);
}

function prove(name, text, list) {
  // #print axioms shows what each proof rests on. A skipped proof (sorry) shows up as sorryAx.
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'audio-proofs-'));
  const file = path.join(temp, name);
  fs.writeFileSync(file, `${text}\n${list.map((t) => `#print axioms ${t.name}`).join('\n')}\n`);
  const run = spawnSync('lean', [LEAN, '--json', file], { encoding: 'utf8', maxBuffer: 1 << 26 });
  fs.rmSync(temp, { recursive: true, force: true });
  if (run.error?.code === 'ENOENT') {
    console.error('Lean is not installed. Run: brew install elan-init');
    process.exit(1);
  }
  const messages = run.stdout.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
  const errors = messages.filter((m) => m.severity === 'error');
  for (const e of errors) problems.push(`${name}:${e.pos.line}  Lean rejected this: ${e.data.split('\n')[0]}`);
  if (run.status !== 0 && !errors.length) problems.push(`${name}  Lean stopped: ${(run.stderr || run.error?.message || `exit ${run.status}`).trim()}`);

  const proved = new Set();
  for (const m of messages) {
    const said = m.data.match(/^'([^']+)' (?:does not depend on any axioms|depends on axioms: \[([\s\S]*)\])/);
    if (!said) continue;
    const extra = (said[2] ?? '').split(',').map((a) => a.trim()).filter((a) => a && !ALLOWED.has(a));
    if (extra.length) problems.push(`${name}  ${said[1]} is not fully proved: it rests on ${extra.join(', ')}`);
    else proved.add(said[1]);
  }
  for (const t of list) {
    if (!proved.has(t.name) && !problems.some((p) => p.startsWith(name))) problems.push(`${name}  Lean never confirmed ${t.name}`);
  }
  return proved;
}

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.lean')).sort();
if (!files.length) problems.push(`No .lean files in ${dir}`);
let proofCount = 0, quoteCount = 0;
for (const name of files) {
  const text = fs.readFileSync(path.join(dir, name), 'utf8');
  const copied = quotes(text, name), list = theorems(text);
  if (!copied.length) problems.push(`${name}  quotes no C++, so nothing ties it to the app`);
  if (!list.length) problems.push(`${name}  has no theorems`);
  for (const q of copied) {
    const code = source(q.file);
    if (code === null) problems.push(`${name}:${q.line}  ${q.file} no longer exists`);
    else if (!code.includes(squash(q.code))) {
      problems.push(`${name}:${q.line}  ${q.file} no longer contains this code. Check the proof still matches, then update the quote:\n      ${q.code.replace(/\n/g, '\n      ')}`);
    } else quoteCount++;
  }
  const proved = prove(name, text, list);
  console.log(`\n${name.replace('.lean', '')} (${[...new Set(copied.map((q) => path.basename(q.file)))].join(', ')})`);
  // Theorems without a note are steps on the way to another proof.
  for (const t of list) if (t.says) console.log(`  ${proved.has(t.name) ? '✓' : '✗'} ${t.says}`);
  proofCount += proved.size;
}

if (problems.length) {
  console.error(`\n${problems.length} problem${problems.length > 1 ? 's' : ''}:\n${problems.map((p) => `  ✗ ${p}`).join('\n')}`);
  process.exit(1);
}
console.log(`\nLean accepted all ${proofCount} proofs. All ${quoteCount} pieces of quoted C++ are still in the source.`);
