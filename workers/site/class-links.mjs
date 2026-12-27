export const validSlug = value => /^[a-z0-9][a-z0-9-]{0,47}$/.test(value);
export const lookup = 'SELECT title, lessons FROM class_links WHERE slug = ?1 AND published = 1 AND (starts_at IS NULL OR starts_at <= ?2) AND (expires_at IS NULL OR expires_at > ?2)';
export function validateQueue(title, ids, live) {
  return typeof title === "string" && title.trim().length > 0 && title.length <= 60 && !/[\x00-\x1f]/.test(title) &&
    Array.isArray(ids) && ids.length >= 1 && ids.length <= 12 && new Set(ids).size === ids.length &&
    ids.every(id => typeof id === "string" && /^[a-z0-9][a-z0-9/-]{0,159}$/.test(id) && live.has(id));
}

export async function classLink(request, db, load) {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };
  const reply = (status, text) => new Response(request.method === "HEAD" ? null : text, { status, headers });
  const slug = new URL(request.url).pathname.slice("/class/".length);
  const missing = () => reply(404, "This class link is unavailable. Ask your teacher for the current link.");
  if (!validSlug(slug)) return missing();
  try {
    const row = await db.prepare(lookup).bind(slug, Math.floor(Date.now()/1000)).first();
    if (!row) return missing();
    const live = new Set((await load("lessons")).map(x => x.id));
    // A lesson retired after the link was saved is left out; the rest of the class still opens.
    const ids = JSON.parse(row.lessons).filter(id => live.has(id));
    if (!validateQueue(row.title, ids, live)) return missing();
    headers.Location = "/index.html?" + new URLSearchParams({ queue: ids.join(","), qtitle: row.title });
    return new Response(null, { status: 302, headers });
  } catch {
    return reply(503, "Class links are temporarily unavailable. Open /steam-lessons.html or use the original queue link.");
  }
}
