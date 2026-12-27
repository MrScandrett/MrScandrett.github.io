/**
 * Updates a real app: opens a copy of it, offers a "9.0.0", and waits for that to be in place and open again. Then offers it bad updates.
 *
 *   node software/shared/test-updater.mjs "<path to the app>" [--only-good]
 *
 * Windows show for a few seconds. The copies have names, a list and a throwaway key of their own, so the real app, its files and the real
 * key are never touched. Different apps can be tested at the same time.
 */
import { execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { rawPublic, seal } from '../release.mjs';

const app = process.argv[2];
if (!app || !existsSync(app)) { console.error('Which app? Build one first.'); process.exit(1); }
const out = mkdtempSync(path.join(tmpdir(), 'updater-'));
const key = generateKeyPairSync('ed25519').privateKey, stranger = generateKeyPairSync('ed25519').privateKey;
const sh = (command, ...words) => execFileSync(command, words, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const plist = (at) => path.join(at, 'Contents/Info.plist');
const versionOf = (at) => sh('plutil', '-extract', 'CFBundleShortVersionString', 'raw', '-o', '-', plist(at)).trim();
const pids = (at) => { try { return sh('pgrep', '-f', `${at}/Contents/MacOS/`).trim().split('\n').map(Number); } catch { return []; } };
const until = async (test, seconds) => { for (let i = 0; i < seconds * 5; i++) { if (test()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

function dress(at, id, version, feed) {
  sh('ditto', app, at);
  for (const [name, value] of Object.entries({ CFBundleIdentifier: id, CFBundleShortVersionString: version, ClassroomUpdateID: 'test-app', ClassroomUpdateKey: rawPublic(key), ClassroomUpdateFeed: pathToFileURL(feed).href })) {
    sh('plutil', '-replace', name, '-string', value, plist(at));
  }
  sh('codesign', '--force', '--sign', '-', '--identifier', id, at);
}

async function scenario(name, { newVersion = '9.0.0', newId, signer = key, spoil, expect }) {
  const folder = path.join(out, name), id = `org.classroomos.updatertest.${name}${process.pid}`;
  const home = path.join(folder, 'Applications/Test.app'), next = path.join(folder, 'next/Test.app');
  const feed = path.join(folder, 'feed.json'), zip = path.join(folder, 'next.zip'), log = `${feed}.log`;
  mkdirSync(path.dirname(home), { recursive: true });
  dress(home, id, '1.0.0', feed);
  dress(next, newId ?? id, newVersion, feed);
  sh('ditto', '-c', '-k', '--norsrc', '--noextattr', '--keepParent', next, zip);
  const data = readFileSync(zip);
  const entry = { name: 'Test', version: newVersion, page: 'class-downloads.html', macos: '12.0', bundle: id, url: pathToFileURL(zip).href, size: data.length, sha256: createHash('sha256').update(data).digest('hex') };
  writeFileSync(feed, seal({ 'test-app': entry }, signer));
  spoil?.({ feed, zip, data });
  const said = () => (existsSync(log) ? readFileSync(log, 'utf8') : '');
  let ok;
  try {
    sh('open', '-n', '-g', home);
    ok = await until(() => expect.test(said()), 40);
    const good = name === 'good';
    if (good) ok &&= versionOf(home) === '9.0.0' && pids(home).length === 1 && Boolean(sh('codesign', '--verify', '--deep', '--strict', home) === '');
    else ok &&= versionOf(home) === '1.0.0';
  } finally {
    for (const pid of pids(home)) process.kill(pid);
    await until(() => !pids(home).length, 5);
    for (const place of ['WebKit', 'Caches', 'HTTPStorages', 'Saved Application State']) rmSync(path.join(homedir(), 'Library', place, place.startsWith('Saved') ? `${id}.savedState` : id), { recursive: true, force: true });
    try { sh('defaults', 'delete', id); } catch { /* it saved none */ } // through macOS, which would write a deleted file back
    rmSync(path.join(homedir(), 'Library/Preferences', `${id}.plist`), { force: true });
  }
  console.log(`${ok ? '✓' : '✗'} ${name}: ${said().trim().replaceAll('\n', ' | ') || 'said nothing'}`);
  return ok;
}

const bad = {
  stranger: { signer: stranger, expect: /isn’t signed/ },
  edited: { spoil: ({ feed }) => writeFileSync(feed, readFileSync(feed, 'utf8').replace('9.0.0', '9.0.1')), expect: /isn’t signed/ },
  swapped: { spoil: ({ zip, data }) => { data[data.length >> 1] ^= 1; writeFileSync(zip, data); }, expect: /damaged or isn’t the right file/ },
  otherapp: { newId: 'org.example.other', expect: /isn’t this app/ },
  older: { newVersion: '0.9.0', expect: /current: 1\.0\.0/ },
};
const results = [await scenario('good', { expect: /current: 9\.0\.0/ })];
if (!process.argv.includes('--only-good')) results.push(...await Promise.all(Object.entries(bad).map(([name, how]) => scenario(name, how))));
rmSync(out, { recursive: true, force: true });
process.exit(results.every(Boolean) ? 0 : 1);
