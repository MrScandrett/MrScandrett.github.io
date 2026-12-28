import { TRAVELERS, startState, isGoal, danger, solveAll, crossings } from "./rules.js";

import { hull, portraits } from "./portraits.js";
import { startScene } from "./scene.js";
import { createSounds } from "../../../assets/js/rosetta3d/sounds.mjs";
const bankEls = [document.getElementById("bank0"), document.getElementById("bank1")];
const boatEl = document.getElementById("boat");
const statusEl = document.getElementById("status");
const crossingsEl = document.getElementById("crossings");
const rowBtn = document.getElementById("rowBtn");
const undoBtn = document.getElementById("undoBtn");
const restartBtn = document.getElementById("restartBtn");
const solveBtn = document.getElementById("solveBtn");

const game = { state: startState(), passenger: null, history: [], lost: null, timer: null };

const el = id => document.getElementById(id);
const routes = new Set();
let classMode = false;
let prediction = null;
const trip = p => p ? "with the " + p : "alone";
const CROSSING = 1500;   // ms, the same as --crossing in style.css
const calm = () => !window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches;
const sounds = createSounds();
const calls = { wolf: "wolf", goat: "goat", cabbage: "rustle" };
const scene = startScene(el("water"), el("scene"), boatEl);

/* Everyone hops from where they stood to where they stand now. */
const places = () => new Map([...el("scene").querySelectorAll(".traveler")].map(b => [b.getAttribute("aria-label"), b.getBoundingClientRect()]));
function hop(before) {
  if (calm()) return;
  for (const b of el("scene").querySelectorAll(".traveler:not([aria-label=farmer])")) {
    const from = before.get(b.getAttribute("aria-label")), to = b.getBoundingClientRect();
    if (!from || !b.animate) continue;
    const x = from.left - to.left, y = from.bottom - to.bottom;
    if (Math.hypot(x, y) < 5) continue;
    b.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x / 2}px,${Math.min(y, 0) - 46}px)`, easing: "ease-in" }, { transform: "none" }], { duration: 480, easing: "ease-out" });
  }
}
/* The hungry one leaps at its dinner. */
function pounce(problem) {
  const [, eater, , meal] = /The (\w+) (ate) the (\w+)/.exec(problem) || [];
  const at = name => el("scene").querySelector(`[aria-label="${name}"]`);
  if (!eater) return;
  sounds.play(calls[eater]);
  if (calm() || !at(eater).animate) return;
  const x = at(meal).getBoundingClientRect().left - at(eater).getBoundingClientRect().left;
  at(eater).animate([{ transform: "none" }, { transform: `translate(${x * .5}px,-40px)` }, { transform: `translate(${x * .75}px,0) scale(1.12)` }, { transform: "none" }], { duration: 900, delay: 150, easing: "ease-in-out" });
}

function setStatus(text, tone = "") {
  statusEl.textContent = text;
  statusEl.dataset.tone = tone;
}

function travelerButton(name) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "traveler";
  b.innerHTML = `<span aria-hidden="true">${portraits[name]}</span><b>${name}</b>`;
  b.setAttribute("aria-label", name);
  return b;
}

function render() {
  if (game.docking) return;
  const { state, passenger, lost } = game;
  const before = places();
  bankEls.forEach((el) => (el.innerHTML = ""));
  boatEl.innerHTML = hull;
  boatEl.className = `boat side-${state.farmer}`;
  boatEl.appendChild(travelerButton("farmer")).disabled = true;
  for (const name of TRAVELERS.slice(1)) {
    const b = travelerButton(name);
    const onFarmerSide = state[name] === state.farmer;
    if (lost && lost.endsWith(name + "!")) {
      b.classList.add("eaten");
    }
    b.disabled = Boolean(lost) || Boolean(game.timer) || isGoal(state) || !onFarmerSide;
    b.title = onFarmerSide ? "Click to put in or take out of the boat" : "On the other side from the farmer";
    b.addEventListener("click", () => {
      game.passenger = game.passenger === name ? null : name;
      sounds.play(game.passenger ? calls[name] : "knock");
      prediction = null;
      setStatus(game.passenger ? "Tap the passenger again to unload." : "The farmer can row alone.");
      render();
      el("scene").querySelector('[aria-label="' + name + '"]').focus({preventScroll:true});
    });
    if (name === passenger) boatEl.appendChild(b);
    else bankEls[state[name]].appendChild(b);
  }
  hop(before);
  // The afternoon turns to evening as the trips add up.
  el("scene").style.setProperty("--dusk", Math.min(1, game.history.length / 8).toFixed(2));
  crossingsEl.textContent = String(game.history.length);
  const locked = Boolean(lost || game.timer || isGoal(state));
  el("vote").querySelector("p").textContent = locked ? "Undo or restart to vote again." : "Row " + trip(passenger) + ". Will the bank you leave be safe? Vote by show of hands.";
  rowBtn.disabled = locked || (classMode && prediction === null);
  rowBtn.textContent = (state.farmer ? "← Return " : "Row ") + (passenger || "alone") + (state.farmer ? "" : " →");
  el("hint").disabled = locked;
  el("solo").setAttribute("aria-pressed", !classMode);
  el("group").setAttribute("aria-pressed", classMode);
  el("help").hidden = classMode;
  el("vote").hidden = !classMode;
  el("stop").hidden = !game.timer;
  for (const id of ["safe", "unsafe"]) {
    el(id).disabled = locked;
    el(id).setAttribute("aria-pressed", prediction === (id === "safe"));
  }
  solveBtn.textContent = game.timer ? "Stop solution" : "Watch solution";
  const log = el("log");
  log.replaceChildren();
  game.history.forEach(({state, passenger}, i) => {
    const item = document.createElement("li");
    item.textContent = (passenger || "alone") + (state.farmer ? " ←" : " →");
    item.title = (i+1) + ". " + (state.farmer ? "Return " : "Row ") + trip(passenger);
    item.setAttribute("aria-label", item.title);
    if (lost && i === game.history.length-1) item.className = "bad";
    log.append(item);
  });
  log.scrollTop = log.scrollHeight;
  el("record").textContent = routes.size === 2 ? "Both 7-trip routes found!" :
    routes.size ? "1 of 2 routes found. Try a different third trip." : "Find both 7-trip routes this session.";
  restartBtn.textContent = isGoal(state) ? "Play again" : "Restart";
  undoBtn.disabled = !game.history.length || Boolean(game.timer);
  el("scene").classList.toggle("solved-glow", isGoal(state));
  el("scene").dataset.result = isGoal(state)
    ? (game.history.length === 7 ? "Perfect crossing" : "Everyone safe")
    : lost ? "Unsafe crossing" : "";
}

function row() {
  const { state, passenger } = game;
  game.history.push({ state: { ...state }, passenger });
  const { next } = crossings(state).find(move => move.passenger === passenger);
  const verdict = classMode ? (prediction === !danger(next) ? "Correct! " : "Surprise! ") : "";
  prediction = null;
  const dock = () => {
    game.docking = null;
    el("board").inert = false;
    el("scene").removeAttribute("aria-busy");
    game.state = next;
    game.passenger = null;
    const problem = danger(next);
    if (problem) {
      game.lost = problem;
      setStatus(`${verdict}${problem} Press Undo to try again.`, "warn");
    } else if (isGoal(next)) {
      const n = game.history.length;
      if (n === 7 && !game.timer) routes.add(game.history.map(move => move.passenger).join(","));
      setStatus(verdict + (n === 7 ? "Everyone made it across in 7 crossings, the fewest possible!" : `Everyone made it across in ${n} crossings. It can be done in 7.`), "win");
    } else {
      setStatus(`${verdict}The farmer rowed ${trip(passenger)}. Both banks are safe.`);
    }
    render();
    sounds.play("knock");
    scene.splash();
    if (problem) pounce(problem);
    if (isGoal(next)) { sounds.play("chime"); scene.party(); }
    if (!game.timer) (problem ? undoBtn : isGoal(next) ? restartBtn : classMode ? el("safe") : rowBtn).focus({preventScroll:true});
  };
  if (calm()) return dock();
  el("board").inert = true;
  el("scene").setAttribute("aria-busy","true");
  boatEl.className = "boat sailing side-" + next.farmer;
  setStatus("Crossing " + trip(passenger) + "…");
  sounds.play("splash");
  game.docking = setTimeout(dock, CROSSING);
}

el("journal").onclick = () => el("book").showModal();
el("stop").onclick = () => solveBtn.click();
rowBtn.addEventListener("click", row);

undoBtn.addEventListener("click", () => {
  const last = game.history.pop();
  if (!last) return;
  game.state = last.state;
  game.passenger = null;
  game.lost = null;
  prediction = null;
  setStatus("Undone. Try something else.");
  render();
});

function restart() {
  scene.clear();
  clearTimeout(game.docking);
  game.docking = null;
  el("board").inert = false;
  el("scene").removeAttribute("aria-busy");
  window.clearTimeout(game.timer);
  game.timer = null;
  game.state = startState();
  game.passenger = null;
  game.history = [];
  game.lost = null;
  prediction = null;
  setStatus("Choose one passenger or row alone.");
  render();
}

restartBtn.addEventListener("click", restart);

for (const id of ["solo", "group"]) {
  el(id).onclick = () => {
    classMode = id === "group";
    prediction = null;
    if (game.timer) restart();
    render();
  };
}
for (const id of ["safe", "unsafe"]) {
  el(id).onclick = () => {
    prediction = id === "safe";
    setStatus("You voted " + id + ". Row to test your prediction.");
    render();
  };
}
el("hint").onclick = () => {
  const [passenger] = solveAll(game.state).solutions[0];
  setStatus("Try rowing " + trip(passenger) + ". Which pair does that keep apart?");
};
solveBtn.addEventListener("click", () => {
  if (el("book").open) el("book").close();
  if (game.timer) {
    clearTimeout(game.timer);
    game.timer = null;
    game.passenger = null;
    setStatus("Solution paused. Continue from here.");
    render();
    return;
  }
  if (game.lost || isGoal(game.state)) restart();
  const { solutions } = solveAll(game.state);
  const plan = solutions[0].slice();
  game.timer = -1;
  (function next() {
    if (!plan.length) {
      game.timer = null;
      render();
      return;
    }
    game.passenger = plan.shift();
    setStatus("Solution · Row " + trip(game.passenger) + ".");
    render();
    game.timer = window.setTimeout(() => {
      row();
      game.timer = window.setTimeout(next, CROSSING + 1000);
    }, 700);
  })();
});

restart();

function showSound() {
  el("sound").textContent = sounds.muted ? "Sound off" : "Sound on";
  el("sound").setAttribute("aria-pressed", String(!sounds.muted));
}
el("sound").onclick = () => { sounds.muted = !sounds.muted; showSound(); };
showSound();
sounds.play("river");   // it begins with the first click or key press

// The ferry is a separate Studio run. The board keeps its history and votes.
const ferry = document.querySelector("studio-game");
// The player is shared with the lessons. Its address counts from the built page in apps/, so it is added here, not in the HTML.
const player = document.createElement("script");
player.type = "module";
player.src = "../../assets/js/studio-game.mjs";
document.head.append(player);
function showBoard() {
  el("board").hidden = false;
  el("voyage").hidden = true;
  document.querySelector(".score").hidden = false;
  showSound();
  sounds.play("river");
  el("expedition").setAttribute("aria-pressed", "false");
  render();
}
if (window.customElements) customElements.whenDefined("studio-game").then(() => {
  el("expedition").hidden = false;
  ferry.addEventListener("gameclose", showBoard);
  el("expedition").onclick = () => {
    if (!el("voyage").hidden) return;
    if (game.timer) solveBtn.click();
    sounds.play("quiet");
    el("board").hidden = true;
    el("voyage").hidden = false;
    document.querySelector(".score").hidden = true;
    el("expedition").setAttribute("aria-pressed", "true");
    for (const id of ["solo", "group"]) el(id).setAttribute("aria-pressed", "false");
    ferry.togglePlay();
  };
  for (const id of ["solo", "group"]) el(id).addEventListener("click", () => {
    if (!el("voyage").hidden) ferry.togglePlay();
  });
  if (location.hash === "#3d") el("expedition").click();
});
