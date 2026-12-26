import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stackLayout, sizeExamples, fitProgram, classroomOptions, READABLE_SCALE, MIN_SCALE, MAX_SCALE } from '../assets/js/blockly-classroom.mjs';

test('editors never open below the readable zoom and always get zoom buttons', () => {
  for (const startScale of [undefined, 0.68, 0.72, 0.85]) {
    const out = classroomOptions({ zoom: { controls: false, startScale } }, 'theme');
    assert.equal(out.zoom.controls, true);
    assert.ok(out.zoom.startScale >= READABLE_SCALE, `startScale ${startScale}`);
    assert.ok(out.zoom.minScale >= MIN_SCALE && out.zoom.minScale <= out.zoom.startScale);
    assert.ok(out.zoom.maxScale >= MAX_SCALE);
    assert.equal(out.theme, 'theme');
  }
});

test('fixed-view demos keep their own zoom-button choice', () => {
  assert.equal(classroomOptions({ scrollbars: false, zoom: { controls: false } }).zoom.controls, false);
  assert.equal(classroomOptions({ move: { scrollbars: false } }).zoom.controls, undefined);
});

test('a larger lesson zoom and a lesson theme are kept', () => {
  const out = classroomOptions({ theme: 'own', zoom: { startScale: 1.2, maxScale: 3 } }, 'classroom');
  assert.equal(out.theme, 'own');
  assert.equal(out.zoom.startScale, 1.2);
  assert.equal(out.zoom.maxScale, 3);
});

test('classroom: false opts out untouched', () => {
  const opts = { classroom: false, zoom: { startScale: 0.5 } };
  assert.deepEqual(classroomOptions(opts, 'classroom'), { zoom: { startScale: 0.5 } });
});

test('the vendored Blockly bundle includes the classroom layer', async () => {
  const entry = await readFile(new URL('../scripts/build/blockly-browser-entry.js', import.meta.url), 'utf8');
  assert.match(entry, /installClassroomBlockly\(/);
  const bundle = await readFile(new URL('../assets/vendor/blockly.min.js', import.meta.url), 'utf8');
  assert.match(bundle, /data-blockly-classroom/, 'run npm run build:blockly');
});

test('flat palettes open on demand and preserve lesson blocks', () => {
  const toolbox = { kind: 'flyoutToolbox', contents: [{ kind: 'block', type: 'math_number' }] };
  const out = classroomOptions({ toolbox });
  assert.equal(out.horizontalLayout, true);
  assert.equal(out.toolbox.kind, 'categoryToolbox');
  assert.deepEqual(out.toolbox.contents[0].contents, toolbox.contents);
  assert.equal(classroomOptions({ toolbox, scrollbars: false }).toolbox, toolbox);
  assert.equal(classroomOptions(out).toolbox, out.toolbox);
});

test('fit centers the program inside the usable area including offset stacks and never enlarges short scripts', () => {
  for (const [width, height] of [[240, 2000], [3000, 200], [100, 50]]) {
    const ws = {
      options: { zoomOptions: { minScale: 0.4 } },
      getTopBlocks: () => [{}],
      getMetrics: () => ({ viewWidth: 480, viewHeight: 290 }),
      getBlocksBoundingBox: () => ({ left: -60, top: 200, right: width - 60, bottom: height + 200 }),
      setScale(scale) { this.scale = Math.max(scale, this.options.zoomOptions.minScale); },
      scroll(x, y) { this.x = x; this.y = y; }
    };
    fitProgram(ws);
    assert.ok(ws.scale > 0 && ws.scale <= 1);
    assert.ok(ws.x - 60 * ws.scale >= 11 && ws.y + 200 * ws.scale >= 11);
    assert.ok(Math.abs(ws.x + (width / 2 - 60) * ws.scale - 220) < 0.001);
    assert.ok(Math.abs(ws.y + (height / 2 + 200) * ws.scale - 145) < 0.001);
  }
});

test('fit skips empty workspaces and waits for hidden tabs to have dimensions', () => {
  fitProgram({ getTopBlocks: () => [] });
  fitProgram({ getTopBlocks: () => [{}], getMetrics: () => ({ viewWidth: 0, viewHeight: 0 }) });
});

test('stack rows adapt to the workspace and clear the tallest block in each row', () => {
  const sizes = [120, 90, 100, 80].map(height => ({ width: 180, height }));
  const points = stackLayout(sizes, 400, 260);
  assert.deepEqual(points, [{x:0,y:0},{x:204,y:0},{x:0,y:144},{x:204,y:144}]);
  assert.ok(stackLayout(sizes, 190, 600).every(p => p.x === 0));
  assert.ok(stackLayout(sizes, 900, 130).every(p => p.y === 0));
});

test('example height averages each workspace once, with a viewport limit', () => {
  const make = heights => {
    const host = { offsetHeight:400, style:{}, classList:{ contains:() => false } };
    return { host, getInjectionDiv:() => ({ parentElement:host }),
      getTopBlocks:() => heights.map(height => ({ getHeightWidth:() => ({ height }) })),
      getMetrics:() => ({ viewWidth:600, viewHeight:300 }),
      getBlocksBoundingBox:() => ({ left:0, right:400, top:0, bottom:Math.max(...heights) }) };
  };
  const pair = [make([100, 100, 100]), make([300])];
  sizeExamples(pair, 720);
  assert.deepEqual(pair.map(w => w.host.style.height), ['232px','409px']);
  const tall = make([1500]);
  sizeExamples([tall], 720);
  assert.equal(tall.host.style.height, '446px');
});
