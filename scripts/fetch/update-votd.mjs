// Saves today's verse to assets/data/votd.json. The daily GitHub workflow runs it.
import { mkdir, writeFile } from "node:fs/promises";
import { todaysVerse } from "../../workers/site/verse.mjs";

const OUTPUT_PATH = new URL("../../assets/data/votd.json", import.meta.url);

async function main() {
  const payload = await todaysVerse();
  await mkdir(new URL("../../assets/data/", import.meta.url), { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  process.stdout.write(`Wrote ${OUTPUT_PATH.pathname} — ${payload.reference}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
