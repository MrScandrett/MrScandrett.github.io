(() => {
  const { paperQuestion, reviewTarget, sessionSettings, _theory: { LEVELS, DRILLS } } = window.SheetMusicTrainer;
  const $ = id => document.getElementById(id);
  const escape = window.MusicNotation.escape;
  const lab = $('wsLab');
  const rows = [];
  let version;

  function fill(row, preserve = false) {
    const seen = new Set();
    const previous = row.questions || [];
    row.questions = Array.from({ length: row.count }, (_, index) => {
      if (preserve && previous[index]) {
        seen.add(previous[index].prompt + previous[index].question);
        return previous[index];
      }
      let q;
      for (let attempt = 0; attempt < 16; attempt++) {
        q = paperQuestion(row.level, row.drill, row.skill);
        if (!seen.has(q.prompt + q.question) &&
            (q.prompt !== previous[index]?.prompt || q.question !== previous[index]?.question)) break;
      }
      seen.add(q.prompt + q.question);
      return q;
    });
  }

  function add(drill, level, count) {
    const row = { drill, level, count };
    fill(row);
    rows.push(row);
  }

  function options(pairs, current) {
    return pairs.map(([value, label]) =>
      `<option value="${value}" ${value === current ? 'selected' : ''}>${label}</option>`).join('');
  }

  function controls() {
    $('wsRows').innerHTML = rows.map((row, i) => `
      <fieldset><legend>Section ${i + 1}${row.skill ? " · Focus on " + escape(row.skill) : ""}</legend>
        <select aria-label="Skill" data-field="drill">${options(DRILLS.map(d => [d.id, d.title]), row.drill)}</select>
        <select aria-label="Level" data-field="level">${options(LEVELS.map((l,j) => [j,l.name]), row.level)}</select>
        <select aria-label="Questions" data-field="count">${options([1,2,3,4,6,8].map(n => [n,n + (n === 1 ? ' item' : ' items')]), row.count)}</select>
        <button data-action="shuffle">Shuffle</button>
        <button data-action="remove" ${rows.length === 1 ? 'disabled' : ''}>Remove</button>
      </fieldset>`).join('');
  }

  function preview(changed = true) {
    if (changed) version = Math.random().toString(36).slice(2, 7).toUpperCase();
    const questions = rows.flatMap(row => row.questions);
    const pages = Math.ceil(questions.length / 4);
    const mode = $('wsMode').value;
    const copies = mode === 'both' ? ['student','key'] : [mode];
    $('wsStatus').textContent = `Form ${version} · ${questions.length} questions · ${pages * copies.length} page(s)`;
    $('wsPreview').innerHTML = copies.map(copy => {
      const key = copy === 'key';
      return Array.from({length: pages}, (_, page) => `
        <article class="ws-page">
          <div class="ws-heading"><strong>${key ? 'Answer key' : 'Sheet music practice'}</strong>
            <span>Form ${version} · ${page + 1} / ${pages}</span></div>
          <div>${key ? 'Construction answers show one possible solution.' : 'Name ________________________    Date ____________'}</div>
          ${questions.slice(page*4, page*4+4).map((q,i) => `
            <div class="ws-item">
              <div><b>${page*4+i+1}.</b> ${escape(q.prompt)}</div>
              ${key ? q.solved : q.question}
              <strong>${key ? escape(q.answer) : q.identify ? 'Answer __________________________' : ''}</strong>
            </div>`).join('')}
        </article>`).join('');
    }).join('');
  }

  function targetInfo() {
    const target = reviewTarget();
    const title = DRILLS.find(d => d.id === target.drill).title;
    $('wsTargetInfo').textContent = LEVELS[target.level].name + ' · ' + title +
      (target.skill ? ' · ' + target.skill : '') + (target.missed ? ' · Includes the missed question' : '');
    return target;
  }
  function addTarget() {
    const { level, drill, skill, missed } = targetInfo();
    const row = { level, drill, skill, count: 4, questions: [] };
    if (missed) row.questions.push(paperQuestion(level, drill, skill, missed));
    fill(row, true);
    rows.unshift(row);
    controls();
    $('wsMode').value = 'student';
    $('wsPreview').scrollTop = 0;
    preview();
  }
  $('wsTarget').onclick = addTarget;
  $('stbPracticeSheet').onclick = () => {
    sessionSettings();
    addTarget();
    lab.showModal();
  };
  $('wsOpen').onclick = () => {
    sessionSettings();
    targetInfo();
    if (!rows.length) {
      const level = Number($('stbLevels').value);
      add('note-id', level, 2);
      add('interval-id', level, 2);
      controls();
      preview();
    }
    lab.showModal();
  };
  $('wsClose').onclick = () => lab.close();
  $('wsAdd').onclick = () => {
    add('note-build', rows.at(-1).level, 4);
    controls();
    $('wsRows').lastElementChild.querySelector('select').focus();
    preview();
  };
  $('wsShuffle').onclick = () => { rows.forEach(row => fill(row)); preview(); };
  $('wsRows').onchange = e => {
    const row = rows[Array.from($('wsRows').children).indexOf(e.target.closest('fieldset'))];
    const field = e.target.dataset.field;
    row[field] = field === 'drill' ? e.target.value : Number(e.target.value);
    if (field !== 'count' && row.skill) {
      delete row.skill;
      const legend = e.target.closest('fieldset').querySelector('legend');
      legend.textContent = 'Section ' + (rows.indexOf(row) + 1);
    }
    fill(row, field === 'count');
    preview();
  };
  $('wsRows').onclick = e => {
    const action = e.target.dataset.action;
    if (!action) return;
    const index = Array.from($('wsRows').children).indexOf(e.target.closest('fieldset'));
    if (action === 'shuffle') fill(rows[index]);
    else {
      rows.splice(index, 1);
      controls();
      $('wsAdd').focus();
    }
    preview();
  };
  $('wsMode').onchange = () => { preview(false); $('wsPreview').scrollTop = 0; };
  $('wsPrint').onclick = () => window.print();
  // Move a static copy outside the modal so browser pagination is unconstrained.
  window.addEventListener('beforeprint', event => {
    if (!lab.open) return;
    // The lesson-wide print planner would resize and repaginate these staves.
    event.stopImmediatePropagation();
    if ($('wsPaper')) return;
    const paper = document.createElement('div');
    paper.id = 'wsPaper';
    paper.innerHTML = $('wsPreview').innerHTML;
    document.body.append(paper);
  });
  window.addEventListener('afterprint', () => $('wsPaper')?.remove());
})();
