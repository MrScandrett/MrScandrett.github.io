const $=id=>document.getElementById('tc-'+id);
const ink='#63e1cc', gold='#ffc76e';
const line=(x,y,a,b,color,width=2)=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${color}" stroke-width="${width}"/>`;
const dot=(x,y,color)=>`<circle cx="${x}" cy="${y}" r="5" fill="${color}"/>`;
const label=(x,y,text)=>`<text x="${x}" y="${y}" fill="currentColor" font-size="13">${text}</text>`;

const tasks=[
  {
    family:'game',title:'1 · Motion',ideas:['loop.frame'],
    goal:'Travel 120 units in one second at both frame rates.',
    prompt:'Measure one second of motion in the second engine. Which time unit did you use, and how far did the object move?',
    controls:[['Movement rule',['Add speed each frame','Add speed × seconds since last frame']],['Speed',[2,60,120,240]]],
    simulate([mode,speed]){
      const distances=[30,60].map(fps=>speed*fps/(mode===0?1:fps));
      const scale=245/Math.max(150,...distances);
      const target=80+120*scale;
      let svg=line(target,30,target,145,gold)+label(12,19,'Gold line = 120 units');
      distances.forEach((d,i)=>{
        const y=60+i*58;
        svg+=label(9,y+4,(i?60:30)+' fps')+line(80,y,330,y,'#52697e')+line(80,y,80+d*scale,y,ink,6)+dot(80+d*scale,y,ink);
      });
      return {svg,reading:'30 fps → '+distances[0]+' units · 60 fps → '+distances[1]+' units',
        pass:distances.every(n=>n===120),hint:distances[0]!==distances[1]?'Twice as many frames doubled the distance. Scale each step by elapsed seconds.':'The distances agree. Tune the speed to reach the gold line.'};
    }
  },
  {
    family:'model',title:'2 · Door hinge',ideas:['model.pivot','model.transform'],
    goal:'Open a 100 cm door by 90° without moving its left edge.',
    prompt:'Rotate a door in the second app. Where did you place the pivot, and how did you verify that the hinge stayed put?',
    controls:[['Pivot from left edge (cm)',[50,0,100]],['Opening angle (degrees)',[45,90,60]]],
    simulate([pivot,angle]){
      const r=angle*Math.PI/180;
      // Project the top view into a fixed frame including both endpoints.
      const point=x=>[110+pivot*.67+(x-pivot)*.67*Math.cos(r),85-(x-pivot)*.67*Math.sin(r)];
      const a=point(0),b=point(100);
      const drift=Math.hypot(a[0]-110,a[1]-85)/.67;
      const svg=label(12,18,'Top view')+line(110,85,177,85,'#7892ac',6)+line(...a,...b,ink,7)+dot(...a,'white')+dot(110+pivot*.67,85,gold)+label(218,65,'Gold · pivot')+label(218,87,'Gray · closed')+label(218,109,'Teal · open');
      return {svg,reading:'Left edge moved '+drift.toFixed(1)+' cm · Opening '+angle+'°',pass:drift<.01&&angle===90,
        hint:drift>.01?'The pivot stays fixed. Which edge should share its position?':'The hinge holds. Set a quarter turn.'};
    }
  },
  {
    family:'image',title:'3 · Sprite size',ideas:['img.crop','img.resize'],
    goal:'Make a 64 × 64 sprite from a 128 × 128 original. Keep all four corner marks.',
    prompt:'Repeat the edit in the second app. Record the exported pixel dimensions and the number of marks still visible.',
    controls:[['Operation',['Center crop','Resize whole image']],['Output side (pixels)',[96,64,32,128]]],
    simulate([mode,size]){
      const marks=mode===1||size===128?4:0;
      function tile(x,n,zoom){
        const middle=x+n/2;
        let s=`<rect x="${x}" y="${85-n/2}" width="${n}" height="${n}" rx="3" fill="#255173"/>`;
        if(n===128||zoom) for(const dx of [-1,1]) for(const dy of [-1,1]) s+=dot(middle+dx*n*.42,85+dy*n*.42,gold);
        return s+`<circle cx="${middle}" cy="85" r="${(zoom?n:128)*.11}" fill="${ink}"/>`;
      }
      return {svg:tile(24,128,true)+tile(268-size/2,size,mode===1)+label(55,165,'Original')+label(246,165,'Output'),
        reading:size+' × '+size+' px · '+marks+' of 4 marks visible',pass:size===64&&marks===4,
        hint:marks===0?'Cropping discards the outer pixels. Scale the entire picture to keep the corners.':'Keep the corners and halve the original side length.'};
    }
  }
];

function mount(data,selected){
  const states=tasks.map(t=>{
    const tools=[...new Set([...selected(data,t.family),...data.families[t.family].tools])]
      .filter(id=>!['gltf','png'].includes(id));
    return {tools,from:tools[0],to:tools[1],choices:[0,0],notes:new Map(),result:null};
  });
  const name=id=>data.tools[id].name;
  const concepts=new Map(data.concepts.map(c=>[c.id,c]));
  let current=0;
  function progress(){
    states.forEach((state,i)=>{
      const tab=$('tabs').children[i];
      tab.textContent=tasks[i].title+(state.result?.pass?' ✓':'');
      tab.setAttribute('aria-pressed',String(i===current));
    });
    $('progress').textContent=states.filter(s=>s.result?.pass).length+'/3 browser tests passed · '+states.filter(s=>[...s.notes.values()].some(note=>note.trim())).length+'/3 notes recorded';
  }
  function render(test=false){
    const task=tasks[current],state=states[current];
    const result=task.simulate(state.choices.map((choice,i)=>i===0&&task.family!=='model'?choice:task.controls[i][1][choice]));
    if(test) state.result=result;
    $('preview').innerHTML=result.svg;
    $('reading').textContent=result.reading;
    $('feedback').textContent=state.result ? (result.pass?'Passed. Repeat the test in '+name(state.to)+' and record your evidence.':result.hint) : 'Try a setting, then test it.';
    progress();

  }
  function show(i){
    current=i;
    const task=tasks[i],state=states[i];
    $('goal').textContent=task.goal;
    $('prompt').textContent=task.prompt;
    $('note').value=state.notes.get(state.to)||'';
    for(const side of ['from','to']){
      const select=$(side);
      select.replaceChildren(...state.tools.map(id=>new Option(name(id),id)));
      select.value=state[side];
      $(side==='from'?'source':'target').textContent=task.ideas.map(id=>{
        const concept=concepts.get(id);
        return concept.idea+' — '+concept.cells[state[side]].replaceAll('`','');
      }).join(' · ');
      select.onchange=()=>{
        const other=side==='from'?'to':'from';
        if(state[other]===select.value) state[other]=state[side];
        state[side]=select.value;
        show(i);
      };
    }
    $('controls').replaceChildren(...task.controls.map(([title,options],j)=>{
      const field=document.createElement('label');
      field.textContent=title;
      const select=document.createElement('select');
      options.forEach((value,index)=>select.add(new Option(value,index)));
      select.value=state.choices[j];
      select.onchange=()=>{
        state.choices[j]=Number(select.value);
        state.result=null;
        render();
      };
      field.append(select);
      return field;
    }));
    render();
  }
  tasks.forEach((task,i)=>{
    const button=document.createElement('button');
    button.onclick=()=>show(i);
    $('tabs').append(button);
  });
  $('test').onclick=()=>{
    render(true);
  };
  $('reset').onclick=()=>{
    Object.assign(states[current],{choices:[0,0],result:null});
    show(current);
  };
  $('note').oninput=()=>{
    const state=states[current];
    state.notes.set(state.to,$('note').value);
    progress();
  };
  $('export').onclick=()=>{
    const report=tasks.map((task,i)=>{
      const state=states[i];
      return [task.title,task.goal,name(state.from)+' → '+name(state.to),
        ...task.controls.map(([key,options],j)=>key+' = '+options[state.choices[j]]),
        state.result?(state.result.pass?'PASS · ':'REVISE · ')+state.result.reading:'Not tested',
        [...state.notes].filter(([,note])=>note.trim()).map(([id,note])=>'Student observation in '+name(id)+' · '+note).join('\n')||'No observation recorded'].join('\n');
    }).join('\n\n');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([report],{type:'text/plain;charset=utf-8'}));
    link.download='tool-rosetta-evidence.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  show(0);
  $('load').hidden=true;
  $('work').hidden=false;
}
window.ToolRosetta.load().then(data=>mount(data,window.ToolRosetta.getSelected)).catch(()=>{
  $('load').textContent='The tool catalog could not load. Reload to try again.';
});
