(()=>{
  const key='classroomos-godot-pathway';
  const getProgress=()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return[]}};
  const saveProgress=value=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
  const refresh=()=>{
    const done=getProgress();
    document.querySelectorAll('[data-lesson-card]').forEach(card=>card.classList.toggle('is-complete',done.includes(card.dataset.lessonCard)));
    document.querySelectorAll('[data-complete-lesson]').forEach(button=>{const complete=done.includes(button.dataset.completeLesson);button.classList.toggle('is-done',complete);button.textContent=complete?'Completed ✓':'Mark lesson complete'});
    const bar=document.querySelector('[data-course-progress]');if(bar){bar.style.width=`${done.length/8*100}%`;bar.parentElement?.setAttribute('aria-valuenow',String(done.length))}
    const label=document.querySelector('[data-progress-label]');if(label)label.textContent=`${done.length} of 8 lessons complete`;
  };
  document.querySelectorAll('[data-complete-lesson]').forEach(button=>button.addEventListener('click',()=>{
    const done=getProgress();const id=button.dataset.completeLesson;
    if(!done.includes(id)){
      const section=button.closest('.gd-section');const checks=[...(section?.querySelectorAll('.gd-checklist input')||[])];
      if(checks.length&&checks.some(input=>!input.checked)){
        const status=section.querySelector('[data-check-status]');
        if(status){status.textContent='Verify every definition-of-done item before completing the lesson.';status.style.color='#a3483f'}
        checks.find(input=>!input.checked)?.focus();return;
      }
    }
    const next=done.includes(id)?done.filter(item=>item!==id):[...done,id];saveProgress(next);refresh()
  }));
  document.querySelectorAll('.gd-copy').forEach(button=>button.addEventListener('click',async()=>{const block=button.closest('.gd-code')?.querySelector('code');if(!block)return;try{await navigator.clipboard.writeText(block.textContent);button.textContent='Copied'}catch{button.textContent='Select code'}setTimeout(()=>button.textContent='Copy',1600)}));
  document.querySelectorAll('.gd-checklist input').forEach(input=>input.addEventListener('change',()=>{const wrap=input.closest('.gd-checklist');const count=wrap.querySelectorAll('input:checked').length;const status=wrap.parentElement.querySelector('[data-check-status]');if(status)status.textContent=`${count}/${wrap.querySelectorAll('input').length} checked`}));
  document.querySelectorAll('[data-question]').forEach(question=>{
    const result=question.querySelector('.gd-practice-result');
    question.querySelectorAll('button[data-answer]').forEach(button=>button.addEventListener('click',()=>{
      question.querySelectorAll('button[data-answer]').forEach(item=>item.classList.remove('is-correct','is-wrong'));
      const correct=button.dataset.answer==='correct';button.classList.add(correct?'is-correct':'is-wrong');
      if(result){result.textContent=correct?question.dataset.correct:question.dataset.retry;result.style.color=correct?'#267044':'#9e3d38'}
    }));
  });

  const labEvents={
    berry:{
      event:'the player touches any “berry”',
      receivers:[
        ['VARIABLE','Berries + 1','The one place the count lives.'],
        ['QUEST RULE','checks Berries','Runs when Berries becomes at least 2.'],
        ['SCREEN','Berries: 1','Shows the variable. It never keeps its own copy.']
      ],
      explain:'One pickup can matter to several rules. The berry itself knows nothing about quests or the screen.'
    },
    npc:{
      event:'the player talks with the mechanic',
      receivers:[
        ['CONVERSATION','picks a line','Uses the first line whose tests pass.'],
        ['VARIABLE','Quest 0 → 1','An answer can carry steps, such as “set Quest to 1”.'],
        ['LATER RULES','read Quest','The gate rule tests this number later.']
      ],
      explain:'The conversation shows the words. The Quest variable remembers the progress, so every rule and every other conversation can test it.'
    },
    camp:{
      event:'the player uses the campfire',
      receivers:[
        ['VARIABLE','Hunger → 100','“Set” puts it at an exact number.'],
        ['HEARTS','hearts given back','“Heal” never goes past the most the player can have.'],
        ['CHECKPOINT','place saved','The player comes back here after running out of hearts.']
      ],
      explain:'One use of the campfire runs three steps, in order. The saved place lasts until the level starts again.'
    },
    gate:{
      event:'the player enters the launch gate area',
      receivers:[
        ['TEST','Quest is at least 2','Decides between “do” and “otherwise”.'],
        ['SEQUENCE','say, slide, wait','Steps run one after another.'],
        ['GOAL','finished','The exit goal leads to the next level.']
      ],
      explain:'The area notices the player. The test checks the quest. The steps open the gate, and the goal records that the level is finished.'
    }
  };
  const lab=document.querySelector('[data-event-lab]');
  if(lab){
    const renderLab=id=>{
      const data=labEvents[id];if(!data)return;
      lab.querySelector('[data-lab-event]').textContent=data.event;
      lab.querySelector('[data-lab-receivers]').innerHTML=data.receivers.map(([type,title,note])=>`<div class="gd-receiver"><small>${type}</small><b>${title}</b><span>${note}</span></div>`).join('');
      lab.querySelector('[data-lab-explain]').textContent=data.explain;
      lab.querySelectorAll('[data-event]').forEach(button=>button.classList.toggle('is-active',button.dataset.event===id));
    };
    lab.querySelectorAll('[data-event]').forEach(button=>button.addEventListener('click',()=>renderLab(button.dataset.event)));
    renderLab('berry');
  }

  const survival=document.querySelector('[data-survival-demo]');
  if(survival){
    let hunger=72;
    const meter=survival.querySelector('[data-hunger]');
    const label=survival.querySelector('[data-hunger-label]');
    const note=survival.querySelector('[data-survival-note]');
    const render=()=>{meter.value=hunger;label.textContent=String(hunger);meter.setAttribute('aria-label',`Hunger ${hunger} out of 100`)};
    survival.querySelectorAll('[data-survive]').forEach(button=>button.addEventListener('click',()=>{
      if(button.dataset.survive==='wait'){hunger=Math.max(0,hunger-8);note.textContent='“Every 5 seconds, take 4 from Hunger” ran twice: 8 drained.'}
      if(button.dataset.survive==='eat'){const before=hunger;hunger=Math.min(100,hunger+25);note.textContent=`The berry restored ${hunger-before}. A second rule sets Hunger back to 100 whenever it goes above 100.`}
      if(button.dataset.survive==='reset'){hunger=72;note.textContent='Reset to the test value. Predict the result before pressing a button.'}
      render();
    }));
    render();
  }

  const projectPlans={
    adventure:{title:'Story adventure',reason:'The player needs a reason to explore, and you need a way to reveal the story one beat at a time.',systems:['One conversation and one Quest variable','One short scene of say, slide and wait steps','A checkpoint after each story beat'],cut:'Skip crafting and survival until the whole story can be finished.'},
    survival:{title:'Survival explorer',reason:'The choices come from spending what you carry and deciding when to rest.',systems:['One readable Hunger variable','A small bag with two kinds of item','A campfire checkpoint and one recipe'],cut:'Start with one need. Do not add thirst, warmth and sleep as well.'},
    rpg:{title:'Quest RPG',reason:'Progress depends on events in the world changing what a character asks for.',systems:['A bag with one key item','A Quest variable and a conversation that tests it','Checkpoints and two linked levels'],cut:'Build one complete quest with one reward before you add shops or more characters.'},
    puzzle:{title:'Puzzle mystery',reason:'The player needs clues, things to try and a clear reveal. A large economy would get in the way.',systems:['Signs and clue items in the bag','A variable that counts what has been solved','A short reveal: slide, light, sound'],cut:'Skip survival and crafting unless they make a puzzle choice.'}
  };
  const planner=document.querySelector('[data-project-planner]');
  if(planner){
    const renderPlan=id=>{
      const plan=projectPlans[id];if(!plan)return;
      planner.querySelector('[data-plan-title]').textContent=plan.title;
      planner.querySelector('[data-plan-reason]').textContent=plan.reason;
      planner.querySelector('[data-plan-list]').innerHTML=plan.systems.map(system=>`<li>${system}</li>`).join('');
      planner.querySelector('[data-plan-cut]').textContent=plan.cut;
      planner.querySelectorAll('[data-genre]').forEach(button=>button.classList.toggle('is-active',button.dataset.genre===id));
    };
    planner.querySelectorAll('[data-genre]').forEach(button=>button.addEventListener('click',()=>renderPlan(button.dataset.genre)));
    renderPlan('adventure');
  }
  refresh();
})();
