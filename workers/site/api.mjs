import { publicCatalog, routeCatalog, SOURCES } from "../../assets/js/classroom-api/catalog.mjs";

// Only the two fixed public assets can enter the API. No cookies, credentials or request
// headers are forwarded to the static binding. Cache only normalized results per binding.
const catalogs = new WeakMap();
export function assetLoader(assets, origin) {
  if (!catalogs.has(assets)) catalogs.set(assets, new Map());
  const cache = catalogs.get(assets);
  return async kind => {
    if (cache.has(kind)) return cache.get(kind);
    // Cache values, not pending binding I/O: concurrent Worker requests must
    // never await a different request's in-flight asset fetch.
    const response = await assets.fetch(new Request(new URL("/" + SOURCES[kind], origin)));
    if (!response.ok) throw new Error("Catalog unavailable");
    const rows = publicCatalog(kind, await response.json());
    cache.set(kind, rows);
    return rows;
  };
}

export async function serveApi(request, load) {
  const url = new URL(request.url);
  const result = await routeCatalog(url, request.method, load);
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": result.status === 200 && !["/api/v1/health", "/api/v1/health/"].includes(url.pathname)
      ? "public, max-age=60" : "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex",
  };
  if (result.status === 405) headers.Allow = "GET, HEAD";
  return new Response(request.method === "HEAD" ? null : JSON.stringify(result.body), { status: result.status, headers });
}
