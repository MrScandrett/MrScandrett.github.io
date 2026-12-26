// One public, read-only contract for the Worker, local development and static/offline clients.
// Never serialize entire source records: the showcase manifest also contains attribution fields.
export const VERSION = "v1";
export const GRADES = ["K-2", "3-5", "6-8", "9-12"];
export const SOURCES = Object.freeze({ lessons: "data/lessons.json", projects: "apps/manifest.json" });
const lessonId = /^[a-z0-9][a-z0-9-]*(?:\/[a-z0-9][a-z0-9-]*)*$/;
const slug = /^[a-z0-9][a-z0-9-]*$/;
const lessonPath = /^lessons\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.html(?:#[a-z0-9-]+)?$/i;
const strings = value => Array.isArray(value) ? value.filter(x => typeof x === "string") : [];
const str = value => typeof value === "string" ? value : "";
const fold = value => value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const words = value => fold(value).match(/[\p{L}\p{N}]+/gu) || [];

export function publicCatalog(kind, source) {
  const rows = kind === "lessons" ? source?.lessons : source;
  if (!Array.isArray(rows)) throw new Error("Invalid catalog");
  const ids = new Set(), result = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") throw new Error("Invalid catalog record");
    if (kind === "lessons" && row.status !== "live") continue;
    const id = kind === "lessons" ? row.id : row.slug;
    if (typeof id !== "string" || !(kind === "lessons" ? lessonId : slug).test(id) || ids.has(id)) {
      throw new Error("Invalid or duplicate catalog ID");
    }
    ids.add(id);
    if (kind === "lessons") {
      if (!str(row.title) || !lessonPath.test(str(row.url))) throw new Error("Invalid lesson");
      result.push({
        id, title: row.title, url: row.url, icon: str(row.icon), primaryModule: str(row.primaryModule),
        alsoAppearsIn: strings(row.alsoAppearsIn), learningPaths: strings(row.learningPaths),
        grades: strings(row.grades).filter(grade => GRADES.includes(grade)), lessonType: str(row.lessonType),
        keywords: strings(row.keywords), summary: str(row.summary),
      });
    } else {
      if (!str(row.name) || row.url !== "./apps/" + id + "/") throw new Error("Invalid project");
      result.push({ slug: id, title: row.name, url: "apps/" + id + "/", category: str(row.category),
        tech: strings(row.tech), tags: strings(row.tags) });
    }
  }
  return result;
}

class QueryError extends Error {}
function queryOptions(params, allowed) {
  const values = Object.create(null);
  for (const [key, value] of params) {
    if (!allowed.includes(key) || Object.hasOwn(values, key) || value.length > 160) {
      throw new QueryError("Invalid or repeated query parameter.");
    }
    values[key] = value.trim();
  }
  return values;
}
function integer(value, fallback, max, min = 0) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max) throw new QueryError("Pagination value out of range.");
  return Number(value);
}
function searchable(row) {
  return [row.title, row.id || row.slug, row.summary, row.primaryModule, row.category,
    ...(row.keywords || []), ...(row.learningPaths || []), ...(row.tags || []), ...(row.tech || [])].filter(Boolean).join(" ");
}
function matches(row, terms) {
  const haystack = words(searchable(row));
  return terms.every(term => haystack.some(word => word.startsWith(term)));
}
function list(rows, q, limit, offset) {
  const terms = words(q.q || "");
  const filtered = rows.filter(row =>
    (!q.grade || row.grades.includes(q.grade)) &&
    (!q.module || [row.primaryModule, ...row.alsoAppearsIn].some(name => fold(name) === fold(q.module))) &&
    (!q.category || fold(row.category) === fold(q.category)) &&
    (!terms.length || matches(row, terms)));
  return { data: filtered.slice(offset, offset + limit), meta: {
    total: filtered.length, offset, limit, nextOffset: offset + limit < filtered.length ? offset + limit : null,
  } };
}
const ok = (data, meta) => ({ status: 200, body: { apiVersion: VERSION, data, ...(meta ? { meta } : {}) } });
const error = (status, code, message) => ({ status, body: { apiVersion: VERSION, error: { code, message } } });
export const unavailable = () => error(503, "catalog_unavailable", "The public catalog is temporarily unavailable.");
export const isApiPath = path => path === "/api" || path.startsWith("/api/");
export const isVersionedPath = path => path === "/api" || path === "/api/" || /^\/api\/v\d+(?:\/|$)/.test(path);

// load(kind) must return normalized public rows. No user-provided path becomes a storage key.
export async function routeCatalog(url, method, load) {
  if (!["GET", "HEAD"].includes(method)) return error(405, "method_not_allowed", "Use GET or HEAD.");
  const path = url.pathname.replace(/\/$/, "");
  try {
    if (path === "/api" || path === "/api/v1") {
      queryOptions(url.searchParams, []);
      return ok({ name: "ClassroomOS Public API", version: VERSION, access: "read-only",
        endpoints: ["health", "lessons", "lessons/:id", "modules", "projects", "projects/:slug"].map(p => "/api/v1/" + p) });
    }
    if (path === "/api/v1/health") {
      queryOptions(url.searchParams, []);
      return ok({ status: "ok", access: "read-only" });
    }
    if (path === "/api/v1/modules") {
      queryOptions(url.searchParams, []);
      const counts = new Map();
      for (const row of await load("lessons")) {
        for (const name of new Set([row.primaryModule, ...row.alsoAppearsIn].filter(Boolean))) {
          counts.set(name, (counts.get(name) || 0) + 1);
        }
      }
      return ok([...counts].map(([name, lessonCount]) => ({ name, lessonCount })).sort((a,b) => a.name.localeCompare(b.name)));
    }
    const match = /^\/api\/v1\/(lessons|projects)(?:\/(.+))?$/.exec(path);
    if (!match) return error(404, "not_found", "Unknown API endpoint.");
    const [, kind, encoded] = match;
    if (!encoded) {
      // Validate query before reading the catalog, even if the data is unavailable.
      const columns = kind === "lessons" ? ["grade", "module"] : ["category"];
      const options = queryOptions(url.searchParams, ["q", "limit", "offset", ...columns]);
      const limit = integer(options.limit, 30, 100, 1), offset = integer(options.offset, 0, 10_000);
      if (options.grade !== undefined && !GRADES.includes(options.grade)) throw new QueryError("Unknown grade band.");
      const { data, meta } = list(await load(kind), options, limit, offset);
      return ok(data, meta);
    }
    queryOptions(url.searchParams, []);
    let id;
    try { id = decodeURIComponent(encoded); } catch { throw new QueryError("Invalid identifier."); }
    if (id.length > 160 || !(kind === "lessons" ? lessonId : slug).test(id)) throw new QueryError("Invalid identifier.");
    const row = (await load(kind)).find(item => (item.id || item.slug) === id);
    return row ? ok(row) : error(404, "not_found", "Published item not found.");
  } catch (err) {
    if (err instanceof QueryError) return error(400, "invalid_query", err.message);
    return unavailable();
  }
}
