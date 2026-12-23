# Library metadata for the violin favourites. merge.py adds each entry on top of its converted score
# (key, time, pickup, staves) and writes it into data/score-library.json.
E = {}

E['paganini-caprice-24'] = dict(
  title='Caprice No. 24 in A minor, Op. 1',
  subtitle='Niccolò Paganini · solo violin · theme, eleven variations and finale · complete',
  composer='Niccolò Paganini', keyName='A minor', tempo=120, tempoText='Quasi presto · practice ♩ = 120',
  instrument='violin', complete=True,
  sections=[
    dict(bar=1, label='Theme', name='Tema'),
    dict(bar=13, label='Var. 1', name='Leaping triplet arpeggios'),
    dict(bar=25, label='Var. 2', name='Trilling semitones'),
    dict(bar=37, label='Var. 3', name='Octaves on two strings'),
    dict(bar=49, label='Var. 4', name='Chromatic runs down from the top'),
    dict(bar=61, label='Var. 5', name='Leaps across the strings'),
    dict(bar=73, label='Var. 6', name='Thirds and tenths'),
    dict(bar=85, label='Var. 7', name='Triplets in 3/4'),
    dict(bar=97, label='Var. 8', name='Three-note chords'),
    dict(bar=109, label='Var. 9', name='Left-hand pizzicato'),
    dict(bar=121, label='Var. 10', name='High on the E string'),
    dict(bar=133, label='Var. 11', name='Broken chords and wide arpeggios'),
    dict(bar=145, label='Finale', name='Finale'),
  ],
  guide=[
    dict(bars='1-4', text='The theme, first half (played twice): a short-long figure on A, then the same on E. Every variation keeps this harmony: A minor, then E major.'),
    dict(bars='5-12', text='The theme, second half (played twice): the figure walks down a sequence of chords (A, D minor, G, C, F, A minor) to a cadence on A.'),
    dict(bars='13-16', text='Variation 1: the theme’s notes become triplet arpeggios that leap down two octaves, each one started with a grace-note flick.'),
    dict(bars='17-24', text='Variation 1, second half: the same sequence of chords, now as rising and falling arpeggios.'),
    dict(bars='25-36', text='Variation 2: the melody wobbles between neighbouring semitones (A–G♯–A–G♯) like a written-out trill, then runs up the scale.'),
    dict(bars='37-48', text='Variation 3: slow octaves played on two strings at once (“terza e quarta”, the third and fourth strings). Listen for the dark, singing tone.'),
    dict(bars='49-60', text='Variation 4: each bar leaps up to the top of the violin and slides down chromatically, one semitone at a time.'),
    dict(bars='61-72', text='Variation 5: the bow jumps between a low note and a high one, two or three octaves apart, so the line sounds like two players.'),
    dict(bars='73-84', text='Variation 6: the theme in thirds and tenths: two notes at once, moving smoothly in parallel.'),
    dict(bars='85-96', text='Variation 7: the time changes to 3/4. Turn-like triplets on the beat, then a fast scale across two octaves.'),
    dict(bars='97-108', text='Variation 8: three-note chords that cross all four strings, the hardest bowing in the piece.'),
    dict(bars='109-120', text='Variation 9: back in 2/4. Paganini marks left-hand pizzicato: the fingers pluck notes while the bow plays others.'),
    dict(bars='121-132', text='Variation 10: the melody climbs high on the E string, with long notes and quick chromatic slides.'),
    dict(bars='133-144', text='Variation 11: broken chords alternate between low and high pairs of strings, then arpeggios sweep through four octaves.'),
    dict(bars='145-151', text='Finale: soft arpeggios through three octaves answered by loud broken chords on the dominant.'),
    dict(bars='152-158', text='The key changes to A major. Each arpeggio climbs higher than the last, then trills on low A lead to the final ff chord.'),
  ],
  source=dict(
    label='Mutopia Project 2000, typeset by Mutopia contributors after the Ricordi edition (Milan, 1836) · theme and eleven variations combined into one score',
    license='CC BY-SA 4.0',
    url='https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=2000',
    full='/assets/scores/paganini/caprice-24.pdf'),
)

PDMX = 'released CC0 by its uploader (PDMX dataset, Zenodo record 15571083) · adapted to interactive notation'

E['saint-saens-the-swan-violin'] = dict(
  title='“The Swan” (Le cygne) from The Carnival of the Animals',
  subtitle='Camille Saint-Saëns, 1886 · arranged for violin and piano · complete',
  composer='Camille Saint-Saëns', keyName='G major', tempo=72, tempoText='Andantino grazioso · practice ♩ = 72',
  instrument='violin', complete=True,
  sections=[
    dict(bar=1, label='A', name='Rippling introduction and theme'),
    dict(bar=10, label='B', name='Wandering middle'),
    dict(bar=18, label='A', name='Theme returns'),
    dict(bar=25, label='C', name='Coda'),
  ],
  guide=[
    dict(bars='1', text='The piano starts the rippling sixteenth-note arpeggios, pp. The ripples never stop: this is the water the swan glides on.'),
    dict(bars='2-9', text='The violin enters with the long, slurred theme, written for cello and played here an octave higher. Count how few notes it plays against the piano’s hundreds: the swan glides, the water moves.'),
    dict(bars='10-17', text='The melody wanders through new keys and climbs higher. A violinist shifts smoothly up the string here so the line never breaks.'),
    dict(bars='18-24', text='The opening theme returns (bars 18–21 repeat bars 2–5). A brief swell, then back to p.'),
    dict(bars='25-28', text='The violin settles on a long, high G held for more than a bar and a half and fades pp as the ripples come to rest.'),
  ],
  source=dict(
    label='MuseScore community edition “Saint-Saëns: Le Cygne (Violin)” by ELDT, violin and piano · ' + PDMX + ' · checked note by note against its MIDI',
    license='CC0 1.0', url='https://musescore.com/eldt/scores/2180726',
    full='/assets/scores/saint-saens/the-swan-violin-piano.pdf', fullLabel='Complete violin and piano score (PDF)'),
)

E['elgar-salut-damour-violin'] = dict(
  title='Salut d’Amour (Liebesgruss), Op. 12 (1888)',
  subtitle='Edward Elgar · violin and piano · complete',
  composer='Edward Elgar', keyName='E major', tempo=72, tempoText='Andantino · practice ♩ = 72',
  instrument='violin', complete=True,
  sections=[
    dict(bar=1, label='Intro', name='Introduction'),
    dict(bar=3, label='A', name='The melody (repeated)'),
    dict(bar=21, label='B', name='Middle section in G major'),
    dict(bar=35, label='A', name='Return in E major'),
    dict(bar=59, label='Climax', name='The climax'),
    dict(bar=71, label='Coda', name='Coda'),
  ],
  guide=[
    dict(bars='1-2', text='Two bars of gently rocking piano accompaniment set the tempo.'),
    dict(bars='3-16', text='The love-song melody on the violin, p. It moves mostly by step and lifts at the end of each phrase; it swells to f in bar 13 and falls back. The repeat sign sends the players back to bar 3.'),
    dict(bars='17-18', text='First ending: the phrase turns back to the start of the melody.'),
    dict(bars='19-20', text='Second ending: the same phrase now opens a door to a new key.'),
    dict(bars='21-34', text='The middle section in G major, pp: the violin’s line is quieter and more searching, warming to f in bar 31 and fading to pp.'),
    dict(bars='35-41', text='Back in E major. Bars 37–38 are marked as harmonics in the score: the player touches the string lightly for a pure, whistling tone (the notation shows the pitches that sound).'),
    dict(bars='42-58', text='The melody grows, with a burst of f in bar 42, then gathers itself again from p.'),
    dict(bars='59-70', text='The climax: ff in bars 59 and 68, the violin at its fullest, high on the E string.'),
    dict(bars='71-78', text='The coda, pp: the music slows and the piano echoes the opening idea.'),
    dict(bars='79-86', text='The piano takes the melody while the violin holds a high E above it to the end, like a held breath.'),
  ],
  source=dict(
    label='MuseScore community edition “Salut d’amour” by goodcyrus (an edition in B♭ with violin fingerings) · ' + PDMX + ' · moved back to Elgar’s key of E major and checked note by note against its MIDI',
    license='CC0 1.0', url='https://musescore.com/user/23131141/scores/5974176',
    full='/assets/scores/elgar/salut-damour-b-flat-edition.pdf', fullLabel='Complete source edition, in B♭ (PDF)'),
)

E['massenet-meditation-violin'] = dict(
  title='“Méditation” from Thaïs (1894)',
  subtitle='Jules Massenet · violin and piano, in Massenet’s key of D major · complete',
  composer='Jules Massenet', keyName='D major', tempo=54, tempoText='Andante religioso · practice ♩ = 54',
  instrument='violin', complete=True,
  sections=[
    dict(bar=1, label='Intro', name='Introduction'),
    dict(bar=3, label='A', name='The theme'),
    dict(bar=21, label='B', name='Passionate middle'),
    dict(bar=40, label='A', name='The theme returns'),
    dict(bar=58, label='Coda', name='Coda'),
  ],
  guide=[
    dict(bars='1-2', text='Piano introduction. In the opera the harp plays these rippling chords while the curtain is down, between two scenes.'),
    dict(bars='3-20', text='The theme on the violin, starting on a high F♯: a long, mostly stepwise melody. Compare the quiet phrases with the sudden swells in bars 10, 14 and 18.'),
    dict(bars='21-39', text='The middle section grows agitated, climbs to its loudest point (ff) in bar 32, then calms by bar 39. This is Thaïs wrestling with her decision.'),
    dict(bars='40-57', text='The theme returns softly, almost exactly as in bars 3–20.'),
    dict(bars='58-71', text='A closing section with final swells, then the violin drifts up into its highest register and fades away.'),
  ],
  source=dict(
    label='MuseScore community edition by Avery Bell (a transcription for tuba and piano) · marked public domain by its uploader (PDMX dataset) · moved back to Massenet’s key of D major with the solo line two octaves up, where the violin plays it',
    license='Public domain (uploader’s dedication)', url='https://musescore.com/user/31447/scores/2096176',
    full='/assets/scores/massenet/meditation-tuba-piano.pdf', fullLabel='Complete source edition, tuba and piano in B♭ (PDF)'),
)

E['tchaikovsky-violin-concerto-1'] = dict(
  title='Violin Concerto in D major, Op. 35 — first movement',
  subtitle='Pyotr Ilyich Tchaikovsky, 1878 · solo violin and orchestra · complete movement',
  composer='Pyotr Ilyich Tchaikovsky', keyName='D major', tempo=112, tempoText='Allegro moderato · practice ♩ = 112',
  instrument='strings', complete=True,
  sections=[
    dict(bar=1, label='Intro', name='Orchestral introduction'),
    dict(bar=23, label='Solo', name='The soloist enters'),
    dict(bar=28, label='T1', name='First theme'),
    dict(bar=69, label='T2', name='Second theme'),
    dict(bar=127, label='Tutti', name='The orchestra’s polonaise'),
    dict(bar=162, label='Dev', name='Development'),
    dict(bar=211, label='Cad', name='Cadenza'),
    dict(bar=213, label='Recap', name='Recapitulation: the flute takes the theme'),
    dict(bar=253, label='T2', name='Second theme returns'),
    dict(bar=304, label='Coda', name='Coda: Allegro giusto'),
  ],
  guide=[
    dict(bars='1-22', text='Allegro moderato. The violins hint softly at a tune that is not the main theme, then the orchestra builds up and waits. The soloist has not played yet; mute the other staves and you will see an empty solo line.'),
    dict(bars='23-27', text='The soloist enters with a short, free passage, a mini cadenza that climbs from a low A up to E6 and settles, ritardando, on the dominant.'),
    dict(bars='28-48', text='Moderato assai: the solo violin sings the first theme, dolce from bar 31, while the orchestra only accompanies.'),
    dict(bars='49-68', text='The theme breaks into running triplets and sixteenths. At bar 63 the violin leaps across strings, ff, with bouncing bow strokes.'),
    dict(bars='69-80', text='The second theme, p, in E major: a rocking figure (A–G♯–B, A–G♯–B) marked to be played with great expression.'),
    dict(bars='81-106', text='The second theme again an octave lower, sul G: the whole melody on the violin’s lowest string for a darker, warmer sound.'),
    dict(bars='107-126', text='Più mosso, Poco più lento, più mosso: the tempo pushes and pulls while the violin builds a virtuoso run-up of triplet arpeggios to a top C♯7 in bar 127.'),
    dict(bars='127-161', text='Moderato assai: the full orchestra takes the first theme as a grand polonaise. The soloist rests: count the bars of rest in the solo line.'),
    dict(bars='162-206', text='Development, molto sostenuto: the violin plays the theme in C major in double stops (two notes at once), then breaks it into fragments that pass through new keys.'),
    dict(bars='207-210', text='Solo, ff: the violin hammers out chords as the orchestra drops away.'),
    dict(bars='211-212', text='The cadenza, the soloist alone, written out by Tchaikovsky and unnumbered in the score (all of its bars show as bar 212 here, as in the PDF they are numbered X1–X12). Huge chords, then Quasi andante and meno mosso: the first theme slowly, and a trill that the orchestra joins.'),
    dict(bars='213-233', text='Recapitulation, a tempo: the flute plays the first theme while the soloist keeps trilling and adds arpeggios around it, dolce from bar 216.'),
    dict(bars='234-252', text='Grazioso: the running triplets and sixteenths return, as in bars 49–68.'),
    dict(bars='253-283', text='The second theme returns (con molto espressione), now in the home key.'),
    dict(bars='284-303', text='Più mosso, Poco più lento, Più mosso again: the build-up returns.'),
    dict(bars='304-339', text='Coda, Allegro giusto: the theme in its fastest form, stringendo from bar 317 and più mosso from bar 325, to the ff ending. Audiences often clap here, before the slow movement.'),
  ],
  source=dict(
    label='MuseScore community full score by kuwitt · ' + PDMX + ' · one corrupt solo bar repaired, hidden layout notes removed and measured tremolos written out (see scripts/score-import/sources/violin-favorites), then checked note by note against its MIDI',
    license='CC0 1.0', url='https://musescore.com/user/660611/scores/4988702',
    full='/assets/scores/tchaikovsky/violin-concerto-1.pdf', fullLabel='Complete full score of the movement (PDF)'),
)

E['mendelssohn-violin-concerto-1'] = dict(
  title='Violin Concerto in E minor, Op. 64 — first movement',
  subtitle='Felix Mendelssohn, 1844 · the solo violin part, with the orchestra’s tuttis written in · complete movement',
  composer='Felix Mendelssohn', keyName='E minor', tempo=176, tempoText='Allegro molto appassionato · practice ♩ = 176',
  instrument='violin', complete=True,
  sections=[
    dict(bar=1, label='T1', name='The violin enters at once'),
    dict(bar=47, label='Tutti', name='The orchestra’s turn'),
    dict(bar=129, label='T2', name='Second theme over a low G'),
    dict(bar=226, label='Dev', name='Development'),
    dict(bar=299, label='Cad', name='Cadenza'),
    dict(bar=330, label='Recap', name='Recapitulation under the arpeggios'),
    dict(bar=375, label='T2', name='Second theme in E major'),
    dict(bar=412, label='E min', name='Back to E minor'),
    dict(bar=473, label='Coda', name='Coda'),
  ],
  guide=[
    dict(bars='1', text='One and a half bars of murmuring accompaniment (written into this part so it plays alone). No long orchestral introduction: Mendelssohn breaks the old rule.'),
    dict(bars='2-46', text='The violin enters high on B5 with the passionate first theme, then spins it into faster and faster figures, octaves and broken chords.'),
    dict(bars='47-128', text='The orchestra restates the theme ff (its lines are written into this edition); then the soloist returns with brilliant passagework that calms and sinks down to the violin’s lowest note.'),
    dict(bars='129-136', text='The famous moment: the violin holds its lowest open G for eight bars while, in the orchestra, flutes and clarinets play the quiet second theme in G major.'),
    dict(bars='137-225', text='The violin takes the second theme itself, then the music gathers energy and returns to the restless mood of the opening.'),
    dict(bars='226-298', text='Development: the first theme in fragments through new keys, building toward the cadenza.'),
    dict(bars='299-305', text='The cadenza, written out by Mendelssohn and placed in the middle of the movement instead of near the end, another rule broken. Free, unmeasured bars of sweeping arpeggios.'),
    dict(bars='306-329', text='Chords and grace-note leaps, then triplet arpeggios across all four strings that gradually settle into a steady rhythm.'),
    dict(bars='330-374', text='The arpeggios become even sixteenths (bounced off the string, ricochet) and keep going while the orchestra brings back the first theme underneath: the recapitulation sneaks in under the soloist.'),
    dict(bars='375-411', text='The second theme returns, now in E major.'),
    dict(bars='412-472', text='Back in E minor: the first theme’s energy returns and builds.'),
    dict(bars='473-526', text='The coda drives faster to the end. The last bars hold a single low B (the bassoon’s note in the orchestra) that leads straight into the slow movement without a break.'),
  ],
  source=dict(
    label='MuseScore community edition of the solo part by Chromcor, with the orchestra’s tuttis written in · ' + PDMX + ' · measured tremolos written out, then checked note by note against its MIDI',
    license='CC0 1.0', url='https://musescore.com/user/26932368/scores/5173331',
    full='/assets/scores/mendelssohn/violin-concerto-1-solo.pdf', fullLabel='Complete solo part of the movement (PDF)'),
)

E['bach-chaconne'] = dict(
  title='Chaconne (Ciaccona) from Partita No. 2 in D minor, BWV 1004',
  subtitle='Johann Sebastian Bach, about 1720 · solo violin · complete',
  composer='Johann Sebastian Bach', keyName='D minor', tempo=60, tempoText='Ciaccona · practice ♩ = 60',
  instrument='violin', complete=True, startMeasure=2,
  sections=[
    dict(bar=1, label='Theme', name='The theme in D minor'),
    dict(bar=10, label='Var.', name='Variations in D minor'),
    dict(bar=89, label='Arp.', name='The arpeggio variations'),
    dict(bar=121, label='Var.', name='Running variations close the minor part'),
    dict(bar=133, label='Major', name='D major'),
    dict(bar=209, label='Minor', name='Back to D minor'),
    dict(bar=249, label='Theme', name='The theme returns'),
  ],
  guide=[
    dict(bars='1-9', text='The theme: slow chords in the rhythm of a sarabande, with the weight on the second beat. Underneath, the bass walks down D–C–B♭–A. Each of the roughly sixty short variations that follow keeps this four-bar pattern of chords.'),
    dict(bars='10-33', text='The first variations: the chords loosen into dotted rhythms and then into running sixteenths, but the bass line is still there inside the single violin line.'),
    dict(bars='34-88', text='Longer, faster lines: in several variations the bass slides down chromatically (D–C♯–C–B–B♭–A), the old “lament” bass. Listen for it at the bottom of each pattern.'),
    dict(bars='89-120', text='Arpeggio: Bach writes only the chords and the word “arpeggio”, and the violinist breaks each chord across the strings in a pattern of their choice. One violin sounds like three or four voices.'),
    dict(bars='121-132', text='Rushing thirty-second notes and a last stormy variation close the minor-key part.'),
    dict(bars='133-176', text='The key changes to D major: calm, hymn-like chords. Many listeners hear this middle part as consolation after grief.'),
    dict(bars='177-200', text='Repeated notes like a distant fanfare, then the major-key variations grow brighter and busier.'),
    dict(bars='201-208', text='Arpeggios again, in D major, before the music turns back to the minor.'),
    dict(bars='209-248', text='Back in D minor: the variations build in intensity, with fast triplets and runs covering the whole violin.'),
    dict(bars='249-257', text='The theme returns, as at the start, and the Chaconne ends on a single bare D.'),
  ],
  source=dict(
    label='MuseScore community edition of the Partita by Musemeister, the Chaconne movement · ' + PDMX + ' · checked note by note against its MIDI',
    license='CC0 1.0', url='https://musescore.com/user/13502736/scores/5495876',
    full='/assets/scores/bach/chaconne-bwv1004.pdf', fullLabel='Complete Chaconne (PDF)'),
)
