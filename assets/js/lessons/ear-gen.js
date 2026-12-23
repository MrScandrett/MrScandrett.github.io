/* ear-gen.js — writes, plays and checks the exercises in the trainer's ear room (ear-room.js runs them).
 * Nothing here touches the page or the microphone. Needs NotationGen and RhythmGen. Tests: tests/ear-gen.test.mjs
 *
 * Melodies are scale steps counted from movable Do: 0 = Do, 1 = Re … 7 = high Do, -2 = the La below. Minor is La-based.
 * Sounds are { midi, at, length, velocity } or { click, at, accent }, in seconds.
 * Set numbers are saved in students' records and used by trainer-curriculum.mjs. Add new sets at the end.
 *   write: put down what you heard, one item at a time · choose: one question · sing: into the microphone */
window.EarGen = (() => {
  'use strict';
  const SOL = ['Do','Re','Mi','Fa','Sol','La','Ti'], LETTERS = 'CDEFGAB', SIGN = { '-1':'♭', 0:'', 1:'♯' }, mod = n => ((n % 7) + 7) % 7;
  const N = () => window.NotationGen, R = () => window.RhythmGen;
  // Key signature → the letter that is Do.
  const DO = { 0:0, 1:4, 2:1, 3:5, 4:2, '-1':3, '-2':6, '-3':2, '-4':5 };
  const SETS = [
    { title:'Do Re Mi', group:'Write the tune', kind:'write', style:'melody', low:0, high:2, count:4, keys:[0,1,-1], tip:'Sing it back in your head first. Is the next note the same, up or down?' },
    { title:'Do to Sol', group:'Write the tune', kind:'write', style:'melody', low:0, high:4, count:5, keys:[0,1,2,-1], tip:'Find the notes that feel like home (Do) and the ones that lean toward it.' },
    { title:'The whole scale', group:'Write the tune', kind:'write', style:'melody', low:0, high:7, count:6, leaps:true, keys:[0,1,2,3,-1,-2,-3], tip:'Get the first and last notes, then the shape, then fill in the middle.' },
    { title:'Minor tunes', group:'Write the tune', kind:'write', style:'melody', low:-2, high:5, count:6, leaps:true, minor:true, keys:[0,1,2,-1,-2,-3], tip:'Home is La now. The notes are the same as the major key with this signature.' },
    { title:'Tune and rhythm', group:'Write the tune', kind:'write', style:'melody', low:0, high:7, leaps:true, timed:true, keys:[0,1,2,-1,-2], tip:'Write the rhythm first, then listen again for the notes.' },
    { title:'Quarters and halves', group:'Write the rhythm', kind:'write', style:'rhythm', bars:1, cells:['q','q','h'], need:['h'], keys:['q','h'], tip:'Tap the beat with your foot. Which notes last for two taps?' },
    { title:'Eighths and rests', group:'Write the rhythm', kind:'write', style:'rhythm', bars:2, cells:['q','ee','r','h'], need:['ee','r'], keys:['e','q','h','r'], tip:'Four clicks lead in. Count 1 & 2 & 3 & 4 & as you listen.' },
    { title:'Dots and syncopation', group:'Write the rhythm', kind:'write', style:'rhythm', bars:2, cells:['q','ee','de','eqe','xe','h'], need:['de','eqe'], keys:['e','q','d','h','x','r'], tip:'Listen for notes that start between the beats.' },
    { title:'Major or minor?', group:'Chords', kind:'choose', style:'quality', pool:['maj','min'], tip:'Listen to the middle note. In a minor chord it is a half step lower.' },
    { title:'Four chord colors', group:'Chords', kind:'choose', style:'quality', pool:['maj','min','dim','aug'], tip:'Major and minor sound settled. Diminished sounds squeezed and augmented sounds stretched.' },
    { title:'Seventh chords', group:'Chords', kind:'choose', style:'quality', pool:['maj7','dom7','min7','hdim7','dim7'], tip:'Hear the three-note chord first, then how far the top note sits above it.' },
    { title:'I, IV or V?', group:'Chords', kind:'choose', style:'function', tip:'You hear the key first. I is home, IV is away from home, and V wants to go back.' },
    { title:'Write I, IV and V', group:'Chords', kind:'write', style:'chords', palette:['I','IV','V'], tip:'Follow the lowest note. It is the root of each chord.' },
    { title:'Write with ii and vi', group:'Chords', kind:'write', style:'chords', palette:['I','ii','IV','V','vi'], tip:'First ask major or minor. Only ii and vi are minor here.' },
    { title:'Cadences', group:'Chords', kind:'choose', style:'cadence', tip:'Listen to the last two chords. Does the phrase finish, pause or surprise you?' },
    { title:'First intervals', group:'Intervals', kind:'choose', style:'interval', pool:[2,4,5,7,12], tip:'Sing up the scale from the first note until you reach the second.' },
    { title:'All intervals', group:'Intervals', kind:'choose', style:'interval', pool:[1,2,3,4,5,6,7,8,9,10,11,12], ways:['up','down','together'], tip:'Is it a step, a skip or a leap? Then compare it with a tune you know.' },
    { title:'Two kinds of Do', group:'Solfège', kind:'choose', style:'names', keys:[1,2,3,4,-1,-2,-3,-4], tip:'Movable Do is the home note of the key. Fixed Do is always C.' },
    { title:'Match a note', group:'Sing', kind:'sing', style:'match', low:0, high:4, count:3, keys:[0,1,-1,2], tip:'Listen, hum it quietly, then sing and hold “loo”. Any octave is fine.' },
    { title:'Sing it back', group:'Sing', kind:'sing', style:'echo', low:0, high:4, count:4, keys:[0,1,-1,2], tip:'Hear the whole tune in your head before you start. Hold each note.' },
    { title:'Sing it before you hear it', group:'Sing', kind:'sing', style:'inside', low:0, high:7, count:4, leaps:true, keys:[0,1,2,-1,-2], tip:'Imagine how the note will sound before you open your mouth.' }
  ];
  const QUALITY = {
    maj:['Major',[0,4,7],'a major 3rd with a minor 3rd on top'], min:['Minor',[0,3,7],'a minor 3rd with a major 3rd on top'],
    dim:['Diminished',[0,3,6],'two minor 3rds, so the 5th is squeezed'], aug:['Augmented',[0,4,8],'two major 3rds, so the 5th is stretched'],
    maj7:['Major 7th',[0,4,7,11],'a major chord whose top note is a half step below the octave'], dom7:['Dominant 7th',[0,4,7,10],'a major chord with a minor 7th, which wants to move'],
    min7:['Minor 7th',[0,3,7,10],'a minor chord with a minor 7th'], hdim7:['Half-diminished 7th',[0,3,6,10],'a diminished chord with a minor 7th'],
    dim7:['Diminished 7th',[0,3,6,9],'all minor 3rds, evenly stacked']
  };
  const CHORD = { I:[0,'maj'], ii:[2,'min'], IV:[5,'maj'], V:[7,'maj'], vi:[9,'min'] };
  const CADENCE = {
    authentic:['Authentic','V to I: finished',[['I','IV','V','I'],['I','ii','V','I']]], half:['Half','ends on V: a pause, not an ending',[['I','vi','IV','V'],['I','IV','I','V']]],
    plagal:['Plagal','IV to I: the “Amen” ending',[['I','vi','IV','I'],['I','V','IV','I']]], deceptive:['Deceptive','V to vi: a surprise instead of home',[['I','IV','V','vi'],['I','ii','V','vi']]]
  };
  const INTERVAL = [, ['Minor 2nd','the theme from Jaws'], ['Major 2nd','“Happy Birthday”, from “hap-py” to “birth”'], ['Minor 3rd','“Greensleeves”'], ['Major 3rd','“When the Saints Go Marching In”'],
    ['Perfect 4th','“Here Comes the Bride”'], ['Tritone','the theme from The Simpsons'], ['Perfect 5th','“Twinkle, Twinkle, Little Star”'], ['Minor 6th','the third and fourth notes of “The Entertainer”'],
    ['Major 6th','“My Bonnie Lies Over the Ocean”'], ['Minor 7th','“Somewhere” from West Side Story'], ['Major 7th','the chorus of “Take On Me”'], ['Octave','“Over the Rainbow”']];
  const NEXT = { I:['ii','IV','V','vi','IV','V'], ii:['V'], IV:['I','V','V','ii'], V:['I','I','vi'], vi:['ii','IV'] };
  const PALETTE_NAMES = { q:'quarter', h:'half', d:'dotted quarter', e:'eighth', r:'quarter rest', x:'eighth rest', H:'dotted half', w:'whole' };

  /* ---------- Pitches and their names ---------- */
  function home(key, low) { let d = 28 + DO[key]; if (low < 0) { if (d < 29) d += 7; } else if (d > 32) d -= 7; return d; }
  function pitch(piece, step) {
    const d = piece.do + step;
    return { d, a: N().keyOf(d, piece.key), clef: 'treble' };
  }
  const midi = (piece, step) => N().midi(pitch(piece, step));
  // system: 'movable' | 'fixed' | 'letters'. A dash marks the upper of two notes that share a name.
  function name(piece, step, system) {
    const p = pitch(piece, step), l = mod(p.d), high = step - (piece.low ?? 0) >= 7 ? '′' : '';
    return (system === 'movable' ? SOL[mod(step)] : (system === 'fixed' ? SOL[l] : LETTERS[l]) + SIGN[p.a]) + high;
  }
  const keyName = piece => { const p = pitch(piece, piece.minor ? -2 : 0); return LETTERS[mod(p.d)] + SIGN[p.a] + (piece.minor ? ' minor' : ' major'); };

  /* ---------- Writing exercises ---------- */
  function make(which, { random = Math.random } = {}) {
    const set = SETS[which], pick = list => list[Math.floor(random() * list.length)];
    const shuffle = list => { list = [...list]; for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
    const made = { melody, rhythm, chords, quality, function: roman, cadence, interval, names, match: sing, echo: sing, inside: sing }[set.style]();
    return { set: which, kind: set.kind, style: set.style, tip: set.tip, ...made };

    function tune(count) {
      const { low, high } = set, tonic = set.minor ? [-2, 5] : [0, 7], rest = [tonic, set.minor ? [0, 2] : [2, 4]].flat().filter(s => s >= low && s <= high);
      for (;;) {
        const out = [pick(rest)];
        while (out.length < count) {
          const from = out.at(-1), leap = set.leaps && random() < .25;
          // Leaps land on notes of the home chord, where the ear can check them.
          const options = leap ? rest.filter(s => Math.abs(s - from) > 2) : [-1,-1,1,1,-2,2].map(x => from + x).filter(s => s >= low && s <= high);
          out.push(pick(options.length ? options : [from + (from > low ? -1 : 1)]));
        }
        if (new Set(out).size > Math.min(2, high - low - 1) && (count < 5 || tonic.includes(out.at(-1)))) return out;
      }
    }
    function keyed() { const key = pick(set.keys); return { key, minor: Boolean(set.minor), low: set.low, high: set.high, do: home(key, set.low) }; }
    function melody() {
      const piece = keyed();
      let bars = null;
      if (set.timed) {
        // The last bar ends on a long note, as tunes do.
        do bars = [pick(['qqqq','hqq','qqh','deqq','qqde','deh']), pick(['qqh','deh','qH'])]; while (bars.join('').length < 5);
      }
      const target = tune(bars ? bars.join('').length : set.count);
      return { ...piece, target, bars, given: 1, choices: Array.from({ length: set.high - set.low + 1 }, (_, i) => set.low + i) };
    }
    function bar(cells) {
      const slots = Array(4).fill(null);
      const put = cell => {
        const span = R().TICKS && [...cell].reduce((n, k) => n + R().TICKS[k], 0) / 12;
        const at = [0,1,2,3].filter(i => (span === 1 || i % 2 === 0) && slots.slice(i, i + span).length === span && slots.slice(i, i + span).every(s => s === null));
        return { span, at };
      };
      return { slots, put, fill(cell, spots) { const { span, at } = put(cell), ok = at.filter(spots); if (!ok.length) return false; const i = pick(ok); slots[i] = cell; for (let k = 1; k < span; k++) slots[i + k] = ''; return true; },
        finish(first, last) {
          for (let i = 0; i < 4; i++) if (slots[i] === null) {
            const fit = cells.filter(c => put(c).at.includes(i) && !(first && !i && 'rx'.includes(c[0])) && !(last && i === 3 && c === 'r'));
            const cell = pick(fit); slots[i] = cell; for (let k = 1; k < put(cell).span; k++) slots[i + k] = '';
          }
          return slots.filter(Boolean).join('');
        } };
    }
    function rhythm() {
      const wanted = pick(set.need), where = Math.floor(random() * set.bars);
      const bars = Array.from({ length: set.bars }, (_, b) => {
        const made = bar(set.cells), first = !b, last = b === set.bars - 1;
        if (b === where) made.fill(wanted, i => !(wanted === 'r' && ((first && !i) || (last && i === 3))));
        return made.finish(first, last);
      });
      return { bars, choices: set.keys };
    }
    function chords() {
      const target = ['I'];
      while (target.length < 5) {
        const options = NEXT[target.at(-1)].filter(c => set.palette.includes(c) && (target.length < 4 || c !== 'ii' && c !== 'IV'));
        if (!options.length) { target.length = 1; continue; }
        target.push(pick(options));
      }
      return { ...tonal(), target, given: 1, choices: set.palette };
    }
    function tonal() { const key = pick([0,1,2,3,-1,-2,-3]); return { key, low: 0, do: home(key, 0) }; }
    function quality() {
      const id = pick(set.pool), root = 52 + Math.floor(random() * 10), notes = QUALITY[id][1].map(i => root + i);
      return { prompt: 'Which chord is it?', correct: id, choices: set.pool.map(id => ({ id, label: QUALITY[id][0] })), why: QUALITY[id][0] + ': ' + QUALITY[id][2] + '.',
        sounds: [...block(notes, 0, 1.1), ...notes.map((m, i) => ({ midi: m, at: 1.4 + i * .4, length: .4, velocity: .6 })), ...block(notes, 1.6 + notes.length * .4, 1.6)] };
    }
    function roman() {
      const t = tonal(), id = pick(['I','IV','V']), lead = progression({ ...t, target: ['I','IV','V','I'] });
      const why = { I: 'I is home. Nothing needs to move.', IV: 'IV has moved away from home, but it isn’t pulling back.', V: 'V holds the leading tone, Ti, which pulls up to Do.' }[id];
      return { ...t, prompt: 'After the key, you hear one more chord. Which is it?', correct: id, choices: ['I','IV','V'].map(id => ({ id, label: id })), why,
        sounds: [...lead, ...progression({ ...t, target: [id] }).map(s => ({ ...s, at: s.at + 4, length: 1.6 }))] };
    }
    function cadence() {
      const t = tonal(), id = pick(Object.keys(CADENCE)), target = pick(CADENCE[id][2]);
      return { ...t, target, prompt: 'How does the phrase end?', correct: id, choices: Object.entries(CADENCE).map(([id, c]) => ({ id, label: c[0], sub: c[1] })),
        why: CADENCE[id][0] + ' cadence. The chords were ' + target.join(', ') + '.', sounds: progression({ ...t, target }) };
    }
    function interval() {
      const size = pick(set.pool), way = pick(set.ways || ['up']), low = 53 + Math.floor(random() * 10), pair = way === 'down' ? [low + size, low] : [low, low + size];
      const others = shuffle(set.pool.filter(x => x !== size)).sort((a, b) => Math.abs(a - size) - Math.abs(b - size));
      const picks = [size, ...(set.pool.length > 6 ? others.slice(0, 3) : others)].sort((a, b) => a - b);
      const [label, song] = INTERVAL[size];
      return { prompt: way === 'together' ? 'How far apart are the two notes?' : 'How far ' + way + ' does it go?', correct: String(size), way,
        choices: picks.map(s => ({ id: String(s), label: INTERVAL[s][0] })), why: label + ', ' + size + (size === 1 ? ' half step.' : ' half steps.') + (way === 'up' ? ' It starts like ' + song + '.' : ''),
        sounds: way === 'together' ? [...block(pair, 0, 1.4), ...pair.map((m, i) => ({ midi: m, at: 1.7 + i * .6, length: .6, velocity: .6 }))] : pair.map((m, i) => ({ midi: m, at: i * .75, length: i ? 1.2 : .75, velocity: .65 })) };
    }
    function names() {
      const t = { ...keyed(), low: 0 }, step = Math.floor(random() * 7), ask = pick(['movable','fixed']), other = ask === 'movable' ? 'fixed' : 'movable';
      const right = name(t, step, ask), pool = Array.from({ length: 7 }, (_, s) => name(t, s, ask));
      // The name from the other system is always there to be tempted by.
      const lure = pool.find(n => n.replace(/[♯♭]/, '') === name(t, step, other).replace(/[♯♭]/, ''));
      const picks = [...new Set([right, lure, ...shuffle(pool)])].slice(0, 4), choices = pool.filter(n => picks.includes(n));
      return { ...t, notes: [pitch(t, step)], prompt: 'What is this note in ' + ask + ' Do?', correct: right, choices: choices.map(id => ({ id, label: id })), quiet: true,
        why: 'The key is ' + keyName(t) + ', so movable Do is ' + name(t, 0, 'letters') + ' and this note is ' + name(t, step, 'movable') + '. In fixed Do, ' + name(t, step, 'letters') + ' is ' + name(t, step, 'fixed') + ' in every key.',
        sounds: [...block(triad(t), 0, 1.1), { midi: midi(t, step), at: 1.4, length: 1.2, velocity: .7 }] };
    }
    function sing() {
      const piece = keyed(), target = tune(set.count);
      // One steady note can't be told from the same note again.
      while (target.some((s, i) => s === target[i - 1])) target.splice(0, target.length, ...tune(set.count));
      return { ...piece, target };
    }
  }

  /* ---------- Sound ---------- */
  const block = (notes, at, length, velocity = .5) => notes.map(m => ({ midi: m, at, length, velocity }));
  const triad = piece => (piece.minor ? [-2, 0, 2] : [0, 2, 4]).map(s => midi(piece, s));
  // Chords in four parts: the root in the bass, the other three moving as little as they can.
  function progression(piece) {
    const tonic = N().midi(pitch(piece, 0)) % 12;
    let last = null;
    return piece.target.flatMap((id, i) => {
      const [up, quality] = CHORD[id], root = (tonic + up) % 12, tones = QUALITY[quality][1].map(x => (root + x) % 12), options = [];
      for (let low = 57; low < 69; low++) if (tones.includes(low % 12)) {
        const v = [low];
        while (v.length < 3) { let m = v.at(-1) + 1; while (!tones.includes(m % 12)) m++; v.push(m); }
        options.push(v);
      }
      const cost = v => v.reduce((n, m, k) => n + Math.abs(m - (last ? last[k] : [60, 64, 67][k])), 0);
      last = options.reduce((a, b) => cost(b) < cost(a) ? b : a);
      return [{ midi: 41 + ((root - 41) % 12 + 12) % 12, at: i, length: .95, velocity: .7 }, ...block(last, i, .95, .45)];
    });
  }
  const BEAT = .7;
  const values = bars => bars.join('').split('').map(k => R().TICKS[k] / 12);
  // The rhythm of `bars`, on one held note or on a tune.
  function timed(bars, pitchOf, from = 0) {
    let at = 0; const out = [];
    [...bars.join('')].forEach((k, i) => {
      const beats = R().TICKS[k] / 12, m = 'rx'.includes(k) ? null : pitchOf(i);
      if (m !== null) out.push({ midi: m, at: from + at * BEAT, length: beats * BEAT * .92, velocity: .7 });
      at += beats;
    });
    return out;
  }
  const clicks = from => [0,1,2,3].map(i => ({ click: true, at: from + i * BEAT, accent: !i }));
  // Everything the Listen button plays. `answer` swaps in what a student wrote; `bare` leaves out the lead-in.
  function performance(piece, { answer, bars = piece.bars, bare = false } = {}) {
    if (piece.sounds) return piece.sounds;
    if (piece.style === 'rhythm') return [...clicks(0), ...timed(bars, () => 67, 4 * BEAT)];
    const steps = answer || piece.target;
    if (piece.style === 'chords') return progression({ ...piece, target: steps });
    const from = bare ? 0 : 1.7, lead = bare ? [] : block(triad(piece), 0, 1.3, .45);
    if (piece.bars) return [...lead, ...clicks(from), ...timed(bars, i => midi(piece, steps[i] ?? steps.at(-1)), from + 4 * BEAT)];
    return [...lead, ...steps.map((s, i) => ({ midi: midi(piece, s), at: from + i * .65, length: i === steps.length - 1 ? 1.2 : .62, velocity: .7 }))];
  }
  const homeSound = piece => [{ midi: midi(piece, piece.minor ? -2 : 0), at: 0, length: 1.2, velocity: .7 }];

  /* ---------- Checking ---------- */
  // What is happening at every tick: a new sound, a held one or silence. Two spellings that sound alike match.
  const ticks = keys => [...keys].flatMap(k => Array.from({ length: R().TICKS[k] }, (_, i) => 'rx'.includes(k) ? 'rest' : i ? 'hold' : 'start'));
  function checkRhythm(piece, entry) {
    const goal = ticks(piece.bars.join('')), mine = ticks(entry), right = [];
    for (let t = 0; t < goal.length; t += 12) right.push(goal.slice(t, t + 12).every((x, i) => x === mine[t + i]));
    const wrong = right.indexOf(false);
    // Keep what comes before the first wrong beat, so the student fixes from there.
    let keep = 0, at = 0;
    if (wrong >= 0) for (const k of entry) { at += R().TICKS[k]; if (at > wrong * 12) break; keep++; }
    return { right, hits: right.filter(Boolean).length, total: right.length, ok: wrong < 0, keep: wrong < 0 ? entry.length : keep, wrong };
  }
  function check(piece, entry) {
    const right = piece.target.map((x, i) => entry[i] === x), asked = right.slice(piece.given);
    return { right, hits: asked.filter(Boolean).length, total: asked.length, ok: asked.every(Boolean), wrong: right.indexOf(false) };
  }
  const room = (piece, entry) => piece.bars.length * 48 - ticks(entry).length;
  // A note may not cross the barline.
  const fits = (piece, entry, key) => { const used = ticks(entry).length; return used < piece.bars.length * 48 && R().TICKS[key] <= 48 - used % 48; };
  function split(piece, entry) {
    const bars = piece.bars.map(() => ''); let at = 0;
    for (const k of entry) { bars[Math.floor(at / 48)] += k; at += R().TICKS[k]; }
    return bars;
  }

  /* ---------- Singing ---------- */
  // Waits for a steady note and compares it with the target in any octave. The first steady note is the attempt; after
  // that the singer can slide until it fits. `ignore` is the note just sung, which may still be ringing.
  function listenFor(target, { hold = .4, near = 50, ignore = null } = {}) {
    let frames = [], first = null, free = ignore === null;
    const fold = (m, to) => { const d = m - to; return 100 * (d - 12 * Math.round(d / 12)); };
    return {
      get first() { return first; },
      feed({ t, midi: m, clarity }) {
        if (m === null || clarity < .8) { free = true; frames = []; return { state: 'quiet', cents: null }; }
        if (!free) { if (Math.abs(fold(m, ignore)) < 70) return { state: 'quiet', cents: null }; free = true; }
        frames.push({ t, c: fold(m, target) });
        frames = frames.filter(f => f.t >= t - hold);
        const sorted = frames.map(f => f.c).sort((a, b) => a - b), cents = sorted[sorted.length >> 1];
        const steady = frames.length > 7 && t - frames[0].t > hold * .85 && sorted.at(-2) - sorted[1] < 90;
        if (!steady) return { state: 'moving', cents };
        const ok = Math.abs(cents) <= near;
        first ??= ok;
        return { state: ok ? 'right' : 'wrong', cents };
      }
    };
  }

  /* ---------- Drawing ---------- */
  // steps: what to show at each place (undefined = still a question mark).
  function staff(piece, steps, opts = {}) {
    const beats = piece.bars && values(piece.bars), bars = piece.bars?.map(b => b.length);
    const notes = piece.target.map((_, i) => ({ ...pitch(piece, steps[i] ?? piece.target[0]), bar: bars && i >= bars[0] ? 1 : 0, beats: beats?.[i] }));
    return N().svg({ key: piece.key, notes }, { ...opts, blank: new Set(notes.map((_, i) => i).filter(i => steps[i] === undefined)) });
  }
  const rhythmSvg = (piece, entry, opts) => R().svg(R().from('4/4', split(piece, entry)), opts);
  const rhythmText = key => PALETTE_NAMES[key];
  const valuesFor = piece => piece.style === 'rhythm' ? piece.choices : ['e','q','d','h','H'];
  return { SETS, INTERVAL, valuesFor, make, pitch, midi, name, keyName, performance, homeSound, check, checkRhythm, room, fits, split, listenFor, staff, rhythmSvg, rhythmText, ticks };
})();
