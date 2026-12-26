import { publicCatalog, routeCatalog, SOURCES, VERSION } from "./catalog.mjs";

export class ClassroomApiError extends Error {
  constructor(status, detail) {
    super(detail.message);
    this.name = "ClassroomApiError";
    this.status = status;
    this.code = detail.code;
  }
}

// Root derives from this module so nested pages, GitHub Pages and local previews work.
// A missing Worker or offline connection falls back to the same public static catalogs.
export function createClassroomApi({ base = new URL("../../../", import.meta.url), fetcher = fetch } = {}) {
  const root = new URL(base);
  const fallback = new Map();
  const load = kind => {
    if (!fallback.has(kind)) {
      const pending = (async () => {
        const res = await fetcher(new URL(SOURCES[kind], root), { credentials: "omit" });
        if (!res.ok) throw new Error("Catalog unavailable");
        return publicCatalog(kind, await res.json());
      })();
      fallback.set(kind, pending);
      pending.catch(() => { if (fallback.get(kind) === pending) fallback.delete(kind); });
    }
    return fallback.get(kind);
  };
  async function get(endpoint, params = {}) {
    const url = new URL("api/v1/" + endpoint, root);
    for (const [key, value] of Object.entries(params)) if (value !== undefined) url.searchParams.set(key, String(value));
    let result;
    try {
      const res = await fetcher(url, { headers: { Accept: "application/json" }, credentials: "omit" });
      if (res.headers.get("Content-Type")?.includes("application/json")) {
        const body = await res.json();
        if (body.apiVersion === VERSION && (body.error || Object.hasOwn(body, "data"))) result = { status: res.status, body };
      }
    } catch { /* fallback for static hosting and offline mode */ }
    if (!result || result.status === 503) {
      const path = new URL(url);
      path.pathname = "/api/v1/" + endpoint;
      result = await routeCatalog(path, "GET", load);
      if (result.status === 200) {
        // Health describes the catalog fallback, not the availability of the Worker.
        if (endpoint === "health") result.body.data = { status: "fallback", access: "read-only" };
        result.body.source = "static";
      }
    }
    if (result.status !== 200) throw new ClassroomApiError(result.status, result.body.error || { code: "request_failed", message: "Catalog request failed." });
    return { ...result.body, source: result.body.source || "api" };
  }
  return Object.freeze({
    health: () => get("health"),
    lessons: params => get("lessons", params),
    lesson: id => get("lessons/" + encodeURIComponent(id)),
    modules: () => get("modules"),
    projects: params => get("projects", params),
    project: id => get("projects/" + encodeURIComponent(id)),
  });
}
