/* Paired guitar notation and tablature using the shared Bravura engraving symbols.
   Guitar treble notation is written one octave above the sounding MIDI pitch. */
(() => {
  'use strict';
  const MN = window.MusicNotation;
  const opens = [40, 45, 50, 55, 59, 64];
  const ns = 'http://www.w3.org/2000/svg';
  const esc = MN.escape;
  const line = (x1, y1, x2, y2, cls = '') => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const text = (x, y, value, cls = '', anchor = 'middle') => `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${esc(value)}</text>`;

  function pitchFor(n, options) {
    const midi = opens[n.string] + n.fret + 12;
    if (options.scale && options.root != null) {
      const rootName = window.GuitarTheory.noteName(options.root, options.root, options.scale);
      const letter = 'CDEFGAB'.indexOf(rootName[0]);
      const interval = (midi - options.root + 120) % 12;
      const index = options.scale.intervals.indexOf(interval);
      const degree = Number(options.scale.degrees[index]?.match(/\d+/)?.[0]);
      if (degree) {
        const l = (letter + degree - 1) % 7;
        const naturals = [0,2,4,5,7,9,11];
        let a = (midi - naturals[l] + 120) % 12;
        if (a > 6) a -= 12;
        if (Math.abs(a) <= 2) {
          const o = (midi - a - naturals[l]) / 12 - 1;
          return MN.parsePitch('CDEFGAB'[l] + ({'-2':'bb','-1':'b',0:'',1:'#',2:'##'}[a]) + o);
        }
      }
    }
    return MN.fromMidi(midi, options.preferFlat);
  }

  /* Put notes into bars. A note's `beats` is its length in quarter notes (default: one step of the
     exercise's subdivision); `meter` is beats per bar; a `pickup` starts the tune on the last beats of
     an otherwise empty first bar. Every note gets { index, start, beats } inside its bar. */
  function layoutBars(notes, { meter = 4, pickup = 0, subdivision = 1 } = {}) {
    const bars = [];
    let at = pickup ? meter - pickup : 0;
    notes.forEach((n, index) => {
      const beats = n.beats || 1 / subdivision;
      const bar = Math.floor(at / meter + 1e-6);
      (bars[bar] ||= []).push({ index, start: at - bar * meter, beats });
      at += beats;
    });
    const last = Math.max(0, bars.length - 1);
    const end = at - last * meter;
    // A tune with a pickup ends on a short bar that the pickup completes; anything else is filled with rests.
    return { bars, rest: pickup && Math.abs(end + pickup - meter) < 1e-6 ? 0 : Math.max(0, meter - end), end };
  }

  function render(host, notes, options = {}) {
    host._guitarScoreObserver?.disconnect();
    host._guitarScorePrefs?.();
    // Note names / colours: redraw this score when the student changes them.
    host._guitarScorePrefs = MN.onPreferencesChange ? MN.onPreferencesChange(() => { if (!host.isConnected) return; lastBars = 0; draw(); }) : null;
    host.classList.add('guitar-score');
    let active = -1, lastBars = 0;
    const subdivision = Number(options.subdivision) === 2 ? 2 : 1;
    const meter = options.meter || 4;
    const timed = notes.some(n => n.beats);
    const { bars, rest, end: lastEnd } = layoutBars(notes, { meter, pickup: options.pickup, subdivision });
    function draw() {
      const barsPerSystem = options.printCompact ? 2 : host.clientWidth >= 860 ? 2 : 1;
      if (barsPerSystem === lastBars) return;
      lastBars = barsPerSystem;
      const systems = [];
      const measures = bars.length;
      const width = options.printCompact ? 800 : barsPerSystem === 2 ? 1080 : 600;
      const start = 100, right = width - 20;
      const barWidth = (right - start) / barsPerSystem;
      const bottom = 160, space = 12, tabTop = options.printCompact ? 205 : 250, tabGap = options.printCompact ? 12 : 14;
      const pickY = options.printCompact ? 292 : 348, countY = options.printCompact ? 318 : 374;
      for (let bar = 0; bar < measures; bar += barsPerSystem) {
        const count = Math.min(barsPerSystem, measures - bar);
        const end = start + count * barWidth;
        let svg = `<title>${esc(options.title || 'Guitar exercise')} · measures ${bar + 1}–${bar + count}</title>`;
        const number = options.pickup ? bar : bar + 1; // the pickup bar isn't counted
        svg += text(14, 22, number ? `m. ${number}` : 'pickup', 'gs-measure', 'start');
        for (let i = 0; i < 5; i++) svg += line(12, bottom - i * space, end, bottom - i * space, 'gs-staff');
        for (let i = 0; i < 6; i++) svg += line(12, tabTop + i * tabGap, end, tabTop + i * tabGap, 'gs-staff');
        svg += MN.clef('treble', 18, bottom, space / 2);
        svg += text(34, 188, '8', 'gs-octave');
        svg += text(70, 130, meter, 'gs-time') + text(70, 154, '4', 'gs-time');
        ['T','A','B'].forEach((c,i) => { svg += text(31, tabTop + 20 + i * 18, c, 'gs-tab-clef'); });
        ['e','B','G','D','A','E'].forEach((c,i) => { svg += text(60, tabTop + i * tabGap + 4, c, 'gs-string'); });
        if (!options.printCompact) svg += text(12, 216, 'Pitch', 'gs-row-label', 'start');
        svg += text(12, pickY, notes.some(n => n.pluck) ? 'Pluck' : 'Pick', 'gs-row-label', 'start');
        svg += text(12, countY, 'Count', 'gs-row-label', 'start');
        for (let localBar = 0; localBar < count; localBar++) {
          const measure = bar + localBar;
          const x0 = start + localBar * barWidth;
          const beatWidth = (barWidth - 30) / meter;
          const accidentalState = new Map();
          const positions = [];
          if (measure === measures - 1) for (let at = lastEnd; at < lastEnd + rest - 1e-6; at += 1 / subdivision) {
            svg += MN.glyph(subdivision === 2 ? 'rest8' : 'restQuarter', x0 + 28 + at * beatWidth - 5, 136, space);
          }
          for (const { index, start: at, beats } of bars[measure]) {
            const x = x0 + 28 + at * beatWidth;
            const spacing = beatWidth * Math.min(1, beats);
            const n = notes[index];
            const beat = Math.floor(at + 1e-6) + 1, within = at - beat + 1;
            const pitch = pitchFor(n, options);
            const y = bottom - (pitch.diatonic - MN.clefs.treble.bottom) * space / 2;
            const step = pitch.diatonic - MN.clefs.treble.bottom;
            const key = `${pitch.l}:${pitch.o}`;
            const previous = accidentalState.get(key) || 0;
            const showAccidental = previous !== pitch.a;
            accidentalState.set(key, pitch.a);
            const beamed = beats < 1;
            if (beamed) positions.push({ x, y, beat, beats, finger: n.finger || '0' });
            const triplet = Math.abs(beats * 3 - 1) < 1e-6;
            // Count every beat a held note covers ("1–2"), so students keep counting through it.
            const held = Math.floor(at + beats + 1e-6);
            const countLabel = within > .01 ? (triplet && within > .5 ? 'a' : '&') : held > beat ? `${beat}–${held}` : beat;
            const pick = n.pluck || (timed ? (within > .01 ? '↑' : '↓') : index % 2 ? '↑' : '↓');
            const dotted = beats === 3 || beats === 1.5;
            const lengthName = triplet ? 'triplet eighth' : { 0.5: 'eighth', 1: 'quarter', 1.5: 'dotted quarter', 2: 'half', 3: 'dotted half', 4: 'whole' }[beats];
            const description = `Note ${index + 1}, ${MN.pitchNameWithOctave(pitch)} written, ${timed ? `${lengthName} note, ` : ''}string ${6 - n.string}, fret ${n.fret}, ${n.finger ? 'finger ' + n.finger : 'open string'}, count ${countLabel}`;
            svg += `<g class="gs-note" data-note="${index}" data-midi="${opens[n.string]+n.fret}" data-fret="${n.fret}" data-finger="${n.finger}" data-beats="${beats}" role="button" tabindex="0" aria-label="${esc(description)}">`;
            svg += `<rect class="gs-hit" x="${x - spacing / 2}" y="30" width="${spacing}" height="354" rx="5"/>`;
            MN.ledgerSteps(step).forEach(s => { svg += line(x-12, bottom-s*6, x+12, bottom-s*6, 'gs-ledger'); });
            if (showAccidental) svg += MN.accidental(pitch.a, x - 23, y, space);
            // Eighth-note stems and beams are drawn together below.
            svg += beamed ? MN.glyph('quarter', x - 7.08, y, space) : MN.note(x, y, space, beats, dotted, true, '', step % 2 === 0);
            if (MN.preferredHead) svg += MN.preferredHead(pitch, x, y, beats >= 2 ? 2 : 1, space, 'mn-nhead');
            // Beamed notes get their finger numbers with the beam, below.
            if (!beamed) svg += text(x, Math.min(78, y - 63), n.finger || '0', 'gs-finger');
            if (!options.printCompact) svg += text(x, 216, MN.pitchName(pitch), 'gs-pitch');
            const tabY = tabTop + (5 - n.string) * tabGap;
            svg += `<rect class="gs-fret-bg" x="${x-13}" y="${tabY-11}" width="26" height="22" rx="3"/>`;
            svg += text(x, tabY + 5, n.fret, 'gs-fret');
            svg += text(x, pickY, pick, 'gs-pick');
            svg += text(x, countY, countLabel, 'gs-count');
            svg += '</g>';
          }
          // One beam per beat: pairs of eighths, or a triplet with its 3.
          new Set(positions.map(p => p.beat)).forEach(beat => {
            const group = positions.filter(p => p.beat === beat);
            const last = group[group.length - 1];
            const beamY = Math.min(...group.map(p => p.y)) - 42;
            group.forEach(p => {
              svg += line(p.x + 5.64, p.y, p.x + 5.64, beamY, 'gs-stem');
              svg += text(p.x, Math.min(78, beamY - 21), p.finger, 'gs-finger');
            });
            if (group.length > 1) svg += line(group[0].x+5.64, beamY, last.x+5.64, beamY, 'gs-beam');
            else svg += MN.glyph('flag8Up', last.x+5.64, beamY, space);
            if (group.length === 3) svg += text(group[1].x + 5.64, beamY - 6, '3', 'gs-triplet');
          });
          svg += line(x0, 112, x0, 160, 'gs-bar') + line(x0, tabTop, x0, tabTop + 5 * tabGap, 'gs-bar');
        }
        svg += line(end,112,end,160,'gs-bar') + line(end,tabTop,end,tabTop+5*tabGap,'gs-bar');
        if (bar + count === measures) svg += line(end-5,112,end-5,160,'gs-bar') + line(end-5,tabTop,end-5,tabTop+5*tabGap,'gs-bar');
        const system = document.createElementNS(ns, 'svg');
        system.setAttribute('viewBox', `0 0 ${width} ${options.printCompact ? 336 : 394}`);
        system.setAttribute('aria-label', `${options.title || 'Guitar exercise'}: staff and tablature, starting at measure ${bar + 1}`);
        system.classList.add('gs-system');
        system.innerHTML = svg;
        const wrapper = document.createElement('div'); wrapper.className = 'gs-system-wrap'; wrapper.append(system); systems.push(wrapper);
      }
      host.replaceChildren(...systems);
      highlight(active, false);
    }
    function highlight(index, follow = true) {
      active = index;
      host.querySelectorAll('.gs-note').forEach(el => {
        const current = Number(el.dataset.note) === index;
        el.classList.toggle('is-current', current);
        el.setAttribute('aria-pressed', String(current));
      });
      if (follow) host.querySelector('.gs-note.is-current')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    const select = event => {
      if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
      const target = event.target.closest('.gs-note');
      if (!target) return;
      event.preventDefault();
      options.onSelect?.(Number(target.dataset.note));
    };
    host.onclick = select; host.onkeydown = select;
    draw();
    host._guitarScoreObserver = new ResizeObserver(draw);
    host._guitarScoreObserver.observe(host);
    return { highlight };
  }
  window.GuitarScore = { render, pitchFor, layoutBars };
})();
