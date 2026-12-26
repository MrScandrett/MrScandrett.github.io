// Readies dist/ (from `npm run build:dist`) for Cloudflare: adds the headers file and stops early
// if the site has outgrown the free plan's limits.
import { cp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SITE_ORIGIN } from "../tooling/site-origin.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SOURCE = path.join(ROOT, "dist");
const STAGING = process.argv.includes("--staging");
const DIST = STAGING ? path.join(ROOT, "output", "cloudflare-staging") : SOURCE;
const MAX_FILES = 20_000;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

await stat(path.join(SOURCE, "index.html")).catch(() => {
  console.error("dist/ is missing. Run `npm run build:dist` first.");
  process.exit(1);
});
// Refuse to publish stale pre-migration builds. Never change production assets for staging.
const robots = await readFile(path.join(SOURCE, "robots.txt"), "utf8");
if (!robots.split(/\r?\n/).includes(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`) || /^Disallow:\s*\/\s*$/mi.test(robots)) {
  throw new Error("dist/ has the wrong production discovery policy. Run npm run build:dist again.");
}
const headers = await readFile(path.join(ROOT, "workers", "site", "_headers"), "utf8");
if (/^\s*X-Robots-Tag:\s*noindex/im.test(headers)) {
  throw new Error("Production headers must not prevent indexing.");
}
if (STAGING) {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(path.dirname(DIST), { recursive: true });
  await cp(SOURCE, DIST, { recursive: true });
  await writeFile(path.join(DIST, "robots.txt"), "User-agent: *\nDisallow: /\n");
}
await writeFile(path.join(DIST, "_headers"), STAGING
  ? headers.replace(/^\/\*\n/m, "/*\n  X-Robots-Tag: noindex, nofollow\n")
  : headers);

const entries = await readdir(DIST, { recursive: true, withFileTypes: true });
const files = entries.filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name));
const tooBig = [];
for (const file of files) {
  const { size } = await stat(file);
  if (size > MAX_FILE_BYTES) tooBig.push(`${path.relative(DIST, file)} (${(size / 1024 / 1024).toFixed(1)} MiB)`);
}
if (files.length > MAX_FILES) console.error(`dist/ has ${files.length} files; Cloudflare's free plan allows ${MAX_FILES}.`);
if (tooBig.length) console.error(`Over Cloudflare's 25 MiB per file: ${tooBig.join(", ")}`);
if (files.length > MAX_FILES || tooBig.length) process.exit(1);
console.log(`${STAGING ? "Staging copy" : "dist/"} is ready for Cloudflare: ${files.length} files, none over 25 MiB.`);
