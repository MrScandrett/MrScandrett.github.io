// A small theme, an answering phrase, a varied return and a quiet cadence.
// Seeds reproduce performances in the notebook without storing audio.
import { perform } from './koto.mjs';
export function compose(seed) {
  let x = seed >>> 0;
  const random = () => ((x = (Math.imul(x,1664525)+1013904223) >>> 0)/4294967296);
  const choose = a => a[Math.floor(random()*a.length)];
  const title = choose(['Silver','Drifting','Quiet','Distant','Amber','Floating'])+' '+choose(['Reeds','Rain','Petals','Lanterns','Clouds','Ripples','Mist','Pines']);
  const home = choose([5,7,9]), step = n => Math.min(12,Math.max(3,n+choose([-2,-1,-1,1,1,2])));
  const theme = [home];
  while (theme.length<6) theme.push(step(theme.at(-1)));
  const rhythm = choose([[2,1,1,1,1,2],[1,1,2,0.5,1.5,2],[1.5,0.5,1,2,1,2]]);
  const answer = theme.slice().reverse().map(n=>Math.max(2,n-2));
  const score = [theme,answer,theme.map((n,i)=>i===2||i===4?step(n):n),
    [answer[0],answer[1],home+2,home+1,home-2,home]].map((line,i)=>({
      notes:line.map((n,j)=>[n,i===3 && j===5 ? 4 : rhythm[j]])}));
  return {title,seed,...perform(score,{seed,tempo:48+Math.floor(random()*13),intro:false,ornament:0})};
}

// Only schedule future notes. A stalled tab never releases a backlog at once.
export function stream(audio, remember) {
  let song, start, cursor, handles = [];
  function stop() {
    for (const h of handles) h.stop();
    handles = []; song = null;
  }
  function begin(seed) {
    stop(); song = compose(seed); start = audio.now+0.18; cursor = 0;
    remember(song); pump();
  }
  function pump() {
    if (!song || !audio.ready) return;
    const t = audio.now-start;
    if (t > song.seconds+5) return begin(Math.floor(Math.random()*4294967296));
    while (cursor<song.events.length && song.events[cursor].t<t+16) {
      const e = song.events[cursor++];
      if (e.t<t-0.04) continue;
      const handle = audio.pluck(e.string,{vel:e.vel,when:Math.max(0,e.t-t),dream:true});
      if (handle) handles.push(handle);
    }
  }
  return {begin,stop,pump,get current(){return song;},get clock(){return audio.now-start;}};
}
