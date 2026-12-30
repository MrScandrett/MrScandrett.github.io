/* Kaleido 8 on the page: the insert, its faceplate and its lights. The sound is kaleido-dsp.js, run by
 * kaleido-worklet.js for playback and export alike. */
(function () {
  'use strict';
  const DSP = window.KaleidoDSP, type = 'browser-kaleido', { ALGORITHMS, GLOBALS, PROGRAMS } = DSP;
  const moduleURL = new URL('kaleido-worklet.js', document.currentScript.src).href, contexts = new WeakMap();
  function prepare(context) {
    if (!contexts.has(context)) {
      const state = { ready: false };
      state.promise = context.audioWorklet ? context.audioWorklet.addModule(moduleURL).then(() => { state.ready = true; }) : Promise.reject(new Error('This browser has no AudioWorklet'));
      state.promise.catch(() => {});
      contexts.set(context, state);
    }
    return contexts.get(context).promise;
  }
  function create(context, params) {
    const input = context.createGain(), output = context.createGain();
    let node, disposed = false, last = null, failed = false;
    function connect() {
      if (disposed) return;
      node = new AudioWorkletNode(context, 'music-lab-kaleido', { outputChannelCount: [2], processorOptions: { params: { ...params } } });
      node.port.onmessage = ({ data }) => { last = data; };
      input.disconnect(); input.connect(node).connect(output);
    }
    input.connect(output);
    if (contexts.get(context)?.ready) connect();
    else prepare(context).then(connect).catch(error => { failed = true; console.warn('Kaleido 8 bypassed', error); });
    return { input, output,
      update(next) { params = next; node?.port.postMessage({ ...next }); },
      meter: () => failed ? { failed } : last,
      dispose() { disposed = true; node?.port.postMessage('dispose'); node?.disconnect(); input.disconnect(); output.disconnect(); } };
  }
  // a1–b6 mean different things in each algorithm, so here they are only numbers; the DSP holds the real limits.
  const start = PROGRAMS[0].params;
  const controls = Object.entries(start).map(([key, value]) => {
    const c = GLOBALS[key];
    return { key, label: c?.label || key, min: c ? c.min : /Type$/.test(key) ? 0 : -1000, max: c ? c.max : /Type$/.test(key) ? 8 : 20000, step: c?.step || .01, value, unit: c?.unit || '' };
  });
  window.AudioEffects.register(type, { name: 'Kaleido 8', format: 'browser', vendor: 'ClassroomOS', cpu: 'medium', locallyHosted: true, offlineSupported: true, controls, create,
    description: 'Two effect engines in one unit. Give each an algorithm (pitch, harmony in key, reverse grains, shimmer reverb, band echoes, swirl or frequency shift), choose how they connect, and let an LFO or your loudness move any knob.' });

  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const option = (value, name, on) => `<option value="${value}" ${on ? 'selected' : ''}>${esc(name)}</option>`;
  const choice = (key, label, names, value, first = 0) => `<label class="ka-choice"><span>${esc(label)}</span><select data-ka-key="${key}">${names.map((n, i) => option(i + first, n, i + first === value)).join('')}</select></label>`;
  function targets(p) {
    const list = ['Nothing'];
    for (const e of ['a', 'b']) { for (let i = 0; i < 6; i++) list.push(`${e.toUpperCase()} · ${ALGORITHMS[p[e + 'Type']].controls[i]?.label || '(unused)'}`); list.push(`${e.toUpperCase()} · Mix`); }
    return list;
  }
  function face(effect, index, { insertKnob, MK }) {
    if (effect.type !== type) return '';
    const p = DSP.normalize({ ...start, ...effect.params }), definition = window.AudioEffects.registry[type], now = DSP.programOf(p);
    const knob = (key, c) => insertKnob(index, definition, { ...c, key, scale: c.log ? 'log' : 'lin', fmt: c.unit === 'Hz' && c.max > 1000 ? 'hz' : 'plain' }, p);
    const groups = [...new Set(PROGRAMS.map(x => x.group))];
    const engine = e => {
      const a = ALGORITHMS[p[e + 'Type']], E = e.toUpperCase();
      return `<section class="ka-engine" data-ka-engine="${e}" aria-label="Engine ${E}">
        <h4><b>${E}</b>${choice(e + 'Type', `Engine ${E} algorithm`, ALGORITHMS.map(x => x.name), p[e + 'Type'])}<i class="ka-lamp" data-ka-lamp="${e}" aria-hidden="true"></i></h4>
        <p>${esc(a.about)}</p>
        <div class="mc-knobs">${a.controls.map((c, i) => c.names ? choice(e + (i + 1), c.label, c.names, p[e + (i + 1)], c.min) : knob(e + (i + 1), c)).join('')}${a.controls.length ? knob(e + 'Mix', { ...GLOBALS[e + 'Mix'], label: `Mix ${E}`, short: 'Mix' }) : ''}</div></section>`;
    };
    const mover = (key, label, extra) => `<fieldset><legend>${label}</legend>${choice(key + 'To', 'Moves', targets(p), p[key + 'To'])}<div class="mc-knobs">${extra}</div></fieldset>`;
    return `<div class="ka" data-ka-index="${index}">
      <div class="ka-top"><strong>KALEIDO <b>8</b><small>TWO-ENGINE STUDIO EFFECTS</small></strong>
        <div class="ka-screen"><button type="button" data-ka-step="-1" aria-label="Previous program">◀</button>
          <label><span class="sr-only">Program</span><select data-ka-program>${now < 0 ? option(-1, 'Your own settings', true) : ''}${groups.map(g => `<optgroup label="${g}">${PROGRAMS.map((x, i) => x.group === g ? option(i, x.name, i === now) : '').join('')}</optgroup>`).join('')}</select></label>
          <button type="button" data-ka-step="1" aria-label="Next program">▶</button>
          <output data-ka-read aria-live="off">${effect.bypass ? 'Bypassed' : 'Play this channel to see it move'}</output></div>
        <div class="daw-group" role="group" aria-label="How the engines connect">${DSP.ROUTES.map((name, i) => `<button type="button" class="ka-key" data-ka-route="${i}" aria-pressed="${p.route === i}">${name}</button>`).join('')}</div></div>
      <div class="ka-engines">${engine('a')}${engine('b')}</div>
      <div class="ka-movers">${mover('lfo', 'LFO <i class="ka-lamp" data-ka-lamp="lfo" aria-hidden="true"></i>', choice('lfoShape', 'Shape', DSP.LFO_SHAPES, p.lfoShape) + knob('lfoRate', { ...GLOBALS.lfoRate, short: 'Rate' }) + knob('lfoDepth', { ...GLOBALS.lfoDepth, short: 'Depth' }))}
        ${mover('env', 'Your loudness <i class="ka-lamp" data-ka-lamp="loud" aria-hidden="true"></i>', knob('envDepth', { ...GLOBALS.envDepth, short: 'Depth' }))}
        <fieldset><legend>Out</legend><div class="mc-knobs">${knob('level', { ...GLOBALS.level, short: 'Level' })}${MK.knob({ key: 'wet', label: 'Kaleido 8 wet mix', short: 'Mix', min: 0, max: 1, step: .01, def: 1, value: effect.wet ?? 1, fmt: 'pct', size: 'sm', attrs: `data-scope="fxwet" data-fx-i="${index}"` })}</div></fieldset></div>
    </div>`;
  }
  /** A press or a choice on the faceplate. True when it was ours. */
  function handle(el, track, commit, host) {
    const box = el.closest?.('[data-ka-index]');
    if (!box || !track) return false;
    const { kaStep, kaRoute, kaKey } = el.dataset, isProgram = el.hasAttribute('data-ka-program');
    if (kaStep === undefined && kaRoute === undefined && !kaKey && !isProgram) return false;
    if (el.tagName === 'SELECT' && !el.value) return true;
    const index = Number(box.dataset.kaIndex), effect = track.effects?.[index];
    if (effect?.type !== type) return true;
    let p = DSP.normalize({ ...start, ...effect.params }), again;
    if (kaStep !== undefined) { const at = DSP.programOf(p), n = PROGRAMS.length; p = PROGRAMS[at < 0 ? 0 : (at + Number(kaStep) + n) % n].params; again = `[data-ka-step="${kaStep}"]`; }
    else if (isProgram) { p = PROGRAMS[Number(el.value)]?.params || p; again = '[data-ka-program]'; }
    else if (kaRoute !== undefined) { p.route = Number(kaRoute); again = `[data-ka-route="${kaRoute}"]`; }
    else { p = /Type$/.test(kaKey) ? DSP.load(p, kaKey[0], Number(el.value)) : { ...p, [kaKey]: Number(el.value) }; again = `[data-ka-key="${kaKey}"]`; }
    effect.params = { ...p };
    commit();
    host.querySelector(`[data-ka-index="${index}"] ${again}`)?.focus({ preventScroll: true });
    return true;
  }
  function draw(host, track, instances) {
    host.querySelectorAll('[data-ka-index]').forEach(box => {
      const index = Number(box.dataset.kaIndex), effect = track?.effects?.[index];
      const m = !effect?.bypass && instances?.find(item => item.insertIndex === index)?.meter?.();
      const light = (name, v) => { const el = box.querySelector(`[data-ka-lamp="${name}"]`); if (el) el.style.opacity = (.2 + .8 * Math.max(0, Math.min(1, v))).toFixed(2); };
      light('a', m ? m.a * 1.5 : 0); light('b', m ? m.b * 1.5 : 0); light('lfo', m ? (m.lfo + 1) / 2 : 0); light('loud', m ? m.loud : 0);
      const note = m && m.note > 0 ? Math.round(m.note) : 0;
      const words = effect?.bypass ? 'Bypassed' : !m ? 'Play this channel to see it move' : m.failed ? 'This browser can’t run it, so sound passes through' : note ? `Hears ${DSP.KEYS[note % 12]}${Math.floor(note / 12) - 1}` : m.in > .001 ? `In ${(20 * Math.log10(m.in)).toFixed(0).replace('-', '−')} dB` : 'Listening';
      const out = box.querySelector('[data-ka-read]'); if (out.textContent !== words) out.textContent = words;
    });
  }
  window.MusicLabKaleido = { prepare, face, handle, draw };
}());
