/* guitar-pieces.js — curated playable guitar pieces, strumming pattern lab,
 * and active tab-to-fretboard reading trainer.
 * Standard tuning MIDI low E -> high e: [40, 45, 50, 55, 59, 64].
 * Exports { OPENS, PIECES, STRUM_PATTERNS } in Node for verification. */
(function (root) {
  'use strict';

  var OPENS = [40, 45, 50, 55, 59, 64];
  var STRING_NAMES = ['E (6)', 'A (5)', 'D (4)', 'G (3)', 'B (2)', 'e (1)'];
  var PITCH_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

  /* beats: how long the note lasts, in quarter notes (1 = quarter, 2 = half, 1.5 = dotted quarter).
     Left out, every note is one step of the piece's subdivision. */
  function note(string, fret, finger, beats) {
    var n = { string: string, fret: fret, finger: finger, midi: OPENS[string] + fret };
    if (beats) n.beats = beats;
    return n;
  }

  function beatsOf(piece, n) { return n.beats || 1 / piece.subdivision; }

  /* Spanish Romance: each beat is the melody on string 1 (ring finger), then open B (middle), open G (index). */
  function romanceBeat(fret, finger) {
    var third = 1 / 3;
    var beat = [note(5, fret, finger, third), note(4, 0, 0, third), note(3, 0, 0, third)];
    beat[0].pluck = 'a'; beat[1].pluck = 'm'; beat[2].pluck = 'i';
    return beat;
  }

  /* meter: beats in a bar. pickup: beats sung before the first full bar. */
  var PIECES = [
    {
      id: 'ode-to-joy',
      title: 'Ode to Joy',
      composer: 'Ludwig van Beethoven (adapted)',
      level: 'Beginner',
      tempo: 92,
      subdivision: 1,
      meter: 4,
      tip: 'Keep finger 1 at fret 1 and finger 3 at fret 3 on strings 1 and 2. Bar 4 is long–short–long.',
      notes: [
        note(5, 0, 0), note(5, 0, 0), note(5, 1, 1), note(5, 3, 3),
        note(5, 3, 3), note(5, 1, 1), note(5, 0, 0), note(4, 3, 3),
        note(4, 1, 1), note(4, 1, 1), note(4, 3, 3), note(5, 0, 0),
        note(4, 3, 3, 1.5), note(4, 1, 1, 0.5), note(4, 1, 1, 2)
      ]
    },
    {
      id: 'blues-riff',
      title: 'Classic E Blues Riff',
      composer: 'Two-bar riff in a traditional style',
      level: 'Beginner',
      tempo: 84,
      subdivision: 2,
      meter: 4,
      tip: 'Play on the two thickest strings (6 and 5). Let open E ring cleanly.',
      notes: [
        note(0, 0, 0), note(0, 0, 0), note(0, 3, 3), note(0, 0, 0),
        note(1, 0, 0), note(1, 2, 2), note(1, 0, 0), note(0, 3, 3),
        note(0, 0, 0), note(0, 3, 3), note(1, 0, 0), note(1, 1, 1),
        note(1, 0, 0), note(0, 3, 3), note(0, 0, 0), note(0, 0, 0)
      ]
    },
    {
      id: 'amazing-grace',
      title: 'Amazing Grace (Opening)',
      composer: 'Traditional hymn melody',
      level: 'Beginner',
      tempo: 78,
      subdivision: 1,
      meter: 3,
      pickup: 1,
      tip: 'Count 1–2–3. “A-” is a pickup on beat 3. Mostly open strings, then finger 3 reaches fret 3 for the last high D.',
      notes: [
        note(2, 0, 0, 1),
        note(3, 0, 0, 2), note(4, 0, 0, 0.5), note(3, 0, 0, 0.5),
        note(4, 0, 0, 2), note(3, 2, 2, 1),
        note(3, 0, 0, 2), note(2, 2, 2, 1),
        note(2, 0, 0, 2), note(2, 0, 0, 1),
        note(3, 0, 0, 2), note(4, 0, 0, 0.5), note(3, 0, 0, 0.5),
        note(4, 0, 0, 2), note(3, 2, 2, 1),
        note(4, 3, 3, 2)
      ]
    },
    {
      id: 'greensleeves',
      title: 'Greensleeves (Opening)',
      composer: 'Traditional English air',
      level: 'Intermediate',
      tempo: 112,
      subdivision: 1,
      meter: 3,
      pickup: 1,
      tip: 'Feel three beats in a bar, long–short. Watch the G♯ near the end (string 3, fret 1).',
      notes: [
        note(3, 2, 2, 1),
        note(4, 1, 1, 2), note(4, 3, 3, 1),
        note(5, 0, 0, 1.5), note(5, 1, 1, 0.5), note(5, 0, 0, 1),
        note(4, 3, 3, 2), note(4, 0, 0, 1),
        note(3, 0, 0, 1.5), note(3, 2, 2, 0.5), note(4, 0, 0, 1),
        note(4, 1, 1, 2), note(3, 2, 2, 1),
        note(3, 2, 2, 1.5), note(3, 1, 1, 0.5), note(3, 2, 2, 1),
        note(4, 0, 0, 2), note(3, 1, 1, 1),
        note(2, 2, 2, 2)
      ]
    },
    {
      id: 'spanish-romance',
      title: 'Spanish Romance (Motif)',
      composer: 'Traditional fingerstyle study',
      level: 'Intermediate',
      tempo: 66,
      subdivision: 1,
      meter: 3,
      tip: 'Three even notes per beat: ring finger (a) plays the melody on string 1, then middle (m) and index (i) pluck open B and G.',
      notes: [].concat(
        romanceBeat(7, 4), romanceBeat(7, 4), romanceBeat(7, 4),
        romanceBeat(7, 4), romanceBeat(5, 2), romanceBeat(3, 1),
        romanceBeat(3, 2), romanceBeat(2, 1), romanceBeat(0, 0)
      )
    }
  ];

  var STRUM_PATTERNS = [
    {
      id: 'quarters',
      name: 'Steady Quarters',
      feel: 'Count 1 · 2 · 3 · 4 — four relaxed downstrokes for first chord changes.',
      slots: ['D', '.', 'D', '.', 'D', '.', 'D', '.']
    },
    {
      id: 'eighths',
      name: 'Down–Up Eighths',
      feel: 'Keep your wrist swinging like a pendulum: down on numbers, up on “&”.',
      slots: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U']
    },
    {
      id: 'island',
      name: 'Pop / Folk Strum',
      feel: 'Keep the arm moving through beat 3 without touching the strings on the downswing.',
      slots: ['D', '.', 'D', 'U', '.', 'U', 'D', 'U']
    },
    {
      id: 'boomchick',
      name: 'Bass + Strum',
      feel: 'Pluck the chord’s lowest bass string on beats 1 and 3; brush the top strings on 2 and 4.',
      slots: ['B', '.', 'D', '.', 'B', '.', 'D', '.']
    }
  ];

  var api = { OPENS: OPENS, PIECES: PIECES, STRUM_PATTERNS: STRUM_PATTERNS, beatsOf: beatsOf };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.GuitarPieces = api;

  if (typeof document === 'undefined') return;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function pitchLabel(midi) {
    return PITCH_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
  }

  /* ==================== 1. Play a piece ==================== */
  function initPiecePlayer() {
    var wrap = document.getElementById('gtPieceWrap');
    var GT = window.GuitarTheory;
    if (!wrap || !GT || !window.GuitarScore) return;

    var row = document.getElementById('gtPieceRow');
    var card = document.getElementById('gtPieceCard');
    var scoreHost = document.getElementById('gtPieceScore');
    var boardHost = document.getElementById('gtPieceBoard');
    var playBtn = document.getElementById('gtPiecePlay');
    var prevBtn = document.getElementById('gtPiecePrev');
    var nextBtn = document.getElementById('gtPieceNext');
    var stopBtn = document.getElementById('gtPieceStop');
    var tempoInput = document.getElementById('gtPieceTempo');
    var tempoOut = document.getElementById('gtPieceTempoOut');
    var loopInput = document.getElementById('gtPieceLoop');
    var statusEl = document.getElementById('gtPieceStatus');

    var current = PIECES[0];
    var cursor = 0;
    var playing = false;
    var timer = null;
    var scoreCtrl = null;
    var maxFret = 7;

    function stop() {
      clearTimeout(timer);
      timer = null;
      playing = false;
      if (playBtn) playBtn.textContent = '▶ Play';
      if (scoreCtrl) scoreCtrl.highlight(-1, false);
      clearBoardHighlight();
    }

    function silenceAll() {
      stop();
      var studioStopBtn = document.getElementById('studioStop');
      if (studioStopBtn) studioStopBtn.click();
    }

    window.addEventListener('guitar-studio-stop', stop);
    if (window.AudioKit) window.AudioKit.onStop(stop);

    function clearBoardHighlight() {
      if (!boardHost) return;
      boardHost.querySelectorAll('.is-active-note').forEach(function (n) {
        n.classList.remove('is-active-note');
      });
    }

    function highlightBoardNote(n) {
      clearBoardHighlight();
      if (!boardHost || !n) return;
      var cell = boardHost.querySelector('[data-pstring="' + n.string + '"][data-pfret="' + n.fret + '"]');
      if (cell) cell.classList.add('is-active-note');
    }

    function renderMiniBoard() {
      if (!boardHost) return;
      boardHost.replaceChildren();
      maxFret = Math.max(5, Math.max.apply(null, current.notes.map(function (n) { return n.fret; })));
      var used = new Set(current.notes.map(function (n) { return n.string + ':' + n.fret; }));
      var board = el('div', 'gc-board is-playable gt-piece-neck');
      board.style.setProperty('--gc-frets', maxFret);

      var head = el('div', 'gc-row gc-head-row');
      head.appendChild(el('div', 'gc-open-label', 'Open'));
      for (var f = 1; f <= maxFret; f++) head.appendChild(el('div', 'gc-fret-label', String(f)));
      board.appendChild(head);

      [5, 4, 3, 2, 1, 0].forEach(function (s) {
        var r = el('div', 'gc-row');
        r.setAttribute('data-string', STRING_NAMES[s]);
        var openCell = el('button', 'gc-cell gc-open-cell');
        openCell.type = 'button';
        openCell.setAttribute('data-pstring', String(s));
        openCell.setAttribute('data-pfret', '0');
        openCell.setAttribute('aria-label', 'String ' + (6 - s) + ', open ' + pitchLabel(OPENS[s]));
        var openUsed = used.has(s + ':0');
        openCell.innerHTML = '<span class="gc-string-tag">' + GT.TUNING[s].label + '</span>' +
          (openUsed ? '<span class="gc-dot gc-open-dot"><span class="gc-degree-label">0</span></span>' : '');
        if (openUsed) openCell.classList.add('is-used');
        openCell.addEventListener('click', function () {
          silenceAll();
          if (window.GuitarAudio) window.GuitarAudio.pluck(GT.noteFreq(s, 0));
          highlightBoardNote({ string: s, fret: 0 });
        });
        r.appendChild(openCell);

        for (var fret = 1; fret <= maxFret; fret++) {
          (function (fr) {
            var cell = el('button', 'gc-cell');
            cell.type = 'button';
            cell.setAttribute('data-pstring', String(s));
            cell.setAttribute('data-pfret', String(fr));
            cell.setAttribute('aria-label', 'String ' + (6 - s) + ', fret ' + fr + ', ' + pitchLabel(OPENS[s] + fr));
            var inPiece = used.has(s + ':' + fr);
            if (inPiece) {
              cell.classList.add('is-used');
              cell.innerHTML = '<span class="gc-dot"><span class="gc-degree-label">' + fr + '</span></span>';
            }
            cell.addEventListener('click', function () {
              silenceAll();
              if (window.GuitarAudio) window.GuitarAudio.pluck(GT.noteFreq(s, fr));
              highlightBoardNote({ string: s, fret: fr });
            });
            r.appendChild(cell);
          })(fret);
        }
        board.appendChild(r);
      });
      boardHost.appendChild(board);
    }

    function soundNote(idx) {
      var n = current.notes[idx];
      if (!n) return;
      if (scoreCtrl) scoreCtrl.highlight(idx);
      highlightBoardNote(n);
      if (window.GuitarAudio) window.GuitarAudio.pluck(GT.noteFreq(n.string, n.fret), { duration: Math.max(1.1, beatsOf(current, n) * 60 / (Number(tempoInput && tempoInput.value) || current.tempo)) });
      if (statusEl) {
        statusEl.textContent = 'Note ' + (idx + 1) + ' of ' + current.notes.length + ' · ' + pitchLabel(n.midi) +
          ' · string ' + (6 - n.string) + ', fret ' + n.fret + (n.finger ? ', finger ' + n.finger : ' (open)');
      }
    }

    function selectPiece(piece) {
      silenceAll();
      current = piece;
      cursor = 0;
      if (tempoInput) tempoInput.value = String(piece.tempo);
      if (tempoOut) tempoOut.textContent = piece.tempo + ' BPM';
      if (row) {
        Array.prototype.forEach.call(row.children, function (b) {
          var active = b.dataset.pieceId === piece.id;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      }
      if (card) {
        card.innerHTML = '<div class="gt-piece-meta"><span class="gt-piece-badge">' + piece.level + '</span>' +
          '<strong>' + piece.title + '</strong><span> · ' + piece.composer + ' · ' + piece.meter + '/4 time</span></div>' +
          '<p class="gt-piece-tip">' + piece.tip + '</p>';
      }
      scoreCtrl = window.GuitarScore.render(scoreHost, piece.notes, {
        title: piece.title,
        subdivision: piece.subdivision,
        meter: piece.meter,
        pickup: piece.pickup,
        onSelect: function (index) {
          silenceAll();
          cursor = index;
          soundNote(cursor);
          cursor = (cursor + 1) % current.notes.length;
        }
      });
      renderMiniBoard();
      if (statusEl) statusEl.textContent = 'Ready: ' + piece.title + ' (' + piece.notes.length + ' notes). Press Play or click any note.';
    }

    function tick() {
      if (!playing) return;
      if (cursor >= current.notes.length) {
        if (loopInput && loopInput.checked) cursor = 0;
        else {
          playing = false;
          if (playBtn) playBtn.textContent = '▶ Play';
          if (statusEl) statusEl.textContent = 'Finished ' + current.title + '. Play again or try faster when steady.';
          return;
        }
      }
      soundNote(cursor);
      var beats = beatsOf(current, current.notes[cursor]);
      cursor++;
      var bpm = Math.max(40, Math.min(160, Number(tempoInput ? tempoInput.value : current.tempo) || current.tempo));
      var ms = (60000 / bpm) * beats;
      timer = setTimeout(tick, ms);
    }

    if (row) {
      PIECES.forEach(function (piece) {
        var b = el('button', 'gc-pick-btn gc-type-btn', piece.title);
        b.type = 'button';
        b.dataset.pieceId = piece.id;
        b.addEventListener('click', function () { selectPiece(piece); });
        row.appendChild(b);
      });
    }
    if (tempoInput && tempoOut) {
      tempoInput.addEventListener('input', function () {
        tempoOut.textContent = tempoInput.value + ' BPM';
      });
    }
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        var wasPlaying = playing;
        silenceAll();
        if (wasPlaying) return;
        playing = true;
        if (cursor >= current.notes.length) cursor = 0;
        playBtn.textContent = '■ Stop';
        tick();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        silenceAll();
        cursor = cursor % current.notes.length;
        soundNote(cursor);
        cursor = (cursor + 1) % current.notes.length;
      });
    }
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        silenceAll();
        cursor = (cursor - 2 + current.notes.length) % current.notes.length;
        soundNote(cursor);
        cursor = (cursor + 1) % current.notes.length;
      });
    }
    if (stopBtn) {
      stopBtn.addEventListener('click', function () {
        silenceAll();
        cursor = 0;
        if (statusEl) statusEl.textContent = 'Reset to note 1 of ' + current.title + '.';
      });
    }

    selectPiece(PIECES[0]);
  }

  /* ==================== 2. Strumming lab ==================== */
  function initStrumLab() {
    var lab = document.getElementById('gtStrumLab');
    var GT = window.GuitarTheory;
    if (!lab || !GT) return;

    var grid = document.getElementById('gtStrumGrid');
    var chordSelect = document.getElementById('gtStrumChord');
    var tempoInput = document.getElementById('gtStrumTempo');
    var statusEl = document.getElementById('gtStrumStatus');
    var stopBtn = document.getElementById('gtStrumStop');

    var CHORDS = {
      Em: [0, 2, 2, 0, 0, 0],
      Am: ['x', 0, 2, 2, 1, 0],
      C: ['x', 3, 2, 0, 1, 0],
      G: [3, 2, 0, 0, 0, 3],
      D: ['x', 'x', 0, 2, 3, 2]
    };

    var timers = [];
    function clearStrum() {
      timers.forEach(clearTimeout);
      timers = [];
      lab.querySelectorAll('.gt-strum-slot.is-active').forEach(function (s) { s.classList.remove('is-active'); });
      lab.querySelectorAll('.gt-strum-card.is-playing').forEach(function (c) { c.classList.remove('is-playing'); });
    }
    window.addEventListener('guitar-studio-stop', clearStrum);
    if (window.AudioKit) window.AudioKit.onStop(clearStrum);

    function playPattern(pattern, cardEl) {
      var studioStopBtn = document.getElementById('studioStop');
      if (studioStopBtn) studioStopBtn.click();
      clearStrum();
      var key = chordSelect ? chordSelect.value : 'Em';
      var grip = CHORDS[key] || CHORDS.Em;
      var freqs = [];
      grip.forEach(function (f, i) { if (typeof f === 'number') freqs.push(GT.noteFreq(i, f)); });
      var bpm = Math.max(50, Math.min(140, Number(tempoInput ? tempoInput.value : 88) || 88));
      if (tempoInput) tempoInput.value = String(bpm);
      var eighthSec = 60 / bpm / 2;
      var slots = cardEl.querySelectorAll('.gt-strum-slot');
      cardEl.classList.add('is-playing');
      if (statusEl) statusEl.textContent = 'Playing ' + pattern.name + ' on ' + key + ' at ' + bpm + ' BPM…';

      pattern.slots.forEach(function (tok, idx) {
        var delay = idx * eighthSec;
        if (tok === 'D' && window.GuitarAudio) {
          window.GuitarAudio.strum(freqs, { delay: delay, spread: 0.016, duration: eighthSec * 2.2 });
        } else if (tok === 'U' && window.GuitarAudio) {
          window.GuitarAudio.strum(freqs.slice(-4), { delay: delay, spread: 0.014, reverse: true, duration: eighthSec * 1.8, gain: 0.25 });
        } else if (tok === 'B' && window.GuitarAudio) {
          window.GuitarAudio.pluck(freqs[0], { delay: delay, duration: eighthSec * 2.5 });
        }
        timers.push(setTimeout(function () {
          slots.forEach(function (s, j) { s.classList.toggle('is-active', j === idx); });
        }, delay * 1000));
      });
      timers.push(setTimeout(function () {
        clearStrum();
        if (statusEl) statusEl.textContent = 'Finished ' + pattern.name + ' on ' + key + '. Try keeping your picking wrist relaxed.';
      }, pattern.slots.length * eighthSec * 1000 + 250));
    }

    if (grid) {
      var labels = ['1', '&', '2', '&', '3', '&', '4', '&'];
      var tokenText = { D: '↓', U: '↑', B: 'B', '.': '·' };
      var tokenTitle = { D: 'Downstroke', U: 'Upstroke', B: 'Bass note', '.': 'Silent swing' };
      STRUM_PATTERNS.forEach(function (pat) {
        var card = el('article', 'gt-strum-card');
        card.appendChild(el('h4', '', pat.name));
        card.appendChild(el('p', 'gt-strum-feel', pat.feel));
        var beats = el('div', 'gt-strum-beats');
        beats.setAttribute('aria-label', pat.name + ' beat grid');
        pat.slots.forEach(function (tok, i) {
          var slot = el('div', 'gt-strum-slot is-tok-' + (tok === '.' ? 'rest' : tok.toLowerCase()));
          slot.appendChild(el('small', '', labels[i]));
          var sym = el('strong', '', tokenText[tok]);
          sym.title = tokenTitle[tok];
          slot.appendChild(sym);
          beats.appendChild(slot);
        });
        card.appendChild(beats);
        var btn = el('button', 'gc-btn gc-btn-primary', '▶ Hear ' + pat.name);
        btn.type = 'button';
        btn.addEventListener('click', function () { playPattern(pat, card); });
        card.appendChild(btn);
        grid.appendChild(card);
      });
    }
    if (stopBtn) {
      stopBtn.addEventListener('click', function () {
        var studioStopBtn = document.getElementById('studioStop');
        if (studioStopBtn) studioStopBtn.click();
        clearStrum();
        if (statusEl) statusEl.textContent = 'Stopped strumming pattern.';
      });
    }
  }

  /* ==================== 3. Tab-reading & fretboard-finding trainer ==================== */
  function initTabQuiz() {
    var host = document.getElementById('gtTabQuiz');
    var GT = window.GuitarTheory;
    if (!host || !GT) return;

    var promptBox = document.getElementById('gtTabQuizPrompt');
    var boardHost = document.getElementById('gtTabQuizBoard');
    var feedbackEl = document.getElementById('gtTabQuizFeedback');
    var scoreEl = document.getElementById('gtTabQuizScore');
    var hearBtn = document.getElementById('gtTabQuizHear');
    var nextBtn = document.getElementById('gtTabQuizNext');
    var levelSelect = document.getElementById('gtTabQuizLevel');

    var target = { string: 5, fret: 3 };
    var correct = 0;
    var attempts = 0;
    var solved = false;

    function pickTarget() {
      var maxFret = levelSelect && levelSelect.value === 'intermediate' ? 5 : 3;
      var s, f;
      do {
        s = Math.floor(Math.random() * 6);
        f = Math.floor(Math.random() * (maxFret + 1));
      } while (s === target.string && f === target.fret);
      target = { string: s, fret: f };
      solved = false;
      renderPrompt();
      renderQuizBoard();
      if (feedbackEl) {
        feedbackEl.textContent = 'Find string ' + (6 - target.string) + ' (' + GT.TUNING[target.string].label + '), ' +
          (target.fret === 0 ? 'open (0)' : 'fret ' + target.fret) + ' on the neck below.';
      }
    }

    function renderPrompt() {
      if (!promptBox) return;
      promptBox.replaceChildren();
      [5, 4, 3, 2, 1, 0].forEach(function (s) {
        var line = el('div', 'gt-quiz-tab-line' + (s === target.string ? ' is-target-string' : ''));
        line.appendChild(el('span', 'gt-quiz-str-name', GT.TUNING[s].label));
        var track = el('span', 'gt-quiz-track');
        track.textContent = s === target.string ? '── ' + target.fret + ' ──' : '─────';
        line.appendChild(track);
        promptBox.appendChild(line);
      });
      if (levelSelect && levelSelect.value === 'intermediate') {
        promptBox.appendChild(el('p', 'gt-quiz-pitch-hint', 'Pitch: ' + pitchLabel(OPENS[target.string] + target.fret)));
      }
    }

    function renderQuizBoard() {
      if (!boardHost) return;
      boardHost.replaceChildren();
      var board = el('div', 'gc-board is-interactive');
      board.style.setProperty('--gc-frets', 5);
      var head = el('div', 'gc-row gc-head-row');
      head.appendChild(el('div', 'gc-open-label', 'Open'));
      for (var f = 1; f <= 5; f++) head.appendChild(el('div', 'gc-fret-label', String(f)));
      board.appendChild(head);

      [5, 4, 3, 2, 1, 0].forEach(function (s) {
        var r = el('div', 'gc-row');
        r.setAttribute('data-string', STRING_NAMES[s]);
        var openCell = el('button', 'gc-cell gc-open-cell');
        openCell.type = 'button';
        openCell.setAttribute('aria-label', 'String ' + (6 - s) + ', ' + GT.TUNING[s].label + ' string, open');
        openCell.innerHTML = '<span class="gc-string-tag">' + GT.TUNING[s].label + '</span>';
        openCell.addEventListener('click', function () { checkAnswer(s, 0, openCell); });
        r.appendChild(openCell);

        for (var fret = 1; fret <= 5; fret++) {
          (function (fr) {
            var cell = el('button', 'gc-cell');
            cell.type = 'button';
            cell.setAttribute('aria-label', 'String ' + (6 - s) + ', ' + GT.TUNING[s].label + ' string, fret ' + fr);
            cell.addEventListener('click', function () { checkAnswer(s, fr, cell); });
            r.appendChild(cell);
          })(fret);
        }
        board.appendChild(r);
      });
      boardHost.appendChild(board);
    }

    function checkAnswer(s, f, cell) {
      if (window.GuitarAudio) window.GuitarAudio.pluck(GT.noteFreq(s, f), { duration: 1.2 });
      if (solved) return;
      attempts++;
      var ok = s === target.string && f === target.fret;
      boardHost.querySelectorAll('.is-wrong-pick, .is-right-pick').forEach(function (b) {
        b.classList.remove('is-wrong-pick', 'is-right-pick');
      });
      if (ok) {
        correct++;
        solved = true;
        cell.classList.add('is-right-pick');
        cell.innerHTML = (f === 0 ? '<span class="gc-string-tag">' + GT.TUNING[s].label + '</span>' : '') +
          '<span class="gc-dot gc-open-dot"><span class="gc-degree-label">✓</span></span>';
        if (feedbackEl) {
          feedbackEl.textContent = '✓ Correct! String ' + (6 - s) + ' (' + GT.TUNING[s].label + '), ' +
            (f === 0 ? 'open' : 'fret ' + f) + ' = ' + pitchLabel(OPENS[s] + f) + '.';
        }
      } else {
        cell.classList.add('is-wrong-pick');
        if (feedbackEl) {
          feedbackEl.textContent = 'That was string ' + (6 - s) + ' (' + GT.TUNING[s].label + '), ' +
            (f === 0 ? 'open' : 'fret ' + f) + '. Target is string ' + (6 - target.string) + ' (' + GT.TUNING[target.string].label + '), ' +
            (target.fret === 0 ? 'open (0)' : 'fret ' + target.fret) + '.';
        }
      }
      if (scoreEl) scoreEl.textContent = 'Score: ' + correct + ' / ' + attempts;
    }

    if (hearBtn) {
      hearBtn.addEventListener('click', function () {
        if (window.GuitarAudio) window.GuitarAudio.pluck(GT.noteFreq(target.string, target.fret), { duration: 1.5 });
      });
    }
    if (nextBtn) nextBtn.addEventListener('click', pickTarget);
    if (levelSelect) levelSelect.addEventListener('change', pickTarget);

    pickTarget();
  }

  function init() {
    initPiecePlayer();
    initStrumLab();
    initTabQuiz();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})(typeof window !== 'undefined' ? window : globalThis);
