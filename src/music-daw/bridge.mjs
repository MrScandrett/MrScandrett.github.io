export function measureVU(state,samples,elapsed){
  let sum=0;
  for(const sample of samples){
    const x=Math.abs(sample);
    sum+=x;
    state.peak=Math.max(state.peak,x);
  }
  const target=samples.length?sum*Math.PI/(2*samples.length):0;
  state.mean+=(target-state.mean)*(1-Math.exp(-elapsed/65));
  return 18+20*Math.log10(Math.max(state.mean,1e-6));
}

const readings=new WeakMap();
export function createBridge(button,project){
  const canvas=button.querySelector('canvas'), g=canvas.getContext('2d');
  const sides=readings.get(project) || [{mean:0,peak:0},{mean:0,peak:0}];
  readings.set(project,sides);
  let last=performance.now();
  button.onclick=()=>{for(const s of sides)s.peak=0;};
  return (left=[],right=[],rho=null)=>{
    const now=performance.now();
    g.fillStyle='#101618';g.fillRect(0,0,600,120);
    g.textAlign='center';
    sides.forEach((state,i)=>{
      const level=measureVU(state,i?right:left,now-last);
      const x=110+214*i;
      const grad=g.createLinearGradient(0,5,0,113);
      grad.addColorStop(0,'#cc975a');grad.addColorStop(1,'#ffedc1');
      g.fillStyle=grad;g.fillRect(x-102,6,204,108);
      const angle=db=>-1+2*Math.min(1,10**((db-3)/20));
      const line=(a,r1,r2)=>{
        g.beginPath();g.moveTo(x+r1*Math.sin(a),108-r1*Math.cos(a));
        g.lineTo(x+r2*Math.sin(a),108-r2*Math.cos(a));g.stroke();
      };
      g.font='bold 16px system-ui';
      for(const [start,end,colour] of [[-1,angle(0),'#35241c'],[angle(0),1,'#aa251b']]){
        g.lineWidth=end===1?4:2;
        g.strokeStyle=colour;
        g.beginPath();g.arc(x,108,85,start-Math.PI/2,end-Math.PI/2);g.stroke();
      }
      for(const db of [-25,-10,-7,-5,-3,-2,-1,0,1,2,3]){
        const a=angle(db);
        g.lineWidth=2;g.strokeStyle=g.fillStyle=db>=0?'#aa251b':'#35241c';
        line(a,76,85);
        if([-10,-5,0,3].includes(db))g.fillText(db,x+98*Math.sin(a),114-98*Math.cos(a));
      }
      g.fillStyle=g.strokeStyle='#30231d';g.lineWidth=3;
      g.fillText(i?'R':'L',x-88,27);g.fillText('VU',x-78,104);
      line(angle(level),0,78);
      g.fillStyle=state.peak>=1?'#ff2814':'#632d1d';
      g.beginPath();g.arc(x+87,20,8,0,Math.PI*2);g.fill();
    });
    g.fillStyle='#f1ede7';g.fillText('MASTER OUT',512,27);
    g.fillStyle='#924233';g.fillRect(444,52,68,8);
    g.fillStyle='#42796d';g.fillRect(512,52,68,8);
    g.fillStyle=rho<0?'#ff9466':'#76fce0';
    if(rho!==null)g.fillRect(510+66*rho,46,4,20);
    g.fillText('L·R  '+(rho===null?'—':rho.toFixed(2)),512,90);
    last=now;
  };
}
