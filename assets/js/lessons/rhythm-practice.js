// One bar per exercise. A quarter is 12 ticks, so both triplets and sixteenths are exact.
(() => {
  'use strict';
  const $ = id => document.getElementById('rh' + id);
  const lab = $('Lab'), mode = $('Mode'), set = $('Set'), MN = window.MusicNotation;
  const ticks = {q:12,h:24,e:6,s:3,d:18,r:12,x:6,t:4,a:6};
  const names = {q:'quarter',h:'half',e:'eighth',s:'sixteenth',d:'dotted quarter',
    r:'quarter rest',x:'eighth rest',t:'triplet eighth',a:'tied eighth'};
  const sets = [
    ['Steady pulse','Tap once per note. Let a half note ring for two beats.', 'qqqq','hqq','qqh'],
    ['Rests & eighths','Count 1 & 2 & 3 & 4 &. Keep counting through rests.', 'qreeq','eeqrq','rqeeee'],
    ['Dots & ties','A dot adds half the value. A tie joins two notes into one attack.', 'deqq','qeaeeq','qdeee'],
    ['Syncopation','Feel the offbeats. A rest on the beat moves the attack to the &.', 'xeqeeq','eaeexeq','qeexeee'],
    ['Compound · 6/8','Count ONE two three FOUR five six. Each click covers three eighths.', 'dd','eeed','qeeee'],
    ['Triplets','Fit three evenly spaced notes under each 3 into one beat.', 'tttqqq','qttteeq','ttttttqee'],
    ['Sixteenths','Count 1 e & a. Each sixteenth lasts a quarter of a beat.', 'ssssqqq','qeessssq','ssesseh']
  ];
  const bars = sets.map(([title,tip,...patterns], index) => {
    const compound = index === 4, beat = compound ? 18 : 12, beats = compound ? 2 : 4;
    set.add(new Option(title,index));
    return {tip,beat,beats,patterns:patterns.map(pattern => {
      let time = 0;
      const events = [...pattern].map((key,i) => {
        const event = {key,at:time,dur:ticks[key],attack:!['r','x','a'].includes(key)};
        time += event.dur;
        return event;
      });
      if (time !== beat*beats) throw Error('Incomplete rhythm: '+pattern);
      return events;
    })};
  });
  let index = 0, run = null, solved = false, heard = false;
  const group = () => bars[+set.value];
  const bar = () => group().patterns[index];
  const total = () => group().beat * group().beats;
  const x = time => 60 + 550*time/total();
  function score(events, blank=false, cursor=false) {
    const six = group().beats === 2;
    const label = events.map((e,i) => blank && i===events.length-1 ? 'missing note' : names[e.key]).join(', ');
    let svg = '<svg viewBox="0 0 632 128" role="img" aria-label="'+(six?'6/8':'4/4')+' '+label+'">';
    svg += '<path d="M6 78H626 M6 50V100 M626 50V100" stroke="currentColor" stroke-width="2"/>';
    svg += MN.glyph(six?'timeSig6':'timeSig4',12,62,15)+MN.glyph(six?'timeSig8':'timeSig4',12,92,15);
    events.forEach(({key,at,dur},i) => {
      const cx = x(at);
      if (blank && i===events.length-1) {
        svg += '<text x="'+cx+'" y="68" font-size="36" fill="#a5411d">?</text>';
        return;
      }
      if (key==='r'||key==='x') svg += MN.glyph(key==='r'?'restQuarter':'rest8',cx-7,78,15);
      else svg += MN.note(cx,78,15,key==='t' ? .5 : dur/12,key==='d',true,'',true);
      if (key==='a') svg += '<path d="M'+x(events[i-1].at)+' 90 Q'+(cx+x(events[i-1].at))/2+' 116 '+cx+' 90" fill="none" stroke="currentColor" stroke-width="3"/>';
      if (key==='t' && at%12===0) {
        const end=x(at+8)+20;
        svg += '<path d="M'+cx+' 19v-7H'+end+'v7" fill="none" stroke="currentColor"/><text x="'+(cx+end)/2+'" y="18" text-anchor="middle" font-size="20" stroke="white" stroke-width="5" paint-order="stroke">3</text>';
      }
    });
    if (cursor) svg += '<line id="rhCursor" y1="20" y2="112" stroke="#cd5620" stroke-width="4" visibility="hidden"/>';
    return svg+'</svg>';
  }
  let attempted = false;
  function reset(next=false) {
    attempted = false;
    stop();
    if (next) index = (index+1+Math.floor(Math.random()*2))%3;
    solved = heard = false;
    $('Unit').textContent = group().beats===2 ? 'Dotted ♩ BPM' : '♩ BPM';
    $('Result').textContent = '';
    $('Timing').replaceChildren();
    $('Help').textContent = ({tap:'After one bar of clicks, tap each new attack. ',ear:'Listen, then choose the bar you heard. ',fill:'Which note fills the remaining time? '})[mode.value]+group().tip;
    $('Score').innerHTML = mode.value==='ear' ? '' : score(bar(),mode.value==='fill',true);
    $('Pulse').innerHTML = Array.from({length:group().beats},(_,i)=>'<span>'+(i+1)+'</span>').join('');
    $('Pad').hidden = mode.value!=='tap';
    $('Play').hidden = mode.value==='fill';
    $('Start').hidden = mode.value!=='tap';
    const choices = $('Choices');
    choices.replaceChildren();
    if (mode.value==='tap') return;
    const ear = mode.value==='ear', answer = bar().at(-1).key;
    const options = ear ? [0,1,2] : ['e','q','d','h'];
    while (options.length) {
      const choice = options.splice(Math.floor(Math.random()*options.length),1)[0];
      const button = document.createElement('button');
      button.innerHTML = ear ? score(group().patterns[choice]) : names[choice]+' note';
      button.onclick = () => {
        if (run || solved) return;
        if (ear && !heard) { $('Result').textContent='Press Listen first.'; return; }
        solved = choice === (ear ? index : answer);
        if (!attempted) window.SheetMusicTrainer?.recordActivity(mode.value, Number(solved), 1);
        attempted = true;
        button.className = solved ? 'rh-right' : 'rh-wrong';
        $('Result').textContent = solved ? 'Correct. Listen again or try a new pattern.' : ear ?
          'Listen again. Compare where each sound starts.' : ticks[choice]<ticks[answer] ? 'Too short. Count the remaining time.' : 'Too long. Try a shorter note.';
        if (solved) {
          $('Score').innerHTML = score(bar(),false,true);
          $('Play').hidden = false;
          choices.replaceChildren();
        }
      };
      choices.append(button);
    }
  }
  function stop() {
    if (run) {
      cancelAnimationFrame(run.frame);
      if (run.bus) run.bus.disconnect();
      run = null;
    }
    $('Stop').hidden = true;
    $('Pad').disabled = true;
    lab.querySelectorAll('.rh-tools input,.rh-tools select,#rhPlay,#rhStart,#rhChoices button').forEach(b=>b.disabled=false);
    $('Cursor')?.setAttribute('visibility','hidden');
    $('Pulse').querySelectorAll('span').forEach(b=>b.classList.remove('active'));
  }
  function tone(r,at,hz,length,volume) {
    const osc = r.ctx.createOscillator(), gain = r.ctx.createGain();
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0,at);
    gain.gain.linearRampToValueAtTime(volume,at+.005);
    gain.gain.exponentialRampToValueAtTime(.0001,at+length);
    osc.connect(gain).connect(r.bus);
    osc.start(at);
    osc.stop(at+length);
  }
  async function start(test) {
    if (run) return;
    const ctx = window.AudioKit.context();
    if (!ctx) { $('Result').textContent='Audio is unavailable in this browser.'; return; }
    const bpm = Math.min(140,Math.max(40,Math.round(+$('Tempo').value||72)));
    $('Tempo').value = bpm;
    const beat = 60/bpm, tick = beat/group().beat;
    const r = run = {ctx,test,tick,taps:[]};
    $('Stop').hidden=false;
    lab.querySelectorAll('.rh-tools input,.rh-tools select,#rhPlay,#rhStart,#rhChoices button').forEach(b=>b.disabled=true);
    $('Timing').replaceChildren();
    $('Result').textContent='Preparing audio…';
    try { await ctx.resume(); } catch {
      if (run===r) { stop(); $('Result').textContent='Enable audio and try again.'; }
      return;
    }
    if (run!==r) return;
    r.bus = ctx.createGain();
    r.bus.connect(ctx.destination);
    const count = group().beats;
    r.zero = ctx.currentTime+.12+count*beat;
    for (let i=-count;i<count;i++) {
      if (i<0 || $('Click').checked) tone(r,r.zero+i*beat,i%count===0?1500:1000,.065,.16);
    }
    r.targets = bar().filter(e=>e.attack).map(e=>e.at*tick);
    if (!test) bar().forEach((e,i) => {
      if (e.attack) tone(r,r.zero+e.at*tick,330,(e.dur+(bar()[i+1]?.key==='a'?6:0))*tick*.95,.35);
    });
    $('Pad').disabled=!test;
    if (test) $('Pad').focus({preventScroll:true});
    $('Result').textContent='Count in…';
    let previous = -Infinity;
    function frame() {
      if (r!==run) return;
      const elapsed = ctx.currentTime-r.zero, pos = Math.floor(elapsed/beat);
      if (elapsed>=count*beat) {
        stop();
        if (test) grade(r);
        else { heard=true; $('Result').textContent=mode.value==='ear'&&!solved?'Choose the rhythm you heard.':'Ready to repeat.'; }
        return;
      }
      if (pos!==previous && pos>=-count) {
        previous=pos;
        $('Pulse').querySelectorAll('span').forEach((b,i)=>b.classList.toggle('active',i===((pos+count)%count)));
        if (pos===0) $('Result').textContent=test?'Tap now':'Listen…';
      }
      const cursor=$('Cursor');
      if (elapsed>=0 && cursor) {
        cursor.setAttribute('visibility','visible');
        cursor.setAttribute('transform','translate('+x(elapsed/tick)+' 0)');
      }
      r.frame=requestAnimationFrame(frame);
    }
    frame();
  }
  function tap() {
    if (!run?.test || !run.zero) return;
    const time = run.ctx.currentTime-run.zero;
    if (time<-.18 || time>=total()*run.tick) return;
    run.taps.push(time);
    $('Pad').animate?.([{background:'#edaf4d'},{background:'#175447'}],{duration:140});
  }
  function grade(r) {
    const windowSec = Math.min(.18, ...r.targets.slice(1).map((t,i)=>(t-r.targets[i])*.49));
    const tolerance = Math.min(.08,windowSec*.75);
    const hits = r.taps.slice();
    let good=0, missed=0;
    const offsets = r.targets.map((target,i)=>{
      const j=r.taps.findIndex(t=>Math.abs(t-target)<=windowSec);
      if (j<0) { missed++; return '<span>Note '+(i+1)+' · missed</span>'; }
      const delta=r.taps.splice(j,1)[0]-target;
      const ok=Math.abs(delta)<=tolerance;
      if (ok) good++;
      return '<span class="'+(ok?'rh-right':'rh-wrong')+'">Note '+(i+1)+' · '+(ok?'on time':Math.round(Math.abs(delta)*1000)+' ms '+(delta<0?'early':'late'))+'</span>';
    });
    window.SheetMusicTrainer?.recordActivity('tap', good, r.targets.length + r.taps.length);
    // Use the same horizontal time scale as the engraved bar.
    const pos = time => Math.max(7,Math.min(625,x(time/r.tick)));
    const marks = r.targets.map(time => '<path stroke="#175447" stroke-width="3" d="M'+pos(time)+' 3v33"/>').join('');
    const dots = hits.map(time => '<circle cx="'+pos(time)+'" cy="20" r="6" fill="#bd480c"/>').join('');
    $('Timing').innerHTML = '<svg aria-hidden="true" viewBox="0 0 632 40">'+marks+dots+'</svg><small>Lines show the rhythm. Dots show your taps.</small>'+offsets.join('');
    $('Result').textContent=good+'/'+r.targets.length+' on time · '+missed+' missed · '+r.taps.length+' extra. Aim for ±'+Math.round(tolerance*1000)+' ms.';
  }
  let linkedLevel;
  function sync(force) {
    const trainer = window.SheetMusicTrainer?.sessionSettings();
    if (trainer && (force || trainer.level !== linkedLevel)) {
      linkedLevel = trainer.level;
      set.value = String(trainer.rhythm);
      $('Sync').textContent = 'Use ' + trainer.name + ' defaults';
    }
    reset();
  }
  if ($('Sync')) $('Sync').onclick = () => sync(true);
  $('Open').onclick=()=>{ sync(false); lab.showModal(); };
  $('Play').onclick=()=>start(false);
  $('Start').onclick=()=>start(true);
  $('Stop').onclick=()=>{ stop(); $('Result').textContent='Stopped.'; };
  $('Next').onclick=()=>reset(true);
  set.onchange=mode.onchange=()=>reset(mode.value!=='tap');
  $('Pad').onpointerdown=e=>{ if (e.button===0) tap(); };
  $('Pad').onclick=e=>{ if (e.detail===0) tap(); };
  document.addEventListener('keydown',e=>{
    if (lab.open && e.code==='Space' && run?.test) { e.preventDefault(); if (!e.repeat) tap(); }
  });
  lab.onclose=stop;
  document.addEventListener('visibilitychange',()=>{ if (document.hidden && run) $('Stop').click(); });
})();
