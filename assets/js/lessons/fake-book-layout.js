/* Page presentation controls; musical settings remain in fake-book.js. */
(function () {
  'use strict';
  var button = document.querySelector('[data-fb-stand]');
  var root = document.getElementById('fakebook');
  var scroller = document.querySelector('.ll-sim');
  if (!button || !root) return;
  document.addEventListener('DOMContentLoaded', function () {
    var family = document.querySelector('.music-family .mf-fold');
    if (family) family.open = false;
    function revealTopic() {
      if (/^#(read|grow|practice|free|teachers)$/.test(location.hash)) {
        document.querySelector('.fb-learning').open = true;
        document.querySelector(location.hash).scrollIntoView();
      }
    }
    window.addEventListener('hashchange', revealTopic);
    revealTopic();
  });
  var workspace = root.closest('[data-creation-app]');
  var previousScroll = 0;
  function setStand(on) {
    var wasOn = document.body.classList.contains('fb-standing');
    if (on && !wasOn) previousScroll = scroller.scrollTop;
    if (on && dock && !dock.hidden) closeTools();
    document.body.classList.toggle('fb-standing', on);
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'Exit stand' : 'Stand';
    if (on) {
      scroller.scrollTop = 0;
      button.focus({ preventScroll: true });
      if (!document.fullscreenElement && !workspace.classList.contains('creation-app-expanded') && scroller.requestFullscreen) {
        // Keep the viewport-filling stand layout on browsers without fullscreen support.
        scroller.requestFullscreen().catch(function () {});
      }
    } else {
      if (document.fullscreenElement === scroller && document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
      scroller.scrollTop = previousScroll;
    }
    placeDock();
  }
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement && document.body.classList.contains('fb-standing')) {
      setStand(false);
      button.focus({ preventScroll: true });
    }
  });
  button.addEventListener('click', function () {
    setStand(button.getAttribute('aria-pressed') !== 'true');
  });

  /* ---- settings dock: a tab rail that stays on screen and a drawer that
     slides out beside the music, so nothing moves when the sheet follows. */
  var dock = root.querySelector('[data-fb-dock]');
  var drawer = dock && dock.querySelector('[data-fb-drawer]');
  var tabs = dock ? Array.prototype.slice.call(dock.querySelectorAll('[data-fb-dock-tab]')) : [];

  var STORE = 'fakebook:dock:v1';
  var openTab = null;
  var lastTab = 'part';
  // Tabs that were merged when Settings was regrouped by what a musician wants to do.
  var MOVED = { melody: 'arrange', harmony: 'arrange', chords: 'explore', notes: 'explore' };
  try {
    var saved = JSON.parse(localStorage.getItem(STORE) || '{}');
    var savedTab = MOVED[saved.tab] || saved.tab;
    if (tabs.some(function (tab) { return tab.dataset.fbDockTab === savedTab; })) lastTab = savedTab;
  } catch (e) { /* storage unavailable */ }
  var toolsButton = root.querySelector('[data-fb-tools]');
  var chordButton = root.querySelector('[data-fb-edit-open]');
  var openedBy = toolsButton;
  const frontMore=root.querySelector('[data-front-more]');
  function showMore(open){
    root.querySelector('#fbMore').hidden=!open;
    root.classList.toggle('fb-front-expanded',open);
    frontMore.setAttribute('aria-expanded',String(open));
    frontMore.textContent=open?'Less ▴':'More ▾';
  }
  frontMore.addEventListener('click',()=>showMore(!root.classList.contains('fb-front-expanded')));

  const preview=root.querySelector('.fb-sheet-card');
  let returnScroll=0;
  function closeTools() {
    setTab(null);
    dock.hidden = true;
    openedBy.focus({preventScroll:true});
  }
  function openTools(tab, opener) {
    openedBy = opener;
    dock.hidden = false;
    setTab(tab, opener === chordButton ? 'edit-chords' : '');
    if (opener === chordButton) root.querySelector('[data-fb-edit-symbols]').focus();
    else tabs.find(t=>t.dataset.fbDockTab===tab).focus({preventScroll:true});
  }
  function toggleTools(tab, opener) {
    if (!dock.hidden && openedBy === opener && openTab === tab) closeTools();
    else openTools(tab, opener);
  }
  root.querySelectorAll('[data-desk]').forEach(function (button) {
    button.addEventListener('click', function () {
      var mode = button.dataset.desk;
      var restore = root.querySelector('[data-rep-exit]');
      if (mode !== 'learn' && !restore.hidden) restore.click();
      root.dataset.workspace = mode;
      root.querySelectorAll('[data-desk]').forEach(function (item) {
        item.setAttribute('aria-pressed', String(item === button));
      });
      root.querySelector('.fb-library-wrap').open = false;
      root.querySelector('[data-rep]').open = mode === 'learn';
      root.querySelector('.fb-practice-controls').open = false;
      root.querySelector('[data-phrase]').open = mode === 'practice';
      root.querySelector('.fb-bar-actions').hidden = true;
      if (mode === 'arrange') openTools('arrange', button);
      else if (!dock.hidden) { closeTools(); button.focus({ preventScroll: true }); }
    });
  });
  toolsButton.addEventListener('click', function () {
    if (!dock.hidden) closeTools();
    else openTools(lastTab, toolsButton);
  });
  root.addEventListener('fakebook:tools', function (ev) {
    var tab = ev.detail && ev.detail.tab;
    if (ev.detail && ev.detail.opener === chordButton) {
      toggleTools(tab, chordButton);
    } else if (tabs.some(function (t) { return t.dataset.fbDockTab === tab; })) {
      openTools(tab, document.activeElement);
    }
  });
  root.querySelector('[data-fb-tools-close]').addEventListener('click', closeTools);
  // Keep separate proportions for a stacked phone and a side-by-side desktop.
  const divider=root.querySelector('[data-fb-divider]');
  const sizeButton=dock.querySelector('[data-fb-tools-size]');
  const drawerBody=drawer.querySelector('.fb-drawer-body');
  const viewBar=drawer.querySelector('[data-guide-bar]');
  const sectionBar=drawer.querySelector('[data-fb-sections]');
  const positions=new Map();
  const splitKey='fakebook:split:v1';
  const shares={stack:35,side:54};
  let layout='side',drag=null,frame=0;
  try {
    const saved=JSON.parse(localStorage.getItem(splitKey));
    for(const axis of Object.keys(shares))if(Number.isFinite(saved?.[axis]))shares[axis]=saved[axis];
  } catch(e) { /* Storage may be disabled. */ }
  const pager=dock.querySelector('[data-settings-pages]');
  const previous=pager.querySelector('[data-page-back]');
  const next=pager.querySelector('[data-page-next]');
  let pageFrame=0;
  /* Short menus become a row of buttons, so every choice shows at once. The <select> stays as the
     real control: fake-book.js reads and writes it, and each button just picks one of its options. */
  const segments=[...dock.querySelectorAll('select[data-seg]')].map(select=>{
    const bar=document.createElement('span');
    bar.className='fb-choices';
    bar.setAttribute('role','group');
    const caption=select.closest('label').querySelector('span');
    bar.setAttribute('aria-label',select.getAttribute('aria-label') || caption.textContent.trim());
    select.after(bar);
    select.hidden=true;
    bar.addEventListener('click',event=>{
      const choice=event.target.closest('button');
      event.preventDefault();
      if(!choice || choice.disabled)return;
      select.value=choice.value;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    });
    return {select,bar,built:''};
  });
  function syncSegments(){
    for(const item of segments){
      const options=[...item.select.options];
      const built=options.map(option=>option.value+option.text).join('|');
      if(built!==item.built){
        item.built=built;
        item.bar.replaceChildren(...options.map(option=>{
          const choice=document.createElement('button');
          choice.type='button';choice.value=option.value;
          choice.textContent=option.dataset.short || option.text;
          choice.title=option.text;
          if(option.dataset.short)choice.setAttribute('aria-label',option.text);
          return choice;
        }));
      }
      item.select.closest('label').classList.toggle('is-off',item.select.disabled);
      [...item.bar.children].forEach((choice,i)=>{
        choice.disabled=options[i].disabled || item.select.disabled;
        choice.hidden=options[i].disabled && !options[i].selected;
        choice.setAttribute('aria-pressed',String(options[i].selected));
      });
    }
  }
  const later=()=>{if(openTab)setTimeout(syncSegments,0);};
  root.addEventListener('change',later);
  root.addEventListener('click',later);
  // Pages suit a tall panel. A short one (a phone, enlarged text, a zoomed-in browser) would need dozens of tiny pages, so it scrolls.
  let scrolls=false;
  const tooShort=height=>layout==='stack' || height<34*parseFloat(getComputedStyle(document.documentElement).fontSize);
  function pageTo(number){
    if(!openTab)return;
    if(scrolls){ drawerBody.scrollLeft=0; pager.hidden=true; return; }
    const width=drawerBody.getBoundingClientRect().width;      // not clientWidth: rounding drifts a little on every page
    if(!width)return;
    const count=Math.max(1,Math.round((drawerBody.scrollWidth+16)/(width+16)));
    const current=Math.max(0,Math.min(number,count-1));
    positions.set(openTab,current);
    drawerBody.scrollLeft=current*(width+16);
    previous.disabled=current===0;
    next.disabled=current===count-1;
    pager.querySelector('output').textContent=(current+1)+' / '+count;
    pager.hidden=count===1;
  }
  function measurePages(){
    if(pageFrame || !openTab)return;
    pageFrame=requestAnimationFrame(()=>{
      pageFrame=0;
      if(tooShort(viewHeight())!==scrolls)placeDock();         // the text size changed while the panel was open
      pageTo(positions.get(openTab)||0);
    });
  }
  function turn(delta){pageTo((positions.get(openTab)||0)+delta);}
  previous.onclick=()=>turn(-1);
  next.onclick=()=>turn(1);
  // Turn to the page a control is on: when it takes focus, and when settings search lands on it.
  function pageOf(event){
    const shown=event.target.closest('.fb-chip') || event.target;      // a chip's own radio button is invisible
    const rect=shown.getBoundingClientRect(), bounds=drawerBody.getBoundingClientRect();
    if(!bounds.width)return;
    pageTo(Math.floor((drawerBody.scrollLeft+rect.left-bounds.left+2)/(bounds.width+16)));
  }
  drawerBody.addEventListener('focusin',pageOf);
  drawerBody.addEventListener('fakebook:show',pageOf);
  drawerBody.addEventListener('toggle',measurePages,true);
  drawerBody.addEventListener('change',measurePages);
  new ResizeObserver(measurePages).observe(drawerBody);
  new MutationObserver(measurePages).observe(drawerBody,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','data-view-hidden']});
  const limits=()=>layout==='stack'?[24,55]:[40,Math.max(51,Math.min(70,Math.floor(100-33500/innerWidth)))];
  const normal=()=>layout==='stack'?35:54;
  function split(value,save=false){
    const [min,max]=limits();
    const percent=Math.min(max,Math.max(min,Math.round(value)));
    if(save || drag)shares[layout]=percent;
    root.style.setProperty('--fb-score-fr',percent+'fr');
    root.style.setProperty('--fb-settings-fr',(100-percent)+'fr');
    const wide=percent>Math.min(normal(),max);
    root.classList.toggle('fb-wide-preview',wide);
    sizeButton.setAttribute('aria-pressed',String(wide));
    sizeButton.textContent=wide?'Balanced':'More music';
    divider.setAttribute('aria-orientation',layout==='stack'?'horizontal':'vertical');
    divider.setAttribute('aria-valuemin',min);
    divider.setAttribute('aria-valuemax',max);
    divider.setAttribute('aria-valuenow',percent);
    divider.setAttribute('aria-valuetext',percent+'% music');
    if(save)try{localStorage.setItem(splitKey,JSON.stringify(shares));}catch(e){}
  }
  const viewHeight=()=>window.visualViewport?.scale===1 ? window.visualViewport.height : innerHeight;
  function placeDock(){
    if(!openTab)return;
    const viewport=window.visualViewport;
    const size=viewHeight();
    const top=viewport && viewport.scale===1 ? viewport.offsetTop : 0;
    root.style.setProperty('--fb-view-height',Math.round(size)+'px');
    root.style.setProperty('--fb-view-top',Math.round(top)+'px');
    layout=innerWidth<700 || (innerWidth<900 && innerHeight>innerWidth)?'stack':'side';
    root.classList.toggle('fb-stacked',layout==='stack');
    scrolls=tooShort(size);
    root.classList.toggle('fb-scrolls',scrolls);
    // The levels and the parts of a tab stay put beside the pages; in a panel that scrolls they scroll with the settings.
    if(viewBar.parentElement!==(scrolls?drawerBody:drawer)){
      if(scrolls){drawerBody.append(viewBar);drawerBody.prepend(sectionBar);}
      else{drawer.append(viewBar);drawerBody.before(sectionBar);}
    }
    root.classList.toggle('fb-short',size<540);
    root.classList.toggle('fb-keyboard',size<innerHeight-100);
    split(shares[layout]);
    measurePages();
    const active=tabs.find(tab=>tab.dataset.fbDockTab===openTab);
    if(active && active.offsetWidth){
      const rail=active.parentElement;
      rail.scrollLeft+=active.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-active.clientWidth)/2;
    }

  }
  function schedulePlaceDock(){
    if(!frame && openTab)frame=requestAnimationFrame(()=>{frame=0;placeDock();});
  }
  window.addEventListener('resize',schedulePlaceDock);
  window.visualViewport?.addEventListener('resize',schedulePlaceDock);
  window.visualViewport?.addEventListener('scroll',schedulePlaceDock);
  sizeButton.addEventListener('click',()=>split(root.classList.contains('fb-wide-preview')?normal():limits()[1],true));
  divider.addEventListener('dblclick',()=>split(normal(),true));
  divider.addEventListener('keydown',event=>{
    const [min,max]=limits();
    const delta=layout==='stack'?{ArrowUp:-5,ArrowDown:5}:{ArrowLeft:5,ArrowRight:-5};
    const value={Home:min,End:max,Enter:normal()}[event.key] ?? Number(divider.getAttribute('aria-valuenow'))+delta[event.key];
    if(!Number.isFinite(value))return;
    event.preventDefault();event.stopPropagation();split(value,true);
  });
  divider.addEventListener('pointerdown',event=>{
    if(event.button!==0 || drag)return;
    const stacked=layout==='stack';
    const axis=stacked?'clientY':'clientX',dimension=stacked?'offsetHeight':'offsetWidth';
    drag={id:event.pointerId,axis,origin:event[axis],start:Number(divider.getAttribute('aria-valuenow')),
      step:(stacked?100:-100)/Math.max(1,preview[dimension]+dock[dimension])};
    divider.setPointerCapture(event.pointerId);
    root.classList.add('fb-resizing');
  });
  divider.addEventListener('pointermove',event=>{
    if(drag?.id===event.pointerId)split(drag.start+(event[drag.axis]-drag.origin)*drag.step);
  });
  divider.addEventListener('lostpointercapture',()=>{
    drag=null;root.classList.remove('fb-resizing');split(shares[layout],true);
  });
  document.querySelector('[data-fb-guide]').addEventListener('click', function () {
    if (window.LessonLayout) window.LessonLayout.openPanel(true);
    else document.querySelector('.ll-open-btn').click();
  });
  root.querySelector('.fb-library').addEventListener('click', function (event) {
    if (event.target.closest('[data-tune]')) root.querySelector('.fb-library-wrap').open = false;
  });


  function remember() {
    try { localStorage.setItem(STORE, JSON.stringify({ tab: lastTab })); } catch (e) { /* storage blocked */ }
  }
  // show: the one setting this was opened for, so it is on view whatever the level.
  function setTab(id, show) {
    const entering=!openTab && !!id, leaving=!!openTab && !id;
    const host=workspace?.matches(':fullscreen, .creation-app-expanded')?workspace:scroller;
    if(entering){
      returnScroll=host?.scrollTop || 0;
      root.querySelector('.fb-library-wrap').open=false;
    }
    openTab = id || null;
    if (openTab) lastTab = openTab;
    document.body.classList.toggle('fb-dock-open', !!openTab);
    document.documentElement.classList.toggle('fb-settings-active',!!openTab);
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-fb-dock-tab') === openTab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on || (!openTab && t === tabs[0]) ? 0 : -1;
    });
    dock.querySelectorAll('[data-fb-pane]').forEach(function (p) {
      p.hidden = p.getAttribute('data-fb-pane') !== openTab;
    });
    drawer.hidden = !openTab;
    if(entering || leaving){
      preview.scrollTop=0;
      root.dispatchEvent(new CustomEvent('fakebook:preview',{detail:{open:entering}}));
      if(leaving && host)host.scrollTop=returnScroll;
    }
    if(openTab){
      drawerBody.scrollTop=0;
      syncSegments();
      root.dispatchEvent(new CustomEvent('fakebook:tab',{detail:{tab:openTab,show:show}}));
      measurePages();
    }
    toolsButton.setAttribute('aria-expanded', String(!!openTab));
    chordButton.setAttribute('aria-expanded', String(openTab === 'arrange' && openedBy === chordButton));
    remember();
    placeDock();
  }
  if (dock && drawer) {
    dock.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-fb-dock-tab]');
      if (t) {
        var id = t.getAttribute('data-fb-dock-tab');
        setTab(id);
        return;
      }
      if (ev.target.closest('[data-fb-drawer-close]')) {
        var was = openTab;
        setTab(null);
        var back = dock.querySelector('[data-fb-dock-tab="' + was + '"]');
        if (back) back.focus();
      }
    });
    dock.querySelector('[role="tablist"]').addEventListener('keydown', function (ev) {
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[ev.key];
      if (next === undefined) return;
      ev.preventDefault();
      var target = tabs[(next + tabs.length) % tabs.length];
      setTab(target.dataset.fbDockTab);
      target.focus();
    });
    setTab(null);

  }

  document.addEventListener('keydown', function (event) {
    if (event.defaultPrevented || event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (!dock.hidden) {
      event.preventDefault();
      closeTools();
      return;
    }
    if (button.getAttribute('aria-pressed') === 'true') {
      setStand(false);
      button.focus();
    }
  });
})();
