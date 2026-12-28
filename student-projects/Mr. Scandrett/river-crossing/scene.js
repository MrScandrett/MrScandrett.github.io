// The living part of the stage: light on the water, the boat's wake, fireflies at dusk and petals at the finish.
// It draws only while the stage is on screen, and not at all for people who ask for less motion.
export function startScene(canvas, stage, boat) {
  const ctx = canvas.getContext?.("2d");
  if (!ctx || !window.IntersectionObserver || matchMedia("(prefers-reduced-motion: reduce)").matches) return { splash() {}, party() {}, clear() {} };
  const glints = Array.from({ length: 80 }, (_, i) => ({ x: (i * 0.618) % 1, y: ((i * 0.377) % 1) ** 0.8, speed: 0.3 + (i % 5) * 0.12, phase: i * 1.7 }));
  const flies = Array.from({ length: 16 }, (_, i) => ({ x: i % 2 ? 0.05 + (i * 0.031) % 0.22 : 0.74 + (i * 0.043) % 0.22, y: 0.3 + (i * 0.071) % 0.25, phase: i * 2.3 }));
  let drops = [], frame = 0, last = 0, clock = 0, width = 0, height = 0, wake = 0, boatX = 0;

  function measure() {
    const ratio = Math.min(2, devicePixelRatio || 1);
    width = stage.clientWidth; height = stage.clientHeight;
    canvas.width = width * ratio; canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; clock += dt;
    ctx.clearRect(0, 0, width, height);
    const narrow = width < 620, left = width * (narrow ? 0.41 : 0.25), right = width * (narrow ? 0.57 : 0.73), top = height * 0.52, deep = height * 0.4, dusk = Number(stage.style.getPropertyValue("--dusk")) || 0;
    ctx.lineCap = "round";
    for (const g of glints) {   // nearer water has longer, brighter streaks
      const y = top + g.y * deep, reach = (6 + g.y * 26) * (0.7 + 0.3 * Math.sin(clock * g.speed + g.phase)), x = left + ((g.x + clock * 0.012 * g.speed) % 1) * (right - left);
      const glow = Math.max(0, Math.sin(clock * g.speed * 2 + g.phase)) * (0.2 + g.y * 0.3);
      if (glow < 0.02) continue;
      ctx.strokeStyle = dusk > 0.35 ? `rgba(170,200,255,${glow})` : `rgba(255,236,190,${glow})`; ctx.lineWidth = 1 + g.y * 1.5;
      ctx.beginPath(); ctx.moveTo(x - reach / 2, y); ctx.quadraticCurveTo(x, y + 2 * Math.sin(clock + g.phase), x + reach / 2, y); ctx.stroke();
    }
    const box = boat.getBoundingClientRect(), at = stage.getBoundingClientRect(), x = box.left - at.left + box.width / 2, move = x - boatX; boatX = x;
    const sailing = boat.classList.contains("sailing"); wake += ((sailing ? 1 : 0) - wake) * Math.min(1, dt * 3);
    const line = box.bottom - at.top + box.width * 0.13;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const spread = (clock * 0.4 + i / 4) % 1;
      ctx.strokeStyle = `rgba(230,250,255,${(1 - spread) * (0.16 + wake * 0.4)})`;
      ctx.beginPath(); ctx.ellipse(x, line, box.width * (0.42 + spread * (0.12 + wake * 0.2)), 4 + spread * 9, 0, 0, 7); ctx.stroke();
    }
    if (sailing && Math.abs(move) > 0.5 && Math.random() < 0.5) spray(x - Math.sign(move) * box.width * 0.45, line, 1, 50);
    if (dusk > 0.3) for (const f of flies) {
      const lit = Math.max(0, Math.sin(clock * 0.9 + f.phase)) * Math.min(1, (dusk - 0.3) * 3), fx = (f.x + Math.sin(clock * 0.3 + f.phase) * 0.012) * width, fy = (f.y + Math.sin(clock * 0.5 + f.phase * 2) * 0.02) * height;
      ctx.fillStyle = `rgba(255,232,120,${lit * 0.25})`; ctx.beginPath(); ctx.arc(fx, fy, 6, 0, 7); ctx.fill();
      ctx.fillStyle = `rgba(255,246,190,${lit})`; ctx.beginPath(); ctx.arc(fx, fy, 1.8, 0, 7); ctx.fill();
    }
    drops = drops.filter((d) => (d.life -= dt) > 0 && d.y < height);
    for (const d of drops) {
      d.vy += d.fall * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      ctx.globalAlpha = Math.min(1, d.life * 2); ctx.fillStyle = d.color;
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.size, d.size * (d.petal ? 0.5 : 1), d.petal ? clock * 2 + d.x : 0, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function spray(x, y, count, power) {
    for (let i = 0; i < count; i++) drops.push({ x: x + (Math.random() - 0.5) * 16, y, vx: (Math.random() - 0.5) * power * 1.4, vy: -power * (0.6 + Math.random()), fall: 320, life: 0.8, size: 1.2 + Math.random() * 1.8, color: "#e4f8ff" });
  }
  new ResizeObserver(measure).observe(stage);
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) { measure(); last = performance.now(); frame = requestAnimationFrame(draw); }
  }).observe(stage);
  return {
    clear() { drops = []; },
    splash() { const box = boat.getBoundingClientRect(), at = stage.getBoundingClientRect(); for (const side of [0.06, 0.94]) spray(box.left - at.left + box.width * side, box.bottom - at.top + 8, 12, 110); },
    party() { for (let i = 0; i < 90; i++) drops.push({ x: Math.random() * width, y: height * (0.06 - Math.random() * 0.5), vx: (Math.random() - 0.5) * 40, vy: 40 + Math.random() * 50, fall: 8, life: 7, size: 3 + Math.random() * 3, petal: true, color: ["#ffd76e", "#ff9c8a", "#fff1c9", "#a8e6a1"][i % 4] }); },
  };
}
