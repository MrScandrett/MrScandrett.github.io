window.setupRhythmWorksheets = function (getBuilder) {
  const el = id => document.getElementById('ws-' + id);
  const form = el('settings'), f = form.elements, frame = el('preview');
  const model = window.RhythmValuesModel;
  const book = window.rhythmColoring;
  const course = window.rhythmCourse;
  const bookHelp = el('help').textContent;
  const curriculum = document.createElement('optgroup');
  curriculum.label = 'Progressive rhythm course';
  course.levels.forEach(([title],i)=>curriculum.append(new Option((i+1)+' · '+title,'course-'+(i+1))));
  curriculum.append(new Option('All 10 levels · 10 pages','course-all'));
  f.book.append(curriculum);
  const group = document.createElement('optgroup');
  group.label = 'Rhythm coloring book';
  book.activities.forEach(([title],i)=>group.append(new Option(title,String(i))));
  group.append(new Option('Full packet · 8 pages','all'));
  f.book.append(group);
  const games=document.createElement('optgroup');
  games.label='Rhythm games';
  rhythmFun.games.forEach((title,i)=>games.append(new Option(title,'game-'+i)));
  games.append(new Option('All games · 4 pages','game-all'));
  f.book.append(games);
  const studioOption=new Option('Studio snapshot','studio');
  studioOption.hidden=true;
  f.book.append(studioOption);
  let snapshot;
  const choices = [];
  for (const kind of ['Note','Rest']) {
    el('values').insertAdjacentHTML('beforeend', '<span>'+kind+'</span>');
    for (const value of [1,2,4,8,16]) {
      const label = document.createElement('label');
      label.innerHTML = '1/'+value+'<input type="checkbox" aria-label="1/'+value+' '+kind+'">';
      el('values').append(label);
      choices.push({value, span:4/value, rest:kind==='Rest', input:label.lastChild});
    }
  }
  const paper=MusicPaper.mount(el('paper'),true);
  const storageKey='steam.rhythm.presets.v1';
  const saved=el('saved'), message=el('message'), nameBox=el('name');
  let presets=[];
  try {
    const list=JSON.parse(localStorage.getItem(storageKey));
    if(Array.isArray(list)) presets=list.filter(p=>p && typeof p.name==='string' && Array.isArray(p.settings));
  } catch {}
  const fields=[f.book,f.level,f.activity,f.meter,f.bars,f.system,f.source,f.boxes,f.guides,f.hints,
    ...choices.map(c=>c.input),paper,el('size'),el('gap'),el('ink'),el('home'),el('speed')];
  function listPresets(selected=''){
    saved.replaceChildren(new Option('Load preset…',''));
    presets.forEach(p=>saved.append(new Option(p.name,p.name)));
    saved.value=selected;
    el('delete').disabled=!saved.value;
  }
  listPresets();
  function persist(list,selected){
    try { localStorage.setItem(storageKey,JSON.stringify(list)); }
    catch {message.textContent='Browser storage unavailable.';return;}
    presets=list;
    listPresets(selected);
    nameBox.value=selected;
    message.textContent=selected?'Settings saved on this device.':'Preset deleted.';
  }
  el('save').onclick=()=>{
    const name=nameBox.value.trim();
    if(!name){nameBox.focus();message.textContent='Enter a preset name.';return;}
    if(f.book.value==='studio'){message.textContent='Choose a course, coloring sheet or custom exercise to save settings.';return;}
    if(presets.some(p=>p.name===name) && !confirm('Replace settings for “'+name+'”?'))return;
    const settings=fields.map(c=>c.type==='checkbox'?c.checked:c.value);
    persist([...presets.filter(p=>p.name!==name),{name,settings}],name);
  };
  el('delete').onclick=()=>{
    if(saved.value && confirm('Delete “'+saved.value+'”?'))persist(presets.filter(p=>p.name!==saved.value),'');
  };
  saved.onchange=event=>{
    event.stopPropagation();
    nameBox.value=saved.value;
    el('delete').disabled=!saved.value;
    const entry=presets.find(p=>p.name===saved.value);
    if(!entry)return;
    fields.forEach((c,i)=>{
      const value=entry.settings[i];
      if(c.type==='checkbox') c.checked=value===true;
      else if(value!=='studio' && [...c.options].some(o=>o.value===value)) c.value=value;
    });
    el('key').checked=false;
    generate();
    message.textContent='Loaded settings with fresh exercises.';
  };
  form.onsubmit=e=>{e.preventDefault();el('save').click();};
  el('toggle').onclick=()=>{
    form.hidden=!form.hidden;
    el('toggle').setAttribute('aria-expanded',String(!form.hidden));
    el('toggle').textContent=form.hidden?'Show settings':'Hide settings';
  };
  function fitPreview(){
    const doc=frame.contentDocument;
    if(!doc?.body || !frame.clientWidth)return;
    const width=paper.value==='A4'?794:816, height=paper.value==='A4'?1123:1056;
    const scale=Math.min(1,(frame.clientWidth-18)/width);
    const zoom=el('zoom').selectedIndex;
    doc.documentElement.style.setProperty('--preview',zoom===2?1:zoom===1?Math.min(scale,(frame.clientHeight-24)/height):scale);
  }
  if(window.ResizeObserver)new ResizeObserver(fitPreview).observe(frame);
  function preset() {
    const levels = [[4],[2,4,8],[1,2,4,8],[1,2,4,8,16]];
    const level = f.level.selectedIndex;
    if (!levels[level]) return;
    for (const c of choices) c.input.checked = levels[level].includes(c.value) &&
      (!c.rest || level>=2 || (level===1 && c.value===4));
    f.bars.value = level===0 ? '4' : '8';
  }
  preset();
  let sets = [], signature;
  function generate(variants=1) {
    const illustrated = !!f.book.value;
    form.classList.toggle('is-book', illustrated);
    el('help').hidden = !illustrated;
    if (illustrated) {
      signature='4/4';
      el('roll').disabled=el('vary').disabled=false;
      if(f.book.value==='studio'){
        signature=snapshot.meter;
        sets=[[snapshot]];
        el('roll').disabled=el('vary').disabled=true;
        el('help').textContent='This sheet matches your studio selection. Change the rhythm in its tab and use the print shortcut again to update it.';
        render();
        return;
      }
      if (f.book.value.startsWith('course-')) {
        const level=Number(f.book.value.slice(7));
        const levels=level?[level]:course.levels.map((_,i)=>i+1);
        signature=level?'Level '+level:'10 levels';
        el('help').textContent=(level?course.levels[level-1][1]:'Start with a steady pulse and work up to mixed-meter sight-reading.')+
          ' Randomize for fresh practice. Switch on Teacher key to check the same bars.';
        sets=Array.from({length:variants},()=>levels.map(course.create));
        render();
        return;
      }
      if(f.book.value.startsWith('game-')){
        const pages=f.book.value==='game-all'?rhythmFun.games.map((_,i)=>i):[Number(f.book.value.slice(5))];
        el('help').textContent='Print these on card stock if you can, and set out crayons, scissors and glue. Randomize makes a new maze, rainbow or matching page.';
        sets=Array.from({length:variants},()=>pages.map(rhythmFun.game));
        render();
        return;
      }
      el('help').textContent=bookHelp;
      const ids = f.book.value==='all' ? book.activities.map((_,i)=>i) : [Number(f.book.value)];
      sets = Array.from({length:variants},()=>ids.map(id=>({id,cards:book.deck()})));
      render();
      return;
    }
    const builder = getBuilder(), current = !!f.source.selectedIndex;
    for (const control of [f.level,f.meter,el('values'),el('roll'),el('vary')]) control.disabled=current;
    signature = current ? builder.meter : f.meter.value;
    const capacity = signature==='6/8' ? 3 : Number(signature[0]);
    for (const c of choices) c.input.disabled = c.span>capacity || (signature==="6/8" && c.value===16);
    const allowed = choices.filter(c=>c.input.checked && c.span<=capacity &&
      !(signature==='6/8' && c.value===16));
    const possible = allowed.some(c=>capacity%c.span===0);
    sets = [];
    if (current ? !builder.complete : !possible) {
      el('status').textContent = current ? 'Finish the bar in Rhythm Builder first.' :
        'Select a value that fills this meter. In 6/8 use quarters or eighths.';
      frame.srcdoc = '';
      el('print').disabled=true;
      return;
    }
    function bar() {
      if (current) return builder.items;
      const notes = [];
      for (let left=capacity; left>0;) {
        const pool = allowed.filter(c=>c.span<=left);
        const sounds = pool.filter(c=>!c.rest);
        const pick = sounds.length && Math.random()<0.55 ? sounds : pool;
        const {span,value,rest} = pick[Math.floor(Math.random()*pick.length)];
        notes.push({span,value,rest});
        left-=span;
      }
      return notes;
    }
    sets = Array.from({length:variants},()=>Array.from({length:Number(f.bars.value)},bar));
    render();
  }

  function render() {
    if (!sets.length) return;
    f.boxes.disabled = f.activity.value==="Color";
    const key = el('key').checked, mode=f.activity.value;
    const available=f.book.value.startsWith('course-') || (!f.book.value && mode!=='Compose');
    el('home-label').hidden=!available;
    const home=available && el('home').checked;
    el('speed-label').hidden=!home;
    const large=el('size').selectedIndex===1;
    const roomy=el('gap').selectedIndex===1;
    const perPage=large?(home?2:4):home||roomy?4:8;
    const a4=paper.value==='A4';
    const practice=bars=>window.rhythmHome.footer(bars,Number(el('speed').value));
    const beats = signature==='6/8' ? 2 : Number(signature[0]);
    const instructions = {
      Color:'Color one box for each beat with a new sound. Leave the others white.',
      Read:'Count aloud, then clap each rhythm twice. Circle the trickiest bar.',
      'Write counts':'Write the count under each note and rest. Then clap the bar.',
      Compose:'Draw your own rhythm in each empty bar. Play it for a friend.'
    };
    const titles={Color:'Color the beat',Read:'Clap and count','Write counts':'Crack the count code',Compose:'Be the composer'};
    const hats={Color:'artist',Read:'drum','Write counts':'detective',Compose:'guitar'};
    // The dice only land on one-beat rhythms, so 6/8 and composing pages get a drawing game.
    const extra=()=>mode==='Compose'?rhythmFun.draw('Album cover','Every hit needs a cover! Name your song and draw it.',['Song title: ____________________ &nbsp; By: ____________________']):
      signature==='6/8'?rhythmFun.draw('Gallop along','6/8 rocks and gallops. Draw two things that move to this beat.',['Beat 1','Beat 2']):
      rhythmFun.roll(beats,choices.some(c=>c.value===16&&c.input.checked)?'hard':'easy');
    function measure(items,index) {
      const blank = mode==='Compose' && !key;
      const notes = model.buildStaffNotesFromItems(items,signature,f.system.value==='blank'?'numbers':f.system.value);
      const marks = new Set();
      let at = 0;
      for (const n of notes) {
        if (!n.rest) marks.add(Math.floor(at*beats/(signature==='6/8'?3:beats)));
        if (!key && (mode==='Write counts'||f.system.value==='blank')) n.count='';
        at+=n.span;
      }
      const svg = blank ? '<div class="empty"></div>' :
        buildRhythmSvg(signature,[{notes}],{ink:'#111',beatTicks:rhythmFun.ticks(items,signature==='6/8'?3:beats,signature==='6/8'&&[1.5]),
          minWidth:items.some(n=>n.span===.25)?500:320}).svg.replace('#fffdf5','#fff');
      const boxes = mode==='Color'||f.boxes.checked ? '<div class="boxes">'+
        Array.from({length:beats},(_,i)=>'<span>'+(key && marks.has(i)?'✓':'')+'</span>').join('')+'</div>' : '';
      return '<article><b>'+index+'</b>'+svg+boxes+'</article>';
    }
    let html='', pages=0;
    sets.forEach((bars,v)=>{
      if (f.book.value) {
        for (const sheet of bars) {
          if(sheet.tool){
            html+=studioWorksheet(sheet,key);
            pages++;
            continue;
          }
          if(sheet.game!==undefined){
            html+=rhythmFun.gamePage(sheet,key,String.fromCharCode(65+v));
            pages++;
            continue;
          }
          const {id,cards}=sheet;
          if(perPage<8 && sheet.bars){
            for(let i=0;i<sheet.bars.length;i+=perPage){
              const subset=sheet.bars.slice(i,i+perPage);
              const part=course.page({...sheet,bars:subset},key,String.fromCharCode(65+v)+' · '+(1+i/perPage));
              html+=home?part.split(/<aside class="bonus"|<footer>/)[0]+practice(subset)+'</section>':part;
              pages++;
            }
            continue;
          }
          html+=sheet.level ? course.page(sheet,key,String.fromCharCode(65+v)) : book.page(id,cards,key,String.fromCharCode(65+v));
          pages++;
        }
        return;
      }
      for(let i=0;i<bars.length;i+=perPage) {
        pages++;
        html+='<section>'+rhythmFun.top('RHYTHM STUDIO · '+signature+' · '+String.fromCharCode(65+v)+' · '+(i/perPage+1)+
          (key?' · TEACHER '+(mode==='Compose'?'EXAMPLE':'KEY'):''),titles[mode],instructions[mode]+
          (f.hints.checked?' Tap your foot '+beats+' times per bar, even through rests.'+(signature==='6/8'?' Group eighths in threes.':''):''),hats[mode])+
          '<main>'+bars.slice(i,i+perPage).map((bar,j)=>measure(bar,home?j+1:i+j+1)).join('')+'</main>'+
          (home?practice(bars.slice(i,i+perPage).map(notes=>({notes,meter:signature})))+'</section>':
          extra()+rhythmFun.ways()+'</section>');
      }
    });
    el('status').textContent=pages+' page'+(pages===1?'':'s')+' · '+signature;
    el('print').disabled=true;
    const pageHeight=a4?1123:1056;
    frame.onload=async()=>{
      const doc=frame.contentDocument;
      await doc?.fonts?.load('16px Hand').catch(()=>{});
      if(doc!==frame.contentDocument)return;
      if(doc){doc.documentElement.style.setProperty('--preview',1);rhythmFun.fit(doc,pageHeight);}
      fitPreview();
      el('print').disabled=!sets.length;
    };
    frame.srcdoc=`<!doctype html><html lang="en"><title>Rhythm practice</title><style>
      @page{size:${paper.value} portrait;margin:.5in}
      body{margin:0;background:#e6e9eb;font:15px Arial;color:#111}
      section{background:white;padding:4%;max-width:720px;margin:10px auto}
      header,footer{font-weight:bold;padding:9px 0;border-bottom:2px solid}
      h1{font-size:24px;margin:12px 0}small{float:right;font:14px Arial}
      p{margin:5px 0}main{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0}
      article{position:relative;min-width:0;border:1px solid #aaa;border-radius:12px 8px 13px 7px/8px 12px 7px 11px;padding:4px 5px}
      article b{position:absolute;left:6px;top:4px;font-size:12px}
      svg,.empty{width:100%;height:97px;display:block;border-bottom:${f.guides.checked?'2px dotted #888':'none'}}
      .empty{background:linear-gradient(transparent 60%,black 60% 62%,transparent 62%);outline:1px dashed #aaa}
      .boxes{display:flex;margin:2px 5% 2px 16%;gap:3px}
      .boxes span{flex:1;border:1.5px solid;border-radius:7px;height:26px;text-align:center;line-height:26px}
      .studio>svg{height:auto;max-height:255px;margin:12px auto}
      .studio svg{border:none}
      .studio p{margin:12px 0}
      .studio .cells{display:flex;margin:10px 0 18px}
      .studio .cells div{flex:1;min-width:0;text-align:center;border:1px solid;padding:8px 0;min-height:42px;font-size:18px}
      .studio .cells div:only-child{min-height:140px}
      .studio .cells svg{height:140px}
      .studio footer{margin-top:24px}
      .home{border-top:2px solid;padding-top:6px}
      .home a{float:right;color:black;text-align:center;font-size:13px}
      .home svg{width:154px;height:154px;border:none}
      .home h3{margin:7px 0}
      .days{display:flex;margin:14px 0}
      .days div{border:1px solid;padding:8px;line-height:1.6;text-align:center;flex:1}
      .compose{height:70px;border:1px dashed;margin:10px 0 18px}
      .book{grid-template-columns:repeat(4,1fr);gap:8px}
      .book div{border:1.5px solid;border-radius:12px;text-align:center;padding:6px 0;font-size:14px}
      .book strong{display:block;line-height:21px}
      .book svg{height:104px;border:none;margin:auto}
      .cut{gap:0;border:1px dashed}
      .cut div{border:1px dashed;border-radius:0}
      section,article,.cells,.book>div,.home{break-inside:avoid}
      main:not(.book){grid-template-columns:${large?'1fr':'1fr 1fr'};gap:${roomy?22:9}px;margin:8px 0}
      article svg,.empty{height:${large?115:roomy?135:84}px}
      .book svg{height:${large?112:86}px}
      .book{gap:${roomy?14:8}px}.cut{gap:0}
      .studio .cells{margin-bottom:${roomy?25:16}px}
      ${el('ink').checked?'article,.book div,.compose{border-color:black} svg path[stroke="#9fb2a5"]{stroke:#666} svg path[stroke="#c7d2c8"]{stroke:#ccc}':''}
      ${rhythmFun.css(el('ink').checked)}
      @media screen{
        body{margin:0;padding:8px 0;zoom:var(--preview,1)}
        section{box-sizing:border-box;width:${a4?'210mm':'8.5in'};max-width:none;min-height:${a4?'297mm':'11in'};padding:.5in;margin:0 auto 14px;box-shadow:0 2px 6px #0002}
      }
      @media print{body{background:white}section{margin:0;padding:0;min-height:${a4?'271mm':'9.9in'};break-after:page}section:last-child{break-after:auto}}
    </style>${html}</html>`;
  }
  form.onchange = ({target})=>{
    if(target===el('zoom')){fitPreview();return;}
    if(target===nameBox)return;
    if(target===f.level) preset();
    if(target.closest('fieldset')) f.level.value='Custom';
    if(target===f.book || target===f.meter || target===f.source || target===f.level || target===f.bars || target.closest('fieldset')) generate();
    else render();
  };
  el('roll').onclick=()=>generate();
  el('vary').onclick=()=>generate(2);
  el('home').onchange=el('speed').onchange=el('key').onchange=render;
  el('print').onclick=()=>frame.contentWindow.print();
  function refresh(){
    if(!sets.length || (!f.book.value && (f.source.selectedIndex || sets[0][0]?.tool))) generate();
  }
  refresh.studio=sheet=>{
    snapshot=sheet;
    studioOption.hidden=false;
    studioOption.textContent=sheet.tool==='fruit'?'My fruit basket':'Studio · '+sheet.tool;
    f.book.value='studio';
    el('key').checked=false;
    generate();
  };
  return refresh;
};

// A fixed studio snapshot stays unchanged while the teacher checks the key.
function studioWorksheet(sheet,key) {
  const {tool,meter,lanes,options,pieces,groups,review,pattern}=sheet;
  const fun=window.rhythmFun;
  const total=meter==='6/8'?3:meter.endsWith('/8')?Number(meter.split('/')[0])/2:Number(meter.split('/')[0]);
  // Skip a beat tick where a note already starts, or it peeks out from behind the notehead.
  const score = (rows=lanes) => buildRhythmSvg(meter,rows,{...options,ink:'#111',
    beatTicks:options?.beatTicks?fun.ticks(rows[0].notes,total,Array.isArray(options.beatTicks)&&options.beatTicks):false}).svg.replace('#fffdf5','#fff')
    .replace('<svg ','<svg style="max-height:'+(rows.length>1?rows.length*72:tool==='fruit'?120:140)+'px" ');
  const boxes = (values,starts=[],kind='cells') => '<div class="'+kind+'">'+values.map((v,i)=>
    (starts.includes(i)?'<div style="border-left-width:3px">':'<div>')+v+'</div>').join('')+'</div>';
  const blank = '_____';
  let title, prompt, work, hat, extra;
  if(tool==='fruit'){
    title='Smoothie stand';
    hat='chef';
    prompt='Today’s smoothie has four beats! Color the fruit and say the names in time. Write the claps under each one. An empty plate means shh!';
    const claps=sheet.fruit.map(f=>f.notes.filter(n=>!n.rest).length);
    work=boxes(sheet.fruit.map((f,i)=>'<svg class="art" viewBox="0 0 100 90" style="width:140px;height:126px" fill="none">'+rhythmInk.fruits[f.id]()+'</svg><br>'+f.syllables.join(' · ')+'<p>'+(key?claps[i]:blank)+' claps</p>'))+score()+
      '<h3>Each clap costs 1 coin. This smoothie costs '+(key?claps.reduce((a,b)=>a+b,0):blank)+' coins.</h3>';
    extra=fun.draw('Mix your own smoothie','Draw one fruit or empty plate per beat. Give it a silly name, then clap the recipe. Name: _______________',['1','2','3','4']);
  } else if(tool==='pyramid'){
    const treat=sheet.treat;
    title=treat==='pizza'?'Pizza party!':'Cookie party!';
    hat='chef';
    prompt='Order up! One whole '+treat+' lasts four beats. Color the slices each guest ate, then write how many beats they munched.';
    const tasks=[...new Set([1,Math.max(1,pieces/2),pieces])];
    work=score()+boxes(tasks.map((n,i)=>fun.pie(pieces,{shade:key?n:0,treat})+'Guest '+(i+1)+' ate '+n+' of '+pieces+
      '<p>'+(key?fun.frac(4*n/pieces):blank)+' beats</p>'))+
      '<h3>Chef’s puzzle: cut every slice in half. Now there are '+(key?pieces*2:blank)+' slices. Each one = '+(key?fun.frac(2/pieces):blank)+' beats.</h3>';
    extra=fun.toppingPizza(treat);
  } else if(tool==='meter'){
    title='All aboard the '+meter+' train';
    hat='engineer';
    const unit=meter.endsWith('/4')?2:1;
    const sizes=groups.map(g=>g*unit);
    const count=sizes.reduce((a,b)=>a+b,0);
    prompt='Every seat needs an eighth note. Draw the missing riders, then clap the train. Clap louder on the first seat of each car!';
    work=score();
    for(const gap of new Set([1,Math.ceil(count/2),count]))
      work+='<h3>Missing riders: '+(key?gap:blank)+'</h3>'+fun.train(Array.from({length:count},(_,i)=>i<count-gap||key?'♪':''),sizes);
    const animals={1:'bear',2:'ti-ger',3:'el-e-phant',4:'al-li-ga-tor'};
    const kinds=[...new Set(sizes)].sort();
    extra=fun.draw('Animal passengers','Give each car an animal with one sound for every seat. Draw them and chant the whole train!',
      sizes.map((n,i)=>'Car '+(i+1)+' · '+n+' sounds'+(i===sizes.indexOf(n)&&animals[n]&&kinds.length<5?'<br>like '+animals[n]:'')));
  } else if(tool==='grooves'){
    title='Garage band';
    hat='drum';
    prompt='Beatbox each part on its own, then split into teams and stack them up. Copy the beat into the grid: X for a hit, a dash for silence.';
    const steps=4*sheet.subdivisions;
    const sounds={'hi-hat':'tss',snare:'kah',kick:'boom'};
    work=score()+lanes.map(l=>{
      let at=0;
      const hits=new Set();
      for(const n of l.notes){if(!n.rest)hits.add(Math.round(at*steps/4));at+=n.span;}
      const say=sounds[l.name?.toLowerCase()];
      return '<strong>'+l.name+(say?' says “'+say+'”':'')+'</strong>'+boxes(Array.from({length:steps},(_,i)=>key?(hits.has(i)?'X':'–'):''),[0,1,2,3].map(i=>i*sheet.subdivisions));
    }).join('');
    extra=fun.bonus('Name your band','Design the logo on the big drum, then color your kit.','<div class="band">'+fun.drumKit()+'<div><p>We are</p><p>______________________</p><p>Our first hit song is</p><p>______________________</p></div></div>');
  } else if(tool==='dots'){
    title='The case of the stretchy notes';
    hat='detective';
    prompt='Some notes got stretched! Clap the bar, then measure each note on the tape. Draw a line between tied notes.';
    const notes=lanes[0].notes;
    const owners=[];
    let voice=0;
    notes.forEach((n,i)=>{
      if(!notes[i-1]?.tieToNext)voice++;
      for(let j=0;j<Math.round(n.span*4);j++)owners.push(n.rest?'–':voice);
    });
    work=score()+boxes(notes.map((n,i)=>'Suspect '+(i+1)+'<p>'+(key?fun.frac(n.span):blank)+' beat'+(n.span>1||!key?'s':'')+'</p>'))+
      '<h3>Measuring tape</h3><p>Four squares make one beat. Color the squares each sound fills, with a new color for every sound. Tied notes share one color. Leave rests white.</p>'+
      boxes(owners.map(o=>key?o:''),[],'ribbon')+
      '<h3>How many sounds did you hear? '+(key?notes.filter((n,i)=>!n.rest&&!notes[i-1]?.tieToNext).length:blank)+'</h3>';
    extra=fun.draw('Wanted poster','Copy the bar so everyone can catch it. Show every dot and tie. Then draw the stretchiest note you can imagine.',['WANTED: this rhythm','Reward: ______________']);
  } else {
    title='Echo cave';
    hat='explorer';
    const targets=review?.missed.length?review.missed:pattern;
    prompt=review?.missed.length?'A few claps got lost in the cave! Practice the missing ones alone, then put them back into the full rhythm.':
      review?.extra?'Shh, the cave heard extra claps! Leave the spaces silent and try again.':'Clap into the cave twice. Then cover the rhythm and echo it from memory.';
    const focus=lanes[0].notes.map(n=>({...n}));
    let at=0;
    for(const n of focus){
      const hit=targets.some(t=>Math.abs(t-at)<.001);
      n.rest=!hit;
      n.count=hit?n.count:'';
      at+=n.span;
    }
    work='<h3>1 · Find these claps</h3>'+score([{notes:focus}])+
      '<h3>2 · Echo the full rhythm</h3>'+score()+'<h3>3 · Mark the beats where you found a clap</h3>'+
      boxes([0,1,2,3].map(i=>'Beat '+(i+1)+'<p>'+(key&&targets.some(t=>Math.floor(t)===i)?'X':blank)+'</p>'));
    extra=fun.draw('Trick the cave','Draw a new rhythm. Clap it for a partner. Can they echo it back?',['My rhythm','What lives in the cave?']);
  }
  return `<section class="studio">${fun.top('RHYTHM STUDIO · '+meter+' · '+sheet.bpm+' BPM'+(key?' · TEACHER KEY':''),title,prompt,hat)}
    ${work}${extra}${fun.ways()}</section>`;
}
