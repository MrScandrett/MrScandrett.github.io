(() => {
  const blackHole = document.body.dataset.solarStop === 'black-holes';
  const canvas = document.querySelector('.deep-sky canvas');
  const view = SimKit.canvas2d(canvas);
  const ctx = view.ctx;
  const slider = document.querySelector('#flight');
  const motion = document.querySelector('#motion');
  const output = document.querySelector('.deep-controls output');
  const tau = Math.PI * 2;
  let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let time = 0;
  let last = 0;

  function glow(x, y, radius, stops) {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,radius);
    for (const [position,color] of stops) gradient.addColorStop(position,color);
    ctx.fillStyle = gradient;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }

  const destination = document.querySelector('#destination');
  const targets = {
    sgr: { scale: '4 million Suns · 27,000 light-years away', angle: 72,
      note: 'At the center of our galaxy, stars orbit an unseen mass. The Event Horizon Telescope resolved a ring of radio emission from hot gas around its shadow.',
      source: 'https://www.eso.org/public/science/EHT-MilkyWay/' },
    cygnus: { scale: '21 Suns · 7,200 light-years away', angle: 40,
      note: 'The blue supergiant sheds a stellar wind. Some gas is captured by the black hole and heats up, producing X-rays. Astronomers track the companion’s orbit to measure the black hole’s mass.',
      source: 'https://svs.gsfc.nasa.gov/14149/' },
    m87: { scale: '6.5 billion Suns · 55 million light-years away', angle: 17,
      note: 'At the center of Messier 87, magnetized plasma launches a jet from near the black hole. Look along the jet toward the disk. This was the first black hole whose shadow astronomers imaged.',
      source: 'https://www.eso.org/public/images/eso2208-eht-mwe/' }
  };

  // Cache the inverse radial mapping so the star field costs one blit per frame.
  const sky = new Image();
  let skyCache;
  if (blackHole) {
    sky.onload = render;
    sky.src = new URL('../../textures/solar-system/milky-way-1k.webp', document.currentScript.src);
  }

  function lensedSky() {
    if (!sky.naturalWidth) return;
    const width = Math.max(1, Math.round(view.width));
    const height = Math.max(1, Math.round(view.height));
    const key = [width, height, destination.value].join('/');
    if (skyCache?.key !== key) {
      const buffer = document.createElement('canvas');
      buffer.width = width;
      buffer.height = height;
      const paint = buffer.getContext('2d');
      const factor = Math.max(width / sky.width, height / sky.height);
      const sourceWidth = width / factor;
      const offset = {sgr:.50, cygnus:.16, m87:.84}[destination.value];
      paint.drawImage(sky, (sky.width-sourceWidth)*offset, (sky.height-height/factor)/2,
        sourceWidth, height/factor, 0, 0, width, height);
      // Read only same-origin image pixels. Local file previews can restrict readback.
      try {
        const original = paint.getImageData(0,0,width,height);
        const warped = paint.createImageData(width,height);
        const radius = Math.min(width*.4,height*.48)*.48;
        for (let y=0; y<height; y++) {
          for (let x=0; x<width; x++) {
            const dx=x-width/2, dy=y-height/2;
            const bend=radius*radius/Math.max(1,dx*dx+dy*dy);
            const sx=Math.round(width/2+dx*(1-bend));
            const sy=Math.round(height/2+dy*(1-bend));
            const dst=4*(x+y*width);
            const src=4*(sx+sy*width);
            if (sx>=0 && sx<width && sy>=0 && sy<height)
              for (let c=0;c<3;c++) warped.data[dst+c]=original.data[src+c];
            warped.data[dst+3]=255;
          }
        }
        paint.putImageData(warped,0,0);
      } catch (error) {
        if (error.name !== 'SecurityError') throw error;
      }
      skyCache = {key, buffer};
    }
    ctx.globalAlpha=.72;
    ctx.drawImage(skyCache.buffer,0,0,width,height);
    ctx.globalAlpha=1;
  }

  function disk(angle) {
    const tilt = angle*Math.PI/180;
    const flatten = Math.cos(tilt);
    const binary = destination.value === 'cygnus';
    const jet = destination.value === 'm87';
    ctx.rotate(jet ? -.19 : binary ? -.12 : .08);
    if (binary) {
      glow(-1.03,-.35,.4,[[0,'#fff'],[.24,'#e6f6ff'],[.32,'#85bdff'],[.33,'#498af677'],[1,'#438aff00']]);
    } else if (jet) {
      for (let i=65; i>0; i--) {
        const u=i/65, length=u*Math.sin(tilt);
        const pulse=.45+.55*(.5+.5*Math.cos(u*27-time*2));
        ctx.globalAlpha=pulse;
        glow(length*.55,-length*2.8,.025+u*.13,[[0,'#e3faff'],[.22,'#8fceffa0'],[.6,'#598cd833'],[1,'#568eff00']]);
      }
      ctx.globalAlpha=1;
    }
    const palette = binary ? ['#526db9','#87bfff','#fff4da'] :
      jet ? ['#922c19','#ff862a','#ffdd99'] : ['#a32e1e','#ff9444','#fff2bf'];
    glow(0,0,1.15,[[0,palette[1]+'50'],[.42,palette[1]+'29'],[1,palette[0]+'00']]);

    // Project orbiting filaments into the direct disk and its curved secondary image.
    function filaments(layer) {
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      for (let i=0;i<520;i++) {
        const u=(i+.5)/520;
        const radius=.34+u*(binary ? .84 : jet ? .52 : .69);
        const phase=i*2.39996+time*.28/Math.pow(radius,1.5);
        const span=.42+.55*(1+Math.sin(i*4.7));
        const beam=.65-.34*Math.sin(tilt)*Math.cos(phase+span/2);
        const arch=layer==='arch';
        const xRadius=arch ? .296+.31*u : radius;
        const yRadius=arch ? .30+.28*u : radius*flatten;
        ctx.strokeStyle=palette[u<.16 ? 2 : u<.56 ? 1 : 0];
        ctx.globalAlpha=beam*(1-u)**.9*(arch ? .66*Math.sin(tilt) : .79);
        ctx.lineWidth=(.005+.023*(.5+.5*Math.sin(i*3.2)))*(arch ? .64 : 1);
        ctx.beginPath();
        ctx.ellipse(0,0,xRadius,yRadius,0,phase,phase+span);
        ctx.stroke();
      }
      ctx.restore();
    }
    filaments('disk');
    ctx.fillStyle='#020204';
    ctx.beginPath();
    ctx.arc(0,0,.30,0,tau);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-1,-1,2,1);
    ctx.clip();
    filaments('arch');
    ctx.restore();
    ctx.strokeStyle=palette[2]+'92';
    ctx.lineWidth=.004;
    ctx.beginPath();
    ctx.arc(0,0,.30,0,tau);
    ctx.stroke();
    // Foreground gas crosses the silhouette at high inclinations.
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,0,.302,0,Math.PI);
    ctx.clip();
    filaments('disk');
    ctx.restore();
  }

  const referenceFrame = document.querySelector('#reference-frame');
  // Orbital periods in Earth years. The compressed radial display keeps inner planets visible.
  const planets = [
    [.241,.045,'#bab5ad'], [.615,.064,'#edca91'], [1,.083,'#87cdff'],
    [1.88,.102,'#ee9978'], [11.86,.16,'#eac096'], [29.45,.20,'#efdbad'],
    [84,.245,'#8cdfe4'], [164.8,.29,'#84a9ff']
  ];
  function orbitalTrails() {
    const traveling = referenceFrame.value === 'travel';
    const years = time * .30;
    const label = traveling ? 'Sun’s motion relative to local gas →' : 'Sun-centered orbital paths';
    ctx.save();
    ctx.font = '.061px system-ui';
    ctx.fillStyle = '#d4e9fb';
    ctx.textAlign = 'center';
    ctx.fillText(label,0,-.67);
    for (const [index,[period,radius,color]] of planets.entries()) {
      const phase = index * 2.4 + years * tau / period;
      const history = traveling ? Math.min(12,period*3) : period;
      ctx.beginPath();
      for (let step=0;step<=180;step++) {
        const ago = history*(1-step/180);
        const angle = phase-ago*tau/period;
        const x = radius*.42*Math.cos(angle) - (traveling ? ago*.08 : 0);
        const y = radius*Math.sin(angle);
        if (!step) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.lineWidth=.0045;
      ctx.globalAlpha=.64;
      ctx.strokeStyle=color;
      ctx.stroke();
      ctx.globalAlpha=1;
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.arc(radius*.42*Math.cos(phase),radius*Math.sin(phase),index<4?.009:.014,0,tau);
      ctx.fill();
    }
    ctx.restore();
  }

  function plasma(distance) {
    ctx.scale(.94,.94);
    for (let i=0;i<30;i++) {
      const angle = i*tau/58;
      ctx.beginPath();
      for (let j=0;j<=40;j++) {
        const r=j/40;
        const a=angle+.15*r*Math.sin(3*r+angle-time*.3);
        const x=r*Math.cos(a)*(1.03-.32*Math.cos(a));
        const y=r*Math.sin(a)*.60;
        if (!j) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.strokeStyle='rgba(95,178,219,.15)';
      ctx.lineWidth=.003;
      ctx.stroke();
    }
    for (const [radius,color] of [[.75,'#7cb3d64d'],[1,'#9ee9f5aa']]) {
      ctx.beginPath();
      for (let i=0;i<=160;i++) {
        const a=i*tau/160;
        const x=radius*Math.cos(a)*(1.03-.32*Math.cos(a));
        const y=radius*Math.sin(a)*.60;
        if (!i) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.fillStyle=radius===1?'rgba(83,180,226,.11)':'rgba(41,111,196,.15)';
      ctx.fill();
      ctx.strokeStyle=color;
      ctx.lineWidth=radius===1?.018:.008;
      ctx.stroke();
    }
    orbitalTrails();
    glow(0,0,.13,[[0,'#fff'],[.07,'#fff0bd'],[.2,'#ffbe6288'],[1,'#ff881100']]);
    const x=.71*distance/120;
    ctx.setLineDash([.018,.024]);
    ctx.strokeStyle='#fbd99a';
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(x,0); ctx.stroke();
    ctx.setLineDash([]);
    glow(x,0,.055,[[0,'#fff'],[.24,'#fff1ac'],[1,'#ffb94a00']]);
  }

  function render() {
    const w=view.width,h=view.height;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    if (blackHole) lensedSky();
    ctx.translate(w*(blackHole?.5:.55),h*.5);
    const scale=Math.min(w*.40,h*.48);
    ctx.scale(scale,scale);
    if (blackHole) disk(+slider.value); else plasma(+slider.value);
    ctx.restore();
  }
  function update() {
    const d=+slider.value;
    output.value=blackHole ? d+'°' : d+' AU · '+(d<90?'Solar wind':d<120?'Heliosheath':'Interstellar plasma');
    slider.setAttribute('aria-valuetext',output.value);
    motion.textContent=running?'Pause motion':'Resume motion';
    render();
  }
  function visit() {
    const target = targets[destination.value];
    const name = destination.selectedOptions[0].text;
    document.querySelector('#target-name').textContent = name;
    document.querySelector('#target-scale').textContent = target.scale;
    document.querySelector('#target-note').textContent = target.note;
    document.querySelector('#target-source').href = target.source;
    canvas.setAttribute('aria-label', name + ' scientific illustration');
    slider.value = target.angle;
    update();
  }
  destination?.addEventListener('change', visit);
  if (destination) visit();
  referenceFrame?.addEventListener('change',render);
  slider.addEventListener('input',update);
  motion.addEventListener('click',() => {running=!running; update();});
  new ResizeObserver(render).observe(canvas.parentElement);
  const raf=SimKit.raf(canvas);
  function frame(now) {
    if (running && now-last>=50) {
      time+=Math.min(now-last,100)/1000;
      render();
      last=now;
    }
    raf(frame);
  }
  update();
  raf(frame);
})();
