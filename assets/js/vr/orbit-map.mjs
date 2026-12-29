import { cycle } from '../rosetta3d/planet-view.mjs';

export function orbitMap(THREE, planets) {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3), new THREE.MeshBasicMaterial({ map }));
  mesh.position.set(0, 1.58, -2.1);
  const phases = planets.map((p, i) => cycle(p.year, i * .381966));
  const belt = Array.from({length: 380}, (_, i) => ({
    a: i * 2.4, au: 2.2 + (i * 73 % 379) / 345
  }));
  let mode = 0, last = -Infinity;
  const names = ['Even spacing', 'True distances', 'True diameters'];
  function dot(x, y, r, color) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  function draw(days) {
    if (days === last || (mode === 2 && last >= 0)) return;
    last = days;
    g.fillStyle = '#061025';
    g.fillRect(0, 0, 1024, 1024);
    g.textAlign = 'center';
    g.fillStyle = '#eefaff';
    g.font = 'bold 42px system-ui';
    g.fillText(names[mode], 512, 57);
    g.font = '28px system-ui';
    if (mode === 2) {
      planets.forEach((p,i) => {
        const y = 138 + i * 107;
        g.fillStyle = '#d9ecff';
        g.textAlign = 'left';
        g.fillText(p.name, 44, y+10);
        g.fillRect(240,y-10,p.km / planets[4].km * 530,20);
        g.fillText((p.km / planets[2].km).toFixed(2)+' × Earth',790,y+10);
      });
    } else {
      const scale = 415 / planets[7].au;
      const radii = planets.map((p,i) => mode ? p.au * scale : 58 + i * 51);
      g.strokeStyle = '#365774';
      for (const r of radii) {
        g.beginPath();
        g.arc(512, 512, r, 0, Math.PI*2);
        g.stroke();
      }
      for (const b of belt) {
        const a = b.a + days * 2*Math.PI / (365.25 * b.au ** 1.5);
        const r = mode ? b.au * scale : 222 + (b.au-2.2)*22;
        dot(512+r*Math.cos(a),512-r*Math.sin(a),mode ? .7 : 1.6,'#a48e77');
      }
      dot(512,512,mode ? 3 : 22,'#ffbd55');
      planets.forEach((p,i) => {
        const a = phases[i](days);
        const x = 512+radii[i]*Math.cos(a), y = 512-radii[i]*Math.sin(a);
        dot(x,y,mode && i<4 ? 1.9 : 7,p.colors[0]);
        if (mode && i<4) return;
        g.fillStyle = '#fff';
        g.fillText(p.name,Math.min(945,Math.max(79,x)),y-12);
      });
      if (mode) g.fillText('Inner planets cluster near the Sun',512,955);
    }
    g.fillStyle = '#8dddff';
    g.textAlign = 'center';
    g.fillText('Select for ' + names[(mode+1)%3].toLowerCase(),512,997);
    map.needsUpdate = true;
  }
  return { mesh, draw, next() { mode = (mode+1)%3; last = -Infinity; return names[(mode+1)%3]; } };
}
