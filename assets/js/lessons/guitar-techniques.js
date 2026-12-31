/* guitar-techniques.js: the techniques you can hear (#techniques in the guitar lesson).
 * One card per entry in GuitarGuides.TECHNIQUES (guitar-guides-techniques.js), so the screen and the printed sheet say the same thing. */
(() => {
  'use strict';
  const root = document.getElementById('techniques');
  const G = window.GuitarGuides, T = G && G.TECHNIQUES, A = window.GuitarAudio;
  if (!root || !T || !A) return;
  const list = root.querySelector('.gq-list'), sets = root.querySelector('.gq-sets');
  let playing = null, timer = 0;

  const chains = {};
  // A hand on the string takes away its high sound; a harmonic keeps only part of it.
  function through(fx) {
    if (!fx || !window.AudioKit) return undefined;
    if (!chains[fx]) {
      const c = A.getContext();
      if (!c) return undefined;
      const f = c.createBiquadFilter(), level = c.createGain();
      f.type = fx === 'squeal' ? 'highpass' : 'lowpass';
      f.frequency.value = { mute: 480, dead: 900, bell: 1500, squeal: 900 }[fx];
      level.gain.value = { mute: 1.7, dead: 1.3, bell: 1, squeal: 0.9 }[fx];
      f.connect(level).connect(window.AudioKit.output());
      chains[fx] = f;
    }
    return chains[fx];
  }
  function sound(events) {
    events.forEach(n => {
      const midi = G.midi(n.s, n.f || 0) + (n.fx === 'squeal' ? 24 : 0);
      A.pluck(440 * Math.pow(2, (midi - 69) / 12), {
        delay: 0.05 + n.t, duration: n.d, gain: n.g == null ? 0.32 : n.g, destination: through(n.fx),
        settings: n.d < 0.2 ? { release: 0.05 } : undefined,
        onVoice: (n.to || n.vib) && ((voice, at) => {
          let from = 0;
          (n.to || []).forEach(([when, to, takes]) => {
            const steps = takes ? Math.ceil(takes / 0.02) : 1;
            for (let i = 1; i <= steps; i++) voice.glide(midi + from + (to - from) * i / steps, at + when + takes * i / steps, takes ? 0.012 : 0.004);
            from = to;
          });
          // About five and a half wobbles a second. A pushed string only ever goes up.
          if (n.vib) for (let s = 0; n.vib + s < n.d; s += 0.02) voice.glide(midi + 0.25 * (1 - Math.cos(2 * Math.PI * 5.5 * s)), at + n.vib + s, 0.01);
        })
      });
    });
  }
  function reset() {
    clearTimeout(timer);
    if (playing) playing.classList.remove('is-playing');
    playing = null;
  }
  function play(button, events) {
    const again = playing === button;
    window.dispatchEvent(new Event('guitar-studio-stop'));
    A.stop();
    reset();
    if (again) return;
    playing = button;
    button.classList.add('is-playing');
    sound(events);
    timer = setTimeout(reset, (Math.max(...events.map(n => n.t + n.d)) + 0.3) * 1000);
  }
  if (window.AudioKit) window.AudioKit.onStop(reset);

  function button(text, label, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', () => onClick(b));
    return b;
  }
  T.LIST.forEach(t => {
    const card = document.createElement('li');
    card.className = 'gq-card';
    card.dataset.set = t.set;
    // Our own strings, with entities such as &lt; in the signs.
    card.innerHTML = `<h3>${t.name}${t.sign ? ` <span class="gq-sign">${t.sign}</span>` : ''}</h3><div class="gq-paper" data-night-keep>${T.mini(t)}</div><p>${t.what}</p><p class="gq-tip">${t.how}</p>`;
    const row = document.createElement('div');
    row.className = 'gq-play';
    row.append(button('▶ Hear it', `Hear it: ${t.name}`, b => play(b, t.play)));
    if (t.plain) row.append(button('Plain', `Plain: the ${t.name.toLowerCase()} notes picked one by one`, b => play(b, T.plain(t))));
    card.append(row);
    list.append(card);
  });
  ['All', ...T.SETS].forEach((name, i) => {
    const b = button(name, '', () => {
      sets.querySelectorAll('button').forEach(o => o.setAttribute('aria-pressed', String(o === b)));
      list.querySelectorAll('.gq-card').forEach(c => { c.hidden = i > 0 && Number(c.dataset.set) !== i - 1; });
    });
    b.setAttribute('aria-pressed', String(!i));
    sets.append(b);
  });
})();
