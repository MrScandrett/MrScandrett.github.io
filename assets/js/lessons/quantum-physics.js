    (function () {
      const thetaSlider = document.getElementById("thetaSlider");
      const phiSlider = document.getElementById("phiSlider");
      const thetaValue = document.getElementById("thetaValue");
      const phiValue = document.getElementById("phiValue");
      const stateVector = document.getElementById("stateVector");
      const blochCoords = document.getElementById("blochCoords");
      const probZero = document.getElementById("probZero");
      const probOne = document.getElementById("probOne");
      const probZeroBar = document.getElementById("probZeroBar");
      const probOneBar = document.getElementById("probOneBar");
      const measureStatus = document.getElementById("measureStatus");
      const canvas = document.getElementById("blochCanvas");
      const ctx = canvas.getContext("2d");

      const state = { theta: Math.PI / 2, phi: 0 };

      function complex(re, im) { return { re, im }; }
      function toComplex(value) { return typeof value === "number" ? complex(value, 0) : value; }
      function cis(angle) { return complex(Math.cos(angle), Math.sin(angle)); }
      function add(a, b) { return complex(a.re + b.re, a.im + b.im); }
      function mul(a, b) { return complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
      function magnitudeSquared(a) { return a.re * a.re + a.im * a.im; }
      function normalizeState(alpha, beta) {
        const norm = Math.sqrt(magnitudeSquared(alpha) + magnitudeSquared(beta)) || 1;
        return [complex(alpha.re / norm, alpha.im / norm), complex(beta.re / norm, beta.im / norm)];
      }
      function stateFromAngles(theta, phi) {
        const alpha = complex(Math.cos(theta / 2), 0);
        const beta = mul(cis(phi), complex(Math.sin(theta / 2), 0));
        return [alpha, beta];
      }
      function anglesFromState(alpha, beta) {
        const p1 = Math.min(1, Math.max(0, magnitudeSquared(beta)));
        const theta = 2 * Math.asin(Math.sqrt(p1));
        const phaseAlpha = Math.atan2(alpha.im, alpha.re);
        const phaseBeta = Math.atan2(beta.im, beta.re);
        let phi = phaseBeta - phaseAlpha;
        while (phi < 0) phi += Math.PI * 2;
        while (phi >= Math.PI * 2) phi -= Math.PI * 2;
        return { theta, phi };
      }
      function formatPercent(value) { return (value * 100).toFixed(1) + "%"; }
      function formatSigned(value) { return (value >= 0 ? "+" : "") + value.toFixed(3); }
      function formatComplex(value) {
        const re = Math.abs(value.re) < 0.0005 ? 0 : value.re;
        const im = Math.abs(value.im) < 0.0005 ? 0 : value.im;
        if (im === 0) return re.toFixed(3);
        if (re === 0) return im.toFixed(3) + "i";
        return re.toFixed(3) + (im >= 0 ? "+" : "") + im.toFixed(3) + "i";
      }

      const gateMatrices = {
        x: [[0, 1], [1, 0]],
        y: [[complex(0, 0), complex(0, -1)], [complex(0, 1), complex(0, 0)]],
        z: [[1, 0], [0, -1]],
        h: [[1 / Math.sqrt(2), 1 / Math.sqrt(2)], [1 / Math.sqrt(2), -1 / Math.sqrt(2)]],
        s: [[1, 0], [0, complex(0, 1)]],
        t: [[1, 0], [0, cis(Math.PI / 4)]]
      };

      function setAngles(theta, phi) {
        state.theta = theta;
        state.phi = phi;
        thetaSlider.value = Math.round(theta * 180 / Math.PI);
        phiSlider.value = Math.round(phi * 180 / Math.PI);
        update();
      }

      function applyGate(name) {
        const gate = gateMatrices[name];
        const [alpha, beta] = stateFromAngles(state.theta, state.phi);
        const a0 = toComplex(gate[0][0]);
        const a1 = toComplex(gate[0][1]);
        const b0 = toComplex(gate[1][0]);
        const b1 = toComplex(gate[1][1]);
        const nextAlpha = add(mul(a0, alpha), mul(a1, beta));
        const nextBeta = add(mul(b0, alpha), mul(b1, beta));
        const [normAlpha, normBeta] = normalizeState(nextAlpha, nextBeta);
        const next = anglesFromState(normAlpha, normBeta);
        setAngles(next.theta, next.phi);
        measureStatus.textContent = "Applied gate " + name.toUpperCase() + ". Watch the arrow rotate, then compare the probabilities with the phase change.";
      }

      function setPreset(name) {
        const presets = {
          zero: { theta: 0, phi: 0, label: "Loaded |0⟩, the north pole state." },
          one: { theta: Math.PI, phi: 0, label: "Loaded |1⟩, the south pole state." },
          plus: { theta: Math.PI / 2, phi: 0, label: "Loaded |+⟩, a balanced superposition on the x-axis." },
          minus: { theta: Math.PI / 2, phi: Math.PI, label: "Loaded |-⟩, balanced probabilities with opposite phase on the x-axis." },
          iplus: { theta: Math.PI / 2, phi: Math.PI / 2, label: "Loaded |i+⟩, balanced probabilities with positive phase on the y-axis." },
          iminus: { theta: Math.PI / 2, phi: 3 * Math.PI / 2, label: "Loaded |i-⟩, balanced probabilities with negative phase on the y-axis." }
        };
        const preset = presets[name];
        if (!preset) return;
        setAngles(preset.theta, preset.phi);
        measureStatus.textContent = preset.label;
      }

      function measure() {
        const p1 = Math.sin(state.theta / 2) ** 2;
        const result = Math.random() < p1 ? 1 : 0;
        setAngles(result === 0 ? 0 : Math.PI, 0);
        measureStatus.textContent = "Measurement result: |" + result + "⟩. The qubit collapsed to a classical state after the measurement.";
      }

      function project(point, cx, cy, scale) {
        const camera = 3.6;
        const depth = camera / (camera - point.z);
        return { x: cx + point.x * scale * depth, y: cy - point.y * scale * depth };
      }

      function drawSphere(vector) {
        const width = canvas.width;
        const height = canvas.height;
        const cx = width * 0.48;
        const cy = height * 0.55;
        const radius = Math.min(width, height) * 0.24;
        ctx.clearRect(0, 0, width, height);

        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, "rgba(7, 18, 32, 0.1)");
        bg.addColorStop(1, "rgba(7, 18, 32, 0.24)");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        ctx.translate(cx, cy);
        const glow = ctx.createRadialGradient(0, -radius * 0.2, radius * 0.2, 0, 0, radius * 1.15);
        glow.addColorStop(0, "rgba(103, 214, 255, 0.22)");
        glow.addColorStop(1, "rgba(103, 214, 255, 0.02)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(196, 228, 255, 0.14)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, radius * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(202, 234, 255, 0.26)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(132, 198, 255, 0.2)";
        ctx.beginPath();
        ctx.moveTo(0, -radius);
        ctx.lineTo(0, radius);
        ctx.moveTo(-radius, 0);
        ctx.lineTo(radius, 0);
        ctx.stroke();
        ctx.restore();

        const axisLength = radius * 1.22;
        const xTip = project({ x: axisLength, y: 0, z: 0 }, cx, cy, 1);
        const yTip = project({ x: 0, y: axisLength, z: 0 }, cx, cy, 1);
        const zTip = project({ x: 0, y: 0, z: axisLength }, cx, cy, 1);
        const zBottom = project({ x: 0, y: 0, z: -axisLength }, cx, cy, 1);

        function axisLine(to, label, color) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(to.x, to.y);
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = color;
          ctx.font = "700 16px Inter, system-ui, sans-serif";
          ctx.fillText(label, to.x + 8, to.y + 4);
        }

        axisLine(xTip, "x", "#7fe3ff");
        axisLine(yTip, "y", "#9db8ff");
        axisLine(zTip, "|0⟩", "#b8ffdb");
        axisLine(zBottom, "|1⟩", "#ffd1a6");

        const tip = project({ x: vector.x * radius, y: vector.y * radius, z: vector.z * radius }, cx, cy, 1);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tip.x, tip.y);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 9, 0, Math.PI * 2);
        ctx.fillStyle = "#6ff2ff";
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.setLineDash([8, 7]);
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(tip.x, cy);
        ctx.strokeStyle = "rgba(166, 202, 255, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(233, 245, 255, 0.92)";
        ctx.font = "700 17px Inter, system-ui, sans-serif";
        ctx.fillText("θ = " + vector.thetaDeg + "°", 22, 42);
        ctx.fillText("φ = " + vector.phiDeg + "°", 22, 68);
        ctx.font = "600 14px Inter, system-ui, sans-serif";
        ctx.fillStyle = "rgba(215, 232, 255, 0.72)";
        ctx.fillText("Rotate the arrow to change amplitudes and phase.", 22, height - 28);
      }

      function update() {
        const thetaDeg = Math.round(state.theta * 180 / Math.PI);
        const phiDeg = Math.round(state.phi * 180 / Math.PI);
        const x = Math.sin(state.theta) * Math.cos(state.phi);
        const y = Math.sin(state.theta) * Math.sin(state.phi);
        const z = Math.cos(state.theta);
        const alpha = complex(Math.cos(state.theta / 2), 0);
        const beta = mul(cis(state.phi), complex(Math.sin(state.theta / 2), 0));
        const p0 = magnitudeSquared(alpha);
        const p1 = magnitudeSquared(beta);

        thetaValue.textContent = thetaDeg + "°";
        phiValue.textContent = phiDeg + "°";
        stateVector.innerHTML = "|ψ⟩ = " + formatComplex(alpha) + "|0⟩ + " + Math.abs(Math.sin(state.theta / 2)).toFixed(3) + "e<sup>i" + phiDeg + "°</sup>|1⟩";
        blochCoords.textContent = "(x, y, z) = (" + formatSigned(x) + ", " + formatSigned(y) + ", " + formatSigned(z) + ")";
        probZero.textContent = formatPercent(p0);
        probOne.textContent = formatPercent(p1);
        probZeroBar.style.width = (p0 * 100).toFixed(1) + "%";
        probOneBar.style.width = (p1 * 100).toFixed(1) + "%";
        drawSphere({ x, y, z, thetaDeg, phiDeg });
      }

      thetaSlider.addEventListener("input", function () {
        state.theta = Number(thetaSlider.value) * Math.PI / 180;
        update();
      });
      phiSlider.addEventListener("input", function () {
        state.phi = Number(phiSlider.value) * Math.PI / 180;
        update();
      });
      document.querySelectorAll("[data-preset]").forEach(function (button) {
        button.addEventListener("click", function () { setPreset(button.dataset.preset); });
      });
      document.querySelectorAll("[data-gate]").forEach(function (button) {
        button.addEventListener("click", function () { applyGate(button.dataset.gate); });
      });
      document.getElementById("measureButton").addEventListener("click", measure);
      document.getElementById("resetButton").addEventListener("click", function () { setPreset("plus"); });

      update();
    })();

    /* ── Shared helpers for the Part 1–3, 5–6 simulators ── */
    const QP = (function () {
      const $ = function (id) { return document.getElementById(id); };
      const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      function nmToColor(nm) {
        if (nm < 380) return "#c9b0ff";
        if (nm > 750) return "#ff7070";
        let r = 0, g = 0, b = 0;
        if (nm < 440) { r = (440 - nm) / 60; b = 1; }
        else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
        else if (nm < 510) { g = 1; b = (510 - nm) / 20; }
        else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
        else if (nm < 645) { r = 1; g = (645 - nm) / 65; }
        else { r = 1; }
        const f = nm < 420 ? 0.45 + 0.55 * (nm - 380) / 40 : nm > 700 ? 0.45 + 0.55 * (750 - nm) / 50 : 1;
        const c = function (v) { return Math.round(255 * Math.pow(Math.max(0, v) * f, 0.8)); };
        return "rgb(" + c(r) + "," + c(g) + "," + c(b) + ")";
      }
      function bandName(nm) { return nm < 380 ? "ultraviolet (invisible)" : nm > 750 ? "infrared (invisible)" : "visible"; }
      function sup(n) {
        const map = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
        return String(n).split("").map(function (ch) { return map[ch] || ch; }).join("");
      }
      function fmtProb(p) {
        if (p >= 0.01) return (p * 100).toFixed(p >= 0.1 ? 1 : 2) + "%";
        if (p <= 0) return "0";
        const e = Math.floor(Math.log10(p));
        return (p / Math.pow(10, e)).toFixed(1) + " × 10" + sup(e);
      }
      function loop(el, fn) { if (!fn) { fn = el; el = null; }
        let last = performance.now();
        function frame(now) {
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          if (!document.hidden) fn(dt, now / 1000);
          (el && window.SimKit ? SimKit.frame(el, frame) : requestAnimationFrame(frame));
        }
        (el && window.SimKit ? SimKit.frame(el, frame) : requestAnimationFrame(frame));
      }
      return { $: $, nmToColor: nmToColor, bandName: bandName, fmtProb: fmtProb, loop: loop, reduceMotion: reduceMotion };
    })();

    /* ── Part 1: Photoelectric effect ── */
    (function () {
      const $ = QP.$;
      const canvas = $("pePlot");
      const ctx = canvas.getContext("2d");
      const W = canvas.width, H = canvas.height, plateY = H - 70;
      let photons = [], electrons = [], carry = 0;
      let phi = 2.3, lambda = 450, intensity = 5;

      function energy() { return 1239.84 / lambda; }
      function readout() {
        const E = energy();
        const ke = Math.max(0, E - phi);
        $("peWaveVal").textContent = lambda + " nm";
        $("peIntVal").textContent = intensity;
        $("peE").textContent = E.toFixed(2) + " eV";
        $("pePhi").textContent = phi.toFixed(2) + " eV";
        $("peKE").textContent = E > phi ? ke.toFixed(2) + " eV" : "none ejected";
        $("peThr").textContent = Math.round(1239.84 / phi) + " nm";
        $("peStatus").textContent = E > phi
          ? "Each photon (" + E.toFixed(2) + " eV) exceeds φ, so electrons leave with up to " + ke.toFixed(2) + " eV. Intensity only changes how many."
          : "Each photon (" + E.toFixed(2) + " eV) is below φ = " + phi.toFixed(2) + " eV. No electron can absorb enough from one photon, however bright the light.";
      }
      function update() {
        phi = Number($("peMetal").value);
        lambda = Number($("peWave").value);
        intensity = Number($("peInt").value);
        photons.length = 0; electrons.length = 0;
        readout();
      }
      ["peMetal", "peWave", "peInt"].forEach(function (id) { $(id).addEventListener("input", update); });

      QP.loop(canvas, function (dt) {
        const E = energy();
        carry += intensity * 1.6 * dt;
        while (carry >= 1) {
          carry -= 1;
          photons.push({ x: 90 + Math.random() * (W - 380), y: -8, hit: false });
        }
        photons.forEach(function (p) {
          p.y += 230 * dt;
          if (!p.hit && p.y >= plateY - 4) {
            p.hit = true;
            if (E > phi) electrons.push({ x: p.x, y: plateY - 6, v: 70 + 120 * Math.sqrt(E - phi), a: 1 });
            else electrons.push({ x: p.x, y: plateY, v: 0, a: 0.7, heat: true });
          }
        });
        photons = photons.filter(function (p) { return !p.hit; });
        electrons.forEach(function (e) {
          if (e.heat) { e.a -= dt * 1.4; } else { e.y -= e.v * dt; e.a = Math.max(0, 1 - (plateY - e.y) / 260); }
        });
        electrons = electrons.filter(function (e) { return e.a > 0.02; });

        ctx.clearRect(0, 0, W, H);
        const col = QP.nmToColor(lambda);
        ctx.fillStyle = "#0b2036"; ctx.fillRect(0, 0, W, H);
        // metal plate
        const grad = ctx.createLinearGradient(0, plateY, 0, H);
        grad.addColorStop(0, "#9fb4c8"); grad.addColorStop(1, "#4b5e72");
        ctx.fillStyle = grad; ctx.fillRect(40, plateY, W - 320, 38);
        ctx.fillStyle = "#e6f2ff"; ctx.font = "700 15px Inter, system-ui, sans-serif";
        ctx.fillText("metal plate (φ = " + phi.toFixed(1) + " eV)", 56, plateY + 25);
        // photons
        ctx.fillStyle = col;
        photons.forEach(function (p) {
          ctx.globalAlpha = 0.95;
          ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, 7); ctx.fill();
          ctx.globalAlpha = 0.25; ctx.fillRect(p.x - 1.5, p.y - 28, 3, 24);
        });
        ctx.globalAlpha = 1;
        electrons.forEach(function (e) {
          if (e.heat) { ctx.fillStyle = "rgba(255,180,110," + (e.a * 0.5) + ")"; ctx.beginPath(); ctx.arc(e.x, e.y, 9 * (1.3 - e.a), 0, 7); ctx.fill(); return; }
          ctx.fillStyle = "rgba(120,200,255," + e.a + ")";
          ctx.beginPath(); ctx.arc(e.x, e.y, 6, 0, 7); ctx.fill();
          ctx.fillStyle = "rgba(10,30,50," + e.a + ")"; ctx.font = "700 10px system-ui"; ctx.fillText("e−", e.x - 6, e.y + 3.5);
        });
        // side key
        const kx = W - 250;
        ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fillRect(kx - 14, 20, 238, 150);
        ctx.fillStyle = "#e6f2ff"; ctx.font = "700 15px Inter, system-ui, sans-serif";
        ctx.fillText("Light: " + lambda + " nm", kx, 46);
        ctx.fillStyle = col; ctx.fillRect(kx, 56, 200, 10);
        ctx.fillStyle = "rgba(225,239,255,.85)"; ctx.font = "600 13px Inter, system-ui, sans-serif";
        ctx.fillText(QP.bandName(lambda), kx, 88);
        ctx.fillText("photon energy " + E.toFixed(2) + " eV", kx, 112);
        ctx.fillStyle = E > phi ? "#6dffb8" : "#ff9a9a";
        ctx.font = "800 15px Inter, system-ui, sans-serif";
        ctx.fillText(E > phi ? "electrons ejected" : "no electrons", kx, 144);
      });
      update();
    })();

    /* ── Part 2: Double slit ── */
    (function () {
      const $ = QP.$;
      const canvas = $("dsCanvas");
      const ctx = canvas.getContext("2d");
      const W = canvas.width, H = canvas.height;
      const cy = H / 2, half = 170, BINS = 100, SLIT_A = 1.6;
      const screenX = 560, histX = 650, histW = 230, barrierX = 250;
      let dots = [], bins = new Array(BINS).fill(0), total = 0;
      let d = 4, lam = 1, watch = false;

      function sinc2(x) { return x === 0 ? 1 : Math.pow(Math.sin(x) / x, 2); }
      function intensity(y) {
        const env = sinc2(Math.PI * SLIT_A * y / lam);
        return watch ? env : Math.pow(Math.cos(Math.PI * d * y / lam), 2) * env;
      }
      function sample() {
        for (let tries = 0; tries < 500; tries++) {
          const y = Math.random() * 2 - 1;
          if (Math.random() <= intensity(y)) return y;
        }
        return 0;
      }
      function fire(n) {
        for (let i = 0; i < n; i++) {
          const y = sample();
          total++;
          bins[Math.min(BINS - 1, Math.floor((y + 1) / 2 * BINS))]++;
          if (dots.length < 8000) dots.push([Math.random() * 34, y]);
        }
        draw();
        status();
      }
      function status() {
        $("dsStatus").textContent = total === 0
          ? "0 particles detected. Fire a few and notice they look random, then fire a thousand."
          : total + " particle" + (total === 1 ? "" : "s") + " detected. " + (total < 60 ? "Still looks random. Each dot is one whole particle." : watch ? "Smooth two-slit blob: the path is known, so no fringes." : "Fringes are emerging from many individual random hits.");
      }
      function clearAll() { dots = []; bins.fill(0); total = 0; draw(); status(); }
      function readout() { $("dsSepVal").textContent = d.toFixed(1); $("dsLamVal").textContent = lam.toFixed(1); }
      function params() { d = Number($("dsSep").value); lam = Number($("dsLam").value); watch = $("dsWatch").checked; readout(); clearAll(); }

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "rgba(8,24,42,.9)"; ctx.fillRect(0, 0, W, H);
        const sep = d * 14, gap = 18;
        const s1 = cy - sep / 2, s2 = cy + sep / 2;
        // rays
        ctx.strokeStyle = "rgba(127,227,255,.14)"; ctx.lineWidth = 1;
        [s1, s2].forEach(function (sy) {
          ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(barrierX, sy); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(barrierX, sy); ctx.lineTo(screenX, cy - half); ctx.moveTo(barrierX, sy); ctx.lineTo(screenX, cy + half); ctx.stroke();
        });
        // source
        ctx.fillStyle = "#6ff2ff"; ctx.beginPath(); ctx.arc(40, cy, 9, 0, 7); ctx.fill();
        ctx.fillStyle = "#bcefff"; ctx.font = "700 13px Inter, system-ui, sans-serif"; ctx.fillText("source", 22, cy + 28);
        // barrier with slits
        ctx.fillStyle = "#8aa0b8";
        ctx.fillRect(barrierX - 5, 0, 10, s1 - gap / 2);
        ctx.fillRect(barrierX - 5, s1 + gap / 2, 10, s2 - s1 - gap);
        ctx.fillRect(barrierX - 5, s2 + gap / 2, 10, H - (s2 + gap / 2));
        if (watch) {
          ctx.strokeStyle = "#ffb86b"; ctx.lineWidth = 3;
          [s1, s2].forEach(function (sy) { ctx.beginPath(); ctx.arc(barrierX - 22, sy, 11, 0, 7); ctx.stroke(); });
          ctx.fillStyle = "#ffb86b"; ctx.fillText("which-slit detectors", barrierX - 78, 24);
        }
        // screen
        ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.fillRect(screenX, cy - half, 40, 2 * half);
        ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2; ctx.strokeRect(screenX, cy - half, 40, 2 * half);
        ctx.fillStyle = "#bcefff"; ctx.fillText("detector", screenX - 4, cy - half - 10);
        ctx.fillStyle = "rgba(140,235,255,.8)";
        dots.forEach(function (p) { ctx.fillRect(screenX + 3 + p[0], cy + p[1] * half, 2, 2); });
        // histogram
        ctx.fillStyle = "#bcefff"; ctx.fillText("hits per position", histX + 20, cy - half - 10);
        const maxBin = Math.max.apply(null, bins);
        let zz = 0, ivMax = 0; const iv = [];
        for (let i = 0; i < BINS; i++) { const v = intensity((i + 0.5) / BINS * 2 - 1); iv.push(v); zz += v; if (v > ivMax) ivMax = v; }
        const scale = Math.max(maxBin, total * ivMax / zz, 10);
        ctx.fillStyle = "rgba(111,242,255,.6)";
        for (let i = 0; i < BINS; i++) {
          const y = cy - half + (i / BINS) * 2 * half;
          ctx.fillRect(histX, y, bins[i] / scale * histW, 2 * half / BINS);
        }
        if (total > 0) {
          const z = zz;
          ctx.strokeStyle = "#ffd36b"; ctx.lineWidth = 1.5; ctx.beginPath();
          for (let i = 0; i < BINS; i++) {
            const x = histX + (total * iv[i] / z) / scale * histW;
            const y = cy - half + ((i + 0.5) / BINS) * 2 * half;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.fillStyle = "#ffd36b"; ctx.fillText("gold = prediction", histX + 70, cy + half + 22);
        }
      }
      ["dsSep", "dsLam"].forEach(function (id) { $(id).addEventListener("input", params); });
      $("dsWatch").addEventListener("change", params);
      $("dsFire1").addEventListener("click", function () { fire(1); });
      $("dsFire100").addEventListener("click", function () { fire(100); });
      $("dsFire1000").addEventListener("click", function () { fire(1000); });
      $("dsClear").addEventListener("click", clearAll);
      readout(); draw();
    })();

    /* ── Part 3: Particle in a box ── */
    (function () {
      const $ = QP.$;
      const canvas = $("boxCanvas");
      const ctx = canvas.getContext("2d");
      const W = canvas.width, H = canvas.height;
      const K = 0.376; // h^2 / 8 m_e in eV·nm^2
      let n = 1, L = 1, photon = null;

      function En(k) { return K * k * k / (L * L); }
      function fillDrop() {
        const sel = $("boxM");
        const prev = Number(sel.value);
        sel.innerHTML = "";
        for (let m = 1; m < n; m++) {
          const o = document.createElement("option");
          o.value = m; o.textContent = "n = " + m;
          sel.appendChild(o);
        }
        if (n === 1) { const o = document.createElement("option"); o.textContent = "(already lowest)"; sel.appendChild(o); }
        sel.disabled = n === 1; $("boxEmit").disabled = n === 1;
        if (prev && prev < n) sel.value = prev; else if (n > 1) sel.value = n - 1;
      }
      function update() {
        n = Number($("boxN").value); L = Number($("boxL").value);
        $("boxNVal").textContent = n; $("boxLVal").textContent = L.toFixed(1) + " nm";
        $("boxE").textContent = En(n).toFixed(En(n) < 10 ? 3 : 1) + " eV";
        $("boxPeaks").textContent = n === 1 ? "1 hump (center)" : n + " humps, " + (n - 1) + " nodes";
        fillDrop();
        photon = null; $("boxLam").textContent = "—";
        draw();
      }
      function emit() {
        const m = Number($("boxM").value);
        if (!(m >= 1 && m < n)) return;
        const dE = En(n) - En(m), lam = 1239.84 / dE;
        photon = { from: n, to: m, lam: lam };
        $("boxLam").textContent = Math.round(lam) + " nm";
        $("boxStatus").textContent = "n = " + n + " → " + m + " releases ΔE = " + dE.toFixed(2) + " eV as a photon of " + Math.round(lam) + " nm (" + QP.bandName(lam) + ").";
        draw();
      }
      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "rgba(8,24,42,.9)"; ctx.fillRect(0, 0, W, H);
        // ladder
        const lx = 50, lw = 260, top = 40, bottom = 380;
        const Emax = En(6) * 1.08;
        const ey = function (E) { return bottom - (E / Emax) * (bottom - top); };
        ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lx - 10, top - 10); ctx.lineTo(lx - 10, bottom); ctx.lineTo(lx + lw, bottom); ctx.stroke();
        ctx.fillStyle = "#bcefff"; ctx.font = "700 13px Inter, system-ui, sans-serif"; ctx.fillText("Energy", lx - 10, top - 18);
        for (let k = 1; k <= 6; k++) {
          const y = ey(En(k)), sel = k === n;
          ctx.strokeStyle = sel ? "#6ff2ff" : "rgba(160,200,235,.55)"; ctx.lineWidth = sel ? 4 : 2;
          ctx.beginPath(); ctx.moveTo(lx + 30, y); ctx.lineTo(lx + 150, y); ctx.stroke();
          ctx.fillStyle = sel ? "#ffffff" : "rgba(200,225,250,.8)";
          ctx.font = (sel ? "800 " : "600 ") + "13px Inter, system-ui, sans-serif";
          ctx.fillText("n=" + k + "  " + En(k).toFixed(En(k) < 10 ? 2 : 1) + " eV", lx + 158, y + 4);
        }
        if (photon) {
          const y1 = ey(En(photon.from)), y2 = ey(En(photon.to)), px = lx + 12;
          ctx.strokeStyle = "#ffd36b"; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.moveTo(px, y1); ctx.lineTo(px, y2); ctx.stroke(); ctx.setLineDash([]);
          const col = QP.nmToColor(photon.lam);
          ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
          for (let i = 0; i <= 90; i++) {
            const t = i / 90, x = lx + 30 + t * 120, y = (y1 + y2) / 2 - 0 + Math.sin(t * 28) * 8 * (1 - t * 0.3) - 40 * t;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.fillStyle = col; ctx.font = "800 14px Inter, system-ui, sans-serif"; ctx.fillText("photon " + Math.round(photon.lam) + " nm", lx + 40, (y1 + y2) / 2 - 62);
        }
        // well
        const wx0 = 470, wx1 = 860, wy0 = 40, wy1 = 380, mid = 160, amp = 80;
        ctx.strokeStyle = "#8aa0b8"; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(wx0, wy0); ctx.lineTo(wx0, wy1); ctx.lineTo(wx1, wy1); ctx.lineTo(wx1, wy0); ctx.stroke();
        ctx.fillStyle = "#bcefff"; ctx.font = "700 13px Inter, system-ui, sans-serif";
        ctx.fillText("wavefunction ψ", wx0 + 8, wy0 + 6);
        ctx.fillText("probability |ψ|²", wx0 + 8, 232);
        ctx.strokeStyle = "rgba(255,255,255,.18)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(wx0, mid); ctx.lineTo(wx1, mid); ctx.stroke();
        ctx.strokeStyle = "#7fe3ff"; ctx.lineWidth = 3; ctx.beginPath();
        const wpx = wx1 - wx0;
        for (let i = 0; i <= 200; i++) {
          const t = i / 200, x = wx0 + t * wpx, y = mid - amp * Math.sin(n * Math.PI * t);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(wx0, wy1);
        for (let i = 0; i <= 200; i++) {
          const t = i / 200, x = wx0 + t * wpx, y = wy1 - 110 * Math.pow(Math.sin(n * Math.PI * t), 2);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(wx1, wy1); ctx.closePath();
        ctx.fillStyle = "rgba(111,242,255,.35)"; ctx.fill();
        ctx.strokeStyle = "#6ff2ff"; ctx.lineWidth = 2; ctx.stroke();
        // nodes
        ctx.fillStyle = "#ffb86b";
        for (let k = 1; k < n; k++) { ctx.beginPath(); ctx.arc(wx0 + (k / n) * wpx, wy1, 6, 0, 7); ctx.fill(); }
        ctx.fillStyle = "rgba(225,239,255,.85)"; ctx.font = "600 12px Inter, system-ui, sans-serif";
        ctx.fillText("L = " + L.toFixed(1) + " nm", (wx0 + wx1) / 2 - 30, wy1 + 18);
        if (n > 1) { ctx.fillStyle = "#ffb86b"; ctx.fillText("orange dots: nodes (never found here)", wx0 + 8, wy1 - 118); }
      }
      ["boxN", "boxL"].forEach(function (id) { $(id).addEventListener("input", update); });
      $("boxEmit").addEventListener("click", emit);
      $("boxM").addEventListener("change", function () { photon = null; $("boxLam").textContent = "—"; draw(); });
      update();
    })();

    /* ── Part 5: Entanglement ── */
    (function () {
      const $ = QP.$;
      let A = 0, B = 0, n = 0, aZero = 0, agree = 0;
      function rad(x) { return x * Math.PI / 180; }
      function pAgree() { return Math.pow(Math.cos(rad(A - B)), 2); }
      function setLine(id, deg) { $(id).setAttribute("transform", "rotate(" + (-deg) + ")"); }
      function show() {
        $("entAVal").textContent = A + "°"; $("entBVal").textContent = B + "°";
        $("entN").textContent = n;
        $("entA0").textContent = n ? (aZero / n * 100).toFixed(1) + "%" : "—";
        $("entAgree").textContent = n ? (agree / n * 100).toFixed(1) + "%" : "—";
        $("entPred").textContent = (pAgree() * 100).toFixed(1) + "%";
        setLine("entLineA", A); setLine("entLineB", B);
      }
      function reset() { A = Number($("entA").value); B = Number($("entB").value); n = aZero = agree = 0; $("entLastA").textContent = "—"; $("entLastB").textContent = "—"; show(); }
      function pair(a, b) {
        const ra = Math.random() < 0.5 ? 0 : 1;
        const same = Math.random() < Math.pow(Math.cos(rad(a - b)), 2);
        return [ra, same ? ra : 1 - ra];
      }
      function send(k) {
        let last = null;
        for (let i = 0; i < k; i++) { last = pair(A, B); n++; if (last[0] === 0) aZero++; if (last[0] === last[1]) agree++; }
        $("entLastA").textContent = last[0]; $("entLastB").textContent = last[1];
        show();
        $("entStatus").textContent = n < 20
          ? "Each result alone is a coin flip. Send more pairs to see how they relate."
          : "Alice alone: about 50% zeros. Compared with Bob: they agree " + (agree / n * 100).toFixed(0) + "% of the time (prediction " + (pAgree() * 100).toFixed(0) + "%).";
      }
      function corr(a, b, N) {
        let same = 0;
        for (let i = 0; i < N; i++) { const r = pair(a, b); if (r[0] === r[1]) same++; }
        return 2 * same / N - 1;
      }
      function bell() {
        const N = 2000;
        const eAB = corr(0, 22.5, N), eAB2 = corr(0, 67.5, N), eA2B = corr(45, 22.5, N), eA2B2 = corr(45, 67.5, N);
        const S = eAB - eAB2 + eA2B + eA2B2;
        $("entStatus").textContent = "CHSH score S = " + S.toFixed(2) + " (E values " + [eAB, eAB2, eA2B, eA2B2].map(function (v) { return v.toFixed(2); }).join(", ") + "). Hidden instructions can never exceed 2. Quantum prediction: 2.83.";
      }
      ["entA", "entB"].forEach(function (id) { $(id).addEventListener("input", reset); });
      $("entSend1").addEventListener("click", function () { send(1); });
      $("entSend200").addEventListener("click", function () { send(200); });
      $("entBell").addEventListener("click", bell);
      reset();
    })();

    /* ── Part 6: Tunneling ── */
    (function () {
      const $ = QP.$;
      const canvas = $("tunCanvas");
      const ctx = canvas.getContext("2d");
      const W = canvas.width, H = canvas.height;
      const base = H - 40, eScale = 26, bx0 = 330, nmPx = 200;
      let L = 0.5, V = 6, E = 3, T = 0, kappa = 0;
      function poisson(mean) { let l = Math.exp(-mean), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > l); return k - 1; }
      function binom(N, p) {
        const mean = N * p;
        if (mean < 30) return Math.min(N, poisson(mean));
        const g = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
        return Math.max(0, Math.round(mean + g * Math.sqrt(mean * (1 - p))));
      }
      function update() {
        L = Number($("tunL").value); V = Number($("tunV").value); E = Number($("tunE").value);
        kappa = 5.1232 * Math.sqrt(V - E);
        T = Math.min(1, 16 * (E / V) * (1 - E / V) * Math.exp(-2 * kappa * L));
        $("tunLVal").textContent = L.toFixed(2) + " nm"; $("tunVVal").textContent = V.toFixed(1) + " eV"; $("tunEVal").textContent = E.toFixed(1) + " eV";
        $("tunT").textContent = QP.fmtProb(T);
        $("tunOdds").textContent = T > 0 ? (1 / T >= 1e4 ? (1 / T).toExponential(1).replace("e+", " × 10^") : Math.round(1 / T).toLocaleString()) : "—";
        $("tunStatus").textContent = "Inside the barrier the wave shrinks by a factor of " + Math.exp(-kappa * L).toExponential(1).replace("e", " × 10^").replace("^-", "^−") + " (decay constant κ = " + kappa.toFixed(1) + " per nm).";
      }
      function fire() {
        const N = 100000, k = binom(N, T);
        $("tunStatus").textContent = k + " of " + N.toLocaleString() + " electrons tunneled through" + (k === 0 ? ". Try a thinner barrier." : " (expected about " + Math.round(N * T).toLocaleString() + ").");
      }
      ["tunL", "tunV", "tunE"].forEach(function (id) { $(id).addEventListener("input", update); });
      $("tunFire").addEventListener("click", fire);
      update();

      QP.loop(canvas, function (dt, t) {
        const phase = QP.reduceMotion ? 0 : t * 4;
        const bx1 = bx0 + L * nmPx;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "rgba(8,24,42,.9)"; ctx.fillRect(0, 0, W, H);
        // barrier
        const top = base - V * eScale;
        ctx.fillStyle = "rgba(255,140,100,.28)"; ctx.fillRect(bx0, top, bx1 - bx0, base - top);
        ctx.strokeStyle = "#ff9d6b"; ctx.lineWidth = 3; ctx.strokeRect(bx0, top, bx1 - bx0, base - top);
        ctx.fillStyle = "#ffcfb3"; ctx.font = "700 13px Inter, system-ui, sans-serif";
        ctx.fillText("barrier " + V.toFixed(1) + " eV", bx0 - 4, top - 10);
        // energy line
        const ey = base - E * eScale;
        ctx.setLineDash([6, 6]); ctx.strokeStyle = "rgba(160,235,255,.5)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(30, ey); ctx.lineTo(W - 20, ey); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#9fe8ff"; ctx.fillText("dashed line: electron energy " + E.toFixed(1) + " eV, below the top of the barrier", 40, 28);
        ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(20, base); ctx.lineTo(W - 20, base); ctx.stroke();
        // wave
        const k = 0.085 * Math.sqrt(E), A = 46, R = Math.sqrt(1 - T), Tr = Math.sqrt(T);
        ctx.strokeStyle = "#6ff2ff"; ctx.lineWidth = 3; ctx.beginPath();
        for (let x = 30; x <= W - 20; x += 2) {
          let y;
          if (x < bx0) y = A * (Math.cos(k * x - phase) + R * Math.cos(k * x + phase));
          else if (x <= bx1) y = A * Math.exp(-kappa * (x - bx0) / nmPx) * Math.cos(k * bx0 - phase);
          else y = Math.max(Tr * A, 1.5) * Math.cos(k * x - phase);
          const py = ey - y;
          if (x === 30) ctx.moveTo(x, py); else ctx.lineTo(x, py);
        }
        ctx.stroke();
        ctx.fillStyle = "rgba(225,239,255,.85)"; ctx.font = "600 13px Inter, system-ui, sans-serif";
        ctx.fillText("incoming + reflected", 60, base + 24);
        ctx.fillText("decays inside", bx0 + 4, base + 24);
        ctx.fillText("transmitted (size ∝ √T)", Math.max(bx1 + 20, 620), base + 24);
      });
    })();

    /* ── Quiz ── */
    (function () {
      const questions = [
        {
          q: "A qubit in superposition is measured. What always happens to the superposition after measurement?",
          choices: ["It stays in superposition but weakens", "It collapses to a definite 0 or 1", "It splits into two separate qubits", "It resets to the |+⟩ state automatically"],
          answer: 1,
          explain: "Measurement forces the qubit to 'choose' — it collapses to a classical 0 or 1. The superposition is destroyed. This is called wavefunction collapse."
        },
        {
          q: "You compare |+⟩ and |i+⟩ in the simulator. Both show 50% chance of measuring 0 or 1. What is different between them?",
          choices: ["Nothing — they are identical states", "The phase angle φ around the equator", "The polar angle θ toward the south pole", "The color of the Bloch sphere arrow"],
          answer: 1,
          explain: "Phase (φ) changes which direction around the equator the arrow points. The measurement probability only depends on θ (height), not φ — so phase is invisible to a single measurement but real and important when gates combine states."
        },
        {
          q: "Applying the H gate twice to |0⟩ returns the qubit to |0⟩. What does this reveal about quantum gates?",
          choices: ["Quantum gates always undo themselves after two applications", "Quantum gates are reversible — they never destroy information", "The H gate is a special case and other gates are not reversible", "Applying any gate twice produces |0⟩"],
          answer: 1,
          explain: "Every quantum gate is a unitary (reversible) operation. Unlike classical operations that can destroy information (e.g., AND, OR), quantum gates can always be run backwards. H is its own inverse, but all gates have an inverse."
        },
        {
          q: "Google's Willow chip (2024) has 105 qubits cooled near absolute zero. What is the MAIN reason cooling is required?",
          choices: ["To make the qubits glow blue so they can be seen", "Thermal energy from room temperature destroys delicate quantum states (decoherence)", "Cold temperatures make the chip run classical programs faster", "Superconductors only conduct electricity at room temperature"],
          answer: 1,
          explain: "Quantum states are extremely fragile. Any stray heat, vibration, or electromagnetic noise causes decoherence — the qubit loses its quantum properties and behaves classically. Current superconducting qubits need temperatures around 15 millikelvin (−273.135 °C)."
        },
        {
          q: "Which of the following tasks would a quantum computer have a real advantage at over a classical computer?",
          choices: ["Streaming a 4K video to millions of users", "Simulating how a new drug molecule interacts with a protein", "Storing and retrieving large database records quickly", "Running a web browser and loading web pages"],
          answer: 1,
          explain: "Quantum computers excel at simulating quantum systems (like molecules) because they are quantum systems themselves. Classical computers struggle with molecular simulation because the state space grows exponentially. Streaming, databases, and browsers are deterministic tasks where classical computers are already optimal."
        },
        {
          q: "Red light of any brightness ejects no electrons from zinc, yet dim ultraviolet light does. What is the best explanation?",
          choices: ["Red light is too slow to reach the metal", "Brighter light always carries more energy per photon", "Each red photon carries less energy than the work function, and an electron absorbs one photon at a time", "Zinc turns red light into heat only"],
          answer: 2,
          explain: "Photon energy depends on frequency (E = hf), not brightness. Red photons are below zinc's work function, so none can free an electron alone. Ultraviolet photons are above it, so even a few work."
        },
        {
          q: "Electrons are fired at a double slit one at a time. After thousands of detections, what appears on the screen?",
          choices: ["An interference pattern of bright and dark fringes", "Two bands directly behind the slits", "One bright spot at the center", "Random dots with no pattern"],
          answer: 0,
          explain: "Each electron lands as one dot, yet the accumulated dots form fringes. The wave describes the probability of where each electron can land. If you detect which slit each one used, the fringes disappear."
        },
        {
          q: "An electron in a box is squeezed into half the width. What happens to its lowest energy level (E ∝ 1/L²)?",
          choices: ["It stays the same", "It is cut in half", "It drops to zero", "It rises to four times its old value"],
          answer: 3,
          explain: "Confining a wave to a smaller space requires a shorter wavelength, which means more momentum and more energy. Halving L multiplies the energy by 2², which is 4."
        },
        {
          q: "Alice and Bob measure entangled photons at the same polarizer angle. Each sees a random 50/50 sequence. What is special about the pair?",
          choices: ["Alice can send Bob a message instantly by choosing her angle", "Their sequences are completely unrelated", "When they compare results afterward, the sequences match every time, yet neither sequence alone reveals anything", "Each photon secretly carries a printed instruction that nobody can read"],
          answer: 2,
          explain: "The correlation only shows up when results are compared over an ordinary channel, so no message is sent faster than light. Bell tests show that pre-printed instructions cannot reproduce the full set of quantum correlations."
        },
        {
          q: "Why does the chance of tunneling drop so dramatically when a barrier is made only slightly thicker?",
          choices: ["The wave inside the barrier decays exponentially with thickness", "Thicker barriers heat the electrons", "Electrons become heavier in thick barriers", "Photons absorb the electrons"],
          answer: 0,
          explain: "Inside the barrier the wave amplitude shrinks by a constant factor for every extra bit of thickness, so the probability falls roughly as e^(−2κL). This is why scanning tunneling microscopes can sense changes smaller than one atom."
        }
      ];

      const container = document.getElementById("quizContainer");
      questions.forEach(function (item, qi) {
        const block = document.createElement("div");
        block.className = "quantum-quiz-q";
        const qp = document.createElement("p");
        qp.textContent = (qi + 1) + ". " + item.q;
        block.appendChild(qp);
        const choices = document.createElement("div");
        choices.className = "quantum-choices";
        const feedback = document.createElement("p");
        feedback.className = "quantum-quiz-feedback";
        item.choices.forEach(function (text, ci) {
          const btn = document.createElement("button");
          btn.className = "quantum-choice";
          btn.innerHTML = '<span class="quantum-choice-dot"></span>' + text;
          btn.addEventListener("click", function () {
            if (block.dataset.answered) return;
            block.dataset.answered = "1";
            const correct = ci === item.answer;
            btn.classList.add(correct ? "correct" : "wrong");
            btn.querySelector(".quantum-choice-dot").textContent = correct ? "✓" : "✗";
            if (!correct) {
              choices.querySelectorAll(".quantum-choice")[item.answer].classList.add("correct");
              choices.querySelectorAll(".quantum-choice")[item.answer].querySelector(".quantum-choice-dot").textContent = "✓";
            }
            feedback.textContent = item.explain;
            feedback.classList.add("visible");
          });
          choices.appendChild(btn);
        });
        block.appendChild(choices);
        block.appendChild(feedback);
        container.appendChild(block);
      });
    })();
