// Opening a long fretted score ("Original score" view) once froze the page for two minutes: the engraver measured every
// tab number inside the growing drawing. Counts measurements, not seconds, so a slow machine can't fail it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const BARS = 60, PARTS = 3, TUNING = [['E', 2], ['A', 2], ['D', 3], ['G', 3], ['B', 3], ['E', 4]];
const SCALE = [['E', 4, 0], ['F', 4, 1], ['G', 4, 3], ['A', 4, 5], ['B', 4, 7], ['C', 5, 8], ['D', 5, 10], ['E', 5, 12]];
function longTab() {
  const note = ([step, octave, fret], tab) => `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>1</duration><voice>${tab ? 5 : 1}</voice><type>eighth</type><staff>${tab ? 2 : 1}</staff>${tab ? `<notations><technical><string>1</string><fret>${fret}</fret></technical></notations>` : ''}</note>`;
  const opening = `<attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><staves>2</staves><clef number="1"><sign>G</sign><line>2</line><clef-octave-change>-1</clef-octave-change></clef><clef number="2"><sign>TAB</sign><line>5</line></clef><staff-details number="2"><staff-lines>6</staff-lines>${TUNING.map(([step, octave], i) => `<staff-tuning line="${i + 1}"><tuning-step>${step}</tuning-step><tuning-octave>${octave}</tuning-octave></staff-tuning>`).join('')}</staff-details></attributes>`;
  const bar = (n) => `<measure number="${n}">${n === 1 ? opening : ''}${SCALE.map((p) => note(p)).join('')}<backup><duration>8</duration></backup>${SCALE.map((p) => note(p, true)).join('')}</measure>`;
  const ids = Array.from({ length: PARTS }, (_, i) => `P${i}`), bars = Array.from({ length: BARS }, (_, i) => bar(i + 1)).join('');
  return `<?xml version="1.0"?><score-partwise version="4.0"><work><work-title>Long tab</work-title></work><part-list>${ids.map((id) => `<score-part id="${id}"><part-name>Guitar ${id}</part-name></score-part>`).join('')}</part-list>${ids.map((id) => `<part id="${id}">${bars}</part>`).join('')}</score-partwise>`;
}

test('a long fretted score measures each tab number once, not once per note', async () => {
  const browser = await chromium.launch({ executablePath: findChromium(), headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(30000);
    await page.addInitScript(() => {
      const measure = SVGGraphicsElement.prototype.getBBox;
      window.measured = 0;
      SVGGraphicsElement.prototype.getBBox = function (...args) {
        if (this.closest('.fb-arrangement')) window.measured++;
        return measure.apply(this, args);
      };
    });
    await page.goto('http://127.0.0.1:8080/lessons/music/theory/fake-book.html');
    await page.waitForSelector('#fakebook.is-ready');
    await page.locator('[data-fb-import-file]').setInputFiles({ name: 'long.musicxml', mimeType: 'application/xml', buffer: Buffer.from(longTab()) });
    await page.waitForSelector('.fb-arrangement-pages .staffline[data-system]');
    const { measured, frets } = await page.evaluate(() => ({
      measured: window.measured,
      frets: [...document.querySelectorAll('.fb-arrangement-pages text')].filter((t) => /^\d+$/.test(t.textContent)).length,
    }));
    assert.ok(frets >= BARS * PARTS * SCALE.length, `every fret is drawn (${frets})`);
    assert.ok(measured < 100, `${measured} measurements for ${frets} numbers`);
  } finally { await browser.close(); }
});
