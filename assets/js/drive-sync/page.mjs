// On any page, for someone signed in to Drive sync: copy that page's saved work up to their Drive
// while they work and when they leave. It never changes this device; My Work does that.
import { token } from "./google-drive.mjs";
import { toolsForPage } from "./tools.mjs";

const EVERY = 60000;

export function start(root) {
  const path = location.pathname.startsWith(root) ? location.pathname.slice(root.length) : "";
  const only = toolsForPage(path);
  if (!only.length || path === "my-work.html" || !token()) return;
  const account = () => { try { return JSON.parse(localStorage.getItem("classroomos:drive"))?.account || ""; } catch { return ""; } };
  let engine = null;
  let busy = false;
  const send = async () => {
    if (busy || !token() || !account()) return;
    busy = true;
    try {
      engine ||= (await import("./projects.mjs")).createProjects({ account, toolsForPage, root });
      await engine.run({ mode: "send", only });
    } finally { busy = false; }
  };
  setInterval(() => { if (!document.hidden) send(); }, EVERY);
  document.addEventListener("visibilitychange", () => { if (document.hidden) send(); });
}
