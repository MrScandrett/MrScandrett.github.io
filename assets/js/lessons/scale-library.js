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
      ['Suspended pentatonic','1 2 4 5 b7','4','Without a third the melody leaves major or minor open. Sustain 4, then supply a third with your voice.']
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
      ['Hungarian minor','1 2 b3 #4 5 b6 7','#4','Raise 4 in harmonic minor. Approach 5 from ♯4 below and ♭6 above, then compare the two wide leaps in the scale.']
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
    rows.map(([name, formula, color, tip]) => ({ family, name, degrees: formula.split(' '), color, tip })));
  const roots = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  const natural = [0,2,4,5,7,9,11];
  const letters = 'CDEFGAB';
  const pretty = d => d.replaceAll('b','♭').replaceAll('#','♯');
  const offset = d => natural[Number(d.at(-1))-1] + (d.startsWith('b') ? 1-d.length : d.length-1);
  function spell(root, d) {
    const i = (letters.indexOf(roots[root][0]) + Number(d.at(-1))-1) % 7;
    const diff = (root + offset(d) - natural[i] + 18) % 12 - 6;
    return letters[i] + (diff < 0 ? '♭' : '♯').repeat(Math.abs(diff));
  }
  const options = items => items.map(x => '<option>' + x + '</option>').join('');
  $('Family').innerHTML = options(['All families', ...Object.keys(families)]);
  const H=window.HarmonyMap;
  const home=H.scale(H.key,H.mode)[0];
  roots[H.pc(home)]=home;
  $('Root').innerHTML = options(roots);
  $('Root').selectedIndex=H.pc(home);
  const songPicker = document.createElement('select');
  songPicker.setAttribute('aria-label','Load a song and its scale');
  songPicker.innerHTML = options(['Choose a melody…', ...tunes.map(t => t[0])]);
  const songLabel = document.createElement('label');
  songLabel.append('Load from song', songPicker);
  desk.querySelector('.sl-filters').append(songLabel);
  let tune, sequences, tempo = 90;
  function filter(preferred) {
    const query = $('Search').value.trim().toLowerCase();
    const found = scales.filter(s => (!$('Family').selectedIndex || s.family === $('Family').value)
      && s.name.toLowerCase().includes(query));
    $('Scale').innerHTML = options(found.map(s => s.name));
    if (found.some(s => s.name === preferred)) $('Scale').value = preferred;
    $('Scale').disabled = !found.length;
    render();
  }
  function staff(root, scale, up, focus) {
    const mn = window.MusicNotation;
    const offsets = scale.degrees.map(d => Number(d.at(-1)) - 1);
    const pitches = mn.spellPattern(roots[root] + '4', up, [...offsets, 7]);
    const spacing = Math.min(92, 636 / (pitches.length - 1));
    const width = 132 + (pitches.length - 1) * spacing;
    const bottom = 111;
    const line = (x, y, end) => `<path d="M${x} ${y}H${end}" stroke="currentColor"/>`;
    let ink = mn.clef('treble', 16, bottom, 7);
    for (let i = 0; i < 5; i++) ink += line(8, bottom - 14*i, width - 8);
    // Accidentals carry through the measure only at the same written octave.
    const active = new Map();
    pitches.forEach((name, i) => {
      const p = mn.parsePitch(name);
      const step = p.diatonic - mn.clefs.treble.bottom;
      const x = 91 + i * spacing, y = bottom - step * 7;
      const color = up[i] === focus ? '#954800' : up[i] % 12 === 0 ? '#145984' : '#192131';
      ink += `<g data-staff-note="${up[i]}" style="color:${color}">
        <rect class="sl-cursor" x="${x-33}" y="5" width="51" height="166" rx="8"/>`;
      for (const s of mn.ledgerSteps(step)) ink += line(x-15,bottom-s*7,x+15);
      if ((active.get(p.diatonic) || 0) !== p.a) {
        ink += mn.accidental(p.a,x-(Math.abs(p.a)===2 ? 34 : 26),y,14);
      }
      active.set(p.diatonic,p.a);
      ink += mn.note(x,y,14,1,false,step<4);
      ink += `<text x="${x}" y="164" text-anchor="middle" fill="currentColor" font-size="16">${mn.pitchName(p)}</text></g>`;
    });
    return `<div class="sl-score" tabindex="0" role="region" aria-label="Scale notation">
      <svg viewBox="0 0 ${width} 178" style="min-width:${width*.78}px" role="img"
        aria-label="${roots[root]} ${scale.name}, treble clef. ${pitches.join(', ')}">${ink}</svg></div>`;
  }

  function render() {
    Sound.stopAll();
    sequences = [];
    const scale = scales.find(s => s.name === $('Scale').value);
    $('Study').innerHTML = '';
    if (!scale) {
      $('Status').textContent = 'No matches. Clear the search or choose All families.';
      songPicker.selectedIndex = 0;
      return;
    }
    if (!tune || scale.name !== tune[1]) tune = tunes.find(t => scale.name === t[1]);
    songPicker.selectedIndex = tunes.indexOf(tune)+1;
    const root = $('Root').selectedIndex;
    const {degrees, color, tip} = scale;
    const notes = degrees.map(offset);
    const names = degrees.map(d => spell(root,d));
    const steps = notes.map((n,i) => (notes[i+1] ?? 12)-n);
    const label = n => names[notes.indexOf((n+12)%12)];
    const pitch = n => etFreq(60 + root + n);
    const button = (title, line, cls='', lengths=[], chord=false) => {
      const id = sequences.push({line, lengths, chord, pitch})-1;
      return `<button type="button" class="${cls}" data-seq="${id}">${title}</button>`;
    };
    const up = [...notes,12];
    const ci = degrees.indexOf(color);
    const focus = notes[ci];
    const tiles = up.map((n,i) => button(`<small>${n===12?'8':pretty(degrees[i])}</small><strong>${n===12?names[0]:names[i]}</strong><small>+${n}</small>`,[n],n===focus?'color':n%12===0?'home':'').replace('data-seq',`data-note="${n}" data-seq`)).join('');
    $('Status').textContent = `${$('Scale').length} of ${scales.length} scales · ${names[0]} ${scale.name} · ${notes.length} pitches`;
    const missing = natural.filter(n => !notes.includes(n)).map(n => spell(root,String(natural.indexOf(n)+1)));
    const added = notes.filter(n => !natural.includes(n)).map(label);
    const changes = missing.length ? `Compared with ${names[0]} major, leave out ${missing.join(', ')}. ` : 'All seven major pitches are present. ';
    let harmony = '';
    if (degrees.length===7 && degrees.every((d,i)=>d.endsWith(i+1))) {
      const stack = [...notes,...notes.map(n=>n+12)];
      const quality = {'4,7':'major','3,7':'minor','3,6':'dim','4,8':'aug'};
      harmony = '<h3>Build a chord on each degree</h3><p>Play one, skip one, play one, skip one, play one. Compare the thirds you hear. Dim means diminished and aug means augmented.</p><div class="sl-row">' +
        notes.map((n,i)=>{
          const triad = [n,stack[i+2],stack[i+4]];
          const type = quality[[triad[1]-n,triad[2]-n]] || 'other';
          return button(names[i]+' '+type+'<small>'+triad.map(label).join(' · ')+'</small>',triad,'',[],true);
        }).join('')+'</div>';
    }
    const motif = [0, notes[ci-1], focus, up[ci+1], focus, notes[ci-1], 0];
    let example = `<h3>Original study · Neighbor notes</h3><p>${motif.map(label).join(' · ')}</p><p>Sing the amber note before it arrives. Repeat the phrase, holding that note instead of returning home.</p>${button('Play study',motif)}`;
    if (tune) {
      const [title,,compare,pattern,lengths,guide] = tune;
      const alt = scales.find(s => s.name === compare);
      const phrase = s => [...pattern].map(x=>{
        const low = x==='0' || x==='a' || x==='b';
        const number = {0:'5',8:'1',a:'6',b:'7'}[x] || x;
        const degree = s.degrees.find(d=>d.endsWith(number));
        return {n:offset(degree)+(low?-12:x==='8'?12:0), name:spell(root,degree), d:x==='8'?'8':(low?'↓':'')+pretty(degree)};
      });
      const row = (s,caption) => {
        const events = phrase(s);
        return `<div class="sl-row">${button(caption,events.map(e=>e.n),'',lengths)}<span>${events.map(e=>e.name).join(' · ')}</span></div>`;
      };
      example = `<h3>${title}</h3><p>Short teaching excerpt · simplified rhythm · transposed to ${names[0]}${pattern.match(/[0ab]/)?' · ↓ means below home':''}</p>
        <p>${phrase(scale).map(e=>e.d).join(' · ')}</p>${row(scale,'Play excerpt')}${row(alt,'Try '+compare)}<p>${guide}</p>`;
    }
    const mode=scales.indexOf(scale);
    const parent=[H.key,...H.keys].find(k=>H.scale(k,mode%7)[0]===names[0]) ||
      H.keys.find(k=>H.pc(H.scale(k,mode%7)[0])===root);
    const route=H.query(parent,mode%7);
    $('Study').innerHTML = `
      ${mode<7 ? `<p class="sl-row">Stack 1 · 3 · 5 · 7 →
        <a href="chords-and-extended-harmony.html${route}">${H.scale(parent,mode)[0]}${H.sevenths[mode]} in Chord Library</a>
        <a href="circle-of-fifths.html${route}#fifths-circle">Circle of Fifths</a></p>` : ''}
      <div class="sl-row">${button('↑ Ascend',up)}${button('↓ Descend',[...up].reverse())}
      ${button('Hear '+pretty(color)+' over home',[0,focus],'',[],true)}
      <button type="button" data-stop>Stop</button>
      <label class="sl-tempo">BPM<select id="slTempo">${options([60,75,90,105,120,150])}</select></label></div>
      ${staff(root, scale, up, focus)}
      <div class="sl-row sl-notes">${tiles}</div>
      <p>Degree · note · semitones above home. Tap any note. Blue marks home and amber marks the focus.</p>
      <p><strong>Steps in semitones</strong>　${steps.join(' + ')} = 12<br>1 is a half step, 2 a whole step, 3 a whole step plus a half.</p>
      <div class="sl-panel"><h3>Listen for ${pretty(color)} · ${names[ci]}</h3>
      <p>${changes}${added.length?'Add '+added.join(', ')+'.':''}</p><p>${tip}</p></div>
      <div class="sl-panel">${example}</div>${harmony}`;
    $('Tempo').value = tempo;
    $('Tempo').onchange = () => { tempo = Number($('Tempo').value); Sound.stopAll(); };
  }
  function clear() {
    desk.querySelectorAll('.playing, .sl-current').forEach(el=>el.classList.remove('playing','sl-current'));
  }
  document.addEventListener('mm:stop',clear);
  desk.addEventListener('click', e=>{
    const btn = e.target.closest('button');
    if (!btn) return;
    Sound.stopAll();
    const seq = sequences[btn.dataset.seq];
    if (!seq) return;
    const {line,lengths,chord,pitch} = seq;
    let at = 0;
    line.forEach((n,i)=>{
      const dur = chord ? 1.6 : (lengths[i] || 2)*30/tempo;
      Sound.tone(pitch(n),{at,dur:dur*.94,gain:chord ? .13 : .22});
      Sound.later(()=>{
        if (!chord) clear();
        const key = desk.querySelector(`[data-note="${n<0?n+12:n}"]`);
        if (!key) return;
        key.classList.add('playing');
        const mark = desk.querySelector(`[data-staff-note="${key.dataset.note}"]`);
        mark.classList.add('sl-current');
        const score = mark.closest('.sl-score');
        const box = score.getBoundingClientRect();
        const cursor = mark.querySelector('rect').getBoundingClientRect();
        if (cursor.left < box.left || cursor.right > box.right) {
          score.scrollLeft += cursor.left - box.left - box.width / 2;
        }
      },at*1000);
      if (!chord) at+=dur;
    });
    Sound.later(clear,(chord?1.6:at)*1000);
  });
  $('Search').oninput = $('Family').onchange = () => { tune=null; filter($('Scale').value); };
  $('Scale').onchange = () => { tune=null; render(); };
  $('Root').onchange = render;
  songPicker.onchange = () => {
    tune = tunes[songPicker.selectedIndex-1];
    if (!tune) { render(); return; }
    $('Search').value='';
    $('Family').selectedIndex=0;
    filter(tune[1]);
  };
  filter(scales[H.mode].name);
})();
