/* The Fake Book settings guide: every control in Settings (and the useful ones above the music), what it does in one
   plain sentence, and the words someone might type to look for it. Pure (no DOM); guide-panel.mjs draws the search
   box, the three levels and the explanations from it.

   Add a control to Settings and tests/fake-book-guide.test.mjs fails until it has an entry here.

   Tabs are what a musician wants to do, not what kind of control it is. An entry: { id, tab, at, name, what, words }, plus
   level   1 Essentials, 2 Intermediate, 3 Advanced: from the two lists below, else 3
   key     the setting it changes, when it changes one
   also    other controls that come and go with it (a selector)
   box     what to hide with it, when that isn't its label
   quiet   its name already says it, so Explain adds nothing under it
   needs   when it can be used, for controls that only show for some instruments or tunes
   tab 'top' is the page itself: beside Play, above the music, or in the frame of the Settings panel. */
import searchRank from '../../assets/js/search-rank.js';
import { short as theory } from './theory-guide.mjs';

export const TABS = { start: 'Start', part: 'My part', sheet: 'Reading', practice: 'Practice', arrange: 'Arrange', band: 'Band', explore: 'Explore', top: 'Above the music' };
export const LEVELS = { 1: 'Essentials', 2: 'Intermediate', 3: 'Advanced' };
/* What each level shows. A level only changes which settings are on view: it never changes the music, and a setting that
   is in use shows at every level. Anything named in neither list is Advanced. */
const ESSENTIAL = new Set(`presets changed reset reset-theory reset-tune
  player key pos-inst aids fingerings note-range solfege breaths easy-key
  size lyrics names fingers bass-clef shapes positions name-style beats contrast large-print
  loop click follow melody
  mode style feel vol-melody vol-piano vol-bass vol-drums vol-click singer singer-open singerVoice singerLevel
  explore hear-chord chord-list story`.split(/\s+/));
const INTERMEDIATE = new Set(`save-setup points
  instr octave fit-notes articulation pianoStudy bassStudy drumStudy sticking guitar-voice guitar-area piano-voicing grip-fingers
  diagram-size chord-labels chord-scale lyric-scale tab-size
  speedup listen
  rhythm edit-chords theorySevenths theoryNinths theoryColor theoryWalk theoryInterval
  adaptive players-in band-shape humanize comp-tone bass-tone kit-tone lead venue
  singerOctave singerGroup singerPartner singerDirection singerFocus singerStyle singer-preset
  theory-tool voicing triad-inv scales`.split(/\s+/));
const GUITAR = 'Diagrams for is set to Guitar', DUET = 'Vocal group is Duet', SHAPES = 'chord diagrams or finger positions are on';

const list = (tab, rows) => rows.map(([id, at, name, what, words = '', more = {}]) => ({ id, tab, at, name, what, words, level: ESSENTIAL.has(id) ? 1 : INTERMEDIATE.has(id) ? 2 : 3, ...more }));
const knob = (key, name, what, words, more) => [key, '[data-singer-knob="' + key + '"]', name, what, words, { key, ...more }];
const singer = (key, name, what, words, more) => [key, '[data-singer-setting="' + key + '"]', name, what, words, { key, ...more }];
const chord = (flag, name, words, more) => [flag, '[data-fb-theory="' + flag + '"]', name, theory[flag], words, { key: flag, box: '.fb-theory-row', ...more }];
const volume = (part, name, words) => ['vol-' + part, '[data-fb-vol="' + part + '"]', name + ' volume', 'How loud the ' + name.toLowerCase() + ' part is. All the way left is silent.', words + ' loud quiet louder softer mute mixer balance turn down', { key: 'vol', quiet: true }];

export const GUIDE = [
  ...list('start', [
    ['presets', '[data-presets]', 'Presets', 'One press sets up the page for a beginner, a standard lead sheet, or jazz.', 'beginner standard jazz advanced easy easier simple hard starting point level'],
    ['changed', '#fbNowHead', 'What you changed', 'Lists every change, with what it was before. Put back one, or all of them.', 'what did i change changed different'],
    ['reset-tune', '[data-reset-scope="tune"]', 'Restore original arrangement', 'Brings back this tune’s own key, tempo, band style, melody and chords.', 'reset song original undo edits'],
    ['reset-theory', '[data-reset-scope="theory"]', 'Clear theory enhancements', 'Takes off all the automatic harmony and changes nothing else.', 'reset remove plain chords turn off harmony jazz'],
    ['reset', '[data-reset-scope="settings"]', 'Reset settings', 'Puts every control back to the start. Your edits, fingerings and songs stay.', 'start over default defaults clear fix broken normal'],
    ['save-setup', '[data-setup-save]', 'Save my settings', 'Keeps the settings you have now under a name, so one press brings them back.', 'my setup store remember favorite'],
    ['points', '#fbPointsHead', 'Restore a previous session', 'Goes back to how your settings were before a big change, even on another day.', 'history restore point yesterday earlier lost'],
  ]),
  ...list('part', [
    ['player', '[data-fb-player-set]', 'I play', 'Sets up the sheet for your instrument in one step.', 'my instrument piano guitar violin sax flute trumpet voice choose', { key: 'player' }],
    ['key', '[data-fb-key]', 'Key', 'Moves the whole tune higher or lower. The chords move with it.', 'transpose transposition pitch sharp flat sing easier key signature', { key: 'key' }],
    ['instr', '[data-fb-instr]', 'Instrument part', 'Writes the notes so your instrument matches the band.', 'transposing b flat e flat bb eb concert clef trumpet clarinet sax alto tenor horn viola cello', { key: 'instr' }],
    ['octave', '[data-fb-octave]', 'Octave', 'Moves the written notes an octave down or up, so they fit your range.', 'higher lower range register ledger lines', { key: 'octave' }],
    ['easy-key', '[data-fb-easy-key]', 'Easiest key', 'Moves the tune to the key that is easiest on your instrument.', 'transpose simple sharps flats', { needs: 'an easier key exists for your instrument' }],
    ['bass-horn', '[data-fb-bass-horn]', 'Write bass for my instrument', 'Writes the bass line in your clef and key. It sounds the same.', 'transpose treble horn sax', { key: 'bassFor', needs: 'the tune has a bass line and your part is in treble clef' }],
    ['aids', '[data-study-lead]', 'How much help', 'Turns the reading aids for your instrument on or off together.', 'beginner hints aids scaffold level learn practice fade fewer', { quiet: true }],
    ['fingerings', '[data-study="saxFingers"]', 'Fingerings', 'Shows which keys, valves, slide position or string to use under each note.', 'fingering chart trumpet valves trombone slide clarinet flute recorder sax cello bass horn', { key: 'saxFingers', needs: 'I play is set to a wind instrument, cello or bass' }],
    ['note-range', '[data-study="noteRange"]', 'Notes I know', 'Keeps the tune inside the notes you can play.', 'range beginner first year high low octave', { key: 'noteRange', needs: 'I play is set to a band or orchestra instrument' }],
    ['fit-notes', '[data-study="fitNotes"]', 'Move notes that don’t fit', 'Moves part of the tune up or down an octave when your instrument can’t reach it.', 'range octave too high too low', { key: 'fitNotes', needs: 'I play is set to a band or orchestra instrument' }],
    ['articulation', '[data-study="articulation"]', 'Articulation', 'Adds slurs, short notes and bow directions, and plays them that way.', 'slur tongue staccato legato bowing down bow up bow swing', { key: 'articulation', needs: 'I play is set to a wind or bowed instrument' }],
    ['breaths', '[data-study="breathHints"]', 'Breath marks', 'Shows good places to breathe.', 'breathe air phrase comma', { key: 'breathHints', needs: 'I play is set to a wind instrument or Voice' }],
    ['solfege', '[data-study="solfege"]', 'Movable Do', 'Writes do, re, mi under the notes.', 'solfege solfa sing', { key: 'solfege', needs: 'I play is set to Voice' }],
    ['pianoStudy', '[data-study="pianoStudy"]', 'Hear one hand', 'Plays the right hand, the left hand or both.', 'piano hands apart separately', { key: 'pianoStudy', needs: 'I play is set to Piano' }],
    ['bassStudy', '[data-study="bassStudy"]', 'Bass staff', 'Chooses the notes on the bass staff: the original, roots or a walking line.', 'bass guitar upright walking roots', { key: 'bassStudy', needs: 'I play is set to Bass guitar' }],
    ['drumStudy', '[data-study="drumStudy"]', 'Groove', 'Shows and plays the whole kit, or only your hands or feet.', 'drums drum kit simple hands feet', { key: 'drumStudy', needs: 'you are in Drum view' }],
    ['sticking', '[data-study="sticking"]', 'Suggested sticking', 'Marks each drum stroke R or L for right or left hand.', 'drums sticks right left hand', { key: 'sticking', needs: 'you are in Drum view' }],
    ['pos-inst', '[data-fb-pos-inst]', 'Diagrams for', 'Picks the instrument drawn in the chord and finger pictures.', 'piano guitar violin sax saxophone instrument pictures', { key: 'posInst' }],
    ['guitar-voice', '[data-fb-guitar-voice]', 'How guitar shapes change', 'Picks shapes by how far your hand moves between chords.', 'voice leading smooth shell drop 2 drop 3 caged position neck common tones jazz comping', { key: 'guitarVoice', needs: GUITAR }],
    ['guitar-area', '[data-fb-guitar-area]', 'Where on the neck', 'Keeps guitar shapes near one part of the neck.', 'fret position up the neck open caged area', { key: 'guitarArea', needs: GUITAR }],
    ['piano-voicing', '[data-fb-notation-voicing]', 'Piano voicing', 'Chooses how each chord’s notes are stacked on the keyboard.', 'inversion spread open close shell root position rootless quartal fourths drop 3 stride ballad block locked hands left hand two hands solo piano', { key: 'voicing', needs: 'Diagrams for is set to Piano' }],
    ['grip-fingers', '[data-fb-grip-fingers]', 'Finger numbers on guitar shapes', 'Shows which finger presses each string: 1 is your pointer, 4 is your little finger.', 'fingering left hand which finger barre', { key: 'gripFingers', needs: GUITAR }],
    ['low-bass', '[data-fb-low-bass]', 'Bass note on E/A string', 'Keeps the lowest note of each guitar chord on the two thickest strings.', 'guitar low root strum', { key: 'lowBass' }],
    ['melody-top', '[data-fb-guitar-melody-top]', 'Melody on top (chord melody)', 'Chooses guitar chords with the tune on the highest string, so you can play both.', 'solo guitar fingerstyle arrangement', { key: 'guitarMelodyTop', needs: GUITAR }],
  ]),
  ...list('sheet', [
    ['size', '[data-fb-sheet-size]', 'Music size', 'Makes the notes bigger or smaller.', 'zoom large larger big small see read print', { key: 'zoom', box: '.fb-size-range' }],
    ['lyrics', '[data-fb-show-lyrics]', 'Lyrics', 'Shows the words under the notes.', 'words sing singing text verse', { key: 'showLyrics', needs: 'the tune has words and you are in Fake Book view' }],
    ['names', '[data-fb-names]', 'Note names', 'Writes the letter name of every note.', 'letters abc read reading colored', { key: 'names' }],
    ['fingers', '[data-fb-show-fingers]', 'Finger numbers', 'Suggests which finger plays each note.', 'fingering thumb hand piano', { key: 'showFingers' }],
    ['bass-clef', '[data-fb-show-bass]', 'Bass clef', 'Shows the lower staff, usually played by the left hand.', 'left hand grand staff piano bass line', { key: 'showBass', needs: 'the tune came with a bass line' }],
    ['shapes', '[data-fb-show-shapes]', 'Chord diagrams', 'Draws how to play each chord on your instrument.', 'chord shapes boxes grids pictures fretboard keyboard', { key: 'measureShapes' }],
    ['positions', '[data-fb-show-pos]', 'Finger positions', 'Shows where each melody note sits on the fingerboard.', 'fretboard fingerboard strings frets where', { key: 'showPos', needs: 'Diagrams for is set to Guitar or Violin' }],
    ['diagram-size', '[data-fb-shape-size]', 'Diagram size', 'Makes the pictures under the staff bigger or smaller.', 'large small zoom', { key: 'shapeSize', box: '.fb-size-range', needs: SHAPES }],
    ['name-style', '[data-fb-name-style]', 'Name style', 'Puts note names on the notes in color, or under the staff.', 'colors colored letters', { key: 'nameStyle', needs: 'Note names is on' }],
    ['beats', '[data-fb-beat-counts]', 'Beat numbers', 'Writes the count under the notes so you can count along.', 'counting count 1 2 3 4 one and two and rhythm subdivide', { key: 'beatCounts' }],
    ['chord-labels', '[data-fb-chord-labels]', 'Chord labels', 'Names chords by letter, or by their number in the key.', 'roman numerals nashville numbers I IV V letters analysis', { key: 'chordLabels' }],
    ['analysis', '[data-fb-analysis]', 'Show possible scales and note degrees', 'Names scales that fit each chord and numbers each melody note.', 'improvise improvisation solo mode modes scale degrees analysis theory', { key: 'showAnalysis' }],
    ['contrast', '[data-reading-contrast]', 'High contrast', 'Darker notes on a plain background, easier to see.', 'accessibility vision dark black', { key: 'highContrast' }],
    ['chord-scale', '[data-study="chordScale"]', 'Chord symbol size', 'Makes the chord names bigger.', 'large letters', { key: 'chordScale' }],
    ['lyric-scale', '[data-study="lyricScale"]', 'Lyric size', 'Makes the words bigger.', 'large text', { key: 'lyricScale' }],
    ['tab-size', '[data-study="tabSize"]', 'Tab number size', 'Makes the fret numbers bigger.', 'guitar fret large', { key: 'tabSize', needs: 'I play is set to Guitar' }],
    ['large-print', '[data-reading-print]', 'Large print', 'Prints the music bigger.', 'accessibility paper vision'],
  ]),
  ...list('practice', [
    ['loop', '[data-fb-loop]', 'Loop', 'Repeats the bars you choose, over and over.', 'repeat section practice bars measures again', { key: 'loop', box: '.fb-loop', also: '[data-fb-from], [data-fb-to], [data-fb-reset-loop]' }],
    ['speedup', '[data-fb-speedup]', 'Speed trainer', 'Goes a little faster each time the loop comes round.', 'practice faster tempo gradually', { key: 'speedUp' }],
    ['click', '[data-fb-click]', 'Metronome', 'Chooses which beats click, or turns the click off.', 'click beat count in countoff tick time backbeat', { key: 'click' }],
    ['follow', '[data-fb-follow]', 'Scroll the sheet with the music', 'Turns the page for you while the music plays.', 'follow autoscroll page turn', { key: 'follow' }],
    ['listen', '[data-fb-listen]', 'Listen to me play', 'Uses your microphone to grade each note. Nothing is recorded or sent.', 'mic microphone grade score check practice feedback'],
  ]),
  ...list('arrange', [
    ['melody', '[data-fb-melody]', 'Change the melody', 'Turns the tune upside down or backwards, or adds and removes notes.', 'variation inversion retrograde compose improvise easier', { key: 'melody' }],
    ['rhythm', '[data-fb-rhythm]', 'Change the rhythm', 'Keeps the notes and changes how long each one lasts.', 'variation syncopation swing dotted bouncy', { key: 'rhythm' }],
    ['edit-chords', '[data-fb-chord-editor]', 'Change the chords', 'Type your own chords for any measure.', 'change chord write bar reharmonize symbols', { key: 'chordEdits' }],
    ['reharm', '[data-fb-theory="reharm"]', 'Reharmonize the tune', 'Finds new chords for the whole tune that still fit the melody, and says why each one works.', 'reharmonization reharm substitution substitute borrowed modal new chords arrange jazz different harmony', { quiet: true, key: 'reharm', box: '.fb-reharm' }],
    ['reharm-take', '[data-fb-reharm-next]', 'Another version', 'Finds a different set of new chords for the same tune.', 'reharmonize again different shuffle variation', { key: 'reharmTake', quiet: true, needs: 'Reharmonize the tune is on' }],
    chord('theorySevenths', 'Seventh chords', '7th maj7 jazz richer'),
    chord('theoryNinths', 'Dominant ninths', '9th g9 jazz extension'),
    chord('theoryColor', 'Rich extensions', '6/9 maj9 13 eleventh color jazz tension'),
    chord('theoryFlatNine', 'Flat-nine dominants', 'altered b9 7b9 tension minor'),
    chord('theoryApproach', 'ii–V approaches', 'two five one 251 ii v i cadence jazz'),
    chord('theorySecondary', 'Secondary dominants', 'v of v tonicization d7'),
    chord('theoryTritone', 'Tritone substitutions', 'tritone sub flat five substitute reharmonize'),
    chord('theoryBorrow', 'Borrowed minor iv over V', 'modal interchange mixture minor four'),
    chord('theoryWalk', 'Walk-up', 'climb steps bass line passing chords'),
    chord('theoryPassing', 'Passing diminished', 'dim diminished chromatic'),
    chord('theorySlide', 'Half-step slides', 'chromatic approach'),
    chord('theoryInterval', 'Harmonize melody', 'thirds sixths duet second voice harmony'),
  ]),
  ...list('band', [
    ['mode', '[data-fb-mode]', 'Play', 'Chooses who you hear: melody and band, band only, or just the click.', 'backing track play along solo only drums trade take turns minus one accompaniment', { key: 'mode' }],
    ['style', '[data-fb-style]', 'Band style', 'Changes the groove the drums, bass and chords play.', 'swing rock pop bossa nova latin ballad waltz jazz genre groove', { key: 'style' }],
    ['feel', '[data-fb-feel]', 'Feel', 'Straight eighth notes are even. Swing makes them long–short.', 'swing swung straight shuffle bounce', { key: 'feel' }],
    ['adaptive', '[data-fb-adaptive]', 'Responsive band', 'The band leaves space for the melody and fills the gaps.', 'interactive fills listens room crowded covers', { key: 'adaptiveBand' }],
    ['players-in', '.fb-ens-players', 'Who is in the band', 'Untick a player to take that part yourself, or to hear a smaller band.', 'mute solo minus one trio duo without drums no bass turn off members play along', { key: 'sitOut', box: '.fb-ens-players', also: '[data-fb-player-in]' }],
    ['band-shape', '[data-fb-band-shape]', 'How the band grows', 'Steady stays the same. Build up starts small and adds more each time around.', 'dynamics louder quieter energy intensity build arrangement chorus', { key: 'bandShape' }],
    ['ensemble', '[data-fb-ensemble-map]', 'Who plays where', 'Shows how high and low each player goes, and what they leave out for the tune.', 'register range overlap crowded clash space ensemble', { quiet: true, box: '[data-fb-ensemble-view]', also: '[data-fb-ensemble-notes]' }],
    ['humanize', '[data-fb-humanize]', 'Humanize band', 'Zero is exact, like a machine. Higher sounds more like people.', 'human feel timing loose tight robot', { key: 'humanize' }],
    ['bassline', '[data-fb-bassline]', 'Bass player', 'Plays the printed bass line, or makes one up.', 'walking bass', { key: 'bassLine', needs: 'the tune came with a bass line' }],
    ['comp-tone', '[data-fb-comp-tone]', 'Band chords', 'Who plays the chords: piano, guitar, or both sharing the job.', 'comping sound instrument accompaniment', { key: 'compTone' }],
    ['bass-tone', '[data-fb-bass-tone]', 'Bass sound', 'Upright bass or electric bass.', 'double bass', { key: 'bassTone' }],
    ['kit-tone', '[data-fb-kit-tone]', 'Drum kit', 'Drums played with sticks or with brushes.', 'drums sound', { key: 'kitTone' }],
    ['lead', '[data-fb-lead]', 'Melody sound', 'Which instrument plays the tune.', 'sax flute piano instrument sound', { key: 'lead' }],
    ['synth', '[data-fb-synth]', 'Synth only', 'Uses computer sounds instead of recordings.', 'samples loading slow internet'],
    volume('melody', 'Melody', 'tune'), volume('piano', 'Chords', 'piano guitar'), volume('bass', 'Bass', 'low'), volume('drums', 'Drums', 'percussion'), volume('click', 'Click', 'metronome'),
    ['singer', '[data-fb-singer]', 'Hire a singer', 'A computer voice sings the words in place of the melody instrument.', 'voice vocal vocals sing words lyrics', { key: 'singer' }],
    ['singer-open', '[data-singer-expand]', 'Voice settings', 'Opens the choices for who sings and how.', 'singer voice options more', { quiet: true }],
    ['singerVoice', '[data-singer-voice]', 'Lead voice', 'Picks who sings, from bass to soprano.', 'singer soprano alto tenor baritone robot', { key: 'singerVoice', also: '[data-singer-preview], [data-singer-compare]' }],
    ['singerOctave', '[data-singer-octave]', 'Sung octave', 'Moves the singer higher or lower than the written notes.', 'singer range pitch', { key: 'singerOctave' }],
    singer('singerIdentity', 'Singer identity', 'Four singers with their own way of shaping vowels.', 'rowan june ellis mira character', { also: '[data-singer-identity-test]' }),
    knob('singerIdentityAmount', 'Identity strength', 'How much of that singer’s character you hear.', 'singer'),
    singer('singerRegister', 'Vocal register', 'Chest is full and low, head is light and high. Auto follows the tune.', 'singer chest head falsetto mixed', { also: '[data-singer-register-test]' }),
    singer('singerSource', 'Vocal source', 'Chooses the model that makes the buzz before the mouth shapes it.', 'singer vocal folds synthesis'),
    knob('singerClosure', 'Closure', 'Higher is brighter and firmer. Lower is softer.', 'singer vocal folds', { needs: 'Vocal source is LF' }),
    singer('singerTract', 'Vocal tract', 'How many resonances shape the vowels.', 'singer formants mouth'),
    knob('singerF4', 'F4 level', 'Strength of the fourth resonance, part of the voice’s color.', 'singer formant', { needs: 'Vocal tract is Expanded' }),
    knob('singerF5', 'F5 level', 'Strength of the fifth resonance, the highest one.', 'singer formant', { needs: 'Vocal tract is Expanded' }),
    ['singer-preset', '[data-singer-presets]', 'Voice preset', 'Ready-made voices, plus any you saved.', 'singer saved voices'],
    knob('singerConsonants', 'Consonant blend', 'Mixes in recorded S, T, F and TH sounds so words are clearer.', 'singer words', { also: '[data-singer-consonant-test], [data-singer-test]' }),
    knob('singerMorph', 'Spectral morph', 'Lets one sound melt into the next, like F into “feet.”', 'singer', { also: '[data-singer-morph-test]' }),
    knob('singerDeEss', 'De-esser', 'Softens sharp S sounds.', 'singer hiss sibilance'),
    knob('singerNasality', 'Nasal resonance', 'Shapes M, N and NG sounds.', 'singer nose'),
    knob('singerStops', 'Stop detail', 'Shapes how P, T, K, B, D and G close and pop open.', 'singer consonants'),
    ['save-singer', '.fb-preset-editor:has([data-singer-name]) summary', 'Save or edit a singer', 'Keeps a voice you made under its own name.', 'preset store voice', { box: '.fb-preset-editor', also: '[data-singer-name], [data-singer-save], [data-singer-update], [data-singer-delete]' }],
    singer('singerGroup', 'Vocal group', 'One singer, two, a lead with backing, or a four-part choir.', 'choir duet satb backing harmony solo'),
    singer('singerStyle', 'Vocal style', 'How the singer slides, swells and shakes the notes.', 'singer jazz pop classical'),
    knob('singerStyleAmount', 'Style strength', 'How strongly that style is used.', 'singer', { needs: 'a Vocal style is picked' }),
    singer('singerPartner', 'Duet partner', 'Who sings the second part.', 'singer second voice', { needs: DUET }),
    singer('singerDirection', 'Partner harmony', 'Puts the second part above or below the tune.', 'singer higher lower', { needs: DUET }),
    singer('singerBacking', 'Backing vowel', 'What the backing singers hold: Ooh, Ah or Oh.', 'singer', { needs: 'Vocal group is Lead + backing' }),
    singer('singerFocus', 'Hear parts', 'Hear one section of the choir by itself.', 'choir practice soprano alto tenor bass section', { needs: 'Vocal group is SATB choir' }),
    knob('singerBlend', 'Harmony level', 'How loud the other singers are.', 'backing choir volume', { needs: 'more than one voice is singing' }),
    singer('singerBank', 'Vowel library', 'Picks the recordings behind the vowels.', 'singer samples', { also: '[data-vowel-test]' }),
    knob('singerStrength', 'Vocal effort', 'From gentle to strong singing.', 'singer power belt', { also: '[data-singer-effort-test]' }),
    knob('singerSupport', 'Breath support', 'Helps long notes keep their strength.', 'singer air'),
    ['vowel-file', '.fb-preset-editor:has([data-vowel-file]) summary', 'Voice recordings and credits', 'Load your own “Ah,” or see where the recordings come from.', 'upload record sample license', { box: '.fb-preset-editor', also: '[data-vowel-file], [data-vowel-reset]' }],
    knob('singerSample', 'Vowel blend', 'How much is recording and how much is computer.', 'singer real natural'),
    knob('singerNatural', 'Naturalness', 'Adds the small wobbles real voices have.', 'singer human real'),
    knob('singerBreathing', 'Breathing', 'Adds breaths between words.', 'singer inhale'),
    knob('singerDynamics', 'Dynamics', 'How much each phrase swells and fades.', 'singer loud soft expression'),
    knob('singerCoarticulation', 'Coarticulation', 'Bends the end of a vowel toward the next sound.', 'singer', { also: '[data-singer-link-test]' }),
    knob('singerLegato', 'Legato', 'Joins neighboring notes smoothly.', 'singer connected'),
    knob('singerLevel', 'Level', 'How loud the singer is.', 'singer volume voice'),
    knob('singerTone', 'Brightness', 'From dark to bright.', 'singer tone'),
    knob('singerVibrato', 'Vibrato', 'How far the pitch wavers on long notes.', 'singer shake wobble'),
    knob('singerRoom', 'Venue send', 'How much of the singer goes into the room’s echo.', 'singer room hall'),
    knob('singerFormant', 'Formant', 'Makes the voice sound larger or smaller without changing the notes.', 'singer size child'),
    knob('singerBreath', 'Breathiness', 'Adds air to the tone.', 'singer whisper'),
    knob('singerSpeed', 'Vibrato speed', 'How many wavers each second.', 'singer rate'),
    knob('singerGlide', 'Portamento', 'Slides from note to note.', 'singer glide scoop'),
    knob('singerDiction', 'Diction', 'How loud the consonants are.', 'singer words clear'),
    knob('singerArticulation', 'Articulation', 'How long the consonants last.', 'singer words'),
    knob('singerJitter', 'Jitter', 'Tiny changes in timing between vocal pulses.', 'singer rough'),
    knob('singerShimmer', 'Shimmer', 'Tiny changes in loudness between vocal pulses.', 'singer rough'),
    knob('singerHumanize', 'Humanization', 'Lets the singer arrive a hair early or late.', 'singer timing'),
    ['venue', '[data-fb-venue]', 'Venue', 'The room the band plays in, from dry to a big hall.', 'reverb echo hall club room space', { key: 'venue' }],
    ['roomMix', '[data-fb-space="roomMix"]', 'Room mix', 'How much echo you hear.', 'reverb echo wet dry', { key: 'roomMix' }],
    ['stageWidth', '[data-fb-space="stageWidth"]', 'Stage width', 'Spreads the players from left to right.', 'stereo pan headphones', { key: 'stageWidth' }],
    ['vocalClarity', '[data-fb-space="vocalClarity"]', 'Vocal clarity', 'Quiets the band a little while someone sings.', 'singer words hear duck', { key: 'vocalClarity' }],
  ]),
  ...list('explore', [
    ['explore', '[data-fb-chord-select]', 'Chord explorer', 'See and hear any chord in the tune.', 'look up learn how to play notes in chord', { box: '.fb-engine-subnav', also: '[data-fb-chord-step], [data-engine-inst]' }],
    ['shape-picker', '[data-fb-shape-picker] summary', 'Choose guitar shapes', 'Swap the shape used for each chord in this tune.', 'grips frets fingering barre open', { key: 'chordShapes', box: '.fb-disclosure', needs: GUITAR }],
    ['hear-chord', '[data-fb-chordplay]', 'Play chord', 'Hear the chord together, one note at a time, or every chord in the tune.', 'listen sound arpeggio progression broken', { box: '.fb-chord-actions', also: '[data-fb-arpplay], [data-fb-progression]' }],
    ['theory-tool', 'input[name="fb-engine-mode"]', 'Voicings, triads and scales', 'Switches the explorer between voicings, three-note chords and matching scales.', 'inversions improvise', { box: '.fb-engine-modes' }],
    ['voicing', '[data-fb-voicing]', 'Voicing style', 'Chooses how each chord’s notes are stacked and how they move.', 'inversion inversions root position smooth voice leading shell open spread drop rootless quartal fourths stride ballad block locked hands solo piano bill evans', { key: 'voicing', needs: 'the explorer is on Piano' }],
    ['guitar-form', '[data-fb-guitar-form-sel]', 'Guitar form', 'Picks the shape family for the chord on show.', 'caged grip barre', { key: 'guitarForm', needs: GUITAR }],
    ['triad-inv', 'input[name="fb-triad-inv"]', 'Triad inversion', 'Changes which of the three notes is at the bottom.', 'root position first second triads 1 3 5', { box: '[data-fb-triad-inv]' }],
    ['triad-set', '[data-fb-guitar-triad-set]', 'Triad strings', 'Picks which three guitar strings play the triad.', 'string set guitar', { needs: 'the explorer is on Guitar' }],
    ['scales', '[data-fb-scales-list]', 'Matching scales', 'Lists scales you can improvise with over the chord.', 'mode modes dorian mixolydian blues solo improvise'],
    ['chord-list', '[data-fb-changes]', 'Chord list', 'Every chord in the tune, bar by bar. Press one to hear it.', 'changes progression chart all chords'],
    ['story', '#fbLinerHead', 'Tune story', 'Where the tune comes from, how it is played and what to listen for.', 'history composer about facts who wrote'],
  ]),
  ...list('top', [
    ['tempo', '[data-fb-tempo-num]', 'Tempo', 'How fast the music goes, in beats per minute.', 'speed slow slower fast faster bpm', { key: 'tempo' }],
    ['colors', '[data-fb-colors]', 'Colored notes', 'Puts a colored letter on every note.', 'color colours names letters rainbow'],
    ['chord-symbols', '[data-quick-chords]', 'Chord symbols', 'Shows or hides the chord names over the staff.', 'letters hide', { key: 'chordSymbols' }],
    ['tab', '[data-fb-show-tab]', 'Tab', 'Shows guitar string and fret numbers under the staff.', 'tablature guitar frets', { key: 'showTab', needs: 'you are in Fake Book view' }],
    ['tab-style', '[data-fb-tab-style]', 'Tab style', 'Chooses what the guitar plays: the tune, tune and bass, or a solo arrangement.', 'tablature fingerstyle solo guitar travis classical jazz wes montgomery octaves drop 2 block chords bill evans rootless style of famous guitarist', { key: 'tabStyle', needs: 'Tab is on' }],
    ['tab-pos', '[data-fb-tab-pos]', 'Tab position', 'Keeps the tab near one part of the neck.', 'tablature fret position neck shift', { key: 'tabPos', needs: 'Tab is on' }],
    ['drum-view', '[data-fb-view="drums"]', 'Drum view', 'Shows what the drummer plays.', 'drums notation groove percussion'],
    ['phrase', '[data-phrase] summary', 'Phrase practice', 'Listen to two bars, then echo them or play along.', 'midi keyboard connect wait for me call and response memory'],
    ['guided', '[data-rep] summary', 'Guided practice', 'Learns the tune with you, one step at a time.', 'lesson steps teach help learn'],
    ['print', '.fb-main-actions [data-fb-print]', 'Print music', 'Prints this sheet on letter paper.', 'paper pdf save'],
    ['midi', '[data-fb-export-midi]', 'Download MIDI file', 'Saves the tune and band for other music programs.', 'export daw garageband musescore'],
    ['share', '[data-fb-share]', 'Share a link to this song', 'Copies a link that opens this song on any computer.', 'send copy url'],
    ['stand', '[data-fb-stand]', 'Stand mode', 'Fills the screen with the music.', 'full screen fullscreen perform projector'],
    ['undo', '[data-fb-undo]', 'Undo', 'Takes back your last change.', 'mistake back oops ctrl z'],
    ['reset-tab', '[data-reset-scope="tab"]', 'Reset one tab', 'Puts back only the settings on the tab you are looking at.', 'category section group default clear part of settings', { needs: 'you have changed something on that tab' }],
    ['view', '[data-guide-view]', 'How many settings show', 'Essentials shows the main ones, Intermediate adds more, and Advanced shows them all.', 'fewer more hidden missing settings view advanced all simple everything beginner level essentials intermediate'],
    ['explain', '[data-guide-explain]', 'Explain', 'Puts one sentence under each setting to say what it does.', 'help what does this do meaning explanations'],
  ]),
];

/* ================================================================ search
   Ranking is the site's shared search-rank.js. On top of it, words that only ask ("how do I make it…") are dropped,
   and if the whole phrase matches nothing, the words that do match still count.
   more(entry): extra words from the page, such as the choices in a menu, so "bossa" finds Band style. */
const ASKING = new Set('why so too very how do i can you make it the a an my is to me turn change set get want of for where what does this please show find setting settings'.split(' '));
const fields = more => ({
  title: e => e.name, keywords: e => [e.words, ...(more ? more(e) : [])], topic: e => TABS[e.tab], description: e => e.what,
});
export function findSettings(query, { more, guide = GUIDE, limit = 10 } = {}) {
  const words = searchRank.words(query), useful = words.filter(w => !ASKING.has(w)), options = { fields: fields(more) };
  if (!words.length) return [];
  const phrases = [query.trim(), ...(useful.length ? [useful.join(' ')] : [])];
  let found = [];
  for (const phrase of phrases) if (!found.length) found = searchRank.rank(guide, phrase, options);
  if (!found.length && useful.length > 1) {
    const scores = new Map();
    for (const word of useful) for (const r of searchRank.rank(guide, word, options)) scores.set(r.item, (scores.get(r.item) || 0) + r.score);
    found = [...scores].map(([item, score]) => ({ item, score })).sort((a, b) => b.score - a.score);
  }
  // Between two good matches, the setting most people want goes first.
  found = found.map(r => ({ item: r.item, score: r.score * (r.item.level === 1 || r.item.tab === 'top' ? 1.5 : 1) })).sort((a, b) => b.score - a.score);
  return found.filter(r => r.score >= found[0].score * .12).slice(0, limit).map(r => r.item);
}

/* ================================================================ levels
   used: the settings that differ from the start. A lower level never hides one of those. */
export const inLevel = (entry, level, used) => entry.level <= level || (!!entry.key && used.has(entry.key));

/* Which tab a setting is on, for the change counts and "Reset this tab". The first entry that names it wins. */
const HOME = new Map(GUIDE.filter(e => e.key).reverse().map(e => [e.key, e.tab]));
const ALSO = { from: 'practice', to: 'practice', sheetView: 'top', showTrebleChords: 'top', tabSound: 'top', showShapes: 'top', bassLine: 'band' };
export const tabOf = key => HOME.get(key) || ALSO[key] || (/^singer/.test(key) ? 'band' : /^(tab|v)[A-Z]/.test(key) ? 'top' : null);

/* What the page remembers. Someone new starts in Essentials with explanations; someone with saved settings keeps the
   full panel they know until they choose otherwise. It used to be two views, 'simple' and 'all'. */
export function cleanGuide(saved, newcomer) {
  const ok = saved && typeof saved === 'object', level = ok ? { simple: 1, all: 3 }[saved.view] || Number(saved.level) : 0;
  return { level: LEVELS[level] ? level : newcomer ? 1 : 3, explain: ok && typeof saved.explain === 'boolean' ? saved.explain : newcomer };
}
