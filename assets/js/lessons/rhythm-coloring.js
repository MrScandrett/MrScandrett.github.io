// Each row is a shuffled deck. Keep the deck when changing between student and key.
window.rhythmColoring = (() => {
  const names = {1:'whole',2:'half',4:'quarter',8:'eighth'};
  const colors = {1:'blue',2:'green',4:'red',8:'yellow'};
  const activities = [
    ['Color the fruit','Each fruit lasts one beat. Say its name and clap each syllable. Color the fruit, then write the number of claps.'],
    ['Pizza fractions','One pizza lasts four beats. Color the slice with the toppings. Write how many beats that slice lasts.'],
    ['Color by note','Color the frames. Whole = blue, half = green, quarter = red, eighth = yellow. Keep open noteheads white.'],
    ['Rhythm train','Each car holds four beats. Color one wheel for each beat you hear, then draw quarter notes to fill the empty beats.'],
    ['Complete the measure','Add one note to finish each four-beat bar. Choose a whole, half or quarter note.'],
    ['Trace the notes','Trace each dotted note and draw a copy beside it. Keep whole and half noteheads open. Fill the others.'],
    ['Find the silence','Read each row as four beats. Circle every rest. Tap your foot on every beat and clap only the notes.'],
    ['Cut and compose','Cut along the dashed edges. Arrange four cards in a row. Each card lasts one beat. Clap your music twice, then rearrange it.']
  ];
  const svg = body => '<svg viewBox="0 0 100 90" fill="none" stroke="black" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>';
  function note(value,x=50,y=65,size=.06,trace=false) {
    const rest = value===0;
    const shape = rhythmOutlines[rest?'rest4':'note'+value];
    return `<path transform="translate(${x-(rest?156:value===1?230:165)*size} ${rest?y-20:y}) scale(${size} -${size})" d="${shape}" ${trace?'stroke-dasharray="35 55" stroke-width="22"':'fill="black" stroke="none"'}/>`;
  }
  function tile(id,n,key) {
    const value = [1,2,4,8][n];
    let drawing='', caption='', answer='';
    if(id===0){
      const fruit=RhythmValuesModel.FRUITS[[0,1,2,4][n]];
      drawing=rhythmInk.fruits[fruit.id]();
      caption=fruit.syllables.join(' · ');
      answer=fruit.syllables.length+' clap'+(n?'s':'');
    } else if(id===1){
      // Only one slice has toppings: that is the slice to color.
      drawing='<g transform="translate(5) scale(.9)">'+rhythmInk.pie(value,{toppings:'first'})+'</g>';
      caption='1/'+value+' pizza';
      answer=4/value+' beat'+(value<4?'s':'');
    } else if(id===2){
      // The note keeps its face, so the child has someone to color around.
      drawing='<g transform="translate(12 -2) scale(.88)">'+rhythmFun.buddy(value)+'</g>';
      answer=names[value]+' · '+colors[value];
    } else if(id===3){
      drawing=rhythmInk.wagon(key?n:0);
      for(let i=0;i<4;i++) if(i<n||key) drawing+=note(4,17+i*22,46,.034);
      answer='Add '+(4-n);
    } else if(id===4){
      const missing=[1,2,4,2][n];
      const given=[ [2,4],[2],[],[4,4] ][n];
      drawing='<path d="M3 55H97M3 44V66M97 44V66"/>'+given.map((v,i)=>note(v,17+i*23,55,.041)).join('');
      drawing+=key?note(4/missing,75,55,.041):'<path stroke-dasharray="3 5" d="M60 74H90"/>';
      answer=names[4/missing]+' note';
    } else if(id===5){
      drawing=note(value,25,65,.056,!key)+(key?note(value,72,65,.056):'<path stroke-dasharray="2 5" d="M55 75H94"/>');
      caption=names[value]+' note';
    } else if(id===6){
      drawing=note(n%2?4:0)+(key&&!(n%2)?'<ellipse cx="50" cy="45" rx="30" ry="39"/>':'');
      answer=n%2?'Clap':'Rest';
    } else {
      const group=[[4],[8,8],[0],[16,16,16,16]][n];
      drawing=group.map((v,i)=>note(v,(i+.5)*100/group.length,64,group.length===4?.037:.055)).join('');
      caption=['Ta','Ti · ti','Shh','Ti · ka · ti · ka'][n];
      answer=n===2?'Rest':group.length+' sound'+(n?'s':'');
    }
    return '<div>'+svg(drawing)+caption+(answer?'<strong>'+(key?answer:'________')+'</strong>':'')+'</div>';
  }
  function deck(){
    return Array.from({length:4},()=>{
      const row=[0,1,2,3];
      for(let i=3;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [row[i],row[j]]=[row[j],row[i]];
      }
      return row;
    }).flat();
  }
  function page(id,cards,key,letter){
    const [title,prompt]=activities[id];
    return `<section>${rhythmFun.top('RHYTHM COLORING BOOK · '+letter+' · 4/4'+(key?' · TEACHER KEY':''),title,prompt,rhythmFun.bookExtras[id][0])}
      ${id===2?rhythmFun.crayonKey([['blue','whole'],['green','half'],['red','quarter'],['yellow','eighth']]):''}<main class="book ${id===7?'cut':''}">${cards.map(n=>tile(id,n,key)).join('')}</main>
      ${rhythmFun.bookExtras[id][1]()}${rhythmFun.ways()}</section>`;
  }
  return {activities,deck,page};
})();
