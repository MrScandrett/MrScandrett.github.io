/* rhythm-values-model.js — DOM-free musical rhythm, meter, counting, and quiz model.
 * Shared by assets/js/rhythm-values.js in the browser and tests/rhythm-values.test.mjs in Node.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.RhythmValuesModel = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const NOTE_VALUES = [
    {
      id: 'whole',
      name: 'Whole',
      ukName: 'Semibreve',
      value: 1,
      beats: 4,
      fraction: '1/1',
      noteGlyph: '\uE1D2',
      restGlyph: '\uE4E3',
      numbersCount: '1 (hold 2, 3, 4)',
      takadimiCount: 'ta-a-a-a',
      kodalyCount: 'ta-a-a-a',
      noteShape: 'An open head with no stem.',
      restShape: 'Whole rest hangs down from the line.'
    },
    {
      id: 'half',
      name: 'Half',
      ukName: 'Minim',
      value: 2,
      beats: 2,
      fraction: '1/2',
      noteGlyph: '\uE1D3',
      restGlyph: '\uE4E4',
      numbersCount: '1 (2) · 3 (4)',
      takadimiCount: 'ta-a · ta-a',
      kodalyCount: 'ta-a · ta-a',
      noteShape: 'An open head with a stem.',
      restShape: 'Half rest sits on top of the line.'
    },
    {
      id: 'quarter',
      name: 'Quarter',
      ukName: 'Crotchet',
      value: 4,
      beats: 1,
      fraction: '1/4',
      noteGlyph: '\uE1D5',
      restGlyph: '\uE4E5',
      numbersCount: '1 · 2 · 3 · 4',
      takadimiCount: 'ta · ta · ta · ta',
      kodalyCount: 'ta · ta · ta · ta',
      noteShape: 'A filled head with a stem.',
      restShape: 'Quarter rest is a curved bolt.'
    },
    {
      id: 'eighth',
      name: 'Eighth',
      ukName: 'Quaver',
      value: 8,
      beats: 0.5,
      fraction: '1/8',
      noteGlyph: '\uE1D7',
      restGlyph: '\uE4E6',
      numbersCount: '1 & 2 & 3 & 4 &',
      takadimiCount: 'ta di · ta di · ta di · ta di',
      kodalyCount: 'ti-ti · ti-ti · ti-ti · ti-ti',
      noteShape: 'Beamed in pairs with one flag/beam.',
      restShape: 'Eighth rest has one flag.'
    },
    {
      id: 'sixteenth',
      name: 'Sixteenth',
      ukName: 'Semiquaver',
      value: 16,
      beats: 0.25,
      fraction: '1/16',
      noteGlyph: '\uE1D9',
      restGlyph: '\uE4E7',
      numbersCount: '1 e & a 2 e & a …',
      takadimiCount: 'ta ka di mi · ta ka di mi …',
      kodalyCount: 'ti-ri-ti-ri · ti-ri-ti-ri …',
      noteShape: 'Beamed in fours with two flags/beams.',
      restShape: 'Sixteenth rest has two flags.'
    }
  ];

  const COUNT_SYSTEMS = [
    { id: 'numbers', label: '1 e & a (Numbers)' },
    { id: 'takadimi', label: 'Takadimi (ta ka di mi)' },
    { id: 'kodaly', label: 'Kodály (ta / ti-ti)' }
  ];

  function normalizeCountSystem(system) {
    return ['numbers', 'takadimi', 'kodaly'].includes(system) ? system : 'numbers';
  }

  /**
   * Format a beat-grid position label across counting systems.
   * @param {number} pos Position in quarter-note beats from bar start
   * @param {string} meter Time signature string (e.g. '4/4', '6/8')
   * @param {string} system 'numbers' | 'takadimi' | 'kodaly'
   * @param {{ span?: number, rest?: boolean, triplet?: boolean, tripletIndex?: number }} [opts]
   * @returns {string}
   */
  function formatCountLabel(pos, meter, system = 'numbers', opts = {}) {
    const sys = normalizeCountSystem(system);
    const isCompound = meter === '6/8' || meter === '9/8' || meter === '12/8';

    if (opts.triplet) {
      const idx = Math.max(0, Math.min(2, opts.tripletIndex || 0));
      if (sys === 'takadimi') return ['ta', 'ki', 'da'][idx];
      if (sys === 'kodaly') return ['tri', 'o', 'la'][idx];
      const beatNum = Math.floor(pos + 0.0001) + 1;
      return [String(beatNum), 'trip', 'let'][idx];
    }

    if (isCompound) {
      const eighthIdx = Math.round(pos * 2);
      const inGroup = ((eighthIdx % 3) + 3) % 3;
      const groupNum = Math.floor(eighthIdx / 3) + 1;
      if (sys === 'takadimi') return ['ta', 'ki', 'da'][inGroup];
      if (sys === 'kodaly') return ['ta', 'ti', 'ti'][inGroup];
      return inGroup === 0 ? String(groupNum) : ['', 'la', 'li'][inGroup];
    }

    const beatNum = Math.floor(pos + 0.0001) + 1;
    const sub = Math.round(((pos % 1) + 1) % 1 * 4) % 4;

    if (sys === 'takadimi') {
      return ['ta', 'ka', 'di', 'mi'][sub] || 'ta';
    }

    if (sys === 'kodaly') {
      if (opts.rest) {
        if (opts.span >= 2) return 'shh';
        if (opts.span >= 1) return 'rest';
        return 'sh';
      }
      if (opts.span >= 4) return 'ta-4';
      if (opts.span >= 3) return 'ta-3';
      if (opts.span >= 2) return 'ta-a';
      if (sub === 0) {
        if (opts.span === 1) return 'ta';
        if (opts.span === 0.5) return 'ti';
        if (opts.span === 0.25) return 'ti';
        return 'ta';
      }
      return ['', 'ri', 'ti', 'ri'][sub] || 'ti';
    }

    if (sub === 0) return String(beatNum);
    return ['', 'e', '&', 'a'][sub] || '';
  }

  const BUILDER_TILES = [
    { id: 'w', label: 'Whole', value: 1, span: 4, dot: false, rest: false, glyph: '\uE1D2' },
    { id: 'dh', label: 'Dot Half', value: 2, span: 3, dot: true, rest: false, glyph: '\uE1D3.' },
    { id: 'h', label: 'Half', value: 2, span: 2, dot: false, rest: false, glyph: '\uE1D3' },
    { id: 'dq', label: 'Dot Qtr', value: 4, span: 1.5, dot: true, rest: false, glyph: '\uE1D5.' },
    { id: 'q', label: 'Quarter', value: 4, span: 1, dot: false, rest: false, glyph: '\uE1D5' },
    { id: 'de', label: 'Dot 8th', value: 8, span: 0.75, dot: true, rest: false, glyph: '\uE1D7.' },
    { id: 'e', label: 'Eighth', value: 8, span: 0.5, dot: false, rest: false, glyph: '\uE1D7' },
    { id: 's', label: '16th', value: 16, span: 0.25, dot: false, rest: false, glyph: '\uE1D9' },
    { id: 'rh', label: 'Half Rest', value: 2, span: 2, dot: false, rest: true, glyph: '\uE4E4' },
    { id: 'rq', label: 'Qtr Rest', value: 4, span: 1, dot: false, rest: true, glyph: '\uE4E5' },
    { id: 're', label: '8th Rest', value: 8, span: 0.5, dot: false, rest: true, glyph: '\uE4E6' },
    { id: 'rs', label: '16th Rest', value: 16, span: 0.25, dot: false, rest: true, glyph: '\uE4E7' }
  ];

  const BUILDER_PRESETS = {
    march: {
      meter: '4/4',
      items: [
        { value: 4, span: 1, rest: false, dot: false, label: 'Quarter' },
        { value: 4, span: 1, rest: false, dot: false, label: 'Quarter' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 4, span: 1, rest: false, dot: false, label: 'Quarter' }
      ]
    },
    syncopated: {
      meter: '4/4',
      items: [
        { value: 4, span: 1.5, rest: false, dot: true, label: 'Dot Qtr' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 4, span: 1, rest: true, dot: false, label: 'Qtr Rest' },
        { value: 4, span: 1, rest: false, dot: false, label: 'Quarter' }
      ]
    },
    dotted: {
      meter: '4/4',
      items: [
        { value: 4, span: 1.5, rest: false, dot: true, label: 'Dot Qtr' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 8, span: 0.75, rest: false, dot: true, label: 'Dot 8th' },
        { value: 16, span: 0.25, rest: false, dot: false, label: '16th' },
        { value: 4, span: 1, rest: false, dot: false, label: 'Quarter' }
      ]
    },
    waltz: {
      meter: '3/4',
      items: [
        { value: 4, span: 1, rest: false, dot: false, label: 'Quarter' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 4, span: 1, rest: false, dot: false, label: 'Quarter' }
      ]
    },
    jig: {
      meter: '6/8',
      items: [
        { value: 4, span: 1.5, rest: false, dot: true, label: 'Dot Qtr' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' }
      ]
    },
    polka: {
      meter: '2/4',
      items: [
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 8, span: 0.5, rest: false, dot: false, label: 'Eighth' },
        { value: 4, span: 1, rest: false, dot: false, label: 'Quarter' }
      ]
    }
  };

  function capacityForMeter(meter) {
    if (meter === '4/4') return 4;
    if (meter === '2/4') return 2;
    return 3;
  }

  function sumSpans(items) {
    return Math.round(items.reduce((sum, item) => sum + Number(item.span || 0), 0) * 100) / 100;
  }

  /**
   * Toggle between Note and Rest while preserving exact duration (including dots!).
   */
  function toggleItemRest(item) {
    return {
      ...item,
      rest: !item.rest
    };
  }

  function buildStaffNotesFromItems(items, meter, countSystem = 'numbers') {
    const groupSize = meter === '6/8' ? 1.5 : 1;
    let at = 0;
    const mapped = items.map(item => {
      const bucket = Math.floor((at + 0.0001) / groupSize);
      const count = formatCountLabel(at, meter, countSystem, { span: item.span, rest: Boolean(item.rest) });
      const note = {
        value: item.value,
        span: item.span,
        dot: Boolean(item.dot),
        rest: Boolean(item.rest),
        count,
        _bucket: bucket
      };
      at += item.span;
      return note;
    });

    for (let i = 0; i < mapped.length; i++) {
      const cur = mapped[i];
      if (cur.rest || cur.value < 8) continue;
      const prev = mapped[i - 1];
      const next = mapped[i + 1];
      const samePrev = prev && !prev.rest && prev.value >= 8 && prev._bucket === cur._bucket;
      const sameNext = next && !next.rest && next.value >= 8 && next._bucket === cur._bucket;
      if (samePrev || sameNext) cur.beam = cur._bucket;
    }
    return mapped;
  }

  function spanToValueAndDot(span) {
    const rounded = Math.round(span * 100) / 100;
    if (rounded >= 4) return { value: 1, dot: false, span: 4 };
    if (rounded >= 3) return { value: 2, dot: true, span: 3 };
    if (rounded >= 2) return { value: 2, dot: false, span: 2 };
    if (rounded >= 1.5) return { value: 4, dot: true, span: 1.5 };
    if (rounded >= 1) return { value: 4, dot: false, span: 1 };
    if (rounded >= 0.75) return { value: 8, dot: true, span: 0.75 };
    if (rounded >= 0.5) return { value: 8, dot: false, span: 0.5 };
    return { value: 16, dot: false, span: 0.25 };
  }

  /**
   * Convert an onset pattern (or custom Build-a-Bar item list) to accurate 4/4 staff notes,
   * preserving leading rests and beaming inside beats.
   */
  function echoPatternToStaffNotes(pattern, countSystem = 'numbers', customItems = null) {
    if (Array.isArray(customItems) && customItems.length) {
      return buildStaffNotesFromItems(customItems, '4/4', countSystem);
    }
    if (!Array.isArray(pattern) || !pattern.length) {
      return [{ value: 1, span: 4, rest: true, count: formatCountLabel(0, '4/4', countSystem, { span: 4, rest: true }) }];
    }

    const items = [];
    if (pattern[0] > 0.001) {
      const leading = spanToValueAndDot(pattern[0]);
      items.push({ ...leading, rest: true });
    }
    for (let i = 0; i < pattern.length; i++) {
      const start = pattern[i];
      const end = i + 1 < pattern.length ? pattern[i + 1] : 4;
      const rawSpan = Math.max(0.25, end - start);
      const spec = spanToValueAndDot(rawSpan);
      items.push({ ...spec, rest: false });
      const remainder = Math.round((rawSpan - spec.span) * 100) / 100;
      if (remainder >= 0.24) {
        const restSpec = spanToValueAndDot(remainder);
        items.push({ ...restSpec, rest: true });
      }
    }
    return buildStaffNotesFromItems(items, '4/4', countSystem);
  }

  const METERS = [
    ['2/4', [[1, 1]]],
    ['3/4', [[1, 1, 1]]],
    ['4/4', [[1, 1, 1, 1]]],
    ['5/4', [[3, 2], [2, 3]]],
    ['6/8', [[3, 3]]],
    ['7/8', [[2, 2, 3], [3, 2, 2], [2, 3, 2]]],
    ['9/8', [[3, 3, 3]]],
    ['12/8', [[3, 3, 3, 3]]]
  ];

  function buildMeterPattern(signature, groupIndex = 0, countSystem = 'numbers') {
    const entry = METERS.find(([sig]) => sig === signature) || METERS[1];
    const [, groupOptions] = entry;
    const groups = groupOptions[groupIndex] || groupOptions[0];
    const [top, bottom] = entry[0].split('/').map(Number);
    const simple = bottom === 4;
    const sys = normalizeCountSystem(countSystem);
    const eighths = [];

    groups.forEach((size, group) => {
      const count = simple ? size * 2 : size;
      for (let i = 0; i < count; i++) {
        let label;
        if (simple) {
          const quarterIdx = Math.floor(eighths.length / 2);
          if (sys === 'takadimi') label = i % 2 ? 'di' : 'ta';
          else if (sys === 'kodaly') label = 'ti';
          else label = i % 2 ? '&' : String(quarterIdx + 1);
        } else if (size === 2) {
          if (sys === 'takadimi') label = i === 0 ? 'ta' : 'di';
          else if (sys === 'kodaly') label = 'ti';
          else label = i === 0 ? String(group + 1) : '&';
        } else {
          if (sys === 'takadimi') label = ['ta', 'ki', 'da'][i] || 'ta';
          else if (sys === 'kodaly') label = i === 0 ? 'ta' : 'ti';
          else label = i === 0 ? String(group + 1) : ['', 'la', 'li'][i];
        }
        eighths.push({ label, group, accent: i === 0, pulse: simple && i % 2 === 0 });
      }
    });

    return { signature: entry[0], top, bottom, groups, eighths };
  }

  /**
   * Two-bar side-by-side comparison of 3/4 (2+2+2) followed immediately by 6/8 (3+3)
   * at the exact same eighth-note speed (0.5 quarter-beats per eighth).
   */
  function buildEqualEighthComparison(countSystem = 'numbers') {
    const bar34 = buildMeterPattern('3/4', 0, countSystem);
    const bar68 = buildMeterPattern('6/8', 0, countSystem);
    const unit = 0.5;
    const events = [];

    bar34.eighths.forEach((step, i) => {
      events.push({
        bar: '3/4',
        stepIndex: i,
        at: i * unit,
        dur: unit * 0.65,
        accent: step.pulse,
        downbeat: i === 0,
        label: step.label,
        midi: i === 0 ? 76 : step.pulse ? 69 : 60,
        velocity: i === 0 ? 0.88 : step.pulse ? 0.72 : 0.32
      });
    });

    bar68.eighths.forEach((step, i) => {
      events.push({
        bar: '6/8',
        stepIndex: i,
        at: 3 + i * unit,
        dur: unit * 0.65,
        accent: step.accent,
        downbeat: i === 0,
        label: step.label,
        midi: i === 0 ? 76 : step.accent ? 71 : 60,
        velocity: i === 0 ? 0.88 : step.accent ? 0.76 : 0.32
      });
    });

    return { unit, totalBeats: 6, events };
  }

  const PAIR_DEFS = [
    {
      id: 'qq',
      label: 'Quarter + quarter',
      durations: [1, 1],
      base: [1, 1],
      ext: [0, 0],
      labels: ['1 beat', '1 beat'],
      desc: 'Attack on 1 and 2. Both notes last one beat.',
      caption: 'Four quarter notes. Clap once on each number.',
      ticks: ['1', '2', '3', '4'],
      tied: false
    },
    {
      id: 'dqe',
      label: 'Dotted quarter + eighth',
      durations: [1.5, 0.5],
      base: [1, 0.5],
      ext: [0.5, 0],
      labels: ['1 + ½ beat', '½ beat'],
      desc: 'Count “1 & 2 &”. Attack on 1, hold through 2, then attack on the & of 2.',
      caption: 'The dot adds half of a quarter note (+½ beat). Clap again on “&”.',
      ticks: ['1', '&', '2', '&', '3', '&', '4', '&'],
      tied: false
    },
    {
      id: 'des',
      label: 'Dotted eighth + sixteenth',
      durations: [0.75, 0.25],
      base: [0.5, 0.25],
      ext: [0.25, 0],
      labels: ['½ + ¼ beat', '¼ beat'],
      desc: 'Count “1 e & a”. Attack on 1, hold through &, then attack on a.',
      caption: 'The dot adds half of an eighth note (+¼ beat). Clap again on “a”.',
      ticks: ['1', 'e', '&', 'a'],
      tied: false
    },
    {
      id: 'dhq',
      label: 'Dotted half + quarter',
      durations: [3, 1],
      base: [2, 1],
      ext: [1, 0],
      labels: ['2 + 1 beats', '1 beat'],
      desc: 'Count “1 2 3 4”. Hold the dotted half for beats 1–3, then attack beat 4.',
      caption: 'The dot adds half of a half note (+1 beat), making 3 beats.',
      ticks: ['1', '2', '3', '4'],
      tied: false
    },
    {
      id: 'tie',
      label: 'Tied quarter + eighth (= dotted quarter)',
      durations: [1.5, 0.5],
      base: [1, 0.5],
      ext: [0.5, 0],
      labels: ['1 tied to ½', '½ beat'],
      desc: 'A quarter tied to an eighth lasts 1½ beats—identical in sound to a dotted quarter!',
      caption: 'Tied quarter + eighth equals a dotted quarter. Only strike the first note of each tie.',
      ticks: ['1', '&', '2', '&', '3', '&', '4', '&'],
      tied: true
    },
    {
      id: 'syncTie',
      label: 'Syncopated tie across beat 3',
      durations: [1, 0.5, 1, 0.5, 1],
      base: [1, 0.5, 0.5, 0.5, 1],
      ext: [0, 0, 0.5, 0, 0],
      labels: ['1 beat', '½ beat', '½ tied to ½', '½ beat', '1 beat'],
      desc: 'In 4/4, notes crossing the middle of the bar (beat 3) are written as two tied eighths so beat 3 stays visible!',
      caption: 'Beat 2 “&” ties across beat 3—keeping the center of the 4/4 bar clear to read.',
      ticks: ['1', '&', '2', '&', '3', '&', '4', '&'],
      tied: true,
      syncopated: true
    }
  ];

  const GROOVE_PRESETS = [
    {
      id: 'rock',
      name: 'Rock backbeat',
      count: ['', '&'],
      hat: [0, 1, 2, 3, 4, 5, 6, 7],
      snare: [2, 6],
      kick: [0, 4],
      cue: 'Rock • Say “1 & 2 & 3 & 4 &”. Step on every number. Clap on 2 and 4 to feel the backbeat.'
    },
    {
      id: 'shuffle',
      name: 'Shuffle',
      count: ['', 'trip', 'let'],
      hat: [0, 2, 3, 5, 6, 8, 9, 11],
      snare: [3, 9],
      kick: [0, 6],
      cue: 'Shuffle • Say “1-trip-let” evenly. Pat your leg on “1” and “let”. The silent middle slot creates a swing lilt.'
    },
    {
      id: 'funk',
      name: 'Syncopated funk',
      count: ['', 'e', '&', 'a'],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      snare: [4, 12],
      kick: [0, 7, 10],
      cue: 'Funk • Count “2 e & a 3”. Feel the kick land on the “a” of 2, one sixteenth before beat 3.'
    },
    {
      id: 'tresillo',
      name: 'Tresillo / Pop',
      count: ['', '&'],
      hat: [0, 1, 2, 3, 4, 5, 6, 7],
      snare: [4],
      kick: [0, 3, 6],
      cue: 'Tresillo • Count “1 & 2 & 3 & 4 &”. The kick spells 3 + 3 + 2 eighth notes (1, & of 2, 4) under a steady hi-hat.'
    }
  ];

  function buildGrooveLanes(groove, countSystem = 'numbers') {
    const n = groove.count.length;
    const voices = [['Hi-hat', 'hat'], ['Snare', 'snare'], ['Kick', 'kick']];
    return voices.map(([name, key]) => {
      const notes = [];
      for (let beatIdx = 0; beatIdx < 4; beatIdx++) {
        const hits = [...groove[key]].filter(step => Math.floor(step / n) === beatIdx).sort((a, b) => a - b);
        if (!hits.length || (hits.length === 1 && hits[0] === beatIdx * n)) {
          notes.push({
            value: 4,
            span: 1,
            rest: !hits.length,
            count: formatCountLabel(beatIdx, '4/4', countSystem, { span: 1, rest: !hits.length })
          });
          continue;
        }
        for (let i = 0; i < n; i++) {
          const isRest = !hits.includes(beatIdx * n + i);
          const pos = beatIdx + i / n;
          notes.push({
            value: n === 4 ? 16 : 8,
            span: 1 / n,
            rest: isRest,
            beam: isRest ? undefined : beatIdx,
            triplet: n === 3 && i === 0,
            count: n === 3
              ? formatCountLabel(beatIdx, '4/4', countSystem, { triplet: true, tripletIndex: i })
              : formatCountLabel(pos, '4/4', countSystem, { span: 1 / n, rest: isRest })
          });
        }
      }
      return { name, notes };
    });
  }

  const SUBDIVISION_MODES = [
    {
      id: 'straight',
      label: 'Straight 8ths',
      ratios: [50, 50],
      offsets: [0, 0.5],
      syllables: ['1', '&'],
      desc: 'Equal 50 / 50 split. Each eighth note takes half the beat—found in rock, marches, and classical music.'
    },
    {
      id: 'light-swing',
      label: 'Light swing (60/40)',
      ratios: [60, 40],
      offsets: [0, 0.6],
      syllables: ['1', '…&'],
      desc: 'Common medium-up jazz swing: the first eighth lingers slightly past half, giving forward bounce without sounding stiff.'
    },
    {
      id: 'shuffle',
      label: 'Triplet shuffle (67/33)',
      ratios: [67, 33],
      offsets: [0, 2 / 3],
      syllables: ['1', '(trip) let'],
      desc: 'Exact 2:1 triplet ratio—like a quarter-eighth inside a triplet bracket. Standard blues shuffle and slow jazz swing.'
    },
    {
      id: 'triplets',
      label: 'Full triplets (33/33/33)',
      ratios: [33.3, 33.3, 33.4],
      offsets: [0, 1 / 3, 2 / 3],
      syllables: ['1', 'trip', 'let'],
      desc: 'Three equal notes squeezed into one beat. Say “1-trip-let” or “ta-ki-da” evenly without rushing.'
    },
    {
      id: 'dotted',
      label: 'Dotted 8th + 16th (75/25)',
      ratios: [75, 25],
      offsets: [0, 0.75],
      syllables: ['1', 'a'],
      desc: 'Sharper 3:1 snap—not jazz swing! Waiting until the final sixteenth gives marches and funk hooks a crisp edge.'
    }
  ];

  const WILD_RHYTHMS = [
    {
      id: 'rock-backbeat',
      name: 'Backbeat Drive',
      tradition: 'Rock & Pop',
      meter: '4/4',
      grouping: '4 quarter beats',
      bpm: 96,
      countText: '1 & 2 & 3 & 4 &',
      description: 'Steady eighth-note hi-hat with snare emphasis on beats 2 and 4—the backbeat.',
      events: [
        ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map(at => ({ at, dur: 0.15, voice: 'hat', velocity: 0.55 })),
        { at: 0, dur: 0.25, voice: 'kick', velocity: 0.88 },
        { at: 2, dur: 0.25, voice: 'kick', velocity: 0.85 },
        { at: 1, dur: 0.25, voice: 'snare', velocity: 0.86 },
        { at: 3, dur: 0.25, voice: 'snare', velocity: 0.86 }
      ],
      totalBeats: 4
    },
    {
      id: 'waltz',
      name: 'Waltz Pulse',
      tradition: 'Classical & Folk Dance',
      meter: '3/4',
      grouping: '3 quarter beats (1-2-3)',
      bpm: 112,
      countText: '1 · 2 · 3',
      description: 'Strong bass arrival on beat 1 followed by two lighter chordal pulses on beats 2 and 3.',
      events: [
        { at: 0, dur: 0.8, midi: 48, velocity: 0.9 },
        { at: 1, dur: 0.45, midi: 64, velocity: 0.55 },
        { at: 2, dur: 0.45, midi: 67, velocity: 0.55 }
      ],
      totalBeats: 3
    },
    {
      id: 'jig',
      name: 'Compound Sway (Jig)',
      tradition: 'Celtic / Compound Duple',
      meter: '6/8',
      grouping: '3 + 3 eighths',
      bpm: 108,
      countText: '1 la li · 2 la li',
      description: 'Two dotted-quarter beats per bar, each rolling in smooth groups of three eighths.',
      events: [
        { at: 0, dur: 0.4, midi: 74, velocity: 0.88 },
        { at: 0.5, dur: 0.4, midi: 71, velocity: 0.48 },
        { at: 1, dur: 0.4, midi: 69, velocity: 0.52 },
        { at: 1.5, dur: 0.4, midi: 72, velocity: 0.82 },
        { at: 2, dur: 0.4, midi: 71, velocity: 0.48 },
        { at: 2.5, dur: 0.4, midi: 67, velocity: 0.52 }
      ],
      totalBeats: 3
    },
    {
      id: 'tresillo',
      name: 'Tresillo (3+3+2)',
      tradition: 'Afro-Cuban & Global Pop',
      meter: '4/4',
      grouping: '3 + 3 + 2 eighths',
      bpm: 100,
      countText: '1 · (&) · (2) & · (3) · 4',
      description: 'Eight eighth notes sliced asymmetrically as 3 + 3 + 2 inside a standard 4/4 bar.',
      events: [
        ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5].map(at => ({ at, dur: 0.15, voice: 'hat', velocity: 0.4 })),
        { at: 0, dur: 0.25, voice: 'kick', velocity: 0.9 },
        { at: 1.5, dur: 0.25, voice: 'kick', velocity: 0.86 },
        { at: 3, dur: 0.25, voice: 'kick', velocity: 0.84 }
      ],
      totalBeats: 4
    },
    {
      id: 'son-clave',
      name: '3–2 Son Clave',
      tradition: 'Cuban Son & Salsa',
      meter: '4/4 (2 bars)',
      grouping: 'Bar 1: 3 attacks · Bar 2: 2 attacks',
      bpm: 104,
      countText: '1 (&) 2 & (3) · 4 | (1) 2 · 3 (4)',
      description: 'A two-bar timeline: three syncopated strokes in bar 1 (including the tresillo) answered by two on-beat strokes in bar 2.',
      events: [
        { at: 0, dur: 0.2, voice: 'perc', velocity: 0.9 },
        { at: 1.5, dur: 0.2, voice: 'perc', velocity: 0.88 },
        { at: 3, dur: 0.2, voice: 'perc', velocity: 0.86 },
        { at: 5, dur: 0.2, voice: 'perc', velocity: 0.88 },
        { at: 6, dur: 0.2, voice: 'perc', velocity: 0.86 }
      ],
      totalBeats: 8
    },
    {
      id: 'five-four',
      name: 'Asymmetric 5/4 (3 + 2)',
      tradition: 'Cool Jazz & Film Scores',
      meter: '5/4',
      grouping: '3 + 2 quarters',
      bpm: 120,
      countText: '1 2 3 · 1 2',
      description: 'An uneven five-beat bar built from a three-beat group plus a two-beat group.',
      events: [
        { at: 0, dur: 0.35, midi: 76, velocity: 0.9 },
        { at: 1, dur: 0.35, midi: 69, velocity: 0.5 },
        { at: 2, dur: 0.35, midi: 69, velocity: 0.5 },
        { at: 3, dur: 0.35, midi: 72, velocity: 0.8 },
        { at: 4, dur: 0.35, midi: 67, velocity: 0.5 }
      ],
      totalBeats: 5
    },
    {
      id: 'seven-eight',
      name: 'Balkan 7/8 (2 + 2 + 3)',
      tradition: 'Balkan Folk & Progressive Rock',
      meter: '7/8',
      grouping: '2 + 2 + 3 eighths',
      bpm: 112,
      countText: '1 & · 2 & · 3 la li',
      description: 'Two short pulses followed by one stretched three-eighth pulse—often called “short-short-long.”',
      events: [
        { at: 0, dur: 0.35, midi: 76, velocity: 0.9 },
        { at: 0.5, dur: 0.35, midi: 64, velocity: 0.45 },
        { at: 1, dur: 0.35, midi: 71, velocity: 0.8 },
        { at: 1.5, dur: 0.35, midi: 64, velocity: 0.45 },
        { at: 2, dur: 0.35, midi: 74, velocity: 0.85 },
        { at: 2.5, dur: 0.35, midi: 64, velocity: 0.45 },
        { at: 3, dur: 0.35, midi: 67, velocity: 0.45 }
      ],
      totalBeats: 3.5
    },
    {
      id: 'dotted-fanfare',
      name: 'Dotted March',
      tradition: 'Brass Fanfare',
      meter: '4/4',
      grouping: 'Dotted quarter + eighth + half',
      bpm: 92,
      countText: '1 (& 2) & · 3 (4)',
      description: 'The dotted quarter stretches across beat 2 before snapping forward on the “&” of 2 into beat 3.',
      events: [
        { at: 0, dur: 1.35, midi: 72, velocity: 0.88 },
        { at: 1.5, dur: 0.42, midi: 74, velocity: 0.78 },
        { at: 2, dur: 1.8, midi: 76, velocity: 0.9 }
      ],
      totalBeats: 4
    }
  ];

  const EAR_VALUE_BANK = [
    { id: 'whole', label: 'Whole notes (4 beats)', span: 4, hint: 'One sustained sound lasting all four clicks of the bar.' },
    { id: 'half', label: 'Half notes (2 beats)', span: 2, hint: 'Two sounds per bar—attack on beats 1 and 3.' },
    { id: 'quarter', label: 'Quarter notes (1 beat)', span: 1, hint: 'One sound lined up with every single metronome click.' },
    { id: 'eighth', label: 'Eighth notes (½ beat)', span: 0.5, hint: 'Two even sounds for every click: 1 & 2 & 3 & 4 &.' },
    { id: 'sixteenth', label: 'Sixteenth notes (¼ beat)', span: 0.25, hint: 'Four brisk sounds tucked inside every click: 1 e & a.' }
  ];

  const EAR_METER_BANK = [
    { id: '2/4', label: '2/4 · Simple Duple', signature: '2/4', groupIndex: 0, hint: 'Strong–weak march feel: ONE-two, ONE-two.' },
    { id: '3/4', label: '3/4 · Simple Triple', signature: '3/4', groupIndex: 0, hint: 'Three-beat waltz feel in pairs: ONE-and TWO-and THREE-and.' },
    { id: '4/4', label: '4/4 · Simple Quadruple', signature: '4/4', groupIndex: 0, hint: 'Four steady quarter beats: ONE two three four.' },
    { id: '6/8', label: '6/8 · Compound Duple', signature: '6/8', groupIndex: 0, hint: 'Two big swinging beats split in threes: ONE-la-li TWO-la-li.' },
    { id: '7/8', label: '7/8 · Asymmetric (2+2+3)', signature: '7/8', groupIndex: 0, hint: 'Short–short–long uneven pulse: two, two, then three eighths.' }
  ];

  const EAR_PATTERN_BANK = [
    {
      id: 'p1',
      label: 'Quarter, two eighths, half',
      items: [
        { value: 4, span: 1, rest: false, dot: false },
        { value: 8, span: 0.5, rest: false, dot: false },
        { value: 8, span: 0.5, rest: false, dot: false },
        { value: 2, span: 2, rest: false, dot: false }
      ],
      hint: 'Beat 1 is one note, beat 2 splits into two eighths, and beat 3 holds for two beats.'
    },
    {
      id: 'p2',
      label: 'Half, quarter rest, quarter',
      items: [
        { value: 2, span: 2, rest: false, dot: false },
        { value: 4, span: 1, rest: true, dot: false },
        { value: 4, span: 1, rest: false, dot: false }
      ],
      hint: 'Hold beat 1–2, stay silent on beat 3, and strike beat 4.'
    },
    {
      id: 'p3',
      label: 'Dotted quarter, eighth, half',
      items: [
        { value: 4, span: 1.5, rest: false, dot: true },
        { value: 8, span: 0.5, rest: false, dot: false },
        { value: 2, span: 2, rest: false, dot: false }
      ],
      hint: 'Beat 1 holds past beat 2, then kicks on the “&” of 2 into beat 3.'
    },
    {
      id: 'p4',
      label: 'Four sixteenths, quarter, two quarters',
      items: [
        { value: 16, span: 0.25, rest: false, dot: false },
        { value: 16, span: 0.25, rest: false, dot: false },
        { value: 16, span: 0.25, rest: false, dot: false },
        { value: 16, span: 0.25, rest: false, dot: false },
        { value: 4, span: 1, rest: false, dot: false },
        { value: 2, span: 2, rest: false, dot: false }
      ],
      hint: 'Burst of four quick sixteenths on beat 1, then quarter on 2 and half on 3.'
    },
    {
      id: 'p5',
      label: 'Quarter, quarter rest, two eighths, quarter',
      items: [
        { value: 4, span: 1, rest: false, dot: false },
        { value: 4, span: 1, rest: true, dot: false },
        { value: 8, span: 0.5, rest: false, dot: false },
        { value: 8, span: 0.5, rest: false, dot: false },
        { value: 4, span: 1, rest: false, dot: false }
      ],
      hint: 'Beat 2 is completely silent; beat 3 splits into “3 &”.'
    },
    {
      id: 'p6',
      label: 'Two eighths, quarter, dotted quarter, eighth',
      items: [
        { value: 8, span: 0.5, rest: false, dot: false },
        { value: 8, span: 0.5, rest: false, dot: false },
        { value: 4, span: 1, rest: false, dot: false },
        { value: 4, span: 1.5, rest: false, dot: true },
        { value: 8, span: 0.5, rest: false, dot: false }
      ],
      hint: 'Starts “1 & 2”, then stretches beat 3 into the “&” of 4.'
    }
  ];

  const QUIZ_QUESTIONS = [
    {
      id: 'q1',
      prompt: '1. In 4/4 time, how many sixteenth notes equal one dotted quarter note?',
      choices: ['4 sixteenth notes', '6 sixteenth notes', '8 sixteenth notes'],
      correct: 1,
      explain: 'A dotted quarter lasts 1.5 beats. One beat holds 4 sixteenths, so 1.5 × 4 = 6 sixteenth notes.'
    },
    {
      id: 'q2',
      prompt: '2. Why does 6/8 feel different from 3/4 even though both contain six eighth notes?',
      choices: [
        '6/8 groups eighths in threes (two big beats), while 3/4 groups them in pairs (three beats)',
        '6/8 is always played twice as fast as 3/4',
        '3/4 uses rests on beats 2 and 3'
      ],
      correct: 0,
      explain: 'Beaming and accents divide six eighths into 3 + 3 in compound duple 6/8, versus 2 + 2 + 2 in simple triple 3/4.'
    },
    {
      id: 'q3',
      prompt: '3. What does a dot placed directly after a notehead do to its duration?',
      choices: [
        'It always adds exactly ½ beat',
        'It adds half of that note’s own value (multiplying by 1.5)',
        'It doubles the note’s length'
      ],
      correct: 1,
      explain: 'A dot adds 50% of whatever note it follows: a dotted half gets +1 beat (total 3), while a dotted quarter gets +½ beat (total 1.5).'
    },
    {
      id: 'q4',
      prompt: '4. What is the difference between a tie and a slur?',
      choices: [
        'A tie joins two notes of the same pitch into one unbroken duration; a slur connects different pitches smoothly',
        'A tie is only used for rests',
        'A slur makes the second note louder'
      ],
      correct: 0,
      explain: 'You strike only the first note of a tie; a slur indicates legato phrasing across different pitches.'
    },
    {
      id: 'q5',
      prompt: '5. How do you tell a whole rest apart from a half rest on a staff?',
      choices: [
        'The whole rest is round; the half rest is square',
        'The whole rest hangs down from a line (heavier); the half rest sits on top of a line (like a hat)',
        'They look identical and depend on tempo'
      ],
      correct: 1,
      explain: 'Memory trick: a “whole” holds more weight so it hangs below the line, while a “half” sits on top like a hat.'
    },
    {
      id: 'q6',
      prompt: '6. In standard 4/4 engraving, why should you split a note across the middle of the bar (beat 3) using a tie?',
      choices: [
        'To keep beats 1–2 and beats 3–4 visually clear at a glance',
        'Because computers cannot draw notes longer than 1 beat',
        'To turn 4/4 into 2/4'
      ],
      correct: 0,
      explain: 'Showing beat 3 across the “invisible barline” lets sight-readers spot the halfway mark of the measure instantly.'
    },
    {
      id: 'q7',
      prompt: '7. In 4/4 time, what does a bracketed “3” (triplet) over three eighth notes tell you?',
      choices: [
        'Play all three notes across 3 beats',
        'Fit all three equal notes into the time normally taken by two eighth notes (1 beat)',
        'Accent only the third note'
      ],
      correct: 1,
      explain: 'A triplet borrows three equal subdivisions into the span of two—splitting one quarter-note beat into thirds.'
    },
    {
      id: 'q8',
      prompt: '8. What happens when you place an accent or a chord anticipation on the “&” of 2 and hold over beat 3?',
      choices: [
        'Syncopation — stressing an unexpected offbeat instead of the main pulse',
        'A key change',
        'Simple duple meter'
      ],
      correct: 0,
      explain: 'Syncopation highlights weak subdivisions or ties over strong beats so the groove feels buoyant.'
    },
    {
      id: 'q9',
      prompt: '9. Which asymmetric grouping splits 7/8 into “short–short–long” pulses?',
      choices: ['3 + 2 + 2', '2 + 2 + 3', '4 + 4'],
      correct: 1,
      explain: '2 + 2 + 3 gives two quick two-eighth pulses followed by one three-eighth pulse.'
    },
    {
      id: 'q10',
      prompt: '10. Which UK note name corresponds to a US quarter note (1 beat in 4/4)?',
      choices: ['Quaver', 'Minim', 'Crotchet'],
      correct: 2,
      explain: 'Semibreve = whole, minim = half, crotchet = quarter, quaver = eighth, semiquaver = sixteenth.'
    }
  ];

  function gradeQuiz(answers) {
    let score = 0;
    const details = QUIZ_QUESTIONS.map((q, idx) => {
      const picked = answers[q.id];
      const ok = Number(picked) === q.correct;
      if (ok) score++;
      return { id: q.id, index: idx, picked, correct: q.correct, ok, explain: q.explain };
    });
    return { score, total: QUIZ_QUESTIONS.length, details };
  }

  // ── Fruit Beats: word rhythms for younger grades ─────────────────────────
  // Every fruit fills exactly one quarter-note beat; its syllables are the notes.
  // Say the word in time with the click and you are playing the rhythm.
  const FRUITS = [
    {
      id: 'pear', name: 'Pear', syllables: ['Pear'], hint: '1 sound',
      notes: [{ value: 4, span: 1 }],
      music: 'quarter note'
    },
    {
      id: 'apple', name: 'Apple', syllables: ['Ap', 'ple'], hint: '2 even sounds',
      notes: [{ value: 8, span: 0.5 }, { value: 8, span: 0.5 }],
      music: 'two eighth notes'
    },
    {
      id: 'blueberry', name: 'Blueberry', syllables: ['Blue', 'ber', 'ry'], hint: '3 even sounds',
      notes: [{ value: 8, span: 1 / 3, triplet: true }, { value: 8, span: 1 / 3 }, { value: 8, span: 1 / 3 }],
      music: 'an eighth-note triplet'
    },
    {
      id: 'pineapple', name: 'Pineapple', syllables: ['Pine', 'ap', 'ple'], hint: 'long, quick-quick',
      notes: [{ value: 8, span: 0.5 }, { value: 16, span: 0.25 }, { value: 16, span: 0.25 }],
      music: 'an eighth and two sixteenths'
    },
    {
      id: 'watermelon', name: 'Watermelon', syllables: ['Wa', 'ter', 'mel', 'on'], hint: '4 quick sounds',
      notes: [{ value: 16, span: 0.25 }, { value: 16, span: 0.25 }, { value: 16, span: 0.25 }, { value: 16, span: 0.25 }],
      music: 'four sixteenth notes'
    },
    {
      id: 'shh', name: 'Shh', syllables: ['shh'], hint: 'empty plate = quiet',
      notes: [{ value: 4, span: 1, rest: true }],
      music: 'a quarter rest'
    }
  ];

  const FRUIT_BY_ID = Object.fromEntries(FRUITS.map(f => [f.id, f]));

  // One basket slot per beat of 4/4. Empty slots (null) are left out of the staff.
  function fruitBarToNotes(slots) {
    const notes = [];
    slots.forEach((id, beatIndex) => {
      const fruit = FRUIT_BY_ID[id];
      if (!fruit) return;
      let at = beatIndex;
      fruit.notes.forEach((n, i) => {
        notes.push({
          value: n.value,
          span: n.span,
          rest: Boolean(n.rest),
          triplet: Boolean(n.triplet),
          beam: n.rest || fruit.notes.length < 2 ? undefined : beatIndex,
          count: fruit.syllables[i],
          fruit: fruit.id,
          beat: beatIndex,
          syllable: i,
          at
        });
        at += n.span;
      });
    });
    return notes;
  }

  return {
    FRUITS,
    fruitBarToNotes,
    NOTE_VALUES,
    COUNT_SYSTEMS,
    BUILDER_TILES,
    BUILDER_PRESETS,
    METERS,
    PAIR_DEFS,
    GROOVE_PRESETS,
    SUBDIVISION_MODES,
    WILD_RHYTHMS,
    EAR_VALUE_BANK,
    EAR_METER_BANK,
    EAR_PATTERN_BANK,
    QUIZ_QUESTIONS,
    formatCountLabel,
    capacityForMeter,
    sumSpans,
    toggleItemRest,
    buildStaffNotesFromItems,
    echoPatternToStaffNotes,
    buildMeterPattern,
    buildEqualEighthComparison,
    buildGrooveLanes,
    gradeQuiz
  };
});
