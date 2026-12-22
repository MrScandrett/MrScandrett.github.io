/* ------------------------------------------------------------------------
 * Crawlspace: every way of telling the adventurer what to do.
 *
 * Keyboard, touch, mouse and controller all end up as the same few commands,
 * so the game cannot tell which one you are using. The top half is plain logic
 * with no page in it; the bottom half listens to the devices.
 * ---------------------------------------------------------------------- */
import { MOVES } from "./engine.js";

const KEYS = {
  ArrowUp: "n", ArrowDown: "s", ArrowLeft: "w", ArrowRight: "e",
  w: "n", s: "s", a: "w", d: "e",
  k: "n", j: "s", h: "w", l: "e",
  y: "nw", u: "ne", b: "sw", n: "se",
  q: "drink", ">": "descend", f: "guard", ".": "guard",
};

const COMPASS = ["e", "se", "s", "sw", "w", "nw", "n", "ne"];

// Which of the eight ways a push of (dx, dy) points. y grows downward.
export function headingOf(dx, dy) {
  return COMPASS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
}

// Pointing straight at a shut door or a cold brazier means "try that", not
// "go round it". A block can only be pushed square on, so corners slide past.
function aimsAtFixture(game, heading) {
  const [x, y] = MOVES[heading];
  const fixture = game.fixtureAt?.(game.player.x + x, game.player.y + y);
  if (!fixture || fixture.lit || fixture.gear === null) return false;
  if (fixture.kind === "crack") return fixture.felt; // do not give away one nobody has noticed
  return fixture.kind !== "block" || heading.length === 1;
}

// A finger or a stick is never exactly straight. If the way it points is solid
// rock, slide along whichever side of it is open, as you would along a wall.
export function stepToward(game, dx, dy) {
  const open = (command) => {
    const [x, y] = MOVES[command];
    return game.isWalkable(game.player.x + x, game.player.y + y);
  };
  const heading = headingOf(dx, dy);
  if (open(heading) || aimsAtFixture(game, heading)) return heading;
  const sideways = dx < 0 ? "w" : "e";
  const upright = dy < 0 ? "n" : "s";
  const slides = heading.length === 1 ? [] : Math.abs(dx) > Math.abs(dy) ? [sideways, upright] : [upright, sideways];
  return slides.find(open) ?? heading;
}

// Holding a direction walks, but it should never walk you into a fight. Stop
// for anything that happened, anything beside you, and anything new in sight.
export function shouldHalt(game, known) {
  // Venom ticks on by itself, and is no reason to stop.
  if (game.gameOver || game.events.some((e) => e.type !== "poison")) return true;
  return game.monsters.some((m) => {
    if (!game.visible[m.y][m.x]) return false;
    const beside = Math.abs(m.x - game.player.x) <= 1 && Math.abs(m.y - game.player.y) <= 1;
    return beside || !known.has(m);
  });
}
export const inSight = (game) => new Set(game.monsters.filter((m) => game.visible[m.y][m.x]));

// Turns "being held" into steps: one at once, then a pause, then a steady walk.
// `settle` waits a moment first, so up-then-right on a D-pad becomes one
// diagonal rather than a step up and a step right.
export function createRepeater({ settle = 0, delay = 280, every = 140 } = {}) {
  let held = false, halted = false, due = 0;
  return {
    halt() { halted = true; },
    // Call every frame. Returns true when it is time to take a step.
    update(isHeld, now) {
      if (!isHeld) {
        held = halted = false;
        return false;
      }
      if (!held) {
        held = true;
        due = now + settle;
        this.first = true;
      }
      if (halted || now < due) return false;
      due = now + (this.first ? delay : every);
      this.first = false;
      return true;
    },
  };
}

/* --- The devices themselves ---------------------------------------------- */

const DEAD_ZONE = 0.45;
const BUTTON = { A: 0, B: 1, X: 2, Y: 3, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

// A headset's laser reads as a mouse, but there is no keyboard to hand.
function wantsPad() {
  if (matchMedia("(pointer: coarse)").matches) return true;
  if (/OculusBrowser|\bQuest\b|Pico|Wolvic|MagicLeap/i.test(navigator.userAgent)) return true;
  try {
    return localStorage.getItem("classroomos-vr-mode") === "on";
  } catch {
    return false;
  }
}

export function createInput({ game, renderer, menu, satchel, stage, pads, play }) {
  // Whichever panel is open over the game, if either is.
  const panel = () => [menu, satchel].find((p) => p.isOpen());
  let device = "";
  function using(name) {
    if (device === name) return;
    device = name;
    document.body.dataset.input = name;
  }
  using(wantsPad() ? "touch" : "keys");

  // One command, plus whether holding it down should carry on.
  function walk(command, repeater) {
    const known = inSight(game);
    play(command);
    if (shouldHalt(game, known)) repeater.halt();
  }

  // After a fall there is nothing to pause: the end-of-run panel is on its way.
  function pause() {
    if (!game.gameOver) menu.open("pause");
  }

  /* Keyboard */
  // 1 to 6 use that thing in the satchel without opening it.
  const quickUse = (key) => {
    const entry = /^[1-9]$/.test(key) && game.tactical && game.player.pack[key - 1];
    return entry ? `use:${entry.id}` : undefined;
  };
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || panel()?.handleKey(e) || panel()) return;
    if (e.key === "Escape") {
      e.preventDefault(); // or the same press would close the menu it opened
      pause();
      return;
    }
    if (e.key.toLowerCase() === "i") {
      e.preventDefault(); // as above
      using("keys");
      satchel.open();
      return;
    }
    // Capitals too, so Caps Lock does not quietly kill the controls.
    const command = KEYS[e.key] ?? KEYS[e.key.toLowerCase()] ?? quickUse(e.key);
    if (!command) return;
    e.preventDefault();
    using("keys");
    // A held key stops at anything that answered back. A plinth takes the second
    // push for a yes, and that has to be meant.
    if (e.repeat && game.events[0]?.type === "refused") return;
    play(command);
  });

  /* Touch and mouse: press the dungeon, or press a button. One at a time. */
  const pressRepeater = createRepeater();
  let press = null;

  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || press || panel()) return;
    // A click that only brings this window or frame to life is not a move.
    if (e.pointerType === "mouse" && !document.hasFocus()) return;
    if (e.pointerType === "touch") using("touch");
    press = { id: e.pointerId, x: e.clientX, y: e.clientY };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (press?.id === e.pointerId) Object.assign(press, { x: e.clientX, y: e.clientY });
  });

  for (const pad of pads) {
    pad.addEventListener("pointerdown", (e) => {
      const button = e.target.closest("button[data-command]");
      if (!button || e.button !== 0 || press || panel()) return;
      if (e.pointerType === "touch") using("touch");
      button.classList.add("down");
      press = { id: e.pointerId, command: button.dataset.command, button };
      button.setPointerCapture(e.pointerId);
    });
    // Pointer presses are handled above; this is Enter, Space or a screen reader.
    pad.addEventListener("click", (e) => {
      const button = e.target.closest("button[data-command]");
      if (button && e.detail === 0 && !panel()) play(button.dataset.command);
    });
    pad.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  function release(e) {
    if (press && (!e || press.id === e.pointerId)) {
      // A quick tap can start and finish between two frames. It still counts.
      if (e?.type === "pointerup" && !press.taken) takePress();
      press.button?.classList.remove("down");
      press = null;
      pressRepeater.update(false);
    }
  }
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  addEventListener("blur", () => release());

  function takePress() {
    press.taken = true;
    if (panel()) return;
    if (press.command) {
      walk(press.command, pressRepeater);
      if (!MOVES[press.command]) pressRepeater.halt();
      return;
    }
    const { dx, dy } = renderer.offsetFromPlayer(press.x, press.y);
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 0.6) walk(stepToward(game, dx, dy), pressRepeater);
    else {
      // Pressing on yourself takes the steps, if you are standing on them, and
      // otherwise guards, where there is such a thing.
      if (game.tiles[game.player.y][game.player.x] === ">") play("descend");
      else if (game.tactical) play("guard");
      pressRepeater.halt();
    }
  }

  /* Controller */
  const stickRepeater = createRepeater({ settle: 50 });
  const menuRepeater = createRepeater({ delay: 350, every: 170 });
  let wasDown = [];

  function findPad() {
    try {
      return navigator.getGamepads().find((p) => p?.connected && p.mapping === "standard");
    } catch {
      return undefined; // no controller support here, or an embedding page forbids it
    }
  }

  function readPad(pad) {
    const down = pad.buttons.map((b) => b.pressed);
    let dx = (down[BUTTON.RIGHT] ? 1 : 0) - (down[BUTTON.LEFT] ? 1 : 0);
    let dy = (down[BUTTON.DOWN] ? 1 : 0) - (down[BUTTON.UP] ? 1 : 0);
    const [sx = 0, sy = 0] = pad.axes;
    if (!dx && !dy && Math.hypot(sx, sy) > DEAD_ZONE) [dx, dy] = [sx, sy];
    return { down, dx, dy };
  }

  function pollPad(now) {
    const pad = findPad();
    if (!pad) {
      wasDown = [];
      return;
    }
    const { down, dx, dy } = readPad(pad);
    const pressed = (b) => down[b] && !wasDown[b];
    const moving = Boolean(dx || dy);
    if (moving || down.some(Boolean)) using("pad");

    const open = panel();
    if (open) {
      stickRepeater.halt(); // the push that chose a button should not also walk
      if (menuRepeater.update(moving, now)) open.moveFocus(dy || dx);
      if (pressed(BUTTON.A)) open.press();
      else if (pressed(BUTTON.B) || pressed(BUTTON.START) || (open === satchel && pressed(BUTTON.Y))) open.dismiss();
    } else {
      menuRepeater.update(false, now);
      if (pressed(BUTTON.START)) pause();
      else if (pressed(BUTTON.A)) play("descend");
      else if (pressed(BUTTON.X)) play("drink");
      else if (pressed(BUTTON.B)) play("guard");
      else if (pressed(BUTTON.Y)) satchel.open();
      else if (stickRepeater.update(moving, now)) walk(stepToward(game, dx, dy), stickRepeater);
    }
    wasDown = down;
  }

  return {
    pause,
    get device() { return device; },
    update(now) {
      if (panel()) release();
      if (pressRepeater.update(Boolean(press), now)) takePress();
      pollPad(now);
    },
    // A jolt in the hands when you are hit. Not every controller can.
    rumble(strength) {
      if (device !== "pad") return;
      findPad()?.vibrationActuator
        ?.playEffect?.("dual-rumble", { duration: 140, strongMagnitude: strength, weakMagnitude: strength / 2 })
        ?.catch(() => {});
    },
  };
}
