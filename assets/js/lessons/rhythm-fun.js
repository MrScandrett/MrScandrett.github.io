// The playful layer of the rhythm worksheets: page openings, crayon keys, bonus games and the four
// "Rhythm games" pages. The drawings themselves are in rhythm-ink.js.
// Decoration uses <svg class="art"> so tests can tell it from notation. Nothing here is random at
// render time: a student copy and its teacher key must match.
window.rhythmFun = (() => {
  const ink = window.rhythmInk, {face,buddy,star} = ink;
  const font = new URL('../../fonts/patrick-hand-latin-400-normal.woff2', document.currentScript?.src || location.href).href;
  const crayons = {red:'#e8394a',orange:'#f58a2c',yellow:'#f6cf2f',green:'#6cc24a',teal:'#1aa6a6',purple:'#7a5bc4',pink:'#ea6bc0',blue:'#3d8fe0'};
  const colorNames = ['red','orange','yellow','green','teal','purple','pink'];
  const pick = list => list[Math.floor(Math.random()*list.length)];
  function shuffle(list) {
    const a=[...list];
    for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  const art = (w,h,body,width=w) => `<svg class="art" aria-hidden="true" viewBox="0 0 ${w} ${h}" style="width:${width}px;height:${(width*h/w).toFixed(1)}px" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const text = (x,y,words,size=14,extra='') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Hand,Comic Sans MS,sans-serif" font-size="${size}" fill="#111" stroke="none" ${extra}>${words}</text>`;
  const frac = n => ({.125:'⅛',.25:'¼',.5:'½',.75:'¾',1.5:'1½'})[n] || String(n);

  // Tempo, a quarter note with gloves and big shoes, introduces every page.
  const mascot = (hat,width=122) => art(226,210,ink.mascot(hat),width);
  const crayon = (name,label=name) => art(132,26,ink.crayon(name)+text(52,17.4,label,13),122);
  const crayonKey = rows => '<div class="crayons">'+rows.map(([color,label])=>'<div>'+crayon(color)+'<i>'+label+'</i></div>').join('')+'</div>';

  function top(kicker,title,prompt,hat) {
    return `<header>${kicker}${kicker.includes('TEACHER')?'':'<div>Name ______________________ &nbsp; Date ____________</div>'}</header><div class="hero"><div><h1>${title}</h1><p class="bubble">${prompt}</p></div>${mascot(hat)}</div>`;
  }

  // One-beat groups drawn small. 4 = ta, 88 = ti-ti, 0 = rest, d = dotted quarter.
  function mini(group) {
    const values=group.split('');
    const beam=values.filter(v=>v==='8'||v==='6').length>1;
    let x=8, body='', xs=[];
    for(const v of values){
      if(v==='0') body+=`<path transform="translate(${x-5} 25) scale(.037 -.037)" d="${rhythmOutlines.rest4}" fill="#111" stroke="none"/>`;
      else {
        body+=`<ellipse transform="rotate(-18 ${x} 31)" cx="${x}" cy="31" rx="5.6" ry="4.2" fill="#111" stroke="none"/><path d="M${x+4.8} 30V7" stroke-width="1.8"/>`;
        if(v==='d') body+=`<circle cx="${x+11}" cy="30" r="1.9" fill="#111" stroke="none"/>`;
      }
      xs.push([x+4.8,v]);
      x+=v==='6'?14:17;
    }
    if(beam){
      const b=xs.filter(([,v])=>v==='8'||v==='6');
      body+=`<path d="M${b[0][0]} 8H${b.at(-1)[0]}" stroke-width="4" stroke-linecap="butt"/>`;
      b.forEach(([bx,v],i)=>{if(v==='6'&&b[i+1]?.[1]==='6')body+=`<path d="M${bx} 14.5H${b[i+1][0]}" stroke-width="3.4" stroke-linecap="butt"/>`;});
    }
    return {body,width:x-2};
  }
  const miniArt = (group,scale=1) => {const m=mini(group);return art(m.width,38,m.body,m.width*scale);};

  function bonus(title,prompt,inner) {
    return `<aside class="bonus"><h2>${title}</h2><p>${prompt}</p>${inner}</aside>`;
  }
  const draw = (title,prompt,labels) => bonus(title,prompt,'<div class="pads">'+labels.map(l=>'<div>'+l+'</div>').join('')+'</div>');
  const pips = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  const die = n => art(35,35,ink.die(pips[n].map(i=>ink.pip(9.5+8*(i%3),9.5+8*Math.floor(i/3))).join('')),31);
  function roll(beats=4,set='easy') {
    const faces={start:['4','0','4','0','4','★'],easy:['4','88','0','4','88','★'],hard:['4','88','6666','866','0','★']}[set];
    return bonus('Roll-a-Rhythm','Roll a die once for each beat. Draw what you land on, then clap your new bar. A star means you choose!',
      '<div class="dice">'+faces.map((f,i)=>'<div>'+die(i+1)+(f==='★'?art(34,34,star(17,17,15),32):miniArt(f,.95))+'</div>').join('')+'</div>'+
      '<div class="pads">'+Array.from({length:beats},(_,i)=>'<div>beat '+(i+1)+'</div>').join('')+'</div>');
  }
  const stars = n => art(26*n,26,Array.from({length:n},(_,i)=>star(13+26*i,14,11)).join(''),24*n);

  const voices = [['tiny mouse','mouse'],['robot','robot'],['sleepy ghost','ghost'],['stomping giant','giant']];
  function ways(lead='Clap it 4 ways! Color a face each time.') {
    return '<footer><div class="ways">'+lead+voices.map(([name,id])=>'<div>'+art(88,84,ink.voices[id](),37)+name+'</div>').join('')+'</div></footer>';
  }

  // ── Course quests ────────────────────────────────────────────────────────
  const quests = [
    ['party',()=>draw('Open a fruit stand','Draw four foods with one-clap names, one for each beat. Chant your menu in time.',['1','2','3','4'])],
    ['explorer',()=>roll(4,'start')],
    ['explorer',()=>draw('Sound safari','Draw an animal for each length. Make its call last exactly that long.',['looong call · 4 beats','medium call · 2 beats','short call · 1 beat'])],
    ['chef',()=>roll(4,'easy')],
    ['detective',()=>draw('Stump your partner','Draw a 4/4 bar with one note missing. Swap papers and solve each other’s case.',['My mystery bar','Case solved by: ____________'])],
    ['engineer',()=>roll(4,'hard')],
    ['crown',()=>draw('Rubber-band heroes','Draw one hero stretched to three lengths. Wider means longer!',['ta · 1 beat','ta with a dot · 1½ beats','ta tied to ta · 2 beats'])],
    ['party',()=>draw('Surprise!','An offbeat pops out between the beats. Draw what jumps out on each “&”.',['1 &amp;','2 &amp;','3 &amp;','4 &amp;'])],
    ['guitar',()=>draw('Word beats','Find words that fit in one beat. Say them in time and draw them.',['2 sounds, like ti-ger','3 sounds, like el-e-phant','Your silliest word'])],
    ['crown',()=>draw('You did it!','All ten levels! Design your Rhythm Master medal.',['Front','Back'])]
  ];
  function questMap(level) {
    return art(700,34,`<path d="M20 17H680" stroke-dasharray="2 7"/>`+Array.from({length:10},(_,i)=>{
      const x=20+i*660/9, here=i+1===level;
      return (here?star(x,17,17,'sun'):ink.form(ink.oval(x,17,11.5),i+1<level?'leaf':'white',{w:1.8,shade:3}))+text(x,22,i+1,14);
    }).join(''),700);
  }

  // ── Coloring book extras ─────────────────────────────────────────────────
  const bookExtras = [
    ['artist',()=>draw('Invent a silly fruit','Give it a name with lots of claps!',['Its name: ____________ &nbsp; Claps: ____','Its best friend: ____________ &nbsp; Claps: ____'])],
    ['chef',()=>draw('Who ordered?','Draw the guest who gets each slice. Bigger appetite, longer note!',['1/1 · 4 beats','1/2 · 2 beats','1/4 · 1 beat','1/8 · ½ beat'])],
    ['artist',()=>draw('Build a note monster','Use at least one whole, half, quarter and eighth note. Color it with the same code.',['My monster’s name: ____________________'])],
    ['engineer',()=>draw('Design your own cars','Put one to four quarter notes in each. Who is riding?',['My car · ____ beats','My car · ____ beats'])],
    ['detective',()=>draw('Stump your partner','Draw a four-beat bar with one note missing. Swap papers and solve it.',['My mystery bar','Case solved by: ____________'])],
    ['crown',()=>draw('Note makeover','Draw each note again with a face, hair and shoes.',['whole','half','quarter'])],
    ['detective',()=>draw('What does silence look like?','Draw two very quiet things. Freeze like them on every rest.',['A quiet animal','A quiet place'])],
    ['chef',()=>draw('Wild cards','Invent four one-beat cards. Cut them out and mix them in.',['1','2','3','4'])]
  ];

  // ── Studio extras ────────────────────────────────────────────────────────
  const pie = (pieces,{size=130,...look}={}) =>
    `<svg viewBox="0 0 100 100" style="width:${size}px;height:${size}px;margin:auto;border:none" fill="none">${ink.pie(pieces,look)}</svg>`;
  function toppingPizza(treat) {
    const cookie=treat==='cookie';
    const code=[[cookie?'chocolate chip':'pepperoni','4'],[cookie?'two sprinkles':'two olives','88'],[cookie?'candy star':'mushroom','6666'],['nothing at all','0']];
    const pictures=(cookie?['chip','sprinkles','candy','none']:['pepperoni','olives','mushroom','none']).map(id=>ink.toppings[id]());
    return bonus('Top your own '+treat,'Four slices, four beats. Draw one topping on each slice, then read your '+treat+' clockwise from the top and clap it!',
      '<div class="topping">'+pie(4,{treat,size:185,toppings:'none'})+'<div>'+code.map(([name,group],i)=>'<div>'+art(30,30,pictures[i],36)+name+' = '+miniArt(group,.95)+'</div>').join('')+'</div></div>');
  }
  // Each car is one rhythmic group and each seat one eighth note.
  function train(seats,sizes) {
    let at=0;
    return '<div class="train">'+art(168,156,ink.engine(),92)+
      sizes.map(size=>`<div class="car" style="flex:${size}"><div>${seats.slice(at,at+=size).map(s=>'<div>'+s+'</div>').join('')}</div>${art(120,32,ink.carWheels(),68)}</div>`).join('')+'</div>';
  }
  const drumKit = () => art(338,152,ink.drumKit(),340);

  // ── Rhythm games: four stand-alone pages ────────────────────────────────
  const games = ['Rhythm maze','Rhythm rainbow','Fold-a-cube rhythm dice','Cut, match and paste'];
  const values = [1,2,4,8];
  function maze() {
    const W=13,H=13,open=Array.from({length:W*H},()=>[]),seen=new Set([0]),from=[],stack=[0];
    while(stack.length){
      const c=stack.at(-1),x=c%W;
      const next=[x?c-1:-1,x<W-1?c+1:-1,c-W,c+W].filter(n=>n>=0&&n<W*H&&!seen.has(n));
      if(!next.length){stack.pop();continue;}
      const n=pick(next);
      open[c].push(n);open[n].push(c);seen.add(n);from[n]=c;stack.push(n);
    }
    const path=[W*H-1];
    while(path[0]!==0)path.unshift(from[path[0]]);
    const spots=Array.from({length:5},(_,i)=>path[Math.round((i+1)*(path.length-1)/6)]);
    const notes=spots.map(cell=>({cell,value:pick([1,2,4])}));
    // Decoys sit in dead ends, away from the trail.
    const decoys=shuffle(open.map((o,c)=>o.length===1&&!path.includes(c)?c:-1).filter(c=>c>=0)).slice(0,5).map(cell=>({cell,value:pick([1,2,4])}));
    return {W,H,open,path,notes,decoys};
  }
  const cubeFaces = [['ta','4'],['ti-ti','88'],['shh','0'],['tika-tika','6666'],['ti-tika','866'],['your pick!','★']];
  const matches = [['1 beat',4],['2 beats',2],['3 beats',2,true],['4 beats',1],['½ beat',8],['1 beat of silence',0]];
  const rainbow = [['4'],['88'],['4','88'],['6666'],['6666','4'],['6666','88'],['6666','88','4']];
  // The two longest rhythms need the wide outer stripes, so the inner pair swaps them out.
  function bands() {
    const a=shuffle([0,1,2,3,4,5,6]);
    for(const i of [5,6]) if(a[i]>4){const j=a.findIndex((n,k)=>k<5&&n<=4);[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  function game(id) {
    return {game:id,data:id===0?maze():id===1?bands():id===3?[shuffle(matches),shuffle(matches)]:null};
  }
  function gamePage({game:id,data},key,letter) {
    const head=(prompt,hat)=>'<section>'+top('RHYTHM GAMES · '+letter+(key?' · TEACHER KEY':''),games[id],prompt,hat);
    if(id===0){
      const {W,H,open,path,notes,decoys}=data,s=50,at=c=>[(c%W+.5)*s,(Math.floor(c/W)+.5)*s];
      const wall=(x,y,u,v)=>ink.line([{x:x-(v===y?2.5:0),y:y-(u===x?2.5:0)},{x:(x+u)/2+Math.sin(x*.7+y),y:(y+v)/2+Math.cos(x+y*.3)},{x:u+(v===y?2.5:0),y:v+(u===x?2.5:0)}],4.4,'wall',true);
      let walls='';
      for(let i=0;i<W;i++){if(i)walls+=wall(i*s,0,i*s+s,0);walls+=wall(i*s,H*s,i*s+s,H*s);}
      for(let i=0;i<H;i++){if(i)walls+=wall(0,i*s,0,i*s+s);if(i<H-1)walls+=wall(W*s,i*s,W*s,i*s+s);}
      open.forEach((o,c)=>{
        const x=c%W*s,y=Math.floor(c/W)*s;
        if(c%W<W-1&&!o.includes(c+1))walls+=wall(x+s,y,x+s,y+s);
        if(c<W*(H-1)&&!o.includes(c+W))walls+=wall(x,y+s,x+s,y+s);
      });
      const trail=key?`<path d="M${path.map(c=>at(c).join(' ')).join('L')}" stroke="#aaa" stroke-width="9"/>`:'';
      const heads=[...notes,...decoys].map(({cell,value})=>{const [x,y]=at(cell);return `<g transform="translate(${x-22} ${y-24}) scale(.48)">${buddy(value)}</g>`;}).join('');
      const total=notes.reduce((sum,n)=>sum+4/n.value,0);
      return head('Help me get to the concert! Follow the trail and color each note you meet. Notes in dead ends do not count. Then add up the beats you collected.','explorer')+
        '<div class="center">'+art(W*s+115,H*s+62,`<g transform="translate(62 30)">${trail}${walls}${heads}</g>`+text(84,20,'Start here!',22)+ink.move(8,36,ink.mascot('explorer'),.27)+text(W*s,H*s+55,'You made it!',22)+star(W*s+75,H*s+8,20,'sun'),650)+'</div>'+
        '<div class="score">My notes, in order: '+(key?notes.map(n=>4/n.value).join(' + '):'___ + ___ + ___ + ___ + ___')+' = '+(key?total:'____')+' beats</div>'+ways('Clap your trail 4 ways!')+'</section>';
    }
    if(id===1){
      let bands='',patches='',arcs='',labels='';
      data.forEach((n,i)=>{
        const r=336-i*37,groups=rainbow[n].map(mini),width=groups.reduce((sum,g)=>sum+g.width+6,-6);
        bands+=`<path d="M${350-r} 356A${r} ${r} 0 0 1 ${350+r} 356" style="fill:${key?`var(--${colorNames[n]})`:'white'}"/>`;
        // Drawn again over the white patches, which would rub out the outline at the ends of a wide rhythm.
        arcs+=`<path d="M${350-r} 356A${r} ${r} 0 0 1 ${350+r} 356"/>`;
        let x=350-width*.39;
        patches+=`<rect x="${x-7}" y="${356-r+2}" width="${width*.78+14}" height="33" rx="16" fill="white" stroke="none"/>`;
        for(const g of groups){labels+=`<g transform="translate(${x.toFixed(1)} ${356-r+3}) scale(.78)">${g.body}</g>`;x+=(g.width+6)*.78;}
        if(key){const a=.85,m=r-19,tx=(350-m*Math.cos(a)).toFixed(1),ty=(356-m*Math.sin(a)+5).toFixed(1);labels+=`<g transform="rotate(-41 ${tx} ${ty})">${text(tx,ty,colorNames[n],17)}</g>`;}
      });
      const cloud=x=>ink.move(x,322,ink.cloud());
      return head('Clap the rhythm on each stripe and count your claps. Find that number on a crayon, then color the stripe.','artist')+
        crayonKey(colorNames.map((c,i)=>[c,(i+1)+' clap'+(i?'s':'')]))+
        '<div class="center">'+art(700,390,bands+`<path d="M${350-77} 356A77 77 0 0 1 ${350+77} 356Z" fill="white"/>`+patches+arcs+labels+cloud(0)+cloud(560),690)+'</div>'+
        draw('Hide something at the end of the rainbow','Draw it, then clap its name. How many claps?',['My treasure: ____________ &nbsp; Claps: ____'])+ways('Clap your rainbow 4 ways!')+'</section>';
    }
    if(id===2){
      const s=138,places=[[1,0],[0,1],[1,1],[2,1],[3,1],[1,2]];
      const tab=(x,y,turn)=>`<path transform="translate(${x} ${y}) rotate(${turn})" d="M0 0L14 -20H${s-14}L${s} 0" fill="white"/>`;
      const tabs=tab(s,0,0)+tab(s,s,270)+tab(2*s,0,90)+tab(s,3*s,270)+tab(2*s,2*s,90)+tab(2*s,3*s,180)+tab(0,2*s,270);
      const faces=places.map(([x,y],i)=>{
        const [name,group]=cubeFaces[i],m=group==='★'?null:mini(group),k=Math.min(2.3,104/(m?.width||1));
        return `<g transform="translate(${x*s} ${y*s})"><rect width="${s}" height="${s}" fill="white" stroke-dasharray="7 5"/><rect x="10" y="10" width="${s-20}" height="${s-20}" rx="16" style="stroke:var(--${colorNames[i]})" stroke-width="5"/>`+
          (m?`<g transform="translate(${(s-m.width*k)/2} ${52-19*k+(group==='0'?-4:4)}) scale(${k.toFixed(2)})">${m.body}</g>`:star(s/2,54,38,'sun')+face(s/2,57,ink.INK,.85))+text(s/2,s-23,name,22)+'</g>';
      }).join('');
      return head('Color the cube, then cut around the outside. Fold every dashed line, put glue on the tabs and press it shut. Each side lasts one beat.','party')+
        '<div class="center">'+art(4*s+50,3*s+50,`<g transform="translate(25 25)">${tabs}${faces}</g>`,640)+'</div>'+
        '<div class="bonus"><h2>Roll a song</h2><p>Roll your cube four times. Draw what you roll, then clap it. Play with a friend: roll two bars and clap them together!</p><div class="pads"><div>1</div><div>2</div><div>3</div><div>4</div></div></div></section>';
    }
    const tile=(m,label='')=>'<div>'+(m?art(90,100,buddy(m[1],m[2]),92):'')+(label?'<i>'+label+'</i>':'')+'</div>';
    return head('Say how long each note lasts. Color the note friends, cut them out and paste each one where it belongs.','artist')+
      '<div class="paste">'+data[0].map(m=>tile(key?m:null,m[0])).join('')+'</div>'+
      '<div class="snip">'+art(72,32,ink.move(1,2,ink.scissors()),58)+'cut here</div>'+
      '<div class="tiles">'+data[1].map(m=>tile(m)).join('')+'</div></section>';
  }

  const ticks = (notes,total,beats) => {
    const starts=new Set();
    let at=0;
    for(const n of notes){starts.add(Math.round(at*12));at+=n.span;}
    return (beats||Array.from({length:Math.ceil(total)-1},(_,i)=>i+1)).filter(b=>!starts.has(Math.round(b*12)));
  };

  const css = black => `
    @font-face{font-family:Hand;src:url("${font}") format("woff2")}
    :root{${Object.entries({...crayons,hot:'#ff7b6b',sun:'#ffd84d',leaf:'#a5dd7d',sky:'#9fd8f5',blush:'#d94a4a',edge:'#1a8f94',wall:crayons.purple,shade:'#5b2a4526'}).map(([n,c])=>'--'+n+':'+(black?(n==='edge'||n==='wall'?'#111':n==='blush'?'#111':n==='shade'?'transparent':'white'):c)).join(';')}}
    *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
    section{display:flex;flex-direction:column;font:17px/1.25 Hand,"Comic Sans MS",sans-serif}
    section>header{display:flex;justify-content:space-between;align-items:baseline;border:0;padding:0;font-size:14px}section>header>div{white-space:nowrap;font-size:17px;font-weight:normal}
    .hero{display:flex;align-items:flex-end;gap:16px;margin-bottom:2px}.hero>div{flex:1;min-width:0}
    h1{font:38px/1.05 Hand,"Comic Sans MS",sans-serif;margin:2px 0 6px}h2,h3{font:bold 21px/1.1 Hand,"Comic Sans MS",sans-serif;margin:8px 0 3px}
    .hero .bubble{position:relative;border:2.5px solid var(--edge);border-radius:26px 15px 28px 17px/17px 27px 16px 25px;padding:8px 14px;margin:9px 0 4px;font-size:18px;line-height:1.2}
    .bubble:after{content:"";position:absolute;right:-10px;bottom:calc(50% - 9px);width:14px;height:14px;background:white;border:solid var(--edge);border-width:2.5px 2.5px 0 0;transform:rotate(45deg)}
    svg.art{flex:none;display:inline-block;border:none!important;vertical-align:middle}
    .quest{text-align:center;margin:2px 0}
    .bonus{flex:1;display:flex;flex-direction:column;border:2.5px dashed var(--edge);border-radius:28px 16px 30px 14px/17px 30px 15px 27px;padding:6px 14px 10px;margin:6px 0 2px;min-height:126px;box-sizing:border-box;break-inside:avoid}
    .bonus h2{margin:0}.bonus p{margin:1px 0 6px}
    .pads{flex:1;display:flex;gap:10px;min-height:50px}.pads>div{flex:1;border:2px solid;border-radius:18px 10px 20px 9px/11px 19px 10px 17px;padding:3px 10px;font-size:15px}
    .dice{display:flex;justify-content:space-between;margin:0 0 9px}.dice>div{display:flex;align-items:center;gap:5px}
    .topping{flex:1;display:flex;align-items:center;justify-content:space-evenly}.topping>div>div{display:flex;align-items:center;gap:9px;margin:3px 0;font-size:18px}
    .topping svg{border:none!important}
    .crayons{display:flex;flex-wrap:wrap;justify-content:center;gap:5px 16px;margin:4px 0 10px}.crayons>div{text-align:center}.crayons i,.paste i{display:block;font-style:normal}
    section>footer{border:0;padding:6px 0 0;margin-top:auto}
    .ways{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:17px}.ways>div{white-space:nowrap;display:flex;align-items:center;gap:6px;font-weight:normal}
    .train{display:flex;align-items:flex-end;gap:7px;margin:2px 0 8px}.car{text-align:center}.car>div{display:flex;border:2.5px solid;border-radius:12px 7px 5px 9px/8px 11px 5px 6px;overflow:hidden}
    .car>div>div{flex:1;height:46px;line-height:46px;font-size:27px;border-left:1.5px dashed #777}.car>div>div:first-child{border-left:0}.car>svg.art{margin-top:-6px;max-width:100%}
    .center{text-align:center;margin:8px 0}.score{text-align:center;font-size:22px;margin:4px 0}
    .paste,.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 22px;margin:8px 0;text-align:center}
    .paste>div{border:3.5px solid;border-radius:26px 15px 24px 17px/16px 25px 18px 23px;height:172px;position:relative;margin-top:16px;display:grid;place-items:center}
    .paste i{position:absolute;top:-17px;left:50%;transform:translateX(-50%);background:white;padding:0 10px;font-size:22px;white-space:nowrap}
    .snip{border-bottom:2px dashed;margin:14px 0 8px}.tiles{gap:0;border:1.5px dashed}.tiles>div{border:1.5px dashed;padding:13px 0}
    .band{flex:1;display:flex;align-items:center;justify-content:center;gap:24px}.band p{margin:8px 0}
    .ribbon{display:flex;margin:4px 0}.ribbon>div{flex:1;height:30px;border:1.5px solid;border-left-width:.5px;border-right-width:.5px;text-align:center;line-height:30px}.ribbon>div:nth-child(4n+1){border-left-width:3.5px}
    .studio>svg:not(.art){margin:2px auto!important}.studio .cells{margin:6px 0 8px!important}.studio .cells div{padding:5px 0!important;min-height:34px!important}.studio .cells p{margin:5px 0}
    .days div{border-radius:12px;margin:0 2px}
    .book:not(.cut) div{border-radius:16px}`;
  // Drop the optional game from a page that has no room for it (large notation, roomy spacing).
  function fit(doc,height) {
    for(const section of doc.querySelectorAll('section')){
      const extra=section.querySelector('aside.bonus');
      section.style.minHeight='0';
      if(extra && section.getBoundingClientRect().height>height-6) extra.remove();
      section.style.minHeight='';
    }
  }
  return {top,bonus,draw,roll,ways,stars,quests,questMap,bookExtras,crayonKey,buddy,pie,toppingPizza,train,drumKit,frac,
    games,game,gamePage,values,ticks,css,fit};
})();
