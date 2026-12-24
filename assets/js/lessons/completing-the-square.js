// Completing the Square: al-Khwarizmi's picture, the parabola, worked steps and rounds.
// Loaded by lessons/mathematics/algebra/completing-the-square.html
(function () {
  'use strict';

  var coefficient = document.getElementById('cts-b');
  var bValue = document.getElementById('cts-b-value');
  var builder = document.getElementById('cts-builder');
  var stripA = document.getElementById('cts-strip-a');
  var stripB = document.getElementById('cts-strip-b');
  var corner = document.getElementById('cts-corner');
  var dimCaption = document.getElementById('cts-dim-caption');
  var start = document.getElementById('cts-start');
  var halfLine = document.getElementById('cts-half');
  var complete = document.getElementById('cts-complete');

  // Al-Khwarizmi SVG elements
  var geoStep = 4;
  var geoTimer = null;
  var geoStepBtns = Array.prototype.slice.call(document.querySelectorAll('.cts-geo-step-btn[data-geo-step]'));
  var geoCards = Array.prototype.slice.call(document.querySelectorAll('.cts-geo-step-card[data-geo-card]'));
  var geoPlayBtn = document.getElementById('cts-geo-play');
  var geoTopBLabel = document.getElementById('geo-top-b-label');
  var geoLeftBLabel = document.getElementById('geo-left-b-label');
  var geoStripRight = document.getElementById('geo-strip-right');
  var geoStripRightText = document.getElementById('geo-strip-right-text');
  var geoStripMove = document.getElementById('geo-strip-move');
  var geoStripMoveText = document.getElementById('geo-strip-move-text');
  var geoSliceLine = document.getElementById('geo-slice-line');
  var geoCornerOutline = document.getElementById('geo-corner-outline');
  var geoCornerGroup = document.getElementById('geo-corner-group');
  var geoCornerRect = document.getElementById('geo-corner-rect');
  var geoCornerText = document.getElementById('geo-corner-text');
  var geoSvgCaption = document.getElementById('geo-svg-caption');
  var geoDesc1 = document.getElementById('geo-desc-1');
  var geoDesc2 = document.getElementById('geo-desc-2');
  var geoDesc3 = document.getElementById('geo-desc-3');
  var geoDesc4 = document.getElementById('geo-desc-4');

  function fmtNum(n) {
    return String(n).replace('-', '−');
  }

  function signedTerm(number, suffix) {
    if (number === 0) return '';
    return (number > 0 ? ' + ' : ' − ') + Math.abs(number) + suffix;
  }

  function renderKhwarizmi() {
    var b = Number(coefficient.value);
    var half = b / 2;
    var absHalf = Math.abs(half);
    var added = half * half;
    var baseX = 42;
    var baseY = 36;
    var S = 114;
    // Scale strip width W proportionally to |b|/2 (from 12px at b=0 up to 72px at |b|=12)
    var W = absHalf === 0 ? 12 : Math.round(absHalf * 11.5);
    var halfLabel = half === 0 ? '0' : fmtNum(half) + 'x';
    var fullBxLabel = b === 0 ? '0' : fmtNum(b) + 'x';
    var sideHalfStr = fmtNum(absHalf);

    geoStepBtns.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.getAttribute('data-geo-step')) === geoStep);
    });
    geoCards.forEach(function (card) {
      card.classList.toggle('active', Number(card.getAttribute('data-geo-card')) === geoStep);
    });

    geoDesc1.textContent = 'Start with an x × x square and a ' + Math.abs(b) + ' × x rectangle of area ' + fullBxLabel + '.';
    geoDesc2.textContent = 'Slice the ' + fullBxLabel + ' rectangle lengthwise into two equal (' + fmtNum(half) + ') × x strips.';
    geoDesc3.textContent = 'Move one ' + halfLabel + ' strip to the bottom edge of x², forming an L-shaped gnomon.';
    geoDesc4.textContent = 'Fill the empty ' + sideHalfStr + ' × ' + sideHalfStr + ' corner square of area ' + added + ' to complete (x' + signedTerm(half, '') + ')²!';

    geoStripRight.setAttribute('x', baseX + S);
    geoStripRight.setAttribute('y', baseY);
    geoStripRight.setAttribute('width', W);
    geoStripRight.setAttribute('height', S);
    geoStripRightText.setAttribute('x', baseX + S + W / 2);
    geoStripRightText.setAttribute('y', baseY + S / 2 + 5);
    geoStripRightText.textContent = geoStep === 1 ? '' : halfLabel;

    geoCornerOutline.setAttribute('x', baseX + S);
    geoCornerOutline.setAttribute('y', baseY + S);
    geoCornerOutline.setAttribute('width', W);
    geoCornerOutline.setAttribute('height', W);

    geoCornerRect.setAttribute('x', baseX + S);
    geoCornerRect.setAttribute('y', baseY + S);
    geoCornerRect.setAttribute('width', W);
    geoCornerRect.setAttribute('height', W);
    geoCornerText.setAttribute('x', baseX + S + W / 2);
    geoCornerText.setAttribute('y', baseY + S + W / 2 + 5);
    geoCornerText.textContent = String(added);

    if (geoStep === 1) {
      // Step 1: Both strips joined on the right as a single b*x rectangle
      geoStripMove.setAttribute('x', baseX + S + W - 1);
      geoStripMove.setAttribute('y', baseY);
      geoStripMove.setAttribute('width', W + 1);
      geoStripMove.setAttribute('height', S);
      geoStripMoveText.setAttribute('x', baseX + S + W);
      geoStripMoveText.setAttribute('y', baseY + S / 2 + 5);
      geoStripMoveText.textContent = fullBxLabel;
      geoTopBLabel.setAttribute('x', baseX + S + W);
      geoTopBLabel.textContent = fmtNum(b);
      geoLeftBLabel.setAttribute('opacity', '0');
      geoSliceLine.setAttribute('opacity', '0');
      geoCornerOutline.setAttribute('opacity', '0');
      geoCornerGroup.style.opacity = '0';
      geoSvgCaption.textContent = 'Step 1: Start with x²' + signedTerm(b, 'x');
    } else if (geoStep === 2) {
      // Step 2: Slice lengthwise into two (b/2)*x strips with a gap and cut line
      var gap = 14;
      geoStripMove.setAttribute('x', baseX + S + W + gap);
      geoStripMove.setAttribute('y', baseY);
      geoStripMove.setAttribute('width', W);
      geoStripMove.setAttribute('height', S);
      geoStripMoveText.setAttribute('x', baseX + S + W + gap + W / 2);
      geoStripMoveText.setAttribute('y', baseY + S / 2 + 5);
      geoStripMoveText.textContent = halfLabel;
      geoTopBLabel.setAttribute('x', baseX + S + W / 2);
      geoTopBLabel.textContent = fmtNum(half);
      geoLeftBLabel.setAttribute('opacity', '0');
      geoSliceLine.setAttribute('x1', baseX + S + W + gap / 2);
      geoSliceLine.setAttribute('x2', baseX + S + W + gap / 2);
      geoSliceLine.setAttribute('opacity', '1');
      geoCornerOutline.setAttribute('opacity', '0');
      geoCornerGroup.style.opacity = '0';
      geoSvgCaption.textContent = 'Step 2: Slice ' + fullBxLabel + ' into two ' + halfLabel + ' strips';
    } else if (geoStep === 3) {
      // Step 3: Second strip moved to bottom of x^2 to form L-shaped gnomon
      geoStripMove.setAttribute('x', baseX);
      geoStripMove.setAttribute('y', baseY + S);
      geoStripMove.setAttribute('width', S);
      geoStripMove.setAttribute('height', W);
      geoStripMoveText.setAttribute('x', baseX + S / 2);
      geoStripMoveText.setAttribute('y', baseY + S + W / 2 + 5);
      geoStripMoveText.textContent = halfLabel;
      geoTopBLabel.setAttribute('x', baseX + S + W / 2);
      geoTopBLabel.textContent = fmtNum(half);
      geoLeftBLabel.setAttribute('y', baseY + S + W / 2 + 4);
      geoLeftBLabel.textContent = fmtNum(half);
      geoLeftBLabel.setAttribute('opacity', '1');
      geoSliceLine.setAttribute('opacity', '0');
      geoCornerOutline.setAttribute('opacity', '1');
      geoCornerGroup.style.opacity = '0';
      geoSvgCaption.textContent = 'Step 3: L-shaped gnomon leaves empty ' + sideHalfStr + '×' + sideHalfStr + ' corner';
    } else {
      // Step 4: Fill the (b/2)^2 corner square
      geoStripMove.setAttribute('x', baseX);
      geoStripMove.setAttribute('y', baseY + S);
      geoStripMove.setAttribute('width', S);
      geoStripMove.setAttribute('height', W);
      geoStripMoveText.setAttribute('x', baseX + S / 2);
      geoStripMoveText.setAttribute('y', baseY + S + W / 2 + 5);
      geoStripMoveText.textContent = halfLabel;
      geoTopBLabel.setAttribute('x', baseX + S + W / 2);
      geoTopBLabel.textContent = fmtNum(half);
      geoLeftBLabel.setAttribute('y', baseY + S + W / 2 + 4);
      geoLeftBLabel.textContent = fmtNum(half);
      geoLeftBLabel.setAttribute('opacity', '1');
      geoSliceLine.setAttribute('opacity', '0');
      geoCornerOutline.setAttribute('opacity', '0');
      geoCornerGroup.style.opacity = '1';
      geoSvgCaption.textContent = 'Step 4: Complete square (x' + signedTerm(half, '') + ')² = x²' + signedTerm(b, 'x') + ' + ' + added;
    }
  }

  function updateBuilder() {
    var b = Number(coefficient.value);
    var half = b / 2;
    var added = half * half;
    // True proportional strip width based on |b|/2 (from 10% at b=0 up to 44% at |b|=12)
    var stripSize = 10 + (Math.abs(half) / 6) * 34;
    bValue.value = fmtNum(b);
    bValue.textContent = fmtNum(b);
    builder.style.setProperty('--strip', stripSize.toFixed(1) + '%');
    stripA.textContent = half === 0 ? '0' : fmtNum(half) + 'x';
    stripB.textContent = stripA.textContent;
    corner.textContent = String(added);
    builder.setAttribute('aria-label', 'Area model for x squared ' + (b < 0 ? 'minus ' : 'plus ') + Math.abs(b) + 'x plus ' + added);
    if (dimCaption) {
      dimCaption.textContent = 'Completed square dimensions: (x' + signedTerm(half, '') + ') × (x' + signedTerm(half, '') + ')';
    }
    start.textContent = 'x²' + signedTerm(b, 'x');
    halfLine.textContent = '(' + fmtNum(b) + ' ÷ 2)² = ' + added;
    complete.textContent = 'x²' + signedTerm(b, 'x') + ' + ' + added + ' = (x' + signedTerm(half, '') + ')²';
    renderKhwarizmi();
  }

  geoStepBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (geoTimer) { clearInterval(geoTimer); geoTimer = null; geoPlayBtn.classList.remove('playing'); geoPlayBtn.textContent = '▶ Animate steps'; }
      geoStep = Number(btn.getAttribute('data-geo-step'));
      renderKhwarizmi();
    });
  });
  geoCards.forEach(function (card) {
    card.addEventListener('click', function () {
      if (geoTimer) { clearInterval(geoTimer); geoTimer = null; geoPlayBtn.classList.remove('playing'); geoPlayBtn.textContent = '▶ Animate steps'; }
      geoStep = Number(card.getAttribute('data-geo-card'));
      renderKhwarizmi();
    });
  });
  if (geoPlayBtn) {
    geoPlayBtn.addEventListener('click', function () {
      if (geoTimer) {
        clearInterval(geoTimer);
        geoTimer = null;
        geoPlayBtn.classList.remove('playing');
        geoPlayBtn.textContent = '▶ Animate steps';
        return;
      }
      geoStep = 1;
      renderKhwarizmi();
      geoPlayBtn.classList.add('playing');
      geoPlayBtn.textContent = '⏸ Playing...';
      geoTimer = setInterval(function () {
        if (geoStep < 4) {
          geoStep += 1;
          renderKhwarizmi();
        } else {
          clearInterval(geoTimer);
          geoTimer = null;
          geoPlayBtn.classList.remove('playing');
          geoPlayBtn.textContent = '▶ Animate steps';
        }
      }, 1100);
    });
  }

  coefficient.addEventListener('input', updateBuilder);
  updateBuilder();

  // Section 5: Vertex Form Parabola Explorer
  var paraB = document.getElementById('cts-para-b');
  var paraC = document.getElementById('cts-para-c');
  var paraBVal = document.getElementById('cts-para-b-value');
  var paraCVal = document.getElementById('cts-para-c-value');
  var paraStandard = document.getElementById('cts-para-standard');
  var paraVertexForm = document.getElementById('cts-para-vertex-form');
  var paraVertexOut = document.getElementById('cts-para-vertex');
  var paraAxisOut = document.getElementById('cts-para-axis');
  var paraRootsOut = document.getElementById('cts-para-roots');
  var paraSvg = document.getElementById('cts-parabola-svg');
  var paraGrid = document.getElementById('cts-para-grid');
  var paraPath = document.getElementById('cts-para-path');
  var paraSymLine = document.getElementById('cts-para-sym-line');
  var paraSymLabel = document.getElementById('cts-para-sym-label');
  var paraVertexDot = document.getElementById('cts-para-vertex-dot');
  var paraVertexTag = document.getElementById('cts-para-vertex-tag');
  var paraRootsGroup = document.getElementById('cts-para-roots-group');

  // Coordinate system: x in [-9, 9] -> [20, 400], y in [-10, 14] -> [300, 20]
  var originX = 210;
  var originY = 183;
  var scaleX = 190 / 9;
  var scaleY = 280 / 24;

  function toSvgX(x) { return originX + x * scaleX; }
  function toSvgY(y) { return originY - y * scaleY; }

  function initParaGrid() {
    if (!paraGrid) return;
    var lines = [];
    for (var gx = -8; gx <= 8; gx += 2) {
      var sx = toSvgX(gx).toFixed(1);
      lines.push('<line x1="' + sx + '" y1="20" x2="' + sx + '" y2="300" />');
    }
    for (var gy = -10; gy <= 14; gy += 2) {
      var sy = toSvgY(gy).toFixed(1);
      lines.push('<line x1="20" y1="' + sy + '" x2="400" y2="' + sy + '" />');
    }
    paraGrid.innerHTML = lines.join('');
    document.getElementById('cts-para-xaxis').setAttribute('y1', originY);
    document.getElementById('cts-para-xaxis').setAttribute('y2', originY);
    document.getElementById('cts-para-yaxis').setAttribute('x1', originX);
    document.getElementById('cts-para-yaxis').setAttribute('x2', originX);
  }

  function updateParabola() {
    var b = Number(paraB.value);
    var c = Number(paraC.value);
    var half = b / 2;
    var h = -half;
    var k = c - half * half;

    paraBVal.textContent = fmtNum(b);
    paraCVal.textContent = fmtNum(c);
    paraStandard.textContent = 'y = x²' + signedTerm(b, 'x') + signedTerm(c, '');
    var squarePart = half === 0 ? 'x²' : '(x' + signedTerm(half, '') + ')²';
    paraVertexForm.textContent = 'y = ' + squarePart + signedTerm(k, '');
    paraVertexOut.textContent = '(' + fmtNum(h) + ', ' + fmtNum(k) + ')';
    paraAxisOut.textContent = 'x = ' + fmtNum(h);

    // Plot parabola curve within visible vertical bounds
    var pts = [];
    for (var x = -9; x <= 9; x += 0.2) {
      var y = x * x + b * x + c;
      if (y >= -11 && y <= 15.5) {
        pts.push((pts.length === 0 ? 'M' : 'L') + toSvgX(x).toFixed(1) + ',' + toSvgY(y).toFixed(1));
      }
    }
    paraPath.setAttribute('d', pts.join(' '));

    var vx = toSvgX(h);
    var vy = Math.max(28, Math.min(292, toSvgY(k)));
    paraSymLine.setAttribute('x1', vx.toFixed(1));
    paraSymLine.setAttribute('x2', vx.toFixed(1));
    paraSymLabel.setAttribute('x', vx.toFixed(1));
    paraSymLabel.textContent = 'x = ' + fmtNum(h);

    paraVertexDot.setAttribute('cx', vx.toFixed(1));
    paraVertexDot.setAttribute('cy', vy.toFixed(1));
    paraVertexTag.setAttribute('x', Math.max(68, Math.min(352, vx)).toFixed(1));
    paraVertexTag.setAttribute('y', (vy > 265 ? vy - 12 : vy + 18).toFixed(1));
    paraVertexTag.textContent = 'Vertex (' + fmtNum(h) + ', ' + fmtNum(k) + ')';

    // Roots when k <= 0
    if (k < 0) {
      var rootDist = Math.sqrt(-k);
      var r1 = h - rootDist;
      var r2 = h + rootDist;
      var r1Str = Number.isInteger(rootDist) ? fmtNum(r1) : fmtNum(h) + ' − √' + (-k);
      var r2Str = Number.isInteger(rootDist) ? fmtNum(r2) : fmtNum(h) + ' + √' + (-k);
      paraRootsOut.textContent = 'x = ' + r1Str + ', x = ' + r2Str;
      paraRootsGroup.innerHTML =
        '<circle cx="' + toSvgX(r1).toFixed(1) + '" cy="' + originY + '" r="5" fill="#0f9f8f" stroke="#fff" stroke-width="2" />' +
        '<circle cx="' + toSvgX(r2).toFixed(1) + '" cy="' + originY + '" r="5" fill="#0f9f8f" stroke="#fff" stroke-width="2" />';
    } else if (k === 0) {
      paraRootsOut.textContent = 'x = ' + fmtNum(h) + ' (double root)';
      paraRootsGroup.innerHTML =
        '<circle cx="' + toSvgX(h).toFixed(1) + '" cy="' + originY + '" r="5.5" fill="#0f9f8f" stroke="#fff" stroke-width="2" />';
    } else {
      paraRootsOut.textContent = 'No real roots (vertex k = ' + fmtNum(k) + ' > 0)';
      paraRootsGroup.innerHTML = '';
    }

    paraSvg.setAttribute('aria-label', 'Coordinate graph of ' + paraStandard.textContent + ' with vertex at ' + fmtNum(h) + ', ' + fmtNum(k));
  }

  initParaGrid();
  paraB.addEventListener('input', updateParabola);
  paraC.addEventListener('input', updateParabola);
  Array.prototype.forEach.call(document.querySelectorAll('.cts-preset-btn'), function (btn) {
    btn.addEventListener('click', function () {
      paraB.value = btn.getAttribute('data-para-b');
      paraC.value = btn.getAttribute('data-para-c');
      updateParabola();
    });
  });
  updateParabola();

  var revealed = 0;
  var workedSteps = Array.prototype.slice.call(document.querySelectorAll('.cts-worked-step'));
  var prevButton = document.getElementById('cts-prev');
  var revealButton = document.getElementById('cts-reveal');
  var progressLabel = document.getElementById('cts-progress-label');
  var progressBar = document.getElementById('cts-progress-bar');

  function renderWorked() {
    workedSteps.forEach(function (step, index) { step.classList.toggle('revealed', index < revealed); });
    progressBar.style.width = (revealed / workedSteps.length * 100) + '%';
    progressLabel.textContent = revealed === 0 ? 'Ready to begin' : (revealed === workedSteps.length ? 'Solution complete' : revealed + ' of ' + workedSteps.length + ' steps');
    prevButton.disabled = revealed === 0;
    revealButton.textContent = revealed === workedSteps.length ? 'Start over' : 'Reveal step ' + (revealed + 1);
  }
  revealButton.addEventListener('click', function () { revealed = revealed === workedSteps.length ? 0 : revealed + 1; renderWorked(); });
  prevButton.addEventListener('click', function () { revealed = Math.max(0, revealed - 1); renderWorked(); });
  renderWorked();

  var rounds = [
    { q: 'x² + 8x + ___ = (x + 4)²', a: '16', choices: ['4', '8', '16', '64'], why: 'Half of 8 is 4; 4² = 16.' },
    { q: 'x² − 10x + ___ = (x − 5)²', a: '25', choices: ['−5', '5', '20', '25'], why: 'Half of −10 is −5; (−5)² = 25.' },
    { q: 'x² + 14x + ___ = (x + 7)²', a: '49', choices: ['7', '28', '49', '196'], why: 'Half of 14 is 7; 7² = 49.' },
    { q: 'x² − 6x + ___ = (x − 3)²', a: '9', choices: ['−3', '3', '6', '9'], why: 'Half of −6 is −3; (−3)² = 9.' },
    { q: 'x² + 3x + ___ = (x + 3/2)²', a: '9/4', choices: ['3/2', '3', '9/4', '9'], why: 'Half of 3 is 3/2; (3/2)² = 9/4.' }
  ];
  var roundIndex = 0;
  var correctCount = 0;
  var triedCount = 0;
  var streak = 0;
  var answered = false;
  var question = document.getElementById('cts-question');
  var choices = document.getElementById('cts-choices');
  var feedback = document.getElementById('cts-feedback');
  var score = document.getElementById('cts-score');
  var streakNode = document.getElementById('cts-streak');
  var nextButton = document.getElementById('cts-next');

  function renderRound() {
    var item = rounds[roundIndex % rounds.length];
    answered = false;
    question.textContent = item.q;
    feedback.textContent = 'What number fills the missing corner?';
    choices.innerHTML = '';
    item.choices.forEach(function (choice) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'cts-choice';
      button.textContent = choice;
      button.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        triedCount += 1;
        var right = choice === item.a;
        if (right) { correctCount += 1; streak += 1; button.classList.add('correct'); feedback.textContent = 'Exactly. ' + item.why; }
        else { streak = 0; button.classList.add('wrong'); feedback.textContent = 'Not yet. ' + item.why; }
        Array.prototype.forEach.call(choices.children, function (option) { option.disabled = true; if (option.textContent === item.a) option.classList.add('correct'); });
        score.textContent = correctCount + ' correct · ' + triedCount + ' tried';
        streakNode.textContent = 'Streak: ' + streak;
      });
      choices.appendChild(button);
    });
  }
  nextButton.addEventListener('click', function () { roundIndex += 1; renderRound(); });
  renderRound();

  var solveForm = document.getElementById('cts-solve');
  var solveResult = document.getElementById('cts-solve-result');
  solveForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var expected = [7, 9, 16, -7, 1];
    var inputs = Array.prototype.slice.call(solveForm.querySelectorAll('input'));
    var firstWrong = -1;
    inputs.forEach(function (input, index) {
      var correct = input.value.trim() !== '' && Number(input.value) === expected[index];
      input.style.borderColor = correct ? '#16a34a' : '#dc2626';
      input.setAttribute('aria-invalid', correct ? 'false' : 'true');
      if (!correct && firstWrong < 0) firstWrong = index;
    });
    if (firstWrong < 0) {
      solveResult.textContent = 'Complete! (x + 3)² = 16, so x = −3 ± 4: x = −7 or x = 1.';
    } else {
      var hints = ['Move −7 across the equals sign.', 'Half of 6 is 3. Now square it.', 'Add your missing-corner value to 7.', 'Take the negative square-root branch.', 'Take the positive square-root branch.'];
      solveResult.textContent = 'Check the highlighted step. Hint: ' + hints[firstWrong];
      inputs[firstWrong].focus();
    }
  });
})();
