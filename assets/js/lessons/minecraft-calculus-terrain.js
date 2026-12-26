// Minecraft Calculus: stacked noise waves and the terrain height map.
// Loaded by lessons/mathematics/advanced-and-calculus/minecraft-calculus-terrain.html
(() => {
  // ---- Shared value-noise generator (deterministic, seeded) ----
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s ^= s << 13; s >>>= 0;
      s ^= s >>> 17;
      s ^= s << 5; s >>>= 0;
      return (s >>> 0) / 4294967296;
    };
  }

  function makeLattice1D(size, seed) {
    const rng = makeRng(seed);
    const vals = new Array(size + 1);
    for (let i = 0; i <= size; i += 1) vals[i] = rng() * 2 - 1;
    return vals;
  }

  function smooth(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function noise1D(lattice, x) {
    const i0 = Math.floor(x);
    const t = smooth(x - i0);
    const i1 = i0 + 1;
    const a = lattice[((i0 % (lattice.length - 1)) + (lattice.length - 1)) % (lattice.length - 1)];
    const b = lattice[((i1 % (lattice.length - 1)) + (lattice.length - 1)) % (lattice.length - 1)];
    return lerp(a, b, t);
  }

  function makeLattice2D(size, seed) {
    const rng = makeRng(seed);
    const vals = [];
    for (let y = 0; y <= size; y += 1) {
      const row = new Array(size + 1);
      for (let x = 0; x <= size; x += 1) row[x] = rng() * 2 - 1;
      vals.push(row);
    }
    return vals;
  }

  function noise2D(lattice, x, y) {
    const size = lattice.length - 1;
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const tx = smooth(x - x0), ty = smooth(y - y0);
    const wrap = (v) => ((v % size) + size) % size;
    const g = (xx, yy) => lattice[wrap(yy)][wrap(xx)];
    const n00 = g(x0, y0), n10 = g(x0 + 1, y0), n01 = g(x0, y0 + 1), n11 = g(x0 + 1, y0 + 1);
    return lerp(lerp(n00, n10, tx), lerp(n01, n11, tx), ty);
  }

  function fbm2D(lattices, x, y, octaves, roughness) {
    let total = 0, amp = 1, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i += 1) {
      total += amp * noise2D(lattices[i], x * freq, y * freq);
      norm += amp;
      amp *= roughness;
      freq *= 2;
    }
    return total / norm;
  }

  // ==================== MISSION 2: Wave-stacking cross-section ====================
  (() => {
    const canvas = document.getElementById('wave-canvas');
    const ctx = canvas.getContext('2d');
    const octaveSlider = document.getElementById('octave-slider');
    const roughnessSlider = document.getElementById('roughness-slider');
    const octaveValue = document.getElementById('octave-value');
    const roughnessValue = document.getElementById('roughness-value');
    const readout = document.getElementById('octave-readout');
    const W = canvas.width, H = canvas.height;
    const NUM_LATTICES = 6;
    let seed = 1337;
    let lattices1D = [];
    const buildLattices = () => {
      lattices1D = [];
      for (let i = 0; i < NUM_LATTICES; i += 1) lattices1D.push(makeLattice1D(64, seed + i * 97));
    };
    buildLattices();

    const colors = ['#5ec8f2', '#b98bff', '#e8c374', '#ff8a7a', '#a6e35a', '#eafff0'];

    const draw = () => {
      const octaves = parseInt(octaveSlider.value, 10);
      const roughness = parseFloat(roughnessSlider.value);
      octaveValue.textContent = octaves;
      roughnessValue.textContent = roughness.toFixed(2);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#071008';
      ctx.fillRect(0, 0, W, H);

      const samples = 260;
      const heights = new Array(samples);
      let amp = 1, freq = 1, norm = 0;
      // draw faint individual octaves first
      for (let o = 0; o < octaves; o += 1) {
        ctx.beginPath();
        for (let i = 0; i < samples; i += 1) {
          const x = i / samples * 8;
          const v = noise1D(lattices1D[o], x * freq) * amp;
          const px = i / samples * W;
          const py = H / 2 - v * 60;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = colors[o % colors.length];
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        amp *= roughness;
        freq *= 2;
      }
      ctx.globalAlpha = 1;

      // combined sum
      amp = 1; freq = 1; norm = 0;
      for (let o = 0; o < octaves; o += 1) { norm += amp; amp *= roughness; }
      for (let i = 0; i < samples; i += 1) {
        const x = i / samples * 8;
        let total = 0, a = 1, f = 1;
        for (let o = 0; o < octaves; o += 1) {
          total += noise1D(lattices1D[o], x * f) * a;
          a *= roughness; f *= 2;
        }
        heights[i] = total / norm;
      }
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i < samples; i += 1) {
        const px = i / samples * W;
        const py = H / 2 - heights[i] * 90;
        ctx.lineTo(px, py);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, 'rgba(126,224,129,.5)');
      grad.addColorStop(1, 'rgba(126,224,129,.05)');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#7ee081';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < samples; i += 1) {
        const px = i / samples * W;
        const py = H / 2 - heights[i] * 90;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();

      readout.innerHTML = octaves === 1
        ? '<strong>1 octave:</strong> a single smooth wave — realistic frequency, but no fine detail.'
        : `<strong>${octaves} octaves:</strong> waves 2, 3, 4… run at double the frequency and ${(roughness * 100).toFixed(0)}% of the amplitude of the one before, so each new layer adds smaller bumps without changing the big shape underneath.`;
    };

    octaveSlider.addEventListener('input', draw);
    roughnessSlider.addEventListener('input', draw);
    document.getElementById('wave-reseed').addEventListener('click', () => {
      seed = Math.floor(Math.random() * 1e6);
      buildLattices();
      draw();
    });
    draw();
  })();

  // ==================== MISSION 3: Terrain heightmap + gradient ====================
  const terrainState = { seed: 2024, lattices: [], grid: 64, octaves: 4, roughness: 0.5 };
  function buildTerrainLattices(state) {
    state.lattices = [];
    for (let i = 0; i < 5; i += 1) state.lattices.push(makeLattice2D(16, state.seed + i * 131));
  }
  buildTerrainLattices(terrainState);

  function heightAt(state, x, y) {
    // x, y in [0, gridScale)
    return fbm2D(state.lattices, x, y, state.octaves, state.roughness);
  }

  function renderHeightmap(ctx, state, W, H, res) {
    const scale = 4; // how many noise units the canvas spans
    const img = ctx.createImageData(res, res);
    const heights = new Float32Array(res * res);
    let minH = Infinity, maxH = -Infinity;
    for (let j = 0; j < res; j += 1) {
      for (let i = 0; i < res; i += 1) {
        const h = heightAt(state, (i / res) * scale, (j / res) * scale);
        heights[j * res + i] = h;
        if (h < minH) minH = h;
        if (h > maxH) maxH = h;
      }
    }
    for (let j = 0; j < res; j += 1) {
      for (let i = 0; i < res; i += 1) {
        const h = (heights[j * res + i] - minH) / (maxH - minH || 1);
        const idx = (j * res + i) * 4;
        let r, g, b;
        if (h < 0.35) { // water/sand low ground
          const t = h / 0.35;
          r = lerp(30, 232, t); g = lerp(70, 195, t); b = lerp(110, 116, t);
        } else if (h < 0.75) { // grass
          const t = (h - 0.35) / 0.4;
          r = lerp(90, 60, t); g = lerp(180, 140, t); b = lerp(90, 60, t);
        } else { // stone/snow peaks
          const t = (h - 0.75) / 0.25;
          r = lerp(140, 240, t); g = lerp(150, 245, t); b = lerp(150, 250, t);
        }
        img.data[idx] = r; img.data[idx + 1] = g; img.data[idx + 2] = b; img.data[idx + 3] = 255;
      }
    }
    const off = document.createElement('canvas');
    off.width = res; off.height = res;
    off.getContext('2d').putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, 0, 0, res, res, 0, 0, W, H);
    return { minH, maxH, scale };
  }

  (() => {
    const canvas = document.getElementById('terrain-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, res = 130;
    const readout = document.getElementById('terrain-readout');
    const mathEl = document.getElementById('terrain-math');
    let mapInfo = null;

    const redraw = () => { mapInfo = renderHeightmap(ctx, terrainState, W, H, res); };
    redraw();

    const toNoiseCoords = (px, py) => {
      const scale = mapInfo.scale;
      return { x: (px / W) * scale, y: (py / H) * scale };
    };

    const showGradient = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const px = (clientX - rect.left) / rect.width * W;
      const py = (clientY - rect.top) / rect.height * H;
      const { x, y } = toNoiseCoords(px, py);
      const h = 0.02;
      const f = heightAt(terrainState, x, y);
      const fx1 = heightAt(terrainState, x + h, y);
      const fy1 = heightAt(terrainState, x, y + h);
      const dfdx = (fx1 - f) / h;
      const dfdy = (fy1 - f) / h;
      const mag = Math.sqrt(dfdx * dfdx + dfdy * dfdy) || 1e-6;
      const arrowLen = Math.min(60, mag * 260);
      const dirX = dfdx / mag, dirY = dfdy / mag;

      redraw();
      // point marker
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#eafff0';
      ctx.fill();
      ctx.strokeStyle = '#0a1710';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // gradient arrow (uphill, dirX/dirY) drawn in gold; steepest descent is the opposite
      const ex = px + dirX * arrowLen;
      const ey = py + dirY * arrowLen;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = '#e8c374';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
      const angle = Math.atan2(ey - py, ex - px);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - 10 * Math.cos(angle - 0.4), ey - 10 * Math.sin(angle - 0.4));
      ctx.lineTo(ex - 10 * Math.cos(angle + 0.4), ey - 10 * Math.sin(angle + 0.4));
      ctx.closePath();
      ctx.fillStyle = '#e8c374';
      ctx.fill();

      readout.innerHTML = `Height at this point: <strong>${f.toFixed(3)}</strong> · slope magnitude |∇f| ≈ <strong>${mag.toFixed(3)}</strong><span class="math" id="terrain-math">∂f/∂x ≈ ${dfdx.toFixed(3)}, ∂f/∂y ≈ ${dfdy.toFixed(3)} — gold arrow = ∇f (uphill)</span>`;
    };

    canvas.addEventListener('mousemove', (e) => showGradient(e.clientX, e.clientY));
    canvas.addEventListener('touchmove', (e) => {
      if (e.touches[0]) { showGradient(e.touches[0].clientX, e.touches[0].clientY); e.preventDefault(); }
    }, { passive: false });
    canvas.addEventListener('mouseleave', redraw);

    document.getElementById('terrain-reseed').addEventListener('click', () => {
      terrainState.seed = Math.floor(Math.random() * 1e6);
      buildTerrainLattices(terrainState);
      redraw();
      readout.innerHTML = 'New terrain generated. Move your pointer over the map to sample the height function again.<span class="math" id="terrain-math">f(x, y) = ?</span>';
    });
  })();

  // ==================== MISSION 4: Water flow via steepest descent ====================
  (() => {
    const waterState = { seed: 555, lattices: [], octaves: 4, roughness: 0.5 };
    buildTerrainLattices(waterState);
    const canvas = document.getElementById('water-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, res = 130;
    let mapInfo = null;
    let droplets = 0, pooled = 0;
    const trails = []; // arrays of {px,py}

    const redraw = () => {
      mapInfo = renderHeightmap(ctx, waterState, W, H, res);
      trails.forEach((trail) => {
        ctx.beginPath();
        trail.points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.px, p.py); else ctx.lineTo(p.px, p.py); });
        ctx.strokeStyle = 'rgba(94,200,242,.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
        const last = trail.points[trail.points.length - 1];
        ctx.beginPath();
        ctx.arc(last.px, last.py, trail.pooled ? 6 : 4, 0, Math.PI * 2);
        ctx.fillStyle = trail.pooled ? '#5ec8f2' : '#eafff0';
        ctx.fill();
      });
    };
    redraw();

    document.getElementById('water-clear').addEventListener('click', () => {
      trails.length = 0; droplets = 0; pooled = 0;
      document.getElementById('droplet-count').textContent = '0';
      document.getElementById('pooled-count').textContent = '0';
      document.getElementById('water-readout').textContent = 'Click anywhere on the terrain to drop water. It will step toward the steepest downhill neighbor until it reaches a local minimum (a lake bed) or the edge of the map.';
      redraw();
    });
    document.getElementById('water-reseed').addEventListener('click', () => {
      waterState.seed = Math.floor(Math.random() * 1e6);
      buildTerrainLattices(waterState);
      trails.length = 0; droplets = 0; pooled = 0;
      document.getElementById('droplet-count').textContent = '0';
      document.getElementById('pooled-count').textContent = '0';
      redraw();
    });

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width * W;
      const py = (e.clientY - rect.top) / rect.height * H;
      const scale = mapInfo.scale;
      let x = px / W * scale;
      let y = py / H * scale;
      const points = [{ px, py }];
      const step = 0.03;
      const h = 0.02;
      let exitReason = 'stuck';
      for (let i = 0; i < 400; i += 1) {
        const f = heightAt(waterState, x, y);
        const fx1 = heightAt(waterState, x + h, y);
        const fy1 = heightAt(waterState, x, y + h);
        const dfdx = (fx1 - f) / h;
        const dfdy = (fy1 - f) / h;
        const mag = Math.sqrt(dfdx * dfdx + dfdy * dfdy);
        if (mag < 0.03) { exitReason = 'pooled'; break; }
        x -= (dfdx / mag) * step;
        y -= (dfdy / mag) * step;
        if (x < 0 || x >= scale || y < 0 || y >= scale) { exitReason = 'edge'; break; }
        points.push({ px: (x / scale) * W, py: (y / scale) * H });
      }
      const isPooled = exitReason === 'pooled';
      droplets += 1;
      if (isPooled) pooled += 1;
      trails.push({ points, pooled: isPooled });
      document.getElementById('droplet-count').textContent = droplets;
      document.getElementById('pooled-count').textContent = pooled;
      const messages = {
        pooled: `Droplet ${droplets}: rolled downhill in <strong>${points.length}</strong> steps and settled — the slope near this point dropped below our threshold, meaning it found a local minimum (a basin).`,
        edge: `Droplet ${droplets}: rolled downhill in <strong>${points.length}</strong> steps and ran off the edge of the map, still following −∇f the entire way.`,
        stuck: `Droplet ${droplets}: rolled for <strong>${points.length}</strong> steps in a very shallow, nearly-flat dip — it kept nudging back and forth without ever fully settling, a reminder that steepest descent can wobble where the slope is almost zero.`
      };
      document.getElementById('water-readout').innerHTML = messages[exitReason];
      redraw();
    });
  })();
})();
