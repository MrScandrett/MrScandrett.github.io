// Hand-inked art for the rhythm worksheets. Shapes are a few control points; the brush turns them
// into strokes that swell and taper, with the heavier line on the side away from the light (top left),
// short hatching in the shadow, and a soft shade that disappears on black-ink copies (--shade).
// No randomness: the same drawing always gives the same markup, so a page and its key match.
window.rhythmInk = (() => {
  const INK='#1d1a1c';
  const r1=n=>+n.toFixed(1);
  // "x,y x,y!" where ! marks a corner.
  const parse=p=>Array.isArray(p)?p:p.trim().split(/\s+/).map(s=>{const [x,y]=s.replace('!','').split(',').map(Number);return {x,y,corner:s.endsWith('!')};});
  function sample(points,closed) {
    const p=parse(points),n=p.length,out=[];
    const at=i=>closed?p[(i+n)%n]:p[Math.max(0,Math.min(n-1,i))];
    const size=Math.max(...p.map(q=>q.x))-Math.min(...p.map(q=>q.x))+Math.max(...p.map(q=>q.y))-Math.min(...p.map(q=>q.y));
    const steps=size<24?3:5;
    for(let i=0;i<(closed?n:n-1);i++){
      const a=at(i),b=at(i+1),before=at(i-1),after=at(i+2);
      const ma=a.corner?{x:b.x-a.x,y:b.y-a.y}:{x:(b.x-before.x)/2,y:(b.y-before.y)/2};
      const mb=b.corner?{x:b.x-a.x,y:b.y-a.y}:{x:(after.x-a.x)/2,y:(after.y-a.y)/2};
      for(let k=0;k<steps;k++){
        const t=k/steps,t2=t*t,t3=t2*t,h=[2*t3-3*t2+1,t3-2*t2+t,-2*t3+3*t2,t3-t2];
        out.push({x:h[0]*a.x+h[1]*ma.x+h[2]*b.x+h[3]*mb.x,y:h[0]*a.y+h[1]*ma.y+h[2]*b.y+h[3]*mb.y});
      }
    }
    if(!closed)out.push(p[n-1]);
    if(closed){
      let area=0;
      out.forEach((q,i)=>{const w=out[(i+1)%out.length];area+=q.x*w.y-w.x*q.y;});
      if(area<0)out.reverse();
    }
    return out;
  }
  // Relative steps keep the markup small: a packet holds thousands of these strokes.
  const short=n=>String(n).replace(/^(-?)0\./,'$1.');
  function outline(pts) {
    let x=0,y=0,d='';
    pts.forEach((q,i)=>{
      const u=Math.round(q.x*10),v=Math.round(q.y*10),dx=(u-x)/10,dy=(v-y)/10;
      if(i&&!dx&&!dy)return;
      d+=(i?'l':'M')+short(dx)+(dy<0?'':' ')+short(dy);
      x=u;y=v;
    });
    return d+'Z';
  }
  function normals(pts,closed) {
    const n=pts.length;
    return pts.map((q,i)=>{
      const a=closed?pts[(i-1+n)%n]:pts[Math.max(0,i-1)],b=closed?pts[(i+1)%n]:pts[Math.min(n-1,i+1)];
      const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;
      return {x:dy/l,y:-dx/l};
    });
  }
  const paint=c=>c===undefined?'fill="none"':c[0]==='#'||c==='white'||c==='none'?`fill="${c}"`:`style="fill:var(--${c})"`;
  // Open brush stroke. flat keeps its full width to the ends.
  function line(points,w=2,color=INK,flat=false) {
    const pts=sample(points,false),nor=normals(pts,false);
    let len=0;
    const along=pts.map((q,i)=>len+=i?Math.hypot(q.x-pts[i-1].x,q.y-pts[i-1].y):0);
    const half=pts.map((q,i)=>{
      const t=along[i]/(len||1);
      return w/2*(flat?.93+.1*Math.sin(q.x*.19+q.y*.23):.28+.8*Math.sin(Math.PI*Math.min(1,t*.9+.07))**.7);
    });
    const left=pts.map((q,i)=>({x:q.x+nor[i].x*half[i],y:q.y+nor[i].y*half[i]}));
    const right=pts.map((q,i)=>({x:q.x-nor[i].x*half[i],y:q.y-nor[i].y*half[i]})).reverse();
    return `<path ${paint(color)} stroke="none" d="${outline([...left,...right])}"/>`;
  }
  function edge(pts,w,color) {
    const nor=normals(pts,true);
    const ring=side=>pts.map((q,i)=>{
      const shadow=Math.max(0,nor[i].x*.55+nor[i].y*.83);
      const k=side*w*(side>0?.5:.16+.62*shadow)*(.94+.1*Math.sin(q.x*.13+q.y*.17));
      return {x:q.x+nor[i].x*k,y:q.y+nor[i].y*k};
    });
    return `<path ${paint(color)} fill-rule="evenodd" stroke="none" d="${outline(ring(1))}${outline(ring(-1))}"/>`;
  }
  const rim=(points,w=2,color=INK)=>edge(sample(points,true),w,color);
  const name=d=>{let h=7;for(const c of d)h=(h*31+c.charCodeAt(0))>>>0;return 'i'+h.toString(36);};
  // Filled shape. shade = width of the shadow crescent, hatch = length of the shadow strokes.
  function form(points,fill='white',{w=2.2,shade=0,hatch=0,ink=INK}={}) {
    const pts=sample(points,true),d=outline(pts),nor=normals(pts,true);
    let s=`<path ${paint(fill)} stroke="none" d="${d}"/>`;
    if(shade){
      const id=name(d+shade);
      s+=`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path transform="translate(${-shade*.55} ${-shade})" style="fill:var(--shade)" fill-rule="evenodd" stroke="none" d="M-900-900H1200V1200H-900Z${d}"/></g>`;
    }
    if(hatch){
      let gap=0,k=0;
      pts.forEach((q,i)=>{
        if(i)gap+=Math.hypot(q.x-pts[i-1].x,q.y-pts[i-1].y);
        if(gap<4.2||nor[i].x*.72+nor[i].y*.69<.62)return;
        gap=0;k++;
        const l=hatch*(.65+.35*Math.sin(k*2.4));
        s+=line([{x:q.x-.6,y:q.y-.6},{x:q.x-l*.75,y:q.y-l*.45},{x:q.x-l*1.2,y:q.y-l*1.05}],1.15,ink);
      });
    }
    return s+edge(pts,w,ink);
  }
  function oval(x,y,rx,ry=rx,tilt=0,wobble=.018) {
    const c=Math.cos(tilt*Math.PI/180),s=Math.sin(tilt*Math.PI/180);
    return Array.from({length:10},(_,i)=>{
      const a=i*Math.PI/5,k=1+wobble*Math.sin(i*2.7+x+y),u=rx*k*Math.cos(a),v=ry*k*Math.sin(a);
      return {x:x+u*c-v*s,y:y+u*s+v*c};
    });
  }
  const dots=(list,r=1.1,color=INK)=>list.map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="${r1(r*(1+.25*Math.sin(i*2)))}" ry="${r}" ${paint(color)} stroke="none"/>`).join('');
  const move=(x,y,body,scale=1,turn=0)=>`<g transform="translate(${x} ${y})${turn?` rotate(${turn})`:''}${scale===1?'':` scale(${scale})`}">${body}</g>`;

  function star(x,y,r,fill='white') {
    const pts=Array.from({length:10},(_,i)=>{const a=Math.PI*i/5-Math.PI/2+.05,q=(i%2?r*.5:r*(1+.05*Math.sin(i*1.9)));return {x:x+q*Math.cos(a),y:y+q*Math.sin(a),corner:!(i%2)};});
    return form(pts,fill,{w:Math.max(1.6,r*.1),shade:r*.16,hatch:r>20?5:0})+(r>20?line([{x:x-r*.42,y:y-r*.2},{x:x-r*.2,y:y-r*.28},{x:x-r*.12,y:y-r*.5}],2,'white'):'');
  }

  // A small face for note friends and icons. On filled noteheads the ink is white.
  function face(x,y,ink=INK,s=1,asleep=false) {
    const back=ink===INK?'white':INK;
    const eye=dx=>asleep?line([{x:x+dx-5*s,y:y-4*s},{x:x+dx,y:y-1*s},{x:x+dx+5*s,y:y-4*s}],2.3*s,ink)+line([{x:x+dx-3*s,y:y-2*s},{x:x+dx-4.5*s,y:y+.5*s}],1.2*s,ink):
      `<path ${paint(ink)} stroke="none" d="${outline(sample(oval(x+dx,y-4*s,2.7*s,4*s,8),true))}"/><circle cx="${r1(x+dx-.8*s)}" cy="${r1(y-5.6*s)}" r="${r1(1.1*s)}" fill="${back}" stroke="none"/>`+
      line([{x:x+dx-3.5*s,y:y-10.5*s},{x:x+dx,y:y-12.3*s},{x:x+dx+3.5*s,y:y-11*s}],1.5*s,ink);
    return eye(-7.5*s)+eye(7.5*s)+line([{x:x-9*s,y:y+3*s},{x:x-3*s,y:y+8*s},{x:x+4*s,y:y+8*s},{x:x+9.5*s,y:y+2.5*s}],2.3*s,ink)+
      line([{x:x-10.5*s,y:y+4*s},{x:x-9*s,y:y+2.6*s},{x:x-7.4*s,y:y+2.2*s}],1.3*s,ink)+line([{x:x+8*s,y:y+1.8*s},{x:x+9.8*s,y:y+2.2*s},{x:x+11*s,y:y+3.6*s}],1.3*s,ink);
  }

  // ── Tempo, the note who hosts the pages (206 × 210) ─────────────────────
  const glove=(x,y,turn,flip=1)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${1.32*flip} 1.32)">`+
    form('-8,7! -12,0 -15,-5 -12,-10 -8,-6 -8,-15 -3,-19 1,-13 4,-18 9,-15 8,-8 13,-9 14,-4 10,3 8,8!','white',{w:2,shade:3})+
    line('0,-12 0,-7 1,-4',1.3)+line('7,-8 6,-4 6,-2',1.3)+line('-2,1 1,2 4,1',1.2)+form('-10,6! 0,8 10,6! 11,12 0,14 -11,12','white',{w:1.8})+'</g>';
  const shoe=(x,y,flip)=>`<g transform="translate(${x} ${y}) scale(${flip} 1)">`+
    form('6,-15! 8,-4 8,2! -14,3 -34,2! -37,-5 -31,-13 -18,-14 -8,-18!','sun',{w:2.2,shade:4,hatch:5})+
    form('10,0! 10,6! -36,6! -38,0 -14,2','white',{w:1.8})+line('-13,-16 -11,-12 -13,-9',1.6)+line('-18,-14 -16,-10 -18,-8',1.6)+line('-32,-9 -28,-11 -25,-11',1.6,'white')+'</g>';
  const hats={
    chef:()=>[form('42,76 25,66 23,46 39,36 44,19 63,11 80,16 98,17 110,33 110,52 99,67 72,74','white',{w:2.6,shade:7,hatch:8})+
      line('52,66 45,52 47,40',1.8)+line('68,66 66,48 71,33 68,26',2)+line('84,62 88,48 98,40',1.8)+line('40,38 47,38 52,43',1.8)+line('96,20 94,29 99,33',1.6)+
      form('38,88! 35,66! 68,60 104,59! 108,81! 72,84','white',{w:2.4,shade:5})+line('46,70 47,82',1.2)+line('58,67 59,80',1.2)+line('92,64 94,76',1.2)+line('104,66 105,75',1.2),
      // a wooden spoon
      line('160,118 170,92 178,70',5.5)+line('161,113 170,91 177,72',2.4,'sun')+form(oval(183,54,10,15,20),'sun',{w:2.2,shade:4})+line('179,50 181,45 186,43',1.5)],
    detective:()=>[form('34,86! 35,62 50,42 73,36 96,43 110,62 113,82! 74,80','sun',{w:2.6,shade:7,hatch:7})+
      line('73,37 69,58 70,80',1.4)+line('76,37 73,58 74,80',1.1)+line('52,43 45,62 46,84',1.4)+line('95,44 101,62 102,80',1.4)+line('37,62 72,55 109,62',1.4)+line('36,66 72,59 110,66',1.1)+line('35,76 72,69 112,75',1.4)+
      form('40,80 22,84 8,96 24,101 46,97 64,88!','sun',{w:2.4,shade:4,hatch:5})+line('22,94 34,90 48,88',1.2)+
      form('73,36 61,24 56,32 62,39','white',{w:1.8})+form('73,36 86,24 92,31 86,39','white',{w:1.8})+form(oval(74,36,5,4),'white',{w:1.8}),
      line('160,116 166,102 173,89',7.5)+line('161,112 166,102 171,93',2,'white')+form(oval(182,68,20,20),'white',{w:4.6})+rim(oval(182,68,16,16),1.2)+line('171,66 173,58 180,54',2.6,'white')+line('186,82 192,78 195,72',1.4)],
    phones:()=>[line('22,112 20,78 40,54 72,44 104,52 120,72',10,INK,true)+line('29,90 33,74 50,58 74,51 98,55',2.2,'white')+
      form('9,104 20,97 32,102 35,116 32,131 21,136 10,129 6,116','sun',{w:2.6,shade:5,hatch:6})+rim('14,108 22,104 28,110 28,122 22,129 14,125',1.4)+line('17,134 12,148 20,160 12,176',1.8),
      line('172,92 173,74 171,56',3)+form(oval(165,94,8,6,-18),INK)+line('171,56 184,60 186,74',3.2)+line('190,36 191,22',2)+form(oval(186,38,5,4,-18),INK)+line('156,60 150,54',1.6)+line('194,96 201,98',1.6)],
    engineer:()=>[form('36,82! 29,62 36,46 54,38 73,34 94,38 112,48 115,62 110,80! 72,82','sky',{w:2.6,shade:7,hatch:7})+
      line('52,40 43,58 46,80',1.5)+line('62,37 56,58 58,80',1.5)+line('73,35 71,58 72,80',1.5)+line('84,36 87,58 87,78',1.5)+line('95,39 102,57 101,77',1.5)+form(oval(73,34,5,3),'white',{w:1.6})+
      form('34,84! 72,76 112,74! 112,83! 72,86 36,93!','white',{w:2})+form('36,90 64,84 92,85! 78,97 50,104 30,102 24,96','sky',{w:2.4,shade:4,hatch:5})+line('34,97 50,96 68,91',1.2),
      // an oil can
      form('150,108! 148,92! 172,90! 175,106! 162,110','leaf',{w:2.2,shade:4,hatch:5})+form('152,92! 158,82 164,81 169,90!','white',{w:1.8})+line('163,82 172,66 188,58',3)+dots([[193,62],[196,69]],2)],
    party:()=>[form('40,88! 58,50 76,10! 92,44 110,78! 76,88','sun',{w:2.6,shade:6,hatch:7})+line('69,27 78,32 85,30',2)+line('60,46 76,54 93,48',2.2)+line('51,65 74,74 102,64',2.4)+
      dots([[74,42],[66,62],[86,62],[58,78],[80,82],[96,74]],2.6,'white')+[-80,-50,-20,10,40,70,100,130,160,190,220,250].map(a=>line([{x:76,y:11},{x:76+7*Math.cos(a/57.3),y:11+7*Math.sin(a/57.3)},{x:76+12*Math.cos((a+14)/57.3),y:11+12*Math.sin((a+14)/57.3)}],2.4)).join('')+
      ['40,88','50,90','61,91','72,90','83,88','94,85','105,80'].map((p,i)=>form(oval(...p.split(',').map(Number),7,5.5,-8+i),'white',{w:1.7})).join(''),
      form('160,112! 168,86 190,70! 198,82! 178,102','hot',{w:2.2,shade:4,hatch:5})+form(oval(194,76,4,8,-32),'white',{w:1.8})+line('166,104 176,98',1.3)+line('200,62 206,52',1.8)+line('186,60 184,48',1.8)+line('204,76 206,78',1.8)],
    crown:()=>[form('38,88! 26,44! 41,58 50,62! 55,42 62,26! 70,44 77,58! 84,40 94,24! 97,42 103,56! 108,50 115,42! 111,78! 74,86','sun',{w:2.6,shade:6,hatch:7})+
      line('36,76 72,75 112,67',1.8)+[[26,42],[62,23],[94,21],[115,39]].map(([x,y])=>form(oval(x,y,4.6),'white',{w:1.8})).join('')+
      form('52,78! 58,73! 64,78! 58,85!','hot',{w:1.6})+form(oval(77,79,5,4),'sky',{w:1.6})+form('90,75! 96,70! 102,74! 97,81!','leaf',{w:1.6})+line('34,58 36,66',2,'white')+line('61,36 58,46',2,'white'),
      line('160,120 167,96 174,74',5)+line('161,115 167,96 173,79',1.8,'sun')+star(179,58,17,'sun')+line('196,40 201,34',1.6)+line('160,42 156,36',1.6)+line('200,62 206,62',1.6)],
    explorer:()=>[form('37,80! 39,58 54,42 74,36 95,42 108,57 111,76! 74,78','leaf',{w:2.6,shade:7,hatch:7})+line('57,42 49,58 49,78',1.3)+line('92,42 99,58 100,74',1.3)+form(oval(74,36,6,3.4),'white',{w:1.8})+
      line('38,72 74,66 110,69',1.6)+form('12,96 36,79 74,73 112,74 121,82 104,86 74,86 40,98','leaf',{w:2.5,shade:4,hatch:5})+line('24,93 46,84 70,81',1.2)+
      form(oval(74,57,10,10),'white',{w:2.2})+form(oval(74,57,6,6),'sun',{w:1.4})+line('56,30 50,22',1.7)+line('93,31 99,23',1.7),
      // a rolled map
      form('148,118! 154,86! 178,80! 190,92! 186,120! 168,124','white',{w:2.2,shade:4})+line('158,110 166,102 172,106 180,96',1.6)+line('177,90 183,96',2)+line('183,90 177,96',2)+line('160,92 166,90',1.3)],
    artist:()=>[form('31,82 18,66 24,46 48,34 78,30 106,36 118,52 111,70 92,78 60,80','sky',{w:2.6,shade:8,hatch:8})+line('76,32 79,22 86,16',4)+line('40,52 54,44 70,42',2.6,'white')+line('54,74 70,70 88,70',1.4)+
      form('40,87! 70,79 108,75! 109,82! 72,87 42,94!','white',{w:2}),
      line('154,130 166,102 176,78',5.5)+line('156,124 166,102 174,82',2,'sun')+form('171,80! 175,68! 184,72! 180,84!','white',{w:1.8})+line('174,74 182,78',1.1)+form('174,68! 172,54 184,36! 193,52 185,72!','leaf',{w:2.2,shade:4,hatch:5})+line('180,64 180,54 184,46',1.2)+form('196,74 200,82 196,87 192,82','leaf',{w:1.6})]
  };
  const legs=(a=62,b=94,y=156)=>[a,b].map(x=>line(`${x},${y} ${x-2},${y+18} ${x},188`,6)+line(`${x-4},178 ${x+4},178`,2,'white')).join('')+shoe(a,200,1)+shoe(b,200,-1)+line(`${a-46},208 ${a+20},209 ${b+46},208`,2.2);
  // Big eyes, round nose, open grin. Drawn around (76, 120) and moved where it is needed.
  const grin=()=>form(oval(62,108,11,16,4),'white',{w:2.2})+form(oval(92,104,11,16,4),'white',{w:2.2})+
    [[65,111],[95,107]].map(([x,y])=>`<path ${paint(INK)} stroke="none" d="${outline(sample(oval(x,y,6,9.2,4),true))}"/><path fill="white" stroke="none" d="M${x} ${y}L${x-7} ${y-9}L${x+1} ${y-10}Z"/><circle cx="${x+2}" cy="${y+4}" r="1.2" fill="white" stroke="none"/>`).join('')+
    line('51,90 58,84 66,86',3)+line('84,82 92,78 100,82',3)+
    line('51,130! 72,138 104,122!',3)+form('56,132! 76,137 101,124! 99,139 86,150 70,149 60,142',INK,{w:1.4})+form('70,145 80,139 92,141 86,148 76,149','hot',{w:.8})+form('62,134! 72,137 82,136! 80,141 71,142 64,139','white',{w:.8})+
    form(oval(79,124,7,5.4,-10),'hot',{w:2,shade:2})+line('75,122 77,120',1.6,'white')+line('48,133 50,128 55,127',2)+line('102,120 106,119 108,123',2)+
    [[38,129],[43,131],[111,114],[116,114]].map(([x,y])=>line([{x:x+2,y:y-4},{x,y},{x:x-1,y:y+3}],1.7,'blush')).join('');
  const shake=list=>list.map(p=>line(p,1.8)).join('');
  const stick=(x,y,u,v)=>line(`${x},${y} ${(x+u)/2},${(y+v)/2} ${u},${v}`,6,INK,true)+line(`${x},${y} ${(x+u)/2},${(y+v)/2} ${u},${v}`,2.6,'sun',true)+form(oval(u,v,6,5),'sun',{w:2});
  const hosts={
    drum:()=>legs(68,108,162)+line('38,120 10,112 12,76',6)+line('138,120 168,112 166,76',6)+
      form('32,78! 33,150! 88,168 143,150! 144,78! 88,92','hot',{w:2.8,shade:9,hatch:11})+line('54,86 55,108',1.6)+line('122,86 121,108',1.6)+line('42,96 42,132',3.4,'white')+
      form('28,142! 88,160 148,142! 148,153! 88,172 28,153!','sky',{w:2.4,shade:3})+form('27,74! 88,92 149,74! 149,85! 88,103 27,85!','sky',{w:2.4,shade:3})+form(oval(88,74,61,19,0,.004),'sky',{w:2.6})+form(oval(88,73,53,14,0,.004),'white',{w:1.8})+
      stick(6,58,66,74)+stick(172,56,108,74)+glove(12,70,18)+glove(166,70,-18,-1)+move(19,24,grin(),.9)+shake(['78,50 74,40','92,50 94,39','106,54 112,45']),
    guitar:()=>legs(70,104,166)+line('44,122 16,118 10,92',6)+line('134,122 158,116 160,92',6)+
      form('80,62! 79,14! 97,14! 98,62!','sky',{w:2.4})+line('85,14 86,62',1)+line('89,14 89,62',1)+line('93,14 93,62',1)+['79,24 97,24','79,34 97,34','79,44 98,44'].map(p=>line(p,1.6)).join('')+
      form('76,16! 73,-2 88,-8 103,-2 100,16!','hot',{w:2.4,shade:3})+[[70,1],[70,9],[106,1],[106,9]].map(([x,y])=>form(oval(x,y,4,3),'sun',{w:1.8})).join('')+
      form('89,56 108,56 126,66 130,84 124,98 130,112 144,128 140,154 118,170 89,172 60,170 38,154 34,128 48,112 54,98 48,84 52,66 70,56','hot',{w:3,shade:10,hatch:11})+line('44,132 43,146 50,157',4,'white')+line('57,76 60,68 68,64',3,'white')+
      form('72,158! 106,158! 107,165! 71,165!','sun',{w:2})+move(20,-4,grin(),.9)+glove(9,86,-8)+glove(161,86,8,-1)+shake(['30,64 24,56','36,54 32,44','146,62 154,54'])
  };
  function mascot(hat) {
    if(hosts[hat])return move(8,10,hosts[hat](),.95);
    const [head,prop]=(hats[hat]||hats.party)();
    return move(24,6,legs()+line('28,130 10,132 3,146',6)+line('124,126 144,134 156,126',6)+glove(0,156,192)+prop+glove(159,120,8,-1)+
      form('121,110! 121,60 121,10! 129,8! 130,60 130,106!',INK,{w:1.4})+line('124,98 124,60 124,20',1.5,'white')+form(oval(76,122,54,42,-16,.012),'hot',{w:3,shade:11,hatch:12})+
      line('34,112 40,97 50,89',4.5,'white')+line('31,122 32,118',3.4,'white')+grin()+head+shake(['-14,128 -19,122','-10,120 -13,113']),.94);
  }

  // Notes with faces keep real notation: whole and half noteheads stay open, the others are filled.
  function buddy(value,dotted) {
    if(value===0)return `<path transform="translate(28 62) scale(.095 -.095)" d="${rhythmOutlines.rest4}" fill="${INK}" stroke="none"/>`+line('62,30! 72,29! 63,40! 74,39!',2.2)+line('76,12! 88,10! 77,24! 90,23!',2.6);
    const open=value<=2,x=value===1?45:36,y=value===1?52:73;
    const head=oval(x,y,value===1?32:25,value===1?22:19,-18,.01);
    return (value===1?'':line('58,68 58.5,40 58,9',4.6,INK,true))+(value===8?form('57,8! 60,24 72,32 80,44 75,60! 73,46 66,38 57,34!',INK,{w:1}):'')+
      (open?form(head,'white',{w:value===1?5:4,shade:0,hatch:5}):form(head,INK,{w:1.4}))+(open?'':line([{x:17,y:76},{x:19,y:67},{x:26,y:61}],2.2,'white'))+
      face(x,y+1,open?INK:'white',.98)+(dotted?form(oval(77,75,5,5),INK,{w:1}):'');
  }

  // ── Small icons (88 × 84) ───────────────────────────────────────────────
  const voices={
    mouse:()=>form(oval(19,22,16,17),'white',{w:2.6,hatch:5})+rim(oval(20,24,9,10),1.6)+form(oval(69,21,16,17),'white',{w:2.6,hatch:5})+rim(oval(68,23,9,10),1.6)+
      form('44,20 62,26 71,44 66,62 52,76 44,79 36,76 22,62 17,44 26,26','white',{w:3,hatch:7})+face(44,46,INK,1.35)+form('39,55! 44,53 49,55! 46,60 42,60',INK,{w:1})+
      line('26,58 14,55 3,57',1.5)+line('27,63 15,65 6,71',1.5)+line('62,58 74,55 85,57',1.5)+line('61,63 73,65 82,71',1.5)+line('41,21 39,14 43,11',1.8)+line('46,21 47,13 51,11',1.8),
    robot:()=>line('44,18 43,9',3)+form(oval(43,7,5.5),'white',{w:2.2})+form('14,20! 44,17 75,19! 77,74! 44,77 13,75!','white',{w:3,hatch:7})+form('12,36! 5,37! 4,55! 12,56!','white',{w:2.2})+form('77,36! 84,37! 85,55! 77,56!','white',{w:2.2})+
      form(oval(30,39,9.5),'white',{w:2.4})+form(oval(59,39,9.5),'white',{w:2.4})+dots([[32,40],[61,40]],4)+dots([[30.6,38],[59.6,38]],1.3,'white')+form('26,56! 63,55! 64,67! 26,68!','white',{w:2})+
      line('35,56 35,67',1.5)+line('44,56 45,67',1.5)+line('54,56 54,67',1.5)+line('27,61 45,62 63,61',1.3)+dots([[19,25],[70,25],[19,69],[71,69]],1.6),
    ghost:()=>form('13,80! 14,44 19,20 36,8 54,8 70,21 75,46 76,78! 66,70 58,79! 49,71 41,80! 31,71 23,80!','white',{w:3,hatch:8})+face(44,40,INK,1.35,true)+line('25,28 31,20 38,17',1.6)+line('28,62 30,55',1.4)+line('60,64 59,56',1.4)+
      line('74,10! 82,9! 75,17! 83,16!',1.7),
    giant:()=>form('44,12 62,14 74,28 78,50 70,68 54,79 34,79 18,68 10,50 14,28 26,14','white',{w:3,hatch:8})+
      ['14,30 8,18 16,16','22,20 18,6 28,11','34,14 33,1 42,9','48,13 52,1 57,11','62,17 71,6 71,18','73,28 83,20 79,32'].map(s=>line(s,4.4)).join('')+
      line('20,35 30,32 39,38',4.6)+line('50,38 59,32 69,35',4.6)+dots([[32,45],[57,45]],3.6)+dots([[31,43.6],[56,43.6]],1.1,'white')+form('41,47 48,47 52,55 45,59 38,55','white',{w:2})+
      line('24,62 36,67 54,67 66,61',3)+form('33,66! 40,67! 37,74!','white',{w:1.7})+form('50,67! 57,65! 55,73!','white',{w:1.7})
  };

  // ── Props ────────────────────────────────────────────────────────────────
  function wheel(x,y,r) {
    let s=form(oval(x,y,r,r,0,.01),'white',{w:r*.2,shade:r*.2})+rim(oval(x,y,r*.72,r*.72,0,.01),r*.09);
    for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;s+=line([{x:x+r*.2*Math.cos(a),y:y+r*.2*Math.sin(a)},{x:x+r*.72*Math.cos(a),y:y+r*.72*Math.sin(a)}],r*.13,INK,true);}
    return s+form(oval(x,y,r*.24),'sun',{w:r*.1});
  }
  const puff=(x,y,s=1)=>move(x,y,form('-16,6 -20,-3 -11,-9 -5,-17 6,-14 16,-12 19,-2 13,6 2,9 -8,10','white',{w:2,hatch:4})+line('-8,-3 -3,-8 3,-5 1,-1',1.5)+line('7,-3 11,-6 13,-2',1.3),s);
  const engine=()=>puff(128,22)+puff(96,12,.6)+
    form('98,74! 97,54 90,40! 122,40! 116,54 115,74!','hot',{w:2.6,shade:5,hatch:6})+form('87,34! 106,32 125,34! 124,42! 106,43 88,42!','sun',{w:2.2})+
    form('66,72! 100,70 134,71! 142,80 143,96 136,108! 66,108!','sky',{w:2.8,shade:8,hatch:8})+line('82,72 80,90 82,107',2)+line('86,72 84,90 86,107',1.2)+line('122,72 125,90 122,107',2)+line('92,78 104,77 114,78',3,'white')+
    form(oval(82,66,7,8),'sun',{w:2})+form('74,72! 90,72! 88,76! 76,76!','white',{w:1.5})+
    form('20,34! 44,32 68,34! 68,112! 44,114 20,112!','sky',{w:2.8,shade:7,hatch:7})+form('9,34! 14,22 44,17 74,21 80,34! 44,37','hot',{w:2.6,shade:5,hatch:5})+
    form('30,46! 58,45! 58,71! 31,72!','white',{w:2.2})+line('44,46 45,71',1.4)+line('35,62 41,53',1.4)+dots([[26,80],[62,80],[26,104],[62,104]],1.5)+line('30,88 44,86 58,88',1.4)+
    form(oval(146,82,7,10),'sun',{w:2.2})+line('154,76 161,72',1.6)+line('155,84 163,84',1.6)+
    form('14,108! 80,110 146,108! 147,118! 80,121 14,119!','hot',{w:2.2,shade:3})+form('144,110! 156,124 166,142! 140,142!','sun',{w:2.2})+line('146,114 148,140',1.5)+line('150,118 156,140',1.5)+
    wheel(38,126,19)+wheel(82,129,16)+wheel(116,129,16)+line('38,130 82,133 116,132',5)+dots([[38,130],[82,133],[116,132]],1.5,'white');
  const carWheels=()=>wheel(17,16,13)+wheel(103,16,13)+line('32,13 60,15 88,13',3);
  function cymbal(x,y,rx,turn) {
    return move(x,y,form(oval(0,0,rx,7,0,.01),'sun',{w:2.2,shade:3})+rim(oval(0,-.5,rx*.7,4.4),.9)+rim(oval(0,-1,rx*.42,2.6),.9)+form('-7,-2! -5,-7 0,-9 5,-7 7,-2! 0,0','sun',{w:1.7})+line(`${-rx*.8},-1 ${-rx*.6},-4 ${-rx*.35},-5`,1.5,'white')+line('0,-9 0,-14',2.4),1,turn);
  }
  function drum(x,y,w,h) {
    const r=w/2,t=w*.13;
    let s=form(`${x-r},${y}! ${x-r+1},${y+h}! ${x},${y+h+t} ${x+r-1},${y+h}! ${x+r},${y}! ${x},${y+t}`,'sky',{w:2.4,shade:7,hatch:8})+form(oval(x,y,r,t,0,.008),'white',{w:3})+rim(oval(x,y,r-5,t-2.4,0,.01),1)+
      line(`${x-r},${y+h-5} ${x},${y+h+t-5} ${x+r},${y+h-5}`,2.2);
    for(const k of [-.62,0,.62]){const u=x+r*k,v=y+t*(1-k*k*.8);s+=form(`${u-2.6},${v+5}! ${u+2.6},${v+5}! ${u+2.2},${v+h*.55}! ${u-2.2},${v+h*.55}!`,'white',{w:1.4})+line(`${u},${v+h*.55} ${u},${v+h-6}`,1.4);}
    return s;
  }
  function drumKit() {
    let claws='';
    for(let i=0;i<8;i++)claws+=`<g transform="rotate(${i*45+22} 184 92)">${form('180,36! 188,36! 187,49! 181,49!','white',{w:1.6})}</g>`;
    return line('60,66 60,118',3,INK,true)+line('60,112 48,130 36,146',3)+line('60,112 72,130 84,146',3)+line('60,116 60,146',3)+
      line('300,38 301,116',3,INK,true)+line('301,112 290,130 278,146',3)+line('301,112 312,130 324,146',3)+line('301,116 301,146',3)+form(oval(60,90,4,3),'white',{w:1.6})+form(oval(300,84,4,3),'white',{w:1.6})+
      cymbal(60,60,37,-3)+form(oval(60,67,35,4.5),'sun',{w:2})+cymbal(299,32,33,9)+
      line('104,104 96,124 88,146',3)+line('132,104 138,126 146,146',3)+drum(118,78,58,22)+line('226,132 224,146',3)+line('268,132 271,146',3)+drum(247,82,62,46)+
      line('146,132 136,142 128,148',3.4)+line('222,132 232,142 240,148',3.4)+form(oval(184,92,56,55,0,.006),'hot',{w:3,shade:6})+claws+form(oval(184,92,45,44,0,.006),'white',{w:2.6})+rim(oval(184,92,41.5,40.5,0,.006),1)+
      line('134,72 142,56 156,46',3,'white')+line('96,40 144,66',3.6)+line('94,52 140,78',3.6)+form(oval(97,41,4,2.6,28),'white',{w:1.6})+form(oval(95,53,4,2.6,28),'white',{w:1.6});
  }
  const crayon=c=>form('6,4! 26,3.4 60,4 99,3.6! 99,22! 60,22.6 26,22 6,22.4! 4,13',c,{w:1.9,shade:3})+form('99,5.4! 106,6.4 112,9! 120,10.4 127,11.4 127.4,14.8 120,16 112,17.4! 106,19.6 99,20.6!',c,{w:1.8,shade:2.4})+
    line('12,4 13.4,9 11.6,14 13,22',1.5)+line('16,4 17.4,9 15.6,14 17,22',1)+line('91,4 92.4,9 90.6,14 92,22',1.5)+line('87,4 88.4,9 86.6,14 88,22',1)+line('112,9.4 113,13 112,17',1)+line('102,8.6 106,9 109,10.4',1.5,'white')+line('20,6.4 50,5.8 84,6.4',1.2,'white')+
    form(oval(52,13.2,32,7.2,0,.012),'white',{w:1.1});
  const cloud=()=>form('20,60 4,56 3,42 14,33 18,18 36,15 47,4 68,2 82,12 98,10 114,18 118,32 131,41 130,55 114,62 92,60 68,64 44,61','white',{w:2.8,shade:6,hatch:8})+
    line('20,34 26,27 35,28 35,34',1.8)+line('47,10 55,8 60,13',1.7)+line('98,18 107,20 109,28 103,31',1.8)+line('12,49 18,53 26,51',1.6)+line('108,52 116,52 121,47',1.6)+face(67,36,INK,1.35)+
    [[46,42],[50,43],[87,41],[91,40]].map(([x,y])=>line([{x:x+1.5,y:y-2.5},{x:x-.5,y:y+2}],1.4,'blush')).join('');
  const scissors=()=>line('24,14 44,10 68,2',5)+line('24,14 44,18 68,27',5)+line('30,13 46,9 62,4.4',1.4,'white')+line('30,15.4 46,19 62,24',1.4,'white')+form(oval(12,6.4,8.6,5.4,16),'white',{w:3})+form(oval(12,22.4,8.6,5.4,-16),'white',{w:3})+dots([[28,14.3]],1.8,'white');
  const die=body=>form('5,3! 18,2.4 30,3! 32.4,5 32,18 31.6,30! 30,32.4 17,32 4,32! 2.4,30 2.6,17 3,5!','white',{w:2.2,shade:2.5})+body;
  const pip=(x,y)=>form(oval(x,y,2.8,2.8,0,.06),INK,{w:.6});

  // ── Food ─────────────────────────────────────────────────────────────────
  const pepperoni=(x,y,r=5)=>form(oval(x,y,r,r*.95,0,.05),'white',{w:r*.26,hatch:r>7?3:0})+dots([[x-r*.35,y-r*.25],[x+r*.3,y+r*.2],[x+r*.1,y-r*.5]].map(p=>p.map(r1)),r*.12)+dots([[r1(x-r*.1),r1(y+r*.55)]],r*.1);
  const chip=(x,y,r=4.6)=>form([{x:x+r*.1,y:y-r*1.05},{x:x+r*.7,y:y-r*.35},{x:x+r,y:y+r*.45},{x,y:y+r*.8},{x:x-r,y:y+r*.4},{x:x-r*.6,y:y-r*.4}],'white',{w:r*.28})+line([{x:x-r*.3,y:y-r*.2},{x:x-r*.5,y:y+r*.2}],r*.2);
  const leaf=(x,y,turn)=>move(x,y,form('-5,0! -1,-3 5,0! 0,3','white',{w:1})+line('-4,0 4,0',.7),1,turn);
  // Slices are exact wedges; the crust, cuts and toppings on top are drawn by hand. 100 × 100.
  function pie(pieces,{shade=0,treat='pizza',toppings='all'}={}) {
    const turn=2*Math.PI/pieces,at=(t,d)=>({x:50+d*Math.sin(t),y:50-d*Math.cos(t)}),cookie=treat==='cookie';
    const ring=(r,bump,n)=>Array.from({length:n},(_,i)=>at(i*2*Math.PI/n,r+bump*Math.sin(i*2.3)));
    let s=form(ring(46.2,cookie?.9:.6,22),'white',{w:2.3,shade:0,hatch:cookie?5:3.4});
    for(let i=0;i<shade;i++)s+=pieces===1?'<circle cx="50" cy="50" r="45" fill="#bbb" stroke="none"/>':`<path fill="#bbb" stroke="none" d="${outline([at(0,0),...Array.from({length:13},(_,k)=>at((i+k/12)*turn,45))])}"/>`;
    if(!cookie){
      s+=rim(ring(39,.8,26),1.2);
      for(let i=0;i<19;i++){const t=i*.331+.1,d=42+Math.sin(i*3)*.9;s+=line([at(t,d),at(t+.045,d+.5),at(t+.085,d)],.9);}
    } else for(let i=0;i<14;i++){const p=at(i*2.4,14+(i*7)%27);s+=dots([[r1(p.x),r1(p.y)]],.6);}
    if(pieces>1)for(let i=0;i<pieces;i++)s+=line([at(i*turn,0),at(i*turn+.015,24),at(i*turn,47)],pieces>8?1.4:1.9,INK,true);
    if(toppings==='none')return s;
    for(let i=0;i<(toppings==='first'?1:pieces);i++){
      const a=(i+.5)*turn;
      const spots=pieces===1?[[0,0],[.4,25],[1.6,23],[2.9,26],[4.1,23],[5.3,25]]:pieces===2?[[a-.95,24],[a,16],[a+.8,27]]:pieces<=4?[[a-.36,28],[a+.3,20]]:pieces<=8?[[a,27]]:[];
      spots.forEach(([t,d],k)=>{const p=at(t,d);s+=cookie?chip(p.x,p.y,pieces>4?3.8:4.8):pepperoni(p.x,p.y,(pieces>4?4.6:5.6)+.3*Math.sin(i*2+k));});
      if(pieces<=4&&!cookie){const p=at(a+(pieces===1?.9:pieces===2?.35:.46),pieces===4?32:33);s+=leaf(r1(p.x),r1(p.y),40+i*67);}
    }
    return s;
  }
  const leafy='52,15 60,5 79,4! 70,17 58,20';
  const berry=(x,y,r)=>form(oval(x,y,r,r*.97,0,.012),'white',{w:2.2,hatch:7})+form([0,1,2,3,4,5,6,7,8,9].map(i=>{const a=i*Math.PI/5-1.4,q=i%2?r*.2:r*.46;return {x:x-1+q*Math.cos(a),y:y-r*.28+q*.8*Math.sin(a),corner:!(i%2)};}),'white',{w:1.5})+line([{x:x-r*.72,y:y+r*.05},{x:x-r*.68,y:y+r*.35},{x:x-r*.45,y:y+r*.62}],1.4);
  const fruits={
    pear:()=>form('50,21 60,24 64,37 71,49 80,63 76,78 60,86 50,87 38,86 24,78 20,63 29,49 36,37 40,24','white',{w:2.6,hatch:10})+line('50,23 48,13 54,4',4.4)+form('53,14 63,4 82,5! 72,17 60,19','white',{w:2,hatch:3})+line('55,14 66,11 78,6',1.2)+line('65,11 68,7',.9)+line('68,10 71,14',.9)+
      line('28,62 29,71 35,78',1.7)+line('42,32 40,40 36,46',1.4)+dots([[46,54],[54,62],[43,70],[58,46],[51,76],[38,60],[62,70]],.9)+line('46,86 50,83 54,86',1.6),
    apple:()=>form('50,28 61,20 78,22 89,38 86,58 73,78 60,85 50,81 39,85 26,78 13,58 11,38 22,22 39,20','white',{w:2.6,hatch:10})+line('36,25 43,30 50,32 58,30 65,25',1.8)+line('50,31 48,18 42,7',4.2)+form(leafy,'white',{w:2,hatch:3})+line('54,16 64,12 75,6',1.2)+line('62,13 65,8',.9)+line('66,11 69,15',.9)+
      line('20,38 19,50 25,62',2)+line('26,33 23,36',1.8)+dots([[48,44],[60,52],[42,58],[55,66],[66,40],[36,46]],.9)+line('45,83 50,79 55,83',1.5),
    blueberry:()=>form('60,14 70,4 88,5! 79,17 67,19','white',{w:2,hatch:3})+line('62,14 74,11 85,6',1.1)+form('44,14 32,5 16,9! 26,19 38,19','white',{w:2,hatch:3})+line('42,14 30,12 19,9',1.1)+berry(51,31,21)+berry(30,61,23)+berry(70,62,23),
    watermelon:()=>form('4,30! 26,26 50,25 75,26 96,30! 91,52 76,72 50,82 24,72 9,52','white',{w:2.6,hatch:6})+line('10,32 15,50 29,66 50,73 71,66 85,50 90,32',1.7)+line('13,32 19,49 31,62 50,69 69,62 81,49 87,32',1)+
      ['14,58 18,56','24,69 28,64','38,77 40,72','62,77 60,72','77,69 72,64','87,57 82,55'].map(p=>line(p,2)).join('')+[[26,40,-18],[40,37,-6],[54,39,4],[69,38,14],[34,51,-12],[48,53,0],[62,51,12]].map(([x,y,t])=>move(x,y,form('0,-4.2! 2.2,.6 0,3 -2.2,.6',INK,{w:.6})+line('-.8,0 -.6,1.4',.7,'white'),1,t)).join(''),
    pineapple:()=>['46,36 30,30 20,17! 36,22 48,32','54,36 70,30 80,17! 64,22 52,32','46,34 37,20 37,5! 46,16 51,30','54,34 63,20 64,5! 54,16 49,30','48,34 45,17 50,1! 55,17 52,34'].map(p=>form(p,'white',{w:1.9})).join('')+
      form('50,32 63,36 71,50 70,70 60,84 50,87 40,84 30,70 29,50 37,36','white',{w:2.6,hatch:6})+['36,38 52,56 70,66','30,50 44,66 62,82','48,33 60,46 71,54','30,66 38,76 46,86','64,38 48,56 30,66','70,50 56,66 38,82','52,33 40,46 29,54','70,66 62,76 54,86'].map(p=>line(p,1.2)).join('')+dots([[50,44],[40,56],[60,56],[50,66],[40,74],[60,74]],1.2),
    // One-clap fruits for Keep the Beat. Each needs its own outline so it reads without the word.
    peach:()=>form('49,26 62,18 80,24 89,42 85,62 70,77 50,88! 31,78 16,62 11,42 20,24 37,18','white',{w:2.6,hatch:10})+line('49,26 38,40 36,58 43,74 50,87',2.2)+form('50,25! 64,8 88,10! 78,24 62,28!','white',{w:2.2,hatch:3})+line('53,23 68,17 84,12',1.3)+form('48,25! 40,10 22,6! 24,18 36,25!','white',{w:2.2})+line('46,23 36,16 26,9',1.3)+
      dots([[66,40],[72,50],[62,54],[70,62],[58,66],[26,44],[25,54],[60,42]],1)+line('18,42 18,50 22,58',1.8),
    plum:()=>form('50,22 64,25 74,40 76,58 69,76 52,87 35,80 25,63 25,45 35,28','white',{w:2.8,hatch:11})+line('49,23 58,36 60,54 54,72',2)+line('50,24 51,12 47,3',4.2)+form('52,14! 62,5 78,6! 70,17 60,19!','white',{w:2,hatch:3})+line('54,14 64,11 74,8',1.2)+line('32,42 30,54 34,65',2.4)+line('38,34 36,37',1.8)+dots([[66,40],[68,56],[62,68],[42,60]],.9),
    lime:()=>form('6,52! 13,46 20,34 36,27 53,29 66,38 72,48 80,53! 71,58 64,70 49,78 32,77 18,68 12,57','white',{w:2.6,hatch:8})+dots([[26,42],[36,36],[24,54],[34,50],[32,62],[42,66]],1)+line('18,44 25,36 34,33',1.7)+
      form(oval(68,58,27,27,0,.008),'white',{w:2.6})+rim(oval(68,58,22,22,0,.008),1.4)+Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,b=a+Math.PI/4,at=(t,r)=>({x:68+r*Math.cos(t),y:58+r*Math.sin(t)});return rim([{...at(a+.39,4),corner:true},{...at(a+.12,18),corner:true},at((a+b)/2,20),{...at(b-.12,18),corner:true}],1.3);}).join(''),
    shh:()=>form(oval(50,62,42,18,0,.006),'white',{w:2.6,hatch:5})+rim(oval(50,60,27,10,0,.008),1.5)+line('16,58 24,51 34,48',1.6)+line('40,60 48,62 54,60',1.1)+`<text x="50" y="30" text-anchor="middle" font-family="Hand,Comic Sans MS,sans-serif" font-size="27" fill="${INK}" stroke="none">shh…</text>`+line('80,24! 88,23! 81,32! 90,31!',1.6)
  };
  // Coloring-book wagon: four wheels, one per beat.
  function wagon(filled) {
    let s=form('6,13! 50,11 94,13! 95,56! 50,58 5,56!','white',{w:2.4})+line('6,50 50,52 94,50',1.4)+line('3,12 50,9 97,12',3.4)+line('0,60 50,61 100,60',2.6)+dots([[10,18],[90,18],[10,46],[90,46]],.9);
    for(let i=0;i<4;i++){const x=17+i*22;s+=`<circle cx="${x}" cy="71" r="10" fill="${i<filled?'#aaa':'white'}" stroke="none"/>`+rim(oval(x,71,10,10,0,.012),2.4)+rim(oval(x,71,2.8),1.4);}
    return s;
  }
  const toppings={
    pepperoni:()=>pepperoni(15,15,11.5),olives:()=>[9,22].map((x,i)=>form(oval(x,13+i*5,6.8),'white',{w:2,hatch:3})+form(oval(x,13+i*5,2.6),INK,{w:.6})).join(''),
    mushroom:()=>form('2,17! 5,8 15,3 25,8 28,17! 20,18 10,18','white',{w:1.9,hatch:3})+form('11,17! 19,17! 20,27 15,28 10,27','white',{w:1.8})+dots([[10,10],[18,8],[21,13]],1)+line('12,18 13,22',.9),
    chip:()=>chip(15,16,9.5),sprinkles:()=>move(11,10,form('-8,-3 8,-3 8,3 -8,3','white',{w:1.6}),1,-20)+move(19,21,form('-8,-3 8,-3 8,3 -8,3','white',{w:1.6}),1,14),
    candy:()=>star(15,16,13),none:()=>rim(oval(15,15,11),1)+line('9,21 15,15 21,9',1)
  };
  return {INK,line,form,rim,oval,dots,move,star,face,mascot,buddy,voices,wheel,engine,carWheels,drumKit,crayon,cloud,scissors,die,pip,pie,fruits,wagon,toppings};
})();
