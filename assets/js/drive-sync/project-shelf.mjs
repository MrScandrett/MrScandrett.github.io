import { toolById } from "./tools.mjs";
import { tintOf } from "./app-icon.mjs";

const sources = ["web-studio", "portfolio"];
const database = id => id === "portfolio" ? "classroomos-creative-portfolio" : "classroomos-web-studio";
const field = id => id === "portfolio" ? "name" : "title";
const key = row => "mw-shelf:v1:" + row.tool + ":" + row.id;
const imageType = /^image\/(png|jpeg|webp|gif|avif)$/;

// Only open existing stores. Never upgrade a studio or leave an empty database behind.
async function transaction(tool, mode, run) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(database(tool));
    req.onupgradeneeded = () => req.transaction.abort();
    req.onerror = () => req.error.name === "AbortError" ? resolve(null) : reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  if (!db) {
    if (mode === "readonly") return [];
    throw new Error("Missing database");
  }
  try {
    return await new Promise((resolve, reject) => {
      const stores = tool === "portfolio" ? ["projects", "entries", "files"] : ["projects"];
      const tx = db.transaction(stores, mode);
      tx.onabort = () => reject(tx.error || new Error("Incomplete project"));
      const result = run(tx.objectStore("projects"), tx);
      tx.oncomplete = () => resolve(result);
    });
  } finally { db.close(); }
}

function list(tool) {
  return transaction(tool, "readonly", (store, tx) => {
    const rows = [];
    const cursor = store.openCursor();
    cursor.onsuccess = () => {
      const c = cursor.result;
      if (!c) return;
      const p = c.value;
      if (typeof p?.id === "string" && p.id && typeof p[field(tool)] === "string") {
        const row = { tool, id: p.id, name: p[field(tool)], chapter: p.chapter, updated: p.updated };
        rows.push(row);
        if (tool === "portfolio") {
          const entries = tx.objectStore("entries").index("project").getAll(p.id);
          entries.onsuccess = () => {
            const cover = entries.result.find(e => imageType.test(e.type));
            if (!cover) return;
            const file = tx.objectStore("files").get(cover.id);
            file.onsuccess = () => {
              if (file.result instanceof Blob && imageType.test(file.result.type)) row.image = file.result;
            };
          };
        } else {
          row.image = Object.values(p.assets || {}).find(a =>
            imageType.test(a?.type) && typeof a.data === "string" && a.data.startsWith("data:" + a.type + ";base64,"))?.data;
        }
      }
      c.continue();
    };
    return rows;
  });
}

export function editProject(row, name, copy) {
  return transaction(row.tool, "readwrite", (store, tx) => {
    const get = store.get(row.id);
    get.onsuccess = () => {
      const original = get.result;
      if (!original || original[field(row.tool)] !== row.name || original.updated !== row.updated) return tx.abort();
      const project = { ...original, [field(row.tool)]: name, updated: new Date().toISOString() };
      if (!copy) return store.put(project);
      project.id = crypto.randomUUID();
      store.add(project);
      if (row.tool !== "portfolio") return;
      const entries = tx.objectStore("entries"), files = tx.objectStore("files");
      const children = entries.index("project").getAll(row.id);
      children.onsuccess = () => {
        for (const entry of children.result) {
          const file = files.get(entry.id);
          file.onsuccess = () => {
            if (!(file.result instanceof Blob)) return tx.abort();
            const id = crypto.randomUUID();
            entries.add({ ...entry, ref: entry.ref || entry.id, id, project: project.id });
            files.add(file.result, id);
          };
        }
      };
    };
  });
}

const subjects = { design2d: "2D Design", design3d: "3D Design", gamedev: "Game Design", web: "Web Design" };
const subjectOf = row => row.tool === "web-studio" ? "Web Design" :
  Object.hasOwn(subjects, row.chapter) ? subjects[row.chapter] : "Other";
const edited = row => Date.parse(row.updated) || 0;

export function visibleRows(rows, folder, { query = "", subject, collection, order = "pinned" } = {}) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  const recent = folder === "recent";
  const matches = rows.filter(r => {
    if (recent ? r.folder || !edited(r) : folder === "favorite" ? !r.favorite || r.folder : (r.folder || "active") !== folder) return false;
    if (subject && subjectOf(r) !== subject) return false;
    if (collection && (collection === "-" ? r.collection : r.collection !== collection.slice(1))) return false;
    const text = [r.name, r.collection, subjectOf(r), toolById(r.tool)?.name].join(" ").toLowerCase();
    return terms.every(term => text.includes(term));
  });
  const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
  if (recent) return matches.sort((a,b) => edited(b) - edited(a) || byName(a,b)).slice(0, 10);
  return matches.sort((a,b) => {
    if (order === "name") return byName(a,b);
    const pin = order === "pinned" ? Number(!!b.pin) - Number(!!a.pin) : 0;
    const date = order === "old" ? (edited(a) || Infinity) - (edited(b) || Infinity) : edited(b) - edited(a);
    return pin || date || byName(a,b);
  });
}

const node = (tag, textContent, className = "") => Object.assign(document.createElement(tag), { textContent, className });
export function projectShelf(refresh) {
  const get = id => document.getElementById("mw-" + id);
  const folder = get("folder"), grid = get("files"), feedback = get("feedback");
  const query = get("query"), subject = get("subject"), collection = get("collection"), order = get("order");
  const layout = get("layout");
  function setList(list) {
    grid.classList.toggle("mw-list", list);
    layout.textContent = list ? "Grid view" : "List view";
  }
  try { setList(localStorage.getItem("mw-layout") === "list"); } catch { /* optional */ }
  layout.onclick = () => {
    const list = !grid.classList.contains("mw-list");
    setList(list);
    try { localStorage.setItem("mw-layout", list ? "list" : "grid"); } catch { /* optional */ }
  };
  function choices(select, names, prefix = "") {
    const selected = select.value;
    select.options.length = 1;
    if (prefix) select.add(new Option("Unfiled", "-"));
    for (const name of [...new Set(names.filter(Boolean))].sort()) select.add(new Option(name, prefix + name));
    select.value = selected;
    if (select.selectedIndex < 0) select.selectedIndex = 0;
  }
  function reset() {
    query.value = subject.value = collection.value = "";
    order.value = "pinned";
    folder.value = "active";
  }
  let rows = [], generation = 0;
  const urls = [];
  function linkTo(row) {
    const query = new URLSearchParams({ project: row.id });
    if (row.chapter) query.set("chapter", row.chapter);
    return toolById(row.tool).href + "?" + query;
  }
  function coverOf(row) {
    const tool = toolById(row.tool), cover = node("span", tool.icon, "mw-cover");
    cover.setAttribute("aria-hidden", "true");
    cover.dataset.tint = tintOf(row.tool);
    if (row.image) {
      const img = new Image();
      img.alt = "";
      img.loading = "lazy";
      img.onerror = () => { cover.textContent = tool.icon; };
      if (typeof row.image === "string") img.src = row.image;
      else { img.src = URL.createObjectURL(row.image); urls.push(img.src); }
      cover.replaceChildren(img);
    }
    return cover;
  }
  // The latest dated project gets the big card at the top of the page.
  function drawResume() {
    const card = get("resume"), latest = visibleRows(rows, "recent")[0];
    card.hidden = !latest;
    get("fan").hidden = !!latest;
    if (!latest) return card.replaceChildren();
    card.href = linkTo(latest);
    const words = node("span", "", "mw-resume-words");
    words.append(node("small", "Pick up where you left off"), node("strong", latest.name), node("small", toolById(latest.tool).name));
    card.replaceChildren(coverOf(latest), words);
  }
  function draw() {
    urls.splice(0).forEach(url => URL.revokeObjectURL(url));
    drawResume();
    grid.replaceChildren();
    get("projects").hidden = !rows.length;
    choices(subject, rows.map(subjectOf));
    choices(collection, rows.map(r => r.collection), "+");
    if (folder.value === "recent") order.value = "new";
    order.disabled = folder.value === "recent";
    const visible = visibleRows(rows, folder.value, {
      query: query.value, collection: collection.value, subject: subject.value, order: order.value
    });
    get("count").textContent = visible.length + (visible.length === 1 ? " project" : " projects") +
      (order.disabled ? " · Up to 10 latest dated edits" : "");
    for (const row of visible) {
      const tool = toolById(row.tool);
      const card = node("li", "", "mw-card mw-file");
      card.dataset.project = key(row);
      const open = node("a", "");
      open.href = linkTo(row);
      open.append(coverOf(row), node("strong", (row.pin ? "📌 " : "") + (row.favorite ? "★ " : "") + row.name));
      card.append(open, node("small", tool.name + (Date.parse(row.updated) ?
        " · Edited " + new Date(row.updated).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "")));
      if (row.collection) card.append(node("small", "📁 " + row.collection));
      const menu = node("details", "");
      menu.dataset.menuStay = "";
      const summary = node("summary", "Manage");
      summary.setAttribute("aria-label", "Manage " + row.name);
      const actions = node("div", "", "mw-actions");
      menu.append(summary, actions);
      const action = (label, fn) => {
        const button = node("button", label, "button");
        button.type = "button";
        button.onclick = async () => {
          button.disabled = true;
          try { await fn(); }
          catch { feedback.textContent = "Could not save the change. Refresh and check browser storage."; }
          finally { button.disabled = false; }
        };
        actions.append(button);
      };
      const mark = change => {
        const flags = { pin: row.pin, favorite: row.favorite, folder: row.folder, collection: row.collection, ...change };
        localStorage.setItem(key(row), JSON.stringify(flags));
        Object.assign(row, flags);
        draw();
        const kept = [...grid.children].find(item => item.dataset.project === key(row));
        (kept?.querySelector("summary") || folder).focus();
        feedback.textContent = row.name + (row.folder === "trash" ? " moved to Trash. Choose Trash to restore it." : " updated.");
      };
      if (row.folder) action("Restore", () => mark({ folder: "" }));
      else {
        for (const copy of [false, true]) action(copy ? "Duplicate" : "Rename", async () => {
          const name = prompt(copy ? "Name your copy" : "Rename project (close the editor first)",
            copy ? row.name.slice(0, 73) + " (copy)" : row.name)?.trim();
          if (!name) return;
          if (name.length > 80) { feedback.textContent = "Use up to 80 characters."; return; }
          await editProject(row, name, copy);
          reset();
          feedback.textContent = (copy ? "Created " : "Renamed to ") + name + ".";
          await refresh();
          folder.focus();
        });
        action(row.pin ? "Unpin" : "Pin", () => mark({ pin: !row.pin }));
        action(row.favorite ? "Unfavorite" : "Favorite", () => mark({ favorite: !row.favorite }));
        action("Move to folder", () => {
          const name = prompt("Enter a new or existing folder name. Leave blank to remove from folder.", row.collection || "")?.trim();
          if (name === undefined) return;
          if (name.length > 60) { feedback.textContent = "Use up to 60 characters."; return; }
          const existing = rows.find(r => r.collection?.toLowerCase() === name.toLowerCase());
          mark({ collection: existing?.collection || name });
        });
        action("Archive", () => mark({ folder: "archive" }));
        action("Move to trash", () => mark({ folder: "trash" }));
      }
      card.append(menu);
      grid.append(card);
    }
    if (!grid.children.length) grid.append(node("li", "No projects in this view."));
  }
  query.oninput = draw;
  for (const control of [folder, subject, collection, order]) control.onchange = draw;
  get("reset").onclick = () => { reset(); draw(); query.focus(); };
  return { async refresh(view) {
    const token = ++generation;
    const results = await Promise.allSettled(sources.filter(id => view[id]?.here).map(list));
    if (generation !== token) return;
    rows = results.flatMap(result => result.value || []);
    if (results.some(result => result.status === "rejected")) feedback.textContent = "Some projects could not be listed. Open their studio below.";
    for (const row of rows) {
      try {
        const flags = JSON.parse(localStorage.getItem(key(row)));
        row.collection = typeof flags?.collection === "string" ? flags.collection : "";
        row.pin = !!flags?.pin;
        row.favorite = !!flags?.favorite;
        row.folder = ["archive", "trash"].includes(flags?.folder) ? flags.folder : "";
      } catch { /* Browser preferences are optional. */ }
    }
    draw();
  }};
}
