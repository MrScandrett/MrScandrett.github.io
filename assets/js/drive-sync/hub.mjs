import { progressSummary } from '../vr/scene-progress.mjs';
import { saveLabel, storageEstimate, previewButton } from "./recovery.mjs";
import { projectShelf } from './project-shelf.mjs';
import { appIcon } from "./app-icon.mjs";
// My Work (my-work.html): what this student has saved in each tool, Drive sync for all of it, and
// links to every studio, hub and student project. The first and last parts work without an account.
import { GOOGLE_CLIENT_ID } from "./config.mjs";
import { TOOLS, toolsForPage } from "./tools.mjs";
import { fileId, myFiles } from "../reader-files.mjs";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const ROOT = new URL("../../../", import.meta.url).pathname;
const count = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
const when = (at) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const TROUBLE = {
  signin: "Google’s sign-in has run out. Reconnect to keep syncing.",
  offline: "Couldn’t reach Google Drive. Your work is still on this device.",
  full: "Your Google Drive is full, so some work wasn’t copied. It is still on this device.",
  space: "This browser is out of space, so some work couldn’t be brought here. It is still in your Drive.",
  cancelled: "Google sign-in was closed before it finished.",
  popup: "This browser blocked Google’s sign-in window. Allow pop-ups for this site, then try again.",
  permission: "Google didn’t give permission to save files. Try again and leave the Drive box ticked.",
  blocked: "Google didn’t allow this sign-in. A school or family account may need an adult to approve it.",
  open: "That tool is open in another tab. Close it, then try again.",
  damaged: "One of the files in your Drive is damaged, so it was left alone.",
  duplicates: "More than one Drive file exists for a workspace. The different copies were left untouched; review them before syncing again.",
  again: "Work changed while syncing. Choose Sync now to check it again.",
};

let books = null;    // sync.mjs: the account, and the reader's own books
let projects = null; // projects.mjs: every other tool
let bookCount = { here: 0, there: 0 };
let ready = false, explaining = false, busy = false, note = "";
let backupBusy = false, pendingBackup = null, preparedUrl = "";

/* ── Sync box ───────────────────────────────────────── */

function buttons(box, list) {
  const focused = box.contains(document.activeElement) ? document.activeElement.textContent : "";
  box.replaceChildren(...list.map(({ label, run, main, off }) => {
    const b = el("button", { type: "button", className: main ? "button button-primary" : "button", textContent: label, disabled: !!off });
    b.addEventListener("click", run);
    return b;
  }));
  if (focused) ([...box.children].find((b) => b.textContent === focused && !b.disabled) || box.querySelector("button:not(:disabled)"))?.focus();
}
const list = (names) => new Intl.ListFormat("en").format(names);
const nameOf = (id) => TOOLS.find((t) => t.id === id).name;

function drawSync() {
  if (!books) return;
  const box = $("mw-drive"), points = $("mw-drive-points");
  box.hidden = false;
  points.hidden = true;
  const working = busy || backupBusy || projects.status === "working" || books.status === "working";
  const trouble = [books.status, projects.status].find((s) => !["idle", "working"].includes(s));
  box.dataset.state = !books.state ? "off" : working ? "working" : !books.signedIn ? "signin" : projects.asking ? "asking" : trouble || "idle";

  box.classList.toggle("mw-compact", !books.state && !explaining || box.dataset.state === "idle");
  $("mw-drive-title").textContent = books.state ? "Google Drive sync" : "This browser only";
  if (!books.state) {
    $("mw-drive-text").textContent = explaining ? "Sign in with Google and your work follows you from one device to the next." : "Sync to use another device.";
    if (explaining) {
      points.hidden = false;
      points.replaceChildren(...[
        "Your projects, books, notes and progress are saved in a “ClassroomOS” folder in your own Drive.",
        "This site can only see files it put there, not the rest of your Drive.",
        "You don’t need an account to use the site. Without one, your work stays in this browser.",
        "Under 13? Ask a parent or teacher first. On a shared computer, turn sync off when you finish.",
      ].map((t) => el("li", { textContent: t })), el("li", {}, el("a", { href: "privacy.html", textContent: "What we save and how to remove it" })));
    }
    buttons($("mw-actions"), explaining
      ? [{ label: "Continue with Google", main: true, off: !ready || working, run: connect }, { label: "Not now", run: () => { explaining = false; drawSync(); } }]
      : [{ label: "Sync with Google Drive", main: true, run: () => { explaining = true; prepare(); drawSync(); } }]);
  } else if (books.signedIn && projects.asking && !working) {
    $("mw-drive-text").textContent = `This device already has saved work: ${list(projects.asking.map(nameOf))}. Is it yours?`;
    buttons($("mw-actions"), [
      { label: "Yes, copy it to my Drive", main: true, run: () => act(() => projects.first("mine")) },
      { label: "No, leave it out", run: () => act(() => projects.first("leave")) },
      { label: "Turn off", run: turnOff },
    ]);
  } else {
    $("mw-drive-text").textContent = `Sync is on${books.state.email ? ` for ${books.state.email}` : ""}.`;
    buttons($("mw-actions"), [
      books.signedIn ? { label: "Sync now", off: working, run: () => act(syncAll) } : { label: "Reconnect", main: true, off: !ready || working, run: connect },
      ...(books.signedIn ? [{ label: "Turn off and clear this device", off: working, run: clearAndTurnOff }] : []),
      { label: "Turn off", off: working, run: turnOff },
    ]);
  }
  $("mw-status").textContent = working ? projects.detail || books.detail || "Syncing…"
    : note || (trouble && trouble !== "signin" ? TROUBLE[trouble] || "Something went wrong talking to Google Drive. Try again in a moment." : "")
    || (books.state && !books.signedIn ? TROUBLE.signin : "")
    || (books.state && projects.at ? `Synced ${when(projects.at)}.` : "");
}

async function act(work) {
  if (busy) return;
  busy = true; note = "";
  drawSync();
  try { await work(); } finally { busy = false; await countBooks(); drawAll(); }
}
async function syncAll() { await books.sync(); if (books.signedIn) await projects.run(); }
async function connect() {
  // connect() opens Google's window, so it has to be the first thing the click does.
  const signedIn = books.connect();
  await act(async () => { await signedIn; if (books.signedIn) await projects.run(); });
}
function turnOff() {
  if (!confirm("Turn off sync on this device? Your Drive keeps its copies, and the work on this device stays here.")) return;
  books.disconnect();
  projects.reset();
  explaining = false; note = "";
  refreshLocal();
}
function clearAndTurnOff() {
  if (!confirm("Remove your synced work and books from this device, then turn sync off? They stay in your Google Drive. Anything not copied yet stays here.")) return;
  act(async () => {
    if (!(await books.sync()) || !(await projects.clearDevice())) { note = "Could not finish clearing. Check for conflicting work or other open ClassroomOS tabs, then try again. Only verified Drive copies can be removed."; return; }
    let retained = 0;
    if (!books.signedIn) { note = "The account changed while clearing. Remaining work stayed on this device."; return; }
    const account = books.state.account, connection = books.state.connection;
    for (const meta of await myFiles.list()) {
      if (meta.acct !== account) continue;
      if (!books.has(meta.id) || !(await books.verifiedCopy(meta.id))) { retained++; continue; }
      if (!books.signedIn || books.state?.account !== account || books.state?.connection !== connection) {
        note = "The account changed while clearing. Any work that remains has been left on this device."; return;
      }
      const keys = ["pos", "marks", "annotations"].map(part => `reader:${part}:local:${meta.id}`);
      const before = keys.map(key => localStorage.getItem(key));
      await myFiles.remove(meta.id);
      // Don't discard reading notes a different tab saved while the file was being removed.
      keys.forEach((key, i) => { if (localStorage.getItem(key) === before[i]) localStorage.removeItem(key); });
    }
    if (!books.signedIn || books.state?.account !== account || books.state?.connection !== connection) {
      note = "The account changed while clearing. Remaining work stayed on this device."; return;
    }
    books.disconnect();
    projects.reset();
    explaining = false;
    await projects.look();
    note = retained ? `Verified work was cleared. ${count(retained, "book")} could not be verified and stayed on this device.` : "Verified synced work was removed from this device; work without a confirmed copy stayed here.";
  });
}
const prepare = () => books.ready().then(() => { ready = true; drawSync(); }, () => { note = TROUBLE.offline; drawSync(); });

/* ── What you've saved ──────────────────────────────── */

async function countBooks() {
  const here = await myFiles.list().catch(() => []);
  const away = books ? await books.elsewhere().catch(() => []) : [];
  bookCount = { here: here.length, there: away.length };
}

function where(v) {
  if (!books?.state) return `${count(v.here, "saved item")} in this browser`;
  switch (v.state) {
    case "unchecked": return count(v.here, "saved item") + " in this browser. Sync again to check Drive.";
    case "synced": return `${count(v.there, "saved item")}, here and in your Drive`;
    case "clash": return "Different work here and in your Drive. Which should be used?";
    case "left": return "Work on this device that you said isn’t yours. It isn’t synced.";
    case "open": return "Newer work is waiting in your Drive. Close this tool’s other tab, then choose Sync now.";
    case "trouble": return "This one didn’t finish syncing. Nothing was lost; try Sync now.";
    default: return `${count(v.here, "saved item")} in this browser, not copied yet`;
  }
}

function card(t, v) {
  const actions = el("div", { className: "mw-actions" });
  const open = el("a", { className: "button", href: t.href, textContent: `Open ${t.name}` });
  const li = el("li", { className: "mw-card" },
    el("h3", {}, appIcon(t.icon, t.id), t.name),
    el("strong", { className: "mw-signal", textContent: saveLabel(v.state, books?.state) }),
    el("p", { textContent: progressSummary(t.id) || t.what }),
    el("p", { className: "mw-where", textContent: where(v) }));
  li.dataset.tool = t.id;
  li.dataset.state = v.state;
  if (v.stuck) li.append(el("p", { className: "mw-where", textContent: `${count(v.stuck, "item")} can only be used on this device.` }));
  const choice = (label, side, warn) => {
    const b = el("button", { type: "button", className: "button", textContent: label });
    b.setAttribute("aria-label", `${t.name}: ${label}`);
    b.addEventListener("click", () => { if (!warn || confirm(warn)) act(() => projects.choose(t.id, side)); });
    return b;
  };
  if (books?.signedIn && v.state === "clash") {
    li.append(el("p", { textContent: "The one you don’t choose is kept as an earlier copy." }));
    actions.append(choice("Use this device’s", "here"), choice("Use my Drive’s", "drive"));
  } else if (books?.signedIn && v.state === "left") {
    actions.append(choice("It’s mine, copy it", "here"));
    if (v.there) actions.append(choice("Replace it with mine", "drive", `Replace the ${t.name} work on this device with yours from Drive? The work here now can’t be brought back.`));
  }
  actions.append(open);
  li.append(actions);
  if (books?.signedIn && v.copies?.length) {
    const copies = el("ul");
    for (const c of v.copies) {
      const b = el("button", { type: "button", className: "button", textContent: "Bring back" });
      b.setAttribute("aria-label", `Bring back ${t.name} from ${when(c.at)}`);
      b.addEventListener("click", () => {
        if (confirm(`Bring back this copy of ${t.name}? What you have now is kept as an earlier copy.`)) act(async () => { if (await projects.restore(t.id, c.id)) note = `${t.name} was brought back.`; });
      });
      copies.append(el("li", {}, `${when(c.at)}${c.from ? `, from ${c.from}` : ""}`, b, previewButton(projects, t, c)));
    }
    li.append(el("details", {}, el("summary", { textContent: `Earlier copies (${v.copies.length})` }), copies));
  }
  return li;
}

function drawMine() {
  const cards = [];
  if (bookCount.here + bookCount.there) {
    const li = card({ id: "books", name: "Your books", icon: "📕", href: "reader.html", what: "EPUBs, PDFs and text files you opened in the reader" }, { state: "", here: bookCount.here, there: 0 });
    li.querySelector(".mw-where").textContent = [`${count(bookCount.here, "book")} on this device`, bookCount.there ? `${bookCount.there} more in your Drive` : ""].filter(Boolean).join(", ");
    cards.push(li);
  }
  for (const t of TOOLS) {
    const v = projects.view[t.id];
    if (v && (v.here || v.there || v.copies?.length)) cards.push(card(t, v));
  }
  const focused = document.activeElement?.closest?.("#mw-mine .mw-card")?.dataset.tool;
  $("mw-mine").replaceChildren(...cards);
  if (focused) $("mw-mine").querySelector(`[data-tool="${focused}"] :is(button, a)`)?.focus();
  $("mw-empty").hidden = cards.length > 0;
  if (!cards.length) $("mw-empty").textContent = "No saved work found. Pick a studio to make your first project. Once you save, it shows up here.";
  $("mw-starters").hidden = cards.length > 0;
  drawHero();
  drawBackupTools();
}

// The hero greets by the clock, adds up what is saved, and fans out the icons of the tools in use.
const STARTERS = ["music-lab", "comic-studio", "web-studio", "forge", "drawing", "office"].map((id) => TOOLS.find((t) => t.id === id));
function drawHero() {
  const hour = new Date().getHours();
  $("mw-greeting").textContent = hour < 5 || hour >= 18 ? "Good evening." : hour < 12 ? "Good morning." : "Good afternoon.";
  const used = TOOLS.filter((t) => projects?.view[t.id]?.here);
  const items = used.reduce((n, t) => n + projects.view[t.id].here, bookCount.here);
  const places = used.length + (bookCount.here ? 1 : 0);
  $("mw-summary").textContent = items ? `${count(items, "saved item")} across ${count(places, "tool")}, ready when you are.` : "Make something. It will be waiting here when you come back.";
  const fan = [...new Set([...used, ...STARTERS])].slice(0, 5);
  $("mw-fan").replaceChildren(...fan.map((t) => appIcon(t.icon, t.id)));
}
const studio = (t) => el("li", {}, el("a", { href: t.href }, appIcon(t.icon, t.id), el("strong", { textContent: t.name }), el("small", { textContent: t.what })));
$("mw-starters").append(...STARTERS.map(studio));
$("mw-studios").append(...STARTERS.map(studio));
const shelf = projectShelf(refreshLocal);
function drawAll() {
  drawSync();
  drawMine();
  shelf.refresh(projects.view);
  storageEstimate($("mw-storage"), $("mw-meter"));
}

async function refreshLocal() {
  if (busy || backupBusy) return;
  $("mw-refresh").disabled = true;
  try { await projects.look(); await countBooks(); drawAll(); }
  catch { $("mw-feedback").textContent = "Could not check saved work. Try Refresh again."; }
  finally { $("mw-refresh").disabled = false; }
}
$("mw-rescan").onclick = () => { $("mw-reset").click(); refreshLocal(); };
$("mw-recover").onclick = () => {
  $("mw-backup-title").parentElement.open = true;
  $("mw-backup-pick").focus();
  $("mw-backup-pick").click();
};
$("mw-refresh").addEventListener("click", refreshLocal);

/* ── Local backup and recovery (no account or network needed) ───────────────── */
function drawBackupTools() {
  const select = $("mw-backup-tool"), picked = select.value;
  select.replaceChildren(el("option", { value: "all", textContent: "All saved workspaces" }));
  for (const t of TOOLS) if (projects.view[t.id]?.here) select.append(el("option", { value: t.id, textContent: t.name }));
  if ([...select.options].some((o) => o.value === picked)) select.value = picked;
}
function backupMessage(text) { $("mw-backup-status").textContent = text; }
function backupControls(disabled) {
  for (const id of ["mw-backup-download", "mw-backup-pick", "mw-backup-restore", "mw-backup-cancel", "mw-backup-tool"]) $(id).disabled = disabled;
}
function closeBackupReview() { pendingBackup = null; $("mw-backup-review").hidden = true; $("mw-backup-file").value = ""; }
async function backupAction(work) {
  if (backupBusy || busy) return;
  backupBusy = true; backupControls(true); drawSync();
  try { await work(); }
  catch (err) { backupMessage(err?.message || "Could not complete the backup. Your existing work was left alone."); }
  finally { backupBusy = false; backupControls(false); drawAll(); }
}
$("mw-backup-download").addEventListener("click", () => backupAction(async () => {
  if (preparedUrl) { URL.revokeObjectURL(preparedUrl); preparedUrl = ""; $("mw-backup-save").hidden = true; }
  backupMessage("Collecting saved work…");
  const selected = $("mw-backup-tool").value;
  const { blob, count: total, skipped } = await projects.exportBackup(selected);
  if (!total) { backupMessage("There is no portable saved work to export yet."); return; }
  if (preparedUrl) URL.revokeObjectURL(preparedUrl);
  preparedUrl = URL.createObjectURL(blob);
  const link = $("mw-backup-save");
  link.href = preparedUrl;
  link.download = `ClassroomOS-${selected}-${new Date().toISOString().slice(0, 10)}.workspace.json`;
  link.hidden = false;
  backupMessage(`Ready to save ${count(total, "item")}.${skipped ? ` ${count(skipped, "item")} could not be made portable and stayed here.` : ""} Choose Save backup file and keep it private.`);
}));
$("mw-backup-pick").addEventListener("click", () => {
  if (books?.state) { backupMessage("Turn off Google Drive sync first. This keeps restored work on this device until you choose to sync it."); return; }
  $("mw-backup-file").click();
});
$("mw-backup-file").addEventListener("change", () => backupAction(async () => {
  const file = $("mw-backup-file").files?.[0];
  if (!file) return;
  if (books?.state) throw new Error("Turn off Google Drive sync before restoring a backup.");
  closeBackupReview();
  backupMessage("Checking the backup file…");
  const { backup, plan } = await projects.previewBackup(file);
  const rows = Object.entries(plan).map(([id, p]) => el("li", { textContent: `${nameOf(id)}: ${p.add.length} to add, ${p.same.length} already here, ${p.conflict.length} different (kept here).` }));
  if (!rows.length) { backupMessage("This backup contains no saved workspaces."); return; }
  pendingBackup = backup;
  $("mw-backup-summary").replaceChildren(...rows);
  $("mw-backup-review").hidden = false;
  backupMessage(backup.skipped ? `This backup did not include ${count(backup.skipped, "nonportable item")}.` : "");
  queueMicrotask(() => $("mw-backup-restore").focus());
}));
$("mw-backup-cancel").addEventListener("click", () => { closeBackupReview(); backupMessage("No work was changed."); $("mw-backup-pick").focus(); });
$("mw-backup-restore").addEventListener("click", () => backupAction(async () => {
  if (!pendingBackup) return;
  if (books?.state) throw new Error("Turn off Google Drive sync before restoring a backup.");
  const result = await projects.restoreBackup(pendingBackup);
  closeBackupReview();
  const parts = [`Added ${count(result.added, "item")}`];
  if (result.same) parts.push(`${result.same} already here`);
  if (result.conflicts) parts.push(`${result.conflicts} different version(s) kept unchanged`);
  if (result.open) parts.push(`${result.open} skipped because a tool is open in another tab`);
  if (result.failed) parts.push(`${result.failed} could not be restored; keep the backup and try again`);
  backupMessage(parts.join("; ") + ".");
  await countBooks();
}));

/* ── Everything on the site ─────────────────────────── */

const HUBS = [
  ["🎓", "Lessons", "steam-lessons.html", "tools/lessons"], ["🧭", "Learning paths", "paths.html", "tools/path"], ["🚀", "Apps", "applications.html", "tools/rocket"], ["🌟", "Student showcase", "showcase.html", "tools/start"],
  ["📚", "Library", "library.html", "tools/books"], ["📖", "Bible", "bible.html", "tools/bible"], ["💬", "Comics", "comics-reader.html", "tools/comic"], ["🎬", "Video library", "video-library.html", "tools/clapper"],
  ["🎛️", "Music Lab", "music-lab.html", "tools/mixer"], ["🥁", "Practice Room", "practice-room.html", "tools/drums"], ["🥽", "VR Lab", "vr.html", "tools/goggles"], ["🧩", "Daily puzzles", "index.html#home-puzzles", "tools/puzzle"],
  ["❓", "Quizzes", "quizzes.html", "tools/quiz"], ["🐠", "Student fish tank", "student-fishtank.html", "tools/fish"], ["⬇️", "Class downloads", "class-downloads.html", "tools/starter"], ["✨", "Recent updates", "updates.html", "tools/canvas"],
];
const sameSite = (href) => { try { const u = new URL(href, document.baseURI); return u.origin === location.origin ? u.href : ""; } catch { return ""; } };

// Short names for the homepage's folders, so the choices fit on a line or two.
const SHORT = { officeos: "Office", "2d-art": "2D art", "3d-modeling": "3D design", "3d-studios": "3D studios", coding: "Code and games", music: "Music", engineering: "Engineering" };
const NOT_STARTERS = ["my-stuff", "puzzles", "lessons"]; // these collect work from many pages, so they aren't one thing to open

let groups = [
  { id: "start", name: "Start here", items: TOOLS.filter((t) => !NOT_STARTERS.includes(t.id)).map((t) => ({ key: t.id, icon: t.icon, name: t.name, href: t.href, words: t.what })) },
  { id: "pages", name: "Main pages", items: HUBS.map(([icon, name, href, picture]) => ({ icon, image: `assets/images/${picture}.webp`, name, href, words: "" })) },
];
// The open group is in the address, so Back returns to it.
let picked = location.hash.slice(1);

// Two more tries, then null, so the page can say that part of the list is missing.
async function load(url, as) {
  for (let turn = 0; ; turn++) {
    try { const r = await fetch(url); if (r.ok) return await r[as](); } catch { /* offline, or a broken file */ }
    if (turn === 2) return null;
    await new Promise((next) => setTimeout(next, 600 * (turn + 1)));
  }
}

async function everything() {
  drawPicker();
  // The homepage's tool list is the one that is kept up to date, so it is read rather than copied.
  const [home, apps] = await Promise.all([
    load("index.html", "text"),
    load("apps/manifest.json", "json"),
  ]);
  $("mw-missing").hidden = home !== null && apps !== null;
  const page = new DOMParser().parseFromString(home || "", "text/html");
  const text = (n, sel) => n.querySelector(sel)?.textContent.trim() || "";
  for (const folder of page.querySelectorAll(".explore-folder[data-category]")) {
    const id = folder.dataset.category, title = text(folder, ".explore-folder-title");
    groups.push({ id, name: SHORT[id] || title, items: [...folder.querySelectorAll(".explore-tool-link")].map((a) => ({ icon: "", image: a.querySelector(".explore-tool-icon img")?.getAttribute("src"), name: text(a, ".explore-tool-name"), href: a.getAttribute("href"), words: `${a.dataset.keywords || ""} ${title}` })) });
  }
  const list = Array.isArray(apps) ? apps : apps?.projects || [];
  groups.push({ id: "students", name: "Student projects", items: list.map((p) => ({ icon: "🕹️", name: p.name, by: p.student, image: p.thumbnail, href: p.url || `apps/${p.slug}/`, words: ["student project", p.category, ...(p.tags || [])].join(" ") })) });
  groups = groups.map((g) => ({ ...g, items: g.items.filter((i) => i.name && sameSite(i.href)) })).filter((g) => g.items.length);
  drawPicker();
}

// Best match first: the start of the name, then a word in it, then anywhere in it, then what it is about.
function find(words) {
  const found = new Map(); // one thing can be in two groups
  for (const i of groups.flatMap((g) => g.items)) {
    const name = i.name.toLowerCase(), all = `${name} ${i.by || ""} ${i.words}`.toLowerCase(), href = sameSite(i.href);
    if (!words.every((w) => all.includes(w))) continue;
    const rank = name.startsWith(words[0]) ? 0 : name.includes(` ${words[0]}`) ? 1 : name.includes(words[0]) ? 2 : 3;
    if (!found.has(href) || found.get(href).rank > rank) found.set(href, { ...i, rank });
  }
  return [...found.values()].sort((a, b) => a.rank - b.rank);
}

function drawPicker() {
  const words = $("mw-search").value.toLowerCase().split(/\s+/).filter(Boolean);
  const open = groups.find((g) => g.id === picked) || groups[0];
  const items = words.length ? find(words) : open.items;
  const chips = $("mw-kinds");
  for (const g of groups) {
    let b = chips.querySelector(`[data-kind="${CSS.escape(g.id)}"]`);
    if (!b) {
      b = el("button", { type: "button", textContent: g.name });
      b.dataset.kind = g.id;
      b.addEventListener("click", () => {
        picked = g.id;
        $("mw-search").value = "";
        history.replaceState(history.state, "", `#${g.id}`);
        drawPicker();
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches) $("mw-all").animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.2, .8, .2, 1)" });
      });
      chips.append(b);
    }
    b.setAttribute("aria-pressed", String(!words.length && g === open));
  }
  // On a phone the row scrolls sideways, so keep the open group in sight.
  const on = chips.querySelector('[aria-pressed="true"]');
  if (on && chips.scrollWidth > chips.clientWidth) chips.scrollLeft = on.offsetLeft - chips.offsetLeft - (chips.clientWidth - on.offsetWidth) / 2;
  $("mw-all").replaceChildren(...items.map((i) => el("li", {}, el("a", { href: sameSite(i.href) },
    appIcon(i.icon, i.key || i.name, sameSite(i.image || "") && i.image),
    el("span", {}, i.name, ...(i.by ? [el("small", { textContent: ` by ${i.by}` })] : []))))));
  $("mw-found").textContent = !words.length ? "" : items.length ? `${items.length} found. Press Enter to open the first.` : "Nothing matches. Try another word.";
}
$("mw-search").addEventListener("input", drawPicker);
addEventListener("hashchange", () => { picked = location.hash.slice(1); drawPicker(); });
$("mw-search").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.isComposing && e.target.value.trim()) $("mw-all").querySelector("a")?.click();
});

// Opening a studio never resets its current document.
const picker = $("mw-picker");
$("mw-new").addEventListener("click", () => picker.showModal());
$("mw-browse").addEventListener("click", (event) => {
  event.preventDefault();
  picker.close();
  $("mw-search").focus();
  $("mw-all-title").scrollIntoView({ block: "center" });
});

/* ── Start ──────────────────────────────────────────── */

everything();
const { createProjects } = await import("./projects.mjs");
projects = createProjects({ account: () => books?.state?.account || "", toolsForPage, root: ROOT, onChange: () => drawSync() });
if (GOOGLE_CLIENT_ID) {
  const { createSync } = await import("./sync.mjs");
  books = createSync({ clientId: GOOGLE_CLIENT_ID, books: myFiles, fileId, onChange: () => drawSync() });
  if (books.state) prepare();
}
await projects.look();
await countBooks();
drawAll();
if (books?.signedIn && navigator.onLine) act(syncAll);
addEventListener("online", () => {
  if (!document.hidden && !busy && !backupBusy && books?.signedIn && !projects.asking) act(syncAll);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden || busy || backupBusy) return;
  if (navigator.onLine && books?.signedIn && !projects.asking) act(syncAll); else refreshLocal();
});
