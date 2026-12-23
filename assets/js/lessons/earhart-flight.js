(() => {
  'use strict';
  const root = document.querySelector('#flight');
  const get = selector => root.querySelector(selector);
  const controls = [...root.querySelectorAll('input')];
  const wind = get('[aria-label=Crosswind]'), fly = get('#fly'), status = get('[role=status]');
  const prompt = status.textContent;
  const rad = Math.PI / 180, mile = 6076, target = 3 * mile;
  let x, distance, altitude, speed, heading, pitch, running, finished, loop;
  const view = SimKit.canvas2d(get('canvas'), {onResize: () => requestAnimationFrame(draw)});
  const c = view.ctx;
  const mode = get('#mode'), board = get('#itinerary'), dialog = get('dialog');
  const log = get('#journal ol');
  const legs = [
    ['Oakland → Miami', 10, 1000, 'grass', 'A pass fills with cloud',
      'The ridge ahead disappears. Noonan marks a longer valley route on the chart.',
      ['Follow the valley · −5 fuel',5,0,6,1000], ['Climb above the ridge · aim for 1,500 ft',0,0,14,1500]],
    ['Miami → Natal', -14, 1200, 'sea', 'Static over the Caribbean',
      'A loose radio connection makes the weather report hard to hear. A coastal station can guide you toward calmer air.',
      ['Replace the connector · −1 part',0,1,-5,1200], ['Keep flying · stronger left drift',0,0,-23,1200]],
    ['Natal → Dakar', 18, 1000, 'sea', 'Clouds over the Atlantic',
      'Noonan needs a break in the clouds to check your position. You can circle or climb to a clear patch.',
      ['Circle for a sighting · −6 fuel',6,0,8,1000], ['Climb to 1,600 ft · wind reverses',0,0,-14,1600]],
    ['Dakar → Khartoum', -16, 1400, 'sand', 'Dust on the horizon',
      'Dust is building up in the intake filters. Use a replacement at the next strip or divert around the dust.',
      ['Reserve a filter · −1 part',0,1,-12,1400], ['Divert south · −5 fuel',5,0,9,1100]],
    ['Khartoum → Singapore', 12, 1100, 'grass', 'Monsoon rains',
      'The weather station reports a gap to the north. A southern route is shorter but the winds shift sharply.',
      ['Take the northern gap · −5 fuel',5,0,5,1100], ['Turn south · strong left drift',0,0,-24,1400]],
    ['Lae → Howland', -20, 1000, 'sea', 'A signal without a bearing',
      'You hear Itasca but cannot tell which way the signal came from. A Sun sight gives a line of possible positions. How will you narrow the search?',
      ['Try a spare radio connection · −1 part',0,1,-10,1000], ['Search along the line · −6 fuel',6,0,12,800],
      ['Trust dead reckoning · shifting wind',0,0,24,1300]]
  ];
  let journey, stage, fuel, parts, breeze, goal, decided, checkpoint;
  const leg = () => legs[stage];
  function record(message) {
    const row = document.createElement('li');
    row.textContent = leg()[0] + ' · ' + message;
    log.append(row);
  }
  function dispatch(title, message, actions) {
    play(false);
    dialog.querySelector('small').textContent = 'Flight ' + (stage+1) + '/6 · ' + leg()[0];
    dialog.querySelector('h3').textContent = title;
    dialog.querySelector('p').textContent = message + '\n\nFuel ' + Math.ceil(fuel) + ' · Spare parts ' + parts;
    dialog.querySelector('div').replaceChildren(...actions.map(([label, handler, disabled]) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.disabled = !!disabled;
      button.onclick = () => { dialog.close(); handler(); };
      return button;
    }));
    dialog.showModal();
    dialog.querySelector('button:enabled').focus();
  }
  dialog.oncancel = event => {
    if (distance && !finished) event.preventDefault();
  };
  function start() {
    journey = mode.selectedIndex === 0;
    stage = 0; fuel = 92; parts = 2;
    log.replaceChildren();
    board.hidden = get('#journal').hidden = !journey;
    wind.hidden = journey;
    get('#steer').textContent = journey ? 'Steer' : 'Heading';
    controls[0].setAttribute('aria-label', journey ? 'Steering degrees relative to course' : 'Heading in degrees');
    reset();
  }
  function instruments() {
    board.querySelector('b').textContent = (stage+1) + '/6 · ' + leg()[0];
    board.querySelector('progress').value = stage + distance/target;
    board.querySelector('span').textContent = 'Fuel ' + Math.ceil(fuel) + ' · Parts ' + parts + ' · Wind ' +
      (breeze>0?'→ ':'← ') + Math.abs(breeze) + ' kt';
    const hint = 'Aim for ' + goal + ' ft · Steer ' + (breeze>0?'left':'right') +
      ' to hold TRK 0°. Use pitch to climb or descend, then level at 0°.';
    if (status.textContent !== hint) status.textContent = hint;
  }
  function decision() {
    decided = true;
    dispatch(leg()[4], leg()[5], [...leg().slice(6).map(([label,cost,spares,nextWind,height]) => [
      label, () => {
        fuel -= cost; parts -= spares; breeze = nextWind; goal = height;
        record(label);
        instruments();
        play(true);
      }, parts < spares || fuel <= cost
    ]), ['Restart journey', start]]);
  }
  function result(error) {
    const success = altitude > 0 && error <= 300 && fuel > 0;
    const last = stage === legs.length-1;
    const feedback = fuel <= 0 ? 'Fuel exhausted. Reduce throttle or spend fewer points on detours.' :
      altitude <= 0 ? 'You reached the surface. Level the pitch earlier.' :
      Math.round(error) + ' ft from center · ' + Math.round(Math.abs(x)) + ' ft ' + (x<0?'left':'right') +
      ', altitude ' + Math.round(altitude) + ' ft. Target ' + goal + ' ft.';
    record(feedback + ' Fuel left ' + Math.ceil(fuel) + '.');
    const actions = [];
    if (success && !last) actions.push(['Continue · ' + legs[stage+1][0], () => {
      stage++; reset(); play(true);
    }]);
    if (!success) actions.push(['Retry from last stop', () => {
      [fuel,parts] = checkpoint; reset(); play(true);
    }]);
    if (last && success) actions.push(['Read flight log', () => { get('#journal').open = true; }]);
    actions.push(['Restart journey', start]);
    dispatch(success ? last ? 'Howland in sight · fictional ending' : 'Checkpoint reached' : 'Flight interrupted',
      feedback + (last ? '\nHistorically, Earhart and Noonan disappeared on July 2, 1937. No arrival at Howland was confirmed.' :
      success ? (stage === 4 ? '\nThe crew continues via Darwin to Lae, New Guinea. On July 2 they leave for Howland.' : '') + '\nNext stretch · ' + legs[stage+1][0] + ' at ' + legs[stage+1][2] + ' ft.' : '\nPass within 300 ft. A retry restores this leg’s supplies.'), actions);
  }
  function reset() {
    checkpoint = [fuel, parts];
    decided = false;
    breeze = leg()[1];
    goal = journey ? leg()[2] : 1000;
    elapsed = x = distance = pitch = 0;
    if (journey) instruments();
    altitude = 1000;
    speed = 120;
    heading = 90;
    finished = false;
    controls.forEach(input => { input.value = input.defaultValue; });
    if (!journey) status.textContent = prompt;
    play(false);
  }
  function play(on) {
    running = on;
    fly.textContent = on ? 'Pause' : finished ? (journey ? 'New flight' : 'Retry') : distance ? 'Resume' : 'Fly';
    if (on) loop.resume();
    else { loop.pause(); draw(); }
  }
  function velocity() {
    const air = speed * Math.cos(pitch * rad);
    const right = air * Math.sin((heading - 90) * rad) + (journey ? breeze : Number(wind.value));
    const forward = air * Math.cos((heading - 90) * rad);
    return {right, forward, track:90 + Math.atan2(right, forward) / rad};
  }
  function step(dt) {
    const [hdg, angle, power] = controls.map(input => Number(input.value));
    const t = dt * (journey ? 5 : 3);
    elapsed += t;
    heading += (hdg - heading) * (1 - Math.exp(-t / 1.5));
    pitch += (angle - pitch) * (1 - Math.exp(-t));
    speed += (78 + power * .7 - speed) * (1 - Math.exp(-t / 4));
    const {right, forward} = velocity();
    const scale = Math.min(t * mile / 3600, (target - distance) / forward);
    distance += forward * scale;
    x += right * scale;
    altitude += speed * Math.sin(pitch * rad) * scale;
    if (journey) {
      const previousFuel = Math.ceil(fuel);
      fuel = Math.max(0, fuel - speed * scale * (2.8 + power*power*.00032)/mile);
      board.querySelector('progress').value = stage + distance/target;
      if (Math.ceil(fuel) !== previousFuel) instruments();
    }
    if ((journey && !fuel) || altitude <= 0 || distance >= target - .001) {
      altitude = Math.max(0, altitude);
      finished = true;
      const error = Math.hypot(x, altitude - goal);
      if (journey) return result(error);
      status.textContent = altitude === 0 ? 'Reached sea level. Retry with the pitch closer to zero.' :
        (error <= 300 ? 'Through the ring! ' : 'Missed the ring. ') +
        'You crossed ' + Math.round(Math.abs(x)) + ' ft ' + (x < 0 ? 'left' : 'right') +
        ' of center at ' + Math.round(altitude) + ' ft. Aim within 300 ft of center.';
      play(false);
    } else if (journey && !decided && distance >= target*.42) decision();
    else draw();
  }
  // Sample a fixed patch of atmosphere and ocean in eastward flight coordinates.
  // The pixel budget also bounds CPU work on high-DPI classroom displays.
  const scene = document.createElement('canvas');
  const surface = scene.getContext('2d');
  let frame, elapsed = 0;
  const noise = new Float32Array(65536);
  let seed = 1937;
  for (let i=0; i<noise.length; i++) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    noise[i] = seed / 4294967296;
  }
  function field(u,v) {
    const a=Math.floor(u), b=Math.floor(v);
    let du=u-a, dv=v-b;
    du*=du*(3-2*du); dv*=dv*(3-2*dv);
    const l=a&255, r=(a+1)&255, top=(b&255)<<8, bottom=((b+1)&255)<<8;
    return (1-dv)*(noise[top+l]*(1-du)+noise[top+r]*du)
      + dv*(noise[bottom+l]*(1-du)+noise[bottom+r]*du);
  }
  const clamp = n => Math.min(1,Math.max(0,n));
  // Wavelength (m), direction from east (rad), peak slope. Deep water: omega² = gk.
  const waves = [[104,.42,.048],[68,-.32,.038],[42,.86,.034],[25,-.79,.032],
    [16,1.24,.026],[10,.13,.024],[6,-1.1,.022],[3.7,.68,.019]].map(([length,angle,slope])=>{
    const k=2*Math.PI/length;
    return {length,kx:k*Math.sin(angle),kz:k*Math.cos(angle),omega:Math.sqrt(9.81*k),
      sx:slope*Math.sin(angle),sz:slope*Math.cos(angle)};
  });
  function landscape(w,h,f,yaw) {
    const terrain = leg()[3];
    const scale=Math.min(1,Math.sqrt(225000/(w*h)));
    const width=Math.max(1,Math.round(w*scale)), height=Math.max(1,Math.round(h*scale));
    if (!frame || scene.width!==width || scene.height!==height) {
      scene.width=width; scene.height=height;
      frame=surface.createImageData(width,height);
    }
    const pixels=frame.data, eye=Math.max(.5,altitude*.3048), earth=6371000;
    const curvature=eye*(2*earth+eye), cameraRadius=earth+eye;
    const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch*rad), sp=Math.sin(pitch*rad);
    const az=19*rad, elevation=6.5*rad;
    const sunX=Math.sin(az)*Math.cos(elevation), sunY=Math.sin(elevation), sunZ=Math.cos(az)*Math.cos(elevation);
    const east=distance*.3048, south=x*.3048;
    const drift=elapsed*Number(wind.value)*.51444;
    let index=0;
    for(let j=0;j<height;j++) {
      const up=(.48-(j+.5)/height)*h/f;
      const vertical=sp+up*cp, forward=cp-up*sp;
      for(let i=0;i<width;i++) {
        const side=((i+.5)/width-.5)*w/f;
        const inv=1/Math.sqrt(1+up*up+side*side);
        const dx=(forward*sy+side*cy)*inv, dy=vertical*inv, dz=(forward*cy-side*sy)*inv;
        const projection=-cameraRadius*dy, disc=projection*projection-curvature;
        const alignment=dx*sunX+dy*sunY+dz*sunZ;
        const glow=1/(1+65*(1-alignment));
        let red,green,blue;
        if(projection<=0 || disc<0) {
          const haze=Math.exp(-Math.max(0,dy)*6);
          const corona=glow*glow*glow;
          red=35+162*haze+76*glow+86*corona;
          green=100+110*haze+39*glow+62*corona;
          blue=168+51*haze+22*corona;
          if(alignment>.9999892) {red=292;green=285;blue=252;}
          if(dy>.012) {
            // Two drifting cloud decks. Perspective compresses distant clouds toward the horizon.
            const range=(1450-eye)/dy;
            const u=(south+range*dx-drift)/1850;
            const v=(east+range*dz)/1850;
            const density=.52*field(u,v)+.26*field(2.1*u,2.1*v)+.13*field(4.4*u,4.4*v)
              +.06*field(9*u,9*v)+.03*field(19*u,19*v);
            const cloud=clamp((density-.505)*12)*clamp((dy-.012)*18);
            const light=clamp(.53+2*(field(u,v)-field(u+.13,v+.21))+.38*glow-(density-.55)*2);
            red+=(141+116*light-red)*cloud;
            green+=(161+90*light-green)*cloud;
            blue+=(184+52*light-blue)*cloud;
            const veil=clamp((field(u*.45,v*3)+.35*field(u,v*7)-.76)*.62)*clamp(dy*7);
            red+=(249-red)*veil; green+=(246-green)*veil; blue+=(240-blue)*veil;
          }
        } else {
          // Stable near intersection with a spherical sea, then local wave slopes.
          const range=curvature/(projection+Math.sqrt(disc));
          const u=south+range*dx, v=east+range*dz;
          // A pixel covers a longer patch along the line of sight near the horizon.
          const footprint=range/(f*scale*Math.max(.01,-dy));
          const texture=clamp(90/footprint);
          if (journey && terrain !== 'sea') {
            const patch = field(u/850,v/850)*.65 + field(u/170,v/170)*.35;
            const sand = terrain === 'sand';
            const haze = 1-Math.exp(-range/10500);
            const shade = patch*78 + texture*field(u/30,v/30)*16;
            pixels[index++]=(sand?153:38)+shade+(197-(sand?153:38)-shade)*haze;
            pixels[index++]=(sand?110:72)+shade+(210-(sand?110:72)-shade)*haze;
            pixels[index++]=(sand?55:30)+shade*.7+(219-(sand?55:30)-shade*.7)*haze;
            pixels[index++]=255;
            continue;
          }
          const chop=field(u*.042-elapsed*.13,v*.042)-.5;
          let nx=texture*chop*.15, nz=texture*(field(u*.067,v*.067-elapsed*.22)-.5)*.19;
          for(let n=0;n<waves.length;n++) {
            const wave=waves[n];
            if(wave.length<2*footprint) break;
            const slope=Math.cos(wave.kx*(u+chop*14)+wave.kz*v-wave.omega*elapsed)*clamp(wave.length/footprint-2);
            nx+=wave.sx*slope; nz+=wave.sz*slope;
          }
          const facing=clamp(-dy-dx*nx-dz*nz);
          const grazing=1-facing;
          const fresnel=.02+.98*grazing*grazing*grazing*grazing*grazing;
          const rough=.5+(field(u*.25-elapsed*.6,v*.25)-.5)*clamp(45/footprint);
          const reflection=alignment+2*facing*(sunY+nx*sunX+nz*sunZ)/(1+nx*nx+nz*nz);
          const glitter=Math.exp(-Math.max(0,1-reflection)*470)*(100+300*rough);
          const haze=1-Math.exp(-range/13500);
          red=3+85*fresnel+glitter+25*glow;
          green=48+94*fresnel+glitter*.86+rough*12;
          blue=78+102*fresnel+glitter*.54+rough*16;
          red+=(197+76*glow-red)*haze;
          green+=(210+39*glow-green)*haze;
          blue+=(219-blue)*haze;
        }
        pixels[index++]=red; pixels[index++]=green; pixels[index++]=blue; pixels[index++]=255;
      }
    }
    surface.putImageData(frame,0,0);
    c.drawImage(scene,0,0,w,h);
  }
  function draw() {
    const w = view.width, h = view.height, f = Math.min(w * .72, h * 2);
    const yaw = (heading - 90) * rad, cos = Math.cos(yaw), sin = Math.sin(yaw);
    landscape(w,h,f,yaw);
    const remaining = target-distance;
    const forward = remaining*cos-x*sin;
    const rise = goal-altitude;
    const angle = pitch*rad;
    const depth = Math.max(1,forward*Math.cos(angle)+rise*Math.sin(angle));
    const gx = w/2-f*(x*cos+remaining*sin)/depth;
    const gy = h*.48+f*(forward*Math.sin(angle)-rise*Math.cos(angle))/depth;
    const radius = Math.max(9,300*f/depth);
    if(!finished) {
      c.beginPath(); c.arc(gx,gy,radius,0,7);
      c.strokeStyle='#573912'; c.lineWidth=6; c.stroke();
      c.strokeStyle='#ffdc65'; c.lineWidth=3; c.stroke();
      if(gx<0 || gx>w || gy<32 || gy>h-32) {
        c.fillStyle='#ffdc65'; c.font='bold 22px system-ui'; c.textAlign='center';
        c.fillText(gx<0?'◀':gx>w?'▶':gy<32?'▲':'▼',Math.max(16,Math.min(w-16,gx)),Math.max(54,Math.min(h-38,gy)));
      }
    }
    c.fillStyle='#091d2eee';
    c.fillRect(0,0,w,30); c.fillRect(0,h-30,w,30);
    c.fillRect(w/2-37,h*.48,26,3); c.fillRect(w/2+11,h*.48,26,3);
    c.fillRect(w/2-2,h*.48-2,4,5);
    const degrees = n => journey ? Math.round(n-90)+'°' : String(Math.round(n)).padStart(3,'0')+'°';
    const readings = ['HDG '+degrees(heading),'TRK '+degrees(velocity().track),(remaining/mile).toFixed(2)+' NM',
      Math.round(speed)+' kt',Math.round(altitude)+' ft',Math.round(Math.abs(x))+' ft '+(x<0?'L':'R')];
    c.fillStyle='#fff'; c.textAlign='center'; c.font='bold '+Math.min(15,w/23)+'px monospace';
    readings.forEach((value,i)=>c.fillText(value,w*((i%3)+.5)/3,i<3?20:h-10));
    controls.forEach((input,i)=>{ input.previousElementSibling.value=(journey && !i ? input.value-90 : input.value)+(i===2?'%':'°'); });
  }
  loop = SimKit.loop(step,{el:root,maxDt:.08});
  start();
  mode.onchange = start;
  fly.onclick = () => {
    if (finished) start();
    if (journey && !distance && !stage && !running) {
      dispatch('Take the controls', 'Fly six short stretches with Fred Noonan. Steer left against the wind until TRK reads 0°. Keep pitch level for the first ring. Decisions pause the flight. Save fuel and parts for the Pacific.\nThese are fictional challenges along the 1937 route.', [['Depart Oakland', () => play(true)], ['Back to cockpit', () => fly.focus()]]);
    } else play(!running);
  };
  get('#restart-flight').onclick = start;
  root.addEventListener('input',draw);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden && running) play(false); });
})();
