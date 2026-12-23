import assert from "node:assert/strict";
import fs from "node:fs";
import { JSDOM } from "jsdom";

const read = path => fs.readFileSync(path, "utf8");
const data = JSON.parse(read("data/math-pathway.json"));
const script = read("assets/js/math-pathway-nav.js");
const origin = "https://example.test/school/";
const lab = data.steps[0].page.split("#")[0];
const memory = { "classroomos:memory:v1": JSON.stringify({ lessons: { [lab]: true } }) };

async function open(path) {
  const { window } = new JSDOM(read(path.split("#")[0]), { url: origin + path, runScripts: "outside-only" });
  const doc = window.document;
  Object.assign(window.localStorage, memory);
  window.fetch = async url => {
    assert.equal(url, origin + "data/math-pathway.json");
    return { ok: true, json: async () => data };
  };
  Object.defineProperty(doc, "currentScript", { value: { src: origin + "assets/js/math-pathway-nav.js" } });
  window.eval(script);
  await new Promise(resolve => setImmediate(resolve));
  const loader = doc.querySelector('script[src$="/math-practice.js"]');
  if (loader) {
    window.eval(read("assets/js/math-practice.js"));
    loader.onload();
  }
  await new Promise(resolve => setImmediate(resolve));
  return { window, doc, close() { Object.assign(memory, window.localStorage); window.close(); } };
}

const home = "steam-lessons.html#module-math";
const status = ".math-progression-head small";
const action = ".math-progression-start";
let page = await open(home);
assert.match(page.doc.querySelector(status).textContent, new RegExp(`^0 of ${data.steps.length}`));
const links = [];
for (const card of page.doc.querySelectorAll(".math-progression-step")) {
  card.click();
  for (const row of page.doc.querySelectorAll(".math-skill-panel .math-stage-lesson")) {
    const step = data.steps[links.length];
    links.push(row.querySelector(".math-stage-lesson-link").href);
    assert.deepEqual([...row.querySelectorAll(".math-skill-review a")].map(a => a.href),
      (data.guides[step.page].prereqLinks || []).map(item => origin + item.page));
  }
}
assert.deepEqual(links, data.steps.map(step => origin + step.page));
page.close();
page = await open(data.steps[10].page);
page.close();
page = await open(home);
assert.match(page.doc.querySelector(status).textContent, new RegExp(`^1 of ${data.steps.length} explored · 0 self`));
assert.equal(page.doc.querySelector(action).href, origin + data.steps[10].page);
page.close();
page = await open(data.steps[10].page);
const checkbox = page.doc.querySelector(".math-lesson-guide-checkbox");
checkbox.click();
page.window.location.hash = "integers";
await new Promise(resolve => page.window.setTimeout(resolve, 10));
assert.equal(checkbox.checked, false);
checkbox.click();
page.close();
page = await open(home);
assert.match(page.doc.querySelector(status).textContent, new RegExp(`^2 of ${data.steps.length} explored · 2 self`));
assert.equal(page.doc.querySelector(action).href, origin + data.steps[18].page);
page.close();
console.log("Math map passed: all skill links, review links, station tracking, resume and next step.");

page = await open(data.steps[10].page);
const { generate, parse } = page.window.MathPractice;
assert.equal(parse(" 2 / 4 "), .5);
assert.equal(parse("−.25"), -.25);
for (const bad of ["", "2/0", "2/3/4", "1e3", "4 apples", "0/0"]) assert(!Number.isFinite(parse(bad)));
for (const step of data.steps) {
  const prompts = new Map();
  for (let i=0; i<200; i++) {
    const task = generate(step.page);
    assert(Number.isFinite(task.answer) && task.hint && task.setup && task.feedback, step.page);
    assert.equal(parse(String(task.answer)), task.answer);
    if (prompts.has(task.prompt)) assert.equal(prompts.get(task.prompt), task.answer);
    prompts.set(task.prompt, task.answer);
  }
  assert(prompts.size >= 4, step.page);
}
const panel = page.doc.querySelector(".math-practice");
const buttons = panel.querySelectorAll("button");
function answer(value) {
  panel.querySelector("input").value = value;
  buttons[0].click();
}
function solve() {
  const [a,b] = panel.querySelector("label span").textContent.match(/\d+/g).map(Number);
  answer(2*a + "/" + 2*b);
}
const credit = () => panel.querySelector("progress").value;
buttons[1].click();
buttons[1].click();
buttons[1].click();
solve();
assert.equal(credit(), 0);
buttons[2].click();
answer("5");
solve();
assert.equal(credit(), 0);
for (let i=1; i<=3; i++) {
  buttons[2].click();
  answer("1/0");
  solve();
  solve();
  assert.equal(credit(), i);
}
page.window.location.hash = "integers";
await new Promise(resolve => page.window.setTimeout(resolve, 10));
assert.equal(credit(), 0);
page.close();
page = await open(data.steps[10].page);
assert.equal(page.doc.querySelector(".math-practice progress").value, 3);
page.close();
page = await open(home);
assert.match(page.doc.querySelector(status).textContent, /1 practice badge/);
page.close();
console.log("Practice passed: 10,200 generated problems, validation, assistance, persistence and badge isolation.");
