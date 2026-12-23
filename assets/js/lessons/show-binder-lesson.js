// Show Binder lesson: the "which desk?" check, the safety-call scenarios and the scale explorer.
(() => {
  'use strict';

  // Each quiz host: [data-sb-quiz="desks|safety"]. Every question has one right answer and a reason.
  const QUIZZES = {
    desks: {
      options: ['Stage Plotting', 'Cue Sheets', 'Projection Mapping', 'Show Cue Desk'],
      items: [
        ['The director wants the storm wagon 2 feet further downstage. Which desk changes first?', 0,
          'The ground plan is where scenery lives. Move the spike mark there, then tell projection: the surface they mapped just moved.'],
        ['A new thunder crash is added between sound cues 12 and 13. Where does it get its number?', 3,
          'The sound desk numbers it 12.5, so every number already written in the prompt book stays right. Then the cue sheet gets a new line.'],
        ['The stage manager needs to know the exact word that triggers the blackout.', 1,
          'The cue sheet (the prompt book) holds every cue, its number and its standby line in script order. It is the one place the whole team agrees on timing.'],
        ['Clouds are spilling onto an actor’s face during the storm.', 2,
          'Projection Mapping draws a mask over the acting area, so light stays on the scenery and off the performers.'],
        ['A new crew member asks where to stand to hand off the lantern during the blackout.', 0,
          'Crew traffic, prop tables and glow-tape spike marks all belong on the ground plan, so the handoff happens in the same place every night.'],
        ['The show is going to a festival on another stage next month. What do you send first?', 1,
          'Send the production packet from the binder: the cue sheet, plot, projection and sound files under one show name. The cue sheet is the index that tells the new venue’s crew how they fit together.']
      ]
    },
    safety: {
      options: null,
      items: [
        ['A crew member on the fly rail is about to bring in a batten. An actor is standing under it.', ['Call “Hold!” and stop', 'Fly it in slowly', 'Wave at the actor'], 0,
          '“Hold” stops all movement. Anyone can call it, and nobody moves again until the stage manager clears it. Then clear the area and fly the batten in.'],
        ['You hear “Heads!” shouted from above while you are on stage.', ['Look up to see what fell', 'Cover your head and move away. Don’t look up', 'Stand still and wait'], 1,
          '“Heads!” means something is falling. Looking up puts your face in its path. Protect your head and get clear.'],
        ['Lights are about to go out for a scene change while crew are moving a wagon.', ['Call “Going dark” first, and use glow tape', 'Do the change faster', 'Leave the work lights on all show'], 0,
          'A warning before every blackout, glow-tape spike marks, and a planned path let crew work safely in the dark.'],
        ['A power cable crosses the backstage path to the quick-change booth.', ['Tape it flat with gaff tape or use a cable ramp', 'Step over it carefully', 'Cover it with a rug'], 0,
          'Gaff tape (cloth, removable) or a cable ramp keeps cords flat and visible. Rugs hide trip hazards, and duct tape leaves residue and tears.'],
        ['You are focusing a light from a ladder and need a wrench.', ['Ask a spotter to hand it up; tether your tools', 'Carry it up in your back pocket', 'Have someone toss it to you'], 0,
          'Ladder work always has a spotter, three points of contact, and tethered tools so nothing drops on the people below.'],
        ['The director wants haze for the storm scene.', ['Check with the venue about smoke detectors, warn the cast and audience, test it in tech', 'Turn the hazer on at the performance', 'Haze is harmless, so no plan is needed'], 0,
          'Haze can set off detectors and bother people with asthma. The venue, the cast and the audience need to know, and it gets tested during tech, never for the first time in front of an audience.'],
        ['During a performance, an actor is hurt and the show must stop.', ['The stage manager calls a hold, brings up house lights and follows the emergency plan', 'Keep the show going', 'Whoever is closest decides'], 0,
          'The stage manager has the authority to stop the show. The emergency plan (who calls whom, where the first-aid kit is, how the audience is informed) is written before opening night.']
      ]
    }
  };

  function quiz(host) {
    const data = QUIZZES[host.dataset.sbQuiz];
    if (!data) return;
    const score = document.createElement('p');
    score.className = 'sb-score';
    score.setAttribute('role', 'status');
    let right = 0, answered = 0;
    data.items.forEach((item, qi) => {
      const [prompt] = item;
      const options = data.options || item[1];
      const answer = data.options ? item[1] : item[2];
      const why = data.options ? item[2] : item[3];
      const box = document.createElement('div');
      box.className = 'sb-q';
      const p = document.createElement('p');
      p.innerHTML = '<strong>' + (qi + 1) + '.</strong> ';
      p.append(prompt);
      const row = document.createElement('div');
      row.className = 'te-button-row';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Answers for question ' + (qi + 1));
      const note = document.createElement('p');
      note.className = 'sb-why';
      note.setAttribute('aria-live', 'polite');
      options.forEach((label, oi) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'te-button';
        b.textContent = label;
        b.onclick = () => {
          if (row.dataset.done) return;
          row.dataset.done = '1';
          answered++;
          if (oi === answer) right++;
          b.classList.add(oi === answer ? 'right' : 'wrong');
          row.children[answer].classList.add('right');
          [...row.children].forEach(x => x.setAttribute('aria-disabled', 'true'));
          note.textContent = (oi === answer ? 'Yes. ' : 'Not quite: ' + options[answer] + '. ') + why;
          score.textContent = right + ' of ' + answered + ' right' + (answered === data.items.length ? ' · all answered' : '');
        };
        row.append(b);
      });
      box.append(p, row, note);
      host.append(box);
    });
    host.append(score);
  }

  // Scale explorer: the same show at seven sizes of venue.
  const SCALES = [
    { name: 'Classroom or black box', seats: 'about 50–150 seats',
      people: 'A director, a stage manager and a handful of student crew who each cover several jobs.',
      paper: 'One cue sheet and a simple ground plan. The stage manager may run the sound too.',
      comms: 'Voice and hand signals. Everyone can see everyone.',
      control: 'A small lighting board and a laptop for sound.',
      safety: 'Clear aisles, two known exits, cables taped down, an adult who knows the room.' },
    { name: 'School auditorium', seats: 'about 300–900 seats',
      people: 'A stage manager calling the show, an assistant SM backstage, board operators, deck crew, a fly crew if there is a fly system.',
      paper: 'The full binder: ground plan, cue sheet as prompt book, sound and projection files, a sign-in sheet and run sheet.',
      comms: 'Headsets (“on headset”), so the booth and the wings hear the same call.',
      control: 'A memory lighting console and a show-control laptop for sound and video.',
      safety: 'Trained adults run the fly system; a fire marshal sets the occupancy; a safety talk starts every tech week.' },
    { name: 'Regional professional theatre', seats: 'about 500–1,200 seats',
      people: 'Department heads for every area, professional designers, run crew who may be union members.',
      paper: 'Paperwork follows industry formats so a new crew member can read it on day one.',
      comms: 'Several headset channels (lights, sound, deck), plus cue lights for silent cues.',
      control: 'Consoles with hundreds of channels; automation for moving scenery.',
      safety: 'Written rigging inspections, fall protection for working at height, a safety officer.' },
    { name: 'Broadway or West End house', seats: 'about 1,000–1,900 seats',
      people: 'A production stage manager with assistants, dozens of crew, dressers and wig staff, eight shows a week.',
      paper: 'The prompt book is a legal record of the show: every cue, every blocking note, every change, so understudies and replacements can step in.',
      comms: 'Headsets, cue lights and paging to every dressing room.',
      control: 'Networked lighting, sound and video, often triggered from one show-control timeline.',
      safety: 'Automation with emergency stops, fire curtains, inspected rigging, and strict rules for haze, flame and flying performers.' },
    { name: 'National tour', seats: 'a different house every week or two',
      people: 'A touring crew travels with the show and trains a new local crew in every city.',
      paper: 'The paperwork has to rebuild the show in a strange building in a day or two: load-in plans, truck packs, the same cue list in every city.',
      comms: 'Everything labelled so a local crew member can follow it the first time.',
      control: 'The same show files load into the same consoles every week, so the show looks the same everywhere.',
      safety: 'Every venue is new: a fresh walk-through of exits, power and rigging points at each load-in.' },
    { name: 'Arena concert', seats: 'about 10,000–20,000 seats',
      people: 'Riggers, production managers, video and audio teams, pyrotechnicians, and a show caller.',
      paper: 'Rigging plots with weights for every motor point, power plans, and a show file synced to timecode.',
      comms: 'A production radio network across a building the size of a city block.',
      control: 'Lighting, video, lasers and effects locked to timecode so a song plays back the same every night.',
      safety: 'Engineers check every load hung overhead; crowd management and evacuation plans; licensed pyrotechnics only.' },
    { name: 'Stadium or festival', seats: 'about 40,000+ people',
      people: 'Hundreds of workers across staging, power, security and medical teams, sometimes on multiple stages.',
      paper: 'A production book for the whole site, with the show’s cue paperwork as one chapter.',
      comms: 'Radio channels per department and public-address plans for emergencies.',
      control: 'Delay towers so the back of the field hears sound in time with the stage; timecode for everything.',
      safety: 'Weather plans (lightning, wind limits on the stage roof), crowd-crush prevention, on-site medics, and a clear authority to stop the show.' }
  ];

  function scale(host) {
    const input = host.querySelector('input[type="range"]');
    const out = host.querySelector('.sb-scale-out');
    if (!input || !out) return;
    input.max = String(SCALES.length - 1);
    const draw = () => {
      const s = SCALES[Number(input.value)] || SCALES[0];
      input.setAttribute('aria-valuetext', s.name);
      out.innerHTML = '';
      const h = document.createElement('h3'); h.textContent = s.name;
      const seats = document.createElement('p'); seats.className = 'sb-seats'; seats.textContent = s.seats;
      const grid = document.createElement('div'); grid.className = 'sb-scale-grid';
      for (const [label, key] of [['People', 'people'], ['Paperwork', 'paper'], ['Communication', 'comms'], ['Show control', 'control'], ['Safety', 'safety']]) {
        const cell = document.createElement('div');
        const strong = document.createElement('strong'); strong.textContent = label;
        const span = document.createElement('span'); span.textContent = s[key];
        cell.append(strong, span); grid.append(cell);
      }
      out.append(h, seats, grid);
    };
    input.addEventListener('input', draw);
    draw();
  }

  document.querySelectorAll('[data-sb-quiz]').forEach(quiz);
  document.querySelectorAll('[data-sb-scale]').forEach(scale);
})();
