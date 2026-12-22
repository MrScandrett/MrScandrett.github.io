(() => {
  const N = window.MusicNotation, G = window.SightGen, prefs = PracticeSettings.read();
  const panel = document.createElement('dialog');
  panel.id = 'sr-panel';
  panel.setAttribute('aria-label','Sight-reading');
  panel.innerHTML = `
    <div class="sr-row"><strong>Sight-reading</strong><button id="sr-sync" hidden>Use trainer level</button><button id="sr-close">Back to practice</button></div>
    <div class="sr-row">
      <select id="sr-level" aria-label="Reading level"></select>
      <select id="sr-piece" aria-label="Excerpt"></select>
      <select id="sr-key" aria-label="Key"></select>
      <select id="sr-scale" aria-label="Major or minor"><option value="mix">Major or minor</option><option value="major">Major</option><option value="minor">Minor</option></select>
      <select id="sr-clef" aria-label="Clef"><option value="treble">Treble</option><option value="bass">Bass</option></select>
      <select id="sr-hand" aria-label="Hands"><option value="both">Both hands</option><option value="treble">Right hand</option><option value="bass">Left hand</option></select>
      <button id="sr-new">New phrase</button>
    </div>
    <small id="sr-tip"></small>
    <div id="sr-paper" tabindex="0" aria-label="Scrollable score"><svg role="img"></svg></div>
    <div class="sr-row">
      <button id="sr-play">Play</button><button id="sr-again">Retry</button>
      <label><input id="sr-bpm" type="number" min="40" max="180"> BPM</label>
      <label><input id="sr-count" type="checkbox" checked> Count in</label>
      <label><input id="sr-loop" type="checkbox"> Loop</label>
      <select id="sr-aids" aria-label="Reading aids"><option>Auto fade</option><option>Names + colors</option><option>Colors only</option><option>Plain score</option><option>Names only</option></select>
    </div>
    <div class="sr-row sr-inputs">
      <select id="sr-mode" aria-label="Performance mode"><option value="wait">Wait for notes</option><option value="time">Play in time</option></select>
      <select id="sr-instrument" aria-label="Virtual instrument"><option value="pads">Note buttons</option><option value="piano">Piano</option><option value="guitar">Guitar</option><option value="bells">Desk bells</option></select>
      <button id="sr-perform" hidden>Start take</button>
      <button id="sr-mic" aria-pressed="false">Microphone</button><button id="sr-midi" aria-pressed="false">MIDI</button>
    </div>
    <output id="sr-result" aria-live="polite"></output>
    <div class="sr-row" id="sr-keys"></div>
    <details id="sr-details" hidden><summary>Note-by-note feedback</summary><ol id="sr-rows"></ol></details>
    <small id="sr-help"></small>
    <div class="sr-row"><small>Mic reads one concert pitch at a time. Audio stays on this device.</small>
    <a id="sr-send" href="fake-book.html#handoff=1" target="_blank" rel="noopener">Melody in Fake Book ↗</a></div>`;
  document.getElementById('trainer').append(panel);
  const el = name => document.getElementById('sr-'+name);
  const names = ['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
  const fifths = [0,-5,2,-3,4,-1,6,1,-4,3,-2,5];
  const levels = ['Single note','Steps, skips & repeats','Four-bar melodies','Children’s songs','Grand staff','Independent voices','Classical excerpts','Harmony & syncopation'];
  const tips = ['Find the note, then play it once.','Look ahead for a repeat or a jump across a space.',
    'Count four beats in each measure. Keep the pulse through the half notes.',
    'Sing the opening, then play the four bars.','Hold each bass note while the melody moves.',
    'Notice where one hand moves while the other holds.','Shape the melody in four-bar phrases.',
    'Count the offbeats over the moving bass. Follow I – vi – V – I.'];
  // Scale degrees in 4/4. Unmarked notes are quarters.
  const pieces = {
    3: [
      ['Mary Had a Little Lamb','3212 333h 222h 355h','1511'],
      ['Twinkle, Twinkle','1155 665h 4433 221h','1415'],
      ['Hot Cross Buns','321h 321h 1e1e1e1e2e2e2e2e 321h','1111']
    ],
    6: [
      ['Beethoven · Ode to Joy','3345 5432 1123 3d2e2h','1515'],
      ['Beethoven · Ode to Joy, answer','3345 5432 1123 2d1e1h','1511'],
      ['Mozart · Ah vous dirai-je, maman, theme','1155 665h 4433 221h','1415']
    ]
  };
  const durations = {q:1,h:2,w:4,e:.5,d:1.5};
  const label = n => n.replace('b','♭').replace('#','♯');
  el('key').add(new Option('Any key',-1));
  names.forEach((name,i)=>el('key').add(new Option(label(name),i)));
  // Levels from G.FIRST up are composed by sight-gen.js, new every time.
  levels.push(...G.LEVELS.map(l=>l.title));
  tips.push(...G.LEVELS.map(l=>l.tip));
  for(const [title,from,to] of [['First steps',0,G.FIRST],['A new piece every time',G.FIRST,levels.length]]) {
    const group=document.createElement('optgroup');
    group.label=title;
    for(let i=from;i<to;i++) group.append(new Option((i+1)+' · '+levels[i],i));
    el('level').append(group);
  }
  el('key').value = prefs.tonic || 0;
  el('bpm').value = prefs.tempo || 80;
  el('clef').value = prefs.clef === 'bass' ? 'bass' : 'treble';
  el('level').selectedIndex = prefs.sightLevel ?? ([1,1,2][prefs.level] ?? 0);
  const level = ()=>+el('level').value;
  const bpm = ()=>Math.max(40,Math.min(180,Math.round(+el('bpm').value||80)));
  const msg = text => el('result').textContent=text;
  const voices = new Set();
  let audio, stream, frame, access, generation=0, animation, playing=false;
  // `music` is the whole piece from sight-gen.js; `notes` is what the student plays of it.
  let music, view, tonic, score, notes, bars, harmony, index, errors, passes;
  function configure() {
    const l=level(), own=G.LEVELS[l-G.FIRST], grand=own ? Boolean(own.hands) : [4,5,7].includes(l);
    el('hand').hidden=!grand;
    el('clef').hidden=grand;
    el('piece').hidden=!pieces[l];
    el('scale').hidden=!own || own.minor!==undefined;
    el('piece').replaceChildren(...(pieces[l]||[]).map(([title],i)=>new Option(title,i)));
    el('new').textContent=pieces[l]?'Next excerpt':'New phrase';
    el('tip').textContent=tips[l];
    generate();
  }
  function generate() {
    const l=level(), chosen=+el('key').value, grand=!el('hand').hidden;
    if(l>=G.FIRST) return compose(l,chosen);
    const near=names.map((_,i)=>i).filter(i=>Math.abs(fifths[i])<4), key=tonic=chosen<0 ? near[Math.floor(Math.random()*near.length)] : chosen;
    const tune=pieces[l]?.[+el('piece').value];
    const pick=a=>a[Math.floor(Math.random()*a.length)];
    const scale=octave=>N.spellPattern(names[key]+octave,[0,2,4,5,7,9,11,12],[0,1,2,3,4,5,6,7]);
    const octave=grand ? (key>=8?3:4) : el('clef').value==='bass' ? (key>=5?2:3) : (key>=8?3:4);
    const upper=scale(octave), lower=scale(octave-1);
    score=[];
    function part(text, pitches, clef) {
      let at=0;
      for(const [,degree,code] of text.matchAll(/([1-8])([hwed]?)/g)) {
        const name=pitches[degree-1], len=durations[code||'q'];
        score.push({name,pitch:N.parsePitch(name),clef,at,len,code:code||'q'});
        at+=len;
      }
      return at/4;
    }
    let melody, bass;
    if(tune) melody=tune[1];
    else if(l===0) melody=pick([1,2,3,4,5])+'w';
    else if(l<=2) {
      let d=pick([1,2,3,4,5]);
      melody=Array.from({length:l===1?2:4},()=>pick(l===1?['qqqq']:['qqh','hqq','qqqq','eeqqq']).split('').map(code=>{
        const token=d+(code==='q'?'':code);
        d=pick([0,-1,1,-2,2].map(step=>d+step).filter(n=>n>=1&&n<=(l===1?5:8)));
        return token;
      }).join('')).join(' ');
    } else if(l===4) {
      melody=pick(['123h 4321 2234 321h','353h 654h 5432 131h']);
      bass='1w 4w 5w 1w';
    } else if(l===5) {
      melody=pick(['3h54 6h4h 5432 1w','513h 4h65 2h43 311h']);
      bass='135h 464h 5h72 1351';
    } else {
      melody=pick(['3d5e65 6e78e6h 5d4e32 3e2e1h1','5e32e3h 6d7e86 7e6e5h2 3d2e1h']);
      bass='1353 6131 5727 1351';
    }
    bars=part(melody,upper,grand?'treble':el('clef').value);
    if(grand) part(bass,lower,'bass');
    const roots=tune?.[2] || (grand?(l===7?'1651':'1451'):'1'.repeat(bars));
    harmony=[...roots].map(d=>upper[d-1].slice(0,-1).replace('♭','b').replace('♯','#')+(d==='6'?'m':''));
    music=G.finish({level:l,tonic:key,home:label(names[key]),minor:false,key:fifths[key],grand,clef:grand?'treble':el('clef').value,notes:score,
      bars:Array.from({length:bars},(_,i)=>({at:i*4,len:4,meter:'4/4',beats:[1,1,1,1]}))});
    prepare();
  }
  function compose(l,chosen) {
    music=G.make(l-G.FIRST,{tonic:chosen<0?null:chosen,scale:el('scale').value,clef:el('clef').value});
    tonic=music.tonic;
    bars=music.bars.length;
    score=music.notes;
    // The Fake Book takes a 4/4 melody in a major key.
    const {t}=music.parts[0], roots={I:0,ii:1,IV:3,V:4,vi:5};
    harmony=!music.minor && music.harmony && !music.rests.length && music.bars.every(b=>b.meter==='4/4') ? music.harmony.map(c=>{
      const d=t+roots[c], a=window.NotationGen.keyOf(d,music.key);
      return window.NotationGen.letter(d)+(a>0?'#':a<0?'b':'')+(c==='ii'||c==='vi'?'m':'');
    }) : null;
    prepare();
  }
  function prepare() {
    el('send').hidden=!harmony;
    const hand=el('hand').hidden?'both':el('hand').value;
    notes=score.filter(n=>hand==='both'||n.clef===hand).sort((a,b)=>a.at-b.at);
    const keys=[...new Set(notes.map(n=>n.name))];
    if(level()===0) {
      const root=names[tonic]+(el('clef').value==='bass'?(tonic>=5?2:3):(tonic>=8?3:4));
      keys.splice(0,keys.length,...N.spellPattern(root,[0,2,4,5,7],[0,1,2,3,4]));
    }
    keys.sort((a,b)=>N.parsePitch(a).midi-N.parsePitch(b).midi);
    keyNames=keys;
    renderInstrument();
    modeHelp();
    passes=0;
    retry();
  }
  function follow(at) {
    const paper=el('paper'), svg=paper.querySelector('svg'), x=view.x(at);
    el('marker').setAttribute('x',x-13);
    const matrix=svg.getScreenCTM();
    if(!matrix) return;
    const px=x*matrix.a+matrix.e-paper.getBoundingClientRect().left+paper.scrollLeft;
    if(px<paper.scrollLeft+16 || px>paper.scrollLeft+paper.clientWidth-42) paper.scrollLeft=Math.max(0,px-paper.clientWidth*.3);
  }
  function draw() {
    const aids=el('aids').selectedIndex || Math.min(3,passes+1);
    const svg=el('paper').querySelector('svg');
    view=G.svg(music,{names:aids===1||aids===4,colors:aids<3,hand:el('hand').hidden?'both':el('hand').value});
    svg.setAttribute('viewBox','0 0 '+view.width+' '+view.height);
    svg.style.minWidth=view.width*.88+'px';
    svg.style.maxWidth=view.width*1.32+'px';
    svg.setAttribute('aria-label',view.label);
    svg.innerHTML='<rect id="sr-marker" y="10" width="26" height="'+(view.height-22)+'" rx="6" fill="#f8c13d66"/>'+view.html;
    if(index<notes.length) follow(notes[index].at);
    else el('marker').setAttribute('visibility','hidden');
  }
  let take=null, keyNames=[];
  const held=new Map(), live=new Map();
  const pitchName=m=>['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][m%12]+(Math.floor(m/12)-1);
  function light(m,on) {
    el('keys').querySelectorAll('[data-pitch="'+m+'"]').forEach(b=>b.classList.toggle('sr-down',on));
  }
  function release(id,time=performance.now()) {
    const hit=held.get(id);
    if(!hit) return;
    hit.end=time;
    held.delete(id);
    if(![...held.values()].some(h=>h.midi===hit.midi)) light(hit.midi,false);
    live.get(id)?.();
    live.delete(id);
  }
  function attack(id,midi,time=performance.now(),velocity) {
    if(playing || !panel.open) return;
    release(id,time);
    const hit={midi,time,velocity};
    held.set(id,hit);
    light(midi,true);
    if(take) {
      if(time>=take.zero-take.window && time<take.end) take.hits.push(hit);
    } else if(el('mode').value==='wait') check(midi);
  }
  function virtual(id,midi) {
    if(playing) return;
    attack(id,midi);
    if(stream) return;
    const ctx=context(), t=ctx.currentTime, osc=ctx.createOscillator(), gain=ctx.createGain();
    const kind=el('instrument').value;
    osc.frequency.value=440*2**((midi-69)/12);
    osc.type=kind==='bells'?'sine':'triangle';
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.15,t+.008);
    gain.gain.exponentialRampToValueAtTime(.001,t+(kind==='guitar'?1.4:kind==='bells'?2.2:5));
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    live.set(id,()=>{
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0,ctx.currentTime,.025);
      osc.stop(ctx.currentTime+.15);
    });
  }
  function renderInstrument() {
    const root=el('keys'), kind=el('instrument').value;
    root.replaceChildren();
    root.dataset.kind=kind;
    function key(midi,text,parent=root) {
      const b=document.createElement('button');
      b.textContent=text;
      b.dataset.pitch=midi;
      b.setAttribute('aria-label',text);
      b.onpointerdown=e=>{
        if(e.button!==0) return;
        b.setPointerCapture(e.pointerId);
        virtual('p'+e.pointerId,midi);
      };
      b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>release('p'+e.pointerId);
      b.onkeydown=e=>{
        if(!['Space','Enter'].includes(e.code)) return;
        e.preventDefault();
        if(!e.repeat) virtual('k'+midi,midi);
      };
      b.onkeyup=e=>{if(['Space','Enter'].includes(e.code)) release('k'+midi);};
      b.onblur=()=>release('k'+midi);
      b.onclick=e=>{
        if(e.detail!==0) return;
        virtual('a'+midi,midi);
        setTimeout(()=>release('a'+midi),220);
      };
      parent.append(b);
      return b;
    }
    const pitches=keyNames.map(n=>N.parsePitch(n).midi);
    if(kind==='piano') {
      const row=document.createElement('div');
      row.className='sr-piano';
      root.append(row);
      let white=0;
      for(let m=Math.floor(pitches[0]/12)*12;m<=Math.ceil(pitches.at(-1)/12)*12;m++) {
        const black=[1,3,6,8,10].includes(m%12);
        const b=key(m,pitchName(m),row);
        if(black) {
          b.className='sr-black';
          b.style.left='calc('+white+' * var(--sr-width) - 15px)';
        } else white++;
      }
      row.style.setProperty('--sr-width','max(44px, '+100/white+'%)');
    } else if(kind==='guitar') {
      const board=document.createElement('div');
      board.className='sr-guitar';
      root.append(board);
      const last=Math.max(8,pitches.at(-1)-64);
      board.style.gridTemplateColumns='repeat('+(last+1)+',minmax(44px,1fr))';
      for(let f=0;f<=last;f++) {
        const mark=document.createElement('span');
        mark.textContent=f||'Open';
        board.append(mark);
      }
      [64,59,55,50,45,40].forEach((open,i)=>{
        for(let f=0;f<=last;f++) {
          const b=key(open+f,pitchName(open+f),board);
          if(!f) b.setAttribute('data-open','');
          b.setAttribute('aria-label','String '+(i+1)+', fret '+f+', '+b.textContent);
        }
      });
    } else {
      keyNames.forEach((n,i)=>{
        const b=key(pitches[i],label(n));
        if(kind==='bells') b.style.setProperty('--bell',N.solfegeColors['CDEFGAB'.indexOf(n[0])]);
      });
    }
  }
  function report(r) {
    const remaining=r.hits.slice();
    let correct=0, timely=0, heldWell=0;
    const touch={soft:[],loud:[]};
    const rows=notes.map(n=>{
      const target=r.zero+n.at*r.beat;
      const near=remaining.filter(h=>Math.abs(h.time-target)<=r.window);
      const closest=list=>list.sort((a,b)=>Math.abs(a.time-target)-Math.abs(b.time-target))[0];
      const hit=closest(near.filter(h=>h.midi===n.pitch.midi))||
        closest(near.filter(h=>!notes.some(other=>other.pitch.midi===h.midi &&
          Math.abs(h.time-r.zero-other.at*r.beat)<=r.window)));
      const title='Bar '+(1+n.bar)+' · '+label(n.name);
      if(!hit) return title+' — missed';
      remaining.splice(remaining.indexOf(hit),1);
      if(hit.midi!==n.pitch.midi) return title+' — played '+pitchName(hit.midi);
      correct++;
      if(hit.velocity) touch[G.loudness(music,n.at)<.55?'soft':'loud'].push(hit.velocity);
      const offset=Math.round(hit.time-target);
      const diff=Math.round((hit.end??r.end)-hit.time-n.hold*r.beat);
      const inTime=Math.abs(offset)<=Math.min(100,r.beat*.2);
      const lengthOK=Math.abs(diff)<=Math.max(100,n.len*r.beat*.25);
      if(inTime) timely++;
      if(lengthOK) heldWell++;
      return title+' — '+(inTime?'on time':Math.abs(offset)+' ms '+(offset<0?'early':'late'))+
        ', '+(lengthOK?'good length':Math.abs(diff)+' ms '+(diff<0?'short':'long'));
    });
    msg(correct+'/'+notes.length+' pitches · '+timely+' on time · '+heldWell+' good lengths · '+remaining.length+' extra'+dynamicsHeard(touch));
    el('details').hidden=false;
    el('details').open=false;
    el('rows').replaceChildren(...rows.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
    window.SheetMusicTrainer?.recordActivity('timed',correct,notes.length + remaining.length,'sight:'+level());
    if(correct===notes.length && !remaining.length) passes++;
  }
  // A MIDI keyboard says how hard each key was struck.
  function dynamicsHeard({soft,loud}) {
    if(soft.length<3 || loud.length<3) return '';
    const mean=list=>list.reduce((a,b)=>a+b,0)/list.length;
    return mean(loud)-mean(soft)>=10 ? ' · dynamics clear' : ' · make the loud and soft parts more different';
  }
  function endTake() {
    if(take) cancelAnimationFrame(take.frame);
    take=null;
    [...held.keys()].forEach(id=>release(id));
    el('perform').textContent='Start take';
  }
  function modeHelp() {
    const timed=el('mode').value==='time';
    el('perform').hidden=!timed;
    el('loop').closest('label').hidden=timed;
    el('help').textContent=timed?
      'Start a take and hold each note for its written length. One pass, no loop. Use headphones with the mic. Timing includes device latency.':
      'Play the gold column in either order. The score waits for the right pitches. Hold or tap the keys below.';
  }
  // Every click of a take: the count-in (if wanted), then each beat of each bar.
  const beats=()=>[...(el('count').checked?G.countIn(music):[]),...music.pulses.map(p=>({at:p.at,accent:!p.beat}))];
  // "Get ready · 3" before the start, then the bar and beat.
  function place(clicks,pos) {
    const now=clicks.findLastIndex(c=>c.at<=pos+1e-6);
    if(pos<0) return 'Get ready · '+(clicks.findIndex(c=>c.at>=0)-Math.max(0,now));
    const {bar,beat}=G.where(music,pos);
    return 'Bar '+bar+' · Beat '+beat;
  }
  function perform() {
    if(take) { retry(); msg('Take stopped.'); return; }
    if(el('mic').getAttribute('aria-pressed')==='true' && !el('hand').hidden && el('hand').value==='both') {
      msg('Select one hand for microphone timing. MIDI supports both hands.');
      return;
    }
    retry();
    const ctx=context(), beat=1000*G.quarter(music,bpm()), clicks=beats();
    const zero=performance.now()+150-beat*clicks[0].at;
    const r=take={zero,beat,end:zero+music.total*beat,hits:[],window:beat*.45};
    const origin=ctx.currentTime+.15;
    for(const c of clicks) sound(c.accent?91:84,(c.at-clicks[0].at)*beat/1000,.055,origin);
    el('perform').textContent='Stop take';
    let previous;
    function tick() {
      if(take!==r) return;
      const t=performance.now(), pos=(t-zero)/beat;
      if(t>=r.end) {
        for(const h of r.hits) if(h.end===undefined) h.end=r.end;
        silence();
        report(r);
        el('marker').setAttribute('visibility','hidden');
        return;
      }
      const text=place(clicks,pos);
      if(text!==previous) msg(previous=text);
      if(pos>=0) follow(Math.min(pos,music.total-.35));
      r.frame=requestAnimationFrame(tick);
    }
    tick();
  }
  function silence() {
    endTake();
    cancelAnimationFrame(animation);
    playing=false;
    el('play').textContent='Play';
    voices.forEach(v=>v.stop());
    voices.clear();
  }
  function retry() {
    silence();
    el('details').hidden=true;
    index=errors=0;
    score.forEach(n=>n.done=n.slipped=false);
    el('paper').scrollLeft=0;
    msg('Read the gold column. '+(el('aids').selectedIndex===0?['Names and colors','Colors only','Plain score'][Math.min(2,passes)]+' · A clean pass fades aids on retry.':''));
    if(el('mode').value==='time') msg('Press Start take when ready.');
    draw();
  }
  function check(midi) {
    if(playing || index>=notes.length) return;
    const at=notes[index].at;
    const targets=notes.filter(n=>!n.done && n.at===at);
    const hit=targets.find(n=>n.pitch.midi===midi);
    if(!hit) {
      errors++;
      targets.forEach(n=>n.slipped=true);
      const nearest=targets.reduce((a,b)=>Math.abs(a.pitch.midi-midi)<Math.abs(b.pitch.midi-midi)?a:b);
      msg('Try '+(midi<nearest.pitch.midi?'higher.':'lower.'));
      return;
    }
    hit.done=true;
    while(notes[index]?.done) index++;
    draw();
    if(index===notes.length) {
      window.SheetMusicTrainer?.recordActivity('reading',Number(!errors),1);
      // The skill counts notes found first time, so one slip in a long piece isn't the whole piece.
      window.SheetMusicTrainer?.recordRound('sight:'+level(),notes.filter(n=>!n.slipped).length,notes.length);
      if(!errors) passes++;
      msg('Complete · '+notes.length+' notes · '+errors+' retries.');
    } else msg(label(hit.name)+' ✓ · '+notes.filter(n=>n.done).length+' of '+notes.length);
  }
  function context() {
    audio ||= window.AudioKit.context();
    audio.resume().catch(()=>msg('Allow audio playback and try again.'));
    return audio;
  }
  function sound(midi,delay,length,origin,level=.13) {
    const ctx = context(), t = (origin ?? ctx.currentTime+.03)+delay;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = 440*2**((midi-69)/12);
    osc.type = 'triangle';
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(level,t+.01);
    gain.gain.exponentialRampToValueAtTime(.0001,t+length);
    osc.connect(gain).connect(ctx.destination);
    voices.add(osc);
    osc.onended = ()=>voices.delete(osc);
    osc.start(t);
    osc.stop(t+length);
  }
  // Normalized autocorrelation. Use the first strong peak, then refine its lag.
  function detect(samples,rate) {
    let energy=0;
    const size = samples.length/2;
    for(let i=0;i<size;i++) energy+=samples[i]**2;
    if(energy/size<.000025) return null;
    let prev=NaN, prior=NaN;
    for(let lag=Math.floor(rate/1800);lag<Math.min(size,rate/65);lag++) {
      let dot=0, power=0;
      for(let i=0;i<size;i++) {
        dot+=samples[i]*samples[i+lag];
        power+=samples[i+lag]**2;
      }
      const r=dot/Math.sqrt(energy*power);
      if(prev>.88 && prev>prior && prev>=r) {
        const period=lag-1+.5*(prior-r)/(prior-2*prev+r);
        return Math.round(69+12*Math.log2(rate/period/440));
      }
      prior=prev;
      prev=r;
    }
    return null;
  }
  function disconnect() {
    generation++;
    clearTimeout(frame);
    stream?.getTracks().forEach(t=>t.stop());
    stream=null;
    if(access) {
      access.onstatechange=null;
      for(const input of access.inputs.values()) input.onmidimessage=null;
      access=null;
    }
    for(const id of ['mic','midi']) el(id).setAttribute('aria-pressed','false');
    silence();
  }
  async function connect(id) {
    const active=el(id).getAttribute('aria-pressed')==='true';
    disconnect();
    draw();
    if(active) return msg('Input off. Tap the notes to continue.');
    const token=generation;
    el(id).setAttribute('aria-pressed','true');
    msg('Waiting for permission…');
    try {
      if(id==='midi') {
        const devices=await navigator.requestMIDIAccess();
        if(token!==generation) return;
        access=devices;
        access.onstatechange=()=>{
          for(const input of devices.inputs.values()) input.onmidimessage=({data})=>{
            if(token!==generation) return;
            const command=data[0]&240, id=input.id+':'+(data[0]&15)+':'+data[1];
            if(command===144 && data[2]>0) attack(id,data[1],undefined,data[2]);
            else if(command===128 || command===144) release(id);
          };
          msg(devices.inputs.size?'MIDI ready. Play the marked note.':'Connect a MIDI keyboard or tap the notes.');
        };
        access.onstatechange();
        return;
      }
      const ctx=context();
      const source=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,noiseSuppression:false,echoCancellation:false}});
      if(token!==generation) return source.getTracks().forEach(t=>t.stop());
      stream=source;
      const analyser=ctx.createAnalyser();
      analyser.fftSize=ctx.sampleRate>64000?8192:4096;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data=new Float32Array(analyser.fftSize);
      let last=null,count=0,current=null,changed=0;
      msg('Listening. Hold each note briefly, then release.');
      function poll() {
        analyser.getFloatTimeDomainData(data);
        const note=detect(data,ctx.sampleRate);
        if(note!==last) changed=performance.now()-500*analyser.fftSize/ctx.sampleRate;
        count=note===last?count+1:1;
        last=note;
        if(count===2 && note!==current) {
          release('mic',changed);
          current=note;
          if(note!==null) attack('mic',note,changed);
        }
        frame=setTimeout(poll,28);
      }
      poll();
    } catch {
      if(token!==generation) return;
      disconnect();
      msg('Input unavailable. Check device permissions or use the note buttons.');
    }
  }
  el('mode').onchange=()=>{retry();modeHelp();};
  el('perform').onclick=perform;
  el('instrument').onchange=()=>{silence();renderInstrument();draw();msg('Instrument changed.');};
  el('mic').onclick=()=>connect('mic');
  el('midi').onclick=()=>connect('midi');
  el('play').onclick=()=>{
    if(playing) { silence(); draw(); msg('Playback stopped.'); return; }
    disconnect();
    const ctx=context(), beat=G.quarter(music,bpm()), length=music.total*beat, clicks=beats();
    const zero=ctx.currentTime+.07-clicks[0].at*beat;
    playing=true;
    el('play').textContent='Stop';
    el('paper').scrollLeft=0;
    el('marker').removeAttribute('visibility');
    follow(0);
    for(const c of clicks) if(c.at<0) sound(c.accent?88:81,c.at*beat,.09,zero);
    let scheduled=0, last;
    function schedule() {
      for(const n of notes) sound(n.pitch.midi,n.at*beat,n.hold*beat*.94,zero+scheduled*length,(n.artic==='accent'?.27:.2)*G.loudness(music,n.at));
      scheduled++;
    }
    schedule();
    function tick() {
      const elapsed=ctx.currentTime-zero;
      if(elapsed>=scheduled*length-.12 && !el('loop').closest('label').hidden && el('loop').checked) schedule();
      if(elapsed>=scheduled*length) {
        silence(); draw(); msg('Your turn. Follow the gold column.'); return;
      }
      const pos=elapsed<0?elapsed/beat:(elapsed%length)/beat;
      const text=place(clicks,pos);
      if(text!==last) msg(last=text);
      if(pos>=0) follow(Math.min(pos,music.total-.35));
      animation=requestAnimationFrame(tick);
    }
    tick();
  };
  el('new').onclick=()=>{
    if(pieces[level()]) el('piece').selectedIndex=(el('piece').selectedIndex+1)%pieces[level()].length;
    generate();
  };
  el('again').onclick=retry;
  el('hand').onchange=prepare;
  el('piece').onchange=generate;
  el('aids').onchange=()=>{silence();draw();msg('Reading aids updated.');};
  for(const id of ['key','clef','level','bpm','scale']) el(id).onchange=()=>{
    el('bpm').value=bpm();
    PracticeSettings.write({tempo:bpm(),...(+el('key').value<0?{}:{tonic:+el('key').value}),clef:el('clef').value,sightLevel:level()});
    if(id==='level') configure();
    else if(id!=='bpm') generate();
    else if(playing || take) { silence(); draw(); msg('Tempo updated. Press Play to restart.'); }
  };
  el('send').onclick=event=>{
    const key=names[tonic];
    const melody=Array.from({length:bars},(_,i)=>score.filter(n=>(el('hand').hidden||n.clef==='treble')&&Math.floor(n.at/4)===i)
      .map(n=>n.name.replace('♭','b').replace('♯','#')+(n.code==='d'?'q.':n.code)).join(' '));
    try {
      localStorage.setItem('classroomos:song-handoff:v1',JSON.stringify({
        title:pieces[level()]?.[el('piece').selectedIndex][0]||'Sight-reading in '+key,
        from:'Sight-reading',bars,meter:[4,4],key,tempo:bpm(),melody,chords:harmony
      }));
      disconnect();
    } catch { event.preventDefault(); msg('Allow local storage to send this phrase.'); }
  };
  let linked;
  function sync(force) {
    const trainer = window.SheetMusicTrainer?.sessionSettings();
    if (trainer) {
      el('sync').hidden=false;
      el('sync').textContent='Use '+trainer.name+' defaults';
      if (force || trainer.level !== linked?.level) el('level').value=String(trainer.reading);
      if (force || trainer.clef !== linked?.clef) el('clef').value=trainer.clef==='bass'?'bass':'treble';
      if (force || trainer.colors !== linked?.colors || trainer.names !== linked?.names || trainer.fade !== linked?.fade) {
        el('aids').selectedIndex=trainer.colors ? (trainer.names ? (trainer.fade ? 0 : 1) : 2) : (trainer.names ? 4 : 3);
      }
      linked=trainer;
    }
    configure();
  }
  el('sync').onclick=()=>sync(true);
  el('open').onclick=()=>{panel.showModal();sync(false);panel.scrollTop=0;};
  window.SightReading={open(which){panel.showModal();sync(false);el('level').value=String(which);if(which>=G.FIRST) el('key').value='-1';configure();panel.scrollTop=0;}};
  el('close').onclick=()=>panel.close();
  panel.onclose=disconnect;
  window.addEventListener('pagehide',disconnect);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) disconnect();});
  if(location.hash==='#sight-reading') {
    if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>el('open').click(),{once:true});
    else el('open').click();
  }
})();
