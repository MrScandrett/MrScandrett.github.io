(() => {
  'use strict';

  const M = window.RhythmValuesModel;
  if (!M) return;

  const $ = id => document.getElementById(id);

  const NAMES = M.NOTE_VALUES.map(v => v.name);
  const NOTE_GLYPHS = M.NOTE_VALUES.map(v => v.noteGlyph);
  const REST_GLYPHS = M.NOTE_VALUES.map(v => v.restGlyph);
  const ROW_SHAPES = M.NOTE_VALUES.map(v => v.noteShape);
  const REST_SHAPES = M.NOTE_VALUES.map(v => v.restShape);

  const TABS = ['pyramid', 'builder', 'meter', 'dots', 'grooves', 'echo'];
  const PLAY_LABELS = {
    pyramid: '▶ Hear row',
    builder: '▶ Hear bar',
    meter: '▶ Hear 2 bars',
    dots: '▶ Listen',
    grooves: '▶ Play 4 bars',
    echo: '▶ Start round'
  };

  let activeTab = 'pyramid';
  let row = 2;
  let showRests = false;
  let countSystem = 'numbers';
  let fallbackCtx = null;
  let origin = 0;
  let beat = 60 / 84;
  let frame = 0;
  let round = null;
  let version = 0;
  let inStop = false;
  let echoStreak = 0;
  let customEchoPattern = null;
  let customEchoItems = null;

  const dots = [...document.querySelectorAll('.meter i')];
  const tapTimes = [];

  try {
    const savedSys = localStorage.getItem('rv-count-system-v1');
    if (savedSys && ['numbers', 'takadimi', 'kodaly'].includes(savedSys)) {
      countSystem = savedSys;
    }
  } catch (_e) { /* storage unavailable */ }

  function setStatus(text) {
    const el = $('rv-status');
    if (el) el.textContent = text;
  }

  function updatePlayButtons(playing) {
    const playBtn = $('rv-play');
    const stopBtn = $('rv-stop');
    if (playBtn) {
      playBtn.textContent = playing ? '■ Stop' : PLAY_LABELS[activeTab];
      playBtn.setAttribute('aria-pressed', String(playing));
    }
    if (stopBtn) stopBtn.hidden = !playing;
  }

  function clearPlayheads() {
    document.querySelectorAll('.rv-playhead').forEach(head => head.classList.remove('is-active'));
  }

  function setPlayhead(figureId, beatPos, totalBeats) {
    const figure = $(figureId);
    if (!figure) return;
    const wrap = figure.closest('.rv-score-wrap');
    const head = wrap?.querySelector('.rv-playhead');
    const img = figure.querySelector('img');
    if (!head || !img || !img.clientWidth) return;
    const startPct = Number(figure.dataset.playStart || 12) / 100;
    const endPct = Number(figure.dataset.playEnd || 96) / 100;
    const frac = Math.max(0, Math.min(1, beatPos / Math.max(0.25, totalBeats)));
    const x = img.offsetLeft + (startPct + frac * (endPct - startPct)) * img.clientWidth;
    head.style.left = `${x.toFixed(1)}px`;
    head.style.top = `${img.offsetTop}px`;
    head.style.height = `${Math.max(24, img.clientHeight)}px`;
    head.classList.add('is-active');
  }

  function stop() {
    if (inStop) return;
    inStop = true;
    version++;
    cancelAnimationFrame(frame);
    frame = 0;
    document.querySelectorAll('.current').forEach(cell => cell.classList.remove('current'));
    document.querySelectorAll('.lit, .is-lit').forEach(cell => cell.classList.remove('lit', 'is-lit'));
    clearPlayheads();
    if (window.AudioKit) {
      try { AudioKit.stopAll(); } catch (_e) { /* safe stop */ }
    }
    if (round) {
      if ($('result')) $('result').textContent = 'Round stopped.';
      if ($('echo-phase')) $('echo-phase').textContent = 'Stopped';
      round = null;
    }
    if ($('pad')) $('pad').disabled = true;
    dots.forEach(dot => dot.classList.remove('on'));
    updatePlayButtons(false);
    inStop = false;
  }

  if (window.AudioKit && AudioKit.onStop) {
    AudioKit.onStop(() => {
      if (!inStop) stop();
    });
  }

  async function begin(customBpm = null) {
    stop();
    const token = version;
    let ctx = null;
    if (window.AudioKit && AudioKit.available()) {
      ctx = AudioKit.context();
      await AudioKit.resume();
    } else {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        fallbackCtx ||= new AC();
        if (fallbackCtx.state === 'suspended') await fallbackCtx.resume();
        ctx = fallbackCtx;
      }
    }
    if (token !== version || !ctx) return null;
    origin = ctx.currentTime + 0.12;
    const bpm = customBpm || Number($('tempo')?.value || 84);
    beat = 60 / bpm;
    updatePlayButtons(true);
    return { ctx, token };
  }

  function oscFallback(ctx, start, durSec, pitch, level, type = 'triangle') {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.value = pitch;
    env.gain.setValueAtTime(0.001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.002, level), start + 0.006);
    env.gain.exponentialRampToValueAtTime(0.001, start + Math.max(0.03, durSec));
    osc.connect(env).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + Math.max(0.04, durSec) + 0.01);
  }

  function scheduleNote(ctx, atBeat, durBeats, midi = 69, velocity = 0.72) {
    const start = origin + atBeat * beat;
    const durSec = Math.max(0.06, durBeats * beat * 0.92);
    const sound = $('rv-sound')?.value || 'piano';
    if (window.AudioKit) {
      if (sound === 'woodblock' && window.DrumEngine) {
        const kit = AudioKit.drums();
        if (kit) { kit.hit('perc', start, Math.min(1, velocity + 0.1)); return; }
      }
      if (window.MusicSynth) {
        AudioKit.note({
          instrument: sound === 'woodblock' ? 'xylophone' : sound,
          midi,
          at: start,
          duration: durSec,
          velocity
        });
        return;
      }
    }
    const hz = 440 * Math.pow(2, (midi - 69) / 12);
    oscFallback(ctx, start, durSec, hz, velocity * 0.35);
  }

  function scheduleClick(ctx, atBeat, accent = false, force = false) {
    if (!force && !$('rv-metronome')?.checked) return;
    const start = origin + atBeat * beat;
    if (window.AudioKit) {
      AudioKit.click({ at: start, accent, level: accent ? 0.65 : 0.4 });
      return;
    }
    oscFallback(ctx, start, 0.05, accent ? 900 : 620, accent ? 0.25 : 0.14, 'square');
  }

  function scheduleDrum(ctx, voiceKey, atBeat, velocity = 0.8) {
    const start = origin + atBeat * beat;
    if (window.AudioKit && window.DrumEngine) {
      const kit = AudioKit.drums();
      if (kit) { kit.hit(voiceKey, start, velocity); return; }
    }
    const fallbackPitch = { hat: 2100, snare: 520, kick: 85, clap: 660, perc: 820 }[voiceKey] || 440;
    oscFallback(ctx, start, voiceKey === 'hat' ? 0.04 : 0.12, fallbackPitch, velocity * 0.32);
  }

  function animate(ctx, token, endBeats, draw, finish = () => {}, loopFn = null) {
    function update() {
      if (token !== version) return;
      const position = (ctx.currentTime - origin) / beat;
      if (position >= endBeats) {
        if (loopFn && $('rv-loop')?.checked) {
          loopFn();
          return;
        }
        finish();
        if (token === version) stop();
        return;
      }
      draw(position);
      frame = requestAnimationFrame(update);
    }
    update();
  }

  // ── 1. Pizza & Pyramid ────────────────────────────────────────────────────
  function renderCookieSvg(pieces) {
    const svg = $('cookie-svg');
    if (!svg) return;
    const cx = 110;
    const cy = 110;
    const r = 90;
    const parts = [
      `<circle cx="${cx}" cy="${cy}" r="102" fill="#ad703a" stroke="#7c4e24" stroke-width="2"/>`,
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#e5a65c"/>`
    ];

    if (pieces === 1) {
      parts.push(`<circle class="rv-slice" data-slice="0" cx="${cx}" cy="${cy}" r="${r}" fill="#eab068" stroke="#7c4e24" stroke-width="1.5"/>`);
    } else {
      const step = (Math.PI * 2) / pieces;
      for (let i = 0; i < pieces; i++) {
        const a0 = -Math.PI / 2 + i * step;
        const a1 = a0 + step;
        const x0 = cx + r * Math.cos(a0);
        const y0 = cy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const large = step > Math.PI ? 1 : 0;
        const fill = i % 2 === 0 ? '#eab068' : '#df9f53';
        parts.push(
          `<path class="rv-slice" data-slice="${i}" d="M${cx} ${cy} L${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${fill}" stroke="#7c4e24" stroke-width="${pieces === 16 ? 1.2 : 1.8}"/>`
        );
      }
    }

    const chips = [
      [78, 72, 6], [142, 76, 5.5], [76, 140, 6.5],
      [138, 138, 6], [110, 56, 5], [108, 160, 5.5],
      [58, 108, 5], [160, 112, 5.5]
    ];
    parts.push('<g class="rv-chip" opacity="0.65">');
    for (const [x, y, cr] of chips) {
      parts.push(`<circle cx="${x}" cy="${y}" r="${cr}" fill="#59351e"/>`);
    }
    parts.push('</g>');

    if (pieces <= 8) {
      const labelText = { 1: '1', 2: '½', 4: '¼', 8: '⅛' }[pieces];
      const step = (Math.PI * 2) / pieces;
      const lr = pieces === 1 ? 0 : pieces === 2 ? 44 : 56;
      for (let i = 0; i < pieces; i++) {
        const ang = -Math.PI / 2 + (i + 0.5) * step;
        const lx = cx + lr * Math.cos(ang);
        const ly = cy + lr * Math.sin(ang);
        parts.push(`<text class="rv-slice-label" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}">${labelText}</text>`);
      }
    }

    svg.innerHTML = parts.join('');
    svg.querySelectorAll('.rv-slice').forEach(el => {
      el.addEventListener('click', () => previewSlice(Number(el.dataset.slice)));
    });
  }

  async function previewSlice(sliceIndex) {
    const session = await begin();
    if (!session) return;
    const { ctx, token } = session;
    const pieces = 2 ** row;
    const dur = 4 / pieces;
    const slice = $('cookie-svg')?.querySelector(`[data-slice="${sliceIndex}"]`);
    const cell = $('rows')?.children[row]?.querySelectorAll('b')[sliceIndex];
    if (showRests) {
      scheduleClick(ctx, 0, true, true);
    } else {
      scheduleNote(ctx, 0, dur, 69, 0.78);
    }
    animate(ctx, token, Math.max(0.45, dur), () => {
      slice?.classList.add('is-lit');
      cell?.classList.add('lit');
    });
  }

  function renderPyramidRows() {
    const container = $('rows');
    if (!container) return;
    container.replaceChildren();
    const glyphs = showRests ? REST_GLYPHS : NOTE_GLYPHS;
    const kind = showRests ? 'rests' : 'notes';
    NAMES.forEach((name, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'row';
      btn.setAttribute('aria-label', `${name} ${kind}, ${2 ** i} per bar`);
      const label = document.createElement('span');
      label.className = 'rv-row-name';
      label.textContent = name;
      const strip = document.createElement('span');
      strip.className = 'strip';
      strip.setAttribute('aria-hidden', 'true');
      strip.innerHTML = `<b>${glyphs[i]}</b>`.repeat(2 ** i);
      btn.append(label, strip);
      btn.onclick = () => selectRow(i);
      container.append(btn);
    });
  }

  function selectRow(index) {
    stop();
    row = Math.max(0, Math.min(4, index));
    const pieces = 2 ** row;
    const span = 4 / pieces;
    const notes = Array.from({ length: pieces }, (_, i) => {
      const pos = i * span;
      let beam;
      if (!showRests && pieces === 8) beam = Math.floor(i / 2);
      if (!showRests && pieces === 16) beam = Math.floor(i / 4);
      return {
        value: pieces,
        span,
        rest: showRests,
        beam,
        count: M.formatCountLabel(pos, '4/4', countSystem, { span, rest: showRests })
      };
    });

    const beatText = { 4: '4 beats', 2: '2 beats', 1: '1 beat', 0.5: '½ beat', 0.25: '¼ beat' }[span];
    const caption = `${NAMES[row]} ${showRests ? 'rest' : 'note'} · ${
      (showRests ? REST_SHAPES : ROW_SHAPES)[row]
    } Each ${showRests ? 'rest' : 'slice'} lasts ${beatText}.`;
    drawRhythm('slice-staff', '4/4', [{ notes }], caption, { beatTicks: true, doubleBar: true });

    [...$('rows').children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === row)));
    renderCookieSvg(pieces);
    $('cut').disabled = row === 4;
    $('join').disabled = row === 0;
    $('fraction').textContent = `${pieces} equal ${pieces === 1 ? 'piece' : 'pieces'} · ${beatText} each`;
    if (activeTab === 'pyramid') {
      setStatus(`${NAMES[row]} ${showRests ? 'rests' : 'notes'} · ${pieces} per bar`);
    }
  }

  if ($('rv-rest-toggle')) {
    $('rv-rest-toggle').onclick = () => {
      showRests = !showRests;
      $('rv-rest-toggle').setAttribute('aria-pressed', String(showRests));
      $('rv-rest-toggle').textContent = showRests ? 'Show notes' : 'Show rests';
      renderPyramidRows();
      selectRow(row);
    };
  }
  if ($('cut')) $('cut').onclick = () => selectRow(row + 1);
  if ($('join')) $('join').onclick = () => selectRow(row - 1);

  async function playPyramid() {
    const session = await begin();
    if (!session) return;
    const { ctx, token } = session;
    const cells = [...$('rows').children[row].querySelectorAll('b')];
    const slices = [...$('cookie-svg').querySelectorAll('.rv-slice')];
    const length = 4 / cells.length;
    for (let b = 0; b < 4; b++) scheduleClick(ctx, b, b === 0, showRests);
    if (!showRests) {
      cells.forEach((_, i) => scheduleNote(ctx, i * length, length, 69, 0.72));
    }
    animate(
      ctx,
      token,
      4,
      pos => {
        if (pos < 0) return;
        const idx = Math.min(cells.length - 1, Math.floor(pos / length));
        cells.forEach((cell, i) => cell.classList.toggle('lit', i === idx));
        slices.forEach((slice, i) => slice.classList.toggle('is-lit', i === idx));
        setPlayhead('slice-staff', pos, 4);
      },
      () => {},
      playPyramid
    );
  }

  // ── 2. Build a Bar Composer ───────────────────────────────────────────────
  const BUILDER_TILES = M.BUILDER_TILES;
  const BUILDER_PRESETS = M.BUILDER_PRESETS;

  let builderMeter = '4/4';
  let builderItems = BUILDER_PRESETS.march.items.map(item => ({ ...item }));

  try {
    const saved = JSON.parse(localStorage.getItem('rv-custom-bar-v1') || 'null');
    if (saved && Array.isArray(saved.items) && ['4/4', '3/4', '2/4', '6/8'].includes(saved.meter)) {
      builderMeter = saved.meter;
      builderItems = saved.items;
    }
  } catch (_e) { /* storage unavailable */ }

  function saveBuilder() {
    try {
      localStorage.setItem('rv-custom-bar-v1', JSON.stringify({ meter: builderMeter, items: builderItems }));
    } catch (_e) { /* ignore quota */ }
  }

  function builderCapacity() {
    return M.capacityForMeter(builderMeter);
  }

  function builderUsed() {
    return M.sumSpans(builderItems);
  }

  function glyphForItem(item) {
    const map = item.rest
      ? { 1: '\uE4E3', 2: '\uE4E4', 4: '\uE4E5', 8: '\uE4E6', 16: '\uE4E7' }
      : { 1: '\uE1D2', 2: '\uE1D3', 4: '\uE1D5', 8: '\uE1D7', 16: '\uE1D9' };
    return (map[item.value] || '\uE1D5') + (item.dot ? '.' : '');
  }

  function renderBuilderPalette() {
    const pal = $('b-palette');
    if (!pal) return;
    pal.replaceChildren();
    for (const tile of BUILDER_TILES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rv-tile' + (tile.rest ? ' is-rest' : '');
      btn.dataset.tileId = tile.id;
      btn.innerHTML = `<span class="rv-glyph" aria-hidden="true">${tile.glyph}</span><span class="rv-tile-label">${tile.label}</span>`;
      btn.onclick = () => {
        stop();
        const cap = builderCapacity();
        if (builderUsed() + tile.span > cap + 0.001) return;
        builderItems.push({ value: tile.value, span: tile.span, rest: tile.rest, dot: tile.dot, label: tile.label });
        $('b-preset').value = 'custom';
        saveBuilder();
        renderBuilder();
      };
      pal.append(btn);
    }
  }

  function renderBuilder() {
    if (!$('b-meter')) return;
    $('b-meter').value = builderMeter;
    const cap = builderCapacity();
    const used = builderUsed();
    const rem = Math.max(0, Math.round((cap - used) * 100) / 100);

    [...$('b-palette').children].forEach(btn => {
      const tile = BUILDER_TILES.find(t => t.id === btn.dataset.tileId);
      btn.disabled = !tile || tile.span > rem + 0.001;
    });

    const pct = Math.min(100, (used / cap) * 100);
    const fill = $('b-budget-fill');
    fill.style.width = `${pct.toFixed(1)}%`;
    fill.classList.toggle('is-full', Math.abs(used - cap) < 0.001);

    if (builderMeter === '6/8') {
      $('b-budget-text').textContent = `${Math.round(used * 2)} of 6 eighth notes used`;
    } else {
      $('b-budget-text').textContent = `${used} of ${cap} beats used${rem === 0 ? ' · Bar full!' : ` (${rem} left)`}`;
    }

    const tokensEl = $('b-tokens');
    tokensEl.replaceChildren();
    if (!builderItems.length) {
      const empty = document.createElement('span');
      empty.className = 'rv-tokens-empty';
      empty.textContent = 'Empty bar — tap notes or rests above to fill the measure.';
      tokensEl.append(empty);
    } else {
      builderItems.forEach((item, idx) => {
        const chip = document.createElement('div');
        chip.className = 'rv-token';
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'rv-token-toggle';
        toggle.title = 'Click to switch between Note and Rest';
        toggle.innerHTML = `<span class="rv-glyph" aria-hidden="true">${glyphForItem(item)}</span><span>${item.rest ? 'Rest' : 'Note'}</span>`;
        toggle.onclick = () => {
          stop();
          builderItems[idx] = M.toggleItemRest(item);
          $('b-preset').value = 'custom';
          saveBuilder();
          renderBuilder();
        };
        const del = document.createElement('button');
        del.type = 'button';
        del.className = 'rv-token-remove';
        del.setAttribute('aria-label', `Remove ${item.label}`);
        del.textContent = '×';
        del.onclick = () => {
          stop();
          builderItems.splice(idx, 1);
          $('b-preset').value = 'custom';
          saveBuilder();
          renderBuilder();
        };
        chip.append(toggle, del);
        tokensEl.append(chip);
      });
    }

    $('b-undo').disabled = builderItems.length === 0;
    $('b-clear').disabled = builderItems.length === 0;

    const hasSounding = builderItems.some(i => !i.rest);
    const full44 = builderMeter === '4/4' && Math.abs(used - 4) < 0.001 && hasSounding;
    $('b-to-echo').disabled = !full44;
    $('b-to-echo').title = full44
      ? 'Send this 4/4 rhythm to Clap Echo'
      : 'Fill a 4/4 bar with at least one note to send to Clap Echo';

    const staffNotes = builderItems.length
      ? M.buildStaffNotesFromItems(builderItems, builderMeter, countSystem)
      : [{ value: 1, span: cap, rest: true, count: M.formatCountLabel(0, builderMeter, countSystem, { span: cap, rest: true }) }];

    const capText = builderItems.length
      ? `Click any chip above to switch Note ↔ Rest. ${used === cap ? 'Bar complete!' : `Add ${builderMeter === '6/8' ? `${Math.round(rem * 2)} more eighth(s)` : `${rem} more beat(s)`} to finish the bar.`}`
      : 'Empty measure. Pick tiles above to compose your bar.';

    drawRhythm('builder-staff', builderMeter, [{ notes: staffNotes }], capText, {
      total: cap,
      beatTicks: builderMeter === '6/8' ? [1.5] : true,
      doubleBar: Math.abs(used - cap) < 0.001
    });

    if (activeTab === 'builder') {
      setStatus(`Build a Bar · ${builderMeter} (${used}/${cap} beats)`);
    }
  }

  if ($('b-meter')) {
    $('b-meter').onchange = () => {
      stop();
      builderMeter = $('b-meter').value;
      const cap = builderCapacity();
      while (builderUsed() > cap + 0.001) builderItems.pop();
      $('b-preset').value = 'custom';
      saveBuilder();
      renderBuilder();
    };
  }

  if ($('b-preset')) {
    $('b-preset').onchange = () => {
      stop();
      const key = $('b-preset').value;
      if (BUILDER_PRESETS[key]) {
        builderMeter = BUILDER_PRESETS[key].meter;
        builderItems = BUILDER_PRESETS[key].items.map(item => ({ ...item }));
        saveBuilder();
        renderBuilder();
      }
    };
  }

  if ($('b-undo')) {
    $('b-undo').onclick = () => {
      stop();
      builderItems.pop();
      $('b-preset').value = 'custom';
      saveBuilder();
      renderBuilder();
    };
  }

  if ($('b-clear')) {
    $('b-clear').onclick = () => {
      stop();
      builderItems = [];
      $('b-preset').value = 'custom';
      saveBuilder();
      renderBuilder();
    };
  }

  if ($('b-to-echo')) {
    $('b-to-echo').onclick = () => {
      const attacks = [];
      let at = 0;
      for (const item of builderItems) {
        if (!item.rest) attacks.push(Math.round(at * 100) / 100);
        at += item.span;
      }
      if (!attacks.length) return;
      customEchoPattern = attacks;
      customEchoItems = builderItems.map(item => ({ ...item }));
      let opt = $('level').querySelector('option[value="custom"]');
      if (!opt) {
        opt = new Option('My Build-a-Bar rhythm', 'custom');
        $('level').add(opt);
      }
      $('level').value = 'custom';
      selectTab('echo');
      showEcho();
    };
  }

  async function playBuilder() {
    const session = await begin();
    if (!session) return;
    const { ctx, token } = session;
    const cap = builderCapacity();
    const clickStep = builderMeter === '6/8' ? 1.5 : 1;
    for (let b = 0; b < cap - 0.001; b += clickStep) {
      scheduleClick(ctx, b, b === 0);
    }
    let at = 0;
    const ranges = [];
    for (const item of builderItems) {
      ranges.push({ start: at, end: at + item.span });
      if (!item.rest) scheduleNote(ctx, at, item.span, 69, 0.76);
      at += item.span;
    }
    const tokenChips = [...$('b-tokens').querySelectorAll('.rv-token')];
    animate(
      ctx,
      token,
      cap,
      pos => {
        if (pos < 0) return;
        const activeIdx = ranges.findIndex(r => pos >= r.start && pos < r.end);
        tokenChips.forEach((el, idx) => el.classList.toggle('is-lit', idx === activeIdx));
        setPlayhead('builder-staff', pos, cap);
      },
      () => {},
      playBuilder
    );
  }

  // ── 3. Time Signatures ────────────────────────────────────────────────────
  const METERS = M.METERS;

  if ($('meter-choice')) {
    for (const [sig] of METERS) $('meter-choice').add(new Option(sig, sig));
    $('meter-choice').value = '3/4';
  }

  function syncGroupingOptions() {
    if (!$('meter-choice')) return;
    const [, options] = METERS[$('meter-choice').selectedIndex];
    const sel = $('meter-grouping');
    const wrap = $('meter-grouping-wrap');
    if (options.length > 1) {
      const prev = sel.selectedIndex;
      sel.replaceChildren();
      options.forEach((grp, idx) => sel.add(new Option(grp.join(' + '), String(idx))));
      sel.selectedIndex = prev >= 0 && prev < options.length ? prev : 0;
      wrap.hidden = false;
    } else {
      sel.replaceChildren(new Option(options[0].join(' + '), '0'));
      wrap.hidden = true;
    }
  }

  function meterPattern() {
    const signature = $('meter-choice')?.value || '3/4';
    const gIdx = Math.max(0, $('meter-grouping')?.selectedIndex || 0);
    return M.buildMeterPattern(signature, gIdx, countSystem);
  }

  function showMeter() {
    if (!$('meter-choice')) return;
    stop();
    syncGroupingOptions();
    const { signature, top, bottom, groups, eighths } = meterPattern();
    drawRhythm(
      'meter-staff',
      signature,
      [{
        notes: eighths.map((step, i) => ({
          value: 8,
          span: 1,
          count: step.label,
          beam: bottom === 4 ? Math.floor(i / 2) : step.group
        }))
      }],
      'Each beam joins the eighth notes of one pulse. Tap on the numbered notes.',
      { doubleBar: true }
    );

    const written = $('written-meter').children;
    written[0].textContent = top;
    written[1].textContent = bottom;
    const strip = $('meter-groups');
    strip.replaceChildren();
    for (const step of eighths) {
      if (step.accent) strip.append(document.createElement('div'));
      const cell = document.createElement('span');
      cell.textContent = step.label;
      strip.lastChild.append(cell);
    }

    const guide = bottom === 4
      ? 'Tap each number and say “and” halfway to the next beat.'
      : 'Tap once per group and speak every eighth note evenly.';
    $('meter-guide').textContent = `${top} ${bottom === 4 ? 'quarter' : 'eighth'} notes fill this bar. ${guide}${
      top === 5 || top === 7 ? ` This example groups them ${groups.join(' + ')}.` : ''
    }`;
    if (activeTab === 'meter') setStatus(`Time Signatures · ${signature}`);
  }

  if ($('meter-choice')) {
    $('meter-choice').onchange = () => {
      $('meter-grouping').selectedIndex = 0;
      showMeter();
    };
  }
  if ($('meter-grouping')) $('meter-grouping').onchange = showMeter;

  async function playMeter() {
    const session = await begin();
    if (!session) return;
    const { ctx, token } = session;
    const { bottom, groups, eighths } = meterPattern();
    const unit = bottom === 4 || groups.includes(2) ? 0.5 : 1 / 3;
    const cells = [...$('meter-groups').querySelectorAll('span')];
    const totalBeats = 2 * eighths.length * unit;
    for (let i = 0; i < 2 * eighths.length; i++) {
      const step = eighths[i % eighths.length];
      const strong = step.accent || step.pulse;
      const midi = i % eighths.length === 0 ? 76 : step.accent ? 71 : strong ? 67 : 60;
      scheduleNote(ctx, i * unit, unit * 0.65, midi, strong ? 0.78 : 0.34);
    }
    animate(
      ctx,
      token,
      totalBeats,
      pos => {
        if (pos < 0) return;
        const barBeats = eighths.length * unit;
        const current = Math.floor(pos / unit) % cells.length;
        cells.forEach((cell, i) => cell.classList.toggle('current', i === current));
        setPlayhead('meter-staff', pos % barBeats, barBeats);
      },
      () => {},
      playMeter
    );
  }

  async function playEqualEighthCompare() {
    $('meter-choice').value = '3/4';
    showMeter();
    const session = await begin();
    if (!session) return;
    const { ctx, token } = session;
    const cmp = M.buildEqualEighthComparison(countSystem);
    cmp.events.forEach(ev => {
      scheduleNote(ctx, ev.at, ev.dur, ev.midi, ev.velocity);
    });
    let switchedTo68 = false;
    animate(
      ctx,
      token,
      cmp.totalBeats,
      pos => {
        if (pos < 0) return;
        if (pos >= 3 && !switchedTo68) {
          switchedTo68 = true;
          $('meter-choice').value = '6/8';
          syncGroupingOptions();
          const { eighths, top, bottom } = meterPattern();
          drawRhythm(
            'meter-staff',
            '6/8',
            [{ notes: eighths.map(step => ({ value: 8, span: 1, count: step.label, beam: step.group })) }],
            'Now 6/8 at the exact same eighth-note speed (3 + 3).',
            { doubleBar: true }
          );
          const written = $('written-meter').children;
          written[0].textContent = top;
          written[1].textContent = bottom;
          const strip = $('meter-groups');
          strip.replaceChildren();
          for (const step of eighths) {
            if (step.accent) strip.append(document.createElement('div'));
            const cell = document.createElement('span');
            cell.textContent = step.label;
            strip.lastChild.append(cell);
          }
          setStatus('Comparing 3/4 → 6/8 at identical eighth-note speed');
        }
        const cells = [...$('meter-groups').querySelectorAll('span')];
        const barPos = pos >= 3 ? pos - 3 : pos;
        const stepIdx = Math.min(cells.length - 1, Math.floor(barPos / cmp.unit));
        cells.forEach((c, i) => c.classList.toggle('current', i === stepIdx));
        setPlayhead('meter-staff', barPos, 3);
      }
    );
  }

  if ($('hear-meter')) $('hear-meter').onclick = playMeter;
  if ($('meter-compare')) $('meter-compare').onclick = playEqualEighthCompare;

  // ── 4. Dots & Ties ────────────────────────────────────────────────────────
  const PAIR_DEFS = M.PAIR_DEFS;

  function showDots() {
    if (!$('pair')) return;
    stop();
    const def = PAIR_DEFS[$('pair').selectedIndex] || PAIR_DEFS[0];
    $('count').textContent = def.desc;
    let notes = [];
    if (def.syncopated) {
      notes = [
        { value: 4, span: 1, count: M.formatCountLabel(0, '4/4', countSystem, { span: 1 }) },
        { value: 8, span: 0.5, beam: 1, count: M.formatCountLabel(1, '4/4', countSystem, { span: 0.5 }) },
        { value: 8, span: 0.5, beam: 1, tieToNext: true, count: M.formatCountLabel(1.5, '4/4', countSystem, { span: 0.5 }) },
        { value: 8, span: 0.5, beam: 2, count: `(${M.formatCountLabel(2, '4/4', countSystem, { span: 0.5 })})` },
        { value: 8, span: 0.5, beam: 2, count: M.formatCountLabel(2.5, '4/4', countSystem, { span: 0.5 }) },
        { value: 4, span: 1, count: M.formatCountLabel(3, '4/4', countSystem, { span: 1 }) }
      ];
    } else {
      const [first, second] = def.durations;
      for (let at = 0; at < 4; at += first + second) {
        if (def.tied) {
          notes.push(
            { value: 4, span: 1, tieToNext: true, count: M.formatCountLabel(at, '4/4', countSystem, { span: 1 }) },
            { value: 8, span: 0.5, count: `(${M.formatCountLabel(at + 1, '4/4', countSystem, { span: 0.5 })})` },
            { value: 8, span: 0.5, count: M.formatCountLabel(at + 1.5, '4/4', countSystem, { span: 0.5 }) }
          );
        } else {
          const firstVal = first === 3 ? 2 : first === 0.75 ? 8 : 4;
          const secondVal = second === 1 ? 4 : second === 0.5 ? 8 : 16;
          notes.push(
            { value: firstVal, span: first, dot: def.ext[0] > 0, count: M.formatCountLabel(at, '4/4', countSystem, { span: first }) },
            { value: secondVal, span: second, count: M.formatCountLabel(at + first, '4/4', countSystem, { span: second }) }
          );
        }
      }
    }

    drawRhythm('dot-staff', '4/4', [{ notes }], def.caption, { beatTicks: true, doubleBar: true });

    const lengths = $('lengths');
    lengths.replaceChildren();
    def.durations.forEach((dur, idx) => {
      const block = document.createElement('div');
      block.className = 'rv-len-block';
      block.style.flexGrow = String(dur);
      const base = document.createElement('span');
      base.className = 'rv-len-base';
      base.textContent = def.labels[idx];
      block.append(base);
      if (def.ext[idx] > 0) {
        const ext = document.createElement('span');
        ext.className = 'rv-len-ext';
        ext.textContent = def.tied ? '+tie' : '+dot';
        block.append(ext);
      }
      lengths.append(block);
    });

    const ticks = $('dot-ticks');
    ticks.replaceChildren(...def.ticks.map(t => {
      const span = document.createElement('span');
      span.textContent = t;
      return span;
    }));

    if (activeTab === 'dots') setStatus(`Dots & Ties · ${$('pair').selectedOptions[0].textContent}`);
  }

  if ($('pair')) $('pair').onchange = showDots;

  async function playDots() {
    const session = await begin();
    if (!session) return;
    const { ctx, token } = session;
    const def = PAIR_DEFS[$('pair').selectedIndex] || PAIR_DEFS[0];
    const durations = def.durations;
    for (let b = 0; b < 4; b++) scheduleClick(ctx, b, b === 0);
    const spans = [];
    let at = 0;
    while (at < 4 - 0.001) {
      for (let i = 0; i < durations.length; i++) {
        const dur = durations[i];
        spans.push({ start: at, end: at + dur, idx: i });
        scheduleNote(ctx, at, dur, 69, 0.78);
        at += dur;
      }
    }
    const blocks = [...$('lengths').children];
    animate(
      ctx,
      token,
      4,
      pos => {
        if (pos < 0) return;
        const found = spans.find(s => pos >= s.start && pos < s.end);
        const activeIdx = found ? found.idx : 0;
        blocks.forEach((el, i) => el.classList.toggle('current', i === activeIdx));
        setPlayhead('dot-staff', pos, 4);
      },
      () => {},
      playDots
    );
  }

  if ($('demo')) $('demo').onclick = playDots;

  // ── 5. Drum Grooves ───────────────────────────────────────────────────────
  const GROOVE_PRESETS = M.GROOVE_PRESETS;
  const VOICES = [['Hi-hat', 'hat'], ['Snare', 'snare'], ['Kick', 'kick']];
  let workingGrooves = GROOVE_PRESETS.map(g => ({
    ...g,
    hat: new Set(g.hat),
    snare: new Set(g.snare),
    kick: new Set(g.kick),
    edited: false
  }));

  function currentGroove() {
    return workingGrooves[$('groove')?.selectedIndex || 0];
  }

  function renderGroove() {
    if (!$('groove') || !$('score')) return;
    stop();
    const g = currentGroove();
    const n = g.count.length;
    const mode = $('practice').selectedIndex;
    const lanes = M.buildGrooveLanes(g, countSystem);

    drawRhythm(
      'groove-staff',
      '4/4',
      lanes,
      'Click any cell in the grid below to toggle hits. ' +
        (n === 3 ? 'The bracket marked 3 fits three eighth notes into one beat.' : 'Notes lined up vertically sound together.'),
      { doubleBar: true }
    );

    const score = $('score');
    score.replaceChildren();
    score.style.setProperty('--steps', String(4 * n));

    const headerRow = document.createElement('div');
    headerRow.setAttribute('role', 'row');
    const corner = document.createElement('strong');
    corner.setAttribute('role', 'rowheader');
    corner.textContent = 'Count';
    headerRow.append(corner);
    for (let step = 0; step < 4 * n; step++) {
      const col = document.createElement('span');
      col.setAttribute('role', 'columnheader');
      col.textContent = g.count[step % n] || String(1 + Math.floor(step / n));
      if (step % n === 0) col.classList.add('down');
      headerRow.append(col);
    }
    score.append(headerRow);

    for (const [label, key] of VOICES) {
      const lane = document.createElement('div');
      lane.setAttribute('role', 'row');
      const title = document.createElement('strong');
      title.setAttribute('role', 'rowheader');
      title.textContent = label;
      lane.append(title);
      for (let step = 0; step < 4 * n; step++) {
        const hit = g[key].has(step);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'gridcell');
        btn.setAttribute('aria-pressed', String(hit));
        btn.setAttribute('aria-label', `${label} step ${step + 1}: ${hit ? 'hit' : 'rest'}`);
        btn.textContent = hit ? '●' : '·';
        if (hit) btn.classList.add('hit', key);
        if (step % n === 0) btn.classList.add('down');
        btn.onclick = () => {
          if (g[key].has(step)) g[key].delete(step);
          else g[key].add(step);
          g.edited = true;
          renderGroove();
        };
        lane.append(btn);
      }
      score.append(lane);
    }

    $('groove-reset').hidden = !g.edited;
    $('coach').textContent = g.cue;
    $('task').textContent = [
      'Listen for four bars. Follow the colored hits from left to right.',
      'Only the snare plays. Count through the space before each clap.',
      'The snare is silent. Supply its marked hits yourself each bar!'
    ][mode];

    if (activeTab === 'grooves') {
      setStatus(`Drum Grooves · ${$('groove').selectedOptions[0].textContent}`);
    }
  }

  if ($('groove') && $('practice')) $('groove').onchange = $('practice').onchange = renderGroove;
  if ($('groove-reset')) {
    $('groove-reset').onclick = () => {
      const idx = $('groove').selectedIndex;
      const orig = GROOVE_PRESETS[idx];
      workingGrooves[idx] = {
        ...orig,
        hat: new Set(orig.hat),
        snare: new Set(orig.snare),
        kick: new Set(orig.kick),
        edited: false
      };
      renderGroove();
    };
  }

  async function playGroove() {
    const session = await begin();
    if (!session) return;
    const { ctx, token } = session;
    const g = currentGroove();
    const n = g.count.length;
    const mode = $('practice').selectedIndex;
    for (let bar = 0; bar < 4; bar++) {
      for (const [, key] of VOICES) {
        if ((mode === 1 && key !== 'snare') || (mode === 2 && key === 'snare')) continue;
        for (const step of g[key]) {
          scheduleDrum(ctx, key, bar * 4 + step / n, key === 'hat' ? 0.55 : 0.85);
        }
      }
    }
    let previous = -1;
    animate(
      ctx,
      token,
      16,
      pos => {
        if (pos < 0) return;
        const step = Math.floor(pos * n) % (4 * n);
        setPlayhead('groove-staff', pos % 4, 4);
        if (step === previous) return;
        for (const lane of $('score').children) {
          if (previous >= 0) lane.children[previous + 1]?.classList.remove('current');
          lane.children[step + 1]?.classList.add('current');
        }
        previous = step;
      },
      () => {},
      playGroove
    );
  }

  if ($('play-groove')) $('play-groove').onclick = playGroove;

  // ── 6. Clap Echo ──────────────────────────────────────────────────────────
  const ECHO_PATTERNS = [
    [0, 1, 2, 3],
    [0, 1, 1.5, 2, 3],
    [0, 1.5, 2, 2.5, 3.5],
    [0, 1.5, 2, 2.75, 3],
    [0, 0.75, 1.5, 2.5, 3],
    [0, 0.5, 1, 1.25, 1.5, 2, 3, 3.5]
  ];

  function selectedEchoPattern() {
    if ($('level')?.value === 'custom' && customEchoPattern?.length) return customEchoPattern;
    return ECHO_PATTERNS[Number($('level')?.value) || 0] || ECHO_PATTERNS[0];
  }

  function renderEchoTimeline(pattern, plotted = []) {
    const tl = $('echo-timeline');
    if (!tl) return;
    tl.replaceChildren();
    for (const at of pattern) {
      const tick = document.createElement('span');
      tick.className = 'rv-tl-target';
      tick.style.left = `${(at / 4 * 100).toFixed(2)}%`;
      tl.append(tick);
    }
    for (const mark of plotted) {
      const dot = document.createElement('span');
      dot.className = `rv-tl-hit ${mark.cls}`;
      dot.style.left = `${Math.max(0, Math.min(100, mark.pos / 4 * 100)).toFixed(2)}%`;
      tl.append(dot);
    }
  }

  function showEcho() {
    if (!$('level')) return;
    stop();
    const pattern = selectedEchoPattern();
    const isCustom = $('level').value === 'custom' && customEchoItems?.length;
    const notes = M.echoPatternToStaffNotes(pattern, countSystem, isCustom ? customEchoItems : null);
    drawRhythm('echo-staff', '4/4', [{ notes }], 'Clap once at each notehead. Keep counting through rests and holds.', {
      beatTicks: true,
      doubleBar: true
    });
    renderEchoTimeline(pattern);
    $('echo-phase').textContent = 'Ready';
    if (activeTab === 'echo') setStatus(`Clap Echo · ${$('level').selectedOptions[0].textContent}`);
  }

  if ($('level')) $('level').onchange = showEcho;

  async function startEcho() {
    const session = await begin();
    if (!session) return;
    const { ctx, token } = session;
    const pattern = selectedEchoPattern();
    round = { ctx, pattern, hits: new Set(), near: 0, extra: 0, plotted: [] };
    renderEchoTimeline(pattern);

    for (let b = 0; b < 8; b++) scheduleClick(ctx, b, b % 4 === 0, true);
    pattern.forEach(at => scheduleNote(ctx, at, 0.2, 81, 0.85));

    $('echo-phase').textContent = '1 · Listen';
    $('result').textContent = 'Listen for bar 1… get ready to echo on bar 2!';
    $('pad').focus();

    animate(
      ctx,
      token,
      8.25,
      pos => {
        dots.forEach((dot, i) => dot.classList.toggle('on', pos >= 0 && pos < 8 && Math.floor(pos) % 4 === i));
        if (pos >= 0 && pos < 4) setPlayhead('echo-staff', pos, 4);
        else if (pos >= 4 && pos <= 8.05) setPlayhead('echo-staff', pos - 4, 4);

        if (pos >= 3.8 && $('pad').disabled) {
          $('pad').disabled = false;
          $('pad').focus({ preventScroll: true });
          $('echo-phase').textContent = '2 · Your turn!';
          $('result').textContent = 'Your turn · echo the pattern on Space or the Clap pad!';
        }
      },
      () => {
        if (!round) return;
        const total = pattern.length;
        const onTime = round.hits.size;
        const pct = Math.round((onTime / total) * 100);
        if (onTime === total && round.extra === 0) echoStreak++;
        else echoStreak = 0;
        $('echo-phase').textContent = pct === 100 && round.extra === 0 ? 'Clean echo!' : 'Done';
        $('echo-streak').textContent = echoStreak > 0 ? `Streak: ${echoStreak}` : '';
        $('result').textContent = `${onTime} of ${total} on time (${pct}%) · ${round.near} slightly early/late · ${round.extra} extra taps.`;
        round = null;
      }
    );
  }

  if ($('start')) $('start').onclick = startEcho;

  function clap() {
    if (!round || $('pad').disabled) return;
    const pos = (round.ctx.currentTime - origin) / beat - 4;
    const tolerance = Math.min(0.24, 0.15 / beat);
    const tight = tolerance * 0.55;
    let bestIdx = -1;
    let bestDiff = Infinity;
    round.pattern.forEach((at, i) => {
      if (round.hits.has(i)) return;
      const diff = Math.abs(at - pos);
      if (diff <= tolerance && diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    });

    if (bestIdx < 0) {
      round.extra++;
      round.plotted.push({ pos, cls: 'is-miss' });
    } else {
      round.hits.add(bestIdx);
      const isNear = bestDiff > tight;
      if (isNear) round.near++;
      round.plotted.push({ pos, cls: isNear ? 'is-near' : 'is-spot' });
    }
    renderEchoTimeline(round.pattern, round.plotted);
    scheduleDrum(round.ctx, 'clap', pos + 4, 0.72);
  }

  if ($('pad')) {
    $('pad').onpointerdown = clap;
    $('pad').onclick = event => {
      if (event.detail === 0) clap();
    };
  }

  // ── 7. Hero & First-Test Listening Lab ────────────────────────────────────
  document.querySelectorAll('[data-hero-feel]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const feel = btn.dataset.heroFeel;
      const session = await begin(feel === 'compound' ? 104 : 96);
      if (!session) return;
      const { ctx, token } = session;
      if (feel === 'straight') {
        for (let b = 0; b < 4; b++) scheduleClick(ctx, b, b === 0, true);
        for (let i = 0; i < 8; i++) scheduleNote(ctx, i * 0.5, 0.35, i % 2 === 0 ? 74 : 67, i === 0 ? 0.85 : i % 2 === 0 ? 0.65 : 0.4);
        animate(ctx, token, 4, () => {});
      } else if (feel === 'compound') {
        for (let i = 0; i < 6; i++) {
          const accent = i === 0 || i === 3;
          scheduleNote(ctx, i * 0.5, 0.38, i === 0 ? 76 : accent ? 71 : 64, accent ? 0.86 : 0.42);
        }
        animate(ctx, token, 3, () => {});
      } else {
        [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].forEach(at => scheduleDrum(ctx, 'hat', at, 0.45));
        [0, 1.5, 3].forEach(at => scheduleDrum(ctx, 'kick', at, 0.9));
        animate(ctx, token, 4, () => {});
      }
    });
  });

  document.querySelectorAll('[data-first-meter]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const sig = btn.dataset.firstMeter;
      const session = await begin(100);
      if (!session) return;
      const { ctx, token } = session;
      const cmp = M.buildEqualEighthComparison(countSystem);
      const subset = cmp.events.filter(e => e.bar === sig);
      const offset = sig === '6/8' ? 3 : 0;
      subset.forEach(ev => scheduleNote(ctx, ev.at - offset, ev.dur, ev.midi, ev.velocity));
      if ($('firstNow')) {
        $('firstNow').textContent = sig === '3/4'
          ? 'Playing 3/4 (three pairs: 1 & · 2 & · 3 &)…'
          : 'Playing 6/8 (two threes: 1 la li · 2 la li)…';
      }
      animate(ctx, token, 3, () => {});
    });
  });

  if ($('firstMeterBoth')) {
    $('firstMeterBoth').addEventListener('click', async () => {
      const session = await begin(100);
      if (!session) return;
      const { ctx, token } = session;
      const cmp = M.buildEqualEighthComparison(countSystem);
      cmp.events.forEach(ev => scheduleNote(ctx, ev.at, ev.dur, ev.midi, ev.velocity));
      if ($('firstNow')) $('firstNow').textContent = 'Playing Bar 1 in 3/4 (2+2+2), then Bar 2 in 6/8 (3+3) at the exact same eighth speed…';
      animate(ctx, token, cmp.totalBeats, pos => {
        if (pos >= 3 && $('firstNow')) $('firstNow').textContent = 'Now in 6/8: notice how the pulse widens to two big beats!';
      });
    });
  }

  if ($('firstReveal')) {
    $('firstReveal').addEventListener('click', () => {
      const box = $('firstExplanation');
      if (!box) return;
      const willOpen = box.hidden;
      box.hidden = !willOpen;
      $('firstReveal').setAttribute('aria-expanded', String(willOpen));
      const picked = document.querySelector('input[name="meterPrediction"]:checked')?.value;
      if ($('firstNow')) {
        if (picked === 'grouping') $('firstNow').textContent = 'Spot on! Six eighths can group into three pairs (3/4) or two threes (6/8).';
        else if (picked) $('firstNow').textContent = 'Compare your prediction with the grouping explanation below.';
      }
    });
  }

  // ── 8. Section 04 Beaming Comparison Staves ───────────────────────────────
  function renderBeamingComparison() {
    if (!window.drawRhythm) return;
    drawRhythm(
      'beaming-bad-staff',
      '4/4',
      [{
        notes: [
          { value: 4, span: 1, count: M.formatCountLabel(0, '4/4', countSystem, { span: 1 }) },
          { value: 8, span: 0.5, count: M.formatCountLabel(1, '4/4', countSystem, { span: 0.5 }) },
          { value: 4, span: 1, count: M.formatCountLabel(1.5, '4/4', countSystem, { span: 0.5 }) },
          { value: 8, span: 0.5, count: M.formatCountLabel(2.5, '4/4', countSystem, { span: 0.5 }) },
          { value: 4, span: 1, count: M.formatCountLabel(3, '4/4', countSystem, { span: 1 }) }
        ]
      }],
      'Harder to read: the quarter note on “2 &” hides where beat 3 falls.',
      { beatTicks: true, doubleBar: true }
    );

    drawRhythm(
      'beaming-good-staff',
      '4/4',
      [{
        notes: [
          { value: 4, span: 1, count: M.formatCountLabel(0, '4/4', countSystem, { span: 1 }) },
          { value: 8, span: 0.5, beam: 1, count: M.formatCountLabel(1, '4/4', countSystem, { span: 0.5 }) },
          { value: 8, span: 0.5, beam: 1, tieToNext: true, count: M.formatCountLabel(1.5, '4/4', countSystem, { span: 0.5 }) },
          { value: 8, span: 0.5, beam: 2, count: `(${M.formatCountLabel(2, '4/4', countSystem, { span: 0.5 })})` },
          { value: 8, span: 0.5, beam: 2, count: M.formatCountLabel(2.5, '4/4', countSystem, { span: 0.5 }) },
          { value: 4, span: 1, count: M.formatCountLabel(3, '4/4', countSystem, { span: 1 }) }
        ]
      }],
      'Clear engraving: tying across beat 3 keeps beats 1–2 and 3–4 cleanly separated.',
      { beatTicks: true, doubleBar: true }
    );
  }

  // ── 9. Section 06 Triplets & Swing Lab ────────────────────────────────────
  let activeSwingId = 'straight';

  function currentSwingMode() {
    return M.SUBDIVISION_MODES.find(s => s.id === activeSwingId) || M.SUBDIVISION_MODES[0];
  }

  function renderSwingLab() {
    const segHost = $('swingModes');
    const barHost = $('swingBar');
    if (!segHost || !barHost) return;
    if (!segHost.children.length) {
      M.SUBDIVISION_MODES.forEach(mode => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rv-seg-btn';
        btn.dataset.swingId = mode.id;
        btn.textContent = mode.label;
        btn.onclick = () => {
          stop();
          activeSwingId = mode.id;
          renderSwingLab();
        };
        segHost.append(btn);
      });
    }
    [...segHost.children].forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.swingId === activeSwingId));
    });

    const mode = currentSwingMode();
    barHost.replaceChildren();
    mode.ratios.forEach((pct, idx) => {
      const seg = document.createElement('div');
      seg.className = 'rv-swing-seg';
      seg.style.flexGrow = String(pct);
      seg.textContent = `${mode.syllables[idx] || ''} (${Math.round(pct)}%)`;
      barHost.append(seg);
    });
    if ($('swingReadout')) $('swingReadout').textContent = mode.desc;
  }

  async function playSwingLab() {
    const mode = currentSwingMode();
    const session = await begin(96);
    if (!session) return;
    const { ctx, token } = session;
    const events = [];
    for (let b = 0; b < 8; b++) {
      scheduleClick(ctx, b, b % 4 === 0, true);
      mode.offsets.forEach((off, idx) => {
        const at = b + off;
        const nextOff = idx + 1 < mode.offsets.length ? mode.offsets[idx + 1] : 1;
        const dur = (nextOff - off) * 0.8;
        scheduleNote(ctx, at, dur, idx === 0 ? 74 : 69, idx === 0 ? 0.84 : 0.62);
        events.push({ start: at, end: b + nextOff, idx });
      });
    }
    const segs = [...($('swingBar')?.children || [])];
    animate(ctx, token, 8, pos => {
      if (pos < 0) return;
      const found = events.find(e => pos >= e.start && pos < e.end);
      const activeIdx = found ? found.idx : 0;
      segs.forEach((el, i) => el.classList.toggle('is-lit', i === activeIdx));
    });
  }

  if ($('swingPlay')) $('swingPlay').onclick = playSwingLab;
  if ($('swingStop')) $('swingStop').onclick = stop;

  // ── 10. Section 07 Rhythms in the Wild Table ──────────────────────────────
  function renderWildTable() {
    const tbody = $('wildTableBody');
    if (!tbody) return;
    tbody.replaceChildren();
    M.WILD_RHYTHMS.forEach(item => {
      const tr = document.createElement('tr');
      const tdName = document.createElement('td');
      tdName.innerHTML = `<strong>${item.name}</strong><br><small>${item.description}</small>`;
      const tdTrad = document.createElement('td');
      tdTrad.textContent = item.tradition;
      const tdMeter = document.createElement('td');
      tdMeter.innerHTML = `<code>${item.meter}</code>`;
      const tdGrp = document.createElement('td');
      tdGrp.textContent = item.grouping;
      const tdCount = document.createElement('td');
      tdCount.innerHTML = `<code>${item.countText}</code>`;
      const tdBtn = document.createElement('td');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rv-btn rv-btn-sm';
      btn.textContent = '▶ Hear';
      btn.setAttribute('aria-label', `Hear ${item.name} in ${item.meter}`);
      btn.onclick = async () => {
        const session = await begin(item.bpm);
        if (!session) return;
        const { ctx, token } = session;
        const repeats = item.totalBeats <= 4 ? 2 : 1;
        for (let r = 0; r < repeats; r++) {
          const offset = r * item.totalBeats;
          item.events.forEach(ev => {
            if (ev.voice) scheduleDrum(ctx, ev.voice, offset + ev.at, ev.velocity);
            else scheduleNote(ctx, offset + ev.at, ev.dur, ev.midi || 69, ev.velocity || 0.75);
          });
        }
        animate(ctx, token, repeats * item.totalBeats, () => {});
      };
      tdBtn.append(btn);
      tr.append(tdName, tdTrad, tdMeter, tdGrp, tdCount, tdBtn);
      tbody.append(tr);
    });
  }

  // ── 11. Section 09 Ear Training Lab ───────────────────────────────────────
  let earGame = 'value';
  let earCurrent = null;
  let earSolved = 0;
  let earAttempts = 0;
  let earAnsweredThisRound = false;

  function updateEarScore() {
    if ($('earScore')) $('earScore').textContent = `Score: ${earSolved} / ${earAttempts}`;
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  async function playEarExample(roundObj) {
    if (!roundObj) return;
    const session = await begin(88);
    if (!session) return;
    const { ctx, token } = session;
    if (roundObj.game === 'value') {
      const span = roundObj.target.span;
      for (let b = 0; b < 4; b++) scheduleClick(ctx, b, b === 0, true);
      for (let t = 0; t < 4 - 0.001; t += span) {
        scheduleNote(ctx, t, span * 0.85, 72, 0.8);
      }
      animate(ctx, token, 4, () => {});
    } else if (roundObj.game === 'meter') {
      const pat = M.buildMeterPattern(roundObj.target.signature, roundObj.target.groupIndex, countSystem);
      const unit = pat.bottom === 4 || pat.groups.includes(2) ? 0.5 : 1 / 3;
      const barBeats = pat.eighths.length * unit;
      for (let bar = 0; bar < 2; bar++) {
        pat.eighths.forEach((step, idx) => {
          const strong = step.accent || step.pulse;
          const midi = idx === 0 ? 76 : step.accent ? 71 : strong ? 67 : 60;
          scheduleNote(ctx, bar * barBeats + idx * unit, unit * 0.65, midi, strong ? 0.82 : 0.36);
        });
      }
      animate(ctx, token, 2 * barBeats, () => {});
    } else {
      for (let b = 0; b < 4; b++) scheduleClick(ctx, b, b === 0, true);
      let at = 0;
      for (const item of roundObj.target.items) {
        if (!item.rest) scheduleNote(ctx, at, item.span * 0.88, 72, 0.82);
        at += item.span;
      }
      animate(ctx, token, 4, () => {});
    }
  }

  function renderEarChoices(roundObj) {
    const host = $('earAnswers');
    if (!host) return;
    host.replaceChildren();
    roundObj.choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rv-ear-choice';
      if (roundObj.game === 'pattern' && window.rhythmSvgDataUri) {
        const staffNotes = M.buildStaffNotesFromItems(choice.items, '4/4', countSystem);
        const svgData = window.rhythmSvgDataUri('4/4', [{ notes: staffNotes }], {
          beatTicks: true,
          doubleBar: true,
          minWidth: 260
        });
        const img = document.createElement('img');
        img.src = svgData.uri;
        img.alt = choice.label;
        const lbl = document.createElement('span');
        lbl.textContent = choice.label;
        btn.append(img, lbl);
      } else {
        btn.textContent = choice.label;
      }
      btn.onclick = () => {
        if (!earCurrent) return;
        const ok = choice.id === earCurrent.target.id;
        if (!earAnsweredThisRound) {
          earAnsweredThisRound = true;
          earAttempts++;
          if (ok) earSolved++;
          updateEarScore();
        }
        [...host.children].forEach(c => { c.classList.remove('is-correct', 'is-wrong'); });
        btn.classList.add(ok ? 'is-correct' : 'is-wrong');
        if ($('earFeedback')) {
          $('earFeedback').textContent = ok
            ? `Correct! ${earCurrent.target.label}. ${earCurrent.target.hint}`
            : `Not quite — listen again! Hint: ${earCurrent.target.hint}`;
        }
      };
      host.append(btn);
    });
  }

  function newEarRound() {
    earAnsweredThisRound = false;
    if (earGame === 'value') {
      const target = M.EAR_VALUE_BANK[Math.floor(Math.random() * M.EAR_VALUE_BANK.length)];
      earCurrent = { game: 'value', target, choices: M.EAR_VALUE_BANK };
      if ($('earPrompt')) $('earPrompt').textContent = 'Which note value fills this 4/4 bar?';
    } else if (earGame === 'meter') {
      const target = M.EAR_METER_BANK[Math.floor(Math.random() * M.EAR_METER_BANK.length)];
      earCurrent = { game: 'meter', target, choices: M.EAR_METER_BANK };
      if ($('earPrompt')) $('earPrompt').textContent = 'Which time signature matches the accents you hear?';
    } else {
      const pool = shuffleArray(M.EAR_PATTERN_BANK);
      const target = pool[0];
      const choices = shuffleArray(pool.slice(0, 3));
      earCurrent = { game: 'pattern', target, choices };
      if ($('earPrompt')) $('earPrompt').textContent = 'Which written 4/4 bar matches what you hear?';
    }
    if ($('earReplay')) $('earReplay').disabled = false;
    if ($('earFeedback')) $('earFeedback').textContent = 'Listening… choose your answer below.';
    renderEarChoices(earCurrent);
    playEarExample(earCurrent);
  }

  document.querySelectorAll('[data-ear-game]').forEach(btn => {
    btn.addEventListener('click', () => {
      stop();
      earGame = btn.dataset.earGame;
      document.querySelectorAll('[data-ear-game]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      earCurrent = null;
      if ($('earReplay')) $('earReplay').disabled = true;
      if ($('earAnswers')) $('earAnswers').replaceChildren();
      if ($('earFeedback')) $('earFeedback').textContent = '';
      if ($('earPrompt')) $('earPrompt').textContent = 'Press New round to hear an example.';
    });
  });

  if ($('earNew')) $('earNew').onclick = newEarRound;
  if ($('earReplay')) $('earReplay').onclick = () => playEarExample(earCurrent);

  // ── 12. Section 10 Exit Ticket Quiz ───────────────────────────────────────
  function renderQuiz() {
    const host = $('rvQuiz');
    if (!host) return;
    host.replaceChildren();
    M.QUIZ_QUESTIONS.forEach(q => {
      const fs = document.createElement('fieldset');
      fs.className = 'rv-quiz-item';
      fs.dataset.qid = q.id;
      const legend = document.createElement('legend');
      legend.textContent = q.prompt;
      fs.append(legend);
      q.choices.forEach((choiceText, idx) => {
        const lbl = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = q.id;
        input.value = String(idx);
        const span = document.createElement('span');
        span.textContent = choiceText;
        lbl.append(input, span);
        fs.append(lbl);
      });
      const fb = document.createElement('p');
      fb.className = 'rv-quiz-fb';
      fb.hidden = true;
      fs.append(fb);
      host.append(fs);
    });
  }

  if ($('rvQuizCheck')) {
    $('rvQuizCheck').onclick = () => {
      const answers = {};
      M.QUIZ_QUESTIONS.forEach(q => {
        const checked = document.querySelector(`input[name="${q.id}"]:checked`);
        if (checked) answers[q.id] = Number(checked.value);
      });
      const result = M.gradeQuiz(answers);
      result.details.forEach(d => {
        const fs = document.querySelector(`.rv-quiz-item[data-qid="${d.id}"]`);
        if (!fs) return;
        fs.classList.toggle('is-ok', d.ok);
        fs.classList.toggle('is-bad', !d.ok);
        const fb = fs.querySelector('.rv-quiz-fb');
        if (fb) {
          fb.hidden = false;
          fb.textContent = (d.ok ? '✓ Correct — ' : '✗ Check again — ') + d.explain;
        }
      });
      if ($('rvQuizResult')) {
        $('rvQuizResult').textContent = `Score: ${result.score} / ${result.total}`;
      }
    };
  }

  if ($('rvQuizReset')) {
    $('rvQuizReset').onclick = () => {
      document.querySelectorAll('#rvQuiz input[type="radio"]').forEach(r => { r.checked = false; });
      document.querySelectorAll('.rv-quiz-item').forEach(fs => {
        fs.classList.remove('is-ok', 'is-bad');
        const fb = fs.querySelector('.rv-quiz-fb');
        if (fb) { fb.hidden = true; fb.textContent = ''; }
      });
      if ($('rvQuizResult')) $('rvQuizResult').textContent = '';
    };
  }

  // ── Global Tabs, Transport, Counting Sync, Tap Tempo & Jump Links ─────────
  function setCountSystem(sys) {
    countSystem = ['numbers', 'takadimi', 'kodaly'].includes(sys) ? sys : 'numbers';
    if ($('rv-count-system')) $('rv-count-system').value = countSystem;
    document.querySelectorAll('[data-set-count]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.setCount === countSystem));
    });
    try {
      localStorage.setItem('rv-count-system-v1', countSystem);
    } catch (_e) { /* ignore */ }
    selectRow(row);
    renderBuilder();
    showMeter();
    showDots();
    renderGroove();
    showEcho();
    renderBeamingComparison();
    if (earCurrent && earCurrent.game === 'pattern') renderEarChoices(earCurrent);
  }

  if ($('rv-count-system')) {
    $('rv-count-system').value = countSystem;
    $('rv-count-system').onchange = () => setCountSystem($('rv-count-system').value);
  }

  document.querySelectorAll('[data-set-count]').forEach(btn => {
    btn.addEventListener('click', () => {
      setCountSystem(btn.dataset.setCount);
      $('rhythm-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  function selectTab(tabName) {
    if (!TABS.includes(tabName)) return;
    stop();
    activeTab = tabName;
    TABS.forEach(name => {
      const tab = $(`tab-${name}`);
      const panel = $(`panel-${name}`);
      const on = name === tabName;
      if (tab) {
        tab.setAttribute('aria-selected', String(on));
        tab.tabIndex = on ? 0 : -1;
      }
      if (panel) panel.hidden = !on;
    });
    updatePlayButtons(false);
    if (tabName === 'pyramid') setStatus(`${NAMES[row]} ${showRests ? 'rests' : 'notes'} · ${2 ** row} per bar`);
    if (tabName === 'builder') renderBuilder();
    if (tabName === 'meter') setStatus(`Time Signatures · ${$('meter-choice').value}`);
    if (tabName === 'dots') setStatus(`Dots & Ties · ${$('pair').selectedOptions[0].textContent}`);
    if (tabName === 'grooves') setStatus(`Drum Grooves · ${$('groove').selectedOptions[0].textContent}`);
    if (tabName === 'echo') setStatus(`Clap Echo · ${$('level').selectedOptions[0].textContent}`);
  }

  TABS.forEach((name, idx) => {
    const tab = $(`tab-${name}`);
    if (!tab) return;
    tab.onclick = () => selectTab(name);
    tab.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const nextIdx = (idx + (event.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
      const nextName = TABS[nextIdx];
      selectTab(nextName);
      $(`tab-${nextName}`)?.focus();
    });
  });

  function playActiveTab() {
    if (!$('rv-stop')?.hidden) { stop(); return; }
    if (activeTab === 'pyramid') playPyramid();
    else if (activeTab === 'builder') playBuilder();
    else if (activeTab === 'meter') playMeter();
    else if (activeTab === 'dots') playDots();
    else if (activeTab === 'grooves') playGroove();
    else if (activeTab === 'echo') startEcho();
  }

  if ($('rv-play')) $('rv-play').onclick = playActiveTab;
  if ($('rv-stop')) $('rv-stop').onclick = stop;

  if ($('tempo')) {
    $('tempo').oninput = () => {
      $('tempo-out').textContent = `${$('tempo').value} BPM`;
      if (!$('rv-stop')?.hidden) stop();
    };
  }

  if ($('rv-tap-tempo')) {
    $('rv-tap-tempo').onclick = () => {
      const now = performance.now();
      if (tapTimes.length && now - tapTimes[tapTimes.length - 1] > 2400) tapTimes.length = 0;
      tapTimes.push(now);
      if (tapTimes.length > 5) tapTimes.shift();
      if (tapTimes.length >= 2) {
        let sum = 0;
        for (let i = 1; i < tapTimes.length; i++) sum += tapTimes[i] - tapTimes[i - 1];
        const avgMs = sum / (tapTimes.length - 1);
        const bpm = Math.max(50, Math.min(144, Math.round(60000 / avgMs / 2) * 2));
        $('tempo').value = String(bpm);
        $('tempo-out').textContent = `${bpm} BPM`;
        setStatus(`Tempo set to ${bpm} BPM`);
      }
    };
  }

  document.querySelectorAll('[data-preview-beats]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const dur = Number(btn.dataset.previewBeats);
      const session = await begin();
      if (!session) return;
      const { ctx, token } = session;
      for (let b = 0; b < 4; b++) scheduleClick(ctx, b, b === 0);
      for (let t = 0; t < 4 - 0.001; t += dur) scheduleNote(ctx, t, dur, 69, 0.74);
      animate(ctx, token, 4, () => {});
    });
  });

  document.querySelectorAll('[data-jump-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.jumpTab;
      const action = btn.dataset.jumpAction;
      selectTab(tab);
      if (action === 'cut-tree') selectRow(3);
      else if (action === 'compare-34-68') { $('meter-choice').value = '6/8'; showMeter(); }
      else if (action === 'meter-78') { $('meter-choice').value = '7/8'; showMeter(); }
      else if (action === 'tied') { $('pair').value = 'tie'; showDots(); }
      else if (action === 'sync-tie') { $('pair').value = 'syncTie'; showDots(); }
      else if (action === 'mute-snare') { $('practice').value = 'mute'; renderGroove(); }
      else if (action === 'tresillo') { $('groove').value = 'tresillo'; renderGroove(); }
      else if (action === 'dotted-preset') {
        $('b-preset').value = 'dotted';
        builderMeter = BUILDER_PRESETS.dotted.meter;
        builderItems = BUILDER_PRESETS.dotted.items.map(i => ({ ...i }));
        saveBuilder();
        renderBuilder();
      } else if (action === 'dotted-echo') {
        $('level').value = '3';
        showEcho();
      }
      $('rhythm-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (!$('rv-stop')?.hidden || version > 0)) {
      stop();
    }
    if (round && event.code === 'Space' && !['SELECT', 'INPUT'].includes(event.target.tagName)) {
      event.preventDefault();
      if (!event.repeat) clap();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });

  // Initial render
  renderPyramidRows();
  renderBuilderPalette();
  setCountSystem(countSystem);
  renderSwingLab();
  renderWildTable();
  renderQuiz();
  updateEarScore();
  selectTab('pyramid');
})();
