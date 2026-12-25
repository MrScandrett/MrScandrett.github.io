/**
 * Runs the built Mac app on a board made with the lesson's own code, and checks what it saves and exports against that same code.
 *
 *   software/pcb-maker-studio/build.sh && node software/pcb-maker-studio/tests/selftest.mjs [--app <path>] [--out <folder>]
 *
 * A window opens for a few seconds. Pictures of it stay in the folder it prints.
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { clonePreset, exportBoardSVG, generateBOMCSV, generateCentroidCSV, generateManufacturingFiles, buildZipBytes, serializeProject } from '../../../assets/js/lessons/pcb-maker-engine.js';
import { checkFit, openProjectFile } from '../../../assets/js/lessons/pcb-maker-shell.mjs';

const option = (name) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : ''; };
const app = option('--app') || path.join(homedir(), 'Library/Caches/PCBMakerStudio/build/PCB Maker Studio.app');
const out = path.resolve(option('--out') || await mkdtemp(path.join(tmpdir(), 'pcb-maker-studio-')));
await mkdir(out, { recursive: true });

let failed = 0;
const check = (what, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${what}${ok || !detail ? '' : `: ${detail}`}`); if (!ok) failed++; };

// A board, and a hollow case with 3 mm of air around it, as an STL.
const project = clonePreset('smart_plant');
Object.assign(project.components[0], { value: 'ESP32 “é” <b>&' });
const board = path.join(out, 'board.pcb.json');
await writeFile(board, serializeProject(project));
const box = (lo, hi) => {
  const c = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]]);
  return [[0, 2, 1], [1, 2, 3], [4, 5, 6], [5, 7, 6], [0, 1, 4], [1, 5, 4], [2, 6, 3], [3, 6, 7], [0, 4, 2], [2, 4, 6], [1, 3, 5], [3, 7, 5]].map((f) => f.map((i) => c[i]));
};
const { width, height } = project.board;
const tris = [...box([0, 0, 0], [width + 10, height + 10, 24]), ...box([2, 2, 2], [width + 8, height + 8, 22])];
const stl = Buffer.alloc(84 + tris.length * 50);
stl.writeUInt32LE(tris.length, 80);
tris.forEach((t, i) => t.flat().forEach((v, k) => stl.writeFloatLE(v, 84 + i * 50 + 12 + k * 4)));
const model = path.join(out, 'case.stl');
await writeFile(model, stl);

const report = await new Promise((resolve) => {
  execFile(path.join(app, 'Contents/MacOS/PCB Maker Studio'), { timeout: 50_000, env: { ...process.env, PCB_SELFTEST: [board, model, out].join('\n') } }, (error, stdout, stderr) => {
    try { resolve(JSON.parse(stdout.trim().split('\n').at(-1))); } catch { resolve({ error: String(error || stderr) }); }
  });
});
if (report.error) { check('the app ran', false, report.error); process.exit(1); }

const text = (name) => readFile(path.join(out, name), 'utf8').catch(() => '');
const opened = JSON.parse(await text('opened.json'));
check('opening a board is not an edit', report.cleanAfterOpening);
check('nothing is lost on opening', ['components', 'traces', 'vias', 'silkTexts'].every((k) => JSON.stringify(opened[k].map((x) => x.id)) === JSON.stringify(project[k].map((x) => x.id))) && opened.components[0].value === project.components[0].value);
check('a name still being typed is saved', !report.editedWhileTyping && report.editedAfterTyping && report.suggestedName === 'self-test', JSON.stringify(report));
check('the shell fits, says the app', /Nothing touches/.test(report.fit), report.fit);

const models = new Map();
const saved = openProjectFile(await text('saved.pcb.json') || '{}', models);
check('the saved file opens in the lesson, shell included', saved.board.title === 'Self Test' && saved.shells.length === 1 && models.size === 1 && !checkFit(saved, models).hits.length);
check('saving leaves no unsaved changes', report.cleanAfterSaving);

const cam = generateManufacturingFiles(saved);
// The Gerber header carries the time it was made.
const undated = (s) => String(s).replace(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d[^*%\n]*/g, '');
check('parts list matches the lesson', await text(`${cam.slug}-BOM.csv`) === generateBOMCSV(saved));
check('pick and place matches the lesson', await text(`${cam.slug}-PickAndPlace.csv`) === generateCentroidCSV(saved));
check('picture matches the lesson', await text(`${cam.slug}.svg`) === exportBoardSVG(saved));
const zip = await readFile(path.join(out, `${cam.slug}-gerbers.zip`)).catch(() => Buffer.alloc(0));
const ours = Buffer.from(buildZipBytes(cam.files));
check('Gerbers match the lesson', zip.length > 0 && Object.values(cam.files).every((f) => undated(zip.toString('utf8')).includes(undated(f))), `${zip.length} bytes, expected ${ours.length}`);
check('a damaged file is refused and left alone', /damaged/.test(report.refused) && report.damagedUntouched, String(report.refused));
check('no script errors or blocked files', !report.problems.length, JSON.stringify(report.problems));
check('the page cannot reach the internet', report.reachesInternet === false);

console.log(`\n${failed ? `${failed} failed` : 'All passed'}. Pictures and files: ${out}`);
process.exit(failed ? 1 : 0);
