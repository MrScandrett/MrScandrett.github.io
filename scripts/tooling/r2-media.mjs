import { readFile, writeFile, mkdir, readdir, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { eligible, maxBytes, objectKey, types } from "../../workers/site/public-assets.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const [mode, target, ...extra] = process.argv.slice(2);
if (!["plan", "upload", "verify"].includes(mode) || !["staging", "production"].includes(target) || extra.length)
  throw new Error("Use r2-media.mjs plan|upload|verify staging|production");
const staging = target === "staging";
const base = join(root, "workers/site");
const config = JSON.parse((await readFile(join(base, staging ? "wrangler.staging.jsonc" : "wrangler.jsonc"), "utf8")).replace(/^\s*\/\/.*$/gm, ""));
const directory = resolve(base, config.assets.directory);
const out = join(root, "output", "r2-" + target);
const bucket = "classroomos-public-" + target;
const files = {};
const sha = data => createHash("sha256").update(data).digest("hex");
for (const folder of ["audio", "media", "models", "scores"]) {
  const prefix = "/assets/" + folder + "/";
  for (const name of (await readdir(join(directory, prefix), { recursive: true })).sort()) {
    const path = prefix + name;
    if (!eligible(path)) continue;
    const file = join(directory, path);
    const { size } = await stat(file);
    if (size < 1024 * 1024 || size > maxBytes) continue;
    files[path] = { size, hash: sha(await readFile(file)) };
  }
}
if (!Object.keys(files).length) throw new Error("No published assets selected");
const plan = JSON.stringify(files, null, 2);
const manifest = join(out, "files.json");
const configFile = join(out, "wrangler.json");
config.main = "../../workers/site/worker.js";
config.assets.directory = staging ? "../cloudflare-staging" : "../../dist";
config.assets.run_worker_first.push(...Object.keys(files).filter(path => /\.(glb|pdf)$/.test(path)));
config.vars = { ...config.vars, PUBLIC_FILES: files };
config.r2_buckets = [{ binding: "PUBLIC_MEDIA", bucket_name: bucket }];
const serialized = JSON.stringify(config, null, 2);
if (mode === "plan") {
  await mkdir(out, { recursive: true });
  await writeFile(manifest, plan);
  await writeFile(configFile, serialized);
} else {
  if (await readFile(manifest, "utf8") !== plan || await readFile(configFile, "utf8") !== serialized)
    throw new Error("Build or config changed. Regenerate and review the plan.");
  for (const [path, { hash }] of Object.entries(files)) {
    const key = bucket + "/" + objectKey(hash);
    const wrangler = (...args) => execFileSync("npx", ["--yes", "wrangler@4.177.0", "r2", "object", ...args, "--remote", "--config", configFile], { cwd: root, stdio: "inherit" });
    if (mode === "upload") wrangler("put", key, "--file", join(directory, path), "--content-type", types[path.split(".").pop()]);
    const downloaded = join(out, hash + ".check");
    wrangler("get", key, "--file", downloaded);
    if (sha(await readFile(downloaded)) !== hash) throw new Error("Remote mismatch " + path);
  }
}
console.log(mode, bucket, Object.keys(files).length, "files,", Object.values(files).reduce((n, f) => n + f.size, 0), "bytes");
