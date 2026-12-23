/* The Fake Book settings guide: every control in Settings (and the useful ones above the music), what it does in one
   plain sentence, and the words someone might type to look for it. Pure (no DOM); guide-panel.mjs draws the search
   box, the Simple / Everything switch and the explanations from it.

   Add a control to Settings and tests/fake-book-guide.test.mjs fails until it has an entry here.

   An entry: { id, tab, at, name, what, words }, plus
   simple  shown in Simple view (everything else waits behind "Everything", unless the student has changed it)
   key     the setting it changes, when `data-…` on the control doesn't say
   also    other controls that come and go with it (a selector)
   box     what to hide with it, when that isn't its label
   quiet   its name already says it, so Explain adds nothing under it
   needs   when it can be used, for controls that only show for some instruments or tunes
   tab 'top' is the page itself: beside Play, or above the music. */
import searchRank from '../../assets/js/search-rank.js';
import { short as theory } from './theory-guide.mjs';

export const TABS = { start: 'Presets', sheet: 'Sheet', melody: 'Melody', chords: 'Chords', harmony: 'Harmony', band: 'Band', notes: 'Story', top: 'Above the music' };
const GUITAR = 'Diagrams for is set to Guitar', DUET = 'Vocal group is Duet', SHAPES = 'chord diagrams or finger positions are on';
const S = true;

const list = (tab, rows) => rows.map(([id, at, name, what, words = '', more = {}]) => ({ id, tab, at, name, what, words, ...more }));
const knob = (key, name, what, words, more) => [key, '[data-singer-knob="' + key + '"]', name, what, words, { key, ...more }];
const singer = (key, name, what, words, more) => [key, '[data-singer-setting="' + key + '"]', name, what, words, { key, ...more }];
const chord = (flag, name, words, more) => [flag, '[data-fb-theory="' + flag + '"]', name, theory[flag], words, { key: flag, box: '.fb-theory-row', ...more }];
const volume = (part, name, words) => ['vol-' + part, '[data-fb-vol="' + part + '"]', name + ' volume', 'How loud the ' + name.toLowerCase() + ' part is. All the way left is silent.', words + ' loud quiet louder softer mute mixer balance turn down', { simple: S, key: 'vol', quiet: true }];

export const GUIDE = [
  ...list('start', [
    ['presets', '[data-presets]', 'Presets', 'One press sets up the page for a beginner, a standard lead sheet, or jazz.', 'beginner standard jazz advanced easy easier simple hard starting point level', { simple: S }],
    ['save-setup', '[data-setup-save]', 'Save my settings', 'Keeps the settings you have now under a name, so one press brings them back.', 'my setup store remember favorite', { simple: S }],
    ['changed', '#fbNowHead', 'Your settings now', 'Lists what you have changed. Press one to put it back.', 'what did i change changed different', { simple: S }],
    ['reset', '[data-reset-scope="settings"]', 'Reset settings', 'Puts every control back to the start. Your edits, fingerings and songs stay.', 'start over default defaults clear fix broken normal', { simple: S }],
    ['reset-theory', '[data-reset-scope="theory"]', 'Clear theory enhancements', 'Takes off all the automatic harmony and changes nothing else.', 'reset remove plain chords turn off harmony jazz', { simple: S }],
    ['reset-tune', '[data-reset-scope="tune"]', 'Restore original arrangement', 'Brings back this tune’s own key, tempo, band style, melody and chords.', 'reset song original undo edits', { simple: S }],
    ['points', '#fbPointsHead', 'Restore a previous session', 'Goes back to how your settings were before a big change, even on another day.', 'history restore point yesterday earlier lost', { simple: S }],
  ]),
  ...list('sheet', [
    ['key', '[data-fb-key]', 'Band key', 'Moves the whole tune higher or lower. The chords move with it.', 'transpose transposition pitch sharp flat sing easier key signature', { simple: S, key: 'key' }],
    ['instr', '[data-fb-instr]', 'Instrument part', 'Writes the notes so your instrument matches the band.', 'transposing b flat e flat bb eb concert clef trumpet clarinet sax alto tenor horn viola cello', { simple: S, key: 'instr' }],
    ['octave', '[data-fb-octave]', 'Octave', 'Moves the written notes an octave down or up, so they fit your range.', 'higher lower range register ledger lines', { key: 'octave' }],
    ['analysis', '[data-fb-analysis]', 'Show possible scales and note degrees', 'Names scales that fit each chord and numbers each melody note.', 'improvise improvisation solo mode modes scale degrees analysis theory', { key: 'showAnalysis' }],
    ['size', '[data-fb-sheet-size]', 'Music size', 'Makes the notes bigger or smaller.', 'zoom large larger big small see read print', { simple: S, key: 'zoom', box: '.fb-size-range' }],
    ['pos-inst', '[data-fb-pos-inst]', 'Diagrams for', 'Picks the instrument drawn in the chord and finger pictures.', 'piano guitar violin sax saxophone instrument pictures', { simple: S, key: 'posInst' }],
    ['lyrics', '[data-fb-show-lyrics]', 'Lyrics', 'Shows the words under the notes.', 'words sing singing text verse', { simple: S, key: 'showLyrics', needs: 'the tune has words and you are in Fake Book view' }],
    ['names', '[data-fb-names]', 'Note names', 'Writes the letter name of every note.', 'letters abc read reading colored', { simple: S, key: 'names' }],
    ['fingers', '[data-fb-show-fingers]', 'Finger numbers', 'Suggests which finger plays each note.', 'fingering thumb hand piano', { simple: S, key: 'showFingers' }],
    ['shapes', '[data-fb-show-shapes]', 'Chord diagrams', 'Draws how to play each chord on your instrument.', 'chord shapes boxes grids pictures fretboard keyboard', { simple: S, key: 'measureShapes' }],
    ['positions', '[data-fb-show-pos]', 'Finger positions', 'Shows where each melody note sits on the fingerboard.', 'fretboard fingerboard strings frets where', { simple: S, key: 'showPos', needs: 'Diagrams for is set to Guitar or Violin' }],
    ['diagram-size', '[data-fb-shape-size]', 'Diagram size', 'Makes the pictures under the staff bigger or smaller.', 'large small zoom', { key: 'shapeSize', box: '.fb-size-range', needs: SHAPES }],
    ['sax', '[data-fb-show-sax]', 'Fingerings', 'Shows how to finger every melody note on your instrument.', 'saxophone sax keys chart valves slide trumpet flute clarinet recorder', { simple: S, key: 'saxFingers', needs: 'Diagrams for is set to your wind instrument or saxophone' }],
    ['chord-labels', '[data-fb-chord-labels]', 'Chord labels', 'Names chords by letter, or by their number in the key.', 'roman numerals nashville numbers I IV V letters analysis', { key: 'chordLabels' }],
    ['beats', '[data-fb-beat-counts]', 'Beat numbers', 'Writes the count under the notes so you can count along.', 'counting count 1 2 3 4 one and two and rhythm subdivide', { simple: S, key: 'beatCounts' }],
    ['name-style', '[data-fb-name-style]', 'Name style', 'Puts note names on the notes in color, or under the staff.', 'colors colored letters', { key: 'nameStyle', needs: 'Note names is on' }],
    ['bass-clef', '[data-fb-show-bass]', 'Bass clef', 'Shows the lower staff, usually played by the left hand.', 'left hand grand staff piano bass line', { simple: S, key: 'showBass', needs: 'the tune came with a bass line' }],
    ['bass-horn', '[data-fb-bass-horn]', 'Write bass for my instrument', 'Writes the bass line in your clef and key. It sounds the same.', 'transpose treble horn sax', { key: 'bassFor', needs: 'the tune has a bass line and your part is in treble clef' }],
    ['low-bass', '[data-fb-low-bass]', 'Bass note on E/A string', 'Keeps the lowest note of each guitar chord on the two thickest strings.', 'guitar low root strum', { key: 'lowBass' }],
    ['melody-top', '[data-fb-guitar-melody-top]', 'Melody on top (chord melody)', 'Chooses guitar chords with the tune on the highest string, so you can play both.', 'solo guitar fingerstyle arrangement', { key: 'guitarMelodyTop', needs: GUITAR }],
    ['guitar-voice', '[data-fb-guitar-voice], [data-fb-tools-guitar-voice]', 'How guitar shapes change', 'Picks shapes by how far your hand moves between chords.', 'voice leading smooth shell drop 2 drop 3 caged position neck common tones jazz comping', { key: 'guitarVoice', needs: GUITAR }],
    ['guitar-area', '[data-fb-guitar-area]', 'Where on the neck', 'Keeps guitar shapes near one part of the neck.', 'fret position up the neck open caged area', { key: 'guitarArea', needs: GUITAR }],
    ['grip-fingers', '[data-fb-grip-fingers]', 'Finger numbers on guitar shapes', 'Shows which finger presses each string: 1 is your pointer, 4 is your little finger.', 'fingering left hand which finger barre', { simple: S, key: 'gripFingers', needs: GUITAR }],
    ['guitar-shape', '[data-fb-quick-guitar-form]', 'Shape for this chord', 'Picks one shape for the chord you selected.', 'grip form barre open', { key: 'guitarForm', needs: GUITAR }],
    ['piano-voicing', '[data-fb-notation-voicing]', 'Piano voicing', 'Chooses how each chord’s notes are stacked on the keyboard.', 'inversion spread open close shell root position rootless quartal fourths drop 3 stride ballad block locked hands left hand two hands solo piano', { key: 'voicing', needs: 'Diagrams for is set to Piano' }],
  ]),
  ...list('melody', [
    ['melody', '[data-fb-melody]', 'Change the melody', 'Turns the tune upside down or backwards, or adds and removes notes.', 'variation inversion retrograde compose improvise easier', { simple: S, key: 'melody' }],
    ['rhythm', '[data-fb-rhythm]', 'Change the rhythm', 'Keeps the notes and changes how long each one lasts.', 'variation syncopation swing dotted bouncy', { simple: S, key: 'rhythm' }],
  ]),
  ...list('chords', [
    ['edit-chords', '[data-fb-chord-editor]', 'Edit a measure', 'Type your own chords for any measure.', 'change chord write bar reharmonize symbols', { simple: S, key: 'chordEdits' }],
    ['explore', '[data-fb-chord-select]', 'Chord explorer', 'See and hear any chord in the tune.', 'look up learn how to play notes in chord', { simple: S, box: '.fb-engine-subnav', also: '[data-fb-chord-step], [data-engine-inst]' }],
    ['shape-picker', '[data-fb-shape-picker] summary', 'Choose guitar shapes', 'Swap the shape used for each chord in this tune.', 'grips frets fingering barre open', { key: 'chordShapes', box: '.fb-disclosure', needs: GUITAR }],
    ['hear-chord', '[data-fb-chordplay]', 'Play chord', 'Hear the chord together, one note at a time, or every chord in the tune.', 'listen sound arpeggio progression broken', { simple: S, box: '.fb-chord-actions', also: '[data-fb-arpplay], [data-fb-progression]' }],
    ['theory-tool', 'input[name="fb-engine-mode"]', 'Voicings, triads and scales', 'Switches the explorer between voicings, three-note chords and matching scales.', 'inversions improvise', { box: '.fb-engine-modes' }],
    ['voicing', '[data-fb-voicing]', 'Voicing style', 'Chooses how each chord’s notes are stacked and how they move.', 'inversion inversions root position smooth voice leading shell open spread drop rootless quartal fourths stride ballad block locked hands solo piano', { key: 'voicing', needs: 'the explorer is on Piano' }],
    ['guitar-form', '[data-fb-guitar-form-sel]', 'Guitar form', 'Picks the shape family for the chord on show.', 'caged grip barre', { key: 'guitarForm', needs: GUITAR }],
    ['triad-inv', 'input[name="fb-triad-inv"]', 'Triad inversion', 'Changes which of the three notes is at the bottom.', 'root position first second triads 1 3 5', { box: '[data-fb-triad-inv]' }],
    ['triad-set', '[data-fb-guitar-triad-set]', 'Triad strings', 'Picks which three guitar strings play the triad.', 'string set guitar', { needs: 'the explorer is on Guitar' }],
    ['scales', '[data-fb-scales-list]', 'Matching scales', 'Lists scales you can improvise with over the chord.', 'mode modes dorian mixolydian blues solo improvise'],
    ['chord-list', '[data-fb-changes]', 'Chord list', 'Every chord in the tune, bar by bar. Press one to hear it.', 'changes progression chart all chords', { simple: S }],
    ['follow', '[data-fb-follow]', 'Scroll the sheet with the music', 'Turns the page for you while the music plays.', 'follow autoscroll page turn', { simple: S, key: 'follow' }],
  ]),
  ...list('harmony', [
    ['reharm', '[data-fb-theory="reharm"]', 'Reharmonize the tune', 'Finds new chords for the whole tune that still fit the melody, and says why each one works.', 'reharmonization reharm substitution substitute borrowed modal new chords arrange jazz different harmony', { simple: S, quiet: true, key: 'reharm', box: '.fb-reharm' }],
    ['reharm-take', '[data-fb-reharm-next]', 'Another version', 'Finds a different set of new chords for the same tune.', 'reharmonize again different shuffle variation', { simple: S, key: 'reharmTake', quiet: true, needs: 'Reharmonize the tune is on' }],
    chord('theorySevenths', 'Seventh chords', '7th maj7 jazz richer', { simple: S }),
    chord('theoryNinths', 'Dominant ninths', '9th g9 jazz extension'),
    chord('theoryColor', 'Rich extensions', '6/9 maj9 13 eleventh color jazz tension'),
    chord('theoryFlatNine', 'Flat-nine dominants', 'altered b9 7b9 tension minor'),
    chord('theoryApproach', 'ii–V approaches', 'two five one 251 ii v i cadence jazz'),
    chord('theorySecondary', 'Secondary dominants', 'v of v tonicization d7'),
    chord('theoryTritone', 'Tritone substitutions', 'tritone sub flat five substitute reharmonize'),
    chord('theoryBorrow', 'Borrowed minor iv over V', 'modal interchange mixture minor four'),
    chord('theoryWalk', 'Walk-up', 'climb steps bass line passing chords', { simple: S }),
    chord('theoryPassing', 'Passing diminished', 'dim diminished chromatic'),
    chord('theorySlide', 'Half-step slides', 'chromatic approach'),
    chord('theoryInterval', 'Harmonize melody', 'thirds sixths duet second voice harmony', { simple: S }),
  ]),
  ...list('band', [
    ['mode', '[data-fb-mode]', 'Play', 'Chooses who you hear: melody and band, band only, or just the click.', 'backing track play along solo only drums trade take turns minus one accompaniment', { simple: S, key: 'mode' }],
    ['singer', '[data-fb-singer]', 'Hire a singer', 'A computer voice sings the words in place of the melody instrument.', 'voice vocal vocals sing words lyrics', { simple: S, key: 'singer', also: '[data-singer-expand]' }],
    ['singerVoice', '[data-singer-voice]', 'Lead voice', 'Picks who sings, from bass to soprano.', 'singer soprano alto tenor baritone robot', { simple: S, key: 'singerVoice', also: '[data-singer-preview], [data-singer-compare]' }],
    ['singerOctave', '[data-singer-octave]', 'Sung octave', 'Moves the singer higher or lower than the written notes.', 'singer range pitch', { simple: S, key: 'singerOctave' }],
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
    singer('singerGroup', 'Vocal group', 'One singer, two, a lead with backing, or a four-part choir.', 'choir duet satb backing harmony solo', { simple: S }),
    singer('singerStyle', 'Vocal style', 'How the singer slides, swells and shakes the notes.', 'singer jazz pop classical'),
    knob('singerStyleAmount', 'Style strength', 'How strongly that style is used.', 'singer', { needs: 'a Vocal style is picked' }),
    singer('singerPartner', 'Duet partner', 'Who sings the second part.', 'singer second voice', { simple: S, needs: DUET }),
    singer('singerDirection', 'Partner harmony', 'Puts the second part above or below the tune.', 'singer higher lower', { simple: S, needs: DUET }),
    singer('singerBacking', 'Backing vowel', 'What the backing singers hold: Ooh, Ah or Oh.', 'singer', { needs: 'Vocal group is Lead + backing' }),
    singer('singerFocus', 'Hear parts', 'Hear one section of the choir by itself.', 'choir practice soprano alto tenor bass section', { simple: S, needs: 'Vocal group is SATB choir' }),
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
    knob('singerLevel', 'Level', 'How loud the singer is.', 'singer volume voice', { simple: S }),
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
    ['listen', '[data-fb-listen]', 'Listen to me play', 'Uses your microphone to grade each note. Nothing is recorded or sent.', 'mic microphone grade score check practice feedback', { simple: S }],
    ['style', '[data-fb-style]', 'Band style', 'Changes the groove the drums, bass and chords play.', 'swing rock pop bossa nova latin ballad waltz jazz genre groove', { simple: S, key: 'style' }],
    ['feel', '[data-fb-feel]', 'Feel', 'Straight eighth notes are even. Swing makes them long–short.', 'swing swung straight shuffle bounce', { simple: S, key: 'feel' }],
    ['adaptive', '[data-fb-adaptive]', 'Responsive band', 'The band leaves space for the melody and fills the gaps.', 'interactive fills listens room crowded covers', { key: 'adaptiveBand' }],
    ['players-in', '.fb-ens-players', 'Who is in the band', 'Untick a player to take that part yourself, or to hear a smaller band.', 'mute solo minus one trio duo without drums no bass turn off members play along', { simple: S, key: 'sitOut', box: '.fb-ens-players', also: '[data-fb-player-in]' }],
    ['band-shape', '[data-fb-band-shape]', 'How the band grows', 'Steady stays the same. Build up starts small and adds more each time around.', 'dynamics louder quieter energy intensity build arrangement chorus', { key: 'bandShape' }],
    ['ensemble', '[data-fb-ensemble-map]', 'Who plays where', 'Shows how high and low each player goes, and what they leave out for the tune.', 'register range overlap crowded clash space ensemble', { quiet: true, box: '[data-fb-ensemble-view]', also: '[data-fb-ensemble-notes]' }],
    ['humanize', '[data-fb-humanize]', 'Humanize band', 'Zero is exact, like a machine. Higher sounds more like people.', 'human feel timing loose tight robot', { key: 'humanize' }],
    ['click', '[data-fb-click]', 'Metronome', 'Chooses which beats click, or turns the click off.', 'click beat count in countoff tick time backbeat', { simple: S, key: 'click' }],
    ['bassline', '[data-fb-bassline]', 'Bass player', 'Plays the printed bass line, or makes one up.', 'walking bass', { key: 'bassLine', needs: 'the tune came with a bass line' }],
    ['comp-tone', '[data-fb-comp-tone]', 'Band chords', 'Who plays the chords: piano, guitar, or both sharing the job.', 'comping sound instrument accompaniment', { key: 'compTone' }],
    ['bass-tone', '[data-fb-bass-tone]', 'Bass sound', 'Upright bass or electric bass.', 'double bass', { key: 'bassTone' }],
    ['kit-tone', '[data-fb-kit-tone]', 'Drum kit', 'Drums played with sticks or with brushes.', 'drums sound', { key: 'kitTone' }],
    ['lead', '[data-fb-lead]', 'Melody sound', 'Which instrument plays the tune.', 'sax flute piano instrument sound', { simple: S, key: 'lead' }],
    ['synth', '[data-fb-synth]', 'Synth only', 'Uses computer sounds instead of recordings.', 'samples loading slow internet'],
    ['loop', '[data-fb-loop]', 'Loop', 'Repeats the bars you choose, over and over.', 'repeat section practice bars measures again', { simple: S, key: 'loop', box: '.fb-loop', also: '[data-fb-from], [data-fb-to], [data-fb-reset-loop]' }],
    ['venue', '[data-fb-venue]', 'Venue', 'The room the band plays in, from dry to a big hall.', 'reverb echo hall club room space', { key: 'venue' }],
    ['roomMix', '[data-fb-space="roomMix"]', 'Room mix', 'How much echo you hear.', 'reverb echo wet dry', { key: 'roomMix' }],
    ['stageWidth', '[data-fb-space="stageWidth"]', 'Stage width', 'Spreads the players from left to right.', 'stereo pan headphones', { key: 'stageWidth' }],
    ['vocalClarity', '[data-fb-space="vocalClarity"]', 'Vocal clarity', 'Quiets the band a little while someone sings.', 'singer words hear duck', { key: 'vocalClarity' }],
    volume('melody', 'Melody', 'tune'), volume('piano', 'Chords', 'piano guitar'), volume('bass', 'Bass', 'low'), volume('drums', 'Drums', 'percussion'), volume('click', 'Click', 'metronome'),
  ]),
  ...list('notes', [
    ['story', '#fbLinerHead', 'Tune story', 'Where the tune comes from, how it is played and what to listen for.', 'history composer about facts who wrote', { simple: S }],
  ]),
  ...list('top', [
    ['tempo', '[data-fb-tempo-num]', 'Tempo', 'How fast the music goes, in beats per minute.', 'speed slow slower fast faster bpm'],
    ['player', '[data-fb-player]', 'I play', 'Sets up the sheet for your instrument in one step.', 'my instrument piano guitar violin sax flute trumpet voice choose'],
    ['colors', '[data-fb-colors]', 'Colored notes', 'Puts a colored letter on every note.', 'color colours names letters rainbow'],
    ['chord-symbols', '[data-quick-chords]', 'Chord symbols', 'Shows or hides the chord names over the staff.', 'letters hide'],
    ['tab', '[data-fb-show-tab]', 'Tab', 'Shows guitar string and fret numbers under the staff.', 'tablature guitar frets', { needs: 'you are in Fake Book view' }],
    ['drum-view', '[data-fb-view="drums"]', 'Drum view', 'Shows what the drummer plays.', 'drums notation groove percussion'],
    ['speedup', '[data-fb-speedup]', 'Speed trainer', 'Goes a little faster each time the loop comes round.', 'practice faster tempo gradually'],
    ['phrase', '[data-phrase] summary', 'Phrase practice', 'Listen to two bars, then echo them or play along.', 'midi keyboard connect wait for me call and response memory'],
    ['guided', '[data-rep] summary', 'Guided practice', 'Learns the tune with you, one step at a time.', 'lesson steps teach help learn'],
    ['contrast', '[data-reading-contrast]', 'High contrast', 'Darker notes on a plain background, easier to see.', 'accessibility vision dark black'],
    ['large-print', '[data-reading-print]', 'Large print', 'Prints the music bigger.', 'accessibility paper vision'],
    ['chord-scale', '[data-study="chordScale"]', 'Chord symbol size', 'Makes the chord names bigger.', 'large letters'],
    ['lyric-scale', '[data-study="lyricScale"]', 'Lyric size', 'Makes the words bigger.', 'large text'],
    ['fingerings', '[data-study="saxFingers"]', 'Fingerings', 'Shows which keys, valves, slide position or string to use under each note.', 'fingering chart trumpet valves trombone slide clarinet flute recorder sax cello bass horn', { needs: 'I play is set to a wind instrument, cello or bass' }],
    ['note-range', '[data-study="noteRange"]', 'Notes I know', 'Keeps the tune inside the notes you can play.', 'range beginner first year high low octave', { needs: 'I play is set to a band or orchestra instrument' }],
    ['fit-notes', '[data-study="fitNotes"]', 'Move notes that don’t fit', 'Moves part of the tune up or down an octave when your instrument can’t reach it.', 'range octave too high too low', { needs: 'I play is set to a band or orchestra instrument' }],
    ['easy-key', '[data-fb-easy-key]', 'Easiest key', 'Moves the tune to the key that is easiest on your instrument.', 'transpose simple sharps flats', { needs: 'an easier key exists for your instrument' }],
    ['articulation', '[data-study="articulation"]', 'Articulation', 'Adds slurs, short notes and bow directions, and plays them that way.', 'slur tongue staccato legato bowing down bow up bow swing', { needs: 'I play is set to a wind or bowed instrument' }],
    ['breaths', '[data-study="breathHints"]', 'Breath marks', 'Shows good places to breathe.', 'breathe air phrase comma', { needs: 'I play is set to a wind instrument or Voice' }],
    ['solfege', '[data-study="solfege"]', 'Movable Do', 'Writes do, re, mi under the notes.', 'solfege solfa sing', { needs: 'I play is set to Voice' }],
    ['print', '.fb-main-actions [data-fb-print]', 'Print music', 'Prints this sheet on letter paper.', 'paper pdf save'],
    ['midi', '[data-fb-export-midi]', 'Download MIDI file', 'Saves the tune and band for other music programs.', 'export daw garageband musescore'],
    ['share', '[data-fb-share]', 'Share a link to this song', 'Copies a link that opens this song on any computer.', 'send copy url'],
    ['stand', '[data-fb-stand]', 'Stand mode', 'Fills the screen with the music.', 'full screen fullscreen perform projector'],
    ['undo', '[data-fb-undo]', 'Undo', 'Takes back your last change.', 'mistake back oops ctrl z'],
    ['view', '[data-guide-view]', 'Simple or Everything', 'Simple shows the settings most people use. Everything shows them all.', 'fewer more hidden missing settings view advanced all'],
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
  found = found.map(r => ({ item: r.item, score: r.score * (r.item.simple || r.item.tab === 'top' ? 1.5 : 1) })).sort((a, b) => b.score - a.score);
  return found.filter(r => r.score >= found[0].score * .12).slice(0, limit).map(r => r.item);
}

/* ================================================================ Simple view
   used: the settings that differ from the start. Simple view never hides one of those. */
export const inSimple = (entry, used) => !!entry.simple || (!!entry.key && used.has(entry.key));

/* What the page remembers. Someone new starts in Simple with explanations; someone with saved settings keeps the
   full panel they know until they choose otherwise. */
export function cleanGuide(saved, newcomer) {
  const ok = saved && typeof saved === 'object';
  return { view: ok && ['simple', 'all'].includes(saved.view) ? saved.view : newcomer ? 'simple' : 'all',
    explain: ok && typeof saved.explain === 'boolean' ? saved.explain : newcomer };
}
