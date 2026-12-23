/* sight-gen.js — composes and draws the music in the sight-reading room (sight-reading.js plays and marks it).
 * Nothing here touches the page. Needs MusicNotation and NotationGen. Tests: tests/sight-gen.test.mjs
 *
 * Time is in quarter notes. Pitches are { d, a } as in notation-gen.js; a `step` counts from the tonic (0, 7 = the octave).
 * A phrase is a chord plan, a rhythm that comes back, chord notes on the beat and neighbours between them.
 * LEVELS follow the room's eight older levels, so LEVELS[0] is saved as sight:8. Add new levels at the end. */
window.SightGen = (() => {
  'use strict';
  const FIRST = 8, LETTERS = 'CDEFGAB', mod = (n, m = 7) => ((n % m) + m) % m;
  const N = () => window.MusicNotation, NG = () => window.NotationGen;
  const LEN = { q:1, h:2, w:4, e:.5, d:1.5, H:3, r:1, x:.5, y:2 }, RESTS = 'rxyR';
  // Tonic names and key signatures by pitch class. G♯/A♭ minor is left out: it needs double sharps.
  const MAJOR = [['C',0],['D♭',-5],['D',2],['E♭',-3],['E',4],['F',-1],['F♯',6],['G',1],['A♭',-4],['A',3],['B♭',-2],['B',5]];
  const MINOR = [['C',-3],['C♯',4],['D',-1],['E♭',-6],['E',1],['F',-4],['F♯',3],['G',-2],null,['A',0],['B♭',-5],['B',2]];
  const LEVELS = [
    { title:'Question and answer', bars:4, minor:false, sigs:2, meters:['2/4','3/4','4/4'], cells:['q','q','ee'], tip:'The second half begins like the first. Find what comes back before you play.' },
    { title:'Minor phrases', bars:4, minor:true, sigs:2, meters:['3/4','4/4'], cells:['q','q','ee'], tip:'Find home first. The raised 7th leans up to it.' },
    { title:'Expressive phrases', bars:8, sigs:3, meters:['2/4','3/4','4/4'], cells:['q','ee','de','q'], artic:true, tip:'Scan the dynamics, slurs and dots before the notes. They count as much as the pitches.' },
    { title:'6/8 and 9/8', bars:4, sigs:3, meters:['6/8','9/8'], cells:['d','eee','qe'], tip:'Feel two or three big beats in a bar, each split into three.' },
    { title:'Odd and changing meters', bars:4, sigs:3, mixed:[['4/4','3/4','4/4','3/4'],['3/4','2/4','3/4','2/4'],['5/4','5/4','5/4','5/4'],['7/8','7/8','7/8','7/8']], cells:['q','ee','d','eee','qe'], artic:true,
      tip:'Check every time signature first. The eighth note never changes speed.' },
    { title:'Two hands · steady bass', bars:4, sigs:2, meters:['3/4','4/4'], cells:['q','q','ee'], hands:'steady', tip:'Set the left hand down first and hold it while the right hand moves.' },
    { title:'Two hands · taking turns', bars:4, sigs:3, meters:['3/4','4/4','6/8'], cells:['q','ee','d','eee','qe'], hands:'turns', artic:true, tip:'When one hand holds, the other has the tune. Look for the hand-over.' },
    { title:'Two hands · follow the leader', bars:5, sigs:3, meters:['3/4','4/4'], cells:['q','q','ee'], hands:'canon', tip:'The left hand plays the right hand’s tune one bar later. Read each bar twice as far ahead.' }
  ];
  const GROUPS = { '2/4':[[1,1]], '3/4':[[1,1,1]], '4/4':[[1,1,1,1]], '5/4':[[1,1,1,1,1]], '6/8':[[1.5,1.5]], '9/8':[[1.5,1.5,1.5]], '7/8':[[1,1,1.5],[1.5,1,1]] };
  // The long note that ends a phrase, filled out with rests where no single note fits the bar.
  const LONG = { '2/4':'h', '3/4':'H', '4/4':'w', '5/4':'Hy', '6/8':'H', '9/8':'Hrx', '7/8':'hrx' };
  const CHORD = { I:[0,2,4], ii:[1,3,5], IV:[3,5,0], V:[4,6,1], vi:[5,0,2] };
  const PLANS = { 4: [['I','IV','V','I'],['I','ii','V','I'],['I','vi','V','I'],['I','V','V','I']],
    8: [['I','IV','I','V','I','IV','V','I'],['I','vi','IV','V','I','ii','V','I'],['I','V','I','V','I','vi','V','I']] };

  /* ---------- Composing ---------- */
  function make(which, { tonic = null, scale = 'mix', clef = 'treble', random = Math.random } = {}) {
    const L = LEVELS[which], pick = list => list[Math.floor(random() * list.length)];
    const minor = L.minor ?? (scale === 'mix' ? random() < .5 : scale === 'minor'), table = minor ? MINOR : MAJOR;
    if (tonic === null) tonic = pick(table.map((k, i) => i).filter(i => table[i] && Math.abs(table[i][1]) <= L.sigs));
    if (!table[tonic]) tonic = 7;
    const [home, key] = table[tonic], letter = LETTERS.indexOf(home[0]);
    const meters = L.mixed ? pick(L.mixed) : Array(L.bars).fill(pick(L.meters)), groups = {};
    const bars = []; let total = 0;
    for (const meter of meters) {
      const beats = groups[meter] ||= pick(GROUPS[meter]), len = beats.reduce((a, b) => a + b, 0);
      bars.push({ at: total, len, meter, beats }); total += len;
    }
    const last = bars.length - 1, half = L.bars === 8 ? 3 : -1;
    // A canon needs harmony that repeats every bar, so the tune fits over itself. Minor swaps ii for iv.
    const plan = L.hands === 'canon' ? null : pick(PLANS[bars.length]).map(c => minor && c === 'ii' ? 'IV' : c);
    const chordAt = (bar, beat) => plan ? plan[bar] : bar === last ? 'I' : beat > (bars[bar].beats.length - 1) / 2 ? 'V' : 'I';
    const alter = (step, chord) => minor && chord === 'V' && mod(step) === 6 ? 1 : 0;

    function rhythm(bar, seed) {
      const { beats, meter } = bars[bar];
      let text = '', i = 0;
      while (i < beats.length) {
        const fits = L.cells.filter(c => { const len = [...c].reduce((n, k) => n + LEN[k], 0); return len === beats[i] || (len === 2 && beats[i] === 1 && beats[i + 1] === 1 && i % 2 === 0); });
        const cell = pick(fits);
        text += cell;
        i += [...cell].reduce((n, k) => n + LEN[k], 0) === 2 && beats[i] === 1 ? 2 : 1;
      }
      // An opening bar of one plain value gives the ear nothing to recognise when it comes back.
      return seed && new Set(text).size < 2 && meter !== '2/4' ? rhythm(bar, seed) : text;
    }
    function hand(clef, texts, copies = {}) {
      const bottom = N().clefs[clef].bottom, low = bottom - 2, high = bottom + 9;
      let t = letter; while (t < low) t += 7;
      const lo = low - t, hi = high - t, notes = [], rests = [];
      const inBar = bar => notes.filter(n => n.bar === bar);
      let prev = null;
      texts.forEach((text, bar) => {
        const from = copies[bar];
        let at = 0;
        if (from !== undefined) {
          for (const n of inBar(from)) { prev = { ...n, bar, at: n.at - bars[from].at + bars[bar].at }; notes.push(prev); }
          return;
        }
        [...text].forEach((code, i) => {
          const len = LEN[code] ?? bars[bar].len, spot = { bar, clef, code, len, at: bars[bar].at + at };
          if (RESTS.includes(code)) { rests.push(spot); at += len; return; }
          let beat = 0, start = 0;
          bars[bar].beats.reduce((t, b, k) => { if (t <= at) { beat = k; start = t; } return t + b; }, 0);
          const chord = chordAt(bar, beat), strong = at === start, ending = bar === last && i === 0;
          const step = bar === half ? pause() : choose(chord, strong, ending);
          prev = { ...spot, step, a: alter(step, chord), chord, strong };
          notes.push(prev);
          at += len;
        });
      });
      // The question stops on Sol or Re, close to where the answer will start again.
      function pause() {
        const spots = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(s => [4,1].includes(mod(s)));
        const cost = s => Math.abs(s - prev.step) + Math.abs(s - notes[0].step);
        return spots.reduce((a, b) => cost(b) < cost(a) ? b : a);
      }
      function choose(chord, strong, ending) {
        const tones = CHORD[chord], all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
        const near = (list, to) => list.reduce((a, b) => Math.abs(b - to) < Math.abs(a - to) ? b : a);
        if (ending) return near(all.filter(s => !mod(s)), prev ? prev.step : 0);
        if (!prev) return near(all.filter(s => tones.includes(mod(s)) && s <= hi - 3 && s >= lo + 1), pick([0,2,4]));
        const ok = s => {
          const a = alter(s, chord), gap = Math.abs(s - prev.step);
          if (mod(s) === 6 && chord === 'V' && s + 1 > hi) return false;            // nowhere to resolve
          if (minor && chord === 'V' && mod(s) === 5) return false;                 // beside the raised 7th
          if (minor && gap === 1 && ((a && mod(prev.step) === 5) || (prev.a && mod(s) === 5))) return false;
          return !(gap === 0 && a !== prev.a);                                      // no G to G♯
        };
        // The leading tone goes home when the harmony does.
        if (mod(prev.step) === 6 && prev.chord === 'V' && chord !== 'V' && prev.step + 1 <= hi) return prev.step + 1;
        const twice = notes.at(-2)?.step === prev.step, weights = strong ? [1,4,4,2,1] : [1,5];
        const options = all.filter(s => ok(s) && (!strong || tones.includes(mod(s)))).flatMap(s => {
          const gap = Math.abs(s - prev.step);
          return Array(gap === 0 && twice ? 0 : weights[gap] || 0).fill(s);
        });
        return options.length ? pick(options) : near(all.filter(s => tones.includes(mod(s)) && ok(s)), prev.step);
      }
      return { t, lo, hi, notes, rests, clef };
    }
    const long = bar => LONG[bars[bar].meter];
    function tuneTexts() {
      const texts = bars.map((_, b) => b === last || b === half ? long(b) : rhythm(b, !b));
      // The answer borrows the question's opening rhythm.
      const back = half > 0 ? 4 : 2;
      if (L.hands !== 'canon' && bars[back].meter === bars[0].meter && bars[back].beats === bars[0].beats) texts[back] = texts[0];
      return texts;
    }
    let parts;
    if (!L.hands) parts = [hand(clef, tuneTexts(), half > 0 ? { 4: 0 } : {})];
    else if (L.hands === 'steady') parts = [hand('treble', tuneTexts()), bass()];
    else if (L.hands === 'turns') {
      const texts = tuneTexts();
      parts = [hand('treble', texts.map((t, b) => b === last || b % 2 ? long(b) : t)), hand('bass', texts.map((t, b) => b === last || b % 2 === 0 ? long(b) : t))];
    } else {
      // Some tunes are too wide to fit the bass staff at any octave: write another.
      let lead, answer;
      do { lead = hand('treble', tuneTexts()); answer = follow(lead); } while (!answer);
      parts = [lead, answer];
    }
    function bass() {
      const part = hand('bass', []);
      let prev = null;
      bars.forEach((bar, b) => {
        const root = CHORD[plan[b]][0], spots = [];
        for (let s = part.lo; s <= part.hi; s++) if (mod(s) === root) spots.push(s);
        const near = spots.reduce((x, y) => Math.abs(y - (prev ?? 0)) < Math.abs(x - (prev ?? 0)) ? y : x);
        const both = bar.meter === '4/4' && b < last && random() < .5, up = near + 4 <= part.hi ? near + 4 : near - 3;
        const add = (step, code, at) => part.notes.push({ bar: b, clef: 'bass', code, len: LEN[code], at: bar.at + at, step, a: 0, chord: plan[b], strong: true });
        if (both) { add(near, 'h', 0); add(up, 'h', 2); } else add(near, long(b), 0);
        prev = near;
      });
      return part;
    }
    // The tune again, one bar later and one or two octaves down.
    function follow(lead) {
      const part = hand('bass', []);
      part.rests.push({ bar: 0, clef: 'bass', code: 'R', len: bars[0].len, at: 0 });
      let shift = 0;
      const steps = lead.notes.filter(n => n.bar < last - 1).map(n => n.step);
      while (Math.min(...steps) + shift < part.lo) shift += 7;
      while (Math.max(...steps) + shift > part.hi) shift -= 7;
      if (Math.min(...steps) + shift < part.lo) return null;
      for (const n of lead.notes) if (n.bar < last - 1) part.notes.push({ ...n, clef: 'bass', bar: n.bar + 1, at: n.at + bars[0].len, step: n.step + shift });
      const end = [-7, 0, 7].filter(s => s >= part.lo && s <= part.hi).reduce((x, y) => Math.abs(y - part.notes.at(-1).step) < Math.abs(x - part.notes.at(-1).step) ? y : x);
      part.notes.push({ bar: last, clef: 'bass', code: long(last), len: LEN[long(last)[0]], at: bars[last].at, step: end, a: 0, chord: 'I', strong: true });
      return part;
    }

    const slurs = [];
    if (L.artic) for (const part of parts) bars.forEach((bar, b) => {
      const own = part.notes.filter(n => n.bar === b);
      if (own.length < 3) return;
      const model = half > 0 && b === 4 ? bars[0].touch : pick(['slur','staccato','accent','slur']);
      bar.touch = model;
      if (model === 'slur') slurs.push([own[0], own.at(-1)]);
      if (model === 'staccato') own.forEach(n => { if (n.len <= 1) n.artic = 'staccato'; });
      if (model === 'accent') own[0].artic = 'accent';
    });
    // Two levels, and the way from one to the other.
    const [soft, loud] = pick([['p','f'],['p','mf'],['mp','f']]), grows = random() < .6, turn = half > 0 ? 4 : 2;
    const dynamics = [{ at: 0, id: grows ? soft : loud }, { at: bars[turn].at, id: grows ? loud : soft }], hairpins = [];
    if (L.artic || L.hands) hairpins.push({ from: bars[turn - 1].at, to: bars[turn].at, up: grows });
    if (half > 0) { hairpins.push({ from: bars[6].at, to: bars[7].at, up: !grows }); dynamics.push({ at: bars[7].at, id: grows ? soft : loud }); }

    return finish({ level: FIRST + which, tonic, home, minor, key, grand: Boolean(L.hands), clef: L.hands ? 'treble' : clef, bars, dynamics, hairpins, slurs,
      harmony: plan, parts: parts.map(p => ({ clef: p.clef, t: p.t })),
      notes: parts.flatMap(p => p.notes.map(n => Object.assign(n, { d: p.t + n.step }))), rests: parts.flatMap(p => p.rests) });
  }

  // Fills in what follows from the notes: names, printed accidentals, beams and pulses. Older levels come through here too.
  function finish(piece) {
    const { notes, bars, key } = piece;
    piece.total = bars.at(-1).at + bars.at(-1).len;
    piece.rests ||= []; piece.dynamics ||= []; piece.hairpins ||= []; piece.slurs ||= [];
    piece.compound = /^(6|9|12)\/8$/.test(bars[0].meter);
    piece.pulses = bars.flatMap((bar, b) => { let at = bar.at; return bar.beats.map((len, i) => { const p = { at, len, bar: b, beat: i }; at += len; return p; }); });
    for (const clef of ['treble','bass']) {
      const line = notes.filter(n => n.clef === clef).sort((a, b) => a.at - b.at);
      let live = new Map(), bar = -1, group = 0, before = null;
      for (const n of line) {
        n.bar ??= bars.findLastIndex(b => b.at <= n.at);
        // `a` arrives as a change from the key signature.
        if (!n.pitch) {
          const own = NG().keyOf(n.d, key), a = own + n.a, name = LETTERS[mod(n.d)] + ({ 1:'♯', '-1':'♭', 0:'' })[a] + Math.floor(n.d / 7);
          n.pitch = N().parsePitch(name); n.name = name;
        }
        if (n.bar !== bar) { bar = n.bar; live = new Map(); }
        const { diatonic: d, a } = n.pitch;
        if ((live.get(d) ?? NG().keyOf(d, key)) !== a) { n.sign = a; live.set(d, a); }
        const pulse = piece.pulses.findLast(p => p.at <= n.at);
        n.beam = n.code === 'e' ? (before?.code === 'e' && before.at + before.len === n.at && before.pulse === pulse ? before.beam : ++group) : null;
        n.pulse = pulse;
        before = n;
      }
      for (const n of line) if (n.beam && line.filter(m => m.beam === n.beam).length < 2) n.beam = null;
    }
    // A staccato note sounds for about half its written length.
    for (const n of notes) n.hold = n.artic === 'staccato' ? n.len / 2 : n.len;
    return piece;
  }
  const LOUD = { p:.35, mp:.5, mf:.65, f:.95 };
  // How loud the page asks for, 0 to 1.
  function loudness(piece, at) {
    const now = piece.dynamics.findLast(d => d.at <= at);
    if (!now) return .65;
    const pin = piece.hairpins.find(h => h.from <= at && at < h.to), next = pin && piece.dynamics.find(d => d.at >= pin.to);
    return next ? LOUD[now.id] + (LOUD[next.id] - LOUD[now.id]) * (at - pin.from) / (pin.to - pin.from) : LOUD[now.id];
  }
  // Seconds in one quarter note. In 6/8 and 9/8 the tempo counts dotted quarters.
  const quarter = (piece, bpm) => 60 / bpm / (piece.compound ? 1.5 : 1);
  // At least three clicks, in whole bars, so a 2/4 or 6/8 count-in isn't over before it starts.
  function countIn(piece) {
    const beats = piece.bars[0].beats, times = Math.ceil(3 / beats.length), out = [];
    let at = -times * piece.bars[0].len;
    for (let i = 0; i < times; i++) beats.forEach((len, k) => { out.push({ at, accent: !k }); at += len; });
    return out;
  }
  const where = (piece, at) => { const p = piece.pulses.findLast(p => p.at <= at + 1e-6) || piece.pulses[0]; return { bar: p.bar + 1, beat: p.beat + 1 }; };
  const keyName = piece => piece.home + (piece.minor ? ' minor' : ' major');

  /* ---------- Drawing ---------- */
  const S = 12, H = 6;
  // opts: names, colors, hand ('both' | 'treble' | 'bass')
  function svg(piece, { names = false, colors = false, hand = 'both' } = {}) {
    const M = N(), C = M.clefs, out = [], { bars, key, grand } = piece, n = bars.length;
    const spacing = n === 1 ? 92 : n === 2 ? 64 : piece.level >= FIRST ? 62 : 52, start = 95 + Math.abs(key) * 13;
    const path = (d, w = 1.5, extra = '') => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" ' + extra + '/>';
    // Room at each barline for a flag before it and an accidental after it, and more for a new time signature.
    const fresh = piece.level >= FIRST, pad = fresh ? 14 : 0;
    let push = 0;
    const shift = bars.map((b, i) => { if (i && b.meter !== bars[i - 1].meter) push += 26; if (i) push += pad; return push; });
    const barX = i => i === n ? start + piece.total * spacing + push + pad : start + bars[i].at * spacing + (shift[i - 1] ?? 0) + (i ? pad : 0);
    const x = at => { const i = Math.max(0, bars.findLastIndex(b => b.at <= at + 1e-6)); return start + at * spacing + shift[i] + (fresh ? 26 : .24 * spacing); };
    const end = barX(n), height = grand ? 302 : piece.dynamics.length ? 190 : 172, floor = grand ? 232 : 106, base = clef => grand && clef === 'bass' ? 232 : 106;
    for (let i = 0; i <= n; i++) {
      const at = i ? barX(i) : 7;
      out.push(path('M' + at + ' 58V' + floor, 1.7));
      if (i < n) out.push('<text x="' + barX(i) + '" y="18" font-size="14" fill="#65594b">' + (i + 1) + '</text>');
    }
    for (const clef of grand ? ['treble','bass'] : [piece.clef]) {
      const c = C[clef], low = base(clef), y = step => low - step * H, list = piece.notes.filter(m => m.clef === clef);
      const step = m => m.pitch.diatonic - c.bottom, headY = m => y(step(m));
      out.push('<g opacity="' + (hand === 'both' || hand === clef ? 1 : .36) + '">');
      for (let i = 0; i < 5; i++) out.push('<path stroke="#887e71" d="M7 ' + y(i * 2) + 'H' + end + '"/>');
      out.push(M.clef(clef, 14, low, H));
      for (let i = 0; i < Math.abs(key); i++) out.push(M.accidental(Math.sign(key), 52 + i * 13, y((key > 0 ? c.sharp : c.flat)[i]), S));
      bars.forEach((b, i) => {
        if (i && b.meter === bars[i - 1].meter) return;
        const at = i ? barX(i) + 7 : start - 26, [top, bottom] = b.meter.split('/');
        out.push(M.glyph('timeSig' + top, at, y(6), S) + M.glyph('timeSig' + bottom, at, y(2), S));
      });
      const beams = new Map();
      for (const m of list) if (m.beam) beams.set(m.beam, [...(beams.get(m.beam) || []), m]);
      const up = new Map(), tip = new Map();
      for (const group of beams.values()) {
        const rises = group.reduce((t, m) => t + step(m), 0) / group.length < 4;
        const edge = rises ? Math.min(...group.map(headY)) - 40 : Math.max(...group.map(headY)) + 40;
        for (const m of group) { up.set(m, rises); tip.set(m, edge); }
      }
      const stemX = m => x(m.at) + (up.get(m) ? 5.6 : -5.6), rising = m => up.get(m) ?? step(m) < 4;
      for (const m of list) {
        const at = x(m.at), head = headY(m), line = step(m) % 2 === 0;
        const color = m.done ? '#15735a' : colors ? M.solfegeColors[mod(m.pitch.diatonic)] : '#27211b';
        out.push('<g style="color:' + color + '">');
        for (const l of M.ledgerSteps(step(m))) out.push(path('M' + (at - 12) + ' ' + y(l) + 'h24', 1));
        if (m.sign !== undefined) out.push(M.accidental(m.sign, at - 21, head, S));
        if (m.beam) out.push(M.glyph('quarter', at - 7.1, head, S), path('M' + stemX(m) + ' ' + head + 'V' + tip.get(m), 1.45));
        else out.push(M.note(at, head, S, m.len, m.code === 'd' || m.code === 'H', rising(m), '', line));
        const side = rising(m) ? 1 : -1;
        if (m.artic === 'staccato') out.push('<circle cx="' + at + '" cy="' + (head + side * (line ? 9 : 12)) + '" r="2.2" fill="currentColor"/>');
        if (m.artic === 'accent') out.push(path('M' + (at - 7) + ' ' + (Math.min(y(8), head) - (rising(m) && head - 42 < y(8) ? 50 : 14)) + 'l14 4.5l-14 4.5', 1.7));
        out.push('</g>');
        if (names) out.push('<text x="' + at + '" y="' + (grand && clef === 'treble' ? 34 : low + (grand || !piece.dynamics.length ? 54 : 74)) + '" text-anchor="middle" font-size="12" fill="#175447">' + m.name + '</text>');
      }
      for (const group of beams.values()) out.push(path('M' + (stemX(group[0]) - .7) + ' ' + tip.get(group[0]) + 'H' + (stemX(group.at(-1)) + .7), 5, 'style="color:#27211b"'));
      for (const r of piece.rests.filter(r => r.clef === clef)) {
        if (r.code === 'R') out.push(M.glyph('restWhole', (barX(r.bar) + barX(r.bar + 1)) / 2 - 7, y(6), S));
        else out.push(M.glyph({ r:'restQuarter', x:'rest8', y:'restHalf' }[r.code], x(r.at) - 6, y(4), S));
      }
      for (const [a, b] of piece.slurs) {
        if (a.clef !== clef) continue;
        const top = m => rising(m) ? (tip.get(m) ?? headY(m) - 42) : headY(m) - 8, inside = list.filter(m => m.at >= a.at && m.at <= b.at);
        const ya = top(a) - 5, yb = top(b) - 5, peak = Math.min(...inside.map(top)) - 16, xa = x(a.at), xb = x(b.at);
        out.push(path('M' + xa + ' ' + ya + 'C' + (xa + (xb - xa) * .25) + ' ' + peak + ' ' + (xa + (xb - xa) * .75) + ' ' + peak + ' ' + xb + ' ' + yb, 1.8));
      }
      out.push('</g>');
    }
    const mid = grand ? 148 : 146;
    for (const d of piece.dynamics) out.push(NG().dynamic(d.id, x(d.at), mid, 14));
    for (const h of piece.hairpins) {
      const a = x(h.from) + 18, b = x(h.to) - 30, [open, shut] = h.up ? [b, a] : [a, b];
      out.push(path('M' + open + ' ' + (mid - 10) + 'L' + shut + ' ' + (mid - 4) + 'L' + open + ' ' + (mid + 2), 1.5));
    }
    const meters = [...new Set(bars.map(b => b.meter))].join(' and ');
    return { html: out.join(''), width: end + 12, height, x, label: n + (n === 1 ? ' measure' : ' measures') + ' in ' + meters + ', ' + keyName(piece) + ', ' + (grand ? 'grand staff' : piece.clef) };
  }
  return { FIRST, LEVELS, MAJOR, MINOR, make, finish, loudness, quarter, countIn, where, keyName, svg };
})();
