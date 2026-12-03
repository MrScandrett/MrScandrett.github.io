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
  window.instrumentVisualGuide = function (station, instrument) {
    const mapping = byId[station.id];
    const key = typeof mapping === 'object' ? mapping[instrument] : mapping || station.id;
    const frames = sequences[key] || sequences.practice;
    const intervals = station.id === 'intervals';
    const pattern = instrument === 'piano' && pianoPatterns[station.id === 'technique-lab' ? 'technique' : station.id];
    const pianoIntervals = intervals && instrument === 'piano';
    const caption = pianoIntervals ? 'Start at zero on C. Each neighboring key adds one semitone. Choose an interval below to hear it.' : pattern ? pattern[2] : key === 'groove' ? 'Play the filled dots. Count across each row from 1 to 4.' :
      key === 'pianoAnatomy' ? 'Find the pair of black keys. C is the white key just to their left.' :
      intervals ? 'Start on C. Count every key up to the second highlighted note.' :
      frames.map(f => f.split('|')[1]).join(' → ') + '.';
    const art = pianoIntervals ? octaveRuler() : pattern ? pianoFrames(pattern[0], pattern[1]) : intervals ? keyboard() : key === 'groove' ? backbeat() : key === 'pianoAnatomy' ? keyboardLandmark() : frames.map((frame, i) => {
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
    img.alt = pianoIntervals ? 'Keyboard from C to the next C. Each key shows its distance above C, from zero to twelve semitones.' : intervals ? 'Keyboards show C to E flat, E and G at three, four and seven semitones.' : key === 'groove' ? 'Hi-hat on all four beats, kick on one and three, snare on two and four.' : caption;
    const cap = document.createElement('figcaption');
    cap.textContent = caption;
    fig.append(img, cap);
    return fig;
  };
})();
