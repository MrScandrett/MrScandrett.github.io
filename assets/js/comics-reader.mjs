// Comics reader: sample comics streamed from Wikimedia Commons, plus local
// CBZ/ZIP, PDF, and image files opened on-device (never uploaded).
const $ = (id) => document.getElementById(id);
const ui = {
  shelf: $("crShelf"), viewer: $("crViewer"), stage: $("crStage"), tools: $("crTools"),
  title: $("crTitle"), author: $("crAuthor"), samples: $("crSamples"), recent: $("crRecent"), recentTitle: $("crRecentTitle"),
  file: $("crFile"), drop: $("crDrop"), slider: $("crSlider"), where: $("crWhere"), credit: $("crCredit"),
  thumbs: $("crThumbs"), thumbsBtn: $("crThumbsBtn"), spread: $("crSpread"), dir: $("crDir"), fit: $("crFit"),
};
const IMG_RE = /\.(jpe?g|png|gif|webp|avif|bmp)$/i;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("comics:" + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("comics:" + k, JSON.stringify(v)); } catch {} },
};

let book = null;           // { id, title, author, count, page(i) -> Promise<url>, direction, credit, source }
let index = 0, zoom = 1;
let spread = store.get("spread", false);
const fitModes = ["page", "width", "height"];
let fit = store.get("fit", "page");
const naturalSort = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

/* ── Sources ── */
function sampleBook(id, c) {
  if (c.images) {
    return {
      id, title: c.title, author: c.author, direction: c.direction, credit: c.credit,
      count: c.images.length, images: c.images,
      page: (i) => Promise.resolve(c.images[i].src), thumb: (i) => c.images[i].src
    };
  }
  const file = c.commonsFile || c.file;
  const enc = encodeURIComponent(file);
  const width = matchMedia("(max-width: 700px)").matches ? 960 : 1280;
  const skip = new Set(c.skip || []);
  const map = Array.from({ length: c.pages }, (_, k) => k + 1).filter((n) => !skip.has(n));
  const url = (i, w) => `https://upload.wikimedia.org/wikipedia/commons/thumb/${c.hash}/${enc}/page${map[i]}-${w}px-${enc}.jpg`;
  return {
    id, title: c.title, author: c.author, count: map.length, direction: c.direction, credit: c.credit, source: c.source,
    page: (i) => Promise.resolve(url(i, width)),
    thumb: (i) => url(i, 250),
  };
}

async function zipBook(file) {
  if (!window.JSZip) throw new Error("ZIP support failed to load.");
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files).filter((f) => !f.dir && IMG_RE.test(f.name) && !/(^|\/)(__MACOSX|\.)/.test(f.name));
  entries.sort((a, b) => naturalSort(a.name, b.name));
  if (!entries.length) throw new Error("No page images found in this archive.");
  const cache = new Map();
  const page = (i) => {
    if (!cache.has(i)) cache.set(i, entries[i].async("blob").then((b) => URL.createObjectURL(b)));
    return cache.get(i);
  };
  return localBook(file.name, entries.length, page);
}

async function pdfBook(file) {
  const pdfjs = await import("../vendor/pdfjs/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const cache = new Map();
  const page = (i) => {
    if (!cache.has(i)) cache.set(i, (async () => {
      const p = await doc.getPage(i + 1);
      const base = p.getViewport({ scale: 1 });
      const vp = p.getViewport({ scale: Math.min(3, 1800 / base.height) });
      const canvas = document.createElement("canvas");
      canvas.width = vp.width; canvas.height = vp.height;
      await p.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
      const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.88));
      return URL.createObjectURL(blob);
    })());
    return cache.get(i);
  };
  return localBook(file.name, doc.numPages, page);
}

function imagesBook(files) {
  files.sort((a, b) => naturalSort(a.name, b.name));
  const urls = files.map((f) => URL.createObjectURL(f));
  return localBook(files.length === 1 ? files[0].name : `${files.length} images`, urls.length, (i) => Promise.resolve(urls[i]));
}

function localBook(name, count, page) {
  const title = name.replace(/\.(cbz|zip|pdf)$/i, "").replace(/[_]+/g, " ");
  const manga = /manga|vol\.?\s*\d|rtl/i.test(name);
  return { id: "local:" + name + ":" + count, title, author: "Your file · stays on this device", count, page, direction: manga ? "rtl" : "ltr", local: true };
}

async function openFiles(list) {
  const files = [...list];
  if (!files.length) return;
  const first = files[0];
  ui.title.textContent = "Opening…"; ui.author.textContent = first.name;
  try {
    let b;
    if (/\.cbr$|\.rar$/i.test(first.name)) throw new Error("CBR (RAR) files aren't supported in the browser. Convert it to CBZ (for example with Calibre) and try again.");
    else if (/\.(cbz|zip)$/i.test(first.name) || first.type === "application/zip") b = await zipBook(first);
    else if (/\.pdf$/i.test(first.name) || first.type === "application/pdf") b = await pdfBook(first);
    else {
      const imgs = files.filter((f) => f.type.startsWith("image/") || IMG_RE.test(f.name));
      if (!imgs.length) throw new Error("Choose a .cbz, .zip, .pdf, or image files.");
      b = imagesBook(imgs);
    }
    show(b);
  } catch (err) {
    ui.title.textContent = "Couldn't open that file";
    ui.author.textContent = err.message || String(err);
  }
}

/* ── Viewer ── */
function show(b) {
  book = b;
  const saved = store.get("pos", {})[b.id];
  const dirPref = store.get("dir", {})[b.id];
  if (dirPref) b.direction = dirPref;
  index = Math.min(saved?.page ?? 0, b.count - 1);
  zoom = 1;
  ui.title.textContent = b.title;
  ui.author.textContent = b.author;
  document.title = `${b.title} · Comics Reader`;
  ui.shelf.hidden = true; ui.viewer.hidden = false; ui.tools.hidden = false;
  ui.slider.max = b.count;
  ui.credit.textContent = b.credit || "";
  if (b.source) ui.credit.href = b.source; else ui.credit.removeAttribute("href");
  ui.thumbs.innerHTML = ""; ui.thumbs.hidden = true; ui.thumbsBtn.setAttribute("aria-expanded", "false");
  const url = new URL(location.href);
  if (b.local) url.searchParams.delete("comic"); else url.searchParams.set("comic", b.id);
  history.replaceState(null, "", url);
  syncControls(); render(); ui.stage.focus();
}

function closeBook() {
  ++renderToken;
  book = null;
  ui.viewer.hidden = true; ui.tools.hidden = true; ui.shelf.hidden = false;
  ui.title.textContent = "Comics Reader"; ui.author.textContent = "Pick a sample or open your own comic.";
  document.title = "Comics Reader · Mr. Scandrett's ClassroomOS";
  const url = new URL(location.href);
  url.searchParams.delete("comic");
  history.replaceState(null, "", url);
  renderRecent();
  ui.shelf.querySelector("button, input")?.focus();
}

function visible() {
  // In spread mode the cover stands alone, then pages pair up (1+2, 3+4, …).
  if (!spread || index === 0) return [index];
  const start = index % 2 === 1 ? index : index - 1;
  return [start, start + 1].filter((i) => i < book.count);
}

let renderToken = 0;
async function render() {
  const token = ++renderToken;
  const pages = visible();
  index = pages[0];
  const ordered = book.direction === "rtl" ? [...pages].reverse() : pages;
  ui.stage.dataset.fit = fit;
  ui.stage.style.setProperty("--cr-zoom", zoom);
  ui.stage.classList.toggle("cr-zoomed", zoom > 1);
  const wrap = document.createElement("div");
  wrap.className = "cr-spread" + (pages.length > 1 ? " cr-two" : "");
  const imgs = await Promise.all(ordered.map(async (i) => {
    const img = new Image();
    img.className = "cr-page"; img.alt = book.images?.[i].alt || `Page ${i + 1} of ${book.count}`; img.decoding = "async";
    img.draggable = false;
    img.src = await book.page(i);
    img.addEventListener("error", () => { img.alt = `Page ${i + 1} failed to load. Try reopening the comic or following the source credit below.`; img.classList.add("cr-broken"); }, { once: true });
    return img;
  }));
  if (token !== renderToken || !book) return;
  if (book.images) ui.credit.href = book.images[index].source;
  imgs.forEach((img) => wrap.appendChild(img));
  ui.stage.replaceChildren(wrap);
  ui.stage.scrollTo(0, 0);
  const last = pages[pages.length - 1];
  ui.where.textContent = pages.length > 1 ? `Pages ${pages[0] + 1}–${last + 1} of ${book.count}` : `Page ${index + 1} of ${book.count}`;
  ui.slider.value = index + 1;
  const rtl = book.direction === "rtl";
  $("crPrev").disabled = rtl ? last >= book.count - 1 : index === 0;
  $("crNext").disabled = rtl ? index === 0 : last >= book.count - 1;
  $("crPrev").setAttribute("aria-label", rtl ? "Next page" : "Previous page");
  $("crNext").setAttribute("aria-label", rtl ? "Previous page" : "Next page");
  markThumb();
  const pos = store.get("pos", {});
  pos[book.id] = { page: index, count: book.count, title: book.title, author: book.author, local: !!book.local, at: Date.now() };
  store.set("pos", pos);
  // Prefetch the next pages so turning feels instant.
  for (let k = 1; k <= 2; k++) { const n = last + k; if (n < book.count) book.page(n).then((u) => { new Image().src = u; }); }
}

function go(to) {
  if (!book) return;
  const next = Math.max(0, Math.min(book.count - 1, to));
  if (next === index && to !== index) return;
  index = next; zoom = 1; render();
}
const forward = () => go(spread && index === 0 ? 1 : visible().at(-1) + 1);
const back = () => go(spread ? (index <= 2 ? 0 : index - 2) : index - 1);
// Arrow keys/buttons follow the reading direction: in manga, the left arrow moves forward.
const left = () => (book?.direction === "rtl" ? forward() : back());
const right = () => (book?.direction === "rtl" ? back() : forward());

function syncControls() {
  ui.spread.setAttribute("aria-pressed", String(spread));
  const rtl = book?.direction === "rtl";
  ui.dir.textContent = rtl ? "Right to left" : "Left to right";
  ui.dir.setAttribute("aria-pressed", String(rtl));
  ui.fit.textContent = "Fit " + fit;
  ui.viewer.classList.toggle("cr-rtl", rtl);
}

function setZoom(z) { zoom = Math.max(1, Math.min(4, z)); ui.stage.style.setProperty("--cr-zoom", zoom); ui.stage.classList.toggle("cr-zoomed", zoom > 1); }

function buildThumbs() {
  if (ui.thumbs.childElementCount) return;
  const current = book;
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    const btn = e.target, i = +btn.dataset.i;
    io.unobserve(btn);
    const img = new Image(); img.alt = ""; img.loading = "lazy";
    (current.thumb ? Promise.resolve(current.thumb(i)) : current.page(i)).then((u) => { img.src = u; });
    btn.prepend(img);
  }), { root: ui.thumbs, rootMargin: "200px" });
  for (let i = 0; i < book.count; i++) {
    const btn = document.createElement("button");
    btn.type = "button"; btn.dataset.i = i; btn.innerHTML = `<span>${i + 1}</span>`;
    btn.setAttribute("aria-label", `Go to page ${i + 1}`);
    btn.addEventListener("click", () => go(i));
    ui.thumbs.appendChild(btn); io.observe(btn);
  }
}
function markThumb() {
  const on = new Set(visible());
  ui.thumbs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-current", on.has(+b.dataset.i) ? "page" : "false"));
  ui.thumbs.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
}

/* ── Shelf ── */
let samples = {};
function sampleCard(id, c, pos) {
  const li = document.createElement("li");
  const b = sampleBook(id, c);
  const prog = pos ? ` · page ${pos.page + 1} of ${pos.count}` : "";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cr-sample";
  const img = new Image();
  img.src = 'assets/images/comics/thumbnails/' + id + '.webp';
  img.alt = "";
  img.loading = "lazy";
  img.addEventListener("error", () => img.remove(), { once: true });
  button.append(img);
  const info = document.createElement("span");
  for (const [tag, text] of [
    ["strong", c.title], ["small", c.author],
    ["em", `${c.kind} · ${b.count} ${b.count === 1 ? "page" : "pages"}${prog}`]
  ]) {
    const line = document.createElement(tag);
    line.textContent = text;
    info.append(line);
  }
  if (c.preview) {
    const note = document.createElement("small");
    note.textContent = `Grades ${c.minGrade}–12 · ${c.preview}`;
    info.append(note);
    const action = document.createElement("b");
    action.textContent = "Open historical scan";
    info.append(action);
  }
  button.append(info);
  button.addEventListener("click", () => show(b));
  li.append(button);
  return li;
}
function renderSamples() {
  const pos = store.get("pos", {});
  const grade = new URLSearchParams(location.search).get("grade");
  const entries = Object.entries(samples).filter(([, c]) => grade === null || c.minGrade <= Number(grade));
  const cards = (guided) => entries.filter(([, c]) => Boolean(c.preview) === guided)
    .map(([id, c]) => sampleCard(id, c, pos[id]));
  ui.samples.replaceChildren(...cards(false));
  $("crArchiveSamples").replaceChildren(...cards(true));
  $("crArchive").hidden = !$("crArchiveSamples").childElementCount;
}
function renderRecent() {
  renderSamples();
  const pos = store.get("pos", {});
  const local = Object.entries(pos).filter(([, p]) => p.local).sort((a, b) => b[1].at - a[1].at).slice(0, 4);
  ui.recentTitle.hidden = !local.length;
  ui.recent.replaceChildren(...local.map(([, p]) => {
    const li = document.createElement("li");
    li.className = "cr-recent";
    li.textContent = `${p.title} · page ${p.page + 1} of ${p.count}. Reopen the file to continue.`;
    return li;
  }));
}

/* ── Events ── */
ui.file.addEventListener("change", () => openFiles(ui.file.files));
["dragenter", "dragover"].forEach((t) => ui.drop.addEventListener(t, (e) => { e.preventDefault(); ui.drop.classList.add("cr-over"); }));
["dragleave", "drop"].forEach((t) => ui.drop.addEventListener(t, () => ui.drop.classList.remove("cr-over")));
ui.drop.addEventListener("drop", (e) => { e.preventDefault(); e.stopPropagation(); openFiles(e.dataTransfer.files); });
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer?.files.length) openFiles(e.dataTransfer.files); });

$("crPrev").addEventListener("click", left);
$("crNext").addEventListener("click", right);
$("crClose").addEventListener("click", closeBook);
ui.slider.addEventListener("input", () => go(+ui.slider.value - 1));
ui.spread.addEventListener("click", () => { spread = !spread; store.set("spread", spread); syncControls(); render(); });
ui.dir.addEventListener("click", () => {
  book.direction = book.direction === "rtl" ? "ltr" : "rtl";
  const d = store.get("dir", {}); d[book.id] = book.direction; store.set("dir", d);
  syncControls(); render();
});
ui.fit.addEventListener("click", () => { fit = fitModes[(fitModes.indexOf(fit) + 1) % fitModes.length]; store.set("fit", fit); syncControls(); render(); });
$("crZoomIn").addEventListener("click", () => setZoom(zoom + 0.5));
$("crZoomOut").addEventListener("click", () => setZoom(zoom - 0.5));
ui.thumbsBtn.addEventListener("click", () => {
  const open = ui.thumbs.hidden;
  ui.thumbs.hidden = !open; ui.thumbsBtn.setAttribute("aria-expanded", String(open));
  if (open) { buildThumbs(); markThumb(); }
});
$("crFull").addEventListener("click", () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else ui.viewer.requestFullscreen?.().catch(() => {});
});
document.addEventListener("fullscreenchange", () => { $("crFull").textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; });
ui.stage.addEventListener("dblclick", () => setZoom(zoom > 1 ? 1 : 2));
ui.stage.addEventListener("wheel", (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setZoom(zoom - Math.sign(e.deltaY) * 0.25); } }, { passive: false });

// Swipe to turn (only when not zoomed, so panning still works).
let touch = null;
ui.stage.addEventListener("touchstart", (e) => { if (e.touches.length === 1) touch = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
ui.stage.addEventListener("touchend", (e) => {
  if (!touch || zoom > 1 || visualViewport?.scale > 1.05) { touch = null; return; }
  const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? right : left)();
});

document.addEventListener("keydown", (e) => {
  if (!book || e.target.matches("input, textarea, select") || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === " " && e.target.closest("button, a")) return;
  if (k === "ArrowLeft") { e.preventDefault(); left(); }
  else if (k === "ArrowRight") { e.preventDefault(); right(); }
  else if (k === " " || k === "PageDown") { e.preventDefault(); forward(); }
  else if (k === "PageUp") { e.preventDefault(); back(); }
  else if (k === "Home") go(0);
  else if (k === "End") go(book.count - 1);
  else if (k === "s" || k === "S") ui.spread.click();
  else if (k === "r" || k === "R") ui.dir.click();
  else if (k === "f" || k === "F") ui.fit.click();
  else if (k === "t" || k === "T") ui.thumbsBtn.click();
  else if (k === "+" || k === "=") setZoom(zoom + 0.5);
  else if (k === "-") setZoom(zoom - 0.5);
  else if (k === "Escape" && !document.fullscreenElement) closeBook();
});

/* ── Start ── */
fetch("data/comics-samples.json")
  .then((r) => r.json())
  .then((d) => {
    samples = d.comics || {};
    renderRecent();
    const want = new URLSearchParams(location.search).get("comic");
    if (!want) return;
    const entry = Object.hasOwn(samples, want) && samples[want];
    const grade = new URLSearchParams(location.search).get("grade");
    if (!entry || (grade !== null && Number(grade) < entry.minGrade)) {
      ui.author.textContent = "Choose an available title from the shelf.";
    } else if (entry.preview) {
      $("crArchive").open = true;
      const target = Array.from($("crArchiveSamples").querySelectorAll("button")).find((b) => b.querySelector("strong").textContent === entry.title);
      target?.focus();
    } else show(sampleBook(want, entry));
  })
  .catch(() => { ui.samples.innerHTML = "<li>Could not load the sample list. Reload this page or choose a local comic.</li>"; });
