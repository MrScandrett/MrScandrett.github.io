/**
 * Grade-level filter and practice-problem checking for the CGI Water lesson.
 */

import { checkPracticeAnswer } from './cgi-water-math.mjs';

function initGradeToggle() {
  const buttons = document.querySelectorAll('.cgi-grade-btn');
  if (!buttons.length) return;

  function setGrade(grade) {
    buttons.forEach((btn) => {
      const active = Number(btn.dataset.grade) === grade;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-grade-min]').forEach((el) => {
      el.hidden = grade < Number(el.dataset.gradeMin);
    });
    document.querySelectorAll('[data-grade-only]').forEach((el) => {
      el.hidden = Number(el.dataset.gradeOnly) !== grade;
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => setGrade(Number(btn.dataset.grade)));
  });

  setGrade(3);
}

function initPracticeProblems() {
  const checkButtons = document.querySelectorAll('[data-cgi-check]');

  function runCheck(btn) {
    const id = btn.dataset.cgiCheck;
    const correct = Number(btn.dataset.correct);
    const tol = Number(btn.dataset.tol);
    const input = document.getElementById(`cgi-ans-${id}`);
    const fb = document.getElementById(`cgi-fb-${id}`);
    const hint = document.getElementById(`cgi-hint-${id}`);
    if (!input || !fb || !hint) return;

    const result = checkPracticeAnswer(input.value, correct, tol);
    fb.className = result.status === 'ok' ? 'cgi-feedback ok' : 'cgi-feedback err';
    fb.textContent = result.message;
    hint.style.display = result.showHint ? 'block' : 'none';
  }

  checkButtons.forEach((btn) => {
    btn.addEventListener('click', () => runCheck(btn));
    const input = document.getElementById(`cgi-ans-${btn.dataset.cgiCheck}`);
    if (input) {
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          runCheck(btn);
        }
      });
    }
  });
}

initGradeToggle();
initPracticeProblems();
