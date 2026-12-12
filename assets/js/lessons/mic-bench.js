(() => {
  const root = document.querySelector('#mic-bench');
  const nav = root.querySelector('nav'), panel = root.querySelector('.bench-controls');
  const svg = root.querySelector('svg'), out = root.querySelector('output');
  const mint = '#80ebd6', gold = '#ffbf70', steel = '#55758d';
  const text = (x,y,t,c='#eaf5ff') => `<text x="${x}" y="${y}" text-anchor="middle" fill="${c}">${t}</text>`;
  const path = (d,c=mint,w=2) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
  const box = (x,y,w,h,c=steel) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${c}"/>`;
  const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const curve = (n,fn,c) => path('M'+repeat(n,i=>fn(i).join(',')+' '),c);
  function show(title, drawing, reading) {
    svg.setAttribute('aria-label',title+' — '+reading);
    svg.innerHTML = text(180,23,title,mint)+drawing;
    out.textContent = reading;
  }
  function buttons(parent,items,choose) {
    const list = items.map((item,i)=>{
      const b = document.createElement('button');
      b.type='button';
      b.textContent=item;
      b.onclick=()=>{list.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));choose(i)};
      parent.append(b);
      return b;
    });
    list[0].click();
  }
  function choices(items,fn) {
    const row=document.createElement('div');
    panel.append(row);
    const detail=document.createElement('p');
    panel.append(detail);
    buttons(row,items.map(a=>a[0]),i=>{
      stop();
      detail.textContent=items[i][1];
      fn(i,items[i]);
    });
  }
  function sliders(fields,fn) {
    const values=fields.map(f=>f[3]);
    fields.forEach(([name,min,max,start,unit],i)=>{
      const label=document.createElement('label');
      const input=document.createElement('input');
      Object.assign(input,{type:'range',min,max,value:start});
      label.append('',input);
      panel.append(label);
      function update(){label.firstChild.data=name+' · '+values[i]+unit}
      update();
      input.oninput=()=>{values[i]=+input.value;update();fn(...values)};
    });
    fn(...values);
  }
  const types=[
    ['Carbon','A diaphragm squeezes carbon grains. Their resistance changes the current from a battery. Early telephones traded fidelity for a strong signal.','Carbon grains','Resistance changes'],
    ['Condenser','A moving conductive diaphragm and fixed backplate form a capacitor. Changing the gap changes capacitance. An electret holds a permanent charge, but its electronics still need power.','Backplate','Capacitance changes'],
    ['Moving coil','A coil attached to the diaphragm moves in a magnetic gap, inducing voltage. Try one close to a loud guitar cabinet.','Magnet gap','Coil moves through field'],
    ['Ribbon','A thin conductive strip moves between magnetic poles. Sound reaches both faces in an open ribbon design. Side arrivals push equally, creating a null.','Magnetic poles','Ribbon is the conductor'],
    ['MEMS','Microfabrication puts the sensor on a chip. This capacitive example uses a tiny membrane and perforated plate. Phones often combine several chips in an array.','Silicon chip','Tiny capacitor + electronics']
  ];
  function anatomy(i) {
    const ribbon=i===3;
    const fixed=[
      repeat(6,j=>repeat(9,k=>box(153+j*10+(k%2)*3,65+k*10,7,7,gold)))+box(216,54,8,112),
      box(170,54,9,112,gold),
      box(173,54,76,19)+box(173,147,76,19)+box(170,93,79,34),
      box(101,39,91,17)+box(101,164,91,17),
      repeat(9,k=>box(168,55+k*13,9,8,gold))+box(203,65,45,90)
    ][i];
    const moving=ribbon?path('M145 56'+repeat(9,()=> ' l5 6 -5 6'),gold,3):
      box(140,54,5,112,mint)+(i===2?path('M145 82 H222 M145 138 H222',gold,6):'');
    show(types[i][0]+' · schematic, slowed down',
      repeat(3,j=>path('M'+(39+j*20)+' 80 q20 30 0 60',mint))+text(58,161,'Sound →')+
      fixed+'<g class="moving">'+moving+'</g>'+text(120,201,ribbon?'Ribbon':'Diaphragm',mint)+text(256,201,types[i][2],gold),
      types[i][3]);
  }
  function history(){
    choices([
      ['1870s','Telephone designers used carbon transmitters to turn speech into changing current.',0],
      ['1916','At Bell’s research operation, E. C. Wente developed a condenser microphone for accurate sound measurements.',1],
      ['1931','Western Electric marketed the 618 moving-coil mic. Strong magnets and amplification made the design practical.',2],
      ['1930s','RCA ribbon microphones became fixtures in broadcasting. Two speakers could share opposite sides of one figure-eight.',3],
      ['1962','James West and Gerhard Sessler published their foil electret design. Stored charge helped shrink affordable microphones.',1],
      ['2000s','Mass-produced MEMS microphones brought multiple tiny sensors into mobile devices.',4]
    ],(_,item)=>anatomy(item[2]));
  }
  function power(){
    choices([
      ['Studio condenser','For a P48-rated mic, mute the channel, connect a balanced XLR cable, then enable 48 V. Both signal pins receive equal DC through matched resistors relative to pin 1. The preamp reads their audio difference.'],
      ['Passive ribbon','Leave phantom off. A passive ribbon generates its own signal. Faulty or unbalanced wiring can expose the ribbon to damaging current. Check the model before connecting.'],
      ['Headset','A bodypack can supply low-voltage bias to an electret capsule. Match the connector AND pinout to the transmitter. A miniature plug alone does not guarantee compatibility.'],
      ['USB','An internal preamp and analog-to-digital converter send samples to the computer. Select the USB mic as the recording input. USB supplies power.']
    ],i=>{
      panel.querySelector('.pin-test')?.remove();
      const chain=i===2?['Headset','Bodypack','RF receiver']:['Capsule','Preamp + ADC','Computer'];
      show(i<2?'Balanced XLR · pin functions':'Signal path',
        i<2?repeat(3,j=>text(66,68+j*49,['1 · Shield','2 · Audio +','3 · Audio −'][j])+path('M112 '+(64+j*49)+'h120',j?mint:steel)+text(287,68+j*49,j?(i?'Audio only':'Audio + DC'):'Reference',gold)):
        repeat(3,j=>box(107,37+j*60,146,35,'#234453')+text(180,59+j*60,chain[j])+(j<2?text(180,88+j*60,'↓',gold):'')),
        ['P48 on · equal DC on 2 and 3','P48 off · balanced mic input','Pack battery → capsule bias','USB bus power · digital audio'][i]);
      if(i>1)return;
      const test=document.createElement('section');
      test.className='pin-test';
      test.innerHTML='<strong>Which pin carries audio with inverted polarity?</strong><div></div><p aria-live="polite"></p>';
      panel.append(test);
      for(let pin=1;pin<=3;pin++){
        const b=document.createElement('button');
        b.type='button';
        b.textContent='Pin '+pin;
        b.onclick=()=>{
          test.querySelector('p').textContent=[
            'Pin 1 connects the shield. Look for the minus sign.',
            'Pin 2 is positive. Find its partner.',
            'Correct for this symmetrical output. Subtracting pin 3 from pin 2 reinforces the audio and rejects noise common to both.'
          ][pin-1];
        };
        test.querySelector('div').append(b);
      }
    });
  }
  function specs(){
    sliders([['Sound level',40,140,94,' dB SPL'],['Sensitivity',1,40,20,' mV/Pa'],['Input impedance',200,5000,2000,' Ω']],(level,sens,load)=>{
      const mv=sens*10**((level-94)/20);
      show('Example mic · 1 kHz sine wave',
        text(180,56,'Self-noise 14 dBA  /  Max 130 dB SPL')+
        box(40,80,280,10)+box(40,80,level*2,10,level>130?gold:mint)+box(299,73,2,24,gold)+
        text(40,109,'0')+text(300,109,'130')+text(180,145,'Open circuit → 200 Ω source → load')+
        text(180,175,mv.toFixed(2)+' mV → '+(mv*load/(load+200)).toFixed(2)+' mV',gold),
        level>130?'Above rated maximum · linear estimate unreliable':(130-level)+' dB to rated maximum');
    });
  }
  function measure(){
    sliders([['Room peak at 125 Hz',0,12,7,' dB'],['Mic error at 125 Hz',-5,5,3,' dB'],['Apply calibration',0,1,0,' (0 off, 1 on)']],(peak,error,cal)=>{
      const response=i=>peak*Math.exp(-(((i-100)/22)**2));
      const line=(fn,c)=>curve(281,i=>[46+i,144-6*fn(i)],c);
      show('Simulated sweep · relative level (dB)',
        repeat(4,i=>text(24,52+i*36,15-i*6)+path('M46 '+(48+i*36)+'h280',steel,1))+
        text(25,148,'0')+path('M46 144h280',steel,1)+
        line(response,gold)+line(i=>response(i)+(1-cal)*error*Math.exp(-(((i-100)/56)**2)),mint)+
        path('M146 40V166',steel,1)+
        [31,125,500,1500].map(hz=>text(146+50*Math.log2(hz/125),184,hz)).join('')+text(180,205,'Frequency (Hz) · log scale'),
        '125 Hz · room +'+peak+' dB · reading '+(peak+error*(1-cal))+' dB');
    });
  }
  function array(){
    sliders([['Steer toward',-80,80,20,'°'],['Tone',250,6000,2000,' Hz'],['Mic spacing',2,20,6,' cm']],(angle,hz,cm)=>{
      const delay=a=>cm/100*Math.sin(a*Math.PI/180)/343;
      function gain(a){
        const phase=2*Math.PI*hz*(delay(a)-delay(angle));
        let x=0,y=0;
        for(let n=0;n<6;n++){x+=Math.cos(n*phase);y+=Math.sin(n*phase)}
        return Math.hypot(x,y)/6;
      }
      show('Six omnis · relative pickup by angle',
        path('M36 51V151H324 M180 51V151',steel,1)+text(21,54,'1')+text(21,154,'0')+
        curve(181,i=>[36+i*1.6,151-100*gain(i-90)],mint)+
        repeat(3,i=>text(36+i*144,170,['−90°','0°','90°'][i]))+
        repeat(6,i=>box(175+(i-2.5)*cm*2.6,190,5,10,gold)),
        'Adjacent arrival offset '+(delay(angle)*1e6).toFixed(1)+' µs');
    });
  }
  let ctx,source;
  function stop(){
    if(source){source.stop();source=null}
    const b=panel.querySelector('.listen');
    if(b)b.textContent='Play 2 seconds';
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  function wind(){
    let samples;
    choices([
      ['Bare','Listen for a short puff at the start and sustained low rumble behind the voiced tone.',1,1],
      ['Pop filter','Place the mesh between mouth and mic. It disperses the sudden air jet from a P or B. Listen for the smaller initial thump.',.12,.95],
      ['Foam','A fitted foam screen helps with light air movement. Compare the steady rumble with the bare capsule.',.38,.48],
      ['Furry basket','A basket leaves still air around the capsule. The fur slows gusts outside it. Strong protection can also reduce treble.',.2,.09]
    ],(_,item)=>{
      let seed=13,noise=0;
      samples=Float32Array.from({length:88200},(_,i)=>{
        const t=i/44100;
        seed=seed*16807%2147483647;
        noise=.985*noise+.015*(seed/1073741824-1);
        const puff=Math.exp(-(((t-.28)/.065)**2));
        const voice=.075*Math.sin(880*Math.PI*t)+.045*Math.sin(440*Math.PI*t);
        return Math.tanh(voice+noise*(2*item[3]+6*item[2]*puff))*Math.min(1,t*40,(2-t)*40);
      });
      show('Synthetic voice + air noise · fixed gain',
        repeat(294,i=>{
          let peak=0;
          for(let j=0;j<300;j++)peak=Math.max(peak,Math.abs(samples[i*300+j]));
          return box(33+i,110-peak*80,1,160*peak,i<60?gold:mint);
        })+text(73,200,'Puff',gold)+text(230,200,'Steady wind',mint),
        item[0]+' · illustrative audio');
    });
    const b=document.createElement('button');
    b.className='listen';
    panel.append(b);
    stop();
    b.onclick=async()=>{
      if(source)return stop();
      try{
        ctx ||= new AudioContext();
        const buffer=ctx.createBuffer(1,samples.length,44100);
        buffer.copyToChannel(samples,0);
        const s=source=ctx.createBufferSource();
        s.buffer=buffer;
        s.connect(ctx.destination);
        s.onended=()=>{if(source===s){source=null;b.textContent='Play 2 seconds'}};
        s.start();
        b.textContent='Stop';
        await ctx.resume();
      }catch{stop();b.textContent='Audio unavailable · retry'}
    };
  }
  const labs=[
    ['History','What problem did each invention solve?','Step through the dates and watch which part moves.',history],
    ['Capsules','What converts motion into voltage?','Compare the moving parts. Pickup direction also depends on acoustic ports and housing. A moving-coil mic can be omni or cardioid.',()=>choices(types,anatomy)],
    ['Power & cables','Where does the power come from?','Trace each signal to its input. Mute before changing connections or switching phantom power.',power],
    ['Specifications','Will the mic overload?','94 dB SPL is about 1 Pa. Sensitivity gives the output at that pressure. Double the sensitivity and watch the voltage. A low input impedance loads the mic. Self-noise is equivalent A-weighted hiss. Maximum SPL is specified at a distortion limit.',specs],
    ['Measurement','Is that bass peak in the room?','Use an omnidirectional measurement mic at ear height. Load its matching calibration file and orientation, play a speaker sweep, then repeat nearby. Mint shows the reading. Gold shows the simulated room response. Calibration removes mic error. Does the room peak remain?',measure],
    ['Arrays','Can we aim without moving?','Delay and sum six signals to align a distant source. Zero degrees is straight ahead, perpendicular to the row. Try 6 kHz at 20 cm spacing. Extra peaks admit sound from unwanted directions. Shrink the spacing to 2 cm. This plot shows the front half only.',array],
    ['Windscreens','Can you hear the puff?','Start at low volume. Compare the same synthesized sound through four simplified models. Only the air noise changes. These are listening examples, not product tests.',wind]
  ];
  buttons(nav,labs.map(l=>l[0]),i=>{
    stop();
    const [,title,intro,build]=labs[i];
    panel.innerHTML='<h3>'+title+'</h3><p>'+intro+'</p>';
    build();
  });
})();
