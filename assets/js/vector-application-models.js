// Each model returns a diagram and a numerical reading from the same input.
(() => {
  const rad = degrees => degrees * Math.PI / 180;
  const fmt = n => Number(n.toFixed(2));
  const blue = '#76b9ff';
  const ring = (x,y,r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="currentColor" opacity=".65"/>`;
  const label = (x,y,s) => `<text x="${x}" y="${y}" fill="#d5e3f2" font-family="system-ui" font-size="10">${s}</text>`;
  function arrow(x,y,dx,dy,color='currentColor') {
    const length = Math.hypot(dx,dy);
    if (length < 0.1) return ring(x,y,2);
    return `<g transform="translate(${x} ${y}) rotate(${Math.atan2(dy,dx)*180/Math.PI})" fill="${color}"><path d="M0 0 H${length}" stroke="${color}" stroke-width="2"/><path d="M${length} 0 l-5 -3 v6 z"/></g>`;
  }
  const models = {
    light: ['Light angle','°',0,180,45, a => {
      const intensity = Math.max(0,Math.cos(rad(a)));
      return [`<rect x="35" y="65" width="170" height="12" rx="4" fill="rgb(${45+180*intensity},${50+165*intensity},${60+125*intensity})"/>`+
        arrow(120,65,0,-48,blue)+arrow(120,65,45*Math.sin(rad(a)),-45*Math.cos(rad(a)),'#ffcf76'),`Diffuse light = ${fmt(100*intensity)}%`];
    }],
    attention: ['Query direction','°',0,90,35,a => {
      const k0=Math.exp(Math.cos(rad(a))/Math.SQRT2), k1=Math.exp(Math.sin(rad(a))/Math.SQRT2);
      const w=k1/(k0+k1);
      return [label(12,28,'Key A')+label(12,65,'Key B')+
        [1-w,w].map((v,i)=>`<rect x="51" y="${17+i*37}" width="${160*v}" height="15" rx="4" fill="currentColor"/>`+label(175,29+i*37,fmt(v*100)+'%')).join(''),
        `Mix = ${fmt(1-w)} × 0 + ${fmt(w)} × 1 = ${fmt(w)}`];
    }],
    burn: ['Target heading','°',0,180,55,a=>{
      const dx=59*Math.cos(rad(a)), dy=-59*Math.sin(rad(a));
      return [arrow(100,80,59,0,blue)+arrow(100,80,dx,dy,'#dee8ef')+arrow(159,80,dx-59,dy)+label(10,14,'Blue · current     White · target     Green · burn'),
        `Required |Δv| = ${fmt(10*Math.sin(rad(a)/2))} km/s`];
    }],
    field: ['Current density',' A/m²',-10,10,5,j=>{
      let diagram=ring(120,50,36)+label(116,54,j>0?'⊙':j<0?'⊗':'0');
      for(let i=0;i<8;i++){
        const t=i*Math.PI/4;
        diagram+=arrow(120+30*Math.cos(t),50-30*Math.sin(t),-1.6*j*Math.sin(t),-1.6*j*Math.cos(t));
      }
      return [diagram,`Axial curl = μ₀J ≈ ${fmt(1.256637*j)} µT/m`];
    }],
    state: ['State angle','°',0,180,40,a=>{
      const c=Math.cos(rad(a)), x=120+53*c, y=76-53*Math.sin(rad(a));
      return [arrow(50,76,140,0,blue)+arrow(120,76,x-120,y-76)+`<path d="M${x} ${y} V76" stroke="white" stroke-dasharray="3 3"/>`+label(191,80,'|0⟩'),
        `Amplitude ${fmt(c)} · P(0) = ${fmt(c*c*100)}%`];
    }],
    gps: ['Signal travel time',' ms',65,90,75,t=>{
      const km=299.792458*t, r=km/700;
      return [ring(120,49,r)+arrow(120,49,r,0)+label(95,70,'satellite'),`Range = cΔt ≈ ${Math.round(km).toLocaleString()} km`];
    }],
    sound: ['Second harmonic gain','%',0,100,45,g=>{
      const points=Array.from({length:221},(_,i)=>{
        const t=i*4*Math.PI/220;
        return (10+i)+','+(49-21*(Math.cos(t)+g/100*Math.cos(2*t)));
      });
      return [`<polyline points="${points.join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/>`,`f(t) = cos(ωt) + ${fmt(g/100)} cos(2ωt)`];
    }],
    wind: ['Eastward pressure gradient',' Pa/m',-5,5,3,g=>{
      let diagram=label(12,15,'West')+label(204,15,'East');
      for(const x of [35,90,145,200]) for(const y of [33,54,75]) diagram+=arrow(x,y,-5*g,0);
      return [diagram,`Eastward acceleration = ${-g} m/s²`];
    }]
  };
  for(const host of document.querySelectorAll('.vector-model')){
    const id=host.dataset.model;
    const [name,unit,min,max,start,calculate]=models[id];
    host.innerHTML=`<svg viewBox="0 0 240 100" role="img" aria-label="${host.parentNode.querySelector('.v-unlock-title').textContent}"></svg><label><span></span><input type="range" min="${min}" max="${max}" value="${start}" aria-label="${name}"></label><output></output>`;
    const slider=host.querySelector('input');
    function render(){
      const [graphic,result]=calculate(slider.valueAsNumber);
      host.querySelector('svg').innerHTML=`<defs><pattern id="grid-${id}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="#32415a"/></pattern></defs><rect width="240" height="100" fill="url(#grid-${id})"/>`+graphic;
      host.querySelector('span').textContent=name+' · '+slider.value+unit;
      slider.setAttribute('aria-valuetext',slider.value+unit);
      host.querySelector('output').value=result;
    }
    slider.addEventListener('input',render);
    render();
  }
})();
