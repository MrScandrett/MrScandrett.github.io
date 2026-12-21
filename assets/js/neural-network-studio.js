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
  const studio = document.querySelector('.nn-studio');
  const modes = {
    discover: {
      dataset:'OR', depth:'0', width:'4', activation:'tanh',
      goal:'Show a computer examples. Can it learn which shape belongs with each pair of switches?'
    },
    explore: {
      dataset:'AND', depth:'0', width:'4', activation:'tanh',
      goal:'Change the importance of each input. Watch a single neuron change its decision.'
    },
    engineer: {
      dataset:'XOR', depth:'1', width:'4', activation:'tanh',
      goal:'Compare one neuron with hidden layers. Find a network that can learn XOR.'
    },
    research: {
      dataset:'XOR', depth:'1', width:'4', activation:'tanh',
      goal:'Inspect activations, weights and loss. Test how architecture affects the decision boundary.'
    }
  };
  const modeStates = new Map();
  const configIds = ['dataset','depth','width','activation'];
  let mode = 'discover';
  const beginner = () => mode === 'discover' || mode === 'explore';
  const className = t => t ? '◆ Diamond' : '● Circle';
  const shapeName = t => t ? 'Diamond' : 'Circle';
  const switchName = n => n ? 'On' : 'Off';
  const show = (id, visible) => { $(id).toggleAttribute('hidden', !visible); };
  function configureModeView() {
    const discover = mode === 'discover';
    const simple = beginner();
    studio.dataset.mode = mode;
    studio.querySelectorAll('[data-mode-choice]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.modeChoice === mode)));
    document.querySelectorAll('[data-mode-lesson]').forEach(section =>
      section.hidden = section.dataset.modeLesson !== mode);
    $('mode-goal').textContent = modes[mode].goal;
    show('dataset-control', !discover);
    for (const id of ['depth-control','width-control','activation-control']) show(id, !simple);
    show('step', !discover);
    show('examples', discover);
    for (const id of ['map','map-legend','sample-control','graph-legend','inspector-panel']) show(id, !discover);
    show('unit-control', !simple);
    show('loss-metric', !simple);
    show('history', !simple);
    $('dataset-label').textContent = simple ? 'Pattern' : 'Dataset';
    const names = simple ? {AND:'Both switches (AND)', OR:'Either switch (OR)', XOR:'XOR', Ring:'Ring'} : {AND:'AND', OR:'OR', XOR:'XOR', Ring:'Ring'};
    for (const option of $('dataset').options) {
      option.textContent = names[option.value];
      option.hidden = option.disabled = simple && !['AND','OR'].includes(option.value);
    }
    $('map-title').textContent = discover ? 'Teaching examples' : simple ? 'Input map' : 'Decision map';
    $('graph-title').textContent = discover ? 'How it decides' : simple ? 'Inside one neuron' : 'Signal flow';
    $('flow-key').textContent = discover ? 'Two switches → Prediction' : simple ? 'Inputs → Weighted decision' : 'Inputs → Neurons → Output';
    $('graph').setAttribute('aria-label', discover ? 'Two switch inputs and the predicted shape' : 'Network activations and weighted connections');
    $('graph').setAttribute('viewBox', simple ? '0 36 400 212' : '0 0 400 284');
    $('map-legend').innerHTML = simple ? '<span>● Circle</span><span>◆ Diamond</span>' : '<span>● Class 0</span><span>◆ Class 1</span>';
    $('sample-label').textContent = simple ? 'Choose example' : 'Inspect sample';
    $('inspector-title').textContent = simple ? 'Adjust the neuron' : 'Neuron inspector';
    $('epoch-label').textContent = simple ? 'Practice rounds:' : 'Epoch:';
    $('accuracy-label').textContent = simple ? 'Examples right:' : 'Training accuracy:';
    $('loss-label').textContent = mode === 'engineer' ? 'Error (loss):' : 'Loss:';
    $('step').textContent = simple ? 'Practice once' : '+1 epoch';
    $('reset').textContent = simple ? 'Start over' : 'Reset';
    $('train').textContent = discover ? 'Teach' : '▶ Train';
  }
  function setMode(next, initial = false) {
    if (!Object.hasOwn(modes, next) || (!initial && next === mode)) return;
    pause();
    if (!initial) {
      modeStates.set(mode, {
        config: Object.fromEntries(configIds.map(id => [id, $(id).value])),
        data, layers, epoch, history,
        sample: $('sample').selectedIndex, unit: $('unit').value
      });
    }
    mode = next;
    configureModeView();
    const saved = modeStates.get(mode);
    const config = saved?.config || modes[mode];
    for (const id of configIds) $(id).value = config[id];
    if (saved) {
      ({data, layers, epoch, history} = saved);
      prepareControls(saved.sample, saved.unit);
      draw(false);
    } else {
      reset();
    }
    if (!initial) {
      const url = new URL(location.href);
      url.searchParams.set('mode', mode);
      window.history.replaceState(window.history.state, '', url);
      $('status').textContent = saved ? 'Your earlier experiment is restored.' : 'Ready to explore a new experiment.';
    }
  }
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
  const label = (l,j) => l === layers.length ? (beginner() ? 'Decision' : 'Output') : l ? 'H'+l+'.'+(j+1) : (beginner() ? ['A','B'][j] : ['X','Y'][j]);
  const selected = () => $('unit').value.split(',').map(Number);
  function inspector() {
    const [l,j] = selected();
    const row = layers[l-1][j];
    $('weights').replaceChildren();
    row.forEach((w,i) => {
      const el = document.createElement('label');
      el.textContent = i === row.length-1 ? 'Bias' : mode === 'explore' ? 'Weight '+label(l-1,i) : label(l-1,i);
      el.insertAdjacentHTML('beforeend','<input type="range" min="-10" max="10" step=".01"><output></output>');
      el.querySelector('input').setAttribute('aria-label', el.textContent);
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
    $('math').textContent = mode === 'explore'
      ? 'Combined score: '+fmt(z)+'. The neuron turns this into a prediction. A score of zero or higher means diamond.'
      : mode === 'engineer'
        ? 'Weighted input total: '+fmt(z)+'. After activation: '+fmt(signals[l][j])+'. Select a different neuron to see its values.'
        : 'Weighted sum + bias = '+fmt(z)+' · '+fn+'('+fmt(z)+') = '+fmt(signals[l][j]);
    const p = signals.at(-1)[0];
    const guess = Number(p>=.5);
    const target = data[$('sample').selectedIndex][2];
    $('prediction').textContent = mode === 'discover'
      ? 'Guess: '+className(guess)+' · Answer: '+className(target)+' · '+(guess===target?'Correct!':'Try teaching again.')
      : mode === 'explore'
        ? 'Prediction: '+className(guess)+' · Answer: '+className(target)+' · '+Math.round(100*p)+'% diamond score'
        : 'Class '+guess+' · Score '+fmt(p)+' · Target '+target+' · '+(guess===target?'Correct':'Incorrect');
    const x = k => (beginner() ? 60 : 26)+(beginner() ? 280 : 348)*k/layers.length;
    const y = (k,i) => 142+(i-(signals[k].length-1)/2)*Math.min(106,236/Math.max(1,signals[k].length-1));
    let svg = '';
    layers.forEach((layer,k) => layer.forEach((weights,n) => signals[k].forEach((_,i) => {
      const w = weights[i];
      svg += `<line x1="${x(k)}" x2="${x(k+1)}" y1="${y(k,i)}" y2="${y(k+1,n)}" stroke="${w>=0?blue:gold}" stroke-width="${Math.min(6,.5+Math.abs(w)*1.6)}" opacity="${l===k+1&&j===n?1:.42}"/>`;
    })));
    signals.forEach((layer,k) => layer.forEach((a,i) => {
      const discover = mode === 'discover';
      const heading = discover ? (k ? 'Guess' : 'Switch '+label(k,i)) : mode==='explore' ? (k?'Decision':label(k,i)) : (k===layers.length?'Out':label(k,i));
      const value = discover ? (k ? (guess?'◆':'●') : switchName(data[$('sample').selectedIndex][i])) : fmt(a);
      const fill = discover && k ? (guess?'#573723':'#153e56') : (a>=0?'#153e56':'#573723');
      const outline = discover && k ? (guess?gold:blue) : (a>=0?blue:gold);
      svg += `<g ${k && !discover?'data-unit="'+k+','+i+'"':''} transform="translate(${x(k)} ${y(k,i)})">
        <circle r="${discover?35:mode==='explore'?29:21}" fill="${fill}" stroke="${discover?outline:l===k&&j===i?'white':outline}" stroke-width="${!discover&&l===k&&j===i?3:1.3}"/>
        <text fill="white" text-anchor="middle" font-size="${discover?15:mode==='explore'?13:11}" y="${discover?-8:-3}">${heading}</text>
        <text fill="white" text-anchor="middle" font-size="${discover?22:mode==='explore'?16:12}" y="${discover?14:11}">${value}</text></g>`;
    }));
    $('graph').innerHTML = svg;
  }
  function draw(record = true) {
    const bins = Array(12).fill('');
    if (mode !== 'discover') for (let y=0;y<32;y++) for (let x=0;x<32;x++) {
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
    if (mode !== 'discover') {
      const axis = mode === 'explore' ? ['A','B'] : ['X','Y'];
      svg += `<text x="100" y="215" fill="#c6dbea" text-anchor="middle" font-size="10">${axis[0]} →</text>
        <text transform="translate(-8 100) rotate(-90)" fill="#c6dbea" text-anchor="middle" font-size="10">${axis[1]} →</text>`;
    }
    $('map').innerHTML = svg;
    if (mode === 'discover') {
      [...$('examples').children].forEach((button,i) => {
        const [x,y,t] = data[i];
        const guess = Number(predict(x,y)>=.5);
        const right = guess === t;
        button.setAttribute('aria-pressed', String(i === $('sample').selectedIndex));
        const result = button.querySelector('.nn-result');
        result.textContent = 'Guess: '+shapeName(guess)+' · '+(right?'Right':'Not yet');
        result.dataset.correct = String(right);
      });
    }
    $('epoch').textContent = epoch;
    $('accuracy').textContent = beginner() ? correct+' of '+data.length : Math.round(100*correct/data.length)+'%';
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
    $('train').textContent = mode === 'discover' ? 'Teach' : '▶ Train';
    $('status').textContent = '';
  }
  function reset() {
    pause();
    const task = $('dataset').value;
    data = task==='Ring' ? list(8,i => [0.21,0.47].map((r,t) =>
      [.5+r*Math.cos(i*Math.PI/4),.5+r*Math.sin(i*Math.PI/4),t])).flat() :
      [[0,0],[0,1],[1,0],[1,1]].map(([x,y]) => [x,y,task==='XOR'?x^y:task==='AND'?x*y:x||y]);
    const depth = Number($('depth').value);
    const sizes = [2,...Array(depth).fill(Number($('width').value)),1];
    let seed = 42;
    const random = () => (seed = seed*16807%2147483647)/2147483647*2-1;
    layers = sizes.slice(1).map((n,l) => list(n,()=>list(sizes[l]+1,random)));
    epoch=0;
    history=[];
    prepareControls();
    draw();
  }
  function prepareControls(sample=0, unit='') {
    const depth = Number($('depth').value);
    $('width').disabled = $('activation').disabled = !depth;
    [activate,derivative] = functions[$('activation').value];
    $('sample').replaceChildren(...data.map(([x,y,t],i) => new Option(
      beginner() ? 'A '+switchName(x)+' · B '+switchName(y)+' → '+shapeName(t) : fmt(x)+', '+fmt(y)+' → '+t,i)));
    $('sample').selectedIndex = Math.max(0, Math.min(data.length-1,sample));
    $('unit').replaceChildren(...layers.flatMap((layer,l) => layer.map((_,j) =>
      new Option(label(l+1,j),[l+1,j].join(',')))));
    if (unit && [...$('unit').options].some(option=>option.value===unit)) $('unit').value = unit;
    $('examples').replaceChildren();
    if (mode==='discover') {
      data.forEach(([x,y,t],i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'nn-example';
        button.innerHTML = `<span>A: ${switchName(x)} · B: ${switchName(y)}</span>
          <span class="nn-answer nn-shape" data-shape="${t}">Answer: ${className(t)}</span><span class="nn-result"></span>`;
        button.onclick = () => { $('sample').selectedIndex=i; draw(false); };
        $('examples').append(button);
      });
    }
    inspector();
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
  $('step').onclick = () => {pause();step();draw();$('status').textContent = beginner() ? 'One practice round complete.' : 'One epoch complete.';};
  $('train').onclick = () => {
    if (mode === 'discover') {
      pause();
      for (let i=0;i<20;i++) step();
      draw();
      $('status').textContent = 'Practiced with all four examples 20 times. '+$('accuracy').textContent+' correct now.';
      return;
    }
    if (timer) { pause(); $('status').textContent = 'Training paused.'; return; }
    $('train').textContent = 'Pause';
    const end = epoch+1000;
    timer = setInterval(() => {
      for (let i=0;i<5;i++) step();
      draw();
      if (epoch>=end) {
        pause();
        $('status').textContent = mode === 'explore' ? 'Finished 1,000 practice rounds. '+$('accuracy').textContent+' examples right.' : 'Completed 1,000 epochs. '+$('accuracy').textContent+' training accuracy.';
      }
    },80);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  studio.querySelectorAll('[data-mode-choice]').forEach(button => button.onclick = () => setMode(button.dataset.modeChoice));
  const requested = new URLSearchParams(location.search).get('mode');
  setMode(Object.hasOwn(modes, requested) ? requested : 'discover', true);
})();
