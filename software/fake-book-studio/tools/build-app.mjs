/**
 * Gathers the app's page from the website's Fake Book: fake-book.html without the site around it, and every file it uses. Nothing is
 * copied into this folder by hand, so the website and the app can't drift apart.
 *
 *   node software/fake-book-studio/tools/build-app.mjs <output folder>
 */
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../..');
export const PAGE = 'lessons/music/theory/fake-book.html'; // files keep their places from the repository, so every link works in both
const APP = 'software/fake-book-studio/app';

/** Scripts that only serve the website around the page: its menus, themes, visitor memory, print button and Google sign-in. */
const WEBSITE_ONLY = ['reveal.js', 'theme-registry.js', 'nav-mobile.js', 'lesson-print-button.js', 'lesson-content.js', 'music-family.js',
  'photo-lightbox.js', 'creation-app.js', 'fake-book-drive-config.js', 'fake-book-drive.js', 'fake-book-download.js'];

/** Files the scripts fetch while they run, which no tag names. The self-test fails if one is missing. */
const FETCHED = ['data/fake-book.json', 'data/glossary.json', 'assets/css/components/site-glossary.css', 'assets/audio/instruments',
  'assets/vendor/alphatab', 'assets/vendor/pdfjs', 'assets/vendor/opensheetmusicdisplay.min.js', 'assets/vendor/jszip.min.js'];

// Only the app's own files may run or load: an imported song is someone else's data, and the app needs no internet.
const POLICY = "default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' blob: data:; "
  + "style-src 'self' 'unsafe-inline'; font-src 'self' data: blob:; img-src 'self' data: blob:; media-src 'self' data: blob:; base-uri 'none'; form-action 'none'";

const clean = (url) => url.replace(/[?#].*$/, '');
const from = (file, url) => path.posix.join(path.posix.dirname(file), clean(url));

export function appPage(html) {
  const cut = (what, pattern, to = '') => {
    if (!pattern.test(html)) throw new Error(`${PAGE} has no ${what} any more. Update software/fake-book-studio/tools/build-app.mjs.`);
    html = html.replace(pattern, to);
  };
  cut('site header', /\s*<header class="site-header">[\s\S]*?<\/header>/);
  cut('skip link', /\s*<a class="skip-link"[^>]*>[^<]*<\/a>/);
  html = html.replace(/\s*<(a|dialog)\b[^>]*\bdata-web-only\b[^>]*>[\s\S]*?<\/\1>/g, '');
  html = html.replace(/\s*<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g, (tag, src) => (WEBSITE_ONLY.includes(path.posix.basename(clean(src))) ? '' : tag));
  html = html.replace(/\bin this browser\b/g, 'on this Mac');
  cut('title', /<title>[^<]*<\/title>/, '<title>Fake Book Studio</title>');
  cut('character set', /<meta charset="utf-8" \/>/, `<meta charset="utf-8" />\n  <meta http-equiv="Content-Security-Policy" content="${POLICY}" />`);
  // host.js comes before every other script; app.css after every other stylesheet.
  cut('first script', /(\s*)(<script\b)/, `$1<link rel="stylesheet" href="../../../${APP}/app.css" />$1<script src="../../../${APP}/host.js"></script>$1$2`);
  return html;
}

/** A stylesheet or module and everything it names, as paths in the repository. */
async function withParts(file, found) {
  if (found.has(file)) return;
  found.add(file);
  const css = file.endsWith('.css');
  if (!css && !/\.m?js$/.test(file) || file.includes('/vendor/')) return;
  const text = await readFile(path.join(REPO, file), 'utf8');
  const names = css
    ? [...text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)].map((m) => m[1]).filter((u) => !/^(data:|#|https?:)/.test(u))
    : [...text.matchAll(/(?:^|\n)\s*(?:import|export)\b[^'"`;]*?from\s*['"](\.[^'"]+)['"]/g)].map((m) => m[1]);
  for (const name of names) await withParts(from(file, name), found);
}

export async function buildApp(out) {
  const html = appPage(await readFile(path.join(REPO, PAGE), 'utf8'));
  const files = new Set();
  for (const [, tag, url] of html.matchAll(/<(script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) await withParts(from(PAGE, url), files);
  for (const file of [...files, ...FETCHED]) {
    await mkdir(path.dirname(path.join(out, file)), { recursive: true });
    await cp(path.join(REPO, file), path.join(out, file), { recursive: true });
  }
  await mkdir(path.dirname(path.join(out, PAGE)), { recursive: true });
  await writeFile(path.join(out, PAGE), html);
  return [...files];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error('Say where: build-app.mjs <output folder>'); process.exit(1); }
  console.log(`Gathered the Fake Book: ${(await buildApp(path.resolve(process.argv[2]))).length} files, and its sounds, fonts and readers.`);
}
