window.rhythmHome = (() => {
  const meters=['2/4','3/4','4/4','6/8'];
  const symbols='whqes';
  function link(bars,bpm){
    const data=bars.map(({meter,notes,missing})=>{
      const full=missing?[...notes,{value:4/missing}]:notes;
      return meters.indexOf(meter)+full.map(n=>{
        const code=n.span===1/3?'t':symbols[Math.log2(n.value)];
        return (n.rest?code.toUpperCase():code)+(n.dot?'.':'')+(n.tieToNext?'~':'');
      }).join('');
    }).join('-');
    return 'https://mrscandrett.github.io/lessons/music/theory/rhythm-values.html#practice1='+bpm+'-'+data;
  }
  function decode(hash){
    if(!/^#practice1=\d{2,3}(-[0-3]([whqesWHQESt]\.?~?){1,16}){1,4}$/.test(hash))return;
    const [speed,...parts]=hash.slice(11).split('-');
    const bpm=Number(speed);
    if(bpm<40||bpm>160)return;
    const bars=[];
    for(const part of parts){
      const meter=meters[part[0]],unit=meter==='6/8'?1.5:1;
      let at=0;
      const notes=part.slice(1).match(/[a-z]\.?~?/gi).map(token=>{
        const trip=token[0]==='t',dot=token.includes('.');
        const value=trip?8:2**symbols.indexOf(token[0].toLowerCase());
        const span=trip?1/3:4/value*(dot?1.5:1);
        const note={value,span,dot,rest:token[0]===token[0].toUpperCase(),tieToNext:token.endsWith('~'),
          triplet:trip&&Number.isInteger(at),beam:value>=8?Math.floor(at/unit):undefined,at};
        at=Math.round((at+span)*12)/12;
        return note;
      });
      if(at!==(unit===1?Number(meter[0]):3))return;
      bars.push({meter,notes,unit,beats:at/unit});
    }
    return {bars,bpm};
  }
  function footer(bars,bpm){
    const url=link(bars,bpm);
    return `<div class="home"><a href="${url}" target="_blank" rel="noopener">${QR.toSvg(QR.encode(url,'M'))}Scan or tap to listen</a>
      <h3>Five-day star challenge · ${bpm} BPM</h3>
      <p>Tap a steady beat. Say the counts, then clap the page twice to color a star. In 6/8 tap twice per bar. No device? Start at a walking pace.</p>
      <p>Assignment ___________________________________</p>
      <div class="days">${[1,2,3,4,5].map(i=>'<div>Day '+i+' '+rhythmFun.stars(1)+'<br>____ BPM</div>').join('')}</div>
      <h3>Create your own rhythm</h3>Draw one bar in the first meter above. Teach it to someone at home.
      <div class="compose"></div>Family or teacher feedback ___________________________________________
      </div>`;
  }
  function open({begin,stop,scheduleNote,scheduleClick,animate}){
    const exercise=decode(location.hash);
    if(!exercise)return;
    const {bars,bpm}=exercise;
    const dialog=document.createElement('dialog');
    dialog.id='rhythm-home';
    dialog.setAttribute('aria-label','Take-home rhythm practice');
    dialog.innerHTML=`<button style="float:right">Close</button><h2>Clap along</h2>
      <label>Tempo <select>${[...new Set([40,50,60,72,84,96,108,120,bpm])].sort((a,b)=>a-b).map(n=>'<option '+(n===bpm?'selected':'')+' value="'+n+'">'+n+' BPM</option>').join('')}</select></label>
      <button>Play</button> <button>Stop</button><p role="status">Listen for one bar of clicks first.</p>
      ${bars.map((bar,i)=>'<div>Bar '+(i+1)+buildRhythmSvg(bar.meter,[bar],{beatTicks:bar.unit===1?true:[1.5],minWidth:bar.notes.some(n=>n.value===16)?500:320}).svg+'</div>').join('')}`;
    document.body.append(dialog);
    const [close,play,halt]=dialog.querySelectorAll('button');
    const tempo=dialog.querySelector('select'),status=dialog.querySelector('p');
    const rows=dialog.querySelectorAll('div');
    function reset(){
      stop();
      rows.forEach(row=>row.classList.remove('playing'));
      status.textContent='Ready to play.';
    }
    close.onclick=()=>dialog.close();
    dialog.onclose=halt.onclick=tempo.onchange=reset;
    play.onclick=async()=>{
      const session=await begin(Number(tempo.value));
      if(!session){status.textContent='Audio unavailable. Try Play again.';return;}
      const {ctx,token}=session;
      let start=bars[0].beats;
      for(let i=0;i<start;i++)scheduleClick(ctx,i,i===0,true);
      for(const bar of bars){
        bar.start=start;
        for(let i=0;i<bar.beats;i++)scheduleClick(ctx,start+i,i===0,true);
        bar.notes.forEach((n,i)=>{
          if(n.rest||bar.notes[i-1]?.tieToNext)return;
          let duration=n.span;
          while(bar.notes[i]?.tieToNext && bar.notes[i+1])duration+=bar.notes[++i].span;
          scheduleNote(ctx,start+n.at/bar.unit,duration/bar.unit,69,.76);
        });
        start+=bar.beats;
      }
      let last='';
      animate(ctx,token,start,pos=>{
        const index=bars.findIndex(b=>pos>=b.start&&pos<b.start+b.beats);
        const label=index<0?'Count in':'Bar '+(index+1)+' · Beat '+(1+Math.floor(pos-bars[index].start));
        if(label===last)return;
        last=status.textContent=label;
        rows.forEach((row,i)=>row.classList.toggle('playing',i===index));
      },()=>{reset();status.textContent='Your turn. Clap it without the recording.';});
    };
    dialog.showModal();
  }
  return {link,decode,footer,open};
})();
