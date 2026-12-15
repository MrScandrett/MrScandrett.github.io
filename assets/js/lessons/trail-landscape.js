// Serialized alongside TrailEngine in standalone student games.
function TrailLandscape(host, route, state, sources, goal = 100, acoustics) {
  const air = route === 'earhart', dry = ['gold','oregon','rome','silk'].includes(route), tropical = route === 'zambezi';
  const deep=route==='sub', space=route==='mars', sand=route==='silk', water=!deep&&!space&&!dry;
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 120;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.style.cssText = 'display:block;width:100%;height:auto;image-rendering:pixelated';
  canvas.setAttribute('aria-hidden','true');
  host.style.cssText = 'position:relative;overflow:hidden;isolation:isolate';
  host.prepend(canvas);
  const sprite = host.querySelector('svg');
  sprite.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;transform-origin:50% 75%';
  sprite.style.filter = 'drop-shadow(0 1px 0 #192431) drop-shadow(1px 0 0 #19243199)';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame, last = 0, t = 0, speed = 0, distance = 0, previous = 0, visible = true;
  let paused = motion.matches, stopped = false;
  const tools = document.createElement('div');
  tools.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:5px;font-size:11px';
  tools.className = 'tr-tools';
  host.after(tools);
  function toggle(label, active, change) {
    const button = document.createElement('button');
    button.type = 'button';
    button.style.cssText = 'padding:4px 8px;min-height:32px;width:auto';
    function refresh() {
      button.textContent = label + (active() ? ' on' : ' off');
      button.setAttribute('aria-pressed', String(active()));
    }
    button.onclick = () => { change(); refresh(); };
    refresh();
    tools.append(button);
  }
  toggle('Motion', () => !paused, () => { paused = !paused; schedule(); });
  const credits = document.createElement('details');
  credits.style.cssText = 'background:transparent;color:inherit;padding:0;margin:0;border:0;flex:1 1 100px';
  const summary = document.createElement('summary');
  summary.textContent = 'Photo sources';
  summary.style.cssText = 'cursor:pointer;font-size:12px;color:inherit';
  credits.append(summary);
  if(Object.keys(sources).length) tools.append(credits);
  const photos = {};
  // Quantize once per photograph with ordered dithering, then animate cached layers.
  for (const [key,src] of Object.entries(sources)) {
    const image = new Image();
    const figure = document.createElement('figure'), caption = document.createElement('figcaption');
    figure.dataset.zoomable = '';
    figure.style.margin = '6px 0';
    image.alt = {sky:'Cumulus clouds',storm:'Thunderhead',forest:'Fort Clatsop forest',bank:'Everglades mangroves',grass:'Sawgrass marsh'}[key];
    image.style.cssText = 'width:100%;max-height:110px;object-fit:cover';
    caption.textContent = image.alt + ' · ' + ({sky:'NOAA/NESDIS',storm:'NOAA/NESDIS',forest:'NPS',bank:'A. Sanchez / NPS',grass:'NPS'}[key]) + ' · Public domain. Texture study, not a historical location record.';
    figure.append(image,caption);
    credits.append(figure);
    image.onload = () => {
      if (stopped) return;
      const layer = document.createElement('canvas');
      layer.width = 384;
      layer.height = 144;
      const c = layer.getContext('2d');
      const crop = key === 'forest' ? .5 : key === 'grass' ? .65 : 1;
      c.drawImage(image,0,0,image.naturalWidth,image.naturalHeight*crop,0,0,384,144);
      const pixels = c.getImageData(0,0,384,144), p = pixels.data;
      const bayer = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
      for (let i=0;i<p.length;i+=4) {
        const d = bayer[((i>>2)&3)+4*(Math.floor(i/1536)&3)]-8;
        for (let j=0;j<3;j++) p[i+j] = Math.round(((p[i+j]-128)*1.12+128+d*1.6)/32)*32;
      }
      c.putImageData(pixels,0,0);
      photos[key] = layer;
      schedule();
    };
    image.src = src;
  }
  ctx.imageSmoothingEnabled = false;
  function box(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  const paint = TrailVista(ctx,route);
  const conditions = document.createElement('span');
  conditions.style.cssText='margin-inline:auto;font-size:12px';
  const header=host.parentNode.querySelector('.tr-top');
  (header||tools).append(conditions);
  const glass = canvas.cloneNode(false);
  glass.style.cssText+=';position:absolute;inset:0;height:100%;pointer-events:none';
  host.append(glass);
  const fx=glass.getContext('2d');
  let lastState, lastDay=1, weather='Clear', strength=0;
  // Cache moving parts once. Stride phase uses ground distance in SVG units.
  const nodes=selector=>Array.from(sprite.querySelectorAll(selector));
  const teams=nodes('.team').map(group=>({
    torso:group.querySelector('.torso'), neck:group.querySelector('.neck'),
    tail:group.querySelector('.tail'), legs:Array.from(group.querySelectorAll('.leg'))
  }));
  const repair=nodes('.repair')[0];
  const wheels=nodes('.wheel'), carriage=nodes('.carriage')[0], camp=nodes('.camp')[0];
  const sailors=nodes('.traveler'), rowers=nodes('.rower'), shirts=nodes('.shirt'), oars=nodes('.oar');
  const sails=nodes('.sail'), marks=nodes('.insignia'), flag=nodes('.flag')[0];
  const props=nodes('.prop'), bubbles=nodes('.bubble'), plume=nodes('.plume')[0];
  const move=(node,value)=>node.setAttribute('transform',value);
  const turn=(a,x,y)=>'rotate('+a+' '+x+' '+y+')';
  const shift=(x,y)=>'translate('+x+' '+y+')';
  const sin=Math.sin, cos=Math.cos, cycle=Math.PI*2;
  function animate(s) {
    const fatigue=i=>Math.max(0,1-s.hp[i%s.hp.length]/65);
    if(repair){
      repair.setAttribute('visibility',s.repair?'visible':'hidden');
      repair.lastChild.setAttribute('fill',s.repair==='patched'?'#ffd78e':'#ff7545');
    }
    const stride=distance*1.5, walking=Math.min(1,speed/12);
    const bumps=walking*(sin(stride*.13)+.42*sin(stride*.47));
    if(carriage) move(carriage,shift(0,bumps)+turn(.9*walking*sin(stride*.09),198,131));
    wheels.forEach((wheel,i)=>move(wheel,tropical?turn(distance*3,186,135):
      shift(0,walking*sin((stride+i*42)*.17))+turn(stride*180/(10*Math.PI),i?219:177,138)));
    teams.forEach(({torso,neck,tail,legs},index)=>{
      const phase=stride*cycle/(sand?34:29)+index*1.9;
      const bob=walking*1.2*sin(phase*2)+.45*sin(t*2+index);
      move(torso,shift(0,bob));
      move(neck,turn(4*sin(phase)*walking+3*sin(t*1.7+index)+(s.resting?24:0),25,8));
      move(tail,turn(12*sin(t*3+index)+7*walking*cos(phase),3,5));
      legs.forEach((leg,k)=>{
        const front=k%2, far=k<2;
        const a=phase+(far?Math.PI:0)+front*(sand ? .55 : 1.62);
        const hip=(front?25:6)+(far?3:0);
        // Plant the hoof during the backward stroke, flex the knee on recovery.
        // Linear contact phase keeps weight-bearing feet fixed to the terrain.
        const step=((a/cycle+.25)%1+1)%1;
        const reach=(sand?34:29)/4;
        const foot=hip+walking*reach*(step<.5 ? -cos(step*cycle) : 3-4*step);
        const floor=30-walking*5*Math.max(0,cos(a));
        const knee=(foot+hip)/2+(front?1:-1)*(2+(30-floor)*.7);
        leg.firstChild.setAttribute('d','M'+hip+' '+(12+bob)+'L'+knee+' '+(21+bob*.5-(30-floor)*.4)+'L'+foot+' '+floor);
        move(leg.lastChild,shift(foot-hip,floor-30));
      });
    });
    if(camp){
      const camping=s.resting || ['sick','camp'].includes(s.encounter?.art);
      camp.setAttribute('visibility',camping?'visible':'hidden');
      if(camping){
        move(camp,shift(0,146)+'scale(1 '+(.94+.09*sin(t*9)+.04*cos(t*17))+')'+shift(0,-146));
        for(let j=0;j<6;j++){
          const age=(t*.6+j/6)%1;
          box(67-age*7+sin(j+t*4)*2,89-age*17,1,1,'#ffb551');
        }
      }
    }
    sailors.forEach((person,i)=>move(person,turn((s.resting?9:0)+fatigue(i)*13+2*sin(t*2+i)+walking*3*sin(stride*.18),0,0)));
    rowers.forEach((rower,i)=>{
      const x=166+i*47, a=t*2.8+distance*.045-i*.21;
      const lean=s.resting?7:fatigue(i)*12+(10-fatigue(i)*5)*sin(a);
      const action=turn(lean,x+8,131);
      move(rower,action); move(shirts[i],action);
      move(oars[i],action+turn(s.resting?31:29*cos(a),x+17,120)+shift(0,-5*Math.max(0,sin(a))));
    });
    sails.forEach((sail,i)=>{
      const x=184+48*i, y=i===1?27:46;
      const wind=7+3*sin(t*2-i*.7)+1.4*sin(t*3.7+i);
      sail.setAttribute('d','M'+(x-19)+' '+y+'h40q'+wind+' 29 0 57q-18 '+(-wind*.6)+' -40 0q'+wind+' -29 0 -57z');
      move(marks[i],shift(wind*.5,0));
    });
    if(flag) flag.setAttribute('d','M234 5q9 '+(4*sin(t*6))+' 18 1l18 '+(5+4*sin(t*6-2))+'L234 16z');
    props.forEach((prop,i)=>{
      const y=deep?101:i?96:54;
      move(prop,shift(0,y)+'scale(1 '+(.12+.88*Math.abs(cos(t*18+i)))+')'+shift(0,-y));
    });
    bubbles.forEach((bubble,i)=>{
      const age=(t*.51+i/9)%1;
      move(bubble,shift(-age*68,-age*age*51+sin(t*4+i)*2));
      bubble.setAttribute('opacity',1-age);
    });
    if(plume){
      const length=(s.resting?7:21+Math.min(22,speed*.5))+4*sin(t*13);
      plume.setAttribute('d','M162 89l-'+length+' 6 '+length+' 6z');
    }
  }
  let activeEncounter, began;
  function encounter(s) {
    if(!s.encounter) return;
    if(activeEncounter!==s.encounter){ activeEncounter=s.encounter; began=t; }
    const age=t-began, art=activeEncounter.art;
    if(age>9) return;
    ctx.globalAlpha=Math.min(1,9-age);
    if(art==='bison'){
      for(let j=0;j<13;j++){
        const x=age*73-j*28+68, y=75+j%4*4;
        box(x,y,15,6,'#643526');box(x+8,y-4,9,10,'#35242a');
        box(x+15,y,5,5,'#271f28');box(x+18,y-2,2,2,'#ffdd99');
        for(let k=0;k<4;k++)box(x+k*4+2*Math.sin(t*14+k+j),y+5,2,4,'#302228');
        box(x-5,y+8,8,2,'#ffd29688');
      }
    } else if(art==='fire'){
      for(let j=0;j<60;j++){
        const h=5+Math.round(4*sin(j+t*9)+3*sin(j*3-t*7));
        box(5+j*1.5,90-h,2,h+2,'#d54424');
        box(5+j*1.5,91-h*.45,2,Math.ceil(h*.45)+1,'#ffc757');
        box(5+j*1.5,81-(j*7+t*16)%31,3,3,'#43314077');
      }
    } else if(art==='lights'){
      for(let j=0;j<12;j++){
        const x=j*29+3*sin(t+j),y=115-(j*31+t*11)%104;
        box(x,y,8,4,'#67ffec99');box(x+2,y-2,4,2,'#beffff');
        for(let k=0;k<3;k++)box(x+k*3+sin(t*3+k),y+4,1,5,'#8cdfff');
      }
    } else if(art==='sick'&&dry){
      box(36,94,23,3,'#302134');
      box(37,88,6,6,'#df9e6a');
      box(42,87,16,7,'#416371');
      box(43,87,3,7,'#e6c080');
      box(51,84,2,2,'#f3d293');
    } else if(art==='cargo'&&dry){
      const x=318-Math.min(53,age*17);
      box(x,76,9,15,'#56392d');box(x+1,69,7,7,'#d18b5a');box(x-2,68,13,3,'#31222a');
      for(let j=0;j<2;j++)box(x+2+j*5,90,3,8+(age<3?Math.round(2*sin(t*10+j*3)):0),'#342837');
    }
    ctx.globalAlpha=1;
  }
  function render(now) {
    frame=null;
    if(stopped || !visible || document.hidden) return;
    if(!paused && now-last<48){ schedule(); return; }
    const dt=paused?0:Math.min(.08,(now-last)/1000);
    last=now;
    t+=dt;
    const s=state(), progress=Math.min(1,s.miles/goal);
    if(lastState!==s){
      distance=speed=previous=t=strength=0;
      lastState=s; lastDay=1;
      weather='Clear';
    }
    const delta=s.miles-previous;
    if(paused) {
      distance+=Math.abs(delta)/goal*3800;
      t+=(s.day-lastDay)*11;
      if(delta||s.day!==lastDay) speed=0;
    } else if(delta) speed=Math.min(148,speed+Math.abs(delta)/goal*3800);
    previous=s.miles;
    lastDay=s.day;
    if(s.resting || ['sick','camp'].includes(s.encounter?.art)) speed=0;
    distance+=dt*(speed+(s.resting?0:air?14:water?3:space?2:0));
    speed*=Math.exp(-dt*1.35);
    const forecast = space?'Starfield':deep?'Deep current':s.weather ||
      (s.day%5===4 ? (sand||route==='gold'?'Dust':route==='oregon'&&progress>.4&&progress<.55?'Snow':'Rain') :
      s.day%7===3 && !sand?'Fog':'Clear');
    if(paused||s.over){ weather=forecast; strength=1; }
    else if(forecast!==weather){
      strength=Math.max(0,strength-dt);
      if(!strength) weather=forecast;
    } else strength=weather==='Clear'?0:Math.min(1,strength+dt*.85);
    const clock=t;
    const night=paint(clock,distance,progress,weather,photos);
    if(acoustics){ acoustics.weather=weather; acoustics.night=night>.5; }
    const stage=['Daylight','Afternoon','Sunset','Night','Moonlight','Night','Dawn','Morning'][Math.round(clock*.08)%8];
    const label=space?'Orbital light':deep?'Depth · '+Math.round(progress*100)+'%':stage+' · '+weather;
    if(conditions.textContent!==label) conditions.textContent=label;
    if(!deep&&!space&&!air&&weather==='Clear'&&night<.35) {
      for(let i=0;i<5;i++){
        const x=(t*6+34+i*12)%340-10,y=22+Math.abs(i-2)*3+Math.sin(t+i)*2;
        const flap=Math.round(Math.sin(5*t+i));
        box(x,y,2,1,'#202c39'); box(x-2,y+flap,2,1,'#202c39'); box(x+2,y+flap,2,1,'#202c39');
      }
    }
    if(camp && speed>9 && weather!=='Rain' && weather!=='Snow'){
      for(let i=0;i<15;i++){
        const age=(t*1.6+i/15)%1;
        ctx.globalAlpha=Math.min(.48,speed/100)*(1-age);
        box(105-age*30,98-age*(3+i%5),2+i%4,1+i%2,'#ffdaa0');
      }
      ctx.globalAlpha=1;
    }
    if(water&&!air&&!s.resting){
      for(let i=0;i<42;i++){
        const age=(t*.55+i/42)%1;
        box(105-age*(52+speed*.35),99+age*(i%2?12:-6)+Math.sin(i*5+t)*1.6,2+i%4,1,'#d8fcdf88');
      }
      if(tropical) for(let i=0;i<12;i++){
        const age=(t*.36+i/12)%1;
        ctx.globalAlpha=.6*(1-age);
        box(165-45*age,43-28*age+Math.sin(i)*2,5+Math.floor(12*age),5+Math.floor(6*age),'#394455');
      }
      ctx.globalAlpha=1;
    }
    fx.clearRect(0,0,320,120);
    fx.globalAlpha=strength;
    const rain=weather==='Rain', snow=weather==='Snow', dust=weather==='Dust', fog=weather==='Fog';
    if(rain||snow||dust||fog){
      fx.fillStyle=rain?'#122c4855':dust?'#d3894855':'#b9d5e633';
      fx.fillRect(0,0,320,120);
      if(fog||dust) for(let i=0;i<19;i++){
        fx.fillStyle=dust?'#fbd29714':'#e7eef923';
        fx.fillRect(Math.floor((i*71+t*(4+i%7))%495)-175,46+i*23%72,98+i*4,4+i%8);
      }
    }
    if(rain && !paused){
      // A diffuse light behind the rain, with no full-screen flashes.
      const glow=Math.max(0,Math.cos(t*.46)-.95)*2;
      fx.fillStyle='rgba(204,225,255,'+glow+')';
      fx.fillRect(0,0,320,48);
    }
    if(rain||snow||dust||deep||space){
      fx.fillStyle=rain?'#c1dce988':dust?'#ffefb799':deep?'#89e9ffaa':space?'#fffffe88':'#fff';
      for(let i=0;i<(space?22:88);i++){
        const x=i*73-t*(rain?32:dust?97:space?5:6)+Math.sin(i+t)*3;
        const y=i*37+t*(rain?89+i%31:snow?12+i%9:deep?-8:dust?2:0);
        fx.fillRect(Math.floor((x%320+320)%320),Math.floor((y%120+120)%120),dust?3:1,rain?4:1);
      }
    }
    const lift=air?3*Math.sin(t*1.2):dry?0:1.4*Math.sin(t*2.4);
    sprite.style.filter='brightness('+(1-night*.35-(deep ? progress*.25 : 0))+') drop-shadow(0 1px 0 #192431)';
    encounter(s);
    animate(s);
    sprite.style.transform='translateY('+lift+'%) rotate('+(lift*.52)+'deg)';
    if(!paused&&!s.over) schedule();
  }
  function schedule() {
    if (!stopped && visible && !document.hidden && frame == null) frame=requestAnimationFrame(render);
  }
  function visibility() { schedule(); }
  const observer = new IntersectionObserver(entries => { visible=entries[0].isIntersecting; visibility(); });
  observer.observe(host);
  document.addEventListener('visibilitychange',visibility);
  schedule();
  return { update:schedule, destroy() {
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('visibilitychange',visibility);

  }};
}

window.trailPhotos = function(route) {
  const files = {
    sky:'lessons/weather-watch/cumulus-noaa.webp',
    storm:'lessons/weather-watch/cumulonimbus-noaa.webp',
    forest:'lessons/lewis-and-clark/fort-clatsop.webp',
    bank:'florida/mangrove-estuary.jpg',
    grass:'florida/sawgrass-marsh.webp'
  };
  const ground = {gold:'grass',corps:'forest',zambezi:'bank'}[route];
  const base = document.querySelector('script[src$="/trail-landscape.js"]').src;
  return Object.fromEntries(['sky','storm',ground].filter(Boolean).map(key =>
    [key,new URL('../../images/'+files[key],base).href]));
};

window.exportTrailPhotos = async function(route) {
  const photos = window.trailPhotos(route);
  await Promise.all(Object.keys(photos).map(async key => {
    const response = await fetch(photos[key]);
    if (!response.ok) throw Error('Missing photo');
    const blob = await response.blob();
    photos[key] = await new Promise((resolve,reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }));
  return photos;
};

// One pixel grid for atlas plates, game backgrounds and downloadable games.
function TrailVista(ctx, look, miles = 0, day = 1, sky) {
  const palettes = {
    oregon:'365275 ffd18b ad8780 576879 284b50 122e36',
    gold:'74485c ffc268 c46b47 894743 54343b 291e31',
    rome:'408499 ffd698 ce9871 958455 455945 243738',
    silk:'282356 fe9a69 c26462 883f58 542d51 291f40',
    magellan:'29406b ffad87 956881 505b7c 244461 10263d',
    corps:'38677b ffe0ac 819394 45686d 23494e 102d39',
    zambezi:'79536b ffc978 ba7764 696347 314737 172d2c',
    earhart:'215696 fde6c0 89c7ce 528db0 235988 193657',
    mars:'090e26 67314e c86a4e 913c38 532333 25172d',
    sub:'267e91 06152c 12536a 0d3a53 08263c 041426'
  };
  const p = (palettes[look] || palettes.oregon).split(' ').map(c=>'#'+c);
  const sea = ['magellan','corps','zambezi','earhart'].includes(look);
  const deep = look==='sub', space = look==='mars', sand = look==='silk';
  let seed = 8341;
  const rand = () => (seed = seed*16807%2147483647)/2147483647;
  const open = look==='magellan'||look==='earhart';
  const forest = !open && !space && !deep && !sand;
  const tau = Math.PI*2;
  const width = 640;
  const wrap = (v,w) => ((v%w)+w)%w;
  let pen = ctx;
  function dot(x,y,w,h,color) {
    pen.fillStyle=color;
    pen.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function disc(x,y,r,color) {
    for(let j=-r;j<=r;j++){
      const dx=Math.round(Math.sqrt(r*r-j*j));
      dot(x-dx,y+j,dx*2+1,1,color);
    }
  }
  // Periodic ridges join at the tile boundary. Random details are baked once.
  function layer(draw) {
    const tile=document.createElement('canvas');
    tile.width=width; tile.height=120;
    pen=tile.getContext('2d');
    draw();
    pen=ctx;
    return tile;
  }
  function slide(tile,offset,dy=0) {
    const x=wrap(Math.floor(offset),width);
    ctx.drawImage(tile,-x,dy);
    if(x>width-320) ctx.drawImage(tile,width-x,dy);
  }
  function tree(x,y,h,c) {
    dot(x,y-h,Math.ceil(h/29),h,c);
    if(look==='zambezi') {
      for(let i=0;i<11;i++) disc(x+(rand()-.5)*h*.69,y-h*.8+rand()*h*.24,Math.ceil(h*.16),c);
      return;
    }
    for(let j=1;j<h*.88;j++){
      const span=(look==='rome'?Math.sin(j/h*3.5)*h*.1:j*.33)*(.46+rand()*.58);
      dot(x-span*(.7+rand()*.55),y-h+j,span*2+1,2,c);
      if(rand()>.56) dot(x+span-1,y-h+j,2,1,'#ffe4a53d');
    }
  }
  const stars=layer(()=>{
    for(let i=0;i<256;i++) dot(rand()*width,rand()*96,1,1,i%3?'#fff7dcab':'#91e4ff88');
  });
  const clouds=layer(()=>{
    for(let i=0;i<25;i++){
      const x=rand()*(width-66), y=8+rand()*47;
      for(let k=0;k<18;k++) dot(x+rand()*31,y-rand()*6,3+rand()*31,1+rand()*2,'#ffe2bb30');
      dot(x,y,39,1,'#fff0c7aa');
    }
  });
  const ridges=[0,1,2].map(n=>layer(()=>{
    for(let x=0;x<width;x++){
      const a=x/width*tau;
      const ridge=Math.sin(a*3+n*2)+.34*Math.sin(a*7+n)+.13*Math.cos(a*18);
      let y=54+n*13+ridge*(14-3*n)+(sand?0:rand()*2);
      if(space||deep) y+=25;
      if(open) y+=32;
      dot(x,y,1,121-y,p[n+2]);
      if(!forest && !open && Math.cos(a*3+n*2)<-.3) dot(x,y,1,2+rand()*5,'#ffdb9d22');
      if(forest&&n&&rand()<.2) tree(x,y+2,3+rand()*n*6,p[n+2]);
    }
  }));
  const bank=layer(()=>{
    if(forest) {
      for(let i=0;i<30;i++){
        const x=18+rand()*600;
        tree(x,sea?84:94,10+rand()*23,p[4]);
      }
      if(!sea) for(const x of [13,31,287,307,405,566,614]) tree(x,96,39+rand()*37,p[5]);
    }
    if(look==='rome'){
      for(let x=0;x<width;x+=32){
        dot(x,38,32,10,'#9b5e46'); dot(x,39,32,2,'#efb781');
        dot(x,48,6,38,'#864d3b'); dot(x,48,2,38,'#d98a58');
        for(let j=0;j<26;j++) dot(x+j+6,48,1,14-Math.sqrt(169-(j-13)**2),'#9b5e46');
      }
    }
  });
  const ground=layer(()=>{
    if(sea||space||deep) return;
    dot(0,89,width,31,p[3]); dot(0,94,width,9,sand?'#d48259':look==='rome'?'#c99875':'#d49a59');
    dot(0,103,width,17,p[4]);
    for(let i=0;i<810;i++){
      const x=rand()*width,y=91+rand()*29;
      dot(x,y,rand()*9+1,1,i%2?'#ffdb8866':'#30193144');
      if(y>107&&!sand) dot(x,y-rand()*5,1,6,p[5]);
    }
  });
  const verge=layer(()=>{
    if(space||open) return;
    for(let x=0;x<width;x++){
      const y=115+Math.sin(x*tau/80)*2-rand()*4;
      dot(x,y,1,121-y,p[5]);
      if(!sand&&rand()<.14) {
        const h=rand()*(deep?26:9);
        for(let j=0;j<h;j++) dot(x+Math.sin(j*.25)*j*.18,y-j,deep?3:1,2,p[5]);
        if(rand()<.32) dot(x,y-h,2,2,deep?'#6debd6':'#f9c974');
      }
    }
  });
  function paint(t,d,progress,weather,photos={}) {
    const phase=t*tau/100;
    const light=space||deep?1:Math.cos(phase);
    const night=Math.max(0,Math.min(1,.5-light*2.6));
    const amber=Math.max(0,1-Math.abs(light)*1.6);
    const sun=space?244:169+Math.sin(phase+0.6)*106;
    const height=space?33:64-Math.abs(light)*37;
    const wash=ctx.createLinearGradient(0,0,0,deep?108:74);
    wash.addColorStop(0,p[0]); wash.addColorStop(1,p[1]);
    dot(0,0,320,120,wash);
    ctx.globalAlpha=amber*.63;
    dot(0,0,320,88,'#f07a55');
    ctx.globalAlpha=night;
    const midnight=ctx.createLinearGradient(0,0,0,87);
    midnight.addColorStop(0,'#0d1536'); midnight.addColorStop(1,'#544877');
    dot(0,0,320,90,midnight);
    ctx.globalAlpha=space ? 1 : deep ? .35 : night;
    slide(stars,d*.012+t*.35);
    ctx.globalAlpha=1;
    if(!deep){
      const glow=ctx.createRadialGradient(sun,height,3,sun,height,75);
      glow.addColorStop(0,night>.5?'#9ac2ff77':'#ffcb80cb');
      glow.addColorStop(1,'#ff964000');
      dot(0,0,320,100,glow);
      disc(sun,height,space?23:night>.5?8:11,space?'#d96442':night>.5?'#dce9ff':'#fff5bf');
      if(space) for(let i=0;i<11;i++) dot(sun-14+i%3*5,height-12+i*3,7+i%4*3,2,'#822f3655');
      if(!space){
        const photo=weather==='Rain'&&photos.storm||photos.sky;
        ctx.globalAlpha=.22;
        if(photo) ctx.drawImage(photo,0,0,320,90);
        ctx.globalAlpha=.76-night*.52;
        slide(clouds,d*.04+t*1.45);
      }
    } else {
      for(let j=0;j<7;j++) for(let y=0;y<74;y+=2)
        dot(j*57-y*.45+8*Math.sin(j+t*.35),y,13+y*.28,2,'#8fffe90c');
    }
    ctx.globalAlpha=1;
    // Foothills rise near the pass, then recede as the route descends.
    const relief=look==='oregon'?Math.exp(-(((progress-.47)/.14)**2)):
      look==='gold'?progress:open?1-Math.sin(progress*Math.PI):space?progress:0;
    ridges.forEach((tile,i)=>{
      slide(tile,d*[.08,.19,.36][i],-Math.round(relief*(15-6*i)));
      ctx.globalAlpha=(weather==='Fog' ? .34 : .10)*(1-night);
      dot(0,0,320,120,deep?'#2087a2':'#ffdfb4');
      ctx.globalAlpha=1;
    });
    if(deep){
      for(let i=0;i<9;i++){
        const x=wrap(t*9+i*17+Math.sin(i)*7,356)-18;
        const y=29+Math.cos(i*3+t*.85)*5+i%4*4;
        dot(x,y,6,2,'#0a3145'); dot(x-2,y-1,2,4,'#0a3145');
        dot(x+4,y,1,1,'#91fbda');
      }
    }
    slide(bank,d*.58);
    const texture=photos[look==='zambezi'?'bank':look==='gold'?'grass':'forest'];
    if(texture){
      ctx.globalAlpha=.12;
      ctx.drawImage(texture,0,sea?70:76,320,13);
      ctx.globalAlpha=1;
    }
    if(sea){
      for(let i=0;i<37;i++){
        const shift=Math.round((1+i*.09)*Math.sin(i*1.2+t*3)+Math.sin(t+i*3));
        ctx.drawImage(ctx.canvas,6+shift,82-i,308,1,0,83+i,320,1);
      }
      dot(0,83,320,37,p[4]+'95');
      for(let i=0;i<37;i++) dot(sun-6+Math.sin(i*3+t)*7,83+i,8+6*Math.sin(i+t),1,night>.5?'#bcdfffaa':'#ffdc8599');
      for(let i=0;i<87;i++){
        const z=i*17%41/41;
        dot(wrap(i*71+Math.sin(i+t)*4-d*z,320),83+z*z*36,1+z*6,1,'#eaffff77');
      }
    } else slide(ground,d);
    slide(verge,d*1.63);
    if(forest&&!sea){
      for(let i=0;i<54;i++){
        const x=wrap(i*73-Math.floor(d*1.63),320), y=113+i%6;
        const bend=Math.round(2*Math.sin(t*1.6+i*.42));
        dot(x,y-4,1,5,p[5]); dot(x+bend,y-6,1,3,p[5]);
        if(i%4===0) dot(x+bend,y-7,2,2,'#ffcf71');
      }
    }
    ctx.globalAlpha=amber*.24;
    dot(0,0,320,120,'#f07242');
    ctx.globalAlpha=night*.61;
    dot(0,0,320,120,'#0c1840');
    ctx.globalAlpha=1;
    if(forest&&night>.2) for(let i=0;i<28;i++){
      ctx.globalAlpha=night*(.5+.5*Math.sin(i*3+t*2));
      dot(wrap(i*67+Math.sin(t+i)*5-d,320),83+i%31+3*Math.cos(t+i),2,1,'#fff894');
    }
    ctx.globalAlpha=1;
    if(deep) dot(0,0,320,120,'rgba(0,9,30,'+progress*.56+')');
    return night;
  }
  paint((day-1)*11,miles,0,'Clear', {sky});
  return paint;
}

// A still from the current route, composed at the landscape's native resolution.
// Only numeric geometry reaches Canvas. Student narration stays in the DOM.
function TrailIllustration(look, art, progress, danger) {
  const canvas=document.createElement('canvas');
  canvas.width=320; canvas.height=120; canvas.className='tr-plate';
  canvas.setAttribute('aria-hidden','true');
  const c=canvas.getContext('2d');
  if(!c) return canvas;
  const ink='#231e2b', wood='#713b2b', copper='#c2703b', gold='#f5b758', light='#ffebb4', teal='#235965';
  const night=['fire','camp','sick','song','signal','lights','sound','stars'].includes(art);
  const render=TrailVista(c,look);
  render(night?49:14,progress*3800,progress,'Clear');
  function box(x,y,w,h,color){
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function line(x,y,u,v,color,w=1){
    const count=Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for(let i=0;i<=count;i++) box(x+(u-x)*i/count,y+(v-y)*i/count,w,w,color);
  }
  function oval(x,y,w,h,color){
    for(let j=-h;j<=h;j++){
      const span=Math.round(w*Math.sqrt(1-j*j/(h*h)));
      box(x-span,y+j,2*span+1,1,color);
    }
  }
  function person(x,y,color){
    box(x-7,y-20,6,20,ink);box(x+2,y-20,6,20,ink);
    box(x-9,y-39,18,23,color);box(x-9,y-39,4,23,ink);
    box(x-6,y-51,13,13,'#ebac74');box(x-7,y-51,6,10,wood);
    box(x+4,y-47,2,2,ink);box(x-12,y-53,25,4,ink);box(x-7,y-58,15,6,wood);
    line(x+4,y-34,x+13,y-26,color,5);box(x+15,y-26,5,4,light);
  }
  function water(y){
    box(0,y,320,120-y,'#246779');
    for(let i=0;i<120;i++) box(i*71%320,y+i*17%(120-y),3+i%15,1,i%3?'#549d98':'#ffe5a1');
  }
  function wheel(x,y,r){
    oval(x,y,r,r,ink);oval(x,y,r-3,r-3,copper);oval(x,y,r-6,r-6,wood);
    for(let j=0;j<10;j++)line(x,y,x+(r-5)*Math.cos(j*.628),y+(r-5)*Math.sin(j*.628),gold,2);
    oval(x,y,6,6,ink);oval(x,y,3,3,light);
  }
  function flame(x,y,size){
    for(let j=0;j<3;j++)for(let k=0;k<18;k++){
      const h=Math.round(size*(1-j*.27)*(1-k/20)*(.65+.3*Math.sin(k*2.7)**2));
      box(x+k-9,y-h,2,h,['#cd4226','#ff922d','#fff29b'][j]);
    }
  }
  function boat(){
    line(80,78,235,78,ink,8);box(94,86,135,9,wood);box(103,95,115,5,ink);
    line(86,80,235,80,gold,2);
  }
  function lamp(x,y){
    const glow=c.createRadialGradient(x,y,1,x,y,48);
    glow.addColorStop(0,'#ffbe54cc');glow.addColorStop(1,'#ff862300');
    box(x-48,y-48,96,96,glow);
  }
  box(0,0,320,120,'#15152826');
  oval(161,105,95,7,'#10122566');
  switch(art){
    case 'fog':
      for(let i=0;i<18;i++)box((i*41)%440-120,15+i*23%99,170,13,'#e4edef66');
      line(38,95,261,95,ink,3);line(54,95,54,37,ink,3);box(48,33,15,6,gold);
      for(let i=0;i<7;i++)box(86+i*29,89,4,4,light);
      break;
    case 'dust': case 'rain':
      if(art==='dust'){
        for(let i=0;i<34;i++)box(i*41%410-99,24+i*33%90,116,6,'#edaa5477');
        person(156,99,wood);
      }else{
        box(0,0,320,120,'#11233a88');
        for(let i=0;i<130;i++)line(i*37%320,i*71%120,i*37%320-4,i*71%120+11,'#cbeaff88');
        line(156,0,135,30,light,2);line(135,30,158,23,light,2);line(158,23,131,53,light,2);
      }break;
    case 'fishing': case 'water':
      water(74);
      if(art==='fishing'){
        person(105,83,teal);line(119,58,199,25,wood,3);line(199,25,213,85,light);
        oval(213,84,4,3,copper);oval(201,98,13,4,ink);box(186,94,5,9,ink);
      }else{
        for(let x of [80,232]){
          line(x,84,x+9,33,wood,5);
          for(let k=0;k<6;k++)line(x+10,34,x+10+31*Math.cos(k),34+14*Math.sin(k),'#365535',5);
        }
      }break;
    case 'berries':
      for(let i=0;i<42;i++){
        const x=90+i*47%140,y=58+i*31%48;
        oval(x,y,12,8,i%2?'#234e39':'#557737');oval(x+3,y,5,5,'#a72438');box(x+1,y-3,3,2,'#ff9d83');
      }break;
    case 'wreck':
      boat();line(150,83,112,19,wood,5);line(112,19,213,84,'#658788');
      for(let i=0;i<34;i++)box(85+i*31%152,98-i*7%22,4,26,i%2?'#8b5053':'#48857e');
      break;
    case 'mitten':
      line(42,119,68,0,ink,19);line(60,27,165,19,ink,8);
      for(let i=0;i<17;i++)line(62+i*6,19,57+i*6,30+i*37%38,'#36504a',2);
      line(159,20,161,49,wood,3);
      box(145,45,31,13,'#173868');box(148,47,26,5,'#82d5ef');
      oval(160,70,16,21,'#1c60ad');oval(176,65,7,11,'#286fbd');
      box(149,56,5,25,'#51aedc');box(153,81,12,4,'#51aedc');
      for(let i=0;i<7;i++)oval(204+i*15,100-i*3+i%2*6,4,2,wood);
      break;
    case 'wheel':
      box(66,45,116,21,wood);box(65,44,118,4,gold);line(82,67,70,102,ink,6);
      wheel(113,81,23);wheel(180,76,31);line(190,48,185,62,ink,5);person(221,105,teal);break;
    case 'bison':
      for(let i=0;i<6;i++){
        const x=32+i*50,y=71+(i*17)%24;
        for(let j=0;j<4;j++)line(x+j*7-13,y,x+j*8-19,y+14,ink,3);
        oval(x-5,y-4,16,9,wood);oval(x+7,y-9,12,14,ink);oval(x+18,y-3,8,8,ink);
        line(x+19,y-7,x+23,y-13,light,2);oval(x-23,y+11,16,5,'#efd19a77');
      }break;
    case 'camp': case 'fire': case 'sick':
      for(let y=0;y<59;y++)box(107-y,39+y,2*y+1,1,y%8===0?'#d19351':'#b47346');
      for(let y=0;y<39;y++)box(107-y*.55,59+y,1+Math.floor(y*1.1),1,ink);
      if(art==='sick'){oval(133,94,11,8,'#edae80');oval(165,96,26,9,teal);person(202,101,copper);}
      if(art==='fire')for(let i=0;i<12;i++)flame(112+i*15,98,34+i*37%52);
      else {lamp(176,83);flame(176,102,26);if(art==='camp')person(212,102,teal);}
      break;
    case 'river': case 'pole': case 'falls':
      water(art==='falls'?70:61);
      if(art==='falls')for(let j=0;j<75;j++)box(28+j*3,33+j%4,3,39+j%8,j%3?'#90cbd3':'#e1fff7');
      if(art==='pole'){boat();person(167,79,copper);line(183,32,206,108,light,3);}
      else if(art==='river'){
        box(112,18,9,90,wood);
        for(let j=0;j<9;j++)box(112,21+j*9,8,4,light);
        water(91-Math.min(9,danger||3)*6);
        for(let i=0;i<8;i++)oval(16+i*44,99+i%3*6,12,5,'#1f3848');
      }break;
    case 'song': case 'sail':
      water(79);boat();box(148,10,4,68,wood);
      for(let j=0;j<48;j++)box(114+Math.sin(j/15)*8,15+j,66,1,j%10?light:gold);
      line(150,11,214,78,ink);line(150,11,91,78,ink);
      if(art==='song'){lamp(192,70);box(188,64,8,12,gold);for(let i=0;i<3;i++){oval(208+i*14,48-i*8,4,3,light);box(211+i*14,36-i*8,2,12,light);}}
      break;
    case 'jar':
      for(let i=0;i<3;i++){
        const x=111+48*i,y=i===1?59:72;
        oval(x,y,20,32,wood);oval(x+3,y-3,15,26,copper);box(x-9,y-39,18,16,copper);
        box(x-13,y-41,26,5,wood);box(x-18,y-6,38,9,ink);box(x-17,y-3,35,3,gold);
        oval(x+10,y-16,3,6,gold);
      }break;
    case 'pan':
      water(77);oval(158,76,70,26,ink);oval(158,73,66,22,'#93989d');oval(158,72,59,18,'#394651');
      oval(158,78,47,10,'#78573f');for(let j=0;j<32;j++)box(119+j*29%76,73+j*7%9,3,2,'#382f2b');break;
    case 'fringe':
      box(82,26,156,54,'#992e33');box(83,30,155,5,gold);
      for(let i=0;i<13;i++){
        const x=86+i*12;line(x,80,x+2,102,light,2);
        if(i!==7)box(x-1,89,6,6,gold);
        for(let j=0;j<6;j++)box(x+5-j,43+j*3,2*j+1,3,j%2?gold:teal);
      }break;
    case 'page': case 'notebook': case 'map':
      box(77,38,168,73,wood);box(81,34,158,71,light);box(158,34,4,71,'#c99863');
      for(let i=0;i<7;i++)box(90,44+8*i,42+i*23%18,2,'#a9794d');
      line(172,94,221,42,teal,2);
      if(art==='notebook')for(let i=0;i<5;i++)oval(184+i*8,78-i*8+i%2*9,8,4,'#527044');
      else {line(179,48,224,86,copper,2);oval(197,67,4,4,'#98292a');}
      break;
    case 'signal': case 'sound': case 'sonar': case 'repair':
      box(89,32,142,71,ink);box(93,36,134,62,'#47555a');box(100,42,90,40,'#102934');
      for(let i=0;i<84;i++)box(103+i,62+Math.sin(i*.55)*Math.cos(i*.09)*15,2,3,'#8fe4c2');
      for(let i=0;i<2;i++){oval(209,53+i*29,11,11,ink);line(209,53+i*29,214,48+i*29,light,2);}
      for(let i=0;i<7;i++)box(104+i*12,87,8,5,i===4?'#ffc342':ink);
      if(art==='signal')line(99,32,68,5,ink,2);
      if(art==='repair')line(105,75,181,45,'#ff8162',4);
      break;
    case 'lights': case 'squid':
      for(let i=0;i<(art==='squid'?1:5);i++){
        const x=art==='squid'?156:71+i*44,y=art==='squid'?43:36+i*23%31;
        const r=art==='squid'?28:12;
        for(let j=0;j<6;j++)for(let k=0;k<32;k++)box(x+j*4-10+Math.sin(k*.28+j)*5,y+k,2,2,'#82e1d6');
        oval(x,y,r,r,'#55cdd4aa');oval(x-4,y-4,r-6,r-6,'#aeffffbb');
        box(x-r,y,2*r,3,'#defffe');
      }break;
    case 'stars':
      for(let i=0;i<9;i++){const x=55+i*67%218,y=24+i*37%71;oval(x,y,11,9,ink);oval(x-2,y-3,8,6,'#997569');}break;
    case 'spire':
      for(let j=0;j<79;j++){const w=Math.round(4+j*.1+Math.max(0,j-39)*1.45);box(160-w,22+j,w*2,1,wood);box(160-w,22+j,w,1,copper);}break;
    case 'snow': case 'pass':
      for(let i=0;i<3;i++)for(let j=0;j<82;j++){
        const x=65+i*92,y=20+j+i%2*16;
        box(x-j,y,j+1,1,j<22?light:'#89919b');box(x,y,j,1,j<15?'#dfdbea':'#464661');
      }
      if(art==='snow')for(let i=0;i<185;i++)box(i*73%320,i*47%120,2,2,'#fffffe');break;
    case 'fort':
      for(let i=0;i<49;i++){const x=56+i*4;box(x,58+i%3,4,43,wood);box(x,57+i%3,2,42,copper);}
      box(136,63,35,38,ink);box(147,22,3,36,ink);box(150,22,27,12,'#b84937');break;
    default:
      box(122,65,63,37,wood);box(125,69,57,29,copper);
      line(126,68,179,95,light,3);line(126,95,179,68,light,3);box(118,61,71,7,ink);
      if(!['mars','sub'].includes(look)) person(200,102,teal);
  }
  return canvas;
}
