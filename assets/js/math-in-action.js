(() => {
  "use strict";
  const base = new URL("../../",document.currentScript.src);
  const topics = [
    {
      id:"music", name:"Music", title:"Fill the bar", skill:"Fractions and time",
      math:["#fractions","fractions-decimals-percents","clocks-and-time"],
      lab:"music/theory/rhythm-values.html", link:"Rhythm Values Studio",
      make(i){
        const beats=2+i%3, bpm=[60,80,120][Math.floor(i/3)];
        return {
          scenario:`Build one bar of ${beats}/4 at ${bpm} BPM. Each quarter note gets one beat.`,
          steps:[
            ["How many eighth notes fill the bar?",2*beats,"notes","Split every quarter note into two equal parts.",`${beats} × 2`],
            ["How long does one bar last?",beats*60/bpm,"seconds","Divide 60 by the tempo, then multiply by the beats in a bar.",`${beats} × 60 ÷ ${bpm}`],
            ["How long would four bars last?",beats*240/bpm,"seconds","Multiply the duration of one bar by four.",`4 × ${beats*60/bpm}`]
          ],
          test:`Set the meter to ${beats}/4 and tempo to ${bpm}. Build the bar with eighth notes. Loop it four times and compare the elapsed time. What changes if you replace pairs of eighths with quarters?`
        };
      }
    },
    {
      id:"robot", name:"Robotics", title:"Reach the green ring", skill:"Rate and distance",
      math:["#functions","linear-equations-slope","multiplication"],
      lab:"computer-science/robotics/robot-movement.html",link:"Robot Movement",
      make(i){
        const speed=[60,100][i%2], time=1+Math.floor(i/2)*.5;
        return {
          scenario:`The ring is 300 cm away. Drive straight at ${speed} cm/s for ${time} seconds, starting from rest with instant acceleration in this model.`,
          steps:[
            ["How far does the robot travel?",speed*time,"cm","Multiply speed by drive time.",`${speed} × ${time}`],
            ["How far short of the ring does it stop?",300-speed*time,"cm","Subtract the distance traveled from 300.",`300 − ${speed*time}`],
            ["What total drive time reaches the ring at this speed?",300/speed,"seconds","Divide the full distance by the speed.",`300 ÷ ${speed}`]
          ],
          test:`Set speed to ${speed} cm/s and drive time to ${time} s. Run once, reset, then run for ${300/speed} s. Compare path length with the target distance.`
        };
      }
    },
    {
      id:"circuit",name:"Electronics",title:"Predict the meter",skill:"Equations and units",
      math:["#equations","unit-factory","equations-iceberg"],
      lab:"engineering/arduino-and-electronics/ohms-law.html#ohm-lab",link:"Ohm’s Law simulator",
      make(i){
        const volts=2+i%5, resistance=i<5?100:1000;
        const current=volts*1000/resistance;
        return {
          scenario:`In the virtual circuit, put ${volts} V across a ${resistance} Ω resistor. Use I = V / R.`,
          steps:[
            ["What current flows in amperes?",current/1000,"A","Divide volts by ohms.",`${volts} ÷ ${resistance}`],
            ["What is the meter reading in milliamperes?",current,"mA","There are 1,000 milliamperes per ampere.",`${current/1000} × 1,000`],
            ["Double the voltage without changing resistance. What is the new reading?",current*2,"mA","At fixed resistance, current scales with voltage.",`2 × ${current}`]
          ],
          test:`Choose ${resistance===1000?"1 kΩ":"100 Ω"} and compare ${volts} V with ${2*volts} V. Record both readings in the simulator. What happens to current when resistance increases?`
        };
      }
    },
    {
      id:"print",name:"3D printing",title:"Choose a print orientation",skill:"Percent change and budgeting",
      math:["proportional-reasoning","#data","division"],
      lab:"3d-design/cad-and-printing/3d-printing.html#print-decision",link:"3D Printing Lab",
      make(i){
        const mass=20+10*(i%4), rate=[10,20,30][Math.floor(i/4)], saved=mass*rate/100;
        return {
          scenario:`Sample slicer estimates for one bracket are ${mass} g upright and ${mass-saved} g on its broad face. Your class needs six brackets.`,
          steps:[
            ["How much material does rotating one bracket save?",saved,"g","Subtract the second estimate from the first.",`${mass} − ${mass-saved}`],
            ["What percentage of the original mass is saved?",rate,"%","Use the upright mass as the denominator. Enter the number before %.",`${saved} ÷ ${mass} × 100`],
            ["How much material would six broad-face prints use?",6*(mass-saved),"g","Multiply the new mass per bracket by six.",`6 × ${mass-saved}`]
          ],
          test:"In the bracket investigation, compare both orientations using your own slicer estimates. Keep the profile fixed. Would support contact or print time change your choice?"
        };
      }
    },
    {
      id:"game",name:"Game design",title:"Price the next upgrade",skill:"Exponential growth and rounding",
      math:["exponent-explorer","pemdas","#patterns"],
      lab:"computer-science/graphics-and-games/game-tutorials/clicker.html#clicker-economy-lab",link:"Clicker Economy Lab",
      make(i){
        const cost=5*(1+i%8), second=Math.round(cost*1.6), third=Math.round(second*1.6);
        return {
          scenario:`Your first upgrade costs ${cost} points. Each new price is the previous price times 1.6, rounded to the nearest whole point.`,
          steps:[
            ["What does upgrade two cost?",second,"points","Multiply the starting price by 1.6.",`${cost} × 1.6`],
            ["What does upgrade three cost?",third,"points","Use the second price as the new starting value. Round after multiplying.",`round(${second} × 1.6)`],
            ["What is the total cost of all three upgrades?",cost+second+third,"points","Include the original purchase.",`${cost} + ${second} + ${third}`]
          ],
          test:`Set Start Cost to ${cost} and the multiplier to 1.6. Inspect the cost curve. Try 1.2 instead. Which setting makes later upgrades affordable sooner?`
        };
      }
    },
    {
      id:"space",name:"Astronomy",title:"Follow the sunlight",skill:"Inverse squares and travel time",
      math:["area-perimeter-playground","graphing-calculator","#geometry"],
      lab:"cosmology/solar-system/earth.html#sv-investigation",link:"Earth sunlight investigation",
      make(i){
        const distance=[2,4,5,10,20,25,40,50][i%8];
        return {
          scenario:`A probe is ${distance} AU from the Sun. Earth is at 1 AU. Sunlight spreads over an area proportional to distance squared. Light takes about 8.32 minutes per AU.`,
          steps:[
            ["By what factor does the illuminated area grow compared with 1 AU?",distance**2,"times","Square the distance ratio.",`${distance}²`],
            ["What percentage of Earth’s sunlight reaches each square meter?",100/distance**2,"%","Divide 100 by the area factor.",`100 ÷ ${distance**2}`],
            ["How long does sunlight take to reach the probe?",832*distance/100,"minutes","Travel time scales with distance, not its square.",`8.32 × ${distance}`]
          ],
          test:`Set Distance from the Sun to ${distance} AU. Compare sunlight and one-way delay with your predictions, allowing for rounding. Why do these two readings scale differently?`
        };
      }
    }
  ];
  const sizes=[9,8,10,12,8,8];
  const key="classroomos:math-action:v1";
  const read=()=>{try{return JSON.parse(localStorage.getItem(key))||{};}catch{return {};}};
  const style=document.createElement("link");
  style.rel="stylesheet";
  style.href=new URL("assets/css/lessons/math-in-action.css",base);


  function mount(host,initial,hub){
    if (!style.isConnected) document.head.append(style);
    const root=document.createElement("details");
    root.className="math-action";
    root.innerHTML=`<summary>Math in Action <span></span></summary>
      <div class="ma-layout"><div><label>Choose a challenge<select></select></label>
      <small></small><h3></h3><p class="ma-story"></p><button class="ma-new" type="button">New numbers</button></div>
      <div><ol aria-label="Completed calculations"></ol>
      <form><label><span></span><input type="text" maxlength="32" autocomplete="off" placeholder="Number or fraction"></label>
      <strong></strong><div><button type="submit">Check answer</button> <button type="button">Hint</button></div></form>
      <p role="status"></p><div class="ma-test" hidden><b>Test your prediction</b><p></p></div>
      <a target="_blank" rel="noopener"></a></div></div>`;
    host.append(root);
    const get=s=>root.querySelector(s);
    const select=get("select"),form=get("form"),input=get("input"),status=get("[role=status]");
    const saved=read();
    let index=initial,task,step,variant=-1;
    function progress(){
      get("summary span").textContent=hub?topics.filter(t=>saved[t.id]).length+" / 6 challenges solved":topics[index].name+" · "+topics[index].title;
      topics.forEach((t,i)=>select.options[i].textContent=(saved[t.id]?"✓ ":"")+t.name+" · "+t.title);
    }
    topics.forEach((t,i)=>select.add(new Option(t.name,i)));
    function prompt(){
      input.value="";
      status.textContent="";
      if(step===task.steps.length){
        form.hidden=true;
        saved[topics[index].id]=true;
        status.textContent="All three calculations checked. Now compare them with the lab.";
        try{localStorage.setItem(key,JSON.stringify({...read(),...saved}));}
        catch{status.textContent+=" Progress is temporary in this browser.";}
        progress();
        get(".ma-test").hidden=false;
        get(".ma-test p").textContent=task.test;
        get("a").focus();
        return;
      }
      const [question,,unit]=task.steps[step];
      get("form span").textContent=`${step+1} of 3 · ${question} (${unit})`;
      get("strong").textContent=unit;
    }
    function start(i,fresh=false){
      index=i;
      select.value=String(i);
      const topic=topics[i];
      variant=fresh?(variant+1+Math.floor(Math.random()*(sizes[i]-1)))%sizes[i]:0;
      task=topic.make(variant);
      step=0;
      form.hidden=false;
      get(".ma-test").hidden=true;
      get("ol").replaceChildren();
      get("small").textContent=topic.skill;
      get("h3").textContent=topic.title;
      get(".ma-story").textContent=task.scenario;
      get("a").href=new URL("lessons/"+topic.lab,base);
      get("a").textContent="Open "+topic.link+" ↗";
      progress();
      prompt();
    }
    select.onchange=()=>start(Number(select.value));
    get(".ma-new").onclick=()=>{start(index,true);input.focus();};
    get("form button[type=button]").onclick=()=>{status.textContent=task.steps[step][3];input.focus();};
    form.onsubmit=e=>{
      e.preventDefault();
      if(form.hidden)return;
      const [,answer,unit,hint,work]=task.steps[step];
      const pieces=input.value.trim().replace(/−/g,"-").split(/\s*\/\s*/);
      const valid=pieces.length<=2 && pieces.every(s=>/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s));
      const value=Number(pieces[0])/Number(pieces[1]??1);
      if(!valid||!Number.isFinite(value)||Math.abs(value-answer)>1e-9){
        status.textContent=valid&&Number.isFinite(value)?"Try again. "+hint:"Enter just a number or a fraction with a nonzero denominator.";
        input.select();
        return;
      }
      const item=document.createElement("li");
      item.textContent=work+" = "+answer+" "+unit;
      get("ol").append(item);
      step++;
      prompt();
      if(!form.hidden) input.focus();
    };
    start(initial);
    root.addEventListener("toggle",()=>{
      if(root.open){Object.assign(saved,read());progress();}
    });
    return root;
  }

  const hub=document.querySelector("#module-math .math-progression-map");
  if(hub) {
    const requested=new URLSearchParams(location.search).get("challenge");
    const index=topics.findIndex(topic=>topic.id===requested);
    const root=mount(hub,Math.max(0,index),true);
    if(index>=0) root.open=true;
  }
  else {
    const practice=document.querySelector(".math-practice");
    if(!practice)return;
    const host=document.createElement("div");
    let current;
    function sync(){
      const slug=location.pathname.split("/").pop().replace(/\.html$/,"");
      const skill=slug==="math-foundations-lab"?location.hash:slug;
      const index=topics.findIndex(t=>t.math.includes(skill));
      if(index===current)return;
      current=index;
      host.replaceChildren();
      if(index>=0){
        practice.before(host);
        mount(host,index,false);
      }else host.remove();
    }
    sync();
    window.addEventListener("hashchange",sync);
    window.addEventListener("math:station-clear",sync);
  }
})();
