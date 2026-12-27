import { getAllPads, getPadWorldCoords } from './pcb-maker-engine.js';

export function resistance(text) {
  const m = String(text).trim().match(/^(\d+(?:\.\d+)?|\.\d+)\s*([kKMRr]?)(\d*)(?:Ω|ohms?)?(?:\s|$)/);
  if (!m || (m[3] && (!m[2] || m[1].includes('.')))) return NaN;
  return Number(m[1] + (m[3] ? '.' + m[3] : '')) * ({ k: 1000, K: 1000, M: 1e6 }[m[2]] || 1);
}

export function netNames(project) {
  return [...new Set(getAllPads(project).filter(p => p.shape !== 'npth' && p.net).map(p => p.net))];
}

// Nodal analysis with fixed supply and return nodes. Re-solve until
// the conducting LED set agrees with the computed terminal voltages.
export function simulateDC(project, { supply, ground, volts, closed = new Set(), positions = new Map() }) {
  const names = netNames(project);
  if (!names.includes(supply) || !names.includes(ground) || supply === ground) return { error: 'Choose two different connected nets for power and return.' };
  if (!Number.isFinite(volts) || volts < 0 || volts > 12) return { error: 'Choose a voltage from 0 to 12 V.' };
  if (names.length > 100) return { error: 'DC preview supports up to 100 named nets.' };
  const branches = [], notes = [];
  for (const c of project.components) {
    const [a,b,d,e] = getPadWorldCoords(c).map(p => p.net);
    function add(x,y,r,vf = 0) {
      if (x && y && x !== y) branches.push({ a:x, b:y, r, vf, id:c.id, ref:c.ref, on:false });
    }
    if (/^(r_|pot_)/.test(c.type)) {
      const r = resistance(c.value);
      if (!(r > 0 && r <= 1e9)) { notes.push(c.ref + ' ignored. Enter a positive resistance such as 330Ω or 4k7.'); continue; }
      if (c.type === 'pot_9mm') {
        const f = (positions.get(c.id) ?? 50) / 100;
        if (!b) add(a,d,r);
        else { add(a,b,Math.max(.01,r*(1-f))); add(b,d,Math.max(.01,r*f)); }
      } else add(a,b,r);
    } else if (c.type === 'sw_tact') {
      add(a,b,.01); add(d,e,.01);
      if (closed.has(c.id)) add(a || b,d || e,.05);
    } else if (c.type.startsWith('led_')) {
      const vf = /blue|white/i.test(c.value) ? 3 : /green/i.test(c.value) ? 2.2 : 1.9;
      if (!a || !b || a === b) notes.push(c.ref + ' has open or identical terminals.');
      else add(a,b,10,vf);
    } else if (!/^(mount_|jst_|screw_|hdr_|usbc|c_)/.test(c.type)) {
      notes.push(c.ref + ' (' + c.type + ') is not simulated.');
    }
  }
  const unknown = names.filter(n => n !== supply && n !== ground);
  const index = new Map(unknown.map((name,i) => [name,i]));
  const v = new Map([[ground,0],[supply,volts]]);
  const n = unknown.length;
  for (let pass = 0; pass < 32; pass++) {
    const m = unknown.map((_,i) => {
      const row = new Float64Array(n+1);
      row[i] = 1e-12; // numerical reference only; floating readings are suppressed below
      return row;
    });
    for (const t of branches) {
      const g = t.vf && !t.on ? 0 : 1/t.r;
      for (const [x,y,drop] of [[t.a,t.b,t.vf],[t.b,t.a,-t.vf]]) {
        if (!index.has(x)) continue;
        const row = m[index.get(x)];
        row[index.get(x)] += g;
        if (index.has(y)) row[index.get(y)] -= g;
        else row[n] += g*v.get(y);
        row[n] += g*drop;
      }
    }
    for (let i = 0; i < n; i++) {
      const pivot = m[i][i];
      if (!(pivot > 0)) return { error:'Unstable circuit. Check resistance values and connections.' };
      for (let j = i; j <= n; j++) m[i][j] /= pivot;
      for (let k = 0; k < n; k++) {
        if (k === i) continue;
        const factor = m[k][i];
        for (let j = i; j <= n; j++) m[k][j] -= factor*m[i][j];
      }
    }
    unknown.forEach((name,i) => v.set(name,m[i][n]));
    let changed = false;
    for (const t of branches) {
      if (!t.vf) continue;
      const delta = v.get(t.a)-v.get(t.b)-t.vf;
      const on = t.on ? delta >= -1e-8 : delta > 1e-8;
      if (t.on !== on) { t.on = on; changed = true; }
    }
    if (!changed) break;
    if (pass === 31) return { error:'LED solution did not settle. Check the circuit.' };
  }
  const known = new Set([supply,ground]);
  for (let size = 0; size !== known.size;) {
    size = known.size;
    for (const t of branches) {
      if (t.vf && !t.on) continue;
      if (known.has(t.a) || known.has(t.b)) { known.add(t.a); known.add(t.b); }
    }
  }
  let amps = 0;
  for (const t of branches) {
    const drop = v.get(t.a)-v.get(t.b);
    t.amps = t.vf ? Math.max(0,(drop-t.vf)/t.r) : drop/t.r;
    t.watts = drop*t.amps;
    if (t.a === supply) amps += t.amps;
    if (t.b === supply) amps -= t.amps;
    if (t.vf && t.amps > .020) notes.push(t.ref + ' exceeds 20 mA in this model. Try a larger series resistor.');
  }
  for (const name of names) if (!known.has(name)) v.set(name,null);
  if (amps > 1) notes.unshift('High ideal-source current. Check for a short.');
  return { amps, branches, notes, voltages:v };
}

export function mountDC(stage, getBoard, el) {
  const toggle = stage.querySelector('[data-dc-toggle]');
  const panel = stage.querySelector('.pcb-dc');
  const controls = el('div', { className:'pcb-dc-controls' });
  const results = el('div', { className:'pcb-dc-results', 'aria-live':'polite' });
  const supply = el('select', { 'aria-label':'Positive supply' });
  const ground = el('select', { 'aria-label':'Zero volt return' });
  const voltage = el('input', {type:'range',min:0,max:12,step:.1,'aria-label':'DC supply voltage'});
  const reading = el('span');
  const parts = el('div', { className:'pcb-dc-controls' });
  const closed = new Set(), positions = new Map();
  let lastBoard, probeNet = null;
  const root = stage.closest('#pcb-studio');
  const probe = root.querySelector('[data-probe]');
  const flow = root.querySelector('[data-flow]');
  const details = el('details',{className:'dc-detail'},[el('summary',{textContent:'Meters & model'})]);
  const summary = el('strong',{className:'dc-total'});
  const measured = el('span',{className:'dc-probe'});
  const warnings = el('div',{className:'pcb-dc-note'});
  function clearReadings() {
    for (const box of stage.querySelectorAll('.pcb-symbol')) {
      box.classList.remove('dc-lit','conducting','reverse','closed');
      const readout = box.querySelector('.dc-reading');
      if (readout) readout.textContent = '';
    }
    measured.textContent = '';
    summary.textContent = '';
    warnings.textContent = '';
  }
  function endProbe() {
    probeNet = null;
    probe.setAttribute('aria-pressed','false');
    measured.textContent = '';
    stage.classList.remove('probing');
  }
  flow.onchange = () => stage.classList.toggle('no-flow',!flow.checked);
  probe.onclick = () => {
    if (stage.classList.contains('probing')) return endProbe();
    if (panel.hidden) toggle.click();
    stage.querySelector('[data-cancel]').click();
    probe.setAttribute('aria-pressed','true');
    stage.classList.add('probing');
    measured.textContent = 'Select a terminal to measure';
  };
  stage.addEventListener('click', e => {
    const pin = e.target.closest('[data-wire]');
    if (!pin || !stage.classList.contains('probing')) return;
    e.stopPropagation();
    probeNet = pin.dataset.wire;
    solve();
  },true);
  root.addEventListener('keydown', e => { if (e.key === 'Escape') endProbe(); });
  controls.append(el('label',{},['+ ',supply]),el('label',{},['− ',ground]),voltage,reading);
  panel.append(controls,parts,summary,measured,warnings,details);
  details.append(results,el('small',{textContent:'Steady DC on schematic nets, even before routing. Ideal supply. LEDs use an estimated forward drop plus 10 Ω. Capacitors are open at steady state. Connectors are terminals only. 3D LED lighting is decorative.'}));

  function solve() {
    reading.textContent = Number(voltage.value).toFixed(1) + ' V';
    const model = simulateDC(getBoard(), { supply:supply.value, ground:ground.value, volts:Number(voltage.value), closed, positions });
    results.replaceChildren();
    clearReadings();
    if (model.error) { warnings.textContent = model.error; return; }
    if (probeNet !== null) {
      const v = model.voltages.get(probeNet);
      measured.textContent = (probeNet || 'Open') + ' · ' + (v == null ? 'Floating' : v.toFixed(3)+' V');
    }
    for (const box of stage.querySelectorAll('.pcb-symbol')) {
      box.classList.toggle('closed',closed.has(box.dataset.id));
      const t = model.branches.find(b=>b.id===box.dataset.id);
      if (!t || !['led','r'].includes(box.dataset.kind)) continue;
      box.classList.toggle('conducting', Math.abs(t.amps) > .00001);
      box.classList.toggle('reverse', t.amps < 0);
      box.querySelector('.dc-reading').textContent = (t.vf ? (t.amps>.00001?'ON · ':'OFF · ') : '') + (1000*Math.abs(t.amps)).toFixed(2)+' mA';
    }
    const ma = a => (1000*Math.abs(a)).toFixed(2) + ' mA';
    summary.textContent = ma(model.amps) + ' · ' + (model.amps*voltage.value*1000).toFixed(1) + ' mW';
    warnings.textContent = model.notes.find(t=>t.includes('20 mA') || t.includes('short')) || (model.notes.length ? model.notes.length + ' model notes' : '');
    results.append(el('strong', {textContent:'Source · ' + ma(model.amps) + ' · ' + (model.amps*voltage.value*1000).toFixed(1) + ' mW'}));
    for (const note of model.notes) results.append(el('div',{className:'pcb-dc-note',textContent:note}));
    const row = el('div',{className:'pcb-dc-controls'});
    for (const t of model.branches) {
      const label = el('span', {className:'pcb-dc-meter', textContent:t.ref + ' · ' + ma(t.amps) + ' · ' + (1000*t.watts).toFixed(2) + ' mW'});
      if (t.vf) {
        const lit = t.amps > .00001;
        label.prepend(lit ? '● On · ' : '○ Off · ');
        if (lit) {
          label.classList.add('dc-lit');
          for (const box of stage.querySelectorAll('.pcb-symbol')) if (box.dataset.id === t.id) box.classList.add('dc-lit');
        }
      }
      row.append(label);
    }
    results.append(row);
    const probes = el('div',{className:'pcb-dc-controls'});
    for (const [name,value] of model.voltages) {
      probes.append(el('span',{className:'pcb-dc-meter',textContent:name + ' · ' + (value === null ? 'Floating' : value.toFixed(3) + ' V')}));
    }
    results.append(probes);
  }

  function render() {
    if (stage.hidden || panel.hidden) return;
    const board = getBoard();
    const names = netNames(board);
    const fresh = lastBoard !== board;
    if (fresh) { closed.clear(); positions.clear(); endProbe(); }
    lastBoard = board;
    const previous = supply.value;
    const zero = !fresh && names.includes(ground.value) ? ground.value : names.find(n => /^(GND|0V|0)$/i.test(n)) || names.at(-1);
    const positive = !fresh && names.includes(previous) ? previous :
      ['VBAT','LED1','+3V3','+5V','VCC'].find(n => names.includes(n) && n !== zero) || names.find(n => n !== zero);
    for (const select of [supply,ground]) select.replaceChildren(...names.map(n => el('option',{value:n,textContent:n})));
    ground.value = zero || '';
    supply.value = positive || '';
    if (fresh || previous !== positive) voltage.value = positive === 'VBAT' ? 3.7 : positive === '+3V3' ? 3.3 : 5;
    parts.replaceChildren();
    for (const c of board.components) {
      if (c.type === 'sw_tact') {
        const input = el('input',{type:'checkbox'});
        input.checked = closed.has(c.id);
        input.onchange = () => { if (input.checked) closed.add(c.id); else closed.delete(c.id); solve(); };
        parts.append(el('label',{},[input,' Close ' + c.ref + ' · ' + c.value]));
      } else if (c.type === 'pot_9mm') {
        const input = el('input',{type:'range',min:0,max:100,value:positions.get(c.id) ?? 50});
        const value = el('span',{textContent:input.value + '%'});
        input.oninput = () => { positions.set(c.id,Number(input.value)); value.textContent = input.value + '%'; solve(); };
        parts.append(el('label',{},[c.ref + ' wiper ',input,value]));
      }
    }
    solve();
  }
  supply.onchange = ground.onchange = voltage.oninput = solve;
  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded',String(!panel.hidden));
    toggle.textContent = panel.hidden ? 'Simulate DC' : 'Stop DC';
    if (panel.hidden) {
      clearReadings(); endProbe();
    } else render();
  };
  return { render };
}
