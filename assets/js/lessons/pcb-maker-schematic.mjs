import { getAllPads, getPadWorldCoords } from './pcb-maker-engine.js';

// The board's netlist is the schematic. Never merge two named nets implicitly.
export function connectPins(board, a, b, beforeChange) {
  if (a.compId === b.compId && a.padNum === b.padNum) return '';
  if (a.net && b.net && a.net !== b.net) throw new Error('Different nets. Disconnect one pin first.');
  if (a.net && a.net === b.net) return a.net;
  let name = a.net || b.net;
  if (!name) {
    const used = new Set([...getAllPads(board), ...board.traces, ...board.vias].map(p => p.net));
    let i = 1;
    while (used.has('N' + i)) i++;
    name = 'N' + i;
  }
  beforeChange();
  for (const pin of [a, b]) {
    const part = board.components.find(c => c.id === pin.compId);
    (part.padNets ||= {})[pin.padNum] = name;
  }
  return name;
}

const drawings = {
  r: 'M0 52H32l6 -11 10 22 10 -22 10 22 10 -22 10 22 6 -11H128',
  c: 'M0 52H58 M58 34V70 M70 34V70 M70 52H128',
  led: 'M0 52H50V38L76 52 50 66V52 M76 37V67 M76 52H128 M65 33l12 -12m-6 0h6v6 M79 34l12 -12m-6 0h6v6',
  sw: 'M0 36H22V68H0 M22 52H42 M86 52H106 M128 36H106V68H128',
  jst: 'M0 52H58 M58 41V63 M70 32V72 M70 52H128 M38 30h10 M80 30h10m-5 -5v10',
  screw: 'M0 52H43m42 0H128 M43 43a9 9 0 1 0 .01 0 M85 43a9 9 0 1 0 .01 0',
};
const pitch = 32;
function symbolType(part) {
  const type = part.type.split('_')[0];
  if (type === 'jst' && !/lipo|battery/i.test(part.value)) return 'screw';
  return Object.hasOwn(drawings,type) ? type : '';
}
function symbolGraphic(type, svgEl) {
  const graphic = svgEl('svg', { viewBox:'0 0 128 104', 'aria-hidden':'true' });
  if (type === 'led') graphic.append(svgEl('circle',{class:'lamp',cx:63,cy:52,r:21}));
  graphic.append(svgEl('path',{d:drawings[type]}));
  if (type === 'sw') {
    graphic.append(svgEl('path',{class:'blade', d:'M42 52L86 30'}));
    for (const cx of [42,86]) graphic.append(svgEl('circle',{cx,cy:52,r:3,fill:'white'}));
  }
  if (type === 'r' || type === 'led') {
    graphic.append(svgEl('path',{class:'flow',d:'M3 52H31 M97 52H125'}));
  }
  return graphic;
}

// The starter badge reads from its supply through the switch into parallel branches.
const badge = { j1:[64,176], sw1:[256,176], r1:[464,80], d1:[672,80], r2:[464,272], d2:[672,272] };
const snap = n => Math.min(30000, Math.max(16, Math.round(n / 8) * 8));

export function mountSheet({ afterRender, stage, getBoard, beforeChange, refresh, select, status, el, svgEl }) {
  const paper = stage.querySelector('.pcb-paper');
  const area = stage.querySelector('.pcb-sheet-scroll');
  const hint = stage.querySelector('output');
  const detach = stage.querySelector('[data-detach]');
  const cancel = stage.querySelector('[data-cancel]');
  const wires = svgEl('svg', { 'aria-hidden': 'true' });
  let start, blocks = [], scale = 1, w, h;

  function zoom(value) {
    scale = Math.min(2, Math.max(.1, value || Math.min(1, area.clientWidth / w, area.clientHeight / h)));
    paper.style.zoom = String(scale);
    document.getElementById('pcb-scale').textContent = Math.round(scale * 100) + '%';
  }

  function draw() {
    const nets = new Map();
    w = 300; h = 200;
    const obstacles = [];
    for (const { pos, pins, box, type, width } of blocks) {
      box.style.left = pos.x + 'px';
      box.style.top = pos.y + 'px';
      const height = type ? 104 : 40 + pins.length * pitch;
      obstacles.push({left:pos.x+1, right:pos.x+width-1, top:pos.y, bottom:pos.y+height});
      w = Math.max(w, pos.x + width + 64);
      h = Math.max(h, pos.y + height + 56);
      pins.forEach((pin, i) => {
        if (!pin.net) return;
        const left = type === 'jst' ? i === 1 : type && i < pins.length / 2;
        const x = pos.x + (left ? 0 : width);
        const y = pos.y + (type === 'sw' ? 36 + (i%2)*32 : type ? 52 : 56 + i*pitch);
        if (!nets.has(pin.net)) nets.set(pin.net, []);
        nets.get(pin.net).push({x,y,dir:left ? -1 : 1});
      });
    }
    paper.style.width = w + 'px';
    paper.style.height = h + 'px';
    wires.replaceChildren();
    const clear = path => path.slice(1).every(([x,y],i) => {
      const [a,b] = path[i];
      return !obstacles.some(o => Math.max(x,a)>=o.left && Math.min(x,a)<=o.right &&
        Math.max(y,b)>=o.top && Math.min(y,b)<=o.bottom);
    });
    let lane = 0;
    for (const [net, points] of nets) {
      if (points.length < 2) continue;
      const active = net === start?.net;
      const group = svgEl('g', { 'data-bus':net, stroke: active ? '#ba5100' : '#14786d', 'stroke-width': active ? 3 : 2, fill: 'none', opacity: start && !active ? .18 : 1 });
      const line = path => group.append(svgEl('polyline',{points:path.map(p=>p.join(',')).join(' ')}));
      const dot = (x,y) => group.append(svgEl('circle',{cx:x,cy:y,r:3,fill:active?'#ba5100':'#14786d'}));
      const ys = points.map(p=>p.y);
      const min = Math.min(...ys), max = Math.max(...ys);
      const right = Math.max(...points.filter(p=>p.dir>0).map(p=>p.x));
      const left = Math.min(...points.filter(p=>p.dir<0).map(p=>p.x));
      const off = 20 + (lane++ % 5)*6;
      const trunk = !Number.isFinite(left) ? right+off : !Number.isFinite(right) ? left-off : (right+left)/2;
      const spine = [[trunk,min],[trunk,max]];
      const taps = points.map(p=>[[p.x,p.y],[trunk,p.y]]);
      if (left > right && trunk >= 0 && trunk <= w && clear(spine) && taps.every(clear)) {
        line(spine);
        taps.forEach(line);
        for (const y of new Set(ys)) if (y !== min && y !== max) dot(trunk,y);
      } else {
        // Route around the outside of the drawing. If a symbol blocks the
        // escape, retain matching terminal labels instead of crossing it.
        const rail = /^(GND|0V)$/i.test(net) ? h-off : off;
        const paths = points.map(p=>[[p.x,p.y],[p.x+p.dir*off,p.y],[p.x+p.dir*off,rail]]);
        const ends = paths.map(p=>p[2][0]);
        const bus = [[Math.min(...ends),rail],[Math.max(...ends),rail]];
        if (paths.every(clear) && clear(bus)) {
          line(bus);
          paths.forEach(line);
          for (const x of new Set(ends)) if (x>bus[0][0] && x<bus[1][0]) dot(x,rail);
        }
      }
      wires.append(group);
    }
  }

  function reset() {
    start = null;
    detach.disabled = cancel.disabled = true;
    hint.textContent = 'Drag a symbol to move it. Select two terminals to wire.';
    paper.querySelectorAll('.hot').forEach(b => b.classList.remove('hot'));
    draw();
  }
  cancel.onclick = reset;
  detach.onclick = () => {
    if (!start?.net) return;
    const part = getBoard().components.find(c => c.id === start.compId);
    beforeChange();
    (part.padNets ||= {})[start.padNum] = '';
    select(part, '');
    refresh();
    hint.textContent = 'Pin disconnected. Check existing copper in 2D.';
  };

  function tap(part, pin, button) {
    if (!start) {
      start = pin;
      select(part, pin.net);
      cancel.disabled = false;
      detach.disabled = !pin.net;
      hint.textContent = part.ref + '.' + pin.padNum + (pin.net ? ' · ' + pin.net : '') + ' → choose another pin';
      for (const b of paper.querySelectorAll('[data-wire]')) {
        b.classList.toggle('hot', b === button || Boolean(pin.net && pin.net === b.dataset.wire));
      }
      draw();
      return;
    }
    try {
      const name = connectPins(getBoard(), start, pin, beforeChange);
      if (!name) return reset();
      select(part, name);
      refresh();
      hint.textContent = name + ' connected. Route physical copper in 2D.';
    } catch (error) {
      reset();
      hint.textContent = error.message;
    }
  }

  stage.closest('#pcb-studio').querySelector('[data-arrange]').onclick = () => {
    beforeChange();
    for (const part of getBoard().components) delete part.sheet;
    refresh();
    zoom(0);
    area.scrollTop = area.scrollLeft = 0;
  };

  function render() {
    if (stage.hidden) return;
    paper.replaceChildren(wires);
    blocks = [];
    const isBadge = getBoard().components.some(c=>c.id==='sw1' && c.value==='GLOW') &&
      Object.keys(badge).every(id=>getBoard().components.some(c=>c.id===id));
    const columns = isBadge ? [440,440,440] : [64, 64, 64];
    for (const c of getBoard().components) {
      if (!c.sheet) continue;
      for (let i = 0; i < columns.length; i++) {
        if (Math.abs(24 + i * 264 - c.sheet.x) < 220) {
          columns[i] = Math.max(columns[i], c.sheet.y + 120 + getPadWorldCoords(c).length * pitch);
        }
      }
    }
    for (const part of getBoard().components) {
      const pins = getPadWorldCoords(part).filter(p => p.shape !== 'npth');
      if (!pins.length) continue;
      const col = columns.indexOf(Math.min(...columns));
      const type = symbolType(part);
      const width = type ? 128 : 194;
      const initial = isBadge && Object.hasOwn(badge,part.id) ? badge[part.id] : null;
      const pos = part.sheet ? { ...part.sheet } : initial ? {x:initial[0],y:initial[1]} : { x: 48 + col*264, y:columns[col] };
      if (!part.sheet && !initial) columns[col] += (type ? 104 : 40 + pins.length*pitch) + 80;
      const box = el('div', { className: 'pcb-symbol' + (type ? ' is-glyph' : ''), 'data-id': part.id, 'data-kind':type });
      const title = part.ref + ' · ' + (part.value || part.type);
      const head = el('button', { type:'button', title, 'aria-label':'Inspect or move ' + title });
      if (type) {
        head.append(el('b',{textContent:title}),symbolGraphic(type,svgEl),el('em',{className:'dc-reading'}));
        box.style.setProperty('--lamp', /blue/i.test(part.value) ? '#1986ff' : /green/i.test(part.value) ? '#15ba63' : '#ff4139');
      } else head.textContent = title;
      head.onclick = () => { reset(); select(part, ''); };
      function commitPosition() {
        beforeChange();
        for (const b of blocks) b.part.sheet = { ...b.pos };
        refresh();
        status('Moved ' + part.ref + ' on the schematic. PCB coordinates unchanged.');
      }
      head.onkeydown = e => {
        const delta = {ArrowLeft: [-8,0], ArrowRight: [8,0], ArrowUp: [0,-8], ArrowDown: [0,8]}[e.key];
        if (!delta) return;
        e.preventDefault();
        pos.x = snap(pos.x + delta[0]);
        pos.y = Math.max(64, snap(pos.y + delta[1]));
        commitPosition();
        blocks.find(b => b.part === part)?.box.firstChild.focus();
      };
      let drag;
      head.onpointerdown = e => {
        if (e.button !== 0) return;
        head.setPointerCapture(e.pointerId);
        drag = { x: e.clientX, y: e.clientY, origin: { ...pos } };
      };
      head.onpointermove = e => {
        if (!drag) return;
        pos.x = snap(drag.origin.x + (e.clientX - drag.x) / scale);
        pos.y = Math.max(64, snap(drag.origin.y + (e.clientY - drag.y) / scale));
        draw();
      };
      head.onpointercancel = () => { drag = null; render(); };
      head.onpointerup = () => {
        if (!drag) return;
        const moved = pos.x !== drag.origin.x || pos.y !== drag.origin.y;
        drag = null;
        if (moved) commitPosition();
      };
      box.append(head);
      for (const pin of pins) {
        const label = String(pin.padNum) === pin.name ? pin.name : pin.padNum + ' ' + pin.name;
        const button = el('button', { type: 'button', 'data-wire': pin.net, title: part.ref + ' · ' + label + ' · ' + (pin.net || 'Open') },
          [el('span', { textContent: label }), el('strong', { textContent: pin.net || 'Open' })]);
        button.setAttribute('aria-label',button.title);
        if (type) {
          const i = pins.indexOf(pin);
          button.classList.add((type === 'jst' ? i === 1 : i < pins.length/2) ? 'west' : 'east');
          button.style.top = (type==='sw' ? 36 + (i%2)*32 : 52) + 'px';
          button.firstChild.textContent = pin.net || 'Open';
          button.lastChild.textContent = type === 'led' ? pin.name : '';
        }
        button.onclick = () => tap(part, pin, button);
        box.append(button);
      }
      blocks.push({ part, pos, pins, box, type, width });
      paper.append(box);
    }
    reset();
    zoom(scale);
    afterRender?.();
  }
  return { render, reset, zoomBy: factor => zoom(scale * factor), fit: () => zoom(0),
    reveal: () => blocks.at(-1)?.box.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }) };
}
