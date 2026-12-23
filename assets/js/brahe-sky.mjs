import {THREE as T} from '../vendor/three-bundle.min.js';
import {createScene} from './sim-kit-three.mjs';

// Soft stellar cores and a tapering dust plume, generated once for both skies.
function texture(tail=false){
  const size=128, data=new Uint8Array(size*size*4);
  for(let i=0;i<size*size;i++){
    const x=(i%size+.5)/size,y=(Math.floor(i/size)+.5)/size-.5;
    const r=2*Math.hypot(x-.5,y);
    const alpha=tail ? (1-x)**2*Math.exp(-((y-.14*x*x)**2)/(.0009+.024*x*x))
      : Math.max(0,Math.exp(-r*r*240)+.52*Math.exp(-r*5)-.004);
    data.set([255,255,255,Math.min(255,255*alpha)],i*4);
  }
  const map=new T.DataTexture(data,size,size);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}
const glow=texture(), plume=texture(true);
function setup(panel){
  const get=q=>panel.querySelector(q);
  const nova=panel.id==='sky-nova';
  const canvas=get('canvas'), range=get('[type=range]');
  const {renderer,camera,scene,syncSize}=createScene(canvas,{THREE:T,alpha:true,fov:48});
  camera.position.z=10;
  const sky=new T.Group();
  scene.add(sky);
  function sprite(parent,x,y,size,color,map=glow){
    const s=new T.Sprite(new T.SpriteMaterial({map,color,blending:T.AdditiveBlending,depthWrite:false}));
    s.position.set(x,y,0);
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  }
  // Keep the reference stars identical across dates and observing sites.
  let seed=1572;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const points=[];
  for(let i=0;i<2400;i++)points.push(random()*46-23,random()*18-9,-random()*8-1);
  scene.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)),
    new T.PointsMaterial({color:0xa9c6ec,size:.043,transparent:true,opacity:.62})));
  const draw=()=>renderer.render(scene,camera);
  const report=(label,text)=>{
    get('output').value=label;
    range.setAttribute('aria-valuetext',label);
    get('.sky-reading').textContent=text;
    draw();
  };
  if(nova){
    // Tangent-plane projection centered on Cassiopeia, east to the left.
    const rad=Math.PI/180, center=61*rad;
    function location(ra,dec){
      const a=(1.1-ra)*15*rad, d=dec*rad;
      const z=Math.sin(center)*Math.sin(d)+Math.cos(center)*Math.cos(d)*Math.cos(a);
      return new T.Vector3(Math.cos(d)*Math.sin(a),
        Math.cos(center)*Math.sin(d)-Math.sin(center)*Math.cos(d)*Math.cos(a),0)
        .multiplyScalar(29/z);
    }
    // Approximate J2000 positions, visual magnitudes and tints of the five guide stars.
    const guides=[[.153,59.15,2.27,0xfff4df],[.675,56.54,2.24,0xffcf90],
      [.945,60.72,2.47,0xbfdcff],[1.43,60.24,2.68,0xe3eeff],[1.907,63.67,3.35,0xaacfff]];
    const stars=guides.map(([ra,dec])=>location(ra,dec));
    const trace=new T.Line(new T.BufferGeometry().setFromPoints(stars),
      new T.LineBasicMaterial({color:0x80badf,transparent:true,opacity:.35}));
    sky.add(trace);

    // A diffuse band of unresolved stars behind the brighter guide stars.
    const dust=[], colors=[];
    for(let i=0;i<11500;i++){
      const x=random()*32-16;
      const y=.25*x+2.5*(random()+random()+random()-1.5)+.34*Math.sin(x*1.4);
      dust.push(x,y,-1);
      const b=.08+random()**5*.74;
      colors.push(b*.71,b*.83,b);
    }
    const field=new T.BufferGeometry();
    field.setAttribute('position',new T.Float32BufferAttribute(dust,3));
    field.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    scene.add(new T.Points(field,new T.PointsMaterial({size:.036,vertexColors:true,
      transparent:true,opacity:.38,depthWrite:false,blending:T.AdditiveBlending})));

    function star({x,y},color){
      const core=sprite(sky,x,y,1,0xffffff);
      const aura=sprite(sky,x,y,1,color);
      const haze=sprite(sky,x,y,1,color);
      return (mag,shimmer=1)=>{
        // Compress the magnitude range for a display. The star remains unresolved.
        const power=10**((2.5-mag)*.105);
        const visible=1-T.MathUtils.smoothstep(mag,4.5,6.4);
        core.scale.setScalar(.52*Math.sqrt(power));
        core.material.opacity=visible*shimmer;
        aura.scale.setScalar(1.28*power**.78);
        aura.material.opacity=visible*Math.min(1,.66*power)*shimmer;
        haze.scale.setScalar(2.6*power);
        haze.material.opacity=visible*Math.min(.4,.086*power)*shimmer;
      };
    }
    const lights=stars.map((p,i)=>star(p,guides[i][3]));
    const novaLight=star(location(.423,64.14),0xfff4df);
    const toggle=get('[type=checkbox]'),play=get('[data-play]');
    // Days from 15 October 1572. The early rise is illustrative; later anchors
    // approximate Brahe's comparisons with planets and stars of known brightness.
    const curve=[[0,8],[14,7],[19,2],[24,-2.8],[27,-3.8],[31,-4],
      [61,-2.4],[92,-.5],[135,1],[196,2],[273,3],[350,4],[440,5],[516,6.4]];
    const dateFormat=new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric',day:'numeric',timeZone:'UTC'});
    let day=+range.value, elapsed=0, playing=false, previous=-1;
    function update(){
      const i=curve.findIndex(([t])=>t>day);
      const [a,start]=curve[i<0?curve.length-2:i-1], [b,end]=curve[i<0?curve.length-1:i];
      const mag=start+(end-start)*(day-a)/(b-a);
      trace.visible=toggle.checked;
      lights.forEach((light,j)=>light(guides[j][2],.96+.04*Math.sin(elapsed*8+j*3)));
      novaLight(mag,.98+.02*Math.sin(elapsed*6));
      const current=Math.round(day);
      if(current===previous){draw();return}
      previous=current;
      range.value=current;
      const text=day<14?'Before the outburst. Look above the right half of the W.':
        day<27?'A new point of light emerges. Brahe spotted it on November 11.':
        day<47?'Near peak brightness it rivaled Venus and could be seen in daylight.':
        day<78?'By December its brightness resembled Jupiter’s.':
        day<180?'Watch the glow shrink. Its position stays fixed against the W.':
        day<300?'Compare it with Cassiopeia’s five main stars. Which are brighter now?':
        day<500?'The fading star becomes difficult to see without a dark sky.':
        'By March 1574 the star had faded from naked-eye view.';
      get('.nova-mag').textContent=day<15||day>=500?'Below visibility': 'Magnitude ≈ '+mag.toFixed(1);
      report(dateFormat.format(Date.UTC(1572,9,15+current)),text);
    }
    const loop=window.SimKit.loop(dt=>{
      elapsed+=dt;
      // Spend more time on the short rise and the first weeks after discovery.
      day=Math.min(516,day+dt*(day<45?8:day<100?17:38));
      update();
      if(day>=516)stop();
    },{el:canvas,maxDt:.08});
    function stop(){
      playing=false;
      loop.pause();
      play.textContent=day>=516?'Replay':day===0?'Play timeline':'Resume';
    }
    function seek(value){
      day=value;
      stop();
      update();
    }
    play.onclick=()=>{
      if(playing)return stop();
      if(day>=516)day=0;
      playing=true;
      play.textContent='Pause';
      loop.resume();
    };
    get('[data-before]').onclick=()=>seek(0);
    get('[data-peak]').onclick=()=>seek(31);
    range.oninput=()=>seek(+range.value);
    toggle.onchange=update;
    seek(day);
  }else{
    for(let i=0;i<34;i++)sprite(sky,random()*12-6,random()*7-3.5,.24+random()*.48,0xcbe3ff);
    const comets=['Ven','Prague'].map((name,i)=>{
      const group=new T.Group();
      const color=i?0xffbd62:0x67eaff;
      sky.add(group);
      const tail=sprite(group,0,0,1,color,plume);
      tail.center.set(0,.5);
      tail.scale.set(3.65,1.5,1);
      tail.material.rotation=.85;
      tail.material.opacity=.78;
      sprite(group,0,0,1.4,color);
      sprite(group,0,0,.48,0xffffff);
      return {name,group};
    });
    let city='Both';
    function update(){
      const distance=+range.value;
      const angle=2*Math.atan(315/(384400*distance));
      const minutes=T.MathUtils.radToDeg(angle)*60;
      comets.forEach(({name,group},i)=>{
        group.visible=city==='Both'||city===name;
        group.position.set(0,-1.0+(i?1:-1)*minutes*.38,0);
      });
      for(const b of panel.querySelectorAll('button')){
        b.setAttribute('aria-pressed',String(b.dataset.city===city||+b.dataset.distance===distance));
      }
      report(distance+' × Moon distance','Ven (blue) · Prague (gold)   /   Shift between sites ≈ '+minutes.toFixed(2)+' arcminutes (1′ = 1/60°).');
    }
    for(const b of panel.querySelectorAll('button'))b.onclick=()=>{
      if(b.dataset.city)city=b.dataset.city;
      else range.value=b.dataset.distance;
      update();
    };
    range.oninput=update;
    update();
  }
  function resize(){
    syncSize();
    sky.scale.setScalar(Math.min(1,camera.aspect*1.05));
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
}
for(const panel of document.querySelectorAll('.brahe-sky')){
  try{setup(panel)}catch(error){
    console.error(error);
    panel.textContent='The interactive sky needs WebGL 2. The observations are described below.';
  }
}
