export function mountJog(el, locked, seek) {
  let pointer=null, last, residue=0;
  const angle=e=>{
    const b=el.getBoundingClientRect();
    return Math.atan2(e.clientX-b.left-b.width/2,b.top+b.height/2-e.clientY);
  };
  function advance(n,e){
    if(locked()) return;
    residue+=n;
    const ticks=Math.trunc(residue);
    residue-=ticks;
    if(ticks) seek(ticks,e.shiftKey);
  }
  el.onpointerdown=e=>{
    if(locked() || pointer!==null || e.button!==0) return;
    pointer=e.pointerId;
    el.setPointerCapture(pointer);
    last=angle(e);
    residue=0;
  };
  el.onpointermove=e=>{
    if(pointer!==e.pointerId) return;
    const a=angle(e), d=a-last;
    last=a;
    advance(Math.atan2(Math.sin(d),Math.cos(d))*16/Math.PI,e);
  };
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
    if(e.pointerId===pointer) pointer=null;
  };
  el.onkeydown=e=>{
    const n={ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1}[e.key];
    if(!n) return;
    e.preventDefault(); e.stopPropagation();
    if(!locked()) seek(n,e.shiftKey);
  };
  el.addEventListener('wheel',e=>{
    if(locked() || e.ctrlKey) return;
    e.preventDefault();
    advance(-(e.deltaY||e.deltaX)/(e.deltaMode?1:32),e);
  },{passive:false});
}
