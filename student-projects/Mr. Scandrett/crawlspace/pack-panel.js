/* ------------------------------------------------------------------------
 * Crawlspace: the satchel, open on the floor in front of you.
 *
 * What you are wearing, what you are carrying, and what each thing does. It
 * asks for the same commands as everything else ("use:spear", "drop:knife"),
 * and closes as soon as you choose, because choosing takes a turn and you will
 * want to see what the dungeon does with it.
 * ---------------------------------------------------------------------- */
import { PLAIN, ROOM, SLOTS, isGear, nameOf, thing } from "./satchel.js";
import { focusWithin } from "./menu.js";

const SLOT_NAMES = { weapon: "In hand", armour: "Worn", relic: "Round your neck" };

// Drawn on a 24 x 24 grid, as an outline.
const ICONS = {
  weapon: "M5 19l3-3M6 14l4 4M9 15L19 5V3h-2L8 14",
  armour: "M8 3l4 3 4-3 5 4-3 4v10H6V11L3 7z",
  relic: "M5 3c0 6 3 8 7 9 4-1 7-3 7-9M12 12l3 4-3 5-3-5z",
  spear: "M4 20L16 8M14 5l6-1-1 6-3-2z",
  maul: "M5 20l8-9M9 6l5-3 7 8-5 4z",
  dagger: "M5 19l3-3M7 13l4 4M10 15l8-11-11 9",
  axe: "M6 21L15 5M14 4c5-1 7 3 6 8-2-3-5-4-9-3z",
  snakeskin: "M8 3l4 3 4-3 5 4-3 4v10H6V11L3 7zM9 11l3 2 3-2M9 16l3 2 3-2",
  cloak: "M12 3c-4 0-5 4-5 7L4 21h16l-3-11c0-3-1-7-5-7zM9 9c1 2 5 2 6 0",
  plate: "M7 4l5 2 5-2 4 5-3 3v8H6v-8L3 9zM12 6v14M6 13h12",
  tower: "M5 4c5 1 9 1 14 0v9c0 4-3 6-7 8-4-2-7-4-7-8zM12 9v6M9 12h6",
  ruby: "M7 5h10l4 5-9 11L3 10zM3 10h18M9 10l3 11 3-11-3-5z",
  ember: "M12 3c1 4 6 6 6 11a6 6 0 01-12 0c0-3 2-4 3-7 1 1 2 2 2 4 2-2 2-5 1-8z",
  tooth: "M7 4c3 1 7 1 10 0 1 6-1 12-6 17 0-6-4-9-4-17z",
  hourglass: "M6 3h12M6 21h12M7 3c0 5 4 6 5 9-1 3-5 4-5 9M17 3c0 5-4 6-5 9 1 3 5 4 5 9",
  dowser: "M12 21v-8M12 13L5 4M12 13l7-9M12 13m-2 0a2 2 0 104 0 2 2 0 10-4 0",
  knife: "M4 20l5-5M8 13l3 3M10 14L20 4c0 5-3 9-8 12",
  powder: "M9 3h6M10 3v5l-5 9c0 3 2 4 7 4s7-1 7-4l-5-9V3M8 15h8",
  chalk: "M5 21V9c0-8 14-8 14 0v12zM14 14v2",
};

function icon(id) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.append(document.createElementNS(NS, "path"));
  svg.firstChild.setAttribute("d", ICONS[id]);
  return svg;
}

function el(tag, className, ...inside) {
  const made = document.createElement(tag);
  if (className) made.className = className;
  made.append(...inside);
  return made;
}

export function createPackPanel({ game, play, onOpen, onClose }) {
  const dialog = document.getElementById("satchel");
  const worn = document.getElementById("satchelWorn");
  const carried = document.getElementById("satchelCarried");
  const count = document.getElementById("satchelCount");
  const closeBtn = document.getElementById("satchelClose");

  function button(text, about, command) {
    const made = el("button", "", text);
    made.type = "button";
    made.setAttribute("aria-label", `${text}: ${about}`);
    made.addEventListener("click", () => {
      close();
      play(command);
    });
    return made;
  }

  // `label` is the small print over the name; the buttons, if any, come last.
  function row(id, label, { name, deal }, ...buttons) {
    return el("li", "thing", icon(id), el("div", "", el("span", "label", label), el("strong", "", name), el("span", "deal", deal)), el("div", "thing-acts", ...buttons));
  }

  function open() {
    if (dialog.open || !game.tactical || game.gameOver) return;
    const { player } = game;
    worn.replaceChildren(...SLOTS.map((slot) => {
      const id = player.worn[slot];
      return id ? row(id, SLOT_NAMES[slot], thing(id), button("Take off", nameOf(id), `use:${id}`)) : row(slot, SLOT_NAMES[slot], PLAIN[slot]);
    }));
    carried.replaceChildren(...player.pack.map(({ id, n }, i) =>
      row(id, `${i + 1}`, { name: nameOf(id, n), deal: thing(id).deal },
        button(isGear(id) ? "Put on" : "Use", nameOf(id), `use:${id}`), button("Drop", nameOf(id, n), `drop:${id}`))));
    if (!player.pack.length) carried.append(el("li", "thing-none", "Nothing yet. Look for plinths, and for things left lying about."));
    count.textContent = `${player.pack.length} of ${ROOM}`;
    dialog.showModal();
    onOpen?.();
    dialog.scrollTop = 0;
    (carried.querySelector("button") ?? closeBtn).focus({ preventScroll: true });
  }

  function close() {
    dialog.close();
    onClose?.();
  }
  closeBtn.addEventListener("click", close);
  dialog.addEventListener("cancel", (e) => {
    e.preventDefault();
    close();
  });

  return {
    open,
    dismiss: close,
    isOpen: () => dialog.open,
    handleKey(e) {
      if (!dialog.open || e.key.toLowerCase() !== "i") return false;
      e.preventDefault();
      close();
      return true;
    },
    ...focusWithin(dialog),
  };
}
