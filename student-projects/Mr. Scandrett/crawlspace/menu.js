/* ------------------------------------------------------------------------
 * Crawlspace: the panel that stops the game. It is the start screen,
 * the pause menu and the end of a run, because all three ask the same thing:
 * carry on, or go down again?
 * ---------------------------------------------------------------------- */
import { MODES, modeWith } from "./engine.js";

const COPY = {
  start: ["Crawlspace", "Somewhere under the house there are stairs. All you have is one lantern."],
  pause: ["Paused", "The dungeon waits. Nothing moves until you do."],
  fall: ["You fall", ""],
};

// Walking round a panel's buttons with a controller.
export function focusWithin(dialog) {
  const focusable = () =>
    [...dialog.querySelectorAll("button, input, summary")].filter((el) => el.offsetParent !== null);
  return {
    moveFocus(direction) {
      const all = focusable();
      const at = all.indexOf(document.activeElement);
      all[(at + (direction > 0 ? 1 : -1) + all.length) % all.length].focus();
    },
    press() {
      if (dialog.contains(document.activeElement)) document.activeElement.click();
    },
  };
}

export function createMenu({ game, onNew, onClose, onOpen }) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("menu");
  const resume = $("resumeBtn"), start = $("startBtn"), again = $("againBtn");
  const seedBox = $("seedBox"), fated = $("fatedDice"), expedition = $("kindExpedition"), classic = $("kindClassic");
  let state = "start";

  // `hasRun` is false only on a first visit, when there is nothing to go back to.
  function open(next, { hasRun = true, epitaph = "" } = {}) {
    if (dialog.open) return;
    state = next;
    dialog.dataset.state = next;
    const [title, lede] = COPY[next];
    $("menuTitle").textContent = title;
    $("menuLede").textContent = epitaph || lede;
    const { player } = game;
    $("menuRun").textContent = hasRun
      ? `${MODES[game.mode].dungeon === "expedition" ? "Expedition" : "Classic"} · depth ${game.depth} · ${player.hp}/${player.maxHp} health · ${player.gold} gold · ${game.turnCount} turns · dungeon ${game.seed}${next === "fall" ? "" : ". A new descent ends this run."}`
      : "";
    resume.hidden = next === "fall" || !hasRun;
    again.hidden = !hasRun;
    start.classList.toggle("primary", resume.hidden);
    fated.checked = MODES[game.mode].dice === "seeded";
    (MODES[game.mode].dungeon === "expedition" ? expedition : classic).checked = true;
    seedBox.value = "";
    dialog.showModal();
    onOpen?.();
    dialog.scrollTop = 0;
    (resume.hidden ? start : resume).focus();
  }

  function close() {
    dialog.close();
    onClose();
  }
  function begin(seed, dungeon = expedition.checked ? "expedition" : "rogue") {
    onNew({ seed, mode: modeWith(dungeon, fated.checked ? "seeded" : "fresh") });
    close();
  }
  // Escape, or B on a controller: only means something if there is a run to resume.
  function dismiss() {
    if (!resume.hidden) close();
  }

  resume.addEventListener("click", close);
  start.addEventListener("click", () => begin(seedBox.value));
  again.addEventListener("click", () => begin(game.seed, MODES[game.mode].dungeon));
  seedBox.addEventListener("keydown", (e) => {
    if (e.key === "Enter") begin(seedBox.value);
  });
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    dismiss();
  });

  return {
    open,
    dismiss,
    isOpen: () => dialog.open,
    setNote: (text) => { $("saveNote").textContent = text; },
    ...focusWithin(dialog),
    // R goes straight back down after a fall, as it always has.
    handleKey(e) {
      if (!dialog.open || state !== "fall" || e.target === seedBox || e.key.toLowerCase() !== "r") return false;
      e.preventDefault();
      begin("");
      return true;
    },
  };
}
