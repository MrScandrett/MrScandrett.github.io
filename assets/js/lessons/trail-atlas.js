// Each record follows the game's stop order. A name check keeps remixed
// itineraries from inheriting misleading coordinates or historical claims.
function trailAtlasData(key) {
  const records={
    oregon:{
      names:'Independence, Missouri|Kansas River|Fort Kearny|Chimney Rock|Fort Laramie|Independence Rock|South Pass|Fort Hall|Snake River|Blue Mountains|Oregon City',
      terrain:'Prairie|River crossing|Platte valley|Sandstone spire|River junction|Granite outcrop|Continental Divide|Snake River Plain|Canyon country|Forest ridges|Willamette Valley',
      heights:[260,270,650,1200,1300,1840,2260,1350,900,1250,40],
      notes:['Wagons left the Missouri frontier in spring. How would an early start change the amount of grass available?','A shallow channel can become a barrier after rain. Compare the cost of waiting with the cost of a ferry.','The broad Platte valley gave wagons a gradual climb west. Look at the height change since departure.','A narrow spire could be recognized from far away. How would that help when travelers had no reliable mileage counter?','The trading post became a U.S. military post in 1849, a year after this journey.','Some emigrants carved their names here. Which travelers would leave no written record?','At roughly 7,400 feet, this broad saddle carried wagons over the Continental Divide. Water now drains toward a different ocean.','Routes diverged near Fort Hall. A traveler could head toward California or continue toward Oregon.','A river on a map is just a thin line. Here the steep banks could be as formidable as the water.','A late arrival could mean crossing forested slopes in snow. Look back at the days you spent waiting.','The game ends here. The consequences of settlement continued for the Native nations of the region.'],
      record:'The roughly 2,000-mile Oregon Trail had many branches. Different families took different routes and faced different losses.',
      ask:'Which delay mattered most before the mountain crossings?',source:'https://home.nps.gov/oreg/faqs.htm'
    },
    gold:{
      names:'Independence|Platte River|Humboldt River|Sierra Nevada|Coloma',
      terrain:'Prairie|River valley|Great Basin|High pass|Foothills',heights:[260,650,1300,2150,230],
      notes:['News traveled faster than wagons. How old might a report of a rich claim be by the time you arrived?','The trail follows the valley rather than a straight line across the plains.','The Humboldt drains inland. A river can end in a dry basin instead of reaching the ocean.','This example uses the Donner Pass area. Compare the height of the pass with the mining country beyond it.','Gold was found at Sutter’s Mill in 1848. Getting to the discovery site in 1849 did not guarantee a profitable claim.'],
      record:'The 1849 migration followed the discovery at Coloma. Mining and settlement displaced Native communities and altered rivers.',
      ask:'What would your score look like if it counted damage downstream?',source:'https://www.nps.gov/cali/'
    },
    corps:{
      names:'Camp Dubois|Mandan and Hidatsa villages|Great Falls|Bitterroot Mountains|Pacific coast',
      terrain:'Confluence|Upper Missouri|Waterfalls|Lolo Pass|Estuary',heights:[130,520,1010,1600,0],
      notes:['Start near the meeting of the Missouri and Mississippi. Which way is upstream?','The expedition spent the winter near established farming and trading communities. Local knowledge shaped the route ahead.','A portage moves boats and cargo over land. One short reach can cost more time than many miles of open river.','The party followed an existing Indigenous trail across the mountains. Who knew where food and shelter might be found?','The Columbia reaches the Pacific here. The expedition still faced a winter and the return journey.'],
      image:['lewis-and-clark/clark-map-1814.webp','Compare the rivers on this 1814 map with the simplified route. Which bends disappear?','Samuel Lewis after William Clark, engraved by Neele & Son · Library of Congress · Public domain'],
      record:'The expedition reached the Pacific in 1805 and returned in 1806. Its journey depended on Indigenous guides, interpreters and trading partners.',
      ask:'Where did local knowledge change the options available to your crew?',source:'https://www.nps.gov/places/lolo-trail-idaho.htm'
    },
    rome:{
      names:'Brundisium|Tarentum|Beneventum|Forum Appii|Rome',terrain:'Adriatic port|Gulf port|Inland hills|Wetlands|Tiber valley',
      notes:['The Via Appia linked Rome with a port facing the eastern Mediterranean. This delivery travels in reverse.','Heavy pottery resists crushing but cracks when jolted. How might a harbor change your shipping choices?','Roads through hills depend on bridges and drainage as much as paving.','Canal travel could spare animals a long pull through wet ground.','Compare a road built to move armies with a road used to carry olive oil. Who benefits from both?'],
      record:'The Via Appia connected Rome to Brundisium. This particular oil delivery is fictional.',ask:'What did your choices trade for faster delivery?',source:'https://whc.unesco.org/document/208488'
    },
    silk:{
      names:'Chang’an|Dunhuang|The Taklamakan Desert|Kashgar|Samarkand|Baghdad',terrain:'River basin|Oasis|Southern desert rim|Mountain gateway|Oasis city|Tigris valley',
      notes:['Begin at the Tang capital, near modern Xi’an. Goods often changed hands many times.','Travelers could skirt the desert to the north or south. The map shows a southern example.','The line follows the desert rim toward Khotan. Why would a longer route near mountain streams be safer?','Caravans converged here before crossing high terrain farther west.','An oasis connected merchants, translators and craftspeople. Ideas moved with the cargo.','Baghdad stood on the Tigris. How would a river change the cost of the next stage?'],
      record:'The Silk Roads formed a network. Few merchants traveled the entire route shown in this game.',ask:'Where would you hand your cargo to another caravan?',source:'https://whc.unesco.org/uploads/news/documents/news-433-1.pdf'
    },
    zambezi:{
      names:'Zambezi delta|Delta channels|Sena|Tete|Kebrabasa rapids',terrain:'Indian Ocean|Delta channels|Floodplain|River valley|Rocky gorge',
      notes:['Find the coast. The steamer is moving inland against the current.','Silting changes the depth of river channels. A local pilot can know more than a printed chart.','A paddle wheel depends on working parts and enough water beneath the hull.','Compare the width of the downstream valley with the route toward the rapids.','Boulders and fast water blocked continuous steamer navigation. Reaching the rapids and passing them are different achievements.'],
      image:['david-livingstone/chuma-and-susi.jpg','James Chuma and Abdullah Susi on a later expedition. Whose work helped preserve the journals?','Wellcome Collection · Public-domain etching'],
      record:'The rapids frustrated the expedition’s plans for an uninterrupted steamer route. This map shows the historical corridor before later dam construction.',ask:'At what point would you switch transport?',source:'https://www.gutenberg.org/ebooks/2519'
    },
    earhart:{
      names:'Oakland|Miami|Natal|Lae|Howland Island',terrain:'Pacific coast|Florida peninsula|South Atlantic|Western Pacific|Planned landfall',
      notes:['The eastbound attempt began in California. The map omits intermediate refueling stops.','A coastline can provide a visual position check before a long water crossing.','The Atlantic narrows between northeastern Brazil and West Africa. Find that gap.','Lae was the last confirmed departure. The pink leg shows the plan only.','Howland was the intended destination. A successful game landing is an imagined outcome.'],
      image:['amelia-earhart/electra-airplane.jpg','Earhart beneath the Electra. What can you infer about the space available for fuel and navigation equipment?','Lockheed, 1937 · Purdue University Libraries / Wikimedia Commons · Public domain'],
      record:'Earhart and Fred Noonan disappeared on July 2, 1937, after leaving Lae. No arrival on Howland was confirmed.',ask:'What evidence would you need to establish their final position?',source:'https://guides.loc.gov/amelia-earhart'
    },
    magellan:{
      names:'Sanlúcar|Patagonia|Strait of Magellan|Tidore|Sanlúcar via the Pacific',terrain:'Atlantic port|Winter harbor|Strait|Spice Islands|Return to Spain',
      notes:['The start and finish share one port. Follow the line west toward South America.','A sheltered harbor allowed ships to wait out southern winter weather.','The passage winds between mainland South America and Tierra del Fuego. Follow the line off the left edge and back onto the right.','Magellan died in the Philippines. Elcano led Victoria west across the Indian Ocean.','The returning crew had sailed around Earth. How could their count of days differ from the calendar ashore?'],
      image:['magellan/pigafetta-strait.jpg','Pigafetta’s depiction of the strait. Compare the shape and orientation with the satellite view.','1874 Hakluyt Society reproduction · Project Gutenberg 74723 · Public domain'],
      record:'Victoria returned to Sanlúcar in 1522 under Elcano, completing the first recorded circumnavigation.',ask:'Which choice protected the crew for the long homeward leg?',source:'https://www.mncn.csic.es/sites/default/files/2019-12/10_vueltamundo.pdf'
    },
    mars:{
      names:'Earth orbit|Lunar Gateway|Asteroid belt edge|Halfway point|Phobos relay|Jezero Crater',terrain:'Orbit|Near the Moon|Imagined hazard|Cruise|Mars orbit|Ancient delta',
      notes:['The game counts distance in million-kilometer units. Actual flight paths depend on where both planets are in their orbits.','This fictional resupply stop compresses the trip. The Moon is less than one million kilometers from Earth.','The main asteroid belt lies beyond Mars. This obstacle is a game invention.','Radio signals take time to reach Earth. Think about which decisions cannot wait for a reply.','Phobos is a moon of Mars. The supply station is fictional.','A river once carried sediment into Jezero. Why might scientists look for signs of past life in a delta?'],
      record:'NASA’s robotic Perseverance rover landed in Jezero Crater in 2021. Your crewed voyage is fictional.',ask:'Which decisions would change if the passengers were instruments?',source:'https://science.nasa.gov/mission/mars-2020-perseverance/location-map/'
    },
    sub:{
      names:'the surface ship|Shipwreck|Cold seep|Pressure wall|Research habitat|the ocean floor',terrain:'Surface|Dim water|Dark water|Deep ocean|Deep ocean|Seabed',
      notes:['At the surface, daylight can power photosynthesis. Watch the depth scale as you descend.','At 600 meters, very little daylight remains. Which details would your lights reveal?','At a cold seep, microbes can obtain energy from chemicals instead of sunlight.','Pressure rises continuously. The wall is a fictional challenge that represents a gradual change.','The habitat is fictional. What supplies would a crew need to live here?','Three thousand meters is this dive’s endpoint. Ocean depth varies enormously by location.'],
      record:'This is an imagined dive. Significant sunlight rarely reaches beyond 200 meters, and by about 1,000 meters sunlight is generally absent.',ask:'When did your crew become dependent on artificial light?',source:'https://oceanservice.noaa.gov/facts/light_travel.html'
    }
  };
  return Object.hasOwn(records,key)?records[key]:null;
}

const trailAtlasRoot=new URL('../../images/lessons/',document.currentScript.src).href;
async function exportTrailAtlas(key) {
  const data=trailAtlasData(key);
  if(!data) return '';
  async function embed(file) {
    const response=await fetch(trailAtlasRoot+file);
    if(!response.ok) throw Error('Atlas asset missing');
    const blob=await response.blob();
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=reject;
      reader.readAsDataURL(blob);
    });
  }
  const coordinates=window.trailCoordinates[key];
  if(coordinates) data.background=await embed('trail-atlas/'+key+'.webp');
  if(data.image) data.image[0]=await embed(data.image[0]);
  const json=JSON.stringify(data).replace(/</g,'\\u003c');
  return 'const trailAtlasRoot="";window.trailCoordinates='+JSON.stringify({[key]:coordinates})+
    ';function trailAtlasData(){return '+json+'}\n'+TrailAtlas.toString()+'\n';
}

// Self-contained for exported games. The atlas reads state without advancing it.
function TrailAtlas(body,key,stops,state,unit) {
  const record=trailAtlasData(key);
  if(!record||record.names!==stops.map(s=>s.name).join('|')) return false;
  const names=stops.map(s=>s.name), last=names.length-1;
  const terrain=record.terrain.split('|'), goal=stops[last].at;
  const reached=state.miles>=goal?last:Math.min(last-1,state.idx);
  const depth=key==='sub', space=key==='mars', earth=!depth&&!space;
  const legs=earth?window.trailCoordinates[key]:stops.map(s=>{
    const f=s.at/goal;
    return [depth?[130+740*f,60+315*f]:[52+896*f,330-215*Math.sin(Math.PI*f)]];
  });
  if(!legs||legs.length!==names.length) return false;
  const tag=(name,text,cls)=>{
    const el=document.createElement(name);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  const svg=(name,attrs,parent)=>{
    const el=document.createElementNS('http://www.w3.org/2000/svg',name);
    for(const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
    parent.appendChild(el);
    return el;
  };
  const button=(text,action)=>{
    const el=tag('button',text);
    el.type='button'; el.onclick=action;
    return el;
  };
  const wrap=tag('section',null,'tr-field');
  body.appendChild(wrap);
  body.closest('.tr-box').classList.add('tr-field-box');
  const map=svg('svg',{viewBox:'0 0 1000 440',class:'tr-chart','aria-label':earth?'Approximate route with numbered stops':depth?'Dive profile':'Mission distance diagram'},wrap);
  if(earth){
    const src=record.background||trailAtlasRoot+'trail-atlas/'+key+'.webp';
    const image=svg('image',{href:src,width:1000,height:440},map);
    image.setAttributeNS('http://www.w3.org/1999/xlink','xlink:href',src);
  } else if(depth) {
    for(let i=0;i<44;i++) svg('rect',{x:0,y:i*10,width:1000,height:11,fill:'rgb('+[Math.round(25-i*.5),Math.round(140-i*3),Math.round(184-i*3.6)].join(',')+')'},map);
    for(let i=0;i<=3;i++){
      const y=60+i*105;
      svg('path',{d:'M0 '+y+'H1000',stroke:'#ffffff55','stroke-dasharray':'6 6'},map);
      svg('text',{x:12,y:y-10,fill:'white','font-size':24},map).textContent=i*1000+' m';
    }
  } else {
    for(let i=0;i<130;i++)svg('circle',{cx:i*131%1000,cy:i*63%440,r:1+i%2,fill:'#c6d5ed99'},map);
    for(const [cx,r,fill] of [[52,66,'#448fc7'],[948,42,'#c7734d']])svg('circle',{cx,cy:330,r,fill},map);
  }
  const legend=tag('small',earth?'Gold shows your journey. Dots show the route ahead. '+(key==='earhart'?'Pink marks the unconfirmed final leg.':key==='magellan'?'The Pacific continues across the edges.':'') :
    depth?'Simulated dive · depth increases downward.':'Fictional distance diagram · no orbital geometry or physical scale.');
  wrap.appendChild(legend);
  let position=legs[0][0];
  for(let i=0;i<last;i++){
    const points=legs[i].concat([legs[i+1][0]]);
    const fraction=Math.min(1,Math.max(0,(state.miles-stops[i].at)/(stops[i+1].at-stops[i].at)));
    const segments=points.slice(1).map((b,j)=>{
      const a=points[j], length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      return {a,b,length};
    }).filter(s=>key!=='magellan'||s.length<800);
    let left=fraction*segments.reduce((n,s)=>n+s.length,0);
    for(const {a,b,length} of segments){
      const d='M'+a+'L'+b;
      const planned=key==='earhart'&&i===last-1;
      svg('path',{d,stroke:'#081a25','stroke-width':9},map);
      svg('path',{d,stroke:planned?'#ff99ad':'#d6f7ff','stroke-width':5,'stroke-dasharray':'9 9',class:'tr-march'},map);
      if(left>0){
        const f=Math.min(1,left/length);
        position=a.map((v,j)=>v+(b[j]-v)*f);
        svg('path',{d:'M'+a+'L'+position,stroke:planned?'#ff99ad':'#ffd375','stroke-width':6},map);
      }
      left-=length;
    }
  }
  const targets=[];
  const ring=svg('circle',{r:25,fill:'none',stroke:'#fff','stroke-width':3},map);
  const dot=svg('circle',{cx:position[0],cy:position[1],r:13,fill:'#ffb83d',stroke:'#171b27','stroke-width':4},map);
  const nav=tag('div',null,'tr-stop-nav'), note=tag('div',null,'tr-stop-note');
  note.setAttribute('aria-live','polite');
  let selected=reached, zoomed=false;
  const focus=button('Zoom',()=>{
    zoomed=!zoomed;
    focus.textContent=zoomed?'Full map':'Zoom';
    focus.setAttribute('aria-pressed',String(zoomed));
    select(selected);
  });
  const label=svg('g',{'pointer-events':'none'},map);
  const plaque=svg('rect',{rx:6,height:42,fill:'#091924ed',stroke:'#d7ae65'},label);
  const place=svg('text',{x:12,y:29,fill:'#ffefc8','font-size':25,'font-weight':600},label);
  const previous=button('‹',()=>select(selected-1)), next=button('›',()=>select(selected+1));
  previous.setAttribute('aria-label','Previous stop');next.setAttribute('aria-label','Next stop');
  const picker=tag('select');picker.setAttribute('aria-label','Inspect a stop');
  picker.onchange=()=>select(picker.selectedIndex);
  nav.append(previous,picker,next,focus);
  wrap.append(nav,note);
  function select(i){
    selected=Math.max(0,Math.min(i,last));picker.selectedIndex=selected;
    previous.disabled=selected===0;next.disabled=selected===last;
    const [x,y]=legs[selected][0];
    ring.setAttribute('cx',x);ring.setAttribute('cy',y);
    const w=zoomed?500:1000,h=zoomed?220:440;
    const left=Math.max(0,Math.min(1000-w,x-w/2)),top=Math.max(0,Math.min(440-h,y-h/2));
    map.setAttribute('viewBox',[left,top,w,h].join(' '));
    place.textContent=names[selected];
    const size=Math.min(w-16,30+names[selected].length*15);
    plaque.setAttribute('width',size);
    label.setAttribute('transform','translate('+Math.max(left+8,Math.min(left+w-size-8,x-size/2))+' '+(y-top>h/2?top+8:top+h-51)+')');
    map.appendChild(label);
    note.replaceChildren(tag('b',terrain[selected]+(record.heights?' · ≈ '+record.heights[selected]+' m':'')+' · '+stops[selected].at+' '+unit),
      tag('div',selected<=reached?record.notes[selected]:'Reach this stop to unlock its field note.'));
    targets.forEach((item,j)=>item.setAttribute('aria-pressed',String(selected===j)));
  }
  legs.forEach((leg,i)=>{
    const [x,y]=leg[0];
    picker.appendChild(tag('option',(i+1)+'. '+names[i]+(i<=reached?' ✓':'')));
    const marker=svg('g',{role:'button',tabindex:0,'aria-label':names[i],class:'tr-stop'},map);
    targets.push(marker);
    const nearby=legs.some((l,j)=>i!==j&&Math.hypot(l[0][0]-x,l[0][1]-y)<62);
    const offset=key==='magellan'&&i===last?52:nearby?(i%2?38:-38):0;
    if(offset)svg('path',{d:'M'+x+','+y+'v'+offset,stroke:'white','stroke-width':2},marker);
    svg('circle',{cx:x,cy:y+offset,r:18,fill:i<=reached?'#ffd375':'#122f43',stroke:'#fff','stroke-width':2},marker);
    svg('text',{x,y:y+offset+8,'text-anchor':'middle','font-size':23,'font-weight':700,fill:i<=reached?'#17212d':'white'},marker).textContent=i+1;
    marker.onclick=()=>select(i);
    marker.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(i);}};
  });
  dot.setAttribute('pointer-events','none');
  select(reached);
  if(record.heights){
    const profile=svg('svg',{viewBox:'0 0 800 92',class:'tr-profile','aria-label':'Approximate elevation by checkpoint in meters'},wrap);
    const max=Math.max(...record.heights);
    const points=record.heights.map((h,i)=>[12+776*stops[i].at/goal,83-72*h/max]);
    svg('path',{d:'M12 86L'+points.join(' ')+'L788 86Z',fill:'#39878540',stroke:'currentColor','stroke-width':2},profile);
    points.forEach(([cx,cy],i)=>svg('circle',{cx,cy,r:5,fill:i<=reached?'#cf7e28':'currentColor'},profile));
    wrap.appendChild(tag('small','Approximate elevation · sea level to '+max+' m. Lines connect representative stops and omit intervening peaks.'));
  }
  const evidence=tag('details');
  evidence.append(tag('summary',earth?'Historical evidence & map credits':'Compare with science'),tag('p',record.record));
  if(record.image){
    const [src,caption,credit]=record.image;
    const fig=tag('figure'),img=tag('img'),text=tag('figcaption',caption+' '+credit);
    fig.dataset.zoomable='';img.src=trailAtlasRoot+src;img.alt=caption;img.loading='lazy';img.tabIndex=0;
    fig.append(img,text);evidence.appendChild(fig);
    img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click();}};
    img.onclick=e=>{
      if(window.PhotoLightbox&&!document.fullscreenElement)return;
      e.stopPropagation();
      const dialog=tag('dialog',null,'tr-evidence');
      dialog.append(button('Close',()=>dialog.close()),img.cloneNode(),text.cloneNode(true));
      dialog.onclose=()=>dialog.remove();
      (document.fullscreenElement||document.body).appendChild(dialog);dialog.showModal();
    };
  }
  if(key==='oregon'){
    const pass=tag('a','South Pass elevation reference ↗');
    pass.href='https://www.independencerock.org/places/southpass.html';pass.target='_blank';pass.rel='noopener noreferrer';
    evidence.appendChild(pass);
  }
  if(earth)evidence.appendChild(tag('p','Modern NASA Blue Marble imagery · NASA Earth Observatory / Goddard. Coastlines: Natural Earth 5.1.2, 1:50 million, checked October 2026. Both public domain. Approximate waypoint links on an equirectangular map. Game distances are compressed. Not for navigation.'));
  const source=tag('a','Explore the source ↗');source.href=record.source;source.target='_blank';source.rel='noopener noreferrer';
  evidence.appendChild(source);wrap.appendChild(evidence);
  return true;
}
