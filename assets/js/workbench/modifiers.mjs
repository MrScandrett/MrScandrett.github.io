// Local-space operations, applied in list order before object transforms and scene holes.
export const MAX_STACK = 8;
export const types = ['Mirror', 'Array', 'Boolean'];
export const operands = ['Box', 'Cylinder', 'Sphere'];
export const operations = ['Subtract', 'Union', 'Intersect'];

export function cleanStack(stack) {
  if (!Array.isArray(stack) || stack.length > MAX_STACK) throw Error('Use up to eight modifiers per object.');
  const valid = (x, options) => {
    if (!options.includes(x)) throw Error('Unknown modifier setting.');
    return x;
  };
  const number = (x, min = -1e6, max = 1e6) => {
    if (!Number.isFinite(x) || x < min || x > max) throw Error('Modifier value outside the allowed range.');
    return x;
  };
  const vector = (v,min) => {
    if (!Array.isArray(v) || v.length !== 3) throw Error('Expected three modifier coordinates.');
    return v.map(x => number(x,min));
  };
  return stack.map(item => {
    const type = valid(item?.type, types);
    const base = { type, enabled: item.enabled !== false };
    if (type === 'Mirror') return { ...base, axis: valid(item.axis,[0,1,2]), plane: number(item.plane), keep: item.keep !== false };
    if (type === 'Array') return { ...base, count: Math.round(number(item.count,2,32)), step: vector(item.step) };
    return { ...base, operation: valid(item.operation,operations), tool: valid(item.tool,operands),
      size: vector(item.size,.000001), offset: vector(item.offset), rotation: vector(item.rotation) };
  });
}

export function newModifier(type, {min,max}) {
  const size = min.map((x,k) => max[k]-x);
  const center = min.map((x,k) => (x+max[k])/2);
  const gap = size[0]*.15;
  const base = {type,enabled:true};
  if (type === 'Mirror') return {...base,axis:0,plane:max[0]+gap/2,keep:true};
  if (type === 'Array') return {...base,count:3,step:[size[0]+gap,0,0]};
  return {...base,operation:'Subtract',tool:'Cylinder',size:[size[0]*.4,size[1]*.4,size[2]*1.2],
    offset:center,rotation:[0,0,0]};
}

export function modify(M, solid, stack) {
  let copies = 1;
  for (const mod of cleanStack(stack)) {
    if (!mod.enabled) continue;
    const n = mod.type === 'Array' ? mod.count : mod.type === 'Mirror' && mod.keep ? 2 : 1;
    copies *= n;
    if (copies > 128 || solid.numTri()*n > 250000) throw Error('Reduce the array count or simplify the source mesh.');
    if (mod.type === 'Mirror') {
      const axis = [0,1,2].map(k => Number(k === mod.axis));
      const reflected = solid.mirror(axis).translate(axis.map(x => x*2*mod.plane));
      solid = mod.keep ? M.union([solid,reflected]) : reflected;
    } else if (mod.type === 'Array') {
      solid = M.union(Array.from({length:n},(_,i)=>solid.translate(mod.step.map(x=>i*x))));
    } else {
      const primitive = mod.tool === 'Box' ? M.cube([1,1,1],true)
        : mod.tool === 'Cylinder' ? M.cylinder(1,.5,.5,48,true) : M.sphere(.5,40);
      const tool = primitive.scale(mod.size).rotate(mod.rotation).translate(mod.offset);
      solid = mod.operation === 'Union' ? M.union([solid,tool])
        : mod.operation === 'Subtract' ? solid.subtract(tool) : solid.intersect(tool);
    }
    if (solid.status() !== 'NoError' || solid.isEmpty()) throw Error(mod.type+' leaves no solid. Adjust its settings or switch it off.');
    if (solid.numTri()>250000) throw Error('Simplify the modifier stack.');
  }
  return solid;
}
