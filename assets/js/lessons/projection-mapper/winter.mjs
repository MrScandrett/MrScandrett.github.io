// Shared scenic materials. The lesson lists authors, licenses and adaptations.
const images = new Map();
export function texture(path) {
  if (!images.has(path)) {
    const image = new Image();
    image.src = new URL('../../../' + path, import.meta.url);
    images.set(path, image);
  }
  const image = images.get(path);
  return image.complete && image.naturalWidth ? image : null;
}

const galaxy = () => texture('textures/solar-system/milky-way-1k.webp');
export const lunar = () => texture('images/lessons/seeing-light-lab/moon-nearside-lro.jpg');

export function milkyWay(c, strength, t = 0) {
  const photo = strength && galaxy();
  if (!photo) return;
  c.save();
  c.globalCompositeOperation = 'screen';
  c.globalAlpha = strength;
  c.translate(512, 242 + 12 * Math.sin(t * Math.PI / 60));
  c.rotate(-0.38);
  c.drawImage(photo, -950, -475, 1900, 950);
  c.restore();
}

export function timber(c) {
  const wood = texture('images/lessons/design3d-visuals/wood-base-color.webp');
  c.save();
  if (wood) {
    c.save();
    c.translate(342, 300);
    c.rotate(Math.PI / 2);
    c.drawImage(wood, 0, -340, 170, 340);
    c.restore();
  }
  for (let y = 300; y < 470; y += 14) {
    c.fillStyle = '#0c0716aa'; c.fillRect(342, y, 340, 3);
    c.fillStyle = '#cf996844'; c.fillRect(342, y + 3, 340, 1);
  }
  c.restore();
}

// Bake the ridges and individual boughs once for both wide and close shots.
let valley;
export function horizon(c, makeCanvas, hash) {
  if (!valley) {
    valley = makeCanvas(1024, 576);
    const g = valley.getContext('2d');
    ['#5a759e', '#354e77', '#172d51'].forEach((color, i) => {
      g.fillStyle = color;
      for (let x = 0; x < 1024; x += 2) {
        const y = 305 + i * 43 + 42 * Math.sin(x / 170 + i * 3) +
          12 * Math.sin(x / 47 + i) + 4 * Math.sin(x / 11) + hash(x) * 4;
        g.fillRect(x, y, 2, 576 - y);
        if (i && x % 6 === 0) {
          const h = i * (6 + 20 * hash(x + i));
          g.beginPath(); g.moveTo(x - h / 4, y + 8);
          g.lineTo(x, y - h); g.lineTo(x + h / 4, y + 8); g.fill();
        }
      }
    });
    for (const [x,y,h] of [[36,490,270],[102,481,182],[165,473,116],[846,482,144],[947,480,245],[1005,490,316]]) {
      g.fillStyle = '#101e36'; g.fillRect(x-4,y-h,8,h);
      for (let j = 0; j < 68; j++) {
        const side = j % 2 ? -1 : 1;
        const width = side * (0.07 + j / 68) * h * (0.14 + hash(x+j)*0.15);
        const b = y - h + j * h / 78;
        for (const snow of [false,true]) {
          g.fillStyle = snow ? '#a0bcda' : '#0a2033';
          g.beginPath(); g.moveTo(x,b-7); g.lineTo(x+width,b+h*0.095);
          g.lineTo(x,b+h*(snow ? 0.031 : 0.10)); g.fill();
        }
      }
    }
  }
  c.drawImage(valley, 0, 0);
}
