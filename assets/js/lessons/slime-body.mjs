// Two connected shells around a core. Bind each render vertex once in material
// coordinates so the face and dye travel with the same particles as the skin.
export function createSlimeBody(T, vertices) {
  const points=[new T.Vector3()];
  const shell=new T.IcosahedronGeometry(1,2);
  const dirs=shell.attributes.position;
  for(let i=0;i<dirs.count;i++){
    const v=new T.Vector3().fromBufferAttribute(dirs,i);
    if(!points.some(q=>q.distanceToSquared(v)<1e-8))points.push(v);
  }
  shell.dispose();
  const surface=points.length;
  for(let i=1;i<surface;i++)points.push(points[i].clone().multiplyScalar(.52));
  const nodes=points.map(dir=>({
    dir,p:new T.Vector3(),v:new T.Vector3(),old:new T.Vector3(),
    rest:new T.Vector3(),offset:new T.Vector3(),weight:0
  }));
  const links=[];
  for(const [i,a] of nodes.entries()){
    for(let j=0;j<i;j++){
      const b=nodes[j];
      const limit=j===0?.54:i<surface?.47:j<surface?.61:.36;
      if(a.dir.distanceToSquared(b.dir)<limit*limit || (i<surface && a.dir.dot(b.dir)<-.999))links.push({a,b,length:0,lambda:0});
    }
  }
  const bindings=[];
  for(let i=0;i<vertices.length;i+=3){
    const d=new T.Vector3().fromArray(vertices,i);
    const group=[];
    let sum=0;
    for(let j=1;j<surface;j++){
      const w=Math.max(0,1-d.distanceToSquared(nodes[j].dir)/.32)**3;
      if(w){group.push({node:nodes[j],w});sum+=w;}
    }
    for(const b of group)b.w/=sum;
    bindings.push(group);
  }
  let initialized=false, quiet=0, remainder=0, key='', held=false;
  const delta=new T.Vector3(), pull=new T.Vector3(), center=new T.Vector3();
  const h=1/90;
  function configure(height,width,exponent,flower){
    const next=[height,width,exponent,flower].join('/');
    if(initialized&&key===next)return;
    key=next;quiet=0;
    for(const n of nodes){
      const {x,y,z}=n.dir;
      const round=v=>Math.sign(v)*Math.abs(v)**exponent;
      const r=width*(1-.13*y)*(1+flower*Math.cos(6*Math.atan2(z,x))*(1-y*y));
      delta.copy(n.rest);
      n.rest.set(round(x)*r,height*(1+round(y)),round(z)*r);
      if(initialized)n.p.add(n.rest).sub(delta);
      else {n.p.copy(n.rest);n.v.setScalar(0);}
    }
    for(const l of links)l.length=l.a.rest.distanceTo(l.b.rest);
    initialized=true;
  }
  function grab(point){
    quiet=0;held=true;
    let best=0;
    for(const n of nodes){
      n.old.copy(n.p);
      n.weight=Math.exp(-n.p.distanceToSquared(point)/.29);
      best=Math.max(best,n.weight);
    }
    for(const n of nodes){
      n.weight/=best;
      n.anchor??=new T.Vector3();
      n.anchor.copy(n.p);
      n.stuck=n.p.y<.075;
      n.peel=0;
    }
  }
  function advance(dt,active,x,y,z,wet,brittle){
    if(active&&!held)grab(new T.Vector3(0,2*nodes[0].rest.y,0));
    if(active||held)quiet=0;
    held=active;
    if(quiet>30)return false;
    pull.set(x,y,z);
    const alpha=(.00012+.00045*wet-.00008*brittle)/(h*h);
    const damping=Math.exp(-(4+5*wet)*h);
    remainder+=Math.min(dt,.08);
    while(remainder>=h){
      remainder-=h;
      for(const n of nodes){
        n.old.copy(n.p);
        n.v.multiplyScalar(damping);
        n.v.y-=9.81*h;
        n.p.addScaledVector(n.v,h);
      }
      // Softly restore the mold around the moving center after compression.
      // This prevents inverted cells from staying folded after a deep press.
      center.setScalar(0);
      for(const n of nodes)center.add(n.p).sub(n.rest);
      center.multiplyScalar(1/nodes.length);
      for(const l of links)l.lambda=0;
      for(let k=0;k<5;k++){
        // XPBD distance constraints with a per-step accumulated multiplier.
        for(const l of links){
          delta.subVectors(l.a.p,l.b.p);
          const len=delta.length()||1e-8;
          const correction=(l.length-len-alpha*l.lambda)/(2+alpha);
          l.lambda+=correction;
          l.a.p.addScaledVector(delta,correction/len);
          l.b.p.addScaledVector(delta,-correction/len);
        }
        for(const n of nodes){
          n.p.lerp(delta.copy(n.rest).add(center),active?.003:.014);
          if(active&&pull.y>0&&n.rest.y<.28*nodes[0].rest.y){
            n.p.y+=(n.rest.y-n.p.y)*.08*(1-wet*.7)*(1-n.weight);
          }
          // Contact bonds resist sliding until sustained tension peels them off.
          if(active&&n.stuck){
            const tension=n.p.distanceTo(n.anchor);
            n.peel+=Math.max(0,tension-.025)*h/5;
            if(n.peel>.025+.055*wet||tension>.32+.18*wet)n.stuck=false;
            else n.p.lerp(n.anchor,(.42+.22*wet)*(1-n.weight));
          }
          if(active&&n.weight>.01)n.p.lerp(delta.copy(n.anchor).add(pull),.58*n.weight);
          const r=Math.hypot(n.p.x,n.p.z);
          if(r>2.23){n.p.x*=2.23/r;n.p.z*=2.23/r;}
          n.p.y=Math.max(.015,n.p.y);
        }
      }
      let max=0;
      for(const n of nodes){
        n.v.subVectors(n.p,n.old).multiplyScalar(1/h).clampLength(0,7);
        if(n.p.y<=.016){n.v.x*=.32;n.v.z*=.32;}
        max=Math.max(max,n.v.lengthSq());
      }
      quiet=max<.0004&&!active?quiet+1:0;
    }
    for(const n of nodes)n.offset.subVectors(n.p,n.rest);
    return true;
  }
  function deform(array){
    let top=0;
    for(let i=0;i<bindings.length;i++){
      delta.setScalar(0);
      for(const b of bindings[i])delta.addScaledVector(b.node.offset,b.w);
      const j=3*i;
      array[j]+=delta.x;
      array[j+1]=Math.max(.014,array[j+1]+delta.y);
      array[j+2]+=delta.z;
      top=Math.max(top,array[j+1]);
    }
    return top;
  }
  return {configure,grab,advance,deform,resetGrab(){held=false;quiet=0;},reset(){initialized=held=false;quiet=remainder=0;}};
}
