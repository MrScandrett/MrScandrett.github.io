// Coordinates are in exported mesh units. Routes share the same centerlines
// for grading the ground, coloring the footpath and clearing vegetation.
export const worldNames = {
  'world-alpine': 'Alpine highlands',
  'world-coast': 'Cape and barrier islands',
  'world-forest': 'River valley and high moors'
};
export function routeDistance(base,x,z) {
  const bend = base==='world-coast' ? -3+1.3*Math.sin(z*.42) : 1.6*Math.sin(.54*z)+.9*Math.cos(.23*z);
  const loop = Math.abs(Math.hypot((x+2)*.86,z*.73)-4);
  return Math.min(Math.abs(x-bend),loop);
}
function hill(x,z,cx,cz,width,depth) {
  return Math.exp(-(((x-cx)/width)**2+((z-cz)/depth)**2));
}
// Interpolate seeded lattice samples so small features stay fixed as students edit.
function sample(ix, iz) {
  let n = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
export function terrainNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const u = fx*fx*(3-2*fx), v = fz*fz*(3-2*fz);
  const a = sample(ix,iz), b = sample(ix,iz+1);
  return (a + u*(sample(ix+1,iz)-a))*(1-v) + (b + u*(sample(ix+1,iz+1)-b))*v;
}
export function worldHeight(base,x,z) {
  const ridge = Math.sin(.86*x+.42*z+Math.sin(.77*z));
  const crags = 1 - Math.abs(2*terrainNoise(2.6*x,2.6*z)-1);
  const detail = .28*(terrainNoise(x,z)-.5) + .09*(crags-.5) + .14*Math.sin(2*x+.7*z)*Math.cos(1.3*z)+.05*Math.sin(4.2*z+x);
  const path = Math.min(1,routeDistance(base,x,z)/.55);
  const rough = path*path*(3-2*path);
  if(base==='world-coast') {
    const shore = -x+1.2*Math.sin(.56*z)+1.1*Math.cos(.85*z);
    return .18+.17*shore+2.3*hill(x,z,-5,4,2.1,3.4)
      +1.65*hill(x,z,4,-3,1.2,2.6)+1.5*hill(x,z,5,4,1.8,1.1)+detail*rough;
  }
  if(base==='world-forest') {
    const river = z-1.5*Math.sin(.56*x)-.7*Math.cos(.84*x);
    const fork = z-2.8-.27*x-.7*Math.cos(.75*x);
    const bank = Math.min(Math.abs(river),Math.abs(fork));
    return -.08+(1-Math.exp(-2*bank*bank))*(.58+2.1*hill(x,z,-4,-4,2,3)
      +1.5*hill(x,z,4,6,2.8,2.4)+detail*rough);
  }
  const massif = 3.7*hill(x,z,-4,3,2.7,3.2)+3.3*hill(x,z,4,-3,2.4,3.7)
    +2.6*hill(x,z,5,5,3.4,2.2);
  return .32+massif*(.8+.24*(1-Math.abs(ridge)))+rough*(detail+.19*ridge*ridge+.13*massif*crags);
}
