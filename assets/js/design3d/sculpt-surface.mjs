import {worldNames,worldHeight,terrainNoise} from './world-layout.mjs';
// PlaneGeometry orders its rows from -Z to +Z after rotation into the ground plane.
export const segments = 48;
export const sculptBases = {
  meadow: 'Rolling ground',
  ...worldNames,
  alpine: 'Alpine ridgelines',
  coast: 'Rocky coastline',
  forest: 'Woodland river',
  flat: 'Flat tile',
  island: 'Island',
  canyon: 'River canyon',
  caldera: 'Volcanic crater',
  pass: 'Mountain pass',
  stone: 'Stepping stone',
  boulder: 'Boulder',
  log: 'Fallen log'
};

export function isProp(base) {
  return ['stone', 'boulder', 'log'].includes(base);
}

function elevation(base, x, z) {
  switch (base) {
    case 'alpine': {
      const axis = x + .36 * Math.sin(2.5*z) + .14 * Math.sin(5*z+x);
      const ridge = Math.exp(-2.6 * Math.abs(Math.sin(2.3*axis)));
      return .09 + ridge * (.86 + .32*Math.cos(2*z-x)) + .07*Math.sin(11*x+3*z)*Math.cos(8*z);
    }
    case 'coast': {
      const inland = .23 - x + .38*Math.sin(2*z) + .12*Math.cos(5*z);
      return .16 + .19*inland + Math.max(0,inland-.28) * (.45+.2*Math.cos(4*z+x)) + .032*Math.sin(13*z+4*x);
    }
    case 'forest': {
      const bank = Math.abs(z - .5*Math.sin(2*x));
      const hill = Math.exp(-3*((x+.75)**2+(z-1.05)**2));
      return .08 + .29*(1-Math.exp(-4*bank*bank)) + .88*hill + .05*Math.sin(4*x+z)*Math.sin(3*z);
    }
    case 'flat': return 0;
    case 'island': {
      const coast = Math.hypot(x * .88, z) + .12 * Math.sin(3 * x + z);
      return 1.4 * Math.exp(-1.4 * coast ** 2) - .17;
    }
    case 'canyon': {
      const bank = x - .5 * Math.sin(1.8 * z);
      return .12 + .94 * (1 - Math.exp(-3.2 * bank ** 2)) + .06 * Math.cos(3 * z);
    }
    case 'caldera': {
      const rim = Math.hypot(x, z) - 1.15 - .1 * Math.sin(3 * x + z);
      return .08 + 1.05 * Math.exp(-8 * rim * rim);
    }
    case 'pass': {
      const trail = x - .4 * Math.sin(1.6 * z);
      return .12 + (1 - Math.exp(-2 * trail * trail)) * (.95 + .3 * Math.cos(2 * z + x));
    }
    default: return .45 + .18 * Math.cos(x) * Math.cos(z);
  }
}

// Parameterize the editable top grid around each silhouette. Keep brush coordinates
// in object space so saved strokes replay at the same scale.
function shapeProp(base, u, v, pos, i, color, colors, dark, light) {
  let x, y, z, tone;
  if (base === 'log') {
    const axis = .065*Math.sin(2*u);
    const radius = .42 - .045*u;
    const angle = v*Math.PI/2;
    const knot = Math.exp(-((u-.25)**2/.025 + (v+.18)**2/.075));
    const grain = Math.cos(34*angle + 2*Math.sin(3*u+angle) + 6*knot);
    const bark = radius + .022*grain + .014*terrainNoise(9*u,12*v);
    x = 1.55*u + .035*Math.sin(3*angle)*u;
    z = axis + bark*Math.sin(angle);
    y = .32 + bark*Math.cos(angle);
    tone = .35 + .25*grain + .19*terrainNoise(14*u,11*v);
    // Fold the last few rows over the cut face, exposing the growth rings.
    const end = Math.max(0,(Math.abs(u)-.87)/.13);
    if (end > 0) {
      const depth = 1-.97*end;
      x = Math.sign(u)*(1.3485+.04*end+.035*depth*Math.sin(3*angle));
      z = axis + (z-axis)*depth;
      y = .32 + (y-.32)*depth - .26*end;
      tone = .73 + .20*Math.cos(31*Math.hypot(z-axis,y-.32));
    }
  } else {
    const dx = u*Math.sqrt(1-v*v/2), dz = v*Math.sqrt(1-u*u/2);
    const radius = Math.hypot(dx,dz);
    const noise = terrainNoise(3*dx,3*dz);
    const edge = 1 + .09*Math.sin(3*Math.atan2(dz,dx)+.6) + .07*(noise-.5);
    x = 1.55*dx*edge;
    z = 1.12*dz*edge;
    const fracture = Math.exp(-35*Math.abs(dz+.33*dx+.08*Math.sin(5*dx)-.15));
    if (base === 'boulder') {
      const crown = Math.min(1-.18*dx+.08*dz, 1.29-.63*dx-.55*dz, 1.18+.48*dx);
      y = .16 + Math.min(crown,1.52*Math.sqrt(Math.max(0,1-radius*radius))) + .11*noise;
    } else {
      y = .15 + .23*Math.min(1,(1-radius)*6) + .07*dx + .04*noise;
    }
    y -= .035*fracture;
    tone = .22 + .46*noise + .17*terrainNoise(18*dx,18*dz) - .20*fracture;
  }
  pos.setXYZ(i,x,y,z);
  color.copy(dark).lerp(light,tone);
  colors.push(color.r,color.g,color.b);
}

function applyBrush(pos, side, prop, stroke, cx, cz) {
  const smooth = stroke.type === 'smooth';
  const span = side === 193 ? 16 : 4;
  const grid = (value) => (value/span+.5)*(side-1);
  const low = value => prop ? 0 : Math.max(0,Math.floor(grid(value-stroke.radius)));
  const high = value => prop ? side-1 : Math.min(side-1,Math.ceil(grid(value+stroke.radius)));
  const firstRow=low(cz), lastRow=high(cz), firstCol=low(cx), lastCol=high(cx);
  const start=Math.max(0,(firstRow-1)*side)*3;
  const previous=smooth ? pos.array.slice(start,(lastRow+2)*side*3) : null;
  for(let row=firstRow;row<=lastRow;row++) for(let col=firstCol;col<=lastCol;col++) {
    const i=row*side+col;
    const distance = Math.hypot(pos.getX(i) - cx, pos.getZ(i) - cz);
    if (distance >= stroke.radius) continue;
    const u = distance / stroke.radius;
    const weight = (1 - u) ** 2;
    const y = pos.getY(i);
    let delta = stroke.strength;
    if (stroke.type === 'lower') delta = -delta;
    if (stroke.type === 'level') delta = (stroke.target - y) * stroke.strength / .3;
    if (stroke.type === 'crease') {
      const furrow = (1 - u) ** 3;
      const lip = u > 0.45 ? Math.sin(u * Math.PI) * 0.22 : 0;
      const next = y + (-1.15 * furrow + lip) * stroke.strength;
      pos.setY(i, prop ? Math.max(.04, next) : next);
      continue;
    }
    if (smooth) {
      const neighbors = [col ? i-1 : i, col < side-1 ? i+1 : i,
        row ? i-side : i, row < side-1 ? i+side : i];
      const average = neighbors.reduce((sum, j) => sum + previous[3*j+1-start], 0) / 4;
      delta = (average - y) * .8 * stroke.strength / .3;
    }
    pos.setY(i, prop ? Math.max(.04, y + delta * weight) : y + delta * weight);
  }
}

export function sculptGeometry(THREE, state) {
  const world = Object.hasOwn(worldNames,state.sculptBase);
  const divisions = world ? 192 : isProp(state.sculptBase) ? 96 : segments;
  const span = world ? 16 : 4;
  const side = divisions + 1;
  const geo = new THREE.PlaneGeometry(span,span,divisions,divisions);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const prop = isProp(state.sculptBase);
  const wood = state.sculptBase === 'log';
  const dark = new THREE.Color(wood ? '#342012' : '#464945');
  const light = new THREE.Color(wood ? '#d4a16a' : '#b5ad99');
  const color = new THREE.Color(), colors = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    if (prop) shapeProp(state.sculptBase,x/2,z/2,pos,i,color,colors,dark,light);
    else pos.setXYZ(i,x,world ? worldHeight(state.sculptBase,x,z) : elevation(state.sculptBase,x,z),z);
  }
  for (const saved of state.strokes) {
    const stroke = world ? {...saved,x:saved.x*4,z:saved.z*4,radius:saved.radius*2} : saved;
    applyBrush(pos, side, prop, stroke, stroke.x, stroke.z);
    if (stroke.sym && Math.abs(stroke.x) > 0.02) {
      applyBrush(pos, side, prop, stroke, -stroke.x, stroke.z);
    }
  }
  if (prop) closeProp(THREE, geo, divisions, colors);
  geo.computeVertexNormals();
  return geo;
}

function closeProp(THREE, geo, segments, colors) {
  const side = segments + 1, rim = [];
  for (let k = 0; k < segments; k++) rim.push(k);
  for (let k = 0; k < segments; k++) rim.push(k * side + segments);
  for (let k = segments; k > 0; k--) rim.push(segments * side + k);
  for (let k = segments; k > 0; k--) rim.push(k * side);
  const vertices = Array.from(geo.attributes.position.array);
  const uv = Array.from(geo.attributes.uv.array);
  const indices = Array.from(geo.index.array);
  const start = vertices.length / 3, center = start + rim.length;
  for (const [k, i] of rim.entries()) {
    const j = (k + 1) % rim.length;
    vertices.push(vertices[3*i] * .9, 0, vertices[3*i+2] * .9);
    colors.push(colors[3*i]*.76, colors[3*i+1]*.76, colors[3*i+2]*.76);
    uv.push(uv[2*i], uv[2*i+1]);
    indices.push(i, rim[j], start+j, i, start+j, start+k, center, start+k, start+j);
  }
  vertices.push(0, 0, 0);
  colors.push(colors[0]*.76, colors[1]*.76, colors[2]*.76);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  uv.push(.5, .5);
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.deleteAttribute('normal');
}

export function heightmap(positions) {
  const side = Math.sqrt(positions.count);
  const heights = Array.from({length: side * side}, (_, i) => positions.getY(i));
  const min = Math.min(...heights), max = Math.max(...heights);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = side;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(side, side);
  heights.forEach((y, i) => {
    const gray = max === min ? 0 : Math.round(255 * (y - min) / (max - min));
    pixels.data.set([gray, gray, gray, 255], i * 4);
  });
  ctx.putImageData(pixels, 0, 0);
  return {canvas, min, max};
}
