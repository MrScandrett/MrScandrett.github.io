/* The star field and inclined galaxy are painted on demand. */
(function () {
  "use strict";

  const stage = document.querySelector(".home-atmosphere");
  if (!stage) return;

  const backdrop = stage.querySelector(".home-atmosphere-art");
  const disk = stage.querySelector(".home-galaxy-plane canvas");
  const probe = stage.querySelector(".home-atmosphere-probe");
  const root = document.documentElement;
  const TAU = Math.PI * 2;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let preferStill = readStill();
  let onScreen = !window.IntersectionObserver;
  let pending = 0;
  let backdropDirty = true;
  let palette;
  let selectedBackground;

  // Follow the background picker independently of the theme and skin.
  function sceneFor(background) {
    if (["abyss", "goldfish"].includes(background)) return "water";
    if (["orbit", "atlas", "starlight"].includes(background)) return "space";
    if (["harbor", "lavalamp", "mandelbrot", "rosewindow", "schematic"].includes(background)) return "ambient";
    return "discovery";
  }

  function readStill() {
    try { return localStorage.getItem("classroomos-reduced-motion") === "on"; }
    catch (_) { return false; }
  }

  function readPalette() {
    const registry = window.ClassroomOSThemeRegistry;
    let scene = "discovery";
    if (registry) {
      const theme = registry.get(root.dataset.theme || "day");
      let background = theme.defaultBackground;
      try {
        background = JSON.parse(localStorage.getItem("classroomos-canvas-bg"))?.[theme.id] || background;
      } catch (_) {}
      if (selectedBackground?.theme === theme.id) background = selectedBackground.bg;
      scene = sceneFor(background);
      const night = root.dataset.lighting === "night";
      const matches = registry.THEMES.filter(t => t.defaultBackground === background);
      const companion = matches.find(t => t.tone === (night ? "dark" : "light")) || matches[0] || theme;
      const [deep, mid, bright, rim] = theme.mandelSwatch;
      const [, secondary, light] = companion.mandelSwatch;
      const material = {
        notebook: "#ffedbe", illuminated: "#ffcc66", museum: "#e9cca2",
        terminal: "#71ffc1", underwater: "#5cece5", machinist: "#a7c9db",
        studio: "#ffa973", desktop: "#babfff", minimal: "#eeeeee", blocky: "#ffcf67"
      }[root.dataset.skin] || rim;
      const mix = (a, b, weight) => `color-mix(in srgb, ${a} ${weight}%, ${b})`;
      const key = mix(bright, "var(--accent, " + bright + ")", 70);
      const sky = mix(deep, "#060915", night ? 48 : 78);
      const reflection = mix(light, material, 66);
      // The logo follows the selected theme, independently of the background and skin.
      bar.style.setProperty("--wordmark-accent", mix(bright, "white", 70));
      const tones = {
        sky, cloud: mix(mid, secondary, 55),
        shade: night ? mix(sky, mid, 60) : mix(bright, rim, 55),
        s: mix(key, "white", 62), t: mix(reflection, "white", 64),
        e: mix(rim, "#fff1ca", 62), a: mix(rim, key, 58),
        m: night ? mix(secondary, material, 55) : mix(reflection, rim, 55), star: mix(reflection, "white", 32),
        ink: mix("white", rim, 92)
      };
      for (const [name, value] of Object.entries(tones)) bar.style.setProperty("--atmo-" + name, value);
    }
    bar.dataset.scene = scene;
    stage.classList.toggle("has-discovery", scene === "discovery");
    const colors = {};
    for (const name of ["s", "t", "e", "a", "m", "ink", "star", "shade"]) {
      probe.style.color = `var(--atmo-${name})`;
      colors[name] = getComputedStyle(probe).color;
    }
    return colors;
  }

  function dot(ctx, x, y, radius) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }

  function glow(ctx, x, y, radius, hue, alpha) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, hue);
    // Canvas interpolates unpremultiplied colors. Fade to the same hue
    // at near-zero alpha so soft stars never acquire a black rim on light glass.
    gradient.addColorStop(1, `color-mix(in srgb, ${hue} 0.01%, transparent)`);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function drawBackdrop() {
    const width = backdrop.clientWidth;
    const height = backdrop.clientHeight;
    if (!width || !height) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2400000 / (width * height)));
    backdrop.width = Math.max(1, Math.round(width * scale));
    backdrop.height = Math.max(1, Math.round(height * scale));
    const ctx = backdrop.getContext("2d");
    if (!ctx) return;
    ctx.scale(backdrop.width / width, backdrop.height / height);

    // The page canvas already supplies wildlife, stars or scenery. Keep the
    // prism and one quiet light source, without a second moving foreground.
    if (bar.dataset.scene !== "discovery") {
      if (bar.dataset.scene === "water") {
        ctx.globalAlpha = .18;
        glow(ctx, width * .32, -height * .22, height * 1.05, palette.t, 1);
      } else {
        drawGalaxy(width, height);
      }
      return;
    }

    // Stable points at different brightness levels leave a quiet space for the title.
    ctx.fillStyle = palette.star;
    for (let i = 1; i <= (width < 580 ? 85 : 190); i += 1) {
      const x = ((i * 0.61803398875) % 1) * width;
      const y = ((i * 0.41421356237) % 1) * height;
      const near = i % 13 === 0;
      const side = Math.abs(x / width - 0.5) > 0.23;
      ctx.globalAlpha = (near ? 0.64 : 0.14 + (i % 7) * 0.052) * (side ? 1 : 0.42);
      if (near && side) {
        glow(ctx, x, y, 10, palette.t, .48);
        ctx.fillRect(x - .35, y - 4, .7, 8);
        ctx.fillRect(x - 3, y - .35, 6, .7);
      }
      dot(ctx, x, y, near ? 1.45 : 0.44 + (i % 4) * 0.15);
    }

    drawGalaxy(width, height);
  }

  // Paint face-on once. The parent projects the rotating disc into an ellipse.
  function drawGalaxy(width, height) {
    const radius = Math.min(width * .48, height * 1.32, 425);
    const diameter = Math.ceil(radius * 2.18);
    const pixels = Math.min(1280, Math.ceil(diameter * (window.devicePixelRatio || 1)));
    disk.width = disk.height = pixels;
    disk.parentElement.style.width = diameter + "px";
    const ctx = disk.getContext("2d");
    if (!ctx) return;
    ctx.translate(pixels / 2, pixels / 2);
    ctx.scale(pixels / diameter, pixels / diameter);
    ctx.globalAlpha = 1;
    glow(ctx, 0, 0, radius * 0.88, palette.m, 0.29);
    glow(ctx, 0, 0, radius * 0.34, palette.s, 0.49);
    glow(ctx, 0, 0, radius * 0.17, palette.ink, 0.65);

    const colors = [palette.s, palette.m, palette.t];
    for (let arm = 0; arm < colors.length; arm += 1) {
      const offset = arm * TAU / colors.length;
      // Sample a cloudy arm with a narrow dust lane along its inner edge.
      let seed = 1289 + arm * 8191;
      const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      // Reuse one soft cloud per arm. Scaling this small stamp avoids
      // constructing a radial gradient for every knot in the spiral.
      const cloud = document.createElement("canvas");
      cloud.width = cloud.height = 48;
      glow(cloud.getContext("2d"), 24, 24, 24, colors[arm], 0.7);
      // Separate diffuse gas, a broken dust lane and compact star clusters.
      const dust = document.createElement("canvas");
      dust.width = dust.height = 48;
      glow(dust.getContext("2d"), 24, 24, 24, palette.shade, .94);
      for (let i = 0; i < 150; i++) {
        const u = .08 + i * .006;
        const reach = radius * (.025 + .975 * u ** 1.45);
        const angle = offset + u * TAU * .87 + .12 * Math.sin(11 * u + arm);
        const size = radius * (.055 + random() * .073);
        const stamp = (image, r, extent) => ctx.drawImage(image,
          Math.cos(angle) * r - extent, Math.sin(angle) * r - extent, extent * 2, extent * 2);
        ctx.globalAlpha = .19 * (1 - u ** 3);
        stamp(cloud, reach, size);
        ctx.globalAlpha = random() * .62;
        stamp(dust, reach * .88, size * .43);
      }
      const samples = width < 580 ? 650 : 1450;
      for (let i = 0; i < samples; i++) {
        const u = random();
        const spread = random() + random() - 1;
        const reach = radius * (0.025 + 0.975 * u ** 1.45);
        const angle = offset + u * TAU * 0.87 + spread * 0.55 + 0.12 * Math.sin(11 * u + arm);
        const x = Math.cos(angle) * reach;
        const y = Math.sin(angle) * reach;
        ctx.globalAlpha = (1 - u * 0.72) * (0.25 + random() * 0.6);
        if (i % 89 === 0 && u > .3) {
          glow(ctx, x, y, 9, palette.e, .68);
          ctx.fillStyle = palette.ink;
          dot(ctx, x, y, 1.65);
        } else if (i % 12 === 0) {
          const extent = radius * (0.04 + random() * 0.07);
          ctx.drawImage(cloud, x - extent, y - extent, extent * 2, extent * 2);
        } else {
          ctx.fillStyle = spread < -0.25 ? palette.shade : i % 4 ? colors[arm] : palette.ink;
          dot(ctx, x, y, 0.3 + random() ** 3 * 1.4);
        }
      }
    }
    ctx.globalAlpha = 1;
    glow(ctx, 0, 0, radius * .13, palette.e, .94);
    glow(ctx, 0, 0, radius * .044, palette.ink, .98);
  }

  function paint() {
    pending = 0;
    if (!onScreen || document.hidden || !stage.clientWidth) return;
    if (!palette) palette = readPalette();
    if (backdropDirty) {
      drawBackdrop();
      backdropDirty = false;
    }
  }

  function update() {
    const visible = onScreen && !document.hidden;
    const still = preferStill || reducedMotion.matches || root.hasAttribute("data-classroom-focus") || root.hasAttribute("data-classroom-presentation");
    stage.classList.toggle("is-drifting", visible && !still);
    if (visible && !pending && backdropDirty) pending = requestAnimationFrame(paint);
  }

  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    }).observe(stage);
  }

  // Size the composition above the returning visitor's card when it is present.
  const bar = stage.parentElement;
  const memory = bar.querySelector("[data-memory-continue]");
  const title = bar.querySelector("#home-title");
  const actions = bar.querySelector(".home-launch-actions");
  function resize() {
    const height = memory && !memory.hidden && memory.offsetParent === bar
      ? `${memory.offsetTop}px` : "";
    if (height !== stage.style.height) stage.style.height = height;
    // The heading block is full width. Measure the actual lettering.
    const range = document.createRange();
    range.selectNodeContents(title);
    const half = stage.clientWidth / 2;
    const box = title.getBoundingClientRect();
    const top = stage.getBoundingClientRect().top;
    const controls = actions.getBoundingClientRect();
    // Place the nucleus in the gap below the lettering, even on stacked phones.
    const center = (box.bottom + controls.top) / 2 - top;
    stage.style.setProperty("--nucleus", center + "px");
    stage.style.setProperty("--lane", (box.top + box.height / 2 - top) + "px");
    const axis = stage.getBoundingClientRect().left + half;
    const edge = Math.max(...[range, ...actions.children].map(node => {
      const bounds = node.getBoundingClientRect();
      return bounds.width ? Math.max(axis - bounds.left, bounds.right - axis) : 0;
    })) + 10;
    const room = half - edge;
    const size = Math.max(32, Math.min(195, room * .82, stage.clientHeight * .65));
    stage.classList.toggle("is-compact", room < 64);
    stage.style.setProperty("--object-size", size + "px");
    stage.style.setProperty("--launch", (edge + size * .26) + "px");
    stage.style.setProperty("--exit", (half - size * .52) + "px");
    stage.style.setProperty("--lift", Math.max(0, Math.min(46, box.top + box.height / 2 - top - size * .54, stage.clientHeight * .16)) + "px");
    backdropDirty = true;
    update();
  }

  document.fonts?.ready.then(resize);
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(resize);
    [bar, title, actions].forEach(node => observer.observe(node));
  } else window.addEventListener("resize", resize);

  function recolor() {
    palette = null;
    backdropDirty = true;
    update();
  }
  window.addEventListener("classroomos:canvasbgchange", event => {
    const bg = event.detail?.bg;
    selectedBackground = bg ? { theme: root.dataset.theme || "day", bg } : null;
    recolor();
  });
  window.addEventListener("storage", e => { if (e.key === "classroomos-canvas-bg" || e.key === null) {
      selectedBackground = null;
      recolor();
    } });
  new MutationObserver(recolor).observe(root, { attributes: true, attributeFilter: ["data-theme", "data-lighting", "data-skin"] });
  new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ["data-classroom-presentation", "data-classroom-focus"] });
  document.addEventListener("visibilitychange", update);
  reducedMotion.addEventListener("change", update);
  window.addEventListener("classroomos:reducedmotionchange", (event) => {
    preferStill = Boolean(event.detail && event.detail.reducedMotion);
    update();
  });
  window.addEventListener("storage", (event) => {
    if (event.key !== "classroomos-reduced-motion" && event.key !== null) return;
    preferStill = readStill();
    update();
  });
  resize();
})();
