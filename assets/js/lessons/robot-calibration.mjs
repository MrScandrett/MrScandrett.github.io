// Trials are tied to the exact single-move file the team downloaded.
export function analyze({kit,key,cell,cal},samples){
  const turn=key==='right';
  const target=turn?90:cell;
  const unit=turn?'°':' cm';
  if(samples.length!==3 || !samples.every(n=>Number.isFinite(n) && n>0 && n<=(turn?360:500)))
    throw Error('Enter three positive measurements up to '+(turn?'360°':'500 cm')+'.');
  const mean=samples.reduce((a,b)=>a+b,0)/3;
  const spread=Math.max(...samples)-Math.min(...samples);
  const error=mean-target;
  const result={mean,spread,error,target,unit};
  // Classroom thresholds for repeatability and large discrepancies.
  if(spread>target*.1) return {...result,hint:'Results vary by more than 10% of the target. Check traction and repeat from the same mark.'};
  if(Math.abs(error)>target*.25) return {...result,hint:'Check units, direction and setup before repeating this move.'};
  if(Math.abs(error)<=target*.02) return {...result,hint:'Within 2% of target. Verify on a fresh run.'};
  if(kit==='dash' || (kit==='nxt' && !turn))
    return {...result,hint:kit==='dash'?'Check the floor and wheel alignment. Repeat in the Dash lab.':'Remeasure the tire diameter and check the drive ratio before retesting.'};
  const field=kit==='nxt'?'turn':turn?'spin':key==='slow'?'slow':'drive';
  const value=Number((cal[field]*target/mean).toFixed(kit==='nxt'?0:2));
  if(!(kit==='nxt'?value>=30 && value<=720:value>=.1 && value<=8))
    return {...result,hint:'Estimate outside the kit range. Recheck the setup.'};
  return {...result,field,value,hint:'Estimate = original setting × target ÷ mean. Download a new test move and verify before running a route.'};
}

export function calibrationPanel(refresh){
  const $=id=>document.getElementById(id);
  const panel=$('floor-test'),apply=$('floor-apply'),report=$('floor-report');
  const inputs=[...panel.querySelectorAll('input')];
  let test;
  function calculate(){
    apply.hidden=true;
    if(!test) return;
    if(inputs.some(input=>!input.value)){
      report.textContent='Record all three trials to compare them.';
      return;
    }
    try{
      const result=analyze(test,inputs.map(input=>input.valueAsNumber));
      const {mean,spread,error,target,unit,hint,field,value}=result;
      report.textContent='Mean '+mean.toFixed(2)+unit+' · Range width '+spread.toFixed(2)+unit+
        ' · Error '+(error>0?'+':'')+error.toFixed(2)+unit+' ('+(100*error/target).toFixed(1)+'%). '+hint;
      if(field){
        apply.textContent='Apply '+test.cal[field]+' → '+value+(field==='turn'?' motor degrees':' s');
        apply.hidden=false;
      }
      return result;
    }catch(e){report.textContent=e.message;}
  }
  function clear(){
    test=null;
    panel.hidden=true;
    inputs.forEach(input=>input.value='');
  }
  for(const input of inputs) input.oninput=calculate;
  apply.onclick=()=>{
    const result=calculate();
    if(!result?.field) return;
    const field=$(result.field);
    if(field.valueAsNumber!==test.cal[result.field]) {clear();return;}
    field.value=result.value;
    clear();
    refresh();
    $('test-note').textContent='Setting updated. Download the same test move again to check the change.';
    field.focus();
  };
  return {clear,start(snapshot){
    clear();
    test=snapshot;
    const turn=test.key==='right';
    $('floor-title').textContent=test.name+' · '+(turn?'Right turn 90°':(test.key==='slow'?'Slow':'Forward')+' '+test.cell+' cm');
    $('floor-unit').textContent=turn?'Measure the clockwise turn in degrees.':'Measure axle travel in centimeters.';
    panel.hidden=false;
    calculate();
  }};
}
