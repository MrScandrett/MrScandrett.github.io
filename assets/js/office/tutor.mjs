import { el } from './ui.mjs';

export const lessons = {
  writer: [
    ['Write a heading', '#style', 'Type “Paper planes” on the page. With the cursor on that line, choose Heading 1 from Paragraph style.', 'A heading tells readers where a section starts.'],
    ['Add evidence', '#page', 'Press Enter after the heading. In Normal text, write a sentence of at least five words about a flight.', 'A separate paragraph gives readers room to follow the evidence.'],
    ['Emphasize a detail', '[data-command="bold"]', 'Select a word or number in the paragraph and click Bold or press Ctrl/⌘ + B.', 'Bold draws attention to a result. Use it sparingly.']
  ],
  slides: [
    ['Give the talk a title', '#stage', 'Double-click the title on the first slide. Type a title and click outside the box.', 'A clear title gives the audience a reason to listen.'],
    ['Plan what to say', '#notes', 'In Speaker notes below slide 1, write at least five words you want to say aloud.', 'Your audience sees the slide. Your notes help you explain it.'],
    ['Add a second slide', '#newSlide', 'Choose a layout from + New slide. Keep one main idea per slide.', 'A new slide gives the audience a moment to shift focus.']
  ],
  studio: [
    ['Label a column', '[data-cell="E1"]', 'In Spreadsheet, click E1, type Total and press Enter.', 'E is the column and 1 is the row. A heading names the values below.'],
    ['Multiply two cells', '[data-cell="E2"]', 'Click E2, type =B2*C2 and press Enter. Look for 14.', 'The * multiplies 4 motors by 3.50 each. A formula keeps the link to both cells.'],
    ['Test the formula', '[data-cell="B2"]', 'Change B2 to 6 and press Enter. Check whether E2 changes to 21.', 'A formula recalculates when its inputs change. Typing 14 directly would leave the old total.']
  ]
};

export function checkWork(app, data) {
  if (app === 'studio') {
    const { cells, total } = data;
    const formula = /^=(B2\*C2|C2\*B2)$/.test(String(cells.E2).toUpperCase().replace(/\s/g,''));
    return [String(cells.E1).trim().toLowerCase() === 'total', formula && Number(total) === 14,
      formula && Number(cells.B2) === 6 && Number(total) === 21];
  }
  const words = text => (text || '').trim().split(/\s+/).filter(Boolean).length;
  if (app === 'slides') {
    const first = data.slides[0];
    return [first.elements.some(e => e.role === 'title' && !!e.text?.trim()), words(first.notes) >= 5, data.slides.length > 1];
  }
  const paragraphs = [...data.children].filter(p => p.matches('p:not(.of-title),div') && words(p.textContent) >= 5);
  return [[...data.querySelectorAll('h1')].some(h => !!h.textContent.trim()), paragraphs.length > 0,
    paragraphs.some(p => [...p.querySelectorAll('b,strong,[style*="font-weight"]')].some(b =>
      !!b.textContent.trim() && (b.matches('b,strong') || /bold|[6-9]00/.test(b.style.fontWeight))))];
}

const tips = [
  ['[data-command="bold"],[data-toggle="bold"]','Bold','Select a key result to make it stand out.','Distance: 210 cm','bold'],
  ['[data-command="italic"],[data-toggle="italic"]','Italic','Set a book title apart from the surrounding sentence.','The Wind in the Willows','italic'],
  ['[data-command="underline"],[data-toggle="underline"]','Underline','Draw a line below selected words. Save it for a few important details.','Due Friday','underline'],
  ['#style','Paragraph style','Click in a paragraph and choose Heading 1 to mark a new section.','Flight results','heading'],
  ['[data-command="justifyCenter"],[data-align="center"]','Center','Place a short heading in the middle of its line.','Flight results','center'],
  ['[data-command="insertOrderedList"]','Numbered list','Use numbers when steps must happen in order.','Fold the wings','list'],
  ['[data-command="insertUnorderedList"],[data-toggle="bullets"]','Bullets','Group related items when order does not matter.','Paper and tape','bullets'],
  ['[data-command="undo"],#undo','Undo','Reverse the most recent edit. Try Ctrl/⌘ + Z.'],
  ['[data-command="redo"],#redo','Redo','Bring back an edit you just undid.'],
  ['[data-act="export"]','Download','Keep a copy outside this browser so you can take it to another computer.'],
  ['[data-act="table"]','Table','Organize related facts in rows and columns. Give each column a heading.'],
  ['#newSlide','New slide','Pick a layout for the next idea. A title and a picture can tell a story together.'],
  ['#notes','Speaker notes','Write what you will say. These notes stay off the projected slide.'],
  ['[data-act="present"]','Present','Show the slides to your audience. Press Escape to leave the show.'],
  ['#theme','Theme','Give every slide a consistent palette and type style.'],
  ['[data-add="text"]','Text box','Add a movable label to the slide. Type a short phrase and drag it into place.'],
  ['#fx','Formula bar','Select a cell to see its contents. Start with = to calculate.','4 × 3.50','=B2*C2 → 14'],
  ['#sheetToChart,#tabChart','Chart','Use bars to compare categories or a line to show change over time.'],
  ['#sortAsc','Sort ascending','Arrange the selected column from A to Z or smallest to largest.','8, 2, 5','2, 5, 8'],
  ['#tabAnalyze','Analyze','Group records and compare counts or averages, such as average distance per plane.'],
  ['#tabData','SQL database','Use a query to ask a table a question. SELECT chooses what to show.'],
  ['#save','Save project','Download sheets, queries and database together. CSV keeps only a table.'],
  ['#sheetAdd','Add sheet','Keep another table in the same workbook, such as results for a second class.'],
  ['#fill','Fill down','Copy a formula into lower rows. Relative references move with each row.','=B2*C2','=B3*C3']
];

export function tutor(root, read, practice) {
  const app = root.id;
  const head = root.querySelector('.of-head,.ds-head');
  const mode = el('select', { ariaLabel:'Workspace mode' });
  for (const name of ['Beginner','Standard','Advanced']) mode.append(new Option(name,name));
  const key = 'office:mode:' + app;
  mode.value = 'Standard';
  try { mode.value = practice ? 'Beginner' : window.localStorage.getItem(key) || 'Standard'; } catch { /* private session */ }
  const toggle = el('button', { type:'button', textContent:'Tutor', ariaLabel:'Office Tutor' });
  const controls = el('div', { className:'tutor-controls' }, mode, toggle);
  head.append(controls);
  const guide = el('div', { className:'tutor-guide', id:'officeGuide', hidden:true });
  head.after(guide);
  toggle.setAttribute('aria-controls',guide.id);
  const steps = lessons[app];
  let step = 0;
  function updateMode() {
    root.dataset.level = mode.value;
    if (app === 'studio' && mode.value === 'Beginner' && !document.querySelector('#dataView').hidden)
      document.querySelector('#tabSheet').click();
    window.dispatchEvent(new window.Event('resize'));
  }
  mode.onchange = () => {
    updateMode();
    try { window.localStorage.setItem(key,mode.value); } catch { /* session only */ }
  };
  updateMode();
  function draw(open) {
    root.querySelector('.tutor-target')?.classList.remove('tutor-target');
    guide.hidden = !open;
    toggle.setAttribute('aria-expanded',String(open));
    guide.replaceChildren();
    if (!open) return;
    guide.append(tools);
    if (!practice || step === steps.length) {
      const start = el('a', { href:location.pathname + '?practice', className:'tutor-start' }, practice ? 'Practice again' : 'Start practice');
      guide.append(el('span', {}, practice ? '3 of 3 complete. Your practice file is in My files.' :
        'Hover or focus a tool for help. Beginner simplifies the toolbar. Advanced shows every tool. Practice opens a separate file.'), start);
      return;
    }
    const [name,selector,instruction,why] = steps[step];
    const target = root.querySelector(selector);
    target?.dispatchEvent(new window.Event('workspace:reveal', { bubbles:true }));
    target?.classList.add('tutor-target');
    const status = el('span', { role:'status' });
    const check = el('button', { type:'button' }, 'Check');
    const hint = el('button', { type:'button' }, 'Why?');
    hint.onclick = () => { status.textContent = why; };
    check.onclick = () => {
      if (!checkWork(app,read())[step]) {
        status.textContent = 'Try again. ' + why;
        return;
      }
      step++;
      if (step === steps.length) localStorage.setItem('office:complete:' + app, 'yes');
      draw(true);
      guide.querySelector('button,a')?.focus();
    };
    guide.append(el('span', {}, el('strong', {}, (step+1) + '/3 · ' + name + ' '),instruction, status), check, hint);
  }
  const tools = el('select', { ariaLabel:'Explain a tool' }, new Option('Explain a tool…',''));
  const explanation = el('div', { className:'tool-explanation', role:'status', hidden:true });
  const close = el('button', { type:'button', ariaLabel:'Close explanation' }, 'Close');
  close.onclick = () => { explanation.hidden = true; tools.value = ''; tools.focus(); };
  tools.onchange = () => {
    explanation.hidden = !tools.value;
    if (!tools.value) return;
    const [selector,name,description,before,after] = tips[Number(tools.value)];
    const target = root.querySelector(selector);
    target?.dispatchEvent(new window.Event('workspace:reveal', { bubbles:true }));
    const hidden = !target?.getClientRects().length;
    explanation.replaceChildren(el('span', {},el('strong', {},name + ' · '),description,
      hidden ? ' This tool may need a selection, a different tab or Advanced mode.' : ''),close);
    if (before) explanation.insertBefore(demo(before,after),close);
  };
  function demo(before,after) {
    const style = ['bold','italic','underline','heading','center','list','bullets'].includes(after);
    return el('div', { className:'tutor-demo' }, el('span', {}, before), ' → ',
      el('span', { className:style ? after : '' }, style ? before : after));
  }
  guide.after(explanation);
  draw(practice);
  toggle.onclick = () => {
    draw(guide.hidden);
    if (guide.hidden) explanation.hidden = true;
    else if (tools.value) explanation.hidden = false;
  };
  const tip = el('div', { id:'officeTip', role:'tooltip', popover:'manual' });
  root.append(tip);
  let timer, current;
  function hide() {
    clearTimeout(timer);
    if (tip.hidePopover && tip.matches(':popover-open')) tip.hidePopover();
    if (current?.getAttribute('aria-describedby') === tip.id) current.removeAttribute('aria-describedby');
    current = null;
  }
  for (const [index,[selector,name,description,before,after]] of tips.entries()) {
    if (root.querySelector(selector)) tools.append(new Option(name,String(index)));
    for (const control of root.querySelectorAll(selector)) {
      const show = () => {
        hide();
        current = control;
        timer = setTimeout(() => {
          if (!control.getClientRects().length || !tip.showPopover) return;
          tip.replaceChildren(el('strong', {}, name), el('div', {}, description));
          if (app === 'writer' && ['Bold','Italic','Underline'].includes(name)) tip.append('Ctrl/⌘ + ' + name[0]);
          if (before) tip.append(demo(before,after));
          if (!control.hasAttribute('aria-describedby')) control.setAttribute('aria-describedby',tip.id);
          tip.showPopover();
          const box = control.getBoundingClientRect();
          tip.style.left = Math.max(6,Math.min(box.left,innerWidth-tip.offsetWidth-6)) + 'px';
          tip.style.top = (box.bottom + tip.offsetHeight + 10 < innerHeight ? box.bottom + 5 : Math.max(5,box.top-tip.offsetHeight-5)) + 'px';
        },550);
      };
      control.addEventListener('pointerenter',show);
      control.addEventListener('focus',show);
      for (const event of ['pointerleave','blur','pointerdown','input']) control.addEventListener(event,() => { if (current === control) hide(); });
    }
  }
  document.addEventListener('keydown',hide);
  window.addEventListener('scroll',hide,true);
}
