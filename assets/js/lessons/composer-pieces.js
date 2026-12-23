/* A visible work display; the existing score figures remain the source of truth. */
(function () {
  'use strict';
  var definitions = {
    gershwin: [["fascinating", "Fascinating Rhythm", ["gershwin-fascinating"]], ["someone", "Someone to Watch Over Me", ["gershwin-someone"]], ["rhythm", "I Got Rhythm", ["gershwin-rhythm"]]],
    morton: [["jelly", "Original Jelly Roll Blues", ["morton-jelly"]], ["new-orleans", "New Orleans Blues", ["morton-new-orleans"]], ["king", "King Porter Stomp", ["morton-king"]], ["black-bottom", "Black Bottom Stomp", ["morton-black-bottom"]]],
    bach: [["invention1","Invention No. 1",["bach-invention-1"]],["invention-2","Invention No. 2",["bach-invention-2"]],["invention-3","Invention No. 3",["bach-invention-3"]],["invention4","Invention No. 4",["bach-invention-4"]],["invention-5","Invention No. 5",["bach-invention-5"]],["invention-6","Invention No. 6",["bach-invention-6"]],["invention-7","Invention No. 7",["bach-invention-7"]],["invention","Invention No. 8",["bach-invention-8"]],["invention-9","Invention No. 9",["bach-invention-9"]],["invention-10","Invention No. 10",["bach-invention-10"]],["invention-11","Invention No. 11",["bach-invention-11"]],["invention-12","Invention No. 12",["bach-invention-12"]],["invention13","Invention No. 13",["bach-invention-13"]],["invention-14","Invention No. 14",["bach-invention-14"]],["invention-15","Invention No. 15",["bach-invention-15"]],["prelude","Prelude in C major",["bach-prelude-c-major"]],["fugue-c-major","Fugue in C major",["bach-fugue-c-major"]],["cello","Cello Suite No. 1 · Prélude",["bach-cello-prelude"]],["jesu","Jesu, Joy of Man’s Desiring",["bach-jesu"]],["sheep","Sheep May Safely Graze",["bach-sheep-may-safely-graze"]],["st-matthew","St. Matthew Passion · Chorale",["bach-st-matthew-chorale"]],["minuet-g","Minuet in G major",["bach-minuet-g"]],["air","Air · Orchestral Suite No. 3",["bach-air"]],["brandenburg","Brandenburg Concertos",["bach-brandenburg-1-1","bach-brandenburg-1-2","bach-brandenburg-2-1","bach-brandenburg-2-2","bach-brandenburg-2-3","bach-brandenburg-5-3"]],["crab-canon","Crab Canon",["bach-crab-canon"]],["goldberg-aria","Goldberg Variations · Aria",["bach-goldberg-aria"]],["toccata-fugue-d-minor","Toccata and Fugue in D minor",["bach-toccata-fugue-d-minor"]]],
    beethoven: [['elise','Für Elise',['beethoven-fur-elise']],['joy','Ode to Joy · Symphony No. 9',['beethoven-9-finale-theme','beethoven-9-finale-chorus']],['seventh','Symphony No. 7 · Allegretto',['beethoven-symphony-7-allegretto']],['moonlight','“Moonlight” Sonata',['beethoven-moonlight-1','beethoven-moonlight-2','beethoven-moonlight-3']],['fifth','Symphony No. 5 · Allegro con brio',['beethoven-symphony-5-1']]],
    chopin: [['prelude','Prelude in A major',['chopin-prelude-7']],['eminor','Prelude in E minor',['chopin-prelude-4']],['cminor','Prelude in C minor',['chopin-prelude-20']],['bminor','Prelude in B minor',['chopin-prelude-6']],['raindrop','“Raindrop” Prelude',['chopin-prelude-15']]],
    joplin: [['entertainer','The Entertainer',['joplin-entertainer']]],
    mozart: [['nachtmusik','Eine kleine Nachtmusik',['mozart-eine-kleine-1']],['turkish','Turkish March',['mozart-turkish-march']],['sonata','Sonata facile',['mozart-sonata-facile']],['maman','Ah, vous dirai-je, Maman',['mozart-ah-vous-theme']],['minuet','Minuet in F major',['mozart-minuet-k2']],['duet','Menuetto duet',['mozart-duet-menuetto']],['andante','Sonata K. 545 · Andante',['mozart-sonata-k545-andante']],['rondo545','Sonata K. 545 · Rondo',['mozart-sonata-k545-rondo']],['march453','Funeral March',['mozart-funeral-march-k453a']]],
    tchaikovsky: [['swan','Swan Lake theme',['tchaikovsky-swan-theme']],['sugarplum','Dance of the Sugar Plum Fairy',['tchaikovsky-sugar-plum-composer-piano']],['flowers','Waltz of the Flowers',['tchaikovsky-waltz-flowers']],['song','Old French Song',['tchaikovsky-old-french-song']],['soldiers','March of the Wooden Soldiers',['tchaikovsky-wooden-soldiers']]],
    debussy: [['clair','Clair de Lune',['debussy-clair-de-lune']],['arabesque','Première Arabesque',['debussy-arabesque-1']]],
    satie: [['gymnopedie1','Gymnopédie No. 1',['satie-gymnopedie-1']],['gnossienne1','Gnossienne No. 1',['satie-gnossienne-1']]],
    vivaldi: [['spring','Spring',['vivaldi-spring-1']]]
  };
  var name = location.pathname.split('/').pop().replace('.html','');
  var works = definitions[name];
  var area = document.getElementById('fl-sec-score');
  if (!works || !area) return;
  // Larger staff spacing lets a class read the notation at the default zoom.
  // ScoreEngine still reflows systems to the available width, and its zoom
  // controls remain available for closer study. A printed lesson shows each piece's opening lines.
  area.querySelectorAll('figure[data-score]').forEach(function (figure) {
    figure.setAttribute('data-score-readable', '');
    figure.setAttribute('data-score-print', 'opening');
  });
  function element(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  var shelf = element('section','composer-display');
  shelf.id = 'composer-piece-shelf';
  shelf.dataset.routeLabel = 'Discover the music';
  shelf.setAttribute('aria-labelledby','composerDisplayTitle');
  var title = element('h2',null,'Discover the music'); title.id = 'composerDisplayTitle';
  shelf.appendChild(title);
  shelf.appendChild(element('p',null,'Choose a piece to listen, read its score, and explore what makes it distinctive.'));
  var grid = element('div','composer-pedestals'); shelf.appendChild(grid);
  // The shelf opens the hands-on part of the lesson, after the biography and the musical idea.
  area.before(shelf);
  var choose = element('a',null,'Choose a piece from the display');choose.href='#composer-piece-shelf';area.querySelector('h2').after(choose);
  var panels = element('div','composer-reading'); area.appendChild(panels);
  var controls = [];
  var active = null, activation = 0;
  var headerScorePrint = null;
  function printWork(work) {
    var figure = work && work.figure;
    if (!figure || !figure.scoreData) return;
    if (figure.dataset.score === 'mozart-turkish-march' && window.MozartRondoPrintScore) window.MozartRondoPrintScore();
    else if (window.ScoreEngine) window.ScoreEngine.printScore(figure.scoreData, figure.scoreFingeringPrint ? figure.scoreFingeringPrint() : {});
  }
  function updateHeaderScorePrint() {
    if (!headerScorePrint) return;
    var ready = !!(active && active.figure.scoreData);
    headerScorePrint.hidden = !ready;
    if (ready) headerScorePrint.querySelector('small').textContent = active.heading.textContent;
  }
  // Browser Print and the header's score action follow the piece currently open.
  // The header's explicit Print lesson action sets data-print-lesson to opt out.
  window.addEventListener('beforeprint', function () {
    if (!active || !active.figure.scoreData || document.body.hasAttribute('data-print-lesson') ||
      document.body.classList.contains('se-print-score-active') || document.body.classList.contains('mz-print-rondo')) return;
    if (window.ScoreEngine) window.ScoreEngine.preparePrintScore(active.figure.scoreData, active.figure.scoreFingeringPrint ? active.figure.scoreFingeringPrint() : {});
  });
  document.addEventListener('DOMContentLoaded', function () {
    var menu = document.querySelector('.lesson-print-menu');
    if (!menu) return;
    headerScorePrint = element('button',null,'');
    headerScorePrint.type = 'button';
    headerScorePrint.innerHTML = '<strong>Print open score</strong><small></small>';
    headerScorePrint.addEventListener('click', function () { printWork(active); });
    menu.insertBefore(headerScorePrint,menu.firstChild);
    updateHeaderScorePrint();
  });
  function stop(panel) {
    panel.querySelectorAll('figure[data-score]').forEach(function (figure) {
      var player = figure.scorePlayer;
      if (!player) return;
      if (player.loading) player.halt();
      else player.pause();
    });
    panel.querySelectorAll('audio').forEach(function (audio) { audio.pause(); });
  }
  function show(work, focus, listen) {
    var request = ++activation;
    if (active && active !== work) stop(active.panel);
    controls.forEach(function (item) {
      item.panel.hidden = item !== work;
      item.button.setAttribute('aria-expanded',String(item === work));
    });
    active = work;
    updateHeaderScorePrint();
    var parent = area.parentElement;
    while (parent) { if (parent.tagName === 'DETAILS') parent.open = true; parent = parent.parentElement; }
    if (listen && window.AudioKit) window.AudioKit.context({ latencyHint: 'playback' });
    var first;
    work.panel.querySelectorAll('figure[data-score]').forEach(function (figure) {
      var pending = window.ScoreEngine.openScore(figure, work.heading.textContent);
      if (!first) first = pending;
    });
    window.dispatchEvent(new Event('resize'));
    if (focus) {
      work.panel.scrollIntoView({block:'start',behavior:'instant'});
      work.heading.focus({preventScroll:true});
      history.pushState(null,'','#'+work.panel.id);
    }
    if (listen && first) first.then(function (player) {
      if (request === activation && player) player.requestPlay();
    });
  }
  works.forEach(function (definition) {
    var id = definition[0], workTitle = definition[1], scoreIds = definition[2];
    var groups = scoreIds.map(function (scoreId) {
      var figure = document.querySelector('figure[data-score="'+scoreId+'"]');
      return figure && figure.closest('.composer-piece-group');
    }).filter(function (group,index,list) { return group && list.indexOf(group) === index; });
    if (!groups.length) return;
    var firstFigure = groups[0].querySelector('figure[data-score]');
    var panel = element('section','composer-work-panel'); panel.id = 'piece-'+id;
    var heading = element('h3',null,workTitle); heading.tabIndex = -1; panel.appendChild(heading);
    panel.setAttribute('aria-labelledby','piece-title-'+id); heading.id = 'piece-title-'+id;
    if ((name === 'beethoven' && ['elise', 'joy'].includes(id)) || (name === 'mozart' && id === 'maman')) {
      var violinLink = element('a', null, 'Follow this phrase on violin');
      violinLink.href = '../instruments/violin-fingerboard.html?riff=' + id;
      panel.appendChild(violinLink);
    }
    var back = element('button','composer-back','← Back to the pieces'); back.type = 'button'; panel.appendChild(back);
    groups.forEach(function (group) {
      var passage = element('section','composer-passage');
      var summary = group.querySelector(':scope > summary');
      passage.appendChild(element('h4',null,summary.textContent));
      summary.remove();
      while (group.firstChild) passage.appendChild(group.firstChild);
      // Keep nearby teaching notes with the passage they explain.
      var notes = group.nextElementSibling;
      if (notes && notes.classList.contains('fl-look-for')) passage.appendChild(notes);
      group.replaceWith(passage); panel.appendChild(passage);
    });
    panels.appendChild(panel); panel.hidden = true;
    var card = element('article','composer-piece-card');
    var button = element('button','composer-cover'); button.type = 'button';
    button.setAttribute('aria-label','Read and play '+workTitle);
    button.setAttribute('aria-controls',panel.id); button.setAttribute('aria-expanded','false');
    var composerName = (document.title && document.title.split('·')[0].trim()) || document.querySelector('h1').textContent;
    var composer = element('span','composer-cover-author',composerName);
    var coverTitle = element('span','composer-cover-title',workTitle.replace(/ · /g,'\u00a0· ').replace(/No\. /g,'No.\u00a0'));
    if (workTitle.length > 26) coverTitle.classList.add('is-very-long'); else if (workTitle.length > 16) coverTitle.classList.add('is-long');
    button.append(composer,coverTitle);
    card.appendChild(button);
    card.appendChild(element('div','composer-pedestal')); 
    var hooks = {
      eminor: 'The whole prelude: chords that sink a half step at a time under a two-note melody.',
      cminor: 'All thirteen bars of chords: loud, then soft over a falling bass, then an echo.',
      invention: 'All 34 bars: hear the left hand copy the right hand one bar later, then trade roles.',
      prelude: name === 'chopin' ? 'Follow a complete 16-bar prelude and explore its singing melody.' : 'All 35 bars, one chord per bar: the guide names every chord as it plays.',
      cello: 'The whole Prélude on one cello, from the open-G pedal to the chromatic climb.',
      elise: 'The complete bagatelle: the famous refrain and both contrasting episodes.',
      seventh: 'The complete movement for full orchestra: one rhythm, passed from section to section.',
      moonlight: 'The whole sonata, all three movements: the famous slow opening, a light Allegretto, and a stormy Presto.',
      fifth: 'The complete first movement for full orchestra, built from four notes: short, short, short, long.',
      joy: 'The finale as Beethoven scored it: the orchestra plays the theme four times, then the voices take it over.',
      entertainer: 'The whole rag: introduction, four strains and every repeat.',
      nachtmusik: 'The complete first movement for strings, a model sonata form.',
      turkish: 'The complete Rondo alla turca, every section and repeat, to the drumming coda.',
      sonata: 'The complete first movement with both hands: exposition, development, recapitulation.',
      maman: 'The complete 24-bar theme Mozart varied twelve times.',
      song: 'The complete piece with both hands, from the pickup to the final G-minor chord.',
      clair: 'The iconic 14-bar opening Nocturne: descending thirds and floating 9/8 moonlight.',
      arabesque: 'The complete 16-bar opening section: cascading triplets, Art Nouveau curves, and two-against-three polyrhythm.',
      spring: 'The complete first movement in full score: ritornello, birds, streams and storm.',
      brandenburg: 'Six complete movements in full score: hunting horns, a high trumpet, and a harpsichord that steps out as a soloist.'
    };
    var hook = element('p','composer-piece-hook',hooks[id] || firstFigure.querySelector('figcaption').textContent.trim()); card.appendChild(hook);
    var actions = element('div','composer-piece-actions');
    var read = element('button',null,'Read & play');read.type='button';read.setAttribute('aria-label','Read and play '+workTitle);
    var listen = element('button',null,'Listen');listen.type='button';listen.setAttribute('aria-label','Listen to '+workTitle);
    var print = element('button',null,'Print score');print.type='button';
    print.setAttribute('aria-label','Print a paginated score of '+workTitle);
    firstFigure.addEventListener('score:data', updateHeaderScorePrint);
    print.addEventListener('click',async function () {
      print.disabled = true; print.textContent = 'Loading score…';
      try {
        firstFigure.scoreData = await window.ScoreEngine.loadScore(firstFigure.dataset.score);
        printWork(work);
        print.textContent = 'Print score';
        updateHeaderScorePrint();
      } catch (error) {
        print.textContent = 'Retry print';
      } finally { print.disabled = false; }
    });
    actions.append(read,listen,print);card.appendChild(actions);grid.appendChild(card);
    var work = {panel:panel,button:button,heading:heading,figure:firstFigure}; controls.push(work);
    button.addEventListener('click',function () {show(work,true,false);});
    read.addEventListener('click',function () {show(work,true,false);});
    listen.addEventListener('click',function () {show(work,true,true);});
    back.addEventListener('click',function () {
      activation++; stop(panel);panel.hidden=true;button.setAttribute('aria-expanded','false');active=null;updateHeaderScorePrint();
      shelf.scrollIntoView({block:'start',behavior:'instant'});button.focus({preventScroll:true});
      history.pushState(null,'','#composer-piece-shelf');
    });
  });
  var picker=document.getElementById('musicSection');
  picker.addEventListener('change',function(){if(picker.value==='fl-sec-score' && !active)show(controls[0],false,false);},true);
  var option=element('option',null,'Discover the music');option.value=shelf.id;picker.insertBefore(option,picker.children[1]);
  function hash() {
    var target=document.getElementById(location.hash.slice(1));
    if(target === area && !active)show(controls[0],false,false);
    var panel=target && target.closest('.composer-work-panel');
    if(panel) {var work=controls.find(function (item) {return item.panel===panel;});if(work) show(work,false,false);}
  }
  window.addEventListener('hashchange',hash);window.addEventListener('popstate',hash);
  // Internal links may use pushState rather than a hashchange.
  document.addEventListener('click',function(event){if(event.target.closest('a[href="#fl-sec-score"]') && !active)show(controls[0],false,false);var link=event.target.closest('a[href^="#piece-"]');if(!link)return;var work=controls.find(function(item){return '#'+item.panel.id===link.getAttribute('href');});if(work)show(work,false,false);},true);
  hash();
})();
