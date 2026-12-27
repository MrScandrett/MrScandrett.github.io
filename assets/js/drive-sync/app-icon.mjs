// The rounded app icons on My Work: a tool's 3D picture (or its emoji) on its own color, or a student project's screenshot.
const TINTS = 10; // [data-tint="0"] to [data-tint="9"] in my-work.css
// Tools that sit side by side get colors that differ and suit them; anything else gets a steady color from its name.
const OWN = {
  "my-stuff": 6, books: 1, library: 2, bible: 8, "music-lab": 5, "fake-book": 4, "music-practice": 1, "web-studio": 3, office: 9, portfolio: 0,
  "comic-studio": 6, "layer-lab": 2, drawing: 7, workbench: 8, forge: 0, sculpture: 9, "three-d": 3, "game-studio": 4, "brick-rally": 1, circuits: 0,
  stage: 7, puzzles: 5, lessons: 3,
};

// Each tool's picture in assets/images/, drawn by scripts/build/build-model-studio-art.mjs.
const PICTURES = {
  "my-stuff": "tools/heart", "books": "tools/books", "library": "tools/books", "bible": "tools/bible",
  "music-lab": "tools/mixer", "fake-book": "tools/sheet", "music-practice": "tools/drums", "web-studio": "tools/web",
  "office": "tools/office", "portfolio": "tools/gallery", "comic-studio": "tools/comic", "layer-lab": "tools/photo",
  "drawing": "tools/paint", "workbench": "model-studio/workbench", "forge": "model-studio/forge", "sculpture": "model-studio/marble",
  "three-d": "model-studio/basics", "game-studio": "tools/playtest", "brick-rally": "model-studio/brick", "circuits": "tools/breadboard",
  "stage": "tools/stage", "puzzles": "tools/puzzle", "lessons": "tools/lessons",
};

export function tintOf(key) {
  if (Object.hasOwn(OWN, key)) return OWN[key];
  let sum = 7;
  for (const c of String(key)) sum = (sum * 31 + c.codePointAt(0)) >>> 0;
  return sum % TINTS;
}

export function appIcon(icon, key, image) {
  if (!image && Object.hasOwn(PICTURES, key)) image = new URL(`../../images/${PICTURES[key]}.webp`, import.meta.url).href;
  const box = document.createElement("span");
  box.className = "mw-icon";
  box.dataset.tint = tintOf(key);
  box.setAttribute("aria-hidden", "true");
  box.textContent = icon;
  if (image) {
    const img = Object.assign(new Image(), { alt: "", loading: "lazy", decoding: "async" });
    img.onerror = () => { box.textContent = icon; };
    img.src = image;
    box.replaceChildren(img);
  }
  return box;
}
