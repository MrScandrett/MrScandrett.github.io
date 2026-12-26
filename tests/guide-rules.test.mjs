// The guide is CLAUDE.md plus one file per topic in .claude/rules/. A rule file loads when a file matching its `paths:`
// is opened, so a pattern that matches nothing (its files were moved) would silently switch the rule off.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const rules = readdirSync(new URL("../.claude/rules/", import.meta.url)).filter((name) => name.endsWith(".md"));
const files = execFileSync("git", ["-c", "core.quotepath=off", "ls-files"], {
  cwd: new URL("..", import.meta.url), encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
}).split("\n");

function toRegExp(glob) {
  const body = glob.replace(/\*\*\/|\*\*|\*|[.+?^${}()|[\]\\]/g, (m) =>
    ({ "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*" })[m] ?? `\\${m}`);
  return new RegExp(`^${body}$`);
}

test("every rule file's patterns match real files", () => {
  for (const name of rules) {
    const header = read(`.claude/rules/${name}`).match(/^---\npaths:\n((?: {2}- ".+"\n)+)---\n/);
    assert.ok(header, `${name} needs a paths: header`);
    for (const [, glob] of header[1].matchAll(/- "(.+)"/g)) {
      const pattern = toRegExp(glob);
      assert.ok(files.some((file) => pattern.test(file)), `${name}: nothing matches ${glob}`);
    }
  }
});

test("CLAUDE.md lists every rule file once, and stays short", () => {
  const guide = read("CLAUDE.md");
  const listed = [...guide.matchAll(/^\| `([\w-]+\.md)` \|/gm)].map((m) => m[1]);
  assert.deepEqual(listed.sort(), [...rules].sort());
  assert.ok(Buffer.byteLength(guide) < 25_000, "CLAUDE.md is loaded into every session: move topic rules to .claude/rules/");
});
