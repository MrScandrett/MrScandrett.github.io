(() => {
  "use strict";
  const pick = n => 1 + Math.floor(Math.random() * n);
  function generate(page) {
    const id = page.split("/").pop().replace(/^math-foundations-lab.html#/, "#").replace(/\.html$/, "");
    const a = pick(8), b = pick(8), c = pick(5), n = a + b, p = a * b;
    const q = (prompt, answer, hint, setup, trap, feedback) => ({ prompt, answer, hint, setup, trap, feedback });
    switch (id) {
      case "#counting": return q(`You have ${a} shells and find ${b} more. How many now?`, n, "More means the group grows. Count on from the first number.", `${"● ".repeat(a)} + ${"● ".repeat(b)}`, Math.abs(a-b), "That is the difference. Join the two groups.");
      case "#patterns": return q(`What comes next?  ${a}, ${a+c}, ${a+2*c}, …`, a+3*c, "Compare neighboring numbers.", `Add the same jump again: ${a+2*c} + ${c}`, c, "You found the jump. Add it to the last number.");
      case "numbers": return q(`What is the value of the tens digit in ${10*a+b}?`, 10*a, "Each ten is a bundle of ten ones.", `${a} groups × 10`, a, "That is the digit. What is its place worth?");
      case "clocks-and-time": return q(`Minutes from ${a}:45 to ${a+1}:${String(5*c).padStart(2,"0")}?`,15+5*c,"Break the trip at the next whole hour.",`15 minutes + ${5*c} minutes`,5*c,"Include the minutes before the hour too.");
      case "measuring-length": return q(`How many centimeters long is a ${a} m rope?`,100*a,"Each meter contains 100 centimeters.",`${a} × 100`,10*a,"Ten per meter counts decimeters. Use 100 for centimeters.");
      case "#place-value": return q(`Regroup ${a} tens and ${10+b} ones. What number is that?`,10*a+10+b,"Trade ten ones for one more ten.",`(${a} + 1) × 10 + ${b}`,10*a+b,"Keep the extra ten when you regroup.");
      case "#multiplication": return q(`${a} baskets each have ${b} apples. How many apples?`,p,"Count equal groups.",Array(a).fill(b).join(" + "),n,"Adding the two numbers counts baskets and apples together. Repeat the apples per basket.");
      case "multiplication": return q(`An array has ${a+2} rows of ${b} dots. Total dots?`,p+2*b,"Split off two rows.",`(${a} × ${b}) + (2 × ${b})`,p,"Include the two remaining rows.");
      case "division": return q(`Share ${p} beads equally among ${b} children. How many each?`,a,"Think of the missing factor.",`${b} × ? = ${p}`,p*b,"Multiplying makes more groups. Split the total instead.");
      case "pemdas": return q(`${a} + ${b} × ${c+1} = ?`,a+b*(c+1),"Multiply before adding.",`${a} + ${b*(c+1)}`,n*(c+1),"You added first. Only the second number gets multiplied.");
      case "#fractions": return q(`${a} of ${n} equal pieces are shaded. What fraction is shaded?`,a/n,"Put shaded pieces over all pieces.",`${a} divided by ${n}`,a/b,"Use the whole as the denominator, including shaded pieces.");
      case "fractions-decimals-percents": return q(`Write ${a}/10 as a percent. Enter the number before %.`,10*a,"Percent means out of 100.",`${a}/10 × 100`,a/10,"That is the decimal. Multiply by 100 for percent.");
      case "proportional-reasoning": return q(`${b} tickets cost $${p}. Cost in dollars for ${b+c} tickets at the same rate?`,a*(b+c),"Find the price of one ticket.",`(${p} ÷ ${b}) × ${b+c}`,a,"That is the unit price. Multiply by the new quantity.");
      case "unit-factory": return q(`Convert ${a} minutes ${b} seconds to seconds.`,60*a+b,"There are 60 seconds in each minute.",`${a} × 60 + ${b}`,60*a,"Add the remaining seconds.");
      case "area-perimeter-playground": return q(`A rug is ${a} by ${b} meters. Area in square meters?`,p,"Count rows of square meters.",`${a} × ${b}`,2*n,"That measures the border. Count the inside.");
      case "#geometry": return q(`A rectangle is ${a} by ${b} cm. Perimeter in cm?`,2*n,"Walk all four sides.",`${a} + ${b} + ${a} + ${b}`,n,"That covers only two sides.");
      case "#data": return q(`Votes • Drums ${n} | Piano ${b} | Flute ${c}. How many more votes for drums than piano?`,a,"Compare only the two named categories.",`${n} − ${b}`,n+b,"That combines the votes. Find the gap.");
      case "#integers": return q(`Start at −${a} °C. The temperature drops ${b} degrees. Final temperature in °C?`,-n,"A drop moves left on the number line.",`−${a} − ${b}`,b-a,"That would be a rise. Move toward colder values.");
      case "#equations": return q(`${b}x + ${c} = ${p+c}. Find x.`,a,"Undo addition on both sides, then divide.",`x = (${p+c} − ${c}) ÷ ${b}`,p,"You found the value of the entire x term. Divide by its coefficient.");
      case "#functions": return q(`f(x) = ${a}x + ${c}. Find f(${b}).`,p+c,"Replace x with the input.",`${a} × ${b} + ${c}`,p,"Apply the constant after multiplying.");
      case "linear-equations-slope": return q(`Slope through (0, ${c}) and (${b}, ${p+c})?`,a,"Divide the change in y by the change in x.",`(${p+c} − ${c}) ÷ ${b}`,(p+c)/b,"Subtract the starting height before dividing.");
      case "where-lines-meet": return q(`At what x do y = ${b}x + ${c} and y = ${p+c} meet?`,a,"Set the two heights equal.",`${b}x = ${p+c} − ${c}`,p+c,"That is the shared y. Solve for x.");
      case "graphing-calculator": return q(`On y = x² + ${b}, what is y when x = −${a}?`,a*a+b,"Square the entire negative input.",`(−${a})(−${a}) + ${b}`,b-a*a,"Two negative factors give a positive square.");
      case "exponent-explorer": return q(`2^${a} × 2^${b} = 2^k. Find k.`,n,"Count all factors of two.",`k = ${a} + ${b}`,p,"Multiplying exponents applies to a power raised to a power.");
      case "pythagoras": return q(`Right triangle legs are ${3*a} and ${4*a}. Hypotenuse?`,5*a,"Add the squared legs and take a square root.",`√(${9*a*a} + ${16*a*a})`,25*a*a,"That is the squared length. Take its positive square root.");
      case "pi": return q(`Radius ${a}. Circumference is kπ. Find k.`,2*a,"Circumference is π times diameter.",`k = 2 × ${a}`,a,"Double the radius for the diameter.");
      case "transformations-studio": return q(`Dilate point (${a}, ${b}) from the origin with scale factor k = ${c}. New x-coordinate?`,a*c,"Multiply each coordinate by the scale factor k.",`x′ = ${a} × ${c}`,a+c,"Dilations multiply coordinates by k rather than adding.");
      case "mean-median-mode": return q(`Find the mean of ${a}, ${n}, ${a+5*b}.`,a+2*b,"Share the sum equally.",`(${a} + ${n} + ${a+5*b}) ÷ 3`,n,"That is the median. The high value pulls the mean upward.");
      case "how-spread-out": return q(`Range of ${n}, ${a}, ${n+c}, ${a+1}?`,b+c,"Find the extremes first.",`${n+c} − ${a}`,n+c,"Subtract the minimum from the maximum.");
      case "scatter-plots-correlation": return q(`A fitted line predicts y = ${a}x + ${c}. For x = ${b}, observed y = ${p+c+b}. Find observed minus predicted.`,b,"A residual measures vertical error.",`${p+c+b} − (${a} × ${b} + ${c})`,p+c,"That is the prediction. Subtract it from the observation.");
      case "probability-simulator": return q(`Draw one bead at random from ${a} red and ${b} blue. Probability of red?`,a/n,"Divide favorable outcomes by total outcomes.",`${a} ÷ (${a} + ${b})`,a/b,"Red to blue gives odds. Probability uses the total.");
      case "probability-pachinko": return q(`A ball takes ${a+1} independent fair bounces. Probability every bounce goes right?`,2**(-a-1),"Each new bounce halves the chance.",`1 ÷ 2^${a+1}`,0.5,"One half covers just one bounce.");
      case "conditional-probability-bayes": return q(`Of ${n+c} students, ${n} play piano and ${a} of those sing. Given a randomly chosen pianist, probability they sing?`,a/n,"Restrict the sample to pianists.",`${a} ÷ ${n}`,a/(n+c),"The denominator includes students outside the given group.");
      case "algebra-tiles-factoring": return q(`(x + ${a})(x + ${b}) = x² + kx + ${p}. Find k.`,n,"Combine the two strips with one x each.",`${a}x + ${b}x = kx`,p,"The product gives the constant term.");
      case "completing-the-square": return q(`x² + ${2*a}x + k is a perfect square. Find k.`,a*a,"Halve the middle coefficient, then square it.",`(${2*a} ÷ 2)²`,a,"That is the corner’s side. Find its area.");
      case "complex-numbers": return q(`What is the real part of i(${a} + ${b}i)?`,-b,"Distribute i and use i² = −1.",`${a}i + ${b}(−1)`,b,"The second i contributes a negative sign when squared.");
      case "circles-and-complex-roots": return q(`x² + ${2*a}x + ${a*a+b*b} = 0. Find the positive imaginary part of the two roots.`,b,"Complete the square and take both square roots.",`(x + ${a})² = −${b*b}`,b*b,"Take the square root of the magnitude.");
      case "logarithm-scale-explorer": return q(`log base ${c+1} of ${(c+1)**a} = ?`,a,"Count how many factors of the base produce the argument.",`Solve ${c+1}^x = ${(c+1)**a}`,(c+1)**a,"That is the argument. Find the exponent.");
      case "smart-blackboard": return q(`A cube has edge ${a} cm. Total area of its net in cm²?`,6*a*a,"Unfold the cube into six equal squares.",`6 × ${a}²`,a*a,"That covers one face. Count all six.");
      case "soh-cah-toa": return q(`In a right triangle, opposite = ${a} and adjacent = ${b}. Find tan θ.`,a/b,"Tangent compares the legs, starting with opposite.",`${a} ÷ ${b}`,b/a,"That ratio is inverted.");
      case "unit-circle-waves": return q(`A sine wave makes ${a} full turns in ${b} seconds. Angular speed is kπ radians per second. Find k.`,2*a/b,"Each turn covers 2π radians.",`k = 2 × ${a} ÷ ${b}`,a/b,"That is cycles per second. Convert turns to radians.");
      case "matrix-transformations": return q(`Matrix [[1, ${a}], [0, 1]] acts on column vector (${c}, ${b}). New x coordinate?`,c+p,"Use the first row for x.",`1 × ${c} + ${a} × ${b}`,p,"Include the original x in this shear.");
      case "fibonacci-sequence": {
        let x=1, y=1;
        for(let j=0;j<a;j++) [x,y]=[y,x+y];
        return q(`Fibonacci terms … ${x}, ${y}, ?`,x+y,"Combine the two most recent terms.",`${x} + ${y}`,2*y,"Use both previous terms instead of doubling the last.");
      }
      case "rubiks-cube-math": return q(`Turn one cube face clockwise ${n} quarter-turns. Fewest additional clockwise quarter-turns to restore it?`,(4-n%4)%4,"Four quarter-turns restore orientation.",`Find the distance from ${n} to the next multiple of 4, or 0 if already there.`,n%4,"That is how far you turned past a full cycle. Finish the cycle.");
      case "eulers-number": return q(`A quantity grows as ${a}e^(${b}t). Find its rate at t = 0.`,p,"Differentiate the exponential using the chain rule.",`${a} × ${b} × e⁰`,a,"That is the starting amount. Include the exponent’s derivative.");
      case "slope-of-a-curve": return q(`Slope of y = x² + ${b} at x = ${a}?`,2*a,"The vertical shift has zero derivative.",`y′ = 2x. Substitute ${a}.`,a*a+b,"That is the height. Find the derivative.");
      case "time-derivatives-snap-crackle-pop": return q(`Position s(t) = ${a}t³. Find acceleration at t = ${b}.`,6*p,"Differentiate position twice.",`v = ${3*a}t², so acceleration = ${6*a}t.`,3*p*b,"That is velocity. Differentiate once more.");
      case "minecraft-calculus-terrain": return q(`Terrain height h = ${a}x² + y. At x = ${b}, find the x component of −∇h.`,-2*p,"Hold y fixed and reverse the uphill derivative.",`−2 × ${a} × ${b}`,2*p,"That points uphill. Reverse its sign.");
      case "area-under-a-curve": return q(`Area under y = ${a}x from x = 0 to ${b}?`,p*b/2,"The region is a triangle.",`½ × ${b} × ${p}`,p*b,"That covers the entire rectangle. Take half.");
      case "what-is-a-proof": return q(`Add up the first ${n} odd numbers: 1 + 3 + 5 + … What is the total?`,n*n,"Odd numbers build squares, one layer at a time.",`${n} × ${n}`,2*n-1,"That is the last odd number. Add up all of them.");
      case "gabriels-horn": return q(`Gabriel's Horn (y = 1/x, spun around the x-axis) from x = 1 to x = ${n} has volume kπ. Find k.`,(n-1)/n,"Add up the disc areas π/x².",`k = 1 − 1/${n}`,1/n,"That is the part beyond the end. Subtract it from 1.");
      case "fourier-series": return q(`Fundamental frequency ${110*a} Hz. Frequency in Hz of harmonic ${c+1}?`,110*a*(c+1),"Harmonics are whole-number multiples.",`${110*a} × ${c+1}`,110*a,"That is the first harmonic. Scale by the harmonic number.");
      case "equations-iceberg": return q(`A $${10*a} item is discounted by ${10*b}%. Price in dollars after discount?`,10*a-p,"Pay the remaining percentage.",`${10*a} × (100 − ${10*b}) ÷ 100`,p,"That is the saving. Subtract it from the price.");
      case "riemann-hypothesis": return q(`For the example s = ${a}/10 + ${b}i, how far horizontally is s from the critical line Re(s) = ½?`,Math.abs(a-5)/10,"Only the real coordinate affects horizontal distance. This example need not be a zero.",`|${a}/10 − 1/2|`,b,"The imaginary coordinate measures vertical position.");
      default: throw new Error("Missing math practice for " + page);
    }
  }

  function parse(text) {
    const parts = text.trim().replace(/−/g, "-").split(/\s*\/\s*/);
    if (parts.length > 2 || !parts.every(v => /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v) && Number.isFinite(+v))) return NaN;
    return Number(parts[0]) / Number(parts[1] ?? 1);
  }

  // Preserve exact ratios in worked solutions, including repeating decimals.
  function format(value) {
    if (Number.isInteger(value)) return String(value);
    for (let denominator = 2; denominator <= 512; denominator++) {
      const numerator = Math.round(value * denominator);
      if (Math.abs(numerator / denominator - value) < 1e-12) return numerator + "/" + denominator;
    }
    return String(value);
  }

  const key = "classroomos:math-practice:v1";
  let fallback = {}, volatile = false;
  function read() {
    if (volatile) return fallback;
    try { return JSON.parse(localStorage.getItem(key)) || fallback; }
    catch { return fallback; }
  }
  function mount(host, page) {
    host.innerHTML = `<header><strong>Independent practice</strong><span></span></header>
      <progress max="3" aria-label="Independent answers"></progress>
      <small>Earn a practice badge with three different problems correct on the first try without hints. Progress stays in this browser.</small>
      <form novalidate><label><span></span><input type="text" autocomplete="off" maxlength="48" placeholder="Number or fraction"></label>
      <div><button type="submit">Check answer</button><button type="button">Hint</button><button type="button">New problem</button></div></form>
      <p role="status"></p><small class="practice-storage"></small>`;
    const get = selector => host.querySelector(selector);
    const [check, hint, next] = host.querySelectorAll("button");
    const input = get("input"), status = get("p");
    let task, helped, stage, done;
    function meter() {
      const earned = read()[page] || [];
      get("progress").value = earned.length;
      get("header span").textContent = earned.length >= 3 ? "✓ Practice mastered" : earned.length + " / 3 independent";
      return earned;
    }
    function newTask() {
      const earned = meter();
      const previous = task?.prompt;
      for (let i=0; i<50; i++) {
        task = generate(page);
        if (task.prompt !== previous && !earned.includes(task.prompt)) break;
      }
      stage = 0;
      helped = done = input.disabled = check.disabled = hint.disabled = false;
      input.value = status.textContent = "";
      hint.textContent = "Hint";
      get("label span").textContent = task.prompt;
    }
    next.onclick = () => { newTask(); input.focus(); };
    hint.onclick = () => {
      helped = true;
      status.textContent = [task.hint, task.setup, task.setup + " → " + format(task.answer)][stage++];
      hint.textContent = ["Hint","Show setup","Show answer","Answer shown"][stage];
      hint.disabled = stage === 3;
    };
    get("form").onsubmit = event => {
      event.preventDefault();
      if (done) return;
      const value = parse(input.value);
      if (!Number.isFinite(value)) {
        status.textContent = "Enter a number or a fraction like 3/4 with a nonzero denominator.";
        return;
      }
      if (Math.abs(value-task.answer) > 1e-10) {
        if (!Number.isInteger(task.answer) && Math.abs(value-task.answer) < .0001) {
          status.textContent = "That looks rounded. Enter the exact fraction, such as 2/3.";
          helped = true;
          input.select();
          return;
        }
        helped = true;
        status.textContent = (Math.abs(value-task.trap)<1e-10 ? task.feedback : "Try again. " + task.hint) + " You can still solve this one for practice.";
        input.select();
        return;
      }
      done = check.disabled = hint.disabled = input.disabled = true;
      const earned = meter();
      let message = helped ? "Correct with support. Try a fresh problem independently." : "Correct!";
      if (!helped && earned.length < 3 && !earned.includes(task.prompt)) {
        const data = read();
        data[page] = [...earned, task.prompt];
        fallback = data;
        try { localStorage.setItem(key, JSON.stringify(data)); }
        catch { volatile = true; get(".practice-storage").textContent = "Storage unavailable. Progress may be lost when you leave."; }
        if (meter().length === 3) message = "Practice mastered! Three independent answers.";
      }
      status.textContent = message + "  " + task.setup + " → " + format(task.answer);
      next.focus();
    };
    newTask();
  }
  window.MathPractice = { generate, parse, mount };
})();
