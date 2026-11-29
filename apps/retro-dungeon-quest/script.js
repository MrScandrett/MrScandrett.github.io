const canvas=document.getElementById("gameCanvas");let ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;
const W=768,H=528,T=48,C=16,R=11,FLOOR=0,WALL=1,POT=2,STAIRS=3,input={},particles=[],gems=[];
const upgrades=[
 {name:"Honed edge",text:"+1 sword damage",apply:p=>p.damage++},{name:"Iron heart",text:"+2 maximum life and heal 2",apply:p=>{p.maxHp+=2;p.hp=Math.min(p.maxHp,p.hp+2)}},{name:"Quickstep",text:"Move and dash 12% faster",apply:p=>{p.speed*=1.12;p.dashPower*=1.12}},{name:"Long blade",text:"Sword reaches farther",apply:p=>p.reach+=9},{name:"Battle rhythm",text:"Strike 18% faster",apply:p=>p.attackRate=Math.max(10,Math.round(p.attackRate*.82))},{name:"Blood lantern",text:"Heal after every 5 foes",apply:p=>p.lantern++},{name:"Aegis shard",text:"Longer safety after damage",apply:p=>p.invulnBonus+=.3},{name:"Crown magnet",text:"Resolve flies to you farther",apply:p=>p.magnet+=70}
];
let map=[],enemies=[],floor=1,gold=0,kills=0,runTime=0,state="title",shake=0,flash=0,messageTimer=0,lastTime=0,audio=null,soundOn=false,stairs={x:0,y:0},pendingLevels=0;
const player={x:72,y:72,size:28,speed:178,dashPower:430,dirX:0,dirY:1,hp:6,maxHp:6,damage:1,reach:31,attackRate:20,attack:0,dash:0,dashCooldown:0,invuln:0,invulnBonus:0,magnet:105,xp:0,nextXp:4,level:1,lantern:0,lanternKills:0};
const rand=n=>Math.floor(Math.random()*n),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),center=(c,r)=>({x:c*T+T/2,y:r*T+T/2});
function message(text,time=1700){let e=document.getElementById("message");e.textContent=text;e.classList.add("show");messageTimer=time}
function beep(freq,len=.06,type="square",vol=.035){if(!soundOn)return;audio||=new(window.AudioContext||window.webkitAudioContext)();let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+len);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+len)}
function generateMap(){map=Array.from({length:R},()=>Array(C).fill(WALL));let stack=[[1,1]];map[1][1]=FLOOR;while(stack.length){let[c,r]=stack.at(-1),choices=[[2,0],[-2,0],[0,2],[0,-2]].filter(([x,y])=>c+x>0&&c+x<C-1&&r+y>0&&r+y<R-1&&map[r+y][c+x]===WALL);if(!choices.length){stack.pop();continue}let[x,y]=choices[rand(choices.length)];map[r+y/2][c+x/2]=map[r+y][c+x]=FLOOR;stack.push([c+x,r+y])}for(let i=0;i<10+floor;i++){let c=2+rand(C-4),r=2+rand(R-4);if((c+r)%2&&Math.random()<.72)map[r][c]=FLOOR}let cells=[];for(let r=1;r<R-1;r++)for(let c=1;c<C-1;c++)if(map[r][c]===FLOOR&&Math.abs(c-1)+Math.abs(r-1)>5)cells.push([c,r]);cells.sort((a,b)=>b[0]+b[1]-a[0]-a[1]);let[sc,sr]=cells[0];stairs=center(sc,sr);map[sr][sc]=STAIRS;let used=new Set(["1,1",`${sc},${sr}`]);enemies=[];let count=Math.min(5+floor*2,18),boss=floor%3===0;for(let i=0;i<count;i++){let opts=cells.filter(([c,r])=>!used.has(`${c},${r}`));if(!opts.length)break;let[c,r]=opts[rand(opts.length)];used.add(`${c},${r}`);let type=boss&&i===0?"warden":floor>1&&Math.random()<.35?"bat":Math.random()<.28?"guard":"slime",s=type==="warden"?[66,4+floor,62]:type==="guard"?[31,2+Math.floor(floor/4),54]:type==="bat"?[25,1+Math.floor(floor/5),92]:[29,1+Math.floor(floor/6),60];enemies.push({...center(c,r),type,size:s[0],hp:s[1],maxHp:s[1],speed:s[2]+floor*2,hit:0,seed:Math.random()*8})}for(let i=0;i<4;i++){let opts=cells.filter(([c,r])=>!used.has(`${c},${r}`));if(!opts.length)break;let[c,r]=opts[rand(opts.length)];used.add(`${c},${r}`);map[r][c]=POT}}
function reset(){floor=1;gold=kills=runTime=pendingLevels=0;floor=1;Object.assign(player,{x:72,y:72,speed:178,dashPower:430,dirX:0,dirY:1,hp:6,maxHp:6,damage:1,reach:31,attackRate:20,attack:0,dash:0,dashCooldown:0,invuln:0,invulnBonus:0,magnet:105,xp:0,nextXp:4,level:1,lantern:0,lanternKills:0});particles.length=gems.length=0;generateMap();updateUI()}
function closePanels(){document.querySelectorAll(".panel").forEach(p=>{p.classList.remove("open");p.setAttribute("aria-hidden","true")})}function openPanel(id){closePanels();let p=document.getElementById(id);p.classList.add("open");p.setAttribute("aria-hidden","false")}
function start(){reset();state="playing";closePanels();message("Clear the chamber. Find the stairs.",2200)}
function updateUI(){let h=document.getElementById("hearts");h.replaceChildren();for(let i=0;i<player.maxHp;i++){let x=document.createElement("i");x.className="heart"+(i>=player.hp?" empty":"");h.append(x)}h.setAttribute("aria-label",`${Math.max(0,player.hp)} of ${player.maxHp} health`);document.getElementById("depth").textContent=floor;document.getElementById("gold").textContent=gold;document.getElementById("level").textContent=player.level;document.getElementById("xp-fill").style.width=`${player.xp/player.nextXp*100}%`;document.getElementById("xp-text").textContent=`${player.xp} / ${player.nextXp}`;document.getElementById("hint").textContent=enemies.length?`${enemies.length} foe${enemies.length===1?"":"s"} remain before the stairs awaken.`:"The ember stairs are awake. Descend!"}
function solid(x,y){let c=Math.floor(x/T),r=Math.floor(y/T);return r<0||c<0||r>=R||c>=C||map[r][c]===WALL||map[r][c]===POT}function canMove(x,y,s){let h=s/2-3;return !solid(x-h,y-h)&&!solid(x+h,y-h)&&!solid(x-h,y+h)&&!solid(x+h,y+h)}
function burst(x,y,color,n=8){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*160,vy:(Math.random()-.5)*160,z:12,vz:40+Math.random()*130,life:.25+Math.random()*.35,color,size:2+rand(4)})}
function swordBox(){if(player.attack<=0)return null;let l=player.reach+player.size/2;let s=player.reach*.7+16;return{x:player.x+player.dirX*l,y:player.y+player.dirY*l,w:s,h:s}}const overlaps=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2;
function attack(){if(state!=="playing"||player.attack>0)return;player.attack=player.attackRate;beep(160,.045,"square",.025);let box=swordBox();enemies.forEach(e=>{if(e.hit<=0&&overlaps(box,{x:e.x,y:e.y,w:e.size,h:e.size})){e.hp-=player.damage;e.hit=18;shake=5;e.x+=player.dirX*14;e.y+=player.dirY*14;burst(e.x,e.y,"#ffcf75");beep(75,.07,"sawtooth")}});let c=Math.floor(box.x/T),r=Math.floor(box.y/T);if(map[r]?.[c]===POT){map[r][c]=FLOOR;burst(c*T+24,r*T+24,"#cc7d45",12);shake=3;if(Math.random()<.28){player.hp=Math.min(player.maxHp,player.hp+1);message("The pot held a heart.")}else{let found=1+rand(3);gold+=found;message(`Found ${found} gold.`)}updateUI()}}
function dash(){if(state!=="playing"||player.dashCooldown>0)return;player.dash=.15;player.dashCooldown=1.15;player.invuln=Math.max(player.invuln,.18);burst(player.x,player.y,"#d1a5ed",7);beep(260)}
function addXp(n,x,y){for(let i=0;i<n;i++)gems.push({x:x+rand(15)-7,y:y+rand(15)-7,value:1,age:0})}function gainXp(n){player.xp+=n;while(player.xp>=player.nextXp){player.xp-=player.nextXp;player.level++;player.nextXp=Math.floor(player.nextXp*1.45+2);pendingLevels++}updateUI();if(pendingLevels&&state==="playing")showUpgrades()}
function showUpgrades(){state="upgrade";pendingLevels--;let picks=[...upgrades].sort(()=>Math.random()-.5).slice(0,3),holder=document.getElementById("upgrade-options");holder.replaceChildren();picks.forEach(u=>{let b=document.createElement("button");b.className="upgrade-card";b.type="button";b.innerHTML=`<b>${u.name}</b><span>${u.text}</span>`;b.onclick=()=>{u.apply(player);updateUI();closePanels();state="playing";beep(520,.12,"triangle");message(`${u.name} claimed.`);if(pendingLevels)setTimeout(showUpgrades,250)};holder.append(b)});openPanel("upgrade-panel");holder.querySelector("button").focus()}
function nextFloor(){floor++;player.x=player.y=72;player.hp=Math.min(player.maxHp,player.hp+1);gems.length=particles.length=0;generateMap();updateUI();flash=.45;shake=8;message(floor%3===0?`Floor ${floor}: the Warden's vault.`:`Floor ${floor}: the halls shift again.`,2400);beep(390,.18,"triangle")}
function hurt(e){if(player.invuln>0||state!=="playing")return;player.hp--;player.invuln=.75+player.invulnBonus;shake=10;flash=.16;let dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy)||1,nx=player.x+dx/d*22,ny=player.y+dy/d*22;if(canMove(nx,player.y,player.size))player.x=nx;if(canMove(player.x,ny,player.size))player.y=ny;burst(player.x,player.y,"#fff",12);beep(55,.15,"sawtooth",.05);updateUI();if(player.hp<=0)endRun();else message("Hold your ground!")}
function endRun(){state="dead";let best=Math.max(Number(localStorage.getItem("rdq-best-floor")||0),floor);localStorage.setItem("rdq-best-floor",best);localStorage.setItem("rdq-best-gold",Math.max(Number(localStorage.getItem("rdq-best-gold")||0),gold));document.getElementById("run-summary").textContent=`You reached floor ${floor}, defeated ${kills} foes, and carried ${gold} gold. Best descent: floor ${best}.`;openPanel("end-panel");document.getElementById("retry-btn").focus()}
function update(dt){if(state!=="playing")return;runTime+=dt;let sx=(input.ArrowRight||input.KeyD?1:0)-(input.ArrowLeft||input.KeyA?1:0),sy=(input.ArrowDown||input.KeyS?1:0)-(input.ArrowUp||input.KeyW?1:0),dx=sx+sy,dy=sy-sx;if(dx||dy){let l=Math.hypot(dx,dy);dx/=l;dy/=l;if(player.dash<=0){player.dirX=dx;player.dirY=dy}}let speed=player.dash>0?player.dashPower:player.speed,mx=(player.dash>0?player.dirX:dx)*speed*dt,my=(player.dash>0?player.dirY:dy)*speed*dt;if(canMove(player.x+mx,player.y,player.size))player.x+=mx;if(canMove(player.x,player.y+my,player.size))player.y+=my;player.attack=Math.max(0,player.attack-dt*60);player.dash=Math.max(0,player.dash-dt);player.dashCooldown=Math.max(0,player.dashCooldown-dt);player.invuln=Math.max(0,player.invuln-dt);
 enemies.forEach(e=>{e.hit=Math.max(0,e.hit-dt*60);let vx=player.x-e.x,vy=player.y-e.y,d=Math.hypot(vx,vy)||1,ex=vx/d,ey=vy/d;if(e.type==="bat"){ex+=Math.sin(runTime*5+e.seed)*.65;ey+=Math.cos(runTime*5+e.seed)*.65}if(d<330||e.type==="warden"){let step=e.speed*dt,nx=e.x+ex*step,ny=e.y+ey*step;if(canMove(nx,e.y,e.size*.75))e.x=nx;if(canMove(e.x,ny,e.size*.75))e.y=ny}if(d<(player.size+e.size)*.46)hurt(e)});
 for(let i=enemies.length-1;i>=0;i--)if(enemies[i].hp<=0){let e=enemies[i];addXp(e.type==="warden"?5:e.type==="guard"?2:1,e.x,e.y);gold+=e.type==="warden"?8:rand(2);kills++;player.lanternKills++;if(player.lantern&&player.lanternKills>=5){player.lanternKills=0;player.hp=Math.min(player.maxHp,player.hp+player.lantern);message("The blood lantern restores you.")}burst(e.x,e.y,e.type==="warden"?"#d1a5ed":"#e45454",16);enemies.splice(i,1);updateUI();if(!enemies.length){message("The ember stairs awaken!",2400);beep(620,.16,"triangle")}}
 gems.forEach(g=>{g.age+=dt;let d=dist(g,player);if(d<player.magnet||g.age>4){let p=Math.min(1,dt*(g.age>4?10:5));g.x+=(player.x-g.x)*p;g.y+=(player.y-g.y)*p}});for(let i=gems.length-1;i>=0;i--)if(dist(gems[i],player)<20){gainXp(gems[i].value);gems.splice(i,1);beep(700+rand(180),.035,"square",.018)}if(!enemies.length&&Math.hypot(player.x-stairs.x,player.y-stairs.y)<25)nextFloor();particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vz-=380*dt;if(p.z<0){p.z=0;p.vz*=-.3;p.vx*=.6;p.vy*=.6}p.life-=dt});for(let i=particles.length-1;i>=0;i--)if(particles[i].life<=0)particles.splice(i,1);shake=Math.max(0,shake-dt*28);flash=Math.max(0,flash-dt);messageTimer-=dt*1000;if(messageTimer<=0)document.getElementById("message").classList.remove("show")}
function tileNoise(c,r,n){return((c*928371+r*364479+floor*127+n*97)>>>0)%101}
// ---- Isometric renderer ----
// Gameplay still runs on the flat 16 x 11 grid above (x right, y down, 48 px tiles).
// This pass projects that grid into a 2:1 isometric view: floors become diamonds,
// walls become raised stone blocks, and walls, pots, gems and creatures are sorted
// back-to-front so nearer things cover farther ones. The canvas is drawn at the
// screen's real pixel density, so edges and light stay sharp on big displays.
const IA=.57,IB=IA/2,WH=23,LOW=8,OX=W/2-(C*T-R*T)/2*IA,OY=Math.round((H-(C+R)*T*IB+WH)/2-6),screenCtx=ctx;
let S=1,floorCache=null,floorKey="",lightCv=document.createElement("canvas"),lctx=lightCv.getContext("2d"),lights=[],motes=[];
for(let i=0;i<26;i++)motes.push({x:Math.random()*C*T,y:Math.random()*R*T,z:8+Math.random()*60,s:Math.random()*6.3});
function iso(x,y,z=0){return[OX+(x-y)*IA,OY+(x+y)*IB-z]}
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],lift=(p,h)=>[p[0],p[1]-h],cellAt=(c,r)=>r<0||c<0||r>=R||c>=C?WALL:map[r]?.[c]??WALL;
function corners(c,r){return[iso(c*T,r*T),iso((c+1)*T,r*T),iso((c+1)*T,(r+1)*T),iso(c*T,(r+1)*T)]} // back, right, front, left
function poly(pts,fill){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
function seg(a,b,color,w=1){ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function wallHeight(c,r){return r===R-1||c===C-1?LOW:WH} // the front rim stays low so it never hides the room
function fitCanvas(){
 let s=clamp(Math.ceil((canvas.clientWidth||W)*(window.devicePixelRatio||1)/W),1,3);
 if(s===S&&canvas.width===W*S)return;S=s;canvas.width=lightCv.width=W*S;canvas.height=lightCv.height=H*S;floorCache=null;ctx.imageSmoothingEnabled=false
}

// Floors, contact shadows and the stair pit only change when the map does, so they are painted once into a cache.
function floorTile(c,r,t){
 let[A,B,F,L]=corners(c,r),n=tileNoise(c,r,0),mid=lerp(A,F,.5),m=(p,q)=>lerp(p,q,.5);
 poly([A,B,F,L],["#3a3440","#3f3946","#443d4b"][n%3]);
 let quads=[[A,m(A,B),mid,m(A,L)],[m(A,B),B,m(B,F),mid],[mid,m(B,F),F,m(L,F)],[m(A,L),mid,m(L,F),L]];
 quads.forEach((q,i)=>{let k=tileNoise(c,r,i+3)%4;if(k===0)poly(q,"rgba(255,236,210,.045)");else if(k===1)poly(q,"rgba(0,0,0,.11)")});
 seg(m(A,B),m(L,F),"rgba(12,9,14,.6)",1.1);seg(m(A,L),m(B,F),"rgba(12,9,14,.6)",1.1);
 seg(A,B,"rgba(255,240,220,.06)");seg(A,L,"rgba(255,240,220,.04)");seg(L,F,"rgba(0,0,0,.45)",1.2);seg(B,F,"rgba(0,0,0,.45)",1.2);
 if(n<22){let p=lerp(A,F,.3+n%5*.05),q=lerp(p,B,.25),z=lerp(q,F,.2);seg(p,q,"rgba(14,11,16,.75)");seg(q,z,"rgba(14,11,16,.75)")}
 else if(n>88){ctx.fillStyle="#4a3f46";ctx.beginPath();ctx.ellipse(mid[0]-6,mid[1]+2,2.4,1.3,0,0,7);ctx.ellipse(mid[0]+5,mid[1]-1,1.8,1,0,0,7);ctx.fill()}
 // ambient occlusion where the floor meets a wall
 [[A,B,cellAt(c,r-1),.62],[A,L,cellAt(c-1,r),.62],[L,F,cellAt(c,r+1),.32],[B,F,cellAt(c+1,r),.32]].forEach(([p,q,nb,a])=>{
  if(nb!==WALL)return;let p2=lerp(p,mid,.42),q2=lerp(q,mid,.42),e=m(p,q),i=m(p2,q2),g=ctx.createLinearGradient(e[0],e[1],i[0],i[1]);
  g.addColorStop(0,`rgba(4,3,6,${a})`);g.addColorStop(1,"rgba(4,3,6,0)");poly([p,q,q2,p2],g)});
 if(t===STAIRS){
  let awake=!enemies.length;
  for(let i=0;i<6;i++){let k=.88-i*.13,d=i*3.2,pts=[A,B,F,L].map(p=>[mid[0]+(p[0]-mid[0])*k,mid[1]+(p[1]-mid[1])*k+d]);
   poly(pts,awake?`rgb(${70+i*6},${36+i*2},${26})`:`rgb(${30-i*3},${27-i*3},${33-i*3})`);
   seg(pts[3],pts[2],awake?"rgba(255,176,82,.75)":"rgba(90,80,96,.5)",1.2);seg(pts[2],pts[1],awake?"rgba(255,140,60,.5)":"rgba(70,62,76,.4)",1.2)}
  if(awake){let g=ctx.createRadialGradient(mid[0],mid[1]+16,1,mid[0],mid[1]+16,22);g.addColorStop(0,"rgba(255,206,110,.95)");g.addColorStop(1,"rgba(232,98,36,0)");ctx.fillStyle=g;ctx.fillRect(mid[0]-26,mid[1]-8,52,48)}
 }
}
function buildFloor(){
 let key=map.map(r=>r.join("")).join("|")+(enemies.length?"s":"a")+floor+"@"+S;if(floorCache&&key===floorKey)return;floorKey=key;
 floorCache||=document.createElement("canvas");floorCache.width=W*S;floorCache.height=H*S;
 ctx=floorCache.getContext("2d");ctx.setTransform(S,0,0,S,0,0);
 let back=ctx.createLinearGradient(0,0,0,H);back.addColorStop(0,"#0b090e");back.addColorStop(1,"#120d12");ctx.fillStyle=back;ctx.fillRect(0,0,W,H);
 for(let r=0;r<R;r++)for(let c=0;c<C;c++)if(cellAt(c,r)!==WALL)floorTile(c,r,cellAt(c,r));
 ctx=screenCtx
}

function brickFace(p,q,h,top,bottom,seed){
 let g=ctx.createLinearGradient(0,Math.min(p[1],q[1])-h,0,Math.max(p[1],q[1]));g.addColorStop(0,top);g.addColorStop(1,bottom);poly([p,q,lift(q,h),lift(p,h)],g);
 let rows=h>20?3:1;
 for(let i=1;i<rows;i++)seg(lift(p,h*i/rows),lift(q,h*i/rows),"rgba(9,7,12,.7)",1.1);
 for(let i=0;i<rows;i++){let z0=h*i/rows+.6,z1=h*(i+1)/rows-.6;for(let j=(i+seed)%2?.25:.5;j<.99;j+=.5){let mm=lerp(p,q,j);seg(lift(mm,z0),lift(mm,z1),"rgba(9,7,12,.55)",1)}
  if(rows>1)seg(lift(p,h*(i+1)/rows-1.4),lift(q,h*(i+1)/rows-1.4),"rgba(255,236,214,.05)",1)}
 seg(p,q,"rgba(0,0,0,.55)",1.4)
}
function drawWall(c,r,fade){
 let h=wallHeight(c,r),[A,B,F,L]=corners(c,r),n=tileNoise(c,r,0),south=cellAt(c,r+1)!==WALL,east=cellAt(c+1,r)!==WALL;
 ctx.globalAlpha=fade;
 if(south)brickFace(L,F,h,"#3a3441","#1c1820",c);
 if(east)brickFace(B,F,h,"#4a4252","#29232e",r+1);
 let tA=lift(A,h),tB=lift(B,h),tF=lift(F,h),tL=lift(L,h),cen=lerp(tA,tF,.5),ins=p=>lerp(p,cen,.16);
 poly([tA,tB,tF,tL],n%3?"#494150":"#4f4657");poly([ins(tA),ins(tB),ins(tF),ins(tL)],n%3?"#544b5c":"#5a5065");
 if(n%7===0)poly([ins(tA),lerp(ins(tA),ins(tB),.45),cen,lerp(ins(tA),ins(tL),.4)],"rgba(92,122,76,.38)");
 if(south||!east)seg(tL,tF,"rgba(255,232,206,.16)",1.2);if(east||!south)seg(tF,tB,"rgba(255,232,206,.2)",1.2);
 if(south&&east)seg(F,tF,"rgba(255,232,206,.12)",1.2);
 if(south&&h===WH&&n<10){ // wall torch
  let m=lerp(L,F,.5),b=lift(m,h*.55),fl=Math.sin(runTime*17+n)*1.3;
  px(b[0]-1.5,b[1]-2,3,8,"#2b2017");px(b[0]-3,b[1]-3,6,2,"#6d4b2c");
  let g=ctx.createRadialGradient(b[0],b[1]-6,0,b[0],b[1]-6,7+fl);g.addColorStop(0,"#fff3bf");g.addColorStop(.4,"#ffb54a");g.addColorStop(1,"rgba(230,80,30,0)");ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(b[0],b[1]-6-fl*.5,4.5,8+fl,0,0,7);ctx.fill();
  lights.push({x:b[0],y:b[1]-6,r:118+fl*6,a:.82,warm:.5})
 }
 ctx.globalAlpha=1
}

function px(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function shadow(x,y,w=28,a=.45){ctx.fillStyle=`rgba(4,3,6,${a})`;ctx.beginPath();ctx.ellipse(x,y,w,w*.48,0,0,Math.PI*2);ctx.fill()}
function drawPot(c,r){
 let[x,y]=iso((c+.5)*T,(r+.5)*T),g=ctx.createRadialGradient(x-5,y-16,1,x,y-11,15);shadow(x,y,12,.5);
 g.addColorStop(0,"#e4995f");g.addColorStop(.55,"#a65c38");g.addColorStop(1,"#55301f");ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y-10,11,11,0,0,7);ctx.fill();
 px(x-6,y-24,12,4,"#7d4630");ctx.fillStyle="#c97b4c";ctx.beginPath();ctx.ellipse(x,y-24,7,2.6,0,0,7);ctx.fill();ctx.fillStyle="#1f1519";ctx.beginPath();ctx.ellipse(x,y-24,4.2,1.4,0,0,7);ctx.fill();
 seg([x-10,y-12],[x+10,y-12],"rgba(60,28,18,.6)",1.2);px(x-6,y-17,2,5,"rgba(255,220,180,.55)")
}
function drawGem(g,i){
 let[x,y]=iso(g.x,g.y),bob=Math.sin(runTime*8+i)*2.5,z=y-12+bob;shadow(x,y,5,.4);
 poly([[x,z-8],[x+5,z],[x,z+7],[x-5,z]],"#8656a8");poly([[x,z-8],[x+5,z],[x,z+1]],"#c58ce2");poly([[x,z-8],[x-5,z],[x,z+1]],"#e4c3f7");px(x-1,z-5,2,3,"#fff");
 lights.push({x,y:z,r:30,a:.4,warm:0})
}
function enemyBar(e,s){if(e.hp>=e.maxHp)return;px(-s/2,-s/2-10,s,5,"#110e14");px(-s/2+1,-s/2-9,Math.max(1,(s-2)*e.hp/e.maxHp),3,"#e85b5b")}
function drawSword(x0,y0){
 let q=swordBox();if(!q)return;let[tx,ty]=iso(q.x,q.y),hx=x0,hy=y0-14,aim=Math.atan2(ty-12-hy,tx-hx),len=Math.max(24,Math.hypot(tx-hx,ty-12-hy)+10),t=1-player.attack/player.attackRate,a=aim-1.05+Math.min(1,t*1.7)*2.1;
 ctx.save();ctx.translate(hx,hy);ctx.globalAlpha=.4*(1-t);ctx.strokeStyle="#fff1c4";ctx.lineWidth=7;ctx.beginPath();ctx.arc(0,0,len*.8,aim-1.05,a);ctx.stroke();ctx.globalAlpha=1;
 ctx.rotate(a);px(8,-2.5,len-8,5,"#c9cdbf");px(9,-2,len-11,2,"#fff6d1");poly([[len,-2.5],[len+6,0],[len,2.5]],"#e8ead9");px(5,-6,4,12,"#d59b35");px(-1,-1.5,7,3,"#6b4420");ctx.restore()
}
function drawPlayer(){
 let[x0,y0]=iso(player.x,player.y);shadow(x0,y0,13,.5);
 if(player.invuln>0&&Math.floor(player.invuln*14)%2)return;
 let moving=input.ArrowLeft||input.ArrowRight||input.ArrowUp||input.ArrowDown||input.KeyW||input.KeyA||input.KeyS||input.KeyD,step=Math.floor(runTime*10)%2,b=moving?Math.round(Math.sin(runTime*15)*1.5):0,
  sdx=player.dirX-player.dirY,sdy=(player.dirX+player.dirY)/2,back=sdy<-.15,side=Math.abs(sdx)>.35?Math.sign(sdx):0,x=Math.round(x0),y=Math.round(y0-17);
 if(back)drawSword(x0,y0);
 px(x-12,y+7+b,8,10+step,"#1b2720");px(x+4,y+7+b,8,11+(1-step),"#1b2720");px(x-14,y-7+b,28,23,"#28573e");px(x-10,y-11+b,20,20,"#4c8e58");px(x-13,y-3+b,5,13,"#6eaa67");px(x+8,y-3+b,5,13,"#24513a");
 px(x-8,y-18+b,16,11,"#d6a36f");px(x-6,y-16+b,5,3,"#f1c28a");px(x-11,y-23+b,22,7,"#b96530");px(x-7,y-28+b,14,7,"#d9873e");px(x-4,y-26+b,8,2,"#f0b05c");
 if(back){px(x-8,y-18+b,16,5,"#a9542c");px(x-11,y-9+b,22,14,"#7b3d26")}else{let eyeX=side>0?4:side<0?-7:-5;px(x+eyeX,y-15+b,3,3,"#17131a");if(!side)px(x+3,y-15+b,3,3,"#17131a")}
 if(!back)drawSword(x0,y0);
 let pulse=Math.sin(runTime*5)*8+Math.sin(runTime*13)*3;lights.push({x:x0,y:y0-14,r:225+pulse,a:1,glow:1,col:"255,160,70"})
}
function drawStairsGlow(){
 if(enemies.length)return;let[x,y]=iso(stairs.x,stairs.y);lights.push({x,y,r:125,a:.9,glow:.9,col:"255,130,50"});
 for(let i=0;i<7;i++){let k=(runTime*.55+i/7)%1,ex=x+Math.sin(i*2.3+runTime*2)*9,ey=y+10-k*44;ctx.globalAlpha=1-k;px(ex,ey,2,2,i%2?"#ffd27a":"#ff8a3d")}ctx.globalAlpha=1
}
function draw(){
 fitCanvas();buildFloor();lights=[];
 let shx=shake?(Math.random()-.5)*shake:0,shy=shake?(Math.random()-.5)*shake:0;
 ctx.setTransform(S,0,0,S,S*shx,S*shy);ctx.imageSmoothingEnabled=false;ctx.clearRect(-20,-20,W+40,H+40);ctx.drawImage(floorCache,0,0,W,H);
 let[ppx,ppy]=iso(player.x,player.y),pd=(player.x+player.y)/T,items=[],seen=[player,...enemies].map(o=>{let[x,y]=iso(o.x,o.y);return{x,y:y-16,d:(o.x+o.y)/T,r:o===player?86:60}});
 for(let r=0;r<R;r++)for(let c=0;c<C;c++){let t=cellAt(c,r);
  if(t===WALL){let fade=1,[wx,wy]=iso((c+.5)*T,(r+.5)*T,wallHeight(c,r));seen.forEach(o=>{if(c+r+1<=o.d+.2)return;let d=Math.hypot(wx-o.x,(wy-o.y)*1.3);if(d<o.r)fade=Math.min(fade,.3+.7*clamp((d-o.r*.53)/(o.r*.47),0,1))});items.push([c+r+1,()=>drawWall(c,r,fade)])}
  else if(t===POT)items.push([c+r+.99,()=>drawPot(c,r)])}
 gems.forEach((g,i)=>items.push([(g.x+g.y)/T,()=>drawGem(g,i)]));
 enemies.forEach(e=>items.push([(e.x+e.y)/T+(e.type==="bat"?.3:0),()=>drawEnemy(e)]));
 items.push([pd,drawPlayer]);items.sort((a,b)=>a[0]-b[0]).forEach(i=>i[1]());
 drawStairsGlow();
 particles.forEach(p=>{let[x,y]=iso(p.x,p.y,p.z);ctx.globalAlpha=clamp(p.life*3,0,1);px(x,y,p.size,p.size,p.color)});
 motes.forEach(m=>{let[x,y]=iso(m.x+Math.sin(runTime*.3+m.s)*22,m.y+Math.cos(runTime*.25+m.s)*22,m.z+Math.sin(runTime*.6+m.s*2)*7);ctx.globalAlpha=.18+.12*Math.sin(runTime*2+m.s);px(x,y,1.5,1.5,"#ffe3b0")});ctx.globalAlpha=1;
 // Darkness with holes cut by every light, then a warm bloom on top.
 lctx.setTransform(S,0,0,S,S*shx,S*shy);lctx.globalCompositeOperation="source-over";lctx.clearRect(-20,-20,W+40,H+40);lctx.fillStyle="rgba(6,4,11,.64)";lctx.fillRect(-20,-20,W+40,H+40);lctx.globalCompositeOperation="destination-out";
 lights.forEach(l=>{let g=lctx.createRadialGradient(l.x,l.y,0,l.x,l.y,l.r);g.addColorStop(0,`rgba(0,0,0,${l.a})`);g.addColorStop(.5,`rgba(0,0,0,${l.a*.6})`);g.addColorStop(1,"rgba(0,0,0,0)");lctx.fillStyle=g;lctx.fillRect(l.x-l.r,l.y-l.r,l.r*2,l.r*2)});
 ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(lightCv,0,0);ctx.restore();
 ctx.globalCompositeOperation="lighter";lights.forEach(l=>{if(!l.glow)return;let rr=l.r*.75,g=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,rr);g.addColorStop(0,`rgba(${l.col},${.17*l.glow})`);g.addColorStop(1,`rgba(${l.col},0)`);ctx.fillStyle=g;ctx.fillRect(l.x-rr,l.y-rr,rr*2,rr*2)});ctx.globalCompositeOperation="source-over";
 ctx.setTransform(S,0,0,S,0,0);
 let v=ctx.createRadialGradient(W/2,H/2,170,W/2,H/2,520);v.addColorStop(.4,"rgba(5,3,7,0)");v.addColorStop(1,"rgba(5,3,7,.7)");ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
 ctx.fillStyle="rgba(255,255,255,.018)";for(let y=1;y<H;y+=3)ctx.fillRect(0,y,W,.5);
 if(flash){ctx.fillStyle=`rgba(255,226,174,${flash*.55})`;ctx.fillRect(0,0,W,H)}
 if(state==="paused"){ctx.fillStyle="rgba(8,6,9,.78)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#ffd37b";ctx.font="28px Silkscreen,monospace";ctx.textAlign="center";ctx.fillText("PAUSED",W/2,H/2);ctx.font="13px Silkscreen,monospace";ctx.fillStyle="#cbb992";ctx.fillText("Press P to return",W/2,H/2+34);ctx.textAlign="left"}
}
function drawEnemy(e){
 let[ix,iy]=iso(e.x,e.y),s=e.size,fly=e.type==="bat"?18:0,bob=Math.round(Math.sin(runTime*(e.type==="bat"?9:5)+e.seed)*2),walk=Math.floor(runTime*7+e.seed)%2;shadow(ix,iy,s*.42*(fly?.7:1),fly?.28:.45);ctx.save();ctx.translate(Math.round(ix),Math.round(iy-(e.type==="warden"?25:15)-fly+bob));if(e.hit>0&&Math.floor(e.hit/2)%2)ctx.globalAlpha=.4;
 if(e.type==="bat"){
  let wing=Math.floor(runTime*12+e.seed)%2?4:0;px(-16,-7-wing,11,5,"#513d70");px(-20,-3-wing,15,6,"#7656a0");px(5,-7-wing,11,5,"#513d70");px(5,-3-wing,15,6,"#7656a0");px(-8,-11,16,21,"#8968ae");px(-6,-13,4,5,"#b389ce");px(2,-13,4,5,"#b389ce");px(-5,-4,3,3,"#ffe684");px(2,-4,3,3,"#ffe684");px(-1,1,2,5,"#3a274a");
 }else if(e.type==="guard"){
  px(-11,8+walk,8,8,"#2a2730");px(3,8+(1-walk),8,8,"#2a2730");px(-14,-8,28,23,"#59616e");px(-11,-5,22,17,"#737d89");px(-13,-17,26,17,"#9da5aa");px(-16,-14,32,5,"#c3c7c5");px(-12,-8,24,5,"#282630");px(-8,-7,5,3,"#151219");px(3,-7,5,3,"#ef5a4e");px(-16,-2,5,14,"#424852");px(11,-2,5,14,"#424852");px(-8,-16,16,2,"#d4d6d1");
 }else if(e.type==="warden"){
  let cape=walk?2:0;px(-28,-20+cape,56,45,"#382047");px(-24,-25,48,50,"#553069");px(-17,-21,34,40,"#71438b");px(-20,-34,40,8,"#c78b37");px(-16,-42,8,11,"#e5b451");px(8,-42,8,11,"#e5b451");px(-10,-31,20,4,"#f2d07b");px(-15,-16,30,13,"#221726");px(-10,-12,5,5,"#ff725c");px(5,-12,5,5,"#ff725c");px(-2,-5,4,7,"#b07ac3");px(-22,7,9,17,"#2d1b39");px(13,7,9,17,"#2d1b39");
 }else{
  let squash=Math.round(Math.sin(runTime*6+e.seed)*2);px(-13,5,8,9+walk,"#6b2036");px(5,5,8,10+(1-walk),"#6b2036");px(-15,-6+squash,30,18-squash,"#9e354a");px(-11,-14+squash,22,26-squash,"#bd4251");px(-8,-12+squash,15,6,"#dd5b62");px(-7,-4,4,4,"#1c141b");px(4,-4,4,4,"#1c141b");px(-5,4,10,2,"#77243b");px(-14,3,4,6,"#cf4d57");
 }enemyBar(e,s);ctx.restore()
}
function frame(now){let dt=Math.min(.033,(now-lastTime)/1000||0);lastTime=now;update(dt);draw();requestAnimationFrame(frame)}
window.addEventListener("keydown",e=>{input[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();if(!e.repeat&&e.code==="Space")attack();if(!e.repeat&&(e.code==="ShiftLeft"||e.code==="ShiftRight"))dash();if(!e.repeat&&e.code==="KeyP"&&(state==="playing"||state==="paused"))state=state==="playing"?"paused":"playing";if(!e.repeat&&e.code==="KeyR"&&state==="dead")start()});window.addEventListener("keyup",e=>input[e.code]=false);window.addEventListener("blur",()=>{Object.keys(input).forEach(k=>input[k]=false);if(state==="playing")state="paused"});
document.getElementById("start-btn").onclick=start;document.getElementById("retry-btn").onclick=start;document.getElementById("sound-btn").onclick=e=>{soundOn=!soundOn;e.currentTarget.textContent=`Sound: ${soundOn?"on":"off"}`;e.currentTarget.setAttribute("aria-pressed",soundOn);if(soundOn)beep(440)};
generateMap();updateUI();document.getElementById("best-run").textContent=`Best descent: floor ${Number(localStorage.getItem("rdq-best-floor")||0)}`;requestAnimationFrame(frame);
