/* fair-test-model.js: the maths behind the Scientific Investigation Lab.
 *
 * Pure data and arithmetic, no DOM (fair-test-lab.js draws it).
 * Tests: node --test tests/fair-test-lab.test.mjs
 *
 * The whirligig is a strip of 80 g/m² paper 7 cm wide: two 3.5 cm wings above a 7 × 9 cm body, plus 0.5 g clips.
 * It falls with quadratic drag on the disc its wings sweep, so a time from rest has an exact formula.
 * Colour is deliberately absent from the physics: it is the variable that does nothing.
 */
(function (global) {
  'use strict';

  const G = 9.81, AIR = 1.2, DRAG = 0.6;
  const PAPER = 0.000008;     // kg per cm²
  const CLIP = 0.0005;        // kg
  const FLIGHT_WOBBLE = 0.04; // each flight differs by about 4%
  const STOPWATCH = 0.08;     // seconds of human reaction-time error

  const VARIABLES = [
    { id: 'wing', name: 'Wing length', values: [6, 8, 10, 12, 14], label: v => v + ' cm' },
    { id: 'clips', name: 'Paper clips', values: [1, 2, 3, 4], label: v => String(v) },
    { id: 'height', name: 'Drop height', values: [1.5, 2, 2.5, 3], label: v => v + ' m' },
    { id: 'colour', name: 'Paper color', values: ['white', 'red', 'blue', 'yellow'], label: v => v }
  ];
  const START = { wing: 10, clips: 1, height: 2.5, colour: 'white' };
  const MIN_TRIALS = 3, MANY_TRIALS = 8;

  const variable = id => VARIABLES.find(v => v.id === id);

  function mass(s) { return PAPER * (63 + 7 * s.wing) + CLIP * s.clips; }
  function fallSpeed(s) {
    const area = Math.PI * Math.pow(s.wing / 100, 2);
    return Math.sqrt(2 * mass(s) * G / (AIR * DRAG * area));
  }
  /** Seconds to fall from rest: y = (v²/g) ln cosh(gt/v), solved for t. */
  function trueTime(s) {
    const v = fallSpeed(s);
    return v / G * Math.acosh(Math.exp(G * s.height / (v * v)));
  }
  /** Fraction of the drop completed at time t, for the animation. */
  function fallen(s, t) {
    const v = fallSpeed(s);
    return Math.min(1, v * v / G * Math.log(Math.cosh(G * t / v)) / s.height);
  }

  function normal(rng) {
    return Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  }
  /** One timed drop, to the hundredth of a second a stopwatch shows. */
  function drop(s, rng) {
    const t = trueTime(s) * (1 + FLIGHT_WOBBLE * normal(rng)) + STOPWATCH * normal(rng);
    return Math.max(0.2, Math.round(t * 100) / 100);
  }

  const differences = (a, b) => VARIABLES.filter(v => a[v.id] !== b[v.id]).map(v => v.id);

  function mean(list) { return list.reduce((sum, x) => sum + x, 0) / list.length; }
  function spread(list) {
    const m = mean(list);
    return Math.sqrt(list.reduce((sum, x) => sum + (x - m) * (x - m), 0) / (list.length - 1));
  }

  /** gap = A's average minus B's. needed = how big a gap luck alone rarely makes (about a 95% t-test). */
  function compare(a, b) {
    const n = Math.min(a.length, b.length);
    if (n < 2) return { n, gap: n ? mean(a) - mean(b) : 0, needed: Infinity, clear: false };
    const wobble = Math.sqrt(spread(a) ** 2 / a.length + spread(b) ** 2 / b.length);
    const needed = wobble * (2 + 3.1 / (a.length + b.length - 2));
    const gap = mean(a) - mean(b);
    return { n, gap, needed, clear: n >= MIN_TRIALS && Math.abs(gap) > needed };
  }

  /**
   * Judge a claim against the student's own evidence, never against the hidden physics.
   * claim: 'A' (A stays up longer), 'B', or 'none' (no difference I can see).
   */
  function judge(question, a, b, timesA, timesB, claim) {
    const changed = differences(a, b);
    const name = variable(question).name.toLowerCase();
    const c = compare(timesA, timesB);
    if (!c.n) return { ok: false, code: 'nodata', text: 'There is no evidence yet. Drop the whirligigs first.' };
    if (!changed.length) return { ok: false, code: 'same', text: `A and B are identical, so this can't tell you anything about ${name}. Change it on one of them.` };
    if (changed.length > 1) {
      const names = changed.map(id => variable(id).name.toLowerCase());
      return { ok: false, code: 'unfair', text: `Not a fair test. You changed ${names.slice(0, -1).join(', ')} and ${names.at(-1)}, so nobody can say which one made the difference. Change just one.` };
    }
    if (changed[0] !== question) return { ok: false, code: 'wrong', text: `This is a fair test of ${variable(changed[0]).name.toLowerCase()}, but your question was about ${name}.` };
    if (c.n < MIN_TRIALS) return { ok: false, code: 'few', text: `Only ${c.n} ${c.n === 1 ? 'drop' : 'drops'} each. One lucky drop could fool you. Do at least ${MIN_TRIALS}.` };
    const winner = c.gap > 0 ? 'A' : 'B';
    if (claim === 'none') {
      if (c.clear) return { ok: false, code: 'missed', text: `Look again: ${winner} stayed up longer on average, by more than luck usually explains.` };
      if (c.n < MANY_TRIALS) return { ok: false, code: 'fewnull', text: `Maybe. A small difference could still be hiding in the wobble. Do at least ${MANY_TRIALS} drops each before you say there is none.` };
      return { ok: true, code: 'null', text: `Your evidence supports that. After ${c.n} drops each you found no difference you can trust. “It made no difference that we could see” is a real result, and worth reporting.` };
    }
    if (!c.clear) return { ok: false, code: 'overlap', text: 'Your evidence is not strong enough yet. The gap between the averages is small enough to be luck. Do more drops, or test a bigger change.' };
    if (claim !== winner) return { ok: false, code: 'backwards', text: `Your data say the opposite: ${winner} has the longer average time.` };
    return { ok: true, code: 'supported', text: `Your evidence supports that. You changed only ${name}, repeated it ${c.n} times, and the gap is bigger than luck usually makes. That is strong evidence, though not proof: someone else should be able to repeat it.` };
  }

  const FLAWS = {
    fair: 'Nothing: it is a fair test',
    two: 'Two things changed at once',
    few: 'Not enough trials',
    control: 'Nothing to compare with',
    sample: 'The group was not typical',
    measure: 'The result was not measured'
  };
  const CASES = [
    { title: 'Window beans', flaw: 'two', text: 'Ana gives one group of ten beans sunlight and lots of water. The other ten get shade and a little water. The sunny beans grow taller, so she says sunlight did it.', why: 'Light and water both changed. The extra water could be the reason. Give both groups the same water.' },
    { title: 'The lucky ramp', flaw: 'few', text: 'Ben rolls a car down a steep ramp once and a shallow ramp once, with everything else the same. He times both and says steep is faster.', why: 'One roll each could be a fluke or a slow thumb on the stopwatch. Repeat it and compare averages.' },
    { title: 'Cold cure', flaw: 'control', text: 'Thirty people with colds drink ginger tea. A week later 27 feel better, so the tea works.', why: 'Most colds get better in about a week anyway. Without a similar group who had no tea, we can’t tell what the tea did.' },
    { title: 'Favorite sport', flaw: 'sample', text: 'To find the school’s favorite sport, Dee asks forty people at basketball practice. Thirty-five say basketball.', why: 'People at basketball practice already like basketball. Ask people picked at random from the whole school.' },
    { title: 'Melting ice', flaw: 'fair', text: 'Eli puts equal ice cubes in ten identical cups: five with salt, five without. All sit on the same table. He times each one and compares the averages.', why: 'Only the salt changed, he repeated it five times, and he measured the time. The cups without salt are the comparison.' },
    { title: 'Better glue', flaw: 'measure', text: 'Fay glues ten pairs of sticks with glue A and ten with glue B, all the same way. She looks at them and decides that glue A seems stronger.', why: '“Seems stronger” is an opinion. She could hang weights from each pair and record the weight that breaks it.' }
  ];

  global.FairTestModel = {
    VARIABLES, START, MIN_TRIALS, MANY_TRIALS, FLAWS, CASES,
    variable, mass, fallSpeed, trueTime, fallen, drop, differences, mean, compare, judge
  };
})(typeof window !== 'undefined' ? window : globalThis);
