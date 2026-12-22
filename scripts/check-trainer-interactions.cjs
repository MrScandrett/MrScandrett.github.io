// Run with node scripts/check-trainer-interactions.cjs from the repository root.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');

async function check() {
  const read = path => readFileSync(path, 'utf8');
  const { window } = new JSDOM(read('lessons/music/theory/sheet-music-trainer.html'), {
    url: 'https://localhost/?level=0', runScripts: 'outside-only', pretendToBeVisual: true
  });
  const doc = window.document;
  const byId = id => doc.getElementById(id);
  const stage = () => doc.querySelector('#stbStage svg');
  const drill = id => doc.querySelector('[data-drill="' + id + '"]').click();
  const press = key => doc.activeElement.dispatchEvent(new window.KeyboardEvent('keydown', {
    key, bubbles: true, cancelable: true
  }));
  const errors = [];
  window.addEventListener('error', e => errors.push(e.message));
  window.Element.prototype.scrollIntoView = () => {};
  window.SVGElement.prototype.getScreenCTM = () => null;
  window.matchMedia = () => ({ matches: false });
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.localStorage.setItem('stb-stats-v1', JSON.stringify({
    'g68:interval-id': { t: 2, c: 0, best: 0, recent: [0,0],
      patterns: Array(2).fill({ skill: 'minor third', ok: false }) }
  }));
  try {
    for (const script of ['music-notation', 'lessons/sheet-music-trainer', 'lessons/trainer-worksheets', 'practice-settings', 'lessons/sight-gen', 'lessons/sight-reading', 'lessons/bell-games', 'lessons/bell-room', 'lessons/notation-gen', 'lessons/notation-practice', 'lessons/rhythm-gen', 'lessons/rhythm-practice', 'lessons/fake-book-pitch', 'lessons/ear-gen', 'lessons/ear-room','lessons/saxophone-fingerings','lessons/inst-gen','lessons/inst-room']) {
      window.eval(read('assets/js/' + script + '.js'));
    }
    await new Promise(resolve => doc.addEventListener('DOMContentLoaded', resolve));
    byId('wsOpen').click();
    byId('wsShuffle').focus();
    const score = byId('stbScore').textContent;
    press('a');
    press('c');
    assert.equal(byId('stbScore').textContent, score);
    byId('wsLab').open = false;

    drill('note-build');
    const prompt = byId('stbPrompt').textContent;
    const original = stage().outerHTML;
    // Treble step 4 is B4, outside the PreK C4–G4 range.
    stage().focus();
    press('Enter');
    assert.ok(byId('stbAnswerStaff').querySelector('svg'));
    assert.ok(stage().querySelector('.is-bad'));
    assert.equal(byId('stbCompare').hidden, false);
    assert.equal(byId('stbHelp').hidden, false);
    assert.match(byId('stbExplanation').textContent, /clef/);
    byId('stbInspect').click();
    assert.ok(byId('stbLab').open);
    byId('stbLab').open = false;
    byId('stbPracticeSheet').click();
    assert.ok(byId('wsLab').open);
    assert.equal(doc.querySelector('#wsRows [data-field="drill"]').value, 'note-build');
    assert.ok(byId('wsPreview').textContent.includes(prompt.replace(/Ring the (.+?) bell!.*/, 'Draw the $1 bell on the staff.')));
    assert.equal(byId('wsRows').children.length, 3);
    byId('wsLab').open = false;
    assert.equal(doc.querySelector('[data-record="note-build"]').textContent, '0 / 1');
    byId('rhOpen').click();
    byId('rhMode').value = 'fill';
    byId('rhMode').onchange();
    doc.querySelector('#rhChoices button').click();
    assert.match(byId('stbActivities').textContent, /finish the bar/);
    assert.match(byId('stbPlanActivities').textContent, /finish the bar/);
    byId('rhLab').open = false;
    const stats = () => window.localStorage.getItem('stb-stats-v1');
    const first = stats();
    assert.ok(first);
    byId('stbRetry').click();
    assert.equal(byId('stbAnswerStaff').textContent, '');
    stage().focus();
    press('Enter');
    assert.equal(stats(), first);
    assert.match(byId('stbScore').textContent, /^0\/1/);
    drill('scale-build');
    stage().focus();
    for (const k of ['Enter', 'ArrowDown', 'Enter', 'Backspace']) {
      press(k);
      assert.equal(doc.activeElement, stage());
    }
    byId('stbReviewMistakes').click();
    assert.equal(stage().outerHTML, original);
    assert.ok(byId('stbPrompt').textContent.endsWith(prompt));
    const sol = prompt.match(/Ring the (\w+)/)[1];
    const target = ['Do','Re','Mi','Fa','Sol'].indexOf(sol);
    assert.ok(target >= 0);
    stage().focus();
    for (let i = 0; i < 6 - target; i++) press('ArrowDown');
    press('Enter');
    assert.ok(byId('stbReviewMistakes').hidden);
    assert.ok(byId('stbRetry').hidden);
    assert.equal(stats(), first);
    // Build D E F F above the supplied C. Only the final F should be flagged.
    drill('scale-build');
    stage().focus();
    for (let i = 0; i < 5; i++) press('ArrowDown');
    for (const k of ['Enter','ArrowUp','Enter','ArrowUp','Enter','Enter']) press(k);
    doc.querySelector('#stbControls [data-act="check"]').click();
    assert.equal(stage().querySelectorAll('.is-bad').length, 1);
    assert.equal(stage().querySelectorAll('.is-good').length, 3);
    const played = [];
    window.AudioKit = { context: () => ({}), peek: () => null, note: n => { played.push(n.midi); } };
    window.MusicSynth = {};
    const timer = window.setTimeout;
    let second;
    window.setTimeout = fn => { second = fn; };
    byId('stbCompare').click();
    window.setTimeout = timer;
    await Promise.resolve();
    assert.deepEqual(played, [60,62,64,65,65]);
    second();
    await Promise.resolve();
    assert.deepEqual(played.slice(5), [60,62,64,65,67]);
    delete window.AudioKit;
    delete window.MusicSynth;
    byId('stbResetProgress').click();
    byId('stbLevels').value = '2';
    byId('stbLevels').dispatchEvent(new window.Event('change'));
    assert.equal(byId('stbResetProgress').hasAttribute('data-confirm'), false);
    byId('stbResetProgress').click();
    assert.match(byId('stbResetProgress').textContent, /Confirm reset for Grades 3–5/);
    assert.match(byId('stbGoal').textContent, /Not started/);
    for (let level = 0; level < 6; level++) {
      byId('stbLevels').value = String(level);
      byId('stbLevels').dispatchEvent(new window.Event('change'));
      byId('sr-open').click();
      assert.equal(+byId('sr-level').value, [0,1,2,4,6,7][level]);
      assert.ok(byId('sr-paper').querySelector('svg').hasAttribute('viewBox'));
      byId('sr-level').value = '5';
      byId('sr-panel').open = false;
      byId('sr-open').click();
      assert.equal(byId('sr-level').value, '5');
      byId('sr-sync').click();
      assert.equal(+byId('sr-level').value, [0,1,2,4,6,7][level]);
      byId('sr-panel').open = false;
      byId('rhOpen').click();
      assert.equal(+byId('rhSet').value, [0,0,1,2,3,6][level]);
      byId('rhLab').open = false;
      if (level > 0) assert.doesNotMatch(byId('stbActivities').textContent, /finish the bar/);
      if (level === 3) {
        byId('stbGuidedStart').click();
        assert.equal(doc.querySelector('.stb-drill.is-on').dataset.topic, 'interval');
      }
      for (const mode of ['id', 'build']) {
        doc.querySelectorAll('.stb-drill-modes button')[mode === 'id' ? 0 : 1].click();
        for (const topic of ['note','interval','key','chord','scale']) {
          drill(topic + '-' + mode);
          const hints = new Set();
          for (let i = 0; i < 3; i++) {
            byId('stbHintBtn').click();
            const hint = byId('stbHint').textContent;
            assert.ok(hint && !/undefined|NaN/.test(hint), topic + ' ' + hint);
            hints.add(hint);
          }
          assert.equal(hints.size, 3, level + ' ' + topic + ' ' + mode);
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log('Trainer interaction checks passed');
  } finally {
    window.close();
  }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
