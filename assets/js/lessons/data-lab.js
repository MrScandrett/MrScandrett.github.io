(() => {
  const el = id => document.getElementById(id);
  const here = document.currentScript?.src;
  // Each record holds a label, editable count, rate in cents and lookup key.
  const workflows = [
    {
      title:'Robotics · Supply cabinet', table:'inventory', fields:['item','qty','price','value'],
      group:'supplier', names:['Gear Works','Circuit Co.','Wire Lab'],
      data:[['Motor',4,350,1],['Wheel',12,125,1],['Sensor',3,475,2],['Switch',5,80,2],['Cable',9,150,3],['Chassis',6,600,1]],
      goal:'What is the stock worth?', edit:'Change Motor from 4 to 5. Compare =SUM(E2:E7) with =AVERAGE(E2:E7).',
      question:'Who can refill the bins?', threshold:5, below:true,
      decision:'Which suppliers still need a call before we build five kits?'
    },
    {
      title:'Music · Recording studio', table:'bookings', fields:['session','hours','hourly_rate','fee'],
      group:'engineer', names:['Alex','Drew','Sam'],
      data:[['Vocals',3,6500,1],['Strings',6,8000,2],['Drums',4,7500,3],['Piano',2,5500,2],['Mix',7,6000,1],['Master',2,9000,3]],
      goal:'Can we stay under $1,800?', edit:'Vocals need two extra hours. Change C2 to 5 and check the new total against the budget.',
      question:'Who has long sessions?', threshold:5, decision:'Which engineer has the highest fees from long sessions?'
    },
    {
      title:'Theatre · Box office', table:'performances', fields:['show_code','tickets','price','revenue'],
      group:'venue', names:['Main Hall','Studio B','Garden'],
      data:[['Thu PM',48,1200,1],['Fri PM',92,1500,1],['Sat AM',35,900,2],['Sat PM',78,1400,3],['Sun AM',28,900,2],['Sun PM',55,1200,3]],
      goal:'What did the group sale add?', edit:'Sell 20 more Thursday tickets. Change C2 to 68 and compare the gross revenue before and after.',
      question:'Where should we advertise?', threshold:50, below:true, decision:'Which venue hosts the shows still under the sales target?'
    },
    {
      title:'Healthcare · Clinic scheduling', table:'clinics', fields:['service','slots','slot_cost','budget'],
      group:'site', names:['North','South','West'],
      data:[['Dental',8,4500,1],['Vision',14,2500,2],['Hearing',6,3000,3],['Therapy',12,5500,1],['Intake',20,1500,2],['Speech',9,4000,3]],
      goal:'How much does expansion cost?', edit:'Add four dental appointments by changing C2 to 12. How much more funding is required?',
      question:'Where is capacity limited?', threshold:10, below:true, decision:'Which site has two services below the weekly target?'
    },
    {
      title:'Logistics · Freight dispatch', table:'shipments', fields:['route','pallets','unit_cost','freight'],
      group:'carrier', names:['Blue Line','Swift Bay','Atlas'],
      data:[['Orlando',9,4200,1],['Tampa',16,3700,2],['Miami',18,6800,3],['Ocala',7,3300,1],['Daytona',12,2900,2],['Sanford',6,1900,3]],
      goal:'Will one truck suffice?', edit:'Each truck fits 12 pallets. Add five pallets to Orlando. Compare the new freight total and flag routes needing another truck.',
      question:'Who needs a second truck?', threshold:13, decision:'Which carrier has the highest freight cost on oversized routes?'
    },
    {
      title:'Agriculture · Harvest sales', table:'harvests', fields:['crop','crates','price','sales'],
      group:'buyer', names:['Co-op','Market','Cafe'],
      data:[['Oranges',42,1800,1],['Limes',24,2200,2],['Berries',36,2800,3],['Melons',18,2100,1],['Peaches',31,2500,2],['Tomatoes',45,1600,1]],
      goal:'What did the storm cost?', edit:'Reduce oranges to 22 saleable crates. How much projected revenue disappeared?',
      question:'Which orders are short?', threshold:30, below:true, decision:'Which buyer has two crops below the 30-crate minimum?'
    },
    {
      title:'Retail · Online orders', table:'orders', fields:['product','units','price','sales'],
      group:'channel', names:['Web','App','Pickup'],
      data:[['Notebook',18,425,1],['Pens',42,150,2],['Folder',25,275,3],['Marker',36,225,1],['Ruler',15,300,3],['Eraser',30,125,2]],
      goal:'How do returns affect sales?', edit:'Six notebooks came back. Set C2 to 12 and calculate the refund from the change in total sales.',
      question:'Where do bulk sales come from?', threshold:25, decision:'Which channel earns the most from bulk orders?'
    }
  ];
  const label = field => field.replaceAll('_',' ').replace(/^./, c => c.toUpperCase());
  const drafts = new Map();
  let scenario, headings, keyField, lookupTable;
  workflows.forEach((w,i) => el('workflow').add(new Option(w.title,i)));
  const grid = el('grid');
  const money = cents => (cents / 100).toFixed(2);
  let rows, sql, formula;

  function addRow(table, values, header = false) {
    const tr = table.insertRow();
    for (const value of values) {
      const cell = document.createElement(header ? 'th' : 'td');
      cell.textContent = value;
      tr.append(cell);
    }
    return tr;
  }

  const hints = window.ClassroomOSScriptExplainer;
  const closeTip = () => hints?.close();
  function annotate(node, source, live=false) {
    node.textContent = source;
    const model = live ? scenario : workflows[0];
    const data = live ? rows : model.data.map(([s,q,p,k],i)=>[i+1,s,q,p,q*p,k]);
    hints?.update(node, {
      language: source.startsWith('=') ? 'spreadsheet' : 'sql',
      model, data, live, answer: el('answer')?.textContent,
      feedback: el('feedback').textContent,
      output: Array.from(grid.rows).slice(1).map(row => Array.from(row.cells,cell => cell.textContent))
    });
  }
  document.querySelectorAll('.data-lab article code, .data-lab article pre:not(#trace)').forEach(node=>annotate(node,node.textContent));

  function calculate() {
    closeTip();
    const match = /^=(SUM|AVERAGE|MIN|MAX)\(([CDE])([2-7]):\2([2-7])\)$/.exec(formula);
    const result = el('answer');
    if (!match || match[3] > match[4]) {
      result.textContent = '#REF!';
      el('feedback').textContent = 'Use SUM, AVERAGE, MIN or MAX with one column C–E and rows 2–7. Try =SUM(E2:E7).';
      return;
    }
    const [, fn, col, start, end] = match;
    const values = rows.slice(start - 2, end - 1).map(r => r['ABCDEF'.indexOf(col)]);
    const sum = values.reduce((a,b) => a+b, 0);
    const value = {SUM: sum, MIN: Math.min(...values), MAX: Math.max(...values), AVERAGE: sum / values.length}[fn];
    result.textContent = col === 'C' ? +value.toFixed(2) : '$' + money(value);
    const preview = document.createElement('code');
    annotate(preview,formula,true);
    el('feedback').replaceChildren('E8  ·  ',preview,' → '+result.textContent);
  }

  function sheet() {
    addRow(grid, ['', ...headings.map((h,i) => 'ABCDEF'[i] + ' · ' + h)], true);
    rows.forEach((r,i) => {
      const tr = addRow(grid, [i+2, r[0], r[1], '', '$'+money(r[3]), '$'+money(r[4]), r[5]]);
      const input = document.createElement('input');
      Object.assign(input, {type:'number', min:0, max:999, required:true, value:r[2]});
      input.setAttribute('aria-label', 'C' + (i+2) + ' ' + r[1] + ' ' + headings[2]);
      input.oninput = () => {
        if (!input.validity.valid) {
          el('feedback').textContent = 'Enter a whole number from 0 to 999. The previous value is still in use.';
          return;
        }
        r[2] = input.valueAsNumber;
        r[4] = r[2]*r[3];
        tr.cells[5].textContent = '$'+money(r[4]);
        calculate();
      };
      input.onblur = () => { input.value = r[2]; calculate(); };
      tr.cells[3].append(input);
    });
    const footer = addRow(grid, [8, 'Result', '', '']);
    footer.cells[1].colSpan = 4;
    footer.cells[2].id = 'answer';
    calculate();
  }

  function query() {
    const fields = el('fields').value;
    const filter = el('filter').value;
    const limit = el('limitQty');
    limit.disabled = !filter;
    el('join').disabled = fields === 'group';
    if (filter && (!limit.value || !limit.validity.valid)) {
      el('query').textContent = 'Enter a whole threshold from 0 to 999.';
      el('feedback').textContent = '';
      return;
    }
    const n = limit.valueAsNumber;
    const [itemField, count, rate, totalField] = scenario.fields;
    const grouped = fields === 'group';
    const join = grouped || el('join').checked;
    const aggregate = fields === 'sum' || fields === 'COUNT(*)';
    const columns = {
      '*': `id, ${itemField}, ${count}, ${rate}, ${count} * ${rate} AS ${totalField}, ${keyField}`,
      pair: `${itemField}, ${count}`,
      sum: `SUM(${count})`,
      group: `name, SUM(${count} * ${rate}) AS ${totalField}`,
      'COUNT(*)': 'COUNT(*)'
    }[fields];
    el('query').textContent = 'SELECT ' + columns + (join && !aggregate && !grouped ? ', name' : '') +
      '\nFROM ' + scenario.table + (join ? ` INNER JOIN ${lookupTable} USING (${keyField})` : '') +
      (filter ? `\nWHERE ${count} ${filter} ${n}` : '') +
      (grouped ? `\nGROUP BY ${keyField}, name ORDER BY ${totalField} DESC, name` : '') + ';';
    const matches = rows.filter(r => !filter || (filter === '<' ? r[2] < n : r[2] >= n));
    if (grouped) {
      const totals = new Map();
      for (const row of matches) {
        const name = scenario.names[row[5]-1];
        totals.set(name, (totals.get(name) || 0) + row[4]);
      }
      addRow(grid, ['name',totalField], true);
      [...totals].sort(([a,x],[b,y]) => y-x || a.localeCompare(b))
        .forEach(([name,value]) => addRow(grid,[name,money(value)]));
    } else if (aggregate) {
      addRow(grid, [columns], true);
      addRow(grid, [fields === 'COUNT(*)' ? matches.length :
        matches.length ? matches.reduce((s,r) => s+r[2],0) : 'NULL']);
    } else {
      const names = fields === '*' ? ['id', ...scenario.fields, keyField] : [itemField,count];
      if (join) names.push('name');
      addRow(grid, names, true);
      for (const [id,item,qty,price,total,key] of matches) {
        const values = fields === '*' ? [id,item,qty,money(price),money(total),key] : [item,qty];
        if (join) values.push(scenario.names[key-1]);
        addRow(grid, values);
      }
    }
    el('feedback').textContent = matches.length + ' of 6 records match' + (matches.length ? '' : ' — try another threshold') + '.';
    annotate(el('query'),el('query').textContent,true);
  }

  function render() {
    closeTip();
    grid.replaceChildren();
    el('formula').hidden = sql;
    el('builder').hidden = el('vendors').hidden = !sql;
    el('sql').setAttribute('aria-pressed', sql);
    el('sheet').setAttribute('aria-pressed', !sql);
    el('step').textContent = sql ? '02 / QUERY' : '01 / CALCULATE';
    el('task').textContent = sql ? scenario.question : scenario.goal;
    el('hint').textContent = sql ?
      `Choose ${headings[2]} ${scenario.below ? 'below' : 'at least'} ${scenario.threshold}. Join ${lookupTable}, then show totals by ${scenario.group}. ${scenario.decision}` :
      scenario.edit + ' Then open SQL query.';
    if (sql) query();
    else sheet();
  }

  function loadWorkflow() {
    scenario = workflows[el('workflow').value];
    keyField = scenario.group + '_id';
    lookupTable = scenario.group + 's';
    headings = ['ID', ...scenario.fields.map(label), label(scenario.group) + ' ID'];
    el('related').textContent = el('joinLabel').textContent = lookupTable;
    el('lookup').replaceChildren();
    addRow(el('lookup'), [keyField, 'name'], true);
    scenario.names.forEach((name,i) => addRow(el('lookup'), [i+1,name]));
    const options = el('fields').options;
    options[1].textContent = headings[1] + ' and ' + headings[2].toLowerCase();
    options[2].textContent = 'Total ' + headings[2].toLowerCase();
    options[3].textContent = 'Totals by ' + scenario.group;
    el('filter').options[1].textContent = headings[2] + ' below';
    el('filter').options[2].textContent = headings[2] + ' at least';
    const saved = drafts.get(scenario);
    rows = saved?.rows ?? scenario.data.map(([name,q,p,key],i) => [i+1,name,q,p,q*p,key]);
    el('expression').value = formula = saved?.formula ?? '=SUM(E2:E7)';
    el('fields').value = saved?.fields ?? '*';
    el('filter').value = saved?.filter ?? '';
    el('limitQty').value = saved?.limit ?? scenario.threshold;
    el('join').checked = saved?.join ?? false;
    sql = saved?.sql ?? false;
    render();
  }

  // Business workspaces are whole apps with their own screens, fetched when they are opened.
  // Both run on one engine, visit-desk.mjs; each is its own preset with its own saved records.
  const workspaces = { 'power-paws':'Pet care · Power Paws Mobile Dog Gym', 'music-lessons':'Music · Traveling Music Lessons' };
  let leave = null, opening = 0;
  Object.entries(workspaces).forEach(([id,title]) => el('workflow').add(new Option(title,id)));
  function address(id) {
    const url = new URL(location.href);
    if (id) url.searchParams.set('template',id);
    else url.searchParams.delete('template');
    if (url.href !== location.href) history.replaceState(history.state,'',url);
  }
  const styles = () => styles.done ??= new Promise((ok,fail) => {
    const css = Object.assign(document.createElement('link'), {rel:'stylesheet', href:new URL('../../css/lessons/visit-desk.css',here).href});
    css.onload = ok;
    css.onerror = () => { css.remove(); styles.done = null; fail(); };
    document.head.append(css);
  });
  async function openWorkspace(id) {
    const host = el('visitDesk'), turn = ++opening;
    closeTip();
    leave?.();
    leave = null;
    el('inventory').dataset.workspace = id;
    host.dataset.business = id;
    host.hidden = false;
    host.textContent = 'Opening…';
    address(id);
    try {
      const [desk,preset] = await Promise.all([import(new URL('visit-desk.mjs',here).href), import(new URL(`${id}.mjs`,here).href), styles()]);
      if (turn === opening) leave = desk.mount(host,preset.default);
    } catch {
      if (turn === opening) host.textContent = 'This workspace could not load. Check your connection, then choose it again.';
    }
  }
  function closeWorkspace() {
    if (!el('inventory').dataset.workspace) return;
    opening++;
    leave?.();
    leave = null;
    delete el('inventory').dataset.workspace;
    el('visitDesk').hidden = true;
    address();
  }

  el('workflow').onchange = () => {
    // Leaving a workspace: the controls below still hold the last worksheet, so keep its draft too.
    drafts.set(scenario, {rows,formula,sql,fields:el('fields').value,filter:el('filter').value,
      limit:el('limitQty').value,join:el('join').checked});
    if (workspaces[el('workflow').value]) { openWorkspace(el('workflow').value); return; }
    closeWorkspace();
    loadWorkflow();
  };
  el('robotics').onclick = () => {
    el('workflow').value = '0';
    el('workflow').onchange();
    el('sheet').click();
    el('workflow').focus();
  };
  el('fields').oninput = () => {
    if (el('fields').value === 'group') el('join').checked = true;
  };
  el('formula').onsubmit = event => {
    event.preventDefault();
    formula = el('expression').value.toUpperCase().replace(/\s/g,'');
    calculate();
  };
  el('builder').oninput = render;
  el('sheet').onclick = () => { sql = false; render(); };
  el('sql').onclick = () => { sql = true; render(); };
  el('reset').onclick = () => { drafts.delete(scenario); loadWorkflow(); };
  el('download').onclick = () => {
    const csv = [headings, ...rows.map(([id,item,q,p,v,key]) => [id,item,q,money(p),money(v),key])];
    const link = document.createElement('a');
    link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv.map(r => r.join(',')).join('\r\n'));
    link.download = scenario.table + '.csv';
    link.click();
  };
  loadWorkflow();
  const asked = new URLSearchParams(location.search).get('template');
  if (Object.hasOwn(workspaces,asked)) {
    el('workflow').value = asked;
    openWorkspace(asked);
  }
})();

(() => {
  const matches = document.getElementById('matches');
  const key = document.getElementById('findKey');
  function compare() {
    const cost = 3 + 4 * matches.valueAsNumber;
    document.getElementById('indexCost').value = cost;
    document.getElementById('decision').textContent =
      matches.value + ' matches · Index costs ' + cost + ' units. Choose the ' +
      (cost < 1000 ? 'index' : 'full scan') + '.';
  }
  function trace() {
    const id = Number(key.value);
    const start = id < 3 ? 1 : id < 5 ? 3 : 5;
    document.getElementById('trace').textContent =
      'Root  [3 | 5]  →  ' + (start === 1 ? 'ID < 3' : start === 3 ? '3 ≤ ID < 5' : 'ID ≥ 5') +
      '\nLeaf  [' + start + ', ' + (start + 1) + ']  →  Record ' + id +
      '\n2 page visits · Linear scan in ID order checks ' + id + ' row(s).';
  }
  matches.oninput = compare;
  key.onchange = trace;
  compare();
  trace();
})();
