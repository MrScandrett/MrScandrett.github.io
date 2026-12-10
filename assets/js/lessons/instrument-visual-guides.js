/* Original classroom diagrams for the instrument station viewer. */
(() => {
  'use strict';
  // Each frame pairs a large pictogram or musical example with a short action.
  const sequences = {
    practice: ['👂|Listen', '♫|Play slowly', '↻|Repeat'],
    check: ['👀|Look', '💭|Decide', '✓|Check'],
    history: ['🕰️|Then', '→|Trace the changes', '🎵|Today'],
    reading: ['𝄞|Find the clef', '●|Find the note', '♫|Play'],
    guitarReading: ['〰|Find the string', '③|Read the fret', '☝|Press and pick'],
    handposition: ['①|Thumb', '② ③ ④|Middle fingers', '⑤|Little finger'],
    guitarAnatomy: ['🎸|Choose a string', '☝|Press at a fret', '♫|Pick'],
    pianoAnatomy: ['♟♟|Two black keys', '↙|Look left', 'C|White key'],
    violinAnatomy: ['🏹|Bow the string', '〰|Bridge vibrates', '🎻|Body resonates'],
    drumsAnatomy: ['🦶|Kick drum', '🥁|Snare drum', '✦|Cymbal'],
    hold: ['🧍|Balance', '🤲|Relax hands', '♫|Play'],
    'bow-ready': ['↻|Tighten', '🟫|Rosin', '↺|Loosen after play'],
    bridge: ['〰|String', '♧|Bridge', '🎻|Body'],
    tune: ['G D|Low strings', 'A E|High strings', '👂|Match pitches'],
    think: ['🎻|Open string', '☝|Place finger', '👂|Adjust by ear'],
    firstPluck: ['🤲|Hold', '👍|Pluck a tine', '〰|Let it ring'],
    firstStrum: ['🤲|Hold', '👇|Brush strings', '〰|Let them ring'],
    numbers: ['1|Do', '2|Re', '3|Mi'],
    frets: ['○|Open string', '☝|Shorten string', '↗|Higher pitch'],
    sound: ['🌬️|Air', '〰|Reed vibrates', '🎷|Air column rings'],
    care: ['🎷|Finish playing', '💧|Swab the bore', '🧳|Pack dry'],
    fingering: ['☝|Choose fingers', '● ○|Close or open', '🎷|Blow'],
    transpose: ['🎷|Alto reads C', '＝|Same sound', 'E♭|Piano plays'],
    triads: ['C|Root', 'E|Add third', 'G|Add fifth'],
    chordtypes: ['C E G|Major', 'E ↘ E♭|Lower third', 'C E♭ G|Minor'],
    arpeggios: ['C|First', 'E|Next', 'G|Then'],
    scales: ['C D E|Step up', 'F G A|Keep climbing', 'B C|Reach octave'],
    voicings: ['C E G|Root position', 'E G C|First inversion', 'G C E|Second inversion'],
    progressions: ['C|I', 'F|IV', 'G|V'],
    rudiments: ['R L|Alternate', 'R R|Double right', 'L L|Double left'],
    groove: ['1 · 3 ·|Kick', '· 2 · 4|Snare', '1 2 3 4|Count together'],
    fills: ['🥁|Groove', '♫♫|Short fill', '①|Land on one'],
    mics: ['🎙️|Overheads first', '🥁|Add close mics', '🎧|Check in mono'],
    compose: ['♫|Make a phrase', '↻|Repeat', '✎|Change the ending'],
    notation: ['✕|Cymbal head', '●|Drum head', '→|Read in time'],
    repertoire: ['👂|Hear the tune', '♫|Copy a phrase', '🔗|Join phrases'],
    vocabulary: ['👀|Find a term', '💬|Say it', '♫|Show it'],
    guide: ['🎯|Pick a goal', '♫|Try it', '✓|Mark progress']
  };
  const byId = {
    'first-sound': { kalimba: 'firstPluck', ukulele: 'firstStrum' },
    anatomy: { piano: 'pianoAnatomy', violin: 'violinAnatomy', drums: 'drumsAnatomy', guitar: 'guitarAnatomy' },
    reading: { guitar: 'guitarReading', piano: 'reading', saxophone: 'reading' },
    'read-the-numbers': 'numbers', 'why-notes-change': 'frets', setup: 'hold',
    technique: { saxophone: 'sound', drums: 'rudiments' }, keyguide: 'fingering',
    builder: 'triads', 'triad-assistance': 'triads', encyclopedia: 'triads',
    routes: 'arpeggios', 'scale-coach': 'scales', build: 'groove', beats: 'groove',
    perform: 'groove', playapiece: 'repertoire', 'repertoire-coach': 'repertoire',
    'show-what-you-learned': 'check', 'pane-vocab': 'vocabulary', 'pane-guide': 'guide',
    'performer-guide': 'guide'
  };
  function keyboard() {
    const whites = ['C', 'D', 'E', 'F', 'G'];
    const rows = [[3, 'E♭', 'Minor third'], [4, 'E', 'Major third'], [7, 'G', 'Perfect fifth']];
    return rows.map(([steps, target, title], i) => {
      const keys = whites.map((n, j) => {
        const x = 5 + j * 22;
        return '<rect x="'+x+'" y="24" width="22" height="63" rx="2" fill="'+(n === 'C' || n === target ? '#8be1ce' : 'white')+'" stroke="#263d46"/><text x="'+(x+11)+'" y="81">'+n+'</text>';
      }).join('');
      const blacks = [[20,''],[42,'E♭'],[86,'']].map(([x,n]) => '<rect x="'+x+'" y="24" width="14" height="35" rx="2" fill="'+(n === target ? '#107768' : '#253945')+'"/>'+(n === target ? '<text x="49" y="50" fill="white" font-size="10">E♭</text>' : '')).join('');
      return '<g transform="translate('+i*122+' 0)"><text x="60" y="15" font-weight="bold">'+title+'</text>'+keys+blacks+'<text x="60" y="103">C → '+target+' · '+steps+' steps</text></g>';
    }).join('');
  }
  function octaveRuler() {
    const white = [0, 2, 4, 5, 7, 9, 11, 12].map((step, i) => {
      const x = 15 + i * 42;
      return `<rect x="${x}" y="4" width="42" height="98" fill="${step % 12 ? 'white' : '#a5e9da'}" stroke="#263d46"/><text x="${x+21}" y="76">${'CDEFGABC'[i]}</text><text x="${x+21}" y="93">${step}</text>`;
    });
    const black = [[1,1],[2,3],[4,6],[5,8],[6,10]].map(([i,step]) => {
      const x = 15 + i * 42;
      return `<rect x="${x-13}" y="4" width="26" height="54" fill="#253945"/><text x="${x}" y="48" fill="white">${step}</text>`;
    });
    return white.concat(black).join('');
  }
  function backbeat() {
    const lanes = [['Hi-hat', [1,1,1,1]], ['Snare', [0,1,0,1]], ['Kick', [1,0,1,0]]];
    return lanes.map(([name, hits], row) => {
      const y = 32 + row * 26;
      return '<text x="66" y="'+(y+4)+'">'+name+'</text>' + hits.map((hit, i) => {
        const x = 130 + i * 56;
        return (row ? '' : '<text x="'+x+'" y="14">'+(i+1)+'</text>') +
          '<circle cx="'+x+'" cy="'+y+'" r="9" stroke="#31535b" fill="'+(hit ? '#176b60' : 'white')+'"/>';
      }).join('');
    }).join('');
  }
  function keyboardLandmark() {
    const white = ['C','D','E','F','G','A','B'].map((n,i) => {
      const x = 65 + i * 34;
      return '<rect x="'+x+'" y="10" width="34" height="86" fill="'+(i ? 'white' : '#8be1ce')+'" stroke="#263d46"/><text x="'+(x+17)+'" y="85">'+n+'</text>';
    }).join('');
    return white + [1,2,4,5,6].map(i => '<rect x="'+(55+i*34)+'" y="10" width="20" height="49" fill="#253945"/>').join('');
  }
  // Each frame shows one played note or a group struck together.
  const pianoPatterns = {
    handposition: [['C', 'E', 'G'], ['Thumb · 1', 'Middle · 3', 'Pinky · 5'], 'Rest your right hand over C–G. Play C, E, G with fingers 1, 3, 5. Can your wrist stay loose?'],
    builder: [['C', 'CE', 'CEG'], ['Root', 'Add third', 'Add fifth'], 'Select C, then E, then G in the builder. Check that it names C major.'],
    progressions: [['CEG', 'FAC', 'GBD'], ['C major', 'F major', 'G major'], 'Find these three groups of keys. Hold each chord for four beats, then return to C major. Any inversion works.'],
    arpeggios: [['C', 'E', 'G'], ['First', 'Next', 'Next'], 'Play C, E and G one at a time, then all together. Listen for the same harmony both ways.'],
    scales: [['C', 'D', 'E'], ['Start', 'Whole step', 'Whole step'], 'Play C–D–E. Count two half steps for each move. Now play E–F and compare the distance.'],
    technique: [['C', 'D', 'E'], ['Thumb · 1', 'Index · 2', 'Middle · 3'], 'Play C–D–E smoothly with your right hand. Repeat with a short silence between notes. Can a partner hear the difference?'],
    chordtypes: [['CEG', 'CE♭G', 'CFG'], ['C major', 'C minor', 'Csus4'], 'Keep C and G in place. Play E, then E♭, then F as the middle note. Sing each change.']
  };

  function pianoFrames(groups, labels) {
    return groups.map((group, frame) => {
      const notes = group.match(/[A-G]♭?/g);
      const whiteKeys = Array.from('CDEFGAB', (note, index) => {
        const x = 5 + 16 * index;
        const active = notes.includes(note);
        return `<rect x="${x}" y="23" width="16" height="73" rx="2" fill="${active ? '#8be1ce' : 'white'}" stroke="#263d46"/><text x="${x + 8}" y="86" font-weight="${active ? 'bold' : 'normal'}">${active ? note : ''}</text>`;
      }).join('');
      const blackKeys = [1, 2, 4, 5, 6].map(index => {
        const x = 16 * index;
        const active = index === 2 && notes.includes('E♭');
        return `<rect x="${x}" y="23" width="10" height="40" rx="2" fill="${active ? '#176b60' : '#253945'}"/>${active ? '<text x="37" y="57" fill="white" font-size="9">E♭</text>' : ''}`;
      }).join('');
      return `<g transform="translate(${frame * 122} 0)"><text x="61" y="16" font-weight="bold">${labels[frame]}</text>${whiteKeys}${blackKeys}</g>`;
    }).join('');
  }
  function guitarNeckLandmark() {
    const names = ['e', 'B', 'G', 'D', 'A', 'E'];
    const nut = 44, fw = 25;
    let out = '<rect x="44" y="18" width="300" height="62" rx="4" fill="#3a2716"/>';
    out += '<rect x="42" y="18" width="5" height="62" fill="#f4e6c8"/>';
    for (let f = 1; f <= 12; f++) {
      const x = nut + f * fw;
      out += `<line x1="${x}" y1="18" x2="${x}" y2="80" stroke="#cbd2da" stroke-width="1.4"/>`;
      if ([3, 5, 7, 9].includes(f)) out += `<circle cx="${x - fw / 2}" cy="49" r="3" fill="#f4e6c8" opacity=".8"/>`;
      if (f === 12) out += `<circle cx="${x - fw / 2}" cy="39" r="3" fill="#8be1ce"/><circle cx="${x - fw / 2}" cy="59" r="3" fill="#8be1ce"/>`;
      out += `<text x="${x - fw / 2}" y="96" font-size="10">${f === 12 ? '12 · Oct' : f}</text>`;
    }
    names.forEach((n, i) => {
      const y = 24 + i * 10;
      out += `<text x="24" y="${y + 4}" font-weight="bold" font-size="11">${n}</text><line x1="${nut}" y1="${y}" x2="344" y2="${y}" stroke="#e8c37a" stroke-width="${(1 + i * 0.35).toFixed(2)}"/>`;
    });
    return out + '<text x="44" y="12" font-size="10" font-weight="bold">Nut (0)</text><text x="331" y="12" font-size="10" font-weight="bold">Octave</text>';
  }

  function guitarIntervalRuler() {
    const marks = { 0: ['R', '#8be1ce'], 3: ['m3', '#9fd3f7'], 4: ['M3', '#8be1ce'], 7: ['P5', '#8be1ce'], 12: ['Oct', '#ffd992'] };
    const notes = ['A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A'];
    let out = '<text x="183" y="16" font-weight="bold" font-size="11">One fret = one semitone (open A string → 12th fret)</text>';
    out += '<line x1="16" y1="54" x2="352" y2="54" stroke="#8a5a34" stroke-width="2.5"/>';
    for (let f = 0; f <= 12; f++) {
      const x = 16 + f * 25.8;
      const m = marks[f];
      out += `<rect x="${x}" y="28" width="24" height="50" rx="3" fill="${m ? m[1] : 'white'}" stroke="#263d46"/>`;
      out += `<text x="${x + 12}" y="46" font-size="10" font-weight="${m ? 'bold' : 'normal'}">${notes[f]}</text>`;
      out += `<text x="${x + 12}" y="66" font-size="11" font-weight="bold">${f}</text>`;
      if (m) out += `<text x="${x + 12}" y="94" font-size="10" font-weight="bold">${m[0]}</text>`;
    }
    return out;
  }

  function miniChordBox(x, title, frets, accentIndex, footer) {
    const left = x + 22, top = 28, sg = 14, fg = 14;
    let out = `<text x="${x + 58}" y="15" font-weight="bold" font-size="11">${title}</text>`;
    out += `<line x1="${left}" y1="${top}" x2="${left + sg * 5}" y2="${top}" stroke="#172f38" stroke-width="3"/>`;
    for (let r = 1; r <= 3; r++) out += `<line x1="${left}" y1="${top + r * fg}" x2="${left + sg * 5}" y2="${top + r * fg}" stroke="#778a94" stroke-width="1"/>`;
    frets.forEach((f, i) => {
      const sx = left + i * sg;
      const hi = i === accentIndex;
      out += `<line x1="${sx}" y1="${top}" x2="${sx}" y2="${top + fg * 3}" stroke="#263d46" stroke-width="${(1.8 - i * 0.16).toFixed(2)}"/>`;
      if (f === 'x') out += `<text x="${sx}" y="${top - 4}" font-size="9" font-weight="bold">×</text>`;
      else if (f === 0) out += `<circle cx="${sx}" cy="${top - 7}" r="3.5" fill="${hi ? '#177663' : 'white'}" stroke="#263d46" stroke-width="1.4"/>`;
      else out += `<circle cx="${sx}" cy="${top + (f - 0.5) * fg}" r="5" fill="${hi ? '#177663' : '#263d46'}"/>`;
    });
    return out + `<text x="${x + 58}" y="94" font-size="10">${footer}</text>`;
  }

  function guitarChordCompare() {
    return miniChordBox(0, 'E major', [0, 2, 2, 1, 0, 0], 3, '0 2 2 1 0 0 · M3') +
      miniChordBox(122, 'E minor', [0, 2, 2, 0, 0, 0], 3, '0 2 2 0 0 0 · m3') +
      miniChordBox(244, 'Esus4', [0, 2, 2, 2, 0, 0], 3, '0 2 2 2 0 0 · P4');
  }

  function guitarGuides(id) {
    if (id === 'anatomy') return {
      art: guitarNeckLandmark(),
      caption: 'Six open strings from thick E to thin e. Each fret raises the pitch one semitone; fret 12 repeats the open note an octave higher.',
      alt: 'Horizontal six-string guitar fretboard from open nut to fret 12, with inlay dots and fret 12 marked Octave.'
    };
    if (id === 'intervals') return {
      art: guitarIntervalRuler(),
      caption: 'Start at 0 (open A). Each fret adds one semitone: 3 = minor 3rd, 4 = major 3rd, 7 = perfect 5th, 12 = octave.',
      alt: 'Guitar string from fret 0 to fret 12. Highlighted frets mark 0 Root, 3 minor third, 4 major third, 7 perfect fifth, and 12 octave.'
    };
    if (id === 'chordtypes') return {
      art: guitarChordCompare(),
      caption: 'Keep five strings in place and move only the G string: fret 1 (E major), open 0 (E minor), fret 2 (Esus4).',
      alt: 'Three guitar chord diagrams for E major, E minor, and Esus4 highlighting the single changing note on the G string.'
    };
    if (id === 'setup') return {
      art: `<g><rect x="6" y="8" width="108" height="90" rx="10" fill="#d8f2ec"/><text x="60" y="25" font-weight="bold" font-size="11">1 · Near the fret</text><line x1="20" y1="54" x2="100" y2="54" stroke="#263d46" stroke-width="2.5"/><line x1="74" y1="34" x2="74" y2="74" stroke="#536872" stroke-width="3"/><circle cx="62" cy="54" r="8" fill="#177663"/><text x="60" y="88" font-size="10">Just behind wire</text></g>` +
        `<g><rect x="129" y="8" width="108" height="90" rx="10" fill="#e0ebfc"/><text x="183" y="25" font-weight="bold" font-size="11">2 · Thumb &amp; arch</text><text x="183" y="57" font-size="24">🤏</text><text x="183" y="88" font-size="10">Curved fingertips</text></g>` +
        `<g><rect x="252" y="8" width="108" height="90" rx="10" fill="#ffebca"/><text x="306" y="25" font-weight="bold" font-size="11">3 · Tune low → high</text><text x="306" y="57" font-size="16" font-weight="bold">E A D G B e</text><text x="306" y="88" font-size="10">Relaxed wrist</text></g>`,
      caption: 'Press just behind the fret wire with curved fingertips, keep your thumb behind the neck, and tune E–A–D–G–B–e.',
      alt: 'Three guitar posture steps: press just behind the fret wire, arch fingertips with thumb behind neck, and tune strings E A D G B e.'
    };
    if (id === 'reading') return {
      art: `<g><rect x="6" y="10" width="150" height="88" rx="10" fill="#eef5f3" stroke="#263d46"/><text x="81" y="26" font-weight="bold" font-size="11">TAB: string 1, fret 3</text>` +
        ['e ── 3 ──', 'B ──────', 'G ──────', 'D ──────', 'A ──────', 'E ──────'].map((l, i) => `<text x="81" y="${41 + i * 9}" font-family="monospace" font-size="10" font-weight="${i ? 'normal' : 'bold'}">${l}</text>`).join('') +
        `</g><text x="183" y="58" font-size="22" font-weight="bold">→</text>` +
        `<g><rect x="210" y="10" width="150" height="88" rx="10" fill="#3a2716"/><text x="285" y="24" fill="#f4e6c8" font-size="11" font-weight="bold">Neck: top line = high e</text>` +
        [0, 1, 2, 3, 4, 5].map(i => `<line x1="226" y1="${34 + i * 10}" x2="346" y2="${34 + i * 10}" stroke="#e8c37a" stroke-width="${(1 + i * 0.3).toFixed(2)}"/>`).join('') +
        [1, 2, 3].map(f => `<line x1="${226 + f * 35}" y1="32" x2="${226 + f * 35}" y2="86" stroke="#cbd2da" stroke-width="1.3"/>`).join('') +
        `<circle cx="313" cy="34" r="6" fill="#8be1ce"/><text x="313" y="37" font-size="9" font-weight="bold">3</text></g>`,
      caption: 'The top line of tab is the thinnest string (high e). A number tells you which fret to press; 0 means open.',
      alt: 'Tablature showing 3 on the top line matched to fret 3 on the high e string of a guitar fretboard.'
    };
    if (id === 'builder' || id === 'triad-assistance') return {
      art: miniChordBox(0, '1 · Root (E)', [0, 'x', 'x', 'x', 'x', 'x'], 0, 'Open low E') +
        miniChordBox(122, '2 · + 3rd (G♯)', [0, 2, 2, 1, 'x', 'x'], 3, 'Add fret 1 on G') +
        miniChordBox(244, '3 · E major', [0, 2, 2, 1, 0, 0], -1, '0 2 2 1 0 0'),
      caption: 'Build a guitar chord from its root, third and fifth, then strum to hear all six strings ring.',
      alt: 'Three chord diagrams showing E major built step by step from open low E, adding G sharp, to the full open E chord.'
    };
    if (id === 'arpeggios') return {
      art: miniChordBox(0, '1 · Root', ['x', 3, 'x', 'x', 'x', 'x'], 1, 'C on string 5') +
        miniChordBox(122, '2 · Third', ['x', 3, 2, 'x', 'x', 'x'], 2, 'E on string 4') +
        miniChordBox(244, '3 · Fifth', ['x', 3, 2, 0, 'x', 'x'], 3, 'G on string 3'),
      caption: 'Hold the chord shape and pick one chord tone at a time: root, third, then fifth.',
      alt: 'Three diagrams picking C, E, and G one string at a time inside an open C chord.'
    };
    if (id === 'voicings') return {
      art: miniChordBox(0, 'Open C (1fr)', ['x', 3, 2, 0, 1, 0], 1, 'C–E–G–C–E') +
        miniChordBox(122, 'A-shape (3fr)', ['x', 3, 5, 5, 5, 3].map(n => typeof n === 'number' && n > 0 ? n - 2 : n), 1, 'Barre at 3fr') +
        miniChordBox(244, 'E-shape (8fr)', [1, 3, 3, 2, 1, 1], 0, 'Barre at 8fr'),
      caption: 'Same C major harmony in three places on the neck: open position, 3rd-fret barre, and 8th-fret barre.',
      alt: 'Three C major chord shapes in different positions up the guitar neck.'
    };
    if (id === 'progressions') return {
      art: miniChordBox(0, 'Bar 1 · Em', [0, 2, 2, 0, 0, 0], -1, 'Count 1 2 3 4') +
        miniChordBox(122, 'Bar 2 · Am', ['x', 0, 2, 2, 1, 0], -1, 'Count 1 2 3 4') +
        miniChordBox(244, 'Bar 3 · G', [3, 2, 0, 0, 0, 3], -1, 'Count 1 2 3 4'),
      caption: 'Hold each grip for four steady beats, then move smoothly to the next chord on beat 1.',
      alt: 'Chord diagrams for E minor, A minor, and G major arranged in bars of four beats.'
    };
    if (id === 'playapiece') return {
      art: `<g><rect x="6" y="8" width="108" height="90" rx="10" fill="#d8f2ec"/><text x="60" y="46" font-size="26">👂</text><text x="60" y="74" font-weight="bold">1 · Hear it</text><text x="60" y="89" font-size="10">Hum the rhythm</text></g><text x="121" y="55">›</text>` +
        `<g><rect x="129" y="8" width="108" height="90" rx="10" fill="#e0ebfc"/><text x="183" y="46" font-size="26">🎸</text><text x="183" y="74" font-weight="bold">2 · Track frets</text><text x="183" y="89" font-size="10">Tab + neck glow</text></g><text x="244" y="55">›</text>` +
        `<g><rect x="252" y="8" width="108" height="90" rx="10" fill="#ffebca"/><text x="306" y="46" font-size="26">🥁</text><text x="306" y="74" font-weight="bold">3 · Steady time</text><text x="306" y="89" font-size="10">Play slowly first</text></g>`,
      caption: 'Listen to the guitar phrase first, watch the glowing string and fret, then play along at a slow tempo.',
      alt: 'Three steps to play a guitar piece: hear the rhythm, track the glowing tab and fret, and play in steady time.'
    };
    return null;
  }

  function violinGuides(id) {
    if (id === 'anatomy') return {
      art: `<g><rect x="6" y="8" width="108" height="90" rx="10" fill="#d8f2ec"/><text x="60" y="25" font-weight="bold" font-size="11">1 · Bow grabs</text><line x1="20" y1="54" x2="100" y2="54" stroke="#263d46" stroke-width="2.5"/><line x1="48" y1="32" x2="72" y2="74" stroke="#7a4a2a" stroke-width="4" stroke-linecap="round"/><text x="60" y="88" font-size="10">Rosin sticks &amp; slips</text></g><text x="121" y="55">›</text>` +
        `<g><rect x="129" y="8" width="108" height="90" rx="10" fill="#e0ebfc"/><text x="183" y="25" font-weight="bold" font-size="11">2 · Bridge rocks</text><path d="M168 72 L198 72 L193 42 L173 42 Z" fill="#efd9a8" stroke="#263d46" stroke-width="1.5"/><path d="M164 38 Q183 33 202 38" fill="none" stroke="#176b60" stroke-width="2"/><text x="183" y="88" font-size="10">Moves spruce top</text></g><text x="244" y="55">›</text>` +
        `<g><rect x="252" y="8" width="108" height="90" rx="10" fill="#ffebca"/><text x="306" y="25" font-weight="bold" font-size="11">3 · Box sings</text><ellipse cx="306" cy="54" rx="22" ry="15" fill="#b5652a" stroke="#5c2f12" stroke-width="1.5"/><circle cx="306" cy="54" r="24" fill="none" stroke="#176b60" stroke-width="1.2" stroke-dasharray="3 3"/><text x="306" y="88" font-size="10">Air &amp; wood resonate</text></g>`,
      caption: 'Rosined bow hair sets the string vibrating, which rocks the maple bridge and makes the hollow wooden box sing.',
      alt: 'Three-step diagram of violin sound: bow hair vibrates the string, the bridge rocks the top, and the hollow body resonates.'
    };
    if (id === 'hold') return {
      art: `<g><rect x="6" y="8" width="108" height="90" rx="10" fill="#d8f2ec"/><text x="60" y="25" font-weight="bold" font-size="11">1 · Collarbone</text><ellipse cx="60" cy="56" rx="28" ry="11" fill="#b5652a" stroke="#5c2f12" stroke-width="1.5"/><circle cx="44" cy="48" r="7" fill="#172f38"/><text x="60" y="88" font-size="10">Left hand stays free</text></g>` +
        `<g><rect x="129" y="8" width="108" height="90" rx="10" fill="#e0ebfc"/><text x="183" y="25" font-weight="bold" font-size="11">2 · Bunny bow</text><line x1="146" y1="54" x2="220" y2="54" stroke="#6b3412" stroke-width="4" stroke-linecap="round"/><circle cx="176" cy="58" r="5" fill="#8be1ce" stroke="#263d46"/><circle cx="192" cy="47" r="4" fill="#176b60"/><text x="183" y="88" font-size="10">Bent thumb, soft hand</text></g>` +
        `<g><rect x="252" y="8" width="108" height="90" rx="10" fill="#ffebca"/><text x="306" y="25" font-weight="bold" font-size="11">3 · Bow lane</text><line x1="278" y1="42" x2="334" y2="42" stroke="#263d46" stroke-width="2"/><line x1="278" y1="68" x2="334" y2="68" stroke="#8a5a34" stroke-width="2"/><line x1="270" y1="55" x2="342" y2="55" stroke="#176b60" stroke-width="3"/><text x="306" y="88" font-size="10">Parallel to bridge</text></g>`,
      caption: 'Balance the violin on collarbone and jaw, curve the bow thumb like a bunny, and draw the bow parallel to the bridge.',
      alt: 'Three posture frames: collarbone balance, curved thumb bow hold, and bow traveling parallel between bridge and fingerboard.'
    };
    if (id === 'bow-ready') return {
      art: `<g><rect x="6" y="8" width="108" height="90" rx="10" fill="#ffebca"/><text x="60" y="24" font-weight="bold" font-size="11">Too loose</text><path d="M18 46 Q60 66 102 46" fill="none" stroke="#6b3412" stroke-width="3.5"/><path d="M18 68 Q60 76 102 68" fill="none" stroke="#b9ae97" stroke-width="2.5"/><text x="60" y="90" font-size="10">Stick scrapes</text></g>` +
        `<g><rect x="129" y="8" width="108" height="90" rx="10" fill="#d8f2ec"/><text x="183" y="24" font-weight="bold" font-size="11">Just right ✓</text><path d="M141 44 Q183 56 225 44" fill="none" stroke="#6b3412" stroke-width="3.5"/><line x1="141" y1="68" x2="225" y2="68" stroke="#263d46" stroke-width="2.2"/><circle cx="183" cy="61" r="5" fill="#176b60" opacity=".35"/><text x="183" y="90" font-size="10">Pencil-width gap</text></g>` +
        `<g><rect x="252" y="8" width="108" height="90" rx="10" fill="#fde8e8"/><text x="306" y="24" font-weight="bold" font-size="11">Too tight</text><path d="M264 50 Q306 38 348 50" fill="none" stroke="#6b3412" stroke-width="3.5"/><line x1="264" y1="68" x2="348" y2="68" stroke="#263d46" stroke-width="2.2"/><text x="306" y="90" font-size="10">Loses its spring</text></g>`,
      caption: 'Tighten the bow until a pencil just fits between stick and hair at the middle, with the stick still curving slightly inward.',
      alt: 'Three bow tension diagrams: too loose, ideal pencil-width gap with inward curve, and overtightened bowing outward.'
    };
    if (id === 'bridge') return {
      art: `<g><rect x="14" y="8" width="160" height="92" rx="10" fill="#d8f2ec"/><text x="94" y="24" font-weight="bold" font-size="11">90° upright ✓</text><path d="M36 74 Q94 64 152 74" fill="none" stroke="#8a5a34" stroke-width="3"/><path d="M88 68 L100 68 L98 34 L90 34 Z" fill="#efd9a8" stroke="#263d46"/><line x1="100" y1="68" x2="98" y2="34" stroke="#176b60" stroke-width="2.5"/><text x="94" y="90" font-size="10">Back face straight up</text></g>` +
        `<g><rect x="192" y="8" width="160" height="92" rx="10" fill="#fde8e8"/><text x="272" y="24" font-weight="bold" font-size="11">Leaning ✕</text><path d="M214 74 Q272 64 330 74" fill="none" stroke="#8a5a34" stroke-width="3"/><g transform="rotate(-14 272 68)"><path d="M266 68 L278 68 L276 34 L268 34 Z" fill="#efd9a8" stroke="#b23b3b" stroke-width="1.5"/></g><line x1="278" y1="68" x2="278" y2="32" stroke="#176b60" stroke-width="1.2" stroke-dasharray="3 3"/><text x="272" y="90" font-size="10">Tuning pulled it forward</text></g>`,
      caption: 'String tension is all that holds the bridge up. Check from the side that its tailpiece-facing back stands at 90 degrees.',
      alt: 'Side view comparing an upright 90-degree violin bridge with one leaning toward the fingerboard.'
    };
    if (id === 'tune') return {
      art: `<line x1="48" y1="52" x2="318" y2="52" stroke="#263d46" stroke-width="2"/>` +
        [['G3', 48, '#c9862b', '196 Hz'], ['D4', 138, '#2f8f7a', '294 Hz'], ['A4', 228, '#7a4fae', '440 Hz ★'], ['E5', 318, '#c94f6d', '659 Hz']].map(([name, x, col, hz], i) =>
          `<circle cx="${x}" cy="52" r="18" fill="${col}"/><text x="${x}" y="57" fill="white" font-weight="bold" font-size="13">${name}</text><text x="${x}" y="86" font-size="10" font-weight="bold">${hz}</text>` +
          (i < 3 ? `<text x="${x + 45}" y="42" font-size="10" font-weight="bold">+5th</text>` : '')
        ).join('') +
        `<text x="183" y="18" font-weight="bold" font-size="11">Tune A4 first, then match each neighbour until beating stops</text>`,
      caption: 'Four strings tuned in perfect fifths: G3, D4, A4 (440 Hz), and E5. Match adjacent strings until the wobble disappears.',
      alt: 'Diagram of the four open violin strings G3, D4, A4, and E5 connected by perfect fifths, with A4 at 440 Hz marked first.'
    };
    if (id === 'think') return {
      art: `<text x="183" y="18" font-weight="bold" font-size="11">D string · first position: whole-step gaps vs. half-step touch</text>` +
        `<rect x="26" y="34" width="314" height="34" rx="8" fill="#181310"/><line x1="46" y1="51" x2="332" y2="51" stroke="#e9e3d3" stroke-width="2.5"/><rect x="44" y="34" width="4" height="34" fill="#f4e6c8"/>` +
        [[46, '0', 'D', '#f4e6c8', '#172f38'], [122, '1', 'E', '#8be1ce', '#172f38'], [198, '2', 'F♯', '#8be1ce', '#172f38'], [234, '3', 'G', '#ffd992', '#172f38'], [310, '4', 'A', '#8be1ce', '#172f38']].map(([x, f, n, bg, fg]) =>
          `<circle cx="${x}" cy="51" r="11" fill="${bg}" stroke="#263d46"/><text x="${x}" y="55" fill="${fg}" font-weight="bold" font-size="10">${f}</text><text x="${x}" y="86" font-weight="bold" font-size="11">${n}</text>`
        ).join('') +
        `<text x="216" y="102" font-size="10" font-weight="bold" fill="#176b60">2 &amp; 3 touch (half step)</text>`,
      caption: 'On a fretless fingerboard, whole steps have space between fingers while half steps touch. Compare finger 4 with the next open string.',
      alt: 'D string first position diagram showing wide gaps for D to E and E to F sharp, and touching fingers 2 and 3 for F sharp to G.'
    };
    if (id === 'patterns-guide') return {
      art: `<g><text x="90" y="16" font-weight="bold" font-size="11">High 2 · 2 &amp; 3 touch (Major)</text><rect x="14" y="26" width="152" height="36" rx="6" fill="#181310"/><line x1="26" y1="44" x2="156" y2="44" stroke="#e9e3d3" stroke-width="2"/>` +
        [[30, '0'], [64, '1'], [98, '2'], [116, '3'], [148, '4']].map(([x, f]) => `<circle cx="${x}" cy="44" r="9" fill="${f === '2' || f === '3' ? '#ffd992' : '#8be1ce'}"/><text x="${x}" y="48" font-size="9" font-weight="bold">${f}</text>`).join('') +
        `<text x="90" y="84" font-size="10">D – E – F♯G – A</text></g>` +
        `<g><text x="276" y="16" font-weight="bold" font-size="11">Low 2 · 1 &amp; 2 touch (Minor)</text><rect x="200" y="26" width="152" height="36" rx="6" fill="#181310"/><line x1="212" y1="44" x2="342" y2="44" stroke="#e9e3d3" stroke-width="2"/>` +
        [[216, '0'], [250, '1'], [268, 'L2'], [302, '3'], [334, '4']].map(([x, f]) => `<circle cx="${x}" cy="44" r="9" fill="${f === '1' || f === 'L2' ? '#ffd992' : '#8be1ce'}"/><text x="${x}" y="48" font-size="9" font-weight="bold">${f}</text>`).join('') +
        `<text x="276" y="84" font-size="10">D – EF – G – A</text></g>`,
      caption: 'Compare the two most common violin hand shapes: move only finger 2 back against finger 1 to change major to minor.',
      alt: 'Comparison of High 2 pattern where fingers 2 and 3 touch, and Low 2 pattern where fingers 1 and 2 touch.'
    };
    if (id === 'pane-songbank') return {
      art: `<text x="183" y="18" font-weight="bold" font-size="10">Twinkle opening: down-bow (∏) and up-bow (∨) on A and E strings</text>` +
        [['∏', 'A4', 44, 68, '#7a4fae'], ['∨', 'A4', 90, 68, '#7a4fae'], ['∏', 'E5', 136, 44, '#c94f6d'], ['∨', 'E5', 182, 44, '#c94f6d'], ['∏', 'F♯5', 228, 36, '#c94f6d'], ['∨', 'F♯5', 274, 36, '#c94f6d'], ['∏', 'E5', 320, 44, '#c94f6d']].map(([bow, note, x, y, col]) =>
          `<text x="${x}" y="31" font-size="11" font-weight="bold">${bow}</text><circle cx="${x}" cy="${y}" r="11" fill="${col}"/><text x="${x}" y="${y + 4}" fill="white" font-size="9" font-weight="bold">${note}</text>`
        ).join('') +
        `<text x="183" y="96" font-size="10">Sing the melody first so your ear guides every finger and string crossing</text>`,
      caption: 'Start with tunes you can already sing. Alternate down-bow (∏) and up-bow (∨) cleanly across string crossings.',
      alt: 'Twinkle opening melody contour showing alternating down-bow and up-bow markings across A4, E5, and F sharp 5.'
    };
    return null;
  }

  window.instrumentVisualGuide = function (station, instrument) {
    const mapping = byId[station.id];
    const key = typeof mapping === 'object' ? mapping[instrument] : mapping || station.id;
    const frames = sequences[key] || sequences.practice;
    const intervals = station.id === 'intervals';
    const guitar = instrument === 'guitar' ? guitarGuides(station.id) : null;
    const violin = instrument === 'violin' ? violinGuides(station.id) : null;
    const custom = guitar || violin;
    const pattern = instrument === 'piano' && pianoPatterns[station.id === 'technique-lab' ? 'technique' : station.id];
    const pianoIntervals = intervals && instrument === 'piano';
    const caption = custom ? custom.caption : pianoIntervals ? 'Start at zero on C. Each neighboring key adds one semitone. Choose an interval below to hear it.' : pattern ? pattern[2] : key === 'groove' ? 'Play the filled dots. Count across each row from 1 to 4.' :
      key === 'pianoAnatomy' ? 'Find the pair of black keys. C is the white key just to their left.' :
      intervals ? 'Start on C. Count every key up to the second highlighted note.' :
      frames.map(f => f.split('|')[1]).join(' → ') + '.';
    const art = custom ? custom.art : pianoIntervals ? octaveRuler() : pattern ? pianoFrames(pattern[0], pattern[1]) : intervals ? keyboard() : key === 'groove' ? backbeat() : key === 'pianoAnatomy' ? keyboardLandmark() : frames.map((frame, i) => {
      const [icon, label] = frame.split('|');
      const x = 60 + i * 122;
      return '<g><rect x="'+(x-54)+'" y="8" width="108" height="90" rx="12" fill="'+['#d8f2ec','#e0ebfc','#ffebca'][i]+'"/><text x="'+x+'" y="53" font-size="'+(icon.length > 4 ? 20 : 29)+'">'+icon+'</text><text x="'+x+'" y="79">'+label+'</text></g>'+(i < 2 ? '<text x="'+(x+61)+'" y="55">›</text>' : '');
    }).join('');
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 366 110"><rect width="366" height="110" rx="10" fill="#fafcfb"/><g font-family="system-ui,sans-serif" font-size="12" text-anchor="middle" fill="#172f38">'+art+'</g></svg>';
    const fig = document.createElement('figure');
    fig.className = 'ist-visual-guide';
    fig.dataset.zoomable = '';
    const img = document.createElement('img');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    img.alt = custom ? custom.alt : pianoIntervals ? 'Keyboard from C to the next C. Each key shows its distance above C, from zero to twelve semitones.' : intervals ? 'Keyboards show C to E flat, E and G at three, four and seven semitones.' : key === 'groove' ? 'Hi-hat on all four beats, kick on one and three, snare on two and four.' : caption;
    const cap = document.createElement('figcaption');
    cap.textContent = caption;
    fig.append(img, cap);
    return fig;
  };
})();
