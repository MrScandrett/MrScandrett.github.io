/* ------------------------------------------------------------------------
 * Crawlspace -- a tribute to Rogue (1980), lit by one lantern.
 *
 * The dungeon underneath is exactly the one Rogue built: the map is divided
 * into a 3x3 grid of cells, one room is dropped per cell, and cells are
 * connected to their grid neighbours with straight tunnels. Every position is
 * still an integer cell, every fight is still a dice roll, and a turn still
 * only passes when the player spends one.
 *
 * What changed is that the characters are no longer the picture. Rogue printed
 * '#', '.', 'T' and '@' because a terminal was all it had; here each of those
 * is built out of primitives and shown by torchlight. The glyphs are not gone
 * -- they still run the parchment map in the corner, which is the honest place
 * for them, since the map is the thing Rogue was really drawing.
 *
 *   engine.js    the game: grid, turns, dice, saving. No page, no picture.
 *   expedition.js  the other dungeon: regions, locks, puzzles, secrets.
 *   tactics.js   how monsters fight down there: habits, warnings, venom.
 *   satchel.js   what you can find to wear, carry and use against them.
 *   renderer.js  the game drawn in stone, using the models in assets.js, the
 *                textures in stone.js and the plants and water in scenery.js.
 *   hud.js       the numbers, the messages and the parchment map.
 *   input.js     keyboard, touch, mouse and controller, all as one language.
 *   menu.js      the start screen, the pause menu and the end of a run.
 *   pack-panel.js  the satchel, opened up.
 *   save.js      one run, kept in this browser.
 *   script.js    this file: the clock, and who talks to whom.
 * ---------------------------------------------------------------------- */
import { MODES, createGame } from "./engine.js";
import { createRenderer } from "./renderer.js";
import { createHud } from "./hud.js";
import { createInput } from "./input.js";
import { createMenu } from "./menu.js";
import { createPackPanel } from "./pack-panel.js";
import { createSaveSlot } from "./save.js";
import { createUiFeedback } from "./ui-feedback.js";

// ?seed=lantern replays a dungeon someone shared; otherwise every descent
// rolls a fresh one. Words work as well as numbers. ?mode=fated shares the
// dice as well as the stone, and ?mode=expedition is the other kind of dungeon.
const params = new URLSearchParams(location.search);
const urlSeed = params.get("seed");
const urlMode = Object.hasOwn(MODES, params.get("mode") ?? "") ? params.get("mode") : "classic";

// A shared dungeon always opens at the top of the stairs, and playing it never
// writes over the run you were in the middle of.
const slot = urlSeed ? null : createSaveSlot();

const game = createGame({ seed: urlSeed, mode: urlMode });
const resumed = slot ? game.restore(slot.load()) : false;

const canvas = document.getElementById("game");
const renderer = createRenderer(canvas, game);
const hud = createHud(game);
const feedback = createUiFeedback(document.getElementById("menu"), document.getElementById("uiSound"));
const menu = createMenu({
  game,
  onOpen: () => feedback.play("gate-open"),
  onNew(options) {
    game.newGame(options);
    renderer.settle();
    save();
  },
  onClose: () => {
    feedback.play("gate-close");
    canvas.focus({ preventScroll: true });
  },
});
const satchel = createPackPanel({
  game, play,
  onOpen: () => feedback.play("gate-open"),
  onClose: () => canvas.focus({ preventScroll: true }),
});
const input = createInput({
  game, renderer, menu, satchel, play,
  stage: canvas,
  pads: [document.getElementById("dirs"), document.getElementById("acts")],
});

const FALL_PAUSE = 1100; // long enough to see what got you

function save() {
  if (!slot) return;
  menu.setNote(
    slot.keep(game)
      ? "Your run is saved in this browser after every turn."
      : "This browser is not letting the game save, so this run ends when the page closes."
  );
}

function play(command) {
  if (game.gameOver) return;
  game.act(command);
  save();
  if (game.events.some((e) => e.type === "home")) renderer.settle();
  renderer.react(game.events);
  hud.react(game.events);
  const struck = game.events.filter((e) => e.type === "strike");
  if (struck.length) input.rumble(Math.min(1, 0.35 + struck.length * 0.2));

  const fall = game.events.find((e) => e.type === "fall");
  if (fall) {
    const epitaph = `The ${fall.monster.name} got you on depth ${fall.depth}. The lantern is still burning down there.`;
    setTimeout(() => menu.open("fall", { epitaph }), FALL_PAUSE);
  }
}

document.getElementById("menuBtn").addEventListener("click", input.pause);
for (const id of ["satchelBtn", "satchelPad"]) document.getElementById(id).addEventListener("click", satchel.open);

renderer.settle();
if (slot) {
  menu.setNote(resumed ? "Welcome back. This is the run you left, saved in this browser." : "Your run is saved in this browser after every turn.");
  menu.open("start", { hasRun: resumed });
} else {
  // Someone sent you here to walk this dungeon, so start in it.
  menu.setNote("This is a shared dungeon, so it is not saved. Your own run is safe.");
}

let lastTime = 0;
function loop(t) {
  const dt = Math.min((t - lastTime) / 1000, 0.05) || 0;
  lastTime = t;
  input.update(t);
  renderer.draw(t, dt);
  hud.draw(input.device, renderer.place);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
