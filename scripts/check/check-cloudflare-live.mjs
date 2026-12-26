// After publishing: is mrscandrett.fun really serving the dist/ that was just built?
// A new version takes a few seconds to reach every Cloudflare server, so each file gets several tries.
// Usage: node scripts/check/check-cloudflare-live.mjs [https://another-address]
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIST = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."), "dist");
const SITE = (process.argv[2] || "https://mrscandrett.fun").replace(/\/$/, "");
const GIVE_UP = Date.now() + 90_000;
const SAMPLE = 60;

// sw.js lists a fingerprint of every asset, so it only matches when this exact build is live.
const files = new Set(["sw.js", "index.html", "404.html", "steam-lessons.html", "move-in.html"]);
const all = (await readdir(DIST, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && !entry.name.startsWith("_") && !entry.name.startsWith("."))
  .map((entry) => path.relative(DIST, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
  .filter((file) => file !== "assets/data/votd.json") // the Worker answers this one itself
  .sort();
for (let i = 0; i < SAMPLE; i += 1) files.add(all[Math.floor((i * all.length) / SAMPLE)]);

async function problemWith(file) {
  const res = await fetch(`${SITE}/${encodeURI(file).replace(/[?#]/g, encodeURIComponent)}`, {
    signal: AbortSignal.timeout(20_000),
  });
  if (res.status !== 200) return `answered ${res.status}`;
  const live = Buffer.from(await res.arrayBuffer());
  return live.equals(await readFile(path.join(DIST, file))) ? "" : "is a different version";
}

async function settle(file) {
  for (;;) {
    const problem = await problemWith(file).catch((error) => `could not be read (${error.message})`);
    if (!problem || Date.now() > GIVE_UP) return problem && `${file} ${problem}`;
    await new Promise((resolve) => setTimeout(resolve, 4000));
  }
}

const queue = [...files];
const problems = [];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const problem = await settle(queue.shift());
      if (problem) problems.push(problem);
    }
  }),
);
const verse = await fetch(`${SITE}/assets/data/votd.json`).then((res) => res.json()).catch(() => null);
if (!verse?.text || !verse?.reference) problems.push("the verse of the day is missing");

if (problems.length) {
  console.error(`${SITE} does not match this build:\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`${SITE} is serving this build (${files.size} files compared). Verse: ${verse.reference}.`);
