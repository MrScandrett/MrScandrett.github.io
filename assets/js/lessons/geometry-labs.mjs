import {pointsFromSides,compassPair,transformPoint,boxMeasures} from "./geometry-engine.mjs";

const cyan="#70e1dc", gold="#ffd27d", violet="#b9a4ff";
const line=(a,b,color=cyan,dash="")=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}"/>`;
const label=([x,y],name,color="#fff")=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}">${name}</text>`;
const dot=([x,y],name,color=cyan)=>`<circle cx="${x}" cy="${y}" r="5" fill="${color}"/>`+label([x+12,y-9],name,color);
const poly=(points,color)=>`<polygon points="${points.join(" ")}" stroke="${color}" stroke-width="2.4" fill="${color}" fill-opacity=".19"/>`;
const range=(id,name,min,max,value,step=1)=>`<label>${name} <output></output><input id="geo-${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
const proofs=[
  ["Why does PQ bisect AB at right angles?",[
    ["Why are AP and BP equal?",["Both are radii of equal circles.","The drawing looks symmetric.","AB is a diameter."],0,"Each compass arc uses the same opening."],
    ["AQ = BQ too. Why are triangles APQ and BPQ congruent?",["They have equal areas.","They share PQ, so all three side pairs match.","Their angles look equal."],1,"Use the two equal radius pairs and the common side."],
    ["With M where PQ meets AB, ∠APM = ∠BPM by congruence. What follows?",["AM is twice MB.","PQ is parallel to AB.","APM and BPM are congruent by SAS."],2,"Use AP = BP, common PM and the included angles."],
    ["Why are the angles at M right angles?",["They are equal and sum to 180°.","Every equal angle pair is 90°.","All triangles have a right angle."],0,"A straight line forms two supplementary angles."]
  ],"AM = MB by congruence. Each angle at M is 90°, so PQ is the perpendicular bisector."],
  ["Why is a triangle’s angle sum 180°?",[
    ["Draw a line through C parallel to AB. Which fact transfers angle A to C?",["Equal radii","Alternate interior angles","Equal side lengths"],1,"AC crosses two parallel lines."],
    ["Which line acts as the transversal for angle B?",["AB","AC","BC"],2,"It crosses both parallels at B and C."],
    ["The two transferred angles and the interior angle at C form what?",["A straight angle","A full turn","A right angle"],0,"Trace the lower half of the parallel through C."]
  ],"A + C + B = 180°. The parallel-line argument works for every nondegenerate Euclidean triangle."]
];

export function initGeometryLabs(app) {
  const frame=app.querySelector(".bb-board-frame");
  const heading=frame.querySelector("h1");
  const open=document.createElement("button");
  open.className="geo-launch";
  open.textContent="Geometry labs ↗";
  open.type="button";
  heading.replaceChildren(open);
  const lab=document.createElement("section");
  lab.id="geometry-labs";
  lab.hidden=true;
  lab.setAttribute("aria-label","Geometry labs");
  lab.innerHTML=`<div class="geo-bar"><button type="button">← Board</button><select aria-label="Geometry lab">
    <option value="construct">Compass construction</option><option value="triangle">Triangle inequality</option><option value="motion">Transformations</option>
    <option value="proof">Geometric proofs</option><option value="box">Surface area &amp; volume</option></select></div>
    <div class="geo-layout"><div class="geo-view"><svg viewBox="0 0 560 400" role="img"></svg><div class="geo-read"></div></div>
    <div class="geo-controls"></div></div>`;
  app.querySelector("#blackboard-stage").append(lab);
  const $=s=>lab.querySelector(s), svg=$("svg"), panel=$(".geo-controls"), menu=$("select"), read=$(".geo-read");
  const val=id=>Number($("#geo-"+id).value);
  function display(markup,description) {
    svg.innerHTML=markup;
    svg.setAttribute("aria-label",description);
    read.textContent=description;
    panel.querySelectorAll("input[type=range]").forEach(el=>el.previousElementSibling.textContent=el.value);
  }
  function show() {
    const air=app.querySelector("#btn-air-chalk");
    if (air?.getAttribute("aria-pressed")==="true") air.click();
    if (app.classList.contains("bb-panel-open")) app.querySelector("#bb-panel-close")?.click();
    frame.inert=true;
    lab.hidden=false;
    menu.focus();
    render();
  }
  function close() {
    lab.hidden=true;
    frame.inert=false;
    open.focus();
  }
  open.onclick=show;
  $("button").onclick=close;
  lab.addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();close();}});
  menu.onchange=render;
  function render() {
    panel.oninput=null;
    svg.onpointerdown=svg.onpointermove=svg.onpointerup=svg.onpointercancel=null;
    svg.classList.remove("geo-drag");
    lab.scrollTop=0;
    panel.scrollTop=0;
    if(menu.value==="construct") construct();
    if(menu.value==="triangle") triangle();
    if(menu.value==="motion") motion();
    if(menu.value==="proof") proof();
    if(menu.value==="box") box();
  }

  function compass(span,r,stage) {
    const a=[280-span*14,200], b=[280+span*14,200], pair=compassPair(a,b,r*28);
    let drawing=line(a,b,"#fff");
    [a,b].slice(0,stage).forEach(([x,y],i)=>{
      drawing+=`<circle cx="${x}" cy="${y}" r="${28*r}" stroke="${i?gold:cyan}" stroke-width="2" fill="none" stroke-dasharray="6 4"/>`;
    });
    drawing+=dot(a,"A")+dot(b,"B",gold);
    if(stage>=2 && pair) {
      const {p,q,m}=pair;
      drawing+=dot(p,"Q",violet)+dot(q,"P",violet);
      if(stage>=3) drawing+=line([280,14],[280,386],violet)+dot(m,"M","#fff")+
        '<path d="M280 187h13v13" fill="none" stroke="white" stroke-width="2"/>';
      if(stage===4) drawing+=poly([a,p,q],cyan)+poly([b,p,q],gold);
    }
    return drawing;
  }

  function construct() {
    panel.innerHTML=`<h2>Bisect a segment</h2><p>Keep the same compass opening at A and B. Find two crossings and join them.</p>
      ${range("span","Length AB",3,8,6)}${range("radius","Compass radius",1,6,4,.5)}
      <button type="button">Draw circle at A</button> <button type="button">Restart</button><p role="status"></p>`;
    let step=0;
    const [next,reset]=panel.querySelectorAll("button");
    function update(){
      const s=val("span"),r=val("radius"), blocked=step===2 && r<=s/2;
      display(compass(s,r,step),step===3?`AM = MB = ${s/2} units  ·  PQ ⟂ AB`:`AB = ${s} units  ·  radius = ${r} units`);
      next.textContent=["Draw circle at A","Draw circle at B","Join P and Q","Explore the proof"][step];
      next.disabled=blocked;
      $('[role=status]').textContent=blocked?(r===s/2?"The circles touch once. Increase the radius.":"No crossings yet. Open the compass wider.") :
        step===3?"Move either slider. Why does M stay halfway between A and B?":"How must the radius compare with half of AB to give two crossings?";
    }
    panel.oninput=()=>{if(step===3 && val("radius")<=val("span")/2) step=2;update();};
    next.onclick=()=>{if(step===3){menu.value="proof";render();menu.focus();}else{step++;update();}};
    reset.onclick=()=>{step=0;update();};
    update();
  }

  function triangle(){
    panel.innerHTML=`<h2>Can these sides meet?</h2>
      <p>AB is fixed on the board. Set the compass radii AC and BC, then predict how many positions C can occupy.</p>
      ${range("base","AB · base",1,10,5)}${range("left","AC · radius at A",1,10,3)}${range("right","BC · radius at B",1,10,4)}
      <div class="geo-reasons"><button>None</button><button>One · straight line</button><button>Two · mirror images</button></div>
      <p role="status"></p><button class="geo-next">New challenge</button>`;
    const status=$("[role=status]");
    function draw(guess){
      const base=val("base"),left=val("left"),right=val("right");
      const min=Math.abs(left-right),max=left+right;
      const n=base===min||base===max?1:base>min&&base<max?2:0;
      const revealed=guess===n;
      const scale=Math.min(175/Math.max(left,right),490/(left+base+right));
      const a=[280+(left-base-right)*scale/2,200],b=[a[0]+base*scale,200];
      let art=line(a,b,"#fff")+label([(a[0]+b[0])/2,226],base);
      if(revealed){
        for(const [center,r,color] of [[a,left,cyan],[b,right,gold]]){
          art+=`<circle cx="${center[0]}" cy="200" r="${r*scale}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="6 4"/>`;
        }
        if(n===2){
          for(const sign of [1,-1]){
            const p=pointsFromSides(right,left,base,{x:a[0],y:200},scale,sign)[2];
            const c=[p.x,p.y];
            art+=poly([a,b,c],sign===1?cyan:gold)+dot(c,sign===1?"C":"C′",violet);
          }
        }else if(n===1){
          art+=dot([a[0]+(right>left && base===min?-1:1)*left*scale,200],"C",violet);
        }
      }
      display(art+dot(a,"A")+dot(b,"B",gold),`AB = ${base}  ·  AC = ${left}  ·  BC = ${right}`);
      status.textContent=guess===undefined?"Try the difference and the sum of the two radii.":
        !revealed?`Compare ${base} with both limits, ${min} and ${max}. A circle touching once makes a straight line.`:
        n===2?`Correct. ${min} < ${base} < ${max}. Both triangles are congruent by side-side-side.`:
        n===1?"Correct. The circles touch once. The area is zero, so no triangle forms.":
        base>max?"Correct. The radii together cannot span AB.":"Correct. One circle sits entirely inside the other.";
    }
    panel.oninput=()=>draw();
    panel.querySelectorAll(".geo-reasons button").forEach((button,i)=>button.onclick=()=>draw(i));
    $(".geo-next").onclick=()=>{
      for(const id of ["base","left","right"]) $("#geo-"+id).value=1+Math.floor(10*Math.random());
      draw();
    };
    draw();
  }

  function motion(){
    panel.innerHTML=`<h2>Move a triangle</h2><p>Drag A or use its sliders. Compare the original and image.</p>
      <select aria-label="Transformation"><option value="translate">Translate</option><option value="reflect">Reflect across y-axis</option><option value="rotate">Rotate 90° counterclockwise</option><option value="scale">Dilate from origin</option></select>
      ${range("x","A · x",1,4,2)}${range("y","A · y",2,4,3)}
      <div>${range("u","Horizontal shift",-5,3,-4)}${range("v","Vertical shift",-5,3,-2)}</div>
      <div>${range("factor","Scale",.5,2,1.5,.5)}</div><p class="geo-rule"></p>
      <label><input type="checkbox"> Predict A′ before showing the image</label>
      <form hidden><label>x′<input type="number" step="any" required></label><label>y′<input type="number" step="any" required></label>
      <button>Check coordinates</button></form><p role="status"></p>`;
    const select=panel.querySelector("select");
    const predict=panel.querySelector("input[type=checkbox]"), form=panel.querySelector("form");
    const feedback=panel.querySelector("[role=status]");
    const screen=([x,y])=>[280+x*21,200-y*21];
    function update(reveal=false){
      const hidden=predict.checked && reveal!==true;
      form.hidden=!hidden;
      feedback.textContent="";
      if(hidden) form.reset();
      const k=select.value, a=val("x"), b=val("y"), u=val("u"),v=val("v"),s=val("factor");
      $("#geo-u").parentElement.parentElement.hidden=k!=="translate";
      $("#geo-factor").parentElement.parentElement.hidden=k!=="scale";
      const tri=[[a,b],[1,0],[4,0]], image=tri.map(p=>transformPoint(p,k,k==="scale"?s:u,v));
      let grid="";
      for(let i=-9;i<=9;i++){
        const color=i?"#384755":"#a2b1c2";
        grid+=line(screen([i,-9]),screen([i,9]),color)+line(screen([-9,i]),screen([9,i]),color);
        if(i && i%2===0) grid+=label(screen([i,-.8]),i)+label(screen([-.8,i]),i);
      }
      let markup=grid+label([487,195],"x")+label([297,19],"y");
      (hidden?[tri]:[tri,image]).forEach((points,j)=>{
        const color=j?gold:cyan;
        markup+=poly(points.map(screen),color);
        points.forEach((p,i)=>{markup+=dot(screen(p),"ABC"[i]+(j?"′":""),color);});
      });
      const area=1.5*b;
      form.onsubmit=e=>{
        e.preventDefault();
        const [x,y]=form.querySelectorAll("input");
        if(x.valueAsNumber!==image[0][0] || y.valueAsNumber!==image[0][1]){
          feedback.textContent=x.valueAsNumber!==image[0][0]?"Recheck x′. "+$(".geo-rule").textContent:"Your x′ is correct. Recheck y′.";
          return;
        }
        update(true);
        feedback.textContent="Correct. Change a slider to predict again.";
        predict.focus();
      };
      display(markup,hidden?`A (${a}, ${b}) → A′ (?, ?)  ·  Original area ${area} square units`:`A (${a}, ${b}) → A′ (${image[0].join(", ")})  ·  Area ${area} → ${area*(k==="scale"?s*s:1)} square units`);
      $(".geo-rule").textContent={translate:"Add the same vector to each point.",reflect:"(x, y) → (−x, y). Orientation reverses.",rotate:"(x, y) → (−y, x). The origin stays fixed.",scale:"Lengths multiply by k. Areas multiply by k²."}[k];
    }
    panel.oninput=e=>{ if(!form.contains(e.target)) update(); };
    select.onchange=()=>update();
    svg.classList.add("geo-drag");
    function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());}
    svg.onpointerdown=e=>{
      const p=point(e), [x,y]=screen([val("x"),val("y")]);
      if(Math.hypot(p.x-x,p.y-y)<30) svg.setPointerCapture(e.pointerId);
    };
    svg.onpointermove=e=>{
      if(!svg.hasPointerCapture(e.pointerId)) return;
      const p=point(e);
      $("#geo-x").value=Math.round((p.x-280)/21);
      $("#geo-y").value=Math.round((200-p.y)/21);
      update();
    };
    update();
  }

  function proof(){
    panel.innerHTML='<h2>Build a proof</h2><select aria-label="Theorem"><option>Perpendicular bisector</option><option>Triangle angle sum</option></select><ol></ol><div class="geo-reasons"></div><p role="status"></p>';
    const select=panel.querySelector("select"), list=$("ol"), reasons=$(".geo-reasons"), status=$("[role=status]");
    let index=0;
    function update(){
      const which=select.selectedIndex,[title,items,end]=proofs[which];
      const a=[90,323],b=[470,323],c=[236,90];
      display(which?poly([a,b,c],cyan)+line([28,90],[532,90],gold,"7 5")+dot(a,"A")+dot(b,"B")+dot(c,"C")+
        label([203,114],"A",gold)+label([280,114],"B",gold)+label([251,148],"C",cyan):compass(6,4,4),title);
      reasons.replaceChildren();
      if(index===items.length){
        status.textContent=end;
        const again=document.createElement("button");
        again.textContent="Try next proof";
        again.onclick=()=>{select.selectedIndex=1-which;select.onchange();select.focus();};
        reasons.append(again);
        return;
      }
      const [question,answers,correct,hint]=items[index];
      const prompt=document.createElement("p");
      prompt.textContent=question;
      reasons.append(prompt);
      answers.forEach((answer,i)=>{
        const button=document.createElement("button");
        button.textContent=answer;
        button.onclick=()=>{
          if(i!==correct){status.textContent=hint;return;}
          const item=document.createElement("li");
          item.textContent=answer;
          list.append(item);
          index++;
          status.textContent="";
          update();
          reasons.querySelector("button").focus();
        };
        reasons.append(button);
      });
    }
    select.onchange=()=>{index=0; list.replaceChildren();status.textContent="";update();};
    update();
  }

  function box(){
    panel.innerHTML=`<h2>Design a box</h2><p>Match opposite faces by color. How much card covers the box? How much fits inside?</p>
      ${range("w","Width · cm",1,9,6)}${range("h","Height · cm",1,9,3)}${range("d","Depth · cm",1,9,4)}
      <label><input type="checkbox"> Lay out six faces</label>
      <form><label>Surface area · cm²<input type="number" required min="1" aria-label="Surface area in square centimeters"></label>
      <label>Volume · cm³<input type="number" required min="1" aria-label="Volume in cubic centimeters"></label>
      <button>Check both</button></form><p role="status"></p>`;
    const flat=$('input[type=checkbox]'),form=$("form"),status=$("[role=status]");
    function update(){
      const w=val("w"),h=val("h"),d=val("d");
      const {pairs}=boxMeasures(w,h,d);
      const faces=[];
      function face(points,i){
        const center=[0,1].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/4);
        faces.push(poly(points,[cyan,gold,violet][i])+label([center[0],center[1]+5],pairs[i]));
      }
      if(flat.checked){
        const s=Math.min(492/(2*w+2*d),340/(h+2*d));
        const x=280-(w+d)*s,y=200-h*s/2;
        const rect=(u,v,a,b,i)=>face([[u,v],[u+a,v],[u+a,v+b],[u,v+b]].map(([j,k])=>[x+j*s,y+k*s]),i);
        rect(0,0,w,h,0);rect(w,0,d,h,1);rect(w+d,0,w,h,0);rect(2*w+d,0,d,h,1);
        rect(0,-d,w,d,2);rect(0,h,w,d,2);
      }else{
        const s=Math.min(455/(w+.6*d),320/(h+.45*d));
        const project=(x,y,z)=>[280+s*(x-w/2+.6*(z-d/2)),200-s*(y-h/2+.45*(z-d/2))];
        const a=project(0,0,0),b=project(w,0,0),c=project(w,h,0),e=project(0,h,0);
        const f=project(w,0,d),g=project(w,h,d),j=project(0,h,d);
        face([a,b,c,e],0);face([b,f,g,c],1);face([e,c,g,j],2);
      }
      display(faces.join(""),`${w} × ${h} × ${d} cm  ·  Face areas ${pairs.join(", ")} cm², two of each`);
    }
    panel.oninput=e=>{
      if(e.target.type==="number") status.textContent="";
      if(e.target.type==="range"){form.reset();status.textContent="";update();}
      if(e.target===flat)update();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const {area,volume}=boxMeasures(val("w"),val("h"),val("d"));
      const [surface,capacity]=form.querySelectorAll("input");
      status.textContent=Number(surface.value)!==area?"Add all six faces. Each color appears twice.":Number(capacity.value)!==volume?"Surface area is correct. Multiply base area by height for volume.":`Correct! 2(wh + hd + wd) = ${area} cm². whd = ${volume} cm³.`;
    };
    update();
  }
  const requested=new URLSearchParams(location.search).get("lab");
  if([...menu.options].some(o=>o.value===requested)){menu.value=requested;show();}
}
