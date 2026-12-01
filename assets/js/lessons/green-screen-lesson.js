/* Green Screens & Chroma Key: the practice questions. */
(function () {
  'use strict';
  document.querySelectorAll('.gsl-q[data-answer]').forEach(function (q) {
    var select = q.querySelector('select');
    var button = q.querySelector('button');
    var out = q.querySelector('.gsl-feedback');
    if (!select || !button || !out) return;
    button.addEventListener('click', function () {
      if (!select.value) { out.textContent = 'Pick an answer first.'; out.className = 'gsl-feedback'; return; }
      var ok = select.value === q.dataset.answer;
      out.textContent = ok ? '✓ Correct' : '✗ Not quite. Try it in the activity above.';
      out.className = 'gsl-feedback ' + (ok ? 'ok' : 'err');
    });
  });
})();
