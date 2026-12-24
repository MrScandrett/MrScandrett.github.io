// Classroom defaults for every Blockly editor on the site.
//
// Bundled into assets/vendor/blockly.min.js (scripts/build/blockly-browser-entry.js), so
// every block IDE gets them without loading anything else: the web blocks
// workbench and Web Studio, the game tutorials, From Scratch, Godot, the NXT lab,
// Robot Car Studio and Arduino Studio. Blockly's own defaults (12px field text,
// lessons starting at 0.68–0.85 zoom) put block text at 8–10px, which can't be
// read from the back of a classroom. This wraps Blockly.inject so that:
//   - text is 16px semibold in a system font (block labels, fields, toolbox);
//   - programs fit on load without enlarging small scripts, and every editor has + / − / fit
//     zoom buttons (if it scrolls) so a teacher can go bigger on the projector;
//   - the workspace keeps one high-contrast light look in every site theme, and the
//     site's contrast guard and skins leave it alone (data-night-keep, data-skin-keep).
// Pass `classroom: false` in the inject options to opt an editor out.

export const READABLE_SCALE = 1;
export const MIN_SCALE = 0.4;
export const MAX_SCALE = 2.5;
export const FONT_SIZE = 16;
export const FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const COMPONENT_STYLES = {
  workspaceBackgroundColour: '#f8fbff',
  toolboxBackgroundColour: '#e7eef7',
  toolboxForegroundColour: '#14283d',
  flyoutBackgroundColour: '#dce6f2',
  flyoutForegroundColour: '#14283d',
  flyoutOpacity: 1,
  scrollbarColour: '#6b7f97',
  scrollbarOpacity: 0.55,
  insertionMarkerColour: '#000000',
  insertionMarkerOpacity: 0.3,
  cursorColour: '#1d4f8f',
  selectedGlowColour: '#ffb000',
};

// Pure: the inject options with classroom defaults merged in. Anything the lesson
// set explicitly wins, except that start/min/max zoom are clamped to readable values
// and every scrolling editor shows the zoom buttons.
export function classroomOptions(options = {}, theme) {
  if (options.classroom === false) {
    const { classroom, ...rest } = options;
    return rest;
  }
  const zoom = { ...(options.zoom || {}) };
  // Zoom buttons on a workspace that can't scroll make Blockly re-centre the content,
  // so fixed-view demos (scrollbars: false) keep whatever the lesson chose.
  const fixedView = options.scrollbars === false || options.move?.scrollbars === false;
  if (!fixedView) zoom.controls = true;
  zoom.startScale = Math.max(Number(zoom.startScale) || 1, READABLE_SCALE);
  zoom.minScale = Math.min(Math.max(Number(zoom.minScale) || MIN_SCALE, MIN_SCALE), zoom.startScale);
  zoom.maxScale = Math.max(Number(zoom.maxScale) || MAX_SCALE, MAX_SCALE);
  if (zoom.scaleSpeed == null) zoom.scaleSpeed = 1.15;
  const out = { ...options, zoom };
  // A permanently open flyout can consume the entire width of a lesson column.
  if (!fixedView && options.toolbox?.kind === 'flyoutToolbox') {
    out.horizontalLayout = true;
    out.toolbox = { kind: 'categoryToolbox', contents: [
      { kind: 'category', name: '＋ Blocks', contents: options.toolbox.contents }
    ] };
  }
  delete out.classroom;
  if (!out.theme && theme) out.theme = theme;
  return out;
}

export const CLASSROOM_CSS = `
[data-blockly-classroom] svg { max-width:none; }
[data-blockly-classroom] .blocklyToolboxCategory { min-height:40px; box-sizing:border-box; }
[data-blockly-classroom] .blocklyToolboxCategoryLabel { white-space:nowrap; }
[data-blockly-classroom] .blocklyToolboxCategoryContainer { cursor:pointer; }
[data-blockly-classroom] .blocklyToolboxCategoryContainer:hover > .blocklyToolboxCategory:not(.blocklyToolboxSelected) { background-color:rgba(255,255,255,.2); }
[data-blockly-classroom] > .classroom-tools {
  display:flex; align-items:center; justify-content:space-between; gap:6px;
  height:48px; padding:4px 8px; box-sizing:border-box; background:#e7eef7;
  color:#14283d; font:600 14px/1.2 system-ui,sans-serif; overflow:auto;
}
[data-blockly-classroom] > .classroom-tools button {
  flex:none; min-height:40px; padding:0 8px; margin:0; border:1px solid #859eb9;
  background:white; color:#153c68; border-radius:7px; font:inherit; cursor:pointer;
}
[data-blockly-classroom] > .classroom-tools button:hover { background:#d3e6ff; }
[data-blockly-classroom] > .classroom-tools button:focus-visible { outline:3px solid #185bbc; outline-offset:-3px; }
[data-blockly-classroom]:has(> .classroom-tools) > .injectionDiv { height:calc(100% - 48px); }
html:has(.classroom-expanded) { overflow:hidden; }
body:has(.classroom-expanded) :is(.blocklyWidgetDiv,.blocklyDropDownDiv,.blocklyTooltipDiv) { z-index:100000; }
[data-blockly-classroom].classroom-expanded {
  position:fixed !important; inset:0 !important; width:100% !important; height:100% !important;
  max-width:none !important; max-height:none !important; min-height:0 !important;
  margin:0 !important; padding:0 !important; border:0 !important; border-radius:0 !important;
  display:block !important; background:#f8fbff; z-index:99990;
}

.blocklySvg text, .blocklyText { font-family: ${FONT_FAMILY}; }
.blocklyToolbox { font-family: ${FONT_FAMILY}; }
.blocklyToolboxCategoryLabel { font: 600 16px/1.3 ${FONT_FAMILY}; color: ${COMPONENT_STYLES.toolboxForegroundColour}; }
.blocklyToolboxCategory { padding: 4px 6px; }
.blocklyToolboxSelected .blocklyToolboxCategoryLabel { color: #fff; }
.blocklyFlyoutLabelText { font: 600 ${FONT_SIZE}px ${FONT_FAMILY}; fill: ${COMPONENT_STYLES.flyoutForegroundColour}; }
.blocklyZoom > image, .blocklyZoom > svg > image { opacity: .6; }
.blocklyZoom > image:hover, .blocklyZoom > svg > image:hover { opacity: 1; }
.blocklyWidgetDiv .blocklyHtmlInput { font-family: ${FONT_FAMILY}; font-weight: 600; }
.blocklyDropDownDiv .blocklyMenuItem, .blocklyWidgetDiv .blocklyMenuItem { font: 500 15px/1.4 ${FONT_FAMILY}; padding: 6px 14px; }
`;

// Compare ordered rows before placing new examples. Use the mean of row
// means to break ties in favor of stacks of similar height sharing a row.
export function stackLayout(sizes, width, height) {
  const gap = 24;
  let best;
  for (let columns = 1; columns <= sizes.length; columns++) {
    const points = [];
    let y = 0, widest = 0, means = 0, rows = 0;
    for (let start = 0; start < sizes.length; start += columns) {
      let x = 0, tallest = 0, total = 0;
      const end = Math.min(start + columns, sizes.length);
      for (let i = start; i < end; i++) {
        points.push({ x, y });
        x += sizes[i].width + gap;
        tallest = Math.max(tallest, sizes[i].height);
        total += sizes[i].height;
      }
      widest = Math.max(widest, x - gap);
      means += total / (end - start);
      rows++;
      y += tallest + gap;
    }
    const scale = Math.min(width / widest, height / (y - gap), 1);
    const score = scale * (1 + .03 * means / (y - rows * gap));
    if (!best || score > best.score) best = { score, points };
  }
  return best?.points || [];
}

// Each example contributes one average stack height, regardless of stack count.
export function sizeExamples(workspaces, viewportHeight) {
  const samples = [];
  for (const ws of workspaces) {
    const host = ws?.getInjectionDiv()?.parentElement;
    if (!host || host.classList.contains('classroom-expanded')) continue;
    const stacks = ws.getTopBlocks(false);
    const { viewWidth, viewHeight } = ws.getMetrics();
    if (!stacks.length || viewWidth <= 0 || viewHeight <= 0) continue;
    const box = ws.getBlocksBoundingBox();
    const mean = stacks.reduce((sum, b) => sum + b.getHeightWidth().height, 0) / stacks.length;
    const scale = Math.min(1, Math.max(1, viewWidth - 64) / Math.max(1, box.right - box.left));
    samples.push({ host, mean, needed: (box.bottom - box.top) * scale, chrome: host.offsetHeight - viewHeight });
  }
  if (!samples.length) return;
  const average = samples.reduce((sum, sample) => sum + sample.mean, 0) / samples.length;
  for (const { host, needed, chrome } of samples) {
    const target = needed + .15 * (Math.min(average, needed * 1.5) - needed);
    host.style.height = Math.round(Math.max(212, Math.min(viewportHeight * .62, chrome + target + 24))) + 'px';
  }
}

// Blockly reports view dimensions in pixels and block bounds in workspace units.
// Reserve extra space on the right for the zoom controls.
export function fitProgram(ws) {
  if (!ws.getTopBlocks(false).length) return;
  const { viewWidth, viewHeight } = ws.getMetrics();
  if (viewWidth <= 0 || viewHeight <= 0) return; // hidden tab, retry on resize
  const { left, right, top, bottom } = ws.getBlocksBoundingBox();
  const width = right - left, height = bottom - top;
  if (!(width > 0 && height > 0)) return;
  const usable = Math.max(viewWidth - 64, viewWidth * .65);
  const scale = Math.min(1, usable / width, Math.max(viewHeight - 24, viewHeight * .75) / height);
  const zoom = ws.options.zoomOptions;
  zoom.minScale = Math.min(zoom.minScale, scale);
  ws.setScale(scale);
  ws.scroll(Math.min(12, (viewWidth - usable) / 4) + (usable - width * scale) / 2 - left * scale,
    (viewHeight - height * scale) / 2 - top * scale);
}

// Keep the live editor and its undo history. A placeholder preserves lesson scroll.
function addWorkspaceTools(host, ws, Blockly) {
  const tools = document.createElement('div');
  tools.className = 'classroom-tools';
  const fit = document.createElement('button');
  fit.type = 'button';
  fit.textContent = 'Fit all';
  fit.onclick = () => ws.zoomToFit();
  const reset = document.createElement('button');
  const expand = document.createElement('button');
  reset.type = expand.type = 'button';
  reset.textContent = '100%';
  reset.title = 'Reset zoom and show the first block';
  reset.onclick = () => {
    ws.setScale(1);
    const first = ws.getTopBlocks(true)[0]?.getRelativeToSurfaceXY();
    if (first) ws.scroll(16 - first.x, 16 - first.y);
  };
  expand.textContent = 'Expand';
  tools.append(fit, reset, expand);
  host.prepend(tools);
  const marker = document.createElement('div');
  function escape(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || event.target.closest?.('.blocklyWidgetDiv,.blocklyDropDownDiv')) return;
    event.stopPropagation();
    collapse();
  }
  function collapse() {
    if (!marker.parentNode) return;
    document.removeEventListener('keydown', escape, true);
    host.classList.remove('classroom-expanded');
    marker.replaceWith(host);
    expand.textContent = 'Expand';
    Blockly.svgResize(ws);
    ws.zoomToFit();
    expand.focus({ preventScroll:true });
  }
  expand.onclick = () => {
    if (marker.parentNode) return collapse();
    marker.style.height = host.offsetHeight + 'px';
    host.before(marker);
    (document.fullscreenElement || document.body).append(host);
    host.classList.add('classroom-expanded');
    expand.textContent = 'Exit view';
    document.addEventListener('keydown', escape, true);
    Blockly.svgResize(ws);
    ws.zoomToFit();
    expand.focus({ preventScroll:true });
  };
  return () => { collapse(); tools.remove(); };
}

// Blockly gives a toolbox category's container and its row the same id. Keyboard
// focus looks up the container, and a click only needs whichever element it hits to
// carry the id, so let clicks fall through the row and drop the row's duplicate.
export function dedupeToolboxIds(host) {
  for (const row of host.querySelectorAll?.('.blocklyToolboxCategory[id]') || []) {
    if (row.parentElement?.id !== row.id) continue;
    row.style.pointerEvents = 'none';
    row.removeAttribute('id');
  }
}

export function installClassroomBlockly(Blockly) {
  if (!Blockly || Blockly.__classroom) return Blockly;
  let theme;
  try {
    theme = Blockly.Theme.defineTheme('classroom', {
      base: Blockly.Themes.Classic,
      fontStyle: { family: FONT_FAMILY, weight: '600', size: FONT_SIZE },
      componentStyles: COMPONENT_STYLES,
    });
  } catch { theme = undefined; }
  try { Blockly.Css.register(CLASSROOM_CSS); } catch { /* already registered */ }

  const inject = Blockly.inject;
  const wrapped = function classroomInject(container, options) {
    const host = typeof container === 'string' ? document.getElementById(container) : container;
    const opted = options?.classroom !== false;
    const ws = inject.call(this, container, classroomOptions(options, theme));
    if (opted && host?.setAttribute) {
      host.setAttribute('data-night-keep', '');
      host.setAttribute('data-skin-keep', '');
      host.setAttribute('data-blockly-classroom', '');
      dedupeToolboxIds(host);
      const update = ws.updateToolbox?.bind(ws);
      if (update) ws.updateToolbox = toolbox => { update(toolbox); dedupeToolboxIds(host); };
    }
    if (opted && host && typeof ResizeObserver === 'function' && typeof Blockly.svgResize === 'function') {
      // Editors injected before their layout settles (grids, tabs, lazy panels) keep a
      // stale SVG size and leave an empty strip; follow the container instead.
      let frame = 0;
      const removeTools = options?.scrollbars === false || options?.move?.scrollbars === false
        ? null : addWorkspaceTools(host, ws, Blockly);
      if (removeTools) ws.zoomToFit = () => fitProgram(ws);
      Blockly.svgResize(ws);
      const observer = new ResizeObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          if (!host.isConnected) return;
          Blockly.svgResize(ws);
          if (removeTools) ws.zoomToFit();
        });
      });
      observer.observe(host);
      const dispose = ws.dispose.bind(ws);
      ws.dispose = () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        removeTools?.();
        dispose();
      };
    }
    return ws;
  };
  return { ...Blockly, inject: wrapped, stackLayout, sizeExamples, __classroom: true };
}
