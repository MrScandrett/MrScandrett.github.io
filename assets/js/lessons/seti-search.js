// SETI Search: the Arecibo message decoder, the Wow! signal and the Drake equation.
// Loaded by lessons/cosmology/seti-search.html
/* ── 1. Tab switching ── */
(function() {
  var tabs = document.querySelectorAll('.am-tab-btn');
  var panels = document.querySelectorAll('.am-tab-panel');
  tabs.forEach(function(btn) {
    btn.addEventListener('click', function() {
      var target = btn.dataset.tab;
      tabs.forEach(function(t) { t.classList.toggle('am--active', t.dataset.tab === target); });
      panels.forEach(function(p) {
        p.classList.toggle('am--visible', p.id === 'panel-' + target);
      });
      // Lazy-init canvases on first reveal
      if (target === 'wow' && !window._wowInit) { window._wowInit = true; initWow(); }
      if (target === 'drake' && !window._drakeInit) { window._drakeInit = true; initDrake(); }
      window.scrollTo(0, 0);
    });
  });
})();

/* ── 2. Arecibo decoder (original IIFE) ── */
(function () {

  // ── Section definitions ──────────────────────────────────────────────
  var SECTIONS = [
    {
      id: 0, name: "Numbers 1–10", rows: [0, 3],
      color: "#ffffff",
      desc: "Binary keys for reading the message, written right-to-left from 1 to 10."
    },
    {
      id: 1, name: "Atomic Numbers", rows: [4, 8],
      color: "#ac0fc6",
      desc: "Elements essential to life: H, C, N, O, and P."
    },
    {
      id: 2, name: "Chemical Formulas", rows: [9, 29],
      color: "#10ce0e",
      desc: "The sugars and bases in DNA nucleotides."
    },
    {
      id: 3, name: "DNA Double Helix", rows: [30, 46],
      color: "#0e72ff",
      desc: "A stylized double helix. The center count records a 1974 estimate of DNA nucleotides, not today's genome measurement."
    },
    {
      id: 4, name: "Human Figure", rows: [47, 54],
      color: "#e60718",
      desc: "A human outline. Nearby values encode an average height and Earth's approximate 1974 population."
    },
    {
      id: 5, name: "Solar System", rows: [55, 59],
      color: "#f8ff11",
      desc: "Earth's position relative to the Sun, with Earth shifted upward toward the human."
    },
    {
      id: 6, name: "Arecibo Telescope", rows: [60, 72],
      color: "#ac0fc6",
      desc: "The hardware that sent the message. The bottom rows encode the dish diameter and support legs."
    },
    {
      id: 7, name: "Measurements & Counts",
      color: "#ffffff",
      desc: "White bits representing height, population, and dimensions scattered through the image."
    }
  ];

  // ── Actual 1679-bit Arecibo message ──────────────────────────────────
  // 21 groups of 80 bits = 1680 chars; trimmed to 1679 (= 23 × 73).
  // Historical message written by Frank Drake with input from colleagues, Nov. 16, 1974.
  var RAW = (
    "00000010101010000000000001010000010100000001001000100010001001011001010101010101" +
    "01010010010000000000000000000000000000000000000110000000000000000000110100000000" +
    "00000000000110100000000000000000010101000000000000000000111110000000000000000000" +
    "00000000000001100001110001100001100010000000000000110010000110100011000110000110" +
    "10111110111110111110111110000000000000000000000000010000000000000000010000000000" +
    "00000000000000000010000000000000000011111100000000000001111100000000000000000000" +
    "00011000011000011100011000100000001000000000100001101000011000111001101011111011" +
    "11101111101111100000000000000000000000000100000011000000000100000000000110000000" +
    "00000000100000110000000000111111000001100000011111000000000011000000000000010000" +
    "00001000000001000001000000110000000100000001100001100000010000000000110001000011" +
    "00000000000000011001100000000000001100010000110000000001100001100000010000000100" +
    "00001000000001000001000000011000000001000100000000110000000010001000000000100000" +
    "00100000100000001000000010000000100000000000011000000000110000000011000000000100" +
    "01110101100000000000100000001000000000000001000001111100000000000010000101110100" +
    "10110110000001001110010011111110111000011100000110111000000000101000001110110010" +
    "00000101000001111110010000001010000011000000100000110110000000000000000000000000" +
    "00000000001110000010000000000000011101010001010101010100111000000000101010100000" +
    "00000000000101000000000000001111100000000000000001111111110000000000001110000000" +
    "11100000000011000000000001100000001101000000000101100000110011000000011001100001" +
    "00010100000101000100001000100100010010001000000001000101000100000000000010000100" +
    "00100000000000010000000001000000000000001001010000000000011110011111010011110001"
  ).slice(0, 1679);

  // Split into 73 rows of 23 columns
  var ROWS = [];
  for (var _r = 0; _r < 73; _r++) ROWS.push(RAW.slice(_r * 23, _r * 23 + 23));

  var NCOLS = 23;
  var NROWS = 73;

  // Map each row to a section id
  function sectionForRow(r) {
    for (var i = 0; i < SECTIONS.length; i++) {
      var rows = SECTIONS[i].rows;
      if (!rows) continue;
      if (r >= rows[0] && r <= rows[1]) return i;
    }
    return -1;
  }

  // ── Canvas setup ─────────────────────────────────────────────────────
  var canvas = document.getElementById("areciboCanvas");
  var ctx = canvas.getContext("2d");
  var CELL = 10; // pixels per cell at zoom 1× (canvas units)
  var ZOOM_LEVELS = [6, 8, 10, 12, 14];
  var zoomIdx = 2;

  function applyZoom() {
    CELL = ZOOM_LEVELS[zoomIdx];
    canvas.width  = NCOLS * CELL;
    canvas.height = NROWS * CELL;
    document.getElementById("zoomLabel").textContent = ZOOM_LEVELS[zoomIdx] / 10 * 10 + "×";
    draw();
  }

  window.setZoom = function(dir) {
    zoomIdx = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, zoomIdx + dir));
    applyZoom();
  };

  // Mode: 'color' | 'bw'
  var mode = "color";
  window.setMode = function(m) {
    mode = m;
    document.getElementById("btnColor").classList.toggle("am-btn--active", m === "color");
    document.getElementById("btnBW").classList.toggle("am-btn--active", m === "bw");
    if (animating) return;
    draw();
  };

  function pixelColor(r, c, bit) {
    if (!bit || bit === "0") return null;
    if (mode === "bw") return "#fff";
    var sid = sectionForRow(r);
    if (sid < 0) return "#fff";
    var sec = SECTIONS[sid];
    
    // 1. Human Head & Body
    if ((r === 45 || r === 46) && c === 10) return "#e60718";
    if (r >= 47 && r <= 54 && c >= 6 && c <= 14) return "#e60718";
    // 2. Human Flanking Data (Population and Height)
    if (r >= 45 && r <= 54 && (c <= 5 || c >= 15)) return "#ffffff";
    // 3. DNA Spine (Encodes nucleotide count, spans into Formulas section)
    if (r >= 26 && r <= 44 && (c === 10 || c === 11)) return "#ffffff";

    // Telescope: diameter row (white) sits above the support-leg row (blue)
    if (sid === 6) return (r === 71) ? "#ffffff" : (r === 72 ? "#0e72ff" : sec.color);
    return sec.color;
  }

  function draw(revealUpTo) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    var limit = (revealUpTo !== undefined) ? revealUpTo : NROWS * NCOLS;
    for (var r = 0; r < NROWS; r++) {
      var rowStr = ROWS[r] || "";
      for (var c = 0; c < NCOLS; c++) {
        var idx = r * NCOLS + c;
        if (idx >= limit) return;
        var bit = rowStr[c];
        var col = pixelColor(r, c, bit);
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(c * CELL, r * CELL, CELL - 1, CELL - 1);
        }
      }
    }
  }

  // ── Animate decode ───────────────────────────────────────────────────
  var animating = false;
  var animFrame;
  window.animateDecode = function() {
    if (animating) return;
    animating = true;
    document.getElementById("btnAnim").textContent = "⏸ Decoding…";
    var total = NROWS * NCOLS;
    var current = 0;
    var speed = 12; // bits per frame

    function step() {
      current += speed;
      if (current >= total) { current = total; animating = false; document.getElementById("btnAnim").textContent = "▶ Decode"; }
      draw(current);
      if (animating) animFrame = SimKit.frame('#areciboCanvas', step);
    }
    draw(0);
    animFrame = SimKit.frame('#areciboCanvas', step);
  };

  // ── Hover / click to identify section ────────────────────────────────
  function getRC(e) {
    var rect = canvas.getBoundingClientRect();
    var scaleX = canvas.width  / rect.width;
    var scaleY = canvas.height / rect.height;
    var x = (e.clientX - rect.left)  * scaleX;
    var y = (e.clientY - rect.top)   * scaleY;
    return { r: Math.floor(y / CELL), c: Math.floor(x / CELL) };
  }

  function highlightSection(rc) {
    var sid = sectionForRow(rc.r);
    if (sid < 0) return;
    var sec = SECTIONS[sid];
    document.getElementById("sectionDot").style.background = sec.color;
    document.getElementById("sectionName").textContent = sec.name;
    document.getElementById("sectionDesc").textContent = sec.desc;
    document.getElementById("sectionBar").style.borderColor = sec.color + "55";
    // Sidebar highlight
    document.querySelectorAll(".am-section-item").forEach(function(el) {
      el.classList.toggle("am--selected", +el.dataset.sid === sid);
      if (+el.dataset.sid === sid) el.style.setProperty("--sc", sec.color);
    });
  }

  canvas.addEventListener("mousemove", function(e) { if (!animating) highlightSection(getRC(e)); });
  canvas.addEventListener("click",     function(e) { highlightSection(getRC(e)); });

  // ── Build sidebar section list ────────────────────────────────────────
  var list = document.getElementById("sectionList");
  SECTIONS.forEach(function(sec, idx) {
    var div = document.createElement("div");
    div.className = "am-section-item";
    div.dataset.sid = idx;
    var sub = sec.rows ? ("Rows " + (sec.rows[0] + 1) + "–" + (sec.rows[1] + 1)) : "Scattered";
    div.innerHTML =
      '<div class="am-swatch" style="background:' + sec.color + '"></div>' +
      '<div>' +
        '<div class="am-section-item-name">' + sec.name + '</div>' +
        '<div class="am-section-item-sub">' + sub + '</div>' +
      '</div>';
    div.addEventListener("click", function() {
      document.querySelectorAll(".am-section-item").forEach(function(el){ el.classList.remove("am--selected"); });
      div.classList.add("am--selected");
      div.style.setProperty("--sc", sec.color);
      document.getElementById("sectionDot").style.background = sec.color;
      document.getElementById("sectionName").textContent = sec.name;
      document.getElementById("sectionDesc").textContent = sec.desc;
      document.getElementById("sectionBar").style.borderColor = sec.color + "55";
    });
    list.appendChild(div);
  });

  // ── Init ─────────────────────────────────────────────────────────────
  applyZoom();

})();

/* ── 3. Wow! Signal canvas ── */
function initWow() {
  var c = document.getElementById('wowCanvas');
  if (!c) return;
  var ctx = c.getContext('2d');
  var W = c.width, H = c.height;
  // Deterministic context values plus the midpoint of each 6EQUJ5 code range.
  // The surrounding values are illustrative; only the six marked samples reproduce the code.
  var data = [1.3,1.8,1.2,2.1,1.5,1.1,2.4,1.6,1.2,1.9,1.4,2.2,1.7,1.1,2.0,1.5,
    6.5,14.5,26.5,30.5,19.5,5.5,
    1.7,1.2,2.1,1.4,1.8,1.3,2.2,1.5,1.1,1.9,1.6,2.0,1.3,1.7,1.2,1.8];
  var signalStart = 16;
  var signalEnd = 21;

  function drawWow(hoverIdx) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, W, H);
    var maxV = 35;
    var padLeft = 40;
    var padRight = 10;
    var padTop = 20;
    var padBottom = 20;
    var graphW = W - padLeft - padRight;
    var graphH = H - padTop - padBottom;
    var baseY = H - padBottom;

    // Grid lines
    ctx.strokeStyle = 'rgba(40,200,120,0.15)';
    ctx.lineWidth = 1;
    for (var g = 0; g <= maxV; g += 5) {
      var gy = baseY - (g / maxV) * graphH;
      ctx.beginPath(); ctx.moveTo(padLeft, gy); ctx.lineTo(W - padRight, gy); ctx.stroke();
      ctx.fillStyle = 'rgba(160,220,190,0.4)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(g, padLeft - 4, gy + 3);
    }
    // Bars
    for (var i = 0; i < data.length; i++) {
      var x = padLeft + i * (graphW / data.length);
      var bw = (graphW / data.length) - 1.5;
      var bh = (data[i] / maxV) * graphH;
      var y = baseY - bh;
      var isSignal = i >= signalStart && i <= signalEnd;
      ctx.fillStyle = isSignal ? '#ff4444' : 'rgba(68,136,255,0.6)';
      if (i === hoverIdx) ctx.fillStyle = '#6ee8b0';
      ctx.fillRect(x, y, bw, bh);
      // Signal labels
      if (isSignal) {
        var labels = {16:'6',17:'E',18:'Q',19:'U',20:'J',21:'5'};
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], x + bw/2, y - 4);
      }
    }
    // Hover tooltip
    if (hoverIdx >= 0 && hoverIdx < data.length) {
      var tx = padLeft + hoverIdx * (graphW / data.length) + (graphW / data.length) / 2;
      var ty = padTop - 5;
      
      var tooltipX = Math.max(padLeft + 35, Math.min(W - padRight - 35, tx));
      
      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      ctx.fillRect(tooltipX - 35, ty - 14, 70, 20);
      ctx.fillStyle = '#6ee8b0';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      
      var isSignal = hoverIdx >= signalStart && hoverIdx <= signalEnd;
      var valStr = data[hoverIdx].toFixed(1);
      ctx.fillText(valStr + ' sigma', tooltipX, ty);
    }
    // Axis label
    ctx.fillStyle = 'rgba(160,220,190,0.5)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('12-second samples →', W/2, H - 4);
    ctx.save();
    ctx.translate(11, H/2);
    ctx.rotate(-Math.PI/2);
    ctx.fillText('standard deviations above baseline', 0, 0);
    ctx.restore();
  }

  drawWow(-1);

  c.addEventListener('mousemove', function(e) {
    var rect = c.getBoundingClientRect();
    var mx = (e.clientX - rect.left) * (c.width / rect.width);
    var idx = Math.floor((mx - 40) / ((W - 50) / data.length));
    drawWow(idx);
  });
  c.addEventListener('mouseleave', function() { drawWow(-1); });
}

/* ── 4. Drake Equation calculator ── */
function initDrake() {
  var sliders = document.querySelectorAll('#panel-drake input[type="range"]');
  var resultEl = document.getElementById('drakeResult');
  var markerEl = document.getElementById('drakeMarker');
  function updateDrake() {
    var N = 1;
    sliders.forEach(function(s) {
      var val = parseFloat(s.value);
      if (s.id === 'sliderL') val = Math.pow(10, val);
      N *= val;
      var valEl = document.getElementById(s.id + 'Val');
      if (valEl) {
        valEl.textContent = s.id === 'sliderL' ? Math.round(val).toLocaleString() : val.toLocaleString();
      }
    });
    if (resultEl) {
      resultEl.textContent = N < 1 ? Number(N.toPrecision(3)).toString() : Math.round(N).toLocaleString();
    }
    if (markerEl) {
      var logN = Math.log10(Math.max(0.1, N));
      markerEl.style.left = Math.max(0, Math.min(100, ((logN + 1) / 7) * 100)) + '%';
    }
  }
  sliders.forEach(function(s) {
    s.addEventListener('input', updateDrake);
  });
  document.querySelectorAll('.am-drake-preset').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var values = btn.dataset.values.split(',');
      sliders.forEach(function(slider, i) { slider.value = values[i]; });
      updateDrake();
    });
  });
  updateDrake();
}

// Illustrative search-space grid. Kept deliberately unlabeled as a measured fraction.
document.querySelectorAll('.am-haystack').forEach(function(grid) {
  for (var i = 0; i < 108; i++) grid.appendChild(document.createElement('span'));
});

/* ── 5. Fermi accordion ── */
(function() {
  document.querySelectorAll('.am-accordion-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      var body = btn.nextElementSibling;
      var isOpen = btn.classList.contains('am--open');
      // Close all
      document.querySelectorAll('.am-accordion-btn').forEach(function(b) { b.classList.remove('am--open'); });
      document.querySelectorAll('.am-accordion-body').forEach(function(b) { b.classList.remove('am--open'); });
      // Toggle this one
      if (!isOpen) {
        btn.classList.add('am--open');
        body.classList.add('am--open');
      }
    });
  });
})();

/* ── 6. Golden Record exhibit ── */
(function() {
  var recordTabs = Array.from(document.querySelectorAll('.am-record-tab'));
  var recordPanes = Array.from(document.querySelectorAll('.am-record-pane'));

  function openRecordPane(tab, moveFocus) {
    var target = tab.dataset.recordPane;
    recordTabs.forEach(function(candidate) {
      candidate.setAttribute('aria-selected', String(candidate === tab));
      candidate.tabIndex = candidate === tab ? 0 : -1;
    });
    recordPanes.forEach(function(pane) {
      var active = pane.id === 'record-pane-' + target;
      pane.classList.toggle('am--visible', active);
      pane.hidden = !active;
    });
    if (moveFocus) tab.focus();
  }

  recordTabs.forEach(function(tab, index) {
    tab.tabIndex = index === 0 ? 0 : -1;
    tab.addEventListener('click', function() { openRecordPane(tab, false); });
    tab.addEventListener('keydown', function(event) {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return;
      event.preventDefault();
      var nextIndex = index;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % recordTabs.length;
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + recordTabs.length) % recordTabs.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = recordTabs.length - 1;
      openRecordPane(recordTabs[nextIndex], true);
    });
  });

  var greetingLanguage = document.getElementById('greetingLanguage');
  var greetingMessage = document.getElementById('greetingMessage');
  var greetingsAudio = document.getElementById('goldenGreetingsAudio');
  var greetingClipEnd = null;

  if (greetingsAudio) {
    greetingsAudio.addEventListener('timeupdate', function() {
      if (greetingClipEnd !== null && greetingsAudio.currentTime >= greetingClipEnd) {
        greetingsAudio.pause();
        greetingClipEnd = null;
      }
    });
  }

  document.querySelectorAll('.am-greeting-btn').forEach(function(button) {
    button.addEventListener('click', function() {
      document.querySelectorAll('.am-greeting-btn').forEach(function(candidate) {
        candidate.classList.toggle('am--active', candidate === button);
      });
      greetingLanguage.textContent = button.dataset.language + ' · English translation';
      greetingMessage.textContent = '“' + button.dataset.greeting + '”';
      if (greetingsAudio) {
        var start = Number(button.dataset.start);
        var end = Number(button.dataset.end);
        var playClip = function() {
          greetingsAudio.currentTime = start;
          greetingClipEnd = end;
          greetingsAudio.play().catch(function() {});
        };
        if (greetingsAudio.readyState >= 1) playClip();
        else greetingsAudio.addEventListener('loadedmetadata', playClip, { once: true });
      }
    });
  });
})();
