#!/usr/bin/env node
/**
 * Keeps downloads/app-updates.json, the list that tells installed apps about new versions. Steps: software/README.md.
 *
 *   node software/release.mjs keys                      once: makes the key that signs the list
 *   node software/release.mjs add <app> "What is new"   after building the app (and, for a GitHub release, uploading it)
 *   node software/release.mjs check                     is the list signed, and does it match the files?
 *
 * The apps are listed in apps.json. `built` is a Mac app that updates itself; the others tell people to download the new one.
 */
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const FEED = path.join(ROOT, 'downloads/app-updates.json');
const PUBLIC = path.join(ROOT, 'software/shared/update-key.pub');
const PRIVATE = path.join(homedir(), '.config/classroomos/app-update-key.pem');
const SITE = 'https://mrscandrett.fun/', REPO = 'MrScandrett/MrScandrett.github.io';

export const apps = JSON.parse(readFileSync(path.join(ROOT, 'software/apps.json'), 'utf8'));
export const newer = (a, b) => { const [x, y] = [a, b].map((v) => v.split('.').map(Number)); const i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };
export const rawPublic = (key) => createPublicKey(key).export({ type: 'spki', format: 'der' }).subarray(-32).toString('base64');

/** The apps check the signature against `payload` exactly as written, so it is kept as one string the site build can't reformat. */
export const seal = (list, key) => {
  const payload = JSON.stringify({ schema: 1, apps: list });
  return `${JSON.stringify({ payload, signature: key ? sign(null, Buffer.from(payload), key).toString('base64') : null }, null, 2)}\n`;
};
export const isSigned = ({ payload, signature }, publicKey) => Boolean(signature) && verify(null, Buffer.from(payload),
  createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(publicKey, 'base64')]), format: 'der', type: 'spki' }), Buffer.from(signature, 'base64'));

/** What the list says about a finished Mac app, read from the app itself. */
export function describe(zip) {
  const data = readFileSync(zip);
  const plist = execFileSync('unzip', ['-p', zip, '*.app/Contents/Info.plist']);
  const info = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', '-'], { input: plist }));
  return { info, size: data.length, sha256: createHash('sha256').update(data).digest('hex') };
}

export const readFeed = () => JSON.parse(readFileSync(FEED, 'utf8'));
const publicKey = () => (existsSync(PUBLIC) ? readFileSync(PUBLIC, 'utf8').trim() : null);
const stop = (why) => { console.error(why); process.exit(1); };

export function check() {
  const feed = readFeed(), list = JSON.parse(feed.payload).apps, problems = [];
  const key = publicKey();
  if (key && !isSigned(feed, key)) problems.push('downloads/app-updates.json is not signed with the current key. Use software/release.mjs, never an editor.');
  for (const [id, app] of Object.entries(apps)) {
    const entry = list[id];
    if (!entry) { problems.push(`${id} is not in the list.`); continue; }
    if (!existsSync(path.join(ROOT, entry.page))) problems.push(`${id}: no page ${entry.page}`);
    if (app.version && app.version !== entry.version) problems.push(`${id} is ${app.version} in apps.json but ${entry.version} in the list. Run: node software/release.mjs add ${id} "What is new"`);
    if (entry.url?.startsWith(SITE)) {
      const file = path.join(ROOT, entry.url.slice(SITE.length));
      if (!existsSync(file) || createHash('sha256').update(readFileSync(file)).digest('hex') !== entry.sha256) problems.push(`${id}: ${path.basename(file)} was rebuilt after it was listed, so apps would refuse it.`);
    }
  }
  return problems;
}

async function add(id, notes) {
  const app = apps[id];
  if (!app || !notes) stop(`Usage: node software/release.mjs add <${Object.keys(apps).join('|')}> "What is new"`);
  if (!existsSync(PRIVATE) || !publicKey()) stop('No signing key on this computer. Run "keys" once, or bring the key back from its backup.');
  const key = createPrivateKey(readFileSync(PRIVATE));
  if (rawPublic(key) !== publicKey()) stop('This computer’s key is not the one inside the apps. Bring back the right key from its backup.');
  const list = JSON.parse(readFeed().payload).apps;
  const entry = { name: app.name, version: app.version, page: app.page, notes };

  if (app.built) {
    const zip = app.built.startsWith('~') ? path.join(homedir(), app.built.slice(1)) : path.join(ROOT, app.built);
    if (!existsSync(zip)) stop(`Build it to share first: ${zip} is missing.`);
    const { info, size, sha256 } = describe(zip);
    entry.version = info.CFBundleShortVersionString;
    if (info.CFBundleIdentifier !== app.bundle || info.ClassroomUpdateID !== id) stop('That zip is a different app.');
    if (info.ClassroomUpdateKey !== publicKey()) stop('That build could never update itself again: it has a different key inside. Build it again.');
    let url = SITE + app.built;
    if (app.built.startsWith('~')) {
      const tag = `${id}-v${entry.version}`, name = path.basename(zip);
      url = `https://github.com/${REPO}/releases/download/${tag}/${name}`;
      const answer = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/${tag}`);
      const asset = answer.ok && (await answer.json()).assets.find((a) => a.name === name);
      if (!asset) stop(`Upload ${name} to a GitHub release named ${tag} first.`);
      if (asset.digest !== `sha256:${sha256}`) stop(`The ${name} on GitHub is not the one on this computer.`);
    }
    Object.assign(entry, { macos: info.LSMinimumSystemVersion, bundle: app.bundle, url, size, sha256 });
  }
  if (!/^\d+\.\d+\.\d+$/.test(entry.version)) stop(`"${entry.version}" is not a version like 1.2.0.`);
  if (list[id]?.version && newer(list[id].version, entry.version)) stop(`${list[id].version} is already listed, and apps never go back to ${entry.version}.`);
  if (list[id]?.version === entry.version) console.warn(`Still ${entry.version}: people who have that version won’t be told.`);
  writeFileSync(FEED, seal({ ...list, [id]: entry }, key));
  console.log(`${entry.name} ${entry.version} is in downloads/app-updates.json. Apps see it once the site is deployed.`);
}

function keys() {
  if (existsSync(PRIVATE) || publicKey()) stop('There is already a key. Apps people have trust only that one, so it is never replaced.');
  const { privateKey } = generateKeyPairSync('ed25519');
  mkdirSync(path.dirname(PRIVATE), { recursive: true, mode: 0o700 });
  writeFileSync(PRIVATE, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600, flag: 'wx' });
  writeFileSync(PUBLIC, `${rawPublic(privateKey)}\n`);
  if (existsSync(FEED)) writeFileSync(FEED, seal(JSON.parse(readFeed().payload).apps, privateKey));
  console.log(`Private key: ${PRIVATE}\nKeep a copy in your password manager. If it is lost, no installed app can be updated; if someone else gets it, they can update them.\nPublic key: software/shared/update-key.pub (commit this one).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , command, id, notes] = process.argv;
  if (command === 'keys') keys();
  else if (command === 'add') await add(id, notes);
  else if (command === 'check') { const problems = check(); problems.forEach((p) => console.error(p)); if (problems.length) process.exit(1); console.log('The list of updates is right.'); }
  else stop('Use: keys, add or check.');
}
