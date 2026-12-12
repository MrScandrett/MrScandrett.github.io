const root = document.querySelector('#fl-sec-hearing');
const el = name => root.querySelector('#hearing-' + name);
const value = name => Number(el(name).value);
const buttons = root.querySelectorAll('.hearing-menu button');
for (const button of buttons) {
  button.onclick = () => {
    for (const item of buttons) {
      item.setAttribute('aria-pressed', item === button);
      document.getElementById(item.getAttribute('aria-controls')).hidden = item !== button;
    }
  };
}

const pitches = [250, 500, 1000, 2000, 4000, 8000];
function audiogram() {
  const profile = el('case').selectedIndex;
  const bone = profile >= 2 ? [5, 5, 10, 20, 40, 50] : [5, 5, 5, 5, 5, 5];
  const air = bone.map(level => level + (profile % 2 ? 25 : 0));
  const index = pitches.indexOf(value('pitch'));
  const level = value('level');
  const x = i => 44 + i * 57;
  const y = d => 18 + 2 * d;
  const points = air.map((d,i) => x(i) + ',' + y(d)).join(' ');
  el('chart').innerHTML = `
    <rect x="${x(index)-16}" y="7" width="32" height="180" fill="#134964"/>
    ${[0,20,40,60,80].map(d => `<path d="M30 ${y(d)}H348" stroke="#47627b"/><text x="3" y="${y(d)+4}">${d}</text>`).join('')}
    <path d="M30 ${y(level)}H348" stroke="#fff" stroke-dasharray="3 4"/>
    <polyline points="${points}" stroke="#54e6e0" stroke-width="2" fill="none"/>
    ${pitches.map((f,i) => `<text text-anchor="middle" x="${x(i)}" y="204">${f}</text>
      <circle cx="${x(i)}" cy="${y(air[i])}" r="5" fill="#102339" stroke="#54e6e0" stroke-width="2"/>
      ${i < 5 ? `<path d="M${x(i)-8} ${y(bone[i])-5}l-7 5 7 5" fill="none" stroke="#ffca73" stroke-width="2"/>` : ''}`).join('')}`;
  const response = d => (level >= d ? 'detected' : 'missed') + ' (threshold ' + d + ')';
  el('result').textContent = `${level} dB HL at ${pitches[index]} Hz · Air ${response(air[index])} · Bone ${index < 5 ? response(bone[index]) : 'untested'}`;
}

function health() {
  const db = value('db'), minutes = value('min');
  const reference = 480 * 2 ** ((85-db)/3);
  const dose = 100 * minutes / reference;
  el('dose').value = Math.min(100,dose);
  el('risk').textContent = `${db} dBA × ${minutes} min → ${dose.toFixed(1)}% of the daily reference dose. At this level, 100% takes ${reference} min.`;
}

function water() {
  const distance = value('distance');
  el('wet').style.width = 100 * 343 / 1500 + '%';
  el('arrival').textContent = `${distance} m · Air ${(distance*1000/343).toFixed(2)} ms · Water ${(distance*1000/1500).toFixed(2)} ms`;
}

const animals = [['Human',20,20000],['Dog',64,44000],['Cat',45,64000],['Bat',2000,110000]];
const position = f => 100 * Math.log(f/20) / Math.log(5500);
function species() {
  const hz = Math.round(20 * 5500 ** (value('sweep')/1000));
  const matches = [];
  el('bars').innerHTML = animals.map(([name,low,high]) => {
    const inside = low <= hz && hz <= high;
    if (inside) matches.push(name);
    return `${name} · ${low.toLocaleString()}–${high.toLocaleString()} Hz
      <div class="hearing-track"><i style="margin-left:${position(low)}%;width:${position(high)-position(low)}%;opacity:${inside ? 1 : .35}"></i><b style="left:${position(hz)}%"></b></div>`;
  }).join('');
  el('match').textContent = hz.toLocaleString() + ' Hz · Within range for ' + matches.join(', ');
}

const delay = () => .18 * Math.sin(value('angle') * Math.PI/180) / value('medium');
function timing() {
  const us = delay() * 1e6;
  el('left').style.left = Math.max(0,us)/6 + '%';
  el('right').style.left = Math.max(0,-us)/6 + '%';
  el('delay').textContent = `${value('angle')}° · ${us === 0 ? 'Simultaneous' : us > 0 ? 'Right first' : 'Left first'} · ${Math.abs(us).toFixed(1)} µs apart`;
  el('status').textContent = value('gap') + ' ms gap';
}

let audio;
el('play').onclick = async function () {
  this.disabled = true;
  try {
    audio ??= new AudioContext();
    await audio.resume();
    const start = audio.currentTime + .03;
    const offset = delay();
    const merger = audio.createChannelMerger(2);
    merger.connect(audio.destination);
    for (const channel of [0,1]) {
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.frequency.value = 500;
      osc.connect(gain);
      gain.connect(merger,0,channel);
      const first = start + Math.max(0,channel ? -offset : offset);
      const second = first + .04 + value('gap')/1000;
      for (const t of [first,second]) {
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.035,t+.003);
        gain.gain.setValueAtTime(.035,t+.037);
        gain.gain.linearRampToValueAtTime(0,t+.04);
      }
      osc.start(first);
      osc.stop(second+.041);
    }
    setTimeout(() => { merger.disconnect(); this.disabled = false; }, 350);
  } catch {
    el('status').textContent = 'Audio unavailable. Compare the arrival markers above.';
    this.disabled = false;
  }
};

for (const [panel,update] of Object.entries({test:audiogram, health, water, species, time:timing})) {
  el(panel).addEventListener('input',update);
  update();
}
