// Show four updates from the same starting point. Never execute lesson source.
export function movementHints(source,hints) {
  for(const m of source.matchAll(/\b(player|ball)\.([xy])\s*(\+=|-=)\s*(\d+|vx|vy)(\s*\*\s*dt)?/g)) {
    const [,actor,axis,op,value,time]=m;
    const start=m.index, operator=start+m[0].indexOf(op);
    if (!hints.has(operator)) continue; // ignored string or comment
    const amount=time ? 5 : Number(value);
    if (!amount || amount > 6) continue;
    const parts=[[0,actor,'The object being moved.'],[actor.length,'.','Read a property of this object.'],
      [actor.length+1,axis,axis==='x'?'Horizontal position increases to the right.':'Vertical position increases downward.'],
      [operator-start,op,op==='+='?'Add the step to the current position.':'Subtract the step from the current position.'],
      [m[0].indexOf(value,operator-start),value,time?'Speed in pixels per second. Multiply by elapsed seconds to get the step.':'Pixels per update.']];
    for (const [offset,word,text] of parts) hints.set(start+offset,{word,related:[start,start+m[0].length],
      note:[text,m[0]+(time?'\nExample with a 5 px step.':'')],motion:{axis,op,amount,actor}});
  }
}
export function motionDemo(container,{axis,op,amount,actor},position) {
  const track=document.createElement('section'), dot=document.createElement('i');
  track.className='syntax-track';
  track.append(dot);
  const output=document.createElement('output');
  output.setAttribute('aria-live','polite');
  const choices=document.createElement('section');
  choices.className='syntax-choices';
  for (const [a,o,n] of [[axis,op,amount],[axis,op,amount*2],[axis,op==='+='?'-=':'+=',amount],[axis,'=',amount],[axis==='x'?'y':'x',op,amount]]) {
    const button=document.createElement('button');
    button.textContent=a+' '+o+' '+n;
    button.onclick=()=>{
      for(const b of choices.children) b.setAttribute('aria-pressed',String(b===button));
      const end=o==='='?n:50+(o==='+='?1:-1)*4*n;
      const x=a==='x'?end:50,y=a==='y'?end:50;
      dot.style.left=x+'%';
      dot.style.top=y+'%';
      output.textContent=actor+'.'+button.textContent+' · 4 updates\n(50, 50) → ('+x+', '+y+')';
      position();
    };
    choices.append(button);
  }
  container.append(track,output,choices);
  choices.firstChild.click();
}
