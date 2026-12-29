import { calibrationPanel } from './robot-calibration.mjs';
import { transfer } from '../robot-transfer.mjs';
import { actions } from '../robot-missions.mjs';

const $=id=>document.getElementById(id);
const kits={
  dash:{name:'Dash & Dot Lab',page:'dash-dot-lab',anchor:'dd-setup',open:'Select Dash and choose Open Academy route. Approve replacing the sequence, then run it in the simulator. Connect Dash and use Run on robot for each leg.',
    steps:['Use the wheeled Dash, not stationary Dot. Charge it and remove accessories that drag.','Align the center of the wheels over START. Point the face toward the top edge.','Test a forward move with a ruler. Long squares use multiple moves of at most 24 cm. Slow uses 6 cm/s instead of 12.']},
  nxt:{name:'NXT Robot Lab',page:'nxt-robot-lab',anchor:'setup',open:'Save your current project. Choose Open project for each JSON leg, then preview in Blocks. Connect the brick through the lab or use its NXC export for standalone work.',
    steps:['Build a rigid chassis with matching wheels and a free caster. Use direct drive for these calculations.','With power off, connect the left drive to B and the right to C. Keep cables above the tires.','Measure tire diameter across its center. Start with the lab’s quarter-turn example. If 193 motor degrees produces 80°, try 193 × 90 ÷ 80. Check both turn directions.']},
  car:{name:'ELEGOO Car Pilot',page:'robot-car-pilot',anchor:'rc-assembly',open:'Save your current program. In the block studio choose Open and select a .car.json leg. Preview before connecting. Use the same speed cap as calibration and check the floor confirmation before Run.',
    steps:['Use the illustrated V4.0 assembly guide below. Mount motors and matching wheels, then secure the upper deck.','With power disconnected, match motor leads to the diagram and keep wires clear of tires. Check that the sensor faces forward.','Time a straight move and a spin. Adjust duration by multiplying the old time by target distance divided by measured distance. Check reverse separately.']}
};
function map(m){
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img" aria-label="Eight by eight mission grid, start facing up"><rect width="400" height="400" fill="white"/>';
  for(let n=0;n<=400;n+=50) svg+='<path d="M0 '+n+'H400 M'+n+' 0V400" stroke="#8c9ba8"/>';
  for(const [x,y] of m.walls) svg+='<rect x="'+(179+x*50)+'" y="'+(329-y*50)+'" width="42" height="42" fill="#394553"/>';
  svg+='<path d="M200 330l-11 19h7v17h8v-17h7Z" fill="#165596"/><text x="200" y="386" text-anchor="middle" font-size="13">START</text>';
  m.stops.forEach(([x,y],i)=>{
    svg+='<g transform="translate('+(200+x*50)+' '+(350-y*50)+')"><circle r="16" fill="white" stroke="#086957" stroke-width="3"/><text y="6" text-anchor="middle" font-size="17">'+(i+1)+'</text></g>';
  });
  return svg+'</svg>';
}
function download(name,program){
  const url=URL.createObjectURL(new Blob([JSON.stringify(program,null,2)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function classroom(){
  let mission,route,passed,parts;
  const floor=calibrationPanel(refresh);
  function refresh(){
    const id=$('kit').value,kit=kits[id],cell=Number($('cell').value);
    $('nxt-cal').hidden=id!=='nxt';
    $('car-cal').hidden=id!=='car';
    $('guide').replaceChildren(...kit.steps.map(step=>{
      const li=document.createElement('li');li.textContent=step;return li;
    }));
    $('assembly').href=kit.page+'.html#'+kit.anchor;
    $('instructions').textContent=kit.open;
    $('lab-link').textContent='Open '+kit.name+' ↗';
    $('lab-link').href=kit.page+'.html';
    $('dimensions').textContent=mission.name+' · '+cell*8+' × '+cell*8+' cm floor. Each square is '+cell+' cm. Use wider spacing if the robot or payload needs more clearance.';
    $('mat').innerHTML=map(mission)+'<ol>'+mission.stops.map(s=>'<li>'+s[3]+' · '+(actions[s[2]]||'Park')+'</li>').join('')+'</ol>';
    $('kit-route').textContent=route.map(k=>actions[k]).join(' → ')||'Add commands in Mission Academy above.';
    const files=$('files');
    files.replaceChildren();
    parts=[];
    const cal=Object.fromEntries(['wheel','turn','drive','spin','slow'].map(k=>[k,$(k).valueAsNumber]));
    $('test-note').textContent='';
    for(const button of $('test-moves').children){
      const key=button.dataset.test;
      button.onclick=()=>{
        const test={...cal};
        if(key!=='slow') test.slow=1;
        if(key!=='right') test.spin=1;
        if(key!=='forward') test.drive=1;
        try {
          floor.clear();
          const [leg]=transfer([key],id,cell,test);
          download('test-'+key+'-'+cell+'cm.'+id+'.json',leg.program);
          floor.start({kit:id,name:kit.name,key,cell,cal:test});
          $('test-note').textContent='Open the test file in '+kit.name+'. Preview it before running on the floor.';
        } catch(e){$('test-note').textContent=e.message;}
      };
    }
    if(!passed){
      files.textContent='Complete the simulation to unlock the tested route. You can print a planning mat now.';
      return;
    }
    const missionCal={...cal};
    if(!route.includes('slow')) missionCal.slow=1;
    if(!route.some(k=>k==='left'||k==='right')) missionCal.spin=1;
    try {parts=transfer(route,id,cell,missionCal,mission.delay);}
    catch(e){files.textContent=e.message;return;}
    let leg=0;
    for(const part of parts){
      if(part.manual){
        const note=document.createElement('p');
        note.textContent='Team stop · '+part.manual+' by hand before continuing.';
        files.append(note);
      } else {
        leg++;
        const filename=mission.name.toLowerCase().replaceAll(' ','-')+'-'+cell+'cm-leg'+leg+'.'+id+'.json';
        const button=document.createElement('button');
        button.textContent='Download leg '+leg+' · '+part.program.steps.length+' blocks';
        button.onclick=()=>download(filename,part.program);
        files.append(button);
      }
    }
  }
  $('kit').onchange=()=>{floor.clear();refresh();};
  $('cell').onchange=()=>{ floor.clear(); $('drive').value=$('slow').value='';refresh(); };
  for(const input of document.querySelectorAll('#nxt-cal input,#car-cal input')) input.oninput=()=>{floor.clear();refresh();};
  $('print-mat').onclick=()=>{
    const frame=document.createElement('iframe');
    frame.title='Printable mission mat';
    frame.style.cssText='position:fixed;left:-10000px;width:800px;height:1050px;border:0';
    frame.onload=()=>{
      frame.contentWindow.focus();
      frame.contentWindow.print();
      setTimeout(()=>frame.remove(),60000);
    };
    frame.srcdoc='<!doctype html><html lang="en"><title>Mission mat</title><style>@page{margin:12mm}body{font:10pt/1.3 system-ui;color:#142534}svg{width:144mm;height:144mm;display:block;margin:auto;border:1px solid}h1{font-size:16pt}p,h1{margin:2mm 0}ol{margin:2mm 0}b{display:block;border-bottom:2px solid;width:50mm}*{print-color-adjust:exact}</style>'+
      '<h1>'+mission.name+' · '+kits[$('kit').value].name+'</h1><p>'+mission.brief+'</p><p>'+$('dimensions').textContent+'</p>'+
      $('mat').innerHTML+'<p>Print at 100%. Each paper square is 18 mm. Dark blocks mark obstacles. Start facing up.</p><b>50 mm check</b>'+
      '<p>'+(passed?'Tested route':'Draft route')+' · '+(route.map(k=>actions[k]).join(' → ')||'_________________________________________')+'</p>'+
      '<p>Scan, Pick and Drop are team stops. '+mission.floor+'</p><p>Measured travel __________  Turn error __________  Revision __________________</p></html>';
    document.body.append(frame);
  };
  return (m,commands,run)=>{
    mission=m;passed=run.passed;
    route=commands.slice(0,passed?run.step+1:commands.length);
    refresh();
  };
}
