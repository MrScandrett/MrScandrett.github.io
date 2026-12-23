// Writes the score entry into data/score-library.json: node scripts/score-import/sources/tchaikovsky-sugar-plum/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { right, left, inner, slurs, dynamics } from './transcription.mjs';

const file = new URL('../../../../data/score-library.json', import.meta.url), ID = 'tchaikovsky-sugar-plum-composer-piano';
const bars = list => list.map(b => '@A ' + b).join(' | ');
const entry = {
  title: 'Dance of the Sugar Plum Fairy, Op. 71a',
  subtitle: 'Pyotr Ilyich Tchaikovsky, The Nutcracker, 1892 · the composer’s own piano version · complete',
  composer: 'Pyotr Ilyich Tchaikovsky',
  keyName: 'E minor', key: 1, time: '2/4', tempo: 80, tempoText: 'Andante ma non troppo · ♩ = 80',
  instrument: 'piano', complete: true,
  sections: [
    { bar: 1, label: 'Intro', name: 'Plucked strings (bars 1–4)' },
    { bar: 5, label: 'A', name: 'The celesta tune (bars 5–20)' },
    { bar: 21, label: 'B', name: 'Hand to hand (bars 21–32)' },
    { bar: 33, label: 'Cadenza', name: 'Celesta arpeggios (bars 33–36)' },
    { bar: 37, label: 'A', name: 'The tune returns, an octave higher (bars 37–52)' }
  ],
  guide: [
    { bars: '1-4', text: 'Tiptoe music. The left hand plays low E on each beat and the right hand answers with a soft chord just after it. In the orchestra these are plucked strings. The bass never moves, but the chords slide through A♯ and D♯, so it already sounds mysterious.' },
    { bars: '5-6', text: 'The celesta’s tune enters high up: G–E–G–F♯, then D♯–E. It starts after a rest, just off the beat. Then one chord is tapped three times: short, short, long.' },
    { bars: '7-8', text: 'The top note slides down by half steps, D–C♯–C–B, one step for each group of three taps. The phrase lands on E minor, and a quick four-note slide in the left hand leads on. In the orchestra a bass clarinet plays slides like this one.' },
    { bars: '9-10', text: 'The tune’s rhythm again, starting lower. Listen to the left hand’s lowest notes walking down by half steps: A♯, A, G, F♯.' },
    { bars: '11-12', text: 'The three taps again, falling from F♯ to E to D♯, and a stop on B major. B is the chord that points back home to E minor.' },
    { bars: '13-16', text: 'The first four bars of the tune return, note for note in the right hand. This time the slide in the left hand starts higher and falls to C♯.' },
    { bars: '17-19', text: 'A sequence: one short idea played three times, each time a step lower (its top note starts on E, then D, then C). The left hand slides down to meet it every time.' },
    { bars: '20', text: 'A quick upward ripple on a B major chord, B–D♯–F♯–B, falls to E and then a sudden, accented B.' },
    { bars: '21-22', text: 'A new idea. The two hands take turns, left then right, with the same chord an octave apart. Play them evenly and they sound like one fast instrument. The top notes climb C♯–D♯–E–F♯–G, then turn back.' },
    { bars: '23-24', text: 'Both hands drop low. The right hand murmurs in triplets, three notes in the time of two, while the left hand leans from D♯ into E and then from C♯ into D. The accented B wakes it up.' },
    { bars: '25-28', text: 'Bars 21–24 again, note for note.' },
    { bars: '29-30', text: 'The climbing chords get shorter, and an accented B cuts each climb off. Bar 30 starts one step higher than bar 29.' },
    { bars: '31-32', text: 'Higher again and getting louder, over a held B, until a B major chord. Then the first arpeggio sweeps up. An arpeggio is a chord played one note at a time.' },
    { bars: '33-34', text: 'The celesta’s cadenza, a showy solo. Each sweep starts in the left hand and finishes in the right, an octave higher. Follow only the last note of each sweep: B–C–B–E, then D♯–E–D♯–G.' },
    { bars: '35-36', text: 'The sweeps reach a high C and settle on B. The first and third sweeps of bar 35 have six notes instead of eight. A soft slide in the bass leads back to the tune.' },
    { bars: '37-40', text: 'The tune returns an octave higher, as quiet as a music box. The left-hand chords are fuller than they were in bars 5–8.' },
    { bars: '41-44', text: 'The answering phrase, also an octave higher, with a crescendo (getting louder). The bass still walks down A♯–A–G–F♯.' },
    { bars: '45-48', text: 'The first phrase once more. Now both hands play high, so there is no deep bass at all and the music seems to float.' },
    { bars: '49-51', text: 'The falling sequence from bars 17–19, an octave higher in both hands: top notes starting on E, D and C.' },
    { bars: '52', text: 'A last little run, E–F♯–G–A, up to a B major chord and a silence with a pause sign. In this piano version the dance stops on B major instead of going home to E minor, so it ends like an unanswered question.' }
  ],
  dynamics: [dynamics],
  staves: [
    { clef: 'treble', label: 'Right hand', instrument: 'piano', voices: [{ notes: bars(right), slurs: slurs.right }] },
    { clef: 'bass', label: 'Left hand', instrument: 'piano', voices: [
      { notes: left.map((b, i) => (i === 30 || i === 31 ? '@U ' : '@A ') + b).join(' | '), slurs: slurs.left },
      { notes: inner.map(b => '@D ' + b).join(' | ') }] }
  ],
  source: {
    label: 'Tchaikovsky’s own piano arrangement, P. Jurgenson, Moscow, 1892 (Rahter reprint, IMSLP #57454), transcribed for this site and checked against a second edition',
    license: 'Public domain',
    url: 'https://imslp.org/wiki/The_Nutcracker_(suite),_Op.71a_(Tchaikovsky,_Pyotr)',
    full: '/assets/scores/tchaikovsky/sugar-plum-fairy-composer-piano-1892.pdf',
    fullLabel: 'Complete printed score, 1892 edition (PDF)'
  }
};

// Only this entry changes; the rest of the file keeps its exact text.
let text = readFileSync(file, 'utf8');
const block = `    ${JSON.stringify(ID)}: ` + JSON.stringify(entry, null, 2).replace(/\n/g, '\n    ') + ',\n';
const old = text.indexOf(`    ${JSON.stringify(ID)}: {\n`), before = '    "tchaikovsky-waltz-flowers": {\n';
if (old >= 0) text = text.slice(0, old) + text.slice(text.indexOf('\n    },\n', old) + 8);
if (text.split(before).length !== 2) throw new Error('cannot find where the entry goes');
text = text.replace(before, () => block + before);
JSON.parse(text);
writeFileSync(file, text);
console.log(`${ID}: ${right.length} bars written`);
