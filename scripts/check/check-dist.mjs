import { access, readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_ORIGIN } from "../tooling/site-origin.mjs";

const ROOT = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const DIST = path.join(ROOT, "dist");
const REQUIRED = ["index.html", "404.html", "apps/manifest.json", "data/lessons.json", "assets/js/classroom-api/catalog.mjs", "assets/js/classroom-api/client.mjs", "manifest.webmanifest", "robots.txt", "sitemap.xml", "sw.js", "move-in.html"];
const FORBIDDEN = [
  "node_modules", "portal", "src", "scripts", "output", "tests", "reports",
  "generated_images", "docs", "workers",
  "student-projects", "student-projects-review",
  "package.json", "package-lock.json", "build-showcase.js", "publish_to_pages.js",
  "serve-local.js", ".pa11yci.json", "AGENTS.md", "CLAUDE.md", "README.md",
  "OSeditor.html", "assets/js/OSeditor-app.js", "assets/css/OSeditor.css", "data/app-sources.json",
];
// The November 2026 public bundle is 500.3 MiB after adding the complete
// Beethoven, Chopin and Mozart scores and the VSCO string-section and timpani
// samples. By 24 Nov 2026 ordinary lesson photos (all under 1 MiB each) had
// taken it to 516.3 MiB, so the budget moved from 512 to 544 MiB: roughly
// 28 MiB of headroom for lesson updates while still catching unexpected growth
// (GitHub Pages itself allows 1 GB). On 10 Dec 2026 more lesson updates (the
// Green Screen lesson's photos among them) reached 544.0 MiB, so the budget
// moved to 576 MiB, again ~32 MiB of headroom. On 1 Jan 2027 the site stood at
// about 570 MiB and the Bible reader's 287 public-domain pictures (up to 38 MiB)
// needed room, so the budget moved to 640 MiB, ~32 MiB of headroom once more.
const MAX_BYTES = 640 * 1024 * 1024;
// A single oversized thumbnail (a full-resolution photo dropped in instead of
// a resized one) can silently eat most of the MAX_BYTES margin on its own —
// see vla-telescope.jpg, once 9.1 MiB. Cap individual thumbnails well above
// the largest legitimate one on record (~1.1 MiB) so a regression fails loud.
const THUMBS_DIR = path.join(ROOT, "assets", "thumbs");
const MAX_THUMB_BYTES = 2 * 1024 * 1024;

async function exists(relativePath) {
  try {
    await access(path.join(DIST, relativePath));
    return true;
  } catch {
    return false;
  }
}

async function directorySize(directory) {
  let total = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    total += entry.isDirectory() ? await directorySize(entryPath) : (await stat(entryPath)).size;
  }
  return total;
}

async function oversizedThumbnails() {
  const oversized = [];
  let entries;
  try {
    entries = await readdir(THUMBS_DIR, { withFileTypes: true });
  } catch {
    return oversized;
  }
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const filePath = path.join(THUMBS_DIR, entry.name);
    const { size } = await stat(filePath);
    if (size > MAX_THUMB_BYTES) oversized.push({ name: entry.name, size });
  }
  return oversized;
}

const SITEMAP_ORIGIN = SITE_ORIGIN + "/";

async function checkSitemapTargets() {
  if (!(await exists("sitemap.xml"))) return { count: 0, missing: [] };
  const xml = await readFile(path.join(DIST, "sitemap.xml"), "utf8");
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
    m[1]
      .replaceAll("&amp;", "&")
      .replaceAll("&lt;", "<")
      .replaceAll("&gt;", ">")
  );
  const missingTargets = [];
  if (!locs.length) missingTargets.push("sitemap.xml contains no URLs");
  for (const loc of locs) {
    if (!loc.startsWith(SITEMAP_ORIGIN)) {
      missingTargets.push(`${loc} (unexpected origin)`);
      continue;
    }
    const rel = loc.slice(SITEMAP_ORIGIN.length);
    const targetPath = rel === "" || rel.endsWith("/") ? `${rel}index.html` : rel;
    if (!(await exists(targetPath))) missingTargets.push(targetPath);
  }
  return { count: locs.length, missing: missingTargets };
}

const missing = [];
for (const relativePath of REQUIRED) {
  if (!(await exists(relativePath))) missing.push(relativePath);
}
const leaked = [];
for (const relativePath of FORBIDDEN) {
  if (await exists(relativePath)) leaked.push(relativePath);
}
// A private page is missing from dist, so a link to it is a dead end for visitors.
// The visit desk apps must ship exactly as built: a second minifier once broke their script.
for (const app of ["power-paws", "music-lessons"]) {
  const [built, shipped] = await Promise.all([app, path.join(DIST, app)].map((dir) => readFile(path.join(dir, "index.html"), "utf8")));
  if (built !== shipped) { console.error(`dist/${app}/index.html differs from ${app}/index.html`); process.exitCode = 1; }
}
const homeLinksPrivate = (await readFile(path.join(DIST, "index.html"), "utf8")).includes('href="OSeditor.html');
const bytes = await directorySize(DIST);
const sizeMiB = bytes / 1024 / 1024;
const oversizedThumbs = await oversizedThumbnails();
const sitemap = await checkSitemapTargets();
const robots = await readFile(path.join(DIST, "robots.txt"), "utf8").catch(() => "");
const badRobots = !robots.split(/\r?\n/).includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`) || /^Disallow:\s*\/\s*$/mi.test(robots);

if (missing.length || leaked.length || homeLinksPrivate || bytes > MAX_BYTES || oversizedThumbs.length || sitemap.missing.length || badRobots) {
  if (badRobots) console.error("robots.txt must advertise the production sitemap and allow indexing.");
  if (homeLinksPrivate) console.error("dist/index.html links to OSeditor.html, which is not published.");
  if (missing.length) console.error(`Missing required public files: ${missing.join(", ")}`);
  if (leaked.length) console.error(`Private build/source paths leaked into dist: ${leaked.join(", ")}`);
  if (bytes > MAX_BYTES) console.error(`dist is ${sizeMiB.toFixed(1)} MiB; budget is ${MAX_BYTES / 1024 / 1024} MiB.`);
  for (const { name, size } of oversizedThumbs) {
    console.error(`assets/thumbs/${name} is ${(size / 1024 / 1024).toFixed(1)} MiB; per-thumbnail budget is ${MAX_THUMB_BYTES / 1024 / 1024} MiB. Resize/convert before committing.`);
  }
  if (sitemap.missing.length) {
    console.error(`Sitemap entries missing from dist: ${sitemap.missing.join(", ")}`);
  }
  process.exitCode = 1;
} else {
  console.log(`dist boundary passed: ${sizeMiB.toFixed(1)} MiB, ${REQUIRED.length} required files present, ${sitemap.count} sitemap URLs verified, no private source paths, no oversized thumbnails.`);
}
