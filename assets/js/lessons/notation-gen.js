/* notation-gen.js — writes, checks and draws the exercises in the trainer's notation room (notation-practice.js).
 * Nothing here touches the page: make() returns data, svg() returns markup. Tests: tests/notation-gen.test.mjs
 *
 * Pitches are { d, a }: d = octave * 7 + letter (C = 0), a = alteration (-1 flat, 0 natural, 1 sharp).
 * Set numbers are saved in students' records and used by trainer-curriculum.mjs. Add new sets at the end.
 *   read: a line of eight notes, named one after another
 *   mark: one question about a sign or an accidental */
window.NotationGen = (() => {
  'use strict';
  const LETTERS = 'CDEFGAB', NATURAL = [0,2,4,5,7,9,11], SIGN = { '-1':'♭', 0:'', 1:'♯' };
  const letter = d => LETTERS[((d % 7) + 7) % 7];
  const midi = n => 12 * (Math.floor(n.d / 7) + 1) + NATURAL[((n.d % 7) + 7) % 7] + (n.a || 0);
  const clefs = () => window.MusicNotation.clefs;
  const NUMBER = ['','','2nd','3rd','4th','5th','6th','7th','octave'];
  // The five notes to know on sight. Every other note is a step or a skip from one of them.
  const LANDMARKS = [{ d:21, clef:'bass', name:'Low C' }, { d:24, clef:'bass', name:'Bass F' }, { d:28, clef:'treble', name:'Middle C' },
    { d:32, clef:'treble', name:'Treble G' }, { d:35, clef:'treble', name:'High C' }];

  const SETS = [
    { title:'Landmark notes', group:'Reading lines', kind:'read', style:'landmarks', grand:true,
      tip:'Know five notes on sight: Low C, Bass F, Middle C, Treble G and High C. The bass clef’s dots hug F. The treble clef curls around G.' },
    { title:'Near a landmark', group:'Reading lines', kind:'read', style:'near', grand:true, tip:'Find the closest landmark, then count one or two letters up or down.' },
    { title:'By interval · treble', group:'Reading lines', kind:'read', style:'walk', clefs:['treble'],
      tip:'Read the distance from the last note. Line to next line is a skip (3rd); line to next space is a step (2nd).' },
    { title:'By interval · bass', group:'Reading lines', kind:'read', style:'walk', clefs:['bass'],
      tip:'Read the distance from the last note. The letters change with the clef; the distances never do.' },
    { title:'Grand staff', group:'Reading lines', kind:'read', style:'grand', grand:true, tip:'Look ahead for the next staff change. Middle C sits between the staves.' },
    { title:'Alto clef', group:'More clefs', kind:'read', style:'walk', clefs:['alto'], tip:'The clef’s center points to Middle C, on the middle line. Violas read it.' },
    { title:'Tenor clef', group:'More clefs', kind:'read', style:'walk', clefs:['tenor'],
      tip:'The clef’s center points to Middle C, now on the fourth line. Cellos, bassoons and trombones use it for high notes.' },
    { title:'Clef changes', group:'More clefs', kind:'read', style:'change', clefs:['treble','bass','alto','tenor'],
      tip:'A new clef renames every line and space after it. Find its landmark before you go on.' },
    { title:'Accidentals in the bar', group:'Signs', kind:'mark', style:'accidental', tip:'An accidental lasts until the barline, on that line or space only.' },
    { title:'Accidentals and key signatures', group:'Signs', kind:'mark', style:'accidental', keys:true,
      tip:'The key signature covers every octave. An accidental overrules it until the barline.' },
    { title:'Dynamics', group:'Signs', kind:'mark', style:'dynamics', tip:'p is piano, soft. f is forte, loud. m is mezzo, “medium”.' },
    { title:'Articulation', group:'Signs', kind:'mark', style:'articulation', tip:'Articulation tells you how each note starts, how long it lasts and how it joins the next.' }
  ];

  const LENGTH = 8;
  function make(which, { random = Math.random } = {}) {
    const set = SETS[which], kit = { random, pick: list => list[Math.floor(random() * list.length)],
      int: (a, b) => a + Math.floor(random() * (b - a + 1)),
      shuffle: list => { list = [...list]; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; } };
    const made = set.kind === 'read' ? { notes: line(set, kit) } : set.style === 'accidental' ? accidental(set, kit) : sign(set.style, kit);
    return { set: which, kind: set.kind, grand: Boolean(set.grand), ...made };
  }

  /* ---------- Lines to read ---------- */
  function line(set, { pick, int, random }) {
    const notes = [];
    const at = (d, clef) => notes.push({ d, a: 0, clef });
    if (set.style === 'landmarks' || set.style === 'near') {
      while (notes.length < LENGTH) {
        const mark = pick(LANDMARKS), d = mark.d + (set.style === 'near' ? pick([-2,-1,1,2]) : 0);
        if (notes.at(-1)?.d !== d) at(d, mark.clef);
      }
      return notes;
    }
    // A melody of steps, skips and small leaps that turns round before it leaves the staff.
    const range = clef => [clefs()[clef].bottom - 1, clefs()[clef].bottom + 9];
    function walk(clef, count, from) {
      const [low, high] = range(clef);
      let d = from ?? int(low + 3, high - 3);
      for (let i = 0; i < count; i++) {
        if (i || from !== undefined) {
          let next;
          do next = d + pick([1,1,1,2,2,2,3,4]) * (random() < .5 ? -1 : 1); while (next < low || next > high);
          d = next;
        }
        at(d, clef);
      }
    }
    if (set.style === 'walk') walk(set.clefs[0], LENGTH);
    else if (set.style === 'grand') {
      let clef = pick(['treble','bass']);
      while (notes.length < LENGTH) {
        walk(clef, Math.min(pick([2,3,3,4]), LENGTH - notes.length));
        clef = clef === 'treble' ? 'bass' : 'treble';
      }
    } else {
      const first = pick(set.clefs), second = pick(set.clefs.filter(c => c !== first));
      walk(first, 4); walk(second, 4);
    }
    return notes;
  }
  // How to get to a note from what the reader already knows.
  function clue(piece, i) {
    const n = piece.notes[i], before = piece.notes[i - 1];
    if (SETS[piece.set].style === 'landmarks') {
      return { 'Low C': 'Second space of the bass staff: an octave below Middle C.', 'Bass F': 'The bass clef’s two dots sit either side of this line.',
        'Middle C': 'On its own short line, between the two staves.', 'Treble G': 'The treble clef curls around this line.',
        'High C': 'Third space of the treble staff: an octave above Middle C.' }[answer(piece, i)];
    }
    if (before && before.clef === n.clef && SETS[piece.set].style !== 'near') {
      const gap = n.d - before.d, size = Math.abs(gap);
      return gap ? 'It is ' + (gap > 0 ? 'up' : 'down') + ' a ' + NUMBER[size + 1] + ' from ' + letter(before.d) + '.' : 'It is the same as the last note.';
    }
    const known = n.clef === 'alto' || n.clef === 'tenor' ? [{ d: 28, name: 'Middle C' }] : LANDMARKS.filter(m => m.clef === n.clef || m.d === 28);
    const near = known.reduce((a, b) => Math.abs(b.d - n.d) < Math.abs(a.d - n.d) ? b : a), gap = n.d - near.d;
    return gap ? 'It is ' + (gap > 0 ? 'up' : 'down') + ' a ' + (NUMBER[Math.abs(gap) + 1]) + ' from ' + near.name + '.' : 'It is ' + near.name + '.';
  }
  const answer = (piece, i) => SETS[piece.set].style === 'landmarks' ? LANDMARKS.find(m => m.d === piece.notes[i].d).name : letter(piece.notes[i].d);
  const answers = which => SETS[which].style === 'landmarks' ? LANDMARKS.map(m => m.name) : [...LETTERS];

  /* ---------- Accidentals in context ---------- */
  // Order in which signatures add letters, as letter numbers.
  const SHARPS = [3,0,4,1,5,2,6], FLATS = [6,2,5,1,4,0,3];
  const keyOf = (d, key) => { const l = ((d % 7) + 7) % 7; return key > 0 && SHARPS.slice(0, key).includes(l) ? 1 : key < 0 && FLATS.slice(0, -key).includes(l) ? -1 : 0; };
  // What each written note sounds as. `sign` is the printed accidental, or undefined.
  function sounding(notes, key) {
    let bar = null, live = new Map();
    return notes.map(n => {
      if (n.bar !== bar) { bar = n.bar; live = new Map(); }
      if (n.sign !== undefined) live.set(n.d, n.sign);
      return live.has(n.d) ? live.get(n.d) : keyOf(n.d, key);
    });
  }
  function accidental(set, { pick, int, shuffle }) {
    const clef = pick(['treble','bass']), low = clefs()[clef].bottom - 1, key = set.keys ? pick([-4,-3,-2,-1,1,2,3,4]) : 0;
    const rule = pick(set.keys ? ['key','cancel','return','carry'] : ['carry','carry','barline','octave']);
    const signed = key > 0 ? SHARPS.slice(0, key) : FLATS.slice(0, -key);
    // Pick the target: a letter the signature covers for the rules about signatures, otherwise one it doesn't.
    const wanted = l => rule === 'carry' || !key ? !signed.includes(l) : signed.includes(l);
    const places = Array.from({ length: 11 }, (_, i) => low + i).filter(d => wanted(((d % 7) + 7) % 7));
    const octave = places.filter(d => places.includes(d + 7) || places.includes(d - 7));
    const d = pick(rule === 'octave' ? octave : places), l = ((d % 7) + 7) % 7;
    // Everyday spellings only: no E♯, B♯, C♭ or F♭.
    const sign = rule === 'cancel' || rule === 'return' ? 0 : l === 2 || l === 6 ? -1 : l === 0 || l === 3 ? 1 : pick([-1, 1]);
    // Where the printed sign and the question fall among eight quarter notes in two bars.
    const [from, to] = { carry: () => { const a = int(0, 2); return [a, int(a + 1, 3)]; }, cancel: () => { const a = int(0, 2); return [a, int(a + 1, 3)]; },
      barline: () => [int(0, 3), int(4, 7)], return: () => [int(0, 3), int(4, 7)], octave: () => { const a = int(0, 2); return [a, int(a + 1, 3)]; },
      key: () => [-1, int(0, 7)] }[rule]();
    const notes = [], filler = Array.from({ length: 9 }, (_, i) => low + 1 + i).filter(x => (x - d) % 7);
    for (let i = 0; i < 8; i++) {
      const bar = i < 4 ? 0 : 1;
      if (i === from) notes.push({ d, clef, bar, sign });
      else if (i === to) notes.push({ d: rule === 'octave' ? (octave.includes(d + 7) ? d + 7 : d - 7) : d, clef, bar });
      else {
        const last = notes.at(-1)?.d ?? d, near = filler.filter(x => x !== last).sort((a, b) => Math.abs(a - last) - Math.abs(b - last));
        notes.push({ d: pick(near.slice(0, 4)), clef, bar });
      }
    }
    sounding(notes, key).forEach((a, i) => { notes[i].a = a; });
    const n = notes[to], L = letter(n.d), keyed = { 1: L + '♯', '-1': L + '♭' }[keyOf(n.d, key)];
    const printed = { 1: 'sharp', '-1': 'flat', 0: 'natural' }[sign];
    const why = { carry: 'The ' + printed + ' earlier in the bar still counts, because it is on the same line or space.',
      barline: 'The barline cancelled the ' + printed + '. This is a new bar.',
      octave: 'The ' + printed + ' is on a different ' + L + '. It covers only its own line or space. (Editors often print a reminder here.)',
      key: 'The key signature makes every ' + L + ' in the piece ' + keyed + ', in any octave.',
      cancel: 'The natural earlier in the bar overrules the key signature until the barline.',
      return: 'The barline cancelled the natural, so the key signature’s ' + keyed + ' is back.' }[rule];
    const choices = [-1, 0, 1].map(a => ({ id: String(a), label: L + (SIGN[a] || ' natural') }));
    return { rule, key, notes, target: to, prompt: 'What do you play at the arrow?', choices, correct: String(n.a), why };
  }

  /* ---------- Dynamics and articulation ---------- */
  const DYNAMICS = [
    { id:'pp', name:'pianissimo', means:'very soft', level:1 }, { id:'p', name:'piano', means:'soft', level:2 },
    { id:'mp', name:'mezzo piano', means:'medium soft', level:3 }, { id:'mf', name:'mezzo forte', means:'medium loud', level:4 },
    { id:'f', name:'forte', means:'loud', level:5 }, { id:'ff', name:'fortissimo', means:'very loud', level:6 },
    { id:'cresc', name:'crescendo', means:'gradually louder' }, { id:'dim', name:'diminuendo', means:'gradually softer' }
  ];
  const ARTICULATION = [
    { id:'staccato', name:'staccato', means:'short and separated' }, { id:'tenuto', name:'tenuto', means:'held for full value' },
    { id:'accent', name:'accent', means:'a stronger start to the note' }, { id:'marcato', name:'marcato', means:'strongly marked, the heaviest accent' },
    { id:'slur', name:'slur', means:'smooth and connected (legato)' }, { id:'fermata', name:'fermata', means:'hold longer than written' },
    { id:'tie', name:'tie', means:'two notes joined into one sound' }
  ];
  const HEARD = { dynamics: ['cresc','dim','pp','ff'], articulation: ['staccato','slur','accent','fermata'] };
  function sign(style, { pick, shuffle, int }) {
    const bank = style === 'dynamics' ? DYNAMICS : ARTICULATION, form = pick(style === 'dynamics' ? ['means','sign','order','hear'] : ['means','sign','hear']);
    const start = int(30, 33), tune = [0,1,2,1].map(x => ({ d: start + x, a: 0, clef: 'treble', bar: 0 }));
    if (form === 'order') {
      const four = shuffle(DYNAMICS.filter(x => x.level)).slice(0, 4), loud = pick([true, false]);
      const right = four.reduce((a, b) => (b.level > a.level) === loud ? b : a);
      return { form, style, prompt: 'Which marking is the ' + (loud ? 'loudest?' : 'softest?'), correct: right.id, picture: null,
        choices: four.map(x => ({ id: x.id, label: x.name, sign: x.id })),
        why: 'From softest to loudest: ' + four.sort((a, b) => a.level - b.level).map(x => x.name).join(', ') + '.' };
    }
    const pool = form === 'hear' ? bank.filter(x => HEARD[style].includes(x.id)) : bank, right = pick(pool);
    const others = shuffle(pool.filter(x => x !== right)).slice(0, 3), all = shuffle([right, ...others]);
    const why = right.name[0].toUpperCase() + right.name.slice(1) + ': ' + right.means + '.' +
      (right.id === 'tie' ? ' A tie joins two notes of the same pitch; a slur joins different pitches.' : '');
    // A tie needs two notes of the same pitch.
    if (right.id === 'tie') tune.forEach((n, i) => { n.d = start + [0,0,1,0][i]; });
    const base = { form, style, notes: tune, sign: right.id, correct: right.id, why };
    if (form === 'means') return { ...base, prompt: 'What does this marking tell you to do?', choices: all.map(x => ({ id: x.id, label: x.means })) };
    return { ...base, prompt: form === 'hear' ? 'Press Listen. Which marking did you hear?' : 'Which sign means “' + right.means + '”?', picture: null,
      choices: all.map(x => ({ id: x.id, label: x.name, sign: x.id })) };
  }
  // How a sign sounds: [{ midi, at, length, velocity }] in seconds.
  function performance(piece) {
    const notes = piece.notes || [], gap = piece.kind === 'read' || piece.style === undefined ? .5 : .55, id = piece.form && piece.sign;
    const level = { pp:.2, p:.32, mp:.45, mf:.6, f:.8, ff:1 }[id];
    let at = 0;
    return notes.map((n, i) => {
      const last = i === notes.length - 1, held = id === 'fermata' && last;
      const out = { midi: midi(n), at, length: gap * .85, velocity: level ?? .6 };
      if (id === 'cresc') out.velocity = [.2,.4,.7,1][i];
      if (id === 'dim') out.velocity = [1,.7,.4,.2][i];
      if (id === 'staccato') out.length = .12;
      if (id === 'slur') out.length = gap * 1.12;
      if (id === 'tenuto') out.length = gap;
      if (id === 'accent' || id === 'marcato') out.velocity = i % 2 ? .35 : 1;
      if (held) out.length = gap * 3;
      at += gap;
      return out;
    });
  }

  /* ---------- Drawing ---------- */
  const H = 6, S = 12;                      // half a staff space, and a whole one
  const path = (d, w = 1.3) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const text = (x, y, t, size, fill, extra = '') => '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-weight="700" fill="' + fill + '" ' + extra + '>' + t + '</text>';
  function dynamic(id, x, y, size = 15) {
    const N = window.MusicNotation, name = { p:'dynamicPiano', m:'dynamicMezzo', f:'dynamicForte' }, step = { p: 1.25, m: 1.75, f: 1.05 };
    let at = x - [...id].reduce((n, c) => n + step[c] * size, 0) / 2, out = '';
    for (const c of id) { out += N.glyph(name[c], at, y, size); at += step[c] * size; }
    return out;
  }
  // The sign as drawn under or over a run of notes: points = [{ x, y, up }].
  function draw(id, points, bottom) {
    const N = window.MusicNotation, a = points[0], z = points.at(-1);
    if (id === 'cresc') return path('M' + z.x + ' ' + (bottom + 20) + 'L' + a.x + ' ' + (bottom + 27) + 'L' + z.x + ' ' + (bottom + 34), 1.8);
    if (id === 'dim') return path('M' + a.x + ' ' + (bottom + 20) + 'L' + z.x + ' ' + (bottom + 27) + 'L' + a.x + ' ' + (bottom + 34), 1.8);
    if (/^[pmf]+$/.test(id)) return dynamic(id, a.x + 6, bottom + 34);
    // Articulations sit on the notehead side, away from the stem.
    const beyond = (p, by) => p.up ? p.y + by : p.y - by;
    if (id === 'slur') { const low = Math.max(...points.map(p => p.y)) + 12; return path('M' + a.x + ' ' + low + 'Q' + (a.x + z.x) / 2 + ' ' + (low + 24) + ' ' + z.x + ' ' + low, 2.4); }
    if (id === 'tie') return path('M' + (a.x + 3) + ' ' + (a.y + 11) + 'Q' + (a.x + points[1].x) / 2 + ' ' + (a.y + 25) + ' ' + (points[1].x - 3) + ' ' + (a.y + 11), 2.4);
    if (id === 'fermata') return N.glyph('fermataAbove', z.x - 15, a.top - 10, S);
    return points.filter((_, i) => id === 'staccato' || id === 'tenuto' || i % 2 === 0).map(p => {
      const y = beyond(p, 14);
      if (id === 'staccato') return '<circle cx="' + p.x + '" cy="' + y + '" r="2.6" fill="currentColor"/>';
      if (id === 'tenuto') return path('M' + (p.x - 7) + ' ' + y + 'h14', 2.4);
      if (id === 'accent') return path('M' + (p.x - 7) + ' ' + (y - 3) + 'l14 5l-14 5', 1.9);
      return path('M' + (p.x - 5) + ' ' + (a.top - 6) + 'l5 -13l5 13', 2.4);
    }).join('');
  }
  /* opts: at (index the arrow points to), names (Map index → label shown under a note), colors (Map index → color), marks (Map index → 'good' | 'bad'), sign, blank (Set of places still to fill). A note may carry `beats`. */
  function svg(piece, opts = {}) {
    const N = window.MusicNotation, C = N.clefs, out = [], notes = opts.notes || piece.notes, grand = piece.grand, key = piece.key || 0;
    const top = 46, bassTop = top + 48 + 54, height = (grand ? bassTop : top) + 48 + 52;
    const first = grand ? 'treble' : notes[0].clef;
    const base = clef => (grand && clef === 'bass' ? bassTop : top) + 48;       // y of a staff's bottom line
    const y = n => base(n.clef) - (n.d - C[n.clef].bottom) * H;
    let x = 14 + 42 + Math.abs(key) * 10 + (key ? 8 : 0);
    const spots = [], bars = [];
    let changes = '';
    notes.forEach((n, i) => {
      const before = notes[i - 1];
      if (before && n.bar !== before.bar) { bars.push(x + 2); x += 20; }
      if (before && !grand && before.clef !== n.clef) { changes += N.clef(n.clef, x + 4, base(n.clef), H * .8); x += 40; }
      if (n.sign !== undefined) x += 16;
      x += 24;
      spots.push({ x, y: y(n), up: n.d - C[n.clef].bottom < 4, top: base(n.clef) - 48 });
      x += 24;
    });
    const end = x + 12;
    for (const clef of grand ? ['treble','bass'] : [first]) {
      const low = base(clef);
      for (let i = 0; i < 5; i++) out.push(path('M8 ' + (low - i * S) + 'H' + end, 1.1));
      out.push(N.clef(clef, 14, low, H));
      const list = C[clef][key > 0 ? 'sharp' : 'flat'];
      for (let i = 0; i < Math.abs(key); i++) out.push(N.accidental(Math.sign(key), 50 + i * 10, low - list[i] * H, S));
    }
    out.push(changes);
    const roof = top, floor = grand ? bassTop + 48 : top + 48;
    for (const at of [8, ...bars, end]) out.push(path('M' + at + ' ' + roof + 'V' + floor, 1.5));
    notes.forEach((n, i) => {
      const p = spots[i], step = n.d - C[n.clef].bottom, mark = opts.marks?.get(i), color = opts.colors?.get(i) || { good:'#15735a', bad:'#b3261e' }[mark];
      if (opts.blank?.has(i)) out.push(text(p.x, base(n.clef) - 15, '?', 24, '#8a5a00'));
      else {
      out.push('<g' + (color ? ' style="color:' + color + '"' : '') + '>');
      for (const s of N.ledgerSteps(step)) out.push(path('M' + (p.x - 11) + ' ' + (base(n.clef) - s * H) + 'h22', 1.3));
      if (n.sign !== undefined) out.push(N.accidental(n.sign, p.x - 21, p.y, S));
      out.push(N.note(p.x, p.y, S, n.beats || 1, (n.beats || 1) % 1.5 === 0, p.up, '', step % 2 === 0));
      if (opts.names?.has(i)) out.push(text(p.x, height - 10, opts.names.get(i), 15, opts.colors ? '#1b2536' : 'currentColor'));
      out.push('</g>');
      }
      // The arrow sits above the staff the note is on, clear of stems and ledger lines.
      if (i === opts.at) out.push('<g class="nt-arrow" data-x="' + p.x + '" style="color:#c2500f">' + path('M' + p.x + ' ' + (p.top - 38) + 'v16m-6 -7l6 7l6 -7', 3) + '</g>');
    });
    if (opts.sign) out.push(draw(opts.sign, spots, floor));
    return '<svg viewBox="0 0 ' + (end + 8) + ' ' + height + '" style="--nt-w:' + (end + 8) + '" role="img" aria-label="' + describe(piece, notes, opts) + '">' + out.join('') + '</svg>';
  }
  // Says where notes sit, never their names: the names are the question.
  function describe(piece, notes, opts) {
    if (opts.sign) return 'Four notes with one marking';
    const place = n => {
      const s = n.d - clefs()[n.clef].bottom, name = i => ['first','second','third','fourth','fifth'][i];
      return s < -1 ? 'ledger line below' : s === -1 ? 'space below the staff' : s === 9 ? 'space above the staff' : s > 9 ? 'ledger line above' : s % 2 ? name((s - 1) / 2) + ' space' : name(s / 2) + ' line';
    };
    let clef = '';
    return (piece.key ? Math.abs(piece.key) + (piece.key > 0 ? ' sharps' : ' flats') + '. ' : '') + notes.map((n, i) => {
      const sign = n.sign === undefined ? '' : { 1:'sharp ', '-1':'flat ', 0:'natural ' }[n.sign];
      const lead = (i && n.bar !== notes[i - 1].bar ? 'barline, ' : '') + (n.clef === clef ? '' : n.clef + ' clef, ');
      clef = n.clef;
      return lead + (i === opts.at ? 'arrow: ' : '') + (opts.blank?.has(i) ? 'still to write' : sign + place(n));
    }).join('; ');
  }
  // A choice button's picture of a sign, on four plain notes.
  function signSvg(id) {
    if (/^[pmf]+$/.test(id)) return '<svg viewBox="0 -8 120 62" aria-hidden="true">' + dynamic(id, 60, 32, 20) + '</svg>';
    const notes = (id === 'tie' ? [32,32] : [31,32,33,32]).map(d => ({ d, a: 0, clef: 'treble' }));
    return svg({ kind: 'mark', notes }, { sign: id }).replace(/role="img" aria-label="[^"]*"/, 'aria-hidden="true"');
  }

  return { SETS, LANDMARKS, DYNAMICS, ARTICULATION, LENGTH, dynamic, make, answer, answers, clue, sounding, keyOf, performance, svg, signSvg, midi, letter };
})();
