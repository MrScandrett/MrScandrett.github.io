/* Show Cue Desk · Newsies Jr. rehearsal.
 * The student is the stage manager: call standby when the warning moment comes, call GO on the
 * trigger, and recover when the operator misses a cue. The script is original stage directions
 * (no dialogue or lyrics from the show). Sounds are synthesized, so nothing is downloaded.
 * Mounts on [data-cue-rehearsal]. */
(function () {
  'use strict';

  var root = document.querySelector('[data-cue-rehearsal]');
  if (!root) return;

  var CUES = {
    1: { name: 'Preshow chime', sound: 'chime' },
    2: { name: 'City dawn bells', sound: 'bells' },
    3: { name: 'Printing press', sound: 'press' },
    4: { name: 'Trolley bell', sound: 'trolley', missed: true },
    5: { name: 'Theatre applause', sound: 'applause' },
    6: { name: 'Police whistle', sound: 'whistle' }
  };
  // warn = the moment to call "Standby sound N"; go = the trigger for "Sound N, GO".
  var SCRIPT = [
    { text: 'Places. House lights at full; the audience is settling.', warn: 1 },
    { text: 'House lights fade to half.', go: 1 },
    { text: 'The preshow announcement ends. Blackout.', warn: 2 },
    { text: 'Lights rise slowly on a rooftop above Manhattan, 1899. Dawn.', go: 2 },
    { text: 'Jack and Crutchie talk about leaving the city for Santa Fe.' },
    { text: 'Jack swings onto the ladder. Lights shift for the scene change.', warn: 3 },
    { text: 'Pulitzer’s office at the New York World. His staff wait.' },
    { text: 'Pulitzer slams the morning edition onto his desk.', go: 3 },
    { text: 'He decides to raise the price the newsies pay for their papers.', warn: 4 },
    { text: 'Scene change: the newsies cross downstage toward the distribution window.', go: 4 },
    { text: 'The newsies line up at the window and hear about the new price.', warn: 5 },
    { text: 'Scene change: Medda’s theatre in the Bowery.' },
    { text: 'Medda finishes her number and takes a bow.', go: 5 },
    { text: 'Back on the street, the boys argue about going on strike.', warn: 6 },
    { text: 'Snyder, the warden of the Refuge, spots Jack across the street.', go: 6 },
    { text: 'Jack runs. Blackout. End of the rehearsal.' }
  ];
  var ON_TIME_MS = 1500;

  var $ = function (sel) { return root.querySelector(sel); };
  var scriptEl = $('.cr-script');
  var operatorEl = $('.cr-operator');
  var standbyBtn = $('.cr-standby');
  var goBtn = $('.cr-go');
  var startBtn = $('.cr-start');
  var paceSel = $('.cr-pace');
  var recoverEl = $('.cr-recover');
  var reportEl = $('.cr-report');

  var ctx = null;
  var timer = 0;
  var state;

  function reset() {
    clearTimeout(timer);
    state = {
      line: -1,          // index of the last line shown
      lineAt: 0,         // when it appeared
      next: 1,           // next cue the operator will take
      standby: null,     // cue the operator is standing by on
      results: {},       // cue -> { standby, go, note }
      warnShown: {},     // cue -> true once its warning line is up
      goShown: {},       // cue -> time its trigger appeared
      missedPending: false,
      running: false
    };
    for (var n in CUES) state.results[n] = { standby: 'not called', go: 'not called', note: '' };
  }

  function say(text, tone) {
    operatorEl.textContent = text;
    operatorEl.dataset.tone = tone || '';
  }

  function showLine() {
    state.line++;
    var item = SCRIPT[state.line];
    if (!item) return finish();
    state.lineAt = performance.now();
    var li = document.createElement('li');
    li.textContent = item.text;
    if (item.warn) { li.dataset.warn = item.warn; state.warnShown[item.warn] = true; }
    if (item.go) { li.dataset.go = item.go; state.goShown[item.go] = state.lineAt; }
    var prev = scriptEl.querySelector('.is-current');
    if (prev) prev.classList.remove('is-current');
    li.classList.add('is-current');
    scriptEl.append(li);
    li.scrollIntoView({ block: 'nearest' });
    // A trigger nobody called: note it once the moment has clearly passed.
    if (item.go) {
      var n = item.go;
      setTimeout(function () {
        if (state.running && state.results[n].go === 'not called' && state.next === n && !state.missedPending) {
          state.results[n].note = 'Trigger passed with no GO.';
        }
      }, ON_TIME_MS + 400);
    }
    timer = setTimeout(showLine, Number(paceSel.value));
  }

  function callStandby() {
    if (!state.running) return;
    var n = state.next;
    if (!CUES[n]) return say('There are no more cues to stand by for.');
    if (state.standby === n) return say('Still standing by on sound ' + n + '.');
    state.standby = n;
    var r = state.results[n];
    r.standby = state.goShown[n] ? 'late (after the trigger)' : state.warnShown[n] ? 'on time' : 'early';
    say('Operator: “Standing by on sound ' + n + ', ' + CUES[n].name.toLowerCase() + '.”', 'ok');
  }

  function callGo() {
    if (!state.running) return;
    var n = state.next;
    if (state.standby !== n) {
      say('Operator: “I’m not on standby. Which cue?” Call standby first.', 'warn');
      if (CUES[n] && state.results[n].go === 'not called') state.results[n].note = 'GO called with no standby.';
      return;
    }
    var r = state.results[n];
    var shown = state.goShown[n];
    var timing = !shown ? 'early (before the trigger)' :
      performance.now() - shown <= ON_TIME_MS ? 'on time' : 'late (' + ((performance.now() - shown) / 1000).toFixed(1) + ' s)';
    if (CUES[n].missed && !r.missedOnce) {
      r.missedOnce = true;
      r.go = timing;
      say('Operator: …', 'warn');
      state.missedPending = true;
      setTimeout(function () {
        if (!state.running) return;
        say('Silence. Sound ' + n + ' did not play. The operator is looking at you.', 'bad');
        recoverEl.hidden = false;
        recoverEl.querySelector('button').focus();
      }, 1100);
      return;
    }
    if (r.go === 'not called') r.go = timing;
    fire(n);
  }

  function fire(n) {
    play(CUES[n].sound);
    say('Sound ' + n + ': ' + CUES[n].name + ' ▶', 'ok');
    state.standby = null;
    state.next = n + 1;
  }

  function recover(choice) {
    recoverEl.hidden = true;
    state.missedPending = false;
    var n = state.next;
    var r = state.results[n];
    if (choice === 'again') {
      r.note = 'Recovery: called it again. The bell landed late, over the scene at the window.';
      fire(n);
      say('The trolley bell rings over the newsies at the window. A mood cue whose moment has passed is better cut.', 'warn');
    } else if (choice === 'skip') {
      r.note = 'Recovery: cut the cue and moved on. ✔';
      state.standby = null;
      state.next = n + 1;
      say('Operator: “Sound ' + n + ' is cut.” Now call standby for sound ' + (n + 1) + '.', 'ok');
    } else {
      r.note = 'Recovery: said nothing. The operator is still on sound ' + n + '.';
      say('The operator is still standing by on sound ' + n + '. Your next GO will fire the wrong sound.', 'bad');
    }
  }

  function finish() {
    state.running = false;
    standbyBtn.disabled = goBtn.disabled = true;
    startBtn.disabled = false;
    startBtn.textContent = 'Run it again';
    recoverEl.hidden = true;
    var onTime = 0;
    var rows = Object.keys(CUES).map(function (n) {
      var r = state.results[n];
      if (r.standby === 'on time') onTime++;
      if (r.go === 'on time') onTime++;
      return '<tr><th scope="row">' + n + '</th><td>' + CUES[n].name + '</td><td>' + r.standby + '</td><td>' + r.go +
        '</td><td>' + (r.note || '') + '</td></tr>';
    }).join('');
    reportEl.innerHTML = '<h3>Rehearsal report · ' + onTime + ' of 12 calls on time</h3>' +
      '<table><thead><tr><th scope="col">Cue</th><th scope="col">Sound</th><th scope="col">Standby</th>' +
      '<th scope="col">GO</th><th scope="col">Notes</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p>Show this report to your teacher, then trade roles: one partner calls, the other runs the desk above.</p>';
    reportEl.hidden = false;
    say('Blackout. Rehearsal complete.');
  }

  function start() {
    reset();
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    scriptEl.innerHTML = '';
    reportEl.hidden = true;
    recoverEl.hidden = true;
    state.running = true;
    standbyBtn.disabled = goBtn.disabled = false;
    startBtn.disabled = true;
    say('Operator: “Ready when you are.”');
    showLine();
    standbyBtn.focus();
  }

  // ── Synthesized sounds ────────────────────────────────────────────────
  function tone(freq, at, dur, type, gain) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(ctx.destination);
    o.start(at);
    o.stop(at + dur + 0.05);
    return o;
  }
  function noise(at, dur, freq, q, gain, pulses) {
    var len = Math.ceil(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      var env = pulses ? Math.pow(Math.max(0, Math.sin(Math.PI * pulses * i / len)), 6) * (0.5 + Math.random() * 0.5) : 1;
      d[i] = (Math.random() * 2 - 1) * env;
    }
    var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf;
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(gain, at);
    g.gain.setValueAtTime(gain, at + dur * 0.8);
    g.gain.linearRampToValueAtTime(0, at + dur);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(at);
  }
  function play(kind) {
    if (!ctx) return;
    var t = ctx.currentTime + 0.02;
    if (kind === 'chime') { tone(784, t, 0.9); tone(523, t + 0.45, 1.3); }
    else if (kind === 'bells') {
      [0, 1.1, 2.2].forEach(function (d) { [392, 784, 1180, 1570].forEach(function (f, k) { tone(f, t + d, 2.2 - k * 0.4, 'sine', 0.12 / (k + 1)); }); });
    } else if (kind === 'press') { noise(t, 2.4, 180, 1.2, 0.9, 9); tone(55, t, 2.4, 'sawtooth', 0.05); }
    else if (kind === 'trolley') { tone(1320, t, 0.5, 'triangle', 0.25); tone(1320, t + 0.28, 0.6, 'triangle', 0.25); }
    else if (kind === 'applause') { noise(t, 3, 2500, 0.6, 0.6, 60); }
    else if (kind === 'whistle') {
      var o = tone(2900, t, 1.1, 'sine', 0.18), lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 28; lg.gain.value = 120; lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + 1.2);
    }
  }

  startBtn.addEventListener('click', start);
  standbyBtn.addEventListener('click', callStandby);
  goBtn.addEventListener('click', callGo);
  recoverEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-recover]');
    if (b) recover(b.dataset.recover);
  });
  root.addEventListener('keydown', function (e) {
    if (!state || !state.running || e.target.matches('select')) return;
    if (e.key === 's' || e.key === 'S') { e.preventDefault(); callStandby(); }
    else if (e.key === 'g' || e.key === 'G') { e.preventDefault(); callGo(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state && state.running) { clearTimeout(timer); finish(); }
  });
  reset();
})();
