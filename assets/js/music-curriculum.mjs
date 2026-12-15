// Stable IDs are also the keys for student self-assessments.
const theory = name => 'lessons/music/theory/' + name + '.html';
const ear = 'steam-lessons.html#module-music';
const songs = theory('fake-book');
const rhythm = theory('rhythm-values');
const reading = theory('sheet-music-trainer');
const hall = 'lessons/music/composers-pathway.html';
export const skills = {};
function add(id, area, title, requires, page, task, check) {
  skills[id] = { id, area, title, requires, page, task, check };
}
add('pulse','Rhythm','Keep a steady beat',[],ear,
  'Start the metronome at 72 BPM. March for eight clicks. Keep marching while you clap every other beat.',
  'I stayed with the click for 16 steps and eight claps.');
add('echo','Rhythm','Echo a rhythm',['pulse'],ear,
  'Choose Rhythm in Ear Training. Listen once, then clap the pattern before choosing an answer.',
  'I echoed three different patterns with the rests in place.');
add('direction','Listening','Hear pitch direction',[],ear,
  'Choose Pitch direction. Trace the sound with your hand and sing the two notes before answering.',
  'I identified the direction of four out of five pairs by ear.');
add('melody','Listening','Sing a short melody',['direction','echo'],ear,
  'Choose Melodic contour. Hum the phrase back, then replay it to compare the ending.',
  'I matched the rhythm and last pitch of three phrases.');
add('match','Listening','Match a pitch',['direction'],ear,
  'Sing a note back before finding it on the C major keys. Try another octave.',
  'I matched four of five pitches without replay.');
add('tap','Rhythm','Tap a rhythm from memory',['echo'],ear,
  'Listen through the count-in and pattern. Tap the rhythm back at the same tempo.',
  'I echoed three different rhythms at the original tempo.');
add('dictation','Listening','Rebuild a melody',['match','melody'],ear,
  'Sing the phrase with Do on C. Enter each note in order before checking.',
  'I reproduced three phrases without a second listen.');
add('missing','Audiation','Hear a silent note',['dictation','tap'],ear,
  'Keep singing internally when the sound drops out. Enter only the missing pitch.',
  'I supplied four of five missing pitches on the first try.');
add('timbre','Listening','Distinguish instruments',[],ear,
  'Listen for the start of the sound and its decay. Compare two recordings after answering.',
  'I recognized two instruments at the same pitch and described the difference.');
add('progression','Harmony','Recognize a progression',['quality'],ear,
  'Sing the first root and listen for its return. Compare the last chord with the opening.',
  'I recognized four of five progressions and sang the root of the final chord.');
add('rests','Rhythm','Count through silence',['echo'],rhythm,
  'Count four beats aloud. Clap on 1, 2 and 4. Then move the silent beat to 2.',
  'I clapped each version twice without losing the next downbeat.');
add('staff','Reading','Follow a melody on the staff',['direction'],reading,
  'Find two neighboring notes. Say whether they step up or down, then sing them. Try a skip.',
  'I read five moves in a new line without letter names.');
add('sight','Reading','Read a new phrase',['staff','rests'],reading,
  'Choose a new four-bar line. Scan for rests, count in, then sing or play straight through.',
  'I kept the beat through all four bars, including the rests.');
add('form','Listening','Find a returning theme',['melody','timbre'],hall,
  'Choose a composer and listen to a piece. Hum a short idea, then raise your hand when it returns.',
  'I can point to two appearances and describe one similarity or change.');
add('interval','Listening','Recognize intervals',['direction'],ear,
  'Choose Intervals. Sing each pair back before naming the distance. Compare a major third and a perfect fifth.',
  'I correctly named four of five intervals from different starting notes.');
add('quality','Harmony','Hear chord color',['interval'],ear,
  'Choose Chords. Listen for the middle note of major and minor triads. Sing it back.',
  'I distinguished major from minor in four out of five trials.');
add('cadence','Harmony','Hear the pull toward home',['progression','pulse'],theory('chord-progressions'),
  'Play C–F–G and pause. Sing the note you expect next, then check it against C.',
  'I can sing home before the last chord in two different keys.');
add('transpose','Harmony','Move a progression',['cadence'],theory('circle-of-fifths'),
  'Find C and its neighbors F and G. Shift home to G and play the same I–IV–V–I pattern.',
  'I played the pattern in C and G and named each chord.');
add('modes','Harmony','Compare two modes',['transpose'],theory('music-modes-evolution'),
  'Compare C Ionian and C Mixolydian. Sing the last three notes of each ascending scale.',
  'I can demonstrate which note changes and how it sounds against C.');
add('voice','Harmony','Move one voice at a time',['transpose'],theory('drop-voicings'),
  'Compare a close seventh chord with its drop 2 version. Follow the second voice from the top.',
  'I identified the displaced note and sang its octave change in two chords.');
add('song','Repertoire','Learn a tune by ear',['melody'],songs,
  'Choose a familiar tune. Listen to the first phrase, look away and sing it. Check against playback.',
  'I sang the phrase twice from memory with the same ending.');
add('variation','Creating','Write an answering phrase',['song','rests'],'music-lab.html',
  'Enter a two-bar question. Repeat its rhythm with a different ending for the answer.',
  'I played both phrases and can name what stayed the same and what changed.');
add('arrange','Creating','Arrange a short piece',['variation','cadence','form'],'music-lab.html',
  'Build an A–B–A piece. Add a contrasting sound in B and bring the opening melody back.',
  'A listener recognized the return and I can explain how the harmony supports it.');

export const instruments = {
  piano: ['Piano','Play C–D–E–D with your right hand, first connected, then detached.'],
  guitar: ['Guitar','Alternate down and up strokes on two open strings. Silence the previous string as you cross.'],
  drums: ['Drums','Keep quarter notes on the hi-hat and add snare on beats 2 and 4.'],
  sax: ['Saxophone','Play B–A–G–A in one breath with an even tone.'],
  violin: ['Violin','Bow open D and A in alternation. Let each string ring alone.'],
  ukulele: ['Ukulele','Strum four beats each of C and Am. Prepare the change before beat 1.'],
  kalimba: ['Kalimba','Alternate thumbs on two neighboring tines. Match the volume of both hands.']
};
for (const [id,[name,task]] of Object.entries(instruments)) {
  const file = ({sax:'saxophone',violin:'violin-fingerboard'})[id] || id;
  add(id,'Technique',name + ' control',['pulse'],'lessons/music/instruments/'+file+'.html',
    task,'I repeated the pattern four times at a steady tempo with clean attacks.');
  add(id+'-piece','Performance',name + ' performance',[id,'song'],'practice-room.html#start='+id,
    'Use a familiar Fake Book tune. Count in and play the first phrase or accompany it with your pattern.',
    'I performed twice without stopping and repeated the idea in another song.');
}

export const goals = {
  ...Object.fromEntries(Object.keys(instruments).map(id=>[id+'-piece',instruments[id][0]])),
  missing:'Ear training and audiation', timbre:'Instrument sounds', progression:'Harmonic listening',
  song:'Learn by ear', sight:'Sight-reading', form:'Guided listening',
  modes:'Keys and modes', voice:'Chord voicing', arrange:'Composition'
};

// Postorder keeps each prerequisite before its dependents, once per route.
export function pathway(goal) {
  const ordered = new Set();
  function visit(id) {
    if (ordered.has(id)) return;
    skills[id].requires.forEach(visit);
    ordered.add(id);
  }
  visit(goal);
  return [...ordered];
}
export function recommend(goal, ratings) {
  return pathway(goal).find(id => ratings[id] !== 'independent');
}
export function contextGoal(path, hash, preferred) {
  const allowed = Object.hasOwn(goals,preferred) ? preferred : 'piano-piece';
  if (path.endsWith('/practice-room.html')) {
    const id = hash.slice(7)+'-piece';
    return hash.startsWith('#start=') && Object.hasOwn(goals,id) ? id : allowed;
  }
  if (path.includes('/music/pioneers/')) return 'form';
  if (path.endsWith('/steam-lessons.html')) return allowed;
  const matches = Object.keys(goals).filter(goal=>pathway(goal).some(id=>path.endsWith('/'+skills[id].page)));
  return matches.includes(allowed) ? allowed : matches[0] || allowed;
}
