(() => {
  const game = document.querySelector('#midnight');
  const room = game.querySelector('#night-room');
  const modal = game.querySelector('dialog');
  const tasks = [
    ['West stacks',17,37,'The Tell-Tale Heart','Edgar Allan Poe',
      '“I heard all things in the heaven and in the earth. I heard many things in hell.”',
      'A voice behind the books insists it can hear you. What makes this narrator hard to trust?',
      ['He speaks in the first person.','He claims to hear beyond human limits.','He repeats the verb “heard.”'],1,
      'The impossible boast makes us doubt his senses. First-person narration alone tells us nothing about honesty.'],
    ['Window',50,45,'The Fall of the House of Usher','Edgar Allan Poe',
      '“the vacant eye-like windows”',
      'The glass seems to watch you. Which revision removes the comparison and keeps the emptiness?',
      ['The empty windows','The hollow eyes of the house','The windows stared into the dark'],0,
      '“Eye-like” turns a building into something almost alive. Take it away and the house loses its gaze.'],
    ['East stacks',83,37,'Frankenstein','Mary Shelley',
      '“It was on a dreary night of November that I beheld the accomplishment of my toils.”',
      'A page turns by itself. Which word casts a shadow over Victor’s success before we see what he made?',
      ['November','accomplishment','dreary'],2,
      '“Dreary” sets a gloomy mood. It makes us expect trouble at a moment that could have felt triumphant.'],
    ['Writing desk',50,86,'The Monkey’s Paw','W. W. Jacobs',
      '“A third knock sounded through the house.”',
      'Something knocks under the desk. Which missing detail keeps the suspense alive?',
      ['How many knocks there were','Who or what is knocking','Whether the sound carried'],1,
      'We hear the effect before we see its cause. That gap gives our imagination time to invent an answer.']
  ];
  // Repeated carved bays, with a different arrangement of spines on each shelf.
  const repeat = (n,draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
  const bays = [0,190,820,1010].map((x,b)=>`<g transform="translate(${x} 0)">
    <rect width="190" height="380" fill="#100d19" stroke="#674232" stroke-width="14"/>
    ${repeat(6,r=>`<g transform="translate(10 ${r*61+7})">
      ${repeat(14,i=>{
        const k = i*37+r*73+b*19;
        const h = 31+k%24;
        return `<g transform="translate(${i*12} ${55-h})"><rect width="11" height="${h}" rx="2" fill="${['#57313a','#343655','#215054','#79432f','#473047'][k%5]}"/><path d="M1 5h9M1 9h9M1 ${h-5}h9" stroke="#c39054" opacity=".65"/></g>`;
      })}
      <path d="M-4 56h178" stroke="#98603d" stroke-width="4"/></g>`)}
    <path d="M0 380V100Q0 35 95 6Q190 35 190 100V380" fill="none" stroke="#281b24" stroke-width="19"/>
    </g>`).join('');
  room.innerHTML = `<svg aria-hidden="true" viewBox="0 0 1200 460" preserveAspectRatio="none">
    <defs>
      <linearGradient id="glass" x2="0" y2="1"><stop stop-color="#172049"/><stop offset="1" stop-color="#7cb5bf"/></linearGradient>
      <radialGradient id="light"><stop stop-color="#ffef93"/><stop offset=".2" stop-color="#ff9c36" stop-opacity=".6"/><stop offset="1" stop-color="#f47922" stop-opacity="0"/></radialGradient>
      <radialGradient id="shade" r=".67"><stop offset=".4" stop-color="#070b19" stop-opacity="0"/><stop offset="1" stop-color="#070b19"/></radialGradient>
    </defs>
    <rect width="1200" height="460" fill="#171423"/>${bays}
    <path d="M462 355V145Q462 62 600 6Q738 62 738 145V355Z" fill="url(#glass)" stroke="#674635" stroke-width="12"/>
    <circle cx="645" cy="109" r="42" fill="#fff5ce"/>
    <path d="M465 307l39-93 27 58 35-101 37 122 48-86 21 38 35-96 30 113v90H465Z" fill="#17263a"/>
    <path d="M600 8V356M521 54V356M679 54V356M462 157H738M462 264H738M521 157Q522 95 600 54Q678 95 679 157" fill="none" stroke="#151525" stroke-width="9"/>
    <g class="ghost" fill="#ceffff"><path d="M548 330Q571 306 568 262C568 213 625 209 626 262Q627 316 659 334L611 318L596 336L581 317Z"/><g fill="#152039"><ellipse cx="587" cy="252" rx="4" ry="8"/><ellipse cx="606" cy="252" rx="4" ry="8"/></g></g>
    <path d="M0 380H1200V460H0Z" fill="#37202a"/>
    ${repeat(15,i=>`<path d="M${i*86} 380L${i*150-450} 460" stroke="#130f1e" stroke-width="4"/>`)}
    <path d="M362 365H838L922 423H278Z" fill="#603827" stroke="#aa7548" stroke-width="5"/>
    <path d="M278 426H922V460H278Z" fill="#301e22"/>
    <path d="M600 378Q550 353 493 368L453 410Q532 399 600 418Q668 399 747 410L707 368Q650 353 600 378" fill="#e1c799" stroke="#845432" stroke-width="4"/>
    ${[122,405,795,1078].map(x=>`<g transform="translate(${x} 370)"><path d="M-22 0H22L5-13V-36H-5V-13Z" fill="#b07a3e"/><rect x="-6" y="-82" width="12" height="47" fill="#ffdb99"/><g class="flame"><circle cy="-90" r="125" fill="url(#light)"/><path d="M0-82Q-12-84 2-112Q11-82 0-82" fill="#fffed5"/></g></g>`).join('')}
    <rect width="1200" height="460" fill="url(#shade)"/>
    <circle cx="600" cy="64" r="54" fill="#171424" stroke="#ae804c" stroke-width="5"/>
    ${repeat(12,i=>`<path transform="rotate(${30*i} 600 64)" d="M600 18v9" stroke="#e6c184" stroke-width="3"/>`)}
    <path d="M600 64V30" stroke="#ffe4ad" stroke-width="5"/>
  </svg>`;

  const solved = new Set();
  const word = 'ECHO';
  const options = game.querySelector('#night-options');
  const feedback = game.querySelector('#night-feedback');
  function button(parent,label,action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.onclick = action;
    parent.append(el);
    return el;
  }
  function show(source,title,quote,prompt) {
    game.querySelector('#night-source').textContent = source;
    game.querySelector('#night-book').textContent = title;
    game.querySelector('blockquote').textContent = quote;
    game.querySelector('#night-question').textContent = prompt;
    feedback.textContent = '';
    options.replaceChildren();
    modal.showModal();
  }
  function inspect(i) {
    const [name,,,title,author,quote,prompt,answers,key,reason] = tasks[i];
    show(name+' · '+author,title,quote,prompt);
    function reveal() {
      solved.add(i);
      update();
      options.replaceChildren();
      feedback.textContent = 'Letter '+word[i]+' recovered. '+reason;
      button(options,solved.size===4?'Inspect the clock':'Keep exploring',()=>{
        modal.close();
        if(solved.size===4) clock();
      }).focus();
    }
    if(solved.has(i)) return reveal();
    answers.forEach((answer,j)=>button(options,answer,()=>{
      if(j===key) reveal();
      else feedback.textContent = ['Which claim would be impossible to verify?','Look for eyes or a human action.','Which word describes a feeling?','The sentence gives a number and a place.'][i];
    }));
  }
  let escaped = false;
  function clock() {
    if(escaped) return ending();
    if(solved.size<4) {
      show('The clock','The hands are stuck','“I speak only after you do.”','Find the missing letters at '+tasks.filter((_,i)=>!solved.has(i)).map(t=>t[0]).join(', ')+'.');
      return;
    }
    show('The clock','One last sound','“I speak only after you do.”','What word did the library give you?');
    ['HUSH','ECHO','CHIME'].forEach(w=>button(options,w,()=>{
      if(w!==word) feedback.textContent='Read your letters in order. '+word.split('').join(' · ');
      else { escaped=true; update(); ending(); }
    }));
  }
  function ending() {
    show('12:01 AM · Door unlocked','The thirteenth chime','You whisper “echo.” A voice behind you whispers it first.','The door swings open. Before you leave, explain how changing “first” to “back” would make that last line less unsettling.');
    button(options,'Visit the story shelf',()=>{modal.close();location.hash='stories';}).focus();
  }
  const spots = [...tasks,['Clock',50,25]].map(([name,x,y],i)=>{
    const el=button(room,name,i===4?clock:()=>inspect(i));
    el.style.setProperty('--x',x+'%');
    el.style.setProperty('--y',y+'%');
    return el;
  });
  function update() {
    game.querySelector("header small").textContent = "Horror in literature · " + (escaped ? "12:01 AM" : "12:00 AM");
    spots.forEach((el,i)=>el.classList.toggle('done',i===4?escaped:solved.has(i)));
    game.querySelector('output').textContent=[...word].map((c,i)=>solved.has(i)?c:'_').join(' ');
    game.querySelector('#night-task').textContent=escaped?'12:01 AM · You escaped the library.':solved.size===4?'All four letters found. Speak to the clock.': 'The doors locked at midnight. Explore the room to find four letters. ('+solved.size+'/4)';
    game.querySelector('#night-reset').hidden=!solved.size;
  }
  game.querySelector('#night-reset').onclick=()=>{
    solved.clear(); escaped=false; update(); spots[0].focus();
  };
  update();
  game.hidden=false;
})();
