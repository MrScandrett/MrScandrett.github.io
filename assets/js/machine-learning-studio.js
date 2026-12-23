(() => {
  const $ = id => document.getElementById(id);
  const colors = ['#76ccff','#ffba62'];
  const names = ['Blue','Gold'];
  const distance = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2;
  const rank = (points,p) => points.map(q => ({q,d:distance(q,p)}))
    .sort((a,b) => a.d-b.d).map(item => item.q);
  const vote = points => Number(points.reduce((n,q) => n+q.c,0) > points.length/2);
  const percent = (n,total) => total ? Math.round(100*n/total)+'%' : '—';
  let points, undo, probe, brush, seed;
  function random() {
    seed = seed*16807%2147483647;
    return seed/2147483647;
  }
  function reset() {
    seed = 87;
    points = [];
    undo = [];
    probe = null;
    $('report').textContent = '';
    $('x').value = $('y').value = 50;
    $('split').selectedIndex = 1;
    $('method').selectedIndex = $('k').selectedIndex = 0;
    selectBrush(0);
    const preset = $('preset').selectedIndex;
    if (preset !== 3) for (let i=0;i<80;i++) {
      const c = i%2;
      let x,y;
      if (preset === 0) {
        x = 25+50*c+40*(random()-.5);
        y = 7+86*random();
      } else if (preset === 1) {
        const angle = Math.floor(i/2)*Math.PI/20;
        const r = 14+c*25+8*random();
        x = 50+r*Math.cos(angle);
        y = 50+r*Math.sin(angle);
      } else {
        x = 5+90*random();
        y = 5+90*random();
      }
      const label = preset===2 ? Number(y>x) : preset===0 && i%9===0 ? 1-c : c;
      points.push({x,y,c:label,key:random()});
    }
    render();
  }
  function partition() {
    const train=[], test=[];
    const fraction = parseInt($('split').value,10)/100;
    for (const c of [0,1]) {
      const group = points.filter(p => p.c===c).sort((a,b) => a.key-b.key);
      // Round the cumulative quota so two odd-sized classes share a 50% split.
      const quota = Math.round((train.length+test.length+group.length)*fraction)-test.length;
      const n = group.length<2 ? 0 : Math.min(group.length-1,Math.max(1,quota));
      test.push(...group.slice(0,n));
      train.push(...group.slice(n));
    }
    return {train,test};
  }
  function render() {
    const {train,test} = partition();
    const groups = [0,1].map(c => train.filter(p => p.c===c));
    const ready = groups.every(g => g.length);
    const centers = ready ? groups.map((g,c) => ({
      c, x:g.reduce((s,p) => s+p.x,0)/g.length, y:g.reduce((s,p) => s+p.y,0)/g.length
    })) : [];
    const centerMode = $('method').selectedIndex===1;
    const k = Number($('k').value);
    const effective = n => Math.min(n,train.length-(train.length%2===0 ? 1 : 0));
    const neighbors = (p,n) => n ? rank(train,p).slice(0,effective(n)) : rank(centers,p).slice(0,1);
    const model = centerMode ? 0 : k;
    const predict = p => vote(neighbors(p,model));
    $('k').disabled = centerMode;
    $('undo').disabled = !undo.length;
    $('shuffle').disabled = !test.length;
    $('counts').textContent = train.length+' train · '+test.length+' test · '+points.length+'/160 points';
    const cases = [...train,...test].map(p => ({p,sorted:rank(train,p)}));
    const score = n => {
      const hits = [0,0];
      if (ready) cases.forEach(({p,sorted},i) => {
        const result = n ? vote(sorted.slice(0,effective(n))) : neighbors(p,0)[0].c;
        if (result===p.c) hits[Number(i>=train.length)]++;
      });
      return hits;
    };
    const [a,b] = score(model);
    $('scores').innerHTML = [train,test].map((set,i) => {
      const hits = i ? b : a;
      return `<div>${i?'Test':'Train'}<b>${ready?percent(hits,set.length):'—'}</b>${ready&&set.length?hits+' / '+set.length:'No score'}</div>`;
    }).join('');
    const models = [...new Set([1,5,k,...(ready ? [effective(k)] : [])])].sort((a,b)=>a-b).concat(0);
    $('compare').innerHTML = models.map(n => {
      const [tr,te] = score(n);
      const label = n ? 'k = '+n : 'Centers';
      const valid = ready && n<=train.length;
      return `<tr class="${(model && ready ? effective(model) : model)===n?'active':''}"><th scope="row">${label}</th><td>${valid?percent(tr,train.length):'—'}</td><td>${valid?percent(te,test.length):'—'}</td></tr>`;
    }).join('');
    $('hint').textContent = !ready ? 'Add points of both colors to fit a model.' :
      model>train.length ? 'Small dataset. Using k = '+effective(k)+' until more examples are available.' :
      groups.some(g=>!test.some(p=>p.c===g[0].c)) ? 'Add at least two examples of each color to test both classes.' :
      a/train.length-b/test.length>.1 ? 'Training leads by over 10 percentage points. Try a larger k or reshuffle to investigate overfitting.' :
      'Compare the test scores. Does the same model win after reshuffling?';
    let svg = '';
    if (ready) {
      let gold = '';
      for(let x=0;x<100;x+=2.5) for(let y=0;y<100;y+=2.5) {
        if (predict({x:x+1.25,y:y+1.25})) gold += 'M'+x+' '+(97.5-y)+'h2.5v2.5h-2.5Z';
      }
      svg = `<rect width="100" height="100" fill="#173f61"/><path d="${gold}" fill="#61442a"/>`;
    }
    svg += '<path d="M0 0H100V100H0ZM25 0V100M50 0V100M75 0V100M0 25H100M0 50H100M0 75H100" stroke="#ffffff44" stroke-width=".24" fill="none"/>';
    if (probe && ready) {
      const voters = neighbors(probe,model);
      for (const v of voters) svg += `<line x1="${probe.x}" y1="${100-probe.y}" x2="${v.x}" y2="${100-v.y}" stroke="white" stroke-width=".45"/>`;
      $('report').textContent = names[vote(voters)]+' predicted · '+(centerMode?'closest center':voters.filter(v=>v.c===vote(voters)).length+' of '+voters.length+' votes');
      svg += `<circle cx="${probe.x}" cy="${100-probe.y}" r="2.4" fill="none" stroke="white" stroke-width=".7"/>`;
    }
    for (const p of [...train,...test]) {
      const color=colors[p.c], held=test.includes(p);
      svg += `<g transform="translate(${p.x} ${100-p.y})" stroke-width=".65" stroke="${color}" fill="${held?'#091522':color}">
      ${ready && predict(p)!==p.c?'<circle r="2.55" fill="none" stroke="#ff717b"/>':''}
      ${p.c?'<path d="M0 -1.7L1.7 0 0 1.7 -1.7 0Z"/>':'<circle r="1.32"/>'}</g>`;
    }
    if (centerMode) for (const c of centers) svg += `<path transform="translate(${c.x} ${100-c.y})" d="M-3 0H3M0 -3V3" stroke="${colors[c.c]}" stroke-width="1.3"/>`;
    $('field').innerHTML = svg;
  }
  function selectBrush(i) {
    brush=i;
    [...$('brush').children].forEach((el,j)=>el.setAttribute('aria-pressed',j===i));
  }
  function apply(x,y) {
    const p = {x,y};
    const report = $('report');
    report.textContent = '';
    probe = null;
    if (brush===3) {
      probe=p;
      report.textContent='Add both classes before probing.';
    } else if (brush===2) {
      const nearest=rank(points,p)[0];
      if (nearest && distance(nearest,p)<36) {
        undo.push(points);
        points=points.filter(q=>q!==nearest);
      } else report.textContent='Choose a location closer to a point.';
    } else if (points.length>=160) report.textContent='Erase a point to make room.';
    else if (points.some(q=>distance(q,p)<1)) report.textContent='That location is taken.';
    else {
      undo.push(points);
      points=points.concat({...p,c:brush,key:random()});
    }
    render();
  }
  [...$('brush').children].forEach((el,i)=>el.onclick=()=>selectBrush(i));
  $('field').onclick = event => {
    const {x,y} = new DOMPoint(event.clientX,event.clientY).matrixTransform($('field').getScreenCTM().inverse());
    if (x<0||x>100||y<0||y>100) return;
    $('x').value=Math.round(x);
    $('y').value=Math.round(100-y);
    apply(+$('x').value,+$('y').value);
  };
  $('apply').onclick=()=>{
    if ($('x').reportValidity() && $('y').reportValidity()) apply(+$('x').value,+$('y').value);
  };
  $('undo').onclick=()=>{
    points=undo.pop();
    probe=null;
    $('report').textContent='';
    render();
  };
  $('shuffle').onclick=()=>{
    undo.push(points);
    points=points.map(p=>({...p,key:random()}));
    render();
  };
  $('preset').onchange=$('reset').onclick=reset;
  for(const id of ['method','k','split']) $(id).onchange=render;
  reset();
})();
