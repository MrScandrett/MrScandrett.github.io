(() => {
  const $ = id => document.getElementById(id);
  const list = (n, fn) => Array.from({length:n}, (_, i) => fn(i));
  const fmt = n => n.toFixed(2);
  const sigmoid = z => 1 / (1 + Math.exp(-z));
  const functions = {
    tanh: [Math.tanh, a => 1 - a*a],
    ReLU: [z => Math.max(0,z), a => Number(a > 0)],
    Linear: [z => z, () => 1]
  };
  let data, layers, activate, derivative, epoch, timer, history;
  // Each row ends with its bias. Center the unit square on the origin.
  function forward(x,y) {
    const signals = [[2*x-1, 2*y-1]];
    layers.forEach((layer,l) => {
      const fn = l === layers.length-1 ? sigmoid : activate;
      signals.push(layer.map(row => fn(signals[l].reduce((z,a,i) => z+a*row[i], row.at(-1)))));
    });
    return signals;
  }
  const predict = (x,y) => forward(x,y).at(-1)[0];
  function step() {
    const gradients = layers.map(layer => layer.map(row => row.map(() => 0)));
    for (const [x,y,target] of data) {
      const signals = forward(x,y);
      // Sigmoid with binary cross-entropy gives dL/dz = prediction - target.
      let delta = [signals.at(-1)[0]-target];
      for (let l=layers.length-1;l>=0;l--) {
        gradients[l].forEach((row,j) => {
          signals[l].forEach((a,i) => row[i] += a*delta[j]);
          row[row.length-1] += delta[j];
        });
        if (l) delta = signals[l].map((a,i) =>
          derivative(a)*layers[l].reduce((sum,row,j) => sum+row[i]*delta[j],0));
      }
    }
    const rate = layers.length === 1 || activate === Math.tanh ? 0.55 : 0.15;
    layers.forEach((layer,l) => layer.forEach((row,j) => row.forEach((w,i) => {
      row[i] = Math.max(-10,Math.min(10,w-rate*gradients[l][j][i]/data.length));
    })));
    epoch++;
  }

  const blue = '#81d4ff', gold = '#ffb666';
  const label = (l,j) => l === layers.length ? 'Output' : l ? 'H'+l+'.'+(j+1) : ['X','Y'][j];
  const selected = () => $('unit').value.split(',').map(Number);
  function inspector() {
    const [l,j] = selected();
    const row = layers[l-1][j];
    $('weights').replaceChildren();
    row.forEach((w,i) => {
      const el = document.createElement('label');
      el.textContent = i === row.length-1 ? 'Bias' : label(l-1,i);
      el.insertAdjacentHTML('beforeend','<input type="range" min="-10" max="10" step=".01"><output></output>');
      el.querySelector('input').oninput = e => {
        pause();
        row[i] = Number(e.target.value);
        draw();
      };
      $('weights').append(el);
    });
    inspect();
  }
  function inspect() {
    const [l,j] = selected();
    const signals = forward(...data[$('sample').selectedIndex]);
    const row = layers[l-1][j];
    [...$('weights').children].forEach((el,i) => {
      el.querySelector('input').value = row[i];
      el.querySelector('output').textContent = fmt(row[i]);
    });
    const z = signals[l-1].reduce((sum,a,i) => sum+a*row[i],row.at(-1));
    const fn = l === layers.length ? 'sigmoid' : $('activation').value;
    $('math').textContent = 'Weighted sum + bias = '+fmt(z)+' · '+fn+'('+fmt(z)+') = '+fmt(signals[l][j]);
    const p = signals.at(-1)[0];
    $('prediction').textContent = 'Class '+Number(p>=.5)+' · Score '+fmt(p)+' · Target '+data[$('sample').selectedIndex][2];
    const x = k => 26+348*k/layers.length;
    const y = (k,i) => 142+(i-(signals[k].length-1)/2)*Math.min(106,236/Math.max(1,signals[k].length-1));
    let svg = '';
    layers.forEach((layer,k) => layer.forEach((weights,n) => signals[k].forEach((_,i) => {
      const w = weights[i];
      svg += `<line x1="${x(k)}" x2="${x(k+1)}" y1="${y(k,i)}" y2="${y(k+1,n)}" stroke="${w>=0?blue:gold}" stroke-width="${Math.min(6,.5+Math.abs(w)*1.6)}" opacity="${l===k+1&&j===n?1:.42}"/>`;
    })));
    signals.forEach((layer,k) => layer.forEach((a,i) => {
      svg += `<g ${k?'data-unit="'+k+','+i+'"':''} transform="translate(${x(k)} ${y(k,i)})">
        <circle r="21" fill="${a>=0?'#153e56':'#573723'}" stroke="${l===k&&j===i?'white':a>=0?blue:gold}" stroke-width="${l===k&&j===i?3:1.3}"/>
        <text fill="white" text-anchor="middle" font-size="11" y="-3">${k===layers.length?'Out':label(k,i)}</text>
        <text fill="white" text-anchor="middle" font-size="12" y="11">${fmt(a)}</text></g>`;
    }));
    $('graph').innerHTML = svg;
  }
  function draw(record = true) {
    const bins = Array(12).fill('');
    for (let y=0;y<32;y++) for (let x=0;x<32;x++) {
      const p = predict((x+.5)/32,(y+.5)/32);
      bins[Math.min(11,Math.floor(p*12))] += 'M'+x*6.25+' '+(31-y)*6.25+'h6.25v6.25h-6.25z';
    }
    let svg = bins.map((path,i) => `<path d="${path}" fill="${i<6?blue:gold}" opacity="${.14+.1*Math.abs(i-5.5)}"/>`).join('');
    let correct=0, loss=0;
    data.forEach(([x,y,t],i) => {
      const p = predict(x,y);
      correct += Number(p>=.5) === t;
      loss -= Math.log(Math.max(1e-15,t?p:1-p))/data.length;
      svg += `<g data-sample="${i}" transform="translate(${200*x} ${200-200*y})" stroke="#061422" stroke-width="2">
        ${i===$('sample').selectedIndex?'<circle r="11" fill="none" stroke="white"/>':''}
        ${t?'<path d="M0 -9L9 0 0 9 -9 0Z" fill="'+gold+'"/>':'<circle r="7" fill="'+blue+'"/>'}</g>`;
    });
    $('map').innerHTML = svg;
    $('epoch').textContent = epoch;
    $('accuracy').textContent = Math.round(100*correct/data.length)+'%';
    $('loss').textContent = loss.toFixed(4);
    if (record) history.push(loss);
    if (history.length>120) history.shift();
    const peak = Math.max(1,...history);
    $('history').innerHTML = `<polyline fill="none" stroke="#95efd8" stroke-width="2" points="${history.map((v,i)=>2*i+1+','+(32-30*v/peak)).join(' ')}"/>`;
    inspect();
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    $('train').textContent = '▶ Train';
    $('status').textContent = '';
  }
  function reset() {
    pause();
    const task = $('dataset').value;
    data = task==='Ring' ? list(8,i => [0.21,0.47].map((r,t) =>
      [.5+r*Math.cos(i*Math.PI/4),.5+r*Math.sin(i*Math.PI/4),t])).flat() :
      [[0,0],[0,1],[1,0],[1,1]].map(([x,y]) => [x,y,task==='XOR'?x^y:task==='AND'?x*y:x||y]);
    $('sample').replaceChildren(...data.map(([x,y,t],i) => new Option(fmt(x)+', '+fmt(y)+' → '+t,i)));
    const depth = Number($('depth').value);
    $('width').disabled = $('activation').disabled = !depth;
    [activate,derivative] = functions[$('activation').value];
    const sizes = [2,...Array(depth).fill(Number($('width').value)),1];
    let seed = 42;
    const random = () => (seed = seed*16807%2147483647)/2147483647*2-1;
    layers = sizes.slice(1).map((n,l) => list(n,()=>list(sizes[l]+1,random)));
    $('unit').replaceChildren(...layers.flatMap((layer,l) => layer.map((_,j) =>
      new Option(label(l+1,j),[l+1,j].join(',')))));
    epoch=0;
    history=[];
    inspector();
    draw();
  }
  $('map').onclick = e => {
    const point = e.target.closest('[data-sample]');
    if (point) { $('sample').selectedIndex=Number(point.dataset.sample); $('sample').onchange(); }
  };
  $('graph').onclick = e => {
    const node = e.target.closest('[data-unit]');
    if (node) { $('unit').value=node.dataset.unit; inspector(); }
  };
  $('sample').onchange = () => draw(false);
  $('unit').onchange = inspector;
  for (const id of ['dataset','depth','width','activation']) $(id).onchange = reset;
  $('reset').onclick = reset;
  $('step').onclick = () => {pause();step();draw();};
  $('train').onclick = () => {
    if (timer) return pause();
    $('train').textContent = 'Pause';
    const end = epoch+1000;
    timer = setInterval(() => {
      for (let i=0;i<5;i++) step();
      draw();
      if (epoch>=end) {
        pause();
        $('status').textContent = 'Completed 1,000 epochs. '+$('accuracy').textContent+' training accuracy.';
      }
    },80);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  reset();
})();
