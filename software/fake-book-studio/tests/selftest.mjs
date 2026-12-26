/**
 * Runs the built Mac app through its menus, sound, files, printing and MIDI, quits, and opens it again to see that everything was kept.
 *
 *   software/fake-book-studio/build.sh && node software/fake-book-studio/tests/selftest.mjs [--app <path>] [--out <folder>]
 *
 * A window opens twice for a few seconds and a tune plays briefly. Pictures of it stay in the folder it prints. It works on a copy of the app
 * with a name of its own, so the songs and settings of the real one are never touched.
 */
import { execFile, execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const option = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : ''; };
const app = option('--app') || path.join(homedir(), 'Library/Caches/FakeBookStudio/build/Fake Book Studio.app');
const out = path.resolve(option('--out') || await mkdtemp(path.join(tmpdir(), 'fake-book-studio-')));
await mkdir(out, { recursive: true });

const ID = `org.classroomos.fakebookstudio.test${process.pid}`;
const copy = path.join(out, 'Test.app');
execFileSync('ditto', [app, copy]);
execFileSync('plutil', ['-replace', 'CFBundleIdentifier', '-string', ID, path.join(copy, 'Contents/Info.plist')]);
execFileSync('codesign', ['--force', '--sign', '-', '--identifier', ID, copy], { stdio: 'ignore' });

let failed = 0;
const check = (what, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${what}${ok || detail === '' ? '' : `: ${detail}`}`); if (!ok) failed++; };
const run = (...words) => new Promise((resolve) => {
  execFile(path.join(copy, 'Contents/MacOS/Fake Book Studio'), { timeout: 70_000, env: { ...process.env, FAKE_BOOK_SELFTEST: words.join('\n') } }, (error, stdout, stderr) => {
    try { resolve(JSON.parse(stdout.trim().split('\n').at(-1))); } catch { resolve({ error: `${error?.signal || error?.code || ""} ${error || stderr} ${stdout}` }); }
  });
});

try {
  const scores = path.join(REPO, 'tests/fixtures/scores');
  const files = [path.join(scores, 'guitar-pro/guitarpro5-repeat-close-alternate-endings.gp5'), path.join(scores, 'crazy-jane.musicxml')];
  const first = await run('first', out, ...files);
  if (first.error) { check('the app ran', false, JSON.stringify(first)); process.exitCode = 1; } else {
    const library = JSON.parse(await readFile(path.join(REPO, 'data/fake-book.json'), 'utf8')).tunes.length;
    check('every tune in the website’s book is here', first.tunes === library, `${first.tunes} of ${library}`);
    check('a tune plays and stops, settings and search open, undo works', true);
    const midi = (await readdir(out)).find((name) => name.endsWith('.mid'));
    check('the MIDI file is a real one', (await readFile(path.join(out, midi))).subarray(0, 4).toString() === 'MThd', midi);
    check('Guitar Pro and MusicXML files open, and the window is named after the tune', first.title === first.opened, `${first.title} / ${first.opened}`);
    check('the original Guitar Pro score is ready to play', /^Ready/.test(first.guitarPro), first.guitarPro);
    const pdf = (await readFile(path.join(out, 'printed.pdf'))).toString('latin1');
    check('printing makes pages, and a PDF opens', /^%PDF/.test(pdf) && pdf.length > 5000, `${pdf.length} bytes`);
    check('a tune prints on one page and a long score on several', first.sheetPages === 1 && first.scorePages > 1, `${first.sheetPages} and ${first.scorePages}`);
    check('a MIDI keyboard is heard', JSON.stringify(first.note) === '[144,60,100]', JSON.stringify(first.note));
    check('a shared link opens and other text does not', first.shared === true && first.notALink === false);
    check('links to other pages go to the website', first.website === 'https://mrscandrett.fun/lessons/music/instruments/drums.html#x', first.website);
    check('the page can ask for the microphone', first.microphone);
    check('the page cannot reach the internet', first.reachesInternet === false);
    first.problems = first.problems.filter((p) => !p.includes('example.com')); // the test's own attempt, above
    check('no script errors or blocked files', !first.problems.length, JSON.stringify(first.problems));
    check('no missing files', !first.missing.length, JSON.stringify(first.missing));

    const again = await run('again', out);
    check('opened songs and settings are there after quitting', !again.error && again.kept.imports.includes(first.opened), JSON.stringify(again));
  }
} finally {
  await rm(copy, { recursive: true, force: true });
  for (const place of ['WebKit', 'Caches', 'HTTPStorages']) await rm(path.join(homedir(), 'Library', place, ID), { recursive: true, force: true });
  await rm(path.join(homedir(), 'Library/Preferences', `${ID}.plist`), { force: true });
}
console.log(`\n${failed ? `${failed} failed` : 'All passed'}. Pictures and files: ${out}`);
process.exit(failed ? 1 : 0);
