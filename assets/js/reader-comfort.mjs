// Eye comfort for the Reader: warm and dim light, ink strength, easier letters, a nightly schedule and eye breaks.
//
// The light is one sheet of color multiplied over the whole screen (#rdLight), so it covers PDFs, pictures and menus
// too. The letter settings are data attributes on <html> that assets/css/pages/reader-comfort.css reads.
// Everything is kept in one localStorage key, on this device.

const KEY = "reader:comfort";
export const INKS = ["soft", "standard", "strong"];
export const DEFAULTS = { warm: 0, dim: 0, ink: "standard", heavy: false, spaced: false, ragged: false, texture: true, evening: false, breaks: false };
export const MAX = { warm: 100, dim: 60 };

/** One-tap settings. Each sets the page color with the light, so moving between them never leaves half of one behind. */
export const LIGHTS = {
  day: { mode: "paper", warm: 0, dim: 0, ink: "standard", heavy: false, texture: true },
  evening: { mode: "sepia", warm: 35, dim: 10, ink: "standard", heavy: false, texture: true },
  bedtime: { mode: "ember", warm: 40, dim: 10, ink: "standard", heavy: false, texture: false },
  sore: { mode: "dusk", warm: 25, dim: 5, ink: "standard", heavy: true, texture: false },
};

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/** Saved settings, with anything missing or damaged put back to its default. */
export function readComfort(text) {
  let raw = null;
  try { raw = JSON.parse(text); } catch { /* first visit, or damaged */ }
  const out = { ...DEFAULTS };
  if (!raw || typeof raw !== "object") return out;
  for (const key of Object.keys(DEFAULTS)) {
    if (key in MAX) { if (Number.isFinite(raw[key])) out[key] = clamp(Math.round(raw[key]), 0, MAX[key]); }
    else if (key === "ink") { if (INKS.includes(raw.ink)) out.ink = raw.ink; }
    else if (typeof raw[key] === "boolean") out[key] = raw[key];
  }
  return out;
}

/** From 7 in the evening to 6 in the morning the light is at least this warm and dim. */
export const isEvening = (hour) => hour >= 19 || hour < 6;
export function lightAt({ warm, dim, evening }, hour) {
  return evening && isEvening(hour) ? { warm: Math.max(warm, 45), dim: Math.max(dim, 15) } : { warm, dim };
}

/** The color laid over the screen: white changes nothing, amber takes out blue, gray dims. */
export function lightColor({ warm, dim }) {
  const w = clamp(warm, 0, MAX.warm) / 100;
  const level = 1 - clamp(dim, 0, MAX.dim) / 100;
  return [255, 255 - 92 * w, 255 - 180 * w].map((v) => Math.round(v * level));
}

const BREAK_EVERY = 20 * 60;
const BREAK_LASTS = 20;

/**
 * @param {object} o
 * @param {{raw: (key: string, value?: string) => string | null}} o.store
 * @param {HTMLElement} o.settings
 * @param {(change: () => void) => void} o.reflow runs a change and keeps the reader's place
 * @param {() => string} o.mode current page color
 * @param {(mode: string) => void} o.setMode
 * @param {() => boolean} o.reading whether a book is open
 */
export function createComfort({ store, settings, reflow, mode, setMode, reading }) {
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const layer = $("rdLight");
  const card = $("rdBreak");
  const state = readComfort(store.raw(KEY));
  const save = () => store.raw(KEY, JSON.stringify(state));

  function light() {
    const now = lightAt(state, new Date().getHours());
    const color = lightColor(now);
    layer.hidden = color.every((v) => v === 255);
    layer.style.backgroundColor = `rgb(${color})`;
    root.style.setProperty("--rd-light", layer.hidden ? "transparent" : `rgb(${color})`);
  }

  function render() {
    root.dataset.readerInk = state.ink;
    for (const key of ["heavy", "spaced", "ragged"]) root.toggleAttribute("data-reader-" + key, state[key]);
    root.toggleAttribute("data-reader-smooth", !state.texture);
    light();
    settings.querySelectorAll("[data-comfort]").forEach((b) => {
      const key = b.dataset.comfort;
      b.setAttribute("aria-pressed", String(key === "ink" ? b.value === state.ink : key === "ragged" ? !state.ragged : state[key]));
    });
    settings.querySelectorAll("[data-light]").forEach((b) => {
      const { mode: page, ...rest } = LIGHTS[b.dataset.light];
      b.setAttribute("aria-pressed", String(mode() === page && Object.entries(rest).every(([k, v]) => state[k] === v)));
    });
    for (const key of Object.keys(MAX)) {
      const input = settings.querySelector(`[data-comfort-range="${key}"]`);
      input.value = state[key];
      input.setAttribute("aria-valuetext", state[key] ? `${state[key]}%` : "Off");
      settings.querySelector(`[data-comfort-out="${key}"]`).textContent = state[key] ? `${state[key]}%` : "Off";
    }
  }

  settings.addEventListener("input", (e) => {
    const key = e.target.dataset?.comfortRange;
    if (!key) return;
    state[key] = clamp(Number(e.target.value) || 0, 0, MAX[key]);
    save();
    render();
  });

  /** Handles a press in the settings panel; false when the button isn't one of these. */
  function press(button) {
    const key = button.dataset.comfort;
    const preset = LIGHTS[button.dataset.light];
    if (!key && !preset) return false;
    reflow(() => {
      if (preset) {
        const { mode: page, ...rest } = preset;
        Object.assign(state, rest);
        setMode(page);
      } else if (key === "ink") state.ink = button.value;
      else state[key] = !state[key];
      if (key === "breaks") read = 0;
      save();
    });
    return true;
  }

  /* Eye breaks: twenty minutes of reading, then twenty seconds looking far away. Nothing is blocked. */
  let read = 0;
  let left = 0;
  function endBreak() { left = 0; read = 0; card.hidden = true; }
  $("rdBreakSkip").addEventListener("click", endBreak);
  setInterval(() => {
    if (!state.breaks || !reading()) { if (!card.hidden) endBreak(); return; }
    if (left) {
      if (--left === 0) return endBreak();
      $("rdBreakCount").textContent = left;
      return;
    }
    if (document.hidden || ++read < BREAK_EVERY) return;
    left = BREAK_LASTS;
    $("rdBreakCount").textContent = left;
    card.hidden = false;
  }, 1000);
  setInterval(light, 60000);

  // The site's contrast guard doesn't watch these, and would keep the ink it chose for the last page color.
  // Run it now, not next frame: buttons fade, and half-way through is the wrong color to measure.
  new MutationObserver(() => window.ClassroomOSContrastGuard?.runNow()).observe(root, { attributeFilter: ["data-reader-mode", "data-reader-edition"] });

  return { render, press };
}
