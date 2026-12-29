(() => {
  const el = id => document.getElementById(id);
  const number = id => Number(el(id).value);
  function render(check = false) {
    const count = number('count'), spacing = number('spacing'), rise = number('rise');
    el('index').max = count - 1;
    el('index').value = Math.min(number('index'),count - 1);
    const index = number('index');
    for (const key of ['count','spacing','rise','index']) el(key+'-out').textContent = el(key).value;
    const span = (count-1)*spacing + .8, height = 1+(count-1)*rise;
    const scale = Math.min(560/(span+.5),260/height,85);
    // Oblique projection of unit-depth boxes, with the front face on y = -0.5.
    let svg = '';
    const point = (x,y,z) => [320+scale*(x+.32*y),300-scale*(z+.22*y)].join(',');
    for(let j=-5;j<=5;j++){
      svg+='<path stroke="#36516b" d="M'+point(-span/2,j/2,0)+' L'+point(span/2,j/2,0)+'"/>';
    }
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*spacing, h=1+i*rise;
      const left=x-.4, right=x+.4;
      const face=(color,...pts)=>'<polygon fill="'+color+'" stroke="#101f32" points="'+pts.join(' ')+'"/>';
      const a=point(left,-.5,h), b=point(right,-.5,h), c=point(right,.5,h);
      svg+=face(i===index?'#b77639':'#247482',b,c,point(right,.5,0),point(right,-.5,0));
      svg+=face(i===index?'#fff0ad':'#adfff0',a,b,c,point(left,.5,h));
      svg+=face(i===index?'#ffbf5c':'#54c9c3',a,b,point(right,-.5,0),point(left,-.5,0));
      svg+='<text x="'+(320+scale*(x-.16))+'" y="342" fill="white" text-anchor="middle" font-size="16">'+i+'</text>';
    }
    el('stage-preview').innerHTML=svg;
    el('stage-caption').textContent=count+' columns · Width '+span.toFixed(2)+' · Tallest '+height.toFixed(2)+' units · Auto-fit view';
    const h=1+index*rise;
    el('trace').textContent='i = '+index+' · Height = 1 + '+index+' × '+rise+' = '+h.toFixed(2)+' · Center Z = '+(h/2).toFixed(3);
    el('python').textContent=`import bpy

count = ${count}
spacing = ${spacing}
rise = ${rise}

for i in range(count):
    x = (i - (count - 1) / 2) * spacing
    height = 1 + i * rise
    bpy.ops.mesh.primitive_cube_add(
        size=1, location=(x, 0, height / 2)
    )
    column = bpy.context.object
    column.name = f"Column {i:02d}"
    column.dimensions = (0.8, 1, height)
`;
    el('feedback').textContent = !check ? '' : count!==8 ? 'Set the count to eight first.' :
      Math.abs(span-7.8)>.001 ? 'Subtract 0.8 from the total width, then divide by seven gaps.' :
      Math.abs(height-4.5)>.001 ? 'Start at height 1. How much must each of seven steps add?' :
      'Solved! Seven gaps of 1 plus 0.8 give 7.8. Seven rises of 0.5 bring the height to 4.5.';
  }
  document.querySelectorAll('.rig input').forEach(input=>input.addEventListener('input',()=>render()));
  el('challenge').onsubmit=e=>{e.preventDefault();render(true);};
  el('download').onclick=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([el('python').textContent],{type:'text/plain'}));
    link.download='soundstage.py';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  render();
})();
