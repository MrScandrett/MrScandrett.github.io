// Builds the small site that replaces mrscandrett.github.io once the main repository is private.
// Output: output/old-address/ (not published by anything yet). See workers/old-address/README.md.
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const FROM = path.join(ROOT, "workers", "old-address");
// Files that students' own pages load from the old address (Rosetta 2D, and the pictures in
// "Build your student page"). A page can't be forwarded for these, so real copies stay.
const KEEP = ["assets/js/rosetta2d/rosetta2d.mjs", "assets/thumbs/dna.png", "assets/thumbs/code-org-thumb.jpg"];

export async function buildOldAddress(out = path.join(ROOT, "output", "old-address")) {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });
  const { outputFiles } = await esbuild.build({
    entryPoints: [path.join(FROM, "sender.mjs")], bundle: true, minify: true, write: false, format: "iife", target: "es2022",
  });
  const page = await readFile(path.join(FROM, "index.html"), "utf8");
  const script = `<script>${outputFiles[0].text.trim()}</script>`;
  const html = page.replace("<script>/* sender */</script>", () => script);
  if (html === page) throw new Error("index.html lost its script placeholder");
  // GitHub Pages shows 404.html for every address that has no file: all the old lesson links.
  for (const name of ["index.html", "404.html"]) await writeFile(path.join(out, name), html);
  await copyFile(path.join(FROM, "sw.js"), path.join(out, "sw.js"));
  await writeFile(path.join(out, ".nojekyll"), "");
  for (const file of KEEP) {
    await mkdir(path.dirname(path.join(out, file)), { recursive: true });
    await copyFile(path.join(ROOT, file), path.join(out, file));
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`Built ${path.relative(ROOT, await buildOldAddress())}/`);
