/* inst-gen.js — writes, checks and draws the exercises in the trainer's instrument room (inst-room.js).
 * Nothing here touches the page. Needs MusicNotation and NotationGen, and SaxFingerings for the saxophone.
 * Tests: tests/inst-gen.test.mjs
 *
 * Set numbers are saved in students' records and used by trainer-curriculum.mjs. Add new sets at the end.
 *   a line   columns of notes under one moving arrow, answered on a `surface`: keys, neck, horn, kit, or names (buttons)
 *   a pick   one question with four choices
 * Pitches are { d, a } as in notation-gen.js, always as written; `sound` is what is heard (guitar and saxophone differ). */
window.InstrumentGen = (() => {
  'use strict';
  const LETTERS = 'CDEFGAB', mod = (n, m = 7) => ((n % m) + m) % m, SIGN = { '-1':'♭', 0:'', 1:'♯' };
  const NG = () => window.NotationGen, MN = () => window.MusicNotation;
  const NATURAL = [0,2,4,5,7,9,11], midi = (d, a = 0) => 12 * (Math.floor(d / 7) + 1) + NATURAL[mod(d)] + a;
  const nameOf = n => LETTERS[mod(n.d)] + SIGN[n.a || 0];
  const spell = (m, flats) => MN().pitchName(MN().fromMidi(m, flats));

  // Strings are listed as tab prints them: thinnest first, on the top line. `shift` = sounding minus written.
  const NECKS = {
    guitar: { strings: [64,59,55,50,45,40], names: ['high E','B','G','D','A','low E'], shift: -12, sound: 'pluck' },
    ukulele: { strings: [69,64,60,67], names: ['A','E','C','G'], shift: 0, sound: 'pluck' },
    violin: { strings: [76,69,62,55], names: ['E','A','D','G'], shift: 0, sound: 'violin', fingers: true }
  };
  // Where each piece of the kit sits on the staff, counted in steps from the bottom line; x = drawn with a cross.
  const KIT = {
    crash: { name: 'Crash', step: 10, x: true }, hat: { name: 'Hi-hat', step: 9, x: true }, ride: { name: 'Ride', step: 8, x: true },
    tomHi: { name: 'High tom', step: 7 }, tomMid: { name: 'Mid tom', step: 6 }, snare: { name: 'Snare', step: 5 },
    tomLo: { name: 'Floor tom', step: 3 }, kick: { name: 'Bass drum', step: 1 }
  };
  // Letters and semitones a written note moves to become the note you hear.
  const HORNS = {
    alto: { name: 'alto saxophone', in: 'E♭', d: -5, semis: -9, key: 3, move: 'a major 6th down' },
    bari: { name: 'baritone saxophone', in: 'E♭', d: -12, semis: -21, key: 3, move: 'an octave and a major 6th down' },
    tenor: { name: 'tenor saxophone', in: 'B♭', d: -8, semis: -14, key: 2, move: 'an octave and a major 2nd down' },
    trumpet: { name: 'B♭ trumpet', in: 'B♭', d: -1, semis: -2, key: 2, move: 'a major 2nd down' },
    clarinet: { name: 'B♭ clarinet', in: 'B♭', d: -1, semis: -2, key: 2, move: 'a major 2nd down' },
    horn: { name: 'French horn', in: 'F', d: -4, semis: -7, key: 1, move: 'a perfect 5th down' }
  };
  const CHORDS = {                                       // low string to high, as players say them; x = don't play it
    guitar: { C:'x32010', G:'320003', D:'xx0232', A:'x02220', E:'022100', Am:'x02210', Em:'022000', Dm:'xx0231', F:'xx3211', G7:'320001', C7:'x32310', D7:'xx0212', A7:'x02020', E7:'020100', B7:'x21202' },
    ukulele: { C:'0003', F:'2010', G:'0232', Am:'2000', A:'2100', D:'2220', Dm:'2210', Em:'0432', 'B♭':'3211', G7:'0212', C7:'0001', A7:'0100', E7:'1202' }
  };
  const DO = ['Do','Re','Mi','Fa','Sol','La','Ti'];
  const INSTRUMENTS = { piano:'Piano', guitar:'Guitar', ukulele:'Ukulele', violin:'Violin', sax:'Saxophone', drums:'Drums', voice:'Voice' };

  const SETS = [
    { inst:'piano', title:'Find the key', surface:'keys', range:[28,35], keys:[0], span:[60,72], labels:true, tip:'C sits just left of every pair of black keys. F sits just left of every group of three.' },
    { inst:'piano', title:'Both hands', surface:'keys', range:[21,39], grand:true, keys:[0], span:[48,79], tip:'Middle C is one ledger line below the treble staff and one above the bass staff. It is the same key.' },
    { inst:'piano', title:'Black keys', surface:'keys', range:[21,38], grand:true, keys:[0,0,1,-1,2,-2], chroma:.3, span:[48,79], tip:'A sharp is the very next key to the right, a flat the next to the left. Signs in the key signature count too.' },
    { inst:'guitar', title:'Top three strings', surface:'neck', range:[32,39], keys:[0], frets:[0,4], tab:true, tip:'Open strings from the thinnest: E, B, G. The letter rises one fret from E to F and B to C, and two frets everywhere else.' },
    { inst:'guitar', title:'All six strings', surface:'neck', range:[23,39], keys:[0,1,2,-1], frets:[0,4], tab:true, tip:'Open strings from the thickest: E, A, D, G, B, E. A note may live in two places; either one counts.' },
    { inst:'guitar', title:'Read tab', surface:'names', source:'tab', range:[23,39], keys:[0], frets:[0,3], tip:'The top tab line is the thinnest string. The number is the fret, and 0 means open.' },
    { inst:'guitar', title:'Chord diagrams', surface:'pick', ask:'chord', tip:'The thick line is the nut. The left line is the thickest string. ✕ means don’t play it, ○ means play it open.' },
    { inst:'guitar', title:'Fifth position', surface:'neck', range:[26,42], keys:[-1], frets:[5,8], tab:true, tip:'Index finger at fret 5, one finger for each fret. The key of F fits under the hand with no stretching.' },
    { inst:'ukulele', title:'Notes near the nut', surface:'neck', range:[28,35], keys:[0,0,1,-1], frets:[0,4], tab:true, tip:'Open strings from the floor up: A, E, C, G. The G string is high, so C is the lowest note.' },
    { inst:'ukulele', title:'Read tab', surface:'names', source:'tab', range:[28,35], keys:[0], frets:[0,3], tip:'The top tab line is the A string, nearest the floor. The number is the fret, and 0 means open.' },
    { inst:'ukulele', title:'Chord diagrams', surface:'pick', ask:'chord', tip:'The thick line is the nut. Strings run G, C, E, A from left to right. Every string is played.' },
    { inst:'violin', title:'D and A strings', surface:'neck', range:[29,37], keys:[2], frets:[0,7], tip:'In D major the 2nd finger is high, close to the 3rd: F♯ on the D string and C♯ on the A string.' },
    { inst:'violin', title:'All four strings', surface:'neck', range:[25,41], keys:[1,2,3,0,-1], frets:[0,7], tip:'Each finger owns one letter. The key signature says whether it reaches high or sits low.' },
    { inst:'violin', title:'Third position', surface:'neck', range:[28,43], keys:[0,1,2], frets:[5,11], third:true, tip:'The 1st finger moves to where the 3rd used to be: C, G, D and A, from the lowest string up.' },
    { inst:'sax', title:'First notes', surface:'horn', range:[29,35], keys:[0], shift:-9, tip:'Add fingers from the top down and the note falls: B, A, G, then F, E, D. Middle-space C is the left middle finger alone.' },
    { inst:'sax', title:'Octave key and accidentals', surface:'horn', range:[28,42], keys:[0,1,2,-1,-2], shift:-9, tip:'From D on the fourth line up, add the left thumb’s octave key. The main fingers repeat.' },
    { inst:'sax', title:'Alto saxophone and concert pitch', surface:'pick', ask:'note', horns:['alto'], tip:'The alto is in E♭: it reads C and everyone hears E♭, a major 6th lower.' },
    { inst:'sax', title:'Transposing instruments', surface:'pick', ask:'note', horns:['alto','tenor','bari','trumpet','clarinet','horn'], tip:'An instrument’s key is the note you hear when it reads C.' },
    { inst:'sax', title:'Which key do I read in?', surface:'pick', ask:'key', horns:['alto','tenor','trumpet','clarinet','horn'], tip:'Add sharps to the concert key: 3 for E♭ instruments, 2 for B♭, 1 for F. Each flat you have cancels one.' },
    { inst:'drums', title:'Where the drums are written', surface:'kit', pieces:Object.keys(KIT), tip:'Low drums sit low on the staff and cymbals sit at the top with ✕ heads.' },
    { inst:'drums', title:'Read a groove', surface:'kit', groove:true, tip:'Notes on one stem are played together. Read up the stem, then along the bar: 1 & 2 & 3 & 4 &.' },
    { inst:'voice', title:'Name the syllables', surface:'names', source:'solfa', range:[28,37], keys:[0,1,2,3,-1,-2,-3], clefs:['treble','bass'], tip:'Find Do first. The last sharp in the signature is Ti. The last flat is Fa.' },
    { inst:'voice', title:'Follow your part', surface:'names', source:'choir', tip:'Stems up are soprano (treble staff) and tenor (bass staff). Stems down are alto and bass.' }
  ];

  // A chorale phrase as letter steps, [soprano, alto, tenor, bass], from C major.
  const CHOIR = [
    [[32,30,28,21],[33,31,28,24],[32,30,28,21],[32,29,27,25],[32,30,28,21],[33,31,28,24],[34,29,25,18],[35,30,25,21]],
    [[35,32,30,21],[36,32,29,20],[37,32,28,21],[38,33,28,24],[37,32,28,21],[35,33,28,24],[34,29,25,18],[35,30,25,21]]
  ];
  const CHOIR_KEYS = [[0,0],[1,2],[-1,-2],[2,-3]];       // [letters moved, key signature]
  const PARTS = ['soprano','alto','tenor','bass'];

  /* ---------- Writing ---------- */
  function make(which, random = Math.random) {
    const S = SETS[which], pick = list => list[Math.floor(random() * list.length)];
    const base = { set: which, surface: S.surface, inst: S.inst, key: 0, clefs: ['treble'] };
    if (S.surface === 'pick') return Object.assign(base, S.ask === 'chord' ? chordQuestion(S, pick) : S.ask === 'key' ? keyQuestion(S, pick) : noteQuestion(S, pick, random));
    if (S.inst === 'drums') return Object.assign(base, { clefs: ['percussion'], columns: drums(S, pick) });
    if (S.source === 'choir') {
      const [move, key] = pick(CHOIR_KEYS), part = Math.floor(random() * 4);
      const columns = pick(CHOIR).map((chord, i) => {
        const heads = chord.map((d, v) => ({ d: d + move, a: NG().keyOf(d + move, key), clef: v < 2 ? 'treble' : 'bass', up: v % 2 === 0 }));
        return { ...heads[part], heads, bar: Math.floor(i / 4) };
      });
      columns.forEach(c => { c.sound = midi(c.d, c.a); });
      return Object.assign(base, { key, clefs: ['treble','bass'], part: PARTS[part], columns });
    }
    const key = pick(S.keys), neck = NECKS[S.inst], shift = S.shift ?? neck?.shift ?? 0, clef = S.clefs ? pick(S.clefs) : 'treble';
    // The bass clef shows the same places on its own staff.
    const drop = clef === 'bass' ? 12 : 0, [lo, hi] = S.range;
    const playable = n => {
      const m = midi(n.d, n.a) + shift;
      if (S.surface === 'horn') return window.SaxFingerings.byMidi.has(midi(n.d, n.a));
      return !neck || places(S, m).length > 0;
    };
    const pool = [];
    for (let d = lo; d <= hi; d++) { const n = { d: d - drop, a: NG().keyOf(d - drop, key) }; if (playable(n)) pool.push(n); }
    const line = [];
    let at = Math.floor(random() * pool.length);
    for (let i = 0; i < 8; i++) {
      const n = { ...pool[at], bar: Math.floor(i / 4) };
      if (S.chroma && random() < S.chroma) {
        const a = pick([-1, 1]), l = mod(n.d);
        // White-key sharps and flats (E♯, C♭) can wait.
        if (!n.a && !(a > 0 && (l === 2 || l === 6)) && !(a < 0 && (l === 0 || l === 3))) n.a = a;
      }
      n.clef = S.grand ? (n.d > 28 || (n.d === 28 && random() < .5) ? 'treble' : 'bass') : clef;
      n.sound = midi(n.d, n.a) + shift;
      if (S.source === 'tab') n.place = places(S, n.sound)[0];
      line.push(n);
      const next = [-4,-3,-2,-2,-1,-1,-1,1,1,1,2,2,3,4].map(s => at + s).filter(p => p >= 0 && p < pool.length);
      at = pick(next);
    }
    sign(line, key);
    return Object.assign(base, { key, clefs: S.source === 'tab' ? [] : S.grand ? ['treble','bass'] : [clef], tab: S.source === 'tab' || S.tab ? neck.strings.length : 0, columns: line.map(n => ({ ...n, heads: [n] })) });
  }
  // Print an accidental only where the key signature and the bar so far would mislead.
  function sign(line, key) {
    let live = new Map(), bar = -1;
    for (const n of line) {
      if (n.bar !== bar) { bar = n.bar; live = new Map(); }
      const place = n.clef + n.d;
      if ((live.get(place) ?? NG().keyOf(n.d, key)) !== n.a) { n.sign = n.a; live.set(place, n.a); }
    }
  }
  // Every [string, fret] in reach that gives this pitch, nearest the nut first.
  function places(S, m) {
    const [from, to] = S.frets;
    return NECKS[S.inst].strings.map((open, s) => [s, m - open]).filter(([, f]) => f >= from && f <= to).sort((x, y) => x[1] - y[1]);
  }
  function drums(S, pick) {
    if (!S.groove) {
      let last = null;
      return Array.from({ length: 8 }, (_, i) => { last = pick(S.pieces.filter(p => p !== last)); return { hits: [last], bar: Math.floor(i / 4) }; });
    }
    const top = pick(['hat','hat','ride']), crash = pick([true,false,false]), kick = pick([[0,4],[0,3,4],[0,4,5],[0,3,5],[0,4,7],[0,5]]), snare = pick([[2,6],[2,6],[2,6,7],[4]]);
    const kicks = snare[0] === 4 ? [0,3,7] : kick;
    return Array.from({ length: 8 }, (_, i) => ({ bar: 0, beam: Math.floor(i / 4), hits: [i === 0 && crash ? 'crash' : top, ...(snare.includes(i) ? ['snare'] : []), ...(kicks.includes(i) ? ['kick'] : [])] }));
  }

  /* ---------- One-question sets ---------- */
  function shuffled(list, pick) { const rest = [...list], out = []; while (rest.length) out.push(...rest.splice(rest.indexOf(pick(rest)), 1)); return out; }
  function chordQuestion(S, pick) {
    const all = Object.keys(CHORDS[S.inst]), name = pick(all), root = name.replace(/[m7]/g, '');
    // Chords on the same letter are the ones worth telling apart.
    const near = all.filter(c => c !== name && c.replace(/[m7]/g, '') === root), far = shuffled(all.filter(c => c !== name && !near.includes(c)), pick);
    const names = shuffled([name, ...near, ...far].slice(0, 4), pick), read = pick([true, false]);
    const diagram = c => chordSvg(CHORDS[S.inst][c]);
    return { form: read ? 'read' : 'find', prompt: read ? 'Which chord is this?' : 'Which diagram is ' + name + '?', picture: read ? diagram(name) : null, correct: name,
      choices: names.map(c => read ? { id: c, label: c } : { id: c, label: 'Diagram ' + (names.indexOf(c) + 1), svg: diagram(c) }),
      why: name + ' is ' + chordNotes(S.inst, name).join(', ') + '.', sounds: chordMidis(S.inst, name) };
  }
  const chordMidis = (inst, name) => {
    const open = [...NECKS[inst].strings].reverse();
    return [...CHORDS[inst][name]].flatMap((f, i) => f === 'x' ? [] : [open[i] + Number(f)]);
  };
  // The chord's own letters, spelled in thirds from the root.
  function chordNotes(inst, name) {
    const l = LETTERS.indexOf(name[0]), root = NATURAL[l] + (name[1] === '♭' ? -1 : 0), minor = name.endsWith('m');
    return [[0,0],[minor ? 3 : 4,2],[7,4],...(name.endsWith('7') ? [[10,6]] : [])].map(([semis, up]) => {
      const letter = mod(l + up), a = mod(root + semis - NATURAL[letter] + 6, 12) - 6;
      return LETTERS[letter] + SIGN[a];
    });
  }
  function move(n, H, way) {
    const d = n.d + way * H.d;
    return { d, a: midi(n.d, n.a) + way * H.semis - midi(d) };
  }
  function noteQuestion(S, pick) {
    const H = HORNS[pick(S.horns)], hear = pick([true, false]);
    let n, out;
    do { n = { d: 28 + Math.floor(pick([0,1,2,3,4,5,6,7,8,9])), a: pick([0,0,0,-1,1]) }; out = move(n, H, hear ? 1 : -1); }
    while (Math.abs(out.a) > 1 || /E♯|B♯|C♭|F♭/.test(nameOf(n) + nameOf(out)));
    const right = nameOf(out), wrongWay = nameOf(move(n, H, hear ? -1 : 1)), wrong = new Set([wrongWay, nameOf(n)]);
    for (const step of [1, -1, 2, -2, 3]) wrong.add(LETTERS[mod(out.d + step)] + SIGN[out.a]);
    const picks = [...wrong].filter(c => c !== right && /^[A-G][♭♯]?$/.test(c) && !/E♯|B♯|C♭|F♭/.test(c)).slice(0, 3);
    return { form: hear ? 'hear' : 'write', horn: H.name, columns: [{ ...n, clef: 'treble', bar: 0, sound: midi(n.d, n.a), sign: n.a || undefined, heads: [{ ...n, clef: 'treble', sign: n.a || undefined }] }],
      prompt: hear ? 'The ' + H.name + ' plays this written note. What note is heard?' : 'The audience should hear this note. What do you write for the ' + H.name + '?',
      correct: right, choices: shuffled([right, ...picks], pick).map(c => ({ id: c, label: c })),
      why: 'The ' + H.name + ' is in ' + H.in + ': it sounds ' + H.move + ' from what it reads.', sounds: [hear ? midi(out.d, out.a) : midi(n.d, n.a)] };
  }
  // Major keys by number of sharps (negative = flats).
  const keyName = k => LETTERS[mod(k * 4)] + (k > 5 ? '♯' : k < -1 ? '♭' : '');
  function keyQuestion(S, pick) {
    const H = HORNS[pick(S.horns)], concert = pick([-4,-3,-2,-1,0,1,2,3]), read = concert + H.key;
    const others = [concert - H.key, concert, read + 1, read - 1, read - 2].filter(k => k !== read && Math.abs(k) <= 6);
    const names = [keyName(read), ...new Set(others.map(keyName))].slice(0, 4), many = k => k ? Math.abs(k) + (k > 0 ? ' sharp' : ' flat') + (Math.abs(k) > 1 ? 's' : '') : 'no sharps or flats';
    return { form: 'key', horn: H.name, key: concert, columns: [], prompt: 'The band plays in ' + keyName(concert) + ' major. Which key does the ' + H.name + ' read?',
      correct: keyName(read), choices: shuffled(names, pick).map(c => ({ id: c, label: c + ' major' })), read,
      why: keyName(concert) + ' has ' + many(concert) + '. Add ' + H.key + (H.key > 1 ? ' sharps' : ' sharp') + ' for an instrument in ' + H.in + ': ' + keyName(read) + ', ' + many(read) + '.' };
  }

  /* ---------- Checking ---------- */
  const tonic = key => mod(key * 4);
  // What the buttons offer when the answer is a word.
  const answers = piece => SETS[piece.set].source === 'solfa' ? DO : [...LETTERS];
  function answer(piece, i) {
    const c = piece.columns[i];
    return SETS[piece.set].source === 'solfa' ? DO[mod(c.d - tonic(piece.key))] : LETTERS[mod(c.d)];
  }
  const same = (a, b) => a.length === b.length && a.every(k => b.includes(k));
  // reply: a MIDI number (keys), [string, fret] (neck), a list of key ids (horn), a drum id (kit) or a word (names).
  function judge(piece, i, reply) {
    const c = piece.columns[i];
    if (piece.surface === 'keys') return reply === c.sound;
    if (piece.surface === 'neck') return NECKS[piece.inst].strings[reply[0]] + reply[1] === c.sound;
    if (piece.surface === 'horn') return fingering(c).variants.some(v => same(v.keys, reply));
    if (piece.surface === 'kit') return c.hits.includes(reply);
    return reply === answer(piece, i);
  }
  const fingering = c => window.SaxFingerings.byMidi.get(midi(c.d, c.a));
  // Shown on a correct answer: under the note, never before it.
  const label = (piece, i) => SETS[piece.set].source ? answer(piece, i) : piece.surface === 'kit' ? '' : nameOf(piece.columns[i]);
  function fingerFor(piece, s, m, d) {
    const open = NECKS.violin.strings[s], up = d - [37,33,29,25][s];     // written steps above the open string
    // G♯ on the G string is the 1st finger reaching back.
    return m === open ? 0 : Math.max(1, up - (SETS[piece.set].third ? 2 : 0));
  }
  // Where it is on the instrument.
  function clue(piece, i) {
    const c = piece.columns[i], S = SETS[piece.set];
    if (piece.surface === 'kit') return 'Look for ' + c.hits.map(h => KIT[h].name.toLowerCase()).join(' and ') + '.';
    if (piece.surface === 'horn') return nameOf(c) + ': ' + fingering(c).variants[0].tip;
    if (piece.surface === 'neck') {
      const [s, f] = places(S, c.sound)[0], string = 'the ' + NECKS[piece.inst].names[s] + ' string';
      if (!f) return nameOf(c) + ' is ' + string + ', open.';
      return nameOf(c) + ' is on ' + string + ', ' + (piece.inst === 'violin' ? 'finger ' + fingerFor(piece, s, c.sound, c.d) + '.' : 'fret ' + f + '.');
    }
    if (piece.surface === 'keys') {
      const l = mod(c.d);
      return nameOf(c) + (c.a ? ' is the black key just ' + (c.a > 0 ? 'right' : 'left') + ' of ' + LETTERS[l] + '.' :
        ' is ' + ['just left of two black keys','between two black keys','just right of two black keys','just left of three black keys','between the first two of three black keys','between the last two of three black keys','just right of three black keys'][l] + '.');
    }
    if (S.source === 'tab') { const [s, f] = c.place; return 'That line is the ' + NECKS[piece.inst].names[s] + ' string' + (f ? '. Count up ' + f + (f > 1 ? ' frets.' : ' fret.') : ', played open.'); }
    if (S.source === 'solfa') return 'Do is ' + LETTERS[tonic(piece.key)] + SIGN[NG().keyOf(tonic(piece.key), piece.key)] + ' in this key. Count up the scale from it.';
    return 'The ' + piece.part + ' is on the ' + c.clef + ' staff with stems ' + (c.heads.find(h => h.d === c.d && h.clef === c.clef).up ? 'up' : 'down') + '.';
  }

  /* ---------- Drawing ---------- */
  const H = 6, W = 12;
  const path = (d, w = 1.3, extra = '') => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" ' + extra + '/>';
  const text = (x, y, t, size, fill = 'currentColor') => '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-weight="700" fill="' + fill + '">' + t + '</text>';
  /* opts: at (column the arrow points to), marks (Map column → 'good' | 'bad'), names (Map column → word below), tab (Map column → [string, fret]) */
  function svg(piece, opts = {}) {
    const N = MN(), C = N.clefs, key = piece.key, out = [], cols = piece.columns, staves = piece.clefs, drum = staves[0] === 'percussion';
    const top = 46, tops = staves.map((_, i) => top + i * (piece.part ? 126 : 102)), tabTop = staves.length ? tops.at(-1) + 48 + 50 : top;
    const floor = piece.tab ? tabTop + (piece.tab - 1) * W : tops.at(-1) + 48, height = floor + 52;
    const base = clef => tops[Math.max(0, staves.indexOf(clef))] + 48, bottom = clef => drum ? 0 : C[clef].bottom;
    let x = 56 + Math.abs(staves.length ? key : 0) * 10 + (key ? 8 : 0);
    const bars = [], xs = cols.map((c, i) => {
      if (i && c.bar !== cols[i - 1].bar) { bars.push(x + 2); x += 20; }
      if (c.heads?.some(h => h.sign !== undefined)) x += 16;
      x += 48;
      return x - 24;
    });
    const end = Math.max(x + 12, 170);
    staves.forEach((clef, i) => {
      const low = tops[i] + 48;
      for (let l = 0; l < 5; l++) out.push(path('M8 ' + (low - l * W) + 'H' + end, 1.1));
      if (drum) { out.push(N.glyph('percussion', 16, low - 24, W)); return; }
      out.push(N.clef(clef, 14, low, H));
      const list = C[clef][key > 0 ? 'sharp' : 'flat'];
      for (let k = 0; k < Math.abs(key); k++) out.push(N.accidental(Math.sign(key), 50 + k * 10, low - list[k] * H, W));
    });
    if (piece.tab) {
      for (let l = 0; l < piece.tab; l++) out.push(path('M8 ' + (tabTop + l * W) + 'H' + end, 1.1));
      const mid = tabTop + (piece.tab - 1) * W / 2;
      ['T','A','B'].forEach((t, i) => out.push(text(26, mid + (i - 1) * 15 + 5, t, 15)));
    }
    for (const at of [8, ...bars, end]) out.push(path('M' + at + ' ' + top + 'V' + floor, 1.5));
    cols.forEach((c, i) => {
      const mark = { good:'#15735a', bad:'#b3261e' }[opts.marks?.get(i)], at = xs[i];
      out.push('<g' + (mark ? ' style="color:' + mark + '"' : '') + '>');
      if (drum) out.push(drumColumn(c, at, tops[0] + 48));
      else if (staves.length) for (const h of c.heads) {
        const step = h.d - bottom(h.clef), y = base(h.clef) - step * H;
        // In a choir score only the singer's own part takes the color.
        out.push('<g' + (mark && c.heads.length > 1 && !(h.d === c.d && h.clef === c.clef) ? ' style="color:#1b2536"' : '') + '>');
        for (const s of N.ledgerSteps(step)) out.push(path('M' + (at - 11) + ' ' + (base(h.clef) - s * H) + 'h22', 1.3));
        if (h.sign !== undefined) out.push(N.accidental(h.sign, at - 21, y, W));
        out.push(N.note(at, y, W, piece.surface === 'pick' ? 4 : 1, false, h.up ?? step < 4, '', step % 2 === 0), '</g>');
      }
      const spot = c.place || opts.tab?.get(i);
      if (spot) { const y = tabTop + spot[0] * W; out.push('<rect x="' + (at - 8) + '" y="' + (y - 7) + '" width="16" height="14" fill="#fff"/>', text(at, y + 5, spot[1], 15)); }
      if (opts.names?.get(i)) out.push(text(at, height - 10, opts.names.get(i), 15));
      out.push('</g>');
      const roof = drum || c.heads.length > 1 || !staves.length ? top : base(c.clef) - 48;
      if (i === opts.at) out.push('<g class="nt-arrow" data-x="' + at + '" style="color:#c2500f">' + path('M' + at + ' ' + (roof - 38) + 'v16m-6 -7l6 7l6 -7', 3) + '</g>');
    });
    if (cols[0]?.beam !== undefined) {
      for (const b of new Set(cols.map(c => c.beam))) { const g = xs.filter((_, i) => cols[i].beam === b); out.push(path('M' + (g[0] + 6) + ' ' + (top - 14) + 'H' + (g.at(-1) + 6), 5)); }
      ['1','&amp;','2','&amp;','3','&amp;','4','&amp;'].forEach((t, i) => out.push(text(xs[i], height - 10, t, 14, '#5b5545')));
    }
    return '<svg viewBox="0 0 ' + (end + 8) + ' ' + height + '" style="--nt-w:' + (end + 8) + '" role="img" aria-label="' + describe(piece, opts) + '">' + out.join('') + '</svg>';
  }
  function drumColumn(c, x, low) {
    const steps = c.hits.map(h => KIT[h].step), y = s => low - s * H, stem = c.beam !== undefined ? y(8) - 14 : y(Math.max(...steps)) - 38;
    const heads = c.hits.map(h => {
      const p = y(KIT[h].step);
      return (KIT[h].step === 10 ? path('M' + (x - 11) + ' ' + p + 'h22', 1.3) : '') + (KIT[h].x ? path('M' + (x - 5) + ' ' + (p - 5) + 'l10 10m0 -10l-10 10', 2.1) : MN().glyph('quarter', x - 7.1, p, W));
    });
    return heads.join('') + path('M' + (x + 6) + ' ' + y(Math.min(...steps)) + 'V' + stem, 1.5);
  }
  // Where things are on the page, never their names: the names are the question.
  function describe(piece, opts) {
    const spot = s => s < 0 ? (s === -1 ? 'space below the staff' : 'ledger line below') : s === 9 ? 'space above the staff' : s > 9 ? 'ledger line above' : ['first','second','third','fourth','fifth'][s >> 1] + (s % 2 ? ' space' : ' line');
    const key = piece.key ? Math.abs(piece.key) + (piece.key > 0 ? ' sharps' : ' flats') + '. ' : '';
    return key + (piece.part ? 'Four-part score, ' + piece.part + ' line. ' : '') + piece.columns.map((c, i) => (i === opts.at ? 'arrow: ' : '') + (c.hits ? c.hits.map(h => spot(KIT[h].step) + (KIT[h].x ? ' cross' : '')).join(' with ') :
      c.place && !piece.clefs.length ? 'tab line ' + (c.place[0] + 1) + ' from the top, ' + c.place[1] :
        (piece.clefs.length > 1 ? c.clef + ' ' : '') + ({ 1:'sharp ', '-1':'flat ', 0:'natural ' }[c.sign] || '') + spot(c.d - MN().clefs[c.clef].bottom))).join('; ');
  }
  function chordSvg(shape) {
    const n = shape.length, gap = 16, left = 18, top = 24, x = i => left + i * gap, right = x(n - 1), out = [];
    out.push(path('M' + left + ' ' + top + 'H' + right, 4));
    for (let f = 1; f <= 4; f++) out.push(path('M' + left + ' ' + (top + f * 18) + 'H' + right, 1.2));
    [...shape].forEach((f, i) => {
      out.push(path('M' + x(i) + ' ' + top + 'V' + (top + 72), 1.2));
      if (f === 'x') out.push(path('M' + (x(i) - 4) + ' 8l8 8m0 -8l-8 8', 1.8));
      else if (f === '0') out.push('<circle cx="' + x(i) + '" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="1.6"/>');
      else out.push('<circle cx="' + x(i) + '" cy="' + (top + f * 18 - 9) + '" r="6.2" fill="currentColor"/>');
    });
    const say = [...shape].map(f => f === 'x' ? 'not played' : f === '0' ? 'open' : 'fret ' + f).join(', ');
    return '<svg class="in-chord" viewBox="0 0 ' + (right + 18) + ' 104" role="img" aria-label="Chord diagram, left to right: ' + say + '">' + out.join('') + '</svg>';
  }

  return { SETS, INSTRUMENTS, NECKS, KIT, HORNS, CHORDS, CHOIR, DO, make, places, answers, answer, judge, label, clue, svg, chordSvg, chordMidis, chordNotes, move, keyName, nameOf, spell, midi, fingering };
})();
