// Only these authored predicates execute. Student notes are plain text.
const cases = [
  {
    name:'Jump', file:'player.js',
    goal:'Jump on the ground, including after landing. In the air, leave velocity unchanged. Positive velocity means rising.',
    source:'function jump(player) {\n  if (TEST) return;\n  player.velocity = 12;\n  player.grounded = false;\n}',
    conditions:[
      ['player.velocity > 0', player=>player.velocity>0],
      ['player.grounded', player=>player.grounded],
      ['!player.grounded', player=>!player.grounded]
    ],
    tests:[
      ['Start on ground', {grounded:true,velocity:0},12],
      ['Rising at 6', {grounded:false,velocity:6},6],
      ['Falling at −3', {grounded:false,velocity:-3},-3],
      ['Landed at rest', {grounded:true,velocity:0},12]
    ],
    run:(guard,player)=>guard(player)?player.velocity:12,
    hint:'A falling player is still airborne. Which property stays false throughout the jump?'
  },
  {
    name:'Score',file:'collect.js',
    goal:'The game calls collect every frame. Award one point only when touching a coin that has not been collected. Each test starts at zero.',
    source:'function collect(coin) {\n  if (TEST) {\n    score += 1;\n    coin.taken = true;\n  }\n}',
    conditions:[
      ['coin.touching', coin=>coin.touching],
      ['coin.touching && !coin.taken', coin=>coin.touching && !coin.taken],
      ['!coin.taken', coin=>!coin.taken]
    ],
    tests:[
      ['Away from coin',[false],0],
      ['First touch',[true],1],
      ['Three frames touching',[true,true,true],1]
    ],
    run(guard,frames){
      const coin={taken:false};
      let score=0;
      for(const touching of frames){
        coin.touching=touching;
        if(guard(coin)){score++;coin.taken=true;}
      }
      return score;
    },
    hint:'Check both facts on the second frame. Is the player touching the coin? Has it already paid out?'
  },
  {
    name:'Timer',file:'round.js',
    goal:'End the round when the remaining time reaches or passes zero. A slow frame can subtract more than one millisecond.',
    source:'function finished(ms) {\n  return TEST;\n}',
    conditions:[
      ['ms === 0', ms=>ms===0],
      ['ms < 0', ms=>ms<0],
      ['ms <= 0', ms=>ms<=0]
    ],
    tests:[['1 ms left',1,false],['Exactly 0 ms',0,true],['Overshot to −2 ms',-2,true]],
    run:(guard,ms)=>guard(ms),
    hint:'Trace the clock from 1 to −2. Also check what happens if it lands exactly on zero.'
  }
];

const el=id=>document.getElementById('debug-'+id);
const records=cases.map(()=>({prediction:'',patch:0,history:[],note:''}));
let current=0;
const passed=r=>r.history.at(-1)?.patch===r.patch && r.history.at(-1).results.every(t=>t.pass);
function progress(){
  records.forEach((r,i)=>{
    const button=el('cases').children[i];
    button.textContent=(i+1)+' · '+cases[i].name+(passed(r)?' ✓':'');
    button.setAttribute('aria-pressed',String(i===current));
  });
  el('progress').textContent=records.filter(passed).length+'/3 fixes passing · '+records.filter(r=>r.note.trim()).length+'/3 handoff notes';
}
function display(){
  const c=cases[current], r=records[current], last=r.history.at(-1);
  el('source').textContent=c.source.replace('TEST',c.conditions[r.patch][0]);
  el('pick').disabled=!!last;
  el('patch').disabled=!last;
  el('save').disabled=!records.some(r=>r.history.length);
  el('table').hidden=!last;
  el('results').replaceChildren();
  if(last){
    for(const t of last.results){
      const row=el('results').insertRow();
      row.dataset.pass=t.pass;
      for(const value of [t.name,t.expected,(t.pass?'Pass · ':'Fail · ')+t.actual]) row.insertCell().textContent=value;
    }
    const correct=r.history[0].results[r.prediction].pass===false;
    el('status').textContent=(correct?'Your prediction matched. ':'Your predicted test passed in the original. ')+
      (r.patch!==last.patch?'Condition changed. Run again to update the evidence below.':
      passed(r)?'All tests passed. Explain the change in your handoff.':c.hint);
  }else el('status').textContent='Predict first. Run the original answer to unlock the alternatives.';
  progress();
}
function openCase(index){
  current=index;
  const c=cases[index],r=records[index];
  el('file').textContent=c.file;
  el('goal').textContent=c.goal;
  el('pick').replaceChildren(new Option('Choose a test',''),...c.tests.map(([name],i)=>new Option(name,i)));
  el('pick').value=r.prediction;
  el('patch').replaceChildren(...c.conditions.map(([line],i)=>new Option(line,i)));
  el('patch').value=r.patch;
  el('note').value=r.note;
  display();
}
cases.forEach((c,i)=>{
  const button=document.createElement('button');
  button.onclick=()=>openCase(i);
  el('cases').append(button);
});
el('pick').onchange=()=>{records[current].prediction=el('pick').value;};
el('patch').onchange=()=>{records[current].patch=Number(el('patch').value);display();};
el('note').oninput=()=>{records[current].note=el('note').value;progress();};
el('run').onclick=()=>{
  const c=cases[current],r=records[current];
  if(r.prediction===''){
    el('status').textContent='Choose a test you think will fail first.';
    el('pick').focus();
    return;
  }
  const results=c.tests.map(([name,input,expected])=>{
    const actual=c.run(c.conditions[r.patch][1],input);
    return {name,expected,actual,pass:actual===expected};
  });
  r.history.push({patch:r.patch,results});
  display();
};
el('save').onclick=()=>{
  const lines=['Code review · Classroom practice cases'];
  records.forEach((r,i)=>{
    const c=cases[i];
    lines.push('',c.file,c.goal,'Prediction: '+(c.tests[r.prediction]?.[0]??'None'));
    if(!r.history.length) lines.push('Not tested');
    for(const [j,run] of r.history.entries()){
      lines.push('Run '+(j+1)+' · '+c.conditions[run.patch][0]);
      for(const t of run.results) lines.push((t.pass?'PASS':'FAIL')+' '+t.name+' · expected '+t.expected+' · got '+t.actual);
    }
    if(r.history.length && r.patch!==r.history.at(-1).patch) lines.push('Untested selection: '+c.conditions[r.patch][0]);
    lines.push('Handoff: '+(r.note.trim()||'Pending'));
  });
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
  a.download='debugging-handoff.txt';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
openCase(0);
