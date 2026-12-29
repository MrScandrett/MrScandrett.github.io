/* HarmonyEarStarter — "Build a chord one note at a time" ear-first warm-up
 * for Chords & Extended Harmony. Uses the page's single audio player (HarmonyDeck.sound)
 * so starting a preview always stops the rest of the page cleanly.
 */
(function () {
  'use strict';

  var root = document.getElementById('ch-ear-starter');
  if (!root) return;

  var STEPS = [
    {
      id: 'root',
      badge: '1',
      label: 'C',
      feel: 'One note',
      midis: [60],
      notes: ['C'],
      chord: 'C',
      story: 'Just the root (C): steady and neutral — not happy or sad yet.'
    },
    {
      id: 'fifth',
      badge: '2',
      label: 'C + G',
      feel: 'Power',
      midis: [60, 67],
      notes: ['C', 'G'],
      chord: 'C5',
      story: 'Add the 5th (G): strong and hollow like a rock guitar power chord. Still no major or minor mood!'
    },
    {
      id: 'maj',
      badge: '3a',
      label: 'C + E + G',
      feel: 'Bright',
      midis: [60, 64, 67],
      notes: ['C', 'E', 'G'],
      chord: 'C',
      story: 'Drop E in the middle: a Major triad! Bright, steady, and settled.'
    },
    {
      id: 'min',
      badge: '3b',
      label: 'C + E♭ + G',
      feel: 'Dark',
      midis: [60, 63, 67],
      notes: ['C', 'E♭', 'G'],
      chord: 'Cm',
      story: 'Move just ONE note down half a step (E → E♭): Minor triad! Instantly darker and more reflective.'
    },
    {
      id: 'maj7',
      badge: '4a',
      label: '+ B',
      feel: 'Dreamy',
      midis: [60, 64, 67, 71],
      notes: ['C', 'E', 'G', 'B'],
      chord: 'Cmaj7',
      story: 'Add B on top: Major 7th! Warm, nostalgic, floating like a sunset.'
    },
    {
      id: 'dom7',
      badge: '4b',
      label: '+ B♭',
      feel: 'Pulling',
      midis: [60, 64, 67, 70],
      notes: ['C', 'E', 'G', 'B♭'],
      chord: 'C7',
      story: 'Lower B to B♭: Dominant 7th! Bluesy tension that strongly wants to move to F.'
    },
    {
      id: 'dim',
      badge: '4c',
      label: 'E♭ + G♭',
      feel: 'Spooky',
      midis: [60, 63, 66],
      notes: ['C', 'E♭', 'G♭'],
      chord: 'Cdim',
      story: 'Squeeze both middle and top down: Diminished! Tense, suspenseful — a classic movie cliffhanger.'
    },
    {
      id: 'aug',
      badge: '4d',
      label: 'E + G♯',
      feel: 'Floating',
      midis: [60, 64, 68],
      notes: ['C', 'E', 'G♯'],
      chord: 'Caug',
      story: 'Stretch the top note up (G → G♯): Augmented! Mysterious and dreamlike.'
    }
  ];

  var pillsWrap = document.getElementById('ch-ear-pills');
  var notesEl = document.getElementById('ch-ear-notes');
  var storyEl = document.getElementById('ch-ear-story');
  var growBtn = document.getElementById('ch-ear-grow');
  var loadBtn = document.getElementById('ch-ear-load');
  if (!pillsWrap || !storyEl) return;

  var current = STEPS[0];
  var buttons = {};
  var growTimer = null;

  function soundPlayer() {
    return window.HarmonyDeck && window.HarmonyDeck.sound ? window.HarmonyDeck.sound : null;
  }

  function playMidis(midis, spread) {
    var snd = soundPlayer();
    if (!snd) return;
    snd.chord(midis, { spread: spread != null ? spread : 0.08, length: 1.7, instrument: 'piano' }).catch(function () {});
  }

  function renderActive(step) {
    current = step;
    Object.keys(buttons).forEach(function (id) {
      buttons[id].setAttribute('aria-pressed', String(id === step.id));
    });
    if (notesEl) {
      notesEl.innerHTML = '';
      step.notes.forEach(function (n) {
        var chip = document.createElement('span');
        chip.className = 'ch-ear-note-chip';
        chip.textContent = n;
        notesEl.appendChild(chip);
      });
    }
    storyEl.textContent = step.story;
    if (loadBtn) {
      loadBtn.hidden = step.id === 'root';
      loadBtn.textContent = 'Inspect ' + step.chord + ' below ↓';
    }
  }

  function stopGrow() {
    if (growTimer) {
      clearInterval(growTimer);
      growTimer = null;
    }
    if (growBtn) {
      growBtn.setAttribute('aria-pressed', 'false');
      growBtn.textContent = '▶ Hear it grow (1→4)';
    }
  }

  STEPS.forEach(function (step) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ch-ear-pill';
    b.setAttribute('data-ear-step', step.id);
    b.setAttribute('aria-pressed', 'false');

    var badge = document.createElement('b');
    badge.textContent = step.badge;
    var lbl = document.createElement('span');
    lbl.textContent = step.label;
    var feel = document.createElement('small');
    feel.textContent = step.feel;

    b.appendChild(badge);
    b.appendChild(lbl);
    b.appendChild(feel);

    b.addEventListener('click', function () {
      stopGrow();
      renderActive(step);
      playMidis(step.midis, step.midis.length > 2 ? 0.065 : 0.02);
    });
    buttons[step.id] = b;
    pillsWrap.appendChild(b);
  });

  if (growBtn) {
    growBtn.addEventListener('click', function () {
      if (growTimer) {
        stopGrow();
        var snd = soundPlayer();
        if (snd) snd.stop();
        return;
      }
      var seq = [STEPS[0], STEPS[1], STEPS[2], STEPS[3], STEPS[4], STEPS[5]];
      var idx = 0;
      growBtn.setAttribute('aria-pressed', 'true');
      growBtn.textContent = '■ Stop story';
      function playNext() {
        if (idx >= seq.length) {
          stopGrow();
          return;
        }
        renderActive(seq[idx]);
        playMidis(seq[idx].midis, 0.07);
        idx++;
      }
      playNext();
      growTimer = setInterval(playNext, 1650);
    });
  }

  if (loadBtn) {
    loadBtn.addEventListener('click', function () {
      var typeIn = document.getElementById('type-in');
      var typeForm = document.getElementById('type');
      if (typeIn && typeForm && current && current.chord) {
        typeIn.value = current.chord;
        typeForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      }
    });
  }

  var snd = soundPlayer();
  if (snd && snd.onStop) {
    snd.onStop(function () {
      if (!growTimer) return;
      /* allow grow sequence to own its timer until user clicks Stop */
    });
  }

  renderActive(STEPS[2]); // Start on bright C major triad visually (no autoplay)
})();
