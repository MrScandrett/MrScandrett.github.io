(() => {
  "use strict";
  const names = {
    balance:"Variables on both sides", distribute:"Distribute and solve",
    sum:"Add polynomials", difference:"Subtract polynomials", product:"Multiply binomials",
    factor:"Factor a quadratic", roots:"Quadratic formula", discriminant:"Classify roots",
    transform:"Transform a parabola"
  };
  // Write signed terms without redundant 1s or a leading plus.
  function expression(terms) {
    return terms.reduce((str,[value,symbol])=>{
      if (!value) return str;
      const sign = value<0 ? (str?" − ":"−") : (str?" + ":"");
      return str+sign+(symbol && Math.abs(value)===1?"":Math.abs(value))+symbol;
    },"") || "0";
  }
  const poly=(a,b,c)=>expression([[a,"x²"],[b,"x"],[c,""]]);
  const bin=(a,b)=>"("+poly(0,a,b)+")";
  const table=rows=>'<table>'+rows.map(([head,...cells])=>'<tr><th scope="row">'+head+'</th>'+cells.map(v=>'<td>'+v+'</td>').join("")+'</tr>').join("")+'</table>';
  const graph=(a,h,k)=>{
    const screen=(x,y)=>[160+18*x,144-18*y];
    const path=(s,u,v,color,dash)=>{
      // A quadratic Bézier represents the parabola exactly over the plotted interval.
      const p=screen(u-5,v+25*s), q=screen(u,v-25*s), r=screen(u+5,v+25*s);
      return `<path d="M${p} Q${q} ${r}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}"/>`;
    };
    let grid="";
    for(let i=-7;i<=7;i++){
      const [x,y]=screen(i,i);
      grid+=`<path d="M${x} 0V288 M0 ${y}H320" stroke="${i?"#cee0df":"#57727a"}"/>`;
      if(i && i%2===0) grid+=`<text x="${x}" y="159">${i}</text><text x="146" y="${y+4}">${i}</text>`;
    }
    return `<svg class="aw-plot" viewBox="0 0 320 288" role="img" aria-label="Dashed parent y equals x squared and solid transformed parabola. Each grid interval is one unit.">${grid}${path(1,0,0,"#8262ac","5 4")}${path(a,h,k,"#00675f","none")}<text x="309" y="139">x</text><text x="172" y="15">y</text></svg><small>Dashed · y = x² &nbsp; Solid · transformed graph</small>`;
  };

  function build(mode,first,random) {
    const pick=(lo,hi,initial)=>first?initial:random(lo,hi);
    const signed=(n,initial)=>first?initial:random(1,n)*(random(0,1)?1:-1);
    const steps=[];
    const ask=(question,answer,hint,work)=>steps.push({question,answer,hint,work});
    let title,visual,answer;
    if(mode==="balance" || mode==="distribute"){
      const x=signed(8,-3), c=pick(1,5,2), a=c+pick(1,5,3), offset=signed(8,4);
      const b=mode==="distribute"?a*offset:offset, d=(a-c)*x+b;
      title=(mode==="distribute"?a+bin(1,offset):poly(0,a,b))+" = "+poly(0,c,d);
      visual=table([["Left side","Right side"],[title.split(" = ")[0],title.split(" = ")[1]]]);
      if(mode==="distribute") ask("Expand the left side. What is its constant term?",b,"Multiply the outside factor by both terms.",poly(0,a,b)+" = "+poly(0,c,d));
      ask(`Subtract ${poly(0,c,0)} from both sides. What coefficient of x remains?`,a-c,"Subtract the coefficients, keeping their signs.",poly(0,a-c,b)+" = "+d);
      ask("Remove the constant on the left. What remains on the right?",d-b,`Calculate ${d} − (${b}).`,poly(0,a-c,0)+" = "+(d-b));
      ask("Divide both sides by the coefficient. Find x.",x,"Keep the sign of the quotient.","x = "+x);
      ask("Substitute x into the original right side. What value do both sides equal?",c*x+d,`${c} × (${x}) + (${d})`);
      answer="x = "+x;
    }else if(mode==="sum" || mode==="difference"){
      const p=[signed(5,3),signed(7,-4),signed(9,5)], q=[signed(5,-2),signed(7,6),signed(9,-3)];
      const sign=mode==="sum"?1:-1;
      title=`(${poly(...p)}) ${sign===1?"+":"−"} (${poly(...q)})`;
      visual=table([["Power","x²","x","1"],["First",...p],["Second",...q]]);
      const values=p.map((v,i)=>v+sign*q[i]);
      ["x² coefficient","x coefficient","constant"].forEach((term,i)=>ask("Find the "+term+".",values[i],sign<0?"Change every sign in the second polynomial before adding.":"Combine only terms with the same power.",term+" = "+values[i]));
      answer=poly(...values);
    }else if(mode==="product" || mode==="factor"){
      const m=signed(7,-3), n=signed(7,5);
      const factors=bin(1,m)+bin(1,n), expanded=poly(1,m+n,m*n);
      if(mode==="product"){
        title=factors;
        visual=table([["×","x",n],["x","x²","?"],[m,"?","?"]]);
        ask("Multiply the constants.",m*n,"Use the signs of both factors.");
        ask("What is the combined coefficient of x?",m+n,"Add the two cross terms after multiplying.");
        answer=expanded;
      }else{
        title=expanded;
        visual=table([["Factor pair","Sum","Product"],["p and q",m+n,m*n]]);
        ask("Find the smaller signed integer in the pair.",Math.min(m,n),"List signed factor pairs of the product. Check their sum.");
        ask("Find the larger integer.",Math.max(m,n),"Subtract your first number from the required sum.");
        ask("Set the polynomial equal to zero. Find the smaller root.",-Math.max(m,n),"Each factor x + p vanishes at −p.");
        ask("Find the other root. Repeat it for a double root.",-Math.min(m,n),"Reverse the sign of the remaining constant.");
        answer=factors;
      }
    }else if(mode==="roots" || mode==="discriminant"){
      const a=pick(1,4,2), r=signed(5,-2), t=pick(1,5,5);
      const type=mode==="roots"?2:pick(0,2,0);
      // Half-integer roots still give integer coefficients when a is even.
      const half=mode==="roots" && !first && a%2===0 && random(0,1);
      const s=type===2?r+t-(half?0.5:0):r, b=-a*(r+s), c=a*r*s+(type===0?t:0);
      const delta=b*b-4*a*c;
      title=poly(a,b,c)+" = 0";
      visual=table([["a",a],["b",b],["c",c]])+'<p>x = (−b ± √Δ) / (2a)</p>';
      ask("Calculate the discriminant Δ.",delta,"Compute b² − 4ac. Square the entire signed coefficient.","Δ = "+delta);
      ask("How many distinct real roots?",type,"Negative Δ gives zero, zero gives one, positive gives two.");
      if(mode==="roots"){
        ask("Find the positive square root of Δ.",Math.sqrt(delta),"Which positive number squares to Δ?");
        ask("Use the minus branch to find the smaller root.",r,"Divide the entire numerator by 2a.");
        ask("Use the plus branch to find the larger root.",s,"Add √Δ to −b before dividing.");
        answer=`x = ${r} or x = ${s}`;
      }else answer=["No real roots","One repeated real root","Two distinct real roots"][type];
    }else if(mode==="transform"){
      const a=signed(3,-2),h=signed(3,3),k=signed(3,1);
      title="y = "+expression([[a,bin(1,-h)+"²"],[k,""]]);
      visual=graph(a,h,k);
      ask("Find the vertex’s x coordinate.",h,"Which value of x makes the parentheses zero?");
      ask("Find the vertex’s y coordinate.",k,"The squared term vanishes at the vertex.");
      ask(`Move one unit right of the vertex to x = ${h+1}. What is y?`,a+k,"At this point the squared factor equals 1. Apply the stretch and vertical shift.");
      answer=`Vertex (${h}, ${k}), opens ${a<0?"down":"up"}, vertical scale ${Math.abs(a)}`;
    }else throw new Error("Unknown algebra activity");
    return {title,visual,steps,answer};
  }
  window.AlgebraWorkshop={names,build};
})();
