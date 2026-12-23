(() => {
  const get = id => document.getElementById('dd-' + id);
  const controls = get('instrument-controls');
  const model = get('model');
  const report = text => { get('readout').textContent = text; };
  let recording, stream, clip, generation = 0;
  const player = document.createElement('audio');
  player.controls = true;

  function stopCapture() {
    generation++;
    if (recording?.state === 'recording') recording.stop();
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    if (!player.paused) player.pause();
  }
  function button(name, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = name;
    el.onclick = action;
    controls.append(el);
    return el;
  }
  function slider(name, min, max, initial, unit, change) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    const value = document.createElement('span');
    input.type = 'range';
    Object.assign(input, {min,max,value:initial});
    function update() {
      value.textContent = input.value + unit;
      change(Number(input.value));
    }
    input.oninput = update;
    label.append(name,' ',value,input);
    controls.append(label);
    update();
  }
  function render() {
    stopCapture();
    controls.replaceChildren();
    model.removeAttribute('style');
    const tip = document.createElement('p');
    controls.append(tip);
    const mode = get('instrument').value;
    if (mode === 'head') {
      tip.textContent = 'Aim the head. The modeled potentiometers report its joint angles.';
      let pan = 0, tilt = 0;
      function aim() {
        model.style.setProperty('--pan', pan / 3 + 'px');
        model.style.setProperty('--tilt', -tilt / 2 + 'px');
        report('Pan ' + pan + '° · Tilt ' + tilt + '°');
      }
      slider('Pan',-90,90,0,'°',v => { pan=v; aim(); });
      slider('Tilt',-20,20,0,'°',v => { tilt=v; aim(); });
    } else if (mode === 'drive') {
      tip.textContent = 'Set each wheel’s travel for a one-second move from rest. Compare encoder, gyro and acceleration estimates.';
      let left=0,right=0,gyroBias=0;
      function measure() {
        const distance=(left+right)/2;
        const yaw=(left-right)/12*180/Math.PI;
        const gyro = yaw + gyroBias;
        const fused = .5 * yaw + .5 * gyro;
        model.style.transform='translateY('+ -distance +'px) rotate('+fused+'deg)';
        report('Encoders L '+left+' / R '+right+' cm · Center travel '+distance+' cm · Gyro '+gyro.toFixed(0)+'°/s average · Fused turn (equal weights) '+fused.toFixed(0)+'° · Forward acceleration '+(2*distance).toFixed(0)+' cm/s² assuming constant acceleration.');
      }
      slider('Left wheel',-20,20,0,' cm',v=>{left=v;measure();});
      slider('Right wheel',-20,20,0,' cm',v=>{right=v;measure();});
      slider('Gyro bias',-30,30,0,'°/s',v=>{gyroBias=v;measure();});
    } else if (mode === 'proximity') {
      tip.textContent='Move a virtual obstacle toward each receiver. The monitor flags objects within 15 cm.';
      const ranges={Left:60, Right:60, Rear:60};
      Object.keys(ranges).forEach(side=>slider(side,1,60,60,' cm',v=>{
        ranges[side]=v;
        const near=Object.keys(ranges).filter(key=>ranges[key]<=15);
        model.style.setProperty('--light',near.length?'#ff944d':'#89f2dc');
        report(near.length?'Object detected · '+near.join(' + '):'All three sectors clear');
      }));
    } else if (mode === 'ir') {
      tip.textContent='Aim a virtual second robot at Dash, then transmit a pulse.';
      let bearing;
      slider('Peer angle',-90,90,0,'°',v=>{bearing=v;report('Receiver listening');});
      button('Transmit IR pulse',()=>{
        const received=Math.abs(bearing)<=35;
        model.style.setProperty('--light',received?'#ad91ff':'#71858b');
        report(received?'Peer → Dash · Pulse received. Dash sent an acknowledgement.':'Pulse missed. Aim the peer toward Dash and transmit again.');
      });
    } else if (mode === 'buttons') {
      tip.textContent='Assign a light color to each top button, then press the button to test its event.';
      ['Main','1','2','3'].forEach((key,i)=>{
        const input=document.createElement('input');
        input.type='color';
        input.value=['#77e5c2','#ffac64','#bb9bff','#5cdaf0'][i];
        input.setAttribute('aria-label','Assign button '+key+' color');
        const pair=document.createElement('div');
        const press=button('Press '+key,()=>{model.style.setProperty('--light',input.value);report('Button '+key+' pressed · LED '+input.value);});
        pair.append(input,press);
        controls.append(pair);
      });
      report('Waiting for a button press');
    } else {
      tip.textContent='Move a virtual sound source around the three microphones, or record a voice clip on this computer.';
      slider('Sound direction',-180,180,0,'°',v=>{
        const levels=[0,120,-120].map(angle=>Math.round(50+50*Math.cos((v-angle)*Math.PI/180)));
        report('Mic levels '+levels.join(' / ')+'% · Source bearing '+v+'°');
      });
      const record=button('Record voice',async()=>{
        if(recording?.state==='recording'){stopCapture();return;}
        const request=++generation;
        record.disabled=true;
        try {
          const mic=await navigator.mediaDevices.getUserMedia({audio:true});
          if(request!==generation){mic.getTracks().forEach(t=>t.stop());return;}
          stream=mic;
          const session=new MediaRecorder(mic), chunks=[];
          recording=session;
          session.ondataavailable=e=>chunks.push(e.data);
          session.onstop=()=>{
            mic.getTracks().forEach(t=>t.stop());
            if(clip) URL.revokeObjectURL(clip);
            clip=URL.createObjectURL(new Blob(chunks,{type:session.mimeType}));
            player.src=clip;
            record.textContent='Record voice';
            if(record.isConnected && !get('hardware').hidden) report('Voice clip ready for playback');
          };
          session.start();
          record.textContent='Stop recording';
          report('Recording from this computer…');
        } catch {stopCapture();report('Microphone unavailable. Check microphone permission or try the sound-direction slider.');}
        finally {record.disabled=false;}
      });
      record.disabled=!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
      controls.append(player);
    }
  }
  get('instrument').onchange=render;
  get('hardware').addEventListener('leave',stopCapture);
  window.addEventListener('pagehide',stopCapture);
  render();
})();
