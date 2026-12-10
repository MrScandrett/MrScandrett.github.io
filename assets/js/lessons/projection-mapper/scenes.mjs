// One turn of the show clock. Each layer travels an integer number of tiles
// per turn, so time, horizontal position and vertical position all wrap.
const LOOP = 120;
const TAU = 2 * Math.PI;
const wrap = x => x - Math.floor(x);
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);
const materials = new Map();

function material(name) {
  if (!materials.has(name)) {
    const image = new Image();
    image.src = new URL('../../../images/projection-scenes/' + name + '-tile.webp', import.meta.url);
    materials.set(name, image);
  }
  return materials.get(name);
}

function scene(name, label, icon, draw, params) {
  return { label, icon, group: 'Scenes', fps: 30, params, draw(ctx, w, h, time, p, st) {
    const image = material(name);
    const phase = wrap(time / LOOP);
    ctx.save();
    if (image.complete && image.naturalWidth) {
      st.pattern ||= ctx.createPattern(image, 'repeat');
    }
    ctx.fillStyle = '#101823';
    ctx.fillRect(0, 0, w, h);
    draw(ctx, w, h, phase, p, st, image);
    ctx.restore();
  } };
}

// Paint a continuous sample of a periodic material, including the partial
// tiles at its boundaries. Height-dependent wind shears the cloud layers.
function texture(ctx, w, h, phase, st, image, travel = 0, shear = 0) {
  if (!st.pattern) return;
  const rows = shear ? 36 : 1;
  ctx.save();
  ctx.scale(w / image.width, h / image.height);
  ctx.fillStyle = st.pattern;
  for (let i = 0; i < rows; i++) {
    const v = i / rows;
    const dx = image.width * (travel * phase + shear * Math.sin(TAU * (v + phase)));
    const y = v * image.height;
    ctx.translate(dx, 0);
    ctx.fillRect(-dx, y, image.width, image.height / rows + 0.5);
    ctx.translate(-dx, 0);
  }
  ctx.restore();
}

function randomSequence(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

// A repeating band-limited turbulence map. Build the octaves once and sample
// them with bilinear filtering so slow drift remains smooth at rehearsal speed.
const SIZE = 256;
const turbulence = new Float32Array(SIZE * SIZE);
const random = randomSequence(48271);
for (const cells of [4, 8, 16, 32, 64]) {
  const grid = Float32Array.from({ length: cells * cells }, random);
  const at = (x, y) => grid[(y % cells) * cells + x % cells];
  for (let y = 0; y < SIZE; y++) {
    const v = y * cells / SIZE, iy = Math.floor(v), fy = smooth(v - iy);
    for (let x = 0; x < SIZE; x++) {
      const u = x * cells / SIZE, ix = Math.floor(u), fx = smooth(u - ix);
      const a = at(ix, iy), b = at(ix, iy + 1);
      const top = a + fx * (at(ix + 1, iy) - a);
      const bottom = b + fx * (at(ix + 1, iy + 1) - b);
      turbulence[y * SIZE + x] += (top + fy * (bottom - top)) * (2 / cells) / 0.96875;
    }
  }
}

export function noise(u, v) {
  const x = wrap(u) * SIZE, y = wrap(v) * SIZE;
  const ix = Math.floor(x), iy = Math.floor(y);
  const next = (ix + 1) & 255, row = iy * SIZE, below = ((iy + 1) & 255) * SIZE;
  const fx = x - ix, fy = y - iy;
  const a = turbulence[row + ix] * (1 - fx) + turbulence[row + next] * fx;
  const b = turbulence[below + ix] * (1 - fx) + turbulence[below + next] * fx;
  return a + (b - a) * fy;
}

// Only the moving light and atmosphere are rasterized at reduced resolution.
// The photographic grain and the near particles are drawn at source resolution.
function field(ctx, w, h, st, sample) {
  if (!st.field) {
    const canvas = ctx.canvas.ownerDocument?.createElement('canvas') ?? new OffscreenCanvas(256, 144);
    // One wrapped texel outside each edge keeps bilinear upscaling seamless.
    canvas.width = 258;
    canvas.height = 146;
    st.field = canvas.getContext('2d');
    st.pixels = st.field.createImageData(canvas.width, canvas.height);
  }
  const {width, height, data} = st.pixels;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) sample(wrap((x - 0.5) / (width - 2)), wrap((y - 0.5) / (height - 2)), data, i);
  }
  st.field.putImageData(st.pixels, 0, 0);
  const dx = w / (width - 2), dy = h / (height - 2);
  ctx.drawImage(st.field.canvas, -dx, -dy, w + 2 * dx, h + 2 * dy);
}

function sky(kind) {
  return (ctx, w, h, phase, p, st, image) => {
    const night = kind === 'night', sunset = kind === 'sunset';
    texture(ctx, w, h, phase, st, image, night ? 0 : 1, night ? 0 : 0.036);
    field(ctx, w, h, st, (u, v, d, i) => {
      const curl = noise(u - phase, v);
      const cloud = noise(u - 2 * phase + 0.24 * curl, v + 0.19 * curl);
      const edge = noise(u - 2 * phase + 0.24 * curl + 0.035, v + 0.19 * curl - 0.025) - cloud;
      const light = clamp(0.52 + 4 * edge);
      d[i] = night ? 52 : (sunset ? 118 : 108) + 126 * light;
      d[i+1] = night ? 66 : (sunset ? 67 : 141) + 99 * light;
      d[i+2] = night ? 92 : (sunset ? 78 : 170) + 82 * light;
      d[i+3] = 220 * smooth(clamp((cloud - 0.35) * 3));
    });
    if (night) {
      motes(ctx, w, h, phase, st, 'stars');
      if (p.moon) {
        const x = w * 0.78, y = h * 0.25, r = h * 0.025;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
        glow.addColorStop(0, '#fffcdf'); glow.addColorStop(0.24, '#e3e4ce');
        glow.addColorStop(0.26, '#bcd6ff40'); glow.addColorStop(1, '#bcd6ff00');
        ctx.fillStyle = glow; ctx.fillRect(x-r*4, y-r*4, r*8, r*8);
      }
    }
  };
}

function motes(ctx, w, h, phase, st, kind) {
  if (!st.motes) {
    const rand = randomSequence(104729);
    st.motes = Array.from({length: 220}, () => ({x: rand(), y: rand(), depth: rand(), offset: rand()}));
  }
  const snow = kind === 'snow', stars = kind === 'stars', sparks = kind === 'sparks';
  const count = sparks ? 38 : stars ? 110 : 220;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const a = st.motes[i], depth = 0.18 + a.depth ** 2;
    const cycles = Math.round(depth * (snow ? 11 : sparks ? 24 : 96));
    const age = wrap(a.y + phase * cycles);
    const sway = Math.sin(TAU * (phase * (3 + i % 7) + a.offset));
    let u = a.x, v = a.y;
    let alpha = depth * (snow ? 0.76 : 0.38);
    if (stars) alpha *= 0.75 + 0.25 * sway;
    else if (sparks) {
      u += 0.018 * sway;
      v = 0.78 - age * 0.56;
      alpha = Math.sin(Math.PI * age) * 0.75;
    } else {
      u += phase * Math.max(1, Math.round(cycles * 0.12)) + (snow ? sway * depth * 0.019 : 0);
      v = age;
    }
    const x = wrap(u) * w, y = wrap(v) * h;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = sparks ? '#ffc16b' : '#e6efff';
    ctx.strokeStyle = '#c4daed'; ctx.lineWidth = 0.6 + depth;
    // Duplicate just the strokes that straddle a tile boundary.
    const mx = x < 18 ? w : x > w - 18 ? -w : 0;
    const my = y < 18 ? h : y > h - 18 ? -h : 0;
    ctx.beginPath();
    for (let j = 0; j < (mx ? 2 : 1); j++) for (let k = 0; k < (my ? 2 : 1); k++) {
      const px = x + j * mx, py = y + k * my;
      if (kind === 'rain') {
        ctx.moveTo(px, py); ctx.lineTo(px + 2.6 * depth, py + 14 * depth);
      } else {
        const r = 0.4 + depth * (snow ? 2 : 0.8);
        ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, TAU);
      }
    }
    if (kind === 'rain') ctx.stroke(); else ctx.fill();
  }
  ctx.restore();
}

function weather(kind) {
  return (ctx, w, h, phase, p, st, image) => {
    texture(ctx, w, h, phase, st, image, 1, 0.025);
    const snow = kind === 'snow';
    const flash = kind === 'storm' ? Math.max(0, Math.cos(TAU * (phase * 13 + 0.5))) ** 64 : 0;
    field(ctx, w, h, st, (u, v, d, i) => {
      const mist = noise(u - phase * 3 + 0.15 * noise(u, v + phase), v);
      const light = flash * smooth(mist) * 120;
      d[i] = (snow ? 112 : 14) + mist * 34 + light;
      d[i+1] = (snow ? 136 : 29) + mist * 35 + light;
      d[i+2] = (snow ? 158 : 41) + mist * 38 + light;
      d[i+3] = (kind === 'storm' ? 186 : 104) + mist * 58;
    });
    motes(ctx, w, h, phase, st, snow ? 'snow' : 'rain');
  };
}

function fire(ctx, w, h, phase, p, st, image) {
  texture(ctx, w, h, phase, st, image);
  field(ctx, w, h, st, (u, v, d, i) => {
    const curl = noise(2*u, v + phase*5);
    const fuel = noise(3*u + curl*0.67, v + phase*13 + curl*0.26);
    const root = 0.76 + 0.09 * noise(u, phase);
    const height = root - v;
    const heat = clamp((fuel - 0.26) * 2.8 - height * 2.4) * smooth(clamp(height * 18));
    const bed = smooth(clamp(1 - Math.abs(v - 0.79) / 0.17));
    d[i] = 11 + 255 * smooth(clamp(heat*1.9));
    d[i+1] = 8 + 236 * heat ** 1.5;
    d[i+2] = 7 + 118 * heat ** 3;
    d[i+3] = 255 * (1 - bed * (1 - heat) * 0.94);
  });
  motes(ctx, w, h, phase, st, 'sparks');
}

function water(ctx, w, h, phase, p, st, image) {
  texture(ctx, w, h, phase, st, image, 0, 0.012);
  field(ctx, w, h, st, (u, v, d, i) => {
    const swell = noise(u + phase, v - phase);
    const wave = noise(3*u + 0.4*swell - phase, 2*v + phase*2);
    const cross = noise(2*u - phase, 2*v + 0.38*wave);
    const focus = Math.max(0, 1 - Math.abs(wave - cross) * 12) ** 2;
    d[i] = 12 + 176 * focus; d[i+1] = 96 + 144 * focus; d[i+2] = 114 + 123 * focus;
    d[i+3] = 89 + 115 * focus;
  });
}

function wall(windowLight) {
  return (ctx, w, h, phase, p, st, image) => {
    texture(ctx, w, h, phase, st, image);
    if (!windowLight && p.color !== '#8a3b26') {
      ctx.globalCompositeOperation = 'color'; ctx.fillStyle = p.color; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    }
    field(ctx, w, h, st, (u, v, d, i) => {
      const shade = noise(u - phase, v + 0.2 * noise(u, v - phase));
      if (windowLight) {
        const sway = 0.013 * Math.sin(TAU * phase * 5);
        const paneX = Math.abs(Math.sin(TAU * (2*u + v + sway)));
        const paneY = Math.abs(Math.sin(TAU * (v - sway)));
        const beam = smooth(clamp(paneX * 8)) * smooth(clamp(paneY * 9)) * shade ** 2;
        d[i] = 15 + 165 * beam; d[i+1] = 21 + 184 * beam; d[i+2] = 34 + 206 * beam; d[i+3] = 145;
      } else {
        d[i] = 30; d[i+1] = 19; d[i+2] = 14; d[i+3] = 118 * shade;
      }
    });
  };
}

export const scenicLooks = {
  nightsky: scene('nightsky', 'Night sky', '☾', sky('night'), [{key:'moon', label:'Moon in the sky (0 off, 1 on)', type:'range', min:0, max:1, step:1, def:0}]),
  sunset: scene('sunset', 'Sunset clouds', '☀', sky('sunset')),
  clouds: scene('clouds', 'Day sky', '☁', sky('day')),
  rain: scene('rain', 'Rain', '☔', weather('rain')),
  snow: scene('rain', 'Snow', '❄', weather('snow')),
  fire: scene('fire', 'Fire', '🔥', fire),
  water: scene('water', 'Water light', '≈', water),
  bricks: scene('bricks', 'Brick wall', '▦', wall(false), [{key:'color', label:'Brick color', type:'color', def:'#8a3b26'}]),
  window: scene('window', 'Moonlit window', '⊞', wall(true)),
  lightning: scene('rain', 'Storm', '⚡', weather('storm')),
};
