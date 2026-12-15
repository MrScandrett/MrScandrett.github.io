(() => {
  'use strict';
  const root = document.querySelector('#ventures');
  const stories = [
    {
      name:'Millbrook Motors', place:'Michigan', era:'1908–1927', person:'Henry Ford',
      link:'../../engineering/pioneers/henry-ford.html', cost:4, market:30, sensitivity:3,
      pitch:'Can a workshop building one car at a time put a whole town on wheels?',
      lesson:'Ford’s moving assembly line cut production time. What happened to workers when the line set the pace?',
      rounds:[
        [1908,'The first order','Farmers need repairs miles from town. A dealer wants a cheaper model by spring.','Supply spare parts','Build a single model','A muddy county fair brings farmers to your booth.','A rail delay keeps dealers away.'],
        [1913,'A moving line','The chassis now travels past each crew. Workers say the pace leaves little time to check fittings.','Rotate and train crews','Add a second conveyor','A road club orders a fleet.','A steel shortage slows deliveries.'],
        [1914,'Friday payroll','Skilled mechanics keep leaving. Who gets the next share of your budget?','Raise wages','Buy faster presses','A rival closes for repairs.','A rival offers free servicing.'],
        [1927,'A change of gears','Drivers want comfort. Dealers still have orders for the old model.','Redesign the cabin','Finish the old run','New roads open upstate.','Buyers wait for next year’s model.']
      ]
    },
    {
      name:'Relay Computer Co.', place:'California', era:'1976–2001', person:'Steve Jobs',
      link:'../pioneers/steve-jobs.html', cost:5, market:22, sensitivity:2,
      pitch:'Take a hobby computer from a garage bench to a pocket-sized music player.',
      lesson:'Early personal computers reached hobbyists first. How did interfaces and industrial design change who could use them?',
      rounds:[
        [1976,'The club demo','Your circuit board works. The local shop wants fifty, but few customers own a soldering iron.','Assemble and test boards','Ship kits in bulk','A club newsletter prints your address.','Memory chips arrive late.'],
        [1984,'Point and click','A mouse and picture menus make the new machine easier to learn. Demos take staff time.','Run hands-on demos','Expand dealer shipments','Teachers visit the showroom.','Buyers stick with familiar software.'],
        [1998,'The comeback','Three nearly identical desktops confuse shoppers. A retailer offers more shelf space.','Simplify the lineup','Stock every store','A design magazine features your case.','A price war breaks out.'],
        [2001,'Music in motion','Your pocket player holds hundreds of tracks. Finding one on a tiny screen takes too long.','Test a new dial','Reserve more drives','College radio covers the launch.','A new disc player undercuts you.']
      ]
    },
    {
      name:'Firefly Pictures', place:'Hollywood', era:'1923–1955', person:'Walt Disney',
      link:'../../2d-design/pioneers/walt-disney.html', cost:2, market:32, sensitivity:4,
      pitch:'Grow a two-desk cartoon studio into a place families can visit together.',
      lesson:'Animation studios expanded from shorts into features and parks. How does owning a story affect what a studio can build next?',
      rounds:[
        [1923,'Two desks for rent','Your first short follows a firefly through a rainstorm. A theater wants a weekly series.','Polish the first short','Reuse painted sets','A matinee sells out.','A projector breaks downtown.'],
        [1928,'A contract expires','The distributor owns your old cast. A new musical short could give you a fresh start.','Create your own cast','License a ready series','Sound equipment reaches more theaters.','Small theaters postpone sound upgrades.'],
        [1937,'A feature gamble','Can a lantern maker’s quest hold an audience for an hour? The release date is approaching.','Screen a rough cut','Hire another ink crew','Reviewers praise the score.','A snowstorm empties theaters.'],
        [1955,'Beyond the screen','Families can walk through the lantern village. Long lines wind past the entrance.','Add shade and rest areas','Build a second tram','A holiday fills the hotels.','Rain closes the parade route.']
      ]
    }
  ];

  // Project the same parcel in every era. Units follow the two street axes.
  function district(i, preview=false) {
    const stage=preview?4:history.length;
    const machines=preview?2:(capacity-9)/5;
    const visitors=preview?3:trust;
    const [sky,haze,far,grass,wall,shade,roof,trim]=[
      ['#bd6260','#ffd18c','#93504b','#919059','#d27748','#853f35','#504550','#ffe3a4'],
      ['#42869d','#ffe7af','#577d89','#77a879','#ffedc7','#ab9782','#30616c','#8affdf'],
      ['#30295c','#ed89a0','#57376c','#407974','#faad74','#9d4857','#704478','#ffe578']
    ][i];
    const names=[
      ['Repair shed','Motor works','Assembly hall','Factory district','Industrial complex'],
      ['Garage bench','Hardware shop','Design lab','Research center','Technology campus'],
      ['Drawing room','Cartoon studio','Sound stage','Film lot','Lantern park']
    ][i];
    const repeat=(n,f)=>Array.from({length:n},(_,j)=>f(j)).join('');
    const point=(x,y,z=0)=>[200+x-y,49+(x+y)/2-z];
    const at=(x,y,z,body)=>`<g transform="translate(${point(x,y,z)})">${body}</g>`;
    const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
    const rect=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
    const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
    const box=(x,y,z,w,d,h,top,left,right)=>at(x,y,z,
      path(`M${-d} ${d/2}l${w} ${w/2}v${-h}l${-w} ${-w/2}Z`,left)+
      path(`M${w} ${w/2}l${-d} ${d/2}v${-h}l${d} ${-d/2}Z`,right)+
      path(`M0 ${-h}l${w} ${w/2}l${-d} ${d/2}l${-w} ${-w/2}Z`,top));
    const ink='#202b3c';
    const building=(x,y,w,d,h)=>{
      let b=box(x+6,y,0,w+6,d,1,'#243c4355',grass,grass)+box(x,y,0,w,d,h,roof,wall,shade);
      for(let k=4;k<w-7;k+=11) for(let z=6;z<h-6;z+=14)
        b+=at(x+k,y+d,z,`<g transform="skewY(26.565)">${rect(0,-8,8,9,ink)+rect(1,-7,6,6,trim)+rect(3,-7,1,6,shade)}</g>`);
      for(let k=4;k<d-6;k+=10)
        b+=at(x+w,y+k,h-5,`<g transform="skewY(-26.565)">${rect(-7,0,7,9,ink)+rect(-6,1,5,6,trim)}</g>`);
      b+=box(x-2,y-2,h,w+4,d+4,3,roof,ink,ink);
      if(i===0&&stage) {
        b+=box(x+7,y+7,h+3,8,8,27,ink,wall,shade)+at(x+11,y+11,h+29,repeat(3,j=>`<g class="v-smoke" style="animation-delay:-${j}s">${dot(0,0,6,'#fff1cf')}</g>`));
      } else if(i===1) {
        b+=repeat(3,j=>box(x+4+j*10,y+4,h+3,8,14,2,'#62b6be',ink,ink));
      } else b+=box(x+5,y+5,h+3,20,8,4,shade,wall,ink);
      return b;
    };
    const tree=(x,y)=>at(x,y,0,rect(-2,-15,4,15,'#684135')+dot(0,-18,10,'#204f4c')+dot(-3,-21,8,'#428169')+dot(-5,-24,5,'#9eb966'));
    const car=box(0,0,0,28,13,7,trim,wall,shade)+box(6,1,7,14,11,7,roof,ink,ink)+
      [5,22].map(x=>at(x,13,0,dot(0,0,4,ink)+dot(0,0,1.6,trim))).join('');
    const wheel=at(104,48,42,path('M-23 42L0 -5 23 42H16L0 9 -16 42Z',ink)+
      '<g class="v-spin"><circle r="36" stroke="#ffdb84" stroke-width="3" fill="none"/>'+
      repeat(12,j=>`<g transform="rotate(${j*30})"><path d="M0 0V36" stroke="#ffda90"/>${dot(0,36,5,j%2?trim:'#ff7567')}</g>`)+dot(0,0,7,trim)+'</g>');
    const result=!preview && choice!==null;
    const build=(step,art)=>result&&stage===step?`<g class="v-build">${art}</g>`:art;
    const person=(coat,j,worker=false)=>rect(-3,-5,2,5,ink)+rect(1,-5,2,5,ink)+
      rect(-4,-12,8,8,coat)+dot(0,-15,4,j%2?'#ad6949':'#ffca92')+
      rect(-4,-19,9,3,worker?'#ffbd32':ink)+(worker?`<g class="v-arm" style="animation-delay:-${j*.3}s">${rect(-8,-10,6,3,coat)}</g>`:'');
    const goods=[
      rect(-6,-4,12,5,wall)+dot(-4,1,2,ink)+dot(4,1,2,ink),
      rect(-5,-7,10,8,wall)+rect(-4,-6,8,5,ink)+rect(-3,-5,5,2,trim),
      dot(0,-4,5,ink)+dot(0,-4,3,trim)+dot(0,-4,1,ink)
    ][i];
    const line=box(65,101,4,65,8,4,ink,shade,roof)+
      repeat(13,j=>box(66+j*5,101,8,1,8,1,'#b1c4bf',ink,ink))+
      repeat(3,j=>at(69+j*21,99,5,person('#327ba2',j,true)))+
      repeat(3,j=>at(70+j*21,105,10,`<g data-goods="${j}">${goods}</g>`));
    const counter=repeat(visitors-1,j=>build(result&&choice===0&&j===visitors-2?stage:-1,
      box(9+j*13,107,4,11,9,9,trim,wall,shade)+at(14+j*13,110,15,dot(0,-2,3,trim))));
    const queue=repeat(preview?5:10,j=>at(120-j*12,124,4,`<g data-buyer="${j}" class="v-customer" style="animation-delay:-${j*.24}s">${person([trim,'#bc4743','#45578b','#218376'][j%4],j)}</g>`));
    const label=names[stage];
    return `<div class="v-scene"><svg viewBox="0 0 400 220" role="img" aria-label="${label}, ${machines} extra production stations and ${visitors-1} customer counters, three workers and a customer line">
      <defs><linearGradient id="dawn${i}" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset="1" stop-color="${haze}"/></linearGradient></defs>
      ${rect(0,0,400,110,'url(#dawn'+i+')')+dot(310,41,26,trim)}
      <g class="v-cloud">${repeat(7,j=>rect(j*67-30,10+j*17%37,35+j*3,3,'#fff6d54a'))}</g>
      ${repeat(27,j=>rect(j*16,38+j*31%39,17,65,far)+rect(j*16+3,45+j*31%39,8,3,haze))}
      ${rect(0,88,400,132,grass)+box(-100,134,0,460,38,1,'#414655',ink,ink)+repeat(18,j=>box(-92+j*26,152,1,13,2,0,'#fedc98',ink,ink))}
      ${box(-4,-4,0,142,134,4,'#cbb590','#95755e','#735b50')}
      ${repeat(4,j=>tree(-12,36+j*27))+repeat(3,j=>tree(149,j*25))}
      ${stage>=2?build(2,building(12,3,48,27,32)):tree(15,20)}
      ${stage>=3?build(3,building(65,3,48,26,46)):tree(77,12)}
      ${build(1,building(6,35,stage?63:43,43,stage?36:24))}
      ${i===2&&stage===4?build(4,wheel):stage===4?build(4,building(82,35,43,38,34)):tree(108,45)}
      ${repeat(machines,j=>build(result&&choice===1&&j===machines-1?stage:-1,box(77+j*13,83,4,10,16,10,roof,shade,ink)+box(78+j*13,85,14,8,8,4,trim,wall,shade)))}
      ${i===0?at(17,92,5,car):i===1?repeat(3,j=>box(10+j*17,90,4,14,11,8,wall,shade,ink)+box(12+j*17,91,12,10,6,9,wall,ink,shade)+at(14+j*17,97,15,rect(0,-4,5,4,trim))):repeat(6,j=>box(7+j*9,78,18,9,13,4,j%2?trim:'#ff6262',j%2?trim:shade,ink))}
      ${counter+line+queue}
      ${at(9,145,3,'<g class="v-drive">'+car+'</g>')}
      </svg><span>${preview?'Future site':label} · ${preview?stories[i].rounds[3][0]:stage+'/4'}</span></div>`;
  }
  let index, story, cash, trust, capacity, history, choice, price;
  function show(content, focus=true) {
    clearInterval(timer);
    drag=null;
    root.innerHTML=content;
    const footer=root.querySelector('footer');
    if(footer && !get(".v-map")) footer.insertAdjacentHTML('beforeend', '<button data-motion>'+(root.classList.contains('still')?'Resume motion':'Pause motion')+'</button>');
    const heading=root.querySelector('h2');
    heading.tabIndex=-1;
    if(focus) heading.focus({preventScroll:true});
  }
  function menu(focus) {
    show(`<header><small>Tycoon builder / Historical fiction</small>
      <h2>Build a business through time</h2>
      <p>Four turning points. Start with 40 credits and finish with 100 and at least 3 trust.</p></header>
      <div class="shelf">${stories.map((s,i)=>`<article>${district(i,true)}
      <div class="copy"><small>${s.place} · ${s.era}</small><h3>${s.name}</h3>
      <p>${s.pitch}</p><p>Inspired by <a href="${s.link}">${s.person}</a></p>
      <button class="go" data-start="${i}">Start in ${s.rounds[0][0]} →</button></div></article>`).join('')}</div>
      <footer><a href="#starter-workshop">Play &amp; edit Lemonade Stand</a> · <a href="#lemonade-engine-app">Open Tycoon Studio</a></footer>`,focus);
  }
  // Each branch has a permanent process improvement and an optional advanced part.
  const labs=[
    {title:'Motor car',fields:['Body','Engine'],parts:[['Runabout','Touring','Coach'],['Standard','Twin','Economy']],tech:['Passenger surveys','Enclosed cabin','Parts gauges','Fuel metering']},
    {title:'Computer',fields:['Interface','Memory'],parts:[['Keys','Control pad','Dial'],['Base','Expanded','Compact']],tech:['Usability tests','Rotary controls','Board layout','Chip integration']},
    {title:'Firefly character',fields:['Wings','Lighting'],parts:[['Round','Leaf','Double'],['Flat','Glow','Stencil']],tech:['Audience tests','Layered artwork','Reusable cels','Mask printing']}
  ];
  let design, research, tint, page;
  const colors=['#ffb653','#69dccb','#ff8886'];
  const paints=['Amber','Jade','Coral'];
  function lab() {
    if(index===1 && history.length>=3) return {...labs[1],title:'Pocket player',fields:['Interface','Storage']};
    return labs[index];
  }
  const cost=()=>story.cost-Number(research.includes(2))+[0,1,2][design[0]]+[0,1,index===2?-0.5:-1][design[1]];
  const appeal=()=>2*Number(research.includes(0))+[0,3,7][design[0]]+[0,2,-1][design[1]];
  function model() {
    return [paints[tint],...design.map((v,k)=>lab().parts[k][v]),lab().title].join(' · ');
  }
  function drawing() {
    const [a,b]=design,c=colors[tint],ink='#102534';
    const rect=(x,y,w,h,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${f}"/>`;
    const circle=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const many=(n,f)=>Array.from({length:n},(_,j)=>f(j)).join('');
    let art;
    if(index===0) {
      art=rect(27,42,122,19,c)+rect(20,38,41,19,c)+rect(25,33,6,7,'#fff4cb')+
        rect(62,16,4,30,c)+rect(67,20,18+20*a,23,'#91cddb')+
        (a?rect(58,13,51+20*a,6,c)+rect(85,18,4,25,c)+rect(102+20*a,18,6,26,c):'')+
        many([3,6,2][b],j=>rect(27+j*5,42,2,10,ink))+
        [46,125].map(x=>circle(x,61,15,ink)+circle(x,61,10,'#f3deb9')+circle(x,61,6,c)).join('');
    } else if(index===1) {
      const pocket=history.length===3;
      art=rect(50,6,80,65,c)+rect(57,12,66,28,ink)+
        many([4,8,3][b],j=>rect(62+j*7,20,5,14-j%3*4,c))+
        (a===2?circle(90,55,13,ink)+circle(90,55,5,c):a?rect(86,43,8,23,ink)+rect(78,51,24,7,ink):many(8,j=>rect(60+j*8,50,5,8,ink)))+
        (pocket?'':rect(38,70,104,7,'#eee2cb')+rect(132,16,19,54,c)+rect(135,24,12,4,ink));
    } else {
      art=(b===1?circle(90,53,29,c+'55'):'')+[-1,1].map(d=>`<g transform="translate(90 44) scale(${d} 1)"><ellipse cx="26" cy="-5" rx="${a===1?32:24}" ry="${a===1?9:16}" transform="rotate(-22)" fill="#aff1eb"/>${a===2?circle(31,14,13,'#76bbb5'):''}</g>`).join('')+
        circle(90,53,18,c)+circle(90,29,15,ink)+circle(84,28,4,'white')+circle(96,28,4,'white')+
        (b===2?rect(73,50,34,5,ink):'')+circle(77,12,4,c)+circle(103,12,4,c);
    }
    return `<svg viewBox="0 0 180 82" role="img" aria-label="${model()}">${art}</svg>`;
  }
  function workshop() {
    const l=lab(), points=history.length+1-research.length;
    const effects=[['Base','+1 cost / +3 buyers','+2 cost / +7 buyers'],['Base','+1 cost / +2 buyers',index===2?'−0.5 cost / −1 buyer':'−1 cost / −1 buyer']];
    get('.v-lab').innerHTML=page===1?`<div class="v-sample">${drawing()}<div>${l.title}<br>${colors.map((c,j)=>`<button data-tint="${j}" aria-label="${paints[j]}" aria-pressed="${j===tint}" style="color:${c}">●</button>`).join('')}</div></div>
      ${l.fields.map((field,k)=>`<small>${field}</small><div class="v-parts">${l.parts[k].map((name,j)=>{
        const locked=j===2&&!research.includes(2*k+1);
        return `<button data-part="${k}:${j}" aria-pressed="${design[k]===j}" ${locked?'disabled':''}>${name}<span>${locked?'Needs '+l.tech[2*k+1]:effects[k][j]}</span></button>`;
      }).join('')}</div>`).join('')}`:
      `<p>${points} research point(s) left. Earn one each round. Upgrades last for this campaign.</p>
      ${[0,2].map(k=>`<div class="v-branch">${[k,k+1].map(j=>{
        const owned=research.includes(j), locked=j%2&&!research.includes(j-1);
        const effect=['+2 buyers','Unlock '+l.parts[0][2],'−1 batch cost','Unlock '+l.parts[1][2]][j];
        return `<button data-tech="${j}" ${owned||locked||!points?'disabled':''}>${l.tech[j]}<span>${effect}</span>${owned?'✓ Learned':locked?'Requires '+l.tech[j-1]:'Spend 1 point'}</button>`;
      }).join(' → ')}</div>`).join('')}`;
    get('.v-lab').insertAdjacentHTML('beforeend','<div class="v-summary" role="status"></div><button class="go" data-page="0">Back to launch →</button>');
    preview();
  }
  const ford=['The Henry Ford · Chronology','https://www.thehenryford.org/collections/explore/popular-research-topics/ford-motor-co-chronology-1903-2003'];
  const museum=['Computer History Museum','https://computerhistory.org/apple-timeline/'];
  const studio=['D23 · Disney History','https://d23.com/disney-history/'];
  // Original classroom headlines, historical summaries, then fictional leads by prior decision.
  const issues=[
    [
      ['A car for the country road','Ford introduced the Model T in 1908. What would a farmer need if the nearest mechanic lived a day away?',ford,'The county fair offers a demonstration plot.'],
      ['The chassis comes to the crew','In 1913 Ford began moving chassis past workers at Highland Park. Who controls the pace when the line moves?',['The Henry Ford · Assembly photographs','https://www.thehenryford.org/collections/explore/sets/detail/henry-ford-assembly-line'],'Farmers who bought spare parts invite you to a field day.','Your single model fits a neighboring shop’s tools. Rent its line.'],
      ['A five-dollar day','In 1914 Ford introduced a five-dollar workday for eligible workers. How much does replacing experienced staff cost?',ford,'Your trained crews offer public maintenance classes.','The second conveyor can run an extra shift.'],
      ['The last Model T rolls out','In 1927 Ford ended Model T production and introduced the Model A. When should a factory retire a successful design?',ford,'Long-serving mechanics offer a reunion road show.','Your faster presses can handle a rush order for panels.']
    ],[
      ['A computer on one board','Steve Wozniak built the Apple-1 in 1976. Buyers still needed a keyboard and display. Who could use it straight away?',['Computer History Museum · 1976','https://www.computerhistory.org/timeline/1976/'],'A hobby club offers a table at its next meeting.'],
      ['A mouse on the desktop','Apple introduced the Macintosh in 1984. Its graphical interface let people point at objects. Which commands became easier to learn?',museum,'Owners of your tested boards offer to host a demonstration.','Your kit supplier has extra packing benches for rent.'],
      ['The family computer gets color','Apple introduced the iMac in 1998. How might a distinctive case help a shopper compare machines?',['Computer History Museum · Core, p. 21','https://computerhistory.org/wp-content/uploads/2019/08/core-2009.pdf#page=21'],'Your demo instructors invite parents to a trial class.','Your regional dealers offer warehouse space for final assembly.'],
      ['A music library in a pocket','Apple announced the iPod in October 2001. Read the release. Which claim could you test with a stopwatch?',['Apple · Original press release','https://www.apple.com/newsroom/2001/10/23Apple-Presents-iPod/'],'Fans of your single desktop offer to exhibit the player.','Stores can share their stockrooms for packing players.']
    ],[
      ['A short film wins a series','In 1923 Walt Disney secured distribution for the Alice Comedies. Why might a distributor want to see a pilot first?',studio,'A neighborhood theater offers a Saturday preview.'],
      ['Sound changes the contract','After losing control of an earlier cartoon character, Disney released a synchronized sound short in 1928. Who owns the cast when a contract ends?',studio,'A critic remembers your polished debut and invites a screening.','The painted sets free up a room for a second camera.'],
      ['An evening of animation','Disney premiered a feature-length animated film in 1937. How long must a studio pay artists before selling its first ticket?',studio,'Your original cast can headline a traveling puppet show.','Your licensing partner can supply extra film prints.'],
      ['A story becomes a place','Disneyland opened in California in 1955. What must a storyteller plan when visitors choose their own path?',studio,'Families from your test screening volunteer to host opening night.','Your extra artists can paint signs for another entrance.']
    ]
  ];
  let accepted=false;
  const fee=()=>accepted?5:0;
  function dispatch(n) {
    const [title,text,[source,url],invite,extra]=issues[index][n];
    const prior=history[n-1];
    const boost=prior?.choice===1;
    const lead=boost?extra:invite;
    const effect=boost?'+3 capacity':'+3 buyers';
    const mast=['The Motor Gazette','Silicon Valley Bulletin','The Picture Post'][index];
    const report=`<div class="v-paper edition-${index}"><b>${mast}</b>
      <div>Classroom edition · ${story.rounds[n][0]} · Historical record</div>
      <h3>${title}</h3><p>${text}</p><a href="${url}" target="_blank" rel="noopener noreferrer">${source} ↗</a></div>`;
    return {report,lead,effect,boost};
  }
  function readIssue() {
    const {report,lead,effect}=dispatch(history.length);
    get('.v-lab').innerHTML=report+`<small>Fictional offer · This launch only</small>
      <p>${history.length?'After “'+history.at(-1).action+'” — ':''}${lead}</p>
      <div class="row"><button data-offer="1" aria-pressed="${accepted}" ${cash<20?'disabled':''}>Accept · −5 credits<span>${effect}</span></button>
      <button data-offer="0" aria-pressed="${!accepted}">Pass · Free</button></div>
      <div class="v-summary" role="status"></div><button class="go" data-page="0">Plan launch →</button>`;
    showOffer();
  }
  function showOffer() {
    const baseline=estimate(0,false), offer=estimate(0,true);
    get('.v-summary').textContent=cash<20?'Keep 15 credits for launch. You need 20 to accept.':
      `At current settings, expected net with offer: ${offer.net} · without: ${baseline.net}. ${accepted?'Accepted':'Passed'}.`;
  }
  function changePage(n) {
    page=n;
    get('.v-plan').hidden=!!n;
    get('.v-lab').hidden=!n;
    root.querySelectorAll('.v-switch button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.page===n));
    if(n===3) readIssue();
    else if(n) workshop();
    else { get('.v-lab').replaceChildren(); preview(); }
  }
  function start(i) {
    design=[0,0]; research=[]; tint=0;
    zoom=speed=1; x=y=panel=0; minutes=480;
    index=i;
    story=stories[i];
    cash=40; trust=1; capacity=9; history=[]; price=story.cost+3;
    plan();
  }
  let zoom=1, x=0, y=0, drag, timer, minutes=480, speed=1, panel=0;
  const get=selector=>root.querySelector(selector);
  function camera(scale,dx,dy) {
    const frame=get('.v-map');
    const clamp=(v,n)=>Math.max(-n,Math.min(n,v));
    zoom=Math.max(1,Math.min(3,scale));
    x=clamp(dx,frame.clientWidth*(zoom-1)/2);
    y=clamp(dy,frame.clientHeight*(zoom-1)/2);
    frame.style.transform=`translate(${x}px,${y}px) scale(${zoom})`;
    frame.style.setProperty('--inverse',1/zoom);
    frame.classList.toggle('magnified',zoom>1);
    get('[data-camera="reset"]').textContent=Math.round(100*zoom)+'%';
  }
  root.addEventListener('pointerdown',e=>{
    const map=e.target.closest('.magnified');
    if(!map||e.target.closest('button')||e.button!==0) return;
    map.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,left:e.clientX-x,top:e.clientY-y};
  });
  root.addEventListener('pointermove',e=>{
    if(drag&&drag.id===e.pointerId) camera(zoom,e.clientX-drag.left,e.clientY-drag.top);
  });
  root.addEventListener('lostpointercapture',()=>drag=null);
  root.addEventListener('keydown',e=>{
    if(!e.target.matches('.v-port')) return;
    const dir={ArrowUp:[0,24],ArrowDown:[0,-24],ArrowLeft:[24,0],ArrowRight:[-24,0]}[e.key];
    if(dir){e.preventDefault();camera(zoom,x+dir[0],y+dir[1]);}
  });
  window.addEventListener('resize',()=>{if(get('.v-map')) camera(zoom,x,y);});
  function clock(tick=false) {
    const paused=root.classList.contains('still');
    get('[data-clock]').textContent='Shift '+(1+Math.floor((minutes-480)/600))+' · '+String(8+Math.floor(((minutes-480)%600)/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
    if(tick) return;
    root.querySelectorAll('[data-speed]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.speed===(paused?0:speed)));
    get('.v-map').getAnimations?.({subtree:true}).forEach(a=>a.updatePlaybackRate(speed));
  }
  const chains=[
    ['Stamp','Assemble','Deliver'],
    ['Wire','Test','Ship'],
    ['Draw','Edit','Screen']
  ];
  let beat=0;
  // Replay one batch per beat after the line fills. The ledger settles only at launch.
  function flow() {
    const planning=!!get('[data-sell]');
    const {buyers,sold}=planning?estimate():history.at(-1);
    const done=planning||beat>=sold+2;
    const counts=chains[index].map((_,j)=>planning?sold:Math.min(sold,Math.max(0,beat-j)));
    const waiting=buyers-(planning?0:counts[2]);
    root.querySelectorAll('[data-buyer]').forEach((el,j)=>{
      el.style.display=j<waiting?'':'none';
      el.classList.toggle('unserved',j>=waiting-(buyers-sold));
    });
    root.querySelectorAll('[data-goods]').forEach((el,j)=>{
      el.style.visibility=(planning?sold>0:beat>j&&beat<=sold+j)?'visible':'hidden';
    });
    const status=planning?'Plan':done?'Final':'Replay';
    const text=chains[index].map((name,j)=>name+' '+counts[j]).join(' → ');
    get('.v-flow').textContent=status+' · '+text+' · '+waiting+(done&&!planning?' missed':' in line')+(waiting>10?' (10 shown)':'');
    get('.v-map').classList.toggle('v-idle',!sold||(!planning&&done));
  }
  function inspect(n) {
    panel=n;
    const last=history.at(-1);
    const limit=get('[data-sell]')?estimate().limit:last.limit;
    const planning=!!get('[data-sell]');
    const demand=planning?estimate().buyers:last.buyers;
    const notes=[
      `Capacity · ${limit} batches per launch. Each costs ${cost()} credits. At this price each sale contributes ${price-cost()} toward the ${15+fee()}-credit fixed cost.`,
      `Market · ${demand} ${planning?'expected buyers before events':'buyers after events'}. ${demand>limit?(demand-limit)+' more than capacity.':(limit-demand)+' production slots may go unused.'} Each trust point adds two buyers.`,
      last?`Accounts · Last launch sold ${last.sold} batches for ${last.sold*last.price} credits. Costs totaled ${last.sold*last.cost+15+last.fee}. Net since opening: ${cash-40}.`:
        'Accounts · Opening balance 40 credits. Each launch costs 15 plus production costs. Finish with 100 credits and 3 trust.'
    ];
    get('.v-note').textContent=notes[n];
    root.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.panel===n));
  }
  function screen(round,body,aside) {
    const labels=['Production','Market','Accounts'];
    show(`<div class="v-head"><small>${story.name} · ${round[0]}</small>
      <div class="stats">${cash}/100 credits　 ${trust}/3 trust　 Capacity ${capacity}</div></div>
      <div class="desk"><div class="v-left" tabindex="-1">
      <button type="button" data-jump="orders">Go to decisions ↓</button>
      <div class="v-tools"><b data-clock></b>
      ${[0,1,2,4].map(s=>`<button data-speed="${s}">${s?s+'×':'Pause'}</button>`).join('')}
      <button data-camera="out" aria-label="Zoom out">−</button><button data-camera="reset" aria-label="Reset view"></button><button data-camera="in" aria-label="Zoom in">+</button></div>
      <div class="v-port" tabindex="0" aria-label="Company grounds. Zoom in, then drag or use arrow keys to pan.">
      <div class="v-map">${district(index)}
      ${labels.map((l,k)=>`<button class="v-pin" style="left:${[44,38,65][k]}%;top:${[32,65,49][k]}%" aria-label="Inspect ${l}" data-panel="${k}">${k+1}</button>`).join('')}</div></div>
      <div class="v-flow"></div>
      <div class="v-tabs">${labels.map((l,k)=>`<button data-panel="${k}">${k+1} · ${l}</button>`).join('')}</div>
      <div class="v-note" role="status"></div></div>
      <div class="v-orders" tabindex="-1"><button type="button" data-jump="left">↑ Company view</button><small>${story.rounds.map(r=>r===round?'['+r[0]+']':r[0]).join(' → ')}</small>
      <h2>${round[1]}</h2>${choice===null?'<div class="v-switch"><button data-page="0" aria-pressed="true">Launch</button><button data-page="1">Design</button><button data-page="2">Research</button><button data-page="3">News</button></div>':''}
      <div class="v-plan"><p>${aside}</p>${body}</div><div class="v-lab" hidden></div></div></div>
      <footer><button data-menu>Change company</button><a href="${story.link}">${story.person}’s story</a>
      <span>Zoom and drag to explore. Speed controls the replay. Gold counters add trust. Red outlines mark missed buyers.</span></footer>`);
    beat=0;
    flow();
    camera(zoom,x,y);
    inspect(panel);
    clock();
    timer=setInterval(()=>{
      if(document.hidden||root.classList.contains('still')) return;
      if(!get('[data-sell]') && beat<history.at(-1).sold+2) {
        beat+=speed;
        flow();
      }
      minutes+=speed;
      clock(true);
    },1000);
  }
  function plan() {
    choice=null; page=0; accepted=false;
    const r=story.rounds[history.length];
    screen(r,`<small>Decision ${history.length+1} of 4 · Invest 15 credits</small>
      <div class="row"><button data-choice="0" aria-pressed="false">${r[3]}<span>+1 trust · 2 more buyers</span></button>
      <button data-choice="1" aria-pressed="false">${r[4]}<span>+5 capacity per round</span></button></div>
      <div class="v-spec"></div><label>Price · <output>${price}</output> credits
      <input type="range" min="${Math.ceil(cost())}" max="10" value="${price}"></label>
      <p id="forecast" aria-live="polite">Choose an investment to preview sales.</p>
      <button class="go" data-sell disabled>Launch →</button>`,r[2]+` Raising price by 1 loses ${story.sensitivity} buyers.`);
    preview();
    changePage(3);
  }
  function estimate(shock=0,withOffer=accepted) {
    const extra=withOffer && history.at(-1)?.choice===1;
    const buyers=Math.max(0,story.market+(withOffer&&!extra?3:0)+appeal()+2*(trust+(choice===0))-story.sensitivity*price+shock);
    const limit=capacity+(choice===1?5:0)+(extra?3:0);
    const sold=Math.min(buyers,limit);
    return {buyers,sold,limit,net:sold*(price-cost())-15-(withOffer?5:0)};
  }
  function preview() {
    flow();
    inspect(panel);
    const spec=model()+' · '+cost()+' per batch · '+(appeal()>=0?'+':'')+appeal()+' buyers vs. base';
    get('.v-spec').textContent=spec+(accepted?' · Offer: '+dispatch(history.length).effect+' for 5 credits':'');
    if(get('.v-summary')) get('.v-summary').textContent=spec+' · '+estimate().buyers+' buyers at '+price+' credits';
    if(choice===null) return;
    const {buyers,sold,net}=estimate();
    root.querySelector('#forecast').textContent=`Forecast · ${buyers} buyers, ${sold} sales, ${net>=0?'+':''}${net} credits after costs. An event may shift demand by 3.`;
    root.querySelector('[data-sell]').disabled=false;
  }
  function sell() {
    const r=story.rounds[history.length];
    const shock=Math.random()<0.5?-3:3;
    const {buyers,sold,net,limit}=estimate(shock);
    const {lead,effect}=dispatch(history.length);
    if(choice===0) trust++; else capacity+=5;
    cash+=net;
    history.push({choice,limit,fee:fee(),lead,effect,shock,model:model(),cost:cost(),year:r[0],action:r[3+choice],price,buyers,sold,net});
    const done=history.length===story.rounds.length || cash<15;
    screen(r,`<small>${r[3+choice]} · Results</small><p>${history.at(-1).model}</p><h3>${net>=0?'+':''}${net} credits</h3>
      <p>${sold} batches × (${price} price − ${cost()} cost) − ${15+fee()} fixed = ${net}</p>
      <p>${buyers>sold?`${buyers-sold} buyers left empty-handed. More capacity or a higher price could help.`:buyers<limit?`${limit-buyers} slots went unused. Would a lower price attract enough extra buyers?`:'Demand exactly matched capacity.'}</p>
      <button class="go" data-next>${done?'See final ledger':'Continue to '+story.rounds[history.length][0]} →</button>`,
      `${accepted?effect+' for 5 credits. ':''}${r[shock>0?5:6]} Demand ${shock>0?'+3':'−3'}. You reached ${buyers} buyers.`);
  }
  function ledger() {
    const result=cash<15?'Out of working capital':cash>=100&&trust>=3?'A business built to last':trust<3?'Trust fell short':'Cash fell short';
    show(`<small>${story.name} / Final ledger</small><h2>${result}</h2>
      <div class="stats">${cash} / 100 credits · ${trust} / 3 trust</div>
      ${history.map((h,n)=>`<p><strong>${h.year}</strong> · ${h.action} · ${h.model} · ${h.sold} of ${h.buyers} served at ${h.price} · Net ${h.net}</p><details class="v-back"><summary>Read the ${h.year} edition and review your decision</summary>${dispatch(n).report}<p>Fictional offer · ${h.lead} ${h.fee?h.effect+' for 5 credits':'Passed'}.</p><p>Market event · ${story.rounds[n][h.shock>0?5:6]} Demand ${h.shock>0?'+3':'−3'}.</p></details>`).join('')}
      <p>${cash<15?'You need 15 credits to fund another launch. ':''}${story.lesson}</p>
      <p><a href="${story.link}">Read about ${story.person}</a> and identify one difference from your fictional company.</p>
      <div class="row"><button class="go" data-start="${index}">Replay</button><button data-menu>Choose another company</button></div>`);
  }
  root.addEventListener('input',e=>{
    if(e.target.type!=='range') return;
    price=Number(e.target.value);
    root.querySelector('output').textContent=price;
    preview();
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if(!b) return;
    const d=b.dataset;
    if ('jump' in d) {
      const section = get(d.jump === 'orders' ? '.v-orders' : '.v-left');
      section.focus({preventScroll:true});
      section.scrollIntoView({block:'start'});
      return;
    }
    if('offer' in d) {
      accepted=d.offer==='1' && cash>=20;
      root.querySelectorAll('[data-offer]').forEach(el=>el.setAttribute('aria-pressed',el===b));
      preview();
      showOffer();
      return;
    }
    if('page' in d) {
      changePage(+d.page);
      get('.v-switch [data-page="'+page+'"]').focus({preventScroll:true});
      return;
    }
    if('part' in d || 'tint' in d || 'tech' in d) {
      if(b.disabled) return;
      if('part' in d) {
        const [k,j]=d.part.split(':').map(Number);
        design[k]=j;
      } else if('tint' in d) tint=+d.tint;
      else research.push(+d.tech);
      const slider=get('input[type=range]');
      slider.min=Math.ceil(cost());
      price=Math.max(price,Math.ceil(cost()));
      slider.value=price;
      get('output').textContent=price;
      const key=Object.keys(d)[0];
      workshop();
      const next=get('[data-'+key+'="'+d[key]+'"]');
      (next.disabled?get('.v-switch [data-page="2"]'):next).focus({preventScroll:true});
      return;
    }
    if('panel' in d) return inspect(+d.panel);
    if('camera' in d) return camera(d.camera==='reset'?1:zoom+(d.camera==='in' ? 0.5 : -0.5),x,y);
    if('speed' in d) {
      root.classList.toggle('still',d.speed==='0');
      if(+d.speed) speed=+d.speed;
      return clock();
    }
    if('motion' in d) {
      b.textContent=root.classList.toggle('still')?'Resume motion':'Pause motion';
      return;
    }
    if('start' in d) start(Number(d.start));
    if('menu' in d) menu(true);
    if('choice' in d) {
      choice=Number(d.choice);
      root.querySelectorAll('[data-choice]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      preview();
      return;
    }
    if('sell' in d && choice!==null) sell();
    if('next' in d) history.length===story.rounds.length||cash<15?ledger():plan();
    if(root.getBoundingClientRect().top<0) root.closest('section').scrollIntoView();
  });
  menu(false);
})();
