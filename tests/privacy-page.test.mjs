// privacy.html makes promises about what the site sends where. If one of these fails, the page may no longer be true.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '-z', '*.html', '*.js', '*.mjs'], { cwd: root, maxBuffer: 1 << 26 }).toString().split('\0')
  .filter((f) => f && !/^(tests|scripts|software|student-projects|starter-packs|portal|workers|dist|assets\/vendor|lib)\//.test(f) && existsSync(new URL(f, root)));
const using = (pattern) => files.filter((f) => pattern.test(readFileSync(new URL(f, root), 'utf8')));
const page = readFileSync(new URL('privacy.html', root), 'utf8');

test('only the fish tank pages use an online database', () => {
  assert.deepEqual(using(/firebaseio\.com|firestore\.googleapis|supabase\.co|jsonbin\.io/).sort(),
    ['assets/js/lessons/axolotl-neoteny.js', 'fish-upload.html', 'student-fishtank.html']);
  assert.match(page, /fish tank/);
});

test('no tracking or cookies', () => {
  assert.deepEqual(using(/googletagmanager\.com|google-analytics\.com|plausible\.io|cloudflareinsights\.com|hotjar\.com|navigator\.sendBeacon|document\.cookie\s*=/), []);
});

test('the page is linked from the homepage and from both sign-in explanations', () => {
  for (const f of ['index.html', 'assets/js/drive-sync/hub.mjs', 'assets/js/drive-sync/panel.mjs']) assert.match(readFileSync(new URL(f, root), 'utf8'), /privacy\.html/, f);
});
