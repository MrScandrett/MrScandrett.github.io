// Narrow route for published queues. Never send administrative data to students.
import { classLink } from "../site/class-links.mjs";
import catalog from "../../data/lessons.json";
const live = catalog.lessons.filter(row => row.status === "live");
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== "mrscandrett.fun" || !url.pathname.startsWith("/class/")) return new Response(null,{status:404});
    if (!["GET","HEAD"].includes(request.method)) return new Response(null,{status:405,headers:{Allow:"GET, HEAD"}});
    if (url.protocol !== "https:") return Response.redirect("https://mrscandrett.fun"+url.pathname, 308);
    return classLink(request, env.CLASS_LINKS, () => live);
  },
};
