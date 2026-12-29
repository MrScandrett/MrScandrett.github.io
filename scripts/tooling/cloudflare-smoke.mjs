// Network checks shared by the production and isolated staging verification commands.
import { SITE_ORIGIN } from "./site-origin.mjs";

export async function checkCloudflareRoutes({ site, staging = false, media, notFoundBytes, request = fetch }) {
  const problems = [];
  const get = (origin, pathname, options = {}) => request(origin + pathname, {
    redirect: "manual", signal: AbortSignal.timeout(10_000), ...options,
  });
  async function check(label, fn) {
    try {
      if (!(await fn())) problems.push(label);
    } catch (error) {
      problems.push(`${label} (${error.message})`);
    }
  }

  await check("home: incorrect status, canonical URL, or indexing header", async () => {
    const res = await get(site, "/");
    const html = await res.text();
    const canonical = html.match(/<link\b[^>]*\brel=["']?canonical["']?[^>]*\bhref=["']?([^"'\s>]+)[^>]*>/i)?.[1];
    const noindex = /\bnoindex\b/i.test(res.headers.get("X-Robots-Tag") || "");
    return res.status === 200 && canonical === SITE_ORIGIN + "/" && noindex === staging;
  });
  await check("folder route: /tutorial must redirect internally with the query preserved", async () => {
    const res = await get(site, "/tutorial?check=1");
    const destination = res.headers.get("Location");
    return [301, 308].includes(res.status) && destination &&
      new URL(destination, site).href === site + "/tutorial/?check=1";
  });
  await check("page route: /library must redirect to /library.html with the query preserved", async () => {
    const res = await get(site, "/library?check=1");
    const destination = res.headers.get("Location");
    return [301, 308].includes(res.status) && destination &&
      new URL(destination, site).href === site + "/library.html?check=1";
  });
  await check("404: missing page must return 404", async () => {
    const res = await get(site, "/__classroomos_deployment_check_missing__.html");
    return res.status === 404 && (!notFoundBytes || Buffer.from(await res.arrayBuffer()).equals(notFoundBytes));
  });
  await check("API: health must return versioned, read-only JSON without caching", async () => {
    const res = await get(site, "/api/v1/health");
    const body = await res.json();
    return res.status === 200 && body.apiVersion === "v1" && body.data?.status === "ok" &&
      body.data?.access === "read-only" && res.headers.get("Cache-Control") === "no-store";
  });
  await check("API: published lesson catalog must return a bounded page", async () => {
    const res = await get(site, "/api/v1/lessons?limit=1");
    const body = await res.json();
    return res.status === 200 && body.apiVersion === "v1" && Array.isArray(body.data) &&
      body.data.length === 1 && body.meta?.limit === 1 && body.meta.total >= 1 &&
      typeof body.data[0].id === "string" && /^lessons\//.test(body.data[0].url);
  });
  if (media) await check("media: 4-byte range request must return 206 and the correct bytes", async () => {
    const res = await get(site, "/" + encodeURI(media.path), { headers: { Range: "bytes=0-3" } });
    return res.status === 206 && /^bytes 0-3\/\d+$/.test(res.headers.get("Content-Range") || "") &&
      Buffer.from(await res.arrayBuffer()).equals(media.bytes);
  });
  if (!staging && site === SITE_ORIGIN) {
    await check("http: plaintext requests must redirect to HTTPS with path and query preserved", async () => {
      const res = await get("http://mrscandrett.fun", "/move-in.html?check=1");
      return [301, 308].includes(res.status) && res.headers.get("Location") === SITE_ORIGIN + "/move-in.html?check=1";
    });
    await check("www: redirect must preserve the path and query", async () => {
      const res = await get("https://www.mrscandrett.fun", "/move-in.html?check=1");
      return [301, 308].includes(res.status) && res.headers.get("Location") === SITE_ORIGIN + "/move-in.html?check=1";
    });
  }
  return problems;
}
