/**
 * Gathers the app's page from the lesson: the studio section of pcb-maker.html, its stylesheet, and every script it imports. Nothing is
 * copied into this folder by hand, so the lesson and the app can't drift apart.
 *
 *   node software/pcb-maker-studio/tools/build-app.mjs <output folder>
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../..');
const APP = 'software/pcb-maker-studio/app'; // files keep their places from the repository, so imports work in both
const LESSON = 'lessons/engineering/arduino-and-electronics/pcb-maker.html';

/** The studio's <section>, from its opening tag to the matching close. */
export function studioMarkup(html) {
  const start = html.indexOf('<section id="pcb-studio"');
  if (start < 0) throw new Error(`No <section id="pcb-studio"> in ${LESSON}.`);
  const tag = /<(\/?)section\b[^>]*>/g;
  tag.lastIndex = start;
  for (let depth = 0, m; (m = tag.exec(html));) {
    depth += m[1] ? -1 : 1;
    if (!depth) {
      return html.slice(start, tag.lastIndex)
        .replace('class="pcb-studio creation-app"', 'class="pcb-studio creation-app-expanded"')
        .replace(/\s*<a\b[^>]*\bdata-web-only\b[^>]*>[\s\S]*?<\/a>/g, '');
    }
  }
  throw new Error('The studio section is never closed.');
}

/** A script and everything it imports, as paths in the repository. */
export async function scriptsFrom(entries) {
  const found = new Set();
  const visit = async (file) => {
    if (found.has(file)) return;
    found.add(file);
    if (file.includes('/vendor/')) return; // already one file
    const code = await readFile(path.join(REPO, file), 'utf8');
    for (const m of code.matchAll(/(?:^|\n)\s*(?:import|export)\b[^'"`;]*?from\s*['"](\.[^'"]+)['"]|\bimport\(\s*['"](\.[^'"]+)['"]\s*\)|(?:^|\n)\s*import\s*['"](\.[^'"]+)['"]/g)) {
      await visit(path.posix.join(path.posix.dirname(file), m[1] || m[2] || m[3]));
    }
  };
  for (const e of entries) await visit(e);
  return [...found];
}

export async function buildApp(out) {
  const css = 'assets/css/lessons/pcb-maker.css';
  const scripts = await scriptsFrom(['assets/js/lessons/pcb-maker-ui.js']);
  for (const file of [css, ...scripts]) {
    await mkdir(path.dirname(path.join(out, file)), { recursive: true });
    await copyFile(path.join(REPO, file), path.join(out, file));
  }
  await mkdir(path.join(out, APP), { recursive: true });
  for (const file of ['host.js', 'app.css', 'THREE-LICENSE.txt']) await copyFile(path.join(HERE, '../app', file), path.join(out, APP, file));
  const markup = studioMarkup(await readFile(path.join(REPO, LESSON), 'utf8'));
  // Only the app's own files may run or load: a project file is someone else's data, and the app needs no internet.
  await writeFile(path.join(out, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; base-uri 'none'; form-action 'none'">
<title>PCB Maker Studio</title>
<link rel="stylesheet" href="${css}">
<link rel="stylesheet" href="${APP}/app.css">
</head>
<body>
<main id="studio" class="pcb-page">
${markup}
</main>
<script type="module" src="${APP}/host.js"></script>
<script type="module" src="assets/js/lessons/pcb-maker-ui.js"></script>
</body>
</html>
`);
  return scripts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error('Say where: build-app.mjs <output folder>'); process.exit(1); }
  const scripts = await buildApp(path.resolve(process.argv[2]));
  console.log(`Gathered the studio: ${scripts.length} scripts.`);
}
