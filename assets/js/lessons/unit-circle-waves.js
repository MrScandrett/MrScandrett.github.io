// Unit Circle and Waves: the circle, radians, triangles and wave labs.
// Loaded by lessons/mathematics/geometry-and-trigonometry/unit-circle-waves.html
(function () {
  "use strict";
  var TAU = Math.PI * 2;
  var SIN = "#2563eb", COS = "#ea580c", TAN = "#16a34a";
  function $(id) { return document.getElementById(id); }
  function fmt(n, d) { return (Math.abs(n) < 0.0005 ? 0 : n).toFixed(d == null ? 3 : d); }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function col() { return SimKit.theme.colors(); }
  function line(ctx, x1, y1, x2, y2, color, w, dash) {
    ctx.beginPath(); ctx.setLineDash(dash || []); ctx.strokeStyle = color; ctx.lineWidth = w || 1;
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
  }
  function dot(ctx, x, y, r, color) { ctx.beginPath(); ctx.fillStyle = color; ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function label(ctx, t, x, y, color, align, size) {
    ctx.fillStyle = color; ctx.font = "600 " + (size || 12) + "px 'IBM Plex Mono', monospace";
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.fillText(t, x, y);
  }
  function mk(id, boxId, draw) {
    var kit = SimKit.canvas2d($(id), { box: $(boxId), onResize: function () { draw(); } });
    return kit;
  }
  function piText(rad) {
    var deg = Math.round(rad * 180 / Math.PI);
    if (Math.abs(rad * 180 / Math.PI - deg) > 0.01) return rad.toFixed(3);
    if (deg === 0) return "0";
    var g = gcd(deg, 180), n = deg / g, d = 180 / g;
    return (n === 1 ? "π" : n + "π") + (d > 1 ? "/" + d : "");
  }

  /* ── Lab 1: unit circle ─────────────────────────────── */
  var theta = Math.PI / 4, playing = false, dragging = false;
  var ucCircle, ucWave;
  var EX = { 0: "0", 30: "1/2", 45: "√2/2", 60: "√3/2", 90: "1" };
  function exact(deg) {
    var d = ((Math.round(deg) % 360) + 360) % 360;
    if (d % 15 !== 0 || (d % 30 !== 0 && d % 45 !== 0)) return null;
    var ref = d <= 90 ? d : d <= 180 ? 180 - d : d <= 270 ? d - 180 : 360 - d;
    var sinRef = EX[ref], cosRef = EX[90 - ref];
    if (sinRef === undefined) return null;
    var sinNeg = d > 180, cosNeg = d > 90 && d < 270;
    return { s: (sinNeg && sinRef !== "0" ? "−" : "") + sinRef, c: (cosNeg && cosRef !== "0" ? "−" : "") + cosRef };
  }
  function geom(kit) {
    var w = kit.width, h = kit.height;
    return { w: w, h: h, cx: w / 2, cy: h / 2, r: Math.max(20, Math.min(w / 2 - 44, h / 2 - 36)) };
  }
  function drawCircle() {
    if (!ucCircle) return;
    var c = col(), g = geom(ucCircle), ctx = ucCircle.ctx, cs = Math.cos(theta), sn = Math.sin(theta);
    ctx.clearRect(0, 0, g.w, g.h);
    line(ctx, g.cx - g.r - 24, g.cy, g.cx + g.r + 24, g.cy, c.textMuted, 1);
    line(ctx, g.cx, g.cy - g.r - 24, g.cx, g.cy + g.r + 24, c.textMuted, 1);
    ctx.beginPath(); ctx.strokeStyle = c.text; ctx.lineWidth = 2; ctx.arc(g.cx, g.cy, g.r, 0, TAU); ctx.stroke();
    var px = g.cx + g.r * cs, py = g.cy - g.r * sn;
    if ($("uc-tan").checked && Math.abs(cs) > 0.02) {
      var ty = Math.max(-g.h, Math.min(g.h, g.cy - g.r * Math.tan(theta)));
      var side = cs > 0 ? 1 : -1;
      var tx = g.cx + side * g.r, tyy = g.cy - side * g.r * Math.tan(theta);
      tyy = Math.max(6, Math.min(g.h - 6, tyy));
      line(ctx, g.cx, g.cy, tx, tyy, TAN, 1, [4, 4]);
      line(ctx, tx, g.cy, tx, tyy, TAN, 3);
    }
    ctx.beginPath(); ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.arc(g.cx, g.cy, 22, 0, -theta, true); ctx.stroke();
    line(ctx, g.cx, g.cy, px, py, c.text, 2);
    line(ctx, g.cx, g.cy, px, g.cy, COS, 4);
    line(ctx, px, g.cy, px, py, SIN, 4);
    line(ctx, px, py, px, g.cy, SIN, 4);
    dot(ctx, px, py, 8, c.accent);
    label(ctx, "1", g.cx + g.r * cs / 2 - 10 * sn, g.cy - g.r * sn / 2 - 10 * cs, c.textMuted, "center", 11);
    label(ctx, "cos", (g.cx + px) / 2, g.cy + (sn >= 0 ? 14 : -14), COS, "center", 11);
    label(ctx, "sin", px + (cs >= 0 ? 16 : -16), (g.cy + py) / 2, SIN, "center", 11);
    label(ctx, "(" + fmt(cs, 2) + ", " + fmt(sn, 2) + ")", Math.max(50, Math.min(g.w - 50, px)), py + (sn >= 0 ? -18 : 18), c.text, "center", 11);
  }
  function drawWave() {
    if (!ucWave) return;
    var c = col(), ctx = ucWave.ctx, w = ucWave.width, h = ucWave.height;
    var g = geom(ucCircle || ucWave), r = g.r, cy = h / 2, x0 = 30, x1 = w - 16;
    function X(t) { return x0 + t / TAU * (x1 - x0); }
    ctx.clearRect(0, 0, w, h);
    line(ctx, x0, cy, x1, cy, c.textMuted, 1);
    for (var k = 0; k <= 4; k++) {
      var tx = X(k * Math.PI / 2);
      line(ctx, tx, cy - 5, tx, cy + 5, c.textMuted, 1);
      label(ctx, ["0", "π/2", "π", "3π/2", "2π"][k], tx, cy + 18, c.textMuted, k === 0 ? "left" : k === 4 ? "right" : "center", 10);
    }
    [1, -1].forEach(function (v) { line(ctx, x0, cy - v * r, x1, cy - v * r, c.textMuted, 0.6, [3, 4]); label(ctx, v > 0 ? "1" : "−1", 4, cy - v * r, c.textMuted, "left", 10); });
    [[Math.cos, COS], [Math.sin, SIN]].forEach(function (p) {
      ctx.beginPath(); ctx.strokeStyle = p[1]; ctx.lineWidth = 2.5;
      for (var i = 0; i <= 160; i++) { var t = i / 160 * TAU, y = cy - r * p[0](t); i ? ctx.lineTo(X(t), y) : ctx.moveTo(X(t), y); }
      ctx.stroke();
    });
    line(ctx, X(theta), cy - r - 10, X(theta), cy + r + 10, c.accent, 1.5, [4, 3]);
    dot(ctx, X(theta), cy - r * Math.cos(theta), 6, COS);
    dot(ctx, X(theta), cy - r * Math.sin(theta), 6, SIN);
    label(ctx, "cos", x1, 12, COS, "right", 12);
    label(ctx, "sin", x1 - 40, 12, SIN, "right", 12);
  }
  function updateUC(fromSlider) {
    var deg = theta * 180 / Math.PI, cs = Math.cos(theta), sn = Math.sin(theta);
    if (!fromSlider) $("uc-slider").value = Math.round(deg);
    $("uc-deg").textContent = Math.round(deg) + "°";
    $("uc-rad").textContent = piText(theta);
    $("uc-cos").textContent = fmt(cs);
    $("uc-sin").textContent = fmt(sn);
    $("uc-tanv").textContent = Math.abs(cs) < 0.001 ? "undefined" : fmt(sn / cs);
    $("uc-id").textContent = fmt(sn * sn + cs * cs);
    var ex = exact(deg);
    $("uc-exact").textContent = ex ? "Exact values: cos = " + ex.c + ", sin = " + ex.s : "";
    drawCircle(); drawWave();
  }
  ucCircle = mk("uc-circle", "uc-circle-box", drawCircle);
  ucWave = mk("uc-wave", "uc-wave-box", drawWave);
  var snaps = [0, 30, 45, 60, 90, 120, 135, 150, 180, 225, 270, 315, 360];
  snaps.forEach(function (d) {
    var b = document.createElement("button"); b.type = "button"; b.className = "tc-btn"; b.textContent = d + "°";
    b.addEventListener("click", function () { theta = d * Math.PI / 180; updateUC(); });
    $("uc-snaps").appendChild(b);
  });
  $("uc-slider").addEventListener("input", function (e) { theta = e.target.value * Math.PI / 180; updateUC(true); });
  $("uc-tan").addEventListener("change", drawCircle);
  $("uc-play").addEventListener("click", function () {
    playing = !playing; this.textContent = playing ? "⏸ Pause" : "▶ Spin";
  });
  function pointerAngle(e) {
    var rect = ucCircle.ctx.canvas.getBoundingClientRect();
    var a = Math.atan2(-(e.clientY - rect.top - rect.height / 2), e.clientX - rect.left - rect.width / 2);
    theta = (a + TAU) % TAU; updateUC();
  }
  var cv1 = $("uc-circle");
  cv1.addEventListener("pointerdown", function (e) { dragging = true; playing = false; $("uc-play").textContent = "▶ Spin"; try { cv1.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } pointerAngle(e); });
  cv1.addEventListener("pointermove", function (e) { if (dragging) pointerAngle(e); });
  cv1.addEventListener("pointerup", function () { dragging = false; });
  cv1.addEventListener("pointercancel", function () { dragging = false; });
  SimKit.loop(function (dt) { if (playing) { theta = (theta + dt * 0.9) % TAU; updateUC(); } }, { el: SimKit.stage('#uc-circle', '#uc-wave') });
  SimKit.theme.onChange(function () { drawCircle(); drawWave(); drawRad(); drawTri(); drawWv(); drawSum(); });

  /* ── Lab 2: radians ─────────────────────────────────── */
  var rad = 1, radKit;
  function drawRad() {
    if (!radKit) return;
    var c = col(), ctx = radKit.ctx, w = radKit.width, h = radKit.height;
    var rr = Math.max(14, Math.min((w - 48) / 6.6, h * 0.26)), cx = w / 2, cy = h * 0.4 - 4, by = h - 34, bx = (w - TAU * rr) / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath(); ctx.strokeStyle = c.textMuted; ctx.lineWidth = 1; ctx.arc(cx, cy, rr, 0, TAU); ctx.stroke();
    line(ctx, cx - rr - 16, cy, cx + rr + 16, cy, c.textMuted, 1);
    // radius reference
    line(ctx, cx, cy, cx + rr, cy, COS, 3);
    label(ctx, "r", cx + rr / 2, cy + 13, COS, "center", 12);
    // arc
    ctx.beginPath(); ctx.strokeStyle = SIN; ctx.lineWidth = 5; ctx.arc(cx, cy, rr, 0, -rad, true); ctx.stroke();
    line(ctx, cx, cy, cx + rr * Math.cos(rad), cy - rr * Math.sin(rad), c.text, 2);
    for (var k = 1; k <= Math.floor(rad); k++) dot(ctx, cx + rr * Math.cos(k), cy - rr * Math.sin(k), 3.5, COS);
    // ruler
    line(ctx, bx, by, bx + TAU * rr, by, c.textMuted, 1, [2, 4]);
    for (var i = 0; i < 7; i++) {
      var a = i * rr, b = Math.min((i + 1) * rr, rad * rr);
      if (i * rr >= rad * rr) break;
      ctx.fillStyle = i % 2 ? "rgba(37,99,235,0.85)" : "rgba(37,99,235,0.55)";
      ctx.fillRect(bx + a, by - 8, b - a, 16);
      if (b - a >= rr - 0.5) label(ctx, "r", bx + a + rr / 2, by, "#fff", "center", 12);
    }
    label(ctx, "arc unrolled: " + fmt(rad, 2) + " r", bx, by + 22, c.textMuted, "left", 11);
    label(ctx, "2π r", bx + TAU * rr, by + 22, c.textMuted, "right", 11);
  }
  function updateRad(v) {
    rad = v; $("rad-slider").value = v;
    $("rad-r").textContent = fmt(rad, 2);
    $("rad-d").textContent = fmt(rad * 180 / Math.PI, 1) + "°";
    $("rad-n").textContent = fmt(rad, 2);
    drawRad();
  }
  radKit = mk("rad-canvas", "rad-box", drawRad);
  $("rad-slider").addEventListener("input", function (e) { updateRad(+e.target.value); });
  [["1 radian", 1], ["π/2", Math.PI / 2], ["π", Math.PI], ["3π/2", 1.5 * Math.PI], ["2π", TAU]].forEach(function (p) {
    var b = document.createElement("button"); b.type = "button"; b.className = "tc-btn"; b.textContent = p[0];
    b.addEventListener("click", function () { updateRad(p[1]); });
    $("rad-snaps").appendChild(b);
  });

  /* ── Lab 3: SOH-CAH-TOA ─────────────────────────────── */
  var triKit, triMode = "sin";
  function drawTri() {
    if (!triKit) return;
    var c = col(), ctx = triKit.ctx, w = triKit.width, h = triKit.height;
    var a = +$("tri-angle").value * Math.PI / 180, H = +$("tri-hyp").value;
    var s = Math.min((w - 90) / 10, (h - 80) / 10) , opp = H * Math.sin(a), adj = H * Math.cos(a);
    var x0 = (w - adj * s) / 2, y0 = h - 40;
    var A = [x0, y0], B = [x0 + adj * s, y0], C = [B[0], y0 - opp * s];
    ctx.clearRect(0, 0, w, h);
    function side(p, q, color, on) { line(ctx, p[0], p[1], q[0], q[1], on ? color : c.textMuted, on ? 5 : 2.5); }
    var hi = { sin: ["opp", "hyp"], cos: ["adj", "hyp"], tan: ["opp", "adj"] }[triMode];
    side(A, B, COS, hi.indexOf("adj") >= 0);
    side(B, C, SIN, hi.indexOf("opp") >= 0);
    side(A, C, c.text, hi.indexOf("hyp") >= 0);
    var q = 12; ctx.strokeStyle = c.textMuted; ctx.lineWidth = 1.5; ctx.strokeRect(B[0] - q, B[1] - q, q, q);
    ctx.beginPath(); ctx.strokeStyle = c.accent; ctx.lineWidth = 2; ctx.arc(A[0], A[1], 30, 0, -a, true); ctx.stroke();
    label(ctx, "θ", A[0] + 40, A[1] - 8, c.accent, "left", 14);
    label(ctx, "adjacent", (A[0] + B[0]) / 2, y0 + 18, COS, "center", 12);
    label(ctx, "opposite", B[0] + 10, (B[1] + C[1]) / 2, SIN, w - B[0] < 90 ? "right" : "left", 12);
    label(ctx, "hypotenuse", (A[0] + C[0]) / 2 - 12, (A[1] + C[1]) / 2 - 14, c.text, "right", 12);
  }
  function updateTri() {
    var deg = +$("tri-angle").value, H = +$("tri-hyp").value, a = deg * Math.PI / 180;
    var opp = H * Math.sin(a), adj = H * Math.cos(a);
    $("tri-angle-v").textContent = deg + "°"; $("tri-hyp-v").textContent = H;
    $("tri-opp").textContent = fmt(opp, 2); $("tri-adj").textContent = fmt(adj, 2); $("tri-h").textContent = H;
    $("tri-ratio").textContent = fmt(triMode === "sin" ? opp / H : triMode === "cos" ? adj / H : opp / adj);
    drawTri();
  }
  triKit = mk("tri-canvas", "tri-box", drawTri);
  $("tri-angle").addEventListener("input", updateTri);
  $("tri-hyp").addEventListener("input", updateTri);
  $("tri-modes").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    triMode = b.dataset.mode;
    this.querySelectorAll("button").forEach(function (x) { x.classList.toggle("primary", x === b); });
    updateTri();
  });

  /* ── Lab 4: build a wave ────────────────────────────── */
  var wvKit, target = null;
  function wvParams() { return { A: +$("wv-A").value, B: +$("wv-B").value, C: +$("wv-C").value, D: +$("wv-D").value }; }
  function wave(p, x) { return p.A * Math.sin(p.B * (x - p.C)) + p.D; }
  function drawWv() {
    if (!wvKit) return;
    var c = col(), ctx = wvKit.ctx, w = wvKit.width, h = wvKit.height, cy = h / 2, sy = (h - 24) / 10, x0 = 26, x1 = w - 12, XR = 2 * TAU;
    function X(x) { return x0 + x / XR * (x1 - x0); }
    ctx.clearRect(0, 0, w, h);
    for (var v = -4; v <= 4; v++) { line(ctx, x0, cy - v * sy, x1, cy - v * sy, c.textMuted, v ? 0.4 : 1.2); if (v) label(ctx, "" + v, 4, cy - v * sy, c.textMuted, "left", 10); }
    for (var k = 0; k <= 4; k++) { var tx = X(k * Math.PI); line(ctx, tx, cy - 4, tx, cy + 4, c.textMuted, 1); if (k) label(ctx, k === 1 ? "π" : k + "π", tx, cy + 15, c.textMuted, "center", 10); }
    function plot(p, color, wdt, dash) {
      ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = wdt; ctx.setLineDash(dash || []);
      for (var i = 0; i <= 240; i++) { var x = i / 240 * XR, y = cy - wave(p, x) * sy; i ? ctx.lineTo(X(x), y) : ctx.moveTo(X(x), y); }
      ctx.stroke(); ctx.setLineDash([]);
    }
    if (target) plot(target, c.textMuted, 2.5, [6, 5]);
    plot(wvParams(), "#7c3aed", 3);
  }
  function updateWv() {
    var p = wvParams();
    $("wv-A-v").textContent = p.A; $("wv-B-v").textContent = p.B; $("wv-C-v").textContent = p.C; $("wv-D-v").textContent = p.D;
    $("wv-eq").textContent = "y = " + p.A + " sin(" + p.B + "(x " + (p.C < 0 ? "+ " + (-p.C) : "− " + p.C) + ")) " + (p.D < 0 ? "− " + (-p.D) : "+ " + p.D);
    var st = $("wv-status");
    if (target) {
      var ok = p.A === target.A && p.B === target.B && p.D === target.D &&
        (Math.abs(p.C - target.C) < 0.01 || (Math.abs(p.B * (p.C - target.C)) % TAU) < 0.01 || Math.abs((p.B * (p.C - target.C)) % TAU - TAU) < 0.01);
      st.textContent = ok ? "✔ Matched! Same wave. Which slider did you move first, and why?" : "Keep adjusting: match the height, the number of cycles, the slide, and the midline.";
      st.className = "tc-status" + (ok ? " ok" : "");
    }
    drawWv();
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  wvKit = mk("wv-canvas", "wv-box", drawWv);
  ["A", "B", "C", "D"].forEach(function (k) { $("wv-" + k).addEventListener("input", updateWv); });
  $("wv-target").addEventListener("click", function () {
    target = { A: pick([1, 1.5, 2, 2.5]), B: pick([1, 2, 3]), C: pick([-1, -0.5, 0.5, 1, 1.5]), D: pick([-1, 0, 1]) };
    updateWv();
  });
  $("wv-clear").addEventListener("click", function () {
    target = null; $("wv-status").textContent = "Target hidden. Build any wave you like."; $("wv-status").className = "tc-status"; drawWv();
  });
  updateWv();

  /* ── Lab 5: sum of harmonics ────────────────────────── */
  var sumKit, harmonics = [1, 3, 5, 7], amps = [1, 0, 0, 0];
  function drawSum() {
    if (!sumKit) return;
    var c = col(), ctx = sumKit.ctx, w = sumKit.width, h = sumKit.height, cy = h / 2, sy = (h - 30) / 3.4, x0 = 22, x1 = w - 12;
    function X(t) { return x0 + t / TAU * (x1 - x0); }
    ctx.clearRect(0, 0, w, h);
    line(ctx, x0, cy, x1, cy, c.textMuted, 1);
    [1, -1].forEach(function (v) { line(ctx, x0, cy - v * sy, x1, cy - v * sy, c.textMuted, 0.5, [3, 4]); });
    harmonics.forEach(function (n, j) {
      if (!amps[j]) return;
      ctx.beginPath(); ctx.strokeStyle = "rgba(219,39,119,0.35)"; ctx.lineWidth = 1.5;
      for (var i = 0; i <= 200; i++) { var t = i / 200 * TAU, y = cy - amps[j] * Math.sin(n * t) * sy; i ? ctx.lineTo(X(t), y) : ctx.moveTo(X(t), y); }
      ctx.stroke();
    });
    ctx.beginPath(); ctx.strokeStyle = "#db2777"; ctx.lineWidth = 3;
    for (var i = 0; i <= 300; i++) {
      var t = i / 300 * TAU, s = 0;
      harmonics.forEach(function (n, j) { s += amps[j] * Math.sin(n * t); });
      var y = cy - s * sy; i ? ctx.lineTo(X(t), y) : ctx.moveTo(X(t), y);
    }
    ctx.stroke();
  }
  function setAmps(a) { amps = a.slice(); harmonics.forEach(function (_, j) { $("sum-s" + j).value = amps[j]; $("sum-v" + j).textContent = (+amps[j]).toFixed(2); }); drawSum(); }
  harmonics.forEach(function (n, j) {
    var l = document.createElement("label");
    l.innerHTML = "sin " + (n === 1 ? "" : n) + "x <input id=\"sum-s" + j + "\" type=\"range\" min=\"0\" max=\"1\" step=\"0.01\" value=\"" + amps[j] + "\" style=\"--card-accent:#db2777\" /> <span class=\"tc-mono\" id=\"sum-v" + j + "\">" + amps[j].toFixed(2) + "</span>";
    $("sum-sliders").appendChild(l);
    l.querySelector("input").addEventListener("input", function (e) { amps[j] = +e.target.value; $("sum-v" + j).textContent = amps[j].toFixed(2); drawSum(); });
  });
  sumKit = mk("sum-canvas", "sum-box", drawSum);
  $("sum-square").addEventListener("click", function () { setAmps([1, 1 / 3, 1 / 5, 1 / 7]); });
  $("sum-reset").addEventListener("click", function () { setAmps([1, 0, 0, 0]); });

  /* ── Practice ───────────────────────────────────────── */
  document.querySelectorAll(".tc-practice-item").forEach(function (item) {
    var input = item.querySelector("input"), fb = item.querySelector(".fb");
    function check() {
      var v = parseFloat(input.value);
      if (isNaN(v)) { fb.textContent = "Enter a number."; fb.className = "fb no"; return; }
      var ok = Math.abs(v - parseFloat(item.dataset.answer)) <= 0.05;
      fb.textContent = ok ? "✔ Correct." : "Not yet. Hint: " + item.dataset.hint;
      fb.className = "fb " + (ok ? "ok" : "no");
    }
    item.querySelector("button").addEventListener("click", check);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
  });

  updateUC(); updateRad(1); updateTri();
})();
