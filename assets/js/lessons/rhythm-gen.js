/* rhythm-gen.js — writes, counts and draws rhythms for the trainer's rhythm room (rhythm-practice.js).
 * Time is in ticks, 12 to a quarter note, so sixteenths (3) and triplets (4) are both exact.
 * Nothing here touches the page: make() returns data, svg() returns markup.
 * Tests: tests/rhythm-gen.test.mjs
 *
 * Set numbers are saved in students' records and used by trainer-curriculum.mjs. Add new sets at the end. */
window.RhythmGen = (() => {
  'use strict';
  const TICKS = { w:48, H:36, h:24, d:18, q:12, D:9, e:6, s:3, t:4, y:24, r:12, x:6 };
  const NAMES = { w:'whole', H:'dotted half', h:'half', d:'dotted quarter', q:'quarter', D:'dotted eighth', e:'eighth',
    s:'sixteenth', t:'triplet eighth', y:'half rest', r:'quarter rest', x:'eighth rest', R:'bar of rest' };
  const RESTS = 'yrxR';
  const length = cell => [...cell].reduce((n, k) => n + (TICKS[k] || 0), 0);

  // A meter is its two numbers plus the ticks in each felt beat.
  const M = {
    '2/4': [[12,12]], '3/4': [[12,12,12]], '4/4': [[12,12,12,12]], '5/4': [[12,12,12,12,12]],
    '6/8': [[18,18]], '9/8': [[18,18,18]], '12/8': [[18,18,18,18]],
    '5/8': [[18,12],[12,18]], '7/8': [[12,12,18],[18,12,12],[12,18,12]]
  };
  // cells: what may appear. `need`: one choice from each list always appears, so a set teaches what it names.
  const COMPOUND = ['d','eee','qe','eq'];
  const SETS = [
    { title:'Steady pulse', group:'Foundations', tip:'Tap once per note. Let longer notes ring.', meters:['4/4'], cells:['q','q','h'], need:[['h']] },
    { title:'Rests & eighths', group:'Foundations', tip:'Count 1 & 2 & 3 & 4 &. Keep counting through rests.', meters:['4/4'], cells:['q','ee','r','h'], need:[['r'],['ee']] },
    { title:'Dots & ties', group:'Foundations', tip:'A dot adds half the value. A tie joins two notes into one attack.', meters:['4/4'], cells:['q','ee','de','h'], need:[['de'],['q~ee','ee~ee']] },
    { title:'Syncopation', group:'Foundations', tip:'Feel the offbeats. A rest on the beat moves the attack to the &.', meters:['4/4'], cells:['q','ee','xe','eqe','xexe'], need:[['eqe','xexe','ee~ee','xeq']] },
    { title:'Compound · 6/8', group:'Meters', tip:'Count ONE two three FOUR five six. Each click covers three eighths.', meters:['6/8'], cells:COMPOUND, need:[['eee','qe','eq']] },
    { title:'Triplets', group:'Subdividing', tip:'Fit three evenly spaced notes under each 3 into one beat.', meters:['4/4'], cells:['q','ee','ttt','r'], need:[['ttt']] },
    { title:'Sixteenths', group:'Subdividing', tip:'Count 1 e & a. Each sixteenth lasts a quarter of a beat.', meters:['4/4'], cells:['q','ee','ssss','ess','sse','Ds'], need:[['ssss','ess','sse']] },
    { title:'Changing meters', group:'Meters', tip:'The beat stays the same length. Only the number of beats in the bar changes.', meters:['2/4','3/4','4/4'], change:true, minBars:2, cells:['q','ee','r','h'], need:[] },
    { title:'Ties across the barline', group:'Subdividing', tip:'Keep counting through the tie. Beat 1 of the next bar is felt, not tapped.', meters:['4/4','3/4'], overBar:true, minBars:2, cells:['q','ee','h'], need:[] },
    { title:'9/8 and 12/8', group:'Meters', tip:'Three or four big beats. Each click covers three eighths.', meters:['9/8','12/8'], cells:COMPOUND, need:[['qe','eq'],['eee']] },
    { title:'Odd meters', group:'Meters', tip:'The clicks are uneven: some beats hold two eighths, others three. The eighth note never changes.', meters:['5/8','7/8','5/4'], cells:['q','ee',...COMPOUND], need:[['ee','eee']] },
    { title:'3/4 and 6/8', group:'Meters', tip:'Both bars hold six eighths. 3/4 has three beats of two; 6/8 has two beats of three.', meters:['3/4','6/8'], change:true, minBars:2, cells:['q','ee',...COMPOUND], need:[] },
    { title:'Three against two', group:'Two hands', tip:'Say “together, right, left, right” when the right hand has three.', poly:['qqq','dd'] },
    { title:'Four against three', group:'Two hands', tip:'Say “pass the gold-en but-ter” when the right hand has four.', poly:['DDDD','qqq'] },
    { title:'Mixed reading', group:'Subdividing', tip:'Look for the smallest note first and count that subdivision throughout.', meters:['4/4','3/4'], minBars:2, cells:['q','ee','r','xe','ttt','ssss','ess','sse','de','eqe'], need:[['ttt'],['ssss','ess','sse'],['de','eqe']] }
  ];

  // `like` is another piece whose meters (and beat groupings) to copy.
  function make(which, { bars: wanted = 1, random = Math.random, like = null } = {}) {
    const set = SETS[which], count = like ? like.bars.length : Math.max(wanted, set.minBars || 1);
    const pick = list => list[Math.floor(random() * list.length)];
    if (set.poly) return finish(which, polyBars(set, count, pick));
    // Meters first, so a "changing" set always changes and the others keep one meter throughout.
    let meter = pick(set.meters), plan = pick(M[meter]);
    const bars = [];
    if (like) for (const b of like.bars) {
      const beats = b.beats.map((t, i) => (b.beats[i + 1] ?? b.ticks) - t);
      bars.push({ meter: b.meter, beats, cells: Array(beats.length).fill(null) });
    }
    else for (let i = 0; i < count; i++) {
      if (i && set.change && (i === 1 || random() < .6)) { meter = pick(set.meters.filter(m => m !== meter)); plan = pick(M[meter]); }
      bars.push({ meter, beats: plan, cells: Array(plan.length).fill(null) });
    }
    const starts = bar => bar.beats.map((_, i) => i);
    // A cell covers whole beats. A two-beat cell in 4/4 starts on beat 1 or 3, so beat 3 stays readable.
    function fits(bar, at, cell) {
      let left = length(cell), i = at;
      while (left > 0 && i < bar.beats.length && bar.cells[i] === null) left -= bar.beats[i++];
      if (left !== 0) return 0;
      const span = i - at;
      return span > 1 && bar.beats.length === 4 && at % 2 ? 0 : span;
    }
    function place(bar, at, cell) {
      const span = fits(bar, at, cell);
      for (let i = 0; i < span; i++) bar.cells[at + i] = i ? '' : cell;
      return span;
    }
    for (const choices of set.need) {
      const spots = bars.flatMap(bar => starts(bar).flatMap(at => choices.filter(c => fits(bar, at, c) && !(RESTS.includes(c) && (at === bar.beats.length - 1 || !at && bar === bars[0]))).map(cell => ({ bar, at, cell }))));
      if (spots.length) { const { bar, at, cell } = pick(spots); place(bar, at, cell); }
    }
    bars.forEach((bar, b) => starts(bar).forEach(at => {
      if (bar.cells[at] !== null) return;
      let options = set.cells.filter(c => fits(bar, at, c));
      // End on a sound, and never start with silence.
      const last = b === bars.length - 1 && at === bar.beats.length - 1, first = !b && !at;
      if (last || first) options = options.filter(c => !RESTS.includes(c[0]));
      if (last && count > 1) options = options.filter(c => c.length === 1).concat(options.length ? [] : ['q']);
      place(bar, at, pick(options.length ? options : [bar.beats[at] === 18 ? 'd' : 'q']));
    }));
    if (set.overBar) {
      const joins = bars.slice(1).map((_, i) => i);
      const always = pick(joins);
      for (const i of joins) if (i === always || random() < .4) bars[i].tieOver = true;
    }
    return finish(which, bars.map(bar => ({ meter: bar.meter, beats: bar.beats, tieOver: bar.tieOver, voices: [bar.cells.filter(Boolean).join('')] })));
  }
  function polyBars(set, count, pick) {
    const [many, few] = set.poly, swap = pick([false, true, false]);
    const pair = swap ? [few, many] : [many, few];
    // Four bars or more meet each hand alone first; every exercise ends with the hands together.
    const plan = count >= 4 ? [[pair[0], 'R'], ['R', pair[1]]] : [];
    while (plan.length < count) plan.push(count > 4 && plan.length >= count - 2 ? [pair[1], pair[0]] : pair);
    return plan.map(voices => ({ meter: '3/4', beats: M['3/4'][0], voices }));
  }

  // Bars someone else wrote ('qqh', 'eqe'). They may still be unfinished.
  const from = (meter, texts) => finish(0, texts.map(text => ({ meter, beats: M[meter][0], voices: [text] })), true);
  function finish(which, plan, open = false) {
    const bars = [], voices = plan[0].voices.map(() => []);
    let at = 0;
    plan.forEach((p, index) => {
      const ticks = p.beats.reduce((a, b) => a + b, 0), beats = [];
      p.beats.reduce((t, b) => (beats.push(t), t + b), 0);
      bars.push({ index, meter: p.meter, at, ticks, beats });
      p.voices.forEach((text, v) => {
        let time = 0;
        for (const key of text) {
          if (key === '~') { voices[v].at(-1).tie = true; continue; }
          const dur = key === 'R' ? ticks : TICKS[key], rest = RESTS.includes(key);
          const beat = beats.findLastIndex(b => b <= time);
          voices[v].push({ key, bar: index, at: at + time, dur, rest, voice: v,
            beam: 'estD'.includes(key) ? index + ':' + (key === 'D' && plan[0].voices.length > 1 ? 'all' : beat) : null,
            triplet: key === 't' && time % 12 === 0 });
          time += dur;
        }
        if (time !== ticks && !open) throw Error('Incomplete bar: ' + text + ' in ' + p.meter);
        if (p.tieOver) voices[v].at(-1).tie = true;
      });
      at += ticks;
    });
    for (const events of voices) events.forEach((e, i) => {
      e.held = Boolean(events[i - 1]?.tie);
      e.attack = !e.rest && !e.held;
    });
    // How long each attack rings, ties included.
    for (const events of voices) events.forEach((e, i) => {
      if (!e.attack) return;
      e.sound = e.dur;
      for (let j = i; events[j].tie; j++) e.sound += events[j + 1].dur;
    });
    return { set: which, bars, voices, total: at, unit: ['6/8','9/8','12/8'].includes(plan[0].meter) && !SETS[which].change ? 18 : 12 };
  }

  const attacks = piece => piece.voices.flatMap(v => v.filter(e => e.attack)).sort((a, b) => a.at - b.at || a.voice - b.voice);
  // Two pieces with the same signature sound the same when tapped.
  const signature = piece => piece.bars.map(b => b.meter).join() + '|' + attacks(piece).map(e => e.voice + ':' + e.at).join();
  const written = piece => piece.voices.map(v => v.map(e => e.key + (e.tie ? '~' : '')).join('')).join('/') + piece.bars.map(b => b.meter);

  // Something the student has not just seen.
  function fresh(which, options = {}, seen = []) {
    let piece;
    for (let i = 0; i < 30; i++) { piece = make(which, options); if (!seen.includes(written(piece))) break; }
    return piece;
  }
  // Wrong answers for dictation: same meters, different attacks, as close to the answer as the set allows.
  function lookalikes(piece, howMany = 2, random = Math.random) {
    const found = new Map();
    const own = new Set(attacks(piece).map(e => e.at));
    for (let i = 0; i < 400 && found.size < 40; i++) {
      const other = make(piece.set, { like: piece, random });
      if (signature(other) === signature(piece) || found.has(signature(other))) continue;
      const theirs = new Set(attacks(other).map(e => e.at));
      const apart = [...own].filter(t => !theirs.has(t)).length + [...theirs].filter(t => !own.has(t)).length;
      found.set(signature(other), { other, apart });
    }
    return [...found.values()].sort((a, b) => a.apart - b.apart).slice(0, howMany).map(f => f.other);
  }
  // One note to leave out. Its length is the only one that completes the bar.
  function gap(piece, random = Math.random) {
    // A bar of nothing but triplets has no note to ask about; callers get null and try another.
    const usable = piece.voices[0].filter(e => 'wHhdqes'.includes(e.key) && !e.tie && !e.held);
    const target = usable[Math.floor(random() * usable.length)];
    if (!target) return null;
    const near = ['s','e','q','d','h','H','w'].sort((a, b) => Math.abs(TICKS[a] - target.dur) - Math.abs(TICKS[b] - target.dur));
    return { target, options: near.slice(0, 4).sort((a, b) => TICKS[a] - TICKS[b]) };
  }

  /* ---------- Counting aloud ---------- */
  function counts(piece, index) {
    const bar = piece.bars[index], eighths = bar.meter.endsWith('/8'), step = eighths ? 6 : 12, slots = new Map();
    for (let t = 0; t < bar.ticks; t += step) slots.set(t, '(' + (t / step + 1) + ')');
    for (const e of attacks(piece)) {
      if (e.bar !== index) continue;
      const t = e.at - bar.at, part = t % step;
      slots.set(t, part ? ({ 6:'&', 3:'e', 9:'a', 4:'trip', 8:'let' })[part] || '·' : String(t / step + 1));
    }
    return [...slots].sort((a, b) => a[0] - b[0]).map(([t, text]) => ({ at: bar.at + t, text }));
  }
  const counting = (piece, index) => counts(piece, index).map(c => c.text).join(' ');

  /* ---------- Score ---------- */
  // Lines of bars that fit `width`. A bar's room grows with its shortest notes.
  function layout(piece, width) {
    const PAD = 14, rows = [], tall = piece.voices.length > 1 ? 198 : 132;
    let row = null;
    const signs = piece.bars.map((bar, i) => !i || piece.bars[i - 1].meter !== bar.meter ? (bar.meter.length > 3 ? 46 : 34) : 0);
    const needs = piece.bars.map((bar, i) => signs[i] + 24 + Math.max(...piece.voices.map(v => {
      const own = v.filter(e => e.bar === i);
      return Math.max(own.length * 25, bar.ticks * 21 / Math.min(...own.map(e => e.dur)));
    })));
    // Too narrow for one bar: draw at the bar's own width and let the picture shrink.
    width = Math.max(width, Math.max(...needs) + PAD);
    piece.bars.forEach((bar, i) => {
      const sign = signs[i], need = needs[i];
      if (!row || row.need + need > width - PAD || row.bars.length === 4) rows.push(row = { need: 0, bars: [] });
      row.need += need;
      row.bars.push({ bar, sign, need });
    });
    const boxes = [];
    rows.forEach((r, n) => {
      let x = PAD / 2;
      const scale = (width - PAD) / r.need;
      for (const b of r.bars) {
        const w = b.need * scale, lead = b.sign + 16;
        boxes[b.bar.index] = { row: n, x, end: x + w, first: x + lead, sign: b.sign, step: (w - lead - 8) / b.bar.ticks };
        x += w;
      }
    });
    const position = tick => {
      const bar = piece.bars.findLast(b => b.at <= tick) || piece.bars[0], box = boxes[bar.index];
      return { row: box.row, x: box.first + (Math.min(tick, piece.total) - bar.at) * box.step };
    };
    return { boxes, position, rowHeight: tall, height: rows.length * tall + 8, width };
  }
  // opts: width, blank (event shown as ?), counts, marks (Map event → 'good' | 'early' | 'late' | 'missed'), cursor
  function svg(piece, opts = {}) {
    const N = window.MusicNotation, plan = layout(piece, opts.width || 632), { boxes, position, width } = plan;
    const out = [], S = 15, lineY = (row, voice) => row * plan.rowHeight + 72 + voice * 66;
    const path = (d, w = 1.6, extra = '') => out.push('<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" ' + extra + '/>');
    const text = (x, y, t, size, fill = 'currentColor') =>
      out.push('<text x="' + x.toFixed(1) + '" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-weight="600" fill="' + fill + '">' + t.replace('&', '&amp;') + '</text>');
    const voices = piece.voices.length;
    piece.bars.forEach((bar, i) => {
      const box = boxes[i], final = i === piece.bars.length - 1;
      for (let v = 0; v < voices; v++) {
        const y = lineY(box.row, v);
        path('M' + box.x + ' ' + y + 'H' + box.end, 1.8);
        if (box.sign) {
          const [top, low] = bar.meter.split('/');
          for (const [digits, dy] of [[top, -16], [low, 16]]) [...digits].forEach((d, k) =>
            out.push(N.glyph('timeSig' + d, box.x + 7 + k * 13 - (digits.length - 1) * 4, y + dy, S)));
        }
      }
      const top = lineY(box.row, 0) - 24, low = lineY(box.row, voices - 1) + 24;
      if (!i || boxes[i - 1].row !== box.row) path('M' + box.x + ' ' + top + 'V' + low, 1.8);
      path('M' + (box.end - (final ? 6 : 0)) + ' ' + top + 'V' + low, 1.8);
      if (final) path('M' + (box.end - 1.5) + ' ' + top + 'V' + low, 4);
      if (voices === 1 && piece.bars.length > 1) text(box.x + 5, top - 22, String(i + 1), 12, '#65594b');
    });
    piece.voices.forEach((events, v) => events.forEach((e, i) => {
      const { row, x } = position(e.at), y = lineY(row, v), box = boxes[e.bar];
      const mark = opts.marks?.get(e), color = { good: '#15735a', early: '#b04a10', late: '#b04a10', missed: '#b3261e' }[mark];
      out.push('<g' + (color ? ' style="color:' + color + '"' : '') + '>');
      if (e === opts.blank) text(x, y - 8, '?', 34, '#a5411d');
      else if (e.key === 'R') out.push(N.glyph('restWhole', (box.first + box.end) / 2 - 10, y, S));
      else if (e.rest) out.push(N.glyph({ y:'restHalf', r:'restQuarter', x:'rest8' }[e.key], x - 7, y, S));
      else {
        const near = d => { const o = events[i + d]; return e.beam && o && o.beam === e.beam && o !== opts.blank ? o : null; };
        const before = near(-1), after = near(1), dotted = 'HdD'.includes(e.key);
        const value = before || after ? 1 : e.key === 't' ? .5 : e.dur / 12;
        out.push(N.note(x, y, S, dotted && (before || after) ? 1.5 : value, dotted, true, '', true));
        // Beams join stem tips: one line for eighths, a second (or a stub) for sixteenths.
        const tipX = stem(x), tipY = y - 52;
        if (after) path('M' + tipX + ' ' + (tipY + 2) + 'H' + stem(position(after.at).x), 5);
        if (e.key === 's' && (before || after)) {
          if (after?.key === 's') path('M' + tipX + ' ' + (tipY + 10) + 'H' + stem(position(after.at).x), 5);
          else if (before?.key !== 's') path('M' + tipX + ' ' + (tipY + 10) + 'h' + (before ? -9 : 9), 5);
        }
      }
      if (e.tie && events[i + 1]) {
        const to = position(events[i + 1].at);
        const arc = (a, b, yy) => path('M' + a + ' ' + (yy + 11) + 'Q' + (a + b) / 2 + ' ' + (yy + 26) + ' ' + b + ' ' + (yy + 11), 2.4);
        if (to.row === row) arc(x, to.x, y);
        else { arc(x, box.end - 2, y); arc(boxes[e.bar + 1].x + 4, to.x, lineY(to.row, v)); }
      }
      if (e.triplet) {
        const end = stem(position(e.at + 8).x), mid = (stem(x) + end) / 2;
        text(mid, y - 58, '3', 15);
      }
      if (mark) text(x, y + 52, { good: '✓', early: '←', late: '→', missed: '×' }[mark], mark === 'good' ? 13 : 19);
      out.push('</g>');
    }));
    if (opts.counts) piece.bars.forEach((_, i) => counts(piece, i).forEach(c => {
      const { row, x } = position(c.at);
      text(x, lineY(row, voices - 1) + 36, c.text, 13, '#4b5563');
    }));
    if (opts.cursor) out.push('<line id="rhCursor" y1="0" y2="' + (plan.rowHeight - 24) + '" stroke="#cd5620" stroke-width="4" visibility="hidden"/>');
    return '<svg viewBox="0 0 ' + width + ' ' + plan.height + '" role="img" aria-label="' + describe(piece, opts.blank) + '">' + out.join('') + '</svg>';
  }
  const stem = x => x + 7.7;
  function describe(piece, blank) {
    return piece.bars.map((bar, i) => {
      const meter = i && piece.bars[i - 1].meter === bar.meter ? '' : bar.meter + ' ';
      return (piece.bars.length > 1 ? 'Bar ' + (i + 1) + ': ' : '') + meter + piece.voices.map((events, v) =>
        (piece.voices.length > 1 ? (v ? 'left hand ' : 'right hand ') : '') +
        events.filter(e => e.bar === i).map(e => e === blank ? 'missing note' : NAMES[e.key] + (e.tie ? ' tied' : '')).join(', ')).join('; ');
    }).join('. ');
  }
  // One bar of a piece as its own exercise, for practising the bar that went wrong.
  // A note tied in from the bar before becomes a new attack, since nothing comes before it now.
  function only(piece, index) {
    const bar = piece.bars[index];
    const voices = piece.voices.map(events => events.filter(e => e.bar === index).map((e, i, all) => {
      const copy = { ...e, bar: 0, at: e.at - bar.at, held: i ? e.held : false, tie: i < all.length - 1 && e.tie };
      copy.beam = e.beam && '0' + e.beam.slice(e.beam.indexOf(':'));
      copy.attack = !copy.rest && !copy.held;
      copy.sound = undefined;
      return copy;
    }));
    for (const events of voices) events.forEach((e, i) => {
      if (!e.attack) return;
      e.sound = e.dur;
      for (let j = i; events[j].tie; j++) e.sound += events[j + 1].dur;
    });
    return { ...piece, bars: [{ ...bar, index: 0, at: 0 }], voices, total: bar.ticks };
  }

  return { SETS, TICKS, NAMES, make, from, fresh, attacks, signature, written, lookalikes, gap, counts, counting, layout, svg, only };
})();
