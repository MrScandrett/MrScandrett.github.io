#!/usr/bin/env node
// Runs the hand-run page checks in tests/pages/: scripts that open one lesson or tool and use it.
// They don't run on deploy, so run the ones for a page after changing it.
//
//   npm run test:pages -- pivot          every check whose name contains "pivot"
//   npm run test:pages -- eq reverb      several names
//   npm run test:pages -- --list         just list them
//   npm run test:pages -- --all          all of them (several minutes)
//
// Starts its own copy of serve-local.js on a free port and passes the address as SITE_URL, so it always
// tests this folder's files. To run one by hand: SITE_URL=http://127.0.0.1:8080 node tests/pages/<file>
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AT_ONCE = 3;                 // more than this and heavy pages starve each other
const LIMIT = 6 * 60 * 1000;       // per check

const args = process.argv.slice(2);
const names = args.filter((a) => !a.startsWith("-"));
const all = fs.readdirSync(path.join(ROOT, "tests/pages")).filter((f) => /\.[cm]?js$/.test(f)).sort();
const files = names.length ? all.filter((f) => names.some((n) => f.includes(n))) : all;
if (args.includes("--list") || (!names.length && !args.includes("--all"))) {
  console.log(all.join("\n"));
  console.log(`\n${all.length} page checks. Run some with: npm run test:pages -- <part of a name>`);
  process.exit(0);
}
if (!files.length) {
  console.error(`No page check matches "${names.join(" ")}". See: npm run test:pages -- --list`);
  process.exit(1);
}

const port = await new Promise((resolve) => {
  const probe = net.createServer().listen(0, "127.0.0.1", () => { const p = probe.address().port; probe.close(() => resolve(p)); });
});
const site = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["serve-local.js"], {
  cwd: ROOT, env: { ...process.env, PORT: String(port), ADMIN_PASS: "" }, stdio: "ignore",
});
process.on("exit", () => server.kill());
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => process.exit(1));
for (const deadline = Date.now() + 20000; ;) {
  if (await fetch(site + "/404.html").then((r) => r.ok, () => false)) break;
  if (Date.now() > deadline || server.exitCode !== null) { console.error("serve-local.js did not start."); process.exit(1); }
  await new Promise((r) => setTimeout(r, 200));
}

const run = (file) => new Promise((resolve) => {
  const started = Date.now();
  let output = "";
  const child = spawn(process.execPath, [path.join("tests/pages", file)], { cwd: ROOT, env: { ...process.env, SITE_URL: site } });
  const timer = setTimeout(() => { output += `\nStopped after ${LIMIT / 60000} minutes.`; child.kill(); }, LIMIT);
  child.stdout.on("data", (d) => { output += d; });
  child.stderr.on("data", (d) => { output += d; });
  child.on("close", (code) => {
    clearTimeout(timer);
    const ok = code === 0;
    console.log(`${ok ? "✔" : "✖"} ${file}  ${Math.round((Date.now() - started) / 1000)}s`);
    if (!ok) console.log(output.trimEnd().replace(/^/gm, "    "));
    resolve(ok);
  });
});

const queue = [...files], failed = [];
await Promise.all(Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
  for (let file; (file = queue.shift());) if (!await run(file)) failed.push(file);
}));
console.log(failed.length ? `\n${failed.length} of ${files.length} failed: ${failed.join(", ")}` : `\nAll ${files.length} passed.`);
process.exit(failed.length ? 1 : 0);
