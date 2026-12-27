import { validSlug, validateQueue } from "../site/class-links.mjs";
import { authorized } from "./auth.mjs";
export const origin = "https://teacher.mrscandrett.fun";
const headers = {
  "Cache-Control":"private, no-store", "X-Robots-Tag":"noindex, nofollow", "Referrer-Policy":"no-referrer",
  "X-Content-Type-Options":"nosniff", "Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};
const json = (value,status=200) => Response.json(value,{status,headers});
const error = (message,status=400) => json({error:message},status);
export async function dashboard(req,env,resources,get=fetch) {
  const url = new URL(req.url);
  if (url.origin !== origin || !(await authorized(req,env,get))) return error("Access denied",403);
  const path = url.pathname;
  try {
    if (req.method === "GET") {
      if (path === "/" || path === "/app.js") return new Response(path === "/" ? resources.html : resources.js,{
        headers:{...headers,"Content-Type":path === "/" ? "text/html; charset=utf-8" : "text/javascript; charset=utf-8"}});
      if (path === "/lessons") return json(resources.lessons);
      if (path === "/links") return json((await env.CLASS_LINKS.prepare("SELECT * FROM class_links ORDER BY title,slug").all()).results);
      if (path.startsWith("/qr/") && validSlug(path.slice(4))) return new Response(resources.qr("https://mrscandrett.fun/class/"+path.slice(4)),{headers:{...headers,"Content-Type":"image/svg+xml"}});
      return error("Unknown route",404);
    }
    if (path !== "/links" || req.method !== "POST") return error("Unsupported action",405);
    if (req.headers.get("Origin") !== origin || req.headers.get("Content-Type") !== "application/json" ||
        req.headers.get("X-Teacher") !== "1") return error("Untrusted request",403);
    if (Number(req.headers.get("content-length") ?? Infinity)>8192) return error("Too large",413);
    const data = await req.json().catch(()=>null);
    if (!data || typeof data.slug !== "string" || !validSlug(data.slug) || !Number.isSafeInteger(data.revision) || data.revision<0)
      return error("Check the short link.");
    const {slug, revision, title, lessons, published, starts_at:start, expires_at:end} = data;
    const db = env.CLASS_LINKS;
    let statement;
    if (data.action === "delete" && revision) {
      statement = db.prepare("DELETE FROM class_links WHERE slug=? AND revision=?").bind(slug,revision);
    } else {
      if (data.action !== "save" || typeof published !== "boolean" ||
          !validateQueue(title,lessons,new Set(resources.lessons.map(x=>x.id))) ||
          ![start,end].every(t=>t===null || (Number.isSafeInteger(t) && t>0 && t<253402300800)) ||
          (start && end && start>=end)) return error("Check the title, lessons and schedule.");
      const args = [title.trim(), JSON.stringify(lessons), Number(published),start,end,slug];
      statement = revision
        ? db.prepare("UPDATE class_links SET title=?, lessons=?, published=?, starts_at=?, expires_at=?, revision=revision+1 WHERE slug=? AND revision=?").bind(...args,revision)
        : db.prepare("INSERT INTO class_links(title,lessons,published,starts_at,expires_at,slug) VALUES(?,?,?,?,?,?) ON CONFLICT(slug) DO NOTHING").bind(...args);
    }
    const result = await statement.run();
    return result.meta.changes===1 ? json({ok:true}) : error("That link exists or changed. Refresh before editing.",409);
  } catch { return error("Dashboard unavailable. Check the database connection and migrations.",503); }
}
