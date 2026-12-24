#!/usr/bin/env node
// Lists JS and CSS files under assets/ that no page, script or data file names, so dead files don't pile up.
// A warning only: names can be built in code. A file that should stay goes in KEEP with the reason.
//   npm run check:unused-code
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(path.dirname(path.dirname(fileURLToPath(import.meta.url))));
const PIONEER = "finished lab from Oct 2026 whose lesson page was never written (its photos are in assets/images/lessons/)";
export const KEEP = {
  "assets/js/lessons/chuck-hull.js": PIONEER,
  "assets/js/lessons/ed-catmull.js": PIONEER,
  "assets/js/lessons/ivan-sutherland.js": PIONEER,
  "assets/js/lessons/pierre-bezier.js": PIONEER,
  "assets/js/lessons/measuring-length-core.js": "tested maths the Measuring Length lesson should use instead of its own copy",
};

// Finds the ending first, then looks back for the name: much faster than one pattern on long minified lines.
function* namesIn(text) {
  for (const { index, 0: ending } of text.matchAll(/\.(?:mjs|js|css)\b/g)) {
    const [stem] = text.slice(Math.max(0, index - 120), index).match(/[\w@.-]*$/);
    if (stem) yield stem + ending;
  }
}

// files: every tracked path. read(path) returns its text. Returns the unnamed ones, KEEP included.
export function findUnused(files, read) {
  const candidates = files.filter((f) => /^assets\/(js|css)\/.+\.(mjs|js|css)$/.test(f) && !f.startsWith("assets/js/vendor/"));
  // Tests and docs don't count: a file only they name is on no page.
  const readers = files.filter((f) => /\.(html|mjs|cjs|js|css|json)$/.test(f) && !/^(apps|docs|tests|\.claude|assets\/(vendor|data|geodata)|assets\/js\/vendor)\//.test(f)
    && f !== "scripts/check/check-unused-code.mjs");
  const namedBy = new Map();
  for (const file of readers) {
    for (const name of namesIn(read(file))) {
      const by = namedBy.get(name) ?? namedBy.set(name, new Set()).get(name);
      by.add(file);
    }
  }
  // Skins load as skins/<id>.css from the registry.
  const registry = files.includes("assets/js/skin-registry.js") ? read("assets/js/skin-registry.js") : "";
  const skins = new Set([...registry.matchAll(/["']?\bid["']?:\s*["']([\w-]+)["']/g)].map((m) => `assets/css/skins/${m[1]}.css`));
  return candidates.filter((f) => !skins.has(f) && ![...(namedBy.get(path.basename(f)) ?? [])].some((by) => by !== f));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = execFileSync("git", ["-c", "core.quotepath=off", "ls-files"], { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    .split("\n").filter((f) => f && existsSync(path.join(ROOT, f)));
  const unused = findUnused(files, (f) => readFileSync(path.join(ROOT, f), "utf8"));
  const fresh = unused.filter((f) => !KEEP[f]);
  const stale = Object.keys(KEEP).filter((f) => !unused.includes(f));
  for (const f of fresh) console.warn(`[unused-code] warning: nothing names ${f}`);
  for (const f of stale) console.warn(`[unused-code] warning: ${f} is in use or gone; take it off the KEEP list`);
  console.log(`[unused-code] ${fresh.length} unused file(s), ${unused.length - fresh.length} kept on purpose.`);
}
