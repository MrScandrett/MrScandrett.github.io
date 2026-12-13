import { getPinWorldCoords, passiveResistance, solveSchematic } from './schematic-studio-engine.js';

const sources = sheet => sheet.components.filter(c => ['battery','vcc'].includes(c.type));
function atVoltage(sheet, nets, source, value) {
  const components = sheet.components.map(c => c === source ? { ...c, value } : c);
  return solveSchematic({ ...sheet, components }, nets);
}

// Reduce the applied EMF until the modeled source current is within the limit.
export function limitedSupply(sheet, nets, volts, milliamps) {
  const [source] = sources(sheet);
  let low = 0, high = volts;
  let result = atVoltage(sheet, nets, source, volts);
  if (!result.valid || result.totalCurrent * 1000 <= milliamps) return result;
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    const test = atVoltage(sheet, nets, source, mid);
    if (!test.valid) return test;
    if (test.totalCurrent * 1000 > milliamps) high = mid;
    else low = mid;
  }
  return { ...atVoltage(sheet, nets, source, low), limited: true };
}

export function mountBench(state, svg, onChange) {
  const get = id => document.getElementById('eb-' + id);
  const mode = get('mode'), leads = [get('a'), get('b')];
  const keys = ['red','black'];
  let active = 0, supply = null, contacts = [], lastOptions = '', lastTrace = '';
  let capture = null;
  function readSample() {
    if (!capture) return;
    const index = number('cursor');
    const { values, hz, logic } = capture;
    const volts = values[index];
    const time = hz ? (index * 1000 / (48 * hz)).toFixed(3) + ' ms · ' : '';
    const level = logic ? (volts >= number('threshold') ? ' · HIGH' : ' · LOW') : '';
    get('sample').textContent = time + volts.toFixed(3) + ' V' + level;
    get('plot').querySelector('line').setAttribute('transform', 'translate(' + (index * 2.5) + ' 0)');
  }
  get('cursor').oninput = readSample;
  get('plot').onclick = evt => {
    if (!capture) return;
    const box = get('plot').getBoundingClientRect();
    get('cursor').value = Math.round(96 * (evt.clientX - box.left) / box.width);
    readSample();
  };
  const points = () => leads.map(input => contacts.find(p => p.key === input.value));
  const number = id => get(id).valueAsNumber;
  function setActive(index) {
    active = index;
    keys.forEach((key,i) => get(key).setAttribute('aria-pressed', String(i === index)));
  }
  function reset() {
    supply = null;
    lastOptions = lastTrace = '';
    setActive(0);
  }
  function solve() {
    const list = sources(state.schematic);
    if (list.length !== 1 || list[0].id !== supply?.id) supply = null;
    return supply ? limitedSupply(state.schematic,state.netInfo,supply.volts,supply.limit)
      : solveSchematic(state.schematic,state.netInfo);
  }
  function populate() {
    const sheet = state.schematic;
    contacts = sheet.components.flatMap(c => getPinWorldCoords(c).map(pin =>
      ({ ...pin, label: c.ref + '.' + pin.pinId, net: state.netInfo.pinToNet[pin.key] })));
    for (const wire of sheet.wires) {
      contacts.push({ ...wire.points[0], key: 'wire:' + wire.id, label: 'Wire ' + wire.id, net: state.netInfo.wireToNet[wire.id] });
    }
    const signature = JSON.stringify(contacts.map(p => [p.key,p.label]));
    if (signature === lastOptions) return;
    const branches = sheet.components.filter(c => !['gnd','netlabel','nc'].includes(c.type));
    const source = sources(sheet)[0];
    const defaults = [contacts.find(p => p.compId === source?.id && p.compId)?.key,
      contacts.find(p => p.net === state.sim.refNetId)?.key];
    leads.forEach((select,i) => {
      const old = lastOptions ? select.value : defaults[i];
      select.replaceChildren(new window.Option('Pick a point',''), ...contacts.map(p => new window.Option(p.label,p.key)));
      select.value = old || '';
      if (select.selectedIndex < 0) select.selectedIndex = 0;
    });
    const branch = get('part'), old = branch.value;
    branch.replaceChildren(...branches.map(c => new window.Option(c.ref,c.id)));
    if (branches.some(c => c.id === old)) branch.value = old;
    lastOptions = signature;
  }
  function mark() {
    svg.querySelectorAll('.eb-tip').forEach(n => n.remove());
    if (state.tool !== 'probe' || get('leads').hidden) return;
    points().forEach((p,i) => {
      if (!p) return;
      const group = document.createElementNS(svg.namespaceURI,'g');
      group.setAttribute('class','eb-tip eb-' + keys[i]);
      group.dataset.lead = i;
      group.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
      const dx = i ? -24 : 24;
      group.innerHTML = `<path d="M0 0 L${dx} -26"/><circle r="6"/><circle cx="${dx}" cy="-26" r="14"/><text x="${dx}" y="-21">${i ? '−' : '+'}</text>`;
      svg.append(group);
    });
  }
  function pick(target, pt) {
    if (mode.value === 'amps') {
      const part = target?.closest('[data-comp-id]');
      if (part) get('part').value = part.dataset.compId;
    } else if (!get('leads').hidden) {
      const wire = target?.closest('[data-wire-id]');
      const near = contacts.filter(p => p.compId && Math.hypot(pt.x-p.x,pt.y-p.y) <= 22)
        .sort((a,b) => Math.hypot(pt.x-a.x,pt.y-a.y)-Math.hypot(pt.x-b.x,pt.y-b.y))[0];
      const key = near?.key || (wire && 'wire:' + wire.dataset.wireId);
      if (!key) return false;
      leads[active].value = key;
      setActive(1-active);
    }
    update();
    return true;
  }

  function display(value,note) {
    get('display').textContent = value;
    get('note').textContent = note;
    const badge = document.getElementById('es-studio-probe-badge');
    badge.hidden = state.tool !== 'probe';
    badge.textContent = value + (supply ? ' · PSU' : '');
  }

  function update() {
    populate();
    const m = mode.value, trace = m === 'scope' || m === 'logic';
    get('leads').hidden = ['amps','supply'].includes(m);
    get('branch').hidden = m !== 'amps';
    get('power').hidden = m !== 'supply';
    get('wave').hidden = !trace;
    get('level').hidden = m !== 'logic';
    get('generator').hidden = get('shape').value === 'dc';
    get('apply').textContent = supply ? 'Disconnect supply' : 'Enable supply';
    get('v').disabled = get('limit').disabled = !!supply;
    mark();
    const [a,b] = points();
    const { sim, schematic } = state;
    document.getElementById('es-studio-probe-badge').hidden = state.tool !== 'probe';
    if (trace) {
      const signature = JSON.stringify([schematic, m, a?.key,b?.key, supply, state.simulating, get('shape').value,number('peak'),number('hz'),number('threshold')]);
      if (lastTrace === signature) return;
      lastTrace = signature;
      capture = null;
      get('cursor-wrap').hidden = true;
      get('plot').replaceChildren();
      get('plot').setAttribute('aria-label','No capture');
    } else lastTrace = '';
    if (!get('leads').hidden && (!a || !b)) return display('—','Pick both terminals using the menus or the drawing.');
    if (m === 'ohms' || m === 'continuity') {
      const r = passiveResistance(schematic,state.netInfo,a.net,b.net);
      const reading = !Number.isFinite(r) ? 'OL' : r >= 1000 ? (r/1000).toFixed(2) + ' kΩ' : r.toFixed(2) + ' Ω';
      return display(m === 'ohms' ? reading : (r <= 10 ? 'PASS' : 'OPEN / HIGH'), (m === 'continuity' ? reading + ' · Pass ≤ 10 Ω. ' : '') + 'Isolated test of wires, resistors and switches. Sources and other devices excluded.');
    }
    if (!state.simulating) return display('Paused','Turn simulation on for live readings.');
    if (!sim.valid) return display('—',sim.error);
    if (m === 'supply') {
      const list = sources(schematic);
      if (list.length !== 1) return display('—','Use a circuit with one battery or rail.');
      const source = list[0], result = sim.compResults[source.id];
      return display(result.voltage.toFixed(3) + ' V', source.ref + ' · ' + (result.current*1000).toFixed(2) + ' mA · ' +
        (supply ? (sim.limited ? 'Current limited' : 'Voltage set') + '. Temporary override, excluded from project files.' : 'Original source. Enable to override it.'));
    }
    if (m === 'amps') {
      const id = get('part').value, current = sim.compResults[id]?.current;
      return display(current == null ? '—' : (current*1000).toFixed(3) + ' mA',
        'Select a part for its simulated branch current. NPN shows collector current.');
    }
    if (trace) return display('Ready','Capture the voltage between red and COM.');
    const v = sim.netVoltages[a.net] - sim.netVoltages[b.net];
    display(v.toFixed(3) + ' V', a.label + ' minus ' + b.label + '. Drag a tip or select a terminal.');
  }

  get('run').onclick = () => {
    const [a,b] = points();
    if (!a || !b || !state.simulating || !state.sim.valid) return;
    const shape = get('shape').value, dc = shape === 'dc', logic = mode.value === 'logic';
    const list = sources(state.schematic);
    if (!dc && list.length !== 1) return display('—','Choose a single-source circuit.');
    for (const id of [...(dc ? [] : ['peak','hz']), ...(logic ? ['threshold'] : [])]) {
      if (!get(id).reportValidity()) return;
    }
    const values = [], cache = new Map();
    for (let i = 0; i <= 96; i++) {
      const t = (i % 48)/48;
      const level = shape === 'square' ? Number(t < .5) : shape === 'triangle' ? 1-Math.abs(2*t-1) : .5-.5*Math.cos(2*Math.PI*t);
      const v = Number((number('peak')*level).toFixed(6));
      if (!dc && !cache.has(v)) cache.set(v, atVoltage(state.schematic,state.netInfo,list[0],v));
      const sample = dc ? state.sim : cache.get(v);
      if (!sample.valid) return display('—',sample.error);
      values.push(sample.netVoltages[a.net] - sample.netVoltages[b.net]);
    }
    const low = Math.min(...values), high = Math.max(...values);
    const bottom = Math.min(0,low), range = Math.max(.01,Math.max(0,high)-bottom);
    const ys = values.map(v => logic ? (v >= number('threshold') ? 16 : 96) : 96-80*(v-bottom)/range);
    const path = ys.map((y,i) => i === 0 ? 'M0 ' + y : (logic ? 'H' + (i*2.5) + 'V' + y : 'L' + (i*2.5) + ' ' + y)).join(' ');
    const label = logic ? Math.round(100*ys.slice(0,-1).filter(y => y === 16).length/96) + '% HIGH' : (high-low).toFixed(3) + ' Vpp';
    const note = low.toFixed(3) + ' to ' + high.toFixed(3) + ' V · ' + (dc ? 'DC' : (2000/number('hz')).toPrecision(3) + ' ms across');
    get('plot').setAttribute('aria-label', label + ', ' + note);
    get('plot').innerHTML = '<path d="' + path + '" fill="none" stroke="#8bf9b7" stroke-width="2"/>';
    const cursor = document.createElementNS(svg.namespaceURI, 'line');
    cursor.setAttribute('y2',112);
    cursor.setAttribute('stroke','#ffce62');
    cursor.setAttribute('stroke-width',1.5);
    get('plot').append(cursor);
    capture = { values, hz: dc ? 0 : number('hz'), logic };
    get('cursor-wrap').hidden = false;
    readSample();
    display(label,note);
  };
  get('apply').onclick = () => {
    if (supply) supply = null;
    else {
      const list = sources(state.schematic);
      if (list.length !== 1 || !state.simulating || !state.sim.valid || !get('v').reportValidity() || !get('limit').reportValidity()) return;
      supply = { id:list[0].id, volts:number('v'), limit:number('limit') };
    }
    onChange();
  };
  for (const id of ['v','limit','peak','hz','threshold']) get(id).required = true;
  for (const id of ['mode','a','b','part','shape','peak','hz','threshold']) get(id).onchange = update;
  keys.forEach((key,i) => get(key).onclick = () => setActive(i));
  get('swap').onclick = () => {
    const [a,b] = leads.map(el => el.value);
    leads[0].value = b;
    leads[1].value = a;
    update();
  };
  get('reset').onclick = () => { lastOptions = ''; setActive(0); update(); };
  return { solve, update, reset, pick, setActive, mark, powered: () => !!supply };
}
