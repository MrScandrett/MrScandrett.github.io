---
paths:
  - "src/formula-explainer/**"
  - "assets/js/formula-explainer.js"
  - "assets/css/components/formula-explainer.css"
  - "docs/formula-audit-baseline.json"
  - "tests/formula-explainer.test.mjs"
---

# Formula explainer

## Formula explainer and its lab

`assets/js/formula-explainer.js` (+ `components/formula-explainer.css`, loaded by page-modules.js) turns a
lesson's formula box into clickable symbols with an explanation panel. Any formula it can work out also gets
**the lab**: every quantity on its own slider, the answer written out with the numbers in, Lower / Now / Raise
cards that show the outcome before you press them, and picture tabs.

- A formula gets a lab two ways. Catalog entries made with `physics({ id, match, init, out, f, line, tokens })`
  carry real units and hand-written text (`s: [param, min, max, step, unit]` on a token makes its slider;
  `nudge: 4` makes Lower/Raise step by 4 instead of halving and doubling). Anything else is read by
  `buildAutoCalc()` as plain arithmetic with unit-free numbers. It returns null rather than guess: trig (angle
  units unknown), `a / b × c`, `√ab`, relations like `ab = cd`, and boxes holding several equations get no lab.
- Pictures are scenes: `registerScene(name, { label, draw(ctx, w, h, env), caption(env) })`, where `env` is
  `{ calc, st, focus, color(param), low, high }`. Every lab has `graph` and `bars`; a formula lists its own
  first with `scenes: ['beats']`. Draw from `env.st` only, so a scene works for any formula with those inputs.
  From a lesson: `ClassroomOSFormulaExplainer.define(...)` and `.registerScene(...)`.
- The hand-built 3D formulas (Stokes, Navier–Stokes, gravitation, Snell) keep their one-symbol slider.
- The reader understands `|a − b|` (bars that hug their contents; ` | ` with spaces still separates two
  equations), two-word names (`Beat rate = …` is one result), and a formula line followed by `<br>` and an
  example sentence. Tests: `node --test tests/formula-explainer.test.mjs` (includes a sweep of every catalog lab:
  each must give an answer, and its hand-written `line` must agree with its `f`).
- Worked arithmetic must read the way it is computed: `a / bc` is written "2 ÷ (3 × 4)", and a top-level `×`
  after the slash (`c / 2 × √x`) is never stacked as a fraction. A stacked fraction too wide for its box shrinks
  (≥ 13px) and, failing that, goes back on one line (`is-linear`).
- `npm run audit:formulas` (needs `node serve-local.js`; `--phone`, `--match=`, `--out=`, `--check` /
  `--save-baseline` against `docs/formula-audit-baseline.json`) opens every formula on the site and reports wrong
  maths (dead or flat sliders, result lines or worked arithmetic that disagree with the answer) and visual faults
  (panel off-screen or overflowing, clipped text, blank pictures, NaN text). `ClassroomOSFormulaExplainer.inspect(box)`
  is what it reads.
