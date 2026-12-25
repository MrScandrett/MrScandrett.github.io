(() => {
  'use strict';
  // Degrees are relative to major. Keep spelling separate from pitch class.
  const families = {
    'Major modes': [
      ['Major (Ionian)', '1 2 3 4 5 6 7', '7', 'Hold 5 and sing 7 up to 1. Now sing 4 down to 3. Those two half steps explain how a dominant seventh chord settles into major.'],
      ['Dorian', '1 2 b3 4 5 6 b7', '6', 'Keep the minor third sounding in your memory. The natural sixth makes the chord on 4 major. Alternate that chord with the minor home chord.'],
      ['Phrygian', '1 b2 b3 4 5 b6 b7', 'b2', 'Slide down from ♭2 to home. Then move the entire major chord on ♭2 down to the minor tonic and listen for two half-step descents.'],
      ['Lydian', '1 2 3 #4 5 6 7', '#4', 'Sustain a major home chord and add ♯4. It sits a whole step above 3 and a half step below 5. Try ending on it before resolving up.'],
      ['Mixolydian', '1 2 3 4 5 6 b7', 'b7', 'The major third and flat seventh form a tritone. Keep returning to 1 in the bass so this dominant seventh sound feels like home.'],
      ['Natural minor (Aeolian)', '1 2 b3 4 5 b6 b7', 'b6', 'Sing ♭6 down to 5, then ♭7 up to 1. Only the first pair moves by half step. Compare the ending with harmonic minor.'],
      ['Locrian', '1 b2 b3 4 b5 b6 b7', 'b5', 'Stack 1, ♭3 and ♭5. Both gaps are minor thirds. Repeat the bass note to establish home despite the diminished chord.']
    ],
    'Harmonic minor modes': [
      ['Harmonic minor','1 2 b3 4 5 b6 7','7','The raised seventh turns the chord on 5 major. Sing the three-semitone leap from ♭6 to 7 slowly, then resolve up one semitone.'],
      ['Locrian ♮6','1 b2 b3 4 b5 6 b7','6','Start on the second degree of harmonic minor. Leap from ♭5 to 6 and notice how close 6 now sits to ♭7.'],
      ['Ionian ♯5','1 2 3 4 #5 6 7','#5','Play the augmented home triad in equal four-semitone jumps. Moving ♯5 up to 6 breaks that symmetry.'],
      ['Dorian ♯4','1 2 b3 #4 5 6 b7','#4','Frame the leap from ♭3 to ♯4 with a minor chord. The upper note leads straight into 5.'],
      ['Phrygian dominant','1 b2 3 4 5 b6 b7','3','Begin on degree 5 of harmonic minor. The gap from ♭2 to 3 lands on a major third above home. Compare ordinary Phrygian.'],
      ['Lydian ♯2','1 #2 3 #4 5 6 7','#2','Approach 3 from ♯2 and 5 from ♯4. Both approaches squeeze upward by a semitone.'],
      ['Ultralocrian','1 b2 b3 b4 b5 b6 bb7','bb7','Take every other tone from 1. The double-flat seventh completes a diminished seventh chord with four equal minor-third divisions.']
    ],
    'Melodic minor modes': [
      ['Melodic minor (jazz)','1 2 b3 4 5 6 7','6','Lower only the third of major. The natural sixth smooths the climb to 7. Jazz practice often keeps this form both ways. Classical exercises often descend in natural minor.'],
      ['Dorian ♭2','1 b2 b3 4 5 6 b7','b2','Play the first four notes of Phrygian and the upper portion of Dorian. Listen for the tritone between ♭3 and 6.'],
      ['Lydian augmented','1 2 3 #4 #5 6 7','#5','Climb in whole steps from 1 through ♯5. The half step to 6 gives the line a landing point.'],
      ['Lydian dominant','1 2 3 #4 5 6 b7','#4','Add ♯4 above a dominant seventh chord. An octave higher this same color is called ♯11. Resolve it up to 5.'],
      ['Mixolydian ♭6','1 2 3 4 5 b6 b7','b6','Play a major chord and answer it with the minor chord on 4. The change from 5 to ♭6 supplies the minor third of that second chord.'],
      ['Locrian ♮2','1 2 b3 4 b5 b6 b7','2','Play 1, ♭3, ♭5 and ♭7 as a half-diminished seventh. Add 2 above the octave to hear a natural ninth.'],
      ['Altered (super Locrian)','1 b2 #2 3 b5 b6 b7','b5','Over a dominant seventh shell of 1, 3 and ♭7, try both altered ninths (♭2 and ♯2). The two altered fifth sounds surround the missing perfect fifth.']
    ],
    'Pentatonic & blues': [
      ['Major pentatonic','1 2 3 5 6','3','Remove 4 and 7 from major. All half steps disappear. Answer the gap from 3 to 5 with the same size leap from 6 to the octave.'],
      ['Minor pentatonic','1 b3 4 5 b7','b3','Leave out 2 and ♭6 from natural minor. Bend or slide toward ♭3, then answer with a leap from 5 to ♭7.'],
      ['Major blues','1 2 b3 3 5 6','b3','Pass through ♭3 between 2 and 3. Try delaying 3 until the downbeat. A singer can shade pitches between these piano keys.'],
      ['Minor blues','1 b3 4 b5 5 b7','b5','Insert ♭5 into minor pentatonic. Play 4–♭5–5 quickly, then linger on ♭5 to hear the change in tension.'],
      ['Suspended pentatonic','1 2 4 5 b7','4','Without a third the melody leaves major or minor open. Sustain 4, then supply a third with your voice.'],
      ['Kumoi','1 2 b3 5 6','b3','Lower the third of major pentatonic and change nothing else. The minor third and natural sixth are a tritone apart, so play them together, then let them settle to 2 and 5.','Books disagree on this name. Some give kumoi as 1 ♭2 4 5 ♭6, a Japanese koto tuning.'],
      ['Hirojoshi','1 2 b3 5 b6','b6','Two half steps, 2–♭3 and 5–♭6, sit beside wide leaps of four semitones. Sing ♭6 down to 5, then leap from 5 down to ♭3.','Also written hirajoshi, a koto tuning. Other books list 1 3 ♯4 5 7 or 1 ♭2 4 ♭5 ♭7: the same tuning counted from a different home note.']
    ],
    'Symmetric': [
      ['Whole tone','1 2 3 #4 #5 b7','#4','Every step is equal. Start a whole step higher and you get the same pitches. Alternate the two augmented triads hiding in the scale.'],
      ['Diminished half–whole','1 b2 #2 3 #4 5 6 b7','b2','Start with a half step and alternate. Play 1, 3, 5 and ♭7, then decorate the chord with ♭2 or 6.'],
      ['Diminished whole–half','1 2 b3 4 b5 b6 6 7','b5','Skip every second pitch to find a diminished seventh chord. Start on 2 instead to uncover a second one.'],
      ['Augmented hexatonic','1 #2 3 5 #5 7','#5','Alternate three semitones and one. Separate alternating tones into two augmented triads and move one into the other by half step in the nearest inversion.'],
      ['Chromatic','1 b2 2 b3 3 4 #4 5 b6 6 b7 7','7','All twelve piano pitches are available. Aim for a chord tone on each strong beat and use the neighboring half steps as approaches.']
    ],
    'More seven-note scales': [
      ['Harmonic major','1 2 3 4 5 b6 7','b6','Lower 6 in major. The chord on 4 becomes minor. Resolve ♭6 down to 5 while 4 falls to 3.'],
      ['Double harmonic major','1 b2 3 4 5 b6 7','b2','Match the lower four notes with 5–♭6–7–8. Each group encloses a three-semitone leap between two half steps.'],
      ['Hungarian minor','1 2 b3 #4 5 b6 7','#4','Raise 4 in harmonic minor. Approach 5 from ♯4 below and ♭6 above, then compare the two wide leaps in the scale.'],
      ['Hungarian major','1 #2 3 #4 5 6 b7','#2','Play a dominant seventh chord on home, then slide ♯2 up to 3 and ♯4 up to 5. Add ♭2 and you have the diminished half–whole scale.','♯2 sounds the same as ♭3. It is written ♯2 because the scale also has a natural 3.'],
      ['Neapolitan minor','1 b2 b3 4 5 b6 7','b2','Lower 2 in harmonic minor. Play the major chord on ♭2, called the Neapolitan chord, then return to the minor home chord.','Swap 7 for ♭7 and you have Phrygian.'],
      ['Neapolitan major','1 b2 b3 4 5 6 7','6','From ♭2 up to 7 every step is a whole step. Only the two steps touching home are half steps.','The home chord is still minor. “Major” refers to the natural 6, compared with ♭6 in Neapolitan minor.'],
      ['Enigmatic minor','1 b2 b3 #4 5 #6 7','#6','Climb the last four notes, ♯6–7–8–♭9: three half steps in a row. Compare them with the two three-semitone leaps lower down.','♯6 sounds the same as ♭7. It is written ♯6 because the scale also has a natural 7. This is a rare name, so check the formula in your own book.'],
      ['Enigmatic','1 b2 3 #4 #5 #6 7','#5','After the leap from ♭2 to 3, climb in whole steps to ♯6, then in half steps to home. There is no perfect fourth or fifth to lean on.','Verdi used this “scala enigmatica” in his Ave Maria (1889). This is the rising form. Coming down, he used a natural 4.'],
      ['Composite II','1 b2 3 #4 5 b6 7','#4','Half steps surround both 1 and 5. Play 7–♭2–1, then ♯4–♭6–5, and hear each pair close in on its target.','This is double harmonic major with a raised 4. North Indian music knows the same notes as the Purvi thaat.'],
      ['Ionian ♭5','1 2 3 4 b5 6 7','b5','Lower only the fifth of major. The home chord becomes 1–3–♭5, so home itself sounds unsettled. Leap from ♭5 to 6 and continue up.','Written ♭5, not ♯4, because the scale already has a natural 4.'],
      ['Locrian ♮7','1 b2 b3 4 b5 b6 7','7','Raise the seventh of Locrian. The new leap from ♭6 to 7 pulls hard toward home, but the home chord is still diminished.','♮ means the seventh is raised back to where major has it.'],
      ['Persian','1 b2 3 4 b5 b6 7','b5','Play 3–4–♭5, two half steps in a row, then answer with 7–8–♭9, two more. Wide leaps separate the clusters.','This is a Western textbook name. Persian classical music uses modes called dastgah, with some pitches that fall between piano keys.']
    ],
    'Six-note scales': [
      ['Pelog (six-note form)','1 b2 b3 5 b6 b7','b2','Settle 1–♭2–♭3, then leap four semitones to 5 and settle again on 5–♭6–♭7. The missing 4 leaves the gap you hear.','This is only a piano approximation, and books differ. Many list five notes, 1 ♭2 ♭3 5 ♭6. Real pelog is a seven-pitch gamelan tuning that varies from one gamelan to the next.'],
      ['Dominant sus','1 2 4 5 6 b7','4','Leave the third out of Mixolydian. Hold 1 in the bass and play the major chord on ♭7 (♭7, 2, 4) above it: a ninth suspended chord.','“Sus” is short for suspended: 4 takes the place of 3.']
    ],
    'Bebop & eight-note scales': [
      ['Bebop dominant','1 2 3 4 5 6 b7 7','7','Come down from the octave in steady eighth notes. The beats land on 1, ♭7, 5 and 3, the notes of a dominant seventh chord. The natural 7 slips by between beats.','Mixolydian with a natural 7 added as a passing note.'],
      ['Bebop Dorian','1 2 b3 3 4 5 6 b7','3','Come down from the octave in steady eighth notes. The beats land on 1, 6, 4 and ♭3, which spell the dominant seventh chord on 4. Keep the natural 3 between beats.','Dorian with a natural 3 added. Some books add a natural 7 instead.'],
      ['Bebop major','1 2 3 4 5 #5 6 7','#5','Climb in steady eighth notes. The beats land on 1, 3, 5 and 6, a major sixth chord. The ♯5 falls between beats and leads up to 6.','Major with a passing note between 5 and 6. Coming down, it is often written ♭6.'],
      ['Bebop Locrian ♮2','1 2 b3 4 b5 5 b6 b7','5','Play the half-diminished seventh chord 1–♭3–♭5–♭7, then walk ♭5–5–♭6. The natural 5 passes quickly between its neighbors.','Locrian ♮2 with a natural 5 added. The added note is not standardized, so check it against your own book.'],
      ['Eight-tone Spanish','1 b2 #2 3 4 b5 b6 b7','3','Walk up ♭2–♯2–3–4–♭5 and hear the minor and major thirds side by side. Then fall 3–♭2–1.','The minor third is written ♯2 so that 3 can keep its own letter. Some books use a natural 5 in place of ♭5.']
    ]
  };
  window.FakeBookScales = Object.entries(families).flatMap(([family, rows]) =>
    rows.map(([name, formula]) => ({family, name, formula})));
  const desk = document.querySelector('#scaleDesk');
  if (!desk) return;
  const { Sound, etFreq } = window.MusicModes;
  // [title, home scale, comparison, degrees (0, a, b = low fifth, sixth, seventh), relative lengths, listening prompt]
  const tunes = [
    ['Ode to Joy · Beethoven','Major (Ionian)','Lydian','334554321123322',[2,2,2,2,2,2,2,2,2,2,2,2,3,1,4],'The opening walks from 3 through 4 to 5 and retraces its steps. Raise 4 and hear the half step switch sides.'],
    ['Twinkle, Twinkle, Little Star · traditional','Major (Ionian)','Mixolydian','11556654433221',[1,1,1,1,1,1,2,1,1,1,1,1,1,2],'The leap to 5 gives way to a stepwise return. Neither phrase uses 7. Why do these two scales give exactly the same result?'],
    ['Scarborough Fair · traditional','Dorian','Natural minor (Aeolian)','558876545',[2,1,2,1,1,1,1,2,4],'In this refrain fragment, descend from the octave through ♭7 and 6 to 5. Lowering 6 brings the half step closer to 5.'],
    ['God Rest Ye Merry, Gentlemen · traditional','Natural minor (Aeolian)','Dorian','011554321ba0',[1,1,1,1,1,1,1,1,1,1,1,2],'Follow the descent through home to the low ♭7, ♭6 and 5. Raise the sixth and listen to the final approach.'],
    ['Amazing Grace · NEW BRITAIN','Major pentatonic','Dorian','01313210',[2,4,1,1,4,2,4,2],'The pickup leaps from the low fifth to home. Hear how the third colors the next leap. Change the third while keeping the rhythm.'],
    ['Auld Lang Syne · traditional','Major pentatonic','Dorian','0111312321',[2,3,1,2,2,3,1,2,2,4],'The repeated home notes anchor the first leap to 3. Listen for the short 2 that leads back into 3.']
  ];
  const $ = id => desk.querySelector('#sl' + id);
  const scales = Object.entries(families).flatMap(([family, rows]) =>
    rows.map(([name, formula, color, tip, note]) => ({ family, name, degrees: formula.split(' '), color, tip, note })));
  const PLAIN_ROOTS = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  const roots = [...PLAIN_ROOTS];
  const natural = [0,2,4,5,7,9,11];
  const letters = 'CDEFGAB';
  const stepWord = s => ({ 1: 'H', 2: 'W', 3: 'm3', 4: 'M3' }[s] || String(s));
  const pretty = d => d.replaceAll('bb','𝄫').replaceAll('##','𝄪').replaceAll('b','♭').replaceAll('#','♯');
  const offset = d => natural[Number(d.at(-1))-1] + (d.startsWith('b') ? 1-d.length : d.length-1);
  const MODE_SHORT = ['Ionian', 'Dorian', 'Phrygian', 'Lydian', 'Mixolydian', 'Aeolian', 'Locrian'];
  const MODE_ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const MODE_COLOR = ['#18a572', '#2d87cc', '#a8559e', '#0d9488', '#d98218', '#5b67b5', '#a32020'];
  const TRIAD_QUAL = { '4,7': ['major', ''], '3,7': ['minor', 'm'], '3,6': ['dim', '°'], '4,8': ['aug', '+'] };
  const SEVENTH_SUF = {
    '4,7,11': 'maj7', '4,7,10': '7', '3,7,10': 'm7', '3,6,10': 'ø7',
    '3,6,9': '°7', '3,7,11': 'mMaj7', '4,8,11': 'maj7♯5', '4,8,10': '7♯5',
    '4,6,11': 'maj7♭5', '4,6,10': '7♭5', '3,6,11': '°maj7'
  };
  const SOUND_OPTIONS = [
    ['piano', 'Piano'], ['harp', 'Harp'], ['organ', 'Organ'],
    ['pluck', 'Guitar'], ['strings', 'Strings'], ['flute', 'Flute']
  ];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function spell(root, d) {
    const i = (letters.indexOf(roots[root][0]) + Number(d.at(-1))-1) % 7;
    const diff = (root + offset(d) - natural[i] + 18) % 12 - 6;
    const acc = diff === -2 ? '𝄫' : diff === 2 ? '𝄪' : (diff < 0 ? '♭' : '♯').repeat(Math.abs(diff));
    return letters[i] + acc;
  }
  const options = items => items.map(x => `<option>${esc(x)}</option>`).join('');
  $('Family').innerHTML = options(['All families', ...Object.keys(families)]);
  const H = window.HarmonyMap;
  const home = H.scale(H.key, H.mode)[0];
  roots[H.pc(home)] = home;
  $('Root').innerHTML = options(roots);
  $('Root').selectedIndex = H.pc(home);
  const songPicker = document.createElement('select');
  songPicker.setAttribute('aria-label', 'Load a song and its scale');
  songPicker.innerHTML = options(['Choose a melody…', ...tunes.map(t => t[0])]);
  const songLabel = document.createElement('label');
  songLabel.append('Load from song', songPicker);
  desk.querySelector('.sl-filters').append(songLabel);

  const globalInst = document.getElementById('mmInstrument');
  let tune, sequences = [], tempo = 90, clef = 'treble', view = 'piano';

  function filter(preferred) {
    const query = $('Search').value.trim().toLowerCase();
    const found = scales.filter(s => (!$('Family').selectedIndex || s.family === $('Family').value)
      && s.name.toLowerCase().includes(query));
    $('Scale').innerHTML = options(found.map(s => s.name));
    if (found.some(s => s.name === preferred)) $('Scale').value = preferred;
    $('Scale').disabled = !found.length;
    render();
  }

  function renderQuick(scale) {
    const quick = desk.querySelector('#slQuick');
    if (!quick) return;
    if (!scale) { quick.innerHTML = ''; return; }
    const activeFamily = $('Family').selectedIndex ? $('Family').value : scale.family;
    const rows = families[activeFamily] || [];
    quick.innerHTML = rows.map(([name, formula], idx) => {
      const active = name === scale.name;
      const isMajorMode = activeFamily === 'Major modes';
      const label = isMajorMode ? MODE_SHORT[idx] : name.replace(/\s*\(.*?\)\s*/g, '');
      const sub = isMajorMode ? `${MODE_ROMAN[idx]} · ${pretty(formula.split(' ').slice(0, 7).join(''))}` : `${formula.split(' ').length} notes`;
      const compactSub = isMajorMode ? `${MODE_ROMAN[idx]} · ${idx === 0 ? 'Major' : idx === 3 ? 'Brightest' : idx === 6 ? 'Darkest' : idx === 1 ? 'Minor ♮6' : idx === 2 ? 'Minor ♭2' : idx === 4 ? 'Major ♭7' : 'Nat. minor'}` : sub;
      const accent = isMajorMode ? ` style="--sl-chip-bar:${MODE_COLOR[idx]}"` : '';
      return `<button type="button" class="sl-quick-btn${isMajorMode ? ' is-mode' : ''}" data-pick-scale="${esc(name)}" aria-pressed="${active}"${accent}><small>${esc(compactSub)}</small>${esc(label)}</button>`;
    }).join('');
  }

  function clefIcon(kind) {
    const mn = window.MusicNotation;
    if (!mn) return kind === 'bass' ? '𝄢' : '𝄞';
    return `<svg class="sl-clef-icon" viewBox="0 0 28 36" aria-hidden="true" style="color:currentColor">${mn.clef(kind, 5, 29, 4.4)}</svg>`;
  }

  function staff(root, scale, up, focus) {
    const mn = window.MusicNotation;
    const octave = clef === 'bass' ? '2' : '4';
    const rootOctave = clef === 'bass' && root <= 4 ? '3' : octave;
    const offsets = scale.degrees.map(d => Number(d.at(-1)) - 1);
    const pitches = mn.spellPattern(roots[root] + rootOctave, up, [...offsets, 7]);
    const isDense = pitches.length > 9;
    const spacing = isDense ? 46 : Math.min(72, 430 / Math.max(1, pitches.length - 1));
    const width = Math.max(360, 108 + (pitches.length - 1) * spacing);
    const bottom = 104;
    const line = (x, y, end) => `<path d="M${x} ${y}H${end}" stroke="currentColor" stroke-width="1"/>`;
    let ink = mn.clef(clef, 12, bottom, 6);
    for (let i = 0; i < 5; i++) ink += line(6, bottom - 12 * i, width - 6);
    const active = new Map();
    const bottomStep = mn.clefs[clef].bottom;
    pitches.forEach((name, i) => {
      const p = mn.parsePitch(name);
      const step = p.diatonic - bottomStep;
      const x = 76 + i * spacing, y = bottom - step * 6;
      const isFocus = up[i] === focus;
      const isHome = up[i] % 12 === 0;
      const color = isFocus ? 'var(--sl-color-ink)' : isHome ? 'var(--sl-home-ink)' : 'var(--sl-ink)';
      ink += `<g data-staff-note="${up[i]}" style="color:${color}">
        <rect class="sl-cursor" x="${x - 20}" y="8" width="40" height="148" rx="7"/>`;
      for (const s of mn.ledgerSteps(step)) ink += line(x - 12, bottom - s * 6, x + 12);
      if ((active.get(p.diatonic) || 0) !== p.a) {
        ink += mn.accidental(p.a, x - (Math.abs(p.a) === 2 ? 28 : 22), y, 12);
      }
      active.set(p.diatonic, p.a);
      ink += mn.note(x, y, 12, 1, false, step < 4);
      ink += `<text x="${x}" y="148" text-anchor="middle" fill="currentColor" font-size="${isDense ? 11.5 : 13}" font-weight="700">${mn.pitchName(p)}</text></g>`;
    });
    const svgStyle = isDense ? `style="min-width:${Math.round(width * 0.85)}px"` : '';
    return `<div class="sl-score" tabindex="0" role="region" aria-label="Scale notation">
      <svg viewBox="0 0 ${width} 162" ${svgStyle} role="img"
        aria-label="${esc(roots[root])} ${esc(scale.name)}, ${clef} clef. ${esc(pitches.join(', '))}">${ink}</svg></div>`;
  }

  function keyboardSvg(root, notes, names, focus, degrees) {
    // 2 full octaves starting at C (0..23 semitones) so any root 0..11 shows a full ascending octave.
    const whiteOffsets = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23];
    const blackMeta = [
      [1, 0], [3, 1], [6, 3], [8, 4], [10, 5],
      [13, 7], [15, 8], [18, 10], [20, 11], [22, 12]
    ];
    const W = 504, H = 122, kw = W / whiteOffsets.length, bw = kw * 0.62, bh = 74;
    const scaleSet = new Map();
    notes.forEach((n, idx) => {
      scaleSet.set(root + n, { semi: n, name: names[idx], deg: pretty(degrees[idx]), isHome: n === 0, isFocus: n === focus });
    });
    scaleSet.set(root + 12, { semi: 12, name: names[0], deg: '8', isHome: true, isFocus: false });

    const whiteSvg = whiteOffsets.map((semi, i) => {
      const info = scaleSet.get(semi);
      const x = i * kw;
      const cls = info ? (info.isFocus ? 'is-focus' : info.isHome ? 'is-home' : 'is-in') : '';
      const fill = info ? (info.isFocus ? '#f5b942' : info.isHome ? '#176153' : '#7ad3c4') : '#fffdf7';
      const ink = info && info.isHome ? '#ffffff' : '#122a28';
      const lbl = info ? `<text x="${x + kw / 2}" y="${H - 10}" text-anchor="middle" fill="${ink}" style="color:${ink};background-color:${fill}" font-size="11" font-weight="800">${esc(info.name)}</text>` : '';
      const deg = info ? `<text x="${x + kw / 2}" y="${H - 25}" text-anchor="middle" fill="${ink}" style="color:${ink};background-color:${fill}" font-size="9" font-weight="700">${esc(info.deg)}</text>` : '';
      return `<g class="sl-k ${cls}" data-kb-semi="${semi}"${info ? ` data-note="${info.semi}"` : ''} role="button" tabindex="-1" aria-label="${info ? esc(info.name) + ' (' + esc(info.deg) + ')' : 'Note ' + semi}">
        <rect x="${x + 0.5}" y="0.5" width="${kw - 1}" height="${H - 1}" rx="3" fill="${fill}" stroke="#19302e" stroke-width="1"/>
        ${deg}${lbl}
      </g>`;
    }).join('');

    const blackSvg = blackMeta.map(([semi, leftIdx]) => {
      const info = scaleSet.get(semi);
      const x = (leftIdx + 1) * kw - bw / 2;
      const cls = info ? (info.isFocus ? 'is-focus' : info.isHome ? 'is-home' : 'is-in') : '';
      const fill = info ? (info.isFocus ? '#d98218' : info.isHome ? '#0e7a65' : '#2a8f7f') : '#1c2b29';
      const ink = '#ffffff';
      const lbl = info ? `<text x="${x + bw / 2}" y="${bh - 9}" text-anchor="middle" fill="${ink}" font-size="8.5" font-weight="800">${esc(info.name)}</text>` : '';
      return `<g class="sl-k is-black ${cls}" data-kb-semi="${semi}"${info ? ` data-note="${info.semi}"` : ''} role="button" tabindex="-1" aria-label="${info ? esc(info.name) + ' (' + esc(info.deg) + ')' : 'Note ' + semi}">
        <rect x="${x}" y="0.5" width="${bw}" height="${bh}" rx="2.5" fill="${fill}" stroke="#0d1b19" stroke-width="1"/>
        ${lbl}
      </g>`;
    }).join('');

    return `<svg class="sl-kb-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Playable two-octave keyboard">${whiteSvg}${blackSvg}</svg>`;
  }

  function intervalsSvg(notes, names, degrees, steps, focus) {
    const W = 504, H = 122, padX = 28, span = W - padX * 2;
    const xOf = s => padX + (s / 12) * span;
    const up = [...notes, 12];
    let svg = '';
    // Background 12-semitone grid
    for (let s = 0; s <= 12; s++) {
      const x = xOf(s);
      const isMajor = natural.includes(s) || s === 12;
      svg += `<line x1="${x}" y1="22" x2="${x}" y2="96" stroke="${isMajor ? 'var(--sl-edge)' : 'var(--sl-border)'}" stroke-dasharray="${isMajor ? '3 3' : '2 3'}" stroke-width="1"/>`;
      svg += `<text x="${x}" y="112" text-anchor="middle" fill="${isMajor ? 'var(--sl-ink)' : 'var(--sl-muted)'}" font-size="9.5" font-weight="${isMajor ? 800 : 600}">${s === 12 ? '8' : isMajor ? natural.indexOf(s) + 1 : '·'}</text>`;
    }
    // Baseline reference label
    svg += `<text x="${padX}" y="14" fill="var(--sl-muted)" font-size="9" font-weight="700" letter-spacing="0.06em">PARALLEL MAJOR REFERENCE (1–8) vs. SELECTED SCALE</text>`;
    // Scale track & step badges
    svg += `<line x1="${xOf(0)}" y1="56" x2="${xOf(12)}" y2="56" stroke="var(--sl-accent-ink)" stroke-width="3" stroke-linecap="round"/>`;
    steps.forEach((st, i) => {
      const mid = (xOf(notes[i]) + xOf(up[i + 1])) / 2;
      svg += `<rect x="${mid - 11}" y="31" width="22" height="15" rx="4" fill="var(--sl-surface)" stroke="var(--sl-edge)" stroke-width="0.8"/>`;
      svg += `<text x="${mid}" y="42" text-anchor="middle" fill="var(--sl-ink)" font-size="9" font-weight="800">${stepWord(st)}</text>`;
    });
    // Interactive dots
    up.forEach((s, i) => {
      const x = xOf(s);
      const isHome = s % 12 === 0;
      const isFocus = s === focus;
      const fill = isFocus ? 'var(--sl-color)' : isHome ? 'var(--sl-home)' : 'var(--sl-tone)';
      const stroke = isFocus ? 'var(--sl-color-ink)' : isHome ? 'var(--sl-home-ink)' : 'var(--sl-ink)';
      const nm = s === 12 ? names[0] : names[i];
      const dg = s === 12 ? '8' : pretty(degrees[i]);
      svg += `<g class="sl-dot" data-note="${s}" data-int-semi="${s}" role="button" tabindex="-1" aria-label="${esc(nm)} degree ${esc(dg)}">
        <circle cx="${x}" cy="56" r="${isHome || isFocus ? 10.5 : 8.5}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>
        <text x="${x}" y="80" text-anchor="middle" fill="${isFocus ? 'var(--sl-color-ink)' : 'var(--sl-ink)'}" font-size="10.5" font-weight="800">${esc(nm)}</text>
        <text x="${x}" y="92" text-anchor="middle" fill="var(--sl-muted)" font-size="8.5" font-weight="700">${esc(dg)}</text>
      </g>`;
    });
    return `<svg class="sl-int-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Semitone interval ruler">${svg}</svg>`;
  }

  function render() {
    Sound.stopAll();
    sequences = [];
    const scale = scales.find(s => s.name === $('Scale').value);
    renderQuick(scale);
    const detailsEl = desk.querySelector('#slDetails');
    if (!scale) {
      $('Study').innerHTML = `<p role="status" id="slStatus">No matches. Clear the search or choose All families.</p>`;
      if (detailsEl) detailsEl.innerHTML = '';
      songPicker.selectedIndex = 0;
      return;
    }
    if (!tune || scale.name !== tune[1]) tune = tunes.find(t => scale.name === t[1]);
    songPicker.selectedIndex = tunes.indexOf(tune) + 1;
    const root = $('Root').selectedIndex;
    const { degrees, color, tip } = scale;
    // A link can open on E♯ or A♯, where some scales would need a triple sharp. Use the plain name there.
    if (degrees.some(d => /♯♯♯|♭♭♭/.test(spell(root, d)))) {
      roots[root] = PLAIN_ROOTS[root];
      $('Root').options[root].text = roots[root];
    }
    const notes = degrees.map(offset);
    const names = degrees.map(d => spell(root, d));
    const steps = notes.map((n, i) => (notes[i + 1] ?? 12) - n);
    const label = n => names[notes.indexOf((n + 12) % 12)];
    const pitch = n => etFreq(60 + root + n);
    const button = (title, line, cls = '', lengths = [], chord = false, extra = '') => {
      const id = sequences.push({ line, lengths, chord, pitch }) - 1;
      return `<button type="button" class="${cls}" data-seq="${id}" ${extra}>${title}</button>`;
    };
    const up = [...notes, 12];
    const ci = degrees.indexOf(color);
    const focus = notes[ci];
    const tiles = up.map((n, i) => {
      const isFocus = n === focus;
      const isHome = n % 12 === 0;
      const cls = isFocus ? 'color' : isHome ? 'home' : '';
      const deg = n === 12 ? '8' : pretty(degrees[i]);
      const nm = n === 12 ? names[0] : names[i];
      return button(`<small>${deg}${isHome ? ' · Home' : isFocus ? ' · Focus' : ''}</small><strong>${nm}</strong><small>+${n}</small>`, [n], cls, [], false, `data-note="${n}"`);
    }).join('');

    const missing = natural.filter(n => !notes.includes(n)).map(n => spell(root, String(natural.indexOf(n) + 1)));
    const added = notes.filter(n => !natural.includes(n)).map(label);
    const changes = missing.length ? `Compared with ${names[0]} major, leave out ${missing.join(', ')}. ` : 'All seven major pitches are present. ';

    const mode = scales.indexOf(scale);
    const parent = [H.key, ...H.keys].find(k => H.scale(k, mode % 7)[0] === names[0]) ||
      H.keys.find(k => H.pc(H.scale(k, mode % 7)[0]) === root);
    const route = H.query(parent, mode % 7);

    // Keep top nav links synced with the current key & mode when applicable
    const navChords = document.getElementById('slNavChords');
    const navCircle = document.getElementById('slNavCircle');
    if (navChords) navChords.href = 'chords-and-extended-harmony.html' + (mode < 7 ? route : '');
    if (navCircle) navCircle.href = 'circle-of-fifths.html' + (mode < 7 ? route : '') + '#fifths-circle';

    const isHeptatonic = degrees.length === 7 && degrees.every((d, i) => d.endsWith(i + 1));
    let chordChipsHtml = '';
    let harmonyCard = '';
    if (isHeptatonic) {
      const stack = [...notes, ...notes.map(n => n + 12)];
      const degreeChords = notes.map((n, i) => {
        const triad = [n, stack[i + 2], stack[i + 4]];
        const seventh = [n, stack[i + 2], stack[i + 4], stack[i + 6]];
        // Rarer scales stack into shapes with no standard chord name. Show their intervals instead.
        const shape = '1 ' + [[triad[1] - n, 4, '3'], [triad[2] - n, 7, '5']].map(([semis, plain, d]) =>
          pretty((semis < plain ? 'b' : '#').repeat(Math.abs(semis - plain)) + d)).join(' ');
        const tInfo = TRIAD_QUAL[[triad[1] - n, triad[2] - n]] || [shape, ''];
        const sKey = `${seventh[1] - n},${seventh[2] - n},${seventh[3] - n}`;
        const sSuf = SEVENTH_SUF[sKey] || ' stack';
        const romanBase = triad[1] - n < 4 ? MODE_ROMAN[i].toLowerCase() : MODE_ROMAN[i];
        const roman = romanBase + (tInfo[0] === 'dim' ? '°' : tInfo[0] === 'aug' ? '+' : '');
        return { i, n, triad, seventh, tInfo, sSuf, roman };
      });
      chordChipsHtml = `<div class="sl-chord-grid" role="group" aria-label="Diatonic seventh chords">` +
        degreeChords.map(c => button(`<small>${c.roman} · ${c.tInfo[0]}</small><strong>${names[c.i]}${c.sSuf}</strong><span>${c.seventh.map(label).join(' ')}</span>`, c.seventh, 'sl-chord-btn', [], true)).join('') +
        `</div>`;
      harmonyCard = `<div class="sl-card sl-card-wide"><h3>Build a chord on each degree</h3><p>Stack every other note (1–3–5). Tap any triad to hear it and compare its quality against the scale above.</p><div class="sl-row">` +
        degreeChords.map(c => button(`<strong>${names[c.i]} ${c.tInfo[0]}</strong><small>${c.triad.map(label).join(' · ')}</small>`, c.triad, 'sl-triad-btn', [], true)).join('') +
        `</div></div>`;
    } else {
      chordChipsHtml = `<div class="sl-chord-grid sl-dyad-grid" role="group" aria-label="Characteristic intervals">` +
        notes.slice(1).map((n, idx) => button(`<small>1 + ${pretty(degrees[idx + 1])}</small><strong>${names[0]}–${names[idx + 1]}</strong><span>+${n} semitones</span>`, [0, n], 'sl-chord-btn' + (n === focus ? ' is-focus' : ''), [], true)).join('') +
        `</div>`;
    }

    const motif = [0, notes[Math.max(0, ci - 1)], focus, up[ci + 1] ?? 12, focus, notes[Math.max(0, ci - 1)], 0];
    let example = `<h3>Original study · Neighbor notes</h3><p class="sl-note-line">${motif.map(label).join(' · ')}</p><p>Sing the amber focus note before it arrives. Repeat the phrase, holding that note instead of returning home.</p><div class="sl-row">${button('▶ Play study', motif, 'sl-btn-accent')}</div>`;
    if (tune) {
      const [title, , compare, pattern, lengths, guide] = tune;
      const alt = scales.find(s => s.name === compare);
      const phrase = s => [...pattern].map(x => {
        const low = x === '0' || x === 'a' || x === 'b';
        const number = { 0: '5', 8: '1', a: '6', b: '7' }[x] || x;
        const degree = s.degrees.find(d => d.endsWith(number));
        return { n: offset(degree) + (low ? -12 : x === '8' ? 12 : 0), name: spell(root, degree), d: x === '8' ? '8' : (low ? '↓' : '') + pretty(degree) };
      });
      const row = (s, caption, cls) => {
        const events = phrase(s);
        return `<div class="sl-row">${button(caption, events.map(e => e.n), cls, lengths)}<span class="sl-note-line">${events.map(e => e.name).join(' · ')}</span></div>`;
      };
      example = `<h3>${esc(title)}</h3><p class="sl-meta">Short teaching excerpt · transposed to ${names[0]}${pattern.match(/[0ab]/) ? ' · ↓ means below home' : ''}</p>
        <p class="sl-deg-line">${phrase(scale).map(e => e.d).join(' · ')}</p>${row(scale, '▶ Play excerpt', 'sl-btn-accent')}${row(alt, 'Try ' + compare, '')}<p>${guide}</p>`;
    }

    const activeInst = (globalInst && globalInst.value) || 'piano';
    const instOptions = SOUND_OPTIONS.map(([val, lbl]) => `<option value="${val}"${val === activeInst ? ' selected' : ''}>${lbl}</option>`).join('');
    const accidentals = names.reduce((acc, nm) => acc + (nm.includes('♯') ? 1 : nm.includes('♭') ? 1 : 0), 0);
    const stepBadges = steps.map(stepWord).join(' · ');

    const rightTitle = view === 'piano' ? 'Piano' : view === 'intervals' ? 'Intervals' : isHeptatonic ? 'Diatonic chords' : 'Intervals from home';
    const rightBody = view === 'piano'
      ? keyboardSvg(root, notes, names, focus, degrees)
      : view === 'intervals'
        ? intervalsSvg(notes, names, degrees, steps, focus)
        : chordChipsHtml;
    const rightHint = view === 'piano'
      ? 'Dark = home · Teal = scale · Amber = focus. Tap any key.'
      : view === 'intervals'
        ? 'H = 1 semitone · W = 2 · m3 = 3. Tap any dot to hear it.'
        : isHeptatonic ? 'Stacked thirds built from this scale. Tap any chord to hear it.' : 'Dyads from the tonic. Tap any interval to hear it.';

    const chordLibBadge = mode < 7
      ? `<a class="sl-bridge-link" href="chords-and-extended-harmony.html${route}">Stack 1·3·5·7 → ${H.scale(parent, mode)[0]}${H.sevenths[mode]}</a>`
      : '';

    $('Study').innerHTML = `
      <article class="sl-banner" aria-live="polite">
        <div class="sl-banner-copy">
          <div class="sl-banner-title">
            <h2>${names[0]} ${esc(scale.name)}</h2>
            ${chordLibBadge}
          </div>
          <p>${esc(scale.family)} · ${stepBadges} · ${notes.length} pitches</p>
        </div>
        <div class="sl-notes">${tiles}</div>
      </article>

      <div class="sl-deck">
        <div class="sl-deck-bar">
          <div class="sl-readout">
            <span class="sl-chip sl-chip-sym">${names[0]}</span>
            <span class="sl-chip"><small>Steps</small><strong>${steps.join('-')}</strong></span>
            <span class="sl-chip"><small>Focus</small><strong>${pretty(color)} (${names[ci]})</strong></span>
            <span class="sl-chip"><small>Acc</small><strong>${accidentals ? accidentals + ' ♯/♭' : '0'}</strong></span>
          </div>
          <div class="sl-deck-tabs" role="group" aria-label="Scale view">
            <button type="button" class="sl-tab" data-view="piano" aria-pressed="${view === 'piano'}">Piano</button>
            <button type="button" class="sl-tab" data-view="intervals" aria-pressed="${view === 'intervals'}">Intervals</button>
            <button type="button" class="sl-tab" data-view="chords" aria-pressed="${view === 'chords'}">Chords</button>
          </div>
        </div>
        <div class="sl-deck-grid">
          <div class="sl-pane">
            <div class="sl-pane-head">
              <span class="sl-pane-title">Notation</span>
              <div class="sl-mini-tools" role="group" aria-label="Clef">
                <button type="button" class="sl-mini-btn sl-clef-btn" data-clef="treble" aria-pressed="${clef === 'treble'}" aria-label="Treble clef" title="Treble clef">${clefIcon('treble')}</button>
                <button type="button" class="sl-mini-btn sl-clef-btn" data-clef="bass" aria-pressed="${clef === 'bass'}" aria-label="Bass clef" title="Bass clef">${clefIcon('bass')}</button>
              </div>
            </div>
            <div class="sl-pane-body">${staff(root, scale, up, focus)}</div>
            <p class="sl-pane-foot"><span class="sl-foot-notes">${names.join(' · ')} · ${names[0]}</span><span class="sl-foot-tag">${clef === 'bass' ? 'Bass' : 'Treble'}</span></p>
          </div>
          <div class="sl-pane">
            <div class="sl-pane-head">
              <span class="sl-pane-title">${rightTitle}</span>
              <div class="sl-mini-tools">
                ${button('▶ Play', up, 'sl-mini-btn sl-mini-play')}
              </div>
            </div>
            <div class="sl-pane-body">${rightBody}</div>
            <p class="sl-pane-foot"><span>${rightHint}</span></p>
          </div>
        </div>
      </div>

      <div class="sl-actions">
        ${button('▶ Ascend', up, 'sl-btn-primary')}
        ${button('↓ Descend', [...up].reverse())}
        ${button('↑↓ Up &amp; down', [...up, ...[...up].reverse().slice(1)])}
        ${button('Focus + home', [0, focus], '', [], true)}
        <button type="button" data-stop id="slStopBtn">■ Stop</button>
        <label class="sl-inline-ctrl">Sound<select id="slInstrument" aria-label="Instrument sound">${instOptions}</select></label>
        <label class="sl-inline-ctrl">BPM<select id="slTempo">${options([60, 75, 90, 105, 120, 150])}</select></label>
        <p role="status" id="slStatus">${$('Scale').length} of ${scales.length} scales · ${names[0]} ${scale.name} · ${notes.length} pitches</p>
      </div>`;

    if (detailsEl) {
      detailsEl.innerHTML = `
        <div class="sl-details-grid">
          <div class="sl-card">
            <h3>Listen for ${pretty(color)} · ${names[ci]}</h3>
            <p>${changes}${added.length ? 'Add ' + added.join(', ') + '.' : ''}</p>
            <p>${tip}</p>
            ${scale.note ? `<p class="sl-spelling"><strong>About the name and spelling:</strong> ${scale.note}</p>` : ''}
            <p class="sl-steps-summary"><strong>Steps in semitones:</strong> ${steps.join(' + ')} = 12</p>
            ${mode < 7 ? `<p class="sl-cross-links"><a href="chords-and-extended-harmony.html${route}">${H.scale(parent, mode)[0]}${H.sevenths[mode]} in Chord Library →</a> · <a href="circle-of-fifths.html${route}#fifths-circle">Circle of Fifths →</a></p>` : ''}
          </div>
          <div class="sl-card">${example}</div>
        </div>
        ${harmonyCard}`;
    }

    $('Tempo').value = tempo;
    $('Tempo').onchange = () => { tempo = Number($('Tempo').value); Sound.stopAll(); };
    const slInst = $('Instrument');
    if (slInst) {
      slInst.onchange = () => {
        if (globalInst) {
          globalInst.value = slInst.value;
          globalInst.dispatchEvent(new Event('change'));
        }
      };
    }
    desk.querySelectorAll('[data-kb-semi]').forEach(el => {
      el.addEventListener('click', () => {
        Sound.stopAll();
        const semi = Number(el.dataset.kbSemi);
        const rel = semi - root;
        const noteFreq = etFreq(60 + semi);
        if (Sound.tone) Sound.tone(noteFreq, { at: 0, dur: 1.2, gain: 0.22 });
        clear();
        el.classList.add('playing');
        const matchingTile = desk.querySelector(`.sl-notes [data-note="${rel}"]`);
        if (matchingTile) matchingTile.classList.add('playing');
        const mark = desk.querySelector(`[data-staff-note="${rel}"]`);
        if (mark) mark.classList.add('sl-current');
        if (Sound.later) Sound.later(clear, 750);
      });
    });
  }

  function clear() {
    desk.querySelectorAll('.playing, .sl-current').forEach(el => el.classList.remove('playing', 'sl-current'));
  }
  document.addEventListener('mm:stop', clear);
  if (globalInst) {
    globalInst.addEventListener('change', () => {
      const slInst = $('Instrument');
      if (slInst && slInst.value !== globalInst.value) slInst.value = globalInst.value;
    });
  }

  desk.addEventListener('click', e => {
    const tab = e.target.closest('[data-view]');
    if (tab) { view = tab.dataset.view; render(); return; }
    const clefBtn = e.target.closest('[data-clef]');
    if (clefBtn) { clef = clefBtn.dataset.clef; render(); return; }
    const quickBtn = e.target.closest('[data-pick-scale]');
    if (quickBtn) {
      tune = null;
      const target = quickBtn.dataset.pickScale;
      if (![...$('Scale').options].some(o => o.value === target)) {
        $('Search').value = '';
        $('Family').selectedIndex = 0;
        filter(target);
      } else {
        $('Scale').value = target;
        render();
      }
      return;
    }
    const dot = e.target.closest('[data-int-semi]');
    if (dot) {
      Sound.stopAll();
      const rel = Number(dot.dataset.intSemi);
      const root = $('Root').selectedIndex;
      if (Sound.tone) Sound.tone(etFreq(60 + root + rel), { at: 0, dur: 1.2, gain: 0.22 });
      clear();
      dot.classList.add('playing');
      const matchingTile = desk.querySelector(`.sl-notes [data-note="${rel}"]`);
      if (matchingTile) matchingTile.classList.add('playing');
      const mark = desk.querySelector(`[data-staff-note="${rel}"]`);
      if (mark) mark.classList.add('sl-current');
      if (Sound.later) Sound.later(clear, 750);
      return;
    }
    const btn = e.target.closest('button');
    if (!btn) return;
    Sound.stopAll();
    const seq = sequences[btn.dataset.seq];
    if (!seq) return;
    const { line, lengths, chord, pitch } = seq;
    let at = 0;
    line.forEach((n, i) => {
      const dur = chord ? 1.55 : (lengths[i] || 2) * 30 / tempo;
      Sound.tone(pitch(n), { at, dur: dur * 0.94, gain: chord ? 0.13 : 0.22 });
      Sound.later(() => {
        if (!chord) clear();
        const rel = n < 0 ? n + 12 : n;
        desk.querySelectorAll(`[data-note="${rel}"]`).forEach(el => el.classList.add('playing'));
        const mark = desk.querySelector(`[data-staff-note="${rel}"]`);
        if (mark) {
          mark.classList.add('sl-current');
          const score = mark.closest('.sl-score');
          const rect = mark.querySelector('rect');
          if (score && rect && score.getBoundingClientRect && rect.getBoundingClientRect) {
            const box = score.getBoundingClientRect();
            const cursor = rect.getBoundingClientRect();
            if (cursor.left < box.left || cursor.right > box.right) {
              score.scrollLeft += cursor.left - box.left - box.width / 2;
            }
          }
        }
      }, at * 1000);
      if (!chord) at += dur;
    });
    Sound.later(clear, (chord ? 1.55 : at) * 1000);
  });

  $('Search').oninput = $('Family').onchange = () => { tune = null; filter($('Scale').value); };
  $('Scale').onchange = () => { tune = null; render(); };
  $('Root').onchange = render;
  songPicker.onchange = () => {
    tune = tunes[songPicker.selectedIndex - 1];
    if (!tune) { render(); return; }
    $('Search').value = '';
    $('Family').selectedIndex = 0;
    filter(tune[1]);
  };
  filter(scales[H.mode].name);
})();
