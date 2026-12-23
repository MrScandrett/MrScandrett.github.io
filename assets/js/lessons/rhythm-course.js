window.rhythmCourse = (() => {
  const levels = [
    ['Keep the Beat','Say one fruit name per beat. Clap once for each fruit, then color the fruits you clapped.'],
    ['Sound and Silence','Clap the notes. Open your hands on rests. Mark a box for each clap.'],
    ['Long and Short','Sing “la” for each note. Keep tapping through long sounds. Write the number of new sounds.'],
    ['Split the Beat','Count “1 & 2 & 3 & 4 &”. Clap the notes. Write the number of claps.'],
    ['Rhythm Detective','Finish each 4/4 bar with one note. Draw it in the gap and write its length in beats.'],
    ['Subdivision','Tap the beat and say “1 e & a”. Circle the groups of four sixteenths. Write the total claps.'],
    ['Stretch the Beat','A dot adds half the note’s length. A tie joins two notes into one sound. Write the number of new sounds.'],
    ['Offbeat','Keep tapping through the ties. Circle sounds starting on an “&”. Write how many you find.'],
    ['Three Against Two','In 4/4 say “1 trip let” for a triplet. In 6/8 say “1 la li 2 la li”. Write the number of main beats.'],
    ['Rhythm Master','Read each meter before you start. Tap two big beats in 6/8. Write the number of claps, then play the whole page.']
  ];
  const pick = values => values[Math.floor(Math.random()*values.length)];
  function shuffle(values) {
    for(let i=values.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [values[i],values[j]]=[values[j],values[i]];
    }
    return values;
  }
  // Each string is a complete rhythmic group. A tilde connects adjacent notes.
  const durations = {w:1,h:2,q:4,r:4,e:8,s:16,d:4,t:8};
  function bar(level,i) {
    const basic=()=>pick(['q','ee','r']);
    const fast=()=>pick(['ssss','ess','sse']);
    const compound=()=>pick(['eee','qe','eq','d']);
    let meter='4/4', groups, missing=0;
    switch(level){
      case 1: groups=['q','q','q','q']; break;
      case 2: groups=shuffle(['q','r','q',pick(['q','r'])]); break;
      case 3: groups=i%4===0?['w']:shuffle(['h',pick(['h','qq'])]); break;
      case 4: groups=shuffle(['ee','q',basic(),basic()]); break;
      case 5:
        missing=pick([1,2]);
        groups=shuffle(['ee',basic(),...(missing===1?['q']:[])]);
        break;
      case 6: groups=shuffle(['ssss',fast(),basic(),'q']); break;
      case 7: groups=shuffle(['de',pick(['q~q','ee~q','q~ee'])]); break;
      case 8: groups=shuffle(['ee~ee',pick(['ee~ee','qee','rq'])]); break;
      case 9:
        if(i%2){meter='6/8';groups=shuffle(['eee',compound()]);}
        else groups=shuffle(['ttt','ee',basic(),pick(['ttt','q'])]);
        break;
      case 10:
        meter=['2/4','3/4','4/4','6/8'][i%4];
        groups=meter==='6/8'?[compound(),compound()]:
          shuffle([pick(['de','ee~ee','tttq','q~ee']),...Array.from({length:Number(meter[0])-2},()=>pick([basic(),fast()]))]);
    }
    const notes=[];
    let at=0;
    for(const symbol of groups.join('')){
      if(symbol==='~'){notes.at(-1).tieToNext=true;continue;}
      const value=durations[symbol], span=symbol==='d'?1.5:symbol==='t'?1/3:4/value;
      notes.push({value,span,rest:symbol==='r',dot:symbol==='d',triplet:symbol==='t' && Number.isInteger(at),
        beam:value>=8?Math.floor(at/(meter==='6/8'?1.5:1)):undefined,at,
        fruit:level===1?pick(['Pear','Plum','Peach','Lime']):''});
      at=Math.round((at+span)*12)/12;
    }
    return {meter,notes,missing};
  }
  function create(level){
    const bars=Array.from({length:8},(_,i)=>bar(level,i));
    return {level,bars:level===3?shuffle(bars):bars};
  }
  function exercise({meter,notes,missing},index,level,key){
    const total=meter==='6/8'?3:Number(meter[0]);
    const shown=notes.map(n=>({...n}));
    if(key && missing) shown.push({at:total-missing,value:4/missing,span:missing});
    const attacks=shown.filter((n,i)=>!n.rest && !shown[i-1]?.tieToNext);
    for(const [i,n] of shown.entries()){
      n.count='';
      if(key && level!==1){
        const fraction=Math.round((n.at%1)*12);
        n.count=n.rest?'rest':shown[i-1]?.tieToNext?'hold':
          meter==='6/8'?['1','la','li','2','la','li'][n.at*2]:
          fraction?({3:'e',4:'trip',6:'&',8:'let',9:'a'})[fraction]:String(n.at+1);
      }
    }
    let svg=buildRhythmSvg(meter,[{notes:shown}],{total,ink:'#111',beatTicks:rhythmFun.ticks(shown,total,meter==='6/8'&&[1.5]),
      minWidth:shown.some(n=>n.value===16)?500:360}).svg.replace('#fffdf5','#fff');
    if(level===1){
      // A picture under each note, so the page works for children who cannot read yet.
      const pictures=shown.map((n,i)=>`<g transform="translate(${32+i*72} 78) scale(.56)">${rhythmInk.fruits[n.fruit.toLowerCase()]()}</g><text x="${60+i*72}" y="144" text-anchor="middle" font-family="Hand,Comic Sans MS,sans-serif" font-size="17">${n.fruit}</text>`).join('');
      svg=svg.replace(/<svg[^>]*>/,'<svg viewBox="0 12 360 140" style="height:124px">').replace('</svg>',pictures+'</svg>');
    }
    const answer=missing || (level===8?attacks.filter(n=>n.at%1===.5).length:
      level===9?(meter==='6/8'?2:4):attacks.length);
    const line=level===1?'':level===2?'<div class="boxes">'+shown.map(n=>'<span>'+(key&&!n.rest?'✓':'')+'</span>').join('')+'</div>':
      '<center>'+(level===8?'Offbeats':level===9||missing?'Beats':'Sounds')+' &nbsp; '+(key?answer:'________')+'</center>';
    return '<article><b>'+index+'</b>'+svg+line+'</article>';
  }
  function page({level,bars},key,letter){
    const [title,instruction]=levels[level-1];
    return `<section>${rhythmFun.top('RHYTHM QUEST · '+letter+' · LEVEL '+level+' / 10'+(key?' · TEACHER KEY':''),title,instruction,rhythmFun.quests[level-1][0])}
      <div class="quest">${rhythmFun.questMap(level)}</div><main>${bars.map((b,i)=>exercise(b,i+1,level,key)).join('')}</main>
      ${rhythmFun.quests[level-1][1]()}
      <footer><div class="ways">Level up! Play the whole page without losing the beat. Color a star each time. ${rhythmFun.stars(3)}</div></footer></section>`;
  }
  return {levels,create,page};
})();
