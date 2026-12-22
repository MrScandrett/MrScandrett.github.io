/* fair-test-lab.js: draws the Scientific Investigation Lab. The rules live in fair-test-model.js. */
(function () {
  'use strict';
  const M = window.FairTestModel;
  const $ = id => document.getElementById(id);
  const bench = $('ft-bench');
  if (!M || !bench) return;

  const PAPER = { white: '#ffffff', red: '#e5484d', blue: '#3b82f6', yellow: '#facc15' };
  const GROUND = 336, PX_PER_M = 100;
  const state = {
    question: 'wing',
    a: { ...M.START }, b: { ...M.START },
    times: { a: [], b: [] },
    flight: null
  };
  const seconds = t => t.toFixed(2) + ' s';
  const el = (tag, props, ...kids) => {
    const node = Object.assign(document.createElement(tag), props || {});
    node.append(...kids);
    return node;
  };

  /* ---- plan ---- */
  function buildPlan() {
    for (const v of M.VARIABLES) {
      const row = el('tr', { id: 'ft-row-' + v.id }, el('th', { scope: 'row', textContent: v.name }));
      for (const side of ['a', 'b']) {
        const select = el('select', { id: `ft-${side}-${v.id}`, ariaLabel: `${v.name}, whirligig ${side.toUpperCase()}` });
        for (const value of v.values) select.append(el('option', { value: String(value), textContent: v.label(value) }));
        select.value = String(state[side][v.id]);
        select.addEventListener('change', () => {
          state[side][v.id] = v.values.find(value => String(value) === select.value);
          clearData('New plan, so the old results were cleared.');
          drawPlan();
        });
        row.append(el('td', {}, select));
      }
      $('ft-plan-body').append(row);
    }
  }
  function drawPlan() {
    const changed = M.differences(state.a, state.b);
    for (const v of M.VARIABLES) $('ft-row-' + v.id).classList.toggle('is-changed', changed.includes(v.id));
    $('ft-plan-status').textContent = changed.length
      ? `Different between A and B: ${changed.map(id => M.variable(id).name.toLowerCase()).join(', ')}.`
      : 'A and B are the same right now.';
    placeFlyers(0, 0);
  }

  /* ---- the drop ---- */
  function placeFlyers(fa, fb, spin = 0.35) {
    for (const [side, fraction, x] of [['a', fa, 95], ['b', fb, 225]]) {
      const s = state[side];
      const y = GROUND - s.height * PX_PER_M * (1 - fraction);
      const span = s.wing * 4 * Math.cos(fraction >= 1 ? 0.35 : spin);
      const g = $('ft-flyer-' + side);
      g.setAttribute('transform', `translate(${x} ${y.toFixed(1)})`);
      g.querySelector('.ft-wings').setAttribute('d', `M0 -24 L${span.toFixed(1)} -34 L${span.toFixed(1)} -23 Z M0 -24 L${(-span).toFixed(1)} -34 L${(-span).toFixed(1)} -23 Z`);
      g.querySelector('.ft-body').setAttribute('d', 'M-6 -24 H6 V0 H-6 Z');
      g.style.fill = PAPER[s.colour];
      g.querySelector('.ft-clips').textContent = '•'.repeat(s.clips);
      $('ft-line-' + side).setAttribute('y1', GROUND - s.height * PX_PER_M);
    }
  }
  function record(times) {
    for (const [ta, tb] of times) { state.times.a.push(ta); state.times.b.push(tb); }
    drawResults();
  }
  const oneDrop = () => [M.drop(state.a, Math.random), M.drop(state.b, Math.random)];

  function run(count) {
    if (state.flight) return;
    const times = Array.from({ length: count }, oneDrop);
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clearVerdict();
    if (!window.SimKit || calm) {
      placeFlyers(1, 1);
      record(times);
      return;
    }
    const speed = count > 1 ? 2.5 : 1;
    const end = Math.max(M.trueTime(state.a), M.trueTime(state.b)) + 0.1;
    let t = 0;
    setBusy(true);
    state.flight = window.SimKit.loop(dt => {
      t += dt * speed;
      placeFlyers(M.fallen(state.a, t), M.fallen(state.b, t), t * 22);
      if (t < end) return;
      stopFlight();
      placeFlyers(1, 1);
      record(times);
    }, { el: $('ft-stage'), maxDt: 0.05 });
  }
  function setBusy(busy) { for (const id of ['ft-drop', 'ft-drop5']) $(id).setAttribute('aria-disabled', String(busy)); }
  function stopFlight() {
    if (state.flight) state.flight.stop();
    state.flight = null;
    setBusy(false);
  }

  /* ---- results ---- */
  function drawResults(message) {
    const { a, b } = state.times;
    const all = [...a, ...b];
    const low = all.length ? Math.floor(Math.min(...all) * 5 - 0.5) / 5 : 0;
    const high = all.length ? Math.ceil(Math.max(...all) * 5 + 0.5) / 5 : 3;
    const at = t => `${((t - low) / (high - low) * 100).toFixed(2)}%`;
    for (const side of ['a', 'b']) {
      const list = state.times[side];
      const track = $('ft-dots-' + side);
      track.replaceChildren(...list.map((t, i) => {
        const dot = el('span', { className: 'ft-dot' });
        dot.style.left = at(t);
        dot.style.top = `${30 + (i % 3) * 20}%`;
        return dot;
      }));
      if (list.length) {
        const bar = el('span', { className: 'ft-mean' });
        bar.style.left = at(M.mean(list));
        track.append(bar);
      }
      $('ft-avg-' + side).textContent = list.length ? seconds(M.mean(list)) : '–';
      $('ft-list-' + side).textContent = list.length ? list.map(t => t.toFixed(2)).join(', ') : 'none yet';
    }
    $('ft-axis-low').textContent = seconds(low);
    $('ft-axis-high').textContent = seconds(high);
    const c = M.compare(a, b);
    let text = message || 'No drops yet.';
    if (c.n === 1) text = '1 drop each. Would you trust it?';
    else if (c.n > 1) text = `${c.n} drops each. The averages are ${seconds(Math.abs(c.gap))} apart. Luck alone could easily make a gap of up to about ${seconds(c.needed)}.`;
    $('ft-results-status').textContent = text;
  }
  function clearData(message) {
    stopFlight();
    state.times = { a: [], b: [] };
    clearVerdict();
    drawResults(message);
  }

  /* ---- conclusion ---- */
  function clearVerdict() {
    const box = $('ft-verdict');
    box.textContent = 'Choose the claim that your results support.';
    box.removeAttribute('data-tone');
    for (const button of bench.querySelectorAll('[data-claim]')) button.setAttribute('aria-pressed', 'false');
  }
  function claim(button) {
    if (state.flight) return;
    for (const other of bench.querySelectorAll('[data-claim]')) other.setAttribute('aria-pressed', String(other === button));
    const verdict = M.judge(state.question, state.a, state.b, state.times.a, state.times.b, button.dataset.claim);
    $('ft-verdict').textContent = verdict.text;
    $('ft-verdict').dataset.tone = verdict.ok ? 'good' : 'fix';
  }

  /* ---- spot the flaw ---- */
  function buildCases() {
    M.CASES.forEach((item, index) => {
      const answer = el('p', { className: 'ft-answer', id: `ft-answer-${index}` });
      answer.setAttribute('role', 'status');
      const select = el('select', { id: `ft-case-${index}` }, el('option', { value: '', textContent: 'Choose…' }));
      for (const [id, label] of Object.entries(M.FLAWS)) select.append(el('option', { value: id, textContent: label }));
      select.addEventListener('change', () => {
        const right = select.value === item.flaw;
        answer.dataset.tone = right ? 'good' : 'fix';
        answer.textContent = !select.value ? '' : right ? `Yes. ${item.why}` : 'Not the main problem here. Read it again: what changed, how often, and compared with what?';
      });
      $('ft-cases').append(el('li', { className: 'ft-card' },
        el('h3', { textContent: item.title }), el('p', { textContent: item.text }),
        el('label', { htmlFor: select.id, textContent: 'What is wrong with this test?' }), select, answer));
    });
  }

  buildPlan();
  buildCases();
  for (const radio of bench.querySelectorAll('input[name="ft-question"]')) {
    radio.addEventListener('change', () => { state.question = radio.value; clearVerdict(); });
  }
  $('ft-drop').addEventListener('click', () => run(1));
  $('ft-drop5').addEventListener('click', () => run(5));
  $('ft-clear').addEventListener('click', () => clearData());
  for (const button of bench.querySelectorAll('[data-claim]')) button.addEventListener('click', () => claim(button));
  drawPlan();
  drawResults();
  clearVerdict();
})();
