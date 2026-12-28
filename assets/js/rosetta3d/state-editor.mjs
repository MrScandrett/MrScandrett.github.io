import { STATES, TRIGGERS, transitionSettings } from './animation-graph.mjs';

const hints = {
  ground: 'On the ground, speed blends standing, walking and running.',
  jump: 'Take off or rise. The jump clip also covers falling when there is no fall clip.',
  fall: 'Descend past the fall speed. With no jump clip, falling covers the whole jump.',
  land: 'Hit the ground hard enough and move slowly enough for a landing pose.',
  crouch: 'Hold C. Speed selects the crouch or crouch walk clip.',
  swim: 'Enter deep water in a level with water.'
};

export function createStateEditor(anim, persist) {
  const $ = key => document.getElementById('gs-' + key);
  const from = $('from'), to = $('to'), time = $('edge-time'), last = $('last-edge');
  const nodes = {}, inputs = {};
  let graph, previous, previousEdge;
  const edge = () => from.value + '-' + to.value;
  const describe = (a,b) => STATES[a] + ' → ' + STATES[b];
  function select(a,b) {
    from.value = a; to.value = b; refresh();
  }
  for (const [id, label] of Object.entries(STATES)) {
    from.add(new Option(label,id)); to.add(new Option(label,id));
    const node = document.createElement('button');
    node.type = 'button'; node.textContent = label;
    node.onclick = () => select(from.value === id ? to.value : from.value, id);
    $('states').append(node); nodes[id] = node;
  }
  from.onchange = () => {
    if (from.value === to.value) to.value = from.value === 'ground' ? 'jump' : 'ground';
    refresh();
  };
  to.onchange = () => {
    if (from.value === to.value) from.value = to.value === 'ground' ? 'jump' : 'ground';
    refresh();
  };
  last.onclick = () => { if (graph?.lastTransition) select(...graph.lastTransition); };
  for (const [id, [label,min,max,step]] of Object.entries(TRIGGERS)) {
    const row = document.createElement('label'), input = document.createElement('input');
    row.className = 'gs-num';
    const name = document.createElement('span'); name.textContent = label;
    Object.assign(input, { type:'number',min,max,step,required:true });
    input.onchange = () => {
      if (input.reportValidity()) { anim.transitions[id] = input.valueAsNumber; persist(); }
      input.value = anim.transitions[id];
    };
    inputs[id] = input; row.append(name,input); $('triggers').append(row);
  }
  time.oninput = () => { anim.transitions.fades[edge()] = time.valueAsNumber; refresh(); persist(); };
  $('edge-clear').onclick = () => { delete anim.transitions.fades[edge()]; refresh(); persist(); };
  $('machine-reset').onclick = () => { anim.transitions = transitionSettings(); refresh(); persist(); };
  function hint() {
    const key = to.value, clips = graph?.clips;
    const missing = clips && key !== 'ground' && !clips[key] && !(key === 'crouch' && clips.crouchWalk);
    $('state-hint').textContent = hints[key] + (missing ? ' No clip assigned. Open Choose clips below to enable this state.' : '');
  }
  function refresh() {
    const fades = anim.transitions.fades, custom = Object.hasOwn(fades,edge());
    const seconds = custom ? fades[edge()] : anim.fade;
    time.value = seconds; time.setAttribute('value',seconds);
    $('edge-out').textContent = seconds.toFixed(2) + ' s' + (custom ? '' : ' · global');
    $('edge-clear').disabled = !custom;
    for (const [key,node] of Object.entries(nodes)) node.setAttribute('aria-pressed', String(key === to.value));
    for (const [id,input] of Object.entries(inputs)) input.value = anim.transitions[id];
    $('edge-list').replaceChildren(...Object.entries(fades).map(([key,value]) => {
      const pair = key.split('-'), button = document.createElement('button');
      button.type = 'button'; button.textContent = describe(...pair) + ' · ' + value.toFixed(2) + ' s';
      button.onclick = () => { select(...pair); time.focus(); };
      return button;
    }));
    hint();
  }
  function update(next) {
    if (graph !== next) { graph = next; previous = null; previousEdge = null; hint(); }
    if (previous === next.layer && previousEdge === next.lastTransition) return;
    previous = next.layer; previousEdge = next.lastTransition;
    for (const [id,node] of Object.entries(nodes)) {
      node.setAttribute('aria-current', String(id === previous));
      node.textContent = (id === previous ? '● ' : '') + STATES[id];
    }
    last.disabled = !previousEdge;
    last.textContent = previousEdge ? 'Edit last · ' + describe(...previousEdge) : 'Move to see a transition';
  }
  select('ground','jump');
  return { refresh, update };
}
