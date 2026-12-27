// Teacher-only CLI. No HTTP write route or remote database selection.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { validSlug, validateQueue } from "../../workers/site/class-links.mjs";

process.chdir(fileURLToPath(new URL("../../", import.meta.url)));
const [action, slug, link, expiry, ...extra] = process.argv.slice(2);
const usage = "Use init | list | save SLUG 'QUEUE_URL' [YYYY-MM-DD] | hide SLUG | delete SLUG";
const wrangler = (...args) => execFileSync(process.env.WRANGLER_JS ? process.execPath : "npx",
  [...(process.env.WRANGLER_JS ? [process.env.WRANGLER_JS] : ["--yes","wrangler@4.177.0"]), "d1", ...args,
    "--config","workers/site/wrangler.d1-local.jsonc","--local","--persist-to","output/phase5-local"], { stdio: "inherit" });
const execute = sql => wrangler("execute", "CLASS_LINKS", "--command", sql);
const quote = str => "'" + str.replaceAll("'", "''") + "'";
if (extra.length || (action !== "save" && link !== undefined)) throw Error(usage);
if (action === "init" && !slug) wrangler("migrations","apply","CLASS_LINKS");
else if (action === "list" && !slug) execute("SELECT * FROM class_links ORDER BY slug");
else if (!slug || !validSlug(slug)) throw Error(usage);
else if (action === "hide") execute("UPDATE class_links SET published=0,revision=revision+1 WHERE slug="+quote(slug));
else if (action === "delete") execute("DELETE FROM class_links WHERE slug="+quote(slug));
else if (action === "save" && link) {
  const params = new URL(link, "https://mrscandrett.fun/").searchParams;
  const ids = (params.get("queue") || "").split(",");
  const title = params.get("qtitle") || "Today’s Class Queue";
  const live = new Set(JSON.parse(readFileSync("dist/data/lessons.json","utf8")).lessons.filter(x => x.status === "live").map(x => x.id));
  if (!validateQueue(title, ids, live)) throw Error("Use 1–12 distinct live lesson IDs and a title up to 60 characters.");
  const time = expiry === undefined ? null : Date.parse(expiry+"T00:00:00Z");
  if (time !== null && (!Number.isFinite(time) || time <= Date.now() || new Date(time).toISOString().slice(0,10) !== expiry))
    throw Error("Expiry must be a future date (midnight UTC).");
  execute(`INSERT INTO class_links(slug,title,lessons,published,expires_at)
    VALUES(${quote(slug)},${quote(title)},${quote(JSON.stringify(ids))},1,${time === null ? "NULL" : time/1000})
    ON CONFLICT(slug) DO UPDATE SET title=excluded.title,lessons=excluded.lessons,
    published=1,starts_at=NULL,expires_at=excluded.expires_at,revision=class_links.revision+1`);
  console.log("Local preview: /class/" + slug);
} else throw Error(usage);
