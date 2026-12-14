(() => {
  const lab = document.querySelector('#tb-evidence');
  const get = selector => lab.querySelector(selector);
  const range = get('input');
  const line = (x,y,u,v,color,dash='none') =>
    `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}"/>`;
  const blue='#75deff', gold='#ffd381', white='#edf3ff';
  const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const label = (x,y,text,color=white) => `<text x="${x}" y="${y}" fill="${color}" text-anchor="middle">${text}</text>`;
  const stars = Array.from({length:90},(_,i)=>dot((i*137)%319,(i*i*31+17)%215,i%4===0?1:.55,'#7389a8')).join('');
  const geometry = get('[data-geometry]');
  const plate = get('[data-plate]');
  function measure(){
    const pc = +range.value/100;
    const shift = 2/pc; // Maximum six-month displacement, in arcseconds.
    const zoom = get('[type=checkbox]').checked;
    const span = zoom?4:240;
    const offset = shift*130/span;
    const y = 111-82*Math.log(pc/.01)/Math.log(130);
    const spread = 62*(y-12)/(170-y);
    geometry.innerHTML = stars+
      '<ellipse cx="160" cy="170" rx="62" ry="19" fill="none" stroke="#71869f"/>'+
      line(98,170,160+spread,12,blue)+line(222,170,160-spread,12,gold,'5 3')+
      dot(160,170,11,gold)+dot(98,170,6,blue)+dot(222,170,6,gold)+
      dot(160,y,12,'#ffffff28')+dot(160,y,4,white)+label(218,y+5,'Star')+
      label(76,205,'January',blue)+label(244,205,'July',gold)+label(160,146,'Sun',gold);
    plate.innerHTML = stars+label(160,26,zoom?'60× magnification':'Same patch of sky')+
      line(30,150,290,150,'#819bbb')+
      Array.from({length:9},(_,i)=>line(30+i*32.5,150,30+i*32.5,i%2?156:161,'#819bbb')).join('')+
      label(160,184,span+'″ across')+
      (zoom?'':line(127.5,55,192.5,55,white)+label(160,48,'60″'))+
      (offset>130?label(160,109,'Both positions lie outside this view'):
        line(160-offset,105,160+offset,105,white,'3 3')+
        dot(160+offset,105,10,'#75deff42')+dot(160+offset,105,4,blue)+
        dot(160-offset,105,10,'#ffd38142')+dot(160-offset,105,4,gold)+
        label(160+offset,83,'Jan',blue)+label(160-offset,136,'Jul',gold));
    get('output').textContent=pc.toFixed(2)+' pc';
    get('.sky-reading').textContent='Six-month shift ≈ '+shift.toFixed(2)+'″. '+(shift<60?
      'Smaller than Brahe’s 60″ precision. Earth could move without him seeing this shift.':
      'Large enough to rival or exceed Brahe’s 60″ precision.');
    range.setAttribute('aria-valuetext',pc.toFixed(2)+' parsecs');
  }
  lab.oninput=measure;
  lab.querySelectorAll('button').forEach(button=>button.onclick=()=>{
    range.value=button.dataset.pc;
    get('[type=checkbox]').checked=false;
    measure();
  });
  measure();

  const pair=document.querySelector('#tb-pair');
  const time=pair.querySelector('input'), play=pair.querySelector('button');
  const views=[...pair.querySelectorAll('svg')];
  views.forEach(svg=>{svg.innerHTML=stars+'<g></g>'});
  const orbit=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#627d9e" stroke-dasharray="3 4"/>`;
  function render(day){
    const angle=day*2*Math.PI/365.25;
    const mars=day*2*Math.PI/687+1;
    const ex=49*Math.cos(angle), ey=-49*Math.sin(angle);
    const dx=75*Math.cos(mars)-ex, dy=-75*Math.sin(mars)-ey;
    const bearing=(Math.atan2(-dy,dx)*180/Math.PI+360)%360;
    views.forEach((svg,i)=>{
      const x=160+(i?0:ex), y=133+(i?0:ey);
      const sx=x-ex, sy=y-ey;
      svg.lastElementChild.innerHTML=orbit(i?x:sx,i?y:sy,49)+orbit(sx,sy,75)+
        line(x,y,x+dx,y+dy,white,'5 3')+dot(sx,sy,18,'#ffc55a27')+
        dot(sx,sy,10,gold)+dot(x,y,7,blue)+dot(x+dx,y+dy,6,'#ff8668')+
        label(160,283,'Mars direction  '+bearing.toFixed(1)+'°');
    });
    pair.querySelector('output').textContent='Day '+Math.round(day);
  }
  let day=0, playing=false;
  const clock=window.SimKit.loop(dt=>{
    day=Math.min(780,day+dt*42);
    time.value=Math.round(day);
    render(day);
    if(day>=780)pause();
  },{el:pair,maxDt:.08});
  function pause(){
    playing=false;
    clock.pause();
    play.textContent=day>=780?'Replay':'Play orbits';
  }
  play.onclick=()=>{
    if(playing)return pause();
    if(day>=780)day=0;
    playing=true;
    play.textContent='Pause';
    clock.resume();
  };
  time.oninput=()=>{day=+time.value;pause();render(day)};
  pause();
  render(day);
})();
