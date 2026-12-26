// Readies dist/ (from `npm run build:dist`) for Cloudflare: adds the headers file and stops early
// if the site has outgrown the free plan's limits.
import { copyFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIST = path.join(ROOT, "dist");
const MAX_FILES = 20_000;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

await stat(path.join(DIST, "index.html")).catch(() => {
  console.error("dist/ is missing. Run `npm run build:dist` first.");
  process.exit(1);
});
await copyFile(path.join(ROOT, "workers", "site", "_headers"), path.join(DIST, "_headers"));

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
console.log(`dist/ is ready for Cloudflare: ${files.length} files, none over 25 MiB.`);
