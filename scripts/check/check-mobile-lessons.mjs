import { JSDOM } from 'jsdom';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { findChromium } from '../../lib/find-chromium.mjs';

const reading = 'lessons/humanities/roads-to-rome.html';
const simulation = 'lessons/cosmology/pale-blue-dot.html';
const base = process.env.LESSON_BASE_URL || 'http://127.0.0.1:8080/';
const sizes = [[375,667],[390,844],[430,932],[744,1133],[820,1180],[1024,1366],[768,1366]];

for (const file of [reading, simulation]) {
  const { window: w } = new JSDOM(readFileSync(file, 'utf8'), {
    url: new URL(file, base).href, runScripts: 'outside-only', pretendToBeVisual: true
  });
  const d = w.document;
  const get = selector => d.querySelector(selector);
  w.innerWidth = 390;
  const breakpoint = new w.EventTarget();
  breakpoint.matches = true;
  w.matchMedia = query => query === '(max-width: 1280px)' ? breakpoint
    : { matches: query.includes('max-width'), addEventListener() {} };
  w.HTMLElement.prototype.getClientRects = () => [{}];
  let scrolled;
  w.HTMLElement.prototype.scrollIntoView = function () { scrolled = this; };
  const run = script => w.eval(readFileSync('assets/js/' + script + '.js', 'utf8'));
  try {
    if (file === reading) {
      run('nav-mobile');
      get('.nav-toggle').click();
      const menu = get('.nav-toggle');
      breakpoint.matches = false;
      breakpoint.dispatchEvent(new w.Event('change'));
      assert.equal(menu.getAttribute('aria-expanded'), 'false', 'desktop must clear expanded navigation');
      breakpoint.matches = true;
      breakpoint.dispatchEvent(new w.Event('change'));
      menu.click();
      get('.nav-settings-toggle').click();
      assert.equal(menu.getAttribute('aria-expanded'), 'false', 'settings replaces navigation');
      menu.click();
      assert.ok(get('.nav-settings-panel').hidden);
      d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
      assert.equal(d.activeElement, menu);
      menu.click();
      const jump = get('.cos-section-jump');
      assert.ok(jump.options.length >= 3);
      jump.value = '0';
      jump.dispatchEvent(new w.Event('change'));
      assert.equal(scrolled, get('main h2'));
      assert.equal(d.activeElement, scrolled);
      assert.equal(get('.nav-toggle').getAttribute('aria-expanded'), 'false');
    } else {
      run('lesson-layout');
      await new Promise(resolve => w.addEventListener('load', resolve, { once: true }));
      get('.ll-tab:last-child').click();
      assert.equal(get('.ll-panel').dataset.llCollapsed, 'false');
      d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
      assert.equal(get('.ll-panel').dataset.llCollapsed, 'true');
      assert.ok(get('.ll-panel-body').hasAttribute('inert'));
    }
  } finally { w.close(); }
}
console.log('Lesson section navigation and drawer interactions passed.');
if (process.argv.includes('--browser')) {
  const engine = process.env.MOBILE_ENGINE || 'chromium';
  assert.ok(['chromium','webkit'].includes(engine));
  const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ executablePath: findChromium() });
  const reports = process.env.MOBILE_REPORT_DIR;
  if (reports) mkdirSync(reports, {recursive:true});
  const measurements = [];
  let checks = 0;
  const failures = [];
  try {
    for (const file of [reading, simulation, 'lessons/music/instruments/piano.html',
      'lessons/physics/mechanics/conservation-of-momentum.html',
      'lessons/physics/electricity-and-magnetism/what-is-electricity.html',
      'lessons/engineering/mechanical-and-civil-design/friction-and-efficiency.html',
      'lessons/3d-design/cad-and-printing/cad-camera-controls.html',
      'lessons/applied-physics-materials/squishy-science-lab.html',
      ...['trail-game-builder','lemonade-tycoon-builder','inside-classic-snake',
        ...['catch','maze','flappy','pong','shooter','rhythm','cyoa','quiz','clicker'].map(name => 'game-tutorials/' + name)]
        .map(name => 'lessons/computer-science/graphics-and-games/' + name + '.html'),
      'music-lab.html', 'lessons/music/theory/fake-book.html', 'lessons/music/pioneers/beethoven.html',
      ...['guitar','drums','saxophone','violin-fingerboard'].map(name => 'lessons/music/instruments/' + name + '.html'),
      'lessons/computer-science/office/data-studio.html',
      'lessons/computer-science/office/office-os.html',
      'lessons/computer-science/office/writer.html',
      'lessons/computer-science/office/slides.html',
      'lessons/2d-design/photo-editing-workshop.html',
      'lessons/2d-design/vector-drawing-studio.html',
      'lessons/2d-design/poster-design-project.html',
      'lessons/engineering/arduino-and-electronics/electronic-schematics.html',
      'lessons/technical-elements/stagecraft/projection-mapping.html',
      'lessons/3d-design/sculpture/pottery.html']) {
      const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: {width:375,height:667} });
      try {
        const response = await page.goto(new URL(file, base).href, { waitUntil: 'domcontentloaded' });
        assert.ok(response.ok(), file);
        measurements.push(await page.evaluate(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          const assets = performance.getEntriesByType('resource');
          return { path:location.pathname, domReadyMs:Math.round(nav.domContentLoadedEventStart),
            requestsAtDomReady:assets.length, transferredAtDomReady:assets.reduce((sum,r)=>sum+(r.transferSize||0),0) };
        }));
        const expand = page.locator('.gt-expand');
        if (await expand.count()) await expand.first().click();
        for (const [width,height] of sizes.flatMap(([x,y]) => [[x,y],[y,x]])) {
          await page.setViewportSize({width,height});
          await page.waitForTimeout(400);
          const issues = await page.evaluate(() => {
            const errors = [];
            for (const el of document.querySelectorAll('html,.ll-sim,[data-creation-primary],.site-header .nav-wrap')) {
              if (el.clientWidth && el.scrollWidth > el.clientWidth + 2) errors.push((el.className || el.tagName) + ' overflow');
            }
            for (const el of document.querySelectorAll('.nav-toggle,.ll-panel-close,.ll-tab,.ll-open-btn')) {
              const r = el.getBoundingClientRect();
              if (!r.width || el.closest('[inert]')) continue;
              if (r.height < 44 || r.width < 44) errors.push(el.className + ' undersized');
            }
            const play = document.querySelector('.gt-play-view[open]');
            if (play) {
              for (const node of play.querySelectorAll('canvas,.gt-touch button,.gt-expand')) {
                const r = node.getBoundingClientRect();
                if (!r.width || r.height < 44 || r.top < -1 || r.left < -1 || r.right > innerWidth+1 || r.bottom > innerHeight+1)
                  errors.push('play view clipping: ' + node.tagName);
              }
            }
            const toggle = document.querySelector('.office-disclosure');
            if (toggle && toggle.closest('[data-creation-primary]').offsetWidth) {
              const phone = matchMedia('(max-width:760px), (max-height:540px) and (orientation:landscape)').matches;
              if (phone && toggle.offsetHeight < 44) errors.push('missing or small Office disclosure');
              if (!phone && toggle.offsetHeight) errors.push('desktop disclosure');
            }
            for (const grid of document.querySelectorAll('[data-touch-active]')) {
              const dock = grid.querySelector('.creation-dock');
              const stage = grid.querySelector('[data-touch-stage]').getBoundingClientRect();
              if (!stage.width || !stage.height || !dock.offsetHeight) errors.push('missing canvas or dock');
              for (const button of dock.querySelectorAll('button:not([hidden])')) {
                const panel = document.getElementById(button.getAttribute('aria-controls'));
                if (button.offsetHeight < 44) errors.push('small dock button');
                if (button.getAttribute('aria-expanded') !== String(!!panel.offsetWidth)) errors.push('panel visibility');
              }
            }
            return errors;
          });
          checks++;
          if (issues.length) {
            failures.push({file,width,height,issues});
            if (reports && failures.length <= 25) await page.screenshot({path:reports+'/'+checks+'-'+width+'x'+height+'.png',timeout:5000});
          }
        }
      } catch (error) {
        failures.push({file,error:error.message});
      } finally { await page.close(); }
    }
  } finally { await browser.close(); }
  const result = { engine, checks, failures, measurements };
  if (reports) writeFileSync(reports+'/audit.json', JSON.stringify(result,null,2));
  console.log(engine + ': ' + checks + ' responsive checks, ' + failures.length + ' failures.');
  assert.deepEqual(failures, []);
}
