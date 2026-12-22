/* ------------------------------------------------------------------------
 * Crawlspace: the page around the picture. The numbers, the message line, the
 * blows, and the parchment map. Like the renderer, it only reads the game.
 * ---------------------------------------------------------------------- */
import { MAP_COLS, MAP_ROWS } from "./engine.js";
import { tellings } from "./tactics.js";

export function createHud(game) {
  const mapCanvas = document.getElementById("minimap");
  const mapCtx = mapCanvas.getContext("2d");
  const messageEl = document.getElementById("message");
  const healthFill = document.getElementById("healthFill");
  const healthVessel = document.getElementById("healthVessel");
  let lastHealth = -1;
  const floats = document.getElementById("floats");
  const wound = document.getElementById("wound");
  const descendBtn = document.getElementById("descendBtn");
  const drinkBtn = document.getElementById("drinkBtn");
  const guardBtn = document.getElementById("guardBtn");
  const satchelBtns = [document.getElementById("satchelBtn"), document.getElementById("satchelPad")];
  const notesEl = document.getElementById("notes");
  let shownText = null;
  let shownNotes = "";
  const statEls = {
    depth: document.getElementById("stat-depth"),
    hp: document.getElementById("stat-hp"),
    atk: document.getElementById("stat-atk"),
    gold: document.getElementById("stat-gold"),
    potions: document.getElementById("stat-potions"),
    turn: document.getElementById("stat-turn"),
    seed: document.getElementById("stat-seed"),
  };

  // The glyphs did not survive as the game, but they are still the best map
  // anyone has drawn of a dungeon like this, so they keep the corner in ink.
  const MAP_SCALE = 8;
  mapCanvas.width = MAP_COLS * MAP_SCALE;
  mapCanvas.height = MAP_ROWS * MAP_SCALE;

  const ITEM_INKS = { gold: "#71470d", potion: "#175b42", key: "#614209", thing: "#4d2f63" };
  // Rogue drew its doors as +. A crack is left off: the map only shows what you
  // are sure of, and that still looks like wall.
  const FIXTURE_MARKS = {
    door: { ch: "+", ink: "#843516" },
    brazier: { ch: "*", ink: "#5a422a" },
    block: { ch: "0", ink: "#38404a" },
    plate: { ch: "_", ink: "#38404a" },
    plinth: { ch: "&", ink: "#4d2f63" },
  };

  function drawMinimap() {
    mapCtx.clearRect(0, 0, mapCanvas.width, mapCanvas.height);
    mapCtx.font = `bold ${MAP_SCALE + 3}px "Courier New", monospace`;
    mapCtx.textBaseline = "top";
    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        if (!game.seen[y][x]) continue;
        const t = game.tiles[y][x];
        if (t === " ") continue;
        const lit = game.visible[y][x];
        // A wash of thin ink under the letters, so rooms and passages have a
        // shape even when the map is two inches wide.
        mapCtx.fillStyle = lit ? "#7a4a1c70" : "#5b45288a";
        if (t === "#") mapCtx.fillRect(x * MAP_SCALE + 1, y * MAP_SCALE + 1, MAP_SCALE - 2, MAP_SCALE - 2);
        else mapCtx.fillRect(x * MAP_SCALE, y * MAP_SCALE, MAP_SCALE, MAP_SCALE);
        if (t === ">") mapCtx.fillStyle = lit ? "#5a1f04" : "#4a2a10";
        else mapCtx.fillStyle = lit ? "#3b2716" : "#6b553a";
        mapCtx.fillText(t, x * MAP_SCALE, y * MAP_SCALE - 2);
      }
    }
    for (const f of game.fixtures) {
      const mark = FIXTURE_MARKS[f.kind];
      if (!mark || f.open || (f.kind === "plinth" && !f.gear) || !(game.seen[f.y][f.x] || (f.gear && game.dowsing))) continue;
      mapCtx.fillStyle = f.lit ? "#843516" : mark.ink;
      mapCtx.fillText(mark.ch, f.x * MAP_SCALE, f.y * MAP_SCALE - 2);
    }
    for (const m of game.monsters) {
      if (!game.visible[m.y][m.x] && !game.dowsing) continue;
      mapCtx.fillStyle = "#8e2024";
      mapCtx.fillText(m.ch, m.x * MAP_SCALE, m.y * MAP_SCALE - 2);
    }
    for (const item of game.items) {
      if (!game.visible[item.y][item.x] && !game.dowsing) continue;
      mapCtx.fillStyle = ITEM_INKS[item.kind];
      mapCtx.fillText(item.ch, item.x * MAP_SCALE, item.y * MAP_SCALE - 2);
    }
    mapCtx.fillStyle = "#151b22";
    mapCtx.fillText("@", game.player.x * MAP_SCALE, game.player.y * MAP_SCALE - 2);
  }

  // The engine's messages name keys, because Rogue had nothing else. Say it in
  // terms of whatever is actually in the player's hands.
  const STAIRS = { keys: "Press > to descend.", touch: "Tap Descend.", pad: "Press A to descend." };
  function wording(text, device) {
    return text.replace("Press '>' to descend.", STAIRS[device]).replace(" Press 'r' to try the dark again.", "");
  }

  function syncHud(device) {
    const { player, events } = game;
    statEls.depth.textContent = game.depth;
    statEls.hp.textContent = `${player.hp}/${player.maxHp}`;
    const low = player.hp <= player.maxHp * 0.34;
    statEls.hp.classList.toggle("low", low);
    const health = Math.max(0, Math.min(1, player.hp / player.maxHp));
    if (health !== lastHealth) {
      healthVessel.style.setProperty("--health", String(health));
      healthVessel.classList.toggle("low", low);
      healthVessel.classList.toggle("empty", health === 0);
      lastHealth = health;
    }
    statEls.atk.textContent = player.atk;
    statEls.gold.textContent = player.gold;
    statEls.potions.textContent = player.potions;
    statEls.turn.textContent = game.turnCount;
    statEls.seed.textContent = game.seed;

    // Everything that happened this turn, not just the last blow of it. Only
    // written when it changes, so a screen reader hears each turn once.
    const text = wording(events.length ? events.map((e) => e.text).join(" ") : game.message, device);
    if (text !== shownText) {
      shownText = text;
      messageEl.textContent = text;
      if (events.length > 1) {
        for (const shorter of tellings(events)) {
          messageEl.textContent = wording(shorter, device);
          if (messageEl.scrollHeight <= messageEl.clientHeight + 1) break;
        }
      }
    }
    messageEl.classList.toggle("dire", game.gameOver);

    // A fight comes first, and four lines are all anyone reads in one.
    const notes = game.notes().slice(0, 4);
    if (notes.join("|") !== shownNotes) {
      shownNotes = notes.join("|");
      notesEl.replaceChildren(...notes.map((text) => Object.assign(document.createElement("li"), { textContent: text })));
      notesEl.hidden = !notes.length;
    }

    descendBtn.classList.toggle("ready", game.tiles[player.y][player.x] === ">");
    drinkBtn.textContent = `Drink (${player.potions})`;
    guardBtn.hidden = !game.tactical;
    guardBtn.classList.toggle("spent", player.worn?.weapon === "maul");
    for (const button of satchelBtns) button.hidden = !game.tactical;
    healthVessel.classList.toggle("poisoned", Boolean(player.poison));
  }

  /* --- Numbers that jump off a blow ------------------------------------- */

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let lastWound = -Infinity;
  const rising = new Set(); // numbers in the air, each tied to its cell

  function float(text, kind, spot, order) {
    const el = document.createElement("span");
    el.className = `float ${kind}`;
    el.textContent = text;
    const number = { el, ...spot };
    rising.add(number);
    floats.append(el);
    const rise = calm.matches ? 0 : 42;
    el.animate(
      [
        { opacity: 0, transform: "translate(-50%, -50%)" },
        { opacity: 1, transform: `translate(-50%, calc(-50% - ${rise * 0.4}px))`, offset: 0.18 },
        { opacity: 1, transform: `translate(-50%, calc(-50% - ${rise * 0.8}px))`, offset: 0.7 },
        { opacity: 0, transform: `translate(-50%, calc(-50% - ${rise}px))` },
      ],
      { duration: 900, delay: order * 110, fill: "both", easing: "ease-out" }
    ).onfinish = () => {
      el.remove();
      rising.delete(number);
    };
  }

  // The camera glides after you, so a number has to be put back over its cell
  // every frame or it drifts off across the dungeon.
  function pinFloats(place) {
    for (const { el, col, row } of rising) {
      const { left, top } = place(col, row);
      el.style.left = `${left}%`;
      el.style.top = `${top}%`;
    }
  }

  // Held-down keys can bring blows many times a second. The red edge answers at
  // most twice a second, so it never strobes.
  function flashWound() {
    const now = performance.now();
    if (now - lastWound < 500) return;
    lastWound = now;
    wound.animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: 450, easing: "ease-out" });
  }

  function react(events) {
    const you = { col: game.player.x, row: game.player.y };
    let order = 0;
    // One number for the whole turn: five on top of each other say nothing.
    const taken = events.reduce((sum, e) => sum + (e.type === "strike" ? e.damage : 0), 0);
    if (taken) float(`-${taken}`, "taken", you, order++);
    for (const e of events) {
      if (e.type === "hit") {
        const spot = { col: e.monster.x, row: e.monster.y };
        float(e.double ? `${e.damage}!` : e.damage, "dealt", spot, 0);
        if (e.killed) float(`+${e.gold} gold`, "coin", spot, 2);
      }
      if (e.type === "clash") {
        const spot = { col: e.other.x, row: e.other.y };
        float(e.damage, "dealt", spot, order);
        if (e.killed) float(`+${e.gold} gold`, "coin", spot, order + 2);
      }
      if (e.type === "burn") {
        const spot = { col: e.monster.x, row: e.monster.y };
        float(e.damage, "dealt", spot, order);
        if (e.killed) float(`+${e.gold} gold`, "coin", spot, order + 2);
      }
      if (e.type === "mend" || (e.type === "mercy" && e.amount)) float(`+${e.amount}`, "healed", you, order++);
      if (e.type === "stagger") float("staggers", "coin", { col: e.monster.x, row: e.monster.y }, order);
      if (e.type === "block") float("blocked", "healed", you, order++);
      if (e.type === "poison") float(`-${e.damage}`, "venom", you, order++);
      if (e.type === "heal") float(`+${e.amount}`, "healed", you, order++);
      if (e.type === "gold") float(`+${e.amount} gold`, "coin", you, order++);
      if (e.type === "elixir") float("+1 elixir", "healed", you, order++);
    }
    if (events.some((e) => e.type === "strike")) flashWound();
  }

  return {
    react,
    draw(device, place) {
      pinFloats(place);
      drawMinimap();
      syncHud(device);
    },
  };
}
