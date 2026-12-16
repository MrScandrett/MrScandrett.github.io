// Integer arithmetic keeps decimal and fraction exercises exact.
(() => {
  "use strict";
  const names = {
    fadd:"Add fractions", fsub:"Subtract fractions", fmul:"Multiply fractions", fdiv:"Divide fractions",
    dadd:"Add decimals", dsub:"Subtract decimals", dmul:"Multiply decimals", ddiv:"Divide decimals",
    percent:"Discounts and increases", ratio:"Equivalent ratios", integers:"Signed numbers",
    equation:"Two-step equations", inequality:"Inequalities"
  };
  const gcd = (a,b) => b ? gcd(b,a%b) : a;
  const symbols = { add:"+", sub:"−", mul:"×", div:"÷" };
  const strip = (a,b) => `<div>${a}/${b}<div class="aw-strip" style="--parts:${b}">${Array.from({length:b},(_,i)=>i<a?"<b></b>":"<i></i>").join("")}</div></div>`;
  const table = (...rows) => `<table><tbody>${rows.map(row=>`<tr><th scope="row">${row[0]}</th>${row.slice(1).map(v=>`<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  function build(mode, first, random) {
    const pick = (a,b,start) => first ? start : random(a,b);
    const steps = [];
    const ask = (question,answer,hint) => steps.push({question,answer,hint});
    const result = { steps };
    const op = mode.slice(1);
    if (mode.startsWith("f")) {
      let b=pick(2,8,3), d=pick(2,8,4);
      if (b===d) d++;
      let a=pick(1,b-1,2), c=pick(1,d-1,1);
      if (op==="sub" && a*d===b*c) { a=1; c=1; }
      if (op==="sub" && a*d<b*c) [a,b,c,d]=[c,d,a,b];
      result.title = `${a}/${b} ${symbols[op]} ${c}/${d}`;
      result.visual = strip(a,b)+strip(c,d);
      let num,den;
      if (op==="add" || op==="sub") {
        den=b*d/gcd(b,d);
        const left=a*den/b, right=c*den/d;
        ask("What is the least common denominator?",den,`List multiples of ${b} and ${d} until they match.`);
        ask(`${a}/${b} = ?/${den}. Find the numerator.`,left,`Multiply both parts by ${den/b}.`);
        ask(`${c}/${d} = ?/${den}. Find the numerator.`,right,`Multiply both parts by ${den/d}.`);
        num=op==="add"?left+right:left-right;
        ask(`Combine ${left}/${den} ${symbols[op]} ${right}/${den}. Enter the numerator before reducing.`,num,"Keep the size of the pieces. Combine only the numerators.");
      } else {
        if (op==="div") {
          ask(`What is the reciprocal of ${c}/${d}? Write it as a fraction.`,`${d}/${c}`,"Swap the numerator and denominator of the divisor.");
          [c,d]=[d,c];
        }
        num=a*c; den=b*d;
        ask(`${a}/${b} × ${c}/${d}. Multiply the numerators.`,num,`${a} × ${c}`);
        ask("Multiply the denominators.",den,`${b} × ${d}`);
      }
      const factor=gcd(num,den);
      result.answer=den===factor?num/factor:`${num/factor}/${den/factor}`;
      ask(`Reduce ${num}/${den}. Write a whole number or a fraction in lowest terms.`,result.answer,`Divide both parts by ${factor}. Keep improper fractions.`);
    } else if (mode.startsWith("d")) {
      const a=pick(11,89,37), b=pick(2,9,4);
      const times=op==="mul", divide=op==="div";
      const left=divide?a*b:a*10, right=times||divide?b*10:b;
      const value={add:left+right,sub:left-right,mul:a*b,div:a*10}[op];
      const money=n=>(n/100).toFixed(2);
      result.title=`${left/100} ${symbols[op]} ${right/100}`;
      result.visual=table(["Value","Ones","Tenths","Hundredths"],["First",...money(left).replace(".","")],["Second",...money(right).replace(".","")]);
      if (divide) {
        ask("Multiply both numbers by 100. What is the new divisor?",right,"Move the divisor’s decimal point two places right.");
        ask("What is the new dividend?",left,"Scale the first number by the same factor.");
      } else if (times) {
        ask(`Ignore decimal points for now. What is ${a} × ${b}?`,value,"Multiply the whole digits first.");
        ask("Tenths times tenths makes hundredths. How many decimal places?",2,"Count one place from each factor.");
      } else {
        ask("How many hundredths are in the first number?",left,"Each tenth contains ten hundredths.");
        ask(`Calculate ${left} ${symbols[op]} ${right} in hundredths.`,value,"Both quantities now use the same unit.");
      }
      result.answer=value/100;
      ask("Enter the final answer as a decimal.",result.answer,divide?`Divide ${left} by ${right}.`:"Divide the number of hundredths by 100.");
    } else if (mode==="percent") {
      const price=pick(3,24,8)*10, rate=pick(1,9,3)*5, sale=pick(0,1,1);
      const change=price*rate/100;
      result.title=`$${price} · ${rate}% ${sale?"discount":"increase"}`;
      result.visual=strip(rate/5,20)+`<small>Each cell is 5% of the original price.</small>`;
      ask("Write the percent as a decimal.",rate/100,"Divide by 100.");
      ask("How many dollars does the price change?",change,"Multiply the original price by the decimal.");
      result.answer=price+(sale?-change:change);
      ask("What is the new price in dollars?",result.answer,sale?"Subtract the discount.":"Add the increase.");
    } else if (mode==="ratio") {
      const a=pick(2,7,3), b=pick(2,8,4), c=pick(2,6,3);
      result.title="Scale a paint mixture";
      result.visual=table(["Blue cups",a,a*c],["White cups",b,"?"]);
      ask("How many times as much blue paint?",c,"Divide the new amount by the original amount.");
      result.answer=b*c;
      ask("How many cups of white keep the same shade?",result.answer,"Multiply the white cups by the same scale factor.");
    } else if (mode==="integers") {
      const a=pick(1,9,6), b=pick(1,9,4), subtract=pick(0,1,1);
      const move=subtract?b:-b;
      result.title=`−${a} ${subtract?"−":"+"} (−${b})`;
      const start=Math.min(-9,move-a), end=Math.max(1,move-a);
      result.visual=`<div class="aw-axis">${Array.from({length:end-start+1},(_,i)=>`<span ${i+start===-a?'class="aw-origin"':""}>${i+start}</span>`).join("")}</div><small>Start at the marked value. Each tick represents one unit.</small>`;
      ask("What signed move does the second term make?",move,"Subtracting a negative moves right. Adding a negative moves left.");
      result.answer=move-a;
      ask("Where do you land?",result.answer,`Move ${b} units ${subtract?"right":"left"} from −${a}.`);
    } else {
      const inequality=mode==="inequality", a=pick(2,9,3)*(inequality && pick(0,1,1)?-1:1), x=pick(-8,9,-4), b=pick(1,12,5);
      const right=a*x+b;
      const sign=inequality?(pick(0,1,1)?"<":">"):"=";
      result.title=`${a}x + ${b} ${sign} ${right}`;
      result.visual=table(["Left",a+"x + "+b,a+"x"],["Right",right,"?"]);
      ask(`Subtract ${b} on both sides. What remains on the right?`,right-b,"Use the same operation on both sides.");
      ask(`Divide ${right-b} by ${a}. ${inequality?"Find the boundary value of x.":"Find x."}`,x,"Different signs give a negative quotient.");
      const solutionSign=a<0?(sign==="<"?">":"<"):sign;
      result.answer=`x ${solutionSign} ${x}`;
      if (inequality) ask("Enter the solution using x and < or >.",result.answer,a<0?"Dividing by a negative reverses the inequality.":"Dividing by a positive keeps the inequality direction.");
      else ask(`Check x = ${x}. What is ${a} × (${x}) + ${b}?`,right,"Multiply first, then add. Compare with the original right side.");
    }
    return result;
  }
  window.MathBridge={names,build};
})();
