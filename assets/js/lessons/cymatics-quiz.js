/* Cymatics lesson quiz handlers, score counter & experiment notes persistence */
(function () {
  'use strict';

  var NOTES_KEY = 'steam_cymatics_exp_notes_v1';
  var solved = {};
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.cy-check-btn[data-cy-problem]'));
  var scoreEl = document.getElementById('cy-quiz-score');

  function updateScore() {
    if (!scoreEl || !buttons.length) return;
    var count = Object.keys(solved).filter(function (k) { return solved[k]; }).length;
    scoreEl.textContent = count + ' / ' + buttons.length + ' solved';
    scoreEl.classList.toggle('all-done', count === buttons.length);
  }

  function checkProblem(btn) {
    var n = btn.dataset.cyProblem;
    var fb = document.getElementById('cyfb-' + n);
    var hint = document.getElementById('cyhint-' + n);
    var input = document.getElementById('cyans-' + n);
    if (!fb || !input) return;

    if (btn.dataset.cyAns !== undefined) {
      var val = parseFloat(input.value);
      var ans = parseFloat(btn.dataset.cyAns);
      var tol = parseFloat(btn.dataset.cyTol || '0.01');
      if (isNaN(val)) {
        fb.textContent = 'Enter a number.';
        fb.className = 'cy-feedback err';
        return;
      }
      if (Math.abs(val - ans) <= tol) {
        fb.textContent = '✓ Correct!';
        fb.className = 'cy-feedback ok';
        if (hint) hint.style.display = 'none';
        solved[n] = true;
      } else {
        fb.textContent = '✗ Try again.';
        fb.className = 'cy-feedback err';
        if (hint) hint.style.display = 'block';
        delete solved[n];
      }
      updateScore();
      return;
    }

    if (btn.dataset.cyText !== undefined) {
      if (input.value === btn.dataset.cyText) {
        fb.textContent = '✓ Correct!';
        fb.className = 'cy-feedback ok';
        if (hint) hint.style.display = 'none';
        solved[n] = true;
      } else {
        fb.textContent = '✗ Try again.';
        fb.className = 'cy-feedback err';
        if (hint) hint.style.display = 'block';
        delete solved[n];
      }
      updateScore();
    }
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () { checkProblem(btn); });
    var n = btn.dataset.cyProblem;
    var input = document.getElementById('cyans-' + n);
    if (input && input.tagName === 'INPUT') {
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          checkProblem(btn);
        }
      });
    }
  });
  updateScore();

  // Persist Experiment reflection notes locally
  var areas = Array.prototype.slice.call(document.querySelectorAll('.cy-exp textarea'));
  if (areas.length) {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(NOTES_KEY) || '{}'); } catch (e) {}
    areas.forEach(function (ta, idx) {
      var k = 'exp_' + (idx + 1);
      if (typeof saved[k] === 'string') ta.value = saved[k];
      ta.addEventListener('input', function () {
        saved[k] = ta.value;
        try { localStorage.setItem(NOTES_KEY, JSON.stringify(saved)); } catch (e) {}
      });
    });
  }
})();
