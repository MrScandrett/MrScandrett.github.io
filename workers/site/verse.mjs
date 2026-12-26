// Today's verse from Our Manna (free, no key, NIV: https://ourmanna.com/api). One reader for both
// sites: scripts/fetch/update-votd.mjs saves it into the repository for GitHub Pages, and worker.js asks
// for it directly, so mrscandrett.fun has a new verse each day without publishing anything.

export const VERSE_URL = "https://beta.ourmanna.com/api/v1/get?format=json&order=daily";

export async function todaysVerse(options = {}) {
  const res = await fetch(VERSE_URL, { headers: { "user-agent": "verse-of-the-day/1.0" }, ...options });
  if (!res.ok) throw new Error(`Our Manna HTTP ${res.status} ${res.statusText}`);

  const data = await res.json();
  const details = data?.verse?.details;
  if (!details?.text || !details?.reference) {
    throw new Error(`Unexpected Our Manna response shape: ${JSON.stringify(data).slice(0, 200)}`);
  }

  const version = details.version?.abbreviation || "NIV";
  return {
    fetchedAt: new Date().toISOString(),
    source: "https://www.bible.com/verse-of-the-day",
    sourceLabel: `Our Manna · ${version}`,
    reference: `${details.reference} (${version})`,
    text: details.text.trim(),
    deeplink: "https://www.bible.com/verse-of-the-day",
  };
}
