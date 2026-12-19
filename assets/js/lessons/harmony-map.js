// The parent major key and rotation identify both the pitches and their spelling.
window.HarmonyMap = (() => {
  const keys = ['C','G','D','A','E','B','F♯','D♭','A♭','E♭','B♭','F','G♭'];
  const modes = ['Ionian','Dorian','Phrygian','Lydian','Mixolydian','Aeolian','Locrian'];
  const sevenths = ['maj7','m7','m7','maj7','7','m7','m7♭5'];
  const steps = [0,2,4,5,7,9,11];
  const pc = note => (steps['CDEFGAB'.indexOf(note[0])] + (note[1]==='♭'?-1:note[1]==='♯'?1:0)+12)%12;
  function spell(root, degree, distance) {
    const i = ('CDEFGAB'.indexOf(root[0])+degree-1)%7;
    const delta = (pc(root)+distance-steps[i]+18)%12-6;
    return 'CDEFGAB'[i]+(delta<0?'♭':'♯').repeat(Math.abs(delta));
  }
  function scale(key,mode) {
    return steps.map((_,i)=>{
      const d=(mode+i)%7;
      return spell(key,d+1,steps[d]);
    });
  }
  const params=new URLSearchParams(location.search);
  const key=keys.includes(params.get('key'))?params.get('key'):'C';
  const mode=Math.max(0,modes.indexOf(params.get('mode')));
  const query=(key,mode)=>'?' + new URLSearchParams({key,mode:modes[mode]});
  return {keys,modes,sevenths,pc,spell,scale,key,mode,query};
})();
