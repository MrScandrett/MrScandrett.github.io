// Every script has an npm name, a workflow or hook that runs it, or a line in scripts/README.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const list = (dir) => readdirSync(new URL(dir, root), { withFileTypes: true }).filter((e) => e.isFile()).map((e) => dir + e.name);

test('every script can be found from package.json, a workflow, a hook or scripts/README.md', () => {
  const runs = [read('package.json'), read('.githooks/pre-commit'), ...list('.github/workflows/').map(read)].join('\n');
  const readme = read('scripts/README.md');
  const scripts = ['', 'build/', 'check/', 'audit/', 'fetch/', 'bake/'].flatMap((dir) => list(`scripts/${dir}`))
    .filter((path) => /\.([cm]?js|py|sh|json)$/.test(path));
  assert.ok(scripts.length > 100);
  const lost = scripts.filter((path) => !runs.includes(path) && !readme.includes('`' + path.split('/').pop() + '`'));
  assert.deepEqual(lost, [], 'Give these an npm name or a line in scripts/README.md');
});

test('scripts/README.md names no script that is gone', () => {
  const names = new Set(['build/', 'check/', 'audit/', 'fetch/', 'bake/', ''].flatMap((dir) => list(`scripts/${dir}`)).map((p) => p.split('/').pop()));
  const named = [...read('scripts/README.md').matchAll(/`([\w-]+\.(?:[cm]?js|py|sh))`/g)].map((m) => m[1]);
  assert.deepEqual(named.filter((name) => !names.has(name)), []);
});
