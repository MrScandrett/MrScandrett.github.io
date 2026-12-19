// Minimize page count first, then prefer rests, section starts and balanced pages.
export function paginate(bands,height,first,continuation,footer) {
  if(!bands.length) return [[0,height]];
  const n=bands.length, cuts=[0], best=[];
  for(let i=1;i<n;i++) cuts.push((bands[i-1].bottom+bands[i].top)/2);
  cuts.push(height);
  best[n]={pages:0,cost:0};
  for(let a=n-1;a>=0;a--){
    const room=a===0?first:continuation;
    for(let b=a+1;b<=n;b++){
      const used=cuts[b]-cuts[a]+(b===n?footer:0);
      if(used>room && b>a+1) break;
      const rest=best[b], pages=1+rest.pages;
      const slack=(room-used)/room;
      const cost=rest.cost+slack*slack+(b-a===1 && n>1 ? .4 : 0)
        -(b<n?bands[b].turn||0:0);
      if(!best[a] || pages<best[a].pages || (pages===best[a].pages && cost<best[a].cost))
        best[a]={pages,cost,next:b};
    }
  }
  const slices=[];
  for(let a=0;a<n;a=best[a].next) slices.push([cuts[a],cuts[best[a].next]]);
  return slices;
}

// Use measured ink widths, including the notation font and nested Roman numerals.
export function fitLabels(svg,width) {
  let crowded=false;
  for(const group of svg.querySelectorAll('g.fb-system')){
    const rows=new Map();
    for(const text of group.querySelectorAll('text.fb-chord,text.fb-lyric,text.fb-finger')){
      const key=text.getAttribute('y')+':'+text.getAttribute('class').split(' ')[0];
      if(!rows.has(key)) rows.set(key,[]);
      rows.get(key).push({text,box:text.getBBox(),x:Number(text.getAttribute('x'))});
    }
    for(const row of rows.values()){
      row.sort((a,b)=>a.x-b.x);
      row.forEach(({text,box,x},i)=>{
        const centered=text.getAttribute('text-anchor')==='middle';
        const left=i?(row[i-1].x+x)/2:0;
        const right=row[i+1]?(centered?(row[i+1].x+x)/2:row[i+1].x):width;
        const space=Math.max(1,(centered?2*Math.min(x-left,right-x):right-x)-3);
        if(box.width>space){
          if(space<box.width*.84) crowded=true;
          text.setAttribute('textLength',space);
          text.setAttribute('lengthAdjust','spacingAndGlyphs');
        }
      });
    }
  }
  return crowded;
}

export function handoutHeader(doc,settings){
  const header=doc.createElement('div');
  header.className='fb-assignment';
  if(settings.student || settings.date || settings.lines){
    const line=doc.createElement('div');
    line.textContent='Student  '+(settings.student||'________________________')+'      Date  '+(settings.date||'____________');
    header.append(line);
  }
  for(const [label,value] of [['Practice',settings.task],['Teacher notes',settings.notes]]){
    if(!value) continue;
    const p=doc.createElement('div'),b=doc.createElement('b');
    b.textContent=label+'  '; p.append(b,value); header.append(p);
  }
  if(settings.lines) {
    const lines=doc.createElement('div'); lines.className='fb-write-lines'; header.append(lines);
  }
  return header;
}

export function installHandouts(root,capture,print,scales=[],songNames=()=>[]) {
  const dialog=root.querySelector('[data-handouts]'), form=dialog.querySelector('form');
  const field=id=>form.elements.namedItem(id);
  const list=dialog.querySelector('ol'), status=dialog.querySelector('[role=status]');
  const packet=[];
  function update(){
    list.replaceChildren();
    packet.forEach((entry,i)=>{
      const li=dialog.ownerDocument.createElement('li'), remove=dialog.ownerDocument.createElement('button');
      remove.type='button'; remove.textContent='Remove';
      remove.setAttribute('aria-label','Remove '+entry.title);
      remove.onclick=()=>{packet.splice(i,1);update();};
      li.append(entry.title+(entry.chart?' ':' · '+entry.count+' pp. '),remove);list.append(li);
    });
    field('packet').disabled=!packet.length;
    field('packet').textContent='Print packet ('+packet.length+' items)';
  }
  const chartOptions=dialog.querySelector('[data-chart-options]');
  const preview=dialog.querySelector('[data-chart-preview]');
  const checks=['song','scaleNotes','triads','sevenths','tones','degrees','intervals','barsUsed'];
  const presets={
    song:['song'],easy:['song','scaleNotes','tones'],system:['scaleNotes','triads','tones','degrees'],
    advanced:checks
  };
  function option(name,label,value){
    const item=dialog.ownerDocument.createElement('option');
    item.textContent=label; item.value=value; field(name).append(item);
  }
  for(const name of 'C Db D Eb E F F# Gb G Ab A Bb B C#'.split(' '))option('tonic',name.replace('b','♭').replace('#','♯'),name);
  for(const {name} of scales)option('scale',name,name);
  const filter=dialog.querySelector('[data-song-filter]');
  const choices=filter.querySelector('fieldset');
  const boxes=()=>Array.from(choices.querySelectorAll('input'));
  let previous='';
  function populate(){
    const names=[...new Set(songNames())];
    if(previous===JSON.stringify(names))return;
    previous=JSON.stringify(names);
    choices.querySelectorAll('label').forEach(node=>node.remove());
    for(const name of names){
      const label=dialog.ownerDocument.createElement('label');
      const box=dialog.ownerDocument.createElement('input');
      box.type='checkbox';box.value=name;box.checked=true;
      label.append(box,' '+name);choices.append(label);
    }
  }
  for(const btn of filter.querySelectorAll('button'))btn.onclick=()=>{
    boxes().forEach(box=>box.checked=btn.dataset.selectChords==='all');
    refresh();
  };
  let fixed=false;
  function refresh(){
    const chart=field('layout').value==='chart';
    chartOptions.hidden=!chart;
    field('bars').closest('label').hidden=chart;
    field('bars').disabled=chart||fixed;
    field('size').disabled=!chart&&fixed;
    field('single').textContent=chart?'Print chart':'Print this score';
    filter.hidden=!field('song').checked;
    field('order').disabled=field('barsUsed').disabled=!field('song').checked;
    field('tonic').disabled=field('scale').disabled=!['scaleNotes','triads','sevenths'].some(k=>field(k).checked);
    status.textContent=!chart&&fixed?'Original arrangements retain their published page layout.':'';
    preview.replaceChildren();
    if(chart)try{preview.innerHTML=snapshot().html;}catch(e){preview.textContent=e.message;}
  }
  form.addEventListener('change',event=>{
    if(event.target.name==='preset'){
      const preset=field('preset').value;
      checks.forEach(k=>field(k).checked=presets[preset].includes(k));
      field('instrument').value=preset==='easy'?'piano':'none';
      field('size').value=preset==='easy'?'beginner':'auto';
      field('order').value='unique';
    }
    refresh();
  });
  function snapshot(){
    const settings=Object.fromEntries(['student','date','task','notes','size','bars'].map(k=>[k,field(k).value.trim().replace(/\s+/g,' ')]));
    settings.lines=field('lines').checked;
    if(field('layout').value==='chart'){
      settings.chart=true;
      settings.selected=boxes().filter(b=>b.checked).map(b=>b.value);
      for(const key of checks)settings[key]=field(key).checked;
      for(const key of ['order','instrument','scale','tonic'])settings[key]=field(key).value;
    }
    return capture(settings);
  }
  form.onsubmit=event=>event.preventDefault();
  dialog.addEventListener('click',e=>{
    const action=e.target.name;
    if(!['add','single','packet','close'].includes(action)) return;
    if(action==='close'){dialog.close();return;}
    try {
      const entry=action==='packet'?null:snapshot();
      if(action==='add'){
        packet.push(entry);update();
        status.textContent='Added '+entry.title+'. Close to choose another tune.';
        field('task').value=field('notes').value='';
      } else {
        dialog.close();
        print(entry?[entry]:packet);
      }
    } catch(error){status.textContent=error.message;}
  });
  return function open(sheetView){
    fixed=sheetView==='arrangement';
    populate();
    refresh();
    update(); dialog.showModal();
  };
}
