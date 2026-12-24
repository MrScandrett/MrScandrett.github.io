// Titration: the burette and flask, pH calculation and curve.
// Loaded by lessons/chemistry/titration.html
(function () {

  /* ── State ── */
  var mHCl   = 0.10;   // mol/L
  var mNaOH  = 0.10;   // mol/L
  var vHCl   = 25.0;   // mL
  var vNaOH  = 0.0;    // mL added so far
  var phHistory = [];   // [{x: volAdded, y: pH}]

  /* ── pH calculation for strong acid / strong base ── */
  function calcPH(vAcid_mL, mAcid, vBase_mL, mBase) {
    var molesAcid = mAcid * (vAcid_mL / 1000);
    var molesBase = mBase * (vBase_mL / 1000);
    var totalVol  = (vAcid_mL + vBase_mL) / 1000; // L
    if (totalVol <= 0) return 7;
    var diff = molesAcid - molesBase;
    if (Math.abs(diff) < 1e-10) return 7.0; // equivalence
    if (diff > 0) {
      // excess acid
      var cH = diff / totalVol;
      return -Math.log10(cH);
    } else {
      // excess base
      var cOH = (-diff) / totalVol;
      var pOH = -Math.log10(cOH);
      return 14 - pOH;
    }
  }

  function equivalenceVol() {
    return (mHCl * vHCl) / mNaOH; // mL
  }

  /* ── Flask color ── */
  function flaskColor(pH) {
    if (pH < 7.5) return 'rgba(255,255,200,0.85)';   // colorless/yellow-tinted (HCl solution)
    if (pH < 8.2) return 'rgba(255,230,230,0.85)';   // very pale pink
    if (pH < 9.5) return 'rgba(255,140,180,0.85)';   // pink
    return 'rgba(210,50,120,0.85)';                   // deep pink/magenta
  }

  /* ── Canvas ── */
  var canvas = document.getElementById('ti-canvas');
  var ctx    = canvas.getContext('2d');

  function drawBurette(W, H, fillFrac) {
    // burette body: left third of canvas
    var bx = W * 0.16;
    var bTop = H * 0.04;
    var bBot = H * 0.55;
    var bW   = W * 0.06;
    var bH   = bBot - bTop;

    // Glass body
    ctx.strokeStyle = '#aac';
    ctx.lineWidth   = 1.5;
    ctx.fillStyle   = 'rgba(200,220,255,0.15)';
    ctx.beginPath();
    ctx.roundRect(bx - bW/2, bTop, bW, bH, 3);
    ctx.fill();
    ctx.stroke();

    // Liquid inside burette (NaOH = pale blue)
    var liquidH = bH * fillFrac;
    ctx.fillStyle = 'rgba(140,200,255,0.55)';
    ctx.beginPath();
    ctx.roundRect(bx - bW/2 + 1.5, bTop + (bH - liquidH), bW - 3, liquidH, 2);
    ctx.fill();

    // Graduations
    ctx.strokeStyle = 'rgba(80,100,140,0.4)';
    ctx.lineWidth   = 0.8;
    for (var i = 0; i <= 10; i++) {
      var gy = bTop + (bH / 10) * i;
      ctx.beginPath();
      ctx.moveTo(bx - bW/2 - 3, gy);
      ctx.lineTo(bx - bW/2, gy);
      ctx.stroke();
    }

    // Stopcock
    ctx.fillStyle   = '#8899bb';
    ctx.strokeStyle = '#667799';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.ellipse(bx, bBot + 4, bW * 0.7, 5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Tip / drip line
    ctx.strokeStyle = 'rgba(140,200,255,0.6)';
    ctx.lineWidth   = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx, bBot + 9);
    ctx.lineTo(bx, bBot + 18);
    ctx.stroke();

    // Drop
    ctx.fillStyle = 'rgba(100,180,255,0.7)';
    ctx.beginPath();
    ctx.arc(bx, bBot + 22, 3, 0, Math.PI * 2);
    ctx.fill();

    // Label
    ctx.font      = '600 9px Inter,sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.textAlign = 'center';
    ctx.fillText('NaOH', bx, bTop - 4);
  }

  function drawFlask(W, H, pH, volAdded) {
    // Erlenmeyer flask: center of canvas
    var fx  = W * 0.44;
    var fTopY = H * 0.35;
    var fMidY = H * 0.52;
    var fBotY = H * 0.92;
    var neckW = W * 0.06;
    var bodyW = W * 0.28;

    // Flask outline path
    ctx.beginPath();
    ctx.moveTo(fx - neckW/2, fTopY);
    ctx.lineTo(fx - neckW/2, fMidY);
    ctx.bezierCurveTo(fx - neckW/2 - bodyW*0.3, fMidY + (fBotY-fMidY)*0.3,
                      fx - bodyW/2,              fMidY + (fBotY-fMidY)*0.6,
                      fx - bodyW/2,              fBotY);
    ctx.lineTo(fx + bodyW/2, fBotY);
    ctx.bezierCurveTo(fx + bodyW/2,              fMidY + (fBotY-fMidY)*0.6,
                      fx + neckW/2 + bodyW*0.3,  fMidY + (fBotY-fMidY)*0.3,
                      fx + neckW/2,              fMidY);
    ctx.lineTo(fx + neckW/2, fTopY);
    ctx.closePath();

    // Fill with solution color
    var col = flaskColor(pH);
    ctx.fillStyle = col;
    ctx.fill();
    // Glass outline
    ctx.strokeStyle = 'rgba(100,130,180,0.5)';
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    // Liquid surface line inside flask
    var surfY = fMidY + (fBotY - fMidY) * 0.25;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(fx - bodyW * 0.3, surfY);
    ctx.lineTo(fx + bodyW * 0.3, surfY);
    ctx.stroke();

    // Flask label
    ctx.font      = '700 9px Inter,sans-serif';
    ctx.fillStyle = 'rgba(60,60,80,0.7)';
    ctx.textAlign = 'center';
    ctx.fillText('HCl + indicator', fx, fBotY + 12);
  }

  function drawPHCurve(W, H) {
    var gx = W * 0.62;
    var gy = H * 0.06;
    var gw = W * 0.34;
    var gh = H * 0.80;

    // Graph background
    ctx.fillStyle = 'rgba(248,249,252,0.9)';
    ctx.strokeStyle = 'rgba(180,190,210,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(gx, gy, gw, gh, 6);
    ctx.fill(); ctx.stroke();

    // Grid lines (pH 2, 4, 7, 10, 12)
    var phs = [2, 4, 7, 10, 12];
    ctx.strokeStyle = 'rgba(180,190,210,0.35)';
    ctx.lineWidth   = 0.7;
    ctx.font        = '9px Inter,sans-serif';
    ctx.fillStyle   = '#94a3b8';
    ctx.textAlign   = 'right';
    for (var i = 0; i < phs.length; i++) {
      var py = gy + gh - (phs[i] / 14) * gh;
      ctx.beginPath(); ctx.moveTo(gx, py); ctx.lineTo(gx + gw, py); ctx.stroke();
      ctx.fillText(phs[i], gx - 3, py + 3);
    }

    // Equivalence point vertical line
    var eqV  = equivalenceVol();
    var maxV = eqV * 2.2;
    if (maxV < 5) maxV = 5;
    var eqX = gx + (eqV / maxV) * gw;
    ctx.strokeStyle = 'rgba(255,55,95,0.3)';
    ctx.lineWidth   = 1;
    ctx.setLineDash([3,3]);
    ctx.beginPath(); ctx.moveTo(eqX, gy); ctx.lineTo(eqX, gy + gh); ctx.stroke();
    ctx.setLineDash([]);

    // Axes labels
    ctx.font      = '600 8px Inter,sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText('pH', gx + gw / 2, gy - 2);
    ctx.fillText('Eq.pt', eqX, gy + gh + 10);

    // pH curve line
    if (phHistory.length > 1) {
      ctx.beginPath();
      ctx.strokeStyle = '#ff375f';
      ctx.lineWidth   = 2;
      for (var j = 0; j < phHistory.length; j++) {
        var pt = phHistory[j];
        var px2 = gx + (pt.v / maxV) * gw;
        var py2 = gy + gh - (pt.ph / 14) * gh;
        if (j === 0) ctx.moveTo(px2, py2);
        else         ctx.lineTo(px2, py2);
      }
      ctx.stroke();

      // Current point dot
      var last = phHistory[phHistory.length - 1];
      var lx   = gx + (last.v / maxV) * gw;
      var ly   = gy + gh - (last.ph / 14) * gh;
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ff375f';
      ctx.fill();
    }
  }

  function draw() {
    var W = canvas.offsetWidth || 480;
    var H = 280;
    canvas.width  = W;
    canvas.height = H;

    ctx.fillStyle = '#f7f8fa';
    ctx.fillRect(0, 0, W, H);

    var ph    = calcPH(vHCl, mHCl, vNaOH, mNaOH);
    var eqV   = equivalenceVol();
    // burette fill: starts full (50 mL), depletes as we add
    var buretteFill = Math.max(0, 1 - vNaOH / 50);

    drawBurette(W, H, buretteFill);
    drawFlask(W, H, ph, vNaOH);
    drawPHCurve(W, H);

    // Update readouts
    var phStr    = isFinite(ph) ? ph.toFixed(2) : '7.00';
    var statusStr = vNaOH < eqV * 0.99 ? 'Pre-Eq.'
                  : vNaOH < eqV * 1.01 ? 'Equiv. Pt!'
                  : 'Post-Eq.';
    document.getElementById('ti-r-vol').textContent    = vNaOH.toFixed(2) + ' mL';
    document.getElementById('ti-r-ph').textContent     = phStr;
    document.getElementById('ti-r-status').textContent = statusStr;
  }

  function addVolume(mL) {
    vNaOH += mL;
    var ph = calcPH(vHCl, mHCl, vNaOH, mNaOH);
    phHistory.push({ v: vNaOH, ph: isFinite(ph) ? ph : 7 });
    draw();
  }

  /* ── Public controls ── */
  window.tiAddDrop = function() { addVolume(0.05); };
  window.tiAdd1mL  = function() { addVolume(1.0);  };
  window.tiReset   = function() {
    vNaOH = 0; phHistory = [];
    draw();
  };

  /* ── Sliders ── */
  document.getElementById('ti-hcl').addEventListener('input', function() {
    mHCl = parseInt(this.value) * 0.10;
    document.getElementById('ti-hcl-val').textContent = mHCl.toFixed(2) + ' M';
    tiReset();
  });
  document.getElementById('ti-naoh').addEventListener('input', function() {
    mNaOH = parseInt(this.value) * 0.10;
    document.getElementById('ti-naoh-val').textContent = mNaOH.toFixed(2) + ' M';
    tiReset();
  });
  document.getElementById('ti-vol').addEventListener('input', function() {
    vHCl = parseInt(this.value);
    document.getElementById('ti-vol-val').textContent = vHCl + ' mL';
    tiReset();
  });

  /* ── Initial draw ── */
  draw();
  // Seed with first point (pH at zero addition)
  var ph0 = calcPH(vHCl, mHCl, 0, mNaOH);
  phHistory.push({ v: 0, ph: isFinite(ph0) ? ph0 : 1 });
  draw();

  /* ── Practice helpers ── */
  window.tiCheck = function(n, correct, tol) {
    var val  = parseFloat(document.getElementById('tians-' + n).value);
    var fb   = document.getElementById('tifb-' + n);
    var hint = document.getElementById('tihint-' + n);
    if (isNaN(val)) { fb.textContent = 'Enter a number.'; fb.className = 'cl-feedback err'; return; }
    if (Math.abs(val - correct) <= tol) {
      fb.textContent = 'Correct!'; fb.className = 'cl-feedback ok'; hint.style.display = 'none';
    } else {
      fb.textContent = 'Not quite. Try again.'; fb.className = 'cl-feedback err'; hint.style.display = 'block';
    }
  };
  window.tiCheckText = function(n, correct) {
    var el   = document.getElementById('tians-' + n);
    var val  = el.value.toLowerCase().trim();
    var fb   = document.getElementById('tifb-' + n);
    var hint = document.getElementById('tihint-' + n);
    if (!val) { fb.textContent = 'Make a selection.'; fb.className = 'cl-feedback err'; return; }
    if (val === correct) {
      fb.textContent = 'Correct!'; fb.className = 'cl-feedback ok'; hint.style.display = 'none';
    } else {
      fb.textContent = 'Not quite. Try again.'; fb.className = 'cl-feedback err'; hint.style.display = 'block';
    }
  };

})();
