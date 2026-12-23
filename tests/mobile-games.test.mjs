import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

function page(html) {
  const {window:w} = new JSDOM(html,{runScripts:'outside-only',url:'https://example.org/'});
  w.HTMLDialogElement.prototype.showModal = function(){this.open=true;};
  w.HTMLDialogElement.prototype.close = function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.HTMLCanvasElement.prototype.getContext = () => ({setTransform(){}});
  w.SimKit = {loop(){}};
  return w;
}
test('held controls remain independent and the play view preserves the canvas',()=>{
  const w=page('<main><div class="game-wrap"><div class="game-hud"></div><canvas></canvas></div></main>');
  try {
    w.eval(readFileSync('assets/js/game-tutorial-kit.js','utf8'));
    const get = q => w.document.querySelector(q);
    const canvas = get('canvas');
    const game=w.GameTutorial.canvasGame({canvas,width:480,height:300,slug:'catch',
      reset(){},render(){},update(){},touch:{buttons:['left','right'].map(action=>({action,label:action,hold:true}))}});
    get('.gt-expand').click();
    assert.equal(get('dialog[open] canvas'),canvas);
    const [a,b]=w.document.querySelectorAll('.gt-touch button');
    const send=(target,type,id)=>target.dispatchEvent(Object.assign(new w.Event('pointer'+type),{button:0,pointerId:id}));
    send(a,'down',1);
    send(b,'down',2);
    send(a,'up',2);
    assert.ok(game.held('left') && game.held('right'));
    send(a,'cancel',1);
    assert.ok(!game.held('left') && game.held('right'));
    canvas.dispatchEvent(new w.KeyboardEvent('keydown',{code:'Escape'}));
    assert.equal(get('main > .game-wrap canvas'),canvas);
    assert.equal(game.state,'paused');
    assert.ok(!game.held('right'));
  } finally { w.close(); }
});
test('company and decision shortcuts preserve the selected adventure',()=>{
  const w=page('<section><div id="ventures"></div></section>');
  try {
    w.HTMLElement.prototype.scrollIntoView=function(){};
    w.eval(readFileSync('assets/js/founders.js','utf8'));
    const get=q=>w.document.querySelector(q);
    get('[data-start]').click();
    const desk=get('.desk');
    assert.ok(desk);
    for (const name of ['orders','left']) {
      get('[data-jump="'+name+'"]').click();
      assert.equal(w.document.activeElement,get('.v-'+name));
      assert.equal(get('.desk'),desk);
    }
  } finally { w.close(); }
});
test('founders rags-to-riches starts in garage/shed/back-room and scales HQ and workers',()=>{
  for (const [idx, startHq, nextHq, finalHq] of [
    [0, 'Backyard Brick Shed', 'Mack Ave. Wagon Shop', 'River Rouge Complex'],
    [1, 'Los Altos Garage', 'Cupertino Strip-Mall Office', 'Infinite Tech Campus'],
    [2, 'Hollywood Back-Room', 'Hyperion Ave. Studio', 'Lantern Park & Empire']
  ]) {
    const w=page('<section><div id="ventures"></div></section>');
    try {
      w.HTMLElement.prototype.scrollIntoView=function(){};
      w.eval(readFileSync('assets/js/founders.js','utf8'));
      const get=q=>w.document.querySelector(q);
      const all=q=>[...w.document.querySelectorAll(q)];
      assert.ok(all('.shelf .v-scene span')[idx].textContent.includes(startHq));
      all('[data-start]')[idx].click();
      assert.ok(get('.v-scene span').textContent.includes(startHq));
      assert.ok(get('.v-scene span').textContent.includes('1/2 team'));
      get('.v-switch [data-page="4"]').click();
      assert.equal(get('[data-upgrade-hq]').disabled, true);
      get('.v-switch [data-page="0"]').click();
      for (let r=0; r<5; r++) {
        get('.v-switch [data-page="4"]').click();
        const up=get('[data-upgrade-hq]');
        if (up && !up.disabled) up.click();
        for (const role of [0, 1, 2]) {
          const hb=get('[data-hire="'+role+'"]');
          if (hb && !hb.disabled) hb.click();
        }
        if (r===1) assert.ok(get('.v-scene span').textContent.includes(nextHq));
        get('.v-switch [data-page="0"]').click();
        all('[data-choice]')[r<3?0:1].click();
        const slider=get('input[type=range]');
        let bestP=+slider.value, bestNet=-1e9;
        for (let p=+slider.min; p<=+slider.max; p++) {
          slider.value=p;
          slider.dispatchEvent(new w.Event('input',{bubbles:true}));
          const m=/([+-]?[\d.]+) credits after/.exec(get('#forecast').textContent);
          const net=m?parseFloat(m[1]):-1e9;
          if (net>bestNet) { bestNet=net; bestP=p; }
        }
        slider.value=bestP;
        slider.dispatchEvent(new w.Event('input',{bubbles:true}));
        get('[data-sell]').click();
        get('[data-next]').click();
      }
      const stats=get('.stats').textContent;
      assert.ok(stats.includes(startHq + ' → ' + finalHq), stats);
      assert.ok(get('#ventures h2').textContent.includes('empire') || get('#ventures h2').textContent.includes('built to last'));
    } finally { w.close(); }
  }
});
test('founders shelf includes Matthew’s Pizzeria playable management tycoon',()=>{
  const w=page('<section><div id="ventures"></div></section>');
  try {
    w.HTMLElement.prototype.scrollIntoView=function(){};
    w.eval(readFileSync('assets/js/founders.js','utf8'));
    const get=q=>w.document.querySelector(q);
    const all=q=>[...w.document.querySelectorAll(q)];
    assert.equal(all('.shelf article').length, 4);
    const btn=get('[data-student-game="matthew"]');
    assert.ok(btn);
    btn.click();
    const frame=get('iframe.v-embed-frame');
    assert.ok(frame);
    assert.equal(frame.getAttribute('src'), '../../../apps/matthew/index.html');
    assert.ok(get('#ventures h2').textContent.includes('Pizzeria'));
    get('[data-menu]').click();
    assert.equal(all('.shelf article').length, 4);
  } finally { w.close(); }
});
test('a trail decision updates the journal and releases the deck',()=>{
  const w=page('<div id="game"></div>');
  try {
    w.eval(readFileSync('assets/js/lessons/trail-engine.js','utf8'));
    const root=w.document.getElementById('game');
    const choices=['Take the trail','Read the map'].map(label=>({label,cost:0,mood:1,reward:0,after:'Onward'}));
    w.TrailEngine(root,{seed:5,title:'Journey',goalMiles:100,party:['Sam'],resources:{food:{start:50,label:'Meals'}},
      stories:[{title:'Crossroads',at:0,text:'Which path?',choices}]});
    root._trail.travel();
    assert.equal(root.querySelector('.tr-deck').inert,true);
    root.querySelectorAll('.tr-modal .tr-btns button')[1].click();
    assert.equal(root._trail.state().journal[0].decision,'Read the map');
    assert.equal(root.querySelector('.tr-deck').inert,false);
    root._trail.destroy();
  } finally {w.close();}
});
test('Snake turns on swipe, rejects reversals and releases the steering finger',()=>{
  const w=page(readFileSync('assets/examples/classic-snake/index.html','utf8'));
  try {
    const canvas=w.document.querySelector('canvas');
    canvas.getContext=()=>({clearRect(){},fillRect(){},arc(){},beginPath(){},fill(){}});
    canvas.setPointerCapture=()=>{};
    let tick;
    w.setInterval=fn=>{tick=fn;return 1;};
    w.eval(readFileSync('assets/examples/classic-snake/script.js','utf8')+'\nwindow.head=()=>snake[0].join(",");');
    w.document.getElementById('start').click();
    function send(type,x,y){
      canvas.dispatchEvent(Object.assign(new w.Event(type),{clientX:x,clientY:y,isPrimary:true,pointerType:'touch',pointerId:3}));
    }
    send('pointerdown',100,100);
    send('pointermove',70,100);
    tick();
    assert.equal(w.head(),'11,10');
    send('pointermove',70,70);
    tick();
    assert.equal(w.head(),'11,9');
    send('lostpointercapture',70,70);
    send('pointermove',110,70);
    tick();
    assert.equal(w.head(),'11,8');
  } finally {w.close();}
});
