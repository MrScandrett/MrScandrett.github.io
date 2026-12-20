// Simulated rooms. Delay times are milliseconds; decay is the approximate
// time for the diffuse field to fall 60 dB. No external impulse downloads.
export const rooms = {
  dry: {label:'Dry practice', description:'No room reflections. Listen for clean attacks and releases.'},
  studio: {label:'Recording studio', taps:[5,11,17], decay:.42, tone:.56, level:.28, description:'Short reflections keep fast passages clear.'},
  club: {label:'Jazz club', taps:[9,17,26], decay:.95, tone:.38, level:.42, description:'Close walls and a warm, short tail bring the trio together.'},
  hall: {label:'Concert hall', taps:[19,32,48], decay:2.1, tone:.49, level:.55, description:'Wider reflections let the harmony ring between phrases.'},
  cathedral: {label:'Cathedral', taps:[32,57,81], decay:4.1, tone:.33, level:.66, description:'Long, overlapping tails suit slow melodies and sustained chords.'}
};
const fraction = n => Math.max(0,Math.min(1,Number(n)/100 || 0));
export function roomFor(key) {
  return Object.hasOwn(rooms,key) ? rooms[key] : rooms.club;
}
export function impulse(ctx, room) {
  const rate=ctx.sampleRate;
  const buffer=ctx.createBuffer(2,Math.ceil(rate*room.decay),rate);
  const decay=Math.exp(-Math.log(1000)/(rate*room.decay));
  for(let channel=0;channel<2;channel++) {
    const data=buffer.getChannelData(channel);
    // Independent, repeatable tails. The later reflections lose more treble.
    let seed=731+channel*809, envelope=1, filtered=0, energy=0;
    const start=Math.floor(room.taps[1]*rate/1000);
    for(let i=start;i<data.length;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      filtered+=(seed/2147483648-1-filtered)*room.tone*(.45+.55*envelope);
      const sample=filtered*envelope*Math.min(1,(i-start)/(.012*rate));
      data[i]=sample;
      energy+=sample*sample;
      envelope*=decay;
    }
    const scale=.72/Math.sqrt(energy);
    for(let i=start;i<data.length;i++) data[i]*=scale;
    room.taps.forEach((ms,i)=>{
      const offset=channel ? [1.7,-2.3,3.1][i] : 0;
      data[Math.round((ms+offset)*rate/1000)]+=[.52,-.34,.23][i];
    });
  }
  return buffer;
}

export function createVenue(ctx,bus,master,lightweight=false) {
  const pans=[], send=ctx.createGain(), stage=ctx.createGain();
  stage.connect(master);
  const vocalSend=ctx.createGain();
  if(bus.singer){
    bus.singer.connect(stage);
    bus.singer.connect(vocalSend);
    vocalSend.connect(send);
  }
  send.channelCount=1; send.channelCountMode='explicit';
  // The click bypasses both the stage and the room.
  bus.click.connect(master);
  for(const [name,position,amount] of [['piano',-.62,.85],['bass',.08,.22],['drums',.48,.68],['melody',0,.58]]) {
    const source=bus[name];
    if (position && ctx.createStereoPanner) {
      const pan=ctx.createStereoPanner();
      source.connect(pan); pan.connect(stage);
      pans.push([pan.pan,position]);
    } else source.connect(stage);
    const gain=ctx.createGain();
    gain.gain.value=amount; source.connect(gain); gain.connect(send);
  }
  let active, current, initial=true;
  function build(room) {
    const nodes=[], output=ctx.createGain(), input=ctx.createGain();
    output.gain.value=0;
    send.connect(input); output.connect(stage);
    if (lightweight && ctx.createDelay) {
      // Three short taps avoid running a long convolution on older tablets.
      room.taps.forEach((ms,i)=>{
        const delay=ctx.createDelay(.15), gain=ctx.createGain();
        delay.delayTime.value=ms/1000; gain.gain.value=[.56,.35,.22][i];
        input.connect(delay); delay.connect(gain); gain.connect(output);
        nodes.push(delay,gain);
      });
    } else {
      const verb=ctx.createConvolver();
      verb.normalize=false; verb.buffer=impulse(ctx,room);
      input.connect(verb); verb.connect(output); nodes.push(verb);
    }
    return {output, retire(){
      output.gain.setTargetAtTime(0,ctx.currentTime,.024);
      setTimeout(()=>{
        send.disconnect(input);
        for(const n of [input,...nodes,output]) n.disconnect();
      },180);
    }};
  }
  return function update(opts) {
    const width=fraction(opts.stageWidth), room=roomFor(opts.venue);
    const next=room.level && fraction(opts.roomMix) ? room : null;
    // Approximate power compensation for the diffuse return. Keep the
    // dry click at its own level when switching rooms.
    const wet=next ? room.level*fraction(opts.roomMix) : 0;
    const trim=1/Math.sqrt(1+(.65*wet)**2);
    const vocal=fraction(opts.singerRoom ?? 25);
    if(initial) {
      stage.gain.value=trim;
      vocalSend.gain.value=vocal;
    } else {
      stage.gain.setTargetAtTime(trim,ctx.currentTime,.024);
      vocalSend.gain.setTargetAtTime(vocal,ctx.currentTime,.024);
    }
    for(const [param,position] of pans) {
      if(initial) param.value=position*width;
      else param.setTargetAtTime(position*width,ctx.currentTime,.025);
    }
    if(next!==current) {
      active?.retire();
      active=next && build(next);
      current=next;
    }
    if(active) {
      const gain=active.output.gain;
      const level=wet;
      if(initial) gain.value=level;
      else gain.setTargetAtTime(level,ctx.currentTime,.024);
    }
    initial=false;
  };
}

// One pair of presence filters per transport session. A restart gets fresh
// automation, and the bass, click and lead never pass through these filters.
export function vocalSpace(ctx,lanes,bus) {
  const bands=[];
  for(const [name,hz,cut] of [['piano',1850,4.5],['drums',3200,3]]) {
    if(!ctx.createBiquadFilter) break;
    const filter=ctx.createBiquadFilter();
    filter.type='peaking';
    filter.frequency.value=hz;
    filter.Q.value=.78;
    filter.gain.value=0;
    lanes[name].disconnect(bus[name]);
    lanes[name].connect(filter);
    filter.connect(bus[name]);
    bands.push([filter,cut]);
  }
  let until=0;
  return {
    sing(start,end,amount) {
      if(end<=start) return;
      const at=Math.max(ctx.currentTime,start-.025);
      until=Math.max(until,end);
      for(const [filter,cut] of bands) {
        const gain=filter.gain;
        // Replace the release for connected syllables instead of pumping
        // the accompaniment back up between notes.
        gain.cancelScheduledValues(at);
        gain.setTargetAtTime(-cut*fraction(amount),at,.011);
        gain.setTargetAtTime(0,until+.025,.085);
      }
    },
    dispose() {
      for(const [filter] of bands) filter.disconnect();
    }
  };
}
