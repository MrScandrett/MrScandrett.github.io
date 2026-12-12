// Serialized alongside TrailEngine in standalone student games.
function TrailLandscape(host, route, state, sources) {
  const air = route === 'earhart', dry = route === 'gold', tropical = route === 'zambezi';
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
  let context, volume, sound = false, paused = motion.matches, stopped = false;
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
  if (window.AudioContext) toggle('Ambience', () => sound, () => {
    if (!context) {
      context = new AudioContext();
      volume = context.createGain();
      volume.gain.value = 0;
      volume.connect(context.destination);
      const noise = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i=0;i<samples.length;i++) samples[i] = Math.random()*2-1;
      const wind = context.createBufferSource(), filter = context.createBiquadFilter();
      wind.buffer = noise;
      wind.loop = true;
      filter.type = 'lowpass';
      filter.frequency.value = air ? 320 : dry ? 690 : 1250;
      const swell = context.createOscillator(), depth = context.createGain();
      swell.frequency.value = dry ? .13 : .24;
      depth.gain.value = filter.frequency.value*.45;
      swell.connect(depth).connect(filter.frequency);
      wind.connect(filter).connect(volume);
      swell.start();
      wind.start();
      if (air) {
        for (const hz of [75,77]) {
          const engine = context.createOscillator(), level = context.createGain();
          engine.frequency.value = hz;
          level.gain.value = .14;
          engine.connect(level).connect(volume);
          engine.start();
        }
      }
    }
    sound = !sound;
    syncAudio();
  });
  function syncAudio() {
    if (!context) return;
    if (sound && visible && !document.hidden) {
      context.resume();
      volume.gain.setTargetAtTime(.17,context.currentTime,.18);
    } else context.suspend();
  }
  const credits = document.createElement('details');
  credits.style.cssText = 'background:transparent;color:inherit;padding:0;margin:0;border:0;flex:1 1 100px';
  const summary = document.createElement('summary');
  summary.textContent = 'Photo sources';
  summary.style.cssText = 'cursor:pointer;font-size:12px;color:inherit';
  credits.append(summary);
  tools.append(credits);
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
  function render(now) {
    frame = null;
    if (stopped || !visible || document.hidden) return;
    if (!paused && now-last<48) { schedule(); return; }
    const dt = paused ? 0 : Math.min(.08,(now-last)/1000);
    last = now;
    t += dt;
    const s = state(), storm = s.day%5 === 4, sunset = s.day%3 === 0;
    if (s.miles > previous && !paused) speed += Math.min(65,(s.miles-previous)*4);
    previous = s.miles;
    speed *= Math.exp(-dt*1.65);
    distance += dt*(speed+(air ? 14 : dry ? 0 : 3));
    const line = air ? 77 : dry ? 90 : 83;
    const sky = storm && photos.storm || photos.sky;
    box(0,0,320,120,'#678da4');
    if (sky) {
      const pan = Math.round(28*Math.sin(t*.045));
      if (dry) ctx.drawImage(sky,-95+pan,-42,520,158);
      else if (tropical) ctx.drawImage(sky,-34+pan,-10,490,108);
      else if (air) ctx.drawImage(sky,-132+pan,-52,488,164);
      else ctx.drawImage(sky,-32+pan,-18);
    }
    if (dry) box(0,0,320,line,'#ffad6466');
    if (tropical) box(0,0,320,line,'#f7cf8666');
    if (!storm && !air) {
      for(let i=0;i<5;i++) {
        const bx = (t*6+34+i*12)%340-10, by=22+Math.abs(i-2)*3+Math.sin(t+i)*2;
        const flap = Math.round(Math.sin(5*t+i));
        box(bx,by,2,1,'#202c39');
        box(bx-2,by+flap,2,1,'#202c39');
        box(bx+2,by+flap,2,1,'#202c39');
      }
    }
    if (!air) {
      for (let n=0;n<3;n++) {
        const texture = photos[tropical?'bank':dry?'grass':'forest'];
        for (let x=0;x<320;x++) {
          const u = x+Math.floor(distance*(.08+n*.14));
          const ridge = Math.sin(u*.032+n*4)+.45*Math.sin(u*.087)+.16*Math.cos(u*.31);
          const y = Math.min(line-3,Math.round(line-29+9*n+ridge*(tropical?5:9)+Math.sin(u*8)*2));
          if (n>0 && texture && (tropical || n===2)) ctx.drawImage(texture,u%384,0,1,120,x,y,1,Math.max(1,line-y));
          else box(x,y,1,line-y,['#687e8a','#385865','#244837'][n]);
        }
      }
    }
    if (dry) {
      box(0,line,320,30,'#b58a50');
      if (photos.grass) ctx.drawImage(photos.grass,-Math.floor(distance%64),line,384,30);
      box(0,94,320,11,'#b48450');
      box(0,98,320,2,'#794e36');
      for(let i=0;i<80;i++) box((i*89-distance*(1+i%3)+320000)%320,103+i%17,2+i%6,1,i%2?'#e8bb62':'#534a25');
    } else {
      // Reflect individual scan lines, with shorter waves at the horizon.
      for(let i=0;i<120-line;i++) {
        const shift = Math.round((1+i*.09)*Math.sin(i*1.2+t*3)+Math.sin(t+i*3));
        ctx.drawImage(canvas,6+shift,line-1-i,308,1,0,line+i,320,1);
      }
      box(0,line,320,120-line,air?'#06375ec4':tropical?'#21564792':'#103d549e');
      for(let i=0;i<95;i++) {
        const z = (i*17%41)/41;
        box((i*71+Math.sin(i+t)*4+320-distance*z%320)%320,line+z*z*(119-line),1+Math.floor(z*6),1,'#ffe9b288');
      }
    }
    if (!dry && !air) {
      // Wake particles spread out behind the stern as the wave loses energy.
      for (let i=0;i<42;i++) {
        const age = (t*.55+i/42)%1;
        const drift = age*(52+speed*.7);
        box(105-drift,99+age*(i%2?12:-6)+Math.sin(i*5+t)*1.6,2+i%4,1,'#d8fcdf99');
      }
      if (tropical) {
        for (let i=0;i<12;i++) {
          const age = (t*.36+i/12)%1;
          ctx.globalAlpha = .6*(1-age);
          box(165-45*age,43-28*age+Math.sin(i)*2,5+Math.floor(12*age),5+Math.floor(6*age),'#394455');
        }
        ctx.globalAlpha = 1;
      }
    }
    if (sunset) box(0,0,320,120,'#ff772e55');
    if (storm) {
      box(0,0,320,120,'#10263d66');
      for(let i=0;i<85;i++) box((i*73+320-t*32%320)%320,(i*17+t*(88+i%33))%120,1,4,'#c1dce977');
    }
    const lift = air ? 3*Math.sin(t*1.2) : dry ? Math.sin(distance*.45)*Math.min(speed/40,1) : 1.4*Math.sin(t*2.4);
    if (tropical) sprite.querySelector('.wheel')?.setAttribute('transform','rotate('+distance*3+' 186 135)');
    if (dry) sprite.querySelectorAll('.wheel').forEach((wheel,i) =>
      wheel.setAttribute('transform','rotate('+distance*10.74+' '+(i?219:177)+' 138)'));
    sprite.style.transform = 'translateY('+lift+'%) rotate('+(lift*.52)+'deg)';
    if (!paused && !s.over) schedule();
  }
  function schedule() {
    if (!stopped && visible && !document.hidden && frame == null) frame=requestAnimationFrame(render);
  }
  function visibility() { syncAudio(); schedule(); }
  const observer = new IntersectionObserver(entries => { visible=entries[0].isIntersecting; visibility(); });
  observer.observe(host);
  document.addEventListener('visibilitychange',visibility);
  schedule();
  return { update:schedule, destroy() {
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('visibilitychange',visibility);
    if (context) context.close();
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
