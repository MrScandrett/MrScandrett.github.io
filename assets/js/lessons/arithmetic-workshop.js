(() => {
  "use strict";
  const root = document.getElementById("arithmetic-workshop");
  if (!root) return;
  const random = (min,max) => min + Math.floor(Math.random()*(max-min+1));
  const find = selector => root.querySelector(selector);
  const algebra = window.AlgebraWorkshop;
  const modes = algebra ? {} : { bonds:"Number bonds", add:"Add with regrouping", subtract:"Subtract with regrouping", multiply:"Long multiplication", divide:"Long division" };
  const bridge = algebra || window.MathBridge;
  if (bridge) Object.assign(modes,bridge.names);
  let mode, previous;
  function start() {
    const lab = root.dataset.mode === "lab";
    const selected = lab ? ({"":"bonds","#counting":"bonds","#place-value":"add","#multiplication":"multiply","#fractions":"fadd","#integers":"integers","#equations":"equation"})[location.hash] : root.dataset.mode;
    root.hidden = !selected;
    if (!selected) return;
    root.innerHTML = `<div class="aw-head"><h2>Your turn</h2>
      <select aria-label="Choose math activity">${Object.entries(modes).map(([id,title])=>`<option value="${id}">${title}</option>`).join("")}</select>
      <button type="button" class="aw-new">New problem</button></div>
      <div class="aw-body"></div>`;
    const menu = find("select");
    const requested = new URLSearchParams(location.search).get("activity");
    menu.value = !lab && Object.hasOwn(modes,requested) ? requested : selected;
    menu.onchange = () => { mode = menu.value; exercise(false); };
    mode = menu.value;
    find(".aw-new").onclick = () => exercise(false);
    exercise(true);
  }

  function exercise(first) {
    const body = find(".aw-body");
    body.innerHTML = `<div class="aw-model"></div><div class="aw-coach">
      <strong class="aw-title"></strong><p class="aw-prompt"></p>
      <div class="aw-tools"></div>
      <form><label>Answer <input type="text" inputmode="numeric" maxlength="6" autocomplete="off"></label>
      <button type="submit">Check</button><button type="button">Hint</button></form>
      <p class="aw-msg" role="status"></p></div>`;
    const model = find(".aw-model"), title = find(".aw-title"), prompt = find(".aw-prompt");
    const tools = find(".aw-tools"), form = find("form"), input = find("input"), msg = find(".aw-msg");
    function finish(text) {
      form.hidden = true;
      tools.hidden = true;
      prompt.textContent = "Check your work";
      msg.textContent = text;
      find(".aw-new").focus();
    }
    function ask(question, answer, hint, success) {
      prompt.textContent = question;
      form.hidden = false;
      input.value = msg.textContent = "";
      input.setAttribute("aria-label",question);
      find('form button[type="button"]').onclick = () => { msg.textContent = hint; input.focus(); };
      form.onsubmit = event => {
        event.preventDefault();
        if (form.hidden) return;
        const raw = input.value.trim().replace(/−/g,"-");
        const fraction = algebra && raw.match(/^([+-]?\d+)\s*\/\s*(\d+)$/);
        const valid = typeof answer === "string"
          ? raw.replace(/\s/g,"")===answer.replace(/\s/g,"")
          : fraction ? Number(fraction[2])>0 && Number(fraction[1])/Number(fraction[2])===answer
          : /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw) && Number(raw)===answer;
        if (!valid) {
          msg.textContent = "Try again. " + hint;
          input.select();
          return;
        }
        success();
        if (!form.hidden) input.focus();
      };
    }

    if (bridge && Object.hasOwn(bridge.names,mode)) {
      const task = bridge.build(mode,first,random);
      title.textContent = task.title;
      model.innerHTML = '<div class="aw-bridge">'+task.visual+'<ol aria-label="Your steps"></ol></div>';
      if (algebra) input.placeholder = "Number or fraction";
      input.inputMode = "text";
      input.maxLength = 24;
      function advance(index) {
        if (index === task.steps.length) {
          finish(task.title + "  →  " + task.answer);
          return;
        }
        const step = task.steps[index];
        ask((index+1)+"/"+task.steps.length+" · "+step.question,step.answer,step.hint,()=>{
          const item = document.createElement("li");
          item.textContent = step.work || step.question + "  " + step.answer;
          find(".aw-bridge ol").append(item);
          advance(index+1);
        });
      }
      advance(0);
      return;
    }

    if (mode === "bonds") {
      const total = first ? 10 : random(4,12);
      let target = first ? 6 : random(1,total-1);
      if (previous === total+"-"+target) target = target%(total-1)+1;
      previous = total+"-"+target;
      let left = 0;
      form.hidden = true;
      title.textContent = `${target} + ? = ${total}`;
      prompt.textContent = `Move ${target} counters into the left tray. Tap a counter to move it across.`;
      function draw() {
        model.innerHTML = [left,total-left].map((size,i)=>`<div class="aw-tray"><strong>${i?"Right":"Left"} · ${i?"?":size}</strong><div>${Array.from({length:size},()=>`<button type="button" data-side="${i}" aria-label="Move one counter ${i?"left":"right"}"></button>`).join("")}</div></div>`).join("");
        model.querySelectorAll("button").forEach(btn => btn.onclick = () => {
          const side = btn.dataset.side;
          left += side==="1" ? 1 : -1;
          draw();
          if (left===target) {
            model.querySelectorAll("button").forEach(b => b.disabled=true);
            ask("How many counters are in the other part?",total-left,"Count the counters on the right.",()=>{
              model.querySelectorAll("strong")[1].textContent = "Right · " + (total-left);
              finish(`${left} + ${total-left} = ${total}. Take away ${left} and ${total-left} remain.`);
            });
            input.focus();
          } else {
            msg.textContent = `${left} on the left. ${target-left} more to move.`;
            model.querySelector('[data-side="'+side+'"]')?.focus();
          }
        });
      }
      draw();
      return;
    }

    if (mode==="add" || mode==="subtract") {
      const add = mode==="add";
      const a = first ? (add?38:52) : (add?random(1,4)*10+random(5,9):random(5,9)*10+random(0,4));
      const b = first ? (add?24:27) : random(1,3)*10+random(add ? 10-a%10 : a%10+1,9);
      const result = add ? a+b : a-b;
      title.textContent = `${a} ${add?"+":"−"} ${b}`;
      let tens = Math.floor(a/10)+(add?Math.floor(b/10):0);
      let ones = a%10+(add?b%10:0);
      function draw() {
        model.innerHTML = [[tens,"tens"],[ones,"ones"]].map(([count,name])=>`<div class="aw-tray"><strong>${count} ${name}</strong><div aria-hidden="true">${`<i class="aw-${name}"></i>`.repeat(count)}</div></div>`).join("");
      }
      draw();
      form.hidden = true;
      prompt.textContent = add ? "Both groups are here. Bundle ten loose cubes into a rod." : `Start with ${a}. You need to remove ${b%10} ones. Break a rod into ten cubes first.`;
      tools.innerHTML = '<button type="button">Bundle 10 ones</button><button type="button">Split 1 ten</button>';
      [...tools.children].forEach((button,i) => button.onclick = () => {
        if (i !== Number(!add)) {
          msg.textContent = add ? "There are already ten or more ones. Make a bundle." : "There are too few loose cubes. Split a ten.";
          return;
        }
        tens += add?1:-1;
        ones += add?-10:10;
        draw();
        tools.hidden = true;
        const remaining = result%10;
        ask(add?"How many loose ones remain?":`Remove ${b%10} ones. How many ones remain?`,remaining,add?"Count the loose cubes.":`Subtract ${b%10} from ${ones}.`,()=>{
          ones = remaining;
          draw();
          ask(add?"How many tens, including the new rod?":`Remove ${Math.floor(b/10)} rods. How many tens remain?`,Math.floor(result/10),"Count rods, each worth ten.",()=>{
            tens = Math.floor(result/10);
            draw();
            ask("What is the whole answer?",result,"Combine the tens and ones.",()=>finish(`${title.textContent} = ${result}. Check: ${add?result:a} − ${add?a:result} = ${b}.`));
          });
        });
        input.focus();
      });
      return;
    }

    // Each paper row appears only after its corresponding calculation succeeds.
    const multiply = mode==="multiply";
    const b = first ? (multiply?24:4) : multiply ? random(12,49) : random(3,12);
    const a = first ? (multiply?37:817) : multiply ? random(12,98) : b*random(11,199)+random(0,b-1);
    const steps = [];
    const row = (question,answer,hint,line) => steps.push({question,answer,hint,line});
    title.textContent = `${a} ${multiply?"×":"÷"} ${b}`;
    let work, check;
    if (multiply) {
      work = [String(a),"× "+b,"──────"];
      for (const scale of [1,10]) {
        const digit = Math.floor(b/scale)%10;
        const units = a%10*digit, carry = Math.floor(units/10);
        const high = Math.floor(a/10)*digit+carry;
        const suffix = scale===10?" tens":" ones";
        row(`Multiply by ${digit}${suffix}. First, what is ${a%10} × ${digit}?`,units,"Multiply the two digits before shifting the row.");
        row(`Write ${units%10}, carry ${carry}. What is ${Math.floor(a/10)} × ${digit} + ${carry}?`,high,"Add the carry after multiplying.");
        row(`Combine ${high} tens and ${units%10} ones${scale===10?", then multiply by 10":""}. What is this row worth?`,a*digit*scale,scale===10?"Shift left one place because the multiplier is tens.":"Attach the ones digit to the tens.",(scale===10?"+ ":"")+a*digit*scale);
      }
      row("Add the two rows. What is the product?",a*b,"Line up the ones, tens and hundreds.","──────\n"+a*b);
      check = `${a} × ${b} = ${a*b}. Divide by ${b} to recover ${a}.`;
    } else {
      const digits = String(a);
      work = ["─".repeat(digits.length), b+" ⟌"+a];
      let current=0, quotient="";
      for (let i=0;i<digits.length;i++) {
        current = current*10+Number(digits[i]);
        if (!quotient && current<b) continue;
        const places = digits.length-i-1;
        const align = value => String(value)+" ".repeat(places);
        const digit = Math.floor(current/b), product = digit*b;
        quotient += digit;
        row(`How many whole groups of ${b} fit in ${current}?`,digit,"Use the largest multiple that fits. Write 0 if none fit.");
        steps.at(-1).top = align(quotient);
        row(`Multiply ${digit} × ${b}.`,product,"Check by adding equal groups.",align("− "+product));
        row(`Subtract ${product} from ${current}. What remains?`,current-product,`The remainder must be smaller than ${b}.`,align(current-product));
        current -= product;
        if (places) row(`Bring down ${digits[i+1]}. What number do you have now?`,current*10+Number(digits[i+1]),"Multiply the remainder by ten and add the next digit.", String(current*10+Number(digits[i+1]))+" ".repeat(places-1));
      }
      row("Read the whole quotient above the bar, without the remainder.",Math.floor(a/b),"Keep any zeros in the middle.");
      check = `${a} ÷ ${b} = ${Math.floor(a/b)} R${a%b}. Check: ${b} × ${Math.floor(a/b)} + ${a%b} = ${a}.`;
    }
    let index=0, top="";
    function advance() {
      model.innerHTML = '<pre class="aw-paper"></pre>';
      find(".aw-paper").textContent = [top,...work].map(line=>line.padStart(9)).join("\n");
      if (index===steps.length) return finish(check);
      const step = steps[index];
      ask(`${index+1}/${steps.length} · ${step.question}`,step.answer,step.hint,()=>{
        if (step.top) top=step.top;
        if (step.line) work.push(...step.line.split("\n"));
        index++;
        advance();
      });
    }
    advance();
  }
  start();
  if (!root.hidden && new URLSearchParams(location.search).get("workshop")==="1") {
    window.addEventListener("load", () => requestAnimationFrame(() => {
      root.tabIndex = -1;
      root.focus({preventScroll:true});
      root.scrollIntoView({block:"start"});
    }), {once:true});
  }
  if (root.dataset.mode==="lab") {
    window.addEventListener("hashchange",start);
    window.addEventListener("math:station-clear",start);
  }
})();
