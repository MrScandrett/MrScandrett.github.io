// Periodic material tiles. Bake once at setup, then let mipmaps filter distant detail.
export function surfaceMap(T, kind, size = 128) {
  const data = new Uint8Array(size * size * 4);
  const tau = Math.PI * 2;
  let seed = 947;
  const grain = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const u = x/size, v = y/size;
    const a = tau*u, b = tau*v;
    let value;
    if (kind === 'oak') {
      const bend = Math.sin(a + .6*Math.sin(b)) + .32*Math.sin(3*a+b);
      const fibre = 9*b + 1.6*bend + .45*Math.sin(2*b+a);
      value = 234 + 9*Math.sin(fibre) + 5*Math.sin(3*fibre) + 12*grain();
      if (Math.sin(fibre) < -.91) value -= 15;
    } else if (kind === 'stone') {
      const wave = Math.sin(a + 2*b + .6*Math.sin(2*a-b) + .14*Math.sin(7*a+3*b));
      value = 242 + 6*wave + 7*grain() - 24*Math.exp(-Math.abs(wave)*18);
      if (x===0 || y===0 || x===size/2 || y===size/2) value *= .78;
    } else {
      // Deck plates with inset guide strips and a dashed centre line.
      const edge = Math.min(u,1-u);
      value = 42 + 8*grain();
      if (edge<.085 || v<.025) value = 24;
      if (edge>.035 && edge<.055) value = 196;
      if (Math.abs(u-.5)<.012 && v>.38 && v<.62) value = 134;
      if (Math.abs(edge-.13)<.015 && Math.abs(Math.min(v,1-v)-.09)<.015) value = 95;
    }
    const i = (y*size+x)*4;
    const c = Math.min(255,Math.round(value));
    data[i] = kind==='deck' ? c*.56 : c;
    data[i+1] = kind==='deck' ? c*.84 : c;
    data[i+2] = c;
    data[i+3] = 255;
  }
  const map = new T.DataTexture(data,size,size);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 2;
  map.needsUpdate = true;
  return map;
}
