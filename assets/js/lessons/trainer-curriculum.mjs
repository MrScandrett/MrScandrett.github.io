// The Sheet Music Trainer's PreK–12 curriculum: skills, prerequisites, placement and "what next".
// Pure data and logic (no DOM). trainer-path.mjs draws it. Tests: tests/trainer-curriculum.test.mjs
//
// Two kinds of evidence. Skills practised in the trainer are measured (drill / rhythm / sight).
// Skills a screen can't judge (singing, composing) are self-checked, and those that also exist in the
// site-wide Music skill map (music-curriculum.mjs) share its ids and its saved ratings.
import { skills as musicMap } from '../music-curriculum.mjs';

export const GRADES = ['PreK','K','1','2','3','4','5','6','7','8','9','10','11','12'];
export const gradeName = g => g > 1 ? 'Grade ' + GRADES[g] : g === 1 ? 'Kindergarten' : 'PreK';
export const GRADE_FOCUS = [
  'Sound, color, movement and desk bells',
  'High and low pitches, steady pulse',
  'Musical alphabet, lines and spaces',
  'Steps, skips, basic rhythms and melodies',
  'Independent treble-clef reading',
  'Bass clef, dotted rhythms and accidentals',
  'Grand staff, meter and key signatures',
  'Intervals, scales and triads',
  'Minor keys, syncopation and dictation',
  'Harmony, transposition and cadences',
  'Independent voices and compound meter',
  'Seventh chords, inversions and modes',
  'Voice leading, score analysis and arrangement',
  'Advanced reading, composition and interpretation'
];
export const STRANDS = {
  pitch: 'Pitch literacy',
  rhythm: 'Rhythmic literacy',
  aural: 'Aural comprehension',
  harmony: 'Harmonic understanding',
  performance: 'Performance fluency',
  creative: 'Creative expression'
};
const LEVEL_IDS = ['prek','k2','g35','g68','g912','college'];

export const skills = {};
const G = label => GRADES.indexOf(String(label));
function add(id, grade, strand, title, requires, practice) {
  skills[id] = { id, grade: G(grade), strand, title, requires, practice };
}
// `set` narrows the trainer level's own settings (LEVELS in sheet-music-trainer.js) to this one skill.
const drill = (name, level, set = {}) => ({ kind: 'drill', drill: name, level, set });
// `set` is an index into SETS in rhythm-gen.js. `bars` asks for exercises at least that long (4 or 8).
const rhythm = (set, mode, bars) => ({ kind: 'rhythm', set, mode, bars });
// `set` is an index into SETS in notation-gen.js: whole lines to read (`pace` = notes a minute), or signs to work out.
const line = (set, pace) => ({ kind: 'notation', mode: 'read', set, pace });
const mark = set => ({ kind: 'notation', mode: 'mark', set });
// `set` is an index into GAMES in bell-games.js. `need` = rounds to show it: whole tunes to read count for more than one tap.
const bells = (set, need = 5) => ({ kind: 'bells', mode: 'bell', set, need });
// `set` is an index into SETS in ear-gen.js. `need`: 8 single questions, or fewer when each round is several notes, beats or chords.
const hear = (set, need = 8) => ({ kind: 'ear', mode: 'hear', set, need });
// `set` is an index into SETS in inst-gen.js: a line answered on the instrument, or (need 8) single questions.
const play = (set, need = 3) => ({ kind: 'inst', mode: 'inst', set, need });
const sight = level => ({ kind: 'sight', level });
const map = id => ({ kind: 'self', page: musicMap[id].page, task: musicMap[id].task, check: musicMap[id].check, map: true });
const self = (page, task, check) => ({ kind: 'self', page, task, check });
const plain = { accProb: 0, colors: false };

/* PreK */
add('bell-names','PreK','pitch','Match a bell to its note',[],drill('note-id',0));
add('higher-lower','PreK','aural','Tell higher, lower and same',[],drill('interval-id',0));
add('pulse','PreK','rhythm','Keep a steady beat',[],map('pulse'));
add('bell-stairs','PreK','aural','Follow a tune up or down',['higher-lower'],drill('scale-id',0));
add('bell-tune','PreK','creative','Make up a bell tune',[],self('lessons/music/theory/sheet-music-trainer.html#bells',
  'Choose three bells. Play them in an order you like, then play the same tune again.',
  'I played my tune twice the same way.'));
add('hear-high','PreK','aural','Hear high and low',[],bells(0));
add('loud-soft','PreK','aural','Hear loud and soft',[],bells(1));
add('fast-slow','PreK','rhythm','Hear fast and slow',[],bells(2));
add('bell-copy','PreK','performance','Copy a bell tune',[],bells(6));
add('color-bells','PreK','pitch','Ring colored bells in order',['bell-names'],bells(11,3));

/* Kindergarten */
add('bell-place','K','pitch','Put a bell on the staff',['bell-names'],drill('note-build',0));
add('bell-climb','K','pitch','Build the Do-to-Sol staircase',['bell-place','bell-stairs'],drill('scale-build',0));
add('echo','K','rhythm','Echo a rhythm',['pulse'],map('echo'));
add('direction','K','aural','Hear pitch direction',['higher-lower'],map('direction'));
add('one-or-many','K','harmony','Count notes that sound together',['bell-names'],drill('chord-id',0));
add('same-different','K','aural','Tell if two tunes are the same',['hear-high'],bells(3));
add('tune-shape','K','aural','Hear a tune climb, fall or stay level',['hear-high'],bells(4));
add('which-bell','K','aural','Find a bell by ear',['bell-names','hear-high'],bells(5));
add('bell-pattern','K','creative','Finish a bell pattern',['bell-names'],bells(8));
add('picture-rhythm','K','rhythm','Match a rhythm to its pictures',['fast-slow'],bells(9));
add('picture-tap','K','rhythm','Tap a picture rhythm',['picture-rhythm','pulse'],bells(10));
add('color-notes','K','pitch','Read colored notes on the staff',['color-bells'],bells(12,3));

/* Grade 1 */
add('treble-names','1','pitch','Name notes on lines and spaces',['bell-names'],drill('note-id',1));
add('treble-place','1','pitch','Write notes on lines and spaces',['treble-names','bell-place'],drill('note-build',1));
add('fading-colors','1','pitch','Read while the colors fade',['color-notes'],bells(13,3));
add('black-notes','1','pitch','Read a bell tune in black notes',['fading-colors','treble-names'],bells(14,3));
add('copy-by-ear','1','aural','Copy a bell tune by ear',['bell-copy','which-bell'],bells(7));
add('quarter-half-fill','1','rhythm','Fill a bar with quarters and halves',['pulse'],rhythm(0,'fill'));
add('quarter-half-tap','1','rhythm','Tap quarters and halves',['pulse'],rhythm(0,'tap'));
add('melody','1','aural','Sing a short melody',['direction','echo'],map('melody'));
add('sight-one','1','performance','Read and play a single note',['treble-names'],sight(0));

/* Grade 2 */
add('steps-skips','2','pitch','Read steps and skips',['treble-names'],drill('interval-id',1));
add('steps-skips-write','2','pitch','Write steps and skips',['steps-skips','treble-place'],drill('interval-build',1));
add('rests','2','rhythm','Count through silence',['echo'],map('rests'));
add('eighths-tap','2','rhythm','Tap eighths and rests',['quarter-half-tap','rests'],rhythm(1,'tap'));
add('rhythm-ear-1','2','aural','Recognize a quarter-and-half rhythm',['quarter-half-tap'],rhythm(0,'ear'));
add('match','2','aural','Match a pitch',['direction'],map('match'));
add('sing-note','2','aural','Sing a note you hear',['direction'],hear(18,3));
add('first-chords','2','harmony','Read C, F and G chords',['treble-names','one-or-many'],drill('chord-id',1));
add('sight-steps','2','performance','Play steps, skips and repeats',['sight-one','steps-skips'],sight(1));
add('rhythm-invent','2','creative','Invent a four-beat rhythm',['quarter-half-fill','rests'],self('lessons/music/theory/rhythm-values.html',
  'Write one 4-beat bar with quarters, eighths and one rest. Clap it, then ask someone else to clap it from your notation.',
  'Another person clapped my rhythm the way I meant it.'));

/* Grade 3 */
add('treble-fluent','3','pitch','Read treble clef without color',['steps-skips'],drill('note-id',2,{ clefs:['treble'], ...plain }));
add('treble-write','3','pitch','Write treble clef from memory',['treble-fluent','treble-place'],drill('note-build',2,{ clefs:['treble'], ...plain }));
add('treble-line','3','pitch','Read a treble line by interval',['steps-skips','treble-fluent'],line(2));
add('dynamics','3','performance','Know soft, loud and in between',['treble-names'],mark(10));
add('eighths-fill','3','rhythm','Complete bars with eighths and rests',['eighths-tap','quarter-half-fill'],rhythm(1,'fill'));
add('four-bars','3','rhythm','Keep going for four bars',['eighths-tap'],rhythm(1,'tap',4));
add('tap','3','aural','Tap a rhythm from memory',['echo'],map('tap'));
add('dictate-three','3','aural','Write down Do, Re and Mi',['melody','steps-skips-write'],hear(0,4));
add('rhythm-write-1','3','aural','Write quarters and halves by ear',['rhythm-ear-1','quarter-half-fill'],hear(5,4));
add('major-minor-scale','3','harmony','Tell C major from A minor',['treble-names','melody'],drill('scale-id',1));
add('sight-four-bars','3','performance','Play a four-bar melody',['sight-steps','treble-fluent','quarter-half-tap'],sight(2));
add('song','3','performance','Learn a tune by ear',['melody'],map('song'));

/* Grade 4 */
add('bass-names','4','pitch','Read bass-clef notes',['treble-fluent'],drill('note-id',2,{ clefs:['bass'], ...plain }));
add('bass-write','4','pitch','Write bass-clef notes',['bass-names','treble-write'],drill('note-build',2,{ clefs:['bass'], ...plain }));
add('landmarks','4','pitch','Know five landmark notes on sight',['treble-fluent'],line(0));
add('near-landmarks','4','pitch','Read outward from a landmark',['landmarks','bass-names'],line(1));
add('bass-line','4','pitch','Read a bass line by interval',['bass-names','treble-line'],line(3));
add('articulation','4','performance','Read staccato, accents, slurs and ties',['dynamics'],mark(11));
add('accidentals','4','pitch','Read sharps and flats',['treble-fluent'],drill('note-id',2,{ clefs:['treble'], accProb:.7, colors:false }));
add('interval-numbers','4','pitch','Count intervals up to an octave',['steps-skips','treble-fluent'],drill('interval-id',2,{ colors:false }));
add('dots-ties-tap','4','rhythm','Tap dots and ties',['eighths-tap'],rhythm(2,'tap'));
add('rhythm-ear-2','4','aural','Recognize eighths and rests by ear',['rhythm-ear-1','eighths-tap'],rhythm(1,'ear'));
add('dictate-five','4','aural','Write a tune from Do to Sol',['dictate-three'],hear(1,3));
add('sing-back','4','aural','Sing a short tune back',['sing-note','dictate-three'],hear(19,3));
add('major-minor-ear','4','aural','Hear major and minor chords',['first-chords','major-minor-scale'],hear(8));
add('sight-songs','4','performance','Play children’s songs at sight',['sight-four-bars'],sight(3));
add('sight-phrases','4','performance','Read a new phrase in 2/4, 3/4 or 4/4',['sight-four-bars','treble-line'],sight(8));
add('melody-write','4','creative','Write a four-bar melody',['sight-four-bars','rhythm-invent'],self('music-lab.html',
  'Write four bars that start and end on C. Move mostly by step and use exactly one skip larger than a third.',
  'I can sing my melody and point to the skip.'));

/* Grade 5 */
add('both-clefs','5','pitch','Switch between treble and bass',['bass-names','accidentals'],drill('note-id',2,{ colors:false }));
add('grand-line','5','pitch','Read across the grand staff',['both-clefs','near-landmarks','bass-line'],line(4));
add('accidental-rules','5','pitch','Follow an accidental to the barline',['accidentals'],mark(8));
add('key-count','5','harmony','Count sharps and flats in a signature',['accidentals'],drill('key-id',2));
add('key-write','5','harmony','Write signatures in order',['key-count'],drill('key-build',2));
add('scale-write','5','harmony','Build major and minor scales',['major-minor-scale','accidentals'],drill('scale-build',2,{ colors:false }));
add('compound-tap','5','rhythm','Feel 6/8 in two',['dots-ties-tap'],rhythm(4,'tap'));
add('changing-meters','5','rhythm','Keep the beat when the meter changes',['dots-ties-tap','four-bars'],rhythm(7,'tap'));
add('interval','5','aural','Recognize intervals by ear',['direction','match'],map('interval'));
add('interval-ear','5','aural','Name five intervals by ear',['interval'],hear(15));
add('rhythm-write-2','5','aural','Write eighths and rests by ear',['rhythm-write-1','rhythm-ear-2'],hear(6,3));
add('home-away','5','harmony','Hear I, IV and V',['major-minor-ear'],hear(11));
add('sight-grand','5','performance','Play from the grand staff',['sight-songs','both-clefs'],sight(4));

/* Grade 6 */
add('interval-quality','6','harmony','Name major, minor and perfect intervals',['interval-numbers','scale-write'],drill('interval-id',3));
add('major-keys','6','harmony','Name the major key',['key-write'],drill('key-id',3));
add('scale-types','6','harmony','Recognize major, minor and pentatonic scales',['scale-write'],drill('scale-id',3,{ scaleSet:['major','minor','majpent','minpent'] }));
add('triads','6','harmony','Read major and minor triads',['first-chords','interval-quality'],drill('chord-id',3,{ chordTypes:['maj','min'] }));
add('two-ledgers','6','pitch','Read two ledger lines',['both-clefs'],drill('note-id',3,{ accProb:0 }));
add('key-accidentals','6','pitch','Combine accidentals with a key signature',['accidental-rules','key-count'],mark(9));
add('triplets-tap','6','rhythm','Tap triplets',['dots-ties-tap'],rhythm(5,'tap'));
add('barline-ties','6','rhythm','Hold ties across the barline',['dots-ties-tap'],rhythm(8,'tap'));
add('quality','6','aural','Hear chord color',['interval'],map('quality'));
add('two-dos','6','aural','Use movable and fixed Do',['dictate-five','major-keys'],hear(17));
add('sight-steady','6','performance','Play a tune over a steady bass',['sight-grand','grand-line'],sight(13));
add('dictate-scale','6','aural','Write a tune across the scale',['dictate-five','interval-ear'],hear(2,3));
add('sing-inside','6','aural','Sing a note before you hear it',['sing-back'],hear(20,3));
add('variation','6','creative','Write an answering phrase',['song','rests','melody-write'],map('variation'));

/* Grade 7 */
add('minor-forms','7','harmony','Tell the three minor scales apart',['scale-types'],drill('scale-id',3,{ scaleSet:['major','minor','harm','mel'] }));
add('grand-pace','7','pitch','Read the grand staff at 30 notes a minute',['grand-line'],line(4,30));
add('minor-keys','7','harmony','Name major and minor keys',['major-keys'],drill('key-id',4,{ keyMax:4 }));
add('triad-write','7','harmony','Build triads',['triads'],drill('chord-build',3,{ chordTypes:['maj','min'] }));
add('syncopation-tap','7','rhythm','Tap syncopation',['dots-ties-tap'],rhythm(3,'tap'));
add('syncopation-ear','7','aural','Recognize syncopation by ear',['rhythm-ear-2','syncopation-tap'],rhythm(3,'ear'));
add('dictation','7','aural','Rebuild a melody',['match','melody'],map('dictation'));
add('dictate-minor','7','aural','Write a minor tune by ear',['dictate-scale','minor-keys'],hear(3,3));
add('rhythm-write-3','7','aural','Write dots and syncopation by ear',['rhythm-write-2','syncopation-ear'],hear(7,3));
add('sight-classical','7','performance','Play classical excerpts at sight',['sight-songs','dots-ties-tap'],sight(6));
add('sight-minor','7','performance','Read new phrases in minor',['sight-phrases','minor-forms'],sight(9));
add('sight-expressive','7','performance','Read notes and expression together',['sight-phrases','articulation','dots-ties-tap'],sight(10));

/* Grade 8 */
add('interval-write','8','harmony','Build intervals by quality',['interval-quality'],drill('interval-build',3));
add('triad-qualities','8','harmony','Read all four triad qualities',['triads'],drill('chord-id',3));
add('all-keys','8','harmony','Name all major and minor keys',['minor-keys'],drill('key-id',4));
add('progression','8','aural','Recognize a progression',['quality'],map('progression'));
add('chord-colors','8','aural','Hear four chord colors',['major-minor-ear','quality','triad-qualities'],hear(9));
add('chord-dictation','8','harmony','Write I, IV and V by ear',['home-away','progression'],hear(12,3));
add('interval-ear-all','8','aural','Name every interval by ear',['interval-ear','interval-quality'],hear(16,10));
add('cadence','8','harmony','Hear the pull toward home',['progression','pulse'],map('cadence'));
add('sight-turns','8','performance','Pass the tune between the hands',['sight-steady','sight-expressive'],sight(14));
add('transpose','8','harmony','Move a progression to a new key',['cadence','major-keys'],map('transpose'));
add('sixteenths-tap','8','rhythm','Tap sixteenths',['syncopation-tap'],rhythm(6,'tap'));

/* Grade 9 */
add('three-ledgers','9','pitch','Read three ledger lines',['two-ledgers','accidentals'],drill('note-id',4));
add('altered-intervals','9','harmony','Name augmented and diminished intervals',['interval-write'],drill('interval-id',4));
add('compound-ear','9','aural','Recognize 6/8 rhythms by ear',['compound-tap','rhythm-ear-2'],rhythm(4,'ear'));
add('missing','9','aural','Hear a silent note',['dictation','tap'],map('missing'));
add('dictate-rhythm','9','aural','Write a tune and its rhythm',['dictate-scale','rhythm-write-2'],hear(4,3));
add('cadence-ear','9','harmony','Name four cadences by ear',['chord-dictation','cadence'],hear(14));
add('sight-voices','9','performance','Play two independent voices',['sight-grand','sight-classical'],sight(5));
add('sight-compound','9','performance','Read new music in 6/8 and 9/8',['sight-phrases','compound-tap'],sight(11));
add('polyrhythm','9','rhythm','Tap three against two',['triplets-tap','compound-tap'],rhythm(12,'tap'));
add('compound-long','9','rhythm','Feel 9/8 and 12/8',['compound-tap'],rhythm(9,'tap'));
add('harmonize','9','creative','Harmonize a melody',['variation','cadence'],self('lessons/music/theory/fake-book.html',
  'Choose an eight-bar tune. Cover the chords. Pick I, IV or V for each bar from its strong-beat notes, then compare with the printed chords.',
  'I can explain one bar where my chord differed from the printed one.'));

/* Grade 10 */
add('sevenths','10','harmony','Read seventh chords',['triad-qualities'],drill('chord-id',4,{ chordTypes:['maj7','dom7','min7','hdim7','dim7'], chordInv:false }));
add('inversions','10','harmony','Read triads in inversion',['triad-qualities'],drill('chord-id',4,{ chordTypes:['maj','min'] }));
add('mode-names','10','harmony','Recognize the seven modes',['minor-forms','all-keys'],drill('scale-id',4,{ scaleSet:['major','dor','phr','lyd','mix','minor','loc'] }));
add('chord-dictation-2','10','harmony','Write progressions with ii and vi',['chord-dictation','chord-colors'],hear(13,3));
add('modes','10','aural','Compare two modes by ear',['transpose','mode-names'],map('modes'));
add('triplet-ear','10','aural','Recognize triplets by ear',['triplets-tap','compound-ear'],rhythm(5,'ear'));
add('sixteenths-fill','10','rhythm','Complete bars with sixteenths',['sixteenths-tap'],rhythm(6,'fill'));
add('hemiola','10','rhythm','Switch between 3/4 and 6/8',['compound-long','changing-meters'],rhythm(11,'tap'));
add('odd-meters','10','rhythm','Tap 5/8, 7/8 and 5/4',['compound-long','changing-meters'],rhythm(10,'tap'));
add('sight-syncopated','10','performance','Play syncopation over a moving bass',['sight-voices','syncopation-tap'],sight(7));
add('sight-meters','11','performance','Read odd and changing meters',['sight-compound','sight-expressive','odd-meters'],sight(12));
add('sight-canon','11','performance','Play a tune against itself',['sight-turns','sight-voices'],sight(15));

/* Grade 11 */
add('alto-clef','11','pitch','Read alto clef',['three-ledgers'],drill('note-id',5,{ clefs:['alto'], accProb:0, dbl:false }));
add('alto-line','11','pitch','Read an alto-clef line by interval',['alto-clef','grand-line'],line(5));
add('tenor-line','11','pitch','Read a tenor-clef line',['alto-line'],line(6));
add('sevenths-write','11','harmony','Build seventh chords in inversion',['sevenths','inversions','triad-write'],drill('chord-build',4,{ chordTypes:['maj7','dom7','min7'] }));
add('voice','11','harmony','Move one voice at a time',['transpose','inversions'],map('voice'));
add('timbre','11','aural','Distinguish instruments in a score',['melody'],map('timbre'));
add('form','11','aural','Find a returning theme',['melody','timbre'],map('form'));
add('sevenths-ear','11','aural','Hear seventh chords',['chord-colors','sevenths'],hear(10,10));
add('sixteenths-ear','11','aural','Recognize sixteenths by ear',['sixteenths-tap','triplet-ear'],rhythm(6,'ear'));
add('four-three','11','rhythm','Tap four against three',['polyrhythm','sixteenths-tap'],rhythm(13,'tap'));
add('arrange','11','creative','Arrange a short piece',['variation','cadence','form','harmonize'],map('arrange'));

/* Grade 12 */
add('three-clefs','12','pitch','Read three clefs with double accidentals',['alto-clef'],drill('note-id',5));
add('clef-changes','12','pitch','Keep reading when the clef changes',['tenor-line'],line(7));
add('compound-intervals','12','harmony','Name compound intervals',['altered-intervals'],drill('interval-id',5));
add('extended-chords','12','harmony','Read the full chord vocabulary',['sevenths-write'],drill('chord-id',5));
add('mixed-rhythm','12','rhythm','Read eight bars of mixed rhythm',['sixteenths-fill','polyrhythm','barline-ties'],rhythm(14,'tap',8));
add('interpret','12','performance','Prepare and defend an interpretation',['sight-syncopated','form'],self('practice-room.html',
  'Choose a short piece. Mark its phrases, cadences and climax. Perform it twice with two different choices of tempo or dynamics.',
  'I can say which version I prefer and point to the evidence in the score.'));
add('compose','12','creative','Compose a piece that changes key',['arrange','voice','transpose'],self('music-lab.html',
  'Write 16 bars in two sections. Move to a related key in the second section and return home with a cadence.',
  'A listener heard the change of key and the return.'));

/* ---------- Instrument pathways ----------
   A learner picks one instrument (or none). Its skills join the path in their grades; the others stay out of sight.
   `also` names main-path skills that matter most to that player. */
export const TRACKS = {
  piano: { name: 'Piano', also: ['sight-grand','sight-steady','sight-turns','sight-canon'] },
  guitar: { name: 'Guitar', also: ['sight-phrases','syncopation-tap','chord-dictation'] },
  ukulele: { name: 'Ukulele', also: ['sight-songs','home-away','chord-dictation'] },
  violin: { name: 'Violin', also: ['articulation','match','sight-expressive'] },
  sax: { name: 'Saxophone', also: ['articulation','sight-phrases','sight-expressive'] },
  drums: { name: 'Drums', also: ['dots-ties-tap','triplets-tap','sixteenths-tap','polyrhythm','odd-meters'] },
  voice: { name: 'Voice', also: ['sing-note','sing-back','two-dos','sing-inside'] }
};
let track = '';
const own = (id, grade, title, requires, practice) => { add(id, grade, 'performance', title, requires, practice); skills[id].track = track; };

track = 'piano';
own('piano','1','Control your touch',['pulse'],map('piano'));
own('piano-keys','1','Find a written note on the keys',['piano','treble-names'],play(0));
own('piano-hands','5','Read for both hands on the keys',['piano-keys','both-clefs'],play(1));
own('piano-black','5','Play sharps, flats and key signatures',['piano-hands','accidental-rules'],play(2));
own('piano-piece','5','Perform on the piano',['piano-hands','song'],map('piano-piece'));

track = 'guitar';
own('guitar','3','Control your picking',['pulse'],map('guitar'));
own('guitar-three','3','Read notes on the top three strings',['guitar','treble-fluent'],play(3));
own('guitar-tab','4','Read guitar tab',['guitar-three'],play(5));
own('guitar-chords','4','Read chord diagrams',['guitar','first-chords'],play(6,8));
own('guitar-six','5','Read notes on all six strings',['guitar-three','accidentals','key-count'],play(4));
own('guitar-piece','5','Perform on the guitar',['guitar-chords','song'],map('guitar-piece'));
own('guitar-fifth','8','Read in fifth position',['guitar-six','two-ledgers'],play(7));

track = 'ukulele';
own('ukulele','2','Change chords in time',['pulse'],map('ukulele'));
own('ukulele-chords','2','Read ukulele chord diagrams',['ukulele','first-chords'],play(10,8));
own('ukulele-tab','3','Read ukulele tab',['ukulele','treble-names'],play(9));
own('ukulele-notes','5','Read notes on the ukulele',['ukulele-tab','treble-fluent','key-count'],play(8));
own('ukulele-piece','4','Perform on the ukulele',['ukulele-chords','song'],map('ukulele-piece'));

track = 'violin';
own('violin','3','Bow one string at a time',['pulse'],map('violin'));
own('violin-two','5','Read notes on the D and A strings',['violin','treble-fluent','key-count'],play(11));
own('violin-piece','5','Perform on the violin',['violin-two','song'],map('violin-piece'));
own('violin-four','6','Read notes on all four strings',['violin-two'],play(12));
own('violin-third','8','Read in third position',['violin-four','two-ledgers'],play(13));

track = 'sax';
own('sax','4','Play an even tone',['pulse'],map('sax'));
own('sax-first','4','Finger your first notes',['sax','treble-fluent'],play(14));
own('sax-full','6','Use the octave key, sharps and flats',['sax-first','accidentals','key-count'],play(15));
own('sax-piece','6','Perform on the saxophone',['sax-first','song'],map('sax-piece'));
own('sax-concert','7','Turn alto notes into concert pitch',['sax-full','interval-quality'],play(16,8));
own('transposing-notes','8','Transpose for a whole wind section',['sax-concert'],play(17,8));
own('transposing-keys','9','Choose the key each player reads',['transposing-notes','major-keys'],play(18,8));

track = 'drums';
own('drums','3','Play a steady backbeat',['pulse'],map('drums'));
own('drum-staff','3','Read the drum staff',['drums'],play(19));
own('drum-groove','4','Read a groove',['drum-staff','eighths-tap'],play(20));
own('drums-piece','5','Perform on the drums',['drum-groove','song'],map('drums-piece'));

track = 'voice';
own('voice-range','2','Know your own range',['melody'],self('lessons/music/instruments/piano.html',
  'Hum down from a comfortable note until your voice stops being easy, and find that lowest note on the keyboard. Do the same going up. Never push.',
  'I know the lowest and highest notes I can sing without strain, and I warmed up first.'));
own('voice-syllables','5','Read a line in movable Do',['voice-range','treble-fluent','bass-names','key-count'],play(21));
own('voice-part','6','Follow one voice in a choir score',['voice-syllables','both-clefs'],play(22));
own('voice-harmony','8','Hold your part against another',['voice-part','sing-inside'],self('lessons/music/theory/fake-book.html',
  'Pick a tune you know. Sing its first phrase while someone else sings or plays a different part. Then swap parts.',
  'I stayed on my part to the end of the phrase, and finished on the right note.'));

export const ordered = Object.values(skills).sort((a, b) => a.grade - b.grade);
// Skills on this learner's path: the main path, and their own instrument's.
export const mine = (skill, ctx = {}) => !skill.track || skill.track === ctx.instrument;
export const skillsIn = (grade, ctx) => ordered.filter(s => s.grade === grade && mine(s, ctx));
export const trackSkills = id => ordered.filter(s => s.track === id);

/* ---------- Evidence ----------
   ctx = {
     grade,            where the learner starts (index into GRADES)
     starts,           per-strand starting grades measured by placement: { pitch: 5, … }
     stats,            the trainer's saved record (localStorage stb-stats-v1)
     instrument,       the chosen pathway: a key of TRACKS, or nothing
     ratings,          self-checks by skill id: 'trying' | 'help' | 'independent'
   } */
const percent = list => list.length ? Math.round(100 * list.reduce((a, b) => a + b, 0) / list.length) : 0;
const DRILL_TRIES = 8, READY = 80, WEAK = 60;

export const roundsKey = p => p.kind === 'sight' ? 'round:sight:' + p.level : 'round:' + p.mode + ':' + p.set + (p.bars || p.pace ? ':' + (p.bars || p.pace) : '');
export const roundsNeeded = p => p.need || (p.mode === 'mark' ? 8 : p.kind === 'rhythm' && p.mode !== 'tap' ? 6 : 3);

export function evidence(skill, ctx) {
  const p = skill.practice, stats = ctx.stats || {};
  if (p.kind === 'self') {
    const rating = ctx.ratings?.[skill.id];
    return { ready: rating === 'independent', weak: false, tried: Boolean(rating),
      text: { trying: 'Still practicing', help: 'Can do it with help', independent: 'Self-checked' }[rating] || '' };
  }
  if (p.kind === 'drill') {
    const recent = stats['skill:' + skill.id]?.recent || [], pct = percent(recent);
    // Strong free practice also counts for harmony. Not for pitch: a clef filter could hide the clef being learned.
    const free = skill.strand === 'harmony' && LEVEL_IDS.slice(p.level).some(id => {
      const all = stats[id + ':' + p.drill]?.recent || [];
      return all.length >= 10 && percent(all) >= 90;
    });
    return { ready: free || (recent.length >= DRILL_TRIES && pct >= READY), weak: !free && recent.length >= 4 && pct < WEAK,
      tried: recent.length > 0, text: recent.length ? pct + '% over ' + recent.length : free ? 'Shown in free practice' : '' };
  }
  const rounds = stats[roundsKey(p)] || [], need = roundsNeeded(p), last = rounds.slice(-need);
  const total = last.reduce((n, r) => n + r[1], 0);
  const pct = total ? Math.round(100 * last.reduce((n, r) => n + r[0], 0) / total) : 0;
  return { ready: last.length >= need && pct >= READY, weak: last.length >= need && pct < WEAK, tried: rounds.length > 0,
    text: rounds.length ? pct + '% over ' + last.length + (last.length === 1 ? ' round' : ' rounds') : '' };
}

// Below the starting grade a skill is taken as known until practice says otherwise. In a strand nobody has
// measured, it is only taken as known while the skills under it hold: a reader placed at Grade 1 isn't sent to
// Grade 4 sight-reading just because of the school grade.
const startOf = (skill, ctx) => ctx.starts?.[skill.strand] ?? ctx.grade ?? 0;
export function status(skill, ctx) {
  const e = evidence(skill, ctx);
  if (e.ready) return 'ready';
  if (e.weak) return 'weak';
  // A school grade says nothing about whether someone has ever held the instrument.
  if (!skill.track && skill.grade < startOf(skill, ctx)) {
    if (ctx.starts?.[skill.strand] !== undefined) return 'placed';
    if (skill.requires.every(id => isMet(skills[id], ctx))) return 'assumed';
  }
  return e.tried ? 'practicing' : 'new';
}
export const isMet = (skill, ctx) => ['ready','assumed','placed'].includes(status(skill, ctx));

/* ---------- What next ---------- */
export function nextSteps(ctx, count = 3) {
  const found = new Map();
  const offer = (skill, reason) => { if (!found.has(skill.id)) found.set(skill.id, { skill, reason }); };
  for (const skill of ordered) {
    if (!mine(skill, ctx) || isMet(skill, ctx) || !skill.requires.every(id => isMet(skills[id], ctx))) continue;
    const state = status(skill, ctx);
    // A struggling skill usually means the one underneath was never really checked. Go there first.
    const under = state === 'weak' && skill.requires.map(id => skills[id]).find(s => status(s, ctx) !== 'ready');
    if (under) offer(under, 'Builds up to “' + skill.title + '”, which has been tricky');
    else offer(skill, state === 'weak' ? 'Worth another look' : state === 'practicing' ? 'Finish what you started' :
      skill.requires.length ? 'You have the skills it builds on' : 'A good place to begin');
  }
  const all = [...found.values()], picked = [];
  for (const step of all) if (!picked.some(p => p.skill.strand === step.skill.strand)) picked.push(step);
  for (const step of all) if (!picked.includes(step)) picked.push(step);
  return picked.slice(0, count);
}

export function profile(ctx) {
  return Object.keys(STRANDS).map(id => {
    const list = ordered.filter(s => s.strand === id && mine(s, ctx)), next = list.find(s => !isMet(s, ctx));
    return { id, name: STRANDS[id], total: list.length, shown: list.filter(s => status(s, ctx) === 'ready').length,
      grade: next ? next.grade : null };
  });
}

/* ---------- Placement ----------
   One strand at a time: two right answers pass a grade, two wrong ones fail it, and each result halves the
   grades left to try. It sets a starting point; it never marks a skill as shown. */
export const PLACEMENT_STRANDS = ['pitch','rhythm','harmony'];
export function rungs(strand) {
  const byGrade = new Map();
  for (const s of ordered) {
    const p = s.practice, asks = p.kind === 'rhythm' || (p.kind === 'notation' && !p.pace) || (p.kind === 'drill' && p.level > 0 && p.drill.endsWith('-id'));
    if (s.strand === strand && !s.track && asks) byGrade.set(s.grade, [...(byGrade.get(s.grade) || []), s]);
  }
  return [...byGrade].map(([grade, list]) => ({ grade, skills: list }));
}
export function createPlacement({ strands = PLACEMENT_STRANDS, grade = 0 } = {}) {
  const starts = {};
  let index = -1, ladder, lo, hi, at, right, wrong, tested, asked = 0;
  function begin() {
    index++;
    if (index >= strands.length) return;
    ladder = rungs(strands[index]);
    lo = 0; hi = ladder.length; tested = false; right = wrong = 0;
    const near = ladder.findIndex(r => r.grade >= grade);
    at = near < 0 ? ladder.length - 1 : near;
  }
  function settle() {
    const rung = ladder[lo];
    starts[strands[index]] = rung ? rung.grade : GRADES.length - 1;
    begin();
  }
  begin();
  return {
    starts,
    get asked() { return asked; },
    get done() { return index >= strands.length; },
    get current() {
      if (index >= strands.length) return null;
      const list = ladder[at].skills;
      return { strand: strands[index], number: index + 1, of: strands.length, skill: list[(right + wrong) % list.length] };
    },
    answer(ok) {
      if (index >= strands.length) return;
      asked++;
      if (ok) right++; else wrong++;
      if (right < 2 && wrong < 2) return;
      tested = true;
      if (right === 2) lo = at + 1; else hi = at;
      right = wrong = 0;
      if (lo >= hi) settle(); else at = Math.floor((lo + hi) / 2);
    },
    // Stopping early keeps every finished area, and the current one once a grade in it has been settled.
    stop() {
      if (index < strands.length && tested) settle();
      index = strands.length;
      return starts;
    }
  };
}
